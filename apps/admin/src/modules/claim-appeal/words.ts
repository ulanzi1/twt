// How the appeal page turns the server's codes into sentences and dates (Story 6.16a, Task 7.4). ⛔ A raw code is never shown.

import { APPEAL_FAMILY_UNREAD, type AppealNextStep, type AppealRefusal, type ReadableErasable } from '@twt/contracts';

import { ApiError } from '../../api/client.js';
import { verifierConsoleEn, verifierReasonCodeLabel } from '../claim-verification/i18n-en.js';
import { correctionClosureEn } from '../correction-closure/i18n-en.js';
import { appealFamilyEn } from '../appeal-family/i18n-en.js';
import { appealEn as t } from './i18n-en.js';

/** An act that did not succeed → a plain sentence. S30 when the answer was LOST — a dropped request, or a 5xx that is not the switch: it may have been saved. */
export function appealErrorWords(err: unknown): string {
  if (!(err instanceof ApiError) || (err.status >= 500 && err.code !== 'appeal.pending_legal_review')) return t.unsure;
  if (err.status === 401) return t.sessionExpired;
  if (err.code === APPEAL_FAMILY_UNREAD) return appealFamilyEn.unread; // Story 6.43 (S13)
  if (Object.hasOwn(t.errors, err.code)) return t.errors[err.code]!;
  if (err.status === 429) return t.tooMany;
  return err.status === 403 ? t.notAllowed : t.notAccepted;
}

/** A day, Indian time, without the time (S12). */
export function day(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' });
}

export const readable = (v: ReadableErasable | null): string =>
  v === null ? t.case.unknown : v.state === 'readable' ? v.value : v.state === 'anonymized' ? t.case.erased : t.case.unreadable;

type Refusal = Extract<AppealRefusal, { kind: 'one_person' }>;

/**
 * Why, in words. The District Admin's codes have their own table. Two of the final vote's have words only beside the Super Admin's closure (used, ⛔ written twice);
 * `other` is read there too, since the District Admin's "Other (specify)" is a form's choice, ⛔ a reason. `concealment_upheld` has the District Admin's twin's. A code with no words at all is "another reason", ⛔ the code.
 */
export function refusalReasonWords(r: Refusal): string {
  const code = r.reason_code;
  if (code === null) return t.case.otherReason;
  if (code === 'concealment_upheld') return verifierConsoleEn.reasonCodes.concealment_flag_uphold;
  const closure: Record<string, string> = correctionClosureEn.escalation.decide.refusalCodes;
  if (code === 'standing_not_met' || code === 'documents_insufficient' || code === 'other') return closure[code]!;
  const words = verifierReasonCodeLabel(code);
  return words === code ? t.case.otherReason : words;
}

/** S7–S11. `null` for a step this page has no line for (a trustee's: the case says S13 instead). */
export function stepWords(step: AppealNextStep | null, panel: { readonly size: number; readonly cast: number } | null): string | null {
  if (step === null || step === 'trustee') return null;
  if (step === 'vote' || step === 'close_vote') return t.step[step](panel?.cast ?? 0, panel?.size ?? 0);
  return t.step[step];
}
