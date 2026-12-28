// The browser's reader of a LIST of deposits — Story 7.17 (AC3). A program on an office computer made it from a family's statement; staff paste it here, or
// choose a CSV or text file. ⛔ Not the reader of bank statements (`@twt/bank-parsers`, which needs a server), and ⛔ Excel files: save them as CSV.
//
// ⭐ Only three columns go on: date, amount, payment number. Everything else in the file, names and balances of the family's other money, is dropped HERE and
// never sent. Lines dated outside the drive's days are left out and counted. A line that cannot be read is named by its row, and then NOTHING is sent: half a
// list would look like deposits that are missing.
//
// The server keeps the same rules itself; what is mirrored here (`paiseOf`, `paymentNumberOf`) is pinned to it by this module's test.

import { STATEMENT_LIST_MAX_LINES, STATEMENT_LIST_MAX_PAISE } from '@twt/contracts';

export type ListProblemCode = 'date' | 'amount' | 'amount_too_large' | 'number_changed' | 'number' | 'number_column' | 'columns' | 'extra' | 'split' | 'quote';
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

/** A date as a payment's line carries it. */
const DATE_IN_LINE = /\b(?:\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{2}-\d{2})\b/;
/**
 * Has a quoted cell swallowed payments? A later line of it then holds a date AND the separator, wherever on the line the date stands. ⛔ Not the date
 * alone: a two-line note may well end in one.
 */
const hasSwallowed = (cell: string, separator: string): boolean => cell.split('\n').slice(1).some((line) => line.includes(separator) && DATE_IN_LINE.test(line));

/**
 * One separator over the whole text; a cell in quotes may hold it. A row keeps its number, so a blank one counts. `badQuote`: the row where a quoted
 * cell was opened and never closed, or closed only after other payments' lines. ⛔ Read on, those lines would be gone without a word.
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
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = false;
        if (hasSwallowed(cell, separator)) badQuote ??= openedAt;
      }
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

interface Columns {
  readonly date: number;
  readonly amount: number;
  /** `null`: the list has no column for it. */
  readonly number: number | null;
  /** A column that says "Dr" or "Cr"; `null`: none. */
  readonly drCr: number | null;
  /** How many columns the headings name; `null` for a list without headings. */
  readonly width: number | null;
}
const isWord = (cell: string): boolean => /\p{L}/u.test(cell) && !/\d{3}/.test(cell);
/** A heading in plain words: `UTRNumber`, `payment_number` and `Txn-ID` are "utr number", "payment number", "txn id". */
const wordsOf = (cell: string): string =>
  cell.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').replace(/[_\-./\\|()]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

/** A column that says which way the money went: "Dr/Cr", "Debit/Credit", "D/C", "Type". ⛔ One that says "amount" holds amounts. */
const DR_CR = /^(?:(?:dr cr|cr dr|debit credit|credit debit|d c|c d)(?: (?:indicator|flag|type))?|(?:(?:txn|tran|transaction) )?type)$/;

/** The columns by the words of a heading row; `null`: this is no heading row; `unusable`: it is one, and has no date or no amount. */
function headingOf(row: readonly string[]): Columns | 'unusable' | null {
  const filled = row.filter((c) => c !== '');
  if (filled.length < 2 || !filled.every(isWord)) return null;
  const words = row.map(wordsOf);
  const at = (of: readonly string[], ...patterns: readonly RegExp[]): number => patterns.reduce((found, p) => (found >= 0 ? found : of.findIndex((w) => p.test(w))), -1);
  const date = at(words, /^(?!.*value).*\bdate\b/, /\bdate\b/);
  // ⛔ A date, a balance, a slip or a number is no amount, whatever else its heading says; nor is a column of withdrawals.
  const money = words.map((w) => (/\b(?:date|balance|slip|ref|number|no|id|type)\b/.test(w) || (/\b(?:debit|withdrawals?|withdrawn)\b/.test(w) && !/\b(?:credit|deposit)/.test(w)) ? '' : w));
  const amountOf = (of: readonly string[]): number =>
    at(of, /(?:deposit|credit).*(?:amount|\bamt\b)|(?:amount|\bamt\b).*(?:deposit|credit)/, /^(?:deposit|credit)s?$/, /amount|\bamt\b/, /deposit|credit/);
  // A "Debit/Credit" column is taken for the amounts only when no other column can be.
  const named = amountOf(money.map((w) => (DR_CR.test(w) ? '' : w)));
  const amount = named >= 0 ? named : amountOf(money);
  const undated = words.map((w) => (/\bdate\b/.test(w) ? '' : w));
  // ⛔ In this order: a "Transaction ID" beside a "UTR" or a "Reference No" is the bank's own id, not the payment's number.
  const number = at(undated, /\bpayment (?:number|num|no|id|ref)\b|\butr\b|\brrn\b/, /\bref/, /\b(?:transaction|txn) (?:id|number|num|no)\b/, /^number$/);
  const drCr = words.findIndex((w, i) => i !== amount && DR_CR.test(w));
  return date < 0 || amount < 0 ? 'unusable' : { date, amount, number: number < 0 ? null : number, drCr: drCr < 0 ? null : drCr, width: row.length };
}

/** Excel turned the number into `4.12E+11`, or cut its zeros: fewer than twelve characters are left of it. */
const isChangedByExcel = (text: string): boolean => /^\d(?:\.\d+)?e\+?\d+$/i.test(text) || (/^\d+(?:\.0+)?$/.test(text) && text.replace(/\.0+$/, '').length < 12);

export function readList(text: string, days: DriveDays): ReadList {
  // Every kind of line ending is one: some spreadsheets still write a carriage return alone.
  const clean = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  // The first separator that divides the first filled row: a tab before a semicolon before a comma, for an amount may hold commas.
  const tables = ['\t', ';', ','].map((s) => rowsBy(clean, s));
  const isDivided = ({ rows }: { readonly rows: readonly string[][] }): boolean => (rows.find((r) => r.some((c) => c !== ''))?.length ?? 0) > 1;
  const chosen = tables.find(isDivided) ?? tables[0]!;
  const { rows, badQuote } = chosen;
  const isCommaList = chosen === tables[2];
  if (badQuote !== null) return { lines: [], outside: 0, problems: [{ row: badQuote, code: 'quote' }], tooMany: false };

  const lines: ReadLine[] = [];
  const problems: ListProblem[] = [];
  let outside = 0;
  let columns: Columns = { date: 0, amount: 1, number: 2, drCr: null, width: null };
  let seenFirst = false;
  for (const [i, cells] of rows.entries()) {
    if (cells.every((c) => c === '')) continue;
    const row = i + 1;
    if (!seenFirst) {
      seenFirst = true;
      const heading = headingOf(cells);
      if (heading === 'unusable') return { lines: [], outside: 0, problems: [{ row, code: 'columns' }], tooMany: false };
      if (heading !== null) {
        columns = heading;
        continue;
      }
    }
    const date = dayOf(cells[columns.date] ?? '');
    if (date === null) {
      problems.push({ row, code: 'date' });
      continue;
    }
    if ((days.from !== null && date < days.from) || (days.to !== null && date > days.to)) {
      outside += 1; // whatever else stands on it: it is not sent
      continue;
    }
    // ⛔ More values than headings: `1,500` without quotation marks is two of them, and the first would be read as one rupee.
    if (columns.width !== null && cells.slice(columns.width).some((c) => c !== '')) {
      problems.push({ row, code: 'extra' });
      continue;
    }
    const written = cells[columns.amount] ?? '';
    // ⛔ `1,500` without quotation marks, where a column follows: the amount reads `1` and the next value `500`. Rupees 1 to 99 before two or
    // three digits is that, and no drive's deposit.
    if (isCommaList && /^(?:₹|rs\.?)?\s*\d{1,2}$/i.test(written) && /^(?:\d{2}|\d{3})(?:\.\d{1,2})?(?:\s*cr)?$/i.test(cells[columns.amount + 1] ?? '')) {
      problems.push({ row, code: 'split' });
      continue;
    }
    const amountPaise = paiseOf(written);
    // Money that went out, however it is written; and `500,00`, which would be read a hundred times too large.
    const isNotPaidIn = /[-−–(]|dr\.?\s*$/i.test(written) || /,\d{1,2}(?![\d,])/.test(written) || (columns.drCr !== null && /^(?:dr|d|debit|withdrawal)\.?$/i.test(cells[columns.drCr] ?? ''));
    if (amountPaise === null || amountPaise <= 0 || isNotPaidIn) {
      problems.push({ row, code: 'amount' });
      continue;
    }
    if (amountPaise > STATEMENT_LIST_MAX_PAISE) {
      problems.push({ row, code: 'amount_too_large' });
      continue;
    }
    const printed = (columns.number === null ? '' : (cells[columns.number] ?? '')).replace(/^'/, '').trim();
    const paymentNumber = paymentNumberOf(printed);
    if (paymentNumber === null && printed !== '' && !/^[-–—]+$/.test(printed)) {
      problems.push({ row, code: isChangedByExcel(printed) ? 'number_changed' : 'number' });
      continue;
    }
    // Without headings the number is the third value. One that stands further on would be dropped without a word.
    if (paymentNumber === null && columns.width === null && cells.slice(3).some((c) => paymentNumberOf(c.replace(/^'/, '')) !== null)) {
      problems.push({ row, code: 'number_column' });
      continue;
    }
    lines.push({ row, date, amountPaise, paymentNumber });
  }
  return { lines, outside, problems, tooMany: lines.length > STATEMENT_LIST_MAX_LINES };
}
