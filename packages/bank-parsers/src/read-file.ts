// Read one statement file, from any bank — Story 7.19 (AC1 to AC6, AC8). ⭐ The ONE reader: the upload and the matcher both call it, with the
// same inputs, so they cannot disagree about whether a file was read (`2026-12-26-663`, `-666`).
//
// The kind from the bytes, the opening in a limited thread, the rows, the headings, the proof. ⛔ It never throws the file's words, and it
// throws only when nothing could be tried (`StatementReaderBusyError`).

import { findHeading, type Columns } from './columns.js';
import { parseDate, type TableRow } from './cells.js';
import { decodeStatementText, statementFileKind } from './kind.js';
import type { BankParseResult } from './normalize.js';
import { OPEN_FILE_LIMITS, openFile, type OpenFileInput, type OpenedTable } from './open-file.js';
import { hasReadableText, pdfRows } from './pdf-rows.js';
import { readTable, type NotProvedReason, type ReadingContext, type TableReading } from './prove.js';

/** Why a file is refused: never stored, no request to staff (`2026-12-27-678`). `no_text`: a scan, or text that comes out as nonsense (DL3). */
export type RefusedReason = 'picture' | 'other' | 'no_text';

export type StatementFileReading =
  | { readonly outcome: 'refused'; readonly reason: RefusedReason }
  /** Its password is missing, or none of those given opens it. */
  | { readonly outcome: 'locked' }
  /** A real file that did not prove its reading: a person reads it. */
  | { readonly outcome: 'not_proved'; readonly reason: NotProvedReason; readonly password: string | null }
  | ({ readonly outcome: 'read'; readonly password: string | null } & BankParseResult);

export interface ReadStatementFileInput {
  readonly bytes: Uint8Array;
  readonly context: ReadingContext;
  /** Asked ONLY when the file turns out to be locked, in the order they are to be tried. `password` in the answer is the one that opened it. */
  readonly passwords?: () => Promise<readonly string[]>;
}

export async function readStatementFile({ bytes, context, passwords }: ReadStatementFileInput): Promise<StatementFileReading> {
  const kind = statementFileKind(bytes);
  if (kind === 'picture' || kind === 'other') return { outcome: 'refused', reason: kind };
  const file: OpenFileInput = kind === 'text' ? { kind, text: decodeStatementText(bytes)!, passwords: [] } : { kind, bytes, passwords: [] };

  const deadline = Date.now() + OPEN_FILE_LIMITS.totalMs;
  let opened = await openFile(file, { deadline });
  let password: string | null = null;
  if (opened.outcome === 'locked') {
    const candidates = (await passwords?.()) ?? [];
    if (candidates.length > 0) opened = await openFile({ ...file, passwords: candidates }, { deadline });
    if (opened.outcome === 'opened') password = candidates[opened.passwordIndex ?? -1] ?? null;
  }
  if (opened.outcome === 'locked') return { outcome: 'locked' };
  if (opened.outcome === 'not_excel') return { outcome: 'refused', reason: 'other' };
  if (opened.outcome === 'limits') return { outcome: 'not_proved', reason: 'limits', password };

  let reading: TableReading;
  if ('pages' in opened) {
    if (!hasReadableText(opened.pages)) return { outcome: 'refused', reason: 'no_text' };
    const rows = pdfRows(opened.pages);
    reading = rows.ok ? readTable(rows.rows, context, { loose: true }) : rows;
  } else {
    const table = kind === 'text' ? tableOfText(opened.tables) : tableOfWorkbook(opened.tables);
    reading = typeof table === 'string' ? { ok: false, reason: table } : readTable(table, context);
  }
  if (!reading.ok) return { outcome: 'not_proved', reason: reading.reason, password };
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

/** The one sheet with headings and lines. Two such sheets: which one is the account's is not ours to guess. */
function tableOfWorkbook(tables: readonly OpenedTable[]): TableRow[] | 'no_headings' | 'ambiguous' {
  const withHeading = tables.map(rowsOf).flatMap((rows) => {
    const heading = findHeading(rows);
    return heading === null ? [] : [{ rows, lines: heading === 'ambiguous' || hasLines(rows, heading) }];
  });
  const withLines = withHeading.filter((t) => t.lines);
  if (withLines.length > 1) return 'ambiguous';
  return (withLines[0] ?? withHeading[0])?.rows ?? 'no_headings';
}

function hasLines(rows: readonly TableRow[], heading: { readonly index: number; readonly columns: Columns }): boolean {
  return rows.slice(heading.index + 1).some((row) => parseDate(row.cells[heading.columns.date]) !== null);
}
