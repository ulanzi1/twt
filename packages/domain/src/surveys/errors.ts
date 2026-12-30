// Survey typed domain errors — Story 10.15 (Task 2; AC1–AC6).
//
// @twt/domain owns these typed errors; the HTTP mapping lands in the apps/api error-mapping
// middleware (the news-blog / banners / helpdesk precedent). Surfaced at the @twt/domain top level
// (../index.ts) so the middleware imports the class + code constant from `@twt/domain` directly.
//
// ⚠ EVERY error declared here MUST be wired into `apps/api/src/middleware/error-mapping/index.ts`.
// An UNMAPPED domain error becomes a 500 — that was the Story 10.8 Pass-3 finding, and it is not
// being repeated here.
//
// The tone-review DENY path reuses the shipped `ToneReviewRequiredError` (409) — it is NOT
// re-declared here, so the gate's structured denial reaches the client unchanged.
//
// ── Why the validation errors carry a `question_id` and a named bound ─────────────────────────
// AC3 requires "a typed 422 NAMING THE VIOLATED BOUND, never a generic parse error", and AC6 the
// same for answers, "naming the offending `question_id`". A tenant author and a member on a phone
// are the two audiences; neither can act on `invalid payload`. Every 422 below therefore carries
// enough structure for an editor to point at the offending row.

import type { ErrorResponseShape } from '../errors.js';

/** Namespaced error code for an absent survey (HTTP 404 at transport). */
export const SURVEY_NOT_FOUND_CODE = 'survey.not_found';

/**
 * Thrown when a `survey_id` does not resolve in the active Pariwar. → HTTP 404.
 *
 * ⚠ Also the MEMBER-path answer for a survey that exists but is not visible to this member (another
 * tenant's, an unpublished draft) — 404, never 403 (AC6). A 403 would confirm the row exists.
 */
export class SurveyNotFoundError extends Error {
  public readonly name = 'SurveyNotFoundError';
  public readonly code = SURVEY_NOT_FOUND_CODE;
  public constructor(
    public readonly pariwarId: string,
    public readonly surveyId: string,
  ) {
    super(`no survey '${surveyId}' exists for this Pariwar`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an illegal survey state transition / edit (HTTP 409). */
export const SURVEY_INVALID_STATE_CODE = 'survey.invalid_state';

/**
 * Thrown when a survey action is illegal for its current status — an illegal lifecycle transition
 * (`isLegalSurveyAct` said no: approve a poll nobody sent, change one that waits, any reopen) OR an edit on a terminal (`closed`) survey. → HTTP 409 (a conflict with current resource
 * state — the 10.4/10.5/10.9 reducer-guard discipline). Since Story 7.22 it is also "this page is out of date": a poll taken back, changed and
 * sent again since the trustee read it, or a decision that is no longer waiting.
 */
export class SurveyStateError extends Error {
  public readonly name = 'SurveyStateError';
  public readonly code = SURVEY_INVALID_STATE_CODE;
  public constructor(
    public readonly surveyId: string,
    public readonly currentStatus: string,
    public readonly detail: string,
  ) {
    super(`survey '${surveyId}' (status=${currentStatus}): ${detail}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId, current_status: this.currentStatus },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for a mutation of a post-publish frozen field (HTTP 409). */
export const SURVEY_FROZEN_FIELD_CODE = 'survey.frozen_field';

/**
 * Thrown when an update touches an APPROVED poll (LBD-5; Story 7.22, DL2 A): nothing in it can be changed, not even its dates. → HTTP 409,
 * NAMING the fields.
 *
 * ⭐ WHY THIS IS A 409 AND NOT A 422: the payload is not malformed — the same payload would have been
 * perfectly valid one transition earlier. The conflict is with the resource's CURRENT STATE, which is
 * exactly what 409 means. (`SurveyWindowInvalidError` below is the 422 sibling for a payload that is
 * wrong at any status.)
 *
 * The reason the freeze exists, stated because a future reader will be tempted to relax it: a
 * response is an answer TO A QUESTION. Change the question and every stored answer silently becomes
 * an answer to something nobody asked — the exact re-interpretation failure
 * [[feedback_supersede_never_reinterpret]] exists to prevent. To ask something else: a trustee stops the poll, and a new one is written.
 */
export class SurveyFrozenFieldError extends Error {
  public readonly name = 'SurveyFrozenFieldError';
  public readonly code = SURVEY_FROZEN_FIELD_CODE;
  public constructor(
    public readonly surveyId: string,
    public readonly frozenFields: readonly string[],
  ) {
    super(
      `poll '${surveyId}' has a trustee's approval; ${frozenFields.join(', ')} cannot be changed. ` +
        `To ask a different question, write a new poll.`,
    );
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId, frozen_fields: this.frozenFields },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an empty/inverted response window (HTTP 422). */
export const SURVEY_WINDOW_INVALID_CODE = 'survey.window_invalid';

/**
 * Thrown when a write would produce `valid_until <= valid_from` (AC1/AC2).
 *
 * The domain half of the `surveys_window_non_empty` DB CHECK. A zero/negative window is a survey
 * that can never be answered — authoring nonsense rather than a legitimate state.
 */
export class SurveyWindowInvalidError extends Error {
  public readonly name = 'SurveyWindowInvalidError';
  public readonly code = SURVEY_WINDOW_INVALID_CODE;
  public constructor(
    public readonly surveyId: string | null,
    public readonly validFrom: string,
    public readonly validUntil: string,
    public readonly detail = 'valid_until must be strictly after valid_from',
  ) {
    super(`${detail} (valid_from=${validFrom}, valid_until=${validUntil})`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId, valid_from: this.validFrom, valid_until: this.validUntil },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for missing bilingual copy at publish (HTTP 422). */
export const SURVEY_BILINGUAL_REQUIRED_CODE = 'survey.bilingual_required';

/**
 * Thrown when a poll is SENT FOR APPROVAL and any of the four copy fields (`title`/`body`/`title_hi`/`body_hi`) is absent
 * or blank — FR-68 requires Hindi AND English variants on member-facing copy (AC4). A draft may be
 * incomplete; sending one may not. → HTTP 422.
 *
 * ⚠ This covers the survey's own CHROME copy only. The bilingual requirement on QUESTION and OPTION
 * text is enforced by `validateQuestionnaire` (`SurveyQuestionnaireInvalidError`), because a missing
 * `question_text_hi` must name the offending question rather than the survey.
 */
export class SurveyBilingualRequiredError extends Error {
  public readonly name = 'SurveyBilingualRequiredError';
  public readonly code = SURVEY_BILINGUAL_REQUIRED_CODE;
  public constructor(
    public readonly surveyId: string,
    public readonly missingFields: readonly string[],
  ) {
    super(`survey '${surveyId}' requires Hindi + English copy before it is sent for approval; missing: ${missingFields.join(', ')}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId, missing: this.missingFields },
        request_id: requestId,
      },
    };
  }
}

/**
 * The closed vocabulary of questionnaire-validation failures (AC3). Each names a DISTINCT authoring
 * mistake, so an admin editor can point at the offending question rather than reprinting a schema.
 * ⛔ Do not add a catch-all member: a generic reason is what AC3 forbids.
 */
export const SURVEY_QUESTIONNAIRE_VIOLATIONS = [
  'too_many_questions',
  'duplicate_question_id',
  'unknown_question_type',
  'question_text_missing',
  'question_text_too_long',
  // Story 7.22 (DL1): no written answers for now.
  'written_answers_not_offered',
  'choice_must_have_options',
  'too_few_options',
  'too_many_options',
  'duplicate_option_id',
  'option_text_missing',
  'option_text_too_long',
  'option_meaning_missing',
  'option_meaning_too_long',
  'no_questions_to_publish',
] as const;
export type SurveyQuestionnaireViolation = (typeof SURVEY_QUESTIONNAIRE_VIOLATIONS)[number];

/** Namespaced error code for an invalid questionnaire (HTTP 422). */
export const SURVEY_QUESTIONNAIRE_INVALID_CODE = 'survey.questionnaire_invalid';

/**
 * Thrown by `validateQuestionnaire` — on every create/update AND again when it is sent for approval (AC3). Carries the
 * closed-vocabulary `violation`, the offending `question_id` where one exists, and the BOUND that was
 * violated where one applies, so the 422 names what was wrong instead of that something was.
 *
 * ⚠ `no_questions_to_publish` and `option_meaning_missing` fire only when it is SENT: a zero-question DRAFT
 * is a perfectly legitimate work-in-progress (that is what a draft is), while a zero-question
 * PUBLISHED survey is authoring nonsense that would collect nothing and mean nothing.
 */
export class SurveyQuestionnaireInvalidError extends Error {
  public readonly name = 'SurveyQuestionnaireInvalidError';
  public readonly code = SURVEY_QUESTIONNAIRE_INVALID_CODE;
  public constructor(
    public readonly violation: SurveyQuestionnaireViolation,
    public readonly detail: string,
    public readonly questionId: string | null = null,
    public readonly bound: number | null = null,
  ) {
    super(detail);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: {
          violation: this.violation,
          question_id: this.questionId,
          bound: this.bound,
        },
        request_id: requestId,
      },
    };
  }
}

/**
 * The closed vocabulary of answer-validation failures (AC6). Same discipline as the questionnaire
 * vocabulary above: a member on a phone cannot act on "invalid payload".
 */
export const SURVEY_ANSWER_VIOLATIONS = [
  'unknown_question_id',
  'duplicate_answer',
  'missing_answer',
  'unknown_option_id',
  'multiple_options_on_single_choice',
  'no_options_selected',
  'options_on_free_text_question',
  'text_on_choice_question',
  'free_text_missing',
  'free_text_too_long',
] as const;
export type SurveyAnswerViolation = (typeof SURVEY_ANSWER_VIOLATIONS)[number];

/** Namespaced error code for an invalid answer set (HTTP 422). */
export const SURVEY_ANSWER_INVALID_CODE = 'survey.answer_invalid';

/**
 * Thrown by `validateAnswers` (AC6), naming the offending `question_id`.
 *
 * ⛔ The message and the details NEVER echo `answer_text`. A validation error on a free-text answer
 * reports the LENGTH and the BOUND, never the content: an error response is a log line and a client
 * breadcrumb, and free text is PII tier 3 (LBD-3).
 */
export class SurveyAnswerInvalidError extends Error {
  public readonly name = 'SurveyAnswerInvalidError';
  public readonly code = SURVEY_ANSWER_INVALID_CODE;
  public constructor(
    public readonly violation: SurveyAnswerViolation,
    public readonly detail: string,
    public readonly questionId: string | null = null,
    public readonly bound: number | null = null,
  ) {
    super(detail);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: {
          violation: this.violation,
          question_id: this.questionId,
          bound: this.bound,
        },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for a duplicate response (HTTP 409). */
export const SURVEY_ALREADY_RESPONDED_CODE = 'survey.already_responded';
/** Their vote is in, and these ticks are different ones (Story 7.22, M18). ⛔ It never says what the vote in was. */
export const SURVEY_OTHER_VOTE_CODE = 'survey.other_vote_recorded';

/**
 * Thrown when a member who has already answered submits again (LBD-6). → HTTP 409.
 *
 * ⭐ Raised from an INSERT's unique-violation, not from a pre-read: a check-then-insert races, and the
 * composite PK is the real invariant. ⛔ This is NOT to be "conveniently" turned into an upsert —
 * submission is final, and an editable answer makes the aggregate a moving target. A member who
 * submitted by mistake raises a helpdesk ticket (Story 10.2), a human path that already exists and
 * leaves a record.
 *
 * ⚠ Distinct from an `Idempotency-Key` REPLAY, which is not an error at all: the same key returns the
 * original 201 (AC6). This fires only for a genuine second submission.
 */
export class SurveyAlreadyRespondedError extends Error {
  public readonly name = 'SurveyAlreadyRespondedError';
  public readonly code: string;
  public constructor(
    public readonly surveyId: string,
    otherChoice = false,
  ) {
    super(`a response to survey '${surveyId}' has already been recorded for this member`);
    this.code = otherChoice ? SURVEY_OTHER_VOTE_CODE : SURVEY_ALREADY_RESPONDED_CODE;
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { survey_id: this.surveyId },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an audience scope that cannot resolve (HTTP 422). */
export const SURVEY_AUDIENCE_UNSUPPORTED_CODE = 'survey.audience_unsupported';

/**
 * Thrown at the domain WRITE path when `audience_scope` is one that can never resolve to a survey
 * audience (AC5): `public`, `role` or `cohort` — or `state` (Story 7.22): a poll asks EVERY member who has joined (`2026-12-27-674` S4, `-675`).
 *
 * ⭐ `public` is the interesting one, and its rejection is DELIBERATE AND OPPOSITE to 10.9 (LBD-7).
 * `isMemberInBannerAudience` resolves `public → true` because a public banner WIDENS who else may see
 * it. A survey is not a banner: there is no unauthenticated survey surface, and RESPONDING REQUIRES A
 * MEMBER SESSION BY DEFINITION. `public` remains in the enum only so the vocabulary stays legible
 * beside its two siblings — and a scope that can be authored but can never resolve is a TRAP, which
 * is why the write path rejects it rather than letting an admin publish a survey nobody can see.
 *
 * `role`/`cohort` are rejected for a different reason: there is no member `role` or `cohort` attribute
 * at ANY layer and no story owns one (Decision `2026-08-13-103`, D8).
 */
export class SurveyAudienceUnsupportedError extends Error {
  public readonly name = 'SurveyAudienceUnsupportedError';
  public readonly code = SURVEY_AUDIENCE_UNSUPPORTED_CODE;
  public constructor(
    public readonly audienceScope: string,
    public readonly detail: string,
  ) {
    super(`audience_scope '${audienceScope}' cannot target a survey audience: ${detail}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { audience_scope: this.audienceScope },
        request_id: requestId,
      },
    };
  }
}

// ── Story 7.22 — the acts of the trustees ─────────────────────────────────────────────────────────────────────────────

/**
 * Why an act on a poll, or on the decision after it, is refused. A CLOSED vocabulary: each is its own code on the wire, with its own words in
 * the console (story S16). A page that is merely out of date is `SurveyStateError`; the creator approving their own poll is
 * `ToneReviewRequiredError`.
 */
export const SURVEY_ACT_REFUSALS = {
  /** No `trustee_panel` grant at this Pariwar. ⛔ The key does not count: a Super Admin holds every key. */
  'survey.not_trustee': 'only a trustee of this Pariwar can approve a poll, stop it, or decide after it',
  /** They changed the draft once, somebody else's too. */
  'survey.own_poll': 'a trustee who did not write this poll must approve it or send it back',
  'survey.end_passed': 'the end date of this poll has passed',
  'survey.not_ended': 'this poll has not ended yet',
  /** Entering a second decision. */
  'survey.decision_exists': 'there is already a decision on this poll',
  /** Stopping a poll while a decision waits, or after one stands. */
  'survey.decision_waiting': 'a decision on this poll is waiting; withdraw it first',
  'survey.decided': 'this poll has a decision and can no longer be stopped',
  'survey.decision_same_person': 'another trustee must approve this decision',
  'survey.first_trustee_left': 'the person who entered this decision is no longer a trustee of this Pariwar',
  /** The choice with the most votes is not in the decision. */
  'survey.reason_required': 'a reason in English and in Hindi is needed: the decision is not the choice with the most votes',
  'survey.reason_not_owed': 'no reason is needed for this decision',
  /** Not one of the poll's choices, two on a single-choice poll, or neither a choice nor a sentence in both languages. */
  'survey.decision_invalid': 'a decision is one or more of the choices of this poll, or one sentence in English and in Hindi',
  /** Sending back and stopping say why. */
  'survey.note_required': 'a note of 1 to 500 characters is needed',
} as const;
export type SurveyActRefusal = keyof typeof SURVEY_ACT_REFUSALS;

/** One refused act of a trustee (or of the writer: `survey.end_passed`). ⚠ The HTTP status of each code is in the API's error mapping. */
export class SurveyActRefusedError extends Error {
  public readonly name = 'SurveyActRefusedError';
  public constructor(
    public readonly code: SurveyActRefusal,
    public readonly surveyId: string,
  ) {
    super(SURVEY_ACT_REFUSALS[code]);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return { error: { code: this.code, message: this.message, details: { survey_id: this.surveyId }, request_id: requestId } };
  }
}
