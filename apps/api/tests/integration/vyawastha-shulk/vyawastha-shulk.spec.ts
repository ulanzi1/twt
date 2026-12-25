// Signup ₹110 Vyawastha Shulk E2E (live DB :5433) — Story 3.6b (Task 10; AC1–AC5).
//
// Drives the full surface through `app.inject`:
//   · Headline (the signup loop closes): a pending-fee member with nominees + medical + tc_acceptance
//     + the niy.lock-in.policy clause → intent → confirm → ONE member.vyawastha_shulk_paid
//     (pending-fee → lock-in) + ONE member.lock_in_entered (lock_in_days_at_join 30 + a real policy
//     version), members.state='lock-in', members.lock_in_days_at_join=30, a receipt row (+1yr).
//   · Gate matrix (AC2) — confirm with EACH of (KYC, nominees, medical, tc) missing → receipt
//     persisted, NO lifecycle event, lockInEntered:false, `outstanding` names the right step.
//   · Idempotency (AC1) — re-confirm with the same tr → same receipt (no 2nd row), no 2nd event.
//   · Policy-unavailable (AC3) — gate satisfied but clause unprovisioned → 503; then provision +
//     re-confirm (same tr) → lock-in completes.
//   · Reference Code (3.6b AC4) — REMOVED by Story 3.15 (DL6): a confirm carrying `referenceCode` → 400; the
//     confirm writes ⛔ member_attribution row (the code is recorded by the signup `assisted` step).
//   · Auth — no session → 401; terminal-state member → 409. Intent unconfigured VPA → 503.
//
// Member creation is the signup flow (3.6a); this harness SEEDS members + clauses directly (committed,
// superuser bypasses RLS). Assert MEMBERSHIP not counts (own-committing writers accumulate rows).
//
// Story 3.17 (AC 13 (vii)) — every seeded member's Pariwar has the joining fee REQUIRED (a Pariwar-scoped
// `joining_fee_required` version at `full`), so this file keeps testing TODAY's path with its assertions
// unchanged; the fee-optional default is `fee-optional.spec.ts`'s.

import { randomUUID } from 'node:crypto';

import { claim as claimDomain, ids, member as memberDomain } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { requireJoiningFee } from '../_joining-fee-flag.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
type Json = Record<string, unknown>;

const VPA_ENV = { VYAWASTHA_SHULK_VPA: 'twt-trust@upi' };

/** Seed a member in `pending-fee` (signup_initiated → kyc_manual_fallback), committed. */
async function seedMemberPendingFee(t: TestApp): Promise<{ memberId: string; pariwarId: string }> {
  return seedMember(t, ['signup', 'kyc']);
}

/** Seed a member in `pending-kyc` (signup_initiated only) — the "KYC missing" gate case. */
async function seedMemberPendingKyc(t: TestApp): Promise<{ memberId: string; pariwarId: string }> {
  return seedMember(t, ['signup']);
}

async function seedMember(
  t: TestApp,
  steps: ('signup' | 'kyc')[],
): Promise<{ memberId: string; pariwarId: string }> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    if (steps.includes('signup')) {
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId: mid, pariwarId: pid, eventType: 'member.signup_initiated', actorId: memberId,
        payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
      });
    }
    if (steps.includes('kyc')) {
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
  await requireJoiningFee(t.pool, pariwarId); // Story 3.17 AC 13 (vii) — today's path
  return { memberId, pariwarId };
}

/** Seed a WITHDRAWN (terminal) member: pending-kyc → pending-fee → lock-in → active → withdrawn. */
async function seedWithdrawnMember(t: TestApp): Promise<{ memberId: string; pariwarId: string }> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    const seq: Array<[string, Json]> = [
      ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
      ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
      ['member.vyawastha_shulk_paid', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'pay', actor: 'member', utr: 'TEST-UTR-0000', amount_inr: 110 }],
      ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
      ['member.withdrawal_completed', { from_state: 'active', to_state: 'withdrawn', trigger: 'withdrawal', actor: 'member' }],
    ];
    for (const [eventType, payload] of seq) {
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId: mid, pariwarId: pid, eventType: eventType as never, actorId: memberId, payload,
      });
    }
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  await requireJoiningFee(t.pool, pariwarId); // Story 3.17 AC 13 (vii) — today's path
  return { memberId, pariwarId };
}

/** Seed the niy.lock-in.policy clause (lock_in_days) into a Pariwar (committed, RLS-bypassed). */
async function seedLockInClause(t: TestApp, pariwarId: string, lockInDays = 30): Promise<string> {
  const cvid = randomUUID();
  await t.pool.query(
    `INSERT INTO clause_versions
       (clause_version_id, clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
     VALUES ($1, 'niy.lock-in.policy', $2, 1, '2025-01-01T00:00:00Z', $3::jsonb, 'pool')`,
    [cvid, pariwarId, JSON.stringify({ rule_code: 'LOCK-IN', lock_in_days: lockInDays, provisional: true })],
  );
  return cvid;
}

/** Seed a nominee row (gate fact b). */
async function seedNominee(t: TestApp, pariwarId: string, memberId: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO member_nominees (member_id, pariwar_id, rank, name_ciphertext, relationship, mobile_ciphertext, split_pct)
     VALUES ($1, $2, 1, 'enc:v1:name', 'spouse', 'enc:v1:mobile', 100)`,
    [memberId, pariwarId],
  );
}

/** Seed a medical disclosure row (gate fact c) — needs a consent row first (FK). */
async function seedMedical(t: TestApp, pariwarId: string, memberId: string): Promise<void> {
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
}

/** Seed a tc_acceptance consent (gate fact d). */
async function seedTcConsent(t: TestApp, pariwarId: string, memberId: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload)
     VALUES ($1, $2, $3, 'tc_acceptance', 'member_self', '{}'::jsonb)`,
    [randomUUID(), memberId, pariwarId],
  );
}

/** Seed ALL four pre-payment gate facts + the lock-in clause. */
async function seedAllGateFacts(t: TestApp, pariwarId: string, memberId: string): Promise<string> {
  await seedNominee(t, pariwarId, memberId);
  await seedMedical(t, pariwarId, memberId);
  await seedTcConsent(t, pariwarId, memberId);
  return seedLockInClause(t, pariwarId);
}

function token(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

async function inject(
  t: TestApp,
  method: 'GET' | 'POST',
  url: string,
  opts: { payload?: Json; token?: string } = {},
): Promise<{ status: number; body: Json }> {
  const res = await t.app.inject({
    method,
    url,
    payload: opts.payload,
    headers: {
      origin: 'http://localhost:3001',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
  });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body };
}

async function eventTypes(t: TestApp, memberId: string): Promise<string[]> {
  const res = await t.pool.query<{ event_type: string }>(
    `SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
    [memberId],
  );
  return res.rows.map((r) => r.event_type);
}

async function receiptCount(t: TestApp, memberId: string): Promise<number> {
  const r = await t.pool.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM vyawastha_shulk_receipts WHERE member_id = $1`,
    [memberId],
  );
  return r.rows[0]?.n ?? 0;
}

const goodUtr = '123456789012';

describe.skipIf(!hasDatabase)('Vyawastha Shulk — E2E (:5433)', () => {
  it('Headline: full signup loop closes — intent → confirm → lock-in with the 30-day snapshot', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);

      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      expect(intent.status).toBe(200);
      expect(intent.body.amountInr).toBe(110);
      expect(intent.body.vpa).toBe('twt-trust@upi');
      const upiUrl = String(intent.body.upiUrl);
      expect(upiUrl).toContain('upi://pay?');
      expect(upiUrl).toContain('pa=twt-trust%40upi');
      expect(upiUrl).toContain('am=110');
      expect(upiUrl).toContain(`tn=signup-shulk-${memberId}`);
      const tr = String(intent.body.tr);

      const confirm = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr },
        token: tok,
      });
      expect(confirm.status).toBe(200);
      expect(confirm.body.lockInEntered).toBe(true);
      expect(confirm.body.lockInDaysAtJoin).toBe(30);
      expect(confirm.body.outstanding).toEqual([]);
      expect((confirm.body.receipt as Json).utr).toBe(goodUtr);
      expect((confirm.body.receipt as Json).amountInr).toBe(110);

      // ONE vyawastha_shulk_paid + ONE lock_in_entered; state = lock-in; column = 30.
      const types = await eventTypes(t, memberId);
      expect(types.filter((e) => e === 'member.vyawastha_shulk_paid')).toHaveLength(1);
      expect(types.filter((e) => e === 'member.lock_in_entered')).toHaveLength(1);
      const st = await t.pool.query<{ state: string; days: number }>(
        `SELECT state, lock_in_days_at_join AS days FROM members WHERE member_id = $1`,
        [memberId],
      );
      expect(st.rows[0]?.state).toBe('lock-in');
      expect(st.rows[0]?.days).toBe(30);

      // The lock_in_entered payload carries the snapshot + a real policy version.
      const ev = await t.pool.query<{ payload: Json }>(
        `SELECT payload FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`,
        [memberId],
      );
      expect(ev.rows[0]?.payload).toMatchObject({ lock_in_days_at_join: 30 });
      expect(String((ev.rows[0]?.payload as Json).lock_in_policy_version)).toMatch(/[0-9a-f-]{36}/);

      // ONE receipt, valid_through ≈ +1yr.
      expect(await receiptCount(t, memberId)).toBe(1);
      const rc = await t.pool.query<{ paid_at: Date; valid_through: Date }>(
        `SELECT paid_at, valid_through FROM vyawastha_shulk_receipts WHERE member_id = $1`,
        [memberId],
      );
      const deltaDays =
        (rc.rows[0]!.valid_through.getTime() - rc.rows[0]!.paid_at.getTime()) / (24 * 3600 * 1000);
      expect(deltaDays).toBeGreaterThan(360);
      expect(deltaDays).toBeLessThan(370);
    } finally {
      await teardown(t);
    }
  });

  // Gate matrix (AC2) — each of the four pre-payment facts missing → receipt kept, NO event.
  const gateCases: Array<{
    name: string;
    seed: (t: TestApp, pariwarId: string, memberId: string) => Promise<void>;
    pendingKyc?: boolean;
    expectStep: string;
  }> = [
    {
      name: 'KYC missing (member in pending-kyc)',
      pendingKyc: true,
      seed: async (t, p, m) => {
        await seedNominee(t, p, m);
        await seedMedical(t, p, m);
        await seedTcConsent(t, p, m);
        await seedLockInClause(t, p);
      },
      expectStep: 'kyc',
    },
    {
      name: 'nominees missing',
      seed: async (t, p, m) => {
        await seedMedical(t, p, m);
        await seedTcConsent(t, p, m);
        await seedLockInClause(t, p);
      },
      expectStep: 'nominees',
    },
    {
      name: 'medical missing',
      seed: async (t, p, m) => {
        await seedNominee(t, p, m);
        await seedTcConsent(t, p, m);
        await seedLockInClause(t, p);
      },
      expectStep: 'medical',
    },
    {
      name: 'tc_acceptance missing',
      seed: async (t, p, m) => {
        await seedNominee(t, p, m);
        await seedMedical(t, p, m);
        await seedLockInClause(t, p);
      },
      expectStep: 'tc',
    },
  ];

  for (const c of gateCases) {
    it(`Gate (AC2): ${c.name} → receipt persisted, NO lifecycle event, outstanding=[${c.expectStep}]`, async () => {
      const t = await createTestApp({ env: VPA_ENV });
      try {
        const { memberId, pariwarId } = c.pendingKyc
          ? await seedMemberPendingKyc(t)
          : await seedMemberPendingFee(t);
        await c.seed(t, pariwarId, memberId);
        const tok = token(t, memberId, pariwarId);

        const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
        const confirm = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
          payload: { tr: String(intent.body.tr), utr: goodUtr },
          token: tok,
        });
        expect(confirm.status).toBe(200);
        expect(confirm.body.lockInEntered).toBe(false);
        expect(confirm.body.outstanding).toContain(c.expectStep);

        // Receipt persisted; NO lifecycle event; state unchanged (still pending-fee / pending-kyc).
        expect(await receiptCount(t, memberId)).toBe(1);
        const types = await eventTypes(t, memberId);
        expect(types).not.toContain('member.vyawastha_shulk_paid');
        expect(types).not.toContain('member.lock_in_entered');
      } finally {
        await teardown(t);
      }
    });
  }

  it('Idempotency (AC1): re-confirm with the same tr → same receipt (no 2nd row), no 2nd event', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);

      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const tr = String(intent.body.tr);

      const first = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr }, token: tok,
      });
      expect(first.status).toBe(200);
      expect(first.body.lockInEntered).toBe(true);

      const second = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr }, token: tok,
      });
      expect(second.status).toBe(200);
      expect(second.body.lockInEntered).toBe(true);

      // Exactly ONE receipt + ONE of each lifecycle event despite the re-confirm.
      expect(await receiptCount(t, memberId)).toBe(1);
      const types = await eventTypes(t, memberId);
      expect(types.filter((e) => e === 'member.vyawastha_shulk_paid')).toHaveLength(1);
      expect(types.filter((e) => e === 'member.lock_in_entered')).toHaveLength(1);
    } finally {
      await teardown(t);
    }
  });

  it('Policy-unavailable (AC3): gate satisfied but clause unprovisioned → 503; then provision + re-confirm completes', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      // Seed the four facts but NOT the lock-in clause.
      await seedNominee(t, pariwarId, memberId);
      await seedMedical(t, pariwarId, memberId);
      await seedTcConsent(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);

      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const tr = String(intent.body.tr);

      const blocked = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr }, token: tok,
      });
      expect(blocked.status).toBe(503);
      expect(String((blocked.body.error as Json)?.code)).toBe('lock_in.policy_unavailable');
      // Receipt persisted (D3); NO event; state still pending-fee.
      expect(await receiptCount(t, memberId)).toBe(1);
      expect(await eventTypes(t, memberId)).not.toContain('member.vyawastha_shulk_paid');

      // Provision the clause, then re-confirm (same tr) → lock-in completes idempotently.
      await seedLockInClause(t, pariwarId);
      const completed = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr }, token: tok,
      });
      expect(completed.status).toBe(200);
      expect(completed.body.lockInEntered).toBe(true);
      expect(await receiptCount(t, memberId)).toBe(1); // still ONE receipt
      const types = await eventTypes(t, memberId);
      expect(types.filter((e) => e === 'member.vyawastha_shulk_paid')).toHaveLength(1);
    } finally {
      await teardown(t);
    }
  });

  // ⭐ Story 3.17a code review round 2 (CR2-P7) — the case that closes 3.17 W12: the payer comes back after finishing the outstanding step,
  // the app has a NEW `tr`, and they type the same UTR.
  it('3.17a (AC6): own UTR under a NEW `tr` from `pending-fee`, the outstanding step done ⇒ joins on the ONE receipt, the event carrying its UTR', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedNominee(t, pariwarId, memberId);
      await seedTcConsent(t, pariwarId, memberId);
      await seedLockInClause(t, pariwarId);
      const tok = token(t, memberId, pariwarId);
      const confirmWithNewTr = async () => {
        const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
        return inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', { payload: { tr: String(intent.body.tr), utr: goodUtr }, token: tok });
      };
      const first = await confirmWithNewTr();
      expect([first.status, first.body.lockInEntered, first.body.outstanding]).toEqual([200, false, ['medical']]);
      await seedMedical(t, pariwarId, memberId);
      const second = await confirmWithNewTr();
      expect([second.status, second.body.lockInEntered]).toEqual([200, true]);
      expect(await receiptCount(t, memberId)).toBe(1);
      const joined = await t.pool.query<{ utr: string | null }>(
        `SELECT payload->>'utr' AS utr FROM events_log
          WHERE stream_id = $1 AND event_type = 'member.vyawastha_shulk_paid' AND payload->>'from_state' = 'pending-fee'`,
        [memberId],
      );
      expect(joined.rows.map((r) => r.utr)).toEqual([goodUtr]);
    } finally {
      await teardown(t);
    }
  });

  // ⭐ Story 6.39 (`2026-11-21-475`) — a gate-failed confirm re-confirmed with the same `tr` and a CORRECTED UTR: the receipt keeps the
  // UTR first typed (idempotent on `tr`), and the `pending-fee → lock-in` event now names THAT receipt — so the claim's membership
  // check (DL3: event UTR → the member's receipt) can always find the joining fee. Before the fix the event carried the body's UTR.
  it('6.39 (-475): a re-confirm with a corrected UTR → the lock-in event carries the STORED receipt\'s UTR, which names the member\'s receipt', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      // Medical missing → the first confirm commits the receipt but fails the lock-in gate.
      await seedNominee(t, pariwarId, memberId);
      await seedTcConsent(t, pariwarId, memberId);
      await seedLockInClause(t, pariwarId);
      const tok = token(t, memberId, pariwarId);

      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const tr = String(intent.body.tr);
      const first = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: goodUtr }, token: tok,
      });
      expect(first.status).toBe(200);
      expect(first.body.lockInEntered).toBe(false);

      await seedMedical(t, pariwarId, memberId);
      const correctedUtr = '987654321098';
      const second = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr, utr: correctedUtr }, token: tok,
      });
      expect(second.status).toBe(200);
      expect(second.body.lockInEntered).toBe(true);

      expect(await receiptCount(t, memberId)).toBe(1);
      const paid = await t.pool.query<{ utr: string | null }>(
        `SELECT payload->>'utr' AS utr FROM events_log
          WHERE stream_id = $1 AND event_type = 'member.vyawastha_shulk_paid' AND payload->>'from_state' = 'pending-fee'`,
        [memberId],
      );
      expect(paid.rows.map((r) => r.utr)).toEqual([goodUtr]);
      // The claim's OWN reader (DL3 — ⛔ a hand-written copy of its join, code review 2026-11-21) finds the member's one
      // receipt, so a membership check on this member's claim can be recorded.
      const receipt = await t.pool.query<{ receipt_id: string }>(`SELECT receipt_id FROM vyawastha_shulk_receipts WHERE member_id = $1`, [memberId]);
      const scopeTx = await openScopeTx(t.deps, pariwarId);
      try {
        const joining = await claimDomain.readJoiningFeeReceipt(scopeTx.tx, ids.pariwarId(pariwarId), ids.memberId(memberId));
        expect(joining?.receiptId).toBe(receipt.rows[0]!.receipt_id);
        await closeScopeTx(scopeTx, true);
      } catch (err) {
        await closeScopeTx(scopeTx, false);
        throw err;
      }
    } finally {
      await teardown(t);
    }
  });

  it('Story 3.15 DL6 (AC5): a confirm carrying a referenceCode → 400, ⛔ receipt, ⛔ attribution; the same body without it → 200, ⛔ attribution', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const attributionRows = async (): Promise<number> =>
        (await t.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM member_attribution WHERE member_id = $1`, [memberId])).rows[0]?.n ?? -1;

      // The payment step no longer takes a code (`.strict()` refuses the key) — for a well-formed code AND a malformed one.
      for (const referenceCode of ['654321', '12ab']) {
        const refused = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
          payload: { tr: String(intent.body.tr), utr: goodUtr, referenceCode },
          token: tok,
        });
        expect(refused.status).toBe(400);
      }
      expect(await receiptCount(t, memberId)).toBe(0);
      expect(await attributionRows()).toBe(0);

      // Control — the same confirm without the key persists the receipt (AR-67) and still writes ⛔ attribution (N6).
      const ok = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: String(intent.body.tr), utr: goodUtr },
        token: tok,
      });
      expect(ok.status).toBe(200);
      expect(await receiptCount(t, memberId)).toBe(1);
      expect(await attributionRows()).toBe(0);
    } finally {
      await teardown(t);
    }
  });

  it('rejects a malformed UTR (400 — contract regex)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const res = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: String(intent.body.tr), utr: 'short' }, token: tok,
      });
      expect(res.status).toBe(400);
      expect(await receiptCount(t, memberId)).toBe(0);
    } finally {
      await teardown(t);
    }
  });

  it('accepts a 22-char alphanumeric UTR (NEFT/RTGS permissive validation)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const res = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: String(intent.body.tr), utr: 'ABCD1234EFGH5678IJKL90' }, token: tok,
      });
      expect(res.status).toBe(200);
      expect(res.body.lockInEntered).toBe(true);
    } finally {
      await teardown(t);
    }
  });

  it('intent 503s when the trust VPA is unconfigured', async () => {
    const t = await createTestApp(); // no VPA env
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      const res = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', {
        token: token(t, memberId, pariwarId),
      });
      expect(res.status).toBe(503);
      expect(String((res.body.error as Json)?.code)).toBe('vyawastha_shulk.unconfigured');
    } finally {
      await teardown(t);
    }
  });

  it('confirm rejects a terminal-state member (409)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedWithdrawnMember(t);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const res = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: String(intent.body.tr), utr: goodUtr }, token: tok,
      });
      expect(res.status).toBe(409);
      expect(String((res.body.error as Json)?.code)).toBe('vyawastha_shulk.member_terminal');
    } finally {
      await teardown(t);
    }
  });

  it('status returns paid / lock-in view', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);

      const before = await inject(t, 'GET', '/api/v1/member/vyawastha-shulk/status', { token: tok });
      expect(before.status).toBe(200);
      expect(before.body.paid).toBe(false);
      expect(before.body.lockInEntered).toBe(false);

      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: String(intent.body.tr), utr: goodUtr }, token: tok,
      });

      const after = await inject(t, 'GET', '/api/v1/member/vyawastha-shulk/status', { token: tok });
      expect(after.body.paid).toBe(true);
      expect(after.body.lockInEntered).toBe(true);
      // ⭐ Story 3.19 (AC9) — `validThrough` is P, the membership year's paid-through date: this typed-in member's identity is
      // NOT confirmed (no verified profile), so there is no year yet ⇒ undefined, although they paid.
      expect(after.body.validThrough).toBeUndefined();

      // Staff confirm the identity (the profile becomes verified — the 0237 trigger stamps `identity_verified_at`) ⇒ a year:
      // A = max(lock-in start, V) = V, and P = A + 1 calendar year.
      await t.pool.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'self_declared', 'manual', true)`,
        [memberId, pariwarId],
      );
      const v = await t.pool.query<{ v: Date; l: Date }>(
        `SELECT k.identity_verified_at AS v,
                (SELECT occurred_at FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered' ORDER BY event_version LIMIT 1) AS l
           FROM member_kyc_profiles k WHERE k.member_id = $1`,
        [memberId],
      );
      const anchor = new Date(Math.max(v.rows[0]!.v.getTime(), v.rows[0]!.l.getTime()));
      const confirmed = await inject(t, 'GET', '/api/v1/member/vyawastha-shulk/status', { token: tok });
      expect(confirmed.body.validThrough).toBe(memberDomain.addMembershipYears(anchor, 1).toISOString());
    } finally {
      await teardown(t);
    }
  });

  it('⭐ Story 3.19 DL7 (B): the joining Confirm’s receipt insert takes the claim INTAKE key first — it queues behind a holder', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await seedMemberPendingFee(t);
      await seedAllGateFacts(t, pariwarId, memberId);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', { token: tok });
      const key = claimDomain.intakeAdvisoryLockKey(ids.pariwarId(pariwarId), ids.memberId(memberId));
      const u = BigInt.asUintN(64, key);
      const holder = await t.pool.connect();
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT pg_advisory_xact_lock($1)', [key.toString()]);
        const pending = inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
          payload: { tr: String(intent.body.tr), utr: goodUtr }, token: tok,
        });
        for (let i = 0; ; i += 1) {
          const w = await t.pool.query<{ n: string }>(
            `SELECT count(*) AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
            [Number((u >> 32n) & 0xffffffffn), Number(u & 0xffffffffn)],
          );
          if (Number(w.rows[0]!.n) === 1) break;
          if (i > 400) throw new Error('the joining confirm never queued on the intake key');
          await new Promise((r) => setTimeout(r, 25));
        }
        const none = await t.pool.query(`SELECT 1 FROM vyawastha_shulk_receipts WHERE member_id = $1`, [memberId]);
        expect(none.rowCount).toBe(0); // nothing written while it waits
        await holder.query('COMMIT');
        const res = await pending;
        expect(res.status).toBe(200);
        expect(res.body.lockInEntered).toBe(true);
      } finally {
        await holder.query('ROLLBACK').catch(() => undefined);
        holder.release();
      }
    } finally {
      await teardown(t);
    }
  });

  it('requires a member session (401 without a token)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const intent = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/intent', {});
      expect(intent.status).toBe(401);
      const confirm = await inject(t, 'POST', '/api/v1/member/vyawastha-shulk/confirm', {
        payload: { tr: 'x', utr: goodUtr },
      });
      expect(confirm.status).toBe(401);
    } finally {
      await teardown(t);
    }
  });
});
