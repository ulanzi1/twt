// Two trustees decide after a poll — Story 7.22 (Trustee-ratified `2026-12-27-674` S3 A; `2026-12-30-730` DL6 A; migration 0272).
//
// "Two trustees, for anything that was put to a poll. They may choose something else than most members did."
//
//   · enterDecision    — one trustee writes what is decided. Members see ⛔ nothing yet.
//   · approveDecision  — a DIFFERENT trustee approves it, and it stands for good.
//   · withdrawDecision — any trustee of the Pariwar, while it still waits.
//
// ⛔ THE POLL DECIDES NOTHING, AND NEITHER DOES THE DECISION CHANGE ANYTHING BY ITSELF (LBD-1; AC 12). No other table, page or job reads it: an
// amount is still set on its own page, by its own two trustees.
//
// ⭐ WHETHER A REASON IS OWED IS WORKED OUT HERE, from the votes, under the lock on the poll (`write.ts`: one lock, one clock). ⛔ The page does not
// send it. Every vote that counts is in before the decision: a vote takes the poll `FOR SHARE`, these acts take it `FOR UPDATE`.
//
// WHO: a `trustee_panel` grant AT that Pariwar, ⛔ never the key. 0272's trigger asks the same.

import { and, eq, inArray, isNull } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId, SurveyDecisionId, SurveyId } from '../ids/index.js';
import { readClockAfterLock } from '../pool/fixed-amount.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { type SurveyDecisionRow, surveyDecisions } from '../schema/survey_decisions.js';
import type { SurveyRow } from '../schema/surveys.js';
import { SurveyActRefusedError, SurveyStateError } from './errors.js';
import { MAX_DECISION_TEXT } from './limits.js';
import { countVotes, isReasonOwed, leadingOptionIds } from './votes.js';
import { type SurveyTrusteeActInput, lockSurvey, requireSurveyTrustee } from './write.js';

/** A sentence in both languages. */
export interface BilingualSentence {
  readonly en: string;
  readonly hi: string;
}

export interface EnterSurveyDecisionInput extends SurveyTrusteeActInput {
  /** The choices decided on, or `null` for "something else". */
  readonly optionIds: readonly string[] | null;
  /** "Something else", in one sentence; `null` when choices are given. */
  readonly other: BilingualSentence | null;
  readonly reason: BilingualSentence | null;
}

const isSentence = (s: string): boolean => s.length > 0 && s.length <= MAX_DECISION_TEXT;
const trimmed = (s: BilingualSentence | null): BilingualSentence | null => (s === null ? null : { en: s.en.trim(), hi: s.hi.trim() });

/** Is this one of the things that can be decided about THIS poll? Its own choices, each once, and one only when members could pick one. */
function isDecisionOf(survey: SurveyRow, optionIds: readonly string[] | null, other: BilingualSentence | null): boolean {
  if (optionIds === null) return other !== null && isSentence(other.en) && isSentence(other.hi);
  const question = survey.questions[0];
  const own = new Set((question?.options ?? []).map((o) => o.option_id));
  return (
    other === null &&
    optionIds.length >= 1 &&
    new Set(optionIds).size === optionIds.length &&
    optionIds.every((id) => own.has(id)) &&
    (question?.type !== 'single_choice' || optionIds.length === 1)
  );
}

/**
 * Write what is decided (AC 9, 10). It waits for a second trustee.
 *
 * @throws SurveyNotFoundError · SurveyActRefusedError (`not_trustee`, `not_ended`, `decision_exists`, `decision_invalid`, `reason_required`,
 *   `reason_not_owed`) · SurveyStateError for a poll that is not approved, and for one from before this story, which no trustee stands behind.
 */
export async function enterDecision(db: Db, input: EnterSurveyDecisionInput): Promise<SurveyDecisionRow> {
  const survey = await lockSurvey(db, input.pariwarId, input.surveyId);
  await requireSurveyTrustee(db, input.pariwarId, input.surveyId, input.actorId);
  if (survey.status !== 'published' || survey.approvedByDisplay === null) {
    throw new SurveyStateError(input.surveyId, survey.status, 'only an approved poll has a decision');
  }
  const at = await readClockAfterLock(db);
  if (survey.validUntil > at) throw new SurveyActRefusedError('survey.not_ended', input.surveyId);
  if ((await listStandingDecisions(db, input.pariwarId, [input.surveyId])).size > 0) {
    throw new SurveyActRefusedError('survey.decision_exists', input.surveyId);
  }

  const optionIds = input.optionIds === null ? null : input.optionIds.map((id) => id.toLowerCase());
  const other = trimmed(input.other);
  const reason = trimmed(input.reason);
  if (!isDecisionOf(survey, optionIds, other)) throw new SurveyActRefusedError('survey.decision_invalid', input.surveyId);
  const owed = isReasonOwed(optionIds, leadingOptionIds((await countVotes(db, survey)).choices));
  if (owed && (reason === null || !isSentence(reason.en) || !isSentence(reason.hi))) {
    throw new SurveyActRefusedError('survey.reason_required', input.surveyId);
  }
  if (!owed && reason !== null) throw new SurveyActRefusedError('survey.reason_not_owed', input.surveyId);

  const [row] = await db
    .insert(surveyDecisions)
    .values({
      pariwarId: input.pariwarId,
      surveyId: input.surveyId,
      optionIds,
      otherText: other?.en ?? null,
      otherTextHi: other?.hi ?? null,
      reason: reason?.en ?? null,
      reasonHi: reason?.hi ?? null,
      enteredByActorId: input.actorId,
      enteredByDisplay: input.actorDisplay,
      enteredAt: at,
    })
    // The lock makes a second one unreachable; the index is the last word.
    .onConflictDoNothing()
    .returning();
  if (!row) throw new SurveyActRefusedError('survey.decision_exists', input.surveyId);
  return row;
}

export interface SurveyDecisionActInput extends SurveyTrusteeActInput {
  readonly decisionId: SurveyDecisionId;
}

/** The decision that waits, with the poll locked first (every act takes the two in this order), or the refusal of a page that is out of date. */
async function loadWaiting(db: Db, input: SurveyDecisionActInput): Promise<SurveyDecisionRow> {
  await lockSurvey(db, input.pariwarId, input.surveyId);
  await requireSurveyTrustee(db, input.pariwarId, input.surveyId, input.actorId);
  const decision = (await listStandingDecisions(db, input.pariwarId, [input.surveyId])).get(input.surveyId);
  if (!decision || decision.decisionId !== input.decisionId || decision.approvedAt !== null) {
    throw new SurveyStateError(input.surveyId, 'published', 'this decision is no longer waiting');
  }
  return decision;
}

/** A DIFFERENT trustee approves it (AC 9). From now on members see it, and it never changes. */
export async function approveDecision(db: Db, input: SurveyDecisionActInput): Promise<SurveyDecisionRow> {
  const decision = await loadWaiting(db, input);
  if (decision.enteredByActorId === input.actorId) throw new SurveyActRefusedError('survey.decision_same_person', input.surveyId);
  if (!(await holdsPariwarRole(db, decision.enteredByActorId, input.pariwarId, 'trustee_panel'))) {
    throw new SurveyActRefusedError('survey.first_trustee_left', input.surveyId);
  }
  const at = await readClockAfterLock(db);
  return writeDecision(db, decision, { approvedByActorId: input.actorId, approvedByDisplay: input.actorDisplay, approvedAt: at });
}

/** Any trustee of the Pariwar withdraws one that waits, also after the one who entered it has left. */
export async function withdrawDecision(db: Db, input: SurveyDecisionActInput): Promise<SurveyDecisionRow> {
  const decision = await loadWaiting(db, input);
  const at = await readClockAfterLock(db);
  return writeDecision(db, decision, { withdrawnByActorId: input.actorId, withdrawnByDisplay: input.actorDisplay, withdrawnAt: at });
}

async function writeDecision(db: Db, decision: SurveyDecisionRow, set: Partial<typeof surveyDecisions.$inferInsert>): Promise<SurveyDecisionRow> {
  const [row] = await db.update(surveyDecisions).set(set).where(eq(surveyDecisions.decisionId, decision.decisionId)).returning();
  if (!row) throw new Error('survey decision update returned no row');
  return row;
}

/** The decision of each of these polls that stands: waiting or approved, ⛔ not a withdrawn one. One query for a whole page of the list. */
export async function listStandingDecisions(db: Db, pariwarId: PariwarId, surveyIds: readonly SurveyId[]): Promise<Map<SurveyId, SurveyDecisionRow>> {
  if (surveyIds.length === 0) return new Map();
  const rows = await db
    .select()
    .from(surveyDecisions)
    .where(and(eq(surveyDecisions.pariwarId, pariwarId), inArray(surveyDecisions.surveyId, [...surveyIds]), isNull(surveyDecisions.withdrawnAt)));
  return new Map(rows.map((r) => [r.surveyId, r]));
}
