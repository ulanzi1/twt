// What the helpline can tell a family whose answer is ⛔ a refusal — Story 6.46 (Task 2; DL2, DL5, DL6; `2026-12-30-728` item 2; `2026-12-31-767`; `2026-12-31-765`).
// A refusal is `appeal-eligibility.ts`'s; a request with ⛔ answer yet has none here.
//
// ── The one definition: the FIRST line that applies ──────────────────────────────────────────────────────────────────────────────────────────
//   | the request                                                            | answer                    |
//   | any state, the member found alive                                      | ⛔                        |
//   | `state_trustee_approved`; `approved` with ⛔ pool, or a `spawned` one  | `approved`                |
//   | `approved`, its pool `live`                                            | `collection_open`         |
//   | `approved`, its pool `closed`                                          | `collection_closed`       |
//   | `approved`, its pool `settled`; `settled`                              | ⛔                        |
//   | `closed`, the death paid on another request                            | `closed_paid_elsewhere`   |
//   | `closed` by a request neither refused (under appeal too) nor closed    | `closed_other_goes_ahead` |
//   | `closed`, every other request refused or closed, a new one ⛔ refused  | `closed_can_file_again`   |
//   | any other `closed`; `denied`; the three appeal stages                  | ⛔                        |
//   | any other state, its appeal won, still being looked at                 | `being_reviewed_again`    |
//   | any other state, its appeal won                                        | `review_won`              |
//   | anything else                                                          | ⛔                        |
//
// ⭐ `collection_closed` came with Story 6.44 (`2026-12-31-770` Q3 A; `2027-01-01-785`): the app's own line. ⛔ After it: "The support has been paid" was ⛔ put to the
// Panel for the phone.
//
// ⚠ A request under appeal has been refused, so it is ⛔ "going ahead"; it still counts as open for "file again". Closed by such a request ⇒ ⛔.
//
// ⭐ The claim's state alone does ⛔ say which line is true (F6, F7, F11): an `approved` claim outlives "the next step is to open its collection", and stays
// `approved` when the member is found alive. Each line is worked out when it is asked for, ⛔ stored.
// ⛔ Locks, ⛔ writes, ⛔ decrypts. ⛔ Who is asking: the caller's code is `apps/api`'s.
// ⭐ A read that fails THROWS. ⛔ The staff labels' "degrade to empty": it would read "support is being given" for a member who is alive.

import { and, desc, eq, inArray, notInArray, or, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { NO_LATER_ALIVE_FINDING } from '../pool/public-read.js';
import type { ClaimAppealRow } from '../schema/claim_appeals.js';
import { type ClaimLifecycleState, claims } from '../schema/claims.js';
import { type PoolLifecycleState, pools } from '../schema/pools.js';
import { getAppealJourney } from './appeal-read.js';
import { mustPassClaimDoor } from './icp.js';
import { resolveClaimIntakeDoor } from './intake-door.js';
import { isWonAppealStillUnderReview } from './lapse-exception-read.js';
import { REFUSED_OR_UNDER_APPEAL_STATES } from './membership-check-read.js';
import { isClosedHolderGoingAhead, readClosedHolderRefusedBulk, readClosedMemberAliveBulk, readPaymentCommittedClaim } from './one-payment-per-death.js';
import { readFoundAliveHold } from './refile-guard.js';
import { poolStateOfClaim } from './request-step.js';

/** Every answer this module gives. All but `being_reviewed_again` are told only after the claimant's code (DL6). */
export const HELPLINE_ANSWERS = [
  'approved',
  'collection_open',
  'collection_closed',
  'closed_paid_elsewhere',
  'closed_other_goes_ahead',
  'closed_can_file_again',
  'review_won',
  'being_reviewed_again',
] as const;
export type HelplineAnswer = (typeof HELPLINE_ANSWERS)[number];

export interface HelplineAnswerFacts {
  /** A finding on ANY claim of the member recorded since this one was filed; or the finding a `closed` claim, or the one that closed it, carries. */
  readonly foundAlive: boolean;
  readonly state: ClaimLifecycleState;
  readonly appealStatus: ClaimAppealRow['status'] | null;
  /** A won appeal ⛔ good news yet (`isWonAppealStillUnderReview`). */
  readonly stillUnderReview: boolean;
  /** `null` — ⛔ pool for this claim. */
  readonly pool: PoolLifecycleState | null;
  readonly paidOnAnother: boolean;
  /** The claim that closed this one is neither refused (under appeal included) nor closed. */
  readonly holderGoesAhead: boolean;
  /** Every other claim of the death is refused or closed, and a new one would ⛔ be refused. */
  readonly canFileAgain: boolean;
}

/** The table above. `null` — there is nothing to tell here. Pure. */
export function helplineAnswerOf(f: HelplineAnswerFacts): HelplineAnswer | null {
  if (f.foundAlive) return null;
  switch (f.state) {
    case 'state_trustee_approved':
      return 'approved';
    case 'approved':
      if (f.pool === null || f.pool === 'spawned') return 'approved';
      if (f.pool === 'live') return 'collection_open';
      return f.pool === 'closed' ? 'collection_closed' : null;
    case 'closed':
      if (f.paidOnAnother) return 'closed_paid_elsewhere';
      if (f.holderGoesAhead) return 'closed_other_goes_ahead';
      return f.canFileAgain ? 'closed_can_file_again' : null;
    case 'settled':
    case 'denied':
    case 'appeal_stage_1':
    case 'appeal_stage_2':
    case 'appeal_stage_3':
      return null;
    default:
      if (f.appealStatus !== 'reversed') return null;
      return f.stillUnderReview ? 'being_reviewed_again' : 'review_won';
  }
}

async function readPoolState(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<PoolLifecycleState | null> {
  const rows = await db
    .selectDistinct({ state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), eq(pools.claimCaseId, claimCaseId)));
  return poolStateOfClaim(rows.map((r) => r.state));
}

/**
 * *"You can now file a request again."* — true only if a new request would ⛔ be refused when it is filed (`-767`, *Our reading*).
 *   · a closure for no response needs a recorded confirmation, which the helpline records on the same page: ⛔ in the way;
 *   · a member found alive on an EARLIER claim: every new one waits for a District Admin (Story 6.22f), whom the helpline is ⛔: in the way.
 */
async function canFileAgain(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, memberId: MemberId): Promise<boolean> {
  if (!(await readClosedHolderRefusedBulk(db, pariwarId, [claimCaseId])).has(claimCaseId.toLowerCase())) return false;
  if ((await mustPassClaimDoor(db, pariwarId, memberId)) && (await resolveClaimIntakeDoor(db, memberId)).kind === 'refused') return false;
  const hold = await readFoundAliveHold(db, pariwarId, memberId);
  return hold === null || hold.confirmationId !== null;
}

interface Row {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly currentState: ClaimLifecycleState;
  readonly noLaterAliveFinding: boolean;
}

/** ⚠ `NO_LATER_ALIVE_FINDING` names the bare `"claims"`: every select of these columns is from `claims`, ⛔ aliased. */
const ROW = { claimCaseId: claims.claimCaseId, deceasedMemberId: claims.deceasedMemberId, currentState: claims.currentState, noLaterAliveFinding: NO_LATER_ALIVE_FINDING };

/** The facts of one claim — only those its state asks for; the others stand at "no". */
async function answerFor(db: Db, pariwarId: PariwarId, row: Row): Promise<HelplineAnswer | null> {
  const { claimCaseId, deceasedMemberId, currentState: state } = row;
  const nothing: HelplineAnswerFacts = {
    foundAlive: false, state, appealStatus: null, stillUnderReview: false, pool: null, paidOnAnother: false, holderGoesAhead: false, canFileAgain: false,
  };
  if (!row.noLaterAliveFinding || (await readClosedMemberAliveBulk(db, pariwarId, [claimCaseId])).has(claimCaseId.toLowerCase())) {
    return helplineAnswerOf({ ...nothing, foundAlive: true });
  }
  if (state === 'approved') return helplineAnswerOf({ ...nothing, pool: await readPoolState(db, pariwarId, claimCaseId) });
  if (state === 'closed') {
    return helplineAnswerOf({
      ...nothing,
      paidOnAnother: (await readPaymentCommittedClaim(db, pariwarId, deceasedMemberId, claimCaseId)) !== null,
      holderGoesAhead: await isClosedHolderGoingAhead(db, pariwarId, claimCaseId),
      canFileAgain: await canFileAgain(db, pariwarId, claimCaseId, deceasedMemberId),
    });
  }
  return helplineAnswerOf({
    ...nothing,
    appealStatus: (await getAppealJourney(db, pariwarId, claimCaseId))?.status ?? null,
    stillUnderReview: await isWonAppealStillUnderReview(db, pariwarId, row),
  });
}

/** What there is to tell about ONE request now. `null` — nothing, or ⛔ such claim in this Pariwar. */
export async function readHelplineAnswer(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<HelplineAnswer | null> {
  const [row] = await db.select(ROW).from(claims).where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId))).limit(1);
  return row === undefined ? null : answerFor(db, pariwarId, row);
}

export interface HelplineAnswerRow {
  readonly claimCaseId: ClaimId;
  readonly createdAt: Date;
  readonly answer: HelplineAnswer;
}

/** The states with an answer of their own; any other counts only with a won appeal. */
const ANSWERED_STATES = ['state_trustee_approved', 'approved', 'closed'] as const;
const CANDIDATES_CAP = 50;
const ANSWERS_CAP = 10;

/**
 * The member's requests that have an answer to tell, newest first, at most 10. ⭐ The 10 are counted over ANSWERS: a request with nothing to tell ⛔ pushes out
 * one that has. ⛔ PII: ids and dates, and which answer — which the API ⛔ sends (DL3).
 */
export async function listHelplineAnswers(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<HelplineAnswerRow[]> {
  const wonAppeal = sql`EXISTS (
    SELECT 1 FROM claim_appeals ha_a
     WHERE ha_a.pariwar_id = "claims"."pariwar_id"
       AND ha_a.claim_case_id = "claims"."claim_case_id"
       AND ha_a.status = 'reversed'
  )`;
  const rows = await db
    .select({ ...ROW, createdAt: claims.createdAt })
    .from(claims)
    .where(
      and(
        eq(claims.pariwarId, pariwarId),
        eq(claims.deceasedMemberId, memberId),
        or(inArray(claims.currentState, [...ANSWERED_STATES]), and(notInArray(claims.currentState, [...REFUSED_OR_UNDER_APPEAL_STATES]), wonAppeal)),
      ),
    )
    .orderBy(desc(claims.createdAt), desc(claims.claimCaseId))
    .limit(clampLimit(CANDIDATES_CAP, { default: CANDIDATES_CAP, cap: CANDIDATES_CAP }));
  const out: HelplineAnswerRow[] = [];
  for (const row of rows) {
    const answer = await answerFor(db, pariwarId, row);
    if (answer !== null) out.push({ claimCaseId: row.claimCaseId, createdAt: row.createdAt, answer });
    if (out.length === ANSWERS_CAP) break;
  }
  return out;
}
