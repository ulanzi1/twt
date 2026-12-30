// What 0272's triggers say becomes the refusal a person reads — Story 7.22 (Task 4.3: a race is never a 500).
//
// The messages are READ from the migration, so a new one, a changed one or a mistyped pattern fails here. DB-free.

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { fromTrigger } from '../../src/modules/surveys/refusals.js';

const MIGRATION = new URL('../../../../packages/domain/migrations/0272_polls-approved-by-a-trustee.sql', import.meta.url);
const SQL = readFileSync(MIGRATION, 'utf8');
const RAISED = [...SQL.matchAll(/RAISE EXCEPTION '((?:surveys_guard|survey_decisions_guard): [^']+) \(Story 7\.22\)'/g)].map((m) => m[1]!);
const MESSAGES = [...new Set(RAISED)];

/** `null`: only a wrong statement of ours can trip it, so it stays a 500. */
const EXPECTED: Readonly<Record<string, string | null>> = {
  'surveys_guard: a poll is born a plain draft': null,
  'surveys_guard: a stopped or discarded poll never changes again': 'survey.invalid_state',
  'surveys_guard: an approved poll cannot be changed, only stopped': 'survey.invalid_state',
  'surveys_guard: only a trustee_panel account at this Pariwar approves, sends back or stops a poll': 'survey.not_trustee',
  'surveys_guard: a poll with a decision cannot be stopped': 'survey.decision_waiting',
  'surveys_guard: the instant of an act is the database clock': null,
  'surveys_guard: only a poll that waits for a trustee can be approved': 'survey.invalid_state',
  'surveys_guard: a trustee who wrote this poll cannot approve it or send it back': 'survey.own_poll',
  'surveys_guard: the end date of this poll has passed': 'survey.end_passed',
  'surveys_guard: a poll opens at its approval, or at its start date if that is later': null,
  'surveys_guard: a poll that waits for a trustee cannot be changed': 'survey.invalid_state',
  'surveys_guard: each sending of a poll has the next number': null,
  'surveys_guard: the list of writers of a poll only grows': null,
  'surveys_guard: this act cannot change that part of a poll': null,
  'survey_decisions_guard: a decision is born waiting - approved and withdrawn are set later': null,
  'survey_decisions_guard: the instant of an act is the database clock': null,
  'survey_decisions_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a decision': 'survey.not_trustee',
  'survey_decisions_guard: only an approved poll has a decision': 'survey.invalid_state',
  'survey_decisions_guard: a poll is decided only after it has ended': 'survey.not_ended',
  'survey_decisions_guard: an approved or withdrawn decision never changes again': 'survey.invalid_state',
  'survey_decisions_guard: the person who entered this decision is no longer a trustee of this Pariwar': 'survey.first_trustee_left',
};

describe('fromTrigger', () => {
  it('⭐ every message of the two triggers is accounted for', () => {
    // Every RAISE is read by the pattern above, so a new one cannot slip past it by its wording.
    expect([...SQL.matchAll(/RAISE EXCEPTION/g)].length).toBe(RAISED.length);
    expect([...MESSAGES].sort()).toEqual(Object.keys(EXPECTED).sort());
  });

  it.each(Object.entries(EXPECTED))('%s', (message, code) => {
    // As the driver gives it, and wrapped once, as Drizzle does.
    const pg = Object.assign(new Error(`${message} (Story 7.22)`), { code: '23000' });
    for (const err of [pg, new Error('Failed query', { cause: pg })]) {
      const out = fromTrigger(err, '11111111-1111-4111-8111-111111111111');
      if (code === null) expect(out).toBe(err);
      else expect(out).toMatchObject({ code });
    }
  });

  it('any other error passes as it is', () => {
    const other = Object.assign(new Error('surveys_guard: a poll with a decision cannot be stopped'), { code: '23505' });
    expect(fromTrigger(other, 'x')).toBe(other);
  });
});
