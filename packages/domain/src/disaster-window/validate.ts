// DL6's range rules for a proposal — Story 14.1 (AC2). PURE: the handler runs it as a PRE-CHECK with the request clock
// (before the audit wrapper — a refused proposal writes ⛔ chain line), and `proposeDisasterWindow` runs it again with the
// DB's `clock_timestamp()` under the Pariwar lock. The DB CHECKs (0239) are the backstop. A Zod body failure is a 400 raised
// BEFORE the permission / step-up hooks, so the ranges live HERE, ⛔ only in the contract (footgun #67 (g)).

import {
  DISASTER_WINDOW_CAP_MAX,
  DISASTER_WINDOW_CAP_MIN,
  DISASTER_WINDOW_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_LABEL_MAX,
  DISASTER_WINDOW_LABEL_MIN,
  DISASTER_WINDOW_REASON_MAX,
  DISASTER_WINDOW_REASON_MIN,
} from '../schema/pariwar_disaster_windows.js';
import { DisasterWindowInvalidError } from './errors.js';

/** `effective_from` may be at most this far in the PAST (clock skew between the form and the server). */
export const DISASTER_WINDOW_BACKDATE_TOLERANCE_MS = 5 * 60 * 1000;
/** `effective_from` may be at most this far in the FUTURE. */
export const DISASTER_WINDOW_MAX_LEAD_MS = 30 * 24 * 60 * 60 * 1000;
/** A pending proposal older than this can no longer be confirmed (DL6). A SAFETY bound — it promises a family nothing. */
export const DISASTER_WINDOW_PROPOSAL_STALE_MS = 7 * 24 * 60 * 60 * 1000;

export interface DisasterWindowProposalFields {
  readonly disasterLabel: string;
  readonly effectiveFrom: Date;
  readonly expectedDurationMonths: number;
  readonly monthlyClaimCap: number;
  readonly reason: string;
}

/**
 * A text's length in CODE POINTS — the unit Postgres `char_length` (the 0239 CHECKs) counts. ⛔ `String.length`: it counts UTF-16
 * units, so two emoji read as 4 here and 2 there, and a value the validator passed died in the DB as a raw 23514 (a 500, not
 * the 400 `disaster_window.invalid`). (Review 2026-12-16, 14.1 chunk 1.)
 */
export function codePointLength(s: string): number {
  return Array.from(s).length;
}

/** U+0000 cannot be stored in a Postgres text (22021) — refused here so it is a 400 `disaster_window.invalid`, ⛔ a 500. */
export function hasNulChar(s: string): boolean {
  return s.includes(String.fromCharCode(0));
}

function intIn(n: number, min: number, max: number): boolean {
  return Number.isInteger(n) && n >= min && n <= max;
}

/**
 * Throws `DisasterWindowInvalidError` on the FIRST field outside DL6's ranges. Text is judged TRIMMED (the DB stores it
 * trimmed); the caller stores the trimmed value.
 */
export function validateDisasterWindowProposal(input: DisasterWindowProposalFields, now: Date): void {
  const label = input.disasterLabel.trim();
  if (hasNulChar(label)) throw new DisasterWindowInvalidError('disaster_label', 'must not contain a NUL character');
  const labelLen = codePointLength(label);
  if (labelLen < DISASTER_WINDOW_LABEL_MIN || labelLen > DISASTER_WINDOW_LABEL_MAX) {
    throw new DisasterWindowInvalidError(
      'disaster_label',
      `must be ${DISASTER_WINDOW_LABEL_MIN}–${DISASTER_WINDOW_LABEL_MAX} characters`,
    );
  }
  const reason = input.reason.trim();
  if (hasNulChar(reason)) throw new DisasterWindowInvalidError('reason', 'must not contain a NUL character');
  const reasonLen = codePointLength(reason);
  if (reasonLen < DISASTER_WINDOW_REASON_MIN || reasonLen > DISASTER_WINDOW_REASON_MAX) {
    throw new DisasterWindowInvalidError('reason', `must be ${DISASTER_WINDOW_REASON_MIN}–${DISASTER_WINDOW_REASON_MAX} characters`);
  }
  if (!intIn(input.monthlyClaimCap, DISASTER_WINDOW_CAP_MIN, DISASTER_WINDOW_CAP_MAX)) {
    throw new DisasterWindowInvalidError(
      'monthly_claim_cap',
      `must be a whole number from ${DISASTER_WINDOW_CAP_MIN} to ${DISASTER_WINDOW_CAP_MAX}`,
    );
  }
  if (!intIn(input.expectedDurationMonths, DISASTER_WINDOW_DURATION_MONTHS_MIN, DISASTER_WINDOW_DURATION_MONTHS_MAX)) {
    throw new DisasterWindowInvalidError(
      'expected_duration_months',
      `must be a whole number from ${DISASTER_WINDOW_DURATION_MONTHS_MIN} to ${DISASTER_WINDOW_DURATION_MONTHS_MAX}`,
    );
  }
  const t = input.effectiveFrom.getTime();
  if (Number.isNaN(t)) throw new DisasterWindowInvalidError('effective_from', 'is not a valid instant');
  if (t < now.getTime() - DISASTER_WINDOW_BACKDATE_TOLERANCE_MS) {
    throw new DisasterWindowInvalidError('effective_from', 'cannot be in the past');
  }
  if (t > now.getTime() + DISASTER_WINDOW_MAX_LEAD_MS) {
    throw new DisasterWindowInvalidError('effective_from', 'cannot be more than 30 days ahead');
  }
}
