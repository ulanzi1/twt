// Story 6.39b (Task 2.2; AC3; DL3, DL4) — the joining wait's LENGTH, read from a member who joined through the REAL routes.
//
// `readJoiningWaitLength` reads `lock_in_days_at_join` from the first `member.lock_in_entered` after the joining event. Its
// domain legs seed the stream raw; these legs prove the pairing holds for the streams the ONE production emitter writes
// (`enterLockIn`, `apps/api`): a payer's Confirm where the fee is required (the joining `member.vyawastha_shulk_paid`) and a
// Submit (`member.joining_submitted`) — each answers the length the Pariwar's clause held at joining. A later amendment of
// the clause leaves it unchanged (`-535` item 5, asked as Q3 — built A), while the clause itself now resolves to the new
// length (the control).
//
// The gate facts are seeded the `vyawastha-shulk/fee-optional.spec.ts` way (copied, ⛔ imported — a spec file exports
// nothing). Fresh `randomUUID()` member + Pariwar per test; the switch seeded BEFORE the Pariwar's first read (TR13).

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
const BASE = '/api/v1/member/vyawastha-shulk';
let utrSeq = 600000;
const nextUtr = (): string => `8${String(utrSeq++).padStart(11, '0')}`;

/** A `pending-fee` member with the four other gate facts and a lock-in clause of `lockInDays` (fee-optional.spec's shapes). */
async function readyMember(t: TestApp, lockInDays: number): Promise<{ memberId: string; pariwarId: string }> {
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
  await seedLockInClause(t, pariwarId, 1, lockInDays, '2025-01-01T00:00:00Z');
  return { memberId, pariwarId };
}

async function seedLockInClause(t: TestApp, pariwarId: string, version: number, lockInDays: number, effective: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO clause_versions (clause_version_id, clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
     VALUES ($1, 'niy.lock-in.policy', $2, $3, $4, $5::jsonb, 'pool')`,
    [randomUUID(), pariwarId, version, effective, JSON.stringify({ rule_code: 'LOCK-IN', lock_in_days: lockInDays, provisional: true })],
  );
}

async function post(t: TestApp, url: string, memberId: string, pariwarId: string, payload: Json = {}): Promise<{ status: number; body: Json }> {
  const res = await t.app.inject({
    method: 'POST',
    url,
    payload,
    headers: {
      origin: 'http://localhost:3001',
      authorization: `Bearer ${signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS)}`,
    },
  });
  return { status: res.statusCode, body: res.json() as Json };
}

/** `readJoiningAct` then `readJoiningWaitLength`, in the Pariwar's scope — and, beside them, today's clause (the control). */
async function readWait(t: TestApp, memberId: string, pariwarId: string) {
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const pid = ids.pariwarId(pariwarId);
    const mid = ids.memberId(memberId);
    const act = await claimDomain.readJoiningAct(scopeTx.tx, pid, mid);
    const wait = act ? await claimDomain.readJoiningWaitLength(scopeTx.tx, pid, mid, act.eventVersion) : null;
    const clauseToday = await memberDomain.resolveLockInPolicy(scopeTx.tx, pid);
    return { act, wait, clauseTodayDays: clauseToday?.lockInDays ?? null };
  } finally {
    await closeScopeTx(scopeTx, false);
  }
}

async function lockInEventId(t: TestApp, memberId: string): Promise<string> {
  const r = await t.pool.query<{ event_id: string }>(
    `SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`,
    [memberId],
  );
  expect(r.rows).toHaveLength(1);
  return r.rows[0]!.event_id;
}

describe.skipIf(!hasDatabase)('Story 6.39b — the wait length on streams the real routes write (AC3)', { timeout: 60_000 }, () => {
  it("⭐ a payer's Confirm where the fee is REQUIRED ⇒ `paid`, and the length the clause held at joining (15); an amendment to 45 leaves it 15", async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 15);
      await requireJoiningFee(t.pool, pariwarId);
      const intent = await post(t, `${BASE}/intent`, memberId, pariwarId);
      const confirm = await post(t, `${BASE}/confirm`, memberId, pariwarId, { tr: String(intent.body['tr']), utr: nextUtr() });
      expect(confirm.status).toBe(200);
      expect(confirm.body['lockInDaysAtJoin']).toBe(15);

      const joined = await readWait(t, memberId, pariwarId);
      expect(joined.act?.kind).toBe('paid');
      expect(joined.wait).toEqual({ lockInEnteredEventId: await lockInEventId(t, memberId), lengthDays: 15 });

      // The Pariwar amends its clause (a later version, already effective).
      await seedLockInClause(t, pariwarId, 2, 45, new Date(Date.now() - 60_000).toISOString());
      const amended = await readWait(t, memberId, pariwarId);
      expect(amended.clauseTodayDays, 'the control: the clause itself now says 45').toBe(45);
      expect(amended.wait?.lengthDays, "the member's own wait is unchanged (Q3 built A)").toBe(15);
    } finally {
      await teardown(t);
    }
  });

  it('⭐ a Submit ⇒ `submitted`, and the length the clause held at joining (15); an amendment to 45 leaves it 15', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, 15);
      const submit = await post(t, `${BASE}/submit`, memberId, pariwarId);
      expect(submit.status).toBe(200);

      const joined = await readWait(t, memberId, pariwarId);
      expect(joined.act?.kind).toBe('submitted');
      expect(joined.wait).toEqual({ lockInEnteredEventId: await lockInEventId(t, memberId), lengthDays: 15 });

      await seedLockInClause(t, pariwarId, 2, 45, new Date(Date.now() - 60_000).toISOString());
      const amended = await readWait(t, memberId, pariwarId);
      expect(amended.clauseTodayDays, 'the control: the clause itself now says 45').toBe(45);
      expect(amended.wait?.lengthDays, "the member's own wait is unchanged (Q3 built A)").toBe(15);
    } finally {
      await teardown(t);
    }
  });
});
