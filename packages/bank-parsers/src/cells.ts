// One cell of a statement, whatever file it came from — Story 7.19 (AC3, AC5; F4, F6, F7). Pure.

import { bankStatement } from '@twt/domain';

const { parseSignedInr } = bankStatement;

/** A text, a number (Excel only), or a date read from its value (Excel only). */
export type Cell = string | number | { readonly date: string };

/**
 * One line of the file. `near`: a PDF's text beside this line when nothing shows whether it belongs to it (AC3). ⚠ For the check of a list (Story
 * 7.17, `keepNear`) it is ALL the text between the payment before and the payment after, this line's own included, in the order it is printed.
 */
export interface TableRow {
  readonly cells: readonly Cell[];
  readonly near?: string;
  /** Only for the check of a list: what {@link near} would say if every text of the file stood above its payment, or below it (Story 7.28). */
  readonly sides?: Readonly<Record<Side, SideText>>;
}

/** On which side of a payment's own line its text stands. */
export type Side = 'above' | 'below';
/** A payment's own text joined with ALL the text on one side of it, in the order it is printed. */
export interface SideText {
  readonly narration: string;
  /** Each reference column by itself. */
  readonly references: readonly string[];
}

/** The cell as text, the same on every machine and every day: a saved line's id is made from it. */
export function cellText(cell: Cell | undefined): string {
  if (cell === undefined) return '';
  if (typeof cell === 'string') return cell;
  return typeof cell === 'number' ? String(cell) : cell.date;
}

// ── Money ─────────────────────────────────────────────────────────────────────

export type Money =
  | { readonly kind: 'nil' }
  | { readonly kind: 'amount'; readonly paise: number; readonly marker: 'cr' | 'dr' | null }
  /** Something with a digit that is not an amount. */
  | { readonly kind: 'unreadable' };

const NIL: Money = { kind: 'nil' };

/** An Excel number is taken only when it is a whole number of paise, to within a hundredth of one. */
export function parseMoney(cell: Cell | undefined): Money {
  if (typeof cell === 'number') {
    const paise = Math.round(cell * 100);
    if (!Number.isSafeInteger(paise) || Math.abs(cell * 100 - paise) > 0.01) return { kind: 'unreadable' };
    return paise === 0 ? NIL : { kind: 'amount', paise, marker: null };
  }
  if (typeof cell === 'object') return { kind: 'unreadable' };
  const text = (cell ?? '').trim();
  if (!/\d/.test(text)) return NIL; // blank, or the dash some banks print for "nothing"
  const signed = parseSignedInr(text);
  if (signed === null) return { kind: 'unreadable' };
  return signed.paise === 0 ? NIL : { kind: 'amount', ...signed };
}

/** A balance: signed, `Dr` below zero, zero included. `null` when there is none, or it cannot be read. */
export function parseBalance(cell: Cell | undefined): number | null {
  if (typeof cell === 'number') {
    const money = parseMoney(cell);
    return money.kind === 'amount' ? money.paise : money.kind === 'nil' ? 0 : null;
  }
  const signed = typeof cell === 'string' ? parseSignedInr(cell) : null;
  if (signed === null) return null;
  return signed.marker === 'dr' && signed.paise > 0 ? -signed.paise : signed.paise;
}

// ── Dates ─────────────────────────────────────────────────────────────────────

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** A time of day after the date: `14:05`, `14:05:09`, `02:05 PM`. It is dropped. */
const TIME = String.raw`(?:[\sT]+\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?\s*(?:[ap]m)?)?`;
const ISO_DATE = new RegExp(String.raw`^(\d{4})-(\d{1,2})-(\d{1,2})${TIME}$`, 'i');
const NUMERIC_DATE = new RegExp(String.raw`^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})${TIME}$`, 'i');
const NAMED_DATE = new RegExp(String.raw`^(\d{1,2})[\s/.-]*([a-z]{3})[a-z]*[\s/.,-]*(\d{4}|\d{2})${TIME}$`, 'i');

function toIso(year: string, month: number, day: number): string | null {
  const y = year.length === 2 ? 2000 + Number(year) : Number(year);
  const at = new Date(Date.UTC(y, month - 1, day));
  if (at.getUTCFullYear() !== y || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return null; // 30 February
  return at.toISOString().slice(0, 10);
}

export interface ParsedDate {
  /** `YYYY-MM-DD`, read day first. */
  readonly iso: string;
  /** The same text read month first; `null` when it cannot be (a named month, an Excel date, a day past 12). */
  readonly monthFirst: string | null;
}

/** A date inside a text. ⭐ Every way `parseDate` writes a date: a named month may stand after `/`, `.`, `-`, a space or nothing (`01/Dec/2026`, `01Dec2026`). */
export const DATE_IN_TEXT = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}[\s/.-]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[\s/.,-]*\d{2,4}|\d{4}-\d{2}-\d{2})\b/i;

/** Longer than this it is a sentence, not a date. */
const DATE_CHARS = 48;

export function parseDate(cell: Cell | undefined): ParsedDate | null {
  if (typeof cell === 'object') return { iso: cell.date, monthFirst: null };
  if (typeof cell !== 'string') return null;
  const text = cell.trim();
  if (text.length > DATE_CHARS) return null;
  const numeric = NUMERIC_DATE.exec(text);
  if (numeric) {
    const [, a, b, year] = numeric;
    const iso = toIso(year!, Number(b), Number(a));
    return iso === null ? null : { iso, monthFirst: toIso(year!, Number(a), Number(b)) };
  }
  const named = NAMED_DATE.exec(text);
  const isoText = named ? null : ISO_DATE.exec(text);
  const iso = named
    ? toIso(named[3]!, MONTHS.indexOf(named[2]!.toLowerCase()) + 1, Number(named[1]))
    : isoText
      ? toIso(isoText[1]!, Number(isoText[2]), Number(isoText[3]))
      : null;
  return iso === null ? null : { iso, monthFirst: null };
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}
