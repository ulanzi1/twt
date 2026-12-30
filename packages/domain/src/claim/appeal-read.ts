// Appeal read accessors — Story 6.16 (Task 7/8). Transport-free, scope-safe, clamped reads.
//
//   · getAppealJourney            — the claim's single appeal-journey anchor (D-F: ≤1), or undefined.
//   · getAppealPanel              — the live Stage-2 panel session + its live votes (the admin panel surface).
//   · getAppealDecisionsByReviewer — the AC6 "reviewer + stage + time_range" audit transcript (bounded,
//     clamped, scope-respecting, indexed on the non-PII (reviewer_actor_id, stage, decided_at) columns).
//   · listOpenAppealCasesForPariwar — Story 10.11 (D5): the Pariwar-WIDE open-journey list the Trustee-Lite
//     aggregator reads. The three 6.16 reads are all narrow (per-claim, per-claim, per-reviewer); none
//     aggregates open cases at a trustee's scope, which is why 10.11 adds exactly one read and adds it HERE
//     rather than in a new `appeal-queue.ts` module.
//   · listAppealCasesForStaff     — ⭐ Story 6.16a (DL2): the appeal page's two lists, each person's own, paged by keyset.
//   · readRefusalUnderAppeal      — ⭐ Story 6.16a (DL4): who refused the claim, when, why and in what words (ciphertext AS STORED).
//   · readRefusalReviewed         — ⭐ Story 6.43 (AC16): the refusal a review was ABOUT, for whoever decides the claim anew.
//   · listAppealDecisions / wasAppealDecidedByTrustee — ⭐ Story 6.16a (DL4, DL15): the earlier steps; and whether they are a trustee's.
//   · resolveEligibleAppealPanel / listAppealReviewers — ⭐ Story 6.16a (DL6, DL7): people by NAME, ⛔ a typed id.
//
// Claim STATE is ALWAYS derived from event replay (via getClaimCase / the reducer), NEVER these tables.

import { type SQL, and, asc, desc, eq, gte, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import { type Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { defaultRoleBundles, hasPermission, type EffectiveGrant } from '../rbac/index.js';
import { claimAppeals, type ClaimAppealRow } from '../schema/claim_appeals.js';
import { claimAppealDecisions, type ClaimAppealDecisionRow } from '../schema/claim_appeal_decisions.js';
import {
  type ClaimAppealPanelSessionRow,
  claimAppealPanelSessions,
} from '../schema/claim_appeal_panel_sessions.js';
import { type ClaimAppealPanelVoteRow, claimAppealPanelVotes } from '../schema/claim_appeal_panel_votes.js';
import { claimR9Votes } from '../schema/claim_r9_votes.js';
import { claimR9VotingSessions } from '../schema/claim_r9_voting_sessions.js';
import { claimStateTrusteeDecisions } from '../schema/claim_state_trustee_decisions.js';
import { claimVerifierDecisions } from '../schema/claim_verifier_decisions.js';
import { claims } from '../schema/claims.js';
import { roleGrants } from '../schema/role_grants.js';
import { users } from '../schema/users.js';
import { type AppealStage } from './appeal.js';
import { tookPartInClaimSql } from './appeal-eligibility.js';
import { reviewAskedAtSql } from './appeal-family-sent.js';
import { type AppealNextStep, appealWork } from './appeal-work.js';
import { latestPostingDistrictSql } from './fraud-flag-approval.js';
import { type LapseListCursor, type LapsePage, trusteeDecidesAppeal } from './lapse-exception-read.js';
import { REFUSED_OR_UNDER_APPEAL_STATES, standingDenialEventSql } from './membership-check-read.js';

/** Default + hard ceiling for the AC6 audit-query page (forced pagination + the domain limit-clamp gate). */
const AUDIT_QUERY_DEFAULT = 50;
const AUDIT_QUERY_CAP = 500;

/** Default/cap for the Story 10.11 Pariwar-wide open-appeal scan (mirrors the r9-voting queue ceiling). */
const OPEN_APPEALS_DEFAULT = 50;
const OPEN_APPEALS_CAP = 200;

/** The claim's single appeal-journey anchor (the unconditional-unique guarantees ≤1), or undefined. */
export async function getAppealJourney(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<ClaimAppealRow | undefined> {
  const rows = await db
    .select()
    .from(claimAppeals)
    .where(and(eq(claimAppeals.pariwarId, pariwarId), eq(claimAppeals.claimCaseId, claimCaseId)))
    .limit(1);
  return rows[0];
}

export interface AppealPanelModel {
  session: ClaimAppealPanelSessionRow | undefined;
  votes: ClaimAppealPanelVoteRow[];
}

/** The live Stage-2 panel session + its live votes (the admin panel surface). Empty votes when no session. */
export async function getAppealPanel(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<AppealPanelModel> {
  const sessions = await db
    .select()
    .from(claimAppealPanelSessions)
    .where(
      and(
        eq(claimAppealPanelSessions.pariwarId, pariwarId),
        eq(claimAppealPanelSessions.claimCaseId, claimCaseId),
        isNull(claimAppealPanelSessions.supersededAt),
      ),
    )
    .limit(1);
  const session = sessions[0];
  if (!session) return { session: undefined, votes: [] };

  const votes = await db
    .select()
    .from(claimAppealPanelVotes)
    .where(and(eq(claimAppealPanelVotes.sessionId, session.sessionId), isNull(claimAppealPanelVotes.supersededAt)))
    .orderBy(desc(claimAppealPanelVotes.castAt))
    .limit(clampLimit(100, { default: 100, cap: 100 }));
  return { session, votes };
}

// ── The Pariwar-wide open-journey list (Story 10.11, D5) ──────────────────────────────────────

/**
 * ONE open appeal journey, as the Trustee-Lite aggregator reads it (Story 10.11, D5). NON-PII: ids,
 * the current stage, and the stage-entry instant — no rationale, no ciphertext, no identity.
 */
export interface OpenAppealCase {
  readonly appealId: string;
  readonly claimCaseId: string;
  readonly deceasedMemberId: string;
  /** The journey's current stage — selects which `DEFAULT_APPEAL_STAGE_SLA_DAYS` entry applies. */
  readonly stage: AppealStage;
  /**
   * When the journey ENTERED its current stage — the anchor the 10.11 AC2 deadline derives from
   * (`stageEnteredAt + SLA_DAYS[stage]`).
   *
   * This is `updated_at`, and that is exact rather than approximate: both stage-advance write-paths
   * set `current_stage` and `updated_at: now()` in the SAME statement (`appeal-persist.ts:406`
   * 1→2, `appeal-panel-persist.ts:633` 2→3), and at creation `updated_at` defaults equal to
   * `created_at` with `current_stage: '1'`. So the column always names the instant the CURRENT
   * stage began. No other write-path touches this table.
   */
  readonly stageEnteredAt: Date;
  /** When the journey was first initiated (Stage-1 entry) — context, not the SLA anchor. */
  readonly initiatedAt: Date;
  readonly initiatedOnBehalf: boolean;
}

/**
 * Every OPEN appeal journey in the Pariwar (Story 10.11, D5) — `status = 'open'`, oldest-stage-entry
 * first, scope-safe (RLS + an explicit `pariwar_id` predicate) and `clampLimit`ed.
 *
 * Terminal journeys (`reversed` / `upheld_final`) are excluded: they need no trustee attention, which
 * is the whole selection criterion of the aggregator this feeds. Uses `claim_appeals_pariwar_id_idx`;
 * it does NOT perturb `getAppealDecisionsByReviewer`'s `(reviewer_actor_id, stage, decided_at)` index
 * usage — that read is over a different table (`claim_appeal_decisions`).
 */
// ⭐ Story 6.39c (DL7; Task 5.2) — ⛔ an appeal only a trustee decides (a lapsed membership): it is on the trustees' own list, and nobody here could act on it.
// The exact question (`trusteeDecidesAppeal`) is asked only where the live check says lapsed; a page that loses some reads on, so none is hidden behind them.
export async function listOpenAppealCasesForPariwar(
  db: Db,
  pariwarId: PariwarId,
  opts: { limit?: number } = {},
): Promise<OpenAppealCase[]> {
  const limit = clampLimit(opts.limit, { default: OPEN_APPEALS_DEFAULT, cap: OPEN_APPEALS_CAP });
  const open: OpenAppealCase[] = [];
  for (let offset = 0; ; offset += limit) {
    const rows = await readOpenAppealRows(db, pariwarId, limit, offset);
    for (const { currentState, checkSaysLapsed, ...row } of rows) {
      if (await isTrusteesOpenAppeal(db, pariwarId, { claimCaseId: row.claimCaseId as ClaimId, deceasedMemberId: row.deceasedMemberId as MemberId, currentState, checkSaysLapsed })) continue;
      open.push(row);
      if (open.length === limit) return open;
    }
    if (rows.length < limit) return open;
  }
}

/** Does the claim's LIVE check name a lapse? The cheap half of {@link isTrusteesOpenAppeal}, over a caller's own claim columns. */
function liveCheckSaysLapsedSql(pariwarId: SQL, claimCaseId: SQL): SQL<boolean> {
  return sql<boolean>`EXISTS (
        SELECT 1 FROM claim_membership_checks oal_mc
         WHERE oal_mc.pariwar_id = ${pariwarId} AND oal_mc.claim_case_id = ${claimCaseId}
           AND oal_mc.superseded_at IS NULL AND oal_mc.grace_expired_event_id IS NOT NULL)`;
}

/** ⭐ THE exclusion both open-appeal lists make (Story 6.39c Task 5.2; Story 6.16a Task 3.2): an appeal only a trustee decides is on the trustees' own list. */
async function isTrusteesOpenAppeal(
  db: Db,
  pariwarId: PariwarId,
  row: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string; readonly checkSaysLapsed: boolean },
): Promise<boolean> {
  return row.checkSaysLapsed && (await trusteeDecidesAppeal(db, pariwarId, row));
}

async function readOpenAppealRows(
  db: Db,
  pariwarId: PariwarId,
  limit: number,
  offset: number,
): Promise<(OpenAppealCase & { readonly currentState: string; readonly checkSaysLapsed: boolean })[]> {
  return db
    .select({
      currentState: claims.currentState,
      checkSaysLapsed: liveCheckSaysLapsedSql(sql`${claimAppeals.pariwarId}`, sql`${claimAppeals.claimCaseId}`),
      appealId: claimAppeals.appealId,
      claimCaseId: claimAppeals.claimCaseId,
      deceasedMemberId: claims.deceasedMemberId,
      stage: claimAppeals.currentStage,
      stageEnteredAt: claimAppeals.updatedAt,
      initiatedAt: claimAppeals.createdAt,
      initiatedOnBehalf: claimAppeals.initiatedOnBehalf,
    })
    .from(claimAppeals)
    .innerJoin(
      claims,
      and(eq(claims.claimCaseId, claimAppeals.claimCaseId), eq(claims.pariwarId, claimAppeals.pariwarId)),
    )
    .where(and(eq(claimAppeals.pariwarId, pariwarId), eq(claimAppeals.status, 'open')))
    .orderBy(asc(claimAppeals.updatedAt), asc(claimAppeals.appealId))
    .limit(clampLimit(limit, { default: OPEN_APPEALS_DEFAULT, cap: OPEN_APPEALS_CAP }))
    .offset(offset);
}

// ── ⭐ Story 6.16a — the staff's own two lists (AC2–AC4; DL2) ───────────────────────────────────────────────────────────────────────────────

export const APPEAL_CASES_DEFAULT_LIMIT = 25;
export const APPEAL_CASES_MAX_LIMIT = 100;

/** Which of the three appeal keys the reader holds: review at a DISTRICT, the other two at the Pariwar. */
export interface AppealListViewerKeys {
  readonly reviewAt: (district: string | null) => boolean;
  readonly vote: boolean;
  readonly final: boolean;
}

export interface StaffAppealCase {
  readonly claimCaseId: ClaimId;
  readonly stage: AppealStage;
  /** When the CURRENT step began — `claim_appeals.updated_at` ({@link OpenAppealCase.stageEnteredAt} says why that is exact). */
  readonly stageEnteredAt: Date;
  /** ⛔ `trustee`: those appeals are in nobody's list here. `null` only on a claim whose state and anchor disagree. */
  readonly nextStep: AppealNextStep | null;
  /** The live panel's size and live votes, or `null` when none is chosen. */
  readonly panel: { readonly size: number; readonly cast: number } | null;
}

/**
 * ⭐ DL2 — the open appeals THIS person may open, longest wait in the current step first: `for_you` — they can do its next act now — or `others` — every other one.
 * The two parts never share a row (`appealWork`'s `forViewer` decides, the case page's own answer). ⛔ A name, ⛔ a reason: the list writes no audit line (AC4).
 *
 * ⚠ `isVisible` is REQUIRED: this reads across every district of the Pariwar (`listOpenFraudInvestigations`' rule). It and the part are asked BEFORE the page
 * limit, so rows a person may not see never use up their page. `next` is set exactly when there is at least one more row for them.
 * ⚠ A keyset, ⛔ an offset: `updated_at` MOVES when a step ends, so a position would skip rows.
 */
export async function listAppealCasesForStaff(
  db: Db,
  pariwarId: PariwarId,
  opts: {
    readonly part: 'for_you' | 'others';
    readonly limit?: number;
    readonly after?: LapseListCursor | null;
    readonly viewerActorId: string;
    readonly viewerKeys: AppealListViewerKeys;
    readonly isVisible: (row: { readonly district: string | null }) => boolean;
  },
): Promise<LapsePage<StaffAppealCase>> {
  const limit = clampLimit(opts.limit, { default: APPEAL_CASES_DEFAULT_LIMIT, cap: APPEAL_CASES_MAX_LIMIT });
  const scanBatch = Math.max(limit + 1, APPEAL_CASES_DEFAULT_LIMIT);
  const items: StaffAppealCase[] = [];
  let after = opts.after ?? null;
  for (;;) {
    const result = await db.execute<{
      appeal_id: string;
      claim_case_id: string;
      deceased_member_id: string;
      current_state: string;
      current_stage: AppealStage;
      entered_exact: string;
      district: string | null;
      check_says_lapsed: boolean;
      panel_actor_ids: string[] | null;
      quorum_required: number | null;
      panel_closed: boolean | null;
      voted_actor_ids: string[];
      took_part: boolean;
    }>(sql`
      SELECT a.appeal_id, a.claim_case_id, c.deceased_member_id, c.current_state::text AS current_state, a.current_stage::text AS current_stage,
             a.updated_at::text AS entered_exact,
             ${latestPostingDistrictSql(sql`c.pariwar_id`, sql`c.deceased_member_id`)} AS district,
             ${liveCheckSaysLapsedSql(sql`a.pariwar_id`, sql`a.claim_case_id`)} AS check_says_lapsed,
             s.panel_actor_ids, s.quorum_required, (s.outcome IS NOT NULL) AS panel_closed,
             ARRAY(SELECT v.voter_actor_id FROM claim_appeal_panel_votes v
                    WHERE v.pariwar_id = a.pariwar_id AND v.session_id = s.session_id AND v.superseded_at IS NULL) AS voted_actor_ids,
             ${tookPartInClaimSql(sql`a.pariwar_id`, sql`a.claim_case_id`, sql`${opts.viewerActorId}::text`)} AS took_part
        FROM claim_appeals a
        JOIN claims c ON c.pariwar_id = a.pariwar_id AND c.claim_case_id = a.claim_case_id
        LEFT JOIN claim_appeal_panel_sessions s ON s.pariwar_id = a.pariwar_id AND s.claim_case_id = a.claim_case_id AND s.superseded_at IS NULL
       WHERE a.pariwar_id = ${pariwarId}::uuid
         AND a.status = 'open'
         ${after === null ? sql`` : sql`AND (a.updated_at, a.appeal_id) > (${after.at}::timestamptz, ${after.id}::uuid)`}
       ORDER BY a.updated_at ASC, a.appeal_id ASC
       LIMIT ${clampLimit(scanBatch, { default: APPEAL_CASES_DEFAULT_LIMIT, cap: APPEAL_CASES_MAX_LIMIT + 1 })}
    `);
    const rows = result.rows ?? [];
    for (const row of rows) {
      const claim = { claimCaseId: row.claim_case_id as ClaimId, deceasedMemberId: row.deceased_member_id as MemberId, currentState: row.current_state, checkSaysLapsed: row.check_says_lapsed };
      if (opts.isVisible({ district: row.district }) && !(await isTrusteesOpenAppeal(db, pariwarId, claim))) {
        const work = appealWork({
          claimState: row.current_state,
          trusteeDecides: false,
          panel:
            row.panel_actor_ids === null
              ? null
              : { panelActorIds: row.panel_actor_ids, quorumRequired: row.quorum_required!, closed: row.panel_closed === true, votedActorIds: row.voted_actor_ids },
          viewer: {
            actorId: opts.viewerActorId,
            holdsReview: opts.viewerKeys.reviewAt(row.district),
            holdsVote: opts.viewerKeys.vote,
            holdsFinal: opts.viewerKeys.final,
            tookPart: row.took_part,
          },
        });
        if (work.forViewer === (opts.part === 'for_you')) {
          // One more of theirs than the page holds ⇒ there is a next page, starting after the last row read before it.
          if (items.length === limit) return { items, next: after };
          items.push({
            claimCaseId: claim.claimCaseId,
            stage: row.current_stage,
            stageEnteredAt: new Date(row.entered_exact),
            nextStep: work.nextStep,
            panel: row.current_state === 'appeal_stage_2' && row.panel_actor_ids !== null ? { size: row.panel_actor_ids.length, cast: row.voted_actor_ids.length } : null,
          });
        }
      }
      after = { at: row.entered_exact, id: row.appeal_id };
    }
    if (rows.length < scanBatch) return { items, next: null };
  }
}

// ── ⭐ Story 6.16a — why the claim was refused (AC5; DL4) ───────────────────────────────────────────────────────────────────────────────────

/** The refusal that stands on a claim that is refused, or refused and under appeal. Ciphertext AS STORED: the route decrypts after authorizing. */
export type RefusalUnderAppeal =
  | {
      readonly kind: 'one_person';
      /** Whose desk it came from. It also says which field class the note is under: `district_admin` ⇒ the verifier's, every other ⇒ the trustee's. */
      readonly office: 'district_admin' | 'escalation' | 'final_vote' | 'super_admin';
      readonly byDisplay: string;
      readonly at: Date;
      readonly reasonCode: string | null;
      readonly noteCiphertext: string | null;
    }
  | {
      readonly kind: 'r9_panel';
      readonly at: Date;
      readonly approveCount: number;
      readonly denyCount: number;
      /** Each live "no" vote, in the order cast. */
      readonly denials: readonly { readonly byDisplay: string; readonly noteCiphertext: string }[];
    };

/** The chains of `correction-closure.ts` a SUPER ADMIN writes; every other `claim.state_trustee_denied` is a Pariwar Admin's. */
const SUPER_ADMIN_DENIAL_TRIGGERS = ['correction_super_admin_refusal', 'correction_closure_super_admin'];

/**
 * ⭐ DL4 — who refused the claim, when, why and in what words. The refusal is {@link standingDenialEventSql}'s, the walk `readStandingRefusal` makes, so a claim refused
 * again after a won appeal shows the SECOND refusal. A claim closed while refused still shows it.
 * `null` — no refusal stands (the appeal was won and the claim is ⛔ refused now).
 */
export async function readRefusalUnderAppeal(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<RefusalUnderAppeal | null> {
  const result = await db.execute<{ event_type: string; payload: Record<string, unknown>; occurred_at: Date | string }>(sql`
    SELECT d.event_type, d.payload, d.occurred_at
      FROM claims c, LATERAL (${standingDenialEventSql(pariwarId, claimCaseId)}) d
     WHERE c.pariwar_id = ${pariwarId}::uuid
       AND c.claim_case_id = ${claimCaseId}::uuid
       AND (c.current_state IN (${sql.join(REFUSED_OR_UNDER_APPEAL_STATES.map((s) => sql`${s}`), sql`, `)})
         -- A claim CLOSED while it was refused or under appeal: the appeal was never won. The close event says where it was closed from.
         OR (c.current_state = 'closed' AND EXISTS (
               SELECT 1 FROM events_log rc_e
                WHERE rc_e.pariwar_id = c.pariwar_id AND rc_e.stream_id = c.claim_case_id AND rc_e.event_type = 'claim.closed'
                  AND rc_e.payload->>'from_state' IN (${sql.join(REFUSED_OR_UNDER_APPEAL_STATES.map((s) => sql`${s}`), sql`, `)}))))
  `);
  const denial = result.rows?.[0];
  if (!denial) return null;

  if (denial.event_type === 'claim.r9_outcome') {
    const denials = await db
      .select({ byDisplay: claimR9Votes.voterDisplay, noteCiphertext: claimR9Votes.rationaleCiphertext })
      .from(claimR9Votes)
      .innerJoin(
        claimR9VotingSessions,
        and(eq(claimR9VotingSessions.sessionId, claimR9Votes.sessionId), eq(claimR9VotingSessions.pariwarId, claimR9Votes.pariwarId), isNull(claimR9VotingSessions.supersededAt)),
      )
      .where(and(eq(claimR9Votes.pariwarId, pariwarId), eq(claimR9Votes.claimCaseId, claimCaseId), eq(claimR9Votes.vote, 'deny'), isNull(claimR9Votes.supersededAt)))
      .orderBy(asc(claimR9Votes.castAt), asc(claimR9Votes.voteId));
    return {
      kind: 'r9_panel',
      at: new Date(denial.occurred_at),
      approveCount: Number(denial.payload['approve_count']),
      denyCount: Number(denial.payload['deny_count']),
      denials,
    };
  }

  // The same rows, in the same order of preference, as `readStandingRefusal`'s CASE.
  if (denial.event_type === 'claim.verifier_denied') {
    const [v] = await db
      .select({
        byDisplay: claimVerifierDecisions.actorDisplay,
        at: claimVerifierDecisions.decidedAt,
        reasonCode: claimVerifierDecisions.reasonCode,
        noteCiphertext: claimVerifierDecisions.rationaleCiphertext,
      })
      .from(claimVerifierDecisions)
      .where(
        and(
          eq(claimVerifierDecisions.pariwarId, pariwarId),
          eq(claimVerifierDecisions.claimCaseId, claimCaseId),
          eq(claimVerifierDecisions.outcome, 'denied'),
          isNull(claimVerifierDecisions.supersededAt),
        ),
      )
      .limit(1);
    if (v) return { kind: 'one_person', office: 'district_admin', ...v };
  }
  const fromVerifier = denial.event_type === 'claim.verifier_denied';
  if (!fromVerifier && denial.event_type !== 'claim.state_trustee_denied') return null;
  const [t] = await db
    .select({
      byDisplay: claimStateTrusteeDecisions.actorDisplay,
      at: claimStateTrusteeDecisions.decidedAt,
      reasonCode: claimStateTrusteeDecisions.reasonCode,
      noteCiphertext: claimStateTrusteeDecisions.rationaleCiphertext,
    })
    .from(claimStateTrusteeDecisions)
    .where(
      and(
        eq(claimStateTrusteeDecisions.pariwarId, pariwarId),
        eq(claimStateTrusteeDecisions.claimCaseId, claimCaseId),
        eq(claimStateTrusteeDecisions.phase, fromVerifier ? 'escalation_resolution' : 'frozen_vote'),
        eq(claimStateTrusteeDecisions.outcome, 'denied'),
        isNull(claimStateTrusteeDecisions.supersededAt),
      ),
    )
    .limit(1);
  if (!t) return null;
  const office = fromVerifier ? 'escalation' : SUPER_ADMIN_DENIAL_TRIGGERS.includes(String(denial.payload['trigger'])) ? 'super_admin' : 'final_vote';
  return { kind: 'one_person', office, ...t };
}

/**
 * ⭐ Story 6.43 (DL22, AC16; F20) — the refusal THE REVIEW WAS ABOUT, for whoever decides anew: before the next vote, after it, and after an undone approval.
 * {@link readRefusalUnderAppeal} answers `null` there, because the claim is ⛔ refused any more, and it reads LIVE rows, which the next vote (`retireVoteAfterReversal`)
 * and `undoFinalApproval` supersede. So: the same walk ({@link standingDenialEventSql}) up to the event the review was opened on, and the newest `denied` row of that
 * office written before the review, superseded or not. For R9: the session that ended `denied`, and each member's LAST vote in it.
 * ⚠ Ask the old one FIRST: a claim refused AGAIN shows its newest refusal. `null` — ⛔ a review on the claim.
 */
export async function readRefusalReviewed(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<RefusalUnderAppeal | null> {
  const [p, c] = [sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`];
  const [review] = (
    await db.execute<{ event_type: string; payload: Record<string, unknown>; asked_at: string }>(sql`
      SELECT d.event_type, d.payload, (${reviewAskedAtSql(sql`rr_a`)})::text AS asked_at
        FROM claim_appeals rr_a, LATERAL (${standingDenialEventSql(pariwarId, claimCaseId, sql`rr_a.denial_event_version`)}) d
       WHERE rr_a.pariwar_id = ${p} AND rr_a.claim_case_id = ${c}`)
  ).rows;
  if (!review) return null;
  const before = sql`${review.asked_at}::timestamptz`;

  if (review.event_type === 'claim.r9_outcome') {
    const [session] = (
      await db.execute<{ session_id: string; finalized_at: Date | string; approve_count: number; deny_count: number }>(sql`
        SELECT session_id, finalized_at, approve_count, deny_count FROM claim_r9_voting_sessions
         WHERE pariwar_id = ${p} AND claim_case_id = ${c} AND outcome = 'denied' AND finalized_at <= ${before}
         ORDER BY finalized_at DESC, session_id DESC LIMIT 1`)
    ).rows;
    if (!session) return null;
    const { rows: denials } = await db.execute<{ voter_display: string; rationale_ciphertext: string }>(sql`
      SELECT v.voter_display, v.rationale_ciphertext FROM claim_r9_votes v
       WHERE v.pariwar_id = ${p} AND v.session_id = ${session.session_id}::uuid AND v.vote = 'deny'
         AND NOT EXISTS (SELECT 1 FROM claim_r9_votes n WHERE n.pariwar_id = v.pariwar_id AND n.supersedes_vote_id = v.vote_id)
       ORDER BY v.cast_at, v.vote_id`);
    return {
      kind: 'r9_panel',
      at: new Date(session.finalized_at),
      approveCount: Number(session.approve_count),
      denyCount: Number(session.deny_count),
      denials: denials.map((v) => ({ byDisplay: v.voter_display, noteCiphertext: v.rationale_ciphertext })),
    };
  }

  // `claim.verifier_denied` is written by the District Admin AND by an escalation's denial: whichever of the two wrote last (`readStandingRefusal`'s CASE, over
  // every row rather than the live one).
  const fromVerifier = review.event_type === 'claim.verifier_denied';
  if (!fromVerifier && review.event_type !== 'claim.state_trustee_denied') return null;
  const [row] = (
    await db.execute<{ desk: 'verifier' | 'trustee'; actor_display: string; decided_at: Date | string; reason_code: string | null; rationale_ciphertext: string | null }>(sql`
      SELECT * FROM (
        SELECT 'verifier' AS desk, actor_display, decided_at, reason_code::text, rationale_ciphertext, created_at, (superseded_at IS NULL) AS live
          FROM claim_verifier_decisions
         WHERE ${fromVerifier} AND pariwar_id = ${p} AND claim_case_id = ${c} AND outcome = 'denied' AND decided_at <= ${before}
        UNION ALL
        SELECT 'trustee', actor_display, decided_at, reason_code::text, rationale_ciphertext, created_at, (superseded_at IS NULL)
          FROM claim_state_trustee_decisions
         WHERE pariwar_id = ${p} AND claim_case_id = ${c} AND outcome = 'denied' AND decided_at <= ${before}
           AND phase = ${fromVerifier ? 'escalation_resolution' : 'frozen_vote'}) r
       ORDER BY decided_at DESC, live DESC, created_at DESC LIMIT 1`)
  ).rows;
  if (!row) return null;
  return {
    kind: 'one_person',
    office:
      row.desk === 'verifier' ? 'district_admin' : fromVerifier ? 'escalation' : SUPER_ADMIN_DENIAL_TRIGGERS.includes(String(review.payload['trigger'])) ? 'super_admin' : 'final_vote',
    byDisplay: row.actor_display,
    at: new Date(row.decided_at),
    reasonCode: row.reason_code,
    noteCiphertext: row.rationale_ciphertext,
  };
}

/** Every step of the claim's appeal decided so far, in order (ciphertext AS STORED). ⛔ Ask {@link wasAppealDecidedByTrustee} first: a trustee's answer is a row here too. */
export async function listAppealDecisions(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<ClaimAppealDecisionRow[]> {
  return db
    .select()
    .from(claimAppealDecisions)
    .where(and(eq(claimAppealDecisions.pariwarId, pariwarId), eq(claimAppealDecisions.claimCaseId, claimCaseId), isNull(claimAppealDecisions.supersededAt)))
    .orderBy(asc(claimAppealDecisions.stage));
}

// ── ⭐ Story 6.16a — an appeal a trustee decided stays theirs (DL15; F17) ───────────────────────────────────────────────────────────────────

/**
 * Did a TRUSTEE decide this claim's appeal? The lasting mark is `claim.lapse_exception_decided` made FROM step 1, whatever its answer: `trusteeDecidesAppeal` answers only
 * while the claim is at step 1, and the answer itself is written as an ordinary step 1 row. The same event from another state is a decision made AFTER an ordinary
 * appeal, and hides nothing. The arguments are the caller's own columns.
 */
function trusteeDecidedAppealSql(pariwarId: SQL, claimCaseId: SQL): SQL<boolean> {
  return sql<boolean>`EXISTS (
    SELECT 1 FROM events_log tda_e
     WHERE tda_e.pariwar_id = ${pariwarId}
       AND tda_e.stream_id = ${claimCaseId}
       AND tda_e.event_type = 'claim.lapse_exception_decided'
       AND tda_e.payload->>'from_state' = 'appeal_stage_1')`;
}

export async function wasAppealDecidedByTrustee(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<boolean> {
  const result = await db.execute<{ decided: boolean }>(sql`SELECT ${trusteeDecidedAppealSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`)} AS decided`);
  return result.rows?.[0]?.decided === true;
}

/** Leaves out a trustee's answer on a lapse — in BOTH reads of DL7, the names and the decisions. */
const notATrusteesAnswer = (): SQL =>
  sql`NOT (${claimAppealDecisions.stage} = '1' AND ${trusteeDecidedAppealSql(sql`${claimAppealDecisions.pariwarId}`, sql`${claimAppealDecisions.claimCaseId}`)})`;

// ── ⭐ Story 6.16a — people by name (AC10; DL6, DL7) ───────────────────────────────────────────────────────────────────────────────────────

/** The panel-membership credential (`appeal-panel-persist.ts` asks the same key of every member at the open). */
const APPEAL_VOTE_KEY = 'claim.appeal_vote';

export interface EligibleAppealPanelist {
  readonly actorId: string;
  readonly displayName: string;
  /** They decided or voted on THIS claim ({@link tookPartInClaimSql}). ⛔ It stops nobody: whether they may sit is counsel's question. */
  readonly tookPart: boolean;
}

/**
 * Who may sit on this claim's panel: active, with a display name, holding `claim.appeal_vote` at the Pariwar. An account with no name is not
 * offered, because a panel member's decision is saved under it. The roles are a pre-filter; the VERDICT is `hasPermission`, what `assertPanelAuthorized` asks at the open. By name.
 * ⚠ Read under the Pariwar's scope transaction: `role_grants` is RLS-scoped, so a Super Admin counts only with a grant row in this Pariwar.
 */
export async function resolveEligibleAppealPanel(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<EligibleAppealPanelist[]> {
  const roles = defaultRoleBundles.filter((b) => (b.permissions as readonly string[]).includes(APPEAL_VOTE_KEY)).map((b) => b.role);
  if (roles.length === 0) return [];
  const rows = await db
    .select({
      actorId: users.id,
      displayName: users.displayName,
      role: roleGrants.role,
      pariwarId: roleGrants.pariwarId,
      scopeDimension: roleGrants.scopeDimension,
      scopeValue: roleGrants.scopeValue,
      tookPart: tookPartInClaimSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`, sql`${users.id}::text`),
    })
    .from(roleGrants)
    .innerJoin(users, eq(users.id, roleGrants.userId))
    .where(
      and(
        eq(roleGrants.pariwarId, pariwarId),
        inArray(roleGrants.role, roles),
        eq(users.status, 'active'),
        isNotNull(users.displayName),
        sql`btrim(${users.displayName}) <> ''`,
      ),
    )
    .orderBy(asc(users.id))
    .limit(500);
  const people = new Map<string, EligibleAppealPanelist & { readonly grants: EffectiveGrant[] }>();
  for (const { actorId, displayName, tookPart, ...grant } of rows) {
    const person = people.get(actorId) ?? { actorId, displayName: displayName!, tookPart, grants: [] };
    person.grants.push(grant);
    people.set(actorId, person);
  }
  return [...people.values()]
    .filter((p) => hasPermission(p.grants, APPEAL_VOTE_KEY, { dimension: 'pariwar', value: pariwarId, pariwarId }))
    .map(({ actorId, displayName, tookPart }) => ({ actorId, displayName, tookPart }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName) || (a.actorId < b.actorId ? -1 : 1));
}

/** The people who have decided a step of an appeal here, each with the name saved with their LATEST decision. ⛔ A trustee's answer on a lapse (DL15). */
export async function listAppealReviewers(db: Db, pariwarId: PariwarId): Promise<{ readonly actorId: string; readonly displayName: string }[]> {
  const rows = await db
    .selectDistinctOn([claimAppealDecisions.reviewerActorId], { actorId: claimAppealDecisions.reviewerActorId, displayName: claimAppealDecisions.reviewerDisplay })
    .from(claimAppealDecisions)
    .where(and(eq(claimAppealDecisions.pariwarId, pariwarId), notATrusteesAnswer()))
    .orderBy(asc(claimAppealDecisions.reviewerActorId), desc(claimAppealDecisions.decidedAt), desc(claimAppealDecisions.appealDecisionId))
    .limit(500);
  return rows.sort((a, b) => a.displayName.localeCompare(b.displayName) || (a.actorId < b.actorId ? -1 : 1));
}

export interface AppealDecisionsByReviewerOpts {
  stage?: AppealStage;
  sinceDays?: number;
  limit?: number;
  /** The "now" instant to window against — passed in (Date.now() is unavailable in some contexts). */
  now: Date;
}

/**
 * The AC6 audit transcript — every appeal decision by a reviewer, optionally filtered by stage, within a
 * time window, bounded + clamped. Rows carry the rationale ciphertext (the route decrypts AFTER
 * authorization). Uses the (reviewer_actor_id, stage, decided_at) index.
 */
export async function getAppealDecisionsByReviewer(
  db: Db,
  pariwarId: PariwarId,
  reviewerActorId: string,
  opts: AppealDecisionsByReviewerOpts,
): Promise<ClaimAppealDecisionRow[]> {
  const sinceDays = opts.sinceDays ?? 180;
  const since = new Date(opts.now.getTime() - sinceDays * 24 * 60 * 60 * 1000);
  const conditions = [
    eq(claimAppealDecisions.pariwarId, pariwarId),
    eq(claimAppealDecisions.reviewerActorId, reviewerActorId),
    gte(claimAppealDecisions.decidedAt, since),
    // ⭐ Story 6.16a (DL15) — ⛔ a trustee's answer on a lapse: it is on the trustees' own page.
    notATrusteesAnswer(),
  ];
  if (opts.stage) conditions.push(eq(claimAppealDecisions.stage, opts.stage));
  return db
    .select()
    .from(claimAppealDecisions)
    .where(and(...conditions))
    .orderBy(desc(claimAppealDecisions.decidedAt))
    .limit(clampLimit(opts.limit ?? AUDIT_QUERY_DEFAULT, { default: AUDIT_QUERY_DEFAULT, cap: AUDIT_QUERY_CAP }));
}
