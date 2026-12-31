// Reconciliation review-queue read — live-DB integration (Story 9.8, Task 3; AC1/AC2).
//
// The cross-member queue read: enumerates every OPEN reconciliation case across the reconciling cycles'
// alert + pool streams, deduped open-vs-resolved via the existing hasLiveConfirmation chain + the new
// reject marker, ordered by derived deadline proximity. Exercised against real Postgres under PARIWAR_A
// inside the per-test BEGIN/ROLLBACK envelope. Own-committing writers accumulate rows, so we assert
// MEMBERSHIP by caseKey, NOT list counts ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import type { Db } from '../../../src/db.js';
import { CONFIRMED_EVENT_TYPE } from '../../../src/contribution/read.js';
import { CONTRIBUTION_MISMATCH_EVENT_TYPE } from '../../../src/contribution/history.js';
import {
  RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
  RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
} from '../../../src/reconciliation/events.js';
import {
  buildCaseKey,
  getReconciliationCaseDetail,
  listOpenReconciliationCases,
} from '../../../src/reconciliation/reconciliation-review-read.js';
import { reconciliationTailDeadline } from '../../../src/cycle-calendar/holiday-resolver.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { eventsLog } from '../../../src/schema/events_log.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { ALL_DAYS, PARIWAR_A, PARIWAR_B, enterAppScope, seedAlert, seedPool } from '../_helpers.js';

const POOL_OPENED = 'pool.opened_for_contributions';

async function seedEvent(
  tx: Db,
  pariwarId: string,
  input: {
    streamId: string;
    eventType: string;
    payload: Record<string, unknown>;
    occurredAt?: Date;
    eventId?: string;
    version?: number;
  },
): Promise<string> {
  const eventId = input.eventId ?? randomUUID();
  await tx.insert(eventsLog).values({
    eventId,
    streamId: input.streamId,
    eventType: input.eventType,
    payload: input.payload,
    eventVersion: input.version ?? Math.floor(Math.random() * 1_000_000) + 1,
    pariwarId,
    ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
  });
  return eventId;
}

/** Seed one reconciling cycle (a live alert + its pool + a pool-open event). Returns {alertId, poolId, cycleId}. */
async function seedReconcilingCycle(
  tx: Db,
  pariwarId: string,
  opts: { poolOpenAt?: Date; currentState?: 'live' | 'closed' } = {},
): Promise<{ alertId: string; poolId: string; cycleId: string }> {
  const cycleId = randomUUID();
  const alertId = await seedAlert(tx, pariwarId, { cycleId, currentState: opts.currentState ?? 'live' });
  const poolId = await seedPool(tx, pariwarId, { cycleId });
  await seedEvent(tx, pariwarId, {
    streamId: poolId,
    eventType: POOL_OPENED,
    payload: { poolId },
    occurredAt: opts.poolOpenAt ?? new Date('2026-07-01T00:00:00.000Z'),
  });
  return { alertId, poolId, cycleId };
}

const NOW = new Date('2026-07-10T00:00:00.000Z');

describe.skipIf(!hasDatabase)('listOpenReconciliationCases — live-DB (Story 9.8)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('lists an open mismatch case, and drops it once confirmed', async () => {
    const { client, tx } = getTx();
    const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
    const memberId = randomUUID();
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reason: 'wrong_pool' },
    });
    await enterAppScope(client, PARIWAR_A);

    const key = buildCaseKey('mismatch', poolId, memberId);
    const before = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    const row = before.rows.find((r) => r.caseKey === key);
    expect(row).toBeDefined();
    expect(row?.caseType).toBe('mismatch');
    expect(row?.memberId).toBe(memberId);
    expect(row?.mismatchReason).toBe('wrong_pool');

    // A live confirmation resolves the case → it drops from the OPEN queue.
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONFIRMED_EVENT_TYPE,
      payload: { poolId, memberId, alertId },
    });
    const after = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(after.rows.find((r) => r.caseKey === key)).toBeUndefined();
  });

  it('a reject marker closes the case (drops from OPEN)', async () => {
    const { client, tx } = getTx();
    const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
    const memberId = randomUUID();
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reason: 'no_statement_entry' },
    });
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reasonCode: 'no_evidence', attestedByActorIds: ['t1'], rejectedAt: NOW.toISOString() },
    });
    await enterAppScope(client, PARIWAR_A);

    const key = buildCaseKey('mismatch', poolId, memberId);
    const res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(res.rows.find((r) => r.caseKey === key)).toBeUndefined();
  });

  it('a self-verify screenshot on a mismatch is ONE merged case (type=mismatch, screenshot attached)', async () => {
    const { client, tx } = getTx();
    const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
    const memberId = randomUUID();
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reason: 'amount_mismatch' },
    });
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
      payload: { poolId, memberId, alertId, objectKey: 'k/abc', mismatchReason: 'amount_mismatch', contentType: 'image/jpeg', uploadedAt: NOW.toISOString() },
    });
    await enterAppScope(client, PARIWAR_A);

    const mismatchKey = buildCaseKey('mismatch', poolId, memberId);
    const selfVerifyKey = buildCaseKey('self_verify', poolId, memberId);
    const res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    const merged = res.rows.filter((r) => r.poolId === poolId && r.memberId === memberId);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.caseKey).toBe(mismatchKey);
    expect(res.rows.find((r) => r.caseKey === selfVerifyKey)).toBeUndefined();
    expect(merged[0]?.screenshotObjectKey).toBe('k/abc');
  });

  it('orders by deadline proximity — the earlier-opened live cycle sorts first', async () => {
    const { client, tx } = getTx();
    const early = await seedReconcilingCycle(tx, PARIWAR_A, { poolOpenAt: new Date('2026-07-01T00:00:00.000Z') });
    const late = await seedReconcilingCycle(tx, PARIWAR_A, { poolOpenAt: new Date('2026-07-06T00:00:00.000Z') });
    const mE = randomUUID();
    const mL = randomUUID();
    await seedEvent(tx, PARIWAR_A, { streamId: early.alertId, eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE, payload: { poolId: early.poolId, memberId: mE, alertId: early.alertId, reason: 'wrong_pool' } });
    await seedEvent(tx, PARIWAR_A, { streamId: late.alertId, eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE, payload: { poolId: late.poolId, memberId: mL, alertId: late.alertId, reason: 'wrong_pool' } });
    await enterAppScope(client, PARIWAR_A);

    const res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    const idxEarly = res.rows.findIndex((r) => r.caseKey === buildCaseKey('mismatch', early.poolId, mE));
    const idxLate = res.rows.findIndex((r) => r.caseKey === buildCaseKey('mismatch', late.poolId, mL));
    expect(idxEarly).toBeGreaterThanOrEqual(0);
    expect(idxLate).toBeGreaterThanOrEqual(0);
    expect(idxEarly).toBeLessThan(idxLate);
  });

  it('reverse re-opens a confirmed case; a fresh confirm drops it again (AC6 green→held→re-green)', async () => {
    const { client, tx } = getTx();
    const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
    const memberId = randomUUID();
    const key = buildCaseKey('mismatch', poolId, memberId);
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reason: 'wrong_pool' },
    });
    // Confirm #1 (explicit id so a reversal can name it) → the case drops (resolved).
    const confirmed1 = randomUUID();
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONFIRMED_EVENT_TYPE,
      payload: { poolId, memberId, alertId },
      eventId: confirmed1,
    });
    await enterAppScope(client, PARIWAR_A);
    let res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(res.rows.find((r) => r.caseKey === key)).toBeUndefined();

    // Reverse confirmation #1 → the case RE-OPENS (no live confirmation).
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: 'reconciliation.confirmation-reversed',
      payload: { poolId, memberId, alertId, reversedConfirmedEventId: confirmed1 },
    });
    res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(res.rows.find((r) => r.caseKey === key)).toBeDefined();

    // A FRESH confirmation (new event id) re-greens → drops again (monotonic per-event-id chain).
    await seedEvent(tx, PARIWAR_A, {
      streamId: alertId,
      eventType: CONFIRMED_EVENT_TYPE,
      payload: { poolId, memberId, alertId },
      eventId: randomUUID(),
    });
    res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(res.rows.find((r) => r.caseKey === key)).toBeUndefined();
  });

  it('is hard-scoped to the actor Pariwar (a cross-Pariwar case is invisible)', async () => {
    const { client, tx } = getTx();
    const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_B);
    const memberId = randomUUID();
    await seedEvent(tx, PARIWAR_B, {
      streamId: alertId,
      eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
      payload: { poolId, memberId, alertId, reason: 'wrong_pool' },
    });
    await enterAppScope(client, PARIWAR_A);

    const res = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
    expect(res.rows.find((r) => r.poolId === poolId)).toBeUndefined();
  });

  // ── Story 9.11 (AC3/AC8) — the over/under direction + excess surfaces on the queue row + case detail ────
  describe('Story 9.11 — over-payment surfacing', () => {
    // seedPool's default fixedAmount is 500 INR ⇒ expected 50,000 paise.
    const EXPECTED_PAISE = 50_000;

    it('an OVER-payment mismatch surfaces `over` + the correct excess (list row flag + detail)', async () => {
      const { client, tx } = getTx();
      const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
      const memberId = randomUUID();
      await seedEvent(tx, PARIWAR_A, {
        streamId: alertId,
        eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
        payload: {
          poolId,
          memberId,
          alertId,
          reason: 'amount_mismatch',
          depositedAmountPaise: 60_000, // > 50,000 ⇒ over by ₹100
          expectedAmountPaise: EXPECTED_PAISE,
        },
      });
      await enterAppScope(client, PARIWAR_A);

      const key = buildCaseKey('mismatch', poolId, memberId);
      const list = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
      const row = list.rows.find((r) => r.caseKey === key);
      expect(row?.overpaymentExcessPaise).toBe(10_000); // 60,000 − 50,000

      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW });
      expect(detail?.amountMismatch).toEqual({ direction: 'over', excessPaise: 10_000 });
    });

    it('an UNDER-payment mismatch surfaces `under`; the list row does NOT flag it (over-only)', async () => {
      const { client, tx } = getTx();
      const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
      const memberId = randomUUID();
      await seedEvent(tx, PARIWAR_A, {
        streamId: alertId,
        eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
        payload: {
          poolId,
          memberId,
          alertId,
          reason: 'amount_mismatch',
          depositedAmountPaise: 40_000, // < 50,000 ⇒ under by ₹100
          expectedAmountPaise: EXPECTED_PAISE,
        },
      });
      await enterAppScope(client, PARIWAR_A);

      const key = buildCaseKey('mismatch', poolId, memberId);
      const list = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
      expect(list.rows.find((r) => r.caseKey === key)?.overpaymentExcessPaise).toBeNull();

      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW });
      expect(detail?.amountMismatch).toEqual({ direction: 'under', excessPaise: -10_000 });
    });

    it('a wrong_pool mismatch surfaces NEITHER (no amount fact — the amounts were never compared)', async () => {
      const { client, tx } = getTx();
      const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
      const memberId = randomUUID();
      await seedEvent(tx, PARIWAR_A, {
        streamId: alertId,
        eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
        payload: { poolId, memberId, alertId, reason: 'wrong_pool' },
      });
      await enterAppScope(client, PARIWAR_A);

      const key = buildCaseKey('mismatch', poolId, memberId);
      const list = await listOpenReconciliationCases(tx, { pariwarId: toPariwarId(PARIWAR_A), now: NOW });
      expect(list.rows.find((r) => r.caseKey === key)?.overpaymentExcessPaise).toBeNull();

      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW });
      expect(detail?.amountMismatch).toBeNull();
    });
  });

  // ── Review fix (Story 9.11 code review) — getReconciliationCaseDetail's mismatch selection is
  // order-independent (picks the row with the max occurredAt, not whichever row Postgres returns last). The
  // underlying query has no ORDER BY, so a naive "last row wins" reducer would silently pick the WRONG
  // mismatch reason whenever the DB's return order didn't match chronological order. Seed the chronologically
  // LATER event FIRST and the chronologically EARLIER event SECOND (reversing insertion vs. occurredAt order)
  // to prove the selection tracks occurredAt, not insertion/return order. Applies to every mismatch reason —
  // not just amount_mismatch — so a non-amount reason pair is used deliberately.
  describe('Review fix — getReconciliationCaseDetail latest-mismatch selection is order-independent', () => {
    it('a later-occurredAt mismatch reason wins even when it is inserted BEFORE an earlier-occurredAt one', async () => {
      const { client, tx } = getTx();
      const { alertId, poolId } = await seedReconcilingCycle(tx, PARIWAR_A);
      const memberId = randomUUID();
      const laterAt = new Date('2026-07-08T00:00:00.000Z');
      const earlierAt = new Date('2026-07-05T00:00:00.000Z');

      // Inserted FIRST, but chronologically the LATEST mismatch — must be the one that wins.
      await seedEvent(tx, PARIWAR_A, {
        streamId: alertId,
        eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
        payload: { poolId, memberId, alertId, reason: 'wrong_pool' },
        occurredAt: laterAt,
      });
      // Inserted SECOND, but chronologically EARLIER — a naive "last row wins" reducer would pick this one.
      await seedEvent(tx, PARIWAR_A, {
        streamId: alertId,
        eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
        payload: { poolId, memberId, alertId, reason: 'entry_already_claimed' },
        occurredAt: earlierAt,
      });
      await enterAppScope(client, PARIWAR_A);

      const key = buildCaseKey('mismatch', poolId, memberId);
      const detail = await getReconciliationCaseDetail(tx, { pariwarId: toPariwarId(PARIWAR_A), caseKey: key, now: NOW });
      expect(detail?.mismatchReason).toBe('wrong_pool');
      expect(detail?.raisedAt?.toISOString()).toBe(laterAt.toISOString());
      expect(detail?.amountMismatch).toBeNull(); // neither reason is amount_mismatch
    });
  });

  // ── Story 7.12 (AC6) — what blocks a closed drive ─────────────────────────────────────────────────
  describe('Story 7.12 — after the close', () => {
    const CLOSED_AT = new Date('2026-07-16T06:00:00.000Z');
    const TAIL_END = reconciliationTailDeadline(CLOSED_AT, []).tailDeadlineAt;
    const AFTER = new Date(TAIL_END.getTime() + 60_000);
    const LATER = new Date('2026-07-17T06:00:00.000Z');
    const pariwarId = toPariwarId(PARIWAR_A);

    /** A cycle that opened on 1 July and closed on the 16th. Versions are explicit: the fold orders by them. */
    async function closedCycle(poolState: 'closed' | 'settled' = 'closed', alertState: 'live' | 'closed' = 'closed') {
      const { tx } = getTx();
      const cycleId = randomUUID();
      const alertId = await seedAlert(tx, PARIWAR_A, { cycleId, currentState: alertState });
      const poolId = await seedPool(tx, PARIWAR_A, { cycleId, currentState: alertState === 'live' ? 'live' : poolState });
      let version = 0;
      const put = (streamId: string, eventType: string, payload: Record<string, unknown>, occurredAt: Date) =>
        seedEvent(tx, PARIWAR_A, { streamId, eventType, payload, occurredAt, version: (version += 1) });
      await put(poolId, POOL_OPENED, { poolId }, new Date('2026-07-01T06:00:00.000Z'));
      await put(alertId, 'alert.live', {}, new Date('2026-07-01T06:00:00.000Z'));
      if (alertState === 'closed') await put(alertId, 'alert.closed', {}, CLOSED_AT);
      return {
        alertId, poolId, put,
        attest: (memberId: string) =>
          put(alertId, 'contribution.utr-attested', { poolId, memberId, tr: randomUUID(), utr: '100000000001' }, new Date('2026-07-15T06:00:00.000Z')),
        /** Upload a statement and (by default) have the matcher read it. */
        async statement(at: Date, opts: { read?: boolean; by?: 'nominee' | 'staff'; parsed?: boolean; empty?: boolean } = {}) {
          const payload = { poolId, uploadedByRole: opts.by ?? 'nominee', ...(opts.parsed === undefined ? {} : { parsed: opts.parsed }), ...(opts.parsed === false ? {} : ALL_DAYS) };
          const id = await put(poolId, 'reconciliation.statement-uploaded', payload, at);
          const read = { poolId, statementEventId: id, ...(opts.empty ? { empty: true } : {}) };
          if (opts.read ?? true) await put(poolId, 'reconciliation.statement-read', read, at);
        },
        confirm: (memberId: string, at = LATER) => put(alertId, CONFIRMED_EVENT_TYPE, { poolId, memberId, alertId }, at),
        reject: (memberId: string, at = LATER) => put(alertId, RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE, { poolId, memberId, alertId }, at),
        reverse: (memberId: string, reversedConfirmedEventId: string, at = LATER) =>
          put(alertId, 'reconciliation.confirmation-reversed', { poolId, memberId, alertId, reversedConfirmedEventId }, at),
      };
    }
    const rowsOf = async (poolId: string, now = AFTER) =>
      (await listOpenReconciliationCases(getTx().tx, { pariwarId, now, limit: 200 })).rows.filter((r) => r.poolId === poolId);
    const detailOf = (caseKey: string, now = AFTER) => getReconciliationCaseDetail(getTx().tx, { pariwarId, caseKey, now });
    const app = () => enterAppScope(getTx().client, PARIWAR_A);

    it('an unmatched UTR is a derived no_statement_entry case: same reason and date in the detail, and no event written', async () => {
      const c = await closedCycle();
      const memberId = randomUUID();
      await c.attest(memberId);
      await c.statement(LATER);
      await app();
      const rows = await rowsOf(c.poolId);
      expect(rows).toEqual([expect.objectContaining({
        caseKey: buildCaseKey('mismatch', c.poolId, memberId), caseType: 'mismatch', memberId,
        mismatchReason: 'no_statement_entry', raisedAt: TAIL_END, deadlineAt: TAIL_END,
      })]);
      expect(await detailOf(rows[0]!.caseKey)).toMatchObject({ status: 'open', mismatchReason: 'no_statement_entry', raisedAt: TAIL_END });
      const { rows: written } = await getTx().client.query(
        "SELECT 1 FROM events_log WHERE stream_id = $1 AND event_type = 'contribution.reconciliation-mismatch'", [c.alertId]);
      expect(written).toEqual([]);
      // One millisecond before the period ends, nothing is derived — in the list or the detail.
      const early = new Date(TAIL_END.getTime() - 1);
      expect(await rowsOf(c.poolId, early)).toEqual([]);
      expect(await detailOf(rows[0]!.caseKey, early)).toMatchObject({ mismatchReason: null, raisedAt: null });
      // Rejecting it resolves it, for both reads.
      await getTx().client.query('RESET ROLE');
      await c.reject(memberId);
      await app();
      expect(await rowsOf(c.poolId)).toEqual([]);
      expect(await detailOf(rows[0]!.caseKey)).toMatchObject({ status: 'rejected' });
    });

    // ── W1 — a trustee may only decide a case that is really there ──
    describe('memberCaseExists: the detail knows a real member case from an invented one', () => {
      const exists = async (c: { poolId: string }, memberId: string, now = AFTER) =>
        (await detailOf(buildCaseKey('mismatch', c.poolId, memberId), now))?.memberCaseExists;

      it('a member who never paid into the drive: no case, though the pool is real', async () => {
        const c = await closedCycle();
        await c.attest(randomUUID());
        await c.statement(LATER);
        await app();
        expect(await exists(c, randomUUID())).toBe(false);
      });

      it('an entered payment is no case before the checking period ends, or without a late statement; then it is', async () => {
        const c = await closedCycle();
        const memberId = randomUUID();
        await c.attest(memberId);
        await app();
        expect(await exists(c, memberId)).toBe(false); // no statement
        await getTx().client.query('RESET ROLE');
        await c.statement(LATER);
        await app();
        expect(await exists(c, memberId, new Date(TAIL_END.getTime() - 1))).toBe(false);
        expect(await exists(c, memberId, TAIL_END)).toBe(true);
      });

      it('a member’s case in ANOTHER pool of the same cycle is not a case in this one', async () => {
        const c = await closedCycle();
        const memberId = randomUUID();
        const { tx } = getTx();
        await seedEvent(tx, PARIWAR_A, {
          streamId: c.alertId, eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE,
          payload: { poolId: randomUUID(), memberId, alertId: c.alertId, reason: 'wrong_pool' }, occurredAt: LATER,
        });
        await app();
        expect(await detailOf(buildCaseKey('mismatch', c.poolId, memberId))).toMatchObject({ memberCaseExists: false, mismatchReason: null });
      });

      it('a mismatch, a screenshot, a confirmed, a rejected and a reversed payment are all real cases; a pool case has no member', async () => {
        const c = await closedCycle();
        const { tx } = getTx();
        const [flagged, shown, green, refused, undone] = Array.from({ length: 5 }, () => randomUUID()) as [string, string, string, string, string];
        const mark = (eventType: string, memberId: string, extra: Record<string, unknown>) =>
          seedEvent(tx, PARIWAR_A, { streamId: c.alertId, eventType, payload: { poolId: c.poolId, memberId, alertId: c.alertId, ...extra }, occurredAt: LATER });
        await mark(CONTRIBUTION_MISMATCH_EVENT_TYPE, flagged, { reason: 'wrong_pool' });
        await mark(RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE, shown, { objectKey: 'k' });
        await c.confirm(green);
        await c.reject(refused);
        await c.reverse(undone, await c.confirm(undone));
        await app();
        for (const memberId of [flagged, shown, green, refused, undone]) expect(await exists(c, memberId)).toBe(true);
        expect((await detailOf(buildCaseKey('takeover', c.poolId, null)))?.memberCaseExists).toBeNull();
      });
    });

    const missing: [string, (c: Awaited<ReturnType<typeof closedCycle>>) => Promise<void>][] = [
      ['no statement', async () => undefined],
      ['one uploaded after the close, not read', (c) => c.statement(LATER, { read: false })],
      ['one read, but uploaded before the close', (c) => c.statement(new Date('2026-07-15T12:00:00.000Z'))],
    ];
    for (const [name, arrange] of missing) {
      it(`${name}: no member is offered for rejection, and ONE takeover row says a statement is missing`, async () => {
        const c = await closedCycle();
        await c.attest(randomUUID());
        await c.attest(randomUUID());
        await arrange(c);
        await app();
        const rows = await rowsOf(c.poolId);
        expect(rows.map((r) => r.caseType)).toEqual(['takeover']);
        expect((await detailOf(rows[0]!.caseKey))?.raisedAt).toEqual(rows[0]!.raisedAt);
      });
    }

    it('the takeover row appears at the period’s end even when the family was engaged yesterday', async () => {
      const c = await closedCycle();
      await c.statement(new Date(CLOSED_AT.getTime() - 1000));
      await app();
      expect(await rowsOf(c.poolId, new Date(TAIL_END.getTime() - 1))).toEqual([]);
      expect(await rowsOf(c.poolId, TAIL_END)).toEqual([expect.objectContaining({ caseType: 'takeover', raisedAt: TAIL_END })]);
    });

    it('a statement STAFF uploaded after the close clears the takeover row once read', async () => {
      const c = await closedCycle();
      await c.statement(LATER, { by: 'staff' });
      await app();
      expect(await rowsOf(c.poolId, new Date('2026-08-20T00:00:00.000Z'))).toEqual([]);
    });

    for (const alertState of ['live', 'closed'] as const) {
      it(`a reversed payment is listed at once in a ${alertState} cycle, with no reason, until it is decided`, async () => {
        const c = await closedCycle('closed', alertState);
        const memberId = randomUUID();
        await c.attest(memberId);
        if (alertState === 'closed') await c.statement(LATER);
        const at = new Date('2026-07-17T09:00:00.000Z');
        await c.reverse(memberId, await c.confirm(memberId), at);
        await app();
        const now = new Date('2026-07-17T10:00:00.000Z'); // the period is still open
        const key = buildCaseKey('mismatch', c.poolId, memberId);
        const row = (await rowsOf(c.poolId, now)).find((r) => r.caseKey === key);
        expect(row).toMatchObject({ mismatchReason: null, raisedAt: at });
        expect(await detailOf(key, now)).toMatchObject({ status: 'open', mismatchReason: null, raisedAt: at });
        await getTx().client.query('RESET ROLE');
        await c.reject(memberId);
        await app();
        expect((await rowsOf(c.poolId, now)).find((r) => r.caseKey === key)).toBeUndefined();
      });
    }

    it('rejected, confirmed, then reversed: open again in the list AND the detail', async () => {
      const c = await closedCycle();
      const memberId = randomUUID();
      await c.attest(memberId);
      await c.statement(LATER);
      await c.reject(memberId);
      await c.reverse(memberId, await c.confirm(memberId));
      await app();
      const key = buildCaseKey('mismatch', c.poolId, memberId);
      expect((await rowsOf(c.poolId)).map((r) => r.caseKey)).toEqual([key]);
      expect(await detailOf(key)).toMatchObject({ status: 'open' });
    });

    it('a settled pool has no row of any kind, though its cycle is still closed', async () => {
      const c = await closedCycle('settled');
      const a = randomUUID();
      await c.attest(a);
      await c.put(c.alertId, CONTRIBUTION_MISMATCH_EVENT_TYPE, { poolId: c.poolId, memberId: a, reason: 'wrong_pool' }, LATER);
      await c.put(c.poolId, 'reconciliation.manual_transcription_requested', { poolId: c.poolId }, LATER);
      await app();
      expect(await rowsOf(c.poolId, new Date('2026-08-20T00:00:00.000Z'))).toEqual([]);
    });

    it('a transcription request clears when a LATER statement is read, not an earlier one; it never dates a member’s case', async () => {
      const c = await closedCycle();
      const memberId = randomUUID();
      await c.attest(memberId);
      await c.statement(LATER);
      await c.put(c.poolId, 'reconciliation.manual_transcription_requested', { poolId: c.poolId, reason: 'unsupported_file' }, LATER);
      await app();
      const types = async () => (await rowsOf(c.poolId)).map((r) => r.caseType).sort();
      expect(await types()).toEqual(['manual_transcription', 'mismatch']);
      expect(await detailOf(buildCaseKey('mismatch', c.poolId, memberId))).toMatchObject({ mismatchReason: 'no_statement_entry', raisedAt: TAIL_END });
      await getTx().client.query('RESET ROLE');
      await c.statement(LATER);
      await app();
      expect(await types()).toEqual(['mismatch']);
    });

    // ── Code review round 2 (`-652`, second dated line) ──
    for (const [name, at] of [['after the close', LATER], ['before the close', new Date('2026-07-15T12:00:00.000Z')]] as const) {
      it(`a readable statement uploaded ${name} and still unread: nobody is offered for rejection, and the takeover row says so`, async () => {
        const c = await closedCycle();
        const memberId = randomUUID();
        await c.attest(memberId);
        await c.statement(LATER, { parsed: true });
        await c.statement(at, { parsed: true, read: false });
        await app();
        const rows = await rowsOf(c.poolId);
        expect(rows).toEqual([expect.objectContaining({ caseType: 'takeover', missingStatement: 'unread' })]);
        expect(await detailOf(buildCaseKey('mismatch', c.poolId, memberId))).toMatchObject({ memberCaseExists: false, mismatchReason: null });
      });
    }

    it('a statement that read as empty, and one waiting for transcription, hold nothing back', async () => {
      const c = await closedCycle();
      const memberId = randomUUID();
      await c.attest(memberId);
      await c.statement(LATER, { parsed: true });
      await c.statement(LATER, { parsed: true, empty: true });
      await c.statement(LATER, { parsed: false, read: false });
      await app();
      expect((await rowsOf(c.poolId)).map((r) => r.mismatchReason)).toEqual(['no_statement_entry']);
    });

    it('an empty statement is not the late statement: the takeover row says one from after the close is missing', async () => {
      const c = await closedCycle();
      await c.attest(randomUUID());
      await c.statement(LATER, { parsed: true, empty: true });
      await app();
      expect(await rowsOf(c.poolId)).toEqual([expect.objectContaining({ caseType: 'takeover', missingStatement: 'after_close' })]);
    });

    for (const alertState of ['closed', 'settled'] as const) {
      it(`a payment reversed on a settled drive (cycle ${alertState}) is listed until a trustee decides it`, async () => {
        const c = await closedCycle('settled');
        if (alertState === 'settled') {
          await getTx().client.query("SET LOCAL app.alert_state_writer = 'on'");
          await getTx().client.query("UPDATE alerts SET current_state = 'settled' WHERE alert_id = $1", [c.alertId]);
        }
        const memberId = randomUUID();
        await c.attest(memberId);
        await c.reverse(memberId, await c.confirm(memberId));
        await app();
        const key = buildCaseKey('mismatch', c.poolId, memberId);
        expect((await rowsOf(c.poolId)).map((r) => r.caseKey)).toEqual([key]);
        expect(await detailOf(key)).toMatchObject({ status: 'open', memberCaseExists: true });
        await getTx().client.query('RESET ROLE');
        await c.reject(memberId);
        await app();
        expect(await rowsOf(c.poolId)).toEqual([]);
      });
    }

    it('the only statement from after the close is still unread: the takeover row says it is waiting, ⛔ that one is missing', async () => {
      const c = await closedCycle();
      await c.attest(randomUUID());
      await c.statement(LATER, { parsed: true, read: false });
      await app();
      expect(await rowsOf(c.poolId)).toEqual([expect.objectContaining({ caseType: 'takeover', missingStatement: 'unread' })]);
    });

    it('an unmatched number with a screenshot is a screenshot case that says no statement line matches it', async () => {
      const c = await closedCycle();
      const memberId = randomUUID();
      await c.attest(memberId);
      await c.statement(LATER);
      await c.put(c.alertId, RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE, { poolId: c.poolId, memberId, objectKey: 'k' }, LATER);
      await app();
      const rows = await rowsOf(c.poolId);
      expect(rows).toEqual([expect.objectContaining({ caseType: 'self_verify', mismatchReason: 'no_statement_entry' })]);
      expect(await detailOf(rows[0]!.caseKey)).toMatchObject({ mismatchReason: 'no_statement_entry' });
    });

    it('older rows cannot fill the page: one place in five is kept for the derived cases', async () => {
      const c = await closedCycle();
      for (let i = 0; i < 12; i += 1) await c.attest(randomUUID());
      await c.statement(LATER);
      for (let i = 0; i < 20; i += 1) {
        await c.put(c.alertId, CONTRIBUTION_MISMATCH_EVENT_TYPE, { poolId: c.poolId, memberId: randomUUID(), reason: 'wrong_pool' }, LATER);
      }
      await app();
      const res = await listOpenReconciliationCases(getTx().tx, { pariwarId, now: AFTER, limit: 10 });
      expect(res.truncated).toBe(true);
      expect(res.rows.map((r) => r.derived === true)).toEqual([...Array<boolean>(8).fill(false), true, true]);
    });

    it('60 derived rows do not push one dated case off the default page of 50 (Trustee-Lite’s read)', async () => {
      const c = await closedCycle();
      for (let i = 0; i < 60; i += 1) await c.attest(randomUUID());
      await c.statement(LATER);
      // A later deadline than every derived row, so the plain deadline order would put it last.
      const live = await seedReconcilingCycle(getTx().tx, PARIWAR_A, { poolOpenAt: new Date('2026-07-18T00:00:00.000Z') });
      const memberId = randomUUID();
      await seedEvent(getTx().tx, PARIWAR_A, {
        streamId: live.alertId, eventType: CONTRIBUTION_MISMATCH_EVENT_TYPE, payload: { poolId: live.poolId, memberId, reason: 'wrong_pool' },
      });
      await app();
      const res = await listOpenReconciliationCases(getTx().tx, { pariwarId, now: AFTER });
      expect(res.truncated).toBe(true);
      expect(res.rows).toHaveLength(50);
      const dated = res.rows.findIndex((r) => r.caseKey === buildCaseKey('mismatch', live.poolId, memberId));
      const derived = res.rows.findIndex((r) => r.poolId === c.poolId);
      expect(dated).toBeGreaterThanOrEqual(0);
      expect(dated).toBeLessThan(derived);
    });
  });
});
