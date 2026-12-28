// Fixed-amount schedule admin surface — E2E (Story 7.5, Task 7; AC1/AC3/AC4). (:5433)
//
// The three trustee routes end-to-end against real Postgres: an authenticated pariwar_admin (as
// Trustee-Lite) with the pariwar-dimension keys drives the GET view, a STANDARD (90-day-notice)
// change, and an EMERGENCY override (step-up-gated + fail-closed R5 display + immutable attestation).
// Proves the security boundary (no session → 401; missing grant → 403; emergency without step-up →
// 403 step_up_required), the notification seam fires with the right cadence, and the audit sink records
// the non-PII change lines.
//
// ⚠ Own-committing seed writes; fresh random pariwarId per test; role_grants cleaned in afterAll.

import { randomUUID } from 'node:crypto';

import { idempotency } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import {
  buildTestDeps,
  hasDatabase,
  makeClient,
  type CapturingAuditSink,
  type CapturingPoolFixedAmountHook,
  type CapturingStepUpDelivery,
  type TestDeps,
} from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

// One armed COMMIT really happens (`lost`) or is really undone (`undone`), and then throws (Story 11b.18 review; the shape of
// `../settings/failed-commit.spec.ts`). Not armed: the real function.
const commit = vi.hoisted(() => ({ armed: null as 'lost' | 'undone' | null }));
vi.mock('../../../src/modules/multi-tenant/scope-tx.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/multi-tenant/scope-tx.js')>();
  return {
    ...actual,
    closeScopeTx: async (tx: Parameters<typeof actual.closeScopeTx>[0], doCommit: boolean): Promise<void> => {
      if (!doCommit || commit.armed === null || tx.closed) return actual.closeScopeTx(tx, doCommit);
      const lands = commit.armed === 'lost';
      commit.armed = null;
      await actual.closeScopeTx(tx, lands);
      throw new Error('Connection terminated unexpectedly (test)');
    },
  };
});

type Client = ReturnType<typeof makeClient>;

const DAY_MS = 24 * 60 * 60 * 1000;

describe.skipIf(!hasDatabase)('fixed-amount schedule surface — E2E (:5433)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let adminStepUp: CapturingStepUpDelivery;
  let auditSink: CapturingAuditSink;
  let hook: CapturingPoolFixedAmountHook;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];
  const createdPariwars: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    adminStepUp = td.adminStepUpDelivery;
    auditSink = td.auditSink;
    hook = td.poolFixedAmountHook;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    const c = await td.pool.connect();
    try {
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
      if (createdPariwars.length > 0) {
        await c.query(`DELETE FROM pool_fixed_amount_emergency_attestations WHERE pariwar_id = ANY($1)`, [createdPariwars]);
        await c.query(`DELETE FROM pool_fixed_amount_schedule WHERE pariwar_id = ANY($1)`, [createdPariwars]);
      }
    } finally {
      c.release();
    }
    await td.pool.end();
  });

  async function authenticate(opts: { displayName?: string | null } = {}): Promise<{ client: Client; userId: string }> {
    const email = `fa-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, {
      email,
      password,
      ...(opts.displayName != null ? { displayName: opts.displayName } : {}),
    });
    createdUserIds.push(userId);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(app);
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string, opts: { dimension?: string; value?: string } = {}): Promise<void> {
    const dimension = opts.dimension ?? 'pariwar';
    const value = opts.value ?? pariwarId;
    const c = await td.pool.connect();
    try {
      await c.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`, [
        userId,
        pariwarId,
        role,
        dimension,
        value,
      ]);
    } finally {
      c.release();
    }
  }

  async function pariwarAdmin(pariwarId: string, displayName: string | null = 'Trustee One'): Promise<{ client: Client; userId: string }> {
    const a = await authenticate({ displayName });
    await grant(a.userId, pariwarId, 'pariwar_admin');
    return a;
  }

  async function elevate(client: Client): Promise<void> {
    const req = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext: 'pool_fixed_amount_emergency' } });
    expect(req.statusCode).toBe(200);
    const code = adminStepUp.last?.code as string;
    const ver = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: code } });
    expect(ver.statusCode).toBe(200);
  }

  const viewUrl = (p: string) => `/api/v1/p/${p}/admin/pool-fixed-amount`;
  const scheduleUrl = (p: string) => `/api/v1/p/${p}/admin/pool-fixed-amount/schedule`;
  const emergencyUrl = (p: string) => `/api/v1/p/${p}/admin/pool-fixed-amount/emergency`;
  /** Story 10.13 — the eligible-attestor directory (gated on the EMERGENCY key). */
  const attestorsUrl = (p: string) => `/api/v1/p/${p}/admin/pool-fixed-amount/eligible-attestors`;

  function freshPariwar(): string {
    const p = randomUUID();
    createdPariwars.push(p);
    return p;
  }

  it('401 when unauthenticated', async () => {
    const p = freshPariwar();
    const anon = makeClient(app);
    const res = await anon.inject({ method: 'GET', url: viewUrl(p) });
    expect(res.statusCode).toBe(401);
  });

  it('404 when the actor has no grant for the Pariwar (tenant isolation — scope unresolvable)', async () => {
    const p = freshPariwar();
    const a = await authenticate({ displayName: 'No Grant' });
    // No role grant at all → the scope-resolution hook cannot resolve the tenant → 404 (don't reveal existence).
    const res = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    expect(res.statusCode).toBe(404);
  });

  it('403 when the actor holds a Pariwar role that LACKS the fixed-amount key', async () => {
    const p = freshPariwar();
    const a = await authenticate({ displayName: 'Helpline Op' });
    // helpline_operator resolves the tenant scope but does NOT hold pool.fixed_amount_set → 403.
    await grant(a.userId, p, 'helpline_operator');
    const res = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    expect(res.statusCode).toBe(403);
  });

  it('standard change: schedules a +120d change, fires the seam (queued), audits, and shows in the view', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p);
    // ⛔ AC10 REVERT-SANITY (Story 7.11): 120 days is INSIDE the superseded 365-day floor, so restoring
    // FIXED_AMOUNT_NOTICE_DAYS to 365 turns this 201 into a 400. A +400d date would have passed at both.
    const effectiveFrom = new Date(Date.now() + 120 * DAY_MS).toISOString();

    const before = hook.events.length;
    const res = await a.client.inject({
      method: 'POST',
      url: scheduleUrl(p),
      payload: { expected_version: null, fixed_amount: 600, effective_from: effectiveFrom },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json() as { entry: { version: number; fixed_amount: number; change_type: string } };
    expect(body.entry.fixed_amount).toBe(600);
    expect(body.entry.change_type).toBe('standard');

    // The notification seam fired with the queued cadence.
    const fired = hook.events.slice(before);
    expect(fired).toHaveLength(1);
    expect(fired[0]).toMatchObject({ pariwarId: p, fixedAmount: 600, changeType: 'standard', cadence: 'queued' });

    // A non-PII audit line was recorded.
    const audits = auditSink.events.filter((e) => e.type === 'admin_pool_fixed_amount.schedule');
    expect(audits.some((e) => (e.context as { fixed_amount?: number }).fixed_amount === 600)).toBe(true);

    // The view lists the entry.
    const view = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    expect(view.statusCode).toBe(200);
    const vbody = view.json() as { schedule: Array<{ version: number; fixed_amount: number }> };
    expect(vbody.schedule.some((s) => s.fixed_amount === 600)).toBe(true);
  });

  it('standard change: rejects a short-notice (<90d) effective_from with 400', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p);
    const res = await a.client.inject({
      method: 'POST',
      url: scheduleUrl(p),
      payload: { expected_version: null, fixed_amount: 600, effective_from: new Date(Date.now() + 10 * DAY_MS).toISOString() },
    });
    expect(res.statusCode).toBe(400);
    expect((res.json() as { error: { code: string } }).error.code).toBe('pool.fixed_amount_notice_too_short');
  });

  it('emergency override: 403 step_up_required without elevation, then succeeds after step-up with an immutable record', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    // The panel needs at least 2 DISTINCT actors, each with a resolvable R5 display (fail-closed
    // attestation attribution) AND — since Story 10.13 — each holding `pool.fixed_amount_emergency`
    // AT THIS PARIWAR.
    // ⚠ THIS COMMENT PREVIOUSLY SAID "no grant is required … 7.5 records the panel composition, it does
    // NOT check panel-member permissions". That was true, and it was the defect: any global user id
    // with a display name could be written onto the immutable Emergency Adjustment Record. Decision
    // `2026-08-16-123` clause 2 ends it. ⛔ Do not re-read the old sentence as a boundary that was
    // deliberately chosen — the R9-lifecycle boundary (no session, no votes, no quorum) still stands and
    // is untouched; what changed is that the roster must now name actors who COULD attest.
    const panelMember = await authenticate({ displayName: 'Panel Member' });
    const panelMember2 = await authenticate({ displayName: 'Panel Member Two' });
    await grant(panelMember.userId, p, 'trustee_panel');
    await grant(panelMember2.userId, p, 'pariwar_admin');

    const payload = {
      expected_version: null,
      fixed_amount: 750,
      effective_from: new Date().toISOString(),
      documented_reason: 'reserve adequacy — actuarial review',
      panel_actor_ids: [panelMember.userId, panelMember2.userId],
    };

    // Without step-up → 403 auth.step_up_required.
    const noStepUp = await a.client.inject({ method: 'POST', url: emergencyUrl(p), payload });
    expect(noStepUp.statusCode).toBe(403);
    expect((noStepUp.json() as { error: { code: string } }).error.code).toBe('auth.step_up_required');

    // Elevate + retry → 201 with the immutable Emergency Adjustment Record.
    await elevate(a.client);
    const before = hook.events.length;
    const ok = await a.client.inject({ method: 'POST', url: emergencyUrl(p), payload });
    expect(ok.statusCode).toBe(201);
    const body = ok.json() as {
      entry: { change_type: string; version: number };
      emergency_record: { schedule_version: number; documented_reason: string; panel: Array<{ actor_display: string }> };
    };
    expect(body.entry.change_type).toBe('emergency');
    expect(body.emergency_record.schedule_version).toBe(body.entry.version);
    expect(body.emergency_record.documented_reason).toContain('reserve adequacy');
    expect(body.emergency_record.panel[0]!.actor_display).toBe('Panel Member');

    // The seam fired with the IMMEDIATE cadence; the audit line carries the panel roster + reason (non-PII).
    const fired = hook.events.slice(before);
    expect(fired[0]).toMatchObject({ fixedAmount: 750, changeType: 'emergency', cadence: 'immediate' });
    const audit = auditSink.events.filter((e) => e.type === 'admin_pool_fixed_amount.emergency').at(-1);
    expect((audit?.context as { documented_reason?: string }).documented_reason).toContain('reserve adequacy');
  });

  it('emergency override: 400 pool.fixed_amount_emergency_backdated_before_head when effective_from precedes the amount in force', async () => {
    // Story 7.11 review P7 — every sibling error branch in translateFixedAmountError had an E2E test
    // except this one (Decision `2026-08-16-124` clause 6, as clarified by `2026-08-16-125`).
    const p = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const panelMember = await authenticate({ displayName: 'Panel Member' });
    const panelMember2 = await authenticate({ displayName: 'Panel Member Two' });
    await grant(panelMember.userId, p, 'trustee_panel');
    await grant(panelMember2.userId, p, 'pariwar_admin');
    await elevate(a.client);

    const panel_actor_ids = [panelMember.userId, panelMember2.userId];

    // First emergency override — puts an amount in force NOW.
    const first = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: null,
        fixed_amount: 750,
        effective_from: new Date().toISOString(),
        documented_reason: 'reserve adequacy — actuarial review',
        panel_actor_ids,
      },
    });
    expect(first.statusCode).toBe(201);

    // A second emergency override, backdated to BEFORE the amount now in force → rejected.
    const backdated = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: 1,
        fixed_amount: 800,
        effective_from: new Date(Date.now() - DAY_MS).toISOString(),
        documented_reason: 'reserve adequacy — actuarial review',
        panel_actor_ids,
      },
    });
    expect(backdated.statusCode).toBe(400);
    expect((backdated.json() as { error: { code: string } }).error.code).toBe(
      'pool.fixed_amount_emergency_backdated_before_head',
    );
  });

  it('emergency override: fail-closed 409 when the acting trustee has no R5 display', async () => {
    const p = freshPariwar();
    const a = await authenticate({ displayName: null });
    await grant(a.userId, p, 'pariwar_admin');
    await elevate(a.client);
    const res = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: null,
        fixed_amount: 800,
        effective_from: new Date().toISOString(),
        documented_reason: 'inflation adjustment',
        panel_actor_ids: [randomUUID(), randomUUID()],
      },
    });
    // Still 409, and the ORDER is why: the ACTING trustee's display is resolved in `contextOf`, before
    // the scope tx and therefore before the panel-eligibility check. An unauthenticated-display actor
    // never reaches the panel at all.
    expect(res.statusCode).toBe(409);
  });

  // ── Story 10.13 — panel eligibility, the directory route, and the scheduled value ──────────────

  it('⭐ emergency override: 403 pool.fixed_amount_panel_member_unauthorized when a panel member holds no grant', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const eligible = await authenticate({ displayName: 'Eligible Trustee' });
    await grant(eligible.userId, p, 'trustee_panel');
    // A perfectly real admin with a perfectly good display name — and NO grant in this Pariwar. Before
    // Story 10.13 this was written onto the immutable record without complaint.
    const stranger = await authenticate({ displayName: 'Unaffiliated Admin' });
    await elevate(a.client);

    const before = auditSink.events.length;
    const res = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: null,
        fixed_amount: 810,
        effective_from: new Date().toISOString(),
        documented_reason: 'reserve adequacy review',
        panel_actor_ids: [eligible.userId, stranger.userId],
      },
    });
    expect(res.statusCode).toBe(403);
    expect((res.json() as { error: { code: string } }).error.code).toBe(
      'pool.fixed_amount_panel_member_unauthorized',
    );

    // The rejection is AUDITED, with the reason naming the eligibility failure — not a display gap.
    const rejected = auditSink.events
      .slice(before)
      .filter((e) => e.type === 'admin_pool_fixed_amount.rejected')
      .at(-1);
    expect(rejected).toBeDefined();
    expect(rejected!.context).toMatchObject({
      action: 'emergency',
      reason: 'PoolFixedAmountPanelMemberUnauthorizedError',
    });

    // ⛔ AND NOTHING WAS WRITTEN — the caller's tx rolled back.
    const view = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    expect((view.json() as { schedule: unknown[] }).schedule).toEqual([]);
    expect((view.json() as { effective_amount: number | null }).effective_amount).toBeNull();
  });

  it('⭐ emergency override: a CROSS-TENANT key holder is refused', async () => {
    // The case a same-tenant-only test could never see: `outsider` holds a FULL trustee_panel grant —
    // in a DIFFERENT Pariwar. `role_grants` is RLS-scoped, so under this Pariwar's scope the grant is
    // invisible and folds to "no grants".
    const p = freshPariwar();
    const other = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const eligible = await authenticate({ displayName: 'Eligible Trustee' });
    await grant(eligible.userId, p, 'trustee_panel');
    const outsider = await authenticate({ displayName: 'Other Pariwar Trustee' });
    await grant(outsider.userId, other, 'trustee_panel');
    await elevate(a.client);

    const res = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: null,
        fixed_amount: 820,
        effective_from: new Date().toISOString(),
        documented_reason: 'reserve adequacy review',
        panel_actor_ids: [eligible.userId, outsider.userId],
      },
    });
    expect(res.statusCode).toBe(403);
    expect((res.json() as { error: { code: string } }).error.code).toBe(
      'pool.fixed_amount_panel_member_unauthorized',
    );
  });

  it('⚠ eligibility is checked BEFORE display resolution — an ineligible AND display-less actor reports 403, not 409', async () => {
    // The ordering AC, with teeth. If the loops were the other way round this actor would report a 409
    // AdminDisplayNameMissing and the audit line would record the wrong reason — telling whoever
    // reviews the refused override to go fix a display name, when the real answer is "that person may
    // not attest".
    const p = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const eligible = await authenticate({ displayName: 'Eligible Trustee' });
    await grant(eligible.userId, p, 'trustee_panel');
    const nameless = await authenticate({ displayName: null }); // no grant AND no display
    await elevate(a.client);

    const res = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: null,
        fixed_amount: 830,
        effective_from: new Date().toISOString(),
        documented_reason: 'reserve adequacy review',
        panel_actor_ids: [eligible.userId, nameless.userId],
      },
    });
    expect(res.statusCode).toBe(403);
    expect((res.json() as { error: { code: string } }).error.code).toBe(
      'pool.fixed_amount_panel_member_unauthorized',
    );
  });

  it('the eligible-attestor directory lists this Pariwar’s key holders by display name', async () => {
    const p = freshPariwar();
    const other = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const panelist = await authenticate({ displayName: 'Alice Trustee' });
    await grant(panelist.userId, p, 'trustee_panel');
    const nameless = await authenticate({ displayName: null });
    await grant(nameless.userId, p, 'trustee_panel');
    const outsider = await authenticate({ displayName: 'Other Pariwar Trustee' });
    await grant(outsider.userId, other, 'trustee_panel');

    const res = await a.client.inject({ method: 'GET', url: attestorsUrl(p) });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { attestors: Array<{ actor_id: string; display_name: string }> };
    const ids = body.attestors.map((x) => x.actor_id);
    // Membership, never counts — other suites commit their own grants.
    expect(ids).toContain(panelist.userId);
    expect(ids).toContain(a.userId); // the acting pariwar_admin holds the key too (concurrent grant)
    expect(ids).not.toContain(nameless.userId); // display-less: would be guaranteed to 409 on submit
    expect(ids).not.toContain(outsider.userId); // cross-tenant: never leaked
    expect(body.attestors.find((x) => x.actor_id === panelist.userId)?.display_name).toBe('Alice Trustee');
  });

  it('the eligible-attestor directory is gated on the EMERGENCY key, not the set key', async () => {
    // The reason it is a sibling route rather than a field on the view. There is no seeded role holding
    // `pool.fixed_amount_set` WITHOUT `…_emergency`, so the reachable proof is the negative one: a
    // tenant-resolving role that holds neither key is refused here exactly as it is on the write paths.
    const p = freshPariwar();
    const a = await authenticate({ displayName: 'Helpline Op' });
    await grant(a.userId, p, 'helpline_operator');
    const res = await a.client.inject({ method: 'GET', url: attestorsUrl(p) });
    expect(res.statusCode).toBe(403);
  });

  it('the directory requires a session (401) — it enumerates trustees and is not public', async () => {
    const p = freshPariwar();
    const anon = makeClient(app);
    expect((await anon.inject({ method: 'GET', url: attestorsUrl(p) })).statusCode).toBe(401);
  });

  it('⭐ the view carries `upcoming` when a future-dated change exists, and null when it does not', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p);

    // Nothing scheduled yet.
    const empty = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    expect((empty.json() as { upcoming: unknown }).upcoming).toBeNull();

    // A standard change 400 days out — in the FUTURE, so it is "scheduled", never "effective now".
    const effectiveFrom = new Date(Date.now() + 400 * DAY_MS).toISOString();
    const created = await a.client.inject({
      method: 'POST',
      url: scheduleUrl(p),
      payload: { expected_version: null, fixed_amount: 640, effective_from: effectiveFrom },
    });
    expect(created.statusCode).toBe(201);

    const withUpcoming = await a.client.inject({ method: 'GET', url: viewUrl(p) });
    const body = withUpcoming.json() as {
      effective_amount: number | null;
      upcoming: { version: number; fixed_amount: number; change_type: string } | null;
    };
    expect(body.upcoming).toMatchObject({ fixed_amount: 640, change_type: 'standard' });
    // ⚠ AND it is NOT the effective amount — the whole point of a separate field. A future entry must
    // never read as the amount in force, which is how it hid inside the undifferentiated history list.
    expect(body.effective_amount).toBeNull();
  });

  it('⭐ Story 8.15 AC2: a change superseded before it took effect leaves `upcoming` — but stays in `schedule` (history)', async () => {
    const p = freshPariwar();
    const a = await pariwarAdmin(p, 'Trustee One');
    const panelMember = await authenticate({ displayName: 'Panel Member' });
    const panelMember2 = await authenticate({ displayName: 'Panel Member Two' });
    await grant(panelMember.userId, p, 'trustee_panel');
    await grant(panelMember2.userId, p, 'pariwar_admin');

    const created = await a.client.inject({
      method: 'POST',
      url: scheduleUrl(p),
      payload: { expected_version: null, fixed_amount: 640, effective_from: new Date(Date.now() + 400 * DAY_MS).toISOString() },
    });
    expect(created.statusCode).toBe(201);
    const before = (await a.client.inject({ method: 'GET', url: viewUrl(p) })).json() as {
      upcoming: { fixed_amount: number } | null;
    };
    expect(before.upcoming?.fixed_amount).toBe(640);

    // An emergency effective NOW supersedes the pending ₹640 change (`-125` cl.2) — closeOpenHead
    // leaves it zero-width, so it can never be in force.
    await elevate(a.client);
    const emg = await a.client.inject({
      method: 'POST',
      url: emergencyUrl(p),
      payload: {
        expected_version: 1, // the pending change is the newest version, though nothing is in force yet
        fixed_amount: 750,
        effective_from: new Date().toISOString(),
        documented_reason: 'reserve adequacy — actuarial review',
        panel_actor_ids: [panelMember.userId, panelMember2.userId],
      },
    });
    expect(emg.statusCode).toBe(201);

    const after = (await a.client.inject({ method: 'GET', url: viewUrl(p) })).json() as {
      effective_amount: number | null;
      upcoming: unknown;
      schedule: Array<{ fixed_amount: number; effective_from: string; effective_until: string | null }>;
    };
    expect(after.effective_amount).toBe(750);
    // ⛔ Before 8.15 this still showed ₹640 as "upcoming" — a change the trustees had cancelled.
    expect(after.upcoming).toBeNull();
    const moot = after.schedule.find((e) => e.fixed_amount === 640);
    expect(moot).toBeDefined();
    expect(moot!.effective_until).toBe(moot!.effective_from);
  });

  // ── Story 11b.24 — a stale save is refused, and a retry is not a second change (`2026-12-26-668`) ──

  const inDays = (days: number): string => new Date(Date.now() + days * DAY_MS).toISOString();
  const codeOf = (res: { json: () => unknown }): string => (res.json() as { error: { code: string } }).error.code;

  async function stored(p: string): Promise<{ versions: number[]; attestations: number[] }> {
    const c = await td.pool.connect();
    try {
      const rows = await c.query<{ version: number }>(
        'SELECT version FROM pool_fixed_amount_schedule WHERE pariwar_id = $1 ORDER BY version',
        [p],
      );
      const att = await c.query<{ schedule_version: number }>(
        'SELECT schedule_version FROM pool_fixed_amount_emergency_attestations WHERE pariwar_id = $1 ORDER BY schedule_version',
        [p],
      );
      return { versions: rows.rows.map((r) => r.version), attestations: att.rows.map((r) => r.schedule_version) };
    } finally {
      c.release();
    }
  }

  /** What one Pariwar's requests put on the audit sink and the notification hook, since `mark()`. */
  function mark(p: string) {
    const fromAudit = auditSink.events.length;
    const fromHook = hook.events.length;
    return () => ({
      audits: auditSink.events
        .slice(fromAudit)
        .filter((e) => e.pariwarId === p && e.type.startsWith('admin_pool_fixed_amount.'))
        .map((e) => [e.type, (e.context as { reason?: string }).reason ?? null]),
      hooks: hook.events.slice(fromHook).filter((e) => e.pariwarId === p).length,
    });
  }

  /** An elevated Pariwar Admin, with both routes' url and body. */
  async function writers(p: string) {
    const a = await pariwarAdmin(p, 'Trustee One');
    const one = await authenticate({ displayName: 'Panel Member' });
    const two = await authenticate({ displayName: 'Panel Member Two' });
    await grant(one.userId, p, 'trustee_panel');
    await grant(two.userId, p, 'pariwar_admin');
    await elevate(a.client);
    const routes = {
      schedule: {
        url: scheduleUrl(p),
        body: { fixed_amount: 600, effective_from: inDays(120) } as Record<string, unknown>,
      },
      emergency: {
        url: emergencyUrl(p),
        body: {
          fixed_amount: 750,
          effective_from: new Date().toISOString(),
          documented_reason: 'reserve adequacy',
          panel_actor_ids: [one.userId, two.userId],
        } as Record<string, unknown>,
      },
    };
    const send = (
      route: 'schedule' | 'emergency',
      expected_version: number | null | undefined,
      opts: { key?: string; body?: Record<string, unknown> } = {},
    ) =>
      a.client.inject({
        method: 'POST',
        url: routes[route].url,
        ...(opts.key !== undefined ? { headers: { 'idempotency-key': opts.key } } : {}),
        payload: { ...routes[route].body, ...opts.body, ...(expected_version === undefined ? {} : { expected_version }) },
      });
    return { ...a, send };
  }

  const ROUTES = [
    ['schedule', 0],
    ['emergency', 1],
  ] as const;

  it.each(ROUTES)('⭐⭐ %s: a STALE version is a 409 — no row, no attestation, no notification, one rejected audit event', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    expect((await w.send('schedule', null)).statusCode).toBe(201); // version 1
    expect((await w.send('schedule', 1, { body: { effective_from: inDays(150) } })).statusCode).toBe(201); // version 2
    const before = await stored(p);
    expect(before).toEqual({ versions: [1, 2], attestations: [] });

    for (const stale of [1, null, 3]) {
      const since = mark(p);
      const res = await w.send(route, stale);
      expect(res.statusCode).toBe(409);
      expect(codeOf(res)).toBe('pool.fixed_amount_version_conflict');
      expect(since()).toEqual({
        audits: [['admin_pool_fixed_amount.rejected', 'PoolFixedAmountVersionConflictError']],
        hooks: 0,
      });
    }
    expect(await stored(p)).toEqual(before);
    expect((await w.send(route, 2, { body: { effective_from: inDays(200) } })).statusCode).toBe(201); // the control
  });

  it.each(ROUTES)('%s: leaving the version out is a 400 that names it, and nothing is written', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const res = await w.send(route, undefined);
    expect(res.statusCode).toBe(400);
    expect(res.body).toContain('expected_version');
    expect(await stored(p)).toEqual({ versions: [], attestations: [] });
  });

  it('⭐ with a change scheduled ahead, the version IN FORCE is refused and the NEWEST one is accepted', async () => {
    const p = freshPariwar();
    const w = await writers(p);
    expect((await w.send('emergency', null)).statusCode).toBe(201); // version 1, in force
    expect((await w.send('schedule', 1)).statusCode).toBe(201); // version 2, scheduled ahead
    const view = (await w.client.inject({ method: 'GET', url: viewUrl(p) })).json() as {
      effective_version: number;
      schedule: { version: number }[];
    };
    expect([view.effective_version, view.schedule[0]?.version]).toEqual([1, 2]);

    const body = { effective_from: new Date().toISOString() };
    expect((await w.send('emergency', view.effective_version, { body })).statusCode).toBe(409);
    expect((await w.send('emergency', view.schedule[0]!.version, { body })).statusCode).toBe(201);
  });

  it('a stale emergency that would ALSO fail the start-date rule gets the conflict, not the date refusal', async () => {
    const p = freshPariwar();
    const w = await writers(p);
    expect((await w.send('emergency', null)).statusCode).toBe(201);
    const body = { effective_from: new Date(Date.now() - DAY_MS).toISOString() };
    expect(codeOf(await w.send('emergency', null, { body }))).toBe('pool.fixed_amount_version_conflict');
    expect(codeOf(await w.send('emergency', 1, { body }))).toBe('pool.fixed_amount_emergency_backdated_before_head');
  });

  // Story 11b.18 review (`2026-12-28-704` item 2). A lost answer to the COMMIT used to end as an error with NO event and NO
  // notification, although the amount had changed.
  it.each(ROUTES)('⭐⭐ %s: the COMMIT landed and only its answer was lost — a 201, its audit event and its notification', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const since = mark(p);
    commit.armed = 'lost';
    const key = randomUUID();
    const res = await w.send(route, null, { key });
    expect(commit.armed).toBeNull();
    expect(res.statusCode).toBe(201);
    expect((await stored(p)).versions).toEqual([1]);
    expect(since()).toEqual({ audits: [[`admin_pool_fixed_amount.${route}`, null]], hooks: 1 });
    expect((await w.send(route, null, { key })).json()).toEqual(res.json()); // and it is replayed
  });

  it.each(ROUTES)('⭐ %s: a COMMIT that was undone is still an error — no version, no event, no notification; the key is free', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const since = mark(p);
    commit.armed = 'undone';
    const key = randomUUID();
    expect((await w.send(route, null, { key })).statusCode).toBe(500);
    expect((await stored(p)).versions).toEqual([]);
    expect(since()).toEqual({ audits: [], hooks: 0 });
    expect((await w.send(route, null, { key })).statusCode).toBe(201);
  });

  it.each(ROUTES)('⭐⭐ %s: Postgres cannot be asked either — a 503, ⛔ nothing claimed, and the key is ⛔ not freed', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const since = mark(p);
    const ask = deps.pool.query.bind(deps.pool) as (...args: unknown[]) => unknown;
    const unreachable = vi.spyOn(deps.pool, 'query').mockImplementation(((...args: unknown[]) =>
      String(args[0]).includes('pg_xact_status') ? Promise.reject(new Error('unreachable (test)')) : ask(...args)) as never);
    commit.armed = 'lost';
    const key = randomUUID();
    const res = await w.send(route, null, { key }).finally(() => unreachable.mockRestore());
    expect(res.statusCode).toBe(503);
    expect(codeOf(res)).toBe('pool.fixed_amount_outcome_unknown');
    expect(since()).toEqual({ audits: [], hooks: 0 });
    expect((await stored(p)).versions).toEqual([1]); // it had landed, and its answer with it: the retry reads that answer
    expect((await w.send(route, null, { key })).statusCode).toBe(201);
    expect((await stored(p)).versions).toEqual([1]);
  });

  it.each(ROUTES)('⭐⭐ %s: the same key twice returns the first answer — one version, one audit event, one notification', async (route, attestations) => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    const since = mark(p);
    const first = await w.send(route, null, { key });
    expect(first.statusCode).toBe(201);
    // The retry still carries the OLD version: it must get the first answer, so the key is checked before the version.
    const retry = await w.send(route, null, { key });
    expect(retry.statusCode).toBe(201);
    expect(retry.json()).toEqual(first.json());

    expect(since()).toEqual({ audits: [[`admin_pool_fixed_amount.${route}`, null]], hooks: 1 });
    const after = await stored(p);
    expect(after.versions).toEqual([1]);
    expect(after.attestations).toHaveLength(attestations);

    // Without the key, the same request is a conflict: the replay above came from the key and nothing else.
    expect(codeOf(await w.send(route, null))).toBe('pool.fixed_amount_version_conflict');
  });

  // Code review 2026-12-27. The key is NOT tied to the body (`optional-idempotency.ts`, its header): pinned so a change is seen.
  it.each(ROUTES)('%s: the same key with a DIFFERENT body gets the first answer, and the second change is not made', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    const first = await w.send(route, null, { key });
    expect(first.statusCode).toBe(201);
    const since = mark(p);
    const other = await w.send(route, 1, { key, body: { fixed_amount: 999 } });
    expect(other.statusCode).toBe(201);
    expect(other.json()).toEqual(first.json());
    expect(since()).toEqual({ audits: [], hooks: 0 });
    expect((await stored(p)).versions).toEqual([1]);
  });

  // Code review 2026-12-27 (AC 6). `contextOf` audits a missing display name, and it runs before the key is used: the key's
  // shape is checked first, so a bad key is a 400 with no audit event whoever sends it.
  it.each(ROUTES)('%s: a bad key from an admin with no display name is the 400, with no audit event', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const c = await td.pool.connect();
    try {
      await c.query('UPDATE users SET display_name = NULL WHERE id = $1', [w.userId]);
    } finally {
      c.release();
    }
    const since = mark(p);
    const bad = await w.send(route, null, { key: ' ' });
    expect([bad.statusCode, codeOf(bad)]).toEqual([400, 'pool.fixed_amount_idempotency_key_invalid']);
    expect(since()).toEqual({ audits: [], hooks: 0 });
    // The control: with a usable key the display name is what refuses, and that refusal IS audited.
    const good = await w.send(route, null, { key: randomUUID() });
    expect([good.statusCode, codeOf(good)]).toEqual([409, 'admin.display_name_missing']);
    expect(since()).toEqual({ audits: [['admin_pool_fixed_amount.rejected', 'AdminDisplayNameMissingError']], hooks: 0 });
    expect((await stored(p)).versions).toEqual([]);
  });

  // Code review 2026-12-27 (checklist family 3). The write routes had no denial legs of their own; the key is read inside the
  // handler, after the session, scope and permission hooks, so a key cannot get a caller past them. A valid body and a key each.
  it.each([
    ['schedule', scheduleUrl, { fixed_amount: 600, effective_from: inDays(120) }],
    [
      'emergency',
      emergencyUrl,
      { fixed_amount: 750, effective_from: new Date().toISOString(), documented_reason: 'reserve adequacy', panel_actor_ids: [randomUUID(), randomUUID()] },
    ],
  ] as const)('%s: 401 without a session, 404 without a grant, 403 without the permission — and nothing is written', async (_route, url, body) => {
    const p = freshPariwar();
    const post = (client: Client, key: string = randomUUID()) =>
      client.inject({
        method: 'POST',
        url: url(p),
        headers: { 'idempotency-key': key },
        payload: { ...body, expected_version: null },
      });
    expect((await post(makeClient(app))).statusCode).toBe(401);
    const noGrant = await authenticate({ displayName: 'No Grant' });
    expect((await post(noGrant.client)).statusCode).toBe(404);
    const helpline = await authenticate({ displayName: 'Helpline Op' });
    await grant(helpline.userId, p, 'helpline_operator');
    const denied = await post(helpline.client);
    // ⚠ The CODE too: the emergency route's step-up gate also answers 403, and this leg must fail if the permission check is removed.
    expect([denied.statusCode, codeOf(denied)]).toEqual([403, 'authz.forbidden']);
    expect(await stored(p)).toEqual({ versions: [], attestations: [] });
  });

  // The key's namespace is route + Pariwar, with no actor in it. A key that already HOLDS a recorded answer must still not get a
  // caller past the session, scope and permission hooks: they run before the handler reads the key.
  it.each(ROUTES)('⭐ %s: a key that holds a recorded answer does not let another caller read it — 401, 404 and 403 as without it', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    const first = await w.send(route, null, { key });
    expect(first.statusCode).toBe(201);
    const url = route === 'schedule' ? scheduleUrl(p) : emergencyUrl(p);
    // Any valid body will do: the three refusals come from the hooks, before the handler and the key.
    const payload =
      route === 'schedule'
        ? { expected_version: null, fixed_amount: 600, effective_from: inDays(120) }
        : {
            expected_version: null,
            fixed_amount: 750,
            effective_from: new Date().toISOString(),
            documented_reason: 'reserve adequacy',
            panel_actor_ids: [randomUUID(), randomUUID()],
          };
    const replay = (client: Client) => client.inject({ method: 'POST', url, headers: { 'idempotency-key': key }, payload });
    expect((await replay(makeClient(app))).statusCode).toBe(401);
    const noGrant = await authenticate({ displayName: 'No Grant' });
    expect((await replay(noGrant.client)).statusCode).toBe(404);
    const helpline = await authenticate({ displayName: 'Helpline Op' });
    await grant(helpline.userId, p, 'helpline_operator');
    const denied = await replay(helpline.client);
    expect([denied.statusCode, codeOf(denied)]).toEqual([403, 'authz.forbidden']);
    // The control: the person who made the change still gets the first answer.
    expect((await w.send(route, null, { key })).json()).toEqual(first.json());
  });

  // The two windows of `optional-idempotency.ts`, on the real store: a recorded answer is kept for a day, ⛔ not for the claim's
  // five minutes (a mocked store cannot show that `extendTtlSeconds` is honoured).
  it('a recorded answer is kept for about 24 hours', async () => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    expect((await w.send('schedule', null, { key })).statusCode).toBe(201);
    const row = await idempotency.createKeyedStore(td.pool).inspect(`pool-fixed-amount:schedule:${p}:${key}`);
    expect(row?.status).toBe('completed');
    const hoursLeft = ((row?.expiresAt.getTime() ?? 0) - Date.now()) / 3_600_000;
    expect(hoursLeft).toBeGreaterThan(23);
    expect(hoursLeft).toBeLessThanOrEqual(24.1);
  });

  it('a key is per route: the one used for a standard change does not replay on the emergency route', async () => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    expect((await w.send('schedule', null, { key })).statusCode).toBe(201);
    const emergency = await w.send('emergency', 1, { key });
    expect(emergency.statusCode).toBe(201);
    expect((emergency.json() as { entry: { change_type: string } }).entry.change_type).toBe('emergency');
  });

  it.each(ROUTES)('%s: a failed attempt frees its key; bad and busy keys are refused with no audit event', async (route) => {
    const p = freshPariwar();
    const w = await writers(p);
    const key = randomUUID();
    const refused = await w.send(route, 9, { key }); // refused: stale
    expect([refused.statusCode, codeOf(refused)]).toEqual([409, 'pool.fixed_amount_version_conflict']);
    expect((await w.send(route, null, { key })).statusCode).toBe(201); // the same key, corrected

    const since = mark(p);
    for (const bad of [' ', 'a, b', 'k'.repeat(256)]) {
      const res = await w.send(route, 1, { key: bad });
      expect(res.statusCode).toBe(400);
      expect(codeOf(res)).toBe('pool.fixed_amount_idempotency_key_invalid');
    }
    const busy = randomUUID();
    await idempotency.createKeyedStore(td.pool).claim(`pool-fixed-amount:${route}:${p}:${busy}`, 60);
    const res = await w.send(route, 1, { key: busy });
    expect(res.statusCode).toBe(409);
    expect(codeOf(res)).toBe('pool.fixed_amount_idempotency_in_progress');
    expect(since()).toEqual({ audits: [], hooks: 0 });
    expect((await stored(p)).versions).toEqual([1]);
  });
});
