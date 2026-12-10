// Story 13.3d (Task 2.2; AC12; QD3 A; I2, I9) — the number-role lock makes "one number, one role" hold when two of the four paths race.
// Live DB, own-committing. For each pair — (registration × signup/create), (undo × signup/create), (allowed appeal × signup/create), and
// Story 13.3e's FIFTH path (new number × signup/create, new number × registration) — BOTH
// interleavings are FORCED: the test holds the lock itself (through `lockNumberRole`, ⛔ a copied SQL string), starts path A and waits until
// A is QUEUED on that lock in `pg_locks`, starts path B and waits until B is queued behind it, then releases. Postgres grants a lock's
// waiters in queue order, so A runs first and B reads A's committed row: exactly one wins, the other is refused with its ratified code,
// and the number never ends up BOTH a current worker's and a member's.

import { randomUUID } from 'node:crypto';

import { encryption } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { numberHeldByCurrentWorker } from '../../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { insertSignupContinuation } from '../../../src/modules/auth/member/member-auth.repo.js';
import { signSignupContinuation } from '../../../src/modules/auth/member/tokens.js';
import { lockNumberRole } from '../../../src/modules/auth/shared/number-role-lock.js';
import { hasDatabase } from '../_setup.js';
import { createHarness, json, type Client, type Harness } from './_registration-harness.js';

const NAME = 'Numberrace Distinctive-Surname';
const SIGNUP_P = randomUUID();
const JOIN_CODE = 'auth.number_belongs_to_field_worker';
const OFFICER_CODE = 'field_worker.number_belongs_to_member';

function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}

interface Settled {
  status: number;
  code: string | undefined;
  body: string;
}

describe.skipIf(!hasDatabase)('Story 13.3d — the number-role lock under forced races (live DB)', { timeout: 120_000 }, () => {
  let h: Harness;

  beforeAll(async () => {
    h = await createHarness({ env: { DEFAULT_SIGNUP_PARIWAR_ID: SIGNUP_P } });
  });
  afterAll(async () => {
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const members = (await c.query<{ id: string }>('SELECT member_id AS id FROM members WHERE pariwar_id = $1', [SIGNUP_P])).rows.map((r) => r.id);
      await c.query('DELETE FROM member_refresh_tokens WHERE member_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM member_trusted_devices WHERE member_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM member_identities WHERE pariwar_id = $1', [SIGNUP_P]);
      await c.query('DELETE FROM events_log WHERE stream_id = ANY($1::uuid[])', [members]);
      await c.query('DELETE FROM members WHERE pariwar_id = $1', [SIGNUP_P]);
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
  const e164 = (m: string) => encryption.normalizeMobile(m) as string;
  const memberHash = async (m: string) => (await encryption.mobileBlindIndex(m, h.deps.encryption)) as string;

  /** The number ends up BOTH a current worker's and a member's — what the lock exists to prevent (I2). */
  async function both(mobile: string): Promise<boolean> {
    const isMember = (await q('SELECT 1 FROM member_identities WHERE mobile_blind_index = $1', [await memberHash(mobile)])).length > 0;
    const isWorker = await numberHeldByCurrentWorker(h.deps.servicePool, await encryption.fieldWorkerLoginIndex(e164(mobile), h.deps.encryption));
    return isMember && isWorker;
  }

  /** The test's own hold on the number's lock, on its own connection and transaction (taken through `lockNumberRole`). */
  async function hold(mobile: string): Promise<{ release: () => Promise<void> }> {
    const c: pg.PoolClient = await h.td.pool.connect();
    await c.query('BEGIN');
    await lockNumberRole(c, await memberHash(mobile));
    return {
      release: async () => {
        await c.query('COMMIT');
        c.release();
      },
    };
  }

  /** How many backends are QUEUED (not granted) on this number's lock. A single-int8 advisory key shows its low 32 bits as `objid`. */
  async function queued(mobile: string): Promise<number> {
    const r = await q<{ n: string }>(
      `SELECT count(*)::text AS n FROM pg_locks
        WHERE locktype = 'advisory' AND NOT granted AND objsubid = 1
          AND objid::bigint = (hashtext('number_role:' || $1::text)::bigint & 4294967295)`,
      [await memberHash(mobile)],
    );
    return Number(r[0]!.n);
  }
  async function untilQueued(mobile: string, n: number): Promise<void> {
    const deadline = Date.now() + 15_000;
    let seen = 0;
    while (Date.now() < deadline) {
      seen = await queued(mobile);
      if (seen >= n) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`expected ${String(n)} request(s) queued on the number-role lock, saw ${String(seen)}`);
  }

  const settle = (p: Promise<{ statusCode: number; body: string }>): Promise<Settled> =>
    p.then((r) => {
      let code: string | undefined;
      try {
        code = (JSON.parse(r.body) as { error?: { code?: string } }).error?.code;
      } catch {
        code = undefined;
      }
      return { status: r.statusCode, code, body: r.body };
    });

  /** A signup continuation for `mobile`, minted directly (the verify step is not the race under test). */
  async function continuation(mobile: string): Promise<string> {
    const blindIndex = await memberHash(mobile);
    const jti = randomUUID();
    await insertSignupContinuation(h.deps.pool, { jti, mobileBlindIndex: blindIndex, expiresAt: new Date(Date.now() + 30 * 60_000) });
    return signSignupContinuation(h.app, { mobileBlindIndex: blindIndex, jti }, 30 * 60_000);
  }
  const create = async (mobile: string, token: string) =>
    settle(
      h.app.inject({
        method: 'POST',
        url: '/api/v1/member/auth/signup/create',
        payload: { mobile, deviceId: 'race-phone', deviceLabel: 'Phone' },
        headers: { origin: 'http://localhost:3001', authorization: `Bearer ${token}` },
      }),
    );

  /** Hold the lock, queue A, queue B behind it, release — A runs first, B sees A's committed row. */
  async function race(mobile: string, first: () => Promise<Settled>, second: () => Promise<Settled>): Promise<[Settled, Settled]> {
    const held = await hold(mobile);
    let a: Promise<Settled> | undefined;
    let b: Promise<Settled> | undefined;
    try {
      a = first();
      await untilQueued(mobile, 1);
      b = second();
      await untilQueued(mobile, 2);
    } finally {
      await held.release();
    }
    return [await a!, await b!];
  }

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    pa2: { client: Client; userId: string };
    da: { client: Client; userId: string };
  }
  async function world(): Promise<World> {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna');
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      pa2: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Ravi Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
    };
  }
  /** An ended worker (ended by the District Admin, so a Pariwar Admin hears an appeal) — the number is free to join. */
  async function endedWorker(w: World, mobile: string): Promise<{ id: string; v: number }> {
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
    expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    const r = await h.terminate(w.da.client, w.p, id, { reason_code: 'inactive', ended_on: await istDay() });
    expect(r.statusCode, r.body).toBe(200);
    return { id, v: Number(json(r)['state_event_version']) };
  }
  const register = (w: World, mobile: string) => () => settle(h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' }));

  describe('registration × signup/create', () => {
    it('registration first ⇒ registered (201); the signup is refused 403 number_belongs_to_field_worker; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const token = await continuation(mobile);
      const [reg, signup] = await race(mobile, register(w, mobile), () => create(mobile, token));
      expect(reg.status, reg.body).toBe(201);
      expect([signup.status, signup.code], signup.body).toEqual([403, JOIN_CODE]);
      expect(await both(mobile)).toBe(false);
    });

    it('signup first ⇒ a member (200); the registration is refused 409 number_belongs_to_member; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const token = await continuation(mobile);
      const [signup, reg] = await race(mobile, () => create(mobile, token), register(w, mobile));
      expect(signup.status, signup.body).toBe(200);
      expect([reg.status, reg.code], reg.body).toEqual([409, OFFICER_CODE]);
      expect(await both(mobile)).toBe(false);
    });
  });

  describe('undo × signup/create', () => {
    it('undo first ⇒ restored (200); the signup is refused 403; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await endedWorker(w, mobile);
      const token = await continuation(mobile);
      const [undo, signup] = await race(mobile, () => settle(h.undoEnding(w.pa.client, w.p, ended.id, ended.v)), () => create(mobile, token));
      expect(undo.status, undo.body).toBe(200);
      expect([signup.status, signup.code], signup.body).toEqual([403, JOIN_CODE]);
      expect(await both(mobile)).toBe(false);
    });

    it('signup first ⇒ a member (200); the undo is refused 409; still terminated; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const ended = await endedWorker(w, mobile);
      const token = await continuation(mobile);
      const [signup, undo] = await race(mobile, () => create(mobile, token), () => settle(h.undoEnding(w.pa.client, w.p, ended.id, ended.v)));
      expect(signup.status, signup.body).toBe(200);
      expect([undo.status, undo.code], undo.body).toEqual([409, OFFICER_CODE]);
      expect((await q<{ s: string }>('SELECT current_state AS s FROM field_workers WHERE field_worker_id = $1', [ended.id]))[0]!.s).toBe('terminated');
      expect(await both(mobile)).toBe(false);
    });
  });

  describe('allowed appeal × signup/create', () => {
    async function openAppeal(w: World, mobile: string): Promise<string> {
      const ended = await endedWorker(w, mobile);
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
      expect(lodged.statusCode, lodged.body).toBe(201);
      return String(json(lodged)['appeal_id']);
    }
    const allow = (w: World, appealId: string) => async () => settle(h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() }));

    it('appeal first ⇒ allowed (200); the signup is refused 403; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const appealId = await openAppeal(w, mobile);
      const token = await continuation(mobile);
      const [allowed, signup] = await race(mobile, allow(w, appealId), () => create(mobile, token));
      expect(allowed.status, allowed.body).toBe(200);
      expect([signup.status, signup.code], signup.body).toEqual([403, JOIN_CODE]);
      expect(await both(mobile)).toBe(false);
    });

    // REWRITTEN ON PURPOSE by Story 13.3e (AC1; the Panel's `2026-12-09-571` item 2): the decision is RECORDED as allowed, the worker stays ended.
    it('signup first ⇒ a member (200); the allowed decision is RECORDED (200, awaits_new_number, worker null) and the worker stays terminated; never both', async () => {
      const w = await world();
      const mobile = randomMobile();
      const appealId = await openAppeal(w, mobile);
      const token = await continuation(mobile);
      const [signup, allowed] = await race(mobile, () => create(mobile, token), allow(w, appealId));
      expect(signup.status, signup.body).toBe(200);
      expect(allowed.status, allowed.body).toBe(200);
      const body = JSON.parse(allowed.body) as { appeal: Record<string, unknown>; worker: unknown };
      expect(body.worker).toBeNull();
      expect(body.appeal).toMatchObject({ state: 'allowed', awaits_new_number: true });
      expect((await q<{ s: string }>('SELECT state AS s FROM field_worker_ending_appeals WHERE appeal_id = $1', [appealId]))[0]!.s).toBe('allowed');
      expect((await q<{ s: string }>('SELECT fw.current_state AS s FROM field_workers fw JOIN field_worker_ending_appeals a ON a.field_worker_id = fw.field_worker_id WHERE a.appeal_id = $1', [appealId]))[0]!.s).toBe('terminated');
      expect(await both(mobile)).toBe(false);
    });
  });

  // ── Story 13.3e (AC11; I8) — the FIFTH path: the new number given after an appeal allowed on a member's number ──
  describe('new number × signup/create, × registration, × itself', () => {
    /** An ended worker whose appeal was allowed while a member (made through the real signup) held their OLD number: waiting for a new one. */
    async function awaiting(w: World): Promise<{ id: string; v: number; appealId: string }> {
      const oldMobile = randomMobile();
      const ended = await endedWorker(w, oldMobile);
      const joined = await create(oldMobile, await continuation(oldMobile));
      expect(joined.status, joined.body).toBe(200);
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, ended.id, { expected_ending_version: ended.v, received_on: await istDay(), received_via: 'phone' });
      expect(lodged.statusCode, lodged.body).toBe(201);
      const appealId = String(json(lodged)['appeal_id']);
      const allowed = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
      expect(allowed.statusCode, allowed.body).toBe(200);
      expect(json(allowed)['appeal']).toMatchObject({ awaits_new_number: true });
      return { id: ended.id, v: ended.v, appealId };
    }
    const giveNumber = (w: World, a: { id: string; v: number }, mobile: string, key: string = randomUUID()) => () =>
      settle(h.giveNewNumber(w.pa.client, w.p, a.id, { mobile, expected_ending_version: a.v }, key));
    const stateOf = async (id: string) => (await q<{ s: string }>('SELECT current_state AS s FROM field_workers WHERE field_worker_id = $1', [id]))[0]!.s;

    it('new number first ⇒ restored on it (200, active); the signup on that number is refused 403 number_belongs_to_field_worker; never both', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const token = await continuation(mobile);
      const [given, signup] = await race(mobile, giveNumber(w, a, mobile), () => create(mobile, token));
      expect(given.status, given.body).toBe(200);
      expect(JSON.parse(given.body)).toMatchObject({ current_state: 'active' });
      expect([signup.status, signup.code], signup.body).toEqual([403, JOIN_CODE]);
      expect(await both(mobile)).toBe(false);
    });

    it('signup first ⇒ a member (200); the new number is refused 409 number_belongs_to_member; the worker stays terminated and still waits; never both', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const token = await continuation(mobile);
      const [signup, given] = await race(mobile, () => create(mobile, token), giveNumber(w, a, mobile));
      expect(signup.status, signup.body).toBe(200);
      expect([given.status, given.code], given.body).toEqual([409, OFFICER_CODE]);
      expect(await stateOf(a.id)).toBe('terminated');
      expect(await both(mobile)).toBe(false);
    });

    it('new number first × a registration of the SAME number in the SAME Pariwar ⇒ restored (200); the registration 409 mobile_already_registered', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const [given, reg] = await race(mobile, giveNumber(w, a, mobile), register(w, mobile));
      expect(given.status, given.body).toBe(200);
      expect([reg.status, reg.code], reg.body).toEqual([409, 'field_worker.mobile_already_registered']);
    });

    it('a registration first × the new number on the SAME number ⇒ registered (201); the new number 409 mobile_already_registered; still terminated', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const [reg, given] = await race(mobile, register(w, mobile), giveNumber(w, a, mobile));
      expect(reg.status, reg.body).toBe(201);
      expect([given.status, given.code], given.body).toEqual([409, 'field_worker.mobile_already_registered']);
      expect(await stateOf(a.id)).toBe('terminated');
    });

    it('the SAME number given twice (two keys): the loser waits on the number lock, passes the self-excluding live check, then gets 409 illegal_transition under the row lock', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const [first, second] = await race(mobile, giveNumber(w, a, mobile), giveNumber(w, a, mobile));
      expect(first.status, first.body).toBe(200);
      expect([second.status, second.code], second.body).toEqual([409, 'field_worker.illegal_transition']);
      const lines = (await q<{ action: string }>("SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = 'field_worker.give_new_number' ORDER BY seq", [w.p])).map((l) => l.action);
      expect(lines).toEqual(['field_worker.give_new_number', 'field_worker.give_new_number', 'field_worker.give_new_number_rolled_back']);
    });

    it('two DIFFERENT numbers racing past the pre-reads (two keys): the loser waits on the WORKER ROW lock and gets 409 illegal_transition, with the `_rolled_back` twin', async () => {
      const w = await world();
      const a = await awaiting(w);
      const m1 = randomMobile();
      const m2 = randomMobile();
      // The test holds the worker's ROW lock: both requests pass their pre-reads and their own number locks, then queue on the row.
      const c: pg.PoolClient = await h.td.pool.connect();
      await c.query('BEGIN');
      await c.query('SELECT 1 FROM field_workers WHERE field_worker_id = $1 FOR UPDATE', [a.id]);
      const holder = (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      let p1: Promise<Settled> | undefined;
      let p2: Promise<Settled> | undefined;
      try {
        p1 = giveNumber(w, a, m1)();
        p2 = giveNumber(w, a, m2)();
        // Walk the blocking chain from the holder (the second waiter waits on the first — a recursive walk).
        const deadline = Date.now() + 15_000;
        let n = 0;
        while (Date.now() < deadline) {
          n = Number(
            (
              await q<{ n: string }>(
                `WITH RECURSIVE chain(pid) AS (
                   SELECT pid FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))
                   UNION SELECT a.pid FROM pg_stat_activity a JOIN chain ON chain.pid = ANY(pg_blocking_pids(a.pid)))
                 SELECT count(*)::text AS n FROM chain`,
                [holder],
              )
            )[0]!.n,
          );
          if (n >= 2) break;
          await new Promise((r) => setTimeout(r, 25));
        }
        expect(n, 'both saves queued behind the held row lock').toBe(2);
      } finally {
        await c.query('COMMIT');
        c.release();
      }
      const results = [await p1!, await p2!];
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(results.find((r) => r.status === 409)!.code).toBe('field_worker.illegal_transition');
      const lines = (await q<{ action: string }>("SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = 'field_worker.give_new_number' ORDER BY seq", [w.p])).map((l) => l.action);
      expect(lines.filter((l) => l.endsWith('_rolled_back'))).toHaveLength(1);
    });
  });
});
