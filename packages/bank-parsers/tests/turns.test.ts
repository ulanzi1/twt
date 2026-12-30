// Our own work in short turns — Story 7.27 (AC1). ⛔ No milliseconds are compared: the clock is made up, and TURNS are counted.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkListAgainstFile, readStatementFile, type ListedDeposit } from '../src/index.js';
import { openFile, type OpenedFile } from '../src/open-file.js';
import type { PdfPage } from '../src/pdf-rows.js';
import { OutOfTime, atOnce, inTurns, type Work } from '../src/turns.js';
import { CSV_HEADINGS, csvFile, csvRows, pdf, pdfPages, WRAPS_BELOW, type Payment, type PdfShape } from './support/files.js';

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
const opened = (shape: PdfShape): OpenedFile => ({
  outcome: 'opened', passwordIndex: null,
  pages: pdfPages(payments, { ...shape, refColumn: false, perPage: 28 }).map((words): PdfPage => ({
    words: words.flatMap(({ x, y, text }) => [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], x0: x + m.index * 4.8, x1: x + (m.index + m[0].length) * 4.8, y, h: 8 }))),
  })),
});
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
  it('⭐ the check of a list', async () => {
    thread.mockResolvedValueOnce(pages);
    let got: unknown;
    const turns = await turnsBeside(async () => (got = await checkListAgainstFile({ bytes: aPdf, lines: right, entered: [], context })));
    expect(got).toMatchObject({ outcome: 'agrees', doubts: [] });
    expect(turns).toBeGreaterThan(1_500); // the pairing alone looks up once for each deposit
  });

  it('⭐ the pairing is not the only part that takes turns: the rows, the proof, the deposits and the sides do', async () => {
    // A list that lacks one line is answered before any pairing.
    thread.mockResolvedValueOnce(pages);
    const turns = await turnsBeside(async () => expect(await checkListAgainstFile({ bytes: aPdf, lines: right.slice(1), entered: [], context })).toMatchObject({ outcome: 'disagrees' }));
    expect(turns).toBeGreaterThan(100);
  });

  it('⭐ the reading of a family’s file, a PDF and a table', async () => {
    thread.mockResolvedValueOnce(opened({ wrap: (text) => ({ lines: [text], on: 0 }) }));
    let got: unknown;
    expect(await turnsBeside(async () => (got = await readStatementFile({ bytes: aPdf, context })))).toBeGreaterThan(100);
    expect(got).toMatchObject({ outcome: 'read' });
    const rows = Array.from({ length: 30_000 }, (_, i) => ['01/12/2026', `UPI/CR/${upi(i)}/RAM`, '', '', '1.00', `${i + 1}.00`]);
    thread.mockResolvedValueOnce({ outcome: 'opened', tables: [{ name: ',', rows: [CSV_HEADINGS, ...rows] }] });
    expect(await turnsBeside(async () => (got = await readStatementFile({ bytes: csvFile(csvRows()), context })))).toBeGreaterThan(200);
    expect(got).toMatchObject({ outcome: 'read' });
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
    expect(told.filter((t) => t.startsWith('b'))).toEqual(['b1']);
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
