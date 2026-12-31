// Does a list that a person added agree with the bank's own file? — Story 7.17 (AC4; `2026-12-27-690`). Pure, but for the thread that opens the file.
//
// The list says date, amount and payment number. The file's ARITHMETIC proves every date and amount, so on those it has the last word. On a number
// the file only confirms: it is printed on the payment's line or next to it, or it is not. A deposit whose own line prints a number takes no other,
// and the number right after `UPI`, `IMPS`, `NEFT` or `RTGS` there comes before any other on the line (`2026-12-28-693`). ⚠ "Next to it" alone does
// not catch a number taken from the neighbour (in three of BigDev's PDFs up to two deposits in three have another payment's number beside them); a
// number that a MEMBER entered, printed in the file and missing from the list, does.
//
// Nor does it catch a list whose numbers ALL come from the neighbour, because its maker took the text on the wrong side. The file itself shows a sign of
// that (Story 7.28; `2026-12-30-739`): {@link paymentsWithoutNumber}. ⚠ A second line of defence, ⛔ a proof: the README says how often it sees nothing.
//
// ⛔ Nothing here may help `readStatementFile` to read more files: nobody but a person says whose number it is (`2026-12-27-689`).

import { schema } from '@twt/domain';

import { cellText, type Side, type SideText } from './cells.js';
import { findPaymentNumber, inReferences, isMobile, numbersAfterChannel, numbersAroundInTurns, numbersIn, numbersPrinted, savedPaymentNumber, saysChannel, saysNeft, withoutLineBreaks } from './payment-number.js';
import { isInWindow, proveTable, textIn, type Line, type NotProvedReason, type ReadingContext } from './prove.js';
import { StatementReaderBusyError } from './open-file.js';
import { rowsOfFile, withStatement, withinTime, type StatementOpening } from './read-file.js';
import type { Columns } from './columns.js';
import type { Work } from './turns.js';

/** One line of the list. `number` as {@link savedPaymentNumber} gives it. */
export interface ListedDeposit {
  /** `YYYY-MM-DD` */
  readonly date: string;
  readonly paise: number;
  readonly number: string | null;
}

/** In the order a person is told. ⛔ `number_left_out` never says which number, nor that a member entered it; `number_other_side` no number, count or side. */
export const LIST_DOUBTS = schema.TRANSCRIPTION_DOUBTS;
/** `line`: its place in the list, from 0. For `number_left_out` it is the line that stands for the deposit beside which the number is printed.
 * `number_other_side` is about the whole list: it has none, and its `date` is that of the list's first line. */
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
  /**
   * The file proves nothing: a person must compare. `locked`: none of the passwords opens it. `fault`: the class of an error of OURS, to be logged.
   * `outOfTime`: only the time ran out, the opening's or our own, so the same check may finish another time. ⛔ Not every `limits` (Story 7.27, AC4).
   */
  | { readonly outcome: 'not_proved'; readonly reason: NotProvedReason | 'locked' | 'no_text'; readonly password: string | null; readonly fault?: string; readonly outOfTime?: true }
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
  /** What it could take if every text of the file stood on this one side. A deposit whose own line binds it takes the same on both. */
  readonly above: ReadonlySet<string>;
  readonly below: ReadonlySet<string>;
}

/**
 * ⚠ Throws `StatementReaderBusyError` when nothing is known about the file: no thread came free, or the limits ended the try before a locked file was
 * open. ⛔ The second is never "not proved": the list would be saved unchecked, though the file may well prove every line of it.
 */
export async function checkListAgainstFile({ bytes, passwords, ...asked }: CheckListInput): Promise<ListCheck> {
  return withStatement(bytes, passwords, (file) => checkOpened(file, asked));
}

async function checkOpened(file: StatementOpening, { context, lines, entered }: Omit<CheckListInput, 'bytes' | 'passwords'>): Promise<ListCheck> {
  if (file.outcome === 'locked') return { outcome: 'not_proved', reason: 'locked', password: null };
  if (file.outcome === 'not_opened') throw new StatementReaderBusyError();
  if (file.outcome === 'refused') return { outcome: 'not_proved', reason: 'no_text', password: null }; // stored before Story 7.19
  const { password } = file;
  if (file.outcome === 'limits') return { outcome: 'not_proved', reason: 'limits', password, ...(file.outOfTime ? { outOfTime: true } : {}) };

  const checked = await withinTime(
    (function* () {
      const table = yield* rowsOfFile(file, { keepNear: true });
      if (!table.ok) return table;
      const proved = yield* proveTable(table.rows, context, { loose: table.loose });
      return proved.ok ? { ok: true as const, ...(yield* compare(proved.lines, proved.columns, context, lines, entered)) } : proved;
    })(),
  );
  if (checked.ok) return { ...checked.answer, password };
  return {
    outcome: 'not_proved', reason: checked.reason, password,
    ...('fault' in checked && checked.fault !== undefined ? { fault: checked.fault } : {}), ...('outOfTime' in checked && checked.outOfTime ? { outOfTime: true } : {}),
  };
}

type Answer = Omit<Extract<ListCheck, { outcome: 'disagrees' }>, 'password'> | Omit<Extract<ListCheck, { outcome: 'agrees' }>, 'password'>;

function* depositOf(line: Line, columns: Columns): Work<Deposit> {
  const cells = line.row.cells.map(cellText);
  const references = columns.reference.map((i) => cells[i]!);
  const all = cells.join(' ');
  const found = findPaymentNumber(references, textIn(line.row, columns.narration), all);
  // ⛔ Asked once: asking the whole line again at each of its cells takes the square of its length, in one step (7.27-CR-W11).
  const said = saysNeft(all) ? 'NEFT' : '';
  const own = new Set<string>();
  const stated = new Set<string>(); // the numbers right after a channel word
  let showsANumber = false;
  for (const [i, cell] of cells.entries()) {
    if (i % 256 === 255) yield;
    for (const n of numbersPrinted(cell)) own.add(n);
    for (const n of numbersAfterChannel(cell)) stated.add(n);
    showsANumber ||= numbersIn(cell, said).length > 0;
  }
  if (found.kind === 'found') own.add(found.number); // its place says so, a mobile's shape or not
  yield; // here and at the end: the text next to a file's last payment may be its whole foot
  const printed = new Set([...own, ...(yield* numbersAroundInTurns(line.row.near ?? ''))]);
  // ⛔ Not `own.size`: any 22 letters and digits would do there, or a bank's own 16-character id beside a UPI payment, and a deposit without a number
  // would raise a doubt for nothing. `unsure` counts: the line shows a number, and a person has said whose it is.
  const hasOwn = found.kind !== 'none' || showsANumber;
  // ⛔ A line that shows only a mobile number binds nothing: the payment's number may stand on the next row. In a reference column it does.
  const binds = hasOwn && (inReferences(references, all)?.kind === 'found' || [...own].some((n) => !isMobile(n)));
  const reach = stated.size > 0 ? stated : binds ? own : printed;
  const { sides } = line.row;
  const on = function* (side: Side): Work<ReadonlySet<string>> {
    return reach !== printed || sides === undefined ? reach : new Set([...own, ...(yield* numbersAroundInTurns([sides[side].narration, ...sides[side].references].join('\n \n')))]);
  };
  yield;
  const above = yield* on('above');
  yield;
  return { date: line.date.iso, paise: line.change, own, printed, hasOwn, reach, above, below: yield* on('below') };
}

/**
 * What a bank's own charge says: `CHARGE`, `CHRG` and `CHG`, glued too (`NEFTCHG`, `CHGSINCLGST`), but no word that starts `RECH…` or `DISCH…`, and
 * no `CHG` with letters on both sides, as in a name. The short words, the taxes and the commission only as words: a name may hold them.
 */
const CHARGE =
  /(?<!(?<![A-Za-z])(?:RE|DIS))(?:CHARGE|CHRG|(?<![A-Za-z])CHG|(?<=NEFT|IMPS|RTGS|UPI)CHG|CHGS?(?![A-Za-z]))|(?<![A-Za-z])(?:FEES?|(?:[CSI]|UT)?GST|TAX|COMMN?|COMMISSION)(?![A-Za-z])/i;

/**
 * Does one line of a side's text, or two that follow one another, show a number? ⛔ Not only the text as one: a number that ends its line runs into the
 * digits that open the next one (a branch code, a phone-number address) and is lost. ⛔ Not {@link numbersAroundInTurns}: any 22 letters and digits would do
 * there, part of an address too. `line`: see {@link numbersIn}.
 */
function* showsOnALine({ narration, references }: SideText, line: string): Work<boolean> {
  // ⛔ Asked once: a side may hold a file's whole foot, and asking all of it again for each of its lines takes the square of its length.
  const said = saysNeft(line) ? 'NEFT' : '';
  for (const text of [narration, ...references]) {
    const lines = text.split(/\r?\n/);
    for (const [i, l] of lines.entries()) {
      if (i % 256 === 255) yield;
      if (numbersIn(l, said).length > 0 || (i > 0 && numbersIn(withoutLineBreaks(`${lines[i - 1]!}\n${l}`), said).length > 0)) return true;
    }
  }
  return false;
}

/**
 * Above this, a side's text is a file's head or foot, and it is asked line by line only ({@link showsOnALine}): the whole rule reads it in one step. So
 * there a number is not seen that only the whole rule finds: one broken over three lines or more, a mobile's shape in its place, a 16-character word
 * with no NEFT anywhere.
 */
const LONG_SIDE = 32 * 1024;

/**
 * If every text of the file stood on this side: how many of its payments, money out too, name UPI, IMPS, NEFT or RTGS and show no number? On the side
 * where the texts really stand it is next to none. ⛔ A sign that a list took the other side, never a way to choose one (`2026-12-27-689`).
 *
 * Two things would count on the RIGHT side only, and are left out (Story 7.28, F10): a bank's charge, which names a channel and has no number (money OUT
 * only: a member's remark may say "fee"); and what stands outside the first and the last payment, the file's head or its legend.
 */
export function* paymentsWithoutNumber(proved: readonly Line[], columns: Columns, side: Side): Work<number> {
  let count = 0;
  for (const [i, line] of proved.entries()) {
    if (i % 64 === 0) yield;
    const text = line.row.sides?.[side];
    if (text === undefined) continue;
    const cells = line.row.cells.map(cellText);
    const own = cells.join(' ');
    const all = [own, text.narration, ...text.references].join(' ');
    const isAtEnd = i === 0 || i === proved.length - 1;
    if (!saysChannel(isAtEnd ? own : all) || (line.change < 0 && CHARGE.test(own))) continue;
    const isNone = (references: readonly string[], narration: string, said: string): boolean => findPaymentNumber(references, narration, said).kind === 'none';
    if (!isNone(columns.reference.map((c) => cells[c]!), textIn(line.row, columns.narration), own)) continue;
    const isLong = [text.narration, ...text.references].reduce((sum, t) => sum + t.length, 0) > LONG_SIDE;
    if ((isLong || isNone(text.references, text.narration, all)) && !(yield* showsOnALine(text, all))) count += 1;
  }
  return count;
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

function* compare(proved: readonly Line[], columns: Columns, context: ReadingContext, lines: readonly ListedDeposit[], entered: readonly string[]): Work<{ readonly answer: Answer }> {
  const deposits: Deposit[] = [];
  for (const [i, line] of proved.entries()) {
    if (i % 64 === 0) yield;
    if (line.change > 0 && !line.reversed && isInWindow(line.date.iso, context.window)) deposits.push(yield* depositOf(line, columns));
  }

  // (1) Dates and amounts, each as often as it stands there. The balance proves them, so there is no way round this.
  const [listed, printed] = [grouped(lines), grouped(deposits)];
  yield;
  const missing = [...printed].flatMap(([key, ds]) => ds.slice(listed.get(key)?.length ?? 0).map((d) => ({ date: deposits[d]!.date, paise: deposits[d]!.paise })));
  const added = [...listed].flatMap(([key, ls]) => ls.slice(printed.get(key)?.length ?? 0)).sort((a, b) => a - b);
  if (missing.length > 0 || added.length > 0) return { answer: { outcome: 'disagrees', missing, added } };

  // (2) The numbers. Several deposits may share a day and an amount (every member pays the same), so: can the lines and the deposits be PAIRED OFF?
  const doubts: ListDoubt[] = [];
  const lineOf = new Map<number, number>(); // of each deposit
  for (const [key, ds] of printed) {
    const ls = listed.get(key)!;
    const pairs = yield* pairOff(ds, ls, deposits, lines);
    const taken = new Set(pairs.values());
    for (const [d, l] of pairs) lineOf.set(d, l);
    const unpaired = ds.filter((d) => !pairs.has(d));
    for (const l of ls) {
      const { number, date } = lines[l]!;
      if (number === null || taken.has(l)) continue;
      yield; // each such line asks all the deposits of its day and amount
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
  yield;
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
  yield;
  const holders = new Map<string, number[]>();
  lines.forEach(({ number }, l) => {
    if (number !== null) addTo(holders, number, l);
  });
  for (const ls of holders.values()) if (ls.length > 1) for (const l of ls) doubts.push({ code: 'number_twice', line: l, date: lines[l]!.date });

  // (5) All the numbers may come from the wrong side: the side that fits the list better leaves more payments without a number than the other one.
  // Not asked when every deposit's own line binds it: the two sides are then the same set.
  if (deposits.some((d) => d.above !== d.below)) {
    const pairsOn = function* (side: Side): Work<number> {
      let pairs = 0;
      for (const [key, ds] of printed) pairs += (yield* pairOff(ds, listed.get(key)!, deposits, lines, side)).size;
      return pairs;
    };
    const [above, below] = [yield* pairsOn('above'), yield* pairsOn('below')];
    if (above !== below) {
      const [taken, other] = above > below ? (['above', 'below'] as const) : (['below', 'above'] as const);
      if ((yield* paymentsWithoutNumber(proved, columns, taken)) > (yield* paymentsWithoutNumber(proved, columns, other))) doubts.push({ code: 'number_other_side', line: null, date: lines[0]!.date });
    }
  }

  yield;
  const days = proved.map((l) => l.date.iso).sort();
  yield;
  doubts.sort((a, b) => (a.line ?? lines.length) - (b.line ?? lines.length) || LIST_DOUBTS.indexOf(a.code) - LIST_DOUBTS.indexOf(b.code));
  return { answer: { outcome: 'agrees', doubts, days: days.length === 0 ? null : { from: days[0]!, to: days[days.length - 1]! } } };
}

/**
 * The largest pairing of deposits and numbered lines in which each line's number is one its deposit may take ({@link Deposit.reach}). ⛔ Never "the
 * first that fits": it may take the only deposit that another line has. Deposits that print a number on their own line are paired first. ⛔ And the
 * search never moves a deposit onto a number out of its reach: a neighbour's number never stands for a deposit whose own line prints another.
 *
 * `by`: which of a deposit's sets of numbers it may take from.
 */
function* pairOff(ds: readonly number[], ls: readonly number[], deposits: readonly Deposit[], lines: readonly ListedDeposit[], by: 'reach' | Side = 'reach'): Work<Map<number, number>> {
  const withNumber = new Map<string, number[]>();
  for (const l of ls) {
    const { number } = lines[l]!;
    if (number !== null) addTo(withNumber, number, l);
  }
  const lineOf = new Map<number, number>();
  const depositOfLine = new Map<number, number>();
  const widen = (root: number): void => {
    // A search in widening circles for a line that is still free, over the lines already taken. Each number is asked once.
    const cameFrom = new Map<number, number>(); // line → the deposit that reached it
    const asked = new Set<string>();
    const queue = [root];
    let free: number | null = null;
    for (let i = 0; i < queue.length && free === null; i += 1) {
      for (const number of deposits[queue[i]!]![by]) {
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
  for (const hasOwn of [true, false]) {
    for (const d of ds) {
      if (deposits[d]!.hasOwn !== hasOwn) continue;
      yield;
      widen(d);
    }
  }
  return lineOf;
}
