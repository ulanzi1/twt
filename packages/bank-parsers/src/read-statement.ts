// A statement counts as READ only when it proves its own reading — Story 7.14 (`2026-12-26-663` item 1).
//
// The five parsers find a column by its POSITION, and were written without any real statement (ADR-0033). The first real SBI file has other
// columns: saved as CSV, `sbi@1` took its withdrawals as deposits, with the BALANCE as the amount and no payment number. That file would
// have counted as read, and members who had paid could then be offered for rejection. So two questions are asked of every file:
//   (1) are the headings where the bank's parser expects them?
//   (2) does each running balance follow from the one before it — plus the deposit, or minus the withdrawal? Oldest or newest first.
// A file that fails either throws `BankStatementParseError`, so it goes to staff like any other file that cannot be parsed.
//
// ⚠ LIMIT: a file with ONE line has no second balance, so only its headings are checked.
//
// `parseStatement` stays the raw reading (the golden files pin it). ⛔ The upload route and the matcher call THIS, never that one.

import { BankStatementParseError } from './errors.js';
import type { BankColumns } from './factory.js';
import { decodeInput, parseAmountCell, readCsv, type BankParseResult } from './normalize.js';
import { columnsOf, parseStatement } from './registry.js';

/** What a heading must say for each column. `ref` and `account` are ⛔ checked: neither can turn a withdrawal into a deposit. */
const HEADINGS: Readonly<Partial<Record<keyof BankColumns, RegExp>>> = {
  date: /date/i,
  narration: /narration|particular|description|detail|remark/i,
  debit: /debit|withdraw|^dr$/i,
  credit: /credit|deposit|^cr$/i,
  amount: /amount|amt/i,
  drCr: /dr.*cr|cr.*dr/i,
  balance: /bal/i,
};

function headingsMatch(header: readonly string[], columns: BankColumns): boolean {
  return (Object.keys(HEADINGS) as (keyof BankColumns)[]).every((role) => {
    const index = columns[role];
    return index === undefined || HEADINGS[role]!.test(header[index] ?? '');
  });
}

/** Does every balance follow from its neighbour, in one direction through the whole file? A line without a balance proves nothing: `false`. */
function balancesFollow(entries: BankParseResult['entries'], columns: BankColumns): boolean {
  const lines = entries.map((e) => {
    // The direction as the columns say it. ⛔ `entry_type`, which calls a charge or a reversal by its narration.
    const isCredit =
      columns.credit !== undefined
        ? parseAmountCell(e.raw_row[columns.credit]) !== null
        : /^c/i.test((e.raw_row[columns.drCr ?? -1] ?? '').trim());
    return { change: isCredit ? e.amount : -e.amount, balance: e.running_balance };
  });
  if (lines.length < 2) return true;
  const follows = (from: (typeof lines)[number], to: (typeof lines)[number]): boolean =>
    from.balance !== null && to.balance !== null && from.balance + to.change === to.balance;
  const pairs = lines.slice(1).map((line, i) => [lines[i]!, line] as const);
  return pairs.every(([a, b]) => follows(a, b)) || pairs.every(([a, b]) => follows(b, a));
}

/**
 * Read a statement for a `(pariwar, bank_code)`, and accept the reading only when the file proves it (see the header). A file with no usable
 * line is returned as it is: the caller already treats "no rows" as its own answer.
 *
 * @throws UnsupportedBankError no parser for this bank.
 * @throws BankStatementParseError unreadable, or read but not proved.
 */
export function readStatement(pariwar: string, bankCode: string, input: string | Buffer): BankParseResult {
  const result = parseStatement(pariwar, bankCode, input);
  if (result.entries.length === 0) return result;
  const columns = columnsOf(pariwar, bankCode);
  const code = result.entries[0]!.bank_code;
  if (!headingsMatch(readCsv(decodeInput(input)).header, columns)) {
    throw new BankStatementParseError(code, 'the headings are not where this bank’s parser expects them');
  }
  if (!balancesFollow(result.entries, columns)) {
    throw new BankStatementParseError(code, 'the running balance does not follow from one line to the next');
  }
  return result;
}
