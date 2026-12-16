// DL6's range rules for a proposal — Story 14.1 (AC2). PURE: the handler runs it as a PRE-CHECK with the request clock
// (before the audit wrapper — a refused proposal writes ⛔ chain line), and `proposeDisasterWindow` runs it again with the
// DB's `clock_timestamp()` under the Pariwar lock. The DB CHECKs (0239) are the backstop. A Zod body failure is a 400 raised
// BEFORE the permission / step-up hooks, so the ranges live HERE, ⛔ only in the contract (footgun #67 (g)).

import {
  DISASTER_DECISION_REF_MAX,
  DISASTER_DECISION_REF_MIN,
  DISASTER_DECISION_REVOKE_REASON_MAX,
  DISASTER_DECISION_REVOKE_REASON_MIN,
  DISASTER_DECISION_SUMMARY_MAX,
  DISASTER_DECISION_SUMMARY_MIN,
  DISASTER_WINDOW_CAP_MAX,
  DISASTER_WINDOW_CAP_MIN,
  DISASTER_WINDOW_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_LABEL_MAX,
  DISASTER_WINDOW_LABEL_MIN,
  DISASTER_WINDOW_REASON_MAX,
  DISASTER_WINDOW_REASON_MIN,
} from '../schema/pariwar_disaster_windows.js';
import { DisasterDecisionInvalidError, DisasterWindowInvalidError } from './errors.js';

/** `effective_from` may be at most this far in the PAST (clock skew between the form and the server). */
export const DISASTER_WINDOW_BACKDATE_TOLERANCE_MS = 5 * 60 * 1000;
/** `effective_from` may be at most this far in the FUTURE. */
export const DISASTER_WINDOW_MAX_LEAD_MS = 30 * 24 * 60 * 60 * 1000;
/** A pending proposal older than this can no longer be confirmed (DL6). A SAFETY bound — it promises a family nothing. */
export const DISASTER_WINDOW_PROPOSAL_STALE_MS = 7 * 24 * 60 * 60 * 1000;
/**
 * Story 14.1a — a PENDING recorded decision (recorded, not yet confirmed by a second trustee) and an OPEN end proposal go stale
 * after the same 7 days (DL2 D-two, set by the author; AC4). Same safety bound — it promises a family nothing.
 */
export const DISASTER_DECISION_PENDING_STALE_MS = DISASTER_WINDOW_PROPOSAL_STALE_MS;
export const DISASTER_END_PROPOSAL_STALE_MS = DISASTER_WINDOW_PROPOSAL_STALE_MS;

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

// ── Story 14.1a — the recorded decision's fields (DL1 A) ──────────────────────────────────────────────────────────────

export interface DisasterDecisionFields {
  readonly decisionRef: string;
  readonly maxMonthlyClaimCap: number;
  readonly validFrom: Date;
  readonly validUntil: Date;
  readonly summary: string;
}

function checkText(
  field: string,
  raw: string,
  min: number,
  max: number,
  err: (f: string, d: string) => Error,
): void {
  const v = raw.trim();
  if (hasNulChar(v)) throw err(field, 'must not contain a NUL character');
  const n = codePointLength(v);
  if (n < min || n > max) throw err(field, min === max ? `must be ${min} characters` : `must be ${min}–${max} characters`);
}

/** The earliest and latest instant a decision may carry: 1970-01-01T00:00:00Z … 9999-12-31T23:59:59.999Z (a 4-digit year). */
export const DISASTER_DECISION_INSTANT_MIN_MS = 0;
export const DISASTER_DECISION_INSTANT_MAX_MS = 253_402_300_799_999;

const decisionErr = (f: string, d: string) => new DisasterDecisionInvalidError(f, d);

/**
 * Throws `DisasterDecisionInvalidError` on the FIRST field out of range. ⚠ The period's UPPER bound (30 days' lead then 12 IST
 * months, CHECK `pariwar_disaster_decisions_period_ck`) needs the database's IST calendar — `recordDecision` checks it there
 * (`decisionMaxValidUntilSql`); this pure check covers the rest. `now` refuses a period already over.
 */
export function validateDisasterDecision(input: DisasterDecisionFields, now: Date): void {
  checkText('decision_ref', input.decisionRef, DISASTER_DECISION_REF_MIN, DISASTER_DECISION_REF_MAX, decisionErr);
  if (!intIn(input.maxMonthlyClaimCap, DISASTER_WINDOW_CAP_MIN, DISASTER_WINDOW_CAP_MAX)) {
    throw new DisasterDecisionInvalidError(
      'max_monthly_claim_cap',
      `must be a whole number from ${DISASTER_WINDOW_CAP_MIN} to ${DISASTER_WINDOW_CAP_MAX}`,
    );
  }
  const from = input.validFrom.getTime();
  const until = input.validUntil.getTime();
  if (Number.isNaN(from)) throw new DisasterDecisionInvalidError('valid_from', 'is not a valid instant');
  if (Number.isNaN(until)) throw new DisasterDecisionInvalidError('valid_until', 'is not a valid instant');
  // The representable range: an instant outside it cannot be written back as a 4-digit-year ISO string (the response) and, far in the
  // past, is a raw Postgres range error in the period check. No genuine decision is near either end (`until > now` and the period's
  // 30 days + 12 months already put `valid_from` within about 13 months of now).
  if (from < DISASTER_DECISION_INSTANT_MIN_MS || from > DISASTER_DECISION_INSTANT_MAX_MS) {
    throw new DisasterDecisionInvalidError('valid_from', 'must be a date between 1970 and 9999');
  }
  if (until < DISASTER_DECISION_INSTANT_MIN_MS || until > DISASTER_DECISION_INSTANT_MAX_MS) {
    throw new DisasterDecisionInvalidError('valid_until', 'must be a date between 1970 and 9999');
  }
  if (until <= from) throw new DisasterDecisionInvalidError('valid_until', 'must be after valid from');
  if (until <= now.getTime()) throw new DisasterDecisionInvalidError('valid_until', 'is already past');
  checkText('summary', input.summary, DISASTER_DECISION_SUMMARY_MIN, DISASTER_DECISION_SUMMARY_MAX, decisionErr);
}

/** A revocation's reason (10–2000 code points, trimmed, ⛔ NUL). */
export function validateDisasterDecisionRevokeReason(reason: string): void {
  checkText('reason', reason, DISASTER_DECISION_REVOKE_REASON_MIN, DISASTER_DECISION_REVOKE_REASON_MAX, decisionErr);
}
