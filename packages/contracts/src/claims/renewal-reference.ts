// Story 6.39d — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim (Task 5; DL7 A, DL9; AC5).
//
// `2026-12-26-656` item 12: *"The same as for the joining fee: the finance officer confirms the bank's date, and the member counts as paid."* Once a claim is
// filed the app shows no way to enter a fee (`2026-12-23-620`), so without this a family that files first gets nothing from that answer.
//
// ⭐ It PROVES NOTHING and changes no claim: it stores an ordinary payment, dated the moment it is entered. The finance officer must still find the reference on
// the Trust's bank statement, and may not be the person who entered it.
// ⚠ MIRRORED, ⛔ imported: the domain owns the refusal vocabulary (`claim/errors.ts`); `claims-renewal-reference.test.ts` pins the pair.

import { z } from 'zod';

import { PaymentNumber } from '../payments/payment-number.js';

const DateShape = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');

/** `POST …/admin/claims/:claimCaseId/renewal-reference`. */
export const RenewalReferenceRequest = z
  .object({
    /** Minted by the form, a NEW one whenever the reference is edited: a plain retry answers with the first result. */
    request_id: z.string().uuid(),
    /** The reference the family gives. Its ONE schema; it comes out in the saved form. ⚠ Its message is static: it never quotes what was typed. */
    payment_reference: PaymentNumber,
    /** The live membership check the page shows: refused if it moved. */
    expected_live_check_id: z.string().uuid(),
  })
  .strict();
export type RenewalReferenceRequest = z.output<typeof RenewalReferenceRequest>;

/** The route-level refusal codes, `renewal_reference.<reason>`. */
export const RENEWAL_REFERENCE_REFUSAL_REASONS = [
  'not_found',
  'not_held',
  'check_changed',
  'not_trustee',
  'had_a_part',
  'appeal_not_live',
  'id_conflict',
  'already_counted',
  'used_by_another_member',
  'concurrent',
] as const;
export type RenewalReferenceRefusalReason = (typeof RENEWAL_REFERENCE_REFUSAL_REASONS)[number];
export const RENEWAL_REFERENCE_CODE_PREFIX = 'renewal_reference.';

/** Is `code` a `renewal_reference.<reason>` code? Returns the reason, or `null`. */
export function renewalReferenceRefusalReasonOf(code: unknown): RenewalReferenceRefusalReason | null {
  if (typeof code !== 'string' || !code.startsWith(RENEWAL_REFERENCE_CODE_PREFIX)) return null;
  const reason = code.slice(RENEWAL_REFERENCE_CODE_PREFIX.length);
  return (RENEWAL_REFERENCE_REFUSAL_REASONS as readonly string[]).includes(reason) ? (reason as RenewalReferenceRefusalReason) : null;
}

/** `error.details` of `renewal_reference.already_counted`: the day the member's own record already carries this reference. */
export const RenewalReferenceAlreadyCounted = z.object({ entered_on: DateShape }).strict();

export const RenewalReferenceResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    /** The day the payment was entered, Indian calendar. */
    entered_on: DateShape,
    /** `false` — the reference was already on record after the lapse, or this call repeated an earlier one: nothing new was stored. */
    new_entry: z.boolean(),
    /**
     * What happens next: `bank_check` — the finance officer can look for it now; `send_back` — the family's appeal still waits, so the trustee first sends
     * the membership check back.
     */
    next: z.enum(['bank_check', 'send_back']),
  })
  .strict();
export type RenewalReferenceResponse = z.output<typeof RenewalReferenceResponse>;
