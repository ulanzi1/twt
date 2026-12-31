// Story 6.42 — the ANSWER NOTICE's domain half, live DB, per-test ROLLBACK (AC1–AC6; `2026-12-28-699`, `2026-12-29-711`, `2026-12-29-712`).
//
//   · ⭐ AC1 / AC2 — every way a request is answered, through the REAL writers (6.16a's lesson: legs that only append events hid a real fault), and
//     each exclusion beside a control that differs only in the excluded fact;
//   · DL14 — a refusal on suspicion: one skip row, silent for good, also after its reason is revised; its review IS an answer;
//   · DL5 — only an approval is judged again; a refusal or an answered review is begun whatever happened to the claim since;
//   · DL6 / DL7 — who, and the agreement, each successor rule alone;
//   · the row — once per answer, a crashed one always taken up again, the lease, the park, the give-up, the grammar.
// ⚠ A claim driven to a state by raw events is a FIXTURE; the decision under test is always the real writer's.

import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  ANSWER_NOTICE_NO_TARGET_REASONS,
  ANSWER_NOTICE_PARKED_BY,
  ANSWER_NOTICE_RECHECK_REASONS,
  ANSWER_NOTICE_SKIP_REASONS,
  CORRECTION_SEND_LEASE_MS,
  SUSPICION_NOTICE_NAME_DETAILS,
  SUSPICION_NOTICE_PRE_SEND_FAULTS,
  SUSPICION_NOTICE_SEND_CONFIG_DETAILS,
  SUSPICION_NOTICE_SMS_ERROR_CLASSES,
  addSuccessionProof,
  adjudicateClaim,
  answerNoticeDetail,
  approveNoCorrectionNeeded,
  authoriseSuccession,
  beginAnswerNotice,
  castR9Vote,
  commitCycleFreeze,
  decideLapseException,
  expireExhaustedAnswerNotices,
  finaliseAnswerNotice,
  finalizeR9Outcome,
  getEffectiveNomineeDeclaration,
  isAnswerNoticeDetail,
  isCorrectionClaimHeld,
  listStalledAnswerNoticePariwars,
  noteAnswerNoticeTransient,
  openR9VotingSession,
  parkHeldAnswerNotices,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  recordNoCorrectionNeeded,
  recordSuccessionClaim,
  recordSuspicionSkip,
  resolveEscalation,
  reviseDecision,
  selectDueAnswerNotices,
  suspicionNoticeReclaimCutoff,
  voteOnFrozenClaim,
  withdrawSuccession,
  writeClaimContact,
  type AnswerNoticeCursor,
  type DueAnswerNotice,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimId as toClaimId,
  claimLapseExceptionId,
  claimSuccessionClaimId,
  claimSuccessionProofId,
  pariwarId as toPariwarId,
  type ClaimId,
  type CycleFreezeCommitId,
  type PariwarId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClaimContact,
  seedClauseVersion,
  seedContributionAmount,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeDetermination,
  seedNomineeNameCheck,
  seedRoleGrant,
} from '../_helpers.js';
import { DA as CLOSURE_DA, TRUSTEE as CLOSURE_PA, approve as approveClosure, asSuperuser, decline, reachedClaim, request, returnedClaim, superAdmin } from './_correction-closure-fixture.js';
import { DIED, HELPLINE, LATER, answer, declarationOf, determinedClaim, found, foundAndOver, raise, seedTrustee, versionsOf } from './_nominee-finding-fixtures.js';
import { claimAt, emitClaim } from './_one-payment-fixtures.js';
import { appealAtStage, openAppeal, panelDecides, refusedClaim, reverseAtStage1, seedAppealPanel, stage3, stateOf, toStage2 } from './_suspicion-refusal-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const PA = 'a6a6a6a6-0000-4000-8000-000000000642';
const DA = 'd6d6d6d6-0000-4000-8000-000000000642';
const T1 = 'f6f6f6f6-0000-4000-8000-000000000642';
const PANEL = ['b6b6b6b6-0000-4000-8000-000000064211', 'b6b6b6b6-0000-4000-8000-000000064212'];
const R9_CLAUSE = 'niy.special-death.r9';
const A = toPariwarId(PARIWAR_A);

/** `fn` as the superuser (the sweep's BYPASSRLS pool), then back under the Pariwar's app scope. */
async function asSweep<T>(client: Client, pid: string, fn: () => Promise<T>): Promise<T> {
  await client.query('RESET ROLE');
  try {
    return await fn();
  } finally {
    await enterAppScope(client, pid);
  }
}

/** Every due answer of `pid`, all pages, as the sweep reads them. */
async function allDue(client: Client, pid: string, limit = 1000): Promise<DueAnswerNotice[]> {
  return asSweep(client, pid, async () => {
    const out: DueAnswerNotice[] = [];
    let after: AnswerNoticeCursor | null = null;
    for (;;) {
      const page: readonly DueAnswerNotice[] = await selectDueAnswerNotices(client, { after, limit, allow: [pid] });
      out.push(...page);
      if (page.length < limit) return out;
      const last = page.at(-1)!;
      after = { claimCaseId: last.claimCaseId, answerEventVersion: last.answerEventVersion };
    }
  });
}

const versionsOfType = async (client: Client, cid: string, type: string): Promise<number[]> =>
  (await client.query<{ v: string }>('SELECT event_version::text AS v FROM events_log WHERE stream_id = $1 AND event_type = $2 ORDER BY event_version', [cid, type])).rows.map((r) => Number(r.v));

/** The claim's due answers as `type`, or `type!suspicion` — what a family would be told of, in order. */
async function dueTypes(client: Client, pid: string, cid: string): Promise<string[]> {
  const out: string[] = [];
  for (const d of (await allDue(client, pid)).filter((x) => x.claimCaseId === cid)) {
    const { rows } = await client.query<{ t: string }>('SELECT event_type AS t FROM events_log WHERE stream_id = $1 AND event_version = $2', [cid, d.answerEventVersion]);
    out.push(`${rows[0]!.t.replace('claim.', '')}${d.suspicion ? '!suspicion' : ''}`);
  }
  return out;
}

/** The claiming transaction, as the child runs it (app role, the Pariwar's scope). */
const begin = (client: Client, pid: PariwarId, cid: ClaimId, v: number, opts: { jobId?: string; now?: Date } = {}) =>
  beginAnswerNotice(client, { pariwarId: pid, claimCaseId: cid, answerEventVersion: v, jobId: opts.jobId ?? 'job-1', now: opts.now ?? new Date() });

const rowsOf = async (client: Client, cid: string) =>
  (
    await client.query<{ v: string; outcome: string; detail: string | null; first_detail: string | null; attempt_count: number; claimed_by_job: string | null }>(
      `SELECT answer_event_version::text AS v, outcome, detail, first_detail, attempt_count, claimed_by_job FROM claim_answer_notices WHERE claim_case_id = $1 ORDER BY answer_event_version`,
      [cid],
    )
  ).rows;

/** A crash-left row: claimed by a dead job, `claimedAt` past the lease unless told otherwise. */
const crashed = (client: Client, pid: string, cid: string, v: number, o: { claimedAt?: Date; agingSince?: Date; job?: string; parkedAt?: Date } = {}) =>
  asSweep(client, pid, () =>
    client.query(
      `INSERT INTO claim_answer_notices (pariwar_id, claim_case_id, answer_event_version, outcome, claimed_at, claimed_by_job, detail, aging_since, parked_at)
       VALUES ($1, $2, $3, 'attempting', $4, $5, 'api_unavailable:timeout', $6, $7)`,
      [pid, cid, v, o.claimedAt ?? new Date(Date.now() - CORRECTION_SEND_LEASE_MS - 1000), o.job ?? 'dead-job', o.agingSince ?? new Date(), o.parkedAt ?? null],
    ),
  );

const vote = (client: Client, pid: PariwarId, cid: ClaimId, outcome: 'approved' | 'denied' = 'approved') =>
  voteOnFrozenClaim(client, {
    claimCaseId: cid,
    pariwarId: pid,
    outcome,
    reasonCode: outcome === 'approved' ? null : 'standing_not_met',
    rationaleCiphertext: outcome === 'approved' ? null : 'enc:v1:why',
    actorId: PA,
    actorDisplay: 'Pariwar Admin',
    actor: 'trustee',
  });

/** A claim complete for every approval gate, at `state`. */
async function ready(client: Client, state: 'verifier_review' | 'verifier_approved', mid: string = randomUUID()): Promise<{ cid: ClaimId; mid: string }> {
  await enterAppScope(client, PARIWAR_A);
  const cid = toClaimId(randomUUID());
  await driveClaimTo(client, PARIWAR_A, cid, mid, state);
  await seedNomineeNameCheck(client, PARIWAR_A, cid);
  return { cid, mid };
}

const adjudicate = (client: Client, cid: ClaimId, outcome: 'approved' | 'denied', reasonCode: string) =>
  adjudicateClaim(client, {
    claimCaseId: cid,
    pariwarId: A,
    outcome,
    reasonCode: reasonCode as never,
    rationaleCiphertext: outcome === 'denied' ? 'enc:v1:why' : null,
    actorId: DA,
    actorDisplay: 'District Admin',
    actor: 'operator',
  });

/** A refused claim (an ordinary reason) with a complete contact record. */
async function refused(client: Client, reason: 'other' | 'post_death_nominee_change' = 'other', opts: { contact?: boolean; ground?: boolean } = {}) {
  await enterAppScope(client, PARIWAR_A);
  const mid = randomUUID();
  if (opts.ground !== true) await seedNomineeDeclaration(getTx().tx, PARIWAR_A, mid);
  const cid = await refusedClaim(client, PARIWAR_A, mid, { reason, ...(opts.ground ? { ground: true } : {}) });
  if (opts.contact !== false) await seedClaimContact(client, PARIWAR_A, cid);
  const [v] = await versionsOfType(client, cid, 'claim.verifier_denied');
  return { cid, mid, v: v! };
}

/** An approved claim (the REAL vote) with a complete contact record. */
async function approved(client: Client) {
  const c = await ready(client, 'verifier_approved');
  await vote(client, A, c.cid);
  const [v] = await versionsOfType(client, c.cid, 'claim.state_trustee_approved');
  return { ...c, v: v! };
}

describe.skipIf(!hasDatabase)('Story 6.42 — the answer notice (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  describe('⭐ AC1 / AC2 — the first decision, through the REAL writers', () => {
    it('the District Admin refuses ⇒ an answer; the District Admin approves ⇒ ⛔ one (an in-between step)', async () => {
      const { client } = getTx();
      const no = await ready(client, 'verifier_review');
      await adjudicate(client, no.cid, 'denied', 'concealment_flag_uphold');
      expect(await dueTypes(client, A, no.cid)).toEqual(['verifier_denied']);
      const yes = await ready(client, 'verifier_review');
      await adjudicate(client, yes.cid, 'approved', 'r5_d_natural_death');
      expect(await stateOf(client, yes.cid)).toBe('verifier_approved');
      expect(await dueTypes(client, A, yes.cid)).toEqual([]);
    });

    it('a trustee settles an escalation: refused ⇒ an answer; approved ⇒ ⛔ one', async () => {
      const { client, tx } = getTx();
      for (const [outcome, expected] of [
        ['denied', ['verifier_denied']],
        ['approved', []],
      ] as const) {
        const { cid } = await ready(client, 'verifier_review');
        await tx.insert(schema.claimVerifierDecisions).values({
          claimCaseId: cid, pariwarId: A, outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: null, actorId: DA, actorDisplay: 'District Admin',
        });
        await resolveEscalation(client, {
          claimCaseId: cid, pariwarId: A, outcome, reasonCode: outcome === 'denied' ? 'standing_not_met' : null, rationaleCiphertext: outcome === 'denied' ? 'enc:v1:why' : null,
          actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee',
        });
        expect(await dueTypes(client, A, cid), outcome).toEqual(expected);
      }
    });

    it('the final vote ⇒ an answer either way; the cycle commit after it ⇒ ⛔ a second one', async () => {
      const { client } = getTx();
      const no = await ready(client, 'verifier_approved');
      await vote(client, A, no.cid, 'denied');
      expect(await dueTypes(client, A, no.cid)).toEqual(['state_trustee_denied']);
      const yes = await approved(client);
      expect(await dueTypes(client, A, yes.cid)).toEqual(['state_trustee_approved']);
      await seedContributionAmount(client, PARIWAR_A);
      const commit = await commitCycleFreeze(client, { pariwarId: A, commitId: randomUUID() as CycleFreezeCommitId, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
      expect(commit.committedClaimIds).toContain(yes.cid);
      expect(await versionsOfType(client, yes.cid, 'claim.approved')).toHaveLength(1);
      expect(await dueTypes(client, A, yes.cid)).toEqual(['state_trustee_approved']);
      // …and the text still goes: `approved` is a finally approved state.
      expect(await begin(client, A, yes.cid, yes.v)).toMatchObject({ kind: 'begun' });
    });

    describe('the R9 panel — `claim.r9_outcome` is its ONLY event', () => {
      async function panel(client: Client, cid: ClaimId, choice: 'approve' | 'deny') {
        const { tx } = getTx();
        await tx.insert(schema.claimStateTrusteeDecisions).values({
          claimCaseId: cid, pariwarId: A, phase: 'routing', outcome: 'routed_to_r9', reasonCode: 'r9_special_case', rationaleCiphertext: null, actorId: PA, actorDisplay: 'Pariwar Admin',
        });
        await openR9VotingSession(client, { claimCaseId: cid, pariwarId: A, clauseId: R9_CLAUSE, panelActorIds: PANEL, actorId: PA, actorDisplay: 'Pariwar Admin', actor: 'trustee' });
        for (const actorId of PANEL) {
          await castR9Vote(client, { claimCaseId: cid, pariwarId: A, vote: choice, rationaleCiphertext: prepareR9VoteCiphertext('enc:v1:x'), actorId, actorDisplay: 'Panelist', actor: 'trustee' });
        }
        return finalizeR9Outcome(client, { claimCaseId: cid, pariwarId: A, actorId: PANEL[0]!, actorDisplay: 'Panelist', actor: 'trustee' });
      }
      async function office(client: Client) {
        const { tx } = getTx();
        await client.query('RESET ROLE');
        await seedClauseVersion(tx, A, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
        for (const userId of PANEL) await seedRoleGrant(tx, A, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: A });
      }

      it.each(['approve', 'deny'] as const)('it answers a claim ⛔ yet approved (%s) ⇒ an answer', async (choice) => {
        const { client } = getTx();
        await office(client);
        const { cid } = await ready(client, 'verifier_approved');
        await panel(client, cid, choice);
        expect(await stateOf(client, cid)).toBe(choice === 'approve' ? 'state_trustee_approved' : 'denied');
        expect(await dueTypes(client, A, cid)).toEqual(['r9_outcome']);
      });

      it('⭐ DL15 — it approves a claim ALREADY approved ⇒ ⛔ a new answer, and the first one still stands; it refuses one ⇒ a new answer, and the first is overtaken', async () => {
        const { client } = getTx();
        await office(client);
        const same = await approved(client);
        await panel(client, same.cid, 'approve');
        expect(await versionsOfType(client, same.cid, 'claim.r9_outcome')).toHaveLength(1);
        expect(await dueTypes(client, A, same.cid)).toEqual(['state_trustee_approved']);
        expect(await begin(client, A, same.cid, same.v)).toMatchObject({ kind: 'begun' });
        const turned = await approved(client);
        await panel(client, turned.cid, 'deny');
        expect(await dueTypes(client, A, turned.cid)).toEqual(['state_trustee_approved', 'r9_outcome']);
        expect(await begin(client, A, turned.cid, turned.v)).toEqual({ kind: 'skipped', detail: 'skipped:approval_withdrawn' });
      });
    });

    describe('the bank-detail correction', () => {
      const escalated = async (client: Client) => {
        const c = await reachedClaim(client, getTx().tx);
        await request(client, c);
        await decline(client, c);
        return c;
      };

      it('⭐ a CLOSURE — by the Pariwar Admin, by the Super Admin — is ⛔ an answer (it has its own text); the Super Admin’s refusal and approval ARE', async () => {
        const { client, tx } = getTx();
        await enterAppScope(client, PARIWAR_A);
        const closed = await reachedClaim(client, tx);
        await request(client, closed);
        await approveClosure(client, closed);
        expect(await versionsOfType(client, closed.cid, 'claim.state_trustee_denied')).toHaveLength(1);
        expect(await dueTypes(client, A, closed.cid)).toEqual([]);

        const bySa = await escalated(client);
        await superAdmin(client, bySa, 'close', 'family_silent_after_reached');
        expect(await versionsOfType(client, bySa.cid, 'claim.state_trustee_denied')).toHaveLength(1);
        expect(await dueTypes(client, A, bySa.cid)).toEqual([]);

        // The control: the SAME event type from the SAME office, but a refusal.
        const no = await escalated(client);
        await superAdmin(client, no, 'refuse', 'claim_not_payable');
        expect(await dueTypes(client, A, no.cid)).toEqual(['state_trustee_denied']);
        const yes = await escalated(client);
        await superAdmin(client, yes, 'approve', 'details_verified');
        expect(await dueTypes(client, A, yes.cid)).toEqual(['state_trustee_approved']);
      });

      it('"no correction was needed", approved ⇒ an answer', async () => {
        const { client } = getTx();
        await enterAppScope(client, PARIWAR_A);
        const c = await returnedClaim(client, { mustAct: 'family' });
        await recordNoCorrectionNeeded(client, {
          pariwarId: A, claimCaseId: c.cid, actorId: CLOSURE_DA, actorDisplay: 'DA', now: c.day(3),
          markNoteCiphertext: 'enc:v1:m', noteCiphertext: 'enc:v1:n', setByRole: 'district_admin', hold: isCorrectionClaimHeld,
        });
        await asSuperuser(client, () => client.query(`UPDATE claim_correction_no_correction_records SET recorded_at = recorded_at - interval '1 minute' WHERE claim_case_id = $1`, [c.cid]));
        await seedNomineeNameCheck(client, PARIWAR_A, c.cid, { reuseAccounts: true });
        await approveNoCorrectionNeeded(client, { pariwarId: A, claimCaseId: c.cid, actorId: CLOSURE_PA, actorDisplay: 'PA', now: c.day(4), decisionRationaleCiphertext: 'enc:v1:x' });
        expect(await dueTypes(client, A, c.cid)).toEqual(['state_trustee_approved']);
      });
    });
  });

  describe('⭐ AC1 / AC2 — the review, through the REAL writers', () => {
    it('stage 1: reversed ⇒ ONE answer (⛔ a second for `claim.reversed` beside it); passed on ⇒ ⛔ one', async () => {
      const { client } = getTx();
      const won = await refused(client);
      await openAppeal(client, A, won.cid);
      expect(await dueTypes(client, A, won.cid)).toEqual(['verifier_denied']);
      await reverseAtStage1(client, A, won.cid);
      expect(await versionsOfType(client, won.cid, 'claim.reversed')).toHaveLength(1);
      expect(await dueTypes(client, A, won.cid)).toEqual(['verifier_denied', 'appeal_stage1_reviewed']);
      const on = await refused(client);
      await openAppeal(client, A, on.cid);
      await toStage2(client, A, on.cid);
      expect(await versionsOfType(client, on.cid, 'claim.appeal_stage1_reviewed')).toHaveLength(1);
      expect(await dueTypes(client, A, on.cid)).toEqual(['verifier_denied']);
    });

    it('stage 2: the panel reverses ⇒ an answer; passes it on ⇒ ⛔ one; stage 3: reversed or upheld ⇒ an answer', async () => {
      const { client } = getTx();
      const panel = await seedAppealPanel(client, PARIWAR_A);
      const two = await refused(client);
      await appealAtStage(client, A, two.cid, 2, panel);
      await panelDecides(client, A, two.cid, panel, 'reverse');
      expect(await dueTypes(client, A, two.cid)).toEqual(['verifier_denied', 'appeal_stage2_reviewed']);
      for (const decision of ['reversed', 'upheld'] as const) {
        const three = await refused(client);
        await appealAtStage(client, A, three.cid, 3, panel);
        expect(await versionsOfType(client, three.cid, 'claim.appeal_stage2_reviewed')).toHaveLength(1);
        expect(await dueTypes(client, A, three.cid)).toEqual(['verifier_denied']);
        await stage3(client, A, three.cid, decision);
        expect(await dueTypes(client, A, three.cid), decision).toEqual(['verifier_denied', 'appeal_stage3_reviewed']);
      }
    });

    it('⭐ F5 — a trustee’s decision on a lapse: `check_again` writes the SAME event as a win and is ⛔ an answer; allowed and refused ARE', async () => {
      const { client, tx } = getTx();
      await client.query('RESET ROLE');
      await seedRoleGrant(tx, A, { userId: T1, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: A });
      for (const [decision, expected] of [
        ['check_again', ['verifier_denied']],
        ['allowed', ['verifier_denied', 'appeal_stage1_reviewed']],
        ['refused', ['verifier_denied', 'appeal_stage1_reviewed']],
      ] as const) {
        await enterAppScope(client, PARIWAR_A);
        const cid = toClaimId(randomUUID());
        const mid = randomUUID();
        await driveClaimTo(client, A, cid, mid, 'verifier_review');
        await seedNomineeNameCheck(client, A, cid, { membershipCheck: 'skip', inspection: 'completed' });
        const checkId = await seedMembershipCheck(tx, {
          pariwarId: A, claimCaseId: cid, deceasedMemberId: mid, reviewId: await seedAcceptedDeathCertificate(client, { pariwarId: A, claimCaseId: cid }),
          lapseOutcome: 'lapsed_within_90_days', graceExpiredEventId: randomUUID(),
        });
        await adjudicate(client, cid, 'denied', 'lapsed_before_death');
        await openAppeal(client, A, cid);
        await decideLapseException(client, {
          exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: cid, pariwarId: A, membershipCheckId: checkId, decision,
          reasonCode: decision === 'allowed' ? 'hospital_stay' : null, reasonsCiphertext: 'enc:v1:r', proofCiphertext: decision === 'allowed' ? 'enc:v1:p' : null,
          familyContact: decision === 'check_again' ? null : 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true,
          appealRationaleCiphertext: prepareAppealCiphertext('enc:v1:a'), actorId: T1, actorDisplay: 'Trustee One', actor: 'trustee',
        });
        expect(await versionsOfType(client, cid, 'claim.appeal_stage1_reviewed'), decision).toHaveLength(1);
        expect(await dueTypes(client, A, cid), decision).toEqual(expected);
      }
    });

    it('AC3 — refused, reversed, approved ⇒ THREE answers, each with its own row', async () => {
      const { client } = getTx();
      const { cid } = await ready(client, 'verifier_review');
      await adjudicate(client, cid, 'denied', 'concealment_flag_uphold');
      await openAppeal(client, A, cid);
      await reverseAtStage1(client, A, cid);
      await vote(client, A, cid);
      const due = (await allDue(client, A)).filter((d) => d.claimCaseId === cid);
      expect(await dueTypes(client, A, cid)).toEqual(['verifier_denied', 'appeal_stage1_reviewed', 'state_trustee_approved']);
      for (const d of due) expect(await begin(client, A, cid, d.answerEventVersion)).toMatchObject({ kind: 'begun', attemptCount: 1 });
      expect(await rowsOf(client, cid)).toHaveLength(3);
    });
  });

  describe('⭐ DL14 — a refusal on suspicion', () => {
    it('it is due and FLAGGED; the sweep’s skip row ends it for good, also after its reason is revised; the control is an ordinary refusal', async () => {
      const { client } = getTx();
      const s = await refused(client, 'post_death_nominee_change', { ground: true });
      expect(await dueTypes(client, A, s.cid)).toEqual(['verifier_denied!suspicion']);
      const skip = { pariwarId: A, claimCaseId: s.cid, answerEventVersion: s.v };
      expect(await recordSuspicionSkip(client, skip)).toBe('recorded');
      expect(await recordSuspicionSkip(client, skip)).toBe('already_recorded');
      expect(await rowsOf(client, s.cid)).toMatchObject([{ v: String(s.v), outcome: 'skipped_superseded', detail: 'skipped:suspicion_refusal', attempt_count: 1 }]);
      await reviseDecision(client, { claimCaseId: s.cid, pariwarId: A, outcome: 'denied', reasonCode: 'other', rationaleCiphertext: 'enc:v1:r', actorId: DA, actorDisplay: 'District Admin', actor: 'operator' });
      expect(await dueTypes(client, A, s.cid)).toEqual([]);
      expect(await begin(client, A, s.cid, s.v)).toEqual({ kind: 'already_final' });

      const plain = await refused(client);
      expect(await dueTypes(client, A, plain.cid)).toEqual(['verifier_denied']);
      expect(await recordSuspicionSkip(client, { ...skip, claimCaseId: plain.cid, answerEventVersion: plain.v })).toBe('not_suspicion');
      expect(await rowsOf(client, plain.cid)).toEqual([]);
    });

    it('a child that meets one records the SAME skip row; its review won ⇒ the review IS an answer and the old refusal stays silent', async () => {
      const { client } = getTx();
      const s = await refused(client, 'post_death_nominee_change');
      expect(await begin(client, A, s.cid, s.v)).toEqual({ kind: 'skipped', detail: 'skipped:suspicion_refusal' });
      await openAppeal(client, A, s.cid);
      await reverseAtStage1(client, A, s.cid);
      expect(await dueTypes(client, A, s.cid)).toEqual(['appeal_stage1_reviewed']);
      const [review] = await versionsOfType(client, s.cid, 'claim.appeal_stage1_reviewed');
      expect(await begin(client, A, s.cid, review!)).toMatchObject({ kind: 'begun' });
    });

    it('⭐ F7 — won BEFORE any sweep saw it: the refusal is still flagged (⛔ the "standing" predicate, which has turned false)', async () => {
      const { client } = getTx();
      const s = await refused(client, 'post_death_nominee_change');
      await openAppeal(client, A, s.cid);
      await reverseAtStage1(client, A, s.cid);
      expect(await dueTypes(client, A, s.cid)).toEqual(['verifier_denied!suspicion', 'appeal_stage1_reviewed']);
    });
  });

  describe('⭐ DL5 — only an approval is judged again', () => {
    it('an approved claim CLOSED before the text ⇒ `skipped:claim_closed`; a REFUSED one closed before it ⇒ begun', async () => {
      const { client } = getTx();
      const yes = await approved(client);
      const close = (c: { cid: ClaimId; mid: string }, from: string) =>
        emitClaim(client, A, c.cid, c.mid, from, 'closed', 'claim.closed', { trigger: 'death_already_finally_approved', held_by_claim_case_id: randomUUID(), deceased_member_id: c.mid });
      await close(yes, 'state_trustee_approved');
      expect(await dueTypes(client, A, yes.cid)).toEqual(['state_trustee_approved']);
      expect(await begin(client, A, yes.cid, yes.v)).toEqual({ kind: 'skipped', detail: 'skipped:claim_closed' });
      expect(await rowsOf(client, yes.cid)).toMatchObject([{ outcome: 'skipped_superseded', detail: 'skipped:claim_closed' }]);
      expect(await dueTypes(client, A, yes.cid)).toEqual([]);

      const no = await refused(client);
      await close(no, 'denied');
      expect(await stateOf(client, no.cid)).toBe('closed');
      expect(await begin(client, A, no.cid, no.v)).toMatchObject({ kind: 'begun' });
    });

    it('⭐ the claim’s STATE alone is enough: moved back by an event whose payload does ⛔ say so ⇒ `skipped:approval_withdrawn`', async () => {
      const { client } = getTx();
      const yes = await approved(client);
      await emitClaim(client, A, yes.cid, yes.mid, 'verifier_approved', 'verifier_approved', 'claim.nominee_same_person_recorded', {
        step_id: randomUUID(), finding_id: randomUUID(), nominee_version_id: randomUUID(), recorded_on_claim_case_id: yes.cid,
      }, DA);
      expect(await stateOf(client, yes.cid)).toBe('verifier_approved');
      expect(await begin(client, A, yes.cid, yes.v)).toEqual({ kind: 'skipped', detail: 'skipped:approval_withdrawn' });
    });

    it('⭐ `-712` Q1 B — a review won on a death already being paid, and closed in the SAME act ⇒ begun', async () => {
      const { client, tx } = getTx();
      await enterAppScope(client, PARIWAR_A);
      const mid = randomUUID();
      await seedNomineeDeclaration(tx, A, mid);
      await claimAt(client, A, mid, 'approved', { bare: true });
      const cid = await refusedClaim(client, A, mid, { reason: 'other' });
      await seedClaimContact(client, A, cid);
      await openAppeal(client, A, cid);
      expect((await reverseAtStage1(client, A, cid)).claimState).toBe('closed');
      expect(await dueTypes(client, A, cid)).toEqual(['verifier_denied', 'appeal_stage1_reviewed']);
      const [review] = await versionsOfType(client, cid, 'claim.appeal_stage1_reviewed');
      expect(await begin(client, A, cid, review!)).toMatchObject({ kind: 'begun' });
    });

    it('an answer that is ⛔ one ⇒ `not_due`, ⛔ row', async () => {
      const { client } = getTx();
      const { cid } = await ready(client, 'verifier_approved');
      const [v] = await versionsOfType(client, cid, 'claim.verifier_approved');
      expect(await begin(client, A, cid, v!)).toEqual({ kind: 'not_due' });
      expect(await begin(client, A, cid, 9_999)).toEqual({ kind: 'not_due' });
      expect(await rowsOf(client, cid)).toEqual([]);
    });
  });

  describe('⭐ DL6 — a payment on proof of succession (the REAL writers of 6.22c)', () => {
    const crypto = { encrypt: async (p: string) => `enc:v1:${p}`, decrypt: async (c: string) => c.replace('enc:v1:', '') };

    async function nobodyLeft(client: Client) {
      const { tx } = getTx();
      const pid = toPariwarId(randomUUID());
      await enterAppScope(client, pid);
      const mid = randomUUID();
      await seedNomineeDeclaration(tx, pid, mid);
      const cid = toClaimId(randomUUID());
      await driveClaimTo(client, pid, cid, mid, 'verifier_approved');
      await seedNomineeNameCheck(client, pid, cid);
      const trustee = await seedTrustee(client, pid);
      await foundAndOver({ client, pid, cid, mid, trustee } as never);
      return { client, pid, cid, mid, trustee };
    }
    type Ctx = Awaited<ReturnType<typeof nobodyLeft>>;
    const act = (c: Ctx, actorId: string) => ({ claimCaseId: c.cid, pariwarId: c.pid, actorId, actorDisplay: 'Staff', actor: 'operator' as const });
    async function authorised(c: Ctx, name: string, mobile: string): Promise<string> {
      const id = claimSuccessionClaimId(randomUUID());
      await recordSuccessionClaim(c.client, {
        ...act(c, HELPLINE), successionClaimId: id, nameCiphertext: `enc:v1:${name}`, mobileCiphertext: `enc:v1:${mobile}`, addressCiphertext: 'enc:v1:Gaya',
        relationship: 'daughter', noteCiphertext: null, confirmedNotAPersonFound: true,
      } as never);
      await addSuccessionProof(c.client, {
        ...act(c, HELPLINE), successionClaimId: id, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: 'enc:v1:key', contentType: 'application/pdf', sizeBytes: 10,
      } as never);
      await authoriseSuccession(c.client, { ...act(c, c.trustee), successionClaimId: id, noteCiphertext: 'enc:v1:seen' } as never);
      return id;
    }
    const record = (c: Ctx, id: string, name: string, mobile: string) => {
      const db = bindScopedDb(c.client);
      return writeClaimContact(db, {
        surface: 'helpline', pariwarId: c.pid, claimCaseId: c.cid, actorId: HELPLINE, locale: 'en', rows: [], agreed: true, crypto,
        claimantBlock: { name, mobile, address: 'Gaya', successionClaimId: id },
        recordAgreement: async (deceased: string) =>
          (
            await db
              .insert(schema.consentRecords)
              .values({ subjectId: deceased as never, pariwarId: c.pid, consentType: 'claim_contact_agreement', consentArtifactRef: c.cid, grantedViaActor: 'staff_assisted', consentPayload: {}, grantedAt: new Date() })
              .returning({ id: schema.consentRecords.consentId })
          )[0]!.id,
      } as never);
    };
    const check = (c: Ctx) => seedNomineeNameCheck(c.client, c.pid, c.cid, { reuseAccounts: true, contact: 'skip' });

    it('⭐ rule (a) — a successor authorised but ⛔ recorded yet: the old claimant gets ⛔ text; recorded ⇒ `-712` Q2 A, the successor’s own number', async () => {
      const { client } = getTx();
      const c = await nobodyLeft(client);
      // The claimant on file is ⛔ a nominee, so `-715` says nothing of them: rule (a) alone must stop the text.
      await client.query(
        `UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'enc:v1:n', claimant_mobile_ciphertext = 'enc:v1:former', claimant_address_ciphertext = 'enc:v1:a' WHERE claim_case_id = $1`,
        [c.cid],
      );
      await authorised(c, 'Meena', '+919800000001');
      await vote(client, c.pid, c.cid, 'denied');
      const [v] = await versionsOfType(client, c.cid, 'claim.state_trustee_denied');
      await client.query('SAVEPOINT before');
      expect(await begin(client, c.pid, c.cid, v!)).toEqual({ kind: 'no_target', detail: 'no_target:claimant_not_authorised' });
      await client.query('ROLLBACK TO SAVEPOINT before');
      // The helpline has no write window on a refused claim: record the successor before the refusal, on a second claim.
      const d = await nobodyLeft(client);
      const two = await authorised(d, 'Ravi', '+919800000002');
      await check(d);
      await record(d, two, 'Ravi', '+919800000002');
      await vote(client, d.pid, d.cid);
      const [w] = await versionsOfType(client, d.cid, 'claim.state_trustee_approved');
      expect(await begin(client, d.pid, d.cid, w!)).toMatchObject({ kind: 'begun', recipient: { source: 'claim_contact', mobileCiphertext: 'enc:v1:+919800000002', versionId: null } });
      // A REFUSAL too reaches the recorded successor, ⛔ only an approval.
      const e = await nobodyLeft(client);
      const three = await authorised(e, 'Sita', '+919800000003');
      await check(e);
      await record(e, three, 'Sita', '+919800000003');
      await vote(client, e.pid, e.cid, 'denied');
      const [x] = await versionsOfType(client, e.cid, 'claim.state_trustee_denied');
      expect(await begin(client, e.pid, e.cid, x!)).toMatchObject({ kind: 'begun', recipient: { source: 'claim_contact', mobileCiphertext: 'enc:v1:+919800000003', versionId: null } });
    });

    it('⭐ rule (b), DL5 and AC3 — the yes TAKEN BACK after the vote: the first approval ⇒ skipped; a new successor approved ⇒ ONE text, to them', async () => {
      const { client } = getTx();
      const c = await nobodyLeft(client);
      const one = await authorised(c, 'Meena', '+919800000001');
      await check(c);
      await record(c, one, 'Meena', '+919800000001');
      await vote(client, c.pid, c.cid);
      const back = await withdrawSuccession(client, { ...act(c, c.trustee), successionClaimId: one, noteCiphertext: 'enc:v1:back' } as never);
      expect(back.movedBackClaimIds).toEqual([c.cid]);
      const [first] = await versionsOfType(client, c.cid, 'claim.state_trustee_approved');
      expect(await dueTypes(client, c.pid, c.cid)).toEqual(['state_trustee_approved']);
      await client.query('SAVEPOINT taken_back');
      expect(await begin(client, c.pid, c.cid, first!)).toEqual({ kind: 'skipped', detail: 'skipped:approval_withdrawn' });
      await client.query('ROLLBACK TO SAVEPOINT taken_back');
      // Refused now, with the withdrawn successor still on the record: ⛔ them (rule (b): nobody is authorised, the block is a successor's).
      await client.query('SAVEPOINT refused_now');
      await vote(client, c.pid, c.cid, 'denied');
      expect((await getEffectiveNomineeDeclaration(bindScopedDb(client), c.pid, c.cid)).successionClaimId).toBeNull();
      const [no] = await versionsOfType(client, c.cid, 'claim.state_trustee_denied');
      expect(await begin(client, c.pid, c.cid, no!)).toEqual({ kind: 'no_target', detail: 'no_target:claimant_not_authorised' });
      await client.query('ROLLBACK TO SAVEPOINT refused_now');

      const two = await authorised(c, 'Ravi', '+919800000002');
      await check(c);
      await record(c, two, 'Ravi', '+919800000002');
      await vote(client, c.pid, c.cid);
      const versions = await versionsOfType(client, c.cid, 'claim.state_trustee_approved');
      expect(versions).toHaveLength(2);
      // The claim IS finally approved now: only "a later answer" tells the first one apart.
      expect(await begin(client, c.pid, c.cid, versions[0]!)).toEqual({ kind: 'skipped', detail: 'skipped:approval_withdrawn' });
      expect(await begin(client, c.pid, c.cid, versions[1]!)).toMatchObject({ kind: 'begun', recipient: { mobileCiphertext: 'enc:v1:+919800000002' } });
    });
  });

  describe('⭐ `-716` — ⛔ text to a person found to have taken part; one not yet cleared WAITS', () => {
    const notSent = { kind: 'no_target', detail: 'no_target:claimant_not_authorised' };
    const refusedBy = async (client: Client, cid: ClaimId): Promise<number> => {
      // The REAL District Admin's refusal: a finding holds up approvals, ⛔ this.
      await adjudicate(client, cid, 'denied', 'concealment_flag_uphold');
      const [v] = await versionsOfType(client, cid, 'claim.verifier_denied');
      return v!;
    };

    it('⭐ the nominee who filed is FOUND ⇒ ⛔ text; the OTHER nominee is found, the filer is ⛔ ⇒ begun (the control)', async () => {
      for (const [rank, expected] of [
        [1, notSent],
        [2, { kind: 'begun' }],
      ] as const) {
        const c = await determinedClaim();
        await seedClaimContact(c.client, PARIWAR_A, c.cid); // the claimant is the rank-1 entry
        await foundAndOver(c, rank);
        const v = await refusedBy(c.client, c.cid);
        expect(await begin(c.client, A, c.cid, v), `found rank ${rank}`).toMatchObject(expected);
      }
    });

    it('⭐ Q2 B — the nominee who filed is ⛔ yet told apart ⇒ WAITS, ⛔ row, still due; answered "a different person" ⇒ begun; "the same" ⇒ never', async () => {
      const c = await determinedClaim(2, { determine: false });
      await seedClaimContact(c.client, PARIWAR_A, c.cid); // the claimant is the FIRST rank-1 entry
      await seedNomineeDeclaration(getTx().tx, PARIWAR_A, c.mid, { nominees: [{}, {}], declaredAt: LATER });
      await seedNomineeDetermination(c.client, PARIWAR_A, c.cid);
      const r = await raise(c);
      await found(c, r.investigationId);
      const v = await versionsOf(c.mid);
      await seedNomineeDetermination(c.client, PARIWAR_A, c.cid, {
        certificateDate: DIED,
        marks: [...v].map(([k, id]) => ({ versionId: id, mark: k.endsWith(':1') ? ('stands' as const) : ('discarded' as const) })),
      });
      expect((await declarationOf(c.cid)).status).toBe('person_unconfirmed');
      const ver = await refusedBy(c.client, c.cid);
      expect(await begin(c.client, A, c.cid, ver)).toEqual({ kind: 'waiting' });
      expect(await rowsOf(c.client, c.cid)).toEqual([]);
      expect(await dueTypes(c.client, A, c.cid)).toEqual(['verifier_denied']);
      // ⭐ Story 6.45 (`2026-12-29-717` B; it was the recorded limit of `-716`): staff can say so on the refused request itself, with ⛔ appeal.
      for (const [said, expected] of [['different_person', { kind: 'begun' }], ['same_person', notSent]] as const) {
        await c.client.query('SAVEPOINT refused_only');
        await answer(c, r.investigationId, v.get('1:1')!, said);
        expect(await stateOf(c.client, c.cid), said).toBe('denied');
        expect(await begin(c.client, A, c.cid, ver), said).toMatchObject(expected);
        await c.client.query('ROLLBACK TO SAVEPOINT refused_only');
      }
      // …and, as before, while a review of the request is open.
      await openAppeal(c.client, A, c.cid);
      await c.client.query('SAVEPOINT reviewing');
      await answer(c, r.investigationId, v.get('1:1')!, 'different_person');
      expect(await begin(c.client, A, c.cid, ver)).toMatchObject({ kind: 'begun' });
      await c.client.query('ROLLBACK TO SAVEPOINT reviewing');
      await answer(c, r.investigationId, v.get('1:1')!, 'same_person');
      expect(await begin(c.client, A, c.cid, ver)).toEqual(notSent);
    });

    it('⭐ with a finding standing, an entry NOBODY has cleared waits: a re-declared entry on a claim with ⛔ determination; a claimed row is PARKED, ⛔ given up', async () => {
      const c = await determinedClaim(1);
      await seedNomineeDeclaration(getTx().tx, PARIWAR_A, c.mid, { nominees: [{}], declaredAt: LATER });
      const other = await determinedClaim(1, { mid: c.mid, determine: false });
      await seedClaimContact(other.client, PARIWAR_A, other.cid); // recorded on the LATER entry
      await other.client.query('SAVEPOINT no_finding');
      expect(await begin(other.client, A, other.cid, await refusedBy(other.client, other.cid))).toMatchObject({ kind: 'begun' });
      await other.client.query('ROLLBACK TO SAVEPOINT no_finding');
      await foundAndOver(c, 1); // names the FIRST entry, ⛔ the later one
      const v = await refusedBy(other.client, other.cid);
      expect(await begin(other.client, A, other.cid, v)).toEqual({ kind: 'waiting' });
      expect(await rowsOf(other.client, other.cid)).toEqual([]);
      // A send claimed a day ago: it waits PARKED, so it does ⛔ age, and the give-up leaves it however long it waits.
      const now = new Date();
      const yesterday = new Date(now.getTime() - 86_400_000);
      await crashed(other.client, A, other.cid, v, { agingSince: yesterday, claimedAt: yesterday });
      expect(await begin(other.client, A, other.cid, v, { jobId: 'job-2', now })).toEqual({ kind: 'waiting' });
      expect(await rowsOf(other.client, other.cid)).toMatchObject([{ outcome: 'attempting', claimed_by_job: ANSWER_NOTICE_PARKED_BY }]);
      // Days later it is asked again and still waits: `parked_at` must ⛔ move, or the row would age day by day and be given up.
      expect(await begin(other.client, A, other.cid, v, { jobId: 'job-3', now: new Date(now.getTime() + 5 * 86_400_000) })).toEqual({ kind: 'waiting' });
      const later = new Date(now.getTime() + 10 * 86_400_000);
      await asSweep(other.client, A, async () => {
        expect(await expireExhaustedAnswerNotices(other.client, { cutoff: suspicionNoticeReclaimCutoff(later), now: later, pariwars: [A] })).not.toContain(other.cid);
      });
    });

    it('⭐ a CORRECTED entry is the same person: of the one found ⇒ ⛔ text; of the one cleared ⇒ begun', async () => {
      for (const [rank, expected] of [
        [1, notSent],
        [2, { kind: 'begun' }],
      ] as const) {
        const c = await determinedClaim();
        await seedClaimContact(c.client, PARIWAR_A, c.cid);
        const { rows } = await c.client.query<{ v: string }>('SELECT claimant_nominee_version_id AS v FROM claim_contacts WHERE claim_case_id = $1', [c.cid]);
        await foundAndOver(c, rank);
        const [entry] = await getTx().tx.select().from(schema.memberNomineeVersions).where(eq(schema.memberNomineeVersions.versionId, rows[0]!.v as never));
        const [corrected] = await getTx()
          .tx.insert(schema.memberNomineeVersions)
          .values({
            memberId: entry!.memberId, pariwarId: A, rank: entry!.rank, versionNo: entry!.versionNo + 1, declarationId: randomUUID(), kind: 'declared', source: 'correction',
            nameCiphertext: 'enc:v1:corrected-name', relationship: entry!.relationship, mobileCiphertext: 'enc:v1:corrected-mobile', addressCiphertext: null,
            splitPct: entry!.splitPct, recordedAt: new Date(), effectiveAt: entry!.effectiveAt, correctsVersionId: entry!.versionId,
          })
          .returning();
        await c.client.query('UPDATE claim_contacts SET claimant_nominee_version_id = $2 WHERE claim_case_id = $1', [c.cid, corrected!.versionId]);
        expect(await begin(c.client, A, c.cid, await refusedBy(c.client, c.cid)), `found rank ${rank}`).toMatchObject(expected);
      }
    });

    it('⭐ a crashed row whose claimant is found SINCE ends `error` / `recheck_claimant_not_authorised`', async () => {
      const c = await determinedClaim();
      await seedClaimContact(c.client, PARIWAR_A, c.cid);
      const v = await refusedBy(c.client, c.cid);
      await crashed(c.client, A, c.cid, v);
      // A finding cannot be raised on a refused claim: it is raised on ANOTHER claim of the same death, and read by death.
      const other = await determinedClaim(2, { mid: c.mid });
      await foundAndOver(other, 1);
      expect(await begin(c.client, A, c.cid, v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_claimant_not_authorised' });
    });
  });

  describe('⭐ AC5 / AC6 / AC9 — who, the agreement, the language', () => {
    it('a nominee who filed ⇒ the number on their entry, in the record’s language; their entry CORRECTED ⇒ the chain’s head; two claims of one death each reach only their own', async () => {
      const { client, tx } = getTx();
      const c = await refused(client);
      const { rows: stored } = await client.query<{ v: string }>('SELECT claimant_nominee_version_id AS v FROM claim_contacts WHERE claim_case_id = $1', [c.cid]);
      expect(stored[0]!.v).not.toBeNull();
      await client.query('SAVEPOINT uncorrected');
      expect(await begin(client, A, c.cid, c.v)).toMatchObject({ kind: 'begun', locale: 'hi', recipient: { versionId: stored[0]!.v, source: 'member_nominee', mobileCiphertext: 'enc:v1:nominee-mobile-1' } });
      await client.query('ROLLBACK TO SAVEPOINT uncorrected');
      const [entry] = await tx.select().from(schema.memberNomineeVersions).where(eq(schema.memberNomineeVersions.versionId, stored[0]!.v as never));
      const [corrected] = await tx
        .insert(schema.memberNomineeVersions)
        .values({
          memberId: entry!.memberId, pariwarId: A, rank: entry!.rank, versionNo: entry!.versionNo + 1, declarationId: randomUUID(), kind: 'declared', source: 'correction',
          nameCiphertext: 'enc:v1:corrected-name', relationship: entry!.relationship, mobileCiphertext: 'enc:v1:corrected-mobile', addressCiphertext: null,
          splitPct: entry!.splitPct, recordedAt: new Date(), effectiveAt: entry!.effectiveAt, correctsVersionId: entry!.versionId,
        })
        .returning();
      expect(await begin(client, A, c.cid, c.v)).toMatchObject({ kind: 'begun', recipient: { versionId: corrected!.versionId, mobileCiphertext: 'enc:v1:corrected-mobile' } });

      // A second claim of the SAME death, filed by somebody who is ⛔ a nominee, in English.
      const other = await refusedClaim(client, A, c.mid, { reason: 'other' });
      await seedClaimContact(client, A, other);
      await client.query(
        `UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'enc:v1:n', claimant_mobile_ciphertext = 'enc:v1:other', claimant_address_ciphertext = 'enc:v1:a', contact_locale = 'en' WHERE claim_case_id = $1`,
        [other],
      );
      const [v] = await versionsOfType(client, other, 'claim.verifier_denied');
      expect(await begin(client, A, other, v!)).toMatchObject({ kind: 'begun', locale: 'en', recipient: { versionId: null, source: 'claim_contact', mobileCiphertext: 'enc:v1:other' } });
    });

    it('⛔ contact record ⇒ `no_target:no_contact_record`', async () => {
      const { client } = getTx();
      const c = await refused(client, 'other', { contact: false });
      expect(await begin(client, A, c.cid, c.v)).toEqual({ kind: 'no_target', detail: 'no_target:no_contact_record' });
      expect(await rowsOf(client, c.cid)).toMatchObject([{ outcome: 'no_target', detail: 'no_target:no_contact_record' }]);
    });

    it('⭐ DL7 — revoked ⇒ ⛔ text; live but given by an EARLIER claimant ⇒ ⛔ text; live and theirs ⇒ begun (the control)', async () => {
      const { client } = getTx();
      const revoked = await refused(client);
      await asSweep(client, A, () =>
        client.query(`UPDATE consent_records SET revoked_at = now() WHERE consent_id = (SELECT agreement_consent_id FROM claim_contacts WHERE claim_case_id = $1)`, [revoked.cid]),
      );
      expect(await begin(client, A, revoked.cid, revoked.v)).toEqual({ kind: 'no_target', detail: 'no_target:agreement_not_live' });
      const swapped = await refused(client);
      await client.query('SAVEPOINT covered');
      expect(await begin(client, A, swapped.cid, swapped.v)).toMatchObject({ kind: 'begun' });
      await client.query('ROLLBACK TO SAVEPOINT covered');
      await client.query('UPDATE claim_contacts SET claimant_generation = claimant_generation + 1 WHERE claim_case_id = $1', [swapped.cid]);
      expect(await begin(client, A, swapped.cid, swapped.v)).toEqual({ kind: 'no_target', detail: 'no_target:agreement_not_live' });
    });
  });

  describe('⭐ AC3 / AC4 — the row', () => {
    it('begun once: a second child within the lease ⇒ `held_by_other`; the SAME job retries at once; finished ⇒ `already_final` and ⛔ due', async () => {
      const { client, tx } = getTx();
      const c = await refused(client);
      const first = await begin(client, A, c.cid, c.v);
      if (first.kind !== 'begun') throw new Error(first.kind);
      expect(await begin(client, A, c.cid, c.v, { jobId: 'job-2' })).toEqual({ kind: 'held_by_other' });
      expect(await noteAnswerNoticeTransient(tx, { pariwarId: A, noticeId: first.noticeId, jobId: 'job-1', detail: 'api_unavailable:timeout' })).toBe(true);
      expect(await begin(client, A, c.cid, c.v)).toMatchObject({ kind: 'begun', noticeId: first.noticeId, attemptCount: 2 });
      expect(await finaliseAnswerNotice(tx, { pariwarId: A, noticeId: first.noticeId, jobId: 'job-2', outcome: 'accepted' })).toBe(false);
      expect(await finaliseAnswerNotice(tx, { pariwarId: A, noticeId: first.noticeId, jobId: 'job-1', outcome: 'accepted', providerMessageId: 'm-1', recipientNumberHash: 'h' })).toBe(true);
      expect(await rowsOf(client, c.cid)).toMatchObject([{ outcome: 'accepted', detail: null, first_detail: 'api_unavailable:timeout', attempt_count: 2 }]);
      expect(await begin(client, A, c.cid, c.v)).toEqual({ kind: 'already_final' });
      expect(await dueTypes(client, A, c.cid)).toEqual([]);
    });

    it('⭐ a row another job is SENDING is left alone, also when the re-check would now fail (⛔ ended `error` under its feet)', async () => {
      const { client } = getTx();
      const c = await refused(client);
      expect(await begin(client, A, c.cid, c.v)).toMatchObject({ kind: 'begun' });
      await client.query('UPDATE claim_contacts SET claimant_generation = claimant_generation + 1 WHERE claim_case_id = $1', [c.cid]);
      expect(await begin(client, A, c.cid, c.v, { jobId: 'job-2' })).toEqual({ kind: 'held_by_other' });
      expect(await rowsOf(client, c.cid)).toMatchObject([{ outcome: 'attempting', claimed_by_job: 'job-1' }]);
    });

    it('⭐ a crashed row is ALWAYS due again — also when its event is ⛔ an answer — and another job takes it only past the lease', async () => {
      const { client } = getTx();
      const c = await refused(client);
      const now = new Date();
      await crashed(client, A, c.cid, c.v, { claimedAt: new Date(now.getTime() - CORRECTION_SEND_LEASE_MS) });
      expect((await allDue(client, A)).find((d) => d.claimCaseId === c.cid)).toMatchObject({ answerEventVersion: c.v, hasAttemptingRow: true });
      expect(await begin(client, A, c.cid, c.v, { jobId: 'job-2', now })).toEqual({ kind: 'held_by_other' });
      expect(await begin(client, A, c.cid, c.v, { jobId: 'job-2', now: new Date(now.getTime() + 1) })).toMatchObject({ kind: 'begun', attemptCount: 2 });
      const { cid } = await ready(client, 'verifier_approved');
      const [v] = await versionsOfType(client, cid, 'claim.verifier_approved');
      await crashed(client, A, cid, v!);
      expect((await allDue(client, A)).filter((d) => d.claimCaseId === cid)).toMatchObject([{ answerEventVersion: v, hasAttemptingRow: true }]);
      expect(await begin(client, A, cid, v!, { jobId: 'job-2' })).toEqual({ kind: 'expired', detail: 'exhausted:recheck_not_an_answer' });
      expect(await rowsOf(client, cid)).toMatchObject([{ outcome: 'error', detail: 'exhausted:recheck_not_an_answer', first_detail: 'api_unavailable:timeout' }]);
    });

    it('⭐ AC4 — a crashed row whose answer, agreement, record or claimant has changed ends `error`, ⛔ `skipped_superseded` / `no_target`', async () => {
      const { client } = getTx();
      const closed = await approved(client);
      await crashed(client, A, closed.cid, closed.v);
      await emitClaim(client, A, closed.cid, closed.mid, 'state_trustee_approved', 'closed', 'claim.closed', { trigger: 'death_already_finally_approved', held_by_claim_case_id: randomUUID(), deceased_member_id: closed.mid });
      expect(await begin(client, A, closed.cid, closed.v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_claim_closed' });
      const suspicion = await refused(client, 'post_death_nominee_change');
      await crashed(client, A, suspicion.cid, suspicion.v);
      expect(await begin(client, A, suspicion.cid, suspicion.v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_not_an_answer' });
      const noRecord = await refused(client, 'other', { contact: false });
      await crashed(client, A, noRecord.cid, noRecord.v);
      expect(await begin(client, A, noRecord.cid, noRecord.v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_no_contact_record' });
      const swapped = await refused(client);
      await crashed(client, A, swapped.cid, swapped.v);
      await client.query('UPDATE claim_contacts SET claimant_generation = claimant_generation + 1 WHERE claim_case_id = $1', [swapped.cid]);
      expect(await begin(client, A, swapped.cid, swapped.v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_agreement_not_live' });
      const back = await approved(client);
      await crashed(client, A, back.cid, back.v);
      await emitClaim(client, A, back.cid, back.mid, 'verifier_approved', 'verifier_approved', 'claim.nominee_same_person_recorded', {
        step_id: randomUUID(), finding_id: randomUUID(), nominee_version_id: randomUUID(), recorded_on_claim_case_id: back.cid,
      }, DA);
      expect(await begin(client, A, back.cid, back.v)).toEqual({ kind: 'expired', detail: 'exhausted:recheck_approval_withdrawn' });
      for (const c of [closed, suspicion, noRecord, swapped, back]) expect((await rowsOf(client, c.cid))[0]!.outcome).toBe('error');
    });

    it('⭐ the cursor is the PAIR: a page edge between two answers of ONE claim skips neither', async () => {
      const { client } = getTx();
      const c = await refused(client);
      await openAppeal(client, A, c.cid);
      await reverseAtStage1(client, A, c.cid);
      const whole = (await allDue(client, A)).map((d) => `${d.claimCaseId}:${String(d.answerEventVersion)}`);
      expect(whole.filter((x) => x.startsWith(c.cid))).toHaveLength(2);
      expect((await allDue(client, A, 1)).map((d) => `${d.claimCaseId}:${String(d.answerEventVersion)}`)).toEqual(whole);
    });

    it('⭐ held ⇒ parked, ⛔ given up; un-held ⇒ given up after three IST days of un-parked time; the re-claim credits the parked time', async () => {
      const { client } = getTx();
      const now = new Date();
      const old = new Date(now.getTime() - 5 * 86_400_000);
      const c = await refused(client);
      await crashed(client, A, c.cid, c.v, { agingSince: old, claimedAt: old });
      const d = await refused(client);
      await crashed(client, A, d.cid, d.v, { agingSince: old, claimedAt: old, job: ANSWER_NOTICE_PARKED_BY, parkedAt: new Date(old.getTime() + 3_600_000) });
      await asSweep(client, A, async () => {
        expect(await listStalledAnswerNoticePariwars(client, { now, allow: [A] })).toEqual([A]);
        const give = (pariwars: PariwarId[]) => expireExhaustedAnswerNotices(client, { cutoff: suspicionNoticeReclaimCutoff(now), now, pariwars });
        expect(await give([])).toEqual([]);
        // d has sat parked for all but an hour of its five days: ⛔ given up.
        expect(await give([A])).toEqual([c.cid]);
        expect(await parkHeldAnswerNotices(client, { now, held: [] })).toEqual([]);
      });
      expect(await rowsOf(client, c.cid)).toMatchObject([{ outcome: 'error', detail: 'exhausted:attempting_three_days', first_detail: 'api_unavailable:timeout' }]);
      expect(await begin(client, A, d.cid, d.v, { jobId: 'job-9', now })).toMatchObject({ kind: 'begun', attemptCount: 2 });
      const { rows } = await client.query<{ aging: Date; parked_at: Date | null }>('SELECT aging_since AS aging, parked_at FROM claim_answer_notices WHERE claim_case_id = $1', [d.cid]);
      expect(rows[0]!.parked_at).toBeNull();
      expect(now.getTime() - rows[0]!.aging.getTime()).toBeLessThan(2 * 3_600_000);
      const e = await refused(client);
      await crashed(client, A, e.cid, e.v);
      await asSweep(client, A, async () => {
        expect(await parkHeldAnswerNotices(client, { now, held: [A] })).toEqual([e.cid]);
        expect(await parkHeldAnswerNotices(client, { now, held: [A] })).toEqual([]);
      });
      expect((await rowsOf(client, e.cid))[0]).toMatchObject({ outcome: 'attempting', claimed_by_job: ANSWER_NOTICE_PARKED_BY });
    });
  });

  it('⭐ park and give-up leave alone a row a live job holds, and every Pariwar ⛔ named', async () => {
    const { client, tx } = getTx();
    const now = new Date();
    const old = new Date(now.getTime() - 5 * 86_400_000);
    const stale = await refused(client);
    await crashed(client, A, stale.cid, stale.v, { agingSince: old, claimedAt: old });
    // Old enough to give up, but claimed NOW: a child is sending it.
    const live = await refused(client);
    await crashed(client, A, live.cid, live.v, { agingSince: old, claimedAt: now });
    const B = toPariwarId(randomUUID());
    await enterAppScope(client, B);
    const mid = randomUUID();
    await seedNomineeDeclaration(tx, B, mid);
    const bCid = await refusedClaim(client, B, mid, { reason: 'other' });
    const [bv] = await versionsOfType(client, bCid, 'claim.verifier_denied');
    await crashed(client, B, bCid, bv!, { agingSince: old, claimedAt: old });
    await asSweep(client, B, async () => {
      await client.query('SAVEPOINT park');
      expect(await parkHeldAnswerNotices(client, { now, held: [A] })).toEqual([stale.cid]);
      await client.query('ROLLBACK TO SAVEPOINT park');
      expect(await expireExhaustedAnswerNotices(client, { cutoff: suspicionNoticeReclaimCutoff(now), now, pariwars: [A] })).toEqual([stale.cid]);
    });
    expect(await rowsOf(client, bCid)).toMatchObject([{ outcome: 'attempting', claimed_by_job: 'dead-job' }]);
    await enterAppScope(client, PARIWAR_A);
    expect(await rowsOf(client, live.cid)).toMatchObject([{ outcome: 'attempting', claimed_by_job: 'dead-job' }]);
  });

  it('⭐ the `detail` grammar: every value the builder makes passes, and a writer refuses anything else BEFORE its statement', async () => {
    const { tx } = getTx();
    const all = [
      ...ANSWER_NOTICE_SKIP_REASONS.map((reason) => answerNoticeDetail({ kind: 'skipped', reason })),
      ...ANSWER_NOTICE_NO_TARGET_REASONS.map((reason) => answerNoticeDetail({ kind: 'no_target', reason })),
      ...ANSWER_NOTICE_RECHECK_REASONS.map((reason) => answerNoticeDetail({ kind: 'recheck', reason })),
      ...SUSPICION_NOTICE_NAME_DETAILS.map((reason) => answerNoticeDetail({ kind: 'name', reason })),
      ...SUSPICION_NOTICE_PRE_SEND_FAULTS.map((fault) => answerNoticeDetail({ kind: 'pre_send', fault })),
      ...SUSPICION_NOTICE_SEND_CONFIG_DETAILS.map((detail) => answerNoticeDetail({ kind: 'send', detail })),
      ...SUSPICION_NOTICE_SMS_ERROR_CLASSES.map((c) => answerNoticeDetail({ kind: 'send', detail: `${c}:9876543210` })),
      answerNoticeDetail({ kind: 'exhausted_three_days' }),
    ];
    for (const d of all) expect(isAnswerNoticeDetail(d), d).toBe(true);
    for (const bad of ['', 'skipped:', 'not_standing', 'exhausted:recheck_not_standing', 'invalid_number:9876543210', 'unknown:a b']) expect(isAnswerNoticeDetail(bad), bad).toBe(false);
    await expect(finaliseAnswerNotice(tx, { pariwarId: A, noticeId: randomUUID(), jobId: 'j', outcome: 'error', detail: 'Message rejected 9876543210' })).rejects.toThrow(/grammar/);
  });
});
