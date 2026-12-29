// packages/contracts/src/payments/payment-number.ts
//
// The ONE schema for a payment number that a PERSON types — Story 7.24 (AC1; `2026-12-29-713` DL1, DL2): the member's contribution, the membership
// fee, and the finance officer's bank date. It gives back the SAVED form: no spaces at the ends, capitals, and HDFC's `0000` + 12 digits as the 12.
//
// ⛔ Every door that takes a number uses this. The matcher and the fee's one-number rule compare letter for letter: a door that saves the text as typed
// loses the payment without an error. ⛔ No `@twt/domain` import (this file is in the mobile bundle): the same rule for the words of a bank's file is
// `contribution.savedPaymentNumber` there, and `tests/payment-number.test.ts` holds the two together.

import { z } from 'zod';

/**
 * 12 digits, `0000` before them or not; 16 letters and digits with at least eight digits and one letter, and no `XXXX` (a masked card number); or 22
 * letters and digits. Either case. ⛔ Never only zeros.
 */
const TYPED =
  /^(?=.*[1-9])(?:(?:0000)?\d{12}|(?=[A-Za-z0-9]{16}$)(?=(?:[A-Za-z]*\d){8})(?=.*[A-Za-z])(?!.*[Xx]{4})[A-Za-z0-9]{16}|[A-Za-z0-9]{22})$/;

/** ⚠ The message is STATIC: it never quotes what was typed. */
export const PaymentNumber = z
  .string()
  .trim()
  .regex(TYPED, 'a payment number is 12 digits, or 16 or 22 letters and digits')
  .transform((text) => (/^\d{16}$/.test(text) ? text.slice(-12) : text.toUpperCase()));
export type PaymentNumber = z.output<typeof PaymentNumber>;

/** The number as it is saved, or `null` when this is none. For a screen that says so before it sends. */
export function typedPaymentNumber(text: string): string | null {
  const read = PaymentNumber.safeParse(text);
  return read.success ? read.data : null;
}
