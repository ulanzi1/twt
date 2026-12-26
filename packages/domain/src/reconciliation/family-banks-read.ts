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
