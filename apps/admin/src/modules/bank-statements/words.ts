// How the Bank statements pages write a day, an amount, a name and a bank — Story 7.14, shared since Story 7.17.

import type { StatementDrive } from '@twt/contracts';

import { bankStatementsEn as t } from './i18n-en.js';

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
