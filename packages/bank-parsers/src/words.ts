// The words of one line: who paid, and what kind of line it is — Story 9.2, kept by Story 7.19 as they were. Pure.

import type { bankStatement } from '@twt/domain';

import type { FileDays } from './days.js';

type BankStatementEntry = bankStatement.BankStatementEntry;
type BankEntryType = bankStatement.BankEntryType;

/** A 12-digit or 22-character number: never a name. (Which number is the payment's: `payment-number.ts`.) */
const UTR_RE = /\b(\d{12}|[A-Za-z0-9]{22})\b/;
/**
 * Extract the payer's UPI VPA (`handle@psp`) from the narration, or `null`. Deliberately conservative — avoids matching email-like noise (e.g. an
 * embedded "Contact@Bank" in free text) by requiring the PSP segment to be a known-shape lowercase handle (real UPI PSP handles — oksbi, ybl,
 * paytm, okhdfcbank, ... — are always lowercase; mixed/upper-case is never a real PSP).
 * ⚠ From each `@` outwards, ⛔ one pattern over the whole text: on a long text without an address that takes the square of its length.
 */
export function extractVpa(narration: string): string | null {
  for (let at = narration.indexOf('@'); at !== -1; at = narration.indexOf('@', at + 1)) {
    const psp = /^[a-z]{2,}(?!\w)/.exec(narration.slice(at + 1, at + 1 + PSP_CHARS))?.[0];
    if (psp === undefined) continue;
    let from = at;
    while (from > 0 && /[\w.-]/.test(narration[from - 1]!)) from -= 1;
    while (from < at && !/\w/.test(narration[from]!)) from += 1; // it starts with a letter or a digit
    if (at - from >= 2) return `${narration.slice(from, at)}@${psp}`;
  }
  return null;
}
/** Far longer than any bank's handle. */
const PSP_CHARS = 64;

const REVERSAL_RE = /\b(reversal|refund|rev|rvsl|return|reversed|chargeback)\b/i;
const CHARGE_RE = /\b(charge|charges|chrg|chg|fee|fees|gst|penalty|commission|comm|amc)\b/i;

/**
 * Derive the canonical `entry_type` from the narration + the credit/debit direction.
 * A REVERSAL or CHARGE keyword in the narration WINS over the raw direction (a fee is a
 * `charge` even though it is a debit; a refund is a `reversal` even though it is a
 * credit). With no keyword: a positive credit → `credit`, else `debit`.
 * ⚠ Money in WITH a payment number never comes here: it is a `credit`, whatever words stand beside it (Story 7.19, DL10; `prove.ts`).
 */
export function deriveEntryType(params: {
  narration: string;
  isCredit: boolean;
}): BankEntryType {
  const { narration, isCredit } = params;
  if (REVERSAL_RE.test(narration)) return 'reversal';
  if (CHARGE_RE.test(narration)) return 'charge';
  return isCredit ? 'credit' : 'debit';
}


/**
 * Best-effort extract the payer's name from a UPI narration. Indian bank UPI narrations
 * are delimited (`UPI/CR/<utr>/<NAME>/<vpa>/<remark>` and variants) — the name is the
 * first `/`-segment that is alphabetic-with-spaces and not a known keyword/UTR/VPA.
 * Returns `null` when no plausible name segment exists.
 */
export function extractSenderName(narration: string): string | null {
  const segs = narration.trim().split('/');
  // Positional path: a UPI narration is `UPI/<CR|DR|…>/<ref>/<NAME>/<vpa>/<remark>` — the
  // name is the 4th segment. Positional extraction is correct even for a non-ASCII name
  // (Devanagari / accented latin1) where the heuristic scan below would fall through.
  if (segs[0]?.toUpperCase() === 'UPI' && segs.length >= 4) {
    const name = segs[3]?.trim() ?? '';
    if (name && !name.includes('@') && !UTR_RE.test(name) && !CHARGE_RE.test(name) && !REVERSAL_RE.test(name)) {
      return name;
    }
  }
  const KEYWORDS = new Set([
    'upi', 'cr', 'dr', 'neft', 'imps', 'rtgs', 'nach', 'ach', 'ecs', 'ref', 'p2a', 'p2m',
  ]);
  for (const rawSeg of segs) {
    const seg = rawSeg.trim();
    if (!seg) continue;
    if (KEYWORDS.has(seg.toLowerCase())) continue;
    if (UTR_RE.test(seg)) continue;
    if (seg.includes('@')) continue;
    // A charge/reversal narration segment is bookkeeping text, not a payer name.
    if (CHARGE_RE.test(seg) || REVERSAL_RE.test(seg)) continue;
    // A name: letters + spaces + dots, at least 2 letters, not purely numeric.
    if (/^[A-Za-z][A-Za-z .]{1,}$/.test(seg)) return seg;
  }
  return null;
}

/**
 * A dated line that holds no payment: recorded, not silently dropped. Since Story 7.19 only `missing-amount` arises — a file with a line whose
 * amounts cannot be read is not proved at all — and headings, footers, totals and opening balances are ⛔ counted here (AC8). The other reasons
 * stay: the family's success line and older answers know them.
 */
export interface RejectedRow {
  /** 0-based index among the file's DATA rows (header excluded). */
  readonly rowIndex: number;
  /** The verbatim native cells of the skipped row. */
  readonly rawRow: readonly string[];
  /** Stable machine token: why the row could not be normalized. */
  readonly reason:
    | 'unparseable-date'
    | 'missing-amount'
    | 'empty-row'
    | 'ambiguous-direction'
    | 'ambiguous-amount';
}

/** One statement's payment lines, and the lines set aside. */
export interface BankParseResult {
  readonly entries: BankStatementEntry[];
  readonly rejected: RejectedRow[];
  /** The days the file covers (Story 7.18); `null` when it prints none and has no line. ⛔ Never compared or written by a LATER reading: the upload's count. */
  readonly days: FileDays | null;
}
