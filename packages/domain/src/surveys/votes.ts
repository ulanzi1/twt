// The result of a poll — Story 7.22 (AC 6, 10, 11).
//
// ⭐ ONE MEMBER IS ONE VOTE, however many choices they ticked. A share is the part of the VOTERS who ticked that choice, so in a multiple-choice
// poll the shares can add up to more than 100%. ⛔ The number of ticks is never the number of votes.
//
// ⛔ Nothing here can say who chose what: the query reads `option_ids` and counts, and no member id leaves it (LBD-3).

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { SurveyRow } from '../schema/surveys.js';

export interface SurveyChoiceCount {
  readonly optionId: string;
  readonly count: number;
}

export interface SurveyVoteCount {
  /** How many members voted. */
  readonly votes: number;
  /** How many of them ticked each choice, in the poll's own order. A choice nobody ticked is here with 0. */
  readonly choices: readonly SurveyChoiceCount[];
}

/** PURE — a choice's share in whole percent of the voters. ⚠ The console rounds the same way (`apps/admin` `optionSharePct`). */
export function optionSharePct(count: number, votes: number): number {
  return votes <= 0 ? 0 : Math.round((count / votes) * 100);
}

/**
 * PURE — "what most members chose" (reading 5): every choice that shares the highest count above zero. A tie has several; with no votes there
 * is none.
 */
export function leadingOptionIds(choices: readonly SurveyChoiceCount[]): string[] {
  const top = Math.max(0, ...choices.map((c) => c.count));
  return top === 0 ? [] : choices.filter((c) => c.count === top).map((c) => c.optionId);
}

/**
 * PURE — is a reason owed for this decision (AC 10)? Exactly when members did choose something, and none of it is in the decision. `null`:
 * "something else", which never is one of the choices.
 */
export function isReasonOwed(decided: readonly string[] | null, leading: readonly string[]): boolean {
  return leading.length > 0 && !(decided ?? []).some((id) => leading.includes(id));
}

/** `most_votes` (M7a): EVERY decided choice is one with the most votes. `plain` (M7b): everything else, also when nobody voted. */
export type SurveyDecisionHeading = 'most_votes' | 'plain';

/** PURE — which heading members read above the decision (AC 11). The server says it; ⛔ the app does not work it out. */
export function decisionHeading(decided: readonly string[] | null, leading: readonly string[]): SurveyDecisionHeading {
  return decided !== null && decided.length > 0 && decided.every((id) => leading.includes(id)) ? 'most_votes' : 'plain';
}

/**
 * Count one poll's votes, without reading an answer: the votes are grouped by what was ticked first, and only the groups are taken apart. About
 * 80 ms for 400,000 votes (measured, Story 7.22), so ⛔ no counter table and no cache. ⛔ Not `getSurveyAggregate`: that one loads every row.
 */
export async function countVotes(db: Db, survey: Pick<SurveyRow, 'pariwarId' | 'surveyId' | 'questions'>): Promise<SurveyVoteCount> {
  const res = await db.execute<{ votes: number; ticks: Record<string, number> }>(sql`
    WITH ballots AS (
      SELECT option_ids, count(*)::int AS n FROM survey_responses
       WHERE pariwar_id = ${survey.pariwarId}::uuid AND survey_id = ${survey.surveyId}::uuid
       GROUP BY option_ids
    ), ticks AS (
      SELECT t.option_id, sum(b.n)::int AS n FROM ballots b CROSS JOIN LATERAL unnest(b.option_ids) AS t(option_id) GROUP BY t.option_id
    )
    SELECT (SELECT coalesce(sum(n), 0)::int FROM ballots) AS votes,
           (SELECT coalesce(jsonb_object_agg(option_id, n), '{}'::jsonb) FROM ticks) AS ticks`);
  const row = res.rows[0];
  if (!row) throw new Error('[surveys] the count of the votes returned no row');
  return {
    votes: row.votes,
    choices: (survey.questions[0]?.options ?? []).map((o) => ({ optionId: o.option_id, count: row.ticks[o.option_id] ?? 0 })),
  };
}
