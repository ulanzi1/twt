// Story 6.22c, Task 2 — the investigation of a nominee and the review (AC3, AC5, AC15; DL2, DL4, DL13, DL16). Live DB, as `twt_app`.
//
// One test per ruled answer carries its name (`PQn (ruled X)`), so a ruling that changes is visible as a red test.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  NOMINEE_REVIEW_DAYS,
  isNomineeReviewOver,
  nomineeReviewEndsOn,
  readNomineeFindingWait,
  readNomineeInvestigationsOfDeath,
  recordNomineeNotReached,
  resolveClaimNomineeRecipient,
} from '../../../src/claim/index.js';
import { addCalendarDays, istDateOf } from '../../../src/cycle-calendar/holiday-resolver.js';
import { claimId as toClaimId, claimNomineeInvestigationStepId as toStepId, type ClaimId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_B, driveClaimTo, enterAppScope, seedNomineeDeclaration, seedNomineeDetermination, seedRoleGrant } from '../_helpers.js';
import { claimAt, emitClaim } from './_one-payment-fixtures.js';
import { openAppeal, reverseAtStage1 } from './_suspicion-refusal-fixtures.js';
import {
  DIED,
  FINDER,
  HELPLINE,
  LATER,
  PID,
  RAISER,
  answer,
  asked,
  declarationOf,
  determinedClaim,
  earlierEntriesStand,
  eventsOf,
  found,
  foundAndOver,
  raise,
  reasonOf,
  refuse,
  review,
  seedTrustee,
  shares,
  standingAt,
  stateOf,
  stepsOf,
  told,
  toldDaysAgo,
  unconfirmedClaim,
  versionsOf,
} from './_nominee-finding-fixtures.js';

const death = async (mid: string) => (await readNomineeInvestigationsOfDeath(getTx().tx, PID, mid as never)).investigations;
/** Another claim of the same death, determined, in review. */
const secondClaim = async (mid: string) => (await determinedClaim(2, { mid })).cid;
const deny = async (cid: ClaimId, mid: string) =>
  emitClaim(getTx().client, PID, cid, mid, 'verifier_review', 'denied', 'claim.verifier_denied', { actor: 'operator' });

describe('Story 6.22c — the 15 days (pure)', () => {
  it('PQ3 (a) (ruled A, 15 days): told at any hour of day D, a review may be asked for until the END of D + 15, IST', () => {
    const lateOnThe1st = new Date('2026-06-01T18:29:59.000Z'); // 23:59:59 IST on 1 June
    expect(NOMINEE_REVIEW_DAYS).toBe(15);
    expect(nomineeReviewEndsOn(lateOnThe1st)).toBe('2026-06-16');
    expect(isNomineeReviewOver(lateOnThe1st, new Date('2026-06-16T18:29:59.999Z'))).toBe(false);
    expect(isNomineeReviewOver(lateOnThe1st, new Date('2026-06-16T18:30:00.000Z'))).toBe(true);
    // One second later is 2 June in India.
    expect(nomineeReviewEndsOn(new Date('2026-06-01T18:30:00.000Z'))).toBe('2026-06-17');
  });
});

describe.skipIf(!hasDatabase)('Story 6.22c — the investigation of a nominee (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('AC3 — raise and find', () => {
    it('PQ1 (a) (ruled A): one person raises, a DIFFERENT one finds; the finding, its step and the re-rank land together', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      expect(r).toMatchObject({ step: 'raised', investigationId: r.stepId, replayed: false });
      expect((await declarationOf(c.cid)).status).toBe('effective');
      expect(await reasonOf(found(c, r.investigationId, 'took_part', { actorId: RAISER }))).toBe('finder_is_raiser');
      expect(await reasonOf(found(c, r.investigationId, 'took_part', { actorId: RAISER.toUpperCase() }))).toBe('finder_is_raiser');
      const f = await found(c, r.investigationId);
      expect(f).toMatchObject({ step: 'found_took_part', movedBackClaimIds: [], replayed: false });
      expect(await shares(c.cid)).toEqual([[1, 2, 100]]);
      expect(await stepsOf(c.client, c.mid)).toEqual(['found_took_part', 'raised']);
      const events = await eventsOf(c.client, c.cid, 'claim.nominee_disqualified');
      expect(events).toHaveLength(1);
      expect(events[0]!.payload).toMatchObject({ finding_id: f.findingId });
      // N7 — ⛔ note, ⛔ reason, ⛔ display name in the event.
      expect(JSON.stringify(events)).not.toMatch(/note|reason|Staff Member/);
      expect(await reasonOf(found(c, r.investigationId))).toBe('already_decided');
    });

    it('N4 — "did not take part" writes ⛔ finding, ⛔ event, and leaves the token as it was', async () => {
      const c = await determinedClaim();
      const before = (await declarationOf(c.cid)).token;
      const events = (await eventsOf(c.client, c.cid)).length;
      const r = await raise(c);
      await found(c, r.investigationId, 'not_took_part');
      expect((await declarationOf(c.cid)).token).toBe(before);
      expect((await c.client.query('SELECT 1 FROM claim_nominee_findings WHERE claim_case_id = $1', [c.cid])).rowCount).toBe(0);
      expect(await eventsOf(c.client, c.cid)).toHaveLength(events);
    });

    it('PQ1 (c) (ruled A, "once more"): a second doubt is allowed after "did not", and after a set-aside; a THIRD is refused, on any claim of the death', async () => {
      const c = await determinedClaim();
      const one = await raise(c);
      expect(await reasonOf(raise(c))).toBe('already_raised');
      await found(c, one.investigationId, 'not_took_part');
      const two = await raise(c);
      const f = await found(c, two.investigationId);
      expect(f.findingId).not.toBeNull();
      const trustee = await seedTrustee(c.client);
      await told(c, two.investigationId, two.rootVersionId);
      await asked(c, two.investigationId, two.rootVersionId);
      await review(c, two.investigationId, two.rootVersionId, 'set_aside', trustee);
      expect(await reasonOf(raise(c))).toBe('nominee_already_raised_twice');
      const other = await secondClaim(c.mid);
      expect(await reasonOf(raise({ ...c, cid: other }))).toBe('nominee_already_raised_twice');
      // The OTHER nominee has had none.
      expect((await raise(c, 2)).step).toBe('raised');
    });

    it('a second `found_took_part` after a set-aside removes the person again', async () => {
      const c = await determinedClaim();
      const trustee = await seedTrustee(c.client);
      const one = await raise(c);
      await found(c, one.investigationId);
      await told(c, one.investigationId, one.rootVersionId);
      await asked(c, one.investigationId, one.rootVersionId);
      await review(c, one.investigationId, one.rootVersionId, 'set_aside', trustee);
      expect(await shares(c.cid)).toHaveLength(2);
      const two = await raise(c);
      await found(c, two.investigationId);
      expect(await shares(c.cid)).toEqual([[1, 2, 100]]);
    });

    it('DL4 — refused before the determination, in intake, and once refused; a person who does ⛔ stand, or is found already', async () => {
      const c = await determinedClaim(2, { determine: false });
      const v = await versionsOf(c.mid);
      expect(await reasonOf(raise(c, 1, { nomineeVersionId: v.get('1:1')! }))).toBe('not_determined');
      await seedNomineeDetermination(c.client, PID, c.cid);
      expect(await reasonOf(raise(c, 1, { nomineeVersionId: randomUUID() }))).toBe('not_a_standing_nominee');
      const r = await raise(c);
      await found(c, r.investigationId);
      expect(await reasonOf(raise(c))).toBe('already_found');
      const early = toClaimId(randomUUID());
      await driveClaimTo(c.client, PID, early, c.mid, 'intake_pending');
      expect(await reasonOf(raise({ ...c, cid: early }, 1, { nomineeVersionId: v.get('2:1')! }))).toBe('claim_not_in_window');
    });

    it('a doubt about somebody who ⛔ longer stands can still be ENDED ("did not"), and then holds nothing', async () => {
      const c = await determinedClaim(1, { determine: false });
      await seedNomineeDeclaration(getTx().tx, PID, c.mid, { declaredAt: LATER });
      await seedNomineeDetermination(c.client, PID, c.cid);
      const r = await raise(c); // the later entry stands
      const v = await versionsOf(c.mid);
      await seedNomineeDetermination(c.client, PID, c.cid, {
        certificateDate: DIED,
        marks: [
          { versionId: v.get('1:1')!, mark: 'stands' },
          { versionId: v.get('1:2')!, mark: 'discarded' },
        ],
      });
      expect(await reasonOf(found(c, r.investigationId))).toBe('not_a_standing_nominee');
      expect((await found(c, r.investigationId, 'not_took_part')).step).toBe('found_not_took_part');
      expect((await death(c.mid)).map((i) => i.outcome)).toEqual(['not_took_part']);
    });

    it('typed refusals: a blank note, a blank reason to read out, a blank name, an unknown claim or investigation', async () => {
      const c = await determinedClaim();
      expect(await reasonOf(raise(c, 1, { noteCiphertext: ' ' }))).toBe('missing_note');
      expect(await reasonOf(raise(c, 1, { actorDisplay: '' }))).toBe('missing_display');
      const { versionId } = await standingAt(c, 1);
      expect(await reasonOf(raise({ ...c, cid: toClaimId(randomUUID()) }, 1, { nomineeVersionId: versionId }))).toBe('claim_not_found');
      const r = await raise(c);
      expect(await reasonOf(found(c, r.investigationId, 'took_part', { toldReasonCiphertext: ' ' }))).toBe('missing_told_reason');
      expect(await reasonOf(found(c, randomUUID()))).toBe('investigation_not_found');
    });

    it('another Pariwar cannot see or act on it — also as the SUPERUSER, where RLS hides nothing (TR9)', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      const { versionId } = await standingAt(c, 1);
      const theirs = { ...c, pid: PARIWAR_B as never };
      await enterAppScope(c.client, PARIWAR_B);
      expect(await reasonOf(raise(theirs, 1, { nomineeVersionId: versionId }))).toBe('claim_not_found');
      await c.client.query('RESET ROLE');
      expect(await reasonOf(raise(theirs, 1, { nomineeVersionId: versionId }))).toBe('claim_not_found');
      expect(await reasonOf(found(theirs, r.investigationId))).toBe('claim_not_found');
      expect((await readNomineeInvestigationsOfDeath(getTx().tx, PARIWAR_B as never, c.mid as never)).investigations).toEqual([]);
    });
  });

  describe('AC15 — the replay', () => {
    it('the same id, actor and request REPLAYS with ⛔ row; a different actor, person or act is `step_conflict`', async () => {
      const c = await determinedClaim();
      const stepId = toStepId(randomUUID());
      const { versionId } = await standingAt(c, 1);
      const first = await raise(c, 1, { stepId, nomineeVersionId: versionId });
      expect(await raise(c, 1, { stepId, nomineeVersionId: versionId })).toEqual({ ...first, replayed: true });
      expect(await reasonOf(raise(c, 1, { stepId, nomineeVersionId: versionId, actorId: randomUUID() }))).toBe('step_conflict');
      expect(await reasonOf(raise(c, 2, { stepId }))).toBe('step_conflict');
      const over = { stepId: toStepId(randomUUID()), findingId: randomUUID() };
      const f = await found(c, first.investigationId, 'took_part', over);
      expect(await found(c, first.investigationId, 'took_part', over)).toEqual({ ...f, replayed: true });
      expect(await reasonOf(found(c, first.investigationId, 'took_part', { ...over, findingId: randomUUID() }))).toBe('step_conflict');
      expect(await eventsOf(c.client, c.cid, 'claim.nominee_disqualified')).toHaveLength(1);
      expect(await stepsOf(c.client, c.mid)).toHaveLength(2);
    });

    it('⭐ a record OVERTAKEN since is `step_superseded`, ⛔ answered as if it stood: a raise already decided, a finding a review set aside', async () => {
      const c = await determinedClaim();
      const trustee = await seedTrustee(c.client);
      const stepId = toStepId(randomUUID());
      const { versionId } = await standingAt(c, 1);
      const r = await raise(c, 1, { stepId, nomineeVersionId: versionId });
      const over = { stepId: toStepId(randomUUID()), findingId: randomUUID() };
      await found(c, r.investigationId, 'took_part', over);
      expect(await reasonOf(raise(c, 1, { stepId, nomineeVersionId: versionId }))).toBe('step_superseded');
      await told(c, r.investigationId, r.rootVersionId);
      await asked(c, r.investigationId, r.rootVersionId);
      await review(c, r.investigationId, r.rootVersionId, 'set_aside', trustee);
      expect(await reasonOf(found(c, r.investigationId, 'took_part', over))).toBe('step_superseded');
    });

    it('a step id used in ANOTHER Pariwar is `step_conflict`, ⛔ a raw 23505', async () => {
      const c = await determinedClaim();
      const stepId = toStepId(randomUUID());
      await enterAppScope(c.client, PARIWAR_B);
      const mid = randomUUID();
      const [v] = await seedNomineeDeclaration(getTx().tx, PARIWAR_B, mid);
      const cid = toClaimId(randomUUID());
      await driveClaimTo(c.client, PARIWAR_B, cid, mid, 'verifier_review');
      await seedNomineeDetermination(c.client, PARIWAR_B, cid);
      await raise({ client: c.client, cid, pid: PARIWAR_B as never }, 1, { stepId, nomineeVersionId: v!.versionId });
      await enterAppScope(c.client, PID);
      expect(await reasonOf(raise(c, 1, { stepId }))).toBe('step_conflict');
    });

    it('authority is answered BEFORE the claim’s status: a non-trustee and a raiser learn ⛔ that the claim is refused', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      await deny(c.cid, c.mid);
      expect(await reasonOf(review(c, r.investigationId, r.rootVersionId, 'upheld', randomUUID()))).toBe('not_trustee');
      expect(await reasonOf(found(c, r.investigationId, 'took_part', { actorId: RAISER }))).toBe('finder_is_raiser');
      expect(await reasonOf(found(c, r.investigationId))).toBe('claim_not_open');
    });
  });

  describe('PQ1 (b) (ruled A) — "is this the same person?"', () => {
    it('answered by ⛔ the raiser; DIFFERENT ⇒ they stand and can be looked into; SAME ⇒ disqualified, with the event and ⛔ PII', async () => {
      const c = await unconfirmedClaim();
      expect(await reasonOf(answer(c, c.inv, c.one, 'same_person', { actorId: RAISER }))).toBe('answerer_is_raiser');
      expect(await reasonOf(raise(c, 1, { nomineeVersionId: c.one }))).toBe('person_unconfirmed');
      await answer(c, c.inv, c.two, 'different_person');
      expect(await reasonOf(answer(c, c.inv, c.two, 'same_person'))).toBe('nothing_to_answer');
      const s = await answer(c, c.inv, c.one, 'same_person');
      expect(await shares(c.cid)).toEqual([[1, 2, 100]]);
      const [event] = await eventsOf(c.client, c.cid, 'claim.nominee_same_person_recorded');
      expect(event!.payload).toMatchObject({ step_id: s.stepId, finding_id: c.findingId, nominee_version_id: c.one, from_state: 'verifier_review', to_state: 'verifier_review' });
      // They stand in their own right: the honest one can be raised.
      expect((await raise(c, 2)).step).toBe('raised');
    });

    it('⭐ the person added by "same person" has the SAME right to a review — and setting it aside frees them alone', async () => {
      const c = await unconfirmedClaim();
      const trustee = await seedTrustee(c.client);
      await answer(c, c.inv, c.two, 'different_person');
      await answer(c, c.inv, c.one, 'same_person');
      await told(c, c.inv, c.one);
      await asked(c, c.inv, c.one);
      // The District Admin who ANSWERED is out of the review as much as the one who found.
      await c.client.query('RESET ROLE');
      await seedRoleGrant(getTx().tx, PID, { userId: FINDER, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: PID });
      await enterAppScope(c.client, PID);
      expect(await reasonOf(review(c, c.inv, c.one, 'set_aside', FINDER))).toBe('reviewer_had_a_part');
      await review(c, c.inv, c.one, 'set_aside', trustee);
      expect(await shares(c.cid)).toHaveLength(2);
      const [inv] = await death(c.mid);
      expect(inv!.live).toBe(true);
      expect(inv!.people.map((p) => [p.via, p.review])).toEqual([
        ['finding', 'not_told'],
        ['same_person', 'set_aside'],
      ]);
    });

    it('"same person" counts toward the two investigations of ONE person', async () => {
      const c = await unconfirmedClaim();
      const trustee = await seedTrustee(c.client);
      await answer(c, c.inv, c.two, 'different_person');
      await answer(c, c.inv, c.one, 'same_person');
      const finding = (await death(c.mid))[0]!.people[0]!.rootVersionId;
      await told(c, c.inv, finding);
      await asked(c, c.inv, finding);
      await review(c, c.inv, finding, 'set_aside', trustee);
      const two = await raise(c, 1, { nomineeVersionId: c.one });
      await found(c, two.investigationId, 'not_took_part');
      expect(await reasonOf(raise(c, 1, { nomineeVersionId: c.one }))).toBe('nominee_already_raised_twice');
    });
  });

  describe('AC5 — the review (PQ3 (a), ruled A)', () => {
    async function foundOne() {
      const c = await determinedClaim();
      const r = await raise(c);
      await found(c, r.investigationId);
      return { ...c, inv: r.investigationId, root: r.rootVersionId, trustee: await seedTrustee(c.client) };
    }
    const reviewOf = async (mid: string) => (await death(mid))[0]!.people[0]!;

    it('⛔ told ⇒ ⛔ days; told ⇒ 15 days; asked ONCE; a second time is refused', async () => {
      const c = await foundOne();
      expect(await reviewOf(c.mid)).toMatchObject({ review: 'not_told', startedAt: null, endsOn: null });
      expect(await reasonOf(asked(c, c.inv, c.root))).toBe('not_told_yet');
      await told(c, c.inv, c.root);
      expect(await reviewOf(c.mid)).toMatchObject({ review: 'may_ask', endsOn: addCalendarDays(istDateOf(new Date()), 15) });
      expect(await reasonOf(told(c, c.inv, c.root))).toBe('already_told');
      await asked(c, c.inv, c.root);
      expect(await reasonOf(asked(c, c.inv, c.root))).toBe('review_already_asked');
      expect((await reviewOf(c.mid)).review).toBe('asked');
    });

    it('the 15th day still counts; the 16th does ⛔ — by the clock, with ⛔ act', async () => {
      const inside = await foundOne();
      await toldDaysAgo(inside, inside.inv, inside.root, 15);
      expect((await asked(inside, inside.inv, inside.root)).step).toBe('review_asked');
      const over = await foundOne();
      await toldDaysAgo(over, over.inv, over.root, 16);
      expect((await reviewOf(over.mid)).review).toBe('days_over');
      expect(await reasonOf(asked(over, over.inv, over.root))).toBe('review_days_over');
    });

    it('PQ3 (a) (iii) — three failed calls on three DIFFERENT days, the third today, start the days too', async () => {
      const c = await foundOne();
      const today = istDateOf(new Date());
      const notReached = (dates: string[]) =>
        recordNomineeNotReached(c.client, {
          claimCaseId: c.cid, pariwarId: PID, stepId: toStepId(randomUUID()), actorId: HELPLINE, actorDisplay: 'Helpline', actor: 'operator',
          investigationId: c.inv, rootVersionId: c.root, failedCallDates: dates,
        });
      const d = (n: number) => addCalendarDays(today, n);
      // The person was found TODAY, so earlier calls cannot have been about it.
      for (const bad of [[d(-2), d(-1), today], [today, today, today], [d(-1), today], [today, d(1), d(2)], ['2026-02-31', d(-1), today]]) {
        expect(await reasonOf(notReached(bad)), bad.join()).toBe('failed_calls_invalid');
      }
      const earlier = await foundOne();
      // Found five days ago (a raw re-dating of the fixture's own rows, as the table owner, guard off).
      await earlier.client.query('RESET ROLE');
      await earlier.client.query('ALTER TABLE claim_nominee_investigation_steps DISABLE TRIGGER USER');
      await earlier.client.query(`UPDATE claim_nominee_investigation_steps SET acted_at = acted_at - interval '5 days' WHERE deceased_member_id = $1`, [earlier.mid]);
      await earlier.client.query('ALTER TABLE claim_nominee_investigation_steps ENABLE TRIGGER USER');
      await enterAppScope(earlier.client, PID);
      const ok = await recordNomineeNotReached(earlier.client, {
        claimCaseId: earlier.cid, pariwarId: PID, stepId: toStepId(randomUUID()), actorId: HELPLINE, actorDisplay: 'Helpline', actor: 'operator',
        investigationId: earlier.inv, rootVersionId: earlier.root, failedCallDates: [today, d(-2), d(-4)],
      });
      expect(ok.step).toBe('nominee_not_reached');
      expect(await reviewOf(earlier.mid)).toMatchObject({ review: 'may_ask', endsOn: d(15) });
      // Reached later, inside the days: they are told, and the days do ⛔ start again.
      await told(earlier, earlier.inv, earlier.root);
      expect((await reviewOf(earlier.mid)).endsOn).toBe(d(15));
    });

    it('decided by a trustee of THIS Pariwar who had ⛔ part; UPHELD ⇒ the finding stands; only once', async () => {
      const c = await foundOne();
      await told(c, c.inv, c.root);
      expect(await reasonOf(review(c, c.inv, c.root, 'upheld', c.trustee))).toBe('review_not_asked');
      await asked(c, c.inv, c.root);
      expect(await reasonOf(review(c, c.inv, c.root, 'upheld', HELPLINE))).toBe('not_trustee');
      // A Super Admin derives every KEY and holds ⛔ this office.
      await c.client.query('RESET ROLE');
      const sa = await seedRoleGrant(getTx().tx, PID, { role: 'super_admin', scopeDimension: 'global', scopeValue: null });
      await seedRoleGrant(getTx().tx, PID, { userId: RAISER, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: PID });
      await enterAppScope(c.client, PID);
      expect(await reasonOf(review(c, c.inv, c.root, 'upheld', sa))).toBe('not_trustee');
      expect(await reasonOf(review(c, c.inv, c.root, 'upheld', RAISER))).toBe('reviewer_had_a_part');
      await review(c, c.inv, c.root, 'upheld', c.trustee);
      expect(await shares(c.cid)).toEqual([[1, 2, 100]]);
      expect(await reasonOf(review(c, c.inv, c.root, 'set_aside', c.trustee))).toBe('review_already_decided');
    });

    it('SET ASIDE ⇒ the person stands again with their share; the finding row is unchanged; the token is ⛔ the old one', async () => {
      const c = await determinedClaim();
      const before = await declarationOf(c.cid);
      const trustee = await seedTrustee(c.client);
      const r = await raise(c);
      await found(c, r.investigationId);
      const row = async () => (await c.client.query('SELECT * FROM claim_nominee_findings WHERE claim_case_id = $1', [c.cid])).rows;
      const finding = await row();
      await told(c, r.investigationId, r.rootVersionId);
      await asked(c, r.investigationId, r.rootVersionId);
      await review(c, r.investigationId, r.rootVersionId, 'set_aside', trustee);
      const after = await declarationOf(c.cid);
      expect(after.entries).toEqual(before.entries);
      expect(after.token).not.toBe(before.token);
      expect(await row()).toEqual(finding);
      expect(await reasonOf(told(c, r.investigationId, r.rootVersionId))).toBe('not_found_took_part');
    });
  });

  describe('DL16 — every claim of the death', () => {
    it('PQ7 (ruled A): a finding on one claim disqualifies the person on the other', async () => {
      const c = await determinedClaim();
      const b = await secondClaim(c.mid);
      await foundAndOver(c);
      expect(await shares(b)).toEqual([[1, 2, 100]]);
    });

    it('⭐ raised on a claim since REFUSED: still decidable while another claim of the death is open, and ⛔ once none is', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      await deny(c.cid, c.mid);
      expect(await reasonOf(found(c, r.investigationId))).toBe('claim_not_open');
      const b = await secondClaim(c.mid);
      // Acted on from the claim the caller is looking at — B — and recorded on A.
      const f = await found({ ...c, cid: b }, r.investigationId);
      expect(f.recordedOnClaimCaseId).toBe(c.cid);
      expect(await shares(b)).toEqual([[1, 2, 100]]);
    });

    it('⭐ with EVERY claim of the death denied, the person found may still ASK inside their days', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      await found(c, r.investigationId);
      await told(c, r.investigationId, r.rootVersionId);
      await deny(c.cid, c.mid);
      expect((await asked(c, r.investigationId, r.rootVersionId)).step).toBe('review_asked');
    });

    it('⭐ the doubt’s own claim can ⛔ longer say who stands ⇒ "took part" is judged on the claim being acted on', async () => {
      const c = await determinedClaim();
      const r = await raise(c);
      await deny(c.cid, c.mid);
      const b = await secondClaim(c.mid);
      // A fixture: the denied claim's determination no longer stands (a correction since would do this).
      await c.client.query('RESET ROLE');
      await c.client.query("SET LOCAL session_replication_role = 'replica'");
      await c.client.query("UPDATE nominee_determinations SET superseded_at = now(), superseded_reason = 'redetermined' WHERE claim_case_id = $1", [c.cid]);
      await c.client.query("SET LOCAL session_replication_role = 'origin'");
      await enterAppScope(c.client, PID);
      expect((await declarationOf(c.cid)).status).toBe('undetermined');
      const f = await found({ ...c, cid: b }, r.investigationId);
      expect(f).toMatchObject({ step: 'found_took_part', recordedOnClaimCaseId: b });
      expect(await shares(b)).toEqual([[1, 2, 100]]);
    });

    it('⛔ once the claim’s payment is committed (PQ5, ruled A)', async () => {
      const c = await determinedClaim();
      const step = (from: string, to: string, type: string) => emitClaim(c.client, PID, c.cid, c.mid, from, to, type);
      await step('verifier_review', 'verifier_approved', 'claim.verifier_approved');
      await step('verifier_approved', 'state_trustee_freeze', 'claim.state_trustee_frozen');
      await step('state_trustee_freeze', 'state_trustee_approved', 'claim.state_trustee_approved');
      await step('state_trustee_approved', 'approved', 'claim.approved');
      const before = await declarationOf(c.cid);
      expect(await reasonOf(raise(c))).toBe('claim_committed');
      expect(await declarationOf(c.cid)).toEqual(before);
    });
  });

  describe('⭐ Story 6.45 — the "same person?" answer on a REFUSED claim (`2026-12-29-717` B; `2026-12-31-750`)', () => {
    /** `cid` to `approved`, past every vote, by its events. */
    const commit = async (cid: ClaimId, mid: string) => {
      const step = (from: string, to: string, type: string) => emitClaim(getTx().client, PID, cid, mid, from, to, type);
      await step('verifier_review', 'verifier_approved', 'claim.verifier_approved');
      await step('verifier_approved', 'state_trustee_freeze', 'claim.state_trustee_frozen');
      await step('state_trustee_freeze', 'state_trustee_approved', 'claim.state_trustee_approved');
      await step('state_trustee_approved', 'approved', 'claim.approved');
    };
    const decisions = async (cid: ClaimId) =>
      (await getTx().client.query('SELECT decision_id, outcome, superseded_at FROM claim_verifier_decisions WHERE claim_case_id = $1', [cid])).rows;

    it('AC1 / AC4 — every claim refused: BOTH answers are taken; "the same person" changes ⛔ decision, and an appeal then waits for them', async () => {
      const c = await unconfirmedClaim();
      await refuse(c);
      const before = await decisions(c.cid);
      expect(before).toMatchObject([{ outcome: 'denied', superseded_at: null }]);
      expect(await answer(c, c.inv, c.two, 'different_person')).toMatchObject({ step: 'version_different_person', recordedOnClaimCaseId: c.cid, movedBackClaimIds: [], replayed: false });
      expect(await eventsOf(c.client, c.cid, 'claim.nominee_same_person_recorded')).toEqual([]);
      expect(await answer(c, c.inv, c.one, 'same_person')).toMatchObject({ step: 'version_same_person', recordedOnClaimCaseId: c.cid, movedBackClaimIds: [], replayed: false });
      const events = await eventsOf(c.client, c.cid, 'claim.nominee_same_person_recorded');
      expect(events.map((e) => [e.payload['from_state'], e.payload['to_state']])).toEqual([['denied', 'denied']]);
      expect([await stateOf(c.client, c.cid), await decisions(c.cid)]).toEqual(['denied', before]);
      const [inv] = await death(c.mid);
      expect(inv!.people.find((x) => x.rootVersionId === c.one)).toMatchObject({ via: 'same_person', review: 'not_told' });
      // The person first found is out of the way, so what the reopened claim waits for is the one named here.
      await toldDaysAgo(c, c.inv, c.found, 16);
      await openAppeal(c.client, PID, c.cid);
      expect(await readNomineeFindingWait(getTx().tx, PID, c.cid, c.mid as never)).toEqual({ reason: 'nominee_review_period', endsOn: null, waitsOn: null });
    });

    it('AC2 — ⛔ any other act opens: the finding, "told", "not reached", the review decision, a new doubt', async () => {
      const c = await determinedClaim();
      const trustee = await seedTrustee(c.client);
      const one = await raise(c, 1);
      await found(c, one.investigationId);
      const two = await raise(c, 2);
      await told(c, one.investigationId, one.rootVersionId);
      await refuse(c);
      expect(await reasonOf(found(c, two.investigationId))).toBe('claim_not_open');
      expect(await reasonOf(found(c, two.investigationId, 'not_took_part'))).toBe('claim_not_open');
      expect(await reasonOf(told(c, one.investigationId, one.rootVersionId))).toBe('claim_not_open');
      const today = istDateOf(new Date());
      expect(
        await reasonOf(
          recordNomineeNotReached(c.client, {
            claimCaseId: c.cid, pariwarId: PID, stepId: toStepId(randomUUID()), actorId: HELPLINE, actorDisplay: 'Helpline', actor: 'operator',
            investigationId: one.investigationId, rootVersionId: one.rootVersionId, failedCallDates: [today, today, today],
          }),
        ),
      ).toBe('claim_not_open');
      await asked(c, one.investigationId, one.rootVersionId); // inside their days (6.22c), as before
      expect(await reasonOf(review(c, one.investigationId, one.rootVersionId, 'upheld', trustee))).toBe('claim_not_open');
      expect(await reasonOf(raise(c, 2))).toBe('claim_not_in_window');
    });

    it('⭐ AC2 / DL2 — the claim LOOKED AT decides: from a `closed` one ⛔, from the refused one of the same death yes', async () => {
      // Closed by the REAL writer: its review was won on a death already being paid (`-712` Q1 B).
      const closed = await determinedClaim(1);
      const { client, tx } = closed;
      await refuse(closed);
      await claimAt(client, PID, closed.mid, 'approved', { bare: true });
      await openAppeal(client, PID, closed.cid);
      expect((await reverseAtStage1(client, PID, closed.cid)).claimState).toBe('closed');
      const a = await determinedClaim(1, { mid: closed.mid, determine: false });
      await seedNomineeDeclaration(tx, PID, closed.mid, { nominees: [{}], declaredAt: LATER });
      await seedNomineeDetermination(client, PID, a.cid);
      const r = await raise(a);
      await found(a, r.investigationId);
      await earlierEntriesStand(a);
      await refuse(a);
      const first = (await versionsOf(closed.mid)).get('1:1')!;
      const from = (cid: ClaimId) => ({ client, cid });
      expect((await declarationOf(closed.cid)).standing[0]!.unansweredFindingIds).toHaveLength(1); // the control: it IS a question there too
      expect(await reasonOf(answer(from(closed.cid), r.investigationId, first, 'different_person'))).toBe('claim_not_open');
      expect((await answer(from(a.cid), r.investigationId, first, 'different_person')).step).toBe('version_different_person');
    });

    it('⭐ AC2 / DL3 (`-750` Q2 (a) A) — the doubt’s OWN claim is approved ⇒ `claim_committed`, from the refused claim too; the same one refused ⇒ taken', async () => {
      const own = await determinedClaim();
      const f = await foundAndOver(own);
      await seedNomineeDeclaration(getTx().tx, PID, own.mid, { nominees: [{}, {}], declaredAt: LATER });
      const b = await determinedClaim(2, { mid: own.mid }); // the later entries stand here: nobody has said who they are
      await refuse(b);
      const later = (await versionsOf(own.mid)).get('1:2')!;
      await own.client.query('SAVEPOINT own_refused');
      await refuse(own);
      expect((await answer(b, f.investigationId, later, 'different_person')).recordedOnClaimCaseId).toBe(own.cid);
      await own.client.query('ROLLBACK TO SAVEPOINT own_refused');
      await commit(own.cid, own.mid);
      for (const a of ['same_person', 'different_person'] as const) {
        expect(await reasonOf(answer(b, f.investigationId, later, a)), a).toBe('claim_committed');
        expect(await reasonOf(answer(own, f.investigationId, later, a)), `${a}, from the approved one`).toBe('claim_committed');
      }
    });

    it.each(['same_person', 'different_person'] as const)('⭐ AC2 — ANOTHER claim of the death is approved, for nominees ⇒ "%s" is taken, and that claim is ⛔ touched', async (a) => {
      const c = await unconfirmedClaim();
      const paid = await determinedClaim(2, { mid: c.mid }); // the later entries: the person found, and the one beside them
      await toldDaysAgo(c, c.inv, c.found, 16);
      expect(await shares(paid.cid)).toEqual([[1, 2, 100]]);
      await commit(paid.cid, c.mid);
      await refuse(c);
      const before = [await stateOf(c.client, paid.cid), await shares(paid.cid), await eventsOf(c.client, paid.cid)];
      expect((await answer(c, c.inv, c.one, a)).movedBackClaimIds).toEqual([]);
      expect([await stateOf(c.client, paid.cid), await shares(paid.cid), await eventsOf(c.client, paid.cid)]).toEqual(before);
      expect(before[0]).toBe('approved');
      // From the approved claim itself there is ⛔ question to answer, and ⛔ act.
      expect(await reasonOf(answer({ ...c, cid: paid.cid }, c.inv, c.two, a))).toBe('claim_not_open');
    });

    it('F14 — the app’s filing code goes to nobody until EVERYBODY there is told apart, then to the one who can be paid', async () => {
      const c = await unconfirmedClaim();
      await refuse(c);
      const to = () => resolveClaimNomineeRecipient(getTx().tx, PID, c.mid as never);
      expect(await to()).toMatchObject({ kind: 'none' });
      await answer(c, c.inv, c.one, 'same_person');
      expect(await to()).toMatchObject({ kind: 'none' });
      await answer(c, c.inv, c.two, 'different_person');
      expect(await to()).toEqual({ kind: 'survivor', versionId: c.two });
    });

    it('AC3 — the raiser is refused before anything about the claim is said; the same step id replays', async () => {
      const c = await unconfirmedClaim();
      await refuse(c);
      const over = { stepId: toStepId(randomUUID()) };
      expect(await reasonOf(answer(c, c.inv, c.one, 'different_person', { ...over, actorId: RAISER }))).toBe('answerer_is_raiser');
      const first = await answer(c, c.inv, c.one, 'different_person', over);
      expect(await answer(c, c.inv, c.one, 'different_person', over)).toEqual({ ...first, replayed: true });
      expect(await reasonOf(answer(c, c.inv, c.one, 'different_person', { ...over, actorId: RAISER }))).toBe('answerer_is_raiser');
      expect(await reasonOf(answer(c, c.inv, c.one, 'different_person'))).toBe('nothing_to_answer');
    });
  });
});
