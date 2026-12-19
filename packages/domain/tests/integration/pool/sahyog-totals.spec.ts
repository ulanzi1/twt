// The PER-PARIWAR SAHYOG TOTALS read — live-DB integration (Story 11b.7, Task 3; AC1–AC4).
//
// ⭐ WHY LIVE-DB: every load-bearing property is SQL — the ledger trigger that folds a reversal into
// `reversed_at`, the coverage watermark, `liveAtInstant`, the `pools` join and the `::int` casts.
//
// ⚠ Seeding (story Dev Notes "Seeding"):
//   · a FRESH `randomUUID()` Pariwar for every exact-count leg — `PARIWAR_A` is shared;
//   · every confirmation carries `{ poolId, memberId }` (both UUIDs) — the ledger trigger SKIPS a
//     confirmation without a UUID `memberId`, so a copied no-member seed reads `0/0` vacuously;
//   · confirmations AND reversals get EXPLICIT `occurredAt` values (the default is the tx's `now()`
//     for both, which makes "as of before the reversal" impossible);
//   · coverage through the REAL writer, called AFTER the leg's events, so `covered_from` (= the
//     earliest seeded `occurred_at`) is ≤ every `asOf` the leg uses.
// Seeds run as superuser; reads run under `enterAppScope` except the cross-Pariwar leg, which stays
// superuser so it proves the EXPLICIT `pariwar_id` filter, ⛔ not RLS.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { contribution, ids, pool as poolDomain, schema } from '../../../src/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedEvent, seedPool } from '../_helpers.js';
import type { Db } from '../../../src/db.js';

const CONFIRMED = 'contribution.confirmed';
const REVERSED = 'reconciliation.confirmation-reversed';

/** A confirmation naming `poolId` and `memberId`, at an explicit instant. Returns its EVENT id. */
async function seedConfirmed(
  tx: Db,
  pariwarId: string,
  poolId: string,
  memberId: string,
  occurredAt: Date,
): Promise<string> {
  const eventId = randomUUID();
  await tx.insert(schema.eventsLog).values({
    eventId,
    streamId: randomUUID(),
    eventType: CONFIRMED,
    eventVersion: 1,
    payload: { poolId, memberId },
    actorId: null,
    pariwarId,
    occurredAt,
  });
  return eventId;
}

/** A reversal of `confirmedEventId`, at an explicit instant (later than its confirmation's). */
async function seedReversal(
  tx: Db,
  pariwarId: string,
  poolId: string,
  confirmedEventId: string,
  occurredAt: Date,
): Promise<void> {
  await seedEvent(tx, pariwarId, {
    eventType: REVERSED,
    occurredAt,
    payload: { poolId, reversedConfirmedEventId: confirmedEventId },
  });
}

async function recordCoverage(tx: Db, pariwarId: string): Promise<void> {
  await contribution.recordContributionProjectionCoverage(tx, ids.pariwarId(pariwarId));
}

/** An instant `minutes` before the DB clock — ⛔ never a JS `new Date()` for "now". */
function minutesBefore(now: Date, minutes: number): Date {
  return new Date(now.getTime() - minutes * 60_000);
}

describe.skipIf(!hasDatabase)('Pariwar Sahyog totals (Story 11b.7)', () => {
  setupLiveDb();

  it('AC1/DL2 — counts every pool (all four states), the live ones, distinct members and the confirmed amount', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const t = minutesBefore(now, 60);

    const spawned = await seedPool(tx, p, { currentState: 'spawned', fixedAmount: 500 });
    const live1 = await seedPool(tx, p, { currentState: 'live', fixedAmount: 500 });
    const live2 = await seedPool(tx, p, { currentState: 'live', fixedAmount: 300 });
    const closed = await seedPool(tx, p, { currentState: 'closed', fixedAmount: 200 });
    await seedPool(tx, p, { currentState: 'settled', fixedAmount: 100 });

    const m1 = randomUUID();
    const m2 = randomUUID();
    const m3 = randomUUID();
    // m1 gave to three drives — counts ONCE as a person.
    await seedConfirmed(tx, p, live1, m1, t);
    await seedConfirmed(tx, p, live2, m1, t);
    await seedConfirmed(tx, p, closed, m1, t);
    await seedConfirmed(tx, p, live1, m2, t);
    await seedConfirmed(tx, p, spawned, m3, t);
    await recordCoverage(tx, p);

    await enterAppScope(client, p);
    const asOf = await poolDomain.readDbNow(tx);
    const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), asOf);

    expect(totals.asOf).toEqual(asOf);
    expect(totals.drives).toBe(5);
    expect(totals.liveDrives).toBe(2);
    expect(totals.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 3,
      // live1: 2 × 500 · live2: 1 × 300 · closed: 1 × 200 · spawned: 1 × 500
      confirmedAmountInr: 1000 + 300 + 200 + 500,
    });
    // ⭐ The casts held — numbers, ⛔ never bigint strings.
    expect(Number.isSafeInteger(totals.drives)).toBe(true);
  });

  it('AC2 — a reversed confirmation counts before its reversal and not after, in BOTH figures', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const tConfirm = minutesBefore(now, 60);
    const tBetween = minutesBefore(now, 40);
    const tReverse = minutesBefore(now, 30);

    const drive = await seedPool(tx, p, { currentState: 'live', fixedAmount: 400 });
    const keeper = randomUUID(); // one live + one reversed confirmation — STAYS
    const leaver = randomUUID(); // only confirmation reversed — DROPS OUT
    await seedConfirmed(tx, p, drive, keeper, tConfirm);
    const keeperReversed = await seedConfirmed(tx, p, drive, keeper, tConfirm);
    const leaverOnly = await seedConfirmed(tx, p, drive, leaver, tConfirm);
    await seedReversal(tx, p, drive, keeperReversed, tReverse);
    await seedReversal(tx, p, drive, leaverOnly, tReverse);
    await recordCoverage(tx, p);

    await enterAppScope(client, p);
    const before = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), tBetween);
    expect(before.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 2,
      confirmedAmountInr: 3 * 400,
    });

    const after = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), now);
    expect(after.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 1,
      confirmedAmountInr: 1 * 400,
    });
  });

  it('AC3 — NO coverage row ⇒ `unavailable` (never 0), while the pool counts are still counted', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const drive = await seedPool(tx, p, { currentState: 'live', fixedAmount: 500 });
    await seedConfirmed(tx, p, drive, randomUUID(), minutesBefore(now, 10));
    // ⛔ recordCoverage deliberately NOT called.

    await enterAppScope(client, p);
    const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), now);
    expect(totals.drives).toBe(1);
    expect(totals.liveDrives).toBe(1);
    expect(totals.contributions).toEqual({ kind: 'unavailable' });
  });

  it('AC3 — `asOf` EARLIER than `covered_from` ⇒ `unavailable`', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const earliest = minutesBefore(now, 30);
    const drive = await seedPool(tx, p, { currentState: 'closed', fixedAmount: 500 });
    await seedConfirmed(tx, p, drive, randomUUID(), earliest);
    await recordCoverage(tx, p); // covered_from = `earliest`

    await enterAppScope(client, p);
    const beforeCoverage = await poolDomain.readPariwarSahyogTotals(
      tx,
      ids.pariwarId(p),
      minutesBefore(now, 31),
    );
    expect(beforeCoverage.drives).toBe(1);
    expect(beforeCoverage.contributions).toEqual({ kind: 'unavailable' });

    // Control: at `covered_from` itself it IS counted (the lower bound is inclusive).
    const atCoverage = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), earliest);
    expect(atCoverage.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 1,
      confirmedAmountInr: 500,
    });
  });

  it('AC3 — a covered Pariwar with no confirmations is a REAL zero (`counted` 0 / 0)', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    await seedPool(tx, p, { currentState: 'live', fixedAmount: 500 });
    await recordCoverage(tx, p); // no events ⇒ covered_from = the tx's now()

    await enterAppScope(client, p);
    const asOf = await poolDomain.readDbNow(tx); // same tx ⇒ equal ⇒ covered
    const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), asOf);
    expect(totals.drives).toBe(1);
    expect(totals.liveDrives).toBe(1);
    expect(totals.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 0,
      confirmedAmountInr: 0,
    });
  });

  it('AC4 — per-pool parity with CONFIRMED_CONTRIBUTION_COUNT, and the amount is Σ poolDeliveredTotalInr over the same pools', async () => {
    const { client, tx } = getTx();
    const p = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const t = minutesBefore(now, 50);
    const tRev = minutesBefore(now, 20);

    const a = await seedPool(tx, p, { currentState: 'live', fixedAmount: 500 });
    const b = await seedPool(tx, p, { currentState: 'closed', fixedAmount: 250 });
    const c = await seedPool(tx, p, { currentState: 'settled', fixedAmount: 150 });
    const negative = await seedPool(tx, p, { currentState: 'live', fixedAmount: -100 });
    await seedPool(tx, p, { currentState: 'spawned', fixedAmount: 700 }); // no confirmations

    await seedConfirmed(tx, p, a, randomUUID(), t);
    await seedConfirmed(tx, p, a, randomUUID(), t);
    const reversed = await seedConfirmed(tx, p, a, randomUUID(), t);
    await seedReversal(tx, p, a, reversed, tRev);
    await seedConfirmed(tx, p, b, randomUUID(), t);
    await seedConfirmed(tx, p, c, randomUUID(), t);
    await seedConfirmed(tx, p, c, randomUUID(), t);
    await seedConfirmed(tx, p, negative, randomUUID(), t);
    await recordCoverage(tx, p);

    await enterAppScope(client, p);
    const asOf = await poolDomain.readDbNow(tx);

    // The public fragment, selected DIRECTLY over `pools` (⛔ not `listPublicSahyogDrivePools`).
    const direct = await tx
      .select({
        poolId: schema.pools.poolId,
        fixedAmount: schema.pools.fixedAmount,
        count: poolDomain.CONFIRMED_CONTRIBUTION_COUNT(asOf),
      })
      .from(schema.pools)
      .where(sql`${schema.pools.pariwarId} = ${p}`);
    expect(direct).toHaveLength(5);

    const live = await poolDomain.readPariwarSahyogLiveSet(tx, ids.pariwarId(p), asOf);
    const liveByPool = new Map(live.byPool.map((x) => [x.poolId, x.liveConfirmations]));
    let expectedAmount = 0;
    for (const row of direct) {
      const publicCount = Number(row.count);
      // A pool absent from the ledger grouping counts as 0.
      expect(liveByPool.get(row.poolId) ?? 0, `pool ${row.poolId}`).toBe(publicCount);
      expectedAmount += poolDomain.poolDeliveredTotalInr(publicCount, row.fixedAmount);
    }
    // Teeth: the fixture is not all-zero, and the reversal and the negative pool are both in play.
    expect(liveByPool.get(a)).toBe(2);
    expect(liveByPool.get(negative)).toBe(1);

    const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(p), asOf);
    expect(totals.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 6,
      // a: 2 × 500 · b: 1 × 250 · c: 2 × 150 · negative: clamped 0 · spawned: 0
      confirmedAmountInr: expectedAmount,
    });
    expect(expectedAmount).toBe(1000 + 250 + 300);
  });

  it("AC1 — a second Pariwar's pools and confirmations are never counted (superuser: the explicit filter, not RLS)", async () => {
    const { tx } = getTx();
    const mine = randomUUID();
    const theirs = randomUUID();
    const now = await poolDomain.readDbNow(tx);
    const t = minutesBefore(now, 15);
    const sharedMember = randomUUID();

    const myDrive = await seedPool(tx, mine, { currentState: 'live', fixedAmount: 500 });
    await seedConfirmed(tx, mine, myDrive, sharedMember, t);
    const theirDrive = await seedPool(tx, theirs, { currentState: 'live', fixedAmount: 900 });
    await seedPool(tx, theirs, { currentState: 'closed', fixedAmount: 900 });
    await seedConfirmed(tx, theirs, theirDrive, sharedMember, t);
    await seedConfirmed(tx, theirs, theirDrive, randomUUID(), t);
    await recordCoverage(tx, mine);
    await recordCoverage(tx, theirs);

    // ⛔ No enterAppScope — still superuser, so RLS would let everything through.
    const totals = await poolDomain.readPariwarSahyogTotals(tx, ids.pariwarId(mine), now);
    expect(totals.drives).toBe(1);
    expect(totals.liveDrives).toBe(1);
    expect(totals.contributions).toEqual({
      kind: 'counted',
      membersWithConfirmed: 1,
      confirmedAmountInr: 500,
    });
  });
});
