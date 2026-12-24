// `fraud_ban_pariwar_admin_emails` — the email that tells ANOTHER Pariwar a fraud register ban ended a membership there (Story 6.22d,
// AC10; migration 0243; DL10 A — `2026-12-23-622`; the Panel's `2026-12-24-623` Q6 A: "every Pariwar Admin of another affected Pariwar
// is emailed and sees who and when, ⛔ why"; ADR-0052).
//
// ⭐ THE SAME SHAPE AS `memorial_takedown_approver_emails` (0187 — states, CHECKs, the finished-row trigger, the column grants), keyed
// `(pariwar_id, ban_id, recipient_user_id)` NULLS NOT DISTINCT: ONE row per (told Pariwar, ban, Pariwar Admin), EVER; ONE `no_target`
// row (recipient NULL) when that Pariwar has ⛔ Pariwar Admin who can be emailed. `pariwar_id` is the Pariwar being TOLD (⛔ the ban's
// origin). ⚠ ONE departure (0243's header): the rows are written by the IMPOSING transaction, so a row starts `due` and the sweep's
// claim moves it on; `skipped` (0206's) = the recipient was ⛔ longer eligible at that first claim, nothing tried. What is KNOWN, ⛔
// never `delivered`.
// PII: ⛔ no address, ⛔ no name, ⛔ no reason — ids only; `detail` is a fixed vocabulary. TENANT-ISOLATED; RLS inline in 0243 (0241's
// convention). Grants `twt_app` ONLY (the production jobs login is roster Row 26's).

import { sql } from 'drizzle-orm';
import { boolean, check, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import type { FraudRegisterBanId, PariwarId, UserId } from '../ids/index.js';
import { fraudRegisterBans } from './fraud_register_bans.js';
import { users } from './users.js';

/** What is KNOWN about one (told Pariwar, ban, recipient) email. ⚠ LOCKSTEP with 0243's outcome CHECK. */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES = ['due', 'attempting', 'accepted', 'rejected', 'skipped', 'no_target', 'error'] as const;
export type FraudBanPariwarAdminEmailOutcome = (typeof FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES)[number];

/**
 * ⭐ THE `detail` / `first_detail` GRAMMAR — exactly what `fraudBanPariwarAdminEmailDetail` builds (⛔ no `@`, ⛔ no space, ⛔ no free
 * text). ⚠ LOCKSTEP with 0243's two `*_vocabulary_check` CHECKs (a spec pins the catalog's pattern to this string).
 */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN =
  '^(no_pariwar_admin|skipped:not_eligible|(transient|held):[A-Za-z0-9_.]{1,64}|rejected:[0-9]{1,3}:[A-Za-z0-9_.]{1,64}|error:(no_address|invalid_address)|exhausted:(attempting_three_days|recheck_not_eligible))$';

export const fraudBanPariwarAdminEmails = pgTable(
  'fraud_ban_pariwar_admin_emails',
  {
    noticeId: uuid('notice_id').defaultRandom().primaryKey(),
    /** The Pariwar being TOLD — ⛔ the ban's origin. */
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    banId: uuid('ban_id').notNull().$type<FraudRegisterBanId>(),
    /** The Pariwar Admin emailed — NULL only on the `no_target` row. ⛔ Never an address. */
    recipientUserId: uuid('recipient_user_id')
      .$type<UserId>()
      .references(() => users.id),
    outcome: text('outcome').notNull().$type<FraudBanPariwarAdminEmailOutcome>(),
    providerMessageId: text('provider_message_id'),
    /** A FIXED vocabulary (`fraudBanPariwarAdminEmailDetail`) — ⛔ never provider message text (it can echo the address). */
    detail: text('detail'),
    firstDetail: text('first_detail'),
    attemptCount: integer('attempt_count').notNull().default(1),
    mayHaveSent: boolean('may_have_sent').notNull().default(false),
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'date' }),
    claimedByJob: text('claimed_by_job'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    agingSince: timestamp('aging_since', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
    parkedAt: timestamp('parked_at', { withTimezone: true, mode: 'date' }),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().default(sql`clock_timestamp()`),
  },
  (t) => [
    // ON DELETE CASCADE — the `claims` → bans teardown stays whole (0243's header).
    foreignKey({
      name: 'fraud_ban_pariwar_admin_emails_ban_fk',
      columns: [t.banId],
      foreignColumns: [fraudRegisterBans.banId],
    }).onDelete('cascade'),
    // ⚠ A UNIQUE CONSTRAINT with NULLS NOT DISTINCT — else the NULL-recipient `no_target` row would not be once-ever.
    unique('fraud_ban_pariwar_admin_emails_pariwar_ban_recipient_uq').on(t.pariwarId, t.banId, t.recipientUserId).nullsNotDistinct(),
    index('fraud_ban_pariwar_admin_emails_ban_idx').on(t.banId),
    index('fraud_ban_pariwar_admin_emails_due_idx').on(t.createdAt).where(sql`"outcome" = 'due'`),
    index('fraud_ban_pariwar_admin_emails_attempting_idx').on(t.agingSince, t.claimedAt).where(sql`"outcome" = 'attempting'`),
    check(
      'fraud_ban_pariwar_admin_emails_outcome_check',
      sql`${t.outcome} IN ('due', 'attempting', 'accepted', 'rejected', 'skipped', 'no_target', 'error')`,
    ),
    check('fraud_ban_pariwar_admin_emails_no_target_recipient_check', sql`(${t.recipientUserId} IS NULL) = (${t.outcome} = 'no_target')`),
    check(
      'fraud_ban_pariwar_admin_emails_no_target_detail_check',
      sql`(${t.outcome} = 'no_target') = (${t.detail} IS NOT NULL AND ${t.detail} = 'no_pariwar_admin')`,
    ),
    check(
      'fraud_ban_pariwar_admin_emails_skipped_detail_check',
      sql`(${t.outcome} = 'skipped') = (${t.detail} IS NOT NULL AND ${t.detail} LIKE 'skipped:%')`,
    ),
    check(
      'fraud_ban_pariwar_admin_emails_due_unclaimed_check',
      sql`${t.outcome} <> 'due' OR (${t.claimedAt} IS NULL AND ${t.claimedByJob} IS NULL AND ${t.detail} IS NULL AND ${t.firstDetail} IS NULL AND NOT ${t.mayHaveSent})`,
    ),
    // CR2-P6 — a send outcome is only ever reached from a claim.
    check(
      'fraud_ban_pariwar_admin_emails_sent_outcome_claimed_check',
      sql`${t.outcome} NOT IN ('accepted', 'rejected', 'error') OR ${t.claimedByJob} IS NOT NULL`,
    ),
    check('fraud_ban_pariwar_admin_emails_attempt_count_check', sql`${t.attemptCount} >= 1`),
    check(
      'fraud_ban_pariwar_admin_emails_attempting_claimed_check',
      sql`${t.outcome} <> 'attempting' OR (${t.claimedAt} IS NOT NULL AND ${t.claimedByJob} IS NOT NULL)`,
    ),
    check('fraud_ban_pariwar_admin_emails_detail_length_check', sql`${t.detail} IS NULL OR char_length(${t.detail}) <= 200`),
    check('fraud_ban_pariwar_admin_emails_first_detail_length_check', sql`${t.firstDetail} IS NULL OR char_length(${t.firstDetail}) <= 200`),
    // 0243 — the vocabulary (+ a BEFORE UPDATE trigger freezing a finished row; ⛔ expressible here).
    check(
      'fraud_ban_pariwar_admin_emails_detail_vocabulary_check',
      sql`${t.detail} IS NULL OR ${t.detail} ~ ${sql.raw(`'${FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN}'`)}`,
    ),
    check(
      'fraud_ban_pariwar_admin_emails_first_detail_vocabulary_check',
      sql`${t.firstDetail} IS NULL OR ${t.firstDetail} ~ ${sql.raw(`'${FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN}'`)}`,
    ),
    check(
      'fraud_ban_pariwar_admin_emails_parked_check',
      sql`${t.outcome} <> 'attempting' OR ((${t.claimedByJob} = 'sweep:held') = (${t.parkedAt} IS NOT NULL))`,
    ),
  ],
);

export type FraudBanPariwarAdminEmailRow = typeof fraudBanPariwarAdminEmails.$inferSelect;
