// Survey/Poll transport DTOs — Story 10.15 (Task 5; AC3/AC5/AC6/AC7).
//
// Pure Zod, `.strict()` throughout, snake_case wire. ⛔ NO `@twt/domain` import (the RN Metro bundle
// boundary). ⚠ Watch the camelCase-domain / snake_case-wire drift — this project's most repeated bug
// class ([[feedback_story_validate_footguns]]): `valid_from`/`validFrom`, `body_hi`/`bodyHi`,
// `response_threshold`/`responseThreshold`.
//
// ⭐ ONE PLACE WHERE THERE IS NO DRIFT TO WATCH: the `questions` and `answers` structures. Their
// inner keys are snake_case on BOTH sides (the domain's `surveys/types.ts` declares them that way on
// purpose), so they cross the boundary unmapped and byte-for-byte. A round-trip sync-guard test pins
// that, because the moment someone "tidies" the domain types to camelCase the JSONB column and the
// wire silently disagree.
//
// ── Two audiences, two shapes ────────────────────────────────────────────────────────────────
// `SurveyResponse` is the ADMIN console shape: the full authoring row plus the derived display state, and what the trustees did with it.
// `MemberSurveyResponse` is the member-app shape and deliberately carries NO actor ids or names, NO tone-signoff fields, NO `audience_scope_value`,
// NO `status`, NO note and NO `response_threshold`. (That last omission is LBD-1 in DTO form: showing a member a threshold invites them to read the
// survey as a vote that passes or fails.) Since Story 7.22 it carries the RESULT, ⛔ only after voting, and the trustees' decision.
//
// ── ⛔ THE AGGREGATE + FREE-TEXT SHAPES CANNOT CARRY A MEMBER ID (LBD-3) ──────────────────────
// Not "do not populate one" — there is no field. `.strict()` means an extra key is a parse failure,
// so a server that tried to add one could not.

import { z } from 'zod';

import { Iso8601Datetime, UuidString } from '../_common/primitives.js';
import {
  MAX_DECISION_TEXT,
  MAX_FREE_TEXT_ANSWER,
  MAX_OPTIONS_PER_QUESTION,
  MAX_OPTION_MEANING,
  MAX_OPTION_TEXT,
  MAX_QUESTIONS_PER_SURVEY,
  MAX_QUESTION_TEXT,
  MAX_SURVEY_NOTE,
  MemberPollView,
  SurveyAudienceScope,
  SurveyDecisionHeading,
  SurveyDisplayState,
  SurveyQuestionType,
  SurveyStatus,
  SurveyWaitingKind,
} from './enums.js';

/** Copy length bounds — a survey's chrome, sized like a banner's rather than an article's. */
const Title = z.string().min(1).max(200);
const Body = z.string().min(1).max(2_000);
const AudienceScopeValue = z.string().min(1).max(120);

/** The scopes that need a discriminator value. ⚠ `public` is NOT here — it is rejected outright. */
const AUDIENCE_SCOPES_REQUIRING_VALUE: readonly SurveyAudienceScope[] = ['state', 'role', 'cohort'];

/**
 * Ties `audience_scope_value` to `audience_scope`: required for the scopes that discriminate, and
 * forbidden for `public`/`members-all` (a stray value there is a copy-paste leftover from a scope
 * change or a client bug). Only checked when `audience_scope` is present in THIS request.
 *
 * ⚠ This does NOT reject `public` / `role` / `cohort` as unusable scopes — that rejection is the
 * DOMAIN's (`assertAudienceAuthorable`, a typed 422 that explains why). Duplicating it here would put
 * the reason in two places and let them drift; the wire's job is shape, the domain's is meaning.
 */
function checkAudienceScopeValue(
  val: { audience_scope?: SurveyAudienceScope; audience_scope_value?: string | null },
  ctx: z.RefinementCtx,
): void {
  if (val.audience_scope === undefined) return;
  const requiresValue = AUDIENCE_SCOPES_REQUIRING_VALUE.includes(val.audience_scope);
  if (requiresValue && !val.audience_scope_value) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['audience_scope_value'],
      message: `audience_scope_value is required when audience_scope is '${val.audience_scope}'`,
    });
  }
  if (!requiresValue && val.audience_scope_value != null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['audience_scope_value'],
      message: `audience_scope_value must be omitted when audience_scope is '${val.audience_scope}'`,
    });
  }
}

// ── The questionnaire (LBD-4) ──────────────────────────────────────────────────

/**
 * One selectable option. `option_id` is CLIENT-SUPPLIED and stable — ⛔ never a positional index: a
 * stored answer references the option it selected, and a positional reference would re-point the
 * moment a draft reorders.
 */
export const SurveyQuestionOption = z
  .object({
    option_id: UuidString,
    option_text: z.string().min(1).max(MAX_OPTION_TEXT),
    option_text_hi: z.string().min(1).max(MAX_OPTION_TEXT),
    /** What this choice would mean, in one line (Story 7.22). Needed to SEND a poll; an unfinished draft leaves it out. */
    meaning: z.string().min(1).max(MAX_OPTION_MEANING).optional(),
    meaning_hi: z.string().min(1).max(MAX_OPTION_MEANING).optional(),
  })
  .strict();
export type SurveyQuestionOption = z.output<typeof SurveyQuestionOption>;

/**
 * One authored question. `.strict()` is load-bearing here: it is what refuses the forbidden
 * constructs (a `branch_to`, a `weight`, a `required` flag, an `allows_other`) at the edge rather than
 * letting them ride along in JSONB where no reviewer would see them again.
 *
 * The type-conditional rules (`free_text` must not carry options; a choice question needs at least 2)
 * are enforced by the DOMAIN's `validateQuestionnaire`, which produces a typed 422 naming the
 * violated bound. Expressing them here as a refinement chain would produce exactly the generic parse
 * error AC3 forbids.
 */
export const SurveyQuestion = z
  .object({
    question_id: UuidString,
    question_text: z.string().min(1).max(MAX_QUESTION_TEXT),
    question_text_hi: z.string().min(1).max(MAX_QUESTION_TEXT),
    type: SurveyQuestionType,
    options: z.array(SurveyQuestionOption).max(MAX_OPTIONS_PER_QUESTION).optional(),
  })
  .strict();
export type SurveyQuestion = z.output<typeof SurveyQuestion>;

export const SurveyQuestionnaire = z.array(SurveyQuestion).max(MAX_QUESTIONS_PER_SURVEY);

/**
 * One member's answer to one question. Exactly one payload field applies, selected by the QUESTION'S
 * type — the domain's `validateAnswers` decides which and 422s naming the `question_id`.
 *
 * ⚠ `answer_text` is member-authored free text: PII tier 3 at best (LBD-3). Capped here and never
 * echoed into an error.
 */
export const SurveyAnswer = z
  .object({
    question_id: UuidString,
    selected_option_ids: z.array(UuidString).optional(),
    answer_text: z.string().min(1).max(MAX_FREE_TEXT_ANSWER).optional(),
  })
  .strict();
export type SurveyAnswer = z.output<typeof SurveyAnswer>;

// ── Requests ───────────────────────────────────────────────────────────────────

/** A request's `response_threshold`. ⚠ The column is a Postgres `integer`: without the upper bound a larger number passes here and fails the write (a 500). */
const ResponseThreshold = z.number().int().min(1).max(2_147_483_647);

/**
 * Create a survey draft (POST …/surveys). The author is the session actor (never client-supplied).
 * Copy and the question are OPTIONAL — a draft is authored incrementally; all four copy fields, the
 * question and what each choice would mean become mandatory when it is sent for approval. The window is mandatory from the start:
 * it is what the DB CHECK constrains, and a row without it could not exist.
 */
export const CreateSurveyRequest = z
  .object({
    title: Title.nullish(),
    body: Body.nullish(),
    title_hi: Title.nullish(),
    body_hi: Body.nullish(),
    questions: SurveyQuestionnaire.optional(),
    audience_scope: SurveyAudienceScope,
    audience_scope_value: AudienceScopeValue.nullish(),
    valid_from: Iso8601Datetime,
    valid_until: Iso8601Datetime,
    /** FR-58's "optional quorum threshold", RENAMED (LBD-1). ⚠ INFORMATIONAL — it gates nothing. */
    response_threshold: ResponseThreshold.nullish(),
  })
  .strict()
  .superRefine(checkAudienceScopeValue);
export type CreateSurveyRequest = z.output<typeof CreateSurveyRequest>;

/**
 * Edit a DRAFT (PATCH …/surveys/{surveyId}). A poll that waits, is approved or is closed is a typed 409 (Story 7.22): nothing in an approved poll
 * changes, not even its dates. The server decides that; this payload does not know the poll's state.
 */
export const UpdateSurveyRequest = z
  .object({
    title: Title.nullish(),
    body: Body.nullish(),
    title_hi: Title.nullish(),
    body_hi: Body.nullish(),
    questions: SurveyQuestionnaire.optional(),
    audience_scope: SurveyAudienceScope.optional(),
    audience_scope_value: AudienceScopeValue.nullish(),
    valid_from: Iso8601Datetime.optional(),
    valid_until: Iso8601Datetime.optional(),
    response_threshold: ResponseThreshold.nullish(),
  })
  .strict()
  .superRefine(checkAudienceScopeValue);
export type UpdateSurveyRequest = z.output<typeof UpdateSurveyRequest>;

/** Discard a draft (POST …/surveys/{surveyId}/close). Terminal — there is no reopen. No body fields. */
export const CloseSurveyRequest = z.object({}).strict();
export type CloseSurveyRequest = z.output<typeof CloseSurveyRequest>;

// ── Story 7.22 — what a trustee does ──

const Submission = z.number().int().min(1);
const Note = z.string().min(1).max(MAX_SURVEY_NOTE);

/** Approve a poll. `submission` is the one the page showed: a poll taken back, changed and sent again since is refused (409). */
export const ApproveSurveyRequest = z.object({ submission: Submission }).strict();
export type ApproveSurveyRequest = z.output<typeof ApproveSurveyRequest>;

/** Send it back to its writer, who reads the note. */
export const SendBackSurveyRequest = z.object({ submission: Submission, note: Note }).strict();
export type SendBackSurveyRequest = z.output<typeof SendBackSurveyRequest>;

/** Stop an approved poll because of a mistake. The note is for staff only. */
export const StopSurveyRequest = z.object({ note: Note }).strict();
export type StopSurveyRequest = z.output<typeof StopSurveyRequest>;

const DecisionText = z.string().max(MAX_DECISION_TEXT);

/**
 * Enter a decision: choices of the poll, OR something else in one sentence. ⚠ What is right for THIS poll, and whether a reason is owed, is the
 * server's answer (a typed 409 or 422): it needs the votes, and the page may hold old ones.
 */
export const EnterSurveyDecisionRequest = z
  .object({
    option_ids: z.array(UuidString).min(1).max(MAX_OPTIONS_PER_QUESTION).nullable(),
    other: z.object({ text: DecisionText, text_hi: DecisionText }).strict().nullable(),
    reason: z.object({ text: DecisionText, text_hi: DecisionText }).strict().nullable(),
  })
  .strict();
export type EnterSurveyDecisionRequest = z.output<typeof EnterSurveyDecisionRequest>;

/**
 * Submit a member's response (POST …/member/surveys/{surveyId}/responses).
 *
 * ⚠ ONE per member, FINAL (LBD-6). A second submission is a typed 409; a replay carrying the same
 * `Idempotency-Key` header returns the original 201. The member id comes from the session — ⛔ never
 * from this body.
 */
export const SubmitSurveyResponseRequest = z
  .object({ answers: z.array(SurveyAnswer).min(1).max(MAX_QUESTIONS_PER_SURVEY) })
  .strict();
export type SubmitSurveyResponseRequest = z.output<typeof SubmitSurveyResponseRequest>;

// ── Responses ────────────────────────────────────────────────────────────────────

/** What the trustees decided after a poll, or what waits for a second one. STAFF only: it names them (Story 7.22). */
export const SurveyDecision = z
  .object({
    decision_id: UuidString,
    option_ids: z.array(UuidString).nullable(),
    other: z.object({ text: z.string(), text_hi: z.string() }).strict().nullable(),
    reason: z.object({ text: z.string(), text_hi: z.string() }).strict().nullable(),
    entered_by_display: z.string(),
    entered_at: Iso8601Datetime,
    /** The READER entered it, so somebody else has to approve it. */
    entered_by_you: z.boolean(),
    /** Both set once a second trustee has approved it; both `null` while it waits. */
    approved_by_display: z.string().nullable(),
    approved_at: Iso8601Datetime.nullable(),
  })
  .strict();
export type SurveyDecision = z.output<typeof SurveyDecision>;

/** The full ADMIN survey DTO (the authoring console read). */
export const SurveyResponse = z
  .object({
    survey_id: UuidString,
    pariwar_id: UuidString,
    title: Title.nullable(),
    body: Body.nullable(),
    title_hi: Title.nullable(),
    body_hi: Body.nullable(),
    questions: SurveyQuestionnaire,
    audience_scope: SurveyAudienceScope,
    audience_scope_value: AudienceScopeValue.nullable(),
    valid_from: Iso8601Datetime,
    valid_until: Iso8601Datetime,
    response_threshold: z.number().int().positive().nullable(),
    status: SurveyStatus,
    /**
     * The DERIVED display state at the moment the server answered (AC2). Computed, never stored — a
     * client that caches this DTO across a window boundary sees a stale value, which is correct and
     * expected: the authority is the server's `now`, not the client's.
     */
    display_state: SurveyDisplayState,
    created_by_actor_id: UuidString,
    tone_signoff_content_hash: z.string().nullable(),
    tone_signoff_reviewed_at: Iso8601Datetime.nullable(),
    tone_signoff_reviewed_by: UuidString.nullable(),
    published_at: Iso8601Datetime.nullable(),
    closed_at: Iso8601Datetime.nullable(),
    created_at: Iso8601Datetime,
    updated_at: Iso8601Datetime,
    // ── Story 7.22 ──
    /** One more each time it is sent. The approval names it. */
    submission: z.number().int().nonnegative(),
    submitted_at: Iso8601Datetime.nullable(),
    /** The last time a trustee sent it back, until it is sent again. */
    returned: z.object({ by_display: z.string(), note: z.string(), at: Iso8601Datetime }).strict().nullable(),
    /** ⚠ `null` on an approved poll from before Story 7.22: no trustee stands behind it, and members do not see it. */
    approved_by_display: z.string().nullable(),
    /** A trustee stopped it. `null` for a discarded draft. */
    stopped: z.object({ by_display: z.string(), note: z.string() }).strict().nullable(),
    /** The READER created it or once changed it: another trustee must approve it. */
    written_by_you: z.boolean(),
    /** The decision that waits or stands; ⛔ never a withdrawn one. */
    decision: SurveyDecision.nullable(),
  })
  .strict();
export type SurveyResponse = z.output<typeof SurveyResponse>;

/** What THIS reader may do. ⚠ It decides what is SHOWN; the server asks again at every act. */
const Standing = {
  /** They hold `survey.manage`: write polls and send them. */
  can_write: z.boolean(),
  /** They are a TRUSTEE of this Pariwar (the grant, ⛔ not the key: a Super Admin is not). */
  can_act: z.boolean(),
};

/** One poll, and what the reader may do. */
export const SurveyDetailResponse = SurveyResponse.extend(Standing).strict();
export type SurveyDetailResponse = z.output<typeof SurveyDetailResponse>;

/** The paginated admin list response. `next_offset` is null when the page is the last. */
export const SurveyListResponse = z
  .object({
    items: z.array(SurveyResponse),
    next_offset: z.number().int().nonnegative().nullable(),
    ...Standing,
  })
  .strict();
export type SurveyListResponse = z.output<typeof SurveyListResponse>;

const MemberSurveyCopy = {
  survey_id: UuidString,
  view: MemberPollView,
  // ⚠ All `null` for a stopped poll: its words may be the mistake.
  title: Title.nullable(),
  body: Body.nullable(),
  title_hi: Title.nullable(),
  body_hi: Body.nullable(),
  /** `null` for a stopped poll. */
  valid_until: Iso8601Datetime.nullable(),
};

/** One poll in the member's list. ⛔ No question, no result and no decision: those are on the poll itself. */
export const MemberSurveyListItem = z.object(MemberSurveyCopy).strict();
export type MemberSurveyListItem = z.output<typeof MemberSurveyListItem>;

/**
 * One poll as THIS member sees it (Story 7.22).
 *
 * ⛔ `result` is `null` until they have voted: before that there is no number anywhere in this answer. ⛔ It says shares and the number of votes,
 * not a count for each choice. ⛔ Nothing here says what THEY chose: phones are shared.
 *
 * ⛔ Deliberately absent: actor ids and the trustees' names, tone-signoff fields, notes, `audience_scope`/`audience_scope_value`, `status`, and
 * `response_threshold` (LBD-1: a target count invites a member to read a poll as a vote that passes or fails).
 */
export const MemberSurveyResponse = z
  .object({
    ...MemberSurveyCopy,
    /** One question; empty for a stopped poll. */
    questions: SurveyQuestionnaire,
    result: z
      .object({
        votes: z.number().int().nonnegative(),
        /** In the order of the poll's choices, each of them, also with 0. Whole percent of the VOTERS. */
        choices: z.array(z.object({ option_id: UuidString, share_pct: z.number().int().min(0).max(100) }).strict()),
      })
      .strict()
      .nullable(),
    decision: z
      .object({
        heading: SurveyDecisionHeading,
        option_ids: z.array(UuidString).nullable(),
        other: z.object({ text: z.string(), text_hi: z.string() }).strict().nullable(),
        /** There exactly when the choice with the most votes is not in the decision. */
        reason: z.object({ text: z.string(), text_hi: z.string() }).strict().nullable(),
      })
      .strict()
      .nullable(),
  })
  .strict();
export type MemberSurveyResponse = z.output<typeof MemberSurveyResponse>;

/** The member's polls: open ones first, then the newest. `next_offset` is null when the page is the last. */
export const MemberSurveyListResponse = z
  .object({
    items: z.array(MemberSurveyListItem),
    next_offset: z.number().int().nonnegative().nullable(),
    /** May the app ASK this member to vote, by a pop-up (Story 7.29)? ⛔ It changes nothing in the list, and `false` never says why. */
    may_ask: z.boolean(),
  })
  .strict();
export type MemberSurveyListResponse = z.output<typeof MemberSurveyListResponse>;

/** The bound of the lines on every console page. */
export const SURVEYS_WAITING_MAX = 500;
export const SurveysWaitingQuery = z.object({ limit: z.coerce.number().int().min(1).max(SURVEYS_WAITING_MAX).optional() }).strict();
export type SurveysWaitingQuery = z.output<typeof SurveysWaitingQuery>;

/** GET /api/v1/admin/surveys/waiting — what waits for THIS trustee, one line per Pariwar and kind. Anyone else gets an empty list, ⛔ a 403. */
export const SurveysWaitingResponse = z
  .object({ items: z.array(z.object({ pariwar_id: UuidString, display_name: z.string(), kind: SurveyWaitingKind }).strict()) })
  .strict();
export type SurveysWaitingResponse = z.output<typeof SurveysWaitingResponse>;

/** The submit acknowledgement. Echoes no answer content — the member's client already has it. */
export const SubmitSurveyResponseResult = z
  .object({ survey_id: UuidString, submitted_at: Iso8601Datetime })
  .strict();
export type SubmitSurveyResponseResult = z.output<typeof SubmitSurveyResponseResult>;

// ── The aggregate (AC7, LBD-3) ────────────────────────────────────────────────

/** Per-option selection count. ⛔ A count, never a list of who. */
export const SurveyOptionCount = z
  .object({ option_id: UuidString, count: z.number().int().nonnegative() })
  .strict();
export type SurveyOptionCount = z.output<typeof SurveyOptionCount>;

/**
 * Per-question aggregate. Every declared option appears even at `count: 0` — a reader must be able to
 * tell "nobody chose this" apart from "this option does not exist".
 */
export const SurveyQuestionAggregate = z
  .object({
    question_id: UuidString,
    type: SurveyQuestionType,
    option_counts: z.array(SurveyOptionCount),
    answered_count: z.number().int().nonnegative(),
  })
  .strict();
export type SurveyQuestionAggregate = z.output<typeof SurveyQuestionAggregate>;

/**
 * The whole-survey aggregate.
 *
 * ⛔ NO FIELD HERE COULD CARRY A MEMBER IDENTIFIER, and `.strict()` means one cannot be added at
 * runtime either. That is the LBD-3 shield in its final form.
 *
 * ⚠ `threshold_met` is TRI-STATE and INFORMATIONAL (LBD-1). `null` means no threshold was authored
 * and must not render as "not met"; and even when set, it gates nothing — no status, no read, no job,
 * no decision. A survey INFORMS a decision and never MAKES one.
 */
export const SurveyAggregateResponse = z
  .object({
    survey_id: UuidString,
    response_count: z.number().int().nonnegative(),
    response_threshold: z.number().int().positive().nullable(),
    threshold_met: z.boolean().nullable(),
    questions: z.array(SurveyQuestionAggregate),
    /** The choices with the most votes: several in a tie, none when nobody voted (Story 7.22). The page asks for a reason by it; the server decides. */
    leading_option_ids: z.array(UuidString),
  })
  .strict();
export type SurveyAggregateResponse = z.output<typeof SurveyAggregateResponse>;

/**
 * One UNATTRIBUTED free-text answer (AC7, LBD-3).
 *
 * ⛔ Two fields, and every absence is deliberate: no member id, no row id, no `question_id` echo, and
 * no ordinal — a stable per-respondent ordinal would let two reads of two different questions be
 * aligned row-for-row, reconstructing one member's whole submission. `.strict()` is what makes the
 * absences enforceable rather than aspirational.
 */
export const SurveyFreeTextAnswer = z
  .object({ answer_text: z.string().max(MAX_FREE_TEXT_ANSWER), submitted_at: Iso8601Datetime })
  .strict();
export type SurveyFreeTextAnswer = z.output<typeof SurveyFreeTextAnswer>;

/** The paginated free-text read. Reading it writes a `survey.responses_viewed` audit line — carrying
 *  the survey id and a COUNT, ⛔ never the answer content. */
export const SurveyFreeTextListResponse = z
  .object({
    items: z.array(SurveyFreeTextAnswer),
    next_offset: z.number().int().nonnegative().nullable(),
  })
  .strict();
export type SurveyFreeTextListResponse = z.output<typeof SurveyFreeTextListResponse>;
