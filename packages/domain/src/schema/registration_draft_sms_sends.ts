// `registration_draft_sms_sends` — the OUTBOX of the one text a person gets when a field worker starts a registration for them (Story 13.9,
// Task 1; `2026-11-27-522` D2 A; I9). Migration 0265, on 0202's shape (`field_worker_code_sms_sends`): at most once — a row is claimed
// (committed) BEFORE the gateway call and goes back to `due` only after a definite no.
//
// ⛔ FK on `draft_id`: a draft is really deleted, and its text's delivery report must still find this row (TR7). ⛔ `skipped_not_active`: this
// sweep does not look at the worker's state (QE9, TR20). It is also the daily cap's count (QE7). PII: ⛔ name, ⛔ mobile, ⛔ hash.

import { sql } from 'drizzle-orm';
import { check, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import type { FieldWorkerId, PariwarId, RegistrationDraftId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';

/** ⚠ LOCKSTEP with 0265's `registration_draft_sms_sends_outcome_check`. `skipped_draft_gone`: the draft was gone, decided or stopped. */
export const REGISTRATION_DRAFT_SMS_OUTCOMES = [
  'due',
  'attempting',
  'accepted',
  'rejected_invalid_number',
  'rejected_unreachable',
  'skipped_draft_gone',
  'error',
] as const;
export type RegistrationDraftSmsOutcome = (typeof REGISTRATION_DRAFT_SMS_OUTCOMES)[number];

/** ⚠ LOCKSTEP with 0265's `registration_draft_sms_sends_locale_check`. */
export const REGISTRATION_DRAFT_SMS_LOCALES = ['hi', 'en'] as const;
export type RegistrationDraftSmsLocale = (typeof REGISTRATION_DRAFT_SMS_LOCALES)[number];

/**
 * The GRAMMAR of `detail` (0202's, with `name_too_long` and `no_worker` for `no_code`): it bars a run of six digits, so a mobile cannot rest
 * here as one run. ⚠ LOCKSTEP with `registration_draft_sms_sends_detail_vocabulary_check`. ⛔ Backslashes (a JS `RegExp` and a PG ARE).
 */
export const REGISTRATION_DRAFT_SMS_DETAIL_PATTERN =
  '^(?!.*[0-9]{6})(exhausted:(expired|attempts|outcome_unknown(:(api_unavailable|unknown):[A-Za-z0-9_.-]{1,64})?)|config:[A-Za-z0-9_.-]{1,64}|config_unavailable:secret_manager|name_too_long|no_worker|identity_unreadable:(envelope|key_rejected|authentication)|api_unavailable:(kms|audit|db)|(rate_limited|invalid_number|carrier_reject|auth|dlt_template_not_approved|unknown):[A-Za-z0-9_.-]{1,64})$';

export const registrationDraftSmsSends = pgTable(
  'registration_draft_sms_sends',
  {
    /** The CRQID's row id (kind `rd`). */
    sendId: uuid('send_id').defaultRandom().primaryKey(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    draftId: uuid('draft_id').notNull().$type<RegistrationDraftId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    /** The `registration_draft.started` audit line. */
    startedAuditId: uuid('started_audit_id').notNull(),
    outcome: text('outcome').notNull().default('due').$type<RegistrationDraftSmsOutcome>(),
    detail: text('detail'),
    providerMessageId: text('provider_message_id'),
    claimToken: text('claim_token'),
    locale: text('locale').$type<RegistrationDraftSmsLocale>(),
    attemptCount: integer('attempt_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    unique('registration_draft_sms_sends_draft_uq').on(t.draftId),
    foreignKey({
      name: 'registration_draft_sms_sends_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    index('registration_draft_sms_sends_open_idx').on(t.updatedAt, t.sendId).where(sql`"outcome" IN ('due', 'attempting')`),
    index('registration_draft_sms_sends_worker_idx').on(t.pariwarId, t.fieldWorkerId, t.createdAt),
    check(
      'registration_draft_sms_sends_outcome_check',
      sql`${t.outcome} IN ('due', 'attempting', 'accepted', 'rejected_invalid_number', 'rejected_unreachable', 'skipped_draft_gone', 'error')`,
    ),
    check('registration_draft_sms_sends_locale_check', sql`${t.locale} IN ('hi', 'en')`),
    check('registration_draft_sms_sends_attempt_count_check', sql`${t.attemptCount} >= 0`),
    check('registration_draft_sms_sends_claim_token_check', sql`${t.claimToken} IS NULL OR char_length(${t.claimToken}) BETWEEN 1 AND 200`),
    check('registration_draft_sms_sends_attempting_token_check', sql`${t.outcome} <> 'attempting' OR ${t.claimToken} IS NOT NULL`),
    check('registration_draft_sms_sends_accepted_provider_id_check', sql`${t.outcome} <> 'accepted' OR ${t.providerMessageId} IS NOT NULL`),
    check('registration_draft_sms_sends_detail_length_check', sql`${t.detail} IS NULL OR char_length(${t.detail}) <= 200`),
    check(
      'registration_draft_sms_sends_detail_vocabulary_check',
      sql`${t.detail} IS NULL OR ${t.detail} ~ ${sql.raw(`'${REGISTRATION_DRAFT_SMS_DETAIL_PATTERN}'`)}`,
    ),
  ],
);

export type RegistrationDraftSmsSendRow = typeof registrationDraftSmsSends.$inferSelect;
