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

/** A `pending-fee` member with the other gate facts, a 15-day lock-in clause and (optionally) a KYC row. */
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
    await memberDomain.projectMemberState(scopeTx.client, {
      memberId: mid, pariwarId: pid, eventType: 'member.kyc_manual_fallback', actorId: memberId,
      payload: { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'manual_fallback' },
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
  if (kyc !== null) {
    await t.pool.query(
      `INSERT INTO member_kyc_profiles
         (member_id, pariwar_id, name_ciphertext, dob_ciphertext, photo_ciphertext, aadhaar_masked_id, verification_strength, source, trustee_verified)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'enc:v1:photo', NULL, $3, $4, false)`,
      [memberId, pariwarId, kyc, kyc === 'aadhaar_kyc' ? 'digilocker' : 'manual'],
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

  it("⭐ a payer's Confirm (fee required) ⇒ active; then, with `valid_through` back-dated, the 3.8 tick graces them (renewal is reachable)", async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 'aadhaar_kyc');
      await join(t, 'payer', memberId, pariwarId);
      await backdateLockIn(t, memberId, 16);
      expect((await tick(t, pariwarId)).expiredActive).toEqual([memberId]);
      expect(await stateOf(t, memberId, pariwarId)).toBe('active');

      // (iii) Grace — the receipt the real Confirm wrote, its horizon moved 2 days into the past.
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
      // ⚠ A STUB of the fee switch: `true` for THIS Pariwar only. The 3.8 scan is scoped to it too (`pariwarIds`, the TEST SEAM —
      // review R2-P8: the live suites run in parallel and an unscoped tick would move other files' back-dated members). The
      // real reader is `createJoiningFeeRequiredReader` in `apps/jobs`.
      const isFeeRequired: memberDomain.FeeRequiredReader = async (_tx, _client, pid) => String(pid) === pariwarId;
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
