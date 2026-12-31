// Which accounts does the family have? — Story 7.14 (AC1, AC7; DL8), Story 7.18. The bank and branch of each account on a claim. ⛔ The holder, the IFSC and the UPI
// id are Tier-1 ciphertext and are never selected here. The NUMBER is too, and leaves here as ciphertext through ONE door,
// {@link listFamilyAccountNumbers}: two accounts at one bank cannot be told apart by anything else (`2026-12-31-745`, `-747`).
//
// Set-based: one query for any number of claims. Tenant-scoped (RLS + the explicit `pariwar_id`).

import { and, asc, eq, inArray } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import { claimNomineeBankAccounts } from '../schema/claim_nominee_bank_accounts.js';

/** One account of the family. Two entries may name the same bank. */
export interface FamilyBank {
  /** 1 or 2: which of the claim's accounts it is. Fixed for a whole drive: the accounts cannot change while one runs (Story 7.18, F3). */
  readonly accountRank: number;
  readonly bankName: string;
  readonly branch: string | null;
}

/** What is stored for a claim that holds no account: no bank at all, ⛔ a bank called "unknown". */
export const NO_BANK_RECORDED = 'unknown';

const comparable = (name: string): string => name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

/** Do two recorded names name the same bank? Without case or extra spaces; ⛔ anything cleverer: "SBI" is not known to be "State Bank of India". */
export const isSameBank = (a: string, b: string): boolean => comparable(a) === comparable(b);

/**
 * The five codes that stood in the place of a bank's name before Story 7.19 (`bank-allowlist.yaml`, removed). They are on older events, which
 * stay as they are, and an app from before still sends one.
 */
export const OLD_BANK_CODES: Readonly<Record<string, string>> = {
  sbi: 'State Bank of India',
  pnb: 'Punjab National Bank',
  bob: 'Bank of Baroda',
  boi: 'Bank of India',
  cooperative: 'Bihar State Cooperative Bank',
};

/**
 * {@link isSameBank} for what EVENTS say: one side may be an old code, exactly as it was written, and it names the bank it stood for. ⛔ Not for the names on a claim: only
 * there may a person have typed "SBI" for a bank we do not know.
 */
export const isSameBankOnEvents = (a: string, b: string): boolean => isSameBank(a, b) || isSameBank(meantBy(a), meantBy(b));
const meantBy = (onEvent: string): string => (Object.hasOwn(OLD_BANK_CODES, onEvent) ? OLD_BANK_CODES[onEvent]! : onEvent);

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
  oldCode?: string,
): { readonly bankName: string } | { readonly refused: 'not_on_claim' | 'required' } {
  const banks = differentBanks(accounts);
  if (named !== undefined) {
    const bankName = banks.find((b) => isSameBank(b, named));
    return bankName === undefined ? { refused: 'not_on_claim' } : { bankName };
  }
  if (banks.length <= 1) return { bankName: banks[0] ?? NO_BANK_RECORDED };
  // An app from before Story 7.19 always sends a code. It counts only here, where a bank must be named, and only when it names one of them.
  const meant = oldCode === undefined ? [] : banks.filter((b) => isSameBankOnEvents(oldCode, b));
  return meant.length === 1 ? { bankName: meant[0]! } : { refused: 'required' };
}

/**
 * Which ACCOUNT is this statement from (Story 7.18, AC2, DL4)? The one the person named, by its rank. An app or a page from before names a bank: with two banks
 * that still says which. ⛔ Two accounts at one bank and no rank: nobody guesses. `accountRank` is absent only on a claim that has no account.
 */
export function chooseStatementAccount(
  accounts: readonly Pick<FamilyBank, 'accountRank' | 'bankName'>[],
  named: { readonly accountRank?: number | undefined; readonly bankName?: string | undefined; readonly oldCode?: string | undefined },
): { readonly bankName: string; readonly accountRank?: number } | { readonly refused: 'bank_not_on_claim' | 'bank_required' | 'account_not_on_claim' | 'account_required' } {
  if (named.accountRank !== undefined) {
    const account = accounts.find((a) => a.accountRank === named.accountRank);
    if (account === undefined) return { refused: 'account_not_on_claim' };
    return { bankName: differentBanks(accounts).find((b) => isSameBank(b, account.bankName)) ?? NO_BANK_RECORDED, accountRank: account.accountRank };
  }
  const bank = chooseStatementBank(accounts, named.bankName, named.oldCode);
  if ('refused' in bank) return { refused: bank.refused === 'required' ? 'bank_required' : 'bank_not_on_claim' };
  if (accounts.length === 0) return bank;
  const atIt = accounts.filter((a) => isSameBank(a.bankName, bank.bankName));
  if (atIt.length !== 1) return accounts.length === 1 ? { ...bank, accountRank: accounts[0]!.accountRank } : { refused: 'account_required' };
  return { ...bank, accountRank: atIt[0]!.accountRank };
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
      accountRank: claimNomineeBankAccounts.accountRank,
      bankName: claimNomineeBankAccounts.bankName,
      branch: claimNomineeBankAccounts.branch,
    })
    .from(claimNomineeBankAccounts)
    .where(and(eq(claimNomineeBankAccounts.pariwarId, pariwarId), inArray(claimNomineeBankAccounts.claimCaseId, [...claimCaseIds])))
    .orderBy(asc(claimNomineeBankAccounts.claimCaseId), asc(claimNomineeBankAccounts.accountRank));
  for (const { claimCaseId, ...account } of rows) {
    const held = out.get(claimCaseId);
    if (held) held.push(account);
    else out.set(claimCaseId, [account]);
  }
  return out;
}

/** One account WITH its number, as ciphertext: the only thing here that is not public. ⛔ In no event, audit line, log, error, address or saved draft. */
export interface FamilyAccountNumber extends FamilyBank {
  readonly accountNumberCiphertext: string;
}

/**
 * Claim → its accounts with their numbers, for the labels alone (Story 7.18, AC5; `2026-12-31-745`, second and third dated lines, `-747`). For the FAMILY's own
 * claim always. For STAFF only `atOneBank`: where the banks differ, the bank's name says which account it is, and no number is read. Tenant-scoped.
 */
export async function listFamilyAccountNumbers(
  db: Db,
  { pariwarId, claimCaseIds, only }: { readonly pariwarId: PariwarId; readonly claimCaseIds: readonly ClaimId[]; readonly only: 'at_one_bank' | 'own_claim' },
): Promise<ReadonlyMap<string, readonly FamilyAccountNumber[]>> {
  const out = new Map<string, FamilyAccountNumber[]>();
  const accounts = await listFamilyBanks(db, { pariwarId, claimCaseIds });
  const asked = claimCaseIds.filter((id) => only === 'own_claim' || isAtOneBank(accounts.get(id) ?? []));
  if (asked.length === 0) return out;
  const rows = await db
    .select({ claimCaseId: claimNomineeBankAccounts.claimCaseId, accountRank: claimNomineeBankAccounts.accountRank, ciphertext: claimNomineeBankAccounts.accountNumberCiphertext })
    .from(claimNomineeBankAccounts)
    .where(and(eq(claimNomineeBankAccounts.pariwarId, pariwarId), inArray(claimNomineeBankAccounts.claimCaseId, asked)));
  const numberOf = new Map(rows.map((r) => [`${r.claimCaseId}|${String(r.accountRank)}`, r.ciphertext]));
  for (const id of asked) {
    out.set(id, (accounts.get(id) ?? []).map((a) => ({ ...a, accountNumberCiphertext: numberOf.get(`${id}|${String(a.accountRank)}`) ?? '' }))); // one snapshot: never missing
  }
  return out;
}

/** Two accounts that the bank's name cannot tell apart. */
export const isAtOneBank = (accounts: readonly Pick<FamilyBank, 'bankName'>[]): boolean => accounts.length > 1 && differentBanks(accounts).length < accounts.length;
