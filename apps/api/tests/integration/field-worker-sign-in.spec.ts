// Story 13.3a — a field worker signs in on the ONE login and reads their own code (Task 2.6, Task 3.3; AC1–AC7; I1–I8; TR28, TR37).
// Live DB (twt-test-pg :5433); skips without DATABASE_URL. Own-committing (the sign-in writes through `withCompensatingAudit` on the
// service pool): every test uses fresh Pariwars and numbers and asserts by its own ids, ⛔ counts across the table.
//
// Workers are seeded as the superuser in the shape the registration route leaves them (13.1's route is the only writer of the
// encrypted mobile, the code and the login index — `login-index-registration.spec.ts` proves that half): a `field_workers` row in
// the wanted state, a code row, and the login index row whose hash is `encryption.fieldWorkerLoginIndex` of the canonical number.

import { randomUUID } from 'node:crypto';

import { encryption } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { encryptMobile, mobileBlindIndex, normalizeMobile } from '../../src/modules/auth/shared/mobile-index.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

type Json = Record<string, unknown>;
type WorkerState = 'pending_kyc' | 'active' | 'suspended' | 'terminated';

function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}

const randomCode = (): string => String(100000 + Math.floor(Math.random() * 900000));

describe.skipIf(!hasDatabase)('Story 13.3a — field worker sign-in, session and own home (live DB)', { timeout: 60_000 }, () => {
  let t: TestApp;
  const pariwars: string[] = [];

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
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM member_identities WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM events_log WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM members WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM pariwar_passport WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    await teardown(t);
  }, 60_000);

  async function freshPariwar(name = 'Worker Pariwar'): Promise<string> {
    const pid = randomUUID();
    pariwars.push(pid);
    await t.pool.query(
      `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
         VALUES ($1, $2, $2, $3, $4, 'hi')`,
      [pid, name, `${name} Trust`, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
    );
    return pid;
  }

  /** As the superuser: a worker in `state`, their code, and their login index row (the registration route's three writes). */
  async function seedWorker(pid: string, mobile: string, o: { state?: WorkerState; district?: string } = {}): Promise<{ id: string; code: string }> {
    const id = randomUUID();
    const code = randomCode();
    const state = o.state ?? 'active';
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      // A worker seeded straight into its state (the guard trigger admits only a pending genesis — replica mode skips it; CHECKs still bind).
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id,
                                    state_reason_code, ended_on, approved_by_display)
           VALUES ($1, $2, 'enc:v1:seed-name', 'enc:v1:seed-mobile', $3, $4, 'Seed Admin', $5::field_worker_state, 1, $6, $7, $8, $9, $10,
                   CASE WHEN $5::text = 'pending_kyc' THEN NULL ELSE 'Seed Approver' END)`,
        [
          id,
          pid,
          `seed-${id}`,
          randomUUID(),
          state,
          state === 'pending_kyc' ? 'pending' : 'completed',
          o.district ?? 'Patna',
          randomUUID(),
          state === 'suspended' ? 'under_review' : state === 'terminated' ? 'left_voluntarily' : null,
          state === 'terminated' ? '2026-12-01' : null,
        ],
      );
      await c.query("SET LOCAL session_replication_role = 'origin'");
      await c.query('INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts) VALUES ($1, $2, $3, 1)', [pid, id, code]);
      const hash = await encryption.fieldWorkerLoginIndex(normalizeMobile(mobile) as string, t.deps.encryption);
      await c.query('INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)', [id, pid, hash]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return { id, code };
  }

  async function setWorkerState(pid: string, id: string, state: WorkerState): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      // An officer's act, compressed: the state alone (replica mode skips the guard trigger; CHECKs still bind).
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `UPDATE field_workers SET current_state = $3, state_event_version = state_event_version + 1,
                state_reason_code = $4, ended_on = $5, approved_by_display = coalesce(approved_by_display, 'Seed Approver')
          WHERE pariwar_id = $1 AND field_worker_id = $2`,
        [pid, id, state, state === 'suspended' ? 'under_review' : state === 'terminated' ? 'left_voluntarily' : null, state === 'terminated' ? '2026-12-01' : null],
      );
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  async function seedMember(pid: string, mobile: string): Promise<string> {
    const memberId = randomUUID();
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [memberId, pid]);
    await t.pool.query(
      `INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`,
      [memberId, pid, await encryptMobile(normalizeMobile(mobile) as string, t.deps.encryption), await mobileBlindIndex(mobile, t.deps.encryption)],
    );
    return memberId;
  }

  async function call(method: 'GET' | 'POST', url: string, o: { payload?: Json; token?: string } = {}): Promise<{ status: number; body: Json }> {
    const res = await t.app.inject({
      method,
      url,
      ...(o.payload !== undefined ? { payload: o.payload } : {}),
      headers: { origin: 'http://localhost:3001', ...(o.token ? { authorization: `Bearer ${o.token}` } : {}) },
    });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body };
  }

  const code = (r: { body: Json }) => (r.body['error'] as { code?: string } | undefined)?.code;

  async function otp(mobile: string): Promise<string> {
    const r = await call('POST', '/api/v1/member/auth/otp/request', { payload: { mobile } });
    expect(r.status).toBe(200);
    return t.stepUpDelivery.last!.code;
  }

  async function verify(mobile: string, deviceId = 'phone-1'): Promise<{ status: number; body: Json }> {
    return call('POST', '/api/v1/member/auth/otp/verify', { payload: { mobile, otp: await otp(mobile), deviceId } });
  }

  async function signIn(mobile: string, deviceId = 'phone-1'): Promise<Json> {
    const v = await verify(mobile, deviceId);
    expect(v.status, JSON.stringify(v.body)).toBe(200);
    expect(v.body.sessionType).toBe('field_worker_session');
    return v.body;
  }

  const principalOf = async (fieldWorkerId: string) =>
    (await t.pool.query<{ user_id: string }>('SELECT user_id FROM field_worker_logins WHERE field_worker_id = $1', [fieldWorkerId])).rows;

  // ── AC1 — the one login ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC1 0/1: a worker-only number ⇒ a worker session; the principal (identity_type field_worker, ⛔ admin_credentials), the link and ONE self grant; the session_started line; the OTP-consume emit', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile, { district: 'Gaya' });
    t.auditSink.events.length = 0;
    const s = await signIn(mobile);
    expect(Object.keys(s).sort()).toEqual(['accessToken', 'accessTokenExpiresAt', 'deviceId', 'fieldWorkerId', 'pariwarId', 'refreshToken', 'sessionType']);
    expect(s).toMatchObject({ fieldWorkerId: w.id, pariwarId: pid, deviceId: 'phone-1' });
    const claims = t.app.jwt.decode<Json>(s.accessToken as string)!;
    expect(claims).toMatchObject({ typ: 'field_worker_access', field_worker_id: w.id, pariwar_id: pid, device_id: 'phone-1' });

    const [link] = await principalOf(w.id);
    expect(link).toBeDefined();
    expect(claims.sub).toBe(link!.user_id);
    const u = (await t.pool.query('SELECT identity_type, status, display_name FROM users WHERE id = $1', [link!.user_id])).rows;
    expect(u).toEqual([{ identity_type: 'field_worker', status: 'active', display_name: null }]);
    expect((await t.pool.query('SELECT 1 FROM admin_credentials WHERE user_id = $1', [link!.user_id])).rows).toHaveLength(0);
    const grants = (await t.pool.query('SELECT pariwar_id, role, scope_dimension, scope_value FROM role_grants WHERE user_id = $1', [link!.user_id])).rows;
    expect(grants).toEqual([{ pariwar_id: pid, role: 'field_worker', scope_dimension: 'self', scope_value: w.id }]);

    const chained = (await t.pool.query('SELECT actor_id, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2', [pid, 'field_worker.session_started'])).rows;
    expect(chained).toEqual([{ actor_id: link!.user_id, actor_role: 'field_worker', resource_locator: `field_worker/${w.id}` }]);
    const consume = t.auditSink.ofType('member_login.otp_consume');
    expect(consume).toHaveLength(1);
    expect(consume[0]!.context).toMatchObject({ result: 'field_worker_session' });
    expect(consume[0]!.context).toHaveProperty('otp_audit_tag');
    expect(JSON.stringify(t.auditSink.events)).not.toContain(mobile);
  });

  it('AC1: a second sign-in reuses the principal (ONE users row, ONE link, ONE grant); each sign-in writes its own session_started line', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    await signIn(mobile, 'phone-1');
    await signIn(mobile, 'phone-2');
    const links = await principalOf(w.id);
    expect(links).toHaveLength(1);
    expect((await t.pool.query('SELECT 1 FROM role_grants WHERE user_id = $1', [links[0]!.user_id])).rows).toHaveLength(1);
    expect((await t.pool.query("SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.session_started'", [pid])).rows).toHaveLength(2);
  });

  it('TR37: the number typed three ways signs in to the SAME worker', async () => {
    const pid = await freshPariwar();
    const digits = randomMobile();
    const w = await seedWorker(pid, digits);
    for (const typed of [`${digits.slice(0, 5)} ${digits.slice(5)}`, `+91 ${digits}`, `0${digits}`]) {
      const s = await signIn(typed);
      expect(s.fieldWorkerId, typed).toBe(w.id);
    }
  });

  it('AC1 0/≥2: two active registrations ⇒ the Pariwar choice (name + district); the select completes ONCE; a replay and the member select token are refused', async () => {
    const a = await freshPariwar('Alpha Pariwar');
    const b = await freshPariwar('Beta Pariwar');
    const mobile = randomMobile();
    const wa = await seedWorker(a, mobile, { district: 'Patna' });
    await seedWorker(b, mobile, { district: 'Gaya' });
    const v = await verify(mobile, 'phone-sel');
    expect(v.status).toBe(200);
    expect(v.body.sessionType).toBe('field_worker_pariwar_select');
    expect(v.body.registrations).toEqual([
      { pariwarId: a, pariwarName: 'Alpha Pariwar', district: 'Patna' },
      { pariwarId: b, pariwarName: 'Beta Pariwar', district: 'Gaya' },
    ]);
    const selectToken = v.body.selectToken as string;
    expect(t.app.jwt.decode<Json>(selectToken)).toMatchObject({ typ: 'field_worker_pariwar_select', device_id: 'phone-sel' });

    // The worker token at the MEMBER select route ⇒ refused (I4).
    const atMember = await call('POST', '/api/v1/member/auth/otp/select-pariwar', { payload: { selectToken, pariwarId: a } });
    expect(atMember.status).toBe(401);
    expect(code(atMember)).toBe('auth.invalid_select_token');

    // A Pariwar not in the set ⇒ 401 invalid_select (the jti is not burned).
    const wrong = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken, pariwarId: randomUUID() } });
    expect(wrong.status).toBe(401);
    expect(code(wrong)).toBe('auth.invalid_select');

    const s = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken, pariwarId: a } });
    expect(s.status, JSON.stringify(s.body)).toBe(200);
    expect(s.body).toMatchObject({ sessionType: 'field_worker_session', fieldWorkerId: wa.id, pariwarId: a, deviceId: 'phone-sel' });

    const replay = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken, pariwarId: a } });
    expect(replay.status).toBe(401);
    expect(code(replay)).toBe('auth.select_token_consumed');
  });

  it('I4: the MEMBER select token at the worker select route ⇒ 401 invalid_select_token', async () => {
    const pid1 = await freshPariwar();
    const pid2 = await freshPariwar();
    const mobile = randomMobile();
    await seedMember(pid1, mobile);
    await seedMember(pid2, mobile);
    const v = await verify(mobile);
    expect(v.body.sessionType).toBe('pariwar_select');
    const r = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken: v.body.selectToken, pariwarId: pid1 } });
    expect(r.status).toBe(401);
    expect(code(r)).toBe('auth.invalid_select_token');
  });

  it('AC3: a registration that left active since the verify ⇒ the select answers 403 field_worker.not_active', async () => {
    const a = await freshPariwar();
    const b = await freshPariwar();
    const mobile = randomMobile();
    const wa = await seedWorker(a, mobile);
    await seedWorker(b, mobile);
    const v = await verify(mobile);
    await setWorkerState(a, wa.id, 'suspended');
    const r = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken: v.body.selectToken, pariwarId: a } });
    expect(r.status).toBe(403);
    expect(code(r)).toBe('field_worker.not_active');
    expect(JSON.stringify(r.body)).not.toMatch(/suspended|under_review/);
  });

  it('AC1 0/0 — INTERIM until row 13-3d (`-558` item 4): a number whose worker rows are all waiting / suspended / ended ⇒ today’s signup, the same shape as a stranger’s', async () => {
    const pid = await freshPariwar();
    const stranger = await verify(randomMobile());
    expect(stranger.status).toBe(200);
    for (const state of ['pending_kyc', 'suspended', 'terminated'] as const) {
      const mobile = randomMobile();
      await seedWorker(pid, mobile, { state });
      const v = await verify(mobile);
      expect(v.status, state).toBe(200);
      expect(Object.keys(v.body).sort(), state).toEqual(Object.keys(stranger.body).sort());
      expect(v.body.sessionType, state).toBe('signup_continuation');
    }
  });

  it('AC1 ≥1 membership (`-560`, `-561`): a number that is a member’s AND an active worker’s takes today’s member path — a full member session', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const memberId = await seedMember(pid, mobile);
    await seedWorker(pid, mobile);
    const v = await verify(mobile);
    expect(v.status).toBe(200);
    expect(v.body).toMatchObject({ sessionType: 'full_session', memberId, pariwarId: pid });
  });

  it('AC1 ≥1 membership in ANY state (`-561`): a WITHDRAWN member who is also an active worker gets today’s withdrawn answer', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const memberId = await seedMember(pid, mobile);
    let v = 1;
    // The member-auth spec's withdrawn stream (Story 3.1's accessor replays it).
    for (const e of [
      { type: 'member.kyc_completed', payload: {} },
      { type: 'member.vyawastha_shulk_paid', payload: {} },
      { type: 'member.lock_in_expired', payload: { kyc_verified: true } },
      { type: 'member.withdrawal_completed', payload: {} },
    ]) {
      await t.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, pariwar_id) VALUES ($1, $2, $3, $4, now() - interval '1 day', $5)`,
        [memberId, e.type, JSON.stringify(e.payload), v++, pid],
      );
    }
    await seedWorker(pid, mobile);
    const r = await verify(mobile);
    expect(r.status).toBe(403);
    expect(code(r)).toBe('auth.member_withdrawn');
  });

  // ── AC4 / AC5 — the worker's own home ────────────────────────────────────────────────────────────────────────────────────────────

  it('AC4: GET /me ⇒ exactly { district, code } through the door; the read emit', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile, { district: 'Nalanda' });
    const s = await signIn(mobile);
    t.auditSink.events.length = 0;
    const r = await call('GET', '/api/v1/field-worker/me', { token: s.accessToken as string });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toEqual({ district: 'Nalanda', code: w.code });
    const read = t.auditSink.ofType('field_worker.self_home_read');
    expect(read).toHaveLength(1);
    expect(read[0]!.resourceLocator).toBe(`field_worker:${w.id}`);
  });

  it('AC5: two workers in two Pariwars each read ONLY their own; a forged token naming the other worker (no grant for it) ⇒ 401; a query id is ignored', async () => {
    const a = await freshPariwar();
    const b = await freshPariwar();
    const ma = randomMobile();
    const mb = randomMobile();
    const wa = await seedWorker(a, ma, { district: 'Patna' });
    const wb = await seedWorker(b, mb, { district: 'Gaya' });
    const sa = await signIn(ma);
    const sb = await signIn(mb);
    expect((await call('GET', '/api/v1/field-worker/me', { token: sa.accessToken as string })).body).toEqual({ district: 'Patna', code: wa.code });
    expect((await call('GET', '/api/v1/field-worker/me', { token: sb.accessToken as string })).body).toEqual({ district: 'Gaya', code: wb.code });

    // Mutant 1 — a guard that trusted the token's worker id without the grant would answer B's code here.
    const claimsA = t.app.jwt.decode<Json>(sa.accessToken as string)!;
    const ma2 = randomMobile();
    const wa2 = await seedWorker(a, ma2, { district: 'Arwal' });
    await signIn(ma2); // wa2 has its OWN principal, link and grant — a guard that trusted the token's id would serve wa2's code
    const forged = t.app.jwt.sign({ typ: 'field_worker_access', sub: claimsA.sub as string, field_worker_id: wa2.id, pariwar_id: a, device_id: 'phone-1' } as never);
    const f = await call('GET', '/api/v1/field-worker/me', { token: forged });
    expect(f.status).toBe(401);
    expect(code(f)).toBe('auth.session_required');
    const crossTenant = t.app.jwt.sign({ typ: 'field_worker_access', sub: claimsA.sub as string, field_worker_id: wb.id, pariwar_id: b, device_id: 'phone-1' } as never);
    expect((await call('GET', '/api/v1/field-worker/me', { token: crossTenant })).status).toBe(401);

    // Mutant 2 — a route that read an id from a parameter: the id in the query is ignored, A still reads A.
    const q = await call('GET', `/api/v1/field-worker/me?fieldWorkerId=${wb.id}&field_worker_id=${wb.id}`, { token: sa.accessToken as string });
    expect(q.body).toEqual({ district: 'Patna', code: wa.code });
  });

  // ── AC2 / I4 — isolation of principals ──────────────────────────────────────────────────────────────────────────────────────────

  it('AC2: a worker token opens NO member route and NO admin route (incl. the five session-only admin routes); a member token opens no worker route', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    await seedWorker(pid, mobile);
    const s = await signIn(mobile);
    const wt = s.accessToken as string;
    const member = await call('POST', '/api/v1/member/auth/step-up/request', { payload: { actionContext: 'member.demo' }, token: wt });
    expect(member.status).toBe(401);
    expect(code(member)).toBe('auth.session_required');
    for (const [method, url] of [
      ['GET', `/api/v1/p/${pid}/field-workers/notices`],
      ['POST', `/api/v1/p/${pid}/field-workers/notices/seen`],
      ['GET', `/api/v1/p/${pid}/field-workers/districts`],
      ['GET', `/api/v1/p/${pid}/admin/trustee-lite`],
      ['GET', `/api/v1/p/${pid}/whoami`],
    ] as const) {
      const r = await call(method, url, { token: wt, ...(method === 'POST' ? { payload: { notice_ids: [randomUUID()] } } : {}) });
      expect(r.status, url).toBe(401);
      expect(['auth.session_required', 'auth.session_expired'], url).toContain(code(r));
    }

    const mm = randomMobile();
    await seedMember(pid, mm);
    const mv = await verify(mm);
    expect(mv.body.sessionType).toBe('full_session');
    const asMember = await call('GET', '/api/v1/field-worker/me', { token: mv.body.accessToken as string });
    expect(asMember.status).toBe(401);
    expect(code(asMember)).toBe('auth.session_required');
    // The refresh tokens do not cross either.
    expect(code(await call('POST', '/api/v1/member/auth/token/refresh', { payload: { refreshToken: s.refreshToken } }))).toBe('auth.invalid_refresh');
    expect(code(await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: mv.body.refreshToken } }))).toBe('auth.invalid_refresh');
    // A select token is no session bearer.
    const noBearer = t.app.jwt.sign({ typ: 'field_worker_pariwar_select', sub: 'x', device_id: 'd', jti: randomUUID() } as never);
    expect((await call('GET', '/api/v1/field-worker/me', { token: noBearer })).status).toBe(401);
  });

  // ── AC3 / AC7 — state on every request; the session's life ──────────────────────────────────────────────────────────────────────

  it('AC3: suspended ⇒ the NEXT request is 403 field_worker.not_active (no state, no reason); refresh is refused and the chain revoked; logout still works (204)', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const s = await signIn(mobile);
    expect((await call('GET', '/api/v1/field-worker/me', { token: s.accessToken as string })).status).toBe(200);
    await setWorkerState(pid, w.id, 'suspended');
    t.auditSink.events.length = 0;
    const r = await call('GET', '/api/v1/field-worker/me', { token: s.accessToken as string });
    expect(r.status).toBe(403);
    expect(code(r)).toBe('field_worker.not_active');
    expect(JSON.stringify(r.body)).not.toMatch(/suspended|under_review|reason/);
    expect(t.auditSink.ofType('field_worker.session_refused')).toHaveLength(1);

    const ref = await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: s.refreshToken } });
    expect(ref.status).toBe(403);
    expect(code(ref)).toBe('field_worker.not_active');
    const live = (await t.pool.query('SELECT 1 FROM field_worker_refresh_tokens WHERE field_worker_id = $1 AND revoked_at IS NULL', [w.id])).rows;
    expect(live).toHaveLength(0);

    const out = await t.app.inject({ method: 'POST', url: '/api/v1/field-worker/auth/logout', headers: { authorization: `Bearer ${s.accessToken as string}` } });
    expect(out.statusCode).toBe(204);
  });

  it('AC3: terminated ⇒ the same 403 on the next request', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const s = await signIn(mobile);
    await setWorkerState(pid, w.id, 'terminated');
    const r = await call('GET', '/api/v1/field-worker/me', { token: s.accessToken as string });
    expect(r.status).toBe(403);
    expect(code(r)).toBe('field_worker.not_active');
  });

  it('AC7: refresh rotates (a new pair, the same worker); a rotated token presented again revokes the chain; logout revokes this phone only', async () => {
    const pid = await freshPariwar();
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const s1 = await signIn(mobile, 'phone-A');
    const sB = await signIn(mobile, 'phone-B');
    const r1 = await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: s1.refreshToken } });
    expect(r1.status, JSON.stringify(r1.body)).toBe(200);
    expect(r1.body).toMatchObject({ sessionType: 'field_worker_session', fieldWorkerId: w.id, pariwarId: pid, deviceId: 'phone-A' });
    expect(r1.body.refreshToken).not.toBe(s1.refreshToken);
    expect((await call('GET', '/api/v1/field-worker/me', { token: r1.body.accessToken as string })).status).toBe(200);

    const reuse = await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: s1.refreshToken } });
    expect(reuse.status).toBe(401);
    expect(code(reuse)).toBe('auth.invalid_refresh');
    expect(code(await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: r1.body.refreshToken } }))).toBe('auth.invalid_refresh');

    // Phone B's chain is untouched by A's reuse, and its logout revokes B only.
    const out = await t.app.inject({ method: 'POST', url: '/api/v1/field-worker/auth/logout', headers: { authorization: `Bearer ${sB.accessToken as string}` } });
    expect(out.statusCode).toBe(204);
    expect(code(await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: sB.refreshToken } }))).toBe('auth.invalid_refresh');
    // Logout with no token ⇒ 401 (the token-only gate).
    expect((await t.app.inject({ method: 'POST', url: '/api/v1/field-worker/auth/logout' })).statusCode).toBe(401);
  });

  // ── TR28 — two first sign-ins at once ────────────────────────────────────────────────────────────────────────────────────────────

  it('TR28: two first sign-ins of one worker at once leave ONE field_worker users row, ONE link and ONE grant', async () => {
    const a = await freshPariwar();
    const b = await freshPariwar();
    const mobile = randomMobile();
    const wa = await seedWorker(a, mobile);
    await seedWorker(b, mobile);
    const v1 = await verify(mobile, 'race-1');
    const v2 = await verify(mobile, 'race-2');
    const [r1, r2] = await Promise.all([
      call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken: v1.body.selectToken, pariwarId: a } }),
      call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken: v2.body.selectToken, pariwarId: a } }),
    ]);
    expect([r1.status, r2.status]).toEqual([200, 200]);
    const links = await principalOf(wa.id);
    expect(links).toHaveLength(1);
    expect(t.app.jwt.decode<Json>(r1.body.accessToken as string)!.sub).toBe(links[0]!.user_id);
    expect(t.app.jwt.decode<Json>(r2.body.accessToken as string)!.sub).toBe(links[0]!.user_id);
    const users = (await t.pool.query(
      `SELECT count(*)::int AS n FROM users u WHERE u.identity_type = 'field_worker'
          AND (u.id IN (SELECT user_id FROM field_worker_logins WHERE field_worker_id = $1)
               OR u.id IN (SELECT user_id FROM role_grants WHERE scope_value = $1::text))`,
      [wa.id],
    )).rows[0] as { n: number };
    expect(users.n).toBe(1);
    expect((await t.pool.query('SELECT 1 FROM role_grants WHERE scope_value = $1', [wa.id])).rows).toHaveLength(1);
  });

  // ── I7 — KMS on the login ────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('I7: verify — a member number 1 HMAC, a worker number 2; select, refresh, /me, logout 0; ⛔ a DEK unwrap anywhere', async () => {
    const pid = await freshPariwar();
    const pid2 = await freshPariwar();
    const memberMobile = randomMobile();
    await seedMember(pid, memberMobile);
    const workerMobile = randomMobile();
    await seedWorker(pid, workerMobile);
    await seedWorker(pid2, workerMobile);
    const hmac = vi.spyOn(t.deps.encryption.kms, 'computeHmac');
    const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    try {
      const mc = await otp(memberMobile);
      hmac.mockClear();
      await call('POST', '/api/v1/member/auth/otp/verify', { payload: { mobile: memberMobile, otp: mc, deviceId: 'k-1' } });
      expect(hmac).toHaveBeenCalledTimes(1);

      const wc = await otp(workerMobile);
      hmac.mockClear();
      const v = await call('POST', '/api/v1/member/auth/otp/verify', { payload: { mobile: workerMobile, otp: wc, deviceId: 'k-2' } });
      expect(v.body.sessionType).toBe('field_worker_pariwar_select');
      expect(hmac).toHaveBeenCalledTimes(2);

      hmac.mockClear();
      const s = await call('POST', '/api/v1/field-worker/auth/otp/select-pariwar', { payload: { selectToken: v.body.selectToken, pariwarId: pid } });
      expect(s.status).toBe(200);
      await call('GET', '/api/v1/field-worker/me', { token: s.body.accessToken as string });
      const r = await call('POST', '/api/v1/field-worker/auth/token/refresh', { payload: { refreshToken: s.body.refreshToken } });
      await t.app.inject({ method: 'POST', url: '/api/v1/field-worker/auth/logout', headers: { authorization: `Bearer ${r.body.accessToken as string}` } });
      expect(hmac).not.toHaveBeenCalled();
      expect(dek).not.toHaveBeenCalled();
    } finally {
      hmac.mockRestore();
      dek.mockRestore();
    }
  });
});
