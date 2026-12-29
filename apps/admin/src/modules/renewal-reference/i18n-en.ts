// Story 6.39d — the words of the form for a payment reference the family gives. ENGLISH-ONLY staff copy. T7, T8, T8a and T10 are copy BigDev APPROVED word for word
// (`2026-12-29-718` item 4) — ⛔ reword any of them without a new decision. So are `concurrent` and `forbidden` (`2026-12-29-724`). The other
// sentences are REUSED, as they stand, from the two pages that show the form.
//
// ⚠ `microcopy.yaml` scans ALL of `apps/admin/src/**`, comments and test ids included: "payment reference" and "fee was entered" are the words.

import { verifierConsoleEn } from '../claim-verification/i18n-en.js';
import { lapseExceptionsEn } from '../lapse-exceptions/i18n-en.js';

export const renewalReferenceEn = {
  help: 'If the family says the yearly fee was paid before the death, enter the payment reference they give.', // T7
  label: 'Payment reference from the family', // T7
  submit: 'Save the reference', // T7
  saved: {
    bank_check: "Saved. The finance officer can now look for it on the Trust's bank statement.", // T8
    send_back: "Saved. Now send the membership check back, so that the finance officer can look for it on the Trust's bank statement.", // T8a
  },
  shape: 'A payment reference is 12 digits, or 16 or 22 letters and digits.', // T10
  /** `{date}` is a VALUE: the day the member's own record already carries the reference. T10. */
  alreadyCounted: 'This payment reference was already entered for this member on {date}, before the lapse, so it is already counted. Check the reference with the family.',
  refused: {
    used_by_another_member: 'This payment reference is already on record for another member. Check it with the family.', // T10
    not_held: 'This claim is no longer held on a lapse. Reload the page.', // T10
    id_conflict: 'This form was already used for another reference. Reload the page and enter it again.', // T10
    check_changed: verifierConsoleEn.membershipCheck.refused['check_changed']!,
    concurrent: "The reference was not saved: the member's record changed at the same moment. Press “Save the reference” again.", // `-724`
    not_found: verifierConsoleEn.membershipCheck.refused['not_found']!,
    not_trustee: lapseExceptionsEn.errors['lapse_exception.not_trustee']!,
    had_a_part: lapseExceptionsEn.errors['lapse_exception.had_a_part']!,
    appeal_not_live: lapseExceptionsEn.errors['appeal.pending_legal_review']!,
  } as Record<string, string>,
  sessionExpired: lapseExceptionsEn.sessionExpired,
  forbidden: 'You do not have permission to save a payment reference on this claim.', // `-724`
  /** A lost answer, or a failure: it may have been stored. Pressing again is safe (the same request id). */
  lost: lapseExceptionsEn.genericError,
} as const;
