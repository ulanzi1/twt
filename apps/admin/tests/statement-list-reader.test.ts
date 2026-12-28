// Story 7.17 (AC3) — the browser's reader of a list. Made-up numbers. ⭐ What it mirrors is pinned to the server's own functions, loaded by path: this app must
// not depend on either package, and its compiler must not take their files in.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { dayOf, paiseOf, paymentNumberOf, readList } from '../src/modules/bank-statements/list-reader.js';

const load = async <T,>(path: string): Promise<T> => (await import(/* @vite-ignore */ resolve(dirname(fileURLToPath(import.meta.url)), '../../../packages', path))) as T;
const { savedPaymentNumber } = await load<{ savedPaymentNumber: (text: string) => string | null }>('bank-parsers/src/payment-number.ts');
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
    ['a heading row in another order', `UTR;Name;Deposit;Date\n${A};RAMESH;500;02/12/2026\n${B};SITA;1500.50;03/12/2026`, shifted(1)],
    ['a bank’s own headings: the deposits, not the withdrawals; not the value date', `Value Date\tTransaction Date\tWithdrawal\tDeposit Amount\tRef No\tBalance\n01/01/2020\t02/12/2026\t\t500\t${A}\t9\n01/01/2020\t03/12/2026\t\t1500.50\t${B}\t9`, shifted(1)],
    ['a mark at the start, blank rows and an apostrophe before the number', `\ufeffdate,amount,payment number\n\n02/12/2026,₹ 500,'${A}\n\n03/12/2026,Rs. 1500.50,0000${B}\n`, [[3, ...TWO[0]!.slice(1)], [5, ...TWO[1]!.slice(1)]]],
  ])('%s', (_name, text, lines) => {
    expect(plain(text)).toEqual({ lines, outside: 0, problems: [] });
  });

  it('a deposit with no number: an empty cell, a dash, or no such column', () => {
    expect(plain(`02/12/2026,500,\n03/12/2026,500,-`).lines.map((l) => l[3])).toEqual([null, null]);
    expect(plain(`Date,Amount\n02/12/2026,500`).lines).toEqual([[2, '2026-12-02', 50_000, null]]);
  });

  it('⛔ nothing but the three columns comes out of it', () => {
    expect(Object.keys(readList(`Date,Name,Amount,UTR,Balance\n02/12/2026,RAMESH KUMAR,500,${A},98765`, DAYS).lines[0]!).sort()).toEqual(['amountPaise', 'date', 'paymentNumber', 'row']);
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
    ['Date,Name\n02/12/2026,RAMESH', '1:columns'],
  ])('%s', (text, problem) => {
    expect(plain(text)).toEqual({ lines: [], outside: 0, problems: [problem] });
  });

  it('5,000 lines, and one more', () => {
    const text = (n: number) => Array.from({ length: n }, () => `02/12/2026,500,${A}`).join('\n');
    expect([readList(text(5_000), DAYS).tooMany, readList(text(5_001), DAYS).tooMany]).toEqual([false, true]);
  });
});

describe('LOCKSTEP with the server', () => {
  it('a payment number', () => {
    for (const text of [A, `0000${A}`, '000000000000', '0000000000000000', '1234567890123456', 'SBIN526010123456', 'sbin526010123456', 'SBINR52026120112345678', 'ABCDEFGHIJKLMNOPQRSTUV', '51234567890', '4.12E+11', '', ' ']) {
      expect([text, paymentNumberOf(text)]).toEqual([text, savedPaymentNumber(text)]);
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

describe('⛔ nothing is taken in wrongly without a word (code review of 7.17)', () => {
  const one = (text: string) => plain(text);
  it.each(['payment_number', 'Number', 'UTR_No', 'UTRNumber', 'Transaction ID', 'UPI Transaction ID', 'Txn-Id', 'Ref No.', 'RRN'])('the number column headed %s', (heading) => {
    expect(one(`date,amount,${heading}\n02/12/2026,500,${A}`).lines).toEqual([[2, '2026-12-02', 50_000, A]]);
  });

  it('the amount is the deposit’s column, not a date, a balance, a slip or a withdrawal', () => {
    for (const [headings, row] of [
      ['Deposit Date,Amount,UTR', `02/12/2026,500,${A}`],
      ['Date,Balance after credit,Amount,UTR', `02/12/2026,9000,500,${A}`],
      ['Date,Deposit Slip,Amount,UTR', `02/12/2026,77,500,${A}`],
      ['Date,Withdrawal Amount,Deposit Amount,UTR', `02/12/2026,,500,${A}`],
      ['Txn Date,Debit,Credit,UTR', `02/12/2026,,500,${A}`],
      // Two headings say "amount": the first is no deposit.
      ['Date,Balance Amount,Amount,UTR', `02/12/2026,9000,500,${A}`],
      ['Date,Withdrawal Amount,Amount Received,UTR', `02/12/2026,,500,${A}`],
      ['Date,Debit Amt,Amt,UTR', `02/12/2026,,500,${A}`],
    ]) expect([headings, one(`${headings}\n${row}`).lines]).toEqual([headings, [[2, '2026-12-02', 50_000, A]]]);
  });

  it('money that went out is never a deposit, and a comma for a point is not read', () => {
    for (const amount of ['500 Dr', '₹-500', '"Rs. -500"', '500-', '(500)', '"500,00"']) expect([amount, one(`date,amount,utr\n02/12/2026,${amount},${A}`)]).toEqual([amount, { lines: [], outside: 0, problems: ['2:amount'] }]);
    expect(one(`date,amount,dr/cr,utr\n02/12/2026,500,DR,${A}\n03/12/2026,500,CR,${B}`)).toEqual({ lines: [[3, '2026-12-03', 50_000, B]], outside: 0, problems: ['2:amount'] });
    expect(one(`date,amount,utr\n02/12/2026,"1,50,000 Cr",${A}`).lines).toEqual([[2, '2026-12-02', 15_000_000, A]]);
  });

  it('an unquoted thousands comma, a quote never closed or closed too late, and a lone carriage return', () => {
    expect(one('date,amount\n02/12/2026,1,500')).toEqual({ lines: [], outside: 0, problems: ['2:extra'] });
    expect(one(`date,amount,utr,name\n02/12/2026,1,500,${A},RAM`).problems).toEqual(['2:extra']);
    expect(one(`date,amount,utr,\n02/12/2026,500,${A},`).problems).toEqual([]); // trailing commas are no extra value
    const open = `date,amount,utr,note\n02/12/2026,500,${A},"open\n03/12/2026,500,${B},x`;
    expect(one(open)).toEqual({ lines: [], outside: 0, problems: ['2:quote'] });
    expect(one(`${open}"`)).toEqual({ lines: [], outside: 0, problems: ['2:quote'] });
    expect(one(`date,amount,utr,note\n02/12/2026,500,${A},"two\nlines of a note"`).lines).toHaveLength(1);
    expect(one(`02/12/2026,500,${A}\r03/12/2026,500,${B}\r`).lines).toHaveLength(2);
  });

  it('without headings a number further on than the third value is said, never dropped; other extra values are fine', () => {
    expect(one(`02/12/2026\t500\t\t${A}`)).toEqual({ lines: [], outside: 0, problems: ['1:number_column'] });
    expect(one(`02/12/2026,500,${A},RAMESH,9000.00`).lines).toEqual([[1, '2026-12-02', 50_000, A]]);
    expect(one('02/12/2026,500,,CASH COUNTER').lines).toEqual([[1, '2026-12-02', 50_000, null]]);
  });
});

describe('faults that the first fixes left or brought (review of the fixes)', () => {
  const row = `02/12/2026,500,${A}`;
  it('a bank’s own "Transaction ID" never wins over the UTR or the reference', () => {
    const id = '999900000001';
    for (const [headings, line] of [
      ['Date,Transaction ID,Amount,UTR', `02/12/2026,${id},500,${A}`],
      ['Date,Transaction ID,Reference No,Amount', `02/12/2026,${id},${A},500`],
      ['Date,Txn No,UTR No,Amount', `02/12/2026,S12345678,${A},500`],
      ['Date,Amount,Transaction ID', row],
    ]) expect([headings, plain(`${headings}\n${line}`).lines]).toEqual([headings, [[2, '2026-12-02', 50_000, A]]]);
  });

  it('money that went out, under any heading that says which way it went', () => {
    for (const heading of ['Debit/Credit', 'Credit/Debit', 'D/C', 'Cr/Dr Indicator', 'Dr | Cr', 'Tran Type']) {
      const word = heading === 'D/C' ? 'D' : heading === 'Debit/Credit' ? 'DEBIT' : 'DR';
      expect([heading, plain(`date,amount,${heading},utr\n02/12/2026,500,${word},${A}`).problems]).toEqual([heading, ['2:amount']]);
    }
    // Beside a column headed only "Credit (INR)" or "Deposit (Rs.)", it is not the one with the amounts.
    for (const headings of ['date,debit/credit,credit (inr),utr', 'date,d/c,deposit (rs),utr']) expect([headings, plain(`${headings}\n02/12/2026,CR,500,${A}`).lines]).toEqual([headings, [[2, '2026-12-02', 50_000, A]]]);
    // … and one such column that holds the amounts themselves is still read.
    expect(plain(`date,debit/credit,utr\n${row}`).lines).toEqual([[2, '2026-12-02', 50_000, A]]);
  });

  it('an unquoted thousands comma where a column follows the amount', () => {
    for (const [headings, line] of [
      ['date,amount,narration', '02/12/2026,1,500'],
      ['date,amount,note', '02/12/2026,12,500,'],
      ['date,amount,utr,note', '02/12/2026,1,50,000'],
      ['date,amount,dr/cr,utr', '02/12/2026,1,500.00 Cr,'],
    ]) expect([line, plain(`${headings}\n${line}`)]).toEqual([line, { lines: [], outside: 0, problems: ['2:split'] }]);
    expect(plain(`date,amount,utr\n02/12/2026,12.25,${A}`).problems).toEqual([]);
    expect(plain('date,amount,note\n02/12/2026,500,101').lines).toHaveLength(1);
    expect(plain('date;amount;note\n02/12/2026;5;100').lines).toHaveLength(1); // not a comma list
  });

  it('a quote that swallowed payments whatever column the date is in; a two-line note that ends in a date is only a note', () => {
    const swallowed = `sr,date,amount,note\n1,02/12/2026,500,"open\n2,03/12/2026,500,x\n3,04/12/2026,500,y"`;
    expect(plain(swallowed)).toEqual({ lines: [], outside: 0, problems: ['2:quote'] });
    expect(plain('date,amount,note\n02/12/2026,500,"cheque dated\n01/12/2026"').lines).toHaveLength(1);
  });
});

