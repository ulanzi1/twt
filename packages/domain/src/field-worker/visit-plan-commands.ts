// A field worker's OWN VISIT PLAN — the commands (Story 13.3c; I3, C5, QC2 (a), (d), (e)), split so the writer cannot run unchecked.
//
// ⭐ CHECK, then APPLY (I3's order — refuse BEFORE the audit wrapper, TR21):
//   `checkVisitAct(client, scope, input)` runs ON THE WRITE TRANSACTION, before the route's `withCompensatingAudit`:
//     (1) `lockFieldWorkerRow` (`SELECT … FOR UPDATE` — the worker FIRST) + `mayPlanVisits` on the LOCKED state → `FieldWorkerVisitPlannerNotActiveError`
//         (403 `field_worker.not_active` — the guard's transaction has committed by now, C5);
//     (2) change / complete / cancel: the visit read scoped by worker, AFTER the lock (`FOR UPDATE` — the visit SECOND) → `…NotFoundError`;
//     (3) its status → `…ClosedError` (two racing acts SERIALISE on the worker lock; the second reads the visit after the first's COMMIT);
//     (4) the IST day (`istToday`, the DB's clock — TR9): the window on plan / change, the stored date on complete → `…InvalidError`;
//     (5) plan: the cap of `planned` visits → `…LimitError`.
//   It returns an OPAQUE `CheckedVisitAct` — a token only this module can make, holding nothing a caller can read. The lock is held
//   until the route's COMMIT, so nothing it checked can change before the APPLY.
//   `planVisit` / `changeVisit` / `completeVisit` / `cancelVisit` take that token (and the worker's user id) and run the projector ONLY.
//   A token is used ONCE, on the SAME client that checked it, for the SAME act.
// ⛔ A date, a kind or a count in any error, log or audit field (I6).

import type pg from 'pg';

import type { FieldWorkerId, FieldWorkerVisitId, PariwarId } from '../ids/index.js';
import type { FieldWorkerVisitKind } from '../schema/field_worker_visit_plans.js';
import { istToday, lockFieldWorkerRow } from './commands.js';
import {
  FieldWorkerVisitClosedError,
  FieldWorkerVisitInvalidError,
  FieldWorkerVisitLimitError,
  FieldWorkerVisitNotFoundError,
  FieldWorkerVisitPlannerNotActiveError,
} from './errors.js';
import { mayPlanVisits } from './state.js';
import { projectVisitPlanned, projectVisitTransition, type FieldWorkerVisitView, type VisitLockedRow } from './visit-plan-project.js';
import { FIELD_WORKER_VISIT_PLANNED_CAP, isWithinVisitWindow } from './visit-plan-state.js';

/** The four acts a worker makes on their own visits. */
export type VisitAct = 'plan' | 'change' | 'complete' | 'cancel';

/** What each act's check is given — the closed fields from the strict contract, and the visit id (minted by the route for `plan`). */
export type CheckVisitActInput =
  | { readonly act: 'plan'; readonly visitId: FieldWorkerVisitId; readonly plannedOn: string; readonly kind: FieldWorkerVisitKind; readonly expectedPeople: number }
  | { readonly act: 'change'; readonly visitId: FieldWorkerVisitId; readonly plannedOn: string; readonly kind: FieldWorkerVisitKind; readonly expectedPeople: number }
  | { readonly act: 'complete'; readonly visitId: FieldWorkerVisitId; readonly metPeople: number }
  | { readonly act: 'cancel'; readonly visitId: FieldWorkerVisitId };

declare const checkedVisitActBrand: unique symbol;

/**
 * The OPAQUE result of `checkVisitAct` for act `A` — no readable field; only this module mints one (its brand symbol is not exported).
 * ⛔ Construct one any other way: the APPLY functions refuse a token they did not mint.
 */
export interface CheckedVisitAct<A extends VisitAct = VisitAct> {
  readonly [checkedVisitActBrand]: A;
}

interface CheckedData {
  readonly client: pg.PoolClient;
  readonly pariwarId: PariwarId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly input: CheckVisitActInput;
  /** The worker's district under the lock — copied into a NEW visit only. */
  readonly district: string;
  /** The locked visit (change / complete / cancel). */
  readonly visit: VisitLockedRow | null;
}

/** Module-private: token → what was checked. A token absent here was not minted by `checkVisitAct` (or was already used). */
const minted = new WeakMap<object, CheckedData>();

/** A token that this module did not mint, was already used, or is presented for another act or on another client — a caller bug. */
export class FieldWorkerVisitTokenInvalidError extends Error {
  public readonly name = 'FieldWorkerVisitTokenInvalidError';
  public constructor(reason: string) {
    super(`visit act token refused: ${reason}`);
  }
}

interface VisitLockedRaw {
  visit_id: string;
  field_worker_id: string;
  planned_on: string;
  kind: FieldWorkerVisitKind;
  expected_people: number;
  status: VisitLockedRow['status'];
  met_people: number | null;
  state_event_version: string;
}

/** The visit's `SELECT … FOR UPDATE`, scoped by Pariwar AND worker (I2) — run only AFTER the worker's lock (I3). */
async function lockVisitRow(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  fieldWorkerId: FieldWorkerId,
  visitId: FieldWorkerVisitId,
): Promise<VisitLockedRow | null> {
  const res = await client.query<VisitLockedRaw>(
    `SELECT visit_id, field_worker_id, planned_on::text AS planned_on, kind, expected_people, status, met_people, state_event_version
       FROM field_worker_visit_plans
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND visit_id = $3
      FOR UPDATE`,
    [pariwarId, fieldWorkerId, visitId],
  );
  const r = res.rows[0];
  if (r === undefined) return null;
  return {
    visitId: r.visit_id as FieldWorkerVisitId,
    fieldWorkerId: r.field_worker_id,
    plannedOn: r.planned_on,
    kind: r.kind,
    expectedPeople: Number(r.expected_people),
    status: r.status,
    metPeople: r.met_people === null ? null : Number(r.met_people),
    stateEventVersion: Number(r.state_event_version),
  };
}

/**
 * I3 — every refusal of a visit act, in order, on the WRITE transaction, BEFORE any audit line. Returns the opaque token the APPLY
 * function needs. Takes the worker's row lock (held to the caller's COMMIT).
 *
 * DELIBERATE (I3's accepted residual; code review 2026-12-09): check (1) reads `field_workers.current_state` only. A `users.status`
 * deactivated between the session guard and this write is NOT re-checked here; the guard's own check (`field-worker-session-guard.ts`)
 * refuses the NEXT request. Re-examine if a worker's `users` row can be deactivated without a lifecycle event moving
 * `current_state`, or if the guard stops checking `users.status` on every request.
 * @throws FieldWorkerVisitPlannerNotActiveError, FieldWorkerVisitNotFoundError, FieldWorkerVisitClosedError,
 *   FieldWorkerVisitInvalidError, FieldWorkerVisitLimitError.
 */
export async function checkVisitAct<I extends CheckVisitActInput>(
  client: pg.PoolClient,
  scope: { readonly pariwarId: PariwarId; readonly fieldWorkerId: FieldWorkerId },
  input: I,
): Promise<CheckedVisitAct<I['act']>> {
  const { pariwarId, fieldWorkerId } = scope;
  // (1) The worker FIRST, under the lock; their state now, not the guard's.
  const worker = await lockFieldWorkerRow(client, pariwarId, fieldWorkerId);
  if (worker === null || !mayPlanVisits(worker.currentState)) throw new FieldWorkerVisitPlannerNotActiveError(fieldWorkerId);

  // (2) + (3) The visit SECOND, scoped by worker — existence before status (a foreign id is 404, never "closed").
  let visit: VisitLockedRow | null = null;
  if (input.act !== 'plan') {
    visit = await lockVisitRow(client, pariwarId, fieldWorkerId, input.visitId);
    if (visit === null) throw new FieldWorkerVisitNotFoundError(input.visitId);
    if (visit.status !== 'planned') throw new FieldWorkerVisitClosedError(input.visitId);
  }

  // (4) The IST day of the DATABASE (TR9).
  const today = await istToday(client);
  if ((input.act === 'plan' || input.act === 'change') && !isWithinVisitWindow(input.plannedOn, today)) {
    throw new FieldWorkerVisitInvalidError('outside_window');
  }
  if (input.act === 'complete' && visit !== null && visit.plannedOn > today) throw new FieldWorkerVisitInvalidError('before_planned_date');

  // (5) The cap, counted under the worker lock (two plans of one worker serialise on it).
  if (input.act === 'plan') {
    const held = await client.query<{ n: string }>(
      `SELECT count(*) AS n FROM field_worker_visit_plans WHERE pariwar_id = $1 AND field_worker_id = $2 AND status = 'planned'`,
      [pariwarId, fieldWorkerId],
    );
    if (Number(held.rows[0]?.n ?? 0) >= FIELD_WORKER_VISIT_PLANNED_CAP) throw new FieldWorkerVisitLimitError(FIELD_WORKER_VISIT_PLANNED_CAP);
  }

  const token = Object.freeze({}) as CheckedVisitAct<I['act']>;
  minted.set(token, { client, pariwarId, fieldWorkerId, input, district: worker.district, visit });
  return token;
}

/** Take a token ONCE: it must be ours, unused, for `act`, on `client`. */
function take(token: CheckedVisitAct, act: VisitAct, client: pg.PoolClient): CheckedData {
  const data = minted.get(token as object);
  if (data === undefined) throw new FieldWorkerVisitTokenInvalidError('not minted by checkVisitAct, or already used');
  if (data.input.act !== act) throw new FieldWorkerVisitTokenInvalidError(`checked for ${data.input.act}, applied as ${act}`);
  if (data.client !== client) throw new FieldWorkerVisitTokenInvalidError('applied on another client than the one checked');
  minted.delete(token as object);
  return data;
}

/** `field_worker_visit.planned` — a new visit, the district copied from the locked worker row. */
export async function planVisit(client: pg.PoolClient, token: CheckedVisitAct<'plan'>, i: { readonly actorId: string }): Promise<FieldWorkerVisitView> {
  const d = take(token, 'plan', client);
  const input = d.input as Extract<CheckVisitActInput, { act: 'plan' }>;
  return projectVisitPlanned(client, {
    pariwarId: d.pariwarId,
    visitId: input.visitId,
    actorId: i.actorId,
    payload: {
      from_status: null,
      to_status: 'planned',
      actor: 'field_worker',
      field_worker_id: d.fieldWorkerId,
      planned_on: input.plannedOn,
      kind: input.kind,
      expected_people: input.expectedPeople,
      district: d.district,
    },
  });
}

/** `field_worker_visit.changed` — the new date (checked in the window), kind and expected count. */
export async function changeVisit(client: pg.PoolClient, token: CheckedVisitAct<'change'>, i: { readonly actorId: string }): Promise<FieldWorkerVisitView> {
  const d = take(token, 'change', client);
  const input = d.input as Extract<CheckVisitActInput, { act: 'change' }>;
  return projectVisitTransition(client, {
    pariwarId: d.pariwarId,
    eventType: 'field_worker_visit.changed',
    actorId: i.actorId,
    lockedRow: d.visit!,
    payload: {
      from_status: 'planned',
      to_status: 'planned',
      actor: 'field_worker',
      field_worker_id: d.fieldWorkerId,
      planned_on: input.plannedOn,
      kind: input.kind,
      expected_people: input.expectedPeople,
    },
  });
}

/** `field_worker_visit.completed` — the people met. */
export async function completeVisit(client: pg.PoolClient, token: CheckedVisitAct<'complete'>, i: { readonly actorId: string }): Promise<FieldWorkerVisitView> {
  const d = take(token, 'complete', client);
  const input = d.input as Extract<CheckVisitActInput, { act: 'complete' }>;
  return projectVisitTransition(client, {
    pariwarId: d.pariwarId,
    eventType: 'field_worker_visit.completed',
    actorId: i.actorId,
    lockedRow: d.visit!,
    payload: { from_status: 'planned', to_status: 'done', actor: 'field_worker', field_worker_id: d.fieldWorkerId, met_people: input.metPeople },
  });
}

/** `field_worker_visit.cancelled`. */
export async function cancelVisit(client: pg.PoolClient, token: CheckedVisitAct<'cancel'>, i: { readonly actorId: string }): Promise<FieldWorkerVisitView> {
  const d = take(token, 'cancel', client);
  return projectVisitTransition(client, {
    pariwarId: d.pariwarId,
    eventType: 'field_worker_visit.cancelled',
    actorId: i.actorId,
    lockedRow: d.visit!,
    payload: { from_status: 'planned', to_status: 'cancelled', actor: 'field_worker', field_worker_id: d.fieldWorkerId },
  });
}
