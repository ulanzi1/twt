// Story 6.39d — the shared world of the yearly-fee specs: an approvable claim whose member's stream, identity and payments are DATED, so the membership year is
// a real one, and the acts of the District Admin, the trustee and the finance officer over HTTP. ⛔ `forceClaimState`, ⛔ a seeded lapse outcome.
// Every day is counted back from the day of death; the death is a few days ago, so a payment entered during a test is entered after it.

import { randomUUID } from 'node:crypto';

import { FEE_BANK_DATE_STEP_UP_CONTEXT, LAPSE_EXCEPTION_STEP_UP_CONTEXT, type LapseExceptionCaseResponse, type MembershipCheckPreviewResponse } from '@twt/contracts';
import { cycleCalendar } from '@twt/domain';
import { expect } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { deleteContributionAmounts, seedContributionAmount } from '../_contribution-amount-fixture.js';
import { inScope } from '../_death-report-fixture.js';
import { appendLockInEntered } from '../_joining-wait-fixture.js';
import { type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

export interface LapsedWorld extends World {
  readonly graceExpiredEventId: string;
  /** The joining moment: the membership year's anchor. */
  readonly anchor: Date;
}
export const digits = (): string => `${Math.floor(1e11 + Math.random() * 9e11)}`;
export const BANK_NOTE = 'ZZ-BANK-NOTE current account, line 14';

export function lapsedFeeWorld(h: Harness) {
  const amountPariwars: string[] = [];
  const { pool } = h.td;
  const DEATH = cycleCalendar.addCalendarDays(cycleCalendar.istDateOf(new Date()), -3);
  /** `n` days before the death. */
  const before = (n: number): string => cycleCalendar.addCalendarDays(DEATH, -n);
  const at = (day: string, time = '12:00:00'): Date => new Date(`${day}T${time}+05:30`);

  /** A row write with the append-only triggers off, on ONE connection that never goes back to the pool with them off. */
  async function rewrite(fn: (q: (text: string, params: unknown[]) => Promise<unknown>) => Promise<void>): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query(`SET session_replication_role = 'replica'`);
      await fn((text, params) => c.query(text, params));
    } finally {
      await c.query(`SET session_replication_role = 'origin'`);
      c.release();
    }
  }

  /** `joined`, `grace` and `lapse` are days before the death. `free` ⇒ joined by Submit, never paid. */
  async function world(opts: { readonly joined: number; readonly grace: number; readonly lapse: number; readonly free?: boolean; readonly pariwarId?: string }): Promise<LapsedWorld> {
    const w = await h.world(1, { deathDate: DEATH, ...(opts.pariwarId === undefined ? {} : { pariwarId: opts.pariwarId }) });
    const anchor = at(before(opts.joined));
    const joiningUtr = digits();
    await inScope(h.td, w.pariwarId, (s) => appendLockInEntered(s.client, w.pariwarId, w.memberId, 15));
    // The stream as it would have been written then: `lock_in_entered` straight after the joining event, everything on the joining day but the end of the wait.
    await rewrite(async (q) => {
      await q(`UPDATE events_log SET event_version = event_version + 100 WHERE stream_id = $1 AND event_type = 'member.lock_in_expired'`, [w.memberId]);
      await q(`UPDATE events_log SET occurred_at = $2 WHERE stream_id = $1`, [w.memberId, anchor]);
      await q(`UPDATE events_log SET occurred_at = $2 WHERE stream_id = $1 AND event_type = 'member.lock_in_expired'`, [w.memberId, at(before(opts.joined - 20))]);
      await q(
        opts.free
          ? `UPDATE events_log SET event_type = 'member.joining_submitted', payload = jsonb_build_object('from_state', 'pending-fee', 'to_state', 'lock-in', 'trigger', 'joining_submitted', 'actor', 'member')
              WHERE stream_id = $1 AND event_type = 'member.vyawastha_shulk_paid' AND $2::text IS NOT NULL`
          : `UPDATE events_log SET payload = payload || jsonb_build_object('utr', $2::text) WHERE stream_id = $1 AND event_type = 'member.vyawastha_shulk_paid'`,
        [w.memberId, joiningUtr],
      );
      await q('UPDATE members SET created_at = $2 WHERE member_id = $1', [w.memberId, anchor]);
      // The harness gave the member one payment, long before they joined, and a passing check that names it. For a payer it becomes the joining payment; a
      // member who joined by Submit has none (triggers are off, so no cascade: the check goes first).
      if (opts.free) {
        await q('DELETE FROM claim_membership_checks WHERE claim_case_id = $1', [w.claimCaseId]);
        await q('DELETE FROM vyawastha_shulk_receipts WHERE member_id = $1', [w.memberId]);
      } else {
        await q('UPDATE vyawastha_shulk_receipts SET utr = $2, paid_at = $3 WHERE member_id = $1', [w.memberId, joiningUtr, anchor]);
      }
    });
    await pool.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false, $3)`,
      [w.memberId, w.pariwarId, anchor],
    );
    const event = async (eventType: string, from: string, to: string, day: number) =>
      (
        await pool.query<{ event_id: string }>(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, occurred_at, pariwar_id)
           SELECT $1, $2, $3::jsonb, max(event_version) + 1, $4, $5 FROM events_log WHERE stream_id = $1 RETURNING event_id`,
          [w.memberId, eventType, JSON.stringify({ from_state: from, to_state: to, trigger: 'seed', actor: 'system' }), at(before(day), '03:00:00'), w.pariwarId],
        )
      ).rows[0]!.event_id;
    await event('member.grace_entered', 'active', 'active-in-grace', opts.grace);
    const graceExpiredEventId = await event('member.grace_expired', 'active-in-grace', 'lapsed-unpaid', opts.lapse);
    return { ...w, graceExpiredEventId, anchor };
  }

  /** A payment row as stored, at a chosen moment; its id. */
  async function payment(w: Pick<World, 'memberId' | 'pariwarId'>, utr: string, paidAt: Date): Promise<string> {
    return (
      await pool.query<{ receipt_id: string }>(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year') RETURNING receipt_id`,
        [w.memberId, w.pariwarId, `TR-${randomUUID()}`, utr, paidAt],
      )
    ).rows[0]!.receipt_id;
  }

  const people = async (w: World) => ({
    da: await h.staff(w, ['district_admin']),
    pa: await h.staff(w, ['pariwar_admin']),
    op: await h.staff(w, ['helpline_operator']),
    trustee: await h.staff(w, ['trustee_panel']),
    fo: await h.staff(w, ['finance_officer']),
  });

  const checkUrl = (w: World) => `${h.claimUrl(w)}/membership-check`;
  const preview = async (da: Staff, w: World): Promise<MembershipCheckPreviewResponse> => {
    const res = await h.get(da, checkUrl(w));
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as MembershipCheckPreviewResponse;
  };
  const postCheck = async (da: Staff, w: World, over: Json = {}) => {
    const p = await preview(da, w);
    return h.post(da, checkUrl(w), {
      expected_live_review_id: p.expected_live_review_id,
      expected_live_check_id: p.live_check?.check_id ?? null,
      expected_fee_bank_date_id: (p.fee_bank_date ?? p.renewal_bank_date)?.record_id ?? null,
      identity_outcome: p.identity_required ? 'confirmed' : 'not_required',
      ...over,
    });
  };
  const recordCheck = async (da: Staff, w: World): Promise<Json> => {
    const res = await postCheck(da, w);
    expect(res.statusCode, res.body).toBe(201);
    return res.json() as Json;
  };
  const gateReason = async (da: Staff, w: World) => (await preview(da, w)).gate.reason;

  const deny = (da: Staff, w: World, reason_code = 'lapsed_before_death') => h.post(da, `${h.claimUrl(w)}/verifier-decision`, { outcome: 'denied', reason_code, rationale: 'Refused.' });
  const appeal = (op: Staff, w: World) => h.post(op, `${h.claimUrl(w)}/appeal`, {});
  const clearLegalReview = (w: World) =>
    pool.query(`INSERT INTO pariwar_appeal_config (pariwar_id, legal_review_status) VALUES ($1, 'cleared') ON CONFLICT (pariwar_id) DO UPDATE SET legal_review_status = 'cleared'`, [w.pariwarId]);
  const openCase = async (t: Staff, w: World): Promise<LapseExceptionCaseResponse> => {
    const res = await h.get(t, `${h.claimUrl(w)}/lapse-exception`);
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as LapseExceptionCaseResponse;
  };
  const decide = async (t: Staff, w: World, decision: 'allowed' | 'refused' | 'check_again') => {
    const membership_check_id = (await openCase(t, w)).membership_check_id;
    await h.stepUp(t, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    const res = await h.post(t, `${h.claimUrl(w)}/lapse-exception`, {
      exception_id: randomUUID(),
      membership_check_id,
      decision,
      reasons: 'ZZ-REASONS',
      ...(decision === 'allowed' ? { reason_code: 'hospital_stay', proof: 'ZZ-PROOF' } : {}),
      ...(decision === 'check_again' ? {} : { family_contact: 'asked' }),
      not_involved_confirmed: true,
    });
    expect(res.statusCode, res.body).toBe(201);
    return res.json() as Json;
  };
  const queued = async (da: Staff, w: World): Promise<Json | undefined> =>
    ((await h.get(da, `/api/v1/p/${w.pariwarId}/admin/claims/under-correction`)).json() as { items: Json[] }).items.find((i) => i.claim_case_id === w.claimCaseId);

  const liveCheckId = async (w: World): Promise<string | null> =>
    (await pool.query<{ id: string }>('SELECT check_id AS id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [w.claimCaseId])).rows[0]?.id ?? null;
  const enterUrl = (w: World) => `${h.claimUrl(w)}/renewal-reference`;
  const enterBody = async (w: World, reference: string, over: Json = {}): Promise<Json> => ({
    request_id: randomUUID(), payment_reference: reference, expected_live_check_id: (await liveCheckId(w)) ?? randomUUID(), ...over,
  });
  const enter = async (a: Staff, w: World, reference: string, over: Json = {}) => h.post(a, enterUrl(w), await enterBody(w, reference, over));

  type ListRow = Json & { claim_case_id: string; expected_live_check_id: string; expected_live_record_id: string | null };
  const financeList = async (fo: Staff, w: World) => {
    const res = await h.get(fo, `/api/v1/p/${w.pariwarId}/admin/fee-bank-dates`);
    expect(res.statusCode, res.body).toBe(200);
    const body = res.json() as Record<'held' | 'held_renewals' | 'recorded', ListRow[]>;
    const found = (['held', 'held_renewals', 'recorded'] as const).flatMap((section) => body[section].filter((r) => r.claim_case_id === w.claimCaseId).map((row) => ({ section, row })));
    return { wire: res.body, found };
  };
  /** The finance officer's act, with the tokens of the list row — or, for a claim the list does not show, the live ones. */
  const bankDate = async (fo: Staff, w: World, reference: string, bankCreditDate: string, over: Json = {}) => {
    const { found } = await financeList(fo, w);
    await h.stepUp(fo, FEE_BANK_DATE_STEP_UP_CONTEXT);
    return h.post(fo, `${h.claimUrl(w)}/fee-bank-date`, {
      statement_reference: reference,
      bank_credit_date: bankCreditDate,
      reason_code: 'recorded_by_family_after_death',
      note: BANK_NOTE,
      expected_live_check_id: found[0]?.row.expected_live_check_id ?? (await liveCheckId(w)),
      expected_live_record_id: found[0]?.row.expected_live_record_id ?? null,
      ...over,
    });
  };

  const vote = (pa: Staff, w: World, payload: Json = { action: 'approve' }) => h.post(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/decision`, { claim_case_id: w.claimCaseId, ...payload });
  const commit = async (pa: Staff, w: World): Promise<readonly string[]> => {
    amountPariwars.push(w.pariwarId);
    await seedContributionAmount(pool, w.pariwarId);
    await h.stepUp(pa, 'cycle_freeze_commit');
    const res = await h.post(pa, `/api/v1/p/${w.pariwarId}/admin/cycle-freeze/commit`, { commit_id: randomUUID() });
    expect(res.statusCode, res.body).toBe(200);
    return (res.json() as { committed_claim_ids: string[] }).committed_claim_ids;
  };
  /** The final vote, the monthly commit, and the claim is approved. */
  const voteAndCommit = async (pa: Staff, w: World): Promise<void> => {
    const voted = await vote(pa, w);
    expect(voted.statusCode, voted.body).toBe(201);
    expect(await commit(pa, w)).toContain(w.claimCaseId);
    expect(await h.stateOf(w)).toBe('approved');
  };
  const family = async (w: World): Promise<Json> => {
    const token = signAccessToken(h.app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 900_000);
    const res = await h.app.inject({ method: 'GET', url: `/api/v1/member/claims/${w.claimCaseId}/appeal`, headers: { authorization: `Bearer ${token}` } });
    expect(res.statusCode, res.body).toBe(200);
    return res.json() as Json;
  };
  const paymentsOf = async (w: World) =>
    (await pool.query<{ receipt_id: string; tr: string; utr: string; payment_method: string; paid_at: Date }>('SELECT * FROM vyawastha_shulk_receipts WHERE member_id = $1 ORDER BY paid_at', [w.memberId])).rows;
  const paidEvents = async (w: World) =>
    (await pool.query<{ payload: Json; actor_id: string | null }>(`SELECT payload, actor_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.vyawastha_shulk_paid' ORDER BY event_version`, [w.memberId])).rows;

  return {
    DEATH, before, at, world, payment, people, preview, postCheck, recordCheck, gateReason, deny, appeal, clearLegalReview, openCase, decide, queued, liveCheckId, enterUrl, enterBody,
    enter, financeList, bankDate, vote, commit, voteAndCommit, family, paymentsOf, paidEvents, rewrite,
    cleanUp: () => deleteContributionAmounts(pool, amountPariwars),
  };
}
export type LapsedFeeWorld = ReturnType<typeof lapsedFeeWorld>;
