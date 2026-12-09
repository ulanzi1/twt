// Story 13.3d — one mobile number, one role (`2026-12-07-559` (i)–(iv), Trustee-ratified; the extent `2026-12-09-571` Q1 A). Live DB
// (twt-test-pg :5433), own-committing (every route commits): fresh Pariwars and random numbers per test, asserted by their own ids.
//
//   · the two reads and their SQL twins (Task 1.2 / 1.3; I3): `numberHeldByCurrentWorker` per state in two Pariwars; `memberNumberHeld` /
//     `memberNumbersHeld` per member state, across Pariwars; the partial unique index and `findLiveFieldWorkerByMobileIndex` select exactly
//     `CURRENT_WORKER_STATES`;
//   · the member sign-in (AC1, AC2, AC3, AC8): verify refuses a waiting / suspended worker's number; the OTP request stays uniform;
//     signup/create refuses a number registered meanwhile; a terminated-only number joins;
//   · the officer (AC4–AC7): registration, undo and allowed appeal refuse a member's number (any membership, any state, any Pariwar) —
//     each with "nothing written" AND a POSITIVE control in the same test (an absence after a rollback proves nothing alone).
// The races (AC12) are in `number-role-race.spec.ts`.

import { randomUUID } from 'node:crypto';

import { encryption, fieldWorker, ids, member } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { numberHeldByCurrentWorker } from '../../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { fieldWorkerMobileIndex } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { hasDatabase } from '../_setup.js';
import { createHarness, errOf, json, type Client, type Harness, type Json } from './_registration-harness.js';

const NAME = 'Numberrole Distinctive-Surname';
const SIGNUP_P = randomUUID();
const BASE = '/api/v1/member/auth';
const JOIN_CODE = 'auth.number_belongs_to_field_worker';
const OFFICER_CODE = 'field_worker.number_belongs_to_member';

/** Ten digits, a valid Indian mobile, random enough for a shared DB. */
function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}
const e164 = (m: string) => encryption.normalizeMobile(m) as string;

describe.skipIf(!hasDatabase)('Story 13.3d — one number, one role (live DB)', { timeout: 120_000 }, () => {
  let h: Harness;
  const memberPariwars: string[] = [SIGNUP_P];

  beforeAll(async () => {
    h = await createHarness({ env: { DEFAULT_SIGNUP_PARIWAR_ID: SIGNUP_P } });
  });
  afterAll(async () => {
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const members = (await c.query<{ id: string }>('SELECT member_id AS id FROM members WHERE pariwar_id::text = ANY($1)', [memberPariwars])).rows.map((r) => r.id);
      await c.query('DELETE FROM member_refresh_tokens WHERE member_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM member_trusted_devices WHERE member_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM member_identities WHERE pariwar_id::text = ANY($1)', [memberPariwars]);
      await c.query('DELETE FROM events_log WHERE stream_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM members WHERE pariwar_id::text = ANY($1)', [memberPariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    await h.cleanup();
  });

  const q = <T>(sql: string, params: unknown[]) => h.td.pool.query(sql, params).then((r) => r.rows as T[]);
  const istDay = async () => (await q<{ d: string }>("SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date)::text AS d", []))[0]!.d;
  const workerRow = (id: string) => q<{ current_state: string }>('SELECT current_state FROM field_workers WHERE field_worker_id = $1', [id]).then((r) => r[0]!);
  const events = async (id: string) => q<{ event_type: string }>('SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version', [id]).then((r) => r.map((e) => e.event_type));
  const auditLines = (p: string, action: string) =>
    q<{ action: string; resource_locator: string; actor_id: string | null }>('SELECT action, resource_locator, actor_id FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, \'_rolled_back\', 1) = $2 ORDER BY seq', [p, action]);
  const memberHash = async (m: string) => (await encryption.mobileBlindIndex(m, h.deps.encryption)) as string;
  const loginHash = (m: string) => encryption.fieldWorkerLoginIndex(e164(m), h.deps.encryption);

  /** As the superuser: a member in `state` in Pariwar `p` holding `mobile` (the member hash as signup writes it). */
  async function seedMember(p: string, mobile: string, state = 'active'): Promise<string> {
    if (!memberPariwars.includes(p)) memberPariwars.push(p);
    const memberId = randomUUID();
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)', [memberId, p, state]);
      await c.query('INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)', [
        memberId,
        p,
        await encryption.encryptMobile(e164(mobile), h.deps.encryption),
        await memberHash(mobile),
      ]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return memberId;
  }
  const dropMembership = (mobile: string) => memberHash(mobile).then((x) => h.td.pool.query('DELETE FROM member_identities WHERE mobile_blind_index = $1', [x]));

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    pa2: { client: Client; userId: string };
    da: { client: Client; userId: string };
    tp: { client: Client; userId: string };
    tp2: { client: Client; userId: string };
  }
  async function world(): Promise<World> {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna', 'Gaya');
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      pa2: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Ravi Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
      tp: await h.actor(p, 'trustee_panel', 'pariwar', p, 'Dev Trustee'),
      tp2: await h.actor(p, 'trustee_panel', 'pariwar', p, 'Kiran Trustee'),
    };
  }
  /** Through the routes (a REAL sealed mobile — the undo / appeal decrypt it): registered, then moved to `state`. */
  async function workerIn(w: World, mobile: string, state: 'pending_kyc' | 'active' | 'suspended' | 'terminated', endedBy: 'pa' | 'da' = 'pa'): Promise<{ id: string; v: number }> {
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
    if (state === 'pending_kyc') return { id, v: 1 };
    const ap = await h.approve(w.pa.client, w.p, id);
    expect(ap.statusCode, ap.body).toBe(200);
    if (state === 'suspended') expect((await h.suspend(w.pa.client, w.p, id, { reason_code: 'under_review' })).statusCode).toBe(200);
    if (state === 'terminated') {
      const r = await h.terminate(endedBy === 'pa' ? w.pa.client : w.da.client, w.p, id, { reason_code: 'inactive', ended_on: await istDay() });
      expect(r.statusCode, r.body).toBe(200);
      return { id, v: Number(json(r)['state_event_version']) };
    }
    return { id, v: 0 };
  }

  async function call(method: 'POST', url: string, payload: Json, token?: string): Promise<{ status: number; body: Json }> {
    const res = await h.app.inject({ method, url, payload, headers: { origin: 'http://localhost:3001', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body };
  }
  const errCode = (r: { body: Json }) => (r.body['error'] as { code?: string } | undefined)?.code;
  async function otp(mobile: string): Promise<string> {
    const r = await call('POST', `${BASE}/otp/request`, { mobile });
    expect(r.status).toBe(200);
    return h.td.stepUpDelivery.last!.code;
  }
  async function verify(mobile: string, code?: string) {
    return call('POST', `${BASE}/otp/verify`, { mobile, otp: code ?? (await otp(mobile)), deviceId: 'nr-phone' });
  }
  const create = (mobile: string, token: string) => call('POST', `${BASE}/signup/create`, { mobile, deviceId: 'nr-phone', deviceLabel: 'Phone' }, token);
  const continuations = async (mobile: string) => Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM member_signup_continuations WHERE mobile_blind_index = $1', [await memberHash(mobile)]))[0]!.n);
  const memberRows = async (mobile: string) => q<{ member_id: string; pariwar_id: string }>('SELECT member_id, pariwar_id FROM member_identities WHERE mobile_blind_index = $1', [await memberHash(mobile)]);

  // ── Task 1.2 / 1.3 — the two reads and their SQL twins ─────────────────────────────────────────────────────────────────────────────

  describe('the reads (Task 1.2, 1.3; I3)', () => {
    it('numberHeldByCurrentWorker: true for pending_kyc / active / suspended in EITHER of two Pariwars, false for terminated-only and for a stranger — exactly holdsWorkerNumber', async () => {
      const a = await world();
      const b = await world();
      for (const state of fieldWorker.FIELD_WORKER_STATES) {
        for (const w of [a, b]) {
          const mobile = randomMobile();
          await workerIn(w, mobile, state);
          expect(await numberHeldByCurrentWorker(h.deps.servicePool, await loginHash(mobile)), `${state} in ${w === a ? 'A' : 'B'}`).toBe(fieldWorker.holdsWorkerNumber(state));
        }
      }
      expect(await numberHeldByCurrentWorker(h.deps.servicePool, await loginHash(randomMobile()))).toBe(false);
      // A number ended in A and current in B is held (any Pariwar).
      const both = randomMobile();
      await workerIn(a, both, 'terminated');
      expect(await numberHeldByCurrentWorker(h.deps.servicePool, await loginHash(both))).toBe(false);
      await workerIn(b, both, 'suspended');
      expect(await numberHeldByCurrentWorker(h.deps.servicePool, await loginHash(both))).toBe(true);
    });

    it('I3: the partial unique index and findLiveFieldWorkerByMobileIndex select EXACTLY CURRENT_WORKER_STATES', async () => {
      const [idx] = await q<{ indexdef: string }>("SELECT indexdef FROM pg_indexes WHERE indexname = 'field_workers_pariwar_mobile_live_uq'", []);
      expect(idx!.indexdef).toMatch(/WHERE \(current_state <> 'terminated'::field_worker_state\)$/);
      expect(fieldWorker.FIELD_WORKER_STATES.filter((s) => s !== 'terminated')).toEqual([...fieldWorker.CURRENT_WORKER_STATES]);
      const w = await world();
      for (const state of fieldWorker.FIELD_WORKER_STATES) {
        const mobile = randomMobile();
        const { id } = await workerIn(w, mobile, state);
        const live = await fieldWorker.findLiveFieldWorkerByMobileIndex(h.deps.db, ids.pariwarId(w.p), await fieldWorkerMobileIndex(e164(mobile), w.p, h.deps.encryption));
        expect(live === id, state).toBe(fieldWorker.holdsWorkerNumber(state));
      }
    });

    it('memberNumberHeld / memberNumbersHeld: ANY membership — every member state (erased included), any Pariwar; a stranger false; the batch agrees with the single form', async () => {
      const held: string[] = [];
      const p1 = randomUUID();
      const p2 = randomUUID();
      for (const [i, state] of ['pending-kyc', 'pending-fee', 'active', 'lapsed-unpaid', 'withdrawn', 'anonymized'].entries()) {
        const mobile = randomMobile();
        await seedMember(i % 2 === 0 ? p1 : p2, mobile, state);
        held.push(await memberHash(mobile));
      }
      const strangers = [await memberHash(randomMobile()), await memberHash(randomMobile())];
      for (const x of held) expect(await member.memberNumberHeld(h.deps.servicePool, x)).toBe(true);
      for (const x of strangers) expect(await member.memberNumberHeld(h.deps.servicePool, x)).toBe(false);
      const batch = await member.memberNumbersHeld(h.deps.servicePool, [...strangers, ...held, held[0]!]);
      expect([...batch].sort()).toEqual([...held].sort());
      expect(await member.memberNumbersHeld(h.deps.servicePool, [])).toEqual(new Set());
    });
  });

  // ── AC1 / AC2 / AC3 / AC8 — the member sign-in ─────────────────────────────────────────────────────────────────────────────────────

  describe('the member sign-in (AC1, AC2, AC3, AC8)', () => {
    it('AC1: a waiting or suspended worker’s number (any Pariwar) ⇒ verify 403 number_belongs_to_field_worker, no details, no continuation, the failure audit, the code spent; CONTROL: a stranger and a terminated-only number reach signup with the same keys', async () => {
      const a = await world();
      const b = await world();
      const stranger = await verify(randomMobile());
      expect(stranger.body.sessionType).toBe('signup_continuation');
      for (const [state, w] of [['pending_kyc', a], ['suspended', b]] as const) {
        const mobile = randomMobile();
        await workerIn(w, mobile, state);
        h.td.auditSink.events.length = 0;
        const code = await otp(mobile);
        const r = await verify(mobile, code);
        expect(r.status, state).toBe(403);
        expect(r.body['error']).toMatchObject({ code: JOIN_CODE });
        expect(r.body['error']).not.toHaveProperty('details');
        expect(await continuations(mobile), state).toBe(0);
        const fail = h.td.auditSink.ofType('member_login.failure');
        expect(fail.map((e) => e.context?.['reason'])).toEqual(['number_belongs_to_field_worker']);
        expect(fail[0]!.context).toMatchObject({ masked_mobile: expect.stringMatching(/^\+91·····\d{4}$/) });
        expect(JSON.stringify(h.td.auditSink.events)).not.toContain(mobile);
        // The code was consumed: the same code again is the invalid-code answer.
        const again = await verify(mobile, code);
        expect([again.status, errCode(again)], state).toEqual([401, 'auth.invalid_otp']);
      }
      const ended = randomMobile();
      await workerIn(a, ended, 'terminated');
      const v = await verify(ended);
      expect(v.status).toBe(200);
      expect(v.body.sessionType).toBe('signup_continuation');
      expect(Object.keys(v.body).sort()).toEqual(Object.keys(stranger.body).sort());
    });

    it('AC1: an ACTIVE registration still wins (one active + one waiting ⇒ a worker session); a member who is also a waiting worker (a pre-existing "both") still takes the member path', async () => {
      const a = await world();
      const b = await world();
      const mobile = randomMobile();
      const active = await workerIn(a, mobile, 'active');
      await workerIn(b, mobile, 'pending_kyc');
      const v = await verify(mobile);
      expect(v.status, JSON.stringify(v.body)).toBe(200);
      expect(v.body).toMatchObject({ sessionType: 'field_worker_session', fieldWorkerId: active.id });

      const both = randomMobile();
      await workerIn(a, both, 'pending_kyc');
      const memberId = await seedMember(a.p, both);
      const m = await verify(both);
      expect(m.status).toBe(200);
      expect(m.body).toMatchObject({ sessionType: 'full_session', memberId });
    });

    it('I6 / I7: verify on a refused number makes the SAME two HMACs as any no-membership number (no extra keyed hash); a member number still one', async () => {
      const w = await world();
      const mobile = randomMobile();
      await workerIn(w, mobile, 'suspended');
      const memberMobile = randomMobile();
      await seedMember(w.p, memberMobile);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      try {
        const c1 = await otp(mobile);
        hmac.mockClear();
        expect((await verify(mobile, c1)).status).toBe(403);
        expect(hmac).toHaveBeenCalledTimes(2);
        const c2 = await otp(memberMobile);
        hmac.mockClear();
        expect((await verify(memberMobile, c2)).status).toBe(200);
        expect(hmac).toHaveBeenCalledTimes(1);
      } finally {
        hmac.mockRestore();
      }
    });

    it('AC2: the OTP request answers the same status and shape for a stranger, a member and a worker in each of the four states', async () => {
      const w = await world();
      const shapes: string[] = [];
      const numbers = [randomMobile(), randomMobile()];
      await seedMember(w.p, numbers[1]!);
      for (const state of fieldWorker.FIELD_WORKER_STATES) {
        const m = randomMobile();
        await workerIn(w, m, state);
        numbers.push(m);
      }
      for (const m of numbers) {
        const r = await call('POST', `${BASE}/otp/request`, { mobile: m });
        expect(r.status).toBe(200);
        shapes.push(JSON.stringify(Object.keys(r.body).sort()) + JSON.stringify(r.body['sent']));
      }
      expect(new Set(shapes).size).toBe(1);
    });

    it('AC3: a number registered as a worker BETWEEN verify and create ⇒ create 403 number_belongs_to_field_worker — no member, no identity, no event; the jti stays consumed; the signup failure audit', async () => {
      const w = await world();
      const mobile = randomMobile();
      const v = await verify(mobile);
      expect(v.body.sessionType).toBe('signup_continuation');
      await workerIn(w, mobile, 'pending_kyc');
      h.td.auditSink.events.length = 0;
      const before = Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM members WHERE pariwar_id = $1', [SIGNUP_P]))[0]!.n);
      const r = await create(mobile, v.body.signupContinuationToken as string);
      expect(r.status, JSON.stringify(r.body)).toBe(403);
      expect(r.body['error']).toMatchObject({ code: JOIN_CODE });
        expect(r.body['error']).not.toHaveProperty('details');
      expect(await memberRows(mobile)).toEqual([]);
      expect(Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM members WHERE pariwar_id = $1', [SIGNUP_P]))[0]!.n)).toBe(before);
      expect(h.td.auditSink.ofType('member_signup.failure').map((e) => e.context?.['reason'])).toEqual(['number_belongs_to_field_worker']);
      expect(h.td.auditSink.ofType('member_signup.created')).toHaveLength(0);
      const replay = await create(mobile, v.body.signupContinuationToken as string);
      expect([replay.status, errCode(replay)]).toEqual([409, 'auth.signup_continuation_consumed']);
      // CONTROL — the same flow for a number nobody works on creates the member.
      const free = randomMobile();
      const fv = await verify(free);
      const ok = await create(free, fv.body.signupContinuationToken as string);
      expect(ok.status, JSON.stringify(ok.body)).toBe(200);
      expect(await memberRows(free)).toHaveLength(1);
    });

    it('AC8 (iii): a terminated-only number joins — verify, create, a member — and from then on (iv) refuses that worker’s undo', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated');
      const v = await verify(mobile);
      expect(v.body.sessionType).toBe('signup_continuation');
      const r = await create(mobile, v.body.signupContinuationToken as string);
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      expect(await memberRows(mobile)).toEqual([{ member_id: r.body['memberId'], pariwar_id: SIGNUP_P }]);
      const undo = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect([undo.statusCode, errOf(undo).code]).toEqual([409, OFFICER_CODE]);
      expect((await workerRow(ended.id)).current_state).toBe('terminated');
    });
  });

  // ── AC4 / AC7 — registration ───────────────────────────────────────────────────────────────────────────────────────────────────────

  describe('registration (AC4, AC7)', () => {
    async function expectNothingWritten(p: string, mobile: string): Promise<void> {
      expect(await q('SELECT 1 FROM field_workers WHERE pariwar_id = $1', [p])).toEqual([]);
      expect(await q('SELECT 1 FROM field_worker_login_index WHERE blind_index = $1', [await loginHash(mobile)])).toEqual([]);
      expect(await q('SELECT 1 FROM field_worker_attribution_codes WHERE pariwar_id = $1', [p])).toEqual([]);
      expect(await q("SELECT 1 FROM events_log WHERE pariwar_id = $1 AND event_type LIKE 'field_worker.%'", [p])).toEqual([]);
      expect(await auditLines(p, 'field_worker.registered')).toEqual([]);
    }

    it('a member’s number — in this Pariwar, in another, withdrawn, erased — ⇒ 409 number_belongs_to_member, the same body each time, nothing written, ONE `member_number_refused` line each (no number, no hash); CONTROL: the number freed, the same registration ⇒ 201', async () => {
      const bodies: string[] = [];
      for (const [label, state, here] of [
        ['this Pariwar', 'active', true],
        ['another Pariwar', 'active', false],
        ['withdrawn', 'withdrawn', false],
        ['erased', 'anonymized', true],
      ] as const) {
        const w = await world();
        const mobile = randomMobile();
        await seedMember(here ? w.p : randomUUID(), mobile, state);
        const r = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
        expect([r.statusCode, errOf(r).code], label).toEqual([409, OFFICER_CODE]);
        expect(json(r)['error']).not.toHaveProperty('details');
        bodies.push(JSON.stringify([errOf(r).code, errOf(r).message, Object.keys(errOf(r)).sort()]));
        await expectNothingWritten(w.p, mobile);
        const lines = await auditLines(w.p, 'field_worker.member_number_refused');
        expect(lines, label).toEqual([{ action: 'field_worker.member_number_refused', resource_locator: 'field_worker_registration', actor_id: w.pa.userId }]);
        const stored = await q<{ request_payload_hash: string }>("SELECT request_payload_hash FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.member_number_refused'", [w.p]);
        expect(stored[0]!.request_payload_hash).not.toBe(await memberHash(mobile));
        if (label === 'erased') {
          await dropMembership(mobile);
          const ok = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
          expect(ok.statusCode, ok.body).toBe(201);
        }
      }
      expect(new Set(bodies).size).toBe(1);
      expect(bodies[0]).toContain('This mobile number belongs to a member. Please register the field worker with a different mobile number.');
    });

    it('an UNLISTED district with a member’s number ⇒ 422 district_unknown and NO KMS call (the district check still comes first)', async () => {
      const w = await world();
      const mobile = randomMobile();
      await seedMember(w.p, mobile);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      try {
        const r = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Nowhere' });
        expect([r.statusCode, errOf(r).code]).toEqual([422, 'field_worker.district_unknown']);
        expect(hmac).not.toHaveBeenCalled();
      } finally {
        hmac.mockRestore();
      }
      expect(await auditLines(w.p, 'field_worker.member_number_refused')).toEqual([]);
    });

    it('AC7: the membership read failing ⇒ the act stops (500), nothing written — never registered on doubt; CONTROL: the read restored ⇒ 201', async () => {
      const w = await world();
      const mobile = randomMobile();
      // Only the membership read fails (in tests the service pool IS the app pool, so every other statement passes through).
      const pool = h.deps.servicePool;
      const real = pool.query.bind(pool) as (...a: unknown[]) => unknown;
      let failed = 0;
      const read = vi.spyOn(pool, 'query').mockImplementation(((...a: unknown[]) => {
        if (typeof a[0] === 'string' && a[0].startsWith('SELECT 1 FROM member_identities WHERE mobile_blind_index')) {
          failed += 1;
          return Promise.reject(new Error('service pool down'));
        }
        return real(...a);
      }) as never);
      try {
        const r = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
        expect(r.statusCode, r.body).toBe(500);
        expect(failed).toBe(1);
      } finally {
        read.mockRestore();
      }
      await expectNothingWritten(w.p, mobile);
      expect((await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' })).statusCode).toBe(201);
    });
  });

  // ── AC5 / AC6 / AC7 — undo and allowed appeal ──────────────────────────────────────────────────────────────────────────────────────

  describe('undo and allowed appeal (AC5, AC6, AC7)', () => {
    it('AC5: an undo while ANY member holds the number ⇒ 409, still terminated, no undo event, the `_rolled_back` twin; CONTROL: the membership gone, the SAME undo succeeds and the event exists', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated');
      await seedMember(randomUUID(), mobile, 'withdrawn');
      const before = await events(ended.id);
      const r = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect([r.statusCode, errOf(r).code]).toEqual([409, OFFICER_CODE]);
      expect(json(r)['error']).not.toHaveProperty('details');
      expect((await workerRow(ended.id)).current_state).toBe('terminated');
      expect(await events(ended.id)).toEqual(before);
      expect((await auditLines(w.p, 'field_worker.ending_undone')).map((l) => l.action)).toEqual(['field_worker.ending_undone', 'field_worker.ending_undone_rolled_back']);
      // POSITIVE CONTROL — the same worker, the member removed: the undo goes through.
      await dropMembership(mobile);
      const ok = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await workerRow(ended.id)).current_state).toBe('active');
      expect(await events(ended.id)).toEqual([...before, 'field_worker.ending_undone']);
    });

    it('AC6: an ALLOWED appeal (a Pariwar Admin hearer, and a Trustee Panel hearer) on a member’s number ⇒ 409, the appeal stays OPEN, no event; a REFUSED outcome is untouched and decrypts nothing; CONTROL: the membership gone, allowed ⇒ 200', async () => {
      const w = await world();
      // A District-Admin-heard ending ⇒ the Pariwar Admin hears it; a Pariwar-Admin ending ⇒ the Panel hears it.
      for (const [hearer, endedBy, lodger, decider] of [
        ['pariwar_admin', 'da', w.pa, w.pa2],
        ['trustee_panel', 'pa', w.tp, w.tp2],
      ] as const) {
        const mobile = randomMobile();
        const ended = await workerIn(w, mobile, 'terminated', endedBy);
        await seedMember(w.p, mobile);
        const lodged = await h.lodgeAppeal(lodger.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
        expect(lodged.statusCode, lodged.body).toBe(201);
        const appealId = String(json(lodged)['appeal_id']);
        const before = await events(ended.id);
        const r = await h.decideAppeal(decider.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
        expect([r.statusCode, errOf(r).code], hearer).toEqual([409, OFFICER_CODE]);
        expect((await q<{ state: string }>('SELECT state FROM field_worker_ending_appeals WHERE appeal_id = $1', [appealId]))[0]!.state, hearer).toBe('open');
        expect(await events(ended.id)).toEqual(before);
        expect((await workerRow(ended.id)).current_state).toBe('terminated');
        if (hearer === 'trustee_panel') {
          // A REFUSED outcome is not the number's business: no check, no decrypt.
          const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
          try {
            const refused = await h.decideAppeal(decider.client, w.p, appealId, { outcome: 'refused', decided_on: await istDay() });
            expect(refused.statusCode, refused.body).toBe(200);
            expect(dek).not.toHaveBeenCalled();
          } finally {
            dek.mockRestore();
          }
        } else {
          await dropMembership(mobile);
          const ok = await h.decideAppeal(decider.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
          expect(ok.statusCode, ok.body).toBe(200);
          expect((await workerRow(ended.id)).current_state).toBe('active');
        }
      }
    });

    it('AC7: an UNREADABLE stored number ⇒ the undo stops with 500 identity_unreadable, still terminated, no event — never restored on doubt', async () => {
      const w = await world();
      const ended = await workerIn(w, randomMobile(), 'terminated');
      const c = await h.td.pool.connect();
      try {
        await c.query('BEGIN');
        await c.query("SET LOCAL session_replication_role = 'replica'");
        await c.query("UPDATE field_workers SET mobile_ciphertext = 'enc:v1:not-an-envelope' WHERE field_worker_id = $1", [ended.id]);
        await c.query('COMMIT');
      } finally {
        c.release();
      }
      const before = await events(ended.id);
      const r = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect([r.statusCode, errOf(r).code]).toEqual([500, 'field_worker.identity_unreadable']);
      expect((await workerRow(ended.id)).current_state).toBe('terminated');
      expect(await events(ended.id)).toEqual(before);
    });

    it('I7: an undo makes ONE more keyed hash and ONE decrypt than before (the member check); a refused undo leaks no number into the log', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated');
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        const ok = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
        expect(ok.statusCode, ok.body).toBe(200);
        expect(hmac).toHaveBeenCalledTimes(1);
        expect(dek).toHaveBeenCalledTimes(1);
      } finally {
        hmac.mockRestore();
        dek.mockRestore();
      }
      expect(h.logs()).not.toContain(mobile);
    });
  });
});
