// State-Trustee cycle-freeze surface E2E (live DB :5433) — Story 6.13 (Task 9; AC1/AC2/AC5/AC6/AC7).
//
// Drives GET/POST …/admin/cycle-freeze/{pending,decision,commit} through the REAL admin guard chain via a
// cookie-threading client. Asserts:
//   · AUTHZ (AC7) — pariwar_admin (holds cycle.freeze) passes; a state_trustee (does NOT hold it — the D-B
//     Epic-3 deferral) is denied 403; no session → 401; cross-Pariwar isolation.
//   · DECISION (AC2) — an approve vote advances the claim to state_trustee_approved.
//   · COMMIT (AC5) — 403 step_up_required without a fresh elevation; 200 with it; commits the approved set;
//     idempotent on the client-generated commit_id.
//   · TRIGGER SEAM (AC6, handler-level) — the post-commit PoolSpawnTrigger fires OUTSIDE the writer tx; a
//     trigger FAILURE does NOT roll back the committed freeze (trigger_delivered stays false, redelivery
//     self-heals); a clean fire flips trigger_delivered true + carries the frozen {claim, deceased} set.
//
// ⚠ Own-committing seed writes; fresh random pariwarId per test; events_log append-only
// ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, disasterWindow, ids, schema } from '@twt/domain';
import { createCapturingPoolSpawnTrigger, createThrowingPoolSpawnTrigger } from '@twt/jobs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { createCycleFreezeHandlers } from '../../../src/modules/claims/claims.cycle-freeze.handlers.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { deleteContributionAmounts, seedContributionAmount } from '../_contribution-amount-fixture.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps, type CapturingStepUpDelivery } from '../_setup.js';
import { seedNomineeNameCheck } from '../_nominee-name-check-fixture.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;

describe.skipIf(!hasDatabase)('State-Trustee cycle-freeze surface — E2E (:5433)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let adminStepUp: CapturingStepUpDelivery;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];
  /** Story 14.1a — the Pariwars whose disaster window (and its recorded decision) this suite COMMITTED; the `afterAll` deletes them. */
  const disasterPariwars: string[] = [];
  /** Story 7.20 — the Pariwars given a contribution amount; the `afterAll` deletes the rows. */
  const amountPariwars: string[] = [];

  /** The atomicity test's fault-injection objects share this prefix (see the `beforeAll` sweep). */
  const FAIL_MARK_PREFIX = 'twt_test_fail_mark_';
  /**
   * Every request-logger line this suite's app writes (the test-only `logStream`) — the atomicity test proves its
   * trigger FIRED by finding the trigger's own RAISE text in the 500's error line.
   */
  const logLines: string[] = [];
  const logStream = new Writable({
    write(chunk: Buffer | string, _enc, cb) {
      logLines.push(chunk.toString());
      cb();
    },
  });

  /**
   * TEST-ONLY DDL on the SHARED `claim_correction_marks` (`CREATE/DROP TRIGGER` takes a SHARE ROW EXCLUSIVE / ACCESS
   * EXCLUSIVE lock): on its own connection with a `lock_timeout`, so a busy table fails this test FAST instead of
   * queueing every other suite's writes behind it.
   */
  async function ddl(sql: string): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query("SET lock_timeout = '5s'");
      await c.query(sql);
    } finally {
      await c.query('RESET lock_timeout').catch(() => undefined);
      c.release();
    }
  }

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    adminStepUp = td.adminStepUpDelivery;
    app = await buildServer(deps, { logStream });
    // ⭐ Sweep a fault-injection trigger / function a crashed earlier run LEAKED (its `finally` never ran): a leaked
    // trigger only fails its own claim's mark, but it holds the shared table's DDL history hostage and accumulates.
    const leakedTriggers = await td.pool.query<{ tgname: string }>(
      `SELECT tgname FROM pg_trigger
        WHERE tgrelid = 'claim_correction_marks'::regclass AND NOT tgisinternal AND starts_with(tgname, $1)`,
      [FAIL_MARK_PREFIX],
    );
    for (const { tgname } of leakedTriggers.rows) await ddl(`DROP TRIGGER IF EXISTS ${tgname} ON claim_correction_marks`);
    const leakedFunctions = await td.pool.query<{ proname: string }>(
      `SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = current_schema() AND starts_with(p.proname, $1)`,
      [FAIL_MARK_PREFIX],
    );
    for (const { proname } of leakedFunctions.rows) await ddl(`DROP FUNCTION IF EXISTS ${proname}()`);
  });

  afterAll(async () => {
    await app.close();
    await deleteContributionAmounts(td.pool, amountPariwars);
    const c = await td.pool.connect();
    try {
      if (disasterPariwars.length > 0) {
        // Story 14.1a (AC1 (b)) — the committed window, its signatures, end proposals and recorded decision, and the commit rows that
        // name the window (the FKs between them bypassed by the replica role, in ONE transaction that fails LOUD).
        await c.query('BEGIN');
        try {
          await c.query("SET LOCAL session_replication_role = 'replica'");
          for (const t of ['cycle_freeze_commits', 'pariwar_disaster_window_end_proposals', 'pariwar_disaster_window_signatures', 'pariwar_disaster_windows', 'pariwar_disaster_decisions']) {
            await c.query(`DELETE FROM ${t} WHERE pariwar_id = ANY($1::uuid[])`, [disasterPariwars]);
          }
          await c.query('COMMIT');
        } catch (e) {
          // LOUD, but ⛔ leave the pooled connection inside an aborted transaction (the cleanup below would fail on it too).
          await c.query('ROLLBACK').catch(() => undefined);
          throw e;
        }
      }
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
    }
    await td.pool.end();
  });

  async function authenticate(opts: { displayName?: string | null } = {}): Promise<{ client: Client; userId: string }> {
    const email = `cf-${randomUUID()}@example.test`;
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

  async function grant(
    userId: string,
    pariwarId: string,
    role: string,
    opts: { dimension?: string; value?: string } = {},
  ): Promise<void> {
    const dimension = opts.dimension ?? 'pariwar';
    const value = opts.value ?? pariwarId;
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dimension, value],
      );
    } finally {
      c.release();
    }
  }

  /** A pariwar_admin (holds cycle.freeze) with a display name — the happy-path trustee. */
  async function pariwarAdmin(pariwarId: string): Promise<{ client: Client; userId: string }> {
    const a = await authenticate({ displayName: 'Trustee One' });
    await grant(a.userId, pariwarId, 'pariwar_admin');
    return a;
  }

  async function elevateCommit(client: Client): Promise<void> {
    const req = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext: 'cycle_freeze_commit' } });
    expect(req.statusCode).toBe(200);
    const code = adminStepUp.last?.code as string;
    const ver = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: code } });
    expect(ver.statusCode).toBe(200);
  }

  /** Seed a claim driven to `verifier_approved` via the real projector; returns its id + deceased id. */
  /**
   * @param opts.nameCheck  which Story 6.18 fixture to lay down.
   *
   * ⚠⚠ THE VARIANTS EXIST BECAUSE THE DEFAULT MADE THE GATES UNTESTABLE (code review 2026-09-20).
   * This helper called `seedNomineeNameCheck` unconditionally, so every claim it produced already
   * PASSED the AC4/AC6 gates — and ⛔ no test in this suite could construct the claim those gates
   * exist to refuse. The 409 mappings were therefore asserted nowhere at all.
   */
  async function seedApprovedClaim(
    pariwarId: string,
    opts: { nameCheck?: 'passing' | 'accountsOnly' | 'singleAccount' | 'doesNotMatch' | 'none' | 'noContact'; amount?: 'none' } = {},
  ): Promise<{ claimCaseId: string; deceasedMemberId: string }> {
    // Story 7.20 — a drive is approved only with a contribution amount in force.
    if (opts.amount !== 'none' && !amountPariwars.includes(pariwarId)) {
      amountPariwars.push(pariwarId);
      await seedContributionAmount(td.pool, pariwarId);
    }
    const claimCaseId = ids.claimId(randomUUID());
    const deceasedMemberId = ids.memberId(randomUUID());
    const scopeTx = await openScopeTx(deps, pariwarId);
    const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
      claim.projectClaimState(scopeTx.client, {
        claimCaseId, pariwarId: ids.pariwarId(pariwarId), deceasedMemberId, intakeChannels: ['helpline'], claimantActorId: null,
        eventType: eventType as never,
        payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...extra },
        actorId: null,
      });
    try {
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: String(deceasedMemberId), intake_channel: 'helpline', claimant_actor_id: null });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      await emit('verifier_review', 'verifier_approved', 'claim.verifier_approved');
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    // Story 6.18 (AC4) — approvable only with two bank accounts + a current, PASSING District
    // Admin name check. Seeded through the REAL writer, so these E2E specs keep exercising the
    // production gate rather than bypassing it.
    const variant = opts.nameCheck ?? 'passing';
    await seedNomineeNameCheck(deps, pariwarId, String(claimCaseId), {
      ...(variant === 'none' ? { skip: true } : {}),
      ...(variant === 'accountsOnly' ? { accountsOnly: true } : {}),
      ...(variant === 'singleAccount' ? { singleAccount: true } : {}),
      ...(variant === 'doesNotMatch' ? { verdicts: ['matches', 'does_not_match'] as const } : {}),
      // Story 6.19a — a passing check, and ⛔ no contact record: D14 is the ONE blocker left.
      ...(variant === 'noContact' ? { contact: 'skip' as const } : {}),
    });
    return { claimCaseId: String(claimCaseId), deceasedMemberId: String(deceasedMemberId) };
  }

  /** Seed a claim driven to `verifier_review` with a LIVE `escalated` verifier decision (AC4b setup). */
  async function seedEscalatedClaim(pariwarId: string): Promise<{ claimCaseId: string; deceasedMemberId: string }> {
    const claimCaseId = ids.claimId(randomUUID());
    const deceasedMemberId = ids.memberId(randomUUID());
    const scopeTx = await openScopeTx(deps, pariwarId);
    const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
      claim.projectClaimState(scopeTx.client, {
        claimCaseId, pariwarId: ids.pariwarId(pariwarId), deceasedMemberId, intakeChannels: ['helpline'], claimantActorId: null,
        eventType: eventType as never,
        payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...extra },
        actorId: null,
      });
    try {
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: String(deceasedMemberId), intake_channel: 'helpline', claimant_actor_id: null });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      await scopeTx.tx.insert(schema.claimVerifierDecisions).values({
        claimCaseId,
        pariwarId: ids.pariwarId(pariwarId),
        outcome: 'escalated',
        reasonCode: 'r9_routed_to_voting',
        rationaleCiphertext: null,
        actorId: randomUUID(),
        actorDisplay: 'Verifier Anita',
      });
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    return { claimCaseId: String(claimCaseId), deceasedMemberId: String(deceasedMemberId) };
  }

  async function claimState(claimCaseId: string): Promise<string> {
    const c = await td.pool.connect();
    try {
      const res = await c.query<{ current_state: string }>(`SELECT current_state FROM claims WHERE claim_case_id = $1`, [claimCaseId]);
      return res.rows[0]!.current_state;
    } finally {
      c.release();
    }
  }

  /** Every claim event type on the stream, in order — for proving a write minted ⛔ NONE. */
  async function claimEventTypes(claimCaseId: string): Promise<string[]> {
    const c = await td.pool.connect();
    try {
      const r = await c.query<{ event_type: string }>(
        `SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
        [claimCaseId],
      );
      return r.rows.map((row) => row.event_type);
    } finally {
      c.release();
    }
  }

  async function trusteeDecisionCount(claimCaseId: string): Promise<number> {
    const c = await td.pool.connect();
    try {
      const res = await c.query<{ count: string }>(
        `SELECT count(*)::text AS count FROM claim_state_trustee_decisions WHERE claim_case_id = $1`,
        [claimCaseId],
      );
      return Number(res.rows[0]!.count);
    } finally {
      c.release();
    }
  }

  /** True iff the claim's `escalated` verifier decision is still LIVE (not superseded). */
  async function escalationStillLive(claimCaseId: string): Promise<boolean> {
    const c = await td.pool.connect();
    try {
      const res = await c.query<{ superseded_at: string | null }>(
        `SELECT superseded_at FROM claim_verifier_decisions WHERE claim_case_id = $1 AND outcome = 'escalated'`,
        [claimCaseId],
      );
      return res.rows[0] !== undefined && res.rows[0].superseded_at === null;
    } finally {
      c.release();
    }
  }

  const pendingUrl = (p: string) => `/api/v1/p/${p}/admin/cycle-freeze/pending`;
  const decisionUrl = (p: string) => `/api/v1/p/${p}/admin/cycle-freeze/decision`;
  const commitUrl = (p: string) => `/api/v1/p/${p}/admin/cycle-freeze/commit`;

  it('AC7 — no session → 401', async () => {
    const pariwarId = randomUUID();
    const res = await makeClient(app).inject({ method: 'GET', url: pendingUrl(pariwarId) });
    expect(res.statusCode).toBe(401);
  });

  it('AC7 — a state_trustee (does NOT hold cycle.freeze — the D-B Epic-3 deferral) is denied 403', async () => {
    const pariwarId = randomUUID();
    const a = await authenticate({ displayName: 'Trustee Deferred' });
    await grant(a.userId, pariwarId, 'state_trustee');
    const res = await a.client.inject({ method: 'GET', url: pendingUrl(pariwarId) });
    expect(res.statusCode).toBe(403);
  });

  it('AC7 (review addendum) — cycle.freeze is checked at dimension:"pariwar"; a district-scoped grant for a role that DOES hold the key is still denied', async () => {
    const pariwarId = randomUUID();
    const a = await authenticate({ displayName: 'District-Scoped Admin' });
    // pariwar_admin's bundle DOES include cycle.freeze — but this grant is recorded at scope_dimension
    // 'district', not 'pariwar'. A narrower/different-dimension grant must never satisfy the pariwar-wide
    // gate (the [[project_rbac_geo_scope_containment]] asymmetry) — proves the dimension is truthfully
    // enforced at the route, not just documented in a comment.
    await grant(a.userId, pariwarId, 'pariwar_admin', { dimension: 'district', value: 'Patna' });
    const res = await a.client.inject({ method: 'GET', url: pendingUrl(pariwarId) });
    expect(res.statusCode).toBe(403);
  });

  it('AC7 (review addendum) — cross-Pariwar isolation: a cycle.freeze grant in Pariwar A does not authorize Pariwar B, and Pariwar B data never leaks', async () => {
    const pariwarA = randomUUID();
    const pariwarB = randomUUID();
    const adminA = await pariwarAdmin(pariwarA);
    const { claimCaseId: claimInB, deceasedMemberId: deceasedInB } = await seedApprovedClaim(pariwarB);

    // adminA holds ZERO grants in Pariwar B — scopeResolutionHook's "no enumeration oracle" posture
    // collapses "Pariwar doesn't exist" and "not a member" into 404, never even reaching the cycle.freeze
    // permission check. Never a data echo either way.
    const pending = await adminA.client.inject({ method: 'GET', url: pendingUrl(pariwarB) });
    expect(pending.statusCode).toBe(404);
    expect(pending.body).not.toContain(claimInB);
    expect(pending.body).not.toContain(deceasedInB);

    // POST decision against B's claim, scoped to B, using A's grant → same 404 (scope-resolution runs
    // before the RBAC gate on every route in this module).
    const decision = await adminA.client.inject({
      method: 'POST',
      url: decisionUrl(pariwarB),
      payload: { claim_case_id: claimInB, action: 'approve' },
    });
    expect(decision.statusCode).toBe(404);
    expect(await claimState(claimInB)).toBe('verifier_approved'); // unchanged — no cross-tenant action leaked through

    // POST commit against B → same 404 (never even reaches the permission check or the step-up gate).
    const commit = await adminA.client.inject({ method: 'POST', url: commitUrl(pariwarB), payload: { commit_id: randomUUID() } });
    expect(commit.statusCode).toBe(404);
  });

  it('AC1/AC2/AC5/AC6 — pariwar_admin lists → votes → commits (step-up-gated); trigger_delivered flips true', async () => {
    const pariwarId = randomUUID();
    const admin = await pariwarAdmin(pariwarId);
    const { claimCaseId } = await seedApprovedClaim(pariwarId);

    // AC1 — the pending list surfaces the ready claim.
    const pending = await admin.client.inject({ method: 'GET', url: pendingUrl(pariwarId) });
    expect(pending.statusCode).toBe(200);
    const list = pending.json() as { ready_to_freeze: Array<{ claim_case_id: string }> };
    expect(list.ready_to_freeze.map((c) => c.claim_case_id)).toContain(claimCaseId);
    // Story 14.1 (N9) — no window ⇒ the pending view carries `disaster_throttle: null`.
    expect((pending.json() as { disaster_throttle: unknown }).disaster_throttle).toBeNull();

    // AC2 — approve vote → state_trustee_approved.
    const vote = await admin.client.inject({ method: 'POST', url: decisionUrl(pariwarId), payload: { claim_case_id: claimCaseId, action: 'approve' } });
    expect(vote.statusCode).toBe(201);
    expect(await claimState(claimCaseId)).toBe('state_trustee_approved');

    // AC5 — commit WITHOUT step-up → 403 step_up_required.
    const commitId = randomUUID();
    const noStepUp = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(noStepUp.statusCode).toBe(403);
    expect((noStepUp.json() as { error: { code: string } }).error.code).toMatch(/step_up/);

    // AC5/AC6 — with a fresh elevation → 200; commits the approved set; the console trigger delivers.
    await elevateCommit(admin.client);
    const committed = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(committed.statusCode).toBe(200);
    const body = committed.json() as {
      committed_claim_ids: string[];
      trigger_delivered: boolean;
      idempotent_replay: boolean;
      held_count: number;
      disaster_window_id: string | null;
    };
    expect(body.committed_claim_ids).toContain(claimCaseId);
    expect(body.trigger_delivered).toBe(true);
    expect(body.idempotent_replay).toBe(false);
    // Story 14.1 (DL8, N9) — no disaster window ⇒ nothing held, no window named; the exact key set of the strict response.
    expect(body.held_count).toBe(0);
    expect(body.disaster_window_id).toBeNull();
    expect(Object.keys(body).sort()).toEqual(
      ['actor_display', 'commit_id', 'committed_at', 'committed_claim_ids', 'disaster_window_id', 'held_count', 'idempotent_replay', 'pariwar_id', 'trigger_delivered'],
    );
    expect(await claimState(claimCaseId)).toBe('approved');

    // AC5 — a re-submitted commit for the SAME commit_id is a no-op replay (needs a fresh elevation).
    await elevateCommit(admin.client);
    const replay = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(replay.statusCode).toBe(200);
    const rbody = replay.json() as { idempotent_replay: boolean; committed_claim_ids: string[] };
    expect(rbody.idempotent_replay).toBe(true);
    expect(rbody.committed_claim_ids).toContain(claimCaseId);
  });

  it('Story 14.1 (AC4, DL8) — under a disaster window (cap 1): the commit holds the rest (held_count); a second commit that month ⇒ 409 + admin_cycle_freeze.rejected', async () => {
    const pariwarId = randomUUID();
    const admin = await pariwarAdmin(pariwarId);
    const a = await seedApprovedClaim(pariwarId);
    const b = await seedApprovedClaim(pariwarId);
    for (const c of [a, b]) {
      const vote = await admin.client.inject({ method: 'POST', url: decisionUrl(pariwarId), payload: { claim_case_id: c.claimCaseId, action: 'approve' } });
      expect(vote.statusCode).toBe(201);
    }
    // Declare a cap-1 window through the domain — the route surface is the disaster-window module's own. Story 14.1a: it rests on a
    // recorded Panel decision (one trustee records, another confirms) and is signed by two Pariwar Admin accounts (DL11 A), each a real
    // `users` row with its grant (`role_grants.user_id` → `users`).
    disasterPariwars.push(pariwarId);
    const [alice, bob, t1, t2] = [randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    for (const [id, role] of [[alice, 'pariwar_admin'], [bob, 'pariwar_admin'], [t1, 'trustee_panel'], [t2, 'trustee_panel']] as const) {
      await td.pool.query(`INSERT INTO users (id, display_name) VALUES ($1, 'Test Account')`, [id]);
      createdUserIds.push(id);
      await td.pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2::uuid, $3, 'pariwar', $2::text)`, [id, pariwarId, role]);
    }
    const scopeTx = await openScopeTx(deps, pariwarId);
    let windowId = '';
    try {
      const at = await disasterWindow.readClockNow(scopeTx.tx);
      const pid = ids.pariwarId(pariwarId);
      const d = await disasterWindow.recordDisasterDecision(scopeTx.tx, {
        pariwarId: pid, actorId: t1, actorDisplay: 'Trustee One', decisionRef: 'Minute API test', maxMonthlyClaimCap: 1,
        validFrom: new Date(at.getTime() - 60_000), validUntil: new Date(at.getTime() + 200 * 24 * 3_600_000),
        summary: 'The Panel decided to pace collections after the flood.',
      });
      await disasterWindow.confirmDisasterDecision(scopeTx.tx, { pariwarId: pid, decisionId: d.decisionId, actorId: t2, actorDisplay: 'Trustee Two' });
      const w = await disasterWindow.proposeDisasterWindow(scopeTx.tx, {
        pariwarId: pid, actorId: alice, actorDisplay: 'Alice', disasterLabel: 'Flood API test',
        effectiveFrom: at, expectedDurationMonths: 2, monthlyClaimCap: 1, reason: 'Many members died in the flood.', decisionId: d.decisionId,
      });
      await disasterWindow.confirmDisasterWindow(scopeTx.tx, { pariwarId: pid, windowId: w.windowId, actorId: bob, actorDisplay: 'Bob' });
      windowId = w.windowId;
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }

    await elevateCommit(admin.client);
    const first = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: randomUUID() } });
    expect(first.statusCode).toBe(200);
    const fb = first.json() as { committed_claim_ids: string[]; held_count: number; disaster_window_id: string | null };
    expect(fb.committed_claim_ids).toHaveLength(1);
    expect(fb.held_count).toBe(1);
    expect(fb.disaster_window_id).toBe(windowId);

    td.auditSink.events.length = 0;
    await elevateCommit(admin.client);
    const second = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: randomUUID() } });
    expect(second.statusCode).toBe(409);
    const err = second.json() as { error: { code: string; message: string; details?: { monthly_claim_cap: number; waiting_count: number } } };
    expect(err.error.code).toBe('cycle_freeze.disaster_budget_used');
    expect(err.error.message).toMatch(/left for a later commit/);
    expect(err.error.message).not.toMatch(/month\.$|next month/); // ⛔ a date-shaped promise (PQ1 / PQ3 are the Panel's)
    expect(td.auditSink.events.some((e) => e.type === 'admin_cycle_freeze.rejected')).toBe(true);
    expect(td.auditSink.events.some((e) => e.type === 'admin_cycle_freeze.committed')).toBe(false);
    const held = fb.committed_claim_ids.includes(a.claimCaseId) ? b : a;
    expect(await claimState(held.claimCaseId)).toBe('state_trustee_approved');
    // AC6 — the pending view shows the pacing (a preview): the cap, this month's count, nothing left, and the held claim.
    const pend = await admin.client.inject({ method: 'GET', url: pendingUrl(pariwarId) });
    expect(pend.statusCode).toBe(200);
    expect((pend.json() as { disaster_throttle: unknown }).disaster_throttle).toEqual({
      window_id: windowId,
      monthly_claim_cap: 1,
      committed_this_month: 1,
      remaining: 0,
      would_hold_claim_ids: [held.claimCaseId],
    });
  });

  // ── AC6 handler-level: the trigger fires post-commit + a failure never rolls back the freeze ──

  /** A minimal fake request for the handler (the route chain is proven above; here we inject the trigger). */
  function fakeReq(pariwarId: string, actorId: string, commitId: string): unknown {
    const reply = { status: () => reply };
    return {
      req: { scopeTx: { pariwarId }, requestContext: { actorId, traceId: `trace-${randomUUID()}` }, body: { commit_id: commitId } },
      reply,
    };
  }

  async function seedTrusteeUser(displayName: string): Promise<string> {
    const id = randomUUID();
    createdUserIds.push(id);
    const c = await td.pool.connect();
    try {
      await c.query(`INSERT INTO users (id, identity_type, status, display_name) VALUES ($1, 'admin', 'active', $2)`, [id, displayName]);
    } finally {
      c.release();
    }
    return id;
  }

  /** Drive a claim to state_trustee_approved (approved vote) so the commit has something to commit. */
  async function seedFrozenApprovedClaim(pariwarId: string, actorId: string, opts: { amount?: 'none' } = {}): Promise<string> {
    const { claimCaseId, deceasedMemberId } = await seedApprovedClaim(pariwarId, opts);
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      await claim.voteOnFrozenClaim(scopeTx.client, {
        claimCaseId: ids.claimId(claimCaseId), pariwarId: ids.pariwarId(pariwarId), reasonCode: null, rationaleCiphertext: null,
        actorId, actorDisplay: 'Trustee One', actor: 'trustee', outcome: 'approved',
      });
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    void deceasedMemberId;
    return claimCaseId;
  }

  it('AC6 — a clean trigger fires post-commit with the frozen set + flips trigger_delivered true', async () => {
    const pariwarId = randomUUID();
    const actorId = await seedTrusteeUser('Trustee One');
    const claimCaseId = await seedFrozenApprovedClaim(pariwarId, actorId);
    const capturing = createCapturingPoolSpawnTrigger();
    const handlers = createCycleFreezeHandlers(deps, capturing.trigger);
    const { req, reply } = fakeReq(pariwarId, actorId, randomUUID()) as { req: never; reply: never };

    const res = (await handlers.postCommit(req, reply)) as { trigger_delivered: boolean; committed_claim_ids: string[] };
    expect(res.committed_claim_ids).toContain(claimCaseId);
    expect(res.trigger_delivered).toBe(true);
    // The trigger fired ONCE, post-commit, carrying the frozen {claim, deceased} set.
    expect(capturing.payloads).toHaveLength(1);
    expect(capturing.payloads[0]!.frozen_claims.map((f) => f.claim_case_id)).toContain(claimCaseId);
    expect(await claimState(claimCaseId)).toBe('approved');
  });

  it('⭐⭐ Story 7.20 — no contribution amount: 409 in plain words, nothing recorded, no spawn, one audit event; once it is set the SAME press approves', async () => {
    const pariwarId = randomUUID();
    const admin = await pariwarAdmin(pariwarId);
    const claimCaseId = await seedFrozenApprovedClaim(pariwarId, admin.userId, { amount: 'none' });
    const commitId = randomUUID();
    const commitRows = async () => (await td.pool.query('SELECT 1 FROM cycle_freeze_commits WHERE pariwar_id = $1', [pariwarId])).rows.length;
    const events = await claimEventTypes(claimCaseId);
    const decisions = await trusteeDecisionCount(claimCaseId);

    // Over HTTP: the words the trustee reads.
    const from = td.auditSink.events.length;
    await elevateCommit(admin.client);
    const refused = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(refused.statusCode).toBe(409);
    expect((refused.json() as { error: { code: string; message: string } }).error).toMatchObject({
      code: 'cycle_freeze.contribution_amount_not_set',
      message:
        'No contribution amount is set for this Pariwar yet, so no drive can be approved. Nothing was approved and the claims stay as they are. Two trustees must set the amount first; then approve again.',
    });
    const lines = td.auditSink.events.slice(from).filter((e) => e.type.startsWith('admin_cycle_freeze.'));
    expect(lines.map((e) => [e.type, e.context])).toEqual([
      ['admin_cycle_freeze.rejected', { commit_id: commitId, action: 'commit', reason: 'contribution_amount_not_set' }],
    ]);

    // At the handler, with a trigger that records: it is never called.
    const capturing = createCapturingPoolSpawnTrigger();
    const handlers = createCycleFreezeHandlers(deps, capturing.trigger);
    const { req, reply } = fakeReq(pariwarId, admin.userId, commitId) as { req: never; reply: never };
    await expect(handlers.postCommit(req, reply)).rejects.toMatchObject({ code: 'cycle_freeze.contribution_amount_not_set' });
    expect(capturing.payloads).toEqual([]);
    expect(await claimState(claimCaseId)).toBe('state_trustee_approved');
    expect(await claimEventTypes(claimCaseId)).toEqual(events);
    expect(await trusteeDecisionCount(claimCaseId)).toBe(decisions);
    expect(await commitRows()).toBe(0);

    amountPariwars.push(pariwarId);
    // Two trustees set it (Story 7.21): while it only WAITS, the same press is still refused. ⚠ The Pariwar Admin who approves drives cannot.
    const amountUrl = `/api/v1/p/${pariwarId}/admin/pool-fixed-amount/proposals`;
    const payload = { expected_version: null, fixed_amount: 310, reason: 'the first amount' };
    expect((await admin.client.inject({ method: 'POST', url: `${amountUrl}/first`, payload })).statusCode).toBe(403);
    const [one, other] = [await authenticate({ displayName: 'Trustee One' }), await authenticate({ displayName: 'Trustee Two' })];
    for (const t of [one, other]) await grant(t.userId, pariwarId, 'trustee_panel');
    const entered = await one.client.inject({ method: 'POST', url: `${amountUrl}/first`, payload });
    expect(entered.statusCode, entered.body).toBe(201);
    await elevateCommit(admin.client);
    expect((await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } })).statusCode).toBe(409);
    const set = await other.client.inject({ method: 'POST', url: `${amountUrl}/${(entered.json() as { proposal_id: string }).proposal_id}/approve` });
    expect(set.statusCode, set.body).toBe(201);
    await elevateCommit(admin.client);
    const approved = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(approved.statusCode, approved.body).toBe(200);
    expect(approved.json()).toMatchObject({ committed_claim_ids: [claimCaseId], idempotent_replay: false });
    expect(await claimState(claimCaseId)).toBe('approved');

    // AC 4: the recorded approval is replayed, never judged again, even with no amount left.
    await deleteContributionAmounts(td.pool, [pariwarId]);
    await elevateCommit(admin.client);
    const replay = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: commitId } });
    expect(replay.statusCode, replay.body).toBe(200);
    expect(replay.json()).toMatchObject({ committed_claim_ids: [claimCaseId], idempotent_replay: true });
    // Control: a NEW approval is refused now, so the replay above did not pass because an amount was still there.
    await elevateCommit(admin.client);
    const fresh = await admin.client.inject({ method: 'POST', url: commitUrl(pariwarId), payload: { commit_id: randomUUID() } });
    expect(fresh.statusCode, fresh.body).toBe(409);
  });

  it('AC6 — a trigger FAILURE never rolls back the committed freeze; trigger_delivered stays false', async () => {
    const pariwarId = randomUUID();
    const actorId = await seedTrusteeUser('Trustee One');
    const claimCaseId = await seedFrozenApprovedClaim(pariwarId, actorId);
    const handlers = createCycleFreezeHandlers(deps, createThrowingPoolSpawnTrigger());
    const { req, reply } = fakeReq(pariwarId, actorId, randomUUID()) as { req: never; reply: never };

    const res = (await handlers.postCommit(req, reply)) as { trigger_delivered: boolean; committed_claim_ids: string[] };
    // The freeze COMMITTED durably despite the trigger throwing (best-effort, outside the writer tx).
    expect(res.committed_claim_ids).toContain(claimCaseId);
    expect(res.trigger_delivered).toBe(false); // redelivery self-heals
    expect(await claimState(claimCaseId)).toBe('approved');

    // The durable record persists with trigger_delivered = false.
    const c = await td.pool.connect();
    try {
      const row = await c.query<{ trigger_delivered: boolean }>(
        `SELECT trigger_delivered FROM cycle_freeze_commits WHERE pariwar_id = $1`,
        [pariwarId],
      );
      expect(row.rows[0]!.trigger_delivered).toBe(false);
    } finally {
      c.release();
    }
  });

  it('AC6 (review addendum) — a retry of the SAME commit_id after a failed trigger redelivers it', async () => {
    const pariwarId = randomUUID();
    const actorId = await seedTrusteeUser('Trustee One');
    const claimCaseId = await seedFrozenApprovedClaim(pariwarId, actorId);
    const commitId = randomUUID();

    // First attempt: the DB commit succeeds, but the trigger throws — trigger_delivered stays false.
    const failing = createCycleFreezeHandlers(deps, createThrowingPoolSpawnTrigger());
    const { req: reqA, reply: replyA } = fakeReq(pariwarId, actorId, commitId) as { req: never; reply: never };
    const first = (await failing.postCommit(reqA, replyA)) as { trigger_delivered: boolean; idempotent_replay: boolean };
    expect(first.trigger_delivered).toBe(false);
    expect(first.idempotent_replay).toBe(false);

    // A client retry of the SAME commit_id — necessarily an idempotent replay at the DB layer — must still
    // redeliver the trigger (the bug this addendum fixes: the original condition skipped delivery whenever
    // idempotent_replay was true, which is exactly the case on every retry after a first-attempt failure).
    const capturing = createCapturingPoolSpawnTrigger();
    const retrying = createCycleFreezeHandlers(deps, capturing.trigger);
    const { req: reqB, reply: replyB } = fakeReq(pariwarId, actorId, commitId) as { req: never; reply: never };
    const second = (await retrying.postCommit(reqB, replyB)) as {
      trigger_delivered: boolean;
      idempotent_replay: boolean;
      committed_claim_ids: string[];
    };
    expect(second.idempotent_replay).toBe(true);
    expect(second.trigger_delivered).toBe(true);
    expect(second.committed_claim_ids).toContain(claimCaseId);
    expect(capturing.payloads).toHaveLength(1);
    expect(capturing.payloads[0]!.frozen_claims.map((f) => f.claim_case_id)).toContain(claimCaseId);
  });

  it('AC6 (review addendum) — concurrent retries of the SAME commit_id never both fire the trigger', async () => {
    const pariwarId = randomUUID();
    const actorId = await seedTrusteeUser('Trustee One');
    const claimCaseId = await seedFrozenApprovedClaim(pariwarId, actorId);
    const commitId = randomUUID();

    // A SLOW capturing trigger — widens the race window the session-lock fix must close: without it, two
    // concurrent requests both reading trigger_delivered=false before either flips it would both invoke this.
    const firedPayloads: Array<{ claim_case_id: string }[]> = [];
    let inFlight = 0;
    let maxConcurrentInFlight = 0;
    const slowCapturingTrigger = async (payload: { frozen_claims: { claim_case_id: string }[] }): Promise<void> => {
      inFlight += 1;
      maxConcurrentInFlight = Math.max(maxConcurrentInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 150));
      firedPayloads.push(payload.frozen_claims);
      inFlight -= 1;
    };
    const handlersA = createCycleFreezeHandlers(deps, slowCapturingTrigger);
    const handlersB = createCycleFreezeHandlers(deps, slowCapturingTrigger);
    const { req: reqA, reply: replyA } = fakeReq(pariwarId, actorId, commitId) as { req: never; reply: never };
    const { req: reqB, reply: replyB } = fakeReq(pariwarId, actorId, commitId) as { req: never; reply: never };

    const [resA, resB] = await Promise.all([handlersA.postCommit(reqA, replyA), handlersB.postCommit(reqB, replyB)]);
    const a = resA as { trigger_delivered: boolean; committed_claim_ids: string[] };
    const b = resB as { trigger_delivered: boolean; committed_claim_ids: string[] };

    // Both requests commit the SAME claim set (idempotent at the DB layer) — never a double-approve.
    expect(a.committed_claim_ids).toContain(claimCaseId);
    expect(b.committed_claim_ids).toContain(claimCaseId);
    // The lock genuinely serialized the two attempts (not merely lucky timing) — the slow trigger's
    // in-flight counter never exceeded 1 concurrent invocation.
    expect(maxConcurrentInFlight).toBe(1);
    // The trigger fired EXACTLY ONCE across both concurrent requests.
    expect(firedPayloads).toHaveLength(1);
    expect(firedPayloads[0]!.map((f) => f.claim_case_id)).toContain(claimCaseId);
    expect(await claimState(claimCaseId)).toBe('approved');
  });

  // ── Two-authority atomicity under forced failure (AC0 — review addendum) ───────────────────
  // voteOnFrozenClaim / routeToR9 / resolveEscalation each write a lifecycle event (or, for routing,
  // nothing) THEN the claim_state_trustee_decisions metadata row, in ONE scope-tx. Patching
  // `scopeTx.client.query` to reject the metadata-row insert forces a genuine mid-transaction failure —
  // everything else passes through to the real connection — proving the WHOLE transaction rolls back,
  // never an event-only or metadata-only survivor (the verifier-decision.spec.ts AC0 precedent, ported).

  /** Wrap a live pg client so any query whose text matches `pattern` rejects; everything else passes
   *  through unchanged. Returns a restore function. */
  function forceQueryFailure(client: import('pg').PoolClient, pattern: RegExp): () => void {
    const real = client.query.bind(client);
    (client as unknown as { query: unknown }).query = (...args: unknown[]) => {
      const first = args[0];
      const text = typeof first === 'string' ? first : (first as { text?: string } | undefined)?.text;
      if (typeof text === 'string' && pattern.test(text)) {
        return Promise.reject(new Error('forced failure (test)'));
      }
      return (real as (...a: unknown[]) => unknown)(...args);
    };
    return () => {
      (client as unknown as { query: unknown }).query = real;
    };
  }

  it('AC0/AC2 (review addendum) — a forced decision-row-insert failure rolls back voteOnFrozenClaim\'s WHOLE transaction (no orphan freeze event survives)', async () => {
    const pariwarId = randomUUID();
    const { claimCaseId } = await seedApprovedClaim(pariwarId);
    const beforeState = await claimState(claimCaseId);

    const scopeTx = await openScopeTx(deps, pariwarId);
    const restore = forceQueryFailure(scopeTx.client, /insert into "claim_state_trustee_decisions"/i);
    let threw = false;
    try {
      await claim.voteOnFrozenClaim(scopeTx.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        reasonCode: null,
        rationaleCiphertext: null,
        actorId: randomUUID(),
        actorDisplay: 'Forced Failure Test',
        actor: 'trustee',
        outcome: 'approved',
      });
    } catch {
      threw = true;
    } finally {
      restore();
      await closeScopeTx(scopeTx, false);
    }
    expect(threw).toBe(true);

    // Neither the freeze-open event NOR the approve-vote event survived — the metadata-row failure rolled
    // back BOTH lifecycle events written earlier in this same transaction.
    expect(await claimState(claimCaseId)).toBe(beforeState); // still verifier_approved, not state_trustee_freeze/approved
    expect(await trusteeDecisionCount(claimCaseId)).toBe(0);
  });

  it('AC0/AC4 (review addendum) — a forced decision-row-insert failure rolls back routeToR9 cleanly (no partial routing row survives)', async () => {
    const pariwarId = randomUUID();
    const { claimCaseId } = await seedApprovedClaim(pariwarId);

    const scopeTx = await openScopeTx(deps, pariwarId);
    const restore = forceQueryFailure(scopeTx.client, /insert into "claim_state_trustee_decisions"/i);
    let threw = false;
    try {
      await claim.routeToR9(scopeTx.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        reasonCode: 'r9_special_case',
        rationaleCiphertext: null,
        actorId: randomUUID(),
        actorDisplay: 'Forced Failure Test',
        actor: 'trustee',
      });
    } catch {
      threw = true;
    } finally {
      restore();
      await closeScopeTx(scopeTx, false);
    }
    expect(threw).toBe(true);
    expect(await trusteeDecisionCount(claimCaseId)).toBe(0);

    // No partial garbage was left behind — a clean retry succeeds normally.
    const scopeTx2 = await openScopeTx(deps, pariwarId);
    let ok2 = false;
    try {
      await claim.routeToR9(scopeTx2.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        reasonCode: 'r9_special_case',
        rationaleCiphertext: null,
        actorId: randomUUID(),
        actorDisplay: 'Retry',
        actor: 'trustee',
      });
      ok2 = true;
    } finally {
      await closeScopeTx(scopeTx2, ok2);
    }
    expect(ok2).toBe(true);
    expect(await trusteeDecisionCount(claimCaseId)).toBe(1);
  });

  it('AC0/AC4b (review addendum) — a forced decision-row-insert failure rolls back resolveEscalation\'s WHOLE transaction (supersession + verdict event both undo)', async () => {
    const pariwarId = randomUUID();
    const { claimCaseId } = await seedEscalatedClaim(pariwarId);
    const beforeState = await claimState(claimCaseId);

    const scopeTx = await openScopeTx(deps, pariwarId);
    const restore = forceQueryFailure(scopeTx.client, /insert into "claim_state_trustee_decisions"/i);
    let threw = false;
    try {
      await claim.resolveEscalation(scopeTx.client, {
        claimCaseId: ids.claimId(claimCaseId),
        pariwarId: ids.pariwarId(pariwarId),
        reasonCode: null,
        rationaleCiphertext: null,
        actorId: randomUUID(),
        actorDisplay: 'Forced Failure Test',
        actor: 'trustee',
        outcome: 'approved',
      });
    } catch {
      threw = true;
    } finally {
      restore();
      await closeScopeTx(scopeTx, false);
    }
    expect(threw).toBe(true);

    // The atomic supersession of the escalated verifier decision did NOT survive — it's still LIVE — and
    // the verdict event (claim.verifier_approved) did not advance the claim's state either.
    expect(await escalationStillLive(claimCaseId)).toBe(true);
    expect(await claimState(claimCaseId)).toBe(beforeState); // still verifier_review
    expect(await trusteeDecisionCount(claimCaseId)).toBe(0);
  });

  // ── Story 6.18 (AC4/AC6/AC11) — the gates and the RETURN, over HTTP ───────────────────
  //
  // ⭐⭐ EVERYTHING BELOW WAS ABSENT AT EVERY LAYER (code review 2026-09-20, chunk 5). A
  // `grep -rln return_to_district_admin` over `apps` and `packages` returned four files, and the
  // only TEST among them was a mocked-client UI test — so the 201, the required-note 400, every 409
  // code and the `admin_cycle_freeze.returned` audit line (which AC11 calls *the trail*, because
  // the return mints ⛔ no event) were proven nowhere. Likewise the AC4/AC6 gates: every `seedClaim`
  // called the name-check fixture unconditionally, so ⛔ no test could even construct the claim the
  // gates exist to refuse.
  describe('the nominee name-check gates and the return loop (Story 6.18)', () => {
    it('⛔ AC4 — approving a claim with NO check is a 409 `nominee_name_check_required`', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId, { nameCheck: 'accountsOnly' });
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'approve' },
      });
      expect(res.statusCode).toBe(409);
      expect((res.json() as { error: { code: string } }).error.code).toBe(
        'cycle_freeze.nominee_name_check_required',
      );
      // ⛔ AND THE CLAIM DID NOT MOVE. A refused approval must leave no trace of a half-approval.
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
    });

    it('⭐ Story 6.19a (D14) — approving a claim with ⛔ no contact record is a 409 `cycle_freeze.claim_contact_required`, and the claim does ⛔ not move', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId, { nameCheck: 'noContact' });
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'approve' },
      });
      expect(res.statusCode, res.body).toBe(409);
      const body = res.json() as { error: { code: string; details: { reason: string } } };
      expect(body.error.code).toBe('cycle_freeze.claim_contact_required');
      expect(body.error.details.reason).toBe('no_record');
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
    });

    it('⛔ AC6 — approving a claim with ONE account is a 409 `bank_details_required`, ⛔ never a denial', async () => {
      // `-226` cl.7: a claim filed without both accounts WAITS. It is never refused for it, and the
      // error code + message must not read as a rejection.
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId, { nameCheck: 'singleAccount' });
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'approve' },
      });
      expect(res.statusCode).toBe(409);
      const body = res.json() as { error: { code: string; message: string } };
      expect(body.error.code).toBe('cycle_freeze.bank_details_required');
      expect(body.error.message.toLowerCase()).toContain('waits');
      expect(body.error.message.toLowerCase()).not.toContain('reject');
    });

    it('⛔ AC4 — a `does_not_match` check blocks the approval, and the claim is ⛔ NOT denied', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId, {
        nameCheck: 'doesNotMatch',
      });
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'approve' },
      });
      expect(res.statusCode).toBe(409);
      expect((res.json() as { error: { code: string } }).error.code).toBe(
        'cycle_freeze.nominee_name_check_required',
      );
      // ⭐⭐ `-226` cl.6 — A NAME IS NEVER A GROUND FOR DENIAL. The claim stays exactly where it was.
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
    });

    it('⛔ AC11 — a bare RETURN with no reason code is a 400 that names the RETURN, ⛔ not R9', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'return_to_district_admin' },
      });
      expect(res.statusCode).toBe(400);
      // ⚠ The message used to call every non-deny outcome a "route-to-R9 decision".
      expect(JSON.stringify(res.json())).toContain('return-to-District-Admin');
    });

    it('⛔ Story 6.19b (AC16) — a RETURN with ⛔ no `must_act` is a 400, and nothing is written', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'the holder name on account 2 is not the declared nominee',
        },
      });
      expect(res.statusCode).toBe(400);
      expect(JSON.stringify(res.json())).toContain('must_act');
      expect(await trusteeDecisionCount(claimCaseId)).toBe(0);
    });

    it('⭐ Story 6.19b (AC16, AC2) — the RETURN writes its mark and opens the first run (one mark, one open run per return)', async () => {
      const pariwarId = randomUUID();
      for (const mustAct of ['family', 'staff'] as const) {
        const { claimCaseId } = await seedApprovedClaim(pariwarId);
        const pa = await pariwarAdmin(pariwarId);
        td.auditSink.events.length = 0;
        const res = await pa.client.inject({
          method: 'POST',
          url: decisionUrl(pariwarId),
          payload: {
            claim_case_id: claimCaseId,
            action: 'return_to_district_admin',
            reason_code: 'other',
            rationale: 'please get the account 2 holder name corrected',
            must_act: mustAct,
          },
        });
        expect(res.statusCode).toBe(201);
        const marks = await td.pool.query<{ must_act: string; set_by_role: string; is_return_mark: boolean; note_ciphertext: string | null }>(
          'SELECT must_act, set_by_role, is_return_mark, note_ciphertext FROM claim_correction_marks WHERE claim_case_id = $1',
          [claimCaseId],
        );
        expect(marks.rows).toEqual([{ must_act: mustAct, set_by_role: 'pariwar_admin', is_return_mark: true, note_ciphertext: null }]);
        const runs = await td.pool.query<{ kind: string; ended_at: Date | null }>(
          'SELECT kind, ended_at FROM claim_correction_runs WHERE claim_case_id = $1',
          [claimCaseId],
        );
        expect(runs.rows).toEqual([{ kind: mustAct, ended_at: null }]);
        const line = td.auditSink.events.find((e) => e.type === 'admin_cycle_freeze.returned');
        expect(line?.context).toMatchObject({ must_act: mustAct });
      }
    });

    it('⭐ Story 6.19b (AC16, AC2) — the mark is IN THE RETURN\'S TRANSACTION: a mark write that fails rolls the return back (⛔ no return row, ⛔ no mark, ⛔ no run)', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      // TEST-ONLY fault injection: a trigger that fails the mark INSERT for THIS claim alone (every other suite's
      // claim passes through untouched), dropped in `finally`. The return row is written FIRST in the same handler,
      // so a return row surviving here would mean the two writes were ⛔ not one transaction.
      // ⚠ The DDL runs with a `lock_timeout` (`ddl`), and a trigger a crashed run leaks is swept in `beforeAll`.
      const fn = `${FAIL_MARK_PREFIX}${randomUUID().replace(/-/g, '')}`;
      await ddl(
        `CREATE FUNCTION ${fn}() RETURNS trigger LANGUAGE plpgsql AS $fn$
         BEGIN
           IF NEW.claim_case_id = '${claimCaseId}'::uuid THEN RAISE EXCEPTION 'test: the mark write fails'; END IF;
           RETURN NEW;
         END $fn$`,
      );
      const returnPayload = {
        claim_case_id: claimCaseId,
        action: 'return_to_district_admin',
        reason_code: 'other',
        rationale: 'please get the account 2 holder name corrected',
        must_act: 'family',
      } as const;
      let status: number;
      const logFrom = logLines.length;
      try {
        await ddl(`CREATE TRIGGER ${fn} BEFORE INSERT ON claim_correction_marks FOR EACH ROW EXECUTE FUNCTION ${fn}()`);
        const res = await pa.client.inject({ method: 'POST', url: decisionUrl(pariwarId), payload: returnPayload });
        status = res.statusCode;
      } finally {
        await ddl(`DROP TRIGGER IF EXISTS ${fn} ON claim_correction_marks`);
        await ddl(`DROP FUNCTION IF EXISTS ${fn}()`);
      }
      expect(status).toBe(500);
      // ⭐ Non-vacuity: the 500 IS the trigger's — the error line carries the trigger's SQLSTATE `P0001`
      // (`raise_exception`, which only a RAISE EXCEPTION produces). Read a tick later: the line may land after
      // `inject` resolves. Story 14.7a (AC10 / D5): this leg read the RAISE TEXT until the `err` serializer stopped
      // writing a driver error's message (it carries bound values) — the same fact, now proven by the code, and the
      // text's ABSENCE is asserted too.
      await new Promise(setImmediate);
      const errorLines = logLines.slice(logFrom).join('\n');
      expect(errorLines, "the 500's error line carries the trigger's SQLSTATE").toContain('"code":"P0001"');
      expect(errorLines, "⛔ a driver error's message in a log line (D5)").not.toContain('test: the mark write fails');
      expect(await trusteeDecisionCount(claimCaseId), 'the return rolled back with its mark').toBe(0);
      const marks = await td.pool.query('SELECT 1 FROM claim_correction_marks WHERE claim_case_id = $1', [claimCaseId]);
      expect(marks.rows).toHaveLength(0);
      const runs = await td.pool.query('SELECT 1 FROM claim_correction_runs WHERE claim_case_id = $1', [claimCaseId]);
      expect(runs.rows).toHaveLength(0);
      // ⭐ And with the trigger gone, the SAME request succeeds — nothing else about it was failing.
      const retry = await pa.client.inject({ method: 'POST', url: decisionUrl(pariwarId), payload: returnPayload });
      expect(retry.statusCode, retry.body).toBe(201);
      expect(await trusteeDecisionCount(claimCaseId)).toBe(1);
    });

    it('⛔ AC11 — a RETURN with a code but NO note is a 400 (`-227` cl.10 requires the note)', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'return_to_district_admin', reason_code: 'other' },
      });
      expect(res.statusCode).toBe(400);
      expect(JSON.stringify(res.json()).toLowerCase()).toContain('note is required');
    });

    it('⭐ AC11 — a RETURN is 201, METADATA-ONLY, and mints ⛔ NO claim event', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      const before = await claimEventTypes(claimCaseId);

      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'the holder name on account 2 is not the declared nominee',
          must_act: 'family',
        },
      });
      expect(res.statusCode).toBe(201);
      const body = res.json() as { phase: string; outcome: string; claim_state: string };
      expect(body.phase).toBe('correction_return');
      expect(body.outcome).toBe('returned_for_correction');

      // ⭐⭐ THE THREE ABSENCES THAT MAKE THIS ⛔ NOT A DENIAL (AC11). The claim's state is
      // unchanged, ⛔ no new event was minted — for the return OR for the freeze it must not open —
      // and ⛔ no appeal flow started.
      expect(body.claim_state).toBe('verifier_approved');
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
      expect(await claimEventTypes(claimCaseId)).toEqual(before);
      expect(await claimEventTypes(claimCaseId)).not.toContain('claim.state_trustee_frozen');
      expect(await claimEventTypes(claimCaseId)).not.toContain('claim.appeal_stage1_initiated');
    });

    it('⭐ AC11 — the RETURN writes `admin_cycle_freeze.returned`, which with no event IS the trail', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      td.auditSink.events.length = 0;

      await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'please get the account 2 holder name corrected',
          must_act: 'family',
        },
      });

      const line = td.auditSink.events.find((e) => e.type === 'admin_cycle_freeze.returned');
      expect(line, 'the return must leave an audit line — it is the only trail').toBeDefined();
      // ⭐ IT NAMES THE CLAIM. `emitAuthAudit` hashes `context` and `audit_log_entries` has no
      // context column, so without a `resourceLocator` the row is stored against `user:<actorId>`
      // and an auditor cannot tell WHICH claim was returned.
      expect(line?.resourceLocator).toBe(`claim:${claimCaseId.toLowerCase()}`);
      // ⛔ AND IT CARRIES NO NOTE. The note is the Pariwar Admin's encrypted rationale; an audit
      // line is not the place for it.
      expect(JSON.stringify(line)).not.toContain('corrected');
    });

    it('⛔ AC11 — a RETURNED claim cannot be APPROVED until it is resubmitted (409 awaiting_correction)', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'corrections needed',
          must_act: 'family',
        },
      });

      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'approve' },
      });
      expect(res.statusCode).toBe(409);
      expect((res.json() as { error: { code: string } }).error.code).toBe(
        'cycle_freeze.awaiting_correction',
      );
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
    });

    it('⛔ AC11 — a claim OUTSIDE the returnable states is a 409 `not_returnable`, and nothing is written', async () => {
      // `TRUSTEE_RETURNABLE_STATES` is `verifier_approved` / `reversed` / `state_trustee_freeze`. A
      // claim still in `verifier_review` has not reached the Pariwar Admin — there is nothing of
      // theirs to send back. (The deferral that asked for this test, 2026-09-22, said the whole return
      // loop was untested over HTTP; ⛔ only this code was.)
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedEscalatedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      const before = await claimEventTypes(claimCaseId);
      td.auditSink.events.length = 0;

      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'too early to return',
          must_act: 'family',
        },
      });
      expect(res.statusCode).toBe(409);
      const body = res.json() as { error: { code: string; details?: { state?: string } } };
      expect(body.error.code).toBe('cycle_freeze.not_returnable');
      expect(body.error.details?.state).toBe('verifier_review');

      // ⛔ A refused return leaves no trace: no state move, no event, no decision row, no audit line.
      expect(await claimState(claimCaseId)).toBe('verifier_review');
      expect(await claimEventTypes(claimCaseId)).toEqual(before);
      expect(await trusteeDecisionCount(claimCaseId)).toBe(0);
      expect(td.auditSink.events.find((e) => e.type === 'admin_cycle_freeze.returned')).toBeUndefined();
    });

    it('⛔ AC11 — a return and a route-to-R9 cannot coexist (409 exclusion_conflict)', async () => {
      const pariwarId = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarId);
      const pa = await pariwarAdmin(pariwarId);
      await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'corrections needed',
          must_act: 'family',
        },
      });

      // ⚠ An R9 routing on a returned claim would produce a claim neither path could clear: R9
      // approve lifts only the ROUTING row, and after D1 `state_trustee_approved` is neither
      // returnable nor votable.
      const res = await pa.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarId),
        payload: { claim_case_id: claimCaseId, action: 'route_to_r9', reason_code: 'r9_special_case' },
      });
      expect(res.statusCode).toBe(409);
      expect((res.json() as { error: { code: string } }).error.code).toBe(
        'cycle_freeze.exclusion_conflict',
      );
    });

    it('⛔ checklist family 3 — a Pariwar B session cannot RETURN a Pariwar A claim', async () => {
      // The in-repo template: grant in B, act on a claim under A, expect a refusal.
      const pariwarA = randomUUID();
      const pariwarB = randomUUID();
      const { claimCaseId } = await seedApprovedClaim(pariwarA);
      const paB = await pariwarAdmin(pariwarB);

      const res = await paB.client.inject({
        method: 'POST',
        url: decisionUrl(pariwarB),
        payload: {
          claim_case_id: claimCaseId,
          action: 'return_to_district_admin',
          reason_code: 'other',
          rationale: 'cross-tenant attempt',
          must_act: 'family',
        },
      });
      // ⛔ 404, ⛔ never 200 — and the claim under A is untouched.
      expect([403, 404]).toContain(res.statusCode);
      expect(await claimState(claimCaseId)).toBe('verifier_approved');
    });
  });
});
