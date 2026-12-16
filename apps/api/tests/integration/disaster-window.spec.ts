// Disaster-window admin surface — E2E (Story 14.1, Task 8 + Task 3's audit legs; AC2, AC3, DL4–DL8, N4, N8).
//
// Holders: `disaster.declare` is in ⛔ role bundle (DL7 (b)) — only `super_admin` derives it, so the signers here are TWO
// super_admin accounts; a `pariwar_admin` gets 403 (the interim, ⛔ a ruling — PQ4). Every 401/403/404 leg sends a VALID body
// (a Zod 400 would answer first — footgun #67 (g)). Chain lines are counted in `audit_log_entries` by THIS actor (membership,
// ⛔ a global count). The failed-write leg injects the failure through the scope itself (a scope tx bound to ANOTHER Pariwar:
// the pre-checks read nothing and pass, the INSERT then fails RLS) — ⛔ test DDL on a shared table.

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

const base = (p: string) => `/api/v1/p/${p}/admin/disaster-windows`;
const PROPOSAL = {
  disaster_label: 'Flood, test district',
  expected_duration_months: 3,
  monthly_claim_cap: 2,
  reason: 'Many members died in the flood this week.',
};

describe.skipIf(!hasDatabase)('Story 14.1 — the disaster-window admin surface (E2E)', () => {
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
        // The windows these actors signed are COMMITTED rows (the API commits) — delete them, or each run leaves ~7 active windows
        // behind and the global-holder read (capped at 500, ordered by pariwar_id) eventually drops the ones a leg asserts on.
        const w = await c.query<{ window_id: string }>(
          `SELECT DISTINCT window_id FROM pariwar_disaster_window_signatures WHERE signer_actor_id = ANY($1)`,
          [createdUserIds],
        );
        const ids = w.rows.map((r) => r.window_id);
        if (ids.length > 0) {
          // The signatures, then the windows in ONE statement (the `superseded_by` self-FK is checked at the END of the statement, so both
          // ends go together; ⛔ an `UPDATE … superseded_by_window_id = NULL` first — it violates `superseded_by_ck` on a superseded row).
          await c.query(`DELETE FROM pariwar_disaster_window_signatures WHERE window_id = ANY($1)`, [ids]);
          await c.query(`DELETE FROM pariwar_disaster_windows WHERE window_id = ANY($1)`, [ids]);
        }
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
      await td.pool.end();
    }
  });

  async function authenticate(displayName = 'Admin Name'): Promise<{ client: Client; userId: string }> {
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

  /** A super_admin (global grant) homed in each of `pariwars` — the scope hook resolves a Pariwar the actor has a grant row in. */
  async function superAdmin(name: string, ...pariwars: string[]): Promise<{ client: Client; userId: string }> {
    const a = await authenticate(name);
    for (const p of pariwars) await grant(a.userId, 'super_admin', p);
    return a;
  }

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

  it('propose (super admin A) ⇒ pending; confirm by A ⇒ 409 same signer with ⛔ chain line; confirm by B ⇒ active; history lists it', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p);
    const proposed = await post(a.client, base(p), PROPOSAL);
    expect(proposed.statusCode).toBe(200);
    const w = proposed.json() as { window_id: string; status: string; signatures: { role: string; signer_display: string }[] };
    expect(w.status).toBe('pending');
    expect(w.signatures).toEqual([expect.objectContaining({ role: 'proposer', signer_display: 'Alice Admin' })]);
    expect(await auditCount(a.userId, 'pariwar.disaster_window.proposed')).toBe(1);

    // N4 — the proposer cannot confirm. Refused as a PRE-CHECK ⇒ ⛔ intent line, ⛔ rolled-back line (DL8).
    const same = await post(a.client, `${base(p)}/${w.window_id}/confirm`);
    expect(same.statusCode).toBe(409);
    expect((same.json() as { error: { code: string } }).error.code).toBe('disaster_window.same_signer');
    expect(await auditCount(a.userId, 'pariwar.disaster_window.confirmed')).toBe(0);
    expect(await auditCount(a.userId, 'pariwar.disaster_window.confirmed_rolled_back')).toBe(0);

    const confirmed = await post(b.client, `${base(p)}/${w.window_id}/confirm`);
    expect(confirmed.statusCode).toBe(200);
    const c = confirmed.json() as { status: string; signatures: { role: string }[] };
    expect(c.status).toBe('active');
    expect(c.signatures.map((s) => s.role)).toEqual(['proposer', 'confirmer']);
    expect(await auditCount(b.userId, 'pariwar.disaster_window.confirmed')).toBe(1);

    const list = await a.client.inject({ method: 'GET', url: `${base(p)}?limit=5` });
    expect(list.statusCode).toBe(200);
    expect(list.json()).toMatchObject({ items: [{ window_id: w.window_id, status: 'active' }], limit: 5 });
  });

  it('writes need step-up (403 step_up_required); a pariwar_admin (no role bundle holds the key) ⇒ 403; ⛔ session ⇒ 401', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const noStepUp = await a.client.inject({ method: 'POST', url: base(p), payload: PROPOSAL });
    expect(noStepUp.statusCode).toBe(403);
    expect((noStepUp.json() as { error: { code: string } }).error.code).toMatch(/step_up/);

    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, 'pariwar_admin', p);
    const denied = await post(pa.client, base(p), PROPOSAL);
    expect(denied.statusCode).toBe(403);

    const anon = makeClient(app);
    const unauth = await anon.inject({ method: 'POST', url: base(p), payload: PROPOSAL });
    expect(unauth.statusCode).toBe(401);
  });

  it('a range rule is refused by the handler (400 disaster_window.invalid, ⛔ chain line); a second proposal ⇒ 409 pending_exists', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const bad = await post(a.client, base(p), { ...PROPOSAL, monthly_claim_cap: 0 });
    expect(bad.statusCode).toBe(400);
    expect((bad.json() as { error: { code: string } }).error.code).toBe('disaster_window.invalid');
    expect(await auditCount(a.userId, 'pariwar.disaster_window.proposed')).toBe(0);
    expect((await post(a.client, base(p), PROPOSAL)).statusCode).toBe(200);
    const again = await post(a.client, base(p), PROPOSAL);
    expect(again.statusCode).toBe(409);
    expect((again.json() as { error: { code: string } }).error.code).toBe('disaster_window.pending_exists');
    expect(await auditCount(a.userId, 'pariwar.disaster_window.proposed')).toBe(1);
  });

  it('a stale proposal ⇒ 409 proposal_stale; withdraw ⇒ withdrawn; end on a pending ⇒ 409 not_active; end on an active ⇒ ended', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p);
    const w1 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    await td.pool.query(`UPDATE pariwar_disaster_windows SET proposed_at = proposed_at - interval '8 days' WHERE window_id = $1`, [w1.window_id]);
    const stale = await post(b.client, `${base(p)}/${w1.window_id}/confirm`);
    expect(stale.statusCode).toBe(409);
    expect((stale.json() as { error: { code: string } }).error.code).toBe('disaster_window.proposal_stale');

    const w2 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    const endPending = await post(b.client, `${base(p)}/${w2.window_id}/end`, { reason: 'not a real disaster after all' });
    expect(endPending.statusCode).toBe(409);
    expect((endPending.json() as { error: { code: string } }).error.code).toBe('disaster_window.not_active');
    const wd = await post(b.client, `${base(p)}/${w2.window_id}/withdraw`);
    expect(wd.statusCode).toBe(200);
    expect(wd.json()).toMatchObject({ status: 'withdrawn', withdraw_reason: 'withdrawn' });
    expect(await auditCount(b.userId, 'pariwar.disaster_window.withdrawn')).toBe(1);

    const w3 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    expect((await post(b.client, `${base(p)}/${w3.window_id}/confirm`)).statusCode).toBe(200);
    const ended = await post(a.client, `${base(p)}/${w3.window_id}/end`, { reason: 'the flood has receded now' });
    expect(ended.statusCode).toBe(200);
    expect(ended.json()).toMatchObject({ status: 'ended', end_reason: 'ended_early', end_note: 'the flood has receded now' });
    expect(await auditCount(a.userId, 'pariwar.disaster_window.ended')).toBe(1);
    const twice = await post(a.client, `${base(p)}/${w3.window_id}/end`, { reason: 'the flood has receded now' });
    expect(twice.statusCode).toBe(409);
    expect((twice.json() as { error: { code: string } }).error.code).toBe('disaster_window.already_ended');
  });

  it('a window id of ANOTHER Pariwar ⇒ 404 (⛔ 403) on confirm / withdraw / end', async () => {
    const p = randomUUID();
    const other = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p, other);
    const w = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    for (const [verb, payload] of [['confirm', {}], ['withdraw', {}], ['end', { reason: 'a valid ten-char reason' }]] as const) {
      const res = await post(b.client, `${base(other)}/${w.window_id}/${verb}`, payload);
      expect(res.statusCode, verb).toBe(404);
      expect((res.json() as { error: { code: string } }).error.code).toBe('disaster_window.not_found');
    }
  });

  it('the active read: a global holder sees every Pariwar; a Pariwar holder of cycle.freeze sees its own; anyone else [] with ⛔ denial line', async () => {
    const p = randomUUID();
    const q = randomUUID();
    const a = await superAdmin('Alice Admin', p, q);
    const b = await superAdmin('Bob Admin', p, q);
    for (const pid of [p, q]) {
      const w = (await post(a.client, base(pid), PROPOSAL)).json() as { window_id: string };
      expect((await post(b.client, `${base(pid)}/${w.window_id}/confirm`)).statusCode).toBe(200);
    }
    const all = (await a.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' })).json() as { items: { pariwar_id: string }[] };
    expect(all.items.map((i) => i.pariwar_id)).toEqual(expect.arrayContaining([p, q]));

    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, 'pariwar_admin', p); // holds cycle.freeze at p
    const own = await pa.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' });
    expect(own.statusCode).toBe(200);
    expect((own.json() as { items: { pariwar_id: string }[] }).items.map((i) => i.pariwar_id)).toEqual([p]);

    const nobody = await authenticate('No Grants');
    td.auditSink.events.length = 0;
    const none = await nobody.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active' });
    expect(none.statusCode).toBe(200);
    expect(none.json()).toEqual({ items: [], limit: 500, truncated: false });
    // ⭐ `authz.denied` lands in the AUDIT SINK in tests (⛔ `audit_log_entries` — the previous assertion queried the wrong place and
    // could never fail). A POSITIVE CONTROL: a route that DOES deny (the history, for a pariwar_admin) writes one to the same sink.
    expect(td.auditSink.ofType('authz.denied')).toHaveLength(0);
    const denied = await pa.client.inject({ method: 'GET', url: base(p) });
    expect(denied.statusCode).toBe(403);
    expect(td.auditSink.ofType('authz.denied').length).toBeGreaterThanOrEqual(1);
  });

  it('the active read SIGNALS a cut-off: with two windows in force, `limit=1` ⇒ `truncated: true` (and ⛔ for a holder who sees one)', async () => {
    const p = randomUUID();
    const q = randomUUID();
    const a = await superAdmin('Alice Admin', p, q);
    const b = await superAdmin('Bob Admin', p, q);
    for (const pid of [p, q]) {
      const w = (await post(a.client, base(pid), PROPOSAL)).json() as { window_id: string };
      expect((await post(b.client, `${base(pid)}/${w.window_id}/confirm`)).statusCode).toBe(200);
    }
    const cut = (await a.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active?limit=1' })).json() as {
      items: unknown[];
      limit: number;
      truncated: boolean;
    };
    expect(cut).toMatchObject({ limit: 1, truncated: true });
    expect(cut.items).toHaveLength(1);
    // Control: a Pariwar holder who sees ONE window, asking for one, is ⛔ truncated.
    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, 'pariwar_admin', p);
    const own = (await pa.client.inject({ method: 'GET', url: '/api/v1/admin/disaster-windows/active?limit=1' })).json() as {
      items: unknown[];
      truncated: boolean;
    };
    expect(own.items).toHaveLength(1);
    expect(own.truncated).toBe(false);
  });

  it('the boundary on EVERY route (family 3): anon ⇒ 401 on confirm / withdraw / end / history / active; a pariwar_admin ⇒ 403 on confirm / withdraw / end / history', async () => {
    const p = randomUUID();
    const w = randomUUID();
    const anon = makeClient(app);
    const calls: [string, string, object | undefined][] = [
      ['POST', `${base(p)}/${w}/confirm`, {}],
      ['POST', `${base(p)}/${w}/withdraw`, {}],
      ['POST', `${base(p)}/${w}/end`, { reason: 'closing this window early' }],
      ['GET', base(p), undefined],
      ['GET', '/api/v1/admin/disaster-windows/active', undefined],
    ];
    for (const [method, url, payload] of calls) {
      const r = await anon.inject({ method: method as 'GET' | 'POST', url, ...(payload ? { payload } : {}) });
      expect(r.statusCode, `${method} ${url} (anon)`).toBe(401);
    }
    const pa = await authenticate('Pariwar Admin');
    await grant(pa.userId, 'pariwar_admin', p);
    for (const [method, url, payload] of calls.slice(0, 4)) {
      const r = method === 'POST' ? await post(pa.client, url, payload) : await pa.client.inject({ method: 'GET', url });
      expect(r.statusCode, `${method} ${url} (pariwar_admin)`).toBe(403);
      // An AUTHZ refusal (elevated first — `post`), ⛔ a missing step-up: the code must not be the step-up signal.
      expect((r.json() as { error: { code: string } }).error.code, `${method} ${url}`).not.toMatch(/step_up/);
    }
  });

  it('an UPPER-CASE :windowId works and the audit locator is the LOWER-CASE id (one window, one locator)', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p);
    const w = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    const upper = w.window_id.toUpperCase();
    expect(upper).not.toBe(w.window_id);
    const c = await post(b.client, `${base(p)}/${upper}/confirm`);
    expect(c.statusCode).toBe(200);
    const loc = await td.pool.query<{ resource_locator: string }>(
      `SELECT resource_locator FROM audit_log_entries WHERE actor_id = $1 AND action = 'pariwar.disaster_window.confirmed'`,
      [b.userId],
    );
    expect(loc.rows.map((r) => r.resource_locator)).toEqual([`pariwar/${p}/disaster-windows/${w.window_id}/confirm`]);
  });

  it('withdraw and end FAIL CLOSED without a display name (409 display_name_missing, ⛔ chain line) — family 8, as propose / confirm do', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p);
    const w1 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    await td.pool.query(`UPDATE users SET display_name = NULL WHERE id = $1`, [b.userId]);
    const wd = await post(b.client, `${base(p)}/${w1.window_id}/withdraw`);
    expect(wd.statusCode).toBe(409);
    expect((wd.json() as { error: { code: string } }).error.code).toBe('disaster_window.display_name_missing');
    expect(await auditCount(b.userId, 'pariwar.disaster_window.withdrawn')).toBe(0);
    // Control: with the name restored the same withdraw succeeds.
    await td.pool.query(`UPDATE users SET display_name = 'Bob Admin' WHERE id = $1`, [b.userId]);
    expect((await post(b.client, `${base(p)}/${w1.window_id}/withdraw`)).statusCode).toBe(200);
    // end: declare a second window, blank B's name again.
    const w2 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    const c = await post(b.client, `${base(p)}/${w2.window_id}/confirm`);
    expect(c.statusCode).toBe(200);
    await td.pool.query(`UPDATE users SET display_name = NULL WHERE id = $1`, [b.userId]);
    const en = await post(b.client, `${base(p)}/${w2.window_id}/end`, { reason: 'closing this window early' });
    expect(en.statusCode).toBe(409);
    expect((en.json() as { error: { code: string } }).error.code).toBe('disaster_window.display_name_missing');
  });

  it('family 12 (c) — an already-resolved window REJECTS re-action: confirm / withdraw on an ACTIVE window and a second withdraw ⇒ 409 not_pending, each with ⛔ a chain line', async () => {
    const p = randomUUID();
    const a = await superAdmin('Alice Admin', p);
    const b = await superAdmin('Bob Admin', p);
    const w = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    expect((await post(b.client, `${base(p)}/${w.window_id}/confirm`)).statusCode).toBe(200);
    const code = (r: { json: () => unknown }) => (r.json() as { error: { code: string } }).error.code;
    // A second confirm (by a third account) and a withdraw, both on the now-ACTIVE window.
    const c = await superAdmin('Carol Admin', p);
    const again = await post(c.client, `${base(p)}/${w.window_id}/confirm`);
    expect(again.statusCode).toBe(409);
    expect(code(again)).toBe('disaster_window.not_pending');
    const wd = await post(a.client, `${base(p)}/${w.window_id}/withdraw`);
    expect(wd.statusCode).toBe(409);
    expect(code(wd)).toBe('disaster_window.not_pending');
    // A second withdraw of a WITHDRAWN proposal.
    const w2 = (await post(a.client, `${base(p)}`, PROPOSAL)).json() as { window_id: string };
    expect((await post(a.client, `${base(p)}/${w2.window_id}/withdraw`)).statusCode).toBe(200);
    const twice = await post(a.client, `${base(p)}/${w2.window_id}/withdraw`);
    expect(twice.statusCode).toBe(409);
    expect(code(twice)).toBe('disaster_window.not_pending');
    // A SUPERSEDE (a new window confirmed while one is active) — so the spec's own cleanup is exercised on a `superseded` row.
    const w3 = (await post(a.client, base(p), PROPOSAL)).json() as { window_id: string };
    expect((await post(b.client, `${base(p)}/${w3.window_id}/confirm`)).statusCode).toBe(200);
    const history = (await a.client.inject({ method: 'GET', url: base(p) })).json() as { items: { window_id: string; end_reason: string | null }[] };
    expect(history.items.find((i) => i.window_id === w.window_id)?.end_reason).toBe('superseded');
    // A refused act wrote ⛔ chain line: Alice's withdrawn lines are exactly the ONE that succeeded.
    expect(await auditCount(a.userId, 'pariwar.disaster_window.withdrawn')).toBe(1);
    expect(await auditCount(c.userId, 'pariwar.disaster_window.confirmed')).toBe(0);
  });

  it('AC3 — a write that FAILS inside the wrapper leaves ⛔ window row and exactly the intent line + its `_rolled_back` line', async () => {
    const p = randomUUID();
    const wrongScope = randomUUID();
    const actorId = randomUUID();
    await service.createAdminAccount(deps, { email: `dw-fault-${actorId}@example.test`, password: 'CorrectHorseBatteryStaple9', userId: actorId, displayName: 'Fault Injector' });
    createdUserIds.push(actorId);
    // The scope tx is bound to ANOTHER Pariwar: the pre-checks (reads) see nothing and pass; the INSERT for `p` fails RLS.
    const scopeTx = await openScopeTx(deps, wrongScope);
    const h = createDisasterWindowHandlers(deps);
    const request = {
      scopeTx: { ...scopeTx, pariwarId: p },
      requestContext: { actorId, traceId: null },
      body: PROPOSAL,
      params: { pariwarId: p },
      log: app.log,
    } as unknown as FastifyRequest;
    try {
      // The SPECIFIC failure — Postgres's row-level-security refusal (42501) — ⛔ any throw (a typo in this hand-built request would do).
      await expect(h.propose(request)).rejects.toMatchObject({ cause: { code: '42501', message: expect.stringMatching(/row-level security/i) } }); // drizzle wraps the pg error in `cause`
    } finally {
      await closeScopeTx(scopeTx, false);
    }
    expect(await auditCount(actorId, 'pariwar.disaster_window.proposed')).toBe(1);
    expect(await auditCount(actorId, 'pariwar.disaster_window.proposed_rolled_back')).toBe(1);
    const rows = await td.pool.query(`SELECT 1 FROM pariwar_disaster_windows WHERE pariwar_id = $1`, [p]);
    expect(rows.rowCount).toBe(0);
  });
});
