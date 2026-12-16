// Disaster-window admin surface — E2E (Story 14.1, Task 8 + Task 3's audit legs; AC2, AC3, DL4–DL8, N4, N8; Story 14.1a AC5, AC6, AC11).
//
// ⭐ Story 14.1a (PQ4 B — Decision `-595` item 5; `-597`; author-commit `-598`): the Trustee Panel RECORDS its decision (two
// `trustee_panel` accounts — one records, another confirms: DL2 "D-two"); two `pariwar_admin` accounts carry it out and end it
// (DL11 A). So every leg here uses FOUR accounts (Alice + Bob the carriers, Tara + Tilak the trustees); a `super_admin` holds both keys
// (derived) and is the REFUSED control (409 — it holds no grant of either role at the Pariwar). The 14.1 legs that asserted "a
// pariwar_admin ⇒ 403" INVERT (the 403 subject moves to a pariwar_admin on the RECORD routes and a trustee on the WINDOW routes); the
// one-holder `/end` is GONE (404) — every end is `end-proposals` + its confirm.
// Every 401/403/404 leg sends a VALID body (a Zod 400 would answer first — footgun #67 (g)). Chain lines are counted in
// `audit_log_entries` by THIS actor. The failed-write legs inject the failure through a scope tx whose `insert` throws (a Proxy over
// the real drizzle tx) — the pre-checks run for real and pass, the INSERT inside the wrapper fails — ⛔ test DDL on a shared table.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../src/context.js';
import * as service from '../../src/modules/auth/admin/admin-auth.service.js';
import { createDisasterWindowHandlers } from '../../src/modules/disaster-window/handlers.js';
import { closeScopeTx, openScopeTx } from '../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type CapturingStepUpDelivery, type TestDeps } from './_setup.js';
import { FakeWebAuthnProvider } from './_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
type Account = { client: Client; userId: string };

const base = (p: string) => `/api/v1/p/${p}/admin/disaster-windows`;
const decisions = (p: string) => `/api/v1/p/${p}/admin/disaster-decisions`;
const PROPOSAL = {
  disaster_label: 'Flood, test district',
  expected_duration_months: 3,
  monthly_claim_cap: 2,
  reason: 'Many members died in the flood this week.',
};
const proposal = (decisionId: string, over: object = {}) => ({ ...PROPOSAL, decision_id: decisionId, ...over });
const DAY = 24 * 60 * 60 * 1000;
const decisionBody = (over: object = {}) => ({
  decision_ref: `Panel minute ${randomUUID().slice(0, 8)}`,
  max_monthly_claim_cap: 10,
  valid_from: new Date(Date.now() - 60_000).toISOString(),
  valid_until: new Date(Date.now() + 200 * DAY).toISOString(),
  summary: 'The Panel decided to pace collections after the flood.',
  ...over,
});
const REASON = { reason: 'The flood waters have gone down.' };
const code = (r: { json: () => unknown }) => (r.json() as { error: { code: string } }).error.code;

describe.skipIf(!hasDatabase)('Story 14.1 / 14.1a — the disaster-window admin surface (E2E)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let stepUp: CapturingStepUpDelivery;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    stepUp = td.adminStepUpDelivery;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    const c = await td.pool.connect();
    try {
      if (createdUserIds.length > 0) {
        // The rows these actors wrote are COMMITTED (the API commits) — delete them (order: end proposals, signatures, windows, then the
        // decisions the windows rest on), or each run leaves active windows behind and the global-holder read (capped at 500, ordered by
        // pariwar_id) eventually drops the ones a leg asserts on.
        const w = await c.query<{ window_id: string }>(
          `SELECT DISTINCT window_id FROM pariwar_disaster_window_signatures WHERE signer_actor_id = ANY($1)`,
          [createdUserIds],
        );
        const ids = w.rows.map((r) => r.window_id);
        if (ids.length > 0) {
          await c.query(`DELETE FROM pariwar_disaster_window_end_proposals WHERE window_id = ANY($1)`, [ids]);
          await c.query(`DELETE FROM pariwar_disaster_window_signatures WHERE window_id = ANY($1)`, [ids]);
          // The windows in ONE statement (the `superseded_by` self-FK is checked at the END of the statement).
          await c.query(`DELETE FROM pariwar_disaster_windows WHERE window_id = ANY($1)`, [ids]);
        }
        await c.query(`DELETE FROM pariwar_disaster_decisions WHERE recorded_by_actor_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
      await td.pool.end();
    }
  });

  async function authenticate(displayName = 'Admin Name'): Promise<Account> {
    const email = `dw-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password, displayName });
    createdUserIds.push(userId);
    const client = makeClient(app);
    fakeWebauthn.nextRegistration = {
      verified: true,
      credential: { id: `cred-${userId}`, publicKey: Buffer.from(userId).toString('base64url'), counter: 0 },
    };
    const credentialId = fakeWebauthn.nextRegistration.credential!.id;
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'browser' }, enrollmentToken: token } });
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, role: string, pariwarId: string): Promise<void> {
    await td.pool.query(
      role === 'super_admin'
        ? `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'super_admin', 'global', NULL)`
        : `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2::uuid, $3, 'pariwar', $2::text)`,
      role === 'super_admin' ? [userId, pariwarId] : [userId, pariwarId, role],
    );
  }

  /** An account holding `role` in each of `pariwars` (a super_admin's GLOBAL grant is homed per Pariwar for scope resolution). */
  async function account(role: 'super_admin' | 'pariwar_admin' | 'trustee_panel', name: string, ...pariwars: string[]): Promise<Account> {
    const a = await authenticate(name);
    for (const p of pariwars) await grant(a.userId, role, p);
    return a;
  }
  const carrier = (name: string, ...p: string[]) => account('pariwar_admin', name, ...p);
  const trustee = (name: string, ...p: string[]) => account('trustee_panel', name, ...p);

  async function elevate(client: Client): Promise<void> {
    const req = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext: 'disaster_window_declare' } });
    expect(req.statusCode).toBe(200);
    const ver = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: stepUp.last?.code as string } });
    expect(ver.statusCode).toBe(200);
  }

  async function auditCount(actorId: string, action: string): Promise<number> {
    const r = await td.pool.query<{ n: string }>(`SELECT count(*)::text AS n FROM audit_log_entries WHERE actor_id = $1 AND action = $2`, [actorId, action]);
    return Number(r.rows[0]?.n ?? '0');
  }

  async function post(client: Client, url: string, payload: object = {}) {
    await elevate(client);
    return client.inject({ method: 'POST', url, payload });
  }

  /** The four accounts of a Pariwar: two carriers, two trustees. */
  async function cast(...pariwars: string[]) {
    return {
      alice: await carrier('Alice Admin', ...pariwars),
      bob: await carrier('Bob Admin', ...pariwars),
      tara: await trustee('Tara Trustee', ...pariwars),
      tilak: await trustee('Tilak Trustee', ...pariwars),
    };
  }

  /** A LIVE decision at `p`: recorded by `recorder`, confirmed by `confirmer` (DL2 D-two). */
  async function liveDecision(p: string, recorder: Account, confirmer: Account, over: object = {}): Promise<string> {
    const rec = await post(recorder.client, decisions(p), decisionBody(over));
    expect(rec.statusCode).toBe(200);
    const id = (rec.json() as { decision_id: string }).decision_id;
    expect((await post(confirmer.client, `${decisions(p)}/${id}/confirm`)).statusCode).toBe(200);
    return id;
  }

  /** A fresh live decision, proposed by `a` and confirmed by `b` ⇒ the window id. */
  async function declare(p: string, c: Awaited<ReturnType<typeof cast>>, over: object = {}): Promise<string> {
    const d = await liveDecision(p, c.tara, c.tilak);
    const w = await post(c.alice.client, base(p), proposal(d, over));
    expect(w.statusCode).toBe(200);
    const id = (w.json() as { window_id: string }).window_id;
    expect((await post(c.bob.client, `${base(p)}/${id}/confirm`)).statusCode).toBe(200);
    return id;
  }

  it('DL2 D-two — a trustee records (pending), the SAME trustee cannot confirm (409, ⛔ chain line), ANOTHER confirms (live); a Pariwar Admin reads it as available', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const rec = await post(c.tara.client, decisions(p), decisionBody({ decision_ref: 'Minute 2026/14', max_monthly_claim_cap: 3 }));
    expect(rec.statusCode).toBe(200);
    const d = rec.json() as { decision_id: string; status: string; recorded_by_display: string };
    expect(d).toMatchObject({ status: 'pending', recorded_by_display: 'Tara Trustee' });
    expect(await auditCount(c.tara.userId, 'pariwar.disaster_decision.recorded')).toBe(1);

    const self = await post(c.tara.client, `${decisions(p)}/${d.decision_id}/confirm`);
    expect(self.statusCode).toBe(409);
    expect(code(self)).toBe('disaster_decision.self_confirm');
    expect(await auditCount(c.tara.userId, 'pariwar.disaster_decision.confirmed')).toBe(0);
    expect(await auditCount(c.tara.userId, 'pariwar.disaster_decision.confirmed_rolled_back')).toBe(0);

    // A window cannot rest on the PENDING decision.
    const early = await post(c.alice.client, base(p), proposal(d.decision_id));
    expect(early.statusCode).toBe(409);
    expect(code(early)).toBe('disaster_decision.not_live');
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.proposed')).toBe(0);

    const conf = await post(c.tilak.client, `${decisions(p)}/${d.decision_id}/confirm`);
    expect(conf.statusCode).toBe(200);
    expect(conf.json()).toMatchObject({ status: 'live', confirmed_by_display: 'Tilak Trustee' });

    const read = await c.alice.client.inject({ method: 'GET', url: `${decisions(p)}?limit=5` });
    expect(read.statusCode).toBe(200);
    expect(read.json()).toMatchObject({ items: [{ decision_id: d.decision_id, status: 'live' }], available_decision_ids: [d.decision_id], limit: 5 });
    // The Panel reads its own list too (either key admits the GET).
    // ⭐ SILENT: the Panel's account holds `disaster.record_decision`, ⛔ `disaster.declare`, and nothing was denied — so ⛔ an `authz.denied`
    // line for the key it did not need (13.1f's defect; the positive control is the neither-key 403 in the boundary leg below).
    const deniedBefore = td.auditSink.ofType('authz.denied').length;
    expect((await c.tara.client.inject({ method: 'GET', url: decisions(p) })).statusCode).toBe(200);
    // … and so is the windows history (the admin page requests both reads on every open and every focus refetch).
    expect((await c.tara.client.inject({ method: 'GET', url: base(p) })).statusCode).toBe(200);
    expect(td.auditSink.ofType('authz.denied')).toHaveLength(deniedBefore);
  });

  it('propose (Alice) on a live decision ⇒ pending; confirm by Alice ⇒ 409 same signer (⛔ chain line); by Bob ⇒ active; a cap above the decision ⇒ 409; the decision is then used', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const d = await liveDecision(p, c.tara, c.tilak, { max_monthly_claim_cap: 3 });
    const over = await post(c.alice.client, base(p), proposal(d, { monthly_claim_cap: 4 }));
    expect(over.statusCode).toBe(409);
    expect(code(over)).toBe('disaster_window.cap_exceeds_decision');

    const proposed = await post(c.alice.client, base(p), proposal(d));
    expect(proposed.statusCode).toBe(200);
    const w = proposed.json() as { window_id: string; status: string; decision_id: string; signatures: { role: string; signer_display: string }[] };
    expect(w).toMatchObject({ status: 'pending', decision_id: d });
    expect(w.signatures).toEqual([expect.objectContaining({ role: 'proposer', signer_display: 'Alice Admin' })]);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.proposed')).toBe(1);

    const same = await post(c.alice.client, `${base(p)}/${w.window_id}/confirm`);
    expect(same.statusCode).toBe(409);
    expect(code(same)).toBe('disaster_window.same_signer');
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.confirmed')).toBe(0);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.confirmed_rolled_back')).toBe(0);

    const confirmed = await post(c.bob.client, `${base(p)}/${w.window_id}/confirm`);
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json()).toMatchObject({ status: 'active', signatures: [{ role: 'proposer' }, { role: 'confirmer' }] });
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.confirmed')).toBe(1);

    const list = await c.alice.client.inject({ method: 'GET', url: `${base(p)}?limit=5` });
    expect(list.json()).toMatchObject({ items: [{ window_id: w.window_id, status: 'active' }], limit: 5 });
    const again = await post(c.alice.client, base(p), proposal(d));
    expect(code(again)).toBe('disaster_window.decision_already_used');
  });

  it('N3 / DL11 A / DL2 — a trustee who recorded cannot sign (409); a super_admin can neither sign nor record (409, ⛔ chain line); a revoked decision is ⛔ live', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const sa = await account('super_admin', 'Super Admin', p);
    const d = await liveDecision(p, c.tara, c.tilak);
    // Tara also holds pariwar_admin — still refused on her own decision.
    await grant(c.tara.userId, 'pariwar_admin', p);
    const rec = await post(c.tara.client, base(p), proposal(d));
    expect(rec.statusCode).toBe(409);
    expect(code(rec)).toBe('disaster_window.recorder_cannot_sign');
    const saSign = await post(sa.client, base(p), proposal(d));
    expect(saSign.statusCode).toBe(409);
    expect(code(saSign)).toBe('disaster_window.not_pariwar_admin');
    const saRecord = await post(sa.client, decisions(p), decisionBody());
    expect(saRecord.statusCode).toBe(409);
    expect(code(saRecord)).toBe('disaster_decision.not_trustee');
    expect(await auditCount(sa.userId, 'pariwar.disaster_window.proposed')).toBe(0);
    expect(await auditCount(sa.userId, 'pariwar.disaster_decision.recorded')).toBe(0);
    // Revoke (ONE trustee) — the next propose is refused.
    const rv = await post(c.tilak.client, `${decisions(p)}/${d}/revoke`, { reason: 'The Panel lifted its decision.' });
    expect(rv.statusCode).toBe(200);
    expect(rv.json()).toMatchObject({ status: 'revoked', revoked_by_display: 'Tilak Trustee' });
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.revoked')).toBe(1);
    expect(code(await post(c.alice.client, base(p), proposal(d)))).toBe('disaster_decision.not_live');
  });

  it('writes need step-up (403 step_up_required); a pariwar_admin ⇒ 403 on the RECORD route; a trustee ⇒ 403 on the WINDOW route; ⛔ session ⇒ 401', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const d = await liveDecision(p, c.tara, c.tilak);
    const noStepUp = await c.alice.client.inject({ method: 'POST', url: base(p), payload: proposal(d) });
    expect(noStepUp.statusCode).toBe(403);
    expect(code(noStepUp)).toMatch(/step_up/);
    const paRecords = await post(c.alice.client, decisions(p), decisionBody());
    expect(paRecords.statusCode).toBe(403);
    expect(code(paRecords)).not.toMatch(/step_up/);
    const tSigns = await post(c.tara.client, base(p), proposal(d));
    expect(tSigns.statusCode).toBe(403);
    const unauth = await makeClient(app).inject({ method: 'POST', url: decisions(p), payload: decisionBody() });
    expect(unauth.statusCode).toBe(401);
  });

  it('range rules are refused by the handler (400 disaster_window.invalid / disaster_decision.invalid, ⛔ chain line); a second proposal ⇒ 409 pending_exists; a duplicate Panel reference ⇒ 409', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const d = await liveDecision(p, c.tara, c.tilak, { decision_ref: 'Minute A' });
    const bad = await post(c.alice.client, base(p), proposal(d, { monthly_claim_cap: 0 }));
    expect(bad.statusCode).toBe(400);
    expect(code(bad)).toBe('disaster_window.invalid');
    const badId = await post(c.alice.client, base(p), proposal('not-a-uuid'));
    expect(badId.statusCode).toBe(400);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.proposed')).toBe(0);
    for (const over of [{ max_monthly_claim_cap: 501 }, { valid_until: 'not a date' }, { summary: 'short' }, { valid_until: new Date(Date.now() + 500 * DAY).toISOString() }]) {
      const r = await post(c.tara.client, decisions(p), decisionBody(over));
      expect(r.statusCode, JSON.stringify(over)).toBe(400);
      expect(code(r)).toBe('disaster_decision.invalid');
    }
    const dup = await post(c.tara.client, decisions(p), decisionBody({ decision_ref: 'Minute A' }));
    expect(dup.statusCode).toBe(409);
    expect(code(dup)).toBe('disaster_decision.duplicate_ref');
    expect(await auditCount(c.tara.userId, 'pariwar.disaster_decision.recorded')).toBe(1);
    expect((await post(c.alice.client, base(p), proposal(d))).statusCode).toBe(200);
    const d2 = await liveDecision(p, c.tara, c.tilak);
    const again = await post(c.alice.client, base(p), proposal(d2));
    expect(again.statusCode).toBe(409);
    expect(code(again)).toBe('disaster_window.pending_exists');
  });

  it('a stale proposal ⇒ 409 proposal_stale; withdraw ⇒ withdrawn; ⭐ the TWO-ACCOUNT END: propose (Alice) ⇒ still active, Alice confirms ⇒ 409, Bob confirms ⇒ ended; the old /end ⇒ 404', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w1 = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    await td.pool.query(`UPDATE pariwar_disaster_windows SET proposed_at = proposed_at - interval '8 days' WHERE window_id = $1`, [w1.window_id]);
    const stale = await post(c.bob.client, `${base(p)}/${w1.window_id}/confirm`);
    expect(stale.statusCode).toBe(409);
    expect(code(stale)).toBe('disaster_window.proposal_stale');

    const w2 = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    const endPending = await post(c.bob.client, `${base(p)}/${w2.window_id}/end-proposals`, REASON);
    expect(endPending.statusCode).toBe(409);
    expect(code(endPending)).toBe('disaster_window.not_active');
    const wd = await post(c.bob.client, `${base(p)}/${w2.window_id}/withdraw`);
    expect(wd.statusCode).toBe(200);
    expect(wd.json()).toMatchObject({ status: 'withdrawn', withdraw_reason: 'withdrawn' });

    const w3 = await declare(p, c);
    // DL8 A — the one-holder end is GONE.
    const old = await post(c.alice.client, `${base(p)}/${w3}/end`, REASON);
    expect(old.statusCode).toBe(404);
    const pe = await post(c.alice.client, `${base(p)}/${w3}/end-proposals`, REASON);
    expect(pe.statusCode).toBe(200);
    const pending = pe.json() as { status: string; end_proposal: { proposal_id: string; status: string; proposed_by_display: string } };
    expect(pending.status).toBe('active'); // ⭐ still pacing until the second account
    expect(pending.end_proposal).toMatchObject({ status: 'open', proposed_by_display: 'Alice Admin' });
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.end_proposed')).toBe(1);
    const pid = pending.end_proposal.proposal_id;
    const self = await post(c.alice.client, `${base(p)}/end-proposals/${pid}/confirm`);
    expect(self.statusCode).toBe(409);
    expect(code(self)).toBe('disaster_window.end_same_signer');
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.end_confirmed')).toBe(0);
    const ended = await post(c.bob.client, `${base(p)}/end-proposals/${pid}/confirm`);
    expect(ended.statusCode).toBe(200);
    expect(ended.json()).toMatchObject({
      status: 'ended',
      end_reason: 'ended_early',
      end_note: REASON.reason,
      end_proposal: { status: 'confirmed', proposed_by_display: 'Alice Admin', confirmed_by_display: 'Bob Admin' },
    });
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_confirmed')).toBe(1);
    const twice = await post(c.alice.client, `${base(p)}/${w3}/end-proposals`, REASON);
    expect(twice.statusCode).toBe(409);
    expect(code(twice)).toBe('disaster_window.already_ended');
    const ev = await td.pool.query(`SELECT payload FROM events_log WHERE stream_id = $1 AND event_type = 'disaster.ended'`, [w3]);
    expect(ev.rows.map((r) => r.payload)).toEqual([expect.objectContaining({ ended_by: c.bob.userId, end_proposed_by: c.alice.userId })]);
  });

  it('an end proposal can be withdrawn by the proposer or another carrier (⛔ a trustee — 403); withdrawn it cannot be confirmed', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w = await declare(p, c);
    const pid = ((await post(c.alice.client, `${base(p)}/${w}/end-proposals`, REASON)).json() as { end_proposal: { proposal_id: string } }).end_proposal.proposal_id;
    expect((await post(c.tara.client, `${base(p)}/end-proposals/${pid}/withdraw`)).statusCode).toBe(403);
    const wd = await post(c.bob.client, `${base(p)}/end-proposals/${pid}/withdraw`);
    expect(wd.statusCode).toBe(200);
    expect(wd.json()).toMatchObject({ status: 'active', end_proposal: null });
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_withdrawn')).toBe(1);
    const late = await post(c.bob.client, `${base(p)}/end-proposals/${pid}/confirm`);
    expect(code(late)).toBe('disaster_window.end_not_open');
  });

  it('N8 — an id of ANOTHER Pariwar ⇒ 404 (⛔ 403) on every new route: window confirm / withdraw / end-proposals, end-proposal confirm / withdraw, decision confirm / withdraw / revoke', async () => {
    const p = randomUUID();
    const other = randomUUID();
    const c = await cast(p, other);
    const w = await declare(p, c);
    const pid = ((await post(c.alice.client, `${base(p)}/${w}/end-proposals`, REASON)).json() as { end_proposal: { proposal_id: string } }).end_proposal.proposal_id;
    const pend = ((await post(c.tara.client, decisions(p), decisionBody())).json() as { decision_id: string }).decision_id;
    const pendingWindow = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    const legs: [Account, string, object, string][] = [
      [c.bob, `${base(other)}/${pendingWindow.window_id}/confirm`, {}, 'disaster_window.not_found'],
      [c.bob, `${base(other)}/${pendingWindow.window_id}/withdraw`, {}, 'disaster_window.not_found'],
      [c.bob, `${base(other)}/${w}/end-proposals`, REASON, 'disaster_window.not_found'],
      [c.bob, `${base(other)}/end-proposals/${pid}/confirm`, {}, 'disaster_window.end_proposal_not_found'],
      [c.bob, `${base(other)}/end-proposals/${pid}/withdraw`, {}, 'disaster_window.end_proposal_not_found'],
      [c.tilak, `${decisions(other)}/${pend}/confirm`, {}, 'disaster_decision.not_found'],
      [c.tilak, `${decisions(other)}/${pend}/withdraw`, {}, 'disaster_decision.not_found'],
      [c.tilak, `${decisions(other)}/${pend}/revoke`, { reason: 'The Panel lifted its decision.' }, 'disaster_decision.not_found'],
    ];
    for (const [who, url, payload, expected] of legs) {
      const res = await post(who.client, url, payload);
      expect(res.statusCode, url).toBe(404);
      expect(code(res), url).toBe(expected);
    }
  });

  it('⭐ AC5 RE-EXAMINE — the active read: a global holder sees every Pariwar; a pariwar_admin of P (now holding disaster.declare AND cycle.freeze) sees ONLY P; anyone else [] with ⛔ denial line', async () => {
    const p = randomUUID();
    const q = randomUUID();
    const cp = await cast(p);
    const cq = await cast(q);
    await declare(p, cp);
    await declare(q, cq);
    const sa = await account('super_admin', 'Super Admin', p, q);
    const all = (await sa.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' })).json() as { items: { pariwar_id: string }[] };
    expect(all.items.map((i) => i.pariwar_id)).toEqual(expect.arrayContaining([p, q]));

    const own = await cp.alice.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' });
    expect(own.statusCode).toBe(200);
    expect((own.json() as { items: { pariwar_id: string }[] }).items.map((i) => i.pariwar_id)).toEqual([p]);

    const nobody = await authenticate('No Grants');
    td.auditSink.events.length = 0;
    const none = await nobody.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' });
    expect(none.statusCode).toBe(200);
    expect(none.json()).toEqual({ items: [], limit: 500, truncated: false });
    // ⭐ `authz.denied` lands in the AUDIT SINK in tests. A POSITIVE CONTROL: a route that DOES deny (the RECORD route, for a pariwar_admin)
    // writes one to the same sink.
    expect(td.auditSink.ofType('authz.denied')).toHaveLength(0);
    const denied = await post(cp.alice.client, decisions(p), decisionBody());
    expect(denied.statusCode).toBe(403);
    expect(td.auditSink.ofType('authz.denied').length).toBeGreaterThanOrEqual(1);
  });

  it('the active read SIGNALS a cut-off: with two windows in force, `limit=1` ⇒ `truncated: true` (and ⛔ for a holder who sees one)', async () => {
    const p = randomUUID();
    const q = randomUUID();
    const c = await cast(p, q);
    await declare(p, c);
    await declare(q, c);
    const sa = await account('super_admin', 'Super Admin', p, q);
    const cut = (await sa.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active?limit=1' })).json() as {
      items: unknown[];
      limit: number;
      truncated: boolean;
    };
    expect(cut).toMatchObject({ limit: 1, truncated: true });
    expect(cut.items).toHaveLength(1);
    const pa = await carrier('Pariwar Admin', p);
    const own = (await pa.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active?limit=1' })).json() as { items: unknown[]; truncated: boolean };
    expect(own.items).toHaveLength(1);
    expect(own.truncated).toBe(false);
  });

  it('the boundary on EVERY route (family 3): anon ⇒ 401 everywhere; a pariwar_admin ⇒ 403 on the decision WRITES; a trustee ⇒ 403 on the window writes (and reads the history and the decisions)', async () => {
    const p = randomUUID();
    const w = randomUUID();
    const anon = makeClient(app);
    const windowCalls: [string, string, object | undefined][] = [
      ['POST', `${base(p)}/${w}/confirm`, {}],
      ['POST', `${base(p)}/${w}/withdraw`, {}],
      ['POST', `${base(p)}/${w}/end-proposals`, REASON],
      ['POST', `${base(p)}/end-proposals/${w}/confirm`, {}],
      ['POST', `${base(p)}/end-proposals/${w}/withdraw`, {}],
    ];
    const decisionCalls: [string, string, object | undefined][] = [
      ['POST', decisions(p), decisionBody()],
      ['POST', `${decisions(p)}/${w}/confirm`, {}],
      ['POST', `${decisions(p)}/${w}/withdraw`, {}],
      ['POST', `${decisions(p)}/${w}/revoke`, { reason: 'The Panel lifted its decision.' }],
    ];
    for (const [method, url, payload] of [...windowCalls, ...decisionCalls, ['GET', base(p), undefined] as const, ['GET', decisions(p), undefined] as const, ['GET', '/api/v1/admin/disaster-windows/active', undefined] as const]) {
      const r = await anon.inject({ method: method as 'GET' | 'POST', url, ...(payload ? { payload } : {}) });
      expect(r.statusCode, `${method} ${url} (anon)`).toBe(401);
    }
    const pa = await carrier('Pariwar Admin', p);
    const t = await trustee('Tara Trustee', p);
    for (const [who, calls] of [[pa, decisionCalls], [t, windowCalls]] as const) {
      for (const [method, url, payload] of calls) {
        const r = method === 'POST' ? await post(who.client, url, payload) : await who.client.inject({ method: 'GET', url });
        expect(r.statusCode, `${method} ${url}`).toBe(403);
        expect(code(r), `${method} ${url}`).not.toMatch(/step_up/);
      }
    }
    // The history GET admits EITHER key (14.1a chunk 3, option A): a trustee reads it (200), a Pariwar Admin reads it (200).
    expect((await t.client.inject({ method: 'GET', url: base(p) })).statusCode).toBe(200);
    expect((await pa.client.inject({ method: 'GET', url: base(p) })).statusCode).toBe(200);
    // Cross-Pariwar: a carrier / trustee of P reading ANOTHER Pariwar's history or decisions ⇒ 404 (scope resolution, ⛔ a 200 or a 403).
    const q = randomUUID();
    for (const who of [pa, t]) {
      expect((await who.client.inject({ method: 'GET', url: base(q) })).statusCode, 'history of another Pariwar').toBe(404);
      expect((await who.client.inject({ method: 'GET', url: decisions(q) })).statusCode, 'decisions of another Pariwar').toBe(404);
    }
    // An account with NEITHER key at P (a grant of another role) ⇒ 403 on the decisions GET (the declare hook answers).
    const other = await account('pariwar_admin', 'Elsewhere Admin', randomUUID());
    await grant(other.userId, 'helpline_operator', p);
    const deniedBefore = td.auditSink.ofType('authz.denied').length;
    expect((await other.client.inject({ method: 'GET', url: decisions(p) })).statusCode).toBe(403);
    expect(td.auditSink.ofType('authz.denied').length, 'the positive control: a real denial DOES write a line').toBeGreaterThan(deniedBefore);
    const deniedMid = td.auditSink.ofType('authz.denied').length;
    expect((await other.client.inject({ method: 'GET', url: base(p) })).statusCode, 'neither key ⇒ 403 on the history too').toBe(403);
    expect(td.auditSink.ofType('authz.denied').length).toBeGreaterThan(deniedMid);
  });

  it('an UPPER-CASE :windowId works and the audit locator is the LOWER-CASE id (one window, one locator)', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    const upper = w.window_id.toUpperCase();
    expect(upper).not.toBe(w.window_id);
    expect((await post(c.bob.client, `${base(p)}/${upper}/confirm`)).statusCode).toBe(200);
    const loc = await td.pool.query<{ resource_locator: string }>(
      `SELECT resource_locator FROM audit_log_entries WHERE actor_id = $1 AND action = 'pariwar.disaster_window.confirmed'`,
      [c.bob.userId],
    );
    expect(loc.rows.map((r) => r.resource_locator)).toEqual([`pariwar/${p}/disaster-windows/${w.window_id}/confirm`]);
  });

  it('withdraw, propose-to-end and record FAIL CLOSED without a display name (409 display_name_missing, ⛔ chain line) — family 8', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w1 = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    await td.pool.query(`UPDATE users SET display_name = NULL WHERE id = $1`, [c.bob.userId]);
    const wd = await post(c.bob.client, `${base(p)}/${w1.window_id}/withdraw`);
    expect(wd.statusCode).toBe(409);
    expect(code(wd)).toBe('disaster_window.display_name_missing');
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.withdrawn')).toBe(0);
    await td.pool.query(`UPDATE users SET display_name = 'Bob Admin' WHERE id = $1`, [c.bob.userId]);
    expect((await post(c.bob.client, `${base(p)}/${w1.window_id}/withdraw`)).statusCode).toBe(200);
    const w2 = await declare(p, c);
    await td.pool.query(`UPDATE users SET display_name = NULL WHERE id = ANY($1)`, [[c.bob.userId, c.tara.userId]]);
    const en = await post(c.bob.client, `${base(p)}/${w2}/end-proposals`, REASON);
    expect(code(en)).toBe('disaster_window.display_name_missing');
    const rec = await post(c.tara.client, decisions(p), decisionBody());
    expect(code(rec)).toBe('disaster_window.display_name_missing');
    expect(await auditCount(c.tara.userId, 'pariwar.disaster_decision.recorded')).toBe(2); // the two live decisions above, ⛔ the refused one
  });

  it('family 12 (c) — an already-resolved window or decision REJECTS re-action: 409 not_pending, each with ⛔ a chain line; a supersede needs a NEW decision', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w = await declare(p, c);
    const carol = await carrier('Carol Admin', p);
    const again = await post(carol.client, `${base(p)}/${w}/confirm`);
    expect(code(again)).toBe('disaster_window.not_pending');
    const wd = await post(c.alice.client, `${base(p)}/${w}/withdraw`);
    expect(code(wd)).toBe('disaster_window.not_pending');
    const w2 = (await post(c.alice.client, base(p), proposal(await liveDecision(p, c.tara, c.tilak)))).json() as { window_id: string };
    expect((await post(c.alice.client, `${base(p)}/${w2.window_id}/withdraw`)).statusCode).toBe(200);
    expect(code(await post(c.alice.client, `${base(p)}/${w2.window_id}/withdraw`))).toBe('disaster_window.not_pending');
    // A decision already confirmed cannot be confirmed or withdrawn again.
    const d = await liveDecision(p, c.tara, c.tilak);
    expect(code(await post(c.tara.client, `${decisions(p)}/${d}/confirm`))).toBe('disaster_decision.not_pending');
    expect(code(await post(c.tara.client, `${decisions(p)}/${d}/withdraw`))).toBe('disaster_decision.not_pending');
    // A SUPERSEDE on that (fresh) decision — so the cleanup is exercised on a `superseded` row.
    const w3 = (await post(c.alice.client, base(p), proposal(d))).json() as { window_id: string };
    expect((await post(c.bob.client, `${base(p)}/${w3.window_id}/confirm`)).statusCode).toBe(200);
    const history = (await c.alice.client.inject({ method: 'GET', url: base(p) })).json() as { items: { window_id: string; end_reason: string | null }[] };
    expect(history.items.find((i) => i.window_id === w)?.end_reason).toBe('superseded');
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.withdrawn')).toBe(1);
    expect(await auditCount(carol.userId, 'pariwar.disaster_window.confirmed')).toBe(0);
  });

  /**
   * A scope tx on `p` whose FIRST `verb` statement ('insert' | 'update') RUNS for real and then FAILS — the pre-checks read for real and
   * pass, the write inside the wrapper executes, and only THEN does the act throw. What a leg proves, exactly: (1) the PROBE, run on the
   * SAME transaction after the failure and BEFORE the rollback, sees the write (so the failing statement was the target write, ⛔ some
   * earlier lock or stale-close statement); (2) after the rollback — done here by the harness, standing in for the multi-tenant hook, which
   * rolls back on a non-2xx — the row is absent / unchanged when read on ANOTHER connection (so the act wrote INSIDE the caller's scope
   * transaction: a write on any other connection would survive); (3) the intent and `_rolled_back` chain lines (written on the service
   * pool, outside that transaction) are both there. ⚠ Failing BEFORE the write proves none of this.
   */
  async function faultyScope(p: string, verb: 'insert' | 'update') {
    const scopeTx = await openScopeTx(deps, p);
    const injected = new Error(`injected ${verb} failure AFTER the write (test)`);
    let fired = false;
    type Fn = (...a: unknown[]) => unknown;
    const failing = (builder: object): object =>
      new Proxy(builder, {
        get(target, key) {
          const v = Reflect.get(target, key, target) as unknown;
          if (key === 'then' && typeof v === 'function') {
            // Awaiting the statement: it executes, then (once) the result is turned into the injected failure.
            return (res: Fn, rej: Fn) =>
              (v as Fn).call(target, (r: unknown) => (fired ? res(r) : ((fired = true), rej(injected))), rej);
          }
          if (typeof v !== 'function') return v;
          return (...args: unknown[]) => {
            const out = (v as Fn).apply(target, args);
            return out !== null && typeof out === 'object' && 'then' in out ? failing(out) : out;
          };
        },
      });
    const tx = new Proxy(scopeTx.tx, {
      get(target, key, receiver) {
        if (key === verb) return (...args: unknown[]) => failing((Reflect.get(target, key, target) as Fn).apply(target, args) as object);
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    return { scopeTx, faulty: { ...scopeTx, tx }, injected, wasFired: () => fired };
  }

  type Probe = (q: (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>) => Promise<void>;

  /**
   * Run `act` on a request whose `verb` statement fails AFTER it wrote; the act must reject with exactly the injected error, and `probe`
   * (run on the same transaction, before the rollback) must see the write.
   */
  async function failInside(
    p: string,
    verb: 'insert' | 'update',
    actorId: string,
    params: object,
    body: object,
    act: (h: ReturnType<typeof createDisasterWindowHandlers>, request: FastifyRequest) => Promise<unknown>,
    probe: Probe,
  ): Promise<void> {
    const { scopeTx, faulty, injected, wasFired } = await faultyScope(p, verb);
    const request = { scopeTx: faulty, requestContext: { actorId, traceId: null }, body, params, log: app.log } as unknown as FastifyRequest;
    try {
      await expect(act(createDisasterWindowHandlers(deps), request)).rejects.toBe(injected);
      expect(wasFired(), 'a `' + verb + '` statement ran before it failed').toBe(true);
      await probe(async (text, args = []) => (await scopeTx.client.query(text, args)).rows as Record<string, unknown>[]);
    } finally {
      await closeScopeTx(scopeTx, false);
    }
  }

  const rowCount = async (sqlText: string, params: unknown[]) => (await td.pool.query(sqlText, params)).rowCount;

  it('AC3 — a RECORD that fails AFTER its INSERT leaves ⛔ decision row and exactly the intent line + its `_rolled_back` line', async () => {
    const p = randomUUID();
    const t = await trustee('Fault Trustee', p);
    await failInside(p, 'insert', t.userId, { pariwarId: p }, decisionBody(), (h, r) => h.recordDecision(r), async (q) => {
      expect(await q('SELECT 1 FROM pariwar_disaster_decisions WHERE pariwar_id = $1', [p]), 'the decision exists INSIDE the failed transaction').toHaveLength(1);
    });
    expect(await auditCount(t.userId, 'pariwar.disaster_decision.recorded')).toBe(1);
    expect(await auditCount(t.userId, 'pariwar.disaster_decision.recorded_rolled_back')).toBe(1);
    expect(await rowCount(`SELECT 1 FROM pariwar_disaster_decisions WHERE pariwar_id = $1`, [p])).toBe(0);
  });

  it('AC3 — a PROPOSE that fails AFTER its INSERT (every pre-check passed — the decision live) leaves ⛔ window row and the intent + `_rolled_back` lines', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const d = await liveDecision(p, c.tara, c.tilak);
    await failInside(p, 'insert', c.alice.userId, { pariwarId: p }, proposal(d), (h, r) => h.propose(r), async (q) => {
      expect(await q('SELECT 1 FROM pariwar_disaster_windows WHERE pariwar_id = $1', [p]), 'the window exists INSIDE the failed transaction').toHaveLength(1);
    });
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.proposed')).toBe(1);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.proposed_rolled_back')).toBe(1);
    expect(await rowCount(`SELECT 1 FROM pariwar_disaster_windows WHERE pariwar_id = $1`, [p])).toBe(0);
  });

  it('AC3 / AC6 — CONFIRM, WITHDRAW and REVOKE of a decision that fail AFTER their UPDATE each leave the row UNCHANGED and the intent + `_rolled_back` lines', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const state = async (id: string) =>
      (await td.pool.query<{ confirmed_at: Date | null; withdrawn_at: Date | null; revoked_at: Date | null }>(
        `SELECT confirmed_at, withdrawn_at, revoked_at FROM pariwar_disaster_decisions WHERE decision_id = $1`,
        [id],
      )).rows[0];
    const pendingId = ((await post(c.tara.client, decisions(p), decisionBody())).json() as { decision_id: string }).decision_id;
    await failInside(p, 'update', c.tilak.userId, { pariwarId: p, decisionId: pendingId }, {}, (h, r) => h.confirmDecision(r), async (q) => {
      expect((await q('SELECT confirmed_at IS NOT NULL AS done FROM pariwar_disaster_decisions WHERE decision_id = $1', [pendingId]))[0]?.done, 'confirmed INSIDE the failed transaction').toBe(true);
    });
    expect(await state(pendingId)).toEqual({ confirmed_at: null, withdrawn_at: null, revoked_at: null });
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.confirmed')).toBe(1);
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.confirmed_rolled_back')).toBe(1);
    await failInside(p, 'update', c.tilak.userId, { pariwarId: p, decisionId: pendingId }, {}, (h, r) => h.withdrawDecision(r), async (q) => {
      expect((await q('SELECT withdrawn_at IS NOT NULL AS done FROM pariwar_disaster_decisions WHERE decision_id = $1', [pendingId]))[0]?.done, 'withdrawn INSIDE the failed transaction').toBe(true);
    });
    expect(await state(pendingId)).toEqual({ confirmed_at: null, withdrawn_at: null, revoked_at: null });
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.withdrawn')).toBe(1);
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.withdrawn_rolled_back')).toBe(1);
    const liveId = await liveDecision(p, c.tara, c.tilak);
    await failInside(p, 'update', c.tilak.userId, { pariwarId: p, decisionId: liveId }, { reason: 'The Panel lifted its decision.' }, (h, r) => h.revokeDecision(r), async (q) => {
      expect((await q('SELECT revoked_at IS NOT NULL AS done FROM pariwar_disaster_decisions WHERE decision_id = $1', [liveId]))[0]?.done, 'revoked INSIDE the failed transaction').toBe(true);
    });
    expect((await state(liveId))?.revoked_at).toBeNull();
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.revoked')).toBe(1);
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.revoked_rolled_back')).toBe(1);
  });

  it('AC3 / AC6 — PROPOSE-END (INSERT), CONFIRM-END and WITHDRAW-END (UPDATE) that fail AFTER their write leave the window and the proposal UNCHANGED and the intent + `_rolled_back` lines', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const w = await declare(p, c);
    await failInside(p, 'insert', c.alice.userId, { pariwarId: p, windowId: w }, REASON, (h, r) => h.proposeEnd(r), async (q) => {
      expect(await q('SELECT 1 FROM pariwar_disaster_window_end_proposals WHERE window_id = $1', [w]), 'the proposal exists INSIDE the failed transaction').toHaveLength(1);
    });
    expect(await rowCount(`SELECT 1 FROM pariwar_disaster_window_end_proposals WHERE window_id = $1`, [w])).toBe(0);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.end_proposed')).toBe(1);
    expect(await auditCount(c.alice.userId, 'pariwar.disaster_window.end_proposed_rolled_back')).toBe(1);
    const pid = ((await post(c.alice.client, `${base(p)}/${w}/end-proposals`, REASON)).json() as { end_proposal: { proposal_id: string } }).end_proposal.proposal_id;
    const proposalState = async () =>
      (await td.pool.query<{ confirmed_at: Date | null; withdrawn_at: Date | null; ended_at: Date | null }>(
        `SELECT p.confirmed_at, p.withdrawn_at, w.ended_at FROM pariwar_disaster_window_end_proposals p JOIN pariwar_disaster_windows w ON w.window_id = p.window_id WHERE p.proposal_id = $1`,
        [pid],
      )).rows[0];
    await failInside(p, 'update', c.bob.userId, { pariwarId: p, proposalId: pid }, {}, (h, r) => h.confirmEnd(r), async (q) => {
      expect((await q('SELECT confirmed_at IS NOT NULL AS done FROM pariwar_disaster_window_end_proposals WHERE proposal_id = $1', [pid]))[0]?.done, 'the end confirmed INSIDE the failed transaction').toBe(true);
    });
    expect(await proposalState()).toEqual({ confirmed_at: null, withdrawn_at: null, ended_at: null });
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_confirmed')).toBe(1);
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_confirmed_rolled_back')).toBe(1);
    await failInside(p, 'update', c.bob.userId, { pariwarId: p, proposalId: pid }, {}, (h, r) => h.withdrawEnd(r), async (q) => {
      expect((await q('SELECT withdrawn_at IS NOT NULL AS done FROM pariwar_disaster_window_end_proposals WHERE proposal_id = $1', [pid]))[0]?.done, 'the end withdrawn INSIDE the failed transaction').toBe(true);
    });
    expect(await proposalState()).toEqual({ confirmed_at: null, withdrawn_at: null, ended_at: null });
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_withdrawn')).toBe(1);
    expect(await auditCount(c.bob.userId, 'pariwar.disaster_window.end_withdrawn_rolled_back')).toBe(1);
  });

  it('a decision WITHDRAWN and one REVOKED succeed over HTTP — each writes exactly its chain line, ⛔ a `_rolled_back` line; the confirm line is counted on success', async () => {
    const p = randomUUID();
    const c = await cast(p);
    const pending = ((await post(c.tara.client, decisions(p), decisionBody())).json() as { decision_id: string }).decision_id;
    const wd = await post(c.tilak.client, `${decisions(p)}/${pending}/withdraw`);
    expect(wd.statusCode).toBe(200);
    expect(wd.json()).toMatchObject({ status: 'withdrawn', withdrawn_by_display: 'Tilak Trustee' });
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.withdrawn')).toBe(1);
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.withdrawn_rolled_back')).toBe(0);
    const live = await liveDecision(p, c.tara, c.tilak); // recorded by Tara, confirmed by Tilak
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.confirmed')).toBe(1);
    const rv = await post(c.tilak.client, `${decisions(p)}/${live}/revoke`, { reason: 'The Panel lifted its decision.' });
    expect(rv.statusCode).toBe(200);
    expect(rv.json()).toMatchObject({ status: 'revoked', revoked_by_display: 'Tilak Trustee' });
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.revoked')).toBe(1);
    expect(await auditCount(c.tilak.userId, 'pariwar.disaster_decision.revoked_rolled_back')).toBe(0);
  });

  it('the decision instants are strict: a year-10000, a pre-1970, a zoneless or an impossible-day string ⇒ 400 disaster_decision.invalid (⛔ 500, ⛔ chain line); the control passes', async () => {
    const p = randomUUID();
    const t = await trustee('Instant Trustee', p);
    const until = new Date(Date.now() + 200 * DAY).toISOString();
    // Zoneless / date-only spellings of INSTANTS NEAR NOW (a fixed date goes stale: a refusal for being past is ⛔ a refusal for being zoneless).
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const inHundredDays = new Date(Date.now() + 100 * DAY).toISOString();
    const bad: [string, object][] = [
      ['a year-10000 valid_from', { valid_from: '+010000-01-01T00:00:00Z', valid_until: '+010000-06-01T00:00:00Z' }],
      ['a pre-1970 valid_from', { valid_from: '1969-12-31T23:59:59Z' }],
      ['a zoneless valid_from', { valid_from: hourAgo.slice(0, 19) }],
      ['a date-only valid_from', { valid_from: hourAgo.slice(0, 10) }],
      ['a number-like valid_from', { valid_from: '12' }],
      ['an impossible day', { valid_from: '2026-02-31T00:00:00Z' }],
      ['a zoneless valid_until', { valid_until: inHundredDays.slice(0, 19) }],
    ];
    for (const [name, over] of bad) {
      const r = await post(t.client, decisions(p), decisionBody({ valid_until: until, ...over }));
      expect(r.statusCode, name).toBe(400);
      expect(code(r), name).toBe('disaster_decision.invalid');
    }
    expect(await auditCount(t.userId, 'pariwar.disaster_decision.recorded')).toBe(0);
    // Control — an instant with an explicit offset (`+00:00`, ⛔ the `Z` spelling) is accepted and echoed.
    const from = new Date(Date.now() - 3_600_000);
    const ok = await post(t.client, decisions(p), decisionBody({ valid_from: from.toISOString().replace('Z', '+00:00'), valid_until: until }));
    expect(ok.statusCode).toBe(200);
    expect((ok.json() as { valid_from: string }).valid_from).toBe(from.toISOString());
  });

  it('available_decision_ids is bounded at the forced-pagination cap (100), ⛔ the 20 default: 21 live unused decisions are ALL offered', async () => {
    const p = randomUUID();
    const c = await cast(p);
    await td.pool.query(
      `INSERT INTO pariwar_disaster_decisions (pariwar_id, decision_ref, max_monthly_claim_cap, valid_from, valid_until, summary,
         recorded_by_actor_id, recorded_by_display, recorded_at, confirmed_by_actor_id, confirmed_by_display, confirmed_at)
       SELECT $1::uuid, 'Seeded minute ' || g, 10, now() - interval '1 hour', now() + interval '10 days', 'The Panel decided to pace collections.',
              $2, 'Tara Trustee', now() - interval '50 minutes', $3, 'Tilak Trustee', now() - interval '40 minutes' + g * interval '1 second'
         FROM generate_series(1, 21) g`,
      [p, c.tara.userId, c.tilak.userId],
    );
    const r = await c.alice.client.inject({ method: 'GET', url: `${decisions(p)}?limit=5` });
    expect(r.statusCode).toBe(200);
    const body = r.json() as { items: unknown[]; available_decision_ids: string[]; limit: number };
    expect(body.items).toHaveLength(5); // the page is the caller's limit …
    expect(new Set(body.available_decision_ids).size).toBe(21); // … the offered ids are ⛔ cut to it, ⛔ cut to 20
  });
});
