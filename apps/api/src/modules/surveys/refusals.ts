// Migration 0272's FIXED messages (SQLSTATE 23000), mapped to the domain refusal they back up — Story 7.22.
//
// A grant removed, or the poll changed by somebody else, between the domain's check and the write. ⛔ A race must never be a 500. (The shape of
// `pool-fixed-amount/handlers.ts`.) A guard that only a wrong statement can trip (an instant that is not the database's, a column that act may not
// move) is ⛔ not here: that is our mistake, and it stays a 500.

import { SurveyActRefusedError, SurveyStateError } from '@twt/domain';

const changed = (id: string): Error => new SurveyStateError(id, 'changed', 'this poll has changed since the page was loaded');

const TRIGGER_REFUSALS: readonly [RegExp, (surveyId: string) => Error][] = [
  [/(surveys_guard|survey_decisions_guard): only a trustee_panel account/, (id) => new SurveyActRefusedError('survey.not_trustee', id)],
  [/surveys_guard: a trustee who wrote this poll/, (id) => new SurveyActRefusedError('survey.own_poll', id)],
  [/surveys_guard: the end date of this poll has passed/, (id) => new SurveyActRefusedError('survey.end_passed', id)],
  [/surveys_guard: a poll with a decision cannot be stopped/, (id) => new SurveyActRefusedError('survey.decision_waiting', id)],
  [/survey_decisions_guard: a poll is decided only after it has ended/, (id) => new SurveyActRefusedError('survey.not_ended', id)],
  [/survey_decisions_guard: the person who entered this decision is no longer/, (id) => new SurveyActRefusedError('survey.first_trustee_left', id)],
  [/surveys_guard: (an approved poll cannot be changed|a poll that waits for a trustee cannot be changed|a stopped or discarded poll never changes|only a poll that waits)/, changed],
  [/survey_decisions_guard: (an approved or withdrawn decision never changes|only an approved poll has a decision)/, changed],
];

export function fromTrigger(err: unknown, surveyId: string): unknown {
  const e = err as { code?: string; message?: string; cause?: { code?: string; message?: string } } | null;
  const pg = e?.code === '23000' ? e : e?.cause?.code === '23000' ? e.cause : null;
  if (!pg?.message) return err;
  for (const [re, make] of TRIGGER_REFUSALS) if (re.test(pg.message)) return make(surveyId);
  return err;
}
