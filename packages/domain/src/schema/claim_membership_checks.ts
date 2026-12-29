// `claim_membership_checks` — the staff MEMBERSHIP CHECK recorded on a death claim before any drive opens
// (Story 6.39, Task 1; DL1; AC1; author-commit `2026-11-21-472`).
//
// `2026-10-31-424` Q1 (a) C: a claim for someone who typed in their own identity details, never verified since, is
// filed — *"but the identity is checked first, by staff, from the death documents and the details on record, before
// any drive opens."* `2026-10-31-430` Q1 B: *"Before any drive opens, staff compare the date of death on the
// certificate with the date the fee was paid, and ⛔ drive opens if the fee was paid after the death."*
// ⇒ ONE recorded staff act per claim, by the District Admin, with two halves: the FEE half (every claim — the SYSTEM
// computes it, N3) and the IDENTITY half (only for an identity nobody has checked — the staff member judges it, N2).
//
// ── Shape ────────────────────────────────────────────────────────────────────────────────────────────────────────
//   · At most ONE LIVE check per claim (the partial-unique index `WHERE superseded_at IS NULL`); a re-check
//     supersedes it. Supersession is ONE-WAY (the 0122 trigger, copied).
//   · A check names the ACCEPTED certificate review it was computed against (`death_certificate_review_id`) — the
//     CURRENCY token (N4): it is current only while that review is still the claim's current accepted one.
//   · ⛔ It stores ⛔ date. The death date is Tier-1 and has ONE home (the review); the fee date has ONE home (the
//     receipt `fee_receipt_id` names). The row carries the OUTCOME of comparing them.
//
// ── PII discipline ───────────────────────────────────────────────────────────────────────────────────────────────
//   · note_ciphertext → Tier-1, OPTIONAL — REQUIRED when the identity is `not_confirmed` (the coherence CHECK).
//     Column-level UPDATE grant + UPDATE policy at birth for the DPDPA-RTBF scrub (DL14).
//   · decided_by_display → controlled STAFF data, snapshotted at decision time, ⛔ never email-derived.
//   · ⛔ Never in an event, a log line or an audit context: the note, either date, a name (N7).

import { sql } from 'drizzle-orm';
import { boolean, foreignKey, index, pgTable, smallint, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS } from '../encryption/field-classes.js';
import type {
  ClaimFeeBankDateId,
  ClaimId,
  ClaimMembershipCheckId,
  DeathCertificateReviewId,
  MemberId,
  PariwarId,
  VyawasthaShulkReceiptId,
} from '../ids/index.js';
import { claimDeathCertificateReviews } from './claim_death_certificate_reviews.js';
import { claimFeeBankDates } from './claim_fee_bank_dates.js';
import { claims } from './claims.js';
import { vyawasthaShulkReceipts } from './vyawastha_shulk_receipts.js';

/**
 * The fee half's result (DL2): the joining receipt's Indian calendar date against the accepted certificate's date
 * of death. Computed by the SYSTEM — ⛔ typed and ⛔ overridable by staff (N3). `same_day` STOPS the drive, as
 * `after_death` does (`2026-11-21-473` Q1 B — the gate's `MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES`); it stays its own
 * stored outcome so staff see "Paid on the day of death".
 * ⚠ LOCKSTEP with migration 0212's `claim_membership_checks_fee_outcome_check` and `@twt/contracts`'
 * `MEMBERSHIP_CHECK_FEE_OUTCOMES` (pinned by `claims-membership-check.test.ts`).
 */
export const MEMBERSHIP_CHECK_FEE_OUTCOMES = ['before_death', 'same_day', 'after_death'] as const;
export type MembershipCheckFeeOutcome = (typeof MEMBERSHIP_CHECK_FEE_OUTCOMES)[number];

/**
 * ⭐ Story 6.39a (DL1 / DL6) — WHICH fee date the check compared with the date of death:
 *   · `recorded` — the joining payment's recorded date (`istDateOf(paid_at)`) — every check before 6.39a, by the column
 *     DEFAULT;
 *   · `bank`     — the claim's live bank-date record's `bank_credit_date`, used only when it is STRICTLY EARLIER than the
 *     recorded date (a later bank date never counts against a family — TL4).
 *   · `submitted` — ⭐ Story 3.17 (0220, DL8 / DL9): the member JOINED WITHOUT A PAYMENT (`member.joining_submitted` — while
 *     the fee was optional, paid or not): the IST day of that event is compared (`-515` Q2 A, `-522` F4 A), the check names
 *     ⛔ receipt (`fee_receipt_id` NULL) and names the joining event (`joining_submitted_event_id`). Judged so for good,
 *     whatever the switch says later (`-525` P2 A).
 * ⚠ LOCKSTEP with migration 0220's `claim_membership_checks_fee_date_source_check` and `@twt/contracts`'
 * `MEMBERSHIP_CHECK_FEE_DATE_SOURCES` (pinned by `claims-membership-check.test.ts`).
 */
export const MEMBERSHIP_CHECK_FEE_DATE_SOURCES = ['recorded', 'bank', 'submitted'] as const;
export type MembershipCheckFeeDateSource = (typeof MEMBERSHIP_CHECK_FEE_DATE_SOURCES)[number];

/**
 * ⭐ Story 6.39b (0224, DL1) — the JOINING-WAIT half's result: the accepted date of death against the end of the member's
 * joining wait (`2026-11-28-527` Q1 A / Q2 A). `within_wait` — the death fell on or before the wait's last day (joining day
 * + length − 1): ⛔ drive opens; `wait_completed` — on or after the first covered day (joining day + length). Computed by the
 * SYSTEM (`claim/joining-wait.ts`), ⛔ typed by staff. NULL on a check recorded before 6.39b — the gate answers
 * `wait_not_checked` for it (fail closed, DL6).
 * ⚠ LOCKSTEP with migration 0224's `claim_membership_checks_joining_wait_outcome_check` and `@twt/contracts`'
 * `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES` (pinned by `claims-membership-check.test.ts`).
 */
export const MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES = ['wait_completed', 'within_wait'] as const;
export type MembershipCheckJoiningWaitOutcome = (typeof MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES)[number];

/**
 * ⭐ Story 6.39c (0257, DL2) — the LAPSE half's result: had the membership lapsed on the day of death (`2026-12-25-644` F1 A)? `not_lapsed`; or lapsed,
 * the death within 90 days of the lapse (day 90 included — the Panel's limit 4) or later. Computed by the SYSTEM (`member/lapse-at-death.ts`), ⛔
 * typed by staff. Keeping limit 4 on the check means a corrected certificate date judges it again by itself. NULL on a check recorded before
 * 6.39c — the gate answers `lapse_not_checked` for it (fail closed, DL4).
 * ⚠ LOCKSTEP with migration 0257's `claim_membership_checks_lapse_outcome_check` and `@twt/contracts`' `MEMBERSHIP_CHECK_LAPSE_OUTCOMES`.
 */
export const MEMBERSHIP_CHECK_LAPSE_OUTCOMES = ['not_lapsed', 'lapsed_within_90_days', 'lapsed_over_90_days'] as const;
export type MembershipCheckLapseOutcome = (typeof MEMBERSHIP_CHECK_LAPSE_OUTCOMES)[number];

/**
 * ⭐ Story 6.39d (0270; `2026-12-29-718` DL5) — what the lapse half RESTS ON: the app's own records (`recorded`), or the date the Trust's bank shows a yearly
 * fee arrived (`bank` — it lifted the lapse, or moved its day). A record that changed nothing leaves `recorded`. NULL on a check from before 6.39d, which
 * needs ⛔ re-check.
 * ⚠ LOCKSTEP with migration 0270's `claim_membership_checks_lapse_date_source_check` and `@twt/contracts`' `MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES`.
 */
export const MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES = ['recorded', 'bank'] as const;
export type MembershipCheckLapseDateSource = (typeof MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES)[number];

/**
 * The identity half's result (DL8). `not_required` iff the deceased's identity was already checked (DL4);
 * otherwise the staff member's judgment. `not_confirmed` makes the claim WAIT — ⛔ it never denies (N5).
 * ⚠ LOCKSTEP with 0212's `…_identity_outcome_check` and the contracts mirror.
 */
export const MEMBERSHIP_CHECK_IDENTITY_OUTCOMES = ['not_required', 'confirmed', 'not_confirmed'] as const;
export type MembershipCheckIdentityOutcome = (typeof MEMBERSHIP_CHECK_IDENTITY_OUTCOMES)[number];

/** Why the identity could not be confirmed (DL8) — set iff `not_confirmed`. ⚠ LOCKSTEP with 0212 and the contract. */
export const MEMBERSHIP_CHECK_IDENTITY_REASONS = [
  'name_differs',
  'age_or_birth_date_differs',
  'document_unreadable',
  'other',
] as const;
export type MembershipCheckIdentityReason = (typeof MEMBERSHIP_CHECK_IDENTITY_REASONS)[number];

/** Why a check stopped being live — a later check replaced it. ⚠ LOCKSTEP with 0212's supersession CHECK. */
export const MEMBERSHIP_CHECK_SUPERSESSION_REASONS = ['re_checked'] as const;
export type MembershipCheckSupersessionReason = (typeof MEMBERSHIP_CHECK_SUPERSESSION_REASONS)[number];

export const claimMembershipChecks = pgTable(
  'claim_membership_checks',
  {
    checkId: uuid('check_id').defaultRandom().primaryKey().$type<ClaimMembershipCheckId>(),

    claimCaseId: uuid('claim_case_id')
      .notNull()
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),

    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),

    // The deceased member (the `claims.deceased_member_id` cache — ⛔ no FK). The RTBF scrub keys on it.
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),

    // The ACCEPTED review the comparison was computed against — the currency token (N4).
    deathCertificateReviewId: uuid('death_certificate_review_id')
      .notNull()
      .$type<DeathCertificateReviewId>()
      .references(() => claimDeathCertificateReviews.reviewId, { onDelete: 'cascade' }),

    // The JOINING receipt (DL3) whose `paid_at` was compared. ⭐ Story 3.17 (0220): NULL iff `fee_date_source = 'submitted'`
    // (a member who joined without a payment — the coherence CHECK).
    feeReceiptId: uuid('fee_receipt_id')
      .$type<VyawasthaShulkReceiptId>()
      .references(() => vyawasthaShulkReceipts.receiptId, { onDelete: 'cascade' }),

    feeOutcome: text('fee_outcome').notNull().$type<MembershipCheckFeeOutcome>(),

    // Story 6.39a (0219, DL6) — which fee date `fee_outcome` was computed from, and the live bank-date record the check
    // CONSIDERED, whichever date won (the gate's second currency token — DL7). `'bank'` ⇒ an id (one-way CHECK).
    feeDateSource: text('fee_date_source').notNull().default('recorded').$type<MembershipCheckFeeDateSource>(),
    // ⚠ The FK is COMPOSITE — `(fee_bank_date_id, claim_case_id)` → the record of the SAME claim (declared below).
    feeBankDateId: uuid('fee_bank_date_id').$type<ClaimFeeBankDateId>(),

    // ⭐ Story 3.17 (0220, DL9) — the `member.joining_submitted` event whose IST day was compared; set iff `fee_date_source =
    // 'submitted'`. ⛔ FK to `events_log` (append-only; the persist re-asserts it under its lock instead).
    joiningSubmittedEventId: uuid('joining_submitted_event_id'),

    // ⭐ Story 6.39b (0224, DL1) — the joining-wait half: the outcome, the wait's length in days (the member's own
    // `lock_in_days_at_join`, fixed when they joined — `-535` item 5) and the `member.lock_in_entered` event it was read
    // from. All three set, or all three NULL (a check recorded before 6.39b — the coherence CHECK). ⛔ FK to `events_log`
    // (the `joining_submitted_event_id` precedent). ⛔ A date: the row stores the outcome.
    joiningWaitOutcome: text('joining_wait_outcome').$type<MembershipCheckJoiningWaitOutcome>(),
    joiningWaitDays: smallint('joining_wait_days'),
    lockInEnteredEventId: uuid('lock_in_entered_event_id'),

    // ⭐ Story 6.39c (0257, DL2) — the lapse half: the outcome, and the `member.grace_expired` event the lapse was read from — set
    // exactly when the outcome is a lapse (the coherence CHECK). ⛔ FK to `events_log`. ⛔ A date.
    lapseOutcome: text('lapse_outcome').$type<MembershipCheckLapseOutcome>(),
    graceExpiredEventId: uuid('grace_expired_event_id'),
    // ⭐ Story 6.39d (0270, DL5) — `bank` ⇒ an outcome and a bank record (the coherence CHECK).
    lapseDateSource: text('lapse_date_source').$type<MembershipCheckLapseDateSource>(),

    // N2 at the time of the check. The GATE re-reads the KYC record each time — this column is the record of
    // what the staff member was asked, ⛔ the gate's source.
    identityRequired: boolean('identity_required').notNull(),
    identityOutcome: text('identity_outcome').notNull().$type<MembershipCheckIdentityOutcome>(),
    // `not_confirmed` only (the coherence CHECK).
    identityReason: text('identity_reason').$type<MembershipCheckIdentityReason>(),

    // Tier-1 — the staff note. Required when `not_confirmed`, optional otherwise.
    noteCiphertext: piiColumn(1, CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS)('note_ciphertext'),

    decidedByActorId: text('decided_by_actor_id').notNull(),
    decidedByDisplay: text('decided_by_display').notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),

    // NULL = the LIVE check for this claim.
    supersededAt: timestamp('superseded_at', { withTimezone: true, mode: 'date' }),
    supersededReason: text('superseded_reason').$type<MembershipCheckSupersessionReason>(),
  },
  (t) => [
    index('claim_membership_checks_pariwar_id_idx').on(t.pariwarId),
    index('claim_membership_checks_claim_case_id_idx').on(t.claimCaseId),
    index('claim_membership_checks_review_id_idx').on(t.deathCertificateReviewId),
    index('claim_membership_checks_fee_receipt_id_idx').on(t.feeReceiptId),
    index('claim_membership_checks_deceased_member_idx').on(t.pariwarId, t.deceasedMemberId),
    index('claim_membership_checks_fee_bank_date_id_idx').on(t.feeBankDateId),
    // Story 6.39a (code review) — a check names only a bank-date record of its OWN claim.
    foreignKey({
      name: 'claim_membership_checks_fee_bank_date_id_fk',
      columns: [t.feeBankDateId, t.claimCaseId],
      foreignColumns: [claimFeeBankDates.recordId, claimFeeBankDates.claimCaseId],
    }).onDelete('cascade'),
    // DL1 — at most ONE live check per claim (the supersession backstop).
    uniqueIndex('claim_membership_checks_one_live_per_claim_uq')
      .on(t.claimCaseId)
      .where(sql`superseded_at IS NULL`),
  ],
);

export type ClaimMembershipCheckRow = typeof claimMembershipChecks.$inferSelect;
export type ClaimMembershipCheckInsert = typeof claimMembershipChecks.$inferInsert;
