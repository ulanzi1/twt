// The bank-date READS — the claim's live record, and the finance officer's list (Story 6.39a, Task 2.2; DL4, DL6, DL10; AC3; ⭐ Story 6.39d, Tasks
// 3.1, 3.2, 4.1: a yearly fee entered after the lapse). Transport-free.
//
// ⛔ No ciphertext is opened here (the no-comparison fence, 6.39a's `it` block — TR3): this module reads ids, plaintext
// codes, the bank date (payment metadata) and the joining payment's plaintext recorded instant, amount and reference.
// ⛔ A name, ⛔ the date of death, ⛔ the check's `fee_outcome` is RETURNED (N2 — `same_day` beside a bank date IS the date
// of death); the list FILTERS on `fee_outcome` but never hands it out.
//
// ── The list (DL10) ────────────────────────────────────────────────────────────────────────────────────────────────
// THREE sections, each read and capped ON ITS OWN, so a claim already helped never pushes a held one past the cap:
//   · held     — in the review window, the LIVE check's `fee_outcome` blocks (`MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES`).
//                This includes a claim whose bank date is recorded and whose re-check is still owed (its live check
//                still blocks). ⛔ A claim nobody has CHECKED (DL5's only path: the District Admin records the check first);
//   · held_renewals — ⭐ Story 6.39d (DL6): in the window, the fee half does ⛔ block, the live check's LAPSE does (`lapseHoldsCheckSql`), and at least
//                one payment was entered after that lapse (`paymentsEnteredAfterLapseSql`). The row shows the newest of them;
//   · recorded — in the window, a LIVE bank-date record exists and NEITHER half blocks (listed only so a wrong date can be corrected — DL5 (b)).
// The payment on a `held` row is the one the LIVE CHECK names (`fee_receipt_id` — one join; ⛔ a second definition of "the
// joining receipt", ⛔ a per-row call of the reader); on a `recorded` row the one the RECORD names, so a member who joined by Submit is listed too.
// Longest-held first (the live check's `decided_at`).

import { type SQL, and, asc, eq, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import { istDateOf, type CalendarDateString } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type {
  ClaimFeeBankDateId,
  ClaimId,
  ClaimMembershipCheckId,
  MemberId,
  PariwarId,
  VyawasthaShulkReceiptId,
} from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { type FeeBankDatePaymentKind, type FeeBankDateReasonCode, claimFeeBankDates } from '../schema/claim_fee_bank_dates.js';
import { type MembershipCheckFeeDateSource, claimMembershipChecks } from '../schema/claim_membership_checks.js';
import { claims } from '../schema/claims.js';
import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';
import { MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES, lapseDecisionExistsSql } from './membership-check-approval.js';
import { CLAIM_REVIEW_WINDOW_STATES } from './review-window.js';

export const FEE_BANK_DATE_LIST_DEFAULT_LIMIT = 50;
export const FEE_BANK_DATE_LIST_MAX_LIMIT = 200;

/** A bank-date record (⛔ the note): the claim's LIVE one, or one a check named ({@link getFeeBankDateRecord}). */
export interface LiveFeeBankDate {
  readonly recordId: ClaimFeeBankDateId;
  /** The payment it was matched to: the joining one, or (`renewal`) one entered after the lapse. */
  readonly feeReceiptId: VyawasthaShulkReceiptId;
  /** ⭐ Story 6.39d (DL3) — which fee it is about, and, exactly for a renewal, the `member.grace_expired` event it answers. */
  readonly paymentKind: FeeBankDatePaymentKind;
  readonly graceExpiredEventId: string | null;
  readonly bankCreditDate: CalendarDateString;
  readonly reasonCode: FeeBankDateReasonCode;
  readonly decidedByActorId: string;
  readonly decidedByDisplay: string;
  readonly decidedAt: Date;
}

const FEE_BANK_DATE_RECORD_COLUMNS = {
  recordId: claimFeeBankDates.recordId,
  feeReceiptId: claimFeeBankDates.feeReceiptId,
  paymentKind: claimFeeBankDates.paymentKind,
  graceExpiredEventId: claimFeeBankDates.graceExpiredEventId,
  bankCreditDate: claimFeeBankDates.bankCreditDate,
  reasonCode: claimFeeBankDates.reasonCode,
  decidedByActorId: claimFeeBankDates.decidedByActorId,
  decidedByDisplay: claimFeeBankDates.decidedByDisplay,
  decidedAt: claimFeeBankDates.decidedAt,
} as const;

/** Read the claim's LIVE bank-date record — `null` when none. RLS-scoped, with the explicit `pariwar_id` predicate. */
export async function getLiveFeeBankDate(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<LiveFeeBankDate | null> {
  const rows = await db
    .select(FEE_BANK_DATE_RECORD_COLUMNS)
    .from(claimFeeBankDates)
    .where(
      and(
        eq(claimFeeBankDates.pariwarId, pariwarId),
        eq(claimFeeBankDates.claimCaseId, claimCaseId),
        isNull(claimFeeBankDates.supersededAt),
      ),
    );
  // Invariant (the partial unique index): at most one LIVE record per claim. Never silently pick one of two.
  if (rows.length > 1) {
    throw new Error(`fee-bank-date: expected at most one live record for claim ${claimCaseId}, got ${rows.length}`);
  }
  return rows[0] ?? null;
}

/**
 * ⭐ Story 6.39d — ONE record of the claim by its id, superseded or not: what a membership check NAMES. A page that explains a recorded check reads this, or a
 * later correction would change what the page says that check used.
 */
export async function getFeeBankDateRecord(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, recordId: string): Promise<LiveFeeBankDate | null> {
  const [row] = await db
    .select(FEE_BANK_DATE_RECORD_COLUMNS)
    .from(claimFeeBankDates)
    .where(
      and(
        eq(claimFeeBankDates.pariwarId, pariwarId),
        eq(claimFeeBankDates.claimCaseId, claimCaseId),
        eq(claimFeeBankDates.recordId, recordId as ClaimFeeBankDateId),
      ),
    );
  return row ?? null;
}

/** ⭐ Story 6.39d (DL4) — what a membership check does with the claim's live bank-date record. At most one of the two halves uses it. */
export interface ConsideredBankDate {
  /** The record the check NAMES — whether or not it changes an answer. The gate compares it with the live one (`bank_date_recorded`). */
  readonly token: LiveFeeBankDate | null;
  /** For the fee half (`chooseFeeDate`). */
  readonly joining: LiveFeeBankDate | null;
  /** For the lapse half (`member.readLapseAtDeath`). */
  readonly renewal: LiveFeeBankDate | null;
}

/**
 * ⭐ DL6, and Story 6.39d (DL4) — how the membership check considers the live record:
 *   · a RENEWAL's is always named, also when it changes nothing or the lapse no longer applies: a check that left it out would never match the gate's
 *     token, and the claim would wait for good (F6);
 *   · a JOINING fee's is considered iff it names the member's joining payment (`joiningReceiptId`; `null` — a member who joined by Submit has none). One
 *     naming any other payment (a raw fixture, a defence) is ignored, and the gate then answers `bank_date_recorded` until a new record supersedes it:
 *     fail closed. Pure.
 */
export function considerBankDate(live: LiveFeeBankDate | null, joiningReceiptId: VyawasthaShulkReceiptId | string | null): ConsideredBankDate {
  if (live === null) return { token: null, joining: null, renewal: null };
  if (live.paymentKind === 'renewal') return { token: live, joining: null, renewal: live };
  const joining =
    joiningReceiptId !== null && (live.feeReceiptId as string).toLowerCase() === (joiningReceiptId as string).toLowerCase() ? live : null;
  return { token: joining, joining, renewal: null };
}

// ── A yearly fee entered after the lapse (Story 6.39d, DL6) ──────────────────────────────────────────────────────────────────────────────

/**
 * ⭐ THE ONE DEFINITION of "the payments a finance officer may match for this lapse", as a `FROM … WHERE …` under the alias `pal_r`: this member's payments
 * ENTERED after the `member.grace_expired` event the membership check names. ⛔ The date of death is needed: if the check says lapsed, no payment lies between
 * the lapse and the death (one would have restored the member), so each of these was entered on that day or later (F3). The event is looked up on THIS
 * member's stream. The arguments are SQL expressions; every column is qualified (the correlated-subquery trap).
 */
export function paymentsEnteredAfterLapseSql(key: { readonly pariwarId: SQL; readonly memberId: SQL; readonly graceExpiredEventId: SQL }): SQL {
  return sql`FROM vyawastha_shulk_receipts pal_r
      JOIN events_log pal_e
        ON pal_e.pariwar_id = pal_r.pariwar_id
       AND pal_e.stream_id = pal_r.member_id
       AND pal_e.event_type = 'member.grace_expired'
       AND pal_e.event_id = ${key.graceExpiredEventId}
     WHERE pal_r.pariwar_id = ${key.pariwarId}
       AND pal_r.member_id = ${key.memberId}
       AND pal_r.paid_at > pal_e.occurred_at`;
}

/**
 * ⭐ Story 6.39d (T12; F10; `2026-12-29-720`) — a yearly fee entered after the lapse a claim's LIVE check names has not been looked at: no live yearly-fee
 * record answers THAT lapse and was made after the fee was entered. The finance officer should look before the check is recorded again. For a caller's own
 * claim columns. {@link renewalEntryAwaitingBankDate} is the same rule for one row.
 */
export function renewalAwaitsBankDateSql(claim: { readonly pariwarId: SQL; readonly claimCaseId: SQL }): SQL<boolean> {
  return sql<boolean>`(EXISTS (
      SELECT 1 FROM claim_membership_checks rab_c
       WHERE rab_c.pariwar_id = ${claim.pariwarId}
         AND rab_c.claim_case_id = ${claim.claimCaseId}
         AND rab_c.superseded_at IS NULL
         AND EXISTS (SELECT 1 ${paymentsEnteredAfterLapseSql({
           pariwarId: sql`rab_c.pariwar_id`,
           memberId: sql`rab_c.deceased_member_id`,
           graceExpiredEventId: sql`rab_c.grace_expired_event_id`,
         })}
           AND NOT EXISTS (
             SELECT 1 FROM claim_fee_bank_dates rab_b
              WHERE rab_b.pariwar_id = rab_c.pariwar_id
                AND rab_b.claim_case_id = rab_c.claim_case_id
                AND rab_b.superseded_at IS NULL
                AND rab_b.payment_kind = 'renewal'
                AND rab_b.grace_expired_event_id = rab_c.grace_expired_event_id
                AND rab_b.decided_at >= pal_r.paid_at
           ))
    ))`;
}

/** One payment entered after a lapse. ⛔ `utr` in a log, an event or a response: its last four only. */
export interface PaymentEnteredAfterLapse {
  readonly receiptId: VyawasthaShulkReceiptId;
  readonly paidAt: Date;
  readonly utr: string;
  readonly amountInr: number;
}

/** A family may try several times; more than this many is not a real case, and the read stays bounded. */
const PAYMENTS_AFTER_LAPSE_CAP = 50;

/**
 * ⭐ `2026-12-29-720` — the NEWEST payment entered after THIS lapse, while no recorded bank date has looked at it; `null` once one has, or when there is none.
 * "Looked at": the claim's live yearly-fee record answers the same lapse and was made after that payment was entered. Pure.
 */
export function renewalEntryAwaitingBankDate<T extends Pick<PaymentEnteredAfterLapse, 'paidAt'>>(
  newest: T | undefined,
  live: Pick<LiveFeeBankDate, 'paymentKind' | 'graceExpiredEventId' | 'decidedAt'> | null,
  graceExpiredEventId: string,
): T | null {
  if (newest === undefined) return null;
  const lookedAt =
    live !== null &&
    live.paymentKind === 'renewal' &&
    live.graceExpiredEventId?.toLowerCase() === graceExpiredEventId.toLowerCase() &&
    live.decidedAt.getTime() >= newest.paidAt.getTime();
  return lookedAt ? null : newest;
}

/** ⭐ DL6 — the payments entered after a lapse, newest first ({@link paymentsEnteredAfterLapseSql}). */
export async function readPaymentsEnteredAfterLapse(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  graceExpiredEventId: string,
): Promise<readonly PaymentEnteredAfterLapse[]> {
  const result = await db.execute<{ receipt_id: string; paid_at: Date | string; utr: string; amount_inr: number }>(sql`
    SELECT pal_r.receipt_id, pal_r.paid_at, pal_r.utr, pal_r.amount_inr
      ${paymentsEnteredAfterLapseSql({
        pariwarId: sql`${pariwarId}::uuid`,
        memberId: sql`${memberId}::uuid`,
        graceExpiredEventId: sql`${graceExpiredEventId}::uuid`,
      })}
     ORDER BY pal_r.paid_at DESC, pal_r.receipt_id DESC
     LIMIT ${clampLimit(undefined, { default: PAYMENTS_AFTER_LAPSE_CAP, cap: PAYMENTS_AFTER_LAPSE_CAP })}
  `);
  return (result.rows ?? []).map((r) => ({
    receiptId: r.receipt_id as VyawasthaShulkReceiptId,
    paidAt: new Date(r.paid_at),
    utr: r.utr,
    amountInr: r.amount_inr,
  }));
}

/**
 * ⭐ Story 6.39d — does the LAPSE on a membership check hold the claim? The gate's own rule (`resolveMembershipCheckApprovalState`) for a caller's columns: over
 * 90 days always; within 90 days unless a trustee's allowed exception stands (`lapseDecisionExistsSql`, ⛔ a second definition). Never NULL: a check recorded
 * before 6.39c says nothing about a lapse, so its lapse holds nothing here.
 */
export function lapseHoldsCheckSql(check: {
  readonly pariwarId: SQL;
  readonly deceasedMemberId: SQL;
  readonly lapseOutcome: SQL;
  readonly graceExpiredEventId: SQL;
}): SQL<boolean> {
  return sql<boolean>`COALESCE(${check.lapseOutcome} = 'lapsed_over_90_days'
      OR (${check.lapseOutcome} = 'lapsed_within_90_days' AND NOT ${lapseDecisionExistsSql(check, 'allowed')}), false)`;
}

/** The live check's columns, written out: Drizzle leaves a column unqualified in a one-table select, and the subqueries above must name the OUTER row. */
const CHECK_COLUMNS = {
  pariwarId: sql`"claim_membership_checks"."pariwar_id"`,
  deceasedMemberId: sql`"claim_membership_checks"."deceased_member_id"`,
  lapseOutcome: sql`"claim_membership_checks"."lapse_outcome"`,
  graceExpiredEventId: sql`"claim_membership_checks"."grace_expired_event_id"`,
} as const;

/** The claim's live membership check, as a writer needs it to say WHAT holds the claim. */
export interface CheckHoldingAClaim {
  readonly checkId: ClaimMembershipCheckId;
  readonly feeReceiptId: VyawasthaShulkReceiptId | null;
  readonly graceExpiredEventId: string | null;
  readonly feeBlocks: boolean;
  /** {@link lapseHoldsCheckSql}. ⛔ Says nothing about the fee half: the caller asks `feeBlocks` first (the gate's order). */
  readonly lapseHolds: boolean;
}

/** Read it; `null` — nobody has recorded a membership check. The bank-date writer and the payment-reference route both ask here. */
export async function readCheckHoldingAClaim(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<CheckHoldingAClaim | null> {
  const [row] = await db
    .select({
      checkId: claimMembershipChecks.checkId,
      feeOutcome: claimMembershipChecks.feeOutcome,
      feeReceiptId: claimMembershipChecks.feeReceiptId,
      graceExpiredEventId: claimMembershipChecks.graceExpiredEventId,
      lapseHolds: lapseHoldsCheckSql(CHECK_COLUMNS),
    })
    .from(claimMembershipChecks)
    .where(
      and(
        eq(claimMembershipChecks.pariwarId, pariwarId),
        eq(claimMembershipChecks.claimCaseId, claimCaseId),
        isNull(claimMembershipChecks.supersededAt),
      ),
    );
  if (!row) return null;
  return {
    checkId: row.checkId,
    feeReceiptId: row.feeReceiptId,
    graceExpiredEventId: row.graceExpiredEventId,
    feeBlocks: MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES.includes(row.feeOutcome),
    lapseHolds: row.lapseHolds === true,
  };
}

/**
 * ⭐ DL6 — the fee date the check compares: the EARLIER of the bank date (when considered) and the recorded date. A bank
 * date LATER than the recorded one shows nothing of "arrived before the death" and is ⛔ used (TL4 — a later bank date
 * never counts against a family). `bank` only when STRICTLY earlier. Pure.
 */
export function chooseFeeDate(
  recordedPaidAt: Date,
  considered: Pick<LiveFeeBankDate, 'bankCreditDate'> | null,
): { readonly feeDate: CalendarDateString; readonly source: MembershipCheckFeeDateSource } {
  const recorded = istDateOf(recordedPaidAt);
  if (considered !== null && considered.bankCreditDate < recorded) {
    return { feeDate: considered.bankCreditDate, source: 'bank' };
  }
  return { feeDate: recorded, source: 'recorded' };
}

/** One row of the finance officer's list. ⛔ A name, ⛔ the date of death, ⛔ the check's fee outcome (N2). */
export interface FeeBankDateListRow {
  readonly claimCaseId: ClaimId;
  /** The deceased (the caller resolves the posting district through the ONE geo reader; ⛔ on the wire). */
  readonly deceasedMemberId: MemberId;
  /** ⭐ Story 6.39d — which fee the row is about. */
  readonly paymentKind: FeeBankDatePaymentKind;
  /** The payment's RECORDED date (the day it was entered), Indian calendar. */
  readonly recordedFeeDate: CalendarDateString;
  readonly amountInr: number;
  /** The stored reference's LAST FOUR — the page shows only these, so the typed reference is a real check (DL3). */
  readonly referenceLast4: string;
  /** ⭐ Story 6.39d — the last four of any earlier entry after the lapse, newest first: any of them may be the one on the statement. */
  readonly earlierReferenceLast4: readonly string[];
  readonly feeDateSource: MembershipCheckFeeDateSource;
  readonly liveCheckId: ClaimMembershipCheckId;
  readonly liveCheckDecidedAt: Date;
  readonly liveRecord: {
    readonly recordId: ClaimFeeBankDateId;
    /** The last four of the payment THIS record was matched to — ⛔ not always the row's: a later entry may head the row. */
    readonly referenceLast4: string;
    readonly bankCreditDate: CalendarDateString;
    readonly reasonCode: FeeBankDateReasonCode;
    readonly decidedByDisplay: string;
    readonly decidedAt: Date;
  } | null;
}

export interface FeeBankDateList {
  readonly held: readonly FeeBankDateListRow[];
  /** ⭐ Story 6.39d — held by a lapse, with a yearly fee entered after it. */
  readonly heldRenewals: readonly FeeBankDateListRow[];
  readonly recorded: readonly FeeBankDateListRow[];
  readonly heldTruncated: boolean;
  readonly heldRenewalsTruncated: boolean;
  readonly recordedTruncated: boolean;
}

/** The payment the live record names, beside the payment a section heads its row with. */
const recordReceipt = alias(vyawasthaShulkReceipts, 'fbd_record_receipt');

/** The columns every section reads of the live check and the live record. */
const LIST_COLUMNS = {
  claimCaseId: claims.claimCaseId,
  deceasedMemberId: claims.deceasedMemberId,
  feeDateSource: claimMembershipChecks.feeDateSource,
  graceExpiredEventId: claimMembershipChecks.graceExpiredEventId,
  liveCheckId: claimMembershipChecks.checkId,
  liveCheckDecidedAt: claimMembershipChecks.decidedAt,
  recordId: claimFeeBankDates.recordId,
  recordKind: claimFeeBankDates.paymentKind,
  bankCreditDate: claimFeeBankDates.bankCreditDate,
  reasonCode: claimFeeBankDates.reasonCode,
  recordDisplay: claimFeeBankDates.decidedByDisplay,
  recordDecidedAt: claimFeeBankDates.decidedAt,
  recordUtr: recordReceipt.utr,
} as const;
const PAYMENT_COLUMNS = {
  paidAt: vyawasthaShulkReceipts.paidAt,
  amountInr: vyawasthaShulkReceipts.amountInr,
  utr: vyawasthaShulkReceipts.utr,
} as const;

const BLOCKING_FEE = [...MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES];
const liveCheckJoin = () =>
  and(
    eq(claimMembershipChecks.pariwarId, claims.pariwarId),
    eq(claimMembershipChecks.claimCaseId, claims.claimCaseId),
    isNull(claimMembershipChecks.supersededAt),
  );
const liveRecordJoin = () =>
  and(
    eq(claimFeeBankDates.pariwarId, claims.pariwarId),
    eq(claimFeeBankDates.claimCaseId, claims.claimCaseId),
    isNull(claimFeeBankDates.supersededAt),
  );
const recordReceiptJoin = () => and(eq(recordReceipt.pariwarId, claims.pariwarId), eq(recordReceipt.receiptId, claimFeeBankDates.feeReceiptId));
const inWindow = (pariwarId: PariwarId) =>
  and(eq(claims.pariwarId, pariwarId), inArray(claims.currentState, CLAIM_REVIEW_WINDOW_STATES as readonly string[] as never[]));

// In each section: ONE PAST the limit — `*_truncated` only when a claim was REALLY left out. ⚠ The `clampLimit(...)` call stays
// INLINE in `.limit(...)` — the domain-accessor-invariants gate accepts nothing else.

/** Held on the JOINING fee. */
async function readHeld(db: Db, pariwarId: PariwarId, limit: number) {
  return (
    db
      .select({ ...LIST_COLUMNS, ...PAYMENT_COLUMNS })
      .from(claims)
      .innerJoin(claimMembershipChecks, liveCheckJoin())
      // ⚠ LOAD-BEARING (Story 3.17 DL10) — an INNER join on the check's receipt: a check of a member who joined WITHOUT a
      // payment (`fee_date_source = 'submitted'`, `fee_receipt_id` NULL) drops out of THIS section here —
      // there is no joining payment a bank date could be recorded against. ⛔ Make this a left join without a filter for it.
      .innerJoin(
        vyawasthaShulkReceipts,
        and(
          eq(vyawasthaShulkReceipts.pariwarId, claims.pariwarId),
          eq(vyawasthaShulkReceipts.receiptId, claimMembershipChecks.feeReceiptId),
        ),
      )
      .leftJoin(claimFeeBankDates, liveRecordJoin())
      .leftJoin(recordReceipt, recordReceiptJoin())
      .where(and(inWindow(pariwarId), inArray(claimMembershipChecks.feeOutcome, BLOCKING_FEE)))
      .orderBy(asc(claimMembershipChecks.decidedAt), asc(claimMembershipChecks.checkId))
      .limit(clampLimit(limit + 1, { default: FEE_BANK_DATE_LIST_DEFAULT_LIMIT + 1, cap: FEE_BANK_DATE_LIST_MAX_LIMIT + 1 }))
  );
}

/** ⭐ Story 6.39d — held by a LAPSE, with a payment entered after it. ⛔ The check's receipt is joined (F7: a Submit-joiner has none). */
async function readHeldRenewals(db: Db, pariwarId: PariwarId, limit: number) {
  return db
    .select(LIST_COLUMNS)
    .from(claims)
    .innerJoin(claimMembershipChecks, liveCheckJoin())
    .leftJoin(claimFeeBankDates, liveRecordJoin())
    .leftJoin(recordReceipt, recordReceiptJoin())
    .where(
      and(
        inWindow(pariwarId),
        notInArray(claimMembershipChecks.feeOutcome, BLOCKING_FEE),
        lapseHoldsCheckSql(CHECK_COLUMNS),
        sql`EXISTS (SELECT 1 ${paymentsEnteredAfterLapseSql({
          pariwarId: CHECK_COLUMNS.pariwarId,
          memberId: CHECK_COLUMNS.deceasedMemberId,
          graceExpiredEventId: CHECK_COLUMNS.graceExpiredEventId,
        })})`,
      ),
    )
    .orderBy(asc(claimMembershipChecks.decidedAt), asc(claimMembershipChecks.checkId))
    .limit(clampLimit(limit + 1, { default: FEE_BANK_DATE_LIST_DEFAULT_LIMIT + 1, cap: FEE_BANK_DATE_LIST_MAX_LIMIT + 1 }));
}

/** A live record, and neither the fee nor the lapse blocks: listed so a wrong date can be corrected. */
async function readRecorded(db: Db, pariwarId: PariwarId, limit: number) {
  return (
    db
      .select({ ...LIST_COLUMNS, ...PAYMENT_COLUMNS })
      .from(claims)
      .innerJoin(claimMembershipChecks, liveCheckJoin())
      .innerJoin(claimFeeBankDates, liveRecordJoin())
      // ⭐ Story 6.39d — the RECORD's own payment, ⛔ the check's: a renewal's record names a later one, and a Submit-joiner's check names none.
      .innerJoin(
        vyawasthaShulkReceipts,
        and(eq(vyawasthaShulkReceipts.pariwarId, claims.pariwarId), eq(vyawasthaShulkReceipts.receiptId, claimFeeBankDates.feeReceiptId)),
      )
      .leftJoin(recordReceipt, recordReceiptJoin())
      .where(and(inWindow(pariwarId), notInArray(claimMembershipChecks.feeOutcome, BLOCKING_FEE), sql`NOT ${lapseHoldsCheckSql(CHECK_COLUMNS)}`))
      .orderBy(asc(claimMembershipChecks.decidedAt), asc(claimMembershipChecks.checkId))
      .limit(clampLimit(limit + 1, { default: FEE_BANK_DATE_LIST_DEFAULT_LIMIT + 1, cap: FEE_BANK_DATE_LIST_MAX_LIMIT + 1 }))
  );
}

type ListColumns = Awaited<ReturnType<typeof readHeldRenewals>>[number];

function toRow(
  r: ListColumns,
  paymentKind: FeeBankDatePaymentKind,
  payment: { readonly paidAt: Date; readonly amountInr: number; readonly utr: string },
  earlier: readonly { readonly utr: string }[] = [],
): FeeBankDateListRow {
  return {
    claimCaseId: r.claimCaseId,
    deceasedMemberId: r.deceasedMemberId,
    paymentKind,
    recordedFeeDate: istDateOf(payment.paidAt),
    amountInr: payment.amountInr,
    referenceLast4: payment.utr.slice(-4),
    earlierReferenceLast4: earlier.map((e) => e.utr.slice(-4)),
    feeDateSource: r.feeDateSource,
    liveCheckId: r.liveCheckId,
    liveCheckDecidedAt: r.liveCheckDecidedAt,
    liveRecord:
      r.recordId !== null && r.bankCreditDate !== null && r.reasonCode !== null && r.recordDisplay !== null && r.recordDecidedAt !== null && r.recordUtr !== null
        ? {
            recordId: r.recordId,
            referenceLast4: r.recordUtr.slice(-4),
            bankCreditDate: r.bankCreditDate,
            reasonCode: r.reasonCode,
            decidedByDisplay: r.recordDisplay,
            decidedAt: r.recordDecidedAt,
          }
        : null,
  };
}

/**
 * ⭐ DL10 — the finance officer's list, in its THREE sections, each capped on its own (`limit` per section — default 50,
 * max 200). Reads only; ⛔ nothing decrypted.
 */
export async function listClaimsHeldOnFee(
  db: Db,
  pariwarId: PariwarId,
  opts: { readonly limit?: number; readonly recordedLimit?: number } = {},
): Promise<FeeBankDateList> {
  const heldLimit = clampLimit(opts.limit, { default: FEE_BANK_DATE_LIST_DEFAULT_LIMIT, cap: FEE_BANK_DATE_LIST_MAX_LIMIT });
  const recordedLimit = clampLimit(opts.recordedLimit ?? opts.limit, {
    default: FEE_BANK_DATE_LIST_DEFAULT_LIMIT,
    cap: FEE_BANK_DATE_LIST_MAX_LIMIT,
  });
  const held = await readHeld(db, pariwarId, heldLimit);
  const renewals = await readHeldRenewals(db, pariwarId, heldLimit);
  const recorded = await readRecorded(db, pariwarId, recordedLimit);
  // ⚠ The sections are separate statements: a District Admin's re-check committed BETWEEN them could put one claim in TWO
  // (code review 2026-11-27). A claim is listed ONCE — the earlier section wins (its row's tokens are the older read, and a POST from it is
  // refused `stale` and reloads, never a silent double).
  // Only the DISPLAYED rows count (an overflow row past the cap would otherwise vanish from every section — fix-diff review).
  const seen = new Set<string>();
  const once = <R extends { readonly claimCaseId: ClaimId }>(rows: readonly R[], limit: number): readonly R[] => {
    const shown = rows.filter((r) => !seen.has((r.claimCaseId as string).toLowerCase())).slice(0, limit);
    for (const r of shown) seen.add((r.claimCaseId as string).toLowerCase());
    return shown;
  };
  const heldRows = once(held, heldLimit).map((r) => toRow(r, 'joining', r));
  const renewalRows: FeeBankDateListRow[] = [];
  for (const r of once(renewals, heldLimit)) {
    // The section's own predicate found one; receipts are never deleted, so none here is a defence.
    const [newest, ...earlier] = await readPaymentsEnteredAfterLapse(db, pariwarId, r.deceasedMemberId, r.graceExpiredEventId!);
    if (newest) renewalRows.push(toRow(r, 'renewal', newest, earlier));
  }
  return {
    held: heldRows,
    heldRenewals: renewalRows,
    recorded: once(recorded, recordedLimit).map((r) => toRow(r, r.recordKind, r)),
    heldTruncated: held.length > heldLimit,
    heldRenewalsTruncated: renewals.length > heldLimit,
    recordedTruncated: recorded.length > recordedLimit,
  };
}
