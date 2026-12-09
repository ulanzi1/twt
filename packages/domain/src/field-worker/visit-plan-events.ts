// A field worker's OWN VISIT PLAN — the vocabulary (Story 13.3c; decisions `2026-12-06-554` item 11, `2026-12-08-565` C1).
//
// A visit lives on its OWN `events_log` stream (`stream_id = visit_id`, minted by the plan route) with its OWN prefix
// `field_worker_visit.` — ⛔ `field_worker.`: `packages/events/tests/field-worker-registry-coverage.test.ts` pins that prefix to the
// eight LIFECYCLE events, and the worker's readers (`getFieldWorkerStateAt`, `listFieldWorkerEvents`) filter by the worker's stream, so
// a visit event never reaches them (I4). `field_worker_visit_plans` is the projection (visit-plan-project.ts, the only writer).
//
// Every payload is `.strict()` and carries CLOSED FIELDS ONLY (I1): ids, the IST date, one of four kinds, counts 0–999 and (on `planned`)
// the worker's district at planning time. ⛔ A place, a name, a mobile, a code, free text, GPS. The actor is always the worker
// themselves (`field_worker`) — no officer and no system acts on a visit.

import { z } from 'zod';

import { FIELD_WORKER_VISIT_KINDS } from '../schema/field_worker_visit_plans.js';
import { fieldWorkerDistrictSchema, isCalendarDateString } from './events.js';

/** The most people a visit may expect or record (QC2 (a)). */
export const FIELD_WORKER_VISIT_PEOPLE_MAX = 999;

const people = z.number().int().min(0).max(FIELD_WORKER_VISIT_PEOPLE_MAX);
const plannedOn = z.string().refine(isCalendarDateString, 'planned_on must be a real YYYY-MM-DD date');
const common = { actor: z.literal('field_worker'), field_worker_id: z.string().uuid() };

/** `(none) → planned` — the worker plans a visit; the district is COPIED from their `field_workers` row at this moment. */
export const FieldWorkerVisitPlannedPayloadSchema = z
  .object({
    from_status: z.null(),
    to_status: z.literal('planned'),
    ...common,
    planned_on: plannedOn,
    kind: z.enum(FIELD_WORKER_VISIT_KINDS),
    expected_people: people,
    district: fieldWorkerDistrictSchema,
  })
  .strict();

/** `planned → planned` — all three closed fields are sent again (a no-op change is allowed and recorded — QC2 (a)). */
export const FieldWorkerVisitChangedPayloadSchema = z
  .object({
    from_status: z.literal('planned'),
    to_status: z.literal('planned'),
    ...common,
    planned_on: plannedOn,
    kind: z.enum(FIELD_WORKER_VISIT_KINDS),
    expected_people: people,
  })
  .strict();

/** `planned → done` — how many people the worker met. */
export const FieldWorkerVisitCompletedPayloadSchema = z
  .object({
    from_status: z.literal('planned'),
    to_status: z.literal('done'),
    ...common,
    met_people: people,
  })
  .strict();

/** `planned → cancelled`. */
export const FieldWorkerVisitCancelledPayloadSchema = z
  .object({
    from_status: z.literal('planned'),
    to_status: z.literal('cancelled'),
    ...common,
  })
  .strict();

export const FIELD_WORKER_VISIT_EVENT_TYPES = [
  'field_worker_visit.planned',
  'field_worker_visit.changed',
  'field_worker_visit.completed',
  'field_worker_visit.cancelled',
] as const;
export type FieldWorkerVisitEventType = (typeof FIELD_WORKER_VISIT_EVENT_TYPES)[number];

export const FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS = {
  'field_worker_visit.planned': FieldWorkerVisitPlannedPayloadSchema,
  'field_worker_visit.changed': FieldWorkerVisitChangedPayloadSchema,
  'field_worker_visit.completed': FieldWorkerVisitCompletedPayloadSchema,
  'field_worker_visit.cancelled': FieldWorkerVisitCancelledPayloadSchema,
} as const satisfies Record<FieldWorkerVisitEventType, z.ZodTypeAny>;
