// Story 13.3c — a field worker's OWN visit plan, through the five routes and `/me` (Task 3.3; AC1–AC4, AC6, AC14; I2, I3, I6, I7, I8).
// Live DB; skips without DATABASE_URL. Own-committing (each write goes through `withCompensatingAudit` on the service pool): every test
// uses fresh Pariwars and asserts by its own ids. Workers are seeded as the 13.3b people spec seeds them and sign in through the real
// OTP. `today` is READ FROM THE DB (TR9). Every 401 / 403 / 404 leg sends a VALID body (schema validation runs before the preHandlers).
// Code review 2026-12-09 — the write legs pin the audit SINK at zero emits (one chained line, ⛔ also an emit — I6); the `self_plan` hook
// has no runtime-denial leg BY CONSTRUCTION (see `unit/field-worker-visit-route-guards.test.ts`); `nextVisits` excludes a terminal visit dated today or later; complete / cancel replay by key and
// the key is per ACT; the forced-interleaving legs wait on sessions blocked BEHIND THEIR OWN holder (⛔ a database-wide lock-wait count).
// Decision `-567` (code review D1): the home's next visits are an OPTIONAL list — a DATABASE failure of that one read answers 200 with the
// code and `nextVisits: null`, a bug in OUR code stays a 500, and the helper leaves a REAL aborted transaction usable and a REAL timeout bounded.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { encryption, fieldWorker, questionnaireVersions } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { encryptMobile, mobileBlindIndex, normalizeMobile } from '../../src/modules/auth/shared/mobile-index.js';
import { requestContextStorage } from '../../src/middleware/request-context/index.js';
import { nextVisitsOrNull } from '../../src/modules/field-worker-self/next-visits.js';
import { payloadHash } from '../../src/modules/field-worker/write-support.js';
import { ADMIN_SESSION_COOKIE } from '../../src/plugins/session/index.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

type Json = Record<string, unknown>;
const ORIGIN = { origin: 'http://localhost:3001' };
const VISITS = '/api/v1/field-worker/me/visits';
const ME = '/api/v1/field-worker/me';

function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}
const randomCode = (): string => String(100000 + Math.floor(Math.random() * 900000));

describe.skipIf(!hasDatabase)('Story 13.3c — the field worker’s visit plan (live DB)', { timeout: 120_000 }, () => {
  let t: TestApp;
  const pariwars: string[] = [];
  const apps: TestApp[] = [];

  beforeAll(async () => {
    t = await createTestApp();
  });

  afterAll(async () => {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const users = (await c.query<{ id: string }>('SELECT user_id AS id FROM field_worker_logins WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      await c.query('DELETE FROM field_worker_refresh_tokens WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM role_grants WHERE user_id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM field_worker_logins WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM field_worker_login_index WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_attribution_codes WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM events_log WHERE stream_id IN (SELECT visit_id FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1))', [pariwars]);
      // Story 13.6 (0246) — the patterns go first: replica mode disables their FK, and an orphan would feed a later sweep or queue read.
      await c.query('DELETE FROM field_worker_signals WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      for (const table of ['member_identities', 'events_log', 'members', 'pariwar_passport']) {
        await c.query(`DELETE FROM ${table} WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    for (const a of apps) await teardown(a);
    await teardown(t);
  }, 60_000);

  async function freshPariwar(app: TestApp = t): Promise<string> {
    const pid = randomUUID();
    pariwars.push(pid);
    await app.pool.query(
      `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
         VALUES ($1, 'Visits Pariwar', 'Visits Pariwar', 'Visits Trust', $2, 'hi')`,
      [pid, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
    );
    return pid;
  }

  async function seedWorker(pid: string, mobile: string, o: { district?: string; app?: TestApp } = {}): Promise<{ id: string }> {
    const app = o.app ?? t;
    const id = randomUUID();
    const c = await app.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id, approved_by_display)
           VALUES ($1, $2, 'enc:v1:seed-name', 'enc:v1:seed-mobile', $3, $4, 'Seed Admin', 'active', 1, 'completed', $5, $6, 'Seed Approver')`,
        [id, pid, `seed-${id}`, randomUUID(), o.district ?? 'Patna', randomUUID()],
      );
      await c.query("SET LOCAL session_replication_role = 'origin'");
      await c.query('INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts) VALUES ($1, $2, $3, 1)', [pid, id, randomCode()]);
      const hash = await encryption.fieldWorkerLoginIndex(normalizeMobile(mobile) as string, app.deps.encryption);
      await c.query('INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)', [id, pid, hash]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return { id };
  }

  async function signIn(mobile: string, app: TestApp = t): Promise<string> {
    const r = await app.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile }, headers: ORIGIN });
    expect(r.statusCode).toBe(200);
    const v = await app.app.inject({
      method: 'POST',
      url: '/api/v1/member/auth/otp/verify',
      payload: { mobile, otp: app.stepUpDelivery.last!.code, deviceId: `phone-${randomUUID()}` },
      headers: ORIGIN,
    });
    const body = v.json() as Json;
    expect(body.sessionType, JSON.stringify(body)).toBe('field_worker_session');
    return body.accessToken as string;
  }

  /** A signed-in active worker in a fresh Pariwar. */
  async function worker(o: { pid?: string; district?: string } = {}): Promise<{ pid: string; id: string; token: string; mobile: string }> {
    const pid = o.pid ?? (await freshPariwar());
    const mobile = randomMobile();
    const { id } = await seedWorker(pid, mobile, o.district === undefined ? {} : { district: o.district });
    return { pid, id, token: await signIn(mobile), mobile };
  }

  interface Res {
    status: number;
    body: Json;
    headers: Record<string, unknown>;
  }
  async function req(
    method: 'GET' | 'POST',
    url: string,
    o: { token?: string; body?: unknown; key?: string | null; raw?: string; headers?: Record<string, string>; app?: TestApp } = {},
  ): Promise<Res> {
    const headers: Record<string, string> = { ...ORIGIN, ...(o.headers ?? {}) };
    if (o.token !== undefined) headers['authorization'] = `Bearer ${o.token}`;
    if (method === 'POST' && o.key !== null) headers['idempotency-key'] = o.key ?? randomUUID();
    if (o.raw !== undefined) headers['content-type'] = 'application/json';
    const res = await (o.app ?? t).app.inject({
      method,
      url,
      headers,
      ...(o.raw !== undefined ? { payload: o.raw } : o.body !== undefined ? { payload: o.body as Json } : {}),
    });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body, headers: res.headers as Record<string, unknown> };
  }
  const code = (r: Res) => (r.body['error'] as { code?: string } | undefined)?.code;
  const visitOf = (r: Res) => r.body['visit'] as Json;

  /**
   * Sessions blocked — directly, or behind another waiter — by the transaction of backend `holderPid`. ⛔ NOT a database-wide count of
   * `wait_event_type = 'Lock'`: any other suite blocked on a worker row satisfies that, the holder commits before THIS test's requests
   * are waiting, and the leg passes without the interleaving it claims to force. The second waiter on a row waits on the FIRST, not on
   * the holder — hence the walk.
   */
  async function blockedBehind(holderPid: number): Promise<number> {
    const r = await t.pool.query<{ n: string }>(
      `WITH RECURSIVE chain(pid) AS (
         SELECT pid FROM pg_stat_activity WHERE $1::int = ANY(pg_blocking_pids(pid))
         UNION
         SELECT a.pid FROM pg_stat_activity a JOIN chain c ON c.pid = ANY(pg_blocking_pids(a.pid))
       ) SELECT count(*) AS n FROM chain`,
      [holderPid],
    );
    return Number(r.rows[0]!.n);
  }

  async function dayPlus(n: number): Promise<string> {
    return (await t.pool.query<{ d: string }>(`SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date + $1::int)::text AS d`, [n])).rows[0]!.d;
  }

  const plan = (token: string, body: Json, key?: string) => req('POST', VISITS, { token, body, ...(key === undefined ? {} : { key }) });
  const actOn = (token: string, visitId: string, act: 'change' | 'complete' | 'cancel', body: unknown, key?: string) =>
    act === 'cancel' && body === undefined
      ? req('POST', `${VISITS}/${visitId}/cancel`, { token, raw: '{}', ...(key === undefined ? {} : { key }) })
      : req('POST', `${VISITS}/${visitId}/${act}`, { token, body, ...(key === undefined ? {} : { key }) });

  async function rows(pid: string): Promise<Json[]> {
    return (await t.pool.query('SELECT visit_id, field_worker_id, planned_on::text, kind, district, expected_people, status, met_people, state_event_version FROM field_worker_visit_plans WHERE pariwar_id = $1 ORDER BY created_at, visit_id', [pid])).rows;
  }
  async function visitEvents(pid: string): Promise<Array<{ stream_id: string; event_type: string; event_version: string }>> {
    return (
      await t.pool.query<{ stream_id: string; event_type: string; event_version: string }>(
        `SELECT stream_id, event_type, event_version FROM events_log WHERE pariwar_id = $1 AND event_type LIKE 'field\\_worker\\_visit.%' ORDER BY occurred_at, event_version`,
        [pid],
      )
    ).rows;
  }
  async function visitAudit(pid: string): Promise<Array<{ action: string; actor_role: string; resource_locator: string; request_payload_hash: string; response_status: number }>> {
    return (
      await t.pool.query(
        `SELECT action, actor_role, resource_locator, request_payload_hash, response_status FROM audit_log_entries
          WHERE pariwar_id = $1 AND action LIKE 'field\\_worker\\_visit.%' ORDER BY seq`,
        [pid],
      )
    ).rows;
  }

  // ── AC1 — plan ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC1: plan → 201 { visit }, the district copied, ONE event on the visit stream, ONE chained audit line (ids + act only); a replay with the same key returns the same visit and writes nothing', async () => {
    const w = await worker({ district: 'Gaya' });
    const on = await dayPlus(3);
    const key = randomUUID();
    const sinkBefore = t.auditSink.events.length;
    const r = await plan(w.token, { plannedOn: on, kind: 'school_visit', expectedPeople: 12 }, key);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    expect(r.headers['cache-control']).toBe('no-store');
    const v = visitOf(r);
    expect(Object.keys(v).sort()).toEqual(['expectedPeople', 'kind', 'metPeople', 'plannedOn', 'status', 'visitId']);
    expect(v).toMatchObject({ plannedOn: on, kind: 'school_visit', expectedPeople: 12, status: 'planned', metPeople: null });
    expect(await rows(w.pid)).toEqual([
      { visit_id: v.visitId, field_worker_id: w.id, planned_on: on, kind: 'school_visit', district: 'Gaya', expected_people: 12, status: 'planned', met_people: null, state_event_version: '1' },
    ]);
    expect(await visitEvents(w.pid)).toEqual([{ stream_id: v.visitId, event_type: 'field_worker_visit.planned', event_version: '1' }]);
    const lines = await visitAudit(w.pid);
    expect(lines).toEqual([
      {
        action: 'field_worker_visit.planned',
        actor_role: 'field_worker',
        resource_locator: `field_worker/${w.id}/visit/${v.visitId as string}`,
        request_payload_hash: payloadHash({ field_worker_id: w.id, visit_id: v.visitId, act: 'plan' }),
        response_status: 200,
      },
    ]);
    // ⛔ the body in the hash (I6): the same ids + act hash whatever the date, kind or count.
    expect(lines[0]!.request_payload_hash).not.toBe(payloadHash({ field_worker_id: w.id, plannedOn: on, kind: 'school_visit', expectedPeople: 12 }));
    // The replay.
    const again = await plan(w.token, { plannedOn: on, kind: 'school_visit', expectedPeople: 12 }, key);
    expect(again.status).toBe(201);
    expect(visitOf(again).visitId).toBe(v.visitId);
    expect(await rows(w.pid)).toHaveLength(1);
    expect(await visitEvents(w.pid)).toHaveLength(1);
    expect(await visitAudit(w.pid)).toHaveLength(1);
    // I6 — a write is ONE chained line and ⛔ ALSO an emit (two production rows for one act); a CapturingAuditSink would hide a second one
    // unless the sink's own count is pinned.
    expect(t.auditSink.events.slice(sinkBefore)).toEqual([]);
  });

  it('AC1: the IST window (today and +90 admitted; yesterday and +91 ⇒ 422 visit_invalid) — the day read from the DB (TR9); no row, no event, NO chained visit line', async () => {
    const w = await worker();
    for (const n of [0, 90]) expect((await plan(w.token, { plannedOn: await dayPlus(n), kind: 'other', expectedPeople: 0 })).status, String(n)).toBe(201);
    for (const n of [-1, 91]) {
      const r = await plan(w.token, { plannedOn: await dayPlus(n), kind: 'other', expectedPeople: 0 });
      expect(r.status, String(n)).toBe(422);
      expect(code(r)).toBe('field_worker.visit_invalid');
    }
    expect(await rows(w.pid)).toHaveLength(2);
    expect(await visitEvents(w.pid)).toHaveLength(2);
    expect((await visitAudit(w.pid)).map((l) => l.action)).toEqual(['field_worker_visit.planned', 'field_worker_visit.planned']);
  });

  it('AC1 / C7: a malformed body is 400 request.validation (metPeople, an unknown key, a kind outside four, a count outside 0–999, an unreal date); no key ⇒ 400 idempotency_key_required', async () => {
    const w = await worker();
    const good = { plannedOn: await dayPlus(1), kind: 'union_hall', expectedPeople: 5 };
    for (const bad of [
      { ...good, metPeople: 3 },
      { ...good, place: 'School' },
      { ...good, kind: 'market' },
      { ...good, expectedPeople: 1000 },
      { ...good, expectedPeople: -1 },
      { ...good, plannedOn: '2026-02-31' },
    ]) {
      const r = await plan(w.token, bad);
      expect(r.status, JSON.stringify(bad)).toBe(400);
      expect(code(r)).toBe('request.validation');
    }
    const noKey = await req('POST', VISITS, { token: w.token, body: good, key: null });
    expect(noKey.status).toBe(400);
    expect(code(noKey)).toBe('field_worker.idempotency_key_required');
    expect(await rows(w.pid)).toEqual([]);
    expect(await visitAudit(w.pid)).toEqual([]);
  });

  it('AC1 (QC2 (d)): the 101st planned visit ⇒ 422 visit_limit, no row, no line; a cancelled one frees a slot', async () => {
    const w = await worker();
    const on = await dayPlus(10);
    // 99 seeded through the real command path is slow over HTTP; seed 99 rows + their genesis events through the guarded writer, then
    // the 100th through the route.
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.field_worker_visit_writer = 'on'");
      for (let n = 0; n < 99; n += 1) {
        const id = randomUUID();
        await c.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id) VALUES ($1, 'field_worker_visit.planned', $2, 1, $3, $4)`,
          [id, JSON.stringify({ from_status: null, to_status: 'planned', actor: 'field_worker', field_worker_id: w.id, planned_on: on, kind: 'other', expected_people: 1, district: 'Patna' }), randomUUID(), w.pid],
        );
        await c.query(
          `INSERT INTO field_worker_visit_plans (visit_id, pariwar_id, field_worker_id, planned_on, kind, district, expected_people, status, state_event_version)
             VALUES ($1, $2, $3, $4, 'other', 'Patna', 1, 'planned', 1)`,
          [id, w.pid, w.id, on],
        );
      }
      await c.query('COMMIT');
    } finally {
      c.release();
    }
    const hundredth = await plan(w.token, { plannedOn: on, kind: 'other', expectedPeople: 1 });
    expect(hundredth.status).toBe(201);
    const over = await plan(w.token, { plannedOn: on, kind: 'other', expectedPeople: 1 });
    expect(over.status).toBe(422);
    expect(code(over)).toBe('field_worker.visit_limit');
    expect(await rows(w.pid)).toHaveLength(100);
    expect(await visitAudit(w.pid)).toHaveLength(1);
    expect((await actOn(w.token, visitOf(hundredth).visitId as string, 'cancel', undefined)).status).toBe(200);
    expect((await plan(w.token, { plannedOn: on, kind: 'other', expectedPeople: 1 })).status).toBe(201);
  });

  // ── AC2 — change / complete / cancel ──────────────────────────────────────────────────────────────────────────────────────────────

  it('AC2: change (window re-checked) → complete (stored date ≤ today, metPeople) → any act ⇒ 409 visit_closed; each act one event + one line; replays write nothing', async () => {
    const w = await worker();
    const sinkBefore = t.auditSink.events.length;
    const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(4), kind: 'school_visit', expectedPeople: 10 })).visitId as string;
    const far = await actOn(w.token, id, 'change', { plannedOn: await dayPlus(91), kind: 'other', expectedPeople: 1 });
    expect([far.status, code(far)]).toEqual([422, 'field_worker.visit_invalid']);
    // Complete before the date ⇒ 422.
    const early = await actOn(w.token, id, 'complete', { metPeople: 3 });
    expect([early.status, code(early)]).toEqual([422, 'field_worker.visit_invalid']);
    const today = await dayPlus(0);
    const key = randomUUID();
    const ch = await actOn(w.token, id, 'change', { plannedOn: today, kind: 'teacher_meetup', expectedPeople: 30 }, key);
    expect(ch.status).toBe(200);
    expect(visitOf(ch)).toEqual({ visitId: id, plannedOn: today, kind: 'teacher_meetup', expectedPeople: 30, status: 'planned', metPeople: null });
    expect((await actOn(w.token, id, 'change', { plannedOn: today, kind: 'teacher_meetup', expectedPeople: 30 }, key)).status).toBe(200); // replay
    const done = await actOn(w.token, id, 'complete', { metPeople: 27 });
    expect(visitOf(done)).toMatchObject({ status: 'done', metPeople: 27 });
    for (const [act, body] of [
      ['cancel', undefined],
      ['complete', { metPeople: 1 }],
      ['change', { plannedOn: today, kind: 'other', expectedPeople: 1 }],
    ] as const) {
      const r = await actOn(w.token, id, act, body);
      expect([r.status, code(r)], act).toEqual([409, 'field_worker.visit_closed']);
    }
    expect((await visitEvents(w.pid)).map((e) => [e.event_type, e.event_version])).toEqual([
      ['field_worker_visit.planned', '1'],
      ['field_worker_visit.changed', '2'],
      ['field_worker_visit.completed', '3'],
    ]);
    expect((await visitAudit(w.pid)).map((l) => [l.action, l.request_payload_hash])).toEqual([
      ['field_worker_visit.planned', payloadHash({ field_worker_id: w.id, visit_id: id, act: 'plan' })],
      ['field_worker_visit.changed', payloadHash({ field_worker_id: w.id, visit_id: id, act: 'change' })],
      ['field_worker_visit.completed', payloadHash({ field_worker_id: w.id, visit_id: id, act: 'complete' })],
    ]);
    // I6 — plan, change, complete AND every handler refusal (422, 409) emit nothing: the chained line is the only record of a write.
    expect(t.auditSink.events.slice(sinkBefore)).toEqual([]);
  });

  it('AC2: complete and cancel REPLAY by key (the recorded answer; no second event or line); the key is per ACT — the same key on a different act is ⛔ a replay', async () => {
    const w = await worker();
    const today = await dayPlus(0);
    const sinkBefore = t.auditSink.events.length; // round 2 — a SUCCESSFUL cancel (and complete, and both replays) sit inside the window too
    const a = visitOf(await plan(w.token, { plannedOn: today, kind: 'other', expectedPeople: 2 })).visitId as string;
    const doneKey = randomUUID();
    const done1 = await actOn(w.token, a, 'complete', { metPeople: 2 }, doneKey);
    const done2 = await actOn(w.token, a, 'complete', { metPeople: 2 }, doneKey);
    expect([done1.status, done2.status]).toEqual([200, 200]);
    expect(visitOf(done2)).toEqual(visitOf(done1));
    const b = visitOf(await plan(w.token, { plannedOn: today, kind: 'other', expectedPeople: 3 })).visitId as string;
    const cancelKey = randomUUID();
    const cancel1 = await actOn(w.token, b, 'cancel', undefined, cancelKey);
    const cancel2 = await actOn(w.token, b, 'cancel', undefined, cancelKey);
    expect([cancel1.status, cancel2.status]).toEqual([200, 200]);
    expect(visitOf(cancel2)).toEqual(visitOf(cancel1));
    expect((await visitEvents(w.pid)).map((e) => e.event_type).sort()).toEqual(
      ['field_worker_visit.cancelled', 'field_worker_visit.completed', 'field_worker_visit.planned', 'field_worker_visit.planned'],
    );
    expect((await visitAudit(w.pid)).map((l) => l.action).sort()).toEqual(
      ['field_worker_visit.cancelled', 'field_worker_visit.completed', 'field_worker_visit.planned', 'field_worker_visit.planned'],
    );
    // One key, two acts on one visit: the second is its OWN act, not the first's recorded answer.
    const c = visitOf(await plan(w.token, { plannedOn: today, kind: 'other', expectedPeople: 4 })).visitId as string;
    const shared = randomUUID();
    const changed = await actOn(w.token, c, 'change', { plannedOn: today, kind: 'union_hall', expectedPeople: 5 }, shared);
    const completed = await actOn(w.token, c, 'complete', { metPeople: 5 }, shared);
    expect(visitOf(changed)).toMatchObject({ status: 'planned', kind: 'union_hall' });
    expect(visitOf(completed), JSON.stringify(completed.body)).toMatchObject({ status: 'done', metPeople: 5 });
    expect(t.auditSink.events.slice(sinkBefore)).toEqual([]); // I6 — plan, change, complete, cancel and the replays emit NOTHING
  });

  it('AC2 / C7: cancel takes a strict {} (injected as JSON); `{ metPeople }` and a missing metPeople on complete ⇒ 400; a non-UUID :visitId ⇒ 400; cancel then 409', async () => {
    const w = await worker();
    const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 2 })).visitId as string;
    for (const r of [
      await req('POST', `${VISITS}/${id}/cancel`, { token: w.token, body: { metPeople: 1 } }),
      await req('POST', `${VISITS}/${id}/complete`, { token: w.token, body: {} }),
      await req('POST', `${VISITS}/${id}/complete`, { token: w.token, body: { metPeople: 1000 } }),
      await req('POST', `${VISITS}/not-a-uuid/cancel`, { token: w.token, raw: '{}' }),
    ]) {
      expect([r.status, code(r)]).toEqual([400, 'request.validation']);
    }
    const c = await actOn(w.token, id, 'cancel', undefined);
    expect(visitOf(c)).toMatchObject({ visitId: id, status: 'cancelled', metPeople: null });
    expect([(await actOn(w.token, id, 'cancel', undefined)).status]).toEqual([409]);
    expect((await visitAudit(w.pid)).map((l) => l.action)).toEqual(['field_worker_visit.planned', 'field_worker_visit.cancelled']);
  });

  it('AC2: complete vs cancel racing — FORCED interleaving on the worker lock: one terminal state, exactly one 409 visit_closed', async () => {
    const w = await worker();
    const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 2 })).visitId as string;
    const holder = await t.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM field_workers WHERE field_worker_id = $1 FOR UPDATE', [w.id]);
      const holderPid = (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      const complete = actOn(w.token, id, 'complete', { metPeople: 2 });
      const cancel = actOn(w.token, id, 'cancel', undefined);
      // Both requests block behind THIS holder on the worker row before either reads the visit.
      for (let i = 0; ; i += 1) {
        if ((await blockedBehind(holderPid)) >= 2) break;
        if (i > 200) throw new Error('the two acts never blocked on the worker lock');
        await new Promise((r) => setTimeout(r, 25));
      }
      await holder.query('COMMIT');
      const results = await Promise.all([complete, cancel]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([200, 409]);
      expect(results.filter((r) => r.status === 409).map(code)).toEqual(['field_worker.visit_closed']);
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined); // round 3 — else a failed poll returns the client idle-in-transaction, still holding the row
      holder.release();
    }
    const [row] = await rows(w.pid);
    expect(['done', 'cancelled']).toContain(row!.status);
    expect(await visitEvents(w.pid)).toHaveLength(2);
    expect((await visitAudit(w.pid)).filter((l) => l.action !== 'field_worker_visit.planned')).toHaveLength(1);
  });

  it('the lock-wait helper counts ONLY the sessions behind ITS holder — a pair waiting behind ANOTHER holder does not satisfy it (the old database-wide poll did)', async () => {
    const x = await worker();
    const y = await worker();
    const hx = await t.pool.connect();
    const hy = await t.pool.connect();
    const waiters: Array<Promise<unknown>> = [];
    try {
      for (const [h, w] of [[hx, x], [hy, y]] as const) {
        await h.query('BEGIN');
        await h.query('SELECT 1 FROM field_workers WHERE field_worker_id = $1 FOR UPDATE', [w.id]);
      }
      const pidX = (await hx.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      const pidY = (await hy.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      // Two waiters on worker Y's row — the SAME statement text the old poll matched.
      for (let n = 0; n < 2; n += 1) waiters.push(t.pool.query('SELECT 1 FROM field_workers WHERE field_worker_id = $1 FOR UPDATE', [y.id]));
      for (let i = 0; (await blockedBehind(pidY)) < 2; i += 1) {
        if (i > 200) throw new Error('the two waiters never blocked');
        await new Promise((r) => setTimeout(r, 25));
      }
      const unscoped = await t.pool.query<{ n: string }>(
        `SELECT count(*) AS n FROM pg_stat_activity WHERE wait_event_type = 'Lock' AND query ILIKE '%FROM field_workers%FOR UPDATE%' AND pid <> pg_backend_pid()`,
      );
      expect(Number(unscoped.rows[0]!.n)).toBeGreaterThanOrEqual(2); // what the old poll would have read for X's holder
      expect(await blockedBehind(pidX)).toBe(0); // …and what the scoped helper reads
      expect(await blockedBehind(pidY)).toBe(2);
    } finally {
      await hy.query('COMMIT').catch(() => undefined);
      await Promise.allSettled(waiters); // ⛔ `all`: a rejecting waiter would skip the two releases below and leak a connection with an open transaction
      await hx.query('COMMIT').catch(() => undefined);
      hx.release();
      hy.release();
    }
  });

  // ── AC3 / I2 — own data only ──────────────────────────────────────────────────────────────────────────────────────────────────────

  it('I2: two workers, two districts, two Pariwars — every act on the other’s visit ⇒ 404 visit_not_found (never 403, never closed), every list without it', async () => {
    const a = await worker({ district: 'Patna' });
    const b = await worker({ pid: a.pid, district: 'Gaya' }); // same Pariwar, other district
    const c = await worker({ district: 'Nalanda' }); // another Pariwar
    const today = await dayPlus(0);
    const ids = {
      a: visitOf(await plan(a.token, { plannedOn: today, kind: 'other', expectedPeople: 1 })).visitId as string,
      b: visitOf(await plan(b.token, { plannedOn: today, kind: 'other', expectedPeople: 1 })).visitId as string,
      c: visitOf(await plan(c.token, { plannedOn: today, kind: 'other', expectedPeople: 1 })).visitId as string,
    };
    // A closed foreign visit too: still 404, never 409 (existence before status).
    expect((await actOn(b.token, ids.b, 'cancel', undefined)).status).toBe(200);
    for (const [who, theirs] of [
      [a, ids.b],
      [a, ids.c],
      [b, ids.a],
      [c, ids.a],
      [a, randomUUID()],
    ] as const) {
      for (const [act, body] of [
        ['change', { plannedOn: today, kind: 'other', expectedPeople: 1 }],
        ['complete', { metPeople: 1 }],
        ['cancel', undefined],
      ] as const) {
        const r = await actOn(who.token, theirs, act, body);
        expect([r.status, code(r)], `${act} ${theirs}`).toEqual([404, 'field_worker.visit_not_found']);
      }
    }
    for (const who of [a, b, c]) {
      const seen = [
        ...((await req('GET', `${VISITS}?view=upcoming`, { token: who.token })).body['items'] as Json[]),
        ...((await req('GET', `${VISITS}?view=past`, { token: who.token })).body['items'] as Json[]),
        ...((await req('GET', ME, { token: who.token })).body['nextVisits'] as Json[]),
      ].map((v) => v.visitId);
      const own = who === a ? ids.a : who === b ? ids.b : ids.c;
      expect(new Set(seen)).toEqual(new Set([own]));
    }
    // Every row and event is unchanged by the refused acts.
    expect((await visitEvents(a.pid)).length + (await visitEvents(c.pid)).length).toBe(4);
  });

  it('AC3: no token / garbage / a MEMBER token / an admin cookie ⇒ 401 on every /me/visits route (valid bodies)', async () => {
    const w = await worker();
    const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 1 })).visitId as string;
    const memberMobile = randomMobile();
    const memberId = randomUUID();
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [memberId, w.pid]);
    await t.pool.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`, [
      memberId,
      w.pid,
      await encryptMobile(normalizeMobile(memberMobile) as string, t.deps.encryption),
      await mobileBlindIndex(memberMobile, t.deps.encryption),
    ]);
    await t.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile: memberMobile }, headers: ORIGIN });
    const mv = await t.app.inject({
      method: 'POST',
      url: '/api/v1/member/auth/otp/verify',
      payload: { mobile: memberMobile, otp: t.stepUpDelivery.last!.code, deviceId: 'member-phone' },
      headers: ORIGIN,
    });
    const memberToken = (mv.json() as Json).accessToken as string;
    expect(typeof memberToken).toBe('string');
    const adminCookie = { cookie: `${ADMIN_SESSION_COOKIE}=s%3Aforged.signature` };
    const today = await dayPlus(0);
    const routes: Array<[string, (token?: string, headers?: Record<string, string>) => Promise<Res>]> = [
      ['list', (token, headers) => req('GET', `${VISITS}?view=upcoming`, { ...(token ? { token } : {}), ...(headers ? { headers } : {}) })],
      ['plan', (token, headers) => req('POST', VISITS, { ...(token ? { token } : {}), body: { plannedOn: today, kind: 'other', expectedPeople: 1 }, ...(headers ? { headers } : {}) })],
      ['change', (token, headers) => req('POST', `${VISITS}/${id}/change`, { ...(token ? { token } : {}), body: { plannedOn: today, kind: 'other', expectedPeople: 1 }, ...(headers ? { headers } : {}) })],
      ['complete', (token, headers) => req('POST', `${VISITS}/${id}/complete`, { ...(token ? { token } : {}), body: { metPeople: 1 }, ...(headers ? { headers } : {}) })],
      ['cancel', (token, headers) => req('POST', `${VISITS}/${id}/cancel`, { ...(token ? { token } : {}), raw: '{}', ...(headers ? { headers } : {}) })],
    ];
    for (const [name, send] of routes) {
      for (const [what, r] of [
        ['no token', await send()],
        ['garbage', await send('not-a-jwt')],
        ['member token', await send(memberToken)],
        ['admin cookie', await send(undefined, adminCookie)],
      ] as const) {
        expect(r.status, `${name}: ${what}`).toBe(401);
      }
    }
    expect(await rows(w.pid)).toHaveLength(1);
  });

  // ── AC4 / I3 — the state inside the write ─────────────────────────────────────────────────────────────────────────────────────────

  it('I3 / AC4: a worker suspended AFTER the guard ran (while the write waits on the worker lock) ⇒ 403 not_active; no row, no event, ZERO visit audit lines', async () => {
    const w = await worker();
    const holder = await t.pool.connect();
    let r: Res;
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM field_workers WHERE field_worker_id = $1 FOR UPDATE', [w.id]);
      const holderPid = (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      const pending = plan(w.token, { plannedOn: await dayPlus(1), kind: 'other', expectedPeople: 1 });
      for (let i = 0; ; i += 1) {
        if ((await blockedBehind(holderPid)) >= 1) break;
        if (i > 200) throw new Error('the plan never blocked on the worker lock');
        await new Promise((res) => setTimeout(res, 25));
      }
      // The guard has already passed (it reads without a lock); suspend the worker on the lock holder, then let the write go.
      await holder.query("SET LOCAL session_replication_role = 'replica'");
      await holder.query(
        "UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review', state_event_version = state_event_version + 1 WHERE field_worker_id = $1",
        [w.id],
      );
      await holder.query('COMMIT');
      r = await pending;
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined); // round 3 — else a failed poll returns the client idle-in-transaction, still holding the row
      holder.release();
    }
    expect([r.status, code(r)]).toEqual([403, 'field_worker.not_active']);
    expect(await rows(w.pid)).toEqual([]);
    expect(await visitEvents(w.pid)).toEqual([]);
    expect(await visitAudit(w.pid)).toEqual([]);
    // The next request is the guard's neutral refusal (13.3a's path).
    const next = await req('GET', `${VISITS}?view=upcoming`, { token: w.token });
    expect([next.status, code(next)]).toEqual([403, 'field_worker.not_active']);
  });

  it('I6: every HANDLER refusal (403 in-write, 404, 409, 422) writes ZERO chained field_worker_visit.* lines', async () => {
    const w = await worker();
    const today = await dayPlus(0);
    const id = visitOf(await plan(w.token, { plannedOn: today, kind: 'other', expectedPeople: 1 })).visitId as string;
    await actOn(w.token, id, 'cancel', undefined);
    const before = (await visitAudit(w.pid)).length;
    expect((await actOn(w.token, randomUUID(), 'cancel', undefined)).status).toBe(404);
    expect((await actOn(w.token, id, 'cancel', undefined)).status).toBe(409);
    expect((await plan(w.token, { plannedOn: await dayPlus(91), kind: 'other', expectedPeople: 1 })).status).toBe(422);
    expect(await visitAudit(w.pid)).toHaveLength(before);
    expect((await t.pool.query("SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE '%\\_rolled\\_back'", [w.pid])).rows).toEqual([]);
  });

  // ── AC6 — the read, `/me` ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC6: GET ?view=upcoming|past — keyset pages of `limit`, one self_visits_read emit per read (⛔ a chained line), no-store; a bad cursor ⇒ 400 before the emit; a missing view ⇒ 400', async () => {
    const w = await worker();
    const ids: string[] = [];
    for (const n of [5, 1, 3, 1, 0]) ids.push(visitOf(await plan(w.token, { plannedOn: await dayPlus(n), kind: 'other', expectedPeople: n })).visitId as string);
    await actOn(w.token, ids[4]!, 'complete', { metPeople: 4 });
    await actOn(w.token, ids[2]!, 'cancel', undefined);
    const expected = (await t.pool.query<{ visit_id: string }>(`SELECT visit_id FROM field_worker_visit_plans WHERE field_worker_id = $1 AND status = 'planned' ORDER BY planned_on, visit_id`, [w.id])).rows.map((r) => r.visit_id);
    const emitsBefore = t.auditSink.events.length;
    const p1 = await req('GET', `${VISITS}?view=upcoming&limit=2`, { token: w.token });
    expect(p1.status).toBe(200);
    expect(p1.headers['cache-control']).toBe('no-store');
    const p2 = await req('GET', `${VISITS}?view=upcoming&limit=2&cursor=${encodeURIComponent(p1.body['nextCursor'] as string)}`, { token: w.token });
    expect([...(p1.body['items'] as Json[]), ...(p2.body['items'] as Json[])].map((v) => v.visitId)).toEqual(expected);
    expect(p2.body['nextCursor']).toBeNull();
    const past = await req('GET', `${VISITS}?view=past`, { token: w.token });
    expect((past.body['items'] as Json[]).map((v) => [v.visitId, v.status])).toEqual([
      [ids[2], 'cancelled'],
      [ids[4], 'done'],
    ]);
    expect(t.auditSink.events.slice(emitsBefore).map((e) => [e.type, e.resourceLocator])).toEqual([
      ['field_worker.self_visits_read', `field_worker:${w.id}`],
      ['field_worker.self_visits_read', `field_worker:${w.id}`],
      ['field_worker.self_visits_read', `field_worker:${w.id}`],
    ]);
    expect((await t.pool.query("SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.self_visits_read'", [w.pid])).rows).toEqual([]);
    const emitsMid = t.auditSink.events.length;
    const bad = await req('GET', `${VISITS}?view=upcoming&cursor=garbage`, { token: w.token });
    expect([bad.status, code(bad)]).toEqual([400, 'field_worker.cursor_invalid']);
    expect([(await req('GET', VISITS, { token: w.token })).status]).toEqual([400]);
    expect([(await req('GET', `${VISITS}?view=upcoming&limit=26`, { token: w.token })).status]).toEqual([400]);
    expect(t.auditSink.events.slice(emitsMid).filter((e) => e.type === 'field_worker.self_visits_read')).toEqual([]);
  });

  it('AC6 (QC2 (g)): GET /me — nextVisits = up to 3 planned on or after the IST day, soonest first; ONE self_home_read emit (no extra line)', async () => {
    const w = await worker();
    const empty = await req('GET', ME, { token: w.token });
    expect(empty.body['nextVisits']).toEqual([]);
    const made: Json[] = [];
    for (const n of [7, 2, 0, 4]) made.push(visitOf(await plan(w.token, { plannedOn: await dayPlus(n), kind: 'union_hall', expectedPeople: n })));
    // A TERMINAL visit dated on or after today is ⛔ "next" (QC2 (g): `status = 'planned'`): a cancelled one tomorrow, a done one today.
    const cancelled = visitOf(await plan(w.token, { plannedOn: await dayPlus(1), kind: 'other', expectedPeople: 9 }));
    expect((await actOn(w.token, cancelled.visitId as string, 'cancel', undefined)).status).toBe(200);
    const finished = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 8 }));
    expect((await actOn(w.token, finished.visitId as string, 'complete', { metPeople: 8 })).status).toBe(200);
    const emitsBefore = t.auditSink.events.length;
    const me = await req('GET', ME, { token: w.token });
    expect(me.status).toBe(200);
    expect(Object.keys(me.body).sort()).toEqual(['canStartRegistrations', 'code', 'counts', 'district', 'nextVisits']);
    expect(me.body['nextVisits']).toEqual([made[2]!, made[1]!, made[3]!].map((v) => ({ visitId: v.visitId, plannedOn: v.plannedOn, kind: v.kind, expectedPeople: v.expectedPeople })));
    expect(t.auditSink.events.slice(emitsBefore).map((e) => e.type)).toEqual(['field_worker.self_home_read']);
  });

  it('I7: no KMS call on any /me/visits route (zero DEK unwraps, zero HMACs)', async () => {
    const w = await worker();
    const hmac = vi.spyOn(t.deps.encryption.kms, 'computeHmac');
    const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    try {
      const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 1 })).visitId as string;
      await actOn(w.token, id, 'change', { plannedOn: await dayPlus(0), kind: 'school_visit', expectedPeople: 2 });
      await actOn(w.token, id, 'complete', { metPeople: 2 });
      await req('GET', `${VISITS}?view=past`, { token: w.token });
      expect(hmac).not.toHaveBeenCalled();
      expect(dek).not.toHaveBeenCalled();
    } finally {
      hmac.mockRestore();
      dek.mockRestore();
    }
  });

  it('I4: the worker’s lifecycle stream is untouched — no field_worker.* event appears on the worker’s stream from visit acts', async () => {
    const w = await worker();
    const id = visitOf(await plan(w.token, { plannedOn: await dayPlus(0), kind: 'other', expectedPeople: 1 })).visitId as string;
    await actOn(w.token, id, 'complete', { metPeople: 1 });
    expect((await t.pool.query('SELECT 1 FROM events_log WHERE stream_id = $1', [w.id])).rows).toEqual([]);
    expect((await t.pool.query("SELECT DISTINCT stream_id FROM events_log WHERE pariwar_id = $1 AND event_type LIKE 'field\\_worker\\_visit.%'", [w.pid])).rows).toEqual([{ stream_id: id }]);
  });

  // ── D1 (`-567`) — the next visits are an OPTIONAL list on the worker's home ──────────────────────────────────────────────────────

  // The injected read runs a REAL failing statement on the scope transaction's client (22012, division by zero) — what used to propagate as a
  // 500 with NO code. Now: 200, the district AND the code, `nextVisits: null` (⛔ `[]` — that is "none planned"), the emit written, ONE logged
  // error naming only the class and the SQLSTATE, and the very next home — the read healthy again — carries the list.
  it('D1: GET /me with the next-visits read FAILING in the database ⇒ 200 with the worker’s district and code, nextVisits null (⛔ []), the emit written, one logged error; the next home is healthy', async () => {
    let fail = true;
    const logged: string[] = [];
    const t2 = await createTestApp({
      fieldWorkerNextVisitsRead: async (client, input) => {
        if (fail) await client.query('SELECT 1 / 0');
        return fieldWorker.nextVisitsForHome(client, input);
      },
      logStream: new Writable({ write: (chunk, _enc, done) => { logged.push(String(chunk)); done(); } }),
    });
    const saved = t;
    t = t2;
    try {
      const w = await worker({ district: 'Gaya' });
      const planned = visitOf(await plan(w.token, { plannedOn: await dayPlus(2), kind: 'union_hall', expectedPeople: 6 }));
      const emitsBefore = t.auditSink.events.length;
      const me = await req('GET', ME, { token: w.token });
      expect(me.status, JSON.stringify(me.body)).toBe(200);
      expect(me.body).toMatchObject({ district: 'Gaya', counts: null, nextVisits: null });
      expect(me.body['code']).toMatch(/^\d{6}$/);
      expect(Object.keys(me.body).sort()).toEqual(['canStartRegistrations', 'code', 'counts', 'district', 'nextVisits']);
      expect(t.auditSink.events.slice(emitsBefore).map((e) => e.type)).toEqual(['field_worker.self_home_read']);
      const errors = logged.filter((l) => l.includes('the next visits failed'));
      expect(errors).toHaveLength(1);
      // The line carries the class and the SQLSTATE and the request logger's own bookkeeping — ⛔ the code, ⛔ a visit, ⛔ a worker id.
      const line = JSON.parse(errors[0]!) as Record<string, unknown>;
      expect(line).toMatchObject({ error: 'error', sqlstate: '22012' });
      // Story 14.7a (AC10 — DL1 / DL2 / DL7 / DL10): the request logger's bookkeeping is now `severity`, `service`,
      // `logClass`, `requestId` (was `reqId`, Fastify's counter — now the `x-request-id` value) and `pariwarId` (the
      // field-worker guard's tenant id, from the request context); `pid` / `hostname` are gone (pino `base`).
      const bookkeeping = ['level', 'severity', 'time', 'service', 'logClass', 'requestId', 'pariwarId', 'msg', 'error', 'sqlstate'];
      expect(Object.keys(line).filter((k) => !bookkeeping.includes(k))).toEqual([]);
      expect(line['requestId']).toBe(me.headers['x-request-id']);
      fail = false;
      const healthy = await req('GET', ME, { token: w.token });
      expect(healthy.body['nextVisits']).toEqual([{ visitId: planned.visitId, plannedOn: planned.plannedOn, kind: 'union_hall', expectedPeople: 6 }]);
      expect(healthy.body['code']).toBe(me.body['code']);
    } finally {
      t = saved;
      await teardown(t2);
    }
  });

  it('D1: an error that is NOT the database’s (a TypeError — a bug in OUR code) is ⛔ swallowed: GET /me stays a 500, and the log names THAT error (⛔ any other cause of a 500)', async () => {
    const logged: string[] = [];
    const t2 = await createTestApp({
      fieldWorkerNextVisitsRead: async () => {
        throw new TypeError('x is not a function');
      },
      logStream: new Writable({ write: (chunk, _enc, done) => { logged.push(String(chunk)); done(); } }),
    });
    const saved = t;
    t = t2;
    try {
      const w = await worker();
      const me = await req('GET', ME, { token: w.token });
      expect(me.status).toBe(500);
      expect(me.body['nextVisits']).toBeUndefined();
      const lines = logged.map((l) => { try { return JSON.parse(l) as Record<string, unknown>; } catch { return {}; } });
      expect(lines.some((l) => JSON.stringify(l).includes('x is not a function') && Number(l['level']) >= 50)).toBe(true); // an ERROR-level line carrying the cause
      expect(logged.some((l) => l.includes('the next visits failed'))).toBe(false); // ⛔ logged as a DEGRADED read
    } finally {
      t = saved;
      await teardown(t2);
    }
  });

  // ── Story 14.7a AC4 — the request id is BOUND by the logger (ADR-0050 contract 1.2) ──────────────────────────────────────────────────
  // Through an EXISTING route (GET /me — `buildServer` calls `ready()`, so ⛔ a test route): EVERY line written while serving a request —
  // Fastify's "incoming request" / "request completed", the handler's `request.log` line, a DOMAIN function's `getLogger()` line (the
  // `fieldWorkerNextVisitsRead` seam calls `questionnaireVersions.questionnaireAlarm`, a domain function migrated onto `getLogger()`), and
  // the "unhandled error" line of a forced 500 — carries `requestId` = the response's `x-request-id`, EXACTLY ONCE in the raw text.
  describe('Story 14.7a AC4 — the request id bound to every line (live DB)', () => {
    const parse = (l: string): Record<string, unknown> => JSON.parse(l) as Record<string, unknown>;
    const sanitized = (v: string): string => v.replace(/[^ -~]/g, '').slice(0, 128); // the rule `sanitizeTraceId` applies today

    async function appWith(mode: 'degrade' | 'throw'): Promise<{ app: TestApp; logged: string[] }> {
      const logged: string[] = [];
      const app = await createTestApp({
        fieldWorkerNextVisitsRead: async (client, input) => {
          questionnaireVersions.questionnaireAlarm('ac4.domain_line', { probe: 'domain' });
          if (mode === 'throw') throw new TypeError('ac4 forced bug');
          await client.query('SELECT 1/0');
          return fieldWorker.nextVisitsForHome(client, input);
        },
        logStream: new Writable({
          write: (chunk, _enc, done) => {
            for (const line of String(chunk).split('\n')) if (line !== '') logged.push(line);
            done();
          },
        }),
      });
      apps.push(app);
      return { app, logged };
    }

    async function serve(app: TestApp, logged: string[], token: string, headers: Record<string, string>) {
      const from = logged.length;
      const res = await req('GET', ME, { token, headers, app });
      await new Promise(setImmediate); // "request completed" may land a tick after inject resolves
      return { res, lines: logged.slice(from), id: String(res.headers['x-request-id']) };
    }

    function expectEveryLineBound(lines: string[], id: string): void {
      expect(lines.length).toBeGreaterThan(0);
      for (const raw of lines) {
        expect(raw.match(/"requestId"/g), raw).toHaveLength(1); // EXACTLY once in the RAW text (TR5)
        expect(parse(raw)['requestId'], raw).toBe(id);
      }
    }

    it('WITH x-request-id: abc-123 and WITHOUT one — every line (incoming, handler, domain, completed) carries it once; pariwarId only after the guard', async () => {
      const saved = t;
      const { app, logged } = await appWith('degrade');
      t = app;
      try {
        const w = await worker();
        const withId = await serve(app, logged, w.token, { 'x-request-id': 'abc-123' });
        expect(withId.res.status).toBe(200);
        expect(withId.id).toBe('abc-123');
        expectEveryLineBound(withId.lines, 'abc-123');
        const msgs = withId.lines.map((l) => parse(l)['msg']);
        expect(msgs).toEqual(expect.arrayContaining(['incoming request', 'request completed', 'ac4.domain_line']));
        expect(withId.lines.some((l) => l.includes('the next visits failed'))).toBe(true); // the handler's request.log line
        // DL10: the guard sets pariwarId on the request context — a line written BEFORE it (Fastify's "incoming request") has none;
        // the handler's and the domain's lines (AFTER it) carry it, read from the context at write time.
        const incoming = withId.lines.map(parse).find((l) => l['msg'] === 'incoming request')!;
        expect(incoming).not.toHaveProperty('pariwarId');
        const domain = withId.lines.map(parse).find((l) => l['msg'] === 'ac4.domain_line')!;
        expect(domain).toMatchObject({ pariwarId: w.pid, service: 'api', logClass: 'api', component: 'alarm' }); // labelled by the PROCESS (TR12)
        // AC2 — the structured shape on a line of the server's real logger: level (number), severity, time, msg, service, logClass.
        expect(domain).toMatchObject({ level: 50, severity: 'ERROR', msg: 'ac4.domain_line' });
        expect(typeof domain['time']).toBe('number');
        expect(withId.lines.map(parse).find((l) => String(l['msg']).includes('the next visits failed'))).toMatchObject({ pariwarId: w.pid });

        const without = await serve(app, logged, w.token, {});
        expect(without.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/); // a fresh UUID
        expectEveryLineBound(without.lines, without.id);

        // The incoming header is sanitised EXACTLY as before: a control character stripped; a 200-char value cut to 128.
        const control = 'ab\u0007c-\u00e9-1';
        const ctl = await serve(app, logged, w.token, { 'x-request-id': control });
        expect(ctl.id).toBe(sanitized(control));
        expectEveryLineBound(ctl.lines, sanitized(control));
        const long = 'L'.repeat(200);
        const lng = await serve(app, logged, w.token, { 'x-request-id': long });
        expect(lng.id).toBe('L'.repeat(128));
        expectEveryLineBound(lng.lines, 'L'.repeat(128));

        // ⛔ a previous request's context on a later request's line: every "incoming request" line (written BEFORE the guard, while the
        // caller's context still holds the previous request's store) carries its OWN requestId and ⛔ pariwarId.
        // ⚠ This leg does NOT prove the stale-context GUARD (the Debug Log records that mutant MC — the guard removed — SURVIVES it:
        // these lines come from the request's own child logger, whose binding already carries the right id). The guard is proven by the
        // unit leg `packages/logger/tests/logger.test.ts` 'a context for ANOTHER request … is skipped whole' (CR1-P17).
        for (const r of [without, ctl, lng]) {
          const inc = r.lines.map(parse).find((l) => l['msg'] === 'incoming request')!;
          expect(inc['requestId']).toBe(r.id);
          expect(inc).not.toHaveProperty('pariwarId');
        }

        // CONTROL — a line written OUTSIDE any request carries ⛔ requestId (the test logger is the process logger while the app is open).
        // `requestContextHook` enters the request context with `enterWith`, and `inject` runs the hooks synchronously in the CALLER's
        // context — so the test body (and anything it starts) runs inside a finished request's store. `exit` is Node's own "no store"
        // scope: the code outside any request (boot, a timer the process started).
        const from = logged.length;
        requestContextStorage.exit(() => getLogger().info('ac4.outside'));
        const outside = logged.slice(from).map(parse);
        expect(outside).toHaveLength(1);
        expect(outside[0]).not.toHaveProperty('requestId');
        expect(outside[0]).toMatchObject({ msg: 'ac4.outside', service: 'api' });
        expect(outside[0]).not.toHaveProperty('pariwarId');
      } finally {
        t = saved;
      }
    });

    it('a forced 500 — the "unhandled error" line carries the SAME id as the header and the envelope (N3: derived once)', async () => {
      const saved = t;
      const { app, logged } = await appWith('throw');
      t = app;
      try {
        const w = await worker();
        const r = await serve(app, logged, w.token, { 'x-request-id': 'abc-500' });
        expect(r.res.status).toBe(500);
        expect((r.res.body['error'] as Json)['request_id']).toBe('abc-500'); // the envelope's traceId — unchanged derivation
        expectEveryLineBound(r.lines, 'abc-500');
        const unhandled = r.lines.map(parse).find((l) => l['msg'] === 'unhandled error');
        expect(unhandled).toMatchObject({ requestId: 'abc-500', level: 50, err: { type: 'TypeError', message: 'ac4 forced bug' } });
        // Task 1.5: the API's OWN `setErrorHandler` (error-mapping) handled it — Fastify's fallback `defaultErrorHandler`, which passes
        // `error?.message` as the MESSAGE string (bypassing every serializer), was ⛔ reached: no line's msg is the error's message.
        expect(r.lines.map(parse).filter((l) => l['msg'] === 'ac4 forced bug')).toEqual([]);
      } finally {
        t = saved;
      }
    });
  });

  // ── Story 14.7a Task 4.4 — D5 closed: a driver error's DETAIL / params / query never reach a log line ─────────────────────────────────
  // A REAL 23505 (a unique violation on a blind-index-shaped key) raised through Drizzle on the request's transaction, thrown out of a
  // field-worker route BARE and WRAPPED as an Error's `cause` (D5: "Error `cause` fields carry the driver error into the logs"): the
  // 500's "unhandled error" line carries the SQLSTATE `code` (positive control) and ⛔ the planted blind index — which Postgres puts in
  // the error's DETAIL ("Key (mobile_blind_index)=(…) already exists"), Drizzle in its message and its `params`.
  it.each([
    ['bare', (e: unknown) => e],
    ['wrapped as cause', (e: unknown) => new Error('the next visits read failed', { cause: e })],
  ])('D5 (Task 4.4): a forced 23505 through GET /me (%s) ⇒ the error line has code 23505 and ⛔ the blind index / DETAIL / params', async (_n, shape) => {
    const sentinel = `SENTINEL-bi-${randomUUID()}`;
    const logged: string[] = [];
    const app = await createTestApp({
      fieldWorkerNextVisitsRead: async (client) => {
        await client.query('CREATE TEMP TABLE IF NOT EXISTS d5_probe (mobile_blind_index text PRIMARY KEY) ON COMMIT DROP');
        await client.query('INSERT INTO d5_probe VALUES ($1)', [sentinel]);
        try {
          await drizzle(client as never).execute(sql`INSERT INTO d5_probe (mobile_blind_index) VALUES (${sentinel})`);
        } catch (e) {
          throw shape(e);
        }
        throw new Error('unreachable — the duplicate insert must fail');
      },
      logStream: new Writable({ write: (chunk, _enc, done) => { logged.push(String(chunk)); done(); } }),
    });
    apps.push(app);
    const saved = t;
    t = app;
    try {
      const w = await worker();
      const me = await req('GET', ME, { token: w.token });
      expect(me.status).toBe(500);
      await new Promise(setImmediate);
      const text = logged.join('');
      expect(text).toContain('"code":"23505"'); // positive control — the driver error WAS logged
      expect(text).not.toContain(sentinel); // ⛔ the blind index (DETAIL, params, query text, message)
      expect(text).not.toContain('already exists'); // ⛔ the DETAIL
      expect(text).not.toContain('Failed query'); // ⛔ Drizzle's message (it embeds the SQL and params)
      const unhandled = logged.flatMap((c) => c.split('\n')).filter((l) => l.includes('"unhandled error"'));
      expect(unhandled).toHaveLength(1);
    } finally {
      t = saved;
    }
  });

  // The route-level leg above cannot tell the SAVEPOINT's rollback from a plain one (nothing in `/me` queries after the read): this is
  // where it is pinned — against a REAL aborted transaction and a REAL timeout.
  describe('nextVisitsOrNull on a real transaction (helper level)', () => {
    const NO_INPUT = { pariwarId: randomUUID(), fieldWorkerId: randomUUID() } as unknown as Parameters<typeof nextVisitsOrNull>[1];
    const quiet = { error: () => undefined };
    const timeoutOf = async (c: { query: (q: string) => Promise<{ rows: Array<{ v: string }> }> }) => (await c.query(`SELECT current_setting('statement_timeout') AS v`)).rows[0]!.v;

    it('a failed statement leaves the transaction USABLE: `SELECT 1` on the same client works (RED without `ROLLBACK TO` — 25P02)', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const logged: object[] = [];
        const out = await nextVisitsOrNull(c as never, NO_INPUT, { error: (o) => void logged.push(o) }, async (cl) => {
          await cl.query('SELECT 1 / 0');
          return [];
        });
        expect(out).toBeNull();
        expect(logged).toEqual([{ error: 'error', sqlstate: '22012' }]);
        expect((await c.query('SELECT 1 AS one')).rows).toEqual([{ one: 1 }]);
        await c.query('COMMIT');
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });

    it('a REAL statement timeout (budget 150 ms against a 5 s sleep) answers null within about the budget — and the budget is REVERTED', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const before = await timeoutOf(c as never);
        const started = Date.now();
        const out = await nextVisitsOrNull(c as never, NO_INPUT, quiet, async (cl) => {
          await cl.query('SELECT pg_sleep(5)');
          return [];
        }, 150);
        expect(out).toBeNull();
        // 150 ms applied ⇒ about 0.2 s; not applied ⇒ at least 5 s: the bound sits ~3 s from each, so a loaded `ci:local` cannot flip it
        expect(Date.now() - started).toBeLessThan(3500);
        expect(await timeoutOf(c as never)).toBe(before); // `ROLLBACK TO` reverted the SET LOCAL — ⛔ a 150 ms cap left on the request
        expect((await c.query('SELECT 1 AS one')).rows).toEqual([{ one: 1 }]);
        await c.query('COMMIT');
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });

    it('the REAL read on a connection with NO Pariwar scope: the error stays LOUD — ⛔ degraded to null, ⛔ logged as a read failure (the guard swallows the DATABASE’s errors, ⛔ ours)', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const logged: object[] = [];
        await expect(nextVisitsOrNull(c as never, NO_INPUT, { error: (o) => void logged.push(o) })).rejects.toThrow();
        expect(logged).toEqual([]);
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });

    it('the healthy path answers the rows and leaves the budget off the transaction', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const before = await timeoutOf(c as never);
        const out = await nextVisitsOrNull(c as never, NO_INPUT, quiet, async () => []);
        expect(out).toEqual([]);
        expect(await timeoutOf(c as never)).toBe(before);
        await c.query('COMMIT');
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });
  });

  // ── AC14 — the per-worker rate limit ──────────────────────────────────────────────────────────────────────────────────────────────

  it('AC14: writes past WRITE_RATE_MAX ⇒ [201, 201, 429] for ONE worker; a second worker on the same IP is untouched', async () => {
    const lim = await createTestApp({ env: { WRITE_RATE_MAX: '2' } });
    apps.push(lim);
    const pid = await freshPariwar(lim);
    const m1 = randomMobile();
    const m2 = randomMobile();
    await seedWorker(pid, m1, { app: lim });
    await seedWorker(pid, m2, { app: lim });
    const t1 = await signIn(m1, lim);
    const t2 = await signIn(m2, lim);
    const on = await dayPlus(1);
    const body = { plannedOn: on, kind: 'other', expectedPeople: 1 };
    const s1: number[] = [];
    for (let i = 0; i < 3; i += 1) s1.push((await req('POST', VISITS, { token: t1, body, app: lim })).status);
    expect(s1).toEqual([201, 201, 429]);
    expect((await req('POST', VISITS, { token: t2, body, app: lim })).status).toBe(201);
  });
});
