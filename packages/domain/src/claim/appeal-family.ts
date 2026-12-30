// ⭐ WHO MAY OPEN what a family wrote and sent with its review — THE ONE DEFINITION, asked by four pages and by the two final "no"s (Story 6.43, Tasks 2.1, 2.2, 2.6;
// AC4 to AC7, AC11). Trustee-ratified `2026-12-28-699` item 5: *"Only the people who decide the review, and those who vote on the request after it."*, and
// `2026-12-30-737` Q1 A (⛔ the person who refused it, also when they decide or vote) and Q5 A (the Panel member who looks at a lapse after a spent review).
//
// ⛔ A PERMISSION KEY CANNOT CARRY IT (F4): any one of three keys opens the appeal page, at any step, also after the end, and also for whoever refused the claim.
// ⛔ `isOriginalDecider` is ⛔ the rule after step 1 either (F6): it counts people who approved, and after a won review the new voter.
//
//   Where the claim is                                              Who
//   review open, step 1, ⛔ a trustee's                              can do step 1 (`appealWork`'s `mayReview`: the key at the district, and took no part)
//   review open, step 2                                             a member of the live panel who holds the vote key (`mayVote`)
//   review open, step 3                                             holds the final key (`mayDecideFinal`)
//   review open, a trustee decides it                               a trustee who may decide it (`lapseCaseViewerStanding`)
//   review won, waiting for the final vote, ⛔ routed to R9          holds `cycle.freeze`
//   review won, a live R9 session with no result                    a member of that session's panel
//   review won, a trustee looks at a lapse                          a trustee who may decide it, beside the voters of the two rows above
//
// In EVERY row: ⛔ whoever refused the claim before the review (`refusedBeforeSql`); and while the review is open, appeals are switched on in the Pariwar.
// Otherwise nobody: ⛔ after the last answer, ⛔ the helpline, ⛔ a verifier, ⛔ a District Admin who only took the paper in. A Super Admin follows the same table.

import { and, eq, isNull } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { claimAppealPapers, claimAppealStatements } from '../schema/claim_appeal_family.js';
import type { ClaimAppealRow } from '../schema/claim_appeals.js';
import { claimR9VotingSessions } from '../schema/claim_r9_voting_sessions.js';
import { type AppealJourneyStatus } from './appeal.js';
import { getAppealConfig, getOriginalDeciderActorIds } from './appeal-eligibility.js';
import { hasRefusedBefore } from './appeal-family-sent.js';
import { getAppealPanel } from './appeal-read.js';
import { type AppealWork, appealWork } from './appeal-work.js';
import { isSameActorId } from './approver-own-visit.js';
import { AppealFamilyRefusedError } from './errors.js';
import { LAPSE_AFTER_APPEAL_STATES, type LapseCase, readLapseCase, trusteeDecidesAppeal } from './lapse-exception-read.js';
import { type LapseCaseViewerStanding, lapseCaseViewerStanding } from './lapse-exception-standing.js';
import { hasLiveRoutedRow } from './r9-routing.js';

// ── The rule (pure) ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** What a reader is answered. The four "no"s are said in different words (S4 to S6), and in THIS order of preference. */
export const FAMILY_ACCESS_ANSWERS = ['readable', 'no_appeal', 'refused_before', 'not_a_reader', 'switched_off'] as const;
export type FamilyAccess = (typeof FAMILY_ACCESS_ANSWERS)[number];

export interface FamilyAccessFacts {
  /** The one review the claim ever had, or `null`. */
  readonly appealStatus: AppealJourneyStatus | null;
  readonly claimState: string;
  /** Only a Trustee Panel member decides this open review (`trusteeDecidesAppeal`). */
  readonly trusteeDecides: boolean;
  readonly work: Pick<AppealWork, 'mayReview' | 'mayVote' | 'mayDecideFinal'>;
  /** The claim as a trustee's case, and whether THIS reader may decide it. */
  readonly lapseWay: LapseCase['way'];
  readonly lapseStanding: LapseCaseViewerStanding;
  /** `cycle.freeze` at the Pariwar. */
  readonly holdsFinalVote: boolean;
  readonly routedToR9: boolean;
  /** A member of the LIVE R9 session's panel, while it has no result. */
  readonly onOpenR9Panel: boolean;
  readonly refusedBefore: boolean;
  /** The Pariwar's appeal flow is live. */
  readonly appealsSwitchedOn: boolean;
}

/** ⭐ May this person VOTE on the claim now, after a won review: the final vote, or the R9 panel? (DL22 asks it too, ⛔ with the refuser rule.) Pure. */
export function mayVoteAfterWonAppeal(facts: Pick<FamilyAccessFacts, 'appealStatus' | 'claimState' | 'holdsFinalVote' | 'routedToR9' | 'onOpenR9Panel'>): boolean {
  if (facts.appealStatus !== 'reversed') return false;
  if (facts.onOpenR9Panel) return true;
  // `LAPSE_AFTER_APPEAL_STATES` IS the final vote's votable states (a unit test pins them equal to `TRUSTEE_VOTABLE_STATES`; importing that would close a cycle).
  return facts.holdsFinalVote && !facts.routedToR9 && (LAPSE_AFTER_APPEAL_STATES as readonly string[]).includes(facts.claimState);
}

function isReader(facts: FamilyAccessFacts): boolean {
  const mayDecideTheLapse = facts.lapseStanding === 'may_decide';
  if (facts.appealStatus === 'open') {
    if (facts.trusteeDecides) return facts.lapseWay === 'appeal' && mayDecideTheLapse;
    return facts.work.mayReview || facts.work.mayVote || facts.work.mayDecideFinal;
  }
  return mayVoteAfterWonAppeal(facts) || (facts.appealStatus === 'reversed' && facts.lapseWay === 'after_appeal' && mayDecideTheLapse);
}

/** ⭐ The whole table for one reader and one claim. Pure. */
export function familyAccess(facts: FamilyAccessFacts): FamilyAccess {
  if (facts.appealStatus === null) return 'no_appeal';
  // ⛔ After the others: a refuser hears the same sentence at every step (S5), whoever they are by then.
  if (facts.refusedBefore) return 'refused_before';
  if (!isReader(facts)) return 'not_a_reader';
  // The switch is asked only of an OPEN review: a won one is over, and its voters read whatever the switch says.
  return facts.appealStatus === 'open' && !facts.appealsSwitchedOn ? 'switched_off' : 'readable';
}

// ── The facts ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Which keys the reader holds FOR THIS CLAIM: review at its district, the others at the Pariwar. The caller asks RBAC; ⛔ a key is asked here. */
export interface FamilyReaderKeys {
  readonly review: boolean;
  readonly vote: boolean;
  readonly final: boolean;
  readonly finalVote: boolean;
}

/** The claim row a caller has already read. */
export interface FamilyClaim {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly currentState: string;
}

/** ⭐ Read every fact {@link familyAccess} turns on, once. Lock-free. */
export async function readFamilyAccessFacts(db: Db, pariwarId: PariwarId, claim: FamilyClaim, reader: { readonly actorId: string; readonly keys: FamilyReaderKeys }): Promise<FamilyAccessFacts> {
  const { claimCaseId } = claim;
  const { actorId, keys } = reader;
  const lapseCase = await readLapseCase(db, pariwarId, claim);
  const trusteeDecides = await trusteeDecidesAppeal(db, pariwarId, claim);
  const deciders = await getOriginalDeciderActorIds(db, pariwarId, claimCaseId);
  const { session, votes } = await getAppealPanel(db, pariwarId, claimCaseId);
  const [r9] = await db
    .select({ panelActorIds: claimR9VotingSessions.panelActorIds })
    .from(claimR9VotingSessions)
    .where(and(eq(claimR9VotingSessions.pariwarId, pariwarId), eq(claimR9VotingSessions.claimCaseId, claimCaseId), isNull(claimR9VotingSessions.supersededAt), isNull(claimR9VotingSessions.outcome)))
    .limit(1);
  return {
    appealStatus: lapseCase.appeal?.status ?? null,
    claimState: claim.currentState,
    trusteeDecides,
    work: appealWork({
      claimState: claim.currentState,
      trusteeDecides,
      panel: session
        ? { panelActorIds: session.panelActorIds, quorumRequired: session.quorumRequired, closed: session.outcome !== null, votedActorIds: votes.map((v) => v.voterActorId) }
        : null,
      viewer: {
        actorId,
        holdsReview: keys.review,
        holdsVote: keys.vote,
        holdsFinal: keys.final,
        tookPart: [...deciders.verifierIds, ...deciders.trusteeIds].some((d) => isSameActorId(d, actorId)),
      },
    }),
    lapseWay: lapseCase.way,
    lapseStanding: lapseCase.way === null ? 'not_trustee' : await lapseCaseViewerStanding(db, pariwarId, lapseCase, actorId),
    holdsFinalVote: keys.finalVote,
    routedToR9: await hasLiveRoutedRow(db, pariwarId, claimCaseId),
    onOpenR9Panel: r9?.panelActorIds.some((p) => isSameActorId(p, actorId)) ?? false,
    refusedBefore: await hasRefusedBefore(db, pariwarId, claimCaseId, actorId),
    appealsSwitchedOn: (await getAppealConfig(db, pariwarId)).legalReviewStatus === 'cleared',
  };
}

// ── A final "no" waits until what was sent has been opened (DL12) ────────────────────────────────────────────────────────────────────────

/** What the deciding page says the person had open. `null` — nothing (a request from before this story). */
export interface FamilySeen {
  readonly statements: number;
  readonly openedPaperIds: readonly string[];
}

/** Is there something the decider has ⛔ opened: another number of texts, or a paper whose own link they never opened? Pure. ⛔ A darkened paper is still opened. */
export function familyUnread(sent: { readonly statements: number; readonly paperIds: readonly string[] }, seen: FamilySeen | null): boolean {
  const opened = new Set((seen?.openedPaperIds ?? []).map((id) => id.toLowerCase()));
  return sent.statements !== (seen?.statements ?? 0) || sent.paperIds.some((id) => !opened.has(id.toLowerCase()));
}

/**
 * ⭐ DL12 — called by the two acts that end a claim for good, UNDER THEIR LOCKS (the appeal key and the claim row, which every add takes too, so ⛔ paper slips in
 * between), after they have settled that this person may decide. A person who refused the claim before may ⛔ read it, so they are ⛔ asked (`-737` Q1 A).
 * @throws AppealFamilyRefusedError `unread` (→ 409 `appeal.family_unread`). ⛔ For a yes.
 */
export async function assertFamilyRead(db: Db, pariwarId: PariwarId, appeal: Pick<ClaimAppealRow, 'appealId' | 'claimCaseId'>, actorId: string, seen: FamilySeen | null): Promise<void> {
  const statements = await db
    .select({ statementId: claimAppealStatements.statementId })
    .from(claimAppealStatements)
    .where(and(eq(claimAppealStatements.pariwarId, pariwarId), eq(claimAppealStatements.appealId, appeal.appealId)));
  const papers = await db
    .select({ paperId: claimAppealPapers.paperId })
    .from(claimAppealPapers)
    .where(and(eq(claimAppealPapers.pariwarId, pariwarId), eq(claimAppealPapers.appealId, appeal.appealId)));
  if (!familyUnread({ statements: statements.length, paperIds: papers.map((p) => p.paperId) }, seen)) return;
  if (await hasRefusedBefore(db, pariwarId, appeal.claimCaseId, actorId)) return;
  throw new AppealFamilyRefusedError(appeal.claimCaseId, 'unread', 'the family has sent something this person has not opened');
}
