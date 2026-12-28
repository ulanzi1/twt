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
export const isMobile = (token: string): boolean => /^91[6-9]\d{9}$/.test(token);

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
function inNarration(narration: string): PaymentNumber {
  const after = besideChannel(narration);
  // ⛔ A mobile right after the channel word, with another number on the line: a payer's own number stands there in some layouts. Not either.
  if (after.length > 0 && after.every((t) => isMobile(t)) && wholeNumbers(narration).some((t) => usable(t) !== null)) return { kind: 'two' };
  const beside = oneOf(after);
  if (beside !== null) return beside;
  // A NEFT number has letters, so two pieces of a broken line that make one are one.
  const pieced = (withoutLineBreaks(narration).match(TOKEN) ?? []).filter((t) => usable(t) === null);
  return oneOf([...wholeNumbers(narration), ...pieced]) ?? { kind: 'none' };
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
 * A NEFT line whose 16-character number stands in the text AROUND it, where nobody can say whose it is. It is never saved, so for DL2 it is enough
 * that it is there (AC6). ⛔ Not for a line that names UPI or IMPS.
 */
export function hasNeftAround(own: string, narration: string, around: string): boolean {
  // The line's OWN text says NEFT, and nothing says another channel. The number may be broken over two lines of the narration and what stands
  // around it. ⛔ Never joined to the line's other cells: a balance would run into it.
  return (
    /(?<![A-Za-z@])NEFT/i.test(own) && !/(?<![A-Za-z@])(?:UPI|IMPS|RTGS)/i.test(`${own} ${around}`) &&
    [around, `${narration}\n${around}`].some((text) => (withoutLineBreaks(text).match(TOKEN) ?? []).some((t) => usable(t) === null && NEFT_NUMBER.test(t)))
  );
}

/** A line that says the money came by UPI or IMPS, and says nothing of NEFT: its number has twelve digits. */
function isUpiOrImps(text: string): boolean {
  return /(?<![A-Za-z@])(?:UPI|IMPS)/i.test(text) && !/(?<![A-Za-z@])NEFT/i.test(text);
}

/**
 * The reference columns first; then the narration (as it stands, line breaks and all), beside its channel word; then the only number in it. Two
 * different numbers of one rank end the search: ⛔ a lower rank does not decide between them. ⛔ And a reference column does not overrule a
 * DIFFERENT number right after the channel word (`2026-12-27-686`): a bank's own "Txn ID" would be taken for every payment.
 */
export function findPaymentNumber(references: readonly string[], narration: string): PaymentNumber {
  const inColumn = inReferences(references);
  const found = inColumn ?? inNarration(narration);
  if (inColumn !== null) {
    // A mobile there is not a second payment number: the reference column says which number is the payment's.
    const beside = oneOf(besideChannel(narration).filter((t) => !isMobile(t)));
    if (beside !== null && !isSame(inColumn, beside)) return { kind: 'two' };
  }
  // ⛔ On a UPI or IMPS line a 16-character word beside a usable number is no NEFT number that may hide it: the member would look unpaid.
  // Broken over two lines it counts too: here a number too many only sends the file to a person.
  const hidden = [...wholeNumbers(narration), ...(withoutLineBreaks(narration).match(TOKEN) ?? []).filter((t) => !isMobile(t))];
  if (found.kind === 'neft' && isUpiOrImps(`${references.join(' ')} ${narration}`) && hidden.some((t) => usable(t) !== null)) return { kind: 'two' };
  return found;
}

/** Do the two say one thing? Two 16-character numbers are not compared: neither is saved. */
function isSame(a: PaymentNumber, b: PaymentNumber): boolean {
  return a.kind === 'found' && b.kind === 'found' ? a.number === b.number : a.kind === b.kind;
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

// ── A person's list, and the file it is checked against (Story 7.17, AC3) ─────

/**
 * A payment number as it is saved, or `null` when the text is none. ⭐ The ONE answer for a line of a list and for a word of the bank's file: twelve
 * digits; the same padded to sixteen with `0000` (HDFC), saved as the last twelve, as a member enters it; the sixteen characters of NEFT; 22 letters
 * and digits. ⛔ No change of case: the matcher compares letter for letter.
 */
export function savedPaymentNumber(text: string): string | null {
  if (!/[1-9]/.test(text)) return null;
  if (/^(?:0000)?\d{12}$/.test(text)) return text.slice(-12);
  return NEFT_NUMBER.test(text) || /^[A-Za-z0-9]{22}$/.test(text) ? text : null;
}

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

/**
 * {@link numbersPrinted} for the text NEXT TO a payment, which holds the lines of several payments one under the other: each two that follow one
 * another are read together too. ⛔ Not only as one run: a number's tail, the next number and the following tail make one long word, and every one is
 * lost. Only the two halves at the break can add anything, so only they are looked at: this runs for every deposit, inside the check's two seconds.
 */
export function numbersAround(text: string): ReadonlySet<string> {
  const lines = text.split(/\r?\n/);
  const found = new Set(numbersPrinted(text));
  for (let i = 1; i < lines.length; i += 1) {
    const [tail, head] = [wordAtEnd(lines[i - 1]!), /^[A-Za-z0-9]*/.exec(lines[i]!)![0]];
    if (!/\d/.test(tail) || !/\d/.test(head) || lines[i]![head.length] === '@') continue; // an address is no number
    const word = `${tail}${head}`;
    const number = isMobile(word) ? null : savedPaymentNumber(word);
    if (number !== null) found.add(number);
  }
  return found;
}
