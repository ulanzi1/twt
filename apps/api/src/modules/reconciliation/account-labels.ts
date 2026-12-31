// How is one of the family's accounts told from the other? — Story 7.18 (AC5, AC8; `2026-12-31-745`, second and third dated lines, `-747`).
//
// ⭐ ONE function for both: for STAFF the bank's name, with the whole account number only where both accounts are at one bank; for the FAMILY always the bank
// and the whole number. ⛔ The number stands in the answer and nowhere else: not in an event, an audit line, a log, an error, an address or a saved draft.
//
// A label must tell the two apart, whatever goes wrong: a number that cannot be decrypted is replaced by the branch, and where that says nothing either, by the
// account's place. ⛔ Never a 500 for the page. ⛔ The holder, the IFSC and the UPI id are not read at all (`listFamilyAccountNumbers`).

import { reconciliation, type ids } from '@twt/domain';

import type { EncryptionDeps } from '../../context.js';
import { decryptNomineeBankField } from '../claims/nominee-bank-crypto.js';

export interface AccountName {
  readonly accountRank: 1 | 2;
  readonly bankName: string;
  /** The whole number; `null` when it was not asked for, or cannot be had. */
  readonly number: string | null;
  /** Only in the number's place, and only when it tells the two apart. */
  readonly branch: string | null;
}

const same = (a: string | null, b: string | null): boolean => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** The two accounts of one claim, by name. `log`: told which account's number could not be had, ⛔ with nothing of the number or its ciphertext. */
export async function nameAccounts(
  accounts: readonly reconciliation.FamilyAccountNumber[],
  { pariwarId, encryption, log }: { readonly pariwarId: ids.PariwarId; readonly encryption: EncryptionDeps; readonly log: (failed: { readonly errorClass: string; readonly account_rank: number }) => void },
): Promise<AccountName[]> {
  const numbers = await Promise.all(
    accounts.map(async (a) => {
      try {
        const number = (await decryptNomineeBankField(a.accountNumberCiphertext, pariwarId, encryption)).trim();
        return number === '' ? null : number;
      } catch (err) {
        log({ errorClass: err instanceof Error ? err.name : typeof err, account_rank: a.accountRank });
        return null;
      }
    }),
  );
  // The claim's two numbers differ, always (`accountNumbersAreDistinct`). Two that are the same tell nothing, so neither is said.
  const tells = new Set(numbers).size === numbers.length || numbers.includes(null);
  return accounts.map((a, i) => {
    const number = tells ? numbers[i]! : null;
    const branchTells = (a.branch ?? '').trim() !== '' && accounts.every((other) => other === a || !same(other.branch, a.branch));
    return { accountRank: a.accountRank as 1 | 2, bankName: a.bankName, number, branch: number === null && branchTells ? a.branch : null };
  });
}

/** What STAFF read. English, like every staff page. */
export const staffLabel = ({ accountRank, bankName, number, branch }: AccountName): string =>
  number !== null ? `${bankName}, account ${number}` : `${bankName}, ${branch ?? (accountRank === 1 ? 'first account' : 'second account')}`;

/**
 * Claim → the staff's labels of its two accounts, by rank. The numbers come from `listFamilyAccountNumbers(…, only: 'at_one_bank')`: for a claim that is not in
 * it, the bank's name alone says which account it is, and no number was read.
 */
export async function staffLabels(
  accounts: readonly reconciliation.FamilyBank[],
  numbers: readonly reconciliation.FamilyAccountNumber[] | undefined,
  how: Parameters<typeof nameAccounts>[1],
): Promise<ReadonlyMap<number, string>> {
  if (numbers === undefined) return new Map(accounts.map((a) => [a.accountRank, a.bankName]));
  return new Map((await nameAccounts(numbers, how)).map((a) => [a.accountRank, staffLabel(a)]));
}

/** One account as the staff pages read it (`StatementAccount`). */
export function accountView(
  accountRank: number,
  label: string,
  coverage: reconciliation.DriveCoverage | null,
  lastDay: string | null,
): { account_rank: 1 | 2; label: string; state: reconciliation.AccountState | null; stops: { on: string; last_day: string } | null; gap: { from: string; to: string } | null; ask: { from: string; prints_no_days: boolean } | null } {
  const account = coverage?.accounts.find((a) => a.accountRank === accountRank);
  return {
    account_rank: accountRank as 1 | 2,
    label,
    state: account?.state ?? null,
    stops: account?.stopsOn && lastDay !== null ? { on: account.stopsOn, last_day: lastDay } : null,
    gap: account?.gap ? { ...account.gap } : null,
    ask: account?.askedFor && coverage?.askFrom ? { from: coverage.askFrom, prints_no_days: account.newestPrintsDays === false } : null,
  };
}
