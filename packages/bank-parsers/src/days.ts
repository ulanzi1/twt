// Which days does a file cover? — Story 7.18 (AC1; `2026-12-31-745` DL2). Pure.
//
// The last payment line is a poor sign of the last day covered: an account goes for days and weeks without a payment. Most banks print the period above
// the headings, so it is taken from there, WIDENED by the first and last line (one bank's period ends a day before its last line).
//
// ⛔ Only from the file's head. Date ranges stand in payment lines too ("interest from … to …"). ⛔ And a period that the lines do not bear out is not
// believed: one written month first would cover months that the file does not show, and a member who paid in them would look unpaid.

import { DATE_IN_TEXT, cellText, daysBetween, parseDate, type ParsedDate, type TableRow } from './cells.js';
import type { Work } from './turns.js';

/** `YYYY-MM-DD`, both ends included. */
export interface FileDays {
  readonly from: string;
  readonly to: string;
  /** The file prints its days, and they were believed. `false`: these are its first and last line, and it may cover more. */
  readonly printed: boolean;
}

/** The longest stretch of days one statement may cover. */
export const MAX_SPAN_DAYS = 366;
/** So far may a line stand outside the printed period (one bank's last line is dated the day after it). */
const LINE_OUTSIDE_DAYS = 1;
/** Longer than this a row is a paragraph, not a line that says the period. */
const PERIOD_ROW_CHARS = 1_000;

/** `December 1, 2026`, `Dec 01 2026`. ⛔ Known here only: `parseDate` reads the payment lines too, and what it takes for a date decides their ids. */
const MONTH_NAME_FIRST = String.raw`\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[\s.]*(\d{1,2})[\s,]+(\d{4})\b`;
const DATES = new RegExp(`${MONTH_NAME_FIRST}|${DATE_IN_TEXT.source}`, 'gi');
const MARKS = String.raw`[\s:|()\[\],.–—-]*`;
/** Right before the first date. */
const FROM = new RegExp(String.raw`\bfrom(?:\s+date)?${MARKS}$`, 'i');
/** Before the first date: "Statement of … Account … (D to D)". */
const STATEMENT = /\bstatement\b/i;
/** All that stands between the two dates: a time, "to" or a dash, and marks. */
const BETWEEN = new RegExp(String.raw`^(?:\s*\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?)?${MARKS}(?:(to|till|until|up\s?to)\b(?:\s+date)?${MARKS})?$`, 'i');

interface Period {
  readonly from: ParsedDate;
  readonly to: ParsedDate;
}

function dateOf([text, month, day, year]: RegExpExecArray): ParsedDate | null {
  return parseDate(month === undefined ? text : `${day!} ${month} ${year!}`);
}

/** The period that this row prints: exactly two dates, the first not after the second, with "period", "from … to" or "statement … to" beside them. */
function periodOf(row: TableRow): Period | null {
  if (row.cells.reduce<number>((n, c) => n + cellText(c).length + 1, 0) > PERIOD_ROW_CHARS) return null;
  const text = row.cells.map(cellText).join(' ').replace(/\s+/g, ' ').trim();
  const dates = [...text.matchAll(DATES)];
  if (dates.length !== 2) return null;
  const [first, second] = dates as [RegExpExecArray, RegExpExecArray];
  const [from, to] = [dateOf(first), dateOf(second)];
  if (from === null || to === null || from.iso > to.iso) return null;
  const between = BETWEEN.exec(text.slice(first.index + first[0].length, second.index));
  if (between === null) return null;
  const before = text.slice(0, first.index);
  const word = between[1]?.toLowerCase();
  // After "statement" only "to" says a period (`-745`, fifth dated line).
  const isSaid = /\bperiod\b/i.test(text) || (word !== undefined && FROM.test(before)) || (word === 'to' && STATEMENT.test(before));
  return isSaid ? { from, to } : null;
}

/** The ONE period that the head prints; `null` when it prints none, or two that differ. */
function* printedPeriod(head: readonly TableRow[]): Work<Period | null> {
  let found: Period | null = null;
  for (const [i, row] of head.entries()) {
    if (i % 64 === 0) yield;
    const period = periodOf(row);
    if (period === null) continue;
    if (found !== null && (found.from.iso !== period.from.iso || found.to.iso !== period.to.iso)) return null;
    found = period;
  }
  return found;
}

/** Do the first and last line stand inside these days, give or take {@link LINE_OUTSIDE_DAYS}? */
const bearsOut = (from: string, to: string, lines: { readonly from: string; readonly to: string }): boolean =>
  daysBetween(lines.from, from) <= LINE_OUTSIDE_DAYS && daysBetween(to, lines.to) <= LINE_OUTSIDE_DAYS;

/** Would the same period, read month first, be a shorter one? The reading that spans fewer days is the likelier one, as for the lines (`prove.ts`, rule 4). */
function isLikelierMonthFirst({ from, to }: Period): boolean {
  if (from.monthFirst === null || to.monthFirst === null || from.monthFirst > to.monthFirst) return false;
  return daysBetween(from.monthFirst, to.monthFirst) < daysBetween(from.iso, to.iso);
}

/**
 * The days a proved file covers, `null` when it shows none. `head`: what stands above its headings. `lines`: every dated line, withdrawals too.
 * `addedOn`: a printed last day after it is not believed, the last line is taken; the first day may still be.
 */
export function* coveredDays(head: readonly TableRow[], lines: readonly { readonly date: Pick<ParsedDate, 'iso'> }[], addedOn: string): Work<FileDays | null> {
  let own: { from: string; to: string } | null = null;
  for (const [i, { date }] of lines.entries()) {
    if (i % 256 === 0) yield;
    if (own === null) own = { from: date.iso, to: date.iso };
    else if (date.iso < own.from) own.from = date.iso;
    else if (date.iso > own.to) own.to = date.iso;
  }
  const byLines: FileDays | null = own === null ? null : { ...own, printed: false };

  const period = yield* printedPeriod(head);
  if (period === null || daysBetween(period.from.iso, period.to.iso) > MAX_SPAN_DAYS) return byLines;
  const [from, to] = [period.from.iso, period.to.iso];
  if (own === null) {
    // No line bears it out: ⛔ neither a last day that is still to come nor a doubtful order of day and month.
    return to > addedOn || isLikelierMonthFirst(period) ? null : { from, to, printed: true };
  }
  if (!bearsOut(from, to, own)) return byLines;
  // The lines bear out both readings, and the shorter one is month first: which is meant is in doubt, so ⛔ the wider one is not believed. The lines
  // alone only ever ask the family for more.
  if (isLikelierMonthFirst(period) && bearsOut(period.from.monthFirst!, period.to.monthFirst!, own)) return byLines;
  return { from: from < own.from ? from : own.from, to: to > own.to && to <= addedOn ? to : own.to, printed: true };
}
