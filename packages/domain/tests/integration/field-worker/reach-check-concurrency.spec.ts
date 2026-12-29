// Story 13.6a (Task 7.1, 7.1a; AC2, AC3, AC8, AC11; F15; I6) — two-connection races on `field_worker_reach_checks`, live. Own pool, own COMMITs, a FRESH
// Pariwar; cleanup by that Pariwar under `session_replication_role = 'replica'` (the table refuses DELETE; F12). Each race is FORCED: the first holds
// its locks uncommitted, the second is SEEN waiting on the first's own backend (`pg_blocking_pids`), then the first commits.
//   (a) two asks for one person ⇒ one row, the other "already open";
//   (b) a take-back whose transaction began BEFORE the ask's and waited on the worker's lock ⇒ taken back, ⛔ the guard's P0001 (a 500);
//   (c) an answer racing the take-back ⇒ exactly one of them, "already closed" for the other; (c2) two officers;
//   (d) a death reported while the number is being judged waits for it: the claim-intake lock is held.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { FieldWorkerReachCheckAlreadyClosedError, FieldWorkerReachCheckAlreadyOpenError } from '../../../src/field-worker/errors.js';
import {
  askReachCheck,
  checkReachAsk,
  checkReachWithdraw,
  closeReachCheck,
  readReachCheckMemberForNumber,
  withdrawReachCheck,
  type ReachActScope,
} from '../../../src/field-worker/reach-check.js';
import type { MemberAttributionId } from '../../../src/ids/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { workerWithCode } from '../attribution-code/_signal-fixtures.js';
import { enterAppScope } from '../_helpers.js';
import { reachPerson, type ReachPerson } from './_reach-fixtures.js';

const PARIWAR = randomUUID();
const P = toPariwarId(PARIWAR);

describe.skipIf(!hasDatabase)('field_worker_reach_checks — two-connection races (Story 13.6a)', () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[reach-check-concurrency pool]', err.message));
  });
  afterAll(async () => {
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const t of ['field_worker_reach_checks', 'member_kyc_profiles', 'events_log', 'member_attribution', 'members', 'field_worker_attribution_codes', 'field_workers']) {
        await admin.query(`DELETE FROM ${t} WHERE pariwar_id = $1`, [PARIWAR]);
      }
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[reach-check-concurrency] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  async function on<R>(fn: (c: pg.PoolClient) => Promise<R>): Promise<R> {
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
  const pidOf = async (c: pg.PoolClient): Promise<number> => (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
  /** Waits until some backend is blocked by `holder` itself (⛔ any waiter: another spec file may be waiting on something of its own). */
  async function someoneWaitsOn(holder: number): Promise<void> {
    for (let i = 0; i < 300; i++) {
      const r = await pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid)) LIMIT 1', [holder]);
      if ((r.rowCount ?? 0) > 0) return;
      await new Promise((res) => setTimeout(res, 20));
    }
    throw new Error('the second racer never waited on the first');
  }
  /** `first` runs to the end of its work and HOLDS; `second` starts and is seen waiting; `first` commits. */
  async function forced<A, B>(first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>): Promise<{ first: A; second: PromiseSettledResult<B> }> {
    let settled!: Promise<PromiseSettledResult<B>>;
    const a = await on(async (c) => {
      const v = await first(c);
      const pid = await pidOf(c);
      settled = Promise.allSettled([on(second)]).then((r) => r[0]);
      await someoneWaitsOn(pid);
      return v;
    });
    return { first: a, second: await settled };
  }

  async function seed(): Promise<{ scope: ReachActScope; who: ReachPerson; at: MemberAttributionId }> {
    const code = String(100000 + Math.floor(Math.random() * 899999));
    return on(async (c) => {
      const worker = await workerWithCode(c, PARIWAR, code);
      const who = await reachPerson(c, PARIWAR, code);
      return { scope: { pariwarId: P, fieldWorkerId: worker, code }, who, at: who.attributionId as MemberAttributionId };
    });
  }
  const ask = (s: Awaited<ReturnType<typeof seed>>, checkId: string) => async (c: pg.PoolClient) => {
    await enterAppScope(c, PARIWAR);
    return askReachCheck(c, await checkReachAsk(c, s.scope, s.at), { checkId });
  };
  const takeBack = (s: Awaited<ReturnType<typeof seed>>) => async (c: pg.PoolClient) => {
    await enterAppScope(c, PARIWAR);
    return withdrawReachCheck(c, (await checkReachWithdraw(c, s.scope, s.at)).token);
  };
  const answer = (s: Awaited<ReturnType<typeof seed>>, checkId: string) => async (c: pg.PoolClient) => {
    await enterAppScope(c, PARIWAR);
    return closeReachCheck(c, { pariwarId: P, fieldWorkerId: s.scope.fieldWorkerId, checkId, outcome: 'reached', checkedBy: randomUUID(), checkedByDisplay: 'Meera' });
  };
  const statuses = async (s: Awaited<ReturnType<typeof seed>>) =>
    (await pool.query<{ status: string }>('SELECT status FROM field_worker_reach_checks WHERE attribution_id = $1 ORDER BY asked_at', [s.at])).rows.map((r) => r.status);
  const refusedWith = (r: PromiseSettledResult<unknown>, error: new (...a: never[]) => Error): void => {
    expect(r.status).toBe('rejected');
    expect((r as PromiseRejectedResult).reason).toBeInstanceOf(error);
  };

  it('(a) two asks for one person ⇒ ONE row; the second reads "already open"', async () => {
    const s = await seed();
    const r = await forced(ask(s, randomUUID()), ask(s, randomUUID()));
    expect(r.first.state).toBe('asked');
    refusedWith(r.second, FieldWorkerReachCheckAlreadyOpenError);
    expect(await statuses(s)).toEqual(['open']);
  });

  it('(b) F15 — a take-back that BEGAN before the ask, and waited on the worker’s lock, takes it back', async () => {
    const s = await seed();
    const early = await pool.connect();
    try {
      await early.query('BEGIN');
      const began = (await early.query<{ n: string }>('SELECT now()::text AS n')).rows[0]!.n;
      const r = await forced(ask(s, randomUUID()), async () => {
        const v = await takeBack(s)(early);
        await early.query('COMMIT');
        return v;
      });
      expect(r.second).toEqual({ status: 'fulfilled', value: { state: 'none', askedOn: null, mayAsk: true } });
      // Non-vacuity: the take-back's transaction really did begin before the ask.
      const order = await pool.query<{ before: boolean }>('SELECT $2::timestamptz < asked_at AS before FROM field_worker_reach_checks WHERE attribution_id = $1', [s.at, began]);
      expect(order.rows).toEqual([{ before: true }]);
      expect(await statuses(s)).toEqual(['withdrawn']);
    } finally {
      await early.query('ROLLBACK').catch(() => undefined);
      early.release();
    }
  });

  it('(c) an answer that waited on the take-back, and a take-back that waited on an answer: exactly one lands, the other is "already closed"', async () => {
    const one = await seed();
    const c1 = randomUUID();
    await on(ask(one, c1));
    refusedWith((await forced(takeBack(one), answer(one, c1))).second, FieldWorkerReachCheckAlreadyClosedError);
    expect(await statuses(one)).toEqual(['withdrawn']);

    const two = await seed();
    const c2 = randomUUID();
    await on(ask(two, c2));
    refusedWith((await forced(answer(two, c2), takeBack(two))).second, FieldWorkerReachCheckAlreadyClosedError);
    expect(await statuses(two)).toEqual(['checked']);

    const three = await seed();
    const c3 = randomUUID();
    await on(ask(three, c3));
    refusedWith((await forced(answer(three, c3), answer(three, c3))).second, FieldWorkerReachCheckAlreadyClosedError);
    expect(await statuses(three)).toEqual(['checked']);
  });

  it('(d) AC11 — while the number is being judged, a death report on that person waits', async () => {
    const s = await seed();
    const checkId = randomUUID();
    await on(ask(s, checkId));
    const r = await forced(
      async (c) => {
        await enterAppScope(c, PARIWAR);
        return readReachCheckMemberForNumber(c, { pariwarId: P, fieldWorkerId: s.scope.fieldWorkerId, checkId, district: 'Patna' });
      },
      // The first lock every claim intake takes.
      async (c) => (await c.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(P, toMemberId(s.who.memberId)).toString()])).rowCount,
    );
    expect(r.first).toBe(s.who.memberId);
    expect(r.second.status).toBe('fulfilled');
  });
});
