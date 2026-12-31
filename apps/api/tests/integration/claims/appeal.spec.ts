// Internal 3-stage appeal WRITE surface E2E (live DB :5433) — Story 6.16 (Task 11; AC1–AC10; 6.16 review
// finding P14 — no apps/api route-level test existed for any appeal endpoint before this file).
//
// Drives the member-app + admin appeal routes through the REAL guard chain (member JWT / admin passkey
// cookie session) via `app.inject`. Focus — exactly the gaps the 6.16 code review flagged as untested at the
// HTTP layer:
//   · D-D reviewer-conflict is rejected end-to-end (409 `appeal.reviewer_conflict`) — the ORIGINAL verifier
//     is blocked from Stage-1 review by the API before the domain writer is ever reached.
//   · The D-G go-live gate fails-closed (503 `appeal.pending_legal_review`) on every ADJUDICATION write for a
//     Pariwar still pending legal review — but NEVER blocks member-initiate (D-G's explicit carve-out).
//   · Step-up gating on Stage-2 finalize / Stage-3 decide (403 `auth.step_up_required` without a fresh
//     elevation; success with one).
//   · RBAC: a state_trustee (does not hold any appeal key) is denied 403; a district_admin (holds ONLY
//     `claim.appeal_review`) CAN read the admin case model — the P3 fix for the GET-case permission gap that
//     previously locked Stage-1 reviewers out of the case they must review.
//   · Ownership (IDOR guard, the P1 fix): a member cannot initiate/view the appeal-status of ANOTHER
//     member's claim (404, no cross-claim existence oracle).
//   · Happy path: denied → member initiate → Stage-1 advance → Stage-2 panel open/vote/finalize (reverse) →
//     `reversed`, surfaced correctly through GET case.
//
// ⚠ Own-committing seed writes; fresh random pariwarId per test; events_log append-only
// ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import { claim, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// ⭐ Story 6.27b code review round 2 (X3) — the hide read behind the appeal panel's withheld vote notes, failing ON DEMAND
// with a real SQL error (`SELECT 1/0`), so the fail-closed branch runs on the request's own handle.
const fault = vi.hoisted(() => ({ ownVisit: false }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  const { sql } = await import('drizzle-orm');
  const readOwnVisitPendingClaimIds: typeof actual.claim.readOwnVisitPendingClaimIds = async (db, ...rest) => {
    if (fault.ownVisit) await (db as unknown as { execute: (q: unknown) => Promise<unknown> }).execute(sql`SELECT 1/0`);
    return actual.claim.readOwnVisitPendingClaimIds(db, ...rest);
  };
  return { ...actual, claim: { ...actual.claim, readOwnVisitPendingClaimIds } };
});

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps, type CapturingStepUpDelivery } from '../_setup.js';
import { ensureAcceptedDeathCertificate, seedMembershipCheck } from '../_nominee-name-check-fixture.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
const ACCESS_TTL_MS = 15 * 60 * 1000;
const DISTRICT = 'Patna';

describe.skipIf(!hasDatabase)('Internal 3-stage appeal — E2E (:5433)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let adminStepUp: CapturingStepUpDelivery;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    adminStepUp = td.adminStepUpDelivery;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    fault.ownVisit = false;
    await app.close();
    const c = await td.pool.connect();
    try {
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
    const email = `appeal-${randomUUID()}@example.test`;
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

  async function grant(userId: string, pariwarId: string, role: string, dim: string, value: string | null): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`, [
        userId,
        pariwarId,
        role,
        dim,
        value,
      ]);
    } finally {
      c.release();
    }
  }

  /** District Admin — holds ONLY `claim.appeal_review` (district-dimension, Stage-1). */
  async function districtAdmin(pariwarId: string, displayName = 'Anita (District Admin)'): Promise<{ client: Client; userId: string }> {
    const a = await authenticate({ displayName });
    await grant(a.userId, pariwarId, 'district_admin', 'district', DISTRICT);
    return a;
  }

  /** Pariwar Admin — Trustee-Lite v1: holds `claim.appeal_vote` (Stage-2) + `claim.appeal_final` (Stage-3). */
  async function pariwarAdmin(pariwarId: string, displayName = 'Trustee'): Promise<{ client: Client; userId: string }> {
    const a = await authenticate({ displayName });
    await grant(a.userId, pariwarId, 'pariwar_admin', 'pariwar', pariwarId);
    return a;
  }

  /** state_trustee holds NONE of the three appeal keys in v1 (the D-B Epic-3 deferral). */
  async function stateTrustee(pariwarId: string): Promise<{ client: Client; userId: string }> {
    const a = await authenticate({ displayName: 'Deferred Trustee' });
    await grant(a.userId, pariwarId, 'state_trustee', 'state', pariwarId);
    return a;
  }

  async function elevate(client: Client, actionContext: string): Promise<void> {
    const req = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } });
    expect(req.statusCode).toBe(200);
    const code = adminStepUp.last?.code as string;
    const ver = await client.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: code } });
    expect(ver.statusCode).toBe(200);
  }

  /** D-G go-live gate: mark a Pariwar's appeal flow `cleared` (default is fail-closed `pending_legal_review`). */
  async function clearLegalReview(pariwarId: string): Promise<void> {
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO pariwar_appeal_config (pariwar_id, legal_review_status) VALUES ($1, 'cleared')
           ON CONFLICT (pariwar_id) DO UPDATE SET legal_review_status = 'cleared'`,
        [pariwarId],
      );
    } finally {
      c.release();
    }
  }

  /** Seed a deceased member + a posting district (so the Stage-1 route can server-derive the authz district). */
  async function seedDeceasedMember(pariwarId: string, district: string | null): Promise<ids.MemberId> {
    const memberId = randomUUID();
    const c = await td.pool.connect();
    try {
      await c.query(
        `INSERT INTO members (member_id, pariwar_id, state, state_event_version, created_at, updated_at)
         VALUES ($1, $2, 'active', 0, now(), now())`,
        [memberId, pariwarId],
      );
      if (district !== null) {
        await c.query(
          `INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement, created_at)
           VALUES ($1, $2, $3, false, now())`,
          [memberId, pariwarId, district],
        );
      }
    } finally {
      c.release();
    }
    return ids.memberId(memberId);
  }

  type SeedReason = 'other' | 'fee_paid_after_death' | 'died_within_joining_wait' | 'post_death_nominee_change';

  /**
   * Drive a fresh claim to `denied` in PRODUCTION shape (⭐ Story 6.40, `2026-12-15-592` item 1): every intake writes
   * `claimant_actor_id` NULL (Story 6.2 Decision #1) and the filing session acts AS the deceased (`events_log.actor_id` =
   * the deceased's member id), so the member appeal routes answer the deceased's own session. `opts.owner` seeds a
   * non-null `claimant_actor_id` — a shape ⛔ production path makes — ONLY for AC1 (iii), which proves the old key is
   * refused. `opts.deny: false` stops at `verifier_review` (a live claim). `opts.decidedAt` dates the decision row.
   */
  async function seedDeniedClaim(
    pariwarId: string,
    deceasedMemberId: ids.MemberId,
    reasonCode: SeedReason = 'other',
    opts: { owner?: string; deny?: boolean; decidedAt?: Date } = {},
  ): Promise<string> {
    const claimCaseId = ids.claimId(randomUUID());
    const claimantActorId = opts.owner ?? null;
    const scopeTx = await openScopeTx(deps, pariwarId);
    const emit = (from: string | null, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
      claim.projectClaimState(scopeTx.client, {
        claimCaseId,
        pariwarId: ids.pariwarId(pariwarId),
        deceasedMemberId,
        intakeChannels: ['member_app'],
        claimantActorId,
        eventType: eventType as never,
        payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...extra },
        actorId: String(deceasedMemberId),
      });
    try {
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: String(deceasedMemberId), intake_channel: 'member_app', claimant_actor_id: claimantActorId });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      // ⭐ Story 6.39b — a PLANT (`-536` Q1 B): the claim carries a live check that found the death within a 15-day wait, although the family's
      // read (`readStandingMembershipRefusal`) names the standing refusal from the denial event and its decision row, ⛔ from any check. The
      // wait test's "no length, no wait code on the wire" assertions can fail ONLY if that ever changes — with no check on file they could not.
      if (reasonCode === 'died_within_joining_wait') {
        const reviewId = await ensureAcceptedDeathCertificate(deps, scopeTx, pariwarId, String(claimCaseId), { date: '2026-05-01' });
        await seedMembershipCheck(scopeTx, {
          pariwarId, claimCaseId: String(claimCaseId), deceasedMemberId: String(deceasedMemberId), reviewId, waitOutcome: 'within_wait',
        });
      }
      if (opts.deny !== false) {
        await emit('verifier_review', 'denied', 'claim.verifier_denied');
        await scopeTx.client.query(
          `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display, decided_at)
           VALUES ($1, $2, 'denied', $4, 'enc:v1:x', $3, 'Original Verifier', $5)`,
          [String(claimCaseId), pariwarId, VERIFIER, reasonCode, opts.decidedAt ?? new Date()],
        );
      }
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    return String(claimCaseId);
  }

  const VERIFIER = 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1';

  function memberToken(memberId: string, pariwarId: string): string {
    return signAccessToken(app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
  }

  async function memberInject(method: 'GET' | 'POST', url: string, token: string, payload?: Record<string, unknown>): Promise<{ status: number; body: Record<string, unknown> }> {
    const res = await app.inject({ method, url, payload, headers: { authorization: `Bearer ${token}` } });
    let body: Record<string, unknown> = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body };
  }

  /** The error body without its per-request `request_id` (it differs per request — `toErrorResponse`). */
  const errorOf = (body: Record<string, unknown>) => {
    const rest = { ...((body['error'] ?? {}) as Record<string, unknown>) };
    delete rest['request_id'];
    return rest;
  };

  const memberUrl = (c: string) => `/api/v1/member/claims/${c}/appeal`;
  /** ⭐ Story 6.44 — the family's read moved (`2026-12-31-768`, dated line); the ask stays at `memberUrl`. A GET at the old address is 404 for want of a route. */
  const statusUrl = (c: string) => `/api/v1/member/claims/${c}/status`;
  const urlFor = (method: 'GET' | 'POST', c: string) => (method === 'GET' ? statusUrl(c) : memberUrl(c));
  const caseUrl = (p: string, c: string) => `/api/v1/p/${p}/admin/claims/${c}/appeal`;
  const stage1Url = (p: string, c: string) => `${caseUrl(p, c)}/stage1`;
  const stage2OpenUrl = (p: string, c: string) => `${caseUrl(p, c)}/stage2/open`;
  const stage2VoteUrl = (p: string, c: string) => `${caseUrl(p, c)}/stage2/vote`;
  const stage2FinalizeUrl = (p: string, c: string) => `${caseUrl(p, c)}/stage2/finalize`;
  const stage3Url = (p: string, c: string) => `${caseUrl(p, c)}/stage3`;

  it('AC10 — no session → 401 on both member and admin appeal routes', async () => {
    const pariwarId = randomUUID();
    const claimCaseId = randomUUID();
    const memberRes = await app.inject({ method: 'POST', url: memberUrl(claimCaseId), payload: {} });
    expect(memberRes.statusCode).toBe(401);
    const adminRes = await makeClient(app).inject({ method: 'GET', url: caseUrl(pariwarId, claimCaseId) });
    expect(adminRes.statusCode).toBe(401);
  });

  it('AC10 — a state_trustee (holds NONE of the three appeal keys, the D-B Epic-3 deferral) is denied 403 on Stage-1 review', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    const a = await stateTrustee(pariwarId);
    const res = await a.client.inject({
      method: 'POST',
      url: stage1Url(pariwarId, claimCaseId),
      payload: { decision: 'advance', rationale: 'stands on the merits' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('P3 fix — a district_admin (holds ONLY claim.appeal_review) CAN GET the admin case model', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    const a = await districtAdmin(pariwarId);
    const res = await a.client.inject({ method: 'GET', url: caseUrl(pariwarId, claimCaseId) });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { claim_state: string };
    expect(body.claim_state).toBe('denied');
  });

  it('D-G go-live gate — 503 on the Stage-1 ADJUDICATION write while pending legal review, but member-initiate is NEVER gated', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const memberId = String(deceased); // ⭐ 6.40 — the family's session is the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    // No clearLegalReview() call — the Pariwar defaults to fail-closed `pending_legal_review`.

    // Member-initiate is NEVER gated by D-G (a claimant's right to file must not be blocked by trust-side config).
    const init = await memberInject('POST', memberUrl(claimCaseId), memberToken(memberId, pariwarId), {});
    expect(init.status).toBe(201);

    const a = await districtAdmin(pariwarId);
    const res = await a.client.inject({
      method: 'POST',
      url: stage1Url(pariwarId, claimCaseId),
      payload: { decision: 'advance', rationale: 'stands on the merits' },
    });
    expect(res.statusCode).toBe(503);
    expect((res.json() as { error: { code: string } }).error.code).toBe('appeal.pending_legal_review');
  });

  it('D-D — the ORIGINAL verifier is rejected 409 appeal.reviewer_conflict at the API layer; an independent reviewer succeeds', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const memberId = String(deceased); // ⭐ 6.40 — the family's session is the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    await memberInject('POST', memberUrl(claimCaseId), memberToken(memberId, pariwarId), {});

    // Re-point the seeded verifier decision's actor_id at a real admin session, so THAT session is the
    // "original decider" the D-D exclusion set must catch.
    const conflictedReviewer = await districtAdmin(pariwarId, 'Original Verifier (now attempting Stage-1)');
    await td.pool.query(`UPDATE claim_verifier_decisions SET actor_id = $1 WHERE claim_case_id = $2`, [conflictedReviewer.userId, claimCaseId]);

    const conflictRes = await conflictedReviewer.client.inject({
      method: 'POST',
      url: stage1Url(pariwarId, claimCaseId),
      payload: { decision: 'advance', rationale: 'stands on the merits' },
    });
    expect(conflictRes.statusCode).toBe(409);
    expect((conflictRes.json() as { error: { code: string } }).error.code).toBe('appeal.reviewer_conflict');

    // An independent District Admin is allowed.
    const independent = await districtAdmin(pariwarId, 'Independent Reviewer');
    const ok = await independent.client.inject({
      method: 'POST',
      url: stage1Url(pariwarId, claimCaseId),
      payload: { decision: 'advance', rationale: 'stands on the merits' },
    });
    expect(ok.statusCode).toBe(201);
  });

  it('P1 fix — a member cannot initiate/view the appeal-status of ANOTHER member’s claim (IDOR guard, 404)', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const owner = String(deceased); // ⭐ 6.40 — the owner IS the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    const intruder = randomUUID();

    const initByIntruder = await memberInject('POST', memberUrl(claimCaseId), memberToken(intruder, pariwarId), {});
    expect(initByIntruder.status).toBe(404);

    const statusByIntruder = await memberInject('GET', statusUrl(claimCaseId), memberToken(intruder, pariwarId));
    expect(statusByIntruder.status).toBe(404);
    expect(errorOf(statusByIntruder.body)).toMatchObject({ code: 'claim.not_found' });

    // The owner CAN see their own claim's appeal status.
    const statusByOwner = await memberInject('GET', statusUrl(claimCaseId), memberToken(owner, pariwarId));
    expect(statusByOwner.status).toBe(200);
    expect(statusByOwner.body['can_initiate']).toBe(true);
  });

  it('⭐ Story 6.39 AC16 (`2026-11-21-473` Q3 B) — the member read carries ONE closed reason for a refusal for a fee ⛔ paid before the death, `null` for any other refusal and once an appeal reversed it; ⛔ the reason code on the wire', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const owner = String(deceased); // ⭐ 6.40 — the deceased's own account
    const fee = await seedDeniedClaim(pariwarId, deceased, 'fee_paid_after_death');
    const other = await seedDeniedClaim(pariwarId, deceased, 'other');
    const told = await memberInject('GET', statusUrl(fee), memberToken(owner, pariwarId));
    expect(told.status).toBe(200);
    expect(told.body['refusal_reason']).toBe('not_a_member_when_died');
    expect(told.body['can_initiate']).toBe(true);
    expect(JSON.stringify(told.body)).not.toMatch(/fee_paid_after_death/);
    expect((await memberInject('GET', statusUrl(other), memberToken(owner, pariwarId))).body['refusal_reason']).toBeNull();
    // An appeal that REVERSED it (the ladder's own events, 6.16's shapes — code review 2026-11-21: ⛔ a raw `reversed` appeal
    // row beside a claim still `denied`, a state no path makes). The P1 decision row stays live (F3), but the claim is
    // ⛔ longer denied, so its words ⛔ carry over. (A LATER denial is keyed on the denial that made the claim `denied` —
    // proved in the domain spec `membership-check-approval.spec.ts`, "AC16 — through an appeal".)
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      const emit = (from: string, to: string, eventType: string, extra: Record<string, unknown> = {}) =>
        claim.projectClaimState(scopeTx.client, {
          claimCaseId: ids.claimId(fee),
          pariwarId: ids.pariwarId(pariwarId),
          deceasedMemberId: deceased,
          intakeChannels: ['member_app'],
          claimantActorId: null, // ⭐ 6.40 — production shape (the upsert never updates it on conflict; honest anyway)
          eventType: eventType as never,
          payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'operator', ...extra },
          actorId: null,
        });
      await emit('denied', 'appeal_stage_1', 'claim.appeal_stage1_initiated');
      await emit('appeal_stage_1', 'reversed', 'claim.appeal_stage1_reviewed', { decision: 'reversed' });
      await closeScopeTx(scopeTx, true);
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
    const reversed = await memberInject('GET', statusUrl(fee), memberToken(owner, pariwarId));
    expect(reversed.status).toBe(200);
    expect(reversed.body['refusal_reason']).toBeNull();
  });

  it('⭐ Story 6.39b AC8 — a standing refusal for a death within the joining wait ⇒ `not_through_joining_wait` (⛔ a length — `-536` Q1 B); the fee refusal keeps its value; ⛔ the reason code on the wire', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const owner = String(deceased); // ⭐ 6.40 — the deceased's own account
    const wait = await seedDeniedClaim(pariwarId, deceased, 'died_within_joining_wait');
    const fee = await seedDeniedClaim(pariwarId, deceased, 'fee_paid_after_death');
    const other = await seedDeniedClaim(pariwarId, deceased, 'other');
    const told = await memberInject('GET', statusUrl(wait), memberToken(owner, pariwarId));
    expect(told.status).toBe(200);
    expect(told.body).toMatchObject({ refusal_reason: 'not_through_joining_wait', can_initiate: true });
    expect(told.body).not.toHaveProperty('joining_wait_days');
    expect(JSON.stringify(told.body)).not.toMatch(/died_within_joining_wait|within_joining_wait|within_wait/);
    expect((await memberInject('GET', statusUrl(fee), memberToken(owner, pariwarId))).body).toMatchObject({ refusal_reason: 'not_a_member_when_died' });
    expect((await memberInject('GET', statusUrl(other), memberToken(owner, pariwarId))).body).toMatchObject({ refusal_reason: null });
  });

  it('Step-up gating — Stage-2 finalize is 403 without a fresh elevation, 200 with one', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const memberId = String(deceased); // ⭐ 6.40 — the family's session is the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    await memberInject('POST', memberUrl(claimCaseId), memberToken(memberId, pariwarId), {});

    const reviewer = await districtAdmin(pariwarId);
    const advance = await reviewer.client.inject({
      method: 'POST',
      url: stage1Url(pariwarId, claimCaseId),
      payload: { decision: 'advance', rationale: 'stands on the merits' },
    });
    expect(advance.statusCode).toBe(201);

    const panel = [await pariwarAdmin(pariwarId, 'Panelist One'), await pariwarAdmin(pariwarId, 'Panelist Two')];
    const open = await panel[0]!.client.inject({
      method: 'POST',
      url: stage2OpenUrl(pariwarId, claimCaseId),
      payload: { panel_actor_ids: [panel[0]!.userId, panel[1]!.userId] },
    });
    expect(open.statusCode).toBe(201);

    for (const p of panel) {
      const vote = await p.client.inject({
        method: 'POST',
        url: stage2VoteUrl(pariwarId, claimCaseId),
        payload: { vote: 'reverse', rationale: 'new evidence presented' },
      });
      expect(vote.statusCode).toBe(201);
    }

    const noStepUp = await panel[0]!.client.inject({
      method: 'POST',
      url: stage2FinalizeUrl(pariwarId, claimCaseId),
      payload: { rationale: 'panel reverses on the merits', disposition_category: 'new_evidence_presented' },
    });
    expect(noStepUp.statusCode).toBe(403);
    expect((noStepUp.json() as { error: { code: string } }).error.code).toBe('auth.step_up_required');

    await elevate(panel[0]!.client, 'appeal_stage2_finalize');
    const finalize = await panel[0]!.client.inject({
      method: 'POST',
      url: stage2FinalizeUrl(pariwarId, claimCaseId),
      payload: { rationale: 'panel reverses on the merits', disposition_category: 'new_evidence_presented' },
    });
    expect(finalize.statusCode).toBe(200);
    const body = finalize.json() as { outcome: string; claim_state: string };
    expect(body.outcome).toBe('reversed');
    expect(body.claim_state).toBe('reversed');

    // The case model reflects the reversal.
    const caseRes = await panel[0]!.client.inject({ method: 'GET', url: caseUrl(pariwarId, claimCaseId) });
    expect(caseRes.statusCode).toBe(200);
    const caseBody = caseRes.json() as { claim_state: string; journey: { status: string } | null };
    expect(caseBody.claim_state).toBe('reversed');
    expect(caseBody.journey?.status).toBe('reversed');
  });

  // ⭐ Story 6.27b code review round 2 (X3 — V6 / X2) — a Stage-2 panelist whose OWN ground visit on the claim is pending
  // gets every vote's rationale WITHHELD (`rationale: null`, `rationale_withheld: 'own_visit'`) — their own vote's too
  // (V6 is uniform); another panelist sees every rationale; a FAILED hide read withholds from every reader (`check_failed`).
  it('6.27b X3 — a Stage-2 panelist with a pending ground visit gets every vote\'s rationale withheld; a failed hide read withholds for everyone', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const memberId = String(deceased); // ⭐ 6.40 — the family's session is the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    await memberInject('POST', memberUrl(claimCaseId), memberToken(memberId, pariwarId), {});
    const reviewer = await districtAdmin(pariwarId);
    const advance = await reviewer.client.inject({ method: 'POST', url: stage1Url(pariwarId, claimCaseId), payload: { decision: 'advance', rationale: 'stands on the merits' } });
    expect(advance.statusCode).toBe(201);
    const panel = [await pariwarAdmin(pariwarId, 'Panelist One'), await pariwarAdmin(pariwarId, 'Panelist Two')];
    const open = await panel[0]!.client.inject({ method: 'POST', url: stage2OpenUrl(pariwarId, claimCaseId), payload: { panel_actor_ids: [panel[0]!.userId, panel[1]!.userId] } });
    expect(open.statusCode).toBe(201);
    for (const [i, p] of panel.entries()) {
      const vote = await p.client.inject({ method: 'POST', url: stage2VoteUrl(pariwarId, claimCaseId), payload: { vote: 'reverse', rationale: `rationale ${i}` } });
      expect(vote.statusCode).toBe(201);
    }
    // A visit assigned to Panelist One and still `scheduled` (seeded directly — a denied claim is outside the window; an
    // assignment made before the denial stays scheduled through the appeal).
    await td.pool.query(
      `INSERT INTO claim_ground_inspections (ground_inspection_id, claim_case_id, pariwar_id, district, inspection_stage, inspection_site_type,
         inspector_actor_id, scheduled_at, status)
       VALUES ($1, $2, $3, $4, 'initial', 'family_residence', $5, now(), 'scheduled')`,
      [randomUUID(), claimCaseId, pariwarId, DISTRICT, panel[0]!.userId],
    );
    const votesOf = async (who: { client: Client }) => {
      const res = await who.client.inject({ method: 'GET', url: caseUrl(pariwarId, claimCaseId) });
      expect(res.statusCode, res.body).toBe(200);
      return (res.json() as { votes: { rationale: string | null; rationale_withheld: string | null }[] }).votes
        .map((v) => [v.rationale, v.rationale_withheld])
        .sort();
    };
    expect(await votesOf(panel[0]!)).toEqual([[null, 'own_visit'], [null, 'own_visit']]);
    expect(await votesOf(panel[1]!)).toEqual([['rationale 0', null], ['rationale 1', null]]);
    fault.ownVisit = true;
    try {
      expect(await votesOf(panel[1]!)).toEqual([[null, 'check_failed'], [null, 'check_failed']]);
    } finally {
      fault.ownVisit = false;
    }
  });

  it('Step-up gating — Stage-3 decide is 403 without a fresh elevation, 201 with one (uphold path)', async () => {
    const pariwarId = randomUUID();
    const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
    const memberId = String(deceased); // ⭐ 6.40 — the family's session is the deceased's own account (`-592` item 1)
    const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
    await clearLegalReview(pariwarId);
    await memberInject('POST', memberUrl(claimCaseId), memberToken(memberId, pariwarId), {});

    const reviewer = await districtAdmin(pariwarId);
    await reviewer.client.inject({ method: 'POST', url: stage1Url(pariwarId, claimCaseId), payload: { decision: 'advance', rationale: 'stands on the merits' } });

    const panel = [await pariwarAdmin(pariwarId, 'Panelist One'), await pariwarAdmin(pariwarId, 'Panelist Two')];
    await panel[0]!.client.inject({ method: 'POST', url: stage2OpenUrl(pariwarId, claimCaseId), payload: { panel_actor_ids: [panel[0]!.userId, panel[1]!.userId] } });
    for (const p of panel) {
      await p.client.inject({ method: 'POST', url: stage2VoteUrl(pariwarId, claimCaseId), payload: { vote: 'deny', rationale: 'insufficient basis' } });
    }
    await elevate(panel[0]!.client, 'appeal_stage2_finalize');
    const finalize = await panel[0]!.client.inject({ method: 'POST', url: stage2FinalizeUrl(pariwarId, claimCaseId), payload: { rationale: 'panel advances' } });
    expect(finalize.statusCode).toBe(200);
    expect((finalize.json() as { outcome: string }).outcome).toBe('advance');

    const trustee = await pariwarAdmin(pariwarId, 'Final Trustee');
    const noStepUp = await trustee.client.inject({ method: 'POST', url: stage3Url(pariwarId, claimCaseId), payload: { decision: 'upheld', rationale: 'no basis to reverse' } });
    expect(noStepUp.statusCode).toBe(403);
    expect((noStepUp.json() as { error: { code: string } }).error.code).toBe('auth.step_up_required');

    await elevate(trustee.client, 'appeal_stage3_decide');
    const decide = await trustee.client.inject({ method: 'POST', url: stage3Url(pariwarId, claimCaseId), payload: { decision: 'upheld', rationale: 'no basis to reverse' } });
    expect(decide.statusCode).toBe(201);
    const body = decide.json() as { claim_state: string };
    expect(body.claim_state).toBe('denied');

    // AC4 — the uphold terminal also emits claim.denied_no_appeal (the freeze-clearing terminal).
    const events = await td.pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1`, [claimCaseId]);
    expect(events.rows.map((r) => r.event_type)).toContain('claim.denied_no_appeal');
  });

  // ── ⭐ Story 6.40 AC1 — ONE ownership rule (N1; `2026-12-15-592` item 1): the claim's deceased, ⛔ `claimant_actor_id` ──
  describe('⭐ Story 6.40 AC1 — the member appeal routes answer the dead member\'s own account', () => {
    it('(i) the deceased\'s own session reads the status (200) and files the appeal (201) on a production-shaped claim (`claimant_actor_id` NULL)', async () => {
      const pariwarId = randomUUID();
      const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
      const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
      const token = memberToken(String(deceased), pariwarId);
      const status = await memberInject('GET', statusUrl(claimCaseId), token);
      expect(status.status, JSON.stringify(status.body)).toBe(200);
      expect(status.body).toMatchObject({ claim_case_id: claimCaseId, claim_state: 'denied', can_initiate: true, appeal_via_helpline: false });
      const filed = await memberInject('POST', memberUrl(claimCaseId), token, {});
      expect(filed.status, JSON.stringify(filed.body)).toBe(201);
      const row = await td.pool.query<{ initiated_by_actor: string; initiated_on_behalf: boolean }>(
        `SELECT initiated_by_actor, initiated_on_behalf FROM claim_appeals WHERE claim_case_id = $1`,
        [claimCaseId],
      );
      expect(row.rows).toEqual([{ initiated_by_actor: String(deceased), initiated_on_behalf: false }]);
      // TR1 — the column stays NULL: ⛔ written by the appeal either.
      const claimant = await td.pool.query<{ claimant_actor_id: string | null }>(`SELECT claimant_actor_id FROM claims WHERE claim_case_id = $1`, [claimCaseId]);
      expect(claimant.rows[0]?.claimant_actor_id).toBeNull();
    });

    it('(ii) another member of the SAME Pariwar gets 404 `claim.not_found` on both — the code and message a missing claim gets', async () => {
      const pariwarId = randomUUID();
      const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
      const neighbour = await seedDeceasedMember(pariwarId, DISTRICT); // a real, living member row of the same Pariwar
      const claimCaseId = await seedDeniedClaim(pariwarId, deceased);
      const token = memberToken(String(neighbour), pariwarId);
      const missing = randomUUID();
      for (const method of ['GET', 'POST'] as const) {
        const res = await memberInject(method, urlFor(method, claimCaseId), token, method === 'POST' ? {} : undefined);
        const none = await memberInject(method, urlFor(method, missing), token, method === 'POST' ? {} : undefined);
        expect(res.status, method).toBe(404);
        expect(none.status, method).toBe(404);
        expect(errorOf(res.body)).toMatchObject({ code: 'claim.not_found' });
        expect(errorOf(res.body)).toEqual(errorOf(none.body));
      }
      expect((await td.pool.query(`SELECT 1 FROM claim_appeals WHERE claim_case_id = $1`, [claimCaseId])).rowCount).toBe(0);
    });

    for (const deny of [true, false]) {
      it(`R4 — a member of another Pariwar gets the missing-claim 404 on GET/POST (${deny ? 'denied' : 'live'}), with no writes`, async () => {
        const pariwarA = randomUUID();
        const pariwarB = randomUUID();
        const deceased = await seedDeceasedMember(pariwarA, DISTRICT);
        const foreignMember = await seedDeceasedMember(pariwarB, DISTRICT);
        const claimCaseId = await seedDeniedClaim(pariwarA, deceased, 'other', { deny });
        const token = memberToken(String(foreignMember), pariwarB);
        const missing = randomUUID();
        const events = () => td.pool.query<{ count: string }>(
          `SELECT count(*) AS count FROM events_log WHERE stream_id = $1`, [claimCaseId],
        );
        const before = (await events()).rows;
        for (const method of ['GET', 'POST'] as const) {
          const payload = method === 'POST' ? {} : undefined;
          const foreign = await memberInject(method, urlFor(method, claimCaseId), token, payload);
          const absent = await memberInject(method, urlFor(method, missing), token, payload);
          expect(foreign.status, method).toBe(404);
          expect(absent.status, method).toBe(404);
          expect(errorOf(foreign.body)).toMatchObject({ code: 'claim.not_found', message: 'Claim not found' });
          expect(errorOf(foreign.body)).toEqual(errorOf(absent.body));
        }
        expect((await td.pool.query(`SELECT 1 FROM claim_appeals WHERE claim_case_id = $1`, [claimCaseId])).rowCount).toBe(0);
        expect((await events()).rows).toEqual(before);
        expect((await memberInject('GET', statusUrl(claimCaseId), memberToken(String(deceased), pariwarA))).status).toBe(200);
      });
    }

    it('(iii) a session whose id equals a claim\'s seeded `claimant_actor_id` — but ⛔ its deceased — gets 404 on both (the OLD key is refused)', async () => {
      const pariwarId = randomUUID();
      const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
      const oldOwner = randomUUID();
      const claimCaseId = await seedDeniedClaim(pariwarId, deceased, 'other', { owner: oldOwner });
      const token = memberToken(oldOwner, pariwarId);
      for (const method of ['GET', 'POST'] as const) {
        const res = await memberInject(method, urlFor(method, claimCaseId), token, method === 'POST' ? {} : undefined);
        expect(res.status, method).toBe(404);
        expect(errorOf(res.body), method).toMatchObject({ code: 'claim.not_found' });
      }
      // …while the deceased's own session is admitted on the very same claim.
      expect((await memberInject('GET', statusUrl(claimCaseId), memberToken(String(deceased), pariwarId))).status).toBe(200);
    });

    it('(iv) a non-owner on a NON-denied claim gets 404 — ⛔ 409 `appeal.not_denied` (no state oracle, #46)', async () => {
      const pariwarId = randomUUID();
      const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
      const live = await seedDeniedClaim(pariwarId, deceased, 'other', { deny: false });
      const token = memberToken(randomUUID(), pariwarId);
      const post = await memberInject('POST', memberUrl(live), token, {});
      expect(post.status).toBe(404);
      expect(errorOf(post.body)).toMatchObject({ code: 'claim.not_found' });
      const get = await memberInject('GET', statusUrl(live), token);
      expect(get.status).toBe(404);
      expect(errorOf(get.body)).toMatchObject({ code: 'claim.not_found' });
      // The owner on the same live claim gets the guard's own 409 — the ownership check ran FIRST for the stranger.
      const own = await memberInject('POST', memberUrl(live), memberToken(String(deceased), pariwarId), {});
      expect(own.status).toBe(409);
      expect(errorOf(own.body)).toMatchObject({ code: 'appeal.not_denied' });
    });
  });

  // ── ⭐ Story 6.40 AC2 — the card and the write agree (N2; `2026-12-15-592` item 2) ──
  // For each world the GET's `(can_initiate, appeal_via_helpline)` is exact, and the POST answers 201 iff `can_initiate`
  // (else the 409 the guard names, or `appeal.suspicion_refusal_via_helpline` for an initiable `-239` refusal). World 4
  // (closed for no response) is driven through the real closure routes in `correction-closure.spec.ts`.
  describe('⭐ Story 6.40 AC2 — `can_initiate` / `appeal_via_helpline` come from the appeal write\'s own guard', () => {
    const DAY = 24 * 60 * 60 * 1000;

    async function inScope(pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<void>): Promise<void> {
      const s = await openScopeTx(deps, pariwarId);
      try {
        await fn(s);
        await closeScopeTx(s, true);
      } catch (err) {
        await closeScopeTx(s, false);
        throw err;
      }
    }

    /** A raw journey anchor (worlds 2, 3, 12 — `denied` + a journey: world 2's `open` is reachable only by seeding, G4). */
    async function seedJourney(pariwarId: string, claimCaseId: string, status: 'open' | 'upheld_final', stage: '1' | '3'): Promise<void> {
      await inScope(pariwarId, async (s) => {
        await s.client.query(
          `INSERT INTO claim_appeals (claim_case_id, pariwar_id, current_stage, initiated_by_actor, initiated_on_behalf, denial_event_version, status)
           VALUES ($1, $2, $3, 'seed', true, 0, $4)`,
          [claimCaseId, pariwarId, stage, status],
        );
      });
    }

    /** Revise the live decision onto `reason` at `decidedAt` (RAW rows, as `suspicion-refusal-routes.spec.ts` does — the
     *  real `reviseDecision` throws RF13 off `-239` and grounds a revision onto it). */
    async function revise(pariwarId: string, claimCaseId: string, reason: SeedReason, decidedAt: Date): Promise<void> {
      await inScope(pariwarId, async (s) => {
        const prev = await s.client.query<{ decision_id: string }>(
          `UPDATE claim_verifier_decisions SET superseded_at = $3 WHERE claim_case_id = $1 AND pariwar_id = $2 AND superseded_at IS NULL RETURNING decision_id`,
          [claimCaseId, pariwarId, decidedAt],
        );
        await s.client.query(
          `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display, decided_at, supersedes_decision_id)
           VALUES ($1, $2, 'denied', $3, 'enc:v1:y', $4, 'Revising Verifier', $5, $6)`,
          [claimCaseId, pariwarId, reason, VERIFIER, decidedAt, prev.rows[0]!.decision_id],
        );
      });
    }

    /** The operator's on-behalf initiation (the production path that may file a `-239` appeal). */
    async function operatorInitiate(pariwarId: string, claimCaseId: string): Promise<void> {
      await inScope(pariwarId, async (s) => {
        await claim.initiateAppeal(s.client, {
          claimCaseId: ids.claimId(claimCaseId),
          pariwarId: ids.pariwarId(pariwarId),
          initiatedByActor: randomUUID(),
          initiatedOnBehalf: true,
          actor: 'operator',
        });
      });
    }

    /** An appeal reversed at Stage 1 (the 6.39 AC16 shapes): `appeal_stage_1 → reversed`, the anchor `reversed`. */
    async function reverseAtStage1(pariwarId: string, deceased: ids.MemberId, claimCaseId: string): Promise<void> {
      await inScope(pariwarId, async (s) => {
        await claim.projectClaimState(s.client, {
          claimCaseId: ids.claimId(claimCaseId),
          pariwarId: ids.pariwarId(pariwarId),
          deceasedMemberId: deceased,
          intakeChannels: ['member_app'],
          claimantActorId: null,
          eventType: 'claim.appeal_stage1_reviewed' as never,
          payload: { from_state: 'appeal_stage_1', to_state: 'reversed', trigger: 'seed', actor: 'operator', decision: 'reversed' },
          actorId: null,
        });
        await s.client.query(`UPDATE claim_appeals SET status = 'reversed' WHERE claim_case_id = $1`, [claimCaseId]);
      });
    }

    interface World {
      readonly n: number;
      readonly name: string;
      /** Seeds the world for a fresh deceased; returns the claim id. */
      readonly seed: (pariwarId: string, deceased: ids.MemberId) => Promise<string>;
      readonly expected: readonly [canInitiate: boolean, viaHelpline: boolean];
      /** The POST's 409 code when `can_initiate` is false. */
      readonly refusal?: string;
    }

    const WORLDS: readonly World[] = [
      { n: 1, name: 'plain `denied`', seed: (p, d) => seedDeniedClaim(p, d), expected: [true, false] },
      {
        n: 2, name: '`denied` + an OPEN journey (seeded — defensive)', expected: [false, false], refusal: 'appeal.already_exhausted',
        seed: async (p, d) => { const c = await seedDeniedClaim(p, d); await seedJourney(p, c, 'open', '1'); return c; },
      },
      {
        n: 3, name: '`denied` + an `upheld_final` journey', expected: [false, false], refusal: 'appeal.already_exhausted',
        seed: async (p, d) => { const c = await seedDeniedClaim(p, d); await seedJourney(p, c, 'upheld_final', '3'); return c; },
      },
      { n: 5, name: 'a `-239` refusal within its 90 days', seed: (p, d) => seedDeniedClaim(p, d, 'post_death_nominee_change'), expected: [false, true], refusal: 'appeal.suspicion_refusal_via_helpline' },
      {
        n: 6, name: 'a `-239` refusal PAST its 90 days', expected: [false, false], refusal: 'appeal.suspicion_refusal_time_limit_passed',
        seed: (p, d) => seedDeniedClaim(p, d, 'post_death_nominee_change', { decidedAt: new Date(Date.now() - 100 * DAY) }),
      },
      {
        n: 7, name: '`appeal_stage_1` (the family already asked)', expected: [false, false], refusal: 'appeal.not_denied',
        seed: async (p, d) => {
          const c = await seedDeniedClaim(p, d);
          expect((await memberInject('POST', memberUrl(c), memberToken(String(d), p), {})).status).toBe(201);
          return c;
        },
      },
      { n: 8, name: 'a live claim', seed: (p, d) => seedDeniedClaim(p, d, 'other', { deny: false }), expected: [false, false], refusal: 'appeal.not_denied' },
      {
        n: 9, name: 'a `-239` refusal REVISED to another reason', expected: [true, false],
        seed: async (p, d) => {
          const c = await seedDeniedClaim(p, d, 'post_death_nominee_change', { decidedAt: new Date(Date.now() - 10 * DAY) });
          await revise(p, c, 'other', new Date());
          return c;
        },
      },
      {
        // The chain stops at the non-`-239` predecessor: the 90 days count from the REVISION, ⛔ the original denial (200 days old).
        n: 10, name: 'another reason revised ONTO `-239` (counted from the revision)', expected: [false, true], refusal: 'appeal.suspicion_refusal_via_helpline',
        seed: async (p, d) => {
          const c = await seedDeniedClaim(p, d, 'other', { decidedAt: new Date(Date.now() - 200 * DAY) });
          await revise(p, c, 'post_death_nominee_change', new Date());
          return c;
        },
      },
      // Worlds 11–13: on a `-239` chain WITHIN its 90 days but blocked for another reason — they FAIL a naive
      // `chain !== null && !limitPassed` (the chain survives an appeal — G4).
      {
        n: 11, name: 'a `-239` refusal under appeal (`appeal_stage_1`)', expected: [false, false], refusal: 'appeal.not_denied',
        seed: async (p, d) => { const c = await seedDeniedClaim(p, d, 'post_death_nominee_change'); await operatorInitiate(p, c); return c; },
      },
      {
        n: 12, name: 'a `-239` refusal with an `upheld_final` journey', expected: [false, false], refusal: 'appeal.already_exhausted',
        seed: async (p, d) => { const c = await seedDeniedClaim(p, d, 'post_death_nominee_change'); await seedJourney(p, c, 'upheld_final', '3'); return c; },
      },
      {
        n: 13, name: 'a `-239` refusal reversed by appeal (`reversed`)', expected: [false, false], refusal: 'appeal.not_denied',
        seed: async (p, d) => {
          const c = await seedDeniedClaim(p, d, 'post_death_nominee_change');
          await operatorInitiate(p, c);
          await reverseAtStage1(p, d, c);
          return c;
        },
      },
    ];

    for (const w of WORLDS) {
      it(`world ${w.n} — ${w.name}: (can_initiate, appeal_via_helpline) = (${w.expected.join(', ')}); the POST agrees`, async () => {
        const pariwarId = randomUUID();
        const deceased = await seedDeceasedMember(pariwarId, DISTRICT);
        const claimCaseId = await w.seed(pariwarId, deceased);
        const token = memberToken(String(deceased), pariwarId);
        const status = await memberInject('GET', statusUrl(claimCaseId), token);
        expect(status.status, JSON.stringify(status.body)).toBe(200);
        expect([status.body['can_initiate'], status.body['appeal_via_helpline']]).toEqual([...w.expected]);
        // N3 — the reason stays off the wire for every world.
        expect(JSON.stringify(status.body)).not.toMatch(/post_death_nominee_change|nominee/);
        const post = await memberInject('POST', memberUrl(claimCaseId), token, {});
        if (w.expected[0]) {
          expect(post.status, JSON.stringify(post.body)).toBe(201);
        } else {
          expect(post.status, JSON.stringify(post.body)).toBe(409);
          expect((post.body['error'] as { code: string }).code).toBe(w.refusal);
        }
      });
    }
  });
});
