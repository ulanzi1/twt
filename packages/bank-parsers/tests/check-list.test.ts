// Does a list agree with the bank's own file? — Story 7.17 (AC4; `2026-12-27-690`). Made-up files. ⭐ The files here are ones `readStatementFile`
// could NOT prove: that is the only time a list exists.
import { describe, expect, it } from 'vitest';

import { checkListAgainstFile, readStatementFile, savedPaymentNumber, statementFileEnding, statementPasswordFor, type ListCheck, type ListedDeposit } from '../src/index.js';
import { numbersPrinted } from '../src/payment-number.js';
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
const FINE = { outcome: 'agrees', doubts: [], days: { from: day(2), to: day(29) }, password: null };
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
    expect(await check(bytes, listOf(MANY), { entered: listOf(MANY).map((l) => l.number!) })).toEqual(FINE);
    expect(await check(bytes, [...listOf(MANY)].reverse())).toEqual(FINE); // in any order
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

  it('HDFC’s padded number, on the payment’s line or in the list: twelve digits', async () => {
    const padded = pdfFile(MANY.map((p, i) => (i === 0 ? { ...p, text: 'UPI/CR/NO NUMBER AT ALL IN HERE' } : p)), { ...BELOW, refColumn: true });
    const own = cell(list, 0, { number: null });
    expect((await check(padded, own)).outcome).toBe('agrees');
    expect(await doubts(own, own.flatMap((l) => l.number ?? []), padded)).toEqual([]);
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
    ['000000000000', null], ['0000000000000000', null], ['1234567890123456', null], ['sbin526010123456', null], ['51234567890', null], ['4.12E+11', null], ['ABCDEFGHIJKLMNOPQRSTUV', null], ['', null],
  ])('%s', (text, saved) => expect(savedPaymentNumber(text)).toBe(saved));

  it('what a text prints: whole on a line, or broken over two; a mobile only right after its channel word', () => {
    expect([...numbersPrinted('UPI/CR/5123456\n78901/RAMESH 919876543210\n0000512345678902')].sort()).toEqual(['512345678901', '512345678902']);
    expect([...numbersPrinted('UPI/919876543210/X')]).toEqual(['919876543210']);
    expect([...numbersPrinted('919876543210@ybl')]).toEqual([]);
  });
});
