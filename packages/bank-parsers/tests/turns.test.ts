// Our own work in short turns — Story 7.27 (AC1). ⛔ No milliseconds are compared: the clock is made up, and TURNS are counted.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StatementReaderBusyError, checkListAgainstFile, readStatementFile, type ListedDeposit } from '../src/index.js';
import type { Cell } from '../src/cells.js';
import { openFile, type OpenedFile } from '../src/open-file.js';
import type { PdfPage } from '../src/pdf-rows.js';
import { OutOfTime, atOnce, inTurns, type Work } from '../src/turns.js';
import { CSV_HEADINGS, csvFile, csvRows, pdf, pdfPages, pdfWithoutHeadings, workbook, WRAPS_BELOW, type Payment, type PdfShape, type Placed } from './support/files.js';

vi.mock('../src/open-file.js', async (load) => ({ ...(await load<typeof import('../src/open-file.js')>()), openFile: vi.fn() }));
const thread = vi.mocked(openFile);

// Twenty thousandths of a second at every look: every `yield` ends a turn.
beforeEach(() => {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += 20));
});
afterEach(() => {
  vi.restoreAllMocks();
  thread.mockReset();
});

const LATER = Number.MAX_SAFE_INTEGER;
const context = { bankName: 'X', addedOn: '2026-12-31', window: {} };
const upi = (n: number): string => `5${String(10_000_000_000 + n)}`;
const payments = Array.from({ length: 1_500 }, (_, i): Payment => ({ date: '2026-12-03', text: `UPI/CR/${upi(i)}/MEMBER`, amount: 500 }));
const asPages = (placed: readonly (readonly Placed[])[]): PdfPage[] =>
  placed.map((words) => ({
    words: words.flatMap(({ x, y, text, size = 8 }) => [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], x0: x + m.index * size * 0.6, x1: x + (m.index + m[0].length) * size * 0.6, y, h: size }))),
  }));
const opened = (shape: PdfShape): OpenedFile => ({ outcome: 'opened', passwordIndex: null, pages: asPages(pdfPages(payments, { ...shape, refColumn: false, perPage: 28 })) });
const pages = opened(WRAPS_BELOW);
const right = payments.map((_, i): ListedDeposit => ({ date: '2026-12-03', paise: 50_000, number: upi(i) }));
const aPdf = pdf([[{ x: 1, y: 1, text: 'a' }]]);

/** How often the server could do its other work while this was done. */
async function turnsBeside(work: () => Promise<unknown>): Promise<number> {
  let turns = 0;
  let done = false;
  const next = (): void => {
    if (done) return;
    turns += 1;
    setImmediate(next);
  };
  setImmediate(next);
  await work();
  done = true;
  return turns;
}

describe('the server goes on while a file is worked on', () => {
  const table = (rows: readonly (readonly Cell[])[], name = ','): OpenedFile => ({ outcome: 'opened', tables: [{ name, rows: [CSV_HEADINGS, ...rows] }] });
  const many = Array.from({ length: 30_000 }, (_, i) => ['01/12/2026', `UPI/CR/${upi(i)}/RAM`, '', '', '1.00', `${i + 1}.00`]);
  const blank = ['', '', '', '', '', ''];
  const mixed = payments.map((p, i): Payment => (i % 7 === 3 ? { ...p, text: 'ATM WDL PATNA', amount: -100 } : p)); // two columns of amounts
  const withoutHeadings: OpenedFile = { outcome: 'opened', passwordIndex: null, pages: asPages(pdfWithoutHeadings(mixed, { perPage: 12 })) };
  const wrong = right.map((l, i) => ({ ...l, number: upi(i + 50_000) }));
  // Three payments whose numbers stand on the rows below them, the last one without: all of the foot is asked for it.
  const withFoot = [2, 3, 4].flatMap((day, i) => [[`0${day}/12/2026`, 'BY UPI CR', '', '', '500.00', `${(i + 1) * 500}.00`], ['', i < 2 ? `${upi(i)}/MEMBER` : 'terms', '', '', '', '']]).concat(Array.from({ length: 30_000 }, () => ['', 'terms and conditions', '', '', '', '']));
  const footList = [2, 3, 4].map((day, i): ListedDeposit => ({ date: `2026-12-0${day}`, paise: 50_000, number: i < 2 ? upi(i) : null }));
  const check = (bytes: Uint8Array, lines: readonly ListedDeposit[]) => () => checkListAgainstFile({ bytes, lines, entered: [], context });
  const read = (bytes: Uint8Array) => () => readStatementFile({ bytes, context });
  const book = workbook({ S: [['a']] });

  // ⭐ Each floor is a little under what was counted (behind it): with low ones, a whole function stopped yielding and nobody saw it.
  it.each<[string, OpenedFile, () => Promise<{ readonly outcome: string }>, string, number]>([
    ['the check of a list: every deposit is looked at', pages, check(aPdf, right.slice(1)), 'disagrees', 39_410], // 39,420
    ['… and paired off, three times', pages, check(aPdf, right), 'agrees', 43_960], // 43,972
    ['… and a number that is not in the file is looked for at every deposit', pages, check(aPdf, wrong), 'agrees', 45_410], // 45,424
    ['… in a table, whose rows are joined to their payments', table(many), check(csvFile([]), []), 'disagrees', 451_400], // 451,413
    ['… with a long foot under its last payment', table(withFoot), check(csvFile([]), footList), 'agrees', 2_196], // 2,206
    ['the reading of a PDF', opened({ wrap: (text) => ({ lines: [text], on: 0 }) }), read(aPdf), 'read', 330], // 338
    ['… whose headings are shapes', withoutHeadings, read(aPdf), 'read', 655], // 658
    ['… the same, for a list', withoutHeadings, check(aPdf, []), 'disagrees', 27_810], // 27,823
    ['… that shows no statement', { outcome: 'opened', passwordIndex: null, pages: Array.from({ length: 300 }, () => ({ words: [] })) }, read(aPdf), 'refused', 299], // 301
    ['the reading of a table', table(many), read(csvFile([])), 'read', 350], // 356
    ['… with a long foot', table([...csvRows(), blank, ['Date', 'Charge', 'Tax', '', '', ''], ...Array.from({ length: 30_000 }, () => ['x', 'some words', '3.00', '', '', ''])]), read(csvFile([])), 'read', 468], // 473
    ['… of a workbook, with a long sheet that is no statement', { outcome: 'opened', tables: [{ name: 'a', rows: [CSV_HEADINGS, ...csvRows()] }, { name: 'b', rows: Array.from({ length: 30_000 }, () => ['words', '1']) }] }, read(book), 'read', 248], // 254
  ])('⭐ %s', async (_name, file, work, outcome, floor) => {
    thread.mockResolvedValueOnce(file);
    let got: { readonly outcome: string } | undefined;
    const turns = await turnsBeside(async () => (got = await work()));
    expect(got).toMatchObject({ outcome });
    expect(turns).toBeGreaterThan(floor);
  });
});

describe('a payment’s line with very many cells (7.27-CR-W11)', () => {
  const check = (extra: number) => {
    thread.mockResolvedValueOnce({ outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, ['01/12/2026', 'BY CASH', '', '', '500.00', '500.00', ...Array<string>(extra).fill('x')]] }] });
    return turnsBeside(() => checkListAgainstFile({ bytes: csvFile([]), lines: [{ date: '2026-12-01', paise: 50_000, number: null }], entered: [], context }));
  };

  it('⭐ takes turns between its cells', async () => {
    const [none, many] = [await check(0), await check(25_600)];
    // 100 turns where the row is asked whether it is a heading, and 100 where its numbers are read.
    expect(many - none).toBeGreaterThanOrEqual(195);
  });
});

describe('several files in hand', () => {
  const told: string[] = [];
  beforeEach(() => void told.splice(0));
  function* steps(name: string, count: number, end: () => void = () => undefined): Work<string> {
    for (let i = 1; i <= count; i += 1) {
      told.push(`${name}${i}`);
      yield;
    }
    end();
    return name;
  }

  it('⭐ one turn at a time for all of them: their steps alternate, and neither waits for the other’s end', async () => {
    expect(await Promise.all([inTurns(steps('a', 3), LATER), inTurns(steps('b', 5), LATER)])).toEqual(['a', 'b']);
    expect(told).toEqual(['a1', 'b1', 'a2', 'b2', 'a3', 'b3', 'b4', 'b5']);
  });

  it('⛔ never two in one turn of the server: it does its other work between any two of them', async () => {
    let turn = 0;
    const seen: number[] = [];
    function* note(): Work<void> {
      for (let i = 0; i < 4; i += 1) {
        seen.push(turn);
        yield;
      }
    }
    let done = false;
    const count = (): void => {
      turn += 1;
      if (!done) setImmediate(count);
    };
    setImmediate(count);
    await Promise.all([inTurns(note(), LATER), inTurns(note(), LATER), inTurns(note(), LATER)]);
    done = true;
    expect(new Set(seen).size).toBe(12);
  });

  it('one that throws, or runs out of time, leaves the others going, and the next one after them', async () => {
    const fault = (): void => { throw new TypeError('x'); };
    const got = await Promise.allSettled([inTurns(steps('a', 2, fault), LATER), inTurns(steps('b', 9), 0), inTurns(steps('c', 4), LATER)]);
    expect(got.map((g) => (g.status === 'rejected' ? (g.reason as Error).constructor : g.value))).toEqual([TypeError, OutOfTime, 'c']);
    expect(told.filter((t) => t.startsWith('b'))).toEqual([]); // its queued turn had already expired: no step runs
    expect(await inTurns(steps('d', 2), LATER)).toBe('d');
  });

  it('several steps in one turn, while it is not over', async () => {
    vi.mocked(performance.now).mockReturnValue(0);
    await Promise.all([inTurns(steps('a', 3), LATER), inTurns(steps('b', 2), LATER)]);
    expect(told).toEqual(['a1', 'a2', 'a3', 'b1', 'b2']);
  });

  it('the same work in one piece gives the same answer', () => {
    expect(atOnce(steps('a', 3))).toBe('a');
  });
});

describe('⛔ no more than two files are open at once, until our own work on them is done: an open file is large', () => {
  const check = () => checkListAgainstFile({ bytes: aPdf, lines: right, entered: [], context });
  /** Every `openFile` from now on: how many files are open, and the most there were. */
  function counting(answer: () => Promise<OpenedFile>) {
    const seen = { most: 0, opened: 0, inHand: 0, done: () => void (seen.inHand -= 1) };
    thread.mockImplementation(async () => {
      await new Promise((resolve) => setImmediate(resolve)); // so that a file that has just ended is counted out first
      seen.opened += 1;
      seen.inHand += 1;
      seen.most = Math.max(seen.most, seen.inHand);
      return answer();
    });
    return seen;
  }

  it('⭐ four lists: the third is opened only when one of the first two is done', async () => {
    const seen = counting(async () => pages);
    const got = await Promise.all([1, 2, 3, 4].map(() => check().finally(seen.done)));
    expect(got.map((g) => g.outcome)).toEqual(['agrees', 'agrees', 'agrees', 'agrees']);
    expect(seen).toMatchObject({ opened: 4, most: 2 });
  });

  it('⛔ no place is held while the passwords are fetched: two slow ones leave room for a third file (7.27-CR-W7)', async () => {
    thread.mockResolvedValueOnce({ outcome: 'locked' }).mockResolvedValueOnce({ outcome: 'locked' }).mockResolvedValue(pages);
    const given: (() => void)[] = [];
    const passwords = () => new Promise<readonly string[]>((resolve) => given.push(() => resolve([])));
    const slow = [1, 2].map(() => checkListAgainstFile({ bytes: aPdf, lines: right, entered: [], context, passwords }));
    await vi.waitFor(() => expect(given).toHaveLength(2));
    expect((await check()).outcome).toBe('agrees'); // while both are still asked
    for (const give of given) give();
    expect(await Promise.all(slow)).toMatchObject([{ reason: 'locked' }, { reason: 'locked' }]);
  });

  it('⭐ a locked file takes a place again for the opening with its passwords: still no more than two (7.27-CR-W7)', async () => {
    const seen = counting(async () => pages);
    const counted = thread.getMockImplementation()!;
    thread.mockImplementation(async (file, asked) => (file.passwords.length === 0 ? { outcome: 'locked' } : counted(file, asked)));
    const passwords = async () => ['secret'];
    const got = await Promise.all([1, 2, 3, 4].map(() => checkListAgainstFile({ bytes: aPdf, lines: right, entered: [], context, passwords }).finally(seen.done)));
    expect(got.map((g) => g.outcome)).toEqual(['agrees', 'agrees', 'agrees', 'agrees']);
    expect(seen).toMatchObject({ opened: 4, most: 2 });
  });

  it('⛔ found locked, then ended by a limit before it opens: nobody tried, so nothing is said of the file', async () => {
    thread.mockResolvedValueOnce({ outcome: 'locked' }).mockResolvedValueOnce({ outcome: 'limits' });
    await expect(checkListAgainstFile({ bytes: aPdf, lines: right, entered: [], context, passwords: async () => ['secret'] })).rejects.toThrow(StatementReaderBusyError);
  });

  it('a place comes back after a file that is locked, that cannot be read, and that fails', async () => {
    const answers: (() => Promise<OpenedFile>)[] = [
      async () => ({ outcome: 'locked' }), async () => ({ outcome: 'limits' }), async () => ({ outcome: 'opened', passwordIndex: null, pages: null as never }),
      async () => { throw new Error('no thread'); },
    ];
    for (const answer of answers) {
      thread.mockImplementation(answer);
      for (let i = 0; i < 3; i += 1) await check().catch(() => undefined);
    }
    thread.mockReset();
    thread.mockResolvedValue(pages);
    expect((await Promise.all([check(), check(), check()])).map((g) => g.outcome)).toEqual(['agrees', 'agrees', 'agrees']);
  });
});
