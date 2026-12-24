// Story 13.6 (Task 4.4; AC2–AC4; I1, I3, I5, I6; TR6, TR12, TR13, TR14) — the patterns to check through HTTP. Live DB, own-committing (each
// request commits); a fresh Pariwar per test; patterns are SEEDED as the owner (the sweep's own path is `field-worker-signal-sweep-live`),
// workers through the real routes. Every refusal asserts the status AND the code; every "no audit line" leg counts BEFORE the request.

import { randomUUID } from 'node:crypto';

import { ids } from '@twt/domain';
import type { PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { moveTestFieldWorker } from '../_field-worker-fixture.js';
import { hasDatabase, makeClient } from '../_setup.js';
import { createHarness, errOf, json, releaseHolder, waitForBlockedBy, type Client, type Harness, type Json } from './_registration-harness.js';

const NAME = 'Pattern Distinctive-Surname';
const randomMobile = () => `+9198769${String(10000 + Math.floor(Math.random() * 89999)).padStart(5, '0')}`;

describe.skipIf(!hasDatabase)('Story 13.6 — the patterns to check (HTTP)', { timeout: 120_000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(async () => {
    await h.cleanup();
  });

  const q = <T>(sql: string, params: unknown[]) => h.td.pool.query(sql, params).then((r) => r.rows as T[]);
  const lines = (p: string, action: string) =>
    q<{ actor_id: string; actor_role: string; resource_locator: string }>(
      "SELECT actor_id, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = $2 ORDER BY seq",
      [p, action],
    );
  const get = (c: Client, url: string) => c.inject({ method: 'GET', url });
  const queue = (c: Client, p: string, query: Record<string, string> = {}) => {
    const qs = new URLSearchParams(query).toString();
    return get(c, `/api/v1/p/${p}/field-workers/signals${qs === '' ? '' : `?${qs}`}`);
  };
  const count = (c: Client, p: string, query: Record<string, string> = {}) => {
    const qs = new URLSearchParams(query).toString();
    return get(c, `/api/v1/p/${p}/field-workers/signals/count${qs === '' ? '' : `?${qs}`}`);
  };
  const panel = (c: Client, p: string, w: string) => get(c, `/api/v1/p/${p}/field-workers/${w}/signals`);
  const review = (c: Client, p: string, w: string, s: string, body: Json | string, key: string | null = randomUUID()) =>
    c.inject({
      method: 'POST',
      url: `/api/v1/p/${p}/field-workers/${w}/signals/${s}/review`,
      payload: typeof body === 'string' ? body : JSON.stringify(body),
      headers: { 'content-type': 'application/json', ...(key === null ? {} : { 'idempotency-key': key }) },
    });

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    da: { client: Client; userId: string };
    daGaya: { client: Client; userId: string };
  }
  async function world(): Promise<World> {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna', 'Gaya');
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
      daGaya: await h.actor(p, 'district_admin', 'district', 'Gaya', 'Gita District-Admin'),
    };
  }
  async function worker(w: World, district = 'Patna'): Promise<string> {
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: randomMobile(), district });
    expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    return id;
  }
  /** An OPEN pattern seeded as the owner (the sweep's write), opened `agoSeconds` ago so the queue order is deterministic. */
  async function pattern(p: string, w: string, kind: 'many_signups' | 'few_identity_checked' = 'many_signups', agoSeconds = 60): Promise<string> {
    const few = kind === 'few_identity_checked';
    const r = await q<{ signal_id: string }>(
      `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent, opened_at)
       VALUES ($1, $2, $3, now() - interval '1 day', now(), 25, $4, 20, $5, now() - make_interval(secs => $6)) RETURNING signal_id`,
      [p, w, kind, few ? 2 : null, few ? 25 : null, agoSeconds],
    );
    return r[0]!.signal_id;
  }
  const workerSnapshot = async (id: string) => ({
    row: (await q('SELECT to_jsonb(fw) AS j FROM field_workers fw WHERE field_worker_id = $1', [id]))[0],
    events: await q('SELECT event_type, event_version FROM events_log WHERE stream_id = $1 ORDER BY event_version', [id]),
  });

  // ── The list gate (TR6) and the holders (AC4) ──

  it('the queue: a Pariwar Admin reads the whole Pariwar; a District Admin reads a NAMED district of theirs only — none named ⇒ 403, another district ⇒ 403; non-holders ⇒ 403; no session ⇒ 401', async () => {
    const w = await world();
    const patna = await worker(w, 'Patna');
    const gaya = await worker(w, 'Gaya');
    const sp = await pattern(w.p, patna);
    const sg = await pattern(w.p, gaya, 'many_signups', 30);
    const ids_ = (r: { body: string }) => (json(r)['items'] as Json[]).map((x) => x['signal_id']);
    const all = await queue(w.pa.client, w.p);
    expect(all.statusCode, all.body).toBe(200);
    expect(ids_(all)).toEqual([sg, sp]); // opened_at DESC
    const own = await queue(w.da.client, w.p, { district: 'Patna' });
    expect(own.statusCode, own.body).toBe(200);
    expect(ids_(own)).toEqual([sp]);
    for (const [c, query, status] of [
      [w.da.client, {}, 403],
      [w.da.client, { district: 'Gaya' }, 403],
      [(await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client, {}, 403],
      [(await h.actor(w.p, 'trustee_panel', 'pariwar', w.p)).client, {}, 403],
      [makeClient(h.app), {}, 401],
    ] as const) {
      const r = await queue(c, w.p, query as Record<string, string>);
      expect(r.statusCode, `${JSON.stringify(query)} ${r.body}`).toBe(status);
    }
  });

  it('the count (TR12): the SAME gate — a Pariwar Admin’s whole-Pariwar count, a District Admin’s own district; a District Admin with no district ⇒ 403; reviewed patterns are ⛔ counted; ⛔ audited', async () => {
    const w = await world();
    const patna = await worker(w, 'Patna');
    const gaya = await worker(w, 'Gaya');
    await pattern(w.p, patna);
    await pattern(w.p, gaya);
    const s = await pattern(w.p, gaya, 'few_identity_checked');
    await q("UPDATE field_worker_signals SET status = 'reviewed', reviewed_at = now(), reviewed_by = gen_random_uuid(), reviewed_by_display = 'X', outcome = 'has_reason', note_ciphertext = 'x' WHERE signal_id = $1", [s]);
    expect(json(await count(w.pa.client, w.p))).toEqual({ open_count: 2 });
    expect(json(await count(w.da.client, w.p, { district: 'Patna' }))).toEqual({ open_count: 1 });
    const refused = await count(w.da.client, w.p);
    expect(refused.statusCode).toBe(403);
    expect((await count(w.daGaya.client, w.p, { district: 'Patna' })).statusCode).toBe(403);
    expect(await lines(w.p, 'field_worker.signals_read')).toEqual([]);
  });

  // ── The page's content, its order and its audit line (AC2, AC3; I3, I5) ──

  it('a page: the wire keys exactly, the worker’s CURRENT name / state / district, the thresholds; opens_member_lines true for a Pariwar Admin, false for a District Admin; ONE `field_worker.signals_read` line naming the page’s patterns', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id, 'few_identity_checked');
    const r = await queue(w.pa.client, w.p);
    expect(r.statusCode, r.body).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    const page = json(r);
    expect(page['opens_member_lines']).toBe(true);
    const item = (page['items'] as Json[])[0]!;
    expect(Object.keys(item).sort()).toEqual(
      ['checked', 'district', 'field_worker_id', 'field_worker_name', 'field_worker_state', 'kind', 'observed', 'opened_at', 'review', 'signal_id', 'status', 'threshold', 'window_from', 'window_to'].sort(),
    );
    expect(item).toMatchObject({ signal_id: s, field_worker_id: id, field_worker_name: NAME, field_worker_state: 'active', district: 'Patna', kind: 'few_identity_checked', observed: 25, checked: 2, threshold: { count: 20, percent: 25 }, status: 'open', review: null });
    expect(json(await queue(w.da.client, w.p, { district: 'Patna' }))['opens_member_lines']).toBe(false);
    const l = await lines(w.p, 'field_worker.signals_read');
    expect(l[0]).toEqual({ actor_id: w.pa.userId, actor_role: 'pariwar_admin', resource_locator: `field_worker_signals/${s}` });
    // QE12 — the worker's CURRENT state: suspended now, the same pattern shows it.
    expect((await h.suspend(w.pa.client, w.p, id, { reason_code: 'under_review' })).statusCode).toBe(200);
    expect(((json(await queue(w.pa.client, w.p))['items'] as Json[])[0]!)['field_worker_state']).toBe('suspended');
  });

  it('keyset paging (limit 1) walks every pattern once, opened_at DESC; a malformed cursor is 400 cursor_invalid with ⛔ line', async () => {
    const w = await world();
    const id = await worker(w);
    const other = await worker(w);
    const s1 = await pattern(w.p, id, 'many_signups', 300);
    const s2 = await pattern(w.p, other, 'many_signups', 200);
    const s3 = await pattern(w.p, id, 'few_identity_checked', 100);
    const seen: unknown[] = [];
    let cursor: string | null = null;
    do {
      const r = await queue(w.pa.client, w.p, { limit: '1', ...(cursor === null ? {} : { cursor }) });
      expect(r.statusCode, r.body).toBe(200);
      seen.push(...(json(r)['items'] as Json[]).map((x) => x['signal_id']));
      cursor = json(r)['next_cursor'] as string | null;
    } while (cursor !== null);
    expect(seen).toEqual([s3, s2, s1]);
    const before = (await lines(w.p, 'field_worker.signals_read')).length;
    const bad = await queue(w.pa.client, w.p, { cursor: 'AAAA' });
    expect(bad.statusCode).toBe(400);
    expect(errOf(bad).code).toBe('field_worker.cursor_invalid');
    expect((await lines(w.p, 'field_worker.signals_read')).length).toBe(before);
  });

  it('I4 — another Pariwar’s patterns are never read: its admin is 404 on this Pariwar; this Pariwar’s queue never holds them', async () => {
    const a = await world();
    const b = await world();
    const wa = await worker(a);
    const wb = await worker(b);
    await pattern(a.p, wa);
    const sb = await pattern(b.p, wb);
    expect((await queue(b.pa.client, a.p)).statusCode).toBe(404);
    expect((json(await queue(a.pa.client, a.p, { status: 'all' }))['items'] as Json[]).map((x) => x['signal_id'])).not.toContain(sb);
  });

  it('the count, the worker’s panel and the review: ANOTHER Pariwar’s admin ⇒ 404, a helpline operator and a trustee panel member ⇒ 403, ⛔ session ⇒ 401 — the review with ⛔ line and the pattern still open (the queue’s I4 leg, for the other three routes)', async () => {
    const a = await world();
    const b = await world();
    const wa = await worker(a);
    const s = await pattern(a.p, wa);
    const body = { outcome: 'has_reason', note: 'x', expected_status: 'open' };
    const helpline = (await h.actor(a.p, 'helpline_operator', 'pariwar', a.p)).client;
    const panelMember = (await h.actor(a.p, 'trustee_panel', 'pariwar', a.p)).client;
    const nobody = makeClient(h.app);
    const routes: Array<[string, (c: Client) => Promise<{ statusCode: number; body: string }>]> = [
      ['count', (c) => count(c, a.p)],
      ['panel', (c) => panel(c, a.p, wa)],
      ['review', (c) => review(c, a.p, wa, s, body)],
    ];
    for (const [name, call] of routes) {
      expect((await call(b.pa.client)).statusCode, `${name}: another Pariwar's admin`).toBe(404);
      expect((await call(helpline)).statusCode, `${name}: helpline operator`).toBe(403);
      expect((await call(panelMember)).statusCode, `${name}: trustee panel`).toBe(403);
      expect((await call(nobody)).statusCode, `${name}: no session`).toBe(401);
    }
    // Nothing was written or read on the refused calls; the pattern is still open.
    expect(await lines(a.p, 'field_worker.signal_reviewed')).toEqual([]);
    expect(await lines(a.p, 'field_worker.signals_read')).toEqual([]);
    expect((await q<{ status: string }>('SELECT status FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!.status).toBe('open');
    // CONTROL — the same three calls by the right admin are admitted.
    expect((await count(a.pa.client, a.p)).statusCode).toBe(200);
    expect((await panel(a.pa.client, a.p, wa)).statusCode).toBe(200);
    expect((await review(a.pa.client, a.p, wa, s, body)).statusCode).toBe(200);
  });

  // ── One worker's panel (perWorker; TR13) ──

  it('a worker’s panel: the District Admin of the worker’s CURRENT district and the Pariwar Admin read it (open + reviewed); another district’s ⇒ 403; after a move, the OLD district’s ⇒ 403 and the new one’s reads it', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const r = await panel(w.da.client, w.p, id);
    expect(r.statusCode, r.body).toBe(200);
    expect((json(r)['items'] as Json[]).map((x) => x['signal_id'])).toEqual([s]);
    expect((await panel(w.pa.client, w.p, id)).statusCode).toBe(200);
    expect((await panel(w.daGaya.client, w.p, id)).statusCode).toBe(403);
    expect((await h.move(w.pa.client, w.p, id, { from_district: 'Patna', to_district: 'Gaya', reason_code: 'reassigned' })).statusCode).toBe(200);
    expect((await panel(w.da.client, w.p, id)).statusCode).toBe(403);
    expect((await panel(w.daGaya.client, w.p, id)).statusCode).toBe(200);
    const l = await lines(w.p, 'field_worker.signals_read');
    expect(l.map((x) => x.resource_locator)).toEqual([`field_worker/${id}/signals`, `field_worker/${id}/signals`, `field_worker/${id}/signals`]);
  });

  // ── The review (AC3; QE13; I1, I6; TR14) ──

  it('a District Admin records a finding: 200; the note is stored as CIPHERTEXT (⛔ plaintext in the row) and reads back decrypted with the reviewer’s name; ONE `field_worker.signal_reviewed` line; the worker, its state and its events UNCHANGED (I1)', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const before = await workerSnapshot(id);
    const note = 'A school fair at the campus that day — Distinctive-Note-Text.';
    const r = await review(w.da.client, w.p, id, s, { outcome: 'has_reason', context: 'school_or_campus', note: `  ${note}  `, expected_status: 'open' });
    expect(r.statusCode, r.body).toBe(200);
    expect(json(r)).toMatchObject({ signal_id: s, status: 'reviewed', outcome: 'has_reason' });
    expect(r.body).not.toContain('Distinctive-Note-Text');
    const row = (await q<{ note_ciphertext: string; reviewed_by: string; reviewed_by_display: string }>('SELECT note_ciphertext, reviewed_by, reviewed_by_display FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!;
    expect(row.note_ciphertext).not.toContain('Distinctive-Note-Text');
    expect(row.note_ciphertext.length).toBeGreaterThan(20);
    expect(row).toMatchObject({ reviewed_by: w.da.userId, reviewed_by_display: 'Asha District-Admin' });
    const back = (json(await panel(w.pa.client, w.p, id))['items'] as Json[])[0]!;
    expect(back['review']).toMatchObject({ outcome: 'has_reason', context: 'school_or_campus', note, reviewed_by_display: 'Asha District-Admin' });
    const l = await lines(w.p, 'field_worker.signal_reviewed');
    expect(l).toEqual([{ actor_id: w.da.userId, actor_role: 'district_admin', resource_locator: `field_worker_signal/${s}` }]);
    expect(await workerSnapshot(id)).toEqual(before);
    // The note is in NO audit field.
    const audited = await q<{ j: string }>('SELECT to_jsonb(a)::text AS j FROM audit_log_entries a WHERE pariwar_id = $1', [w.p]);
    for (const a of audited) expect(a.j).not.toContain('Distinctive-Note-Text');
  });

  it('I6 — a second review ⇒ 409 signal_already_reviewed with ⛔ line; an unknown pattern, or another worker’s under this worker ⇒ 404 signal_not_found with ⛔ line', async () => {
    const w = await world();
    const id = await worker(w);
    const other = await worker(w);
    const s = await pattern(w.p, id);
    const so = await pattern(w.p, other);
    const body = { outcome: 'partly_explained', note: 'Looked into it.', expected_status: 'open' };
    expect((await review(w.pa.client, w.p, id, s, body)).statusCode).toBe(200);
    const n = (await lines(w.p, 'field_worker.signal_reviewed')).length;
    for (const [target, code, status] of [
      [s, 'field_worker.signal_already_reviewed', 409],
      [randomUUID(), 'field_worker.signal_not_found', 404],
      [so, 'field_worker.signal_not_found', 404],
    ] as const) {
      const r = await review(w.pa.client, w.p, id, target, { ...body, outcome: 'concern_confirmed' });
      expect(r.statusCode, r.body).toBe(status);
      expect(errOf(r).code).toBe(code);
    }
    expect((await lines(w.p, 'field_worker.signal_reviewed')).length).toBe(n);
    expect((await q<{ outcome: string }>('SELECT outcome FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!.outcome).toBe('partly_explained');
  });

  it('the body: a SHAPE failure ⇒ 400 request.validation; ⛔ Idempotency-Key ⇒ 400; a blank note, a note over 500 CODE POINTS, a context without has_reason ⇒ 422 — each with ⛔ line and the pattern still open; 500 emoji (1,000 UTF-16 units) is accepted', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const ok = { outcome: 'has_reason', note: 'x', expected_status: 'open' };
    const refuse = async (body: Json | string, status: number, code: string, key: string | null = randomUUID()) => {
      const r = await review(w.pa.client, w.p, id, s, body, key);
      expect(r.statusCode, `${JSON.stringify(body).slice(0, 60)} ${r.body}`).toBe(status);
      expect(errOf(r).code).toBe(code);
    };
    await refuse({ ...ok, outcome: 'fraud' }, 400, 'request.validation');
    await refuse({ ...ok, expected_status: 'reviewed' }, 400, 'request.validation');
    await refuse({ outcome: 'has_reason', note: 'x' }, 400, 'request.validation');
    await refuse({ ...ok, recommended_action: 'suspend' }, 400, 'request.validation');
    await refuse(ok, 400, 'field_worker.idempotency_key_required', null);
    await refuse({ ...ok, note: '   ' }, 422, 'field_worker.signal_note_invalid');
    await refuse({ ...ok, note: '😀'.repeat(501) }, 422, 'field_worker.signal_note_invalid');
    await refuse({ ...ok, outcome: 'partly_explained', context: 'crowded_area' }, 422, 'field_worker.signal_context_invalid');
    expect(await lines(w.p, 'field_worker.signal_reviewed')).toEqual([]);
    expect((await q<{ status: string }>('SELECT status FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!.status).toBe('open');
    // CONTROL — 500 code points of a two-unit character passes the content rule (the rule counts code points, ⛔ `.length`).
    expect((await review(w.pa.client, w.p, id, s, { ...ok, note: '😀'.repeat(500) })).statusCode).toBe(200);
  });

  it('the review’s holders: the District Admin of ANOTHER district ⇒ 403; a helpline operator ⇒ 403 — each with ⛔ line and the pattern open', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const body = { outcome: 'has_reason', note: 'x', expected_status: 'open' };
    expect((await review(w.daGaya.client, w.p, id, s, body)).statusCode).toBe(403);
    expect((await review((await h.actor(w.p, 'helpline_operator', 'pariwar', w.p)).client, w.p, id, s, body)).statusCode).toBe(403);
    expect(await lines(w.p, 'field_worker.signal_reviewed')).toEqual([]);
  });

  it('TR13 — a move commits between the gate and the review’s locked re-read: 409 authorization_stale, ⛔ line, the pattern still open', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const holder: PoolClient = await h.td.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT set_config('app.pariwar_id', $1, true)`, [w.p]);
      await moveTestFieldWorker(holder, w.p, ids.fieldWorkerId(id), 'Gaya'); // holds the worker row FOR UPDATE until COMMIT
      const pending = review(w.da.client, w.p, id, s, { outcome: 'has_reason', note: 'x', expected_status: 'open' });
      await waitForBlockedBy(h.td.pool, (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid);
      await holder.query('COMMIT');
      const r = await pending;
      expect(r.statusCode, r.body).toBe(409);
      expect(errOf(r).code).toBe('field_worker.authorization_stale');
    } finally {
      await releaseHolder(holder);
    }
    expect(await lines(w.p, 'field_worker.signal_reviewed')).toEqual([]);
    expect((await q<{ status: string }>('SELECT status FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!.status).toBe('open');
  });

  it('TR13 — the worker’s PANEL read: a move commits between the gate and the read ⇒ the read WAITS for the move (it takes the worker row FOR SHARE), then answers 409 authorization_stale — ⛔ line, ⛔ a name or a note for the old district; the new district’s admin reads it', async () => {
    const w = await world();
    const id = await worker(w);
    await pattern(w.p, id);
    const holder: PoolClient = await h.td.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query(`SELECT set_config('app.pariwar_id', $1, true)`, [w.p]);
      await moveTestFieldWorker(holder, w.p, ids.fieldWorkerId(id), 'Gaya'); // holds the worker row FOR UPDATE until COMMIT
      const pending = panel(w.da.client, w.p, id); // the Patna District Admin — the gate still saw the worker in Patna
      await waitForBlockedBy(h.td.pool, (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid);
      await holder.query('COMMIT');
      const r = await pending;
      expect(r.statusCode, r.body).toBe(409);
      expect(errOf(r).code).toBe('field_worker.authorization_stale');
      expect(r.body).not.toContain(NAME);
    } finally {
      await releaseHolder(holder);
    }
    expect(await lines(w.p, 'field_worker.signals_read')).toEqual([]);
    // CONTROL — the move was real: the Gaya District Admin reads the panel now (and the old district's admin cannot).
    expect((await panel(w.daGaya.client, w.p, id)).statusCode).toBe(200);
    expect((await panel(w.da.client, w.p, id)).statusCode).toBe(403);
  });

  /**
   * Review UPDATEs parked BEHIND THE HOLDER — the first on the holder's row lock, the second QUEUED behind the first (a `tuple` lock, so
   * `pg_blocking_pids` names the first, not the holder): so the count follows the blocking CHAIN from the holder's backend, and ONLY
   * counts `UPDATE field_worker_signals` statements on it. ⛔ "every waiting UPDATE in the database": another spec's (or another leg's)
   * parked UPDATE on the shared DB would satisfy `n >= 2` early, the holder would commit before both reviews parked, and the leg would
   * pass without showing the interleaving (review round 2).
   */
  const parkedBehind = async (holderPid: number): Promise<number> =>
    Number(
      (
        await q<{ n: number }>(
          `WITH RECURSIVE chain(pid, query) AS (
             SELECT a.pid, a.query FROM pg_stat_activity a WHERE $1 = ANY(pg_blocking_pids(a.pid))
             UNION
             SELECT a.pid, a.query FROM pg_stat_activity a JOIN chain c ON c.pid = ANY(pg_blocking_pids(a.pid))
           )
           SELECT count(*)::int AS n FROM chain WHERE query LIKE 'UPDATE field_worker_signals%'`,
          [holderPid],
        )
      )[0]!.n,
    );
  /** The OLD, unscoped count — kept only so the scoping leg can show the distractor is visible to it. */
  const parkedAnywhere = async (): Promise<number> =>
    Number(
      (
        await q<{ n: number }>(
          `SELECT count(*)::int AS n FROM pg_stat_activity
            WHERE datname = current_database() AND wait_event_type = 'Lock' AND query LIKE 'UPDATE field_worker_signals%'`,
          [],
        )
      )[0]!.n,
    );
  const waitForParkedReviews = async (holderPid: number, n: number, timeoutMs = 8_000): Promise<void> => {
    const deadline = Date.now() + timeoutMs;
    while ((await parkedBehind(holderPid)) < n) {
      if (Date.now() > deadline) throw new Error(`fewer than ${String(n)} review UPDATEs became parked behind backend ${String(holderPid)} on the pattern's row lock`);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  };
  const pidOf = async (c: PoolClient): Promise<number> => (await c.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
  /**
   * UNRELATED parked UPDATEs: a holder locks `signalId`'s row, two other connections queue `UPDATE field_worker_signals` on it (a no-op
   * update — they never get past the lock while it is held). Stands in for "another spec on the shared DB". `release` frees them all.
   * If the wait THROWS (it never saw `expectParked` UPDATEs behind the holder) the holder is rolled back, the waiters are awaited and
   * all three clients are released BEFORE the error is rethrown — a failed wait must not leave the row lock or the connections behind
   * for the rest of the run (review round 3). `opts.onPids` hands the three backend pids out (the leak leg inspects them);
   * `opts.expectParked` / `opts.timeoutMs` exist only so that leg can make the wait fail on purpose.
   */
  async function parkUnrelated(
    signalId: string,
    opts: { expectParked?: number; timeoutMs?: number; onPids?: (pids: number[]) => void } = {},
  ): Promise<{ release: () => Promise<void> }> {
    const holder: PoolClient = await h.td.pool.connect();
    let waiters: PoolClient[] = [];
    let pending: Array<Promise<unknown>> = [];
    const release = async (): Promise<void> => {
      await holder.query('ROLLBACK').catch(() => undefined);
      await Promise.all(pending);
      holder.release(true);
      for (const c of waiters) c.release(true);
    };
    try {
      waiters = [await h.td.pool.connect(), await h.td.pool.connect()];
      const holderPid = await pidOf(holder);
      opts.onPids?.([holderPid, ...(await Promise.all(waiters.map(pidOf)))]);
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM field_worker_signals WHERE signal_id = $1 FOR UPDATE', [signalId]);
      pending = waiters.map((c) => c.query('UPDATE field_worker_signals SET observed = observed WHERE signal_id = $1', [signalId]).catch(() => undefined));
      await waitForParkedReviews(holderPid, opts.expectParked ?? 2, opts.timeoutMs);
    } catch (err) {
      await release();
      throw err;
    }
    return { release };
  }

  it('a parkUnrelated whose wait TIMES OUT releases the holder’s row lock and all three pool clients before it rethrows: no backend of the leg is left `idle in transaction`, the row is lockable, no pool client stays checked out', async () => {
    const w = await world();
    const s = await pattern(w.p, await worker(w));
    const checkedOut = () => h.td.pool.totalCount - h.td.pool.idleCount;
    const before = checkedOut();
    let pids: number[] = [];
    // Three UPDATEs can never park behind this holder (only two waiters exist) ⇒ the wait times out after 600 ms.
    await expect(parkUnrelated(s, { expectParked: 3, timeoutMs: 600, onPids: (p) => (pids = p) })).rejects.toThrow(/fewer than 3 review UPDATEs/);
    expect(pids).toHaveLength(3); // CONTROL — the three backends were real and are the ones inspected below
    // The released clients are destroyed (`release(true)`): their backends end shortly after; give them a moment, then none may be idle in a transaction.
    const leaked = async () =>
      (await q<{ pid: number; state: string }>(`SELECT pid, state FROM pg_stat_activity WHERE pid = ANY($1::int[]) AND state = 'idle in transaction'`, [pids])).length;
    const deadline = Date.now() + 3_000;
    while ((await leaked()) > 0 && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 50));
    expect(await leaked()).toBe(0);
    // The row lock is free: NOWAIT would throw 55P03 if the holder's FOR UPDATE survived.
    expect(await q('SELECT 1 FROM field_worker_signals WHERE signal_id = $1 FOR UPDATE NOWAIT', [s])).toHaveLength(1);
    expect(checkedOut()).toBe(before); // all three pool clients came back
  });

  it('the parked-review wait is SCOPED to the holder: two UNRELATED parked UPDATEs (another pattern, another Pariwar, their own holder) are seen by the unscoped count but ⛔ by the holder’s', async () => {
    const other = await world();
    const otherWorker = await worker(other);
    const unrelated = await parkUnrelated(await pattern(other.p, otherWorker));
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const holder: PoolClient = await h.td.pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM field_worker_signals WHERE signal_id = $1 FOR UPDATE', [s]);
      const holderPid = await pidOf(holder);
      expect(await parkedAnywhere()).toBeGreaterThanOrEqual(2); // CONTROL — the distractors are real, and the OLD counter would count them
      expect(await parkedBehind(holderPid)).toBe(0); // ⛔ none is parked behind THIS holder
      await expect(waitForParkedReviews(holderPid, 1, 600)).rejects.toThrow(/fewer than 1 review UPDATEs/);
    } finally {
      await releaseHolder(holder);
      await unrelated.release();
    }
  });

  it('I6 — two reviews of ONE pattern race at the row: both requests are parked on the pattern’s row lock, then exactly ONE is recorded (200) and the other is 409 signal_already_reviewed; two intent lines, ONE `_rolled_back` twin (the loser’s); the winner’s finding stands', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const before = await workerSnapshot(id);
    // Two UNRELATED UPDATEs are parked on another Pariwar's pattern for the whole leg (the shared-DB neighbour): the wait must not count them.
    const other = await world();
    const holder: PoolClient = await h.td.pool.connect();
    let unrelated: { release: () => Promise<void> } | undefined;
    let results: Array<{ statusCode: number; body: string }>;
    try {
      unrelated = await parkUnrelated(await pattern(other.p, await worker(other)));
      await holder.query('BEGIN');
      await holder.query('SELECT 1 FROM field_worker_signals WHERE signal_id = $1 FOR UPDATE', [s]); // the pattern's row lock
      const holderPid = await pidOf(holder);
      const pending = Promise.all([
        review(w.pa.client, w.p, id, s, { outcome: 'has_reason', note: 'First finding.', expected_status: 'open' }),
        review(w.da.client, w.p, id, s, { outcome: 'concern_confirmed', note: 'Second finding.', expected_status: 'open' }),
      ]);
      await waitForParkedReviews(holderPid, 2); // BOTH passed the pre-read (the pattern was open) and wait at the UPDATE
      expect(await parkedBehind(holderPid)).toBe(2); // exactly the two requests of THIS leg (the distractors are not behind this holder)
      await holder.query('COMMIT');
      results = await pending;
    } finally {
      await releaseHolder(holder);
      await unrelated?.release();
    }
    const ok = results.filter((r) => r.statusCode === 200);
    const lost = results.filter((r) => r.statusCode !== 200);
    expect(ok, JSON.stringify(results.map((r) => [r.statusCode, r.body]))).toHaveLength(1);
    expect(lost).toHaveLength(1);
    expect(lost[0]!.statusCode, lost[0]!.body).toBe(409);
    expect(errOf(lost[0]!).code).toBe('field_worker.signal_already_reviewed');
    const row = (await q<{ status: string; outcome: string; reviewed_by: string }>('SELECT status, outcome, reviewed_by FROM field_worker_signals WHERE signal_id = $1', [s]))[0]!;
    expect(row.status).toBe('reviewed');
    expect(json(ok[0]!)).toMatchObject({ signal_id: s, status: 'reviewed', outcome: row.outcome });
    // The wrapper's convention (ADR-0030): every attempt that reached it wrote its INTENT line first; the loser's mutate threw, so it also
    // wrote ONE compensating `_rolled_back` twin. The winner has no twin.
    const nLines = async (action: string) =>
      Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2', [w.p, action]))[0]!.n);
    expect(await nLines('field_worker.signal_reviewed')).toBe(2);
    expect(await nLines('field_worker.signal_reviewed_rolled_back')).toBe(1);
    expect(await workerSnapshot(id)).toEqual(before); // I1 — the loser changed nothing either
  });

  it('I6 — two reviews racing FREELY (no holder), 4 rounds: exactly one 200 and one 409 signal_already_reviewed each round; ⛔ a 500', async () => {
    const w = await world();
    for (let round = 0; round < 4; round++) {
      const id = await worker(w);
      const s = await pattern(w.p, id);
      const body = { outcome: 'partly_explained', note: `Round ${String(round)}.`, expected_status: 'open' };
      const rs = await Promise.all([review(w.pa.client, w.p, id, s, body), review(w.da.client, w.p, id, s, body)]);
      expect(rs.map((r) => r.statusCode).sort(), `round ${String(round)}: ${rs.map((r) => r.body).join(' | ')}`).toEqual([200, 409]);
      expect(errOf(rs.find((r) => r.statusCode === 409)!).code).toBe('field_worker.signal_already_reviewed');
    }
  });

  it('the reviewer’s display name is MISSING ⇒ 409 admin.display_name_missing before anything is sealed or written: ⛔ line (not even a twin), the pattern still open; CONTROL — a named admin of the same grant records it', async () => {
    const w = await world();
    const id = await worker(w);
    const s = await pattern(w.p, id);
    const nameless = await h.actor(w.p, 'pariwar_admin', 'pariwar', w.p, null);
    const body = { outcome: 'has_reason', note: 'x', expected_status: 'open' };
    const r = await review(nameless.client, w.p, id, s, body);
    expect(r.statusCode, r.body).toBe(409);
    expect(errOf(r).code).toBe('admin.display_name_missing');
    expect(await lines(w.p, 'field_worker.signal_reviewed')).toEqual([]);
    expect((await q<{ status: string; note_ciphertext: string | null; reviewed_by: string | null }>('SELECT status, note_ciphertext, reviewed_by FROM field_worker_signals WHERE signal_id = $1', [s]))[0]).toEqual({
      status: 'open',
      note_ciphertext: null,
      reviewed_by: null,
    });
    expect((await review(w.pa.client, w.p, id, s, body)).statusCode).toBe(200);
  });
});
