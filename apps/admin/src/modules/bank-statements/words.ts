// How the Bank statements pages write a day, an amount, a name and a bank — Story 7.14, shared since Story 7.17.

import type { DriveStatement, StatementAccount, StatementDrive } from '@twt/contracts';

import { bankStatementsEn as t, fill } from './i18n-en.js';

export const fmt = (iso: string): string => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
/** The Indian day of an instant. */
export const day = (iso: string): string => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
/** A day as such, `YYYY-MM-DD`: no time zone may move it. */
export const dayOnly = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', dateStyle: 'medium' });
/** For the eye only: ⛔ nothing is reckoned from it. */
export const rupees = (paise: number): string => (paise / 100).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
export const nameOf = (d: StatementDrive): string => d.deceased_name ?? t.nameUnavailable;
/** `unknown`: the claim holds no bank account, so none is recorded (`NO_BANK_RECORDED`). */
export const bankOf = (code: string): string => (code === 'unknown' ? t.bankNotRecorded : (t.bankNames[code] ?? code));
/** Which account a statement is from, by the label the server made; its bank where the claim has not two (Story 7.18, W7). */
export const accountOf = (s: Pick<DriveStatement, 'account_label' | 'bank_code'>): string => s.account_label ?? bankOf(s.bank_code);

/** What the statements show of one account (W2, W12); `null` while the drive is open. */
export function accountWords({ label: account, state, stops, gap }: StatementAccount): string | null {
  if (state === null) return null;
  if (gap !== null) return fill(gap.from === gap.to ? t.accountDayMissing : t.accounts.days_missing, { account, from: dayOnly(gap.from), to: dayOnly(gap.to) });
  return fill(t.accounts[state], { account, ...(stops === null ? {} : { to: dayOnly(stops.on), last: dayOnly(stops.last_day) }) });
}
/** Whom to phone, and for what (W3, W13): exactly while the family's app asks for it too. */
export const askWords = ({ ask }: StatementAccount): string[] =>
  ask === null ? [] : [fill(t.phone, { from: dayOnly(ask.from) }), ...(ask.prints_no_days ? [t.printsNoDays] : [])];
