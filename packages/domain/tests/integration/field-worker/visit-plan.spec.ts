// Story 13.3c (Task 1.4; AC1, AC2, AC5, AC6; I2, I3, I4) — a field worker's OWN visit plan through the domain's CHECK + APPLY commands and
// reads, live DB (per-test ROLLBACK):
//   · the four acts append on the VISIT's own stream and re-project the row (the stream and the row agree);
//   · I3's refusals in order, each BEFORE any write: not active (locked state), not found (another worker's — I2), closed, the IST window,
//     complete before the date, the cap of 100;
//   · the token is single-use and bound to the client that checked it;
//   · the reads: both views' order and keyset paging, the cursor survives a page-1 change, `nextVisitsForHome` ≤ 3 from the IST day;
//   · I4 — a planned + completed visit leaves the worker's lifecycle readers unchanged.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { beforeEach, describe, expect, it } from 'vitest';

import { activateFieldWorker, istToday, recordFieldWorkerKycCompleted } from '../../../src/field-worker/commands.js';
import {
  FieldWorkerVisitClosedError,
  FieldWorkerVisitInvalidError,
  FieldWorkerVisitLimitError,
  FieldWorkerVisitNotFoundError,
  FieldWorkerVisitPlannerNotActiveError,
} from '../../../src/field-worker/errors.js';
import { getFieldWorkerStateAt, listFieldWorkerEvents } from '../../../src/field-worker/read.js';
import {
  FieldWorkerVisitTokenInvalidError,
  cancelVisit,
  changeVisit,
  checkVisitAct,
  completeVisit,
  planVisit,
} from '../../../src/field-worker/visit-plan-commands.js';
import { getVisit, listVisits, nextVisitsForHome } from '../../../src/field-worker/visit-plan-read.js';
import type { FieldWorkerVisitKind } from '../../../src/schema/field_worker_visit_plans.js';
import {
  fieldWorkerId as toFieldWorkerId,
  fieldWorkerVisitId,
  pariwarId as toPariwarId,
  type FieldWorkerId,
  type FieldWorkerVisitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';
import { GUARD_OFF, GUARD_ON, RAW_INSERT_SQL, approval, caught, guardedUpdate, rawInsertParams, registerReal } from './_fixtures.js';

const ACTOR = randomUUID(); // the worker's user id (events_log.actor_id)

/** `today + n` IST days, from the DB's IST day (TR9). */
async function dayPlus(client: pg.PoolClient, n: number): Promise<string> {
  const r = await client.query<{ d: string }>(`SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date + $1::int)::text AS d`, [n]);
  return r.rows[0]!.d;
}

/**
 * Move a planned visit `days` into the past — the window refuses it through the command, so append a matching `changed` event at the
 * head + 1 and re-project through the guarded writer (the stream and the row stay in step; the projector's head check would catch drift).
 */
async function backdate(client: pg.PoolClient, visitId: string, days: number): Promise<void> {
  const r = (
    await client.query<{ planned_on: string; kind: string; expected_people: number; field_worker_id: string; pariwar_id: string; v: string }>(
      `SELECT (planned_on - $2::int)::text AS planned_on, kind, expected_people, field_worker_id, pariwar_id, state_event_version AS v
         FROM field_worker_visit_plans WHERE visit_id = $1`,
      [visitId, days],
    )
  ).rows[0]!;
  const next = Number(r.v) + 1;
  const payload = { from_status: 'planned', to_status: 'planned', actor: 'field_worker', field_worker_id: r.field_worker_id, planned_on: r.planned_on, kind: r.kind, expected_people: r.expected_people };
  await client.query(
    `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id) VALUES ($1, 'field_worker_visit.changed', $2, $3, $4, $5)`,
    [visitId, JSON.stringify(payload), next, ACTOR, r.pariwar_id],
  );
  await client.query("SET LOCAL app.field_worker_visit_writer = 'on'");
  await client.query('UPDATE field_worker_visit_plans SET planned_on = $2::date, state_event_version = $3 WHERE visit_id = $1', [visitId, r.planned_on, next]);
  await client.query("SET LOCAL app.field_worker_visit_writer = 'off'");
}

/** A raw ACTIVE worker in `pariwarId` (kyc completed, active at v3). Leaves the session in that scope. */
async function activeWorker(client: pg.PoolClient, pariwarId: string, district = 'Patna'): Promise<FieldWorkerId> {
  const id = randomUUID();
  await enterAppScope(client, pariwarId);
  await client.query(GUARD_ON);
  await client.query(RAW_INSERT_SQL, rawInsertParams(id, pariwarId, { district }));
  await client.query(GUARD_OFF);
  await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
  await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
  return toFieldWorkerId(id);
}

describe.skipIf(!hasDatabase)('Story 13.3c — the visit plan commands and reads (live DB)', () => {
  setupLiveDb();
  let c: pg.PoolClient;
  let P: PariwarId;
  let worker: FieldWorkerId;

  beforeEach(async () => {
    c = getTx().client;
    P = toPariwarId(PARIWAR_A);
    worker = await activeWorker(c, PARIWAR_A);
  });

  const scope = () => ({ pariwarId: P, fieldWorkerId: worker });

  async function plan(o: { on?: string; kind?: FieldWorkerVisitKind; expected?: number; w?: FieldWorkerId } = {}): Promise<FieldWorkerVisitId> {
    const visitId = fieldWorkerVisitId(randomUUID());
    const t = await checkVisitAct(c, { pariwarId: P, fieldWorkerId: o.w ?? worker }, {
      act: 'plan',
      visitId,
      plannedOn: o.on ?? (await dayPlus(c, 1)),
      kind: o.kind ?? 'school_visit',
      expectedPeople: o.expected ?? 10,
    });
    await planVisit(c, t, { actorId: ACTOR });
    return visitId;
  }

  async function stream(visitId: string): Promise<Array<{ event_type: string; event_version: string; payload: Record<string, unknown> }>> {
    return (
      await c.query<{ event_type: string; event_version: string; payload: Record<string, unknown> }>(
        'SELECT event_type, event_version, payload FROM events_log WHERE stream_id = $1 ORDER BY event_version',
        [visitId],
      )
    ).rows;
  }

  it('plan → change → complete: one event each on the VISIT stream, the row re-projected; the district copied at planning (I1, C1)', async () => {
    const on = await dayPlus(c, 2);
    const visitId = await plan({ on, kind: 'teacher_meetup', expected: 25 });
    const row = await c.query('SELECT district, status, state_event_version, met_people FROM field_worker_visit_plans WHERE visit_id = $1', [visitId]);
    expect(row.rows[0]).toEqual({ district: 'Patna', status: 'planned', state_event_version: '1', met_people: null });

    const today = await istToday(c);
    const ct = await checkVisitAct(c, scope(), { act: 'change', visitId, plannedOn: today, kind: 'union_hall', expectedPeople: 40 });
    expect(await changeVisit(c, ct, { actorId: ACTOR })).toEqual({ visitId, plannedOn: today, kind: 'union_hall', expectedPeople: 40, status: 'planned', metPeople: null });

    const dt = await checkVisitAct(c, scope(), { act: 'complete', visitId, metPeople: 37 });
    expect(await completeVisit(c, dt, { actorId: ACTOR })).toEqual({ visitId, plannedOn: today, kind: 'union_hall', expectedPeople: 40, status: 'done', metPeople: 37 });

    const s = await stream(visitId);
    expect(s.map((e) => [e.event_type, e.event_version])).toEqual([
      ['field_worker_visit.planned', '1'],
      ['field_worker_visit.changed', '2'],
      ['field_worker_visit.completed', '3'],
    ]);
    expect(s[0]!.payload).toEqual({
      from_status: null,
      to_status: 'planned',
      actor: 'field_worker',
      field_worker_id: worker,
      planned_on: on,
      kind: 'teacher_meetup',
      expected_people: 25,
      district: 'Patna',
    });
    expect(await getVisit(c, { ...scope(), visitId })).toEqual({ visitId, plannedOn: today, kind: 'union_hall', expectedPeople: 40, status: 'done', metPeople: 37 });
    const actors = await c.query('SELECT DISTINCT actor_id FROM events_log WHERE stream_id = $1', [visitId]);
    expect(actors.rows).toEqual([{ actor_id: ACTOR }]);
  });

  it('cancel; then any act on a done or cancelled visit is FieldWorkerVisitClosedError (C3) — the status check after the lock', async () => {
    const a = await plan();
    const t = await checkVisitAct(c, scope(), { act: 'cancel', visitId: a });
    expect((await cancelVisit(c, t, { actorId: ACTOR })).status).toBe('cancelled');
    for (const input of [
      { act: 'cancel' as const, visitId: a },
      { act: 'complete' as const, visitId: a, metPeople: 1 },
      { act: 'change' as const, visitId: a, plannedOn: await dayPlus(c, 3), kind: 'other' as const, expectedPeople: 1 },
    ]) {
      expect(await caught(() => checkVisitAct(c, scope(), input))).toBeInstanceOf(FieldWorkerVisitClosedError);
    }
    expect(await stream(a)).toHaveLength(2);
  });

  it('I2 — another worker’s visit (same Pariwar) is NOT FOUND, never closed and never data; so is a visit id that does not exist', async () => {
    const other = await activeWorker(c, PARIWAR_A, 'Gaya');
    const theirs = await plan({ w: other });
    await enterAppScope(c, PARIWAR_A);
    for (const visitId of [theirs, fieldWorkerVisitId(randomUUID())]) {
      expect(await caught(() => checkVisitAct(c, scope(), { act: 'cancel', visitId }))).toBeInstanceOf(FieldWorkerVisitNotFoundError);
    }
    expect(await getVisit(c, { ...scope(), visitId: theirs })).toBeNull();
    expect((await listVisits(c, { ...scope(), view: 'upcoming' })).items).toEqual([]);
    expect(await nextVisitsForHome(c, scope())).toEqual([]);
  });

  it('I3 (1) — a worker who is not active under the lock is refused BEFORE any write (C5)', async () => {
    const a = await plan();
    await guardedUpdate(c, worker, "current_state = 'suspended', state_reason_code = 'under_review', state_event_version = 4");
    const before = await c.query('SELECT count(*) FROM events_log WHERE stream_id = $1', [a]);
    for (const input of [
      { act: 'plan' as const, visitId: fieldWorkerVisitId(randomUUID()), plannedOn: await dayPlus(c, 1), kind: 'other' as const, expectedPeople: 0 },
      { act: 'cancel' as const, visitId: a },
    ]) {
      expect(await caught(() => checkVisitAct(c, scope(), input))).toBeInstanceOf(FieldWorkerVisitPlannerNotActiveError);
    }
    expect((await c.query('SELECT count(*) FROM events_log WHERE stream_id = $1', [a])).rows).toEqual(before.rows);
  });

  it('I3 (4) — the IST window on plan and change (today and +90 admitted, −1 and +91 refused); complete before the date is refused', async () => {
    for (const n of [-1, 91]) {
      const on = await dayPlus(c, n);
      const e = await caught(() => checkVisitAct(c, scope(), { act: 'plan', visitId: fieldWorkerVisitId(randomUUID()), plannedOn: on, kind: 'other', expectedPeople: 0 }));
      expect(e, String(n)).toBeInstanceOf(FieldWorkerVisitInvalidError);
      expect((e as FieldWorkerVisitInvalidError).reason).toBe('outside_window');
    }
    await plan({ on: await dayPlus(c, 0) });
    const far = await plan({ on: await dayPlus(c, 90) });
    const e = await caught(() => dayPlus(c, 91).then((on) => checkVisitAct(c, scope(), { act: 'change', visitId: far, plannedOn: on, kind: 'other', expectedPeople: 0 })));
    expect((e as FieldWorkerVisitInvalidError).reason).toBe('outside_window');
    const early = await caught(() => checkVisitAct(c, scope(), { act: 'complete', visitId: far, metPeople: 1 }));
    expect((early as FieldWorkerVisitInvalidError).reason).toBe('before_planned_date');
  });

  it('I3 (5) — the 101st planned visit is FieldWorkerVisitLimitError; a cancelled one frees a slot (QC2 (d))', async () => {
    const on = await dayPlus(c, 5);
    const ids: FieldWorkerVisitId[] = [];
    for (let n = 0; n < 100; n += 1) ids.push(await plan({ on }));
    const e = await caught(() => checkVisitAct(c, scope(), { act: 'plan', visitId: fieldWorkerVisitId(randomUUID()), plannedOn: on, kind: 'other', expectedPeople: 0 }));
    expect(e).toBeInstanceOf(FieldWorkerVisitLimitError);
    await cancelVisit(c, await checkVisitAct(c, scope(), { act: 'cancel', visitId: ids[0]! }), { actorId: ACTOR });
    await plan({ on });
  }, 60_000);

  it('the token is single-use, bound to its act and to the client that checked it', async () => {
    const a = await plan();
    const t = await checkVisitAct(c, scope(), { act: 'cancel', visitId: a });
    const otherClient = {} as pg.PoolClient;
    expect(await caught(() => cancelVisit(otherClient, t, { actorId: ACTOR }))).toBeInstanceOf(FieldWorkerVisitTokenInvalidError);
    await cancelVisit(c, t, { actorId: ACTOR });
    expect(await caught(() => cancelVisit(c, t, { actorId: ACTOR }))).toBeInstanceOf(FieldWorkerVisitTokenInvalidError);
  });

  it('the views: upcoming = planned by (date, id) ASC incl. date-passed; past = done / cancelled by (date, id) DESC; keyset pages of `limit`', async () => {
    const days = [3, 1, 2, 1, 7];
    const planned: Array<{ id: FieldWorkerVisitId; on: string }> = [];
    for (const n of days) {
      const on = await dayPlus(c, n);
      planned.push({ id: await plan({ on }), on });
    }
    // A date-passed planned visit (the window refuses one through the command).
    await backdate(c, planned[1]!.id, 2);
    const expectedUpcoming = (await c.query<{ visit_id: string }>(
      `SELECT visit_id FROM field_worker_visit_plans WHERE field_worker_id = $1 AND status = 'planned' ORDER BY planned_on, visit_id`,
      [worker],
    )).rows.map((r) => r.visit_id);
    const seen: string[] = [];
    let cursor: string | undefined;
    for (;;) {
      const page = await listVisits(c, { ...scope(), view: 'upcoming', limit: 2, ...(cursor === undefined ? {} : { cursor }) });
      expect(page.items.length).toBeLessThanOrEqual(2);
      seen.push(...page.items.map((i) => i.visitId));
      if (page.nextCursor === null) break;
      cursor = page.nextCursor;
      // The cursor carries its own anchor: cancelling a page-1 visit before "Show more" never invalidates it.
      if (seen.length === 2) await cancelVisit(c, await checkVisitAct(c, scope(), { act: 'cancel', visitId: fieldWorkerVisitId(seen[1]!) }), { actorId: ACTOR });
    }
    expect(seen).toEqual(expectedUpcoming);
    expect(seen[0]).toBe(planned[1]!.id); // date-passed first

    await completeVisit(c, await checkVisitAct(c, scope(), { act: 'complete', visitId: planned[1]!.id, metPeople: 2 }), { actorId: ACTOR });
    const past = await listVisits(c, { ...scope(), view: 'past' });
    const expectedPast = (await c.query<{ visit_id: string }>(
      `SELECT visit_id FROM field_worker_visit_plans WHERE field_worker_id = $1 AND status <> 'planned' ORDER BY planned_on DESC, visit_id DESC`,
      [worker],
    )).rows.map((r) => r.visit_id);
    expect(past.items.map((i) => i.visitId)).toEqual(expectedPast);
    expect(past.items).toHaveLength(2);
    expect(past.nextCursor).toBeNull();
    expect(Object.keys(past.items[0]!).sort()).toEqual(['expectedPeople', 'kind', 'metPeople', 'plannedOn', 'status', 'visitId']);
  });

  it('nextVisitsForHome — up to 3 planned visits dated on or after the IST day, soonest first (QC2 (g))', async () => {
    const ids = [];
    for (const n of [4, 0, 2, 9]) ids.push(await plan({ on: await dayPlus(c, n) }));
    await backdate(c, ids[1]!, 3); // date passed
    // A TERMINAL visit dated today or later is ⛔ "next" (QC2 (g): status 'planned'): a cancelled one tomorrow, a done one today. Code
    // review 2026-12-09 — without these two rows the status predicate was pinned by no leg.
    const gone = await plan({ on: await dayPlus(c, 1) });
    await cancelVisit(c, await checkVisitAct(c, scope(), { act: 'cancel', visitId: gone }), { actorId: ACTOR });
    const finished = await plan({ on: await dayPlus(c, 0) });
    await completeVisit(c, await checkVisitAct(c, scope(), { act: 'complete', visitId: finished, metPeople: 1 }), { actorId: ACTOR });
    const next = await nextVisitsForHome(c, scope());
    expect(next.map((v) => v.visitId)).toEqual([ids[2], ids[0], ids[3]]);
  });

  it('I4 — a planned + completed visit leaves the worker’s lifecycle readers unchanged (own stream)', async () => {
    await enterAppScope(c, PARIWAR_B);
    const realWorker = await registerReal(c, PARIWAR_B, { district: 'Patna' });
    const P2 = toPariwarId(PARIWAR_B);
    const b = { pariwarId: P2, auditId: randomUUID(), actor: 'operator' as const, actorId: randomUUID() };
    await recordFieldWorkerKycCompleted(c, { ...b, fieldWorkerId: realWorker, ...approval(PARIWAR_B, 'Patna', b.actorId) });
    await activateFieldWorker(c, { ...b, auditId: randomUUID(), fieldWorkerId: realWorker, ...approval(PARIWAR_B, 'Patna', b.actorId) });
    const { tx } = getTx();
    const stateBefore = await getFieldWorkerStateAt(tx, P2, realWorker, 'now');
    const logBefore = await listFieldWorkerEvents(tx, P2, realWorker);
    const visitId = fieldWorkerVisitId(randomUUID());
    const t = await checkVisitAct(c, { pariwarId: P2, fieldWorkerId: realWorker }, { act: 'plan', visitId, plannedOn: await istToday(c), kind: 'other', expectedPeople: 3 });
    await planVisit(c, t, { actorId: ACTOR });
    await completeVisit(c, await checkVisitAct(c, { pariwarId: P2, fieldWorkerId: realWorker }, { act: 'complete', visitId, metPeople: 3 }), { actorId: ACTOR });
    expect(await getFieldWorkerStateAt(tx, P2, realWorker, 'now')).toEqual(stateBefore);
    expect(await listFieldWorkerEvents(tx, P2, realWorker)).toEqual(logBefore);
  });
});
