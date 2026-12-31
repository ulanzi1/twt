// Which column is which? — Story 7.19 (AC4; F3, F5). By HEADING, never by position: the five parsers this replaces knew their columns by
// number, and the first real file had others. Pure.

import { cellText, type TableRow } from './cells.js';
import { atOnce, type Work } from './turns.js';

export interface Columns {
  readonly date: number;
  /** In order; may be none. */
  readonly narration: readonly number[];
  readonly reference: readonly number[];
  readonly debit?: number;
  readonly credit?: number;
  /** One amount for both directions, with `drCr` or a `Cr` / `Dr` beside the amount itself. */
  readonly amount?: number;
  readonly drCr?: number;
  readonly balance: number;
}

/** Real files have 0 to 26 rows above their headings. */
const HEADING_ROWS = 200;
/** Longer than this it is a sentence, not a heading. */
const HEADING_CHARS = 60;
/**
 * The most narration columns, and the most reference columns, that are read: the first ones. A real statement has one or two. ⛔ No limit and the text
 * next to a payment is columns times rows: a file of 200 KB with thousands of "Narration" headings took gigabytes and held the server for minutes
 * (7.27-CR-W4).
 */
export const TEXT_COLUMNS = 8;

type Role = 'date' | 'narration' | 'reference' | 'debit' | 'credit' | 'amount' | 'drCr' | 'balance';

function roleOf(heading: string): Role | null {
  const text = heading.replace(/\s+/g, ' ').trim();
  if (text === '' || text.length > HEADING_CHARS) return null;
  const debit = /debit|withdraw|\bdr\b|paid out/i.test(text);
  const credit = /credit|deposit|\bcr\b|paid in/i.test(text);
  if (/\bbal(?:ance)?\b/i.test(text)) return 'balance';
  // "Withdrawal (Dr) / Deposit (Cr)" is one column of amounts; "Dr / Cr" says only the direction.
  if (debit && credit) return /withdraw|deposit|amount|amt/i.test(text) ? 'amount' : 'drCr';
  if (/\bref|\butr\b|chq|cheque|instrument|\b(?:txn|transaction|tran)\.? ?(?:id|no|num)/i.test(text)) return 'reference';
  if (/\bdate\b|\bdt\b|value\s*da/i.test(text)) return 'date'; // HDFC cuts "Value Dat" short
  if (debit) return 'debit';
  if (credit) return 'credit';
  if (/amount|\bamt\b/i.test(text)) return 'amount';
  if (/narration|particular|description|detail|remark/i.test(text)) return 'narration';
  return null;
}

/** The matcher's days are transaction days: a value date is used only when it is the only one (F5). */
function chooseDate(row: TableRow, candidates: readonly number[]): number | undefined {
  const text = (i: number): string => cellText(row.cells[i]);
  return (
    candidates.find((i) => /\b(?:transaction|trans|txn|tran)\b/i.test(text(i))) ??
    candidates.find((i) => /post/i.test(text(i))) ??
    candidates.find((i) => !/value/i.test(text(i))) ??
    candidates[0]
  );
}

/** The columns, when this row is a heading row. `ambiguous`: two columns claim one amount role, or the balance. */
export function columnsOfRow(row: TableRow): Columns | 'ambiguous' | null {
  return atOnce(columnsOfRowInTurns(row));
}

/** A wide sheet can have thousands of cells on each of its first 200 rows. */
export function* columnsOfRowInTurns(row: TableRow): Work<Columns | 'ambiguous' | null> {
  const at: Record<Role, number[]> = { date: [], narration: [], reference: [], debit: [], credit: [], amount: [], drCr: [], balance: [] };
  for (let i = 0; i < row.cells.length; i += 1) {
    if (i > 0 && i % 256 === 0) yield;
    const cell = row.cells[i];
    const role = typeof cell === 'string' ? roleOf(cell) : null;
    if (role !== null) at[role].push(i);
  }
  const date = chooseDate(row, at.date);
  const two = at.debit.length > 0 && at.credit.length > 0;
  if (date === undefined || at.balance.length === 0 || !(two || at.amount.length > 0)) return null;
  const claimed = two ? [at.debit, at.credit, at.balance] : [at.amount, at.drCr, at.balance];
  if (claimed.some((columns) => columns.length > 1)) return 'ambiguous';
  return {
    date,
    narration: at.narration.slice(0, TEXT_COLUMNS),
    reference: at.reference.slice(0, TEXT_COLUMNS),
    balance: at.balance[0]!,
    ...(two ? { debit: at.debit[0]!, credit: at.credit[0]! } : { amount: at.amount[0]!, ...(at.drCr.length > 0 ? { drCr: at.drCr[0]! } : {}) }),
  };
}

export type FoundHeading = { readonly index: number; readonly columns: Columns } | 'ambiguous' | null;

/** The first heading row of the file, with pauses both between rows and within a wide row. */
export function* findHeadingInTurns(rows: readonly TableRow[]): Work<FoundHeading> {
  for (let index = 0; index < Math.min(rows.length, HEADING_ROWS); index += 1) {
    if (index > 0 && index % 16 === 0) yield;
    const columns = yield* columnsOfRowInTurns(rows[index]!);
    if (columns === 'ambiguous') return 'ambiguous';
    if (columns !== null) return { index, columns };
  }
  return null;
}
