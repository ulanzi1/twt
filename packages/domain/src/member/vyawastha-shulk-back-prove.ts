// ⭐ Story 14.6 — the FR-100 Vyawastha Shulk receipt BACK-PROVE (PRD FR-1 / FR-100 §4.15, architecture §1.13 Hook 3). `[PRIMITIVE]`, DARK.
// Decisions: `2026-12-17-601` (author-commit) — DL1–DL9 and the settle margin H = 24 hours.
//
// For a SETTLED past instant `targetAt`, did that instant fall inside a membership year the member's payments had paid for? Answered from
// the append-only records the membership-year fold already reads (`member.lock_in_entered` rows, the profile's write-once
// `identity_verified_at`, the receipts), through THE ONE reader (`readMembershipYearInputs`) and THE ONE fold (`deriveMembershipYear`) —
// ⛔ a second reader, ⛔ a second fold, ⛔ a replay engine (none was needed: Story 3.19's fold is already as-of), ⛔ a receipt's
// `valid_through` (`-587` item 4, extended to this primitive by name in `-601`), ⛔ `members.state`, ⛔ a staff-recorded record
// (`claim_fee_bank_dates`), ⛔ a grace date.
//
// ── What the result says (DL3) — FACTS, ⛔ eligibility ────────────────────────────────────────────────────────────────────────────
//   `inPaidYear` = P(D) exists AND D < P(D). It is ⛔ "paid" and ⛔ "in good standing": a day in the three months' grace is
//   `inPaidYear: false`, which PRD FR-1A would still call active. ⚠ A payment is COUNTED FROM THE INSTANT IT WAS RECORDED (`paid_at`, the member's
//   UTR attestation — `paymentInstantBasis`), so a payment the bank has not yet confirmed, and one stamped exactly at the target, ARE counted by
//   `inPaidYear` (code review 14.6, CR1). Whether that, a grace day, or a payment on the day of an accident is ENOUGH for any benefit is NOT
//   decided here — `14.6-D-1`, the accident-assistance design's.
//
// ── Refusals (DL4) — a question that cannot be answered is REFUSED, ⛔ answered "no" ──────────────────────────────────────────────────
//   `target_invalid`      not a finite `Date`, or an instant before 0001-01-01T00:00:00.000Z — Postgres cannot read it as a `timestamptz`.
//   `target_not_settled`  an instant after 9999-12-31T23:59:59.999Z (the future, and one Postgres cannot read), or
//                         `targetAt > date_trunc('milliseconds', now()) − H`, compared IN SQL on the caller's connection (⛔ the app clock):
//                         every input is stamped at its writing transaction's START and visible only at COMMIT, so "before now()" is not
//                         history. Residual (recorded in `-601`): a writer transaction open longer than H can still change a settled answer.
//   `member_not_found`    `memberExists` (an EXPLICIT `pariwar_id` predicate) fails — another Pariwar's member, or a mistyped id, would
//                         otherwise read as an empty past, indistinguishable from "never paid".
//
// ── Determinism (invariant 3) ─────────────────────────────────────────────────────────────────────────────────────────────────────
//   Same `(member, settled targetAt)` ⇒ byte-identical result and `proofDigest`, for a fixed `BACK_PROVE_RULE_VERSION`. Every instant is an
//   ISO-8601 UTC millisecond string; nothing read-time, tick-dependent or connection-dependent goes in; receipts are ordered by
//   `comparePayments` (paid_at, receipt_id — total). A RATIFIED change to the fold re-answers the past under a NEW rule version.
//
// Takes the CALLER's scoped handle (`withPariwarScope` / `openScopeTx`) and opens ⛔ transaction of its own: `db.transaction()` on that
// handle would commit the caller's transaction and drop its `SET LOCAL app.pariwar_id`.

import { createHash } from 'node:crypto';

import { sql } from 'drizzle-orm';

import { canonicalJsonStringify } from '../canonical-json.js';
import type { Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';

import {
  FOLD_RULE,
  comparePayments,
  deriveMembershipYear,
  readMembershipYearInputs,
  selectFirstLockIn,
  type MembershipYearInputs,
} from './membership-year.js';
import { memberExists } from './read.js';

/** H — the settle margin (DL4′ A, `-601`): a target is answered only at or before `date_trunc('milliseconds', now()) − H`. */
export const BACK_PROVE_SETTLE_MARGIN_HOURS = 24;

/**
 * The digest's contract version. ⭐ BUMP IT whenever `FOLD_RULE`, the fold, the input set, the grain, H or the result's shape changes —
 * a stored digest from an older version is then KNOWN to be from an older rule, ⛔ silently re-answered.
 */
export const BACK_PROVE_RULE_VERSION = 1;

/** The payment instant is `paid_at`: the server instant the member attested the UTR — ⛔ a bank-confirmed time (F9; open for v2). */
export const BACK_PROVE_PAYMENT_INSTANT_BASIS = 'recorded_at_attestation';

/** The instants Postgres can read as a `timestamptz` from `toISOString()` (years 0001–9999). Outside them the SQL would THROW (25P02), not refuse. */
const MIN_TARGET_MS = Date.parse('0001-01-01T00:00:00.000Z');
const MAX_TARGET_MS = Date.parse('9999-12-31T23:59:59.999Z');

/** Why `inPaidYear` is what it is — exactly one per input (DL3's total table; precedence top to bottom). */
export type BackProveReason =
  /** No receipt stamped at or before the target. */
  | 'no_payment_by_target'
  /** Paid, but by the target the member had not both entered lock-in and had their identity confirmed — no membership year yet. */
  | 'payment_without_anchor'
  /** The target falls before the end of the last membership year the payments cover. */
  | 'in_paid_year'
  /** The target is at or after that end. Grace is NOT judged. */
  | 'after_paid_year';

/** Why a question was not answered (DL4). */
export type BackProveRefusalReason = 'member_not_found' | 'target_not_settled' | 'target_invalid';

/** The inputs the answer was derived from, and the rules it was derived under (DL7). Every instant an ISO-8601 UTC ms string. */
export interface BackProof {
  readonly foldRule: typeof FOLD_RULE;
  readonly ruleVersion: number;
  readonly paymentInstantBasis: typeof BACK_PROVE_PAYMENT_INSTANT_BASIS;
  readonly settleMarginHours: number;
  readonly inputs: {
    /** The FIRST `member.lock_in_entered` (lowest `event_version`) at or before the target — L; null when none. */
    readonly lockInEvent: { readonly eventId: string; readonly eventVersion: number; readonly occurredAt: string } | null;
    /** V — the profile's `identity_verified_at` when at or before the target; else null. */
    readonly identityVerifiedAt: string | null;
    /** Every receipt stamped at or before the target, ordered (paidAt, receiptId). ⛔ `valid_through`. */
    readonly receipts: readonly { readonly receiptId: string; readonly paidAt: string }[];
  };
}

/** What the digest covers: every field of a proved answer except `outcome` and the digest itself. */
export interface BackProveBody {
  readonly targetAt: string;
  readonly inPaidYear: boolean;
  readonly reason: BackProveReason;
  /** At least one receipt stamped at or before the target. */
  readonly everPaid: boolean;
  /** A = max(L, V) as of the target; null when either is missing. */
  readonly anchor: string | null;
  /** P — the end of the last membership year the payments up to the target cover; null when no anchor or no payment. */
  readonly paidThrough: string | null;
  /** The receipts counted, as ids, in `comparePayments` order. */
  readonly receiptRefs: readonly string[];
  readonly proof: BackProof;
}

export interface BackProveProved extends BackProveBody {
  readonly outcome: 'proved';
  /** sha256 (hex) of `canonicalJsonStringify(body)` — a consumer stores it, re-derives and compares (`digestBackProof`). */
  readonly proofDigest: string;
}

/** A refused question — carries ⛔ partial proof and ⛔ `inPaidYear`. */
export interface BackProveRefusal {
  readonly outcome: 'refused';
  readonly refusal: BackProveRefusalReason;
}

export type BackProveResult = BackProveProved | BackProveRefusal;

const iso = (d: Date): string => d.toISOString();
const isoOrNull = (d: Date | null): string | null => (d === null ? null : d.toISOString());

/** sha256 (hex) over the ONE canonicalizer's output (DL7). Pure. ⛔ a second canonicalizer. */
export function digestBackProof(body: BackProveBody): string {
  const canonical: BackProveBody = {
    targetAt: body.targetAt,
    inPaidYear: body.inPaidYear,
    reason: body.reason,
    everPaid: body.everPaid,
    anchor: body.anchor,
    paidThrough: body.paidThrough,
    receiptRefs: body.receiptRefs,
    proof: body.proof,
  };
  return createHash('sha256').update(canonicalJsonStringify(canonical)).digest('hex');
}

/**
 * The answer from the reader's inputs (pure). THROWS — a programming error, ⛔ a refusal — on any input stamped after `targetAt` (the bound
 * lives once, in the reader) or on an invalid `targetAt`.
 */
export function deriveBackProof(inputs: MembershipYearInputs, targetAt: Date): BackProveProved {
  const t = targetAt.getTime();
  if (!Number.isFinite(t)) throw new RangeError('deriveBackProof: targetAt is not a finite instant');
  for (const row of inputs.lockInRows) {
    if (row.occurredAt.getTime() > t) throw new RangeError('deriveBackProof: a lock-in row is stamped after targetAt');
  }
  if (inputs.identityVerifiedAt !== null && inputs.identityVerifiedAt.getTime() > t) {
    throw new RangeError('deriveBackProof: identity_verified_at is after targetAt');
  }
  for (const p of inputs.payments) {
    if (p.paidAt.getTime() > t) throw new RangeError('deriveBackProof: a receipt is stamped after targetAt');
  }

  const year = deriveMembershipYear(inputs);
  const payments = [...inputs.payments].sort(comparePayments);
  if (year.anchor !== null && year.everPaid && year.paidThrough === null) {
    throw new Error('deriveBackProof: an anchor and a payment must fold to a paid-through date'); // foldPaidThrough's invariant
  }

  let reason: BackProveReason;
  if (!year.everPaid) reason = 'no_payment_by_target';
  else if (year.anchor === null) reason = 'payment_without_anchor';
  else if (t < year.paidThrough!.getTime()) reason = 'in_paid_year';
  else reason = 'after_paid_year';

  const first = selectFirstLockIn(inputs.lockInRows);
  const body: BackProveBody = {
    targetAt: iso(targetAt),
    inPaidYear: reason === 'in_paid_year',
    reason,
    everPaid: year.everPaid,
    anchor: isoOrNull(year.anchor),
    paidThrough: isoOrNull(year.paidThrough),
    receiptRefs: payments.map((p) => p.receiptId),
    proof: {
      foldRule: FOLD_RULE,
      ruleVersion: BACK_PROVE_RULE_VERSION,
      paymentInstantBasis: BACK_PROVE_PAYMENT_INSTANT_BASIS,
      settleMarginHours: BACK_PROVE_SETTLE_MARGIN_HOURS,
      inputs: {
        lockInEvent:
          first === null ? null : { eventId: first.eventId, eventVersion: first.eventVersion, occurredAt: iso(first.occurredAt) },
        identityVerifiedAt: isoOrNull(inputs.identityVerifiedAt),
        receipts: payments.map((p) => ({ receiptId: p.receiptId, paidAt: iso(p.paidAt) })),
      },
    },
  };
  return { outcome: 'proved', ...body, proofDigest: digestBackProof(body) };
}

/**
 * ⭐ FR-100's back-prove (AC1): was `targetAt` inside a membership year the member's payments had paid for? See the header. `db` MUST be the
 * caller's Pariwar-scoped transaction handle; ⛔ transaction is opened here.
 */
export async function wasVyawasthaShulkPaidOn(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  targetAt: Date,
): Promise<BackProveResult> {
  if (!(targetAt instanceof Date) || !Number.isFinite(targetAt.getTime())) return { outcome: 'refused', refusal: 'target_invalid' };
  // ⭐ BEFORE any SQL: a finite Date outside years 0001–9999 serialises to `+275760-…` / `-000002-…`, which `::timestamptz` rejects — a thrown
  // database error that aborts the caller's transaction, where the contract says REFUSE (code review 14.6, CR1).
  if (targetAt.getTime() > MAX_TARGET_MS) return { outcome: 'refused', refusal: 'target_not_settled' };
  if (targetAt.getTime() < MIN_TARGET_MS) return { outcome: 'refused', refusal: 'target_invalid' };

  const settle = await db.execute<{ unsettled: boolean }>(sql`
    SELECT (${targetAt.toISOString()}::timestamptz
            > date_trunc('milliseconds', now()) - make_interval(hours => ${BACK_PROVE_SETTLE_MARGIN_HOURS}::int)) AS unsettled`);
  if (settle.rows[0]?.unsettled !== false) return { outcome: 'refused', refusal: 'target_not_settled' };

  if (!(await memberExists(db, pariwarId, memberId))) return { outcome: 'refused', refusal: 'member_not_found' };

  return deriveBackProof(await readMembershipYearInputs(db, pariwarId, memberId, targetAt), targetAt);
}
