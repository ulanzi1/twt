// A field worker's OWN VISIT PLAN — the state table (Story 13.3c; QC2 (a), (b), (d)). PURE: reads no clock, no payload, no I/O.
//
//   (none)   ─ planned ───▶ planned
//   planned  ─ changed ───▶ planned     (a new date in the window, a kind, the expected count — all three sent)
//   planned  ─ completed ─▶ done        (the STORED date on or before the IST day; people met 0–999)
//   planned  ─ cancelled ─▶ cancelled
//
// `done` and `cancelled` are FINAL: any act on them is 409 `field_worker.visit_closed` (0234's guard trigger refuses any update of one).
// A planned visit whose date has passed STAYS `planned` (QC2 (b)) — no sweep, no expiry. `planned` has ⛔ table row: its legality is "the
// stream is empty", checked by the opening projector.

import type { FieldWorkerVisitStatus } from '../schema/field_worker_visit_plans.js';
import type { FieldWorkerVisitEventType } from './visit-plan-events.js';

export {
  FIELD_WORKER_VISIT_KINDS,
  FIELD_WORKER_VISIT_STATUSES,
  type FieldWorkerVisitKind,
  type FieldWorkerVisitStatus,
} from '../schema/field_worker_visit_plans.js';

/** How far ahead a visit may be planned, in IST days (QC2 (a): `today_IST ≤ planned_on ≤ today_IST + 90`). */
export const FIELD_WORKER_VISIT_WINDOW_DAYS = 90;

/** At most this many `planned` visits per worker (QC2 (d)) — the 101st plan is 422 `field_worker.visit_limit`. */
export const FIELD_WORKER_VISIT_PLANNED_CAP = 100;

/** A transition event type (`planned` is the genesis). */
export type FieldWorkerVisitTransitionEventType = Exclude<FieldWorkerVisitEventType, 'field_worker_visit.planned'>;

/** The legal arms — ONE table, the runtime lookup and the documentation matrix. */
export const FIELD_WORKER_VISIT_TRANSITIONS = [
  { from: 'planned', event: 'field_worker_visit.changed', to: 'planned' },
  { from: 'planned', event: 'field_worker_visit.completed', to: 'done' },
  { from: 'planned', event: 'field_worker_visit.cancelled', to: 'cancelled' },
] as const satisfies ReadonlyArray<{
  from: FieldWorkerVisitStatus;
  event: FieldWorkerVisitTransitionEventType;
  to: FieldWorkerVisitStatus;
}>;

/** The target status of `eventType` applied to `status`, or `null` when the pair is not legal (PURE). */
export function nextVisitStatus(status: FieldWorkerVisitStatus, eventType: string): FieldWorkerVisitStatus | null {
  const arm = FIELD_WORKER_VISIT_TRANSITIONS.find((t) => t.from === status && t.event === eventType);
  return arm ? arm.to : null;
}

/** `done` / `cancelled` — nothing more happens to the visit. */
export function isVisitFinal(status: FieldWorkerVisitStatus): boolean {
  return status !== 'planned';
}

/**
 * The plan / change window (PURE): `todayIst ≤ plannedOn ≤ todayIst + FIELD_WORKER_VISIT_WINDOW_DAYS`, both `YYYY-MM-DD` and real dates
 * (the contract and the event schema check that). The IST day comes from the DATABASE (`istToday` — TR9), never this process's clock.
 */
export function isWithinVisitWindow(plannedOn: string, todayIst: string): boolean {
  if (plannedOn < todayIst) return false;
  const last = new Date(`${todayIst}T00:00:00Z`);
  last.setUTCDate(last.getUTCDate() + FIELD_WORKER_VISIT_WINDOW_DAYS);
  return plannedOn <= last.toISOString().slice(0, 10);
}
