// `survey_decisions` table — Story 7.22 (migration 0272; Trustee-ratified `2026-12-27-674` S3 A; `2026-12-30-730` DL6 A).
//
// What two trustees decided after a poll. One ENTERS it, a DIFFERENT one APPROVES it, and only then do members see it. Any trustee WITHDRAWS one
// that still waits, which frees the place for another. ⛔ An approved decision never changes, and it changes nothing by itself: no amount, no drive.
//
// The CHECKs, the foreign key and the guard trigger are declared in SQL only (0272); this file mirrors the columns and the indexes. The app role
// may UPDATE only the approval and the withdrawal.

import { sql } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { PariwarId, SurveyDecisionId, SurveyId, UserId } from '../ids/index.js';

export const surveyDecisions = pgTable(
  'survey_decisions',
  {
    decisionId: uuid('decision_id').defaultRandom().primaryKey().$type<SurveyDecisionId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    surveyId: uuid('survey_id').notNull().$type<SurveyId>(),
    // One or more of the poll's choices, OR something else in one sentence.
    optionIds: uuid('option_ids').array().$type<string[]>(),
    otherText: text('other_text'),
    otherTextHi: text('other_text_hi'),
    // Owed exactly when no decided choice has the most votes. ⚠ Every member who has joined can read it.
    reason: text('reason'),
    reasonHi: text('reason_hi'),
    enteredByActorId: uuid('entered_by_actor_id').notNull().$type<UserId>(),
    enteredByDisplay: text('entered_by_display').notNull(),
    enteredAt: timestamp('entered_at', { withTimezone: true, mode: 'date' }).notNull(),
    approvedByActorId: uuid('approved_by_actor_id').$type<UserId>(),
    approvedByDisplay: text('approved_by_display'),
    approvedAt: timestamp('approved_at', { withTimezone: true, mode: 'date' }),
    withdrawnByActorId: uuid('withdrawn_by_actor_id').$type<UserId>(),
    withdrawnByDisplay: text('withdrawn_by_display'),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    uniqueIndex('survey_decisions_one_standing_uq').on(t.surveyId).where(sql`${t.withdrawnAt} IS NULL`),
    index('survey_decisions_pariwar_survey_idx').on(t.pariwarId, t.surveyId),
  ],
);

export type SurveyDecisionRow = typeof surveyDecisions.$inferSelect;
