// Which payment number does a line carry? — Story 7.19 (AC6; F2, F6), Story 7.24 (AC6, AC7). Pure.
//
// ⛔ A wrong number is worse than none: it can confirm the wrong member. So when two different numbers are left, the line gets none.
//
// ⛔ A 16-character word is the payment's number only where the payment says NEFT. Banks print ids of their own in the same form beside UPI payments, on
// money out and under headings we do not know (`2026-12-29-713` DL3): counted there, files that read well would stop reading.

import { contribution } from '@twt/domain';
import type { Work } from './turns.js';

const { NEFT_NUMBER } = contribution;
/** The one rule for what a payment number is and how it is saved: the domain's, given on from here for the callers of this package. */
export const { savedPaymentNumber } = contribution;

/**
 * `unsure`: the only number is a 16-character word, and nothing says NEFT: a payment's number, or the bank's own id. It is never saved. `two`: different
 * numbers, none of them singled out.
 */
export type PaymentNumber = { readonly kind: 'found'; readonly number: string } | { readonly kind: 'unsure' | 'two' | 'none' };

/** ⛔ Not when an `@` follows: `919876543210@ybl` is an address. */
const TOKEN = /(?<![A-Za-z0-9])[A-Za-z0-9]{12,22}(?![A-Za-z0-9@])/g;

/**
 * The 22-character RTGS number: the bank's four letters, two more characters, sixteen digits (a day and a count). ⛔ "Any 22 letters and digits": SBI glues a
 * shop's name to the twelve digits of a card purchase, and a narrow column cuts it at 22.
 */
const RTGS_NUMBER = /^[A-Za-z]{4}[A-Za-z0-9]{2}\d{16}$/;

/** The number as it is saved, whatever the line says; `null` for every other token, a 16-character word too. */
function usable(token: string): string | null {
  if (/^\d{12}$/.test(token)) return /[1-9]/.test(token) ? token : null;
  if (/^0000\d{12}$/.test(token)) return /[1-9]/.test(token) ? token.slice(4) : null;
  return RTGS_NUMBER.test(token) ? token.toUpperCase() : null;
}

/** `91` and an Indian mobile number: twelve digits that are no payment number, unless their place says so. */
export const isMobile = (token: string): boolean => /^91[6-9]\d{9}$/.test(token);

/** A channel word starts a word (`UPIAR/…` too) and is no part of an address (`name@upi`). */
const CHANNEL = String.raw`(?<![A-Za-z@])(?:UPI|IMPS|NEFT|RTGS)[A-Za-z]{0,6}`;
const CHANNEL_WORD = new RegExp(CHANNEL, 'i');
const SMALL_WORDS = 'CR|DR|C|D|IN|OUT|INW|INWARD|OUTWARD|CREDIT|DEBIT|P2A|P2M|P2P|REF|NO|RRN|UTR|TXN|ID';
/** The first thing after a channel word, past `CR`, `P2A` and the like. */
const AFTER_CHANNEL = new RegExp(String.raw`${CHANNEL}[^A-Za-z0-9]+(?:(?:${SMALL_WORDS})[^A-Za-z0-9]+)*([A-Za-z0-9]{12,22})(?![A-Za-z0-9@])`, 'gi');

/** Does the text say NEFT? Only there is a 16-character word a payment number. */
export const saysNeft = (text: string): boolean => /(?<![A-Za-z@])NEFT/i.test(text);

/** Does the text say that the money came by UPI, IMPS, NEFT or RTGS? Such a deposit must show a number (DL2). */
export function saysChannel(text: string): boolean {
  return CHANNEL_WORD.test(text);
}

/**
 * What these candidates, of ONE rank, say together: the one number they all are, or `two`. ⛔ Never "the first of them": which one stands first is
 * the bank's layout, not a reason. A 16-character word is a candidate like any other; whether it is the payment's number, `neft` says. `null`: there is none.
 */
function oneOf(tokens: readonly string[], neft: boolean): PaymentNumber | null {
  const numbers = new Set(tokens.flatMap((t) => usable(t) ?? (NEFT_NUMBER.test(t) ? t : [])));
  if (numbers.size > 1) return { kind: 'two' };
  for (const number of numbers) return neft || !NEFT_NUMBER.test(number) ? { kind: 'found', number } : { kind: 'unsure' };
  return null;
}

/** The number in the reference columns, all of them of one rank. `line`: all that the payment's line says. */
export function inReferences(cells: readonly string[], line: string): PaymentNumber | null {
  return oneOf(cells.flatMap((cell) => withoutLineBreaks(cell).match(TOKEN) ?? []), saysNeft(line));
}

/** The tokens right after a channel word, line breaks and all taken out. */
const besideChannel = (narration: string): string[] => [...withoutLineBreaks(narration).matchAll(AFTER_CHANNEL)].map(([, token]) => token!);

/**
 * The numbers of the narration that can stand by their place alone: whole on one line, and no mobile. ⭐ A number pieced together from two lines
 * may be two numbers, one below the other (SBI's card fee); only right after the channel word can nothing else stand there.
 */
function wholeNumbers(narration: string): string[] {
  const whole = new Set(narration.split(/\r?\n/).flatMap((line) => line.match(TOKEN) ?? []));
  return (withoutLineBreaks(narration).match(TOKEN) ?? []).filter((t) => !isMobile(t) && whole.has(t));
}

/** `narration` with its line breaks. */
function inNarration(narration: string, neft: boolean): PaymentNumber {
  const after = besideChannel(narration);
  // A 16-character number has letters, so two pieces of a broken line that make one are one.
  const pieced = (withoutLineBreaks(narration).match(TOKEN) ?? []).filter((t) => usable(t) === null);
  const all = [...wholeNumbers(narration), ...pieced];
  // ⛔ A mobile right after the channel word, with another number on the line: a payer's own number stands there in some layouts. Not either.
  if (after.length > 0 && after.every((t) => isMobile(t)) && all.some((t) => usable(t) !== null || (neft && NEFT_NUMBER.test(t)))) return { kind: 'two' };
  return oneOf(after, neft) ?? oneOf(all, neft) ?? { kind: 'none' };
}

/**
 * A text without its line breaks. A bank breaks a line between two words, or in the middle of a long number: when both sides of the break
 * hold a digit and touch it, they are one word. ⛔ Otherwise the tail of a long id could pass for a payment number of its own.
 */
export function withoutLineBreaks(text: string): string {
  if (!text.includes('\n')) return text;
  const [first = '', ...rest] = text.split(/\r?\n/);
  const parts = [first];
  let digitAtEnd = /\d/.test(wordAtEnd(first));
  for (const after of rest) {
    const right = /^[A-Za-z0-9]*/.exec(after)![0];
    parts.push(digitAtEnd && /\d/.test(right) ? after : ` ${after}`);
    digitAtEnd = /\d/.test(wordAtEnd(after));
  }
  return parts.join('');
}

/** Read from the end. ⛔ `/[A-Za-z0-9]*$/`: that starts again at every letter, and takes the square of the text's length. */
function wordAtEnd(text: string): string {
  let from = text.length;
  while (from > 0 && /[A-Za-z0-9]/.test(text[from - 1]!)) from -= 1;
  return text.slice(from);
}

/**
 * A text that says the money came by UPI or IMPS: its number has twelve digits. ⛔ The FIRST of UPI, IMPS and NEFT says which: a payer's remark may
 * say "neft" on a UPI line, and a NEFT payer may be called Upinder. Asked of the narration and of the whole line: either may hold the channel.
 */
const isUpiOrImps = (text: string): boolean => /^(?:UPI|IMPS)$/i.test(/(?<![A-Za-z@])(UPI|IMPS|NEFT)/i.exec(text)?.[1] ?? '');

/**
 * The reference columns first; then the narration (as it stands, line breaks and all), beside its channel word; then the only number in it. Two
 * different numbers of one rank end the search: ⛔ a lower rank does not decide between them. ⛔ And a reference column does not overrule a
 * DIFFERENT number right after the channel word (`2026-12-27-686`): a bank's own "Txn ID" would be taken for every payment.
 *
 * `line`: ALL that the payment's line says, because a bank may print the channel in a column of its own. It is asked for one thing only: NEFT or not.
 */
export function findPaymentNumber(references: readonly string[], narration: string, line: string = [...references, narration].join(' ')): PaymentNumber {
  const neft = saysNeft(line);
  const inColumn = inReferences(references, line);
  const found = inColumn ?? inNarration(narration, neft);
  if (inColumn !== null) {
    // A mobile there is not a second payment number: the reference column says which number is the payment's.
    const beside = oneOf(besideChannel(narration).filter((t) => !isMobile(t)), neft);
    if (beside !== null && !isSame(inColumn, beside)) return { kind: 'two' };
    // ⛔ A NEFT line whose text holds ANOTHER 16-character number: the column's may be the bank's own id, and the other the member's. Only the number
    // right after the channel word settles it; with none there, nobody chooses.
    // Each line by itself too: joined to the next, a number that ends its line runs into the digits that follow.
    const words = [...narration.split(/\r?\n/), withoutLineBreaks(narration)].flatMap((text) => text.match(TOKEN) ?? []);
    if (beside === null && neft && inColumn.kind === 'found' && words.some((t) => NEFT_NUMBER.test(t) && t !== inColumn.number)) return { kind: 'two' };
  }
  // ⛔ On a UPI or IMPS line a 16-character word beside a usable number is no NEFT number that may hide it: the member would look unpaid.
  // Broken over two lines it counts too: here a number too many only sends the file to a person.
  const isSixteen = found.kind === 'unsure' || (found.kind === 'found' && NEFT_NUMBER.test(found.number));
  if (isSixteen && [`${references.join(' ')} ${narration}`, line].some(isUpiOrImps)) {
    const hidden = [...wholeNumbers(narration), ...(withoutLineBreaks(narration).match(TOKEN) ?? []).filter((t) => !isMobile(t))];
    if (hidden.some((t) => usable(t) !== null)) return { kind: 'two' };
  }
  return found;
}

/** Do the two say one thing? */
function isSame(a: PaymentNumber, b: PaymentNumber): boolean {
  return a.kind === 'found' && b.kind === 'found' ? a.number === b.number : a.kind === b.kind;
}

/**
 * Is there a number in this text that could confirm a member? How a PDF shows on which side its wrapped text stands (AC3). `line`: see {@link numbersIn}.
 */
export function holdsPaymentNumber(text: string, line: string = text): boolean {
  return numbersIn(text, line).length > 0;
}

/**
 * Every number of {@link holdsPaymentNumber}, as it is saved. A 16-character word counts only when `line` says NEFT: the text itself, or all that is said
 * on the line of the payment it stands beside.
 */
export function numbersIn(text: string, line: string = text): string[] {
  const neft = saysNeft(line);
  return (text.match(TOKEN) ?? []).filter((t) => !isMobile(t)).flatMap((t) => usable(t) ?? (neft && NEFT_NUMBER.test(t) ? t : []));
}

// ── A person's list, and the file it is checked against (Story 7.17, AC3) ─────

/**
 * Every payment number that this text prints, as it is saved: whole on a line, or broken over two. Wider than {@link numbersIn}, because here a person
 * has said which number it is and the file only confirms it. A mobile counts only right after a channel word.
 */
export function numbersPrinted(text: string): ReadonlySet<string> {
  const joined = withoutLineBreaks(text);
  const words = [text, joined].flatMap((t) => t.match(TOKEN) ?? []).filter((t) => !isMobile(t));
  return new Set([...words, ...besideChannel(text)].flatMap((t) => savedPaymentNumber(t) ?? []));
}

/**
 * The numbers right after a channel word (`UPI/CR/…`), as they are saved: where the line itself says which number is the payment's. ⛔ No mobile:
 * in some layouts a payer's own number stands there.
 */
export function numbersAfterChannel(text: string): ReadonlySet<string> {
  return new Set(besideChannel(text).filter((t) => !isMobile(t)).flatMap((t) => savedPaymentNumber(t) ?? []));
}

/** Bounded scans for neighbouring text, which can include the file's entire footer (7.27-CR-W2). */
const TEXT_PART = 32 * 1024;
const ALNUM = /^[A-Za-z0-9]$/;
const SMALL_WORD = new RegExp(`^(?:${SMALL_WORDS})$`, 'i');

/** Whether the original line's first/last word has a digit, without scanning an arbitrarily long word in one turn. */
function* digitAtEdge(text: string, end: boolean): Work<boolean> {
  for (let at = end ? text.length - 1 : 0, seen = 0; at >= 0 && at < text.length; at += end ? -1 : 1, seen += 1) {
    if (seen > 0 && seen % TEXT_PART === 0) yield;
    const c = text[at]!;
    if (!ALNUM.test(c)) return false;
    if (c >= '0' && c <= '9') return true;
  }
  return false;
}

/** Exactly `withoutLineBreaks`, retaining the digit rule of each ORIGINAL line. */
function* joinLinesInTurns(lines: readonly string[]): Work<string> {
  const first = lines[0] ?? '';
  const parts = [first];
  let endsInDigit = yield* digitAtEdge(first, true);
  for (let i = 1; i < lines.length; i += 1) {
    if (i % 256 === 0) yield;
    const after = lines[i]!;
    parts.push(endsInDigit && (yield* digitAtEdge(after, false)) ? after : ` ${after}`);
    endsInDigit = yield* digitAtEdge(after, true);
  }
  yield;
  return parts.join('');
}

/** TOKEN has at most 22 characters: one character before and 23 after preserve both boundary assertions. */
function* printedTokensInTurns(text: string, found: Set<string>): Work<void> {
  for (let from = 0; from < text.length; from += TEXT_PART) {
    yield;
    const end = Math.min(text.length, from + TEXT_PART);
    const offset = Math.max(0, from - 1);
    const part = text.slice(offset, end + 23);
    for (const match of part.matchAll(TOKEN)) {
      const start = offset + match.index;
      if (start < from || start >= end || isMobile(match[0])) continue;
      const number = savedPaymentNumber(match[0]);
      if (number !== null) found.add(number);
    }
  }
}

/**
 * AFTER_CHANNEL allows unlimited separators and small words. A fixed overlap would lose a mobile after a long `UPI / CR / ...` prefix, so consume
 * those parts in turns too. The captured word and the small words have disjoint lengths; no regex backtracking changes which one can be taken.
 */
function* channelNumbersInTurns(text: string, found: Set<string>): Work<void> {
  let from = 0;
  while (from < text.length) {
    yield;
    const end = Math.min(text.length, from + TEXT_PART);
    const offset = Math.max(0, from - 1);
    const candidates = new RegExp(`${CHANNEL}(?=[^A-Za-z0-9])`, 'gi');
    const part = text.slice(offset, end + 23);
    let consumed = false;
    for (const match of part.matchAll(candidates)) {
      const start = offset + match.index;
      if (start < from || start >= end) continue;
      let at = start + match[0].length;
      for (;;) {
        while (at < text.length && !ALNUM.test(text[at]!)) {
          at += 1;
          if (at % TEXT_PART === 0) yield;
        }
        const wordFrom = at;
        while (at < text.length && ALNUM.test(text[at]!) && at - wordFrom <= 22) at += 1;
        const word = text.slice(wordFrom, at);
        if (word.length >= 12 && word.length <= 22 && text[at] !== '@') {
          const number = savedPaymentNumber(word);
          if (number !== null) found.add(number);
          from = at; // the global regex resumes AFTER its captured word, even when that word is not usable
          consumed = true;
          break;
        }
        if (!SMALL_WORD.test(word) || at === text.length) break;
        if (at % TEXT_PART < word.length + 1) yield;
      }
      if (consumed) break;
    }
    if (!consumed) from = end;
  }
}

/**
 * {@link numbersPrinted} for the text NEXT TO a payment, which holds the lines of several payments one under the other: each two that follow one
 * another are read together too. ⛔ Not only as one run: a number's tail, the next number and the following tail make one long word, and every one is
 * lost. Only the two halves at the break can add anything, so only they are looked at. It pauses INSIDE its scans: this text may be a file's whole foot.
 */
export function* numbersAroundInTurns(text: string): Work<ReadonlySet<string>> {
  const lines = text.split(/\r?\n/);
  yield;
  const joined = yield* joinLinesInTurns(lines);
  const found = new Set<string>();
  yield* printedTokensInTurns(text, found);
  yield* printedTokensInTurns(joined, found);
  yield* channelNumbersInTurns(joined, found);
  for (let i = 1; i < lines.length; i += 1) {
    if (i % 256 === 0) yield;
    // More than 22 letters/digits can never be a saved number, so a long word need not be scanned in full here.
    const tail = wordAtEnd(lines[i - 1]!.slice(-23));
    const head = /^[A-Za-z0-9]*/.exec(lines[i]!.slice(0, 23))![0];
    if (!/\d/.test(tail) || !/\d/.test(head) || lines[i]![head.length] === '@') continue;
    const word = `${tail}${head}`;
    const number = isMobile(word) ? null : savedPaymentNumber(word);
    if (number !== null) found.add(number);
  }
  return found;
}
