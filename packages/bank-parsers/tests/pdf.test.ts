// A PDF statement: words with a place, and text that wraps — Story 7.19 (AC2, AC3; F1, F14 to F17). Made-up files.
import { describe, expect, it } from 'vitest';

import { readStatementFile, type StatementFileReading } from '../src/index.js';
import { pdfRows, type PdfPage } from '../src/pdf-rows.js';
import { atOnce } from '../src/turns.js';
import { PAYMENTS, WRAPS_ABOVE, WRAPS_BELOW, balances, csvFile, csvRows, dMonY, pdf, pdfFile, pdfPages, pdfWithoutHeadings, type Payment, type PdfShape, type Placed } from './support/files.js';

const CONTEXT = { bankName: 'Example Bank', addedOn: '2026-12-31', window: { startInclusive: '2026-12-01', endInclusive: '2026-12-31' } };
const read = (bytes: Uint8Array, passwords?: readonly string[]): Promise<StatementFileReading> =>
  readStatementFile({ bytes, context: CONTEXT, ...(passwords ? { passwords: async () => passwords } : {}) });
const lines = (reading: StatementFileReading): string[] => {
  if (reading.outcome !== 'read') throw new Error(`not read: ${JSON.stringify(reading)}`);
  return reading.entries.map((e) => [e.transaction_date, e.amount, e.transaction_id_utr, e.entry_type, e.running_balance].join(' '));
};
const notProved = (reason: string) => expect.objectContaining({ outcome: 'not_proved', reason });

/** Thirty deposits by thirty members, each with a number of its own, a withdrawal here and there. */
const MANY: readonly Payment[] = Array.from({ length: 30 }, (_, i) =>
  i % 7 === 6
    ? { date: `2026-12-${String(i + 1).padStart(2, '0')}`, text: 'ATM WDL PATNA', amount: -100 }
    : { date: `2026-12-${String(i + 1).padStart(2, '0')}`, text: `UPI/CR/5${String(10_000_000_000 + i * 7_919)}/MEMBER ${String.fromCharCode(65 + i)}/SBIN/note`, amount: 500 },
);
/** The words as the reader sees them, without the library. */
const asRead = (pages: readonly (readonly Placed[])[]): PdfPage[] =>
  pages.map((page) => ({
    words: page.flatMap(({ x, y, text, size = 8 }) =>
      [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], x0: x + m.index * size * 0.6, x1: x + (m.index + m[0].length) * size * 0.6, y, h: size })),
    ),
  }));

describe('the same payments as CSV and as PDF give the same date, amount and number on every line', () => {
  it.each<[string, readonly Payment[], PdfShape]>([
    ["the text above its date (Axis's shape)", PAYMENTS, WRAPS_ABOVE],
    ['the text below its date', PAYMENTS, WRAPS_BELOW],
    ['the text on one line', PAYMENTS, { wrap: (text) => ({ lines: [text], on: 0 }) }],
    ['several pages, above', MANY, { ...WRAPS_ABOVE, perPage: 9 }],
    ['several pages, below', MANY, { ...WRAPS_BELOW, perPage: 9 }],
    ['headings on two lines (F15)', PAYMENTS, { ...WRAPS_BELOW, tallHeadings: true }],
    ['a named month', PAYMENTS, { ...WRAPS_BELOW, date: dMonY }],
    ['the bank’s name in tall letters across the table', PAYMENTS, { ...WRAPS_ABOVE, watermark: true }],
  ])('%s', async (_name, payments, shape) => {
    const [fromPdf, fromCsv] = await Promise.all([read(pdfFile(payments, shape)), read(csvFile(csvRows(payments)))]);
    expect(lines(fromPdf)).toEqual(lines(fromCsv));
    expect(lines(fromCsv)).toHaveLength(payments.length);
  });

  it("HDFC's: the statement's days stand right above the headings, and a summary with the totals below the last payment", async () => {
    // "Statement From : 01/12/2026   To : 31/12/2026", over the Date and the Particulars: read as part of the headings it moved the border between them.
    const head: Placed[] = [{ x: 120, y: 790, text: 'Statement From : 01/12/2026' }, { x: 300, y: 790, text: 'To : 31/12/2026' }];
    const total = (sign: 1 | -1): string => (PAYMENTS.reduce((n, p) => n + (p.amount * sign > 0 ? Math.abs(p.amount) * 100 : 0), 0) / 100).toFixed(2);
    const summary = (debits = total(-1)): Placed[] => [
      { x: 40, y: 200, text: 'Opening Balance' }, { x: 300, y: 200, text: 'Dr Count' }, { x: 400, y: 200, text: 'Cr Count' }, { x: 570, y: 200, text: 'Debits' }, { x: 650, y: 200, text: 'Credits' }, { x: 740, y: 200, text: 'Closing Bal' },
      { x: 40, y: 185, text: '1000.00' }, { x: 300, y: 185, text: '3' }, { x: 400, y: 185, text: '5' }, { x: 570, y: 185, text: debits }, { x: 650, y: 185, text: total(1) }, { x: 740, y: 185, text: balances(PAYMENTS).at(-1)!.toFixed(2) },
    ];
    const plain = lines(await read(csvFile(csvRows(PAYMENTS))));
    for (const shape of [WRAPS_BELOW, WRAPS_ABOVE]) {
      expect(lines(await read(pdfFile(PAYMENTS, { ...shape, head, footer: summary() })))).toEqual(plain);
      expect(await read(pdfFile(PAYMENTS, { ...shape, head, footer: summary('1.00') }))).toEqual(notProved('line_unread')); // totals that are not ours
    }
  });

  it("HDFC's: headings on the first page only, under a page head that every page repeats", async () => {
    const head: Placed[] = [
      { x: 40, y: 800, text: 'Mr RAMESH KUMAR' }, { x: 420, y: 800, text: 'Account No : 50100123456789' },
      { x: 40, y: 790, text: 'Statement From : 01/12/2026' }, { x: 300, y: 790, text: 'To : 31/12/2026' },
    ];
    const plain = lines(await read(csvFile(csvRows(MANY))));
    const paged = (perPage: number, own: readonly Placed[]): Promise<StatementFileReading> => read(pdfFile(MANY, { ...WRAPS_BELOW, perPage, head: own, headingsOnce: true }));
    expect(lines(await paged(9, head))).toEqual(plain);
    expect(lines(await paged(20, head))).toEqual(plain); // two pages
    // A page number in the head, so that not all of its lines are the same on every page.
    const numbered = pdfPages(MANY, { ...WRAPS_BELOW, perPage: 9, head, headingsOnce: true }).map((page, i) => [...page, { x: 600, y: 805, text: `Sheet ${i + 1} of 4 for 512345678999` }]);
    expect(lines(await read(pdf(numbered)))).toEqual(plain);
  });

  it("HDFC's, with a payment's text running on below the next page's head: the reference column tells whose text it is", async () => {
    const head: Placed[] = [{ x: 40, y: 790, text: 'Statement From : 01/12/2026' }, { x: 300, y: 790, text: 'To : 31/12/2026' }];
    const shape: PdfShape = { ...WRAPS_BELOW, perPage: 9, head, headingsOnce: true, refColumn: true };
    // The rest of page 1's last payment moves over the break, under page 2's head, close to page 2's first payment.
    const split = (pages: Placed[][]): Placed[][] => {
      const moved = pages[0]!.filter((w) => w.x === 130).at(-1)!;
      return [pages[0]!.filter((w) => w !== moved), [...pages[1]!, { ...moved, y: 765 }], ...pages.slice(2)];
    };
    const got = await read(pdf(split(pdfPages(MANY, shape))));
    expect(lines(got)).toEqual(lines(await read(csvFile(csvRows(MANY)))));
    if (got.outcome !== 'read') throw new Error('not read');
    expect(got.entries[8]!.description).toContain('MEMBER I/');
    expect(got.entries[9]!.description).not.toContain('MEMBER I/');
    // Without that column nothing shows it, and the file is refused.
    expect(await read(pdf(split(pdfPages(MANY, { ...shape, refColumn: false }))))).toEqual(notProved('ambiguous'));
  });

  it("SBI's: a summary whose columns are not the statement's — one total stands alone under a money column", async () => {
    const debits = '438.20';
    const credits = '2012.25';
    const footer: Placed[] = [
      { x: 40, y: 200, text: 'Brought Forward' }, { x: 200, y: 200, text: 'Dr Count' }, { x: 300, y: 200, text: 'Cr Count' }, { x: 400, y: 200, text: 'Total Debits' }, { x: 560, y: 200, text: 'Total Credits' }, { x: 700, y: 200, text: 'Closing Balance' },
      { x: 40, y: 185, text: '1,000.00CR' }, { x: 200, y: 185, text: '3' }, { x: 300, y: 185, text: '5' }, { x: 400, y: 185, text: debits }, { x: 575, y: 185, text: credits }, { x: 700, y: 185, text: '2,574.05CR' },
    ];
    expect(lines(await read(pdfFile(PAYMENTS, { ...WRAPS_BELOW, footer })))).toHaveLength(PAYMENTS.length);
    const wrong = footer.map((w) => (w.text === '2,574.05CR' ? { ...w, text: '2,574.06CR' } : w));
    expect(await read(pdfFile(PAYMENTS, { ...WRAPS_BELOW, footer: wrong }))).toMatchObject({ outcome: 'not_proved' });
  });

  it('the headings printed twice on one page: the payments above the second ones stay', async () => {
    const [first, second] = pdfPages(PAYMENTS, { ...WRAPS_BELOW, perPage: 4 }) as [Placed[], Placed[]];
    const body = (page: Placed[]): Placed[] => page.filter((w) => w.y <= 775 && w.y > 20);
    const one = [...body(first), ...body(second).map((w) => ({ ...w, y: w.y - 350 }))];
    expect(lines(await read(pdf([one])))).toEqual(lines(await read(csvFile(csvRows(PAYMENTS)))));
  });

  it('⛔ a payment above the headings of a later page is not taken for that page’s head', async () => {
    const pages = pdfPages(MANY, { ...WRAPS_BELOW, perPage: 9 });
    pages[1]!.push({ x: 40, y: 795, text: '09-12-2026' }, { x: 130, y: 795, text: 'CASH' }, { x: 671.2, y: 795, text: '500.00' }, { x: 751.6, y: 795, text: '9,000.00' });
    expect(await read(pdf(pages))).toEqual(notProved('ambiguous'));
  });

  it('the text as it was: the wrapped lines in their order, words not run together', async () => {
    const reading = await read(pdfFile(PAYMENTS, WRAPS_BELOW));
    if (reading.outcome !== 'read') throw new Error('not read');
    expect(reading.entries[0]).toMatchObject({ sender_vpa: 'ramesh@oksbi', sender_name: 'RAMESH KUMAR', description: 'UPI/CR/ 512345678901/RAMESH KUMAR/SBIN/ramesh@oksbi/Sahyog' });
  });
});

describe('on which side does the wrapped text stand? Only the reference column can say (F16, `2026-12-27-689`)', () => {
  /** "UPI/CR/" beside the date, the rest below it. */
  const wrap: PdfShape['wrap'] = (text) => ({ lines: [text.slice(0, 7), text.slice(7)], on: 0 });

  it('⛔ the side on which no number is missing: one odd deposit must not move every number by one line', () => {
    // Text below; the FIRST deposit shows no number (F2's odd line). Moved by one line, every other deposit would have one: another member's.
    const odd: Payment[] = MANY.slice(0, 5).map((p, i) => (i === 4 ? { ...p, text: 'UPI/CR/NO NUMBER HERE' } : p));
    const rows = atOnce(pdfRows(asRead(pdfPages(odd, { wrap }))));
    expect(rows).toEqual({ ok: false, reason: 'ambiguous' }); // the page's last text has no number: nothing shows the side
  });

  it('⛔ without it, nothing at a page’s end or in the spacing chooses a side: every such file goes to a person', async () => {
    for (const shape of [WRAPS_ABOVE, WRAPS_BELOW]) {
      expect(await read(pdfFile(MANY, { ...shape, refColumn: false, perPage: 9 }))).toEqual(notProved('ambiguous'));
    }
  });

  it('two pages that disagree', () => {
    const [below] = pdfPages(MANY.slice(0, 4), WRAPS_BELOW);
    const [above] = pdfPages(MANY.slice(0, 4), WRAPS_ABOVE);
    expect(atOnce(pdfRows(asRead([below!, above!])))).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('⛔ a reference that shows the side does not silence a number at the end of a page that says the opposite', async () => {
    const shape: PdfShape = { ...WRAPS_BELOW, perPage: 9, refColumn: true };
    const pages = pdfPages(MANY, shape);
    expect(lines(await read(pdf(pages)))).toHaveLength(MANY.length);
    pages[0]!.push({ x: 130, y: 760, text: '512345678999/WHOSE' }); // above the first payment, and no payment before it to belong to
    expect(await read(pdf(pages))).toEqual(notProved('ambiguous'));
  });

  it('⛔ a number beside another line never takes the place of the reference printed on the payment’s own: the file goes to a person', async () => {
    for (const shape of [WRAPS_ABOVE, WRAPS_BELOW]) {
      // The second payment's number stands in its reference column only.
      const pages = pdfPages(PAYMENTS, { ...shape, refColumn: true }).map((page) => page.map((w) => (w.x === 130 ? { ...w, text: w.text.replace('512345678902/', '') } : w)));
      const plain = lines(await read(pdf(pages)));
      const dated = pages[0]!.filter((w) => w.x === 450 && w.y < 775)[1]!; // the second payment's own reference
      expect(plain).toHaveLength(PAYMENTS.length);
      pages[0]!.push({ x: 450, y: dated.y + (shape === WRAPS_ABOVE ? 10 : -10), text: '512345678999' });
      expect((await read(pdf(pages))).outcome).toBe('not_proved'); // a wrapped number that is not the payment's own (`-689`, dated line)
    }
  });

  it('⛔ a text between two payments that touches both lines belongs to neither: not to the nearer one', () => {
    const row = (y: number, date: string, balance: string): Placed[] => [{ x: 40, y, text: date }, { x: 671.2, y, text: '500.00' }, { x: 751.6, y, text: balance }];
    const headings = pdfPages([PAYMENTS[0]!], WRAPS_BELOW)[0]!.filter((w) => w.y === 775);
    const page = [...headings, ...row(700, '02-12-2026', '1,500.00'), { x: 300, y: 694.5, text: '512345678901' }, ...row(687, '03-12-2026', '2,000.00')];
    expect(atOnce(pdfRows(asRead([page])))).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('text off its line with no number in it needs no side; a deposit beside it that names a channel is still asked for a number', async () => {
    const payments: Payment[] = [
      { date: '2026-12-02', text: 'CASH DEPOSIT/PATNA/MAIN BRANCH', amount: 500 },
      { date: '2026-12-03', text: 'CASH DEPOSIT/GAYA/COUNTER 2', amount: 500 },
    ];
    expect(lines(await read(pdfFile(payments, WRAPS_BELOW)))).toHaveLength(2);
    const named = payments.map((p, i) => (i === 0 ? { ...p, text: 'BY TRANSFER/FROM/UPI RAMESH' } : p));
    expect(await read(pdfFile(named, WRAPS_BELOW))).toEqual(notProved('payment_number'));
  });

  it('a payment whose text runs over the page break keeps its number', () => {
    const [first, second] = pdfPages(MANY.slice(0, 4), { ...WRAPS_BELOW, perPage: 2 }) as [Placed[], Placed[]];
    // The last text line of page 1 moves above the first payment of page 2 — under a NEFT number, which shows no side.
    const text = first.findIndex((w) => w.text.startsWith(/\d{12}/.exec(MANY[1]!.text)![0]));
    first.splice(text, 1);
    second.push({ x: 130, y: 760, text: 'SBIN526010123456 MEMBER B' });
    const rows = atOnce(pdfRows(asRead([first, second])));
    if (!rows.ok) throw new Error(rows.reason);
    expect(rows.rows.map((r) => String(r.cells[1] ?? '')).find((t) => t.includes('SBIN526010123456'))).toBe('UPI/CR/\nSBIN526010123456 MEMBER B');
  });

  it('⛔ the same payer at the same height on two pages is no page footer: every payment keeps its text', async () => {
    const same = Array.from({ length: 8 }, (_, i): Payment => ({ date: `2026-12-0${i + 1}`, text: `UPI/RAMESH TRADERS PATNA/51234567890${i}`, amount: 500 }));
    const shape: PdfShape = { wrap: (t) => ({ lines: [t.slice(0, 25), t.slice(25)], on: 0 }), perPage: 4, refColumn: true };
    const reading = await read(pdfFile(same, shape));
    if (reading.outcome !== 'read') throw new Error('not read');
    expect(reading.entries.map((e) => [e.transaction_id_utr, e.sender_name])).toEqual(same.map((p) => [p.text.slice(-12), 'RAMESH TRADERS PATNA']));
  });

  it('an amount under a heading with no date on its line', async () => {
    const pages = pdfPages(PAYMENTS, WRAPS_BELOW);
    pages[0]!.push({ x: 671.2, y: 500, text: '750.00' });
    expect(await read(pdf(pages))).toEqual(notProved('line_unread'));
  });

  it('a footer whose words fall under the columns changes nothing', async () => {
    const footer = [{ x: 40, y: 300, text: 'Registered office 400013, call 1800 000 000. Keep a balance of Rs. 500.00 to avoid a charge; this statement needs no signature at all.' }];
    expect(lines(await read(pdfFile(PAYMENTS, { ...WRAPS_BELOW, footer })))).toHaveLength(PAYMENTS.length);
  });
});

describe('second code review of 2026-12-27: a number never moves to another payment (`-686`)', () => {
  const head = (): Placed[] => pdfPages([PAYMENTS[0]!], WRAPS_BELOW)[0]!.filter((w) => w.y === 775);
  const row = (y: number, date: string, credit: string, balance: string, text = ''): Placed[] => [
    { x: 40, y, text: date }, ...(text === '' ? [] : [{ x: 300, y, text }]), { x: 671.2, y, text: credit }, { x: 751.6, y, text: balance },
  ];
  const over = (y: number, text: string): Placed => ({ x: 300, y, text });
  /** Text ABOVE its date; the first payment has no number of its own. */
  const above = (): Placed[] => [
    ...head(), ...row(700, '01-12-2026', '100.00', '1,100.00', 'CASH DEPOSIT'),
    over(680, 'UPI/512345678901/ASHA'), ...row(668, '02-12-2026', '500.00', '1,600.00'),
    over(648, 'UPI/512345678902/BINA'), ...row(636, '03-12-2026', '500.00', '2,100.00'),
  ];

  it('⛔ a footer number under the last payment is the only sign: it does not choose the side', () => {
    const footer: Placed = { x: 300, y: 618, text: 'A/c No 999988887777' };
    expect(atOnce(pdfRows(asRead([[...above(), footer]])))).toEqual({ ok: false, reason: 'ambiguous' });
    // Without it the page shows no sign at all, and nothing is guessed either.
    expect(atOnce(pdfRows(asRead([above()])))).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('⛔ a text that runs over the page break is the only sign: it does not choose the side', () => {
    const first = [...above(), over(616, 'UPI/512345678903/CHAM')];
    const second = [...head(), ...row(700, '04-12-2026', '500.00', '2,600.00', 'BY TRANSFER')];
    expect(atOnce(pdfRows(asRead([first, second])))).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('⛔ a footer number where every number stands on its own line: the file is not read', () => {
    const page = [...head(), ...row(700, '01-12-2026', '500.00', '1,500.00', 'UPI/512345678901/ASHA'), ...row(685, '02-12-2026', '100.00', '1,600.00', 'CASH')];
    expect(atOnce(pdfRows(asRead([[...page, { x: 300, y: 670, text: 'A/c No 999988887777' }]])))).toEqual({ ok: false, reason: 'ambiguous' });
    expect(atOnce(pdfRows(asRead([page]))).ok).toBe(true);
  });

  /** A number broken in the middle, over two lines of its text. */
  const broken: Record<'above' | 'below', PdfShape['wrap']> = {
    above: (t) => ({ lines: [t.slice(0, 14), t.slice(14), 'NOTE'], on: 2 }),
    below: (t) => ({ lines: [t.slice(0, 14), t.slice(14)], on: 0 }),
  };
  const paid: readonly Payment[] = [...MANY.slice(0, 4), { date: '2026-12-20', text: 'UPI/DR/598765432101/SHOP', amount: -100 }];

  it.each(['above', 'below'] as const)('a number broken over two lines, text %s its date: the reference column’s stays with its payment', async (side) => {
    const got = await read(pdfFile(paid, { wrap: broken[side], refColumn: true }));
    expect(lines(got).map((l) => l.split(' ')[2])).toEqual(paid.map((p) => /\d{12}/.exec(p.text)![0]));
  });

  it.each(['above', 'below'] as const)('⛔ … and without that column the file is not read (text %s)', async (side) => {
    expect((await read(pdfFile(paid, { wrap: broken[side] }))).outcome).toBe('not_proved');
  });

  it('⛔ a bank’s own "Txn ID" is not kept for a number that wraps below it', async () => {
    const columns = (y: number, date: string, id: string, text: string, credit: string, balance: string): Placed[] => [
      { x: 40, y, text: date }, { x: 140, y, text: id }, { x: 300, y, text }, { x: 671.2, y, text: credit }, { x: 751.6, y, text: balance },
    ];
    const page: Placed[] = [
      { x: 40, y: 775, text: 'Date' }, { x: 140, y: 775, text: 'Txn ID' }, { x: 300, y: 775, text: 'Narration' }, { x: 570, y: 775, text: 'Debit' }, { x: 650, y: 775, text: 'Credit' }, { x: 740, y: 775, text: 'Balance' },
      ...columns(750, '02-12-2026', '200000000001', 'UPI/5123456', '500.00', '1,500.00'), { x: 300, y: 740, text: '78901/PAYER' },
      ...columns(725, '03-12-2026', '200000000002', 'UPI/5123456', '500.00', '2,000.00'), { x: 300, y: 715, text: '78902/OTHER' },
    ];
    expect((await read(pdf([page]))).outcome).toBe('not_proved');
  });

  it('⛔ one coincidence does not prove a side: a charge that carries the number of the payment before it', () => {
    const heads: Placed[] = [{ x: 40, y: 775, text: 'Date' }, { x: 300, y: 775, text: 'Narration' }, { x: 450, y: 775, text: 'Chq./Ref.No.' }, { x: 570, y: 775, text: 'Debit' }, { x: 650, y: 775, text: 'Credit' }, { x: 740, y: 775, text: 'Balance' }];
    const entry = (y: number, date: string, text: string, ref: string, credit: string, balance: string): Placed[] => [
      { x: 40, y, text: date }, { x: 300, y, text }, ...(ref === '' ? [] : [{ x: 450, y, text: ref }]), { x: 671.2, y, text: credit }, { x: 751.6, y, text: balance },
    ];
    // Text BELOW; the reference column is blank for the UPI lines; the charge repeats the number of the payment above it.
    const page = [
      ...heads,
      ...entry(750, '02-12-2026', 'BY TRANSFER-', '', '500.00', '1,500.00'), { x: 300, y: 740, text: 'UPI/CR/512345678901/RAMESH' },
      ...entry(725, '03-12-2026', 'BY TRANSFER-', '', '700.00', '2,200.00'), { x: 300, y: 715, text: 'IMPS/512345678902/SITA' },
      ...entry(700, '03-12-2026', 'SERVICE CHARGE', '512345678902', '5.00', '2,205.00'),
    ];
    expect(atOnce(pdfRows(asRead([page])))).toEqual({ ok: false, reason: 'ambiguous' });
  });

  it('⛔ a page without headings whose payments start with a transaction id is not cut away as the page head', async () => {
    const head: Placed[] = [{ x: 40, y: 790, text: 'Statement From : 01/12/2026' }];
    const pages = pdfPages(MANY.slice(0, 4), { ...WRAPS_BELOW, perPage: 2, head, headingsOnce: true, footer: [{ x: 40, y: 500, text: 'Registered Office' }] });
    const first = [...pages[0]!, { x: 40, y: 500, text: 'Registered Office' }];
    const second = pages[1]!.map((w) => (w.x === 40 && /^\d\d-12-2026$/.test(w.text) ? { ...w, x: 2, text: `TXN9 ${w.text}` } : w));
    const got = await read(pdf([first, second]));
    if (got.outcome === 'read') expect(got.entries).toHaveLength(4);
  });

  it('⛔ text split over every page break: no number moves (the case that `-687` read wrongly)', async () => {
    const pages = pdfPages(MANY.slice(0, 12), { ...WRAPS_BELOW, refColumn: false, perPage: 3 });
    for (let i = 0; i + 1 < pages.length; i += 1) {
      const last = pages[i]!.filter((w) => w.x === 130).at(-1)!;
      pages[i] = pages[i]!.filter((w) => w !== last);
      pages[i + 1]!.push({ ...last, y: 760 });
    }
    expect(await read(pdf(pages))).toEqual(notProved('ambiguous'));
  });

  const wrapsNeft: PdfShape['wrap'] = (t) => (t.startsWith('NEFT') ? { lines: ['NEFT/CR/', t.slice(8)], on: 0 } : { lines: [t], on: 0 });
  it('⛔ a NEFT number that wraps: nobody can say whose it is, and now it would be saved, so the file goes to a person (Story 7.24, F7)', async () => {
    const neft: Payment[] = [{ date: '2026-12-02', text: 'NEFT/CR/SBIN526010123456/RAMESH', amount: 500 }, { date: '2026-12-03', text: 'CASH', amount: 100 }];
    expect(await read(pdfFile(neft, { wrap: wrapsNeft }))).toEqual(notProved('ambiguous'));
    expect(lines(await read(pdfFile(neft, { wrap: (t) => ({ lines: [t], on: 0 }) }))).map((l) => l.split(' ')[2])).toEqual(['SBIN526010123456', '']);
  });

  it.each(['above', 'below'] as const)('a NEFT number in the reference column, which its text %s the date repeats: read (`-689`)', async (side) => {
    const neft: Payment[] = ['SBIN526010123456', '123456789AB12345', 'ABCDE12345678901'].map((n, i) => ({ date: `2026-12-0${i + 2}`, text: `NEFT/CR/${n}/MEMBER ${i}`, amount: 500 }));
    const shape = (payments: readonly Payment[]): Placed[][] => {
      const pages = pdfPages(payments, { ...WRAPS_BELOW, wrap: (t) => (side === 'below' ? { lines: ['NEFT CR', t.slice(8)], on: 0 } : { lines: [t.slice(8), 'NEFT CR'], on: 1 }) });
      let i = -1;
      return pages.map((page) => page.map((w) => (w.x === 450 && w.y < 770 ? { ...w, text: /[A-Z0-9]{16}/.exec(payments[(i += 1)]!.text)![0] } : w)));
    };
    expect(lines(await read(pdf(shape(neft)))).map((l) => l.split(' ')[2])).toEqual(['SBIN526010123456', '123456789AB12345', 'ABCDE12345678901']);
    // ⛔ The text of the second payment holds another number than its own reference: nobody guesses.
    const wrong = shape(neft).map((page) => page.map((w) => (w.text.startsWith('123456789AB12345/') ? { ...w, text: 'SBIN526010129999/MEMBER 1' } : w)));
    expect(await read(pdf(wrong))).toEqual(notProved('ambiguous'));
  });

  it('⛔ a bank’s own 16-character id wrapped below UPI payments is no number: the file reads as without it (F12)', async () => {
    const id = (t: string): string => `TXN00${/\d{12}/.exec(t)?.[0].slice(1) ?? '00000000000'}`;
    const got = await read(pdfFile(MANY, { perPage: 9, wrap: (t) => ({ lines: t.startsWith('UPI') ? [t, id(t)] : [t], on: 0 }) }));
    expect(lines(got)).toEqual(lines(await read(csvFile(csvRows(MANY)))));
  });

  // ⛔ Two ways the bank's own id was saved when the review of Story 7.24 tried to say whose a wrapped word is. Both stay with a person (`-689`).
  it.each<[string, string, readonly string[]]>([
    ['the id on the NEFT line itself, the member’s number wrapped below it', '', ['NEFT CR-TXN0000012345678', 'SBIN526010123456 RAMESH']],
    ['the id in the reference column, repeated below beside the word NEFT', 'TXN0000012345678', ['BY TRANSFER SBIN526010123456', 'NEFT REF TXN0000012345678']],
  ])('⛔ a bank’s own id is never saved: %s', async (_name, reference, wrapped) => {
    const pages = pdfPages([{ date: '2026-12-04', text: 'MEMBER', amount: 500 }], { ...WRAPS_BELOW, wrap: () => ({ lines: wrapped, on: 0 }) });
    const printed = pages.map((page) => page.map((w) => (w.x === 450 && w.y < 770 ? { ...w, text: reference } : w)));
    expect(await read(pdf(printed))).toEqual(notProved('ambiguous'));
  });

  it('a page head that names a named date and a balance is a head, ⛔ a payment', async () => {
    const head: Placed[] = [{ x: 40, y: 800, text: 'Account No 123456789012' }, { x: 40, y: 790, text: 'Balance as on 01 Dec 2026: 500.00' }];
    const shape: PdfShape = { ...WRAPS_BELOW, perPage: 9, head, headingsOnce: true };
    expect(lines(await read(pdfFile(MANY, shape)))).toEqual(lines(await read(csvFile(csvRows(MANY)))));
  });

  it('⛔ with no number off its line, no text is taken from the next payment', async () => {
    const page = [
      ...head(), over(712, 'AARTI'), ...row(700, '02-12-2026', '500.00', '1,500.00', '512345678901'),
      over(688, 'BIMAL'), ...row(676, '03-12-2026', '500.00', '2,000.00', '512345678902'),
    ];
    const got = await read(pdf([page]));
    if (got.outcome !== 'read') throw new Error(JSON.stringify(got));
    expect(got.entries.map((e) => e.description)).toEqual(['512345678901', '512345678902']);
  });

  it('⛔ a first page whose headings are not recognised does not lose its payments', async () => {
    const pages = pdfPages(MANY, { ...WRAPS_BELOW, perPage: 9 });
    pages[0] = pages[0]!.filter((w) => w.y !== 775);
    expect(await read(pdf(pages))).toEqual(notProved('ambiguous'));
  });

  it.each(['/', '.', '-', ''])('a named month written with "%s" is no scan', async (mark) => {
    const named = (iso: string): string => dMonY(iso).replaceAll(' ', mark);
    expect(lines(await read(pdfFile(PAYMENTS, { ...WRAPS_BELOW, date: named })))).toEqual(lines(await read(csvFile(csvRows(PAYMENTS)))));
  });

  it('⛔ without headings: a last payment alone on its page, its amount printed as "500"', async () => {
    const pages = pdfWithoutHeadings([...PAYMENTS, { date: '2026-12-20', text: 'CASH DEPOSIT PATNA', amount: 500 }], { perPage: PAYMENTS.length });
    expect(pages).toHaveLength(2);
    expect(await read(pdf(pages))).toMatchObject({ outcome: 'read' });
    const odd = [pages[0]!, pages[1]!.map((w) => (w.text === '500.00' ? { ...w, text: '500' } : w))];
    expect(await read(pdf(odd))).toEqual(notProved('ambiguous'));
  });
});

describe("headings drawn as shapes (SBI's PDF): the arithmetic names the columns (`2026-12-27-684`)", () => {
  type Shape = Parameters<typeof pdfWithoutHeadings>[1];
  const readShape = (payments: readonly Payment[], shape?: Shape): Promise<StatementFileReading> => read(pdf(pdfWithoutHeadings(payments, shape)));

  it.each<[string, readonly Payment[], Shape]>([
    ['one page', PAYMENTS, {}],
    ['several pages', MANY, { perPage: 7 }],
    ['money in left of money out', PAYMENTS, { creditFirst: true }],
  ])('%s: the same as the CSV', async (_name, payments, shape) => {
    const got = await readShape(payments, shape);
    expect(lines(got)).toEqual(lines(await read(csvFile(csvRows(payments)))));
  });

  it('newest first, and each text with its own payment', async () => {
    const got = await readShape(PAYMENTS, { newestFirst: true });
    expect(lines(got)).toEqual(lines(await read(csvFile(csvRows(PAYMENTS)))).reverse());
    if (got.outcome !== 'read') throw new Error('not read');
    expect(got.entries.at(-1)!.description).toContain('512345678901');
    expect(got.entries.at(-2)!.description).not.toContain('512345678901');
  });

  it('(a) without the word "Balance" over the balances', async () => {
    expect(await readShape(PAYMENTS, { balanceHeading: 'Sum' })).toEqual(notProved('no_headings'));
    const moved = pdfWithoutHeadings(PAYMENTS).map((page) => page.map((w) => (w.text === 'Balance' ? { ...w, x: 300 } : w)));
    expect(await read(pdf(moved))).toEqual(notProved('no_headings'));
  });

  it('(b) a line with a date that has two amounts, or none', async () => {
    const pages = pdfWithoutHeadings(PAYMENTS);
    const third = pages[0]!.filter((w) => w.x === 82)[2]!.y;
    const dash = pages[0]!.find((w) => w.y === third && w.text === '-' && w.x > 310)!;
    expect(await read(pdf([pages[0]!.map((w) => (w === dash ? { ...w, x: w.x - 15, text: '1.00' } : w))]))).toMatchObject({ outcome: 'not_proved' });
    expect(await read(pdf([pages[0]!.filter((w) => !(w.y === third && w.x > 310 && w.x < 500))]))).toMatchObject({ outcome: 'not_proved' });
  });

  it('(b) ⛔ the LAST payment, its amount printed as "500": no later balance would show that it is missing', async () => {
    // Cash, so that no payment number in its text gives it away either.
    const pages = pdfWithoutHeadings([...PAYMENTS, { date: '2026-12-20', text: 'CASH DEPOSIT PATNA', amount: 500 }]);
    expect(await read(pdf(pages))).toMatchObject({ outcome: 'read' });
    const y = pages[0]!.filter((w) => w.x === 82).at(-1)!.y;
    const odd = pages[0]!.map((w) => (w.y === y && w.text === '500.00' ? { ...w, text: '500' } : w));
    expect(odd).not.toEqual(pages[0]);
    expect(await read(pdf([odd]))).toEqual(notProved('ambiguous'));
  });

  it('(c) a balance that does not follow; amounts in one column only', async () => {
    const pages = pdfWithoutHeadings(PAYMENTS);
    const last = Math.max(...pages[0]!.filter((w) => w.y === pages[0]!.filter((v) => v.x === 82)[4]!.y).map((w) => w.x));
    const y = pages[0]!.filter((w) => w.x === 82)[4]!.y;
    expect(await read(pdf([pages[0]!.map((w) => (w.y === y && w.x === last ? { ...w, text: '9,999.99' } : w))]))).toEqual(notProved('balance'));
    expect(await readShape(PAYMENTS.filter((p) => p.amount > 0))).toEqual(notProved('no_headings'));
  });

  it('(c) ⛔ both ways of naming the columns follow: equal deposits, one of them a negative withdrawal', async () => {
    const same = Array.from({ length: 4 }, (_, i): Payment => ({ date: `2026-12-0${i + 1}`, text: `UPI/CR/51234567890${i}/MEMBER ${i}`, amount: 500 }));
    for (const creditFirst of [false, true]) {
      const [page] = pdfWithoutHeadings(same, { creditFirst }) as [Placed[]];
      const y = page.filter((w) => w.x === 82)[2]!.y;
      const [deposits, withdrawals] = creditFirst ? [383, 480] : [480, 383];
      const moved = page.map((w) =>
        w.y !== y ? w : w.text === '500.00' && w.x < 500 ? { ...w, x: withdrawals - 7 * 4.8, text: '-500.00' } : w.text === '-' && w.x > 310 ? { ...w, x: deposits - 4.8 } : w,
      );
      expect(moved).not.toEqual(page);
      expect(await read(pdf([moved]))).toEqual(notProved('ambiguous'));
    }
  });

  it('(d) gaps between payments no wider than inside one: nothing says whose text it is', async () => {
    expect(await readShape(PAYMENTS, { gap: 9 })).toEqual(notProved('ambiguous'));
    expect(await readShape(PAYMENTS, { gap: 10 })).toEqual(notProved('ambiguous'));
  });

  it('(e) two dates that differ on a deposit; on a withdrawal they may', async () => {
    const next = (iso: string): string => iso.replace(/\d\d$/, (d) => String(Number(d) + 1).padStart(2, '0'));
    expect(await readShape(PAYMENTS, { valueDate: (iso, i) => (PAYMENTS[i]!.amount > 0 && i > 0 ? next(iso) : iso) })).toEqual(notProved('dates'));
    expect((await readShape(PAYMENTS, { valueDate: (iso, i) => (PAYMENTS[i]!.amount < 0 ? next(iso) : iso) })).outcome).toBe('read');
  });

  it('the proofs of every other file hold here too: a deposit that names a channel and shows no number', async () => {
    expect(await readShape(PAYMENTS.map((p, i) => (i === 0 ? { ...p, text: 'UPI/CR/NO NUMBER' } : p)))).toEqual(notProved('payment_number'));
  });
});

describe('a PDF without text to read (AC2, DL3)', () => {
  it('a scan, and text that comes out as nonsense, are refused', async () => {
    expect(await read(pdf([[]]))).toEqual({ outcome: 'refused', reason: 'no_text' });
    const nonsense = pdfPages(PAYMENTS, WRAPS_BELOW).map((page) => page.map((w) => ({ ...w, text: w.text.replace(/[\x21-\x7e]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 128)) })));
    expect(await read(pdf(nonsense))).toEqual({ outcome: 'refused', reason: 'no_text' });
  });

  it('counted over all pages: a scanned cover before a real statement is no scan', async () => {
    expect((await read(pdf([[], ...pdfPages(PAYMENTS, WRAPS_BELOW)]))).outcome).toBe('read');
  });

  it('a date on one page and an amount on another are not a statement', async () => {
    expect(await read(pdf([[{ x: 40, y: 700, text: '02-12-2026' }], [{ x: 40, y: 700, text: '500.00' }]]))).toEqual({ outcome: 'refused', reason: 'no_text' });
  });
});

describe('a locked PDF', () => {
  const pages = pdfPages(PAYMENTS, WRAPS_BELOW);
  it('is asked for its password before anything is said about its text', async () => {
    const locked = pdf(pages, { lock: { user: 'RAME1987', owner: 'bank' } });
    expect(await read(locked)).toEqual({ outcome: 'locked' });
    expect(await read(locked, ['wrong'])).toEqual({ outcome: 'locked' });
    const opened = await read(locked, ['wrong', 'RAME1987']);
    expect(lines(opened)).toHaveLength(PAYMENTS.length);
    expect(opened).toMatchObject({ password: 'RAME1987' });
    expect(await read(pdf([[]], { lock: { user: 'x', owner: 'bank' } }))).toEqual({ outcome: 'locked' });
  });
  it("with only an owner's lock opens without one", async () => {
    expect(await read(pdf(pages, { lock: { user: '', owner: 'bank' } }))).toMatchObject({ outcome: 'read', password: null });
  });
});

it('the made-up balances are right', () => {
  expect(balances(PAYMENTS).at(-1)).toBe(2574.05);
});
