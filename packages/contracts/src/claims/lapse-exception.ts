// Story 6.39c — ONE trustee decides about a claim held because the membership had lapsed before the death (Tasks 4.6, 4.7; DL8–DL12; AC6, AC10).
//
// `2026-12-25-644` F3 A: *"one trustee is enough, to allow it or to refuse it. The trustee writes the reasons; the app records who decided, when and
// why, and the other trustees can see it."*
//
// ⚠ MIRRORED, ⛔ imported: the domain owns the three vocabularies (`schema/claim_lapse_exceptions.ts`); `claims-lapse-exception.test.ts` pins each pair.
// ⚠ PERSONAL DATA in the CASE read only: the member's and the claimant's names, both dates, the reasons, the proof note and the reason code (a fact about a
// person's health). The LIST carries ⛔ any of them.

import { z } from 'zod';

import { FamilySeen, InspectorVisit } from './appeal-family.js';
import { AppealRefusal } from './appeal-refusal.js';
import { ConsideredBankDateRecord, MembershipCheckLapseOutcome } from './membership-check.js';
import { ReadableErasable, ReadableErasableNote } from './nominee-name-check.js';

/** The fresh step-up a decision needs (the admin's `client.ts` sends the same string). */
export const LAPSE_EXCEPTION_STEP_UP_CONTEXT = 'lapse_exception';
/** The claimant's number is its own act, so it has its own step-up. */
export const LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT = 'lapse_exception_contact';

export const LAPSE_EXCEPTION_DECISIONS = ['allowed', 'refused', 'check_again'] as const;
export const LapseExceptionDecision = z.enum(LAPSE_EXCEPTION_DECISIONS);
export type LapseExceptionDecision = z.output<typeof LapseExceptionDecision>;

/** Why the member could not pay (the Panel's limit 3) — the four a trustee may choose. */
export const LAPSE_EXCEPTION_REASON_CODES = ['hospital_stay', 'payment_failed', 'warning_not_sent', 'other_beyond_control'] as const;
export const LapseExceptionReasonCode = z.enum(LAPSE_EXCEPTION_REASON_CODES);
export type LapseExceptionReasonCode = z.output<typeof LapseExceptionReasonCode>;

export const LAPSE_EXCEPTION_FAMILY_CONTACTS = ['asked', 'could_not_reach'] as const;
export const LapseExceptionFamilyContact = z.enum(LAPSE_EXCEPTION_FAMILY_CONTACTS);
export type LapseExceptionFamilyContact = z.output<typeof LapseExceptionFamilyContact>;

/** The longest reasons / proof note (characters). */
export const LAPSE_EXCEPTION_TEXT_MAX = 2000;

const CalendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');
/** How a trustee's case arose: the family's open appeal, or a lapse found after its one appeal was spent. */
export const LapseCaseWay = z.enum(['appeal', 'after_appeal']);
export type LapseCaseWay = z.output<typeof LapseCaseWay>;

// ── The lists ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** `GET …/admin/claims/lapse-exceptions` — ONE list per request, a page at a time. */
export const LapseExceptionListQuery = z
  .object({
    list: z.enum(['waiting', 'decided']),
    cursor: z.string().max(200).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();
export type LapseExceptionListQuery = z.output<typeof LapseExceptionListQuery>;

export const WaitingLapseCaseItem = z
  .object({
    claim_case_id: z.string().uuid(),
    way: LapseCaseWay,
    lapse_outcome: MembershipCheckLapseOutcome,
    waiting_since: z.string().datetime(),
    /** ⭐ Story 6.43 (DL18, S24) — when the family last sent something; `null` — nothing, or the reader refused the claim (⛔ which). */
    family_sent_at: z.string().datetime().nullable(),
  })
  .strict();
export type WaitingLapseCaseItem = z.output<typeof WaitingLapseCaseItem>;
/** ⛔ The reasons, ⛔ the reason code: opening the case shows them, and is recorded. */
export const DecidedLapseCaseItem = z
  .object({ exception_id: z.string().uuid(), claim_case_id: z.string().uuid(), decision: LapseExceptionDecision, decided_by_display: z.string(), decided_at: z.string().datetime() })
  .strict();
export type DecidedLapseCaseItem = z.output<typeof DecidedLapseCaseItem>;

export const LapseExceptionListResponse = z
  .object({
    /** The list asked for; the other is `null`. */
    waiting: z.array(WaitingLapseCaseItem).nullable(),
    decided: z.array(DecidedLapseCaseItem).nullable(),
    next_cursor: z.string().nullable(),
  })
  .strict();
export type LapseExceptionListResponse = z.output<typeof LapseExceptionListResponse>;

// ── One case ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** Can the trustee be shown a number for the claimant? The number itself is its own act (`…/lapse-exception/number`). */
export const LapseClaimantNumber = z.enum([
  'available',
  /** Nobody recorded a claimant with a number. */
  'no_record',
  /** The family's agreement to be contacted is not in force. */
  'agreement_not_live',
  /** The claimant is a nominee, and the Trust's lawyer has not yet said a nominee may be phoned (roster Row 34). */
  'nominee_not_cleared',
  /** The claimant is a nominee found to have taken part in a fraud, or staff must still say whether they are that person. */
  'nominee_withheld',
]);
export type LapseClaimantNumber = z.output<typeof LapseClaimantNumber>;

export const LapseExceptionDecisionView = z
  .object({
    exception_id: z.string().uuid(),
    decision: LapseExceptionDecision,
    /** `erased` after the member's data was erased; `null` unless an exception was allowed. */
    reason_code: z.enum([...LAPSE_EXCEPTION_REASON_CODES, 'erased']).nullable(),
    reasons: ReadableErasable,
    proof: ReadableErasable.nullable(),
    family_contact: LapseExceptionFamilyContact.nullable(),
    decided_by_display: z.string(),
    decided_at: z.string().datetime(),
  })
  .strict();
export type LapseExceptionDecisionView = z.output<typeof LapseExceptionDecisionView>;

/**
 * ⭐ Story 6.43 (DL22) — the same decision, whole, as somebody who votes on the claim next is shown it on the APPEAL page. Its two texts are staff notes on the claim,
 * so there they can be WITHHELD from a reader whose own ground visit is pending (`2026-10-10-310` CF2).
 */
export const AppealTrusteeAnswer = LapseExceptionDecisionView.extend({ reasons: ReadableErasableNote, proof: ReadableErasableNote.nullable() });
export type AppealTrusteeAnswer = z.output<typeof AppealTrusteeAnswer>;

/** `GET …/admin/claims/:claimCaseId/lapse-exception` — one case, for a trustee of this Pariwar. */
export const LapseExceptionCaseResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    /** `null` — nothing about this claim waits for a trustee now; its decisions can still be read. */
    way: LapseCaseWay.nullable(),
    /** The viewer refused the claim, recorded its membership check or filed the appeal: another trustee decides. */
    viewer_had_a_part: z.boolean(),
    /** `false` — the Pariwar's appeal flow waits for legal review: nothing can be decided yet. */
    appeal_flow_live: z.boolean(),
    /** What the viewer may answer now, judged by the server. Empty when there is nothing to decide. */
    outcomes: z.array(LapseExceptionDecision),
    /** The membership check the page shows: the POST sends it back, and is refused if it moved. */
    membership_check_id: z.string().uuid().nullable(),
    lapse_outcome: MembershipCheckLapseOutcome.nullable(),
    deceased_name: ReadableErasable.nullable(),
    date_of_death: CalendarDate.nullable(),
    lapsed_on: CalendarDate.nullable(),
    days_from_lapse_to_death: z.number().int().positive().nullable(),
    /**
     * ⭐ Story 6.39d — the bank's date for a yearly fee, when the live check considered one: `lapsed_on` and the days are then worked out with it, as the check's
     * were. `null` otherwise.
     */
    renewal_bank_date: ConsideredBankDateRecord.nullable(),
    /** ⭐ Story 6.39d — the day the newest yearly fee was ENTERED after this lapse, while no recorded bank date has looked at it (`-720`); else `null`. */
    renewal_entered_on: CalendarDate.nullable(),
    /** ⭐ Story 6.39d (DL9) — may THIS viewer enter the payment reference the family gives? Judged by the server. */
    can_enter_renewal_reference: z.boolean(),
    claimant_name: ReadableErasable.nullable(),
    claimant_number: LapseClaimantNumber,
    /** The decision that already counts for this lapse — on this claim or on an earlier claim for the same death. */
    counted_decision: z
      .object({ claim_case_id: z.string().uuid(), decision: z.enum(['allowed', 'refused']), decided_by_display: z.string(), decided_at: z.string().datetime() })
      .strict()
      .nullable(),
    /** Every decision made on THIS claim, newest first. */
    decisions: z.array(LapseExceptionDecisionView),
    /** ⭐ Story 6.43 (DL22) — the refusal under review, for the trustee who may decide this case now; `null` for every other. */
    refusal: AppealRefusal.nullable(),
    /** ⭐ Story 6.43 (DL23, AC17) — `null` ⇒ it could not be read. */
    inspector_visit: InspectorVisit.nullable(),
  })
  .strict();
export type LapseExceptionCaseResponse = z.output<typeof LapseExceptionCaseResponse>;

/** `GET …/admin/claims/:claimCaseId/lapse-exception/number` — behind `LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT`; `no-store`; one audit line. */
export const LapseClaimantNumberResponse = z.object({ number: z.string() }).strict();
export type LapseClaimantNumberResponse = z.output<typeof LapseClaimantNumberResponse>;

// ── The decision ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * `POST …/admin/claims/:claimCaseId/lapse-exception` — behind `LAPSE_EXCEPTION_STEP_UP_CONTEXT`. ⚠ LOOSE on which fields each outcome needs: the domain writer
 * owns those refusals (`lapse_exception.<reason>`), so each is audited rather than an anonymous 400 here.
 */
export const LapseExceptionRequest = z
  .object({
    /** Minted by the page when the form opens: a repeat answers with the first result. */
    exception_id: z.string().uuid(),
    membership_check_id: z.string().uuid(),
    decision: LapseExceptionDecision,
    reason_code: LapseExceptionReasonCode.optional(),
    reasons: z.string().trim().min(1).max(LAPSE_EXCEPTION_TEXT_MAX),
    /** What proof was seen — described, ⛔ uploaded. An exception only. */
    proof: z.string().trim().min(1).max(LAPSE_EXCEPTION_TEXT_MAX).optional(),
    family_contact: LapseExceptionFamilyContact.optional(),
    /** *"I am not related to this family, and I had no part in this refusal."* */
    not_involved_confirmed: z.boolean(),
    /** ⭐ Story 6.43 (DL12) — what the page had open of the family's words and papers. Absent reads as "nothing". Asked for `refused` only. */
    family_seen: FamilySeen.optional(),
  })
  .strict();
export type LapseExceptionRequest = z.output<typeof LapseExceptionRequest>;

export const LapseExceptionResponse = z
  .object({
    exception_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    decision: LapseExceptionDecision,
    decided_at: z.string().datetime(),
    claim_state: z.string(),
    /** This call repeated an earlier one: nothing new was recorded. */
    replayed: z.boolean(),
  })
  .strict();
export type LapseExceptionResponse = z.output<typeof LapseExceptionResponse>;
