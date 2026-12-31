// Typed API client seam (Story 1.11b, DD-7).
//
// A thin hand-written fetch layer that parses every response with the SAME
// `@twt/contracts` Zod schemas the server validates against — single source of
// transport types, no hand-written shadow types (arch Naming L3719-3723). The full
// OpenAPI→client codegen is deferred (DD-7). Every call rides the HttpOnly +
// SameSite=Lax session cookie via `credentials: 'include'`; a 401 surfaces as an
// `ApiError` the router/Query layer redirects to /login on.

import {
  AuditIntegrityAcknowledgement,
  AuditIntegrityCheckList,
  AuditIntegrityCheckResult,
  // Story 14.3 — the personal data breach register (`/api/v1/data-protection/…`).
  BreachEntryAppendRequest,
  BreachIncidentDetailResponse,
  BreachIncidentListResponse,
  BreachIncidentOpenRequest,
  BreachMembersOnRecordResponse,
  BreachSignalListResponse,
  ClauseDraftResponse,
  ClauseVersionResponse,
  DeployTriggerResponse,
  DiffPreviewResponse,
  ConvergenceMergeResponse,
  ConvergenceOverrideResponse,
  HelplineClaimIntakeResponse,
  HelplineOperatorEventResponse,
  LoginResponse,
  PendingIntakeAttemptsResponse,
  MemberSearchResponse,
  MemberValidityResponse,
  // Story 10.10 — member moderation (suspend / terminate / restore).
  ModerationActionResponse,
  ModerationHistoryResponse,
  ModeratedMembersListResponse,
  ModerationRationaleResponse,
  ReasonCodesListResponse,
  VerifierConsoleResponse,
  type VerifierConsoleResponse as VerifierConsole,
  VerifierDecisionResponse,
  LateWarningReasonResponse,
  ApprovalWarningReasonListResponse,
  AdminWorkplacesResponse,
  AdminWorkplaceWriteResponse,
  KnownPeopleCampaignListResponse,
  KnownPeopleCampaignWriteResponse,
  WorkplaceRequestQueueResponse,
  WorkplaceRequestWriteResponse,
  type AdminWorkplaceAddRequest,
  type AdminWorkplacesQuery,
  ApprovalWarningReasonWriteResponse,
  type VerifierDecisionResponse as VerifierDecision,
  type VerifierDecisionRequest as VerifierDecisionPayload,
  type VerifierDecisionReviseRequest as VerifierDecisionRevisePayload,
  type LateWarningReasonRequest as LateWarningReasonPayload,
  type ApprovalWarningReasonWriteRequest as ApprovalWarningReasonWritePayload,
  // Story 6.15 — the verifier concealment-linkage assessment surface (record/revise).
  ConcealmentAssessmentResponse,
  type ConcealmentAssessmentResponse as ConcealmentAssessment,
  type ConcealmentAssessmentRequest as ConcealmentAssessmentPayload,
  // Story 6.13 — the State-Trustee cycle-freeze surface (pending list + decision + commit).
  CloseForPaidDeathResponse,
  CycleFreezePendingResponse,
  CycleFreezeDecisionResponse,
  CycleFreezeCommitResponse,
  type CloseForPaidDeathResponse as CloseForPaidDeathResult,
  type CycleFreezePendingResponse as CycleFreezePending,
  type CycleFreezeDecisionResponse as CycleFreezeDecision,
  type CycleFreezeCommitResponse as CycleFreezeCommit,
  type CycleFreezeDecisionRequest as CycleFreezeDecisionPayload,
  type CycleFreezeCommitRequest as CycleFreezeCommitPayload,
  // Story 6.14 — the R9 special-case voting surface DTOs.
  R9QueueResponse,
  R9PanelResponse,
  R9SessionResponse,
  R9VoteResponse,
  R9FinalizeResponse,
  R9VotesByTrusteeResponse,
  type R9QueueResponse as R9Queue,
  type R9PanelResponse as R9Panel,
  type R9SessionResponse as R9Session,
  type R9VoteResponse as R9VoteResult,
  type R9FinalizeResponse as R9Finalize,
  type R9VotesByTrusteeResponse as R9VotesByTrustee,
  type R9OpenSessionRequest as R9OpenPayload,
  type R9VoteRequest as R9VotePayload,
  type R9CancelRequest as R9CancelPayload,
  // Story 6.16 — the internal 3-stage appeal surface DTOs.
  AdminAppealCaseResponse,
  AppealDecisionResponse,
  AppealPanelSessionResponse,
  AppealPanelVoteResponse,
  AppealPanelFinalizeResponse,
  AppealDecisionsByReviewerResponse,
  AppealCasesResponse,
  AppealEligiblePanelResponse,
  AppealReviewersResponse,
  // ⭐ Story 6.43 — what a family sent with its review.
  AppealFamilyAddedResponse,
  AppealFamilyPaperLinkResponse,
  AppealFamilyPaperPageResponse,
  AppealFamilyResponse,
  AppealPaperDarkenResponse,
  AppealPaperReceiversResponse,
  HelplineAppealWordsResponse,
  type AppealPaperDarkenRequest,
  type HelplineAppealWordsRequest,
  type AdminAppealCaseResponse as AppealCase,
  type AppealDecisionResponse as AppealDecision,
  type AppealPanelSessionResponse as AppealPanelSession,
  type AppealPanelVoteResponse as AppealPanelVoteResult,
  type AppealPanelFinalizeResponse as AppealFinalize,
  type AppealDecisionsByReviewerResponse as AppealDecisionsByReviewer,
  type AppealStage1ReviewRequest as AppealStage1Payload,
  type AppealStage2OpenRequest as AppealOpenPayload,
  type AppealStage2VoteRequest as AppealVotePayload,
  type AppealStage2FinalizeRequest as AppealFinalizePayload,
  type AppealStage2CancelRequest as AppealCancelPayload,
  type AppealStage3DecideRequest as AppealStage3Payload,
  // Stories 7.5, 7.21 — the contribution amount: the view, entering / approving / withdrawing a change, the line on every page.
  PoolFixedAmountView,
  PoolFixedAmountApprovalResponse,
  PoolFixedAmountProposalResponse,
  type PoolFixedAmountView as FixedAmountView,
  type PoolFixedAmountApprovalResponse as FixedAmountApproval,
  type PoolFixedAmountProposalResponse as FixedAmountProposal,
  type PoolFixedAmountProposalKind as FixedAmountKind,
  type PoolFixedAmountFirstProposalRequest,
  type PoolFixedAmountStandardProposalRequest,
  POOL_FIXED_AMOUNT_MISSING_MAX,
  PoolFixedAmountMissingListResponse,
  type PoolFixedAmountMissingListResponse as FixedAmountMissingList,
  StepUpRequestResponse,
  StepUpVerifyResponse,
  ProvisionedPariwar,
  ProvisioningStatusList,
  PublishClauseResponse,
  RecoveryConsumeResponse,
  SessionResponse,
  DegradedBridgeSmsSwitchResponse,
  DegradedModeActiveResponse,
  DegradedModeDeclarationResponse,
  DISASTER_DECISION_LIST_MAX,
  DISASTER_WINDOW_ACTIVE_MAX,
  DISASTER_WINDOW_HISTORY_MAX,
  DisasterDecisionListResponse,
  DisasterDecisionResponse,
  DisasterWindowActiveListResponse,
  DisasterWindowListResponse,
  DisasterWindowResponse,
  DirectoryPublicationStatusResponse,
  NomineeBankMaskingScheduleResponse,
  DriveTargetVisibilityResponse,
  PariwarSahyogTotalsResponse,
  WaConfigResponse,
  WaTemplateDto,
  WaTemplatesResponse,
  TelegramConfigResponse,
  AnnouncementChannelsConfigResponse,
  AnnouncementPostsResponse,
  type AnnouncementChannelsConfigResponse as AnnouncementChannelsConfig,
  type AnnouncementChannelsConfigUpsertRequest,
  type AnnouncementPostsResponse as AnnouncementPosts,
  type DegradedBridgeSmsSwitchResponse as DegradedBridgeSmsSwitch,
  type DegradedBridgeSmsSwitchSetRequest,
  type DegradedModeActiveResponse as DegradedModeActive,
  type DegradedModeDeclarationResponse as DegradedModeDeclaration,
  type DegradedModeDeclareRequest,
  type DisasterWindowActiveListResponse as DisasterWindowActiveList,
  type DisasterWindowListResponse as DisasterWindowList,
  type DisasterWindowProposeRequest,
  type DisasterWindowResponse as DisasterWindow,
  type DisasterDecisionListResponse as DisasterDecisionList,
  type DisasterDecisionRecordRequest,
  type DisasterDecisionResponse as DisasterDecision,
  type DirectoryPublicationStatusResponse as DirectoryPublicationStatus,
  type NomineeBankMaskingScheduleResponse as NomineeBankMaskingSchedule,
  type DriveTargetVisibilityResponse as DriveTargetVisibilityStatus,
  type PariwarSahyogTotalsResponse as PariwarSahyogTotals,
  type SetDirectoryPublicationRequest,
  type SetDriveTargetVisibilityRequest,
  type SetNomineeBankMaskingRequest,
  type WaConfigResponse as WaConfig,
  type WaConfigUpsertRequest,
  type WaTemplateDto as WaTemplate,
  type WaTemplateUpsertRequest,
  type WaTemplatesResponse as WaTemplates,
  type TelegramConfigResponse as TelegramConfig,
  type TelegramConfigUpsertRequest,
  type ConvergenceMergeRequest,
  type ConvergenceMergeResponse as ConvergenceMergeResult,
  type ConvergenceOverrideRequest,
  type ConvergenceOverrideResponse as ConvergenceOverrideResult,
  type HelplineClaimIntakeRequest,
  type HelplineClaimIntakeResponse as HelplineClaimIntakeResult,
  type HelplineOperatorEventRequest,
  type HelplineOperatorEventResponse as HelplineOperatorEventResult,
  type PendingIntakeAttemptsResponse as PendingConvergence,
  type MemberSearchRequest,
  type MemberSearchResponse as MemberSearchResult,
  type MemberValidityResponse as MemberValidityResult,
  type ModerateMemberRequest,
  type ModerationAction,
  type ModerationActionResponse as ModerationActionResult,
  type ModerationHistoryResponse as ModerationHistoryResult,
  type ModeratedMembersListResponse as ModeratedMembersListResult,
  type ModerationRationaleResponse as ModerationRationaleResult,
  type ReasonCodesListResponse as ReasonCodesListResult,
  type StepUpRequestResponse as StepUpRequestResult,
  type StepUpVerifyResponse as StepUpVerifyResult,
  type AddPariwarRequest as AddPariwarPayload,
  type AuditIntegrityAcknowledgement as Acknowledgement,
  type AuditIntegrityCheckList as CheckList,
  type AuditIntegrityCheckResult as CheckResult,
  type ClauseDraftResponse as ClauseDraft,
  type ClauseVersionResponse as ClauseVersion,
  type CreateDraftBody,
  type DeployTriggerResponse as DeployResult,
  type DiffPreviewResponse as DiffPreview,
  type LoginResponse as LoginResult,
  type ProvisionedPariwar as Provisioned,
  type ProvisioningStatusList as StatusList,
  type PublishClauseResponse as Published,
  ReconciliationActionResponse,
  ReconciliationCaseDetail,
  ReconciliationQueueResponse,
  type ReconciliationConfirmRequest,
  type ReconciliationRecoverRequest,
  type ReconciliationRejectRequest,
  type ReconciliationReverseRequest,
  // Story 10.3 — the helpdesk operator call-to-ticket surface (create + registry-driven categories).
  CreateTicketResponse,
  HelpdeskCategoryListResponse,
  type CreateTicketRequest,
  type CreateTicketResponse as HelpdeskTicket,
  type HelpdeskCategoryListResponse as HelpdeskCategoryList,
  // Story 10.4 — the helpdesk responder console (queue + detail + transitions).
  HelpdeskQueueResponse,
  HelpdeskAdminTicketDetailResponse,
  type HelpdeskQueueResponse as HelpdeskQueue,
  type HelpdeskAdminTicketDetailResponse as HelpdeskAdminTicketDetail,
  type SessionResponse as Session,
  type UpdateClauseDraftRequest,
  // Story 10.5 — the News/Blog admin authoring surface DTOs.
  NewsPostResponse,
  NewsPostListResponse,
  type NewsPostResponse as NewsPost,
  type NewsPostListResponse as NewsPostList,
  type CreateDraftRequest as NewsCreateDraftBody,
  type UpdateDraftRequest as NewsUpdateDraftBody,
  // Story 12.2 — the admin MODULE surface DTOs (partner offers: wizard, partners, publish, withdraw).
  AuthorModuleResponse,
  ModuleDetailResponse,
  ModuleListResponse,
  ModulePartnerListResponse,
  ModulePartnerResponse,
  ModuleScopeOptionsResponse,
  PublishModuleResponse,
  RecordPartnerFormTotalsResponse,
  ModuleShelfPositionResponse,
  ModuleWithdrawnAfterDeliveryResponse,
  WithdrawModuleResponse,
  type AuthorModuleRequest as AuthorModuleBody,
  type CreateModulePartnerRequest as CreateModulePartnerBody,
  type ModuleState,
  type PublishModuleRequest as PublishModuleBody,
  type RecordPartnerFormTotalsRequest as RecordPartnerFormTotalsBody,
  // Story 10.9 — the Banner/Popup admin authoring surface DTOs.
  BannerResponse,
  BannerListResponse,
  type BannerResponse as Banner,
  type BannerListResponse as BannerList,
  type CreateBannerRequest as CreateBannerBody,
  type UpdateBannerRequest as UpdateBannerBody,
  // Story 10.15 — the Survey/Poll admin authoring + RESULTS surface DTOs.
  SurveyResponse,
  SurveyDetailResponse,
  SurveyListResponse,
  SurveysWaitingResponse,
  SURVEYS_WAITING_MAX,
  SurveyAggregateResponse,
  SurveyFreeTextListResponse,
  type SurveyResponse as Survey,
  type SurveyDetailResponse as SurveyDetail,
  type SurveyListResponse as SurveyList,
  type SurveysWaitingResponse as SurveysWaiting,
  type EnterSurveyDecisionRequest as EnterSurveyDecisionBody,
  type SurveyAggregateResponse as SurveyAggregate,
  type SurveyFreeTextListResponse as SurveyFreeTextList,
  type CreateSurveyRequest as CreateSurveyBody,
  type UpdateSurveyRequest as UpdateSurveyBody,
  type SurveyDisplayState,
  // Story 10.7 — the reports-&-exports library DTOs.
  ReportExportListResponse,
  ReportRequestResponse,
  ReportStatusResponse,
  type ReportRequest as ReportRequestBody,
  type ReportRequestResponse as ReportRequestResult,
  type ReportStatusResponse as ReportStatus,
  type ReportExportListResponse as ReportExportList,
  // Story 10.8 — the feature-flag inventory + flip DTOs.
  FeatureFlagInventoryResponse,
  FeatureFlagFlipResponse,
  FeatureFlagVersionsResponse,
  type FeatureFlagInventoryResponse as FeatureFlagInventory,
  type FeatureFlagInventoryEntry as FeatureFlagEntry,
  type FeatureFlagFlipRequest as FeatureFlagFlipBody,
  type FeatureFlagFlipResponse as FeatureFlagFlipResult,
  type FeatureFlagVersionsResponse as FeatureFlagVersions,
  TrusteeLiteResponse,
  type TrusteeLiteResponse as TrusteeLite,
  // Story 10.12 — the per-Pariwar custom-field definition + member-value DTOs.
  CustomFieldDefinitionsResponse,
  PublishCustomFieldDefinitionResponse,
  MemberCustomFieldsResponse,
  type CustomFieldDefinitionsResponse as CustomFieldDefinitions,
  type CustomFieldDefinitionVersion as CustomFieldVersion,
  type CustomFieldDefinition as CustomFieldDefinitionBody,
  type PublishCustomFieldDefinitionRequest as PublishCustomFieldBody,
  type PublishCustomFieldDefinitionResponse as PublishCustomFieldResult,
  type MemberCustomFieldsResponse as MemberCustomFields,
  type SetMemberCustomFieldsRequest as SetMemberCustomFieldsBody,
  ActiveDataRightsExportResponse,
  DATA_RIGHTS_STEP_UP_CONTEXT,
  MODERATION_APPEAL_STEP_UP_CONTEXT,
  ModerationAppealsListResponse,
  ModerationAppealDetailResponse,
  ModerationAppealDecidedResponse,
  type DecideModerationAppealRequest,
  MemorialReviewDecisionResponse,
  MemorialReviewDetailResponse,
  MemorialReviewListResponse,
  MemorialWithdrawApprovalResponse,
  type MemorialReviewDecisionInput,
  type MemorialWithdrawApprovalInput,
  MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT,
  MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT,
  MemorialTakedownDriveResponse,
  MemorialTakedownKinshipRemovalResponse,
  MemorialTakedownMemberDrivesResponse,
  MemorialTakedownOpenRequestsResponse,
  MemorialTakedownOutcomeResponse,
  MemorialTakedownRequestResponse,
  type MemorialTakedownKinshipRemovalInput,
  type MemorialTakedownOutcomeInput,
  type MemorialTakedownRequestInput,
  MemberDirectDeliveryResponse,
  OffPortalErasureResponse,
  OffPortalExportResponse,
  RecordCorrectionResponse,
  StaffMediatedDeliveryResponse,
  ClaimsUnderCorrectionResponse,
  ChangeCorrectionMustActResponse,
  CorrectionLetterDto,
  CorrectionLetterAddressResponse,
  CorrectionLetterScreenshotResponse,
  type ChangeCorrectionMustActRequest,
  type RecordCorrectionLetterRequest,
  ClosureDecisionClaimResponse,
  ClosureDirectionResponse,
  ClosureLetterAddressResponse,
  ClosureLetterDto,
  ClosureLetterScreenshotResponse,
  ClosureLettersOwedResponse,
  CorrectionClosureDto,
  DirectionInboxResponse,
  EscalatedClosureDetailResponse,
  EscalatedClosuresResponse,
  NoCorrectionNeededResponse,
  PariwarClosureQueueResponse,
  RefileConfirmationResponse,
  type ClosureDirectionRequest,
  type CorrectionClosureDecisionRequest,
  type EscalatedClosureDecisionRequest,
  type NoCorrectionNeededApproveRequest,
  type NoCorrectionNeededKeepRequest,
  type RecordClosureLetterRequest,
  CertificateLetterAddressResponse,
  CertificateLetterDto,
  CertificateLetterScreenshotResponse,
  CertificateRemindersResponse,
  type RecordCertificateLetterRequest,
  ContactCallDto,
  ContactCallNumberResponse,
  type RecordContactCallRequest,
  NomineeBankStatusResponse,
  NomineeNameCheckResponse,
  NomineeNameCheckWriteResponse,
  type NomineeNameCheckRequest,
  NomineeCorrectionListResponse,
  NomineeCorrectionWriteResponse,
  NomineeDeclarationSnapshotsResponse,
  NomineeDeclarationTimelineResponse,
  NomineeDeterminationWriteResponse,
  NomineeRefusalListResponse,
  NomineeCorrectionPendingListResponse,
  NomineeCorrectionRaisableClaimsResponse,
  type NomineeCorrectionDecisionRequest,
  type NomineeCorrectionRaiseRequest,
  type NomineeDeterminationRequest,
  DeathCertificateHelplineClaimsResponse,
  HelplineAnswersResponse,
  HelplineAppealClaimsResponse,
  HelplineCodeSendResponse,
  type HelplineCodeLocale,
  InitiateAppealResponse,
  PrefileCheckResponse,
  PrefileVerifyResponse,
  RefusalReasonVerifyResponse,
  RequestAnswerVerifyResponse,
  DeathCertificateHistoryResponse,
  DeathCertificateReviewWriteResponse,
  type FraudFindingRequest,
  FraudFindingResponse,
  FraudFlagCloseResponse,
  FraudFlagReopenResponse,
  type FraudFlagRequest,
  type FraudFlagStepRequest,
  FraudFlagResponse,
  FraudInvestigationResponse,
  NomineeInvestigationResponse,
  NomineeStepResponse,
  NomineeWorkResponse,
  SuccessionActResponse,
  SuccessionPaperResponse,
  SuccessionProofResponse,
  SuccessionResponse,
  type NomineeCallRequest,
  type NomineeDoubtRequest,
  type NomineeFindingRequest,
  type NomineeNotReachedRequest,
  type NomineePersonAnswerRequest,
  type NomineeReviewRequest,
  type SuccessionDecisionRequest,
  type SuccessionDeclineRequest,
  type SuccessionGivesWayRequest,
  type SuccessionPersonRequest,
  MemberFraudClaimsResponse,
  OpenFraudInvestigationsResponse,
  // Story 6.22d — the fraud register's member ban (refer → impose / decline → lift) and the register page's read.
  type FraudBanImposeRequest,
  type FraudBanReferRequest,
  type FraudBanStepRequest,
  FraudBanStepResponse,
  FraudRegisterResponse,
  LapseClaimantNumberResponse,
  LapseExceptionCaseResponse,
  LapseExceptionListResponse,
  type LapseExceptionRequest,
  LapseExceptionResponse,
  MembershipCheckPreviewResponse,
  type MembershipCheckRequest,
  MembershipCheckWriteResponse,
  FeeBankDateListResponse,
  type FeeBankDateRequest,
  FeeBankDateWriteResponse,
  type RenewalReferenceRequest,
  RenewalReferenceResponse,
  type DeathCertificateReviewRequest,
  ClaimDocumentUploadResponse,
  RecordNomineeBankResponse,
  type RecordNomineeBankHelplineRequest,
  ClaimContactDetailsResponse,
  ClaimContactPresenceResponse,
  RecordHelplineClaimContactResponse,
  type RecordHelplineClaimContactRequest,
  HelplinePeerRequestListResponse,
  PeerRequestSaveAnswerResponse,
  PeerRequestSubmitResponse,
  type PeerRequestAnswerValue,
  ClaimPeerAnswersResponse,
  FamilyAnswersDisplay,
  GroundInspectionQuestionnaireResponse,
  GroundInspectionSaveAnswerResponse,
  NoteWithheldReason,
  QuestionnaireDirectRequest,
  QuestionnairePariwarsKeepingOwnResponse,
  QuestionnaireStepResponse,
  QuestionnaireVersionDetailResponse,
  QuestionnaireVersionListResponse,
  type QuestionnaireApproveRequest,
  type QuestionnaireMakeLiveRequest,
  type QuestionnaireProposeRequest,
  type QuestionnaireRevertRequest,
  type QuestionnaireVersionKind,
  // Story 3.13 — staff check a typed-in identity in life (the queue, the detail, the record, the audited number reveal).
  IdentityCheckDetailResponse,
  IdentityCheckMobileResponse,
  IdentityCheckQueueResponse,
  IdentityCheckRecordResponse,
  type IdentityCheckRecordRequest,
  // Story 3.16 — the staff review of uploaded photos (the audited link, route E's form, the destroy act).
  IdentityCheckAadhaarDestroyResponse,
  IdentityDocumentLinkResponse,
  type IdentityCheckAadhaarDestroyRequest,
  type IdentityCheckDocumentsReviewRequest,
  BankStatementUploadResponse,
  StatementDrivesResponse,
  StatementSetAsideResponse,
  type StatementSetAsideReasonCode,
  StatementWithdrawResponse,
  StatementWithdrawalCount,
  type StatementWithdrawReasonCode,
  CloseTranscriptionResponse,
  OpenStatementResponse,
  SendStatementListResponse,
  TranscriptionDecisionResponse,
  TranscriptionResponse,
  type AcceptTranscriptionRequest,
  type CloseTranscriptionRequest,
  type SendStatementListRequest,
  type TranscriptionSendBackReason,
} from '@twt/contracts';
// Story 13.1a — the field-worker console (register, approve, find a worker and read their code).
import {
  ApproveFieldWorkerResponse,
  DecideFieldWorkerEndingAppealResponse,
  FieldWorkerAppealEligiblePage,
  FieldWorkerEndingAppeal,
  FieldWorkerEndingAppealPage,
  FieldWorkerEndingAppealsOf,
  type FieldWorkerEndingAppealChannel,
  type FieldWorkerEndingAppealOutcome,
  type FieldWorkerEndingAppealState,
  FieldWorkerAllocationFlagsPage,
  FieldWorkerBroughtInMembersPage,
  FieldWorkerBroughtInSummary,
  type FieldWorkerBroughtInStanding,
  FieldWorkerCodeResponse,
  FieldWorkerDistrictsResponse,
  FieldWorkerIdentityResponse,
  FieldWorkerLifecycleResult,
  FieldWorkerListResponse,
  FieldWorkerLog,
  FieldWorkerMoveRequestDetail,
  FieldWorkerMoveRequestPage,
  FieldWorkerMoveRequestResult,
  FieldWorkerNoticePage,
  FieldWorkerNoticePersonResponse,
  RegisterFieldWorkerResponse,
  FieldWorkerReachCheckCloseResult,
  FieldWorkerReachCheckMobile,
  FieldWorkerReachChecksCount,
  FieldWorkerReachChecksPage,
  type FieldWorkerReachCheckListStatus,
  type FieldWorkerReachCheckOutcome,
  FieldWorkerSignalReviewResult,
  FieldWorkerSignalsCount,
  FieldWorkerSignalsPage,
  type FieldWorkerSignalContext,
  type FieldWorkerSignalOutcome,
  type FieldWorkerMoveRefusalReason,
  type FieldWorkerState,
  type MoveFieldWorkerRequest,
  type RegisterFieldWorkerRequest,
  type SuspendFieldWorkerRequest,
  type TerminateFieldWorkerRequest,
} from '@twt/contracts';
import { z } from 'zod';


/** A typed transport error — carries the HTTP status + the server's error code. */
export class ApiError extends Error {
  public constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /** The envelope's safe structured context (`error.details`) — e.g. a 409's `reason`. */
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  public get isUnauthorized(): boolean {
    return this.status === 401;
  }
  public get isForbidden(): boolean {
    return this.status === 403;
  }
}

/** Render a caught error (typically from a React Query mutation/query) as a short user-facing string. */
export function errorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) return `${error.code}: ${error.message}`;
  return error instanceof Error ? error.message : 'Something went wrong.';
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: unknown };
}

/**
 * Core fetch: same-origin, cookie-bearing, schema-validated. The schema's INPUT
 * type is left `unknown` so `T` infers purely from the schema OUTPUT — branded
 * contracts (e.g. `PariwarIdSchema = z.string().uuid().brand()`) have a plain-string
 * input but a branded output, which would otherwise collapse the inference.
 */
async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });

  if (!res.ok) {
    let code = `http.${res.status}`;
    let message = res.statusText || 'Request failed';
    let details: unknown;
    try {
      const body = (await res.json()) as ErrorEnvelope;
      if (body.error?.code) code = body.error.code;
      if (body.error?.message) message = body.error.message;
      details = body.error?.details;
    } catch {
      // Non-JSON error body — keep the status-derived defaults.
    }
    throw new ApiError(res.status, code, message, details);
  }

  // 204 (logout) has no body to parse.
  if (res.status === 204) return undefined as T;
  return schema.parse(await res.json());
}

/**
 * True when a save may or may not have happened: no answer came, the answer could not be read, or a gateway answered for the server
 * (Story 11b.24, S7). ⚠ For SAVES only: after a failed load there is nothing to be unsure about.
 */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof ApiError ? [502, 503, 504].includes(error.status) : Boolean(error);
}

/**
 * Code review patch (2026-10-02): the shared error-parsing tail of a multipart upload — `apiFetch` itself can't
 * be reused for these (it unconditionally sets `content-type: application/json`, which breaks a `FormData` body's
 * browser-generated multipart boundary header). Extracted so `uploadGroundInspectionPhoto` and
 * `recordClosureLetterDelivery` stop hand-duplicating the identical error-parsing block.
 */
async function throwIfNotOk(res: Response, fallbackMessage: string): Promise<void> {
  if (res.ok) return;
  let code = `http.${res.status}`;
  let message = res.statusText || fallbackMessage;
  try {
    const b = (await res.json()) as ErrorEnvelope;
    if (b.error?.code) code = b.error.code;
    if (b.error?.message) message = b.error.message;
  } catch {
    // keep defaults
  }
  throw new ApiError(res.status, code, message);
}

// ── Audit-integrity surface (Story 1.11b) ─────────────────────────────────────

/** GET the recent integrity-check history (default 30, most-recent first). */
export function listIntegrityChecks(limit = 30): Promise<CheckList> {
  return apiFetch(`/api/v1/audit/integrity-checks?limit=${limit}`, AuditIntegrityCheckList);
}

/** POST an on-demand verification of the whole global chain (the 1.11a endpoint). */
export function runVerification(): Promise<CheckResult> {
  return apiFetch('/api/v1/audit/verify-integrity', AuditIntegrityCheckResult, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/** POST an acknowledgement of a (failed) check with an investigation-ticket ref. */
export function acknowledgeCheck(
  checkId: string,
  ticketRef: string,
): Promise<Acknowledgement> {
  return apiFetch(
    `/api/v1/audit/integrity-checks/${encodeURIComponent(checkId)}/acknowledge`,
    AuditIntegrityAcknowledgement,
    { method: 'POST', body: JSON.stringify({ ticketRef }) },
  );
}

// ── Multi-Pariwar provisioning surface (Story 1.15) ───────────────────────────

/** GET the provisioning-status view: provisioned Pariwars + latest deploy status. */
export function listProvisionedPariwars(limit = 100): Promise<StatusList> {
  return apiFetch(`/api/v1/provisioning/pariwars?limit=${limit}`, ProvisioningStatusList);
}

/** POST the Add-Pariwar form → provisions a new Pariwar (mints id + persists passport). */
export function addPariwar(payload: AddPariwarPayload): Promise<Provisioned> {
  return apiFetch('/api/v1/provisioning/pariwars', ProvisionedPariwar, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** POST to trigger a Dokploy build for an existing Pariwar via the deploy seam. */
export function triggerDeploy(pariwarId: string): Promise<DeployResult> {
  return apiFetch(
    `/api/v1/provisioning/pariwars/${encodeURIComponent(pariwarId)}/deploy`,
    DeployTriggerResponse,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

// ── Niyamavali amendment-workflow surface (Story 2.4) ─────────────────────────
// Tenant-scoped under /p/:pariwarId/. Each call parses the response with the
// `@twt/contracts` schema the server validates against (DD-7 — no shadow types).

const niyBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/niyamavali`;

/** GET the registry (latest version per clause), newest-first. */
export function listClauses(pariwarId: string, limit = 50): Promise<ClauseVersion[]> {
  return apiFetch(`${niyBase(pariwarId)}/clauses?limit=${limit}`, z.array(ClauseVersionResponse));
}

/** GET clause drafts, optionally filtered by lifecycle state. */
export function listDrafts(pariwarId: string, status?: string, limit = 50): Promise<ClauseDraft[]> {
  const q = status ? `&status=${encodeURIComponent(status)}` : '';
  return apiFetch(`${niyBase(pariwarId)}/clauses/drafts?limit=${limit}${q}`, z.array(ClauseDraftResponse));
}

/** GET a single draft (the reviewer loads the exact pending content — AC1d). */
export function getDraft(pariwarId: string, draftId: string): Promise<ClauseDraft> {
  return apiFetch(`${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}`, ClauseDraftResponse);
}

/** POST a new draft (create | amend). */
export function createDraft(pariwarId: string, body: CreateDraftBody): Promise<ClauseDraft> {
  return apiFetch(`${niyBase(pariwarId)}/clauses/drafts`, ClauseDraftResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** PUT an edit to a draft (resets the sign-off — content-bound, AC1d). */
export function updateDraft(
  pariwarId: string,
  draftId: string,
  patch: UpdateClauseDraftRequest,
): Promise<ClauseDraft> {
  return apiFetch(`${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}`, ClauseDraftResponse, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

/** GET the structured + rendered diff preview (AC1c). */
export function getDraftDiff(pariwarId: string, draftId: string): Promise<DiffPreview> {
  return apiFetch(
    `${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}/diff`,
    DiffPreviewResponse,
  );
}

/** POST submit-for-review (draft → in_review). */
export function submitForReview(pariwarId: string, draftId: string): Promise<ClauseDraft> {
  return apiFetch(
    `${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}/submit-for-review`,
    ClauseDraftResponse,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

/** POST a non-author tone-review sign-off. */
export function signoffDraft(pariwarId: string, draftId: string): Promise<ClauseDraft> {
  return apiFetch(
    `${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}/tone-review`,
    ClauseDraftResponse,
    { method: 'POST', body: JSON.stringify({ confirm: true }) },
  );
}

/** POST publish (audit-logged, tone-review-gated). Throws ApiError(409) when ungated. */
export function publishDraft(pariwarId: string, draftId: string): Promise<Published> {
  return apiFetch(
    `${niyBase(pariwarId)}/clauses/drafts/${encodeURIComponent(draftId)}/publish`,
    PublishClauseResponse,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

// ── Member-status surface (Story 4.7) ─────────────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/members. The AR-65 compound-read-model
// search + the FR-12A validity read the `<MemberStatusPanel>` renders. Each call
// parses with the `@twt/contracts` schema the server validates against (DD-7).

const adminMemberBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members`;

/** POST the AR-65 compound-read-model member search (exact-match: memberId | mobile | pariwar browse). */
export function searchMembers(
  pariwarId: string,
  body: MemberSearchRequest,
): Promise<MemberSearchResult> {
  return apiFetch(`${adminMemberBase(pariwarId)}/search`, MemberSearchResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET a member's FR-12A validity payload (scope-gated, audited server-side). */
export function getMemberValidity(
  pariwarId: string,
  memberId: string,
): Promise<MemberValidityResult> {
  return apiFetch(
    `${adminMemberBase(pariwarId)}/${encodeURIComponent(memberId)}/validity`,
    MemberValidityResponse,
  );
}

// ── Member moderation (Story 10.10) ───────────────────────────────────────────
// Suspend / terminate / restore + the two reads. Every write is gated server-side on the EXISTING
// `member.moderate` key AND on step-up with a PER-ACTION context — so a 403 `auth.step_up_required`
// from one of these is the SIGNAL to elevate for THAT action, and an elevation minted for a restore
// will not satisfy a termination (the helpline-intake elevation flow, applied per action).
//
// ⚠ These routes are NOT under `adminMemberBase`: they live at `/p/:pariwarId/members/:memberId/
// moderation/*`, matching the server's route registration. Do not "tidy" them onto the admin base.

/** The moderation base for one member. */
function moderationBase(pariwarId: string, memberId: string): string {
  return `/api/v1/p/${encodeURIComponent(pariwarId)}/members/${encodeURIComponent(memberId)}/moderation`;
}

/** POST a moderation action. `action` selects the route — it is never carried in the body. */
export function moderateMember(
  pariwarId: string,
  memberId: string,
  action: ModerationAction,
  body: ModerateMemberRequest,
): Promise<ModerationActionResult> {
  return apiFetch(`${moderationBase(pariwarId, memberId)}/${action}`, ModerationActionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET a member's current moderation standing + history (server-derived `legal_actions`). */
export function getModerationHistory(
  pariwarId: string,
  memberId: string,
): Promise<ModerationHistoryResult> {
  return apiFetch(moderationBase(pariwarId, memberId), ModerationHistoryResponse);
}

/**
 * GET ONE moderation action's decrypted free-text rationale (review follow-up — this is the admin
 * TRIGGER the decrypt endpoint was built for; without it the endpoint existed and nothing could
 * reach it, so a recorded rationale was write-only in practice).
 *
 * Deliberately NOT folded into `getModerationHistory`: the rationale is Tier-1 PII and is fetched
 * ONE action at a time, on an explicit operator action, so a routine history render never decrypts
 * a whole page of it. `rationale` comes back `null` when the stored envelope is unreadable; a KMS
 * outage is a 503, not a null.
 */
export function getModerationRationale(
  pariwarId: string,
  memberId: string,
  moderationActionId: string,
): Promise<ModerationRationaleResult> {
  return apiFetch(
    `${moderationBase(pariwarId, memberId)}/${encodeURIComponent(moderationActionId)}/rationale`,
    ModerationRationaleResponse,
  );
}

/** GET the Pariwar's currently-moderated members (Decision 9 — the Story 10.11 read). */
export function listModeratedMembers(
  pariwarId: string,
  limit = 50,
): Promise<ModeratedMembersListResult> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/moderation/members?limit=${limit}`,
    ModeratedMembersListResponse,
  );
}

/**
 * GET the full frozen moderation reason-code registry (review follow-up) — the ONE source both
 * the server's `appliesTo` 422 and the moderation strip's dropdown/labels read. Not paginated.
 */
export function getModerationReasonCodes(pariwarId: string): Promise<ReasonCodesListResult> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/moderation/reason-codes`,
    ReasonCodesListResponse,
  );
}

// ── Helpline claim-filing surface (Story 6.3) ─────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/claims. The operator (Priya-path) files a claim on
// a bereaved caller's behalf. The route is gated server-side by [adminSession, scope,
// requirePermissionHook(claim.file), requireStepUp('claim_file')] — the step-up is the
// operator's OWN admin step-up (driven via the step-up request/verify endpoints below). A
// StepUpRequiredError (403, code 'auth.step_up_required') is the signal to run that elevation,
// NOT a hard error. The response carries `created` — false on a cross-channel convergence hit
// ("a claim already exists for this member"), true on a fresh filing.

const adminClaimsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims`;

/** POST the helpline intake → emit claim.intake_initiated (→ freeze), idempotently + convergently. */
export function initiateHelplineClaim(
  pariwarId: string,
  body: HelplineClaimIntakeRequest,
): Promise<HelplineClaimIntakeResult> {
  return apiFetch(`${adminClaimsBase(pariwarId)}/intake`, HelplineClaimIntakeResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST a non-freezing operator-action audit line (read-back confirm / AR-61 escalation —
 * Review Finding, AC4/AC5). No step-up: neither action mutates claim/member state. */
export function recordHelplineOperatorEvent(
  pariwarId: string,
  body: HelplineOperatorEventRequest,
): Promise<HelplineOperatorEventResult> {
  return apiFetch(`${adminClaimsBase(pariwarId)}/operator-event`, HelplineOperatorEventResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── ICP convergence-resolution surface (Story 6.4) ────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/claims/convergence. The operator/trustee
// <ConvergenceDecisionStrip> back end: list the pending cross-channel attempts + resolve each by
// MERGE (confirm convergence) or OVERRIDE (treat as separate — mints a distinct claim). Gated
// server-side by [adminSession, scope, requirePermissionHook(claim.file)] (+ step-up on override).

const adminConvergenceBase = (pariwarId: string): string =>
  `${adminClaimsBase(pariwarId)}/convergence`;

/** GET the pending intake attempts + their candidate canonical claims (the strip feed; AC2/AC3). */
export function listPendingConvergence(pariwarId: string): Promise<PendingConvergence> {
  return apiFetch(`${adminConvergenceBase(pariwarId)}/pending`, PendingIntakeAttemptsResponse);
}

/** POST confirm-convergence (union the channel into the canonical claim + flip the attempt). */
export function confirmConvergenceMerge(
  pariwarId: string,
  body: ConvergenceMergeRequest,
): Promise<ConvergenceMergeResult> {
  return apiFetch(`${adminConvergenceBase(pariwarId)}/merge`, ConvergenceMergeResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST override (treat the attempt as separate → mint a distinct claim + the override ledger row). */
export function overrideConvergence(
  pariwarId: string,
  body: ConvergenceOverrideRequest,
): Promise<ConvergenceOverrideResult> {
  return apiFetch(`${adminConvergenceBase(pariwarId)}/override`, ConvergenceOverrideResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Admin step-up surface (Story 1.9) — driven by the helpline console for §2.2 claim-filing.
// The operator elevates for actionContext 'claim_file' before the freeze-firing intake POST.

/** POST to request a step-up OTP for the named action context (delivery is seamed, Story 5.6/5.9). */
export function requestStepUp(actionContext: string): Promise<StepUpRequestResult> {
  return apiFetch('/api/v1/auth/step-up/request', StepUpRequestResponse, {
    method: 'POST',
    body: JSON.stringify({ actionContext }),
  });
}

/** POST the OTP to verify the step-up → the session gains a fresh elevated context (~5 min). */
export function verifyStepUp(otp: string): Promise<StepUpVerifyResult> {
  return apiFetch('/api/v1/auth/step-up/verify', StepUpVerifyResponse, {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });
}

// ── Story 10.21 — off-portal DPDPA data-rights fulfilment ─────────────────────
// The identity-verified administrative process for a member whose portal access has ended. Every
// route below is gated server-side by
//   [adminSession, scope, requirePermissionHook('member.data_rights', {dimension:'pariwar'}),
//    requireStepUp(DATA_RIGHTS_STEP_UP_CONTEXT)]
// ⛔ THE OTP SIDE MUST USE THE SAME IMPORTED CONSTANT. `requireStepUp` compares a BARE STRING by
// equality and the contract carries no allow-list, so a literal typed here would elevate the session
// under a context that can NEVER satisfy the gate — a permanently broken action, with nothing anywhere
// naming the cause. `requestDataRightsStepUp` below exists so no caller is tempted to pass a literal.
//
// ⭐ DELIVERY (AC-R1) AND CORRECTION (AC-R2) ARE BUILT — `grantMemberDirectDelivery`,
// `grantStaffMediatedDelivery` and `recordDataRightsCorrection` below.

const memberDataRightsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/member-data-rights`;

/** Request the step-up OTP for the data-rights context. ⛔ Always via this helper, never a literal. */
export function requestDataRightsStepUp(): Promise<StepUpRequestResult> {
  return requestStepUp(DATA_RIGHTS_STEP_UP_CONTEXT);
}

/**
 * BUILD the member's export off-session. ⛔ Builds only — it does not deliver.
 * `Idempotency-Key` is REQUIRED by the route; a fresh key per user-initiated attempt.
 */
export function buildOffPortalExport(
  pariwarId: string,
  input: { memberId: string; helpdeskTicketId: string; idempotencyKey: string },
): Promise<z.output<typeof OffPortalExportResponse>> {
  return apiFetch(`${memberDataRightsBase(pariwarId)}/export`, OffPortalExportResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({ member_id: input.memberId, helpdesk_ticket_id: input.helpdeskTicketId }),
  });
}

/**
 * The member's currently-active export, or `null` (code-review addition, this story). Lets the
 * operator surface recover `builtExportId` across a reload instead of relying solely on
 * `buildOffPortalExport`'s in-memory mutation result.
 */
export function getActiveDataRightsExport(
  pariwarId: string,
  memberId: string,
): Promise<z.output<typeof ActiveDataRightsExportResponse>> {
  return apiFetch(
    `${memberDataRightsBase(pariwarId)}/export/active?member_id=${encodeURIComponent(memberId)}`,
    ActiveDataRightsExportResponse,
  );
}

/** EXECUTE erasure off-session. ⛔ IRREVERSIBLE. `Idempotency-Key` REQUIRED. */
export function fulfilOffPortalErasure(
  pariwarId: string,
  input: { memberId: string; helpdeskTicketId: string; idempotencyKey: string },
): Promise<z.output<typeof OffPortalErasureResponse>> {
  return apiFetch(`${memberDataRightsBase(pariwarId)}/erasure`, OffPortalErasureResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({ member_id: input.memberId, helpdesk_ticket_id: input.helpdeskTicketId }),
  });
}

/**
 * PRIMARY delivery — member-direct. Issues the one-time OTP grant to the registered mobile.
 * ⛔ This is the route an operator should reach for FIRST and almost always.
 */
export function grantMemberDirectDelivery(
  pariwarId: string,
  input: { exportId: string; memberId: string; helpdeskTicketId: string; idempotencyKey: string },
): Promise<z.output<typeof MemberDirectDeliveryResponse>> {
  return apiFetch(`${memberDataRightsBase(pariwarId)}/delivery/member-direct`, MemberDirectDeliveryResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      export_id: input.exportId,
      member_id: input.memberId,
      helpdesk_ticket_id: input.helpdeskTicketId,
    }),
  });
}

/**
 * FALLBACK delivery — staff-mediated. ⛔ A NARROW EXCEPTION, not an alternative.
 *
 * ⭐ NEITHER "the member asked" NOR "the primary did not complete" IS SENT. Both are server-resolved,
 * and a client-suppliable flag for either would let the caller assert the very fact the gate exists to
 * check. Element 1 used to ride here as a `z.literal(true)` boolean hardcoded on this very line —
 * which is exactly what made it unfalsifiable and staff-authored (`2026-08-15-115`).
 * Decision `2026-08-15-116` cl.3 ruled it REMOVED: the server now reads the member's request from the
 * originating ticket, where the member authored it at intake, and refuses with a 409
 * (`member_data_rights.member_request_not_captured`) when the ticket carries none.
 * ⛔ Do not re-add it. The `helpdesk_ticket_id` below is what carries element 1 now.
 */
export function grantStaffMediatedDelivery(
  pariwarId: string,
  input: {
    exportId: string;
    memberId: string;
    helpdeskTicketId: string;
    attestation: string;
    idempotencyKey: string;
  },
): Promise<z.output<typeof StaffMediatedDeliveryResponse>> {
  return apiFetch(`${memberDataRightsBase(pariwarId)}/delivery/staff-mediated`, StaffMediatedDeliveryResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      export_id: input.exportId,
      member_id: input.memberId,
      helpdesk_ticket_id: input.helpdeskTicketId,
      attestation: input.attestation,
    }),
  });
}

/** AC-R2 — record a correction. ⛔ A record, not a member-profile write. */
export function recordDataRightsCorrection(
  pariwarId: string,
  input: {
    memberId: string;
    helpdeskTicketId: string;
    requestedChange: string;
    actionTaken: string;
    outcome: 'recorded' | 'applied' | 'declined';
    idempotencyKey: string;
  },
): Promise<z.output<typeof RecordCorrectionResponse>> {
  return apiFetch(`${memberDataRightsBase(pariwarId)}/correction`, RecordCorrectionResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': input.idempotencyKey },
    body: JSON.stringify({
      member_id: input.memberId,
      helpdesk_ticket_id: input.helpdeskTicketId,
      requested_change: input.requestedChange,
      action_taken: input.actionTaken,
      outcome: input.outcome,
    }),
  });
}

// ── Channel-config surface (Story 5.3) ────────────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/channel-config/whatsapp. The trustee WA
// config singleton + per-category UTILITY template mapping. The access-token field is
// a Secret-Manager NAME (a pointer), never a token value.

const waConfigBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/channel-config/whatsapp`;

/** GET the WA config singleton (zero-config defaults when unprovisioned). */
export function getWaConfig(pariwarId: string): Promise<WaConfig> {
  return apiFetch(waConfigBase(pariwarId), WaConfigResponse);
}

/** PUT (upsert) the WA config singleton. */
export function putWaConfig(pariwarId: string, body: WaConfigUpsertRequest): Promise<WaConfig> {
  return apiFetch(waConfigBase(pariwarId), WaConfigResponse, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** GET the per-category UTILITY template mapping. */
export function getWaTemplates(pariwarId: string): Promise<WaTemplates> {
  return apiFetch(`${waConfigBase(pariwarId)}/templates`, WaTemplatesResponse);
}

/** PUT (upsert) one category's template mapping. */
export function putWaTemplate(pariwarId: string, body: WaTemplateUpsertRequest): Promise<WaTemplate> {
  return apiFetch(`${waConfigBase(pariwarId)}/templates`, WaTemplateDto, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// ── Telegram config (Story 5.5) — the per-Pariwar Telegram Bot config singleton. The bot-token +
// webhook-secret-token fields are Secret-Manager NAMEs (pointers), never the values.

const telegramConfigBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/channel-config/telegram`;

/** GET the Telegram config singleton (zero-config defaults when unprovisioned). */
export function getTelegramConfig(pariwarId: string): Promise<TelegramConfig> {
  return apiFetch(telegramConfigBase(pariwarId), TelegramConfigResponse);
}

/** PUT (upsert) the Telegram config singleton. */
export function putTelegramConfig(pariwarId: string, body: TelegramConfigUpsertRequest): Promise<TelegramConfig> {
  return apiFetch(telegramConfigBase(pariwarId), TelegramConfigResponse, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// ── The Trust's announcement channels (Story 5.14) — the per-Pariwar config (one "channels live" switch, the Telegram channel id,
// the two invite links) and the "Posts" list (each post's Telegram state; the words to copy into the WhatsApp Channel while ON).

const announcementChannelsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/announcement-channels`;

/** GET the announcement channels config (the OFF defaults when none exists). */
export function getAnnouncementChannelsConfig(pariwarId: string): Promise<AnnouncementChannelsConfig> {
  return apiFetch(announcementChannelsBase(pariwarId), AnnouncementChannelsConfigResponse);
}

/** PUT (upsert) the announcement channels config. */
export function putAnnouncementChannelsConfig(pariwarId: string, body: AnnouncementChannelsConfigUpsertRequest): Promise<AnnouncementChannelsConfig> {
  return apiFetch(announcementChannelsBase(pariwarId), AnnouncementChannelsConfigResponse, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/** GET the "Posts" list (an audited read on the server). */
export function getAnnouncementPosts(pariwarId: string): Promise<AnnouncementPosts> {
  return apiFetch(`${announcementChannelsBase(pariwarId)}/posts`, AnnouncementPostsResponse);
}

// ── Degraded-mode surface (Story 5.8) ─────────────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/degraded-mode. The trustee declare/revoke/read-active surface for
// the AR-20 cycle-open SMS bridge. Gated server-side by pariwar.declare_degraded_mode (a pariwar-scoped grant
// not in the session's global-grant set — the server's requirePermissionHook is the real boundary).

const degradedModeBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/degraded-mode`;

/** GET the currently-active degraded-mode declaration (or null). */
export function getActiveDegradedMode(pariwarId: string): Promise<DegradedModeActive> {
  return apiFetch(`${degradedModeBase(pariwarId)}/active`, DegradedModeActiveResponse);
}

/** POST declare degraded mode. */
export function declareDegradedMode(
  pariwarId: string,
  body: DegradedModeDeclareRequest,
): Promise<DegradedModeDeclaration> {
  return apiFetch(`${degradedModeBase(pariwarId)}/declarations`, DegradedModeDeclarationResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST manual revocation of a declaration; returns the now-active declaration (or null). */
export function revokeDegradedMode(pariwarId: string, id: string): Promise<DegradedModeActive> {
  return apiFetch(
    `${degradedModeBase(pariwarId)}/declarations/${encodeURIComponent(id)}/revoke`,
    DegradedModeActiveResponse,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

// ── Disaster window (Story 14.1) ──────────────────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/disaster-windows: propose / confirm (a DIFFERENT account) / withdraw / the two-account end, every
// write behind `disaster.declare` + a fresh step-up (`disaster_window_declare` — the 403 `auth.step_up_required` is the signal
// to elevate). The chrome banner's read is GLOBAL and actor-scoped (an empty list for anyone who may not see one).

const disasterWindowBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/disaster-windows`;

/** GET the Pariwar's disaster windows (newest first; bounded). */
export function listDisasterWindows(pariwarId: string, limit = DISASTER_WINDOW_HISTORY_MAX): Promise<DisasterWindowList> {
  return apiFetch(`${disasterWindowBase(pariwarId)}?limit=${limit}`, DisasterWindowListResponse);
}

/** POST propose a disaster window (the first of two signatures). */
export function proposeDisasterWindow(pariwarId: string, body: DisasterWindowProposeRequest): Promise<DisasterWindow> {
  return apiFetch(disasterWindowBase(pariwarId), DisasterWindowResponse, { method: 'POST', body: JSON.stringify(body) });
}

/**
 * POST confirm / withdraw a disaster window, or propose to END it (`end-proposals`, with a reason — Story 14.1a: the first of two
 * accounts; the one-holder `/end` is gone).
 */
export function actOnDisasterWindow(
  pariwarId: string,
  windowId: string,
  act: 'confirm' | 'withdraw' | 'end-proposals',
  body: { reason?: string } = {},
): Promise<DisasterWindow> {
  return apiFetch(`${disasterWindowBase(pariwarId)}/${encodeURIComponent(windowId)}/${act}`, DisasterWindowResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Story 14.1a — POST confirm (a DIFFERENT account — the window ends) / withdraw an end proposal. */
export function actOnDisasterWindowEndProposal(pariwarId: string, proposalId: string, act: 'confirm' | 'withdraw'): Promise<DisasterWindow> {
  return apiFetch(`${disasterWindowBase(pariwarId)}/end-proposals/${encodeURIComponent(proposalId)}/${act}`, DisasterWindowResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// Story 14.1a — the Trustee Panel's recorded decision, under /p/:pariwarId/admin/disaster-decisions: the writes behind
// `disaster.record_decision` (the Panel's accounts) + the same step-up; the read admits a holder of either key.
const disasterDecisionBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/disaster-decisions`;

/** GET the Pariwar's recorded decisions (newest first; bounded) + the ids a window can rest on now. */
export function listDisasterDecisions(pariwarId: string, limit = DISASTER_DECISION_LIST_MAX): Promise<DisasterDecisionList> {
  return apiFetch(`${disasterDecisionBase(pariwarId)}?limit=${limit}`, DisasterDecisionListResponse);
}

/** POST record a Panel decision (the first trustee — pending until another confirms). */
export function recordDisasterDecision(pariwarId: string, body: DisasterDecisionRecordRequest): Promise<DisasterDecision> {
  return apiFetch(disasterDecisionBase(pariwarId), DisasterDecisionResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST confirm (a DIFFERENT trustee) / withdraw (pending) / revoke (live, with a reason) a Panel decision. */
export function actOnDisasterDecision(
  pariwarId: string,
  decisionId: string,
  act: 'confirm' | 'withdraw' | 'revoke',
  body: { reason?: string } = {},
): Promise<DisasterDecision> {
  return apiFetch(`${disasterDecisionBase(pariwarId)}/${encodeURIComponent(decisionId)}/${act}`, DisasterDecisionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET the active disaster windows the signed-in admin may see (the chrome banner; actor-scoped). */
export function getActiveDisasterWindows(): Promise<DisasterWindowActiveList> {
  return apiFetch('/api/v1/admin/disaster-windows/active?limit=' + DISASTER_WINDOW_ACTIVE_MAX, DisasterWindowActiveListResponse);
}

// Story 5.8b (AC12) — the bridge text's Trust-wide Super Admin switch. GLOBAL (⛔ `/p/:pariwarId`): the read for anyone holding
// pariwar.declare_degraded_mode in any Pariwar; the change gated server-side by degraded_mode.switch_bridge_sms (super_admin).
const BRIDGE_SWITCH_PATH = '/api/v1/admin/degraded-mode/bridge-switch';

/** GET the bridge text switch (Trust-wide). */
export function getDegradedBridgeSmsSwitch(): Promise<DegradedBridgeSmsSwitch> {
  return apiFetch(BRIDGE_SWITCH_PATH, DegradedBridgeSmsSwitchResponse);
}

/** POST turn the bridge text on / off for every Pariwar (a required reason). */
export function setDegradedBridgeSmsSwitch(body: DegradedBridgeSmsSwitchSetRequest): Promise<DegradedBridgeSmsSwitch> {
  return apiFetch(BRIDGE_SWITCH_PATH, DegradedBridgeSmsSwitchResponse, { method: 'POST', body: JSON.stringify(body) });
}

// ── Directory-publication kill switch (Story 10.30) ───────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/directory-publication. The super_admin read + governed flip
// for whether a Pariwar's members appear in the PUBLIC Member Directory. Gated server-side by
// pariwar.manage_directory_publication — a pariwar-dimension grant that never appears in the session's
// global-grant set, so the server's requirePermissionHook is the ONLY real boundary and the console
// carries no client-side capability check (a 403 surfaces as a page error instead).
// ⛔ The request body deliberately carries NO display name: the acting admin's `users.display_name` is
// resolved SERVER-SIDE. A browser-supplied one would let an operator lie about who pulled a directory.

const directoryPublicationBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/directory-publication`;

/** GET the Pariwar's current directory-publication state. */
export function getDirectoryPublicationStatus(
  pariwarId: string,
): Promise<DirectoryPublicationStatus> {
  return apiFetch(`${directoryPublicationBase(pariwarId)}/status`, DirectoryPublicationStatusResponse);
}

/** PUT the governed flip (both directions); returns the updated state. */
export function setDirectoryPublicationStatus(
  pariwarId: string,
  body: SetDirectoryPublicationRequest,
): Promise<DirectoryPublicationStatus> {
  return apiFetch(`${directoryPublicationBase(pariwarId)}/status`, DirectoryPublicationStatusResponse, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

// ── Nominee-bank masking schedule (Story 11b.3a) ──────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/nominee-bank-masking. The super_admin read + governed
// change for how long a family's bank account details stay visible on the public Sahyog Vivran after
// a drive closes. Gated server-side by pariwar.manage_nominee_bank_masking — a pariwar-dimension
// grant that never appears in the session's global-grant set, so the server's requirePermissionHook
// is the ONLY real boundary and the console carries no client-side capability check (a 403 surfaces
// as a page error).
// ⛔ The request body deliberately carries NO display name and NO effective-from: the first is
// resolved SERVER-SIDE (a browser-supplied one would let an operator lie about who made the change),
// the second is the server's instant (a caller-supplied one would allow back-dating a window).
// ⛔ [Review, 11b.11] This schedule has ⛔ NO PUBLIC CONSUMER as of Story 11b.11 — the public Sahyog
// Vivran page no longer renders any bank coordinate, masked or otherwise, regardless of this
// setting; a change here is not reflected on any public surface, retained dormant pending a future
// consumer.

const nomineeBankMaskingBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/nominee-bank-masking`;

/** GET the Pariwar's current masking schedule. */
export function getNomineeBankMaskingSchedule(
  pariwarId: string,
): Promise<NomineeBankMaskingSchedule> {
  return apiFetch(
    `${nomineeBankMaskingBase(pariwarId)}/schedule`,
    NomineeBankMaskingScheduleResponse,
  );
}

/** PUT the governed change (every direction); returns the updated schedule. `idempotencyKey`: one per attempt, minted by the PAGE
 *  (`attemptKey`), so a retry of the same body returns the first answer (Story 11b.24). */
export function setNomineeBankMaskingSchedule(
  pariwarId: string,
  body: SetNomineeBankMaskingRequest,
  idempotencyKey: string,
): Promise<NomineeBankMaskingSchedule> {
  return apiFetch(
    `${nomineeBankMaskingBase(pariwarId)}/schedule`,
    NomineeBankMaskingScheduleResponse,
    { method: 'PUT', headers: { 'idempotency-key': idempotencyKey }, body: JSON.stringify(body) },
  );
}

// ── Per-Pariwar DRIVE TARGET: who may see it (Story 11b.13; Story 11b.18) ─────
// Tenant-scoped under /p/:pariwarId/admin/drive-target/visibility, `pariwar.manage_drive_target_visibility` (⛔ super_admin ONLY,
// `2026-09-04-190` cl.7(c)). ⛔ There is no call that SETS a target: the system calculates it (`2026-09-07-204` cl.2).
//
// ⭐⭐ BOTH CALLS 403 FOR A `pariwar_admin`, AND THAT IS THE DESIGN, ⛔ not an error state. The SERVER's answer enforces it — ⛔ never a
// client-side capability check, which could not work: the key is a PARIWAR-dimension grant and never appears in the session's global
// grant set, so a gate modelled on the global-scope pattern would deny every operator including super_admin.
//
// ⛔ The request body carries NO display name: it is resolved SERVER-SIDE (a browser-supplied one would let an operator lie about who
// made the change).

const driveTargetBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/drive-target`;

/** GET the Pariwar's reveal switches. ⛔ 403 for anyone but a super_admin — an EXPECTED outcome. */
export function getDriveTargetVisibility(pariwarId: string): Promise<DriveTargetVisibilityStatus> {
  return apiFetch(`${driveTargetBase(pariwarId)}/visibility`, DriveTargetVisibilityResponse);
}

/**
 * PUT the super_admin-only reveal decision; returns the updated posture.
 *
 * `idempotencyKey` (`2026-09-05-201` cl.2-3): one per attempt, minted by the PAGE (`attemptKey`), so a retry of the same body returns
 * the first answer instead of saving again.
 */
export function setDriveTargetVisibility(
  pariwarId: string,
  body: SetDriveTargetVisibilityRequest,
  idempotencyKey: string,
): Promise<DriveTargetVisibilityStatus> {
  return apiFetch(`${driveTargetBase(pariwarId)}/visibility`, DriveTargetVisibilityResponse, {
    method: 'PUT',
    headers: { 'idempotency-key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

// ── Pariwar Sahyog totals (Story 11b.7) ───────────────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/sahyog-totals. ONE read, gated server-side by
// `reconciliation.review` (pariwar dimension) — the same key as the Reconciliation review page that
// hosts the strip. ⛔ No client-side capability check: the server's chain is the boundary, and a
// 403 / 404 is a denial the strip answers by rendering nothing. Admin only (Decision `2026-12-19-614`).

const sahyogTotalsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/sahyog-totals`;

/** GET the Pariwar's Sahyog totals as of the database clock. */
export function getSahyogTotals(pariwarId: string): Promise<PariwarSahyogTotals> {
  return apiFetch(sahyogTotalsBase(pariwarId), PariwarSahyogTotalsResponse);
}

// ── Auth surface (Story 1.9 endpoints, driven by the login page) ──────────────

/** GET the current session's userId + global-scope grants (DD-6). */
export function getSession(): Promise<Session> {
  return apiFetch('/api/v1/auth/session', SessionResponse);
}

/**
 * POST the first factor (email + password) → mfa_required. The optional Turnstile
 * token is forwarded ONLY when present (the `LoginRequest` contract already carries
 * `turnstileToken?`); absent ⇒ the server's no-op verifier passes (dev default).
 * Story 1.13 — only `login` carries the token (recovery/consume is the MFA second
 * factor, which the server does NOT Turnstile-gate).
 */
export function login(
  email: string,
  password: string,
  turnstileToken?: string,
): Promise<LoginResult> {
  return apiFetch('/api/v1/auth/login', LoginResponse, {
    method: 'POST',
    body: JSON.stringify({ email, password, ...(turnstileToken ? { turnstileToken } : {}) }),
  });
}

/** POST to fetch the WebAuthn authentication options (provider-controlled JSON). */
export async function passkeyAuthOptions(): Promise<unknown> {
  const res = await fetch('/api/v1/auth/passkey/authenticate/options', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!res.ok) throw new ApiError(res.status, `http.${res.status}`, 'Passkey options failed');
  return res.json();
}

/** POST the WebAuthn assertion to complete the second factor. */
export async function passkeyAuthVerify(response: unknown): Promise<{ authenticated: boolean }> {
  const res = await fetch('/api/v1/auth/passkey/authenticate/verify', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ response }),
  });
  if (!res.ok) throw new ApiError(res.status, `http.${res.status}`, 'Passkey verification failed');
  return res.json() as Promise<{ authenticated: boolean }>;
}

/** POST a recovery code as the second factor (single-use). */
export function consumeRecovery(code: string): Promise<{ authenticated: boolean }> {
  return apiFetch('/api/v1/auth/recovery/consume', RecoveryConsumeResponse, {
    method: 'POST',
    body: JSON.stringify({ code }),
  }) as Promise<{ authenticated: boolean }>;
}

/** GET a CSRF double-submit token (required by the logout mutation, ADR-0009). */
async function fetchCsrfToken(): Promise<string> {
  const res = await fetch('/api/v1/auth/csrf', { credentials: 'include' });
  if (!res.ok) throw new ApiError(res.status, `http.${res.status}`, 'CSRF token fetch failed');
  const body = (await res.json()) as { csrfToken: string };
  return body.csrfToken;
}

/** POST logout with the double-submit CSRF token; destroys the session. */
export async function logout(): Promise<void> {
  const csrfToken = await fetchCsrfToken();
  const res = await fetch('/api/v1/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json', 'csrf-token': csrfToken },
    body: JSON.stringify({}),
  });
  if (!res.ok && res.status !== 401) {
    throw new ApiError(res.status, `http.${res.status}`, 'Logout failed');
  }
}

// ── Ground-inspection admin surface (Story 6.7) ───────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/claims/:claimCaseId/ground-inspection. The console is
// English-facing; these are internal admin calls (no @twt/contracts mirror — the shapes are defined
// here). PII typed by the caller travels plaintext over the same-origin TLS channel + is encrypted
// server-side before insert; the read returns decrypted values + short-lived signed photo URLs.

const giBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/ground-inspection`;

export const GroundInspectionPhoto = z.object({
  photoId: z.string(),
  contentType: z.string(),
  byteSize: z.number(),
  caption: z.string().nullable(),
  // ⭐ Story 6.27b code review round 2 (X2; `@twt/contracts` `withheld-note.ts`) — REQUIRED (review Y5 (c), as the
  // contract): `null` ⇔ ⛔ withheld (`caption` then `null`), else why.
  captionWithheld: NoteWithheldReason.nullable(),
  signedUrl: z.string(),
  // Story 6.26a (GI4) — `site` | `original_certificate` (shown apart).
  photoKind: z.enum(['site', 'original_certificate']),
  // `2026-10-07-286` H1 / `-287` J1 — the certificate an original's photo was recorded against (NULL on a site photo):
  // only a photo of the COMPARED certificate's original lets the inspection complete. Optional (narrow review
  // 2026-10-07): an older API that does not send it must ⛔ not break the page — a missing value never matches, so
  // Complete stays off and the server decides.
  certificateToken: z.string().nullable().optional(),
});
export const GroundInspectionAssignment = z.object({
  groundInspectionId: z.string(),
  district: z.string(),
  // Story 6.17 — the block-level jurisdiction, NULL on a legacy district-only assignment.
  block: z.string().nullable(),
  inspectionStage: z.string(),
  inspectionSiteType: z.string(),
  inspectorActorId: z.string(),
  scheduledAt: z.string(),
  status: z.string(),
  refusalReason: z.string().nullable(),
  supersedesGroundInspectionId: z.string().nullable(),
  completedAt: z.string().nullable(),
  structuredFindings: z.unknown().nullable(),
  locationDetail: z.string().nullable(),
  familyContact: z.string().nullable(),
  notes: z.string().nullable(),
  /** ⭐ Story 6.27b code review round 2 (X2) — REQUIRED (review Y5 (c)): `null` ⇔ ⛔ withheld (`notes` then `null`). */
  notesWithheld: NoteWithheldReason.nullable(),
  /** ⭐ Story 6.27e (AC11; `2026-11-29-530` VB6 (A)) — REQUIRED: the reader is this visit's scheduler, it is `scheduled`, and
   *  its note is the briefing or there is ⛔ note ⇒ the card offers the update box. ⚠ The write window is ⛔ checked here. */
  briefingEditable: z.boolean(),
  photos: z.array(GroundInspectionPhoto),
  // ⭐ Story 6.26a (GI4 / GI5) — the inspector's record: the verdict, the upload it was compared with, and the date
  // (+ the family's time) of death, decrypted server-side. All `null` until completion (or on a pre-6.26a row).
  originalCertificateVerdict: z.enum(['matches', 'does_not_match']).nullable(),
  comparedCertificateToken: z.string().nullable(),
  deathDateSource: z.enum(['family_statement', 'original_certificate']).nullable(),
  deathDate: z.string().nullable(),
  deathTime: z.string().nullable(),
});
// ⭐ Story 6.28 (OP14 (d)) — the other claims of this death for the inspector (by reference + stage, ⛔ no name / date);
// `null` when the caller holds ⛔ no in-scope assignment of the claim. ⚠ This schema is NON-STRICT — an unlisted key is
// STRIPPED, so the field must be listed here or the page never sees it.
// Story 6.28 (OP1) — the stage literals `otherClaimStageOf` can return (no @twt/contracts mirror here by this
// file's own design — see the header note above — so listed inline rather than importing the sibling
// verifier-console contract's `OTHER_CLAIM_STAGES`). ⚠ `.catch('open')`, ⛔ a bare `z.enum(...)` (code review
// chunk 3/4 round 2): this whole section is non-strict and OPTIONAL — a SINGLE claim's unrecognized stage must
// degrade that one row, ⛔ never fail parsing of the WHOLE response (which would also lose the primary
// `assignments` list this page exists to show, a worse outcome than the row it was guarding against).
const GROUND_INSPECTION_OTHER_CLAIM_STAGES = ['open', 'passed_final_vote', 'paid', 'refused', 'under_appeal', 'reversed', 'closed'] as const;
const GroundInspectionOtherClaims = z.object({
  count: z.number().int().nonnegative(),
  claims: z.array(z.object({ reference: z.string(), stage: z.enum(GROUND_INSPECTION_OTHER_CLAIM_STAGES).catch('open') })),
  visitedElsewhere: z.boolean(),
  alreadyVisited: z.boolean(),
});
const GroundInspectionReadResponse = z.object({
  assignments: z.array(GroundInspectionAssignment),
  otherClaimsForDeath: GroundInspectionOtherClaims.nullable().optional(),
});
export type GroundInspectionOtherClaimsT = z.infer<typeof GroundInspectionOtherClaims>;
/** Exported ONLY for the lockstep test against `@twt/contracts`' `OTHER_CLAIM_STAGES` (code review chunk 3/4 round 2). */
export { GROUND_INSPECTION_OTHER_CLAIM_STAGES };
const GroundInspectionWriteResponse = z.object({
  groundInspectionId: z.string(),
  status: z.string(),
  created: z.boolean().optional(),
});

/**
 * ⭐ Story 6.27d (AC3 – AC6; R1, R3, R4, R4a) — the inspector's discrepancy result: ⛔ a family account (`null`, a
 * certificate check), WITHHELD (6.27b's one shape — the reader's own visit is pending, or the check could not run), or
 * SHOWN — the keys of the questions that differ (possibly none) and the family's date ONLY when the date differs. ⛔ No
 * neighbour's value, name or count. There is ⛔ no ground-inspection contracts module — this schema IS the contract.
 */
// Story 6.27d code review round 3 (R3-12) — exported for the lockstep test against `@twt/contracts` (the
// `GROUND_INSPECTION_OTHER_CLAIM_STAGES` precedent): a key the server adds must ⛔ break this parse after a committed completion.
// ⭐ Story 6.32 (AC6 / AC11): + ③ `death_cause` / ④ `death_illness` (the lockstep test pins this equal to the contracts list).
export const INSPECTION_DISCREPANCY_KEYS = ['has_died', 'death_date', 'death_cause', 'death_illness'] as const;
const InspectionDiscrepancyKey = z.enum(INSPECTION_DISCREPANCY_KEYS);
const InspectionDiscrepancy = z.discriminatedUnion('state', [
  z.object({ state: z.literal('withheld'), reason: NoteWithheldReason }),
  z.object({
    state: z.literal('shown'),
    questionKeys: z.array(InspectionDiscrepancyKey),
    familyDeathDate: z
      .discriminatedUnion('status', [
        z.object({ status: z.literal('shown'), date: z.string() }),
        z.object({ status: z.literal('unavailable') }),
      ])
      .nullable(),
    /** ⭐ Story 6.32 (AC6 / AC7) — the family's ③ / ④ answers in English words, ONLY for a ③ / ④ key shown. */
    familyAnswers: FamilyAnswersDisplay.nullable(),
  }),
]);
/** ⚠ COMPLETE-ONLY: `GroundInspectionWriteResponse` is SHARED by schedule / findings / complete / refusal, so the new field
 *  ⛔ joins it (a required field there would break the other three; a non-strict schema would DROP it here). */
const GroundInspectionCompleteResponse = GroundInspectionWriteResponse.extend({ discrepancy: InspectionDiscrepancy.nullable() });
const InspectionDiscrepancyNote = z.object({
  questionKey: InspectionDiscrepancyKey,
  note: z.union([z.string(), z.object({ status: z.literal('unavailable') })]),
  notedAt: z.string(),
  authorActorId: z.string(),
  authorDisplay: z.string(),
});
const InspectionDiscrepancyRead = z.object({ discrepancy: InspectionDiscrepancy, notes: z.array(InspectionDiscrepancyNote) });
const InspectionDiscrepancyNoteWritten = z.object({
  questionKey: InspectionDiscrepancyKey,
  notedAt: z.string(),
  authorActorId: z.string(),
  authorDisplay: z.string(),
});
export type InspectionDiscrepancyKeyT = z.infer<typeof InspectionDiscrepancyKey>;
export type InspectionDiscrepancyT = z.infer<typeof InspectionDiscrepancy>;
export type InspectionDiscrepancyNoteT = z.infer<typeof InspectionDiscrepancyNote>;
export type InspectionDiscrepancyReadT = z.infer<typeof InspectionDiscrepancyRead>;

export type GroundInspectionAssignmentT = z.infer<typeof GroundInspectionAssignment>;

export interface ScheduleGroundInspectionBody {
  district: string;
  /** Story 6.17 — OPTIONAL. Supplied ⇒ the assignment is authorized at the BLOCK dimension. */
  block?: string;
  inspectionStage: string;
  inspectionSiteType: string;
  inspectorActorId: string;
  scheduledAt: string;
  locationDetail?: string | null;
  familyContact?: string | null;
  notes?: string | null;
  structuredFindings?: Record<string, unknown>;
}

/**
 * GET the claim's ground-inspection assignments under ONE locator (the AC5 absence-is-a-signal read).
 *
 * Story 6.17 (D4) — the server requires EXACTLY ONE of `district` / `block` and resolves the
 * permission gate's dimension from whichever arrives, so a `block_admin` (which can never satisfy a
 * district-dimension check) finally has a read it can pass. ⛔ Sending both is a 400 by design, so
 * this sends exactly the one the caller chose — never both, and never a "helpful" default.
 */
export function listGroundInspection(
  pariwarId: string,
  claimCaseId: string,
  locator: { district: string; block?: undefined } | { block: string; district?: undefined },
): Promise<{ assignments: GroundInspectionAssignmentT[]; otherClaimsForDeath?: GroundInspectionOtherClaimsT | null | undefined }> {
  const query =
    locator.block !== undefined
      ? `block=${encodeURIComponent(locator.block)}`
      : `district=${encodeURIComponent(locator.district!)}`;
  return apiFetch(`${giBase(pariwarId, claimCaseId)}?${query}`, GroundInspectionReadResponse);
}

/** POST a new ground-inspection assignment (schedule). Idempotency-Key dedups a retry. */
export function scheduleGroundInspection(
  pariwarId: string,
  claimCaseId: string,
  body: ScheduleGroundInspectionBody,
  idempotencyKey: string,
): Promise<{ groundInspectionId: string; status: string; created?: boolean }> {
  return apiFetch(giBase(pariwarId, claimCaseId), GroundInspectionWriteResponse, {
    method: 'POST',
    headers: { 'idempotency-key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** PATCH structured findings + free-text notes onto an assignment. */
export function recordGroundInspectionFindings(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  body: { structuredFindings?: Record<string, unknown>; notes?: string | null },
): Promise<{ groundInspectionId: string; status: string }> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}`,
    GroundInspectionWriteResponse,
    { method: 'PATCH', body: JSON.stringify(body) },
  );
}

/** ⭐ Story 6.27e (AC11; `-530` VB6 (A)) — the visit's scheduler replaces its briefing (text required). */
export function updateGroundInspectionBriefing(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  body: { notes: string },
): Promise<{ groundInspectionId: string; status: string }> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/briefing`,
    GroundInspectionWriteResponse,
    { method: 'PUT', body: JSON.stringify(body) },
  );
}

/**
 * ⭐ Story 6.26a (GI4 / GI5) — what a completion carries: ≥1 photo (server-enforced, incl. ≥1 of the ORIGINAL
 * certificate), the inspector's verdict on the original vs the copy, the token of the copy they were SHOWN (from
 * `getGroundInspectionCertificate`), and the date of death — the family's on a visit (+ an optional `HH:MM` time), the
 * one printed on the original on a certificate check (⛔ no time).
 */
export interface CompleteGroundInspectionBody {
  structuredFindings?: Record<string, unknown>;
  notes?: string | null;
  originalCertificateVerdict?: 'matches' | 'does_not_match';
  comparedCertificateToken?: string;
  deathDate?: string;
  deathTime?: string | null;
}

/** POST completion (requires ≥1 photo — the server enforces it). ⭐ Story 6.27d — the response carries the inspector's
 *  discrepancy result (`discrepancy`), parsed by the COMPLETE-ONLY schema. */
export function completeGroundInspection(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  body: CompleteGroundInspectionBody = {},
): Promise<{ groundInspectionId: string; status: string; discrepancy: InspectionDiscrepancyT | null }> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/complete`,
    GroundInspectionCompleteResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

/** ⭐ Story 6.27d (AC5) — GET the inspector's RE-READ of their discrepancy result + ALL the assignment's notes (with their
 *  author). 404 for an assignment that is ⛔ a completed full visit; 403 for a viewer who is ⛔ the inspector or an override
 *  holder. */
export function getInspectionDiscrepancy(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
): Promise<InspectionDiscrepancyReadT> {
  return apiFetch(`${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/discrepancy`, InspectionDiscrepancyRead);
}

/** ⭐ Story 6.27d (AC6) — POST the family's re-told answer to ONE differing question (ONE per question). */
export function recordInspectionDiscrepancyNote(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  body: { questionKey: InspectionDiscrepancyKeyT; note: string },
): Promise<z.infer<typeof InspectionDiscrepancyNoteWritten>> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/discrepancy-notes`,
    InspectionDiscrepancyNoteWritten,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

export type GroundInspectionQuestionnaireT = z.infer<typeof GroundInspectionQuestionnaireResponse>;
export type GroundInspectionSaveAnswerT = z.infer<typeof GroundInspectionSaveAnswerResponse>;

/** ⭐ Story 6.32 (IQ9 / IQ12) — GET the visit's questionnaire: the served definition (en + hi words), whether the visit is
 *  open, and the inspector's own live answers. A 404 `ground_inspection.questionnaire_unavailable` ⇔ ⛔ panel. */
export function getGroundInspectionQuestionnaire(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
): Promise<GroundInspectionQuestionnaireT> {
  return apiFetch(`${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/questionnaire`, GroundInspectionQuestionnaireResponse);
}

/** ⭐ Story 6.32 (IQ8 / IQ10) — PUT ONE answer. Last write wins (⛔ Idempotency-Key — a retry re-sends the same final value). */
export function saveGroundInspectionAnswer(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  questionKey: string,
  codes: readonly string[],
  /** Story 6.33 (R7) — the version the panel RENDERED; a changed version answers 409 `…questionnaire_version_stale`. */
  questionnaireVersionId?: string,
): Promise<GroundInspectionSaveAnswerT> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/questionnaire/answers/${encodeURIComponent(questionKey)}`,
    GroundInspectionSaveAnswerResponse,
    { method: 'PUT', body: JSON.stringify(questionnaireVersionId === undefined ? { codes } : { codes, questionnaireVersionId }) },
  );
}

/** POST the AC4a refusal disposition (photo_refused | evidence_unavailable + mandatory note). */
export function refuseGroundInspection(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  body: { disposition: string; refusalReason: string; reasonNote: string },
): Promise<{ groundInspectionId: string; status: string }> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/refusal`,
    GroundInspectionWriteResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

/** POST one photo (multipart). The caption (optional PII), the photo kind (Story 6.26a GI4 — `site` default |
 *  `original_certificate`) and, for an original's photo, the compared certificate's token (`2026-10-07-287` J1) ride
 *  fields before the file part. */
export async function uploadGroundInspectionPhoto(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
  file: File,
  caption?: string,
  photoKind: 'site' | 'original_certificate' = 'site',
  comparedCertificateToken?: string,
): Promise<{ photoId: string }> {
  const form = new FormData();
  if (caption) form.append('caption', caption);
  form.append('photoKind', photoKind);
  if (comparedCertificateToken !== undefined) form.append('comparedCertificateToken', comparedCertificateToken);
  form.append('file', file);
  const res = await fetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/photos`,
    { method: 'POST', credentials: 'include', body: form },
  );
  await throwIfNotOk(res, 'Upload failed');
  return (await res.json()) as { photoId: string };
}

const GroundInspectionCertificateResponse = z.object({
  certificateToken: z.string(),
  contentType: z.string(),
  signedUrl: z.string(),
  expiresInSeconds: z.number(),
});
export type GroundInspectionCertificateT = z.infer<typeof GroundInspectionCertificateResponse>;

/**
 * ⭐ Story 6.26a (GI4) — GET the claim's CURRENT uploaded death certificate for the assigned inspector (or an override
 * holder) to compare with the original: its token (echoed back on completion as `comparedCertificateToken`), content
 * type and a short-lived signed URL. 403 to anyone else; 409 `ground_inspection.no_current_certificate` when there is none.
 */
export function getGroundInspectionCertificate(
  pariwarId: string,
  claimCaseId: string,
  groundInspectionId: string,
): Promise<GroundInspectionCertificateT> {
  return apiFetch(
    `${giBase(pariwarId, claimCaseId)}/${encodeURIComponent(groundInspectionId)}/certificate`,
    GroundInspectionCertificateResponse,
  );
}

// ── Verifier-console read surface (Story 6.10) ────────────────────────────────
// The READ-ONLY bounded compound signals view for one claim. Tenant-scoped under
// /p/:pariwarId/admin/claims/:claimCaseId/verifier-console. `claim.verify` is a per-Pariwar
// district-scoped grant, so the CLIENT gate is only "is there a live session"; the REAL boundary is
// the server permission hook (deriving the district server-side). Parsed with the shared @twt/contracts
// schema — no hand-written shadow type.

/** GET the bounded compound verifier-console packet for one claim (one request; no N+1 server-side). */
export function getVerifierConsole(pariwarId: string, claimCaseId: string): Promise<VerifierConsole> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/verifier-console`,
    VerifierConsoleResponse,
  );
}

// ── Helpline nominee-bank collection (Story 6.8 route, surfaced by Story 6.18 AC7) ──────────
// `2026-09-19-226` cl.1: *"It's the duty of helpline_operator to make sure name doesn't mismatch."*
// The API has existed since 6.8; 6.18 is what finally gives the operator a way to discharge it.
// ⛔ The RESPONSE is a NON-PII presence view — it never echoes the holder name back. The operator
// sees the names through the separate, separately-keyed name-check read.

export function recordHelplineNomineeBank(
  pariwarId: string,
  claimCaseId: string,
  body: RecordNomineeBankHelplineRequest,
): Promise<RecordNomineeBank> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/nominee-bank`,
    RecordNomineeBankResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

// ── The claim CONTACT RECORD (Story 6.19a, AC1 / AC8a) ───────────────────────────
// The helpline's write (claim.file + step-up), the PRESENCE-only read (claim.view_nominee_name_check — ⛔ no
// value) and the operator's PLAINTEXT read-back (claim.file; decrypted and audited per read).

const contactPath = (pariwarId: string, claimCaseId: string) =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/contact`;

export function getClaimContactPresence(pariwarId: string, claimCaseId: string): Promise<ClaimContactPresenceResponse> {
  return apiFetch(contactPath(pariwarId, claimCaseId), ClaimContactPresenceResponse);
}

export function getClaimContactDetails(pariwarId: string, claimCaseId: string): Promise<ClaimContactDetailsResponse> {
  return apiFetch(`${contactPath(pariwarId, claimCaseId)}/details`, ClaimContactDetailsResponse);
}

export function recordHelplineClaimContact(
  pariwarId: string,
  claimCaseId: string,
  body: RecordHelplineClaimContactRequest,
): Promise<RecordHelplineClaimContactResponse> {
  return apiFetch(contactPath(pariwarId, claimCaseId), RecordHelplineClaimContactResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Nominee NAME CHECK surface (Story 6.18, `2026-09-19-226` cl.3/cl.5) ──────
// The read shows each live bank account's HOLDER NAME beside the nominees the deceased member
// DECLARED, plus the filer's note; the write records the District Admin's per-account verdict.
// ⛔ The client does NO comparison and renders NO match hint — two lists in, a recorded human
// judgement out (Trap 1).

type RecordNomineeBank = z.output<typeof RecordNomineeBankResponse>;
type NomineeNameCheck = z.output<typeof NomineeNameCheckResponse>;
type ClaimsUnderCorrection = z.output<typeof ClaimsUnderCorrectionResponse>;
type NomineeBankStatus = z.output<typeof NomineeBankStatusResponse>;
type NomineeNameCheckWrite = z.output<typeof NomineeNameCheckWriteResponse>;

/**
 * Story 6.18 (AC6/AC7) — the helpline's NON-PII presence view of a claim's bank accounts.
 *
 * ⭐ THIS IS WHAT `recorded` MUST BE DERIVED FROM. The helpline card used to track "did I just
 * submit?" in page state, which was wrong for every claim the operator did not file in this very
 * session — and survived a change of claim, and was lost on reload.
 * ⛔ Presence only: bank names, IFSC-validated flags, `correctionNeeded`. ⛔ No account number, ⛔ no
 * holder name — the names come from the per-claim AC2 read behind its own key.
 */
export function getNomineeBankStatusHelpline(
  pariwarId: string,
  claimCaseId: string,
): Promise<NomineeBankStatus> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/nominee-bank`,
    NomineeBankStatusResponse,
  );
}

/**
 * Story 6.18 (AC11) — the District Admin's CORRECTION QUEUE.
 *
 * ⛔ Carries no holder name, no nominee name and no filer note: those stay on the per-claim read
 * above, decrypted ONE CLAIM AT A TIME behind the same key. What rides here is the Pariwar Admin's
 * own return note — staff-authored text about a claim — plus ids, dates and flags.
 */
export function getClaimsUnderCorrection(
  pariwarId: string,
  opts: { readonly escalated?: boolean } = {},
): Promise<ClaimsUnderCorrection> {
  // Story 6.19b (AC8b) — the Pariwar Admin's filter: only the claims whose chase was escalated to them.
  const query = opts.escalated === true ? '?escalated=true' : '';
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/under-correction${query}`,
    ClaimsUnderCorrectionResponse,
  );
}

// ── Story 6.19b — the correction-return CHASE (keys (1) and (7)) ────────────────────────────────────────────
// The server is the boundary for every write; the client carries ⛔ no actor identity. The letter form's ADDRESS
// read needs a fresh step-up (`correction_letter_address`) — a 403 `auth.step_up_required` means "elevate, then retry".

export const CORRECTION_LETTER_ADDRESS_STEP_UP_CONTEXT = 'correction_letter_address';
// Story 6.37c (LD10) — the call form's reveal of the person's CURRENT number needs its OWN fresh step-up (`contact_call_number`,
// the api's `CONTACT_CALL_NUMBER_STEP_UP_CONTEXT`) — a 403 `auth.step_up_required` means "elevate, then retry".
export const CONTACT_CALL_NUMBER_STEP_UP_CONTEXT = 'contact_call_number';

const correctionBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/correction`;

export function changeCorrectionMustAct(pariwarId: string, claimCaseId: string, body: ChangeCorrectionMustActRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/must-act`, ChangeCorrectionMustActResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function recordCorrectionLetter(pariwarId: string, claimCaseId: string, body: RecordCorrectionLetterRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/letters`, CorrectionLetterDto, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function recordCorrectionLetterDelivery(
  pariwarId: string,
  claimCaseId: string,
  letterId: string,
  deliveredOn: string,
  file: File,
): Promise<z.output<typeof CorrectionLetterDto>> {
  const form = new FormData();
  form.append('delivered_on', deliveredOn);
  form.append('file', file);
  const res = await fetch(`${correctionBase(pariwarId, claimCaseId)}/letters/${encodeURIComponent(letterId)}/delivery`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  if (!res.ok) {
    let code = `http.${res.status}`;
    let message = res.statusText || 'Upload did not go through';
    try {
      const b = (await res.json()) as ErrorEnvelope;
      if (b.error?.code) code = b.error.code;
      if (b.error?.message) message = b.error.message;
    } catch {
      // keep defaults
    }
    throw new ApiError(res.status, code, message);
  }
  return CorrectionLetterDto.parse(await res.json());
}

export function getCorrectionLetterAddress(pariwarId: string, claimCaseId: string, personKey: string) {
  return apiFetch(
    `${correctionBase(pariwarId, claimCaseId)}/letters/address?person_key=${encodeURIComponent(personKey)}`,
    CorrectionLetterAddressResponse,
  );
}

// ── Story 6.37c (LD10) — the District Admin's CALL RECORD, from either chase's surface ─────────────────────────────
// Each POST carries a MANDATORY `Idempotency-Key` (a fresh key per user-initiated attempt; a retry of the SAME attempt
// reuses it — a replay returns the FIRST call, 200). The number reveal needs a fresh step-up (`contact_call_number`).

const callBase = (pariwarId: string, claimCaseId: string, chase: 'correction' | 'certificate'): string =>
  chase === 'correction'
    ? `${correctionBase(pariwarId, claimCaseId)}/calls`
    : `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/certificate-reminders/calls`;

function recordContactCall(
  chase: 'correction' | 'certificate',
  pariwarId: string,
  claimCaseId: string,
  body: RecordContactCallRequest,
  idempotencyKey: string,
) {
  return apiFetch(callBase(pariwarId, claimCaseId, chase), ContactCallDto, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

function getContactCallNumber(chase: 'correction' | 'certificate', pariwarId: string, claimCaseId: string, personKey: string) {
  return apiFetch(
    `${callBase(pariwarId, claimCaseId, chase)}/number?person_key=${encodeURIComponent(personKey)}`,
    ContactCallNumberResponse,
  );
}

export function recordCorrectionContactCall(pariwarId: string, claimCaseId: string, body: RecordContactCallRequest, idempotencyKey: string) {
  return recordContactCall('correction', pariwarId, claimCaseId, body, idempotencyKey);
}

export function recordCertificateContactCall(pariwarId: string, claimCaseId: string, body: RecordContactCallRequest, idempotencyKey: string) {
  return recordContactCall('certificate', pariwarId, claimCaseId, body, idempotencyKey);
}

export function getCorrectionContactCallNumber(pariwarId: string, claimCaseId: string, personKey: string) {
  return getContactCallNumber('correction', pariwarId, claimCaseId, personKey);
}

export function getCertificateContactCallNumber(pariwarId: string, claimCaseId: string, personKey: string) {
  return getContactCallNumber('certificate', pariwarId, claimCaseId, personKey);
}

export function getCorrectionLetterScreenshot(pariwarId: string, claimCaseId: string, letterId: string) {
  return apiFetch(
    `${correctionBase(pariwarId, claimCaseId)}/letters/${encodeURIComponent(letterId)}/screenshot`,
    CorrectionLetterScreenshotResponse,
  );
}

// ── Story 6.19c — the correction CLOSURE (keys (1)–(6), (8); D27 under cycle.freeze) ───────────────────────────────
// The server is the boundary for every write and decides who may act; the client carries ⛔ no actor identity. The
// closure letter's ADDRESS read needs a fresh step-up (`closure_letter_address`).

export const CLOSURE_LETTER_ADDRESS_STEP_UP_CONTEXT = 'closure_letter_address';

const pariwarCorrectionBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/correction`;
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

/** (2) The District Admin asks for a closure for no response, with a note. */
export function requestCorrectionClosure(pariwarId: string, claimCaseId: string, note: string) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/closure/request`, CorrectionClosureDto, post({ note }));
}

/** (3) The Pariwar Admin approves (the claim is closed) or declines with a note (the claim goes to the Super Admin). */
export function decideCorrectionClosure(pariwarId: string, claimCaseId: string, body: CorrectionClosureDecisionRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/closure/decision`, ClosureDecisionClaimResponse, post(body));
}

/** (3) The Pariwar Admin's closure decisions: pending requests and "no correction needed" records. */
export function getClosureQueue(pariwarId: string) {
  return apiFetch(`${pariwarCorrectionBase(pariwarId)}/closure-queue?limit=200`, PariwarClosureQueueResponse);
}

/** (8) The District Admin records "no correction needed", with a note. */
export function recordNoCorrectionNeeded(pariwarId: string, claimCaseId: string, note: string) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/no-correction-needed`, NoCorrectionNeededResponse, post({ note }));
}

/**
 * D27 — the Pariwar Admin approves a "no correction needed" claim (the full approval gate). ⭐ Story 6.23b (EA6b) — while
 * a warning shows, `{ warning_reason_code, note }` (PAIRED); an un-warned approve still posts `{}`.
 */
export function approveNoCorrectionNeeded(pariwarId: string, claimCaseId: string, body: NoCorrectionNeededApproveRequest = {}) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/no-correction-needed/approve`, ClosureDecisionClaimResponse, post(body));
}

/** `-260` G2 — the Pariwar Admin keeps it sent back, stating who must act, with a note. */
export function keepNoCorrectionNeeded(pariwarId: string, claimCaseId: string, body: NoCorrectionNeededKeepRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/no-correction-needed/keep`, ChangeCorrectionMustActResponse, post(body));
}

/** (1) The closure letters owed (`-274` 2) — the caller's districts only. */
export function getClosureLettersOwed(pariwarId: string) {
  return apiFetch(`${pariwarCorrectionBase(pariwarId)}/closure-letters?limit=200`, ClosureLettersOwedResponse);
}

export function recordClosureLetter(pariwarId: string, claimCaseId: string, body: RecordClosureLetterRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/closure-letters`, ClosureLetterDto, post(body));
}

export async function recordClosureLetterDelivery(
  pariwarId: string,
  claimCaseId: string,
  letterId: string,
  deliveredOn: string,
  file: File,
): Promise<z.output<typeof ClosureLetterDto>> {
  const form = new FormData();
  form.append('delivered_on', deliveredOn);
  form.append('file', file);
  const res = await fetch(`${correctionBase(pariwarId, claimCaseId)}/closure-letters/${encodeURIComponent(letterId)}/delivery`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  await throwIfNotOk(res, 'Upload did not go through');
  return ClosureLetterDto.parse(await res.json());
}

export function getClosureLetterAddress(pariwarId: string, claimCaseId: string, personKey: string) {
  return apiFetch(
    `${correctionBase(pariwarId, claimCaseId)}/closure-letters/address?person_key=${encodeURIComponent(personKey)}`,
    ClosureLetterAddressResponse,
  );
}

export function getClosureLetterScreenshot(pariwarId: string, claimCaseId: string, letterId: string) {
  return apiFetch(
    `${correctionBase(pariwarId, claimCaseId)}/closure-letters/${encodeURIComponent(letterId)}/screenshot`,
    ClosureLetterScreenshotResponse,
  );
}

// ── Story 6.19d — the replacement-certificate reminder (key (1)) ──────────────────────────────────────────────
// The District Admin's "Certificate reminders" list and the ONE letter per person per claim (`-275` Q1). The address
// AND the screenshot reads need a fresh step-up (`certificate_letter_address`) — a 403 `auth.step_up_required` means
// "elevate, then retry".

export const CERTIFICATE_LETTER_ADDRESS_STEP_UP_CONTEXT = 'certificate_letter_address';
const certificateLetterBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/certificate-reminders/letters`;

/** The "Certificate reminders" list — the caller's districts only. */
export function getCertificateReminders(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/certificate-reminders?limit=200`, CertificateRemindersResponse);
}

export function recordCertificateLetter(pariwarId: string, claimCaseId: string, body: RecordCertificateLetterRequest) {
  return apiFetch(certificateLetterBase(pariwarId, claimCaseId), CertificateLetterDto, post(body));
}

export async function recordCertificateLetterDelivery(
  pariwarId: string,
  claimCaseId: string,
  letterId: string,
  deliveredOn: string,
  file: File,
): Promise<z.output<typeof CertificateLetterDto>> {
  const form = new FormData();
  form.append('delivered_on', deliveredOn);
  form.append('file', file);
  const res = await fetch(`${certificateLetterBase(pariwarId, claimCaseId)}/${encodeURIComponent(letterId)}/delivery`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  await throwIfNotOk(res, 'Upload did not go through');
  return CertificateLetterDto.parse(await res.json());
}

export function getCertificateLetterAddress(pariwarId: string, claimCaseId: string, personKey: string) {
  return apiFetch(
    `${certificateLetterBase(pariwarId, claimCaseId)}/address?person_key=${encodeURIComponent(personKey)}`,
    CertificateLetterAddressResponse,
  );
}

export function getCertificateLetterScreenshot(pariwarId: string, claimCaseId: string, letterId: string) {
  return apiFetch(
    `${certificateLetterBase(pariwarId, claimCaseId)}/${encodeURIComponent(letterId)}/screenshot`,
    CertificateLetterScreenshotResponse,
  );
}

/** (5) The Super Admin's held claims in this Pariwar (both origins). */
export function getEscalatedClosures(pariwarId: string) {
  return apiFetch(`${pariwarCorrectionBase(pariwarId)}/escalations?limit=200`, EscalatedClosuresResponse);
}

/** (5) One held claim for the decision surface. */
export function getEscalatedClosure(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/escalation`, EscalatedClosureDetailResponse);
}

export function placeClosureUnderReview(pariwarId: string, claimCaseId: string, note: string) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/escalation/review`, CorrectionClosureDto, post({ note }));
}

export function recordClosureDirection(pariwarId: string, claimCaseId: string, body: ClosureDirectionRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/escalation/directions`, ClosureDirectionResponse, post(body));
}

/** (4) The Super Admin closes, refuses or approves. */
export function decideEscalatedClosure(pariwarId: string, claimCaseId: string, body: EscalatedClosureDecisionRequest) {
  return apiFetch(`${correctionBase(pariwarId, claimCaseId)}/escalation/decision`, ClosureDecisionClaimResponse, post(body));
}

/** The caller's own unanswered directions (D18). */
export function getDirectionInbox(pariwarId: string) {
  return apiFetch(`${pariwarCorrectionBase(pariwarId)}/directions/mine?limit=200`, DirectionInboxResponse);
}

export function respondToClosureDirection(pariwarId: string, claimCaseId: string, directionId: string, response: string) {
  return apiFetch(
    `${correctionBase(pariwarId, claimCaseId)}/directions/${encodeURIComponent(directionId)}/response`,
    ClosureDirectionResponse,
    post({ response }),
  );
}

/** (6) A re-file confirmation after a closure for no response (D19). */
export function recordRefileConfirmation(pariwarId: string, closedClaimCaseId: string, note: string) {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(closedClaimCaseId)}/refile-confirmation`,
    RefileConfirmationResponse,
    post({ note }),
  );
}

/**
 * Story 6.27b (PM24) — the APPROVERS' read of the neighbours' answers. ⛔ Ever on render: every call is an AUDITED read
 * (and may decrypt a call-back number) — `<NeighboursAnswersPanel>` fetches it ONLY when opened. A 404 ⇔ ⛔ at an
 * approving step; `peerMesh` absent ⇔ hidden from this reader.
 */
export function getClaimPeerAnswers(pariwarId: string, claimCaseId: string, signal?: AbortSignal): Promise<ClaimPeerAnswersResponse> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/peer-answers`,
    ClaimPeerAnswersResponse,
    { signal },
  );
}

export function getNomineeNameCheck(
  pariwarId: string,
  claimCaseId: string,
): Promise<NomineeNameCheck> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/nominee-name-check`,
    NomineeNameCheckResponse,
  );
}

export function postNomineeNameCheck(
  pariwarId: string,
  claimCaseId: string,
  body: NomineeNameCheckRequest,
): Promise<NomineeNameCheckWrite> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/nominee-name-check`,
    NomineeNameCheckWriteResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

// ── Story 6.20 — the nominee declaration HISTORY ──────────────────────────────
// The timeline is METADATA; the snapshots DECRYPT (audited, on demand only). The server is the boundary
// for every write (the four `-241` keys); the client carries ⛔ no actor identity.

const claimBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}`;

export function getNomineeDeclarationTimeline(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-declaration`, NomineeDeclarationTimelineResponse);
}

export function getNomineeDeclarationSnapshots(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-declaration/snapshots`, NomineeDeclarationSnapshotsResponse);
}

export function postNomineeDetermination(pariwarId: string, claimCaseId: string, body: NomineeDeterminationRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-determination`, NomineeDeterminationWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Story 6.21a — the District Admin's death-certificate review + its history ──
/** The District Admin ACCEPTS (typing the date) or REJECTS the claim's current certificate (D1, D4). */
export function postDeathCertificateReview(pariwarId: string, claimCaseId: string, body: DeathCertificateReviewRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/death-certificate/review`, DeathCertificateReviewWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Every upload with its reviews — the dates and notes DECRYPTED, so fetched on demand and audited (D9). */
export function getDeathCertificateHistory(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/death-certificate/history`, DeathCertificateHistoryResponse);
}

// ── Story 6.39 — the staff membership check before any drive ─────────────────────────────────────────────────────
/**
 * The PREVIEW: the accepted certificate's date of death beside the joining fee's date, the comparison the SYSTEM made,
 * whether the identity must be judged, and the live check. It opens the date of death, so it is fetched on demand
 * and audited.
 */
export function getMembershipCheckPreview(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/membership-check`, MembershipCheckPreviewResponse);
}

/** The District Admin RECORDS the check. ⛔ No date in the body — the server computes the comparison. */
export function postMembershipCheck(pariwarId: string, claimCaseId: string, body: MembershipCheckRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/membership-check`, MembershipCheckWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Story 6.39a — the finance officer's bank date for a joining fee recorded after the death ──────────────────────

/** The finance officer's list — the held claims, and those whose check now passes on a recorded bank date (DL10). */
export function getFeeBankDates(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/fee-bank-dates`, FeeBankDateListResponse);
}

/** RECORD the bank date — behind a fresh step-up (`FEE_BANK_DATE_STEP_UP_CONTEXT`). */
export function postFeeBankDate(pariwarId: string, claimCaseId: string, body: FeeBankDateRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fee-bank-date`, FeeBankDateWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Story 6.21b (D5) — the helpline's death-certificate replacement (upload + status list) ──────

/** The SELECTED member's live claims, each with the SAME D1 status the family sees. */
export function getDeathCertificateClaimsForMember(pariwarId: string, memberId: string) {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/death-certificate/claims`,
    DeathCertificateHelplineClaimsResponse,
  );
}

// ── Story 6.22 — the fraud register's investigation ──────────────────────────────────────────────────────────────
/** The helpline: EVERY claim naming the member the operator found and read back, with each one's investigation status. */
export function getMemberFraudClaims(pariwarId: string, memberId: string) {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/fraud-investigation/claims`,
    MemberFraudClaimsResponse,
  );
}

/** The helpline operator FLAGS a claim (a retry with the same `step_id` replays). */
export function postFraudFlag(pariwarId: string, claimCaseId: string, body: FraudFlagRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fraud-investigation/flag`, FraudFlagResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** The console read: the investigation's steps (notes withheld unless the viewer may record the finding). Audited. */
export function getFraudInvestigation(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fraud-investigation`, FraudInvestigationResponse);
}

/** The District Admin's FINDING — behind `FRAUD_FINDING_STEP_UP_CONTEXT` (a retry with the same ids replays). */
export function postFraudFinding(pariwarId: string, claimCaseId: string, body: FraudFindingRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fraud-investigation/finding`, FraudFindingResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Story 6.22f — the CLOSE as "the death is real" — behind `FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT` (a retry with the same id replays). */
export function postFraudFlagClose(pariwarId: string, claimCaseId: string, body: FraudFlagStepRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fraud-investigation/close`, FraudFlagCloseResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Story 6.22f — the one-time RE-OPEN — behind `FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT`. */
export function postFraudFlagReopen(pariwarId: string, claimCaseId: string, body: FraudFlagStepRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/fraud-investigation/reopen`, FraudFlagReopenResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** The work-list: claims whose flag is OPEN and that the viewer may settle. */
export function getOpenFraudInvestigations(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/fraud-investigations`, OpenFraudInvestigationsResponse);
}

// ── Story 6.22c — a nominee who may have taken part in a fraud, and payment on proof of succession ─────────────────

export type NomineeInvestigationAudience = 'console' | 'helpline' | 'trustee';
/** The ONE read, for three readers: each has its own route, its own key and its own withholding. Audited. */
export function getNomineeInvestigation(pariwarId: string, claimCaseId: string, audience: NomineeInvestigationAudience) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-investigation${audience === 'console' ? '' : `/${audience}`}`, NomineeInvestigationResponse);
}

export type NomineeInvestigationAct =
  | { readonly act: 'raise'; readonly body: NomineeDoubtRequest }
  | { readonly act: 'finding'; readonly body: NomineeFindingRequest }
  | { readonly act: 'answer'; readonly body: NomineePersonAnswerRequest }
  | { readonly act: 'told' | 'review-asked'; readonly body: NomineeCallRequest }
  | { readonly act: 'not-reached'; readonly body: NomineeNotReachedRequest }
  | { readonly act: 'review'; readonly body: NomineeReviewRequest };
/** One act (a retry with the same `step_id` and the same body replays). */
export function postNomineeInvestigationAct(pariwarId: string, claimCaseId: string, { act, body }: NomineeInvestigationAct) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-investigation/${act}`, NomineeStepResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** What waits for the viewer's own offices. */
export function getNomineeWork(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/nominee-work`, NomineeWorkResponse);
}

export function getSuccession(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/succession`, SuccessionResponse);
}
export function postSuccessionPerson(pariwarId: string, claimCaseId: string, body: SuccessionPersonRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/succession`, SuccessionActResponse, { method: 'POST', body: JSON.stringify(body) });
}
export type SuccessionAct =
  | { readonly act: 'gives-way'; readonly body: SuccessionGivesWayRequest }
  | { readonly act: 'authorise' | 'withdraw'; readonly body: SuccessionDecisionRequest }
  | { readonly act: 'decline'; readonly body: SuccessionDeclineRequest };
export function postSuccessionAct(pariwarId: string, claimCaseId: string, successionClaimId: string, { act, body }: SuccessionAct) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/succession/${encodeURIComponent(successionClaimId)}/${act}`, SuccessionActResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
/** ONE paper (multipart). `proofId` is minted by the caller, so a retry of the same upload replays. */
export async function uploadSuccessionPaper(pariwarId: string, claimCaseId: string, successionClaimId: string, proofId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(
    `${claimBase(pariwarId, claimCaseId)}/succession/${encodeURIComponent(successionClaimId)}/papers?proof_id=${encodeURIComponent(proofId)}`,
    { method: 'POST', credentials: 'include', body: form },
  );
  await throwIfNotOk(res, 'Upload failed');
  return SuccessionProofResponse.parse(await res.json());
}
/** A short-lived link to ONE paper. Each call is an audit line. */
export function getSuccessionPaper(pariwarId: string, claimCaseId: string, proofId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/succession/papers/${encodeURIComponent(proofId)}`, SuccessionPaperResponse);
}

// ── Story 6.22d — the fraud register's MEMBER BAN (AC11) ─────────────────────────────────────────────────────────
// Under /p/:pariwarId/admin/fraud-register: the register read (audited, `no-store`; the reasons only in the ORIGIN Pariwar), the
// Pariwar Admin's refer (no step-up), the Trustee Panel member's impose / decline (`FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT`) and the Super
// Admin's lift (`FRAUD_BAN_LIFT_STEP_UP_CONTEXT`). Every write carries client-minted ids, so a retry REPLAYS.
const fraudRegisterBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/fraud-register`;

/** GET the register page: every ban with its chain, and the guilty findings awaiting a referral. Audited. */
export function getFraudRegister(pariwarId: string) {
  return apiFetch(fraudRegisterBase(pariwarId), FraudRegisterResponse);
}

/** POST refer a guilty finding for a ban (the Pariwar Admin; `ban_id` + `step_id` minted once per form, so a retry replays). */
export function referFraudBan(pariwarId: string, findingId: string, body: FraudBanReferRequest) {
  return apiFetch(`${fraudRegisterBase(pariwarId)}/findings/${encodeURIComponent(findingId)}/refer`, FraudBanStepResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST impose a referred ban (a Trustee Panel member, behind a step-up) — each membership is suspended and ended in the same act. */
export function imposeFraudBan(pariwarId: string, banId: string, body: FraudBanImposeRequest) {
  return apiFetch(`${fraudRegisterBase(pariwarId)}/bans/${encodeURIComponent(banId)}/impose`, FraudBanStepResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST decline / lift a ban (decline: a Trustee Panel member; lift: the Super Admin — each behind its step-up). */
export function actOnFraudBan(pariwarId: string, banId: string, act: 'decline' | 'lift', body: FraudBanStepRequest) {
  return apiFetch(`${fraudRegisterBase(pariwarId)}/bans/${encodeURIComponent(banId)}/${act}`, FraudBanStepResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Story 6.39c — one trustee decides about a lapsed membership ───────────────────────────────────────────────────
// The lists carry ⛔ name and ⛔ reason; the case is audited and `no-store`; the number and the decision each need their own fresh step-up
// (`LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT`, `LAPSE_EXCEPTION_STEP_UP_CONTEXT`).

/** GET one page of the cases waiting, or of the cases decided. */
export function getLapseCases(pariwarId: string, list: 'waiting' | 'decided', cursor: string | null) {
  const qs = new URLSearchParams({ list, ...(cursor !== null ? { cursor } : {}) });
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/lapse-exceptions?${qs.toString()}`, LapseExceptionListResponse);
}

/** GET one case — names, both dates and every decision's reasons. Audited. */
export function getLapseCase(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/lapse-exception`, LapseExceptionCaseResponse);
}

/** Story 6.39d — POST the payment reference the family gives for a yearly fee; `request_id` is kept for a plain retry, which answers with the first result. */
export function postRenewalReference(pariwarId: string, claimCaseId: string, body: RenewalReferenceRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/renewal-reference`, RenewalReferenceResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** GET the claimant's number, behind its step-up. Audited. */
export function getLapseClaimantNumber(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/lapse-exception/number`, LapseClaimantNumberResponse);
}

/** POST the decision, behind its step-up; `exception_id` is minted once per form, so a retry answers with the first result. */
export function decideLapseException(pariwarId: string, claimCaseId: string, body: LapseExceptionRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/lapse-exception`, LapseExceptionResponse, { method: 'POST', body: JSON.stringify(body) });
}

// ── Story 6.24a RF14 (b) — the helpline appeal screen (`claim.file`) ──────────────────────────────────────────────

/** The selected deceased member's refused claims and whether each can be appealed now (the `-239` date). Audited. */
export function getHelplineAppealClaims(pariwarId: string, memberId: string) {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/appeals`,
    HelplineAppealClaimsResponse,
  );
}

/** File an appeal FOR THE FAMILY (AR-61) through the EXISTING on-behalf route (`claim.file`). */
export function initiateAppealOnBehalf(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/appeal`, InitiateAppealResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// ── Story 6.41 — the helpline's code (`claim.file`): the reason after a refusal, and the check before a family files ──
// ⛔ A date or a code in a URL: both go in the body.
const postJson = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
const prefileBase = (pariwarId: string, memberId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/prefile-check`;

/** A code to the claimant now on file. `sent: false` — nobody can be sent one. */
export function sendRefusalReasonCode(pariwarId: string, claimCaseId: string, locale: HelplineCodeLocale) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/refusal-reason/code`, HelplineCodeSendResponse, postJson({ locale }));
}
export function verifyRefusalReasonCode(pariwarId: string, claimCaseId: string, code: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/refusal-reason/verify`, RefusalReasonVerifyResponse, postJson({ code }));
}
/** Story 6.46 — the member's requests with an answer that is ⛔ a refusal: ids and dates, ⛔ which answer. */
export function getHelplineAnswers(pariwarId: string, memberId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/request-answers`, HelplineAnswersResponse);
}
export function sendRequestAnswerCode(pariwarId: string, claimCaseId: string, locale: HelplineCodeLocale) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/request-answer/code`, HelplineCodeSendResponse, postJson({ locale }));
}
export function verifyRequestAnswerCode(pariwarId: string, claimCaseId: string, code: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/request-answer/verify`, RequestAnswerVerifyResponse, postJson({ code }));
}
/** What the records show for a death on `dateOfDeath`: whether something needs checking, ⛔ what. */
export function checkBeforeFiling(pariwarId: string, memberId: string, dateOfDeath: string) {
  return apiFetch(prefileBase(pariwarId, memberId), PrefileCheckResponse, postJson({ date_of_death: dateOfDeath }));
}
/** A code to the member's nominee. */
export function sendPrefileCode(pariwarId: string, memberId: string, dateOfDeath: string, locale: HelplineCodeLocale) {
  return apiFetch(`${prefileBase(pariwarId, memberId)}/code`, HelplineCodeSendResponse, postJson({ date_of_death: dateOfDeath, locale }));
}
export function verifyPrefileCode(pariwarId: string, memberId: string, dateOfDeath: string, code: string) {
  return apiFetch(`${prefileBase(pariwarId, memberId)}/verify`, PrefileVerifyResponse, postJson({ date_of_death: dateOfDeath, code }));
}

/**
 * Send a replacement death certificate on the family's behalf (the EXISTING helpline documents
 * route, `documentType=death_certificate`). Shaped like `uploadGroundInspectionPhoto` but PARSING
 * the 202 with `ClaimDocumentUploadResponse` (C7 — that precedent does not; 6.21b must not copy the gap).
 */
export async function uploadHelplineDeathCertificate(
  pariwarId: string,
  claimCaseId: string,
  file: File,
): Promise<ClaimDocumentUploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(
    `${claimBase(pariwarId, claimCaseId)}/documents?documentType=death_certificate`,
    { method: 'POST', credentials: 'include', body: form },
  );
  if (!res.ok) {
    let code = `http.${res.status}`;
    let message = res.statusText || 'Upload failed';
    let details: unknown;
    try {
      const b = (await res.json()) as ErrorEnvelope;
      if (b.error?.code) code = b.error.code;
      if (b.error?.message) message = b.error.message;
      details = b.error?.details;
    } catch {
      // keep defaults
    }
    throw new ApiError(res.status, code, message, details);
  }
  return ClaimDocumentUploadResponse.parse(await res.json());
}

export function getNomineeCorrections(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-corrections`, NomineeCorrectionListResponse);
}

export function postNomineeCorrectionRaise(pariwarId: string, claimCaseId: string, body: NomineeCorrectionRaiseRequest) {
  return apiFetch(`${claimBase(pariwarId, claimCaseId)}/nominee-corrections`, NomineeCorrectionWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** The SELECTED deceased member's live claims — the helpline raise's claim source (⛔ no typed reference). */
export function getNomineeCorrectionRaisableClaims(pariwarId: string, memberId: string) {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members/${encodeURIComponent(memberId)}/nominee-corrections/claims`,
    NomineeCorrectionRaisableClaimsResponse,
  );
}

/** STEP 1 (`district`) or STEP 2 (`pariwar`) of a nominee correction. */
export function postNomineeCorrectionDecision(
  pariwarId: string,
  claimCaseId: string,
  correctionId: string,
  step: 'district' | 'pariwar',
  body: NomineeCorrectionDecisionRequest,
) {
  return apiFetch(
    `${claimBase(pariwarId, claimCaseId)}/nominee-corrections/${encodeURIComponent(correctionId)}/${step}-decision`,
    NomineeCorrectionWriteResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

/** The Pariwar Admin's queue of nominee corrections awaiting STEP 2. */
export function getPendingNomineeCorrections(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/nominee-corrections/pending`, NomineeCorrectionPendingListResponse);
}

/** The Pariwar Admin's `-239` refusal read surface (a notification, ⛔ never an approval step). */
export function getNomineeRefusals(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/nominee-refusals`, NomineeRefusalListResponse);
}

// ── Verifier adjudication WRITE surface (Story 6.11) ──────────────────────────
// The FIRST verifier WRITE. Tenant-scoped under /p/:pariwarId/admin/claims/:claimCaseId/verifier-decision.
// The client gate is only "is there a live session"; the REAL boundary is the server's human-actor chain
// (claim.approve at the deceased's server-derived district). The request carries NO actor identity — the
// server resolves + snapshots users.display_name (R5). A StepUpRequiredError (403, 'auth.step_up_required')
// on the revise call is the signal to run the operator's elevation (requestStepUp/verifyStepUp), NOT a
// hard error. On success the caller invalidates verifierConsoleKey so (e)/(f)/the audit trail refetch.

const decisionBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/verifier-decision`;

/** POST an approve / deny / escalate decision (outcome in the body). */
export function postVerifierDecision(
  pariwarId: string,
  claimCaseId: string,
  body: VerifierDecisionPayload,
): Promise<VerifierDecision> {
  return apiFetch(decisionBase(pariwarId, claimCaseId), VerifierDecisionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/**
 * Story 6.23a (NW14) — POST the District Admin's (any `claim.approve` holder's) reason and note for a nominee-change
 * warning that appeared AFTER the approval. A record, ⛔ never a decision; ⛔ no step-up (the decision route's posture).
 */
export function postLateWarningReason(pariwarId: string, claimCaseId: string, body: LateWarningReasonPayload) {
  return apiFetch(`${decisionBase(pariwarId, claimCaseId)}/late-warning-reason`, LateWarningReasonResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST a same-outcome revision (reason/rationale correction; step-up-gated server-side). */
export function reviseVerifierDecision(
  pariwarId: string,
  claimCaseId: string,
  body: VerifierDecisionRevisePayload,
): Promise<VerifierDecision> {
  return apiFetch(`${decisionBase(pariwarId, claimCaseId)}/revise`, VerifierDecisionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Verifier concealment-linkage assessment WRITE surface (Story 6.15) ────────
// Tenant-scoped under /p/:pariwarId/admin/claims/:claimCaseId/concealment-assessment. A review annotation
// (kind + optional Tier-1 note) — it flags/routes, never decides (the State Trustee decides). The client
// gate is only "is there a live session"; the REAL boundary is the server's human-actor chain (claim.verify
// at the deceased's server-derived district). The request carries NO actor identity (R5 server-resolved).

/** POST a record/revise concealment-linkage assessment (kind + optional note). */
export function postConcealmentAssessment(
  pariwarId: string,
  claimCaseId: string,
  body: ConcealmentAssessmentPayload,
): Promise<ConcealmentAssessment> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/concealment-assessment`,
    ConcealmentAssessmentResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

// ── State-Trustee cycle-freeze surface (Story 6.13) ───────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/cycle-freeze/*. cycle.freeze is a per-Pariwar grant, so the
// CLIENT gate is only "is there a live session"; the REAL boundary is the server permission hook. The
// commit is step-up-gated server-side — a StepUpRequiredError (403, 'auth.step_up_required') is the signal
// to run the trustee's elevation (requestStepUp/verifyStepUp with 'cycle_freeze_commit'), NOT a hard error.

const cycleFreezeBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/cycle-freeze`;

/** GET the two-bucket pending list (ready-to-freeze + escalated). */
export function getCycleFreezePending(pariwarId: string): Promise<CycleFreezePending> {
  return apiFetch(`${cycleFreezeBase(pariwarId)}/pending`, CycleFreezePendingResponse);
}

/**
 * ⭐ Story 6.28 (OP14 (b)) — "Close this claim": another claim of this death is PAID. `cycle.freeze` server-side; ⛔ no
 * step-up. 200 `{ this_claim_closed, closed_count }` (⛔ never another claim's id); a lock timeout answers a retryable 503.
 */
export function postCloseForPaidDeath(pariwarId: string, claimCaseId: string): Promise<CloseForPaidDeathResult> {
  return apiFetch(
    `${cycleFreezeBase(pariwarId)}/claims/${encodeURIComponent(claimCaseId)}/close-for-paid-death`,
    CloseForPaidDeathResponse,
    { method: 'POST', body: '{}' },
  );
}

/** POST a per-claim decision (approve | deny | route_to_r9 | resolve_escalation; claim_case_id in body). */
export function postCycleFreezeDecision(
  pariwarId: string,
  body: CycleFreezeDecisionPayload,
): Promise<CycleFreezeDecision> {
  return apiFetch(`${cycleFreezeBase(pariwarId)}/decision`, CycleFreezeDecisionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST the step-up-gated bulk commit (client-generated commit_id idempotency key). */
export function commitCycleFreeze(
  pariwarId: string,
  body: CycleFreezeCommitPayload,
): Promise<CycleFreezeCommit> {
  return apiFetch(`${cycleFreezeBase(pariwarId)}/commit`, CycleFreezeCommitResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── R9 special-case voting surface (Story 6.14) ───────────────────────────────
// Tenant-scoped under /p/:pariwarId/admin/r9-voting/*. claim.r9_vote is a per-Pariwar grant, so the REAL
// boundary is the server permission hook; the FINALIZE call is step-up-gated ('r9_finalize') — a 403
// 'auth.step_up_required' is the signal to elevate, NOT a hard error (the cycle-freeze commit precedent).

const r9Base = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/r9-voting`;

/** GET the R9 voting queue (claims routed to R9 awaiting/undergoing panel voting). */
export function getR9Queue(pariwarId: string): Promise<R9Queue> {
  return apiFetch(`${r9Base(pariwarId)}/queue`, R9QueueResponse);
}

/** GET the per-claim panel model (session + immutable roster + live votes + tally). */
export function getR9Panel(pariwarId: string, claimCaseId: string): Promise<R9Panel> {
  return apiFetch(`${r9Base(pariwarId)}/${encodeURIComponent(claimCaseId)}`, R9PanelResponse);
}

/** POST open an R9 voting session (clause selection + immutable panel roster). */
export function openR9Session(pariwarId: string, claimCaseId: string, body: R9OpenPayload): Promise<R9Session> {
  return apiFetch(`${r9Base(pariwarId)}/${encodeURIComponent(claimCaseId)}/open`, R9SessionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST cast/revise a vote (rationale required ≤500 chars). */
export function castR9Vote(pariwarId: string, claimCaseId: string, body: R9VotePayload): Promise<R9VoteResult> {
  return apiFetch(`${r9Base(pariwarId)}/${encodeURIComponent(claimCaseId)}/vote`, R9VoteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST finalize the panel outcome (step-up-gated 'r9_finalize'). */
export function finalizeR9(pariwarId: string, claimCaseId: string): Promise<R9Finalize> {
  return apiFetch(`${r9Base(pariwarId)}/${encodeURIComponent(claimCaseId)}/finalize`, R9FinalizeResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/** POST cancel/correct a session (reason-code + rationale required). */
export function cancelR9Session(pariwarId: string, claimCaseId: string, body: R9CancelPayload): Promise<R9Session> {
  return apiFetch(`${r9Base(pariwarId)}/${encodeURIComponent(claimCaseId)}/cancel`, R9SessionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET the votes-by-trustee transcript (LIVE + superseded votes bound to session/panel/rule identity). */
export function getR9VotesByTrustee(
  pariwarId: string,
  actorId: string,
  sinceDays?: number,
): Promise<R9VotesByTrustee> {
  const qs = new URLSearchParams({ actorId });
  if (sinceDays !== undefined) qs.set('sinceDays', String(sinceDays));
  return apiFetch(`${r9Base(pariwarId)}/votes-by-trustee?${qs.toString()}`, R9VotesByTrusteeResponse);
}

// ── Story 6.16 — the internal 3-stage appeal admin surface ──

const appealBase = (pariwarId: string, claimCaseId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/${encodeURIComponent(claimCaseId)}/appeal`;

// ⭐ Story 6.16a — the two lists (names nobody, not audited), and people by name.
/** GET one page of the open appeals waiting for this person, or for somebody else. */
export function getAppealCases(pariwarId: string, part: 'for_you' | 'others', cursor: string | null) {
  const qs = new URLSearchParams({ part, ...(cursor !== null ? { cursor } : {}) });
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/appeal/cases?${qs.toString()}`, AppealCasesResponse);
}
/** GET who may sit on this claim's panel. */
export function getAppealEligiblePanel(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage2/eligible`, AppealEligiblePanelResponse);
}
/** GET the people who have decided a step of an appeal here. */
export function getAppealReviewers(pariwarId: string) {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/appeal/reviewers`, AppealReviewersResponse);
}

/** GET the per-claim admin appeal case model (why it was refused, the steps so far, the panel, what this reader may do). Audited. */
export function getAppealCase(pariwarId: string, claimCaseId: string): Promise<AppealCase> {
  return apiFetch(appealBase(pariwarId, claimCaseId), AdminAppealCaseResponse);
}

/** POST the Stage-1 District-Admin review (reverse | advance; disposition required iff reverse). */
export function reviewAppealStage1(pariwarId: string, claimCaseId: string, body: AppealStage1Payload): Promise<AppealDecision> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage1`, AppealDecisionResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST open a Stage-2 panel (immutable roster ≥2). */
export function openAppealPanel(pariwarId: string, claimCaseId: string, body: AppealOpenPayload): Promise<AppealPanelSession> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage2/open`, AppealPanelSessionResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST cast/revise a Stage-2 vote (rationale required ≤500 chars). */
export function castAppealVote(pariwarId: string, claimCaseId: string, body: AppealVotePayload): Promise<AppealPanelVoteResult> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage2/vote`, AppealPanelVoteResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST finalize the Stage-2 panel (step-up-gated 'appeal_stage2_finalize'; disposition required iff reverse). */
export function finalizeAppealPanel(pariwarId: string, claimCaseId: string, body: AppealFinalizePayload): Promise<AppealFinalize> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage2/finalize`, AppealPanelFinalizeResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST cancel a Stage-2 panel (one of three reasons — Story 6.16a DL8). */
export function cancelAppealPanel(pariwarId: string, claimCaseId: string, body: AppealCancelPayload): Promise<AppealPanelSession> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage2/cancel`, AppealPanelSessionResponse, { method: 'POST', body: JSON.stringify(body) });
}

// ── Story 6.43 — what the family sent with its review. Every read is recorded: ⛔ call one without a press. ──

const appealFamilyBase = (pariwarId: string, claimCaseId: string): string => `${appealBase(pariwarId, claimCaseId)}/family`;
const appealPaperBase = (pariwarId: string, claimCaseId: string, paperId: string): string => `${appealFamilyBase(pariwarId, claimCaseId)}/papers/${encodeURIComponent(paperId)}`;

/** GET the words and the papers — or WHY this person may not read them (`access`; always a 200). */
export function getAppealFamily(pariwarId: string, claimCaseId: string) {
  return apiFetch(appealFamilyBase(pariwarId, claimCaseId), AppealFamilyResponse);
}
/** GET one paper's short-lived link. */
export function getAppealFamilyPaper(pariwarId: string, claimCaseId: string, paperId: string) {
  return apiFetch(appealPaperBase(pariwarId, claimCaseId, paperId), AppealFamilyPaperLinkResponse);
}
/** GET the server's own picture of one page. */
export function getAppealFamilyPaperPage(pariwarId: string, claimCaseId: string, paperId: string, page: number) {
  return apiFetch(`${appealPaperBase(pariwarId, claimCaseId, paperId)}/pages/${page}`, AppealFamilyPaperPageResponse);
}
/** POST the boxes to darken; an empty list only tries to delete the first copy again. */
export function darkenAppealFamilyPaper(pariwarId: string, claimCaseId: string, paperId: string, body: AppealPaperDarkenRequest) {
  return apiFetch(`${appealPaperBase(pariwarId, claimCaseId, paperId)}/darken`, AppealPaperDarkenResponse, postJson(body));
}
/** GET who may take a paper in, by name. */
export function getAppealPaperReceivers(pariwarId: string, claimCaseId: string) {
  return apiFetch(`${appealFamilyBase(pariwarId, claimCaseId)}/receivers`, AppealPaperReceiversResponse);
}
/** POST a paper taken in by hand (multipart). `paperId` is minted by the caller, once per chosen file: a retry replays. */
export async function takeInAppealPaper(pariwarId: string, claimCaseId: string, paperId: string, file: File) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${appealFamilyBase(pariwarId, claimCaseId)}/papers?paper_id=${encodeURIComponent(paperId)}`, { method: 'POST', credentials: 'include', body: form });
  await throwIfNotOk(res, 'Upload failed');
  return AppealFamilyAddedResponse.parse(await res.json());
}
/** A code to the person who made the request; then what they said, saved with it. */
export function sendAppealWordsCode(pariwarId: string, claimCaseId: string, locale: HelplineCodeLocale) {
  return apiFetch(`${appealFamilyBase(pariwarId, claimCaseId)}/words/code`, HelplineCodeSendResponse, postJson({ locale }));
}
export function saveHelplineAppealWords(pariwarId: string, claimCaseId: string, body: HelplineAppealWordsRequest) {
  return apiFetch(`${appealFamilyBase(pariwarId, claimCaseId)}/words`, HelplineAppealWordsResponse, postJson(body));
}

/** POST the Stage-3 Trustee discretion decision (step-up-gated 'appeal_stage3_decide'; reverse | uphold). */
export function decideAppealStage3(pariwarId: string, claimCaseId: string, body: AppealStage3Payload): Promise<AppealDecision> {
  return apiFetch(`${appealBase(pariwarId, claimCaseId)}/stage3`, AppealDecisionResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** GET the decisions-by-reviewer audit transcript (+ the D-H sla_breached/elapsed_days fields). */
export function getAppealDecisionsByReviewer(
  pariwarId: string,
  reviewerActorId: string,
  opts?: { stage?: '1' | '2' | '3'; sinceDays?: number; limit?: number },
): Promise<AppealDecisionsByReviewer> {
  const qs = new URLSearchParams({ reviewerActorId });
  if (opts?.stage) qs.set('stage', opts.stage);
  if (opts?.sinceDays !== undefined) qs.set('sinceDays', String(opts.sinceDays));
  if (opts?.limit !== undefined) qs.set('limit', String(opts.limit));
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/appeal/decisions-by-reviewer?${qs.toString()}`,
    AppealDecisionsByReviewerResponse,
  );
}

// ── The contribution amount (Stories 7.5, 7.20, 7.21) ──
// Tenant-scoped under /p/:pariwarId/admin/pool-fixed-amount. Who may act is the SERVER's answer (a trustee of the Pariwar). Entering and
// approving an EMERGENCY change are step-up-gated ('pool_fixed_amount_emergency'): a 403 'auth.step_up_required' is the signal to elevate,
// NOT a hard error (the cycle-freeze precedent).

const fixedAmountBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/pool-fixed-amount`;

/** GET the amount in force, the schedule, the change that waits, and what this person may do. */
export function getFixedAmountView(pariwarId: string): Promise<FixedAmountView> {
  return apiFetch(fixedAmountBase(pariwarId), PoolFixedAmountView);
}

/** GET what the line on every page says: the Pariwars with no amount, and the changes that wait for this person's approval (actor-scoped). */
export function getPariwarsWithoutFixedAmount(): Promise<FixedAmountMissingList> {
  return apiFetch(`/api/v1/admin/pool-fixed-amount/missing?limit=${String(POOL_FIXED_AMOUNT_MISSING_MAX)}`, PoolFixedAmountMissingListResponse);
}

export type { FixedAmountKind };
/** What a trustee enters. `requested_from` is left out for a first amount and sent (`null` for "as soon as allowed") for the other two. */
export type FixedAmountChangePayload = PoolFixedAmountFirstProposalRequest | PoolFixedAmountStandardProposalRequest;

/** POST a change for another trustee to approve. ⛔ It sets nothing. */
export function enterFixedAmountChange(
  pariwarId: string,
  kind: FixedAmountKind,
  body: FixedAmountChangePayload,
  idempotencyKey: string,
): Promise<FixedAmountProposal> {
  return apiFetch(`${fixedAmountBase(pariwarId)}/proposals/${kind}`, PoolFixedAmountProposalResponse, {
    method: 'POST',
    headers: { 'idempotency-key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** POST the approval of a waiting change: the amount is set with it. An emergency has its own route, which asks for a code.
 *  ⚠ The empty JSON body is deliberate: `apiFetch` says "JSON", and the server refuses an empty one. */
export function approveFixedAmountChange(
  pariwarId: string,
  proposalId: string,
  emergency: boolean,
  idempotencyKey: string,
): Promise<FixedAmountApproval> {
  const act = emergency ? 'approve-emergency' : 'approve';
  return apiFetch(`${fixedAmountBase(pariwarId)}/proposals/${encodeURIComponent(proposalId)}/${act}`, PoolFixedAmountApprovalResponse, {
    method: 'POST',
    headers: { 'idempotency-key': idempotencyKey },
    body: '{}',
  });
}

/** POST the withdrawal of a waiting change (any trustee of the Pariwar). */
export function withdrawFixedAmountChange(pariwarId: string, proposalId: string, idempotencyKey: string): Promise<FixedAmountProposal> {
  return apiFetch(`${fixedAmountBase(pariwarId)}/proposals/${encodeURIComponent(proposalId)}/withdraw`, PoolFixedAmountProposalResponse, {
    method: 'POST',
    headers: { 'idempotency-key': idempotencyKey },
    body: '{}',
  });
}

// ── The Bank statements page (Story 7.14) ─────────────────────────────────

/** GET every open or closed drive with its statements, and what THIS person may do. */
export function getStatementDrives(pariwarId: string): Promise<StatementDrivesResponse> {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/reconciliation/drives`, StatementDrivesResponse);
}

/** Which account a statement is from: the one of two that staff chose, by its rank (Story 7.18), else the claim's only bank. `null`: it has none. */
export type StatementFrom = { readonly accountRank: 1 | 2 } | { readonly bankName: string | null };

/** POST a family's statement to the claim's drive — the EXISTING staff route (Story 9.3). Step-up context `claim_file`. `bankName`: the bank
 * the person confirmed, `null` when the claim has none recorded (Story 7.19). The server refuses one that is not on the claim any more. */
export async function addStatement(pariwarId: string, claimCaseId: string, from: StatementFrom, file: File): Promise<BankStatementUploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const named: Record<string, string> = 'accountRank' in from ? { account_rank: String(from.accountRank) } : from.bankName === null ? {} : { bank_name: from.bankName };
  const query = new URLSearchParams({ ...named, claim_case_id: claimCaseId });
  const res = await fetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/reconciliation/statements?${query.toString()}`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  });
  await throwIfNotOk(res, 'Upload did not go through');
  return BankStatementUploadResponse.parse(await res.json());
}

/** POST a statement that keeps failing aside. Step-up context `statement_set_aside`. */
export function setStatementAside(pariwarId: string, statementEventId: string, reasonCode: StatementSetAsideReasonCode): Promise<StatementSetAsideResponse> {
  return apiFetch(
    `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/reconciliation/statements/${encodeURIComponent(statementEventId)}/set-aside`,
    StatementSetAsideResponse,
    { method: 'POST', body: JSON.stringify({ reason_code: reasonCode }) },
  );
}

// ── A statement the system could not read (Story 7.17) ──────────────────────
// Each act has a step-up context of its own, named beside it.

const statementBase = (pariwarId: string, statementEventId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/reconciliation/statements/${encodeURIComponent(statementEventId)}`;

/** POST: withdraw a statement that should not have been in the drive (Story 7.16). Step-up `statement_withdraw`. */
export function withdrawStatement(pariwarId: string, statementEventId: string, reasonCode: StatementWithdrawReasonCode): Promise<StatementWithdrawResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/withdraw`, StatementWithdrawResponse, { method: 'POST', body: JSON.stringify({ reason_code: reasonCode }) });
}

/** GET how many confirmed payments that would leave without a statement. No step-up. */
export function getStatementWithdrawal(pariwarId: string, statementEventId: string): Promise<StatementWithdrawalCount> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/withdrawal`, StatementWithdrawalCount);
}

/** POST: a link to download the bank's file, and its password when it is locked. ⛔ A GET: each call is one line in the audit. Step-up `statement_file_open`. */
export function openStatement(pariwarId: string, statementEventId: string): Promise<OpenStatementResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/open`, OpenStatementResponse, { method: 'POST', body: '{}' }); // ⛔ no body: the server refuses JSON without one
}

/** POST a list, checked against the bank's own file. Step-up `statement_hand_reading`. */
export function sendStatementList(pariwarId: string, statementEventId: string, body: SendStatementListRequest): Promise<SendStatementListResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/transcriptions`, SendStatementListResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** GET the latest list. `counted`: the deposits the second person counted in the bank's file, where the server asks for that first. */
export function getStatementList(pariwarId: string, statementEventId: string, counted: number | null): Promise<TranscriptionResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/transcription${counted === null ? '' : `?deposits_counted=${String(counted)}`}`, TranscriptionResponse);
}

/** POST a second person's yes. Step-up `statement_hand_check`. */
export function acceptStatementList(pariwarId: string, statementEventId: string, transcriptionId: string, body: AcceptTranscriptionRequest): Promise<TranscriptionDecisionResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/transcriptions/${encodeURIComponent(transcriptionId)}/accept`, TranscriptionDecisionResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** POST a list back, with a fixed reason. Step-up `statement_hand_check`. */
export function sendBackStatementList(pariwarId: string, statementEventId: string, transcriptionId: string, reason: TranscriptionSendBackReason): Promise<TranscriptionDecisionResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/transcriptions/${encodeURIComponent(transcriptionId)}/send-back`, TranscriptionDecisionResponse, { method: 'POST', body: JSON.stringify({ reason }) });
}

/** POST: close the request to staff without a list. Step-up `statement_request_close`. */
export function closeStatementRequest(pariwarId: string, statementEventId: string, body: CloseTranscriptionRequest): Promise<CloseTranscriptionResponse> {
  return apiFetch(`${statementBase(pariwarId, statementEventId)}/close-request`, CloseTranscriptionResponse, { method: 'POST', body: JSON.stringify(body) });
}

// ── Reconciliation review-queue surface (Story 9.8) ───────────────────────────
// The trustee adjudication surface. The reads are cache-disabled (strong consistency);
// each action is step-up-gated server-side (a 403 auth.step_up_required drives the elevation loop).

const reconReviewBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/reconciliation-review`;

/** GET the deadline-ordered open-case queue. */
export function getReconciliationQueue(
  pariwarId: string,
  limit?: number,
): Promise<ReconciliationQueueResponse> {
  const q = limit !== undefined ? `?limit=${limit}` : '';
  return apiFetch(`${reconReviewBase(pariwarId)}/queue${q}`, ReconciliationQueueResponse);
}

/** GET one case's full review context (identity decrypted + screenshot URL minted server-side). */
export function getReconciliationCase(pariwarId: string, caseKey: string): Promise<ReconciliationCaseDetail> {
  return apiFetch(`${reconReviewBase(pariwarId)}/cases/${encodeURIComponent(caseKey)}`, ReconciliationCaseDetail);
}

/** POST confirm — the ONLY manual confirm path (names the reconciled deposit). Step-up-gated. */
export function reconciliationConfirm(
  pariwarId: string,
  caseKey: string,
  body: ReconciliationConfirmRequest,
): Promise<ReconciliationActionResponse> {
  return apiFetch(`${reconReviewBase(pariwarId)}/cases/${encodeURIComponent(caseKey)}/confirm`, ReconciliationActionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST reject — a reconciliation.* verdict; member stays red, case closes. Step-up-gated. */
export function reconciliationReject(
  pariwarId: string,
  caseKey: string,
  body: ReconciliationRejectRequest,
): Promise<ReconciliationActionResponse> {
  return apiFetch(`${reconReviewBase(pariwarId)}/cases/${encodeURIComponent(caseKey)}/reject`, ReconciliationActionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST facilitate-recovery — audited action only, NO outcome event; case stays OPEN. Step-up-gated. */
export function reconciliationRecover(
  pariwarId: string,
  caseKey: string,
  body: ReconciliationRecoverRequest,
): Promise<ReconciliationActionResponse> {
  return apiFetch(`${reconReviewBase(pariwarId)}/cases/${encodeURIComponent(caseKey)}/recover`, ReconciliationActionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** POST review-and-reverse — walk a confirmed contribution back to held. Step-up-gated. */
export function reconciliationReverse(
  pariwarId: string,
  caseKey: string,
  body: ReconciliationReverseRequest,
): Promise<ReconciliationActionResponse> {
  return apiFetch(`${reconReviewBase(pariwarId)}/cases/${encodeURIComponent(caseKey)}/reverse`, ReconciliationActionResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Helpdesk operator call-to-ticket surface (Story 10.3) ─────────────────────
// Tenant-scoped under /p/:pariwarId/helpdesk. The operator (SM-1 C3 path) files a helpdesk ticket on
// a caller's behalf via the EXISTING 10.1 create route, now gated server-side by [adminSession, scope,
// requirePermissionHook(helpdesk.create @ dimension:'pariwar')]. Unlike the 6.3 claim intake this is
// NOT step-up-gated (helpdesk create is not freeze-firing / not in AR-24). The category picker reads
// the in-force routing policy so the UI is registry-driven (never hardcodes the v1 category set).

const helpdeskBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/helpdesk`;

/** POST the operator call-to-ticket create → the routed ticket (201). `created_via: 'helpline_call'`
 *  is forced by the TYPE (not just the caller's convention); `operator_attribution` is server-resolved
 *  (never sent). */
export function createHelplineTicket(
  pariwarId: string,
  body: Omit<CreateTicketRequest, 'created_via'> & { created_via: 'helpline_call' },
): Promise<HelpdeskTicket> {
  return apiFetch(`${helpdeskBase(pariwarId)}/tickets`, CreateTicketResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET the in-force routing-policy category set for the operator picker (registry-driven, AC5). */
export function getHelpdeskCategories(pariwarId: string): Promise<HelpdeskCategoryList> {
  return apiFetch(`${helpdeskBase(pariwarId)}/categories`, HelpdeskCategoryListResponse);
}

// ── Helpdesk responder console (Story 10.4) — the queue + detail + transitions ─────────────────────
// Gated server-side by [adminSession, scope, requirePermissionHook(helpdesk.respond @ pariwar)].

/** The responder queue filters (all optional). */
export interface HelpdeskQueueFilters {
  state?: string;
  routedToRole?: string;
  limit?: number;
  offset?: number;
}

/** GET the paginated responder queue (scope-respecting; derived SLA + severity). */
export function getHelpdeskQueue(pariwarId: string, filters: HelpdeskQueueFilters = {}): Promise<HelpdeskQueue> {
  const q = new URLSearchParams();
  if (filters.state) q.set('state', filters.state);
  if (filters.routedToRole) q.set('routed_to_role', filters.routedToRole);
  if (filters.limit !== undefined) q.set('limit', String(filters.limit));
  if (filters.offset !== undefined) q.set('offset', String(filters.offset));
  const qs = q.toString();
  return apiFetch(`${helpdeskBase(pariwarId)}/queue${qs ? `?${qs}` : ''}`, HelpdeskQueueResponse);
}

/** GET one ticket's admin detail (full row + thread + SLA/severity + cross-links). */
export function getHelpdeskTicket(pariwarId: string, ticketId: string): Promise<HelpdeskAdminTicketDetail> {
  return apiFetch(`${helpdeskBase(pariwarId)}/tickets/${encodeURIComponent(ticketId)}`, HelpdeskAdminTicketDetailResponse);
}

/** POST pick-up (open/reopened → in_progress). */
export function pickUpHelpdeskTicket(pariwarId: string, ticketId: string): Promise<HelpdeskAdminTicketDetail> {
  return apiFetch(`${helpdeskBase(pariwarId)}/tickets/${encodeURIComponent(ticketId)}/pick-up`, HelpdeskAdminTicketDetailResponse, {
    method: 'POST',
  });
}

/** POST a staff reply asking the member for info (→ awaiting_member; notifies the member). */
export function replyHelpdeskTicket(pariwarId: string, ticketId: string, message: string): Promise<HelpdeskAdminTicketDetail> {
  return apiFetch(`${helpdeskBase(pariwarId)}/tickets/${encodeURIComponent(ticketId)}/reply`, HelpdeskAdminTicketDetailResponse, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

/** POST a closing reply (→ resolved; notifies the member). */
export function resolveHelpdeskTicket(pariwarId: string, ticketId: string, message: string): Promise<HelpdeskAdminTicketDetail> {
  return apiFetch(`${helpdeskBase(pariwarId)}/tickets/${encodeURIComponent(ticketId)}/resolve`, HelpdeskAdminTicketDetailResponse, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

// ── News/Blog admin authoring surface (Story 10.5) ────────────────────────────
const newsBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/news`;

/** GET the Pariwar's News/Blog posts (newest-first, paginated, status-filterable). */
export function listNewsPosts(pariwarId: string, status?: string, limit = 50, offset = 0): Promise<NewsPostList> {
  const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (status) q.set('status', status);
  return apiFetch(`${newsBase(pariwarId)}?${q.toString()}`, NewsPostListResponse);
}

/** GET a single post. */
export function getNewsPost(pariwarId: string, postId: string): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}`, NewsPostResponse);
}

/** POST create a draft. */
export function createNewsDraft(pariwarId: string, body: NewsCreateDraftBody): Promise<NewsPost> {
  return apiFetch(newsBase(pariwarId), NewsPostResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** PATCH edit a draft (draft-only). */
export function updateNewsDraft(pariwarId: string, postId: string, patch: NewsUpdateDraftBody): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}`, NewsPostResponse, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** POST submit-for-review (draft → submitted; reviewer_id ≠ author). */
export function submitNewsPost(pariwarId: string, postId: string, reviewerId: string): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}/submit`, NewsPostResponse, {
    method: 'POST',
    body: JSON.stringify({ reviewer_id: reviewerId }),
  });
}

/** POST approve (submitted → approved; records the non-author tone-review sign-off). */
export function approveNewsPost(pariwarId: string, postId: string): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}/approve`, NewsPostResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/** POST schedule (approved → scheduled). */
export function scheduleNewsPost(pariwarId: string, postId: string, scheduledPublishAt: string): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}/schedule`, NewsPostResponse, {
    method: 'POST',
    body: JSON.stringify({ scheduled_publish_at: scheduledPublishAt }),
  });
}

/** POST publish immediately (approved → published). */
export function publishNewsPost(pariwarId: string, postId: string): Promise<NewsPost> {
  return apiFetch(`${newsBase(pariwarId)}/${encodeURIComponent(postId)}/publish`, NewsPostResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// ── Reports & Exports library (Story 10.7) ────────────────────────────────────
const reportsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/reports`;

/** POST request a report export (enqueues the async build; returns the handle + status). */
export function requestReport(pariwarId: string, body: ReportRequestBody): Promise<ReportRequestResult> {
  return apiFetch(reportsBase(pariwarId), ReportRequestResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** GET the actor's own export history, newest-first (review finding: backs a page-refresh-safe list). */
export function listReports(pariwarId: string): Promise<ReportExportList> {
  return apiFetch(reportsBase(pariwarId), ReportExportListResponse);
}

/** GET poll a report export's status (pending → ready|failed). */
export function getReportStatus(pariwarId: string, reportExportId: string): Promise<ReportStatus> {
  return apiFetch(
    `${reportsBase(pariwarId)}/${encodeURIComponent(reportExportId)}`,
    ReportStatusResponse,
  );
}

/**
 * GET download a ready report export (one-time, 24h, authenticated). Streams text/csv | application/json
 * — fetched as a Blob (NOT apiFetch, which parses JSON), then handed to the browser as a file download.
 * A non-2xx parses the same `{error:{code,message}}` envelope as `apiFetch` and throws `ApiError`
 * (review finding: a plain `Error` with only the HTTP status left the caller unable to distinguish a
 * transient `reports.not_ready` 409 from a permanent `reports.build_failed` 409).
 */
export async function downloadReport(
  pariwarId: string,
  reportExportId: string,
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch(
    `${reportsBase(pariwarId)}/${encodeURIComponent(reportExportId)}/download`,
    { credentials: 'include' },
  );
  if (!res.ok) {
    let code = `http.${res.status}`;
    let message = res.statusText || 'Download failed';
    try {
      const body = (await res.json()) as ErrorEnvelope;
      if (body.error?.code) code = body.error.code;
      if (body.error?.message) message = body.error.message;
    } catch {
      // Non-JSON error body (or an already-consumed stream) — keep the status-derived defaults.
    }
    throw new ApiError(res.status, code, message);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') ?? '';
  const match = /filename="?([^"]+)"?/.exec(cd);
  const filename = match?.[1] ?? `report-${reportExportId}`;
  return { blob, filename };
}

// ── Feature flags (Story 10.8) ────────────────────────────────────────────────
const featureFlagsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/feature-flags`;

/** Re-exported so the console can type its rows without importing @twt/contracts directly. */
export type { FeatureFlagEntry, FeatureFlagFlipBody, FeatureFlagVersions };

/**
 * GET the GLOBAL flag catalog — every registered flag resolved against the global tier.
 * Requires feature_flag.view (pariwar_admin+, any tenant, or super_admin).
 */
/**
 * ⚠ NO CALLER TODAY (Review Pass 4). Kept deliberately, not by accident: Story 10.8 Pass 1 loosened
 * `GET /api/v1/global/feature-flags` from `super_admin`-only to `pariwar_admin`+ specifically to
 * satisfy AC4/PRD's literal "flag inventory is visible to Pariwar Admin role and above", and no
 * admin surface renders the cross-tenant catalog yet. Re-trigger: the story that adds a global
 * catalog view. If that story never comes, delete this rather than leaving it to rot.
 */
export function listGlobalFeatureFlags(): Promise<FeatureFlagInventory> {
  return apiFetch('/api/v1/global/feature-flags', FeatureFlagInventoryResponse);
}

/**
 * POST the GLOBAL flip — publishes a cross-tenant version (`pariwar_id: null`) governing every
 * Pariwar at once. `super_admin`-only. No console currently calls this (the shipped admin surface
 * is Pariwar-scoped); it exists so the route is a real, consumable seam rather than a dead endpoint.
 */
export function flipGlobalFeatureFlag(
  flagKey: string,
  body: FeatureFlagFlipBody,
): Promise<FeatureFlagFlipResult> {
  return apiFetch(
    `/api/v1/global/feature-flags/${encodeURIComponent(flagKey)}/versions`,
    FeatureFlagFlipResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

/**
 * GET this Pariwar's EFFECTIVE flag inventory — override ≻ global ≻ code default per flag, each
 * entry carrying `source` provenance. COMPLETE by construction: the server iterates the code
 * registry, so a never-flipped flag still appears ("no secret flags", prd.md:892).
 */
export function listPariwarFeatureFlags(pariwarId: string): Promise<FeatureFlagInventory> {
  return apiFetch(featureFlagsBase(pariwarId), FeatureFlagInventoryResponse);
}

/** GET a flag's persisted version history, newest-first (version 1 is code data and is never listed). */
export function listFeatureFlagVersions(
  pariwarId: string,
  flagKey: string,
): Promise<FeatureFlagVersions> {
  return apiFetch(
    `${featureFlagsBase(pariwarId)}/${encodeURIComponent(flagKey)}/versions`,
    FeatureFlagVersionsResponse,
  );
}

/**
 * POST the FLIP — creates a new immutable version row + the §1.5 hash-chain audit line.
 * Requires feature_flag.flip (narrower than feature_flag.view by design). 409 when a concurrent
 * flip won the race — the caller must re-read and decide again, not blind-retry.
 */
export function flipFeatureFlag(
  pariwarId: string,
  flagKey: string,
  body: FeatureFlagFlipBody,
  /**
   * Idempotency key for the flip (Review Pass 4). The server's `(pariwar_id, flag_key, version)`
   * unique constraint only catches a CONCURRENT double-flip; a SEQUENTIAL replay — a request the
   * client timed out on and retried, or a proxy retry — simply claims the next version and produces
   * two identical versions with two audit lines, misrepresenting one operator decision as two. The
   * console is this route's only caller, so if it does not send a key, nothing does.
   * Follows the `scheduleGroundInspection` precedent above.
   */
  idempotencyKey: string,
): Promise<FeatureFlagFlipResult> {
  return apiFetch(
    `${featureFlagsBase(pariwarId)}/${encodeURIComponent(flagKey)}/versions`,
    FeatureFlagFlipResponse,
    { method: 'POST', headers: { 'idempotency-key': idempotencyKey }, body: JSON.stringify(body) },
  );
}

// ── Banner/Popup admin authoring surface (Story 10.9) ─────────────────────────
const bannersBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/banners`;

/**
 * GET the Pariwar's banners (newest-first, paginated, filterable by the DERIVED display state).
 * `displayState` is one of `draft | scheduled | live | expired | retracted` — a derivation over the
 * stored status plus the window against the SERVER's clock, never a stored column.
 */
export function listBanners(
  pariwarId: string,
  displayState?: string,
  limit = 50,
  offset = 0,
): Promise<BannerList> {
  const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (displayState) q.set('display_state', displayState);
  return apiFetch(`${bannersBase(pariwarId)}?${q.toString()}`, BannerListResponse);
}

/** GET a single banner. */
export function getBanner(pariwarId: string, bannerId: string): Promise<Banner> {
  return apiFetch(`${bannersBase(pariwarId)}/${encodeURIComponent(bannerId)}`, BannerResponse);
}

/** POST create a draft. */
export function createBanner(pariwarId: string, body: CreateBannerBody): Promise<Banner> {
  return apiFetch(bannersBase(pariwarId), BannerResponse, { method: 'POST', body: JSON.stringify(body) });
}

/**
 * PATCH the ONE unified edit. The SERVER's content hash decides whether this was a copy REVISION: on
 * a published banner a copy change requires a fresh non-author tone-review sign-off (409 without
 * one) and bumps `revision`, re-surfacing the banner for every member who had dismissed it. There is
 * deliberately no client-side "this is a copy change" flag to send.
 */
export function updateBanner(pariwarId: string, bannerId: string, patch: UpdateBannerBody): Promise<Banner> {
  return apiFetch(`${bannersBase(pariwarId)}/${encodeURIComponent(bannerId)}`, BannerResponse, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** POST publish (draft → published). Tone-gated: the banner's own author cannot publish it. */
export function publishBanner(pariwarId: string, bannerId: string): Promise<Banner> {
  return apiFetch(`${bannersBase(pariwarId)}/${encodeURIComponent(bannerId)}/publish`, BannerResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

/** POST retract (draft → retracted as a discard, or published → retracted). Terminal. */
export function retractBanner(pariwarId: string, bannerId: string): Promise<Banner> {
  return apiFetch(`${bannersBase(pariwarId)}/${encodeURIComponent(bannerId)}/retract`, BannerResponse, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// ── Trustee-Lite list + signals (Story 10.11) ──────────────────────────────────────────────────────
// One read-only GET aggregating six trustee-attention sources. Gated server-side by
// [adminSession, scope] plus a PER-SECTION grant check in the handler — deliberately NOT a single
// route-level permission hook, because the six sections carry six different keys.

/**
 * GET the trustee worklist. ⚠ Sections the caller cannot act on are ABSENT from the response, not
 * present-and-empty — so consumers MUST distinguish `data.r9_voting === undefined` ("not permitted")
 * from `data.r9_voting.length === 0` ("nothing there"). A 403 means the caller holds none of the six
 * section keys.
 */
export function getTrusteeLite(pariwarId: string): Promise<TrusteeLite> {
  return apiFetch(`/api/v1/p/${encodeURIComponent(pariwarId)}/admin/trustee-lite`, TrusteeLiteResponse);
}

// ── Custom fields (Story 10.12) ───────────────────────────────────────────────
const customFieldsBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/custom-fields`;

/** Re-exported so the console can type its rows without importing @twt/contracts directly. */
export type {
  CustomFieldDefinitions,
  CustomFieldVersion,
  CustomFieldDefinitionBody,
  PublishCustomFieldBody,
  PublishCustomFieldResult,
  MemberCustomFields,
  SetMemberCustomFieldsBody,
};

/**
 * GET the Pariwar's custom-field definitions — the IN-FORCE set and the full version history, in one
 * call. Requires `pariwar.view_custom_fields` (pariwar_admin or auditor).
 *
 * Both lists come from one read deliberately: the console renders in-force definitions as the working
 * list and history as provenance, and two calls could be served at different instants — so a field
 * could show as retired in one panel and live in the other.
 */
export function listCustomFieldDefinitions(pariwarId: string): Promise<CustomFieldDefinitions> {
  return apiFetch(`${customFieldsBase(pariwarId)}/definitions`, CustomFieldDefinitionsResponse);
}

/**
 * POST a definition version — PUBLISH, or RETIRE when `body.retired_at` is set.
 *
 * ⚠ ONE ENDPOINT FOR BOTH. Retirement IS a version: it republishes the current in-force body with
 * `retired_at` set, so the retired version's shape stays byte-identical to the shape its stored
 * values were written under. A separate retire call would be a second write path for the server's
 * governance fence to be forgotten on.
 *
 * Requires the NARROWER `pariwar.manage_custom_fields`. Rejections an operator can hit here are
 * governance refusals, not typos — see `describePublishError` in the console.
 */
export function publishCustomFieldDefinition(
  pariwarId: string,
  hostEntity: string,
  fieldKey: string,
  body: PublishCustomFieldBody,
  /**
   * Idempotency key. The server's `(pariwar_id, host_entity, field_key, version)` unique constraint
   * only catches a CONCURRENT double-publish; a SEQUENTIAL replay — a request the client timed out
   * on, a double-clicked button — simply claims the next version and records two operator decisions
   * where there was one. On an append-only registry whose whole purpose is provenance, that is a
   * correctness problem. The console is this route's only caller, so if it does not send a key,
   * nothing does. Follows the `flipFeatureFlag` precedent.
   */
  idempotencyKey: string,
): Promise<PublishCustomFieldResult> {
  return apiFetch(
    `${customFieldsBase(pariwarId)}/definitions/${encodeURIComponent(hostEntity)}/${encodeURIComponent(fieldKey)}/versions`,
    PublishCustomFieldDefinitionResponse,
    { method: 'POST', headers: { 'idempotency-key': idempotencyKey }, body: JSON.stringify(body) },
  );
}

/**
 * GET a member's stored custom-field envelope. Requires `pariwar.view_custom_fields`.
 *
 * ⚠ NO CALLER TODAY, and kept deliberately rather than by accident: v1 ships no member-facing form
 * renderer (the UX spec has no form-builder grammar — a gated deferral + ESCALATION 5), and the admin
 * console authors DEFINITIONS, not per-member values. The route exists so the value surface is a
 * real, consumable seam rather than a dead endpoint. Re-trigger: the story that adds a value-editing
 * surface. If that story never comes, delete this rather than leaving it to rot.
 */
export function getMemberCustomFields(pariwarId: string, memberId: string): Promise<MemberCustomFields> {
  return apiFetch(
    `${customFieldsBase(pariwarId)}/members/${encodeURIComponent(memberId)}/values`,
    MemberCustomFieldsResponse,
  );
}

/**
 * PUT a member's custom-field values — a WHOLE-SET REPLACE, not a patch.
 *
 * Unknown keys are REJECTED by the server, never dropped: silently ignoring one would turn a client
 * bug into invisible data loss and a retired field into a value that vanishes untold.
 *
 * Same "no caller today" disposition as `getMemberCustomFields` above.
 */
export function setMemberCustomFields(
  pariwarId: string,
  memberId: string,
  body: SetMemberCustomFieldsBody,
  idempotencyKey: string,
): Promise<MemberCustomFields> {
  return apiFetch(
    `${customFieldsBase(pariwarId)}/members/${encodeURIComponent(memberId)}/values`,
    MemberCustomFieldsResponse,
    { method: 'PUT', headers: { 'idempotency-key': idempotencyKey }, body: JSON.stringify(body) },
  );
}


// ── Story 10.22 — the Niyamavali §8.8 moderation APPEAL (Decision `2026-08-15-121`) ────────────
//
// The Trustee Panel's adjudication surface. Every route below is gated server-side by
//   [adminSession, scope, requirePermissionHook('member.decide_moderation_appeal', {dimension:'pariwar'})]
// and the DECIDE route additionally by requireStepUp(MODERATION_APPEAL_STEP_UP_CONTEXT).
//
// ⛔ THE OTP SIDE MUST USE THE SAME IMPORTED CONSTANT — `requireStepUp` compares a BARE STRING by
// equality with no allow-list, so a literal typed here would elevate the session under a context that
// can NEVER satisfy the gate: a permanently broken action with nothing naming the cause (10.21's
// recorded footgun). `requestModerationAppealStepUp` exists so no caller is tempted to pass a literal.
//
// ⭐ HOLDING THE KEY IS NOT SUFFICIENT. §8.8 requires the appeal be heard by a Panel member who took
// no part in the act appealed against, and that exclusion is enforced SERVER-SIDE, inside the scope
// transaction, before any write — as a 409 `member_moderation.appeal_adjudicator_excluded`.
// ⛔ It is NOT a 403: the actor holds the key and may determine other appeals.

const moderationAppealBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/moderation/appeals`;

/** Request the step-up OTP for the appeal context. ⛔ Always via this helper, never a literal. */
export function requestModerationAppealStepUp(): Promise<StepUpRequestResult> {
  return requestStepUp(MODERATION_APPEAL_STEP_UP_CONTEXT);
}

/**
 * The OPEN appeal queue for this Pariwar, oldest filing first.
 *
 * ⚠ This read is the reason the Panel can find a filed appeal at all: `trustee_panel` holds no
 * helpdesk capability and helpdesk routing is advisory and inert, so no operator queue ever surfaces
 * one. ⛔ Carries no Tier-1 text.
 */
export function listModerationAppeals(
  pariwarId: string,
  limit = 50,
): Promise<z.output<typeof ModerationAppealsListResponse>> {
  return apiFetch(`${moderationAppealBase(pariwarId)}?limit=${limit}`, ModerationAppealsListResponse);
}

/**
 * ONE appeal with both Tier-1 fields decrypted — the only surface that carries either.
 * `grounds` / `reasoned_outcome` are null on a corrupt or rotated envelope; a key-service outage
 * answers 503 instead, so an unreachable KMS never reads as a member who appealed and said nothing.
 */
export function getModerationAppeal(
  pariwarId: string,
  appealId: string,
): Promise<z.output<typeof ModerationAppealDetailResponse>> {
  return apiFetch(
    `${moderationAppealBase(pariwarId)}/${encodeURIComponent(appealId)}`,
    ModerationAppealDetailResponse,
  );
}

/**
 * DETERMINE an appeal — `upheld` or `allowed`, and nothing else.
 *
 * ⛔ AN `allowed` OUTCOME DOES NOT RESTORE THE MEMBER. §8.8 makes it DIRECT a restore; the restore is
 * a subsequent, separately-attributed act through the moderation write path, with its own reason
 * code, its own Decision Note and the Panel-exclusive `member.restore_terminated` check. The
 * `directs_restore` flag on the response is a prompt for that next step, never a report of it.
 *
 * A 403 `auth.step_up_required` is the elevation SIGNAL; a 409
 * `member_moderation.appeal_adjudicator_excluded` means THIS actor took part in the act under appeal.
 */
export function decideModerationAppeal(
  pariwarId: string,
  appealId: string,
  body: DecideModerationAppealRequest,
): Promise<z.output<typeof ModerationAppealDecidedResponse>> {
  return apiFetch(
    `${moderationAppealBase(pariwarId)}/${encodeURIComponent(appealId)}/decide`,
    ModerationAppealDecidedResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

// ── Story 11b.4 — the family memorial's REVIEW (the Trustee Panel) ──────────────────────────────────────────────────
// Every route is gated server-side by `[adminSession, scope, requirePermissionHook('memorial.review', {dimension:
// 'pariwar'})]` — the client never decides who may review. A Pariwar the staff user holds ⛔ grant in answers the scope
// middleware's 404 first; a grant without the key answers 403 (the page renders its own "no access"). Every refusal inside
// a held Pariwar is ONE neutral `404 memorial_review.not_found` (Trap 8). ⛔ There is ⛔ no edit call: a decision carries
// an act, offsets into the verbatim text and reasons — ⛔ never the family's words.

const memorialReviewBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/memorial-reviews`;

/** The queue's page size — the "Load more" step reads it too, so the two cannot drift apart. */
export const MEMORIAL_REVIEW_PAGE_SIZE = 50;

/**
 * The review queue — chain heads; `pending` oldest first, `decided` (decided or withdrawn heads) NEWEST first. One page of
 * `limit` rows from `offset`; the response's `hasMore` says whether another page exists. The list carries no body.
 */
export function listMemorialReviews(
  pariwarId: string,
  view: 'pending' | 'decided' = 'pending',
  limit = MEMORIAL_REVIEW_PAGE_SIZE,
  offset = 0,
): Promise<z.output<typeof MemorialReviewListResponse>> {
  return apiFetch(
    `${memorialReviewBase(pariwarId)}?view=${view}&limit=${limit}&offset=${offset}`,
    MemorialReviewListResponse,
  );
}

/** ONE version and its whole chain (the history view) — the words verbatim, decisions, notes, withdrawals. */
export function getMemorialReview(
  pariwarId: string,
  submissionId: string,
): Promise<z.output<typeof MemorialReviewDetailResponse>> {
  return apiFetch(`${memorialReviewBase(pariwarId)}/${encodeURIComponent(submissionId)}`, MemorialReviewDetailResponse);
}

/** The Trust's ONE decision on a version (MA6). A `400 memorial_review.invalid_omissions` names the problem in `details`. */
export function decideMemorialReview(
  pariwarId: string,
  submissionId: string,
  body: MemorialReviewDecisionInput,
): Promise<z.output<typeof MemorialReviewDecisionResponse>> {
  return apiFetch(
    `${memorialReviewBase(pariwarId)}/${encodeURIComponent(submissionId)}/decision`,
    MemorialReviewDecisionResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

/** The Trust withdraws its own approval (MA16) — one of the four reasons; ⛔ never a family's request. */
export function withdrawMemorialApproval(
  pariwarId: string,
  submissionId: string,
  body: MemorialWithdrawApprovalInput,
): Promise<z.output<typeof MemorialWithdrawApprovalResponse>> {
  return apiFetch(
    `${memorialReviewBase(pariwarId)}/${encodeURIComponent(submissionId)}/withdraw-approval`,
    MemorialWithdrawApprovalResponse,
    { method: 'POST', body: JSON.stringify(body) },
  );
}

// ── Story 11b.4a — the helpline's TAKE-DOWN of a family memorial at the nominee's request ──────────────────────────────
// Every route is gated server-side by `[adminSession, scope, requirePermissionHook('memorial.takedown', {dimension:
// 'pariwar'})]` (`helpline_operator` + derived `super_admin`) — the client never decides who may take a memorial down; a 403
// renders the page's own "no access". The OUTCOME route additionally requires the admin step-up `memorial_takedown` for
// `{ outcome: 'taken_down' }` ONLY.
// ⛔ NEVER a retyped literal on the OTP side — it uses the SAME imported constant (`MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT`) — `requireStepUp` compares a BARE
// STRING with no allow-list, so a literal typed here would elevate the session under a context that can ⛔ never satisfy the gate
// (10.21's recorded footgun). `requestMemorialTakedownStepUp` exists so no caller is tempted to pass a literal.

const memorialTakedownBase = (pariwarId: string): string =>
  `/api/v1/p/${encodeURIComponent(pariwarId)}/memorial-takedowns`;

/** Request the step-up OTP for the take-down context. ⛔ Never a literal — always via this helper. */
export function requestMemorialTakedownStepUp(): Promise<StepUpRequestResult> {
  return requestStepUp(MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT);
}

/** MP12 — a deceased member's drives that carry a memorial on the page (`[]` for none, or an erased member). */
export function listMemberMemorialTakedownDrives(
  pariwarId: string,
  memberId: string,
): Promise<z.output<typeof MemorialTakedownMemberDrivesResponse>> {
  return apiFetch(
    `${memorialTakedownBase(pariwarId)}/members/${encodeURIComponent(memberId)}/drives`,
    MemorialTakedownMemberDrivesResponse,
  );
}

/** The drive view — the words as the page shows them, the photo, the nominee to call back, the requests. Audited. */
export function getMemorialTakedownDrive(
  pariwarId: string,
  poolId: string,
): Promise<z.output<typeof MemorialTakedownDriveResponse>> {
  return apiFetch(`${memorialTakedownBase(pariwarId)}/drives/${encodeURIComponent(poolId)}`, MemorialTakedownDriveResponse);
}

/** The OPEN requests, oldest first, each with `overdue`. */
export function listOpenMemorialTakedownRequests(
  pariwarId: string,
): Promise<z.output<typeof MemorialTakedownOpenRequestsResponse>> {
  return apiFetch(`${memorialTakedownBase(pariwarId)}/requests?open=true`, MemorialTakedownOpenRequestsResponse);
}

/** Record the nominee's request after the call-back (`calledBack: true`). `Idempotency-Key`: one per user-initiated attempt. */
export function recordMemorialTakedownRequest(
  pariwarId: string,
  poolId: string,
  body: MemorialTakedownRequestInput,
  idempotencyKey: string,
): Promise<z.output<typeof MemorialTakedownRequestResponse>> {
  return apiFetch(`${memorialTakedownBase(pariwarId)}/drives/${encodeURIComponent(poolId)}/requests`, MemorialTakedownRequestResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** Decide a request: `taken_down` (step-up), `kept`, `superseded`. A 403 `auth.step_up_required` is the elevation SIGNAL. */
export function decideMemorialTakedown(
  pariwarId: string,
  requestId: string,
  body: MemorialTakedownOutcomeInput,
  idempotencyKey: string,
): Promise<z.output<typeof MemorialTakedownOutcomeResponse>> {
  return apiFetch(
    `${memorialTakedownBase(pariwarId)}/requests/${encodeURIComponent(requestId)}/outcome`,
    MemorialTakedownOutcomeResponse,
    { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(body) },
  );
}

// ── Story 11b.5b — a named relative's own name removed from the memorial's family list (KR2 / KR4) ──────────────────────
// Same guards as the take-down routes, PLUS the admin step-up under its OWN context (`MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT`,
// imported — ⛔ never a literal): a take-down's OTP window does ⛔ not open a removal, nor the reverse. ⚠ Every identifier here is
// spelt `…TakedownKinship…`: this file sits outside the kinship purpose pin's `ALLOWED` list, and the pin's stems would match the
// other spellings (packages/domain/tests/memorial/kinship-purpose-pin.test.ts — ⛔ never quote a stem in this file).

/** Request the step-up OTP for the kinship-removal context. ⛔ Never a literal — always via this helper. */
export function requestMemorialTakedownKinshipRemovalStepUp(): Promise<StepUpRequestResult> {
  return requestStepUp(MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT);
}

/** Remove ONE entry of the shown family list at that person's own request. A 403 `auth.step_up_required` is the elevation SIGNAL. */
export function removeMemorialTakedownKinshipEntry(
  pariwarId: string,
  poolId: string,
  body: MemorialTakedownKinshipRemovalInput,
  idempotencyKey: string,
): Promise<z.output<typeof MemorialTakedownKinshipRemovalResponse>> {
  return apiFetch(
    `${memorialTakedownBase(pariwarId)}/drives/${encodeURIComponent(poolId)}/kinship-removals`,
    MemorialTakedownKinshipRemovalResponse,
    { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify(body) },
  );
}

// ── Survey/Poll admin authoring + results surface (Story 10.15) ───────────────
const surveysBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/surveys`;

/**
 * The default/shared survey list page size — also what `SurveysPage`'s Previous button steps by,
 * so the two can never silently drift apart (code review of 10-15-survey-poll, 2026-08-17: they
 * were previously two independent magic-number `50`s with nothing tying them together).
 */
export const SURVEY_LIST_PAGE_SIZE = 50;

/**
 * GET the Pariwar's surveys (newest-first, paginated, filterable by the DERIVED display state).
 * `displayState` is one of `draft | waiting | scheduled | open | expired | closed` — a derivation over the
 * stored status plus the window against the SERVER's clock, never a stored column.
 */
export function listSurveys(
  pariwarId: string,
  // [Review][Patch] — code review of 10-15-survey-poll (2026-08-17): was plain `string`, so a typo'd
  // filter value would compile and silently produce an empty/wrong-filtered result.
  displayState?: SurveyDisplayState,
  limit = SURVEY_LIST_PAGE_SIZE,
  offset = 0,
): Promise<SurveyList> {
  const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (displayState) q.set('display_state', displayState);
  return apiFetch(`${surveysBase(pariwarId)}?${q.toString()}`, SurveyListResponse);
}

/** GET a single survey, and what this reader may do. */
export function getSurvey(pariwarId: string, surveyId: string): Promise<SurveyDetail> {
  return apiFetch(`${surveysBase(pariwarId)}/${encodeURIComponent(surveyId)}`, SurveyDetailResponse);
}

/** POST create a draft. */
export function createSurvey(pariwarId: string, body: CreateSurveyBody): Promise<Survey> {
  return apiFetch(surveysBase(pariwarId), SurveyResponse, { method: 'POST', body: JSON.stringify(body) });
}

/** PATCH edit a DRAFT. A poll that waits, is approved or is closed is refused (Story 7.22). */
export function updateSurvey(pariwarId: string, surveyId: string, patch: UpdateSurveyBody): Promise<Survey> {
  return apiFetch(`${surveysBase(pariwarId)}/${encodeURIComponent(surveyId)}`, SurveyResponse, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

/** What can be done to a poll, or to the decision after it (Story 7.22). The writer's three first, then a trustee's. */
export type SurveyAct =
  | { readonly act: 'send' | 'take-back' | 'close' }
  | { readonly act: 'approve'; readonly body: { submission: number } }
  | { readonly act: 'send-back'; readonly body: { submission: number; note: string } }
  | { readonly act: 'stop'; readonly body: { note: string } }
  | { readonly act: 'decisions'; readonly body: EnterSurveyDecisionBody }
  | { readonly act: 'approve-decision' | 'withdraw-decision'; readonly decisionId: string };

/** POST one act; the answer is the poll after it. ⚠ The empty JSON body is deliberate: `apiFetch` says "JSON", and the server refuses an empty one. */
export function actOnSurvey(pariwarId: string, surveyId: string, act: SurveyAct): Promise<Survey> {
  const tail = 'decisionId' in act ? `decisions/${encodeURIComponent(act.decisionId)}/${act.act === 'approve-decision' ? 'approve' : 'withdraw'}` : act.act;
  return apiFetch(`${surveysBase(pariwarId)}/${encodeURIComponent(surveyId)}/${tail}`, SurveyResponse, {
    method: 'POST',
    body: JSON.stringify('body' in act ? act.body : {}),
  });
}

/** GET what waits for this trustee, over their Pariwars (the lines on every console page; actor-scoped). */
export function getSurveysWaiting(): Promise<SurveysWaiting> {
  return apiFetch(`/api/v1/admin/surveys/waiting?limit=${String(SURVEYS_WAITING_MAX)}`, SurveysWaitingResponse);
}

/**
 * GET the aggregate results — COUNTS ONLY. ⛔ No field in this response can carry a member
 * identifier; there is no "who answered" endpoint anywhere in this surface.
 */
export function getSurveyAggregate(pariwarId: string, surveyId: string): Promise<SurveyAggregate> {
  return apiFetch(`${surveysBase(pariwarId)}/${encodeURIComponent(surveyId)}/aggregate`, SurveyAggregateResponse);
}

/**
 * GET one question's free-text answers, UNATTRIBUTED — `{answer_text, submitted_at}` and nothing
 * else. Reading this writes a `survey.responses_viewed` audit line server-side (carrying the
 * survey id and the audited question, ⛔ never the content and — code review of 10-15-survey-poll,
 * 2026-08-17 — never a count either: the audit payload field is a one-way hash, so a count folded
 * into it would not be later recoverable), because it is the one admin read that sees
 * member-authored personal data.
 */
export function listSurveyFreeText(
  pariwarId: string,
  surveyId: string,
  questionId: string,
  limit = SURVEY_LIST_PAGE_SIZE,
  offset = 0,
): Promise<SurveyFreeTextList> {
  const q = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  return apiFetch(
    `${surveysBase(pariwarId)}/${encodeURIComponent(surveyId)}/questions/${encodeURIComponent(questionId)}/free-text?${q.toString()}`,
    SurveyFreeTextListResponse,
  );
}

// ── The Super Admin's WARNING-REASON LIST (Story 6.23a, NW17) ─────────────────────────────────────────────────
// `approval_warning_reason.manage` (super_admin ONLY) — the server's chain is the boundary. Both writes are
// step-up-gated ('approval_warning_reason_manage'): a 403 `auth.step_up_required` is the signal to elevate.
// ⛔ There is ⛔ no edit and ⛔ no delete call — a reason is never edited or deleted.

const reasonsBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/approval-warning-reasons`;

export function getApprovalWarningReasons(pariwarId: string) {
  return apiFetch(reasonsBase(pariwarId), ApprovalWarningReasonListResponse);
}

export function addApprovalWarningReason(pariwarId: string, body: ApprovalWarningReasonWritePayload) {
  return apiFetch(reasonsBase(pariwarId), ApprovalWarningReasonWriteResponse, { method: 'POST', body: JSON.stringify(body) });
}

export function replaceApprovalWarningReason(pariwarId: string, reasonId: string, body: ApprovalWarningReasonWritePayload) {
  return apiFetch(`${reasonsBase(pariwarId)}/${encodeURIComponent(reasonId)}/replace`, ApprovalWarningReasonWriteResponse, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── Story 6.36c — the workplace LIST, the *"isn't listed"* QUEUE and the people-who-know-me CAMPAIGNS ──────────────────
// The list: GET `workplace.manage` OR `workplace.review`; every write `workplace.manage` + step-up ('workplace_manage').
// The queue: `workplace.review`; suggest / close + step-up ('workplace_review'). A suggestion decides ⛔ nothing — only
// the MEMBER's "Yes" writes a posting. The campaigns: `known_people.run_campaign`, ⛔ step-up (they send nothing).

const workplacesBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/workplaces`;
const workplaceRequestsBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/workplace-requests`;
const campaignsBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/known-people-campaigns`;

/**
 * Every 6.36c WRITE is bounded (code review round 2): the pages lock every write control while ANY of their writes is in
 * flight (`useWorkplaceWriting`), and `fetch` has ⛔ timeout of its own — a write that never settled locked the Pariwar's
 * controls until a reload. The abort rejects the mutation (a `TimeoutError`, ⛔ an `ApiError` ⇒ "could not be saved"),
 * which releases the lock. A timed-out write MAY still have landed: the page's `onSettled` refetch shows what did.
 */
export const WORKPLACE_WRITE_TIMEOUT_MS = 30_000;
const boundedWrite = (init: RequestInit): RequestInit => ({ ...init, signal: AbortSignal.timeout(WORKPLACE_WRITE_TIMEOUT_MS) });

/** Only the set fields reach the query string (an empty filter is ⛔ a filter). */
function queryOf(q: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') params.set(k, String(v));
  const s = params.toString();
  return s === '' ? '' : `?${s}`;
}

export function getAdminWorkplaces(pariwarId: string, q: AdminWorkplacesQuery = {}) {
  return apiFetch(`${workplacesBase(pariwarId)}${queryOf({ ...q })}`, AdminWorkplacesResponse);
}

export function addAdminWorkplace(pariwarId: string, body: AdminWorkplaceAddRequest) {
  return apiFetch(workplacesBase(pariwarId), AdminWorkplaceWriteResponse, boundedWrite({ method: 'POST', body: JSON.stringify(body) }));
}

export function renameAdminWorkplace(pariwarId: string, workplaceId: string, name: string) {
  return apiFetch(
    `${workplacesBase(pariwarId)}/${encodeURIComponent(workplaceId)}/rename`,
    AdminWorkplaceWriteResponse,
    boundedWrite({ method: 'POST', body: JSON.stringify({ name }) }),
  );
}

/**
 * Delist or relist a STAFF row (an imported row is the import's — 422 `workplace.import_managed`).
 * ⛔ Never a bodyless POST (code review round 2, HIGH): `apiFetch` always sends `content-type: application/json`, and
 * Fastify's JSON parser refuses an EMPTY body with that header (`FST_ERR_CTP_EMPTY_JSON_BODY`, a 400) before any hook
 * runs — so this, close and end sent a 400 on every click. `'{}'`, as every other bodyless admin POST in this file.
 */
export function setAdminWorkplaceListed(pariwarId: string, workplaceId: string, action: 'delist' | 'relist') {
  return apiFetch(
    `${workplacesBase(pariwarId)}/${encodeURIComponent(workplaceId)}/${action}`,
    AdminWorkplaceWriteResponse,
    boundedWrite({ method: 'POST', body: JSON.stringify({}) }),
  );
}

export function getWorkplaceRequests(pariwarId: string, q: { state?: 'pending' | 'suggested'; district?: string; cursor?: string } = {}) {
  return apiFetch(`${workplaceRequestsBase(pariwarId)}${queryOf(q)}`, WorkplaceRequestQueueResponse);
}

export function suggestWorkplaceForRequest(pariwarId: string, requestId: string, workplaceId: string) {
  return apiFetch(
    `${workplaceRequestsBase(pariwarId)}/${encodeURIComponent(requestId)}/suggest`,
    WorkplaceRequestWriteResponse,
    boundedWrite({ method: 'POST', body: JSON.stringify({ workplaceId }) }),
  );
}

/** ⛔ Never bodyless — `'{}'` (code review round 2; see `setAdminWorkplaceListed`). */
export function closeWorkplaceRequest(pariwarId: string, requestId: string) {
  return apiFetch(
    `${workplaceRequestsBase(pariwarId)}/${encodeURIComponent(requestId)}/close`,
    WorkplaceRequestWriteResponse,
    boundedWrite({ method: 'POST', body: JSON.stringify({}) }),
  );
}

export function getKnownPeopleCampaigns(pariwarId: string, q: { cursor?: string } = {}) {
  return apiFetch(`${campaignsBase(pariwarId)}${queryOf(q)}`, KnownPeopleCampaignListResponse);
}

export function startKnownPeopleCampaign(pariwarId: string, body: { startsOn: string; endsOn: string }) {
  return apiFetch(campaignsBase(pariwarId), KnownPeopleCampaignWriteResponse, boundedWrite({ method: 'POST', body: JSON.stringify(body) }));
}

/** ⛔ Never bodyless — `'{}'` (code review round 2; see `setAdminWorkplaceListed`). */
export function endKnownPeopleCampaign(pariwarId: string, campaignId: string) {
  return apiFetch(
    `${campaignsBase(pariwarId)}/${encodeURIComponent(campaignId)}/end`,
    KnownPeopleCampaignWriteResponse,
    boundedWrite({ method: 'POST', body: JSON.stringify({}) }),
  );
}

// ── Story 6.27a (PM12) — the helpline records the answers of a neighbour who phones ───────────────────────────────────

const helplinePeerBase = (pariwarId: string) => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/claims/helpline`;

/** The caller's OPEN, TEXTED requests — each with ONLY that neighbour's answers (6.3's chain + step-up). */
export function getHelplinePeerRequests(pariwarId: string, memberId: string) {
  return apiFetch(`${helplinePeerBase(pariwarId)}/members/${encodeURIComponent(memberId)}/peer-requests?limit=5`, HelplinePeerRequestListResponse);
}

/**
 * Record ONE answer the neighbour gives on the phone — under the CALLER's path (second-pass review S12: bound, a ping of
 * another neighbour is a 404) with the editor's Idempotency-Key (S18 — a retry reuses it).
 */
export function saveHelplinePeerAnswer(
  pariwarId: string,
  memberId: string,
  pingId: string,
  questionKey: string,
  value: PeerRequestAnswerValue,
  idempotencyKey: string,
  /** Story 6.33 (R7) — the version the card RENDERED; a changed version answers 409 `…questionnaire_version_stale`. */
  questionnaireVersionId?: string,
) {
  return apiFetch(
    `${helplinePeerBase(pariwarId)}/members/${encodeURIComponent(memberId)}/peer-requests/${encodeURIComponent(pingId)}/answers/${encodeURIComponent(questionKey)}`,
    PeerRequestSaveAnswerResponse,
    {
      method: 'PUT',
      body: JSON.stringify(questionnaireVersionId === undefined ? { value } : { value, questionnaireVersionId }),
      headers: { 'Idempotency-Key': idempotencyKey },
    },
  );
}

/** Submit — locks the reply for the app too. A retry reuses its Idempotency-Key (a lost response ⇒ 200, ⛔ "already sent"). */
export function submitHelplinePeerReply(pariwarId: string, memberId: string, pingId: string, idempotencyKey: string) {
  return apiFetch(
    `${helplinePeerBase(pariwarId)}/members/${encodeURIComponent(memberId)}/peer-requests/${encodeURIComponent(pingId)}/submit`,
    PeerRequestSubmitResponse,
    { method: 'POST', body: JSON.stringify({}), headers: { 'Idempotency-Key': idempotencyKey } },
  );
}

// ── Story 6.33 (`2026-10-10-304` Q7 / Q8; `2026-10-30-421`) — the questionnaire CHAIN ──────────────────────────────────
// Tenant routes under `/p/:pariwarId/questionnaire-versions` (gated by `questionnaire.propose` / `.approve` — the server is
// the boundary); the Super Admin's under `/global/questionnaire-versions` (`questionnaire.publish` + a fresh step-up on every
// act). Every write carries a fresh Idempotency-Key per user action.

const qvTenant = (pariwarId: string) => `/api/v1/p/${encodeURIComponent(pariwarId)}/questionnaire-versions`;
const QV_GLOBAL = '/api/v1/global/questionnaire-versions';
const qvPost = <T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, body: unknown, idempotencyKey: string): Promise<T> =>
  apiFetch(path, schema, { method: 'POST', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey } });

export function getQuestionnaireVersions(pariwarId: string) {
  return apiFetch(qvTenant(pariwarId), QuestionnaireVersionListResponse);
}
export function getQuestionnaireVersionDetail(pariwarId: string, versionId: string) {
  return apiFetch(`${qvTenant(pariwarId)}/${encodeURIComponent(versionId)}`, QuestionnaireVersionDetailResponse);
}
export function proposeQuestionnaireVersion(pariwarId: string, body: QuestionnaireProposeRequest, idempotencyKey: string) {
  return qvPost(qvTenant(pariwarId), QuestionnaireStepResponse, body, idempotencyKey);
}
export function approveQuestionnaireVersion(pariwarId: string, versionId: string, body: QuestionnaireApproveRequest, idempotencyKey: string) {
  return qvPost(`${qvTenant(pariwarId)}/${encodeURIComponent(versionId)}/approve`, QuestionnaireStepResponse, body, idempotencyKey);
}
export function returnQuestionnaireVersion(pariwarId: string, versionId: string, note: string, idempotencyKey: string) {
  return qvPost(`${qvTenant(pariwarId)}/${encodeURIComponent(versionId)}/return`, QuestionnaireStepResponse, { note }, idempotencyKey);
}
export function withdrawQuestionnaireVersion(pariwarId: string, versionId: string, idempotencyKey: string) {
  return qvPost(`${qvTenant(pariwarId)}/${encodeURIComponent(versionId)}/withdraw`, QuestionnaireStepResponse, {}, idempotencyKey);
}
/** The Super Admin's view — every version, and the version in force for `pariwarId`. */
export function getGlobalQuestionnaireVersions(pariwarId: string) {
  return apiFetch(`${QV_GLOBAL}?pariwarId=${encodeURIComponent(pariwarId)}`, QuestionnaireVersionListResponse);
}
export function getGlobalQuestionnaireVersion(versionId: string) {
  return apiFetch(`${QV_GLOBAL}/${encodeURIComponent(versionId)}`, QuestionnaireVersionDetailResponse);
}
export function getPariwarsKeepingOwnQuestionnaire(kind: QuestionnaireVersionKind) {
  return apiFetch(`${QV_GLOBAL}/pariwars-keeping-own?kind=${kind}`, QuestionnairePariwarsKeepingOwnResponse);
}
export function makeQuestionnaireVersionLive(versionId: string, body: QuestionnaireMakeLiveRequest, idempotencyKey: string) {
  return qvPost(`${QV_GLOBAL}/${encodeURIComponent(versionId)}/make-live`, QuestionnaireStepResponse, body, idempotencyKey);
}
export function directQuestionnaireVersion(body: QuestionnaireDirectRequest, idempotencyKey: string) {
  return qvPost(`${QV_GLOBAL}/direct`, QuestionnaireStepResponse, body, idempotencyKey);
}
export function revertQuestionnairePariwar(body: QuestionnaireRevertRequest, idempotencyKey: string) {
  return qvPost(`${QV_GLOBAL}/revert`, QuestionnaireStepResponse, body, idempotencyKey);
}

// ── Story 12.2 (`2026-11-01-433`) — the admin MODULE surface (partner offers) ─────────────────────────────────────────────
// Tenant routes under `/p/:pariwarId/modules` (gated by `module.manage` — the server is the boundary). Every write carries an
// Idempotency-Key the CALLER mints per write ATTEMPT and REUSES on a retry of the SAME request (the wizard and the partner picker:
// unchanged answers keep the key, an edit mints a new one — `attemptKey` in hooks.ts; publish and withdraw: one per click, reused
// only by the held step-up retry). Publish needs the admin step-up `module_publish` (a 403 `auth.step_up_required` is the signal
// to run it).

const modulesBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/modules`;
const modulePost = <T>(path: string, schema: z.ZodType<T, z.ZodTypeDef, unknown>, body: unknown, idempotencyKey: string): Promise<T> =>
  apiFetch(path, schema, { method: 'POST', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey } });

/** One page of the Pariwar's modules, newest first; pass the previous page's `next_cursor` back as `cursor`. */
export function listModules(pariwarId: string, opts: { state?: ModuleState; cursor?: string; limit?: number } = {}) {
  const q = new URLSearchParams();
  if (opts.state !== undefined) q.set('state', opts.state);
  if (opts.limit !== undefined) q.set('limit', String(opts.limit));
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(qs === '' ? modulesBase(pariwarId) : `${modulesBase(pariwarId)}?${qs}`, ModuleListResponse);
}
/** One module, admin shape (manifest, partner names, author, `authored_by_viewer`, publication, `lead_count`). */
export function getModuleDetail(pariwarId: string, moduleId: string) {
  return apiFetch(`${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}`, ModuleDetailResponse);
}
/** The places an audience may name (the geo tree, or with no tree the listed workplace districts). */
export function getModuleScopeOptions(pariwarId: string) {
  return apiFetch(`${modulesBase(pariwarId)}/scope-options`, ModuleScopeOptionsResponse);
}
/** The Pariwar's partners, A–Z (at most 200). */
export function listModulePartners(pariwarId: string) {
  return apiFetch(`${modulesBase(pariwarId)}/partners`, ModulePartnerListResponse);
}
export function createModulePartner(pariwarId: string, body: CreateModulePartnerBody, idempotencyKey: string) {
  return modulePost(`${modulesBase(pariwarId)}/partners`, ModulePartnerResponse, body, idempotencyKey);
}
/** Author a module as a DRAFT — the id is server-minted; a replay with the same key returns the same id. */
export function authorModule(pariwarId: string, body: AuthorModuleBody, idempotencyKey: string) {
  return modulePost(modulesBase(pariwarId), AuthorModuleResponse, body, idempotencyKey);
}
export function publishModule(pariwarId: string, moduleId: string, body: PublishModuleBody, idempotencyKey: string) {
  return modulePost(`${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/publish`, PublishModuleResponse, body, idempotencyKey);
}
/** Story 12.5b (QE12 (A)) — record a partner's totals for one period on a `partner_form` offer. */
export function recordPartnerFormTotals(pariwarId: string, moduleId: string, body: RecordPartnerFormTotalsBody, idempotencyKey: string) {
  return modulePost(
    `${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/partner-form-totals`,
    RecordPartnerFormTotalsResponse,
    body,
    idempotencyKey,
  );
}
/** Story 12.3 (QE3 A) — the offer's place on the members' offer list, or null (unpositioned). */
export function getModuleShelfPosition(pariwarId: string, moduleId: string) {
  return apiFetch(`${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/shelf-position`, ModuleShelfPositionResponse);
}
/** Story 12.3 (QE3 A) — set it (a PUT; audited; each click a new Idempotency-Key). */
export function setModuleShelfPosition(pariwarId: string, moduleId: string, position: number, idempotencyKey: string) {
  return apiFetch(`${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/shelf-position`, ModuleShelfPositionResponse, {
    method: 'PUT',
    body: JSON.stringify({ position }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** The most rows the staff list asks for — the server's maximum. The page says so when a list reaches it (the response has no cursor). */
export const WITHDRAWN_AFTER_DELIVERY_LIMIT = 200;
/** Story 12.3 (QE16 A, varied by `-539`) — this offer's interests withdrawn after, or while, the details were sent: the lead and two dates, ⛔ member name. */
export function listModuleWithdrawnAfterDelivery(pariwarId: string, moduleId: string) {
  return apiFetch(
    `${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/withdrawn-after-delivery?limit=${WITHDRAWN_AFTER_DELIVERY_LIMIT}`,
    ModuleWithdrawnAfterDeliveryResponse,
  );
}
/** Withdraw (archive) a module. The body is `{}` — Fastify answers 400 to an EMPTY JSON body (QE15). */
export function withdrawModule(pariwarId: string, moduleId: string, idempotencyKey: string) {
  return modulePost(`${modulesBase(pariwarId)}/${encodeURIComponent(moduleId)}/withdraw`, WithdrawModuleResponse, {}, idempotencyKey);
}

// ── Story 13.1a (`2026-11-04-446`, `-447`) — the FIELD-WORKER console ──────────────────────────────────────────────────────
// Tenant routes under `/p/:pariwarId/field-workers`; the server is the boundary (`field_worker.view` / `.approve` / `.read_code`,
// district-dimension — the session carries no district grant, AD11). The registration's Idempotency-Key is minted per SUBMISSION
// ATTEMPT by the page (`attemptKey`); the approval's per CLICK. Names and mobiles arrive decrypted for the screen that shows them
// and are kept by nobody else: the identity and the code reads answer `no-store`.

const fieldWorkersBase = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/field-workers`;

/** The Pariwar's recorded districts (for the pickers) — `districts_truncated` past 200. */
export function getFieldWorkerDistricts(pariwarId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/districts`, FieldWorkerDistrictsResponse);
}
/** One page of workers in ONE state (names decrypted), optionally of one district; pass `next_cursor` back as `cursor`. */
export function listFieldWorkers(pariwarId: string, opts: { state: FieldWorkerState; district?: string; cursor?: string }) {
  const q = new URLSearchParams({ state: opts.state });
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  return apiFetch(`${fieldWorkersBase(pariwarId)}?${q.toString()}`, FieldWorkerListResponse);
}
/**
 * Story 13.4 — "Members brought in": the counts page (an audited read — worker names decrypted). `district` selects the district VIEW;
 * none is the whole Pariwar (a District Admin is refused it). Totals come on the first page only.
 */
export function getFieldWorkersBroughtIn(pariwarId: string, opts: { district?: string; cursor?: string }) {
  const q = new URLSearchParams();
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(`${fieldWorkersBase(pariwarId)}/brought-in${qs === '' ? '' : `?${qs}`}`, FieldWorkerBroughtInSummary);
}
/** Story 13.4 — one worker's joined members (an audited read — member names decrypted); `status` filters by standing. */
export function getFieldWorkerBroughtInMembers(
  pariwarId: string,
  fieldWorkerId: string,
  opts: { status: 'all' | FieldWorkerBroughtInStanding; cursor?: string },
) {
  const q = new URLSearchParams({ status: opts.status });
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/brought-in?${q.toString()}`, FieldWorkerBroughtInMembersPage);
}
/** Story 13.4 (C9) — the code-allocation flags, newest 200 (an audited read; no paging). */
export function getFieldWorkerAllocationFlags(pariwarId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/brought-in/allocation-flags`, FieldWorkerAllocationFlagsPage);
}
/** One worker's identity — the name and the FULL mobile decrypted (an audited read). */
export function getFieldWorkerIdentity(pariwarId: string, fieldWorkerId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}`, FieldWorkerIdentityResponse);
}
/** Register a worker (`pending_kyc`). The 201 carries the id and NO code. */
export function registerFieldWorker(pariwarId: string, body: RegisterFieldWorkerRequest, idempotencyKey: string) {
  return apiFetch(fieldWorkersBase(pariwarId), RegisterFieldWorkerResponse, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Approve a worker (identity confirmed + activated, one step). The body is `{}` — Fastify answers 400 to an EMPTY JSON body. */
export function approveFieldWorker(pariwarId: string, fieldWorkerId: string, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/approve`, ApproveFieldWorkerResponse, {
    method: 'POST',
    body: '{}',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** An ACTIVE worker's code, to read out to them — each call is a fresh audited read; the caller keeps the value in component state only. */
export function readFieldWorkerCode(pariwarId: string, fieldWorkerId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/code`, FieldWorkerCodeResponse, { cache: 'no-store' });
}

// ── Story 13.1c — move, suspend, reactivate, end (each with an Idempotency-Key the PAGE mints per submission attempt), and the log ──

/** A lifecycle act's POST — the 200 is the worker as the act left it (⛔ a name, a mobile or a code). */
function fieldWorkerAct(pariwarId: string, fieldWorkerId: string, act: 'move' | 'suspend' | 'reactivate' | 'terminate', body: object, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/${act}`, FieldWorkerLifecycleResult, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Move a worker directly (a Pariwar Admin). `from_district` is the district the panel showed — a stale one is a 409. */
export function moveFieldWorker(pariwarId: string, fieldWorkerId: string, body: MoveFieldWorkerRequest, idempotencyKey: string) {
  return fieldWorkerAct(pariwarId, fieldWorkerId, 'move', body, idempotencyKey);
}
export function suspendFieldWorker(pariwarId: string, fieldWorkerId: string, body: SuspendFieldWorkerRequest, idempotencyKey: string) {
  return fieldWorkerAct(pariwarId, fieldWorkerId, 'suspend', body, idempotencyKey);
}
/** The body is `{}` — Fastify answers 400 to an EMPTY JSON body. */
export function reactivateFieldWorker(pariwarId: string, fieldWorkerId: string, idempotencyKey: string) {
  return fieldWorkerAct(pariwarId, fieldWorkerId, 'reactivate', {}, idempotencyKey);
}
export function terminateFieldWorker(pariwarId: string, fieldWorkerId: string, body: TerminateFieldWorkerRequest, idempotencyKey: string) {
  return fieldWorkerAct(pariwarId, fieldWorkerId, 'terminate', body, idempotencyKey);
}
// ── Story 13.1f — the undo of an ending and the appeal record (each write with an Idempotency-Key the PAGE mints per attempt) ──

/** Undo a mistaken ending (a Pariwar Admin) — `expected_ending_version` is the worker's version as the panel showed it. */
export function undoFieldWorkerEnding(pariwarId: string, fieldWorkerId: string, expectedEndingVersion: number, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/undo-ending`, FieldWorkerLifecycleResult, {
    method: 'POST',
    body: JSON.stringify({ expected_ending_version: expectedEndingVersion }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/**
 * Story 13.3e — give a worker whose appeal was allowed while their number belonged to a member a NEW number (a Pariwar Admin, or a super
 * admin): it brings them back on the same record. The 200 carries no name, number or code.
 */
export function giveFieldWorkerNewNumber(
  pariwarId: string,
  fieldWorkerId: string,
  body: { mobile: string; expected_ending_version: number },
  idempotencyKey: string,
) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/new-number`, FieldWorkerLifecycleResult, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Record a worker's appeal against their CURRENT ending — the hearer records it (201). */
export function lodgeFieldWorkerEndingAppeal(
  pariwarId: string,
  fieldWorkerId: string,
  body: { expected_ending_version: number; received_on: string; received_via: FieldWorkerEndingAppealChannel },
  idempotencyKey: string,
) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/ending-appeals`, FieldWorkerEndingAppeal, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Allow or refuse an appeal (the hearer); an allowed one carries the restored worker. */
export function decideFieldWorkerEndingAppeal(pariwarId: string, appealId: string, body: { outcome: FieldWorkerEndingAppealOutcome; decided_on: string }, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/ending-appeals/${encodeURIComponent(appealId)}/decide`, DecideFieldWorkerEndingAppealResponse, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Record that the worker withdrew their appeal (the hearer). */
export function withdrawFieldWorkerEndingAppeal(pariwarId: string, appealId: string, decidedOn: string, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/ending-appeals/${encodeURIComponent(appealId)}/withdraw`, FieldWorkerEndingAppeal, {
    method: 'POST',
    body: JSON.stringify({ decided_on: decidedOn }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** One page of appeals (names decrypted — audited a page at a time). */
export function listFieldWorkerEndingAppeals(pariwarId: string, opts: { state?: FieldWorkerEndingAppealState; district?: string; cursor?: string } = {}) {
  const q = new URLSearchParams();
  if (opts.state !== undefined) q.set('state', opts.state);
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(`${fieldWorkersBase(pariwarId)}/ending-appeals${qs === '' ? '' : `?${qs}`}`, FieldWorkerEndingAppealPage, { cache: 'no-store' });
}
/** Ended workers this officer can record an appeal for (names decrypted — audited). */
export function listAppealEligibleFieldWorkers(pariwarId: string, opts: { district?: string; cursor?: string } = {}) {
  const q = new URLSearchParams();
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(`${fieldWorkersBase(pariwarId)}/ending-appeals/eligible${qs === '' ? '' : `?${qs}`}`, FieldWorkerAppealEligiblePage, { cache: 'no-store' });
}
/** One worker's appeals, newest first (no name). */
export function getFieldWorkerEndingAppealsOf(pariwarId: string, fieldWorkerId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/ending-appeals`, FieldWorkerEndingAppealsOf, { cache: 'no-store' });
}

// ── Story 13.6 — the patterns to check (each read decrypts names and notes behind an audit line a page; the count is not audited) ──

/** The status filter of the queue and of a worker's panel. */
export type FieldWorkerSignalStatusFilter = 'open' | 'reviewed' | 'all';
/** One page of the queue — a NAMED district, or the whole Pariwar (a District Admin who names none is refused 403 — the server's gate). */
export function listFieldWorkerSignals(pariwarId: string, opts: { district?: string; status?: FieldWorkerSignalStatusFilter; cursor?: string } = {}) {
  const q = new URLSearchParams();
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.status !== undefined) q.set('status', opts.status);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(`${fieldWorkersBase(pariwarId)}/signals${qs === '' ? '' : `?${qs}`}`, FieldWorkerSignalsPage, { cache: 'no-store' });
}
/** The OPEN count in the same scope as the queue (the nav asks it with no district). */
export function countFieldWorkerSignals(pariwarId: string, opts: { district?: string } = {}) {
  const qs = opts.district === undefined ? '' : `?${new URLSearchParams({ district: opts.district }).toString()}`;
  return apiFetch(`${fieldWorkersBase(pariwarId)}/signals/count${qs}`, FieldWorkerSignalsCount, { cache: 'no-store' });
}
/** One worker's patterns (open and reviewed), newest first. */
export function listFieldWorkerSignalsOf(pariwarId: string, fieldWorkerId: string, opts: { cursor?: string } = {}) {
  const qs = opts.cursor === undefined ? '' : `?${new URLSearchParams({ cursor: opts.cursor }).toString()}`;
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/signals${qs}`, FieldWorkerSignalsPage, { cache: 'no-store' });
}
/** Record what the officer found — once. ⛔ It does anything to the worker. */
export function reviewFieldWorkerSignal(
  pariwarId: string,
  fieldWorkerId: string,
  signalId: string,
  body: { outcome: FieldWorkerSignalOutcome; context?: FieldWorkerSignalContext; note: string },
  idempotencyKey: string,
) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/signals/${encodeURIComponent(signalId)}/review`, FieldWorkerSignalReviewResult, {
    method: 'POST',
    body: JSON.stringify({ ...body, expected_status: 'open' }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}

// ── Story 13.6a — the people a worker cannot reach (a page read decrypts names behind one audit line; the count is not audited) ──

/** One page — a NAMED district (the workers' current one), or the whole Pariwar (a District Admin who names none is refused 403). */
export function listFieldWorkerReachChecks(pariwarId: string, opts: { district?: string; status?: FieldWorkerReachCheckListStatus; cursor?: string } = {}) {
  const q = new URLSearchParams();
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.status !== undefined) q.set('status', opts.status);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  const qs = q.toString();
  return apiFetch(`${fieldWorkersBase(pariwarId)}/reach-checks${qs === '' ? '' : `?${qs}`}`, FieldWorkerReachChecksPage, { cache: 'no-store' });
}
/** The whole-Pariwar OPEN count (the nav). */
export function countFieldWorkerReachChecks(pariwarId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/reach-checks/count`, FieldWorkerReachChecksCount, { cache: 'no-store' });
}
const reachCheckPath = (pariwarId: string, fieldWorkerId: string, checkId: string) =>
  `${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/reach-checks/${encodeURIComponent(checkId)}`;
/** Record one of the three answers — once. ⛔ It does anything else. */
export function closeFieldWorkerReachCheck(pariwarId: string, fieldWorkerId: string, checkId: string, outcome: FieldWorkerReachCheckOutcome, idempotencyKey: string) {
  return apiFetch(`${reachCheckPath(pariwarId, fieldWorkerId, checkId)}/close`, FieldWorkerReachCheckCloseResult, {
    method: 'POST',
    body: JSON.stringify({ outcome }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** The person's full number — ONE audited showing a press; the caller keeps it in component state only. */
export function showReachCheckMobile(pariwarId: string, fieldWorkerId: string, checkId: string) {
  return apiFetch(`${reachCheckPath(pariwarId, fieldWorkerId, checkId)}/mobile`, FieldWorkerReachCheckMobile, { method: 'POST', body: '{}', cache: 'no-store' });
}

// ── Story 13.1d — the move requests (each write with an Idempotency-Key the PAGE mints per attempt) and the officer's notices ──

/** Ask the other end's District Admin to take on or release a worker — 201; `state: 'escalated'` when nobody else holds that district. */
export function openFieldWorkerMoveRequest(pariwarId: string, fieldWorkerId: string, body: { from_district: string; to_district: string }, idempotencyKey: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/move-requests`, FieldWorkerMoveRequestResult, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** Accept, withdraw or close a request (the body is `{}`), or refuse it with a reason from the fixed list. */
export function actOnFieldWorkerMoveRequest(
  pariwarId: string,
  moveRequestId: string,
  act: 'accept' | 'withdraw' | 'close' | 'refuse',
  idempotencyKey: string,
  reason?: FieldWorkerMoveRefusalReason,
) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/move-requests/${encodeURIComponent(moveRequestId)}/${act}`, FieldWorkerMoveRequestResult, {
    method: 'POST',
    body: JSON.stringify(act === 'refuse' ? { reason_code: reason } : {}),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
}
/** One page of move requests — a district's at either end, or (no district) the Pariwar's; the worker's NAME decrypted (audited). */
export function listFieldWorkerMoveRequests(pariwarId: string, opts: { state: 'open' | 'closed'; district?: string; cursor?: string }) {
  const q = new URLSearchParams({ state: opts.state });
  if (opts.district !== undefined) q.set('district', opts.district);
  if (opts.cursor !== undefined) q.set('cursor', opts.cursor);
  return apiFetch(`${fieldWorkersBase(pariwarId)}/move-requests?${q.toString()}`, FieldWorkerMoveRequestPage, { cache: 'no-store' });
}
/** One request, its history, and the worker's name and work history (`-460`; an audited read). */
export function getFieldWorkerMoveRequest(pariwarId: string, moveRequestId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/move-requests/${encodeURIComponent(moveRequestId)}`, FieldWorkerMoveRequestDetail, { cache: 'no-store' });
}
/** The officer's own notices, newest first. */
export function listFieldWorkerNotices(pariwarId: string, opts: { cursor?: string } = {}) {
  const q = opts.cursor === undefined ? '' : `?${new URLSearchParams({ cursor: opts.cursor }).toString()}`;
  return apiFetch(`${fieldWorkersBase(pariwarId)}/notices${q}`, FieldWorkerNoticePage, { cache: 'no-store' });
}
/** Story 13.9 — one press: the name a worker typed and the number of the person who refused. An audit line each time; nothing is cached. */
export function showRefusedRegistrationPerson(pariwarId: string, noticeId: string) {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/notices/${encodeURIComponent(noticeId)}/person`, FieldWorkerNoticePersonResponse, { method: 'POST', body: '{}', cache: 'no-store' });
}
/** Mark the officer's notices seen (204). */
export function markFieldWorkerNoticesSeen(pariwarId: string, noticeIds: string[]): Promise<void> {
  return apiFetch(`${fieldWorkersBase(pariwarId)}/notices/seen`, z.undefined(), { method: 'POST', body: JSON.stringify({ notice_ids: noticeIds }) });
}

/** One page of the worker's log, in event order; pass `next_after` back as `after`. No name, mobile or code; `no-store`. */
export function getFieldWorkerLog(pariwarId: string, fieldWorkerId: string, opts: { after?: number; record?: string } = {}) {
  // Story 13.1f (AD12) — `record`: an EARLIER record reached by the registration link (the server re-checks the officer may read it).
  const params = new URLSearchParams();
  if (opts.after !== undefined) params.set('after', String(opts.after));
  if (opts.record !== undefined) params.set('record', opts.record);
  const q = params.toString() === '' ? '' : `?${params.toString()}`;
  return apiFetch(`${fieldWorkersBase(pariwarId)}/${encodeURIComponent(fieldWorkerId)}/log${q}`, FieldWorkerLog, { cache: 'no-store' });
}

// ── Story 14.3 — the personal data breach register (decision `2026-11-20-467`) ──────────────────────────────────────────────
// Six GLOBAL routes behind `breach.manage` (Super Admin only). The register RECORDS an incident and returns the facts the three
// Rule-7 notices are drafted from; nothing here, or on the server, sends a notice.

const BREACH_BASE = '/api/v1/data-protection';

/** The request bodies, as the contract's INPUT types (what the forms build). */
export type BreachIncidentOpenBody = z.input<typeof BreachIncidentOpenRequest>;
export type BreachEntryAppendBody = z.input<typeof BreachEntryAppendRequest>;

/** GET the newest incidents — a title, times and flags only. */
export function listBreachIncidents(limit = 50): Promise<z.output<typeof BreachIncidentListResponse>> {
  return apiFetch(`${BREACH_BASE}/breaches?limit=${String(limit)}`, BreachIncidentListResponse, { cache: 'no-store' });
}

/** POST open an incident. `Idempotency-Key` is REQUIRED by the route — the caller holds one key across the retries of ONE attempt. */
export function openBreachIncident(body: BreachIncidentOpenBody, idempotencyKey: string): Promise<z.output<typeof BreachIncidentDetailResponse>> {
  return apiFetch(`${BREACH_BASE}/breaches`, BreachIncidentDetailResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** GET one incident with its timeline and derived view. ⚠ AUDITED: every call writes one "viewed" audit line. */
export function getBreachIncident(incidentId: string): Promise<z.output<typeof BreachIncidentDetailResponse>> {
  // `no-store`: the narrative is never kept in the browser's HTTP cache (the server says so too).
  return apiFetch(`${BREACH_BASE}/breaches/${encodeURIComponent(incidentId)}`, BreachIncidentDetailResponse, { cache: 'no-store' });
}

/** POST append one entry. `Idempotency-Key` REQUIRED — an entry can never be removed, so a retry must carry the same key. */
export function appendBreachEntry(
  incidentId: string,
  body: BreachEntryAppendBody,
  idempotencyKey: string,
): Promise<z.output<typeof BreachIncidentDetailResponse>> {
  return apiFetch(`${BREACH_BASE}/breaches/${encodeURIComponent(incidentId)}/entries`, BreachIncidentDetailResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** GET "signals to assess" — failed, unacknowledged audit-chain checks, each with the incidents opened from it. */
export function listBreachSignals(limit = 20): Promise<z.output<typeof BreachSignalListResponse>> {
  return apiFetch(`${BREACH_BASE}/signals?limit=${String(limit)}`, BreachSignalListResponse, { cache: 'no-store' });
}

/** GET members on record, trust-wide — the monthly review's input (a count; not a threshold). */
export function getBreachMembersOnRecord(): Promise<z.output<typeof BreachMembersOnRecordResponse>> {
  return apiFetch(`${BREACH_BASE}/members-on-record`, BreachMembersOnRecordResponse);
}

// ── Story 3.13 — staff check a typed-in identity while the member is alive ──────────────────────────────────────────

const identityCheckBase = (pariwarId: string) => `/api/v1/p/${encodeURIComponent(pariwarId)}/admin/members`;

/** The queue's page size — the screen steps `offset` by this much; the response's `has_more` says whether another page follows (`-504` item 3). */
export const IDENTITY_CHECK_QUEUE_PAGE_SIZE = 50;

/** One PAGE of the queue (⛔ name, ⛔ mobile) — readable by the check key's holders AND the reveal key's (verifier, helpline). */
export function getIdentityCheckQueue(pariwarId: string, offset = 0): Promise<z.output<typeof IdentityCheckQueueResponse>> {
  return apiFetch(
    `${identityCheckBase(pariwarId)}/identity-checks?limit=${String(IDENTITY_CHECK_QUEUE_PAGE_SIZE)}&offset=${String(offset)}`,
    IdentityCheckQueueResponse,
  );
}

/** One member's detail — decrypts the typed-in identity; AUDITED per view (⛔ a window-focus refetch). */
export function getIdentityCheckDetail(pariwarId: string, memberId: string): Promise<z.output<typeof IdentityCheckDetailResponse>> {
  return apiFetch(`${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check`, IdentityCheckDetailResponse);
}

/** Record the act. `Idempotency-Key` is REQUIRED — one per attempt of ONE decision (the caller holds it). */
export function recordIdentityCheck(
  pariwarId: string,
  memberId: string,
  body: IdentityCheckRecordRequest,
  idempotencyKey: string,
): Promise<z.output<typeof IdentityCheckRecordResponse>> {
  return apiFetch(`${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check`, IdentityCheckRecordResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** Story 3.16 — ONE photo's 300 s signed link; ONE audited read per call (⛔ cached, ⛔ retried by the client). */
export function getIdentityDocumentLink(
  pariwarId: string,
  memberId: string,
  documentId: string,
): Promise<z.output<typeof IdentityDocumentLinkResponse>> {
  return apiFetch(
    `${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check/documents/${encodeURIComponent(documentId)}`,
    IdentityDocumentLinkResponse,
  );
}

/** Story 3.16 — "Check the uploaded photos" (route E). `Idempotency-Key` REQUIRED. */
export function recordIdentityDocumentsReview(
  pariwarId: string,
  memberId: string,
  body: IdentityCheckDocumentsReviewRequest,
  idempotencyKey: string,
): Promise<z.output<typeof IdentityCheckRecordResponse>> {
  return apiFetch(`${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check/documents-review`, IdentityCheckRecordResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** Story 3.16 — destroy the Aadhaar photo that shows the whole number. `Idempotency-Key` REQUIRED. */
export function destroyIdentityDocumentAadhaar(
  pariwarId: string,
  memberId: string,
  body: IdentityCheckAadhaarDestroyRequest,
  idempotencyKey: string,
): Promise<z.output<typeof IdentityCheckAadhaarDestroyResponse>> {
  return apiFetch(`${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check/aadhaar-destroy`, IdentityCheckAadhaarDestroyResponse, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  });
}

/** The member's full number — ONE audited showing per call (⛔ cached, ⛔ retried by the client). */
export function revealIdentityCheckMobile(pariwarId: string, memberId: string): Promise<z.output<typeof IdentityCheckMobileResponse>> {
  return apiFetch(`${identityCheckBase(pariwarId)}/${encodeURIComponent(memberId)}/identity-check/mobile`, IdentityCheckMobileResponse, {
    method: 'POST',
    body: '{}',
  });
}
