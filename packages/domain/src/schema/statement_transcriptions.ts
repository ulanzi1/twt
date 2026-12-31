// `statement_transcriptions` — Story 7.17 (AC11; `2026-12-27-690`, `2026-12-28-692`). Migration 0262, which says what the database holds by itself.
//
// The lists of deposits that staff add for a statement the system could not read, one row per VERSION sent. What was sent never changes; the check is
// written once. ⚠ `lines` hold payment numbers, as `bank_statement_entries` does: ⛔ in an event, an audit line or a log. Its one writer:
// `reconciliation/statement-transcription-write.ts`.

import { sql } from 'drizzle-orm';
import { boolean, date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { PariwarId, PoolId, StatementTranscriptionId } from '../ids/index.js';

export const TRANSCRIPTION_STATES = ['submitted', 'accepted', 'sent_back'] as const;
export type TranscriptionState = (typeof TRANSCRIPTION_STATES)[number];

/**
 * Why a version waits for a second person, the first that holds. `not_proved`: the file's balance proves nothing. `not_finished`: the system's check
 * ran out of time, so nothing is known (Story 7.27, migration 0274). `numbers`: a doubt about a payment number. `days`: staff entered days that the
 * file's lines do not show. `always`: every check passed and a second person is asked all the same.
 */
export const TRANSCRIPTION_WAITS = ['not_proved', 'not_finished', 'numbers', 'days', 'always'] as const;
export type TranscriptionWait = (typeof TRANSCRIPTION_WAITS)[number];

/**
 * The system proved nothing about this list, so the second person counts the deposits in the bank's file first, blind. ⭐ The ONE place that says for which
 * waits: until they have counted right, ⛔ nobody is told the count, and nothing is accepted without it.
 */
export const needsBlindCount = (waitsFor: TranscriptionWait | null): boolean => waitsFor === 'not_proved' || waitsFor === 'not_finished';

/** Fixed reasons, ⛔ free text: it can carry personal data. */
export const TRANSCRIPTION_SEND_BACK_REASONS = ['line_missing', 'line_wrong', 'line_not_in_file', 'days_wrong'] as const;
export type TranscriptionSendBackReason = (typeof TRANSCRIPTION_SEND_BACK_REASONS)[number];

/** One deposit of a list. */
export interface TranscribedLine {
  /** `YYYY-MM-DD` */
  readonly date: string;
  readonly amount_paise: number;
  /** As it is saved and matched (`savedPaymentNumber`); `null`: the bank prints none. */
  readonly payment_number: string | null;
}

/** In the order a person is told. The check that finds them: `@twt/bank-parsers`, `checkListAgainstFile`. */
export const TRANSCRIPTION_DOUBTS = ['number_not_beside', 'number_differs', 'number_missing', 'number_left_out', 'number_twice', 'number_other_side'] as const;

/** What the system was not sure of. `line`: its place in the list, from 0. ⛔ Never which number, nor that a member entered it. */
export interface TranscriptionDoubt {
  readonly code: (typeof TRANSCRIPTION_DOUBTS)[number];
  readonly line: number | null;
  readonly date: string;
}

export const statementTranscriptions = pgTable(
  'statement_transcriptions',
  {
    transcriptionId: uuid('transcription_id').primaryKey().$type<StatementTranscriptionId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    poolId: uuid('pool_id').notNull().$type<PoolId>(),
    /** The ORIGINAL upload's event id: the key to everything about the file. */
    statementEventId: uuid('statement_event_id').notNull(),
    /** 1 for the first version sent for this file. Given under the payment-decision lock. */
    versionNo: integer('version_no').notNull(),
    lines: jsonb('lines').notNull().$type<readonly TranscribedLine[]>(),
    lineCount: integer('line_count').notNull(),
    coversFrom: date('covers_from', { mode: 'string' }).notNull(),
    coversTo: date('covers_to', { mode: 'string' }).notNull(),
    /** Staff entered the days; else they are the file's first and last line. */
    coversEntered: boolean('covers_entered').notNull(),
    /** Did the file print the days (Story 7.18, DL11)? `null`: nobody knows. */
    daysPrinted: boolean('days_printed'),
    doubts: jsonb('doubts').notNull().$type<readonly TranscriptionDoubt[]>(),
    waitsFor: text('waits_for').$type<TranscriptionWait>(),
    /** Of what the person sent: the same act again after a lost answer is told by it. */
    contentDigest: text('content_digest').notNull(),
    sentByActorId: uuid('sent_by_actor_id').notNull(),
    sentByName: text('sent_by_name').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true, mode: 'date' }).notNull(),
    // ── The check: written once. The only columns `twt_app` may update.
    state: text('state').notNull().$type<TranscriptionState>(),
    checkedBy: text('checked_by').$type<'system' | 'person'>(),
    checkedByActorId: uuid('checked_by_actor_id'),
    checkedByName: text('checked_by_name'),
    checkedAt: timestamp('checked_at', { withTimezone: true, mode: 'date' }),
    sendBackReason: text('send_back_reason').$type<TranscriptionSendBackReason>(),
  },
  (t) => [
    uniqueIndex('statement_transcriptions_one_submitted_uq').on(t.statementEventId).where(sql`state = 'submitted'`),
    uniqueIndex('statement_transcriptions_one_accepted_uq').on(t.statementEventId).where(sql`state = 'accepted'`),
    uniqueIndex('statement_transcriptions_version_uq').on(t.statementEventId, t.versionNo),
    index('statement_transcriptions_pariwar_pool_idx').on(t.pariwarId, t.poolId),
  ],
);

export type StatementTranscriptionRow = typeof statementTranscriptions.$inferSelect;
