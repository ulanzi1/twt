// `surveys` namespace barrel — Story 10.15.
//
// The Survey/Poll `[SURFACE]` module: a mutable-`status` survey lifecycle (LBD-2 — NOT
// event-derived-state, no projector, no state-writer trigger, no events_log stream) with a pure
// read-time response window (AC2 — no scheduler, no sweep), a bounded three-type question vocabulary
// (LBD-4), one-response-per-member enforced by a composite PK (LBD-6), and an aggregate projection that is structurally incapable of carrying a
// member identifier (LBD-3).
//
// Story 7.22 (`2026-12-27-674`, `-675`): one TRUSTEE approves every poll before members see it, and nothing in it changes after that; every member
// who has joined may vote, and sees the result after voting; TWO trustees decide after it ends (`decisions.ts`).
//
// ⚠ A SURVEY IS ADVISORY AND HAS NO GOVERNANCE EFFECT (LBD-1). `response_threshold` is FR-58's
// "quorum threshold" renamed, and it gates NOTHING — it feeds one informational boolean on the
// aggregate. The word `quorum` does not appear anywhere in this module, because in this project it
// already names the TRUSTEE quorum (Deed Cl. 19) and members hold no governance vote.

export {
  SURVEY_ACTS,
  type SurveyAct,
  type SurveyPhase,
  type SurveyWindowRow,
  surveyPhase,
  isLegalSurveyAct,
  deriveSurveyDisplayState,
  isSurveyOpen,
} from './status.js';

export {
  type SurveyQuestion,
  type SurveyQuestionOption,
  type SurveyAnswer,
  type SurveyAggregate,
  type SurveyQuestionAggregate,
  type SurveyFreeTextAnswer,
} from './types.js';

export {
  MAX_QUESTIONS_PER_POLL,
  MAX_QUESTIONS_PER_SURVEY,
  MAX_OPTIONS_PER_QUESTION,
  MIN_OPTIONS_PER_CHOICE_QUESTION,
  MAX_QUESTION_TEXT,
  MAX_OPTION_TEXT,
  MAX_OPTION_MEANING,
  MAX_DECISION_TEXT,
  MAX_SURVEY_NOTE,
  MAX_FREE_TEXT_ANSWER,
} from './limits.js';

export { validateQuestionnaire, validateAnswers } from './validate.js';

export { type SurveyResponseAnswers, aggregateResponses } from './aggregate.js';

export {
  type SurveyCopy,
  surveyResourceLocator,
  surveyContentHash,
  missingSurveyCopyFields,
} from './content-hash.js';

export {
  type CreateSurveyDraftInput,
  type UpdateSurveyPatch,
  type SurveyTrusteeActInput,
  type AnswerSurveyInput,
  type ApproveSurveyResult,
  type RecordResponseInput,
  assertWindowValid,
  assertSurveyCopyComplete,
  assertAudienceAuthorable,
  createDraft,
  updateSurvey,
  close,
  sendForApproval,
  takeBack,
  approve,
  sendBack,
  stop,
  recordResponse,
  hasOtherVote,
  isSurveyTrustee,
} from './write.js';

export {
  type SurveyChoiceCount,
  type SurveyVoteCount,
  type SurveyDecisionHeading,
  optionSharePct,
  leadingOptionIds,
  isReasonOwed,
  decisionHeading,
  countVotes,
} from './votes.js';

export {
  type BilingualSentence,
  type EnterSurveyDecisionInput,
  type SurveyDecisionActInput,
  enterDecision,
  approveDecision,
  withdrawDecision,
  listStandingDecisions,
} from './decisions.js';

export {
  type ListSurveysOptions,
  type ListFreeTextAnswersOptions,
  MEMBER_POLL_VIEWS,
  type MemberPollView,
  type MemberPollListItem,
  type MemberPollResult,
  type MemberPoll,
  SURVEY_WAITING_KINDS,
  type SurveyWaitingKind,
  type SurveyWaiting,
  resolveSurveyAudienceMemberIds,
  mayBeAskedToVote,
  isNoticeDue,
  surveyNoticeDoneKey,
  SURVEYS_OWED_NOTICE_MAX,
  listSurveysOwedNotice,
  getSurvey,
  getSurveyOrThrow,
  listSurveysForPariwar,
  listSurveysForMember,
  getSurveyForMember,
  listSurveysWaitingFor,
  getSurveyAggregate,
  listFreeTextAnswers,
} from './read.js';

export {
  SURVEY_TARGETABLE_AUDIENCE_SCOPES,
  SURVEY_VOTER_STATES,
  type SurveyAudienceLogger,
  isMemberInSurveyAudience,
} from './audience.js';

export {
  SURVEY_NOT_FOUND_CODE,
  SURVEY_INVALID_STATE_CODE,
  SURVEY_FROZEN_FIELD_CODE,
  SURVEY_WINDOW_INVALID_CODE,
  SURVEY_BILINGUAL_REQUIRED_CODE,
  SURVEY_QUESTIONNAIRE_INVALID_CODE,
  SURVEY_ANSWER_INVALID_CODE,
  SURVEY_ALREADY_RESPONDED_CODE,
  SURVEY_OTHER_VOTE_CODE,
  SURVEY_AUDIENCE_UNSUPPORTED_CODE,
  SURVEY_QUESTIONNAIRE_VIOLATIONS,
  SURVEY_ANSWER_VIOLATIONS,
  type SurveyQuestionnaireViolation,
  type SurveyAnswerViolation,
  SurveyNotFoundError,
  SurveyStateError,
  SurveyFrozenFieldError,
  SurveyWindowInvalidError,
  SurveyBilingualRequiredError,
  SurveyQuestionnaireInvalidError,
  SurveyAnswerInvalidError,
  SurveyAlreadyRespondedError,
  SurveyAudienceUnsupportedError,
  SURVEY_ACT_REFUSALS,
  type SurveyActRefusal,
  SurveyActRefusedError,
} from './errors.js';
