// Story 13.3d — one mobile number, one role (`2026-12-07-559` (i)–(iv), Trustee-ratified; the extent `2026-12-09-571` Q1 A). Live DB
// (twt-test-pg :5433), own-committing (every route commits): fresh Pariwars and random numbers per test, asserted by their own ids.
//
//   · the two reads and their SQL twins (Task 1.2 / 1.3; I3): `numberHeldByCurrentWorker` per state in two Pariwars; `memberNumberHeld` /
//     `memberNumbersHeld` per member state, across Pariwars; the partial unique index and `findLiveFieldWorkerByMobileIndex` select exactly
//     `CURRENT_WORKER_STATES`;
//   · the member sign-in (AC1, AC2, AC3, AC8): verify refuses a waiting / suspended worker's number; the OTP request stays uniform;
//     signup/create refuses a number registered meanwhile; a terminated-only number joins;
//   · the officer (AC4–AC7): registration and undo refuse a member's number (any membership, any state, any Pariwar) — each with "nothing
//     written" AND a POSITIVE control in the same test (an absence after a rollback proves nothing alone). Story 13.3e REWROTE the allowed
//     appeal's leg (AC6): it is now RECORDED as allowed, the worker staying ended until a new number (`new-number.spec.ts`).
// The races (AC12) are in `number-role-race.spec.ts`.

import { randomUUID } from 'node:crypto';

import { encryption, fieldWorker, ids, member } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { numberHeldByCurrentWorker } from '../../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { encryptFieldWorkerField, fieldWorkerMobileIndex } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { payloadHash } from '../../../src/modules/field-worker/write-support.js';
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

  /**
   * Fails ONLY the service-pool statements that start with `prefix`, as a database outage on that one read would (in tests the service
   * pool IS the app pool, so every other statement passes through). `failed()` counts the statements it refused.
   */
  function failServicePoolRead(prefix: string): { failed: () => number; restore: () => void } {
    const pool = h.deps.servicePool;
    const real = pool.query.bind(pool) as (...a: unknown[]) => unknown;
    let n = 0;
    const spy = vi.spyOn(pool, 'query').mockImplementation(((...a: unknown[]) => {
      if (typeof a[0] === 'string' && a[0].trimStart().startsWith(prefix)) {
        n += 1;
        return Promise.reject(new Error('service pool down'));
      }
      return real(...a);
    }) as never);
    return { failed: () => n, restore: () => spy.mockRestore() };
  }
  /**
   * Makes the `n`th (1-based) `computeHmac` call from now on reject, as a KMS outage would; every other call passes through. The legs
   * that use it name WHICH hash is `n`th (an order the handlers fix); `fired()` proves the fault was reached at all.
   */
  function failNthHmac(n: number): { fired: () => boolean; restore: () => void } {
    const kms = h.deps.encryption.kms;
    const real = kms.computeHmac.bind(kms);
    let seen = 0;
    let fired = false;
    const spy = vi.spyOn(kms, 'computeHmac').mockImplementation(async (...a: Parameters<typeof kms.computeHmac>) => {
      seen += 1;
      if (seen === n) {
        fired = true;
        throw new Error('kms unavailable');
      }
      return real(...a);
    });
    return { fired: () => fired, restore: () => spy.mockRestore() };
  }
  /**
   * Everything written to the console while armed. Story 14.7a moved the handlers' console lines onto the server logger (so `h.logs()`
   * sees them) and lint bans `console` in deployed code — this capture stays as a guard that nothing writes to the console. An Error anywhere in an argument is rendered with its message and stack, and a cycle is cut, so a number inside either shows.
   */
  function captureConsole(): { text: () => string; restore: () => void } {
    const lines: string[] = [];
    const show = (x: unknown): string => {
      if (x instanceof Error) return `${x.name}: ${x.message}\n${x.stack ?? ''}`;
      if (typeof x === 'string') return x;
      const seen = new WeakSet<object>();
      try {
        return JSON.stringify(x, (_k, v: unknown) => {
          if (v instanceof Error) return `${v.name}: ${v.message}\n${v.stack ?? ''}`;
          if (typeof v === 'object' && v !== null) {
            if (seen.has(v)) return '[cycle]';
            seen.add(v);
          }
          return v;
        });
      } catch {
        return String(x);
      }
    };
    const spies = (['debug', 'log', 'info', 'warn', 'error'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation((...a: unknown[]) => {
        lines.push(a.map(show).join(' '));
      }),
    );
    return {
      text: () => lines.join('\n'),
      restore: () => {
        for (const s of spies) s.mockRestore();
      },
    };
  }
  const MEMBER_READ = 'SELECT 1 FROM member_identities WHERE mobile_blind_index';
  const WORKER_READ = 'SELECT 1 FROM field_worker_login_index';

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

    it('AC2: the OTP request answers the same status and shape for a stranger, a member and a worker in each of the four states — with the SAME NUMBER of keyed hashes and the SAME statements, and no read of a worker or member index', async () => {
      const w = await world();
      const shapes: string[] = [];
      const hmacCounts: number[] = [];
      const profiles: string[] = [];
      const numbers = [randomMobile(), randomMobile()];
      await seedMember(w.p, numbers[1]!);
      for (const state of fieldWorker.FIELD_WORKER_STATES) {
        const m = randomMobile();
        await workerIn(w, m, state);
        numbers.push(m);
      }
      const pools = [...new Set([h.deps.servicePool, h.deps.pool])];
      for (const m of numbers) {
        const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
        const statements: string[] = [];
        const reads = pools.map((pool) => {
          const real = pool.query.bind(pool) as (...a: unknown[]) => unknown;
          return vi.spyOn(pool, 'query').mockImplementation(((...a: unknown[]) => {
            if (typeof a[0] === 'string') statements.push(a[0].replace(/\s+/g, ' ').trim());
            return real(...a);
          }) as never);
        });
        try {
          const r = await call('POST', `${BASE}/otp/request`, { mobile: m });
          expect(r.status).toBe(200);
          shapes.push(JSON.stringify(Object.keys(r.body).sort()) + JSON.stringify(r.body['sent']));
          hmacCounts.push(hmac.mock.calls.length);
        } finally {
          for (const read of reads) read.mockRestore();
          hmac.mockRestore();
        }
        profiles.push(JSON.stringify(statements));
      }
      expect(new Set(shapes).size).toBe(1);
      // ONE keyed hash whoever holds the number — a worker LOGIN hash computed on top would make it two. (The COUNT is what is pinned, not
      // which hash it is.)
      expect([...new Set(hmacCounts)]).toEqual([1]);
      // The same statements for every number — and a NON-EMPTY list (the OTP request does issue pool statements, so an empty capture would
      // mean the spy saw nothing and the two checks below proved nothing) — and none of them reads a worker or a member index.
      expect(new Set(profiles).size).toBe(1);
      expect((JSON.parse(profiles[0]!) as string[]).length).toBeGreaterThan(0);
      expect(profiles.join('')).not.toMatch(/field_worker_login_index|field_workers|member_identities/);
    });

    it('I7: signup/create makes ONE more keyed hash than before (the worker LOGIN hash) — two in all, the member hash and the login hash', async () => {
      const mobile = randomMobile();
      const v = await verify(mobile);
      expect(v.body.sessionType).toBe('signup_continuation');
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      try {
        const r = await create(mobile, v.body.signupContinuationToken as string);
        expect(r.status, JSON.stringify(r.body)).toBe(200);
        expect(hmac).toHaveBeenCalledTimes(2);
      } finally {
        hmac.mockRestore();
      }
    });

    it('AC1 / I5: the worker read failing at VERIFY ⇒ the lookup stops (500) with the `membership_lookup_error` failure audit, no continuation; CONTROL: the read restored, a fresh code ⇒ the signup continuation', async () => {
      const mobile = randomMobile();
      const code = await otp(mobile);
      h.td.auditSink.events.length = 0;
      const read = failServicePoolRead(WORKER_READ);
      try {
        const r = await verify(mobile, code);
        expect(r.status, JSON.stringify(r.body)).toBe(500);
        expect(read.failed()).toBe(1);
      } finally {
        read.restore();
      }
      expect(h.td.auditSink.ofType('member_login.failure').map((e) => e.context?.['reason'])).toEqual(['membership_lookup_error']);
      expect(await continuations(mobile)).toBe(0);
      const ok = await verify(mobile);
      expect([ok.status, ok.body.sessionType]).toEqual([200, 'signup_continuation']);
    });

    it('AC1 / I5: a KMS failure on the worker LOGIN hash at VERIFY ⇒ the lookup stops (500) with the `membership_lookup_error` failure audit, no continuation; CONTROL: a fresh code ⇒ the signup continuation', async () => {
      const mobile = randomMobile();
      const code = await otp(mobile);
      h.td.auditSink.events.length = 0;
      // verify's keyed hashes, in order: 1 = the member hash, 2 = the worker login hash (taken only for a number with no membership).
      const fail = failNthHmac(2);
      try {
        const r = await verify(mobile, code);
        expect(r.status, JSON.stringify(r.body)).toBe(500);
        expect(fail.fired()).toBe(true);
      } finally {
        fail.restore();
      }
      expect(h.td.auditSink.ofType('member_login.failure').map((e) => e.context?.['reason'])).toEqual(['membership_lookup_error']);
      expect(await continuations(mobile)).toBe(0);
      const ok = await verify(mobile);
      expect([ok.status, ok.body.sessionType]).toEqual([200, 'signup_continuation']);
    });

    it('AC3 / I5: the worker read failing at CREATE ⇒ 500, no member, no identity — never created on doubt (the continuation is spent); CONTROL: a fresh code and the read restored ⇒ the member is created', async () => {
      const mobile = randomMobile();
      const v = await verify(mobile);
      const countMembers = async () => Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM members WHERE pariwar_id = $1', [SIGNUP_P]))[0]!.n);
      const before = await countMembers();
      const read = failServicePoolRead(WORKER_READ);
      try {
        const r = await create(mobile, v.body.signupContinuationToken as string);
        expect(r.status, JSON.stringify(r.body)).toBe(500);
        expect(read.failed()).toBe(1);
      } finally {
        read.restore();
      }
      expect(await memberRows(mobile)).toEqual([]);
      expect(await countMembers()).toBe(before);
      // The failure came AFTER the continuation was spent (the opposite of the KMS-hash leg below, which fails before it): the same token is refused.
      const replay = await create(mobile, v.body.signupContinuationToken as string);
      expect([replay.status, errCode(replay)]).toEqual([409, 'auth.signup_continuation_consumed']);
      const again = await verify(mobile);
      const ok = await create(mobile, again.body.signupContinuationToken as string);
      expect(ok.status, JSON.stringify(ok.body)).toBe(200);
      expect(await memberRows(mobile)).toHaveLength(1);
    });

    it('AC3 / I5: a KMS failure on the worker LOGIN hash at CREATE ⇒ 500 BEFORE the continuation is spent — the SAME token, retried, creates the member', async () => {
      const mobile = randomMobile();
      const v = await verify(mobile);
      const token = v.body.signupContinuationToken as string;
      // create's keyed hashes, in order: 1 = the member hash (step 2), 2 = the worker login hash (step 2b).
      const fail = failNthHmac(2);
      try {
        const r = await create(mobile, token);
        expect(r.status, JSON.stringify(r.body)).toBe(500);
        expect(fail.fired()).toBe(true);
      } finally {
        fail.restore();
      }
      expect(await memberRows(mobile)).toEqual([]);
      const retry = await create(mobile, token);
      expect(retry.status, JSON.stringify(retry.body)).toBe(200);
      expect(await memberRows(mobile)).toHaveLength(1);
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
        // The stored hash is the CONSTANT one the handler builds from the Pariwar alone (I8) — equal to it exactly, so a number (or any hash
        // of it) folded into the payload changes it and goes red. (`not.toBe(memberHash)` could never fail: a sha256 of a JSON is never an HMAC.)
        expect(stored).toHaveLength(1);
        expect(stored[0]!.request_payload_hash, label).toBe(payloadHash({ pariwar_id: w.p, refused: 'member_number' }));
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

    it('AC7: a KMS failure on the member hash ⇒ the act stops (500), nothing written — never registered on doubt; CONTROL: the KMS restored ⇒ 201', async () => {
      const w = await world();
      const mobile = randomMobile();
      // After the district check the member hash is the registration's FIRST keyed hash (I7: no KMS call before the district check).
      const fail = failNthHmac(1);
      try {
        const r = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
        expect(r.statusCode, r.body).toBe(500);
        expect(fail.fired()).toBe(true);
      } finally {
        fail.restore();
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
      // The console stays armed until the state reads below are done, so a log line written after the response settles is still seen.
      const con = captureConsole();
      try {
        const r = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
        expect([r.statusCode, errOf(r).code]).toEqual([409, OFFICER_CODE]);
        expect(json(r)['error']).not.toHaveProperty('details');
        expect((await workerRow(ended.id)).current_state).toBe('terminated');
        expect(await events(ended.id)).toEqual(before);
        expect((await auditLines(w.p, 'field_worker.ending_undone')).map((l) => l.action)).toEqual(['field_worker.ending_undone', 'field_worker.ending_undone_rolled_back']);
        // I8: the REFUSED undo decrypted the stored number and read it against the members — and the number is in no log line (the Fastify
        // logger AND the console, which is where the handlers log; the refused path writes nothing to the console today, so the console half
        // is a guard against a future log line, proven by a mutant that adds one).
        expect(h.logs()).not.toContain(mobile);
        expect(con.text()).not.toContain(mobile);
      } finally {
        con.restore();
      }
      // POSITIVE CONTROL — the same worker, the member removed: the undo goes through.
      await dropMembership(mobile);
      const ok = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await workerRow(ended.id)).current_state).toBe('active');
      expect(await events(ended.id)).toEqual([...before, 'field_worker.ending_undone']);
    });

    // REWRITTEN ON PURPOSE by Story 13.3e (AC1; the Panel's `2026-12-09-571` item 2) — 13.3d's interim refused this allowed decision with 409
    // and left the appeal OPEN; the ruling RECORDS it as allowed: the worker stays ended until a Pariwar Admin gives them a new number.
    it('AC6 → 13.3e AC1: an ALLOWED appeal (a Pariwar Admin hearer, and a Trustee Panel hearer) on a member’s number ⇒ 200, the appeal `allowed` and awaits_new_number, worker null; the worker row, its events, its sign-in row and its sessions untouched; ONE audit line, no twin; a REFUSED outcome decrypts nothing; CONTROL: no member ⇒ the restore', async () => {
      const w = await world();
      // A District-Admin-heard ending ⇒ the Pariwar Admin hears it; a Pariwar-Admin ending ⇒ the Panel hears it.
      for (const [hearer, endedBy, lodger, decider] of [
        ['pariwar_admin', 'da', w.pa, w.pa2],
        ['trustee_panel', 'pa', w.tp, w.tp2],
      ] as const) {
        const mobile = randomMobile();
        // The worker SIGNS IN while still active (the number is nobody's but theirs), so there are saved sign-ins to leave alone — a worker who
        // never signed in has none, and "the sessions are untouched" would compare [] with [].
        const active = await workerIn(w, mobile, 'active');
        const signedIn = await verify(mobile);
        expect(signedIn.body['sessionType'], hearer).toBe('field_worker_session');
        const endRes = await h.terminate((endedBy === 'pa' ? w.pa : w.da).client, w.p, active.id, { reason_code: 'inactive', ended_on: await istDay() });
        expect(endRes.statusCode, endRes.body).toBe(200);
        const ended = { id: active.id, v: Number(json(endRes)['state_event_version']) };
        await seedMember(w.p, mobile);
        const lodged = await h.lodgeAppeal(lodger.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
        expect(lodged.statusCode, lodged.body).toBe(201);
        const appealId = String(json(lodged)['appeal_id']);
        const before = await events(ended.id);
        const rowBefore = await q('SELECT * FROM field_workers WHERE field_worker_id = $1', [ended.id]);
        const indexBefore = await q('SELECT * FROM field_worker_login_index WHERE field_worker_id = $1', [ended.id]);
        const tokensBefore = await q('SELECT * FROM field_worker_refresh_tokens WHERE field_worker_id = $1', [ended.id]);
        expect(tokensBefore.length, `${hearer}: a saved sign-in exists to be left alone`).toBeGreaterThan(0);
        expect(indexBefore.length, `${hearer}: the sign-in row exists to be left alone`).toBe(1);
        const r = await h.decideAppeal(decider.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
        expect(r.statusCode, `${hearer}: ${r.body}`).toBe(200);
        expect(json(r)['worker'], hearer).toBeNull();
        expect(json(r)['appeal'], hearer).toMatchObject({ appeal_id: appealId, state: 'allowed', awaits_new_number: true });
        expect(await q('SELECT * FROM field_workers WHERE field_worker_id = $1', [ended.id]), hearer).toEqual(rowBefore);
        expect(await q('SELECT * FROM field_worker_login_index WHERE field_worker_id = $1', [ended.id]), hearer).toEqual(indexBefore);
        expect(await q('SELECT * FROM field_worker_refresh_tokens WHERE field_worker_id = $1', [ended.id]), hearer).toEqual(tokensBefore);
        expect(await events(ended.id), hearer).toEqual(before);
        expect(await events(appealId), hearer).toEqual(['field_worker_ending_appeal.lodged', 'field_worker_ending_appeal.allowed']);
        const payload = (await q<{ payload: Record<string, unknown> }>('SELECT payload FROM events_log WHERE stream_id = $1 ORDER BY event_version DESC LIMIT 1', [appealId]))[0]!.payload;
        expect(payload, hearer).toMatchObject({ undone_event_id: null, restore: 'awaits_new_number' });
        const lines = (await auditLines(w.p, 'field_worker_ending_appeal.allowed')).filter((l) => l.resource_locator.endsWith(appealId));
        expect(lines.map((l) => l.action), hearer).toEqual(['field_worker_ending_appeal.allowed']);
      }
      // A REFUSED outcome is not the number's business: no check, no decrypt (a fresh worker on a member's number, the Panel hearing).
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated', 'pa');
      await seedMember(w.p, mobile);
      const lodged = await h.lodgeAppeal(w.tp.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
      const appealId = String(json(lodged)['appeal_id']);
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        const refused = await h.decideAppeal(w.tp2.client, w.p, appealId, { outcome: 'refused', decided_on: await istDay() });
        expect(refused.statusCode, refused.body).toBe(200);
        expect(json(refused)['appeal']).toMatchObject({ state: 'refused', awaits_new_number: false });
        expect(dek).not.toHaveBeenCalled();
        // POSITIVE CONTROL for "decrypts nothing" — the ALLOWED decision on a member's number DOES decrypt the stored number (the same spy).
        const heldMobile = randomMobile();
        const held = await workerIn(w, heldMobile, 'terminated', 'pa');
        await seedMember(w.p, heldMobile);
        const heldLodged = await h.lodgeAppeal(w.tp.client, w.p, held.id, { expected_ending_version: held.v, received_on: await istDay(), received_via: 'phone' });
        dek.mockClear();
        const heldAllowed = await h.decideAppeal(w.tp2.client, w.p, String(json(heldLodged)['appeal_id']), { outcome: 'allowed', decided_on: await istDay() });
        expect(heldAllowed.statusCode, heldAllowed.body).toBe(200);
        expect(dek).toHaveBeenCalled();
      } finally {
        dek.mockRestore();
      }
      // POSITIVE CONTROL — no member holds the number: allowed restores the worker in the same transaction, as before (13.1f AD9).
      const free = await workerIn(w, randomMobile(), 'terminated', 'da');
      const lodgedFree = await h.lodgeAppeal(w.pa.client, w.p, free.id, { expected_ending_version: free.v, received_on: await istDay(), received_via: 'phone' });
      const ok = await h.decideAppeal(w.pa2.client, w.p, String(json(lodgedFree)['appeal_id']), { outcome: 'allowed', decided_on: await istDay() });
      expect(ok.statusCode, ok.body).toBe(200);
      expect(json(ok)['appeal']).toMatchObject({ state: 'allowed', awaits_new_number: false });
      expect(json(ok)['worker']).toMatchObject({ current_state: 'active' });
      expect((await workerRow(free.id)).current_state).toBe('active');
    });

    // Story 13.3e (I6; `-465` Q7 A is untouched) — `assertNumberFree` runs FIRST in the decision: the OLD number live again in this Pariwar refuses
    // `allowed` (409 number_registered_again) EVEN WHEN a member also holds it — the record-as-allowed branch is never reached, the appeal stays
    // OPEN. The check was pinned for the undo only; nothing pinned it for the decision once the member branch existed.
    it('I6: a LIVE registration on the ended worker\'s number refuses the allowed decision (409 number_registered_again) even when a member also holds the number; the appeal stays open; CONTROL: once that registration is ended the same decision records as allowed and waiting', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated', 'da');
      // The number is registered again (the earlier ending SHOWN and SEEN — `previous_endings_seen` — and linked), BEFORE a member joins on it.
      const again = await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna', previous_endings_seen: true, link_to: ended.id });
      expect(again.statusCode, again.body).toBe(201);
      const liveId = String(json(again)['field_worker_id']);
      await seedMember(w.p, mobile);
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
      expect(lodged.statusCode, lodged.body).toBe(201);
      const appealId = String(json(lodged)['appeal_id']);
      const before = await events(ended.id);
      const refused = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
      expect([refused.statusCode, errOf(refused).code]).toEqual([409, 'field_worker.number_registered_again']);
      expect(await events(ended.id)).toEqual(before);
      expect(await events(appealId)).toEqual(['field_worker_ending_appeal.lodged']); // still open: no `allowed` event
      expect((await workerRow(ended.id)).current_state).toBe('terminated');
      // CONTROL — end the live registration; the number is free of workers, a member still holds it: recorded as allowed, waiting.
      const endLive = await h.terminate(w.pa.client, w.p, liveId, { reason_code: 'registered_in_error', ended_on: await istDay() });
      expect(endLive.statusCode, endLive.body).toBe(200);
      const ok = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
      expect(ok.statusCode, ok.body).toBe(200);
      expect(json(ok)['appeal']).toMatchObject({ state: 'allowed', awaits_new_number: true });
      expect(json(ok)['worker']).toBeNull();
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

    it('AC7: the other side unreadable — the membership read down, the key service down (503), a KMS failure on the member hash, a stored value that decrypts but is not a number — ⇒ the undo stops, still terminated, no event; CONTROL: nothing injected ⇒ 200', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await workerIn(w, mobile, 'terminated');
      const before = await events(ended.id);
      const attempt = async (label: string, status: number, code?: string) => {
        const r = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
        expect(r.statusCode, `${label}: ${r.body}`).toBe(status);
        if (code !== undefined) expect(errOf(r).code, label).toBe(code);
        expect((await workerRow(ended.id)).current_state, label).toBe('terminated');
        expect(await events(ended.id), label).toEqual(before);
      };
      const setCiphertext = async (value: string) => {
        const c = await h.td.pool.connect();
        try {
          await c.query('BEGIN');
          await c.query("SET LOCAL session_replication_role = 'replica'");
          await c.query('UPDATE field_workers SET mobile_ciphertext = $2 WHERE field_worker_id = $1', [ended.id, value]);
          await c.query('COMMIT');
        } finally {
          c.release();
        }
      };

      // (1) the membership read — the statement that asks whether a member holds the number — is down.
      const read = failServicePoolRead(MEMBER_READ);
      try {
        await attempt('membership read down', 500);
        expect(read.failed()).toBe(1);
      } finally {
        read.restore();
      }
      // (2) the key service is down while the stored number is decrypted: the existing 503 for that class.
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        dek.mockRejectedValueOnce(Object.assign(new Error('unavailable'), { code: 14 }));
        await attempt('key service down', 503, 'field_worker.decrypt_unavailable');
      } finally {
        dek.mockRestore();
      }
      // (3) the KMS keyed hash of the number (the member form) fails — the undo's only keyed hash.
      const hmac = failNthHmac(1);
      try {
        await attempt('kms hash down', 500);
        expect(hmac.fired()).toBe(true);
      } finally {
        hmac.restore();
      }
      // (4) the stored value opens (a validly sealed value) but is not a number: never restored on doubt. The stored ciphertext is put back
      // even if the attempt's assertions throw, so a failure here cannot leave a tampered row behind for the control.
      const original = (await q<{ mobile_ciphertext: string }>('SELECT mobile_ciphertext FROM field_workers WHERE field_worker_id = $1', [ended.id]))[0]!.mobile_ciphertext;
      await setCiphertext(await encryptFieldWorkerField('not-a-mobile-number', w.p, h.deps.encryption));
      try {
        await attempt('not a number', 500, 'field_worker.identity_unreadable');
      } finally {
        await setCiphertext(original);
      }
      // CONTROL: nothing injected, the stored value back — the SAME undo goes through (so each refusal above was the injected fault).
      const ok = await h.undoEnding(w.pa.client, w.p, ended.id, ended.v);
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await workerRow(ended.id)).current_state).toBe('active');
    });

    /** A District-Admin-ended worker whose appeal a Pariwar Admin hears (lodged by `w.pa`, decided by the other Pariwar Admin, `w.pa2`). */
    async function lodgedAppeal(w: World, mobile: string): Promise<{ id: string; appealId: string }> {
      const ended = await workerIn(w, mobile, 'terminated', 'da');
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
      expect(lodged.statusCode, lodged.body).toBe(201);
      return { id: ended.id, appealId: String(json(lodged)['appeal_id']) };
    }

    it('AC7: the membership read down ⇒ the ALLOWED appeal stops (500), the appeal stays OPEN, the worker stays terminated, no event; CONTROL: the read restored ⇒ 200', async () => {
      const w = await world();
      const { id, appealId } = await lodgedAppeal(w, randomMobile());
      const before = await events(id);
      const read = failServicePoolRead(MEMBER_READ);
      try {
        const r = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
        expect(r.statusCode, r.body).toBe(500);
        expect(read.failed()).toBe(1);
      } finally {
        read.restore();
      }
      expect((await q<{ state: string }>('SELECT state FROM field_worker_ending_appeals WHERE appeal_id = $1', [appealId]))[0]!.state).toBe('open');
      expect((await workerRow(id)).current_state).toBe('terminated');
      expect(await events(id)).toEqual(before);
      const ok = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await workerRow(id)).current_state).toBe('active');
    });

    it('AC7: the key service down (503) and a KMS failure on the member hash (500) ⇒ the ALLOWED appeal stops, the appeal stays OPEN, the worker stays terminated, no event; CONTROL: nothing injected ⇒ 200', async () => {
      const w = await world();
      const { id, appealId } = await lodgedAppeal(w, randomMobile());
      const before = await events(id);
      const attempt = async (label: string, status: number, code?: string) => {
        const r = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
        expect(r.statusCode, `${label}: ${r.body}`).toBe(status);
        if (code !== undefined) expect(errOf(r).code, label).toBe(code);
        expect((await q<{ state: string }>('SELECT state FROM field_worker_ending_appeals WHERE appeal_id = $1', [appealId]))[0]!.state, label).toBe('open');
        expect((await workerRow(id)).current_state, label).toBe('terminated');
        expect(await events(id), label).toEqual(before);
      };
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        dek.mockRejectedValueOnce(Object.assign(new Error('unavailable'), { code: 14 }));
        await attempt('key service down', 503, 'field_worker.decrypt_unavailable');
      } finally {
        dek.mockRestore();
      }
      const hmac = failNthHmac(1);
      try {
        await attempt('kms hash down', 500);
        expect(hmac.fired()).toBe(true);
      } finally {
        hmac.restore();
      }
      const ok = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await workerRow(id)).current_state).toBe('active');
    });

    it('I7: an ALLOWED appeal makes ONE more keyed hash and ONE decrypt than before (the member check) — one of each in all', async () => {
      const w = await world();
      const { id, appealId } = await lodgedAppeal(w, randomMobile());
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        const ok = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
        expect(ok.statusCode, ok.body).toBe(200);
        expect(hmac).toHaveBeenCalledTimes(1);
        expect(dek).toHaveBeenCalledTimes(1);
      } finally {
        hmac.mockRestore();
        dek.mockRestore();
      }
      expect((await workerRow(id)).current_state).toBe('active');
    });

    it('I7: an undo makes ONE more keyed hash and ONE decrypt than before (the member check) — one of each in all — and the Fastify log never holds the number', async () => {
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
