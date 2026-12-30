// Two people act on one poll at the same moment — Story 7.22 (AC 15).
//
// ⚠ THE RACE IS FORCED: A is held open until B is SEEN waiting for A (`_lock-wait.ts`), ⛔ not for a fixed time. Every act runs as `twt_app` on its
// own connection, with real COMMITs. ⭐ An act and a vote wait in the poll's QUEUE (`queueAtPoll`, an advisory lock): without it B never waits
// there, and the leg fails whatever the machine's load. ⚠ A second decision would also wait at the unique index, so the kind of wait matters.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type Db, bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { type MemberId, type PariwarId, type SurveyId, type UserId, memberId as toMemberId, pariwarId as toPariwarId, userId as toUserId } from '../../../src/ids/index.js';
import {
  SurveyNotFoundError,
  approve,
  approveDecision,
  createDraft,
  enterDecision,
  recordResponse,
  sendForApproval,
  stop,
  takeBack,
  withdrawDecision,
} from '../../../src/surveys/index.js';
import { backendPid, waitUntilWaitingForLock } from '../_lock-wait.js';
import { A, B, HOUR, QUESTION, draftInput, from } from './_world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const TIMEOUT = 20_000;
const REASON = { en: 'Two is too few.', hi: 'दो बहुत कम है।' };

type Act = (db: Db) => Promise<unknown>;

describe.skipIf(!DATABASE_URL)('polls — two people, one poll (own-committing)', () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  const users: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
  });

  afterAll(async () => {
    for (const table of ['survey_decisions', 'survey_responses', 'surveys', 'role_grants', 'members']) {
      await pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1::uuid[])`, [pariwars]);
    }
    await pool.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [users]);
    await pool.end();
  });

  interface World {
    readonly pid: PariwarId;
    readonly t: readonly UserId[];
    readonly writer: UserId;
    readonly surveyId: SurveyId;
  }

  async function begin(pid: PariwarId): Promise<pg.PoolClient> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    return client;
  }
  async function committed<T>(pid: PariwarId, act: (db: Db) => Promise<T>): Promise<T> {
    const client = await begin(pid);
    try {
      const out = await act(bindScopedDb(client));
      await client.query('COMMIT');
      return out;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }

  /** A fresh Pariwar with three trustees and a poll that waits, is open, or has ended. */
  async function world(state: 'waiting' | 'open' | 'ended'): Promise<World> {
    const pid = toPariwarId(randomUUID());
    pariwars.push(pid);
    const t = Array.from({ length: 3 }, () => toUserId(randomUUID()));
    const writer = toUserId(randomUUID());
    users.push(...t, writer);
    for (const id of [...t, writer]) await pool.query(`INSERT INTO users (id, display_name) VALUES ($1, 'Someone')`, [id]);
    for (const id of t) {
      await pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'trustee_panel', 'pariwar', $3)`, [id, pid, pid]);
    }
    const { surveyId } = await committed(pid, (db) => createDraft(db, draftInput(pid, writer)));
    await committed(pid, (db) => sendForApproval(db, pid, surveyId, writer));
    if (state !== 'waiting') await committed(pid, (db) => approve(db, { pariwarId: pid, surveyId, actorId: t[0]!, actorDisplay: 'T', submission: 1 }));
    if (state === 'ended') await pool.query('UPDATE surveys SET valid_from = $2, valid_until = $3 WHERE survey_id = $1', [surveyId, from(-HOUR), from(-1000)]);
    return { pid, t, writer, surveyId };
  }
  async function member(pid: PariwarId): Promise<MemberId> {
    const id = toMemberId(randomUUID());
    await pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [id, pid]);
    return id;
  }

  /**
   * A acts and is held open; B acts and is seen WAITING for A; then A commits. Returns what B got (`null` = it succeeded).
   */
  async function race(pid: PariwarId, actA: Act, actB: Act, waitsFor: 'advisory' | 'transactionid' = 'advisory'): Promise<unknown> {
    const a = await begin(pid);
    const b = await begin(pid);
    let bError: unknown = null;
    try {
      const bPid = await backendPid(b);
      await actA(bindScopedDb(a));
      const bDone = actB(bindScopedDb(b)).then(
        () => b.query('COMMIT').then(() => undefined),
        (err: unknown) => {
          bError = err;
        },
      );
      await waitUntilWaitingForLock(pool, bPid, waitsFor);
      await a.query('COMMIT');
      await bDone;
    } finally {
      await a.query('ROLLBACK').catch(() => undefined);
      await b.query('ROLLBACK').catch(() => undefined);
      a.release();
      b.release();
    }
    return bError;
  }

  const by = (w: World, i: number) => ({ pariwarId: w.pid, surveyId: w.surveyId, actorId: w.t[i]!, actorDisplay: `T${i}` });
  const approveBy = (w: World, i: number): Act => (db) => approve(db, { ...by(w, i), submission: 1 });
  const stopBy = (w: World, i: number): Act => (db) => stop(db, { ...by(w, i), note: 'x' });
  const enterBy = (w: World, i: number, optionId = A, reason: typeof REASON | null = null): Act => (db) =>
    enterDecision(db, { ...by(w, i), optionIds: [optionId], other: null, reason });
  const voteBy = (w: World, memberId: MemberId, optionId = A): Act => (db) =>
    recordResponse(db, { pariwarId: w.pid, surveyId: w.surveyId, memberId, answers: [{ question_id: QUESTION, selected_option_ids: [optionId] }] });

  const stored = async (w: World) => {
    const { rows } = await pool.query<{ status: string; approved_by: string | null; submitted: boolean; decisions: number; votes: number }>(
      `SELECT s.status, s.tone_signoff_reviewed_by AS approved_by, s.submitted_at IS NOT NULL AS submitted,
              (SELECT count(*)::int FROM survey_decisions d WHERE d.survey_id = s.survey_id) AS decisions,
              (SELECT count(*)::int FROM survey_responses r WHERE r.survey_id = s.survey_id) AS votes
         FROM surveys s WHERE s.survey_id = $1`,
      [w.surveyId],
    );
    return rows[0]!;
  };
  const OUT_OF_DATE = expect.objectContaining({ code: 'survey.invalid_state' });
  const refusedWith = (code: string) => expect.objectContaining({ name: 'SurveyActRefusedError', code });

  it('⭐⭐ two trustees approve the same poll: the first one stands, the second is told the page is out of date', async () => {
    const w = await world('waiting');
    expect(await race(w.pid, approveBy(w, 0), approveBy(w, 1))).toEqual(OUT_OF_DATE);
    expect(await stored(w)).toMatchObject({ status: 'published', approved_by: w.t[0] });
  }, TIMEOUT);

  it('⭐⭐ an approval and a taking back, both ways round: exactly one succeeds', async () => {
    const back = (w: World): Act => (db) => takeBack(db, w.pid, w.surveyId);
    const w1 = await world('waiting');
    expect(await race(w1.pid, approveBy(w1, 0), back(w1))).toEqual(OUT_OF_DATE);
    expect(await stored(w1)).toMatchObject({ status: 'published' });
    const w2 = await world('waiting');
    expect(await race(w2.pid, back(w2), approveBy(w2, 0))).toEqual(OUT_OF_DATE);
    expect(await stored(w2)).toMatchObject({ status: 'draft', approved_by: null, submitted: false });
  }, TIMEOUT);

  it('⭐⭐ a stop and a decision, both ways round: exactly one succeeds', async () => {
    const w1 = await world('ended');
    expect(await race(w1.pid, stopBy(w1, 0), enterBy(w1, 1))).toEqual(OUT_OF_DATE);
    expect(await stored(w1)).toMatchObject({ status: 'closed', decisions: 0 });
    const w2 = await world('ended');
    expect(await race(w2.pid, enterBy(w2, 1), stopBy(w2, 0))).toEqual(refusedWith('survey.decision_waiting'));
    expect(await stored(w2)).toMatchObject({ status: 'published', decisions: 1 });
  }, TIMEOUT);

  it('⭐⭐ two decisions: one waits, the other is told so', async () => {
    const w = await world('ended');
    expect(await race(w.pid, enterBy(w, 0), enterBy(w, 1, B))).toEqual(refusedWith('survey.decision_exists'));
    expect(await stored(w)).toMatchObject({ decisions: 1 });
  }, TIMEOUT);

  it('⭐⭐ approving a decision and withdrawing it, both ways round: exactly one succeeds', async () => {
    for (const approveFirst of [true, false]) {
      const w = await world('ended');
      const { decisionId } = await committed(w.pid, (db) => enterDecision(db, { ...by(w, 0), optionIds: [A], other: null, reason: null }));
      const yes: Act = (db) => approveDecision(db, { ...by(w, 1), decisionId });
      const no: Act = (db) => withdrawDecision(db, { ...by(w, 2), decisionId });
      expect(await race(w.pid, approveFirst ? yes : no, approveFirst ? no : yes)).toEqual(OUT_OF_DATE);
      const { rows } = await pool.query<{ approved: boolean; withdrawn: boolean }>(
        'SELECT approved_at IS NOT NULL AS approved, withdrawn_at IS NOT NULL AS withdrawn FROM survey_decisions WHERE decision_id = $1',
        [decisionId],
      );
      expect(rows).toEqual([{ approved: approveFirst, withdrawn: !approveFirst }]);
    }
  }, TIMEOUT);

  it('⭐⭐ a vote and a stop: one that came first is kept but does not count, one that came second is refused', async () => {
    const w1 = await world('open');
    expect(await race(w1.pid, voteBy(w1, await member(w1.pid)), stopBy(w1, 0))).toBeNull();
    expect(await stored(w1)).toMatchObject({ status: 'closed', votes: 1 });
    const w2 = await world('open');
    expect(await race(w2.pid, stopBy(w2, 0), voteBy(w2, await member(w2.pid)))).toEqual(OUT_OF_DATE);
    expect(await stored(w2)).toMatchObject({ status: 'closed', votes: 0 });
  }, TIMEOUT);

  /** The poll ends in `ms`. */
  const endIn = (w: World, ms: number) => pool.query('UPDATE surveys SET valid_until = $2 WHERE survey_id = $1', [w.surveyId, from(ms)]);
  const until = (at: number) => new Promise((r) => setTimeout(r, Math.max(0, at - Date.now())));

  it('⭐⭐ a vote held open while a decision is entered: the decision waits, and its leading choice includes that vote', async () => {
    const w = await world('open');
    const m = await member(w.pid);
    await endIn(w, 1_500);
    const end = Date.now() + 1_500;
    // The vote for B lands before the end and is not committed. After the end somebody decides on A, without a reason: had that vote not
    // counted, nobody would have voted and no reason would be owed.
    const a = await begin(w.pid);
    const b = await begin(w.pid);
    try {
      await voteBy(w, m, B)(bindScopedDb(a));
      await until(end + 50);
      const bPid = await backendPid(b);
      const decided = enterBy(w, 0)(bindScopedDb(b)).then(() => null, (e: unknown) => e);
      await waitUntilWaitingForLock(pool, bPid, 'advisory');
      await a.query('COMMIT');
      expect(await decided).toEqual(refusedWith('survey.reason_required'));
    } finally {
      for (const c of [a, b]) {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    }
    await committed(w.pid, enterBy(w, 0, A, REASON) as (db: Db) => Promise<unknown>);
    expect(await stored(w)).toMatchObject({ votes: 1, decisions: 1 });
  }, TIMEOUT);

  it('⭐⭐ a vote whose transaction began before the end and reached the poll after a decision was entered is refused', async () => {
    const w = await world('open');
    const m = await member(w.pid);
    await endIn(w, 1_500);
    const end = Date.now() + 1_500;
    const voter = await begin(w.pid);
    try {
      // Its transaction is older than the end: `now()` would let the vote in. ⚠ Asked, or a slow machine makes this leg prove nothing.
      const { rows } = await voter.query('SELECT now() < valid_until AS before FROM surveys WHERE survey_id = $1', [w.surveyId]);
      expect(rows).toEqual([{ before: true }]);
      await until(end + 50);
      await committed(w.pid, enterBy(w, 0));
      await expect(voteBy(w, m)(bindScopedDb(voter))).rejects.toEqual(OUT_OF_DATE);
    } finally {
      await voter.query('ROLLBACK').catch(() => undefined);
      voter.release();
    }
    expect(await stored(w)).toMatchObject({ votes: 0, decisions: 1 });
  }, TIMEOUT);

  it('⭐⭐ a vote that WAITED for the poll across the end is refused: the clock is read after the lock', async () => {
    const w = await world('open');
    const m = await member(w.pid);
    await endIn(w, 1_500);
    const end = Date.now() + 1_500;
    // Something holds the poll across its end (here: a trustee looking at the row for an act that is then given up).
    const holder: Act = (db) => stop(db, { ...by(w, 0), note: 'x' });
    const a = await begin(w.pid);
    const b = await begin(w.pid);
    try {
      await holder(bindScopedDb(a));
      const bPid = await backendPid(b);
      const voted = voteBy(w, m)(bindScopedDb(b)).then(() => null, (e: unknown) => e);
      await waitUntilWaitingForLock(pool, bPid, 'advisory');
      // It was waiting before the end, or this leg proves nothing.
      const { rows } = await pool.query('SELECT clock_timestamp() < valid_until AS before FROM surveys WHERE survey_id = $1', [w.surveyId]);
      expect(rows).toEqual([{ before: true }]);
      await until(end + 50);
      await a.query('ROLLBACK');
      expect(await voted).toEqual(OUT_OF_DATE);
    } finally {
      for (const c of [a, b]) {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    }
    expect(await stored(w)).toMatchObject({ status: 'published', votes: 0 });
  }, TIMEOUT);

  it('⭐ the same member votes twice at once: one vote', async () => {
    const w = await world('open');
    const m = await member(w.pid);
    expect(await race(w.pid, voteBy(w, m), voteBy(w, m, B), 'transactionid')).toEqual(expect.objectContaining({ code: 'survey.already_responded' }));
    expect(await stored(w)).toMatchObject({ votes: 1 });
  }, TIMEOUT);

  /** Wait until the session `pid` is held up by another one, whatever the lock. */
  const blocked = async (pid: number): Promise<void> => {
    const deadline = Date.now() + 5_000;
    for (;;) {
      const { rows } = await pool.query<{ n: number }>('SELECT cardinality(pg_blocking_pids($1)) AS n', [pid]);
      if (rows[0]!.n > 0) return;
      if (Date.now() > deadline) throw new Error(`session ${pid} was never held up`);
      await new Promise((r) => setTimeout(r, 20));
    }
  };

  it('⭐⭐ a vote that arrives while a stop waits stands behind it: steady voting cannot keep a trustee waiting', async () => {
    const w = await world('open');
    const [m1, m2] = [await member(w.pid), await member(w.pid)];
    const [first, trustee, later] = [await begin(w.pid), await begin(w.pid), await begin(w.pid)];
    try {
      await voteBy(w, m1)(bindScopedDb(first));
      const trusteePid = await backendPid(trustee);
      const stopped = stopBy(w, 0)(bindScopedDb(trustee)).then(() => trustee.query('COMMIT'));
      await blocked(trusteePid);
      // With the row lock alone this vote is let in at once, ahead of the trustee. ⚠ Asked as "is it blocked", ⛔ not by the kind of lock: that is
      // what the member and the trustee would see.
      const laterPid = await backendPid(later);
      const voted = voteBy(w, m2)(bindScopedDb(later)).then(() => null, (e: unknown) => e);
      await blocked(laterPid);
      await first.query('COMMIT');
      await stopped;
      expect(await voted).toEqual(OUT_OF_DATE);
    } finally {
      // ⚠ The trustee LAST: its statement ends only when both voters have let go.
      for (const c of [first, later, trustee]) {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    }
    expect(await stored(w)).toMatchObject({ status: 'closed', votes: 1 });
  }, TIMEOUT);

  it('⭐ another Pariwar`s request naming this poll is a 404 at once: it never queues in front of this poll`s votes', async () => {
    const [w, other] = [await world('open'), await world('waiting')];
    const m = await member(w.pid);
    const a = await begin(w.pid);
    const b = await begin(other.pid);
    try {
      await voteBy(w, m)(bindScopedDb(a));
      await b.query(`SET LOCAL lock_timeout = '2s'`); // a key without the Pariwar would wait here for the open vote
      await expect(stop(bindScopedDb(b), { ...by(other, 0), surveyId: w.surveyId, note: 'x' })).rejects.toBeInstanceOf(SurveyNotFoundError);
      await a.query('COMMIT');
    } finally {
      for (const c of [a, b]) {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    }
  }, TIMEOUT);

  it('⭐ votes do not wait for each other', async () => {
    const w = await world('open');
    const [m1, m2] = [await member(w.pid), await member(w.pid)];
    const a = await begin(w.pid);
    try {
      await voteBy(w, m1)(bindScopedDb(a));
      await committed(w.pid, voteBy(w, m2) as (db: Db) => Promise<unknown>); // while the first is still open
      await a.query('COMMIT');
    } finally {
      await a.query('ROLLBACK').catch(() => undefined);
      a.release();
    }
    expect(await stored(w)).toMatchObject({ votes: 2 });
  }, TIMEOUT);
});
