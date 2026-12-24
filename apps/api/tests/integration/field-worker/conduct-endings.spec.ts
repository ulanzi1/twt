// Story 13.6 (Task 1.4; AC5) — the two ENDING reasons `conduct` and `fraud_confirmed` through HTTP (decision `2026-12-24-628` QE7 A;
// the labels and the officer's judgement approved, `2026-12-24-630` Q6 A). Live DB, own-committing (each request commits); a fresh
// Pariwar per test; assertions by our own ids. What is pinned:
//   · terminate with each new reason from `active`, `suspended` and `pending_kyc` — 200, the row and the event carry the reason;
//   · suspend and move REFUSE them — 400 `request.validation` (a Zod enum failure on the act's own list), ⛔ event, ⛔ audit line;
//   · the undo (13.1f) and an allowed appeal restore such an ending exactly as any other (`-630` Q1 A: `-454` Q1 A "any ending");
//   · the returning-number line (13.1f AD11, `-454` Q3 A — `-630` Q3 A) SHOWS the reason to the registering officer (the 409's body).
// The refusal that follows on the re-submit (AC11) is `return-refusal.spec.ts`.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hasDatabase } from '../_setup.js';
import { createHarness, errOf, json, type Client, type Harness, type Json } from './_registration-harness.js';

const NAME = 'Conduct Distinctive-Surname';
const randomMobile = () => `+9198767${String(10000 + Math.floor(Math.random() * 89999)).padStart(5, '0')}`;
const NEW_REASONS = ['conduct', 'fraud_confirmed'] as const;

describe.skipIf(!hasDatabase)('Story 13.6 — ending a field worker for conduct or confirmed fraud (HTTP)', { timeout: 120_000 }, () => {
  let h: Harness;
  beforeAll(async () => {
    h = await createHarness();
  });
  afterAll(async () => {
    await h.cleanup();
  });

  const q = <T>(sql: string, params: unknown[]) => h.td.pool.query(sql, params).then((r) => r.rows as T[]);
  const istToday = async () => (await q<{ d: string }>("SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date::text AS d", []))[0]!.d;
  const version = async (id: string) => Number((await q<{ v: string }>('SELECT state_event_version::text AS v FROM field_workers WHERE field_worker_id = $1', [id]))[0]!.v);
  const row = (id: string) =>
    q<{ current_state: string; state_reason_code: string | null; ended_on: string | null }>(
      'SELECT current_state, state_reason_code, ended_on::text AS ended_on FROM field_workers WHERE field_worker_id = $1',
      [id],
    ).then((r) => r[0]!);
  const eventCount = async (id: string) => Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM events_log WHERE stream_id = $1', [id]))[0]!.n);
  const lastEvent = (id: string) =>
    q<{ event_type: string; payload: Json }>('SELECT event_type, payload FROM events_log WHERE stream_id = $1 ORDER BY event_version DESC LIMIT 1', [id]).then((r) => r[0]!);
  const lineCount = async (p: string, id: string) =>
    Number((await q<{ n: string }>('SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND resource_locator = $2', [p, `field_worker/${id}`]))[0]!.n);

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    pa2: { client: Client; userId: string };
    da: { client: Client; userId: string };
  }
  async function world(): Promise<World> {
    const p = h.freshPariwar();
    await h.listDistrict(p, 'Patna', 'Gaya');
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      pa2: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Ravi Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
    };
  }
  async function worker(w: World, o: { pending?: boolean; mobile?: string } = {}): Promise<string> {
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile: o.mobile ?? randomMobile(), district: 'Patna' });
    if (!o.pending) expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    return id;
  }

  it.each(NEW_REASONS)('`%s` ends an ACTIVE worker (a District Admin of the current district), a SUSPENDED one and a WAITING one: 200; the row, the event and its trigger carry the reason', async (reason) => {
    const w = await world();
    const today = await istToday();
    const active = await worker(w);
    const suspended = await worker(w);
    expect((await h.suspend(w.pa.client, w.p, suspended, { reason_code: 'under_review' })).statusCode).toBe(200);
    const waiting = await worker(w, { pending: true });
    for (const [id, by] of [[active, w.da.client], [suspended, w.pa.client], [waiting, w.pa.client]] as const) {
      const r = await h.terminate(by, w.p, id, { reason_code: reason, ended_on: today });
      expect(r.statusCode, r.body).toBe(200);
      expect(json(r)).toMatchObject({ field_worker_id: id, current_state: 'terminated', state_reason_code: reason, ended_on: today });
      expect(await row(id)).toEqual({ current_state: 'terminated', state_reason_code: reason, ended_on: today });
      const ev = await lastEvent(id);
      expect(ev.event_type).toBe('field_worker.terminated');
      expect(ev.payload).toMatchObject({ reason_code: reason, ended_on: today, trigger: `field_worker.terminate:${reason}` });
    }
  });

  it('suspend and move REFUSE `conduct` / `fraud_confirmed` — 400 request.validation, ⛔ event, ⛔ audit line; CONTROL: the same worker suspended `under_review` writes one', async () => {
    const w = await world();
    const id = await worker(w);
    for (const reason of NEW_REASONS) {
      for (const send of [
        () => h.suspend(w.pa.client, w.p, id, { reason_code: reason }),
        () => h.move(w.pa.client, w.p, id, { from_district: 'Patna', to_district: 'Gaya', reason_code: reason }),
      ]) {
        const before = { events: await eventCount(id), lines: await lineCount(w.p, id) };
        const r = await send();
        expect(r.statusCode, r.body).toBe(400);
        expect(errOf(r).code).toBe('request.validation');
        expect(await eventCount(id)).toBe(before.events);
        expect(await lineCount(w.p, id)).toBe(before.lines);
      }
    }
    const before = await lineCount(w.p, id);
    expect((await h.suspend(w.pa.client, w.p, id, { reason_code: 'under_review' })).statusCode).toBe(200);
    expect(await lineCount(w.p, id)).toBe(before + 1);
  });

  it.each(NEW_REASONS)('a `%s` ending is UNDONE by a Pariwar Admin exactly as any other (`-630` Q1 A): 200, the worker active, reason and ended_on cleared', async (reason) => {
    const w = await world();
    const id = await worker(w);
    expect((await h.terminate(w.da.client, w.p, id, { reason_code: reason, ended_on: await istToday() })).statusCode).toBe(200);
    const v = await version(id);
    const r = await h.undoEnding(w.pa.client, w.p, id, v);
    expect(r.statusCode, r.body).toBe(200);
    expect(json(r)).toEqual({ field_worker_id: id, district: 'Patna', current_state: 'active', state_reason_code: null, ended_on: null, state_event_version: v + 1 });
    expect((await lastEvent(id)).payload).toMatchObject({ cause: 'mistake', undone_ending_version: v });
  });

  it.each(NEW_REASONS)('a `%s` ending is APPEALED and the appeal ALLOWED exactly as any other: the worker restored', async (reason) => {
    const w = await world();
    const id = await worker(w);
    expect((await h.terminate(w.da.client, w.p, id, { reason_code: reason, ended_on: await istToday() })).statusCode).toBe(200);
    const v = await version(id);
    const lodged = await h.lodgeAppeal(w.pa.client, w.p, id, { expected_ending_version: v, received_on: await istToday(), received_via: 'phone' });
    expect(lodged.statusCode, lodged.body).toBe(201);
    const allowed = await h.decideAppeal(w.pa2.client, w.p, String(json(lodged)['appeal_id']), { outcome: 'allowed', decided_on: await istToday() });
    expect(allowed.statusCode, allowed.body).toBe(200);
    expect(json(allowed)).toMatchObject({ appeal: { state: 'allowed' }, worker: { field_worker_id: id, current_state: 'active', ended_on: null } });
    expect((await row(id)).current_state).toBe('active');
  });

  it.each(NEW_REASONS)('the returning-number line SHOWS a `%s` ending to the registering officer (`-630` Q3 A): 409 number_previously_ended carrying the reason and the date', async (reason) => {
    const w = await world();
    const mobile = randomMobile();
    const id = await worker(w, { mobile });
    const today = await istToday();
    expect((await h.terminate(w.pa.client, w.p, id, { reason_code: reason, ended_on: today })).statusCode).toBe(200);
    const shown = await h.register(w.da.client, w.p, { name: NAME, mobile, district: 'Patna' });
    expect(shown.statusCode, shown.body).toBe(409);
    const err = JSON.parse(shown.body) as { error: { code: string; details?: Json } };
    expect(err.error.code).toBe('field_worker.number_previously_ended');
    expect(JSON.stringify(err.error)).toContain(`"reason_code":"${reason}"`);
    expect(JSON.stringify(err.error)).toContain(`"ended_on":"${today}"`);
    expect(JSON.stringify(err.error)).toContain(id);
    expect(shown.body).not.toContain(NAME);
  });
});
