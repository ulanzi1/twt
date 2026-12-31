// Story 7.12 (AC3) — a busy pool stream does not lose the close, and two runs of the same move leave ONE event. Real commits on real
// connections (READ COMMITTED, as in production); a waiting backend is SEEN waiting, never timed. A fresh Pariwar per suite.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeCycleAlert, openCycleAlert, settleCycleIfReconciled } from '../../../src/alert/index.js';
import { setPariwarScope } from '../../../src/db.js';
import { cycleFreezeCommitId as toCycleId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  PoolLifecycleAppendRetryExhaustedError,
  PoolStreamConcurrencyError,
  advanceCyclePools,
} from '../../../src/pool/index.js';
import { appendStatementRead } from '../../../src/reconciliation/statement-read-write.js';
import { ALL_DAYS } from '../_helpers.js';
import { CLOSE_AT, poolStates, seedCycleCommit, spawnToFrozen, streamEvents, type SpawnedCycle } from './_cycle-fixture.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

describe.skipIf(!hasDatabase)('Story 7.12 — pool lifecycle appends under contention (own-committing)', () => {
  const pariwar = randomUUID();
  let pool: pg.Pool;
  let first = true;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[cycle-lifecycle-concurrency pool]', err.message));
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const table of ['events_log', 'alerts', 'pool_snapshots', 'pools', 'cycle_freeze_commits', 'pool_fixed_amount_schedule']) {
        await admin.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwar]);
      }
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[cycle-lifecycle-concurrency] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  async function inTx<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await setPariwarScope(client, pariwar);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      client.release();
    }
  }

  async function liveCycle(poolCount: number): Promise<SpawnedCycle> {
    const cycle = await inTx(async (client) => {
      const seeded = await seedCycleCommit(client, pariwar, poolCount, { seedAmount: first });
      first = false;
      return spawnToFrozen(client, pariwar, seeded);
    });
    await inTx((client) => openCycleAlert(client, { cycleId: cycle.cycleId }));
    return cycle;
  }

  async function open(): Promise<{ client: pg.PoolClient; pid: number }> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await setPariwarScope(client, pariwar);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    return { client, pid: rows[0]!.pid };
  }

  async function seenBlockedBy(waiter: number, holder: number): Promise<void> {
    const deadline = Date.now() + 5000;
    for (;;) {
      const { rows } = await pool.query<{ blocked: boolean }>('SELECT $2 = ANY(pg_blocking_pids($1)) AS blocked', [waiter, holder]);
      if (rows[0]?.blocked) return;
      if (Date.now() > deadline) throw new Error(`backend ${String(waiter)} never waited on ${String(holder)}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /** Any other writer taking the pool stream's next version — what a statement upload does. */
  async function takeNextSlot(client: pg.PoolClient, poolId: string): Promise<void> {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       SELECT $1, 'reconciliation.statement-uploaded', '${JSON.stringify(ALL_DAYS)}'::jsonb, max(event_version) + 1, NULL, $2 FROM events_log WHERE stream_id = $1`,
      [poolId, pariwar],
    );
  }

  const typesOf = async (streamId: string): Promise<string[]> =>
    inTx(async (client) => (await streamEvents(client, streamId)).map((e) => e.type));

  it('an upload that takes the version slot first: the close waits, retries, and still closes the pool once', async () => {
    const cycle = await liveCycle(1);
    const upload = await open();
    const close = await open();
    try {
      await takeNextSlot(upload.client, cycle.poolIds[0]!);
      const closing = closeCycleAlert(close.client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT });
      await seenBlockedBy(close.pid, upload.pid);
      await upload.client.query('COMMIT');
      expect(await closing).toMatchObject({ closed: true, poolsClosed: 1 });
      await close.client.query('COMMIT');
    } finally {
      for (const { client } of [upload, close]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
    expect(await typesOf(cycle.poolIds[0]!)).toEqual([
      'pool.spawned', 'pool.opened_for_contributions', 'reconciliation.statement-uploaded', 'pool.closed',
    ]);
  }, 20_000);

  it('two closes: the loser stops at the ALERT; one alert.closed and one pool.closed per pool', async () => {
    const cycle = await liveCycle(2);
    const a = await open();
    const b = await open();
    try {
      expect(await closeCycleAlert(a.client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT })).toMatchObject({ closed: true });
      const losing = closeCycleAlert(b.client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT }).then(
        () => null,
        (e: unknown) => e,
      );
      await seenBlockedBy(b.pid, a.pid);
      await a.client.query('COMMIT');
      const err = await losing;
      expect(err).toBeInstanceOf(PoolStreamConcurrencyError);
      expect(err).toMatchObject({ poolId: cycle.alertId });
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
    expect((await typesOf(cycle.alertId)).filter((t) => t === 'alert.closed')).toHaveLength(1);
    for (const poolId of cycle.poolIds) {
      expect((await typesOf(poolId)).filter((t) => t === 'pool.closed')).toHaveLength(1);
    }
  }, 20_000);

  it('two settles: the second WAITS on the alert row, then finds the work done; one event per pool and one on the alert', async () => {
    const cycle = await liveCycle(2);
    await inTx((client) => closeCycleAlert(client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT }));
    await inTx(async (client) => {
      for (const poolId of cycle.poolIds) {
        const { rows } = await client.query<{ event_id: string }>(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
           SELECT $1, 'reconciliation.statement-uploaded', '${JSON.stringify(ALL_DAYS)}'::jsonb, max(event_version) + 1, NULL, $2 FROM events_log WHERE stream_id = $1
           RETURNING event_id`,
          [poolId, pariwar],
        );
        await appendStatementRead(client, {
          pariwarId: toPariwarId(pariwar), poolId,
          payload: { poolId, statementEventId: rows[0]!.event_id, readAt: '2026-08-01T00:00:00.000Z' },
        });
      }
    });
    const now = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const a = await open();
    const b = await open();
    try {
      expect(await settleCycleIfReconciled(a.client, { cycleId: cycle.cycleId, now })).toMatchObject({ poolsSettled: 2, alertSettled: true });
      const second = settleCycleIfReconciled(b.client, { cycleId: cycle.cycleId, now });
      await seenBlockedBy(b.pid, a.pid);
      await a.client.query('COMMIT');
      expect(await second).toMatchObject({ state: 'settled', poolsSettled: 0, alertSettled: false });
      await b.client.query('COMMIT');
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
    expect((await typesOf(cycle.alertId)).filter((t) => t === 'alert.settled')).toHaveLength(1);
    for (const poolId of cycle.poolIds) {
      expect((await typesOf(poolId)).filter((t) => t === 'pool.settled')).toHaveLength(1);
    }
  }, 20_000);

  it('a redelivered cycle-open WAITS for a close that is running, then opens nothing under the closed alert', async () => {
    // The state old development data is in: the alert is live and its pools never opened.
    const cycle = await inTx(async (client) => {
      const seeded = await seedCycleCommit(client, pariwar, 1, { seedAmount: false });
      return spawnToFrozen(client, pariwar, seeded);
    });
    await inTx((client) => openCycleAlert(client, { cycleId: cycle.cycleId }));
    await inTx(async (client) => {
      await client.query("SET LOCAL app.pool_state_writer = 'on'");
      await client.query("UPDATE pools SET current_state = 'spawned' WHERE pool_id = ANY($1::uuid[])", [cycle.poolIds]);
    });
    const a = await open();
    const b = await open();
    try {
      expect(await closeCycleAlert(a.client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT })).toMatchObject({ poolsStillSpawned: 1 });
      const redelivery = openCycleAlert(b.client, { cycleId: cycle.cycleId });
      await seenBlockedBy(b.pid, a.pid);
      await a.client.query('COMMIT');
      expect(await redelivery).toMatchObject({ minted: false, state: 'closed' });
      await b.client.query('COMMIT');
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
    expect((await inTx((client) => poolStates(client, cycle)))).toEqual(['spawned']);
  }, 20_000);

  it('the retry RE-READS the state: a pool that moved while we waited gets no second event', async () => {
    const cycle = await liveCycle(1);
    const move = {
      pariwarId: toPariwarId(pariwar), cycleId: toCycleId(cycle.cycleId), from: 'live', eventType: 'pool.closed', trigger: 'test',
    } as const;
    const a = await open();
    const b = await open();
    try {
      // No alert event in front of it here — this is the pool-level arm on its own.
      expect(await advanceCyclePools(a.client, move)).toMatchObject({ advanced: 1 });
      const second = advanceCyclePools(b.client, move);
      await seenBlockedBy(b.pid, a.pid);
      await a.client.query('COMMIT');
      expect(await second).toMatchObject({ total: 1, advanced: 0, byState: { live: 0, closed: 1 } });
      await b.client.query('COMMIT');
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
    expect((await typesOf(cycle.poolIds[0]!)).filter((t) => t === 'pool.closed')).toHaveLength(1);
  }, 20_000);

  it('a pool stream busy for the whole budget throws its OWN error, and the transaction is still usable', async () => {
    const cycle = await liveCycle(1);
    const { client } = await open();
    try {
      // Every append to this stream loses its slot: a trigger-free stand-in for a stream that never quietens.
      const real = client.query.bind(client);
      const busy = new Proxy(client, {
        get(target, prop, receiver) {
          if (prop !== 'query') return Reflect.get(target, prop, receiver) as unknown;
          return async (...args: unknown[]) => {
            const text = typeof args[0] === 'string' ? args[0] : (args[0] as { text?: string }).text ?? '';
            if (/insert into "events_log"/i.test(text)) await takeNextSlot(client, cycle.poolIds[0]!);
            return (real as (...a: unknown[]) => unknown)(...args);
          };
        },
      });
      const err = await advanceCyclePools(busy, {
        pariwarId: toPariwarId(pariwar), cycleId: toCycleId(cycle.cycleId), from: 'live', eventType: 'pool.closed', trigger: 'test',
      }).then(() => null, (e: unknown) => e);
      expect(err).toBeInstanceOf(PoolLifecycleAppendRetryExhaustedError);
      expect(err).not.toBeInstanceOf(PoolStreamConcurrencyError);
      expect(await poolStates(client, cycle)).toEqual(['live']);
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }, 20_000);
});
