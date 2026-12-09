// Story 13.3c (Tasks 1.2–1.4; AC5, AC7; I1, I3, I5) — a field worker's OWN visit plan, DB-free:
//   · `mayPlanVisits` — its own predicate (I5), ⛔ an alias of `mayUseWorkerApp` or `acceptsNewAttributions`;
//   · the state table and the IST window (QC2 (a), (b));
//   · the four `.strict()` payloads — closed fields only (I1, AC7: RED against a `place` / `note` / `name` key);
//   · the opaque CHECK token (I3): APPLY without a token does not compile, a forged token is refused at run time, the token has no field;
//   · the barrel keeps the projector private.

import { describe, expect, it } from 'vitest';
import type pg from 'pg';

import * as fieldWorkerBarrel from '../../src/field-worker/index.js';
import { FIELD_WORKER_STATES, acceptsNewAttributions, mayPlanVisits, mayUseWorkerApp } from '../../src/field-worker/state.js';
import {
  FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS,
  FIELD_WORKER_VISIT_EVENT_TYPES,
  FieldWorkerVisitCancelledPayloadSchema,
  FieldWorkerVisitChangedPayloadSchema,
  FieldWorkerVisitCompletedPayloadSchema,
  FieldWorkerVisitPlannedPayloadSchema,
} from '../../src/field-worker/visit-plan-events.js';
import {
  FIELD_WORKER_VISIT_KINDS,
  FIELD_WORKER_VISIT_PLANNED_CAP,
  FIELD_WORKER_VISIT_STATUSES,
  FIELD_WORKER_VISIT_TRANSITIONS,
  FIELD_WORKER_VISIT_WINDOW_DAYS,
  isVisitFinal,
  isWithinVisitWindow,
  nextVisitStatus,
} from '../../src/field-worker/visit-plan-state.js';
import {
  FieldWorkerVisitTokenInvalidError,
  cancelVisit,
  changeVisit,
  completeVisit,
  planVisit,
  type CheckedVisitAct,
} from '../../src/field-worker/visit-plan-commands.js';
import { decodeVisitPageCursor, encodeVisitPageCursor } from '../../src/field-worker/visit-plan-cursor.js';
import { FieldWorkerCursorInvalidError } from '../../src/field-worker/errors.js';
import { fieldWorkerVisitId } from '../../src/ids/index.js';

const WORKER = '11111111-1111-4111-8111-111111111111';
const VISIT = '22222222-2222-4222-8222-222222222222';

describe('mayPlanVisits (Story 13.3c, I5)', () => {
  it('is true ONLY for active', () => {
    expect(Object.fromEntries(FIELD_WORKER_STATES.map((s) => [s, mayPlanVisits(s)]))).toEqual({
      pending_kyc: false,
      active: true,
      suspended: false,
      terminated: false,
    });
  });

  it('is a DISTINCT symbol from mayUseWorkerApp and acceptsNewAttributions, agreeing with both on every state today', () => {
    expect(mayPlanVisits).not.toBe(mayUseWorkerApp);
    expect(mayPlanVisits).not.toBe(acceptsNewAttributions);
    for (const s of FIELD_WORKER_STATES) {
      expect(mayPlanVisits(s)).toBe(mayUseWorkerApp(s));
      expect(mayPlanVisits(s)).toBe(acceptsNewAttributions(s));
    }
  });

  it('is exported through the field-worker barrel', () => {
    expect(fieldWorkerBarrel.mayPlanVisits).toBe(mayPlanVisits);
  });
});

describe('the visit state table (QC2 (a), (b))', () => {
  it('planned → planned | done | cancelled; done / cancelled are FINAL', () => {
    expect(nextVisitStatus('planned', 'field_worker_visit.changed')).toBe('planned');
    expect(nextVisitStatus('planned', 'field_worker_visit.completed')).toBe('done');
    expect(nextVisitStatus('planned', 'field_worker_visit.cancelled')).toBe('cancelled');
    for (const from of ['done', 'cancelled'] as const) {
      for (const ev of FIELD_WORKER_VISIT_EVENT_TYPES) expect(nextVisitStatus(from, ev)).toBeNull();
      expect(isVisitFinal(from)).toBe(true);
    }
    expect(isVisitFinal('planned')).toBe(false);
    expect(nextVisitStatus('planned', 'field_worker_visit.planned')).toBeNull(); // the genesis has no arm
    expect(FIELD_WORKER_VISIT_TRANSITIONS).toHaveLength(3);
  });

  it('the vocabulary, kinds, statuses and constants', () => {
    expect(FIELD_WORKER_VISIT_EVENT_TYPES).toEqual([
      'field_worker_visit.planned',
      'field_worker_visit.changed',
      'field_worker_visit.completed',
      'field_worker_visit.cancelled',
    ]);
    expect(FIELD_WORKER_VISIT_KINDS).toEqual(['school_visit', 'teacher_meetup', 'union_hall', 'other']);
    expect(FIELD_WORKER_VISIT_STATUSES).toEqual(['planned', 'done', 'cancelled']);
    expect(FIELD_WORKER_VISIT_WINDOW_DAYS).toBe(90);
    expect(FIELD_WORKER_VISIT_PLANNED_CAP).toBe(100);
  });

  it('the IST window is today … today + 90, inclusive, across a month and a year end', () => {
    expect(isWithinVisitWindow('2026-12-08', '2026-12-08')).toBe(true);
    expect(isWithinVisitWindow('2026-12-07', '2026-12-08')).toBe(false);
    expect(isWithinVisitWindow('2027-03-08', '2026-12-08')).toBe(true); // +90
    expect(isWithinVisitWindow('2027-03-09', '2026-12-08')).toBe(false); // +91
    expect(isWithinVisitWindow('2028-05-29', '2028-02-29')).toBe(true); // leap day + 90
    expect(isWithinVisitWindow('2028-05-30', '2028-02-29')).toBe(false);
  });
});

describe('the four payloads — closed fields only (I1, AC7)', () => {
  const planned = {
    from_status: null,
    to_status: 'planned',
    actor: 'field_worker',
    field_worker_id: WORKER,
    planned_on: '2026-12-10',
    kind: 'school_visit',
    expected_people: 12,
    district: 'Jaipur',
  };
  const changed = { from_status: 'planned', to_status: 'planned', actor: 'field_worker', field_worker_id: WORKER, planned_on: '2026-12-11', kind: 'other', expected_people: 0 };
  const completed = { from_status: 'planned', to_status: 'done', actor: 'field_worker', field_worker_id: WORKER, met_people: 999 };
  const cancelled = { from_status: 'planned', to_status: 'cancelled', actor: 'field_worker', field_worker_id: WORKER };
  const valid = [
    [FieldWorkerVisitPlannedPayloadSchema, planned],
    [FieldWorkerVisitChangedPayloadSchema, changed],
    [FieldWorkerVisitCompletedPayloadSchema, completed],
    [FieldWorkerVisitCancelledPayloadSchema, cancelled],
  ] as const;

  it('each accepts its exact shape and is bound by type', () => {
    for (const [schema, p] of valid) expect(schema.safeParse(p).success).toBe(true);
    expect(FIELD_WORKER_VISIT_EVENT_PAYLOAD_SCHEMAS['field_worker_visit.planned']).toBe(FieldWorkerVisitPlannedPayloadSchema);
  });

  it.each(['place', 'note', 'name', 'mobile', 'code', 'gps'])('each REFUSES an extra `%s` key (strict)', (key) => {
    for (const [schema, p] of valid) expect(schema.safeParse({ ...p, [key]: 'x' }).success).toBe(false);
  });

  it('refuses a kind outside the four, a count outside 0–999, an unreal date, another actor', () => {
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, kind: 'market' }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, expected_people: 1000 }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, expected_people: -1 }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, expected_people: 1.5 }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, planned_on: '2026-02-31' }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, actor: 'operator' }).success).toBe(false);
    expect(FieldWorkerVisitPlannedPayloadSchema.safeParse({ ...planned, district: '  ' }).success).toBe(false);
    expect(FieldWorkerVisitCompletedPayloadSchema.safeParse({ ...completed, met_people: 1000 }).success).toBe(false);
    expect(FieldWorkerVisitCancelledPayloadSchema.safeParse({ ...cancelled, met_people: 1 }).success).toBe(false);
  });
});

describe('the opaque CHECK token (I3)', () => {
  const client = {} as pg.PoolClient;

  it('APPLY without a checked token does not compile, and a forged token is refused at run time', async () => {
    // @ts-expect-error — an object literal is not a CheckedVisitAct (its brand symbol is module-private).
    await expect(planVisit(client, {}, { actorId: WORKER })).rejects.toBeInstanceOf(FieldWorkerVisitTokenInvalidError);
    // @ts-expect-error — a string is not a CheckedVisitAct.
    await expect(changeVisit(client, 'token', { actorId: WORKER })).rejects.toBeInstanceOf(FieldWorkerVisitTokenInvalidError);
    const forged = Object.freeze({}) as unknown as CheckedVisitAct<'complete'>;
    await expect(completeVisit(client, forged, { actorId: WORKER })).rejects.toBeInstanceOf(FieldWorkerVisitTokenInvalidError);
    await expect(cancelVisit(client, forged as unknown as CheckedVisitAct<'cancel'>, { actorId: WORKER })).rejects.toBeInstanceOf(
      FieldWorkerVisitTokenInvalidError,
    );
  });

  it('a token for one act cannot be applied as another (types)', () => {
    const t = Object.freeze({}) as unknown as CheckedVisitAct<'cancel'>;
    // @ts-expect-error — a cancel token is not a plan token.
    const misuse: Parameters<typeof planVisit>[1] = t;
    expect(misuse).toBe(t);
  });
});

describe('the barrel (I3) — the projector stays private', () => {
  it('exports the APPLY writers and the check, NOT projectVisitPlanned / projectVisitTransition', () => {
    const keys = Object.keys(fieldWorkerBarrel);
    for (const k of ['checkVisitAct', 'planVisit', 'changeVisit', 'completeVisit', 'cancelVisit', 'listVisits', 'nextVisitsForHome', 'getVisit']) {
      expect(keys, k).toContain(k);
    }
    expect(keys).not.toContain('projectVisitPlanned');
    expect(keys).not.toContain('projectVisitTransition');
  });
});

describe('the (date, id) cursor (QC2 (c), F26)', () => {
  it('round-trips the anchor and re-brands the id', () => {
    const c = { plannedOn: '2027-01-31', visitId: fieldWorkerVisitId(VISIT) };
    expect(decodeVisitPageCursor(encodeVisitPageCursor(c))).toEqual(c);
  });

  it('refuses a cursor that is not ours — a timestamp of another shape, garbage, a non-string', () => {
    const otherShape = Buffer.from(JSON.stringify({ c: '2026-12-08 10:00:00+00', w: VISIT }), 'utf8').toString('base64url');
    for (const bad of [otherShape, 'not-a-cursor', '', 42, null]) {
      expect(() => decodeVisitPageCursor(bad)).toThrow(FieldWorkerCursorInvalidError);
    }
  });
});
