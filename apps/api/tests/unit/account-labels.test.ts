// Story 7.18 (AC5) — how one of the family's accounts is told from the other. DB-free.
import { ids, type reconciliation } from '@twt/domain';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const decrypt = vi.hoisted(() => vi.fn());
vi.mock('../../src/modules/claims/nominee-bank-crypto.js', () => ({ decryptNomineeBankField: decrypt }));

import { accountView, nameAccounts, staffLabels } from '../../src/modules/reconciliation/account-labels.js';

const NUMBERS: Record<string, string> = { a: '30918273645501', b: '30918273645502' };
const log = vi.fn();
const how = { pariwarId: ids.pariwarId('11111111-1111-4111-8111-111111111111'), encryption: {} as never, log };
const account = (accountRank: number, over: Partial<reconciliation.FamilyAccountNumber> = {}): reconciliation.FamilyAccountNumber => ({ accountRank, bankName: 'Axis Bank', branch: null, accountNumberCiphertext: accountRank === 1 ? 'a' : 'b', ...over });
const labels = async (accounts: reconciliation.FamilyAccountNumber[]) => [...(await staffLabels(accounts, accounts, how)).values()];

beforeEach(() => {
  vi.clearAllMocks();
  decrypt.mockImplementation(async (c: string) => {
    if (NUMBERS[c] === undefined) throw new Error('cannot open 30918273645599');
    return NUMBERS[c];
  });
});

describe('what staff read', () => {
  it('two accounts at one bank: the bank and the WHOLE number', async () => {
    expect(await labels([account(1), account(2)])).toEqual(['Axis Bank, account 30918273645501', 'Axis Bank, account 30918273645502']);
  });
  it('⛔ at two banks no number was asked for: the bank’s name alone, and nothing is decrypted', async () => {
    expect([...(await staffLabels([account(1), account(2, { bankName: 'Canara Bank' })], undefined, how)).values()]).toEqual(['Axis Bank', 'Canara Bank']);
    expect(decrypt).not.toHaveBeenCalled();
  });
  it.each<[string, Partial<reconciliation.FamilyAccountNumber>, Partial<reconciliation.FamilyAccountNumber>, string[]]>([
    ['one number cannot be had: its branch', { branch: 'Gaya' }, { branch: 'Patna', accountNumberCiphertext: 'x' }, ['Axis Bank, account 30918273645501', 'Axis Bank, Patna']],
    ['neither can: the branches', { branch: 'Gaya', accountNumberCiphertext: 'x' }, { branch: 'Patna', accountNumberCiphertext: 'x' }, ['Axis Bank, Gaya', 'Axis Bank, Patna']],
    ['… at one branch: their place', { branch: 'Gaya', accountNumberCiphertext: 'x' }, { branch: ' gaya', accountNumberCiphertext: 'x' }, ['Axis Bank, first account', 'Axis Bank, second account']],
    ['… with no branch', { accountNumberCiphertext: 'x' }, { accountNumberCiphertext: 'x' }, ['Axis Bank, first account', 'Axis Bank, second account']],
    ['the same number twice tells nothing', {}, { accountNumberCiphertext: 'a' }, ['Axis Bank, first account', 'Axis Bank, second account']],
  ])('⭐ a label always tells the two apart — %s', async (_name, one, two, expected) => {
    expect(await labels([account(1, one), account(2, two)])).toEqual(expected);
  });
  it('⛔ a number that cannot be had is logged by its account’s place and the error’s class, never by its text', async () => {
    await labels([account(1), account(2, { accountNumberCiphertext: 'x' })]);
    expect(log.mock.calls).toEqual([[{ errorClass: 'Error', account_rank: 2 }]]);
  });
});

it('the family’s answer carries the parts, for its own language', async () => {
  expect(await nameAccounts([account(1), account(2, { branch: 'Patna', accountNumberCiphertext: 'x' })], how)).toEqual([
    { accountRank: 1, bankName: 'Axis Bank', number: '30918273645501', branch: null },
    { accountRank: 2, bankName: 'Axis Bank', number: null, branch: 'Patna' },
  ]);
});

it('an open drive has nothing to say of an account', () => {
  expect(accountView(1, 'Axis Bank', null, null)).toEqual({ account_rank: 1, label: 'Axis Bank', state: null, stops: null, gap: null, ask: null });
});
