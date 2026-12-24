// Story 13.6 (Task 1.7; AC11) — a person ended for `conduct` or `fraud_confirmed` in ANY Pariwar is ⛔ registered or approved, in ANY
// Pariwar, without a decision of the Trustee Panel (the Panel's `2026-12-24-630` Q2 B and `-631` *"(B) in every Pariwar"*; ⛔ override —
// `-628` QE15 A). Live DB, own-committing, two fresh Pariwars per test, random numbers (a shared database). What is pinned:
//   · the SAME Pariwar: the returning-number line (reason and date) FIRST, unchanged; the re-submit is refused — `link_to` too;
//   · ANOTHER Pariwar: the refusal is the ONLY answer — ⛔ the reason, the date, the Pariwar or the worker in the body (`-631`);
//   · the approval of a worker registered before the ending is refused;
//   · an ending UNDONE, or restored on appeal, is ⛔ caught; a neutral or `died` ending is ⛔ caught (CONTROLS);
//   · ONE `field_worker.return_refused` line per refusal, written before the answer; ⛔ worker, event, link or login-index row after it;
//   · the reasons the read binds are exactly `FIELD_WORKER_PANEL_RETURN_REASONS`, walked over EVERY ending reason.

import { encryption, fieldWorker } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { numberBarredByPanelReturnReason, workerNumberBarredByPanelReturnReason } from '../../../src/modules/auth/field-worker/field-worker-auth.repo.js';
import { hasDatabase } from '../_setup.js';
import { createHarness, errOf, json, type Client, type Harness, type Json } from './_registration-harness.js';

const NAME = 'Returning Distinctive-Surname';
const CODE = 'field_worker.return_needs_panel_decision';
const COPY = 'This person cannot be taken on as a field worker without a decision of the Trustee Panel.';
const randomMobile = () => `+9198768${String(10000 + Math.floor(Math.random() * 89999)).padStart(5, '0')}`;

describe.skipIf(!hasDatabase)('Story 13.6 AC11 — a worker ended for conduct or fraud is taken on again only by the Panel (HTTP)', { timeout: 120_000 }, () => {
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
  const loginHash = (m: string) => encryption.fieldWorkerLoginIndex(encryption.normalizeMobile(m) as string, h.deps.encryption);
  const refusedLines = async (p: string) =>
    Number((await q<{ n: string }>("SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.return_refused'", [p]))[0]!.n);
  /** Everything a registration writes, counted for one Pariwar: workers, their events, their login-index rows. */
  const footprint = async (p: string) =>
    (
      await q<{ w: string; e: string; i: string }>(
        `SELECT (SELECT count(*) FROM field_workers WHERE pariwar_id = $1)::text AS w,
                (SELECT count(*) FROM events_log WHERE pariwar_id = $1 AND event_type LIKE 'field_worker.%')::text AS e,
                (SELECT count(*) FROM field_worker_login_index WHERE pariwar_id = $1)::text AS i`,
        [p],
      )
    )[0]!;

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
  async function endedFor(w: World, mobile: string, reason: string): Promise<string> {
    const id = await h.registered(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna' });
    expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
    const r = await h.terminate(w.da.client, w.p, id, { reason_code: reason, ended_on: await istToday() });
    expect(r.statusCode, r.body).toBe(200);
    return id;
  }
  function expectRefusal(r: { statusCode: number; body: string }): void {
    expect(r.statusCode, r.body).toBe(409);
    expect(errOf(r)).toMatchObject({ code: CODE, message: COPY });
  }

  it.each(['conduct', 'fraud_confirmed'])('the SAME Pariwar, `%s`: the returning-number line FIRST (reason + date), then the re-submit REFUSED — and with `link_to` too; one line per refusal, nothing written', async (reason) => {
    const w = await world();
    const mobile = randomMobile();
    const ended = await endedFor(w, mobile, reason);
    const shown = await h.register(w.da.client, w.p, { name: NAME, mobile, district: 'Patna' });
    expect(shown.statusCode, shown.body).toBe(409);
    expect(errOf(shown).code).toBe('field_worker.number_previously_ended');
    expect(shown.body).toContain(`"reason_code":"${reason}"`);
    const before = { lines: await refusedLines(w.p), footprint: await footprint(w.p) };
    expectRefusal(await h.register(w.da.client, w.p, { name: NAME, mobile, district: 'Patna', previous_endings_seen: true }));
    expectRefusal(await h.register(w.pa.client, w.p, { name: NAME, mobile, district: 'Patna', previous_endings_seen: true, link_to: ended }));
    expect(await refusedLines(w.p)).toBe(before.lines + 2);
    expect(await footprint(w.p)).toEqual(before.footprint);
    const line = (await q<Json>("SELECT actor_id, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.return_refused' ORDER BY seq", [w.p]))[0]!;
    expect(line).toEqual({ actor_id: w.da.userId, actor_role: 'district_admin', resource_locator: 'field_worker_registration' });
  });

  it.each(['conduct', 'fraud_confirmed'])('ANOTHER Pariwar, `%s`: the refusal is the ONLY answer — ⛔ the reason, the date, the Pariwar or the worker in the body; nothing written in either Pariwar', async (reason) => {
    const a = await world();
    const b = await world();
    const mobile = randomMobile();
    const ended = await endedFor(a, mobile, reason);
    const today = await istToday();
    const before = { a: await footprint(a.p), b: await footprint(b.p), linesA: await refusedLines(a.p), linesB: await refusedLines(b.p) };
    const r = await h.register(b.pa.client, b.p, { name: NAME, mobile, district: 'Patna' });
    expectRefusal(r);
    for (const secret of [reason, today, a.p, ended, NAME, 'previous_endings']) expect(r.body, secret).not.toContain(secret);
    expect(Object.keys(JSON.parse(r.body) as Json)).toEqual(['error']);
    expect(await footprint(a.p)).toEqual(before.a);
    expect(await footprint(b.p)).toEqual(before.b);
    expect(await refusedLines(b.p)).toBe(before.linesB + 1);
    expect(await refusedLines(a.p)).toBe(before.linesA); // ⛔ a line in the other Pariwar either
  });

  it('the APPROVAL of a worker registered BEFORE the ending is refused (in another Pariwar): 409, the worker stays waiting, ⛔ event; CONTROL: an unrelated waiting worker is approved', async () => {
    const a = await world();
    const b = await world();
    const mobile = randomMobile();
    const pending = await h.registered(b.pa.client, b.p, { name: NAME, mobile, district: 'Patna' });
    // Registered while the number was clean; then the worker in A is ended for fraud.
    const inA = await h.registered(a.pa.client, a.p, { name: NAME, mobile, district: 'Patna' });
    // ⚠ the number is now held by a waiting worker in B too — "one live worker per mobile per Pariwar" only, so A may register it.
    expect((await h.approve(a.pa.client, a.p, inA)).statusCode).toBe(200);
    expect((await h.terminate(a.pa.client, a.p, inA, { reason_code: 'fraud_confirmed', ended_on: await istToday() })).statusCode).toBe(200);
    const before = { events: await footprint(b.p), lines: await refusedLines(b.p) };
    const r = await h.approve(b.pa.client, b.p, pending);
    expectRefusal(r);
    expect((await q<{ s: string }>('SELECT current_state AS s FROM field_workers WHERE field_worker_id = $1', [pending]))[0]!.s).toBe('pending_kyc');
    expect(await footprint(b.p)).toEqual(before.events);
    expect(await refusedLines(b.p)).toBe(before.lines + 1);
    const line = (await q<Json>("SELECT resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'field_worker.return_refused'", [b.p]))[0]!;
    expect(line['resource_locator']).toBe(`field_worker/${pending}`);
    // CONTROL — another waiting worker in B, a clean number: approved.
    const clean = await h.registered(b.pa.client, b.p, { name: NAME, mobile: randomMobile(), district: 'Patna' });
    expect((await h.approve(b.pa.client, b.p, clean)).statusCode).toBe(200);
  });

  it('an ending UNDONE, and one restored on an ALLOWED appeal, are ⛔ caught (the Panel’s "restored"): the number is registered again in another Pariwar', async () => {
    const a = await world();
    const b = await world();
    const undone = randomMobile();
    const id1 = await endedFor(a, undone, 'conduct');
    expect((await h.undoEnding(a.pa.client, a.p, id1, await version(id1))).statusCode).toBe(200);
    expect((await h.terminate(a.pa.client, a.p, id1, { reason_code: 'left_voluntarily', ended_on: await istToday(), expected_state_event_version: await version(id1) })).statusCode).toBe(200);
    const appealed = randomMobile();
    const id2 = await endedFor(a, appealed, 'fraud_confirmed');
    const lodged = await h.lodgeAppeal(a.pa.client, a.p, id2, { expected_ending_version: await version(id2), received_on: await istToday(), received_via: 'phone' });
    expect(lodged.statusCode, lodged.body).toBe(201);
    expect((await h.decideAppeal(a.pa2.client, a.p, String(json(lodged)['appeal_id']), { outcome: 'allowed', decided_on: await istToday() })).statusCode).toBe(200);
    for (const mobile of [undone, appealed]) {
      expect(await numberBarredByPanelReturnReason(h.deps.servicePool, await loginHash(mobile))).toBe(false);
    }
    // `undone` is now ended `left_voluntarily` in A (a neutral reason); `appealed` is ACTIVE in A — "one number, one Pariwar" does not
    // stop B registering a number held in A (13.1 is per Pariwar), so each is registered in B.
    for (const mobile of [undone, appealed]) {
      const r = await h.register(b.pa.client, b.p, { name: NAME, mobile, district: 'Patna' });
      expect(r.statusCode, r.body).toBe(201);
    }
  });

  it('CONTROL — a `left_voluntarily`, `inactive`, `registered_in_error` or `died` ending is ⛔ caught: registered in another Pariwar, ⛔ refusal line', async () => {
    const a = await world();
    const b = await world();
    for (const reason of ['left_voluntarily', 'inactive', 'registered_in_error', 'died']) {
      const mobile = randomMobile();
      await endedFor(a, mobile, reason);
      const r = await h.register(b.pa.client, b.p, { name: NAME, mobile, district: 'Patna' });
      expect(r.statusCode, `${reason}: ${r.body}`).toBe(201);
    }
    expect(await refusedLines(b.p)).toBe(0);
  });

  it('the reasons the read binds are EXACTLY FIELD_WORKER_PANEL_RETURN_REASONS — walked over every ending reason, both forms of the read', async () => {
    const a = await world();
    const b = await world();
    for (const reason of fieldWorker.FIELD_WORKER_TERMINATE_REASONS) {
      const mobile = randomMobile();
      // A waiting worker in B FIRST (the number is clean), then the ending in A.
      const pending = await h.registered(b.pa.client, b.p, { name: NAME, mobile, district: 'Patna' });
      await endedFor(a, mobile, reason);
      const barred = (fieldWorker.FIELD_WORKER_PANEL_RETURN_REASONS as readonly string[]).includes(reason);
      expect(await numberBarredByPanelReturnReason(h.deps.servicePool, await loginHash(mobile)), reason).toBe(barred);
      expect(await workerNumberBarredByPanelReturnReason(h.deps.servicePool, b.p, pending), reason).toBe(barred);
    }
    expect(fieldWorker.FIELD_WORKER_PANEL_RETURN_REASONS).toEqual(['conduct', 'fraud_confirmed']);
    // A stranger's number, and the pending worker's own row alone, are never barred.
    expect(await numberBarredByPanelReturnReason(h.deps.servicePool, await loginHash(randomMobile()))).toBe(false);
  });
});
