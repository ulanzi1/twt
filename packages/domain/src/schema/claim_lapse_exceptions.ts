// `claim_lapse_exceptions` — a TRUSTEE'S decision on a claim held because the membership had lapsed before the death (Story 6.39c, Task 4.1;
// DL5, DL8–DL12; AC6; migration 0260).
//
// `2026-12-25-642` Q6 B (the five limits) and `-644` F3 A: *"one trustee is enough, to allow it or to refuse it. The trustee writes the reasons; the app
// records who decided, when and why, and the other trustees can see it."*
//
// ── Shape ────────────────────────────────────────────────────────────────────────────────────────────────────────
//   · ONE row per decision, never changed. `allowed` / `refused` end the question for that lapse; `check_again` (the dates look wrong) sends the claim
//     back for a new membership check and decides nothing.
//   · ⭐ DL5 — "a decision exists" is asked by ONE key: Pariwar + deceased member + `grace_expired_event_id` (the lapse), ⛔ the claim. So one decision
//     serves a later claim for the same death, and a corrected date that points at another lapse asks again. `claim/lapse-exception-read.ts` owns it.
//   · `membership_check_id` — the live check the trustee read. That row's outcome says whether the death was within the 90 days THEN.
//
// ── PII discipline ───────────────────────────────────────────────────────────────────────────────────────────────
//   · exception_reasons_ciphertext / exception_proof_ciphertext → Tier-1. `reason_code` is plaintext and PERSONAL (`hospital_stay` is a fact about a
//     named person's health): all three live here only, ⛔ in an event, an audit line or a log (DL11a).
//   · Kept with the claim. Overwritten only by the erasure (AC11): the two texts → the sentinel, the code → `erased`.
//   · decided_by_display → controlled STAFF data, snapshotted at decision time, ⛔ never email-derived.

import { sql } from 'drizzle-orm';
import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import { CLAIM_LAPSE_EXCEPTION_FIELD_CLASS } from '../encryption/field-classes.js';
import type { ClaimId, ClaimLapseExceptionId, ClaimMembershipCheckId, MemberId, PariwarId } from '../ids/index.js';
import { claimMembershipChecks } from './claim_membership_checks.js';
import { claims } from './claims.js';

/** What a trustee may answer (DL8). ⚠ LOCKSTEP with 0260's `…_decision_check` and `@twt/contracts`' `LAPSE_EXCEPTION_DECISIONS`. */
export const LAPSE_EXCEPTION_DECISIONS = ['allowed', 'refused', 'check_again'] as const;
export type LapseExceptionDecision = (typeof LAPSE_EXCEPTION_DECISIONS)[number];

/**
 * Why the member could not pay (the Panel's limit 3; DL12) — set iff `allowed`. The four a trustee may choose.
 * ⚠ LOCKSTEP with 0260's `…_reason_coherence_check` (which also admits `erased`) and the contracts mirror.
 */
export const LAPSE_EXCEPTION_REASON_CODES = ['hospital_stay', 'payment_failed', 'warning_not_sent', 'other_beyond_control'] as const;
export type LapseExceptionReasonCode = (typeof LAPSE_EXCEPTION_REASON_CODES)[number];
/** Written by the erasure only (AC11) — ⛔ choosable: another real reason in its place would be a false record. */
export const LAPSE_EXCEPTION_ERASED_REASON_CODE = 'erased' as const;

/** Did the trustee ask the family (DL10a)? NULL iff `check_again`; `allowed` needs `asked`. ⚠ LOCKSTEP with 0260 and the contracts mirror. */
export const LAPSE_EXCEPTION_FAMILY_CONTACTS = ['asked', 'could_not_reach'] as const;
export type LapseExceptionFamilyContact = (typeof LAPSE_EXCEPTION_FAMILY_CONTACTS)[number];

export const claimLapseExceptions = pgTable(
  'claim_lapse_exceptions',
  {
    // Minted by the page when the form opens (⛔ default): a repeat of the same request answers with the first result.
    exceptionId: uuid('exception_id').primaryKey().$type<ClaimLapseExceptionId>(),

    claimCaseId: uuid('claim_case_id')
      .notNull()
      .$type<ClaimId>()
      .references(() => claims.claimCaseId, { onDelete: 'cascade' }),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    // The deceased member (the `claims.deceased_member_id` cache — ⛔ no FK). Half of DL5's key; the erasure keys on it too.
    deceasedMemberId: uuid('deceased_member_id').notNull().$type<MemberId>(),

    membershipCheckId: uuid('membership_check_id')
      .notNull()
      .$type<ClaimMembershipCheckId>()
      .references(() => claimMembershipChecks.checkId, { onDelete: 'cascade' }),
    // The `member.grace_expired` event — the LAPSE decided about (DL5). ⛔ FK to `events_log` (append-only).
    graceExpiredEventId: uuid('grace_expired_event_id').notNull(),

    decision: text('decision').notNull().$type<LapseExceptionDecision>(),
    // `allowed` only (the coherence CHECK). ⛔ Outside this table (DL11a).
    reasonCode: text('reason_code').$type<LapseExceptionReasonCode | typeof LAPSE_EXCEPTION_ERASED_REASON_CODE>(),
    // Tier-1 — the trustee's written reasons (limit 2), for every decision.
    exceptionReasonsCiphertext: piiColumn(1, CLAIM_LAPSE_EXCEPTION_FIELD_CLASS)('exception_reasons_ciphertext').notNull(),
    // Tier-1 — what proof the trustee saw (limit 3; DL11 — described, ⛔ uploaded). `allowed` only.
    exceptionProofCiphertext: piiColumn(1, CLAIM_LAPSE_EXCEPTION_FIELD_CLASS)('exception_proof_ciphertext'),
    familyContact: text('family_contact').$type<LapseExceptionFamilyContact>(),
    // *"I am not related to this family, and I had no part in this refusal."* — always true (the CHECK).
    notInvolvedConfirmed: boolean('not_involved_confirmed').notNull(),

    decidedByActorId: text('decided_by_actor_id').notNull(),
    decidedByDisplay: text('decided_by_display').notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    index('claim_lapse_exceptions_claim_case_id_idx').on(t.claimCaseId),
    index('claim_lapse_exceptions_membership_check_id_idx').on(t.membershipCheckId),
    index('claim_lapse_exceptions_lapse_idx').on(t.pariwarId, t.deceasedMemberId, t.graceExpiredEventId),
    index('claim_lapse_exceptions_decided_at_idx').on(t.pariwarId, t.decidedAt),
    uniqueIndex('claim_lapse_exceptions_one_decision_per_claim_lapse_uq')
      .on(t.claimCaseId, t.graceExpiredEventId)
      .where(sql`decision IN ('allowed', 'refused')`),
    uniqueIndex('claim_lapse_exceptions_one_check_again_per_check_uq')
      .on(t.membershipCheckId)
      .where(sql`decision = 'check_again'`),
  ],
);

export type ClaimLapseExceptionRow = typeof claimLapseExceptions.$inferSelect;
export type ClaimLapseExceptionInsert = typeof claimLapseExceptions.$inferInsert;
