// A field worker's OWN VISIT PLAN — the projector (Story 13.3c; C1, I1). THE ONLY WRITER of `field_worker_visit_plans`.
//
// The `move-request-project.ts` shape, with ⛔ `audit_id` (I1 — this table has no such column):
//   · `projectVisitPlanned` — inside `SAVEPOINT field_worker_visit_open`: the visit's stream must be empty, append
//     `field_worker_visit.planned` at version 1, then INSERT the row (`planned`) under `app.field_worker_visit_writer`. The savepoint keeps
//     the caller's transaction usable (TR7 of 13.1d).
//   · `projectVisitTransition` — the CHECK (visit-plan-commands.ts `checkVisitAct`) has taken the worker lock, then the visit lock, and
//     refused what it must; this checks the stream HEAD equals the locked version, cross-validates and strict-parses the payload, appends
//     at version + 1, then the guarded UPDATE.
// ⛔ Re-exported from the barrel: the APPLY functions (visit-plan-commands.ts) are the public writers, and they need a checked token.

import type pg from 'pg';
import type { ZodError } from 'zod';

import type { FieldWorkerVisitId, PariwarId } from '../ids/index.js';
import { STREAM_VERSION_CONSTRAINT } from '../marketplace/errors.js';
import { rollbackToSavepoint } from '../marketplace/project.js';
import type { FieldWorkerVisitKind, FieldWorkerVisitStatus } from '../schema/field_worker_visit_plans.js';
import {
  FieldWorkerProjectorInputError,
  FieldWorkerVisitPersistError,
  FieldWorkerVisitStreamConcurrencyError,
  uniqueViolationConstraint,
} from './errors.js';
import { FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS, FieldWorkerVisitPlannedPayloadSchema } from './visit-plan-events.js';
import { nextVisitStatus, type FieldWorkerVisitTransitionEventType } from './visit-plan-state.js';

const OPEN_SAVEPOINT = 'field_worker_visit_open';

function zodMessage(e: ZodError): string {
  return e.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ');
}

/** A visit's row as its writers lock it (`SELECT … FOR UPDATE`, scoped by worker — after the worker's row, I3). */
export interface VisitLockedRow {
  readonly visitId: FieldWorkerVisitId;
  readonly fieldWorkerId: string;
  readonly plannedOn: string;
  readonly kind: FieldWorkerVisitKind;
  readonly expectedPeople: number;
  readonly status: FieldWorkerVisitStatus;
  readonly metPeople: number | null;
  readonly stateEventVersion: number;
}

/** What a writer returns — the worker's own visit, closed fields only (QC2 (h): ⛔ district, ⛔ timestamps). */
export interface FieldWorkerVisitView {
  readonly visitId: FieldWorkerVisitId;
  readonly plannedOn: string;
  readonly kind: FieldWorkerVisitKind;
  readonly expectedPeople: number;
  readonly status: FieldWorkerVisitStatus;
  readonly metPeople: number | null;
}

export interface ProjectVisitPlannedInput {
  readonly pariwarId: PariwarId;
  readonly visitId: FieldWorkerVisitId;
  /** The full `planned` payload the command built — strict-parsed here. */
  readonly payload: unknown;
  /** The worker's user id — `events_log.actor_id`. */
  readonly actorId: string;
}

/**
 * Append `field_worker_visit.planned` (version 1) and INSERT the visit row (`planned`), atomically, in the caller's transaction.
 * @throws FieldWorkerProjectorInputError, FieldWorkerVisitStreamConcurrencyError, FieldWorkerVisitPersistError.
 */
export async function projectVisitPlanned(client: pg.PoolClient, input: ProjectVisitPlannedInput): Promise<FieldWorkerVisitView> {
  const parsed = FieldWorkerVisitPlannedPayloadSchema.safeParse(input.payload);
  if (!parsed.success) {
    throw new FieldWorkerProjectorInputError(`[field_worker_visit.planned] payload fails its schema: ${zodMessage(parsed.error)}`, parsed.error);
  }
  const p = parsed.data;
  await client.query(`SAVEPOINT ${OPEN_SAVEPOINT}`);
  try {
    const existing = await client.query('SELECT 1 FROM events_log WHERE stream_id = $1 LIMIT 1', [input.visitId]);
    if (existing.rows.length > 0) throw new FieldWorkerVisitStreamConcurrencyError(input.visitId, 1);
    const appended = await client.query<{ event_id: string }>(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       VALUES ($1, 'field_worker_visit.planned', $2, 1, $3, $4) RETURNING event_id`,
      [input.visitId, JSON.stringify(p), input.actorId, input.pariwarId],
    );
    if (appended.rows[0]?.event_id === undefined) throw new FieldWorkerVisitPersistError(input.visitId, new Error('events_log insert returned no row'));
    await client.query("SET LOCAL app.field_worker_visit_writer = 'on'");
    try {
      await client.query(
        `INSERT INTO field_worker_visit_plans
           (visit_id, pariwar_id, field_worker_id, planned_on, kind, district, expected_people, status, met_people, state_event_version)
         VALUES ($1, $2, $3, $4::date, $5, $6, $7, 'planned', NULL, 1)`,
        [input.visitId, input.pariwarId, p.field_worker_id, p.planned_on, p.kind, p.district, p.expected_people],
      );
    } finally {
      try {
        await client.query("SET LOCAL app.field_worker_visit_writer = 'off'");
      } catch {
        // an aborted tx refuses this — the savepoint rollback below restores the caller's state
      }
    }
    await client.query(`RELEASE SAVEPOINT ${OPEN_SAVEPOINT}`);
    return { visitId: input.visitId, plannedOn: p.planned_on, kind: p.kind, expectedPeople: p.expected_people, status: 'planned', metPeople: null };
  } catch (err) {
    await rollbackToSavepoint(client, OPEN_SAVEPOINT);
    if (uniqueViolationConstraint(err) === STREAM_VERSION_CONSTRAINT) throw new FieldWorkerVisitStreamConcurrencyError(input.visitId, 1);
    if (err instanceof FieldWorkerVisitStreamConcurrencyError || err instanceof FieldWorkerVisitPersistError) throw err;
    throw new FieldWorkerVisitPersistError(input.visitId, err);
  }
}

export interface ProjectVisitTransitionInput {
  readonly pariwarId: PariwarId;
  readonly eventType: FieldWorkerVisitTransitionEventType;
  readonly payload: unknown;
  /** The worker's user id — `events_log.actor_id`. */
  readonly actorId: string;
  readonly lockedRow: VisitLockedRow;
}

/**
 * Append ONE transition event at `lockedRow.stateEventVersion + 1` and re-project the row, in the caller's transaction. ⛔ It takes no
 * lock — the check did (the worker first, then the visit — I3).
 * @throws FieldWorkerProjectorInputError, FieldWorkerVisitStreamConcurrencyError, FieldWorkerVisitPersistError.
 */
export async function projectVisitTransition(client: pg.PoolClient, input: ProjectVisitTransitionInput): Promise<FieldWorkerVisitView> {
  const { lockedRow, eventType } = input;
  const fromStatus = lockedRow.status;
  const toStatus = nextVisitStatus(fromStatus, eventType);
  if (toStatus === null) {
    throw new FieldWorkerProjectorInputError(`[${eventType}] does not apply to a '${fromStatus}' visit (the check must refuse it first)`);
  }
  const parsed = FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS[eventType].safeParse(input.payload);
  if (!parsed.success) {
    throw new FieldWorkerProjectorInputError(`[${eventType}] payload fails its schema: ${zodMessage(parsed.error)}`, parsed.error);
  }
  const p = parsed.data as Record<string, unknown>;
  if (p['from_status'] !== fromStatus || p['to_status'] !== toStatus) {
    throw new FieldWorkerProjectorInputError(`[${eventType}] payload from_status/to_status disagree with the locked visit`);
  }
  if (p['field_worker_id'] !== lockedRow.fieldWorkerId) {
    throw new FieldWorkerProjectorInputError(`[${eventType}] payload field_worker_id disagrees with the locked visit`);
  }

  const head = await client.query<{ max: string | null }>(
    'SELECT max(event_version) AS max FROM events_log WHERE pariwar_id = $1 AND stream_id = $2',
    [input.pariwarId, lockedRow.visitId],
  );
  const headVersion = head.rows[0]?.max == null ? 0 : Number(head.rows[0].max);
  const nextVersion = lockedRow.stateEventVersion + 1;
  if (headVersion !== lockedRow.stateEventVersion) throw new FieldWorkerVisitStreamConcurrencyError(lockedRow.visitId, nextVersion);

  // The projected columns of this act — a change rewrites the three closed fields; a completion records the people met.
  const changed = eventType === 'field_worker_visit.changed';
  const plannedOn = changed ? (p['planned_on'] as string) : lockedRow.plannedOn;
  const kind = changed ? (p['kind'] as FieldWorkerVisitKind) : lockedRow.kind;
  const expectedPeople = changed ? (p['expected_people'] as number) : lockedRow.expectedPeople;
  const metPeople = eventType === 'field_worker_visit.completed' ? (p['met_people'] as number) : null;

  try {
    const appended = await client.query<{ event_id: string }>(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING event_id`,
      [lockedRow.visitId, eventType, JSON.stringify(p), nextVersion, input.actorId, input.pariwarId],
    );
    if (appended.rows[0]?.event_id === undefined) throw new FieldWorkerVisitPersistError(lockedRow.visitId, new Error('events_log insert returned no row'));
  } catch (err) {
    if (uniqueViolationConstraint(err) === STREAM_VERSION_CONSTRAINT) throw new FieldWorkerVisitStreamConcurrencyError(lockedRow.visitId, nextVersion);
    throw err;
  }

  await client.query("SET LOCAL app.field_worker_visit_writer = 'on'");
  try {
    let updated: pg.QueryResult;
    try {
      updated = await client.query(
        `UPDATE field_worker_visit_plans
            SET planned_on = $3::date,
                kind = $4,
                expected_people = $5,
                status = $6,
                met_people = $7,
                state_event_version = $8,
                updated_at = now()
          WHERE visit_id = $1 AND pariwar_id = $2`,
        [lockedRow.visitId, input.pariwarId, plannedOn, kind, expectedPeople, toStatus, metPeople, nextVersion],
      );
    } catch (err) {
      throw new FieldWorkerVisitPersistError(lockedRow.visitId, err);
    }
    if (updated.rowCount !== 1) {
      throw new FieldWorkerVisitPersistError(lockedRow.visitId, new Error(`expected 1 row updated, got ${String(updated.rowCount)}`));
    }
  } finally {
    try {
      await client.query("SET LOCAL app.field_worker_visit_writer = 'off'");
    } catch {
      // an aborted tx refuses this — the caller's rollback clears it
    }
  }
  return { visitId: lockedRow.visitId, plannedOn, kind, expectedPeople, status: toStatus, metPeople };
}
