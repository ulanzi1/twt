// Story 7.27 review: measure work between yields, never milliseconds on a busy machine.
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Cell } from '../src/cells.js';
import { paymentsWithoutNumber } from '../src/check-list.js';
import { TEXT_COLUMNS, columnsOfRow } from '../src/columns.js';
import { withNear } from '../src/pdf-rows.js';
import { findPaymentNumber, isMobile, numbersAroundInTurns, numbersIn, numbersPrinted, savedPaymentNumber } from '../src/payment-number.js';
import { checkListAgainstFile } from '../src/index.js';
import { rowsOfFile, withinTime } from '../src/read-file.js';
import { atOnce, inTurns, OutOfTime } from '../src/turns.js';
import { CSV_HEADINGS, csvFile } from './support/files.js';

vi.mock('../src/payment-number.js', async (load) => {
  const real = await load<typeof import('../src/payment-number.js')>();
  return { ...real, findPaymentNumber: vi.fn(real.findPaymentNumber), numbersIn: vi.fn(real.numbersIn) };
});

afterEach(() => vi.restoreAllMocks());

/** The same rule in one piece, plainly written: what the scan in turns must give, in the same order. */
function numbersAround(text: string): ReadonlySet<string> {
  const lines = text.split(/\r?\n/);
  const found = new Set(numbersPrinted(text));
  for (let i = 1; i < lines.length; i += 1) {
    const [tail, head] = [/[A-Za-z0-9]*$/.exec(lines[i - 1]!.slice(-23))![0], /^[A-Za-z0-9]*/.exec(lines[i]!)![0]];
    if (!/\d/.test(tail) || !/\d/.test(head) || lines[i]![head.length] === '@') continue; // an address is no number
    const word = `${tail}${head}`;
    const number = isMobile(word) ? null : savedPaymentNumber(word);
    if (number !== null) found.add(number);
  }
  return found;
}

describe('the deadline surrounds every step (7.27-CR-W1)', () => {
  it('does not start work whose queued turn is already out of time', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0);
    const started = vi.fn();
    const work = (function* () { started(); yield; return 'answer'; })();
    const pending = inTurns(work, 20_000);
    clock.mockReturnValue(25_000);
    await expect(pending).rejects.toBeInstanceOf(OutOfTime);
    expect(started).not.toHaveBeenCalled();
  });

  it('refuses a final result that crossed the deadline without yielding again', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0);
    const work = (function* () { yield; clock.mockReturnValue(20_001); return 'answer'; })();
    await expect(inTurns(work, 20_000)).rejects.toBeInstanceOf(OutOfTime);
  });

  it('marks an expired no-heading reading as out of time, rather than saving its ordinary reason', async () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(0);
    const pending = withinTime(rowsOfFile({ kind: 'text', opened: { outcome: 'opened', tables: [{ name: ',', rows: [['no headings']] }] } }));
    clock.mockReturnValue(25_000);
    await expect(pending).resolves.toEqual({ ok: false, reason: 'limits', outOfTime: true });
  });
});

describe('the neighbouring text is scanned in parts (7.27-CR-W2)', () => {
  it('takes turns inside a long footer and still finds a number at its end', () => {
    const work = numbersAroundInTurns(`${'terms and conditions\n'.repeat(99_000)}UPI/CR/512345678901`);
    let turns = 0;
    for (;;) {
      const step = work.next();
      if (step.done) {
        expect(step.value).toEqual(new Set(['512345678901']));
        break;
      }
      turns += 1;
    }
    expect(turns).toBeGreaterThan(300);
  });

  it.each([
    'UPI/CR/5123456\n78901/RAM',
    '512345\n678901\n512345\n678902',
    'UPI/CR/919876543210\n512345678901@ybl',
    'NEFT/SBIN52601\r\n0123456/X',
    'ICIa9b8c7d6e5f4\n512345678901/x',
    `UPI/${'CR /\n'.repeat(1_000)}919876543210/X`,
    `UPI/${' '.repeat(70_000)}919876543210/X`,
    `${'a'.repeat(70_000)}512345678901 ${' '.repeat(70_000)}512345678902`,
  ].map((text, label) => ({ text, label })))('preserves whole numbers, broken numbers, channels and addresses: $label', ({ text }) => {
    expect(atOnce(numbersAroundInTurns(text))).toEqual(numbersAround(text));
  });

  it('keeps token and channel boundaries at every position around a chunk boundary', () => {
    const endings = ['UPI/CR/919876543210', '512345678901@upi', '0000512345678901', 'x512345678901', 'NEFT/SBIN526010123456', `UPI/${'CR/'.repeat(20_000)}919876543210`];
    for (let at = 32_740; at < 32_790; at += 1) {
      for (const ending of endings) {
        const text = ' '.repeat(at) + ending;
        expect([...atOnce(numbersAroundInTurns(text))]).toEqual([...numbersAround(text)]);
      }
    }
  });
});

describe('workbook discovery takes turns before returning (7.27-CR-W3)', () => {
  it.each(['alone', 'second', 'amounts'])('bounds cell scans in a wide sheet, including a second unheaded sheet: %s', (mode) => {
    let reads = 0;
    const cells = Array<Cell>(5_000).fill(mode === 'amounts' ? '99999999999999.00' : 'narration');
    if (mode === 'amounts') cells[0] = '01/12/2026';
    const row = new Proxy(cells, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads += 1;
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    const secondSheet = mode !== 'alone';
    const wide = { name: 'S', rows: Array.from({ length: 190 }, () => row) };
    const tables = secondSheet ? [{ name: 'statement', rows: [CSV_HEADINGS] }, wide] : [wide];
    const work = rowsOfFile({ kind: 'excel', opened: { outcome: 'opened', tables } });
    let total = 0;
    for (;;) {
      reads = 0;
      const step = work.next();
      total += reads;
      expect(reads).toBeLessThanOrEqual(4_096);
      if (step.done) {
        if (secondSheet) expect(step.value).toEqual({ ok: true, rows: [{ cells: CSV_HEADINGS }], loose: false });
        else expect(step.value).toEqual({ ok: false, reason: 'no_headings' });
        break;
      }
    }
    expect(total).toBeGreaterThanOrEqual(950_000 * (secondSheet ? 2 : 1));
  });

  it('takes turns while checking whether a headed sheet has any payment lines', () => {
    let reads = 0;
    const row = new Proxy(Array<Cell>(6).fill(''), {
      get(target, key, receiver) {
        if (key === '0') reads += 1;
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    const work = rowsOfFile({ kind: 'excel', opened: { outcome: 'opened', tables: [{ name: 'S', rows: [CSV_HEADINGS, ...Array.from({ length: 30_000 }, () => row)] }] } });
    let total = 0;
    for (;;) {
      reads = 0;
      const step = work.next();
      total += reads;
      expect(reads).toBeLessThanOrEqual(256);
      if (step.done) {
        expect(step.value.ok).toBe(true);
        break;
      }
    }
    expect(total).toBeGreaterThanOrEqual(30_000);
  });
});

describe('very many text columns do not multiply the work (7.27-CR-W4)', () => {
  const heading = ['Date', ...Array<string>(2_000).fill('Narration'), ...Array<string>(2_000).fill('Ref No'), 'Debit', 'Credit', 'Balance'];

  it('reads the first narration and reference columns only', () => {
    const columns = columnsOfRow({ cells: heading });
    expect(columns).not.toBeNull();
    expect(columns).not.toBe('ambiguous');
    const { narration, reference, debit } = columns as Exclude<typeof columns, 'ambiguous' | null>;
    expect([narration.length, reference.length, debit]).toEqual([TEXT_COLUMNS, TEXT_COLUMNS, 4_001]);
    expect([narration[0], reference[0]]).toEqual([1, 2_001]);
  });

  it('⭐ takes a turn between the columns of the text under one payment', () => {
    const text = Array<string>(10).fill('x');
    const work = withNear([{ row: { cells: ['01/12/2026'] }, isPayment: true, text }], 5);
    let turns = 0;
    while (!work.next().done) turns += 1;
    expect(turns).toBeGreaterThanOrEqual(3 * text.length); // next to it, above it and below it
  });
});

describe('a file’s whole foot is asked line by line only (7.27-CR-W5)', () => {
  const columns = { date: 0, narration: [1], reference: [2], debit: 3, credit: 4, balance: 5 };
  const count = (foot: string): { got: number; longest: number } => {
    const side = { narration: `BY UPI CR\n${foot}`, references: [''] };
    const row = { cells: ['01/12/2026', 'BY UPI CR', '', '', '500.00', '500.00'], sides: { above: side, below: side } };
    vi.mocked(findPaymentNumber).mockClear();
    const got = atOnce(paymentsWithoutNumber([{ row, date: { iso: '2026-12-01' }, change: 50_000, reversed: false } as never], columns, 'below'));
    return { got, longest: Math.max(...vi.mocked(findPaymentNumber).mock.calls.map(([, narration]) => narration.length)) };
  };

  it('⭐ the whole rule never reads a long side in one piece, and the count is the same', () => {
    const long = 'terms and conditions\n'.repeat(5_000);
    expect(count(long)).toEqual({ got: 1, longest: 'BY UPI CR'.length });
    expect(count(`${long}UPI/CR/512345678901`)).toEqual({ got: 0, longest: 'BY UPI CR'.length });
  });

  it('a short side is still asked by the whole rule: a number broken over three lines is a number', () => {
    expect(count('terms and conditions').got).toBe(1);
    expect(count('UPI/CR/5123\n4567\n8901/RAM').got).toBe(0);
  });
});

describe('a payment’s line with very many cells (7.27-CR-W11)', () => {
  // `numbersIn` asks its second text whether it says NEFT: given the whole line at every cell, that takes the square of the line's length.
  it('⭐ no cell is asked with the whole line beside it', async () => {
    vi.mocked(numbersIn).mockClear();
    const row = ['01/12/2026', 'BY CASH', '', '', '500.00', '500.00', ...Array<string>(2_000).fill('x')];
    const got = await checkListAgainstFile({ bytes: csvFile([row]), lines: [{ date: '2026-12-01', paise: 50_000, number: null }], entered: [], context: { bankName: 'X', addedOn: '2026-12-31', window: {} } });
    expect(got.outcome).toBe('agrees');
    const beside = vi.mocked(numbersIn).mock.calls.map(([, line]) => line?.length ?? 0);
    expect(beside.length).toBeGreaterThanOrEqual(2_000);
    expect(beside.reduce((most, n) => Math.max(most, n), 0)).toBeLessThanOrEqual('NEFT'.length);
  });
});

describe('very long words and very many cells are read in parts', () => {
  const steps = (work: Generator<void, unknown, void>): number => {
    let turns = 0;
    while (!work.next().done) turns += 1;
    return turns;
  };

  it('⭐ takes turns inside one long word while it looks for a digit at its end', () => {
    const long = 'a'.repeat(10 * 32 * 1024);
    // The same work but for the look back over the word: with a digit at its end that look stops at once.
    expect(steps(numbersAroundInTurns(long)) - steps(numbersAroundInTurns(`${long.slice(1)}1`))).toBeGreaterThanOrEqual(9);
  });
});
