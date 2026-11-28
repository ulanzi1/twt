// The joining fee OPTIONAL by default — Story 3.17 (Task 3.5; AC 2, 3, 4, 5). Live DB (:5433).
//
//   · AC 3 — Submit ("Continue without paying") on the DEFAULT (no version row, or an `off` / `rolled_back`
//     one): `member.joining_submitted` + `member.lock_in_entered` with the same snapshot a payer gets, the
//     state cache, no receipt, the audit; every refusal arm; `/status`'s `feeOptional`.
//   · AC 2 — where the fee is REQUIRED (a Pariwar-scoped `joining_fee_required` at `full`): Submit 409, nothing
//     written; `/status` `feeOptional: false`. (Today's confirm is `vyawastha-shulk.spec.ts`, unchanged.)
//   · AC 4 — a payer's Confirm while optional joins by `member.joining_submitted`; a switch read error at the
//     Confirm counts as REQUIRED (today's event); a Confirm from lock-in-or-past stores the receipt only.
//   · AC 5 — ONE joining event: two joining acts for one member, the first held by a deterministic barrier
//     AFTER its state read while the second is started, leave exactly one joining event and one
//     `member.lock_in_entered`, and no 500. The barrier waits until the second is BLOCKED on the member's
//     advisory lock (read from `pg_locks`) — firing two requests at once proves nothing (DL13).
//
// ⚠ Fresh `randomUUID()` member + Pariwar per test; flag versions seeded BEFORE the first read (TR13).

import { randomUUID } from 'node:crypto';

import { ids, member as memberDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';
import { describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createVyawasthaShulkHandlers } from '../../../src/modules/vyawastha-shulk/handlers.js';
import { JOINING_FEE_REQUIRED_FLAG, requireJoiningFee } from '../_joining-fee-flag.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
type Json = Record<string, unknown>;
const VPA_ENV = { VYAWASTHA_SHULK_VPA: 'twt-trust@upi' };
const BASE = '/api/v1/member/vyawastha-shulk';

// ── seeds (the `vyawastha-shulk.spec.ts` shapes, committed; superuser bypasses RLS) ────────────────────

async function seedMember(t: TestApp, steps: ('signup' | 'kyc')[] = ['signup', 'kyc']): Promise<{ memberId: string; pariwarId: string }> {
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
  return { memberId, pariwarId };
}

async function seedWithdrawn(t: TestApp): Promise<{ memberId: string; pariwarId: string }> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    const mid = ids.memberId(memberId);
    const pid = ids.pariwarId(pariwarId);
    const seq: Array<[string, Json]> = [
      ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
      ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
      ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
      ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
      ['member.withdrawal_completed', { from_state: 'active', to_state: 'withdrawn', trigger: 'withdrawal', actor: 'member' }],
    ];
    for (const [eventType, payload] of seq) {
      await memberDomain.projectMemberState(scopeTx.client, { memberId: mid, pariwarId: pid, eventType: eventType as never, actorId: memberId, payload });
    }
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  return { memberId, pariwarId };
}

async function seedLockInClause(t: TestApp, pariwarId: string, lockInDays = 30): Promise<string> {
  const cvid = randomUUID();
  await t.pool.query(
    `INSERT INTO clause_versions (clause_version_id, clause_id, pariwar_id, version, effective_date, payload, benefit_mechanism)
     VALUES ($1, 'niy.lock-in.policy', $2, 1, '2025-01-01T00:00:00Z', $3::jsonb, 'pool')`,
    [cvid, pariwarId, JSON.stringify({ rule_code: 'LOCK-IN', lock_in_days: lockInDays, provisional: true })],
  );
  return cvid;
}

async function seedNominee(t: TestApp, pariwarId: string, memberId: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO member_nominees (member_id, pariwar_id, rank, name_ciphertext, relationship, mobile_ciphertext, split_pct)
     VALUES ($1, $2, 1, 'enc:v1:name', 'spouse', 'enc:v1:mobile', 100)`,
    [memberId, pariwarId],
  );
}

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

async function seedTcConsent(t: TestApp, pariwarId: string, memberId: string): Promise<void> {
  await t.pool.query(
    `INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload)
     VALUES ($1, $2, $3, 'tc_acceptance', 'member_self', '{}'::jsonb)`,
    [randomUUID(), memberId, pariwarId],
  );
}

/** A `pending-fee` member with all four other gate facts and the lock-in clause. */
async function readyMember(t: TestApp, opts: { clause?: boolean } = {}): Promise<{ memberId: string; pariwarId: string; cvid: string | null }> {
  const m = await seedMember(t);
  await seedNominee(t, m.pariwarId, m.memberId);
  await seedMedical(t, m.pariwarId, m.memberId);
  await seedTcConsent(t, m.pariwarId, m.memberId);
  const cvid = opts.clause === false ? null : await seedLockInClause(t, m.pariwarId);
  return { ...m, cvid };
}

/** A Pariwar-scoped version of the switch in a NON-serving state (the default still applies). */
async function seedSwitchState(t: TestApp, pariwarId: string, state: 'off' | 'rolled_back'): Promise<void> {
  await t.pool.query(
    `INSERT INTO feature_flag_versions
       (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
     VALUES ($1, $2, 2, '{"clauses":[]}'::jsonb, $3, false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'Story 3.17 test')`,
    [JOINING_FEE_REQUIRED_FLAG, pariwarId, state],
  );
}

// ── reads ──────────────────────────────────────────────────────────────────────────────────────────

function token(t: TestApp, memberId: string, pariwarId: string): string {
  return signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);
}

async function inject(t: TestApp, method: 'GET' | 'POST', url: string, opts: { payload?: Json; token?: string } = {}): Promise<{ status: number; body: Json }> {
  const res = await t.app.inject({
    method,
    url,
    ...(opts.payload !== undefined ? { payload: opts.payload } : method === 'POST' ? { payload: {} } : {}),
    headers: { origin: 'http://localhost:3001', ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
  });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body };
}

async function events(t: TestApp, memberId: string): Promise<{ event_type: string; payload: Json }[]> {
  const r = await t.pool.query<{ event_type: string; payload: Json }>(
    `SELECT event_type, payload FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
    [memberId],
  );
  return r.rows;
}
const types = async (t: TestApp, memberId: string): Promise<string[]> => (await events(t, memberId)).map((e) => e.event_type);

/** Events that took the member OUT of `pending-fee` (either joining type). */
async function joiningEventCount(t: TestApp, memberId: string): Promise<number> {
  return (await events(t, memberId)).filter(
    (e) => e.event_type === 'member.joining_submitted' || (e.event_type === 'member.vyawastha_shulk_paid' && e.payload['from_state'] === 'pending-fee'),
  ).length;
}

async function receiptCount(t: TestApp, memberId: string): Promise<number> {
  const r = await t.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM vyawastha_shulk_receipts WHERE member_id = $1`, [memberId]);
  return r.rows[0]?.n ?? 0;
}

async function memberRow(t: TestApp, memberId: string): Promise<{ state: string; days: number | null }> {
  const r = await t.pool.query<{ state: string; lock_in_days_at_join: number | null }>(
    `SELECT state, lock_in_days_at_join FROM members WHERE member_id = $1`,
    [memberId],
  );
  return { state: r.rows[0]!.state, days: r.rows[0]!.lock_in_days_at_join };
}

const audits = (t: TestApp, memberId: string, type: string): number =>
  t.auditSink.events.filter((e) => e.type === type && e.actorId === memberId).length;

const throwingSwitch: AppDeps['joiningFeeFlagRead'] = async () => {
  throw new Error('flag store unreachable (test)');
};

// ── direct handler calls for the race / failed-commit legs (the test seam needs the handler object) ─────

function fakeRequest(memberId: string, pariwarId: string, body: Json = {}): FastifyRequest {
  const noop = (): void => undefined;
  return {
    requestContext: { actorId: memberId, pariwarId, traceId: `trace-${randomUUID()}` },
    body,
    log: { warn: noop, info: noop, error: noop, debug: noop, trace: noop, fatal: noop, child: () => ({}) },
  } as unknown as FastifyRequest;
}

type Settled = { ok: true; value: unknown } | { ok: false; error: unknown };
const settle = (p: Promise<unknown>): Promise<Settled> =>
  p.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );

/** Resolves once some session WAITS on this member's joining advisory lock (`pg_locks`, not granted). */
async function waitForJoiningLockWaiter(t: TestApp, memberId: string): Promise<void> {
  for (let i = 0; i < 500; i++) {
    const r = await t.pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM pg_locks
        WHERE locktype = 'advisory' AND NOT granted
          AND objid::bigint = (hashtext($1)::bigint & 4294967295)`,
      [`member_joining:${memberId}`],
    );
    if ((r.rows[0]?.n ?? 0) > 0) return;
    await new Promise((res) => setTimeout(res, 20));
  }
  throw new Error('the second joining act never waited on the advisory lock');
}

/**
 * Run two joining acts for ONE member through ONE handler object: the FIRST is held by the barrier AFTER
 * its lock + state read; the SECOND is started and the barrier released only once the second is blocked on
 * the advisory lock — or has finished (which is what happens if the lock is removed: the mutation run).
 */
async function race(
  t: TestApp,
  memberId: string,
  first: (h: ReturnType<typeof createVyawasthaShulkHandlers>) => Promise<unknown>,
  second: (h: ReturnType<typeof createVyawasthaShulkHandlers>) => Promise<unknown>,
): Promise<[Settled, Settled]> {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  let reached!: () => void;
  const reachedP = new Promise<void>((r) => (reached = r));
  let calls = 0;
  const h = createVyawasthaShulkHandlers(t.deps, {
    afterJoiningStateRead: async () => {
      calls += 1;
      if (calls === 1) {
        reached();
        await gate;
      }
    },
  });
  const pFirst = settle(first(h));
  await reachedP;
  const pSecond = settle(second(h));
  await Promise.race([pSecond, waitForJoiningLockWaiter(t, memberId)]);
  release();
  return Promise.all([pFirst, pSecond]);
}

let utrSeq = 100000;
const nextUtr = (): string => `9${String(utrSeq++).padStart(11, '0')}`;

describe.skipIf(!hasDatabase)('Story 3.17 — the joining fee optional by default (:5433)', { timeout: 60_000 }, () => {
  // ── AC 3 — Submit on the default ────────────────────────────────────────────────────────────────

  it('AC 3: Submit (no version row) emits joining_submitted + lock_in_entered with a payer’s snapshot, projects lock-in, stores no receipt, audits', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId, cvid } = await readyMember(t);
      const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] });

      const ev = await events(t, memberId);
      expect(ev.map((e) => e.event_type)).toEqual([
        'member.signup_initiated',
        'member.kyc_manual_fallback',
        'member.joining_submitted',
        'member.lock_in_entered',
      ]);
      expect(ev[2]!.payload).toEqual({ from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' });
      expect(ev[3]!.payload).toMatchObject({ lock_in_days_at_join: 30, lock_in_policy_version: cvid });
      expect(await memberRow(t, memberId)).toEqual({ state: 'lock-in', days: 30 });
      expect(await receiptCount(t, memberId)).toBe(0);
      expect(audits(t, memberId, 'member_vyawastha_shulk.submitted')).toBe(1);
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: an `off` or `rolled_back` Pariwar version is still the default — Submit joins', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      for (const state of ['off', 'rolled_back'] as const) {
        const { memberId, pariwarId } = await readyMember(t);
        await seedSwitchState(t, pariwarId, state);
        const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
        expect(res.status, state).toBe(200);
        expect(res.body['lockInEntered'], state).toBe(true);
        expect(await types(t, memberId), state).toContain('member.joining_submitted');
      }
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: an unmet gate condition returns outstanding and the member stays pending-fee (each of the four)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const cases: Array<{ missing: string; seed: (p: string, m: string) => Promise<void>; kyc?: false }> = [
        { missing: 'nominees', seed: async (p, m) => { await seedMedical(t, p, m); await seedTcConsent(t, p, m); } },
        { missing: 'medical', seed: async (p, m) => { await seedNominee(t, p, m); await seedTcConsent(t, p, m); } },
        { missing: 'tc', seed: async (p, m) => { await seedNominee(t, p, m); await seedMedical(t, p, m); } },
        { missing: 'kyc', kyc: false, seed: async (p, m) => { await seedNominee(t, p, m); await seedMedical(t, p, m); await seedTcConsent(t, p, m); } },
      ];
      for (const c of cases) {
        const { memberId, pariwarId } = await seedMember(t, c.kyc === false ? ['signup'] : ['signup', 'kyc']);
        await c.seed(pariwarId, memberId);
        await seedLockInClause(t, pariwarId);
        const before = await types(t, memberId);
        const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
        expect(res.status, c.missing).toBe(200);
        expect(res.body, c.missing).toEqual({ lockInEntered: false, outstanding: [c.missing] });
        expect(await types(t, memberId), c.missing).toEqual(before);
      }
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: an unprovisioned lock-in clause → 503 lock_in.policy_unavailable, nothing written', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t, { clause: false });
      const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
      expect(res.status).toBe(503);
      expect((res.body['error'] as Json)['code']).toBe('lock_in.policy_unavailable');
      expect(await types(t, memberId)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
      expect(audits(t, memberId, 'member_vyawastha_shulk.submitted')).toBe(0);
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: a terminal member → 409; already in lock-in → 200 with nothing emitted (idempotent)', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const w = await seedWithdrawn(t);
      const term = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, w.memberId, w.pariwarId) });
      expect(term.status).toBe(409);
      expect((term.body['error'] as Json)['code']).toBe('vyawastha_shulk.member_terminal');

      const { memberId, pariwarId } = await readyMember(t);
      const tok = token(t, memberId, pariwarId);
      expect((await inject(t, 'POST', `${BASE}/submit`, { token: tok })).status).toBe(200);
      const after1 = await types(t, memberId);
      const again = await inject(t, 'POST', `${BASE}/submit`, { token: tok });
      expect(again.status).toBe(200);
      expect(again.body).toEqual({ lockInEntered: true, lockInDaysAtJoin: 30, outstanding: [] });
      expect(await types(t, memberId)).toEqual(after1);
      expect(audits(t, memberId, 'member_vyawastha_shulk.submitted')).toBe(1);
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: a switch read that throws → 503 vyawastha_shulk.fee_switch_unavailable, nothing written', async () => {
    const t = await createTestApp({ env: VPA_ENV, joiningFeeFlagRead: throwingSwitch });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
      expect(res.status).toBe(503);
      expect((res.body['error'] as Json)['code']).toBe('vyawastha_shulk.fee_switch_unavailable');
      expect(await types(t, memberId)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
      expect(await memberRow(t, memberId)).toEqual({ state: 'pending-fee', days: null });
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: no session → 401; a body with any key → 400', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      expect((await inject(t, 'POST', `${BASE}/submit`, {})).status).toBe(401);
      const { memberId, pariwarId } = await readyMember(t);
      const bad = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId), payload: { pay: false } });
      expect(bad.status).toBe(400);
      expect(await types(t, memberId)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
    } finally {
      await teardown(t);
    }
  });

  it('AC 3: the audit is written only AFTER the COMMIT — a failed COMMIT leaves no audit row and no event', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      // A fault planted INSIDE the Submit's transaction that fires only at COMMIT: a deferred FK violation on
      // two TEMP tables (pg_temp — no shared table is touched; the failed COMMIT rolls them back too).
      const h = createVyawasthaShulkHandlers(t.deps, {
        afterJoiningStateRead: async (_state, scopeTx) => {
          await scopeTx.client.query(`CREATE TEMP TABLE s317_parent (id int PRIMARY KEY)`);
          await scopeTx.client.query(
            `CREATE TEMP TABLE s317_child (id int REFERENCES s317_parent (id) DEFERRABLE INITIALLY DEFERRED)`,
          );
          await scopeTx.client.query(`INSERT INTO s317_child VALUES (1)`);
        },
      });
      const r = await settle(h.submit(fakeRequest(memberId, pariwarId)));
      expect(r.ok).toBe(false);
      expect(audits(t, memberId, 'member_vyawastha_shulk.submitted')).toBe(0);
      expect(audits(t, memberId, 'member.lock_in_entered')).toBe(0);
      expect(await types(t, memberId)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
    } finally {
      await teardown(t);
    }
  });

  it('AC 3 / AC 2: GET /status carries feeOptional — true by default, false where the fee is required, true on a thrown read', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    const tErr = await createTestApp({ env: VPA_ENV, joiningFeeFlagRead: throwingSwitch });
    try {
      const d = await readyMember(t);
      const byDefault = await inject(t, 'GET', `${BASE}/status`, { token: token(t, d.memberId, d.pariwarId) });
      expect(byDefault.status).toBe(200);
      expect(byDefault.body['feeOptional']).toBe(true);

      const r = await readyMember(t);
      await requireJoiningFee(t.pool, r.pariwarId);
      const required = await inject(t, 'GET', `${BASE}/status`, { token: token(t, r.memberId, r.pariwarId) });
      expect(required.body['feeOptional']).toBe(false);

      const e = await readyMember(tErr);
      const thrown = await inject(tErr, 'GET', `${BASE}/status`, { token: token(tErr, e.memberId, e.pariwarId) });
      expect(thrown.status).toBe(200);
      expect(thrown.body['feeOptional']).toBe(true);
    } finally {
      await teardown(t);
      await teardown(tErr);
    }
  });

  // ── AC 2 — where the fee is required ─────────────────────────────────────────────────────────────

  it('AC 2: where the fee is required, Submit → 409 vyawastha_shulk.fee_required and writes nothing; a member already in lock-in still gets 200', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      await requireJoiningFee(t.pool, pariwarId);
      const res = await inject(t, 'POST', `${BASE}/submit`, { token: token(t, memberId, pariwarId) });
      expect(res.status).toBe(409);
      expect((res.body['error'] as Json)['code']).toBe('vyawastha_shulk.fee_required');
      expect(await types(t, memberId)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
      expect(await memberRow(t, memberId)).toEqual({ state: 'pending-fee', days: null });

      // The payer's confirm there is TODAY's event (the `vyawastha-shulk.spec.ts` headline, re-asserted here).
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', `${BASE}/intent`, { token: tok });
      const confirm = await inject(t, 'POST', `${BASE}/confirm`, { token: tok, payload: { tr: String(intent.body['tr']), utr: nextUtr() } });
      expect(confirm.status).toBe(200);
      expect(await types(t, memberId)).toEqual([
        'member.signup_initiated',
        'member.kyc_manual_fallback',
        'member.vyawastha_shulk_paid',
        'member.lock_in_entered',
      ]);
      const after = await inject(t, 'POST', `${BASE}/submit`, { token: tok });
      expect(after.status).toBe(200);
      expect(after.body['lockInEntered']).toBe(true);
    } finally {
      await teardown(t);
    }
  });

  // ── AC 4 — a payer's Confirm while the fee is optional ───────────────────────────────────────────

  it('AC 4: a payer’s Confirm while optional emits joining_submitted (not the joining vyawastha_shulk_paid) + lock_in_entered, and stores the receipt', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', `${BASE}/intent`, { token: tok });
      const confirm = await inject(t, 'POST', `${BASE}/confirm`, { token: tok, payload: { tr: String(intent.body['tr']), utr: nextUtr() } });
      expect(confirm.status).toBe(200);
      expect(confirm.body['lockInEntered']).toBe(true);
      expect(confirm.body['lockInDaysAtJoin']).toBe(30);
      expect(await types(t, memberId)).toEqual([
        'member.signup_initiated',
        'member.kyc_manual_fallback',
        'member.joining_submitted',
        'member.lock_in_entered',
      ]);
      expect(await receiptCount(t, memberId)).toBe(1);
      expect(await memberRow(t, memberId)).toEqual({ state: 'lock-in', days: 30 });
    } finally {
      await teardown(t);
    }
  });

  it('AC 4: a switch read ERROR at the Confirm counts as the fee REQUIRED — today’s joining event', async () => {
    const t = await createTestApp({ env: VPA_ENV, joiningFeeFlagRead: throwingSwitch });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      const tok = token(t, memberId, pariwarId);
      const intent = await inject(t, 'POST', `${BASE}/intent`, { token: tok });
      const utr = nextUtr();
      const confirm = await inject(t, 'POST', `${BASE}/confirm`, { token: tok, payload: { tr: String(intent.body['tr']), utr } });
      expect(confirm.status).toBe(200);
      const ev = await events(t, memberId);
      expect(ev.map((e) => e.event_type)).toEqual([
        'member.signup_initiated',
        'member.kyc_manual_fallback',
        'member.vyawastha_shulk_paid',
        'member.lock_in_entered',
      ]);
      expect(ev[2]!.payload).toMatchObject({ from_state: 'pending-fee', utr });
    } finally {
      await teardown(t);
    }
  });

  it('AC 4: a Confirm from lock-in-or-past stores the receipt and emits nothing — optional or required', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      for (const required of [false, true]) {
        const { memberId, pariwarId } = await readyMember(t);
        const tok = token(t, memberId, pariwarId);
        expect((await inject(t, 'POST', `${BASE}/submit`, { token: tok })).status).toBe(200); // joined free (default)
        if (required) await requireJoiningFee(t.pool, pariwarId);
        const before = await types(t, memberId);
        const intent = await inject(t, 'POST', `${BASE}/intent`, { token: tok });
        const confirm = await inject(t, 'POST', `${BASE}/confirm`, { token: tok, payload: { tr: String(intent.body['tr']), utr: nextUtr() } });
        expect(confirm.status, String(required)).toBe(200);
        expect(confirm.body['lockInEntered'], String(required)).toBe(true);
        expect(await types(t, memberId), String(required)).toEqual(before);
        expect(await receiptCount(t, memberId), String(required)).toBe(1);
      }
    } finally {
      await teardown(t);
    }
  });

  // ── AC 5 — ONE joining event (two connections, a deterministic barrier) ───────────────────────────

  async function assertOneJoining(t: TestApp, memberId: string, results: [Settled, Settled]): Promise<void> {
    for (const r of results) expect(r.ok, r.ok ? '' : String((r as { error: unknown }).error)).toBe(true);
    for (const r of results) expect((r as { value: Json }).value['lockInEntered']).toBe(true);
    expect(await joiningEventCount(t, memberId)).toBe(1);
    expect((await types(t, memberId)).filter((x) => x === 'member.lock_in_entered')).toHaveLength(1);
  }

  it('AC 5: a Submit held after its state read + a Confirm → ONE joining event, ONE lock_in_entered, no 500', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      const results = await race(
        t,
        memberId,
        (h) => h.submit(fakeRequest(memberId, pariwarId)),
        (h) => h.confirm(fakeRequest(memberId, pariwarId, { tr: `tr-${randomUUID()}`, utr: nextUtr() })),
      );
      await assertOneJoining(t, memberId, results);
      expect(await types(t, memberId)).toContain('member.joining_submitted');
      expect(await receiptCount(t, memberId)).toBe(1); // the payment is kept
    } finally {
      await teardown(t);
    }
  });

  it('AC 5: two Submits → ONE joining event', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      const results = await race(
        t,
        memberId,
        (h) => h.submit(fakeRequest(memberId, pariwarId)),
        (h) => h.submit(fakeRequest(memberId, pariwarId)),
      );
      await assertOneJoining(t, memberId, results);
    } finally {
      await teardown(t);
    }
  });

  it('AC 5: two fee-required Confirms → ONE joining vyawastha_shulk_paid', async () => {
    const t = await createTestApp({ env: VPA_ENV });
    try {
      const { memberId, pariwarId } = await readyMember(t);
      await requireJoiningFee(t.pool, pariwarId);
      const results = await race(
        t,
        memberId,
        (h) => h.confirm(fakeRequest(memberId, pariwarId, { tr: `tr-${randomUUID()}`, utr: nextUtr() })),
        (h) => h.confirm(fakeRequest(memberId, pariwarId, { tr: `tr-${randomUUID()}`, utr: nextUtr() })),
      );
      await assertOneJoining(t, memberId, results);
      expect(await types(t, memberId)).not.toContain('member.joining_submitted');
    } finally {
      await teardown(t);
    }
  });
});
