// From the placed words of a PDF to rows of cells — Story 7.19 (AC2, AC3; F1, F15 to F17). Pure.
//
// A PDF has no table: only words with a place. A word belongs to the column whose heading it stands under. The hard part is the text that
// WRAPS: a payment's text may run on in the lines above its date, or in the lines below, and its payment number with it.
//
// ⛔ Never "the nearest line", and ⛔ never "the side on which no number is missing": both can put one member's number on another member's
// amount (F16). The whole file has ONE side. A text that repeats the number of its line's own reference column shows it; else only the end of a page: a number above the page's first dated line can belong to
// nothing but that line, and one below its last to nothing but that last.

import { rowsWithoutHeadings } from './pdf-without-headings.js';
import { cellText, parseDate, parseMoney, type TableRow } from './cells.js';
import { columnsOfRow, type Columns } from './columns.js';
import { holdsPaymentNumber, numbersIn, saysChannel } from './payment-number.js';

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

const DATE_IN_TEXT = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{1,2}[\s-][A-Za-z]{3,9}[\s,-]+\d{2,4}|\d{4}-\d{2}-\d{2})\b/;
const AMOUNT_IN_TEXT = /\d\.\d{2}(?!\d)/;

/** Is there a statement to read at all? One page must show a date AND an amount with two decimals; a scan shows neither, nonsense text too (AC2). */
export function hasReadableText(pages: readonly PdfPage[]): boolean {
  return pages.some(({ words }) => {
    const text = words.map((w) => w.text).join(' ');
    return DATE_IN_TEXT.test(text) && AMOUNT_IN_TEXT.test(text);
  });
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

/** The heading that starts at this line, with how many lines it takes. */
function headingAt(lines: readonly TextLine[], at: number): { readonly heading: Heading; readonly size: number } | 'ambiguous' | null {
  for (let size = 1; size <= 3 && at + size <= lines.length; size += 1) {
    const taken = lines.slice(at, at + size);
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
function bordersOf(cells: readonly HeadingCell[], words: readonly PlacedWord[]): number[] {
  return cells.slice(1).map((right, i) => {
    const from = (cells[i]!.x0 + cells[i]!.x1) / 2;
    const to = (right.x0 + right.x1) / 2;
    const near = words.filter((w) => w.x1 > from && w.x0 < to);
    const edges = [...new Set([from, to, ...near.flatMap((w) => [w.x0, w.x1]).filter((x) => x > from && x < to)])].sort((a, b) => a - b);
    const strips = edges.slice(1).map((x1, e) => {
      const middle = (edges[e]! + x1) / 2;
      return { x0: edges[e]!, x1, crossed: near.filter((w) => w.x0 < middle && w.x1 > middle).length };
    });
    const fewest = Math.min(...strips.map((s) => s.crossed));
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
    return (best.x0 + best.x1) / 2;
  });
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
/** Closer than this to its date's line, a text stands ON that line (ICICI centres the date beside five lines of text). */
const SAME_LINE = 0.75;

export type PdfRows = { readonly ok: true; readonly rows: readonly TableRow[] } | { readonly ok: false; readonly reason: 'no_headings' | 'ambiguous' | 'balance' | 'dates' };

/** The same words at the same height; a page number may differ. */
const furnitureKey = (l: TextLine): string => `${Math.round(l.y)}|${textOf(l.words).replace(/\b\d{1,3}\b/g, '#')}`;

/**
 * Where the payments begin on a page that repeats no headings. HDFC prints them once, and the family's name, address and account above every
 * page: all down to the lowest line that also stood above the headings, at the same height. ⛔ Never past a line with a date and an amount.
 */
function endOfPageHead(lines: readonly TextLine[], aboveHeadings: readonly TextLine[]): number {
  const known = new Set(aboveHeadings.map(furnitureKey));
  const end = lines.reduce((last, l, i) => (known.has(furnitureKey(l)) ? i : last), -1) + 1;
  const isPayment = ({ words }: TextLine): boolean => words.some((w) => parseDate(w.text) !== null) && AMOUNT_IN_TEXT.test(textOf(words));
  return lines.slice(0, end).some(isPayment) ? 0 : end;
}

/** The words of a PDF as rows: the lines above the headings, the headings once, then one row for each payment and each other line. */
export function pdfRows(pages: readonly PdfPage[]): PdfRows {
  // (1) Each page's lines, and where its headings are. A page without headings goes on with the last ones.
  let current = null as Heading | null;
  const before: TextLine[] = [];
  const parts: { readonly heading: Heading; readonly lines: TextLine[] }[] = [];
  for (const [p, page] of pages.entries()) {
    const lines = linesOf(page, p);
    let at = 0;
    let start = 0;
    while (at < lines.length) {
      const found = headingAt(lines, at);
      if (found === 'ambiguous') return { ok: false, reason: 'ambiguous' };
      if (found === null) {
        at += 1;
        continue;
      }
      const same: boolean = current === null || headingText(current) === headingText(found.heading);
      if (!same) return { ok: false, reason: 'ambiguous' }; // a second table
      if (current === null) before.push(...lines.slice(0, at));
      current = found.heading; // ⭐ what stood above a repeated heading is the page's own head: dropped
      at += found.size;
      start = at;
    }
    if (current === null) {
      before.push(...lines);
      continue;
    }
    if (start === 0) start = endOfPageHead(lines, before);
    parts.push({ heading: current, lines: lines.slice(start) });
  }
  if (current === null) return rowsWithoutHeadings(pages.map(linesOf));

  // (2) Page heads and footers: the same words at the same height on EVERY page. ⛔ On two pages is not enough: rows stand at fixed heights,
  // and a family's statement names the same payer again and again. A line that names a channel or a number is never dropped.
  const seen = new Map<string, Set<number>>();
  for (const l of parts.flatMap((part) => part.lines)) {
    const key = furnitureKey(l);
    seen.set(key, (seen.get(key) ?? new Set()).add(l.page));
  }
  const isFurniture = (l: TextLine): boolean =>
    parts.length >= 3 && seen.get(furnitureKey(l))!.size === parts.length && !saysChannel(textOf(l.words)) && !holdsPaymentNumber(textOf(l.words));

  // (3) A cell for every word. The borders come from the lines that hold payments, all pages with the same headings together.
  const borders = new Map<string, number[]>();
  const placeKey = (h: Heading): string => h.cells.map((c) => Math.round(c.x0 / 4)).join(',');
  for (const key of new Set(parts.map((part) => placeKey(part.heading)))) {
    const own = parts.filter((part) => placeKey(part.heading) === key);
    const { cells } = own[0]!.heading;
    const { date } = own[0]!.heading.columns;
    const [from, to] = [cells[date - 1]?.x1 ?? Number.NEGATIVE_INFINITY, cells[date + 1]?.x0 ?? Number.POSITIVE_INFINITY];
    // ⛔ "A date somewhere on the line": Axis's little table of charges below has dates and amounts too.
    const isPayment = ({ words }: TextLine): boolean =>
      DATE_IN_TEXT.test(textOf(words.filter((w) => (w.x0 + w.x1) / 2 > from && (w.x0 + w.x1) / 2 < to))) && AMOUNT_IN_TEXT.test(textOf(words));
    const words = own.flatMap(({ lines }) => {
      const end = lines.length - [...lines].reverse().findIndex(isPayment);
      return lines.some(isPayment) ? lines.slice(0, end).flatMap((l) => l.words) : [];
    });
    borders.set(key, bordersOf(cells, words));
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
  const placed = parts.map(({ heading, lines }) =>
    lines.map((l) => place(l, borders.get(placeKey(heading))!)).filter((l) => l.dated || l.money || !isFurniture(l)),
  );

  // (4) Every payment with the text around it, page by page.
  const textIn = (l: PlacedLine): string => textColumns.map((i) => l.cells[i]!).filter((t) => t !== '').join(' ');
  const items: (Payment | PlacedLine)[] = [];
  const ends = { above: false, below: false };
  /** Whose text repeats the number of its own reference column (HDFC): the surest sign of the side. */
  const echoes = { above: false, below: false };
  let numberOffItsLine = false;
  for (const lines of placed) {
    const payments: Payment[] = lines.filter((l) => l.dated).map((line) => ({ line, above: [], beside: [], below: [], overPage: [] }));
    const owned = new Set<PlacedLine>(payments.map((p) => p.line));
    for (const line of lines) {
      if (line.dated || line.money) continue;
      const nearest = payments.reduce<Payment | null>((best, p) => (best === null || Math.abs(p.line.y - line.y) < Math.abs(best.line.y - line.y) ? p : best), null);
      if (nearest && Math.abs(nearest.line.y - line.y) <= SAME_LINE * Math.max(nearest.line.h, line.h)) {
        nearest.beside.push(line);
        owned.add(line);
      }
    }
    payments.forEach((payment, i) => {
      const at = lines.indexOf(payment.line);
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
      payment.above.push(...block(-1));
      payment.below.push(...block(1));
      const holds = (block: readonly PlacedLine[]): boolean => block.some((l) => holdsPaymentNumber(textIn(l)));
      const own = numbersIn(columns.reference.map((c) => payment.line.cells[c]!).join(' '));
      const repeats = (block: readonly PlacedLine[]): boolean => numbersIn(block.map(textIn).join(' ')).some((n) => own.includes(n));
      if (repeats(payment.above)) echoes.above = true;
      if (repeats(payment.below)) echoes.below = true;
      if (holds(payment.above) || holds(payment.below)) numberOffItsLine = true;
      if (i === 0 && holds(payment.above)) ends.above = true;
      if (i === payments.length - 1 && holds(payment.below)) ends.below = true;
    });
    items.push(...lines.flatMap((l): (Payment | PlacedLine)[] => (l.dated ? [payments.find((p) => p.line === l)!] : owned.has(l) ? [] : [l])));
  }
  const signs = echoes.above || echoes.below ? echoes : ends;
  if (numberOffItsLine && signs.above === signs.below) return { ok: false, reason: 'ambiguous' };
  const side = signs.above ? 'above' : signs.below ? 'below' : null;

  // The side decides across a page break too: with the text below, what stands above a page's first payment is the end of the last payment
  // of the page before; with the text above, what stands below a page's last is the start of the next page's first.
  const payments = items.filter((item) => 'line' in item);
  payments.forEach((payment, i) => {
    const next = payments[i + 1];
    if (side === null || next === undefined || next.line.page === payment.line.page) return;
    if (side === 'below') payment.overPage.push(...next.above);
    else next.overPage.push(...payment.below);
  });

  // (5) The rows.
  const rows: TableRow[] = before.map((l) => ({ cells: [textOf(l.words)] }));
  rows.push({ cells: current.cells.map((c) => c.text) });
  const wrapped = new Set(items.flatMap((item) => ('line' in item ? [...(side === 'above' ? item.above : item.below), ...item.overPage] : [])));
  // A number between two payments that belongs to neither (a wide gap): reading on would lose it without a word.
  const lost = items.some((item, i) => !('line' in item) && !wrapped.has(item) && holdsPaymentNumber(textIn(item)) && isBetweenPayments(items, i));
  if (lost) return { ok: false, reason: 'ambiguous' };
  for (const item of items) {
    if (!('line' in item)) {
      if (!wrapped.has(item)) rows.push({ cells: item.cells });
      continue;
    }
    const own = [...item.beside, item.line, ...(side === 'above' ? item.above : item.below)].sort((a, b) => b.y - a.y);
    const block = side === 'above' ? [...item.overPage, ...own] : [...own, ...item.overPage];
    const cells = item.line.cells.map((cell, i) =>
      textColumns.includes(i) ? block.map((l) => l.cells[i]!).filter((t) => t !== '').join('\n') : cell,
    );
    const near = side === null ? [...item.above, ...item.below].map(textIn).join(' ') : '';
    rows.push(near === '' ? { cells } : { cells, near });
  }
  return { ok: true, rows };
}

/** On its page, with a payment above it and one below it. */
function isBetweenPayments(items: readonly (Payment | PlacedLine)[], at: number): boolean {
  const { page } = items[at] as PlacedLine;
  const onPage = (item: Payment | PlacedLine): boolean => 'line' in item && item.line.page === page;
  return items.slice(0, at).some(onPage) && items.slice(at + 1).some(onPage);
}

const headingText = (heading: Heading): string => heading.cells.map((c) => cellText(c.text).toLowerCase()).join('|');
