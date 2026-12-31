// From the placed words of a PDF to rows of cells — Story 7.19 (AC2, AC3; F1, F15 to F17). Pure.
//
// A PDF has no table: only words with a place. A word belongs to the column whose heading it stands under. The hard part is the text that
// WRAPS: a payment's text may run on in the lines above its date, or in the lines below, and its payment number with it.
//
// ⛔ Never "the nearest line", ⛔ never "the side on which no number is missing", and ⛔ never by where a page ends or how lines are spaced: each
// of these put one member's number on another member's amount (F16; three code reviews, `2026-12-27-689`). The whole file has ONE side, and only
// a text that repeats the number of its line's own reference column shows it. Without that, a file with a number off its line is not read.

import { rowsWithoutHeadings } from './pdf-without-headings.js';
import { cellText, parseDate, parseMoney, type SideText, type TableRow } from './cells.js';
import { columnsOfRow, type Columns } from './columns.js';
import { findPaymentNumber, holdsPaymentNumber, inReferences, numbersIn, saysChannel, withoutLineBreaks, type PaymentNumber } from './payment-number.js';
import type { Work } from './turns.js';

/** One word and its place; `y` grows upwards, `h` is the letter height. */
export interface PlacedWord {
  readonly text: string;
  readonly x0: number;
  readonly x1: number;
  readonly y: number;
  readonly h: number;
}
export interface PdfPage {
  readonly words: readonly PlacedWord[];
}

/** ⭐ Every way `parseDate` writes a date: a named month may stand after `/`, `.`, `-`, a space or nothing (`01/Dec/2026`, `01Dec2026`). */
const DATE_IN_TEXT = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}[\s/.-]*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]{0,6}[\s/.,-]*\d{2,4}|\d{4}-\d{2}-\d{2})\b/i;
const AMOUNT_IN_TEXT = /\d\.\d{2}(?!\d)/;
/** An amount as a whole word, decimals or not: `500`, `1,500`, `2,000.50Cr`. ⛔ A long run of digits without commas is an account number. */
const AMOUNT_WORD = /^(?:\d{1,3}(?:,\d{2,3})*|\d{1,5})(?:\.\d{1,2})?(?:cr|dr)?$/i;
/** With decimals or a thousands comma: what a page number or a branch code has not. */
const PRINTED_AS_MONEY = /^(?:\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+\.\d{1,2})(?:cr|dr)?$/i;
const AMOUNT_WORD_IN_TEXT = /(?:^|\s)(?:\d{1,3}(?:,\d{2,3})*|\d{1,5})(?:\.\d{1,2})?(?:cr|dr)?(?:\s|$)/i;

/** Is there a statement to read at all? One page must show a date AND an amount with two decimals; a scan shows neither, nonsense text too (AC2). */
export function* hasReadableText(pages: readonly PdfPage[]): Work<boolean> {
  for (const { words } of pages) {
    yield;
    const text = words.map((w) => w.text).join(' ');
    if (DATE_IN_TEXT.test(text) && AMOUNT_IN_TEXT.test(text)) return true;
  }
  return false;
}

export interface TextLine {
  readonly page: number;
  readonly y: number;
  readonly h: number;
  /** Left to right. */
  readonly words: readonly PlacedWord[];
}

export const textOf = (words: readonly PlacedWord[]): string => words.map((w) => w.text).join(' ');

/** Letters this many times the page's usual height are a watermark (Axis prints its name across the table). ⛔ Kept, they glue lines together. */
const WATERMARK = 2.5;

export function linesOf(page: PdfPage, pageIndex: number): TextLine[] {
  const heights = page.words.map((w) => w.h).sort((a, b) => a - b);
  const usual = heights[Math.floor(heights.length / 2)] ?? 0;
  const lines: { y: number; h: number; words: PlacedWord[] }[] = [];
  for (const word of page.words.filter((w) => w.h <= WATERMARK * usual).sort((a, b) => b.y - a.y || a.x0 - b.x0)) {
    const line = lines[lines.length - 1];
    if (line && line.y - word.y <= 0.35 * Math.min(line.h, word.h)) {
      line.words.push(word);
      line.h = Math.max(line.h, word.h);
    } else {
      lines.push({ y: word.y, h: word.h, words: [word] });
    }
  }
  return lines.map((l) => ({ page: pageIndex, y: l.y, h: l.h, words: l.words.sort((a, b) => a.x0 - b.x0) }));
}

interface HeadingCell {
  text: string;
  x0: number;
  x1: number;
}
interface Heading {
  readonly cells: readonly HeadingCell[];
  readonly columns: Columns;
}

/** The heading's columns from up to three printed lines: "Withdrawal" above "Amount (INR)" is one column (F15). */
function headingFrom(lines: readonly TextLine[]): readonly HeadingCell[] {
  const cells: HeadingCell[] = [];
  for (const line of lines) {
    const parts: HeadingCell[] = [];
    for (const word of line.words) {
      const last = parts[parts.length - 1];
      if (last && word.x0 - last.x1 < 0.9 * word.h) {
        last.text += ` ${word.text}`;
        last.x1 = word.x1;
      } else {
        parts.push({ text: word.text, x0: word.x0, x1: word.x1 });
      }
    }
    for (const part of parts) {
      const over = cells.filter((c) => part.x0 < c.x1 && part.x1 > c.x0);
      if (over.length === 1) {
        over[0]!.text += ` ${part.text}`;
        over[0]!.x0 = Math.min(over[0]!.x0, part.x0);
        over[0]!.x1 = Math.max(over[0]!.x1, part.x1);
      } else if (over.length === 0) {
        cells.push(part);
      }
    }
  }
  return cells.sort((a, b) => a.x0 - b.x0);
}

/** A line of headings holds no number: HDFC prints "Statement From : 01/12/2026 To : …" right above them, over the first two columns. */
const HOLDS_NUMBER = /\d{2}/;

/** More words than this are no headings. */
const HEADING_WORDS = 100;

/** The heading that starts at this line, with how many lines it takes. */
function headingAt(lines: readonly TextLine[], at: number): { readonly heading: Heading; readonly size: number } | 'ambiguous' | null {
  for (let size = 1; size <= 3 && at + size <= lines.length; size += 1) {
    const taken = lines.slice(at, at + size);
    if (taken.reduce((n, l) => n + l.words.length, 0) > HEADING_WORDS) return null;
    if (taken[0]!.y - taken[size - 1]!.y > 2.5 * taken[0]!.h || HOLDS_NUMBER.test(textOf(taken[size - 1]!.words))) return null;
    const cells = headingFrom(taken);
    const columns = columnsOfRow({ cells: cells.map((c) => c.text) });
    if (columns === 'ambiguous') return 'ambiguous';
    if (columns !== null) return { heading: { cells, columns }, size };
  }
  return null;
}

/**
 * Where one column ends and the next begins: between the middles of two neighbouring headings, the widest strip that the fewest words
 * cross. ⛔ Halfway between the headings: a text column's words start far to the left of its heading.
 */
function* bordersOf(cells: readonly HeadingCell[], words: readonly PlacedWord[]): Work<number[]> {
  const borders: number[] = [];
  for (const [i, right] of cells.slice(1).entries()) {
    yield;
    const from = (cells[i]!.x0 + cells[i]!.x1) / 2;
    const to = (right.x0 + right.x1) / 2;
    const near = words.filter((w) => w.x1 > from && w.x0 < to);
    yield; // each of these parts may take a turn by itself: a file may hold 200,000 words
    const edges = [...new Set([from, to, ...near.flatMap((w) => [w.x0, w.x1]).filter((x) => x > from && x < to)])].sort((a, b) => a - b);
    // How many words cross each strip: those that have started by its left edge, less those that have ended. ⛔ Not by asking every word again for
    // every strip: a stranger's file may hold hundreds of thousands of them.
    yield;
    const wide = near.filter((w) => w.x1 > w.x0);
    const starts = wide.map((w) => w.x0).sort((a, b) => a - b);
    yield;
    const ends = wide.map((w) => w.x1).sort((a, b) => a - b);
    yield;
    let [started, ended] = [0, 0];
    const strips = edges.slice(1).map((x1, e) => {
      const x0 = edges[e]!;
      while (started < starts.length && starts[started]! <= x0) started += 1;
      while (ended < ends.length && ends[ended]! <= x0) ended += 1;
      return { x0, x1, crossed: started - ended };
    });
    const fewest = strips.reduce((least, strip) => Math.min(least, strip.crossed), Number.POSITIVE_INFINITY);
    // Neighbouring strips that are as empty are ONE strip: words that end a hair apart must not cut a gap into slivers.
    const gaps: { x0: number; x1: number }[] = [];
    for (const { x0, x1, crossed } of strips) {
      const last = gaps[gaps.length - 1];
      if (crossed !== fewest) continue;
      if (last && last.x1 === x0) last.x1 = x1;
      else gaps.push({ x0, x1 });
    }
    // A gap with words on both sides comes first, when it is clearly wider than a space: a text column whose words all end before the middle of
    // its heading leaves an empty strip there, and that strip is no border.
    const between = gaps.filter((g) => g.x0 > from && g.x1 < to && g.x1 - g.x0 >= 1.2 * (near[0]?.h ?? 0));
    const candidates = between.length > 0 ? between : gaps;
    const best = candidates.reduce((a, b) => (b.x1 - b.x0 > a.x1 - a.x0 ? b : a), candidates[0] ?? { x0: from, x1: to });
    borders.push((best.x0 + best.x1) / 2);
  }
  return borders;
}

interface PlacedLine extends TextLine {
  readonly cells: readonly string[];
  readonly dated: boolean;
  /** An amount or a balance under its heading: a line of its own, never wrapped text. */
  readonly money: boolean;
}

interface Payment {
  readonly line: PlacedLine;
  readonly above: PlacedLine[];
  readonly beside: PlacedLine[];
  readonly below: PlacedLine[];
  /** The part of its text that stands on the next page, or on the page before. */
  readonly overPage: PlacedLine[];
}

/** Wrapped text stands in an unbroken block: a wider step than this ends it. */
const BLOCK_STEP = 3;
/** Closer than this to its date's line, a text stands ON that line (ICICI centres the date beside five lines of text) … */
const SAME_LINE = 0.75;
/** … when no other dated line is this near. ⛔ Never "the nearer of two". */
const OTHER_LINE = 1.5;
export type PdfRows = { readonly ok: true; readonly rows: readonly TableRow[] } | { readonly ok: false; readonly reason: 'no_headings' | 'ambiguous' | 'balance' | 'dates' };

/** The same words at the same height; a page number may differ. */
export const furnitureKey = (l: TextLine): string => `${Math.round(l.y)}|${textOf(l.words).replace(/\b\d{1,3}\b/g, '#')}`;

/**
 * Where the payments begin on a page that repeats no headings. HDFC prints them once, and the family's name, address and account above every
 * page: all down to the lowest line that also stood above the headings, at the same height. ⛔ Never past a line with a date and an amount.
 */
function endOfPageHead(lines: readonly TextLine[], known: ReadonlySet<string>): number {
  const end = lines.reduce((last, l, i) => (known.has(furnitureKey(l)) ? i : last), -1) + 1;
  // A date written as one word and an amount; or any date and TWO amounts (what moved and the balance), wherever the date stands: a bank may print
  // its transaction id first. ⛔ One named date and one amount is a head: "Balance as on 01 Dec 2026: 500.00".
  const isPayment = ({ words }: TextLine): boolean =>
    (words.some((w) => parseDate(w.text) !== null) && AMOUNT_IN_TEXT.test(textOf(words))) ||
    (DATE_IN_TEXT.test(textOf(words)) && words.filter((w) => AMOUNT_IN_TEXT.test(w.text)).length >= 2);
  return lines.slice(0, end).some(isPayment) ? 0 : end;
}

/** A date under the heading of dates, and an amount. ⛔ "A date somewhere on the line": Axis's little table of charges below has dates and amounts too. */
function isPaymentUnder({ cells, columns: { date } }: Heading, { words }: TextLine, amount: RegExp = AMOUNT_IN_TEXT): boolean {
  const [from, to] = [cells[date - 1]?.x1 ?? Number.NEGATIVE_INFINITY, cells[date + 1]?.x0 ?? Number.POSITIVE_INFINITY];
  return DATE_IN_TEXT.test(textOf(words.filter((w) => (w.x0 + w.x1) / 2 > from && (w.x0 + w.x1) / 2 < to))) && amount.test(textOf(words));
}

/**
 * A payment ABOVE the first headings: a date under the heading of dates, and amounts under TWO headings of money (what moved, and the balance).
 * ⛔ "A date and an amount": the family's page head has "Balance as on 01/12/2026: 500.00", and a head that speaks of a balance is not counted
 * (a page of payments that lost its headings has lines that do not).
 */
function isPaymentAbove(heading: Heading, line: TextLine): boolean {
  const { cells, columns } = heading;
  const under = (i: number, amount: RegExp): boolean => {
    const middle = (a: number, b: number): number => (cells[a]!.x0 + cells[a]!.x1 + cells[b]!.x0 + cells[b]!.x1) / 4;
    const from = i > 0 ? middle(i - 1, i) : Number.NEGATIVE_INFINITY;
    const to = i + 1 < cells.length ? middle(i, i + 1) : Number.POSITIVE_INFINITY;
    return line.words.some((w) => (w.x0 + w.x1) / 2 > from && (w.x0 + w.x1) / 2 < to && amount.test(w.text) && /[1-9]/.test(w.text));
  };
  const money = [columns.debit, columns.credit, columns.amount, columns.balance].filter((i): i is number => i !== undefined);
  const text = textOf(line.words);
  // ⛔ A head that speaks of a balance is none. A payment may say "Bal" too (a surname): one that names a channel or a number is a payment.
  const isBalanceHead = /\bbal(?:ance)?\b/i.test(text) && !saysChannel(text) && !holdsPaymentNumber(text);
  // Two amounts, neither zero, and at least one printed as money is: "Branch 123 … Code 45" is a head.
  return (
    isPaymentUnder(heading, line, AMOUNT_WORD_IN_TEXT) && !isBalanceHead &&
    money.filter((i) => under(i, AMOUNT_WORD)).length >= 2 && money.some((i) => under(i, PRINTED_AS_MONEY))
  );
}

/** The lines below one row of headings, to the page's end or the next headings on it. */
interface Part {
  readonly page: number;
  readonly heading: Heading;
  readonly lines: readonly TextLine[];
}

/** A row on its way out: `text` is what it says when it is a line without a date and without money, else `null`. */
export interface RowWithText {
  readonly row: TableRow;
  readonly isPayment: boolean;
  /** Each kind of column by itself, so that a number broken over two lines is not joined to another column's words. */
  readonly text: readonly string[] | null;
}
/**
 * Give every payment the text between the payment before it and the payment after it, its own included, in the order it is printed (Story 7.17,
 * AC4). ⛔ This says what stands NEAR a payment, never what is its own: only a person's list may use it, and `readStatementFile` never does.
 *
 * `narrations`: how many of the text columns, the first ones, are narration; the others are references. It is asked for `sides` alone (Story 7.28).
 */
export function* withNear(rows: readonly RowWithText[], narrations: number): Work<TableRow[]> {
  const before: RowWithText[][] = []; // the lines above each payment, back to the one before
  let run: RowWithText[] = [];
  for (const [i, item] of rows.entries()) {
    if (i % 256 === 0) yield;
    if (item.isPayment) {
      before.push(run);
      run = [];
    } else if (item.text !== null) {
      run.push(item);
    }
  }
  before.push(run);
  let at = 0;
  const out: TableRow[] = [];
  for (const [i, item] of rows.entries()) {
    if (i % 64 === 0) yield;
    if (!item.isPayment) {
      out.push(item.row);
      continue;
    }
    const [above, below] = [before[at]!, before[at + 1]!];
    at += 1;
    // ⛔ A turn between the columns: under one payment may stand a file's whole foot.
    const textsOf = function* (lines: readonly RowWithText[]): Work<string[]> {
      const texts: string[] = [];
      for (let c = 0; c < item.text!.length; c += 1) {
        yield;
        texts.push(lines.map((l) => l.text![c]!).filter((t) => t !== '').join('\n'));
      }
      return texts;
    };
    const side = function* (lines: readonly RowWithText[]): Work<SideText> {
      const texts = yield* textsOf(lines);
      return { narration: texts.slice(0, narrations).filter((t) => t !== '').join(' '), references: texts.slice(narrations) };
    };
    const near = (yield* textsOf([...above, item, ...below])).join('\n \n');
    out.push({ ...item.row, near, sides: { above: yield* side([...above, item]), below: yield* side([item, ...below]) } });
  }
  return out;
}

/**
 * The words of a PDF as rows: the lines above the headings, the headings once, then one row for each payment and each other line.
 * `keepNear`: for the check of a list, see {@link withNear}; text off a payment's line then refuses nothing.
 */
export function* pdfRows(pages: readonly PdfPage[], { keepNear = false }: { readonly keepNear?: boolean } = {}): Work<PdfRows> {
  // (1) Each page's lines, and where its headings are. A page without headings goes on with the last ones.
  let current = null as Heading | null;
  const before: TextLine[] = [];
  let head: ReadonlySet<string> | null = null; // what stood above the first headings
  const parts: Part[] = [];
  for (const [p, page] of pages.entries()) {
    yield;
    const lines = linesOf(page, p);
    let at = 0;
    let start: number | null = null; // below the last headings on THIS page
    while (at < lines.length) {
      const found = headingAt(lines, at);
      if (found === 'ambiguous') return { ok: false, reason: 'ambiguous' };
      if (found === null) {
        at += 1;
        if (at % 64 === 0) yield;
        continue;
      }
      if (current !== null && headingText(current) !== headingText(found.heading)) return { ok: false, reason: 'ambiguous' }; // a second table
      if (current === null) {
        for (const l of lines.slice(0, at)) before.push(l);
        // ⛔ A page whose headings were not recognised holds payments that would be dropped without a word.
        if (before.some((l) => isPaymentAbove(found.heading, l))) return { ok: false, reason: 'ambiguous' };
      } else if (start !== null) {
        if (at > start) parts.push({ page: p, heading: current, lines: lines.slice(start, at) }); // ⭐ the headings again, further down the same page
      } else if (lines.slice(0, at).some((l) => isPaymentUnder(current!, l))) {
        return { ok: false, reason: 'ambiguous' };
      }
      // ⭐ Otherwise what stands above a later page's first headings is that page's own head: dropped.
      current = found.heading;
      at += found.size;
      start = at;
    }
    if (current === null) {
      for (const l of lines) before.push(l);
      continue;
    }
    head ??= new Set(before.map(furnitureKey));
    parts.push({ page: p, heading: current, lines: lines.slice(start ?? endOfPageHead(lines, head)) });
  }
  if (current === null) return yield* rowsWithoutHeadings(pages, { keepNear });

  // (2) Page heads and footers: the same words at the same height on EVERY page. ⛔ On two pages is not enough: rows stand at fixed heights,
  // and a family's statement names the same payer again and again. A line that names a channel or a number is never dropped.
  const seen = new Map<string, Set<number>>();
  for (const { lines } of parts) {
    yield;
    for (const l of lines) {
      const key = furnitureKey(l);
      seen.set(key, (seen.get(key) ?? new Set()).add(l.page));
    }
  }
  const pageCount = new Set(parts.map((part) => part.page)).size;
  const isFurniture = (l: TextLine): boolean =>
    pageCount >= 3 && seen.get(furnitureKey(l))!.size === pageCount && !saysChannel(textOf(l.words)) && !holdsPaymentNumber(textOf(l.words));
  // For the text NEXT TO a payment (`keepNear`) a number does not save such a line: no payment's number stands in the same words at the same
  // height on every page, and two pages are enough, because nothing is dropped from the table. ⛔ Only a line with a WHOLE number: the key passes
  // over runs of three digits, and the short tails of wrapped numbers stand at the same heights page after page.
  const isPageFoot = (l: TextLine): boolean => pageCount >= 2 && seen.get(furnitureKey(l))!.size === pageCount && holdsPaymentNumber(textOf(l.words));

  // (3) A cell for every word. The borders come from the lines that hold payments, all pages with the same headings together.
  const borders = new Map<string, number[]>();
  const placeKey = (h: Heading): string => h.cells.map((c) => Math.round(c.x0 / 4)).join(',');
  for (const key of new Set(parts.map((part) => placeKey(part.heading)))) {
    const own = parts.filter((part) => placeKey(part.heading) === key);
    const { heading } = own[0]!;
    const isPayment = (l: TextLine): boolean => isPaymentUnder(heading, l);
    const words: PlacedWord[] = [];
    for (const { lines } of own) {
      yield;
      let end = lines.length;
      while (end > 0 && !isPayment(lines[end - 1]!)) end -= 1;
      for (const l of lines.slice(0, end)) for (const w of l.words) words.push(w);
    }
    borders.set(key, yield* bordersOf(heading.cells, words));
  }
  const { columns } = current;
  const width = current.cells.length;
  const amountColumns = [columns.debit, columns.credit, columns.amount, columns.balance].filter((i) => i !== undefined);
  const textColumns = [...columns.narration, ...columns.reference];
  const place = (line: TextLine, edges: readonly number[]): PlacedLine => {
    const words: PlacedWord[][] = Array.from({ length: width }, () => []);
    for (const word of line.words) {
      const middle = (word.x0 + word.x1) / 2;
      const column = edges.findIndex((x) => middle < x);
      words[column === -1 ? width - 1 : column]!.push(word);
    }
    const cells = words.map(textOf);
    return {
      ...line,
      cells,
      dated: parseDate(cells[columns.date]) !== null,
      money: amountColumns.some((i) => /\.\d{2}/.test(cells[i]!) && parseMoney(cells[i]).kind !== 'unreadable'),
    };
  };
  const placed: PlacedLine[][] = [];
  for (const { heading, lines } of parts) {
    yield;
    const edges = borders.get(placeKey(heading))!;
    const own: PlacedLine[] = [];
    for (const [i, l] of lines.entries()) {
      if (i % 256 === 255) yield;
      const line = place(l, edges);
      if (line.dated || line.money || !isFurniture(line)) own.push(line);
    }
    placed.push(own);
  }

  // (4) Every payment with the text around it, part by part.
  const textIn = (l: PlacedLine): string => textColumns.map((i) => l.cells[i]!).filter((t) => t !== '').join(' ');
  /** All that these lines say, in every column. Only a payment that says NEFT has a 16-character number (Story 7.24). */
  const allOf = (lines: readonly PlacedLine[]): string => lines.map((l) => l.cells.join(' ')).join(' ');
  /** What these lines give, read together as the payment's text would be: a number broken over two of them too. */
  const readAsOne = (lines: readonly PlacedLine[], line: string = allOf(lines)): PaymentNumber => {
    const joined = (which: readonly number[]): string => lines.map((l) => which.map((i) => l.cells[i]!).filter((t) => t !== '').join(' ')).filter((t) => t !== '').join('\n');
    return findPaymentNumber(columns.reference.map((i) => joined([i])), joined(columns.narration), line);
  };
  const numberOf = (lines: readonly PlacedLine[], line?: string): string | null => {
    const found = readAsOne(lines, line);
    return found.kind === 'found' ? found.number : null;
  };
  /** What a text beside a payment would add: the whole numbers in it, and the one that it completes on the payment's own line. */
  const numbersBeside = (payment: PlacedLine, wrapped: readonly PlacedLine[], side: 'above' | 'below'): string[] => {
    if (wrapped.length === 0) return [];
    const line = allOf([payment, ...wrapped]);
    const found = new Set(numbersIn(wrapped.map(textIn).join(' '), line));
    const own = numberOf(wrapped, line); // one broken inside the text itself: it may repeat the line's own reference
    if (own !== null) found.add(own);
    const whole = readAsOne(side === 'above' ? [...wrapped, payment] : [payment, ...wrapped], line);
    const alone = readAsOne([payment], line);
    if (whole.kind === 'found' && whole.number !== (alone.kind === 'found' ? alone.number : null)) found.add(whole.number);
    // Joined, it says two numbers: the text holds another than the line's own, and dropping it would keep the wrong one (a bank's own "Txn ID").
    if (whole.kind === 'two' && alone.kind !== 'two') found.add('two');
    // … and any number that joining the lines spells, wherever it stands: one too many only sends the file to a person.
    const narrationOf = (lines: readonly PlacedLine[]): string => lines.map((l) => columns.narration.map((i) => l.cells[i]!).join(' ')).join('\n');
    const onItsLine = new Set(numbersIn(textIn(payment), line));
    for (const n of numbersIn(withoutLineBreaks(narrationOf(side === 'above' ? [...wrapped, payment] : [payment, ...wrapped])), line)) if (!onItsLine.has(n)) found.add(n);
    return [...found];
  };
  const ownNumbers = ({ line }: Payment): string[] => numbersIn(columns.reference.map((c) => line.cells[c]!).join(' '), allOf([line]));
  const items: (Payment | PlacedLine)[] = [];
  /** A number above a part's first payment, or below its last: with the payment of the part before, or after, whose text it may be. */
  const ends: { readonly side: 'above' | 'below'; readonly numbers: readonly string[]; readonly at: Payment }[] = [];
  /** Whose text repeats the number of its own reference column (HDFC): the surest sign of the side. */
  const echoes = { above: false, below: false };
  let numberOffItsLine = false;
  for (const lines of placed) {
    yield;
    const paymentOf = new Map(lines.filter((l) => l.dated).map((line): [PlacedLine, Payment] => [line, { line, above: [], beside: [], below: [], overPage: [] }]));
    const payments = [...paymentOf.values()];
    const owned = new Set<PlacedLine>(paymentOf.keys());
    const indexOf = new Map(lines.map((l, i) => [l, i]));
    let next = 0; // the first payment below the line in hand
    for (const line of lines) {
      if (line.dated) next += 1;
      if (line.dated || line.money) continue;
      const near = [payments[next - 1], payments[next]]
        .flatMap((payment) => (payment ? [{ payment, far: Math.abs(payment.line.y - line.y) / Math.max(payment.line.h, line.h) }] : []))
        .sort((a, b) => a.far - b.far);
      if (near[0] && near[0].far <= SAME_LINE && (near[1] === undefined || near[1].far > OTHER_LINE)) {
        near[0].payment.beside.push(line);
        owned.add(line);
      }
    }
    for (const [i, payment] of payments.entries()) {
      if (i % 64 === 63) yield;
      const at = indexOf.get(payment.line)!;
      const block = (step: 1 | -1): PlacedLine[] => {
        const taken: PlacedLine[] = [];
        let from: PlacedLine = payment.line;
        for (let k = at + step; k >= 0 && k < lines.length; k += step) {
          const line = lines[k]!;
          if (payment.beside.includes(line)) {
            from = line;
            continue;
          }
          if (owned.has(line) || line.money || Math.abs(line.y - from.y) > BLOCK_STEP * Math.max(line.h, from.h)) break;
          taken.push(line);
          from = line;
        }
        return step === 1 ? taken : taken.reverse();
      };
      for (const l of block(-1)) payment.above.push(l);
      for (const l of block(1)) payment.below.push(l);
      if (keepNear) continue; // whose text it is, nobody asks here
      const [above, below, own] = [numbersBeside(payment.line, payment.above, 'above'), numbersBeside(payment.line, payment.below, 'below'), new Set(ownNumbers(payment))];
      if (above.some((n) => own.has(n))) echoes.above = true;
      if (below.some((n) => own.has(n))) echoes.below = true;
      if (above.length > 0 || below.length > 0) numberOffItsLine = true;
      if (i === 0 && above.length > 0) ends.push({ side: 'above', numbers: above, at: payment });
      if (i === payments.length - 1 && below.length > 0) ends.push({ side: 'below', numbers: below, at: payment });
    }
    for (const l of lines) {
      if (l.dated) items.push(paymentOf.get(l)!);
      else if (!owned.has(l)) items.push(l);
    }
  }
  yield;
  const payments = items.filter((item) => 'line' in item);
  const side = sideOf();
  if (side === 'ambiguous') return { ok: false, reason: 'ambiguous' };
  // ⛔ A wrapped number is taken only when it is the one in the SAME payment's reference column: a proven side is not enough (one coincidence, a
  // charge that carries its neighbour's number, "proved" the wrong side and moved every other number; `-689`, dated line).
  const isOwn = (payment: Payment, numbers: readonly string[]): boolean => {
    const own = new Set(ownNumbers(payment));
    return numbers.every((n) => own.has(n));
  };

  /** The one side of the whole file; `null`: no number stands off its line, and none is needed. */
  function sideOf(): 'above' | 'below' | 'ambiguous' | null {
    if (!numberOffItsLine) return null;
    // Only the reference column proves a side (`-689`). No proof, or proof of both: nothing is chosen.
    if (echoes.above === echoes.below) return 'ambiguous';
    const shown = echoes.above ? 'above' : 'below';
    // ⛔ The end of a page that says the opposite is not passed over, unless the reference column explains it: a text that runs over the page break
    // stands beside the wrong payment, and its number is the reference of the payment it belongs to, on the other page.
    const order = new Map(payments.map((p, i) => [p, i]));
    const explained = ends.every(({ side: says, numbers, at }) => {
      const owner = payments[order.get(at)! + (says === 'above' ? -1 : 1)];
      return says === shown || (owner !== undefined && owner.line.page !== at.line.page && ownNumbers(owner).some((n) => numbers.includes(n)));
    });
    return explained ? shown : 'ambiguous';
  }

  // The side decides across a page break too: with the text below, what stands above a page's first payment is the end of the last payment
  // of the page before; with the text above, what stands below a page's last is the start of the next page's first.
  payments.forEach((payment, i) => {
    const next = payments[i + 1];
    if (side === null || next === undefined || next.line.page === payment.line.page) return;
    if (side === 'below') payment.overPage.push(...next.above);
    else next.overPage.push(...payment.below);
  });
  if (side !== null) {
    for (const [i, payment] of payments.entries()) {
      if (i % 64 === 0) yield;
      const wrapped = side === 'above' ? payment.above : payment.below;
      if (!isOwn(payment, numbersBeside(payment.line, wrapped, side)) || !isOwn(payment, numbersIn(payment.overPage.map(textIn).join(' '), allOf([payment.line, ...payment.overPage])))) {
        return { ok: false, reason: 'ambiguous' };
      }
    }
  }

  // (5) The rows.
  const rows: TableRow[] = before.map((l) => ({ cells: [textOf(l.words)] }));
  rows.push({ cells: current.cells.map((c) => c.text) });
  const wrapped = new Set(items.flatMap((item) => ('line' in item ? [...(side === 'above' ? item.above : side === 'below' ? item.below : []), ...item.overPage] : [])));
  // A number between two payments that belongs to neither (a wide gap): reading on would lose it without a word.
  const reach = new Map<number, { readonly first: number; last: number }>(); // of each page's payments
  items.forEach((item, i) => {
    if (!('line' in item)) return;
    const own = reach.get(item.line.page);
    if (own) own.last = i;
    else reach.set(item.line.page, { first: i, last: i });
  });
  const isBetween = (page: number, i: number): boolean => i > (reach.get(page)?.first ?? i) && i < (reach.get(page)?.last ?? i);
  const isOrphan = (item: Payment | PlacedLine, i: number): item is PlacedLine => !('line' in item) && !wrapped.has(item) && isBetween(item.page, i);
  if (!keepNear) {
    for (const [i, item] of items.entries()) {
      if (i % 64 === 0) yield;
      if (!isOrphan(item, i)) continue;
      const next = items[i + 1]; // one broken over this line and the next
      const isLost = holdsPaymentNumber(textIn(item)) || (next !== undefined && isOrphan(next, i + 1) && numberOf([item, next]) !== null);
      if (isLost) return { ok: false, reason: 'ambiguous' };
    }
  }
  const joinedIn = (which: readonly number[], of: readonly PlacedLine[]): string => of.map((l) => which.map((i) => l.cells[i]!).filter((t) => t !== '').join(' ')).filter((t) => t !== '').join('\n');
  if (keepNear) {
    const texts = (of: readonly PlacedLine[]): string[] => [columns.narration, columns.reference].map((which) => joinedIn(which, of));
    const placedRows: RowWithText[] = [];
    for (const [i, item] of items.entries()) {
      if (i % 256 === 0) yield;
      if (!('line' in item)) {
        placedRows.push({ row: { cells: item.cells }, isPayment: false, text: item.money || isPageFoot(item) ? null : texts([item]) });
        continue;
      }
      const own = [...item.beside, item.line].sort((a, b) => b.y - a.y);
      placedRows.push({ row: { cells: item.line.cells.map((cell, c) => (textColumns.includes(c) ? joinedIn([c], own) : cell)) }, isPayment: true, text: texts(own) });
    }
    for (const row of yield* withNear(placedRows, 1)) rows.push(row);
    return { ok: true, rows };
  }
  for (const [i, item] of items.entries()) {
    if (i % 256 === 0) yield;
    if (!('line' in item)) {
      if (!wrapped.has(item)) rows.push({ cells: item.cells });
      continue;
    }
    // ⛔ With no side, no text is taken from above or below: it may be the next payment's, or the one before.
    const wrappedOwn = side === 'above' ? item.above : side === 'below' ? item.below : [];
    const own = [...item.beside, item.line, ...wrappedOwn].sort((a, b) => b.y - a.y);
    const block = side === 'above' ? [...item.overPage, ...own] : [...own, ...item.overPage];
    const texts = (i: number, of: readonly PlacedLine[]): string => of.map((l) => l.cells[i]!).filter((t) => t !== '').join('\n');
    // ⭐ A reference that stands whole on the payment's own line is the payment's. ⛔ What stands above or below it in that column is not joined to
    // it: it goes with the text, where the reference column comes first.
    const whole = columns.reference.filter((i) => inReferences([item.line.cells[i]!], allOf([item.line]))?.kind === 'found');
    const aside = block.filter((l) => l !== item.line);
    const cells = item.line.cells.map((cell, i) => (textColumns.includes(i) && !whole.includes(i) ? texts(i, block) : cell));
    const stray = whole.map((i) => texts(i, aside)).filter((t) => t !== '').join('\n');
    const [text] = columns.narration;
    if (stray !== '' && text !== undefined) cells[text] = [cells[text], stray].filter((t) => t !== '').join('\n');
    const near = side === null ? [...item.above, ...item.below].map(textIn).join('\n') : '';
    rows.push(near === '' ? { cells } : { cells, near });
  }
  return { ok: true, rows };
}

const headingText = (heading: Heading): string => heading.cells.map((c) => cellText(c.text).toLowerCase()).join('|');
