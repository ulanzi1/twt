// Which numbers may a payment have, and in which form are they saved? — Story 7.24 (AC1; `2026-12-29-713` DL1, DL2). Pure.
//
// ⭐ The ONE rule of the server. The matcher, "one deposit, one member" and the fee's UNIQUE index compare numbers letter for letter, so a member's
// typing, a trustee's list and the bank's own file must all end in the same form. `@twt/contracts` cannot import this (its files are in the mobile bundle), so
// `payments/payment-number.ts` there says it again for a PERSON's text; `packages/contracts/tests/payment-number.test.ts` holds the two together.

/**
 * The 16-character number of a NEFT payment: capitals and digits, at least eight digits and at least one letter. ⛔ Not a masked card number
 * (`123456XXXXXX1234`): banks print those on card lines. ⛔ Not a list of known shapes: five sample files showed three. ⚠ HDFC pads a 12-digit number
 * to 16 DIGITS (`0000…`): that is not this, which is why a letter is asked for.
 */
export const NEFT_NUMBER = /^(?=[A-Z0-9]{16}$)(?=(?:[A-Z]*\d){8})(?=.*[A-Z])(?!.*X{4})[A-Z0-9]{16}$/;

/**
 * A payment number as it is saved, or `null` when the text is none: twelve digits; the same padded to sixteen with `0000` (HDFC), saved as the last
 * twelve; the sixteen characters of NEFT; 22 letters and digits (RTGS), saved in capitals.
 *
 * ⛔ Small letters in the sixteen are refused here, because this function also reads the words of a FILE, and banks print capitals. A PERSON's text goes
 * through `.trim().toUpperCase()` first.
 */
export function savedPaymentNumber(text: string): string | null {
  if (!/[1-9]/.test(text)) return null;
  if (/^(?:0000)?\d{12}$/.test(text)) return text.slice(-12);
  if (/^[A-Za-z0-9]{22}$/.test(text)) return text.toUpperCase();
  return NEFT_NUMBER.test(text) ? text : null;
}
