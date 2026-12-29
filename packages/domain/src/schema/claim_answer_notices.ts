// The ANSWER NOTICE record — Story 6.42 (Task 2; AC3, AC11; `2026-12-28-699` Q1 A / Q2 A, `2026-12-29-711` DL9), migration 0266.
//
//   · `claim_answer_notices` — ONE row per (claim, ANSWER), EVER: the text that says there is an answer on a request for support. An answer is one
//                              event of the claim's stream (`answer_event_version`), so a claim refused, reviewed and approved has three rows.
//                              What is KNOWN, ⛔ never `delivered`.
//
// `claim_suspicion_notices`' shape (0151 + 0155), ⛔ its table: that one is once per (claim, purpose), and its `ON CONFLICT` target carries four
// ratified once-ever texts. The vocabulary of `outcome` is 0138's. PII: ⛔ no number and ⛔ no name, only a KEYED hash of the number.
// TENANT-ISOLATED; RLS in policies/claim-answer-notice-rls.ts.

import { sql } from 'drizzle-orm';
import { bigint, check, foreignKey, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { ClaimId, NomineeVersionId, PariwarId } from '../ids/index.js';
import { CERTIFICATE_REMINDER_OUTCOMES } from './claim_certificate_reminder.js';
import { claims } from './claims.js';
import { memberNomineeVersions } from './member_nominee_versions.js';

/** What is KNOWN about the attempt — 0138's eight values, RE-EXPORTED; `recorded` stays unused here. ⚠ LOCKSTEP with 0266's outcome CHECK. */
export const ANSWER_NOTICE_OUTCOMES = CERTIFICATE_REMINDER_OUTCOMES;
export type AnswerNoticeOutcome = (typeof ANSWER_NOTICE_OUTCOMES)[number];

/**
 * The GRAMMAR of `detail` / `first_detail`: every value `answerNoticeDetail` builds, ⛔ anything else (⛔ a space, ⛔ `+`, ⛔ a run of 7+ digits — a
 * phone number). ⚠ LOCKSTEP with 0266's two `*_vocabulary_check` CHECKs (a spec pins the catalog's pattern to this string). ⛔ Backslashes — the same
 * string must read the same in a JS `RegExp` and a PG ARE.
 */
export const ANSWER_NOTICE_DETAIL_PATTERN =
  '^(?!.*[0-9]{7})(exhausted:(attempting_three_days|recheck_(claim_closed|approval_withdrawn|not_an_answer|no_contact_record|agreement_not_live|claimant_not_authorised))|skipped:(claim_closed|approval_withdrawn|suspicion_refusal)|no_target:(no_contact_record|agreement_not_live|claimant_not_authorised|no_sendable_number)|name:(none|erased|unresolvable)|decrypt_failed:(kyc|tier1)|hash_failed:tier1|config_unavailable:secret_manager|config:(dlt_template_id_missing|helpline_number_missing|sms_gateway_unconfigured|sms_messaging_unavailable|secret_manager_[A-Za-z0-9_]{1,64})|(invalid_number|carrier_reject|rate_limited|api_unavailable|dlt_template_not_approved|auth|unknown):[A-Za-z0-9_.-]{1,64})$';

export const claimAnswerNotices = pgTable(
  'claim_answer_notices',
  {
    noticeId: uuid('notice_id').defaultRandom().primaryKey(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    claimCaseId: uuid('claim_case_id').notNull().$type<ClaimId>(),
    /** The answer: its event's position in the claim's stream (`events_log.event_version`). */
    answerEventVersion: bigint('answer_event_version', { mode: 'number' }).notNull(),
    outcome: text('outcome').notNull().$type<AnswerNoticeOutcome>(),
    /** The nominee version whose number was used — null for a claimant who is ⛔ a nominee. */
    recipientVersionId: uuid('recipient_version_id')
      .$type<NomineeVersionId>()
      .references(() => memberNomineeVersions.versionId),
    /** A KEYED hash of the E.164 number. ⛔ Never the number. */
    recipientNumberHash: text('recipient_number_hash'),
    providerMessageId: text('provider_message_id'),
    /** The classified error, or why the notice finished without a send. ⛔ Never PII. */
    detail: text('detail'),
    /** The FIRST transient detail of a retried attempt (the at-least-once double is recorded, ⛔ never hidden). */
    firstDetail: text('first_detail'),
    attemptCount: integer('attempt_count').notNull().default(1),
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'date' }),
    /** The pg-boss job id that holds an `attempting` row (a retry of the SAME job keeps it). */
    claimedByJob: text('claimed_by_job'),
    /** The give-up's anchor: re-claiming a PARKED row moves it FORWARD by the time it sat parked (the trigger lets it move ONLY that way). */
    agingSince: timestamp('aging_since', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    /** When a HELD sweep parked the row (`claimed_by_job` = `'sweep:held'`); cleared by the re-claim. */
    parkedAt: timestamp('parked_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    foreignKey({
      name: 'claim_answer_notices_claim_case_fk',
      columns: [t.pariwarId, t.claimCaseId],
      foreignColumns: [claims.pariwarId, claims.claimCaseId],
    }).onDelete('cascade'),
    uniqueIndex('claim_answer_notices_claim_answer_uq').on(t.pariwarId, t.claimCaseId, t.answerEventVersion),
    index('claim_answer_notices_attempting_idx').on(t.agingSince, t.claimedAt).where(sql`"outcome" = 'attempting'`),
    check('claim_answer_notices_answer_event_version_check', sql`${t.answerEventVersion} >= 1`),
    check(
      'claim_answer_notices_outcome_check',
      sql`${t.outcome} IN ('attempting', 'accepted', 'rejected_invalid_number', 'rejected_unreachable', 'no_target', 'error', 'skipped_superseded', 'recorded')`,
    ),
    check('claim_answer_notices_attempt_count_check', sql`${t.attemptCount} >= 1`),
    check(
      'claim_answer_notices_attempting_claimed_check',
      sql`${t.outcome} <> 'attempting' OR (${t.claimedAt} IS NOT NULL AND ${t.claimedByJob} IS NOT NULL)`,
    ),
    check(
      'claim_answer_notices_parked_check',
      sql`${t.outcome} <> 'attempting' OR ((${t.claimedByJob} = 'sweep:held') = (${t.parkedAt} IS NOT NULL))`,
    ),
    check('claim_answer_notices_detail_length_check', sql`${t.detail} IS NULL OR char_length(${t.detail}) <= 200`),
    check('claim_answer_notices_first_detail_length_check', sql`${t.firstDetail} IS NULL OR char_length(${t.firstDetail}) <= 200`),
    check(
      'claim_answer_notices_detail_vocabulary_check',
      sql`${t.detail} IS NULL OR ${t.detail} ~ ${sql.raw(`'${ANSWER_NOTICE_DETAIL_PATTERN}'`)}`,
    ),
    check(
      'claim_answer_notices_first_detail_vocabulary_check',
      sql`${t.firstDetail} IS NULL OR ${t.firstDetail} ~ ${sql.raw(`'${ANSWER_NOTICE_DETAIL_PATTERN}'`)}`,
    ),
  ],
);

export type ClaimAnswerNoticeRow = typeof claimAnswerNotices.$inferSelect;
