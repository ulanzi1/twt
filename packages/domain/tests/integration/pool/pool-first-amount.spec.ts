// The first contribution amount, and the list of Pariwars without one — Story 7.20 (AC 6, 7, 10; Decisions `2026-12-26-670`, `2026-12-28-696`).
//
// Every leg uses a FRESH Pariwar inside the per-test BEGIN / ROLLBACK, so no other file's rows matter. The race of two people is in
// `pool-fixed-amount-concurrency.spec.ts` (it needs real commits).
// ⚠ `now()` in here is the START of the transaction, BEFORE a first amount set in it: every read back passes an explicit instant.

import { randomUUID } from 'node:crypto';

import { asc, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import type { Db } from '../../../src/db.js';
import { pariwarId as toPariwarId, type PariwarId } from '../../../src/ids/index.js';
import {
  listPariwarsWithoutFixedAmount,
  MAX_POOL_FIXED_AMOUNT_INR,
  PoolFixedAmountInvalidError,
  PoolFixedAmountNoticeTooShortError,
  PoolFixedAmountVersionConflictError,
  resolveEffectiveFixedAmountRow,
  resolveFirstCycleUnderAmount,
  resolveUpcomingFixedAmountChange,
} from '../../../src/pool/index.js';
import { poolFixedAmountSchedule } from '../../../src/schema/pool_fixed_amount_schedule.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedPassport } from '../_helpers.js';
import { amountActs } from './_amount-acts.js';

const { applyEmergencyOverride, scheduleStandardChange, setFirstFixedAmount } = amountActs(() => getTx().client);

const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (from: Date, n: number): Date => new Date(from.getTime() + n * DAY_MS);

async function clock(client: ReturnType<typeof getTx>['client']): Promise<Date> {
  return (await client.query<{ t: Date }>('SELECT clock_timestamp() AS t')).rows[0]!.t;
}
const rowsOf = (tx: Db, pid: PariwarId) =>
  tx.select().from(poolFixedAmountSchedule).where(eq(poolFixedAmountSchedule.pariwarId, pid)).orderBy(asc(poolFixedAmountSchedule.version));

async function fresh(): Promise<PariwarId> {
  const pid = toPariwarId(randomUUID());
  await enterAppScope(getTx().client, pid);
  return pid;
}

describe.skipIf(!hasDatabase)('Story 7.20 — the first contribution amount', () => {
  setupLiveDb();

  it('⭐ is in force at once, from the database clock, as version 1 with no end', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    const before = await clock(client);
    const row = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-a' });
    const after = await clock(client);
    expect(row).toMatchObject({ version: 1, fixedAmount: 310, effectiveUntil: null, changeType: 'standard', createdByActor: 'trustee-a', auditId: null });
    // ⚠ A JS Date holds milliseconds, so the stored start may be up to 1 ms before the clock it was read from.
    expect(row.effectiveFrom.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(row.effectiveFrom.getTime()).toBeLessThanOrEqual(after.getTime());
    expect((await resolveEffectiveFixedAmountRow(tx, pid, after))?.fixedAmount).toBe(310);
  });

  it('⭐ is timed by the database, not by this server: with the app clock an hour behind, the start is still the database clock', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    const before = await clock(client);
    vi.useFakeTimers({ toFake: ['Date'] });
    let row;
    try {
      vi.setSystemTime(before.getTime() - 3_600_000);
      row = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-a' });
    } finally {
      vi.useRealTimers();
    }
    expect(row.effectiveFrom.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(row.effectiveFrom.getTime()).toBeLessThanOrEqual((await clock(client)).getTime());
  });

  it('members see no "amount changed" note on the first drive: there was no earlier amount', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-a' });
    expect(await resolveFirstCycleUnderAmount(tx, pid, { committedAt: await clock(client), poolFixedAmount: 310 })).toBe(false);
  });

  it('⭐ with an amount IN FORCE it is refused, whatever version is sent, and writes nothing', async () => {
    const { tx } = getTx();
    const pid = await fresh();
    await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-a' });
    const before = await rowsOf(tx, pid);
    for (const expectedVersion of [1, null]) {
      await expect(setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion, fixedAmount: 900, actorId: 'trustee-b' })).rejects.toBeInstanceOf(
        PoolFixedAmountVersionConflictError,
      );
    }
    expect(await rowsOf(tx, pid)).toEqual(before);
  });

  for (const ahead of [[95], [95, 125], [95, 125, 160]]) {
    it(`⭐ allowed with ${ahead.length} change(s) scheduled ahead: all are closed and the first amount stays in force after every one of them`, async () => {
      const { client, tx } = getTx();
      const pid = await fresh();
      const now = await clock(client);
      for (const [i, d] of ahead.entries()) {
        await scheduleStandardChange(tx, { pariwarId: pid, expectedVersion: i === 0 ? null : i, fixedAmount: 700 + i, effectiveFrom: inDays(now, d), actorId: 'trustee-a' });
      }
      const row = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: ahead.length, fixedAmount: 310, actorId: 'trustee-a' });
      expect(row.version).toBe(ahead.length + 1);
      for (const d of [1, ...ahead.flatMap((x) => [x, x + 1]), 400]) {
        expect((await resolveEffectiveFixedAmountRow(tx, pid, inDays(now, d)))?.fixedAmount, `day ${String(d)}`).toBe(310);
      }
      expect(await resolveUpcomingFixedAmountChange(tx, pid, await clock(client))).toBeNull();
      // Each closed row keeps its own start (history), with a window of no length — never one that ends before it starts.
      for (const r of (await rowsOf(tx, pid)).slice(0, -1)) expect(r.effectiveUntil).toEqual(r.effectiveFrom);
    });
  }

  it('a page that is out of date is refused: a change was scheduled ahead since it loaded', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    await scheduleStandardChange(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 700, effectiveFrom: inDays(await clock(client), 95), actorId: 'trustee-a' });
    const err = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-b' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PoolFixedAmountVersionConflictError);
    expect((err as PoolFixedAmountVersionConflictError).actualVersion).toBe(1);
    expect(await rowsOf(tx, pid)).toHaveLength(1);
  });

  it('⭐ the 90 days are untouched: a normal change at short notice is STILL refused on a Pariwar with no amount', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    const now = await clock(client);
    for (const d of [0, 1, 89]) {
      await expect(
        scheduleStandardChange(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, effectiveFrom: inDays(now, d), actorId: 'trustee-a' }),
      ).rejects.toBeInstanceOf(PoolFixedAmountNoticeTooShortError);
    }
    expect(await rowsOf(tx, pid)).toEqual([]);
  });

  it('after a first amount, a later change and an emergency work as before', async () => {
    const { client, tx } = getTx();
    const pid = await fresh();
    const first = await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: 310, actorId: 'trustee-a' });
    const now = await clock(client);
    await scheduleStandardChange(tx, { pariwarId: pid, expectedVersion: 1, fixedAmount: 400, effectiveFrom: inDays(now, 95), actorId: 'trustee-a' });
    expect((await resolveEffectiveFixedAmountRow(tx, pid, inDays(now, 94)))?.fixedAmount).toBe(310);
    expect((await resolveEffectiveFixedAmountRow(tx, pid, inDays(now, 96)))?.fixedAmount).toBe(400);
    await applyEmergencyOverride(tx, {
      pariwarId: pid,
      expectedVersion: 2,
      fixedAmount: 350,
      effectiveFrom: new Date(first.effectiveFrom.getTime() + 1),
      documentedReason: 'reserve adequacy',
      panel: [
        { actor_id: 'a', actor_display: 'A' },
        { actor_id: 'b', actor_display: 'B' },
      ],
      attestedByActor: 'a',
      attestedDisplay: 'A',
    });
    expect((await resolveEffectiveFixedAmountRow(tx, pid, inDays(now, 1)))?.fixedAmount).toBe(350);
  });

  it('whole rupees, above 0, at most 1 crore', async () => {
    const { tx } = getTx();
    const pid = await fresh();
    for (const fixedAmount of [0, -1, 310.5, Number.NaN, MAX_POOL_FIXED_AMOUNT_INR + 1]) {
      await expect(setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount, actorId: 'x' })).rejects.toBeInstanceOf(PoolFixedAmountInvalidError);
    }
    expect((await setFirstFixedAmount(tx, { pariwarId: pid, expectedVersion: null, fixedAmount: MAX_POOL_FIXED_AMOUNT_INR, actorId: 'x' })).fixedAmount).toBe(MAX_POOL_FIXED_AMOUNT_INR);
  });
});

describe.skipIf(!hasDatabase)('Story 7.20 — Pariwars without a contribution amount in force', () => {
  setupLiveDb();

  /** ⚠ A very LOW id: the "all" read stops at 500 rows ordered by id, and a shared database may hold more Pariwars than that. */
  const lowId = (n: number): PariwarId => toPariwarId(`00000000-0000-4000-8000-${randomUUID().slice(24, 35)}${String(n)}`);
  const at = new Date('2027-01-15T00:00:00.000Z');

  async function amount(tx: Db, pid: PariwarId, from: string, until: string | null): Promise<void> {
    await tx.insert(poolFixedAmountSchedule).values({
      pariwarId: pid, version: 1, fixedAmount: 500, effectiveFrom: new Date(from), effectiveUntil: until === null ? null : new Date(until), changeType: 'standard', createdByActor: 'seed',
    });
  }

  it('⭐ lists only those with none in force: one with an amount and one without in the SAME read; scheduled ahead and ended are listed', async () => {
    const { tx } = getTx();
    const [withAmount, without, ahead, ended, startsNow, endsNow] = [1, 2, 3, 4, 5, 6].map(lowId) as [PariwarId, PariwarId, PariwarId, PariwarId, PariwarId, PariwarId];
    const all = [withAmount, without, ahead, ended, startsNow, endsNow];
    for (const p of all) await seedPassport(tx, p, { displayNameEn: `Name ${p.slice(-1)}` });
    await amount(tx, withAmount, '2026-01-01T00:00:00Z', null);
    await amount(tx, ahead, '2027-04-01T00:00:00Z', null);
    await amount(tx, ended, '2026-01-01T00:00:00Z', '2026-06-01T00:00:00Z');
    await amount(tx, startsNow, at.toISOString(), null); // the start is inclusive: in force
    await amount(tx, endsNow, '2026-01-01T00:00:00Z', at.toISOString()); // the end is exclusive: no longer in force
    const expected = [without, ahead, ended, endsNow].sort();

    const scoped = await listPariwarsWithoutFixedAmount(tx, { pariwarIds: all }, at);
    expect(scoped.rows.map((r) => r.pariwarId)).toEqual(expected);
    expect(scoped.rows.find((r) => r.pariwarId === without)?.displayNameEn).toBe('Name 2');
    expect(scoped.truncated).toBe(false);

    const everywhere = await listPariwarsWithoutFixedAmount(tx, 'all', at);
    expect(everywhere.rows.map((r) => r.pariwarId).filter((p) => (all as string[]).includes(p))).toEqual(expected);
  });

  it('⭐ reads only the Pariwars it was given, and none for an empty set', async () => {
    const { tx } = getTx();
    const [mine, other] = [lowId(1), lowId(2)];
    for (const p of [mine, other]) await seedPassport(tx, p);
    expect((await listPariwarsWithoutFixedAmount(tx, { pariwarIds: [mine] }, at)).rows.map((r) => r.pariwarId)).toEqual([mine]);
    expect(await listPariwarsWithoutFixedAmount(tx, { pariwarIds: [] }, at)).toEqual({ rows: [], truncated: false });
  });

  it('says when the list was cut off', async () => {
    const { tx } = getTx();
    const ids = [1, 2, 3].map(lowId);
    for (const p of ids) await seedPassport(tx, p);
    const cut = await listPariwarsWithoutFixedAmount(tx, { pariwarIds: ids }, at, 2);
    expect(cut.rows).toHaveLength(2);
    expect(cut.truncated).toBe(true);
    expect((await listPariwarsWithoutFixedAmount(tx, { pariwarIds: ids }, at, 3)).truncated).toBe(false);
  });

  it('⭐ the service role may read both tables (production logs in with it alone; a development login hides a missing grant)', async () => {
    const { client } = getTx();
    const { rows } = await client.query<{ t: string; ok: boolean }>(
      `SELECT t, has_table_privilege('twt_service', t, 'SELECT') AS ok FROM unnest(ARRAY['pariwar_passport', 'pool_fixed_amount_schedule']) AS t`,
    );
    expect(rows).toEqual([
      { t: 'pariwar_passport', ok: true },
      { t: 'pool_fixed_amount_schedule', ok: true },
    ]);
  });
});
