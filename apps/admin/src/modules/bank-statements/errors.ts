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
/** A lost answer asked again hears this: the statement IS set aside, so it is ⛔ shown as an error (AC4). */
export const isAlreadySetAside = (err: unknown): boolean => err instanceof ApiError && err.code === 'reconciliation.statement_already_set_aside';
