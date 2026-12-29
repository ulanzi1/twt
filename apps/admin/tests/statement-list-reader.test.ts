// Story 7.17 (AC3) — the browser's reader of a list. Made-up numbers. ⭐ What it mirrors is pinned to the server's own functions, loaded by path: this app must
// not depend on either package, and its compiler must not take their files in.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { typedPaymentNumber } from '@twt/contracts';

import { dayOf, paiseOf, readList } from '../src/modules/bank-statements/list-reader.js';

const load = async <T,>(path: string): Promise<T> => (await import(/* @vite-ignore */ resolve(dirname(fileURLToPath(import.meta.url)), '../../../packages', path))) as T;
const { savedPaymentNumber } = await load<{ savedPaymentNumber: (text: string) => string | null }>('domain/src/contribution/payment-number.ts');
const { parseInrToPaise } = await load<{ parseInrToPaise: (raw: string) => number }>('domain/src/bank-statement/schema.ts');

const DAYS = { from: '2026-12-01', to: '2026-12-15' };
const [A, B] = ['512345678901', '512345678902'];
const plain = (text: string, days = DAYS) => {
  const got = readList(text, days);
  return { lines: got.lines.map((l) => [l.row, l.date, l.amountPaise, l.paymentNumber]), outside: got.outside, problems: got.problems.map((p) => `${String(p.row)}:${p.code}`) };
};
const TWO = [[1, '2026-12-02', 50_000, A], [2, '2026-12-03', 150_050, B]];
const shifted = (n: number) => TWO.map(([row, ...rest]) => [(row as number) + n, ...rest]);

describe('the shapes a program may give', () => {
  it.each<[string, string, unknown[]]>([
    ['commas, no heading row', `02/12/2026,500,${A}\n03/12/2026,1500.50,${B}`, TWO],
    ['tabs, as pasted from Excel', `02/12/2026\t500.00\t${A}\r\n03/12/2026\t1,500.50\t${B}\r\n`, TWO],
    ['semicolons', `02-12-2026;500;${A}\n3-12-2026;1,500.50;${B}`, TWO],
    ['an amount with a comma, in quotes', `2026-12-02,"500.00",${A}\n2026-12-03,"1,500.50",${B}`, TWO],
    ['the heading row the program writes', `date,amount,payment_number\n02/12/2026,500,${A}\n03/12/2026,1500.50,${B}`, shifted(1)],
    ['the same in capitals, with a space, over tabs, and a spreadsheet’s trailing commas', `Date\tAmount\tPayment Number\t\t\n02/12/2026\t500\t${A}\t\t\n03/12/2026\t1500.50\t${B}\t\t`, shifted(1)],
    ['a mark at the start, blank rows and an apostrophe before the number', `\ufeffdate,amount,payment_number\n\n02/12/2026,₹ 500,'${A}\n\n03/12/2026,Rs. 1500.50,0000${B}\n`, [[3, ...TWO[0]!.slice(1)], [5, ...TWO[1]!.slice(1)]]],
  ])('%s', (_name, text, lines) => {
    expect(plain(text)).toEqual({ lines, outside: 0, problems: [] });
  });

  it('a deposit with no number: an empty value, a dash, or nothing after the amount', () => {
    expect(plain(`02/12/2026,500,\n03/12/2026,500,-\n04/12/2026,500`).lines.map((l) => l[3])).toEqual([null, null, null]);
  });

  it('lines outside the drive’s days are left out and counted, whatever stands on them; an unknown day is no bound', () => {
    const text = `30/11/2026,500,${A}\n02/12/2026,500,${A}\n16/12/2026,not an amount,x`;
    expect(plain(text)).toEqual({ lines: [[2, '2026-12-02', 50_000, A]], outside: 2, problems: [] });
    expect(readList(`30/11/2026,500,${A}`, { from: null, to: null }).lines).toHaveLength(1);
  });
});

describe('what is wrong is named by its row', () => {
  it.each([
    ['31/02/2026,500,', '1:date'], ['12/31/2026,500,', '1:date'], ['02.12.2026,500,', '1:date'], ['Total,500,', '1:date'],
    ['02/12/2026,,', '1:amount'], ['02/12/2026,0,', '1:amount'], ['02/12/2026,-500,', '1:amount'], ['02/12/2026,(500),', '1:amount'], ['02/12/2026,500.123,', '1:amount'],
    ['02/12/2026,21474836.48,', '1:amount_too_large'],
    ['02/12/2026,500,4.12E+11', '1:number_changed'], ['02/12/2026,500,51234567890', '1:number_changed'], ['02/12/2026,500,5123.0', '1:number_changed'],
    ['02/12/2026,500,1234567890123456', '1:number'], ['02/12/2026,500,UPI/CR', '1:number'],
  ])('%s', (text, problem) => {
    expect(plain(text)).toEqual({ lines: [], outside: 0, problems: [problem] });
  });

  it('a NEFT number in small letters is taken, in capitals; a masked card number and sixteen digits are named', () => {
    expect(plain('02/12/2026,500,sbin526010123456').lines).toEqual([[1, '2026-12-02', 50_000, 'SBIN526010123456']]);
    expect(plain('02/12/2026,500,123456XXXXXX1234').problems).toEqual(['1:number']);
  });

  it('5,000 lines, and one more', () => {
    const text = (n: number) => Array.from({ length: n }, () => `02/12/2026,500,${A}`).join('\n');
    expect([readList(text(5_000), DAYS).tooMany, readList(text(5_001), DAYS).tooMany]).toEqual([false, true]);
  });
});

describe('LOCKSTEP with the server', () => {
  it('a payment number: the server puts a person’s text in capitals first (Story 7.24)', () => {
    for (const text of [A, `0000${A}`, '000000000000', '0000000000000000', '1234567890123456', 'SBIN526010123456', 'sbin526010123456', '123456XXXXXX1234', 'SBINR52026120112345678', 'sbinr52026120112345678', 'ABCDEFGHIJKLMNOPQRSTUV', '51234567890', '4.12E+11', '', ' ']) {
      expect([text, typedPaymentNumber(text)]).toEqual([text, savedPaymentNumber(text.trim().toUpperCase())]);
    }
  });
  it('an amount', () => {
    const server = (text: string): number | null => {
      try {
        return parseInrToPaise(text);
      } catch {
        return null;
      }
    };
    for (const text of ['1000', '1000.5', '1,000.50', '₹ 1,000', 'Rs. 7', 'rs7', '12,34,567.89', '1.005', '.50', '-5', '5 Cr', '5DR', '0', '0.01', '8.2', '1.1', '', 'x', '1e3', '(5)', '1.2.3']) expect([text, paiseOf(text)]).toEqual([text, server(text)]);
  });
  it('a real day, day first', () => {
    expect([dayOf('01/12/2026'), dayOf('1-2-2026'), dayOf('2026-02-28'), dayOf('2026-02-29'), dayOf('29/02/2028')]).toEqual(['2026-12-01', '2026-02-01', '2026-02-28', null, '2028-02-29']);
  });
});

describe('⛔ one format, and nothing guessed (`2026-12-28-700`)', () => {
  const columns = { lines: [], outside: 0, problems: ['1:columns'] };

  it.each([
    'date,amount', 'amount,date,payment_number', 'date,amount,utr', 'date,amount,number', 'Date,Amount,UTR,Name', 'date,amount,payment_number,balance',
    'Date,Name,Deposit,UTR,Balance', 'Date,Tran Type,Amount,Dr/Cr,UTR', 'Date,Transaction ID,Ref No./Cheque No.,Amount', 'Txn Date;Debit;Credit;Ref No',
  ])('any other headings refuse the whole list: %s', (headings) => {
    expect(plain(`${headings}\n02/12/2026,500,${A}`)).toEqual(columns);
  });

  it('a fourth value is refused, wherever the number stands; nothing else in a file can go out', () => {
    for (const line of [`02/12/2026,500,${A},RAMESH`, `02/12/2026,500,,${A}`, `02/12/2026,500,${A},,9000.00`, `02/12/2026\t500\t\t${A}`]) expect([line, plain(line)]).toEqual([line, { lines: [], outside: 0, problems: ['1:extra'] }]);
    expect(Object.keys(readList(`02/12/2026,500,${A}`, DAYS).lines[0]!).sort()).toEqual(['amountPaise', 'date', 'paymentNumber', 'row']);
  });

  it('⛔ an amount that an unquoted comma split is never read, however it is written', () => {
    for (const amount of ['1,500', '12,500', '1,50,000', '50,000', '1,000', '1,500.00', '1,500/-', '1,500 Cr.', '1,500 INR', '1,500.00 Dr', '₹1,500', 'Rs. 1,500']) {
      for (const tail of ['', ',', `,${A}`]) {
        const got = plain(`02/12/2026,${amount}${tail}`);
        expect([amount, tail, got.lines, got.problems.length]).toEqual([amount, tail, [], 1]);
      }
    }
    // In quotation marks, or where the comma is not the separator, it is one amount.
    expect(plain('02/12/2026,"1,500",').lines).toEqual([[1, '2026-12-02', 150_000, null]]);
    expect(plain(`02/12/2026\t1,500\t${A}`).lines).toEqual([[1, '2026-12-02', 150_000, A]]);
  });

  it('a small amount before nothing is only a small amount', () => {
    expect(plain(`02/12/2026,5,${A}\n03/12/2026,50,`).lines.map((l) => l[2])).toEqual([500, 5_000]);
  });

  it('money that went out is never a deposit, and a comma for a point is not read', () => {
    for (const amount of ['500 Dr', '₹-500', '"Rs. -500"', '500-', '(500)', '"500,00"']) expect([amount, plain(`02/12/2026,${amount},${A}`)]).toEqual([amount, { lines: [], outside: 0, problems: ['1:amount'] }]);
    expect(plain(`02/12/2026,"1,50,000 Cr",${A}`).lines).toEqual([[1, '2026-12-02', 15_000_000, A]]);
  });

  it('a value over two lines is refused, closed or not, so no payment disappears into it', () => {
    const open = `02/12/2026,500,"${A}\n03/12/2026,500,${B}`;
    for (const text of [open, `${open}"`, `02/12/2026,500,"note\nmore"`]) expect([text, plain(text)]).toEqual([text, { lines: [], outside: 0, problems: ['1:quote'] }]);
    expect(plain(`"02/12/2026","500","${A}"`).lines).toEqual([[1, '2026-12-02', 50_000, A]]);
  });

  it('a lone carriage return ends a line too', () => {
    expect(plain(`02/12/2026,500,${A}\r03/12/2026,500,${B}\r`).lines).toHaveLength(2);
  });

  it('the three digits an unquoted comma leaves are not called a number that Excel changed', () => {
    expect(plain('02/12/2026,1,500').problems).toEqual(['1:number']);
    expect(plain('02/12/2026,500,5123456').problems).toEqual(['1:number_changed']);
  });
});
