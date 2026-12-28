// The browser's reader of a LIST of deposits — Story 7.17 (AC3). A program on an office computer made it from a family's statement; staff paste it here, or
// choose a CSV or text file. ⛔ Not the reader of bank statements (`@twt/bank-parsers`, which needs a server), and ⛔ Excel files: save them as CSV.
//
// ⭐ ONE FORMAT (`2026-12-28-700`): three values on each line, in this order: date, amount, payment number. A heading row is not needed; if there is one
// it says `date`, `amount`, `payment_number`. ⛔ NO COLUMN IS GUESSED: other headings, a fourth value or a value over two lines are refused, so nothing
// else in a file, names and balances of the family's other money, can be sent. Lines dated outside the drive's days are left out and counted. A line that
// cannot be read is named by its row, and then NOTHING is sent: half a list would look like deposits that are missing.
//
// The server keeps the same rules itself; what is mirrored here (`paiseOf`, `paymentNumberOf`) is pinned to it by this module's test.

import { STATEMENT_LIST_MAX_LINES, STATEMENT_LIST_MAX_PAISE } from '@twt/contracts';

export type ListProblemCode = 'date' | 'amount' | 'amount_too_large' | 'number_changed' | 'number' | 'columns' | 'extra' | 'quote';
export interface ListProblem {
  /** As the person sees it in their file: the first row is 1. */
  readonly row: number;
  readonly code: ListProblemCode;
}
export interface ReadLine {
  readonly row: number;
  /** `YYYY-MM-DD` */
  readonly date: string;
  readonly amountPaise: number;
  readonly paymentNumber: string | null;
}
export interface ReadList {
  readonly lines: readonly ReadLine[];
  /** Lines dated outside the drive's days, left out. */
  readonly outside: number;
  readonly problems: readonly ListProblem[];
  /** More deposits than one list may hold. */
  readonly tooMany: boolean;
}
export interface DriveDays {
  readonly from: string | null;
  readonly to: string | null;
}

/** An exact mirror of the server's `parseInrToPaise`, but `null` in the place of an error. ⛔ `* 100` on a number with decimals. */
export function paiseOf(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/^\s*(?:₹|rs\.?)?\s*/i, '')
    .replace(/[,\s]/g, '')
    .replace(/(cr|dr)$/i, '');
  const m = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  return m ? Number(m[2]) * 100 + Number((m[3] ?? '').padEnd(2, '0')) : null;
}

/** An exact mirror of the server's `savedPaymentNumber`: 12 digits, the same padded with `0000`, the 16 characters of NEFT, or 22 letters and digits. */
export function paymentNumberOf(text: string): string | null {
  if (!/[1-9]/.test(text)) return null;
  if (/^(?:0000)?\d{12}$/.test(text)) return text.slice(-12);
  return /^(?=(?:.*\d){8})(?=.*[A-Z])[A-Z0-9]{16}$/.test(text) || /^[A-Za-z0-9]{22}$/.test(text) ? text : null;
}

/** `DD/MM/YYYY`, `DD-MM-YYYY` or `YYYY-MM-DD`: the day first, always. */
export function dayOf(raw: string): string | null {
  const text = raw.trim();
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const [y, m, d] = local ? [local[3]!, local[2]!, local[1]!] : iso ? [iso[1]!, iso[2]!, iso[3]!] : [];
  if (y === undefined || m === undefined || d === undefined) return null;
  const day = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const at = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === day ? day : null;
}

/**
 * One separator over the whole text; a value in quotes may hold it. A row keeps its number, so a blank one counts. `badQuote`: the row where a quoted
 * value was opened and not closed on that row. ⛔ Read on, the lines it swallowed would be gone without a word.
 */
function rowsBy(text: string, separator: string): { readonly rows: string[][]; readonly badQuote: number | null } {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;
  let openedAt = 0;
  let badQuote: number | null = null;
  const endCell = (): void => {
    rows[rows.length - 1]!.push(cell.trim());
    cell = '';
  };
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i]!;
    if (quoted) {
      if (c === '\n') badQuote ??= openedAt;
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (c === '"' && cell.trim() === '') {
      quoted = true;
      openedAt = rows.length;
      cell = '';
    } else if (c === separator) endCell();
    else if (c === '\n') {
      endCell();
      rows.push([]);
    } else cell += c;
  }
  endCell();
  if (quoted) badQuote ??= openedAt;
  return { rows, badQuote };
}

/** A row's values without the empty ones at its end: a spreadsheet writes trailing commas. */
const valuesOf = (row: readonly string[]): readonly string[] => row.slice(0, row.reduce((end, c, i) => (c === '' ? end : i + 1), 0));
const isWord = (cell: string): boolean => /\p{L}/u.test(cell) && !/\d{3}/.test(cell);
/** A first row of words is a heading row, and then it must be exactly {@link HEADINGS}. */
const isHeading = (values: readonly string[]): boolean => values.length > 1 && values.filter((c) => c !== '').every(isWord);
const HEADINGS = 'date|amount|payment number';
const headingsOf = (values: readonly string[]): string => values.map((c) => c.toLowerCase().replace(/[\s_]+/g, ' ').trim()).join('|');

/** Excel turned the number into `4.12E+11`, or cut its zeros: fewer than twelve characters are left of it. ⛔ Not the three of an amount's thousands. */
const isChangedByExcel = (text: string): boolean => /^\d(?:\.\d+)?e\+?\d+$/i.test(text) || (/^\d{4,}(?:\.0+)?$/.test(text) && text.replace(/\.0+$/, '').length < 12);

export function readList(text: string, days: DriveDays): ReadList {
  // Every kind of line ending is one: some spreadsheets still write a carriage return alone.
  const clean = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  // The first separator that divides the first filled row: a tab before a semicolon before a comma, for an amount may hold commas.
  const tables = ['\t', ';', ','].map((s) => rowsBy(clean, s));
  const isDivided = ({ rows }: { readonly rows: readonly string[][] }): boolean => (rows.find((r) => r.some((c) => c !== ''))?.length ?? 0) > 1;
  const { rows, badQuote } = tables.find(isDivided) ?? tables[0]!;
  if (badQuote !== null) return { lines: [], outside: 0, problems: [{ row: badQuote, code: 'quote' }], tooMany: false };

  const lines: ReadLine[] = [];
  const problems: ListProblem[] = [];
  let outside = 0;
  let seenFirst = false;
  for (const [i, cells] of rows.entries()) {
    const values = valuesOf(cells);
    if (values.length === 0) continue;
    const row = i + 1;
    if (!seenFirst) {
      seenFirst = true;
      if (isHeading(values)) {
        if (headingsOf(values) !== HEADINGS) return { lines: [], outside: 0, problems: [{ row, code: 'columns' }], tooMany: false };
        continue;
      }
    }
    const [day = '', written = '', number = ''] = values;
    const date = dayOf(day);
    if (date === null) {
      problems.push({ row, code: 'date' });
      continue;
    }
    if ((days.from !== null && date < days.from) || (days.to !== null && date > days.to)) {
      outside += 1; // whatever else stands on it: it is not sent
      continue;
    }
    // ⛔ `1,500` without quotation marks is two values: here a fourth, or a third that is no payment number.
    if (values.length > 3) {
      problems.push({ row, code: 'extra' });
      continue;
    }
    const amountPaise = paiseOf(written);
    // Money that went out, however it is written; and `500,00`, which would be read a hundred times too large.
    const isNotPaidIn = /[-−–(]|dr\.?\s*$/i.test(written) || /,\d{1,2}(?![\d,])/.test(written);
    if (amountPaise === null || amountPaise <= 0 || isNotPaidIn) {
      problems.push({ row, code: 'amount' });
      continue;
    }
    if (amountPaise > STATEMENT_LIST_MAX_PAISE) {
      problems.push({ row, code: 'amount_too_large' });
      continue;
    }
    const printed = number.replace(/^'/, '').trim();
    const paymentNumber = paymentNumberOf(printed);
    if (paymentNumber === null && printed !== '' && !/^[-–—]+$/.test(printed)) {
      problems.push({ row, code: isChangedByExcel(printed) ? 'number_changed' : 'number' });
      continue;
    }
    lines.push({ row, date, amountPaise, paymentNumber });
  }
  return { lines, outside, problems, tooMany: lines.length > STATEMENT_LIST_MAX_LINES };
}
