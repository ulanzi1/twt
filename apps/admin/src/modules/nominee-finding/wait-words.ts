// Story 6.22c (DL14; copy 1–6) — why an approval WAITS while a nominee is looked into, in the SAME words on every approval surface. PURE.
// ⛔ "refused": the claim waits (`2026-12-25-649` Q2 (a) A).

import { NomineeFindingWaitDetails } from '@twt/contracts';

import type { ApiError } from '../../api/client.js';
import { dayWords } from './days.js';
import { nomineeFindingEn as t } from './i18n-en.js';

export function nomineeWaitWords(wait: NomineeFindingWaitDetails): string {
  return t.wait[wait.reason]({ waitsOn: wait.waits_on, endsOn: wait.ends_on === null ? null : dayWords(wait.ends_on) });
}

/**
 * An approval's 409 because of a nominee's investigation, review or a relatives' disagreement — or because both accounts must be checked again after a
 * finding. `undefined` ⇒ ⛔ one of these: the surface's own mapping goes on. Call it FIRST: two of them ride older codes.
 */
export function nomineeFindingApprovalMessage(err: ApiError): string | undefined {
  const own = NomineeFindingWaitDetails.safeParse(err.details);
  if (own.success && err.code.endsWith(`.${own.data.reason}`)) return nomineeWaitWords(own.data);
  const details = (err.details ?? {}) as { reason?: unknown; review?: unknown };
  // ⛔ "Record a successor" while the person found may still have a review: say what the claim waits for.
  if (err.code.endsWith('.nominee_determination_required') && details.reason === 'no_honest_nominee') {
    const review = NomineeFindingWaitDetails.safeParse(details.review);
    return review.success ? nomineeWaitWords(review.data) : undefined;
  }
  if (err.code.endsWith('.nominee_name_check_required') && details.reason === 'required_after_finding') return t.recheckRequired;
  return undefined;
}
