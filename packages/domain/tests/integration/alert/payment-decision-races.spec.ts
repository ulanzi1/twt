// Story 7.12, code review round 1 (P1, P2, P4) — settling a drive and deciding a payment take turns. Real commits on real connections
// (READ COMMITTED, as in production); a waiting backend is SEEN waiting, never timed. A fresh Pariwar per suite.
//
// The two whole matcher runs against each other: `apps/jobs/tests/matcher-races-live.test.ts`.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeCycleAlert, isAlertLive, openCycleAlert, settleCycleIfReconciled } from '../../../src/alert/index.js';
import { attestContributionUtr } from '../../../src/contribution/write.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId, type PoolId } from '../../../src/ids/index.js';
import { deriveContributionReference } from '../../../src/pool/index.js';
import { appendConfirmedContribution } from '../../../src/reconciliation/matcher-write.js';
import { PaymentAlreadyConfirmedError, claimMatcherVerdict } from '../../../src/reconciliation/payment-decision.js';
import { appendConfirmationReversed, appendReconciliationReject } from '../../../src/reconciliation/reconciliation-review-write.js';
import { appendStatementRead } from '../../../src/reconciliation/statement-read-write.js';
import { ALL_DAYS } from '../_helpers.js';
import { CLOSE_AT, poolStates, seedCycleCommit, spawnToFrozen, streamEvents, type SpawnedCycle } from '../pool/_cycle-fixture.js';

const DATABASE_URL = process.env['DATABASE_URL'];

describe.skipIf(!DATABASE_URL)('Story 7.12 — payment decisions and settling take turns (own-committing)', () => {
  const pariwar = randomUUID();
  const pariwarId = toPariwarId(pariwar);
  const past = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000); // past any checking period (at most 7 days)
  let pool: pg.Pool;
  let first = true;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[payment-decision-races pool]', err.message));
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
      console.error('[payment-decision-races] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  interface Conn {
    readonly client: pg.PoolClient;
    readonly pid: number;
  }
  async function open(scope: string = pariwar): Promise<Conn> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await setPariwarScope(client, scope);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    return { client, pid: rows[0]!.pid };
  }
  async function inTx<T>(fn: (client: pg.PoolClient) => Promise<T>, scope?: string): Promise<T> {
    const { client } = await open(scope);
    try {
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  }
  /** Two open transactions; whatever happens, both end and both go back to the pool. */
  async function withTwo(fn: (a: Conn, b: Conn) => Promise<void>): Promise<void> {
    const a = await open();
    const b = await open();
    try {
      await fn(a, b);
    } finally {
      for (const { client } of [a, b]) {
        await client.query('ROLLBACK').catch(() => undefined);
        client.release();
      }
    }
  }
  async function seenBlockedBy(waiter: Conn, holder: Conn): Promise<void> {
    const deadline = Date.now() + 5000;
    for (;;) {
      const { rows } = await pool.query<{ blocked: boolean }>('SELECT $2 = ANY(pg_blocking_pids($1)) AS blocked', [waiter.pid, holder.pid]);
      if (rows[0]?.blocked) return;
      if (Date.now() > deadline) throw new Error(`backend ${String(waiter.pid)} never waited on ${String(holder.pid)}`);
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  function payer(cycle: SpawnedCycle, poolId: PoolId, utr: string) {
    const memberId = randomUUID();
    const scope = { pariwarId, alertId: cycle.alertId } as const;
    const who = { poolId, memberId, alertId: cycle.alertId } as const;
    const at = '2026-07-31T00:00:00.000Z';
    return {
      memberId,
      attest: (c: pg.PoolClient) =>
        attestContributionUtr(c, {
          ...scope, poolId, memberId: toMemberId(memberId), utr, actorId: memberId,
          tr: deriveContributionReference({ memberId: toMemberId(memberId), alertId: cycle.alertId }),
        }),
      confirm: (c: pg.PoolClient, line: { utr?: string; entryId?: string } = {}) =>
        appendConfirmedContribution(c, {
          ...scope,
          payload: {
            ...who, utr: line.utr ?? utr, confirmedAt: at,
            matchProvenance: {
              bankStatementEntryId: line.entryId ?? randomUUID(), idempotencyKey: 'k', matcherRun: 'r',
              senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
            },
          },
        }),
      reject: (c: pg.PoolClient) =>
        appendReconciliationReject(c, {
          ...scope, actorId: randomUUID(),
          payload: { ...who, reasonCode: 'no_statement_entry', attestedByActorIds: ['t'], rejectedAt: at },
        }),
      reverse: (c: pg.PoolClient, reversedConfirmedEventId: string) =>
        appendConfirmationReversed(c, {
          ...scope, actorId: randomUUID(),
          payload: { ...who, reversedConfirmedEventId, reasonCode: 'confirmed_in_error', attestedByActorIds: ['t'], reversedAt: at },
        }),
    };
  }

  async function liveCycle(): Promise<SpawnedCycle> {
    const cycle = await inTx(async (client) => {
      const seeded = await seedCycleCommit(client, pariwar, 1, { seedAmount: first });
      first = false;
      return spawnToFrozen(client, pariwar, seeded);
    });
    await inTx((client) => openCycleAlert(client, { cycleId: cycle.cycleId }));
    return cycle;
  }

  /** Closed, one confirmed payer, a statement uploaded after the close and read: ready to settle. */
  async function readyCycle() {
    const cycle = await liveCycle();
    const poolId = cycle.poolIds[0]!;
    const p = payer(cycle, poolId, '700000000001');
    await inTx((c) => p.attest(c));
    await inTx((c) => closeCycleAlert(c, { cycleId: cycle.cycleId, closeAt: CLOSE_AT }));
    await inTx(async (c) => {
      const { rows } = await c.query<{ event_id: string }>(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, 'reconciliation.statement-uploaded', '${JSON.stringify(ALL_DAYS)}'::jsonb, max(event_version) + 1, NULL, $2 FROM events_log WHERE stream_id = $1
         RETURNING event_id`,
        [poolId, pariwar],
      );
      await appendStatementRead(c, {
        pariwarId, poolId, payload: { poolId, statementEventId: rows[0]!.event_id, readAt: '2026-08-01T00:00:00.000Z' },
      });
    });
    const confirmedEventId = await inTx((c) => p.confirm(c));
    return { cycle, poolId, p, confirmedEventId };
  }

  const states = (cycle: SpawnedCycle) => inTx((c) => poolStates(c, cycle));
  const alertTypes = async (cycle: SpawnedCycle) => (await inTx((c) => streamEvents(c, cycle.alertId))).map((e) => e.type);

  it('P1 — a reversal still being written when the settle starts: the settle WAITS, sees it, and does not settle', async () => {
    const { cycle, p, confirmedEventId } = await readyCycle();
    await withTwo(async (reversal, settle) => {
      await p.reverse(reversal.client, confirmedEventId);
      const settling = settleCycleIfReconciled(settle.client, { cycleId: cycle.cycleId, now: past });
      await seenBlockedBy(settle, reversal);
      await reversal.client.query('COMMIT');
      expect(await settling).toMatchObject({
        state: 'closed', poolsSettled: 0, alertSettled: false, waiting: { unresolved_contributions: 1 },
      });
      await settle.client.query('COMMIT');
    });
    expect(await states(cycle)).toEqual(['closed']);
    expect(await alertTypes(cycle)).not.toContain('alert.settled');
  }, 20_000);

  it('P1 — a settle still being written when the reversal starts: the reversal waits and lands AFTER it (DL12)', async () => {
    const { cycle, p, confirmedEventId } = await readyCycle();
    await withTwo(async (settle, reversal) => {
      expect(await settleCycleIfReconciled(settle.client, { cycleId: cycle.cycleId, now: past })).toMatchObject({ alertSettled: true });
      const reversing = p.reverse(reversal.client, confirmedEventId);
      await seenBlockedBy(reversal, settle);
      await settle.client.query('COMMIT');
      await reversing;
      await reversal.client.query('COMMIT');
    });
    expect((await alertTypes(cycle)).slice(-2)).toEqual(['alert.settled', 'reconciliation.confirmation-reversed']);
    expect(await states(cycle)).toEqual(['settled']);
  }, 20_000);

  it('P1 — a rejection takes its turn too: the settle that waited for it counts it as resolved', async () => {
    const { cycle, poolId, p, confirmedEventId } = await readyCycle();
    await inTx((c) => p.reverse(c, confirmedEventId));
    expect(await inTx((c) => settleCycleIfReconciled(c, { cycleId: cycle.cycleId, now: past }))).toMatchObject({ poolsSettled: 0 });
    await withTwo(async (rejection, settle) => {
      await p.reject(rejection.client);
      const settling = settleCycleIfReconciled(settle.client, { cycleId: cycle.cycleId, now: past });
      await seenBlockedBy(settle, rejection);
      await rejection.client.query('COMMIT');
      expect(await settling).toMatchObject({ poolsSettled: 1, alertSettled: true });
      await settle.client.query('COMMIT');
    });
    expect(await inTx((c) => claimMatcherVerdict(c, { pariwarId, alertId: cycle.alertId, poolId, memberId: p.memberId, lineId: randomUUID() }))).toBe('pool_settled');
  }, 20_000);

  it('P2 — two members, one UTR, at the same moment: the second waits, then is refused; freed by a reversal, it is accepted', async () => {
    const cycle = await liveCycle();
    const [a, b] = [payer(cycle, cycle.poolIds[0]!, '700000000002'), payer(cycle, cycle.poolIds[0]!, '700000000002')];
    let confirmedA = '';
    await withTwo(async (one, two) => {
      confirmedA = await a.confirm(one.client);
      const losing = b.confirm(two.client).then(() => null, (e: unknown) => e);
      await seenBlockedBy(two, one);
      await one.client.query('COMMIT');
      const err = await losing;
      expect(err).toBeInstanceOf(PaymentAlreadyConfirmedError);
      expect(err).toMatchObject({ ownerMemberId: a.memberId });
      // Neither the number nor either member reaches a log line through the message.
      for (const secret of ['700000000002', a.memberId, b.memberId]) expect((err as Error).message).not.toContain(secret);
    });
    expect((await alertTypes(cycle)).filter((t) => t === 'contribution.confirmed')).toHaveLength(1);

    await inTx((c) => a.confirm(c)); // the same member again is not another owner
    const second = (await inTx((c) => streamEvents(c, cycle.alertId))).filter((e) => e.type === 'contribution.confirmed');
    expect(second).toHaveLength(2);
    await inTx((c) => a.reverse(c, confirmedA));
    await expect(inTx((c) => b.confirm(c))).rejects.toBeInstanceOf(PaymentAlreadyConfirmedError); // one confirmation of theirs still stands
    const { rows } = await pool.query<{ event_id: string }>(
      `SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'contribution.confirmed' AND event_id <> $2`,
      [cycle.alertId, confirmedA],
    );
    await inTx((c) => a.reverse(c, rows[0]!.event_id));
    await inTx((c) => b.confirm(c));
  }, 20_000);

  it('P2 — the same UTR in ANOTHER cycle is not refused (one UTR, one confirmation holds within a cycle)', async () => {
    const [one, two] = [await liveCycle(), await liveCycle()];
    await inTx((c) => payer(one, one.poolIds[0]!, '700000000003').confirm(c));
    await inTx((c) => payer(two, two.poolIds[0]!, '700000000003').confirm(c));
  }, 20_000);

  it('F1 — one bank LINE backs one member too, whatever number is recorded; a line of their own does not clash', async () => {
    const cycle = await liveCycle();
    const [a, b] = [payer(cycle, cycle.poolIds[0]!, '700000000004'), payer(cycle, cycle.poolIds[0]!, '700000000005')];
    const entryId = randomUUID();
    const confirmedA = await inTx((c) => a.confirm(c, { entryId }));
    await expect(inTx((c) => b.confirm(c, { entryId }))).rejects.toMatchObject({ name: 'PaymentAlreadyConfirmedError', ownerMemberId: a.memberId });
    await inTx((c) => b.confirm(c)); // the same number, another line
    await inTx((c) => a.reverse(c, confirmedA));
    await inTx((c) => payer(cycle, cycle.poolIds[0]!, '700000000006').confirm(c, { entryId })); // freed
  }, 20_000);

  it('P4 — the matcher asks under the same lock: write on an open drive, never on a confirmed payment or a settled drive', async () => {
    const { cycle, poolId, p } = await readyCycle();
    const ask = (c: pg.PoolClient, memberId: string) => claimMatcherVerdict(c, { pariwarId, alertId: cycle.alertId, poolId, memberId, lineId: randomUUID() });
    expect(await inTx((c) => ask(c, randomUUID()))).toBe('write');
    expect(await inTx((c) => ask(c, p.memberId))).toBe('already_confirmed');
    await withTwo(async (settle, matcher) => {
      await settleCycleIfReconciled(settle.client, { cycleId: cycle.cycleId, now: past });
      const asking = ask(matcher.client, randomUUID());
      await seenBlockedBy(matcher, settle);
      await settle.client.query('COMMIT');
      expect(await asking).toBe('pool_settled');
    });
    await expect(
      inTx((c) => claimMatcherVerdict(c, { pariwarId, alertId: cycle.alertId, poolId: randomUUID() as PoolId, memberId: p.memberId, lineId: randomUUID() })),
    ).rejects.toThrow(/no pool/);
  }, 20_000);

  it('P3 — isAlertLive: live, then closed; unknown and another Pariwar’s alert are not live', async () => {
    const cycle = await liveCycle();
    const ask = (alertId = cycle.alertId, scope = pariwar) =>
      inTx((c) => isAlertLive(bindScopedDb(c), { pariwarId: toPariwarId(scope), alertId }), scope);
    expect(await ask()).toBe(true);
    expect(await ask(cycle.alertId, randomUUID())).toBe(false);
    expect(await ask(randomUUID() as typeof cycle.alertId)).toBe(false);
    await inTx((c) => closeCycleAlert(c, { cycleId: cycle.cycleId, closeAt: CLOSE_AT }));
    expect(await ask()).toBe(false);
  }, 20_000);
});
