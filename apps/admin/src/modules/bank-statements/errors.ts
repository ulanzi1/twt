// Story 7.14 (AC2, AC4) — the words of a failed write on the Bank statements page. ⛔ A raw code on screen.
//
// Only an answer the server TYPED says that nothing happened. Anything else — a lost response, an untyped 5xx — may have been written, so
// it is ⛔ called a failure: the words say so, and the list is reloaded.

import { ApiError } from '../../api/client.js';
import { bankStatementsEn as t } from './i18n-en.js';

export interface WriteOutcome {
  readonly text: string;
  /** The write MAY have landed. */
  readonly lost: boolean;
}

function outcomeOf(err: unknown, refused: Readonly<Record<string, string>>, lost: string): WriteOutcome {
  if (err instanceof ApiError) {
    const own = refused[err.code];
    if (own !== undefined) return { text: own, lost: false };
    if (err.status === 401) return { text: t.sessionExpired, lost: false };
    if (err.status === 403) return { text: t.notAllowed, lost: false };
    if (err.status === 413) return { text: t.add.refused['reconciliation.too_large']!, lost: false };
    if (err.status === 400 || err.status === 404 || err.status === 422) return { text: t.invalid, lost: false };
  }
  return { text: lost, lost: true };
}

export const uploadOutcome = (err: unknown): WriteOutcome => outcomeOf(err, t.add.refused, t.add.lost);
export const setAsideOutcome = (err: unknown): WriteOutcome => outcomeOf(err, t.setAside.refused, t.setAside.lost);
export const withdrawOutcome = (err: unknown): WriteOutcome => outcomeOf(err, t.withdraw.refused, t.withdraw.lost);
const any = t.handReading.refused;
export const openOutcome = (err: unknown): WriteOutcome => outcomeOf(err, any, t.handReading.openLost);
export const listOutcome = (err: unknown): WriteOutcome => outcomeOf(err, { ...any, ...t.handReading.list.refused }, t.handReading.list.lost);
export const checkOutcome = (err: unknown): WriteOutcome => outcomeOf(err, any, t.handReading.check.lost);
export const closeOutcome = (err: unknown): WriteOutcome => outcomeOf(err, any, t.handReading.close.lost);
/** A lost answer asked again hears one of these: it WAS done, by this person, so it is ⛔ shown as an error (Story 7.17, AC5, AC9). */
export const isAlreadyDone = (err: unknown): boolean =>
  err instanceof ApiError && ['reconciliation.list_already_accepted', 'reconciliation.list_already_sent_back', 'reconciliation.list_already_closed'].includes(err.code);

/** A lost answer asked again hears this: the statement IS set aside, so it is ⛔ shown as an error (AC4). */
export const isAlreadySetAside = (err: unknown): boolean => err instanceof ApiError && err.code === 'reconciliation.statement_already_set_aside';
/** … and this, after withdrawing it (Story 7.16, AC8). */
export const isAlreadyWithdrawn = (err: unknown): boolean => err instanceof ApiError && err.code === 'reconciliation.statement_already_withdrawn';
