// Read one statement file, from any bank — Story 7.19 (AC1 to AC6, AC8). ⭐ The ONE reader: the upload and the matcher both call it, with the
// same inputs, so they cannot disagree about whether a file was read (`2026-12-26-663`, `-666`).
//
// The kind from the bytes, the opening in a limited thread, the rows, the headings, the proof. ⛔ It never throws the file's words, and it
// throws only when nothing could be tried (`StatementReaderBusyError`, or `passwords` itself). What goes wrong in our own work on a file is the
// file's answer, `not_proved`: thrown, the matcher would try it for ever, nobody could set it aside, and its drive would never settle.

import { findHeading, type Columns } from './columns.js';
import { parseDate, parseMoney, type Cell, type TableRow } from './cells.js';
import { decodeStatementText, saysLocked, statementFileKind } from './kind.js';
import type { BankParseResult } from './words.js';
import { OPEN_FILE_LIMITS, openFile, type OpenFileInput, type OpenedTable } from './open-file.js';
import { hasReadableText, pdfRows } from './pdf-rows.js';
import { readTable, type NotProvedReason, type ReadingContext, type TableReading } from './prove.js';

/** Why a file is refused: never stored, no request to staff (`2026-12-27-678`). `no_text`: a scan, or text that comes out as nonsense (DL3). */
export type RefusedReason = 'picture' | 'other' | 'no_text';

export type StatementFileReading =
  | { readonly outcome: 'refused'; readonly reason: RefusedReason }
  /** Its password is missing, or none of those given opens it. */
  | { readonly outcome: 'locked' }
  /** Locked, and the limits ended the try before a password opened it: nobody knows whether one of them fits. ⛔ Not a file for a person to read. */
  | { readonly outcome: 'not_opened' }
  /** A real file that did not prove its reading: a person reads it. `fault`: the class of an error of OURS on it, to be logged. */
  | { readonly outcome: 'not_proved'; readonly reason: NotProvedReason; readonly password: string | null; readonly fault?: string }
  | ({ readonly outcome: 'read'; readonly password: string | null } & BankParseResult);

export interface ReadStatementFileInput {
  readonly bytes: Uint8Array;
  readonly context: ReadingContext;
  /** Asked ONLY when the file turns out to be locked, in the order they are to be tried. `password` in the answer is the one that opened it. */
  readonly passwords?: () => Promise<readonly string[]>;
}

/** Our own work on the file took too long. */
class OutOfTime extends Error {}

export async function readStatementFile({ bytes, context, passwords }: ReadStatementFileInput): Promise<StatementFileReading> {
  const kind = statementFileKind(bytes);
  if (kind === 'picture' || kind === 'other') return { outcome: 'refused', reason: kind };
  const file: OpenFileInput = kind === 'text' ? { kind, text: decodeStatementText(bytes)!, passwords: [] } : { kind, bytes, passwords: [] };

  const deadline = Date.now() + OPEN_FILE_LIMITS.totalMs;
  let opened = await openFile(file, { deadline });
  let candidates: readonly string[] = [];
  const isLocked = opened.outcome === 'locked';
  if (isLocked) {
    candidates = (await passwords?.()) ?? [];
    if (candidates.length > 0) opened = await openFile({ ...file, passwords: candidates }, { deadline });
  }
  if (opened.outcome === 'locked') return { outcome: 'locked' };
  if (opened.outcome === 'not_excel') return { outcome: 'refused', reason: 'other' };
  if (opened.outcome === 'limits' && opened.opened === undefined && (isLocked || saysLocked(bytes))) return { outcome: 'not_opened' };
  // ⭐ Also when a limit stopped the reading after the lock was open: the family is not asked again for a password that fits.
  const password = candidates[(opened.outcome === 'limits' ? opened.opened : opened)?.passwordIndex ?? -1] ?? null;
  if (opened.outcome === 'limits') return { outcome: 'not_proved', reason: 'limits', password };

  // From here on the work is ours, on the server's own thread: `inTime` ends it, whatever the file holds.
  const until = Math.min(deadline, Date.now() + OPEN_FILE_LIMITS.proofMs);
  const inTime = (): void => {
    if (Date.now() > until) throw new OutOfTime();
  };
  let reading: TableReading;
  let fault: string | undefined;
  try {
    if ('pages' in opened) {
      if (!hasReadableText(opened.pages)) return { outcome: 'refused', reason: 'no_text' };
      const rows = pdfRows(opened.pages, inTime);
      reading = rows.ok ? readTable(rows.rows, context, { loose: true, inTime }) : rows;
    } else {
      const table = kind === 'text' ? tableOfText(opened.tables) : tableOfWorkbook(opened.tables);
      reading = typeof table === 'string' ? { ok: false, reason: table } : readTable(table, context, { inTime });
    }
  } catch (err) {
    reading = { ok: false, reason: 'limits' }; // out of time, or a fault of ours on this file
    if (!(err instanceof OutOfTime)) fault = err instanceof Error ? err.name : typeof err; // ⛔ only its class: a message could quote a cell
  }
  if (!reading.ok) return { outcome: 'not_proved', reason: reading.reason, password, ...(fault === undefined ? {} : { fault }) };
  return { outcome: 'read', entries: reading.entries, rejected: reading.rejected, password };
}

const rowsOf = (table: OpenedTable): TableRow[] => table.rows.map((cells) => ({ cells }));

/** The separator that gives a heading row; of two, the one that gives more cells in it. */
function tableOfText(tables: readonly OpenedTable[]): TableRow[] | 'no_headings' {
  const best = tables
    .map(rowsOf)
    .flatMap((rows) => {
      const heading = findHeading(rows);
      if (heading === null) return [];
      return [{ rows, cells: heading === 'ambiguous' ? 0 : rows[heading.index]!.cells.length }];
    })
    .sort((a, b) => b.cells - a.cells)[0];
  return best?.rows ?? 'no_headings';
}

/**
 * The one sheet with headings and lines. Two such sheets: which one is the account's is not ours to guess. ⛔ And a sheet (or a second HTML table)
 * WITHOUT headings that holds what looks like payments may be the rest of the statement: dropped, its payers would look unpaid.
 */
function tableOfWorkbook(tables: readonly OpenedTable[]): TableRow[] | 'no_headings' | 'ambiguous' {
  const sheets = tables.map(rowsOf).map((rows) => ({ rows, heading: findHeading(rows) }));
  const withHeading = sheets.flatMap(({ rows, heading }) => (heading === null ? [] : [{ rows, lines: heading === 'ambiguous' || hasLines(rows, heading) }]));
  const withLines = withHeading.filter((t) => t.lines);
  if (withLines.length > 1) return 'ambiguous';
  if (withHeading.length > 0 && sheets.some(({ rows, heading }) => heading === null && rows.some(looksLikePayment))) return 'ambiguous';
  return (withLines[0] ?? withHeading[0])?.rows ?? 'no_headings';
}

/** A date, two amounts (what moved and the balance) and a text. ⛔ Without the text it is a bank's summary of balances. */
function looksLikePayment(row: TableRow): boolean {
  const isText = (c: Cell): boolean => typeof c === 'string' && parseDate(c) === null && parseMoney(c).kind === 'unreadable' && /\p{L}{2}/u.test(c);
  return row.cells.some((c) => parseDate(c) !== null) && row.cells.filter((c) => parseMoney(c).kind === 'amount').length >= 2 && row.cells.some(isText);
}

/** Below its headings, a row with a date or with money. ⛔ Not the date alone: a sheet whose dates cannot be read would hide behind the other one. */
function hasLines(rows: readonly TableRow[], heading: { readonly index: number; readonly columns: Columns }): boolean {
  const { date, debit, credit, amount, balance } = heading.columns;
  const money = [debit, credit, amount, balance].filter((i) => i !== undefined);
  return rows.slice(heading.index + 1).some((row) => parseDate(row.cells[date]) !== null || money.some((i) => parseMoney(row.cells[i]).kind !== 'nil'));
}
