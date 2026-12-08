// Story 13.3b (Task 6.4; AC14; I10) — NOTHING MONEY in the field worker's app copy: no `₹`, "commission", "earned", "pending payment",
// "qualified", "credit" or "payment" in ANY key of `field_worker_app` (both locales) or in any ENGLISH value — with exactly ONE
// allow-listed key, `home.not_a_payment_statement` ("This is not a payment statement." — the line that SAYS the counts are not money).
// ⚠ ENGLISH ONLY for values, on purpose: the Panel's RULED Hindi fee words (`2026-12-06-555` item 1) contain भुगतान ("payment") — a
// Hindi value scan would turn ruled text red. The Hindi KEYS are scanned (keys are English identifiers in both files).

import { describe, expect, it } from 'vitest';

import en from '../locales/en/field_worker_app.json';
import hi from '../locales/hi/field_worker_app.json';

const MONEY = /₹|commission|earned|pending payment|qualified|credit|payment/i;
const ALLOWED = new Set(['home.not_a_payment_statement']);

describe('field_worker_app — nothing money (I10)', () => {
  it('no money word in any key (EN and HI) or English value, except the ONE allow-listed key', () => {
    const offenders: string[] = [];
    for (const [locale, catalog] of [['en', en], ['hi', hi]] as const) {
      for (const key of Object.keys(catalog)) {
        if (ALLOWED.has(key)) continue;
        if (MONEY.test(key)) offenders.push(`${locale} key ${key}`);
      }
    }
    for (const [key, value] of Object.entries(en)) {
      if (ALLOWED.has(key)) continue;
      if (MONEY.test(value)) offenders.push(`en value ${key}`);
    }
    expect(offenders).toEqual([]);
  });

  it('the allow-listed key exists in both locales and is the one line that names it', () => {
    expect(en['home.not_a_payment_statement']).toBe('This is not a payment statement.');
    expect(typeof hi['home.not_a_payment_statement']).toBe('string');
    expect(Object.keys(en).filter((k) => MONEY.test(k) || MONEY.test((en as Record<string, string>)[k]!))).toEqual(['home.not_a_payment_statement']);
  });

  it('the scan has teeth', () => {
    for (const w of ['Rs ₹110', 'commission due', 'you earned', 'pending payment', 'qualified', 'credited', 'Payment']) expect(MONEY.test(w)).toBe(true);
    expect(MONEY.test('Fee: paid')).toBe(false);
  });
});
