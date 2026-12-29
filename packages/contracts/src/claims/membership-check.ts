// Story 6.39 — the staff MEMBERSHIP CHECK before any drive (Task 3.1; DL2, DL4, DL5, DL8, DL10).
//
// `2026-10-31-424` Q1 (a) C: an identity nobody has checked is checked first, by staff, before any drive opens.
// `2026-10-31-430` Q1 B: staff compare the certificate's date of death with the date the joining fee was paid, and
// ⛔ drive opens if the fee was paid after the death.
//
// ⭐ The request carries ⛔ DATE: the server reads both dates and computes the comparison (N3) — a client cannot
// supply or override either. It carries only the certificate review the staff member saw (the currency token) and
// their identity judgment.
// ⚠ The request is deliberately LOOSE on the outcome ⇔ reason ⇔ note coherence: the domain writer owns those
// refusals (`membership_check.invalid_outcome`), so each is audited rather than an anonymous 400 here.
// ⚠ MIRRORED, ⛔ imported: the domain owns every tuple below (`@twt/domain` — the schema's outcome / reason tuples,
// `claim/errors.ts` `MEMBERSHIP_CHECK_WAIT_REASONS`, `claim/membership-check-approval.ts` `MEMBERSHIP_CHECK_KYC_ROUTES`);
// contracts ⛔ never imports `@twt/domain` (the browser-bundle rule; a turbo cycle).
// `packages/contracts/tests/claims-membership-check.test.ts` pins each pair equal. ALL objects `.strict()`.

import { z } from 'zod';

import { FeeBankDateReasonCode } from './fee-bank-date.js';

/** The fee half's result: the joining fee's Indian calendar date against the certificate's date of death. */
export const MEMBERSHIP_CHECK_FEE_OUTCOMES = ['before_death', 'same_day', 'after_death'] as const;
export const MembershipCheckFeeOutcome = z.enum(MEMBERSHIP_CHECK_FEE_OUTCOMES);
export type MembershipCheckFeeOutcome = z.output<typeof MembershipCheckFeeOutcome>;

/**
 * Story 6.39a (DL6) — WHICH fee date the check compared: the recorded date, or the finance officer's bank date (only when
 * strictly earlier). ⭐ Story 3.17 — `submitted`: the member joined without a payment, judged by the day of Submit.
 */
export const MEMBERSHIP_CHECK_FEE_DATE_SOURCES = ['recorded', 'bank', 'submitted'] as const;
export const MembershipCheckFeeDateSource = z.enum(MEMBERSHIP_CHECK_FEE_DATE_SOURCES);
export type MembershipCheckFeeDateSource = z.output<typeof MembershipCheckFeeDateSource>;

/**
 * ⭐ Story 6.39b (DL1) — the joining-wait half's result: did the death fall within the member's joining wait
 * (`within_wait` — ⛔ drive opens) or after it (`wait_completed`)? Computed by the server; ⛔ a request field.
 */
export const MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES = ['wait_completed', 'within_wait'] as const;
export const MembershipCheckJoiningWaitOutcome = z.enum(MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES);
export type MembershipCheckJoiningWaitOutcome = z.output<typeof MembershipCheckJoiningWaitOutcome>;

/**
 * ⭐ Story 6.39c (DL2) — the lapse half's result: had the membership lapsed on the day of death, and did the death come within 90 days of the lapse
 * (day 90 included)? Computed by the server; ⛔ a request field.
 */
export const MEMBERSHIP_CHECK_LAPSE_OUTCOMES = ['not_lapsed', 'lapsed_within_90_days', 'lapsed_over_90_days'] as const;
export const MembershipCheckLapseOutcome = z.enum(MEMBERSHIP_CHECK_LAPSE_OUTCOMES);
export type MembershipCheckLapseOutcome = z.output<typeof MembershipCheckLapseOutcome>;

/**
 * ⭐ Story 6.39d (DL5) — what the lapse half rests on: the app's own records, or the date the Trust's bank shows a yearly fee arrived (it lifted the lapse, or
 * moved its day). Computed by the server; ⛔ a request field.
 */
export const MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES = ['recorded', 'bank'] as const;
export const MembershipCheckLapseDateSource = z.enum(MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES);
export type MembershipCheckLapseDateSource = z.output<typeof MembershipCheckLapseDateSource>;

/** The identity half's result — `not_required` iff the identity was already checked. */
export const MEMBERSHIP_CHECK_IDENTITY_OUTCOMES = ['not_required', 'confirmed', 'not_confirmed'] as const;
export const MembershipCheckIdentityOutcome = z.enum(MEMBERSHIP_CHECK_IDENTITY_OUTCOMES);
export type MembershipCheckIdentityOutcome = z.output<typeof MembershipCheckIdentityOutcome>;

/** Why the identity could not be confirmed — `not_confirmed` only. */
export const MEMBERSHIP_CHECK_IDENTITY_REASONS = [
  'name_differs',
  'age_or_birth_date_differs',
  'document_unreadable',
  'other',
] as const;
export const MembershipCheckIdentityReason = z.enum(MEMBERSHIP_CHECK_IDENTITY_REASONS);
export type MembershipCheckIdentityReason = z.output<typeof MembershipCheckIdentityReason>;

/**
 * Why an approval WAITS on the membership check, in precedence order — `details.reason` of every
 * `<prefix>.membership_check_required` 409 (`verifier_decision.` / `cycle_freeze.` / `r9_voting.` / `closure.`).
 */
export const MEMBERSHIP_CHECK_WAIT_REASONS = [
  'not_checked',
  'stale',
  // Story 6.39a (DL7) — the finance officer recorded the bank's date since the check: check again.
  'bank_date_recorded',
  'fee_after_death',
  // ⭐ Story 6.39b (DL6) — a check recorded before the joining wait was checked; a death within the joining wait.
  'wait_not_checked',
  'within_joining_wait',
  // ⭐ Story 6.39c (DL4) — a check recorded before lapses were checked; a membership that had lapsed before the death.
  'lapse_not_checked',
  'lapsed_before_death',
  'identity_not_confirmed',
] as const;
export const MembershipCheckWaitReason = z.enum(MEMBERSHIP_CHECK_WAIT_REASONS);
export type MembershipCheckWaitReason = z.output<typeof MembershipCheckWaitReason>;

/** Is `value` one of the wait reasons? (The admin's guard before it picks a reason's line.) */
export function isMembershipCheckWaitReason(value: unknown): value is MembershipCheckWaitReason {
  return typeof value === 'string' && (MEMBERSHIP_CHECK_WAIT_REASONS as readonly string[]).includes(value);
}

/** The suffix every approval route's 409 ends with (each route PREFIXES its own — ⛔ a bare `claim.` code exists). */
export const MEMBERSHIP_CHECK_REQUIRED_CODE_SUFFIX = '.membership_check_required';
/** The suffix of the deny-reason guard's 409 (`verifier_decision.` / `cycle_freeze.`). */
export const FEE_PAID_AFTER_DEATH_NOT_SHOWN_CODE_SUFFIX = '.fee_paid_after_death_not_shown';
/** ⭐ Story 6.39b (DL8) — the twin guard's 409 suffix, for the reason `died_within_joining_wait`. */
export const DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_CODE_SUFFIX = '.died_within_joining_wait_not_shown';
/** ⭐ Story 6.39c (DL6) — the third guard's 409 suffix, for the reason `lapsed_before_death`. */
export const LAPSED_BEFORE_DEATH_NOT_SHOWN_CODE_SUFFIX = '.lapsed_before_death_not_shown';

/** How the deceased's identity record stands — plaintext, ⛔ a name. */
export const MEMBERSHIP_CHECK_KYC_ROUTES = [
  'digilocker',
  'trustee_verified',
  'typed_in_unchecked',
  'unverified',
  'no_record',
  // Story 3.16 (`-532` DL2 (c)) — typed in AND photos sent, not yet checked. A staff label; the check is still required.
  'documents_unchecked',
] as const;
export const MembershipCheckKycRoute = z.enum(MEMBERSHIP_CHECK_KYC_ROUTES);
export type MembershipCheckKycRoute = z.output<typeof MembershipCheckKycRoute>;

/** A `YYYY-MM-DD` calendar date. */
const DateShape = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');

/** The claim's live bank-date record, as staff see it. ⛔ The note. */
export const ConsideredBankDateRecord = z
  .object({
    record_id: z.string().uuid(),
    bank_credit_date: DateShape,
    reason_code: FeeBankDateReasonCode,
    recorded_by_display: z.string(),
    recorded_at: z.string().datetime(),
  })
  .strict();
export type ConsideredBankDateRecord = z.output<typeof ConsideredBankDateRecord>;

/** `POST …/admin/claims/:claimCaseId/membership-check`. ⛔ No date field — the server computes the comparison. */
export const MembershipCheckRequest = z
  .object({
    /** The ACCEPTED certificate review the staff member saw (the preview's `expected_live_review_id`). */
    expected_live_review_id: z.string().uuid(),
    /**
     * The LIVE check the staff member saw (the preview's `live_check.check_id`; `null` = they saw none). REQUIRED, so a
     * client must say what it saw: a re-check never supersedes a check its writer never saw (409
     * `membership_check.check_changed` — code review 2026-11-21).
     */
    expected_live_check_id: z.string().uuid().nullable(),
    /**
     * ⭐ Story 6.39a (DL6, TR7) — the bank-date record the staff member saw (the preview's `fee_bank_date.record_id`, or — ⭐ Story 6.39d — its
     * `renewal_bank_date.record_id`; `null` = none). REQUIRED: a check is never recorded against a bank date its writer never saw (409
     * `membership_check.bank_date_changed`).
     */
    expected_fee_bank_date_id: z.string().uuid().nullable(),
    identity_outcome: MembershipCheckIdentityOutcome,
    /** `not_confirmed` only — the writer refuses it elsewhere, and refuses `not_confirmed` without it. */
    identity_reason: MembershipCheckIdentityReason.optional(),
    /** Required for `not_confirmed`, optional otherwise. Tier-1 at rest. */
    note: z.string().trim().max(2000).optional(),
  })
  .strict();
export type MembershipCheckRequest = z.output<typeof MembershipCheckRequest>;

export const MembershipCheckWriteResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    check_id: z.string().uuid(),
    death_certificate_review_id: z.string().uuid(),
    fee_outcome: MembershipCheckFeeOutcome,
    /** ⭐ Story 6.39b (DL7) — the joining-wait half the server computed and recorded. */
    joining_wait_outcome: MembershipCheckJoiningWaitOutcome,
    /** ⭐ Story 6.39c — the lapse half the server computed and recorded. */
    lapse_outcome: MembershipCheckLapseOutcome.nullable(),
    identity_required: z.boolean(),
    identity_outcome: MembershipCheckIdentityOutcome,
    identity_reason: MembershipCheckIdentityReason.nullable(),
    superseded_check_id: z.string().uuid().nullable(),
    event_version: z.number().int().positive(),
  })
  .strict();
export type MembershipCheckWriteResponse = z.output<typeof MembershipCheckWriteResponse>;

/** The claim's LIVE check, as the preview shows it. ⛔ The note is never returned. */
export const MembershipCheckLiveCheck = z
  .object({
    check_id: z.string().uuid(),
    fee_outcome: MembershipCheckFeeOutcome,
    /** ⭐ Story 6.39b (DL7) — `null` for a check recorded before the joining wait was checked (the gate: `wait_not_checked`). */
    joining_wait_outcome: MembershipCheckJoiningWaitOutcome.nullable(),
    /** ⭐ Story 6.39c — `null` for a check recorded before lapses were checked (the gate: `lapse_not_checked`). */
    lapse_outcome: MembershipCheckLapseOutcome.nullable(),
    identity_required: z.boolean(),
    identity_outcome: MembershipCheckIdentityOutcome,
    identity_reason: MembershipCheckIdentityReason.nullable(),
    has_note: z.boolean(),
    decided_by_display: z.string(),
    decided_at: z.string().datetime(),
  })
  .strict();
export type MembershipCheckLiveCheck = z.output<typeof MembershipCheckLiveCheck>;

/**
 * `GET …/admin/claims/:claimCaseId/membership-check` — what the staff member sees before recording the check.
 * The two dates are shown so they can SEE the comparison the system made (`-430`: *"staff compare"*); the
 * deceased's name and date of birth are NOT here — the verifier console's packet already carries them (DL8: ⛔ a
 * second place that opens them).
 */
export const MembershipCheckPreviewResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    /** The claim is in the window in which a check may be recorded. */
    window_open: z.boolean(),
    /**
     * The claim's CURRENT accepted certificate review — `null` while there is none (missing, awaiting review or
     * rejected): the control is disabled and says a certificate must be accepted first.
     */
    expected_live_review_id: z.string().uuid().nullable(),
    /** The date of death on the accepted certificate, as the District Admin entered it. `null` with no accepted review. */
    date_of_death: DateShape.nullable(),
    /**
     * The joining fee's RECORDED date, Indian calendar. `null` when the check does not judge by a receipt: the joining receipt
     * cannot be identified, or (Story 3.17) the member joined by Submit (`fee_date_source: 'submitted'` — a payment they made
     * is ignored; `submitted_on` is the date judged). ⚠ Story 6.39a keeps its meaning (⛔ renamed — contract churn): the bank's
     * date, when used, is `fee_bank_date.bank_credit_date`.
     */
    fee_paid_on: DateShape.nullable(),
    /** Story 6.39a (DL6) — which date `fee_outcome` was computed from: `bank` only when the bank's date is strictly earlier. */
    fee_date_source: MembershipCheckFeeDateSource,
    /**
     * Story 6.39a (DL6) — the claim's live bank-date record naming the joining payment (the one the check CONSIDERS), or
     * `null`. Its `record_id` is the POST's `expected_fee_bank_date_id`. ⛔ The note.
     */
    fee_bank_date: ConsideredBankDateRecord.nullable(),
    /**
     * Story 3.17 (DL8) — the IST day the member pressed Submit, when they joined WITHOUT a payment (`fee_date_source:
     * 'submitted'`); `null` otherwise. ⛔ A second "judged by" field — `fee_date_source` says which.
     */
    submitted_on: DateShape.nullable(),
    /**
     * Was the joining RECEIPT what the check judged by? ⚠ NOT "does the member hold a receipt" (code review 2026-11-28, R34):
     * a member who confirmed a payment while the fee was optional joined by Submit (`fee_date_source: 'submitted'`) and HAS a
     * receipt, which the check ignores — it judges by the IST day of Submit (`submitted_on`). So:
     *   · `true` — the member joined by the paid event; the check judges by that receipt's date (recorded or bank);
     *   · `false` with `fee_date_source: 'submitted'` — joined by Submit; the check CAN be recorded;
     *   · `false` with any other `fee_date_source` — the member's joining act cannot be identified (no joining record; both
     *     kinds recorded; or a paid joining event whose receipt cannot be matched): the check cannot be recorded (tell the Super Admin).
     * A consumer that wants to know whether the member PAID must not read this field; it answers which date the check judges by.
     */
    fee_receipt_found: z.boolean(),
    /** The computed comparison — `null` unless both dates are known. */
    fee_outcome: MembershipCheckFeeOutcome.nullable(),
    /**
     * Does `fee_outcome` stop the drive? Judged SERVER-SIDE from the gate's own `MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES`
     * (`after_death` and, since `-473` Q1 B, `same_day`) — N1: ⛔ a second definition in the console. `false` when
     * `fee_outcome` is `null`.
     */
    fee_blocks_approval: z.boolean(),
    /**
     * ⭐ Story 6.39b (DL7) — the JOINING WAIT. `null` while the joining act cannot be identified (⛔ length is read then).
     * `false` — the act is known but the member's wait cannot be read (⛔ readable `member.lock_in_entered` after it): the
     * check cannot be recorded (the POST answers 409 `membership_check.joining_wait_unreadable`) — tell the Super Admin.
     */
    joining_wait_found: z.boolean().nullable(),
    /** The member's own wait, in days — fixed when they joined (`-535` item 5). */
    joining_wait_days: z.number().int().positive().nullable(),
    /** The wait's LAST day, Indian calendar: the joining day (the day the fee half judges by) + the length − 1. Staff-only. */
    joining_wait_last_day: DateShape.nullable(),
    /** The computed comparison — `null` unless the date of death, the joining day and the length are all known. */
    joining_wait_outcome: MembershipCheckJoiningWaitOutcome.nullable(),
    /**
     * Does the WAIT — ⛔ the fee — stop the drive? SERVER-computed: `within_wait` AND ⛔ `fee_blocks_approval` (the gate's
     * order, N5: a death on or before the joining day is the fee's, though it is within the wait too). `null` iff
     * `joining_wait_outcome` is `null`. The console's wait note keys on THIS, ⛔ on the outcome (TR11).
     */
    wait_blocks_approval: z.boolean().nullable(),
    /**
     * ⭐ Story 6.39c (AC2) — the LAPSE. `null` while there is no readable date of death to ask about. `false` — the member's record cannot answer: the
     * check cannot be recorded (the POST answers 409 `membership_check.lapse_unreadable`) — tell the Super Admin.
     */
    lapse_found: z.boolean().nullable(),
    lapse_outcome: MembershipCheckLapseOutcome.nullable(),
    /**
     * The day of the lapse, Indian calendar — set iff the membership had lapsed. Staff-only. ⭐ Story 6.39d: with `lapse_date_source: 'bank'`, the later day
     * the paid time ran out — the days below count from THIS day.
     */
    lapsed_on: DateShape.nullable(),
    /** Whole days from the lapse to the death (≥ 1) — set iff the membership had lapsed. */
    days_from_lapse_to_death: z.number().int().positive().nullable(),
    /**
     * Does the LAPSE — ⛔ the fee, ⛔ the wait — stop the drive? SERVER-computed, the gate's order: lapsed, neither of them already blocks, and no trustee's
     * exception stands for this lapse. `null` iff `lapse_outcome` is `null`.
     */
    lapse_blocks_approval: z.boolean().nullable(),
    /** The day a trustee allowed an exception for THIS lapse — `null` unless one stands and the death was within 90 days. */
    lapse_exception_allowed_on: DateShape.nullable(),
    /** ⭐ Story 6.39d (DL5) — what the lapse half rests on; `null` iff `lapse_outcome` is. */
    lapse_date_source: MembershipCheckLapseDateSource.nullable(),
    /**
     * ⭐ Story 6.39d — the claim's live bank-date record of a YEARLY fee, or `null` (then `fee_bank_date` may hold the joining fee's: one live record per claim).
     * Its `record_id` is the POST's `expected_fee_bank_date_id`.
     */
    renewal_bank_date: ConsideredBankDateRecord.nullable(),
    /**
     * ⭐ Story 6.39d — the day the newest yearly fee was ENTERED after this lapse, Indian calendar, while no recorded bank date has looked at it
     * (`2026-12-29-720`); `null` when none was, once one has, or when the membership had not lapsed.
     */
    renewal_entered_on: DateShape.nullable(),
    /** ⭐ Story 6.39d — the day of the lapse the APP recorded, when the bank's date lifted that lapse or moved its day; `null` otherwise. */
    lapse_recorded_on: DateShape.nullable(),
    /** Must the staff member judge the identity? */
    identity_required: z.boolean(),
    kyc_route: MembershipCheckKycRoute,
    /** The deceased's latest posting district (plaintext) — may be absent. */
    latest_posting_district: z.string().nullable(),
    /**
     * Story 3.20 (`2026-12-24-633` Q3 B) — the deceased's LATEST designation (plaintext, Tier 3); `null` when none, or erased. The
     * member's own writes are refused once a death report stands (`-424` Q2 (b) A), so "latest" is "as at the report" for them.
     */
    latest_designation: z.string().nullable(),
    live_check: MembershipCheckLiveCheck.nullable(),
    /** The approval gate's own answer for this claim right now. */
    gate: z.object({ passed: z.boolean(), reason: MembershipCheckWaitReason.nullable() }).strict(),
  })
  .strict()
  // ⭐ Code review 2026-11-28 (R37) — the cross-field rules the handler's `getPreview` builds by construction (the judged-by
  // source decides which of the date fields exist): a member who joined by Submit has a `submitted_on` and no receipt-side
  // date, no bank-date record and no "receipt found"; a member judged by a receipt (`recorded` / `bank`) has no `submitted_on`.
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (v.fee_date_source === 'submitted') {
      if (v.submitted_on === null) issue('submitted_on', 'a check judged by Submit names the day of Submit');
      if (v.fee_bank_date !== null) issue('fee_bank_date', 'a check judged by Submit considers no bank date');
      if (v.fee_paid_on !== null) issue('fee_paid_on', 'a check judged by Submit has no receipt date');
      if (v.fee_receipt_found) issue('fee_receipt_found', 'a check judged by Submit judges by no receipt');
    } else if (v.submitted_on !== null) {
      issue('submitted_on', 'only a check judged by Submit has a day of Submit');
    }
    // ⭐ Story 6.39b (DL7) — the joining wait's fields, as `getPreview` builds them.
    if (v.joining_wait_found !== true) {
      if (v.joining_wait_days !== null) issue('joining_wait_days', 'a wait that was not found has no length');
      if (v.joining_wait_last_day !== null) issue('joining_wait_last_day', 'a wait that was not found has no last day');
      if (v.joining_wait_outcome !== null) issue('joining_wait_outcome', 'a wait that was not found has no outcome');
    } else if (v.joining_wait_days === null || v.joining_wait_last_day === null) {
      issue('joining_wait_days', 'a wait that was found names its length and its last day');
    }
    if ((v.joining_wait_outcome === null) !== (v.wait_blocks_approval === null)) {
      issue('wait_blocks_approval', 'whether the wait blocks is known exactly when its outcome is');
    }
    if (v.wait_blocks_approval === true && (v.joining_wait_outcome !== 'within_wait' || v.fee_blocks_approval)) {
      issue('wait_blocks_approval', 'the wait blocks only a death within it that the fee does not already block');
    }
    if (v.joining_wait_outcome === 'within_wait' && !v.fee_blocks_approval && v.wait_blocks_approval !== true) {
      issue('wait_blocks_approval', 'a death within the wait that the fee does not block is blocked by the wait');
    }
    // ⭐ Story 6.39c (AC2) — the lapse's fields, as `getPreview` builds them.
    const lapsed = v.lapse_outcome === 'lapsed_within_90_days' || v.lapse_outcome === 'lapsed_over_90_days';
    if ((v.lapse_found === null) !== (v.date_of_death === null)) issue('lapse_found', 'the lapse is asked about exactly when there is a date of death');
    if ((v.lapse_found === true) !== (v.lapse_outcome !== null)) issue('lapse_outcome', 'a lapse half that was read has an outcome, and only then');
    if (lapsed !== (v.lapsed_on !== null)) issue('lapsed_on', 'a lapse names its day, and nothing else does');
    if (lapsed !== (v.days_from_lapse_to_death !== null)) issue('days_from_lapse_to_death', 'a lapse names the days to the death, and nothing else does');
    if (v.days_from_lapse_to_death !== null && lapsed && (v.days_from_lapse_to_death <= 90) !== (v.lapse_outcome === 'lapsed_within_90_days')) {
      issue('days_from_lapse_to_death', 'the days and the 90-day outcome agree');
    }
    if (v.lapse_exception_allowed_on !== null && v.lapse_outcome !== 'lapsed_within_90_days') {
      issue('lapse_exception_allowed_on', 'an exception stands only for a death within 90 days of the lapse');
    }
    const lapseBlocks =
      v.lapse_outcome === null ? null : lapsed && !v.fee_blocks_approval && v.wait_blocks_approval !== true && v.lapse_exception_allowed_on === null;
    if (v.lapse_blocks_approval !== lapseBlocks) {
      issue('lapse_blocks_approval', 'the lapse blocks exactly when it is one, nothing before it blocks, and no exception stands');
    }
    // ⭐ Story 6.39d — the bank's date for a yearly fee, as `getPreview` builds it.
    if ((v.lapse_date_source === null) !== (v.lapse_outcome === null)) issue('lapse_date_source', 'what the lapse half rests on is known exactly when its outcome is');
    if ((v.lapse_recorded_on !== null) !== (v.lapse_date_source === 'bank')) {
      issue('lapse_recorded_on', "the app's own day of the lapse is named exactly when the bank's date changed the answer");
    }
    if (v.lapse_date_source === 'bank' && v.renewal_bank_date === null) issue('renewal_bank_date', "an answer from the bank's date names its record");
    if (v.renewal_bank_date !== null && v.fee_bank_date !== null) issue('renewal_bank_date', 'a claim has one live bank-date record');
    if (v.renewal_entered_on !== null && !lapsed) issue('renewal_entered_on', 'only a lapse has a fee entered after it');
  });
export type MembershipCheckPreviewResponse = z.output<typeof MembershipCheckPreviewResponse>;

/**
 * The verifier console packet's section (DL10) — NON-PII: does the approval wait for the membership check, why,
 * and may THIS viewer record one. Computed with the SAME state function as the approval gate
 * (`membershipCheckApprovalState`), so the console can never offer an Approve that 409s
 * `…membership_check_required`.
 */
export const MembershipCheckGateStatus = z
  .object({
    /** `false` ⇒ the section could ⛔ not be read — Approve is disabled with "could not be checked" words. */
    available: z.boolean(),
    passed: z.boolean(),
    reason: MembershipCheckWaitReason.nullable(),
    /** Judged SERVER-SIDE: the claim is in the window AND the actor holds `claim.check_membership` for the deceased's district. */
    viewer: z.object({ canCheckMembership: z.boolean() }).strict(),
  })
  .strict();
export type MembershipCheckGateStatus = z.output<typeof MembershipCheckGateStatus>;
