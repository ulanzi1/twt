// A PDF whose headings cannot be read — Story 7.19 (`2026-12-27-684`, the one exception to "by heading"). Pure.
//
// SBI draws its headings as shapes; only "Balance" is text. Then the ARITHMETIC names the columns: money in is the column by which the balance goes
// up. Only one way of naming the two columns may fit. (Both do when every amount is the same and in one direction, one of them printed with a minus:
// then nothing says which way the money went.)
//
// ⛔ Never for a file whose headings can be read, and never a guess: each rule below that fails sends the file to a person. What comes out are rows
// under headings, and `prove.ts` asks them for the same two proofs as any other file.

import { parseBalance, parseDate, parseMoney, type TableRow } from './cells.js';
import { holdsPaymentNumber, saysChannel } from './payment-number.js';
import { furnitureKey, linesOf, textOf, withNear, type PdfPage, type PdfRows, type PlacedWord, type RowWithText, type TextLine } from './pdf-rows.js';
import type { Work } from './turns.js';

/** The gaps between two payments' texts must be this much wider than the widest gap inside one. */
const CLEARLY_WIDER = 1.2;

interface Payment {
  readonly line: TextLine;
  readonly dates: readonly PlacedWord[];
  readonly amount: PlacedWord;
  readonly balance: PlacedWord;
  /** Its words between the dates and the amounts. */
  readonly text: readonly PlacedWord[];
}

const isAmount = (word: PlacedWord): boolean => /\.\d{2}/.test(word.text) && parseMoney(word.text).kind === 'amount';
/** What banks print for "no amount". */
const isNothing = (word: PlacedWord): boolean => /^(?:[-–—]|0*\.00)$/.test(word.text);
const isDate = (word: PlacedWord): boolean => parseDate(word.text) !== null;
const overlap = (a: { x0: number; x1: number }, b: { x0: number; x1: number }): boolean => a.x0 < b.x1 && a.x1 > b.x0;
/** The strip that holds all of these words. ⛔ `Math.min(...words)`: thousands of arguments. */
const span = (words: readonly PlacedWord[]): { x0: number; x1: number } =>
  words.reduce((s, w) => ({ x0: Math.min(s.x0, w.x0), x1: Math.max(s.x1, w.x1) }), { x0: Number.POSITIVE_INFINITY, x1: Number.NEGATIVE_INFINITY });

/** `01/12/2026 01/12/2026 … - 500.00 - 1,500.00`: one or two dates first, one amount and the balance last, a dash for nothing. */
function paymentOf(line: TextLine): Payment | null {
  const { words } = line;
  const dates = words.slice(0, words.length > 1 && isDate(words[1]!) ? 2 : 1);
  if (words.length < 3 || !dates.every(isDate)) return null;
  let from = words.length;
  while (from > dates.length && (isAmount(words[from - 1]!) || isNothing(words[from - 1]!))) from -= 1;
  const amounts = words.slice(from).filter(isAmount);
  const last = words[words.length - 1]!;
  if (amounts.length !== 2 || amounts[1] !== last) return null;
  return { line, dates, amount: amounts[0]!, balance: last, text: words.slice(dates.length, from) };
}

/** Rule (c): the two columns of amounts. `null`: not two columns; `balance`: neither way of naming them follows; `ambiguous`: both do. */
function* amountColumns(payments: readonly Payment[]): Work<{ readonly debit: { x0: number; x1: number }; readonly credit: { x0: number; x1: number } } | 'balance' | 'ambiguous' | null> {
  const columns: { x0: number; x1: number }[] = [];
  for (const { amount } of [...payments].sort((a, b) => a.amount.x0 - b.amount.x0)) {
    const at = columns[columns.length - 1];
    if (at && overlap(at, amount)) at.x1 = Math.max(at.x1, amount.x1);
    else columns.push({ x0: amount.x0, x1: amount.x1 });
  }
  const [left, right] = columns;
  if (columns.length !== 2 || !left || !right) return null;
  const follows = function* (credit: { x0: number; x1: number }): Work<boolean> {
    const steps: { readonly balance: number; readonly change: number }[] = [];
    for (const [i, p] of payments.entries()) {
      if (i % 256 === 0) yield;
      steps.push({ balance: parseBalance(p.balance.text)!, change: (overlap(p.amount, credit) ? 1 : -1) * parseBalance(p.amount.text)! });
    }
    const holds = (ordered: typeof steps): boolean => ordered.every((s, i) => i === 0 || ordered[i - 1]!.balance + s.change === s.balance);
    return holds(steps) || holds([...steps].reverse());
  };
  const [usual, other] = [yield* follows(right), yield* follows(left)];
  if (usual && other) return 'ambiguous';
  return usual ? { debit: left, credit: right } : other ? { debit: right, credit: left } : 'balance';
}

/** Rule (d) on one page: the texts cut wherever the gap is wider than `limit`; `null` when a block has two dates, or none, or a date has no block. */
function blocksOf(texts: readonly TextLine[], payments: readonly Payment[], limit: number): { readonly own: ReadonlyMap<Payment, readonly TextLine[]>; readonly rest: readonly TextLine[] } | null {
  const blocks: TextLine[][] = [];
  texts.forEach((line, i) => {
    if (i > 0 && texts[i - 1]!.y - line.y <= limit) blocks[blocks.length - 1]!.push(line);
    else blocks.push([line]);
  });
  const own = new Map<Payment, readonly TextLine[]>();
  const rest: TextLine[] = [];
  const [top, bottom] = [payments[0]?.line.y ?? Number.NEGATIVE_INFINITY, payments[payments.length - 1]?.line.y ?? Number.POSITIVE_INFINITY];
  for (const block of blocks) {
    const slack = 0.5 * block[0]!.h;
    // The payments stand from the top of the page down: the first two inside this block are enough to know.
    let from = 0;
    for (let to = payments.length; from < to; ) {
      const middle = (from + to) >> 1;
      if (payments[middle]!.line.y > block[0]!.y + slack) from = middle + 1;
      else to = middle;
    }
    const dated = payments.slice(from, from + 2).filter(({ line }) => line.y >= block[block.length - 1]!.y - slack);
    if (dated.length > 1 || (dated[0] && own.has(dated[0]))) return null;
    if (dated[0]) own.set(dated[0], block);
    else if (block[0]!.y < top && block[0]!.y > bottom) return null; // a text between two payments that is neither's
    else rest.push(...block);
  }
  return own.size === payments.length ? { own, rest } : null;
}

/** `keepNear`: for the check of a list (Story 7.17): rule (d) is not asked, and each payment keeps the text around it. */
export function* rowsWithoutHeadings(file: readonly PdfPage[], { keepNear = false }: { readonly keepNear?: boolean } = {}): Work<PdfRows> {
  const no = (reason: 'no_headings' | 'ambiguous' | 'balance' | 'dates'): PdfRows => ({ ok: false, reason });
  const pages: TextLine[][] = [];
  const found: Payment[][] = [];
  for (const [p, page] of file.entries()) {
    yield;
    const lines = linesOf(page, p);
    pages.push(lines);
    found.push(lines.flatMap((line) => paymentOf(line) ?? []));
  }
  yield;
  const payments = found.flat();
  if (payments.length === 0) return no('no_headings');

  // (a) "Balance" stands above the balances of the first page that has payments.
  const first = found.findIndex((page) => page.length > 0);
  const balances = span(payments.map((p) => p.balance));
  const headingOf = (page: number): TextLine | undefined =>
    pages[page]!.find((l) => l.y > (found[page]![0]?.line.y ?? Number.POSITIVE_INFINITY) && l.words.length === 1 && /^balance$/i.test(l.words[0]!.text) && overlap(l.words[0]!, balances));
  const headings = pages.map((_, p) => headingOf(p));
  if (!headings[first]) return no('no_headings');

  // (b) Every line that starts with a date in the column of dates is such a payment.
  const dates = span(payments.map((p) => p.dates[0]!));
  const isOther = (line: TextLine): boolean => isDate(line.words[0]!) && overlap(line.words[0]!, dates);
  const known = new Set(payments.map((p) => p.line));
  // ⛔ From the first page of payments on, a page with none of its own too: a last payment alone there would be lost.
  for (const [p, lines] of pages.entries()) {
    yield;
    if (p >= first && lines.some((l) => !known.has(l) && isOther(l) && l.y < (headings[p]?.y ?? Number.POSITIVE_INFINITY))) return no('ambiguous');
  }
  // What stands above the payments: the rows below start at the headings, and the file's days may be printed there (Story 7.18). ⛔ Never put into the
  // rows: a line's id is made from its row's number.
  const head: TableRow[] = [];
  for (const [p, lines] of pages.slice(0, first + 1).entries()) {
    yield;
    for (const l of lines) if (p < first || l.y > headings[first].y) head.push({ cells: [textOf(l.words)] });
  }
  const twoDates = payments[0]!.dates.length === 2;
  if (payments.some((p) => (p.dates.length === 2) !== twoDates)) return no('ambiguous');

  const columns = yield* amountColumns(payments);
  if (columns === null) return no('no_headings');
  if (columns === 'balance' || columns === 'ambiguous') return no(columns);
  const isDeposit = (p: Payment): boolean => overlap(p.amount, columns.credit);

  // (e) Nothing says which of two dates is the payment's.
  if (twoDates && payments.some((p) => isDeposit(p) && parseDate(p.dates[0]!.text)!.iso !== parseDate(p.dates[1]!.text)!.iso)) return no('dates');

  // (d) The texts between the dates and the amounts, cut into one block for each date, all pages by the same measure.
  const left = span(payments.flatMap((p) => p.dates)).x1;
  const right = Math.min(columns.debit.x0, columns.credit.x0);
  const between = (w: PlacedWord): boolean => w.x0 >= left && w.x1 <= right;
  const paymentAt = new Map(payments.map((p) => [p.line, p]));
  const below = pages.map((lines, p) => {
    const heading = headings[p];
    return heading ? lines.filter((l) => l.y < heading.y) : p < first ? [] : [...lines];
  });
  // The rows, under the headings that the arithmetic gave. What belongs to no payment follows as it stands: `prove.ts` asks about its amounts.
  const rows: TableRow[] = [{ cells: ['Date', ...(twoDates ? ['Value Date'] : []), 'Description', 'Debit', 'Credit', 'Balance'] }];
  const place = (words: readonly PlacedWord[], narration: string): string[] => {
    const inside = (c: { x0: number; x1: number }): string => textOf(words.filter((w) => overlap(w, c) && w.x0 >= right));
    return [...(twoDates ? [''] : []), narration, inside(columns.debit), inside(columns.credit), inside(balances)];
  };
  const paymentRow = (payment: Payment, narration: string): TableRow => {
    const credit = isDeposit(payment);
    return { cells: [...payment.dates.map((d) => d.text), narration, credit ? '' : payment.amount.text, credit ? payment.amount.text : '', payment.balance.text] };
  };
  const otherRow = (line: TextLine): TableRow => ({ cells: ['', ...place(line.words, textOf(line.words.filter((w) => w.x0 < right)))] });
  if (keepNear) {
    // The same words at the same height on every page are a page's head or foot, not text next to a payment.
    const on = new Map<string, Set<number>>();
    for (const [p, lines] of below.entries()) {
      yield;
      for (const line of lines) on.set(furnitureKey(line), (on.get(furnitureKey(line)) ?? new Set()).add(p));
    }
    const pageCount = below.filter((lines) => lines.length > 0).length;
    // ⛔ Only a line with a whole number: the key passes over runs of three digits, as a wrapped number's tail is.
    const isPageFoot = (line: TextLine): boolean => pageCount >= 2 && on.get(furnitureKey(line))!.size === pageCount && holdsPaymentNumber(textOf(line.words));
    const placedRows: RowWithText[] = [];
    for (const lines of below) {
      for (const [i, line] of lines.entries()) {
        if (i % 256 === 0) yield;
        const payment = paymentAt.get(line);
        const own = textOf(payment?.text ?? line.words.filter((w) => w.x0 < right));
        const hasMoney = line.words.some((w) => w.x0 >= right && isAmount(w));
        placedRows.push(payment ? { row: paymentRow(payment, own), isPayment: true, text: [own] } : { row: otherRow(line), isPayment: false, text: hasMoney || isPageFoot(line) ? null : [own] });
      }
    }
    for (const row of yield* withNear(placedRows, 1)) rows.push(row);
    return { ok: true, rows, head };
  }
  const texts: TextLine[][] = [];
  for (const lines of below) {
    yield;
    texts.push(
      lines.flatMap((l): TextLine[] => {
        const words = paymentAt.get(l)?.text ?? (l.words.every(between) ? l.words : []);
        // ⭐ Its own height: SBI prints the text two points below the date, and the two are one line here.
        return words.length > 0 ? [{ ...l, words, y: words[0]!.y }] : [];
      }),
    );
  }
  const inTable = texts.map((lines, p) => {
    // Only the gaps around this page's payments count: a page number far below is no measure of anything.
    const [top, bottom] = [found[p]![0]?.line.y, found[p]![found[p]!.length - 1]?.line.y];
    if (top === undefined || bottom === undefined) return [];
    return lines.slice(1).flatMap((l, i) => (l.y >= bottom && lines[i]!.y <= top + 3 * l.h ? [lines[i]!.y - l.y] : []));
  });
  const gaps = [...new Set(inTable.flat())].sort((a, b) => a - b);
  let cut: { readonly own: ReadonlyMap<Payment, readonly TextLine[]>; readonly rest: readonly TextLine[] }[] | null = null;
  // The widest measure that still gives one date to each block: a narrower one would leave parts of a payment's text over.
  for (let i = gaps.length - 2; i >= 0 && cut === null; i -= 1) {
    yield;
    if (gaps[i + 1]! < CLEARLY_WIDER * gaps[i]!) continue;
    const pagesCut = texts.map((lines, p) => blocksOf(lines, found[p]!, gaps[i]! + 0.01));
    if (pagesCut.every((c) => c !== null)) cut = pagesCut;
  }
  if (cut === null) return no('ambiguous');

  for (const [p, lines] of below.entries()) {
    yield;
    const { own, rest } = cut[p]!;
    // A payment number, or a channel, in a text that is nobody's: reading on would lose it without a word.
    if (rest.some((l) => found[p]!.length > 0 && (holdsPaymentNumber(textOf(l.words)) || saysChannel(textOf(l.words))))) return no('ambiguous');
    const taken = new Set([...own.values()].flatMap((texts) => texts.map((l) => l.words[0]!)));
    for (const line of lines) {
      const payment = paymentAt.get(line);
      if (payment) {
        const narration = own.get(payment)!.map((l) => textOf(l.words)).join('\n');
        rows.push(paymentRow(payment, narration));
      } else if (!taken.has(line.words[0]!)) {
        rows.push(otherRow(line));
      }
    }
  }
  return { ok: true, rows, head };
}
