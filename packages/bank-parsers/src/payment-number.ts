// Which payment number does a line carry? — Story 7.19 (AC6; F2, F6). Pure.
//
// ⛔ A wrong number is worse than none: it can confirm the wrong member. So when two different numbers are left, the line gets none.

/** `neft`: a 16-character number is there, and nobody can match it yet (row 7-24). `two`: different numbers, none of them singled out. */
export type PaymentNumber = { readonly kind: 'found'; readonly number: string } | { readonly kind: 'neft' | 'two' | 'none' };

/**
 * The 16-character NEFT number: capitals and digits, at least eight digits and at least one letter. ⭐ Row 7-24 makes it usable, from this
 * one constant. ⚠ HDFC pads a 12-digit UPI number to 16 DIGITS (`0000…`): that is not this, which is why a letter is asked for.
 */
export const NEFT_NUMBER = /^(?=(?:.*\d){8})(?=.*[A-Z])[A-Z0-9]{16}$/;

/** ⛔ Not when an `@` follows: `919876543210@ybl` is an address. */
const TOKEN = /(?<![A-Za-z0-9])[A-Za-z0-9]{12,22}(?![A-Za-z0-9@])/g;

/**
 * The 22-character RTGS number: the bank's four letters, two more characters, sixteen digits (a day and a count). ⛔ "Any 22 letters and digits": SBI glues a
 * shop's name to the twelve digits of a card purchase, and a narrow column cuts it at 22.
 */
const RTGS_NUMBER = /^[A-Za-z]{4}[A-Za-z0-9]{2}\d{16}$/;

/** The number as it is saved; `null` when the token is not one that can be matched. */
function usable(token: string): string | null {
  if (/^\d{12}$/.test(token)) return /[1-9]/.test(token) ? token : null;
  if (/^0000\d{12}$/.test(token)) return /[1-9]/.test(token) ? token.slice(4) : null;
  return RTGS_NUMBER.test(token) ? token : null;
}

/** `91` and an Indian mobile number: twelve digits that are no payment number, unless their place says so. */
const isMobile = (token: string): boolean => /^91[6-9]\d{9}$/.test(token);

/** A channel word starts a word (`UPIAR/…` too) and is no part of an address (`name@upi`). */
const CHANNEL = String.raw`(?<![A-Za-z@])(?:UPI|IMPS|NEFT|RTGS)[A-Za-z]{0,6}`;
const CHANNEL_WORD = new RegExp(CHANNEL, 'i');
const SMALL_WORDS = 'CR|DR|C|D|IN|OUT|INW|INWARD|OUTWARD|CREDIT|DEBIT|P2A|P2M|P2P|REF|NO|RRN|UTR|TXN|ID';
/** The first thing after a channel word, past `CR`, `P2A` and the like. */
const AFTER_CHANNEL = new RegExp(String.raw`${CHANNEL}[^A-Za-z0-9]+(?:(?:${SMALL_WORDS})[^A-Za-z0-9]+)*([A-Za-z0-9]{12,22})(?![A-Za-z0-9@])`, 'gi');

/** Does the text say that the money came by UPI, IMPS, NEFT or RTGS? Such a deposit must show a number (DL2). */
export function saysChannel(text: string): boolean {
  return CHANNEL_WORD.test(text);
}

/**
 * What these candidates, of ONE rank, say together: the one number they all are, or `two`. ⛔ Never "the first of them": which one stands first is
 * the bank's layout, not a reason. A NEFT number is a candidate like any other, though nobody can match it yet. `null`: there is none.
 */
function oneOf(tokens: readonly string[]): PaymentNumber | null {
  const usables = new Set(tokens.flatMap((t) => usable(t) ?? []));
  const nefts = new Set(tokens.filter((t) => usable(t) === null && NEFT_NUMBER.test(t)));
  if (usables.size + nefts.size > 1) return { kind: 'two' };
  for (const number of usables) return { kind: 'found', number };
  return nefts.size > 0 ? { kind: 'neft' } : null;
}

/** The number in the reference columns, all of them of one rank. */
export function inReferences(cells: readonly string[]): PaymentNumber | null {
  return oneOf(cells.flatMap((cell) => withoutLineBreaks(cell).match(TOKEN) ?? []));
}

/** `narration` with its line breaks. */
function inNarration(narration: string): PaymentNumber {
  const text = withoutLineBreaks(narration);
  const beside = oneOf([...text.matchAll(AFTER_CHANNEL)].map(([, token]) => token!));
  if (beside !== null) return beside;
  const tokens = text.match(TOKEN) ?? [];
  // ⭐ Whole on one line. A number pieced together from two lines may be two numbers, one below the other (SBI's card fee); only right after the
  // channel word, above, can nothing else stand there. A NEFT number has letters, so two pieces that make one are one.
  const whole = new Set(narration.split(/\r?\n/).flatMap((line) => line.match(TOKEN) ?? []));
  return oneOf(tokens.filter((t) => !isMobile(t) && (whole.has(t) || usable(t) === null))) ?? { kind: 'none' };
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
 * The reference columns first; then the narration (as it stands, line breaks and all), beside its channel word; then the only number in it. Two
 * different numbers of one rank end the search: ⛔ a lower rank does not decide between them.
 */
export function findPaymentNumber(references: readonly string[], narration: string): PaymentNumber {
  return inReferences(references) ?? inNarration(narration);
}

/**
 * Is there a number in this text that could confirm a member? How a PDF shows on which side its wrapped text stands (AC3). ⚠ When row 7-24
 * makes the NEFT number usable, it must count here too.
 */
export function holdsPaymentNumber(text: string): boolean {
  return numbersIn(text).length > 0;
}

/** Every number of {@link holdsPaymentNumber}, as it is saved. */
export function numbersIn(text: string): string[] {
  return (text.match(TOKEN) ?? []).filter((t) => !isMobile(t)).flatMap((t) => usable(t) ?? []);
}
