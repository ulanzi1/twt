// Dates, and the server's answers as sentences (Story 6.43). ⛔ A raw code is never shown.

import { APPEAL_FAMILY_NOT_READER, APPEAL_REVIEW_FINISHED, type AppealPaperReceiversResponse } from '@twt/contracts';

import { ApiError } from '../../api/client.js';
import { appealFamilyEn as t } from './i18n-en.js';

/** A day, Indian time, without the time. */
export const day = (iso: string): string => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });

/** {names}: "A. Kumar (District Admin)", or "R. Singh (Super Admin)". */
export const receiverNames = (names: AppealPaperReceiversResponse['names']): string => names.map((n) => `${n.display} (${t.office[n.office]})`).join(', ');

/** The answer was lost, or the server failed on the way: it may have been saved (S20). */
export const isUnsure = (err: unknown): boolean => !(err instanceof ApiError) || err.status >= 500;

/** What every read and act here can answer; `own` — this one's own sentences, by code. */
export function familyErrorWords(err: unknown, own: Readonly<Record<string, string>>, unsure: string): string {
  if (err instanceof ApiError && Object.hasOwn(own, err.code)) return own[err.code]!;
  if (isUnsure(err)) return unsure;
  const { status, code } = err as ApiError;
  if (status === 401) return t.sessionExpired;
  if (code === APPEAL_REVIEW_FINISHED) return t.finished;
  if (code === APPEAL_FAMILY_NOT_READER) return t.notAReader;
  if (status === 429) return t.tooMany;
  if (code === 'admin.display_name_missing') return t.noDisplayName;
  return status === 403 ? t.notAllowed : t.notAccepted;
}
