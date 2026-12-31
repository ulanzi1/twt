// Story 7.12 (AC5; DL4, DL6, DL12) — a drive settles when, and only when, all four conditions hold. Real spawn saga, real open and close,
// real writers for every payment event. Per-test rollback; two connections: `pool/cycle-lifecycle-concurrency.spec.ts`.
//
// ⚠ Inside one transaction the database's `now()` does not move, so everything "uploaded now" is uploaded exactly AT the close — which
// counts. "Before the close" is written with an explicit earlier instant.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { RECONCILIATION_SETTLED_TRIGGER, closeCycleAlert, openCycleAlert, settleCycleIfReconciled } from '../../../src/alert/index.js';
import { attestContributionUtr } from '../../../src/contribution/write.js';
import { replaceHolidayCalendarYear } from '../../../src/cycle-calendar/read.js';
import { addCalendarDays, istCalendarDate, istDateOf, reconciliationTailDeadline } from '../../../src/cycle-calendar/holiday-resolver.js';
import { bindScopedDb } from '../../../src/db.js';
import { cycleFreezeCommitId as toCycleId, memberId as toMemberId, type PoolId } from '../../../src/ids/index.js';
import { advanceCyclePools, deriveContributionReference } from '../../../src/pool/index.js';
import { appendConfirmedContribution, appendReconciliationMismatch } from '../../../src/reconciliation/matcher-write.js';
import { appendConfirmationReversed, appendReconciliationReject } from '../../../src/reconciliation/reconciliation-review-write.js';
import { appendStatementRead } from '../../../src/reconciliation/statement-read-write.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { ALL_DAYS, PARIWAR_A, enterAppScope } from '../_helpers.js';
import { CLOSE_AT, poolStates, seedCycleCommit, spawnToFrozen, streamEvents, type SpawnedCycle } from '../pool/_cycle-fixture.js';

const DAY = 24 * 60 * 60 * 1000;
const NOTHING_WAITS = { tail_open: 0, no_statement: 0, unread_statement: 0, unresolved_contributions: 0, pool_not_closed: 0 };

async function liveCycle(poolCount: number): Promise<SpawnedCycle> {
  const { client } = getTx();
  const seeded = await seedCycleCommit(client, PARIWAR_A, poolCount);
  await enterAppScope(client, PARIWAR_A);
  const cycle = await spawnToFrozen(client, PARIWAR_A, seeded);
  await openCycleAlert(client, { cycleId: cycle.cycleId });
  return cycle;
}
const close = (cycle: SpawnedCycle) => closeCycleAlert(getTx().client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT });
async function closedAt(cycle: SpawnedCycle): Promise<Date> {
  return (await streamEvents(getTx().client, cycle.alertId)).find((e) => e.type === 'alert.closed')!.occurredAt;
}
/** Well past any checking period (at most 7 days). */
const afterTail = async (cycle: SpawnedCycle): Promise<Date> => new Date((await closedAt(cycle)).getTime() + 10 * DAY);
const settle = async (cycle: SpawnedCycle, now?: Date) =>
  settleCycleIfReconciled(getTx().client, { cycleId: cycle.cycleId, now: now ?? (await afterTail(cycle)) });

async function upload(client: pg.PoolClient, poolId: PoolId, opts: { at?: Date; by?: 'nominee' | 'staff'; parsed?: boolean } = {}): Promise<string> {
  const { rows } = await client.query<{ event_id: string }>(
    `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, actor_id, pariwar_id)
     SELECT $1, 'reconciliation.statement-uploaded', $2::jsonb, max(event_version) + 1, coalesce($3::timestamptz, now()), NULL, $4
       FROM events_log WHERE stream_id = $1
     RETURNING event_id`,
    [
      poolId,
      JSON.stringify({
        poolId, claimCaseId: randomUUID(), bankCode: 'sbi', objectKey: 'k', parsed: opts.parsed ?? true, parserVersion: 'sbi@1',
        rowsParsed: 1, rowsRejected: 0, uploadedByRole: opts.by ?? 'nominee', ...(opts.parsed === false ? {} : ALL_DAYS),
      }),
      opts.at ?? null,
      PARIWAR_A,
    ],
  );
  return rows[0]!.event_id;
}
const markRead = (poolId: PoolId, statementEventId: string, empty = false) =>
  appendStatementRead(getTx().client, {
    pariwarId: PARIWAR_A,
    poolId,
    payload: { poolId, statementEventId, readAt: '2026-07-31T00:00:00.000Z', ...(empty ? { empty: true as const } : {}) },
  });
/** Condition (c), satisfied. */
const lateStatementRead = async (poolId: PoolId): Promise<void> => void (await markRead(poolId, await upload(getTx().client, poolId)));

function payment(cycle: SpawnedCycle, poolId: PoolId) {
  const { client } = getTx();
  const memberId = randomUUID();
  const utr = String(Math.floor(1e11 + Math.random() * 8e11));
  const scope = { pariwarId: PARIWAR_A, alertId: cycle.alertId } as const;
  const who = { poolId, memberId, alertId: cycle.alertId } as const;
  return {
    attest: () =>
      attestContributionUtr(client, {
        ...scope, poolId, memberId: toMemberId(memberId), utr, actorId: memberId,
        tr: deriveContributionReference({ memberId: toMemberId(memberId), alertId: cycle.alertId }),
      }),
    confirm: () =>
      appendConfirmedContribution(client, {
        ...scope,
        payload: {
          ...who, utr, confirmedAt: '2026-07-31T00:00:00.000Z',
          matchProvenance: {
            bankStatementEntryId: randomUUID(), idempotencyKey: 'k', matcherRun: 'r',
            senderVpaCheck: { available: false, reason: 'member_vpa_not_collected' },
          },
        },
      }),
    mismatch: () =>
      appendReconciliationMismatch(client, {
        ...scope,
        payload: { ...who, utr, reason: 'wrong_pool', bankStatementEntryId: randomUUID(), detectedAt: '2026-07-31T00:00:00.000Z', matcherRun: 'r' },
      }),
    reject: () =>
      appendReconciliationReject(client, {
        ...scope, actorId: randomUUID(),
        payload: { ...who, reasonCode: 'no_statement_entry', attestedByActorIds: ['t'], rejectedAt: '2026-07-31T00:00:00.000Z' },
      }),
    reverse: (reversedConfirmedEventId: string) =>
      appendConfirmationReversed(client, {
        ...scope, actorId: randomUUID(),
        payload: { ...who, reversedConfirmedEventId, reasonCode: 'confirmed_in_error', attestedByActorIds: ['t'], reversedAt: '2026-07-31T00:00:00.000Z' },
      }),
  };
}

describe.skipIf(!hasDatabase)('Story 7.12 — settling a cycle', () => {
  setupLiveDb();

  /** One pool, one confirmed payer, a late statement read, closed: all four conditions hold once the tail has passed. */
  async function readyCycle(): Promise<SpawnedCycle> {
    const cycle = await liveCycle(1);
    const p = payment(cycle, cycle.poolIds[0]!);
    await p.attest();
    await close(cycle);
    await lateStatementRead(cycle.poolIds[0]!);
    await p.confirm();
    return cycle;
  }

  it('all four hold ⇒ one pool.settled and, with the last pool, one alert.settled at the same instant; a repeat adds nothing', async () => {
    const { client } = getTx();
    const cycle = await readyCycle();
    expect(await settle(cycle)).toMatchObject({ state: 'settled', poolsSettled: 1, alertSettled: true, waiting: NOTHING_WAITS });
    expect(await poolStates(client, cycle)).toEqual(['settled']);
    const poolEvent = (await streamEvents(client, cycle.poolIds[0]!)).at(-1)!;
    const alertEvent = (await streamEvents(client, cycle.alertId)).at(-1)!;
    const payload = { from_state: 'closed', to_state: 'settled', trigger: RECONCILIATION_SETTLED_TRIGGER, actor: 'system' };
    expect(poolEvent).toMatchObject({ type: 'pool.settled', payload, actorId: null });
    expect(alertEvent).toMatchObject({ type: 'alert.settled', payload, actorId: null });
    expect(poolEvent.occurredAt).toEqual(alertEvent.occurredAt);

    expect(await settle(cycle)).toMatchObject({ state: 'settled', poolsSettled: 0, alertSettled: false });
    expect((await streamEvents(client, cycle.poolIds[0]!)).filter((e) => e.type === 'pool.settled')).toHaveLength(1);
    expect((await streamEvents(client, cycle.alertId)).filter((e) => e.type === 'alert.settled')).toHaveLength(1);
  });

  it('Story 7.19 (AC9): a settled drive takes its files’ passwords with it, and only its own', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(2);
    const [ready, waiting] = cycle.poolIds as [PoolId, PoolId];
    const keep = async (poolId: string): Promise<void> => {
      await client.query(`INSERT INTO statement_file_passwords (pariwar_id, pool_id, password_ciphertext) VALUES ($1, $2, 'enc:v1:made-up')`, [PARIWAR_A, poolId]);
    };
    const kept = async (): Promise<string[]> =>
      (await client.query<{ p: string }>('SELECT pool_id AS p FROM statement_file_passwords WHERE pool_id = ANY($1) ORDER BY created_at', [[ready, waiting, elsewhere]])).rows.map((r) => r.p);
    const elsewhere = randomUUID();
    for (const poolId of [ready, ready, waiting, elsewhere]) await keep(poolId);
    await close(cycle);
    await lateStatementRead(ready);
    expect(await settle(cycle, await closedAt(cycle))).toMatchObject({ poolsSettled: 0 }); // the checking period is open: nothing goes
    expect(await kept()).toHaveLength(4);
    expect(await settle(cycle)).toMatchObject({ poolsSettled: 1, alertSettled: false });
    expect(new Set(await kept())).toEqual(new Set([waiting, elsewhere]));
  });

  it('⛔ (a) only: everything else holds, but the drive has not closed', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(1);
    const p = payment(cycle, cycle.poolIds[0]!);
    await p.attest();
    await p.confirm();
    await lateStatementRead(cycle.poolIds[0]!);
    expect(await settle(cycle, new Date(Date.now() + 60 * DAY))).toMatchObject({ state: 'live', poolsSettled: 0, alertSettled: false });
    expect(await poolStates(client, cycle)).toEqual(['live']);
  });

  it('⛔ (b) only: the checking period is still open one millisecond before its end, and over exactly AT it', async () => {
    const { client } = getTx();
    const cycle = await readyCycle();
    const { tailDeadlineAt } = reconciliationTailDeadline(await closedAt(cycle), []);
    expect(await settle(cycle, new Date(tailDeadlineAt.getTime() - 1))).toMatchObject({
      state: 'closed', poolsSettled: 0, waiting: { ...NOTHING_WAITS, tail_open: 1 },
    });
    expect(await poolStates(client, cycle)).toEqual(['closed']);
    expect(await settle(cycle, tailDeadlineAt)).toMatchObject({ state: 'settled' });
  });

  it('(b) the Pariwar’s own holidays lengthen the checking period', async () => {
    const cycle = await readyCycle();
    const at = await closedAt(cycle);
    const plain = reconciliationTailDeadline(at, []).tailDeadlineAt;
    const day1 = addCalendarDays(istDateOf(at), 1);
    await getTx().client.query('RESET ROLE');
    await replaceHolidayCalendarYear(bindScopedDb(getTx().client), {
      pariwarId: PARIWAR_A,
      effectiveYear: istCalendarDate(at).year,
      windows: [{ startDate: day1, endDate: addCalendarDays(day1, 1), label: 'Chhath' }],
      actorId: 'trustee-1',
    });
    await enterAppScope(getTx().client, PARIWAR_A);
    expect(await settle(cycle, plain)).toMatchObject({ state: 'closed', waiting: { ...NOTHING_WAITS, tail_open: 1 } });
    expect(await settle(cycle, new Date(plain.getTime() + 2 * DAY))).toMatchObject({ state: 'settled' });
  });

  describe('⛔ (c) only', () => {
    // Each arrangement answers with the statement it leaves UNREAD, if any: that one holds the drive too (`-652`, second dated line).
    const cases: [string, (cycle: SpawnedCycle) => Promise<string | void>][] = [
      ['no statement at all', async () => undefined],
      ['a statement uploaded after the close but not yet read', async (c) => upload(getTx().client, c.poolIds[0]!)],
      ['a statement that was read, but was uploaded before the close', async (c) => {
        const at = new Date((await closedAt(c)).getTime() - 1000);
        await markRead(c.poolIds[0]!, await upload(getTx().client, c.poolIds[0]!, { at }));
      }],
      ['one read from before the close AND one unread from after it', async (c) => {
        const at = new Date((await closedAt(c)).getTime() - 1000);
        await markRead(c.poolIds[0]!, await upload(getTx().client, c.poolIds[0]!, { at }));
        return upload(getTx().client, c.poolIds[0]!);
      }],
    ];
    for (const [name, arrange] of cases) {
      it(name, async () => {
        const cycle = await liveCycle(1);
        const p = payment(cycle, cycle.poolIds[0]!);
        await p.attest();
        await close(cycle);
        await p.confirm();
        const unread = await arrange(cycle);
        // Story 7.18 (AC3): `no_statement` only where nothing is unread.
        const reason = unread ? { unread_statement: 1 } : { no_statement: 1 };
        expect(await settle(cycle)).toMatchObject({ state: 'closed', poolsSettled: 0, waiting: { ...NOTHING_WAITS, ...reason } });
        expect(await poolStates(getTx().client, cycle)).toEqual(['closed']);
        // …and a late statement, read, is all that was missing. Staff's counts like the family's.
        await markRead(cycle.poolIds[0]!, await upload(getTx().client, cycle.poolIds[0]!, { by: 'staff' }));
        if (unread) {
          expect(await settle(cycle)).toMatchObject({ waiting: { ...NOTHING_WAITS, unread_statement: 1 } });
          await markRead(cycle.poolIds[0]!, unread);
        }
        expect(await settle(cycle)).toMatchObject({ state: 'settled' });
      });
    }
  });

  describe('⛔ (d) only — one entered UTR is not resolved', () => {
    type P = ReturnType<typeof payment>;
    const cases: [string, (p: P) => Promise<unknown>, (p: P) => Promise<unknown>][] = [
      ['nothing decided', async () => undefined, (p) => p.confirm()],
      ['a mismatch is not a decision', (p) => p.mismatch(), (p) => p.reject()],
      ['a reversed payment', async (p) => p.reverse(await p.confirm()), (p) => p.confirm()],
      ['rejected, confirmed, then reversed', async (p) => { await p.reject(); await p.reverse(await p.confirm()); }, (p) => p.reject()],
    ];
    for (const [name, arrange, resolve] of cases) {
      it(name, async () => {
        const cycle = await liveCycle(1);
        const other = payment(cycle, cycle.poolIds[0]!);
        const p = payment(cycle, cycle.poolIds[0]!);
        await other.attest();
        await p.attest();
        await close(cycle);
        await lateStatementRead(cycle.poolIds[0]!);
        await other.confirm();
        await arrange(p);
        expect(await settle(cycle)).toMatchObject({
          state: 'closed', poolsSettled: 0, waiting: { ...NOTHING_WAITS, unresolved_contributions: 1 },
        });
        expect(await poolStates(getTx().client, cycle)).toEqual(['closed']);
        await resolve(p);
        expect(await settle(cycle)).toMatchObject({ state: 'settled' });
      });
    }
  });

  it('a pool nobody paid into settles once a late statement has been read — and never without one', async () => {
    const cycle = await liveCycle(1);
    await close(cycle);
    expect(await settle(cycle)).toMatchObject({ state: 'closed', waiting: { ...NOTHING_WAITS, no_statement: 1 } });
    await lateStatementRead(cycle.poolIds[0]!);
    expect(await settle(cycle)).toMatchObject({ state: 'settled' });
  });

  // ── Code review round 2 (`-652`, second dated line): a drive waits for every statement that can still be read ──
  for (const [name, at] of [['after the close', undefined], ['before the close', new Date('2020-01-01T00:00:00.000Z')]] as const) {
    it(`a readable statement uploaded ${name} and not yet read holds the drive until it is`, async () => {
      const { client } = getTx();
      const cycle = await readyCycle();
      const unread = await upload(client, cycle.poolIds[0]!, at === undefined ? {} : { at });
      expect(await settle(cycle)).toMatchObject({ poolsSettled: 0, waiting: { ...NOTHING_WAITS, unread_statement: 1 } });
      await markRead(cycle.poolIds[0]!, unread);
      expect(await settle(cycle)).toMatchObject({ poolsSettled: 1 });
    });
  }

  it('a statement that read as empty, and one waiting for transcription, do not hold the drive', async () => {
    const { client } = getTx();
    const cycle = await readyCycle();
    const poolId = cycle.poolIds[0]!;
    await markRead(poolId, await upload(client, poolId), true);
    await upload(client, poolId, { parsed: false });
    expect(await settle(cycle)).toMatchObject({ poolsSettled: 1, waiting: NOTHING_WAITS });
  });

  it('a statement that read as empty is not the late statement', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(1);
    await close(cycle);
    await markRead(cycle.poolIds[0]!, await upload(client, cycle.poolIds[0]!), true);
    expect(await settle(cycle)).toMatchObject({ poolsSettled: 0, waiting: { ...NOTHING_WAITS, no_statement: 1 } });
  });

  it('DL6 — pools settle independently; the alert only with the last, an earlier run’s pools included', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(2);
    const [p0, p1] = [cycle.poolIds[0]!, cycle.poolIds[1]!];
    const late = payment(cycle, p1);
    await late.attest();
    await close(cycle);
    await lateStatementRead(p0);
    await lateStatementRead(p1);
    expect(await settle(cycle)).toMatchObject({
      state: 'closed', poolsSettled: 1, alertSettled: false, waiting: { ...NOTHING_WAITS, unresolved_contributions: 1 },
    });
    expect(await poolStates(client, cycle)).toEqual(['settled', 'closed']);
    await late.confirm();
    expect(await settle(cycle)).toMatchObject({ state: 'settled', poolsSettled: 1, alertSettled: true });
    expect(await poolStates(client, cycle)).toEqual(['settled', 'settled']);
  });

  it('DL6 — a closed alert whose pools are ALL already settled is settled', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(2);
    await close(cycle);
    await advanceCyclePools(client, {
      pariwarId: PARIWAR_A, cycleId: toCycleId(cycle.cycleId), from: 'closed', eventType: 'pool.settled', trigger: 'test',
    });
    expect(await settle(cycle)).toMatchObject({ state: 'settled', poolsSettled: 0, alertSettled: true });
  });

  it('DL12 — a payment reversed after the drive settled does not bring it back', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(2);
    const p = payment(cycle, cycle.poolIds[0]!);
    await p.attest();
    await close(cycle);
    await lateStatementRead(cycle.poolIds[0]!);
    const confirmed = await p.confirm();
    await settle(cycle);
    await p.reverse(confirmed);
    expect(await settle(cycle)).toMatchObject({ poolsSettled: 0 });
    expect(await poolStates(client, cycle)).toEqual(['settled', 'closed']);
  });

  it('a pool still `spawned` under a closed alert keeps the cycle from ever settling, and is counted', async () => {
    const { client } = getTx();
    const cycle = await liveCycle(2);
    await client.query('RESET ROLE');
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query("UPDATE pools SET current_state = 'spawned' WHERE pool_id = $1", [cycle.poolIds[1]]);
    await client.query("SET LOCAL session_replication_role = 'origin'");
    await enterAppScope(client, PARIWAR_A);
    await close(cycle);
    await lateStatementRead(cycle.poolIds[0]!);
    expect(await settle(cycle)).toMatchObject({ state: 'closed', poolsSettled: 1, waiting: { ...NOTHING_WAITS, pool_not_closed: 1 } });
  });

  it('a cycle with no alert is an error, never a silent success', async () => {
    await enterAppScope(getTx().client, PARIWAR_A);
    await expect(settleCycleIfReconciled(getTx().client, { cycleId: randomUUID(), now: new Date() })).rejects.toThrow(/no alert/);
  });
});
