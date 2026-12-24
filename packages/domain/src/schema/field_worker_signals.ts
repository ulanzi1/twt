// `field_worker_signals` — the PATTERNS TO CHECK about a field worker's code (Story 13.6, Task 2.1; migration 0246; decision
// `2026-12-24-628` QE1 A, QE5 A, QE12 A, QE13 A).
//
// A pattern is what the hourly sweep NOTICED in how a worker's code is being used — "many people used this worker's code in a short
// time" (`many_signups`) or "few of the people who used it have had their identity checked" (`few_identity_checked`) — and, once an
// officer has looked, what they FOUND. ⭐ It is DETECTION ONLY and NEVER ACTS (the assistive-not-auto-punitive invariant, I1–I3):
//   · it carries the numbers that tripped it and the thresholds in force — ⛔ a recommended action, severity, score, rank (I3);
//   · it is ⛔ a `field_worker.*` event and writes ⛔ `field_workers` (I1);
//   · nothing that decides credit, eligibility or attribution reads it (I2 — `apps/api/tests/unit/field-worker-signals-fence.test.ts`
//     holds the exact list of files that may name this table or its modules);
//   · ⛔ a member id, name, mobile or code text (I5) — integers and instants, plus the reviewer's ENCRYPTED note (QE13 A — the first free
//     text in the field-worker module, a named departure from 13.1 QE12 / I8: the row is ⛔ an event stream, the note is Tier-1
//     ciphertext, and row 13-1e's scrub reaches it — KD2).
// The row's life (I6) is enforced by 0246's guard trigger: opened `open`; `open → reviewed` exactly once; then frozen; ⛔ deleted. The
// CHECK already admits row 13-1e's note scrub (`note_ciphertext = NULL`, `note_scrubbed_at` set) — 13.1e REPLACES the guard to allow it.
// Tenant key `pariwar_id`, composite FK to `field_workers` (I4).

import { sql } from 'drizzle-orm';
import { check, foreignKey, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { piiColumn } from '../encryption/column.js';
import type { FieldWorkerId, PariwarId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';

/** The two patterns (QE1 A). ⚠ LOCKSTEP with 0246's `field_worker_signals_kind_check` and the contracts enum (sync-guarded). */
export const FIELD_WORKER_SIGNAL_KINDS = ['many_signups', 'few_identity_checked'] as const;
export type FieldWorkerSignalKind = (typeof FIELD_WORKER_SIGNAL_KINDS)[number];

/** `open` until an officer reviews it; `reviewed` is FINAL (I6). ⚠ LOCKSTEP with `field_worker_signals_status_check`. */
export const FIELD_WORKER_SIGNAL_STATUSES = ['open', 'reviewed'] as const;
export type FieldWorkerSignalStatus = (typeof FIELD_WORKER_SIGNAL_STATUSES)[number];

/** What the officer found (the screen words in the admin i18n). ⚠ LOCKSTEP with `field_worker_signals_outcome_check`. */
export const FIELD_WORKER_SIGNAL_OUTCOMES = ['has_reason', 'partly_explained', 'concern_confirmed'] as const;
export type FieldWorkerSignalOutcome = (typeof FIELD_WORKER_SIGNAL_OUTCOMES)[number];

/** The reason given with "There is a reason" (optional, one value). ⚠ LOCKSTEP with `field_worker_signals_context_check`. */
export const FIELD_WORKER_SIGNAL_CONTEXTS = ['school_or_campus', 'crowded_area', 'shared_phone', 'other'] as const;
export type FieldWorkerSignalContext = (typeof FIELD_WORKER_SIGNAL_CONTEXTS)[number];

export const fieldWorkerSignals = pgTable(
  'field_worker_signals',
  {
    signalId: uuid('signal_id').primaryKey().defaultRandom(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    kind: text('kind').notNull().$type<FieldWorkerSignalKind>(),
    /** The window the numbers were counted over (instants on the DATABASE clock — TR11). */
    windowFrom: timestamp('window_from', { withTimezone: true, mode: 'date' }).notNull(),
    windowTo: timestamp('window_to', { withTimezone: true, mode: 'date' }).notNull(),
    /** `many_signups`: the captures in the window; `few_identity_checked`: the people counted. */
    observed: integer('observed').notNull(),
    /** `few_identity_checked` only: how many of them had their identity checked (CHECK). */
    checked: integer('checked'),
    /** The thresholds in force when it opened (a snapshot — a later config change rewrites nothing). */
    thresholdCount: integer('threshold_count').notNull(),
    thresholdPercent: integer('threshold_percent'),
    openedAt: timestamp('opened_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    status: text('status').notNull().default('open').$type<FieldWorkerSignalStatus>(),
    // ── The review (I6 — all NULL while open; set once) ──
    reviewedAt: timestamp('reviewed_at', { withTimezone: true, mode: 'date' }),
    reviewedBy: uuid('reviewed_by'),
    /** The reviewer's CURRENT display name at the review (6.11 R5) — ⛔ derived from an email. */
    reviewedByDisplay: text('reviewed_by_display'),
    outcome: text('outcome').$type<FieldWorkerSignalOutcome>(),
    context: text('context').$type<FieldWorkerSignalContext>(),
    /** The reviewer's note — Tier-1 ciphertext (`field_worker` class), sealed in the API before the write (TR14). */
    noteCiphertext: piiColumn(1, 'field_worker')('note_ciphertext'),
    /** Set by row 13-1e's eight-year scrub ONLY (KD2) — this story's guard refuses it. */
    noteScrubbedAt: timestamp('note_scrubbed_at', { withTimezone: true, mode: 'date' }),
  },
  (t) => [
    foreignKey({
      name: 'field_worker_signals_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    check('field_worker_signals_kind_check', sql`${t.kind} IN ('many_signups', 'few_identity_checked')`),
    check('field_worker_signals_status_check', sql`${t.status} IN ('open', 'reviewed')`),
    check('field_worker_signals_outcome_check', sql`${t.outcome} IS NULL OR ${t.outcome} IN ('has_reason', 'partly_explained', 'concern_confirmed')`),
    check(
      'field_worker_signals_context_check',
      sql`${t.context} IS NULL OR (${t.context} IN ('school_or_campus', 'crowded_area', 'shared_phone', 'other') AND ${t.outcome} = 'has_reason')`,
    ),
    check('field_worker_signals_window_check', sql`${t.windowFrom} < ${t.windowTo}`),
    check(
      'field_worker_signals_counts_check',
      sql`${t.observed} >= 0 AND ${t.thresholdCount} > 0 AND (${t.checked} IS NULL OR ${t.checked} BETWEEN 0 AND ${t.observed}) AND (${t.thresholdPercent} IS NULL OR ${t.thresholdPercent} BETWEEN 1 AND 99)`,
    ),
    check(
      'field_worker_signals_kind_columns',
      sql`((${t.kind} = 'few_identity_checked') = (${t.checked} IS NOT NULL)) AND ((${t.kind} = 'few_identity_checked') = (${t.thresholdPercent} IS NOT NULL))`,
    ),
    check(
      'field_worker_signals_review_shape',
      sql`(${t.status} = 'open' AND ${t.reviewedAt} IS NULL AND ${t.reviewedBy} IS NULL AND ${t.reviewedByDisplay} IS NULL AND ${t.outcome} IS NULL AND ${t.context} IS NULL AND ${t.noteCiphertext} IS NULL AND ${t.noteScrubbedAt} IS NULL) OR (${t.status} = 'reviewed' AND ${t.reviewedAt} IS NOT NULL AND ${t.reviewedBy} IS NOT NULL AND ${t.reviewedByDisplay} IS NOT NULL AND ${t.outcome} IS NOT NULL AND ((${t.noteCiphertext} IS NULL) <> (${t.noteScrubbedAt} IS NULL)))`,
    ),
    check('field_worker_signals_reviewed_by_display_nonblank', sql`${t.reviewedByDisplay} IS NULL OR length(btrim(${t.reviewedByDisplay})) > 0`),
    uniqueIndex('field_worker_signals_one_open_uq').on(t.pariwarId, t.fieldWorkerId, t.kind).where(sql`${t.status} = 'open'`),
    index('field_worker_signals_queue_idx').on(t.pariwarId, t.status, t.openedAt.desc(), t.signalId.desc()),
    index('field_worker_signals_worker_idx').on(t.pariwarId, t.fieldWorkerId, t.kind, t.reviewedAt),
  ],
);

export type FieldWorkerSignalRow = typeof fieldWorkerSignals.$inferSelect;
