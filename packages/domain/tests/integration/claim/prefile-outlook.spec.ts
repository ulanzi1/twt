// Story 6.41 (AC6, AC7; DL9 to DL11) — what the records say before a family files. Live DB, per-test ROLLBACK, in app scope. The member's stream and receipts are written
// with explicit instants; the day of death is always `D` (an IST calendar day). Each "nothing is said" stands beside a control that differs only in that fact.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  flagClaimForFraudInvestigation,
  readPrefileOutlook,
  recordFraudFinding,
  recordRefileConfirmation,
  type PrefileOutlook,
} from '../../../src/claim/index.js';
import { addCalendarDays } from '../../../src/cycle-calendar/holiday-resolver.js';
import {
  claimFraudInvestigationStepId,
  claimLapseExceptionId,
  claimNomineeFindingId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedAcceptedDeathCertificate, seedEvent, seedLockInEntered, seedMember, seedMembershipCheck } from '../_helpers.js';
import { claimAt, emitClaim, overriddenApart } from './_one-payment-fixtures.js';
import { refusedClaim } from './_suspicion-refusal-fixtures.js';

const A = toPariwarId(PARIWAR_A);
const D = '2026-06-15';
const ist = (days: number, time = '12:00:00.000'): Date => new Date(`${addCalendarDays(D, days)}T${time}+05:30`);
const WAIT_DAYS = 15;

const NOTHING: PrefileOutlook = { kind: 'nothing' };
const says = (problem: 'joining_fee' | 'joining_wait' | 'lapse' | null): PrefileOutlook => ({ kind: 'needs_checking', problem });

interface Shape {
  /** When they joined: the fee's `paid_at`, or the instant of Submit. */
  readonly joined: Date;
  readonly how?: 'paid' | 'submitted';
  /** `null` — ⛔ lock-in record: the wait cannot be read. */
  readonly waitDays?: number | null;
  /** ⛔ receipt behind the joining event: the joining act cannot be read. */
  readonly noReceipt?: boolean;
  /** The day the app recorded the lapse. */
  readonly lapsedAt?: Date;
  readonly after?: ReadonlyArray<readonly [type: string, at: Date, payload?: Record<string, unknown>]>;
}

describe.skipIf(!hasDatabase)('Story 6.41 — the records before a family files (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  async function member(s: Shape): Promise<string> {
    const { client, tx } = getTx();
    await client.query('RESET ROLE');
    const mid = randomUUID();
    await seedMember(tx, PARIWAR_A, { memberId: mid });
    let v = 0;
    const put = async (eventType: string, occurredAt: Date, payload: Record<string, unknown> = {}): Promise<void> => {
      v += 1;
      await seedEvent(tx, PARIWAR_A, { streamId: mid, eventType, payload, eventVersion: v, occurredAt });
    };
    const start = new Date(s.joined.getTime() - 60_000);
    await put('member.signup_initiated', start);
    await put('member.kyc_completed', start);
    if (s.how === 'submitted') {
      await put('member.joining_submitted', s.joined, { from_state: 'pending-fee', to_state: 'lock-in' });
    } else {
      const utr = `${Math.floor(1e11 + Math.random() * 9e11)}`;
      await put('member.vyawastha_shulk_paid', s.joined, { from_state: 'pending-fee', to_state: 'lock-in', utr });
      if (s.noReceipt !== true) {
        await client.query(
          `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
           VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year')`,
          [mid, PARIWAR_A, `t-${randomUUID()}`, utr, s.joined],
        );
      }
    }
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false, $3)`,
      [mid, PARIWAR_A, start],
    );
    if (s.waitDays !== null) v = (await seedLockInEntered(tx, PARIWAR_A, mid, { lengthDays: s.waitDays ?? WAIT_DAYS, occurredAt: s.joined })).eventVersion;
    if (s.lapsedAt) {
      await put('member.lock_in_expired', new Date(s.joined.getTime() + 60_000), { kyc_verified: true });
      await put('member.grace_entered', new Date(s.lapsedAt.getTime() - 90 * 86_400_000));
      await put('member.grace_expired', s.lapsedAt);
    }
    for (const [type, at, payload] of s.after ?? []) await put(type, at, payload);
    await enterAppScope(client, PARIWAR_A);
    return mid;
  }
  const read = (mid: string, date = D): Promise<PrefileOutlook> => readPrefileOutlook(getTx().client, A, toMemberId(mid), date);
  const JOINED = ist(-732);
  const lapsed = (over: Partial<Shape> = {}): Promise<string> => member({ joined: JOINED, lapsedAt: ist(-10), ...over });

  describe('DL9 — each problem alone, and its edges', () => {
    it('a member in good standing ⇒ nothing', async () => {
      expect(await read(await member({ joined: ist(-200) }))).toEqual(NOTHING);
    });

    it('the joining fee: recorded the day before ⇒ ⛔ this line; on the day of death, from 00:00, or after ⇒ the fee line', async () => {
      // The wait is one day, so the day before leaves nothing to say: only the fee's own edge is asked.
      expect(await read(await member({ joined: ist(-1, '23:59:59.000'), waitDays: 1 }))).toEqual(NOTHING);
      for (const at of [ist(0, '00:00:00.000'), ist(0, '23:59:59.000'), ist(1)]) {
        expect(await read(await member({ joined: at, waitDays: 1 }))).toEqual(says('joining_fee'));
      }
    });

    it('the joining wait: the last day of it ⇒ the wait line; the first covered day ⇒ nothing', async () => {
      expect(await read(await member({ joined: ist(-(WAIT_DAYS - 1)) }))).toEqual(says('joining_wait'));
      expect(await read(await member({ joined: ist(-WAIT_DAYS) }))).toEqual(NOTHING);
    });

    it('a lapse: the day before ⇒ the lapse line; on the day of death ⇒ nothing; long before (over 90 days) ⇒ the lapse line', async () => {
      expect(await read(await lapsed({ lapsedAt: ist(-1) }))).toEqual(says('lapse'));
      expect(await read(await lapsed({ lapsedAt: ist(0) }))).toEqual(NOTHING);
      expect(await read(await lapsed({ lapsedAt: ist(-200) }))).toEqual(says('lapse'));
    });

    it('the SAME member, another date: the answer follows the date the caller gave', async () => {
      const mid = await lapsed({ lapsedAt: ist(-10) });
      expect(await read(mid)).toEqual(says('lapse'));
      expect(await read(mid, addCalendarDays(D, -11))).toEqual(NOTHING);
    });

    it('two at once ⇒ the first in the approval check’s order: fee before wait, wait before lapse', async () => {
      expect(await read(await member({ joined: ist(0), waitDays: 30 }))).toEqual(says('joining_fee'));
      expect(await read(await lapsed({ waitDays: 800 }))).toEqual(says('joining_wait'));
      expect(await read(await lapsed({ waitDays: 15 }))).toEqual(says('lapse'));
    });
  });

  describe('a trustee’s decision on the lapse', () => {
    /** A decision on a claim of this death that has since been CLOSED: ⛔ open, ⛔ refused, so only the decision can speak. */
    async function decided(mid: string, decision: 'allowed' | 'refused'): Promise<void> {
      const { client, tx } = getTx();
      const cid = await claimAt(client, PARIWAR_A, mid, 'verifier_review');
      const { rows } = await client.query<{ event_id: string }>(`SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.grace_expired'`, [mid]);
      const lapse = rows[0]!.event_id;
      const membershipCheckId = await seedMembershipCheck(tx, {
        pariwarId: PARIWAR_A, claimCaseId: cid, deceasedMemberId: mid, lapseOutcome: 'lapsed_within_90_days', graceExpiredEventId: lapse,
        reviewId: await seedAcceptedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: cid }),
      });
      await tx.insert(schema.claimLapseExceptions).values({
        exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: cid, pariwarId: A, deceasedMemberId: toMemberId(mid), membershipCheckId: membershipCheckId as never,
        graceExpiredEventId: lapse, decision, reasonCode: decision === 'allowed' ? 'hospital_stay' : null, exceptionReasonsCiphertext: 'enc:v1:r',
        exceptionProofCiphertext: decision === 'allowed' ? 'enc:v1:p' : null, familyContact: 'asked', notInvolvedConfirmed: true,
        decidedByActorId: randomUUID(), decidedByDisplay: 'Trustee',
      });
      await emitClaim(client, PARIWAR_A, cid, mid, 'verifier_review', 'closed', 'claim.closed', {
        trigger: 'suspicion_appeal_allowed', held_by_claim_case_id: randomUUID(), deceased_member_id: mid,
      });
    }

    it('allowed ⇒ nothing; refused ⇒ still the lapse line; a closed claim alone (the control) ⇒ the lapse line', async () => {
      const allowed = await lapsed();
      await decided(allowed, 'allowed');
      expect(await read(allowed)).toEqual(NOTHING);
      const refused = await lapsed();
      await decided(refused, 'refused');
      expect(await read(refused)).toEqual(says('lapse'));
      const control = await lapsed();
      await claimAt(getTx().client, PARIWAR_A, control, 'closed');
      expect(await read(control)).toEqual(says('lapse'));
    });
  });

  describe('DL11 — joined without paying', () => {
    it('Submit on the day of death or after ⇒ something needs checking, with ⛔ line; before it ⇒ judged as anyone', async () => {
      for (const at of [ist(0, '00:00:00.000'), ist(3)]) expect(await read(await member({ joined: at, how: 'submitted' }))).toEqual(says(null));
      expect(await read(await member({ joined: ist(-1), how: 'submitted' }))).toEqual(says('joining_wait'));
      expect(await read(await member({ joined: ist(-200), how: 'submitted' }))).toEqual(NOTHING);
    });
  });

  describe('a record that cannot be read ⇒ nothing', () => {
    it('the joining act: a paid joining event with ⛔ receipt (the same member with one ⇒ the fee line)', async () => {
      expect(await read(await member({ joined: ist(1), noReceipt: true }))).toEqual(NOTHING);
      expect(await read(await member({ joined: ist(1) }))).toEqual(says('joining_fee'));
    });

    it('the wait: ⛔ lock-in record ⇒ nothing, though the member had lapsed', async () => {
      expect(await read(await lapsed({ waitDays: null }))).toEqual(NOTHING);
    });

    it('the lapse: the record says they had left before the day of death ⇒ nothing', async () => {
      // A standing report (a closed claim) takes the door out of the way, so the lapse reader itself is asked.
      const mid = await lapsed({ after: [['member.withdrawal_completed', ist(-5)]] });
      await claimAt(getTx().client, PARIWAR_A, mid, 'closed');
      expect(await read(mid)).toEqual(NOTHING);
    });
  });

  describe('⭐ DL10 — nothing is said, whatever the records show', () => {
    it('the control: a lapsed member with ⛔ claim ⇒ the lapse line', async () => {
      expect(await read(await lapsed())).toEqual(says('lapse'));
    });

    it('the claim door is shut (a removed member)', async () => {
      const removed = { reason_code: 'conduct', actor: 'trustee' };
      const mid = await lapsed({ after: [['member.moderation.suspended', ist(-9), removed], ['member.moderation.terminated', ist(-8), removed]] });
      expect(await read(mid)).toEqual(NOTHING);
    });

    it('a request for this death is open; kept apart by staff ⇒ filing starts a new one ⇒ the lapse line', async () => {
      const { client } = getTx();
      const mid = await lapsed();
      const cid = await claimAt(client, PARIWAR_A, mid, 'verifier_review');
      expect(await read(mid)).toEqual(NOTHING);
      await overriddenApart(client, PARIWAR_A, mid, cid);
      expect(await read(mid)).toEqual(says('lapse'));
    });

    it('filing again needs staff’s word (the member was found alive on an earlier claim); given ⇒ the lapse line', async () => {
      const { client } = getTx();
      const mid = await lapsed();
      const cid: ClaimId = await claimAt(client, PARIWAR_A, mid, 'verifier_review');
      const step = () => ({
        claimCaseId: cid, pariwarId: A, stepId: claimFraudInvestigationStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId: randomUUID(), actorDisplay: 'Asha', actor: 'operator' as const,
      });
      await flagClaimForFraudInvestigation(client, step());
      await recordFraudFinding(client, { ...step(), outcome: 'innocent', aliveConfirmation: 'in_person', findingId: claimNomineeFindingId(randomUUID()) });
      expect(await read(mid)).toEqual(NOTHING);
      await recordRefileConfirmation(client, { pariwarId: A, closedClaimCaseId: cid, via: 'district_admin', actorId: randomUUID(), actorDisplay: 'Asha', noteCiphertext: 'enc:v1:n' });
      expect(await read(mid)).toEqual(says('lapse'));
    });

    it('the death is already paid on another claim', async () => {
      const mid = await lapsed();
      await claimAt(getTx().client, PARIWAR_A, mid, 'settled', { bare: true });
      expect(await read(mid)).toEqual(NOTHING);
    });

    it('⭐ PQ3 A — this death already has a REFUSED request, for an ordinary reason ⇒ nothing (a stranger would learn what the refusal was about)', async () => {
      const mid = await lapsed();
      await refusedClaim(getTx().client, PARIWAR_A, mid, { reason: 'other' });
      expect(await read(mid)).toEqual(NOTHING);
    });

    it('…also one refused on suspicion, which ⛔ other rule sees, and one under appeal', async () => {
      const { client } = getTx();
      const suspicion = await lapsed();
      await refusedClaim(client, PARIWAR_A, suspicion, { reason: 'post_death_nominee_change' });
      expect(await read(suspicion)).toEqual(NOTHING);
      const appealed = await lapsed();
      const cid = await claimAt(client, PARIWAR_A, appealed, 'appeal_stage_1');
      await overriddenApart(client, PARIWAR_A, appealed, cid);
      expect(await read(appealed)).toEqual(NOTHING);
    });
  });

  it('it writes nothing and leaves ⛔ lock on the death', async () => {
    const { client } = getTx();
    const mid = await lapsed();
    const count = async () =>
      (await client.query(`SELECT (SELECT count(*) FROM events_log)::int AS e, (SELECT count(*) FROM claims)::int AS c, (SELECT count(*) FROM intake_attempts)::int AS i,
        (SELECT count(*) FROM pg_locks WHERE locktype = 'advisory' AND pid = pg_backend_pid())::int AS l`)).rows[0];
    const before = await count();
    await read(mid);
    expect(await count()).toEqual(before);
  });

  it('⛔ a date that is not a real calendar day', async () => {
    await expect(read(await member({ joined: ist(-200) }), '2026-02-30')).rejects.toThrow(/not a real/);
  });
});
