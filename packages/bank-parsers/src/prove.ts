// A statement counts as read only when it PROVES its own reading — Story 7.19 (AC5; `2026-12-26-663`, `-666`, `2026-12-27-681` DL2). Pure.
//
// ⭐ Two proofs, because one is not enough. Each balance must follow from the one before it: that proves the AMOUNTS. It says nothing about
// the payment numbers: a real PDF held at all 134 steps with no number found in any of 47 deposits (F1), and members who had paid would then
// be offered for rejection. So a deposit inside the drive's days that names a payment channel must also show a number.
//
// ⛔ The upload and the matcher ask THIS, with the same inputs. ⛔ "Now" is never read here: the day the file was added is passed in.

import { bankStatement } from '@twt/domain';

import { cellText, daysBetween, parseBalance, parseDate, parseMoney, type Cell, type Money, type ParsedDate, type TableRow } from './cells.js';
import { columnsOfRowInTurns, findHeadingInTurns, type Columns } from './columns.js';
import { MAX_SPAN_DAYS, coveredDays, type FileDays } from './days.js';
import { deriveEntryType, extractSenderName, extractVpa, type BankParseResult, type RejectedRow } from './words.js';
import { findPaymentNumber, holdsPaymentNumber, saysChannel, withoutLineBreaks, type PaymentNumber } from './payment-number.js';
import type { Work } from './turns.js';

type BankStatementEntry = bankStatement.BankStatementEntry;
type BankEntryType = bankStatement.BankEntryType;

/** Stamped on every line. ⚠ A change to how a line is read needs a new one: a line's saved id is made from it. */
export const READER_VERSION = 'table@2';

/** Why a file is not proved. For the log and the audit line; ⛔ never shown to a family. */
export const NOT_PROVED_REASONS = ['no_headings', 'line_unread', 'balance', 'dates', 'payment_number', 'limits', 'ambiguous'] as const;
export type NotProvedReason = (typeof NOT_PROVED_REASONS)[number];

/** What the reader is told, the same at the upload and at every later reading. */
export interface ReadingContext {
  /** The bank's name as recorded on the claim. */
  readonly bankName: string;
  /** The Indian day the file was added, `YYYY-MM-DD`. */
  readonly addedOn: string;
  /** The drive's days, both ends included: `resolveAlertLiveWindow` with `windowDays`. An absent bound is open. */
  readonly window: { readonly startInclusive?: string; readonly endInclusive?: string };
}

export type TableReading = ({ readonly ok: true } & BankParseResult) | { readonly ok: false; readonly reason: NotProvedReason };

const OPENING = /\b(?:opening|starting|beginning)\s+bal(?:ance)?\b|\bb\/f\b|brought\s+forward/i;
const CLOSING = /\b(?:closing|ending)\s+bal(?:ance)?\b|\bc\/f\b|carried\s+forward/i;

/** One dated line with money, as the arithmetic proved it. */
export interface Line {
  readonly rowIndex: number;
  readonly row: TableRow;
  readonly date: ParsedDate;
  /** Written as text, ⛔ an Excel date: only a text can be read month first. */
  readonly written: boolean;
  /** Signed paise: money in above zero. */
  readonly change: number;
  /** Money in shown as a negative withdrawal, or money out shown as a negative deposit (DL8). */
  readonly reversed: boolean;
  readonly balance: number | null;
}

/** Money in or out of one line; `null` when its amounts cannot be read as one amount in one direction. */
function changeOf(row: TableRow, columns: Columns): { readonly change: number; readonly reversed: boolean } | 'nil' | null {
  if (columns.amount !== undefined) {
    const money = parseMoney(row.cells[columns.amount]);
    if (money.kind !== 'amount') return money.kind === 'nil' ? 'nil' : null;
    const said = columns.drCr === undefined ? '' : cellText(row.cells[columns.drCr]).trim();
    const column = /^(?:cr?|credit)\.?$/i.test(said) ? 'cr' : /^(?:dr?|debit)\.?$/i.test(said) ? 'dr' : said === '' ? null : 'unknown';
    // Said twice, once beside the amount: the two must agree. ⛔ Neither is the likelier one.
    if (column !== null && money.marker !== null && column !== money.marker) return null;
    const direction = { cr: 1, dr: -1, unknown: 0, none: 0 }[column ?? money.marker ?? 'none'];
    return direction === 0 ? null : { change: direction * money.paise, reversed: money.paise < 0 };
  }
  const debit = parseMoney(row.cells[columns.debit!]);
  const credit = parseMoney(row.cells[columns.credit!]);
  const wrongWay = (money: Money, marker: 'cr' | 'dr'): boolean => money.kind === 'amount' && money.marker === marker;
  if (debit.kind === 'unreadable' || credit.kind === 'unreadable' || wrongWay(debit, 'cr') || wrongWay(credit, 'dr')) return null;
  if (debit.kind === 'amount') return credit.kind === 'amount' ? null : { change: -debit.paise, reversed: debit.paise < 0 };
  return credit.kind === 'amount' ? { change: credit.paise, reversed: credit.paise < 0 } : 'nil';
}

const moneyColumns = (columns: Columns): number[] => [columns.debit, columns.credit, columns.amount].filter((i) => i !== undefined);

/** The rows with nothing in them. */
export const isBlank = (row: TableRow): boolean => row.cells.every((c) => cellText(c).trim() === '');
/** An amount printed with decimals, or an Excel number. */
const looksLikeMoney = (cell: Cell | undefined): boolean => parseMoney(cell).kind === 'amount' && (typeof cell === 'number' || /\.\d{2}/.test(cellText(cell)));

/**
 * The rows of other small tables below the payments. Axis prints its charges there: after a blank row, under headings of their own, with amounts
 * that fall under our debit and credit. ⛔ Only up to the next blank row, and only when the block SHOWS that it is another table: every amount in it
 * stands under one of its own headings that speaks of money, and no row names a channel or carries a payment number. A blank row and three short
 * words prove nothing: a payment line that slipped by one column can follow them.
 */
function* otherTables(rows: readonly TableRow[], lines: readonly Line[]): Work<ReadonlySet<number>> {
  const theirs = new Set<number>();
  for (let at = (lines[lines.length - 1]?.rowIndex ?? rows.length) + 2; at < rows.length; at += 1) {
    if (at % 256 === 0) yield;
    if (!isBlank(rows[at - 1]!)) continue;
    const headings = rows[at]!.cells.map((c) => cellText(c).trim());
    const words = headings.filter((t) => t !== '');
    if (words.length < 3 || !words.every((t) => !/\d/.test(t) && t.length <= 40)) continue;
    let end = at + 1;
    while (end < rows.length && !isBlank(rows[end]!)) {
      end += 1;
      if (end % 256 === 0) yield;
    }
    const isInTable = (row: TableRow): boolean => {
      const text = row.cells.map(cellText).join(' ');
      return !saysChannel(text) && !holdsPaymentNumber(text) && row.cells.every((c, i) => !looksLikeMoney(c) || MONEY_HEADING.test(headings[i] ?? ''));
    };
    let isTheirs = true;
    for (let i = at + 1; i < end && isTheirs; i += 1) {
      if (i % 256 === 0) yield;
      isTheirs = isInTable(rows[i]!);
    }
    if (isTheirs) for (let i = at; i < end; i += 1) theirs.add(i);
    at = end;
  }
  return theirs;
}
const MONEY_HEADING = /total|charge|amount|\bamt\b|\brs\b|\binr\b|₹|\bfees?\b|\btax\b|\bgst\b/i;

/** A day as it is printed inside a sentence, with its time. */
const DAY_IN_TEXT = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}[ -]?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[ ,-]{1,2}\d{2,4})(?:\s\d{1,2}:\d{2}(?::\d{2})?)?(?!\d)/gi;
/** Right after "Opening balance": nothing but its day, a mark or the currency may stand before a number that has no decimals. */
const WHOLE_BALANCE = /^(?:[\s|:=]|as\s+(?:on|of|at)\b|\bis\b|₹|\brs\b\.?|\binr\b)*([-−(]?\d[\d,]*\)?)(?![\d.,/-])\s?(?:\(?(cr|dr)\b\)?)?/i;
/** Two decimals (or a third), anywhere behind it. */
const DECIMAL_BALANCE = /(?<![\d.,])[-−(]?\d[\d,]*\.\d{2,3}\)?(?![\d.])\s?(?:\(?(?:cr|dr)\b\)?)?/i;

/** The balances these rows print after a word such as "Opening balance". */
function* printedBalances(rows: readonly TableRow[], word: RegExp): Work<number[]> {
  const found: number[] = [];
  for (const [i, { cells }] of rows.entries()) {
    if (i % 256 === 0) yield;
    const text = cells.map((c) => (typeof c === 'number' ? c.toFixed(2) : cellText(c))).join(' | ');
    const at = word.exec(text);
    if (!at) continue;
    const rest = text.slice(at.index + at[0].length).split(/\b(?:opening|closing|ending)\b/i)[0]!.replace(DAY_IN_TEXT, ' ');
    const printed = DECIMAL_BALANCE.exec(rest)?.[0] ?? WHOLE_BALANCE.exec(rest)?.slice(1).join(' ');
    const balance = printed === undefined ? null : parseBalance(printed);
    if (balance !== null) found.push(balance);
  }
  return found;
}

/**
 * Does the text of a row say "Opening balance" and nothing else? ⛔ A member may write those words in a payment's note: the row of a payment has a
 * name, a channel or a number beside them.
 */
function isBalanceRow(words: string): boolean {
  if (!OPENING.test(words) && !CLOSING.test(words)) return false;
  const rest = words.replace(DAY_IN_TEXT, ' ').replace(OPENING, ' ').replace(CLOSING, ' ').replace(/\b(?:as\s+(?:on|of|at)|by|to|balance|bal|account|a\/c|cr|dr|rs|inr)\b/gi, ' ');
  return !/[\p{L}\d]/u.test(rest);
}

/** The sums of our reading, each with the sign its column shows: a negative withdrawal makes the debits less. */
interface Totals {
  readonly debit: number;
  readonly credit: number;
}

/** What stands in one of our columns of money, on a row that is no payment. */
interface MoneyAt {
  readonly column: number;
  readonly money: Exclude<Money, { kind: 'nil' }>;
}

/** A totals row: each amount is the sum of the column it stands under. With one column for both, its `Cr` or `Dr` says which, if it has one. */
function isTotals(row: TableRow, found: readonly MoneyAt[], columns: Columns, totals: Totals): boolean {
  const isSum = ({ column, money }: MoneyAt): boolean => {
    if (money.kind !== 'amount') return false;
    const debits = column !== columns.credit && money.marker !== 'cr' && money.paise === totals.debit;
    return debits || (column !== columns.debit && money.marker !== 'dr' && money.paise === totals.credit);
  };
  return found.every(isSum) && (found.length > 1 || /total/i.test(row.cells.map(cellText).join(' ')));
}

/**
 * A summary below the payments: SBI and HDFC print the opening balance, the two totals and the closing balance in one row, under headings of
 * its own. ⛔ Believed only by its arithmetic: three amounts or more, and every one of them is one of those four of OUR reading.
 */
function isSummary(row: TableRow, lines: readonly Line[], columns: Columns, totals: Totals): boolean {
  const [first, last] = [lines[0], lines[lines.length - 1]];
  if (!first || !last) return false;
  // Both totals, each under OUR heading of the other: our columns, or the file's, are the wrong way round.
  const [debit, credit] = [columns.debit, columns.credit].map((i) => (i === undefined ? null : parseMoney(row.cells[i])));
  if (debit?.kind === 'amount' && credit?.kind === 'amount' && totals.debit !== totals.credit && debit.paise === totals.credit && credit.paise === totals.debit) return false;
  const ends = [first, last].flatMap((l) => (l.balance === null ? [] : [l.balance, l.balance - l.change]));
  const known = new Set([totals.debit, totals.credit, ...ends].map(Math.abs));
  const text = row.cells.map((c) => (typeof c === 'number' ? c.toFixed(2) : cellText(c))).join(' | ');
  const amounts = [...text.matchAll(/(?<![\d.,])\d[\d,]*\.\d{2}(?!\d)/g)].map(([amount]) => parseBalance(amount));
  return amounts.length >= 3 && amounts.every((n) => n !== null && known.has(n));
}

/**
 * Rules 1 and 2: one direction through the whole file, and the printed balances with it. The first line follows from a printed opening balance and the
 * last gives a printed closing one; ⛔ that one of them agrees is not enough: each of the others must be a balance of this file too (the one a bank
 * carries over a page is), or it says that a line is missing.
 */
function balancesFollow(lines: readonly Line[], openings: readonly number[], closings: readonly number[]): boolean {
  const holds = (ordered: readonly Line[]): boolean => {
    if (ordered.length > 1 && ordered.some((l) => l.balance === null)) return false;
    // ⛔ The chain runs as time does. Without this, equal amounts under swapped headings follow too: backwards.
    if (ordered[0]!.date.iso > ordered[ordered.length - 1]!.date.iso) return false;
    if (!ordered.every((line, i) => i === 0 || ordered[i - 1]!.balance! + line.change === line.balance)) return false;
    const [first, last] = [ordered[0]!, ordered[ordered.length - 1]!];
    // One line that prints no balance: the two printed ones must be its change apart, when both are there.
    if (first.balance === null || last.balance === null) {
      // Every opening and every closing must be `change` apart: so there is one of each. ⛔ Not pair by pair: a stranger may print 100,000.
      const [opens, closes] = [new Set(openings), new Set(closings)];
      if (opens.size === 0 || closes.size === 0) return true;
      return opens.size === 1 && closes.size === 1 && [...opens][0]! + first.change === [...closes][0]!;
    }
    const start = first.balance - first.change;
    const known = new Set([start, ...ordered.map((l) => l.balance)]);
    const agree = (printed: readonly number[], end: number): boolean => printed.length === 0 || (printed.includes(end) && printed.every((b) => known.has(b)));
    return agree(openings, start) && agree(closings, last.balance);
  };
  return holds(lines) || holds([...lines].reverse());
}

/** Rule 4. */
function datesHold(lines: readonly Line[], addedOn: string): boolean {
  const span = (days: readonly string[]): number => {
    const sorted = [...days].sort();
    return daysBetween(sorted[0]!, sorted[sorted.length - 1]!);
  };
  const dayFirst = lines.map((l) => l.date.iso);
  if (span(dayFirst) > MAX_SPAN_DAYS || dayFirst.some((d) => d > addedOn)) return false;
  // Month first (F19): 1 to 12 December printed `12/01/2026` … reads as twelve months. The reading that spans fewer days is the likelier one.
  const written = lines.filter((l) => l.written);
  const monthFirst = written.flatMap((l) => l.date.monthFirst ?? []);
  return written.length === 0 || monthFirst.length < written.length || span(monthFirst) >= span(written.map((l) => l.date.iso));
}

/** The line's type (DL10): a word never turns a payment that has a number into something else. */
function typeOf(line: Line, narration: string, number: PaymentNumber): BankEntryType {
  if (line.reversed) return 'reversal';
  if (line.change > 0 && number.kind !== 'none') return 'credit';
  return deriveEntryType({ narration, isCredit: line.change > 0 });
}

interface ProveOptions {
  /** A PDF, where the words of a footer can fall under any column. There an amount without a date counts only when it is printed with decimals. */
  readonly loose?: boolean;
  /** What stands above the headings and is not among the rows (Story 7.18). ⛔ Asked for the file's days, and for nothing else. */
  readonly head?: readonly TableRow[];
}
export type ProvedTable =
  | { readonly ok: true; readonly lines: readonly Line[]; readonly columns: Columns; readonly rejected: RejectedRow[]; readonly days: FileDays | null }
  | { readonly ok: false; readonly reason: NotProvedReason };

const rawOf = (row: TableRow): string[] => row.cells.map(cellText);
/** The cells of these columns as one text. */
export const textIn = (row: TableRow, which: readonly number[]): string => which.map((i) => cellText(row.cells[i])).filter((t) => t !== '').join(' ');
/** Is this day one of the drive's? */
export const isInWindow = (iso: string, { startInclusive, endInclusive }: ReadingContext['window']): boolean =>
  (startInclusive === undefined || iso >= startInclusive) && (endInclusive === undefined || iso <= endInclusive);

/**
 * Every rule of AC5 but the one about payment numbers: what the ARITHMETIC proves about a table that has a heading row. {@link readTable} asks the
 * numbers too; the check of a list (Story 7.17) has a person's list say which number is whose.
 */
export function* proveTable(rows: readonly TableRow[], context: ReadingContext, { loose = false, head = [] }: ProveOptions = {}): Work<ProvedTable> {
  const no = (reason: NotProvedReason): ProvedTable => ({ ok: false, reason });
  const heading = yield* findHeadingInTurns(rows);
  if (heading === null) return no('no_headings');
  if (heading === 'ambiguous') return no('ambiguous');
  const { index: headingIndex, columns } = heading;
  const said = (row: TableRow): string => row.cells.map((c) => cellText(c).replace(/\s+/g, ' ').trim()).join('|');

  const lines: Line[] = [];
  const undated: { readonly row: TableRow; readonly rowIndex: number }[] = [];
  const balanceRows: TableRow[] = [];
  const rejected: RejectedRow[] = [];
  const textColumns = new Set([columns.date, ...columns.narration, ...columns.reference]);

  for (let rowIndex = headingIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex]!;
    if (rowIndex % 256 === 0) yield;
    if (isBlank(row)) continue;
    if ((yield* columnsOfRowInTurns(row)) !== null) {
      if (said(row) === said(rows[headingIndex]!)) continue; // repeated on the next page
      return no('ambiguous'); // a second table, with other columns
    }
    const date = parseDate(row.cells[columns.date]);
    if (date === null) {
      undated.push({ row, rowIndex });
      continue;
    }
    const change = changeOf(row, columns);
    if (change === null) return no('line_unread');
    const balance = parseBalance(row.cells[columns.balance]);
    const words = textIn(row, [...columns.narration, ...columns.reference]);
    const paise = change === 'nil' ? 0 : change.change;
    if (isBalanceRow(words) && (paise === 0 || Math.abs(paise) === Math.abs(balance ?? 0))) {
      balanceRows.push(row); // rule 2 asks it
      continue;
    }
    if (change === 'nil') {
      // ⛔ No amount and no balance where they belong, but one somewhere else on the line: it slipped out of its column (rule 3).
      // ⛔ A whole number under a heading that is no column of money is a serial number or a branch code.
      const isSlipped = (c: Cell, i: number): boolean =>
        !textColumns.has(i) && parseMoney(c).kind === 'amount' &&
        (moneyColumns(columns).includes(i) || i === columns.balance || cellText(rows[headingIndex]!.cells[i]).trim() === '' || /[.,]\d/.test(cellText(c)));
      if (balance === null && row.cells.some(isSlipped)) return no('line_unread');
      rejected.push({ rowIndex, rawRow: rawOf(row), reason: 'missing-amount' });
      if (balance === null) continue;
    }
    lines.push({ rowIndex, row, date, written: typeof row.cells[columns.date] === 'string', change: paise, reversed: change !== 'nil' && change.reversed, balance });
  }

  // ⛔ A payment ABOVE the headings would be dropped without a word. It is one when it JOINS the table: the first line's balance follows from its
  // balance, or its own from the first line's. A bank's summary up there joins nothing.
  const first = lines[0];
  const joins = (row: TableRow): boolean => {
    if (parseDate(row.cells[columns.date]) === null || first === undefined || first.balance === null) return false;
    const [change, balance] = [changeOf(row, columns), parseBalance(row.cells[columns.balance])];
    if (change === null || change === 'nil' || change.change === 0 || balance === null) return false;
    return balance + first.change === first.balance || balance - change.change === first.balance;
  };
  if (rows.slice(0, headingIndex).some(joins)) return no('ambiguous');

  // Rule 3: an amount below the headings that no line took.
  const isDebit = (l: Line): boolean => (l.reversed ? l.change > 0 : l.change < 0);
  const totals: Totals = lines.reduce((t, l) => (isDebit(l) ? { ...t, debit: t.debit - l.change } : { ...t, credit: t.credit + l.change }), { debit: 0, credit: 0 });
  const theirs = yield* otherTables(rows, lines);
  const ours = undated.filter(({ rowIndex }) => !theirs.has(rowIndex)).map(({ row }) => row);
  // ⛔ The payments' own rows: a note may say "Opening balance".
  const printing = [...rows.slice(0, headingIndex), ...balanceRows, ...ours];
  const opening = yield* printedBalances(printing, OPENING);
  const closing = yield* printedBalances(printing, CLOSING);
  const printed = new Set([...opening, ...closing].map(Math.abs));
  for (const [i, row] of ours.entries()) {
    if (i % 256 === 0) yield;
    const found = moneyColumns(columns).flatMap((column): MoneyAt[] => {
      const money = parseMoney(row.cells[column]);
      if (money.kind === 'nil' || (loose && (money.kind !== 'amount' || !/\.\d{2}/.test(cellText(row.cells[column]))))) return [];
      return [{ column, money }];
    });
    if (found.length === 0) continue;
    // Its words, without the cells that are amounts. Whether what it prints is a balance of this file, rule 2 asks below.
    const words = row.cells.filter((c) => parseMoney(c).kind !== 'amount').map(cellText).join(' ');
    const isBalance = isBalanceRow(words) && found.every(({ money }) => money.kind === 'amount' && printed.has(Math.abs(money.paise)));
    if (!isTotals(row, found, columns, totals) && !isBalance && !isSummary(row, lines, columns, totals)) return no('line_unread');
  }

  yield;
  if (lines.length > 0 && !balancesFollow(lines, opening, closing)) return no('balance');
  yield;
  if (lines.length > 0 && !datesHold(lines, context.addedOn)) return no('dates');
  const days = yield* coveredDays([...head, ...rows.slice(0, headingIndex)], lines, context.addedOn);
  return { ok: true, lines, columns, rejected, days };
}

/** Read a table, and accept it only when every rule of AC5 holds, the payment numbers' too. A table with no payment line reads as no entries. */
export function* readTable(rows: readonly TableRow[], context: ReadingContext, options: ProveOptions = {}): Work<TableReading> {
  const proved = yield* proveTable(rows, context, options);
  if (!proved.ok) return proved;
  const { lines, columns, rejected, days } = proved;
  const no = (reason: NotProvedReason): TableReading => ({ ok: false, reason });

  const entries: BankStatementEntry[] = [];
  for (const [i, line] of lines.entries()) {
    if (i % 256 === 0) yield;
    if (line.change === 0) continue; // counted above as set aside
    const printed = textIn(line.row, columns.narration);
    const narration = withoutLineBreaks(printed);
    // ⭐ Every cell, also under a heading we do not know: the channel may stand there.
    const own = rawOf(line.row).map(withoutLineBreaks).join(' ');
    const number = findPaymentNumber(columns.reference.map((i) => cellText(line.row.cells[i])), printed, own);
    const { iso } = line.date;
    if (isInWindow(iso, context.window) && line.change > 0 && !line.reversed) {
      // A channel word and no number: the text was not all found. `unsure`: a member's payment perhaps, and nobody would be told that it was passed over,
      // with a channel word or without one (Story 7.24, DL3).
      if (number.kind === 'two' || number.kind === 'unsure' || (number.kind === 'none' && saysChannel(`${own} ${line.row.near ?? ''}`))) return no('payment_number');
    }
    const rawRow = rawOf(line.row);
    entries.push({
      entry_id: bankStatement.deriveBankStatementEntryId({ bankCode: context.bankName, parserVersion: READER_VERSION, rowIndex: line.rowIndex, rawRow }),
      bank_code: context.bankName,
      transaction_date: iso,
      transaction_id_utr: number.kind === 'found' ? number.number : null,
      sender_vpa: extractVpa(narration),
      sender_name: extractSenderName(narration),
      amount: Math.abs(line.change),
      description: narration.trim(),
      entry_type: typeOf(line, narration, number),
      running_balance: line.balance,
      source_account: null,
      raw_row: rawRow,
      parser_version: READER_VERSION,
    });
  }
  return { ok: true, entries, rejected, days };
}
