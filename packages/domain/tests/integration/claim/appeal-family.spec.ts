// Story 6.43, Tasks 1 and 2 (AC4, AC5, AC7, AC8, AC10, AC11, AC16, AC17) — who may open what a family sent, who takes a paper in, what a voter sees after a won review.
// Live DB, per-test ROLLBACK, in app scope, each test in its OWN Pariwar, through the REAL writers (⛔ events only).
//
// ⚠ ONE transaction ⇒ ONE `now()`: a "no" cast AFTER a won review would carry the review's own instant. `later()` moves such rows on, as a second day would.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  APPEAL_FAMILY_MAX_PER_CHANNEL,
  AppealFamilyRefusedError,
  type AppealFamilyRefusalReason,
  type FamilyReaderKeys,
  type FamilySeen,
  addAppealPaper,
  addAppealStatement,
  adjudicateClaim,
  cancelR9VotingSession,
  castAppealVote,
  castR9Vote,
  closeClaimOnFraudFinding,
  darkenAppealPaper,
  decideAppealStage3,
  decideEscalatedClosure,
  decideLapseException,
  escalateClaim,
  escalateStaffCase,
  familyAccess,
  familyMarkOf,
  finalizeAppealOutcome,
  finalizeR9Outcome,
  getAppealPaper,
  getClaimCase,
  hasRefusedBefore,
  initiateAppeal,
  listAppealFamily,
  listPaperReceivers,
  mayVoteAfterWonAppeal,
  noCorrectionHold,
  openAppealPanel,
  openR9VotingSession,
  precheckAppealStatement,
  prepareAppealCiphertext,
  prepareR9VoteCiphertext,
  projectClaimState,
  readFamilyAccessFacts,
  readFamilyMarks,
  readLastVisit,
  readMemberFamilyState,
  readRefusalReviewed,
  readRefusalUnderAppeal,
  recordAppealPaperOriginalDeleted,
  resolveEscalation,
  returnToDistrictAdmin,
  reviewAppealStage1,
  reviseDecision,
  routeToR9,
  selectAppealPaperOriginalsWaiting,
  stepClaimBackAfterFinalVote,
  voteOnFrozenClaim,
  writeCorrectionMark,
} from '../../../src/claim/index.js';
import { addCalendarDays } from '../../../src/cycle-calendar/holiday-resolver.js';
import {
  type ClaimAppealPaperId,
  type ClaimId,
  type ClaimNomineeFindingId,
  type PariwarId,
  claimAppealPaperId,
  claimAppealStatementId,
  claimId as toClaimId,
  claimLapseExceptionId,
  pariwarId as toPariwarId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  driveClaimTo,
  enterAppScope,
  seedAcceptedDeathCertificate,
  seedClauseVersion,
  seedGroundInspection,
  seedMembershipCheck,
  seedNomineeDeclaration,
  seedNomineeNameCheck,
  seedRoleGrant,
} from '../_helpers.js';
import { SA, tenAmIst } from './_correction-closure-fixture.js';

const id = (tail: string) => `d1d1d1d1-0000-4000-8000-00000643${tail}`;
const DA = id('0001'); // refuses at the district
const DA2 = id('0002');
const PA = id('0003');
const PA2 = id('0004');
const PA3 = id('0005');
const TRUSTEE = id('0006');
const FAMILY = id('0007');
const TRUSTEE2 = id('0008');
const SUPER = id('0009');
const R9_CLAUSE = 'niy.special-death.r9';

type Client = ReturnType<typeof getTx>['client'];
type Tx = ReturnType<typeof getTx>['tx'];
interface Office { readonly client: Client; readonly tx: Tx; readonly pid: PariwarId }
interface Ctx extends Office { readonly cid: ClaimId; readonly mid: string }

/** What each person holds, as the API's gate would answer for a claim in Patna. */
const KEYS: Record<string, FamilyReaderKeys> = {
  district: { review: true, vote: false, final: false, finalVote: false },
  pariwar: { review: false, vote: true, final: true, finalVote: true },
  all: { review: true, vote: true, final: true, finalVote: true },
  none: { review: false, vote: false, final: false, finalVote: false },
};
const PEOPLE: Record<string, [string, FamilyReaderKeys]> = {
  da: [DA, KEYS['district']!], da2: [DA2, KEYS['district']!], pa: [PA, KEYS['pariwar']!], pa2: [PA2, KEYS['pariwar']!], pa3: [PA3, KEYS['pariwar']!],
  trustee: [TRUSTEE, KEYS['none']!], trustee2: [TRUSTEE2, KEYS['none']!], super: [SUPER, KEYS['all']!],
};

describe.skipIf(!hasDatabase)('Story 6.43 — what a family sends with its review', { timeout: 60000 }, () => {
  setupLiveDb();

  async function office(opts: { switchedOn?: boolean } = {}): Promise<Office> {
    const { client, tx } = getTx();
    const pid = toPariwarId(randomUUID());
    await client.query('RESET ROLE');
    await seedClauseVersion(tx, pid, { clauseId: R9_CLAUSE, payload: { rule_code: 'R9', voting_required: true, majority_required: true, on_pass: 'route_r9_voting' } });
    for (const userId of [PA, PA2, PA3]) await seedRoleGrant(tx, pid, { userId, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid });
    for (const userId of [TRUSTEE, TRUSTEE2]) await seedRoleGrant(tx, pid, { userId, role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid });
    if (opts.switchedOn !== false) await client.query(`INSERT INTO pariwar_appeal_config (pariwar_id, legal_review_status) VALUES ($1, 'cleared')`, [pid]);
    await enterAppScope(client, pid);
    return { client, tx, pid };
  }
  async function claimIn(at: Office, state: 'verifier_review' | 'verifier_approved' = 'verifier_review', lapse: 'not_lapsed' | 'lapsed_within_90_days' = 'not_lapsed', inspection: 'completed' | 'skip' = 'completed'): Promise<Ctx> {
    const cid = toClaimId(randomUUID());
    const mid = randomUUID();
    await at.client.query('RESET ROLE');
    await at.client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 0)`, [mid, at.pid]);
    await at.client.query('INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)', [mid, at.pid, 'Patna']);
    await enterAppScope(at.client, at.pid);
    await driveClaimTo(at.client, at.pid, cid, mid, state);
    const c = { ...at, cid, mid };
    await seedNomineeNameCheck(c.client, c.pid, c.cid, { membershipCheck: 'skip', inspection });
    await membership(c, lapse);
    return c;
  }
  async function membership(c: Ctx, lapse: 'not_lapsed' | 'lapsed_within_90_days'): Promise<void> {
    await c.client.query(`UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [c.cid]);
    await seedMembershipCheck(c.tx, {
      pariwarId: c.pid, claimCaseId: c.cid, deceasedMemberId: c.mid, lapseOutcome: lapse, ...(lapse === 'not_lapsed' ? {} : { graceExpiredEventId: randomUUID() }),
      reviewId: await seedAcceptedDeathCertificate(c.client, { pariwarId: c.pid, claimCaseId: c.cid }),
    });
  }

  const who = (c: Ctx) => ({ claimCaseId: c.cid, pariwarId: c.pid });
  const name = (actorId: string) => ({ actorId, actorDisplay: `Name ${actorId.slice(-4)}` });
  const trustee = (actorId: string) => ({ ...name(actorId), actor: 'trustee' }) as const;
  const deny = (c: Ctx, actorId = DA, reasonCode = 'concealment_flag_uphold') =>
    adjudicateClaim(c.client, { ...who(c), ...name(actorId), outcome: 'denied', reasonCode: reasonCode as never, rationaleCiphertext: 'enc:v1:da', actor: 'operator' });
  const vote = (c: Ctx, outcome: 'approved' | 'denied', actorId = PA) =>
    voteOnFrozenClaim(c.client, { ...who(c), ...trustee(actorId), outcome, reasonCode: outcome === 'denied' ? 'documents_insufficient' : null, rationaleCiphertext: outcome === 'denied' ? `enc:v1:pa:${actorId.slice(-4)}` : null });
  const castR9 = (c: Ctx, actorId: string, v: 'approve' | 'deny', note = 'enc:v1:r9') =>
    castR9Vote(c.client, { ...who(c), ...trustee(actorId), vote: v, rationaleCiphertext: prepareR9VoteCiphertext(`${note}:${actorId.slice(-4)}`), warningReasonCode: null });
  async function openR9(c: Ctx, panel: string[]) {
    await routeToR9(c.client, { ...who(c), ...trustee(PA), reasonCode: 'r9_special_case', rationaleCiphertext: null });
    await openR9VotingSession(c.client, { ...who(c), ...trustee(PA), clauseId: R9_CLAUSE, panelActorIds: panel });
  }
  const closeR9 = (c: Ctx, by: string) => finalizeR9Outcome(c.client, { ...who(c), ...trustee(by) });
  const appeal = (c: Ctx) => initiateAppeal(c.client, { ...who(c), initiatedByActor: FAMILY, initiatedOnBehalf: false, actor: 'member' });
  const stage1 = (c: Ctx, decision: 'reversed' | 'advance', actorId = DA2) =>
    reviewAppealStage1(c.client, {
      ...who(c), decision, dispositionCategory: decision === 'reversed' ? 'procedural_correction' : null, rationaleCiphertext: prepareAppealCiphertext('enc:v1:s1'),
      reviewerActorId: actorId, reviewerDisplay: `Name ${actorId.slice(-4)}`, actor: 'operator',
    });
  const openPanel = (c: Ctx, panelActorIds = [PA, PA2]) => openAppealPanel(c.client, { ...who(c), ...trustee(PA), panelActorIds });
  async function losePanel(c: Ctx) {
    for (const p of [PA, PA2]) await castAppealVote(c.client, { ...who(c), ...trustee(p), vote: 'deny', rationaleCiphertext: prepareAppealCiphertext('enc:v1:v') });
    await finalizeAppealOutcome(c.client, { ...who(c), ...trustee(PA), rationaleCiphertext: prepareAppealCiphertext('enc:v1:s2'), dispositionCategory: null });
  }
  const stage3 = (c: Ctx, decision: 'reversed' | 'upheld', actorId = PA3, familySeen?: FamilySeen) =>
    decideAppealStage3(c.client, {
      ...who(c), decision, dispositionCategory: decision === 'reversed' ? 'procedural_correction' : null, rationaleCiphertext: prepareAppealCiphertext('enc:v1:s3'),
      reviewerActorId: actorId, reviewerDisplay: `Name ${actorId.slice(-4)}`, actor: 'trustee', ...(familySeen ? { familySeen } : {}),
    });
  const checkId = async (c: Ctx) => (await c.client.query<{ id: string }>('SELECT check_id AS id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL', [c.cid])).rows[0]!.id;
  const decideLapse = async (c: Ctx, decision: 'allowed' | 'refused' | 'check_again', actorId = TRUSTEE, familySeen?: FamilySeen) =>
    decideLapseException(c.client, {
      ...who(c), ...trustee(actorId), exceptionId: claimLapseExceptionId(randomUUID()), membershipCheckId: await checkId(c), decision,
      reasonCode: decision === 'allowed' ? 'hospital_stay' : null, reasonsCiphertext: 'enc:v1:reasons', proofCiphertext: decision === 'allowed' ? 'enc:v1:proof' : null,
      familyContact: decision === 'check_again' ? null : 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true, appealRationaleCiphertext: prepareAppealCiphertext('enc:v1:see'),
      ...(familySeen ? { familySeen } : {}),
    });
  const undoApproval = async (c: Ctx) => {
    const row = (await getClaimCase(c.tx, c.pid, c.cid))!;
    return stepClaimBackAfterFinalVote(c.client, {
      pariwarId: c.pid, row, ...trustee(PA), eventType: 'claim.succession_authorisation_withdrawn', trigger: 'succession_authorisation_withdrawn',
      ids: { succession_claim_id: randomUUID(), recorded_on_claim_case_id: c.cid },
    });
  };
  /** The decisions of `actorId` still standing were made on a later day than the review. */
  async function later(c: Ctx, actorId: string) {
    await c.client.query('RESET ROLE');
    await c.client.query(`UPDATE claim_state_trustee_decisions SET decided_at = decided_at + interval '1 day' WHERE claim_case_id = $1 AND actor_id = $2 AND superseded_at IS NULL`, [c.cid, actorId]);
    await enterAppScope(c.client, c.pid);
  }

  /** Refused on suspicion of a change after the death (`-239`): what a later claim inherits a visit from. */
  async function emitDenied(c: Ctx) {
    const row = (await getClaimCase(c.tx, c.pid, c.cid))!;
    await projectClaimState(c.client, {
      claimCaseId: c.cid, pariwarId: c.pid, deceasedMemberId: row.deceasedMemberId, intakeChannels: row.intakeChannels, claimantActorId: row.claimantActorId, eventType: 'claim.verifier_denied',
      payload: { from_state: 'verifier_review', to_state: 'denied', trigger: 'fixture', actor: 'operator' }, actorId: DA,
    });
    await c.client.query(
      `INSERT INTO claim_verifier_decisions (claim_case_id, pariwar_id, outcome, reason_code, rationale_ciphertext, actor_id, actor_display) VALUES ($1, $2, 'denied', 'post_death_nominee_change', 'enc:v1:r', $3, 'A District Admin')`,
      [c.cid, c.pid, DA],
    );
  }

  const text = (c: Ctx, over: { id?: string; channel?: 'member_app' | 'helpline' } = {}) =>
    addAppealStatement(c.client, {
      ...who(c), statementId: claimAppealStatementId(over.id ?? randomUUID()), channel: over.channel ?? 'member_app', familyWordsCiphertext: 'enc:v1:words',
      actorId: over.channel === 'helpline' ? id('0099') : c.mid, actorDisplay: over.channel === 'helpline' ? 'An operator' : null,
    });
  const paper = async (c: Ctx, over: { id?: string; by?: string; key?: string } = {}) => {
    const paperId = claimAppealPaperId(over.id ?? randomUUID());
    const added = await addAppealPaper(c.client, {
      ...who(c), paperId, channel: over.by ? 'staff' : 'member_app', objectKeyCiphertext: over.key ?? `enc:v1:key:${paperId}`, contentType: 'image/jpeg', sizeBytes: 10,
      actorId: over.by ?? c.mid, actorDisplay: over.by ? `Name ${over.by.slice(-4)}` : null,
    });
    return { paperId, ...added };
  };
  const facts = async (c: Ctx, person: string) => {
    const [actorId, keys] = PEOPLE[person]!;
    return readFamilyAccessFacts(c.tx, c.pid, (await getClaimCase(c.tx, c.pid, c.cid))!, { actorId, keys });
  };
  /** Every person's answer, the ones who may read first. */
  async function access(c: Ctx): Promise<{ readable: string[]; refused: string[] }> {
    const out = { readable: [] as string[], refused: [] as string[] };
    for (const p of Object.keys(PEOPLE)) {
      const a = familyAccess(await facts(c, p));
      if (a === 'readable') out.readable.push(p);
      if (a === 'refused_before') out.refused.push(p);
    }
    return out;
  }
  async function refuses(c: Office, reason: AppealFamilyRefusalReason, fn: () => Promise<unknown>) {
    await c.client.query('SAVEPOINT leg');
    await expect(fn()).rejects.toSatisfy((e: unknown) => e instanceof AppealFamilyRefusedError && e.reason === reason);
    await c.client.query('ROLLBACK TO SAVEPOINT leg');
  }

  // ── AC4, AC5, AC7 ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC4, AC7 — refused at the district: at each step, after a win, after the vote, after an undone approval, exactly the people of the table', async () => {
    const c = await claimIn(await office());
    await deny(c);
    expect(familyAccess(await facts(c, 'da2'))).toBe('no_appeal');
    await appeal(c);
    expect(await access(c)).toEqual({ readable: ['da2', 'super'], refused: ['da'] });
    await stage1(c, 'advance');
    expect(await access(c)).toEqual({ readable: [], refused: ['da'] }); // ⛔ panel yet
    await openPanel(c);
    expect((await access(c)).readable).toEqual(['pa', 'pa2']); // ⛔ the Super Admin, who is ⛔ on it
    await losePanel(c);
    expect((await access(c)).readable).toEqual(['pa', 'pa2', 'pa3', 'super']);
    await stage3(c, 'reversed');
    expect(await access(c)).toEqual({ readable: ['pa', 'pa2', 'pa3', 'super'], refused: ['da'] });
    await vote(c, 'approved');
    expect(await access(c)).toEqual({ readable: [], refused: ['da'] });
    await undoApproval(c);
    expect((await access(c)).readable).toEqual(['pa', 'pa2', 'pa3', 'super']);
    await vote(c, 'denied', PA2);
    await later(c, PA2);
    // AC7 — over; and a "no" cast AFTER the review makes nobody a refuser "before" it.
    expect(await access(c)).toEqual({ readable: [], refused: ['da'] });
  });

  it('AC5 — the refuser on an escalation, at the final vote and in R9: shut out at every step, at the vote and in R9, also after their own new vote', async () => {
    const at = await office();
    const esc = await claimIn(at);
    await escalateClaim(esc.client, { ...who(esc), ...name(DA), outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: 'enc:v1:up', actor: 'operator' });
    await resolveEscalation(esc.client, { ...who(esc), ...trustee(PA), outcome: 'denied', reasonCode: 'documents_insufficient', rationaleCiphertext: 'enc:v1:esc' });
    await appeal(esc);
    // DA escalated it: they took part (⛔ step 1), and they refused nothing.
    expect(await access(esc)).toEqual({ readable: ['da2', 'super'], refused: ['pa'] });
    await stage1(esc, 'advance');
    await openPanel(esc);
    expect(await access(esc)).toEqual({ readable: ['pa2'], refused: ['pa'] });

    const fin = await claimIn(at, 'verifier_approved');
    await vote(fin, 'denied', PA2);
    await appeal(fin);
    await stage1(fin, 'reversed');
    expect(await access(fin)).toEqual({ readable: ['pa', 'pa3', 'super'], refused: ['pa2'] });
    await openR9(fin, [PA2, PA3]); // retires nothing yet: the old "no" still stands
    expect(await access(fin)).toEqual({ readable: ['pa3'], refused: ['pa2'] });
    await castR9(fin, PA2, 'approve');
    expect(await access(fin)).toEqual({ readable: ['pa3'], refused: ['pa2'] });

    const again = await claimIn(at, 'verifier_approved');
    await vote(again, 'denied', PA2);
    await appeal(again);
    await stage1(again, 'reversed');
    await vote(again, 'approved', PA2); // supersedes the "no" they refused with (Trap 4)
    await undoApproval(again);
    expect(await access(again)).toEqual({ readable: ['pa', 'pa3', 'super'], refused: ['pa2'] });
  });

  it('AC4, AC7 — a won review that goes to R9: only the members of the OPEN panel read; ⛔ of a cancelled one, ⛔ once it has a result', async () => {
    const c = await claimIn(await office());
    await deny(c);
    await appeal(c);
    await stage1(c, 'reversed');
    await openR9(c, [PA2, PA3]);
    expect((await access(c)).readable).toEqual(['pa2', 'pa3']);
    await cancelR9VotingSession(c.client, { ...who(c), ...trustee(PA2), reasonCode: 'r9_special_case' });
    expect((await access(c)).readable).toEqual([]); // the claim is still R9's: the final vote is shut too
    await openR9VotingSession(c.client, { ...who(c), ...trustee(PA), clauseId: R9_CLAUSE, panelActorIds: [PA, PA3] });
    expect((await access(c)).readable).toEqual(['pa', 'pa3']);
    await castR9(c, PA, 'approve');
    await castR9(c, PA3, 'approve');
    expect((await access(c)).readable).toEqual(['pa', 'pa3']); // voted, and the panel is still open
    expect((await closeR9(c, PA)).claimState).toBe('state_trustee_approved');
    expect((await access(c)).readable).toEqual([]);
  });

  it('AC5 — in R9 only a member whose LAST vote was no; ⛔ a no changed to yes, ⛔ whoever only closed the vote; a cancelled session refused nothing', async () => {
    const at = await office();
    const c = await claimIn(at, 'verifier_approved');
    await openR9(c, [PA, PA2, PA3]);
    await castR9(c, PA, 'deny');
    await castR9(c, PA, 'approve');
    await castR9(c, PA2, 'approve');
    await castR9(c, PA2, 'deny');
    await castR9(c, PA3, 'deny');
    expect((await closeR9(c, PA)).claimState).toBe('denied'); // closed by the one who in the end voted YES
    await appeal(c);
    expect((await access(c)).refused).toEqual(['pa2', 'pa3']);
    await stage1(c, 'reversed');
    expect(await access(c)).toEqual({ readable: ['pa', 'super'], refused: ['pa2', 'pa3'] });

    const cancelled = await claimIn(at, 'verifier_approved');
    await openR9(cancelled, [PA2, PA3]);
    await castR9(cancelled, PA2, 'deny');
    await cancelR9VotingSession(cancelled.client, { ...who(cancelled), ...trustee(PA2), reasonCode: 'r9_special_case' });
    await openR9VotingSession(cancelled.client, { ...who(cancelled), ...trustee(PA), clauseId: R9_CLAUSE, panelActorIds: [PA2, PA3] });
    await castR9(cancelled, PA2, 'approve');
    await castR9(cancelled, PA3, 'deny');
    await closeR9(cancelled, PA3);
    await appeal(cancelled);
    expect((await access(cancelled)).refused).toEqual(['pa3']);

    // A no in a session that ended in a YES refused nothing either — also when the approval was undone and another session refused the claim.
    const outvoted = await claimIn(at, 'verifier_approved');
    await openR9(outvoted, [PA, PA2, PA3]);
    await castR9(outvoted, PA2, 'deny');
    await castR9(outvoted, PA, 'approve');
    await castR9(outvoted, PA3, 'approve');
    expect((await closeR9(outvoted, PA)).claimState).toBe('state_trustee_approved');
    await undoApproval(outvoted); // the claim stays the panel's
    await openR9VotingSession(outvoted.client, { ...who(outvoted), ...trustee(PA), clauseId: R9_CLAUSE, panelActorIds: [PA, PA3] });
    await castR9(outvoted, PA, 'deny');
    await castR9(outvoted, PA3, 'deny');
    await closeR9(outvoted, PA);
    await appeal(outvoted);
    expect((await access(outvoted)).refused).toEqual(['pa', 'pa3']);
  });

  it('AC5 — a revised refusal: both people who wrote one; an account id written in another case is the same person', async () => {
    const c = await claimIn(await office());
    await deny(c);
    await reviseDecision(c.client, { ...who(c), ...name(DA2), outcome: 'denied', reasonCode: 'other', rationaleCiphertext: 'enc:v1:rev', actor: 'operator' });
    expect(await hasRefusedBefore(c.tx, c.pid, c.cid, DA)).toBe(false); // ⛔ review asked for yet
    await appeal(c);
    expect(await access(c)).toEqual({ readable: ['super'], refused: ['da', 'da2'] });
    expect(await hasRefusedBefore(c.tx, c.pid, c.cid, ` ${DA.toUpperCase()}`)).toBe(true);
  });

  // Two transactions that cross: the review's row carries the START of its own transaction, which can be earlier than the refusal it was opened on.
  it('AC5 — a refusal written after the review’s own instant, the one it was opened on, still shuts its writer out', async () => {
    const c = await claimIn(await office());
    await deny(c);
    await appeal(c);
    const move = async (sql: string) => {
      await c.client.query('RESET ROLE');
      await c.client.query("SET LOCAL session_replication_role = 'replica'"); // the event log is append-only for every role
      await c.client.query(sql, [c.cid]);
      await c.client.query("SET LOCAL session_replication_role = 'origin'");
      await enterAppScope(c.client, c.pid);
    };
    await move(`UPDATE claim_verifier_decisions SET decided_at = decided_at + interval '1 hour' WHERE claim_case_id = $1`);
    expect(await hasRefusedBefore(c.tx, c.pid, c.cid, DA)).toBe(false); // the control: later than the review's instant, and its event is not
    await move(`UPDATE events_log e SET occurred_at = e.occurred_at + interval '1 hour' FROM claim_appeals a WHERE a.claim_case_id = $1 AND e.stream_id = a.claim_case_id AND e.event_version = a.denial_event_version`);
    expect(await hasRefusedBefore(c.tx, c.pid, c.cid, DA)).toBe(true);
    expect((await access(c)).refused).toEqual(['da']);
  });

  it('AC4, AC5 (DL16) — a lapse: the trustee reads the open review and, after a spent one, beside the voters; one who refused or had a part does ⛔', async () => {
    const at = await office();
    const open = await claimIn(at, 'verifier_review', 'lapsed_within_90_days');
    await deny(open, DA, 'lapsed_before_death');
    await appeal(open);
    expect(await access(open)).toEqual({ readable: ['trustee', 'trustee2'], refused: ['da'] });

    const spent = await claimIn(at);
    await deny(spent, TRUSTEE2);
    await appeal(spent);
    await stage1(spent, 'reversed');
    expect((await access(spent)).readable).toEqual(['pa', 'pa2', 'pa3', 'super']);
    await membership(spent, 'lapsed_within_90_days');
    expect(await access(spent)).toEqual({ readable: ['pa', 'pa2', 'pa3', 'trustee', 'super'], refused: ['trustee2'] });
    expect(mayVoteAfterWonAppeal(await facts(spent, 'trustee'))).toBe(false);
  });

  it('AC4, AC7 — switched off: only an open review closes; a claim closed under its review, or refused for good, is read by nobody', async () => {
    const off = await claimIn(await office({ switchedOn: false }));
    await deny(off);
    await appeal(off);
    expect(familyAccess(await facts(off, 'da2'))).toBe('switched_off');
    expect(familyAccess(await facts(off, 'da'))).toBe('refused_before');
    expect(familyAccess(await facts(off, 'pa'))).toBe('not_a_reader');
    await stage1(off, 'reversed');
    expect((await access(off)).readable).toEqual(['pa', 'pa2', 'pa3', 'super']);

    const at = await office();
    const closed = await claimIn(at);
    await deny(closed);
    await appeal(closed);
    await closeClaimOnFraudFinding(closed.client, { ...who(closed), trigger: 'fraud_finding_innocent', findingId: randomUUID() as ClaimNomineeFindingId, actor: 'operator', actorId: DA2 });
    expect((await access(closed)).readable).toEqual([]);
    await refuses(closed, 'review_finished', () => text(closed));
  });

  // ── AC2, AC6, AC8 — adding ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC2 — the same press twice is one row, also once the limit is reached or the review has ended; an id used elsewhere is refused; each channel has its own ten', async () => {
    const at = await office();
    const c = await claimIn(at);
    await refuses(c, 'no_appeal', () => text(c));
    await deny(c);
    await appeal(c);
    const first = randomUUID();
    expect((await text(c, { id: first })).replayed).toBe(false);
    for (let i = 1; i < APPEAL_FAMILY_MAX_PER_CHANNEL; i += 1) await text(c);
    await refuses(c, 'full', () => text(c));
    await refuses(c, 'full', () => precheckAppealStatement(c.tx, { ...who(c), statementId: claimAppealStatementId(randomUUID()), channel: 'member_app' }));
    expect((await text(c, { id: first.toUpperCase() })).replayed).toBe(true);
    expect((await text(c, { channel: 'helpline' })).replayed).toBe(false);
    await refuses(c, 'id_conflict', () => text(c, { id: first, channel: 'helpline' }));
    const other = await claimIn(at);
    await deny(other);
    await appeal(other);
    await refuses(other, 'id_conflict', () => text(other, { id: first }));
    // Another Pariwar's id is hidden by RLS: the insert itself refuses it, and the transaction goes on.
    const elsewhere = await claimIn(await office());
    await deny(elsewhere);
    await appeal(elsewhere);
    await expect(text(elsewhere, { id: first })).rejects.toMatchObject({ reason: 'id_conflict' });
    expect((await text(elsewhere)).replayed).toBe(false);

    await enterAppScope(at.client, at.pid);
    const p = await paper(c);
    await stage1(c, 'reversed');
    await refuses(c, 'review_finished', () => text(c));
    await refuses(c, 'review_finished', () => paper(c));
    expect((await text(c, { id: first })).replayed).toBe(true);
    expect((await paper(c, { id: p.paperId, key: 'enc:v1:another-file' })).replayed).toBe(true);
    const { statements, papers } = await listAppealFamily(c.tx, c.pid, c.cid);
    expect([statements.length, papers.length, papers[0]!.objectKeyCiphertext]).toEqual([11, 1, `enc:v1:key:${p.paperId}`]);
  });

  it('AC1, AC6 — the app hears only of what came from the app; staff get the date of the latest, by any way; whoever refused gets nothing, sent or not', async () => {
    const c = await claimIn(await office());
    await deny(c);
    expect(await readMemberFamilyState(c.tx, c.pid, c.cid)).toBeNull();
    await appeal(c);
    const mark = async (actorId: string) => familyMarkOf(await readFamilyMarks(c.tx, c.pid, [c.cid, randomUUID()], actorId), c.cid.toUpperCase());
    const nothing = { afterWonAppeal: false, familySentAt: null };
    expect(await readMemberFamilyState(c.tx, c.pid, c.cid)).toEqual({ maySendWords: true, maySendPaper: true, lastSentAt: null });
    expect([await mark(DA), await mark(DA2)]).toEqual([nothing, nothing]);
    const helpline = await text(c, { channel: 'helpline' });
    expect((await readMemberFamilyState(c.tx, c.pid, c.cid))!.lastSentAt).toBeNull();
    expect([await mark(DA), await mark(DA2)]).toEqual([nothing, { afterWonAppeal: false, familySentAt: helpline.at }]);
    const mine = await text(c);
    for (let i = 0; i < APPEAL_FAMILY_MAX_PER_CHANNEL; i += 1) await paper(c);
    const last = (await listAppealFamily(c.tx, c.pid, c.cid)).papers.at(-1)!.uploadedAt;
    expect(last.getTime()).toBeGreaterThanOrEqual(mine.at.getTime());
    expect(await readMemberFamilyState(c.tx, c.pid, c.cid)).toEqual({ maySendWords: true, maySendPaper: false, lastSentAt: last });
    expect([await mark(DA), (await mark(DA2)).familySentAt]).toEqual([nothing, last]);
    await stage1(c, 'reversed');
    expect(await readMemberFamilyState(c.tx, c.pid, c.cid)).toBeNull();
    expect([await mark(DA), await mark(PA)]).toEqual([{ afterWonAppeal: true, familySentAt: null }, { afterWonAppeal: true, familySentAt: last }]);
  });

  it('AC8 — who takes a paper in: a District Admin of the district who did ⛔ refuse; where all of them did, a Super Admin with a grant here and no part', async () => {
    const at = await office();
    const [inactive, unnamed, gaya, superElsewhere, superInvolved] = [id('0021'), id('0022'), id('0023'), id('0024'), id('0025')];
    const staff = async (rows: [string, string, string | null, string?][]) => {
      await at.client.query('RESET ROLE');
      for (const [userId, role, display, district] of rows) {
        await seedRoleGrant(at.tx, at.pid, { userId, role, ...(role === 'district_admin' ? { scopeDimension: 'district', scopeValue: district ?? 'Patna' } : { scopeDimension: 'global', scopeValue: null }) } as never);
        await at.client.query('UPDATE users SET display_name = $2 WHERE id = $1', [userId, display]);
      }
      await at.client.query(`UPDATE users SET status = 'disabled' WHERE id = $1`, [inactive]);
      await enterAppScope(at.client, at.pid);
    };
    const names = async (c: Ctx) => (await listPaperReceivers(c.tx, c.pid, (await getClaimCase(c.tx, c.pid, c.cid))!)).receivers.map((r) => [r.displayName, r.office]);

    // Refused at the final vote; the District Admin who APPROVED it may take the paper (F6).
    const fin = await claimIn(at);
    await seedGroundInspection(fin.client, fin.pid, fin.cid);
    await adjudicateClaim(fin.client, { ...who(fin), ...name(DA), outcome: 'approved', reasonCode: 'r8_90pct_met', rationaleCiphertext: 'enc:v1:ok', actor: 'operator' });
    await vote(fin, 'denied', PA);
    await appeal(fin);
    expect(await names(fin)).toEqual([]); // ⛔ District Admin in the district at all: S16, ⛔ the Super Admin
    await staff([[SUPER, 'super_admin', 'R. Singh']]);
    expect(await names(fin)).toEqual([]);
    await staff([[DA, 'district_admin', 'Dilip'], [inactive, 'district_admin', 'Gone'], [gaya, 'district_admin', 'Elsewhere', 'Gaya']]);
    expect(await names(fin)).toEqual([['Dilip', 'district_admin']]);
    expect((await paper(fin, { by: DA })).replayed).toBe(false);
    await refuses(fin, 'not_a_paper_receiver', () => paper(fin, { by: SUPER }));
    await refuses(fin, 'not_a_paper_receiver', () => paper(fin, { by: gaya }));
    await refuses(fin, 'paper_receiver_refused', () => paper(fin, { by: PA }));

    // The district's only District Admin refused it.
    const c = await claimIn(at);
    await deny(c, DA);
    await appeal(c);
    await staff([[superInvolved, 'super_admin', 'Was Involved']]);
    await at.client.query('RESET ROLE');
    await at.client.query(
      `INSERT INTO claim_state_trustee_decisions (claim_case_id, pariwar_id, phase, outcome, reason_code, actor_id, actor_display, superseded_at) VALUES ($1, $2, 'routing', 'routed_to_r9', 'r9_special_case', $3, 'x', now())`,
      [c.cid, c.pid, superInvolved],
    );
    await seedRoleGrant(at.tx, randomUUID(), { userId: superElsewhere, role: 'super_admin', scopeDimension: 'global', scopeValue: null });
    await at.client.query('UPDATE users SET display_name = $2 WHERE id = $1', [superElsewhere, 'Grant Elsewhere']);
    await enterAppScope(at.client, at.pid);
    expect(await names(c)).toEqual([['R. Singh', 'super_admin']]);
    await refuses(c, 'paper_receiver_refused', () => paper(c, { by: DA }));
    await refuses(c, 'not_a_paper_receiver', () => paper(c, { by: superInvolved }));
    expect((await paper(c, { by: SUPER })).replayed).toBe(false);
    // …at every step.
    await stage1(c, 'advance');
    expect((await paper(c, { by: SUPER })).replayed).toBe(false);
    // A second District Admin who did ⛔ refuse, but whose account has ⛔ name: ⛔ listed, and ⛔ every one of them refused, so ⛔ the Super Admin either.
    await staff([[unnamed, 'district_admin', '  ']]);
    expect(await names(c)).toEqual([]);

    // A lapse appeal: the District Admin who did ⛔ refuse may; where they did, ⛔ a Super Admin.
    const lapse = await claimIn(at, 'verifier_review', 'lapsed_within_90_days');
    await deny(lapse, unnamed, 'lapsed_before_death');
    await appeal(lapse);
    expect(await names(lapse)).toEqual([['Dilip', 'district_admin']]);
    await at.client.query('RESET ROLE');
    await at.client.query(`UPDATE users SET status = 'disabled' WHERE id = $1`, [DA]);
    await enterAppScope(at.client, at.pid);
    expect(await names(lapse)).toEqual([]);
  });

  // ── AC10 — darkening ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC10 — the swap: once per file; the second reader’s drawing is refused; the first file waits until it is recorded as gone', async () => {
    const c = await claimIn(await office());
    await deny(c);
    await appeal(c);
    const { paperId } = await paper(c, { key: 'enc:v1:first' });
    const darken = (from: string, to: string, by = DA2) =>
      darkenAppealPaper(c.tx, { ...who(c), paperId, drawnFromKeyCiphertext: from, objectKeyCiphertext: to, contentType: 'image/jpeg', sizeBytes: 7, ...name(by) });
    const gone = (key: string) => recordAppealPaperOriginalDeleted(c.tx, { ...who(c), paperId, originalKeyCiphertext: key });
    expect(await darken('enc:v1:first', 'enc:v1:dark')).toMatchObject({ objectKeyCiphertext: 'enc:v1:dark', originalKeyCiphertext: 'enc:v1:first', originalDeletedAt: null, darkenedByDisplay: 'Name 0002', sizeBytes: 7 });
    // The jobs sweep's read: the first file that still waits, and nothing once it is skipped or gone.
    const waiting = async (skip: ClaimAppealPaperId[] = []) => (await selectAppealPaperOriginalsWaiting(c.tx, { limit: 10, excludePaperIds: skip })).map((r) => [r.paperId, r.originalKeyCiphertext]);
    expect(await waiting()).toEqual([[paperId, 'enc:v1:first']]);
    expect(await waiting([paperId])).toEqual([]);
    await refuses(c, 'paper_changed', () => darken('enc:v1:first', 'enc:v1:other', SUPER));
    await refuses(c, 'original_waiting', () => darken('enc:v1:dark', 'enc:v1:darker'));
    expect(await gone('enc:v1:somebody-elses')).toBe(false);
    expect([await gone('enc:v1:first'), await gone('enc:v1:first')]).toEqual([true, false]);
    expect(await waiting()).toEqual([]);
    await refuses(c, 'paper_changed', () => darken('enc:v1:first', 'enc:v1:other', SUPER)); // drawn on the first copy, sent after it is gone
    expect(await darken('enc:v1:dark', 'enc:v1:darker')).toMatchObject({ originalKeyCiphertext: 'enc:v1:dark', originalDeletedAt: null });
    await gone('enc:v1:dark');
    expect(await getAppealPaper(c.tx, c.pid, c.cid, paperId)).toMatchObject({ objectKeyCiphertext: 'enc:v1:darker', originalKeyCiphertext: null, originalDeletedAt: expect.any(Date) });
    await refuses(c, 'paper_not_found', () => darkenAppealPaper(c.tx, { ...who(c), paperId: claimAppealPaperId(randomUUID()), drawnFromKeyCiphertext: 'x', objectKeyCiphertext: 'y', contentType: 'image/jpeg', sizeBytes: 1, ...name(DA2) }));
  });

  // ── AC11 — a final no waits ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC11 — step 3: "the refusal stands" waits for every text and paper; a yes does ⛔; with nothing sent it goes through; whoever refused is ⛔ asked', async () => {
    const at = await office();
    const toStage3 = async (refuserId = DA) => {
      const c = await claimIn(at);
      await deny(c, refuserId);
      await appeal(c);
      await stage1(c, 'advance');
      await openPanel(c);
      await losePanel(c);
      return c;
    };
    const quiet = await toStage3();
    expect((await stage3(quiet, 'upheld')).claimState).toBe('denied');

    const c = await toStage3();
    await text(c);
    const one = await paper(c);
    const events = async () => Number((await c.client.query('SELECT count(*) AS n FROM events_log WHERE stream_id = $1', [c.cid])).rows[0].n);
    const before = await events();
    await refuses(c, 'unread', () => stage3(c, 'upheld'));
    await refuses(c, 'unread', () => stage3(c, 'upheld', PA3, { statements: 1, openedPaperIds: [] }));
    const seen = { statements: 1, openedPaperIds: [one.paperId as string] };
    const two = await paper(c); // …a minute ago
    await refuses(c, 'unread', () => stage3(c, 'upheld', PA3, seen));
    expect(await events()).toBe(before);
    await c.client.query('SAVEPOINT yes');
    expect((await stage3(c, 'reversed')).claimState).toBe('reversed');
    await c.client.query('ROLLBACK TO SAVEPOINT yes');
    expect((await stage3(c, 'upheld', PA3, { statements: 1, openedPaperIds: [...seen.openedPaperIds, two.paperId] })).claimState).toBe('denied');

    const theirs = await toStage3(PA3);
    await text(theirs);
    expect((await stage3(theirs, 'upheld', PA3)).claimState).toBe('denied');
  });

  it('AC11 — a trustee’s "refused" on a lapse waits, on the open review and after a spent one; "allowed" and "check again" do ⛔', async () => {
    const at = await office();
    const open = await claimIn(at, 'verifier_review', 'lapsed_within_90_days');
    await deny(open, DA, 'lapsed_before_death');
    await appeal(open);
    await text(open);
    const spent = await claimIn(at);
    await deny(spent);
    await appeal(spent);
    await text(spent);
    await stage1(spent, 'reversed');
    await membership(spent, 'lapsed_within_90_days');
    for (const [c, others] of [[open, ['allowed', 'check_again']], [spent, ['allowed']]] as const) {
      await refuses(c, 'unread', () => decideLapse(c, 'refused'));
      for (const d of others) {
        await c.client.query('SAVEPOINT yes');
        expect((await decideLapse(c, d)).decision).toBe(d);
        await c.client.query('ROLLBACK TO SAVEPOINT yes');
      }
      expect((await decideLapse(c, 'refused', TRUSTEE, { statements: 1, openedPaperIds: [] })).decision).toBe('refused');
    }
  });

  // ── AC16 — both sides ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC16 — the refusal the review was about, for each of the five ways to refuse: before the next vote, after it, and after an undone approval', async () => {
    const at = await office();
    const ways: Record<string, { state?: 'verifier_approved'; refuse: (c: Ctx) => Promise<unknown>; shows: Record<string, unknown> }> = {
      district: { refuse: (c) => deny(c), shows: { office: 'district_admin', byDisplay: 'Name 0001', reasonCode: 'concealment_flag_uphold', noteCiphertext: 'enc:v1:da' } },
      escalation: {
        refuse: async (c) => {
          await escalateClaim(c.client, { ...who(c), ...name(DA), outcome: 'escalated', reasonCode: 'r9_routed_to_voting', rationaleCiphertext: 'enc:v1:up', actor: 'operator' });
          await resolveEscalation(c.client, { ...who(c), ...trustee(PA2), outcome: 'denied', reasonCode: 'documents_insufficient', rationaleCiphertext: 'enc:v1:esc' });
        },
        shows: { office: 'escalation', byDisplay: 'Name 0004', reasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:esc' },
      },
      'final vote': { state: 'verifier_approved', refuse: (c) => vote(c, 'denied', PA2), shows: { office: 'final_vote', byDisplay: 'Name 0004', noteCiphertext: 'enc:v1:pa:0004' } },
      r9: {
        state: 'verifier_approved',
        refuse: async (c) => {
          await openR9(c, [PA, PA2, PA3]);
          await castR9(c, PA, 'deny', 'enc:v1:changed-my-mind');
          await castR9(c, PA, 'approve');
          await castR9(c, PA2, 'approve');
          await castR9(c, PA2, 'deny');
          await castR9(c, PA3, 'deny');
          await closeR9(c, PA3);
        },
        shows: { kind: 'r9_panel', approveCount: 1, denyCount: 2, denials: expect.arrayContaining([{ byDisplay: 'Name 0004', noteCiphertext: 'enc:v1:r9:0004' }, { byDisplay: 'Name 0005', noteCiphertext: 'enc:v1:r9:0005' }]) },
      },
      'super admin': {
        state: 'verifier_approved',
        refuse: async (c) => {
          await seedNomineeDeclaration(c.tx, c.pid, c.mid);
          await returnToDistrictAdmin(c.client, { ...who(c), ...trustee(PA), reasonCode: 'other', rationaleCiphertext: 'enc:v1:return' });
          const mark = await writeCorrectionMark(c.client, { ...who(c), ...name(PA), mustAct: 'staff', setByRole: 'pariwar_admin', noteCiphertext: null, isReturnMark: true, hold: noCorrectionHold });
          const day = (n: number) => tenAmIst(addCalendarDays(mark.openedRun!.day0, n));
          await escalateStaffCase(c.client, { ...who(c), now: day(90) });
          await decideEscalatedClosure(c.client, {
            ...who(c), actorId: SA, actorDisplay: 'Super Admin One', now: day(100), decision: 'refuse', reason: schema.CLOSURE_SUPER_ADMIN_REASONS.refused[0],
            refusalReasonCode: 'documents_insufficient', noteCiphertext: 'enc:v1:n', decisionRationaleCiphertext: 'enc:v1:sa',
          });
        },
        shows: { office: 'super_admin', byDisplay: 'Super Admin One', noteCiphertext: 'enc:v1:sa' },
      },
    };
    for (const [way, w] of Object.entries(ways)) {
      const c = await claimIn(at, w.state ?? 'verifier_review');
      expect(await readRefusalReviewed(c.tx, c.pid, c.cid), way).toBeNull();
      await w.refuse(c);
      expect(await readRefusalReviewed(c.tx, c.pid, c.cid), way).toBeNull(); // ⛔ review ⇒ ⛔ a refusal "reviewed"
      const standing = await (async () => { await appeal(c); return readRefusalUnderAppeal(c.tx, c.pid, c.cid); })();
      await stage1(c, 'reversed');
      const reviewed = async () => readRefusalReviewed(c.tx, c.pid, c.cid);
      expect(await readRefusalUnderAppeal(c.tx, c.pid, c.cid), way).toBeNull();
      expect(await reviewed(), way).toMatchObject(w.shows);
      const first = await reviewed();
      if (first?.kind === 'r9_panel') expect(first.denials).toHaveLength(2); // ⛔ the member who changed a no to a yes
      if (way !== 'r9') expect(await reviewed(), way).toEqual(standing); // the very row the reviewers read
      if (way === 'super admin') continue; // its claim carries a returned file: ⛔ votable without a new check
      await vote(c, 'approved', PA3);
      expect(await reviewed(), `${way}, voted`).toMatchObject(w.shows);
      await undoApproval(c);
      expect(await reviewed(), `${way}, undone`).toMatchObject(w.shows);
      // Refused AGAIN: the page's first question answers, with the newest refusal; this one still names the refusal the review was about.
      await vote(c, 'denied', PA);
      await later(c, PA);
      expect(await readRefusalUnderAppeal(c.tx, c.pid, c.cid), way).toMatchObject({ office: 'final_vote', noteCiphertext: 'enc:v1:pa:0003' });
      expect(await reviewed(), `${way}, refused again`).toMatchObject(w.shows);
    }
  });

  // ── AC17 — the visit ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC17 — none, a certificate check alone, a full visit, the NEWEST of two; one inherited from a refused claim with its own date', async () => {
    const at = await office();
    const c = await claimIn(at, 'verifier_review', 'not_lapsed', 'skip');
    const visit = () => readLastVisit(c.tx, c.pid, c.cid);
    const dated = async (inspection: string | null, when: string) => {
      await c.client.query('RESET ROLE');
      await c.client.query('UPDATE claim_ground_inspections SET completed_at = $2 WHERE ground_inspection_id = $1', [inspection, when]);
      await enterAppScope(c.client, c.pid);
      return { visited: true, at: new Date(when) };
    };
    expect(await visit()).toEqual({ visited: false, at: null });
    await seedGroundInspection(c.client, c.pid, c.cid, { stage: 'certificate_check' });
    expect(await visit()).toEqual({ visited: false, at: null });
    const newest = await dated(await seedGroundInspection(c.client, c.pid, c.cid, { force: true }), '2026-11-02T06:00:00.000Z');
    expect(await visit()).toEqual(newest);
    await dated(await seedGroundInspection(c.client, c.pid, c.cid, { force: true }), '2026-10-01T06:00:00.000Z');
    expect(await visit()).toEqual(newest);

    // A LATER claim for the same death, which has ⛔ visit of its own: the refused claim's visit counts for it, with that visit's date.
    await emitDenied(c);
    const refile = { ...c, cid: toClaimId(randomUUID()) };
    await driveClaimTo(refile.client, refile.pid, refile.cid, refile.mid, 'verifier_review');
    expect(await readLastVisit(refile.tx, refile.pid, refile.cid)).toEqual(newest);
  });
});
