// A statement counts as read only when it PROVES its own reading — Story 7.19 (AC5; `2026-12-26-663`, `-666`, `2026-12-27-681` DL2). Pure.
//
// ⭐ Two proofs, because one is not enough. Each balance must follow from the one before it: that proves the AMOUNTS. It says nothing about
// the payment numbers: a real PDF held at all 134 steps with no number found in any of 47 deposits (F1), and members who had paid would then
// be offered for rejection. So a deposit inside the drive's days that names a payment channel must also show a number.
//
// ⛔ The upload and the matcher ask THIS, with the same inputs. ⛔ "Now" is never read here: the day the file was added is passed in.

import { bankStatement } from '@twt/domain';

import { cellText, daysBetween, parseBalance, parseDate, parseMoney, type Money, type ParsedDate, type TableRow } from './cells.js';
import { columnsOfRow, findHeading, type Columns } from './columns.js';
import { deriveEntryType, extractSenderName, extractVpa, type BankParseResult, type RejectedRow } from './words.js';
import { findPaymentNumber, saysChannel, withoutLineBreaks, type PaymentNumber } from './payment-number.js';

type BankStatementEntry = bankStatement.BankStatementEntry;
type BankEntryType = bankStatement.BankEntryType;

/** Stamped on every line. ⚠ A change to how a line is read needs a new one: a line's saved id is made from it. */
export const READER_VERSION = 'table@1';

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

/** The longest stretch of days one statement may cover. */
const MAX_SPAN_DAYS = 366;
const OPENING = /\b(?:opening|starting|beginning)\s+bal(?:ance)?\b|\bb\/f\b|brought\s+forward/i;
const CLOSING = /\b(?:closing|ending)\s+bal(?:ance)?\b|\bc\/f\b|carried\s+forward/i;

interface Line {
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
    const direction = /^(?:cr?|credit)\.?$/i.test(said) ? 1 : /^(?:dr?|debit)\.?$/i.test(said) ? -1 : said !== '' ? 0 : money.marker === 'cr' ? 1 : money.marker === 'dr' ? -1 : 0;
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

/**
 * Where another small table begins below the payments, or the end of the file. Axis prints its charges there: after a blank row, under
 * headings of their own, with amounts that fall under our debit and credit. ⛔ Nothing looser: a blank row alone, or a line with two amounts,
 * can also be a payment line that slipped by one column.
 */
function endOfTable(rows: readonly TableRow[], lines: readonly Line[]): number {
  const blank = (row: TableRow | undefined): boolean => row !== undefined && row.cells.every((c) => cellText(c).trim() === '');
  for (let at = (lines[lines.length - 1]?.rowIndex ?? rows.length) + 2; at < rows.length; at += 1) {
    const words = rows[at]!.cells.map(cellText).filter((t) => t.trim() !== '');
    if (blank(rows[at - 1]) && words.length >= 3 && words.every((t) => !/\d/.test(t) && t.length <= 40)) return at;
  }
  return rows.length;
}

/** Every balance the text prints after a word such as "Opening balance", anywhere in the file. */
function printedBalances(rows: readonly TableRow[], word: RegExp): number[] {
  const found: number[] = [];
  for (const { cells } of rows) {
    const text = cells.map((c) => (typeof c === 'number' ? c.toFixed(2) : cellText(c))).join(' | ');
    const at = word.exec(text);
    if (!at) continue;
    const rest = text.slice(at.index + at[0].length).split(/\b(?:opening|closing|ending)\b/i)[0]!;
    // Two decimals (or a third): ⛔ any digits, or the date in "Opening balance as on 01/04/2026" would be one.
    const amount = /(?<![\d.,])[-−(]?\d[\d,]*\.\d{2,3}\)?(?![\d.])\s*(?:\(?(?:cr|dr)\b\)?)?/i.exec(rest);
    const balance = amount ? parseBalance(amount[0]) : null;
    if (balance !== null) found.push(balance);
  }
  return found;
}

/**
 * A summary below the payments: SBI and HDFC print the opening balance, the two totals and the closing balance in one row, under headings of
 * its own. ⛔ Believed only by its arithmetic: three amounts or more, and every one of them is one of those four of OUR reading.
 */
function isSummary(row: TableRow, lines: readonly Line[], totals: ReadonlySet<number>): boolean {
  const [first, last] = [lines[0], lines[lines.length - 1]];
  if (!first || !last) return false;
  const ends = [first, last].flatMap((l) => (l.balance === null ? [] : [l.balance, l.balance - l.change]));
  const known = new Set([...totals, ...ends.map(Math.abs)]);
  const text = row.cells.map((c) => (typeof c === 'number' ? c.toFixed(2) : cellText(c))).join(' | ');
  const amounts = [...text.matchAll(/(?<![\d.,])\d[\d,]*\.\d{2}(?!\d)/g)].map(([amount]) => parseBalance(amount));
  return amounts.length >= 3 && amounts.every((n) => n !== null && known.has(n));
}

/** Rules 1 and 2: one direction through the whole file, and the printed opening and closing balances with it. */
function balancesFollow(lines: readonly Line[], openings: readonly number[], closings: readonly number[]): boolean {
  const holds = (ordered: readonly Line[]): boolean => {
    if (ordered.length > 1 && ordered.some((l) => l.balance === null)) return false;
    if (!ordered.every((line, i) => i === 0 || ordered[i - 1]!.balance! + line.change === line.balance)) return false;
    const [first, last] = [ordered[0]!, ordered[ordered.length - 1]!];
    if (first.balance === null || last.balance === null) return true;
    return (openings.length === 0 || openings.includes(first.balance - first.change)) && (closings.length === 0 || closings.includes(last.balance));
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

/**
 * Read a table that has a heading row, and accept it only when every rule of AC5 holds. A table with no payment line reads as no entries.
 *
 * `loose`: a PDF, where the words of a footer can fall under any column. There an amount without a date counts only when it is printed with
 * decimals.
 */
export function readTable(rows: readonly TableRow[], context: ReadingContext, { loose = false }: { readonly loose?: boolean } = {}): TableReading {
  const no = (reason: NotProvedReason): TableReading => ({ ok: false, reason });
  const heading = findHeading(rows);
  if (heading === null) return no('no_headings');
  if (heading === 'ambiguous') return no('ambiguous');
  const { index: headingIndex, columns } = heading;
  const said = (row: TableRow): string => row.cells.map((c) => cellText(c).replace(/\s+/g, ' ').trim()).join('|');

  const lines: Line[] = [];
  const undated: { readonly row: TableRow; readonly rowIndex: number }[] = [];
  const rejected: RejectedRow[] = [];
  const rawOf = (row: TableRow): string[] => row.cells.map(cellText);
  const textIn = (row: TableRow, which: readonly number[]): string => which.map((i) => cellText(row.cells[i])).filter((t) => t !== '').join(' ');

  for (let rowIndex = headingIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex]!;
    if (row.cells.every((c) => cellText(c).trim() === '')) continue;
    if (columnsOfRow(row) !== null) {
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
    if ((OPENING.test(words) || CLOSING.test(words)) && (paise === 0 || Math.abs(paise) === Math.abs(balance ?? 0))) continue; // rule 2 asks it
    if (change === 'nil') {
      rejected.push({ rowIndex, rawRow: rawOf(row), reason: 'missing-amount' });
      if (balance === null) continue;
    }
    lines.push({ rowIndex, row, date, written: typeof row.cells[columns.date] === 'string', change: paise, reversed: change !== 'nil' && change.reversed, balance });
  }

  // Rule 3: an amount below the headings that no line took.
  const sum = (sign: 1 | -1, reversedToo: (l: Line) => boolean): number => lines.filter(reversedToo).reduce((n, l) => n + sign * l.change, 0);
  const isDebit = (l: Line): boolean => (l.reversed ? l.change > 0 : l.change < 0);
  const totals = new Set([sum(-1, isDebit), sum(1, (l) => !isDebit(l) && l.change !== 0)].map(Math.abs));
  const opening = printedBalances(rows, OPENING);
  const closing = printedBalances(rows, CLOSING);
  const printed = new Set([...opening, ...closing].map(Math.abs));
  const end = endOfTable(rows, lines);
  for (const { row, rowIndex } of undated) {
    if (rowIndex >= end) break;
    const amounts = moneyColumns(columns).flatMap((i) => {
      const money = parseMoney(row.cells[i]);
      if (loose && !/\.\d{2}/.test(cellText(row.cells[i]))) return [];
      return money.kind === 'nil' ? [] : [money.kind === 'amount' ? Math.abs(money.paise) : loose ? null : Number.NaN];
    }).filter((n) => n !== null);
    if (amounts.length === 0) continue;
    const words = row.cells.map(cellText).join(' ');
    const isTotals = amounts.every((n) => totals.has(n)) && (amounts.length > 1 || /total/i.test(words));
    const isBalance = (OPENING.test(words) || CLOSING.test(words)) && amounts.every((n) => totals.has(n) || printed.has(n));
    if (!isTotals && !isBalance && !isSummary(row, lines, totals)) return no('line_unread');
  }

  if (lines.length === 0) return { ok: true, entries: [], rejected };
  if (!balancesFollow(lines, opening, closing)) return no('balance');
  if (!datesHold(lines, context.addedOn)) return no('dates');

  const entries: BankStatementEntry[] = [];
  const { startInclusive, endInclusive } = context.window;
  for (const line of lines) {
    if (line.change === 0) continue; // counted above as set aside
    const printed = textIn(line.row, columns.narration);
    const narration = withoutLineBreaks(printed);
    const number = findPaymentNumber(columns.reference.map((i) => cellText(line.row.cells[i])), printed);
    const { iso } = line.date;
    const inDrive = (startInclusive === undefined || iso >= startInclusive) && (endInclusive === undefined || iso <= endInclusive);
    if (inDrive && line.change > 0 && !line.reversed) {
      // ⭐ Every cell, also under a heading we do not know: a channel word there means that the text was not all found.
      const text = `${rawOf(line.row).map(withoutLineBreaks).join(' ')} ${line.row.near ?? ''}`;
      if (number.kind === 'two' || (number.kind === 'none' && saysChannel(text))) return no('payment_number');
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
  return { ok: true, entries, rejected };
}
