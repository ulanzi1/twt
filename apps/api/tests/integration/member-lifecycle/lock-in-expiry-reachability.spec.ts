// Story 3.14 (AC9; Task 5.4) — the lock-in ends END TO END, on members who joined through the REAL routes, ⛔ a hand-seeded
// `member.lock_in_expired`. Both joining paths: a 3.17 Submit in a fee-optional Pariwar (the default) and a 3.6b payer's
// Confirm in a fee-required one → `lock-in` (written by `enterLockIn`, the one production emitter of the marker) → the
// marker back-dated → the REAL tick at real `now` → `active` (identity verified) / `pending-valid` (not). Then, on SEPARATE
// members, what this story makes reachable: (i) withdrawal (409 before the tick, accepted after) and 6.38's claim-door
// refusal of a member who has left; (ii) `is_valid` / `is_assignable` / `is_active` through the validity read — the cache
// FILLED before the tick (a read after only would be vacuous; `0036`'s trigger must drop it); (iii) the payer's grace, through
// the 3.8 tick with an `isFeeRequired` STUB (the real reader, `createJoiningFeeRequiredReader`, lives in `apps/jobs`).
// Gate facts seeded the `joining-wait-length-real-path.spec.ts` way (copied — a spec file exports nothing).

import { randomUUID } from 'node:crypto';

import { claim as claimDomain, ids, member as memberDomain } from '@twt/domain';
import { shiftMemberHistory } from '@twt/domain/src/test-utils/membership-year-seed.js';
import { describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import * as memberAuthRepo from '../../../src/modules/auth/member/member-auth.repo.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { requireJoiningFee } from '../_joining-fee-flag.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
type Json = Record<string, unknown>;
const VPA_ENV = { VYAWASTHA_SHULK_VPA: 'twt-trust@upi' };
const BASE = '/api/v1/member/vyawastha-shulk';
let utrSeq = 700000;
const nextUtr = (): string => `8${String(utrSeq++).padStart(11, '0')}`;

/** A `pending-fee` member with gate facts and a 15-day lock-in clause; aadhaar KYC uses the fixture callback + confirm. */
async function readyMember(t: TestApp, kyc: 'aadhaar_kyc' | 'self_declared' | null): Promise<{ memberId: string; pariwarId: string }> {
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
    if (kyc !== 'aadhaar_kyc') {
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId: mid, pariwarId: pid, eventType: 'member.kyc_manual_fallback', actorId: memberId,
        payload: { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'manual_fallback' },
      });
    }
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
  if (kyc === 'aadhaar_kyc') {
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
    const beforeCallback = await t.pool.query<{ at: Date }>('SELECT clock_timestamp() AS at');
    const callback = await t.app.inject({
      method: 'POST', url: '/api/v1/kyc/callback',
      headers: { origin: 'http://localhost:3001' },
      payload: { state, code: 'auth-code' },
    });
    expect(callback.statusCode).toBe(200);
    expect(callback.json().verificationStrength).toBe('aadhaar_kyc');
    const profile = await t.pool.query<{ identity_verified_at: Date; source: string; at: Date }>(
      `SELECT identity_verified_at, source, clock_timestamp() AS at FROM member_kyc_profiles WHERE member_id = $1`, [memberId],
    );
    const verifiedAt = profile.rows[0]!.identity_verified_at;
    expect(profile.rows[0]!.source).toBe('digilocker');
    expect(verifiedAt.getTime()).toBeGreaterThanOrEqual(beforeCallback.rows[0]!.at.getTime());
    expect(verifiedAt.getTime()).toBeLessThanOrEqual(profile.rows[0]!.at.getTime());
    expect(await stateOf(t, memberId, pariwarId)).toBe('pending-kyc');
    const confirm = await call(t, 'POST', '/api/v1/member/kyc/confirm', memberId, pariwarId, {
      transactionId: transaction.rows[0]!.transaction_id,
    });
    expect(confirm.status).toBe(200);
    expect(confirm.body['lifecycleState']).toBe('pending-fee');
    const afterConfirm = await t.pool.query<{ identity_verified_at: Date }>(
      `SELECT identity_verified_at FROM member_kyc_profiles WHERE member_id = $1`, [memberId],
    );
    expect(afterConfirm.rows[0]!.identity_verified_at).toEqual(verifiedAt);
  } else if (kyc !== null) {
    await t.pool.query(
      `INSERT INTO member_kyc_profiles
         (member_id, pariwar_id, name_ciphertext, dob_ciphertext, photo_ciphertext, aadhaar_masked_id, verification_strength, source, trustee_verified)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'enc:v1:photo', NULL, $3, $4, false)`,
      [memberId, pariwarId, kyc, 'manual'],
    );
  }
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

/** Join through the REAL route: Submit (fee optional) or intent + Confirm (fee required). Asserts `lock-in`. */
async function join(t: TestApp, path: 'submit' | 'payer', memberId: string, pariwarId: string): Promise<void> {
  if (path === 'submit') {
    const r = await call(t, 'POST', `${BASE}/submit`, memberId, pariwarId, {});
    expect(r.status).toBe(200);
  } else {
    await requireJoiningFee(t.pool, pariwarId);
    const intent = await call(t, 'POST', `${BASE}/intent`, memberId, pariwarId, {});
    const confirm = await call(t, 'POST', `${BASE}/confirm`, memberId, pariwarId, { tr: String(intent.body['tr']), utr: nextUtr() });
    expect(confirm.status).toBe(200);
  }
  expect(await stateOf(t, memberId, pariwarId)).toBe('lock-in');
}

/** Back-date the ONE `lock_in_entered` the real route wrote (triggers off, as the superuser). */
async function backdateLockIn(t: TestApp, memberId: string, daysAgo: number): Promise<void> {
  const c = await t.pool.connect();
  try {
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    const r = await c.query(
      `UPDATE events_log SET occurred_at = now() - make_interval(days => $2) WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`,
      [memberId, daysAgo],
    );
    expect(r.rowCount).toBe(1);
    await c.query('COMMIT');
  } finally {
    c.release();
  }
}

async function stateOf(t: TestApp, memberId: string, pariwarId: string): Promise<string> {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    return await memberDomain.getCurrentMemberState(scopeTx.tx, ids.memberId(memberId));
  } finally {
    await closeScopeTx(scopeTx, false);
  }
}

const tick = (t: TestApp, pariwarId: string) => memberDomain.runLockInExpiryTick(t.pool, new Date(), { pariwarIds: [pariwarId] });

describe.skipIf(!hasDatabase)('Story 3.14 — the lock-in ends end to end on the real joining paths (AC9)', { timeout: 90_000 }, () => {
  it('⭐ a Submit-joiner (fee optional): verified ⇒ active, unverified ⇒ pending-valid — through the real routes and the real tick', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const verified = await readyMember(t, 'aadhaar_kyc');
      const unverified = await readyMember(t, 'self_declared');
      await join(t, 'submit', verified.memberId, verified.pariwarId);
      await join(t, 'submit', unverified.memberId, unverified.pariwarId);
      // AC13's premise (code review R2-P7), on the REAL route: Submit writes `joining_submitted` and `lock_in_entered` in ONE
      // transaction, so both carry the same `occurred_at` — `lock-in-expiry-vs-joining-wait.test.ts` models it by passing ONE instant
      // to both sides, which would pass whatever the route did. ⚠ Before the back-date (it moves the marker only).
      for (const m of [verified.memberId, unverified.memberId]) {
        const stamps = await t.pool.query<{ event_type: string; occurred_at: Date }>(
          `SELECT event_type, occurred_at FROM events_log
            WHERE stream_id = $1 AND event_type IN ('member.joining_submitted', 'member.lock_in_entered')`,
          [m],
        );
        expect(stamps.rows.map((r) => r.event_type).sort()).toEqual(['member.joining_submitted', 'member.lock_in_entered']);
        expect(stamps.rows[0]!.occurred_at.getTime()).toBe(stamps.rows[1]!.occurred_at.getTime());
      }
      await backdateLockIn(t, verified.memberId, 16);
      await backdateLockIn(t, unverified.memberId, 16);

      expect((await tick(t, verified.pariwarId)).expiredActive).toEqual([verified.memberId]);
      expect((await tick(t, unverified.pariwarId)).expiredPendingValid).toEqual([unverified.memberId]);
      expect(await stateOf(t, verified.memberId, verified.pariwarId)).toBe('active');
      expect(await stateOf(t, unverified.memberId, unverified.pariwarId)).toBe('pending-valid');
    } finally {
      await teardown(t);
    }
  });

  it("⭐ a payer's Confirm (fee required) ⇒ active; the receipt's own `valid_through` back-dated ALONE does nothing; the WHOLE history shifted a year ⇒ the 3.8 tick graces them", async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'aadhaar_kyc');
      await join(t, 'payer', memberId, pariwarId);
      await backdateLockIn(t, memberId, 16);
      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      expect(await stateOf(t, memberId, pariwarId)).toBe('active');

      // ⚠ A STUB of the fee switch: `true` for THIS Pariwar only. The 3.8 scan is scoped to it too (`pariwarIds`, the TEST SEAM —
      // review R2-P8: the live suites run in parallel and an unscoped tick would move other files' back-dated members). The
      // real reader is `createJoiningFeeRequiredReader` in `apps/jobs`.
      const isFeeRequired: memberDomain.FeeRequiredReader = async (_tx, _client, pid) => String(pid) === pariwarId;

      // ⭐ Story 3.19 (AC13) — the receipt's OWN horizon moved 2 days into the past is now a NO-OP: the tick reads the membership
      // year (anchor + fold), ⛔ the receipt column.
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        await c.query("SET LOCAL session_replication_role = 'replica'");
        const r = await c.query(`UPDATE vyawastha_shulk_receipts SET valid_through = now() - interval '2 days' WHERE member_id = $1`, [memberId]);
        expect(r.rowCount).toBe(1);
        await c.query('COMMIT');
      } finally {
        c.release();
      }
      await memberDomain.runRenewalLifecycleTick(t.pool, new Date(), { isFeeRequired, pariwarIds: [pariwarId] });
      expect(await stateOf(t, memberId, pariwarId)).toBe('active');

      // (iii) Grace — the member's WHOLE history (events, `identity_verified_at`, the receipt's `paid_at`) shifted back a year and
      // two days (⛔ the anchor alone — the receipt's real `paid_at` would then sit in year 2), the tick at the REAL now.
      await shiftMemberHistory(t.pool, memberId, 367);
      await memberDomain.runRenewalLifecycleTick(t.pool, new Date(), { isFeeRequired, pariwarIds: [pariwarId] });
      expect(await stateOf(t, memberId, pariwarId)).toBe('active-in-grace');
    } finally {
      await teardown(t);
    }
  });

  it('(i) withdrawal: 409 `withdrawal.invalid_state` while in lock-in, accepted once the tick ends it; then 6.38’s claim door refuses `left`', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'aadhaar_kyc');
      await join(t, 'submit', memberId, pariwarId);
      await backdateLockIn(t, memberId, 16);
      const elevate = () =>
        memberAuthRepo.insertElevation(t.deps.pool, { memberId, actionContext: 'withdrawal', elevatedUntil: new Date(Date.now() + 5 * 60 * 1000) });

      await elevate();
      const before = await call(t, 'POST', '/api/v1/member/withdrawal', memberId, pariwarId, { reasonCode: 'relocation' });
      expect(before.status).toBe(409);
      expect(String((before.body['error'] as Json)?.['code'])).toBe('withdrawal.invalid_state');

      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      await elevate();
      const after = await call(t, 'POST', '/api/v1/member/withdrawal', memberId, pariwarId, { reasonCode: 'relocation' });
      expect(after.status).toBe(200);
      expect(after.body['state']).toBe('withdrawn');

      const scopeTx = await openScopeTx(t.deps, pariwarId);
      try {
        expect(await claimDomain.resolveClaimIntakeDoor(scopeTx.tx, ids.memberId(memberId))).toEqual({ kind: 'refused', reason: 'left' });
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    } finally {
      await teardown(t);
    }
  });

  it('(ii) the validity read — cache FILLED before the tick — flips: active (valid, assignable, ACTIVE) and pending-valid (none of the three)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const v = await readyMember(t, 'aadhaar_kyc');
      const u = await readyMember(t, 'self_declared');
      for (const m of [v, u]) {
        await join(t, 'submit', m.memberId, m.pariwarId);
        await backdateLockIn(t, m.memberId, 16);
      }
      const read = async (m: { memberId: string; pariwarId: string }) => {
        const r = await call(t, 'GET', '/api/v1/member/validity', m.memberId, m.pariwarId);
        expect(r.status).toBe(200);
        const body = (r.body['validity'] ?? r.body) as Json;
        return { isValid: body['isValid'] ?? body['is_valid'], isAssignable: body['isAssignable'] ?? body['is_assignable'], isActive: body['isActive'] ?? body['is_active'] };
      };
      // BEFORE — in lock-in: covered and on the roster, ⛔ active. These reads fill the validity cache.
      expect(await read(v)).toEqual({ isValid: true, isAssignable: true, isActive: false });
      expect(await read(u)).toEqual({ isValid: true, isAssignable: true, isActive: false });

      await tick(t, v.pariwarId);
      await tick(t, u.pariwarId);

      // AFTER — the cache was dropped by the events_log trigger (0036): a stale cache would still say the "before" values.
      expect(await read(v)).toEqual({ isValid: true, isAssignable: true, isActive: true });
      expect(await read(u)).toEqual({ isValid: false, isAssignable: false, isActive: false });
    } finally {
      await teardown(t);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// ⭐ Story 3.19 (AC13) — the membership year END TO END on the real producers: the real joining routes, the real 3.14 tick, the
// real renewal tick and the real renew/confirm. Time is moved ONLY by shifting a member's WHOLE history back (`shiftMemberHistory`
// — events, `identity_verified_at`, every receipt's `paid_at`; triggers off) and every tick runs at the REAL now (a future `now`
// would break the once-per-P marker). The fee switch is a per-Pariwar STUB (the real reader lives in `apps/jobs`).
// (a)'s DigiLocker identity is written by the real callback using the fixture provider, then confirmed through the real route.
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe.skipIf(!hasDatabase)('Story 3.19 — the membership year end to end (AC13)', { timeout: 90_000 }, () => {
  const required = (pariwarId: string): memberDomain.FeeRequiredReader => async (_tx, _c, pid) => String(pid) === pariwarId;
  const optional: memberDomain.FeeRequiredReader = async () => false;
  const renewalTick = (t: TestApp, pariwarId: string, isFeeRequired: memberDomain.FeeRequiredReader) =>
    memberDomain.runRenewalLifecycleTick(t.pool, new Date(), { isFeeRequired, pariwarIds: [pariwarId] });

  async function firstLockIn(t: TestApp, memberId: string): Promise<Date> {
    const r = await t.pool.query<{ at: Date }>(
      `SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered' ORDER BY event_version LIMIT 1`,
      [memberId],
    );
    return r.rows[0]!.at;
  }
  async function verifiedAt(t: TestApp, memberId: string): Promise<Date | null> {
    const r = await t.pool.query<{ v: Date | null }>(`SELECT identity_verified_at AS v FROM member_kyc_profiles WHERE member_id = $1`, [memberId]);
    return r.rows[0]?.v ?? null;
  }
  async function paidAt(t: TestApp, memberId: string): Promise<Date> {
    const r = await t.pool.query<{ p: Date }>(`SELECT paid_at AS p FROM vyawastha_shulk_receipts WHERE member_id = $1 ORDER BY paid_at LIMIT 1`, [memberId]);
    return r.rows[0]!.p;
  }
  const countOf = async (t: TestApp, memberId: string, type: string) =>
    Number((await t.pool.query<{ n: string }>(`SELECT count(*) AS n FROM events_log WHERE stream_id = $1 AND event_type = $2`, [memberId, type])).rows[0]!.n);

  it('(a) a DigiLocker payer: A = L, P = G_1; a year on ⇒ active ⇒ grace; a renewal payment ⇒ active and P = G_2 (the anniversary did not move)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'aadhaar_kyc');
      await join(t, 'payer', memberId, pariwarId);
      const L = await firstLockIn(t, memberId);
      expect((await verifiedAt(t, memberId))!.getTime()).toBeLessThanOrEqual(L.getTime()); // V before L ⇒ A = L
      const status0 = await call(t, 'GET', `${BASE}/renewal-status`, memberId, pariwarId);
      expect(status0.body['paid_through']).toBe(memberDomain.addMembershipYears(L, 1).toISOString());

      await shiftMemberHistory(t.pool, memberId, 367);
      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      await renewalTick(t, pariwarId, required(pariwarId));
      expect(await stateOf(t, memberId, pariwarId)).toBe('active-in-grace');

      const shiftedL = await firstLockIn(t, memberId);
      const intent = await call(t, 'POST', `${BASE}/renew/intent`, memberId, pariwarId, {});
      const renewed = await call(t, 'POST', `${BASE}/renew/confirm`, memberId, pariwarId, { tr: String(intent.body['tr']), utr: nextUtr() });
      expect(renewed.status).toBe(200);
      expect(await stateOf(t, memberId, pariwarId)).toBe('active');
      const status1 = await call(t, 'GET', `${BASE}/renewal-status`, memberId, pariwarId);
      expect(status1.body['paid_through']).toBe(memberDomain.addMembershipYears(shiftedL, 2).toISOString());
    } finally {
      await teardown(t);
    }
  });

  it('(b) a typed-in payer confirmed by staff N days into lock-in: A = the confirmation, P = A + 1 y — N days after the payment-anchored date; a year on ⇒ active ⇒ grace', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const N = 5;
      const { memberId, pariwarId } = await readyMember(t, 'self_declared');
      await join(t, 'payer', memberId, pariwarId);
      await shiftMemberHistory(t.pool, memberId, N); // the joining N days ago; still inside the 15-day lock-in
      expect(await stateOf(t, memberId, pariwarId)).toBe('lock-in');
      const status0 = await call(t, 'GET', `${BASE}/renewal-status`, memberId, pariwarId);
      expect(status0.body['paid_through']).toBeNull(); // paid, but no year yet

      // Staff confirm at the REAL now (⛔ producing N by moving identity_verified_at).
      const scopeTx = await openScopeTx(t.deps, pariwarId);
      try {
        await memberDomain.recordIdentityValidation(scopeTx.client, {
          memberId: ids.memberId(memberId),
          pariwarId: ids.pariwarId(pariwarId),
          outcome: 'confirmed',
          evidenceKind: 'photo_id_in_person',
          documentKind: 'voter_id',
          notConfirmedReason: null,
          noteCiphertext: null,
          actorId: randomUUID(),
          actorDisplay: 'Asha District Admin',
          route: 'in_person',
        });
        await closeScopeTx(scopeTx, true);
      } catch (err) {
        await closeScopeTx(scopeTx, false);
        throw err;
      }
      const V = (await verifiedAt(t, memberId))!;
      const status1 = await call(t, 'GET', `${BASE}/renewal-status`, memberId, pariwarId);
      expect(status1.body['paid_through']).toBe(memberDomain.addMembershipYears(V, 1).toISOString());
      // N days after the payment-anchored `paid_at + 1 y`, computed from the SHIFTED paid_at (⛔ the receipt's own column).
      const paymentAnchored = memberDomain.addMembershipYears(await paidAt(t, memberId), 1);
      const diffDays = (new Date(String(status1.body['paid_through'])).getTime() - paymentAnchored.getTime()) / (24 * 60 * 60 * 1000);
      expect(diffDays).toBeGreaterThan(N - 0.01);
      expect(diffDays).toBeLessThan(N + 0.01);

      await shiftMemberHistory(t.pool, memberId, 367);
      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      await renewalTick(t, pariwarId, required(pariwarId));
      expect(await stateOf(t, memberId, pariwarId)).toBe('active-in-grace');
    } finally {
      await teardown(t);
    }
  });

  it('(c) a typed-in payer NEVER confirmed: never a renewal candidate; status all-null with everPaid = true', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'self_declared');
      await join(t, 'payer', memberId, pariwarId);
      await shiftMemberHistory(t.pool, memberId, 400);
      expect((await tick(t, pariwarId)).expiredPendingValid).toEqual([memberId]);
      const r = await renewalTick(t, pariwarId, required(pariwarId));
      expect(r.scanned).toBe(0);
      const scopeTx = await openScopeTx(t.deps, pariwarId);
      try {
        const status = await memberDomain.getVyawasthaShulkStatus(scopeTx.tx, ids.pariwarId(pariwarId), ids.memberId(memberId), new Date());
        expect(status).toEqual({ paidThrough: null, everPaid: true, daysUntilGraceEnds: null, inRenewalGrace: false, graceRemainingDays: null });
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    } finally {
      await teardown(t);
    }
  });

  it('(d) fee OPTIONAL: a payer who does not pay again gets the Day-0 marker ONCE (at G_1) and nothing at the next anniversary; ⛔ grace, ⛔ reminder', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'aadhaar_kyc');
      // A payer's Confirm where the fee is OPTIONAL (no switch row) — their Confirm is their Submit.
      const intent = await call(t, 'POST', `${BASE}/intent`, memberId, pariwarId, {});
      const confirm = await call(t, 'POST', `${BASE}/confirm`, memberId, pariwarId, { tr: String(intent.body['tr']), utr: nextUtr() });
      expect(confirm.status).toBe(200);
      await shiftMemberHistory(t.pool, memberId, 383); // a year and the lock-in past
      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      const r1 = await renewalTick(t, pariwarId, optional);
      expect(await countOf(t, memberId, 'member.valid_through_reached')).toBe(1);
      await shiftMemberHistory(t.pool, memberId, 366); // the SECOND anniversary passed — P is still G_1
      const r2 = await renewalTick(t, pariwarId, optional);
      expect(await countOf(t, memberId, 'member.valid_through_reached')).toBe(1);
      expect(await countOf(t, memberId, 'member.grace_entered')).toBe(0);
      expect([...r1.remindersDue, ...r2.remindersDue]).toEqual([]);
      expect(await stateOf(t, memberId, pariwarId)).toBe('active');
    } finally {
      await teardown(t);
    }
  });
});
