// Story 3.18 — GET /api/v1/member/joining/next-step — E2E (live DB) (Task 2; AC2, DL3).
//
// Drives the route through `app.inject`:
//   · ⛔ session → 401 `auth.session_required`; an ADMIN's cookie session → 401 (the guard reads a bearer JWT only);
//   · a member session → 200 `{ nextStep }` for the SESSION's member (three members, one Pariwar, three answers); the body's
//     key set is EXACTLY `nextStep`, and it parses with the `.strict()` contract;
//   · ⛔ write of any kind — `events_log`, `audit_log_entries` and `consent_records` counted in the member's own fresh Pariwar
//     before and after.
// The full rule (every step, the locksteps) is the domain spec's (`packages/domain/tests/integration/member/joining-next-step.spec.ts`).
// Seeding commits (the projector, in the member's own fresh Pariwar) — counts are scoped to that Pariwar.

import { randomUUID } from 'node:crypto';

import { MemberJoiningNextStepResponse } from '@twt/contracts';
import { ids, member as memberDomain } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import * as adminAuthService from '../../../src/modules/auth/admin/admin-auth.service.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, makeClient, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const URL = '/api/v1/member/joining/next-step';
type Json = Record<string, unknown>;
type Client = ReturnType<typeof makeClient>;

async function inScope<T>(t: TestApp, pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<T>): Promise<T> {
  const s = await openScopeTx(t.deps, pariwarId);
  try {
    const out = await fn(s);
    await closeScopeTx(s, true);
    return out;
  } catch (err) {
    await closeScopeTx(s, false);
    throw err;
  }
}

type Fixture = 'no-terms' | 'terms-only' | 'joined';

/** A member at one of three points: signed up with ⛔ terms (`tc`); terms accepted (`assisted`); joined by paying (`null`). */
async function seedMember(t: TestApp, pariwarId: string, at: Fixture): Promise<string> {
  const memberId = randomUUID();
  await inScope(t, pariwarId, async (s) => {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    const ev = (eventType: string, payload: Json) =>
      memberDomain.projectMemberState(s.client, { memberId: mid, pariwarId: pid, eventType: eventType as never, payload: payload as never, actorId: memberId });
    await ev('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
    if (at === 'no-terms') return;
    await s.client.query(
      `INSERT INTO consent_records (subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload, granted_at)
       VALUES ($1, $2, 'tc_acceptance', 'member_self', '{}'::jsonb, now() - interval '1 minute')`,
      [memberId, pariwarId],
    );
    if (at === 'terms-only') return;
    await ev('member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual_fallback', actor: 'member', reason: 'fixture' });
    await ev('member.vyawastha_shulk_paid', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: `UTR-${randomUUID()}`, amount_inr: 110 });
  });
  return memberId;
}

function token(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

async function get(t: TestApp, opts: { token?: string } = {}): Promise<{ status: number; body: Json; headers: Record<string, unknown> }> {
  const res = await t.app.inject({
    method: 'GET',
    url: URL,
    headers: { origin: 'http://localhost:3001', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
  });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body, headers: res.headers };
}

/** Rows in the Pariwar's write tables — read as the pool's owner (⛔ RLS), scoped to the fresh Pariwar. */
async function writeCounts(t: TestApp, pariwarId: string): Promise<Json> {
  const r = await t.pool.query<Json>(
    `SELECT (SELECT count(*) FROM events_log WHERE pariwar_id = $1) AS events,
            (SELECT count(*) FROM audit_log_entries WHERE pariwar_id = $1) AS audit,
            (SELECT count(*) FROM consent_records WHERE pariwar_id = $1) AS consents`,
    [pariwarId],
  );
  return r.rows[0]!;
}

describe.skipIf(!hasDatabase)('Story 3.18 — GET /api/v1/member/joining/next-step — E2E', { timeout: 30000 }, () => {
  it('⛔ session → 401 `auth.session_required`', async () => {
    const t = await createTestApp();
    try {
      const res = await get(t);
      expect(res.status).toBe(401);
      expect(JSON.stringify(res.body)).toContain('auth.session_required');
    } finally {
      await teardown(t);
    }
  });

  it('⭐ a member session: the SESSION\'s member\'s step — `tc`, `assisted`, `null` for three members of one Pariwar; the body is EXACTLY `{ nextStep }` and parses strictly; `no-store`', async () => {
    const t = await createTestApp();
    try {
      const pariwarId = randomUUID();
      const noTerms = await seedMember(t, pariwarId, 'no-terms');
      const termsOnly = await seedMember(t, pariwarId, 'terms-only');
      const joined = await seedMember(t, pariwarId, 'joined');

      for (const [memberId, expected] of [
        [noTerms, 'tc'],
        [termsOnly, 'assisted'],
        [joined, null],
      ] as const) {
        const res = await get(t, { token: token(t, memberId, pariwarId) });
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ nextStep: expected });
        expect(Object.keys(res.body)).toEqual(['nextStep']);
        expect(MemberJoiningNextStepResponse.parse(res.body)).toEqual({ nextStep: expected });
        expect(res.headers['cache-control']).toBe('no-store');
      }
    } finally {
      await teardown(t);
    }
  });

  it('⭐ ⛔ write of any kind — events, audit lines and consents in the member\'s Pariwar are the same before and after (with the control that the read answered)', async () => {
    const t = await createTestApp();
    try {
      const pariwarId = randomUUID();
      const memberId = await seedMember(t, pariwarId, 'terms-only');
      const before = await writeCounts(t, pariwarId);
      expect(Number(before.events)).toBeGreaterThan(0); // the control: the counts see this Pariwar's rows
      expect(Number(before.consents)).toBe(1);
      const res = await get(t, { token: token(t, memberId, pariwarId) });
      expect(res.body).toEqual({ nextStep: 'assisted' });
      await get(t, { token: token(t, memberId, pariwarId) });
      expect(await writeCounts(t, pariwarId)).toEqual(before);
    } finally {
      await teardown(t);
    }
  });

  it('an ADMIN\'s cookie session (⛔ bearer token) → 401 `auth.session_required` (the control: the same client is authenticated as an admin)', async () => {
    const fakeWebauthn = new FakeWebAuthnProvider();
    const t = await createTestApp({ webauthn: fakeWebauthn });
    let userId: string | undefined;
    try {
      // `authenticateAdmin` — copied from `identity-check-notice.spec.ts` (it is ⛔ exported there).
      const email = `admin-${randomUUID()}@example.test`;
      const password = 'CorrectHorseBatteryStaple9';
      userId = await adminAuthService.createAdminAccount(t.deps, { email, password });
      const client: Client = makeClient(t.app);
      fakeWebauthn.nextRegistration = {
        verified: true,
        credential: { id: `cred-${userId}`, publicKey: Buffer.from(userId).toString('base64url'), counter: 0 },
      };
      const credentialId = fakeWebauthn.nextRegistration.credential!.id;
      const enrollToken = adminAuthService.mintEnrollmentToken(t.deps, userId);
      await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: enrollToken } });
      await client.inject({
        method: 'POST',
        url: '/api/v1/auth/passkey/register/verify',
        payload: { response: { id: 'browser' }, enrollmentToken: enrollToken },
      });
      fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
      await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
      await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
      const verify = await client.inject({
        method: 'POST',
        url: '/api/v1/auth/passkey/authenticate/verify',
        payload: { response: { id: credentialId } },
      });
      expect(verify.statusCode).toBe(200); // the control: an authenticated admin session

      const res = await client.inject({ method: 'GET', url: URL });
      expect(res.statusCode).toBe(401);
      expect(res.body).toContain('auth.session_required');
    } finally {
      if (userId !== undefined) {
        await t.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = $1`, [userId]);
      }
      await teardown(t);
    }
  });
});
