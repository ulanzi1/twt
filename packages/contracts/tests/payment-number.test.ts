// The one schema for a payment number that a person types — Story 7.24 (AC1; Task 1.4, 1.6). Every number is invented.
import { contribution } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { ContributionAttestRequest, ContributionUtr, FeeBankDateRequest, PaymentNumber, VyawasthaShulkConfirmRequest, typedPaymentNumber } from '../src/index.js';

const A = '512345678901';
const ID = '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e';
/** text → the saved form, or `null`: refused. */
const TABLE: readonly (readonly [string, string | null])[] = [
  [A, A],
  [`  ${A}\n`, A],
  [`0000${A}`, A],
  ['123456789AB12345', '123456789AB12345'],
  ['ABCDE12345678901', 'ABCDE12345678901'],
  ['SBIN526010123456', 'SBIN526010123456'],
  ['sbin526010123456', 'SBIN526010123456'],
  [' 123456789ab12345 ', '123456789AB12345'],
  ['sbinr52026120112345678', 'SBINR52026120112345678'],
  ['SBINR52026120112345678', 'SBINR52026120112345678'],
  ['1234567890123456', null],
  ['123456XXXXXX1234', null],
  ['12345678xxxx1234', null],
  ['ABCDEFGHI1234567', null],
  ['SBIN52601012345', null],
  ['SBIN5260101234567', null],
  ['SBIN 526010123456', null],
  ['51234567890', null],
  ['5123456789012', null],
  ['000000000000', null],
  ['0000000000000000', null],
  ['0000000000000000000000', null],
  ['ABCDEFGHIJKLMNOPQRSTU-', null],
  ['12345678901a', null],
  ['', null],
];

describe('PaymentNumber', () => {
  it.each(TABLE)('%j', (text, saved) => {
    const read = PaymentNumber.safeParse(text);
    expect(read.success ? read.data : null).toBe(saved);
    expect(typedPaymentNumber(text)).toBe(saved);
  });

  it('LOCKSTEP: the answer of the domain, which is asked for a person’s text in capitals', () => {
    for (const [text] of TABLE) expect([text, typedPaymentNumber(text)]).toEqual([text, contribution.savedPaymentNumber(text.trim().toUpperCase())]);
  });

  it('… and an event takes every answer', () => {
    for (const [, saved] of TABLE) if (saved !== null) expect(contribution.CONTRIBUTION_UTR_REGEX.test(saved), saved).toBe(true);
  });

  it('⛔ every door gives the same saved form', () => {
    const bank = { bank_credit_date: '2026-03-01', reason_code: 'recorded_late_by_member', note: 'line 14', expected_live_check_id: ID, expected_live_record_id: null };
    for (const [text, saved] of TABLE) {
      const got = [
        ContributionUtr.safeParse(text).data,
        ContributionAttestRequest.safeParse({ tr: 't', utr: text }).data?.utr,
        VyawasthaShulkConfirmRequest.safeParse({ tr: 't', utr: text }).data?.utr,
        FeeBankDateRequest.safeParse({ ...bank, statement_reference: text }).data?.statement_reference,
      ];
      expect(got, text).toEqual(Array(4).fill(saved ?? undefined));
    }
  });

  it('⛔ a refusal never says what was typed', () => {
    const read = PaymentNumber.safeParse('4111-secret');
    expect(JSON.stringify(read.error?.issues)).not.toContain('4111');
  });

  it('answers at once on a text of any length', () => {
    const started = performance.now();
    for (const text of ['1'.repeat(200_000), 'A'.repeat(200_000), `1234567${'a'.repeat(200_000)}`, ' '.repeat(200_000) + 'x']) expect(typedPaymentNumber(text)).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });
});
