// Survey read-path accessors — Story 10.15 (Task 4; AC1, AC2, AC6, AC7).
//
// ⚠ EVERY dynamic `.limit()` in this file goes through `clampLimit` (the domain-accessor-invariants
// CI gate, [[project_domain_limit_clamp_and_savepoint_retry]] — the gate clamps EVERY dynamic limit,
// not just the ones a reviewer notices).
//
// ── ⛔ THE PII SHIELD LIVES IN THIS FILE (LBD-3) ──────────────────────────────────────────────
// `survey_responses` stores `member_id` in its PRIMARY KEY, because one-response-per-member is
// otherwise unenforceable. Nothing here projects it:
//   · `getSurveyAggregate`   — selects `answers` ONLY, and folds through the pure `aggregateResponses`
//     whose output type has nowhere to put an identifier.
//   · `listFreeTextAnswers`  — projects `{answer_text, submitted_at}` and NOTHING else: no member id,
//     no row id, no stable per-respondent ordinal that could correlate one member's answers across
//     questions.
// ⛔ There is NO accessor in this file — and no route, DTO or screen anywhere in this story — that
// joins a response back to a member. If a "who answered" view is ever wanted it is a NEW story with a
// new key and a DPDPA consent question attached, not a projection widened here.

import { and, asc, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import { noStandingDeathReportSql } from '../claim/death-report.js';
import type { Db } from '../db.js';
import type { LoadedGeoTree } from '../geo-tree/resolver.js';
import type { MemberId, PariwarId, SurveyId } from '../ids/index.js';
import { liftDistrictThroughTree } from '../member-geo/index.js';
import { notRemovedSql } from '../member/moderation/removed.js';
import { clampLimit } from '../pagination.js';
import { memberPostings } from '../schema/member_postings.js';
import { members } from '../schema/members.js';
import { pariwarPassport } from '../schema/pariwar_passport.js';
import type { SurveyDecisionRow } from '../schema/survey_decisions.js';
import { type SurveyRow, type SurveyStatus, surveyResponses, surveys } from '../schema/surveys.js';
import { aggregateResponses } from './aggregate.js';
import { SURVEY_VOTER_STATES, type SurveyAudienceLogger, isMemberInSurveyAudience } from './audience.js';
import { listStandingDecisions } from './decisions.js';
import { SurveyNotFoundError } from './errors.js';
import { isSurveyOpen } from './status.js';
import type { SurveyAggregate, SurveyFreeTextAnswer } from './types.js';
import type { SurveyAudienceScope } from '../schema/surveys.js';
import { type SurveyDecisionHeading, countVotes, decisionHeading, leadingOptionIds, optionSharePct } from './votes.js';
import { hasJoined } from './write.js';

/** A survey by id within the active Pariwar, or `null`. */
export async function getSurvey(db: Db, pariwarId: PariwarId, surveyId: SurveyId): Promise<SurveyRow | null> {
  const rows = await db
    .select()
    .from(surveys)
    .where(and(eq(surveys.pariwarId, pariwarId), eq(surveys.surveyId, surveyId)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * `getSurvey` or `SurveyNotFoundError` (→ 404). The write path's precondition read.
 *
 * ⚠ Also the MEMBER path's answer for a survey in another tenant: RLS scopes the query, so a foreign
 * id simply does not resolve and this raises 404 — never 403 (AC6). A 403 would confirm the row
 * exists, which is exactly what a cross-tenant probe is looking for.
 */
export async function getSurveyOrThrow(db: Db, pariwarId: PariwarId, surveyId: SurveyId): Promise<SurveyRow> {
  const row = await getSurvey(db, pariwarId, surveyId);
  if (!row) throw new SurveyNotFoundError(pariwarId, surveyId);
  return row;
}

export interface ListSurveysOptions {
  /** Filter by the STORED status. ⚠ The DERIVED display state is filtered in the caller — see below. */
  statuses?: readonly SurveyStatus[];
  /** Among drafts: only those that wait for a trustee (`true`), or only those that do not. Stored, so filtered before the page is cut. */
  sent?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * The admin list (AC1). Paginated via `clampLimit` + `offset`; newest window first.
 *
 * ⚠ The AC's "filterable by DERIVED display state" is deliberately NOT a SQL predicate. `scheduled` /
 * `open` / `expired` all share `status='published'` and differ only by the clock, so expressing them
 * in SQL would mean a second implementation of `deriveSurveyDisplayState` written in `now()`
 * comparisons — two authorities on one derivation, drifting the first time either changed
 * ([[project_yogdaan_status_derivation_convention]]). This accessor filters on the STORED status
 * (which is what the `(pariwar_id, status, valid_from)` index serves) and the caller applies the pure
 * derivation. `statuses` is passed to `inArray`, so a display-state filter still narrows the scan:
 * asking for `open` fetches only `published` rows.
 *
 * ⚠ Assert MEMBERSHIP, not counts, in tests over this ([[project_live_db_test_gotchas]]).
 */
export async function listSurveysForPariwar(
  db: Db,
  pariwarId: PariwarId,
  opts: ListSurveysOptions = {},
): Promise<SurveyRow[]> {
  const statuses = opts.statuses;
  return db
    .select()
    .from(surveys)
    .where(
      and(
        eq(surveys.pariwarId, pariwarId),
        statuses && statuses.length > 0 ? inArray(surveys.status, [...statuses]) : undefined,
        opts.sent === undefined ? undefined : opts.sent ? isNotNull(surveys.submittedAt) : isNull(surveys.submittedAt),
      ),
    )
    .orderBy(desc(surveys.validFrom), desc(surveys.createdAt))
    .limit(clampLimit(opts.limit, { default: 30, cap: 200 }))
    .offset(opts.offset ?? 0);
}

// ── What a member sees (Story 7.22) ──────────────────────────────────────────────────────────────────────────────────

/**
 * What ONE member sees of one poll. ⭐ The table of the story, once: the list and the single poll both ask {@link memberPollViewSql}.
 *
 *   · `to_vote`        open, they have not voted      — the question, the choices and what each would mean. ⛔ NO number.
 *   · `voted`          open, they have voted          — the result so far
 *   · `ended`          ended, not decided, voted      — the result
 *   · `decided_voted`  decided, voted                 — the result, the decision, the reason if there is one
 *   · `decided`        decided, did not vote          — the decision and the reason, ⛔ not the shares (DL3 A)
 *   · `stopped`        stopped, they had voted        — that it was stopped, ⛔ without the poll's words
 *
 * Everything else is NOTHING: absent from the list, and the 404 of a poll that does not exist.
 */
export const MEMBER_POLL_VIEWS = ['to_vote', 'voted', 'ended', 'decided_voted', 'decided', 'stopped'] as const;
export type MemberPollView = (typeof MEMBER_POLL_VIEWS)[number];

/** The views in which the member is shown the number of votes and the shares: only after voting (S5 A). */
const SHOWS_RESULT: ReadonlySet<MemberPollView> = new Set(['voted', 'ended', 'decided_voted']);
/** The views in which the member is shown the decision. */
const SHOWS_DECISION: ReadonlySet<MemberPollView> = new Set(['decided_voted', 'decided']);

/**
 * The table above, in SQL, so that the pages of the list are cut AFTER it. NULL = nothing.
 *
 * ⚠ `approved_by_display` is what says that a TRUSTEE approved the poll: it is NULL on a draft, on one that waits, on a discarded one, and on a
 * poll published before Story 7.22, which no trustee stands behind. ⚠ A poll that is not for `members-all` is nobody's (the write path refuses it).
 * ⚠ LITERAL outer qualifiers: an interpolated Column would bind to the inner table's column of the same name
 * ([[project_epic6_drizzle_correlated_subquery_bug]]).
 */
function memberPollViewSql(memberId: MemberId, at: Date) {
  const now = sql`${at.toISOString()}::timestamptz`;
  const voted = sql`EXISTS (SELECT 1 FROM survey_responses r WHERE r.pariwar_id = "surveys"."pariwar_id" AND r.survey_id = "surveys"."survey_id" AND r.member_id = ${memberId}::uuid)`;
  const decided = sql`EXISTS (SELECT 1 FROM survey_decisions d WHERE d.pariwar_id = "surveys"."pariwar_id" AND d.survey_id = "surveys"."survey_id" AND d.approved_at IS NOT NULL)`;
  return sql<MemberPollView | null>`CASE
    WHEN "surveys"."approved_by_display" IS NULL OR "surveys"."audience_scope" <> 'members-all' THEN NULL
    WHEN "surveys"."status" = 'closed' THEN CASE WHEN ${voted} THEN 'stopped' END
    WHEN "surveys"."valid_from" > ${now} THEN NULL
    WHEN "surveys"."valid_until" > ${now} THEN CASE WHEN ${voted} THEN 'voted' ELSE 'to_vote' END
    WHEN ${decided} THEN CASE WHEN ${voted} THEN 'decided_voted' ELSE 'decided' END
    WHEN ${voted} THEN 'ended'
  END`;
}

export interface MemberPollListItem {
  readonly survey: SurveyRow;
  readonly view: MemberPollView;
}

/**
 * The member's polls: the open ones first, then the newest (AC 5, 8, 11). ⛔ No result and no decision in it: those are on the poll itself.
 * Empty for a person who has not joined, or who has left.
 *
 * DELIBERATE (Story 3.14b, -613 DL8; Story 7.22 reading 3): this READ is moderation-blind — a REMOVED member who still holds a session (sign-in is
 * refused only once `termination_access_block` is on) still sees polls here and may vote; only the PUSH leaves them out
 * (`resolveSurveyAudienceMemberIds`). `2026-12-19-618` Q3 A: "only the pushes stop … until the sign-in switch is turned on". Look again at
 * `3.14b-D2` or the switch flip.
 *
 * `at` is the DATABASE's clock (`readClockAfterLock`), as for a vote.
 */
export async function listSurveysForMember(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  at: Date,
  opts: { limit?: number; offset?: number } = {},
): Promise<{ readonly items: MemberPollListItem[]; readonly hasMore: boolean }> {
  if (!(await hasJoined(db, pariwarId, memberId))) return { items: [], hasMore: false };
  // Capped at 199, one below the ceiling of the read itself: "one extra to see whether there is more" must not be cut off by it.
  const limit = clampLimit(opts.limit, { default: 50, cap: 199 });
  const view = memberPollViewSql(memberId, at);
  const rows = await db
    .select({ survey: surveys, view })
    .from(surveys)
    .where(and(eq(surveys.pariwarId, pariwarId), sql`(${view}) IS NOT NULL`))
    // ⚠ `survey_id` last: without a total order a row on the edge of two pages is on both, or on neither.
    .orderBy(
      sql`("surveys"."status" = 'published' AND "surveys"."valid_until" > ${at.toISOString()}::timestamptz) DESC`,
      desc(surveys.validFrom),
      desc(surveys.createdAt),
      desc(surveys.surveyId),
    )
    .limit(clampLimit(limit + 1, { default: 50, cap: 200 }))
    .offset(Math.max(0, opts.offset ?? 0));
  return { items: rows.slice(0, limit).map((r) => ({ survey: r.survey, view: r.view! })), hasMore: rows.length > limit };
}

export interface MemberPollResult {
  readonly votes: number;
  /** In the poll's own order. ⛔ Shares only: S5 A names the shares and the total, not a count for each choice. */
  readonly choices: readonly { readonly optionId: string; readonly sharePct: number }[];
}

export interface MemberPoll extends MemberPollListItem {
  /** Only after voting, and never for a stopped poll. */
  readonly result: MemberPollResult | null;
  readonly decision: { readonly row: SurveyDecisionRow; readonly heading: SurveyDecisionHeading } | null;
}

/** One poll as this member sees it, or `SurveyNotFoundError` (the 404) when that is nothing. */
export async function getSurveyForMember(db: Db, pariwarId: PariwarId, memberId: MemberId, surveyId: SurveyId, at: Date): Promise<MemberPoll> {
  if (!(await hasJoined(db, pariwarId, memberId))) throw new SurveyNotFoundError(pariwarId, surveyId);
  const [row] = await db
    .select({ survey: surveys, view: memberPollViewSql(memberId, at) })
    .from(surveys)
    .where(and(eq(surveys.pariwarId, pariwarId), eq(surveys.surveyId, surveyId)))
    .limit(1);
  if (!row || row.view === null) throw new SurveyNotFoundError(pariwarId, surveyId);
  const { survey, view } = row;
  if (!SHOWS_RESULT.has(view) && !SHOWS_DECISION.has(view)) return { survey, view, result: null, decision: null };

  const count = await countVotes(db, survey);
  const standing = SHOWS_DECISION.has(view) ? (await listStandingDecisions(db, pariwarId, [surveyId])).get(surveyId) : undefined;
  return {
    survey,
    view,
    result: SHOWS_RESULT.has(view)
      ? { votes: count.votes, choices: count.choices.map((c) => ({ optionId: c.optionId, sharePct: optionSharePct(c.count, count.votes) })) }
      : null,
    decision: standing === undefined ? null : { row: standing, heading: decisionHeading(standing.optionIds, leadingOptionIds(count.choices)) },
  };
}

// ── What waits for a trustee (Story 7.22, AC 13) ─────────────────────────────────────────────────────────────────────

/** `approve`: a poll was sent for approval. `decide`: one has ended. `approve_decision`: another trustee entered a decision. */
export const SURVEY_WAITING_KINDS = ['approve', 'decide', 'approve_decision'] as const;
export type SurveyWaitingKind = (typeof SURVEY_WAITING_KINDS)[number];

export interface SurveyWaiting {
  readonly pariwarId: PariwarId;
  readonly displayNameEn: string;
  readonly kind: SurveyWaitingKind;
}

/**
 * What waits for THIS trustee, over many Pariwars, for the lines on every console page. One line per Pariwar and kind, however many polls.
 * ⛔ Not a poll they wrote themselves, ⛔ not a decision they entered: another trustee has to act on those.
 *
 * ⭐ DELIBERATE (checklist family 9): a CROSS-TENANT read on the service connection, where RLS is bypassed. The gate is the CALLER's: it binds
 * `pariwarIds` to the Pariwars where the person holds a `trustee_panel` grant. There is ⛔ no "all": a Super Admin acts on nothing here.
 * RE-EXAMINE when any caller other than the API's `waiting` appears, or when that grant stops being what lets a person act.
 */
export async function listSurveysWaitingFor(db: Db, pariwarIds: readonly string[], actorId: string, at: Date): Promise<SurveyWaiting[]> {
  if (pariwarIds.length === 0) return [];
  const kind = sql<SurveyWaitingKind | null>`CASE
    WHEN "surveys"."submitted_at" IS NOT NULL AND ${actorId}::uuid <> ALL ("surveys"."writer_actor_ids") THEN 'approve'
    WHEN "surveys"."status" = 'published' AND "surveys"."approved_by_display" IS NOT NULL AND "surveys"."valid_until" <= ${at.toISOString()}::timestamptz THEN (
      SELECT CASE WHEN d.decision_id IS NULL THEN 'decide' WHEN d.approved_at IS NULL AND d.entered_by_actor_id <> ${actorId}::uuid THEN 'approve_decision' END
        FROM (SELECT 1) one LEFT JOIN survey_decisions d ON d.survey_id = "surveys"."survey_id" AND d.pariwar_id = "surveys"."pariwar_id" AND d.withdrawn_at IS NULL)
  END`;
  const rows = await db
    .selectDistinct({ pariwarId: surveys.pariwarId, displayNameEn: pariwarPassport.displayNameEn, kind: sql<SurveyWaitingKind>`(${kind})`.as('kind') })
    .from(surveys)
    .innerJoin(pariwarPassport, eq(pariwarPassport.pariwarId, surveys.pariwarId))
    .where(and(inArray(surveys.pariwarId, [...pariwarIds] as PariwarId[]), inArray(surveys.status, ['draft', 'published']), sql`(${kind}) IS NOT NULL`))
    .orderBy(asc(surveys.pariwarId), sql`kind`)
    // At most three lines per Pariwar.
    .limit(clampLimit(pariwarIds.length * SURVEY_WAITING_KINDS.length, { default: 500, cap: 500 }));
  return rows;
}

// ── Who is TOLD of a poll (Story 7.29) ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * The ONE rule for who the Trust itself addresses about a poll, in SQL over "members": they have joined, no death report stands for them, and they
 * are not removed. Both queries of {@link resolveSurveyAudienceMemberIds} (the message) and {@link mayBeAskedToVote} (the pop-up) ask it, so the
 * two cannot differ. ⛔ Not who may VOTE: that is `hasJoined` alone.
 *
 * ⚠ LITERAL outer qualifiers, and the caller selects FROM "members" un-aliased: they keep each fragment's inner tables correlated
 * ([[project_epic6_drizzle_correlated_subquery_bug]]), and are the tenant guard on a login that bypasses RLS.
 */
function askedToVoteSql(pariwarId: PariwarId) {
  return and(
    eq(members.pariwarId, pariwarId),
    inArray(members.state, [...SURVEY_VOTER_STATES]),
    // Story 3.14a (AC2) — a member whose death report stands.
    noStandingDeathReportSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
    // Story 3.14b (AC3) — a REMOVED member (moderation status `terminated`).
    notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`),
  );
}

/**
 * May the app ask THIS member to vote, by a pop-up (AC 10)? ⛔ It gates the invitation only, never the vote and never the list, and the answer is
 * one word: nobody learns from it WHY not. In the member's terms: "Once my death is reported, my phone is not asked to vote."
 */
export async function mayBeAskedToVote(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  const rows = await db
    .select({ memberId: members.memberId })
    .from(members)
    .where(and(askedToVoteSql(pariwarId), eq(members.memberId, memberId)))
    .limit(1);
  return rows.length > 0;
}

/** PURE: may members be told of this poll now? Open, approved by a trustee, and for all members: exactly the polls a member can open and vote in. */
export function isNoticeDue(row: Pick<SurveyRow, 'status' | 'submittedAt' | 'validFrom' | 'validUntil' | 'approvedByDisplay' | 'audienceScope'>, now: Date): boolean {
  return isSurveyOpen(row, now) && row.approvedByDisplay !== null && row.audienceScope === 'members-all';
}

/** The key in `idempotency_keys` that says, once `completed`, that a poll's notice is finished. ⚠ Here, because the check below reads it and the job writes it. */
const SURVEY_NOTICE_DONE_KEY_PREFIX = 'survey.notice.done:';
export const surveyNoticeDoneKey = (surveyId: string): string => `${SURVEY_NOTICE_DONE_KEY_PREFIX}${surveyId}`;

/** The most polls one check takes; the next one takes the rest. */
export const SURVEYS_OWED_NOTICE_MAX = 500;

/**
 * The polls whose notice is due and not finished, the one that opened first at the head. {@link isNoticeDue} in SQL; the job asks it again.
 *
 * ⭐ DELIBERATE (checklist family 9): a CROSS-TENANT read on the service connection, where RLS is bypassed. It is a platform-wide clock, no
 * tenant's act, and returns ids only; the job opens each Pariwar's own scope. The caller checks `smsDelivery.canReadAcrossPariwars` first (a login
 * bound by RLS would find nothing and say nothing). RE-EXAMINE when a request-path caller appears, or when it returns more than ids.
 */
export async function listSurveysOwedNotice(db: Db, at: Date, limit?: number): Promise<{ readonly pariwarId: PariwarId; readonly surveyId: SurveyId }[]> {
  const now = sql`${at.toISOString()}::timestamptz`;
  return db
    .select({ pariwarId: surveys.pariwarId, surveyId: surveys.surveyId })
    .from(surveys)
    .where(
      and(
        eq(surveys.status, 'published'),
        isNotNull(surveys.approvedByDisplay),
        eq(surveys.audienceScope, 'members-all'),
        sql`${surveys.validFrom} <= ${now}`,
        sql`${surveys.validUntil} > ${now}`,
        sql`NOT EXISTS (SELECT 1 FROM idempotency_keys k WHERE k.key = ${SURVEY_NOTICE_DONE_KEY_PREFIX}::text || "surveys"."survey_id"::text AND k.status = 'completed')`,
      ),
    )
    .orderBy(asc(surveys.validFrom), asc(surveys.surveyId))
    .limit(clampLimit(limit, { default: SURVEYS_OWED_NOTICE_MAX, cap: SURVEYS_OWED_NOTICE_MAX }));
}
/**
 * THE fan-out audience read (AC8): which members should be NOTIFIED that this survey opened.
 *
 * ⭐ Every member who has JOINED (`SURVEY_VOTER_STATES`; Story 7.22), the fee paid or not and still waiting or not: until then it reached `active`
 * and `active-in-grace` only, so a new Pariwar's first poll would have reached nobody.
 *
 * ── ⭐ ONE AUTHORITY, NOT TWO — for WHO IS IN THE AUDIENCE ────────────────────────────────────
 * AC8 requires the worker to resolve its audience "through the SAME `isMemberInSurveyAudience`
 * predicate the read uses". It does — literally: for the audience SCOPE, this function's only job is
 * to produce the per-member `MemberGeoNode` the predicate needs and then ASK the predicate. It holds
 * no scope rule of its own.
 *
 * ⛔ This is deliberately NOT the 10.5 `resolveAudienceMemberIds` shape, which reimplements the
 * audience as a SQL district-set filter. That gives news two authorities on "who is in the
 * audience" — one for the push, one for the surface read — and they can disagree. Here, every
 * member who is notified is by construction a member the read will show it to.
 *
 * ⚠ The converse no longer holds, BY DESIGN — the notified set is a SUBSET of what the read shows.
 * The fan-out also leaves out members it must not PUSH to, which the read does not (a member can
 * still open the survey in the app). Each such exclusion is its own conjunct of {@link askedToVoteSql},
 * which BOTH queries below ask, never a rule inside the predicate:
 *   · Story 3.14a (AC2; `2026-12-13-589` DL4 A, `-590`) — a member whose DEATH REPORT STANDS (the
 *     claim module's ONE predicate, `claim/death-report.ts` `noStandingDeathReportSql`: a claim
 *     naming them in this Pariwar, in ANY state, that no `member_found_innocent` finding released),
 *     so the family is not asked the Trust's surveys on the dead member's phone.
 *   · Story 3.14b (AC3; `2026-12-12-584` Q3 A, `2026-12-19-613` DL1 A) — a removed member (moderation status
 *     `terminated` — the ONE predicate, `member/moderation/removed.ts` `notRemovedSql`). A SUSPENDED member is unchanged.
 *     The READ is unchanged: `listSurveysForMember` still shows the survey to a removed member who holds a session
 *     (sign-in is refused only once `termination_access_block` is on) — recorded, `3.14b-D2` (DL8). DELIBERATE (Story
 *     3.14b, -613 DL8; `2026-12-19-618` Q3 A — only the pushes stop): look again at `3.14b-D2` or the switch flip.
 *
 * ── No N+1 (AC8: "ONE geo resolution per member, not one per survey per member") ──────────────
 * ONE query returns every candidate member with their current district (the correlated-subquery
 * template below); `liftDistrictThroughTree` is PURE and runs IN MEMORY per member against the
 * ONCE-loaded tree. ⛔ Never `resolveMemberGeoNode` in a loop — that is a query per member.
 *
 * ⚠ `public` / `role` / `cohort` resolve to the EMPTY set through the predicate, which is exactly
 * right and is why there is no special case here: a survey with such a scope notifies nobody, and
 * the domain write path rejects authoring one in the first place.
 * ⚠ A `state`-scoped survey in a Pariwar with no published tree also resolves EMPTY — fail-closed.
 * ⛔ NEVER fall back to `members-all`: turning a targeting mistake into a Pariwar-wide broadcast is
 * the one failure mode worse than notifying nobody (ADR-0038 — no code default geography).
 *
 * Story 3.14a (AC2): both queries use the shared death-report fragment at call time, through `askedToVoteSql` (Story 7.29).
 * Both select FROM "members" un-aliased; literal outer qualifiers keep the fragment's inner `claims c` / findings `f`
 * correlated. The worker runs BYPASSRLS: `c.pariwar_id = "members"."pariwar_id"` is the claim read's tenant guard.
 * Story 3.14b (AC3) added the SIBLING conjunct `notRemovedSql`, with the same literal qualifiers; its
 * `rm_e.pariwar_id = "members"."pariwar_id"` is that read's tenant guard on the same login.
 */
export async function resolveSurveyAudienceMemberIds(
  db: Db,
  pariwarId: PariwarId,
  audienceScope: SurveyAudienceScope,
  scopeValue: string | null,
  geo: { tree: LoadedGeoTree | null; now: Date },
  logger?: SurveyAudienceLogger,
): Promise<MemberId[]> {
  // `members-all` needs no geography at all, so the district subquery is skipped entirely — the
  // common case pays nothing. (Asking the predicate anyway would be one call per member for an arm
  // that is constant; the predicate is still the authority for every arm that depends on data.)
  if (audienceScope === 'members-all') {
    const rows = await db
      .select({ memberId: members.memberId })
      .from(members)
      .where(askedToVoteSql(pariwarId));
    return rows.map((r) => r.memberId);
  }

  // ⭐ THE CORRELATED SUBQUERY USES **LITERAL** OUTER-TABLE QUALIFIERS, and that is not a style
  // choice — it is the fix for a live bug. Interpolating the `members.memberId` Column object here
  // renders as a BARE `"member_id"` (Drizzle drops the table prefix inside a projection scoped to
  // that table), and because the subquery's own `FROM member_postings p` has a column of that exact
  // name, Postgres binds it to the INNER `p.member_id` (nearest scope wins), collapsing the
  // correlation into an always-true tautology — a reproducible wrong-district bug DB-free tests
  // cannot see ([[project_epic6_drizzle_correlated_subquery_bug]]).
  //
  // ⚠ The `ORDER BY p.created_at DESC, p.posting_id DESC` tie-break is the SAME D3 rule
  // `member-geo/resolve.ts`'s `getMemberCurrentDistrict` implements via Drizzle's `.orderBy()`.
  // Change one, check the other. ⛔ NOT a freshly-invented `DISTINCT ON` (the 42P10 trap).
  //
  // ⛔ NO `.limit()` — the domain-accessor-invariants gate clamps every DYNAMIC limit; it does not
  // require one to exist, and a fan-out that silently truncated its audience would drop real members
  // from a real notification.
  const rows = await db
    .select({
      memberId: members.memberId,
      district: sql<string | null>`(
        SELECT p.district
        FROM ${memberPostings} p
        WHERE p.member_id = "members"."member_id" AND p.pariwar_id = "members"."pariwar_id"
          AND p.created_at <= ${geo.now}
        ORDER BY p.created_at DESC, p.posting_id DESC
        LIMIT 1
      )`,
    })
    .from(members)
    // A reported or removed member is never fetched, so never lifted or notified.
    .where(askedToVoteSql(pariwarId));

  return rows
    .filter((r) =>
      // PURE + in-memory: the lift consults the once-loaded tree, and the PREDICATE decides.
      isMemberInSurveyAudience(
        audienceScope,
        scopeValue,
        liftDistrictThroughTree(pariwarId, r.district, geo.tree),
        logger,
      ),
    )
    .map((r) => r.memberId);
}

// ⛔ [Review][Patch] — code review of 10-15-survey-poll (2026-08-17): a `hasMemberResponded` accessor
// used to live here, documented as "the member route's idempotency/replay precondition" — but no
// route ever called it. The actual precondition is the `survey_responses` composite PK (LBD-6: "the
// composite PK IS the invariant") plus the member route's Idempotency-Key claim; duplicating that
// check app-side would only add a second, driftable authority on the same fact.

/**
 * The aggregate results read (AC7).
 *
 * ⛔ THE PROJECTION IS THE SHIELD: this selects `answers` ONLY — `member_id` is not in the select
 * list, and the pure `aggregateResponses` it folds through returns a type with nowhere to put one.
 * Asserted by a test that inspects the RETURNED SHAPE, not by inspection.
 *
 * ⚠ Deliberately fetches rows and folds in TypeScript rather than aggregating in SQL. A SQL
 * `jsonb_array_elements` roll-up would be faster at scale, and it would also be a SECOND
 * implementation of the counting rules (zero-vote options present, unknown ids skipped, per-question
 * `answered_count`) written in a language the unit tests cannot reach. One authority, unit-tested,
 * beats two — and a survey's response set is bounded by the Pariwar's membership, not by time.
 * ⚠ If this is ever moved into SQL, mind the Drizzle correlated-subquery trap: interpolating an outer
 * `Column` into a same-named-column subquery collapses correlation into a tautology, and DB-free
 * tests cannot catch it ([[project_epic6_drizzle_correlated_subquery_bug]]).
 */
export async function getSurveyAggregate(
  db: Db,
  pariwarId: PariwarId,
  surveyId: SurveyId,
): Promise<SurveyAggregate> {
  const survey = await getSurveyOrThrow(db, pariwarId, surveyId);
  const rows = await db
    .select({ answers: surveyResponses.answers })
    .from(surveyResponses)
    .where(and(eq(surveyResponses.pariwarId, pariwarId), eq(surveyResponses.surveyId, surveyId)));
  return aggregateResponses(survey.questions, rows, survey.responseThreshold);
}

export interface ListFreeTextAnswersOptions {
  limit?: number;
  offset?: number;
}

/**
 * The free-text answers to ONE question, UNATTRIBUTED (AC7, LBD-3).
 *
 * ⛔ THE PROJECTION IS THE WHOLE POINT, and every absence in it is deliberate:
 *   · no `member_id`   — the obvious one;
 *   · no row id        — `survey_responses` has no surrogate key at all (see `ids/index.ts`), so there
 *     is nothing to accidentally expose;
 *   · no `question_id` — the caller asked about one question and gets exactly those answers; echoing
 *     the id back would add nothing except a correlation key across a multi-question read;
 *   · no ordinal       — ⭐ the ORDER BY is `submitted_at` alone, with NO tie-break on any
 *     row-identifying column. A `member_id` tie-break would reconstruct submission identity through
 *     the sort itself: two reads of two different questions, ordered identically, would align one
 *     member's answers row-for-row. The cost is that answers submitted in the same instant have an
 *     unstable relative order across reads — which is the correct trade, because a stable order here
 *     IS the identity leak.
 *
 * ⚠ Free text is PII tier 3 at best: never logged, never in an audit payload, and never exported in
 * v1 (Escalation 4 names Story 10.7's reports library as the owning seam if an export is ever wanted).
 * The CALLER writes a `survey.responses_viewed` audit line carrying the survey id and the audited
 * question — ⛔ never the answer content, and never a count either (code review of 10-15-survey-poll,
 * 2026-08-17): the audit payload field is a one-way hash, so a count folded into it would not be
 * later recoverable — the line's load-bearing fact is WHO viewed WHICH question, not how many rows.
 */
export async function listFreeTextAnswers(
  db: Db,
  pariwarId: PariwarId,
  surveyId: SurveyId,
  questionId: string,
  opts: ListFreeTextAnswersOptions = {},
): Promise<SurveyFreeTextAnswer[]> {
  // The `answers` JSONB is an ARRAY of per-question answers, so the free text for one question is
  // extracted by a containment-filtered element lookup. `jsonb_path_query_first` returns the first
  // (and, per `validateAnswers`' duplicate check, only) element whose `question_id` matches.
  const answerText = sql<string | null>`
    jsonb_path_query_first(
      ${surveyResponses.answers},
      '$[*] ? (@.question_id == $qid).answer_text',
      jsonb_build_object('qid', ${questionId}::text)
    ) #>> '{}'
  `;
  const rows = await db
    .select({ answerText, submittedAt: surveyResponses.submittedAt })
    .from(surveyResponses)
    .where(
      and(
        eq(surveyResponses.pariwarId, pariwarId),
        eq(surveyResponses.surveyId, surveyId),
        // ⚠ [Review][Patch] — code review of 10-15-survey-poll (2026-08-17): a member who skipped
        // this question (or whose entry for it isn't a free-text answer) must be excluded BEFORE
        // LIMIT/OFFSET, not after — filtering post-fetch (as this used to) applies the page window to
        // the wrong row set, so `hasMore`/`next_offset` (computed by the caller from the raw row
        // count) under- or over-report, and a caller paging through offset windows can skip real
        // answers. Reusing the SAME extraction expression as the projected column keeps the filter and
        // the value it filters on from ever disagreeing.
        sql`(${answerText}) IS NOT NULL`,
      ),
    )
    // ⛔ NO tie-break column — see the doc block above. This is the one place in the codebase where a
    // non-deterministic sort is the CORRECT choice.
    .orderBy(asc(surveyResponses.submittedAt))
    .limit(clampLimit(opts.limit, { default: 50, cap: 200 }))
    .offset(opts.offset ?? 0);

  return rows.map((r) => ({ answer_text: r.answerText as string, submitted_at: r.submittedAt }));
}
