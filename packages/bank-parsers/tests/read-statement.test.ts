// Story 7.14 (`2026-12-26-663` item 1) — a file counts as read only when its headings and its running balance prove the reading.
// Every line here is made up. The SBI layout is the REAL one's column order (seen 2026-12-26), with invented data.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { BankStatementParseError, UnsupportedBankError, parseStatement, readStatement } from '../src/index.js';

const SBI = 'Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance';
const line = (utr: string, debit: string, credit: string, balance: string) =>
  `01/02/2026,01/02/2026,UPI/CR/${utr}/X/x@oksbi/C,${utr},${debit},${credit},${balance}`;
const sbi = (...lines: string[]) => [SBI, ...lines].join('\n');
const oldestFirst = [line('100000000001', '', '500.00', '1500.00'), line('100000000002', '200.00', '', '1300.00'), line('100000000003', '', '500.00', '"1,800.00"')];

describe('readStatement — the running balance', () => {
  it('accepts a file whose balances follow, oldest first or newest first, and returns the parser’s own reading', () => {
    for (const lines of [oldestFirst, [...oldestFirst].reverse()]) {
      expect(readStatement('bihar', 'sbi', sbi(...lines))).toEqual(parseStatement('bihar', 'sbi', sbi(...lines)));
    }
  });

  it.each([
    ['a balance that does not follow', [oldestFirst[0]!, line('100000000002', '200.00', '', '1299.99')]],
    ['a missing line', [oldestFirst[0]!, oldestFirst[2]!]],
    ['a deposit written as a withdrawal', [oldestFirst[0]!, line('100000000002', '', '200.00', '1300.00')]],
    ['a line with no balance', [oldestFirst[0]!, line('100000000002', '200.00', '', '')]],
    ['lines that follow in different directions', [oldestFirst[0]!, oldestFirst[1]!, line('100000000004', '', '100.00', '1200.00')]],
  ])('refuses %s', (_name, lines) => {
    expect(() => readStatement('bihar', 'sbi', sbi(...lines))).toThrow(BankStatementParseError);
  });

  // The balance cannot see a line missing from the start or the end: the chain that is left still follows.
  const bothColumns = '03/02/2026,03/02/2026,UPI/CR/100000000009/X/x@oksbi/C,100000000009,500.00,500.00,1800.00';
  const badDate = '3 Feb 2026,3 Feb 2026,UPI/CR/100000000009/X/x@oksbi/C,100000000009,,500.00,2300.00';
  it.each([
    ['the last line, both amounts filled', [...oldestFirst, bothColumns]],
    ['the first line, a date nobody can read', [badDate, ...oldestFirst]],
    ['all but one line, so no balance is left to compare', [oldestFirst[0]!, badDate, bothColumns]],
  ])('refuses a file whose skipped line has a date and an amount: %s', (_name, lines) => {
    expect(parseStatement('bihar', 'sbi', sbi(...lines)).rejected.length).toBeGreaterThan(0);
    expect(() => readStatement('bihar', 'sbi', sbi(...lines))).toThrow(/a line with a date and an amount/);
  });

  it('a skipped line that is no payment does not refuse the file: an opening balance, a totals line, a one-line file', () => {
    const opening = '01/02/2026,01/02/2026,OPENING BALANCE,,,,1000.00';
    const totals = ',,TOTAL,,200.00,1000.00,';
    expect(readStatement('bihar', 'sbi', sbi(opening, ...oldestFirst, totals)).entries).toHaveLength(3);
    expect(readStatement('bihar', 'sbi', sbi(opening, oldestFirst[0]!, totals)).entries).toHaveLength(1);
    // Both amounts printed as nil, and totals lines with numbers in the date column.
    const nil = '01/02/2026,01/02/2026,B/F,,0.00,0.00,1000.00';
    const counted = 'Total 3 transactions,,,,200.00,1000.00,';
    const numbers = '12,3,0,,4500.00,9000.00,';
    expect(readStatement('bihar', 'sbi', sbi(nil, ...oldestFirst, counted, numbers)).entries).toHaveLength(3);
  });

  it('a bank CHARGE lowers the balance like any withdrawal, whatever its entry type', () => {
    const file = sbi(oldestFirst[0]!, '02/02/2026,02/02/2026,SMS CHARGES,,17.70,,1482.30');
    expect(readStatement('bihar', 'sbi', file).entries[1]!.entry_type).toBe('charge');
  });

  it('a single amount column with Dr / Cr, and an overdrawn balance', () => {
    const boi = (...l: string[]) => ['Transaction Date,Particulars,Instrument ID,Amount,Dr/Cr,Balance', ...l].join('\n');
    const good = boi('2026-02-01,A,,100.00,Dr,50.00Dr', '2026-02-02,B,,80.00,Cr,30.00');
    expect(readStatement('bihar', 'boi', good).entries).toHaveLength(2);
    expect(() => readStatement('bihar', 'boi', good.replace('80.00,Cr', '80.00,Dr'))).toThrow(BankStatementParseError);
  });
});

describe('readStatement — the headings', () => {
  it('⭐ the REAL SBI column order, saved as CSV: the raw parser reads withdrawals as deposits; this refuses the file', () => {
    const real = [
      'Date,Details,Ref No/Cheque No,Debit,Credit,Balance',
      '01/02/2026,WDL TFR UPI/DR/100000000001/SHOP/SBIN/x,,300.00,,700.00',
      '02/02/2026,WDL TFR UPI/DR/100000000002/SHOP/SBIN/x,,200.00,,500.00',
    ].join('\n');
    const raw = parseStatement('bihar', 'sbi', real).entries;
    expect(raw.map((e) => [e.entry_type, e.amount, e.transaction_id_utr])).toEqual([['credit', 70_000, null], ['credit', 50_000, null]]);
    expect(() => readStatement('bihar', 'sbi', real)).toThrow(/headings/);
    // One line only, so no balance to compare: the headings alone must stop it.
    expect(() => readStatement('bihar', 'sbi', real.split('\n').slice(0, 2).join('\n'))).toThrow(/headings/);
  });

  it('the payment-number column is held to its heading too: the number is taken from it before the narration', () => {
    const moved = sbi(...oldestFirst).replace('Ref No./Cheque No.', 'Branch Code');
    expect(() => readStatement('bihar', 'sbi', moved)).toThrow(/headings/);
  });

  it('another bank’s file is refused, for every pair of the five', () => {
    const banks = ['sbi', 'pnb', 'bob', 'boi', 'cooperative'];
    const golden = join(dirname(fileURLToPath(import.meta.url)), '..', 'bihar');
    const first = (bank: string) => readFileSync(join(golden, bank, 'golden', readdirSync(join(golden, bank, 'golden')).filter((f) => f.endsWith('.csv')).sort()[0]!));
    for (const bank of banks) expect(readStatement('bihar', bank, first(bank)).entries.length).toBeGreaterThan(0);
    // PNB, BoB and the cooperative bank share one column order, so their files are read alike; SBI's and BoI's are not.
    for (const [chosen, file] of [['sbi', 'pnb'], ['sbi', 'boi'], ['pnb', 'sbi'], ['boi', 'sbi'], ['boi', 'pnb'], ['pnb', 'boi']] as const) {
      const attempt = () => readStatement('bihar', chosen, first(file)).entries.length;
      let read = 0;
      try {
        read = attempt();
      } catch (err) {
        expect(err).toBeInstanceOf(BankStatementParseError);
      }
      expect(read, `${file} read as ${chosen}`).toBe(0);
    }
  });
});

describe('readStatement — what does not change', () => {
  it('no usable line is still the caller’s "no rows", and an unknown bank its own error', () => {
    expect(readStatement('bihar', 'sbi', `${SBI}\n,,,,,,`).entries).toEqual([]);
    expect(() => readStatement('bihar', 'hdfc', sbi(...oldestFirst))).toThrow(UnsupportedBankError);
  });
});
