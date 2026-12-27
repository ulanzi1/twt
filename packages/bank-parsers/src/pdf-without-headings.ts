// A PDF whose headings cannot be read — Story 7.19 (`2026-12-27-684`, the one exception to "by heading"). Pure.
//
// SBI draws its headings as shapes; only "Balance" is text. Then the ARITHMETIC names the columns: money in is the column by which the balance goes
// up. With amounts in both columns only one way can fit: the other way, read from the other end, would need every amount to be the same and
// in one direction.
//
// ⛔ Never for a file whose headings can be read, and never a guess: each rule below that fails sends the file to a person. What comes out are rows
// under headings, and `prove.ts` asks them for the same two proofs as any other file.

import { parseBalance, parseDate, parseMoney, type TableRow } from './cells.js';
import { holdsPaymentNumber, saysChannel } from './payment-number.js';
import { textOf, type PdfRows, type PlacedWord, type TextLine } from './pdf-rows.js';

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
/** The strip that holds all of these words. */
const span = (words: readonly PlacedWord[]): { x0: number; x1: number } => ({ x0: Math.min(...words.map((w) => w.x0)), x1: Math.max(...words.map((w) => w.x1)) });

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

/** Rule (c): the two columns of amounts, money out first. `null`: not two columns; `balance`: neither way follows. */
function amountColumns(payments: readonly Payment[]): { readonly debit: { x0: number; x1: number }; readonly credit: { x0: number; x1: number } } | 'balance' | null {
  const columns: { x0: number; x1: number }[] = [];
  for (const { amount } of [...payments].sort((a, b) => a.amount.x0 - b.amount.x0)) {
    const at = columns[columns.length - 1];
    if (at && overlap(at, amount)) at.x1 = Math.max(at.x1, amount.x1);
    else columns.push({ x0: amount.x0, x1: amount.x1 });
  }
  const [left, right] = columns;
  if (columns.length !== 2 || !left || !right) return null;
  const follows = (credit: { x0: number; x1: number }): boolean => {
    const steps = payments.map((p) => ({ balance: parseBalance(p.balance.text)!, change: (overlap(p.amount, credit) ? 1 : -1) * parseBalance(p.amount.text)! }));
    const holds = (ordered: typeof steps): boolean => ordered.every((s, i) => i === 0 || ordered[i - 1]!.balance + s.change === s.balance);
    return holds(steps) || holds([...steps].reverse());
  };
  if (follows(right)) return { debit: left, credit: right };
  return follows(left) ? { debit: right, credit: left } : 'balance';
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
  const [top, bottom] = [Math.max(...payments.map((p) => p.line.y)), Math.min(...payments.map((p) => p.line.y))];
  for (const block of blocks) {
    const slack = 0.5 * block[0]!.h;
    const dated = payments.filter(({ line }) => line.y <= block[0]!.y + slack && line.y >= block[block.length - 1]!.y - slack);
    if (dated.length > 1 || (dated[0] && own.has(dated[0]))) return null;
    if (dated[0]) own.set(dated[0], block);
    else if (block[0]!.y < top && block[0]!.y > bottom) return null; // a text between two payments that is neither's
    else rest.push(...block);
  }
  return own.size === payments.length ? { own, rest } : null;
}

export function rowsWithoutHeadings(pages: readonly (readonly TextLine[])[]): PdfRows {
  const no = (reason: 'no_headings' | 'ambiguous' | 'balance' | 'dates'): PdfRows => ({ ok: false, reason });
  const found = pages.map((lines) => lines.flatMap((line) => paymentOf(line) ?? []));
  const payments = found.flat();
  if (payments.length === 0) return no('no_headings');

  // (a) "Balance" stands above the balances of the first page that has payments.
  const first = found.findIndex((page) => page.length > 0);
  const balances = span(payments.map((p) => p.balance));
  const headingOf = (page: number): TextLine | undefined =>
    pages[page]!.find((l) => l.y > (found[page]![0]?.line.y ?? Number.POSITIVE_INFINITY) && l.words.length === 1 && /^balance$/i.test(l.words[0]!.text) && overlap(l.words[0]!, balances));
  if (!headingOf(first)) return no('no_headings');

  // (b) Every line that starts with a date in the column of dates is such a payment.
  const dates = span(payments.map((p) => p.dates[0]!));
  const isOther = (line: TextLine): boolean => isDate(line.words[0]!) && overlap(line.words[0]!, dates);
  const known = new Set(payments.map((p) => p.line));
  if (pages.some((lines, p) => found[p]!.length > 0 && lines.some((l) => !known.has(l) && isOther(l) && l.y < (headingOf(p)?.y ?? Number.POSITIVE_INFINITY)))) return no('ambiguous');
  const twoDates = payments[0]!.dates.length === 2;
  if (payments.some((p) => (p.dates.length === 2) !== twoDates)) return no('ambiguous');

  const columns = amountColumns(payments);
  if (columns === null) return no('no_headings');
  if (columns === 'balance') return no('balance');
  const isDeposit = (p: Payment): boolean => overlap(p.amount, columns.credit);

  // (e) Nothing says which of two dates is the payment's.
  if (twoDates && payments.some((p) => isDeposit(p) && parseDate(p.dates[0]!.text)!.iso !== parseDate(p.dates[1]!.text)!.iso)) return no('dates');

  // (d) The texts between the dates and the amounts, cut into one block for each date, all pages by the same measure.
  const left = Math.max(...payments.flatMap((p) => p.dates.map((d) => d.x1)));
  const right = Math.min(columns.debit.x0, columns.credit.x0);
  const between = (w: PlacedWord): boolean => w.x0 >= left && w.x1 <= right;
  const paymentAt = new Map(payments.map((p) => [p.line, p]));
  const below = pages.map((lines, p) => {
    const heading = headingOf(p);
    return heading ? lines.filter((l) => l.y < heading.y) : p < first ? [] : [...lines];
  });
  const texts = below.map((lines) =>
    lines.flatMap((l): TextLine[] => {
      const words = paymentAt.get(l)?.text ?? (l.words.every(between) ? l.words : []);
      // ⭐ Its own height: SBI prints the text two points below the date, and the two are one line here.
      return words.length > 0 ? [{ ...l, words, y: words[0]!.y }] : [];
    }),
  );
  const inTable = texts.map((lines, p) => {
    // Only the gaps around this page's payments count: a page number far below is no measure of anything.
    const ys = found[p]!.map((x) => x.line.y);
    return lines.slice(1).flatMap((l, i) => (l.y >= Math.min(...ys) && lines[i]!.y <= Math.max(...ys) + 3 * l.h ? [lines[i]!.y - l.y] : []));
  });
  const gaps = [...new Set(inTable.flat())].sort((a, b) => a - b);
  let cut: { readonly own: ReadonlyMap<Payment, readonly TextLine[]>; readonly rest: readonly TextLine[] }[] | null = null;
  // The widest measure that still gives one date to each block: a narrower one would leave parts of a payment's text over.
  for (let i = gaps.length - 2; i >= 0 && cut === null; i -= 1) {
    if (gaps[i + 1]! < CLEARLY_WIDER * gaps[i]!) continue;
    const pagesCut = texts.map((lines, p) => blocksOf(lines, found[p]!, gaps[i]! + 0.01));
    if (pagesCut.every((c) => c !== null)) cut = pagesCut;
  }
  if (cut === null) return no('ambiguous');

  // The rows, under the headings that the arithmetic gave. What belongs to no payment follows as it stands: `prove.ts` asks about its amounts.
  const rows: TableRow[] = [{ cells: ['Date', ...(twoDates ? ['Value Date'] : []), 'Description', 'Debit', 'Credit', 'Balance'] }];
  const place = (words: readonly PlacedWord[], narration: string): string[] => {
    const inside = (c: { x0: number; x1: number }): string => textOf(words.filter((w) => overlap(w, c) && w.x0 >= right));
    return [...(twoDates ? [''] : []), narration, inside(columns.debit), inside(columns.credit), inside(balances)];
  };
  for (const [p, lines] of below.entries()) {
    const { own, rest } = cut[p]!;
    // A payment number, or a channel, in a text that is nobody's: reading on would lose it without a word.
    if (rest.some((l) => found[p]!.length > 0 && (holdsPaymentNumber(textOf(l.words)) || saysChannel(textOf(l.words))))) return no('ambiguous');
    const taken = new Set([...own.values()].flatMap((texts) => texts.map((l) => l.words[0]!)));
    for (const line of lines) {
      const payment = paymentAt.get(line);
      if (payment) {
        const narration = own.get(payment)!.map((l) => textOf(l.words)).join('\n');
        const credit = isDeposit(payment);
        rows.push({ cells: [...payment.dates.map((d) => d.text), narration, credit ? '' : payment.amount.text, credit ? payment.amount.text : '', payment.balance.text] });
      } else if (!taken.has(line.words[0]!)) {
        rows.push({ cells: ['', ...place(line.words, textOf(line.words.filter((w) => w.x0 < right)))] });
      }
    }
  }
  return { ok: true, rows };
}
