// Story 13.3e — a Pariwar Admin (or a super admin) brings back a field worker whose appeal was allowed while their number belonged to a member,
// on a NEW number (the Panel's `2026-12-09-571` item 2, widened by `2026-12-09-573` Q3 B; the author's `-572` QE2–QE8). Live DB, own-committing
// (every route commits): fresh Pariwars and random numbers per test, asserted by their own ids. Through the REAL routes: the decide that
// records the appeal as allowed and waiting (AC1), the new-number route (AC4, AC5), the sign-in that follows the number (AC6 — the real verify
// and refresh routes), one appeal per ending (AC8), the holders (AC9), the derived flag on the reads (AC3), idempotency, the KMS budget and
// fail-closed (I11). Every "nothing written" leg has its positive control in the same test (TR11). The races are in `number-role-race.spec.ts`.

import { randomUUID } from 'node:crypto';

import { encryption, fieldWorker } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { deleteAllWorkerRefreshTokens } from '../../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { payloadHash } from '../../../src/modules/field-worker/write-support.js';
import { hasDatabase, makeClient } from '../_setup.js';
import { createHarness, errOf, json, type Client, type Harness, type Json } from './_registration-harness.js';

// The writers a failure is injected into (the 13.3a `login-index-atomicity.spec.ts` shape): each delegates to the REAL one unless a test says
// `mockRejectedValueOnce` — so every other leg of this file runs the real code. FILE-WIDE, which is why the mock sits at the top.
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return { ...actual, fieldWorker: { ...actual.fieldWorker, replaceLoginIndex: vi.fn(actual.fieldWorker.replaceLoginIndex) } };
});
vi.mock('../../../src/modules/auth/field-worker/field-worker-auth.repo.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/auth/field-worker/field-worker-auth.repo.js')>();
  return { ...actual, deleteAllWorkerRefreshTokens: vi.fn(actual.deleteAllWorkerRefreshTokens) };
});

const NAME = 'Newnumber Distinctive-Surname';
const SIGNUP_P = randomUUID();
const OFFICER_CODE = 'field_worker.number_belongs_to_member';
const MEMBER_READ = 'SELECT 1 FROM member_identities WHERE mobile_blind_index';

function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}
const e164 = (m: string) => encryption.normalizeMobile(m) as string;

describe.skipIf(!hasDatabase)('Story 13.3e — a new number after an appeal allowed on a member’s number (live DB)', { timeout: 120_000 }, () => {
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
  const workerRow = (id: string) =>
    q<{ current_state: string; state_reason_code: string | null; state_event_version: string; mobile_ciphertext: string; mobile_blind_index: string; name_ciphertext: string }>(
      'SELECT current_state, state_reason_code, state_event_version, mobile_ciphertext, mobile_blind_index, name_ciphertext FROM field_workers WHERE field_worker_id = $1',
      [id],
    ).then((r) => r[0]!);
  const events = async (id: string) => q<{ event_type: string }>('SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version', [id]).then((r) => r.map((e) => e.event_type));
  const lastPayload = async (id: string) =>
    (await q<{ payload: Record<string, unknown> }>('SELECT payload FROM events_log WHERE stream_id = $1 ORDER BY event_version DESC LIMIT 1', [id]))[0]!.payload;
  const auditLines = (p: string, action: string) =>
    q<{ action: string; resource_locator: string; request_payload_hash: string | null; actor_id: string | null; actor_role: string | null }>(
      "SELECT action, resource_locator, request_payload_hash, actor_id, actor_role FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = $2 ORDER BY seq",
      [p, action],
    );
  const memberHash = async (m: string) => (await encryption.mobileBlindIndex(m, h.deps.encryption)) as string;
  const loginHash = (m: string) => encryption.fieldWorkerLoginIndex(e164(m), h.deps.encryption);
  const indexRows = (id: string) => q<{ blind_index: string }>('SELECT blind_index FROM field_worker_login_index WHERE field_worker_id = $1', [id]).then((r) => r.map((x) => x.blind_index));
  const tokenRows = (id: string) => q<{ id: string }>('SELECT id FROM field_worker_refresh_tokens WHERE field_worker_id = $1', [id]);

  /** As the superuser: a member in Pariwar `p` holding `mobile` (the member hash as signup writes it). */
  async function seedMember(p: string, mobile: string): Promise<void> {
    if (!memberPariwars.includes(p)) memberPariwars.push(p);
    const memberId = randomUUID();
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)', [memberId, p, 'active']);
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
  async function verify(mobile: string, deviceId = 'nn-phone') {
    const r = await call('POST', '/api/v1/member/auth/otp/request', { mobile });
    expect(r.status).toBe(200);
    return call('POST', '/api/v1/member/auth/otp/verify', { mobile, otp: h.td.stepUpDelivery.last!.code, deviceId });
  }

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    pa2: { client: Client; userId: string };
    da: { client: Client; userId: string };
    tp: { client: Client; userId: string };
    sa: { client: Client; userId: string };
    ba: { client: Client; userId: string };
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
      sa: await h.actor(p, 'super_admin', 'global', null, 'Sam Super-Admin'),
      ba: await h.actor(p, 'block_admin', 'block', 'BlockX', 'Bina Block-Admin'),
    };
  }

  type Before = 'pending_kyc' | 'active' | 'suspended';
  /**
   * Through the routes: registered on `oldMobile`, moved to `before`, ended by the District Admin (so a Pariwar Admin hears the appeal), a
   * member joins on the old number, the appeal is lodged and ALLOWED — recorded, waiting for a new number (AC1). `beforeEnd` runs while the
   * worker is still in `before` (the sign-in legs sign the worker in there).
   */
  async function awaiting(
    w: World,
    o: { before?: Before; oldMobile?: string; beforeEnd?: (id: string) => Promise<void> } = {},
  ): Promise<{ id: string; v: number; appealId: string; oldMobile: string }> {
    const oldMobile = o.oldMobile ?? randomMobile();
    const before = o.before ?? 'active';
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: oldMobile, district: 'Patna' });
    if (before !== 'pending_kyc') expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    if (before === 'suspended') expect((await h.suspend(w.pa.client, w.p, id, { reason_code: 'under_review' })).statusCode).toBe(200);
    if (o.beforeEnd) await o.beforeEnd(id);
    const ended = await h.terminate(w.da.client, w.p, id, { reason_code: 'inactive', ended_on: await istDay() });
    expect(ended.statusCode, ended.body).toBe(200);
    const v = Number(json(ended)['state_event_version']);
    await seedMember(w.p, oldMobile);
    const lodged = await h.lodgeAppeal(w.pa.client, w.p, id, { expected_ending_version: v, received_on: await istDay(), received_via: 'phone' });
    expect(lodged.statusCode, lodged.body).toBe(201);
    const appealId = String(json(lodged)['appeal_id']);
    const allowed = await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() });
    expect(allowed.statusCode, allowed.body).toBe(200);
    expect(json(allowed)['appeal']).toMatchObject({ awaits_new_number: true });
    return { id, v, appealId, oldMobile };
  }
  const give = (c: Client, w: World, a: { id: string; v: number }, mobile: string, key?: string) =>
    h.giveNewNumber(c, w.p, a.id, { mobile, expected_ending_version: a.v }, key);

  // ── AC4 / AC5 — the route and the restore ────────────────────────────────────────────────────────────────────────────────────────

  describe('the restore on a new number (AC4, AC5)', () => {
    it('ACTIVE before the ending: 200 FieldWorkerLifecycleResult (no name, number or code); restored on the SAME record; the row’s number decrypts to the new one; the sign-in row holds the new login hash; ONE ending_undone; ONE audit line; the appeal stays allowed and no longer waits', async () => {
      const w = await world();
      const a = await awaiting(w);
      const before = await workerRow(a.id);
      const evBefore = await events(a.id);
      const mobile = randomMobile();
      const r = await give(w.pa.client, w, a, mobile);
      expect(r.statusCode, r.body).toBe(200);
      const body = json(r);
      expect(Object.keys(body).sort()).toEqual(['current_state', 'district', 'ended_on', 'field_worker_id', 'state_event_version', 'state_reason_code']);
      expect(body).toMatchObject({ field_worker_id: a.id, current_state: 'active', ended_on: null, state_reason_code: null, district: 'Patna' });
      expect(r.body).not.toContain(mobile);
      const after = await workerRow(a.id);
      expect(after.current_state).toBe('active');
      expect(after.name_ciphertext).toBe(before.name_ciphertext);
      expect(after.mobile_ciphertext).not.toBe(before.mobile_ciphertext);
      expect(await fieldWorker.decryptFieldWorkerField(after.mobile_ciphertext, w.p, h.deps.encryption)).toBe(e164(mobile));
      expect(await indexRows(a.id)).toEqual([await loginHash(mobile)]);
      expect(await events(a.id)).toEqual([...evBefore, 'field_worker.ending_undone']);
      const payload = await lastPayload(a.id);
      expect(payload).toMatchObject({
        cause: 'appeal_allowed_new_number',
        appeal_id: a.appealId,
        actor: 'operator',
        authorization: { permission_key: 'field_worker.give_new_number' },
      });
      const text = JSON.stringify(payload);
      expect(text).not.toContain(mobile.slice(-8));
      expect(text).not.toContain(after.mobile_blind_index);
      expect(text).not.toContain(await loginHash(mobile));
      const lines = await auditLines(w.p, 'field_worker.give_new_number');
      expect(lines.map((l) => [l.action, l.resource_locator])).toEqual([['field_worker.give_new_number', `field_worker/${a.id}/field_worker_ending_appeal/${a.appealId}`]]);
      const appeal = json(await h.appealsOf(w.pa.client, w.p, a.id));
      expect((appeal['items'] as Json[]).find((i) => i['appeal_id'] === a.appealId)).toMatchObject({ state: 'allowed', awaits_new_number: false });
      expect(h.logs()).not.toContain(mobile);
    });

    it('I9: the audit line names the officer (actor_id, actor_role — a super admin\'s is super_admin) and its payload hash is the hash of the THREE IDS alone: no number, no hash of the number', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      expect((await give(w.pa.client, w, a, mobile)).statusCode).toBe(200);
      const [line] = await auditLines(w.p, 'field_worker.give_new_number');
      expect(line).toMatchObject({ action: 'field_worker.give_new_number', actor_id: w.pa.userId, actor_role: 'pariwar_admin' });
      const ids = { field_worker_id: a.id, appeal_id: a.appealId, expected_ending_version: a.v };
      expect(line!.request_payload_hash).toBe(payloadHash(ids));
      // The equality above is the proof the number is absent; these show the hash MOVES when it is added (so the comparison can fail).
      for (const leak of [e164(mobile), mobile, await memberHash(mobile), await loginHash(mobile), (await workerRow(a.id)).mobile_blind_index]) {
        expect(line!.request_payload_hash, `leak ${leak.slice(0, 6)}…`).not.toBe(payloadHash({ ...ids, mobile: leak }));
      }
      // A super admin's act is attributed to the super admin, not to a Pariwar Admin.
      const b = await awaiting(w);
      expect((await give(w.sa.client, w, b, randomMobile())).statusCode).toBe(200);
      const bLine = (await auditLines(w.p, 'field_worker.give_new_number')).find((l) => l.resource_locator.includes(b.id));
      expect(bLine).toMatchObject({ actor_id: w.sa.userId, actor_role: 'super_admin' });
    });

    it('SUSPENDED before the ending: restored suspended with its reason; PENDING_KYC: restored pending_kyc', async () => {
      const w = await world();
      const s = await awaiting(w, { before: 'suspended' });
      const rs = await give(w.pa.client, w, s, randomMobile());
      expect(rs.statusCode, rs.body).toBe(200);
      expect(json(rs)).toMatchObject({ current_state: 'suspended', state_reason_code: 'under_review' });
      const k = await awaiting(w, { before: 'pending_kyc' });
      const rk = await give(w.pa.client, w, k, randomMobile());
      expect(rk.statusCode, rk.body).toBe(200);
      expect(json(rk)).toMatchObject({ current_state: 'pending_kyc' });
    });

    it('idempotency: the SAME key replays the 200 (nothing written twice); a SECOND save with a new key ⇒ 409 illegal_transition (the pre-read, no audit line)', async () => {
      const w = await world();
      const a = await awaiting(w);
      const mobile = randomMobile();
      const key = randomUUID();
      const first = await give(w.pa.client, w, a, mobile, key);
      expect(first.statusCode, first.body).toBe(200);
      const evAfter = await events(a.id);
      const replay = await give(w.pa.client, w, a, mobile, key);
      expect([replay.statusCode, replay.body]).toEqual([200, first.body]);
      expect(await events(a.id)).toEqual(evAfter);
      const second = await give(w.pa.client, w, a, randomMobile());
      expect([second.statusCode, errOf(second).code]).toEqual([409, 'field_worker.illegal_transition']);
      expect((await auditLines(w.p, 'field_worker.give_new_number')).map((l) => l.action)).toEqual(['field_worker.give_new_number']);
      const noKey = await give(w.pa.client, w, a, randomMobile(), null as unknown as string);
      expect(noKey.statusCode).toBe(400);
    });
  });

  // ── AC4's refusals ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

  describe('the refusals (AC4) — each with its control', () => {
    it('422 mobile_invalid (no KMS call); 409 ending_changed; 409 new_number_not_awaited (a terminated worker whose appeal is OPEN, and one with none) — no audit line, no KMS call; CONTROL: the same worker once allowed ⇒ 200', async () => {
      const w = await world();
      const oldMobile = randomMobile();
      const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: oldMobile, district: 'Patna' });
      expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
      const ended = await h.terminate(w.da.client, w.p, id, { reason_code: 'inactive', ended_on: await istDay() });
      const v = Number(json(ended)['state_event_version']);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      const enc = vi.spyOn(h.deps.encryption.kms, 'encryptDek');
      try {
        const bad = await give(w.pa.client, w, { id, v }, '12345');
        expect([bad.statusCode, errOf(bad).code]).toEqual([422, 'field_worker.mobile_invalid']);
        const none = await give(w.pa.client, w, { id, v }, randomMobile());
        expect([none.statusCode, errOf(none).code]).toEqual([409, 'field_worker.new_number_not_awaited']);
        const stale = await give(w.pa.client, w, { id, v: v + 1 }, randomMobile());
        expect([stale.statusCode, errOf(stale).code]).toEqual([409, 'field_worker.ending_changed']);
        expect(hmac).not.toHaveBeenCalled();
        expect(enc).not.toHaveBeenCalled();
      } finally {
        hmac.mockRestore();
        enc.mockRestore();
      }
      await seedMember(w.p, oldMobile);
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, id, { expected_ending_version: v, received_on: await istDay(), received_via: 'phone' });
      const appealId = String(json(lodged)['appeal_id']);
      const open = await give(w.pa.client, w, { id, v }, randomMobile());
      expect([open.statusCode, errOf(open).code]).toEqual([409, 'field_worker.new_number_not_awaited']);
      expect(await auditLines(w.p, 'field_worker.give_new_number')).toEqual([]);
      expect((await h.decideAppeal(w.pa2.client, w.p, appealId, { outcome: 'allowed', decided_on: await istDay() })).statusCode).toBe(200);
      const ok = await give(w.pa.client, w, { id, v }, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
    });

    it('a LIVE worker ⇒ 409 illegal_transition (the pre-read)', async () => {
      const w = await world();
      const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: randomMobile(), district: 'Patna' });
      const r = await h.giveNewNumber(w.pa.client, w.p, id, { mobile: randomMobile(), expected_ending_version: 1 });
      expect([r.statusCode, errOf(r).code]).toEqual([409, 'field_worker.illegal_transition']);
    });

    it('the NEW number is a member’s ⇒ 409 number_belongs_to_member (the ratified line), ONE `member_number_refused` line (no number, no hash), still terminated, ONE keyed hash only; CONTROL: a free number ⇒ 200', async () => {
      const w = await world();
      const a = await awaiting(w);
      const taken = randomMobile();
      await seedMember(randomUUID(), taken); // another Pariwar's member — any membership (`-571` Q1 A)
      const evBefore = await events(a.id);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      const enc = vi.spyOn(h.deps.encryption.kms, 'encryptDek');
      try {
        const r = await give(w.pa.client, w, a, taken);
        expect([r.statusCode, errOf(r).code]).toEqual([409, OFFICER_CODE]);
        expect(errOf(r).message).toBe('This mobile number belongs to a member. Please register the field worker with a different mobile number.');
        expect(json(r)['error']).not.toHaveProperty('details');
        expect(hmac).toHaveBeenCalledTimes(1);
        expect(enc).not.toHaveBeenCalled();
      } finally {
        hmac.mockRestore();
        enc.mockRestore();
      }
      expect((await workerRow(a.id)).current_state).toBe('terminated');
      expect(await events(a.id)).toEqual(evBefore);
      const refused = await auditLines(w.p, 'field_worker.member_number_refused');
      expect(refused.map((l) => [l.action, l.resource_locator])).toEqual([['field_worker.member_number_refused', `field_worker/${a.id}`]]);
      expect(refused[0]).toMatchObject({ actor_id: w.pa.userId, actor_role: 'pariwar_admin' });
      // The line says THAT a member's number was refused — never WHICH number: the hash is of the three ids and a fixed word.
      expect(refused[0]!.request_payload_hash).toBe(payloadHash({ pariwar_id: w.p, field_worker_id: a.id, refused: 'member_number' }));
      expect(await auditLines(w.p, 'field_worker.give_new_number')).toEqual([]);
      expect(h.logs()).not.toContain(taken);
      const ok = await give(w.pa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
    });

    it('another LIVE worker of this Pariwar holds the new number ⇒ 409 mobile_already_registered, nothing written; CONTROL: an ENDED worker on that number does not block it', async () => {
      const w = await world();
      const a = await awaiting(w);
      const taken = randomMobile();
      const other = await h.registered(w.pa.client, w.p, { name: NAME, mobile: taken, district: 'Patna' });
      const r = await give(w.pa.client, w, a, taken);
      expect([r.statusCode, errOf(r).code]).toEqual([409, 'field_worker.mobile_already_registered']);
      expect((await workerRow(a.id)).current_state).toBe('terminated');
      const endOther = await h.terminate(w.pa.client, w.p, other, { reason_code: 'registered_in_error', ended_on: await istDay() });
      expect(endOther.statusCode, endOther.body).toBe(200);
      const ok = await give(w.pa.client, w, a, taken);
      expect(ok.statusCode, ok.body).toBe(200);
    });

    it('I11 fail closed: the membership read down ⇒ 500, nothing written, the appeal still waits; a KMS failure on the member hash ⇒ 500; CONTROL: restored ⇒ 200', async () => {
      const w = await world();
      const a = await awaiting(w);
      const evBefore = await events(a.id);
      const pool = h.deps.servicePool;
      const real = pool.query.bind(pool) as (...x: unknown[]) => unknown;
      const spy = vi.spyOn(pool, 'query').mockImplementation(((...x: unknown[]) =>
        typeof x[0] === 'string' && x[0].trimStart().startsWith(MEMBER_READ) ? Promise.reject(new Error('service pool down')) : real(...x)) as never);
      try {
        const r = await give(w.pa.client, w, a, randomMobile());
        expect(r.statusCode, r.body).toBe(500);
        // The 500 is THE injected failure: the membership read was attempted (and rejected) — not some other crash that also answers 500.
        expect(spy.mock.calls.some((x) => typeof x[0] === 'string' && x[0].trimStart().startsWith(MEMBER_READ))).toBe(true);
      } finally {
        spy.mockRestore();
      }
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac').mockRejectedValueOnce(new Error('kms unavailable'));
      try {
        const r = await give(w.pa.client, w, a, randomMobile());
        expect(r.statusCode, r.body).toBe(500);
        expect(hmac).toHaveBeenCalledTimes(1); // the member-hash call was the one that failed: nothing after it ran
      } finally {
        hmac.mockRestore();
      }
      expect((await workerRow(a.id)).current_state).toBe('terminated');
      expect(await events(a.id)).toEqual(evBefore);
      expect((json(await h.appealsOf(w.pa.client, w.p, a.id))['items'] as Json[])[0]).toMatchObject({ awaits_new_number: true });
      const ok = await give(w.pa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
    });

    it('KMS per success: 3 keyed hashes (member, per-Pariwar, login), 1 encrypt, 0 decrypts', async () => {
      const w = await world();
      const a = await awaiting(w);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      const enc = vi.spyOn(h.deps.encryption.kms, 'encryptDek');
      const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        const ok = await give(w.pa.client, w, a, randomMobile());
        expect(ok.statusCode, ok.body).toBe(200);
        expect(hmac).toHaveBeenCalledTimes(3);
        expect(enc).toHaveBeenCalledTimes(1);
        expect(dek).not.toHaveBeenCalled();
      } finally {
        hmac.mockRestore();
        enc.mockRestore();
        dek.mockRestore();
      }
    });
  });

  // ── AC9 — who may ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

  describe('the holders (AC9; `-573` Q3 B)', () => {
    it('a super admin (a GLOBAL grant) succeeds; a District Admin, the Trustee Panel and a Block Admin ⇒ 403, nothing written, no KMS call', async () => {
      const w = await world();
      const a = await awaiting(w);
      const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
      try {
        for (const [who, c] of [
          ['district_admin', w.da.client],
          ['trustee_panel', w.tp.client],
          ['block_admin', w.ba.client],
        ] as const) {
          const r = await give(c, w, a, randomMobile());
          expect(r.statusCode, `${who}: ${r.body}`).toBe(403);
        }
        expect(hmac).not.toHaveBeenCalled();
      } finally {
        hmac.mockRestore();
      }
      expect((await workerRow(a.id)).current_state).toBe('terminated');
      const ok = await give(w.sa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
      expect((await lastPayload(a.id))['authorization']).toMatchObject({ permission_key: 'field_worker.give_new_number', role: 'super_admin' });
    });
  });

  // ── AC9 — the per-route denial set (checklist family 3; the 13.1f "R3-19 denial" shape) ─────────────────────────────────────────────

  describe('the denial set, over HTTP (AC9)', () => {
    it('R3-19 denial: no session ⇒ 401; another Pariwar’s admin ⇒ 404; a role without the key ⇒ 403; a District Admin of another district ⇒ 403; a worker-app token ⇒ 401; another Pariwar’s REAL worker id ⇒ the unknown-worker 403 — each with NO event, NO audit line, NO KMS call; CONTROL: the right officer ⇒ 200', async () => {
      const w = await world();
      const a = await awaiting(w);
      const countEvents = async () => Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM events_log WHERE stream_id = $1', [a.id]))[0]!.n);
      const countLines = async (p: string) =>
        Number(
          (await q<{ n: string }>("SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND (action LIKE 'field_worker.give_new_number%' OR action LIKE 'field_worker.member_number_refused%')", [p]))[0]!.n,
        );
      // The spies are installed around EACH denied request only — the setup between them (sign-ins, other worlds) makes keyed hashes of its own.
      const quiet = async <T,>(label: string, send: () => Promise<T>): Promise<T> => {
        const hmac = vi.spyOn(h.deps.encryption.kms, 'computeHmac');
        const enc = vi.spyOn(h.deps.encryption.kms, 'encryptDek');
        try {
          const out = await send();
          expect(hmac, `${label}: no keyed hash`).not.toHaveBeenCalled();
          expect(enc, `${label}: no seal`).not.toHaveBeenCalled();
          return out;
        } finally {
          hmac.mockRestore();
          enc.mockRestore();
        }
      };
      {
        const denied = async (send: () => Promise<{ statusCode: number; body: string }>, status: number, label: string): Promise<{ statusCode: number; body: string }> => {
          const before = { events: await countEvents(), lines: await countLines(w.p) };
          const r = await quiet(label, send);
          expect(r.statusCode, `${label}: ${r.body}`).toBe(status);
          expect(await countEvents(), label).toBe(before.events);
          expect(await countLines(w.p), label).toBe(before.lines);
          return r;
        };
        const mine = (c: Client) => () => give(c, w, a, randomMobile());
        await denied(mine(makeClient(h.app)), 401, 'no session');
        await denied(mine((await h.actor(h.freshPariwar(), 'pariwar_admin', 'pariwar', randomUUID())).client), 404, 'another Pariwar’s admin');
        await denied(mine((await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client), 403, 'a role without the key');
        await denied(mine((await h.actor(w.p, 'district_admin', 'district', 'Gaya')).client), 403, 'a District Admin of another district');
        // A worker-app token on an admin route: a Bearer token is not an admin session.
        const appToken = await (async () => {
          const m = randomMobile();
          const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: m, district: 'Patna' });
          expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
          const v = await verify(m, 'denial-phone');
          expect(v.body['sessionType']).toBe('field_worker_session');
          return String(v.body['accessToken']);
        })();
        await denied(
          () => h.app.inject({ method: 'POST', url: `/api/v1/p/${w.p}/field-workers/${a.id}/new-number`, payload: { mobile: randomMobile(), expected_ending_version: a.v }, headers: { origin: 'http://localhost:3001', 'idempotency-key': randomUUID(), authorization: `Bearer ${appToken}` } }),
          401,
          'a worker-app token',
        );
        // Another Pariwar's REAL worker id under THIS Pariwar's path: the same 403 as an id nobody holds, and that worker untouched.
        const other = await world();
        const foreign = await awaiting(other);
        const foreignEvents = (await events(foreign.id)).length;
        const viaForeign = await quiet('another Pariwar’s worker id', () => h.giveNewNumber(w.pa.client, w.p, foreign.id, { mobile: randomMobile(), expected_ending_version: foreign.v }));
        const viaUnknown = await quiet('an unknown worker id', () => h.giveNewNumber(w.pa.client, w.p, randomUUID(), { mobile: randomMobile(), expected_ending_version: a.v }));
        expect(viaForeign.statusCode, viaForeign.body).toBe(403);
        expect(viaUnknown.statusCode, viaUnknown.body).toBe(403);
        expect(errOf(viaForeign).code).toBe(errOf(viaUnknown).code);
        expect((await workerRow(foreign.id)).current_state).toBe('terminated');
        expect((await events(foreign.id)).length).toBe(foreignEvents);
        expect(await countLines(other.p)).toBe(0);
      }
      // CONTROL — the right officer, on the same worker and the same path, is not refused for being in the wrong place.
      const ok = await give(w.pa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
    });
  });

  // ── I2 — both or neither; the keyed writes touch THIS worker only ────────────────────────────────────────────────────────────────

  describe('atomicity and scoping (I2; family 12(b))', () => {
    /** A worker restored on a new number leaves nothing of a failed attempt behind, and the intent has its `_rolled_back` twin. */
    async function expectUntouched(w: World, a: { id: string; oldMobile: string; appealId: string }, evBefore: string[], tokensBefore: number): Promise<void> {
      const row = await workerRow(a.id);
      expect(row.current_state).toBe('terminated');
      expect(await events(a.id)).toEqual(evBefore);
      expect(await indexRows(a.id)).toEqual([await loginHash(a.oldMobile)]); // the OLD sign-in row, not the new
      expect(await fieldWorker.decryptFieldWorkerField(row.mobile_ciphertext, w.p, h.deps.encryption)).toBe(e164(a.oldMobile)); // the OLD number on the row
      expect((await tokenRows(a.id)).length).toBe(tokensBefore); // the saved sign-ins are still there
      expect((json(await h.appealsOf(w.pa.client, w.p, a.id))['items'] as Json[])[0]).toMatchObject({ awaits_new_number: true });
      expect((await auditLines(w.p, 'field_worker.give_new_number')).map((l) => l.action)).toEqual(['field_worker.give_new_number', 'field_worker.give_new_number_rolled_back']);
    }

    it('the sign-in index write FAILS after the restore ⇒ 500 and NOTHING survives (the worker, its event, its number, its sign-in row, its saved sign-ins); the intent has its `_rolled_back` twin; CONTROL: the next attempt lands', async () => {
      const w = await world();
      const oldMobile = randomMobile();
      const a = await awaiting(w, {
        oldMobile,
        beforeEnd: async () => {
          expect((await verify(oldMobile, 'atomic-phone')).status).toBe(200); // a saved sign-in to lose
        },
      });
      const evBefore = await events(a.id);
      const tokensBefore = (await tokenRows(a.id)).length;
      expect(tokensBefore).toBeGreaterThan(0);
      vi.mocked(fieldWorker.replaceLoginIndex).mockRejectedValueOnce(new Error('forced sign-in index failure'));
      const r = await give(w.pa.client, w, a, randomMobile());
      expect(r.statusCode, r.body).toBe(500);
      expect(vi.mocked(fieldWorker.replaceLoginIndex)).toHaveBeenCalled(); // the injected failure is the one that fired
      await expectUntouched(w, a, evBefore, tokensBefore);
      const ok = await give(w.pa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
      expect(await tokenRows(a.id)).toEqual([]);
    });

    it('the saved-sign-in DELETE fails after the restore AND the index replace ⇒ 500 and NOTHING survives — the restore and the index replace roll back with it; CONTROL: the next attempt lands', async () => {
      const w = await world();
      const oldMobile = randomMobile();
      const a = await awaiting(w, {
        oldMobile,
        beforeEnd: async () => {
          expect((await verify(oldMobile, 'atomic-phone-2')).status).toBe(200);
        },
      });
      const evBefore = await events(a.id);
      const tokensBefore = (await tokenRows(a.id)).length;
      vi.mocked(deleteAllWorkerRefreshTokens).mockRejectedValueOnce(new Error('forced token delete failure'));
      const r = await give(w.pa.client, w, a, randomMobile());
      expect(r.statusCode, r.body).toBe(500);
      await expectUntouched(w, a, evBefore, tokensBefore);
      const ok = await give(w.pa.client, w, a, randomMobile());
      expect(ok.statusCode, ok.body).toBe(200);
    });

    it('the saved-sign-in DELETE is scoped to THIS worker: another worker of the same Pariwar, and a worker of another Pariwar, keep their sessions', async () => {
      const w = await world();
      const oldMobile = randomMobile();
      const a = await awaiting(w, {
        oldMobile,
        beforeEnd: async () => {
          expect((await verify(oldMobile, 'scope-phone')).status).toBe(200);
        },
      });
      const signedInWorker = async (world_: World): Promise<string> => {
        const m = randomMobile();
        const id = await h.registered(world_.pa.client, world_.p, { name: NAME, mobile: m, district: 'Patna' });
        expect((await h.approve(world_.pa.client, world_.p, id)).statusCode).toBe(200);
        const v = await verify(m, `scope-${id.slice(0, 6)}`);
        expect(v.body['sessionType']).toBe('field_worker_session');
        return id;
      };
      const sibling = await signedInWorker(w);
      const stranger = await signedInWorker(await world());
      const before = { a: (await tokenRows(a.id)).length, sibling: (await tokenRows(sibling)).length, stranger: (await tokenRows(stranger)).length };
      expect(before.a).toBeGreaterThan(0);
      expect(before.sibling).toBeGreaterThan(0);
      expect(before.stranger).toBeGreaterThan(0);
      expect((await give(w.pa.client, w, a, randomMobile())).statusCode).toBe(200);
      expect(await tokenRows(a.id)).toEqual([]);
      expect((await tokenRows(sibling)).length).toBe(before.sibling);
      expect((await tokenRows(stranger)).length).toBe(before.stranger);
    });
  });

  // ── AC6 — the sign-in follows the number ────────────────────────────────────────────────────────────────────────────────────────

  describe('sign-in follows the number (AC6; QE3, QE4)', () => {
    it('ACTIVE, never signed in: zero saved sign-ins before and after (no error); the NEW number signs in as the worker', async () => {
      const w = await world();
      const a = await awaiting(w);
      expect(await tokenRows(a.id)).toEqual([]);
      const mobile = randomMobile();
      const r = await give(w.pa.client, w, a, mobile);
      expect(r.statusCode, r.body).toBe(200);
      expect(await tokenRows(a.id)).toEqual([]);
      const v = await verify(mobile);
      expect(v.status, JSON.stringify(v.body)).toBe(200);
      expect(v.body).toMatchObject({ sessionType: 'field_worker_session', fieldWorkerId: a.id, pariwarId: w.p });
      // The OLD number no longer opens the worker app (T1): its sign-in row is gone, and the number belongs to the member who now holds it.
      expect(await indexRows(a.id)).not.toContain(await loginHash(a.oldMobile));
      const old = await verify(a.oldMobile, 'old-number-phone');
      expect(old.body).not.toMatchObject({ sessionType: 'field_worker_session' });
      expect(JSON.stringify(old.body)).not.toContain(a.id);
    });

    it('a session minted BEFORE the save is dead after it: refresh ⇒ 401 auth.invalid_refresh, `refresh.failure` (reason unknown), ⛔ `reuse_revoked`; CONTROL: the same token refreshed before the save worked', async () => {
      const w = await world();
      const oldMobile = randomMobile();
      let session: Json = {};
      const a = await awaiting(w, {
        oldMobile,
        beforeEnd: async () => {
          const v = await verify(oldMobile, 'old-phone');
          expect(v.status, JSON.stringify(v.body)).toBe(200);
          expect(v.body['sessionType']).toBe('field_worker_session');
          // CONTROL — the chain works: one rotation before anything happens.
          const r1 = await call('POST', '/api/v1/field-worker/auth/token/refresh', { refreshToken: v.body['refreshToken'] });
          expect(r1.status, JSON.stringify(r1.body)).toBe(200);
          session = r1.body;
        },
      });
      expect((await tokenRows(a.id)).length).toBeGreaterThan(0);
      const r = await give(w.pa.client, w, a, randomMobile());
      expect(r.statusCode, r.body).toBe(200);
      expect(await tokenRows(a.id)).toEqual([]);
      h.td.auditSink.events.length = 0;
      const dead = await call('POST', '/api/v1/field-worker/auth/token/refresh', { refreshToken: session['refreshToken'] });
      expect([dead.status, errCode(dead)]).toEqual([401, 'auth.invalid_refresh']);
      expect(h.td.auditSink.ofType('field_worker_session.reuse_revoked')).toHaveLength(0);
      expect(h.td.auditSink.ofType('field_worker_session.refresh.failure').map((e) => e.context)).toEqual([expect.objectContaining({ reason: 'unknown' })]);
    });

    it('restored SUSPENDED / PENDING_KYC: the new number at verify ⇒ 403 auth.number_belongs_to_field_worker (13.3d) — the sign-in row follows the number', async () => {
      const w = await world();
      for (const before of ['suspended', 'pending_kyc'] as const) {
        const a = await awaiting(w, { before });
        const mobile = randomMobile();
        expect((await give(w.pa.client, w, a, mobile)).statusCode).toBe(200);
        expect(await indexRows(a.id)).toEqual([await loginHash(mobile)]);
        const v = await verify(mobile);
        expect([v.status, errCode(v)], before).toEqual([403, 'auth.number_belongs_to_field_worker']);
      }
    });
  });

  // ── AC8 / AC3 — one appeal per ending; the flag on the reads ────────────────────────────────────────────────────────────────────

  describe('one appeal per ending counts allowed (AC8); the flag on every read (AC3)', () => {
    it('after an awaiting allowed: lodge again ⇒ 409 appeal_already_decided (no "refused" in its line); absent from the eligible list; the list and appealsOf carry awaits_new_number; after the save it is false', async () => {
      const w = await world();
      const a = await awaiting(w);
      // CONTROL for the eligible list — a worker ended the same way, with NO appeal, IS listed for this reader; the awaiting one is not.
      const bare = await h.registered(w.pa.client, w.p, { name: NAME, mobile: randomMobile(), district: 'Patna' });
      expect((await h.approve(w.pa.client, w.p, bare)).statusCode).toBe(200);
      expect((await h.terminate(w.da.client, w.p, bare, { reason_code: 'inactive', ended_on: await istDay() })).statusCode).toBe(200);
      const lodgeLines = async () => (await auditLines(w.p, 'field_worker_ending_appeal.lodged')).length;
      const lodgeBefore = await lodgeLines();
      const again = await h.lodgeAppeal(w.pa.client, w.p, a.id, { expected_ending_version: a.v, received_on: await istDay(), received_via: 'phone' });
      expect([again.statusCode, errOf(again).code]).toEqual([409, 'field_worker.appeal_already_decided']);
      expect(errOf(again).message).not.toMatch(/refused/);
      // The HANDLER's pre-check refuses (its `allowed` arm): no audit intent and no `_rolled_back` twin. The domain's own count would answer
      // the same 409 but only AFTER the audit wrapper wrote both lines.
      expect(await lodgeLines()).toBe(lodgeBefore);
      const eligible = json(await h.listEligible(w.pa.client, w.p));
      expect((eligible['items'] as Json[]).map((i) => i['field_worker_id'])).toContain(bare);
      expect((eligible['items'] as Json[]).map((i) => i['field_worker_id'])).not.toContain(a.id);
      const list = json(await h.listAppeals(w.pa.client, w.p));
      expect((list['items'] as Json[]).find((i) => i['appeal_id'] === a.appealId)).toMatchObject({ awaits_new_number: true });
      expect((json(await h.appealsOf(w.pa.client, w.p, a.id))['items'] as Json[])[0]).toMatchObject({ awaits_new_number: true });
      expect((await give(w.pa.client, w, a, randomMobile())).statusCode).toBe(200);
      const after = json(await h.listAppeals(w.pa.client, w.p));
      expect((after['items'] as Json[]).find((i) => i['appeal_id'] === a.appealId)).toMatchObject({ awaits_new_number: false });
      // POSITIVE CONTROL — ended AGAIN, the worker may appeal the NEW ending.
      const ended = await h.terminate(w.da.client, w.p, a.id, { reason_code: 'inactive', ended_on: await istDay() });
      expect(ended.statusCode, ended.body).toBe(200);
      const lodged = await h.lodgeAppeal(w.pa.client, w.p, a.id, { expected_ending_version: Number(json(ended)['state_event_version']), received_on: await istDay(), received_via: 'phone' });
      expect(lodged.statusCode, lodged.body).toBe(201);
    });
  });

});
