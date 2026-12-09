// `field_worker_visit_plans` — Story 13.3c (decisions `2026-12-06-554` item 11, `2026-12-08-565` C1 / QC2, `2026-12-08-566` C7). A
// field worker plans their OWN visits — a date in the next 90 days, a kind, how many people they expect — changes them, marks them done
// (with how many people they met) or cancels them. Nobody but the worker reads what a plan holds (I8).
//
// The PROJECTION of the visit's OWN event stream (`events_log.stream_id = visit_id`, events `field_worker_visit.*`) — written ONLY by
// `field-worker/visit-plan-project.ts` under `app.field_worker_visit_writer = 'on'` (migration 0234's guard trigger refuses every other
// write, any change to a final row and any identity change). Hand-authored migration 0234; ⛔ `db:generate`. Kinds and statuses are
// TEXT with CHECKs (⛔ pg enums). ⭐ CLOSED FIELDS ONLY (I1): ⛔ a place, a name, free text, GPS, an audit id.

import { sql } from 'drizzle-orm';
import { bigint, check, date, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

import type { FieldWorkerId, FieldWorkerVisitId, PariwarId } from '../ids/index.js';
import { fieldWorkers } from './field_workers.js';

/**
 * The four kinds (`-554` item 11, the parent QE7 (A) table). ⚠ LOCKSTEP with 0234's `field_worker_visit_plans_kind_check` (the live
 * policy spec pins it) and RE-DECLARED in `@twt/contracts` (`FieldWorkerVisitKind` — the bundle boundary) with a sync test.
 */
export const FIELD_WORKER_VISIT_KINDS = ['school_visit', 'teacher_meetup', 'union_hall', 'other'] as const;
export type FieldWorkerVisitKind = (typeof FIELD_WORKER_VISIT_KINDS)[number];

/** ⚠ LOCKSTEP with 0234's `field_worker_visit_plans_status_check`. `planned` is open; `done` / `cancelled` are FINAL. */
export const FIELD_WORKER_VISIT_STATUSES = ['planned', 'done', 'cancelled'] as const;
export type FieldWorkerVisitStatus = (typeof FIELD_WORKER_VISIT_STATUSES)[number];

export const fieldWorkerVisitPlans = pgTable(
  'field_worker_visit_plans',
  {
    /** Server-minted in the plan route; also the visit's `events_log` stream id (C1). */
    visitId: uuid('visit_id').primaryKey().$type<FieldWorkerVisitId>(),
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),
    fieldWorkerId: uuid('field_worker_id').notNull().$type<FieldWorkerId>(),
    /** The IST calendar day of the visit (`YYYY-MM-DD`). */
    plannedOn: date('planned_on', { mode: 'string' }).notNull(),
    kind: text('kind').notNull().$type<FieldWorkerVisitKind>(),
    /** The worker's `field_workers.district` AT PLANNING TIME, copied — ⛔ where the visit is; a later move changes no plan. */
    district: text('district').notNull(),
    expectedPeople: integer('expected_people').notNull(),
    status: text('status').notNull().$type<FieldWorkerVisitStatus>(),
    /** Set IFF `done` (CHECK). */
    metPeople: integer('met_people'),
    stateEventVersion: bigint('state_event_version', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    unique('field_worker_visit_plans_pariwar_visit_uq').on(t.pariwarId, t.visitId),
    foreignKey({
      name: 'field_worker_visit_plans_worker_fk',
      columns: [t.pariwarId, t.fieldWorkerId],
      foreignColumns: [fieldWorkers.pariwarId, fieldWorkers.fieldWorkerId],
    }).onDelete('no action'),
    check('field_worker_visit_plans_kind_check', sql`${t.kind} IN ('school_visit', 'teacher_meetup', 'union_hall', 'other')`),
    check('field_worker_visit_plans_status_check', sql`${t.status} IN ('planned', 'done', 'cancelled')`),
    check('field_worker_visit_plans_expected_people_check', sql`${t.expectedPeople} BETWEEN 0 AND 999`),
    check('field_worker_visit_plans_met_people_check', sql`${t.metPeople} IS NULL OR ${t.metPeople} BETWEEN 0 AND 999`),
    check('field_worker_visit_plans_met_people_pair', sql`(${t.status} = 'done') = (${t.metPeople} IS NOT NULL)`),
    check('field_worker_visit_plans_district_nonblank', sql`length(btrim(${t.district})) > 0`),
    index('field_worker_visit_plans_worker_status_idx').on(t.pariwarId, t.fieldWorkerId, t.status, t.plannedOn, t.visitId),
  ],
);

export type FieldWorkerVisitPlanRow = typeof fieldWorkerVisitPlans.$inferSelect;
