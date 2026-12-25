// Story 6.22c (DL14; copy 1–6) — the words of the approval WAIT while a nominee is looked into, ONCE, for the four approval mappers
// (`claims.verification-decision`, `claims.cycle-freeze` — which also serves `resolveEscalation` —, `claims.r9-voting`, `claims.correction-closure`,
// which also serves `claims.correction-escalation`). ⛔ It never says the claim is refused — the claim WAITS (`2026-12-25-649` Q2 (a) A).
// The admin words the wait itself, from `details`, on every surface; this is the same sentence for any other reader of the API.

import type { NomineeFindingWaitDetails } from '@twt/contracts';
import { claim } from '@twt/domain';

import { ConflictError } from '../../http-errors.js';

/** A calendar date as the admin prints it, e.g. "25 Nov 2026" (it IS an IST day already — ⛔ shifted). */
const dateWords = (ymd: string): string =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${ymd}T00:00:00.000Z`));

const DECIDER = { district_admin: 'A District Admin', super_admin: 'The Super Admin' } as const;

// Exhaustive — a new reason is a compile error here, ⛔ a silently wrong message on the approval routes.
const MESSAGES: Record<claim.NomineeFindingWaitReason, (w: claim.NomineeFindingWait) => string> = {
  nominee_investigation_open: (w) =>
    `Waiting — staff are looking into whether a nominee took part in a fraud. ${DECIDER[w.waitsOn ?? 'district_admin']} must decide.`,
  nominee_person_unconfirmed: () =>
    'Waiting — a District Admin or the Super Admin must say whether this nominee is the person found to have taken part.',
  nominee_review_period: (w) =>
    w.endsOn === null ? 'Waiting — the nominee has not been told yet.' : `Waiting — the nominee may ask for a review until ${dateWords(w.endsOn)}.`,
  nominee_review_undecided: () => 'Waiting — a Trustee Panel member must decide the review.',
  relatives_disagree: () => 'More than one relative has come forward. They must agree, or bring a court’s paper.',
};

export const nomineeFindingWaitMessage = (w: claim.NomineeFindingWait): string => MESSAGES[w.reason](w);

export const nomineeFindingWaitDetails = (w: claim.NomineeFindingWait): NomineeFindingWaitDetails => ({
  reason: w.reason,
  ends_on: w.endsOn,
  waits_on: w.waitsOn,
});

/** Copy 5, and — while the person found may still have a review — the wait instead, so staff are ⛔ sent to record a successor too early. */
function noHonestNomineeMessage(review: claim.NomineeFindingWait | null): string {
  return review === null
    ? 'No nominee is left who can be paid. The helpline can record a person who proves succession.'
    : nomineeFindingWaitMessage(review);
}

/**
 * Every 6.22c refusal an approval can meet, as its 409 under the surface's `prefix` — or nothing, and the caller's own mapping goes on. ⚠ Call it
 * BEFORE the mapper's generic `NomineeDeterminationRequiredError` / `NomineeNameCheckRequiredError` arms.
 */
export function translateNomineeFindingWait(err: unknown, prefix: string): void {
  if (err instanceof claim.NomineeFindingWaitError) {
    throw new ConflictError(nomineeFindingWaitMessage(err.wait), `${prefix}.${err.wait.reason}`, nomineeFindingWaitDetails(err.wait));
  }
  if (err instanceof claim.NomineeDeterminationRequiredError) {
    if (err.reason === 'no_honest_nominee') {
      throw new ConflictError(noHonestNomineeMessage(err.review), `${prefix}.nominee_determination_required`, {
        reason: err.reason,
        review: err.review === null ? null : nomineeFindingWaitDetails(err.review),
      });
    }
    if (err.reason === 'person_unconfirmed') {
      throw new ConflictError(MESSAGES.nominee_person_unconfirmed({ reason: 'nominee_person_unconfirmed', endsOn: null, waitsOn: null }), `${prefix}.nominee_determination_required`, {
        reason: err.reason,
      });
    }
  }
  if (err instanceof claim.NomineeNameCheckRequiredError && err.reason === 'required_after_finding') {
    throw new ConflictError(
      'A nominee was found to have taken part. The District Admin must check both accounts again first.',
      `${prefix}.nominee_name_check_required`,
      { reason: err.reason },
    );
  }
}
