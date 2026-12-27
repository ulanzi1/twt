// Which bank is a statement for — Story 7.19 (AC7; DL1). Pure.
import { describe, expect, it } from 'vitest';

import { StatementBankName } from '../../src/bank-statement/schema.js';
import { NO_BANK_RECORDED, chooseStatementBank, differentBanks, isSameBank } from '../../src/reconciliation/family-banks-read.js';

const accounts = (...names: string[]) => names.map((bankName) => ({ bankName }));

describe('the different banks of a claim', () => {
  it('without case or extra spaces, by the name first recorded', () => {
    expect(differentBanks(accounts('State Bank of India', ' STATE  bank of india ', 'HDFC Bank', ''))).toEqual(['State Bank of India', 'HDFC Bank']);
    expect(isSameBank('Uttar Bihar Gramin Bank', 'uttar bihar  gramin bank ')).toBe(true);
    expect(isSameBank('SBI', 'State Bank of India')).toBe(false);
  });
  it('every name it gives fits the event', () => {
    for (const name of differentBanks(accounts('x'.repeat(300)))) expect(StatementBankName.parse(name)).toBe(name);
  });
});

describe('chooseStatementBank', () => {
  it.each([
    ['one bank: nobody names it', ['HDFC Bank'], undefined, { bankName: 'HDFC Bank' }],
    ['two accounts at one bank are one bank', ['HDFC Bank', 'hdfc bank'], undefined, { bankName: 'HDFC Bank' }],
    ['two banks: it must be named', ['HDFC Bank', 'SBI'], undefined, { refused: 'required' }],
    ['two banks, one named', ['HDFC Bank', 'SBI'], ' sbi', { bankName: 'SBI' }],
    ['a bank that is not on the claim', ['HDFC Bank', 'SBI'], 'Axis Bank', { refused: 'not_on_claim' }],
    ['… with one bank too', ['HDFC Bank'], 'Axis Bank', { refused: 'not_on_claim' }],
    ['no account recorded', [], undefined, { bankName: NO_BANK_RECORDED }],
  ])('%s', (_name, names, named, expected) => {
    expect(chooseStatementBank(accounts(...names), named)).toEqual(expected);
  });
});
