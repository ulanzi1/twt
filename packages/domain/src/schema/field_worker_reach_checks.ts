// `field_worker_reach_checks` — "CANNOT REACH THIS PERSON": a field worker's ask about one of their own people, and the officer's answer
// (Story 13.6a, Task 1; migration 0271; decisions `2026-12-29-721` QE3 A / QE4 A, `2026-12-29-722`).
//
// One row per ask: which worker, which line of theirs (`member_attribution`), and one of three closed answers. ⭐ It NEVER ACTS (I1) and
// nothing that decides credit, pay, cover or eligibility reads it (I2 — `apps/api/tests/unit/field-worker-reach-checks-fence.test.ts` holds
// the exact list of files that may name this table or its modules). ⛔ A member id, name, mobile, code or free text (I5).
// The row's life (I6) is 0271's guard trigger: born `open`; then exactly one of `withdrawn` (the worker took it back) or `checked` (an
// officer answered); then frozen; ⛔ deleted. Every stamp is `clock_timestamp()`, ⛔ `now()` (F15).
// Tenant key `pariwar_id`, two composite FKs.

import { sql } from 'drizzle-orm';
import { check, foreignKey, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import type { FieldWorkerId, MemberAttributionId, PariwarId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';
import { memberAttribution } from './member_attribution.js';

/** `open` until the worker takes it back or an officer answers; both are FINAL (I6). ⚠ LOCKSTEP with 0271's status CHECK. */
export const FIELD_WORKER_REACH_CHECK_STATUSES = ['open', 'withdrawn', 'checked'] as const;
export type FieldWorkerReachCheckStatus = (typeof FIELD_WORKER_REACH_CHECK_STATUSES)[number];

/** What the officer records (QE4 A). ⚠ LOCKSTEP with 0271's outcome CHECK and the contracts enum (sync-guarded). */
export const FIELD_WORKER_REACH_CHECK_OUTCOMES = ['reached', 'not_reached', 'closed_other'] as const;
export type FieldWorkerReachCheckOutcome = (typeof FIELD_WORKER_REACH_CHECK_OUTCOMES)[number];

export const fieldWorkerReachChecks = pgTable(
  'field_worker_reach_checks',
  {
    checkId: uuid('check_id').primaryKey().defaultRandom(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    attributionId: uuid('attribution_id').notNull().$type<MemberAttributionId>(),
    status: text('status').notNull().default('open').$type<FieldWorkerReachCheckStatus>(),
    askedAt: timestamp('asked_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .default(sql`clock_timestamp()`),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true, mode: 'date' }),
    // ── The officer's answer (all NULL unless `checked`) ──
    checkedAt: timestamp('checked_at', { withTimezone: true, mode: 'date' }),
    checkedBy: uuid('checked_by'),
    /** The officer's CURRENT display name at the answer (6.11 R5) — ⛔ derived from an email. */
    checkedByDisplay: text('checked_by_display'),
    outcome: text('outcome').$type<FieldWorkerReachCheckOutcome>(),
  },
  (t) => [
    foreignKey({
      name: 'field_worker_reach_checks_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    foreignKey({
      name: 'field_worker_reach_checks_attribution_fk',
      columns: [t.pariwarId, t.attributionId],
      foreignColumns: [memberAttribution.pariwarId, memberAttribution.attributionId],
    }).onDelete('no action'),
    check('field_worker_reach_checks_status_check', sql`${t.status} IN ('open', 'withdrawn', 'checked')`),
    check('field_worker_reach_checks_outcome_check', sql`${t.outcome} IS NULL OR ${t.outcome} IN ('reached', 'not_reached', 'closed_other')`),
    check(
      'field_worker_reach_checks_status_shape',
      sql`(${t.status} = 'open' AND ${t.withdrawnAt} IS NULL AND ${t.checkedAt} IS NULL AND ${t.checkedBy} IS NULL AND ${t.checkedByDisplay} IS NULL AND ${t.outcome} IS NULL) OR (${t.status} = 'withdrawn' AND ${t.withdrawnAt} IS NOT NULL AND ${t.checkedAt} IS NULL AND ${t.checkedBy} IS NULL AND ${t.checkedByDisplay} IS NULL AND ${t.outcome} IS NULL) OR (${t.status} = 'checked' AND ${t.withdrawnAt} IS NULL AND ${t.checkedAt} IS NOT NULL AND ${t.checkedBy} IS NOT NULL AND ${t.checkedByDisplay} IS NOT NULL AND ${t.outcome} IS NOT NULL)`,
    ),
    check('field_worker_reach_checks_checked_by_display_nonblank', sql`${t.checkedByDisplay} IS NULL OR length(btrim(${t.checkedByDisplay})) > 0`),
    uniqueIndex('field_worker_reach_checks_one_open_uq').on(t.pariwarId, t.attributionId).where(sql`${t.status} = 'open'`),
    index('field_worker_reach_checks_queue_idx').on(t.pariwarId, t.status, t.askedAt.desc(), t.checkId.desc()),
    index('field_worker_reach_checks_attribution_idx').on(t.pariwarId, t.attributionId, t.askedAt.desc()),
  ],
);

export type FieldWorkerReachCheckRow = typeof fieldWorkerReachChecks.$inferSelect;
