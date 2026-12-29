// Does a list that a person added agree with the bank's own file? — Story 7.17 (AC4; `2026-12-27-690`). Pure, but for the thread that opens the file.
//
// The list says date, amount and payment number. The file's ARITHMETIC proves every date and amount, so on those it has the last word. On a number
// the file only confirms: it is printed on the payment's line or next to it, or it is not. A deposit whose own line prints a number takes no other,
// and the number right after `UPI`, `IMPS`, `NEFT` or `RTGS` there comes before any other on the line (`2026-12-28-693`). ⚠ "Next to it" alone does
// not catch a number taken from the neighbour (in three of BigDev's PDFs up to two deposits in three have another payment's number beside them); a
// number that a MEMBER entered, printed in the file and missing from the list, does.
//
// ⛔ Nothing here may help `readStatementFile` to read more files: nobody but a person says whose number it is (`2026-12-27-689`).

import { schema } from '@twt/domain';

import { cellText } from './cells.js';
import { findPaymentNumber, inReferences, isMobile, numbersAfterChannel, numbersAround, numbersIn, numbersPrinted, savedPaymentNumber } from './payment-number.js';
import { isInWindow, proveTable, textIn, type Line, type NotProvedReason, type ReadingContext } from './prove.js';
import { StatementReaderBusyError } from './open-file.js';
import { openStatement, rowsOfFile, withinTime } from './read-file.js';
import type { Columns } from './columns.js';

/** One line of the list. `number` as {@link savedPaymentNumber} gives it. */
export interface ListedDeposit {
  /** `YYYY-MM-DD` */
  readonly date: string;
  readonly paise: number;
  readonly number: string | null;
}

/** In the order a person is told. ⛔ `number_left_out` never says which number, nor that a member entered it. */
export const LIST_DOUBTS = schema.TRANSCRIPTION_DOUBTS;
/** `line`: its place in the list, from 0. For `number_left_out` it is the line that stands for the deposit beside which the number is printed. */
export interface ListDoubt {
  readonly code: (typeof LIST_DOUBTS)[number];
  readonly line: number | null;
  readonly date: string;
}

/** The first and last day of the file's own lines. */
export interface FileDays {
  readonly from: string;
  readonly to: string;
}

export type ListCheck =
  /** The file proves nothing: a person must compare. `locked`: none of the passwords opens it. `fault`: the class of an error of OURS, to be logged. */
  | { readonly outcome: 'not_proved'; readonly reason: NotProvedReason | 'locked' | 'no_text'; readonly password: string | null; readonly fault?: string }
  /** The file proves its deposits, and they are not the list's. */
  | {
      readonly outcome: 'disagrees';
      readonly missing: readonly { readonly date: string; readonly paise: number }[];
      /** Places in the list, from 0. */
      readonly added: readonly number[];
      readonly password: string | null;
    }
  | { readonly outcome: 'agrees'; readonly doubts: readonly ListDoubt[]; readonly days: FileDays | null; readonly password: string | null };

export interface CheckListInput {
  readonly bytes: Uint8Array;
  /** The matcher's: the bank's name, the day the FILE was added, the drive's days. */
  readonly context: ReadingContext;
  readonly passwords?: () => Promise<readonly string[]>;
  readonly lines: readonly ListedDeposit[];
  /** The numbers that members of this drive's cycle entered. */
  readonly entered: readonly string[];
}

interface Deposit {
  readonly date: string;
  readonly paise: number;
  /** Every number printed on its line or next to it. */
  readonly printed: ReadonlySet<string>;
  /** One of them stands on its own line. */
  readonly hasOwn: boolean;
  readonly own: ReadonlySet<string>;
  /** The numbers it may take: the one after a channel word on its line; else those on its own line; only a deposit that prints none, one next to it. */
  readonly reach: ReadonlySet<string>;
}

/**
 * ⚠ Throws `StatementReaderBusyError` when nothing is known about the file: no thread came free, or the limits ended the try before a locked file was
 * open. ⛔ The second is never "not proved": the list would be saved unchecked, though the file may well prove every line of it.
 */
export async function checkListAgainstFile({ bytes, context, passwords, lines, entered }: CheckListInput): Promise<ListCheck> {
  const file = await openStatement(bytes, passwords);
  if (file.outcome === 'locked') return { outcome: 'not_proved', reason: 'locked', password: null };
  if (file.outcome === 'not_opened') throw new StatementReaderBusyError();
  if (file.outcome === 'refused') return { outcome: 'not_proved', reason: 'no_text', password: null }; // stored before Story 7.19
  const { password } = file;
  if (file.outcome === 'limits') return { outcome: 'not_proved', reason: 'limits', password };

  const checked = withinTime(file.deadline, (inTime) => {
    const table = rowsOfFile(file, inTime, { keepNear: true });
    if (!table.ok) return table;
    const proved = proveTable(table.rows, context, { loose: table.loose, inTime });
    return proved.ok ? { ok: true as const, ...compare(proved.lines, proved.columns, context, lines, entered, inTime) } : proved;
  });
  if (checked.ok) return { ...checked.answer, password };
  return { outcome: 'not_proved', reason: checked.reason, password, ...('fault' in checked && checked.fault !== undefined ? { fault: checked.fault } : {}) };
}

type Answer = Omit<Extract<ListCheck, { outcome: 'disagrees' }>, 'password'> | Omit<Extract<ListCheck, { outcome: 'agrees' }>, 'password'>;

function depositOf(line: Line, columns: Columns): Deposit {
  const cells = line.row.cells.map(cellText);
  const references = columns.reference.map((i) => cells[i]!);
  const all = cells.join(' ');
  const found = findPaymentNumber(references, textIn(line.row, columns.narration), all);
  const own = new Set(cells.flatMap((cell) => [...numbersPrinted(cell)]));
  if (found.kind === 'found') own.add(found.number); // its place says so, a mobile's shape or not
  const printed = new Set([...own, ...numbersAround(line.row.near ?? '')]);
  // ⛔ Not `own.size`: any 22 letters and digits would do there, or a bank's own 16-character id beside a UPI payment, and a deposit without a number
  // would raise a doubt for nothing. `unsure` counts: the line shows a number, and a person has said whose it is.
  const hasOwn = found.kind !== 'none' || cells.some((cell) => numbersIn(cell, all).length > 0);
  const stated = new Set(cells.flatMap((cell) => [...numbersAfterChannel(cell)]));
  // ⛔ A line that shows only a mobile number binds nothing: the payment's number may stand on the next row. In a reference column it does.
  const binds = hasOwn && (inReferences(references, all)?.kind === 'found' || [...own].some((n) => !isMobile(n)));
  return { date: line.date.iso, paise: line.change, own, printed, hasOwn, reach: stated.size > 0 ? stated : binds ? own : printed };
}

function addTo(groups: Map<string, number[]>, key: string, i: number): void {
  const own = groups.get(key);
  if (own) own.push(i);
  else groups.set(key, [i]);
}
const groupKey = (d: { readonly date: string; readonly paise: number }): string => `${d.date}|${d.paise}`;
function grouped<T extends { readonly date: string; readonly paise: number }>(items: readonly T[]): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  items.forEach((item, i) => addTo(groups, groupKey(item), i));
  return groups;
}

function compare(proved: readonly Line[], columns: Columns, context: ReadingContext, lines: readonly ListedDeposit[], entered: readonly string[], inTime: () => void): { readonly answer: Answer } {
  const deposits = proved.flatMap((line, i): Deposit[] => {
    if (i % 64 === 0) inTime();
    return line.change > 0 && !line.reversed && isInWindow(line.date.iso, context.window) ? [depositOf(line, columns)] : [];
  });

  // (1) Dates and amounts, each as often as it stands there. The balance proves them, so there is no way round this.
  const [listed, printed] = [grouped(lines), grouped(deposits)];
  const missing = [...printed].flatMap(([key, ds]) => ds.slice(listed.get(key)?.length ?? 0).map((d) => ({ date: deposits[d]!.date, paise: deposits[d]!.paise })));
  const added = [...listed].flatMap(([key, ls]) => ls.slice(printed.get(key)?.length ?? 0)).sort((a, b) => a - b);
  if (missing.length > 0 || added.length > 0) return { answer: { outcome: 'disagrees', missing, added } };

  // (2) The numbers. Several deposits may share a day and an amount (every member pays the same), so: can the lines and the deposits be PAIRED OFF?
  const doubts: ListDoubt[] = [];
  const lineOf = new Map<number, number>(); // of each deposit
  for (const [key, ds] of printed) {
    const ls = listed.get(key)!;
    const pairs = pairOff(ds, ls, deposits, lines, inTime);
    const taken = new Set(pairs.values());
    for (const [d, l] of pairs) lineOf.set(d, l);
    const unpaired = ds.filter((d) => !pairs.has(d));
    for (const l of ls) {
      const { number, date } = lines[l]!;
      if (number === null || taken.has(l)) continue;
      // Printed at a deposit of this date and amount, whose own line says another number.
      const differs = ds.some((d) => deposits[d]!.printed.has(number) && !deposits[d]!.reach.has(number));
      doubts.push({ code: differs ? 'number_differs' : 'number_not_beside', line: l, date });
    }
    // The lines without a number stand for the deposits left over, first of all for those that print none on their own line.
    const blanks = ls.filter((l) => lines[l]!.number === null);
    const left = unpaired.sort((a, b) => Number(deposits[a]!.hasOwn) - Number(deposits[b]!.hasOwn) || a - b);
    left.slice(0, blanks.length).sort((a, b) => a - b).forEach((d, i) => {
      const l = blanks[i]!;
      lineOf.set(d, l);
      if (deposits[d]!.hasOwn) doubts.push({ code: 'number_missing', line: l, date: lines[l]!.date });
    });
  }

  // (3) A number that a member entered, printed at one of these deposits, and on no line of the list: a neighbour's was taken in its place.
  const inList = new Set(lines.flatMap((l) => l.number ?? []));
  const leftOut = new Set(entered.flatMap((n) => savedPaymentNumber(n) ?? []).filter((n) => !inList.has(n)));
  if (leftOut.size > 0) {
    const at = new Map<string, number>(); // the deposit whose own line prints it, else the first one beside it
    for (const which of ['own', 'printed'] as const) {
      deposits.forEach((deposit, d) => {
        for (const n of deposit[which]) if (leftOut.has(n) && !at.has(n)) at.set(n, d);
      });
    }
    // Two numbers left out at one deposit are one thing to look at.
    const told = new Set<string>();
    for (const d of at.values()) {
      const doubt = { code: 'number_left_out', line: lineOf.get(d) ?? null, date: deposits[d]!.date } as const;
      const key = `${String(doubt.line)}|${doubt.date}`;
      if (!told.has(key)) doubts.push(doubt);
      told.add(key);
    }
  }

  // (4) One number on two lines.
  const holders = new Map<string, number[]>();
  lines.forEach(({ number }, l) => {
    if (number !== null) addTo(holders, number, l);
  });
  for (const ls of holders.values()) if (ls.length > 1) for (const l of ls) doubts.push({ code: 'number_twice', line: l, date: lines[l]!.date });

  const days = proved.map((l) => l.date.iso).sort();
  doubts.sort((a, b) => (a.line ?? lines.length) - (b.line ?? lines.length) || LIST_DOUBTS.indexOf(a.code) - LIST_DOUBTS.indexOf(b.code));
  return { answer: { outcome: 'agrees', doubts, days: days.length === 0 ? null : { from: days[0]!, to: days[days.length - 1]! } } };
}

/**
 * The largest pairing of deposits and numbered lines in which each line's number is one its deposit may take ({@link Deposit.reach}). ⛔ Never "the
 * first that fits": it may take the only deposit that another line has. Deposits that print a number on their own line are paired first. ⛔ And the
 * search never moves a deposit onto a number out of its reach: a neighbour's number never stands for a deposit whose own line prints another.
 */
function pairOff(ds: readonly number[], ls: readonly number[], deposits: readonly Deposit[], lines: readonly ListedDeposit[], inTime: () => void): Map<number, number> {
  const withNumber = new Map<string, number[]>();
  for (const l of ls) {
    const { number } = lines[l]!;
    if (number !== null) addTo(withNumber, number, l);
  }
  const lineOf = new Map<number, number>();
  const depositOfLine = new Map<number, number>();
  const widen = (root: number): void => {
    inTime();
    // A search in widening circles for a line that is still free, over the lines already taken. Each number is asked once.
    const cameFrom = new Map<number, number>(); // line → the deposit that reached it
    const asked = new Set<string>();
    const queue = [root];
    let free: number | null = null;
    for (let i = 0; i < queue.length && free === null; i += 1) {
      for (const number of deposits[queue[i]!]!.reach) {
        if (asked.has(number)) continue;
        asked.add(number);
        for (const l of withNumber.get(number) ?? []) {
          cameFrom.set(l, queue[i]!);
          const holder = depositOfLine.get(l);
          if (holder === undefined) {
            free = l;
            break;
          }
          queue.push(holder);
        }
        if (free !== null) break;
      }
    }
    for (let l = free; l !== null; ) {
      const d = cameFrom.get(l)!;
      const before: number | null = lineOf.get(d) ?? null;
      lineOf.set(d, l);
      depositOfLine.set(l, d);
      l = d === root ? null : before;
    }
  };
  for (const hasOwn of [true, false]) for (const d of ds) if (deposits[d]!.hasOwn === hasOwn) widen(d);
  return lineOf;
}
