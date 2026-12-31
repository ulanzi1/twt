// Which days does a file cover? — Story 7.18 (AC1, AC7; `2026-12-31-745` DL2). ⛔ Made-up files: the seven ways of printing a period are those seen in BigDev's
// samples, every date and number is invented.
import { describe, expect, it } from 'vitest';

import { coveredDays } from '../src/days.js';
import { checkListAgainstFile, readStatementFile, type FileDays, type StatementFileReading } from '../src/index.js';
import { atOnce } from '../src/turns.js';
import type { TableRow } from '../src/cells.js';
import { CSV_HEADINGS, PAYMENTS, WRAPS_BELOW, csv, csvFile, csvRows, excelDate, excelRows, pdf, pdfFile, pdfWithoutHeadings, utf8, workbook, type Payment } from './support/files.js';

const CONTEXT = { bankName: 'Example Bank', addedOn: '2026-12-17', window: { startInclusive: '2026-12-01', endInclusive: '2026-12-15' } };
const read = (bytes: Uint8Array, addedOn = CONTEXT.addedOn): Promise<StatementFileReading> => readStatementFile({ bytes, context: { ...CONTEXT, addedOn } });
const daysOf = async (bytes: Uint8Array, addedOn?: string): Promise<FileDays | null> => {
  const reading = await read(bytes, addedOn);
  if (reading.outcome !== 'read') throw new Error(JSON.stringify(reading));
  return reading.days;
};
/** A CSV with these rows above its headings. ⭐ Its lines stand on 2 to 14 December. */
const withHead = (head: readonly (readonly string[])[], payments: readonly Payment[] = PAYMENTS, date?: (iso: string) => string): Uint8Array =>
  utf8(csv([...head, CSV_HEADINGS, ...csvRows(payments, date)]));
const BY_LINES = { from: '2026-12-02', to: '2026-12-14', printed: false };
const PRINTED = { from: '2026-12-01', to: '2026-12-16', printed: true };

describe('the period that the bank prints above the headings', () => {
  it.each<[string, readonly string[]]>([
    ['for the period (From : D To : D)', ['Statement of Account for the period (From : 01-12-2026 To : 16-12-2026)']],
    ['From D To D', ['From 01/12/2026 To 16/12/2026']],
    ['Date from D to D', ['Transaction Date from 01/12/2026 to 16/12/2026']],
    ['Statement From : D to D', ['Statement From : 01-12-2026 to 16-12-2026']],
    ['For period: D - D', ['For period: 01/12/2026 - 16/12/2026']],
    ['… over four cells', ['From', '01/12/2026', 'To', '16/12/2026']],
    ['… over three', ['Statement Period', '01 Dec 2026', '16 Dec 2026']],
    ['… with "Date" beside each', ['From Date : 01/Dec/2026', 'To Date : 16/Dec/2026']],
    ['… with the time', ['Period: 01/12/2026 00:00:00 to 16/12/2026 23:59:59']],
    // The fifth dated line of `2026-12-31-745`: two more forms of the samples.
    ['Statement of … (D to D)', ['STATEMENT OF SAVINGS ACCOUNT NO 30918273645 (01-12-2026 TO 16-12-2026)']],
    ['… over three cells', ['Account Statement', '01/12/2026', 'to 16/12/2026']],
    ['the month’s name first', ['Statement of Savings Account. Your lines for the period December 1, 2026 - December 16, 2026']],
    ['… short, without the comma', ['From Dec 01 2026 To Dec 16 2026']],
    ['… and "Statement"', ['Statement: Dec. 1, 2026 to Dec. 16, 2026']],
    ['"from … till …"', ['From 01/12/2026 till 16/12/2026']],
  ])('%s', async (_name, row) => {
    expect(await daysOf(withHead([['EXAMPLE BANK'], row, ['']]))).toEqual(PRINTED);
  });

  it('none printed: the first and the last line, a withdrawal too', async () => {
    expect(await daysOf(csvFile(csvRows()))).toEqual(BY_LINES);
    const last: Payment = { date: '2026-12-15', text: 'ATM WDL PATNA', amount: -100 };
    expect(await daysOf(csvFile(csvRows([...PAYMENTS, last])))).toEqual({ ...BY_LINES, to: '2026-12-15' });
  });

  it('⛔ a date range in a payment line, below the headings, is none', async () => {
    const interest: Payment = { date: '2026-12-14', text: 'INTEREST FOR THE PERIOD FROM 01/09/2026 TO 30/11/2026', amount: 12.25 };
    expect(await daysOf(csvFile(csvRows([...PAYMENTS, interest])))).toEqual(BY_LINES);
    expect(await daysOf(withHead([['From 01/12/2026 To 16/12/2026']], [...PAYMENTS, interest]))).toEqual(PRINTED);
  });

  it('⛔ nor one below the headings that stands in a row of its own, though the lines bear it out', async () => {
    const own = ['Statement period: 01/12/2026 to 16/12/2026'];
    expect(await daysOf(csvFile([...csvRows(), own]))).toEqual(BY_LINES);
    expect(await daysOf(withHead([own]))).toEqual(PRINTED);
  });

  it.each<[string, readonly (readonly string[])[]]>([
    ['two different ones', [['From 01/12/2026 To 16/12/2026'], ['Statement period: 01/11/2026 to 16/12/2026']]],
    ['the first day after the second', [['From 16/12/2026 To 01/12/2026']]],
    ['three dates in the row', [['Printed 16/12/2026, period 01/12/2026 to 16/12/2026']]],
    ['two dates that no word calls a period', [['Opened 01/12/2026', 'Printed 16/12/2026'], ['01/12/2026 to 16/12/2026']]],
    ['"statement" with a dash, or with nothing, between the dates', [['Statement 01/12/2026 - 16/12/2026'], ['Statement 01/12/2026 16/12/2026']]],
    ['"statement" with "till" or "up to": only "to" says a period after it', [['Statement 01/12/2026 till 16/12/2026'], ['Statement of Account 01/12/2026 up to 16/12/2026']]],
    ['"statement" only after the dates', [['01/12/2026 to 16/12/2026, see the statement']]],
    ['"statement" inside another word', [['Restatement 01/12/2026 to 16/12/2026']]],
    ['a month-first day that does not exist', [['For the period November 31, 2026 - December 16, 2026']]],
    ['a third date, written month first', [['Printed December 16, 2026, period 01/12/2026 to 16/12/2026']]],
    ['"from" without "to"', [['Customer from 01/12/2026', 'Printed 16/12/2026']]],
    ['"period" beside two dates with other words between', [['Period: monthly. Opened 01/12/2026, nominee added 16/12/2026']]],
    ['a paragraph', [[`${'Terms and conditions. '.repeat(60)} for the period 01/12/2026 to 16/12/2026`]]],
    ['more than 366 days', [['From 01/12/2025 To 16/12/2026']]],
    ['a day that does not exist', [['From 31/11/2026 To 16/12/2026']]],
  ])('⛔ not believed: %s', async (_name, head) => {
    expect(await daysOf(withHead(head))).toEqual(BY_LINES);
  });

  it('the same period twice is one', async () => {
    expect(await daysOf(withHead([['From 01/12/2026 To 16/12/2026'], ['Statement period: 01-12-2026 to 16-12-2026']]))).toEqual(PRINTED);
  });
});

describe('the lines bear the period out', () => {
  it('a line ONE day outside widens it; two days outside, and it is not believed', async () => {
    expect(await daysOf(withHead([['From 01/12/2026 To 13/12/2026']]))).toEqual({ from: '2026-12-01', to: '2026-12-14', printed: true });
    expect(await daysOf(withHead([['From 03/12/2026 To 16/12/2026']]))).toEqual({ from: '2026-12-02', to: '2026-12-16', printed: true });
    expect(await daysOf(withHead([['From 01/12/2026 To 12/12/2026']]))).toEqual(BY_LINES);
    expect(await daysOf(withHead([['From 04/12/2026 To 16/12/2026']]))).toEqual(BY_LINES);
  });

  it('⛔ written month first: December, read as January to May', async () => {
    const few = PAYMENTS.slice(0, 4); // 2 to 5 December
    const file = workbook({ S: [['From 12/01/2026 To 12/05/2026'], CSV_HEADINGS, ...excelRows(few)] });
    expect(await daysOf(file)).toEqual({ from: '2026-12-02', to: '2026-12-05', printed: false });
  });

  it('⛔ written month first, and the lines stand inside BOTH readings: the wider one is not believed', async () => {
    const few = PAYMENTS.slice(0, 4); // 2 to 5 December; "1 to 12 December", written month first, reads day first as January to December
    expect(await daysOf(withHead([['From 12/01/2026 To 12/12/2026']], few))).toEqual({ from: '2026-12-02', to: '2026-12-05', printed: false });
  });

  it('⭐ a period that would be shorter month first is believed where the lines bear out only the day-first reading', async () => {
    const february = PAYMENTS.slice(0, 3).map((p) => ({ ...p, date: p.date.replace('-12-', '-02-') })); // 10 January to 10 March; month first: 1 to 3 October
    expect(await daysOf(withHead([['From 10/01/2026 To 10/03/2026']], february))).toEqual({ from: '2026-01-10', to: '2026-03-10', printed: true });
  });

  it('⛔ a last day after the day the file was added: the last line instead; the first day may still be believed', async () => {
    expect(await daysOf(withHead([['From 01/12/2026 To 31/12/2026']]))).toEqual({ from: '2026-12-01', to: '2026-12-14', printed: true });
    expect(await daysOf(withHead([['From 01/12/2026 To 16/12/2026']]), '2026-12-16')).toEqual(PRINTED); // that day itself is
  });

  it('Excel’s own dates', async () => {
    const file = workbook({ S: [['EXAMPLE BANK'], ['From', excelDate('2026-12-01'), 'To', excelDate('2026-12-16')], CSV_HEADINGS, ...excelRows()] });
    expect(await daysOf(file)).toEqual(PRINTED);
  });
});

describe('a quiet account: no line at all', () => {
  const quiet = (...head: string[]): Uint8Array => withHead(head.map((h) => [h]), []);
  it('the printed period is all there is', async () => {
    expect(await read(quiet('Statement From : 01-12-2026 to 16-12-2026'))).toMatchObject({ outcome: 'read', entries: [], days: PRINTED });
    expect(await read(quiet('From 01/12/2026 To 10/12/2026'))).toMatchObject({ days: { from: '2026-12-01', to: '2026-12-10', printed: true } }); // month first it would be longer
  });
  it('none: `null`. ⛔ Nor one that ends after the day the file was added, nor one that is shorter month first', async () => {
    expect(await read(quiet('EXAMPLE BANK'))).toMatchObject({ outcome: 'read', days: null });
    expect(await read(quiet('From 01/12/2026 To 31/12/2026'))).toMatchObject({ days: null });
    expect(await read(quiet('From 12/01/2026 To 12/05/2026'))).toMatchObject({ days: null });
  });
  it('⭐ the check of a list says the same days, so that nobody has to enter them (AC7)', async () => {
    const check = (bytes: Uint8Array) => checkListAgainstFile({ bytes, lines: [], entered: [], context: CONTEXT });
    expect(await check(quiet('Statement From : 01-12-2026 to 16-12-2026'))).toEqual({ outcome: 'agrees', doubts: [], days: PRINTED, password: null });
    expect(await check(quiet('EXAMPLE BANK'))).toEqual({ outcome: 'agrees', doubts: [], days: null, password: null });
  });
});

describe('a PDF', () => {
  const head = [{ x: 120, y: 790, text: 'Statement From : 01/12/2026' }, { x: 300, y: 790, text: 'To : 16/12/2026' }];
  it('with headings: above them on the first page', async () => {
    expect(await daysOf(pdfFile(PAYMENTS, { ...WRAPS_BELOW, head }))).toEqual(PRINTED);
    expect(await daysOf(pdfFile(PAYMENTS, WRAPS_BELOW))).toEqual(BY_LINES);
  });

  it('⭐ whose headings cannot be read: the page’s head is kept beside the rows (F18), and a page before it too', async () => {
    const mixed = PAYMENTS.map((p): Payment => (p.amount === -120.5 ? { ...p, amount: -120 } : p));
    const pages = pdfWithoutHeadings(mixed); // prints "Statement From : 01-12-2026 to 31-12-2026"
    const printed = { from: '2026-12-01', to: '2026-12-31', printed: true };
    expect(await daysOf(pdf(pages), '2026-12-31')).toEqual(printed);
    const without = pages.map((page) => page.filter((w) => !w.text.startsWith('Statement From')));
    expect(await daysOf(pdf(without), '2026-12-31')).toEqual(BY_LINES);
    const cover = [{ x: 60, y: 700, text: 'EXAMPLE BANK' }, { x: 60, y: 600, text: 'For the period 01/12/2026 to 31/12/2026' }];
    expect(await daysOf(pdf([cover, ...without]), '2026-12-31')).toEqual(printed);
    // ⛔ The head is not put into the rows: every line keeps its id (F19).
    const ids = async (bytes: Uint8Array): Promise<string[]> => {
      const reading = await read(bytes, '2026-12-31');
      return reading.outcome === 'read' ? reading.entries.map((e) => e.entry_id) : [];
    };
    expect(await ids(pdf(pages))).toEqual(await ids(pdf(without)));
    expect(await ids(pdf(pages))).toHaveLength(mixed.length);
  });
});

it('⭐ takes turns over a long head and over many lines (7.27)', () => {
  const steps = (head: number, lines: number): number => {
    const work = coveredDays(Array.from({ length: head }, (): TableRow => ({ cells: ['words'] })), Array.from({ length: lines }, () => ({ date: { iso: '2026-12-02' } })), '2026-12-17');
    let count = 0;
    while (work.next().done !== true) count += 1;
    return count;
  };
  expect(steps(6_400, 0)).toBe(100);
  expect(steps(0, 25_600)).toBe(100);
  expect(atOnce(coveredDays([], [], '2026-12-17'))).toBeNull();
});
