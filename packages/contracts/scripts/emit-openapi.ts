// packages/contracts/scripts/emit-openapi.ts
//
// Build-time OpenAPI 3.1 spec emission from the Zod schemas in packages/contracts/.
// Per architecture §3.2 line 1862-1865: "Generator output committed to the
// repository (openapi/v1.yaml or equivalent). CI verifies that re-running the
// generator produces byte-identical output."
//
// At Story 1.4 the only registered endpoint is the toy _common/health contract;
// substantive endpoints land at Story 1.9+ when apps/api/ substantively populates.
// The script's job at Story 1.4 is to STRUCTURALLY PROVE the pipeline.

import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import * as yaml from 'yaml';

// Must run before schema modules are imported so .openapi() is available on
// all Zod schema instances. Dynamic imports below enforce this ordering
// explicitly — static imports are hoisted above all statements in ESM and
// would execute before this line.
extendZodWithOpenApi(z);

// Dynamic imports so extendZodWithOpenApi runs before schema construction.
const { HealthResponse } = await import('../src/_common/health.js');
// Story 13.9 — a registration a field worker starts for a person.
const registrationDraftContracts = await import('../src/registration-drafts/index.js');
const { ErrorResponse } = await import('../src/_common/errors.js');
// Story 1.7 — Pariwar-Passport transport contracts. Register components/schemas
// only (no paths): apps/api routes land at Story 1.9+, so a `paths` entry would
// be speculative. Schemas are safe to publish as reusable components now.
const { BrandingBundle } = await import('../src/pariwar-passport/branding-bundle.js');
const { PariwarPassportResponse } = await import('../src/pariwar-passport/passport.js');
// Story 1.8 — RBAC transport contracts. Register components/schemas only (no
// paths): apps/api role-admin routes land at Story 1.9+, so a `paths` entry would
// be speculative (mirror Story 1.7). Schemas are safe to publish as reusable
// components now.
const { ScopeDimensionSchema } = await import('../src/rbac/scope.js');
const { PermissionKeySchema, PermissionCatalogSchema } = await import(
  '../src/rbac/permissions.js'
);
const { RoleBundleSchema, RoleGrantSchema } = await import('../src/rbac/roles.js');
// Story 1.10 — audit-log transport contract. Component/schema only (no paths):
// the tenant-scoped audit READ endpoints land at Story 1.11b (mirror 1.7/1.8).
// Story 1.11a — the on-demand integrity-verification request + verdict-result.
// This DOES register a real `path` (POST /api/v1/audit/verify-integrity) because
// apps/api serves it now; the verdict READ surface is still Story 1.11b.
// Story 1.11b — the verdict READ surface (history list) + the acknowledgement
// request/result shapes the trustee UI consumes.
const {
  AuditLogEntryContract,
  AuditIntegrityCheckRequest,
  AuditIntegrityCheckResult,
  AuditIntegrityCheckListItem,
  AuditIntegrityCheckList,
  AuditIntegrityAcknowledgeRequest,
  AuditIntegrityAcknowledgement,
} = await import('../src/audit/index.js');
// Story 1.9 — admin-auth transport contracts. THE FIRST REAL `paths` (Stories
// 1.4/1.7/1.8 registered components-only). apps/api now serves these routes.
const {
  LoginRequest,
  LoginResponse,
  PasskeyRegisterOptionsRequest,
  PasskeyRegisterVerifyRequest,
  PasskeyRegisterVerifyResponse,
  PasskeyAuthOptionsRequest,
  PasskeyAuthVerifyRequest,
  PasskeyAuthVerifyResponse,
  RecoveryConsumeRequest,
  RecoveryConsumeResponse,
  PasswordResetRequestRequest,
  PasswordResetRequestResponse,
  PasswordResetConsumeRequest,
  PasswordResetConsumeResponse,
  StepUpRequestRequest,
  StepUpRequestResponse,
  StepUpVerifyRequest,
  StepUpVerifyResponse,
  // Story 1.11b — session introspection (DD-6): the global-scope grant read the
  // admin SPA gates nav + routes on.
  SessionResponse,
} = await import('../src/auth/index.js');
// Story 1.15 — multi-Pariwar provisioning transport contracts. THE FIRST
// global-scoped, permission-gated WRITE surface; apps/api serves these routes now,
// so they register real `paths` (mirror 1.9/1.11a). REUSES the 1.7 passport +
// branding components by $ref (PariwarPassportResponse / BrandingBundle).
const {
  AddPariwarRequest,
  DeployStatusView,
  DeployTriggerResponse,
  ProvisionedPariwar,
  ProvisioningStatusList,
} = await import('../src/pariwar-provisioning/index.js');
// Story 2.4 — Niyamavali amendment-workflow contracts. THE FIRST niyamavali
// endpoints (the 2.3 clause DTOs were components-free), so apps/api serves these
// tenant-scoped routes now and they register real `paths` + components.
const {
  ClauseVersionResponse,
  NiyamavaliAmendmentResponse,
  ClauseDraftResponse,
  ClauseDraftStatusSchema,
  CreateDraftBody,
  UpdateClauseDraftRequest,
  ToneReviewSignoffRequest,
  DiffPreviewResponse,
  PublishClauseResponse,
} = await import('../src/rules/index.js');
// Story 2.6 — T&C version-registry contracts. THE FIRST T&C endpoints (trustee
// create + approve), so apps/api serves these tenant-scoped routes now and they
// register real `paths` + components (mirror Story 2.4).
const { TcVersionResponse, CreateTcVersionRequest, ApproveTcVersionRequest } = await import(
  '../src/terms-and-conditions/index.js'
);
// Story 3.2 — member mobile+OTP auth contracts. THE FIRST members/ endpoints
// (mobile login OTP → session, refresh, multi-Pariwar select, member step-up), so
// apps/api serves these routes now and they register real `paths` + components.
const {
  MemberOtpRequestRequest,
  MemberOtpRequestResponse,
  MemberOtpVerifyRequest,
  MemberOtpVerifyResponse,
  MemberFullSession,
  MemberSelectPariwarRequest,
  MemberTokenRefreshRequest,
  MemberStepUpRequestRequest,
  MemberStepUpRequestResponse,
  MemberStepUpVerifyRequest,
  MemberStepUpVerifyResponse,
  // Story 3.6a — first-signup member-creation request (response reuses MemberFullSession).
  MemberSignupCreateRequest,
  // Story 3.15 — "Did someone help you register?" (the field worker's 6-digit code at signup).
  MemberAssistedCodeRequest,
  MemberAssistedCodeResponse,
  MemberAssistedCodeStatusResponse,
  // Story 3.18 — the step a person who has not joined stopped at (the Home "Finish joining" card).
  MemberInviteLinkRequest,
  MemberInviteLinkResponse,
  MemberJoiningNextStepResponse,
  // Story 3.20 — a member's designation (the joining step and Life Events).
  MemberDesignationRequest,
  MemberDesignationResponse,
} = await import('../src/members/index.js');
// Story 3.6a — the member-facing T&C read/accept DTOs (the signup wizard's `tc` step; the SECOND
// consent-registry consumer). The MEMBER surface, distinct from the trustee authoring contracts.
const { MemberTermsResponse, MemberTermsAcceptRequest, MemberTermsAcceptResponse } = await import(
  '../src/terms/index.js'
);
// Story 3.3b — the signup KYC-step DTOs. THE FIRST KYC endpoints (3.3a's KycProvider seam
// shipped components-free), so apps/api serves these routes now and they register real
// `paths` + components. The callback is PUBLIC (state-correlated); the rest are member-session.
const {
  KycInitiateResponse,
  KycCallbackRequest,
  KycConfirmRequest,
  KycManualSubmitRequest,
  KycProfileSummaryResponse,
  KycStatusResponse,
} = await import('../src/kyc/index.js');
// Story 3.4 — the signup nominee-declaration DTOs (declare + status). The third signup-
// wizard SURFACE; both routes are member-session-gated (no step-up at signup — 3.9 adds it).
const { NomineeDeclareRequest, NomineeStatusResponse } = await import('../src/nominee/index.js');
// Story 5.2 — push device-token registration DTOs (member + admin endpoints; shared request/ack).
// Story 5.3 — per-Pariwar WhatsApp Business config DTOs (trustee admin endpoints; config + templates).
const { WaConfigDto, WaConfigResponse, WaTemplateDto, WaTemplatesResponse, TelegramConfigDto, TelegramConfigResponse } =
  await import('../src/channel-config/index.js');
const { DeviceTokenRegisterRequest, DeviceTokenRegisterResponse } = await import(
  '../src/device-tokens/index.js'
);
// Story 5.4 — the member WhatsApp opt-in DTOs (mint PENDING → deep-link + phrase, status, revoke).
// Member-session-gated; the inbound-webhook worker advances PENDING → ACTIVE out-of-band.
// Story 5.13 — the WhatsApp code for a member whose WhatsApp is on another phone (send / verify + the shared error details).
const {
  CreateWaOptInResponse,
  WaOptInStatusResponse,
  RevokeWaOptInResponse,
  SendWaOptInCodeRequest,
  SendWaOptInCodeResponse,
  VerifyWaOptInCodeRequest,
  VerifyWaOptInCodeResponse,
  WaOptInCodeErrorDetails,
} = await import('../src/wa-opt-in/index.js');
// Story 6.35 — the member's chosen app language (GET / PUT, member-session-gated).
const { MemberLanguageSetRequest, MemberLanguageResponse } = await import('../src/member-language/index.js');
// Story 5.5 — the member Telegram opt-in DTOs (mint PENDING → t.me `/start` deep-link, status, revoke).
// Member-session-gated; the tg-webhook-processor worker advances PENDING → ACTIVE out-of-band.
const { TelegramOptInRequestResponse, TelegramOptInStatusResponse, RevokeTelegramOptInResponse } =
  await import('../src/telegram-opt-in/index.js');
// Story 5.14 — the Trust's announcement channels: the admin config + "Posts" list (`pariwar.configure_channels`) and the member read.
const {
  AnnouncementChannelsConfigDto,
  AnnouncementChannelsConfigResponse,
  AnnouncementPostsResponse,
  AnnouncementChannelsMemberResponse,
} = await import('../src/announcement-channels/index.js');
// Story 7.10 — the member pool-onboarding-tutorial outcome DTO (record completion/skip). Member-session
// -gated; recorded server-side as a member-level audit line for analytics (best-effort telemetry).
const { PoolOnboardingOutcomeRequest } = await import('../src/pool-onboarding/index.js');
// Story 8.5 — the UPI Failure Coach anonymous failure-report DTO (mode enum ONLY, no free-text). Member
// -session-gated; recorded server-side as a member-level, mode-in-the-action-name audit line (best-effort).
const { ContributionFailureReportRequest } = await import('../src/contributions/index.js');
// Story 8.6 — the Yogdaan Bahi contribution-history read model (a member's OWN self-view).
const { ContributionHistoryResponse } = await import('../src/contributions/index.js');
// ⭐ Story 11b.15 — the member's drive list (the fourth tab's read).
const { MemberDriveListEntry, MemberDriveListQuery, MemberDriveListResponse } = await import(
  '../src/contributions/index.js'
);
// ⭐⭐ Story 11b.17 — the MEMBER'S VIEW OF ONE DRIVE (the per-drive detail, with the nominee's
// complete UNMASKED banking coordinates — which the PUBLIC page carries NONE of since story A).
const {
  MemberDriveDetailParams,
  MemberDriveDetailResponse,
  MemberDriveNomineeAccountView,
} = await import('../src/contributions/index.js');
// Story 5.8 — the trustee degraded-mode declare/revoke/read DTOs (admin-session + declare_degraded_mode).
const {
  DegradedModeDeclareRequest,
  DegradedModeDeclarationResponse,
  DegradedModeActiveResponse,
  DegradedBridgeSmsSwitchResponse,
  DegradedBridgeSmsSwitchSetRequest,
} = await import('../src/degraded-mode/index.js');
// Story 14.1 — the disaster-window admin DTOs (disaster.declare; propose / confirm / withdraw + the reads). Story 14.1a — the Trustee
// Panel's recorded decision (disaster.record_decision) and the two-account end proposals; the one-holder end is removed.
const {
  DisasterWindowProposeRequest,
  DisasterWindowEndProposeRequest,
  DisasterWindowResponse,
  DisasterDecisionRecordRequest,
  DisasterDecisionRevokeRequest,
  DisasterDecisionResponse,
  DisasterDecisionListQuery,
  DisasterDecisionListResponse,
  DisasterWindowListQuery,
  DisasterWindowListResponse,
  DisasterWindowActiveQuery,
  DisasterWindowActiveListResponse,
} = await import('../src/disaster-window/index.js');
// Story 10.30 — the directory-publication kill-switch admin DTOs (super_admin-only status read + flip).
const { DirectoryPublicationStatusResponse, SetDirectoryPublicationRequest } = await import(
  '../src/directory-publication/index.js'
);
// Story 11b.3a — the nominee-bank masking-schedule admin DTOs (super_admin-only schedule read +
// governed change). ⛔ The setting is a discriminated union of cl.10(c)'s three, ⛔ never a boolean.
const { NomineeBankMaskingScheduleResponse, SetNomineeBankMaskingRequest } = await import(
  '../src/nominee-bank-masking/index.js'
);
// Story 11b.13 — the per-Pariwar DRIVE TARGET admin DTOs: the reveal switches (⛔ `super_admin` ONLY).
const { DriveTargetVisibilityResponse, SetDriveTargetVisibilityRequest } = await import(
  '../src/drive-target/index.js'
);
// Story 11b.7 — the per-Pariwar SAHYOG TOTALS admin DTO (`reconciliation.review`). ⛔ ADMIN ONLY —
// a public total needs a trustee-attested entry first (Decision `2026-12-19-614`).
const { PariwarSahyogTotalsResponse } = await import('../src/sahyog-totals/index.js');
// Story 3.5 — the signup medical-disclosure DTOs (submit + status + ima-list). The fourth
// signup-wizard SURFACE; all routes are member-session-gated (no step-up at signup — 3.9 adds it).
const { MedicalDiscloseRequest, MedicalDisclosureStatusResponse, ImaListResponse } = await import(
  '../src/medical/index.js'
);
// Story 3.6b — the signup ₹110 Vyawastha Shulk DTOs (intent + confirm + status). The FINAL
// signup-wizard SURFACE (closes the loop); all routes are member-session-gated.
const {
  VyawasthaShulkIntentResponse,
  VyawasthaShulkConfirmRequest,
  VyawasthaShulkConfirmResponse,
  VyawasthaShulkStatusResponse,
  VyawasthaShulkHomeCardsResponse,
  VyawasthaShulkSubmitRequest,
  VyawasthaShulkSubmitResponse,
  // Story 3.8 — the renewal/validity surface: the FR-12A status payload + the renewal-confirm response.
  VyawasthaShulkRenewalStatusResponse,
  VyawasthaShulkRenewalConfirmResponse,
} = await import('../src/payments/index.js');

// Annotate schemas with their OpenAPI component name, then register for $ref
// resolution. Using registry.register() (not registerComponent) is the correct
// pattern for Zod schemas in @asteasolutions/zod-to-openapi — registerComponent
// is for raw OpenAPI objects (securitySchemes, responses, etc.).
const HealthResponseSchema = HealthResponse.openapi('HealthResponse');
const ErrorResponseSchema = ErrorResponse.openapi('ErrorResponse');
const BrandingBundleSchema = BrandingBundle.openapi('BrandingBundle');
const PariwarPassportResponseSchema = PariwarPassportResponse.openapi(
  'PariwarPassportResponse',
);
// Story 1.8 — RBAC component schemas.
const ScopeDimensionComponent = ScopeDimensionSchema.openapi('ScopeDimension');
const PermissionKeyComponent = PermissionKeySchema.openapi('PermissionKey');
const PermissionCatalogComponent = PermissionCatalogSchema.openapi('PermissionCatalog');
const RoleBundleComponent = RoleBundleSchema.openapi('RoleBundle');
const RoleGrantComponent = RoleGrantSchema.openapi('RoleGrant');

// Story 1.10 — audit-log-entry component schema.
const AuditLogEntryComponent = AuditLogEntryContract.openapi('AuditLogEntry');
// Story 1.11a — integrity-verification request + verdict-result component schemas.
const AuditIntegrityCheckRequestComponent = AuditIntegrityCheckRequest.openapi(
  'AuditIntegrityCheckRequest',
);
const AuditIntegrityCheckResultComponent = AuditIntegrityCheckResult.openapi(
  'AuditIntegrityCheckResult',
);
// Story 1.11b — history list item (verdict + most-recent acknowledgement) + the
// list response + the acknowledge request/result.
const AuditIntegrityCheckListItemComponent = AuditIntegrityCheckListItem.openapi(
  'AuditIntegrityCheckListItem',
);
const AuditIntegrityCheckListComponent = AuditIntegrityCheckList.openapi(
  'AuditIntegrityCheckList',
);
const AuditIntegrityAcknowledgeRequestComponent = AuditIntegrityAcknowledgeRequest.openapi(
  'AuditIntegrityAcknowledgeRequest',
);
const AuditIntegrityAcknowledgementComponent = AuditIntegrityAcknowledgement.openapi(
  'AuditIntegrityAcknowledgement',
);

// Story 1.15 — provisioning component schemas.
const AddPariwarRequestComponent = AddPariwarRequest.openapi('AddPariwarRequest');
const DeployStatusViewComponent = DeployStatusView.openapi('DeployStatusView');
const DeployTriggerResponseComponent = DeployTriggerResponse.openapi('DeployTriggerResponse');
const ProvisionedPariwarComponent = ProvisionedPariwar.openapi('ProvisionedPariwar');
const ProvisioningStatusListComponent = ProvisioningStatusList.openapi('ProvisioningStatusList');

// Story 2.4 — Niyamavali amendment-workflow component schemas.
const ClauseVersionResponseComponent = ClauseVersionResponse.openapi('ClauseVersionResponse');
const NiyamavaliAmendmentResponseComponent = NiyamavaliAmendmentResponse.openapi(
  'NiyamavaliAmendmentResponse',
);
const ClauseDraftResponseComponent = ClauseDraftResponse.openapi('ClauseDraftResponse');
const CreateDraftBodyComponent = CreateDraftBody.openapi('CreateDraftBody');
const UpdateClauseDraftRequestComponent = UpdateClauseDraftRequest.openapi('UpdateClauseDraftRequest');
const ToneReviewSignoffRequestComponent = ToneReviewSignoffRequest.openapi('ToneReviewSignoffRequest');
const DiffPreviewResponseComponent = DiffPreviewResponse.openapi('DiffPreviewResponse');
const PublishClauseResponseComponent = PublishClauseResponse.openapi('PublishClauseResponse');

// Story 2.6 — T&C version-registry component schemas.
const TcVersionResponseComponent = TcVersionResponse.openapi('TcVersionResponse');
const CreateTcVersionRequestComponent = CreateTcVersionRequest.openapi('CreateTcVersionRequest');
const ApproveTcVersionRequestComponent = ApproveTcVersionRequest.openapi('ApproveTcVersionRequest');

// Story 1.9 — admin-auth component schemas (request + response objects).
const authComponents = {
  LoginRequest: LoginRequest.openapi('LoginRequest'),
  LoginResponse: LoginResponse.openapi('LoginResponse'),
  PasskeyRegisterOptionsRequest: PasskeyRegisterOptionsRequest.openapi('PasskeyRegisterOptionsRequest'),
  PasskeyRegisterVerifyRequest: PasskeyRegisterVerifyRequest.openapi('PasskeyRegisterVerifyRequest'),
  PasskeyRegisterVerifyResponse: PasskeyRegisterVerifyResponse.openapi('PasskeyRegisterVerifyResponse'),
  PasskeyAuthOptionsRequest: PasskeyAuthOptionsRequest.openapi('PasskeyAuthOptionsRequest'),
  PasskeyAuthVerifyRequest: PasskeyAuthVerifyRequest.openapi('PasskeyAuthVerifyRequest'),
  PasskeyAuthVerifyResponse: PasskeyAuthVerifyResponse.openapi('PasskeyAuthVerifyResponse'),
  RecoveryConsumeRequest: RecoveryConsumeRequest.openapi('RecoveryConsumeRequest'),
  RecoveryConsumeResponse: RecoveryConsumeResponse.openapi('RecoveryConsumeResponse'),
  PasswordResetRequestRequest: PasswordResetRequestRequest.openapi('PasswordResetRequestRequest'),
  PasswordResetRequestResponse: PasswordResetRequestResponse.openapi('PasswordResetRequestResponse'),
  PasswordResetConsumeRequest: PasswordResetConsumeRequest.openapi('PasswordResetConsumeRequest'),
  PasswordResetConsumeResponse: PasswordResetConsumeResponse.openapi('PasswordResetConsumeResponse'),
  StepUpRequestRequest: StepUpRequestRequest.openapi('StepUpRequestRequest'),
  StepUpRequestResponse: StepUpRequestResponse.openapi('StepUpRequestResponse'),
  StepUpVerifyRequest: StepUpVerifyRequest.openapi('StepUpVerifyRequest'),
  StepUpVerifyResponse: StepUpVerifyResponse.openapi('StepUpVerifyResponse'),
  // Story 1.11b — session introspection response.
  SessionResponse: SessionResponse.openapi('SessionResponse'),
} as const;

const registry = new OpenAPIRegistry();

registry.register('HealthResponse', HealthResponseSchema);
registry.register('ErrorResponse', ErrorResponseSchema);
registry.register('BrandingBundle', BrandingBundleSchema);
registry.register('PariwarPassportResponse', PariwarPassportResponseSchema);
registry.register('ScopeDimension', ScopeDimensionComponent);
registry.register('PermissionKey', PermissionKeyComponent);
registry.register('PermissionCatalog', PermissionCatalogComponent);
registry.register('RoleBundle', RoleBundleComponent);
registry.register('RoleGrant', RoleGrantComponent);
// Story 1.10 — audit-log-entry component (no path; reads are Story 1.11b).
registry.register('AuditLogEntry', AuditLogEntryComponent);
// Story 1.11a — integrity-verification request + verdict-result components.
registry.register('AuditIntegrityCheckRequest', AuditIntegrityCheckRequestComponent);
registry.register('AuditIntegrityCheckResult', AuditIntegrityCheckResultComponent);
// Story 1.11b — history list + acknowledgement components.
registry.register('AuditIntegrityCheckListItem', AuditIntegrityCheckListItemComponent);
registry.register('AuditIntegrityCheckList', AuditIntegrityCheckListComponent);
registry.register('AuditIntegrityAcknowledgeRequest', AuditIntegrityAcknowledgeRequestComponent);
registry.register('AuditIntegrityAcknowledgement', AuditIntegrityAcknowledgementComponent);
// Story 1.15 — provisioning components (PariwarPassportResponse + BrandingBundle
// are already registered above, so ProvisionedPariwar $refs them).
registry.register('AddPariwarRequest', AddPariwarRequestComponent);
registry.register('DeployStatusView', DeployStatusViewComponent);
registry.register('DeployTriggerResponse', DeployTriggerResponseComponent);
registry.register('ProvisionedPariwar', ProvisionedPariwarComponent);
registry.register('ProvisioningStatusList', ProvisioningStatusListComponent);
// Story 2.4 — Niyamavali amendment-workflow components.
registry.register('ClauseVersionResponse', ClauseVersionResponseComponent);
registry.register('NiyamavaliAmendmentResponse', NiyamavaliAmendmentResponseComponent);
registry.register('ClauseDraftResponse', ClauseDraftResponseComponent);
registry.register('CreateDraftBody', CreateDraftBodyComponent);
registry.register('UpdateClauseDraftRequest', UpdateClauseDraftRequestComponent);
registry.register('ToneReviewSignoffRequest', ToneReviewSignoffRequestComponent);
registry.register('DiffPreviewResponse', DiffPreviewResponseComponent);
registry.register('PublishClauseResponse', PublishClauseResponseComponent);
// Story 2.6 — T&C version-registry components.
registry.register('TcVersionResponse', TcVersionResponseComponent);
registry.register('CreateTcVersionRequest', CreateTcVersionRequestComponent);
registry.register('ApproveTcVersionRequest', ApproveTcVersionRequestComponent);

// Story 1.9 — register the admin-auth components.
for (const [name, schema] of Object.entries(authComponents)) {
  registry.register(name, schema);
}

// Story 3.2 — member mobile+OTP auth components. MemberFullSession is registered
// once + $ref'd by the verify union, the select response, and the refresh response.
const memberComponents = {
  MemberOtpRequestRequest: MemberOtpRequestRequest.openapi('MemberOtpRequestRequest'),
  MemberOtpRequestResponse: MemberOtpRequestResponse.openapi('MemberOtpRequestResponse'),
  MemberFullSession: MemberFullSession.openapi('MemberFullSession'),
  MemberOtpVerifyRequest: MemberOtpVerifyRequest.openapi('MemberOtpVerifyRequest'),
  MemberOtpVerifyResponse: MemberOtpVerifyResponse.openapi('MemberOtpVerifyResponse'),
  MemberSelectPariwarRequest: MemberSelectPariwarRequest.openapi('MemberSelectPariwarRequest'),
  MemberTokenRefreshRequest: MemberTokenRefreshRequest.openapi('MemberTokenRefreshRequest'),
  MemberStepUpRequestRequest: MemberStepUpRequestRequest.openapi('MemberStepUpRequestRequest'),
  MemberStepUpRequestResponse: MemberStepUpRequestResponse.openapi('MemberStepUpRequestResponse'),
  MemberStepUpVerifyRequest: MemberStepUpVerifyRequest.openapi('MemberStepUpVerifyRequest'),
  MemberStepUpVerifyResponse: MemberStepUpVerifyResponse.openapi('MemberStepUpVerifyResponse'),
  // Story 3.6a — first-signup member-creation request (the response is MemberFullSession, above).
  MemberSignupCreateRequest: MemberSignupCreateRequest.openapi('MemberSignupCreateRequest'),
} as const;
for (const [name, schema] of Object.entries(memberComponents)) {
  registry.register(name, schema);
}

// Story 3.15 — the assisted-code components (the signup wizard's `assisted` step).
const memberAssistedCodeComponents = {
  MemberAssistedCodeRequest: MemberAssistedCodeRequest.openapi('MemberAssistedCodeRequest'),
  MemberAssistedCodeResponse: MemberAssistedCodeResponse.openapi('MemberAssistedCodeResponse'),
  MemberAssistedCodeStatusResponse: MemberAssistedCodeStatusResponse.openapi('MemberAssistedCodeStatusResponse'),
} as const;
for (const [name, schema] of Object.entries(memberAssistedCodeComponents)) {
  registry.register(name, schema);
}

// Story 3.6a — member-facing T&C read/accept components (the signup wizard's `tc` step).
const memberTermsComponents = {
  MemberTermsResponse: MemberTermsResponse.openapi('MemberTermsResponse'),
  MemberTermsAcceptRequest: MemberTermsAcceptRequest.openapi('MemberTermsAcceptRequest'),
  MemberTermsAcceptResponse: MemberTermsAcceptResponse.openapi('MemberTermsAcceptResponse'),
} as const;
for (const [name, schema] of Object.entries(memberTermsComponents)) {
  registry.register(name, schema);
}

// Story 3.3b — signup KYC-step components (the first KYC HTTP DTOs).
const kycComponents = {
  KycInitiateResponse: KycInitiateResponse.openapi('KycInitiateResponse'),
  KycCallbackRequest: KycCallbackRequest.openapi('KycCallbackRequest'),
  KycConfirmRequest: KycConfirmRequest.openapi('KycConfirmRequest'),
  KycManualSubmitRequest: KycManualSubmitRequest.openapi('KycManualSubmitRequest'),
  KycProfileSummaryResponse: KycProfileSummaryResponse.openapi('KycProfileSummaryResponse'),
  KycStatusResponse: KycStatusResponse.openapi('KycStatusResponse'),
} as const;
for (const [name, schema] of Object.entries(kycComponents)) {
  registry.register(name, schema);
}

// Story 3.4 — signup nominee-declaration components (declare request + status response).
const nomineeComponents = {
  NomineeDeclareRequest: NomineeDeclareRequest.openapi('NomineeDeclareRequest'),
  NomineeStatusResponse: NomineeStatusResponse.openapi('NomineeStatusResponse'),
} as const;
for (const [name, schema] of Object.entries(nomineeComponents)) {
  registry.register(name, schema);
}

// Story 5.2 — push device-token registration components (shared request + ack).
const deviceTokenComponents = {
  DeviceTokenRegisterRequest: DeviceTokenRegisterRequest.openapi('DeviceTokenRegisterRequest'),
  DeviceTokenRegisterResponse: DeviceTokenRegisterResponse.openapi('DeviceTokenRegisterResponse'),
} as const;
for (const [name, schema] of Object.entries(deviceTokenComponents)) {
  registry.register(name, schema);
}

// Story 5.4 — member WhatsApp opt-in components (mint / status / revoke).
const waOptInComponents = {
  CreateWaOptInResponse: CreateWaOptInResponse.openapi('CreateWaOptInResponse'),
  WaOptInStatusResponse: WaOptInStatusResponse.openapi('WaOptInStatusResponse'),
  RevokeWaOptInResponse: RevokeWaOptInResponse.openapi('RevokeWaOptInResponse'),
  // Story 5.13 — the WhatsApp code.
  SendWaOptInCodeRequest: SendWaOptInCodeRequest.openapi('SendWaOptInCodeRequest'),
  SendWaOptInCodeResponse: SendWaOptInCodeResponse.openapi('SendWaOptInCodeResponse'),
  VerifyWaOptInCodeRequest: VerifyWaOptInCodeRequest.openapi('VerifyWaOptInCodeRequest'),
  VerifyWaOptInCodeResponse: VerifyWaOptInCodeResponse.openapi('VerifyWaOptInCodeResponse'),
  WaOptInCodeErrorDetails: WaOptInCodeErrorDetails.openapi('WaOptInCodeErrorDetails'),
} as const;
for (const [name, schema] of Object.entries(waOptInComponents)) {
  registry.register(name, schema);
}

// Story 6.35 — the member's chosen app language components.
const memberLanguageComponents = {
  MemberLanguageSetRequest: MemberLanguageSetRequest.openapi('MemberLanguageSetRequest'),
  MemberLanguageResponse: MemberLanguageResponse.openapi('MemberLanguageResponse'),
} as const;
for (const [name, schema] of Object.entries(memberLanguageComponents)) {
  registry.register(name, schema);
}

// Story 5.5 — member Telegram opt-in components (request-mint / status / revoke).
const telegramOptInComponents = {
  TelegramOptInRequestResponse: TelegramOptInRequestResponse.openapi('TelegramOptInRequestResponse'),
  TelegramOptInStatusResponse: TelegramOptInStatusResponse.openapi('TelegramOptInStatusResponse'),
  RevokeTelegramOptInResponse: RevokeTelegramOptInResponse.openapi('RevokeTelegramOptInResponse'),
} as const;
for (const [name, schema] of Object.entries(telegramOptInComponents)) {
  registry.register(name, schema);
}

// Story 5.14 — the Trust's announcement channels components (admin config + "Posts" list; the member read).
const announcementChannelsComponents = {
  AnnouncementChannelsConfigDto: AnnouncementChannelsConfigDto.openapi('AnnouncementChannelsConfigDto'),
  AnnouncementChannelsConfigResponse: AnnouncementChannelsConfigResponse.openapi('AnnouncementChannelsConfigResponse'),
  AnnouncementPostsResponse: AnnouncementPostsResponse.openapi('AnnouncementPostsResponse'),
  AnnouncementChannelsMemberResponse: AnnouncementChannelsMemberResponse.openapi('AnnouncementChannelsMemberResponse'),
} as const;
for (const [name, schema] of Object.entries(announcementChannelsComponents)) {
  registry.register(name, schema);
}

// Story 7.10 — member pool-onboarding-tutorial outcome component (record completion/skip).
const poolOnboardingComponents = {
  PoolOnboardingOutcomeRequest: PoolOnboardingOutcomeRequest.openapi('PoolOnboardingOutcomeRequest'),
} as const;
for (const [name, schema] of Object.entries(poolOnboardingComponents)) {
  registry.register(name, schema);
}

// Story 8.5 — UPI Failure Coach anonymous failure-report component (mode enum only; no free-text — AC3).
const contributionFailureComponents = {
  ContributionFailureReportRequest: ContributionFailureReportRequest.openapi('ContributionFailureReportRequest'),
} as const;
for (const [name, schema] of Object.entries(contributionFailureComponents)) {
  registry.register(name, schema);
}

// Story 8.6 — Yogdaan Bahi contribution-history read component (a member's OWN self-view: rows with the
// four-state status + PII-shielded deceased-family identity + the Contribution-Note seam; NO other-member
// field, NO UTR/tr, NO nominee/bank data).
const contributionHistoryComponents = {
  ContributionHistoryResponse: ContributionHistoryResponse.openapi('ContributionHistoryResponse'),
} as const;
for (const [name, schema] of Object.entries(contributionHistoryComponents)) {
  registry.register(name, schema);
}

// ⭐ Story 11b.15 — the MEMBER'S DRIVE LIST read component: every drive in the member's OWN Pariwar
// at `live` · `closed` · `settled`, paginated. Its field set is a FLOOR set by the PUBLIC Sahyog
// Drive index (`2026-09-04-189` cl.3 — *member ≥ public*). ⛔ NO banking coordinates (story F's),
// ⛔ no contributor names, ⛔ no per-member amounts, ⛔ no `spawned` rows.
const memberDriveListComponents = {
  MemberDriveListEntry: MemberDriveListEntry.openapi('MemberDriveListEntry'),
  MemberDriveListResponse: MemberDriveListResponse.openapi('MemberDriveListResponse'),
} as const;
for (const [name, schema] of Object.entries(memberDriveListComponents)) {
  registry.register(name, schema);
}

// ⭐⭐ Story 11b.17 — the MEMBER'S DRIVE DETAIL components. ⚠⛔ A **NEW CONTRACT** and ⛔ NOT a field
// added to `MemberDriveListEntry`: that entry is `.strict()` and `api-client`'s `call` throws, so one
// additive field BLANKS THE WHOLE TAB for every member on an installed build older than the API
// release. ⛔ NO `vpa` on this wire, on ⛔ any drive, in ⛔ any stage (`2026-09-10-212` cl.2 ruled the
// UPI ID onto the PAYMENT screen; story `8-17` shipped that half).
const memberDriveDetailComponents = {
  MemberDriveNomineeAccountView: MemberDriveNomineeAccountView.openapi('MemberDriveNomineeAccountView'),
  MemberDriveDetailResponse: MemberDriveDetailResponse.openapi('MemberDriveDetailResponse'),
} as const;
for (const [name, schema] of Object.entries(memberDriveDetailComponents)) {
  registry.register(name, schema);
}

// Story 5.3 — WhatsApp Business config components (config singleton + per-category template mapping).
const channelConfigComponents = {
  WaConfigDto: WaConfigDto.openapi('WaConfigDto'),
  WaConfigResponse: WaConfigResponse.openapi('WaConfigResponse'),
  WaTemplateDto: WaTemplateDto.openapi('WaTemplateDto'),
  WaTemplatesResponse: WaTemplatesResponse.openapi('WaTemplatesResponse'),
  // Story 5.5 — Telegram config singleton.
  TelegramConfigDto: TelegramConfigDto.openapi('TelegramConfigDto'),
  TelegramConfigResponse: TelegramConfigResponse.openapi('TelegramConfigResponse'),
} as const;
for (const [name, schema] of Object.entries(channelConfigComponents)) {
  registry.register(name, schema);
}

// Story 5.8 — degraded-mode declaration components (declare request + declaration + active response).
const degradedModeComponents = {
  DegradedModeDeclareRequest: DegradedModeDeclareRequest.openapi('DegradedModeDeclareRequest'),
  DegradedModeDeclarationResponse: DegradedModeDeclarationResponse.openapi('DegradedModeDeclarationResponse'),
  DegradedModeActiveResponse: DegradedModeActiveResponse.openapi('DegradedModeActiveResponse'),
  // Story 5.8b (AC12) — the bridge text's Trust-wide Super Admin switch.
  DegradedBridgeSmsSwitchResponse: DegradedBridgeSmsSwitchResponse.openapi('DegradedBridgeSmsSwitchResponse'),
  DegradedBridgeSmsSwitchSetRequest: DegradedBridgeSmsSwitchSetRequest.openapi('DegradedBridgeSmsSwitchSetRequest'),
} as const;
for (const [name, schema] of Object.entries(degradedModeComponents)) {
  registry.register(name, schema);
}

// Story 10.30 — directory-publication kill-switch components (the status read + the governed flip).
const directoryPublicationComponents = {
  DirectoryPublicationStatusResponse: DirectoryPublicationStatusResponse.openapi(
    'DirectoryPublicationStatusResponse',
  ),
  SetDirectoryPublicationRequest: SetDirectoryPublicationRequest.openapi(
    'SetDirectoryPublicationRequest',
  ),
} as const;
for (const [name, schema] of Object.entries(directoryPublicationComponents)) {
  registry.register(name, schema);
}

// Story 11b.3a — nominee-bank masking-schedule components (the schedule read + the governed change).
// ⛔ The SETTING is a discriminated union of `2026-08-28-160` cl.10(c)'s three (`after_days: 0` /
// `after_days: N` / `permanent`), ⛔ never a boolean: cl.10(d) rules a later "simplification" to one
// a DEFECT, not a cleanup.
const nomineeBankMaskingComponents = {
  NomineeBankMaskingScheduleResponse: NomineeBankMaskingScheduleResponse.openapi(
    'NomineeBankMaskingScheduleResponse',
  ),
  SetNomineeBankMaskingRequest: SetNomineeBankMaskingRequest.openapi(
    'SetNomineeBankMaskingRequest',
  ),
} as const;
for (const [name, schema] of Object.entries(nomineeBankMaskingComponents)) {
  registry.register(name, schema);
}

// Story 11b.13 — per-Pariwar drive-target components: the two shapes of the reveal switches. Story 11b.18 removed the two that set
// a target: it is calculated, per drive (`2026-09-07-204` cl.2).
const driveTargetComponents = {
  DriveTargetVisibilityResponse: DriveTargetVisibilityResponse.openapi(
    'DriveTargetVisibilityResponse',
  ),
  SetDriveTargetVisibilityRequest: SetDriveTargetVisibilityRequest.openapi(
    'SetDriveTargetVisibilityRequest',
  ),
} as const;
for (const [name, schema] of Object.entries(driveTargetComponents)) {
  registry.register(name, schema);
}

// Story 11b.7 — the per-Pariwar Sahyog totals component (admin only).
const sahyogTotalsComponents = {
  PariwarSahyogTotalsResponse: PariwarSahyogTotalsResponse.openapi('PariwarSahyogTotalsResponse'),
} as const;
for (const [name, schema] of Object.entries(sahyogTotalsComponents)) {
  registry.register(name, schema);
}

// Story 3.5 — signup medical-disclosure components (submit request + status response + ima-list).
const medicalComponents = {
  MedicalDiscloseRequest: MedicalDiscloseRequest.openapi('MedicalDiscloseRequest'),
  MedicalDisclosureStatusResponse: MedicalDisclosureStatusResponse.openapi(
    'MedicalDisclosureStatusResponse',
  ),
  ImaListResponse: ImaListResponse.openapi('ImaListResponse'),
} as const;
for (const [name, schema] of Object.entries(medicalComponents)) {
  registry.register(name, schema);
}

// Story 3.6b — signup ₹110 Vyawastha Shulk components (intent response + confirm request/response +
// status response). The final signup-wizard surface.
const vyawasthaShulkComponents = {
  VyawasthaShulkIntentResponse: VyawasthaShulkIntentResponse.openapi('VyawasthaShulkIntentResponse'),
  VyawasthaShulkConfirmRequest: VyawasthaShulkConfirmRequest.openapi('VyawasthaShulkConfirmRequest'),
  VyawasthaShulkConfirmResponse: VyawasthaShulkConfirmResponse.openapi(
    'VyawasthaShulkConfirmResponse',
  ),
  VyawasthaShulkStatusResponse: VyawasthaShulkStatusResponse.openapi('VyawasthaShulkStatusResponse'),
  // Story 3.17 — "Continue without paying" (joining while the fee is optional).
  VyawasthaShulkSubmitRequest: VyawasthaShulkSubmitRequest.openapi('VyawasthaShulkSubmitRequest'),
  VyawasthaShulkSubmitResponse: VyawasthaShulkSubmitResponse.openapi('VyawasthaShulkSubmitResponse'),
  // Story 3.8 — renewal/validity components.
  VyawasthaShulkRenewalStatusResponse: VyawasthaShulkRenewalStatusResponse.openapi(
    'VyawasthaShulkRenewalStatusResponse',
  ),
  VyawasthaShulkRenewalConfirmResponse: VyawasthaShulkRenewalConfirmResponse.openapi(
    'VyawasthaShulkRenewalConfirmResponse',
  ),
  // Story 3.19b — may Home show the three fee cards (`-620`; `-621` DL1 A, DL2 A, the dated line's "Add entry").
  VyawasthaShulkHomeCardsResponse: VyawasthaShulkHomeCardsResponse.openapi('VyawasthaShulkHomeCardsResponse'),
} as const;
for (const [name, schema] of Object.entries(vyawasthaShulkComponents)) {
  registry.register(name, schema);
}

registry.registerPath({
  method: 'get',
  path: '/api/v1/_meta/health',
  summary: 'Service health probe',
  description:
    'Substrate-proof endpoint authored at Story 1.4. ' +
    'Production /_meta/health lives at apps/api/ per Story 1.9+.',
  tags: ['_meta'],
  responses: {
    200: {
      description: 'Service is reachable',
      content: { 'application/json': { schema: HealthResponseSchema } },
    },
    503: {
      description: 'Service is degraded',
      content: { 'application/json': { schema: ErrorResponseSchema } },
    },
  },
});

// ── Story 1.9 — the first real admin-auth `paths` ─────────────────────────────
type Schema = (typeof authComponents)[keyof typeof authComponents];
const jsonContent = (schema: Schema): { 'application/json': { schema: Schema } } => ({
  'application/json': { schema },
});
const errorResponse = (description: string): {
  description: string;
  content: { 'application/json': { schema: typeof ErrorResponseSchema } };
} => ({ description, content: { 'application/json': { schema: ErrorResponseSchema } } });

interface AuthPathSpec {
  path: string;
  summary: string;
  body: Schema;
  ok?: Schema;
  okDescription?: string;
  errors?: Record<number, string>;
}

const AUTH_PATHS: AuthPathSpec[] = [
  { path: '/api/v1/auth/login', summary: 'Admin login — first factor (email + password)', body: authComponents.LoginRequest, ok: authComponents.LoginResponse, errors: { 401: 'Invalid credentials', 429: 'Rate limited' } },
  { path: '/api/v1/auth/passkey/register/options', summary: 'WebAuthn enrollment — generate registration options', body: authComponents.PasskeyRegisterOptionsRequest, okDescription: 'WebAuthn PublicKeyCredentialCreationOptionsJSON (provider-controlled)', errors: { 403: 'Enrollment not authorized', 409: 'Device cap reached' } },
  { path: '/api/v1/auth/passkey/register/verify', summary: 'WebAuthn enrollment — verify + persist the credential', body: authComponents.PasskeyRegisterVerifyRequest, ok: authComponents.PasskeyRegisterVerifyResponse, errors: { 403: 'Enrollment denied/failed', 409: 'Device cap reached' } },
  { path: '/api/v1/auth/passkey/authenticate/options', summary: 'WebAuthn second factor — generate authentication options', body: authComponents.PasskeyAuthOptionsRequest, okDescription: 'WebAuthn PublicKeyCredentialRequestOptionsJSON (provider-controlled)', errors: { 401: 'No login in progress', 409: 'No passkey enrolled' } },
  { path: '/api/v1/auth/passkey/authenticate/verify', summary: 'WebAuthn second factor — verify the assertion', body: authComponents.PasskeyAuthVerifyRequest, ok: authComponents.PasskeyAuthVerifyResponse, errors: { 401: 'Authentication failed' } },
  { path: '/api/v1/auth/recovery/consume', summary: 'Recovery code second factor — consume + burn', body: authComponents.RecoveryConsumeRequest, ok: authComponents.RecoveryConsumeResponse, errors: { 401: 'Invalid recovery code' } },
  { path: '/api/v1/auth/password-reset/request', summary: 'Request a password-reset link (anti-enumeration)', body: authComponents.PasswordResetRequestRequest, ok: authComponents.PasswordResetRequestResponse, errors: { 429: 'Rate limited' } },
  { path: '/api/v1/auth/password-reset/consume', summary: 'Consume a password-reset link (forces WebAuthn re-enrollment)', body: authComponents.PasswordResetConsumeRequest, ok: authComponents.PasswordResetConsumeResponse, errors: { 403: 'Invalid or expired link' } },
  { path: '/api/v1/auth/step-up/request', summary: 'Request a step-up OTP for a gated action', body: authComponents.StepUpRequestRequest, ok: authComponents.StepUpRequestResponse, errors: { 401: 'Authentication required', 429: 'Rate limited' } },
  { path: '/api/v1/auth/step-up/verify', summary: 'Verify a step-up OTP — elevate the session', body: authComponents.StepUpVerifyRequest, ok: authComponents.StepUpVerifyResponse, errors: { 401: 'Step-up verification failed', 429: 'Rate limited' } },
];

for (const spec of AUTH_PATHS) {
  const responses: Record<number, unknown> = {};
  if (spec.ok) {
    responses[200] = { description: 'OK', content: jsonContent(spec.ok) };
  } else {
    responses[200] = { description: spec.okDescription ?? 'OK' };
  }
  responses[400] = errorResponse('Request validation failed');
  for (const [code, description] of Object.entries(spec.errors ?? {})) {
    responses[Number(code)] = errorResponse(description);
  }
  registry.registerPath({
    method: 'post',
    path: spec.path,
    summary: spec.summary,
    tags: ['admin-auth'],
    request: { body: { content: jsonContent(spec.body), required: true } },
    responses: responses as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}

// POST /api/v1/auth/logout — destroys session + emits login.logout audit.
// CSRF-double-submit-protected (app.csrfProtection applied in admin-auth.routes.ts).
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/logout',
  summary: 'Logout — destroy the session and emit a login.logout audit event',
  tags: ['admin-auth'],
  responses: {
    204: { description: 'Session destroyed' },
    401: errorResponse('No authenticated session'),
    403: errorResponse('CSRF token missing or invalid'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 1.11a — on-demand audit-integrity verification (GLOBAL) ─────────────
// POST /api/v1/audit/verify-integrity. GLOBAL (not under /p/:pariwarId/ — the
// audit chain is one global chain). Gated on an authenticated admin session
// (apps/api requireAdminSession); the full RBAC `audit.verify` gate graduates
// when a global-scope preHandler exists (deferred-work). The verdict READ surface
// (list/inspect prior checks) is Story 1.11b.
registry.registerPath({
  method: 'post',
  path: '/api/v1/audit/verify-integrity',
  summary: 'On-demand audit-log integrity verification (walk the global hash chain)',
  description:
    'Walks the entire global audit hash chain, records a verdict to ' +
    'audit_integrity_checks, and returns it. Requires an authenticated admin session.',
  tags: ['audit'],
  request: {
    body: {
      content: { 'application/json': { schema: AuditIntegrityCheckRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Integrity-check verdict',
      content: { 'application/json': { schema: AuditIntegrityCheckResultComponent } },
    },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 1.11b — session introspection (DD-6) ────────────────────────────────
// GET /api/v1/auth/session → { userId, nationalGrants[] }. Read-only; gates the
// admin SPA's nav + routes on global-scope grants (advisory).
registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/session',
  summary: 'Session introspection — the authenticated admin id + global-scope grants',
  description:
    'Returns the current admin session id + the permission keys held at the global ' +
    '("national") scope ceiling. The admin SPA gates nav + routes on these grants ' +
    '(advisory; requireAdminSession is the real boundary on every endpoint).',
  tags: ['admin-auth'],
  responses: {
    200: {
      description: 'Current admin session',
      content: { 'application/json': { schema: authComponents.SessionResponse } },
    },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 1.11b — integrity-check history list (DD-3) ─────────────────────────
// GET /api/v1/audit/integrity-checks?limit&triggerSource → most-recent-first list
// of verdicts, each with its most-recent acknowledgement (or null). GLOBAL,
// requireAdminSession-gated (NOT requirePermissionHook — a global route has no
// scopeTx). The "last automated check" is derived client-side from this history.
const integrityChecksQuery = z.object({
  limit: z.number().int().min(1).max(200).optional(),
  triggerSource: z.string().min(1).optional(),
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/audit/integrity-checks',
  summary: 'Audit-integrity check history (last automated + recent checks)',
  description:
    'Returns recent integrity-check verdicts (default 30, most-recent first), each ' +
    'with its most-recent acknowledgement (null if never acknowledged). Optionally ' +
    'filtered to one trigger source. Requires an authenticated admin session.',
  tags: ['audit'],
  request: { query: integrityChecksQuery },
  responses: {
    200: {
      description: 'Integrity-check history',
      content: { 'application/json': { schema: AuditIntegrityCheckListComponent } },
    },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 1.11b — acknowledge a (failed) integrity check (DD-5) ───────────────
// POST /api/v1/audit/integrity-checks/{checkId}/acknowledge { ticketRef }. Records
// an append-only acknowledgement (separate table) so the red banner can be cleared
// once an investigation ticket is opened (AC-5). requireAdminSession only.
const acknowledgeParams = z.object({ checkId: z.string().uuid() });
registry.registerPath({
  method: 'post',
  path: '/api/v1/audit/integrity-checks/{checkId}/acknowledge',
  summary: 'Acknowledge a (failed) integrity check with an investigation-ticket reference',
  description:
    'Records an append-only acknowledgement (separate audit_integrity_acknowledgements ' +
    'table — the verdict ledger stays immutable) capturing the external ticket reference. ' +
    'Requires an authenticated admin session.',
  tags: ['audit'],
  request: {
    params: acknowledgeParams,
    body: {
      content: { 'application/json': { schema: AuditIntegrityAcknowledgeRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Acknowledgement recorded',
      content: { 'application/json': { schema: AuditIntegrityAcknowledgementComponent } },
    },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    404: errorResponse('Integrity check not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 1.15 — multi-Pariwar provisioning (GLOBAL, pariwar.provision gate) ──
// THE FIRST global-scoped, permission-gated WRITE surface. NOT under /p/:pariwarId/
// (a new Pariwar has no id to scope to). Gated on requireAdminSession +
// requireGlobalPermission('pariwar.provision'). The GET is forced-paginated
// (Story 1.14): a bounded `limit` (max 100, default applied server-side).
const provisioningListQuery = z.object({
  limit: z.number().int().min(1).max(100).optional(),
});
const provisioningDeployParams = z.object({ pariwarId: z.string().uuid() });
const forbidden = (key: string): ReturnType<typeof errorResponse> =>
  errorResponse(`Forbidden — ${key} at global scope required`);

registry.registerPath({
  method: 'post',
  path: '/api/v1/provisioning/pariwars',
  summary: 'Provision a new Pariwar (mint id + persist passport)',
  description:
    'Mints a fresh pariwar_id (UUID v4), persists the Pariwar-Passport via a ' +
    'self-scoped write, emits a pariwar.provisioned audit event, and returns the ' +
    'created passport + its derived /p/<id>/ path-scope. GLOBAL surface; requires an ' +
    'authenticated admin holding pariwar.provision at global scope.',
  tags: ['provisioning'],
  request: {
    body: {
      content: { 'application/json': { schema: AddPariwarRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Pariwar provisioned',
      content: { 'application/json': { schema: ProvisionedPariwarComponent } },
    },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: forbidden('pariwar.provision'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/provisioning/pariwars/{pariwarId}/deploy',
  summary: 'Trigger a Dokploy build for an existing Pariwar',
  description:
    'Invokes the deploy seam (env-resolved fake in dev/test, live Dokploy-API client ' +
    'in staging/prod), emits a pariwar.deploy_triggered audit event, and returns the ' +
    'deploy status + the path-scope. Requires pariwar.provision at global scope.',
  tags: ['provisioning'],
  request: {
    params: provisioningDeployParams,
    body: { content: { 'application/json': { schema: z.object({}) } }, required: false },
  },
  responses: {
    200: {
      description: 'Deploy triggered',
      content: { 'application/json': { schema: DeployTriggerResponseComponent } },
    },
    401: errorResponse('Authentication required'),
    403: forbidden('pariwar.provision'),
    404: errorResponse('Pariwar not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/provisioning/pariwars',
  summary: 'Provisioning-status view (provisioned Pariwars + latest deploy status)',
  description:
    'Lists provisioned Pariwars (cross-readable passport rows) with their derived ' +
    '/p/<id>/ path-scope + latest deploy status. Forced-paginated (bounded limit, ' +
    'Story 1.14) + under the named read rate ceiling. Requires pariwar.provision at global scope.',
  tags: ['provisioning'],
  request: { query: provisioningListQuery },
  responses: {
    200: {
      description: 'Provisioning-status list',
      content: { 'application/json': { schema: ProvisioningStatusListComponent } },
    },
    401: errorResponse('Authentication required'),
    403: forbidden('pariwar.provision'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 2.4 — Niyamavali amendment workflow (TENANT-SCOPED, RBAC-gated) ─────
// The first `/p/{pariwarId}/`-scoped admin surface. Every route runs the
// [requireAdminSession, scopeResolutionHook, requirePermissionHook] chain;
// reads gate on niyamavali.amend|review, writes on niyamavali.amend (sign-off on
// niyamavali.review). Publish additionally mounts the tone-review sign-off gate
// (409 tone_review.required) — Story 2.2's gate, here mounted on its first route.
const niyTags = ['niyamavali'];
const niyPariwarParams = z.object({ pariwarId: z.string().uuid() });
const niyClauseParams = z.object({ pariwarId: z.string().uuid(), clauseId: z.string() });
const niyDraftParams = z.object({ pariwarId: z.string().uuid(), draftId: z.string().uuid() });
const niyListQuery = z.object({ limit: z.number().int().min(1).max(100).optional() });
const niyDraftListQuery = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  status: ClauseDraftStatusSchema.optional(),
});
const niyForbidden = errorResponse('Forbidden — the required niyamavali permission at this scope');
const niyAuth = errorResponse('Authentication required');
const niyNotFound = errorResponse('Not found');
const niyValidation = errorResponse('Request validation failed');

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses',
  summary: 'List the Niyamavali registry (latest version per clause)',
  description:
    'Returns the chain-head (latest version) of every clause in the Pariwar, ' +
    'newest-first (forced-paginated). Requires niyamavali.amend at pariwar scope.',
  tags: niyTags,
  request: { params: niyPariwarParams, query: niyListQuery },
  responses: {
    200: {
      description: 'Registry clauses (latest version each)',
      content: { 'application/json': { schema: z.array(ClauseVersionResponseComponent) } },
    },
    401: niyAuth,
    403: niyForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/{clauseId}/versions',
  summary: 'Version history of a clause (oldest → newest)',
  description:
    'Returns the most-recent `limit` version rows of a clause_id (forced-paginated, ' +
    'Story 1.14). Requires niyamavali.amend at pariwar scope.',
  tags: niyTags,
  request: { params: niyClauseParams, query: niyListQuery },
  responses: {
    200: {
      description: 'Clause version history',
      content: { 'application/json': { schema: z.array(ClauseVersionResponseComponent) } },
    },
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/amendments',
  summary: 'List the amendment ledger (time-ordered)',
  description:
    'Returns the niyamavali_amendments ledger newest-first (the De4 (pariwar_id, ' +
    'created_at) index). Requires niyamavali.amend at pariwar scope.',
  tags: niyTags,
  request: { params: niyPariwarParams, query: niyListQuery },
  responses: {
    200: {
      description: 'Amendment ledger',
      content: { 'application/json': { schema: z.array(NiyamavaliAmendmentResponseComponent) } },
    },
    401: niyAuth,
    403: niyForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts',
  summary: 'List clause drafts (optionally by lifecycle state)',
  description:
    'Returns drafts for the Pariwar, newest-first, optionally filtered by status ' +
    '(e.g. in_review to find drafts awaiting sign-off). Requires niyamavali.amend.',
  tags: niyTags,
  request: { params: niyPariwarParams, query: niyDraftListQuery },
  responses: {
    200: {
      description: 'Clause drafts',
      content: { 'application/json': { schema: z.array(ClauseDraftResponseComponent) } },
    },
    401: niyAuth,
    403: niyForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts',
  summary: 'Create a clause draft (create or amend)',
  description:
    'Creates a server-persisted draft (the non-author reviewer loads the exact ' +
    'pending content). Body is a discriminated union on operation. Requires niyamavali.amend.',
  tags: niyTags,
  request: {
    params: niyPariwarParams,
    body: { content: { 'application/json': { schema: CreateDraftBodyComponent } }, required: true },
  },
  responses: {
    200: {
      description: 'Draft created',
      content: { 'application/json': { schema: ClauseDraftResponseComponent } },
    },
    400: niyValidation,
    401: niyAuth,
    403: niyForbidden,
    409: errorResponse('A clause-id conflict or an existing open draft for this clause'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}',
  summary: 'Load a single clause draft',
  description:
    'Returns the draft (incl. the pending payload) — the mechanism by which a ' +
    'NON-AUTHOR reviewer loads the exact content to review (AC1d). Requires ' +
    'niyamavali.amend or niyamavali.review.',
  tags: niyTags,
  request: { params: niyDraftParams },
  responses: {
    200: {
      description: 'The draft',
      content: { 'application/json': { schema: ClauseDraftResponseComponent } },
    },
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}',
  summary: 'Edit a clause draft (resets the tone-review sign-off)',
  description:
    'Patches a non-published draft. ANY edit resets the draft to `draft` and clears ' +
    'a prior tone-review sign-off (content-bound, AC1d). Requires niyamavali.amend.',
  tags: niyTags,
  request: {
    params: niyDraftParams,
    body: {
      content: { 'application/json': { schema: UpdateClauseDraftRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Draft updated',
      content: { 'application/json': { schema: ClauseDraftResponseComponent } },
    },
    400: niyValidation,
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
    409: errorResponse('The draft is published or discarded and cannot be edited'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}/diff',
  summary: 'Preview the draft diff (structured + rendered)',
  description:
    'Returns BOTH the structured-payload diff (computePayloadDiff vs the current ' +
    'published version, or {} for a create) AND a rendered display-field diff (AC1c). ' +
    'Requires niyamavali.amend or niyamavali.review.',
  tags: niyTags,
  request: { params: niyDraftParams },
  responses: {
    200: {
      description: 'Diff preview',
      content: { 'application/json': { schema: DiffPreviewResponseComponent } },
    },
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}/submit-for-review',
  summary: 'Submit a draft for tone-review',
  description: 'Transitions a draft → in_review, routing it to a non-author reviewer. Requires niyamavali.amend.',
  tags: niyTags,
  request: { params: niyDraftParams },
  responses: {
    200: {
      description: 'Submitted for review',
      content: { 'application/json': { schema: ClauseDraftResponseComponent } },
    },
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
    409: errorResponse('The draft is not in a submittable state'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}/tone-review',
  summary: 'Record a non-author tone-review sign-off',
  description:
    'A reviewer (niyamavali.review) records a sign-off bound to the exact reviewed ' +
    'payload. Rejects a self-review (author === reviewer) with 409. Emits the Story ' +
    '2.2 tone_review.signoff audit line.',
  tags: niyTags,
  request: {
    params: niyDraftParams,
    body: {
      content: { 'application/json': { schema: ToneReviewSignoffRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Sign-off recorded',
      content: { 'application/json': { schema: ClauseDraftResponseComponent } },
    },
    400: niyValidation,
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
    409: errorResponse('Self-review, or the draft is not in review'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/niyamavali/clauses/drafts/{draftId}/publish',
  summary: 'Publish a clause draft (audit-logged, tone-review-gated)',
  description:
    'Mints the immutable clause_versions row + a single audit line carrying the diff ' +
    'hash + reviewer + clause_id + clause_version_id (AC2), then fires the member-' +
    'notification hook (AC3 placeholder). Gated on a recorded non-author, content-' +
    'current tone-review sign-off — without one, 409 tone_review.required (AC4). ' +
    'Requires niyamavali.amend.',
  tags: niyTags,
  request: { params: niyDraftParams },
  responses: {
    200: {
      description: 'Published',
      content: { 'application/json': { schema: PublishClauseResponseComponent } },
    },
    401: niyAuth,
    403: niyForbidden,
    404: niyNotFound,
    409: errorResponse('tone_review.required, or the draft is not signed off'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 2.6 — T&C version registry (TENANT-SCOPED, RBAC-gated) ──────────────
// Trustee write surface. Both routes run the [requireAdminSession,
// scopeResolutionHook, requirePermissionHook] chain; create gates on tc.publish,
// approve on tc.approve. Audit-or-throw (the audit line is written first). No read
// endpoint ships in 2.6 — the public /terms page reads the registry directly.
const tcTags = ['terms-and-conditions'];
const tcPariwarParams = z.object({ pariwarId: z.string().uuid() });
const tcVersionParams = z.object({ pariwarId: z.string().uuid(), tcVersionId: z.string().uuid() });
const tcForbidden = errorResponse('Forbidden — the required T&C permission at this scope');
const tcAuth = errorResponse('Authentication required');
const tcNotFound = errorResponse('Not found');
const tcValidation = errorResponse('Request validation failed');

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/terms/versions',
  summary: 'Create a T&C version (audit-logged)',
  description:
    'Creates a version-pinned T&C: renders body_html_rendered from bodyMarkdown at ' +
    'write time (sanitized), pins the supplied clause versions (each validated to ' +
    'exist in the Pariwar), defaults legal_review_status → pending, and writes a ' +
    'single audit line first (audit-or-throw). Requires tc.publish at pariwar scope.',
  tags: tcTags,
  request: {
    params: tcPariwarParams,
    body: {
      content: { 'application/json': { schema: CreateTcVersionRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'T&C version created',
      content: { 'application/json': { schema: TcVersionResponseComponent } },
    },
    400: tcValidation,
    401: tcAuth,
    403: tcForbidden,
    409: errorResponse('Concurrent T&C version creation conflict — retry the request'),
    422: errorResponse('A pinned clause version does not exist in this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/terms/versions/{tcVersionId}/approve',
  summary: 'Approve a T&C version (audit-logged)',
  description:
    'Marks a T&C approved: sets legal_reviewer_actor_id = the acting trustee, flips ' +
    'legal_review_status → approved, and supersedes the prior currently-effective ' +
    'version (set effective_until + status → superseded). Audit-or-throw. The ' +
    'superseded version stays queryable by tc_version_id. Requires tc.approve.',
  tags: tcTags,
  request: {
    params: tcVersionParams,
    body: {
      content: { 'application/json': { schema: ApproveTcVersionRequestComponent } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'T&C version approved',
      content: { 'application/json': { schema: TcVersionResponseComponent } },
    },
    400: tcValidation,
    401: tcAuth,
    403: tcForbidden,
    404: tcNotFound,
    409: errorResponse('The version is already approved or superseded'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.2 — member mobile+OTP auth (TOKEN-BEARER; the first member surface) ──
// Public OTP request/verify + multi-Pariwar select + token refresh; member-session-
// gated step-up request/verify (the gate's synthetic probe is hidden from the spec).
const memberTags = ['member-auth'];
const memberAuth = errorResponse('Authentication required');
const memberValidation = errorResponse('Request validation failed');
const jsonOf = (schema: unknown): { 'application/json': { schema: unknown } } => ({
  'application/json': { schema },
});

const MEMBER_PATHS: {
  path: string;
  summary: string;
  body: unknown;
  ok: unknown;
  errors?: Record<number, string>;
}[] = [
  {
    path: '/api/v1/member/auth/otp/request',
    summary: 'Member login — request a mobile OTP (enumeration-safe, per-phone throttled)',
    body: memberComponents.MemberOtpRequestRequest,
    ok: memberComponents.MemberOtpRequestResponse,
    errors: { 429: 'Too many OTP requests (per-phone 5/15min)' },
  },
  {
    path: '/api/v1/member/auth/otp/verify',
    summary:
      'Member login — verify OTP → full session / pariwar-select / signup-continuation; for a number with no membership and an active field worker registration, a field worker session / Pariwar choice instead (Story 13.3a — one login, the server decides)',
    body: memberComponents.MemberOtpVerifyRequest,
    ok: memberComponents.MemberOtpVerifyResponse,
    errors: {
      401: 'Invalid code',
      403: 'Member is withdrawn — or a field worker who is no longer active (error code field_worker.not_active; the same neutral refusal on the worker routes) — or (Story 13.3d) a number with no membership that belongs to a field worker waiting for approval or suspended, in any Pariwar: auth.number_belongs_to_field_worker (no details; the code is spent)',
      429: 'Rate limited',
    },
  },
  {
    path: '/api/v1/member/auth/otp/select-pariwar',
    summary: 'Member login — pick a Pariwar scope (multi-membership) → full session',
    body: memberComponents.MemberSelectPariwarRequest,
    ok: memberComponents.MemberFullSession,
    errors: { 401: 'Invalid selection token' },
  },
  {
    path: '/api/v1/member/auth/token/refresh',
    summary: 'Member session — rotate the refresh token (reuse detection)',
    body: memberComponents.MemberTokenRefreshRequest,
    ok: memberComponents.MemberFullSession,
    errors: { 401: 'Invalid refresh token' },
  },
  {
    path: '/api/v1/member/auth/step-up/request',
    summary: 'Member step-up — request an OTP for a gated action',
    body: memberComponents.MemberStepUpRequestRequest,
    ok: memberComponents.MemberStepUpRequestResponse,
    errors: { 401: 'Authentication required' },
  },
  {
    path: '/api/v1/member/auth/step-up/verify',
    summary: 'Member step-up — verify the OTP → elevate for the action_context',
    body: memberComponents.MemberStepUpVerifyRequest,
    ok: memberComponents.MemberStepUpVerifyResponse,
    errors: { 401: 'Step-up verification failed' },
  },
  {
    // Story 3.6a — first-signup member creation (holds a signup_continuation bearer, not a session).
    path: '/api/v1/member/auth/signup/create',
    summary: 'First signup — create the member from the signup-continuation seam → full session',
    body: memberComponents.MemberSignupCreateRequest,
    ok: memberComponents.MemberFullSession,
    errors: {
      401: 'Invalid/expired continuation token, or the mobile does not match the token',
      403: 'auth.rejoin_locked (a withdrawn or terminated identity inside its rejoin window; details carry the dates) · auth.number_belongs_to_field_worker (Story 13.3d — a field worker waiting, active or suspended in any Pariwar holds the number; no member is created, no details)',
      409: 'Continuation already consumed, or a member already exists for this mobile',
      503: 'The v1 default signup Pariwar is not configured',
    },
  },
];

for (const spec of MEMBER_PATHS) {
  const responses: Record<number, unknown> = {
    200: { description: 'OK', content: jsonOf(spec.ok) },
    400: memberValidation,
  };
  for (const [code, description] of Object.entries(spec.errors ?? {})) {
    responses[Number(code)] = code === '401' ? memberAuth : errorResponse(description);
  }
  registry.registerPath({
    method: 'post',
    path: spec.path,
    summary: spec.summary,
    tags: memberTags,
    request: { body: { content: jsonOf(spec.body), required: true } },
    responses: responses as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}

// ── Story 3.3b — signup KYC step (member-session, except the PUBLIC OAuth callback) ──
// initiate → DigiLocker callback (public, state-correlated) → confirm, plus the manual
// fallback + status. The member routes require a member session + a pending-kyc member;
// the callback is unauthenticated (DigiLocker redirects the browser with ?state&code) and
// is correlated by the unguessable state (R3 — on the login-wall PUBLIC allowlist).
const kycTags = ['member-kyc'];
const kycAuth = errorResponse('Authentication required');
const kycValidation = errorResponse('Request validation failed');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/kyc/initiate',
  summary: 'Signup KYC — begin a DigiLocker pull (returns the authorization redirect)',
  description:
    'Resolves the active KYC provider and begins a DigiLocker authorization-code flow for ' +
    'the authenticated member (must be pending-kyc), returning the authorizationUrl the ' +
    'client opens + the transactionId the callback correlates. Requires a member session.',
  tags: kycTags,
  responses: {
    200: { description: 'KYC flow initiated', content: jsonOf(kycComponents.KycInitiateResponse) },
    401: kycAuth,
    409: errorResponse('Member is not pending-kyc (KYC already completed)'),
    502: errorResponse('KYC provider unavailable'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/kyc/callback',
  summary: 'DigiLocker OAuth callback (PUBLIC; state-correlated) — verify + pull the profile',
  description:
    'The OAuth redirect target DigiLocker sends the browser to with ?state&code. PUBLIC ' +
    '(no member JWT) — correlated by the unguessable state, which resolves the kyc_transaction ' +
    '(member_id + pariwar_id). Verifies the eAadhaar signature, pulls the profile, and ' +
    'persists it awaiting member confirmation. On provider failure returns the normalized ' +
    'KYC error so the client can branch to the manual fallback (AC2).',
  tags: kycTags,
  request: { body: { content: jsonOf(kycComponents.KycCallbackRequest), required: true } },
  responses: {
    200: { description: 'Profile verified + persisted (awaiting confirm)', content: jsonOf(kycComponents.KycProfileSummaryResponse) },
    400: kycValidation,
    404: errorResponse('No transaction for the supplied state'),
    422: errorResponse('Verification failed / signature invalid / certificate stale'),
    502: errorResponse('DigiLocker provider unavailable'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/kyc/confirm',
  summary: 'Signup KYC — confirm the verified DigiLocker profile (emits member.kyc_completed)',
  description:
    'Confirms a verified DigiLocker profile: emits member.kyc_completed via the projector ' +
    '(pending-kyc → pending-fee) + an audit line. Idempotent (a re-confirm emits no second ' +
    'event). Requires a member session.',
  tags: kycTags,
  request: { body: { content: jsonOf(kycComponents.KycConfirmRequest), required: true } },
  responses: {
    200: { description: 'KYC confirmed', content: jsonOf(kycComponents.KycStatusResponse) },
    400: kycValidation,
    401: kycAuth,
    404: errorResponse('No verified transaction / stored profile to confirm'),
    409: errorResponse('Transaction not verified, or member not pending-kyc'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/kyc/manual',
  summary: 'Signup KYC — manual fallback (emits member.kyc_manual_fallback)',
  description:
    'Stores a self-declared KYC record (name/dob/optional photo, Tier-1 encrypted; ' +
    'verification_strength=self_declared, trustee_verified=false) and emits ' +
    'member.kyc_manual_fallback (pending-kyc → pending-fee). The AC2 fallback target. ' +
    'Requires a member session.',
  tags: kycTags,
  request: { body: { content: jsonOf(kycComponents.KycManualSubmitRequest), required: true } },
  responses: {
    200: { description: 'Manual KYC recorded', content: jsonOf(kycComponents.KycStatusResponse) },
    400: kycValidation,
    401: kycAuth,
    409: errorResponse('Member is not pending-kyc'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/kyc/profile-summary',
  summary: 'Signup KYC — decrypt and return the stored KYC profile for member confirmation',
  description:
    'Returns the decrypted stored KYC profile for the authenticated member: name, dob, ' +
    'masked-Aadhaar (last-4 only), verificationStrength, and photoPresent flag (never the ' +
    'raw photo bytes — Tier-1 discipline). Called by the mobile confirm screen after the ' +
    'DigiLocker callback has persisted the profile. Requires a member session.',
  tags: kycTags,
  responses: {
    200: { description: 'KYC profile summary', content: jsonOf(kycComponents.KycProfileSummaryResponse) },
    401: kycAuth,
    404: errorResponse('No KYC profile found for this member'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/kyc/status',
  summary: 'Signup KYC — the step entry/poll read (transaction + member KYC + manual-enabled seam)',
  description:
    'Returns the current DigiLocker transaction status (when a flow is in flight), the ' +
    "member's KYC standing, the lifecycle state, and the FR-58C manualFallbackEnabled seam " +
    'flag (false → the UI hides the manual CTA + shows the hard-mandatory copy block). ' +
    'Requires a member session.',
  tags: kycTags,
  responses: {
    200: { description: 'KYC status', content: jsonOf(kycComponents.KycStatusResponse) },
    401: kycAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.4 — signup nominee declaration (member-session-gated; no step-up at signup) ──
// declare (1–2 nominees, server-derived 75/25 split, emits member.nominees_declared) + status
// (the current effective declaration — NO PII echo-back). The Life Events UPDATE + step-up
// gate is Story 3.9 (re-runs this declare service). NO nominee KYC and NO nominee bank at
// signup (AC2/AC3 — claim-time only).
const nomineeTags = ['member-nominee'];
const nomineeAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/nominees',
  summary: 'Signup nominees — declare 1–2 nominees (emits member.nominees_declared)',
  description:
    'Declares 1 or 2 nominees (name/relationship/mobile + optional address; Tier-1 encrypted) ' +
    'with a SERVER-derived 75/25 split when two are declared (100% for one) — the client cannot ' +
    'override the split. Replaces the CURRENT projection, and — Story 6.20 — APPENDS one version per ' +
    'submitted rank (plus a tombstone for a dropped rank) to the append-only declaration history; the ' +
    'earlier declaration is ⛔ never destroyed. Emits member.nominees_declared (a non-PII audit marker; ' +
    'count + split + the version numbers written) on the member stream. NO nominee Aadhaar/KYC and NO ' +
    'nominee bank/IFSC are collected at signup (claim-time only, Epic 6). Requires a member session; a ' +
    'RE-declaration outside the signup wizard also requires a fresh nominee_change step-up (AR-24). ' +
    'Refused once any claim has been filed for the member (the lock at the first claim).',
  tags: nomineeTags,
  request: { body: { content: jsonOf(nomineeComponents.NomineeDeclareRequest), required: true } },
  responses: {
    200: { description: 'Nominees declared', content: jsonOf(nomineeComponents.NomineeStatusResponse) },
    400: errorResponse(
      'Request validation failed (0 or >2 nominees, or bad fields), or a nominee marked as a member ' +
        '(nominee.link_not_available — Story 6.36e: a mark is set from Life Events only; nothing is written)',
    ),
    401: nomineeAuth,
    403: errorResponse('A re-declaration requires a fresh nominee_change step-up (auth.step_up_required)'),
    409: errorResponse(
      'Member is in a terminal state (withdrawn / anonymized), or a claim has been filed (nominee.locked_claim_filed)',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/nominees',
  summary: 'Signup nominees — the current effective declaration (NO PII echo-back)',
  description:
    "Returns the member's current nominee declaration as NON-PII summaries: rank, relationship, " +
    'the server-stamped splitPct, and presence flags for the encrypted fields. NEVER the raw ' +
    'name/mobile/address bytes (Tier-1 echo-back discipline). Requires a member session.',
  tags: nomineeTags,
  responses: {
    200: { description: 'Current nominee declaration', content: jsonOf(nomineeComponents.NomineeStatusResponse) },
    401: nomineeAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.2 — push device-token registration (member + admin; Epic 5's first [CONSUMER]) ──
// The mobile app registers its FCM/APNs token on app open (member-session-gated); admin device
// tokens register on admin auth (admin-session-gated). Both share the request/ack; the upsert is
// idempotent and marks the principal's OTHER same-platform tokens stale (app-open rebuild). The
// token is Tier-1 PII (request-only, never echoed back).
const deviceTokenTags = ['device-token'];
const deviceTokenAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/device-tokens',
  summary: 'Register the member device push token (FCM/APNs) on app open',
  description:
    "Registers the current device's FCM (Android) / APNs (iOS) push token for the authenticated " +
    'member (the Story 3.2 app-open consumer). The token is Tier-1-encrypted at rest + blind-indexed; ' +
    'the upsert is idempotent and marks the member’s OTHER same-platform tokens stale (app-open ' +
    'rebuild). Requires a member session. The token is NEVER echoed back (Tier-1 discipline).',
  tags: deviceTokenTags,
  request: { body: { content: jsonOf(deviceTokenComponents.DeviceTokenRegisterRequest), required: true } },
  responses: {
    200: { description: 'Device token registered', content: jsonOf(deviceTokenComponents.DeviceTokenRegisterResponse) },
    400: errorResponse('Request validation failed (bad platform or token)'),
    401: deviceTokenAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/admin/device-tokens',
  summary: 'Register the admin device push token (FCM/APNs) on admin auth',
  description:
    "Registers the current device's FCM (Android) / APNs (iOS) push token for the authenticated " +
    'admin (the Story 1.9 admin-auth consumer). Admin identity is global — the token keys on the ' +
    'admin-global namespace. Same idempotent upsert + app-open rebuild as the member endpoint. ' +
    'Requires an admin session. The token is NEVER echoed back (Tier-1 discipline).',
  tags: deviceTokenTags,
  request: { body: { content: jsonOf(deviceTokenComponents.DeviceTokenRegisterRequest), required: true } },
  responses: {
    200: { description: 'Device token registered', content: jsonOf(deviceTokenComponents.DeviceTokenRegisterResponse) },
    400: errorResponse('Request validation failed (bad platform or token)'),
    401: deviceTokenAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.4 — member WhatsApp opt-in surface (member-session-gated) + trustee admin_action opt-out ──
const waOptInTags = ['wa-opt-in'];
const waOptInAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/wa-opt-in',
  summary: 'Mint (or re-use) a PENDING WhatsApp opt-in → Send-Hello deep-link + verification phrase',
  description:
    'Mints a PENDING opt-in for the authenticated member with a unique verification phrase, and returns ' +
    'the Pariwar’s WA Business number + a wa.me Send-Hello deep-link pre-filled with that phrase. A re-tap ' +
    're-uses the outstanding PENDING. 409 when the Pariwar has WA disabled / no number. The member sends ' +
    'the message; the inbound-webhook worker advances the opt-in to ACTIVE.',
  tags: waOptInTags,
  responses: {
    200: { description: 'PENDING opt-in minted', content: jsonOf(waOptInComponents.CreateWaOptInResponse) },
    401: waOptInAuth,
    409: errorResponse('WhatsApp unavailable for this Pariwar, or already opted in'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/wa-opt-in',
  summary: 'Read the member’s current WhatsApp opt-in status',
  description:
    'Returns the member’s current opt-in state (null when never opted in) + whether the toggle is ' +
    'available (WA enabled + number) + the deep-link/phrase (PENDING) or, while ACTIVE, Meta’s free-form ' +
    'window end (windowExpiresAt — not the opt-in’s end: an ACTIVE opt-in lasts until withdrawn).',
  tags: waOptInTags,
  responses: {
    200: { description: 'Opt-in status', content: jsonOf(waOptInComponents.WaOptInStatusResponse) },
    401: waOptInAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'delete',
  path: '/api/v1/member/wa-opt-in',
  summary: 'Revoke the member’s active WhatsApp opt-in (independently revocable)',
  description:
    'Member-initiated withdrawal — ends every WhatsApp yes the member gave: the ACTIVE opt-in (if any) is ' +
    'revoked and every open whatsapp_opt_in consent row is revoked, disabling WA delivery immediately and ' +
    'touching ONLY the whatsapp_opt_in consent. 409 only when there is nothing to end: no ACTIVE opt-in and ' +
    'no open whatsapp_opt_in consent. Re-opt-in requires a new WhatsApp message (no inferred re-consent).',
  tags: waOptInTags,
  responses: {
    200: { description: 'Opt-in revoked', content: jsonOf(waOptInComponents.RevokeWaOptInResponse) },
    401: waOptInAuth,
    409: errorResponse('Nothing to end: no ACTIVE opt-in and no open whatsapp_opt_in consent'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 6.35 — the member's chosen app language (member-session-gated; Decision 2026-10-23-387 LS2) ──
const memberLanguageTags = ['member-language'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/language',
  summary: 'Read the member’s chosen app language and their Pariwar’s default',
  description:
    'Returns the member’s own recorded choice (null until their first explicit change in the app) and the Pariwar’s default ' +
    'language (informational — the app shows Hindi until the member picks). A read ⛔ records anything. 503 when the Pariwar ' +
    'has no passport; 409 when the session member has no row in the Pariwar.',
  tags: memberLanguageTags,
  responses: {
    200: { description: 'The member’s language', content: jsonOf(memberLanguageComponents.MemberLanguageResponse) },
    401: errorResponse('Authentication required'),
    409: errorResponse('The session member has no row in this Pariwar'),
    503: errorResponse('The Pariwar has no passport (no default language)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/member/language',
  summary: 'Record the member’s explicit choice of app language',
  description:
    'Records the language the member CHOSE in the app — sent ONLY on an explicit change (never on first launch, never from ' +
    'the device language). The neighbours’ text and its WhatsApp reminder then go in it. Writes and audits ONLY when the ' +
    'value changes (a repeat is the same state — no Idempotency-Key). Rate-limited per member.',
  tags: memberLanguageTags,
  request: { body: { content: jsonOf(memberLanguageComponents.MemberLanguageSetRequest), required: true } },
  responses: {
    200: { description: 'The member’s language (as recorded)', content: jsonOf(memberLanguageComponents.MemberLanguageResponse) },
    400: errorResponse('Request validation failed (an unknown locale or an extra key)'),
    401: errorResponse('Authentication required'),
    409: errorResponse('The session member has no row in this Pariwar'),
    429: errorResponse('Too many changes — retry later'),
    503: errorResponse('The Pariwar has no passport (no default language)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.20 — a member's designation (member-session-gated; Decision 2026-12-24-632 DL8 A) ──
// The FIRST life-events paths in the spec (the posting route is undocumented); the components are registered with them.
const memberDesignationComponents = {
  MemberDesignationRequest: MemberDesignationRequest.openapi('MemberDesignationRequest'),
  MemberDesignationResponse: MemberDesignationResponse.openapi('MemberDesignationResponse'),
} as const;
for (const [name, schema] of Object.entries(memberDesignationComponents)) {
  registry.register(name, schema);
}
const memberDesignationTags = ['member-life-events'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/life-events/designation',
  summary: 'Read the member’s current designation (Story 3.20)',
  description:
    'The member’s CURRENT designation (the newest recorded), as stored — or null when none was given. A read records nothing; ' +
    'Cache-Control: private, no-store. Requires a member session.',
  tags: memberDesignationTags,
  responses: {
    200: { description: 'The current designation, or null', content: jsonOf(memberDesignationComponents.MemberDesignationResponse) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/life-events/designation',
  summary: 'Record the member’s designation — the joining step and Life Events (Story 3.20)',
  description:
    'Records the designation the member typed as a NEW row (the history is kept). The server normalises it (NFC, edge ' +
    'trimming, bidi controls removed, spaces collapsed — an interior joiner is kept) and checks it: 2 to 80 characters, a ' +
    'visible letter, no control character, no run of seven digits, no web or email address — else 422 life_events.designation_invalid. A REQUIRED ' +
    'Idempotency-Key header (400 life_events.idempotency_key_required without it); a replay with the same key answers the ' +
    'first answer and writes no second row (409 life_events.idempotency_in_progress while the first is still running; ' +
    '409 life_events.member_terminal if that row has since been erased). ' +
    'Refused with 409 once a death is reported for the member (life_events.death_reported — the family asks staff, ' +
    'Decision 2026-10-31-424 Q2 (b) A), when the member is not found (life_events.member_not_found) or is in a terminal ' +
    'state (life_events.member_terminal). Audited without the text. Rate-limited per member. Requires a member session.',
  tags: memberDesignationTags,
  request: { body: { content: jsonOf(memberDesignationComponents.MemberDesignationRequest), required: true } },
  responses: {
    200: { description: 'The designation as stored', content: jsonOf(memberDesignationComponents.MemberDesignationResponse) },
    400: errorResponse('Request validation failed (an extra key, not a string, over 1000 characters), or no Idempotency-Key'),
    401: errorResponse('Authentication required'),
    409: errorResponse('A death is reported, the member is not found or terminal, or this Idempotency-Key is still in progress'),
    422: errorResponse('The designation fails the rule (life_events.designation_invalid)'),
    429: errorResponse('Too many changes — retry later'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Story 5.13 — the WhatsApp code (signup step only; Decision 2026-10-21-374 option A, build decisions -376).
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/wa-opt-in/code',
  summary: 'Send a WhatsApp code to the member’s registered number (at most two per request)',
  description:
    'For a member signing up whose WhatsApp is on another phone: sends a 6-digit code (a Meta authentication ' +
    'template) to the REGISTERED number only (the body is empty), while the member has a PENDING opt-in, is ' +
    'still signing up, and has never had a WhatsApp yes ended. At most two counted codes per request, 60 s ' +
    'apart. 409 refusals (channel_unavailable, not_pending, already_active, code_not_offered, ' +
    'code_limit_reached, code_resend_too_soon); 502 code_send_failed; 503 code_unavailable (the code route ' +
    'is not set up). Every error carries WaOptInCodeErrorDetails. Per-member rate limited.',
  tags: waOptInTags,
  request: { body: { content: jsonOf(waOptInComponents.SendWaOptInCodeRequest), required: true } },
  responses: {
    200: { description: 'Code sent (or it may have been sent)', content: jsonOf(waOptInComponents.SendWaOptInCodeResponse) },
    400: errorResponse('Request validation failed (the body must be {})'),
    401: waOptInAuth,
    409: errorResponse('The code cannot be sent now (see the error code and WaOptInCodeErrorDetails)'),
    429: errorResponse('Rate limited'),
    502: errorResponse('The code could not be sent (wa_opt_in.code_send_failed)'),
    503: errorResponse('The WhatsApp code is not available for this Pariwar (wa_opt_in.code_unavailable)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/wa-opt-in/code/verify',
  summary: 'Type the WhatsApp code back — a correct code switches WhatsApp messages on',
  description:
    'Checks a 6-digit code against every live code of the member’s PENDING request (two tries per code). ' +
    'Correct: the same whatsapp_opt_in consent row and PENDING → ACTIVE transition as the member’s own ' +
    'WhatsApp message. 409 wa_opt_in.code_wrong (tries are spent and committed), ' +
    'wa_opt_in.code_no_longer_valid, wa_opt_in.already_active, wa_opt_in.not_pending, ' +
    'wa_opt_in.invalid_state. A code never signs the member in. Per-member rate limited.',
  tags: waOptInTags,
  request: { body: { content: jsonOf(waOptInComponents.VerifyWaOptInCodeRequest), required: true } },
  responses: {
    200: { description: 'WhatsApp switched on', content: jsonOf(waOptInComponents.VerifyWaOptInCodeResponse) },
    400: errorResponse('Request validation failed (the code is six digits)'),
    401: waOptInAuth,
    409: errorResponse('Wrong or no-longer-valid code, or the request is no longer pending'),
    429: errorResponse('Rate limited'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/members/{memberId}/wa-opt-out',
  summary: 'Trustee force opt-out of a member’s WhatsApp opt-in (admin_action)',
  description:
    'Scoped-admin force opt-out of a member’s WhatsApp opt-in (trustee defensibility) — ends every yes the ' +
    'member gave (the ACTIVE opt-in, if any, and every open whatsapp_opt_in consent row). Gated by the ' +
    'existing member.moderate permission [requireAdminSession, scopeResolutionHook, ' +
    'requirePermissionHook(member.moderate)] — 401 no session, 403 no permission. 409 only when there is ' +
    'nothing to end: no ACTIVE opt-in and no open whatsapp_opt_in consent.',
  tags: waOptInTags,
  request: {
    params: z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid() }),
  },
  responses: {
    200: { description: 'Opt-in revoked', content: jsonOf(waOptInComponents.RevokeWaOptInResponse) },
    401: waOptInAuth,
    403: errorResponse('Missing member.moderate permission'),
    409: errorResponse('Nothing to end: no ACTIVE opt-in and no open whatsapp_opt_in consent'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.5 — member Telegram opt-in surface (member-session-gated) ──
const telegramOptInTags = ['telegram-opt-in'];
const telegramOptInAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/telegram-opt-in',
  summary: 'Mint (or re-use) a PENDING Telegram opt-in → t.me `/start` deep-link',
  description:
    'Mints a PENDING opt-in for the authenticated member with a unique verification code, and returns a ' +
    'https://t.me/<bot>?start=<code> deep-link. Tapping it opens the bot and sends `/start <code>`. A re-tap ' +
    're-uses the outstanding PENDING. 409 when the Pariwar has Telegram disabled / no bot. The bot `/start` ' +
    'is matched by the tg-webhook-processor worker, which advances the opt-in to ACTIVE.',
  tags: telegramOptInTags,
  responses: {
    200: { description: 'PENDING opt-in minted', content: jsonOf(telegramOptInComponents.TelegramOptInRequestResponse) },
    401: telegramOptInAuth,
    409: errorResponse('Telegram unavailable for this Pariwar, or already opted in'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/telegram-opt-in',
  summary: 'Read the member’s current Telegram opt-in status',
  description:
    'Returns the member’s current opt-in state (null when never opted in) + whether the toggle is ' +
    'available (Telegram enabled + bot) + the `/start` deep-link (PENDING only).',
  tags: telegramOptInTags,
  responses: {
    200: { description: 'Opt-in status', content: jsonOf(telegramOptInComponents.TelegramOptInStatusResponse) },
    401: telegramOptInAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/telegram-opt-in/revoke',
  summary: 'Revoke the member’s active Telegram opt-in (independently revocable)',
  description:
    'Member-initiated revocation of an ACTIVE opt-in — disables Telegram delivery immediately, touching ' +
    'ONLY the telegram_opt_in consent. 409 when there is no ACTIVE opt-in. Re-opt-in requires a new bot ' +
    '`/start` interaction (no inferred re-consent).',
  tags: telegramOptInTags,
  responses: {
    200: { description: 'Opt-in revoked', content: jsonOf(telegramOptInComponents.RevokeTelegramOptInResponse) },
    401: telegramOptInAuth,
    409: errorResponse('No active opt-in to revoke'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 7.10 — member pool-engine onboarding-tutorial outcome (member-session-gated) ──
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/pool-onboarding-tutorial',
  summary: 'Record the member pool-onboarding tutorial outcome (completed | skipped)',
  description:
    'Records the authenticated member’s onboarding-tutorial outcome as a member-level audit line for ' +
    'analytics (completed and skipped are distinct). The app calls this best-effort / fire-and-forget — ' +
    'the client’s local (MMKV) flag is the authoritative first-entry suppressor, so a failed call never ' +
    'blocks the tutorial’s dismissal nor re-shows it. Returns 204 (no body).',
  tags: ['pool-onboarding'],
  request: {
    body: { content: jsonOf(poolOnboardingComponents.PoolOnboardingOutcomeRequest), required: true },
  },
  responses: {
    204: { description: 'Outcome recorded' },
    400: errorResponse('Validation failed (outcome must be completed | skipped)'),
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 8.5 — UPI Failure Coach anonymous failure report (member-session-gated) ──
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/contribution/failure',
  summary: 'Record the member’s self-classified UPI failure mode (anonymous analytics)',
  description:
    'Records the authenticated member’s SELF-CLASSIFIED UPI failure mode as a member-level audit line for ' +
    'analytics tuning. "Anonymous" refers to the failure DETAIL, not the audit subject: the audit action is ' +
    'keyed on the mode alone (no free-text, no UTR / amount / payee / reference). Diagnostic only — it emits ' +
    'no contribution attestation and creates no yellow pill. The app calls this best-effort / fire-and-forget ' +
    '— a failed call never blocks the member’s ability to retry or attest. Returns 204 (no body).',
  tags: ['payment'],
  request: {
    body: { content: jsonOf(contributionFailureComponents.ContributionFailureReportRequest), required: true },
  },
  responses: {
    204: { description: 'Failure mode recorded' },
    400: errorResponse('Validation failed (mode must be one of the five bounded failure modes)'),
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 8.6 — Yogdaan Bahi contribution history (member-session-gated, the member's OWN self-view) ──
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/contribution-history',
  summary: 'The member’s Yogdaan Bahi — their own contribution history (FR-12A self-view)',
  description:
    'Returns the authenticated member’s OWN attested contributions, newest-first, each fully resolved ' +
    'server-side: date, the deceased family’s first-name + last-initial (PII-shielded — the family the ' +
    'pool supports, NOT the nominee), pool letter code + curated name + canonical identifier, the cycle ' +
    'reference, the snapshotted amount, the honestly-derived four-state status (yellow attested / green ' +
    'confirmed / red mismatch / grey on-record; green + red are Epic 9’s producers, legitimately empty ' +
    'today), and whether a Contribution Note PDF is generatable yet (Story 8.7 — false today). Plus the ' +
    'running-tally totalInr. Member-scoped + PII-shielded — the client resolves nothing; a member who has ' +
    'attested nothing gets an empty passbook. Requires a member session.',
  tags: ['member-pool'],
  responses: {
    200: { description: 'The member’s contribution history', content: jsonOf(contributionHistoryComponents.ContributionHistoryResponse) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 8.7 — the Yogdaan Pratigya (Contribution Note) PDF (member-session-gated) ──
//
// Hand-authored because the response is BINARY (`application/pdf` bytes), not a Zod-generated JSON
// shape — there is nothing to `jsonOf`. The response body is declared as `type: string, format: binary`,
// the OpenAPI 3.1 spelling for an opaque byte stream.
//
// The naming discipline binds THIS declaration too (AC1): the path, the summary and the description
// name the artifact as a Contribution Note / Yogdaan Pratigya and never as a transactional document —
// the `microcopy.yaml` vocabulary register governs the OpenAPI surface, not only member-visible copy.
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/contribution-note/{contributionId}',
  summary: 'The member’s Yogdaan Pratigya (Contribution Note) PDF for one of their own contributions',
  description:
    'Renders and returns the authenticated member’s OWN Contribution Note as a tagged, Hindi-first PDF ' +
    '(FR-33). The artifact carries the contribution’s facts, the TWT + member-identifier watermarks, the ' +
    'Pariwar’s branding, and the Niyamavali version in force AT THE CONTRIBUTION INSTANT (or an honest ' +
    '"not yet published" when the Pariwar has published no governing clause — never a fabricated ' +
    'version). It is a record of a trust relationship, NOT a transactional document.\n\n' +
    'A Note is generatable for any RESOLVABLE attested contribution in any of the four statuses; the ' +
    'status governs what the artifact SAYS, never whether it exists. The UTR and the सत्यापित ' +
    'verification stamp are reserved for reconciliation-CONFIRMED (green) contributions only — a ' +
    'pending Note states that verification is still pending, so it remains honest if the member ' +
    'forwards the file onward.\n\n' +
    'Generated on demand and persisted nowhere: the same contribution regenerates an equivalent Note. ' +
    'Hard-scoped to the caller’s own contributions — another member’s contributionId returns the same ' +
    '404 as an unknown one. Deliberately NOT fail-soft: an unresolvable Note 404s and a render failure ' +
    '5xxs, never a blank or partial PDF. Rate-limited per member (this is the only member endpoint that ' +
    'spawns a browser render). Requires a member session.',
  tags: ['member-pool'],
  request: { params: z.object({ contributionId: z.string().min(1) }) },
  responses: {
    200: {
      description: 'The Contribution Note PDF bytes (attachment; Content-Disposition filename)',
      content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
    },
    401: errorResponse('Authentication required'),
    404: errorResponse('No Contribution Note for this contribution id and caller (unknown, or not theirs)'),
    429: errorResponse('Rate limit exceeded (per-member render limit)'),
    500: errorResponse('Render failed — never a blank or partial PDF'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── ⭐⭐ Story 11b.15 — the MEMBER'S DRIVE LIST (member-session-gated, the fourth tab's read) ──
//
// ⚠⛔ THE SCOPE IS THE SESSION'S, AND THERE IS ⛔ NO `pariwarId` PARAMETER — `2026-09-04-196` scopes
// this list to the member's OWN Pariwar and family 12 forbids scoping a member read by a
// client-supplied id, so the scope is ⛔ not expressible in the query by construction.
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/drive-list',
  summary: 'The member’s drive list — every Sahyog Drive their Pariwar has run',
  description:
    'Returns every Sahyog Drive in the AUTHENTICATED member’s OWN Pariwar — the one collecting now, ' +
    'the ones finished, and the ones fully checked (pool states live · closed · settled). A `spawned` ' +
    'pool is EXCLUDED: it follows an approved claim before contributions open, so listing it would ' +
    'disclose a death and its claim approval to the whole Pariwar earlier than any surface does today ' +
    '— a disclosure change, not a filter widening.\n\n' +
    'Each row carries at least as much as the PUBLIC Sahyog Drive index shows for the same drive ' +
    '(Decision 2026-09-04-189 cl.3, "a member must see MORE than the public, and never less", scoped ' +
    'by -195 cl.1 to the drive data class): the deceased family’s name in the Pariwar’s CONFIGURED ' +
    'presentation form, the nominee’s name, the pool letter code + canonical identifier, the drive’s ' +
    'opaque public address token, the stage (Live · Closed · Verified), the close/settle instant, the ' +
    'posting district, the confirmed-contribution count, the money raised so far, and the ' +
    'close-of-cycle framing.\n\n' +
    'Two values are stage-gated to LIVE rows, mirroring the public wire exactly: the progress ' +
    'percentage (Trustee-ratified 2026-09-08-207 cl.1 — closing the roster-size-by-division channel ' +
    'on archived rows) and the expected figure (लक्ष्य). The expected figure is present ONLY where a ' +
    'super_admin has switched `reveal_to_members` ON for the Pariwar (2026-09-04-190 cl.7(c); ' +
    'Decision 2026-09-09-211) — the absent-row default is FAIL-CLOSED, so it is absent for every ' +
    'Pariwar at launch, and the key is ABSENT rather than null when withheld.\n\n' +
    'Deliberately NOT fail-soft, unlike its member-pool siblings: a read failure 5xxs rather than ' +
    'degrading to an empty list, because this surface ratifies empty / loading / error as three ' +
    'DISTINCT states and an empty list would tell a member their Pariwar has run no drives when the ' +
    'truth is that we could not load them. Paginated (page + limit); requires a member session.',
  tags: ['member-pool'],
  request: { query: MemberDriveListQuery },
  responses: {
    200: { description: 'One page of the member’s drive list', content: jsonOf(memberDriveListComponents.MemberDriveListResponse) },
    400: errorResponse('Validation failed (unknown query parameter, or page/limit out of bounds)'),
    401: errorResponse('Authentication required'),
    500: errorResponse('The drive list could not be resolved — never a silently empty list'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── ⭐⭐ Story 11b.17 — THE MEMBER'S VIEW OF **ONE** DRIVE (member-session-gated) ──
//
// ⚠⛔⛔ ADDRESSED BY THE OPAQUE PUBLIC TOKEN AND BY ⛔ NOTHING ELSE (`2026-09-03-184` (B),
// Trustee-ratified). ⛔ There is DELIBERATELY ⛔ no `pariwarId` parameter — family 12 forbids scoping a
// member read by a client-supplied id, so the scope comes from the SESSION and a cross-Pariwar drive
// is ⛔ not addressable at all.
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/drive-detail/{driveToken}',
  summary: 'The member’s view of ONE drive — including the nominee’s complete banking coordinates',
  description:
    'Returns everything the PUBLIC Sahyog Vivran page shows for one drive in the AUTHENTICATED ' +
    'member’s OWN Pariwar, PLUS the nominee’s complete, UNMASKED banking coordinates — which the ' +
    'public page carries NONE of since Story 11b.11 withdrew them (Decision 2026-09-04-190 cl.1). ' +
    'This is the route that makes cl.3 ("a logged-in member sees the complete banking information") ' +
    'true, at the scope Decision 2026-09-04-199 ruled: option (a) — ANY authenticated member, ANY ' +
    'drive in their OWN Pariwar (scope (i); cross-tenant was NOT meant), subject to the drive’s ' +
    'lifecycle and the member-surface access controls.\n\n' +
    'The drive is addressed by its OPAQUE PUBLIC TOKEN and by nothing else (Trustee-ratified ' +
    '2026-09-03-184 (B)): the canonical identifier P-YYYY-MM-### is a monotonic per-(pariwar, month) ' +
    'counter, so accepting it here would make this surface walkable by counting — reaching five ' +
    'decrypted Tier-1 fields per account, two accounts per drive. Pool states live · closed · ' +
    'settled; `spawned` is EXCLUDED (a claim approved before contributions open).\n\n' +
    'Each of the claim’s (at most two) nominee accounts carries the account holder name, the FULL ' +
    'account number, the IFSC, the bank and the branch. The two accounts are EQUAL payment ' +
    'destinations — `rank` is row identity, NEVER a priority, and both render (Decision ' +
    '2026-09-10-213 cl.1) because the account number and IFSC DIFFER between them and the money can ' +
    'have gone to either. Values are UNMASKED deliberately: a masked account number cannot be ' +
    'transferred to. The nominee’s UPI ID is NOT on this wire, on any drive, in any stage — ' +
    'Trustee-ratified 2026-09-10-212 cl.2 ruled it onto the PAYMENT screen instead. A per-field ' +
    'Tier-1 decrypt failure degrades to a DISTINCT sentinel string, never a blank and never a 500; ' +
    'an absent branch OMITS the row rather than rendering a placeholder. An empty account list is a ' +
    'first-class state (the claim’s bank details were never collected).\n\n' +
    'The expected figure (लक्ष्य) is present ONLY on a `live` drive (Trustee-ratified 2026-09-10-212 ' +
    'cl.1) AND ONLY where a super_admin has switched `reveal_to_members` ON for the Pariwar ' +
    '(2026-09-04-190 cl.7(c); Decision 2026-09-09-211 cl.2) — the absent-row default is FAIL-CLOSED, ' +
    'so it is absent for every Pariwar at launch, and the key is ABSENT rather than null when ' +
    'withheld. The progress percentage is null off-live (Trustee-ratified 2026-09-08-207 cl.1) and is ' +
    'NOT suppressed at zero.\n\n' +
    'Every read of the coordinates writes EXACTLY ONE attributed audit line per detail open — naming ' +
    'the member, the drive’s canonical identifier and the instant; never the public token, never a ' +
    'decrypted value. A drive that does not exist, is not visible at this surface’s predicate, is ' +
    'addressed with a wrong or absent token, or belongs to ANOTHER Pariwar all return the SAME 404 — ' +
    'a response that distinguished them would be an enumeration oracle, and a 403 for the ' +
    'cross-Pariwar case would be one too. Among these identity-disclosure outcomes, the only non-404 ' +
    'rejection is a 400 for a token that exceeds the 200-character length bound — a shape rejection ' +
    'that discloses nothing about which drives exist. Requires a member session.',
  tags: ['member-pool'],
  request: { params: MemberDriveDetailParams },
  responses: {
    200: { description: 'The member’s view of one drive', content: jsonOf(memberDriveDetailComponents.MemberDriveDetailResponse) },
    // ⚠⛔⛔ **⛔ NOT "malformed token" — that case returns a 404, and saying otherwise CONTRADICTS the
    // description above and three doc-blocks.** A path segment that is merely WRONG (any length up to
    // 200) parses fine, reaches the WHERE clause, returns zero rows and 404s through the very same
    // path as a non-existent drive — which is the enumeration-oracle property this surface is built on.
    // ⭐ The ⛔ ONLY thing this 400 reports is a token exceeding `MemberDriveDetailParams`'s `.max(200)`
    // bound — a SHAPE rejection that discloses ⛔ nothing about which drives exist.
    400: errorResponse('Validation failed — the drive token exceeds the 200-character bound. A token of valid length that names no visible drive returns 404, never 400.'),
    401: errorResponse('Authentication required'),
    404: errorResponse('No such drive for this address and caller — indistinguishable from a wrong token, a non-visible drive, or another Pariwar’s drive'),
    500: errorResponse('The drive detail could not be resolved — never a partial or silently degraded payload'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.3 — trustee WhatsApp Business config (per-Pariwar; the [SURFACE] half) ──
// GET/PUT the WA config singleton + GET/PUT the per-category UTILITY template mapping. Scoped admin chain
// [requireAdminSession, scopeResolutionHook, requirePermissionHook(pariwar.configure_channels)] — 401 no
// session, 403 no permission (fail-closed; never a silent config write). The credential is a Secret-Manager
// NAME pointer (safe to round-trip); the resolved token never appears on this surface.
const channelConfigTags = ['channel-config'];
const channelConfigParams = z.object({ pariwarId: z.string().uuid() });
const channelConfigAuth = errorResponse('Authentication required');
const channelConfigForbidden = errorResponse('Forbidden — requires pariwar.configure_channels at pariwar scope');

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/whatsapp',
  summary: 'Read the per-Pariwar WhatsApp Business config (toggle, number, credential NAME, graph version)',
  description:
    "Returns the Pariwar's WA Business config singleton (zero-config defaults when none exists yet). " +
    'The access-token field is a Secret-Manager NAME (a pointer), never the token value. Requires ' +
    'pariwar.configure_channels at pariwar scope.',
  tags: channelConfigTags,
  request: { params: channelConfigParams },
  responses: {
    200: { description: 'WA config', content: jsonOf(channelConfigComponents.WaConfigResponse) },
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/whatsapp',
  summary: 'Upsert the per-Pariwar WhatsApp Business config (audited)',
  description:
    "Upserts the Pariwar's WA Business config singleton (the FR-72 admin toggle + number + credential " +
    'NAME + graph version). Audited via the hash-chain writer; the resolved token value never appears. ' +
    'Requires pariwar.configure_channels at pariwar scope.',
  tags: channelConfigTags,
  request: {
    params: channelConfigParams,
    body: { content: jsonOf(channelConfigComponents.WaConfigDto), required: true },
  },
  responses: {
    200: { description: 'WA config upserted', content: jsonOf(channelConfigComponents.WaConfigResponse) },
    400: errorResponse('Request validation failed'),
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/whatsapp/templates',
  summary: 'List the per-category WhatsApp UTILITY template mapping',
  description:
    "Returns the Pariwar's per-(alert_category) UTILITY template mapping (name, language, approval " +
    'status). A category with no `approved` row is not WA-eligible. Requires pariwar.configure_channels.',
  tags: channelConfigTags,
  request: { params: channelConfigParams },
  responses: {
    200: { description: 'WA template mapping', content: jsonOf(channelConfigComponents.WaTemplatesResponse) },
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/whatsapp/templates',
  summary: 'Upsert one category’s WhatsApp UTILITY template mapping (audited)',
  description:
    "Upserts one (alert_category) → UTILITY template mapping (Meta-registered name + language + approval " +
    'status). Audited. Requires pariwar.configure_channels at pariwar scope.',
  tags: channelConfigTags,
  request: {
    params: channelConfigParams,
    body: { content: jsonOf(channelConfigComponents.WaTemplateDto), required: true },
  },
  responses: {
    200: { description: 'WA template mapping upserted', content: jsonOf(channelConfigComponents.WaTemplateDto) },
    400: errorResponse('Request validation failed'),
    401: channelConfigAuth,
    403: channelConfigForbidden,
    409: errorResponse('The WhatsApp Business config must be saved before a template mapping can be added'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.5 — trustee Telegram Bot config (per-Pariwar; the [SURFACE] half) ──
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/telegram',
  summary: 'Read the per-Pariwar Telegram Bot config (zero-config defaults when unprovisioned)',
  description:
    'Returns the Telegram config singleton (the FR-58C v1 `enabled` flag, bot username, + the bot-token / ' +
    'webhook-secret-token Secret-Manager NAME pointers — never the values). Requires pariwar.configure_channels.',
  tags: channelConfigTags,
  request: { params: channelConfigParams },
  responses: {
    200: { description: 'Telegram config', content: jsonOf(channelConfigComponents.TelegramConfigResponse) },
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/channel-config/telegram',
  summary: 'Upsert the per-Pariwar Telegram Bot config (audited)',
  description:
    'Upserts the Telegram config singleton (the FR-58C v1 `enabled` flag, bot username, + the two ' +
    'Secret-Manager NAME pointers — the resolved token values NEVER appear here or in the audit). Audited. ' +
    'Requires pariwar.configure_channels at pariwar scope.',
  tags: channelConfigTags,
  request: {
    params: channelConfigParams,
    body: { content: jsonOf(channelConfigComponents.TelegramConfigDto), required: true },
  },
  responses: {
    200: { description: 'Telegram config upserted', content: jsonOf(channelConfigComponents.TelegramConfigResponse) },
    400: errorResponse('Request validation failed'),
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.14 — the Trust's announcement channels (per-Pariwar config, the "Posts" list; the member read) ──
const announcementChannelsTags = ['announcement-channels'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/announcement-channels',
  summary: "Read the Pariwar's announcement channels config (OFF defaults when none exists)",
  description:
    'Returns the "channels live" switch (starts OFF), the Telegram channel id and the two invite links. The Pariwar\'s bot ' +
    'credential is never carried. Requires pariwar.configure_channels at pariwar scope.',
  tags: announcementChannelsTags,
  request: { params: channelConfigParams },
  responses: {
    200: { description: 'Announcement channels config', content: jsonOf(announcementChannelsComponents.AnnouncementChannelsConfigResponse) },
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/announcement-channels',
  summary: "Upsert the Pariwar's announcement channels config (audited)",
  description:
    'Upserts the "channels live" switch, the Telegram channel id and the two invite links (a Telegram link and the channel id are ' +
    'set together). Audited with a compensating record. Requires pariwar.configure_channels at pariwar scope.',
  tags: announcementChannelsTags,
  request: {
    params: channelConfigParams,
    body: { content: jsonOf(announcementChannelsComponents.AnnouncementChannelsConfigDto), required: true },
  },
  responses: {
    200: { description: 'Announcement channels config upserted', content: jsonOf(announcementChannelsComponents.AnnouncementChannelsConfigResponse) },
    400: errorResponse('Request validation failed'),
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/announcement-channels/posts',
  summary: "The Pariwar's pool openings and last days of the last 15 days, with each one's Telegram state",
  description:
    'Lists each pool opening and each cycle\'s last day of the last 15 days with its Telegram post state ("not_attempted" when ' +
    'none was recorded) and — only while the switch is on — the bilingual words to post to the WhatsApp Channel by hand. An ' +
    'audited read. Requires pariwar.configure_channels at pariwar scope.',
  tags: announcementChannelsTags,
  request: { params: channelConfigParams },
  responses: {
    200: { description: 'Posts', content: jsonOf(announcementChannelsComponents.AnnouncementPostsResponse) },
    401: channelConfigAuth,
    403: channelConfigForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/announcement-channels',
  summary: "The links to the member's own Pariwar's announcement channels",
  description:
    'Both links are null while the channels are switched off. The Telegram link is returned only when the channel id and the ' +
    "Pariwar's bot are configured. Member-session-gated.",
  tags: announcementChannelsTags,
  responses: {
    200: { description: 'Announcement channel links', content: jsonOf(announcementChannelsComponents.AnnouncementChannelsMemberResponse) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.8 — trustee degraded-mode declare/revoke/read (per-Pariwar; the AR-20 SMS-bridge governance) ──
const degradedModeTags = ['degraded-mode'];
const degradedModeParams = z.object({ pariwarId: z.string().uuid() });
const degradedModeRevokeParams = z.object({ pariwarId: z.string().uuid(), id: z.string().uuid() });
const degradedModeAuth = errorResponse('Authentication required');
const degradedModeForbidden = errorResponse('Forbidden — requires pariwar.declare_degraded_mode at pariwar scope');

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/degraded-mode/declarations',
  summary: 'Declare degraded mode (the AR-20 cycle-open SMS bridge; audited)',
  description:
    'Declares degraded mode for the Pariwar. While it is active, each cycle that opens texts every member assigned to a pool ' +
    'in it, once, in their language (the cycle-open SMS bridge): the text goes first, with the app / WhatsApp notification as ' +
    'the fallback; a member who cannot be texted still gets the app and WhatsApp notification. No text is sent until the ' +
    'bridge text templates are approved, nor ' +
    'while the Trust-wide bridge text switch is off (it starts off). Members whose death has been reported are not texted. ' +
    'A cycle that opened before the declaration is not affected; revoking does not stop texts for a cycle that opened while ' +
    'it was active. Auto-revokes any currently-active declaration ' +
    '(single-active-per-Pariwar). effectiveFrom cannot be backdated (NO BACKDATING). Audited. Requires ' +
    'pariwar.declare_degraded_mode at pariwar scope.',
  tags: degradedModeTags,
  request: {
    params: degradedModeParams,
    body: { content: jsonOf(degradedModeComponents.DegradedModeDeclareRequest), required: true },
  },
  responses: {
    200: { description: 'Degraded mode declared', content: jsonOf(degradedModeComponents.DegradedModeDeclarationResponse) },
    400: errorResponse('Request validation failed (e.g. a backdated effectiveFrom)'),
    401: degradedModeAuth,
    403: degradedModeForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/degraded-mode/declarations/{id}/revoke',
  summary: 'Manually revoke a degraded-mode declaration (idempotent; audited)',
  description:
    'Revokes the identified declaration (a state transition, not a delete). Idempotent — revoking an ' +
    'already-revoked/expired row is a no-op. Audited. Requires pariwar.declare_degraded_mode at pariwar scope.',
  tags: degradedModeTags,
  request: { params: degradedModeRevokeParams },
  responses: {
    200: { description: 'Declaration revoked', content: jsonOf(degradedModeComponents.DegradedModeActiveResponse) },
    401: degradedModeAuth,
    403: degradedModeForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/degraded-mode/active',
  summary: 'Read the currently-active degraded-mode declaration (the banner read)',
  description:
    'Returns the currently-active degraded-mode declaration for the Pariwar, or null when none is active. ' +
    '"Active" is computed (revoked_at IS NULL AND effective_from<=now AND (expires_at IS NULL OR ' +
    'expires_at>now)). Requires pariwar.declare_degraded_mode at pariwar scope.',
  tags: degradedModeTags,
  request: { params: degradedModeParams },
  responses: {
    200: { description: 'The active declaration or null', content: jsonOf(degradedModeComponents.DegradedModeActiveResponse) },
    401: degradedModeAuth,
    403: degradedModeForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 14.1 — the disaster window (FR-98; Decision `2026-12-15-594`) ──
const disasterWindowComponents = {
  DisasterWindowProposeRequest: DisasterWindowProposeRequest.openapi('DisasterWindowProposeRequest'),
  DisasterWindowEndProposeRequest: DisasterWindowEndProposeRequest.openapi('DisasterWindowEndProposeRequest'),
  DisasterDecisionRecordRequest: DisasterDecisionRecordRequest.openapi('DisasterDecisionRecordRequest'),
  DisasterDecisionRevokeRequest: DisasterDecisionRevokeRequest.openapi('DisasterDecisionRevokeRequest'),
  DisasterDecisionResponse: DisasterDecisionResponse.openapi('DisasterDecisionResponse'),
  DisasterDecisionListResponse: DisasterDecisionListResponse.openapi('DisasterDecisionListResponse'),
  DisasterWindowResponse: DisasterWindowResponse.openapi('DisasterWindowResponse'),
  DisasterWindowListResponse: DisasterWindowListResponse.openapi('DisasterWindowListResponse'),
  DisasterWindowActiveListResponse: DisasterWindowActiveListResponse.openapi('DisasterWindowActiveListResponse'),
};
const disasterWindowTags = ['disaster-window'];
const disasterWindowParams = z.object({ pariwarId: z.string().uuid() });
const disasterWindowIdParams = z.object({ pariwarId: z.string().uuid(), windowId: z.string().uuid() });
const disasterEndProposalParams = z.object({ pariwarId: z.string().uuid(), proposalId: z.string().uuid() });
const disasterDecisionIdParams = z.object({ pariwarId: z.string().uuid(), decisionId: z.string().uuid() });
const disasterWindowAuth = errorResponse('Authentication required');
// Story 14.1a — the key is held by `pariwar_admin` (+ derived super_admin); only a pariwar_admin GRANT at the Pariwar lets an account
// SIGN (a super_admin is refused with a 409, ⛔ a 403 — it holds the key).
const disasterWindowForbidden = errorResponse('Forbidden — requires disaster.declare at pariwar scope (held by Pariwar Admins) and a fresh step-up');
const disasterDecisionForbidden = errorResponse('Forbidden — requires disaster.record_decision at pariwar scope (held by the Trustee Panel) and a fresh step-up');
const disasterSignerConflicts =
  'the decision is not in force (disaster_decision.not_live), the signer recorded or confirmed it (disaster_window.recorder_cannot_sign), ' +
  'the signer holds no Pariwar Admin grant here (not_pariwar_admin), the cap is above the decision (cap_exceeds_decision), the window ' +
  'would outlast it (outlasts_decision), or it already rests another window (decision_already_used)';
const disasterWindowInvariant =
  'A disaster window only paces the cycle-freeze commit: under it the commit takes at most N approved claims per IST month and ' +
  'the rest stay approved for a later commit. By design it does not approve a claim, skip a check, touch an amount or turn off an ' +
  'audit line (a CI gate scans the code for a window reaching any of these; the live-DB property spec executes it for the commit). ' +
  'Requires disaster.declare at pariwar scope and a fresh step-up (disaster_window_declare). Audited. ' +
  'Every window rests on a recorded Trustee Panel decision (recorded by one trustee account, confirmed by another) and is signed by two ' +
  'different Pariwar Admin accounts, neither of whom recorded or confirmed that decision; ending it early also takes two accounts.';

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows',
  summary: 'Propose a disaster window (the first of two signatures; audited)',
  description:
    'Proposes a window on a LIVE recorded Panel decision (decision_id): a label, effective_from (now − 5 min … now + 30 days; defaults to ' +
    'now), 1–12 months ending within the decision\'s period, a monthly claim cap (1 … the decision\'s cap) and a reason. One decision ' +
    'rests one window. It is NOT active until a DIFFERENT account confirms it. One pending proposal per Pariwar; a proposal ' +
    'unconfirmed after 7 days can no longer be confirmed. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterWindowParams, body: { content: jsonOf(disasterWindowComponents.DisasterWindowProposeRequest), required: true } },
  responses: {
    200: { description: 'Proposed (pending)', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    400: errorResponse('A field is out of range (disaster_window.invalid)'),
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    409: errorResponse(`A proposal is already pending (disaster_window.pending_exists), the signed-in admin has no display name (disaster_window.display_name_missing), ${disasterSignerConflicts}`),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows/{windowId}/confirm',
  summary: 'Confirm a proposed disaster window by a different account (activates it; audited)',
  description:
    'The second signature — the window becomes active, if its decision is still in force at this instant. The database refuses a second signature by the same account. Any window ' +
    'still running at the new start is ended then (superseded), so at most one window applies at any instant. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterWindowIdParams },
  responses: {
    200: { description: 'Confirmed', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    404: errorResponse('No such window in this Pariwar'),
    409: errorResponse(`Same signer (disaster_window.same_signer), not pending (not_pending), the proposal is stale (proposal_stale), the signed-in admin has no display name (display_name_missing), ${disasterSignerConflicts}`),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows/{windowId}/withdraw',
  summary: 'Withdraw a pending disaster-window proposal (audited)',
  description: 'Withdraws a proposal that has not been confirmed. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterWindowIdParams },
  responses: {
    200: { description: 'Withdrawn', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    404: errorResponse('No such window in this Pariwar'),
    409: errorResponse('Not a pending proposal (disaster_window.not_pending), or the signed-in admin has no display name (display_name_missing)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Story 14.1a (DL8 A) — the one-holder `POST …/{windowId}/end` is REMOVED; an early end is the two-account end below.
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows/{windowId}/end-proposals',
  summary: 'Propose to end an active disaster window early (the first of two accounts; audited)',
  description:
    'Proposes the early end of a confirmed window, with a reason. The window KEEPS pacing until a DIFFERENT Pariwar Admin account ' +
    'confirms the proposal. One open proposal per window; an unconfirmed proposal goes stale after 7 days. A window whose end is ' +
    'already set (ended, or scheduled by a successor) is refused. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterWindowIdParams, body: { content: jsonOf(disasterWindowComponents.DisasterWindowEndProposeRequest), required: true } },
  responses: {
    200: { description: 'Proposed — the window, with its open end proposal', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    400: errorResponse('The reason is out of range (disaster_window.invalid)'),
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    404: errorResponse('No such window in this Pariwar'),
    409: errorResponse('Not active (disaster_window.not_active), its end is already set (already_ended), an end is already proposed (end_pending_exists), the signer holds no Pariwar Admin grant here (not_pariwar_admin), or the signed-in admin has no display name (display_name_missing)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows/end-proposals/{proposalId}/confirm',
  summary: 'Confirm the early end of a disaster window by a different account (ends it; audited)',
  description:
    'The second account — the window ends now (ended_early, the proposer\'s reason as its note), or, if it already ran past its ' +
    'expiry, is closed expired. The database refuses a confirmation by the account that proposed it. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterEndProposalParams },
  responses: {
    200: { description: 'Ended', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    404: errorResponse('No such end proposal in this Pariwar (disaster_window.end_proposal_not_found)'),
    409: errorResponse('Same account as the proposer (disaster_window.end_same_signer), no longer open (end_not_open), stale (end_proposal_stale), the window not endable (not_active / already_ended), not a Pariwar Admin here (not_pariwar_admin), or no display name (display_name_missing)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows/end-proposals/{proposalId}/withdraw',
  summary: 'Withdraw an open proposal to end a disaster window (audited)',
  description: 'Any Pariwar Admin account of the Pariwar, the proposer included. ' + disasterWindowInvariant,
  tags: disasterWindowTags,
  request: { params: disasterEndProposalParams },
  responses: {
    200: { description: 'Withdrawn — the window, still in force', content: jsonOf(disasterWindowComponents.DisasterWindowResponse) },
    401: disasterWindowAuth,
    403: disasterWindowForbidden,
    404: errorResponse('No such end proposal in this Pariwar (disaster_window.end_proposal_not_found)'),
    409: errorResponse('No longer open (disaster_window.end_not_open), the window not endable, not a Pariwar Admin here (not_pariwar_admin), or no display name (display_name_missing)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 14.1a — the Trustee Panel's recorded decision (PQ4 B, `-595` item 5: "The Panel decides and records it"; `-598` DL2 "D-two") ──
const disasterDecisionNote =
  'The Trustee Panel records its own decision: one trustee account records it and ANOTHER confirms it; only a confirmed decision, ' +
  'inside its dates and not revoked, is in force. Requires disaster.record_decision at pariwar scope (the Trustee Panel) and a fresh ' +
  'step-up (disaster_window_declare); a Super Admin holds the key but is refused (409 disaster_decision.not_trustee). Audited.';

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/disaster-decisions',
  summary: 'Record a Trustee Panel decision a disaster window can rest on (the first of two trustees; audited)',
  description:
    'Records the Panel\'s decision: its own reference (1–64), the most families a month (1–500), the dates it holds (valid_from and valid_until are ' +
    'ISO-8601 instants with a time zone; valid_until is at most 12 calendar months, in India time, after the date 30 days after valid_from) and a summary (10–2000). Pending until another trustee confirms it; unconfirmed after 7 ' +
    'days it can no longer be confirmed. ' + disasterDecisionNote,
  tags: disasterWindowTags,
  request: { params: disasterWindowParams, body: { content: jsonOf(disasterWindowComponents.DisasterDecisionRecordRequest), required: true } },
  responses: {
    200: { description: 'Recorded (pending)', content: jsonOf(disasterWindowComponents.DisasterDecisionResponse) },
    400: errorResponse('A field is out of range (disaster_decision.invalid)'),
    401: disasterWindowAuth,
    403: disasterDecisionForbidden,
    409: errorResponse('Not a Trustee Panel account here (disaster_decision.not_trustee), the reference is already recorded (duplicate_ref), or no display name (disaster_window.display_name_missing)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

for (const [verb, summary, description, ok, conflicts] of [
  ['confirm', 'Confirm a recorded Panel decision by a different trustee (it comes into force; audited)', 'The second trustee.', 'Confirmed', 'Self-confirm (disaster_decision.self_confirm), not pending (not_pending), stale (stale), not a trustee here (not_trustee), or the signed-in admin has no display name (disaster_window.display_name_missing)'],
  ['withdraw', 'Withdraw a pending Panel decision (audited)', 'Any trustee of the Pariwar.', 'Withdrawn', 'Not pending (disaster_decision.not_pending), not a trustee here (not_trustee), or the signed-in admin has no display name (disaster_window.display_name_missing)'],
  ['revoke', 'Revoke a confirmed Panel decision (audited)', 'One trustee, with a reason (10–2000). It stops NEW windows resting on it — a window already in force is ended by two Pariwar Admin accounts.', 'Revoked', 'Not a confirmed, un-revoked decision (disaster_decision.not_revocable), not a trustee here (not_trustee), or the signed-in admin has no display name (disaster_window.display_name_missing)'],
] as const) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/p/{pariwarId}/admin/disaster-decisions/{decisionId}/${verb}`,
    summary,
    description: `${description} ${disasterDecisionNote}`,
    tags: disasterWindowTags,
    request:
      verb === 'revoke'
        ? { params: disasterDecisionIdParams, body: { content: jsonOf(disasterWindowComponents.DisasterDecisionRevokeRequest), required: true } }
        : { params: disasterDecisionIdParams },
    responses: {
      200: { description: ok, content: jsonOf(disasterWindowComponents.DisasterDecisionResponse) },
      ...(verb === 'revoke' ? { 400: errorResponse('The reason is out of range (disaster_decision.invalid)') } : {}),
      401: disasterWindowAuth,
      403: disasterDecisionForbidden,
      404: errorResponse('No such decision in this Pariwar (disaster_decision.not_found)'),
      409: errorResponse(conflicts),
    } as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/disaster-decisions',
  summary: 'List the Pariwar\'s recorded Panel decisions (newest first; bounded)',
  description:
    'Every recorded decision with its status, and `available_decision_ids` — the decisions a window can rest on now (in force, and ' +
    'resting no other window; the newest 100 decisions a window can rest on now, not only the page returned). Requires disaster.declare OR disaster.record_decision at pariwar scope.',
  tags: disasterWindowTags,
  request: { params: disasterWindowParams, query: DisasterDecisionListQuery },
  responses: {
    200: { description: 'The decisions', content: jsonOf(disasterWindowComponents.DisasterDecisionListResponse) },
    400: errorResponse('The limit is out of range (1 … 100)'),
    401: disasterWindowAuth,
    403: errorResponse('Forbidden — requires disaster.declare or disaster.record_decision at pariwar scope'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/disaster-windows',
  summary: 'List the Pariwar\'s disaster windows (newest first; bounded)',
  description: 'The history: every proposal with its status and signatures. Requires disaster.declare OR disaster.record_decision at pariwar scope.',
  tags: disasterWindowTags,
  request: { params: disasterWindowParams, query: DisasterWindowListQuery },
  responses: {
    200: { description: 'The windows', content: jsonOf(disasterWindowComponents.DisasterWindowListResponse) },
    401: disasterWindowAuth,
    403: errorResponse('Forbidden — requires disaster.declare or disaster.record_decision at pariwar scope'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/admin/disaster-windows/active',
  summary: 'The active disaster windows the signed-in admin may see (the admin banner)',
  description:
    'Actor-scoped: a global holder of disaster.declare or cycle.freeze sees every Pariwar\'s active window; a holder at a ' +
    'Pariwar sees that Pariwar\'s; anyone else gets an empty list (never a 403 — it is read on every admin page). Bounded: `truncated` is true when more windows ' +
    'were in force than `limit` rows (the rest are not listed).',
  tags: disasterWindowTags,
  request: { query: DisasterWindowActiveQuery },
  responses: {
    200: { description: 'The active windows', content: jsonOf(disasterWindowComponents.DisasterWindowActiveListResponse) },
    401: disasterWindowAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 5.8b — the bridge text's Trust-wide Super Admin switch (`2026-10-28-415` FS17 (a); `-414` Q1 A) ──
registry.registerPath({
  method: 'get',
  path: '/api/v1/admin/degraded-mode/bridge-switch',
  summary: 'Read the degraded-mode bridge text switch (Trust-wide)',
  description:
    'Whether the degraded-mode cycle-open SMS bridge may text members (Trust-wide; created OFF), and the change that set it. ' +
    'Readable by anyone holding pariwar.declare_degraded_mode in any Pariwar, or globally.',
  tags: degradedModeTags,
  responses: {
    200: { description: 'The switch', content: jsonOf(degradedModeComponents.DegradedBridgeSmsSwitchResponse) },
    401: degradedModeAuth,
    403: errorResponse('Forbidden — requires pariwar.declare_degraded_mode'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/admin/degraded-mode/bridge-switch',
  summary: 'Turn the degraded-mode bridge text on or off for every Pariwar (Super Admin; audited)',
  description:
    'Sets the Trust-wide switch with a required reason; appends one history row per change (append-only). Asking for the state ' +
    'it already has changes nothing and is refused with 409 degraded_mode.bridge_switch.already_in_state (no history row, no ' +
    'audit line); losing a race to a concurrent change is 409 degraded_mode.bridge_switch.concurrent_change. Off: no bridge ' +
    'text is tried and the push → ' +
    'WhatsApp ladder runs. ' +
    'Requires degraded_mode.switch_bridge_sms at global scope (super_admin only).',
  tags: degradedModeTags,
  request: { body: { content: jsonOf(degradedModeComponents.DegradedBridgeSmsSwitchSetRequest), required: true } },
  responses: {
    200: { description: 'The switch after the change', content: jsonOf(degradedModeComponents.DegradedBridgeSmsSwitchResponse) },
    400: errorResponse('Request validation failed (e.g. a blank reason)'),
    401: degradedModeAuth,
    403: errorResponse('Forbidden — requires degraded_mode.switch_bridge_sms at global scope (super_admin)'),
    409: errorResponse(
      'The switch is already in the requested state (degraded_mode.bridge_switch.already_in_state); OR a concurrent change ' +
        'got there first (degraded_mode.bridge_switch.concurrent_change); OR the acting admin has no users.display_name ' +
        '(admin.display_name_missing)',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.30 — the per-Pariwar directory-publication KILL SWITCH (super_admin-only; audited) ──
// The administrative surface Decision 2026-08-21-147 cl.1 made a LAUNCH GATE for the public Member
// Directory. The mechanism shipped at Story 11a.3; these are the routes that make it operable by a
// human without database access. ⚠ The control is NOT immediate — /members is edge_cacheable with
// s-maxage=300, so a pulled Pariwar keeps being served from warm PoPs, per page number, until those
// entries expire (2026-08-21-145 cl.5(e)).
const directoryPublicationTags = ['directory-publication'];
const directoryPublicationParams = z.object({ pariwarId: z.string().uuid() });
const directoryPublicationAuth = errorResponse('Authentication required');
const directoryPublicationForbidden = errorResponse(
  'Forbidden — requires pariwar.manage_directory_publication at pariwar scope (super_admin only)',
);

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/directory-publication/status',
  summary: "Read the Pariwar's directory-publication kill-switch state",
  description:
    "Returns whether the Pariwar's public Member Directory is published, plus the last-changing " +
    'admin display name, rationale and timestamp. `configured: false` means no row was ever written ' +
    '(the default-enabled posture) and is reported EXPLICITLY — an unconfigured Pariwar and a ' +
    'deliberately re-enabled one are different facts. Requires pariwar.manage_directory_publication ' +
    'at pariwar scope.',
  tags: directoryPublicationTags,
  request: { params: directoryPublicationParams },
  responses: {
    200: {
      description: 'The current directory-publication state',
      content: jsonOf(directoryPublicationComponents.DirectoryPublicationStatusResponse),
    },
    401: directoryPublicationAuth,
    403: directoryPublicationForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/directory-publication/status',
  summary: "Flip the Pariwar's directory-publication kill switch (rationale required; audited)",
  description:
    "Publishes or unpublishes the Pariwar's public Member Directory. Moves in BOTH directions. A " +
    'non-empty rationale is REQUIRED and is rejected at the contract boundary with a 400 when absent. ' +
    "The acting admin's display name is resolved SERVER-SIDE from users.display_name and is never " +
    'accepted from the caller. Writes a §1.5 hash-chain audit line covering the same transaction as ' +
    'the state change. The effect is NOT instantaneous on the public surface: /members is edge-cached ' +
    'with s-maxage=300, so warm PoPs keep serving the prior state, per page number, until those ' +
    'entries expire. Requires pariwar.manage_directory_publication at pariwar scope.',
  tags: directoryPublicationTags,
  request: {
    params: directoryPublicationParams,
    body: {
      content: jsonOf(directoryPublicationComponents.SetDirectoryPublicationRequest),
      required: true,
    },
  },
  responses: {
    200: {
      description: 'The updated directory-publication state',
      content: jsonOf(directoryPublicationComponents.DirectoryPublicationStatusResponse),
    },
    400: errorResponse('Request validation failed (e.g. an empty or whitespace-only rationale)'),
    401: directoryPublicationAuth,
    403: directoryPublicationForbidden,
    409: errorResponse("The acting admin has no users.display_name (admin.display_name_missing)"),
    503: errorResponse(
      'Nobody knows whether the change was saved: the answer to the commit was lost and the database ' +
        'could not be asked (pariwar.directory_publication_outcome_unknown). Read the state again',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 11b.3a — the per-Pariwar NOMINEE-BANK MASKING SCHEDULE (super_admin-only; audited) ──
// `2026-08-28-160` cl.10(b)-(d)'s knob, made operable by a human WITHOUT database access. The holder
// is a RULING: `2026-09-02-178` (Trustee Panel) ruled cl.10(b)'s "Trust-Admin controlled, per
// Pariwar" speaks to AUTHORITY and means the TRUST — per-Pariwar in SCOPE, central in AUTHORITY.
// pariwar_admin is FORECLOSED.
// ⛔⛔ [Review, 11b.11] AS OF `2026-09-04-190` cl.1, THIS SCHEDULE HAS NO PUBLIC CONSUMER — the
// /sahyog-vivran domain read no longer resolves it, and the coordinates it used to govern are
// structurally absent from that wire regardless of this setting. Do not describe it as a live
// public-surface control until it has a consumer again (`2026-09-04-190` cl.4 retains the
// machinery dormant, not live).
const nomineeBankMaskingTags = ['nominee-bank-masking'];
/** Story 11b.24 — read by the handler, not by a route schema: an unusable value is its own 400, and leaving it out is allowed. */
const optionalIdempotencyKeyHeader = z.object({
  'idempotency-key': z.string().min(1).max(255).optional(),
});
const nomineeBankMaskingParams = z.object({ pariwarId: z.string().uuid() });
const nomineeBankMaskingAuth = errorResponse('Authentication required');
const nomineeBankMaskingForbidden = errorResponse(
  'Forbidden — requires pariwar.manage_nominee_bank_masking at pariwar scope (super_admin only)',
);

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/nominee-bank-masking/schedule',
  summary: "Read the Pariwar's nominee-bank masking schedule",
  description:
    "Returns the masking setting recorded for the Pariwar's nominee bank details, plus the " +
    'last-changing admin display name, rationale, effective-from instant and schedule version. ' +
    '`configured: false` means NO schedule row was ever written, which under Decision ' +
    '2026-09-02-179 cl.1 (D8-default) resolves FAIL-OPEN. That is reported EXPLICITLY: an ' +
    'unconfigured Pariwar and a Trust that deliberately chose a long window are different facts. ' +
    '⚠ As of Story 11b.11 (`2026-09-04-190` cl.1) this setting has NO PUBLIC CONSUMER — the public ' +
    'Sahyog Vivran page no longer renders nominee bank coordinates at all, so this schedule governs ' +
    'nothing currently visible; it is retained dormant, not live. Requires ' +
    'pariwar.manage_nominee_bank_masking at pariwar scope.',
  tags: nomineeBankMaskingTags,
  request: { params: nomineeBankMaskingParams },
  responses: {
    200: {
      description: 'The masking schedule in force',
      content: jsonOf(nomineeBankMaskingComponents.NomineeBankMaskingScheduleResponse),
    },
    401: nomineeBankMaskingAuth,
    403: nomineeBankMaskingForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/nominee-bank-masking/schedule',
  summary: "Set the Pariwar's nominee-bank masking schedule (rationale + expectedVersion required; audited)",
  description:
    "Sets how long the Pariwar's nominee bank details stay publicly visible after a Sahyog Drive " +
    'closes — 2026-08-28-160 cl.10(c)\'s three settings: 0 days (mask immediately), N days, or ' +
    'permanent masking. Moves in EVERY direction: cl.10(c) requires the knob stay reversible and ' +
    're-configurable, and there is no "already masked, cannot unmask" branch. The prior window is ' +
    'CLOSED and a new one opened, so every superseded window survives as a governance trail. A ' +
    'non-empty rationale is REQUIRED and is rejected at the contract boundary with a 400 when ' +
    "absent. The acting admin's display name is resolved SERVER-SIDE from users.display_name and " +
    'is never accepted from the caller, and the effective-from instant is the SERVER\'s — a ' +
    'caller-supplied one would allow back-dating a window. ' +
    '`expectedVersion` is REQUIRED and nullable (null = "I believe this Pariwar has no schedule ' +
    'yet"): if it is not the current version the setting has changed since it was read, and the ' +
    'change is refused with a 409 instead of replacing it. An optional `Idempotency-Key` header is ' +
    'evaluated BEFORE that check, so a retry of the same request returns the first answer rather ' +
    'than a conflict with itself. Writes a §1.5 hash-chain audit line on a separate connection, ' +
    'paired with a compensating entry if the change or its commit fails; the id of the line is ' +
    'recorded on the written row. ⚠ As of Story 11b.11 (`2026-09-04-190` cl.1) ' +
    'this schedule has NO PUBLIC CONSUMER: the public Sahyog Vivran page never renders nominee ' +
    'bank coordinates, masked or otherwise, so a change here is not reflected on any public ' +
    'surface — it is retained dormant pending a future consumer. ' +
    'Requires pariwar.manage_nominee_bank_masking at pariwar scope.',
  tags: nomineeBankMaskingTags,
  request: {
    params: nomineeBankMaskingParams,
    headers: optionalIdempotencyKeyHeader,
    body: {
      content: jsonOf(nomineeBankMaskingComponents.SetNomineeBankMaskingRequest),
      required: true,
    },
  },
  responses: {
    200: {
      description: 'The updated masking schedule',
      content: jsonOf(nomineeBankMaskingComponents.NomineeBankMaskingScheduleResponse),
    },
    400: errorResponse(
      'Request validation failed (an empty or whitespace-only rationale, a day count outside 0…36500, ' +
        'or a missing expectedVersion); OR an unusable Idempotency-Key — blank, longer than 255 ' +
        'characters, or containing a comma, which is how a repeated header arrives ' +
        '(nominee_bank_masking.idempotency_key_invalid)',
    ),
    401: nomineeBankMaskingAuth,
    403: nomineeBankMaskingForbidden,
    409: errorResponse(
      'The acting admin has no users.display_name (admin.display_name_missing); OR the ' +
        'expectedVersion is not the current version (nominee_bank_masking.version_conflict) — ' +
        're-read and re-submit; OR a change with this Idempotency-Key is still being saved ' +
        '(nominee_bank_masking.idempotency_in_progress)',
    ),
    503: errorResponse(
      'Nobody knows whether the change was saved: the answer to the commit was lost and the database ' +
        'could not be asked (nominee_bank_masking.outcome_unknown). Send the same request again with ' +
        'the same Idempotency-Key: it is not saved twice',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 11b.13 — the per-Pariwar DRIVE TARGET: who may SEE it (`2026-09-04-190` cl.7(c), Trustee-ratified) ──
// TWO routes, ⛔ `super_admin` ONLY. ⛔ No route sets the target: the system calculates it for each drive (`2026-09-07-204` cl.2), and
// Story 11b.18 removed the two that did. The calculated figure is shown on the public drive list, and on the app's drive list and
// drive page, only while the matching switch is on; it travels in those surfaces' own shapes.
const driveTargetTags = ['drive-target'];
const driveTargetParams = z.object({ pariwarId: z.string().uuid() });
const driveTargetAuth = errorResponse('Authentication required');
// ⭐ 404 — a REAL, TESTED status on both routes. It is a DIFFERENT LAYER from the 403: scope resolution never attaches a Pariwar the
// acting admin has no grant for at all, so the route is "not found" rather than "forbidden".
// ⛔ Without this a generated client treats it as a transport failure or a missing endpoint.
const driveTargetNotFound = errorResponse(
  'No grant for this Pariwar — scope resolution did not attach it. Distinct from 403: 404 means ' +
    '"this Pariwar is not yours", 403 means "it is yours, but you lack this key"',
);
const driveTargetRevealForbidden = errorResponse(
  'Forbidden — requires pariwar.manage_drive_target_visibility at pariwar scope (super_admin ONLY; ' +
    'a pariwar_admin is denied by ruling, 2026-09-04-190 cl.7(c))',
);

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/drive-target/visibility',
  summary: "Read the Pariwar's drive-target reveal switches (super_admin only)",
  description:
    'Returns the two INDEPENDENT reveal switches — reveal-to-members and reveal-to-public — plus ' +
    'the last-changing admin display name, rationale and update instant. `configured: false` ' +
    'means no reveal decision has ever been recorded, which resolves HIDDEN FROM EVERYONE ' +
    '(Decision 2026-09-04-190 cl.7(b)) — a fail-CLOSED default, and the operator is told which ' +
    'state they are looking at because "nobody chose this" and "the Trust decided to hide it" are ' +
    'different facts. ' +
    'The target itself is calculated for each drive (members assigned to it, times the amount ' +
    'each member gives); nobody sets it, and this answer does not carry it. ' +
    'Requires pariwar.manage_drive_target_visibility at pariwar scope (super_admin ONLY).',
  tags: driveTargetTags,
  request: { params: driveTargetParams },
  responses: {
    200: {
      description: 'The reveal posture in force',
      content: jsonOf(driveTargetComponents.DriveTargetVisibilityResponse),
    },
    401: driveTargetAuth,
    403: driveTargetRevealForbidden,
    404: driveTargetNotFound,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/p/{pariwarId}/admin/drive-target/visibility',
  summary: "Set the Pariwar's drive-target reveal switches (super_admin only; audited)",
  description:
    'Decides whether the Pariwar\'s drive target may be shown to members and/or to the ' +
    'unauthenticated public — a DISCLOSURE act, reserved to the Trust by Decision 2026-09-04-190 ' +
    'cl.7(c). The two switches are INDEPENDENT, not levels: three of the four combinations are ' +
    'accepted, and revealing to members without revealing publicly is the ordinary case. ' +
    'THE ONE REFUSED COMBINATION is public-revealed while members are hidden, which would show the ' +
    'unauthenticated internet more than a member of the Pariwar the figure belongs to (Decision ' +
    '2026-09-04-189 cl.3); it returns 422 and is also refused by a database CHECK. ' +
    'A non-empty rationale is REQUIRED. This request CANNOT carry a target — a reveal can never ' +
    'change what is being revealed. There is no version check: the last save wins (Decision ' +
    '2026-09-06-203 cl.5). An optional `Idempotency-Key` header makes a retry of the same request ' +
    'return the first answer, which is recorded together with the change. Writes a §1.5 hash-chain audit line on a separate connection, paired ' +
    'with a compensating entry if the change or its commit is undone; the id of the line is recorded ' +
    'on the written row. ' +
    'Requires pariwar.manage_drive_target_visibility at pariwar scope (super_admin ONLY).',
  tags: driveTargetTags,
  request: {
    params: driveTargetParams,
    headers: optionalIdempotencyKeyHeader,
    body: {
      content: jsonOf(driveTargetComponents.SetDriveTargetVisibilityRequest),
      required: true,
    },
  },
  responses: {
    200: {
      description: 'The updated reveal posture',
      content: jsonOf(driveTargetComponents.DriveTargetVisibilityResponse),
    },
    400: errorResponse(
      'Request validation failed (an empty or whitespace-only rationale — the value is TRIMMED ' +
        'before both length checks); OR an unusable Idempotency-Key — blank, longer than 255 ' +
        'characters, or containing a comma, which is how a repeated header arrives ' +
        '(pariwar.drive_target_idempotency_key_invalid)',
    ),
    401: driveTargetAuth,
    403: driveTargetRevealForbidden,
    404: driveTargetNotFound,
    409: errorResponse(
      'The acting admin has no users.display_name (admin.display_name_missing); OR a change with ' +
        'this Idempotency-Key is still being saved ' +
        '(pariwar.drive_target_idempotency_in_progress)',
    ),
    422: errorResponse(
      'The target cannot be revealed to the public while it is hidden from members ' +
        '(pariwar.drive_target_visibility_invalid) — also refused by a database CHECK. ' +
        '(pariwar.drive_target_ungoverned_change is registered at 422 but is BACKSTOP ONLY, not ' +
        'reachable through this API: a blank rationale is a 400, the audit anchor is always ' +
        'server-minted, a missing display name is a 409 and a missing grant is a 403)',
    ),
    503: errorResponse(
      'Nobody knows whether the change was saved: the answer to the commit was lost and the database ' +
        'could not be asked (pariwar.drive_target_outcome_unknown). Send the same request again with ' +
        'the same Idempotency-Key: it is not saved twice',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 11b.7 — the per-Pariwar SAHYOG TOTALS (admin only; Decision `2026-12-19-614`) ──
// ONE read under `reconciliation.review` (pariwar dimension) — the key that governs the confirmed-
// contribution truth these totals count. Non-personal aggregates; ⛔ no handler-level audit line
// (DL7). ⛔ It appears on NO public or member path in this document, and must not until a
// trustee-attested entry rules a public placement.
const sahyogTotalsTags = ['sahyog-totals'];
const sahyogTotalsParams = z.object({ pariwarId: z.string().uuid() });

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/sahyog-totals',
  summary: "Read the Pariwar's Sahyog totals (drives, live drives, members, confirmed amount)",
  description:
    "Counts the Pariwar's Sahyog drives (every lifecycle state) and the drives live now, and — " +
    "only when the Pariwar's contribution history has been loaded (its projection coverage " +
    'watermark is at or before `asOf`) — the distinct members with a confirmed, un-reversed ' +
    'contribution and the confirmed amount in whole rupees. When the history has not been loaded ' +
    'the contribution figures are `{ "kind": "unavailable" }`, NEVER zero. `asOf` is read once ' +
    'from the database clock. Admin only (Decision 2026-12-19-614): no public or member surface ' +
    'serves these figures. Requires reconciliation.review at pariwar scope.',
  tags: sahyogTotalsTags,
  request: { params: sahyogTotalsParams },
  responses: {
    200: {
      description: "The Pariwar's Sahyog totals as of `asOf`",
      content: jsonOf(sahyogTotalsComponents.PariwarSahyogTotalsResponse),
    },
    401: errorResponse('Authentication required'),
    403: errorResponse(
      'Forbidden — requires reconciliation.review at pariwar scope (pariwar_admin, finance_officer ' +
        'or super_admin); a district_admin does not hold it',
    ),
    404: errorResponse(
      'No grant for this Pariwar — scope resolution did not attach it. Distinct from 403: 404 means ' +
        '"this Pariwar is not yours", 403 means "it is yours, but you lack this key"',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.5 — signup medical disclosure (member-session-gated; no step-up at signup) ──
// submit (0..N IMA conditions + mandatory concealment-denial ack → emits member.medical_disclosed
// + records a consent via the audit-or-throw chain; APPEND-ONLY history) + status (the latest
// disclosure, NO PII echo-back) + ima-list (the catalog + concealment-ack copy). The Life Events
// UPDATE + step-up gate is Story 3.9 (re-runs this submit service). NO condition codes / free-text
// ever appear in the event/audit (claim-time concealment evaluation is Epic 4).
const medicalTags = ['member-medical'];
const medicalAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/medical-disclosure',
  summary: 'Signup medical disclosure — submit IMA disclosures + concealment-denial ack',
  description:
    'Submits 0..N IMA-listed conditions (zero is valid — most members disclose nothing) + the ' +
    'optional free-text additional context (both Tier-1 encrypted) with a MANDATORY ' +
    'concealment-denial acknowledgment (server rejects acknowledged !== true). Records a ' +
    'consent (medical_disclosure_ack, referencing niy.concealment.r14) via the audit-or-throw ' +
    'chain, APPENDS a disclosure row (append-only history — Epic 4 walks the full history), and ' +
    'emits member.medical_disclosed (a non-PII marker; count + ima_list_version + ack only). ' +
    'Requires a member session (no step-up at signup — Life Events adds it in 3.9).',
  tags: medicalTags,
  request: { body: { content: jsonOf(medicalComponents.MedicalDiscloseRequest), required: true } },
  responses: {
    200: {
      description: 'Disclosure recorded',
      content: jsonOf(medicalComponents.MedicalDisclosureStatusResponse),
    },
    400: errorResponse('Validation failed (ack not true, or an unknown IMA condition code)'),
    401: medicalAuth,
    409: errorResponse(
      'Member not found / terminal state, or a required clause (IMA list / concealment) is unresolvable',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/medical-disclosure',
  summary: 'Signup medical disclosure — the latest disclosure status (NO PII echo-back)',
  description:
    "Returns the member's latest medical disclosure as a NON-PII summary (disclosedAt, " +
    'imaListVersion, conditionCount, a presence flag for the free-text, ackLocale) + the total ' +
    'history count. NEVER the raw condition codes / free-text bytes (Tier-1 echo-back ' +
    'discipline). Requires a member session.',
  tags: medicalTags,
  responses: {
    200: {
      description: 'Latest disclosure + history count',
      content: jsonOf(medicalComponents.MedicalDisclosureStatusResponse),
    },
    401: medicalAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/medical-disclosure/ima-list',
  summary: 'Signup medical disclosure — the IMA catalog + concealment-ack copy',
  description:
    'Returns the resolved IMA condition catalog (version = the niy.medical.ima-list ' +
    'clause_version_id + bilingual conditions) plus the concealment-ack copy (ackText.en / ' +
    'ackText.hi from niy.concealment.r14) the screen renders. Returns 503 when the registry is ' +
    'unprovisioned for the Pariwar (either clause absent). Requires a member session.',
  tags: medicalTags,
  responses: {
    200: { description: 'IMA catalog + ack copy', content: jsonOf(medicalComponents.ImaListResponse) },
    401: medicalAuth,
    503: errorResponse('The IMA list / concealment clause is not provisioned for this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.6a — member-facing Terms & Conditions (member-session-gated; the signup `tc` step) ──
// GET the current effective T&C (precomputed sanitized HTML; 503 when unprovisioned for the
// Pariwar) + POST accept → records a tc_acceptance consent via the audit-or-throw chain (the SECOND
// consent-registry consumer after Story 3.5). The legal body is per-Pariwar canonical text from the
// terms_and_conditions_versions registry — NOT i18n.
const memberTermsTags = ['member-terms'];
const memberTermsAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/terms',
  summary: 'Signup T&C — the current effective Terms & Conditions for the member’s Pariwar',
  description:
    'Returns the current effective T&C version for the member’s Pariwar: the tcVersionId, the ' +
    'effective-from instant, the PRECOMPUTED sanitized HTML body (rendered once at write time — the ' +
    'screen emits it verbatim, no markdown render at read), and the echoed locale. Returns 503 when ' +
    'no effective T&C is provisioned for the Pariwar (a server-side gap, not a client error — the ' +
    'screen renders a graceful unavailable state). Requires a member session.',
  tags: memberTermsTags,
  responses: {
    200: { description: 'Current effective T&C', content: jsonOf(memberTermsComponents.MemberTermsResponse) },
    401: memberTermsAuth,
    503: errorResponse('No effective T&C is provisioned for this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/terms/accept',
  summary: 'Signup T&C — accept the current effective T&C (records a tc_acceptance consent)',
  description:
    'Records a tc_acceptance consent_records entry (consent_artifact_ref = the resolved tcVersionId, ' +
    'granted_via_actor = member_self) via the audit-or-throw chain (write the audit line FIRST, ' +
    'thread its id into recordConsent, all inside one member scope-tx; a compensating audit line is ' +
    'emitted on rollback). The effective version is resolved SERVER-SIDE (the client tcVersionId is ' +
    'an advisory staleness signal); if no effective T&C is resolvable the accept fails atomically ' +
    '(409, no orphan consent/audit). Requires a member session.',
  tags: memberTermsTags,
  request: { body: { content: jsonOf(memberTermsComponents.MemberTermsAcceptRequest), required: true } },
  responses: {
    200: { description: 'T&C accepted', content: jsonOf(memberTermsComponents.MemberTermsAcceptResponse) },
    400: errorResponse('Request validation failed'),
    401: memberTermsAuth,
    409: errorResponse('Member not found / terminal, or no effective T&C is resolvable'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.15 — "Did someone help you register?" (member-session-gated; the wizard's `assisted` step) ──
// N2: both answers carry ONLY `recorded` — ⛔ a worker id, name or state (Decision 2026-11-22-493 A).
const memberAssistedCodeTags = ['member-signup'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/signup/assisted-code',
  summary: 'Signup — is a helper’s code already recorded for this member?',
  description:
    'Returns whether a 6-digit code from the person who helped the member register is already recorded (the signup step is ' +
    'skipped when it is). A read ⛔ records anything and says nothing about the code or its holder. Requires a member session.',
  tags: memberAssistedCodeTags,
  responses: {
    200: { description: 'Whether a code is recorded', content: jsonOf(memberAssistedCodeComponents.MemberAssistedCodeStatusResponse) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/signup/assisted-code',
  summary: 'Signup — record the 6-digit code from the person who helped the member register',
  description:
    'Records the code once, while the member is signing up (pending-kyc / pending-fee), if someone in the member’s Pariwar ' +
    '(taken from the session, ⛔ the body) holds it. A known code is answered the same way whatever its holder’s standing; the ' +
    'answer names ⛔ holder. The same code again answers 200; a different code after one is recorded is refused 409. A code ' +
    'nobody holds is refused 422 and ⛔ stored. Rate-limited per member.',
  tags: memberAssistedCodeTags,
  request: { body: { content: jsonOf(memberAssistedCodeComponents.MemberAssistedCodeRequest), required: true } },
  responses: {
    200: { description: 'The same code was already recorded', content: jsonOf(memberAssistedCodeComponents.MemberAssistedCodeResponse) },
    201: { description: 'The code is recorded', content: jsonOf(memberAssistedCodeComponents.MemberAssistedCodeResponse) },
    400: errorResponse('Request validation failed (not 6 digits, or an extra key)'),
    401: errorResponse('Authentication required'),
    409: errorResponse('The member is past signup (attribution.not_signing_up) or a different code is recorded (attribution.already_recorded)'),
    422: errorResponse('Nobody in the member’s Pariwar holds the code (attribution.code_not_found)'),
    429: errorResponse('Too many attempts — retry later'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.6b — signup ₹110 Vyawastha Shulk (member-session-gated; the wizard's final step) ──
// intent (build the server-authoritative upi://pay URL + the tr idempotency nonce) + confirm
// (self-attest the UTR → ALWAYS persist the AR-67 receipt; emit the joining event + member.lock_in_entered ONLY
// when all five conditions hold — the load-bearing gate, AC2: member.vyawastha_shulk_paid where the joining fee is
// required (or the switch is unreadable), member.joining_submitted while it is optional, Story 3.17) + status +
// submit ("Continue without paying", Story 3.17).
const vyawasthaShulkTags = ['member-vyawastha-shulk'];
const vyawasthaShulkAuth = errorResponse('Authentication required');

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/vyawastha-shulk/intent',
  summary: 'Signup fee — build the ₹110 Vyawastha Shulk UPI Intent URL',
  description:
    'Returns a SERVER-constructed UPI Intent URL (upi://pay?pa={trust VPA}&am={110}&cu=INR&' +
    'tn=signup-shulk-{memberId}&tr=signup-{memberId}-{nonce}) — the VPA + amount are resolved ' +
    'server-side from config (never client-supplied). Echoes the `tr` idempotency nonce for the ' +
    'confirm step. 503 when the trust VPA is unconfigured (a server gap). Requires a member session.',
  tags: vyawasthaShulkTags,
  responses: {
    200: { description: 'UPI Intent URL + tr', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkIntentResponse) },
    401: vyawasthaShulkAuth,
    503: errorResponse('The trust VPA is not configured (vyawastha_shulk.unconfigured)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/vyawastha-shulk/confirm',
  summary: 'Signup fee — self-attest the UTR → persist the receipt + the GATED lock-in transition',
  description:
    'Persists a vyawastha_shulk_receipts row ALWAYS (AR-67 indefinite retention; idempotent on the ' +
    '`tr` — a re-confirm returns the existing receipt without a second insert or re-emit). ⛔ code is ' +
    'captured here (Story 3.15: a helper’s code is recorded at POST /api/v1/member/signup/assisted-code). Then evaluates the ' +
    '5-condition lock-in gate (KYC + nominees + medical + T&C + the receipt); emits the joining ' +
    'event (pending-fee → lock-in) + member.lock_in_entered (with the FR-8 ' +
    'lock_in_days_at_join snapshot) ONLY when all five hold — the joining event is ' +
    'member.vyawastha_shulk_paid where the joining fee is required in the Pariwar (joining_fee_required ' +
    'on, or unreadable), and member.joining_submitted while it is optional (the default — a payer’s ' +
    'Confirm is their Submit; Story 3.17). Otherwise the receipt persists, no ' +
    'joining event fires, and `outstanding` names the incomplete step(s). Story 3.17a: from active-in-grace or ' +
    'lapsed-unpaid the payment returns the member to active (member.vyawastha_shulk_paid, kind renewal), and a ' +
    're-confirm repairs a lost event. The same UTR under a new `tr` is a re-confirm for the member whose payment it is, ' +
    'while they are joining, or when it is their latest payment and pays for a date still ahead; otherwise 409 vyawastha_shulk.utr_already_used. 503 lock_in.policy_unavailable when ' +
    'the gate passes but niy.lock-in.policy is unprovisioned (receipt kept; idempotent re-confirm ' +
    'completes once provisioned). Requires a member session.',
  tags: vyawasthaShulkTags,
  request: { body: { content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkConfirmRequest), required: true } },
  responses: {
    200: { description: 'Receipt persisted (lock-in entered, or outstanding steps listed)', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkConfirmResponse) },
    400: errorResponse('Validation failed (bad UTR format, or an extra key)'),
    401: vyawasthaShulkAuth,
    409: errorResponse('Member not found / terminal state / the payment reference is already used (vyawastha_shulk.utr_already_used)'),
    503: errorResponse('The lock-in policy is not provisioned for this Pariwar (lock_in.policy_unavailable)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/vyawastha-shulk/status',
  summary: 'Signup fee — the member’s paid / lock-in status',
  description:
    'Returns whether the member has paid (a receipt exists), validThrough — the member’s membership-year ' +
    'paid-through date (Story 3.19: counted from the later of the lock-in start and the identity-confirmed date; ' +
    'not a receipt’s own horizon; absent when there is no paid membership year yet), ' +
    'whether lock-in has been entered, any still-outstanding pre-payment steps, and (Story 3.17) ' +
    'feeOptional — true while the joining fee is optional in the member’s Pariwar (the default; also ' +
    'when the switch cannot be read). Requires a member session.',
  tags: vyawasthaShulkTags,
  responses: {
    200: { description: 'Paid / lock-in status', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkStatusResponse) },
    401: vyawasthaShulkAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Story 3.19b (Decision `2026-12-23-620` option A; `-621` DL1 A, DL2 A; the `-621` dated line item 1 — an entry, varying `-542`
// QE10's no-entry for `member-home`, by name).
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/vyawastha-shulk/home-cards',
  summary: 'Home — may the app show the three membership-fee cards (Story 3.19b)',
  description:
    'Returns ONE boolean, feeCards: false exactly while a death report stands against the member (from the day a ' +
    'claim for the member’s death is filed until a District Admin finds the member alive and innocent — Decision ' +
    '2026-12-23-620); true otherwise. The app shows the never-paid fee card, the renewal card and the paid-member fee ' +
    'card only on a fresh true. The key set is frozen (a new key is a new endpoint). Cache-Control: private, no-store. ' +
    'Rate-limited per member. Requires a member session.',
  tags: vyawasthaShulkTags,
  responses: {
    200: { description: 'Whether the fee cards may show', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkHomeCardsResponse) },
    401: vyawasthaShulkAuth,
    429: errorResponse('Rate limited (per-member read limit)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/vyawastha-shulk/submit',
  summary: 'Signup — finish joining WITHOUT paying, while the joining fee is optional (Story 3.17)',
  description:
    '"Continue without paying". While the joining fee is optional in the member’s Pariwar ' +
    '(joining_fee_required off — the default), a pending-fee member whose four other lock-in gate ' +
    'conditions hold (KYC, nominees, medical, T&C) finishes joining with NO receipt: emits ' +
    'member.joining_submitted (pending-fee → lock-in) + member.lock_in_entered (the same FR-8 ' +
    'lock_in_days_at_join snapshot a payer gets). An unmet condition returns `outstanding` and the member ' +
    'stays pending-fee; a member already in lock-in or past answers lockInEntered:true with nothing ' +
    'emitted. 409 vyawastha_shulk.fee_required where the fee is required and the member has not yet joined ' +
    '(a member already in lock-in or past still gets 200, and a terminal member 409 vyawastha_shulk.member_terminal, ' +
    'whatever the switch says); 503 vyawastha_shulk.fee_switch_unavailable when the switch cannot be read ' +
    '(retryable, nothing written). ' +
    'Paying stays possible at any time. Requires a member session.',
  tags: vyawasthaShulkTags,
  request: { body: { content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkSubmitRequest), required: true } },
  responses: {
    200: { description: 'Joined (or already joined), or outstanding steps listed', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkSubmitResponse) },
    400: errorResponse('Validation failed (the body must be an empty object)'),
    401: vyawasthaShulkAuth,
    409: errorResponse('Three distinct causes, each its own code: the member is not found (vyawastha_shulk.member_not_found); the member is in a terminal state (vyawastha_shulk.member_terminal); the fee is required in this Pariwar and the member has not yet joined (vyawastha_shulk.fee_required). Precedence: a terminal member is refused first, then a member already in lock-in or past gets 200 (lockInEntered: true, nothing emitted) EVEN WHERE the fee is now required — that answer takes precedence over fee_required, which refuses only a member who would JOIN. Separately, a concurrent write to the member’s event stream that the joining act lost to answers 409 member.stream_concurrency_conflict (retry; nothing written)'),
    503: errorResponse('The lock-in policy is not provisioned (lock_in.policy_unavailable), or the switch cannot be read (vyawastha_shulk.fee_switch_unavailable)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.18 — the step a person who has not joined stopped at (DL3) ────────────────────────────────
// The ONE member-home read with an OpenAPI entry (the module's other reads have none — `-509`); DL3 gives this one an entry like
// `/vyawastha-shulk/status`, the joining read it sits beside on the Home screen.
// Review R2: zod-to-openapi emits the nullable type but omits null from a nullable enum's values. Preserve the runtime
// contract and supply its full value set as emission metadata; the published schema must accept joined/terminal members.
const joiningNextStep = MemberJoiningNextStepResponse.shape.nextStep;
const MemberJoiningNextStepResponseSchema = MemberJoiningNextStepResponse.extend({
  nextStep: joiningNextStep.openapi({ enum: [...joiningNextStep.unwrap().options, null] }),
}).openapi('MemberJoiningNextStepResponse');
registry.register('MemberJoiningNextStepResponse', MemberJoiningNextStepResponseSchema);
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/joining/next-step',
  summary: 'Signup — the step the member stopped at while joining (Story 3.18)',
  description:
    'The first joining step the session’s member has not finished, in the wizard’s order (tc, assisted, kyc, ' +
    'workplace, nominees, medical, payment), or null once the member has joined (lock-in or past) or is terminal. ' +
    'A member in pending-kyc or pending-fee has not joined — also one who paid while a step was missing. The ' +
    'app’s Home card "Finish joining" opens this step. Read-only (no audit line, nothing written); ' +
    'Cache-Control: no-store. Requires a member session.',
  tags: ['member-home'],
  responses: {
    200: { description: 'The next step, or null', content: jsonOf(MemberJoiningNextStepResponseSchema) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.7 — the member's own invite link ───────────────────────────────────────────────────────
const MemberInviteLinkRequestSchema = MemberInviteLinkRequest.openapi('MemberInviteLinkRequest');
const MemberInviteLinkResponseSchema = MemberInviteLinkResponse.openapi('MemberInviteLinkResponse');
registry.register('MemberInviteLinkRequest', MemberInviteLinkRequestSchema);
registry.register('MemberInviteLinkResponse', MemberInviteLinkResponseSchema);
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/invite-link',
  summary: 'The member’s own invite link, for a message they send from their own phone (Story 13.7)',
  description:
    'Answers the session member’s ONE invite link (an opaque code, created on first use, the same ever after), their own full ' +
    'registered name (null when it cannot be read) and the Pariwar’s names; or { invite: null } when there is no link to give ' +
    '(links are not switched on, the person has not joined, has left, was removed, or their death has been reported — the ' +
    'answer does not say which). Nothing about whom the member invites is sent or stored. Repeatable without an ' +
    'Idempotency-Key. Cache-Control: private, no-store. Requires a member session.',
  tags: ['member-invite'],
  request: { body: { content: jsonOf(MemberInviteLinkRequestSchema), required: true } },
  responses: {
    200: { description: 'The invite, or null', content: jsonOf(MemberInviteLinkResponseSchema) },
    400: errorResponse('Validation failed (the body must be an empty object)'),
    401: errorResponse('Authentication required'),
    429: errorResponse('Too many requests'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 3.8 — annual renewal surface (renewal-status read + renew intent/confirm) ────────────────
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/vyawastha-shulk/renewal-status',
  summary: 'Renewal — the canonical FR-12A vyawastha_shulk_status payload',
  description:
    'Returns the renewal/validity status Epic 4’s Validity Service (FR-12A) consumes: paid_through ' +
    '(Story 3.19: the membership year’s paid-through date — the end of the last membership year the ' +
    'member’s payments cover; not a receipt’s own valid_through), days_until_lapse (ceil-clamped days to the ' +
    'grace-end/lapse boundary: for a member in grace the end recorded when the grace started, or paid_through + 91d if later; 0 once ' +
    'lapsed; 91 for an active member past that boundary — due, not lapsed), in_renewal_grace (true iff the member’s state is ' +
    'active-in-grace), and grace_remaining_days. Story 3.17a: the day counts can be set while paid_through is null — a member who ' +
    'never paid can be in grace, or lapsed, where the Pariwar requires the fee. Computed live per request → within the ≤60s freshness invariant. Requires a ' +
    'member session.',
  tags: vyawasthaShulkTags,
  responses: {
    200: { description: 'Renewal/validity status', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkRenewalStatusResponse) },
    401: vyawasthaShulkAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/vyawastha-shulk/renew/intent',
  summary: 'Renewal — build the annual ₹ Vyawastha Shulk UPI Intent URL',
  description:
    'Identical to the signup intent (server-authoritative VPA + amount from config; `tr` idempotency ' +
    'nonce) but with a renewal `tn` grammar (renewal-shulk-{memberId}-{year}). Requires a member ' +
    'session. 503 when the trust VPA is unconfigured.',
  tags: vyawasthaShulkTags,
  responses: {
    200: { description: 'UPI Intent URL + tr', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkIntentResponse) },
    401: vyawasthaShulkAuth,
    503: errorResponse('The trust VPA is not configured (vyawastha_shulk.unconfigured)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member/vyawastha-shulk/renew/confirm',
  summary: 'Renewal — self-attest the UTR → persist the receipt + emit the renewal event',
  description:
    'Persists a vyawastha_shulk_receipts row (server-stamped valid_through = now + 1 calendar year — the ' +
    'payment’s own record; the member’s paid-through date is the membership year’s (Story 3.19), so an early ' +
    'renewal pays the next membership year; idempotent on ' +
    'the `tr`) and emits member.vyawastha_shulk_paid (kind: renewal) in the same scope-tx. A renewing ' +
    'member is already post-lock-in, so there is NO lock-in gate and renewal NEVER re-applies lock-in ' +
    '(the reducer routes active-in-grace/lapsed-unpaid → active, and is identity from active). 409 when ' +
    'the member is in a terminal/pre-active state (renewal requires a post-lock-in member). Requires a ' +
    'member session.',
  tags: vyawasthaShulkTags,
  request: { body: { content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkConfirmRequest), required: true } },
  responses: {
    200: { description: 'Receipt persisted + renewal event emitted', content: jsonOf(vyawasthaShulkComponents.VyawasthaShulkRenewalConfirmResponse) },
    400: errorResponse('Validation failed (bad UTR format)'),
    401: vyawasthaShulkAuth,
    409: errorResponse('Member not found / not in a renewable state'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.1 — the Helpdesk create-ticket primitive (tenant-scoped) ─────────
// The FIRST Epic-10 route: POST /api/v1/p/{pariwarId}/helpdesk/tickets. The member/operator/admin
// surfaces (10.2/10.3/10.4) add their own routes on this substrate.
const { CreateTicketRequest: CreateTicketRequestSchema, CreateTicketResponse: CreateTicketResponseSchema } =
  await import('../src/helpdesk/index.js');
const CreateTicketRequestComponent = CreateTicketRequestSchema.openapi('CreateTicketRequest');
const HelpdeskTicketComponent = CreateTicketResponseSchema.openapi('HelpdeskTicket');
const helpdeskPariwarParams = z.object({ pariwarId: z.string().uuid() });

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/helpdesk/tickets',
  summary: 'Create + route a helpdesk ticket (the Epic-10 primitive)',
  description:
    'Resolves member_scope_context from the subject, snapshots the in-force per-Pariwar routing-policy ' +
    'version, deterministically routes the ticket (category × scope → target role + scope + SLA budgets), ' +
    'persists the ticket + genesis event + projected state in one transaction, and audits the routing ' +
    'decision (withCompensatingAudit). Tenant-scoped; today only an authenticated admin/operator session ' +
    'may call this route (the FR-88 protected-surface write rate-limit applies) — the request shape also ' +
    'supports created_via: member_app for forward-compatibility with Story 10.2, which reuses this same ' +
    'schema for the member-authenticated route. Returns the created, routed ticket.',
  tags: ['helpdesk'],
  request: {
    params: helpdeskPariwarParams,
    body: { content: jsonOf(CreateTicketRequestComponent), required: true },
  },
  responses: {
    201: { description: 'Ticket created + routed', content: jsonOf(HelpdeskTicketComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized for this Pariwar'),
    404: errorResponse('Pariwar not found'),
    409: errorResponse('Acting operator has no display name configured (helpline_call only)'),
    429: errorResponse('Rate limit exceeded (FR-88 protected-surface write limit)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.2 — the member-facing Helpdesk surface (member-session-gated) ─────
// The member app's ticket-filing surface on the 10.1 substrate: a single-shot multipart create
// (Turnstile-gated) + ownership-scoped reads + the registry-driven category picker + signed-URL
// attachment access. `/api/v1/p/{pariwarId}/member/helpdesk/...`; the member JWT is the tenancy
// authority (the path pariwarId is validated against it).
const {
  MemberCreateTicketRequest: MemberCreateTicketRequestSchema,
  MemberTicketDetailResponse: MemberTicketDetailResponseSchema,
  MemberTicketListResponse: MemberTicketListResponseSchema,
  HelpdeskCategoryListResponse: HelpdeskCategoryListResponseSchema,
  HelpdeskAttachmentUrlResponse: HelpdeskAttachmentUrlResponseSchema,
} = await import('../src/helpdesk/index.js');
const MemberCreateTicketFieldsComponent = MemberCreateTicketRequestSchema.openapi('MemberCreateTicketFields');
const MemberTicketDetailComponent = MemberTicketDetailResponseSchema.openapi('MemberTicketDetail');
const MemberTicketListComponent = MemberTicketListResponseSchema.openapi('MemberTicketList');
const HelpdeskCategoryListComponent = HelpdeskCategoryListResponseSchema.openapi('HelpdeskCategoryList');
const HelpdeskAttachmentUrlComponent = HelpdeskAttachmentUrlResponseSchema.openapi('HelpdeskAttachmentUrl');

const helpdeskTicketParams = z.object({ pariwarId: z.string().uuid(), ticketId: z.string().uuid() });
const helpdeskAttachmentParams = z.object({
  pariwarId: z.string().uuid(),
  ticketId: z.string().uuid(),
  attachmentIndex: z.string(),
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/tickets',
  summary: 'File a helpdesk ticket from the member app (single-shot multipart)',
  description:
    'Member-session-gated + Turnstile-gated (FR-88) + Idempotency-Key-gated (review-hardening). ' +
    'Requires the `x-turnstile-token` and `Idempotency-Key` HEADERS (verified/claimed before the ' +
    'multipart body is parsed at all — never multipart fields). Accepts multipart/form-data: the ' +
    'non-file fields (category, sub_category, subject, body) plus up to 5 attachment files ' +
    '(JPEG/PNG/PDF, 10 MiB each, 25 MiB combined). Forces created_via=member_app and ' +
    'subject_member_id=the session member; reuses the 10.1 domain routing + genesis orchestration ' +
    'verbatim. Returns the created ticket detail (status + routing target + SLA + the read-only ' +
    'opening thread entry) — 201 on a fresh create, or 200 if the Idempotency-Key replays an ' +
    'already-completed create (the ORIGINAL ticket, never a duplicate).',
  tags: ['helpdesk'],
  request: {
    params: helpdeskPariwarParams,
    body: {
      content: { 'multipart/form-data': { schema: MemberCreateTicketFieldsComponent } },
      required: true,
    },
  },
  responses: {
    200: { description: 'Replayed — an identical create with this Idempotency-Key already succeeded', content: jsonOf(MemberTicketDetailComponent) },
    201: { description: 'Ticket created + routed', content: jsonOf(MemberTicketDetailComponent) },
    400: errorResponse('Request validation failed, or a required header is missing'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Turnstile verification failed'),
    409: errorResponse('Routing policy misconfigured / create conflict / a matching Idempotency-Key claim is still in progress'),
    413: errorResponse('An attachment (or the combined attachment set) exceeds the size limit'),
    415: errorResponse('Unsupported attachment media type'),
    429: errorResponse('Rate limit exceeded (FR-88 protected-surface write limit)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/tickets',
  summary: "The member's own helpdesk tickets (newest-first)",
  tags: ['helpdesk'],
  request: { params: helpdeskPariwarParams },
  responses: {
    200: { description: "The member's own tickets", content: jsonOf(MemberTicketListComponent) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/categories',
  summary: 'The in-force routing-policy category set (registry-driven)',
  tags: ['helpdesk'],
  request: { params: helpdeskPariwarParams },
  responses: {
    200: { description: 'Categories + subcategories from the in-force policy', content: jsonOf(HelpdeskCategoryListComponent) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Story 10.3 (AC5) — the OPERATOR (admin-session) category picker read. The same in-force
// routing-policy category set as the member categories route, adapted to the admin session and gated
// by the `helpdesk.create` permission (a caller who may file may read the category set). Reuses the
// HelpdeskCategoryList component.
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/helpdesk/categories',
  summary: 'The in-force routing-policy category set for the operator picker (registry-driven)',
  tags: ['helpdesk'],
  request: { params: helpdeskPariwarParams },
  responses: {
    200: { description: 'Categories + subcategories from the in-force policy', content: jsonOf(HelpdeskCategoryListComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.create) for this Pariwar'),
    404: errorResponse('Pariwar not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/tickets/{ticketId}',
  summary: "One of the member's own tickets (status + routing + SLA + read-only thread)",
  tags: ['helpdesk'],
  request: { params: helpdeskTicketParams },
  responses: {
    200: { description: 'The owned ticket detail', content: jsonOf(MemberTicketDetailComponent) },
    401: errorResponse('Authentication required'),
    404: errorResponse('Ticket not found (or not owned — no enumeration oracle)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/tickets/{ticketId}/attachments/{attachmentIndex}/url',
  summary: "A short-lived signed URL for one of the member's own attachments",
  tags: ['helpdesk'],
  request: { params: helpdeskAttachmentParams },
  responses: {
    200: { description: 'A short-lived signed read URL', content: jsonOf(HelpdeskAttachmentUrlComponent) },
    401: errorResponse('Authentication required'),
    404: errorResponse('Attachment not found (or not owned)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.4 — the admin responder console + the member reply-append (round-trip) ─────────────
// The responder surface (`/api/v1/p/{pariwarId}/helpdesk/...`, gated by the new `helpdesk.respond`
// permission): the paginated queue with derived SLA/severity, the admin ticket detail, and the
// pick-up / reply / resolve transitions. PLUS the member-side reply-append (member-session-gated) that
// closes AC3's member→staff round-trip.
const {
  HelpdeskQueueResponse: HelpdeskQueueResponseSchema,
  HelpdeskAdminTicketDetailResponse: HelpdeskAdminTicketDetailResponseSchema,
  HelpdeskReplyRequest: HelpdeskReplyRequestSchema,
} = await import('../src/helpdesk/index.js');
const HelpdeskQueueComponent = HelpdeskQueueResponseSchema.openapi('HelpdeskQueue');
const HelpdeskAdminTicketDetailComponent = HelpdeskAdminTicketDetailResponseSchema.openapi('HelpdeskAdminTicketDetail');
const HelpdeskReplyRequestComponent = HelpdeskReplyRequestSchema.openapi('HelpdeskReplyRequest');

const helpdeskQueueQuery = z.object({
  state: z
    .enum(['open', 'in_progress', 'awaiting_member', 'resolved', 'closed', 'reopened'])
    .optional()
    .openapi({ description: 'Filter by lifecycle state' }),
  routed_to_role: z.string().optional().openapi({ description: '"My queue" — filter by the routed-to role' }),
  limit: z.coerce.number().int().positive().optional().openapi({ description: 'Page size (clamped to [1,200], default 50)' }),
  offset: z.coerce.number().int().nonnegative().optional().openapi({ description: 'Page offset (default 0)' }),
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/helpdesk/queue',
  summary: 'The paginated responder queue (scope-respecting, with derived SLA + severity)',
  description:
    'Admin-session-gated + `helpdesk.respond` (pariwar-dimension). The Pariwar\'s tickets newest-first, ' +
    'filterable by lifecycle state + routed-to role ("my queue"), paginated (clampLimit-bounded). Each ' +
    'row carries the two derived SLA timers (running/breached/ms_remaining), the derived severity ' +
    '(breached ≻ due_soon ≻ on_track), and the cross-link ref presence.',
  tags: ['helpdesk'],
  request: { params: helpdeskPariwarParams, query: helpdeskQueueQuery },
  responses: {
    200: { description: 'The paginated responder queue', content: jsonOf(HelpdeskQueueComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.respond) for this Pariwar'),
    404: errorResponse('Pariwar not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/helpdesk/tickets/{ticketId}',
  summary: 'The admin ticket detail (full row + thread + SLA/severity + cross-links)',
  tags: ['helpdesk'],
  request: { params: helpdeskTicketParams },
  responses: {
    200: { description: 'The ticket detail', content: jsonOf(HelpdeskAdminTicketDetailComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.respond) for this Pariwar'),
    404: errorResponse('Ticket not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/helpdesk/tickets/{ticketId}/pick-up',
  summary: 'Pick up a ticket (open/reopened → in_progress)',
  tags: ['helpdesk'],
  request: { params: helpdeskTicketParams },
  responses: {
    200: { description: 'The updated ticket detail', content: jsonOf(HelpdeskAdminTicketDetailComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.respond) for this Pariwar'),
    404: errorResponse('Ticket not found'),
    409: errorResponse('Illegal transition for the ticket\'s current state'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/helpdesk/tickets/{ticketId}/reply',
  summary: 'Reply asking the member for info (→ awaiting_member; notifies the member)',
  tags: ['helpdesk'],
  request: {
    params: helpdeskTicketParams,
    body: { content: jsonOf(HelpdeskReplyRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated ticket detail', content: jsonOf(HelpdeskAdminTicketDetailComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.respond) for this Pariwar'),
    404: errorResponse('Ticket not found'),
    409: errorResponse('Illegal transition for the ticket\'s current state'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/helpdesk/tickets/{ticketId}/resolve',
  summary: 'Resolve a ticket with a closing message (→ resolved; notifies the member)',
  tags: ['helpdesk'],
  request: {
    params: helpdeskTicketParams,
    body: { content: jsonOf(HelpdeskReplyRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated ticket detail', content: jsonOf(HelpdeskAdminTicketDetailComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.respond) for this Pariwar'),
    404: errorResponse('Ticket not found'),
    409: errorResponse('Illegal transition for the ticket\'s current state'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member/helpdesk/tickets/{ticketId}/reply',
  summary: 'Member replies to their own ticket (awaiting_member → in_progress)',
  description:
    'Member-session-gated (the ticket owner acting on their own ticket — no admin RBAC). Appends a ' +
    'helpdesk.member_replied event carrying the member\'s message and returns the updated member ticket ' +
    'detail. The reply surfaces in the responder thread and returns the ticket to the active queue.',
  tags: ['helpdesk'],
  request: {
    params: helpdeskTicketParams,
    body: { content: jsonOf(HelpdeskReplyRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated member ticket detail', content: jsonOf(MemberTicketDetailComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    404: errorResponse('Ticket not found (or not owned — no enumeration oracle)'),
    409: errorResponse('Illegal transition (the ticket is not awaiting a member reply)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.5 — the News/Blog admin surface + the public read (FR-51) ─────────
// Admin routes are `news.manage`-gated at `dimension: 'pariwar'` (403 on a missing/inert grant);
// the public list/detail is UNAUTHENTICATED (FR-74 public matrix). The status transitions guard
// legality (409) + author≠reviewer identity (403) + the bilingual requirement (422).
const {
  CreateDraftRequest: NewsCreateDraftRequest,
  UpdateDraftRequest: NewsUpdateDraftRequest,
  SubmitRequest: NewsSubmitRequest,
  ApproveRequest: NewsApproveRequest,
  ScheduleRequest: NewsScheduleRequest,
  PublishRequest: NewsPublishRequest,
  NewsPostResponse: NewsPostResponseSchema,
  NewsPostListResponse: NewsPostListResponseSchema,
} = await import('../src/news-blog/index.js');

const NewsCreateDraftRequestComponent = NewsCreateDraftRequest.openapi('NewsCreateDraftRequest');
const NewsUpdateDraftRequestComponent = NewsUpdateDraftRequest.openapi('NewsUpdateDraftRequest');
const NewsSubmitRequestComponent = NewsSubmitRequest.openapi('NewsSubmitRequest');
const NewsApproveRequestComponent = NewsApproveRequest.openapi('NewsApproveRequest');
const NewsScheduleRequestComponent = NewsScheduleRequest.openapi('NewsScheduleRequest');
const NewsPublishRequestComponent = NewsPublishRequest.openapi('NewsPublishRequest');
const NewsPostComponent = NewsPostResponseSchema.openapi('NewsPost');
const NewsPostListComponent = NewsPostListResponseSchema.openapi('NewsPostList');

const newsPariwarParams = z.object({ pariwarId: z.string().uuid() });
const newsPostParams = z.object({ pariwarId: z.string().uuid(), postId: z.string().uuid() });
const newsForbidden = errorResponse('Not authorized (news.manage) for this Pariwar');

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/news',
  summary: 'List the Pariwar\'s News/Blog posts (newest-first, paginated, status-filterable)',
  tags: ['news'],
  request: { params: newsPariwarParams },
  responses: {
    200: { description: 'The paginated post list', content: jsonOf(NewsPostListComponent) },
    401: errorResponse('Authentication required'),
    403: newsForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/news',
  summary: 'Create a News/Blog draft',
  tags: ['news'],
  request: {
    params: newsPariwarParams,
    body: { content: jsonOf(NewsCreateDraftRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The created draft', content: jsonOf(NewsPostComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: newsForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/news/{postId}',
  summary: 'Read a single News/Blog post (admin)',
  tags: ['news'],
  request: { params: newsPostParams },
  responses: {
    200: { description: 'The post', content: jsonOf(NewsPostComponent) },
    401: errorResponse('Authentication required'),
    403: newsForbidden,
    404: errorResponse('Post not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/p/{pariwarId}/news/{postId}',
  summary: 'Edit a draft (draft-only; edit-locked once submitted)',
  tags: ['news'],
  request: {
    params: newsPostParams,
    body: { content: jsonOf(NewsUpdateDraftRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated draft', content: jsonOf(NewsPostComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: newsForbidden,
    404: errorResponse('Post not found'),
    409: errorResponse('The post is not a draft (edit-locked)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/news/{postId}/submit',
  summary: 'Submit a draft for review (draft → submitted; reviewer_id ≠ author)',
  tags: ['news'],
  request: {
    params: newsPostParams,
    body: { content: jsonOf(NewsSubmitRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The submitted post', content: jsonOf(NewsPostComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized, or reviewer_id == author (author ≠ reviewer)'),
    404: errorResponse('Post not found'),
    409: errorResponse('Illegal transition for the post\'s current state'),
    422: errorResponse('Missing Hindi copy for a public/members-all post'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/news/{postId}/approve',
  summary: 'Approve a submitted post + record the non-author tone-review sign-off (submitted → approved)',
  tags: ['news'],
  request: {
    params: newsPostParams,
    body: { content: jsonOf(NewsApproveRequestComponent), required: false },
  },
  responses: {
    200: { description: 'The approved post', content: jsonOf(NewsPostComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized, or the approver is the author (author ≠ approver)'),
    404: errorResponse('Post not found'),
    409: errorResponse('Illegal transition, or the tone-review gate denied'),
    422: errorResponse('Missing Hindi copy for a public/members-all post'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/news/{postId}/schedule',
  summary: 'Schedule an approved post for publish (approved → scheduled)',
  tags: ['news'],
  request: {
    params: newsPostParams,
    body: { content: jsonOf(NewsScheduleRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The scheduled post', content: jsonOf(NewsPostComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: newsForbidden,
    404: errorResponse('Post not found'),
    409: errorResponse('Illegal transition for the post\'s current state'),
    503: errorResponse(
      'Nobody knows whether the change was saved: the answer to the commit was lost and the database ' +
        'could not be asked (news.outcome_unknown). Read the post before trying again',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/news/{postId}/publish',
  summary: 'Publish an approved post immediately (approved → published) + fan out to the audience',
  tags: ['news'],
  request: {
    params: newsPostParams,
    body: { content: jsonOf(NewsPublishRequestComponent), required: false },
  },
  responses: {
    200: { description: 'The published post', content: jsonOf(NewsPostComponent) },
    401: errorResponse('Authentication required'),
    403: newsForbidden,
    404: errorResponse('Post not found'),
    409: errorResponse('Illegal transition for the post\'s current state'),
    503: errorResponse(
      'Nobody knows whether the change was saved: the answer to the commit was lost and the database ' +
        'could not be asked (news.outcome_unknown). Read the post before trying again',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// NOTE: the PUBLIC blog read (list + detail) is served by apps/public (Astro, unauthenticated) via
// the `getDb`/`withPublicScope` RLS-scoped read pattern (Story 2.5) — NOT an apps/api route — so it is
// deliberately NOT registered on this apps/api OpenAPI surface. The `PublicPostResponse` /
// `PublicPostListResponse` contract DTOs still exist (apps/public types its render against them).

// ── Story 10.6 — the bulk-operations `[PRIMITIVE]` transport contracts (FR-49) ─────────────────
// Register components/schemas only (no paths): this story ships NO apps/api route at all (the
// Scope Boundary — a bigger deviation from the 10.1 precedent than Story 1.7/1.8, which registered
// components ahead of their own Story 1.9+ routes). A future consuming surface (10.10/10.12/the
// notification family) registers its own `path` against these DTOs when it lands.
const { BulkExecuteRequest, BulkPreviewResponse, BulkResultResponse } = await import(
  '../src/bulk-operations/index.js'
);
registry.register('BulkExecuteRequest', BulkExecuteRequest.openapi('BulkExecuteRequest'));
registry.register('BulkPreviewResponse', BulkPreviewResponse.openapi('BulkPreviewResponse'));
registry.register('BulkResultResponse', BulkResultResponse.openapi('BulkResultResponse'));

// ── Story 10.7 — reports-&-exports library (TENANT-SCOPED admin surface; apps/api serves these) ──────
// The request/poll-status/list DTOs register as components + FOUR real `paths`: request (enqueue), list
// (the actor's own export history — review finding, closes the console's page-refresh gap), poll status,
// and the one-time authenticated download (which streams text/csv | application/json — NO response
// schema, the artifact bytes are streamed, never JSON-embedded; the 3.11 R1 rule).
const { ReportRequest, ReportRequestResponse, ReportStatusResponse, ReportExportListResponse } =
  await import('../src/reports/index.js');
const ReportRequestComponent = ReportRequest.openapi('ReportRequest');
const ReportRequestResponseComponent = ReportRequestResponse.openapi('ReportRequestResponse');
const ReportStatusResponseComponent = ReportStatusResponse.openapi('ReportStatusResponse');
const ReportExportListResponseComponent = ReportExportListResponse.openapi('ReportExportListResponse');
registry.register('ReportRequest', ReportRequestComponent);
registry.register('ReportRequestResponse', ReportRequestResponseComponent);
registry.register('ReportStatusResponse', ReportStatusResponseComponent);
registry.register('ReportExportListResponse', ReportExportListResponseComponent);

const reportsTags = ['reports'];
const reportsPariwarParams = z.object({ pariwarId: z.string().uuid() });
const reportsExportParams = z.object({ pariwarId: z.string().uuid(), id: z.string().uuid() });

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/admin/reports',
  summary: 'Request a report export (scope-respecting, PII-masked; enqueues an async build)',
  description:
    'Authorizes the actor against the report template\'s own permission key at their resolved scope, ' +
    'inserts a pending report_exports row (idempotent per (actor, report_type, params_hash)), and ' +
    'enqueues a REPORT_EXPORT_BUILD job. The build runs off the request path; poll GET :id for status. ' +
    'Requires the template\'s permission key at the actor\'s scope (e.g. member.export_roster).',
  tags: reportsTags,
  request: {
    params: reportsPariwarParams,
    body: { content: { 'application/json': { schema: ReportRequestComponent } }, required: true },
  },
  responses: {
    200: { description: 'Report export requested', content: { 'application/json': { schema: ReportRequestResponseComponent } } },
    400: errorResponse('Request validation failed / unknown report type'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — the report\'s permission key at this scope is required'),
    503: errorResponse('Report could not be queued — please try again'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/reports',
  summary: 'List the actor\'s own report exports (newest-first, bounded)',
  description:
    'Returns the requestor\'s OWN report_exports rows only (actor-scoped, not tenant-wide), newest-' +
    'first. Backs the admin console\'s export list so a page refresh does not lose knowledge of ' +
    'in-flight/ready exports.',
  tags: reportsTags,
  request: { params: reportsPariwarParams },
  responses: {
    200: { description: 'The actor\'s report exports', content: { 'application/json': { schema: ReportExportListResponseComponent } } },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/reports/{id}',
  summary: 'Poll a report export\'s status (pending → ready|failed)',
  description:
    'Returns the export\'s lifecycle metadata (status + timestamps + row count + a NON-PII failure ' +
    'code). NO artifact field — the bytes are streamed by the download route. 404 when not the ' +
    'requestor\'s export.',
  tags: reportsTags,
  request: { params: reportsExportParams },
  responses: {
    200: { description: 'Report export status', content: { 'application/json': { schema: ReportStatusResponseComponent } } },
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden'),
    404: errorResponse('Report export not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/reports/{id}/download',
  summary: 'Download a ready report export (one-time, 24h, authenticated stream)',
  description:
    'Streams the envelope-decrypted artifact as text/csv or application/json (the format is the ' +
    'export\'s own). One-time: guards in order owned → not-consumed (410) → not-expired-status (410) → ' +
    'failed (409 `reports.build_failed`) → ready (409 `reports.not_ready`) → not-expired-window (410); ' +
    'consumed_at is stamped before streaming (a concurrent double-download loses → 410). The two 409 ' +
    'cases carry DISTINCT error codes so a client can tell a permanent build failure from a transient ' +
    'still-building state. NO response schema — the artifact bytes are streamed, never JSON-embedded ' +
    '(the R1 rule).',
  tags: reportsTags,
  request: { params: reportsExportParams },
  responses: {
    200: { description: 'The report artifact (text/csv | application/json)' },
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden'),
    404: errorResponse('Report export not found'),
    409: errorResponse('Report export is not ready (reports.not_ready) or failed to generate (reports.build_failed)'),
    410: errorResponse('Report export already downloaded or expired'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.8 — feature flags (FR-58C; the GLOBAL catalog + the TENANT-SCOPED override surface) ─────
// Three real `paths`: the global catalog read, the per-Pariwar effective-inventory read (each entry
// carrying global-vs-override provenance), and the FLIP write. Both reads return the COMPLETE flag set
// for the scope — there is no filter parameter and no `hidden` field anywhere in these DTOs, which is
// how prd.md:892's "no secret flags" is expressed at the transport layer.
const {
  FeatureFlagInventoryResponse,
  FeatureFlagVersionsResponse,
  FeatureFlagFlipRequest,
  FeatureFlagFlipResponse,
} = await import('../src/feature-flags/index.js');
const FeatureFlagInventoryResponseComponent = FeatureFlagInventoryResponse.openapi('FeatureFlagInventoryResponse');
const FeatureFlagVersionsResponseComponent = FeatureFlagVersionsResponse.openapi('FeatureFlagVersionsResponse');
const FeatureFlagFlipRequestComponent = FeatureFlagFlipRequest.openapi('FeatureFlagFlipRequest');
const FeatureFlagFlipResponseComponent = FeatureFlagFlipResponse.openapi('FeatureFlagFlipResponse');
registry.register('FeatureFlagInventoryResponse', FeatureFlagInventoryResponseComponent);
registry.register('FeatureFlagVersionsResponse', FeatureFlagVersionsResponseComponent);
registry.register('FeatureFlagFlipRequest', FeatureFlagFlipRequestComponent);
registry.register('FeatureFlagFlipResponse', FeatureFlagFlipResponseComponent);

const featureFlagTags = ['feature-flags'];
const featureFlagPariwarParams = z.object({ pariwarId: z.string().uuid() });
const featureFlagKeyParams = z.object({ pariwarId: z.string().uuid(), flagKey: z.string() });
const featureFlagGlobalKeyParams = z.object({ flagKey: z.string() });

registry.registerPath({
  method: 'get',
  path: '/api/v1/global/feature-flags',
  summary: 'The cross-tenant feature-flag catalog (complete; no secret flags) — pariwar_admin+ or super_admin',
  description:
    'Returns EVERY registered flag resolved against the CROSS-TENANT tier — the global row if one is ' +
    'in force, else the code default. The listing is registry-driven, not row-driven, so a flag that ' +
    'has never been flipped still appears. Requires feature_flag.view, satisfied by holding it in ANY ' +
    'of the actor\'s own Pariwars (pariwar_admin+) or by a global grant (super_admin) — the catalog\'s ' +
    'data does not vary by tenant, so this is prd.md:892\'s "visible to Pariwar Admin role and above" ' +
    'read literally. GET /api/v1/p/{pariwarId}/feature-flags additionally shows each flag\'s effective ' +
    'resolution for one specific tenant, including any governing global row.',
  tags: featureFlagTags,
  responses: {
    200: { description: 'The complete global flag catalog', content: { 'application/json': { schema: FeatureFlagInventoryResponseComponent } } },
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — feature_flag.view is required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/global/feature-flags/{flagKey}/versions',
  summary: 'Flip a feature flag GLOBALLY (creates a new cross-tenant immutable version) — super_admin only',
  description:
    'Publishes the next version row for this flag with `pariwar_id: null` — the cross-tenant tier that ' +
    'governs every Pariwar without its own override at once. Strictly higher-privilege than the ' +
    'catalog read (Decision 7\'s read/write key split), so this is super_admin-only regardless of who ' +
    'can view the catalog. Same immutability, rationale, and 409-on-race semantics as the per-Pariwar ' +
    'flip. Send an optional `Idempotency-Key` header to make a retried flip safe. NOTE: ' +
    '`effective_from` may not be in the future — scheduled flips are not supported.',
  tags: featureFlagTags,
  request: {
    params: featureFlagGlobalKeyParams,
    body: { content: { 'application/json': { schema: FeatureFlagFlipRequestComponent } }, required: true },
  },
  responses: {
    200: { description: 'The new GLOBAL flag version', content: { 'application/json': { schema: FeatureFlagFlipResponseComponent } } },
    400: errorResponse('Request validation failed / malformed cohort definition / invalid dead_by / a staged state (canary|rollout) with no cohort clause / a future effective_from (scheduled flips are not supported)'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — feature_flag.flip at dimension: global is required (super_admin only)'),
    404: errorResponse('Unknown feature flag key'),
    409: errorResponse('A concurrent flip won the race; OR an illegal state transition under the staged-rollout ladder (off → canary → rollout → full, rollback from any serving state); OR a flag key not admitted to the capability bar; OR the acting admin has no display_name recorded; OR a flip with this Idempotency-Key is already in progress'),
    503: errorResponse('The governance capability bar (governance_boundary.yaml) is unavailable or invalid on this deploy — no flip can be published until it is fixed'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/feature-flags',
  summary: 'This Pariwar\'s effective feature flags (complete, with global-vs-override provenance)',
  description:
    'Returns EVERY registered flag resolved for this tenant: its own override if one is in force, else ' +
    'the global row, else the code default — with `source` naming which tier answered. Requires ' +
    'feature_flag.view at the pariwar dimension.',
  tags: featureFlagTags,
  request: { params: featureFlagPariwarParams },
  responses: {
    200: { description: 'The complete effective flag inventory for this Pariwar', content: { 'application/json': { schema: FeatureFlagInventoryResponseComponent } } },
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — feature_flag.view is required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/feature-flags/{flagKey}/versions',
  summary: 'A flag\'s version history (newest first)',
  description:
    'The persisted immutable version rows governing this flag for this tenant (its own overrides plus ' +
    'the global rows). Version 1 is never listed — it is the code default, not a row. Requires ' +
    'feature_flag.view.',
  tags: featureFlagTags,
  request: { params: featureFlagKeyParams },
  responses: {
    200: { description: 'The flag\'s version history', content: { 'application/json': { schema: FeatureFlagVersionsResponseComponent } } },
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — feature_flag.view is required'),
    404: errorResponse('Unknown flag key'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/feature-flags/{flagKey}/versions',
  summary: 'Flip a feature flag for this Pariwar (creates a new immutable version)',
  description:
    'Publishes the next version row for this flag in this tenant\'s scope. Prior rows are NEVER ' +
    'mutated (only their superseded_by_version forward-pointer), so historical flag states stay ' +
    'queryable for replay. `rationale` is REQUIRED and non-empty — FR-58C requires every flag change ' +
    'be audit-logged with actor + rationale, and a §1.5 hash-chain audit line is written on every ' +
    'flip. A concurrent double-flip loses the unique-constraint race and gets 409. Requires ' +
    'feature_flag.flip (narrower than feature_flag.view by design). A flag whose registry entry carries ' +
    '`flipAuthority: super_admin` (today `joining_fee_required`, Story 3.17 — Decision 2026-11-28-526; and `field_worker_people_list`, Story 13.3b — Decision 2026-12-08-564 Q3 A) may be ' +
    'flipped per Pariwar ONLY by a Super Admin (the same check as the global flip): a Pariwar Admin holding ' +
    'feature_flag.flip is refused 403 `feature_flag.super_admin_only` and nothing is written; every other flag is unchanged. ' +
    'Send an optional ' +
    '`Idempotency-Key` header to make a retried flip safe: a replay with the same key returns the ' +
    'original response instead of creating a second identical version. NOTE: `effective_from` may ' +
    'not be in the future — a flip takes effect immediately and scheduled flips are not supported.',
  tags: featureFlagTags,
  request: {
    params: featureFlagKeyParams,
    body: { content: { 'application/json': { schema: FeatureFlagFlipRequestComponent } }, required: true },
  },
  responses: {
    200: { description: 'The new flag version', content: { 'application/json': { schema: FeatureFlagFlipResponseComponent } } },
    400: errorResponse('Request validation failed / malformed cohort definition / invalid dead_by / a staged state (canary|rollout) with no cohort clause / a future effective_from (scheduled flips are not supported)'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Forbidden — feature_flag.flip is required; OR the flag carries flipAuthority super_admin (joining_fee_required, field_worker_people_list) and the actor is not a Super Admin (feature_flag.super_admin_only)'),
    404: errorResponse('Unknown feature flag key'),
    409: errorResponse('A concurrent flip won the race; OR an illegal state transition under the staged-rollout ladder (off → canary → rollout → full, rollback from any serving state); OR a flag key not admitted to the capability bar; OR the acting admin has no display_name recorded; OR a flip with this Idempotency-Key is already in progress'),
    503: errorResponse('The governance capability bar (governance_boundary.yaml) is unavailable or invalid on this deploy — no flip can be published until it is fixed'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.9 — banners/popups (FR-58B; the admin authoring surface + the MEMBER surface) ──────
// Six admin routes are `banner.manage`-gated at `dimension: 'pariwar'` (403 on a missing/inert
// grant). The two MEMBER routes carry NO RBAC key at all — they are member-session-gated, the member
// JWT is the tenancy authority, and a `:pariwarId` mismatch is a 404 (never a 403, which would leak
// that the resource exists). Visibility is a pure READ-TIME window: there is no scheduler and no
// activation/expiry transition, so no route "activates" or "archives" a banner.
const {
  CreateBannerRequest,
  UpdateBannerRequest,
  PublishBannerRequest,
  RetractBannerRequest,
  DismissBannerRequest,
  BannerResponse,
  BannerListResponse,
  MemberBannerListResponse,
  DismissBannerResponse,
} = await import('../src/banners/index.js');

const CreateBannerRequestComponent = CreateBannerRequest.openapi('CreateBannerRequest');
const UpdateBannerRequestComponent = UpdateBannerRequest.openapi('UpdateBannerRequest');
const PublishBannerRequestComponent = PublishBannerRequest.openapi('PublishBannerRequest');
const RetractBannerRequestComponent = RetractBannerRequest.openapi('RetractBannerRequest');
const DismissBannerRequestComponent = DismissBannerRequest.openapi('DismissBannerRequest');
const BannerComponent = BannerResponse.openapi('Banner');
const BannerListComponent = BannerListResponse.openapi('BannerList');
const MemberBannerListComponent = MemberBannerListResponse.openapi('MemberBannerList');
const DismissBannerResponseComponent = DismissBannerResponse.openapi('DismissBannerResponse');

const bannerPariwarParams = z.object({ pariwarId: z.string().uuid() });
const bannerIdParams = z.object({ pariwarId: z.string().uuid(), bannerId: z.string().uuid() });
const bannerForbidden = errorResponse('Not authorized (banner.manage) for this Pariwar');
const bannerTags = ['banners'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/banners',
  summary: 'List the Pariwar\'s banners (newest-first, paginated, derived-display-state filterable)',
  description:
    'The `display_state` filter is a DERIVED state (draft | scheduled | live | expired | retracted) ' +
    'computed from the stored status plus the valid_from/valid_until window against the server\'s ' +
    'clock — it is never a stored column. `valid_from` is inclusive and `valid_until` exclusive.',
  tags: bannerTags,
  request: { params: bannerPariwarParams },
  responses: {
    200: { description: 'The paginated banner list', content: jsonOf(BannerListComponent) },
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/banners',
  summary: 'Create a banner draft',
  description:
    'Copy may be incomplete on a draft; all four copy fields become mandatory at publish. A popup ' +
    'MUST be dismissible (422 otherwise — enforced again by a DB CHECK), and the window must be ' +
    'non-empty (422 otherwise — likewise). A non-dismissible `banner` IS permitted.',
  tags: bannerTags,
  request: {
    params: bannerPariwarParams,
    body: { content: jsonOf(CreateBannerRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The created draft', content: jsonOf(BannerComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
    422: errorResponse('An undismissable popup, or a window whose valid_until is not after valid_from'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/banners/{bannerId}',
  summary: 'Read a single banner (admin)',
  tags: bannerTags,
  request: { params: bannerIdParams },
  responses: {
    200: { description: 'The banner', content: jsonOf(BannerComponent) },
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
    404: errorResponse('Banner not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/p/{pariwarId}/banners/{bannerId}',
  summary: 'Edit a banner (one unified edit; the server content hash decides whether a re-review is required)',
  description:
    'The server recomputes a content hash over the four member-visible copy fields. If the hash is ' +
    'UNCHANGED (e.g. extending valid_until, flipping display_once_per_member) the edit applies with ' +
    'no re-review and no revision bump, and every existing member dismissal stands. If the hash ' +
    'CHANGED on a PUBLISHED banner, a fresh NON-AUTHOR tone-review sign-off is required (409 ' +
    'otherwise), `revision` is bumped, and every prior dismissal stops suppressing — so the banner ' +
    're-appears for members who had dismissed the earlier copy. On a draft, copy edits are free. A ' +
    'retracted banner is terminal and rejects every edit (409).',
  tags: bannerTags,
  request: {
    params: bannerIdParams,
    body: { content: jsonOf(UpdateBannerRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated banner', content: jsonOf(BannerComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
    404: errorResponse('Banner not found'),
    409: errorResponse('The banner is retracted (terminal); OR a copy revision on a published banner without a fresh non-author tone-review sign-off; OR the banner\'s status changed concurrently before this edit could be applied'),
    422: errorResponse('The merged row would be an undismissable popup, an empty window, or a published banner missing a required copy field'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/banners/{bannerId}/publish',
  summary: 'Publish a banner draft (draft → published)',
  description:
    'Publishing does NOT make the banner visible by itself — visibility is the read-time window. A ' +
    'published banner whose valid_from is in the future reads as `scheduled` and becomes visible ' +
    'when the clock passes it, with nothing running. Requires all four copy fields (422 otherwise) ' +
    'and a NON-AUTHOR tone-review sign-off: the publishing actor becomes the reviewer, so the ' +
    'banner\'s own author cannot publish it (409).',
  tags: bannerTags,
  request: {
    params: bannerIdParams,
    body: { content: jsonOf(PublishBannerRequestComponent), required: false },
  },
  responses: {
    200: { description: 'The published banner', content: jsonOf(BannerComponent) },
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
    404: errorResponse('Banner not found'),
    409: errorResponse('Illegal transition for the banner\'s current status; OR the tone-review gate denied (author is the publisher / no sign-off); OR the banner\'s status changed concurrently before publish could be applied'),
    422: errorResponse('A copy field (title, body, title_hi, body_hi) is missing — Hindi and English are both required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/banners/{bannerId}/retract',
  summary: 'Retract a banner (draft → retracted as a discard, or published → retracted to pull it down)',
  description: 'Terminal — a retracted banner is never member-visible again regardless of its window, and there is no un-retract.',
  tags: bannerTags,
  request: {
    params: bannerIdParams,
    body: { content: jsonOf(RetractBannerRequestComponent), required: false },
  },
  responses: {
    200: { description: 'The retracted banner', content: jsonOf(BannerComponent) },
    401: errorResponse('Authentication required'),
    403: bannerForbidden,
    404: errorResponse('Banner not found'),
    409: errorResponse('Illegal transition for the banner\'s current status; OR the banner\'s status changed concurrently before retract could be applied'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/banners',
  summary: 'The member\'s currently visible banner + popup (RESOLVED server-side)',
  description:
    'Returns AT MOST ONE banner and AT MOST ONE popup. Both may be present at once — the two ' +
    'display modes are independent lanes, so a popup never suppresses the strip. When several ' +
    'banners of one mode are simultaneously visible, the winner is chosen by a total, replayable ' +
    'order: severity (critical > warning > info), then valid_from descending, then banner_id ' +
    'ascending. Resolution happens on the server so every client agrees. Member-session-gated (no ' +
    'RBAC key); a `pariwarId` that does not match the member\'s own JWT is a 404, not a 403.',
  tags: bannerTags,
  request: { params: bannerPariwarParams },
  responses: {
    200: { description: 'The resolved banner/popup pair (either or both may be null)', content: jsonOf(MemberBannerListComponent) },
    401: errorResponse('Authentication required (member session)'),
    404: errorResponse('The pariwarId does not match the member session'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member/banners/{bannerId}/dismiss',
  summary: 'Record the member\'s acknowledgement of a banner (dismissed, or an automatic display-once `shown`)',
  description:
    'Persists server-side so a reinstall or a second device cannot resurrect a dismissed banner. ' +
    'The acted-on revision is read from the banner row, never client-supplied. IDEMPOTENT: a ' +
    'replayed dismiss is a clean no-op returning success, and the recorded revision only ever ' +
    'advances, so a stale replay cannot un-suppress a banner. A later copy revision re-surfaces the ' +
    'banner for members who had dismissed the earlier one.',
  tags: bannerTags,
  request: {
    params: bannerIdParams,
    body: { content: jsonOf(DismissBannerRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The recorded acknowledgement', content: jsonOf(DismissBannerResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required (member session)'),
    404: errorResponse('The pariwarId does not match the member session, or no such banner in this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.15 — surveys/polls (FR-58; the admin authoring + results surface + the MEMBER surface) ─
// The admin routes are gated at `dimension: 'pariwar'` on `survey.manage` (writing) or `survey.approve` (a trustee's acts, Story 7.22: who may ACT is a
// `trustee_panel` grant at that Pariwar, 403 `survey.not_trustee` without it). The three MEMBER routes carry NO RBAC key at all — they are member-session-gated, the member
// JWT is the tenancy authority, and a `:pariwarId` mismatch is a 404 (never a 403, which would leak
// that the resource exists). The response window is a pure READ-TIME window: there is no scheduler
// and no open/expiry transition, so no route "opens" or "expires" a survey.
//
// ⚠ A SURVEY IS ADVISORY AND HAS NO GOVERNANCE EFFECT. `response_threshold` is FR-58's "optional
// quorum threshold" RENAMED, and it gates NOTHING — it feeds one informational boolean on the
// aggregate. It is deliberately absent from the member DTO entirely.
// ⛔ No route here joins a response to a member: the aggregate returns counts, and the free-text read
// returns `{answer_text, submitted_at}` with no id and no ordinal.
const {
  CreateSurveyRequest,
  UpdateSurveyRequest,
  CloseSurveyRequest,
  ApproveSurveyRequest,
  SendBackSurveyRequest,
  StopSurveyRequest,
  EnterSurveyDecisionRequest,
  SubmitSurveyResponseRequest,
  SurveyResponse: SurveyResponseDto,
  SurveyDetailResponse,
  SurveyListResponse,
  SurveysWaitingResponse,
  MemberSurveyResponse,
  MemberSurveyListResponse,
  SubmitSurveyResponseResult,
  SurveyAggregateResponse,
  SurveyFreeTextListResponse,
} = await import('../src/surveys/index.js');

const CreateSurveyRequestComponent = CreateSurveyRequest.openapi('CreateSurveyRequest');
const UpdateSurveyRequestComponent = UpdateSurveyRequest.openapi('UpdateSurveyRequest');
const CloseSurveyRequestComponent = CloseSurveyRequest.openapi('CloseSurveyRequest');
const SubmitSurveyResponseRequestComponent = SubmitSurveyResponseRequest.openapi('SubmitSurveyResponseRequest');
const SurveyComponent = SurveyResponseDto.openapi('Survey');
const ApproveSurveyRequestComponent = ApproveSurveyRequest.openapi('ApproveSurveyRequest');
const SendBackSurveyRequestComponent = SendBackSurveyRequest.openapi('SendBackSurveyRequest');
const StopSurveyRequestComponent = StopSurveyRequest.openapi('StopSurveyRequest');
const EnterSurveyDecisionRequestComponent = EnterSurveyDecisionRequest.openapi('EnterSurveyDecisionRequest');
const SurveyDetailComponent = SurveyDetailResponse.openapi('SurveyDetail');
const SurveysWaitingComponent = SurveysWaitingResponse.openapi('SurveysWaiting');
const MemberSurveyComponent = MemberSurveyResponse.openapi('MemberSurvey');
const SurveyListComponent = SurveyListResponse.openapi('SurveyList');
const MemberSurveyListComponent = MemberSurveyListResponse.openapi('MemberSurveyList');
const SubmitSurveyResponseResultComponent = SubmitSurveyResponseResult.openapi('SubmitSurveyResponseResult');
const SurveyAggregateComponent = SurveyAggregateResponse.openapi('SurveyAggregate');
const SurveyFreeTextListComponent = SurveyFreeTextListResponse.openapi('SurveyFreeTextList');

const surveyPariwarParams = z.object({ pariwarId: z.string().uuid() });
const surveyIdParams = z.object({ pariwarId: z.string().uuid(), surveyId: z.string().uuid() });
const surveyDecisionParams = surveyIdParams.extend({ decisionId: z.string().uuid() });
const surveyForbidden = errorResponse('Not authorized (survey.manage) for this Pariwar');
const surveyReadForbidden = errorResponse('Not authorized (survey.manage or survey.approve) for this Pariwar');
const surveyTrusteeForbidden = errorResponse('Not authorized (survey.approve) for this Pariwar, or not a trustee of it (survey.not_trustee)');
// The member survey list is a collection GET, so it declares a BOUNDED `limit` — the Story 1.14 AC-3
// forced-pagination invariant (FR-91). `surveys` grows with tenant data, which is exactly the
// unbounded-read hazard that invariant exists to prevent.
// [Review][Patch] — code review of 10-15-survey-poll (2026-08-17): `offset` added — this emitter
// hand-declares its own copy of every route's query shape rather than importing the route's actual
// Zod schema (`apps/api/.../member-routes.ts`'s `MemberListQuery`), so a review-pass fix that added
// `offset` support there (closing the "member list was unpaginated past 50 items" gap) did NOT
// automatically reach this file — the two can silently drift, and just did. Kept in sync by hand.
const memberSurveyListQuery = z.object({
  limit: z.number().int().min(1).max(200).optional(),
  offset: z.number().int().min(0).optional(),
});
const surveyTags = ['surveys'];

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/surveys',
  summary: 'List the Pariwar\'s surveys (newest-first, paginated, derived-display-state filterable)',
  description:
    'The `display_state` filter is a DERIVED state (draft | waiting | scheduled | open | expired | closed) ' +
    'computed from the stored status plus the valid_from/valid_until window against the server\'s ' +
    'clock — it is never a stored column. `valid_from` is inclusive and `valid_until` exclusive.',
  tags: surveyTags,
  request: { params: surveyPariwarParams },
  responses: {
    200: { description: 'The paginated survey list', content: jsonOf(SurveyListComponent) },
    401: errorResponse('Authentication required'),
    403: surveyReadForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/surveys',
  summary: 'Create a survey draft',
  description:
    'A draft may be incomplete; to be sent for approval it needs all four copy fields and one question ' +
    'whose every choice says what it would mean, in both languages. The window must be non-empty (422 ' +
    'otherwise — enforced again by a DB CHECK). A poll asks every member who has joined: the audience ' +
    'is `members-all` with no value, and every other scope is refused (422).',
  tags: surveyTags,
  request: {
    params: surveyPariwarParams,
    body: { content: jsonOf(CreateSurveyRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The created draft', content: jsonOf(SurveyComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: surveyForbidden,
    422: errorResponse('An empty/inverted window, an unusable audience scope, or a questionnaire violating a declared bound (the error names the violated bound and the offending question_id)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/surveys/{surveyId}',
  summary: 'Read a single survey (admin)',
  tags: surveyTags,
  request: { params: surveyIdParams },
  responses: {
    200: { description: 'The survey', content: jsonOf(SurveyDetailComponent) },
    401: errorResponse('Authentication required'),
    403: surveyReadForbidden,
    404: errorResponse('Survey not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'patch',
  path: '/api/v1/p/{pariwarId}/surveys/{surveyId}',
  summary: 'Edit a survey draft',
  description:
    'Every field applies, re-validated. Whoever changes a draft becomes one of its writers and cannot approve it. A poll that waits for a ' +
    'trustee is taken back first; in an approved one nothing changes, not even its dates (409 survey.frozen_field, naming the fields).',
  tags: surveyTags,
  request: {
    params: surveyIdParams,
    body: { content: jsonOf(UpdateSurveyRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The updated survey', content: jsonOf(SurveyComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: surveyForbidden,
    404: errorResponse('Survey not found'),
    409: errorResponse('The poll waits for a trustee or is closed (survey.invalid_state); OR it is approved (survey.frozen_field)'),
    422: errorResponse('An empty/inverted window, an audience other than members-all, or a questionnaire violating a declared bound'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 7.22 — a trustee approves every poll, and two trustees decide after it ──
const surveyActs = [
  { act: 'send', summary: 'Send a finished draft for a trustee\'s approval', trustee: false, body: null, refused422: 'Unfinished: copy, the question, or what a choice would mean is missing' },
  { act: 'take-back', summary: 'Take back a poll that waits, to change it', trustee: false, body: null, refused422: null },
  { act: 'approve', summary: 'A trustee who did not write it approves the poll they read', trustee: true, body: ApproveSurveyRequestComponent, refused422: null },
  { act: 'send-back', summary: 'A trustee sends the poll back to its writer with a note', trustee: true, body: SendBackSurveyRequestComponent, refused422: 'A blank note' },
  { act: 'stop', summary: 'A trustee stops an approved poll because of a mistake', trustee: true, body: StopSurveyRequestComponent, refused422: 'A blank note' },
  { act: 'decisions', summary: 'After the end, a trustee enters what is decided', trustee: true, body: EnterSurveyDecisionRequestComponent, refused422: 'Not something that can be decided about this poll' },
] as const;
for (const a of surveyActs) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/p/{pariwarId}/surveys/{surveyId}/${a.act}`,
    summary: a.summary,
    tags: surveyTags,
    request: { params: surveyIdParams, ...(a.body === null ? {} : { body: { content: jsonOf(a.body), required: true } }) },
    responses: {
      200: { description: 'The survey after the act', content: jsonOf(SurveyComponent) },
      401: errorResponse('Authentication required'),
      403: a.trustee ? surveyTrusteeForbidden : surveyForbidden,
      404: errorResponse('Survey not found'),
      409: errorResponse('The page is out of date (survey.invalid_state), or this act is not possible now: the code says why'),
      ...(a.refused422 === null ? {} : { 422: errorResponse(a.refused422) }),
    },
  } as Parameters<typeof registry.registerPath>[0]);
}
for (const [act, summary] of [
  ['approve', 'A different trustee approves the decision; members see it from now on'],
  ['withdraw', 'Any trustee withdraws a decision that waits'],
] as const) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/p/{pariwarId}/surveys/{surveyId}/decisions/{decisionId}/${act}`,
    summary,
    tags: surveyTags,
    request: { params: surveyDecisionParams },
    responses: {
      200: { description: 'The survey after the act', content: jsonOf(SurveyComponent) },
      401: errorResponse('Authentication required'),
      403: surveyTrusteeForbidden,
      404: errorResponse('Survey not found'),
      409: errorResponse('The decision no longer waits (survey.invalid_state), or this trustee cannot approve it: the code says why'),
    } as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}

registry.registerPath({
  method: 'get',
  path: '/api/v1/admin/surveys/waiting',
  summary: 'What waits for this trustee, over their Pariwars (the lines on every console page)',
  tags: surveyTags,
  request: { query: z.object({ limit: z.number().int().min(1).max(500).optional() }) },
  responses: {
    200: { description: 'One line per Pariwar and kind; empty for anyone who is no trustee', content: jsonOf(SurveysWaitingComponent) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/surveys/{surveyId}/close',
  summary: 'Discard a survey draft',
  description: 'Terminal: there is no reopen. A poll that waits is taken back first; an approved one can only be stopped, by a trustee.',
  tags: surveyTags,
  request: {
    params: surveyIdParams,
    body: { content: jsonOf(CloseSurveyRequestComponent), required: false },
  },
  responses: {
    200: { description: 'The discarded draft', content: jsonOf(SurveyComponent) },
    401: errorResponse('Authentication required'),
    403: surveyForbidden,
    404: errorResponse('Survey not found'),
    409: errorResponse('Not a draft (survey.invalid_state)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/surveys/{surveyId}/aggregate',
  summary: 'The survey\'s aggregate results (counts only — never who answered)',
  description:
    'Returns per-option selection counts for every choice question (every declared option appears, ' +
    'including at zero, so "nobody chose this" is distinguishable from "this option does not ' +
    'exist"), the total response count, and `threshold_met`. NO field in this response can carry a ' +
    'member identifier. `threshold_met` is INFORMATIONAL and tri-state: null when no threshold was ' +
    'authored (which must not render as "not met"), and even when set it gates nothing — a survey ' +
    'informs a decision and never makes one.',
  tags: surveyTags,
  request: { params: surveyIdParams },
  responses: {
    200: { description: 'The aggregate', content: jsonOf(SurveyAggregateComponent) },
    401: errorResponse('Authentication required'),
    403: surveyReadForbidden,
    404: errorResponse('Survey not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/surveys/{surveyId}/questions/{questionId}/free-text',
  summary: 'The free-text answers to one question, UNATTRIBUTED',
  description:
    'Returns `{answer_text, submitted_at}` and nothing else: no member id, no row id, no question ' +
    'echo and no ordinal — a stable per-respondent ordinal would let two reads of two different ' +
    'questions be aligned row-for-row, reconstructing one member\'s whole submission. Ordered by ' +
    'submitted_at with no identifying tie-break, so answers submitted in the same instant have an ' +
    'unstable relative order across reads; that is the correct trade. Reading this writes an audit ' +
    'line carrying the survey id and the audited question, never the answer content and never a ' +
    'count either (the audit payload field is a one-way hash). Free-text answers are ' +
    'member-authored personal data and have no export path in v1.',
  tags: surveyTags,
  request: {
    params: z.object({
      pariwarId: z.string().uuid(),
      surveyId: z.string().uuid(),
      questionId: z.string().uuid(),
    }),
  },
  responses: {
    200: { description: 'The paginated unattributed answers', content: jsonOf(SurveyFreeTextListComponent) },
    401: errorResponse('Authentication required'),
    403: surveyForbidden,
    404: errorResponse('Survey not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/surveys',
  summary: 'The member\'s polls: open ones first, then the newest',
  description:
    'Open polls, and ended, decided and stopped ones as far as this member may see them (`view`). No question, no result and no decision: those ' +
    'are on the poll itself. Empty for somebody who has not joined.',
  tags: surveyTags,
  request: { params: surveyPariwarParams, query: memberSurveyListQuery },
  responses: {
    200: { description: 'The member\'s polls', content: jsonOf(MemberSurveyListComponent) },
    401: errorResponse('Authentication required (member session)'),
    404: errorResponse('The pariwarId does not match the member session'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/surveys/{surveyId}',
  summary: 'One poll, as this member sees it',
  description:
    'The result (the number of votes and each choice\'s share) only after this member has voted; the trustees\' decision and its reason once it is ' +
    'approved, also for a member who did not vote. Never what this member chose.',
  tags: surveyTags,
  request: { params: surveyIdParams },
  responses: {
    200: { description: 'The poll', content: jsonOf(MemberSurveyComponent) },
    401: errorResponse('Authentication required'),
    404: errorResponse('No such poll, or nothing of it that this member may see'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member/surveys/{surveyId}/responses',
  summary: 'Submit the member\'s response (ONE per member, final)',
  description:
    'An idempotent INSERT, not an upsert: a second submission by the same member is a 409, and ' +
    'submission is FINAL. A member who submitted by mistake raises a helpdesk ticket — a human path ' +
    'that already exists and leaves a record. A replay carrying the SAME Idempotency-Key returns the ' +
    'original 201. Requires a Turnstile token and is rate-limited per member. Answering a survey ' +
    'that is not open at the server\'s clock is a 409: expiry is enforced on the write path, not ' +
    'merely hidden from the read. Every answer is validated against the survey\'s own questions, and ' +
    'a rejection names the offending question_id.',
  tags: surveyTags,
  request: {
    params: surveyIdParams,
    body: { content: jsonOf(SubmitSurveyResponseRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The recorded response', content: jsonOf(SubmitSurveyResponseResultComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required (member session)'),
    404: errorResponse('The pariwarId does not match the member session, or no such survey in this Pariwar'),
    409: errorResponse('This member has already responded; OR the survey is not open for responses at this time'),
    422: errorResponse('An answer is missing, unknown, or violates a declared bound (the error names the offending question_id)'),
    429: errorResponse('Rate limit exceeded for this member'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.10 — member moderation (FR-56; suspend / terminate / restore) ──────────────────────
//
// The FIRST Epic-10 surface that is STEP-UP gated, on THREE distinct action contexts
// (`member_moderation_{suspend|terminate|restore}`) so an elevation minted for one action can never
// be spent on another. It gates on the EXISTING `member.moderate` key — no new key, no catalog bump.
//
// ⚠ The free-text rationale is INBOUND-ONLY on every LIST/ACTION response schema below. The one
// exception — `ModerationRationaleResponse` — is a single-item decrypt-on-demand read behind the
// SAME `member.moderate` gate (review follow-up), never a list.

const {
  ModerateMemberRequest,
  ModerationActionResponse,
  ModerationHistoryResponse,
  ModeratedMembersListResponse,
  ModerationRationaleResponse,
  ReasonCodesListResponse,
  AppendModerationGroundRequest,
  AppendModerationGroundResponse,
} = await import('../src/member-moderation/index.js');

const ModerateMemberRequestComponent = ModerateMemberRequest.openapi('ModerateMemberRequest');
const ModerationActionComponent = ModerationActionResponse.openapi('ModerationAction');
const ModerationHistoryComponent = ModerationHistoryResponse.openapi('ModerationHistory');
const ModeratedMembersListComponent = ModeratedMembersListResponse.openapi('ModeratedMembersList');
const ModerationRationaleComponent = ModerationRationaleResponse.openapi('ModerationRationale');
const ReasonCodesListComponent = ReasonCodesListResponse.openapi('ReasonCodesList');
// Story 10.20 (AC9, WS-E) — review follow-up: this endpoint is live in apps/api/routes.ts but was
// never registered here, so the OpenAPI spec silently undersold a real write endpoint.
const AppendModerationGroundRequestComponent = AppendModerationGroundRequest.openapi(
  'AppendModerationGroundRequest',
);
const AppendModerationGroundResponseComponent = AppendModerationGroundResponse.openapi(
  'AppendModerationGroundResponse',
);

const moderationMemberParams = z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid() });
const moderationPariwarParams = z.object({ pariwarId: z.string().uuid() });
const moderationForbidden = errorResponse(
  'Not authorized (member.moderate) for this Pariwar; OR step-up required / the elevation was minted for a DIFFERENT moderation action',
);
const moderationTags = ['member-moderation'];

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation/suspend',
  summary: 'Suspend a member (moderation overlay: none → suspended)',
  description:
    'Records a suspension against the member with a registry reason code and a MANDATORY free-text ' +
    'rationale (stored Tier-1 encrypted; it never appears on any response, event payload or audit ' +
    'line). Moderation is an event-derived OVERLAY orthogonal to the member lifecycle — `members.state` ' +
    'is NOT touched. The member stops being covered for support (`is_valid` becomes false, which is ' +
    'the entire enforcement surface: pool assignment and claim eligibility inherit it), every session ' +
    'is revoked, and the member is notified. The member can STILL sign in — deliberately, so they can ' +
    'read the explanation and reach the appeal path. Step-up required (`member_moderation_suspend`).',
  tags: moderationTags,
  request: {
    params: moderationMemberParams,
    body: { content: jsonOf(ModerateMemberRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The recorded moderation action', content: jsonOf(ModerationActionComponent) },
    400: errorResponse('Request validation failed (e.g. an empty or whitespace-only rationale)'),
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    409: errorResponse('Illegal from the member\'s current standing (e.g. already suspended) — rejected BEFORE any write; OR the acting admin has no display name on record (`admin.display_name_missing`)'),
    422: errorResponse('The reason code is undeclared, or cannot justify a suspension'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation/terminate',
  summary: 'Terminate a member (moderation overlay: suspended → terminated)',
  description:
    'Legal ONLY from `suspended` — FR-56 routes termination THROUGH suspension, so the harshest, ' +
    'rejoin-locking action can never be a single click; terminating an unmoderated member is a 409. ' +
    'Sets a 12-month rejoin lock (FR-6): a signup under the same identity is refused until ' +
    '`rejoin_permitted_at`. Revokes every session and notifies the member, who can still sign in. ' +
    'Step-up required (`member_moderation_terminate`) — an elevation minted for suspend or restore ' +
    'does NOT satisfy it.',
  tags: moderationTags,
  request: {
    params: moderationMemberParams,
    body: { content: jsonOf(ModerateMemberRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The recorded termination (carries rejoin_permitted_at)', content: jsonOf(ModerationActionComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    409: errorResponse('The member is not currently suspended — termination is legal only from `suspended`; OR the acting admin has no display name on record (`admin.display_name_missing`)'),
    422: errorResponse('The reason code cannot justify a termination'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation/restore',
  summary: 'Restore a member (moderation overlay: suspended | terminated → none)',
  description:
    'Clears the moderation standing. The member is covered for support again (`is_valid` returns to ' +
    'true) and any 12-month rejoin lock is lifted — the signup guard reads the CURRENT standing, not ' +
    'the presence of a historical termination. Restore does NOT re-mint sessions; the member simply ' +
    'signs in normally. Uses the RESTORE reason-code family (a moderation code is a 422 here). ' +
    'Step-up required (`member_moderation_restore`).',
  tags: moderationTags,
  request: {
    params: moderationMemberParams,
    body: { content: jsonOf(ModerateMemberRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The recorded restoration', content: jsonOf(ModerationActionComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    409: errorResponse('The member is not currently moderated — a no-op never returns 200; OR the acting admin has no display name on record (`admin.display_name_missing`)'),
    422: errorResponse('The reason code cannot justify a restore'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Shared by BOTH moderation reads. The history read is paginated too (review follow-up): it used to
// take no querystring and silently return only the newest 50 entries with no truncation signal.
const moderationListQuery = z.object({
  limit: z.number().int().min(1).max(199).optional(),
  offset: z.number().int().min(0).optional(),
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation',
  summary: 'A member\'s current moderation standing + paginated history',
  description:
    'The standing is DERIVED by folding the member\'s moderation events — it is never a stored ' +
    'column. `legal_actions` is computed server-side from the same legality reducer the write path ' +
    'uses, so a console can drive button enablement without re-implementing any rule. ' +
    '⚠ Neither the standing nor any history entry carries the rationale or its ciphertext.',
  tags: moderationTags,
  request: { params: moderationMemberParams, query: moderationListQuery },
  responses: {
    200: { description: 'The standing, the legal next actions, and one PAGE of history (`has_more` flags truncation — an audit trail must never read as complete when it is not)', content: jsonOf(ModerationHistoryComponent) },
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    404: errorResponse('Member not found in this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation/{moderationActionId}/rationale',
  summary: 'Decrypt ONE moderation action\'s free-text rationale',
  description:
    'The single exception to "the rationale never leaves the DB": a per-action, decrypt-on-demand ' +
    'read behind the same `member.moderate` gate as every other field on this surface — never a ' +
    'list, and no separate capability. Fail-soft on a CORRUPT/ROTATED STORED ENVELOPE: `rationale` ' +
    'is `null` rather than a 500. A KMS/key-service outage is deliberately NOT collapsed into that ' +
    'null — it returns 503, so an auditor can never mistake "temporarily undecryptable" for ' +
    '"no rationale was ever recorded".',
  tags: moderationTags,
  request: { params: z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid(), moderationActionId: z.string().uuid() }) },
  responses: {
    200: { description: 'The decrypted rationale (or null when the STORED envelope is unreadable)', content: jsonOf(ModerationRationaleComponent) },
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    404: errorResponse('No moderation action with that id for this member in this Pariwar'),
    503: errorResponse('The key service is unavailable — the rationale exists but cannot be decrypted right now (`member_moderation.rationale_unavailable`)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/members/{memberId}/moderation/{moderationActionId}/grounds',
  summary: 'Append a SUPPORTING ground to an existing moderation decision',
  description:
    'A LATER FINDING ATTACHES; it never rewrites (AC9). Records an append-only supporting ground ' +
    'against an existing decision, optionally superseding an earlier supporting ground — the ' +
    'PRIMARY ground is not reachable here and can never be superseded or replaced (structurally ' +
    'immutable by construction). Step-up gated (`member_moderation_append_ground`), a FOURTH ' +
    'context distinct from suspend/terminate/restore, so an elevation minted for one of those three ' +
    'can never be spent on appending a finding, and vice versa.',
  tags: moderationTags,
  request: {
    params: z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid(), moderationActionId: z.string().uuid() }),
    body: { content: jsonOf(AppendModerationGroundRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The appended ground', content: jsonOf(AppendModerationGroundResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
    404: errorResponse('The moderation action does not exist for this member in this Pariwar; OR `supersedes_ground_id` does not name a ground of this action (`member_moderation.action_not_found` / `member_moderation.ground_not_found`)'),
    409: errorResponse('An attempt to supersede the PRIMARY ground (`member_moderation.primary_ground_immutable`); OR the named target already has an active superseder (`member_moderation.ground_already_superseded`)'),
    422: errorResponse('The reason code cannot support this action; OR evidence_refs is not a bounded array of `{kind, ref}` identifiers'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/moderation/members',
  summary: 'The Pariwar\'s currently-moderated members',
  description:
    'Members whose CURRENT standing is `suspended` or `terminated`, newest-action-first, paginated. ' +
    'Restored members drop out. Carries no rationale. ' +
    'NOTE: moderation items carry NO deadline and NO severity — a consumer cannot sort them by ' +
    'deadline-proximity.',
  tags: moderationTags,
  request: { params: moderationPariwarParams, query: moderationListQuery },
  responses: {
    200: { description: 'The moderated-members page', content: jsonOf(ModeratedMembersListComponent) },
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/moderation/reason-codes',
  summary: 'The full frozen moderation reason-code registry',
  description:
    'All 10 codes (7 moderation grounds + 3 restore grounds), always — not paginated (Decision 3: ' +
    'the registry is code-level and frozen, never a per-Pariwar-growing list). The ONE source both ' +
    'the server\'s `appliesTo` 422 and the admin dropdown read.',
  tags: moderationTags,
  request: { params: moderationPariwarParams },
  responses: {
    200: { description: 'The registry', content: jsonOf(ReasonCodesListComponent) },
    401: errorResponse('Authentication required'),
    403: moderationForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.22 — the moderation APPEAL (Niyamavali §8.8, Decision `2026-08-15-121`) ────────────
//
// Five paths across three audiences. ⛔ NOT Epic 6's claim appeal — Part 9 is claim-scoped, Part 8
// does not reference it, and §8.8 states expressly that it does not incorporate it. No shared table,
// no shared id, no shared route.
//
// ⚠ THE TIER-1 DISCIPLINE, stated because a consumer cannot infer it from the schemas: the member's
// GROUNDS and the adjudicator's REASONED OUTCOME appear on exactly ONE response — the single-item
// `ModerationAppealDetail` read. They are absent from every list shape, from both event payloads, and
// from every audit line.

const {
  FileModerationAppealRequest,
  FileModerationAppealOffPortalRequest,
  ModerationAppealFiledResponse,
  DecideModerationAppealRequest,
  ModerationAppealDecidedResponse,
  ModerationAppealsListResponse,
  ModerationAppealDetailResponse,
  MemberAppealContextResponse,
} = await import('../src/member-moderation/index.js');

const FileAppealRequestComponent = FileModerationAppealRequest.openapi('FileModerationAppealRequest');
const FileAppealOffPortalRequestComponent = FileModerationAppealOffPortalRequest.openapi(
  'FileModerationAppealOffPortalRequest',
);
const AppealFiledComponent = ModerationAppealFiledResponse.openapi('ModerationAppealFiled');
const DecideAppealRequestComponent = DecideModerationAppealRequest.openapi(
  'DecideModerationAppealRequest',
);
const AppealDecidedComponent = ModerationAppealDecidedResponse.openapi('ModerationAppealDecided');
const AppealsListComponent = ModerationAppealsListResponse.openapi('ModerationAppealsList');
const AppealDetailComponent = ModerationAppealDetailResponse.openapi('ModerationAppealDetail');

const appealParams = z.object({ pariwarId: z.string().uuid(), appealId: z.string().uuid() });
const MemberAppealContextComponent = MemberAppealContextResponse.openapi('MemberAppealContext');

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member/moderation/appeals',
  summary: 'The member\'s own appeal context (member, in-portal)',
  description:
    'What the member\'s appeal screen needs to render itself honestly, in one read: which moderation ' +
    'acts they may appeal RIGHT NOW (already filtered to acts with no open appeal, so the screen can ' +
    'show the one-open-at-a-time state without first earning a 409), plus their own appeals ' +
    'newest-first. ⚠ This read exists because the validity payload derives moderation standing from ' +
    '`specialFlags` and carries NO moderation-action id, while §8.8 identifies an appeal BY the act\'s ' +
    '§8.6 record. ⛔ The alternative — letting the server infer the act from the member\'s current ' +
    'standing — was rejected: an inferred subject on a governance write is the shape that lets a ' +
    'member appeal something other than what they were shown. ⛔ Carries no Tier-1 text.',
  tags: moderationTags,
  request: { params: moderationPariwarParams },
  responses: {
    200: { description: 'The member\'s appeal context', content: jsonOf(MemberAppealContextComponent) },
    401: errorResponse('Authentication required'),
    404: errorResponse('The path Pariwar is not the session member\'s Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});


registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member/moderation/appeals',
  summary: 'File an appeal against a moderation act (member, in-portal)',
  description:
    'The MEMBER\'s own act under Niyamavali §8.8. Member-session gated; Turnstile (`x-turnstile-token`) ' +
    'and `Idempotency-Key` ride HEADERS, not the body. The member is the SESSION — there is no ' +
    '`member_id` field, deliberately. Appealable from suspension OR termination, with NO deadline ' +
    '(§8.8: "no time limit runs against a member\'s right to appeal"). Only ONE appeal against a given ' +
    'moderation act may be open at a time, but the right is NOT exhausted: once an appeal is ' +
    'determined a further appeal against the same act may be filed. Filing has NO SUSPENSIVE EFFECT — ' +
    'a suspended member remains suspended and a terminated member\'s access does not return. The ' +
    'grounds are stored Tier-1 encrypted and never appear on this response, on any event payload, or ' +
    'on any audit line.',
  tags: moderationTags,
  request: {
    params: moderationPariwarParams,
    body: { content: jsonOf(FileAppealRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The filed appeal', content: jsonOf(AppealFiledComponent) },
    400: errorResponse('Request validation failed; OR the x-turnstile-token / Idempotency-Key header is absent'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Turnstile verification failed'),
    404: errorResponse('The path Pariwar is not the session member\'s Pariwar (a 404, never a 403 — a 403 would be a tenant-existence oracle)'),
    409: errorResponse('An appeal against this moderation act is already OPEN (`member_moderation.appeal_already_open`). ⛔ NOT an exhaustion — a further appeal may be filed once the open one is determined.'),
    422: errorResponse('The member is under no moderation, so there is no act to appeal (`member_moderation.appeal_not_appealable`)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/moderation/appeals/off-portal',
  summary: 'Record a member\'s appeal taken by helpline (operator, off-portal)',
  description:
    'THE ARM THAT SURVIVES THE END OF AUTHENTICATED ACCESS. §8.8: "the right to appeal does not ' +
    'depend on the access that termination removes." With `termination_access_block` enabled a ' +
    'terminated member holds no session at all, and this is the only route left to them. Gated on ' +
    '`helpdesk.create` — ⛔ NOT on `member.data_rights` (filing an appeal is not executing a DPDPA ' +
    'right) and ⛔ NOT on `member.moderate` (which would let the authority that sanctions a member ' +
    'also file their appeal). `helpdesk_ticket_id` is REQUIRED here and enforced by a DB CHECK: the ' +
    'ruling places the off-portal process ON a helpdesk ticket. The operator RECORDS the act; the ' +
    'event attributes it to the MEMBER, because the appeal is the member\'s own.',
  tags: moderationTags,
  request: {
    params: moderationPariwarParams,
    body: { content: jsonOf(FileAppealOffPortalRequestComponent), required: true },
  },
  responses: {
    201: { description: 'The filed appeal', content: jsonOf(AppealFiledComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (helpdesk.create) for this Pariwar'),
    409: errorResponse('An appeal against this moderation act is already open'),
    422: errorResponse('The member is under no moderation, so there is no act to appeal'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/moderation/appeals',
  summary: 'The open moderation-appeal queue (Trustee Panel)',
  description:
    'THE SURFACE ON WHICH A FILED APPEAL IS ACTUALLY FOUND. This is not a convenience read: the ' +
    'Trustee Panel holds NO helpdesk capability at all and helpdesk `routed_to_role` is advisory and ' +
    'inert, so no operator queue can ever surface an appeal to the Panel. Without this list an appeal ' +
    'would be reachable only by direct link — a complete record nobody can find. Open appeals in the ' +
    'caller\'s scope, oldest filing first. ⛔ Carries NO Tier-1 text.',
  tags: moderationTags,
  request: {
    params: moderationPariwarParams,
    query: z.object({ limit: z.coerce.number().int().positive().max(200).optional() }),
  },
  responses: {
    200: { description: 'Open appeals', content: jsonOf(AppealsListComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (member.decide_moderation_appeal) for this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/moderation/appeals/{appealId}',
  summary: 'One moderation appeal, with both Tier-1 fields decrypted',
  description:
    'The single-item decrypt-on-demand read — the ONLY surface that ever carries the member\'s grounds ' +
    'or the adjudicator\'s reasoned outcome, behind the same gate as the determination (the ' +
    '`ModerationRationale` precedent). `grounds` / `reasoned_outcome` are null on a corrupt or rotated ' +
    'envelope (a per-row fact); a key-service outage answers 503 instead, so an unreachable KMS can ' +
    'never masquerade as a member who appealed and said nothing.',
  tags: moderationTags,
  request: { params: appealParams },
  responses: {
    200: { description: 'The appeal', content: jsonOf(AppealDetailComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (member.decide_moderation_appeal) for this Pariwar'),
    404: errorResponse('No such appeal in this Pariwar'),
    503: errorResponse('Key service unavailable'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/moderation/appeals/{appealId}/decide',
  summary: 'Determine a moderation appeal (Trustee Panel)',
  description:
    'Records the §8.8 determination: `upheld` or `allowed`, and NOTHING ELSE — there is deliberately ' +
    'no third "varied" outcome, because a lesser sanction is a FRESH moderation act with its own ' +
    'ground, its own record and its own right of appeal. A REASONED OUTCOME is mandatory (stored ' +
    'Tier-1; never on an event payload or an audit line). Gated on `member.decide_moderation_appeal` ' +
    '— a SEPARATE key from `member.moderate`, because `member.moderate` is held by both pariwar_admin ' +
    'and the Trustee Panel and so cannot distinguish the appellate authority from the deciding one. ' +
    'Step-up required (`member_moderation_appeal`). ⭐ HOLDING THE KEY IS NOT SUFFICIENT: §8.8 requires ' +
    'the appeal be heard by a Panel member who did not take part in the act appealed against, and that ' +
    'exclusion is enforced server-side before any write as a 409. ⛔ AN `allowed` OUTCOME DOES NOT ' +
    'RESTORE THE MEMBER. It DIRECTS a restore; the restore is a subsequent, separately-attributed act ' +
    'through the moderation write path with its own Decision Note and the Panel-exclusive ' +
    '`member.restore_terminated` check. `directs_restore` on the response is a signal, not a report.',
  tags: moderationTags,
  request: {
    params: appealParams,
    body: { content: jsonOf(DecideAppealRequestComponent), required: true },
  },
  responses: {
    200: { description: 'The determination', content: jsonOf(AppealDecidedComponent) },
    400: errorResponse('Request validation failed (e.g. a missing or too-short reasoned outcome)'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Not authorized (member.decide_moderation_appeal) for this Pariwar; OR step-up required'),
    404: errorResponse('No such appeal in this Pariwar'),
    409: errorResponse('The appeal is already determined (`member_moderation.appeal_already_decided`); OR ⭐ the adjudicator TOOK PART in the act under appeal (`member_moderation.appeal_adjudicator_excluded`) — a 409 and NEVER a 403, because the actor holds the key and may determine other appeals; OR the acting admin has no display name on record'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 10.11 — Trustee-Lite list + signals (FR-57) ───────────────────────────────────────────
//
// ONE read-only GET aggregating six trustee-attention sources plus the DETECTION-ONLY R7 violator
// arm. An AGGREGATOR: no new permission key (`PERMISSION_CATALOG_VERSION` stays 28), no table, no
// event. Two contract properties are load-bearing and are documented on the path below because a
// consumer cannot infer them from the schema alone:
//
//   · EVERY section key is OPTIONAL, and ABSENT ≠ EMPTY. Absent means the caller does not hold that
//     section's permission key; present-and-empty means "you may see this and there is nothing in
//     it". An empty array for a section the caller cannot see would be an existence oracle.
//   · `deadline_at` / `raised_at` / `age_ms` are NULLABLE BY DESIGN. Only reconciliation ships a
//     deadline and only appeals derive one; cycle-freeze, R9 voting and concealment carry no temporal
//     field at all. A consumer must render the null as an explicit "no deadline", never as "due now".

const { TrusteeLiteResponse } = await import('../src/trustee-lite/index.js');

const TrusteeLiteComponent = TrusteeLiteResponse.openapi('TrusteeLite');
const trusteeLiteParams = z.object({ pariwarId: z.string().uuid() });

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/admin/trustee-lite',
  summary: 'The trustee worklist: every trustee-attention item across six sources, in one shape',
  description:
    'Aggregates cycle-freeze (6.13), R9 voting (6.14), concealment (6.15), appeals (6.16), ' +
    'reconciliation (9.8) and moderation (10.10) into ONE normalized row shape, plus the R7 ' +
    'violator arm. Read-only: nothing is written, no step-up is required, and NOTHING is decrypted ' +
    '(rows carry identifiers, machine codes and controlled non-PII display snapshots only — each ' +
    'row cross-links to a canonical surface that authorizes and decrypts on its own). ' +
    'AUTHORIZATION IS PER SECTION over six EXISTING keys (cycle.freeze · claim.r9_vote · ' +
    'claim.verify · claim.appeal_review OR claim.appeal_vote · reconciliation.review · ' +
    'member.moderate); a section the caller cannot act on is ABSENT from the response, never ' +
    'present-and-empty. ORDERING within a section is two-tier: rows with a deadline first ' +
    '(ascending), then undated rows by age descending — four of the six sources define no deadline ' +
    'at all, and none is fabricated to make the sort look uniform. SEVERITY is present only on the ' +
    'two dated categories and is structurally null on moderation and violator rows (a severity score ' +
    'on a moderation row would itself be a recommendation). The `violator_flags` section is a ' +
    'DISCRIMINATED union, never a bare list: it renders `detection_unavailable` (naming the missing ' +
    'producer) until the contribution-fact producer lands, because an empty violator list on a ' +
    'governance surface reads as a false all-clear.',
  tags: ['trustee-lite'],
  request: { params: trusteeLiteParams },
  responses: {
    200: { description: 'The trustee worklist (only the sections this caller may act on)', content: jsonOf(TrusteeLiteComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('The caller holds NONE of the six section keys for this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});


// ── Story 10.21 — off-portal DPDPA data rights ─────────────────────────────────────────────────────
// ⛔ REGISTERED IN THE ROUND-2 CODE REVIEW. The story marked "Regenerate openapi/v1.yaml" as done, but
// re-running the emitter was a NO-OP: the contracts had never been registered here, so six live routes
// — INCLUDING the one UNAUTHENTICATED route on the whole surface, which returns a decrypted PII
// dossier — were absent from the published contract entirely.
const {
  OffPortalExportRequest: OffPortalExportRequestSchema,
  OffPortalExportResponse: OffPortalExportResponseSchema,
  ActiveDataRightsExportResponse: ActiveDataRightsExportResponseSchema,
  OffPortalErasureRequest: OffPortalErasureRequestSchema,
  OffPortalErasureResponse: OffPortalErasureResponseSchema,
  MemberDirectDeliveryRequest: MemberDirectDeliveryRequestSchema,
  MemberDirectDeliveryResponse: MemberDirectDeliveryResponseSchema,
  StaffMediatedDeliveryRequest: StaffMediatedDeliveryRequestSchema,
  StaffMediatedDeliveryResponse: StaffMediatedDeliveryResponseSchema,
  DeliveryRedeemRequest: DeliveryRedeemRequestSchema,
  RecordCorrectionRequest: RecordCorrectionRequestSchema,
  RecordCorrectionResponse: RecordCorrectionResponseSchema,
} = await import('../src/member-data-rights/index.js');

const OffPortalExportRequestComponent = OffPortalExportRequestSchema.openapi('OffPortalExportRequest');
const OffPortalExportResponseComponent = OffPortalExportResponseSchema.openapi('OffPortalExportResponse');
const ActiveDataRightsExportResponseComponent = ActiveDataRightsExportResponseSchema.openapi(
  'ActiveDataRightsExportResponse',
);
const OffPortalErasureRequestComponent = OffPortalErasureRequestSchema.openapi('OffPortalErasureRequest');
const OffPortalErasureResponseComponent = OffPortalErasureResponseSchema.openapi('OffPortalErasureResponse');
const MemberDirectDeliveryRequestComponent =
  MemberDirectDeliveryRequestSchema.openapi('MemberDirectDeliveryRequest');
const MemberDirectDeliveryResponseComponent =
  MemberDirectDeliveryResponseSchema.openapi('MemberDirectDeliveryResponse');
const StaffMediatedDeliveryRequestComponent =
  StaffMediatedDeliveryRequestSchema.openapi('StaffMediatedDeliveryRequest');
const StaffMediatedDeliveryResponseComponent =
  StaffMediatedDeliveryResponseSchema.openapi('StaffMediatedDeliveryResponse');
const DeliveryRedeemRequestComponent = DeliveryRedeemRequestSchema.openapi('DeliveryRedeemRequest');
const RecordCorrectionRequestComponent = RecordCorrectionRequestSchema.openapi('RecordCorrectionRequest');
const RecordCorrectionResponseComponent =
  RecordCorrectionResponseSchema.openapi('RecordCorrectionResponse');

const dataRightsPariwarParams = z.object({ pariwarId: z.string().uuid() });
const DATA_RIGHTS_TAG = 'member-data-rights';
/** Every admin route on this surface carries the permission key AND a DISTINCT step-up context. */
const dataRightsAdminNote =
  'Requires an admin session, the `member.data_rights` permission (pariwar dimension) and a fresh ' +
  '`member_data_rights` step-up elevation. `Idempotency-Key` is REQUIRED: a replay of the same key is ' +
  'refused with a typed 409 rather than silently re-executed.';

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member-data-rights/export',
  summary: "BUILD a member's data export off-portal (AC5)",
  description:
    'Assembles the subject member\'s export without a member session, for a member whose portal access ' +
    'has ended. Refuses a closed membership (409 data_export.member_terminal) and reuses an existing ' +
    'active off-portal export rather than assembling a second dossier. ' + dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: dataRightsPariwarParams,
    body: { content: jsonOf(OffPortalExportRequestComponent), required: true },
  },
  responses: {
    200: { description: 'Export requested (or the existing off-portal one reused)', content: jsonOf(OffPortalExportResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Member or helpdesk ticket not found in this Pariwar'),
    409: errorResponse('Export already pending, membership closed, or Idempotency-Key replay'),
    503: errorResponse('Export could not be queued; retry'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/member-data-rights/export/active',
  summary: "The member's currently-active OFF-PORTAL export, or null",
  description:
    'Lets the operator surface recover the built export across a page reload. ⛔ Returns only exports ' +
    'built through this off-portal route — a member\'s own self-service portal export is never ' +
    'surfaced here. ' + dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: { params: dataRightsPariwarParams },
  responses: {
    200: { description: 'The active export, or null', content: jsonOf(ActiveDataRightsExportResponseComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Member not found in this Pariwar'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member-data-rights/erasure',
  summary: 'EXECUTE erasure for an off-portal subject (AC7)',
  description:
    'Irreversible. Requires the originating `helpdesk_ticket_id` and fails closed without it; serializes ' +
    'against concurrent erasure/delivery via an advisory lock; appends `member.rtbf_anonymized` with ' +
    'actor `trustee` and trigger `member_data_rights.rtbf_fulfilled`. ' + dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: dataRightsPariwarParams,
    body: { content: jsonOf(OffPortalErasureRequestComponent), required: true },
  },
  responses: {
    200: { description: 'Erasure completed', content: jsonOf(OffPortalErasureResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Member or helpdesk ticket not found in this Pariwar'),
    409: errorResponse('Not legally erasable, or Idempotency-Key replay'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member-data-rights/delivery/member-direct',
  summary: 'PRIMARY delivery — issue a one-time OTP grant to the member (AC-R1)',
  description:
    'The ruled primary route (Decision 2026-08-14-109 clause 1): a one-time grant the MEMBER redeems ' +
    'themselves with a code sent to their registered mobile. No session is ever issued. Refuses when the ' +
    'member has no registered mobile on file (409 member_data_rights.no_mobile_on_file). ' + dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: dataRightsPariwarParams,
    body: { content: jsonOf(MemberDirectDeliveryRequestComponent), required: true },
  },
  responses: {
    200: { description: 'Grant issued', content: jsonOf(MemberDirectDeliveryResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Export, member or ticket not found for this Pariwar'),
    409: errorResponse('Export not ready, no mobile on file, grant already live, or Idempotency-Key replay'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member-data-rights/delivery/staff-mediated',
  summary: 'NARROW EXCEPTION — staff-mediated delivery behind the ratified three-part gate (AC-R1)',
  description:
    'Decision 2026-08-14-113 clause 1: all three elements are required and none substitutes — (1) the ' +
    "member's own explicit request, (2) the SERVER-OBSERVED `primary_delivery_not_completed` for THIS " +
    "export, and (3) the staff attestation (Tier-1, withheld from the member's export). Enforced again " +
    'as a database CHECK. ' + dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: dataRightsPariwarParams,
    body: { content: jsonOf(StaffMediatedDeliveryRequestComponent), required: true },
  },
  responses: {
    200: { description: 'Exceptional grant recorded', content: jsonOf(StaffMediatedDeliveryResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Export, member or ticket not found for this Pariwar'),
    409: errorResponse('Primary delivery not yet attempted-and-incomplete, export not ready, or replay'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/member-data-rights/correction',
  summary: 'RECORD a correction request and the action taken (AC-R2)',
  description:
    'A RECORD, not a write path (Decision 2026-08-14-109 clause 2): what the member asked to be ' +
    'corrected and what staff did about it, both Tier-1 at rest. It does not itself mutate member data. ' +
    dataRightsAdminNote,
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: dataRightsPariwarParams,
    body: { content: jsonOf(RecordCorrectionRequestComponent), required: true },
  },
  responses: {
    200: { description: 'Correction recorded', content: jsonOf(RecordCorrectionResponseComponent) },
    400: errorResponse('Request validation failed'),
    401: errorResponse('Authentication required'),
    403: errorResponse('Missing member.data_rights, or step-up required'),
    404: errorResponse('Member or helpdesk ticket not found in this Pariwar'),
    409: errorResponse('Idempotency-Key replay'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/member-data-rights/delivery/{grantId}/redeem',
  summary: 'MEMBER redeems a delivery grant — UNAUTHENTICATED by necessity (AC-R1)',
  description:
    '⛔ The one unauthenticated route on this surface, and deliberately so: the subject is a member whose ' +
    'portal access has ended, and issuing them a session is precisely what Niyamavali §8.4 forecloses. ' +
    'It is NOT an open surface — redemption needs TWO secrets (the unguessable grantId in the path AND ' +
    'the OTP delivered to the registered mobile), the grant is one-time and short-lived, and EVERY ' +
    'failure mode (unknown / spent / expired / wrong code / staff-mediated channel) returns the SAME ' +
    '404, so it is not an existence oracle. Carries the named WRITE rate-limit tier. Responds with the ' +
    'export ZIP on success.',
  tags: [DATA_RIGHTS_TAG],
  request: {
    params: z.object({ grantId: z.string().uuid() }),
    body: { content: jsonOf(DeliveryRedeemRequestComponent), required: true },
  },
  responses: {
    200: {
      description: 'The export archive',
      content: { 'application/zip': { schema: { type: 'string', format: 'binary' } } },
    },
    400: errorResponse('Request validation failed'),
    404: errorResponse('Grant unknown, spent, expired, wrong code, or not member-direct'),
    429: errorResponse('Rate limit exceeded'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 11a.3 — the PUBLIC Member Directory read ────────────────────────────
// ⛔ THE ONE DELIBERATELY-UNAUTHENTICATED, PII-BEARING GET on the committed surface. It exists here
// (rather than on `apps/public`) because the Tier-1 KYC-name decrypt needs KMS deps, the abuse
// signal needs the BYPASSRLS audit writer, and the anti-enumeration ceiling needs a rate-limit
// store — `apps/public` verifiably has none of the three (`2026-08-20-143` cl.1).
// ⭐ REGISTERING IT HERE IS LOAD-BEARING, not bookkeeping: Story 1.14's forced-pagination guard
// walks the LIVE in-process swagger document (`t.app.swagger()`), ⛔ NOT this file — so declaring
// the route here keeps the PUBLISHED CONTRACT accurate; it is ⛔ not what enforces FR-91 on this
// route. ⚠ Corrected at `2026-08-21-145`: four comments claimed the guard reads this file, and in
// this file the 200 body is a `$ref`, which the guard's `isCollectionResponse` would not detect.
// Registering the route is still required, and it gives FR-91 its second, independent
// enforcement on this data path — the one `apps/public` Astro routes are structurally outside of.
const { PublicDirectoryResponse, PublicDirectoryQuery } = await import(
  '../src/public-pages/directory.js'
);
const PublicDirectoryResponseComponent = PublicDirectoryResponse.openapi('PublicDirectoryResponse');
registry.register('PublicDirectoryResponse', PublicDirectoryResponseComponent);
registry.registerPath({
  method: 'get',
  // ⚠ `{pariwarId}`, ⛔ NOT Fastify's `:pariwarId`. This is an OpenAPI document, and this entry was
  // the ONLY colon-style path in the whole committed file — every other `/api/v1/p/…` route uses
  // the brace form. A generated client could not construct the URL at all.
  path: '/api/v1/p/{pariwarId}/public-pages/member-directory',
  summary: 'Public Member Directory page (UNAUTHENTICATED by Panel ruling)',
  description:
    'One page of the public Member Directory: presentation-resolved member name, raw latest-posting ' +
    'district, and the two-label status pill. Deliberately requires NO session — the surface is ' +
    'public tier by ruling 2026-08-19-135/-136 and is consumed server-side by the apps/public SSR ' +
    'shell. Bounded by the named SEARCH rate ceiling keyed on the forwarded visitor address, a ' +
    'page-size cap (50), a deep-pagination horizon (page 200), noindex, and the absence of any ' +
    'member-detail route or export affordance. Its defence is written in login-wall.spec.ts.',
  tags: ['public-pages'],
  // ⭐ `params` IS DECLARED. Without it the published contract carried NO path parameter at all —
  // so the required-uuid constraint on the one segment that selects a TENANT was invisible to every
  // consumer, on a route that returns member PII. `routes.ts` validates it; the document must say so.
  request: {
    params: z.object({ pariwarId: z.string().uuid() }),
    query: PublicDirectoryQuery,
  },
  responses: {
    200: {
      description: 'One page of the public Member Directory',
      content: { 'application/json': { schema: PublicDirectoryResponseComponent } },
    },
  },
});

// ── Story 11b.4 — the family memorial (member writes + the Trust's review) ─────────────────────────────────────────────
// The family (the Ravi-mode session-as-deceased) writes the memorial and sends it with the NOMINEE's handover code; the
// Trustee Panel (`memorial.review`) reviews it — approve, leave parts out (each with one of four reasons), or not approve;
// ⛔ no edit. Member routes sit behind the MA17 server switch (OFF by default — a dark surface answers the neutral 404).
// ⛔ No public render here (row 11b-4a).
const {
  MemorialEntryResponse: MemorialEntryResponseSchema,
  MemorialMemberViewResponse: MemorialMemberViewResponseSchema,
  MemorialSendResponse: MemorialSendResponseSchema,
  MemorialWithdrawResponse: MemorialWithdrawResponseSchema,
  MemorialReviewListQuery: MemorialReviewListQuerySchema,
  MemorialReviewListResponse: MemorialReviewListResponseSchema,
  MemorialReviewDetailResponse: MemorialReviewDetailResponseSchema,
  MemorialReviewDecisionInput: MemorialReviewDecisionInputSchema,
  MemorialReviewDecisionResponse: MemorialReviewDecisionResponseSchema,
  MemorialWithdrawApprovalInput: MemorialWithdrawApprovalInputSchema,
  MemorialWithdrawApprovalResponse: MemorialWithdrawApprovalResponseSchema,
} = await import('../src/memorial/index.js');
const MemorialEntryComponent = MemorialEntryResponseSchema.openapi('MemorialEntry');
const MemorialMemberViewComponent = MemorialMemberViewResponseSchema.openapi('MemorialMemberView');
const MemorialSendComponent = MemorialSendResponseSchema.openapi('MemorialSend');
const MemorialWithdrawComponent = MemorialWithdrawResponseSchema.openapi('MemorialWithdraw');
const MemorialReviewListComponent = MemorialReviewListResponseSchema.openapi('MemorialReviewList');
const MemorialReviewDetailComponent = MemorialReviewDetailResponseSchema.openapi('MemorialReviewDetail');
const MemorialReviewDecisionComponent = MemorialReviewDecisionResponseSchema.openapi('MemorialReviewDecision');
const MemorialWithdrawApprovalComponent = MemorialWithdrawApprovalResponseSchema.openapi('MemorialWithdrawApproval');
const MemorialSendFieldsComponent = z
  .object({
    body: z.string(),
    altText: z.string().optional(),
    authorisationCopyVersion: z.string(),
    authorisationLocale: z.enum(['hi', 'en']),
    keepPreviousPhoto: z.enum(['true', 'false']).optional(),
    photo: z.string().optional(),
  })
  .openapi('MemorialSendFields');
const memorialSubmissionParams = z.object({ pariwarId: z.string().uuid(), submissionId: z.string().uuid() });

registry.registerPath({
  method: 'get',
  path: '/api/v1/member/memorial/entry',
  summary: "The home screen's memorial entry probe",
  description: 'Member-session-gated; ⛔ step-up. Decrypts nothing and writes no audit line. `{ memorialEntry: false }` when there is no closed drive for this member, or the surface is dark.',
  tags: ['memorial'],
  responses: {
    200: { description: 'Whether to show the entry', content: jsonOf(MemorialEntryComponent) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/memorial',
  summary: "The family's own memorial view",
  description: "Member-session-gated; ⛔ step-up. The latest version's words VERBATIM, its state, the parts left out with each reason, a 5-minute signed photo URL, and the permission text in both locales. ⛔ The reviewer's internal note. A decrypt failure is a fail-soft 200 (`unavailable`).",
  tags: ['memorial'],
  responses: {
    200: { description: 'The view, or `{ memorial: null }`', content: jsonOf(MemorialMemberViewComponent) },
    401: errorResponse('Authentication required'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/memorial/submissions',
  summary: 'Send a version of the memorial (single-shot multipart)',
  description: "Behind the server switch, then the member session, then the NOMINEE's handover elevation (`claim_handover`), then a required `Idempotency-Key` HEADER (1–128 characters of `[A-Za-z0-9_-]`, else `400 memorial.idempotency_key_required`). The key is stored ON the version it writes (unique per drive): a Send whose key already wrote a version — at any age, including one that was still in flight and is waited for — answers 200 with that version's body and writes nothing. The permission version shown is echoed and a stale one refused. The photo (JPEG/PNG by magic bytes, ≤ 10 MiB) is metadata-stripped at ingest. 201, or the 200 replay.",
  tags: ['memorial'],
  request: { body: { content: { 'multipart/form-data': { schema: MemorialSendFieldsComponent } }, required: true } },
  responses: {
    200: { description: 'Replayed — this Idempotency-Key already wrote a version (the same body as its 201, at any age; nothing is written)', content: jsonOf(MemorialSendComponent) },
    201: { description: 'Sent — with the Trust', content: jsonOf(MemorialSendComponent) },
    400: errorResponse('A field or the photo was refused (memorial.*)'),
    401: errorResponse('Authentication required'),
    403: errorResponse("The nominee's handover code is required"),
    404: errorResponse('Not found (⛔ drive, or the surface is dark)'),
    409: errorResponse('Already approved / permission text outdated / nominee unresolved / try again'),
    429: errorResponse('Rate limit exceeded'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/member/memorial/submissions/{id}/withdraw',
  summary: 'Withdraw the latest version while it is with the Trust',
  description: "Behind the server switch, the member session and the NOMINEE's handover elevation. ⛔ Body.",
  tags: ['memorial'],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: { description: 'Withdrawn', content: jsonOf(MemorialWithdrawComponent) },
    401: errorResponse('Authentication required'),
    403: errorResponse("The nominee's handover code is required"),
    404: errorResponse('Not found'),
    409: errorResponse('This version can no longer be withdrawn'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/memorial-reviews',
  summary: "The Trust's memorial review queue",
  description: '`memorial.review` (pariwar dimension). Chain heads: pending ones oldest first; `?view=decided` for decided or withdrawn heads, most recently decided (or withdrawn) first — each item\'s `decidedAt` is that decision (or withdrawal) time, the one the decided view is ordered by, and is `null` in the pending view. `limit` and `offset` page the list and `hasMore` says whether another page follows. ⛔ No body in the list — the deceased\'s name, the sent date and the decided date only.',
  tags: ['memorial-review'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: MemorialReviewListQuerySchema },
  responses: {
    200: { description: 'One page of the queue', content: jsonOf(MemorialReviewListComponent) },
    403: errorResponse('Missing memorial.review'),
    404: errorResponse('Pariwar not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/memorial-reviews/{submissionId}',
  summary: 'A memorial version and its whole chain (the history view)',
  description: '`memorial.review`. Every version VERBATIM with its decision, omissions, internal notes and withdrawals; 5-minute signed photo URLs.',
  tags: ['memorial-review'],
  request: { params: memorialSubmissionParams },
  responses: {
    200: { description: 'The version and its chain', content: jsonOf(MemorialReviewDetailComponent) },
    403: errorResponse('Missing memorial.review'),
    404: errorResponse('Not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/memorial-reviews/{submissionId}/decision',
  summary: "The Trust's ONE decision on a memorial version",
  description: '`memorial.review`. approve · approve with parts left out (spans into the verbatim text, each with one of four reasons) · not approved. ⛔ No field carries the family\'s text (strict).',
  tags: ['memorial-review'],
  request: { params: memorialSubmissionParams, body: { content: jsonOf(MemorialReviewDecisionInputSchema), required: true } },
  responses: {
    200: { description: 'Decided', content: jsonOf(MemorialReviewDecisionComponent) },
    400: errorResponse('Invalid input or invalid omissions'),
    403: errorResponse('Missing memorial.review'),
    404: errorResponse('Not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/memorial-reviews/{submissionId}/withdraw-approval',
  summary: "The Trust withdraws its own approval",
  description: "`memorial.review`. The chain's latest approved, un-withdrawn version, on one of the four reasons.",
  tags: ['memorial-review'],
  request: { params: memorialSubmissionParams, body: { content: jsonOf(MemorialWithdrawApprovalInputSchema), required: true } },
  responses: {
    200: { description: 'Approval withdrawn', content: jsonOf(MemorialWithdrawApprovalComponent) },
    400: errorResponse('Invalid input'),
    403: errorResponse('Missing memorial.review'),
    404: errorResponse('Not found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 11b.4a — the family memorial's public photo, and the helpline's take-down at the nominee's request ───────────────
// The photo is served by its OWN public route (MP4) — re-checked on every uncached request, re-encoded without metadata (MP5),
// the page's empty 404 for every refusal. The take-down routes are `memorial.takedown` (helpline_operator); only the
// `taken_down` outcome needs the `memorial_takedown` admin step-up. ⛔ No take-down route obeys the memorial switch (MP13).
const {
  MemorialTakedownMemberDrivesResponse: MemorialTakedownMemberDrivesResponseSchema,
  MemorialTakedownDriveResponse: MemorialTakedownDriveResponseSchema,
  MemorialTakedownRequestListQuery: MemorialTakedownRequestListQuerySchema,
  MemorialTakedownOpenRequestsResponse: MemorialTakedownOpenRequestsResponseSchema,
  MemorialTakedownRequestInput: MemorialTakedownRequestInputSchema,
  MemorialTakedownRequestResponse: MemorialTakedownRequestResponseSchema,
  MemorialTakedownOutcomeInput: MemorialTakedownOutcomeInputSchema,
  MemorialTakedownOutcomeResponse: MemorialTakedownOutcomeResponseSchema,
  MemorialTakedownKinshipRemovalInput: MemorialTakedownKinshipRemovalInputSchema,
  MemorialTakedownKinshipRemovalResponse: MemorialTakedownKinshipRemovalResponseSchema,
} = await import('../src/memorial/index.js');
const MemorialTakedownMemberDrivesComponent = MemorialTakedownMemberDrivesResponseSchema.openapi('MemorialTakedownMemberDrives');
const MemorialTakedownDriveComponent = MemorialTakedownDriveResponseSchema.openapi('MemorialTakedownDrive');
const MemorialTakedownOpenRequestsComponent = MemorialTakedownOpenRequestsResponseSchema.openapi('MemorialTakedownOpenRequests');
const MemorialTakedownRequestComponent = MemorialTakedownRequestResponseSchema.openapi('MemorialTakedownRequest');
const MemorialTakedownOutcomeComponent = MemorialTakedownOutcomeResponseSchema.openapi('MemorialTakedownOutcome');
const MemorialTakedownKinshipRemovalComponent = MemorialTakedownKinshipRemovalResponseSchema.openapi('MemorialTakedownKinshipRemoval');
// The route's OWN params schema (review RT6) — a hand-written copy said `max(128)` while the route enforces 64.
const { PublicSahyogVivranParams } = await import('../src/public-pages/sahyog-vivran.js');
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/public-pages/sahyog-vivran/{driveToken}/memorial-photo',
  summary: "The family memorial's photo on a Sahyog Vivran page",
  description:
    'Public. The photo of the version the page shows (the latest approval with no withdrawal), only when the Trust kept it, ' +
    're-encoded as one JPEG (≤ 960 × 1200, sRGB, every metadata segment removed). `Cache-Control: public, max-age=60, ' +
    's-maxage=300`. Every refusal — the switch off, the publication kill switch, an unknown token, a drive that is not shown, no ' +
    'shown memorial, the photo left out, an erased member, a missing object, a storage fault, an image that cannot be re-encoded — ' +
    'is the same empty 404 as an unknown token. The route decrypts nothing, so it has no KMS-outage arm.',
  tags: ['public-pages'],
  request: { params: PublicSahyogVivranParams },
  responses: {
    200: { description: 'The photo', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } } } },
    // RU9 — the params schema (a `driveToken` blank or over 64) and the empty-query rule both answer 400.
    400: errorResponse('Invalid input — a `driveToken` blank or over 64 characters, or any query parameter'),
    404: { description: 'Not found (empty body)' },
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
// ── Story 11b.5c — the family memorial on the MEMBERS' APP drive screen (`2026-10-31-432` R1 A; MC1 / MC4 of `2026-12-19-617`) ──
// Two sub-resources of the drive-detail address, member-session gated. The memorial is the SAME version the public page shows,
// only when its permission names the members' app (v4+); the photo is the SAME metadata-free variant, served privately.
const {
  MemberDriveMemorialParams: MemberDriveMemorialParamsSchema,
  MemberDriveMemorialPhotoQuery: MemberDriveMemorialPhotoQuerySchema,
  MemberDriveMemorialResponse: MemberDriveMemorialResponseSchema,
} = await import('../src/memorial/index.js');
const MemberDriveMemorialComponent = MemberDriveMemorialResponseSchema.openapi('MemberDriveMemorialResponse');
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/drive-detail/{driveToken}/memorial',
  summary: "The family memorial on the member's view of ONE drive",
  description:
    "Returns the family memorial (the words, the photo's description, the family list) exactly as the public Sahyog Vivran page " +
    'shows it for the same drive — the same version, the Trust’s omissions and the helpline’s removals applied — but ONLY when that ' +
    'version was sent under a permission that names the members’ app (Decision 2026-10-31-432 R1 A: memorials sent earlier never ' +
    'appear in the app). `familyMemorial` is null, with identical bytes, for every hidden case: the memorial switch off, no shown ' +
    'version, an earlier permission, the Pariwar’s publication switch off, a take-down, an erased member, a stored list that cannot ' +
    'be read, nothing left to show (`photoVersion` is then null too). `photoVersion` is an opaque marker of the photo shown, which ' +
    'the app adds to the photo address so a phone never redraws an earlier version\u2019s photo. A drive that is not visible to this member (an unknown token, a drive not yet open, another ' +
    'Pariwar’s drive) is the same 404 the drive detail answers. No audit line is written per view (the content is what the public ' +
    'page shows); each Tier-1 decrypt still writes its key-service line. Requires a member session.',
  tags: ['memorial'],
  request: { params: MemberDriveMemorialParamsSchema },
  responses: {
    200: { description: 'The memorial, or null', content: jsonOf(MemberDriveMemorialComponent) },
    // ⚠ ⛔ No 400: a token over 100 characters never matches the route (Fastify's `maxParamLength`) — the router's own 404.
    401: errorResponse('Authentication required'),
    404: errorResponse('No such drive for this address and caller — indistinguishable from a wrong token, a non-visible drive, or another Pariwar’s drive (a token over 100 characters is the router’s own 404)'),
    500: errorResponse('The memorial could not be resolved (for example the key service is unavailable) — never a partial memorial'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/drive-detail/{driveToken}/memorial-photo',
  summary: "The family memorial's photo on the member's view of ONE drive",
  description:
    'The photo of the version the public page shows, only when the Trust kept it AND that version names the members’ app, ' +
    're-encoded as one JPEG (≤ 960 × 1200, sRGB, every metadata segment removed) — the same bytes the public photo route serves. ' +
    '`Cache-Control: private, max-age=300`. Limited to 10 requests a minute per member. Every refusal other than a missing session or ' +
    'the rate limit — the switch off, the publication switch off, an unknown or non-visible drive, another ' +
    'Pariwar, an earlier permission, no shown memorial, the photo left out, an erased member, a missing object, a storage fault, an ' +
    'image that cannot be re-encoded — is the same empty 404, and so is a missing or out-of-date `v`: the address must carry the ' +
    'version marker the memorial read returned (`photoVersion`), and the route refuses any other, so a photo is never served at ' +
    'an earlier version’s address. The route decrypts nothing. Requires a member session.',
  tags: ['memorial'],
  request: { params: MemberDriveMemorialParamsSchema, query: MemberDriveMemorialPhotoQuerySchema },
  responses: {
    200: { description: 'The photo', content: { 'image/jpeg': { schema: { type: 'string', format: 'binary' } } } },
    400: errorResponse('Invalid query — `v` that is not the 16-hex version marker, or any other query parameter (checked before the session, so a request with no bearer and a malformed query is a 400, not a 401)'),
    401: errorResponse('Authentication required'),
    404: { description: 'Not found (empty body; a token over 100 characters is the router’s own JSON 404)' },
    429: errorResponse('Too many requests — 10 a minute per member'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
const takedownPariwar = z.object({ pariwarId: z.string().uuid() });
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/members/{memberId}/drives',
  summary: "A deceased member's drives with a memorial on the page (MP12)",
  description: '`memorial.takedown`. Found from the member search by registered mobile. `[]` for none, or for an erased member.',
  tags: ['memorial-takedown'],
  request: { params: takedownPariwar.extend({ memberId: z.string().uuid() }) },
  responses: {
    200: { description: 'The drives', content: jsonOf(MemorialTakedownMemberDrivesComponent) },
    403: errorResponse('Missing memorial.takedown'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/drives/{poolId}',
  summary: 'The take-down view of one drive',
  description:
    '`memorial.takedown`. The words as the page shows them, the photo (5-minute signed URL), the nominee recorded on the shown ' +
    'version (name and mobile — call them back, MP7), how a smaller fix is done, and the requests. Writes one ' +
    '`memorial.takedown.read` audit line.',
  tags: ['memorial-takedown'],
  request: { params: takedownPariwar.extend({ poolId: z.string().uuid() }) },
  responses: {
    200: { description: 'The drive', content: jsonOf(MemorialTakedownDriveComponent) },
    403: errorResponse('Missing memorial.takedown'),
    404: errorResponse('memorial_takedown.not_found'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/requests',
  summary: 'The open take-down requests, oldest first',
  description: '`memorial.takedown`. `?open=true`. Each carries `overdue` (open past its due date — 7 days from the nominee\'s first contact).',
  tags: ['memorial-takedown'],
  request: { params: takedownPariwar, query: MemorialTakedownRequestListQuerySchema },
  responses: {
    200: { description: 'The open requests', content: jsonOf(MemorialTakedownOpenRequestsComponent) },
    403: errorResponse('Missing memorial.takedown'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/drives/{poolId}/requests',
  summary: "Record the nominee's take-down request (after calling them back)",
  description:
    '`memorial.takedown`; `Idempotency-Key`. `calledBack: true`, when the nominee first asked (⛔ in the future, ⛔ more than 7 ' +
    'days ago) and `shownSubmissionId` — the version the operator was looking at; if another is shown by the time of the write the ' +
    'answer is 409 `memorial_takedown.shown_changed` and nothing is recorded. One open request per drive.',
  tags: ['memorial-takedown'],
  request: { params: takedownPariwar.extend({ poolId: z.string().uuid() }), body: { content: jsonOf(MemorialTakedownRequestInputSchema), required: true } },
  responses: {
    201: { description: 'Recorded', content: jsonOf(MemorialTakedownRequestComponent) },
    400: errorResponse('Invalid input · memorial_takedown.first_contact_out_of_range'),
    403: errorResponse('Missing memorial.takedown'),
    404: errorResponse('memorial_takedown.not_found'),
    409: errorResponse('memorial_takedown.request_open · memorial_takedown.shown_changed'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/requests/{requestId}/outcome',
  summary: 'Decide a take-down request',
  description:
    '`memorial.takedown`; `Idempotency-Key`. `taken_down` (admin step-up `memorial_takedown`) withdraws every un-withdrawn ' +
    'version — it leaves the page within about 5 minutes once an edge cache exists; `kept` and `superseded` change nothing public. ' +
    'The chain is re-read: `taken_down` and `kept` answer 409 `shown_changed` when the shown version is no longer the request\'s; ' +
    '`superseded` answers 409 `shown_unchanged` when it still is.',
  tags: ['memorial-takedown'],
  request: { params: takedownPariwar.extend({ requestId: z.string().uuid() }), body: { content: jsonOf(MemorialTakedownOutcomeInputSchema), required: true } },
  responses: {
    200: { description: 'Decided', content: jsonOf(MemorialTakedownOutcomeComponent) },
    400: errorResponse('Invalid input'),
    403: errorResponse('Missing memorial.takedown, or the step-up'),
    404: errorResponse('memorial_takedown.not_found'),
    409: errorResponse('memorial_takedown.already_decided · shown_changed · shown_unchanged'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
// Story 11b.5b — a named relative's own name removed from the family list at that person's request (`-428` PQ2 B; `-575`).
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/memorial-takedowns/drives/{poolId}/kinship-removals',
  summary: "Remove one name from the memorial's family list at that person's own request",
  description:
    '`memorial.takedown`; admin step-up `memorial_takedown_kinship_removal` (its own context — a take-down\'s step-up does not ' +
    'open it, nor the reverse); `Idempotency-Key` (the index is part of the key\'s scope). `shownSubmissionId` — the version the ' +
    'operator was looking at; `index` — the entry\'s position as the drive view lists it; `callerAskedForOwnName: true`. Removes ' +
    'ONE entry of the version shown (a marker — the stored list is never rewritten); the name leaves the page within about 5 ' +
    'minutes, with no trace. Nothing about the caller is recorded.',
  tags: ['memorial-takedown'],
  request: {
    params: takedownPariwar.extend({ poolId: z.string().uuid() }),
    body: { content: jsonOf(MemorialTakedownKinshipRemovalInputSchema), required: true },
  },
  responses: {
    201: { description: 'Removed', content: jsonOf(MemorialTakedownKinshipRemovalComponent) },
    400: errorResponse('Invalid input — `callerAskedForOwnName` not `true`, or an extra key'),
    403: errorResponse('Missing memorial.takedown, or the step-up'),
    404: errorResponse('memorial_takedown.not_found — nothing shown, or the member erased'),
    409: errorResponse('memorial_takedown.shown_changed · memorial_takedown.kinship_entry_not_shown'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 12.2 — the admin module surface (`2026-11-01-433`) ─────────────────────────────────────────────────────────────
// Every route is `module.manage` (pariwar dimension; `pariwar_admin` + super_admin). Writes need `Idempotency-Key`; ids are
// SERVER-minted. Publish ALSO needs the admin step-up `module_publish` and a NON-author (the tone gate). Nothing reaches a
// member from these routes (the shelf is Story 12.3's).
const {
  CreateModulePartnerRequest: CreateModulePartnerRequestSchema,
  AuthorModuleRequest: AuthorModuleRequestSchema,
  PublishModuleRequest: PublishModuleRequestSchema,
  WithdrawModuleRequest: WithdrawModuleRequestSchema,
  ModuleListQuery: ModuleListQuerySchema,
  ModulePartnerListQuery: ModulePartnerListQuerySchema,
  ModulePartnerResponse: ModulePartnerResponseSchema,
  ModulePartnerListResponse: ModulePartnerListResponseSchema,
  ModuleScopeOptionsResponse: ModuleScopeOptionsResponseSchema,
  ModuleListResponse: ModuleListResponseSchema,
  ModuleDetailResponse: ModuleDetailResponseSchema,
  AuthorModuleResponse: AuthorModuleResponseSchema,
  PublishModuleResponse: PublishModuleResponseSchema,
  WithdrawModuleResponse: WithdrawModuleResponseSchema,
  RecordPartnerFormTotalsRequest: RecordPartnerFormTotalsRequestSchema,
  RecordPartnerFormTotalsResponse: RecordPartnerFormTotalsResponseSchema,
} = await import('../src/modules/index.js');
const ModulePartnerComponent = ModulePartnerResponseSchema.openapi('ModulePartner');
const ModulePartnerListComponent = ModulePartnerListResponseSchema.openapi('ModulePartnerList');
const ModuleScopeOptionsComponent = ModuleScopeOptionsResponseSchema.openapi('ModuleScopeOptions');
const ModuleListComponent = ModuleListResponseSchema.openapi('ModuleList');
const ModuleDetailComponent = ModuleDetailResponseSchema.openapi('ModuleDetail');
const AuthorModuleComponent = AuthorModuleResponseSchema.openapi('AuthorModuleResult');
const PublishModuleComponent = PublishModuleResponseSchema.openapi('PublishModuleResult');
const WithdrawModuleComponent = WithdrawModuleResponseSchema.openapi('WithdrawModuleResult');
const RecordPartnerFormTotalsComponent = RecordPartnerFormTotalsResponseSchema.openapi('RecordPartnerFormTotalsResult');
const modulesPariwar = z.object({ pariwarId: z.string().uuid() });
const modulesModule = modulesPariwar.extend({ moduleId: z.string().uuid() });
// 12.2 review RB3: the two refusals of the guard ahead of `module.manage`, on EVERY route — the admin session gate
// (`requireAdminSession`) and the scope hook (no grant in this Pariwar: 404, so a tenant cannot be probed). Every route
// validates its path params (and a query / body where it has one) BEFORE those hooks, so a malformed `pariwarId` /
// `moduleId` or an out-of-range `limit` is 400 `request.validation` on every route, signed in or not (review PT15). The 409 lists
// were checked against `mapModuleError` and are complete: author's `module.concurrent_change` is unreachable (the genesis
// maps its 23505 to `module.already_exists`), `module.already_exists` needs a server-minted id to collide (QE18), and
// withdraw's `module.archive_not_allowed` has no guard for `trustee_archived`.
const modulesNoSession = errorResponse('No admin session · auth.session_required · auth.session_expired');
const modulesNoGrant = 'No grant for this Pariwar (pariwar.not_found — the scope hook; distinct from the 403)';
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/modules',
  summary: "The Pariwar's partner modules, newest first (cursor)",
  description:
    '`module.manage`. `?state=`, `?limit=` (1–200, default 50), `?cursor=` (the previous page\'s opaque `next_cursor`; a malformed ' +
    'one is 400 `module.cursor_invalid`).',
  tags: ['modules'],
  request: { params: modulesPariwar, query: ModuleListQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(ModuleListComponent) },
    400: errorResponse('Invalid input · module.cursor_invalid'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(modulesNoGrant),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/modules/scope-options',
  summary: 'The places a module audience may name',
  description:
    '`module.manage`. The geo tree in force (states; districts with their state), or — with no tree — the listed workplace ' +
    'districts (at most 200, `districts_truncated`). A value over 120 characters is offered as unusable, never truncated.',
  tags: ['modules'],
  request: { params: modulesPariwar },
  responses: {
    200: { description: 'The options', content: jsonOf(ModuleScopeOptionsComponent) },
    400: errorResponse('Invalid input'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(modulesNoGrant),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/modules/partners',
  summary: "The Pariwar's partners, A–Z",
  description: '`module.manage`. `?limit=` 1–200 (default 200); no cursor.',
  tags: ['modules'],
  request: { params: modulesPariwar, query: ModulePartnerListQuerySchema },
  responses: {
    200: { description: 'The partners', content: jsonOf(ModulePartnerListComponent) },
    400: errorResponse('Invalid input'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(modulesNoGrant),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/modules/partners',
  summary: 'Register a partner',
  description:
    '`module.manage`; `Idempotency-Key`. The id is server-minted; a replay returns the same partner. The English name is unique ' +
    'per Pariwar ignoring case; the Hindi name must hold Hindi text.',
  tags: ['modules'],
  request: { params: modulesPariwar, body: { content: jsonOf(CreateModulePartnerRequestSchema), required: true } },
  responses: {
    201: { description: 'Registered', content: jsonOf(ModulePartnerComponent) },
    400: errorResponse('Invalid input · module.idempotency_key_required'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(modulesNoGrant),
    409: errorResponse('module_partner.name_taken · module.idempotency_in_progress'),
    422: errorResponse('module_partner.name_invalid'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/modules',
  summary: 'Author a module as a draft',
  description:
    '`module.manage`; `Idempotency-Key`. The id is server-minted; a replay returns the same id. Every audience value must be a ' +
    'recorded place of the Pariwar (the geo tree, or with no tree the listed workplace districts); `state` needs a tree with ' +
    'states. The draft is immutable — a correction is a withdraw and a new draft.',
  tags: ['modules'],
  request: { params: modulesPariwar, body: { content: jsonOf(AuthorModuleRequestSchema), required: true } },
  responses: {
    201: { description: 'The draft', content: jsonOf(AuthorModuleComponent) },
    400: errorResponse('Invalid input · module.idempotency_key_required'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(modulesNoGrant),
    409: errorResponse('module.idempotency_in_progress'),
    422: errorResponse(
      'module.manifest_invalid · module.window_ended · module.partner_unknown · module.state_scope_requires_geo_tree · module.scope_value_unknown',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/modules/{moduleId}',
  summary: 'One module (admin shape)',
  description:
    '`module.manage`. The manifest, the partner names, the author, `authored_by_viewer`, the publication (or null) and ' +
    '`lead_count`.',
  tags: ['modules'],
  request: { params: modulesModule },
  responses: {
    200: { description: 'The module', content: jsonOf(ModuleDetailComponent) },
    400: errorResponse('Invalid input'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(`${modulesNoGrant} · module.not_found`),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/modules/{moduleId}/publish',
  summary: 'Publish a draft (a non-author, with step-up)',
  description:
    '`module.manage`; `Idempotency-Key`; admin step-up `module_publish`. Three ticks, each `true`, and the publisher\'s ' +
    '`lead_route` (Story 12.5b — it must equal the offer\'s, else 409 `module.lead_route_mismatch` with no write). The publisher ' +
    'must not be the author (409 `tone_review.required`). A start date in the future schedules the module (`module.scheduled`); ' +
    'otherwise it goes live (`module.activated`).',
  tags: ['modules'],
  request: { params: modulesModule, body: { content: jsonOf(PublishModuleRequestSchema), required: true } },
  responses: {
    200: { description: 'Published', content: jsonOf(PublishModuleComponent) },
    400: errorResponse('Invalid input · module.idempotency_key_required'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage, or the step-up (auth.step_up_required)'),
    404: errorResponse(`${modulesNoGrant} · module.not_found`),
    409: errorResponse(
      'tone_review.required · module.not_draft · module.window_ended · module.lead_route_mismatch · module.already_published · module.concurrent_change · module.idempotency_in_progress',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/modules/{moduleId}/withdraw',
  summary: 'Withdraw a module',
  description:
    '`module.manage`; `Idempotency-Key`. Body `{}`. Archives a draft, scheduled or active module (`trustee_archived`). No step-up.',
  tags: ['modules'],
  request: { params: modulesModule, body: { content: jsonOf(WithdrawModuleRequestSchema), required: true } },
  responses: {
    200: { description: 'Withdrawn', content: jsonOf(WithdrawModuleComponent) },
    400: errorResponse('Invalid input · module.idempotency_key_required'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(`${modulesNoGrant} · module.not_found`),
    409: errorResponse('module.illegal_transition · module.concurrent_change · module.idempotency_in_progress'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
// Story 12.5b (`2026-11-22-489` QE12 (A); `-486` R3 B) — staff enter a partner's OWN totals for a `partner_form` offer.
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/modules/{moduleId}/partner-form-totals',
  summary: "Record a partner's totals for one period",
  description:
    "`module.manage`; `Idempotency-Key`. A period and 1–20 stages in the partner's order (a label and a whole number). A figure " +
    'below 5 is stored as "fewer than 5" — the number is never kept. Advisory; names no member. Only for an offer that uses the ' +
    "partner's own page (409 `module.not_partner_form`). A period that shares a day with a DIFFERENT period already entered is refused " +
    '(409 `module.partner_form_totals_overlap`, carrying that period\'s dates); the same period again is a correction.',
  tags: ['modules'],
  request: { params: modulesModule, body: { content: jsonOf(RecordPartnerFormTotalsRequestSchema), required: true } },
  responses: {
    201: { description: 'Recorded', content: jsonOf(RecordPartnerFormTotalsComponent) },
    400: errorResponse('Invalid input · module.idempotency_key_required'),
    401: modulesNoSession,
    403: errorResponse('Missing module.manage'),
    404: errorResponse(`${modulesNoGrant} · module.not_found`),
    409: errorResponse('module.not_partner_form · module.partner_form_totals_overlap · module.idempotency_in_progress'),
    422: errorResponse('module.partner_form_totals_invalid'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.1 — register a FIELD WORKER (`2026-11-03-441` / `-442`) ──────────────────────────────────────────────────────
// ONE route, gated on `field_worker.register` at the DISTRICT dimension (the body's reporting district): held by
// `district_admin` (its own district) and `pariwar_admin` (any district of its Pariwar — the fill-in) + super_admin. The worker's
// row and their 6-digit attribution code are written in ONE transaction; the 201 carries ⛔ code (QE22 — it is read only after
// approval, through Story 13.1a's audited code route below or 13.1b's SMS). The body is shape-only (400 `request.validation` runs BEFORE the guards); the content rules
// are 422s. Nothing here reaches a member.
const {
  RegisterFieldWorkerRequest: RegisterFieldWorkerRequestSchema,
  RegisterFieldWorkerResponse: RegisterFieldWorkerResponseSchema,
} = await import('../src/field-workers/index.js');
const RegisterFieldWorkerComponent = RegisterFieldWorkerResponseSchema.openapi('RegisterFieldWorkerResult');
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers',
  summary: 'Register a field worker and allocate their attribution code',
  description:
    '`field_worker.register` (district dimension — the body\'s `district`, the worker\'s REPORTING district, compared byte for byte); ' +
    '`Idempotency-Key`. The id is server-minted; a replay returns the recorded response. The reporting district (`district`) must be ' +
    'a LISTED district of the Pariwar (the geo tree in ' +
    'force, or with no tree the listed workplace districts). The worker starts `pending_kyc`; the code is allocated in the same ' +
    'transaction and is NOT returned.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), body: { content: jsonOf(RegisterFieldWorkerRequestSchema), required: true } },
  responses: {
    201: { description: 'Registered (pending_kyc)', content: jsonOf(RegisterFieldWorkerComponent) },
    400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
    401: errorResponse('No admin session · auth.session_required · auth.session_expired'),
    403: errorResponse('Missing field_worker.register'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found — the scope hook; distinct from the 403)'),
    409: errorResponse(
      'field_worker.mobile_already_registered · field_worker.number_previously_ended (Story 13.1f: ENDED records of this Pariwar hold the ' +
        'number — `details.previous_endings[]` = their id, end date and reason, information only; re-submit with `previous_endings_seen: ' +
        'true`, and optionally `link_to` one of them) · admin.display_name_missing · field_worker.idempotency_in_progress · ' +
        'field_worker.number_belongs_to_member (Story 13.3d: the number belongs to a member — any membership, any state, any Pariwar; no details) · ' +
        'field_worker.return_needs_panel_decision (Story 13.6: the number belongs to a worker ended, in ANY Pariwar, for `conduct` or ' +
        '`fraud_confirmed` — taken on again only by a decision of the Trustee Panel; answered AFTER this Pariwar\'s ' +
        '`number_previously_ended` line, so `previous_endings_seen` and `link_to` do not pass it; no details — ⛔ the reason, date or Pariwar)',
    ),
    422: errorResponse('field_worker.name_invalid · field_worker.mobile_invalid · field_worker.district_unknown · field_worker.link_invalid'),
    503: errorResponse('field_worker.code_allocation_exhausted'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.1a — APPROVE a field worker, read their code by hand, and the reads the screens need (`2026-11-04-446` AD5, `-447`) ──
// Three keys, all DISTRICT-dimension: `field_worker.approve` (pariwar_admin), `field_worker.read_code` and `field_worker.view`
// (district_admin for its own district, pariwar_admin for any) + super_admin. A per-worker route's target is the worker's CURRENT
// district (a pre-gate loader); an unknown worker, another Pariwar's or one outside the grant is the SAME 403 (no existence
// oracle). Every read of a name, a mobile or a code writes an audit line naming the officer BEFORE anything is released, and
// answers `Cache-Control: no-store`. Nothing here reaches a member.
const {
  FieldWorkerParams: FieldWorkerParamsSchema,
  ApproveFieldWorkerRequest: ApproveFieldWorkerRequestSchema,
  ApproveFieldWorkerResponse: ApproveFieldWorkerResponseSchema,
  FieldWorkerCodeResponse: FieldWorkerCodeResponseSchema,
  FieldWorkerListQuery: FieldWorkerListQuerySchema,
  FieldWorkerListResponse: FieldWorkerListResponseSchema,
  FieldWorkerIdentityResponse: FieldWorkerIdentityResponseSchema,
  FieldWorkerDistrictsResponse: FieldWorkerDistrictsResponseSchema,
} = await import('../src/field-workers/index.js');
const fieldWorkersNoSession = errorResponse('No admin session · auth.session_required · auth.session_expired');
const fieldWorkersNoGrant = errorResponse('No grant for this Pariwar (pariwar.not_found — the scope hook; distinct from the 403)');
const fieldWorkersDecrypt = {
  500: errorResponse('field_worker.identity_unreadable (a stored value cannot be read — an integrity fault; retry never helps)'),
  503: errorResponse('field_worker.decrypt_unavailable (the key service is unavailable — retry shortly)'),
};
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/districts',
  summary: "The Pariwar's recorded districts (for the field-worker screens' pickers)",
  description:
    'Session + a grant in this Pariwar; no permission key (district names are not personal data; each action is gated by its own ' +
    'route). The geo tree in force\'s district nodes, else the listed workplace districts — the same two sources registration ' +
    'checks. Sorted by UTF-16 code unit, exact values. `districts_truncated` is true past 200 listed districts (the screens then ' +
    'take an exact typed district).',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }) },
  responses: {
    200: { description: 'The districts', content: jsonOf(FieldWorkerDistrictsResponseSchema.openapi('FieldWorkerDistricts')) },
    401: fieldWorkersNoSession,
    404: fieldWorkersNoGrant,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers',
  summary: 'List field workers in one state (a keyset page, names decrypted)',
  description:
    '`field_worker.view` — at the district dimension against `district` when given (byte for byte), at the pariwar dimension when ' +
    'not (so a District Admin must name a district they hold). Ordered `created_at DESC, field_worker_id DESC`; `limit` 1–25 ' +
    '(default 20); `cursor` from the previous page. Each item carries the decrypted NAME and no mobile. One audit line naming the ' +
    'officer and the page\'s worker ids is written before any name is decrypted. `code_sms_status` says what became of the worker\'s ' +
    'code text, as of this read: `null` when there is no send row. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerListQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerListResponseSchema.openapi('FieldWorkerList')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.view for the named district (or, with no district, for the whole Pariwar)'),
    404: fieldWorkersNoGrant,
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}',
  summary: "One field worker's identity (name and full mobile decrypted)",
  description:
    '`field_worker.view` at the worker\'s CURRENT district. The list item plus the full normalised `mobile` and the approving ' +
    'officer\'s display name. One audit line naming the officer is written before the decrypt; a worker moved between the gate and ' +
    'the read is refused (409 field_worker.authorization_stale). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema },
  responses: {
    200: { description: 'The worker', content: jsonOf(FieldWorkerIdentityResponseSchema.openapi('FieldWorkerIdentity')) },
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.view for the worker\'s district — also an unknown worker or another Pariwar\'s (no existence oracle)'),
    404: fieldWorkersNoGrant,
    409: errorResponse('field_worker.authorization_stale'),
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/approve',
  summary: 'Approve a registered field worker (identity confirmed and activated, in one step)',
  description:
    '`field_worker.approve` (pariwar_admin) at the worker\'s CURRENT district; `Idempotency-Key` (the worker id is in its namespace). ' +
    'Body `{}`. Records `field_worker.kyc_completed` then `field_worker.activated` in ONE transaction, both carrying the verified ' +
    'authorization; the approving officer\'s display name is kept on the worker. A worker not awaiting approval is a 409.',
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(ApproveFieldWorkerRequestSchema), required: true } },
  responses: {
    200: { description: 'Approved (active)', content: jsonOf(ApproveFieldWorkerResponseSchema.openapi('ApproveFieldWorkerResult')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.approve for the worker\'s district — also an unknown worker or another Pariwar\'s'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.not_found (a lost race only)'),
    409: errorResponse(
      'field_worker.illegal_transition · field_worker.authorization_stale · field_worker.idempotency_in_progress · admin.display_name_missing · ' +
        'field_worker.return_needs_panel_decision (Story 13.6: the worker\'s number belongs to another worker ended, in ANY Pariwar, for ' +
        '`conduct` or `fraud_confirmed` — approved only after a decision of the Trustee Panel; no details)',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/code',
  summary: "Read an ACTIVE field worker's code, to read it out to them",
  description:
    '`field_worker.read_code` at the worker\'s CURRENT district. Only while the worker is `active` (409 field_worker.code_not_available ' +
    'otherwise, with `current_state` in the details, and no audit line). One audit line naming the officer is written before the code ' +
    'is released; the worker row is held (FOR SHARE) across the check and the read. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema },
  responses: {
    200: { description: 'The code', content: jsonOf(FieldWorkerCodeResponseSchema.openapi('FieldWorkerCode')) },
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_code for the worker\'s district — also an unknown worker or another Pariwar\'s'),
    404: fieldWorkersNoGrant,
    409: errorResponse('field_worker.code_not_available · field_worker.authorization_stale'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.1c — MOVE a field worker directly, SUSPEND, REACTIVATE, END them, and read their LOG (`2026-11-07-453` AD5 / AD6 / AD7;
// keys confirmed by the Panel, `-454` Q7 A) ─────────────────────────────────────────────────────────────────────────────────────────
// Five keys, all DISTRICT-dimension at the worker's CURRENT district (a pre-gate loader; an unknown worker, another Pariwar's or one
// outside the grant is the SAME 403): `field_worker.move` (pariwar_admin), `field_worker.suspend` / `.reactivate` / `.terminate` /
// `.read_log` (district_admin for its own district, pariwar_admin for any) + super_admin. Each write takes an `Idempotency-Key` (the
// worker id is in its namespace), records ONE event carrying the verified authorization and ONE audit line (action = the event type)
// naming the officer, and answers the worker as the act left it — ⛔ a name, a mobile or a code. Nothing here reaches a member.
const {
  MoveFieldWorkerRequest: MoveFieldWorkerRequestSchema,
  SuspendFieldWorkerRequest: SuspendFieldWorkerRequestSchema,
  ReactivateFieldWorkerRequest: ReactivateFieldWorkerRequestSchema,
  TerminateFieldWorkerRequest: TerminateFieldWorkerRequestSchema,
  FieldWorkerLifecycleResult: FieldWorkerLifecycleResultSchema,
  FieldWorkerLogQuery: FieldWorkerLogQuerySchema,
  FieldWorkerLog: FieldWorkerLogSchema,
} = await import('../src/field-workers/index.js');
const FieldWorkerLifecycleComponent = FieldWorkerLifecycleResultSchema.openapi('FieldWorkerLifecycleResult');
/** Appended to each write's description - the header is required, and the worker id is in its namespace (13.1a TR6; review CR14). */
const fieldWorkerActNote =
  ' Send an `Idempotency-Key` header (1-200 characters; the worker id is in its namespace): a replay returns the first 200.';
const fieldWorkerActWrite = (key: string, extra409: string) => ({
  400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
  401: fieldWorkersNoSession,
  403: errorResponse(`Missing ${key} for the worker's district — also an unknown worker or another Pariwar's`),
  404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.not_found (a lost race only)'),
  409: errorResponse(`field_worker.illegal_transition · field_worker.authorization_stale · field_worker.idempotency_in_progress${extra409}`),
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/move',
  summary: "Move a field worker to another reporting district (a Pariwar Admin's direct move)",
  description:
    '`field_worker.move` (pariwar_admin) at the worker\'s CURRENT district. `from_district` is the district the screen showed: a worker ' +
    'moved meanwhile is refused (409 field_worker.authorization_stale — reload). Records `field_worker.posted`; the worker\'s state, ' +
    'reason, code and history are unchanged. A waiting, active or suspended worker can be moved; an ended one cannot.' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(MoveFieldWorkerRequestSchema), required: true } },
  responses: {
    200: { description: 'Moved', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite('field_worker.move', ' · field_worker.district_unchanged'),
    422: errorResponse('field_worker.district_unknown (not a recorded district of the Pariwar)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/suspend',
  summary: 'Suspend an active field worker',
  description:
    '`field_worker.suspend` at the worker\'s CURRENT district. Reason `under_review` or `at_worker_request`. Records ' +
    '`field_worker.suspended`; while suspended the worker\'s code cannot be read by hand. What a signup on the code earns meanwhile depends on the ' +
    'reason (the credit recorder\'s rule, `-454` Q6 C) and is not decided here.' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(SuspendFieldWorkerRequestSchema), required: true } },
  responses: {
    200: { description: 'Suspended', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite('field_worker.suspend', ''),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/reactivate',
  summary: 'Reactivate a suspended field worker',
  description:
    '`field_worker.reactivate` at the worker\'s CURRENT district. Body `{}`. Records `field_worker.reactivated`; the reason is cleared.' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(ReactivateFieldWorkerRequestSchema), required: true } },
  responses: {
    200: { description: 'Reactivated', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite('field_worker.reactivate', ''),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/terminate',
  summary: 'End a field worker (left, stopped working, registered by mistake, died, conduct, fraud confirmed)',
  description:
    '`field_worker.terminate` at the worker\'s CURRENT district. Reason `left_voluntarily`, `inactive`, `registered_in_error`, ' +
    '`died`, `conduct` or `fraud_confirmed` (Story 13.6 — a person ended for `conduct` or `fraud_confirmed` is taken on again, in any ' +
    'Pariwar, only by a decision of the Trustee Panel); `ended_on` the last day (for `died`, the date of death), between the registration day and today in IST. Records ' +
    '`field_worker.terminated`, with who would hear an appeal against it fixed at the act (Story 13.1f). The worker\'s mobile can be ' +
    'registered again (after `conduct` or `fraud_confirmed`, only by a decision of the Trustee Panel — registering and approving ' +
    'answer 409 `field_worker.return_needs_panel_decision`; this route does not). A Pariwar Admin may undo an ending made by mistake (`…/undo-ending`); a worker may appeal it (`…/ending-appeals`). ' +
    'A waiting, active or suspended worker can be ended. `expected_state_event_version` is the worker\'s `state_event_version` as the ' +
    'officer\'s screen showed it: a worker changed since — or ended and then restored — is refused (409 `field_worker.state_changed`), so a ' +
    'stale screen cannot end them again.' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(TerminateFieldWorkerRequestSchema), required: true } },
  responses: {
    200: { description: 'Ended', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite('field_worker.terminate', ' · field_worker.state_changed'),
    422: errorResponse('field_worker.ended_on_invalid (not a real date, in the future, or before the registration day — IST)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/log',
  summary: "A field worker's log — everything that has happened to their record",
  description:
    '`field_worker.read_log` at the worker\'s CURRENT district. The worker\'s whole event stream in `event_version` order — including ' +
    'events from districts they were in before — each with its type, time, the officer (their CURRENT display name, `null` if none is ' +
    'recorded), role, key, grant, target district, reason, districts and `ended_on`. `after` + `limit` page it (default 50; an over-cap ' +
    '`limit` is clamped to 100). No name, mobile or code; no decrypt and no audit line. `record` (Story 13.1f): an EARLIER record reached ' +
    'by following the registration link from this worker, read only if the officer may read that record\'s own district (else a bare ' +
    '403 with no details). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, query: FieldWorkerLogQuerySchema },
  responses: {
    200: { description: 'A page of the log', content: jsonOf(FieldWorkerLogSchema.openapi('FieldWorkerLog')) },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_log for the worker\'s district — also an unknown worker or another Pariwar\'s'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.not_found (a lost race only)'),
    409: errorResponse('field_worker.authorization_stale (the worker moved out of the gate\'s district meanwhile — reload)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.1d — a District Admin's MOVE REQUEST for a field worker, its answer, its escalation, and the officers' NOTICES
// (`2026-11-08-458` AD5 / AD6 / AD9 / AD10, as amended by `-460`; keys confirmed by the Panel, `-459` Q1 A) ───────────────────────────
// Four keys, all DISTRICT-dimension: `field_worker.request_move` and `field_worker.answer_move_request` (district_admin — either end
// opens, the OTHER end answers, never the opener), `field_worker.settle_move_request` (pariwar_admin — close an escalated request),
// `field_worker.read_move_requests` (both). A missing or foreign request is the SAME 403 for everyone. The notices need no key: they
// are the officer's own rows. ⛔ A mobile or a code anywhere; the worker's NAME only in the audited reads.
const {
  FieldWorkerMoveRequestParams: FieldWorkerMoveRequestParamsSchema,
  OpenFieldWorkerMoveRequestRequest: OpenFieldWorkerMoveRequestRequestSchema,
  FieldWorkerMoveRequestActRequest: FieldWorkerMoveRequestActRequestSchema,
  RefuseFieldWorkerMoveRequestRequest: RefuseFieldWorkerMoveRequestRequestSchema,
  FieldWorkerMoveRequestResult: FieldWorkerMoveRequestResultSchema,
  FieldWorkerMoveRequestListQuery: FieldWorkerMoveRequestListQuerySchema,
  FieldWorkerMoveRequestPage: FieldWorkerMoveRequestPageSchema,
  FieldWorkerMoveRequestDetail: FieldWorkerMoveRequestDetailSchema,
  FieldWorkerNoticeListQuery: FieldWorkerNoticeListQuerySchema,
  FieldWorkerNoticePage: FieldWorkerNoticePageSchema,
  MarkFieldWorkerNoticesSeenRequest: MarkFieldWorkerNoticesSeenRequestSchema,
} = await import('../src/field-workers/index.js');
const FieldWorkerMoveRequestResultComponent = FieldWorkerMoveRequestResultSchema.openapi('FieldWorkerMoveRequestResult');
const moveRequestActNote =
  ' Send an `Idempotency-Key` header (1-200 characters; scoped to this request — when opening, to the worker): a replay returns the first answer.';
const moveRequestWrite = (
  key: string,
  extra409: string,
  // What the gate cannot tell from a missing one: an unknown request (the acts) or an unknown worker (the open) is 403 for everyone.
  opts: { unknown: string; lost: string } = {
    unknown: 'an unknown request',
    lost: ' · field_worker.move_request_not_found (a request lost in a race only — an unknown one is 403)',
  },
) => ({
  400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
  401: fieldWorkersNoSession,
  403: errorResponse(`Missing ${key} for the district this act needs — also ${opts.unknown} or another Pariwar's`),
  404: errorResponse(`No grant for this Pariwar (pariwar.not_found)${opts.lost}`),
  409: errorResponse(
    `field_worker.move_request_not_open · field_worker.idempotency_in_progress · field_worker.stream_conflict (changed at the same time — reload and try again)${extra409}`,
  ),
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/move-requests',
  summary: 'Ask the District Admin at the other end to take on or release a field worker',
  description:
    '`field_worker.request_move` (district_admin) at the END the officer holds — the worker\'s current district or the one they ask to ' +
    'join. `from_district` is the worker\'s district as the screen showed it (a worker moved meanwhile is 409 authorization_stale). The ' +
    'District Admins of the other end are told; if none other works there, the request goes to the Pariwar Admin at once (`state: ' +
    'escalated`). One open request per worker. The worker does not move until the other end accepts.' +
    moveRequestActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(OpenFieldWorkerMoveRequestRequestSchema), required: true } },
  responses: {
    201: { description: 'Opened (pending, or escalated at once)', content: jsonOf(FieldWorkerMoveRequestResultComponent) },
    ...moveRequestWrite(
      'field_worker.request_move',
      ' · field_worker.move_request_open · field_worker.illegal_transition · field_worker.authorization_stale · field_worker.district_unchanged',
      { unknown: 'an unknown worker', lost: '' },
    ),
    422: errorResponse('field_worker.district_unknown (not a recorded district of the Pariwar)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
for (const [act, key, summary, description, extra409] of [
  [
    'accept',
    'field_worker.answer_move_request',
    'Accept a move request (the District Admin at the other end)',
    '`field_worker.answer_move_request` (district_admin) at the request\'s OTHER end — never the officer who opened it. Moves the worker ' +
      '(`field_worker.posted`) and records the acceptance in one transaction; the opener is told, and reminded to tell the worker. Body `{}`.',
    ' · field_worker.move_request_same_officer · field_worker.authorization_stale',
  ],
  [
    'withdraw',
    'field_worker.request_move',
    'Withdraw a move request (the officer who opened it)',
    '`field_worker.request_move` at the opener\'s end; only the officer who opened it, while it is pending or with the Pariwar Admin. Body `{}`.',
    ' · field_worker.move_request_not_opener',
  ],
  [
    'close',
    'field_worker.settle_move_request',
    'Close a move request that has gone to the Pariwar Admin, without a move',
    '`field_worker.settle_move_request` (pariwar_admin). An escalated request only; to settle it by moving the worker, move them directly ' +
      '(which closes the request as superseded). Body `{}`.',
    '',
  ],
] as const) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/p/{pariwarId}/field-workers/move-requests/{moveRequestId}/${act}`,
    summary,
    description: description + moveRequestActNote,
    tags: ['field-workers'],
    request: { params: FieldWorkerMoveRequestParamsSchema, body: { content: jsonOf(FieldWorkerMoveRequestActRequestSchema), required: true } },
    responses: {
      200: { description: 'Done', content: jsonOf(FieldWorkerMoveRequestResultComponent) },
      ...moveRequestWrite(key, extra409),
      // An acceptance moves the worker, so the destination is judged against the list NOW (QE17) — a request can wait up to 7 days.
      ...(act === 'accept'
        ? { 422: errorResponse('field_worker.district_unknown (the destination is no longer a recorded district of the Pariwar — nothing changed; the request stays pending)') }
        : {}),
    } as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/move-requests/{moveRequestId}/refuse',
  summary: 'Refuse a move request, with a reason from the fixed list',
  description:
    '`field_worker.answer_move_request` (district_admin) at the request\'s OTHER end — never the opener. `reason_code` is one of ' +
    '`no_capacity`, `work_not_needed_here`, `request_incomplete`, `other` (never free text). The worker stays; the opener and the ' +
    'Pariwar Admins are told.' +
    moveRequestActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerMoveRequestParamsSchema, body: { content: jsonOf(RefuseFieldWorkerMoveRequestRequestSchema), required: true } },
  responses: {
    200: { description: 'Refused', content: jsonOf(FieldWorkerMoveRequestResultComponent) },
    ...moveRequestWrite('field_worker.answer_move_request', ' · field_worker.move_request_same_officer · field_worker.authorization_stale'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/move-requests',
  summary: 'Move requests — a district\'s (either end), or the whole Pariwar\'s',
  description:
    '`field_worker.read_move_requests` at `district` (a District Admin of it), or — with no district — at the Pariwar (a Pariwar Admin). ' +
    '`state` `open` (pending, escalated) or `closed` — EVERY final state (accepted, refused, withdrawn, closed, superseded). Each item carries the worker\'s NAME, decrypted behind ONE audit line per page ' +
    'naming the workers on it; never the mobile. `limit` 1-25 (default 20; an over-cap value is clamped). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerMoveRequestListQuerySchema },
  responses: {
    200: { description: 'A page of requests', content: jsonOf(FieldWorkerMoveRequestPageSchema.openapi('FieldWorkerMoveRequestPage')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_move_requests for the district (or the Pariwar, with no district)'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/move-requests/{moveRequestId}',
  summary: 'One move request — its history, and the worker\'s name and work history',
  description:
    '`field_worker.read_move_requests` at either end of the request. The request\'s events in order, and the worker: their name, current ' +
    'state, when they registered and started, each district with its dates and each suspension\'s dates — never a reason, an officer\'s ' +
    'name, the mobile or the code (decision 2026-11-08-460). `members_onboarded` is `null` until it can be counted. ONE audit line per ' +
    'view, written before the name is decrypted. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerMoveRequestParamsSchema },
  responses: {
    200: { description: 'The request', content: jsonOf(FieldWorkerMoveRequestDetailSchema.openapi('FieldWorkerMoveRequestDetail')) },
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_move_requests at either end — also an unknown request or another Pariwar\'s'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/notices',
  summary: 'The officer\'s own field-worker notices, newest first',
  description:
    'No key — the officer\'s own rows only (a signed-in admin of the Pariwar). Ids, districts and codes; never a name. `limit` 1-100 ' +
    '(default 50; an over-cap value is clamped). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerNoticeListQuerySchema },
  responses: {
    200: { description: 'A page of notices', content: jsonOf(FieldWorkerNoticePageSchema.openapi('FieldWorkerNoticePage')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/notices/seen',
  summary: 'Mark the officer\'s notices seen',
  description: 'No key. Sets `seen_at` once on each of the officer\'s OWN notices named; another officer\'s ids and unknown ids are ignored.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), body: { content: jsonOf(MarkFieldWorkerNoticesSeenRequestSchema), required: true } },
  responses: {
    204: { description: 'Marked' },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.1f — UNDO a mistaken ending, the APPEAL record, and the register route's shown number and link (`2026-11-16-464`; the
// Panel's `2026-11-17-465`: as built, except Q6 B — a slip undo is refused once the Panel has heard and refused the appeal) ──────────
// Four keys, DISTRICT-dimension at the worker's district: `field_worker.undo_ending` (pariwar_admin), `field_worker.hear_ending_appeal`
// (pariwar_admin — appeals heard by the Pariwar Admin), `field_worker.hear_ending_appeal_as_panel` (trustee_panel ONLY — a super admin
// derives it but never acts as the Panel), `field_worker.read_ending_appeals` (district_admin, pariwar_admin, trustee_panel). The hearer
// is fixed at the ending. ⛔ A mobile or a code anywhere; the worker's NAME only in the two audited lists.
const {
  UndoFieldWorkerEndingRequest: UndoFieldWorkerEndingRequestSchema,
  // Story 13.3e — the new number after an appeal allowed on a member's number.
  GiveFieldWorkerNewNumberRequest: GiveFieldWorkerNewNumberRequestSchema,
  FieldWorkerEndingAppealParams: FieldWorkerEndingAppealParamsSchema,
  LodgeFieldWorkerEndingAppealRequest: LodgeFieldWorkerEndingAppealRequestSchema,
  DecideFieldWorkerEndingAppealRequest: DecideFieldWorkerEndingAppealRequestSchema,
  WithdrawFieldWorkerEndingAppealRequest: WithdrawFieldWorkerEndingAppealRequestSchema,
  FieldWorkerEndingAppeal: FieldWorkerEndingAppealSchema,
  DecideFieldWorkerEndingAppealResponse: DecideFieldWorkerEndingAppealResponseSchema,
  FieldWorkerEndingAppealListQuery: FieldWorkerEndingAppealListQuerySchema,
  FieldWorkerEndingAppealPage: FieldWorkerEndingAppealPageSchema,
  FieldWorkerAppealEligibleQuery: FieldWorkerAppealEligibleQuerySchema,
  FieldWorkerAppealEligiblePage: FieldWorkerAppealEligiblePageSchema,
  FieldWorkerEndingAppealsOfQuery: FieldWorkerEndingAppealsOfQuerySchema,
  FieldWorkerEndingAppealsOf: FieldWorkerEndingAppealsOfSchema,
  FIELD_WORKER_ENDING_APPEAL_LIST_MAX_LIMIT: APPEAL_LIST_MAX,
  FIELD_WORKER_ENDING_APPEAL_LIST_DEFAULT_LIMIT: APPEAL_LIST_DEFAULT,
} = await import('../src/field-workers/index.js');
const FieldWorkerEndingAppealComponent = FieldWorkerEndingAppealSchema.openapi('FieldWorkerEndingAppeal');
const appealActNote = ' Send an `Idempotency-Key` header (1-200 characters; scoped to this appeal — when lodging, to the worker): a replay returns the first answer.';
const appealWrite = (extra409: string) => ({
  400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
  401: fieldWorkersNoSession,
  403: errorResponse("Missing the hear key matching the appeal's hearer — also an unknown appeal or worker, or another Pariwar's"),
  404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  409: errorResponse(`field_worker.appeal_wrong_hearer · field_worker.idempotency_in_progress${extra409}`),
  422: errorResponse('field_worker.appeal_date_invalid (not a real date, or outside its IST bounds)'),
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/undo-ending',
  summary: 'Undo an ending made by mistake (a Pariwar Admin)',
  description:
    '`field_worker.undo_ending` (pariwar_admin) at the worker\'s district. `expected_ending_version` is the worker\'s `state_event_version` ' +
    'as the screen showed it (409 field_worker.ending_changed if they were undone and ended again since). Records ' +
    '`field_worker.ending_undone`: the worker returns as they were before the ending — the same state, suspension reason, district and ' +
    'code. An open appeal on the ending closes as no longer needed. Refused while another live registration holds the worker\'s number ' +
    '(409 field_worker.number_registered_again), and once the Trustee Panel has heard and REFUSED an appeal on this ending (409 ' +
    'field_worker.appeal_refused_by_panel — decision 2026-11-17-465 Q6 B: only a new decision of the Panel restores the worker).' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(UndoFieldWorkerEndingRequestSchema), required: true } },
  responses: {
    200: { description: 'Undone', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite(
      'field_worker.undo_ending',
      ' · field_worker.ending_changed · field_worker.number_registered_again · field_worker.appeal_refused_by_panel · field_worker.number_belongs_to_member (Story 13.3d: the worker\'s number now belongs to a member)',
    ),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
// Story 13.3e (the Panel's `2026-12-09-571` item 2, widened by `-573` Q3 B; `-572` QE2–QE6) — key `field_worker.give_new_number`
// (pariwar_admin + derived super_admin), DISTRICT-dimension at the worker's district.
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/new-number',
  summary: 'Give a worker a new mobile number after an appeal allowed on a member\'s number (brings them back)',
  description:
    '`field_worker.give_new_number` (pariwar_admin; a super admin too — decision 2026-12-09-573 Q3 B) at the worker\'s district. Only for an ' +
    'ENDED worker whose appeal against their CURRENT ending was allowed while their mobile number belonged to a member (the appeal\'s ' +
    '`awaits_new_number`; else 409 field_worker.new_number_not_awaited). `expected_ending_version` is the worker\'s `state_event_version` ' +
    'as the screen showed it. The new number passes the number checks of a registration: a valid Indian mobile (422), not a ' +
    'member\'s (409 field_worker.number_belongs_to_member — any membership, any Pariwar), not another live worker\'s in this Pariwar (409 ' +
    'field_worker.mobile_already_registered). Records `field_worker.ending_undone` (cause `appeal_allowed_new_number`): the worker returns ' +
    'on the SAME record as they were before the ending — the same state, suspension reason, district and code — on the new number; their ' +
    'worker-app sign-in moves to the new number and every saved sign-in is deleted. Nothing is sent to the worker. The response carries ' +
    'no name, number or code. A retry with a different number needs a fresh `Idempotency-Key`: the store keeps no body fingerprint, so the same key ' +
    'replays the first 200 whatever the body says.' +
    fieldWorkerActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(GiveFieldWorkerNewNumberRequestSchema), required: true } },
  responses: {
    200: { description: 'Brought back on the new number', content: jsonOf(FieldWorkerLifecycleComponent) },
    ...fieldWorkerActWrite(
      'field_worker.give_new_number',
      ' · field_worker.ending_changed · field_worker.new_number_not_awaited · field_worker.number_belongs_to_member · field_worker.mobile_already_registered',
    ),
    422: errorResponse('field_worker.mobile_invalid (not a valid Indian mobile number)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/ending-appeals',
  summary: "Record a worker's appeal against their ending (the hearer records it)",
  description:
    'The hear key matching the hearer fixed at the CURRENT ending: `field_worker.hear_ending_appeal` (the Pariwar Admin) or ' +
    '`field_worker.hear_ending_appeal_as_panel` (a trustee, signed in as themselves). `expected_ending_version` names the ending appealed; ' +
    '`received_on` the day the worker appealed (not after today, not before their registration day — IST); `received_via` `phone` or ' +
    '`in_person`. No grounds or notes are recorded. One open appeal per worker; one appeal per ending (a heard one bars another — refused, or allowed and waiting for a new number).' +
    appealActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, body: { content: jsonOf(LodgeFieldWorkerEndingAppealRequestSchema), required: true } },
  responses: {
    201: { description: 'Lodged (open)', content: jsonOf(FieldWorkerEndingAppealComponent) },
    ...appealWrite(' · field_worker.illegal_transition · field_worker.ending_changed · field_worker.appeal_open · field_worker.appeal_already_decided'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/ending-appeals/{appealId}/decide',
  summary: 'Allow or refuse an appeal (the hearer)',
  description:
    'The hear key matching the appeal\'s hearer; never the officer who ended the worker. `allowed` restores the worker as they were in the ' +
    'same transaction — refused while another live registration holds the number (the appeal stays open); but when the worker\'s number ' +
    'now belongs to a member (Story 13.3e — decision 2026-12-09-571) the appeal is RECORDED as allowed and the worker stays ended ' +
    '(`worker: null`, `appeal.awaits_new_number: true`) until a Pariwar Admin gives them a new number (`…/new-number`). `refused` leaves ' +
    'the worker ended. `decided_on` between `received_on` and today (IST).' +
    appealActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerEndingAppealParamsSchema, body: { content: jsonOf(DecideFieldWorkerEndingAppealRequestSchema), required: true } },
  responses: {
    200: { description: 'Decided', content: jsonOf(DecideFieldWorkerEndingAppealResponseSchema.openapi('DecideFieldWorkerEndingAppealResult')) },
    ...appealWrite(' · field_worker.appeal_not_open · field_worker.appeal_decider_is_ender · field_worker.number_registered_again'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/ending-appeals/{appealId}/withdraw',
  summary: 'Record that the worker withdrew their appeal (the hearer)',
  description: 'The hear key matching the appeal\'s hearer; never the officer who ended the worker. A withdrawn appeal counts for nothing — a new one may be lodged.' + appealActNote,
  tags: ['field-workers'],
  request: { params: FieldWorkerEndingAppealParamsSchema, body: { content: jsonOf(WithdrawFieldWorkerEndingAppealRequestSchema), required: true } },
  responses: {
    200: { description: 'Withdrawn', content: jsonOf(FieldWorkerEndingAppealComponent) },
    ...appealWrite(' · field_worker.appeal_not_open · field_worker.appeal_decider_is_ender'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/ending-appeals',
  summary: "Appeals against endings — a district's, or the whole Pariwar's",
  description:
    '`field_worker.read_ending_appeals` at `district` (the worker\'s), or — with no district — at the Pariwar. A reader under the Trustee ' +
    'Panel role sees only appeals the Panel hears. Each item carries the worker\'s NAME, decrypted behind ONE audit line per page (an empty ' +
    `page writes none). \`limit\` 1-${APPEAL_LIST_MAX} (default ${APPEAL_LIST_DEFAULT}; an over-cap value is clamped). \`Cache-Control: no-store\`.`,
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerEndingAppealListQuerySchema },
  responses: {
    200: { description: 'A page of appeals', content: jsonOf(FieldWorkerEndingAppealPageSchema.openapi('FieldWorkerEndingAppealPage')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_ending_appeals for the district (or the Pariwar, with no district)'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/ending-appeals/eligible',
  summary: 'Ended workers the reader can record an appeal for',
  description:
    '`field_worker.read_ending_appeals`, the same district rule. Ended workers whose current ending has no open, refused or allowed appeal and whose ' +
    'hearer matches a hear key the reader holds (a super admin\'s derived Panel key does not count). Each carries the ending\'s version (what ' +
    `the lodge names) and the NAME, behind ONE audit line per page. \`limit\` 1-${APPEAL_LIST_MAX} (default ${APPEAL_LIST_DEFAULT}). \`Cache-Control: no-store\`.`,
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerAppealEligibleQuerySchema },
  responses: {
    200: { description: 'A page of ended workers', content: jsonOf(FieldWorkerAppealEligiblePageSchema.openapi('FieldWorkerAppealEligiblePage')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_ending_appeals for the district (or the Pariwar, with no district)'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/ending-appeals',
  summary: "One worker's appeals, newest first",
  description:
    '`field_worker.read_ending_appeals` at the worker\'s district; the Trustee Panel role sees only Panel-heard appeals. No name, no ' +
    `decrypt, no audit line. \`limit\` 1-${APPEAL_LIST_MAX} (default ${APPEAL_LIST_DEFAULT}). \`Cache-Control: no-store\`.`,
  tags: ['field-workers'],
  request: { params: FieldWorkerParamsSchema, query: FieldWorkerEndingAppealsOfQuerySchema },
  responses: {
    200: { description: "The worker's appeals", content: jsonOf(FieldWorkerEndingAppealsOfSchema.openapi('FieldWorkerEndingAppealsOf')) },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    403: errorResponse('Missing field_worker.read_ending_appeals for the worker\'s district — also an unknown worker or another Pariwar\'s'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.4 — "Members brought in" (decisions `2026-12-10-576` RP1–RP4, `2026-11-27-522` F3 A, `2026-12-10-577`, `2026-12-10-578`) ──
// Counts only — ⛔ money (no rate is ruled). "meets_all" = identity checked AND the joining fee paid within 30 days of Submit. Every
// read writes ONE audit line naming the officer before any name is decrypted; `Cache-Control: no-store`.
const {
  FieldWorkerBroughtInSummaryQuery: FieldWorkerBroughtInSummaryQuerySchema,
  FieldWorkerBroughtInSummary: FieldWorkerBroughtInSummarySchema,
  FieldWorkerBroughtInMembersParams: FieldWorkerBroughtInMembersParamsSchema,
  FieldWorkerBroughtInMembersQuery: FieldWorkerBroughtInMembersQuerySchema,
  FieldWorkerBroughtInMembersPage: FieldWorkerBroughtInMembersPageSchema,
  FieldWorkerAllocationFlagsPage: FieldWorkerAllocationFlagsPageSchema,
} = await import('../src/field-workers/index.js');
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/brought-in',
  summary: 'Members brought in — each field worker\'s counts (a keyset page), by district',
  description:
    '`field_worker.read_brought_in_counts` — at the district dimension against `district` when given (byte for byte), at the pariwar ' +
    'dimension when not (so a District Admin must name a district they hold). Workers in any state, `created_at DESC, field_worker_id ' +
    'DESC`; `limit` 1–25 (default 25); `cursor` from the previous page. First page only: the whole-Pariwar view adds `pariwar` and every ' +
    '`districts` row and `code_not_matched` (lines whose code had no holder when it was entered — in no total); the district view ' +
    'returns `pariwar: null`, `code_not_matched: null` and that district\'s row only. Later pages: all three null. Worker names are ' +
    'decrypted; the code is never shown here. `opens_member_lines` — whether the caller may open a worker\'s members (`field_worker.' +
    'read_brought_in`). One audit line (`field_worker.brought_in_summary_read`) naming the page\'s worker ids. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerBroughtInSummaryQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerBroughtInSummarySchema.openapi('FieldWorkerBroughtInSummary')) },
    400: errorResponse('Invalid input (request.validation — an empty district or a NUL) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_brought_in_counts for the named district (or, with none, the whole Pariwar)'),
    404: fieldWorkersNoGrant,
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/brought-in/allocation-flags',
  summary: 'The code-allocation flags (newest 200)',
  description:
    '`field_worker.read_brought_in` (Pariwar Admin, Super Admin) at the pariwar dimension. Each flag: its id, the attempts and the ' +
    'acting admin\'s display name — never the admin\'s id. Bounded at 200 (no paging); `at_limit` is true when exactly 200 came back ' +
    '(more cannot be told). One audit line (`field_worker.brought_in_flags_read`). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }) },
  responses: {
    200: { description: 'The flags', content: jsonOf(FieldWorkerAllocationFlagsPageSchema.openapi('FieldWorkerAllocationFlagsPage')) },
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_brought_in'),
    404: fieldWorkersNoGrant,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/brought-in',
  summary: 'Members brought in — one field worker\'s joined members (a keyset page)',
  description:
    '`field_worker.read_brought_in` (Pariwar Admin, Super Admin) at the pariwar dimension — a worker unknown here is 404 ' +
    '`field_worker.not_found`. The members who pressed Submit with the worker\'s code, newest Submit first; `status` filters by ' +
    'standing; `limit` 1–25 (default 25); a cursor is tied to its status and worker. Each line: name (null when erased after joining), ' +
    'district, the Submit day, whether and when the fee was paid, whether within 30 days, identity checked, first contribution (as ' +
    'information) and the standing — never a phone, an ID number, a document, a nominee or a health answer. Once per page: the ' +
    'worker\'s name and code (any state) and the Pariwar\'s name. One audit line (`field_worker.brought_in_members_read`) naming the ' +
    'page\'s attribution ids. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerBroughtInMembersParamsSchema, query: FieldWorkerBroughtInMembersQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerBroughtInMembersPageSchema.openapi('FieldWorkerBroughtInMembersPage')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_brought_in'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.not_found'),
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.6 — the patterns to check about a field worker's code (decisions `2026-12-24-628`, `-630` Q4 A) ──
// DETECTION ONLY: the numbers that tripped a pattern and the thresholds in force — ⛔ a recommended action, a severity, a score. A pattern,
// and a review of it, NEVER act on a worker, a code or a credit (the assistive-not-auto-punitive invariant). The reads write ONE audit line
// before any name or note is decrypted (the count names no one and is not audited); `Cache-Control: no-store`.
const {
  FieldWorkerSignalsQuery: FieldWorkerSignalsQuerySchema,
  FieldWorkerSignalsForWorkerQuery: FieldWorkerSignalsForWorkerQuerySchema,
  FieldWorkerSignalsPage: FieldWorkerSignalsPageSchema,
  FieldWorkerSignalsCountQuery: FieldWorkerSignalsCountQuerySchema,
  FieldWorkerSignalsCount: FieldWorkerSignalsCountSchema,
  FieldWorkerSignalsParams: FieldWorkerSignalsParamsSchema,
  FieldWorkerSignalReviewParams: FieldWorkerSignalReviewParamsSchema,
  FieldWorkerSignalReviewBody: FieldWorkerSignalReviewBodySchema,
  FieldWorkerSignalReviewResult: FieldWorkerSignalReviewResultSchema,
} = await import('../src/field-workers/index.js');
const FieldWorkerSignalsPageComponent = FieldWorkerSignalsPageSchema.openapi('FieldWorkerSignalsPage');
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/signals',
  summary: 'Patterns to check — the queue (a keyset page)',
  description:
    '`field_worker.read_signals` — at the district dimension against `district` when given (byte for byte; the workers whose CURRENT ' +
    'district it is), at the pariwar dimension when not (so a District Admin must name a district they hold). `status` open (default), ' +
    'reviewed or all; ordered `opened_at DESC, signal_id DESC` only; `limit` 1–25 (default 25). Each pattern: the worker\'s current name, ' +
    'state and district, the kind (`many_signups` | `few_identity_checked`), the window, the numbers and the thresholds in force — and, once ' +
    'reviewed, the outcome, the reviewer\'s name and the note (decrypted; null once scrubbed). ⛔ A member. `opens_member_lines` — whether ' +
    'the caller may open a worker\'s members (`field_worker.read_brought_in`). One audit line (`field_worker.signals_read`) naming the ' +
    'page\'s pattern ids. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerSignalsQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerSignalsPageComponent) },
    400: errorResponse('Invalid input (request.validation — an empty district or a NUL) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_signals for the named district (or, with none, the whole Pariwar)'),
    404: fieldWorkersNoGrant,
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/signals/count',
  summary: 'Patterns to check — the open count',
  description:
    '`field_worker.read_signals` through the SAME gate as the queue (a named district, or the whole Pariwar at the pariwar dimension — a ' +
    'District Admin\'s whole-Pariwar count is 403). The OPEN patterns in that scope. A count names no one: not audited. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerSignalsCountQuerySchema },
  responses: {
    200: { description: 'The open count', content: jsonOf(FieldWorkerSignalsCountSchema.openapi('FieldWorkerSignalsCount')) },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_signals for the named district (or, with none, the whole Pariwar)'),
    404: fieldWorkersNoGrant,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/signals',
  summary: 'Patterns to check — one field worker\'s',
  description:
    '`field_worker.read_signals` at the worker\'s CURRENT district (an unknown worker, another Pariwar\'s or one outside the grant is the ' +
    'same 403). `status` all (default), open or reviewed; the queue\'s order and page. A worker moved between the gate and the read is 409 ' +
    '`field_worker.authorization_stale`. One audit line (`field_worker.signals_read`). `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerSignalsParamsSchema, query: FieldWorkerSignalsForWorkerQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerSignalsPageComponent) },
    400: errorResponse('Invalid input (request.validation) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_signals for the worker\'s district'),
    404: fieldWorkersNoGrant,
    409: errorResponse('field_worker.authorization_stale'),
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/signals/{signalId}/review',
  summary: 'Record what was found about a pattern (once)',
  description:
    '`field_worker.review_signal` at the worker\'s CURRENT district; `Idempotency-Key` (the pattern id is in its namespace). Body: ' +
    '`outcome` (`has_reason` | `partly_explained` | `concern_confirmed`), `context` (only with `has_reason`), `note` (required; 1–500 ' +
    'characters, counted as code points, after trim — stored encrypted), `expected_status: "open"`. Records the outcome, the reviewer and ' +
    'their display name on the PATTERN — and NOTHING ELSE: the worker, their code and anyone\'s credit are unchanged; any consequence is a ' +
    'separate act (Suspend, End). One audit line (`field_worker.signal_reviewed`) — the note is in no audit field.',
  tags: ['field-workers'],
  request: { params: FieldWorkerSignalReviewParamsSchema, body: { content: jsonOf(FieldWorkerSignalReviewBodySchema), required: true } },
  responses: {
    200: { description: 'Recorded', content: jsonOf(FieldWorkerSignalReviewResultSchema.openapi('FieldWorkerSignalReviewResult')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.review_signal for the worker\'s district'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.signal_not_found (not this worker\'s pattern)'),
    409: errorResponse(
      'field_worker.signal_already_reviewed · field_worker.authorization_stale · field_worker.idempotency_in_progress · admin.display_name_missing',
    ),
    422: errorResponse('field_worker.signal_note_invalid · field_worker.signal_context_invalid'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.6a — the people a field worker says they cannot reach (decisions `2026-12-29-721`, `2026-12-29-722` Q1 B, Q2 A) ──
// An answer changes nothing else: not the member, the worker, their code or any credit. A person who asked to be erased, whom the Trust removed or whose
// death has been reported is on no list and in no count, and is the same 404 as unknown.
const {
  FieldWorkerReachChecksQuery: FieldWorkerReachChecksQuerySchema,
  FieldWorkerReachChecksPage: FieldWorkerReachChecksPageSchema,
  FieldWorkerReachChecksCountQuery: FieldWorkerReachChecksCountQuerySchema,
  FieldWorkerReachChecksCount: FieldWorkerReachChecksCountSchema,
  FieldWorkerReachCheckParams: FieldWorkerReachCheckParamsSchema,
  FieldWorkerReachCheckCloseBody: FieldWorkerReachCheckCloseBodySchema,
  FieldWorkerReachCheckCloseResult: FieldWorkerReachCheckCloseResultSchema,
  FieldWorkerReachCheckMobile: FieldWorkerReachCheckMobileSchema,
} = await import('../src/field-workers/index.js');
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/reach-checks',
  summary: 'People who cannot be reached — the list (a keyset page)',
  description:
    '`field_worker.read_reach_checks` — at the district dimension against `district` when given (byte for byte; the workers whose CURRENT district it is), at ' +
    'the pariwar dimension when not (so a District Admin must name a district they hold). `status` open (default) or checked; newest first only; `limit` 1–25. ' +
    'Each line: the person’s name and current district, the day they joined, the worker’s current name and state, the day the worker asked — and, once ' +
    'answered, the answer, when and by whom. Never a phone, a member id or a code. One the worker took back is not listed. One audit line ' +
    '(`field_worker.reach_checks_read`) naming the page’s check ids, before any name is decrypted. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerReachChecksQuerySchema },
  responses: {
    200: { description: 'A page', content: jsonOf(FieldWorkerReachChecksPageSchema.openapi('FieldWorkerReachChecksPage')) },
    400: errorResponse('Invalid input (request.validation — an empty district or a NUL) · field_worker.cursor_invalid'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_reach_checks for the named district (or, with none, the whole Pariwar)'),
    404: fieldWorkersNoGrant,
    ...fieldWorkersDecrypt,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/p/{pariwarId}/field-workers/reach-checks/count',
  summary: 'People who cannot be reached — the open count',
  description: '`field_worker.read_reach_checks` through the SAME gate and filter as the list. A count names no one: not audited. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: z.object({ pariwarId: z.string().uuid() }), query: FieldWorkerReachChecksCountQuerySchema },
  responses: {
    200: { description: 'The open count', content: jsonOf(FieldWorkerReachChecksCountSchema.openapi('FieldWorkerReachChecksCount')) },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.read_reach_checks for the named district (or, with none, the whole Pariwar)'),
    404: fieldWorkersNoGrant,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/reach-checks/{checkId}/close',
  summary: 'Record what happened about a person who could not be reached (once)',
  description:
    '`field_worker.close_reach_check` at the worker’s CURRENT district; `Idempotency-Key`. Body: `outcome` — `reached`, `not_reached` or `closed_other`; no free text. ' +
    'Records the answer, the officer and their display name, and NOTHING ELSE. One audit line (`field_worker.reach_check_closed`).',
  tags: ['field-workers'],
  request: { params: FieldWorkerReachCheckParamsSchema, body: { content: jsonOf(FieldWorkerReachCheckCloseBodySchema), required: true } },
  responses: {
    200: { description: 'Recorded', content: jsonOf(FieldWorkerReachCheckCloseResultSchema.openapi('FieldWorkerReachCheckCloseResult')) },
    400: errorResponse('Invalid input (request.validation) · field_worker.idempotency_key_required'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing field_worker.close_reach_check for the worker’s district'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.reach_check_not_found (not this worker’s, or not on the list)'),
    409: errorResponse('field_worker.reach_check_already_closed · field_worker.authorization_stale · field_worker.idempotency_in_progress · admin.display_name_missing'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/{fieldWorkerId}/reach-checks/{checkId}/mobile',
  summary: 'Show the person’s full number — one showing, recorded each time',
  description:
    '`member.reveal_mobile_for_reach_check` at the worker’s CURRENT district (`2026-12-29-722` Q2 A). Only while the question is open and the person is on the list. ' +
    'The audit line (`field_worker.reach_check_number_shown` — the officer, the member and the time, never the number) is written BEFORE the number is returned; when ' +
    'it cannot be written, neither is the number. No `Idempotency-Key`: every press is a showing. `Cache-Control: no-store`.',
  tags: ['field-workers'],
  request: { params: FieldWorkerReachCheckParamsSchema },
  responses: {
    200: { description: 'The number', content: jsonOf(FieldWorkerReachCheckMobileSchema.openapi('FieldWorkerReachCheckMobile')) },
    400: errorResponse('Invalid input (request.validation)'),
    401: fieldWorkersNoSession,
    403: errorResponse('authz.forbidden — missing member.reveal_mobile_for_reach_check for the worker’s district'),
    404: errorResponse('No grant for this Pariwar (pariwar.not_found) · field_worker.reach_check_not_found (not this worker’s, or not on the list)'),
    409: errorResponse('field_worker.reach_check_already_closed · field_worker.authorization_stale · field_worker.reach_number_unavailable'),
    429: errorResponse('Rate limited'),
    503: errorResponse('field_worker.decrypt_unavailable · field_worker.audit_unavailable'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 14.3 — the personal data breach register (`/api/v1/data-protection/…`; decision `2026-11-20-467`) ──
// Six GLOBAL routes behind `breach.manage` (held by super_admin alone). The system DRAFTS the three notices DPDP Rules 2025 Rule 7
// describes from what is recorded here; it sends none. Both writes REQUIRE an `Idempotency-Key` header (an append-only row can
// never be removed, so a retry must not write twice).
const {
  BreachEntryAppendRequest,
  BreachIncidentDetailResponse,
  BreachIncidentListQuery,
  BreachIncidentListResponse,
  BreachIncidentOpenRequest,
  BreachMembersOnRecordResponse,
  BreachSignalListQuery,
  BreachSignalListResponse,
} = await import('../src/breach/index.js');
const breachComponents = {
  BreachIncidentOpenRequest: BreachIncidentOpenRequest.openapi('BreachIncidentOpenRequest'),
  BreachEntryAppendRequest: BreachEntryAppendRequest.openapi('BreachEntryAppendRequest'),
  BreachIncidentDetailResponse: BreachIncidentDetailResponse.openapi('BreachIncidentDetailResponse'),
  BreachIncidentListResponse: BreachIncidentListResponse.openapi('BreachIncidentListResponse'),
  BreachSignalListResponse: BreachSignalListResponse.openapi('BreachSignalListResponse'),
  BreachMembersOnRecordResponse: BreachMembersOnRecordResponse.openapi('BreachMembersOnRecordResponse'),
} as const;
for (const [name, schema] of Object.entries(breachComponents)) {
  registry.register(name, schema);
}
const breachTags = ['data-protection'];
const breachAuth = errorResponse('Authentication required');
const breachForbidden = errorResponse('Forbidden — requires breach.manage at global scope (super_admin)');
const breachIncidentParams = z.object({ incidentId: z.string().uuid() });
const breachIdempotencyNote =
  'Requires an Idempotency-Key header: a missing or blank one is 400 breach.idempotency_key_required; the same key again replays ' +
  'the first response and writes nothing; a key whose first request has not finished is 409 breach.idempotency_in_progress. ' +
  'The new row\'s id is derived from the key, so a retry with the same key never writes a second row, even after a lost ' +
  'idempotency record (503 idempotency.record_failed) — it answers with the row the first request wrote. ';

registry.registerPath({
  method: 'get',
  path: '/api/v1/data-protection/breaches',
  summary: 'List breach incidents, newest first',
  description:
    'A title, times and derived flags per incident (status, the due time of the 72-hour report to the Board, overdue, what has ' +
    'been recorded). No narrative. Bounded: limit 1 to 100, default 20. Not audited. Requires breach.manage at global scope.',
  tags: breachTags,
  request: { query: BreachIncidentListQuery },
  responses: {
    200: { description: 'The incidents', content: jsonOf(breachComponents.BreachIncidentListResponse) },
    400: errorResponse('Request validation failed (e.g. limit out of range)'),
    401: breachAuth,
    403: breachForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/data-protection/breaches',
  summary: 'Open a breach incident (Super Admin; audited)',
  description:
    'Records a new incident: real or a rehearsal (fixed here, never changed), a title, when the Trust became aware (the start of ' +
    'the 72-hour clock; not in the future) and how it was detected. ' +
    breachIdempotencyNote +
    'Writes one audit line (data_protection.breach.opened). Requires breach.manage at global scope.',
  tags: breachTags,
  request: { body: { content: jsonOf(breachComponents.BreachIncidentOpenRequest), required: true } },
  responses: {
    200: { description: 'The incident as opened, with its derived view', content: jsonOf(breachComponents.BreachIncidentDetailResponse) },
    400: errorResponse(
      'Request validation failed; OR no Idempotency-Key (breach.idempotency_key_required); OR the database refused the row ' +
        '(breach.constraint_violation — e.g. awareness later than the database clock)',
    ),
    401: breachAuth,
    403: breachForbidden,
    409: errorResponse(
      'The first request with this Idempotency-Key is still in progress (breach.idempotency_in_progress); OR the acting admin ' +
        'has no users.display_name (admin.display_name_missing)',
    ),
    503: errorResponse('The incident was written but the idempotency record was not — a retry with the same key answers with it (idempotency.record_failed)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/data-protection/breaches/{incidentId}',
  summary: 'Read one breach incident with its timeline (audited)',
  description:
    'The incident, every entry in entrySeq order, and the derived view the three Rule-7 drafts are built from. Each read writes ' +
    'one audit line (data_protection.breach.viewed); an unknown incident writes none. Requires breach.manage at global scope.',
  tags: breachTags,
  request: { params: breachIncidentParams },
  responses: {
    200: { description: 'The incident', content: jsonOf(breachComponents.BreachIncidentDetailResponse) },
    400: errorResponse('Request validation failed (a malformed incident id)'),
    401: breachAuth,
    403: breachForbidden,
    404: errorResponse('No such incident (breach.incident_not_found)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/data-protection/breaches/{incidentId}/entries',
  summary: 'Append one entry to a breach incident (Super Admin; audited)',
  description:
    'Appends one entry of a closed list of kinds, each with its own strict payload. Entries are never edited or deleted; a ' +
    'correction is a new entry. A "…_recorded" entry records that staff sent a notice by their own means — nothing is sent here. ' +
    breachIdempotencyNote +
    'Writes one audit line per accepted entry (data_protection.breach.entry_appended). Requires breach.manage at global scope.',
  tags: breachTags,
  request: { params: breachIncidentParams, body: { content: jsonOf(breachComponents.BreachEntryAppendRequest), required: true } },
  responses: {
    200: { description: 'The incident after the entry, with its derived view', content: jsonOf(breachComponents.BreachIncidentDetailResponse) },
    400: errorResponse(
      'Request validation failed; OR no Idempotency-Key (breach.idempotency_key_required); OR an extension not later than the ' +
        'current due time (breach.extension_not_after_due); OR a withdrawal that does not name a not-yet-withdrawn extension of ' +
        'this incident (breach.withdrawal_invalid); OR the database refused the row (breach.constraint_violation)',
    ),
    401: breachAuth,
    403: breachForbidden,
    404: errorResponse('No such incident (breach.incident_not_found)'),
    409: errorResponse(
      'The incident is closed (breach.incident_closed); OR the first request with this Idempotency-Key is still in progress ' +
        '(breach.idempotency_in_progress); OR the acting admin has no users.display_name (admin.display_name_missing)',
    ),
    503: errorResponse('The entry was written but the idempotency record was not — a retry with the same key answers with it (idempotency.record_failed)'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/data-protection/signals',
  summary: 'List signals to assess (failed, unacknowledged audit-chain checks)',
  description:
    'Every audit integrity check that failed and has not been acknowledged, newest first, each with the REAL incidents opened ' +
    'from it (a rehearsal does not count; the reference is matched in either case). A signal is a prompt to assess, not yet a breach. Read only: acknowledgement stays with the integrity page. Bounded: ' +
    'limit 1 to 50, default 20. Requires breach.manage at global scope.',
  tags: breachTags,
  request: { query: BreachSignalListQuery },
  responses: {
    200: { description: 'The signals', content: jsonOf(breachComponents.BreachSignalListResponse) },
    400: errorResponse('Request validation failed (e.g. limit out of range)'),
    401: breachAuth,
    403: breachForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/data-protection/members-on-record',
  summary: 'Count members on record, trust-wide (the monthly review)',
  description:
    'The number of members across every Pariwar (anonymized members left out of the total and shown under their own state), the ' +
    'number of Pariwars, and a count per lifecycle state. An input to the monthly compliance review — not a threshold and not ' +
    'an alert. It counts members only. Requires breach.manage at global scope.',
  tags: breachTags,
  responses: {
    200: { description: 'The counts', content: jsonOf(breachComponents.BreachMembersOnRecordResponse) },
    401: breachAuth,
    403: breachForbidden,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// ── Story 13.3a — the FIELD WORKER's own app (`2026-12-06-554`; `2026-12-07-558`) ─────────────────────────────────────────────────────
// The sign-in is the MEMBER verify above (its response union gains `field_worker_session` / `field_worker_pariwar_select`). Here: the
// worker's Pariwar choice and refresh (PUBLIC, pre-session), logout (hidden — a token-only gate) and the worker's home (`/me`, the
// worker's bearer, `field_worker.self_read` on the `self` dimension). The ONE new error code is 403 `field_worker.not_active` (no state,
// no reason — the Panel's `-555` Q2 A).
const {
  FieldWorkerSelectPariwarRequest: FieldWorkerSelectPariwarRequestSchema,
  FieldWorkerTokenRefreshRequest: FieldWorkerTokenRefreshRequestSchema,
  FieldWorkerSelfHome: FieldWorkerSelfHomeSchema,
  FieldWorkerSelfCounts: FieldWorkerSelfCountsSchema,
  FieldWorkerSelfPersonLine: FieldWorkerSelfPersonLineSchema,
  FieldWorkerSelfPeoplePage: FieldWorkerSelfPeoplePageSchema,
  FieldWorkerSelfPeopleQuery: FieldWorkerSelfPeopleQuerySchema,
  FieldWorkerSelfReach: FieldWorkerSelfReachSchema,
  FieldWorkerSelfPersonParams: FieldWorkerSelfPersonParamsSchema,
  FieldWorkerSelfReachCheckBody: FieldWorkerSelfReachCheckBodySchema,
  FieldWorkerSelfReachCheckResponse: FieldWorkerSelfReachCheckResponseSchema,
  FieldWorkerVisit: FieldWorkerVisitSchema,
  FieldWorkerNextVisit: FieldWorkerNextVisitSchema,
  FieldWorkerVisitParams: FieldWorkerVisitParamsSchema,
  FieldWorkerVisitPlanBody: FieldWorkerVisitPlanBodySchema,
  FieldWorkerVisitChangeBody: FieldWorkerVisitChangeBodySchema,
  FieldWorkerVisitCompleteBody: FieldWorkerVisitCompleteBodySchema,
  FieldWorkerVisitCancelBody: FieldWorkerVisitCancelBodySchema,
  FieldWorkerVisitResponse: FieldWorkerVisitResponseSchema,
  FieldWorkerVisitsQuery: FieldWorkerVisitsQuerySchema,
  FieldWorkerVisitsPage: FieldWorkerVisitsPageSchema,
} = await import('../src/field-workers/index.js');
const { FieldWorkerFullSession: FieldWorkerFullSessionSchema } = await import('../src/members/auth.js');
const fieldWorkerSelfComponents = {
  FieldWorkerFullSession: FieldWorkerFullSessionSchema.openapi('FieldWorkerFullSession'),
  FieldWorkerSelectPariwarRequest: FieldWorkerSelectPariwarRequestSchema.openapi('FieldWorkerSelectPariwarRequest'),
  FieldWorkerTokenRefreshRequest: FieldWorkerTokenRefreshRequestSchema.openapi('FieldWorkerTokenRefreshRequest'),
  FieldWorkerSelfHome: FieldWorkerSelfHomeSchema.openapi('FieldWorkerSelfHome'),
  // Story 13.3b — the counts on the home and the people page.
  FieldWorkerSelfCounts: FieldWorkerSelfCountsSchema.openapi('FieldWorkerSelfCounts'),
  // Story 13.6a — registered BEFORE the line that holds it.
  FieldWorkerSelfReach: FieldWorkerSelfReachSchema.openapi('FieldWorkerSelfReach'),
  FieldWorkerSelfPersonLine: FieldWorkerSelfPersonLineSchema.openapi('FieldWorkerSelfPersonLine'),
  FieldWorkerSelfPeoplePage: FieldWorkerSelfPeoplePageSchema.openapi('FieldWorkerSelfPeoplePage'),
  FieldWorkerSelfReachCheckBody: FieldWorkerSelfReachCheckBodySchema.openapi('FieldWorkerSelfReachCheckBody'),
  FieldWorkerSelfReachCheckResponse: FieldWorkerSelfReachCheckResponseSchema.openapi('FieldWorkerSelfReachCheckResponse'),
  // Story 13.3c — the worker's own visit plan.
  FieldWorkerVisit: FieldWorkerVisitSchema.openapi('FieldWorkerVisit'),
  FieldWorkerNextVisit: FieldWorkerNextVisitSchema.openapi('FieldWorkerNextVisit'),
  FieldWorkerVisitPlanBody: FieldWorkerVisitPlanBodySchema.openapi('FieldWorkerVisitPlanBody'),
  FieldWorkerVisitChangeBody: FieldWorkerVisitChangeBodySchema.openapi('FieldWorkerVisitChangeBody'),
  FieldWorkerVisitCompleteBody: FieldWorkerVisitCompleteBodySchema.openapi('FieldWorkerVisitCompleteBody'),
  FieldWorkerVisitCancelBody: FieldWorkerVisitCancelBodySchema.openapi('FieldWorkerVisitCancelBody'),
  FieldWorkerVisitResponse: FieldWorkerVisitResponseSchema.openapi('FieldWorkerVisitResponse'),
  FieldWorkerVisitsPage: FieldWorkerVisitsPageSchema.openapi('FieldWorkerVisitsPage'),
} as const;
for (const [name, schema] of Object.entries(fieldWorkerSelfComponents)) {
  registry.register(name, schema);
}
const fieldWorkerSelfTags = ['field-worker-auth'];
const fieldWorkerNotActive = errorResponse('field_worker.not_active — the worker (or their principal) is not active; no state, no reason');
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/auth/otp/select-pariwar',
  summary: 'Field worker login — pick one of the worker’s active registrations → a worker session',
  tags: fieldWorkerSelfTags,
  request: { body: { content: jsonOf(fieldWorkerSelfComponents.FieldWorkerSelectPariwarRequest), required: true } },
  responses: {
    200: { description: 'OK', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerFullSession) },
    400: memberValidation,
    401: errorResponse('auth.invalid_select_token · auth.invalid_select · auth.select_token_consumed'),
    403: fieldWorkerNotActive,
    429: errorResponse('Rate limited'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/auth/token/refresh',
  summary: 'Field worker session — rotate the refresh token (the worker’s state re-checked; reuse revokes the chain)',
  tags: fieldWorkerSelfTags,
  request: { body: { content: jsonOf(fieldWorkerSelfComponents.FieldWorkerTokenRefreshRequest), required: true } },
  responses: {
    200: { description: 'OK', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerFullSession) },
    400: memberValidation,
    401: errorResponse('auth.invalid_refresh · auth.refresh_concurrent'),
    403: fieldWorkerNotActive,
    429: errorResponse('Rate limited'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/field-worker/me',
  summary: 'Field worker home — the worker’s own district and 6-digit code, and the three counts',
  description:
    'The worker’s bearer (`typ: field_worker_access`); the target is the worker registration the token names, checked against the link ' +
    'and the worker’s `self` grant on every request (never an id from the path, query or body). `field_worker.self_read` on the `self` ' +
    'dimension. The state is re-read on every request. Story 13.3b: `counts` — over every person who entered the worker’s code (before ' +
    'Submit included) — or `null` while the Pariwar’s `field_worker_people_list` switch is off or cannot be read; three since Story ' +
    '13.3f (used the code, identity checked, fee paid — the first contribution left the worker’s app). Story 13.3c: ' +
    '`nextVisits` — up to 3 of the worker’s own planned visits dated on or after today (IST), soonest first; `[]` is none planned, and ' +
    '`null` means the list could not be read just now (the code, the district and the counts are still answered). ' +
    '`Cache-Control: no-store`.',
  tags: ['field-worker-self'],
  responses: {
    200: { description: 'The worker’s home', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerSelfHome) },
    401: errorResponse('auth.session_required'),
    403: errorResponse('field_worker.not_active · authz.forbidden'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
// Story 13.3b — the people who entered the worker's code (`-555`, `-556`, `-563`, `-564`). The ONE new error code is 404
// `field_worker.people_unavailable` (the switch). The decrypt codes are the field-worker module's (`-447` item 4 keeps them apart).
registry.registerPath({
  method: 'get',
  path: '/api/v1/field-worker/me/members',
  summary: 'Field worker people — everyone who entered the worker’s code: the name inside its window and the joining checklist',
  description:
    'The worker’s bearer; `field_worker.self_read_members` on the `self` dimension with the guard’s worker id; then the Pariwar’s ' +
    '`field_worker_people_list` switch (off or unreadable ⇒ 404, no read). A keyset page of 25, newest code entry first; `cursor` is the ' +
    'previous page’s `nextCursor` (opaque — a malformed one and one that is not this worker’s get the same 400). Each line: the stored ' +
    'name only inside four calendar months of Submit (or, before Submit, of the code entry) and never for a person who asked to be ' +
    'erased; and the joining checklist (Story 13.3f): terms accepted, the identity step (checked / not yet / waiting for the Trust’s ' +
    'check / new photos needed / the Trust could not confirm it yet — never the reason), workplace given, nominees given, health form ' +
    'filled (whether done only; `null` on an erased person’s line), the IST day of Submit, the fee step and the days left of the 30 to ' +
    'pay it (while joined, unpaid and not removed), and whether the Trust has removed the person (`removed` — never why, who or when; ' +
    '`-581`), and `reach` (Story 13.6a): whether the worker told the Trust they cannot reach this person, the IST day, that the Trust has looked ' +
    '(never what was found) and whether they may tell it now — always empty on a line without a name. Never a phone, an identity number, a document, who the nominees are, a health answer, a receipt ' +
    'detail or a contribution. One chained audit line per read, written before any name is decrypted. ' +
    '`Cache-Control: no-store`.',
  tags: ['field-worker-self'],
  request: { query: FieldWorkerSelfPeopleQuerySchema },
  responses: {
    200: { description: 'A page of the worker’s people', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerSelfPeoplePage) },
    400: errorResponse('field_worker.cursor_invalid · request.validation'),
    401: errorResponse('auth.session_required'),
    403: errorResponse('field_worker.not_active · authz.forbidden'),
    404: errorResponse('field_worker.people_unavailable — the people list is not switched on in this Pariwar'),
    500: errorResponse('field_worker.identity_unreadable — a stored name cannot be read (an integrity incident)'),
    503: errorResponse('field_worker.decrypt_unavailable — the key service is unavailable; retry'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});

// Story 13.6a — "Cannot reach this person", and taking it back (`2026-12-29-721`, `-722`). Nothing else happens: not to the person, the worker or any credit.
for (const which of ['ask', 'withdraw'] as const) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/field-worker/me/members/{attributionId}/reach-check${which === 'ask' ? '' : '/withdraw'}`,
    summary: which === 'ask' ? 'Tell the Trust this person cannot be reached' : 'Take it back — the person has been reached',
    description:
      'The worker’s bearer; `field_worker.self_ask_reach_check` on the `self` dimension; the people list’s own switch (off ⇒ 404). `Idempotency-Key` required; the body is `{}`. ' +
      (which === 'ask'
        ? 'One of the worker’s own people who has joined, whose name still shows and whom the Trust has not removed. At most 25 open at a time, counting only people whose name still shows. '
        : 'Only while no officer has answered, and only while the person’s name still shows. ') +
      'Answers the line’s `reach` as it now stands. One audit line naming the worker and the check, never the person. `Cache-Control: no-store`.',
    tags: ['field-worker-self'],
    request: {
      params: FieldWorkerSelfPersonParamsSchema,
      body: { content: jsonOf(fieldWorkerSelfComponents.FieldWorkerSelfReachCheckBody), required: true },
    },
    responses: {
      [which === 'ask' ? 201 : 200]: { description: 'The line’s `reach` now', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerSelfReachCheckResponse) },
      400: errorResponse('request.validation · field_worker.idempotency_key_required'),
      401: errorResponse('auth.session_required'),
      403: errorResponse('field_worker.not_active · authz.forbidden'),
      404: errorResponse('field_worker.people_unavailable · field_worker.person_not_found (one body for everyone who is not among the worker’s people)'),
      409: errorResponse(
        `field_worker.reach_check_not_allowed · ${which === 'ask' ? 'field_worker.reach_check_already_open' : 'field_worker.reach_check_already_closed'} · field_worker.idempotency_in_progress`,
      ),
      ...(which === 'ask' ? { 422: errorResponse('field_worker.reach_check_limit') } : {}),
      429: errorResponse('Rate limited'),
    } as Parameters<typeof registry.registerPath>[0]['responses'],
  });
}

// Story 13.3c — the worker's OWN visit plan (`2026-12-06-554` item 11; `2026-12-08-565` C1–C6, QC2; `2026-12-08-566` C7). Closed fields
// only. The FOUR new error codes: 404 `field_worker.visit_not_found`, 409 `field_worker.visit_closed`, 422 `field_worker.visit_invalid`
// (the IST window, or complete before the date — ONLY those), 422 `field_worker.visit_limit`. Every malformed request is 400
// `request.validation` (C7). Each route: `field_worker.self_plan` on `self` and a per-worker rate limit.
const fieldWorkerVisitTags = ['field-worker-self'];
const fieldWorkerVisitAuth = {
  401: errorResponse('auth.session_required'),
  403: errorResponse('field_worker.not_active (also re-checked inside the write) · authz.forbidden'),
  429: errorResponse('Rate limited (per worker)'),
};
// The READ has no write to re-check inside: its 403 says only what it is.
const fieldWorkerVisitReadAuth = {
  ...fieldWorkerVisitAuth,
  403: errorResponse('field_worker.not_active · authz.forbidden'),
};
const fieldWorkerVisitWrite400 = errorResponse('request.validation · field_worker.idempotency_key_required');
const fieldWorkerVisitActOn = (act: string, summary: string, description: string, body: Parameters<typeof jsonOf>[0], invalid422: string | null) => {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/field-worker/me/visits/{visitId}/${act}`,
    summary,
    description,
    tags: fieldWorkerVisitTags,
    request: { params: FieldWorkerVisitParamsSchema, body: { content: jsonOf(body), required: true } },
    responses: {
      200: { description: 'The visit as it now stands', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerVisitResponse) },
      400: fieldWorkerVisitWrite400,
      ...fieldWorkerVisitAuth,
      404: errorResponse('field_worker.visit_not_found — not this worker’s visit, or none (never 403, never "closed")'),
      409: errorResponse('field_worker.visit_closed — the visit is already done or cancelled · field_worker.idempotency_in_progress'),
      ...(invalid422 === null ? {} : { 422: errorResponse(invalid422) }),
    } as Parameters<typeof registry.registerPath>[0]['responses'],
  });
};
registry.registerPath({
  method: 'get',
  path: '/api/v1/field-worker/me/visits',
  summary: 'Field worker visits — one view of the worker’s own visit plan (upcoming or past), a keyset page',
  description:
    'The worker’s bearer; `field_worker.self_plan` on the `self` dimension with the guard’s worker id. `view=upcoming`: planned visits, ' +
    'date-passed first, then today, then later; `view=past`: done or cancelled, newest date first. `view` is required. A keyset page of ' +
    'at most 25 (`limit` 1–25); `cursor` is the previous page’s `nextCursor` (opaque). Nobody but the worker reads a plan’s content. ' +
    '`Cache-Control: no-store`.',
  tags: fieldWorkerVisitTags,
  request: { query: FieldWorkerVisitsQuerySchema },
  responses: {
    200: { description: 'A page of the worker’s visits', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerVisitsPage) },
    400: errorResponse('field_worker.cursor_invalid · request.validation'),
    ...fieldWorkerVisitReadAuth,
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/me/visits',
  summary: 'Field worker visits — plan a visit (a date in the next 90 days, a kind, the people expected)',
  description:
    '`Idempotency-Key` required (a replay answers the first visit and writes nothing). The worker’s district at this moment is kept on ' +
    'the visit. The date must be today to today + 90 (IST); at most 100 planned visits are held at once. Records ' +
    '`field_worker_visit.planned` on the visit’s own stream and one audit line (ids only). 201.',
  tags: fieldWorkerVisitTags,
  request: { body: { content: jsonOf(fieldWorkerSelfComponents.FieldWorkerVisitPlanBody), required: true } },
  responses: {
    201: { description: 'The planned visit', content: jsonOf(fieldWorkerSelfComponents.FieldWorkerVisitResponse) },
    400: fieldWorkerVisitWrite400,
    ...fieldWorkerVisitAuth,
    409: errorResponse('field_worker.idempotency_in_progress'),
    422: errorResponse('field_worker.visit_invalid — the date is outside today … today + 90 (IST) · field_worker.visit_limit — 100 planned visits are held'),
  } as Parameters<typeof registry.registerPath>[0]['responses'],
});
fieldWorkerVisitActOn(
  'change',
  'Field worker visits — change a planned visit (a new date in the window, the kind, the people expected)',
  '`Idempotency-Key` required. All three fields are sent; a change that changes nothing is allowed and recorded. Records ' +
    '`field_worker_visit.changed`. A visit already done or cancelled is 409.',
  fieldWorkerSelfComponents.FieldWorkerVisitChangeBody,
  'field_worker.visit_invalid — the new date is outside today … today + 90 (IST)',
);
fieldWorkerVisitActOn(
  'complete',
  'Field worker visits — mark a planned visit done, with the people met',
  '`Idempotency-Key` required. Only on or after the visit’s date (IST). Records `field_worker_visit.completed`. A visit already done ' +
    'or cancelled is 409.',
  fieldWorkerSelfComponents.FieldWorkerVisitCompleteBody,
  'field_worker.visit_invalid — the visit’s date (IST) has not come yet',
);
fieldWorkerVisitActOn(
  'cancel',
  'Field worker visits — cancel a planned visit',
  '`Idempotency-Key` required; the body is `{}`. Records `field_worker_visit.cancelled`. A visit already done or cancelled is 409.',
  fieldWorkerSelfComponents.FieldWorkerVisitCancelBody,
  null,
);

// ── Story 13.9 — a registration a FIELD WORKER starts for a person; the person reviews and submits it (`2026-11-27-516`, `2026-12-26-661`, `2026-12-29-709`) ──
// ⛔ A health field on any of these. The worker's answers never carry a stored number, date of birth, workplace, designation or nominee.
type RouteResponses = Parameters<typeof registry.registerPath>[0]['responses'];
const draftParams = registrationDraftContracts.RegistrationDraftParams;
const draftWrite = jsonOf(registrationDraftContracts.RegistrationDraftWriteResponse.openapi('RegistrationDraftWriteResponse'));
const draftWorkerErrors = {
  401: errorResponse('auth.session_required'),
  403: errorResponse('field_worker.not_active (checked again inside each write) · authz.forbidden'),
  404: errorResponse('registration_draft.not_available — starting registrations is switched off · registration_draft.not_found — not this worker’s, gone, expired or stopped (one answer)'),
  429: errorResponse('rate_limit.exceeded'),
};
const draftWrite400 = errorResponse('request.validation · field_worker.idempotency_key_required');
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/me/registrations',
  summary: 'Field worker registrations — start one for a person: their mobile number and name',
  description:
    'Key `field_worker.self_register` on `self`. `Idempotency-Key` required. One text goes to the person, naming the worker; the draft is deleted 30 days after it was ' +
    'started. 200 with `existing: true` when this worker already started one for the number: nothing changes. Ten attempts an hour, refused ones counted.',
  tags: ['field-worker-self'],
  request: { body: { content: jsonOf(registrationDraftContracts.RegistrationDraftStartBody.openapi('RegistrationDraftStartBody')), required: true } },
  responses: {
    200: { description: 'This worker’s own open draft, unchanged', content: draftWrite },
    201: { description: 'Started, or a stopped one opened again', content: draftWrite },
    400: draftWrite400,
    ...draftWorkerErrors,
    409: errorResponse(
      'registration_draft.pariwar_not_open · registration_draft.number_unavailable — one answer whatever the reason · registration_draft.changed_meanwhile · field_worker.idempotency_in_progress',
    ),
    422: errorResponse('registration_draft.mobile_invalid'),
    429: errorResponse('rate_limit.exceeded · registration_draft.limit_reached — the daily or the open-at-once cap'),
    503: errorResponse('registration_draft.text_unavailable — the text to the person cannot be sent'),
  } as RouteResponses,
});
registry.registerPath({
  method: 'get',
  path: '/api/v1/field-worker/me/registrations',
  summary: 'Field worker registrations — the ones this worker started, newest first',
  description: 'Key `field_worker.self_register` on `self`. The person’s name, which sections are filled and which photos are there, never what they hold. `photosOpen`: photos can be added just now. At most 25 a page; one audit line a page. `no-store`.',
  tags: ['field-worker-self'],
  request: { query: registrationDraftContracts.RegistrationDraftsQuery },
  responses: {
    200: { description: 'A page of drafts', content: jsonOf(registrationDraftContracts.RegistrationDraftsPage.openapi('RegistrationDraftsPage')) },
    400: errorResponse('field_worker.cursor_invalid · request.validation'),
    ...draftWorkerErrors,
    503: errorResponse('registration_draft.decrypt_unavailable'),
  } as RouteResponses,
});
for (const [section, body, invalid] of [
  ['details', registrationDraftContracts.RegistrationDraftDetailsBody.openapi('RegistrationDraftDetailsBody'), 'registration_draft.date_of_birth_invalid'],
  ['workplace', registrationDraftContracts.RegistrationDraftWorkplaceBody, 'workplace.* — the posting route’s refusals'],
  ['designation', registrationDraftContracts.RegistrationDraftDesignationBody, 'life_events.designation_invalid'],
  ['nominees', registrationDraftContracts.RegistrationDraftNomineesBody.openapi('RegistrationDraftNomineesBody'), null],
] as const) {
  registry.registerPath({
    method: 'put',
    path: `/api/v1/field-worker/me/registrations/{draftId}/${section}`,
    summary: `Field worker registrations — replace the ${section} section`,
    description: 'Key `field_worker.self_register` on `self`. `Idempotency-Key` required. Checked by the rules self-signup uses. The answer says which sections are filled.',
    tags: ['field-worker-self'],
    request: { params: draftParams, body: { content: jsonOf(body), required: true } },
    responses: {
      200: { description: 'Saved', content: draftWrite },
      400: draftWrite400,
      ...draftWorkerErrors,
      409: errorResponse('registration_draft.already_accepted — the person is finishing it · field_worker.idempotency_in_progress'),
      ...(invalid === null ? {} : { 422: errorResponse(invalid) }),
    } as RouteResponses,
  });
}
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/me/registrations/{draftId}/photos',
  summary: 'Field worker registrations — add or replace one photo: the PAN card, the masked Aadhaar or the person’s face',
  description:
    'Key `field_worker.self_register` on `self`. `Idempotency-Key` required. multipart/form-data with ONE field, `file`: a JPEG of at most 10 MiB, its metadata stripped on arrival. ' +
    'The answer says which photos are there, never a photo, a link or a size. The person sees each one and uses it or takes their own.',
  tags: ['field-worker-self'],
  request: { params: draftParams, query: registrationDraftContracts.RegistrationDraftPhotoQuery },
  responses: {
    200: { description: 'Saved', content: draftWrite },
    400: errorResponse('request.validation · field_worker.idempotency_key_required · kyc_documents.field_not_allowed · kyc_documents.empty · kyc_documents.unreadable · kyc_documents.refused — by the safety scan'),
    ...draftWorkerErrors,
    409: errorResponse(
      'registration_draft.photos_closed — switched off, or this Pariwar does not let people send photos · registration_draft.already_accepted · ' +
        'registration_draft.changed_meanwhile — stopped and opened again during the upload; send it again · field_worker.idempotency_in_progress',
    ),
    413: errorResponse('kyc_documents.too_large'),
    415: errorResponse('kyc_documents.unsupported_type — JPEG only'),
    503: errorResponse('upload.scanner_unavailable — the photo could not be checked just now and was not kept; send the same one again'),
  } as RouteResponses,
});
registry.registerPath({
  method: 'post',
  path: '/api/v1/field-worker/me/registrations/{draftId}/stop',
  summary: 'Field worker registrations — stop one',
  description:
    'Key `field_worker.self_register` on `self`. `Idempotency-Key` required. Deleted if its text certainly never went; otherwise its name and contents are deleted and a bare record stays ' +
    'until its day 30, so that the person can still say "This wasn’t me".',
  tags: ['field-worker-self'],
  request: { params: draftParams, body: { content: jsonOf(registrationDraftContracts.RegistrationDraftStopBody), required: true } },
  responses: {
    200: { description: 'Stopped (also when it already was)', content: draftWrite },
    400: draftWrite400,
    ...draftWorkerErrors,
    409: errorResponse('registration_draft.already_accepted · field_worker.idempotency_in_progress'),
  } as RouteResponses,
});
const draftMemberErrors = { 401: errorResponse('auth.session_required'), 429: errorResponse('rate_limit.exceeded') };
registry.registerPath({
  method: 'get',
  path: '/api/v1/member/registration-draft',
  summary: 'The registration a field worker started for this person, if any',
  description:
    'Found by the signed-in person’s own number. Before they continue: who started it, when, the name typed and which sections are filled; the contents only after. A section they have sent ' +
    'themselves is left out. `told` says who hears of a "This wasn’t me". One audit line a read. `no-store`.',
  tags: ['member-signup'],
  responses: {
    200: { description: '`none`, `undecided`, `stopped` or `accepted`', content: jsonOf(registrationDraftContracts.MemberRegistrationDraft.openapi('MemberRegistrationDraft')) },
    ...draftMemberErrors,
    503: errorResponse('registration_draft.decrypt_unavailable'),
  } as RouteResponses,
});
for (const [act, summary, description, response, conflict] of [
  ['accept', 'Continue: the draft becomes the person’s to finish', 'Records the worker’s code when none is recorded yet. Submits nothing and agrees to nothing. Safe to repeat.', registrationDraftContracts.RegistrationDraftAcceptResponse.openapi('RegistrationDraftAcceptResponse'), null],
  ['not-me', '"This wasn’t me": delete the draft', 'Until Submit. Tells the District Admin of the worker’s district (or the Pariwar Admins). What the person has sent themselves stays.', registrationDraftContracts.RegistrationDraftDeleteResponse.openapi('RegistrationDraftDeleteResponse'), null],
  ['dismiss', '"Join by myself": delete a draft the worker stopped', 'Tells nobody.', registrationDraftContracts.RegistrationDraftDeleteResponse, 'registration_draft.not_stopped — it is open again; read it again'],
] as const) {
  registry.registerPath({
    method: 'post',
    path: `/api/v1/member/registration-draft/${act}`,
    summary,
    description,
    tags: ['member-signup'],
    request: { body: { content: jsonOf(registrationDraftContracts.RegistrationDraftActBody), required: true } },
    responses: {
      200: { description: 'What happened', content: jsonOf(response) },
      400: errorResponse('request.validation'),
      ...draftMemberErrors,
      ...(conflict === null ? {} : { 409: errorResponse(conflict) }),
    } as RouteResponses,
  });
}
registry.registerPath({
  method: 'post',
  path: '/api/v1/p/{pariwarId}/field-workers/notices/{noticeId}/person',
  summary: 'A refused registration — the name the worker typed and the number of the person who refused',
  description:
    'No key: only the officer the notice was sent to, while they hold the role for that district or Pariwar. One audit line a press. Kept until the registration’s day 30. ⚠ With a mistyped ' +
    'number the name and the number belong to two people. `no-store`.',
  tags: ['field-workers'],
  request: { params: registrationDraftContracts.FieldWorkerNoticeParams },
  responses: {
    200: { description: '`kept` or `no_longer_kept`', content: jsonOf(registrationDraftContracts.FieldWorkerNoticePersonResponse.openapi('FieldWorkerNoticePersonResponse')) },
    400: errorResponse('request.validation'),
    401: fieldWorkersNoSession,
    403: errorResponse('registration_draft.refusal_not_allowed'),
    404: errorResponse('registration_draft.refusal_not_found · pariwar.not_found'),
    503: errorResponse('registration_draft.decrypt_unavailable'),
  } as RouteResponses,
});

const generator = new OpenApiGeneratorV31(registry.definitions);

const doc = generator.generateDocument({
  openapi: '3.1.0',
  info: {
    title: 'TWT API v1',
    version: '0.0.0-substrate',
    description:
      'TWT API contract surface — generated from Zod schemas in packages/contracts/. ' +
      'Story 1.4 substrate; substantive routes land at apps/api/ Stories 1.9+.',
  },
  servers: [{ url: 'https://twt.local/api/v1', description: 'placeholder' }],
});

const yamlOutput = yaml.stringify(doc, {
  // Explicit sortMapEntries: false preserves insertion order (the generator's
  // order is fixed by registration sequence). lineWidth: 0 disables
  // line-wrapping so re-runs in different terminal widths produce byte-identical
  // output.
  sortMapEntries: false,
  lineWidth: 0,
});

const here = path.dirname(fileURLToPath(import.meta.url));
const target = path.resolve(here, '../../../openapi/v1.yaml');

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, yamlOutput, { encoding: 'utf8' });

console.log(`✓ openapi/v1.yaml written (${yamlOutput.length} bytes)`);
