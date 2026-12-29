// Story 13.6a (Tasks 3.3, 6, 7.1, 7.1b; AC6–AC8, AC11; I1, I5; `2026-12-29-722` Q1 B, Q2 A) — the officers' list, count, answer and number through HTTP. Live
// DB, own-committing; a fresh Pariwar per test; workers through the real routes, people and asks SEEDED as the owner (the worker's own path is
// `field-worker-people.spec.ts`). Every refusal asserts the status AND the code, and that nothing was written.

import { randomUUID } from 'node:crypto';

import { claim, encryption, ids } from '@twt/domain';
import type { PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { encryptMobile, normalizeMobile } from '../../../src/modules/auth/shared/mobile-index.js';
import { fileClaim } from '../_death-report-fixture.js';
import { moveTestFieldWorker } from '../_field-worker-fixture.js';
import { hasDatabase, makeClient } from '../_setup.js';
import { createHarness, errOf, json, releaseHolder, waitForBlockedBy, type Client, type Harness, type Json } from './_registration-harness.js';

const hooks = vi.hoisted(() => ({ auditDown: false, whileRecording: null as null | (() => Promise<void>) }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  type Run = typeof actual.audit.withCompensatingAudit;
  return {
    ...actual,
    audit: {
      ...actual.audit,
      // The REAL wrapper, on a pool that cannot connect (code-read.spec.ts, CR24): what the leg proves is its own order — the line first, the number never.
      withCompensatingAudit: ((pool: Parameters<Run>[0], args: Parameters<Run>[1]) =>
        actual.audit.withCompensatingAudit(hooks.auditDown ? ({ connect: async () => Promise.reject(new Error('forced: the audit pool is down')) } as unknown as typeof pool) : pool, {
          ...args,
          // After the line is written, before the answer is given.
          mutate: async (a) => {
            await hooks.whileRecording?.();
            return args.mutate(a);
          },
        })) as Run,
    },
  };
});

const WORKER = 'Ramesh Worker-Surname';
const PERSON = 'Sita Person-Surname';
const digits = () => String(10000 + Math.floor(Math.random() * 89999));

describe.skipIf(!hasDatabase)('Story 13.6a — the people a worker cannot reach (HTTP)', { timeout: 120_000 }, () => {
  let h: Harness;
  const pariwars: string[] = [];
  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(async () => {
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      // F12 — the checks before `member_attribution` (cascades do not fire in replica mode).
      for (const table of ['field_worker_reach_checks', 'claims', 'member_postings', 'member_kyc_profiles', 'member_identities', 'member_attribution', 'events_log', 'members']) {
        await c.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1)`, [pariwars]);
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      console.error('[reach-checks.spec] cleanup:', (e as Error).message);
    } finally {
      c.release();
    }
    await h.cleanup();
  });

  const q = <T>(sql: string, params: unknown[]) => h.td.pool.query(sql, params).then((r) => r.rows as T[]);
  /** Every line of this story in the Pariwar, `_rolled_back` twins included. */
  const lines = (p: string) =>
    q<{ action: string; actor_id: string; actor_role: string; resource_locator: string }>(
      "SELECT action, actor_id, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'field_worker.reach_check%' ORDER BY seq",
      [p],
    );
  const base = (p: string) => `/api/v1/p/${p}/field-workers`;
  const get = (c: Client, url: string, query: Record<string, string> = {}) => c.inject({ method: 'GET', url: `${url}${Object.keys(query).length === 0 ? '' : `?${new URLSearchParams(query).toString()}`}` });
  const list = (c: Client, p: string, query: Record<string, string> = {}) => get(c, `${base(p)}/reach-checks`, query);
  const count = (c: Client, p: string, query: Record<string, string> = {}) => get(c, `${base(p)}/reach-checks/count`, query);
  const close = (c: Client, p: string, w: string, check: string, outcome = 'reached', key: string | null = randomUUID()) =>
    c.inject({
      method: 'POST',
      url: `${base(p)}/${w}/reach-checks/${check}/close`,
      payload: JSON.stringify({ outcome }),
      headers: { 'content-type': 'application/json', ...(key === null ? {} : { 'idempotency-key': key }) },
    });
  const number = (c: Client, p: string, w: string, check: string) => c.inject({ method: 'POST', url: `${base(p)}/${w}/reach-checks/${check}/mobile` });
  const idsOf = (r: { body: string }) => (json(r)['items'] as Json[]).map((x) => x['check_id']);
  const statusOf = async (check: string) => (await q<{ status: string }>('SELECT status FROM field_worker_reach_checks WHERE check_id = $1', [check]))[0]!.status;

  async function world() {
    const p = h.freshPariwar();
    pariwars.push(p);
    await h.listDistrict(p, 'Patna', 'Gaya');
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
      daGaya: await h.actor(p, 'district_admin', 'district', 'Gaya', 'Gita District-Admin'),
    };
  }
  type World = Awaited<ReturnType<typeof world>>;
  async function worker(w: World, district = 'Patna'): Promise<string> {
    const id = await h.registered(w.pa.client, w.p, { name: WORKER, mobile: `+9198768${digits()}`, district });
    expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    return id;
  }
  /** A joined person of `workerId`'s, with a real name and number, and an OPEN ask about them. */
  async function asked(w: World, workerId: string, o: { minutesAgo?: number } = {}) {
    const [memberId, attributionId, checkId] = [randomUUID(), randomUUID(), randomUUID()];
    const mobile = normalizeMobile(`98765${digits()}`) as string;
    const held = (await q<{ code: string }>('SELECT code FROM field_worker_attribution_codes WHERE field_worker_id = $1', [workerId]))[0]!.code;
    const run = (sql: string, params: unknown[]) => h.td.pool.query(sql, params);
    await run(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'lock-in', 1)`, [memberId, w.p]);
    await run(`INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source) VALUES ($1, $2, $3, $4)`, [attributionId, memberId, w.p, held]);
    await run(`INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified) VALUES ($1, $2, $3, 'enc:v1:dob', 'self_declared', 'manual', false)`, [
      memberId, w.p, await encryption.encryptKycField(PERSON, w.p, h.deps.encryption),
    ]);
    await run(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`, [memberId, w.p, await encryptMobile(mobile, h.deps.encryption), `seed-${memberId}`]);
    await run(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, 'Nalanda')`, [memberId, w.p]);
    await run(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.joining_submitted', '{"from_state":"pending-fee","to_state":"lock-in"}', 1, $2)`, [memberId, w.p]);
    await run(`INSERT INTO field_worker_reach_checks (check_id, pariwar_id, field_worker_id, attribution_id, asked_at) VALUES ($1, $2, $3, $4, clock_timestamp() - make_interval(mins => $5))`, [
      checkId, w.p, workerId, attributionId, o.minutesAgo ?? 1,
    ]);
    return { memberId, attributionId, checkId, mobile };
  }

  it('AC6, `-722` Q1 B — a Pariwar Admin reads the whole Pariwar; a District Admin their OWN named district only; none named, or another’s ⇒ 403; other roles ⇒ 403; another Pariwar’s admin ⇒ 404; no session ⇒ 401. The count goes through the same gate and is ⛔ audited', async () => {
    const w = await world();
    const elsewhere = await world();
    const patna = await asked(w, await worker(w, 'Patna'), { minutesAgo: 5 });
    const gaya = await asked(w, await worker(w, 'Gaya'));
    expect(idsOf(await list(w.pa.client, w.p))).toEqual([gaya.checkId, patna.checkId]); // newest first
    expect(idsOf(await list(w.da.client, w.p, { district: 'Patna' }))).toEqual([patna.checkId]);
    expect(idsOf(await list(w.daGaya.client, w.p, { district: 'Gaya' }))).toEqual([gaya.checkId]);
    const read = (await lines(w.p)).length;
    expect(read).toBe(3);
    const helpline = (await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client;
    const panel = (await h.actor(w.p, 'trustee_panel', 'pariwar', w.p)).client;
    for (const [name, c, query, status] of [
      ['a District Admin naming none', w.da.client, {}, 403],
      ['a District Admin naming another', w.da.client, { district: 'Gaya' }, 403],
      ['the helpline', helpline, {}, 403],
      ['a trustee', panel, {}, 403],
      ['another Pariwar’s admin', elsewhere.pa.client, {}, 404],
      ['nobody', makeClient(h.app), {}, 401],
    ] as const) {
      expect((await list(c, w.p, query as Record<string, string>)).statusCode, name).toBe(status);
      expect((await count(c, w.p, query as Record<string, string>)).statusCode, `${name}: count`).toBe(status);
    }
    expect(json(await count(w.pa.client, w.p))).toEqual({ open_count: 2 });
    expect(json(await count(w.da.client, w.p, { district: 'Patna' }))).toEqual({ open_count: 1 });
    expect((await lines(w.p)).length).toBe(read); // ⛔ a line for a refusal or a count
  });

  it('AC6 — the line: exactly its keys, the two names decrypted; ONE audit line naming the page’s checks; ⛔ the number, the member id, the line id or the code anywhere in the body; a bad cursor ⇒ 400, ⛔ line', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const r = await list(w.pa.client, w.p);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    const today = (await q<{ d: string }>(`SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date::text AS d`, []))[0]!.d;
    expect(json(r)).toEqual({
      items: [
        {
          check_id: a.checkId, person_name: PERSON, person_district: 'Nalanda', joined_on: today, field_worker_id: id, field_worker_name: WORKER, field_worker_state: 'active',
          asked_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), status: 'open', answer: null,
        },
      ],
      next_cursor: null,
    });
    const code = (await q<{ code: string }>('SELECT code FROM field_worker_attribution_codes WHERE field_worker_id = $1', [id]))[0]!.code;
    for (const banned of [a.memberId, a.attributionId, a.mobile.slice(-10), `"${code}"`]) expect(r.body, banned).not.toContain(banned);
    expect(await lines(w.p)).toEqual([{ action: 'field_worker.reach_checks_read', actor_id: w.pa.userId, actor_role: 'pariwar_admin', resource_locator: `field_worker_reach_checks/${a.checkId}` }]);
    const bad = await list(w.pa.client, w.p, { cursor: 'AAAA' });
    expect([bad.statusCode, errOf(bad).code]).toEqual([400, 'field_worker.cursor_invalid']);
    expect((await list(w.pa.client, w.p, { status: 'withdrawn' })).statusCode).toBe(400);
    expect(await lines(w.p)).toHaveLength(1);
  });

  it('AC6 — the key service down ⇒ 503 for the WHOLE page; a stored name that cannot be read ⇒ 500; each leaves the read’s `_rolled_back` line', async () => {
    const w = await world();
    const a = await asked(w, await worker(w));
    const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek').mockRejectedValue(new Error('kms down (test)'));
    try {
      const down = await list(w.pa.client, w.p);
      expect([down.statusCode, errOf(down).code]).toEqual([503, 'field_worker.decrypt_unavailable']);
    } finally {
      dek.mockRestore();
    }
    await q(`UPDATE member_kyc_profiles SET name_ciphertext = 'enc:v1:not-an-envelope' WHERE member_id = $1`, [a.memberId]);
    const broken = await list(w.pa.client, w.p);
    expect([broken.statusCode, errOf(broken).code]).toEqual([500, 'field_worker.identity_unreadable']);
    expect((await lines(w.p)).map((l) => l.action)).toEqual(['read', 'read_rolled_back', 'read', 'read_rolled_back'].map((x) => `field_worker.reach_checks_${x}`));
  });

  it('AC8, I1 — a District Admin answers in their own district: 200, the row carries their name, ONE line; nothing else in the Pariwar moves; the answered line reads back; a second answer ⇒ 409, the same key replays', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const snapshot = async () =>
      q(
        `SELECT (SELECT md5(string_agg(m::text, '|' ORDER BY m::text)) FROM members m WHERE pariwar_id = $1) AS members, (SELECT md5(string_agg(a::text, '|' ORDER BY a::text)) FROM member_attribution a WHERE pariwar_id = $1) AS lines,
                (SELECT md5(string_agg(f::text, '|' ORDER BY f::text)) FROM field_workers f WHERE pariwar_id = $1) AS workers, (SELECT count(*)::int || md5(string_agg(e::text, '|' ORDER BY e::text)) FROM events_log e WHERE pariwar_id = $1) AS events`,
        [w.p],
      );
    const before = await snapshot();
    const key = randomUUID();
    const r = await close(w.da.client, w.p, id, a.checkId, 'not_reached', key);
    expect(r.statusCode, r.body).toBe(200);
    expect(json(r)).toEqual({ check_id: a.checkId, status: 'checked', outcome: 'not_reached', checked_at: expect.any(String) });
    expect((await close(w.da.client, w.p, id, a.checkId, 'not_reached', key)).body).toBe(r.body);
    expect(await snapshot()).toEqual(before);
    expect(await lines(w.p)).toEqual([{ action: 'field_worker.reach_check_closed', actor_id: w.da.userId, actor_role: 'district_admin', resource_locator: `field_worker/${id}/reach_check/${a.checkId}` }]);
    const again = await close(w.pa.client, w.p, id, a.checkId);
    expect([again.statusCode, errOf(again).code]).toEqual([409, 'field_worker.reach_check_already_closed']);
    expect(idsOf(await list(w.da.client, w.p, { district: 'Patna' }))).toEqual([]);
    const answered = json(await list(w.da.client, w.p, { district: 'Patna', status: 'checked' }))['items'] as Json[];
    expect(answered[0]!['answer']).toEqual({ outcome: 'not_reached', checked_at: json(r)['checked_at'], checked_by_display: 'Asha District-Admin' });
  });

  it('AC8 — refusals write ⛔ line and leave it open: another district’s admin ⇒ 403; the helpline ⇒ 403; free text ⇒ 400; no key ⇒ 400; no display name ⇒ 409; unknown, another worker’s ⇒ 404; taken back ⇒ 409', async () => {
    const w = await world();
    const id = await worker(w);
    const other = await worker(w);
    const a = await asked(w, id);
    const helpline = (await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client;
    const nameless = (await h.actor(w.p, 'pariwar_admin', 'pariwar', w.p, null)).client;
    expect((await close(w.daGaya.client, w.p, id, a.checkId)).statusCode).toBe(403);
    expect((await close(helpline, w.p, id, a.checkId)).statusCode).toBe(403);
    const typed = await w.pa.client.inject({ method: 'POST', url: `${base(w.p)}/${id}/reach-checks/${a.checkId}/close`, payload: { outcome: 'reached', note: 'spoke to the family' }, headers: { 'idempotency-key': randomUUID() } });
    expect(typed.statusCode).toBe(400);
    for (const [r, status, code] of [
      [await close(w.pa.client, w.p, id, a.checkId, 'reached', null), 400, 'field_worker.idempotency_key_required'],
      [await close(nameless, w.p, id, a.checkId), 409, 'admin.display_name_missing'],
      [await close(w.pa.client, w.p, id, randomUUID()), 404, 'field_worker.reach_check_not_found'],
      [await close(w.pa.client, w.p, other, a.checkId), 404, 'field_worker.reach_check_not_found'],
    ] as const) {
      expect([r.statusCode, errOf(r).code]).toEqual([status, code]);
    }
    expect(await statusOf(a.checkId)).toBe('open');
    await q("UPDATE field_worker_reach_checks SET status = 'withdrawn', withdrawn_at = clock_timestamp() WHERE check_id = $1", [a.checkId]);
    const late = await close(w.pa.client, w.p, id, a.checkId);
    expect([late.statusCode, errOf(late).code]).toEqual([409, 'field_worker.reach_check_already_closed']);
    expect(await lines(w.p)).toEqual([]);
  });

  it('AC11, `-722` Q2 A — a District Admin sees the full number in their own district; EVERY press its own line — officer and member, ⛔ the number; another district ⇒ 403; closed ⇒ 409', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const r = await number(w.da.client, w.p, id, a.checkId);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    expect(json(r)).toEqual({ mobile: a.mobile });
    expect((await number(w.pa.client, w.p, id, a.checkId)).statusCode).toBe(200);
    const shown = (role: string, actor: string) => ({ action: 'field_worker.reach_check_number_shown', actor_id: actor, actor_role: role, resource_locator: `member/${a.memberId}/reach_check/${a.checkId}` });
    expect(await lines(w.p)).toEqual([shown('district_admin', w.da.userId), shown('pariwar_admin', w.pa.userId)]);
    const audited = await q<{ j: string }>('SELECT to_jsonb(x)::text AS j FROM audit_log_entries x WHERE pariwar_id = $1', [w.p]);
    for (const x of audited) expect(x.j).not.toContain(a.mobile.slice(-10));
    expect(h.logs()).not.toContain(a.mobile.slice(-10));
    expect((await number(w.daGaya.client, w.p, id, a.checkId)).statusCode).toBe(403);
    expect((await number((await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client, w.p, id, a.checkId)).statusCode).toBe(403);
    expect((await close(w.da.client, w.p, id, a.checkId)).statusCode).toBe(200);
    const closed = await number(w.da.client, w.p, id, a.checkId);
    expect([closed.statusCode, errOf(closed).code]).toEqual([409, 'field_worker.reach_check_already_closed']);
    expect((await lines(w.p)).filter((l) => l.action.includes('number'))).toHaveLength(2);
  });

  it('AC11 — the line cannot be written ⇒ 503 and ⛔ the number; the number cannot be read ⇒ 503 and ⛔ line', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    hooks.auditDown = true;
    try {
      const r = await number(w.pa.client, w.p, id, a.checkId);
      expect([r.statusCode, errOf(r).code]).toEqual([503, 'field_worker.audit_unavailable']);
      expect(r.body).not.toContain(a.mobile.slice(-10));
    } finally {
      hooks.auditDown = false;
    }
    const dek = vi.spyOn(h.deps.encryption.kms, 'decryptDek').mockRejectedValue(new Error('kms down (test)'));
    try {
      const r = await number(w.pa.client, w.p, id, a.checkId);
      expect([r.statusCode, errOf(r).code]).toEqual([503, 'field_worker.decrypt_unavailable']);
    } finally {
      dek.mockRestore();
    }
    expect(await lines(w.p)).toEqual([]);
    expect((await number(w.pa.client, w.p, id, a.checkId)).statusCode).toBe(200); // CONTROL
  });

  it('AC7 — a death reported: off the list and out of the count, ⛔ answerable and ⛔ the number, each as if unknown; the control beside it is untouched', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const control = await asked(w, id, { minutesAgo: 3 });
    expect(idsOf(await list(w.pa.client, w.p))).toEqual([a.checkId, control.checkId]);
    await fileClaim(h.td, w.p, a.memberId);
    expect(idsOf(await list(w.pa.client, w.p))).toEqual([control.checkId]);
    expect(json(await count(w.pa.client, w.p))).toEqual({ open_count: 1 });
    const before = (await lines(w.p)).length;
    for (const r of [await close(w.pa.client, w.p, id, a.checkId), await number(w.pa.client, w.p, id, a.checkId)]) {
      expect([r.statusCode, errOf(r).code]).toEqual([404, 'field_worker.reach_check_not_found']);
      expect(r.body).not.toMatch(/death|died|claim/i); // ⛔ why
    }
    expect((await lines(w.p)).length).toBe(before);
    expect(await statusOf(a.checkId)).toBe('open');
    expect((await number(w.pa.client, w.p, id, control.checkId)).statusCode).toBe(200);
  });

  it.each([
    ['the answer', (c: Client, p: string, w: string, check: string) => close(c, p, w, check)],
    ['the number', (c: Client, p: string, w: string, check: string) => number(c, p, w, check)],
  ])('AC7 — %s: a death being reported holds the person’s intake lock ⇒ it WAITS, then 404: ⛔ row, ⛔ number, ⛔ line', async (_name, act) => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const holder: PoolClient = await h.td.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT pg_advisory_xact_lock($1)', [claim.intakeAdvisoryLockKey(ids.pariwarId(w.p), ids.memberId(a.memberId)).toString()]);
      const pending = act(w.pa.client, w.p, id, a.checkId);
      await waitForBlockedBy(h.td.pool, (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid);
      await holder.query("SET LOCAL app.claim_state_writer = 'on'");
      await holder.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version) VALUES ($1, $2, $3, '{member_app}', 'intake_pending', 1)`,
        [randomUUID(), w.p, a.memberId],
      );
      await holder.query('COMMIT');
      const r = await pending;
      expect([r.statusCode, errOf(r).code]).toEqual([404, 'field_worker.reach_check_not_found']);
      expect(r.body).not.toContain(a.mobile.slice(-10));
    } finally {
      await releaseHolder(holder);
    }
    expect(await statusOf(a.checkId)).toBe('open');
    expect(await lines(w.p)).toEqual([]);
  });

  it('AC11 — the person’s intake lock is STILL held while the showing is being recorded', async () => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const free: boolean[] = [];
    hooks.whileRecording = async () => {
      const other = await h.td.pool.connect();
      try {
        await other.query('BEGIN');
        const r = await other.query<{ got: boolean }>('SELECT pg_try_advisory_xact_lock($1) AS got', [claim.intakeAdvisoryLockKey(ids.pariwarId(w.p), ids.memberId(a.memberId)).toString()]);
        free.push(r.rows[0]!.got);
        await other.query('ROLLBACK');
      } finally {
        other.release();
      }
    };
    try {
      expect((await number(w.pa.client, w.p, id, a.checkId)).statusCode).toBe(200);
    } finally {
      hooks.whileRecording = null;
    }
    expect(free).toEqual([false]);
  });

  it.each([
    ['the answer', (c: Client, p: string, w: string, check: string) => close(c, p, w, check)],
    ['the number', (c: Client, p: string, w: string, check: string) => number(c, p, w, check)],
  ])('7.1b — %s: the worker is moved between the gate and the act ⇒ it WAITS, then 409 authorization_stale: ⛔ row, ⛔ number, ⛔ line; the new district’s admin can', async (_name, act) => {
    const w = await world();
    const id = await worker(w);
    const a = await asked(w, id);
    const holder: PoolClient = await h.td.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT set_config('app.pariwar_id', $1, true)`, [w.p]);
      await moveTestFieldWorker(holder, w.p, ids.fieldWorkerId(id), 'Gaya');
      const pending = act(w.da.client, w.p, id, a.checkId);
      await waitForBlockedBy(h.td.pool, (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid);
      await holder.query('COMMIT');
      const r = await pending;
      expect([r.statusCode, errOf(r).code]).toEqual([409, 'field_worker.authorization_stale']);
      expect(r.body).not.toContain(a.mobile.slice(-10));
    } finally {
      await releaseHolder(holder);
    }
    expect(await statusOf(a.checkId)).toBe('open');
    expect(await lines(w.p)).toEqual([]);
    expect((await act(w.da.client, w.p, id, a.checkId)).statusCode).toBe(403);
    expect((await act(w.daGaya.client, w.p, id, a.checkId)).statusCode).toBe(200);
  });
});
