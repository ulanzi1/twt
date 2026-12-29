// Which numbers may a payment have, and how are they saved — Story 7.24 (AC1, AC9). Every number is invented.
import { describe, expect, it } from 'vitest';

import { CONTRIBUTION_UTR_REGEX, NEFT_NUMBER, savedPaymentNumber } from '../../src/contribution/index.js';
import { ContributionUtrAttestedPayloadSchema } from '../../src/contribution/events.js';

const A = '512345678901';
/** The three shapes that BigDev's samples show (F2): nine digits, two letters, five digits; five letters, eleven digits; four letters, twelve digits. */
const NEFT = ['123456789AB12345', 'ABCDE12345678901', 'SBIN526010123456'];
/** A card number as banks print it, with its middle masked (F3): ten digits, and letters. */
const MASKED = ['123456XXXXXX1234', '12345678XXXX1234'];

describe('savedPaymentNumber: the one form, for a word of a file', () => {
  it.each<[string, string | null]>([
    [A, A],
    [`0000${A}`, A],
    ...NEFT.map((n): [string, string] => [n, n]),
    ...MASKED.map((n): [string, null] => [n, null]),
    ['sbin526010123456', null], // a file's word: a person's text is put in capitals before it comes here
    ['1234567890123456', null],
    ['ABCDEFGHI1234567', null], // seven digits
    ['ABCDEFGH12345678', 'ABCDEFGH12345678'],
    [NEFT[0]!.slice(1), null],
    [`${NEFT[0]!}1`, null],
    ['SBINR52026120112345678', 'SBINR52026120112345678'],
    ['sbinr52026120112345678', 'SBINR52026120112345678'],
    ['000000000000', null],
    ['0000000000000000', null],
    ['0000000000000000000000', null],
    ['', null],
    [` ${A}`, null],
  ])('%s', (text, saved) => expect(savedPaymentNumber(text)).toBe(saved));

  it('saves its own answer as it is', () => {
    for (const text of [A, `0000${A}`, ...NEFT, 'sbinr52026120112345678']) expect(savedPaymentNumber(savedPaymentNumber(text)!)).toBe(savedPaymentNumber(text));
  });

  it('answers at once on a text of any length', () => {
    const started = performance.now();
    for (const text of ['1'.repeat(200_000), 'A'.repeat(200_000), `${'1234567'.repeat(1)}${'A'.repeat(200_000)}`, 'X1'.repeat(100_000)]) expect(savedPaymentNumber(text)).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe('CONTRIBUTION_UTR_REGEX: what an event may hold', () => {
  it('takes every saved form', () => {
    for (const n of [A, ...NEFT, 'SBINR52026120112345678']) expect(CONTRIBUTION_UTR_REGEX.test(n), n).toBe(true);
  });
  it('⛔ no 16 digits, no masked card, no small letters in the sixteen', () => {
    for (const n of [`0000${A}`, '1234567890123456', ...MASKED, 'sbin526010123456', NEFT[0]!.slice(1), `${NEFT[0]!}1`]) expect(CONTRIBUTION_UTR_REGEX.test(n), n).toBe(false);
  });
  it('AC9: an event written before this story still passes, 22 small letters too', () => {
    const event = (utr: string) => ({ actor: 'member', trigger: 't', poolId: '11111111-1111-1111-1111-111111111111', memberId: '22222222-2222-2222-2222-222222222222', tr: 'contrib-v1-a', utr, attestation_only: true });
    for (const utr of ['123456789012', '000000000000', 'abcdefgh1234567890abcd', 'ABCDefgh1234567890ABCD', 'abcdefghijklmnopqrstuv', NEFT[0]!]) expect(ContributionUtrAttestedPayloadSchema.safeParse(event(utr)).success, utr).toBe(true);
  });
  it('is built from the one constant', () => {
    expect(CONTRIBUTION_UTR_REGEX.source).toContain(NEFT_NUMBER.source);
  });
});
