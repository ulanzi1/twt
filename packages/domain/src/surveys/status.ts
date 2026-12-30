// Pure survey status-legality + display-state derivation — Story 10.15 (Task 2; AC1, AC2).
//
// PURE functions naming the LEGAL acts, so that the write path can refuse an illegal one with a typed 409
// BEFORE any write. DB-free → unit-tested exhaustively over every legal AND illegal arm. The DB
// `survey_status` enum only constrains the VALUE domain; THESE functions are the authority on which
// moves are allowed and on what the surface shows.
//
// The tone-review gate, the bilingual requirement, the questionnaire freeze and the window check are
// SEPARATE concerns layered on top by the write path — these helpers are purely structural.

import type { SurveyDisplayState, SurveyStatus } from '../schema/surveys.js';

/**
 * Where a poll stands, for the question "what can be done to it" (Story 7.22). ⛔ Not stored: `waiting` is a `draft` with `submitted_at` set.
 * `approved` is the stored `published`.
 */
export type SurveyPhase = 'draft' | 'waiting' | 'approved' | 'closed';

export function surveyPhase(row: Pick<SurveyWindowRow, 'status' | 'submittedAt'>): SurveyPhase {
  if (row.status === 'published') return 'approved';
  if (row.status === 'closed') return 'closed';
  return row.submittedAt === null ? 'draft' : 'waiting';
}

/** Everything that can be done to a poll. The first four are the writer's, the last three a trustee's. */
export const SURVEY_ACTS = ['edit', 'discard', 'send', 'take_back', 'approve', 'send_back', 'stop'] as const;
export type SurveyAct = (typeof SURVEY_ACTS)[number];

/**
 * The acts each phase allows; every other one is refused (fail-closed). 0272's trigger holds the same for the app role.
 *
 * ⛔ While it WAITS nobody changes it, and it is not discarded either: it is taken back first (AC 2). ⛔ An APPROVED poll is only stopped (DL2 A).
 * ⛔ `closed` is the end: reopening would go on collecting votes for a result members have already seen.
 */
const LEGAL_ACTS: Readonly<Record<SurveyPhase, readonly SurveyAct[]>> = {
  draft: ['edit', 'discard', 'send'],
  waiting: ['take_back', 'approve', 'send_back'],
  approved: ['stop'],
  closed: [],
};

export function isLegalSurveyAct(phase: SurveyPhase, act: SurveyAct): boolean {
  return LEGAL_ACTS[phase].includes(act);
}

/** The minimum a row must carry for its display state to be derived. */
export interface SurveyWindowRow {
  status: SurveyStatus;
  submittedAt: Date | null;
  validFrom: Date;
  validUntil: Date;
}

/**
 * PURE: the display state of a survey at instant `now` (AC2).
 *
 * ⛔ A DERIVATION OVER STORED FIELDS, NEVER A PERSISTED COLUMN
 * ([[project_yogdaan_status_derivation_convention]]). A stored `expired` would be wrong for exactly
 * as long as a sweep lagged — and there is no sweep, by design.
 *
 * `closed` wins over the window (a closed survey is closed whether or not its window has run out —
 * the window is irrelevant once collection has stopped), and `draft` likewise: an unpublished draft
 * whose window has already passed still reads `draft`, because the author has not asked anything yet.
 * A draft that was sent and not yet answered is `waiting` (Story 7.22). Only a `published` row consults the clock:
 *
 *   · `now <  validFrom`                    → `scheduled`
 *   · `validFrom <= now < validUntil`       → `open`
 *   · `now >= validUntil`                   → `expired`
 *
 * ⭐ `valid_from` is INCLUSIVE and `valid_until` is EXCLUSIVE — asserted by boundary tests at EXACTLY
 * `valid_from` (open) and EXACTLY `valid_until` (expired). This is the same predicate the member read
 * filters on and the same one the response WRITE path enforces (AC2: expiry is enforced on the write,
 * not merely hidden from the read), so there is ONE definition of "open" rather than three.
 */
export function deriveSurveyDisplayState(row: SurveyWindowRow, now: Date): SurveyDisplayState {
  if (row.status === 'closed') return 'closed';
  if (row.status === 'draft') return row.submittedAt === null ? 'draft' : 'waiting';
  const t = now.getTime();
  if (t < row.validFrom.getTime()) return 'scheduled';
  if (t < row.validUntil.getTime()) return 'open';
  return 'expired';
}

/**
 * PURE: is this survey accepting responses at `now`? The single predicate behind the member read
 * filter AND the response-write 409 — one definition, two call sites (AC2).
 */
export function isSurveyOpen(row: SurveyWindowRow, now: Date): boolean {
  return deriveSurveyDisplayState(row, now) === 'open';
}
