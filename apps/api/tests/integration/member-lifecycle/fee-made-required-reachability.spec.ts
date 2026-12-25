// Story 3.17a (AC13; Task 9.1) — the fee made REQUIRED, end to end on real producers, ⛔ a hand-seeded grace and ⛔ a stub of the switch:
//   a free member joins by the real Submit → the real lock-in expiry tick makes them `active` → the Super Admin turns the switch on through
//   the real route, up to `full` → the renewal tick, with the PRODUCTION reader (`createJoiningFeeRequiredReader`, `@twt/jobs`), starts their
//   90 days in their FIRST year → `renewal-status` says 90 days, 
//     (a) they pay by the joining route (Home's own button) → `active`;
//     (b) they do not → still in grace at day 89, lapsed at day 90, both found by the REAL scan;
//     (c) the Super Admin makes it optional again → `active` on the next tick, and a fresh 90 days if it is required once more.
// Time passes by shifting the member's WHOLE history (`shiftMemberHistory` — the recorded end included); every tick runs at the real now.

import { randomUUID } from 'node:crypto';

import { ids, member as memberDomain } from '@twt/domain';
import { shiftMemberHistory } from '@twt/domain/src/test-utils/membership-year-seed.js';
import { createJoiningFeeRequiredReader } from '@twt/jobs/src/member-renewal-lifecycle.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, makeClient, teardown, type TestApp } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
type Json = Record<string, unknown>;
const ACCESS_TTL_MS = 15 * 60 * 1000;
const BASE = '/api/v1/member/vyawastha-shulk';
const KEY = 'joining_fee_required';

/** A `pending-fee` member with gate facts and a 15-day lock-in clause; KYC through the fixture callback + the real confirm. */
async function readyMember(t: TestApp): Promise<{ memberId: string; pariwarId: string }> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId: mid, pariwarId: pid, eventType: 'member.signup_initiated', actorId: memberId,
      payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
    });
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  await t.pool.query(
    `INSERT INTO member_nominees (member_id, pariwar_id, rank, name_ciphertext, relationship, mobile_ciphertext, split_pct)
     VALUES ($1, $2, 1, 'enc:v1:name', 'spouse', 'enc:v1:mobile', 100)`,
    [memberId, pariwarId],
  );
  const consentId = randomUUID();
  await t.pool.query(
    `INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload)
     VALUES ($1, $2, $3, 'medical_disclosure_ack', 'member_self', '{}'::jsonb)`,
    [consentId, memberId, pariwarId],
  );
  await t.pool.query(
    `INSERT INTO member_medical_disclosures
       (member_id, pariwar_id, ima_list_version, disclosed_conditions_ciphertext, condition_count, acknowledgment_text_locale, clause_version_id, consent_id)
     VALUES ($1, $2, 'ima-v1', 'enc:v1:[]', 0, 'en', $3, $4)`,
    [memberId, pariwarId, randomUUID(), consentId],
  );
  await t.pool.query(
    `INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload)
     VALUES ($1, $2, $3, 'tc_acceptance', 'member_self', '{}'::jsonb)`,
    [randomUUID(), memberId, pariwarId],
  );
  await t.pool.query(
    `INSERT INTO clause_versions (clause_version_id, clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
     VALUES ($1, 'niy.lock-in.policy', $2, 1, '2025-01-01T00:00:00Z', $3::jsonb, 'pool')`,
    [randomUUID(), pariwarId, JSON.stringify({ rule_code: 'LOCK-IN', lock_in_days: 15, provisional: true })],
  );
  // The fixture provider returns a canned profile and does not persist OAuth transactions. Seed only its correlation row,
  // like kyc-signup.spec.ts; the real callback writes the profile and the real confirm emits kyc_completed.
  const state = `state-${randomUUID()}`;
  const transaction = await t.pool.query<{ transaction_id: string }>(
    `INSERT INTO kyc_transactions
       (member_id, pariwar_id, provider, intent, state, code_verifier, redirect_uri, status, expires_at)
     VALUES ($1, $2, 'fixture', 'signup', $3, 'verifier', 'https://app.twt.local/kyc/callback', 'pending', now() + interval '15 min')
     RETURNING transaction_id`,
    [memberId, pariwarId, state],
  );
  const callback = await t.app.inject({
    method: 'POST', url: '/api/v1/kyc/callback',
    headers: { origin: 'http://localhost:3001' },
    payload: { state, code: 'auth-code' },
  });
  expect(callback.statusCode).toBe(200);
  expect(callback.json().verificationStrength).toBe('aadhaar_kyc');
  expect(await stateOf(t, memberId, pariwarId)).toBe('pending-kyc');
  const confirm = await call(t, 'POST', '/api/v1/member/kyc/confirm', memberId, pariwarId, {
    transactionId: transaction.rows[0]!.transaction_id,
  });
  expect(confirm.status).toBe(200);
  expect(confirm.body['lifecycleState']).toBe('pending-fee');
  return { memberId, pariwarId };
}

function tokenFor(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

async function call(t: TestApp, method: 'GET' | 'POST', url: string, memberId: string, pariwarId: string, payload?: Json) {
  const res = await t.app.inject({
    method,
    url,
    ...(payload !== undefined ? { payload } : {}),
    headers: { origin: 'http://localhost:3001', authorization: `Bearer ${tokenFor(t, memberId, pariwarId)}` },
  });
  let body: Json = {};
  try {
    body = res.json() as Json;
  } catch {
    body = {};
  }
  return { status: res.statusCode, body };
}

async function stateOf(t: TestApp, memberId: string, pariwarId: string): Promise<string> {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    return await memberDomain.getCurrentMemberState(scopeTx.tx, ids.memberId(memberId));
  } finally {
    await closeScopeTx(scopeTx, false);
  }
}


describe.skipIf(!hasDatabase)('Story 3.17a — the fee made required, end to end (AC13)', { timeout: 120_000 }, () => {
  let t: TestApp;
  let fakeWebauthn: FakeWebAuthnProvider;
  const createdUserIds: string[] = [];
  const createdPariwarIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    t = await createTestApp({ webauthn: fakeWebauthn, env: { VYAWASTHA_SHULK_VPA: 'twt-trust@upi' } });
  });

  afterAll(async () => {
    const c = await t.pool.connect();
    try {
      if (createdPariwarIds.length > 0) {
        await c.query(`DELETE FROM feature_flag_versions WHERE pariwar_id = ANY($1)`, [createdPariwarIds]);
      }
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
    }
    await teardown(t);
  });

  async function authenticate(displayName: string): Promise<{ client: Client; userId: string }> {
    const email = `fee-required-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(t.deps, { email, password, displayName });
    createdUserIds.push(userId);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(t.app);
    const enroll = service.mintEnrollmentToken(t.deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: enroll } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: enroll } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function grant(userId: string, pariwarId: string, role: string, dimension: 'pariwar' | 'global'): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query(
        `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
        [userId, pariwarId, role, dimension, dimension === 'pariwar' ? pariwarId : null],
      );
    } finally {
      c.release();
    }
  }

  type M = { memberId: string; pariwarId: string };
  const status = async (m: M) => (await call(t, 'GET', `${BASE}/renewal-status`, m.memberId, m.pariwarId)).body;
  const feeOptional = async (m: M) => (await call(t, 'GET', `${BASE}/status`, m.memberId, m.pariwarId)).body['feeOptional'];
  /** One nightly run at the real now, with the production reader; the members are found by the scan. */
  const nightlyRun = async (pariwarId: string) => {
    const now = new Date();
    const r = await memberDomain.runRenewalLifecycleTick(t.pool, now, { isFeeRequired: createJoiningFeeRequiredReader(now), pariwarIds: [pariwarId] });
    expect(r.failed).toEqual([]);
    return r;
  };

  /** Turn the switch through the real route, step by step, then wait until the member's own `/status` serves it (the 5 s flag cache). */
  async function flip(su: Client, m: M, states: readonly string[], optional: boolean): Promise<void> {
    for (const state of states) {
      const res = await su.inject({
        method: 'POST',
        url: `/api/v1/p/${m.pariwarId}/feature-flags/${KEY}/versions`,
        payload: {
          state,
          cohort_definition: { clauses: [{ dimension: 'district', op: 'in', values: ['patna'] }] },
          fallback_default: false,
          owner: 'solo-builder',
          dead_by: '2027-12-31',
          rationale: 'Story 3.17a end-to-end test',
        },
      });
      expect(res.statusCode, `${state}: ${res.body}`).toBe(200);
    }
    for (let i = 0; (await feeOptional(m)) !== optional; i += 1) {
      if (i > 80) throw new Error('the switch never reached the member’s status');
      await new Promise((r) => setTimeout(r, 100));
    }
  }

  /** Joined free by the real Submit, `active` by the real lock-in tick, the fee then made required by the Super Admin, graced. */
  async function gracedFreeMember(): Promise<{ m: M; su: Client }> {
    const m = await readyMember(t);
    createdPariwarIds.push(m.pariwarId);
    const submit = await call(t, 'POST', `${BASE}/submit`, m.memberId, m.pariwarId, {});
    expect(submit.status).toBe(200);
    await shiftMemberHistory(t.pool, m.memberId, 16); // the 15-day joining wait
    expect((await memberDomain.runLockInExpiryTick(t.pool, new Date(), { pariwarIds: [m.pariwarId] })).expiredActive).toEqual([m.memberId]);

    // While the fee is optional the nightly run leaves them alone.
    const before = await nightlyRun(m.pariwarId);
    expect([before.neverPaid, before.graceEntered]).toEqual([[m.memberId], 0]);

    const su = await authenticate('Super Admin');
    await grant(su.userId, m.pariwarId, 'super_admin', 'global');
    await flip(su.client, m, ['canary', 'rollout', 'full'], false);
    expect(await status(m)).toEqual({ paid_through: null, days_until_lapse: null, in_renewal_grace: false, grace_remaining_days: null });

    expect((await nightlyRun(m.pariwarId)).graceEntered).toBe(1);
    expect(await status(m)).toEqual({ paid_through: null, days_until_lapse: 90, in_renewal_grace: true, grace_remaining_days: 90 });
    return { m, su: su.client };
  }

  it('⭐ (a) pays by the joining route ⇒ active, and the next nightly run changes nothing', async () => {
    const { m } = await gracedFreeMember();
    const intent = await call(t, 'POST', `${BASE}/intent`, m.memberId, m.pariwarId, {});
    const paid = await call(t, 'POST', `${BASE}/confirm`, m.memberId, m.pariwarId, { tr: String(intent.body['tr']), utr: `6${String(Date.now()).slice(-11)}` });
    expect(paid.status).toBe(200);
    expect(await stateOf(t, m.memberId, m.pariwarId)).toBe('active');
    const after = await status(m);
    expect(after['in_renewal_grace']).toBe(false);
    expect(Number(after['days_until_lapse'])).toBeGreaterThan(91); // paid for the rest of the year they are in
    const r = await nightlyRun(m.pariwarId);
    expect([r.graceEntered, r.restoredPaid]).toEqual([0, []]);
    expect(await stateOf(t, m.memberId, m.pariwarId)).toBe('active');
  });

  it('⭐ (b) does not pay ⇒ still in grace at day 89, lapsed at day 90', async () => {
    const { m } = await gracedFreeMember();
    await shiftMemberHistory(t.pool, m.memberId, 89);
    const day89 = await nightlyRun(m.pariwarId);
    expect([day89.scanned, day89.graceExpired]).toEqual([1, 0]);
    expect(await status(m)).toMatchObject({ days_until_lapse: 1, in_renewal_grace: true });
    await shiftMemberHistory(t.pool, m.memberId, 1);
    const day90 = await nightlyRun(m.pariwarId);
    expect([day90.scanned, day90.graceExpired]).toEqual([1, 1]);
    expect(await stateOf(t, m.memberId, m.pariwarId)).toBe('lapsed-unpaid');
    expect(await status(m)).toEqual({ paid_through: null, days_until_lapse: 0, in_renewal_grace: false, grace_remaining_days: null });
  });

  it('⭐ (c) lapsed, then the fee is optional again ⇒ active on the next run; required once more ⇒ a fresh 90 days', async () => {
    const { m, su } = await gracedFreeMember();
    await shiftMemberHistory(t.pool, m.memberId, 91);
    expect((await nightlyRun(m.pariwarId)).graceExpired).toBe(1);
    await flip(su, m, ['rolled_back'], true); // from `full` the ladder's only way back
    expect((await nightlyRun(m.pariwarId)).lifted).toBe(1);
    expect(await stateOf(t, m.memberId, m.pariwarId)).toBe('active');
    await flip(su, m, ['canary', 'rollout', 'full'], false);
    expect((await nightlyRun(m.pariwarId)).graceEntered).toBe(1);
    expect(await status(m)).toMatchObject({ days_until_lapse: 90, in_renewal_grace: true });
  });

  // Code review round 2 (CR2-P7) — AC10: a staged version that matches nobody reads as optional, for the REAL reader, and DOES lift.
  it('(d) in grace, the switch back at a STAGED state whose cohort matches nobody ⇒ active on the next run', async () => {
    const { m, su } = await gracedFreeMember();
    await flip(su, m, ['rolled_back', 'canary'], true);
    const version = await t.pool.query<{ state: string }>(
      `SELECT state::text AS state FROM feature_flag_versions WHERE pariwar_id = $1 AND flag_key = $2 ORDER BY version DESC LIMIT 1`,
      [m.pariwarId, KEY],
    );
    expect(version.rows[0]!.state).toBe('canary'); // the version in force is the staged one, ⛔ the rollback
    expect((await nightlyRun(m.pariwarId)).lifted).toBe(1);
    expect(await stateOf(t, m.memberId, m.pariwarId)).toBe('active');
  });
});
