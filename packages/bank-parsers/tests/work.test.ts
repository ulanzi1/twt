// What a file may cost the SERVER after its thread has ended — Story 7.19 (AC10; code review of 2026-12-27). The headings, the proof and the
// payment numbers run on the server's own thread, on what a stranger sent. Measured before the fix: an amount of 2,000 blanks took 5 seconds and grew with
// the cube of its length (days, at the longest cell); the line breaks and the address that never ends 2 to 7 seconds each. The date, the address that never
// starts and the PDF cases were never slow: they are ceilings.
import { describe, expect, it } from 'vitest';

import { checkListAgainstFile, type ListedDeposit } from '../src/index.js';
import { parseBalance, parseDate, parseMoney } from '../src/cells.js';
import { OPEN_FILE_LIMITS } from '../src/open-file.js';
import { withoutLineBreaks } from '../src/payment-number.js';
import { pdfRows, type PdfPage, type PlacedWord } from '../src/pdf-rows.js';
import { readTable } from '../src/prove.js';
import { atOnce } from '../src/turns.js';
import { extractVpa } from '../src/words.js';
import { csvFile, csvRows, pdfFile, pdfPages, WRAPS_BELOW, type Payment } from './support/files.js';

const LONG = OPEN_FILE_LIMITS.cellChars;
/** The PROCESSOR's time, ⛔ the clock: what this process waited for on a busy machine is not counted (Story 7.27, AC7). */
function cpuMs(work: () => unknown): number {
  const from = process.cpuUsage();
  work();
  const { user, system } = process.cpuUsage(from);
  return (user + system) / 1000;
}
/**
 * Backstops, ⛔ speed budgets. On a quiet machine the cells take 14 thousandths of a second at most and the balances 153; the code they are here for took 2
 * to 7 seconds, so ⛔ never 2 seconds or more.
 */
const [CELL_MS, BALANCES_MS] = [1_000, 1_500];

describe('the longest cell a file may hold', () => {
  it.each<[string, () => unknown]>([
    ['an amount of blanks', () => parseMoney(`(${' '.repeat(LONG - 3)}x1`)],
    ['a balance of blanks', () => parseBalance(`(${' '.repeat(LONG - 3)}x1`)],
    ['a date of blanks', () => parseDate(`01/01/2026${' '.repeat(LONG - 11)}x`)],
    ['letters before a line break', () => withoutLineBreaks(`${'a'.repeat(LONG - 3)} \nb`)],
    ['nothing but line breaks', () => withoutLineBreaks('a\n'.repeat(LONG / 2))],
    ['an address that never ends', () => extractVpa(`${'a.'.repeat(LONG / 2 - 1)}@`)],
    ['an address that never starts', () => extractVpa('a@'.repeat(LONG / 2))],
  ])('%s', (_name, work) => {
    expect(cpuMs(work)).toBeLessThan(CELL_MS);
  });

  it('the address is still found where it was', () => {
    expect(extractVpa('UPI/CR/1/RAM/ram.k-1@oksbi/x')).toBe('ram.k-1@oksbi');
    expect(extractVpa('Contact@Bank, then a@x.y, -.ram@ybl')).toBe('ram@ybl');
    expect(extractVpa('ram@ybl1 only')).toBeNull();
    expect(extractVpa('r@ybl')).toBeNull();
  });
});

describe('a file that prints its balances a great many times', () => {
  it('is not compared pair by pair', () => {
    const rows = [
      { cells: ['Date', 'Narration', 'Debit', 'Credit', 'Balance'] },
      { cells: ['02/12/2026', 'CASH', '', '1.00', ''] },
      ...Array.from({ length: 50_000 }, () => ({ cells: ['Opening Balance 1.00'] })),
      ...Array.from({ length: 50_000 }, () => ({ cells: ['Closing Balance 2.00'] })),
    ];
    let outcome: unknown;
    expect(cpuMs(() => (outcome = atOnce(readTable(rows, { bankName: 'X', addedOn: '2026-12-31', window: {} }))))).toBeLessThan(BALANCES_MS);
    expect(outcome).toMatchObject({ ok: true });
  });
});

/**
 * A backstop against a runaway, ⛔ a speed budget: these shapes take under half a second on a quiet machine and were never slow (the header). At 5 s
 * they failed only where the machine was full (5.5 s at load 23, with the reader no slower).
 */
const PDF_CEILING_MS = 15_000;

describe('the largest PDF the thread may hand over', () => {
  /** The headings of a made-up statement, then what the case puts below them. */
  const headings = (): PlacedWord[] =>
    pdfPages([{ date: '2026-12-01', text: 'x', amount: 1 } satisfies Payment], WRAPS_BELOW)[0]!
      .filter((w) => w.y === 775)
      .flatMap(({ x, y, text }) => [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], x0: x + m.index * 4.8, x1: x + (m.index + m[0].length) * 4.8, y, h: 8 })));
  const word = (text: string, x0: number, y: number): PlacedWord => ({ text, x0, x1: x0 + text.length * 4.8, y, h: 8 });
  const pagesOf = (perPage: (at: number) => PlacedWord[]): PdfPage[] => {
    const pages: PdfPage[] = [];
    for (let count = 0; count < OPEN_FILE_LIMITS.words; count += OPEN_FILE_LIMITS.pageWords) {
      const words = headings();
      for (let i = 0; words.length < OPEN_FILE_LIMITS.pageWords; i += 1) words.push(...perPage(i));
      pages.push({ words: words.slice(0, OPEN_FILE_LIMITS.pageWords) });
    }
    return pages;
  };

  it.each<[string, (i: number) => PlacedWord[]]>([
    ['payments, each at a place of its own', (i) => [word('01-12-2026', 40, 700 - i * 9), word(`text${i}`, 130 + (i % 97) * 1.7, 700 - i * 9), word('5.00', 671 + (i % 89) / 100, 700 - i * 9), word('5.00', 751, 700 - i * 9)]],
    ['texts that belong to nothing, with a number in each', (i) => [word(String(512_345_670_000 + i), 130 + (i % 97) * 1.7, 700 - i * 40)]],
    ['everything on one line', (i) => [word('x', 40 + i * 0.01, 700)]],
    ['headings and more headings', (i) => headings().map((w) => ({ ...w, y: 700 - i * 40 }))],
  ])('%s', (_name, perPage) => {
    const pages = pagesOf(perPage);
    expect(cpuMs(() => atOnce(pdfRows(pages)))).toBeLessThan(PDF_CEILING_MS);
  }, 2 * PDF_CEILING_MS);

  it('no headings at all: payments one below the other, a text and a gap of its own size after each', () => {
    let y = 1e6;
    const pages = Array.from({ length: OPEN_FILE_LIMITS.words / OPEN_FILE_LIMITS.pageWords }, (): PdfPage => {
      const words = [word('Balance', 751, y + 50)];
      for (let i = 0; words.length < OPEN_FILE_LIMITS.pageWords - 6; i += 1) {
        words.push(word('01-12-2026', 40, y), word('CASH', 130, y), word('5.00', i % 2 ? 571 : 671, y), word('5.00', 751, y), word('more', 130, y - 9 - (i % 50) / 100));
        y -= 40 + (i % 97);
      }
      return { words };
    });
    expect(cpuMs(() => atOnce(pdfRows(pages)))).toBeLessThan(PDF_CEILING_MS);
  }, 2 * PDF_CEILING_MS);
});

describe('the check of a list (Story 7.17): 5,000 deposits, all of one day and one amount', () => {
  const upi = (n: number): string => `5${String(10_000_000_000 + n)}`;
  const payments = Array.from({ length: 5_000 }, (_, i): Payment => ({ date: '2026-12-03', text: `UPI/CR/${upi(i)}/MEMBER`, amount: 500 }));
  const file = pdfFile(payments, { ...WRAPS_BELOW, refColumn: false, perPage: 28 }); // 179 pages
  const check = (lines: readonly ListedDeposit[]) =>
    checkListAgainstFile({ bytes: file, lines, entered: payments.map((_, i) => upi(i)), context: { bankName: 'X', addedOn: '2026-12-31', window: {} } });
  const line = (n: number): ListedDeposit => ({ date: '2026-12-03', paise: 50_000, number: upi(n) });

  it.each<[string, readonly ListedDeposit[], number]>([
    ['the right list, in the opposite order', payments.map((_, i) => line(4_999 - i)), 0],
    // Every number moved to its neighbour, and one that nobody has: one long chain, and no pairing for the last.
    ['a chain through the whole list', payments.map((_, i) => line(i + 1)), 2],
    // Each line "used twice", all but one paired with nothing, and the 4,999 left-out numbers of one day told once.
    ['one number five thousand times', payments.map(() => line(7)), 10_000],
  ])('%s', async (_name, lines, doubts) => {
    const got = await check(lines);
    if (got.outcome !== 'agrees') throw new Error(JSON.stringify(got).slice(0, 200)); // `limits`: our own work took more than its 20 seconds
    expect(got.doubts).toHaveLength(doubts);
  }, 60_000); // the opening may take 10 seconds and our own work 20
});

describe('the check of a list (Story 7.28): 5,000 payments, and every number taken from the wrong side', () => {
  const upi = (n: number): string => `5${String(10_000_000_000 + n)}`;
  const isMember = (i: number): boolean => i % 7 !== 3;
  // 179 payments a day, over 28 days. The number stands below the line.
  const payments = Array.from({ length: 5_000 }, (_, i): Payment => ({
    date: `2026-12-${String(Math.floor(i / 179) + 1).padStart(2, '0')}`, text: isMember(i) ? `BY UPI CR|${upi(i)}/MEMBER` : 'ATM WDL PATNA', amount: isMember(i) ? 500 : -100,
  }));
  const file = pdfFile(payments, { perPage: 28, wrap: (t) => ({ lines: t.split('|'), on: 0 }) });
  const listWith = (numberOf: (i: number) => string | null): ListedDeposit[] => payments.flatMap((p, i) => (p.amount > 0 ? [{ date: p.date, paise: 50_000, number: numberOf(i) }] : []));

  it.each<[string, readonly ListedDeposit[], readonly string[]]>([
    ['the right list', listWith(upi), []],
    ['the wrong side', listWith((i) => (i > 0 && isMember(i - 1) ? upi(i - 1) : null)), ['number_other_side']],
  ])('%s', async (_name, lines, doubts) => {
    const got = await checkListAgainstFile({ bytes: file, lines, entered: [], context: { bankName: 'X', addedOn: '2026-12-31', window: {} } });
    if (got.outcome !== 'agrees') throw new Error(JSON.stringify(got).slice(0, 200)); // `limits`: our own work took more than its 20 seconds
    expect(got.doubts.map((d) => d.code)).toEqual(doubts);
  }, 60_000); // the opening may take 10 seconds and our own work 20
});

describe('the check of a list (Story 7.28): a file with a very long foot', () => {
  // The foot is the text below the last payment: the count reads it line by line, and asks "NEFT?" of all of it once, not once for each line.
  it('20,000 rows of words under the last payment: it answers', async () => {
    const payments: Payment[] = ['BY UPI CR', 'BY UPI CR', 'BY UPI CR'].map((text, i) => ({ date: `2026-12-0${i + 2}`, text, amount: 500 }));
    const [a, b] = ['500000000001', '500000000002'];
    const rows = csvRows(payments);
    const off = (text: string): string[] => ['', text, '', '', '', ''];
    const bytes = csvFile([rows[0]!, off(`${a}/MEMBER`), rows[1]!, off(`${b}/MEMBER`), rows[2]!, ...Array.from({ length: 20_000 }, () => off('terms and conditions apply'))]);
    const lines = payments.map((p, i): ListedDeposit => ({ date: p.date, paise: 50_000, number: [a, b, null][i]! }));
    const got = await checkListAgainstFile({ bytes, lines, entered: [], context: { bankName: 'X', addedOn: '2026-12-31', window: {} } });
    if (got.outcome !== 'agrees') throw new Error(JSON.stringify(got).slice(0, 200)); // `limits`: our own work took more than its 20 seconds
    expect(got.doubts).toEqual([]);
  }, 60_000);
});
