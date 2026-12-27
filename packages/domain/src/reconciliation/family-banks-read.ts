// Which banks does the family use? — Story 7.14 (AC1, AC7; DL8). The bank and branch of each account on a claim, and ⛔ nothing else of it:
// the holder, the number, the IFSC and the UPI id are Tier-1 ciphertext and are not selected here.
//
// Set-based: one query for any number of claims. Tenant-scoped (RLS + the explicit `pariwar_id`).

import { and, asc, eq, inArray } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import { claimNomineeBankAccounts } from '../schema/claim_nominee_bank_accounts.js';

/** One account of the family. Two entries may name the same bank. */
export interface FamilyBank {
  readonly bankName: string;
  readonly branch: string | null;
}

/** What is stored for a claim that holds no account: no bank at all, ⛔ a bank called "unknown". */
export const NO_BANK_RECORDED = 'unknown';

const comparable = (name: string): string => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

/** Do two recorded names name the same bank? Without case or extra spaces; ⛔ anything cleverer: "SBI" is not known to be "State Bank of India". */
export const isSameBank = (a: string, b: string): boolean => comparable(a) === comparable(b);

/** The different banks of a claim's accounts, each by the name first recorded for it (Story 7.19, AC7). */
export function differentBanks(accounts: readonly Pick<FamilyBank, 'bankName'>[]): string[] {
  const names: string[] = [];
  for (const { bankName } of accounts) {
    const name = bankName.trim().replace(/\s+/g, ' ').slice(0, 100);
    if (name !== '' && !names.some((n) => isSameBank(n, name))) names.push(name);
  }
  return names;
}

/**
 * Which bank is this statement for (Story 7.19, DL1)? A named bank must be one of the claim's; with one bank nobody needs to name it. A claim
 * with no account takes the file all the same: how it is read does not depend on the bank.
 */
export function chooseStatementBank(
  accounts: readonly Pick<FamilyBank, 'bankName'>[],
  named: string | undefined,
): { readonly bankName: string } | { readonly refused: 'not_on_claim' | 'required' } {
  const banks = differentBanks(accounts);
  if (named !== undefined) {
    const bankName = banks.find((b) => isSameBank(b, named));
    return bankName === undefined ? { refused: 'not_on_claim' } : { bankName };
  }
  return banks.length > 1 ? { refused: 'required' } : { bankName: banks[0] ?? NO_BANK_RECORDED };
}

/** Claim → its accounts, in account order. A claim with none is absent. */
export async function listFamilyBanks(
  db: Db,
  { pariwarId, claimCaseIds }: { readonly pariwarId: PariwarId; readonly claimCaseIds: readonly ClaimId[] },
): Promise<ReadonlyMap<string, readonly FamilyBank[]>> {
  const out = new Map<string, FamilyBank[]>();
  if (claimCaseIds.length === 0) return out;
  const rows = await db
    .select({
      claimCaseId: claimNomineeBankAccounts.claimCaseId,
      bankName: claimNomineeBankAccounts.bankName,
      branch: claimNomineeBankAccounts.branch,
    })
    .from(claimNomineeBankAccounts)
    .where(and(eq(claimNomineeBankAccounts.pariwarId, pariwarId), inArray(claimNomineeBankAccounts.claimCaseId, [...claimCaseIds])))
    .orderBy(asc(claimNomineeBankAccounts.claimCaseId), asc(claimNomineeBankAccounts.accountRank));
  for (const { claimCaseId, bankName, branch } of rows) {
    const held = out.get(claimCaseId);
    if (held) held.push({ bankName, branch });
    else out.set(claimCaseId, [{ bankName, branch }]);
  }
  return out;
}
