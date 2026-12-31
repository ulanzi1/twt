// Does a list agree with the bank's own file? — Story 7.17 (AC4; `2026-12-27-690`). Made-up files. ⭐ The files here are ones `readStatementFile`
// could NOT prove: that is the only time a list exists.
import { describe, expect, it } from 'vitest';

import { checkListAgainstFile, readStatementFile, savedPaymentNumber, statementFileEnding, statementPasswordFor, type ListCheck, type ListedDeposit } from '../src/index.js';
import { paymentsWithoutNumber } from '../src/check-list.js';
import { numbersPrinted } from '../src/payment-number.js';
import { withNear, type RowWithText } from '../src/pdf-rows.js';
import type { Line } from '../src/prove.js';
import { atOnce } from '../src/turns.js';
import {
  CSV_HEADINGS, PAYMENTS, WRAPS_ABOVE, WRAPS_BELOW, csv, csvFile, csvRows, excelRows, lockExcel, lockOldExcel, pdf, pdfFile, pdfPages, pdfWithoutHeadings, utf8, workbook,
  type Payment, type PdfShape, type Placed,
} from './support/files.js';

const CONTEXT = { bankName: 'Example Bank', addedOn: '2026-12-31', window: { startInclusive: '2026-12-01', endInclusive: '2026-12-31' } };
const day = (n: number): string => `2026-12-${String(n).padStart(2, '0')}`;
const upi = (n: number): string => `5${String(10_000_000_000 + n * 7_919)}`;
/** Thirty payments, ten of them on one day, a withdrawal here and there; all deposits are the same amount, as in a real drive. */
const MANY: readonly Payment[] = Array.from({ length: 30 }, (_, i) => ({
  date: day(i < 10 ? 2 : i),
  ...(i % 7 === 6 ? { text: `UPI/DR/${upi(i)}/SHOP ${String.fromCharCode(65 + i)}/YESB/milk`, amount: -100 } : { text: `UPI/CR/${upi(i)}/MEMBER ${String.fromCharCode(65 + i)}/SBIN/note`, amount: 500 }),
}));
const listOf = (payments: readonly Payment[]): ListedDeposit[] =>
  payments.filter((p) => p.amount > 0).map((p) => ({ date: p.date, paise: Math.round(p.amount * 100), number: /\d{12}/.exec(p.text)?.[0] ?? null }));
const check = (bytes: Uint8Array, lines: readonly ListedDeposit[], more: { entered?: readonly string[]; passwords?: readonly string[]; context?: Partial<typeof CONTEXT> } = {}): Promise<ListCheck> =>
  checkListAgainstFile({
    bytes, lines, entered: more.entered ?? [], context: { ...CONTEXT, ...more.context },
    ...(more.passwords ? { passwords: async () => more.passwords! } : {}),
  });
const isUnread = async (bytes: Uint8Array): Promise<void> => expect(await readStatementFile({ bytes, context: CONTEXT })).toMatchObject({ outcome: 'not_proved' });
const FINE = { outcome: 'agrees', doubts: [], days: { from: day(2), to: day(29), printed: false }, password: null };
/** Two of the files print "Statement From : 01/12/2026 To : 31/12/2026" above their payments (Story 7.18). */
const FINE_PRINTED = { ...FINE, days: { from: day(1), to: day(31), printed: true } };
/** Numbers off their lines, and no reference column: the shape of the Axis, Canara and ICICI PDFs. */
const ABOVE: PdfShape = { ...WRAPS_ABOVE, refColumn: false, perPage: 9 };
const BELOW: PdfShape = { ...WRAPS_BELOW, refColumn: false, perPage: 9 };
const cell = (lines: readonly ListedDeposit[], i: number, change: Partial<ListedDeposit>): ListedDeposit[] => lines.map((l, k) => (k === i ? { ...l, ...change } : l));

describe('the right list agrees with a file whose numbers stand off their lines', () => {
  it.each<[string, () => Uint8Array]>([
    ['above', () => pdfFile(MANY, ABOVE)],
    ['below', () => pdfFile(MANY, BELOW)],
    ['a number broken over the line', () => pdfFile(MANY, { perPage: 9, wrap: (t) => ({ lines: [t.slice(0, 11), t.slice(11)], on: 0 }) })],
    ['the headings once, under a page head', () => pdfFile(MANY, { ...BELOW, headingsOnce: true, head: [{ x: 40, y: 790, text: 'Statement From : 01/12/2026' }, { x: 300, y: 790, text: 'To : 31/12/2026' }] })],
    ['headings on two lines and tall letters across', () => pdfFile(MANY, { ...ABOVE, tallHeadings: true, watermark: true })],
    ['headings as shapes, and gaps that show no block', () => pdf(pdfWithoutHeadings(MANY, { gap: 9 }))],
  ])('%s', async (_name, file) => {
    const bytes = file();
    await isUnread(bytes);
    const fine = _name === 'the headings once, under a page head' || _name === 'headings as shapes, and gaps that show no block' ? FINE_PRINTED : FINE;
    expect(await check(bytes, listOf(MANY), { entered: listOf(MANY).map((l) => l.number!) })).toEqual(fine);
    expect(await check(bytes, [...listOf(MANY)].reverse())).toEqual(fine); // in any order
  });

  it('a text that runs over the page break, under the next page’s head', async () => {
    const pages = pdfPages(MANY, BELOW);
    const moved = pages[0]!.filter((w) => w.x === 130).at(-1)!;
    const split = [pages[0]!.filter((w) => w !== moved), [...pages[1]!, { ...moved, y: 765 }], ...pages.slice(2)];
    await isUnread(pdf(split));
    expect(await check(pdf(split), listOf(MANY))).toEqual(FINE);
  });

  it('a CSV with a UPI line that shows no number: the list says so too', async () => {
    const payments = PAYMENTS.map((p, i) => (i === 0 ? { ...p, text: 'UPI/CR/RAMESH KUMAR' } : p));
    const bytes = csvFile(csvRows(payments));
    await isUnread(bytes);
    expect(await check(bytes, listOf(payments))).toMatchObject({ outcome: 'agrees', doubts: [], days: { from: day(2), to: day(14) } });
  });

  it('only the drive’s days are compared, and only money in that was not reversed', async () => {
    const window = { startInclusive: day(3), endInclusive: day(12) };
    const own = listOf(MANY).filter((l) => l.date >= day(3) && l.date <= day(12));
    expect(await check(pdfFile(MANY, BELOW), own, { context: { window } })).toEqual(FINE); // the days are the FILE's
    expect(await check(pdfFile(MANY, BELOW), listOf(MANY), { context: { window } })).toMatchObject({ outcome: 'disagrees', missing: [] });
    // Canara prints a payment that came back as a negative withdrawal.
    const rows = csvRows(PAYMENTS.map((p, i) => (i === 0 ? { ...p, text: 'UPI/CR/NO NUMBER' } : p)));
    [rows[7]![3], rows[7]![4]] = ['-500.00', ''];
    const list = listOf(PAYMENTS).slice(0, -1);
    expect(await check(csvFile(rows), cell(list, 0, { number: null }))).toMatchObject({ outcome: 'agrees', doubts: [] });
  });
});

describe('dates and amounts: the balance proves them, so there is no way round', () => {
  const file = pdfFile(MANY, BELOW);
  const list = listOf(MANY);
  it('one deposit left out; one added; a wrong amount and a wrong date show as one of each', async () => {
    expect(await check(file, list.slice(1))).toEqual({ outcome: 'disagrees', missing: [{ date: day(2), paise: 50_000 }], added: [], password: null });
    expect(await check(file, [...list, { date: day(5), paise: 50_000, number: null }])).toEqual({ outcome: 'disagrees', missing: [], added: [list.length], password: null });
    expect(await check(file, cell(list, 12, { paise: 50_001 }))).toEqual({ outcome: 'disagrees', missing: [{ date: list[12]!.date, paise: 50_000 }], added: [12], password: null });
    expect(await check(file, cell(list, 12, { date: day(28) }))).toMatchObject({ missing: [{ date: list[12]!.date }] });
  });
  it('a withdrawal in the list is a deposit too many; an empty list misses them all', async () => {
    expect(await check(file, [...list, { date: day(2), paise: 10_000, number: upi(6) }])).toMatchObject({ outcome: 'disagrees', added: [list.length] });
    expect(await check(file, [])).toMatchObject({ outcome: 'disagrees', missing: { length: list.length } });
  });
});

describe('the numbers', () => {
  const file = pdfFile(MANY, BELOW);
  const list = listOf(MANY);
  const doubts = async (lines: readonly ListedDeposit[], entered: readonly string[] = [], bytes = file) => {
    const got = await check(bytes, lines, { entered });
    if (got.outcome !== 'agrees') throw new Error(JSON.stringify(got));
    return got.doubts.map((d) => `${d.code}@${d.line}`);
  };
  it('one digit changed: not beside its deposit', async () => {
    expect(await doubts(cell(list, 15, { number: list[15]!.number!.replace(/.$/, (c) => String((Number(c) + 1) % 10)) }))).toEqual(['number_not_beside@15']);
  });
  it('two deposits of one day and one amount with their numbers swapped: both members are confirmed either way', async () => {
    expect(await doubts(cell(cell(list, 0, { number: list[1]!.number }), 1, { number: list[0]!.number }))).toEqual([]);
  });
  it('a number of another day’s deposit is not beside this one', async () => {
    expect(await doubts(cell(cell(list, 9, { number: list[20]!.number }), 20, { number: list[9]!.number }))).toEqual(['number_not_beside@9', 'number_not_beside@20']);
  });
  it('⭐ the withdrawal’s number next to the deposit: only what a member entered shows it, and the answer never says the number', async () => {
    const at = list.findIndex((l) => l.number === upi(7)); // the payment after the withdrawal, whose text runs on below its own line
    const taken = cell(list, at, { number: upi(6) });
    expect(await doubts(taken)).toEqual([]); // printed next to it: nothing shows it yet
    const got = await check(file, taken, { entered: [upi(1), upi(7)] });
    expect(got).toMatchObject({ outcome: 'agrees', doubts: [{ code: 'number_left_out', line: at, date: day(2) }] });
    expect(JSON.stringify(got)).not.toContain(upi(7));
  });
  it('a number that a member entered and that the file does not print, or prints only outside the drive’s days, is no doubt', async () => {
    const window = { startInclusive: day(2), endInclusive: day(20) };
    const own = list.filter((l) => l.date <= day(20));
    expect(await check(file, own, { entered: ['599999999999', upi(25)], context: { window } })).toEqual(FINE);
  });
  it('a number on the payment’s own line, and none in the list; off its line that cannot be asked', async () => {
    const oneLine = pdfFile(PAYMENTS.map((p, i) => (i === 3 ? { ...p, text: 'UPI/CR/NO NUMBER' } : p)), { wrap: (t) => ({ lines: [t], on: 0 }) });
    const own = cell(listOf(PAYMENTS), 2, { number: null });
    expect(await doubts(own, [], oneLine)).toEqual([]);
    expect(await doubts(cell(own, 1, { number: null }), [], oneLine)).toEqual(['number_missing@1']);
    expect(await doubts(cell(list, 15, { number: null }))).toEqual([]);
    expect(await doubts(cell(list, 15, { number: null }), [list[15]!.number!])).toEqual(['number_left_out@15']);
  });
  it('one number on two lines', async () => {
    expect(await doubts(cell(list, 1, { number: list[0]!.number }))).toEqual(['number_twice@0', 'number_twice@1']); // printed between the two
    expect(await doubts(cell(list, 20, { number: list[0]!.number }))).toEqual(['number_twice@0', 'number_not_beside@20', 'number_twice@20']);
  });

  it('⛔ paired off, never "the first that fits": a line must not take the only deposit that another has', async () => {
    // A stands beside both deposits, B beside the first alone. Whoever gives A the first deposit has nothing left for B.
    const payments: Payment[] = [{ date: day(3), text: 'NEFT TRANSFER', amount: 500 }, { date: day(3), text: 'NEFT TRANSFER', amount: 500 }];
    const pages = pdfPages(payments, { wrap: (t) => ({ lines: [t], on: 0 }) });
    const [first, second] = pages[0]!.filter((w) => w.text === 'NEFT TRANSFER').map((w) => w.y) as [number, number];
    pages[0]!.push({ x: 130, y: first + 10, text: '512345678902' }, { x: 130, y: (first + second) / 2, text: '512345678901', size: 6 });
    const line = (number: string): ListedDeposit => ({ date: day(3), paise: 50_000, number });
    for (const lines of [[line('512345678901'), line('512345678902')], [line('512345678902'), line('512345678901')]]) expect(await doubts(lines, [], pdf(pages))).toEqual([]);
    expect(await doubts([line('512345678902'), line('512345678903')], [], pdf(pages))).toEqual(['number_not_beside@1']);
  });

  it('⭐ a deposit’s own number comes first; a neighbour’s never quietly stands for a deposit whose own line prints another', async () => {
    // Two deposits of one day and one amount. The first prints no number; between them stands A; the second's own line prints A, or C.
    const two = (own: string): Uint8Array => {
      const pages = pdfPages([{ date: day(3), text: 'CASH COUNTER', amount: 500 }, { date: day(3), text: `UPI/CR/${own}`, amount: 500 }], { wrap: (t) => ({ lines: [t], on: 0 }) });
      const y = pages[0]!.find((w) => w.text === 'CASH COUNTER')!.y;
      pages[0]!.push({ x: 130, y: y - 7.5, text: '512345678901', size: 6 });
      return pdf(pages);
    };
    const lines: ListedDeposit[] = [{ date: day(3), paise: 50_000, number: '512345678901' }, { date: day(3), paise: 50_000, number: null }];
    expect(await doubts(lines, [], two('512345678901'))).toEqual([]);
    expect(await doubts(lines, [], two('512345678903'))).toEqual(['number_missing@1']);
  });

  it('⛔ a line with money of its own (a totals row) is no text of the payment above it', async () => {
    const total = (sign: 1 | -1): string => (MANY.reduce((n, p) => n + (p.amount * sign > 0 ? Math.abs(p.amount) : 0), 0)).toFixed(2);
    const footer = (text: string): Placed[] => [{ x: 130, y: 100, text }, { x: 580, y: 100, text: total(-1) }, { x: 650, y: 100, text: total(1) }];
    const last = list.length - 1;
    const file = pdfFile(MANY, { ...BELOW, footer: footer('TOTAL 512345678999') });
    expect(await doubts(list, [], file)).toEqual([]);
    expect(await doubts(cell(list, last, { number: '512345678999' }), [], file)).toEqual([`number_not_beside@${last}`]);
  });

  it('⭐ text ON the next payment’s line is the next payment’s: it is not beside this one', async () => {
    const payments: Payment[] = [{ date: day(3), text: 'NEFT TRANSFER', amount: 500 }, { date: day(4), text: 'NEFT TRANSFER', amount: 600 }];
    const pages = pdfPages(payments, { wrap: (t) => ({ lines: [t], on: 0 }) });
    const y = pages[0]!.filter((w) => w.text === 'NEFT TRANSFER')[1]!.y;
    const at = (over: number): Placed[] => [...pages[0]!.map((w) => (w.y === y ? { ...w, y: y - 30 } : w)), { x: 200, y: y - 30 + over, text: '512345678901' }];
    const first: ListedDeposit[] = [{ date: day(3), paise: 50_000, number: '512345678901' }, { date: day(4), paise: 60_000, number: null }];
    expect(await doubts(first, [], pdf([at(4)]))).toEqual(['number_not_beside@0', 'number_missing@1']);
    expect(await doubts(first, [], pdf([at(12)]))).toEqual([]);
  });

  it('HDFC’s padded number, printed off its payment’s line: found as the twelve digits', async () => {
    const payments: Payment[] = [{ date: day(3), text: 'UPI/CR/MEMBER', amount: 500 }, { date: day(4), text: 'UPI/CR/OTHER', amount: 600 }];
    const padded = pdfFile(payments, { wrap: (t) => ({ lines: t.endsWith('MEMBER') ? [t, '0000512345678901'] : [t], on: 0 }) });
    const lines: ListedDeposit[] = [{ date: day(3), paise: 50_000, number: '512345678901' }, { date: day(4), paise: 60_000, number: null }];
    expect(await doubts(lines, ['512345678901'], padded)).toEqual([]);
  });

  it('⭐ the number right after the channel word is the payment’s: a bank’s own id or an account number on the line is a doubt (-693)', async () => {
    // A bank that prints its own id in the reference column, on every line that came by UPI or IMPS.
    const payments = PAYMENTS.map((p, i) => (/^(?:UPI|IMPS)/.test(p.text) ? { ...p, ref: `9${String(i).padStart(11, '0')}` } : p));
    const bytes = csvFile(csvRows(payments));
    await isUnread(bytes);
    const right = listOf(payments);
    expect(await doubts(right, [], bytes)).toEqual([]);
    const ids = right.map((l, i) => ({ ...l, number: l.number === null ? null : payments.filter((p) => p.amount > 0)[i]!.ref! }));
    expect(ids.filter((l) => l.number !== null)).toHaveLength(4);
    expect(await doubts(ids, [], bytes)).toEqual(['number_differs@0', 'number_differs@1', 'number_differs@2', 'number_differs@4']);
  });

  it('⛔ a deposit whose own line prints a number takes no neighbour’s, with a channel word or without one', async () => {
    for (const text of ['UPI/CR/512345678902', 'BY TRANSFER 512345678902']) {
      const payments: Payment[] = [{ date: day(3), text, amount: 500 }, { date: day(3), text: 'UPI/DR/SHOP', amount: -10 }];
      const pages = pdfPages(payments, { wrap: (t) => ({ lines: [t], on: 0 }) });
      const y = pages[0]!.find((w) => w.text === text)!.y;
      pages[0]!.push({ x: 130, y: y - 10, text: '512345678909', size: 6 });
      const line = (number: string): ListedDeposit[] => [{ date: day(3), paise: 50_000, number }];
      expect(await doubts(line('512345678902'), [], pdf(pages))).toEqual([]);
      expect(await doubts(line('512345678909'), [], pdf(pages))).toEqual(['number_differs@0']);
    }
  });

  it('⛔ the search for a pairing never moves a deposit off its own number onto the one beside it', async () => {
    // The second deposit prints X, and Y stands below it. The first prints none, and X stands above the second.
    const payments: Payment[] = [{ date: day(3), text: 'CASH COUNTER', amount: 500 }, { date: day(3), text: 'BY 512345678901', amount: 500 }];
    const pages = pdfPages(payments, { wrap: (t) => ({ lines: [t], on: 0 }) });
    const [first, second] = ['CASH COUNTER', 'BY 512345678901'].map((t) => pages[0]!.find((w) => w.text === t)!.y) as [number, number];
    pages[0]!.push({ x: 130, y: (first + second) / 2, text: '512345678901', size: 6 }, { x: 130, y: second - 10, text: '512345678909', size: 6 });
    const line = (number: string): ListedDeposit => ({ date: day(3), paise: 50_000, number });
    expect(await doubts([line('512345678901'), line('512345678909')], [], pdf(pages))).toEqual(['number_differs@1']);
  });

  it('a narrow reference column: every number broken over two lines, between other payments’ fragments', async () => {
    const payments: Payment[] = Array.from({ length: 5 }, (_, i) => ({ date: day(i + 2), text: 'BY TRANSFER', amount: 500 }));
    const lines: ListedDeposit[] = payments.map((p, i) => ({ date: p.date, paise: 50_000, number: upi(i) }));
    let at = 0;
    const [page] = pdfPages(payments, { refColumn: true, wrap: () => ({ lines: ['BY TRANSFER', 'MEMBER'], on: 0 }) });
    const broken = page!.flatMap((w) => {
      if (w.x !== 450 || !/^\d/.test(w.text)) return [w];
      const n = upi(at++);
      return [{ ...w, text: n.slice(0, 8) }, { ...w, y: w.y - 10, text: n.slice(8) }];
    });
    expect(at).toBe(5);
    expect(await doubts(lines, lines.map((l) => l.number!), pdf([broken]))).toEqual([]);
  });

  it('⭐ a CSV with the number on a row of its own under its payment; after a blank row nothing is beside', async () => {
    const payments: Payment[] = [{ date: day(2), text: 'UPI/CR/MEMBER A', amount: 500 }, { date: day(3), text: 'UPI/CR/MEMBER B', amount: 500 }];
    const [a, b] = csvRows(payments);
    const under = (text: string): string[] => ['', text, '', '', '', ''];
    const bytes = csvFile([a!, under('512345678901/SBIN'), b!, under('512345678902/PUNB'), under(''), under('Customer ID 512345600000')]);
    await isUnread(bytes);
    const line = (n: number, number: string | null): ListedDeposit => ({ date: day(n), paise: 50_000, number });
    expect(await doubts([line(2, '512345678901'), line(3, '512345678902')], [], bytes)).toEqual([]);
    expect(await doubts([line(2, null), line(3, null)], ['512345678901', '512345678902'], bytes)).toEqual(['number_left_out@0', 'number_left_out@1']);
    expect(await doubts([line(2, '512345678901'), line(3, '512345600000')], [], bytes)).toEqual(['number_not_beside@1']);
  });

  it('⛔ a bank’s own 16-character id under a heading nobody knows binds nothing on a UPI line (Story 7.24, F12); on a NEFT line it is the line’s number', async () => {
    const headings = ['Txn Date', 'Info', ...CSV_HEADINGS.slice(1)];
    const bytesOf = (channel: string, below: readonly string[]): Uint8Array =>
      csvFile(csvRows([2, 3].map((n) => ({ date: day(n), text: `${channel}/CR/MEMBER`, amount: 500 }))).flatMap((row, i) => [
        [row[0]!, `TXN000001234567${i}`, ...row.slice(1)], ['', '', below[i]!, '', '', '', ''],
      ]), headings);
    const line = (n: number, number: string): ListedDeposit => ({ date: day(n), paise: 50_000, number });
    const upiFile = bytesOf('UPI', ['512345678901/SBIN', '512345678902/PUNB']);
    await isUnread(upiFile);
    expect(await doubts([line(2, '512345678901'), line(3, '512345678902')], [], upiFile)).toEqual([]);
    const neftFile = bytesOf('NEFT', ['ABCDE12345678901', 'ABCDE12345678902']);
    expect(await doubts([line(2, 'TXN0000012345670'), line(3, 'TXN0000012345671')], [], neftFile)).toEqual([]);
    expect(await doubts([line(2, 'ABCDE12345678901'), line(3, 'TXN0000012345671')], [], neftFile)).toEqual(['number_differs@0']);
  });

  it('a page’s foot is not beside a payment, though it holds a number: with headings and without', async () => {
    const foot: Placed = { x: 130, y: 40, text: 'Customer ID 512345600000' };
    const last = list.length - 1;
    const onEvery = (pages: Placed[][]): Uint8Array => pdf(pages.map((page) => [...page, foot]));
    for (const bytes of [onEvery(pdfPages(MANY, BELOW)), onEvery(pdfWithoutHeadings(MANY, { gap: 9 }))]) {
      await isUnread(bytes);
      expect(await doubts(list, [], bytes)).toEqual([]);
      expect(await doubts(cell(list, last, { number: '512345600000' }), [], bytes)).toEqual([`number_not_beside@${last}`]);
    }
  });

  it('⛔ the short tails of numbers broken over two lines, at one height on two pages, are no page foot', async () => {
    const payments: Payment[] = Array.from({ length: 8 }, (_, i) => ({ date: day(i + 2), text: `UPI/CR/${upi(i)}`, amount: 500 }));
    const bytes = pdfFile(payments, { perPage: 4, wrap: (t) => ({ lines: [t.slice(0, -3), t.slice(-3)], on: 0 }) });
    const lines: ListedDeposit[] = payments.map((p, i) => ({ date: p.date, paise: 50_000, number: upi(i) }));
    expect(await doubts(lines, lines.map((l) => l.number!), bytes)).toEqual([]);
  });

  it('a number on a withdrawal’s OWN line is never one left out', async () => {
    const oneLine = pdfFile(MANY, { perPage: 9, refColumn: false, wrap: (t) => ({ lines: [t], on: 0 }) });
    expect(await doubts(list, [upi(6), upi(13)], oneLine)).toEqual([]);
  });

  it('⛔ a line that shows only a mobile number binds nothing: the number on the next row is the payment’s', async () => {
    for (const text of ['UPI/919876543210/NAME', 'UPI/CR/919876543210/NAME']) {
      const pages = pdfPages([{ date: day(3), text, amount: 500 }], { wrap: (w) => ({ lines: [w], on: 0 }) });
      const y = pages[0]!.find((w) => w.text === text)!.y;
      pages[0]!.push({ x: 130, y: y - 10, text: '512345678901', size: 6 });
      expect(await doubts([{ date: day(3), paise: 50_000, number: '512345678901' }], [], pdf(pages))).toEqual([]);
    }
  });

  it('two numbers left out at one deposit are one doubt', async () => {
    const at = list.findIndex((l) => l.number === upi(7));
    expect(await doubts(cell(list, at, { number: null }), [upi(6), upi(7)])).toEqual([`number_left_out@${at}`]);
  });
});

describe('⭐ the list’s numbers may all stand on a neighbour’s payment (Story 7.28)', () => {
  /** Every seventh payment has no number and names no channel. `|` parts what stands on a payment's own line from what stands off it. */
  const shapeOf = (text: (i: number) => string, count = 30): readonly Payment[] => Array.from({ length: count }, (_, i) => ({ date: day((i % 28) + 1), text: i % 7 === 3 ? 'ATM WDL PATNA' : text(i), amount: i % 7 === 3 ? -100 : 500 })).sort((a, b) => a.date.localeCompare(b.date));
  /** The deposits name UPI on their own line, and their number stands off it. */
  const ON_LINE = shapeOf((i) => `BY UPI CR|${upi(i)}/MEMBER`);
  /** Their own line names no channel: only the text off it does. */
  const OFF_LINE = shapeOf((i) => `BY TRANSFER|UPI/${upi(i)}/MEMBER`);
  const SIDES: Readonly<Record<'above' | 'below', PdfShape>> = {
    above: { perPage: 28, wrap: (t) => { const [own, off] = t.split('|'); return off ? { lines: [off, own!], on: 1 } : { lines: [t], on: 0 }; } },
    below: { perPage: 28, wrap: (t) => ({ lines: t.split('|'), on: 0 }) },
  };
  type Side = keyof typeof SIDES;
  const BOTH: readonly Side[] = ['above', 'below'];
  /** The list of somebody who took the text on the other side of each payment: the number of the payment before it, or after it. */
  const wrongSide = (payments: readonly Payment[], textStands: Side): ListedDeposit[] =>
    payments.flatMap((p, i) => (p.amount > 0 ? [{ ...listOf([p])[0]!, number: /\d{12}/.exec(payments[i + (textStands === 'above' ? 1 : -1)]?.text ?? '')?.[0] ?? null }] : []));
  const got = async (bytes: Uint8Array, lines: readonly ListedDeposit[], entered: readonly string[] = []) => {
    const answer = await check(bytes, lines, { entered });
    if (answer.outcome !== 'agrees') throw new Error(JSON.stringify(answer));
    return answer.doubts;
  };
  const codes = async (...args: Parameters<typeof got>): Promise<string[]> => (await got(...args)).map((d) => d.code);

  it.each(BOTH)('text %s: the right list has no doubt, in any order; the wrong side has one, without a line, on the day of the list’s first line', async (side) => {
    const bytes = pdfFile(ON_LINE, SIDES[side]);
    await isUnread(bytes);
    const [right, wrong] = [listOf(ON_LINE), wrongSide(ON_LINE, side)];
    expect(await got(bytes, right)).toEqual([]);
    expect(await got(bytes, [...right].reverse())).toEqual([]);
    expect(await got(bytes, wrong)).toEqual([{ code: 'number_other_side', line: null, date: wrong[0]!.date }]);
    const turned = [...wrong].reverse();
    expect(await got(bytes, turned)).toEqual([{ code: 'number_other_side', line: null, date: turned[0]!.date }]);
  });

  it.each(BOTH)('⛔ text %s: the answer says no number, no count and no side', async (side) => {
    const answer = await check(pdfFile(ON_LINE, SIDES[side]), wrongSide(ON_LINE, side));
    expect(JSON.stringify(answer)).not.toMatch(/\d{12}|above|below/);
    expect(Object.keys((answer as Extract<ListCheck, { outcome: 'agrees' }>).doubts[0]!).sort()).toEqual(['code', 'date', 'line']);
  });

  it.each(BOTH)('text %s, all on one day: both members are confirmed either way, so nothing is asked', async (side) => {
    const oneDay = ON_LINE.map((p) => ({ ...p, date: day(3) }));
    const bytes = pdfFile(oneDay, SIDES[side]);
    expect(await codes(bytes, listOf(oneDay))).toEqual([]);
    expect(await codes(bytes, wrongSide(oneDay, side))).toEqual([]);
  });

  it.each(['', ' 0123'])('a CSV with the number on the row under its payment (own row ends "%s"): the right list, and the row above', async (end) => {
    const rows = csvRows(ON_LINE.map((p) => ({ ...p, text: p.text.split('|')[0]! + (p.text.includes('|') ? end : '') }))).flatMap((row, i) => {
      const off = ON_LINE[i]!.text.split('|')[1];
      return off === undefined ? [row] : [row, ['', off, '', '', '', '']];
    });
    const bytes = csvFile(rows);
    await isUnread(bytes);
    expect(await codes(bytes, listOf(ON_LINE))).toEqual([]);
    expect(await codes(bytes, wrongSide(ON_LINE, 'below'))).toEqual(['number_other_side']);
  });

  // Joined into one text, a number that touches a digit on the next line is lost in one long run: the sides are read as the pairing reads them.
  it.each([
    ['above', 'the dated line starts with a branch code', (i: number) => `0123 BY UPI CR|REF/${upi(i)}`],
    ['below', 'the dated line ends with a branch code', (i: number) => `BY UPI CR BR 0123|${upi(i)}/MEMBER`],
  ] as const)('⛔ text %s, %s: a number that touches a digit is still a number', async (side, _what, text) => {
    const payments = shapeOf(text);
    const bytes = pdfFile(payments, SIDES[side]);
    await isUnread(bytes);
    expect(await codes(bytes, listOf(payments))).toEqual([]);
    expect(await codes(bytes, wrongSide(payments, side))).toEqual(['number_other_side']);
  });

  // ⛔ Any 22 letters and digits are no payment number: part of an address, or a bank's own id, must not count as a number shown.
  it.each(BOTH)('text %s, every dated line holds a 22-character word: the wrong side is still seen', async (side) => {
    const payments = shapeOf((i) => `BY UPI CR BR paytmqr28100505abc0101|${upi(i)}/MEMBER`);
    const bytes = pdfFile(payments, SIDES[side]);
    expect(await codes(bytes, listOf(payments))).toEqual([]);
    expect(await codes(bytes, wrongSide(payments, side))).toEqual(['number_other_side']);
  });

  it('⛔ text above, the dated line a phone-number address: the right list has no doubt', async () => {
    const payments = shapeOf((i) => `9876543210@ybl|BY UPI CR/${upi(i)}`);
    expect(await codes(pdfFile(payments, SIDES.above), listOf(payments))).toEqual([]);
  });

  it('⛔ a bank whose texts stand on both sides (SBI’s shape): numbers from both sides are no sign', async () => {
    for (const payments of [MANY, ON_LINE.map((p) => ({ ...p, text: p.text.replace('|', ' ') }))]) expect(await codes(pdf(pdfWithoutHeadings(payments, { gap: 9 })), listOf(payments))).toEqual([]);
  });

  it('a right list for a file with one text on the other side', async () => {
    const at = 11;
    const bytes = pdfFile(ON_LINE.map((p, i) => (i === at ? { ...p, text: `${p.text}|turned` } : p)), {
      perPage: 28,
      wrap: (t) => { const [own, off, turned] = t.split('|'); return turned ? { lines: [off!, own!], on: 1 } : { lines: off ? [own!, off] : [own!], on: 0 }; },
    });
    expect(await codes(bytes, listOf(ON_LINE))).toEqual([]);
  });

  it('a wrong-side list with one line corrected still warns; the corrected number stands on two lines, and that is said first', async () => {
    const wrong = wrongSide(ON_LINE, 'below');
    const at = 12;
    const corrected = cell(wrong, at, { number: listOf(ON_LINE)[at]!.number });
    expect(await codes(pdfFile(ON_LINE, SIDES.below), corrected)).toEqual(['number_twice', 'number_twice', 'number_other_side']);
  });

  it('a file whose numbers all stand on their lines has no doubt', async () => {
    const payments = ON_LINE.map((p, i) => ({ ...p, text: i === 6 ? 'BY UPI CR NO NUMBER' : p.text.replace('|', ' ') }));
    const bytes = pdfFile(payments, { perPage: 28, wrap: (t) => ({ lines: [t], on: 0 }) });
    await isUnread(bytes);
    expect(await codes(bytes, listOf(payments))).toEqual([]);
  });

  it.each(BOTH)('text %s: money OUT shows the sign too, where every deposit has a neighbour with a number', async (side) => {
    // A line without a number stands only beside money out, at both ends of the file as well.
    const block = ['ATM WDL PATNA', 'OUT', 'IN', 'IN', 'IN', 'OUT'];
    const payments = [...block, ...block, ...block, ...block, 'ATM WDL PATNA'].map((kind, i): Payment =>
      ({ date: day(i + 1), text: kind === 'IN' ? `BY UPI CR|${upi(i)}/MEMBER` : kind === 'OUT' ? `TO UPI DR|${upi(i)}/SHOP` : kind, amount: kind === 'IN' ? 500 : -10 }));
    const bytes = pdfFile(payments, SIDES[side]);
    expect(await codes(bytes, listOf(payments))).toEqual([]);
    expect(wrongSide(payments, side).every((l) => l.number !== null)).toBe(true);
    expect(await codes(bytes, wrongSide(payments, side))).toEqual(['number_other_side']);
  });

  it.each(BOTH)('text %s: a member’s remark may say "fee": only money OUT is a bank’s charge', async (side) => {
    const payments = ON_LINE.map((p) => ({ ...p, text: p.text.replace('|', ' FEE|') }));
    expect(await codes(pdfFile(payments, SIDES[side]), wrongSide(payments, side))).toEqual(['number_other_side']);
  });

  const COLUMNS = { date: 0, narration: [1], reference: [], debit: 2, credit: 3, balance: 4 };
  /** A proved line; `off`: what stands off it, on either side. */
  const lineOf = (text: string, change = -1_000, off = ''): Line => {
    const side = { narration: off ? `${off}\n${text}` : text, references: [] };
    return { rowIndex: 0, row: { cells: ['', text, '', '', ''], sides: { above: side, below: side } }, date: { iso: day(2), monthFirst: null }, written: true, change, reversed: false, balance: 0 };
  };

  it('what is a bank’s charge: glued, or as a word; ⛔ never part of another word', () => {
    const counts = (text: string, change?: number): boolean => atOnce(paymentsWithoutNumber([lineOf('CASH'), lineOf(text, change), lineOf('CASH')], COLUMNS, 'above')) === 1;
    const charges = [
      'NEFT CHARGES', 'NEFTCHARGES', 'NEFTCHG 01', 'NEFT CHGS', 'IMPS CHRG', 'UPI FEE', 'RTGS FEES', 'NEFT GST', 'SGST ON NEFT TXN', 'CGST @9% IMPS', 'IGST NEFT', 'UPI UTGST',
      'NEFT COMM', 'IMPS COMMN', 'IMPS COMMISSION/01', 'NEFT SVC TAX', 'NEFT CHGSINCLGST', 'IMPS CHGSGST', 'IMPSCHGSDEC', 'UPI CHGES', 'UPI CHGBK', 'NEFT SIGNATURECHG',
      'IMPS FAILURECHG', 'NEFT FAILURECHARGES',
    ];
    for (const text of charges) expect([text, counts(text), counts(text, 1_000)]).toEqual([text, false, true]);
    const others = ['UPI DR COFFEE HOUSE', 'UPI DR COMMUNITY HALL', 'NEFT DR GSTAR', 'UPI DR MOBILE RECHARGE', 'UPI DR RECHG', 'UPI DR DISCHARGE SUMMARY', 'UPI DR SACHGUPTA', 'NEFT DR TAXI'];
    for (const text of others) expect([text, counts(text)]).toEqual([text, true]);
    expect(counts('CASH')).toBe(false); // names no channel
    expect(counts(`UPI DR ${upi(1)}`)).toBe(false);
    const withSide = (own: string, narration: string): Line => {
      const line = lineOf(own);
      const side = { narration, references: [] };
      return { ...line, row: { ...line.row, sides: { above: side, below: side } } };
    };
    const counted = (line: Line): number => atOnce(paymentsWithoutNumber([lineOf('CASH'), line, lineOf('CASH')], COLUMNS, 'below'));
    // Its own line shows a 16-character word, a number or a bank's id, though the text on the side glues more digits to it.
    expect(counted(withSide('UPI ABCDE12345678901', 'UPI ABCDE12345678901\n34/X'))).toBe(0);
    // The same word off its line is shown there too.
    expect(counted(withSide('UPI DR', 'UPI DR\nABCDE12345678901'))).toBe(0);
    // Broken over two lines, and the line after it starts with a digit.
    expect(counted(withSide('UPI DR', 'UPI DR/5123456\n70001\n9876543210@ybl'))).toBe(0);
    // A 16-character NEFT number on a line of its own, which joined to the next is lost: the line says NEFT.
    expect(counted(withSide('NEFT DR', 'NEFT DR\nABCDE12345678901\n34/X'))).toBe(0);
  });

  it('the first and the last payment of the file: only their own line can name the channel', () => {
    const [plain, outer] = [lineOf('CASH'), lineOf('CASH', 1_000, 'UPI - Unified Payments Interface')];
    const count = (...lines: Line[]): number => atOnce(paymentsWithoutNumber(lines, COLUMNS, 'above'));
    expect(count(outer, plain, plain)).toBe(0);
    expect(count(plain, outer, plain)).toBe(1); // in the middle it does
    expect(count(plain, plain, outer)).toBe(0);
  });

  it('the text of each side holds the payment’s own, in printed order; the references stay apart; `near` is what it was', () => {
    const row = (isPayment: boolean, ...text: string[]): RowWithText => ({ row: { cells: [] }, isPayment, text });
    const [, payment] = atOnce(withNear([row(false, 'up', 'more', 'R1'), row(true, 'own 5123456', '', ''), row(false, '78901/X', '', 'R2')], 2));
    expect(payment).toEqual({
      cells: [], near: 'up\nown 5123456\n78901/X\n \nmore\n \nR1\nR2',
      sides: { above: { narration: 'up\nown 5123456 more', references: ['R1'] }, below: { narration: 'own 5123456\n78901/X', references: ['R2'] } },
    });
  });

  describe('⛔ lines that the samples do not hold (F10): a right list never warns for them', () => {
    const out = (text: string, date: string): Payment => ({ date, text, amount: -17.7 });
    const at = (payments: readonly Payment[], i: number, ...more: readonly string[]): Payment[] => [...payments.slice(0, i), ...more.map((t) => out(t, payments[i - 1]!.date)), ...payments.slice(i)];
    /** Under the last line of a file: what its channels mean. */
    const LEGEND: readonly Placed[] = ['UPI - Unified Payments Interface', 'IMPS - Immediate Payment Service', 'NEFT - National Electronic Funds Transfer'].map((text, i) => ({ x: 130, y: 640 - i * 10, text }));
    const cash = (payments: readonly Payment[]): Payment[] => [...payments, { date: day(28), text: 'CASH DEPOSIT PATNA', amount: 500 }];
    // The cash line is the third payment of the second page, so the legend stands right under it.
    const FILES: readonly [string, (payments: readonly Payment[], side: Side) => { readonly payments: readonly Payment[]; readonly footer?: readonly Placed[] }][] = [
      ['one charge in the middle', (p) => ({ payments: at(p, 14, 'NEFT CHARGES') })],
      ['three charges in the middle', (p) => ({ payments: at(p, 14, 'NEFT CHARGES', 'IMPS CHG', 'NEFTCHG 01') })],
      ['three charges, each between two members', (p) => ({ payments: at(at(at(p, 20, 'NEFTCHG 01'), 14, 'IMPS CHG'), 8, 'NEFT CHARGES') })],
      ['a charge at the end of the file', (p, side) => ({ payments: side === 'below' ? [...p, out('NEFT CHARGES', day(28))] : [out('NEFT CHARGES', day(1)), ...p] })],
      ['a cash line, and a legend that names the channels', (p) => ({ payments: cash(p), footer: LEGEND })],
      ['one tax line in the middle', (p) => ({ payments: at(p, 14, 'SGST ON NEFT TXN') })],
      ['one commission line in the middle', (p) => ({ payments: at(p, 14, 'IMPS COMMN') })],
    ];
    it.each(FILES.flatMap(([name, make]) => BOTH.map((side) => [name, side, make] as const)))('%s, text %s', async (_name, side, make) => {
      for (const members of [ON_LINE, OFF_LINE]) {
        const { payments, footer } = make(members, side);
        const bytes = pdfFile(payments, { ...SIDES[side], ...(footer ? { footer } : {}) });
        expect(await codes(bytes, listOf(payments))).toEqual([]);
        // ⛔ With the channel in the text off the line only, the wrong side often passes (the README says why): not asked here.
        if (members === ON_LINE) expect(await codes(bytes, wrongSide(payments, side))).toEqual(['number_other_side']);
      }
    });
  });
});

describe('a file that proves nothing: a person must compare', () => {
  it('a damaged balance; no headings; a scan; a day later than the file', async () => {
    const rows = csvRows();
    rows[3]![5] = '1.00';
    const list = listOf(PAYMENTS);
    expect(await check(csvFile(rows), list)).toEqual({ outcome: 'not_proved', reason: 'balance', password: null });
    expect(await check(utf8(csv(csvRows())), list)).toMatchObject({ outcome: 'not_proved', reason: 'no_headings' });
    expect(await check(pdf([[{ x: 40, y: 700, text: 'nothing here' }]]), list)).toMatchObject({ outcome: 'not_proved', reason: 'no_text' });
    expect(await check(csvFile(csvRows()), list, { context: { addedOn: day(10) } })).toMatchObject({ outcome: 'not_proved', reason: 'dates' });
  });
  it('locked: opened with the password that fits, and not_proved without one', async () => {
    const lock = { user: 'right', owner: 'o' };
    const bytes = pdf(pdfPages(MANY, BELOW), { lock });
    expect(await check(bytes, listOf(MANY), { passwords: ['wrong', 'right', 'later'] })).toEqual({ ...FINE, password: 'right' });
    expect(await check(bytes, listOf(MANY), { passwords: ['wrong'] })).toEqual({ outcome: 'not_proved', reason: 'locked', password: null });
    expect(await check(bytes, listOf(MANY))).toMatchObject({ outcome: 'not_proved', reason: 'locked' });
  });
});

describe('which password opens it, and what its name ends in', () => {
  const book = (bookType: 'xlsx' | 'biff8' | 'html' = 'xlsx'): Uint8Array => workbook({ S: [CSV_HEADINGS, ...excelRows()] }, { bookType });
  it('only the one that opens it; an owner’s lock is no lock; none that fits', async () => {
    const kept = async (): Promise<string[]> => ['first', 'right', 'other'];
    const page = pdfPages(PAYMENTS, WRAPS_BELOW);
    expect(await statementPasswordFor(pdf(page, { lock: { user: 'right', owner: 'o' } }), kept)).toEqual({ locked: true, password: 'right' });
    expect(await statementPasswordFor(pdf(page, { lock: { user: '', owner: 'o' } }), kept)).toEqual({ locked: false, password: null });
    expect(await statementPasswordFor(pdf(page, { lock: { user: 'another', owner: 'o' } }), kept)).toEqual({ locked: true, password: null });
    expect(await statementPasswordFor(lockExcel(book(), 'right'), kept)).toEqual({ locked: true, password: 'right' });
    expect(await statementPasswordFor(csvFile(csvRows()), async () => { throw new Error('asked for a file that is not locked'); })).toEqual({ locked: false, password: null });
  });
  it('the ending comes from the bytes: a locked .xlsx looks like an old .xls', () => {
    expect([csvFile(csvRows()), pdfFile(PAYMENTS, WRAPS_BELOW), book(), lockExcel(book(), 'p'), book('biff8'), lockOldExcel(book('biff8'), 'p'), book('html'), new Uint8Array([0xff, 0xd8, 0xff, 0xe0])].map(statementFileEnding))
      .toEqual(['txt', 'pdf', 'xlsx', 'xlsx', 'xls', 'xls', 'xls', null]);
  });
});

describe('a payment number, the same for the list and for the file', () => {
  it.each<[string, string | null]>([
    ['512345678901', '512345678901'],
    ['0000512345678901', '512345678901'],
    ['SBIN526010123456', 'SBIN526010123456'],
    ['SBINR52026120112345678', 'SBINR52026120112345678'],
    ['sbinr52026120112345678', 'SBINR52026120112345678'],
    ['123456XXXXXX1234', null],
    ['000000000000', null], ['0000000000000000', null], ['1234567890123456', null], ['sbin526010123456', null], ['51234567890', null], ['4.12E+11', null], ['ABCDEFGHIJKLMNOPQRSTUV', null], ['', null],
  ])('%s', (text, saved) => expect(savedPaymentNumber(text)).toBe(saved));

  it('what a text prints: whole on a line, or broken over two; a mobile only right after its channel word', () => {
    expect([...numbersPrinted('UPI/CR/5123456\n78901/RAMESH 919876543210\n0000512345678902')].sort()).toEqual(['512345678901', '512345678902']);
    expect([...numbersPrinted('UPI/919876543210/X')]).toEqual(['919876543210']);
    expect([...numbersPrinted('919876543210@ybl')]).toEqual([]);
  });
});
