// Story 6.43 (Task 2.3; AC2, AC10, AC11; F17, Trap 12) — RACES, on two real connections: what a family sends against the last decision, against a closure, at the limit, and
// two readers who darken one paper. Each leg holds writer A open, starts writer B, and lets A commit only once B is SEEN waiting. ⛔ Sleeps.
// ⚠ Own-committing (⛔ `setupLiveDb`); cleaned by the ids it made.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  APPEAL_FAMILY_MAX_PER_CHANNEL,
  addAppealPaper,
  addAppealStatement,
  darkenAppealPaper,
  decideAppealStage3,
  initiateAppeal,
  listAppealFamily,
  prepareAppealCiphertext,
  projectClaimState,
} from '../../../src/claim/index.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { type ClaimAppealPaperId, type ClaimId, claimAppealPaperId, claimAppealStatementId, claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { backendPid, waitUntilWaitingForLock } from '../_lock-wait.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const PARIWAR = toPariwarId('aa64aa64-aa64-4a64-8a64-aa64aa64aa64');
const FAMILY = 'bb64bb64-bb64-4b64-8b64-bb64bb64bb64';
const FINAL = 'cc64cc64-cc64-4c64-8c64-cc64cc64cc64';

describe.skipIf(!DATABASE_URL)('Story 6.43 — races over what a family sends (own-committing)', { timeout: 20_000 }, () => {
  let pool: pg.Pool;
  const created: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });
  afterAll(async () => {
    const admin = await pool.connect();
    try {
      await admin.query('DELETE FROM claims WHERE claim_case_id = ANY($1)', [created]);
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      await admin.query('DELETE FROM events_log WHERE stream_id = ANY($1)', [created]);
      await admin.query('COMMIT');
    } finally {
      admin.release();
      await pool.end();
    }
  });

  /** An open transaction in app scope. */
  async function open(): Promise<pg.PoolClient> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, PARIWAR);
    return client;
  }
  async function done<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await open();
    try {
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  /** `first` runs and stays uncommitted; `second` starts, is seen waiting for `lock`, and only then does the first commit. */
  async function race<A, B>(first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>, lock: 'advisory' | 'transactionid') {
    const [a, b] = [await open(), await open()];
    try {
      const winner = await first(a);
      const pid = await backendPid(b);
      const pending = second(b).then((value) => ({ value, reason: null }), (e: unknown) => ({ value: null, reason: (e as { reason?: string }).reason ?? String(e) }));
      await waitUntilWaitingForLock(pool, pid, lock);
      await a.query('COMMIT');
      const loser = await pending;
      await b.query(loser.reason === null ? 'COMMIT' : 'ROLLBACK');
      return { winner, loser };
    } finally {
      a.release();
      b.release();
    }
  }

  async function claimAt(state: 'appeal_stage_1' | 'appeal_stage_3'): Promise<ClaimId> {
    const claimCaseId = toClaimId(randomUUID());
    const deceased = toMemberId(randomUUID());
    created.push(claimCaseId);
    await done(async (client) => {
      const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
        projectClaimState(client, {
          claimCaseId, pariwarId: PARIWAR, deceasedMemberId: deceased, intakeChannels: ['member_app'], claimantActorId: FAMILY, eventType: eventType as never,
          payload: { from_state: from, to_state: to, trigger: 'test', actor: 'system', ...extra }, actorId: FAMILY,
        });
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: deceased, intake_channel: 'member_app', claimant_actor_id: FAMILY });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      await emit('verifier_review', 'denied', 'claim.verifier_denied');
      await initiateAppeal(client, { claimCaseId, pariwarId: PARIWAR, initiatedByActor: FAMILY, initiatedOnBehalf: false, actor: 'member' });
      if (state === 'appeal_stage_3') {
        await emit('appeal_stage_1', 'appeal_stage_2', 'claim.appeal_stage1_reviewed', { decision: 'advance' });
        await emit('appeal_stage_2', 'appeal_stage_3', 'claim.appeal_stage2_reviewed', { decision: 'advance' });
      }
    });
    return claimCaseId;
  }

  const text = (claimCaseId: ClaimId) => (c: pg.PoolClient) =>
    addAppealStatement(c, { claimCaseId, pariwarId: PARIWAR, statementId: claimAppealStatementId(randomUUID()), channel: 'member_app', familyWordsCiphertext: 'enc:v1:w', actorId: FAMILY, actorDisplay: null });
  const paper = (claimCaseId: ClaimId, paperId: ClaimAppealPaperId = claimAppealPaperId(randomUUID())) => (c: pg.PoolClient) =>
    addAppealPaper(c, { claimCaseId, pariwarId: PARIWAR, paperId, channel: 'member_app', objectKeyCiphertext: `enc:v1:${paperId}`, contentType: 'image/png', sizeBytes: 1, actorId: FAMILY, actorDisplay: null });
  const upheld = (claimCaseId: ClaimId) => (c: pg.PoolClient) =>
    decideAppealStage3(c, {
      claimCaseId, pariwarId: PARIWAR, reviewerActorId: FINAL, reviewerDisplay: 'Final', decision: 'upheld', dispositionCategory: null,
      rationaleCiphertext: prepareAppealCiphertext('enc:v1:s3'), actor: 'trustee', familySeen: { statements: 0, openedPaperIds: [] },
    });
  const sent = (claimCaseId: ClaimId) => done(async (c) => listAppealFamily(bindScopedDb(c), PARIWAR, claimCaseId));

  it('⭐ AC2 — the last "no" first: what the family sends a moment later is refused, and nothing is left behind', async () => {
    const cid = await claimAt('appeal_stage_3');
    const { winner, loser } = await race(upheld(cid), paper(cid), 'advisory');
    expect([winner.claimState, loser.reason]).toEqual(['denied', 'review_finished']);
    expect((await sent(cid)).papers).toHaveLength(0);
  });

  it('⭐ AC11 — the paper first, after the decider had opened everything: the last "no" waits for it, then is refused', async () => {
    const cid = await claimAt('appeal_stage_3');
    const { winner, loser } = await race(paper(cid), upheld(cid), 'advisory');
    expect([winner.replayed, loser.reason]).toEqual([false, 'unread']);
    expect((await sent(cid)).papers).toHaveLength(1);
  });

  it('⭐ F17 — a closure that holds only the claim ROW: the add waits for the row, and is refused', async () => {
    const cid = await claimAt('appeal_stage_1');
    const { loser } = await race(
      async (c) => {
        await c.query('SELECT 1 FROM claims WHERE claim_case_id = $1 FOR UPDATE', [cid]);
        await c.query(`UPDATE claim_appeals SET status = 'closed' WHERE claim_case_id = $1`, [cid]);
      },
      text(cid),
      'transactionid',
    );
    expect(loser.reason).toBe('review_finished');
    expect((await sent(cid)).statements).toHaveLength(0);
  });

  it('⭐ DL3 — two at the limit: one is saved, the other is told it is full', async () => {
    const cid = await claimAt('appeal_stage_1');
    for (let i = 1; i < APPEAL_FAMILY_MAX_PER_CHANNEL; i += 1) await done(text(cid));
    const { loser } = await race(text(cid), text(cid), 'advisory');
    expect(loser.reason).toBe('full');
    expect((await sent(cid)).statements).toHaveLength(APPEAL_FAMILY_MAX_PER_CHANNEL);
  });

  it('⭐ the SAME press twice at once: one row, and the second hears the first’s result', async () => {
    const cid = await claimAt('appeal_stage_1');
    const id = claimAppealPaperId(randomUUID());
    const { winner, loser } = await race(paper(cid, id), paper(cid, id), 'advisory');
    expect(loser.value).toEqual({ at: winner.at, replayed: true });
    expect((await sent(cid)).papers).toHaveLength(1);
  });

  it('⭐ AC10 — two readers darken one paper at once: one wins, and the other is told the paper changed', async () => {
    const cid = await claimAt('appeal_stage_1');
    const id = claimAppealPaperId(randomUUID());
    await done(paper(cid, id));
    const darken = (to: string) => (c: pg.PoolClient) =>
      darkenAppealPaper(bindScopedDb(c), {
        claimCaseId: cid, pariwarId: PARIWAR, paperId: id, drawnFromKeyCiphertext: `enc:v1:${id}`, objectKeyCiphertext: to, contentType: 'image/png', sizeBytes: 2, actorId: to, actorDisplay: to,
      });
    const { loser } = await race(darken('one'), darken('two'), 'transactionid');
    expect(loser.reason).toBe('paper_changed');
    expect((await sent(cid)).papers[0]).toMatchObject({ objectKeyCiphertext: 'one', originalKeyCiphertext: `enc:v1:${id}`, darkenedByDisplay: 'one' });
  });
});
