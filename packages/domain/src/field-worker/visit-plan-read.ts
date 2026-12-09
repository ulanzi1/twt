// A field worker's OWN VISIT PLAN — the reads (Story 13.3c; QC2 (c), (g); I2, I8).
//
// Every read is scoped by `pariwar_id` (RLS also) AND `field_worker_id` (the grant's worker id — RLS separates Pariwars, not workers;
// I2's adversarial test is RED against a mutant that drops this predicate). The worker is the ONLY reader of a plan's content (I8): ⛔ an
// officer, analytics, export or job read of this table. Rows carry closed fields only (QC2 (h): ⛔ district, ⛔ timestamps).
//   · `listVisits` — a keyset page of one view: `upcoming` = `planned`, `(planned_on, visit_id)` ASC (date-passed first, then today,
//     then later); `past` = `done` / `cancelled`, `(planned_on, visit_id)` DESC. The cursor is decoded STRICTLY before any SQL.
//   · `nextVisitsForHome` — up to 3 `planned` visits dated on or after the IST day, soonest first (the home's `nextVisits`).
//   · `getVisit` — one visit, scoped by worker (tests and the route's answer use the writer's own return instead).

import type pg from 'pg';

import { assertPariwarScopeSet } from '../db.js';
import type { FieldWorkerId, FieldWorkerVisitId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import type { FieldWorkerVisitKind, FieldWorkerVisitStatus } from '../schema/field_worker_visit_plans.js';
import { decodeVisitPageCursor, encodeVisitPageCursor } from './visit-plan-cursor.js';
import type { FieldWorkerVisitView } from './visit-plan-project.js';

export type { FieldWorkerVisitView } from './visit-plan-project.js';

/** The two views of the visits screen (QC2 (c)). */
export const FIELD_WORKER_VISIT_VIEWS = ['upcoming', 'past'] as const;
export type FieldWorkerVisitListView = (typeof FIELD_WORKER_VISIT_VIEWS)[number];

/** A page is 25 at most (QC2 (c); the 13.3b `/me/members` shape). */
export const LIST_VISITS_DEFAULT_LIMIT = 25;
export const LIST_VISITS_MAX_LIMIT = 25;

/** The home shows at most this many next visits (QC2 (g)). */
export const NEXT_VISITS_MAX = 3;

export interface VisitsPage {
  readonly items: readonly FieldWorkerVisitView[];
  readonly nextCursor: string | null;
}

/** The IST calendar day on the transaction-start clock (TR9) — the same SQL as `istToday`. */
const TODAY_IST_SQL = `(now() AT TIME ZONE 'Asia/Kolkata')::date`;

const VISIT_COLUMNS = `visit_id, planned_on::text AS planned_on, kind, expected_people, status, met_people`;

interface VisitRaw {
  visit_id: string;
  planned_on: string;
  kind: FieldWorkerVisitKind;
  expected_people: number;
  status: FieldWorkerVisitStatus;
  met_people: number | null;
}

function toView(r: VisitRaw): FieldWorkerVisitView {
  return {
    visitId: r.visit_id as FieldWorkerVisitId,
    plannedOn: r.planned_on,
    kind: r.kind,
    expectedPeople: Number(r.expected_people),
    status: r.status,
    metPeople: r.met_people === null ? null : Number(r.met_people),
  };
}

/** A visit read in a Pariwar other than the one the transaction is scoped to — a caller bug (RLS would answer nothing). */
export class FieldWorkerVisitScopeMismatchError extends Error {
  public readonly name = 'FieldWorkerVisitScopeMismatchError';
  public constructor(
    public readonly requested: string,
    public readonly bound: string,
  ) {
    super(`visit read for Pariwar ${requested} on a transaction scoped to ${bound}`);
  }
}

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) throw new FieldWorkerVisitScopeMismatchError(pariwarId, bound);
}

/**
 * One keyset page of the worker's visits in `view`. A non-integer `limit` throws `RangeError`; the size is `clampLimit`-ed (TR11).
 * @throws FieldWorkerCursorInvalidError (a malformed cursor, before any SQL)
 */
export async function listVisits(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; view: FieldWorkerVisitListView; cursor?: string; limit?: number },
): Promise<VisitsPage> {
  if (input.limit !== undefined && !Number.isInteger(input.limit)) {
    throw new RangeError(`listVisits: limit must be an integer, got ${String(input.limit)}`);
  }
  const after = input.cursor === undefined ? undefined : decodeVisitPageCursor(input.cursor);
  await assertScope(client, input.pariwarId);
  const limit = clampLimit(input.limit, { default: LIST_VISITS_DEFAULT_LIMIT, cap: LIST_VISITS_MAX_LIMIT });
  const fetch = clampLimit(limit + 1, { default: LIST_VISITS_DEFAULT_LIMIT + 1, cap: LIST_VISITS_MAX_LIMIT + 1 });

  const upcoming = input.view === 'upcoming';
  const params: unknown[] = [input.pariwarId, input.fieldWorkerId];
  let keyset = '';
  if (after !== undefined) {
    params.push(after.plannedOn, after.visitId);
    keyset = upcoming ? `AND (planned_on, visit_id) > ($3::date, $4::uuid)` : `AND (planned_on, visit_id) < ($3::date, $4::uuid)`;
  }
  params.push(fetch);
  const statusPredicate = upcoming ? `status = 'planned'` : `status IN ('done', 'cancelled')`;
  const order = upcoming ? 'planned_on ASC, visit_id ASC' : 'planned_on DESC, visit_id DESC';
  const res = await client.query<VisitRaw>(
    `SELECT ${VISIT_COLUMNS}
       FROM field_worker_visit_plans
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND ${statusPredicate} ${keyset}
      ORDER BY ${order}
      LIMIT $${String(params.length)}`,
    params,
  );
  const rows = res.rows.slice(0, limit).map(toView);
  const last = rows[rows.length - 1];
  const nextCursor = res.rows.length > limit && last !== undefined ? encodeVisitPageCursor({ plannedOn: last.plannedOn, visitId: last.visitId }) : null;
  return { items: rows, nextCursor };
}

/**
 * QC2 (g) — up to 3 `planned` visits dated on or after the IST day (the DB's clock — TR9), soonest first. This READ never returns null (an
 * empty array); the ROUTE answers `nextVisits: null` when it FAILS in the database (`next-visits.ts`, decision `2026-12-09-567`).
 */
export async function nextVisitsForHome(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId },
): Promise<readonly FieldWorkerVisitView[]> {
  await assertScope(client, input.pariwarId);
  const res = await client.query<VisitRaw>(
    `SELECT ${VISIT_COLUMNS}
       FROM field_worker_visit_plans
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND status = 'planned' AND planned_on >= ${TODAY_IST_SQL}
      ORDER BY planned_on ASC, visit_id ASC
      LIMIT ${String(NEXT_VISITS_MAX)}`,
    [input.pariwarId, input.fieldWorkerId],
  );
  return res.rows.map(toView);
}

/** One of the worker's own visits, or `null` (another worker's, another Pariwar's, or none — I2). */
export async function getVisit(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; visitId: FieldWorkerVisitId },
): Promise<FieldWorkerVisitView | null> {
  await assertScope(client, input.pariwarId);
  const res = await client.query<VisitRaw>(
    `SELECT ${VISIT_COLUMNS} FROM field_worker_visit_plans WHERE pariwar_id = $1 AND field_worker_id = $2 AND visit_id = $3`,
    [input.pariwarId, input.fieldWorkerId, input.visitId],
  );
  const r = res.rows[0];
  return r === undefined ? null : toView(r);
}
