// @twt/api-client — member-auth SDK (Story 3.2, Task 10).
//
// A thin, hand-written fetch layer for the MEMBER (mobile) auth surface, typed +
// response-validated against the SAME `@twt/contracts` Zod schemas the server
// validates against (single source of transport types — no shadow types, arch
// Naming L3719-3723). Mirrors the admin `apps/admin/src/api/client.ts` ApiError /
// apiFetch convention, but TOKEN-BEARER (Authorization header) rather than cookie:
// the caller injects `getAccessToken` (the mobile app reads it from expo-secure-store).
// The full OpenAPI→client codegen stays deferred (DD-7).

import {
  type DeviceTokenRegisterRequest,
  DeviceTokenRegisterResponse,
  type DeviceTokenRegisterResponse as DeviceTokenRegisterResult,
  MemorialEntryResponse,
  MemorialMemberViewResponse,
  MemorialSendResponse,
  MemorialWithdrawResponse,
  HelpdeskAttachmentUrlResponse,
  HelpdeskCategoryListResponse,
  MemberTicketDetailResponse,
  MemberTicketListResponse,
  PersonalEventAssertionResponse,
  FileModerationAppealRequest,
  ModerationAppealFiledResponse,
  MemberAppealContextResponse,
  type PersonalEventAssertionRequest,
  MemberBannerListResponse,
  DismissBannerResponse,
  MemberSurveyListResponse,
  MemberSurveyResponse,
  SubmitSurveyResponseResult,
  type SurveyAnswer,
  KycInitiateResponse,
  KycProfileSummaryResponse,
  KycDocumentsConsentResponse,
  KycDocumentsStatusResponse,
  KycDocumentUploadResponse,
  KycFieldWorkerPhotoLinkResponse,
  type IdentityDocumentKind,
  type KycDocumentsSubmitRequest,
  ImaListResponse,
  KycStatusResponse,
  LifeEventsSummaryResponse,
  MemberDesignationResponse,
  PostingHistoryResponse,
  WorkplaceAnswerResponse,
  type PostingHistoryResponse as PostingHistoryResult,
  WorkplaceDistrictsResponse,
  type WorkplaceDistrictsResponse as WorkplaceDistrictsResult,
  type WorkplaceKindWire,
  WorkplaceSearchResponse,
  type WorkplaceSearchResponse as WorkplaceSearchResult,
  MemberValidityResponse,
  MedicalDisclosureStatusResponse,
  // Story 13.3a — the field worker's own app.
  FieldWorkerFullSession,
  FieldWorkerSelfHome,
  FieldWorkerSelfPeoplePage,
  FieldWorkerSelfReachCheckResponse,
  FieldWorkerVisitResponse,
  FieldWorkerVisitsPage,
  MemberRegistrationDraft,
  RegistrationDraftAcceptResponse,
  RegistrationDraftDeleteResponse,
  type RegistrationDraftDesignationBody,
  type RegistrationDraftDetailsBody,
  type RegistrationDraftNomineesBody,
  RegistrationDraftsPage,
  type RegistrationDraftStartBody,
  type RegistrationDraftWorkplaceBody,
  RegistrationDraftWriteResponse,
  MemberFullSession,
  MemberHomeSectionsResponse,
  MemberIdentityCheckNoticeResponse,
  MemberInviteLinkResponse,
  MemberJoiningNextStepResponse,
  MemberLockInStatusResponse,
  MemberLanguageResponse,
  ActiveContributionCardResponse,
  PoolContributorListResponse,
  NomineeConsoleResponse,
  BankStatementUploadResponse,
  SelfVerifyStateResponse,
  SelfVerifyScreenshotUploadResponse,
  ContributionIntentResponse,
  ContributionAttestResponse,
  NomineeAccountsResponse,
  ContributionFailureReportRequest,
  MemberOtpRequestResponse,
  MemberOtpVerifyResponse,
  MemberStepUpRequestResponse,
  MemberStepUpVerifyResponse,
  MemberTermsResponse,
  MemberTermsAcceptResponse,
  MemberAssistedCodeResponse,
  MemberAssistedCodeStatusResponse,
  NomineeStatusResponse,
  VyawasthaShulkConfirmResponse,
  VyawasthaShulkIntentResponse,
  VyawasthaShulkRenewalConfirmResponse,
  VyawasthaShulkHomeCardsResponse,
  VyawasthaShulkRenewalStatusResponse,
  VyawasthaShulkStatusResponse,
  VyawasthaShulkSubmitResponse,
  WithdrawalStatusResponse,
  DataExportRequestResponse,
  DataExportStatusResponse,
  RtbfStatusResponse,
  CreateWaOptInResponse,
  WaOptInStatusResponse,
  RevokeWaOptInResponse,
  SendWaOptInCodeResponse,
  VerifyWaOptInCodeResponse,
  TelegramOptInRequestResponse,
  TelegramOptInStatusResponse,
  AnnouncementChannelsMemberResponse,
  RevokeTelegramOptInResponse,
  PoolOnboardingOutcomeRequest,
  type PoolOnboardingOutcomeSchema as PoolOnboardingOutcome,
  type CreateWaOptInResponse as CreateWaOptInResult,
  type WaOptInStatusResponse as WaOptInStatusResult,
  type RevokeWaOptInResponse as RevokeWaOptInResult,
  type SendWaOptInCodeResponse as SendWaOptInCodeResult,
  type VerifyWaOptInCodeResponse as VerifyWaOptInCodeResult,
  type TelegramOptInRequestResponse as TelegramOptInRequestResult,
  type TelegramOptInStatusResponse as TelegramOptInStatusResult,
  type AnnouncementChannelsMemberResponse as AnnouncementChannelsMemberResult,
  type RevokeTelegramOptInResponse as RevokeTelegramOptInResult,
  type ImaListResponse as ImaListResult,
  type KycInitiateResponse as KycInitiateResult,
  type KycManualSubmitRequest,
  type KycProfileSummaryResponse as KycProfileSummaryResult,
  type KycStatusResponse as KycStatusResult,
  type AddressUpdateRequest,
  type LifeEventsSummaryResult,
  type MemberValidityResponse as MemberValidityResult,
  type PostingUpdateRequest,
  type MemberDesignationRequest,
  type MedicalDiscloseRequest,
  type MedicalDisclosureStatusResponse as MedicalStatusResult,
  type MemberHomeSectionsResponse as MemberHomeSectionsResult,
  type MemberIdentityCheckNoticeResponse as MemberIdentityCheckNoticeResult,
  type MemberInviteLinkResponse as MemberInviteLinkResult,
  type MemberJoiningNextStepResponse as MemberJoiningNextStepResult,
  type MemberLockInStatusResponse as MemberLockInStatusResult,
  type MemberLanguageResponse as MemberLanguageResult,
  type MemberLanguageLocale,
  type ActiveContributionCardResponse as ActiveContributionCardResult,
  type PoolContributorListResponse as PoolContributorListResult,
  type NomineeConsoleResponse as NomineeConsoleResult,
  type BankStatementUploadResponse as BankStatementUploadResult,
  type SelfVerifyStateResponse as SelfVerifyStateResult,
  type SelfVerifyScreenshotUploadResponse as SelfVerifyScreenshotUploadResult,
  ContributionHistoryResponse,
  type ContributionHistoryResponse as ContributionHistoryResult,
  // ⭐ Story 11b.15 — the member's drive list (the fourth tab's read).
  MemberDriveListResponse,
  type MemberDriveListResponse as MemberDriveListResult,
  // ⭐⭐ Story 11b.17 — the member's view of ONE drive (the per-drive detail).
  MemberDriveDetailResponse,
  type MemberDriveDetailResponse as MemberDriveDetailResult,
  // Story 11b.5c — the family memorial on the drive screen (its OWN route + contract, MC1).
  MemberDriveMemorialResponse,
  type MemberDriveMemorialResponse as MemberDriveMemorialResult,
  type ContributionIntentRequest,
  type ContributionIntentResponse as ContributionIntentResult,
  type ContributionAttestRequest,
  type ContributionAttestResponse as ContributionAttestResult,
  type NomineeAccountsResponse as NomineeAccountsResult,
  type UpiFailureModeSchema as UpiFailureMode,
  type MemberSignupCreateRequest,
  type MemberTermsResponse as MemberTermsResult,
  type MemberTermsAcceptRequest,
  type MemberTermsAcceptResponse as MemberTermsAcceptResult,
  type MemberAssistedCodeResponse as MemberAssistedCodeResult,
  type MemberAssistedCodeStatusResponse as MemberAssistedCodeStatusResult,
  type MemberTermsLocale,
  type NomineeDeclareRequest,
  type NomineeMarksSaveRequest,
  type NomineeStatusResponse as NomineeStatusResult,
  type VyawasthaShulkConfirmRequest,
  type VyawasthaShulkConfirmResponse as VyawasthaShulkConfirmResult,
  type VyawasthaShulkHomeCardsResponse as VyawasthaShulkHomeCardsResult,
  type VyawasthaShulkIntentResponse as VyawasthaShulkIntentResult,
  type VyawasthaShulkRenewalConfirmResponse as VyawasthaShulkRenewalConfirmResult,
  type VyawasthaShulkRenewalStatusResponse as VyawasthaShulkRenewalStatusResult,
  type VyawasthaShulkStatusResponse as VyawasthaShulkStatusResult,
  type VyawasthaShulkSubmitResponse as VyawasthaShulkSubmitResult,
  type MemberFullSession as FullSession,
  type MemberOtpRequestResponse as OtpRequestResult,
  type MemberOtpVerifyRequest,
  type MemberOtpVerifyResponse as OtpVerifyResult,
  type MemberStepUpRequestResponse as StepUpRequestResult,
  type MemberStepUpVerifyResponse as StepUpVerifyResult,
  type WithdrawalConfirmRequest,
  type WithdrawalStatusResponse as WithdrawalStatusResult,
  type DataExportRequestResponse as DataExportRequestResult,
  type DataExportStatusResponse as DataExportStatusResult,
  type RtbfConfirmRequest,
  type RtbfStatusResponse as RtbfStatusResult,
  HandoverOtpResponse,
  HandoverOtpVerifyResponse,
  ClaimMemberNameResponse,
  ClaimIntakeInitiateResponse,
  ClaimDocumentUploadResponse,
  type HandoverOtpResponse as HandoverOtpResult,
  type HandoverOtpVerifyResponse as HandoverOtpVerifyResult,
  type ClaimMemberNameResponse as ClaimMemberNameResult,
  type ClaimIntakeInitiateRequest,
  type ClaimIntakeInitiateResponse as ClaimIntakeInitiateResult,
  type ClaimDocumentUploadResponse as ClaimDocumentUploadResult,
  IfscLookupResponse,
  RecordNomineeBankResponse,
  NomineeBankStatusResponse,
  type IfscLookupResponse as IfscLookupResult,
  type RecordNomineeBankRequest,
  type RecordNomineeBankResponse as RecordNomineeBankResult,
  type NomineeBankStatusResponse as NomineeBankStatusResult,
  NomineeCorrectionWriteResponse,
  type NomineeCorrectionRaiseRequest,
  type NomineeCorrectionWriteResponse as NomineeCorrectionWriteResult,
  RecordDpdpaConsentResponse,
  DpdpaConsentStatusResponse,
  RevokeDpdpaConsentResponse,
  type RecordDpdpaConsentRequest,
  type RecordMemberClaimContactRequest,
  RecordMemberClaimContactResponse,
  type RecordMemberClaimContactResponse as RecordMemberClaimContactResult,
  type RevokeDpdpaConsentRequest,
  type RecordDpdpaConsentResponse as RecordDpdpaConsentResult,
  type DpdpaConsentStatusResponse as DpdpaConsentStatusResult,
  type RevokeDpdpaConsentResponse as RevokeDpdpaConsentResult,
  MemberShepherdResponse,
  type MemberShepherdResponse as MemberShepherdResult,
  MemberDeathCertificateStatusResponse,
  type MemberDeathCertificateStatusResponse as MemberDeathCertificateStatusResult,
  MemberClaimStatusResponse,
  type MemberClaimStatusResponse as MemberClaimStatusResult,
  InitiateAppealResponse,
  type InitiateAppealResponse as InitiateAppealResult,
  AppealFamilyAddedResponse,
  type AppealFamilyAddedResponse as AppealFamilyAddedResult,
  type MemberAppealWordsRequest,
  type OcrDocumentType,
  PeerRequestByLinkResponse,
  PeerRequestDetailResponse,
  PeerRequestListResponse,
  PeerRequestSaveAnswerResponse,
  PeerRequestSubmitResponse,
  KnownPeopleContactMatchResponse,
  // Story 12.3 — the member's partner offers.
  MemberOffersResponse,
  MemberOfferInterestFormResponse,
  MemberOfferInterestResponse,
  MemberOfferPartnerPageResponse,
  MemberOfferInterestsResponse,
  MemberOfferWithdrawResponse,
  MEMBER_OFFERS_PAGE_DEFAULT,
  MEMBER_OFFER_INTERESTS_PAGE_DEFAULT,
  MemberOfferCountsRequest,
  type MemberOfferInterestRequest,
  KnownPersonAskResponse,
  MyKnownPeopleResponse,
  KnownPeopleWriteResponse,
  KnownPeopleRequestsResponse,
  KnownPeoplePromptsResponse,
  KNOWN_PEOPLE_LIST_LIMIT_MAX,
  NomineeLinksView,
  NomineeLinkRequestsResponse,
  NomineeLinkAnswerResponse,
  NOMINEE_LINK_REQUESTS_LIMIT_MAX,
  type KnownPeopleContactMatchRequest,
  type KnownPeopleFoundByWire,
  type NomineeLinkAnswerRequest,
  type PeerRequestAnswerValue,
} from '@twt/contracts';
import type { z } from 'zod';

/** A typed transport error — carries the HTTP status + the server's error code. */
export class ApiError extends Error {
  public constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /**
     * The server's structured `error.details` (Story 3.10) — e.g. the `auth.rejoin_locked` 403 carries
     * `{ withdrawn_at, rejoin_permitted_at }` so the mobile rejoin-block screen can render the dignified
     * date copy. `unknown` (the caller narrows); undefined when the response carried none.
     */
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  public get isUnauthorized(): boolean {
    return this.status === 401;
  }
}

interface ErrorEnvelope {
  error?: { code?: string; message?: string; details?: unknown };
}

export interface MemberAuthClientOptions {
  /** API origin, e.g. `https://api.twt.app` (no trailing slash). */
  baseUrl: string;
  /** Supplies the current access token for authenticated calls (step-up, logout). */
  getAccessToken?: () => string | null | Promise<string | null>;
  /** Override fetch (tests / non-browser runtimes). Defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
}

const MEMBER_BASE = '/api/v1/member/auth';
const KYC_BASE = '/api/v1/member/kyc';
const NOMINEE_BASE = '/api/v1/member/nominees';
const MEDICAL_BASE = '/api/v1/member/medical-disclosure';
const TERMS_BASE = '/api/v1/member/terms';
const VYAWASTHA_SHULK_BASE = '/api/v1/member/vyawastha-shulk';
const ASSISTED_CODE_PATH = '/api/v1/member/signup/assisted-code';
const MEMBER_HOME_BASE = '/api/v1/member';
/** The workplace picker's search, for a member (Story 6.36a) and for a field worker (Story 13.9). */
export interface WorkplaceSearchParams {
  readonly district: string;
  readonly kind: WorkplaceKindWire;
  readonly q?: string;
  readonly limit?: number;
  readonly cursor?: string;
}
function workplaceSearchQuery(params: WorkplaceSearchParams): string {
  const search = new URLSearchParams({ district: params.district, kind: params.kind });
  if (params.q !== undefined && params.q.trim() !== '') search.set('q', params.q.trim());
  if (params.limit !== undefined) search.set('limit', String(params.limit));
  if (params.cursor !== undefined) search.set('cursor', params.cursor);
  return search.toString();
}
const REGISTRATION_DRAFT_PATH = '/api/v1/member/registration-draft';
const WORKER_REGISTRATIONS_PATH = '/api/v1/field-worker/me/registrations';
const CONTRIBUTION_BASE = '/api/v1/member/contribution';
const LIFE_EVENTS_BASE = '/api/v1/member/life-events';
const WITHDRAWAL_BASE = '/api/v1/member/withdrawal';
const DATA_EXPORT_BASE = '/api/v1/member/data-export';
const WA_OPT_IN_BASE = '/api/v1/member/wa-opt-in';
const TELEGRAM_OPT_IN_BASE = '/api/v1/member/telegram-opt-in';
const POOL_ONBOARDING_BASE = '/api/v1/member/pool-onboarding-tutorial';
const RTBF_BASE = '/api/v1/member/rtbf';
const CLAIMS_BASE = '/api/v1/member/claims';

/**
 * The shared fetch/error-envelope/response-validation machinery, factored out so a focused
 * client (e.g. `createMemberClaimClient`) can reuse it WITHOUT instantiating the full
 * `createMemberAuthClient` surface (kyc/nominee/medical/terms/data-export/…) just to reach
 * a handful of methods.
 */
function createApiCallers(opts: MemberAuthClientOptions) {
  const doFetch = opts.fetchImpl ?? globalThis.fetch;
  const base = opts.baseUrl.replace(/\/$/, '');

  async function call<T>(
    path: string,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    body: unknown,
    auth = false,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'POST',
    bearerOverride?: string,
    /** Extra request headers (Story 10.26 — `Idempotency-Key` rides a HEADER, never the body).
     *  Applied BEFORE `authorization`/`content-type`, so it can never override either. */
    extraHeaders?: Record<string, string>,
    /** Story 6.36a — aborts the request (TanStack Query's per-query signal: a superseded search is CANCELLED). */
    signal?: AbortSignal,
  ): Promise<T> {
    const headers: Record<string, string> = { ...extraHeaders };
    if (method !== 'GET') headers['content-type'] = 'application/json';
    // An explicit bearer (e.g. the one-shot signup_continuation token) wins over the
    // stored access token — signup-create runs BEFORE a member session exists.
    if (bearerOverride) {
      headers['authorization'] = `Bearer ${bearerOverride}`;
    } else if (auth && opts.getAccessToken) {
      const token = await opts.getAccessToken();
      if (token) headers['authorization'] = `Bearer ${token}`;
    }
    const res = await doFetch(`${base}${path}`, {
      method,
      headers,
      ...(method === 'GET' ? {} : { body: JSON.stringify(body ?? {}) }),
      ...(signal ? { signal } : {}),
    });
    if (!res.ok) {
      let code = `http.${res.status}`;
      let message = res.statusText || 'Request failed';
      let details: unknown;
      try {
        const env = (await res.json()) as ErrorEnvelope;
        if (env.error?.code) code = env.error.code;
        if (env.error?.message) message = env.error.message;
        if (env.error?.details !== undefined) details = env.error.details;
      } catch {
        // Non-JSON body — keep the status-derived defaults.
      }
      throw new ApiError(res.status, code, message, details);
    }
    if (res.status === 204) return undefined as T;
    return schema.parse(await res.json());
  }

  /**
   * Binary variant of `call` for the data-export ZIP download (Story 3.11) — the response body is an
   * `application/zip` stream, NOT JSON, so it must NOT be `.json()`-parsed. Preserves the SAME
   * error-envelope handling (an error response IS JSON), so a missing step-up elevation still surfaces
   * as `ApiError` with `error.code === 'auth.step_up_required'` (the client keys on the CODE, not the
   * bare 403 — the 3.9/3.10 step-up lesson). Returns the raw `ArrayBuffer`.
   */
  async function callBinary(path: string): Promise<ArrayBuffer> {
    const headers: Record<string, string> = {};
    if (opts.getAccessToken) {
      const token = await opts.getAccessToken();
      if (token) headers['authorization'] = `Bearer ${token}`;
    }
    const res = await doFetch(`${base}${path}`, { method: 'GET', headers });
    if (!res.ok) {
      let code = `http.${res.status}`;
      let message = res.statusText || 'Request failed';
      let details: unknown;
      try {
        const env = (await res.json()) as ErrorEnvelope;
        if (env.error?.code) code = env.error.code;
        if (env.error?.message) message = env.error.message;
        if (env.error?.details !== undefined) details = env.error.details;
      } catch {
        // Non-JSON error body — keep the status-derived defaults.
      }
      throw new ApiError(res.status, code, message, details);
    }
    return res.arrayBuffer();
  }

  /**
   * Multipart variant of `call` (Story 6.5) — POSTs a `FormData` body (a file upload). Does NOT set
   * `content-type` (the fetch impl derives the multipart boundary from the FormData). Same
   * auth-bearer + error-envelope handling as `call`, so a 409/415/413 surfaces as an `ApiError` the
   * caller keys on by `error.code`. Parses a JSON response against `schema`. `extraHeaders` (Story
   * 10.2 review-hardening) merges additional request headers — e.g. `x-turnstile-token` /
   * `idempotency-key`, sent as headers rather than form fields so the server can gate on them
   * before it ever parses the multipart body.
   */
  async function callMultipart<T>(
    path: string,
    schema: z.ZodType<T, z.ZodTypeDef, unknown>,
    form: FormData,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const headers: Record<string, string> = { ...extraHeaders };
    if (opts.getAccessToken) {
      const token = await opts.getAccessToken();
      if (token) headers['authorization'] = `Bearer ${token}`;
    }
    const res = await doFetch(`${base}${path}`, { method: 'POST', headers, body: form });
    if (!res.ok) {
      let code = `http.${res.status}`;
      let message = res.statusText || 'Request failed';
      let details: unknown;
      try {
        const env = (await res.json()) as ErrorEnvelope;
        if (env.error?.code) code = env.error.code;
        if (env.error?.message) message = env.error.message;
        if (env.error?.details !== undefined) details = env.error.details;
      } catch {
        // Non-JSON error body — keep the status-derived defaults.
      }
      throw new ApiError(res.status, code, message, details);
    }
    return schema.parse(await res.json());
  }

  return { call, callBinary, callMultipart };
}

export function createMemberAuthClient(opts: MemberAuthClientOptions) {
  const { call, callBinary, callMultipart } = createApiCallers(opts);

  return {
    /** Request a login OTP for a mobile (enumeration-safe — always resolves). */
    requestOtp(mobile: string): Promise<OtpRequestResult> {
      return call(`${MEMBER_BASE}/otp/request`, MemberOtpRequestResponse, { mobile });
    },

    /**
     * Verify the OTP → one of five answers, discriminated on `sessionType`: a member `full_session`, the member's `pariwar_select`,
     * a `signup_continuation`, or — Story 13.3a (`2026-12-07-558`, ONE login) — a `field_worker_session` or the worker's
     * `field_worker_pariwar_select`.
     */
    verifyOtp(args: MemberOtpVerifyRequest): Promise<OtpVerifyResult> {
      return call(`${MEMBER_BASE}/otp/verify`, MemberOtpVerifyResponse, args);
    },

    /** Pick a Pariwar scope (multi-membership) → full session. */
    selectPariwar(selectToken: string, pariwarId: string): Promise<FullSession> {
      return call(`${MEMBER_BASE}/otp/select-pariwar`, MemberFullSession, { selectToken, pariwarId });
    },

    /** Rotate the refresh token → a fresh full session. */
    refresh(refreshToken: string): Promise<FullSession> {
      return call(`${MEMBER_BASE}/token/refresh`, MemberFullSession, { refreshToken });
    },

    /** Revoke the current device's session (requires an access token). */
    async logout(): Promise<void> {
      await call(`${MEMBER_BASE}/logout`, MemberFullSession.optional(), {}, true);
    },

    /** Request a step-up OTP for a gated action (requires an access token). */
    stepUpRequest(actionContext: string): Promise<StepUpRequestResult> {
      return call(`${MEMBER_BASE}/step-up/request`, MemberStepUpRequestResponse, { actionContext }, true);
    },

    /** Verify a step-up OTP → elevate for its action_context (requires an access token). */
    stepUpVerify(otp: string): Promise<StepUpVerifyResult> {
      return call(`${MEMBER_BASE}/step-up/verify`, MemberStepUpVerifyResponse, { otp }, true);
    },

    // ── Signup KYC step (Story 3.3b) ────────────────────────────────────────────
    /** Begin a DigiLocker KYC pull → the authorization redirect (requires an access token). */
    kycInitiate(): Promise<KycInitiateResult> {
      return call(`${KYC_BASE}/initiate`, KycInitiateResponse, {}, true);
    },

    /** Confirm the verified DigiLocker profile → emits member.kyc_completed (auth). */
    kycConfirm(transactionId: string): Promise<KycStatusResult> {
      return call(`${KYC_BASE}/confirm`, KycStatusResponse, { transactionId }, true);
    },

    /** Submit the manual fallback (name and dob) → member.kyc_manual_fallback (auth). */
    kycManualSubmit(input: KycManualSubmitRequest): Promise<KycStatusResult> {
      return call(`${KYC_BASE}/manual`, KycStatusResponse, input, true);
    },

    /** Poll the KYC step status (transaction + member KYC standing + manual-enabled seam) (auth). */
    kycStatus(): Promise<KycStatusResult> {
      return call(`${KYC_BASE}/status`, KycStatusResponse, undefined, true, 'GET');
    },

    // ── Story 3.16 — the identity photos when DigiLocker does not work ───────────────────────────────────────────────
    /**
     * The person's own tick (storage consent) — idempotent for the current text version (auth). `for` (Story 13.9a): the consent before a field
     * worker's photos; 409 `kyc_documents.no_field_worker_photos` when none is offered any more, and nothing is recorded.
     */
    kycDocumentsConsent(locale: 'hi' | 'en', forWhat?: 'field_worker_photos') {
      return call(`${KYC_BASE}/documents/consent`, KycDocumentsConsentResponse, { locale, ...(forWhat === undefined ? {} : { for: forWhat }) }, true);
    },

    /** Story 13.9a — a 300-second link to one photo a field worker took (auth, GET). 404 when it is not offered (any more). */
    kycFieldWorkerPhotoLink(kind: IdentityDocumentKind) {
      return call(`${KYC_BASE}/documents/from-field-worker/${encodeURIComponent(kind)}`, KycFieldWorkerPhotoLinkResponse, undefined, true, 'GET');
    },

    /** Story 13.9a — "Use": the field worker's photos of these kinds become the person's own (auth). Safe to repeat; answers the photos' status. */
    kycUseFieldWorkerPhotos(kinds: readonly IdentityDocumentKind[]) {
      return call(`${KYC_BASE}/documents/from-field-worker`, KycDocumentsStatusResponse, { kinds: [...kinds] }, true);
    },

    /** The kinds already held (the app's resume) and whether the consent is the current version (auth, GET). */
    kycDocumentsStatus() {
      return call(`${KYC_BASE}/documents`, KycDocumentsStatusResponse, undefined, true, 'GET');
    },

    /**
     * ONE photo (multipart; the caller builds the `FormData` with its ONE field `file`). `kind` rides the query string and the
     * Idempotency-Key the header — ⛔ any other field (AC 5: ⛔ a number, OCR text or a barcode payload ever leaves the phone).
     * 201 `{ document_id, kind }`; refusals surface as `ApiError` (415 / 413 / 400 / 409 — key on `error.code`).
     */
    kycDocumentUpload(form: FormData, kind: IdentityDocumentKind, idempotencyKey: string) {
      return callMultipart(`${KYC_BASE}/documents?kind=${encodeURIComponent(kind)}`, KycDocumentUploadResponse, form, {
        'idempotency-key': idempotencyKey,
      });
    },

    /** Submit the typed name and date with every photo held ⇒ `pending-fee` (auth). 409 `kyc_documents.incomplete` lists the missing kinds. */
    kycDocumentsSubmit(input: KycDocumentsSubmitRequest): Promise<KycStatusResult> {
      return call(`${KYC_BASE}/documents/submit`, KycStatusResponse, input, true);
    },

    /**
     * Story 3.16a (DL4) — a JOINED member whose photos staff could not read sends the three photos held in the open set (auth).
     * ⛔ Name or date. 200 with the documents status; 409 `kyc_documents.incomplete` lists the missing kinds; 409 `kyc.not_pending`
     * when a re-send is not (or no longer) open to them.
     */
    kycDocumentsResend() {
      return call(`${KYC_BASE}/documents/resend`, KycDocumentsStatusResponse, {}, true);
    },

    /** Fetch the stored KYC profile for the confirm screen (decrypted name/dob; auth). */
    kycProfileSummary(): Promise<KycProfileSummaryResult> {
      return call(`${KYC_BASE}/profile-summary`, KycProfileSummaryResponse, undefined, true, 'GET');
    },

    /**
     * Declare 1–2 nominees (Story 3.4). The 75/25 split is server-derived from the count —
     * the client sends only name/relationship/mobile/optional-address (no percentage). Emits
     * member.nominees_declared. Returns the current NON-PII declaration summary (auth).
     */
    nomineesDeclare(input: NomineeDeclareRequest): Promise<NomineeStatusResult> {
      return call(NOMINEE_BASE, NomineeStatusResponse, input, true);
    },

    /** Read the current effective nominee declaration (NON-PII summaries; auth). */
    nomineesStatus(): Promise<NomineeStatusResult> {
      return call(NOMINEE_BASE, NomineeStatusResponse, undefined, true, 'GET');
    },

    /**
     * Submit a medical disclosure (Story 3.5). Sends the selected IMA condition codes (0..N — zero
     * is valid), the optional free-text additional context, the rendered imaListVersion, and the
     * MANDATORY concealment-denial ack. Records a consent + emits member.medical_disclosed.
     * Returns the NON-PII status (latest summary + history count; auth).
     */
    medicalDisclose(input: MedicalDiscloseRequest): Promise<MedicalStatusResult> {
      return call(MEDICAL_BASE, MedicalDisclosureStatusResponse, input, true);
    },

    /** Read the member's latest medical disclosure status (NON-PII summary + history count; auth). */
    medicalStatus(): Promise<MedicalStatusResult> {
      return call(MEDICAL_BASE, MedicalDisclosureStatusResponse, undefined, true, 'GET');
    },

    /** Read the IMA catalog + concealment-ack copy the screen renders (auth). 503 if unprovisioned. */
    medicalImaList(): Promise<ImaListResult> {
      return call(`${MEDICAL_BASE}/ima-list`, ImaListResponse, undefined, true, 'GET');
    },

    // ── First-signup member creation (Story 3.6a) ───────────────────────────────
    /**
     * Create the member from a first-signup `signup_continuation` token (Story 3.6a). The token is
     * sent as the Authorization bearer (NOT a member session — none exists yet); the body re-sends
     * the `mobile` (the server binds it to the token's blind index) + the device. Emits
     * member.signup_initiated → pending-kyc and returns a FULL session the wizard proceeds with.
     */
    signupCreate(continuationToken: string, input: MemberSignupCreateRequest): Promise<FullSession> {
      return call(`${MEMBER_BASE}/signup/create`, MemberFullSession, input, false, 'POST', continuationToken);
    },

    // ── Member-facing Terms & Conditions (Story 3.6a) ───────────────────────────
    /** Fetch the current effective T&C for the member's Pariwar (auth). 503 if unprovisioned. */
    memberTerms(locale: MemberTermsLocale): Promise<MemberTermsResult> {
      return call(`${TERMS_BASE}?locale=${locale}`, MemberTermsResponse, undefined, true, 'GET');
    },

    /** Accept the current effective T&C → records a tc_acceptance consent (auth). */
    memberTermsAccept(input: MemberTermsAcceptRequest): Promise<MemberTermsAcceptResult> {
      return call(`${TERMS_BASE}/accept`, MemberTermsAcceptResponse, input, true);
    },

    // ── "Did someone help you register?" (Story 3.15) ──────────────────────────
    /** Whether a helper's code is already recorded for the session's member — the signup step skips when it is (auth). */
    assistedCodeStatus(): Promise<MemberAssistedCodeStatusResult> {
      return call(ASSISTED_CODE_PATH, MemberAssistedCodeStatusResponse, undefined, true, 'GET');
    },

    /**
     * Record the 6-digit code the person who helped gave the member (auth). 201 / 200 → `{ recorded: true }` (the answer names
     * ⛔ worker); 422 `attribution.code_not_found` — nobody holds it; 409 — past signup or a different code recorded; 400 — not
     * 6 digits. Errors arrive as `ApiError` (`status`, `code`).
     */
    assistedCodeRecord(code: string): Promise<MemberAssistedCodeResult> {
      return call(ASSISTED_CODE_PATH, MemberAssistedCodeResponse, { code }, true);
    },

    // ── Signup ₹110 Vyawastha Shulk (Story 3.6b) ────────────────────────────────
    /**
     * Build the server-constructed UPI Intent for the ₹110 signup fee (Story 3.6b). The VPA + amount
     * are resolved server-side (never client-named); returns the upi:// URL to hand off to the OS UPI
     * app + the `tr` idempotency nonce for the confirm step (auth). 503 if the trust VPA is unconfigured.
     */
    vyawasthaShulkIntent(): Promise<VyawasthaShulkIntentResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/intent`, VyawasthaShulkIntentResponse, undefined, true);
    },

    /**
     * Self-attest the UTR after returning from the UPI app (Story 3.6b). ALWAYS persists the AR-67
     * receipt; emits the joining event + member.lock_in_entered ONLY when the 5-condition lock-in gate
     * passes (else `outstanding` names the incomplete steps). Story 3.17 — the joining event is
     * member.vyawastha_shulk_paid where the joining fee is REQUIRED in the member's Pariwar (or the switch
     * cannot be read), and member.joining_submitted while it is OPTIONAL (a payer's Confirm is their
     * Submit). Story 3.17a — from grace or lapsed it also returns the member to active; 409 `vyawastha_shulk.utr_already_used` when
     * the reference is somebody else's, or this member's own old payment. ⛔ code is captured here (Story 3.15 moved it to `assistedCodeRecord`). Idempotent on `tr` (auth).
     */
    vyawasthaShulkConfirm(input: VyawasthaShulkConfirmRequest): Promise<VyawasthaShulkConfirmResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/confirm`, VyawasthaShulkConfirmResponse, input, true);
    },

    /**
     * Story 3.17 — "Continue without paying": finish joining WITHOUT a payment while the joining fee is
     * optional in the member's Pariwar. Emits member.joining_submitted + member.lock_in_entered when the
     * four other lock-in gate conditions hold (else `outstanding`); stores no receipt. 409
     * `vyawastha_shulk.fee_required` where the fee is required; 503 `vyawastha_shulk.fee_switch_unavailable`
     * when the switch cannot be read. The body is `{}` (`call()` sends it on every non-GET) (auth).
     */
    vyawasthaShulkSubmit(): Promise<VyawasthaShulkSubmitResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/submit`, VyawasthaShulkSubmitResponse, undefined, true);
    },

    /** Read the member's signup-fee paid / lock-in status, and (Story 3.17) whether the fee is optional (auth). */
    vyawasthaShulkStatus(): Promise<VyawasthaShulkStatusResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/status`, VyawasthaShulkStatusResponse, undefined, true, 'GET');
    },

    /**
     * Story 3.19b (Decision `2026-12-23-620`; `-621` DL1 A, DL2 A) — may Home show the three fee cards? `{ feeCards: false }`
     * exactly while a death report stands against the member. The phone shows a fee card only on a fresh `true` (the gate,
     * `useFeeCardsGate`). The body is `.strict()`-parsed (a new key THROWS — the key set is frozen). `signal` aborts the request
     * (the app's read timeout) (auth). ⛔ Records anything.
     */
    vyawasthaShulkHomeCards(signal?: AbortSignal): Promise<VyawasthaShulkHomeCardsResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/home-cards`, VyawasthaShulkHomeCardsResponse, undefined, true, 'GET', undefined, undefined, signal);
    },

    /**
     * Story 3.18 (DL3) — the step the member stopped at while joining, or `{ nextStep: null }` once they have joined (or are
     * terminal). The Home card "Finish joining" opens it. The body is `schema.parse`d — an unknown step THROWS (the card hides,
     * DL5) (auth). ⛔ Records anything.
     */
    memberJoiningNextStep(): Promise<MemberJoiningNextStepResult> {
      return call(`${MEMBER_HOME_BASE}/joining/next-step`, MemberJoiningNextStepResponse, undefined, true, 'GET');
    },

    // ── A registration a field worker started for this person (Story 13.9) ───────
    /** The person's one draft: `none`, `undecided` (no contents), `stopped`, or `accepted` with what they have not sent themselves (auth). */
    registrationDraft(signal?: AbortSignal): Promise<MemberRegistrationDraft> {
      return call(REGISTRATION_DRAFT_PATH, MemberRegistrationDraft, undefined, true, 'GET', undefined, undefined, signal);
    },
    /** Continue. Safe to repeat. ⚠ A timeout is an UNKNOWN outcome: read the draft again before showing an error (auth). */
    acceptRegistrationDraft(): Promise<RegistrationDraftAcceptResponse> {
      return call(`${REGISTRATION_DRAFT_PATH}/accept`, RegistrationDraftAcceptResponse, {}, true);
    },
    /** "This wasn't me". `nothing_to_delete`: ⛔ say anyone was told (auth). */
    refuseRegistrationDraft(): Promise<RegistrationDraftDeleteResponse> {
      return call(`${REGISTRATION_DRAFT_PATH}/not-me`, RegistrationDraftDeleteResponse, {}, true);
    },
    /** "Join by myself", for one the worker stopped; tells nobody. 409 `registration_draft.not_stopped`: read it again (auth). */
    dismissRegistrationDraft(): Promise<RegistrationDraftDeleteResponse> {
      return call(`${REGISTRATION_DRAFT_PATH}/dismiss`, RegistrationDraftDeleteResponse, {}, true);
    },

    // ── Annual renewal (Story 3.8) ──────────────────────────────────────────────
    /**
     * Read the member's canonical renewal status — the FR-12A `vyawastha_shulk_status` payload
     * (`paid_through`, `days_until_lapse`, `in_renewal_grace`, `grace_remaining_days`). Computed live
     * server-side (≤60s fresh). Backs the home-screen renewal widget. Story 3.17a — the day counts can be set while `paid_through` is
     * null (a member who never paid, in grace or lapsed) (auth).
     */
    vyawasthaShulkRenewalStatus(): Promise<VyawasthaShulkRenewalStatusResult> {
      return call(
        `${VYAWASTHA_SHULK_BASE}/renewal-status`,
        VyawasthaShulkRenewalStatusResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Build the server-constructed UPI Intent for the annual renewal fee (Story 3.8) — mirrors the
     * signup intent (server-authoritative VPA + amount) with the renewal `tn` grammar. 503 if the trust
     * VPA is unconfigured (auth).
     */
    vyawasthaShulkRenewIntent(): Promise<VyawasthaShulkIntentResult> {
      return call(`${VYAWASTHA_SHULK_BASE}/renew/intent`, VyawasthaShulkIntentResponse, undefined, true);
    },

    /**
     * Self-attest the UTR after returning from the UPI app to complete a renewal (Story 3.8). Persists a
     * renewal receipt + emits member.vyawastha_shulk_paid (kind: renewal) — NO lock-in gate, NO re-lock-in.
     * Idempotent on `tr` (`renewed` is false on a re-confirm). 409 if the member is not renewable (auth).
     */
    vyawasthaShulkRenewConfirm(
      input: VyawasthaShulkConfirmRequest,
    ): Promise<VyawasthaShulkRenewalConfirmResult> {
      return call(
        `${VYAWASTHA_SHULK_BASE}/renew/confirm`,
        VyawasthaShulkRenewalConfirmResponse,
        input,
        true,
      );
    },

    // ── Home-screen lock-in clock widget (Story 3.7) ────────────────────────────
    /**
     * Read the member's lock-in clock for the topmost home-screen widget (Story 3.7). Returns the
     * current lifecycle `state` always, plus the `lockIn` clock figures (countdown + clause ref +
     * unlock date) when `state === 'lock-in'` (else `lockIn` is null and the widget self-suppresses).
     * Server-authoritative (`daysRemaining` / `unlockDate` computed server-side) (auth).
     */
    memberLockInStatus(): Promise<MemberLockInStatusResult> {
      return call(`${MEMBER_HOME_BASE}/lock-in-status`, MemberLockInStatusResponse, undefined, true, 'GET');
    },

    // ── The member's "could not confirm" notice (Story 3.13a) ───────────────────
    /**
     * Read the member's own identity-check notice (Story 3.13a, DL5): `{ notice: { reason } }` while staff could ⛔ confirm
     * their typed-in identity and they still await a check, else `{ notice: null }`. The reason code ONLY (N3) — the body
     * is `schema.parse`d, so an unknown reason THROWS (the card hides; `3.13a-G3`) (auth). ⛔ Records anything.
     */
    memberIdentityCheckNotice(): Promise<MemberIdentityCheckNoticeResult> {
      return call(`${MEMBER_HOME_BASE}/identity-check-notice`, MemberIdentityCheckNoticeResponse, undefined, true, 'GET');
    },

    // ── Is there an offers section on the home right now? (Story 12.4) ─────────────
    /**
     * Story 12.4 (Decision `2026-12-02-542` QE1 B, QE10) — `{ offers: true }` only when the member's offers section would show
     * something; `{ offers: false }` otherwise (nothing to show, or a member the Trust shows no offers to — the same answer). The phone
     * mounts the offers section, and calls any offer route, only on a fresh `true`. ⚠ On `memberAuth`, ⛔ on the offers client: this is
     * the gate IN FRONT of the offer routes. The body is `.strict()`-parsed (a new key THROWS — the key set is frozen). `signal` aborts
     * the request (the app's read timeout) (auth). ⛔ Records anything.
     */
    memberHomeSections(signal?: AbortSignal): Promise<MemberHomeSectionsResult> {
      return call(`${MEMBER_HOME_BASE}/home-sections`, MemberHomeSectionsResponse, undefined, true, 'GET', undefined, undefined, signal);
    },

    // ── The member's own invite link (Story 13.7) ────────────────────────────────
    /**
     * Story 13.7 (`2026-12-25-640`) — the session member's ONE invite link, their own full name and the Pariwar's names, or
     * `{ invite: null }` when there is no link to give (the answer never says why). The body is ALWAYS `{}`: ⛔ a contact, a number or a
     * channel is ever sent (I2). Repeatable. `signal` is the caller's own abort signal (the app passes its query's; ⛔ aborted at
     * the app's 3-second wait — a late answer is still used) (auth).
     */
    memberInviteLink(signal?: AbortSignal): Promise<MemberInviteLinkResult> {
      return call(`${MEMBER_HOME_BASE}/invite-link`, MemberInviteLinkResponse, {}, true, 'POST', undefined, undefined, signal);
    },

    // ── The member's chosen app language (Story 6.35) ────────────────────────────
    /** Read the member's recorded app language (`null` until they change it) and their Pariwar's default (auth). ⛔ Records anything. */
    memberLanguage(): Promise<MemberLanguageResult> {
      return call(`${MEMBER_HOME_BASE}/language`, MemberLanguageResponse, undefined, true, 'GET');
    },
    /**
     * Record the member's EXPLICIT choice of app language (Story 6.35, I1) — called ONLY after the member picked a language
     * different from the one shown; ⛔ on first launch, ⛔ from the device language (auth).
     */
    memberLanguageSet(locale: MemberLanguageLocale): Promise<MemberLanguageResult> {
      return call(`${MEMBER_HOME_BASE}/language`, MemberLanguageResponse, { locale }, true, 'PUT');
    },

    // ── This phone's address for app notifications (Story 5.15) ──────────────────
    /**
     * Register the address at which Google reaches this phone, for the signed-in member (`POST /api/v1/member/device-tokens`, Story 5.2). One
     * active address for each member and platform: a new one replaces the old. ⛔ The address is Tier-1: never log it, and no error of this
     * call carries it (auth).
     */
    registerPushDevice(body: DeviceTokenRegisterRequest): Promise<DeviceTokenRegisterResult> {
      return call(`${MEMBER_HOME_BASE}/device-tokens`, DeviceTokenRegisterResponse, body, true);
    },

    // ── My Pool card (Story 8.2 — the first Epic-8 SURFACE) ──────────────────────
    /**
     * Read the server-authoritative My Pool home-card model — the topmost `<ActiveContributionCard>`.
     * Returns the fully-resolved card (pool shortform + deceased-member family + snapshotted amount +
     * days-remaining + confirmed-only progress + the optional staged fixed-amount transition line of
     * Story 8.15) ONLY for an `active` member assigned to a pool whose cycle alert is `live`;
     * `{ assigned: false }` for every other case (the widget self-suppresses). Server-authoritative — the client resolves nothing (auth).
     */
    memberActiveContribution(): Promise<ActiveContributionCardResult> {
      return call(
        `${MEMBER_HOME_BASE}/active-contribution`,
        ActiveContributionCardResponse,
        undefined,
        true,
        'GET',
      );
    },

    // ── Live Contributor List (Story 8.3 — the confirmed-contributor rows + aggregate pending) ─────────
    /**
     * Read the server-authoritative Live Contributor List — the `<PoolContributorList>` view the My Pool
     * card links to. Returns the pool identity + the RECONCILIATION-CONFIRMED contributor rows (first-name
     * + last-initial, PII-shielded; legitimately empty until Epic 9's producer lands) + the AGGREGATE
     * pending signal (count + percentage, NO member identity — D3) ONLY for an `active` member assigned to
     * a pool whose cycle alert is `live`; `{ assigned: false }` for every other case (the view
     * self-suppresses). Server-authoritative — the client resolves nothing about confirmation status (auth).
     * ⚠ SUPERSEDED 2026-09-19 by Story 11b.21 (`#decision-2026-09-19-224`): rows are `{ name: string | null }`
     * — the MODE-RESOLVED name, or `null` for a withheld one kept in position (`2026-09-18-222`).
     */
    memberPoolContributors(): Promise<PoolContributorListResult> {
      return call(
        `${MEMBER_HOME_BASE}/pool-contributors`,
        PoolContributorListResponse,
        undefined,
        true,
        'GET',
      );
    },

    // ── Nominee Console (Story 9.1 — the FIRST Epic-9 surface: the gate + pool identity + takeover verdict) ─
    /**
     * Read the server-authoritative Nominee Console model — Sunita's `<NomineeConsole>` surface. Returns the
     * fully-resolved console (pool identity + the staff-takeover-by-day-N verdict + poolOpen/lastUpdated
     * timestamps) ONLY for a validated nominee with an ACTIVE (`live`, or `closed` and still checked) pool; `{ isNominee: false }` for
     * every other case. Server-authoritative — the client resolves nothing
     * about nominee-hood or takeover eligibility (auth).
     */
    memberNomineeConsole(): Promise<NomineeConsoleResult> {
      return call(
        `${MEMBER_HOME_BASE}/nominee-console?with=accounts`, // this app knows the fields (`NomineeConsoleQuery`)
        NomineeConsoleResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Does this account have a statement page (Story 7.25)? The same address, ⛔ without `with=`: the answer has no account number and the server decrypts
     * nothing for it. Home asks this for every member (auth).
     */
    memberNomineeConsoleEntry(): Promise<NomineeConsoleResult> {
      return call(`${MEMBER_HOME_BASE}/nominee-console`, NomineeConsoleResponse, undefined, true, 'GET');
    },

    /**
     * Upload a bank statement for reconciliation (Story 9.3; session, no code: Story 7.25). The
     * nominee's Ravi-mode session resolves the pool server-side. The caller builds the `FormData` with the
     * picked file (RN: `{ uri, name, type }` appended as `file`). A locked file's password is a form field
     * (`BANK_STATEMENT_PASSWORD_FIELD`), appended BEFORE the file — ⛔ never part of the address. `accountRank`: which of the family's
     * accounts it is from, as the console lists them (Story 7.18) — ⛔ never its number. Returns `{ outcome: 'parsed', summary }` (read, and it proved its
     * reading) OR `{ outcome: 'fallback', fallback }` (a real file a person will read — NOT an error). A
     * 400/413/422/503 surfaces as `ApiError`: key on `error.code` (`BANK_STATEMENT_REFUSALS`).
     */
    memberUploadBankStatement(
      form: FormData,
      accountRank?: 1 | 2,
    ): Promise<BankStatementUploadResult> {
      const qs = accountRank === undefined ? '' : `?account_rank=${accountRank}`;
      return callMultipart(
        `${MEMBER_HOME_BASE}/reconciliation/statements${qs}`,
        BankStatementUploadResponse,
        form,
      );
    },

    // ── Self-verify recovery (Story 9.7 — the FR-32 screenshot upload + the <SelfVerifySurface> read) ────
    /**
     * Read the member's OWN self-verify recovery state for a pool (Story 9.7). Returns `{ mismatch, reason,
     * screenshotUploaded, status }` (default / uploaded / resolved) — the state the `<SelfVerifySurface>`
     * renders. Member-scoped (FR-12A). Fail-soft to the neutral default server-side (never a 500). The 5th
     * `'GET'` arg is REQUIRED (`call` defaults to POST) (auth).
     */
    memberSelfVerifyState(poolId: string): Promise<SelfVerifyStateResult> {
      return call(
        `${MEMBER_HOME_BASE}/self-verify/${encodeURIComponent(poolId)}`,
        SelfVerifyStateResponse,
        undefined,
        true,
        'GET',
      );
    },
    /**
     * Upload a self-verify payment screenshot (Story 9.7; FR-32 — the ONE budgeted friction surface).
     * Accepted ONLY for a pool where the member has an unresolved mismatch, OR the explicit "Trouble with
     * UTR?" fallback (`fallback: true`). The caller builds the `FormData` with the picked file (RN:
     * `{ uri, name, type }` appended as `file`); `poolId` (+ optional `fallback`) ride the querystring.
     * Returns `{ status: 'uploaded' }` on success (PURE EVIDENCE INTAKE — a screenshot NEVER confirms/remaps,
     * AC4). A 413/400/503 surfaces as `ApiError` (key on `error.code` for Pattern-4 copy) (auth).
     */
    memberUploadSelfVerifyScreenshot(
      form: FormData,
      poolId: string,
      opts: { fallback?: boolean } = {},
    ): Promise<SelfVerifyScreenshotUploadResult> {
      const qs = `?pool_id=${encodeURIComponent(poolId)}${opts.fallback ? '&fallback=true' : ''}`;
      return callMultipart(
        `${MEMBER_HOME_BASE}/self-verify/screenshot${qs}`,
        SelfVerifyScreenshotUploadResponse,
        form,
      );
    },

    // ── Yogdaan Bahi contribution history (Story 8.6 — the member's OWN contribution passbook) ───────────
    /**
     * Read the server-authoritative Yogdaan Bahi — the member's OWN contribution history (FR-12A
     * self-view). Returns `{ rows, totalInr, missedCycles }`: one row per the member's attested
     * contribution (date, deceased-family first-name + last-initial, pool letter/name, canonical id,
     * cycle ref, snapshotted amount, the honestly-derived four-state `status`, and the Contribution-Note
     * availability flag), newest-first; legitimately `{ rows: [], totalInr: 0, missedCycles: [] }` for a
     * member who has attested nothing. Member-scoped + PII-shielded — the client resolves nothing. The
     * 5th `'GET'` arg is REQUIRED (`call` defaults to POST, which would misfire against the
     * `r.get(...)`-registered route) (auth).
     *
     * ⚖ `missedCycles` (Story 10.27) is a SEPARATE collection, never part of `rows`: assigned-and-closed
     * cycles for which the record holds no matched contribution. It is EPISTEMIC — a statement about
     * what the record contains, never about the member — and `[]` means "render nothing", never "you are
     * clear" (it is also what absent projection coverage returns).
     */
    memberContributionHistory(): Promise<ContributionHistoryResult> {
      return call(
        `${MEMBER_HOME_BASE}/contribution-history`,
        ContributionHistoryResponse,
        undefined,
        true,
        'GET',
      );
    },

    // ── ⭐⭐ The MEMBER'S DRIVE LIST (Story 11b.15 — the fourth tab's read) ─────────────────────────────
    /**
     * Read every Sahyog Drive in the member's OWN Pariwar — the one collecting now, the ones finished,
     * and the ones fully checked (pool states `live` · `closed` · `settled`). One bounded page,
     * newest-first with the live drive at the top.
     *
     * ⚠⛔ **THERE IS ⛔ NO `pariwarId` ARGUMENT, AND ADDING ONE WOULD BE THE DEFECT.** The scope comes
     * from the SESSION, server-side (`2026-09-04-196`; family 12 forbids scoping a member read by a
     * client-supplied id). ⛔ A caller cannot ask for another Pariwar's drives, by construction.
     *
     * ⭐ Each row carries **at least as much** as the PUBLIC Sahyog Drive index shows for the same
     * drive (`2026-09-04-189` cl.3 — *a member must see MORE than the public, and never less*, scoped
     * by `-195` cl.1 to the drive data class). ⛔ `spawned` drives are EXCLUDED: a spawned pool follows
     * an approved claim before contributions open, so listing it would disclose a death and its claim
     * approval to the whole Pariwar earlier than any surface does today.
     *
     * ⚠ Two values are stage-gated to **LIVE** rows, mirroring the public wire exactly:
     * `confirmedPercentage` (Trustee-ratified `2026-09-08-207` cl.1) and `driveTargetInr` (लक्ष्य,
     * `-204` cl.2's ruled slot). ⭐ `driveTargetInr` is present ⛔ ONLY where a `super_admin` has
     * switched **`reveal_to_members`** ON for the Pariwar (`#decision-2026-09-09-211`), and the key is
     * **ABSENT** rather than `null` when withheld — ⇒ ⛔ absent for every Pariwar at launch, which is
     * correct rather than a gap.
     *
     * ⚠⛔ **IT IS ⛔ NOT FAIL-SOFT.** Unlike its member-pool siblings, a read failure throws rather than
     * resolving to an empty list: the surface ratifies empty · loading · error as three DISTINCT
     * states, and a silently empty list would tell a member their Pariwar has run no drives when the
     * truth is that we could not load them.
     *
     * The 5th `'GET'` arg is REQUIRED (`call` defaults to POST, which would misfire against the
     * `r.get(...)`-registered route) (auth).
     */
    memberDriveList(params?: { page?: number; limit?: number }): Promise<MemberDriveListResult> {
      const search = new URLSearchParams();
      if (params?.page !== undefined) search.set('page', String(params.page));
      if (params?.limit !== undefined) search.set('limit', String(params.limit));
      const qs = search.toString();
      return call(
        `${MEMBER_HOME_BASE}/drive-list${qs === '' ? '' : `?${qs}`}`,
        MemberDriveListResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * ⭐⭐ **THE MEMBER'S VIEW OF ONE DRIVE** — Story 11b.17. Everything the PUBLIC Sahyog Vivran page
     * shows for that drive, ⭐ **PLUS the nominee's complete, UNMASKED banking coordinates**, which the
     * public page has carried ⛔ NONE of since story A (`11b-11`) withdrew them. `2026-09-04-190`
     * **cl.3** as scoped by **`-199`**: ⭐ **any authenticated member, any drive in their OWN Pariwar.**
     *
     * ⚠⛔⛔ **ADDRESSED BY THE DRIVE'S OPAQUE PUBLIC TOKEN AND BY ⛔ NOTHING ELSE** (`2026-09-03-184`
     * **(B)**, Trustee-ratified). ⛔⛔ The client ⛔ **NEVER** derives this address from
     * `poolCanonicalIdentifier` — that identifier is a MONOTONIC per-(pariwar, month) counter and
     * reconstructing an address from it would re-create the guessability 11b.10 D2 removed, on the one
     * surface where the walk reaches five decrypted Tier-1 fields per account.
     *
     * ⚠⛔ **A NEW METHOD ON A NEW ROUTE, AND ⛔ NOT A WIDER `memberDriveList`.** `MemberDriveListEntry`
     * is `.strict()` and `call` below uses a throwing `schema.parse`, so ⛔ one field added to the LIST
     * entry would blank the whole fourth tab for every member on an installed build older than the API
     * release. ⭐ A new route is invisible to an older build.
     *
     * ⚠ **404 COLLAPSES FIVE CASES DELIBERATELY** — no such drive · not visible at this surface's
     * predicate (a `spawned` pool) · a malformed token · a REAL drive addressed with a WRONG token ·
     * **another Pariwar's drive**. ⛔ A caller must ⛔ not try to distinguish them and must ⛔ not report
     * them differently to the member: a response that separated them would be an **enumeration
     * oracle**, and that is exactly what the token exists to close.
     *
     * The 5th `'GET'` arg is REQUIRED (`call` defaults to POST, which would misfire against the
     * `r.get(...)`-registered route) (auth).
     */
    memberDriveDetail(driveToken: string): Promise<MemberDriveDetailResult> {
      return call(
        `${MEMBER_HOME_BASE}/drive-detail/${encodeURIComponent(driveToken)}`,
        MemberDriveDetailResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Story 11b.5c (MC1 / MC7, `2026-10-31-432` R1 A) — the family memorial for ONE drive, shown on the drive screen beside the
     * dead member's name. Its OWN route and contract (⛔ never a field on the drive detail, which is `.strict()`), so a fault here
     * costs the memorial section only. `familyMemorial: null` for every hidden case (the member can ⛔ not tell them apart); a drive
     * ⛔ not visible to this member is the one 404. The 5th `'GET'` arg is REQUIRED (`call` defaults to POST) (auth).
     */
    memberDriveMemorial(driveToken: string): Promise<MemberDriveMemorialResult> {
      return call(
        `${MEMBER_HOME_BASE}/drive-detail/${encodeURIComponent(driveToken)}/memorial`,
        MemberDriveMemorialResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Download the Yogdaan Pratigya (Contribution Note) PDF for ONE of the member's OWN contributions
     * (Story 8.7). Returns the raw `ArrayBuffer` — the body is `application/pdf` bytes, NOT JSON, so it
     * must not be `.json()`-parsed (the Story 3.11 data-export `callBinary` precedent; the caller writes
     * it to a cache file and hands it to the OS share sheet).
     *
     * Generated on demand, server-side, and persisted nowhere — the same contribution regenerates an
     * equivalent Note whenever it is opened. Hard-scoped to the caller's own contributions: another
     * member's `contributionId` throws `ApiError` with `error.code === 'contribution_note.not_found'`
     * (a 404), which is also what an unknown id gives — the two are deliberately indistinguishable.
     * Rate-limited per member (a PDF render is far more expensive than any other member read), so a
     * burst surfaces as `rate_limit.exceeded` (auth).
     */
    memberContributionNote(contributionId: string): Promise<ArrayBuffer> {
      return callBinary(`${MEMBER_HOME_BASE}/contribution-note/${encodeURIComponent(contributionId)}`);
    },

    // ── UPI Intent + UTR self-attestation (Story 8.4 — the FIRST Epic-8 WRITE) ──────────────────────────
    /**
     * Build the server-authoritative UPI Intent for a pool contribution (Story 8.4). Resolves the member's
     * assigned live pool → the nominee VPA (server-side) → the amount-locked `upi://pay` URL with the
     * DETERMINISTIC `tr`. Returns `{ available: true, upiUrl, tr, amountInr, vpa, account }` to hand off to
     * the OS UPI app — OR the first-class `{ available: false, reason }` fail-soft (no VPA collected yet /
     * unassigned; the calm "not available yet — Get help" path, D1). `account` optionally switches to
     * nominee #2 (FR-27). The client names NOTHING about the payment (R4) (auth).
     */
    memberContributionIntent(input?: ContributionIntentRequest): Promise<ContributionIntentResult> {
      return call(`${CONTRIBUTION_BASE}/intent`, ContributionIntentResponse, input ?? {}, true);
    },

    /**
     * Read the donor-facing nominee payment destinations for the member's assigned live pool (Story 9.9).
     * Returns `{ available: true, accounts, myContribution }` — up to two EQUAL bank accounts (bank-name
     * label + nominee name + full account#/IFSC + `vpaPresent`), stable order by `rank` (identity, NOT a
     * priority; the donor chooses) — OR the first-class `{ available: false, reason }` absence (unassigned /
     * accounts_not_collected). Member-scoped; the client resolves nothing. The 5th `'GET'` arg is REQUIRED
     * (`call` defaults to POST, which would misfire against the `r.get(...)`-registered route) (auth).
     */
    memberNomineeAccounts(): Promise<NomineeAccountsResult> {
      return call(`${CONTRIBUTION_BASE}/nominee-accounts`, NomineeAccountsResponse, undefined, true, 'GET');
    },

    /**
     * Self-attest the UTR after returning from the UPI app (Story 8.4) — records a member CLAIM (the yellow
     * pill), NOT a confirmed payment. The server recomputes `tr` from (memberId, alertId) and appends an
     * idempotent `contribution.utr-attested` event; a re-paste for the same (member, alert) records ONE
     * attestation (`idempotent: true`). Returns the member's OWN `myContribution: 'attested'` state — NO
     * aggregate/confirmed count. Never flips green (that is Epic 9's exclusive reconciliation) (auth).
     */
    memberContributionAttest(input: ContributionAttestRequest): Promise<ContributionAttestResult> {
      return call(`${CONTRIBUTION_BASE}/attest`, ContributionAttestResponse, input, true);
    },

    /**
     * Record the member's self-classified UPI failure mode for analytics tuning (Story 8.5 — the UPI Failure
     * Coach). Best-effort / FIRE-AND-FORGET: the call site does NOT await/block on it (the coach must never
     * be gated on telemetry). "Anonymous" is enforced by the contract — the request carries the `mode` enum
     * and NOTHING ELSE (no free-text, no UTR/tr/amount/VPA), and the server keys the audit action on the mode
     * alone. The route returns 204 (no body), so `call` short-circuits before the throwaway schema is ever
     * parsed (the `logout` / pool-onboarding idiom) (session; auth).
     */
    async reportUpiFailure(mode: UpiFailureMode): Promise<void> {
      await call(`${CONTRIBUTION_BASE}/failure`, ContributionFailureReportRequest.optional(), { mode }, true);
    },

    // ── Life Events panel (Story 3.9) ───────────────────────────────────────────
    // Self-service updates to the four life-change sub-types. The nominee + medical routes are
    // STEP-UP-gated server-side: a 403 with `error.code === 'auth.step_up_required'` drives the
    // caller through stepUpRequest('nominee_change'|'medical_change') → stepUpVerify → retry (the
    // caller keys on the error CODE, not the bare 403). Address + posting need NO step-up.
    /** Life Events nominee update — re-runs the declare service behind a step-up gate (auth). */
    lifeEventsUpdateNominees(input: NomineeDeclareRequest): Promise<NomineeStatusResult> {
      return call(`${LIFE_EVENTS_BASE}/nominees`, NomineeStatusResponse, input, true);
    },

    /**
     * Story 6.36f (MK1) — the MARKS-ONLY nominee save: each rank's mark + the `versionNo` the phone saw; the server copies the
     * stored details (⛔ a detail in the body). The same step-up gate as `lifeEventsUpdateNominees` (auth).
     */
    lifeEventsUpdateNomineeMarks(input: NomineeMarksSaveRequest): Promise<NomineeStatusResult> {
      return call(`${LIFE_EVENTS_BASE}/nominees/marks`, NomineeStatusResponse, input, true);
    },

    /** Life Events medical update — re-runs the submit service (append-only) behind a step-up gate (auth). */
    lifeEventsUpdateMedical(input: MedicalDiscloseRequest): Promise<MedicalStatusResult> {
      return call(`${LIFE_EVENTS_BASE}/medical`, MedicalDisclosureStatusResponse, input, true);
    },

    /** Life Events address update — append-only Tier-1 write; NO step-up. Returns the refreshed summary (auth). */
    lifeEventsUpdateAddress(input: AddressUpdateRequest): Promise<LifeEventsSummaryResult> {
      return call(`${LIFE_EVENTS_BASE}/address`, LifeEventsSummaryResponse, input, true);
    },

    /**
     * Life Events posting / transfer update — append-only write; NO step-up. Returns the refreshed summary (auth).
     * ⭐ Story 6.36a: the body is a CHOICE (`workplace` · `not_listed` · `retired` · and, with ⛔ imported list,
     * `district_only`) with a start date, and `idempotencyKey` rides the `Idempotency-Key` HEADER (required) — a retried
     * save with the SAME key replays the original result and writes ⛔ a second row. A domain refusal is a 422 whose
     * `error.code` is one of `WORKPLACE_REFUSAL_CODES`.
     */
    lifeEventsUpdatePosting(input: PostingUpdateRequest, opts: { idempotencyKey: string }): Promise<LifeEventsSummaryResult> {
      return call(`${LIFE_EVENTS_BASE}/posting`, LifeEventsSummaryResponse, input, true, 'POST', undefined, {
        'idempotency-key': opts.idempotencyKey,
      });
    },

    /** Story 3.20 — the member's CURRENT designation (`null` when none) — prefills the joining step and Life Events (auth). */
    lifeEventsDesignation(signal?: AbortSignal): Promise<MemberDesignationResponse> {
      return call(`${LIFE_EVENTS_BASE}/designation`, MemberDesignationResponse, undefined, true, 'GET', undefined, undefined, signal);
    },

    /**
     * Story 3.20 — record the member's designation (the joining step AND the Life Events change); NO step-up. `idempotencyKey`
     * rides the `Idempotency-Key` HEADER (required) — a retried save with the SAME key replays the first answer and writes ⛔ a
     * second row. A designation failing the rule is a 422 `life_events.designation_invalid`; once a death is reported, 409
     * `life_events.death_reported`. Answers the value as STORED (normalised).
     */
    lifeEventsUpdateDesignation(input: MemberDesignationRequest, opts: { idempotencyKey: string }): Promise<MemberDesignationResponse> {
      return call(`${LIFE_EVENTS_BASE}/designation`, MemberDesignationResponse, input, true, 'POST', undefined, {
        'idempotency-key': opts.idempotencyKey,
      });
    },

    /** Story 6.36a — the Pariwar's LISTED district spellings (+ `hasList`: ⛔ list ⇒ the free-text district box) (auth). */
    workplaceDistricts(): Promise<WorkplaceDistrictsResult> {
      return call(`${LIFE_EVENTS_BASE}/workplaces/districts`, WorkplaceDistrictsResponse, undefined, true, 'GET');
    },

    /** Story 6.36a — the picker's server-side search: one district's listed schools or offices (auth). */
    workplaceSearch(
      params: WorkplaceSearchParams,
      opts: { signal?: AbortSignal } = {},
    ): Promise<WorkplaceSearchResult> {
      return call(`${LIFE_EVENTS_BASE}/workplaces?${workplaceSearchQuery(params)}`, WorkplaceSearchResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },

    /** Story 6.36a — the member's OWN posting history, newest first (auth). */
    postingHistory(params?: { limit?: number; cursor?: string }): Promise<PostingHistoryResult> {
      const search = new URLSearchParams();
      if (params?.limit !== undefined) search.set('limit', String(params.limit));
      if (params?.cursor !== undefined) search.set('cursor', params.cursor);
      const qs = search.toString();
      return call(`${LIFE_EVENTS_BASE}/postings${qs === '' ? '' : `?${qs}`}`, PostingHistoryResponse, undefined, true, 'GET');
    },

    /**
     * Story 6.36c (AC4) — the member's "Yes" / "No" to a Pariwar Admin's suggested workplace (auth). `idempotencyKey` rides
     * the `Idempotency-Key` HEADER (required): a FRESH key per showing of the question, reused ONLY for a retry of that press.
     * "Yes" ⇒ `{ answer: 'yes', summary }` (a posting is written); "No" ⇒ `{ answer: 'no' }`. `workplaceId` is the
     * workplace the member was SHOWN (code review round 2) — a different stored suggestion ⇒ 409
     * `workplace.suggestion_changed`, nothing changed. Refusals: 404 `workplace.request_not_found`, 409
     * `workplace.request_closed` / `workplace.suggestion_stale` / `workplace.suggestion_changed`, 422
     * `workplace.start_date_invalid`.
     */
    answerWorkplaceSuggestion(requestId: string, answer: 'yes' | 'no', workplaceId: string, idempotencyKey: string): Promise<WorkplaceAnswerResponse> {
      return call(`${LIFE_EVENTS_BASE}/workplace-requests/${encodeURIComponent(requestId)}/answer`, WorkplaceAnswerResponse, { answer, workplaceId }, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },

    /** Read the Life Events panel summary (presence flags + counts across all four sub-types; auth). */
    lifeEventsSummary(): Promise<LifeEventsSummaryResult> {
      return call(LIFE_EVENTS_BASE, LifeEventsSummaryResponse, undefined, true, 'GET');
    },

    /**
     * Read the member's OWN FR-12A validity payload (Story 4.7; auth). The server returns the redacted
     * self-payload (State-Trustee-only fields stripped) and does NOT audit the self-call (PRD FR-12A).
     * Drives the member-facing `<MemberStatusPanel>` (Hindi-first, identity-suppressed).
     */
    memberValidity(): Promise<MemberValidityResult> {
      return call(`${MEMBER_HOME_BASE}/validity`, MemberValidityResponse, undefined, true, 'GET');
    },

    /**
     * Voluntary withdrawal confirm (Story 3.10) — step-up gated (context 'withdrawal'; auth). Emits
     * member.withdrawal_completed → `withdrawn`; returns the terminal state + the 12-month rejoin-lock
     * window. A missing/expired elevation surfaces as ApiError `auth.step_up_required` (drive the
     * step-up request/verify then retry the SAME call — the 3.9 useStepUpGate precedent). The signup
     * rejoin-lock 403 surfaces on the SEPARATE signupCreate path as ApiError `auth.rejoin_locked`
     * (keyed on `error.code`, with `error.details.{withdrawn_at,rejoin_permitted_at}` for the copy).
     */
    withdrawMember(input: WithdrawalConfirmRequest): Promise<WithdrawalStatusResult> {
      return call(WITHDRAWAL_BASE, WithdrawalStatusResponse, input, true);
    },

    // ── RTBF anonymization (Story 3.12) ───────────────────────────────────────
    /**
     * Confirm RTBF anonymization (FR-96) — step-up gated ('rtbf' context; the confirm requires a FRESH
     * elevation, RTBF being irreversible). Legal from `withdrawn`, or for a member the moderation overlay reads
     * `terminated` (Story 10.21's shared predicate); a member in any other state surfaces as ApiError `rtbf.invalid_state`
     * (409), an already-anonymized one as `rtbf.already_anonymized` (409), and — Story 6.38, `2026-10-30-423` Q1 (a) — a
     * member for whose death a claim has been filed as `rtbf.death_reported` (409), whatever the state. Takes NO input (there
     * is no reason to collect). Returns the terminal `anonymized` state + the anonymization instant; NO
     * cleared PII is echoed (R1). A missing/expired elevation surfaces as ApiError `auth.step_up_required`
     * (drive the step-up request/verify then retry the SAME call — the 3.9/3.10 useStepUpGate precedent).
     */
    anonymizeMember(input: RtbfConfirmRequest = {}): Promise<RtbfStatusResult> {
      return call(RTBF_BASE, RtbfStatusResponse, input, true);
    },

    // ── DPDPA data export (Story 3.11) ────────────────────────────────────────
    // request (session) → poll status → step-up-gated one-time download. The download's
    // `auth.step_up_required` surfaces as a distinguishable ApiError `error.code` (the caller drives
    // stepUpRequest('data_export') → stepUpVerify → retry `downloadDataExport` — the 3.9/3.10 lesson).

    /** Request a data export (session; auth). Idempotent — returns an in-flight export if one exists. */
    requestDataExport(): Promise<DataExportRequestResult> {
      return call(DATA_EXPORT_BASE, DataExportRequestResponse, {}, true);
    },

    /** Poll a data-export's status (session only, NO step-up; auth). */
    getDataExportStatus(id: string): Promise<DataExportStatusResult> {
      return call(`${DATA_EXPORT_BASE}/${id}`, DataExportStatusResponse, undefined, true, 'GET');
    },

    /**
     * Download the export ZIP (Story 3.11) — the one-time, 24h, step-up-gated ('data_export' context)
     * binary stream. Returns the raw `ArrayBuffer` (NOT JSON-parsed — the caller writes it to a file /
     * hands it to the OS share sheet). A missing/expired elevation throws ApiError
     * `auth.step_up_required`; an already-consumed / expired export throws `data_export.consumed` /
     * `data_export.expired` (keyed on `error.code`).
     */
    downloadDataExport(id: string): Promise<ArrayBuffer> {
      return callBinary(`${DATA_EXPORT_BASE}/${id}/download`);
    },

    // ── WhatsApp opt-in (Story 5.4) ───────────────────────────────────────────
    // POST mints (or re-uses) a PENDING opt-in → Send-Hello deep-link + verification phrase; GET reads the
    // current state (drives the settings toggle + copy); DELETE revokes an ACTIVE opt-in (independently
    // revocable). The inbound-webhook worker advances PENDING → ACTIVE out-of-band.

    /** Mint (or re-use) a PENDING WhatsApp opt-in → deep-link + verification phrase (session; auth). */
    requestWaOptIn(): Promise<CreateWaOptInResult> {
      return call(WA_OPT_IN_BASE, CreateWaOptInResponse, {}, true);
    },

    /** Read the member's current WhatsApp opt-in status (session; auth). */
    getWaOptInStatus(): Promise<WaOptInStatusResult> {
      return call(WA_OPT_IN_BASE, WaOptInStatusResponse, undefined, true, 'GET');
    },

    /** Revoke the member's active WhatsApp opt-in (session; auth). */
    revokeWaOptIn(): Promise<RevokeWaOptInResult> {
      return call(WA_OPT_IN_BASE, RevokeWaOptInResponse, {}, true, 'DELETE');
    },

    /**
     * Story 5.13 (WC1) — POST /api/v1/member/wa-opt-in/code: send a WhatsApp code to the member's REGISTERED number. The body is
     * `{}` (⛔ a number — the server sends to the registered number only; an empty JSON body is a 400 — the api-client always sends
     * one). Errors carry `WaOptInCodeErrorDetails` on `ApiError.details`.
     */
    sendWaOptInCode(): Promise<SendWaOptInCodeResult> {
      return call(`${WA_OPT_IN_BASE}/code`, SendWaOptInCodeResponse, {}, true);
    },

    /** Story 5.13 (WC5) — POST /api/v1/member/wa-opt-in/code/verify: type the code back; a correct code switches WhatsApp on. */
    verifyWaOptInCode(code: string): Promise<VerifyWaOptInCodeResult> {
      return call(`${WA_OPT_IN_BASE}/code/verify`, VerifyWaOptInCodeResponse, { code }, true);
    },

    // ── Telegram opt-in (Story 5.5) ───────────────────────────────────────────
    // POST mints (or re-uses) a PENDING opt-in → t.me `/start` deep-link; GET reads the current state
    // (drives the settings toggle + copy); POST …/revoke revokes an ACTIVE opt-in (independently revocable).
    // The tg-webhook-processor worker advances PENDING → ACTIVE out-of-band on the bot `/start`.

    /** Mint (or re-use) a PENDING Telegram opt-in → t.me `/start` deep-link (session; auth). */
    requestTelegramOptIn(): Promise<TelegramOptInRequestResult> {
      return call(TELEGRAM_OPT_IN_BASE, TelegramOptInRequestResponse, {}, true);
    },

    /** Read the member's current Telegram opt-in status (session; auth). */
    getTelegramOptInStatus(): Promise<TelegramOptInStatusResult> {
      return call(TELEGRAM_OPT_IN_BASE, TelegramOptInStatusResponse, undefined, true, 'GET');
    },

    /** Revoke the member's active Telegram opt-in (session; auth). */
    revokeTelegramOptIn(): Promise<RevokeTelegramOptInResult> {
      return call(`${TELEGRAM_OPT_IN_BASE}/revoke`, RevokeTelegramOptInResponse, {}, true);
    },

    /**
     * Story 5.14 — the links to the member's OWN Pariwar's announcement channels (session; auth). Both null while the channels are
     * switched off; the Telegram link only when something can post to it.
     */
    getAnnouncementChannels(): Promise<AnnouncementChannelsMemberResult> {
      return call('/api/v1/member/announcement-channels', AnnouncementChannelsMemberResponse, undefined, true, 'GET');
    },

    // ── Pool-engine onboarding tutorial (Story 7.10) ──────────────────────────
    // Record the member-level completion/skip outcome for analytics (server-side audit line). The app
    // calls this FIRE-AND-FORGET — the MMKV flag is the authoritative first-entry suppressor, so a
    // failed POST must never block the tutorial's dismissal nor re-show it. The route returns 204 (no
    // body), so `call` short-circuits before the throwaway schema is ever parsed (the `logout` idiom).

    /** Record the pool-onboarding tutorial outcome (completed | skipped) — best-effort (session; auth). */
    async recordPoolOnboardingOutcome(outcome: PoolOnboardingOutcome): Promise<void> {
      await call(POOL_ONBOARDING_BASE, PoolOnboardingOutcomeRequest.optional(), { outcome }, true);
    },
  };
}

export type MemberAuthClient = ReturnType<typeof createMemberAuthClient>;

// ── Story 13.3a — the FIELD WORKER's own app ──────────────────────────────────────────────────────────────────────────────────────
// The sign-in is the MEMBER verify (`createMemberAuthClient().verifyOtp` — its union carries the two worker answers). This client takes
// its OWN `getAccessToken` (the worker session's — a worker 401 can never call the member refresh). Refresh is the session module's raw
// fetch (`apps/mobile/lib/worker-session.ts`), as for members.
const FIELD_WORKER_AUTH_BASE = '/api/v1/field-worker/auth';

export type FieldWorkerSession = z.output<typeof FieldWorkerFullSession>;
export type FieldWorkerHome = z.output<typeof FieldWorkerSelfHome>;
/** Story 13.3b — one page of the worker's people, and one line of it. */
export type FieldWorkerPeoplePage = z.output<typeof FieldWorkerSelfPeoplePage>;
/** Story 13.6a — both of the worker's reach acts answer the line's `reach` as it now stands. */
export type FieldWorkerReachCheckResult = z.output<typeof FieldWorkerSelfReachCheckResponse>;
export type FieldWorkerPersonLine = FieldWorkerPeoplePage['items'][number];
/** Story 13.9 — each section of a draft and its body. */
export interface RegistrationSectionBodies {
  readonly details: RegistrationDraftDetailsBody;
  readonly workplace: RegistrationDraftWorkplaceBody;
  readonly designation: RegistrationDraftDesignationBody;
  readonly nominees: RegistrationDraftNomineesBody;
}

/** Story 13.3c — the worker's own visit plan. */
export type FieldWorkerVisitsPageResult = z.output<typeof FieldWorkerVisitsPage>;
export type FieldWorkerVisitItem = FieldWorkerVisitsPageResult['items'][number];
export type FieldWorkerNextVisitItem = NonNullable<FieldWorkerHome['nextVisits']>[number];
export type FieldWorkerVisitView = 'upcoming' | 'past';
export type FieldWorkerVisitKindName = FieldWorkerVisitItem['kind'];
/** The body of a plan or a change — all three closed fields (Story 13.3c QC2 (h)). */
export interface FieldWorkerVisitFields {
  readonly plannedOn: string;
  readonly kind: FieldWorkerVisitKindName;
  readonly expectedPeople: number;
}

export function createFieldWorkerClient(opts: MemberAuthClientOptions) {
  const { call, callMultipart } = createApiCallers(opts);
  return {
    /** Pick one of the worker's `active` registrations → a worker session (public; the select token is the credential). */
    selectPariwar(selectToken: string, pariwarId: string): Promise<FieldWorkerSession> {
      return call(`${FIELD_WORKER_AUTH_BASE}/otp/select-pariwar`, FieldWorkerFullSession, { selectToken, pariwarId });
    },
    /**
     * Revoke THIS phone's refresh chain with the token passed in — ⛔ `getAccessToken` (which could raise a refusal on the way out; AC12).
     * The caller passes the STORED access token, or, after a 401 (it has expired), one silent refresh's (`worker-session-context.tsx`). 204.
     */
    async logout(accessToken: string): Promise<void> {
      await call(`${FIELD_WORKER_AUTH_BASE}/logout`, FieldWorkerFullSession.optional(), {}, false, 'POST', accessToken);
    },
    /** The worker's own district and code, and (Story 13.3b) the counts (three since 13.3f) — `null` while the people list is off (the worker's bearer). */
    me(): Promise<FieldWorkerHome> {
      return call('/api/v1/field-worker/me', FieldWorkerSelfHome, undefined, true, 'GET');
    },
    /**
     * Story 13.3b — one page of the people who entered the worker's code (25 at most; `cursor` = the previous page's `nextCursor`).
     * A 404 `field_worker.people_unavailable` (the list is off in this Pariwar) surfaces as `ApiError` — key on the CODE.
     */
    people(cursor?: string): Promise<FieldWorkerPeoplePage> {
      const search = new URLSearchParams();
      if (cursor !== undefined) search.set('cursor', cursor);
      const qs = search.toString();
      return call(`/api/v1/field-worker/me/members${qs === '' ? '' : `?${qs}`}`, FieldWorkerSelfPeoplePage, undefined, true, 'GET');
    },
    /**
     * Story 13.6a — tell the Trust that one of their own people cannot be reached, and take it back. Nothing is typed: the body is `{}`. One key per press,
     * resent after an unknown outcome; the answer is that line's `reach` as it now stands, so the caller updates the line it has (⛔ a refetch: every loaded
     * page is an audit line and up to 25 decrypts). Key on the CODE: `field_worker.reach_check_{not_allowed,already_open,already_closed,limit}`,
     * `.person_not_found`, `.people_unavailable`.
     */
    askReachCheck(attributionId: string, idempotencyKey: string): Promise<FieldWorkerReachCheckResult> {
      return call(`/api/v1/field-worker/me/members/${encodeURIComponent(attributionId)}/reach-check`, FieldWorkerSelfReachCheckResponse, {}, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    withdrawReachCheck(attributionId: string, idempotencyKey: string): Promise<FieldWorkerReachCheckResult> {
      return call(`/api/v1/field-worker/me/members/${encodeURIComponent(attributionId)}/reach-check/withdraw`, FieldWorkerSelfReachCheckResponse, {}, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    /** Story 13.3c — one page of one view of the worker's own visits (`cursor` = the previous page's `nextCursor`). */
    visits(view: FieldWorkerVisitView, cursor?: string): Promise<FieldWorkerVisitsPageResult> {
      const search = new URLSearchParams({ view });
      if (cursor !== undefined) search.set('cursor', cursor);
      return call(`/api/v1/field-worker/me/visits?${search.toString()}`, FieldWorkerVisitsPage, undefined, true, 'GET');
    },
    /**
     * Story 13.3c — the four writes. POST action routes (C2 — this client has no PATCH); the `Idempotency-Key` rides `extraHeaders`. The
     * caller mints ONE key per payload and resends the SAME key with the SAME payload after an unknown outcome (TR4, TR13). A refusal
     * surfaces as `ApiError` — key on the CODE (`field_worker.visit_closed`, `.visit_not_found`, `.visit_invalid`, `.visit_limit`).
     */
    planVisit(body: FieldWorkerVisitFields, idempotencyKey: string): Promise<{ visit: FieldWorkerVisitItem }> {
      return call('/api/v1/field-worker/me/visits', FieldWorkerVisitResponse, body, true, 'POST', undefined, { 'idempotency-key': idempotencyKey });
    },
    changeVisit(visitId: string, body: FieldWorkerVisitFields, idempotencyKey: string): Promise<{ visit: FieldWorkerVisitItem }> {
      return call(`/api/v1/field-worker/me/visits/${encodeURIComponent(visitId)}/change`, FieldWorkerVisitResponse, body, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    completeVisit(visitId: string, body: { readonly metPeople: number }, idempotencyKey: string): Promise<{ visit: FieldWorkerVisitItem }> {
      return call(`/api/v1/field-worker/me/visits/${encodeURIComponent(visitId)}/complete`, FieldWorkerVisitResponse, body, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    cancelVisit(visitId: string, idempotencyKey: string): Promise<{ visit: FieldWorkerVisitItem }> {
      return call(`/api/v1/field-worker/me/visits/${encodeURIComponent(visitId)}/cancel`, FieldWorkerVisitResponse, {}, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },

    // ── Story 13.9 — the registrations this worker starts for people. A write answers ids, dates and which sections are filled, never the name or
    // what a section holds. One `Idempotency-Key` per payload, resent with the SAME payload after an unknown outcome. Key on the error CODE.
    registrations(cursor?: string): Promise<RegistrationDraftsPage> {
      return call(`${WORKER_REGISTRATIONS_PATH}${cursor === undefined ? '' : `?${new URLSearchParams({ cursor }).toString()}`}`, RegistrationDraftsPage, undefined, true, 'GET');
    },
    startRegistration(body: RegistrationDraftStartBody, idempotencyKey: string): Promise<RegistrationDraftWriteResponse> {
      return call(WORKER_REGISTRATIONS_PATH, RegistrationDraftWriteResponse, body, true, 'POST', undefined, { 'idempotency-key': idempotencyKey });
    },
    saveRegistrationSection<S extends keyof RegistrationSectionBodies>(
      draftId: string,
      section: S,
      body: RegistrationSectionBodies[S],
      idempotencyKey: string,
    ): Promise<RegistrationDraftWriteResponse> {
      return call(`${WORKER_REGISTRATIONS_PATH}/${encodeURIComponent(draftId)}/${section}`, RegistrationDraftWriteResponse, body, true, 'PUT', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    /** Story 13.9a — ONE photo (multipart; the form's one field is `file`). The answer says which photos are there, never a photo or a link. */
    uploadRegistrationPhoto(draftId: string, kind: IdentityDocumentKind, form: FormData, idempotencyKey: string): Promise<RegistrationDraftWriteResponse> {
      return callMultipart(`${WORKER_REGISTRATIONS_PATH}/${encodeURIComponent(draftId)}/photos?kind=${encodeURIComponent(kind)}`, RegistrationDraftWriteResponse, form, {
        'idempotency-key': idempotencyKey,
      });
    },
    stopRegistration(draftId: string, idempotencyKey: string): Promise<RegistrationDraftWriteResponse> {
      return call(`${WORKER_REGISTRATIONS_PATH}/${encodeURIComponent(draftId)}/stop`, RegistrationDraftWriteResponse, {}, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
    /** The workplace picker's two reads, with the WORKER's token (the member ones need a member's). */
    registrationWorkplaceDistricts(): Promise<WorkplaceDistrictsResult> {
      return call(`${WORKER_REGISTRATIONS_PATH}/workplaces/districts`, WorkplaceDistrictsResponse, undefined, true, 'GET');
    },
    registrationWorkplaces(params: WorkplaceSearchParams, opts: { signal?: AbortSignal } = {}): Promise<WorkplaceSearchResult> {
      return call(`${WORKER_REGISTRATIONS_PATH}/workplaces?${workplaceSearchQuery(params)}`, WorkplaceSearchResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
  };
}

export type FieldWorkerClient = ReturnType<typeof createFieldWorkerClient>;

/**
 * The member-app claim-filing client (Story 6.2, Ravi-mode) — a focused, STANDALONE client
 * over the three claim endpoints, sharing only the `call` fetch/error/validation machinery
 * with `createMemberAuthClient` (via `createApiCallers`), not the full auth-client surface.
 * The mobile app wires one instance in `lib/claim-api.ts`.
 *
 * The FIRST live caller of the claim primitive. Send the handover-trust OTP to the nominee's
 * mobile, verify it (establishing the elevation the intake requires), then relationship-confirm
 * → intake (mints claim_case_id + freezes the deceased's account). A 403 on initiateIntake
 * carries `error.code === 'auth.step_up_required'` — the app routes back to the handover-OTP
 * step (the 3.9/3.10 step-up lesson: key on the CODE).
 */
export function createMemberClaimClient(opts: MemberAuthClientOptions) {
  const { call, callMultipart } = createApiCallers(opts);

  return {
    /** Send the handover-trust OTP to the deceased's nominee's mobile (session; auth). */
    requestHandoverOtp(): Promise<HandoverOtpResult> {
      return call(`${CLAIMS_BASE}/handover-otp`, HandoverOtpResponse, {}, true);
    },

    /** Verify the submitted handover-trust OTP → establish handover-trust (session; auth). */
    verifyHandoverOtp(code: string): Promise<HandoverOtpVerifyResult> {
      return call(`${CLAIMS_BASE}/handover-otp/verify`, HandoverOtpVerifyResponse, { code }, true);
    },

    /** The session member's registered name for the claim-filing screens, or `null` (`2026-10-27-409`; session; auth). */
    getMemberName(): Promise<ClaimMemberNameResult> {
      return call(`${CLAIMS_BASE}/member-name`, ClaimMemberNameResponse, undefined, true, 'GET');
    },

    /** Relationship-confirm → mint claim_case_id + emit claim.intake_initiated (session; auth). */
    initiateIntake(input: ClaimIntakeInitiateRequest): Promise<ClaimIntakeInitiateResult> {
      return call(`${CLAIMS_BASE}/intake`, ClaimIntakeInitiateResponse, input, true);
    },

    /**
     * Upload a death certificate (or other doc type) against a claim (Story 6.5; session; auth). The
     * caller builds the `FormData` with the picked file (RN: `{ uri, name, type }` appended as `file`).
     * Returns `{ documentId, status: 'processing' }` (HTTP 202 — OCR + parity run asynchronously). A
     * 409 `claim_document.upload_not_allowed` / 415 / 413 surfaces as `ApiError` (key on `error.code`).
     */
    uploadClaimDocument(
      claimCaseId: string,
      form: FormData,
      documentType: OcrDocumentType = 'death_certificate',
    ): Promise<ClaimDocumentUploadResult> {
      const qs = `?documentType=${encodeURIComponent(documentType)}`;
      return callMultipart(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/documents${qs}`,
        ClaimDocumentUploadResponse,
        form,
      );
    },

    /**
     * Resolve an IFSC to its public bank/branch (Story 6.8; session; auth) — backs the
     * <NomineeDetailEditor> bank-name autocomplete on IFSC blur. A malformed/unknown IFSC surfaces
     * as `ApiError` (404 `nominee_bank.ifsc_unrecognized` — key on `error.code` for Pattern-4 copy).
     */
    ifscLookup(ifsc: string): Promise<IfscLookupResult> {
      return call(`${CLAIMS_BASE}/ifsc/${encodeURIComponent(ifsc)}`, IfscLookupResponse, undefined, true, 'GET');
    },

    /**
     * Record BOTH nominee bank accounts (#1 primary / #2 secondary) for a claim (Story 6.8; session;
     * auth). Exactly two complete accounts in one atomic request (latest-wins replace). Requires
     * handover-trust step-up (a `auth.step_up_required` code routes back to the handover-OTP step).
     * Returns the NON-PII presence view (rank + bank name + validated flag + holder-name-present).
     */
    recordNomineeBank(claimCaseId: string, input: RecordNomineeBankRequest): Promise<RecordNomineeBankResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/nominee-bank`,
        RecordNomineeBankResponse,
        input,
        true,
      );
    },

    /**
     * Story 6.20 (AC7, CC2) — the FAMILY raises a genuine-mistake NOMINEE correction on a claim (session;
     * auth; the `nominee_change` step-up — an `auth.step_up_required` code drives stepUpRequest → verify → retry).
     * The District Admin approves first, then the Pariwar Admin. A 409 `nominee_correction.relationship_other`
     * means the nominee was declared as "Other", which forecloses a correction (`-237` cl.2).
     */
    raiseNomineeCorrection(
      claimCaseId: string,
      input: NomineeCorrectionRaiseRequest,
    ): Promise<NomineeCorrectionWriteResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/nominee-corrections`,
        NomineeCorrectionWriteResponse,
        input,
        true,
      );
    },

    /**
     * The presence view of whatever nominee-bank accounts are currently on file (review finding,
     * 2026-07-11; session; auth) — `[]` when nothing has been recorded yet. Lets `<NomineeDetailEditor>`
     * show what's on file before a re-edit instead of always rendering blank.
     */
    nomineeBankStatus(claimCaseId: string): Promise<NomineeBankStatusResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/nominee-bank`,
        NomineeBankStatusResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Record the claim's CONTACT RECORD (Story 6.19a, AC1; session; auth): an address for each nominee the
     * family sees (by RANK — the family never sees a version id), who the claimant is, and the agreement to be
     * contacted. ⛔ No step-up (⛔ not a financial action — the DPDPA consent posture). The response echoes
     * ⛔ no value. ⛔ Nothing here is ever cached on the device (the draft stays PII-free).
     */
    recordClaimContact(
      claimCaseId: string,
      input: RecordMemberClaimContactRequest,
    ): Promise<RecordMemberClaimContactResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/contact`,
        RecordMemberClaimContactResponse,
        input,
        true,
      );
    },

    /**
     * Record the three granular claim-time DPDPA consents (Story 6.9; session; auth). The request
     * carries ONLY the box selections + the `locale` — the server resolves the canonical consent
     * copy (consent-copy integrity). NO step-up (consent capture is not a financial action, unlike
     * the nominee-bank route). Returns the NON-PII presence view (which types are now granted).
     */
    recordDpdpaConsent(
      claimCaseId: string,
      input: RecordDpdpaConsentRequest,
    ): Promise<RecordDpdpaConsentResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/dpdpa-consent`,
        RecordDpdpaConsentResponse,
        input,
        true,
      );
    },

    /**
     * The presence view of which claim-time DPDPA consents are currently granted (Story 6.9; session;
     * auth) — lets the consent step render current state on re-entry (the save-and-resume thread).
     */
    dpdpaConsentStatus(claimCaseId: string): Promise<DpdpaConsentStatusResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/dpdpa-consent`,
        DpdpaConsentStatusResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Withdraw one PUBLICATION consent (Sahyog Vivran / In Memoriam) for a claim (Story 6.9; session;
     * auth) — the AC3 revoke MECHANISM (Epic 11b performs the actual page takedown on the next render
     * check). The `reason` is required. Returns the remaining granted subset.
     */
    revokeDpdpaConsent(
      claimCaseId: string,
      input: RevokeDpdpaConsentRequest,
    ): Promise<RevokeDpdpaConsentResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/dpdpa-consent/revoke`,
        RevokeDpdpaConsentResponse,
        input,
        true,
      );
    },

    /**
     * The live shepherd assigned to a claim (Story 6.12; session; auth) — backs the <ShepherdContactCard>.
     * Returns `{ status: 'assigned', display_name, role_label, contact: { phone, whatsapp } }` for a claim
     * that has entered verification (a named human contact), or `{ status: 'not_assigned' }` before then.
     * Own claim only (a non-owner surfaces as `ApiError` 404 `claim.not_found`).
     */
    getShepherd(claimCaseId: string): Promise<MemberShepherdResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/shepherd`,
        MemberShepherdResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * The family's own death-certificate status (Story 6.21b, D1; session; auth) — backs the shepherd
     * notice + the replacement screen's entry gate. Own claim only (a non-owner surfaces as `ApiError`
     * 404 `claim.not_found`). Snake_case fields returned AS-IS (the post-filing-read convention — no
     * camelCase mapping layer, `2026-09-26` V1/`-248`).
     */
    getDeathCertificateStatus(claimCaseId: string): Promise<MemberDeathCertificateStatusResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/death-certificate`,
        MemberDeathCertificateStatusResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * The family's status read for a claim (Story 6.16 AC7; mounted by ⭐ Story 6.40; at `…/status` since ⭐ Story 6.44; session; auth) — backs the
     * claim screen's appeal card: whether the family may ask for a review now (`can_initiate`, judged by the appeal write's own
     * guard), or through the helpline (`appeal_via_helpline`), the stage, and the reason as a closed value. The claim's
     * DECEASED must be the session member (the sibling claim routes' rule, `2026-12-15-592` item 1), else `ApiError` 404
     * `claim.not_found` — for every claim state. Snake_case fields returned AS-IS (the post-filing-read convention).
     */
    getClaimStatus(claimCaseId: string): Promise<MemberClaimStatusResult> {
      return call(
        `${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/status`,
        MemberClaimStatusResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * Ask for the one review of a refused claim (Story 6.16 AC1; ⭐ Story 6.40; session; auth; body `{}`) → 201. The same
     * 404 rule as `getClaimStatus`. A claim the guard refuses answers `ApiError` 409 with an `appeal.*` code (e.g.
     * `appeal.already_exhausted`, `appeal.suspicion_refusal_via_helpline`) — the caller re-reads the status.
     */
    initiateAppeal(claimCaseId: string): Promise<InitiateAppealResult> {
      return call(`${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/appeal`, InitiateAppealResponse, {}, true);
    },

    /**
     * ⭐ Story 6.43 (AC2; session; auth) — why the family asks, in its own words, while its review is open. `statement_id` is made by the phone: the same press
     * repeated is saved once (200, `replayed`). `ApiError` 409 `appeal.review_finished` (the review ended meanwhile) or `appeal.family_full`.
     */
    sendAppealWords(claimCaseId: string, input: MemberAppealWordsRequest): Promise<AppealFamilyAddedResult> {
      return call(`${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/appeal/words`, AppealFamilyAddedResponse, input, true);
    },

    /** ⭐ Story 6.43 (AC2, AC9) — ONE paper, multipart: a photo or a PDF up to 10 MB. As above, by `paperId`; 415 `appeal.paper_not_readable`, 413 `appeal.paper_too_large`. */
    sendAppealPaper(claimCaseId: string, paperId: string, form: FormData): Promise<AppealFamilyAddedResult> {
      return callMultipart(`${CLAIMS_BASE}/${encodeURIComponent(claimCaseId)}/appeal/papers?paper_id=${encodeURIComponent(paperId)}`, AppealFamilyAddedResponse, form);
    },
  };
}

export type MemberClaimClient = ReturnType<typeof createMemberClaimClient>;

/**
 * The member-app helpdesk client (Story 10.2) — a focused, STANDALONE client over the member
 * helpdesk surface, sharing only the `call`/`callMultipart` fetch/error/validation machinery with
 * `createMemberAuthClient` (via `createApiCallers`). The mobile app wires one instance in
 * `lib/helpdesk-api.ts`.
 *
 * The routes are Pariwar-scoped in the PATH (`/api/v1/p/:pariwarId/member/helpdesk/...`), even though
 * the member JWT is the tenancy authority — so every method takes `pariwarId` (the app reads it from
 * the stored session). A 403 `helpdesk.turnstile_failed` on create surfaces as `ApiError` (key on
 * `error.code`); a 413/415/400 attachment error likewise (key on the code for dignified copy).
 */
export function createMemberHelpdeskClient(opts: MemberAuthClientOptions) {
  const { call, callMultipart } = createApiCallers(opts);

  const base = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/member/helpdesk`;

  return {
    /** The in-force routing-policy category set for the picker (session; auth). */
    categories(pariwarId: string): Promise<HelpdeskCategoryListResponse> {
      return call(`${base(pariwarId)}/categories`, HelpdeskCategoryListResponse, undefined, true, 'GET');
    },

    /** The member's OWN tickets, newest-first (session; auth). */
    listTickets(pariwarId: string): Promise<MemberTicketListResponse> {
      return call(`${base(pariwarId)}/tickets`, MemberTicketListResponse, undefined, true, 'GET');
    },

    /** One owned ticket (status + routing + SLA + read-only thread), or `ApiError` 404 (session; auth). */
    getTicket(pariwarId: string, ticketId: string): Promise<MemberTicketDetailResponse> {
      return call(`${base(pariwarId)}/tickets/${encodeURIComponent(ticketId)}`, MemberTicketDetailResponse, undefined, true, 'GET');
    },

    /**
     * File a ticket (session; auth) — single-shot multipart. The caller builds the `FormData` with the
     * fields (category, sub_category?, subject, body) + up to 5 `attachment` files (RN:
     * `{ uri, name, type }`). `turnstileToken` and `idempotencyKey` ride HEADERS, not form fields
     * (review-hardening) — `x-turnstile-token` and `Idempotency-Key` respectively, so the server can
     * gate on them before parsing the multipart body. Returns the created ticket detail (201), or
     * the ORIGINAL detail (200) if `idempotencyKey` replays a request already completed.
     */
    createTicket(
      pariwarId: string,
      form: FormData,
      opts: { turnstileToken: string; idempotencyKey: string },
    ): Promise<MemberTicketDetailResponse> {
      return callMultipart(`${base(pariwarId)}/tickets`, MemberTicketDetailResponse, form, {
        'x-turnstile-token': opts.turnstileToken,
        'idempotency-key': opts.idempotencyKey,
      });
    },

    /**
     * Reply to one of the member's OWN tickets (Story 10.4; session; auth). Appends
     * `helpdesk.member_replied` carrying the member's message, advancing awaiting_member →
     * in_progress. Returns the updated ticket detail; `ApiError` 404 (not owned/absent) or 409 (the
     * ticket is not awaiting a member reply). The member→staff half of the round-trip.
     */
    reply(pariwarId: string, ticketId: string, message: string): Promise<MemberTicketDetailResponse> {
      return call(
        `${base(pariwarId)}/tickets/${encodeURIComponent(ticketId)}/reply`,
        MemberTicketDetailResponse,
        { message },
        true,
        'POST',
      );
    },

    /** A short-lived signed URL for one of the member's OWN attachments, by array index (session; auth). */
    attachmentUrl(pariwarId: string, ticketId: string, attachmentIndex: number): Promise<HelpdeskAttachmentUrlResponse> {
      return call(
        `${base(pariwarId)}/tickets/${encodeURIComponent(ticketId)}/attachments/${attachmentIndex}/url`,
        HelpdeskAttachmentUrlResponse,
        undefined,
        true,
        'GET',
      );
    },
  };
}

export type MemberHelpdeskClient = ReturnType<typeof createMemberHelpdeskClient>;

// ── Personal-event ASSERTION client (Story 10.26) ──────────────────────────────

/**
 * The member's personal-event ASSERTION surface — ONE write, and deliberately no read.
 *
 * ⚖ The ratified Niyamavali §3.1 (`docs/legal/niyamavali.md:81`): personal events do not excuse a
 * missed contribution; the assertion "is recorded on the member's own record but grants no
 * restoration relief and carries no consequence of its own". So there is nothing to poll, nothing to
 * approve and nothing to cancel — a `listAssertions` here would invite the member to look for a
 * decision that will never come, which is the false promise AC1 forbids.
 *
 * Member-session-gated with NO RBAC key: the member JWT is the tenancy authority, and a `pariwarId`
 * that is not the member's own answers 404 (never 403, which would leak that the tenant exists).
 */
export function createPersonalEventClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);

  return {
    /**
     * RECORD that a personal event affected a contribution (session; auth). Returns the recorded
     * assertion — whose `grantsRelief` is always `false` — with 201, or the ORIGINAL record (200) if
     * `idempotencyKey` replays a completed request.
     *
     * `idempotencyKey` rides the `Idempotency-Key` HEADER, not the body, so a retried submit from a
     * flaky connection records once rather than twice.
     */
    recordPersonalEvent(
      pariwarId: string,
      input: PersonalEventAssertionRequest,
      opts2: { idempotencyKey: string },
    ): Promise<PersonalEventAssertionResponse> {
      return call(
        `/api/v1/p/${encodeURIComponent(pariwarId)}/member/contributions/personal-events`,
        PersonalEventAssertionResponse,
        input,
        true,
        'POST',
        undefined,
        { 'idempotency-key': opts2.idempotencyKey },
      );
    },
  };
}

export type PersonalEventClient = ReturnType<typeof createPersonalEventClient>;

// ── Moderation-APPEAL client, member arm (Story 10.22 — Niyamavali §8.8) ───────────────────────

/**
 * The member's §8.8 appeal surface — ONE write.
 *
 * ⚖ Niyamavali §8.8, ratified by Decision `2026-08-15-121`. A member under suspension or termination
 * may appeal the act imposed on them; the appeal is heard by a Trustee Panel member who took no part
 * in it. There is NO deadline, and filing has NO SUSPENSIVE EFFECT — the act stands while the appeal
 * is pending, which is why the member screen states it before the member commits.
 *
 * Only ONE appeal against a given moderation act may be open at a time (a 409), but ⛔ that is NOT an
 * exhaustion: §8.8 permits a further appeal once the open one is determined.
 *
 * Member-session-gated with NO RBAC key: the member JWT is the tenancy authority, and a `pariwarId`
 * that is not the member's own answers 404 (never 403, which would leak that the tenant exists).
 *
 * ⚠ There is deliberately no `decide` here and no adjudication read. Those are the Trustee Panel's,
 * behind `member.decide_moderation_appeal` + step-up, and belong to the admin surface.
 */
export function createMemberModerationAppealClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);

  return {
    /**
     * READ the member's own appeal context: which moderation acts they may appeal right now (already
     * filtered to those with no open appeal), plus their own appeals newest-first.
     *
     * ⚠ Needed because the validity payload carries no moderation-action id, and §8.8 identifies an
     * appeal BY the act's §8.6 record. ⛔ Carries no Tier-1 text.
     */
    getAppealContext(pariwarId: string): Promise<MemberAppealContextResponse> {
      return call(
        `/api/v1/p/${encodeURIComponent(pariwarId)}/member/moderation/appeals`,
        MemberAppealContextResponse,
        undefined,
        true,
        'GET',
      );
    },

    /**
     * FILE an appeal against a moderation act (201).
     *
     * `idempotencyKey` rides the `Idempotency-Key` HEADER, not the body, so a retried submit from a
     * flaky connection files once rather than twice. `turnstileToken` rides the `x-turnstile-token`
     * HEADER — the server unconditionally requires it on this route.
     *
     * ⛔ There is no `member_id` parameter, and the omission is deliberate: the member is the
     * SESSION. A member-supplied member id on a member route is a cross-member write waiting to
     * happen.
     */
    fileModerationAppeal(
      pariwarId: string,
      input: FileModerationAppealRequest,
      opts2: { idempotencyKey: string; turnstileToken: string },
    ): Promise<ModerationAppealFiledResponse> {
      return call(
        `/api/v1/p/${encodeURIComponent(pariwarId)}/member/moderation/appeals`,
        ModerationAppealFiledResponse,
        input,
        true,
        'POST',
        undefined,
        { 'idempotency-key': opts2.idempotencyKey, 'x-turnstile-token': opts2.turnstileToken },
      );
    },
  };
}

export type MemberModerationAppealClient = ReturnType<
  typeof createMemberModerationAppealClient
>;

// ── Member banner/popup client (Story 10.9) ────────────────────────────────────

/**
 * The member-facing banner surface: the server-RESOLVED at-most-one-banner + at-most-one-popup read,
 * and the idempotent per-member dismissal write.
 *
 * Both routes are member-session-gated with NO RBAC key and NO scope-resolution hook — the member
 * JWT is the tenancy authority, and a `pariwarId` that is not the member's own answers 404 (never
 * 403, which would leak that the tenant exists). Resolution happens SERVER-side so every client
 * agrees on which banner wins; the client renders what it is given and never re-implements the
 * precedence rules.
 */
export function createMemberBannerClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);

  const base = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/member/banners`;

  return {
    /**
     * The member's currently visible banner + popup (session; auth). Either field may be null — that
     * means "nothing of that mode is visible to you right now", not an error. Both may be non-null
     * at once: the two display modes are independent lanes.
     */
    list(pariwarId: string): Promise<MemberBannerListResponse> {
      return call(base(pariwarId), MemberBannerListResponse, undefined, true, 'GET');
    },

    /**
     * Record an acknowledgement (session; auth). `kind: 'dismissed'` is the member acting;
     * `kind: 'shown'` is the automatic display-once acknowledgement written on first render.
     *
     * The acted-on revision is resolved SERVER-side from the banner row and is deliberately not a
     * parameter — a client must not be able to suppress a revision it has never seen. IDEMPOTENT: a
     * replay returns 200 with the same (or a higher) revision, never an error.
     */
    dismiss(
      pariwarId: string,
      bannerId: string,
      kind: 'dismissed' | 'shown',
    ): Promise<DismissBannerResponse> {
      return call(
        `${base(pariwarId)}/${encodeURIComponent(bannerId)}/dismiss`,
        DismissBannerResponse,
        { kind },
        true,
        'POST',
      );
    },
  };
}

export type MemberBannerClient = ReturnType<typeof createMemberBannerClient>;

// ── Member survey/poll client (Story 10.15) ────────────────────────────────────

/**
 * The member-facing polls surface: the open-and-in-audience survey read, and the ONE-per-member
 * response write.
 *
 * Both routes are member-session-gated with NO RBAC key and NO scope-resolution hook — the member
 * JWT is the tenancy authority, and a `pariwarId` that is not the member's own answers 404 (never
 * 403, which would leak that the tenant exists).
 *
 * ⚠ A SURVEY IS ADVISORY (LBD-1): the member DTO carries no `response_threshold`, because a target count invites the member to read a survey as a
 * vote that passes or fails. Since Story 7.22 a member who has VOTED sees the number of votes and each choice's share, and every member who has joined
 * sees what the trustees decided. ⛔ Before voting there is no number; ⛔ nothing says how any member voted, this one included.
 */
export function createMemberSurveyClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);

  const base = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/member/surveys`;

  return {
    /**
     * The member's polls (session; auth): open ones first, then the newest, each with what this member may see of it (`view`). ⛔ No question, no
     * result, no decision: `get` has those. Paged by `next_offset`.
     */
    list(pariwarId: string, opts: { limit?: number; offset?: number } = {}): Promise<MemberSurveyListResponse> {
      const q = new URLSearchParams();
      if (opts.limit !== undefined) q.set('limit', String(opts.limit));
      if (opts.offset !== undefined) q.set('offset', String(opts.offset));
      const qs = q.toString();
      return call(`${base(pariwarId)}${qs ? `?${qs}` : ''}`, MemberSurveyListResponse, undefined, true, 'GET');
    },

    /** One poll as this member sees it (Story 7.22). A 404 when that is nothing: not open yet, ended and undecided without their vote, not theirs. */
    get(pariwarId: string, surveyId: string): Promise<MemberSurveyResponse> {
      return call(`${base(pariwarId)}/${encodeURIComponent(surveyId)}`, MemberSurveyResponse, undefined, true, 'GET');
    },

    /**
     * Submit the member's response (session; auth). ONE per member and FINAL (a genuine second
     * submission is a typed 409); a member who submitted by mistake raises a helpdesk ticket.
     *
     * `turnstileToken` and `idempotencyKey` both ride HEADERS, never the body — the bot-gate is
     * verified and the claim taken before any DB work. ⚠ Reusing the SAME `idempotencyKey` REPLAYS
     * the original 201 rather than 409-ing, so a retry over a flaky network is safe; a NEW key on a
     * second genuine submission correctly conflicts.
     */
    submitResponse(
      pariwarId: string,
      surveyId: string,
      answers: SurveyAnswer[],
      turnstileToken: string,
      idempotencyKey: string,
    ): Promise<SubmitSurveyResponseResult> {
      return call(
        `${base(pariwarId)}/${encodeURIComponent(surveyId)}/responses`,
        SubmitSurveyResponseResult,
        { answers },
        true,
        'POST',
        undefined,
        { 'x-turnstile-token': turnstileToken, 'idempotency-key': idempotencyKey },
      );
    },
  };
}

export type MemberSurveyClient = ReturnType<typeof createMemberSurveyClient>;

/**
 * Story 6.27a (PM11) — the neighbours' answer screens: the session member's OPEN requests (DARK until 6.27c texts anyone),
 * one request (the pinned questionnaire, words resolved in en AND hi on the server), the auto-save of ONE answer and
 * Submit. ⛔ No Turnstile (the session and the per-member budget are the control). `idempotencyKey` rides a HEADER —
 * reuse the SAME key when RETRYING the same save (a replay returns the current answers), a NEW key for a new save.
 * A request that cannot be opened is an `ApiError` 404 (`peer_request.not_found` — ONE answer for every cause); a closed
 * or submitted one is a 409 (`peer_request.no_longer_open` / `peer_request.submitted`).
 */
export function createMemberPeerRequestClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);
  const base = (pariwarId: string): string => `/api/v1/p/${encodeURIComponent(pariwarId)}/member/peer-requests`;

  return {
    list(pariwarId: string, limit = 5): Promise<PeerRequestListResponse> {
      return call(`${base(pariwarId)}?limit=${limit}`, PeerRequestListResponse, undefined, true, 'GET');
    },
    get(pariwarId: string, pingId: string): Promise<PeerRequestDetailResponse> {
      return call(`${base(pariwarId)}/${encodeURIComponent(pingId)}`, PeerRequestDetailResponse, undefined, true, 'GET');
    },
    /**
     * Story 6.27c (R14) — the texted link's code → the ping it opens (a 404 for anything else). ⛔ The code is never logged here.
     * `opts.signal` aborts the request (the app's read timeout — 6.27c review round 2 P4).
     */
    byLink(pariwarId: string, code: string, opts: { signal?: AbortSignal } = {}): Promise<PeerRequestByLinkResponse> {
      return call(`${base(pariwarId)}/by-link/${encodeURIComponent(code)}`, PeerRequestByLinkResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
    saveAnswer(
      pariwarId: string,
      pingId: string,
      questionKey: string,
      value: PeerRequestAnswerValue,
      idempotencyKey: string,
      /** Story 6.33 (R7) — the version the screen RENDERED; a changed version answers 409 `…questionnaire_version_stale`. */
      questionnaireVersionId?: string,
    ): Promise<PeerRequestSaveAnswerResponse> {
      return call(
        `${base(pariwarId)}/${encodeURIComponent(pingId)}/answers/${encodeURIComponent(questionKey)}`,
        PeerRequestSaveAnswerResponse,
        questionnaireVersionId === undefined ? { value } : { value, questionnaireVersionId },
        true,
        'PUT',
        undefined,
        { 'idempotency-key': idempotencyKey },
      );
    },
    submit(pariwarId: string, pingId: string, idempotencyKey: string): Promise<PeerRequestSubmitResponse> {
      return call(`${base(pariwarId)}/${encodeURIComponent(pingId)}/submit`, PeerRequestSubmitResponse, {}, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
  };
}

export type MemberPeerRequestClient = ReturnType<typeof createMemberPeerRequestClient>;

/**
 * PEOPLE WHO KNOW ME — the member client (Story 6.36b, Task 4; `/api/v1/member/known-people`). Every call carries the
 * member bearer. The writes take an `Idempotency-Key` HEADER (a retry of the SAME save reuses its key). ⛔ The numbers
 * sent for matching are ⛔ kept or logged here — the response is the matched POSITIONS only.
 */
export function createMemberKnownPeopleClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);
  const base = '/api/v1/member/known-people';
  const key = (idempotencyKey: string) => ({ 'idempotency-key': idempotencyKey });

  return {
    /**
     * Story 6.36e (NE3, V12) — `purpose: 'nominee_link'` when the member matches to find a NOMINEE who is a member (the
     * server's audit purpose only; the SAME daily budget). Absent ⇒ the body is the 6.36b one, unchanged.
     */
    contactMatches(numbers: readonly string[], purpose?: KnownPeopleContactMatchRequest['purpose']): Promise<KnownPeopleContactMatchResponse> {
      return call(`${base}/contact-matches`, KnownPeopleContactMatchResponse, purpose === undefined ? { numbers } : { numbers, purpose }, true, 'POST');
    },
    ask(mobile: string, foundBy: KnownPeopleFoundByWire, idempotencyKey: string): Promise<KnownPersonAskResponse> {
      return call(base, KnownPersonAskResponse, { mobile, foundBy }, true, 'POST', undefined, key(idempotencyKey));
    },
    /** `opts.signal` aborts the request (TanStack's cancel, or the app's read timeout — 6.36b fix-diff review round 7). */
    list(limit = KNOWN_PEOPLE_LIST_LIMIT_MAX, opts: { signal?: AbortSignal } = {}): Promise<MyKnownPeopleResponse> {
      return call(`${base}?limit=${limit}`, MyKnownPeopleResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
    remove(linkId: string, idempotencyKey: string): Promise<KnownPeopleWriteResponse> {
      return call(`${base}/${encodeURIComponent(linkId)}/remove`, KnownPeopleWriteResponse, {}, true, 'POST', undefined, key(idempotencyKey));
    },
    /** One page of the requests naming the member; pass the previous page's `nextCursor` for the next (review R3). */
    requests(params: { limit?: number; cursor?: string } = {}, opts: { signal?: AbortSignal } = {}): Promise<KnownPeopleRequestsResponse> {
      const search = new URLSearchParams({ limit: String(params.limit ?? KNOWN_PEOPLE_LIST_LIMIT_MAX) });
      if (params.cursor !== undefined) search.set('cursor', params.cursor);
      return call(`${base}/requests?${search.toString()}`, KnownPeopleRequestsResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
    answer(linkId: string, answer: 'accept' | 'decline', idempotencyKey: string): Promise<KnownPeopleWriteResponse> {
      return call(`${base}/requests/${encodeURIComponent(linkId)}/answer`, KnownPeopleWriteResponse, { answer }, true, 'POST', undefined, key(idempotencyKey));
    },
    withdraw(linkId: string, idempotencyKey: string): Promise<KnownPeopleWriteResponse> {
      return call(`${base}/requests/${encodeURIComponent(linkId)}/withdraw`, KnownPeopleWriteResponse, {}, true, 'POST', undefined, key(idempotencyKey));
    },
    /** Story 6.36c (AC5) — the home prompts: which reminder cards to show (200 to ANY member session — RV2). */
    prompts(opts: { signal?: AbortSignal } = {}): Promise<KnownPeoplePromptsResponse> {
      return call(`${base}/prompts`, KnownPeoplePromptsResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
  };
}

export type MemberKnownPeopleClient = ReturnType<typeof createMemberKnownPeopleClient>;

/**
 * THE MEMBER'S PARTNER OFFERS — the member client (Story 12.3, Task 4; `2026-12-01-538` QE5). Every call carries the member bearer;
 * the two writes carry an `Idempotency-Key` HEADER (one key per press, REUSED on a retry — the server derives the lead id from it, so
 * a retry can never record a second interest). ⛔ A lead id is sent or received. Bodyless POSTs send `{}` (a bodyless JSON POST is a
 * Fastify 400). The reads take an `AbortSignal` (the app's read timeout).
 */
export function createMemberOffersClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);
  const base = '/api/v1/member/offers';
  const key = (idempotencyKey: string) => ({ 'idempotency-key': idempotencyKey });
  const page = (limit: number, cursor: string | undefined): string => {
    const search = new URLSearchParams({ limit: String(limit) });
    if (cursor !== undefined) search.set('cursor', cursor);
    return search.toString();
  };
  const offer = (moduleId: string): string => `${base}/${encodeURIComponent(moduleId)}`;

  return {
    /** One page of the shelf; pass the previous page's `next_cursor` for the next. */
    shelf(params: { limit?: number; cursor?: string } = {}, o: { signal?: AbortSignal } = {}): Promise<MemberOffersResponse> {
      return call(`${base}?${page(params.limit ?? MEMBER_OFFERS_PAGE_DEFAULT, params.cursor)}`, MemberOffersResponse, undefined, true, 'GET', undefined, undefined, o.signal);
    },
    /** The four details, their digest, and whether a language must be chosen (`trust_sends` only). */
    interestForm(moduleId: string, o: { signal?: AbortSignal } = {}): Promise<MemberOfferInterestFormResponse> {
      return call(`${offer(moduleId)}/interest-form`, MemberOfferInterestFormResponse, undefined, true, 'GET', undefined, undefined, o.signal);
    },
    /** Show interest — 201 `{ shown_at }` (a replay answers the same). */
    showInterest(moduleId: string, body: MemberOfferInterestRequest, idempotencyKey: string): Promise<MemberOfferInterestResponse> {
      return call(`${offer(moduleId)}/interest`, MemberOfferInterestResponse, body, true, 'POST', undefined, key(idempotencyKey));
    },
    /** The partner's page, after the server's re-check — the ONLY call that returns a URL. Never cached. */
    partnerPage(moduleId: string): Promise<MemberOfferPartnerPageResponse> {
      return call(`${offer(moduleId)}/partner-page`, MemberOfferPartnerPageResponse, {}, true, 'POST');
    },
    /** Fire-and-forget card counts — 204. */
    async counts(events: MemberOfferCountsRequest['events']): Promise<void> {
      // 204 — `call` short-circuits before the throwaway schema is parsed (the `reportUpiFailure` idiom).
      await call(`${base}/counts`, MemberOfferCountsRequest.optional(), { events }, true, 'POST');
    },
    /** One page of the member's interests (also on ended offers). */
    interests(params: { limit?: number; cursor?: string } = {}, o: { signal?: AbortSignal } = {}): Promise<MemberOfferInterestsResponse> {
      return call(
        `${base}/interests?${page(params.limit ?? MEMBER_OFFER_INTERESTS_PAGE_DEFAULT, params.cursor)}`,
        MemberOfferInterestsResponse,
        undefined,
        true,
        'GET',
        undefined,
        undefined,
        o.signal,
      );
    },
    /** Withdraw the interest in this offer (by module — the lead id never reaches the app). */
    withdraw(moduleId: string, idempotencyKey: string): Promise<MemberOfferWithdrawResponse> {
      return call(`${base}/interests/${encodeURIComponent(moduleId)}/withdraw`, MemberOfferWithdrawResponse, {}, true, 'POST', undefined, key(idempotencyKey));
    },
  };
}

export type MemberOffersClient = ReturnType<typeof createMemberOffersClient>;

/**
 * A NOMINEE WHO IS ALSO A MEMBER — the member client (Story 6.36e, AC2 / AC4). The declarer's marks (Life Events), the marks
 * naming the member, and their ONE answer (an `Idempotency-Key` HEADER — a retry of the SAME answer reuses its key). The mark
 * itself rides the nominee declare (`memberLink` on each entry). Every call carries the member bearer.
 */
export function createMemberNomineeLinksClient(opts: MemberAuthClientOptions) {
  const { call } = createApiCallers(opts);
  const base = '/api/v1/member/nominee-links';

  return {
    /** The declarer's live marks, one per rank at most (the name only once `confirmed`). */
    links(opts: { signal?: AbortSignal } = {}): Promise<NomineeLinksView> {
      return call('/api/v1/member/life-events/nominee-links', NomineeLinksView, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
    /** One page of the marks naming the member (open first); pass the previous page's `nextCursor` for the next. */
    requests(params: { limit?: number; cursor?: string } = {}, opts: { signal?: AbortSignal } = {}): Promise<NomineeLinkRequestsResponse> {
      const search = new URLSearchParams({ limit: String(params.limit ?? NOMINEE_LINK_REQUESTS_LIMIT_MAX) });
      if (params.cursor !== undefined) search.set('cursor', params.cursor);
      return call(`${base}/requests?${search.toString()}`, NomineeLinkRequestsResponse, undefined, true, 'GET', undefined, undefined, opts.signal);
    },
    answer(linkId: string, answer: NomineeLinkAnswerRequest['answer'], idempotencyKey: string): Promise<NomineeLinkAnswerResponse> {
      return call(`${base}/requests/${encodeURIComponent(linkId)}/answer`, NomineeLinkAnswerResponse, { answer }, true, 'POST', undefined, {
        'idempotency-key': idempotencyKey,
      });
    },
  };
}

export type MemberNomineeLinksClient = ReturnType<typeof createMemberNomineeLinksClient>;
export { PeerAnswerEditor, RELOAD_REFETCH_BOUND_MS, mergeCarried, withTimeout, type CarriedDraft, type PeerAnswerEditorSnapshot } from './peer-answer-editor';

/**
 * ⭐ Story 11b.4 — the family memorial's MEMBER client (the Ravi-mode session-as-deceased). A SEPARATE factory sharing only
 * the `call` / `callMultipart` machinery (the helpdesk precedent). Every refusal surfaces as `ApiError`; the app keys on
 * `error.code` (`memorial.*`) for its Pattern-4 copy, and on `auth.step_up_required` to run the NOMINEE's handover code
 * (`use-handover-otp.ts` — ⛔ never `useStepUpGate`) and retry once.
 */
export function createMemberMemorialClient(opts: MemberAuthClientOptions) {
  const { call, callMultipart } = createApiCallers(opts);
  const base = '/api/v1/member/memorial';
  return {
    /** The home probe — ⛔ decrypt on the server; `{ memorialEntry: false }` when there is nothing to write about. */
    entry(): Promise<MemorialEntryResponse> {
      return call(`${base}/entry`, MemorialEntryResponse, undefined, true, 'GET');
    },
    /** The family's own view — `{ memorial: null }` when there is no drive (or the surface is dark). */
    view(): Promise<MemorialMemberViewResponse> {
      return call(base, MemorialMemberViewResponse, undefined, true, 'GET');
    },
    /**
     * Send (multipart): the fields `body`, `altText`, `authorisationCopyVersion`, `authorisationLocale`, `keepPreviousPhoto`
     * and an optional `photo` file (RN: `{ uri, name, type }`). `idempotencyKey` rides a HEADER — a retry with the SAME key
     * replays the first result (200) instead of creating a second version.
     */
    send(form: FormData, opts2: { idempotencyKey: string }): Promise<MemorialSendResponse> {
      return callMultipart(`${base}/submissions`, MemorialSendResponse, form, { 'idempotency-key': opts2.idempotencyKey });
    },
    /** Withdraw the latest version while it is with the Trust. ⛔ No body: `'{}'` (a bodyless JSON POST is a Fastify 400). */
    withdraw(submissionId: string): Promise<MemorialWithdrawResponse> {
      return call(`${base}/submissions/${encodeURIComponent(submissionId)}/withdraw`, MemorialWithdrawResponse, {}, true, 'POST');
    },
  };
}
