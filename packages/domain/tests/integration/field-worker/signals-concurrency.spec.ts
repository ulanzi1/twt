// Story 13.6 code review (checklist family 2 — REAL GAP) — true two-connection races on the PATTERN store, live. The partial UNIQUE index
// (`field_worker_signals_one_open_uq`, I7) and the single `UPDATE … AND status = 'open'` (I6) are named as the race backstops; every other
// spec of this story is sequential. Own pool, own COMMITs (a race needs real concurrent commits), a FRESH Pariwar; cleanup by that Pariwar
// under `session_replication_role = 'replica'` (the table refuses DELETE; replica mode disables its FK, so patterns go FIRST).
//
//   (a1) FORCED — two reviews of ONE open pattern: the first HOLDS the row lock uncommitted, the second is started and read BLOCKED in
//        `pg_stat_activity`, then the first commits — the second wakes, re-evaluates `status = 'open'` against the new row version and
//        matches nothing: `FieldWorkerSignalAlreadyReviewedError`. ⚠ Without `AND status = 'open'` the second UPDATE would match the now
//        reviewed row and the guard trigger would refuse it with a raw P0001 — a 500 for the API, not a 409 (the mutant of this leg).
//   (a2) FREE — the same race, 6 rounds, a barrier: exactly one review is recorded, the other is AlreadyReviewed, ⛔ 40P01 / 40001.
//   (b1) FORCED — two opens of the same (worker, kind): the first HOLDS the unique entry uncommitted, the second blocks on it, the first
//        commits — the second's `ON CONFLICT DO NOTHING` returns no row: `FieldWorkerSignalAlreadyOpenError` (the lost race), and ONE
//        row exists. ⚠ Without the `ON CONFLICT` clause the second would die with a raw 23505 instead (the mutant of this leg).
//   (b2) FREE — the same race, 6 rounds.
//   (c)  the TICK RACE (`many_signups`' upper bound): a review that COMMITS after the sweep's transaction began is stamped later than that
//        transaction's `now()` — and so are the captures after it. The sweep's read then must open NOTHING for that worker (it used to
//        return a candidate whose `window_from` was ≥ `window_to`, which `field_worker_signals_window_check` refuses with 23514 on every
//        tick); a transaction that began AFTER the review sees the candidate (the CONTROL).
// Every error code is read as `err.code ?? err.cause?.code`.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { findSignalCandidates, type FieldWorkerSignalThresholds } from '../../../src/attribution-code/signals.js';
import {
  FieldWorkerSignalAlreadyOpenError,
  FieldWorkerSignalAlreadyReviewedError,
  openSignal,
  reviewSignal,
} from '../../../src/field-worker/signals.js';
import { fieldWorkerId as toFieldWorkerId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { ownerScope, typedCode, workerWithCode } from '../attribution-code/_signal-fixtures.js';
import { enterAppScope } from '../_helpers.js';

const PARIWAR = randomUUID();
const P = toPariwarId(PARIWAR);
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const code = (): string => String(100000 + Math.floor(Math.random() * 899999));
const codeOf = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

/** A two-party rendezvous: both arrive, then both proceed; rejects after `timeoutMs` if one never arrives. */
function barrier(timeoutMs = 4_000): () => Promise<void> {
  let release!: () => void;
  let fail!: (e: Error) => void;
  const gate = new Promise<void>((resolve, reject) => {
    release = resolve;
    fail = reject;
  });
  gate.catch(() => undefined);
  const timer = setTimeout(() => fail(new Error('barrier: the second racer never arrived')), timeoutMs);
  let arrived = 0;
  return () => {
    arrived += 1;
    if (arrived === 2) {
      clearTimeout(timer);
      release();
    }
    return gate;
  };
}

const T: FieldWorkerSignalThresholds = {
  manySignupsCount: 3,
  manySignupsWindowHours: 24,
  fewCheckedMin: 4,
  fewCheckedLookbackDays: 90,
  fewCheckedAgeDays: 30,
  fewCheckedPercent: 25,
};

describe.skipIf(!hasDatabase)('field_worker_signals — two-connection concurrency (own-committing; Story 13.6 review)', () => {
  let pool: pg.Pool;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[field-worker-signals-concurrency pool]', err.message));
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      await admin.query('DELETE FROM field_worker_signals WHERE pariwar_id = $1', [PARIWAR]);
      await admin.query('DELETE FROM member_attribution WHERE pariwar_id = $1', [PARIWAR]);
      await admin.query('DELETE FROM members WHERE pariwar_id = $1', [PARIWAR]);
      await admin.query('DELETE FROM field_worker_attribution_codes WHERE pariwar_id = $1', [PARIWAR]);
      await admin.query('DELETE FROM field_workers WHERE pariwar_id = $1', [PARIWAR]);
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[field-worker signals-concurrency.spec] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  /** One committed transaction on its own connection. */
  async function committed<R>(fn: (c: pg.PoolClient) => Promise<R>): Promise<R> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const v = await fn(c);
      await c.query('COMMIT');
      return v;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  const committedWorker = async (c = code()): Promise<{ id: string; code: string }> => {
    const id = await committed((client) => workerWithCode(client, P, c));
    return { id, code: c };
  };

  /** Open a pattern as the sweep does (owner posture, scoped) on the given connection. */
  async function openOn(client: pg.PoolClient, workerId: string, kind: 'many_signups' | 'few_identity_checked' = 'many_signups'): Promise<string> {
    await ownerScope(client, PARIWAR);
    const now = (await client.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
    const r = await openSignal(client, {
      pariwarId: P,
      signalId: randomUUID(),
      fieldWorkerId: toFieldWorkerId(workerId),
      kind,
      windowFrom: new Date(now.getTime() - 86_400_000),
      windowTo: now,
      observed: 25,
      checked: kind === 'few_identity_checked' ? 1 : null,
      thresholdCount: 20,
      thresholdPercent: kind === 'few_identity_checked' ? 25 : null,
    });
    return r.signalId;
  }

  /** The officer's review, as `twt_app` under the Pariwar's scope (the API's posture) on the given connection. */
  async function reviewOn(client: pg.PoolClient, workerId: string, signalId: string, outcome: 'has_reason' | 'concern_confirmed' = 'has_reason'): Promise<{ reviewedAt: Date }> {
    await enterAppScope(client, PARIWAR);
    return reviewSignal(client, {
      pariwarId: P,
      fieldWorkerId: toFieldWorkerId(workerId),
      signalId,
      outcome,
      context: null,
      noteCiphertext: 'enc:v1:sealed-note',
      reviewedBy: randomUUID(),
      reviewedByDisplay: 'Meera Pariwar-Admin',
    });
  }

  /** Poll `pg_stat_activity` until `pid` is waiting on a LOCK: a leg that never blocks fails, it does not pass. */
  async function waitUntilBlocked(pid: number, timeoutMs = 5_000): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const r = await pool.query<{ wait_event_type: string | null }>('SELECT wait_event_type FROM pg_stat_activity WHERE pid = $1', [pid]);
      if (r.rows[0]?.wait_event_type === 'Lock') return;
      if (Date.now() > deadline) throw new Error(`the second act (backend ${String(pid)}) never blocked behind the first`);
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /** A FORCED interleaving: `first` HOLDS its lock / unique entry uncommitted, `second` is seen BLOCKED behind it, then `first` commits. */
  async function forced<A, B>(first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>): Promise<{ first: A; second: PromiseSettledResult<B> }> {
    const holder = await pool.connect();
    const waiter = await pool.connect();
    let holderOpen = false;
    let waiterOpen = false;
    try {
      await holder.query('BEGIN');
      holderOpen = true;
      const firstValue = await first(holder);
      await waiter.query('BEGIN');
      waiterOpen = true;
      const waiterPid = (await waiter.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      const pending = Promise.allSettled([second(waiter)]);
      await waitUntilBlocked(waiterPid);
      await holder.query('COMMIT');
      holderOpen = false;
      const [outcome] = await pending;
      if (outcome!.status === 'fulfilled') await waiter.query('COMMIT');
      else await waiter.query('ROLLBACK');
      waiterOpen = false;
      return { first: firstValue, second: outcome! };
    } finally {
      if (holderOpen) await holder.query('ROLLBACK').catch(() => undefined);
      if (waiterOpen) await waiter.query('ROLLBACK').catch(() => undefined);
      holder.release();
      waiter.release();
    }
  }

  /** A racer on its own connection: BEGIN, wait at the barrier, run `body`, COMMIT (ROLLBACK on a throw). */
  async function racer<R>(arrive: () => Promise<void>, body: (c: pg.PoolClient) => Promise<R>): Promise<R> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await arrive();
      const v = await body(c);
      await c.query('COMMIT');
      return v;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  const rowsOf = async (workerId: string, kind: string) =>
    (await pool.query<{ status: string; outcome: string | null }>('SELECT status, outcome FROM field_worker_signals WHERE pariwar_id = $1 AND field_worker_id = $2 AND kind = $3 ORDER BY opened_at', [PARIWAR, workerId, kind])).rows;

  it('(a1) FORCED — two reviews of one open pattern: the first holds the row lock, the second is read BLOCKED, then loses with AlreadyReviewed; exactly ONE review is recorded (the first’s)', async () => {
    const w = await committedWorker();
    const sig = await committed((c) => openOn(c, w.id));
    const r = await forced(
      (c) => reviewOn(c, w.id, sig, 'concern_confirmed'),
      (c) => reviewOn(c, w.id, sig, 'has_reason'),
    );
    expect(r.first.reviewedAt).toBeInstanceOf(Date); // CONTROL — the holder's review is the one that was recorded
    expect(r.second.status).toBe('rejected');
    const reason = (r.second as PromiseRejectedResult).reason;
    expect(reason, String((reason as Error)?.message)).toBeInstanceOf(FieldWorkerSignalAlreadyReviewedError);
    expect(['40P01', '40001', 'P0001']).not.toContain(codeOf(reason));
    expect(await rowsOf(w.id, 'many_signups')).toEqual([{ status: 'reviewed', outcome: 'concern_confirmed' }]);
  }, 30_000);

  it('(a2) FREE — two reviews racing on one open pattern, 6 rounds: exactly one succeeds, the other is AlreadyReviewed; ⛔ 40P01 / 40001 / a raw guard error', async () => {
    for (let round = 0; round < 6; round++) {
      const w = await committedWorker();
      const sig = await committed((c) => openOn(c, w.id));
      const arrive = barrier();
      const results = await Promise.allSettled([
        racer(arrive, (c) => reviewOn(c, w.id, sig, 'has_reason')),
        racer(arrive, (c) => reviewOn(c, w.id, sig, 'concern_confirmed')),
      ]);
      expect(results.filter((x) => x.status === 'fulfilled'), `round ${String(round)}`).toHaveLength(1);
      const lost = results.find((x): x is PromiseRejectedResult => x.status === 'rejected');
      expect(lost?.reason, `round ${String(round)}`).toBeInstanceOf(FieldWorkerSignalAlreadyReviewedError);
      expect(['40P01', '40001', 'P0001']).not.toContain(codeOf(lost?.reason));
      const rows = await rowsOf(w.id, 'many_signups');
      expect(rows).toHaveLength(1);
      expect(rows[0]!.status).toBe('reviewed');
    }
  }, 60_000);

  it('(b1) FORCED — two opens of the same (worker, kind): the first holds the unique entry, the second is read BLOCKED, then loses with AlreadyOpen; ONE open row; the other kind still opens', async () => {
    const w = await committedWorker();
    const r = await forced(
      (c) => openOn(c, w.id),
      (c) => openOn(c, w.id),
    );
    expect(r.first).toMatch(/^[0-9a-f-]{36}$/); // CONTROL — the holder's open is the one that was recorded
    expect(r.second.status).toBe('rejected');
    const reason = (r.second as PromiseRejectedResult).reason;
    expect(reason, String((reason as Error)?.message)).toBeInstanceOf(FieldWorkerSignalAlreadyOpenError);
    expect(['23505', '40P01', '40001']).not.toContain(codeOf(reason));
    expect(await rowsOf(w.id, 'many_signups')).toEqual([{ status: 'open', outcome: null }]);
    await committed((c) => openOn(c, w.id, 'few_identity_checked')); // CONTROL — the index is per (worker, KIND)
    expect(await rowsOf(w.id, 'few_identity_checked')).toHaveLength(1);
  }, 30_000);

  it('(b2) FREE — two opens racing on one (worker, kind), 6 rounds: exactly one opens, the other is AlreadyOpen; ⛔ 23505 / 40P01', async () => {
    for (let round = 0; round < 6; round++) {
      const w = await committedWorker();
      const arrive = barrier();
      const results = await Promise.allSettled([racer(arrive, (c) => openOn(c, w.id)), racer(arrive, (c) => openOn(c, w.id))]);
      expect(results.filter((x) => x.status === 'fulfilled'), `round ${String(round)}`).toHaveLength(1);
      const lost = results.find((x): x is PromiseRejectedResult => x.status === 'rejected');
      expect(lost?.reason, `round ${String(round)}`).toBeInstanceOf(FieldWorkerSignalAlreadyOpenError);
      expect(['23505', '40P01', '40001']).not.toContain(codeOf(lost?.reason));
      expect(await rowsOf(w.id, 'many_signups')).toHaveLength(1);
    }
  }, 60_000);

  it('(c) the TICK RACE — a review committing AFTER the sweep’s transaction began (and 3 captures after it): the sweep opens NOTHING for that worker (no window_from ≥ window_to); a later transaction sees the candidate', async () => {
    const c1 = code();
    const w = await committedWorker(c1);
    const sig = await committed((c) => openOn(c, w.id));
    const sweep = await pool.connect();
    try {
      await sweep.query('BEGIN'); // the sweep's transaction: its now() is the window's end
      await ownerScope(sweep, PARIWAR);
      const sweepNow = (await sweep.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
      await sleep(15); // a JS Date keeps milliseconds: separate the instants by more than one
      // The officer reviews AFTER the tick began — reviewed_at is that later transaction's now() …
      const reviewedAt = (await committed((c) => reviewOn(c, w.id, sig))).reviewedAt;
      expect(reviewedAt.getTime()).toBeGreaterThan(sweepNow.getTime());
      await sleep(15);
      // … and three people type the code AFTER the review (captured_at = their transaction's now()).
      await committed((c) => typedCode(c, PARIWAR, c1, 3, '0 seconds'));
      const during = (await findSignalCandidates(sweep, { pariwarId: P, thresholds: T })).filter((x) => x.fieldWorkerId === w.id);
      expect(during).toEqual([]);
      const all = await findSignalCandidates(sweep, { pariwarId: P, thresholds: T });
      for (const cand of all) expect(cand.windowFrom.getTime(), cand.fieldWorkerId).toBeLessThan(cand.windowTo.getTime());
      await sweep.query('ROLLBACK');
    } finally {
      sweep.release();
    }
    // CONTROL — the next tick (a transaction that began after all of it) sees the three captures after the review.
    const next = await committed(async (c) => {
      await ownerScope(c, PARIWAR);
      return findSignalCandidates(c, { pariwarId: P, thresholds: T });
    });
    const mine = next.filter((x) => x.fieldWorkerId === w.id);
    expect(mine.map((x) => [x.kind, x.observed])).toEqual([['many_signups', 3]]);
    expect(mine[0]!.windowFrom.getTime()).toBeLessThan(mine[0]!.windowTo.getTime());
  }, 30_000);
});
