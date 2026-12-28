// Story 6.22c — true two-connection races (own-committing): AC3 (one finding), AC6 / AC15 (finding, authorise and withdraw against the cycle
// COMMIT), AC8 (the filing code), AC11 (one live authorisation), AC15 (the lock order). Each waits on a REAL lock (`pg_stat_activity`), ⛔ a sleep.
//
// ⚠ OWN-COMMITTING: a FRESH random Pariwar per test; cleanup table by table in replica mode — fixture cleanup ONLY.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  addSuccessionProof,
  authoriseSuccession,
  commitCycleFreeze,
  recordSuccessionClaim,
  voteOnFrozenClaim,
  withHandoverHold,
  withdrawSuccession,
} from '../../../src/claim/index.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import {
  claimId as toClaimId,
  claimSuccessionClaimId,
  claimSuccessionProofId,
  pariwarId as toPariwarId,
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { driveClaimTo, enterAppScope, seedNomineeDeclaration, seedNomineeNameCheck, seedRoleGrant, seedContributionAmount } from '../_helpers.js';
import { HELPLINE, found, raise, toldDaysAgo } from './_nominee-finding-fixtures.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const TIMEOUT = 60_000;
const PA = 'b3b3b3b3-0000-4000-8000-00000000d105';

describe.skipIf(!DATABASE_URL)('Story 6.22c — races (two connections, own-committing)', () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false, connectionTimeoutMillis: 5000 });
  });
  afterAll(async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const { rows } = await c.query<{ table_name: string }>(
        `SELECT c.table_name FROM information_schema.columns c JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
          WHERE c.table_schema = 'public' AND c.column_name = 'pariwar_id' AND t.table_type = 'BASE TABLE'`,
      );
      for (const { table_name } of rows) await c.query(`DELETE FROM "${table_name}" WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      console.error('[nominee-finding-concurrency.spec] cleanup:', (e as Error).message);
    } finally {
      c.release();
    }
    await pool.end();
  });

  async function openTx(pid: PariwarId) {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    const end = (sql: 'COMMIT' | 'ROLLBACK') => async () => {
      await client.query(sql);
      client.release();
    };
    return { client, backendPid: rows[0]!.pid, commit: end('COMMIT'), rollback: end('ROLLBACK') };
  }
  async function onOwnTx<T>(pid: PariwarId, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const tx = await openTx(pid);
    try {
      const out = await fn(tx.client);
      await tx.commit();
      return out;
    } catch (err) {
      await tx.rollback().catch(() => undefined);
      throw err;
    }
  }
  async function waitUntilBlocked(backendPid: number): Promise<void> {
    for (let i = 0; i < 200; i += 1) {
      const { rows } = await pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE pid = $1 AND wait_event_type = 'Lock'`, [backendPid]);
      if (rows[0]!.n === 1) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`backend ${backendPid} never blocked on a lock`);
  }
  /** `first` holds its locks; `second` starts and is SEEN waiting; `first` commits; both outcomes come back. */
  async function race<A, B>(pid: PariwarId, first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>) {
    const a = await openTx(pid);
    const b = await openTx(pid);
    const ra = await first(a.client);
    const pending = second(b.client).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    );
    await waitUntilBlocked(b.backendPid);
    await a.commit();
    const rb = await pending;
    await (rb.ok ? b.commit() : b.rollback());
    return { first: ra, second: rb };
  }
  const why = (r: { ok: boolean; error?: unknown }) => (r.ok ? 'SUCCEEDED' : ((r.error as { reason?: string }).reason ?? String(r.error)));

  /** A claim complete for approval, in its own Pariwar, with 1 or 2 nominees. */
  async function world(nominees: 1 | 2) {
    const pid = toPariwarId(randomUUID());
    pariwars.push(pid);
    const mid = randomUUID();
    const cid = toClaimId(randomUUID());
    const trustees = await onOwnTx(pid, async (c) => {
      await c.query('RESET ROLE');
      const db = bindScopedDb(c);
      const ids = [];
      for (let i = 0; i < 2; i += 1) ids.push(await seedRoleGrant(db, pid, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid }));
      await enterAppScope(c, pid);
      await seedNomineeDeclaration(db, pid, mid, { nominees: nominees === 1 ? [{}] : [{}, {}] });
      await driveClaimTo(c, pid, cid, mid, 'verifier_approved');
      await seedNomineeNameCheck(c, pid, cid);
      return ids;
    });
    return { pid, mid, cid, trustees: trustees as [string, string] };
  }
  const on = (client: pg.PoolClient, w: { cid: ClaimId; pid: PariwarId }) => ({ client, cid: w.cid, pid: w.pid });
  const vote = (c: pg.PoolClient, w: { cid: ClaimId; pid: PariwarId }) =>
    voteOnFrozenClaim(c, { claimCaseId: w.cid, pariwarId: w.pid, outcome: 'approved', reasonCode: null, rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
  const commit = async (c: pg.PoolClient, w: { pid: PariwarId }) => {
    await seedContributionAmount(c, w.pid);
    return (await commitCycleFreeze(c, { pariwarId: w.pid, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' })).committedClaimIds;
  };
  const stateOf = (w: { cid: ClaimId; pid: PariwarId }) =>
    onOwnTx(w.pid, async (c) => (await c.query<{ s: string }>('SELECT current_state::text AS s FROM claims WHERE claim_case_id = $1', [w.cid])).rows[0]!.s);
  const act = (w: { cid: ClaimId; pid: PariwarId }, actorId: string) => ({ claimCaseId: w.cid, pariwarId: w.pid, actorId, actorDisplay: 'Staff', actor: 'operator' as const });

  it('AC3 — two concurrent findings on one doubt ⇒ exactly ONE', async () => {
    const w = await world(2);
    const r = await onOwnTx(w.pid, (c) => raise(on(c, w)));
    const out = await race(w.pid, (c) => found(on(c, w), r.investigationId), (c) => found(on(c, w), r.investigationId, 'not_took_part', { actorId: randomUUID() }));
    expect(why(out.second)).toBe('already_decided');
    const n = await onOwnTx(w.pid, async (c) => (await c.query('SELECT 1 FROM claim_nominee_findings WHERE claim_case_id = $1', [w.cid])).rowCount);
    expect(n).toBe(1);
  }, TIMEOUT);

  it('⭐ AC6 — the COMMIT first ⇒ the doubt is told `claim_committed`; the FINDING first ⇒ the claim is ⛔ committed', async () => {
    const a = await world(2);
    await onOwnTx(a.pid, (c) => vote(c, a));
    const one = await race(a.pid, (c) => commit(c, a), (c) => raise(on(c, a)));
    expect(one.first).toEqual([a.cid]);
    expect(why(one.second)).toBe('claim_committed');

    const b = await world(2);
    await onOwnTx(b.pid, (c) => vote(c, b));
    const r = await onOwnTx(b.pid, (c) => raise(on(c, b)));
    const two = await race(b.pid, (c) => found(on(c, b), r.investigationId), (c) => commit(c, b));
    expect(two.first.movedBackClaimIds).toEqual([b.cid]);
    expect(two.second).toMatchObject({ ok: true, value: [] });
    expect(await stateOf(b)).toBe('verifier_approved');
  }, TIMEOUT);

  it('AC15 — while a finding WAITS for the death’s intake key it holds ⛔ claim row (the key comes first)', async () => {
    const w = await world(2);
    const r = await onOwnTx(w.pid, (c) => raise(on(c, w)));
    const holder = await openTx(w.pid);
    await withHandoverHoldOpen(holder.client, w);
    const f = await openTx(w.pid);
    const pending = found(on(f.client, w), r.investigationId).then(() => 'done', (e: unknown) => String(e));
    await waitUntilBlocked(f.backendPid);
    // NOWAIT: the row is free.
    await onOwnTx(w.pid, (c) => c.query('SELECT 1 FROM claims WHERE claim_case_id = $1 FOR UPDATE NOWAIT', [w.cid]));
    await holder.client.query('SELECT pg_advisory_unlock_all()');
    expect(await pending).toBe('done');
    await f.commit();
    await holder.commit();
  }, TIMEOUT);
  /** Hold the shared handover key the way `withHandoverHold` does, without letting go. */
  async function withHandoverHoldOpen(c: pg.PoolClient, w: { pid: PariwarId; mid: string }): Promise<void> {
    const { intakeAdvisoryLockKey } = await import('../../../src/claim/index.js');
    await c.query('SELECT pg_advisory_lock_shared($1)', [intakeAdvisoryLockKey(w.pid, w.mid).toString()]);
  }

  it('⭐ AC8 — a code being minted when the finding lands: the finding WAITS, then deletes it — ⛔ code outlives the finding', async () => {
    const w = await world(2);
    const r = await onOwnTx(w.pid, (c) => raise(on(c, w)));
    const minting = await openTx(w.pid);
    const f = await openTx(w.pid);
    let pending: Promise<unknown> = Promise.resolve();
    await withHandoverHold(minting.client, w.pid, w.mid as never, async () => {
      pending = found(on(f.client, w), r.investigationId);
      await waitUntilBlocked(f.backendPid);
      // Minted on ANOTHER connection, as `requestOtp` does.
      await pool.query(
        `INSERT INTO member_auth_otps (mobile_blind_index, member_id, intent, action_context, otp_hash, expires_at) VALUES ($1, $2, 'step_up', 'claim_handover', 'h', now() + interval '3 minutes')`,
        [`handover:${w.mid}`, w.mid],
      );
    });
    await pending;
    await f.commit();
    await minting.commit();
    expect((await pool.query('SELECT 1 FROM member_auth_otps WHERE member_id = $1 AND consumed_at IS NULL', [w.mid])).rowCount).toBe(0);
  }, TIMEOUT);

  describe('AC11 / AC13 / AC15 — a succession payment', () => {
    async function twoRecorded() {
      const w = await world(1);
      const ids = await onOwnTx(w.pid, async (c) => {
        const r = await raise(on(c, w));
        await found(on(c, w), r.investigationId);
        await toldDaysAgo(on(c, w), r.investigationId, r.rootVersionId, 16);
        const out: string[] = [];
        for (let i = 0; i < 2; i += 1) {
          const id = claimSuccessionClaimId(randomUUID());
          await recordSuccessionClaim(c, {
            ...act(w, HELPLINE), successionClaimId: id, nameCiphertext: 'enc:v1:n', mobileCiphertext: 'enc:v1:m', addressCiphertext: 'enc:v1:a', relationship: 'son', noteCiphertext: null, confirmedNotAPersonFound: true,
          });
          await addSuccessionProof(c, { ...act(w, HELPLINE), successionClaimId: id, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: 'enc:v1:k', contentType: 'image/png', sizeBytes: 1 });
          out.push(id);
        }
        // The second gives way to the first, so the first can be agreed to and nothing waits. ⛔ Both ways: the writer refuses that now.
        await c.query('RESET ROLE');
        await c.query(
          `UPDATE claim_succession_claims SET yields_to_id = $2, yield_basis = 'agrees', yield_note_ciphertext = 'enc:v1:y', yielded_by_actor_id = 'x', yielded_by_display = 'X', yielded_at = now() WHERE succession_claim_id = $1`,
          [out[1], out[0]],
        );
        return out as [string, string];
      });
      return { ...w, ids };
    }
    const authorise = (c: pg.PoolClient, w: { cid: ClaimId; pid: PariwarId }, id: string, trustee: string) =>
      authoriseSuccession(c, { ...act(w, trustee), successionClaimId: id as never, noteCiphertext: 'enc:v1:ok' });

    it('⭐ two trustees agreeing to two people at once ⇒ ONE live authorisation', async () => {
      const w = await twoRecorded();
      const out = await race(w.pid, (c) => authorise(c, w, w.ids[0], w.trustees[0]), (c) => authorise(c, w, w.ids[1], w.trustees[1]));
      expect(why(out.second)).toBe('another_authorised');
      const n = await onOwnTx(w.pid, async (c) => (await c.query(`SELECT 1 FROM claim_succession_claims WHERE claim_case_id = $1 AND status = 'authorised' AND voided_at IS NULL`, [w.cid])).rowCount);
      expect(n).toBe(1);
    }, TIMEOUT);

    it('⭐ AC15 — a yes against the COMMIT: the commit first ⇒ the trustee is told `claim_committed`, and ⛔ a second person is agreed to', async () => {
      const w = await twoRecorded();
      await onOwnTx(w.pid, async (tx) => {
        await authorise(tx, w, w.ids[0], w.trustees[0]);
        await tx.query('RESET ROLE');
        await tx.query(`UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'n', claimant_mobile_ciphertext = 'm', claimant_address_ciphertext = 'a', claimant_succession_claim_id = $2 WHERE claim_case_id = $1`, [w.cid, w.ids[0]]);
        await enterAppScope(tx, w.pid);
        await seedNomineeNameCheck(tx, w.pid, w.cid, { reuseAccounts: true, contact: 'skip' });
        await vote(tx, w);
      });
      const out = await race(w.pid, (tx) => commit(tx, w), (tx) => authorise(tx, w, w.ids[1], w.trustees[1]));
      expect(out.first).toEqual([w.cid]);
      expect(why(out.second)).toBe('claim_committed');
    }, TIMEOUT);

    it('⭐ taking the yes back against the COMMIT, both orders: committed ⇒ `claim_committed`; taken back first ⇒ ⛔ committed', async () => {
      const voted = async () => {
        const w = await twoRecorded();
        await onOwnTx(w.pid, async (c) => {
          await authorise(c, w, w.ids[0], w.trustees[0]);
          await c.query('RESET ROLE');
          await c.query(`UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'n', claimant_mobile_ciphertext = 'm', claimant_address_ciphertext = 'a', claimant_succession_claim_id = $2 WHERE claim_case_id = $1`, [w.cid, w.ids[0]]);
          await enterAppScope(c, w.pid);
          await seedNomineeNameCheck(c, w.pid, w.cid, { reuseAccounts: true, contact: 'skip' });
          await vote(c, w);
        });
        return w;
      };
      const withdraw = (c: pg.PoolClient, w: Awaited<ReturnType<typeof voted>>) =>
        withdrawSuccession(c, { ...act(w, w.trustees[1]), successionClaimId: w.ids[0] as never, noteCiphertext: 'enc:v1:back' });
      const a = await voted();
      const one = await race(a.pid, (c) => commit(c, a), (c) => withdraw(c, a));
      expect(one.first).toEqual([a.cid]);
      expect(why(one.second)).toBe('claim_committed');
      const b = await voted();
      const two = await race(b.pid, (c) => withdraw(c, b), (c) => commit(c, b));
      expect(two.first.movedBackClaimIds).toEqual([b.cid]);
      expect(two.second).toMatchObject({ ok: true, value: [] });
      expect(await stateOf(b)).toBe('verifier_approved');
    }, TIMEOUT);
  });
});
