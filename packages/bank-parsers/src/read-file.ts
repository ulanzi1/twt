// Read one statement file, from any bank — Story 7.19 (AC1 to AC6, AC8). ⭐ The ONE reader: the upload and the matcher both call it, with the
// same inputs, so they cannot disagree about whether a file was read (`2026-12-26-663`, `-666`).
//
// The kind from the bytes, the opening in a limited thread, the rows, the headings, the proof. ⛔ It never throws the file's words, and it
// throws only when nothing could be tried (`StatementReaderBusyError`, or `passwords` itself). What goes wrong in our own work on a file is the
// file's answer, `not_proved`: thrown, the matcher would try it for ever, nobody could set it aside, and its drive would never settle.

import { findHeading, type Columns } from './columns.js';
import { cellText, parseDate, parseMoney, type Cell, type TableRow } from './cells.js';
import { decodeStatementText, saysLocked, statementFileKind } from './kind.js';
import type { BankParseResult } from './words.js';
import { OPEN_FILE_LIMITS, inPlace, openFile, type OpenFileInput, type OpenedFile, type OpenedTable } from './open-file.js';
import { hasReadableText, pdfRows, withNear, type RowWithText } from './pdf-rows.js';
import { isBlank, readTable, type NotProvedReason, type ReadingContext, type TableReading } from './prove.js';
import { OutOfTime, inTurns, type Work } from './turns.js';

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

type OpenedInside = Extract<OpenedFile, { outcome: 'opened' }>;
/** What came of opening one file. `password`: the one of those given that opened it; `null` when it is not locked. */
export type StatementOpening =
  | { readonly outcome: 'opened'; readonly kind: 'text' | 'excel' | 'pdf'; readonly opened: OpenedInside; readonly password: string | null }
  /** `outOfTime`: only when the thread's TIME ended it. Too large, too many pages, damaged: that file never finishes (Story 7.27, AC4). */
  | { readonly outcome: 'limits'; readonly password: string | null; readonly outOfTime?: true }
  | { readonly outcome: 'refused'; readonly reason: 'picture' | 'other' }
  | { readonly outcome: 'locked' }
  | { readonly outcome: 'not_opened' };

/**
 * Open a file in the limited thread, with the first of these passwords that fits when it is locked, and do `work` on what came of it. The file keeps its
 * place until `work` is done ({@link inPlace}). ⛔ `work` opens no other file.
 */
export async function withStatement<T>(bytes: Uint8Array, passwords: (() => Promise<readonly string[]>) | undefined, work: (file: StatementOpening) => T | Promise<T>): Promise<T> {
  const kind = statementFileKind(bytes);
  if (kind === 'picture' || kind === 'other') return work({ outcome: 'refused', reason: kind });
  return inPlace(Date.now() + OPEN_FILE_LIMITS.totalMs - OPEN_FILE_LIMITS.timeMs, async () => work(await openStatement(kind, bytes, passwords)));
}

async function openStatement(kind: 'text' | 'excel' | 'pdf', bytes: Uint8Array, passwords?: () => Promise<readonly string[]>): Promise<StatementOpening> {
  const file: OpenFileInput = kind === 'text' ? { kind, text: decodeStatementText(bytes)!, passwords: [] } : { kind, bytes, passwords: [] };

  let opened = await openFile(file, { hasPlace: true });
  let candidates: readonly string[] = [];
  const isLocked = opened.outcome === 'locked';
  if (isLocked) {
    candidates = (await passwords?.()) ?? [];
    if (candidates.length > 0) opened = await openFile({ ...file, passwords: candidates }, { hasPlace: true });
  }
  if (opened.outcome === 'locked') return { outcome: 'locked' };
  if (opened.outcome === 'not_excel') return { outcome: 'refused', reason: 'other' };
  if (opened.outcome === 'limits' && opened.opened === undefined && (isLocked || saysLocked(bytes))) return { outcome: 'not_opened' };
  // ⭐ Also when a limit stopped the reading after the lock was open: the family is not asked again for a password that fits.
  const password = candidates[(opened.outcome === 'limits' ? opened.opened : opened)?.passwordIndex ?? -1] ?? null;
  return opened.outcome === 'limits' ? { outcome: 'limits', password, ...(opened.outOfTime ? { outOfTime: true } : {}) } : { outcome: 'opened', kind, opened, password };
}

/**
 * Our own work on an open file, on the SERVER's thread, in short turns (Story 7.27). It has its 20 seconds from now, ⛔ whatever the opening took. Out of
 * time, or a fault of ours on this file, is the file's answer (`limits`), never thrown; only the first says `outOfTime`.
 */
export async function withinTime<T>(work: Work<T>): Promise<T | { readonly ok: false; readonly reason: 'limits'; readonly fault?: string; readonly outOfTime?: true }> {
  try {
    return await inTurns(work, Date.now() + OPEN_FILE_LIMITS.proofMs); // ⛔ `await`: without it nothing is caught here
  } catch (err) {
    if (err instanceof OutOfTime) return { ok: false, reason: 'limits', outOfTime: true };
    return { ok: false, reason: 'limits', fault: err instanceof Error ? err.name : typeof err }; // ⛔ only its class: a message could quote a cell
  }
}

/** An open file as rows. `no_text`: a PDF that shows no statement. `keepNear`: for the check of a list ({@link pdfRows}). */
export function* rowsOfFile(
  { opened, kind }: Pick<Extract<StatementOpening, { outcome: 'opened' }>, 'opened' | 'kind'>,
  { keepNear = false }: { readonly keepNear?: boolean } = {},
): Work<{ readonly ok: true; readonly rows: readonly TableRow[]; readonly loose: boolean } | { readonly ok: false; readonly reason: NotProvedReason | 'no_text' }> {
  if ('pages' in opened) {
    if (!(yield* hasReadableText(opened.pages))) return { ok: false, reason: 'no_text' };
    const rows = yield* pdfRows(opened.pages, { keepNear });
    return rows.ok ? { ...rows, loose: true } : rows;
  }
  const table = kind === 'text' ? tableOfText(opened.tables) : yield* tableOfWorkbook(opened.tables);
  return typeof table === 'string' ? { ok: false, reason: table } : { ok: true, rows: keepNear ? yield* nearInTable(table) : table, loose: false };
}

/**
 * {@link withNear} for a CSV, a text or an Excel file (Story 7.17): an export may put a payment's number on a row of its own, with no date and no
 * money, under the payment. ⛔ A blank row ends what stands next to a payment: what follows it is the file's foot.
 */
function* nearInTable(rows: readonly TableRow[]): Work<readonly TableRow[]> {
  const heading = findHeading(rows);
  if (heading === null || heading === 'ambiguous') return rows;
  const { date, debit, credit, amount, balance, narration, reference } = heading.columns;
  const money = [debit, credit, amount, balance].filter((i) => i !== undefined);
  let joined = true; // no blank row since the last payment
  const withText: RowWithText[] = [];
  for (const [i, row] of rows.entries()) {
    if (i % 256 === 0) yield;
    if (i <= heading.index) {
      withText.push({ row, isPayment: false, text: null });
      continue;
    }
    const text = [...narration, ...reference].map((c) => cellText(row.cells[c]));
    if (parseDate(row.cells[date]) !== null) {
      joined = true;
      withText.push({ row, isPayment: true, text });
      continue;
    }
    if (isBlank(row)) joined = false;
    withText.push({ row, isPayment: false, text: joined && money.every((c) => parseMoney(row.cells[c]).kind === 'nil') ? text : null });
  }
  return yield* withNear(withText, narration.length);
}

export async function readStatementFile({ bytes, context, passwords }: ReadStatementFileInput): Promise<StatementFileReading> {
  return withStatement(bytes, passwords, (file) => readOpened(file, context));
}

async function readOpened(file: StatementOpening, context: ReadingContext): Promise<StatementFileReading> {
  if (file.outcome === 'refused') return file;
  if (file.outcome === 'locked' || file.outcome === 'not_opened') return { outcome: file.outcome };
  const { password } = file;
  if (file.outcome === 'limits') return { outcome: 'not_proved', reason: 'limits', password };

  const reading = await withinTime(
    (function* (): Work<TableReading | { readonly ok: false; readonly reason: 'no_text' }> {
      const table = yield* rowsOfFile(file);
      return table.ok ? yield* readTable(table.rows, context, { loose: table.loose }) : { ok: false, reason: table.reason as NotProvedReason };
    })(),
  );
  if (reading.ok) return { outcome: 'read', entries: reading.entries, rejected: reading.rejected, password };
  if (reading.reason === 'no_text') return { outcome: 'refused', reason: 'no_text' };
  return { outcome: 'not_proved', reason: reading.reason, password, ...('fault' in reading && reading.fault !== undefined ? { fault: reading.fault } : {}) };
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
function* tableOfWorkbook(tables: readonly OpenedTable[]): Work<TableRow[] | 'no_headings' | 'ambiguous'> {
  const sheets = tables.map(rowsOf).map((rows) => ({ rows, heading: findHeading(rows) }));
  const withHeading = sheets.flatMap(({ rows, heading }) => (heading === null ? [] : [{ rows, lines: heading === 'ambiguous' || hasLines(rows, heading) }]));
  const withLines = withHeading.filter((t) => t.lines);
  if (withLines.length > 1) return 'ambiguous';
  if (withHeading.length > 0) {
    for (const { rows, heading } of sheets) {
      if (heading !== null) continue;
      for (const [i, row] of rows.entries()) {
        if (i % 256 === 0) yield;
        if (looksLikePayment(row)) return 'ambiguous';
      }
    }
  }
  return (withLines[0] ?? withHeading[0])?.rows ?? 'no_headings';
}

/** A date, two amounts (what moved and the balance) and a text. ⛔ Without the text it is a bank's summary of balances. */
function looksLikePayment(row: TableRow): boolean {
  const isText = (c: Cell): boolean => typeof c === 'string' && parseDate(c) === null && parseMoney(c).kind !== 'amount' && /\p{L}{2}/u.test(c);
  return row.cells.some((c) => parseDate(c) !== null) && row.cells.filter((c) => parseMoney(c).kind === 'amount').length >= 2 && row.cells.some(isText);
}

/** Below its headings, a row with a date or with money. ⛔ Not the date alone: a sheet whose dates cannot be read would hide behind the other one. */
function hasLines(rows: readonly TableRow[], heading: { readonly index: number; readonly columns: Columns }): boolean {
  const { date, debit, credit, amount, balance } = heading.columns;
  const money = [debit, credit, amount, balance].filter((i) => i !== undefined);
  return rows.slice(heading.index + 1).some((row) => parseDate(row.cells[date]) !== null || money.some((i) => parseMoney(row.cells[i]).kind !== 'nil'));
}
