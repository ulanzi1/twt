// A member's MEMBERSHIP YEAR — Story 3.19 (Task 1; AC1, AC3, AC4). ⭐ THE ONE DEFINITION.
//
// ⛔ A second definition anywhere: the renewal-status read (`renewal-read.ts`), the 3.8 renewal tick (`renewal-scheduler.ts`), the
// validity payload (via the status read), row `3-19a`'s card and row `3-17a`'s grace all read THIS module.
//
// ── The rule (`2026-12-12-585` items 1–3, author-commit; Panel-confirmed by `2026-12-13-588` Q1 A) ──────────────────────────────────
//   L  lock-in start      `occurred_at` of the member's FIRST `member.lock_in_entered` (lowest `event_version`; `-587` DL2 (A) — a
//                         later one never moves the year). Only `occurred_at` is read — a malformed payload does not matter.
//   V  identity verified  `member_kyc_profiles.identity_verified_at` (migration 0237; `-587` DL1 (C')): the moment the profile FIRST
//                         became verified under `isKycIdentityVerified`. ⛔ `updated_at` / `created_at`, ⛔ events.
//   A  anchor             max(L, V); either missing ⇒ NO YEAR YET (null).
//   G_k anniversary       A + k calendar years in UTC; a 29 Feb anchor falls on 28 Feb in a common year (the rule of
//                         `validity-service/src/calendar.ts` `addCalendarYears` — the domain cannot import it; a lockstep test pins
//                         the two). G_0 = A. Membership year k = [G_{k-1}, G_k).
//   P  paid through       the FOLD of the member's payments (ordered by `paid_at`, then `receipt_id`) over the grid: P := null; per
//                         payment at p in year k (k = 1 when p < A): P null or P ≤ G_{k-1} ⇒ P := G_k (it pays the year it falls
//                         in — late, in grace, or after a lapse); else P := G_{j+1} where P = G_j (it pays the next unpaid year).
//                         No anchor ⇒ P = null even if the member paid. EVERY receipt counts, with or without a state event (the
//                         joining confirm stores a receipt and appends nothing from `lock-in` onward).
//   everPaid              ≥ 1 receipt (`-587` DL5) — independent of the anchor.
//
// What a payment buys is the Panel's: `2026-12-13-588` Q2 A (each payment buys the next year not yet paid — prepayments add up) and
// Q3 A (a payment after a lapse buys the rest of the year it falls in). `FOLD_RULE` below is that ruling, in one place: a different
// ruling is a change to `foldPaidThrough` and its unit table only.
//
// Paying NEVER moves an anniversary — G_k depends on A alone. Pure functions + ONE DB reader; domain reads `events_log` via Drizzle
// directly (it cannot import `@twt/events` — the turbo cycle; `read.ts` header).

import { and, asc, eq, lte } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import { memberKycProfiles } from '../schema/member_kyc_profiles.js';
import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';

/** The Panel ruling the fold implements — named so a test (and a reader) can cite it. */
export const FOLD_RULE = '2026-12-13-588 Q2 A + Q3 A' as const;

/** One `member.lock_in_entered` row — only its instant and stream order are read. */
export interface LockInEnteredRow {
  readonly occurredAt: Date;
  readonly eventVersion: number;
}

/** One payment (a `vyawastha_shulk_receipts` row) — only its instant and id are read (⛔ its own `valid_through`). */
export interface MembershipPayment {
  readonly paidAt: Date;
  readonly receiptId: string;
}

export interface MembershipAnchor {
  /** L — the first lock-in start, or null when the member never entered lock-in. */
  readonly lockInStart: Date | null;
  /** V — the identity-verified moment, or null when not verified. */
  readonly identityVerifiedAt: Date | null;
  /** A = max(L, V); null when either is missing (no year yet). */
  readonly anchor: Date | null;
}

export interface MembershipYear extends MembershipAnchor {
  /** P — the end of the last membership year the member's payments cover; null when no anchor or no payment. */
  readonly paidThrough: Date | null;
  /** At least one payment (as of the read). */
  readonly everPaid: boolean;
}

/**
 * Add `k` calendar years to `anchor` in UTC, leap-safe: a 29 Feb anchor lands on 28 Feb in a common year (clamped back into
 * February). ⛔ `setFullYear` / `setDate` (local time). Non-mutating. MUST equal `validity-service`'s `addCalendarYears`.
 */
export function addMembershipYears(anchor: Date, k: number): Date {
  const result = new Date(anchor.getTime());
  const month = result.getUTCMonth();
  result.setUTCFullYear(result.getUTCFullYear() + k, month, result.getUTCDate());
  if (result.getUTCMonth() !== month) result.setUTCDate(0);
  return result;
}

/** Add `days` calendar days in UTC (⛔ local `setDate`; ⛔ fixed-ms). Non-mutating. */
export function addUtcDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/** The membership year k (≥ 1) containing `at`: G_{k-1} ≤ at < G_k; an instant before the anchor belongs to year 1. */
export function anniversaryContaining(anchor: Date, at: Date): number {
  if (at.getTime() < anchor.getTime()) return 1;
  let m = Math.max(0, at.getUTCFullYear() - anchor.getUTCFullYear());
  while (m > 0 && addMembershipYears(anchor, m).getTime() > at.getTime()) m -= 1;
  while (addMembershipYears(anchor, m + 1).getTime() <= at.getTime()) m += 1;
  return m + 1;
}

/** L, V and A from the member's lock-in rows and their profile's identity-verified moment (pure). */
export function deriveMembershipAnchor(input: {
  readonly lockInRows: readonly LockInEnteredRow[];
  readonly identityVerifiedAt: Date | null;
}): MembershipAnchor {
  let first: LockInEnteredRow | null = null;
  for (const row of input.lockInRows) {
    if (first === null || row.eventVersion < first.eventVersion) first = row;
  }
  const lockInStart = first?.occurredAt ?? null;
  const identityVerifiedAt = input.identityVerifiedAt;
  const anchor =
    lockInStart === null || identityVerifiedAt === null
      ? null
      : new Date(Math.max(lockInStart.getTime(), identityVerifiedAt.getTime()));
  return { lockInStart, identityVerifiedAt, anchor };
}

/** Deterministic payment order: `paid_at`, then `receipt_id` (the tie-break makes the ORDER total — the fold reads `paid_at` alone, so it cannot move P). */
function comparePayments(a: MembershipPayment, b: MembershipPayment): number {
  const d = a.paidAt.getTime() - b.paidAt.getTime();
  if (d !== 0) return d;
  return a.receiptId < b.receiptId ? -1 : a.receiptId > b.receiptId ? 1 : 0;
}

/** P — the fold of `payments` over the anchor's grid (`FOLD_RULE`). Null when there is no anchor or no payment. Pure. */
export function foldPaidThrough(anchor: Date | null, payments: readonly MembershipPayment[]): Date | null {
  if (anchor === null) return null;
  let paidYears: number | null = null; // j, where P = G_j
  for (const payment of [...payments].sort(comparePayments)) {
    const k = anniversaryContaining(anchor, payment.paidAt);
    // Q3 A: a payment in a year not yet paid (late, in grace, after a lapse) pays THAT year.
    // Q2 A: a payment in a year already paid pays the next unpaid year — prepayments add up.
    paidYears = paidYears === null || paidYears <= k - 1 ? k : paidYears + 1;
  }
  return paidYears === null ? null : addMembershipYears(anchor, paidYears);
}

/** The whole membership year from its raw inputs (pure) — what the reader and the renewal tick both call. */
export function deriveMembershipYear(input: {
  readonly lockInRows: readonly LockInEnteredRow[];
  readonly identityVerifiedAt: Date | null;
  readonly payments: readonly MembershipPayment[];
}): MembershipYear {
  const anchor = deriveMembershipAnchor(input);
  return {
    ...anchor,
    paidThrough: foldPaidThrough(anchor.anchor, input.payments),
    everPaid: input.payments.length > 0,
  };
}

/**
 * Read a member's membership year as of `at` (AC1): only `lock_in_entered` rows with `occurred_at ≤ at`, `identity_verified_at ≤ at`
 * (else V = null) and receipts with `paid_at ≤ at`. `at = null` is UNBOUNDED — the renewal tick's form (AC7: a payment or a staff
 * confirmation committed after the tick started must be seen). Tenant-scoped (RLS + explicit `pariwarId` on the tenant tables;
 * `stream_id` is globally unique). Deterministic: V is write-once, receipts and events are append-only.
 */
export async function getMembershipYear(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  at: Date | null,
): Promise<MembershipYear> {
  const lockInRows = await db
    .select({ occurredAt: eventsLog.occurredAt, eventVersion: eventsLog.eventVersion })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.streamId, memberId),
        eq(eventsLog.eventType, 'member.lock_in_entered'),
        at === null ? undefined : lte(eventsLog.occurredAt, at),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion));
  const profiles = await db
    .select({ identityVerifiedAt: memberKycProfiles.identityVerifiedAt })
    .from(memberKycProfiles)
    .where(and(eq(memberKycProfiles.pariwarId, pariwarId), eq(memberKycProfiles.memberId, memberId)))
    .limit(1);
  const verifiedAt = profiles[0]?.identityVerifiedAt ?? null;
  const identityVerifiedAt =
    verifiedAt !== null && (at === null || verifiedAt.getTime() <= at.getTime()) ? verifiedAt : null;
  const payments = await db
    .select({ paidAt: vyawasthaShulkReceipts.paidAt, receiptId: vyawasthaShulkReceipts.receiptId })
    .from(vyawasthaShulkReceipts)
    .where(
      and(
        eq(vyawasthaShulkReceipts.pariwarId, pariwarId),
        eq(vyawasthaShulkReceipts.memberId, memberId),
        at === null ? undefined : lte(vyawasthaShulkReceipts.paidAt, at),
      ),
    )
    .orderBy(asc(vyawasthaShulkReceipts.paidAt), asc(vyawasthaShulkReceipts.receiptId));
  return deriveMembershipYear({ lockInRows, identityVerifiedAt, payments });
}
