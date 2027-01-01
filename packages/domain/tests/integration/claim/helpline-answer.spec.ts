// Story 6.46 (AC4, AC5; DL2, DL5, DL6) — what the helpline can tell about a request now. Live DB, per-test ROLLBACK, in app scope. Claims stand in their states through
// the projector; a fixture that needs an earlier finding files the claim an hour AFTER it. Each "nothing to tell" stands beside a control that differs only in that fact.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  flagClaimForFraudInvestigation,
  listHelplineAnswers,
  readHelplineAnswer,
  readRefileGuard,
  recordFraudFinding,
  recordRefileConfirmation,
} from '../../../src/claim/index.js';
import { recordFraudBanImposed, referFraudBan } from '../../../src/fraud-register/index.js';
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
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedAcceptedDeathCertificate, seedClaim, seedMembershipCheck, seedOpenMemberStream, seedPool } from '../_helpers.js';
import { PA, T1, guiltyFinding, newBanId, newStepId, seedBanActors, seedMembership, suspendAndTerminate } from '../fraud-register/_fixtures.js';
import { claimAt, emitClaim, type FixtureState } from './_one-payment-fixtures.js';

const A = toPariwarId(PARIWAR_A);

describe.skipIf(!hasDatabase)('Story 6.46 — what the helpline can tell (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  /** As the superuser, then back in app scope. */
  async function owner<T>(fn: () => Promise<T>): Promise<T> {
    const { client } = getTx();
    await client.query('RESET ROLE');
    const out = await fn();
    await enterAppScope(client, PARIWAR_A);
    return out;
  }
  const death = () => owner(() => seedOpenMemberStream(getTx().tx, PARIWAR_A));
  const at = (mid: string, state: FixtureState): Promise<ClaimId> => claimAt(getTx().client, PARIWAR_A, mid, state, { bare: true });
  const move = (cid: ClaimId, mid: string, from: string, to: string, type: string, extra: Record<string, unknown> = {}) =>
    emitClaim(getTx().client, PARIWAR_A, cid, mid, from, to, type, extra);
  /** A claim closed because `holder` went ahead. */
  async function closedBy(mid: string, holder: string, trigger = 'suspicion_appeal_allowed'): Promise<ClaimId> {
    const cid = await at(mid, 'verifier_review');
    await move(cid, mid, 'verifier_review', 'closed', 'claim.closed', { trigger, held_by_claim_case_id: holder, deceased_member_id: mid });
    return cid;
  }
  const refuse = (cid: ClaimId, mid: string) => move(cid, mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });
  const pool = (cid: string, currentState: 'spawned' | 'live' | 'closed' | 'settled') => owner(() => seedPool(getTx().tx, PARIWAR_A, { claimCaseId: cid, currentState }));
  /** The claims were filed `hours` from now: every finding of this test is older than they are. */
  const filedLater = (hours: number, ...cids: string[]) =>
    owner(() => getTx().client.query(`UPDATE claims SET created_at = now() + make_interval(hours => $2) WHERE claim_case_id = ANY($1)`, [cids, hours]));
  const answer = (cid: string) => readHelplineAnswer(getTx().tx, A, cid as ClaimId);
  const listed = async (mid: string) => (await listHelplineAnswers(getTx().tx, A, toMemberId(mid))).map((r) => [r.claimCaseId, r.answer]);

  const step = (cid: ClaimId) => ({
    claimCaseId: cid, pariwarId: A, stepId: claimFraudInvestigationStepId(randomUUID()), noteCiphertext: 'enc:v1:n', actorId: randomUUID(), actorDisplay: 'Asha', actor: 'operator' as const,
  });
  async function foundAlive(cid: ClaimId, outcome: 'innocent' | 'guilty' = 'innocent'): Promise<void> {
    await flagClaimForFraudInvestigation(getTx().client, step(cid));
    await recordFraudFinding(getTx().client, { ...step(cid), outcome, aliveConfirmation: 'in_person', findingId: claimNomineeFindingId(randomUUID()) });
  }
  const appealed = (cid: string, status: 'open' | 'reversed') =>
    getTx().tx.insert(schema.claimAppeals).values({ claimCaseId: cid as ClaimId, pariwarId: A, currentStage: '1', initiatedByActor: randomUUID(), status });
  async function won(mid: string, state: FixtureState = 'reversed'): Promise<ClaimId> {
    const cid = await at(mid, state);
    await appealed(cid, 'reversed');
    return cid;
  }

  describe('approved', () => {
    it('before the commit, after it with ⛔ pool, and with a `spawned` one ⇒ approved; its collection live or closed ⇒ that (`2027-01-01-785`); settled ⇒ nothing', async () => {
      expect(await answer(await at(await death(), 'state_trustee_approved'))).toBe('approved');
      expect(await answer(await at(await death(), 'approved'))).toBe('approved');
      for (const [state, told] of [['spawned', 'approved'], ['live', 'collection_open'], ['closed', 'collection_closed'], ['settled', null]] as const) {
        const mid = await death();
        const cid = await at(mid, 'approved');
        await pool(cid, state);
        expect(await answer(cid), state).toBe(told);
        expect(await listed(mid), state).toEqual(told === null ? [] : [[cid, told]]);
      }
      expect(await answer(await at(await death(), 'settled'))).toBeNull();
    });

    it('⭐ two pools for one claim: a live one wins, then a closed one, then a settled one', async () => {
      for (const [states, told] of [[['settled', 'live', 'spawned'], 'collection_open'], [['settled', 'closed', 'spawned'], 'collection_closed'], [['spawned', 'settled'], null]] as const) {
        const cid = await at(await death(), 'approved');
        for (const state of states) await pool(cid, state);
        expect(await answer(cid), states.join()).toBe(told);
      }
    });

    it('a pool of ANOTHER claim says ⛔ about this one', async () => {
      const cid = await at(await death(), 'approved');
      await pool(randomUUID(), 'live');
      expect(await answer(cid)).toBe('approved');
    });

    it('the approval is taken back ⇒ nothing', async () => {
      const mid = await death();
      const cid = await at(mid, 'state_trustee_approved');
      expect(await answer(cid)).toBe('approved');
      await move(cid, mid, 'state_trustee_approved', 'verifier_approved', 'claim.nominee_same_person_recorded', {
        step_id: randomUUID(), finding_id: randomUUID(), nominee_version_id: randomUUID(), recorded_on_claim_case_id: cid,
      });
      expect(await answer(cid)).toBeNull();
      expect(await listed(mid)).toEqual([]);
    });
  });

  describe('closed', () => {
    it('⭐ by one that goes ahead but is ⛔ paid ⇒ "going ahead"; that one then paid ⇒ "being given"', async () => {
      const mid = await death();
      const holder = await at(mid, 'verifier_review');
      const cid = await closedBy(mid, holder);
      expect(await answer(cid)).toBe('closed_other_goes_ahead');
      await move(holder, mid, 'verifier_review', 'verifier_approved', 'claim.verifier_approved', { actor: 'operator' });
      await move(holder, mid, 'verifier_approved', 'state_trustee_freeze', 'claim.state_trustee_frozen');
      await move(holder, mid, 'state_trustee_freeze', 'state_trustee_approved', 'claim.state_trustee_approved');
      // Voted, ⛔ committed: ⛔ yet "being given".
      expect(await answer(cid)).toBe('closed_other_goes_ahead');
      await move(holder, mid, 'state_trustee_approved', 'approved', 'claim.approved');
      expect(await answer(cid)).toBe('closed_paid_elsewhere');
      expect(new Map(await listed(mid) as [string, string][])).toEqual(new Map([[holder, 'approved'], [cid, 'closed_paid_elsewhere']]));
    });

    it('by a paid one; still after THAT one’s collection has closed, and after it is settled (DL5)', async () => {
      const mid = await death();
      const holder = await at(mid, 'approved');
      const cid = await closedBy(mid, holder, 'death_already_finally_approved');
      expect(await answer(cid)).toBe('closed_paid_elsewhere');
      // The paid request has its own line while its payments are checked (`2027-01-01-785`). Both rows carry one time here, so ⛔ order.
      await pool(holder, 'closed');
      const both = await listed(mid);
      expect(both).toHaveLength(2);
      expect(both).toEqual(expect.arrayContaining([[cid, 'closed_paid_elsewhere'], [holder, 'collection_closed']]));

      const later = await death();
      const second = await at(later, 'approved');
      await pool(second, 'settled');
      const closed = await closedBy(later, second, 'death_already_finally_approved');
      expect(await listed(later)).toEqual([[closed, 'closed_paid_elsewhere']]);
    });

    it('⭐ the holder refused, or itself closed ⇒ "file again"; ⛔ while a third request is open', async () => {
      const mid = await death();
      const holder = await at(mid, 'verifier_review');
      const cid = await closedBy(mid, holder);
      await refuse(holder, mid);
      expect(await answer(cid)).toBe('closed_can_file_again');
      const third = await at(mid, 'verifier_review');
      expect(await answer(cid)).toBeNull();
      await refuse(third, mid);
      expect(await answer(cid)).toBe('closed_can_file_again');

      const again = await death();
      expect(await answer(await closedBy(again, await closedBy(again, randomUUID())))).toBe('closed_can_file_again');
    });

    it('⭐ the holder refused and under appeal ⇒ nothing: it is ⛔ "going ahead" (AC5), and it still counts as open, so ⛔ "file again"', async () => {
      const control = await death();
      expect(await answer(await closedBy(control, await at(control, 'verifier_review')))).toBe('closed_other_goes_ahead');
      const mid = await death();
      const holder = await at(mid, 'appeal_stage_1');
      const cid = await closedBy(mid, holder);
      expect(await answer(cid)).toBeNull();
      for (const stage of [1, 2]) {
        await move(holder, mid, `appeal_stage_${stage}`, `appeal_stage_${stage + 1}`, `claim.appeal_stage${stage}_reviewed`, { decision: 'advance' });
        const { rows } = await getTx().client.query<{ current_state: string }>('SELECT current_state FROM claims WHERE claim_case_id = $1', [holder]);
        expect(rows[0]!.current_state).toBe(`appeal_stage_${stage + 1}`);
        expect(await answer(cid)).toBeNull();
      }
    });

    it('⭐ the claim door is shut (a banned member, found out on an EARLIER claim) ⇒ nothing; the same member with ⛔ ban ⇒ "file again"', async () => {
      for (const banned of [false, true]) {
        const { client, tx } = getTx();
        const mid = await owner(async () => {
          await seedBanActors(tx, PARIWAR_A);
          return seedMembership(tx, PARIWAR_A, `blind-${randomUUID()}`);
        });
        const { findingId } = await guiltyFinding(client, PARIWAR_A, mid);
        if (banned) {
          const { banId } = await referFraudBan(client, {
            pariwarId: A, findingId, banId: newBanId(), openBansForSubject: async () => [], stepId: newStepId(), rationaleCiphertext: 'enc:v1:r', actorId: PA, actorDisplay: 'Pariwar Admin',
          });
          await recordFraudBanImposed(client, {
            pariwarId: A, banId, memberships: [{ memberId: mid, pariwarId: A }], stepId: newStepId(), rationaleCiphertext: 'enc:v1:i', actorId: T1, actorDisplay: 'Trustee One',
          });
          await suspendAndTerminate(client, PARIWAR_A, mid);
        }
        const holder = await at(mid, 'denied');
        const cid = await closedBy(mid, holder);
        await filedLater(1, holder, cid);
        expect(await answer(cid), `banned: ${banned}`).toBe(banned ? null : 'closed_can_file_again');
      }
    });

    it('a re-file that needs a recorded confirmation (closed for no response) ⇒ still "file again": the helpline records it', async () => {
      const mid = await death();
      const holder = await at(mid, 'denied');
      const cid = await closedBy(mid, holder);
      await filedLater(1, holder); // the most recent terminal claim: the guard asks about that one
      await owner(async () => {
        const { client } = getTx();
        const [decision, run] = [randomUUID(), randomUUID()];
        await client.query(
          `INSERT INTO claim_state_trustee_decisions (decision_id, claim_case_id, pariwar_id, phase, outcome, reason_code, actor_id, actor_display, superseded_at)
           VALUES ($1, $2, $3, 'correction_return', 'returned_for_correction', 'other', 'trustee', 'Pariwar Admin', now())`,
          [decision, holder, PARIWAR_A],
        );
        await client.query(
          `INSERT INTO claim_correction_runs (run_id, claim_case_id, pariwar_id, return_decision_id, kind, anchor_id, day0, ended_at, end_reason)
           VALUES ($1, $2, $3, $4, 'family', $5, '2026-08-01', '2026-10-30T00:00:00Z', 'day_90')`,
          [run, holder, PARIWAR_A, decision, randomUUID()],
        );
        await client.query(
          `INSERT INTO claim_correction_closures (closure_id, claim_case_id, pariwar_id, return_decision_id, origin, state, request_family_run_id,
             requested_by_actor, requested_by_display, request_note_ciphertext, requested_at, pariwar_decision, pariwar_decided_by_actor,
             pariwar_decided_by_display, pariwar_decided_at, closed_at, closure_notice_run_id, closure_notice_due_at, closure_letter_person_keys)
           VALUES ($1, $2, $3, $4, 'declined_closure', 'closed', $5, 'da', 'District Admin', 'enc:v1:r', now(), 'approved', 'pa', 'Pariwar Admin', now(), now(), $5, now(), '{nominee:v1}')`,
          [randomUUID(), holder, PARIWAR_A, decision, run],
        );
      });
      expect(await readRefileGuard(getTx().tx, A, toMemberId(mid))).toMatchObject({ guarded: true, confirmationId: null });
      expect(await answer(cid)).toBe('closed_can_file_again');
    });

    it('⭐ the member was found alive on an EARLIER claim: a new request waits for a District Admin ⇒ nothing; let through ⇒ "file again"', async () => {
      const mid = await death();
      const first = await at(mid, 'verifier_review');
      await foundAlive(first);
      const holder = await at(mid, 'denied');
      const cid = await closedBy(mid, holder);
      await filedLater(1, holder, cid);
      expect(await answer(cid)).toBeNull();
      await recordRefileConfirmation(getTx().client, { pariwarId: A, closedClaimCaseId: first, via: 'district_admin', actorId: randomUUID(), actorDisplay: 'Asha', noteCiphertext: 'enc:v1:n' });
      expect(await answer(cid)).toBe('closed_can_file_again');
    });

    it('closed with ⛔ request behind it ⇒ nothing', async () => {
      expect(await answer(await closedBy(await death(), randomUUID()))).toBeNull();
    });
  });

  describe('⭐ F11 — the member was found alive ⇒ nothing, in any state', () => {
    it('on the closed claim itself, and on the one that closed it, each beside a PAID request', async () => {
      const own = await death();
      const paid = await at(own, 'approved');
      const control = await closedBy(own, paid);
      expect(await answer(control)).toBe('closed_paid_elsewhere');
      const itself = await at(own, 'verifier_review');
      await foundAlive(itself);
      expect(await answer(itself)).toBeNull();
      expect(await answer(control)).toBeNull();
      expect(await listed(own)).toEqual([]);

      // Found on the HOLDER, which was filed (and found) before: only the "closed" reader names this one.
      const mid = await death();
      const holder = await at(mid, 'verifier_review');
      const cid = await closedBy(mid, holder);
      await at(mid, 'approved');
      await filedLater(1, cid);
      expect(await answer(cid)).toBe('closed_paid_elsewhere');
      await foundAlive(holder);
      expect(await answer(cid)).toBeNull();
    });

    it('an `approved` claim, its pool `spawned`, `live`, `closed`; on the PAYING claim when another held this one; one whose review was won', async () => {
      for (const state of ['spawned', 'live', 'closed'] as const) {
        const mid = await death();
        const cid = await at(mid, 'approved');
        await pool(cid, state);
        expect(await answer(cid), state).not.toBeNull();
        await foundAlive(cid, 'guilty');
        expect(await answer(cid), state).toBeNull();
        expect((await getTx().client.query('SELECT current_state::text AS s FROM claims WHERE claim_case_id = $1', [cid])).rows[0].s).toBe('approved');
      }

      const mid = await death();
      const held = await closedBy(mid, await at(mid, 'verifier_review'));
      const paying = await at(mid, 'approved');
      expect(await answer(held)).toBe('closed_paid_elsewhere');
      await foundAlive(paying);
      expect(await answer(held)).toBeNull();

      const again = await death();
      const reversed = await won(again);
      expect(await answer(reversed)).toBe('review_won');
      await foundAlive(await at(again, 'verifier_review'));
      expect(await answer(reversed)).toBeNull();
    });

    it('⭐ a finding OLDER than the request (a real death after a false report) ⇒ the ordinary answer', async () => {
      const mid = await death();
      await foundAlive(await at(mid, 'verifier_review'));
      const cid = await at(mid, 'approved');
      expect(await answer(cid)).toBeNull();
      await filedLater(1, cid);
      expect(await answer(cid)).toBe('approved');
    });
  });

  describe('a won review', () => {
    /** The live check of `cid` says the membership had lapsed. */
    async function lapsedCheck(cid: ClaimId, mid: string, outcome: 'lapsed_within_90_days' | 'lapsed_over_90_days') {
      const { client, tx } = getTx();
      const grace = randomUUID();
      const reviewId = await seedAcceptedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: cid });
      const checkId = await seedMembershipCheck(tx, { pariwarId: PARIWAR_A, claimCaseId: cid, deceasedMemberId: mid, lapseOutcome: outcome, graceExpiredEventId: grace, reviewId });
      return { grace, checkId };
    }

    it('won ⇒ "Good news", also on its way to a new vote; still open ⇒ nothing; never appealed ⇒ nothing', async () => {
      const mid = await death();
      const cid = await won(mid);
      expect(await answer(cid)).toBe('review_won');
      expect(await listed(mid)).toEqual([[cid, 'review_won']]);
      for (const state of ['verifier_approved', 'state_trustee_freeze'] as const) expect(await answer(await won(await death(), state)), state).toBe('review_won');
      const open = await at(await death(), 'appeal_stage_1');
      await appealed(open, 'open');
      expect(await answer(open)).toBeNull();
      expect(await answer(await at(await death(), 'verifier_approved'))).toBeNull();
    });

    it('…then finally approved ⇒ approved (the order of the table)', async () => {
      expect(await answer(await won(await death(), 'state_trustee_approved'))).toBe('approved');
    });

    it('⭐ sent back by a trustee (`check_again`), or the lapse still standing ⇒ being looked at again, ⛔ "Good news"', async () => {
      const mid = await death();
      const sentBack = await won(mid);
      const { grace, checkId } = await lapsedCheck(sentBack, mid, 'lapsed_within_90_days');
      await getTx().tx.insert(schema.claimLapseExceptions).values({
        exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: sentBack, pariwarId: A, deceasedMemberId: toMemberId(mid), membershipCheckId: checkId as never,
        graceExpiredEventId: grace as never, decision: 'check_again', exceptionReasonsCiphertext: 'enc:v1:r', notInvolvedConfirmed: true, decidedByActorId: randomUUID(), decidedByDisplay: 'Trustee',
      });
      expect(await answer(sentBack)).toBe('being_reviewed_again');
      expect(await listed(mid)).toEqual([[sentBack, 'being_reviewed_again']]);

      const other = await death();
      const standing = await won(other);
      expect(await answer(standing)).toBe('review_won');
      await lapsedCheck(standing, other, 'lapsed_over_90_days');
      expect(await answer(standing)).toBe('being_reviewed_again');
    });
  });

  describe('the list', () => {
    it('⭐ eleven newer requests with nothing to tell ⛔ hide one that has an answer; ⛔ a refused one, ⛔ one still being checked', async () => {
      const mid = await death();
      // Voted, ⛔ paid: else the closed ones below would have an answer.
      const cid = await at(mid, 'state_trustee_approved');
      const none = await owner(async () => {
        const ids: string[] = [];
        for (let i = 0; i < 11; i += 1) ids.push(await seedClaim(getTx().tx, PARIWAR_A, { deceasedMemberId: mid, currentState: 'closed' }));
        return ids;
      });
      await at(mid, 'denied');
      await at(mid, 'verifier_review');
      await filedLater(1, ...none);
      expect(await listed(mid)).toEqual([[cid, 'approved']]);
    });

    it('newest first, at most ten answers', async () => {
      const mid = await death();
      const ids: string[] = [];
      for (let i = 0; i < 12; i += 1) {
        const id = await owner(() => seedClaim(getTx().tx, PARIWAR_A, { deceasedMemberId: mid, currentState: 'state_trustee_approved' }));
        await filedLater(i, id);
        ids.push(id);
      }
      expect((await listed(mid)).map(([id]) => id)).toEqual(ids.reverse().slice(0, 10));
    });

    it('⭐ another Pariwar’s member and request, with RLS out of the way ⇒ nothing; ⛔ such request ⇒ nothing', async () => {
      const { client, tx } = getTx();
      const mid = await death();
      const cid = await at(mid, 'approved');
      await client.query('RESET ROLE');
      const B = toPariwarId(PARIWAR_B);
      expect(await readHelplineAnswer(tx, B, cid)).toBeNull();
      expect(await listHelplineAnswers(tx, B, toMemberId(mid))).toEqual([]);
      expect(await readHelplineAnswer(tx, A, cid)).toBe('approved');
      expect(await readHelplineAnswer(tx, A, randomUUID() as ClaimId)).toBeNull();
    });
  });

  it('it writes nothing and leaves ⛔ lock', async () => {
    const { client } = getTx();
    const mid = await death();
    const cid = await closedBy(mid, await at(mid, 'denied'));
    // This death's rows only: other spec files commit to the same tables while this one runs.
    const count = async () =>
      (await client.query(
        `SELECT (SELECT count(*) FROM claims WHERE deceased_member_id = $1)::int AS c,
          (SELECT count(*) FROM events_log WHERE stream_id = $1 OR stream_id IN (SELECT claim_case_id FROM claims WHERE deceased_member_id = $1))::int AS e,
          (SELECT count(*) FROM pg_locks WHERE locktype = 'advisory' AND pid = pg_backend_pid())::int AS l`,
        [mid],
      )).rows[0];
    const before = await count();
    expect(before.e).toBeGreaterThan(0);
    expect(await answer(cid)).toBe('closed_can_file_again');
    await listed(mid);
    expect(await count()).toEqual(before);
  });
});
