// Fastify application factory (AC-5).
//
// `buildServer(deps)` returns a fully-`ready()` Fastify instance bound to an
// injected `AppDeps` (config + pool + KMS + audit/step-up/turnstile seams +
// clock). Exported for tests — `fastify.inject` drives it in-process without a
// port (no supertest, per Task 8). The boot guard (index.ts) wires production
// deps and calls `listen`.
//
// Registration order is load-bearing:
//   1. Zod validator/serializer compilers (so route schemas validate).
//   2. Error handler (maps every throw to the ErrorResponse envelope).
//   3. visitor-address onRequest hook FIRST (who asks), the security headers, then request-context (traceId + ALS +
//      encryption context).
//   4. cookie → session → csrf (session needs cookie; csrf needs session).
//   5. rate-limit, swagger.
//   6. origin/referer onRequest hook (after session-load; defense-in-depth).
//   7. routes: health (Task 1), then the admin-auth module (Task 4).

import type { Logger, LogLevel } from '@twt/logger';
import Fastify, { type FastifyBaseLogger, type FastifyInstance } from 'fastify';

import type { AppDeps } from './context.js';
import { registerHealthRoutes } from './health.js';
import { errorMappingHandler } from './middleware/error-mapping/index.js';
import { createApiLogger, fastifyLoggerOptions, installTestProcessLogger, resolveApiLoggerOptions } from './logger.js';
import { requestContextHook } from './middleware/request-context/index.js';
import { registerAuditLogModule } from './modules/audit-log/index.js';
import { registerAdminAuthModule } from './modules/auth/admin/index.js';
import { registerMemberAuthModule } from './modules/auth/member/index.js';
import { registerFieldWorkerAuthRoutes } from './modules/auth/field-worker/index.js';
import { registerFieldWorkerSelfModule } from './modules/field-worker-self/index.js';
import { registerKycModule } from './modules/kyc/index.js';
import { registerKnownPeopleModule } from './modules/known-people/index.js';
import { registerModulesShelfModule } from './modules/modules-shelf/index.js';
import { registerLifeEventsModule } from './modules/life-events/index.js';
import { registerMemberAttributionModule } from './modules/member-attribution/index.js';
import { registerRegistrationDraftModule } from './modules/registration-draft/index.js';
import { registerMemberInviteModule } from './modules/member-invite/index.js';
import { registerMemberLanguageModule } from './modules/member-language/index.js';
import { registerNomineeLinksModule } from './modules/nominee-links/index.js';
import { registerMedicalModule } from './modules/medical/index.js';
import { registerMemberHomeModule } from './modules/member-home/index.js';
import { registerMemberPoolModule } from './modules/member-pool/index.js';
import { registerNomineeConsoleModule } from './modules/nominee-console/index.js';
import { registerMemorialModule } from './modules/memorial/index.js';
import { registerMemorialReviewModule } from './modules/memorial-review/index.js';
import { registerMemorialTakedownModule } from './modules/memorial-takedown/index.js';
import { registerReconciliationModule } from './modules/reconciliation/index.js';
import { registerReconciliationReviewModule } from './modules/reconciliation-review/index.js';
import { registerSelfVerifyModule } from './modules/self-verify/index.js';
import { registerPaymentModule } from './modules/payment/index.js';
import { registerMemberValidityModule } from './modules/member-validity/index.js';
import { registerChannelConfigModule } from './modules/channel-config/index.js';
import { registerDataProtectionModule } from './modules/data-protection/index.js';
import { registerDegradedModeModule } from './modules/degraded-mode/index.js';
import { registerDisasterWindowModule } from './modules/disaster-window/index.js';
import { registerFraudRegisterRoutes } from './modules/fraud-register/routes.js';
import { registerDirectoryPublicationModule } from './modules/directory-publication/index.js';
import { registerDriveTargetModule } from './modules/drive-target/index.js';
import { registerSahyogTotalsModule } from './modules/sahyog-totals/index.js';
import { registerApprovalWarningReasonsModule } from './modules/approval-warning-reasons/index.js';
import { registerKnownPeopleCampaignsModule } from './modules/known-people-campaigns/index.js';
import { registerWorkplacesModule } from './modules/workplaces/index.js';
import { registerNomineeBankMaskingModule } from './modules/nominee-bank-masking/index.js';
import { registerChannelWebhooksModule } from './modules/channel-webhooks/index.js';
import { registerWaOptInModule } from './modules/wa-opt-in/index.js';
import { registerTelegramOptInModule } from './modules/telegram-opt-in/index.js';
// Story 5.14 — the Trust's announcement channels (admin config + "Posts" list; the member read of the links).
import { registerAnnouncementChannelsModule } from './modules/announcement-channels/index.js';
import { registerPoolOnboardingModule } from './modules/pool-onboarding/index.js';
import { registerMemberTermsModule } from './modules/terms/index.js';
import { registerNomineeModule } from './modules/nominee/index.js';
import { registerClaimsModule } from './modules/claims/index.js';
import { registerDeviceTokenModule } from './modules/device-token/index.js';
import { registerVyawasthaShulkModule } from './modules/vyawastha-shulk/index.js';
import { registerMultiTenant } from './modules/multi-tenant/index.js';
import { registerPariwarProvisioningModule } from './modules/pariwar-provisioning/index.js';
import { registerRulesModule } from './modules/rules/index.js';
import { registerTermsModule } from './modules/terms-and-conditions/index.js';
import { registerDataExportModule } from './modules/data-export/index.js';
import { registerRtbfModule } from './modules/rtbf/index.js';
import { registerWithdrawalModule } from './modules/withdrawal/index.js';
import { registerPoolFixedAmountModule } from './modules/pool-fixed-amount/index.js';
import { registerContributionsModule } from './modules/contributions/index.js';
import { registerHelpdeskModule } from './modules/helpdesk/index.js';
// Story 10.21 — the off-portal DPDPA data-rights fulfilment surface (Niyamavali §8.4's
// identity-verified administrative process). Admin-gated; the subject has no session.
import { registerMemberDataRightsModule } from './modules/member-data-rights/index.js';
import { registerNewsBlogModule } from './modules/news-blog/index.js';
import { registerBannerModule } from './modules/banners/index.js';
import { registerMarketplaceModule } from './modules/marketplace/index.js';
import { registerFieldWorkerModule } from './modules/field-worker/index.js';
import { registerSurveyModule } from './modules/surveys/index.js';
import { registerMemberModerationRoutes } from './modules/member-moderation/routes.js';
import { registerIdentityCheckRoutes } from './modules/identity-checks/routes.js';
import { registerModerationAppealRoutes } from './modules/member-moderation-appeals/routes.js';
import { registerFeatureFlagsModule } from './modules/feature-flags/index.js';
import { registerQuestionnaireVersionsModule } from './modules/questionnaire-versions/index.js';
import { registerCustomFieldsModule } from './modules/custom-fields/index.js';
import { registerTrusteeLiteModule } from './modules/trustee-lite/index.js';
import { registerPublicPagesModule } from './modules/public-pages/index.js';
import { registerReportsModule } from './modules/reports/index.js';
import { registerCookie } from './plugins/cookie/index.js';
import { registerCsrf, originCheckHook } from './plugins/csrf-protection/index.js';
import { registerRateLimit } from './plugins/rate-limit/index.js';
import { registerMemberJwt } from './plugins/jwt/index.js';
import { registerMultipart } from './plugins/multipart/index.js';
import { registerHoneypot, registerSecurityHeaders } from './plugins/security-headers/index.js';
import { registerSession } from './plugins/session/index.js';
import { registerSwagger } from './plugins/swagger/index.js';
import { visitorAddressHook } from './plugins/visitor-address/index.js';
import { registerZodOpenapi } from './plugins/zod-openapi/index.js';
import { collectRoutes } from './route-registry.js';

/** Build options. `logStream` / `logLevel` are TEST-ONLY and ⛔ never set in production. */
export interface BuildServerOptions {
  /**
   * The process logger `index.ts` created and set FIRST (Story 14.7a, AC1) — passed here so Fastify's
   * `loggerInstance` is that SAME instance. Absent ⇒ `buildServer` creates the API logger itself (tests, tools).
   */
  readonly logger?: Logger;
  /**
   * TEST-ONLY — capture the request logger's output into this stream (every level). A PII spec uses it to prove a
   * planted value reaches ⛔ no log line (Story 6.19b, AC9b); without it a test server logs nothing at all.
   * ⛔ Refused unless `deps.config.nodeEnv === 'test'` — it switches the logger to `trace`, which a deployed server
   * must never run at. The test logger is `@twt/logger`'s `createLogger` — the SAME censor, serializers and context
   * the server runs — and becomes the process logger until the app closes (domain `getLogger()` lines land in it).
   */
  readonly logStream?: NodeJS.WritableStream;
  /**
   * TEST-ONLY — the level of the `logStream` logger (default `trace`). Refused outside `nodeEnv === 'test'`, exactly
   * like `logStream` (Story 14.7a, DL5 A / AC8): it is the only way a test server runs at another level, because
   * `LOG_LEVEL` is ignored in test mode.
   */
  readonly logLevel?: LogLevel;
}

export async function buildServer(deps: AppDeps, opts: BuildServerOptions = {}): Promise<FastifyInstance> {
  let logger: Logger;
  let restoreProcessLogger: (() => void) | undefined;
  if (opts.logger !== undefined) {
    if (opts.logStream !== undefined || opts.logLevel !== undefined) {
      throw new Error('[buildServer] opts.logger cannot be combined with the test-only logStream / logLevel');
    }
    logger = opts.logger;
  } else {
    const resolved = resolveApiLoggerOptions({
      nodeEnv: deps.config.nodeEnv,
      env: process.env,
      logStream: opts.logStream,
      logLevel: opts.logLevel,
    });
    logger = createApiLogger(resolved);
    if (resolved.level !== 'silent') restoreProcessLogger = installTestProcessLogger(logger);
  }
  const app = Fastify({
    // ONE `@twt/logger` instance (ADR-0050 contract 1; Story 14.7a): structured JSON, the censor, the err
    // serializer, `severity`, `service` / `logClass`. The request id is derived ONCE by `genReqId` (the
    // sanitise-or-UUID rule, `deriveRequestId`) and bound to `request.log` as `requestId` — ⛔ a header used raw
    // (`requestIdHeader: false`), ⛔ Fastify's `req-<n>` counter.
    ...fastifyLoggerOptions(logger),
    loggerInstance: logger as FastifyBaseLogger,
    // Story 14.10 (`2026-12-31-766`): believe the DIRECT caller only (Traefik, or the public site), so `request.ip` is the LAST entry of
    // `X-Forwarded-For`, the one that caller wrote. ⛔ Not `true`: it takes the first entry, which the visitor writes. ⛔ Not `false`: the
    // api would not learn from Traefik that the request came over HTTPS, and staff would get no session cookie, without any error.
    trustProxy: 1,
    // The session cookie + CSRF flows need the body; cap it defensively.
    bodyLimit: 1_048_576,
  });

  // A test server's logger is the process logger until the app closes (AC1) — restored on close.
  if (restoreProcessLogger !== undefined) {
    const restore = restoreProcessLogger;
    app.addHook('onClose', (_instance, done) => {
      restore();
      done();
    });
  }

  registerZodOpenapi(app);
  app.setErrorHandler(errorMappingHandler);

  // Record every route into the registry FIRST so the AC-2 login-wall + AC-3
  // forced-pagination guards can introspect the full table (Story 1.14).
  collectRoutes(app);

  // Story 14.10 — who asks: the FIRST `onRequest` hook, before anything can read `request.ip`.
  app.addHook('onRequest', visitorAddressHook(deps));

  // X-Robots-Tag: noindex, nofollow on every response (FR-92). onSend runs late, so
  // registering the hook here covers all routes declared below.
  registerSecurityHeaders(app);

  // Unmatched routes get the same ErrorResponse envelope (the global onRequest
  // hooks have already set request.requestContext, so traceId is present).
  app.setNotFoundHandler((request, reply) => {
    const requestId = request.requestContext?.traceId ?? request.id; // the id the logger bound (CR1-P13)
    void reply.status(404).send({
      error: { code: 'request.not_found', message: 'Not found', request_id: requestId },
    });
  });

  // request-context early, so traceId + ALS + encryption context exist for all later hooks.
  app.addHook('onRequest', requestContextHook(deps));

  await registerCookie(app);
  await registerSession(app, deps);
  await registerCsrf(app);
  await registerRateLimit(app, deps);
  // Member (mobile) JWT — access-token + signup-continuation signing/verification
  // (Story 3.2). Independent of @fastify/session; adds no automatic auth (the member
  // routes call the member-session guard explicitly).
  await registerMemberJwt(app, deps);
  // Story 6.5 — multipart file upload (claim-document endpoints). Adds the multipart/form-data
  // content-type parser; other routes stay JSON.
  await registerMultipart(app);
  await registerSwagger(app);

  // Defense-in-depth Origin/Referer check on state-changing requests.
  app.addHook('onRequest', originCheckHook(deps));

  registerHealthRoutes(app, deps);
  registerMultiTenant(app, deps);
  registerAdminAuthModule(app, deps);
  // Story 3.2 — member mobile+OTP auth surface (token-bearer; the first non-admin
  // authenticated surface). Public OTP/refresh/select + member-session-gated step-up.
  registerMemberAuthModule(app, deps);
  // Story 3.3b — member KYC signup surface (DigiLocker pull + manual fallback). Drives the
  // Story 3.1 lifecycle (member.kyc_completed / member.kyc_manual_fallback) + consumes the
  // 3.3a KycProvider seam. Member-session-gated, except the PUBLIC state-correlated callback.
  registerKycModule(app, deps);
  // Story 3.4 — member nominee-declaration signup surface (1–2 nominees, server-derived
  // 75/25 split, Tier-1 encrypted; emits member.nominees_declared, a non-transition marker).
  // Member-session-gated; NO step-up at signup (Life Events update + step-up is Story 3.9).
  registerNomineeModule(app, deps);
  // Story 6.2 — member-app claim-filing surface (Ravi-mode): handover-trust OTP send/verify to
  // the nominee's mobile + the intake route (the FIRST live caller of the Story 6.1 claim
  // primitive). POST /member/claims/intake mints claim_case_id + projects claim.intake_initiated,
  // which — carrying deceased_member_id — freezes the deceased's account via the merged Story 3.1
  // overlay. Member-session-gated; the intake is behind the handover-trust step-up gate.
  registerClaimsModule(app, deps);
  // Story 5.2 — push device-token registration (Epic 5's first [CONSUMER]): POST /member/device-tokens
  // (requireMemberSession, the Story 3.2 app-open consumer) + POST /admin/device-tokens (requireAdminSession,
  // the Story 1.9 admin-auth consumer). Registers the FCM/APNs token as Tier-1-encrypted, marks siblings
  // stale (app-open rebuild); the push channel's real firebase-admin transports live in @twt/channels.
  registerDeviceTokenModule(app, deps);
  // Story 3.5 — member medical-disclosure signup surface (0..N IMA conditions + concealment-
  // denial ack, Tier-1 encrypted, APPEND-ONLY history; records a consent via the audit-or-throw
  // chain + emits member.medical_disclosed, a non-transition marker). Member-session-gated; NO
  // step-up at signup (Life Events update + step-up is Story 3.9).
  registerMedicalModule(app, deps);
  // Story 3.6a — member-facing T&C read/accept signup surface (the SECOND consent-registry
  // consumer; records a tc_acceptance consent via the audit-or-throw chain). Member-session-gated;
  // distinct from the trustee terms-and-conditions authoring module above.
  registerMemberTermsModule(app, deps);
  // Story 3.6b — member signup ₹110 Vyawastha Shulk surface (UPI Intent + UTR self-attest →
  // AR-67 receipt always; the FIRST production member.vyawastha_shulk_paid + member.lock_in_entered
  // caller, emitted ONLY when the 5-condition lock-in gate passes). Member-session-gated.
  registerVyawasthaShulkModule(app, deps);
  // Story 3.15 — "Did someone help you register?" (the signup `assisted` step: GET status / POST a helper's 6-digit code,
  // resolved through Story 13.2's door as of its own capture). Member-session-gated; the ONE member_attribution writer.
  registerMemberAttributionModule(app, deps);
  // Story 13.9 — a registration a field worker started for the person: read it, continue, or "This wasn't me".
  registerRegistrationDraftModule(app, deps);
  // Story 3.7 — member home-screen lock-in clock widget read surface (GET /member/lock-in-status; the
  // read seam over the 3.6b member.lock_in_entered marker — countdown + clause ref + unlock date).
  // Member-session-gated; NO write path / event / schema change.
  registerMemberHomeModule(app, deps);
  registerMemberPoolModule(app, deps);
  // Story 9.1 — the FIRST Epic-9 SURFACE: the Nominee Console read (GET /member/nominee-console). Resolves
  // the validated-nominee-with-active-pool gate (extending the Ravi-mode session-as-deceased identity) +
  // the server-computed staff-takeover-by-day-N verdict. Member-session-gated; NO write path / event /
  // schema change. Composes the built 8.3/8.11 surfaces client-side; the 9.3 upload + 9.6 pill are seams.
  registerNomineeConsoleModule(app, deps);
  // Story 11b.4 — the family memorial: the family (Ravi-mode session-as-deceased) writes it and sends it with the nominee's
  // handover code (member routes, behind the MA17 switch), and the Trustee Panel reviews it (`memorial.review`). ⛔ No
  // public render here (row 11b-4a).
  registerMemorialModule(app, deps);
  registerMemorialReviewModule(app, deps);
  // Story 11b.4a — the helpline's take-down at the nominee's request (`memorial.takedown`; ⛔ behind the memorial switch — MP13).
  registerMemorialTakedownModule(app, deps);
  // Story 9.3 — the FIRST reconciliation SURFACE + transport (the transport Story 9.2 deferred): the
  // <BankStatementUpload> dual upload endpoints (member Ravi-mode + staff claim.file) that
  // virus-scan the uploaded file, read it (`readStatementFile`, any bank), store the raw blob (Tier-1, AR-45-wrapped),
  // emit the reconciliation.statement-uploaded provenance/engagement event + the "padh lenge" fallback task,
  // and return the ParseResultSummary. Closes the Story 9.1 engagement-writer seam (resolveLastEngagedAt).
  registerReconciliationModule(app, deps);
  // Story 9.8 — the trustee ADJUDICATION surface (a NEW module; the reconciliation module above is upload
  // transport only): the deadline-ordered cross-member open-case queue read + the per-case detail read
  // (identity decrypted + screenshot signed-URL minted here) + the four step-up-gated actions (confirm →
  // the ONLY manual contribution.confirmed path; reject → reconciliation.contribution-rejected; facilitate-
  // recovery → audited-only, no outcome event; review-and-reverse → reconciliation.confirmation-reversed →
  // held). Gated by the new reconciliation.review pariwar-dimension key + per-action step-up.
  registerReconciliationReviewModule(app, deps);
  // Story 9.7 — the member-facing RECOVERY surface's server half: the FR-32 self-verify screenshot-upload
  // transport (POST /member/self-verify/screenshot — the ONE budgeted friction surface, mandatory-only-on-
  // mismatch) + the <SelfVerifySurface> detail read (GET /member/self-verify/:poolId). PURE EVIDENCE INTAKE
  // (AC4): the upload records a blob + the reconciliation.self-verify-screenshot-uploaded event and feeds the
  // Story 9.8 review queue — it never confirms, remaps, or re-runs the matcher. Member-session-gated.
  registerSelfVerifyModule(app, deps);
  // Story 8.4 — the FIRST Epic-8 WRITE surface: pool-contribution UPI Intent + UTR self-attestation
  // (POST /member/contribution/{intent,attest}). The architecture's reserved modules/payment/ for Epic-8's
  // contribution (member→nominee) dispatch; reuses the member-pool read seam. Member-session-gated. Emits
  // the yellow contribution.utr-attested claim — NEVER the Epic-9 green flip.
  registerPaymentModule(app, deps);
  // Story 4.7 — FR-12A member-validity read surfaces: member-self (GET /member/validity; redacted, not
  // audited) + admin (GET /p/:pariwarId/admin/members/:memberId/validity; scope-gated, audited) + the
  // AR-65 admin member-search (POST …/admin/members/search over member_search_projection). Redaction +
  // audit stay in @twt/validity-service; this module maps service payload → wire DTO.
  registerMemberValidityModule(app, deps);
  // Story 5.3 — trustee WhatsApp Business config surface (FR-72): GET/PUT the per-Pariwar WA config
  // singleton + GET/PUT the per-category UTILITY template mapping, gated by pariwar.configure_channels.
  registerChannelConfigModule(app, deps);
  // Story 5.8 — trustee degraded-mode declare/revoke/read surface (AR-20 cycle-open SMS bridge): declare +
  // manual revoke + read-active, gated by pariwar.declare_degraded_mode. The declaration substrate for the
  // (future) live bridge fan-out; NO live dispatch call site here.
  registerDegradedModeModule(app, deps);
  // Story 14.1 — the disaster window (FR-98; Decision -594): propose / confirm by a DIFFERENT account / withdraw, all step-up-gated
  // under `disaster.declare`, the bounded history, and the actor-scoped active read the admin chrome banner fetches. Story 14.1a (PQ4 B,
  // `-595` item 5; `-598`): `disaster.declare` is the Pariwar Admins'; the Trustee Panel records the decision a window rests on
  // (`disaster.record_decision`); ending takes two accounts (end proposals). The window only paces the cycle-freeze commit.
  registerDisasterWindowModule(app, deps);
  // Story 6.22d — the fraud register's MEMBER BAN (`-238` cl. 2–5, `-240` cl. 5, `-477` Q5 / Q6; `-622`; the Panel's `-623`): the
  // Pariwar Admin refers a guilty finding, a Trustee Panel member imposes (ending every membership the person holds, in one
  // transaction across Pariwars) or declines, the Super Admin lifts; and the register page.
  registerFraudRegisterRoutes(app, deps);
  // Story 10.30 — the per-Pariwar directory-publication KILL-SWITCH admin surface: read + governed
  // flip (both directions, rationale required), gated by pariwar.manage_directory_publication
  // (super_admin ONLY). Makes operable, without database access, the switch Story 11a.3 shipped as a
  // mechanism — the LAUNCH GATE Decision 2026-08-21-147 cl.1 placed on the public Member Directory.
  // ⛔ The switch is still NOT an operational control: that turns on a separate >=2-trustee
  // ratification (Row 17 stays `open`), NOT on this surface existing. The effect is also NOT
  // instantaneous — /members is edge-cached with s-maxage=300.
  registerDirectoryPublicationModule(app, deps);
  // Story 11b.3a — the per-Pariwar NOMINEE-BANK MASKING SCHEDULE admin surface: read what is in
  // force + set `0 days` / `N days` / `permanent` with a required rationale, in every direction,
  // gated by pariwar.manage_nominee_bank_masking (super_admin ONLY — Decision 2026-09-02-178 ruled
  // 2026-08-28-160 cl.10(b)'s "Trust-Admin controlled" speaks to AUTHORITY and means the TRUST;
  // pariwar_admin is FORECLOSED). Makes cl.10(b)-(d)'s knob operable WITHOUT database access.
  // ⚠ The project's FIRST self-serve presentation-toggle UI — 11a.1 shipped none by design.
  // ⛔ NOT immediate: /sahyog-vivran is edge-cached at s-maxage=300, and what is served stale here
  // is a FULL ACCOUNT NUMBER. Direct SQL is NOT the operational fallback.
  registerNomineeBankMaskingModule(app, deps);
  // Story 11b.13 — the per-Pariwar DRIVE TARGET admin surface: TWO routes, ⛔ `super_admin` ONLY
  // (`pariwar.manage_drive_target_visibility`, `2026-09-04-190` cl.7(c), Trustee-ratified). They decide who may SEE the target:
  // members in the app, and/or the public on the website's drive list. ⛔ Nobody sets the target: it is calculated
  // (`2026-09-07-204` cl.2), and Story 11b.18 removed the two routes that did.
  registerDriveTargetModule(app, deps);
  // Story 11b.7 — the per-Pariwar Sahyog totals read (`reconciliation.review`; admin only,
  // Decision `2026-12-19-614`). C-3's producer for the admin console; ⛔ no public route serves it.
  registerSahyogTotalsModule(app, deps);
  // Story 6.23a (NW17) — the Super Admin's warning-reason list (add / replace; ⛔ never edit or delete).
  registerApprovalWarningReasonsModule(app, deps);
  // Story 6.36c (`-330` SW9 A) — the Super Admin's workplace list (add / rename / delist / relist a STAFF row) and the
  // Pariwar Admin's *"isn't listed"* queue (suggest / close). ⛔ No staff route writes a posting — only the member's "Yes".
  registerWorkplacesModule(app, deps);
  // Story 6.36c (SW16 (5), `-342` call 1) — a Pariwar Admin's people-who-know-me campaign: an in-app card, ⛔ a message.
  registerKnownPeopleCampaignsModule(app, deps);
  // Story 5.4 — WhatsApp inbound-webhook ingress primitive (§3.11): per-Pariwar Meta webhook receiver
  // (GET subscription challenge + POST verify-persist-ack-within-5s). Public (Meta is unauthenticated — the
  // verify-token / X-Hub-Signature-256 IS the auth; login-wall-allowlisted). Encapsulated so its raw-body
  // parser (for the HMAC) is scoped. NO business logic in the handler — the apps/jobs worker drains the queue.
  registerChannelWebhooksModule(app, deps);
  // Story 5.4 — member WhatsApp opt-in surface (FR-72 + AR-16): POST mint a PENDING opt-in (Send-Hello
  // deep-link + verification phrase) / GET status / DELETE revoke (independently revocable) — member-session
  // -gated — plus the trustee admin_action force-opt-out (member.moderate). The inbound-webhook worker
  // advances PENDING→ACTIVE; this is the member-facing half of the dual gate (AC6).
  registerWaOptInModule(app, deps);
  // Story 5.5 — member Telegram opt-in surface (FR-73, locked): POST mint a PENDING opt-in (t.me `/start`
  // deep-link) / GET status / POST revoke (independently revocable) — member-session-gated. The
  // tg-webhook-processor worker advances PENDING→ACTIVE on the bot `/start`; this is the member-facing half of
  // the dual gate (config `enabled` AND opt-in ACTIVE).
  registerTelegramOptInModule(app, deps);
  registerAnnouncementChannelsModule(app, deps);
  // Story 7.10 — member pool-engine onboarding-tutorial outcome surface (UX-DR79; AC4): POST record the
  // completion/skip as a member-level audit line (member.pool_onboarding_tutorial_completed/_skipped) —
  // member-session-gated, best-effort telemetry (the app's MMKV flag is the authoritative suppressor).
  // Standalone event (no paired mutation) → plain writeAuditEntry, no compensating chain.
  registerPoolOnboardingModule(app, deps);
  // Story 3.9 — member Life Events panel surface (FR-5): update nominees / address / transfer-in-out
  // / medical disclosure. Nominee + medical REUSE the 3.4/3.5 declare/submit services behind a member
  // step-up gate ('nominee_change' / 'medical_change'); address + posting are NEW append-only writes
  // (NO step-up) emitting the two non-transition markers member.address_updated / member.posting_updated.
  registerLifeEventsModule(app, deps);
  // Story 6.35 — the member's chosen app language (GET / PUT /api/v1/member/language).
  registerMemberLanguageModule(app, deps);
  registerMemberInviteModule(app, deps); // Story 13.7 — POST /member/invite-link
  // Story 6.36b — PEOPLE WHO KNOW ME (6.36a SW10–SW14): contact matching (positions only), asking up to three members,
  // the member's list, the requests naming the member, answering and withdrawing. `active` members only.
  registerKnownPeopleModule(app, deps);
  // Story 12.3 (`2026-12-01-538`) — the member's partner offers: the shelf below My Pool, the interest form, the partner's page,
  // the counts, the member's interests and withdraw. Every route member-session-gated, `logLevel: 'warn'` (QE13).
  registerModulesShelfModule(app, deps);
  // Story 6.36e — a nominee who is also a member: the declarer's marks (Life Events) and the marked member's requests +
  // their ONE answer. The mark itself rides the Life Events nominee declare.
  registerNomineeLinksModule(app, deps);
  // Story 3.10 — member voluntary-withdrawal surface (FR-6): step-up-gated confirm ('withdrawal'
  // context) → member.withdrawal_completed transition to `withdrawn` (₹110 forfeited; 12-month rejoin
  // lock written; history retained until Story 3.12 anonymizes). Signup rejoin-lock enforcement lives
  // in the member-auth signup handler (a pre-scope cross-tenant read), not here.
  registerWithdrawalModule(app, deps);
  // Story 3.11 — member DPDPA data-export surface (FR-95): request (session) + status-poll (session) +
  // one-time, 24h, step-up-gated ('data_export' context) ZIP download stream. The FIRST api-side queue
  // producer (enqueues DATA_EXPORT_BUILD via deps.dataExportQueue); the build/vacuum workers are apps/jobs.
  registerDataExportModule(app, deps);
  // Story 3.12 — member RTBF anonymization surface (FR-96 / DPDPA Right-To-Be-Forgotten): step-up-gated
  // confirm ('rtbf' context) → member.rtbf_anonymized transition to `anonymized` + field-level PII
  // anonymization (the inverse of the 3.11 data-export assemble). SOFT-DELETE — the member row + event
  // stream + contribution/payment/consent history are retained; only PII fields are overwritten/nulled;
  // mobile_blind_index is retained so the 3.10 12-month rejoin lock keeps firing.
  registerRtbfModule(app, deps);
  // Story 1.11a — global on-demand audit-integrity verification endpoint.
  registerAuditLogModule(app, deps);
  // Story 1.15 — global multi-Pariwar provisioning surface (pariwar.provision gate).
  registerPariwarProvisioningModule(app, deps);
  // Story 2.4 — Niyamavali amendment workflow (tenant-scoped; the first consumer of
  // the Story 2.2 tone-review publish gate).
  registerRulesModule(app, deps);
  // Story 2.6 — T&C version registry trustee write surface (tenant-scoped;
  // audit-or-throw create + approve, gated on tc.publish / tc.approve).
  registerTermsModule(app, deps);
  // Story 7.5 / 7.21 — the contribution amount (FR-15): one trustee enters a change, a different one approves it (an emergency: both with a
  // step-up). Fires the member-notification scaffolding seam at the approval.
  registerPoolFixedAmountModule(app, deps);
  // Story 10.1 — the Helpdesk create-ticket primitive (the FIRST Epic-10 surface): POST
  // /api/v1/p/:pariwarId/helpdesk/tickets resolves member_scope_context, snapshots the in-force
  // routing-policy version, deterministically routes (category × scope), persists the ticket + genesis
  // event + projected state in one tx, and audits the routing decision via withCompensatingAudit. The
  // member/operator/admin surfaces are Stories 10.2/10.3/10.4.
  registerHelpdeskModule(app, deps);
  registerMemberDataRightsModule(app, deps);
  // Story 10.26 — the personal-event ASSERTION (member-session-gated): POST
  // /api/v1/p/:pariwarId/member/contributions/personal-events records that a personal event affected
  // a contribution, supplying `contribution.personal_event_excuse_claimed` and activating R7(G).
  // ⚖ It RECORDS; it grants nothing. The ratified Niyamavali §3.1 says the assertion "grants no
  // restoration relief and carries no consequence of its own" — there is no reviewer, no approval and
  // no GET, because there is nothing for a member to check back on.
  registerContributionsModule(app, deps);
  // Story 10.5 — the News/Blog admin authoring surface (the FIRST non-helpdesk Epic-10 surface):
  // list/create/read/edit + submit/approve(+tone-review sign-off)/schedule/publish, gated on the NEW
  // `news.manage` key (pariwar-dimension). The domain owns author≠reviewer + the tone gate; the
  // apps/jobs NEWS_PUBLISH worker owns the audience fan-out (crypto boundary). The PUBLIC blog read is
  // served by apps/public (unauthenticated), not here.
  registerNewsBlogModule(app, deps);
  // Story 10.7 — the reports-&-exports library (FR-58A): request/poll/one-time-24h-download of standard
  // report templates (member roster, contribution-rate-by-district, audit-log query), scope-respecting +
  // PII-masked. The admin analog of the 3.11 member data-export: the async assembly + masking run in the
  // apps/jobs REPORT_EXPORT_BUILD worker (crypto boundary); this request path only authorizes (per-template
  // key, Decision 6), enqueues, and streams the finished artifact.
  registerReportsModule(app, deps);
  // Story 10.8 — the FR-58C feature-flag admin surface (catalog + effective inventory + versions +
  // the flip). The inventory routes are what make "no secret flags" real.
  registerFeatureFlagsModule(app, deps);
  // Story 6.33 — the questionnaire CHAIN (`-304` Q7 / Q8): propose / approve / return / withdraw in a Pariwar; make live /
  // direct / revert at global scope (the Super Admin, step-up).
  registerQuestionnaireVersionsModule(app, deps);
  // Story 10.12 — the FR-54 per-Pariwar custom-fields admin surface: the definition-set read
  // (in-force + full history in ONE call, so the two panels cannot be read at different instants),
  // publish-or-retire through ONE route (retirement IS a version — a separate `/retire` route would
  // be a second write path for the governance fence to be forgotten on), and the member value
  // read/write. Gated on the TWO NEW pariwar-dimension keys `pariwar.view_custom_fields` /
  // `pariwar.manage_custom_fields` (catalog 28 → 29) — the read/write split is deliberate, so an
  // auditor can see what a tenant collects without holding the authority to change it.
  //
  // ⚠ WHAT THIS MODULE DOES NOT OWN. The FENCE lives in the domain writer
  // (`customFields.publishDefinitionVersion`), not here, so it cannot be skipped by adding a route —
  // and the `custom-field-governance` CI gate asserts that writer is the only INSERT site in the
  // repo. There is NO member-facing dynamic form renderer in v1: custom-field VALUES are written
  // through this API only, because the UX spec has no form-builder grammar and §11 calls component
  // grammar tenant-invariant (a gated deferral + ESCALATION 5, not an oversight).
  registerCustomFieldsModule(app, deps);
  // Story 10.9 — the FR-58B banner/popup manager. The ADMIN authoring surface (list/create/edit +
  // publish/retract) is gated on the NEW `banner.manage` key (pariwar-dimension); the MEMBER surface
  // (the server-RESOLVED at-most-one-banner + one-popup read, and the idempotent per-member dismiss)
  // is member-session-gated with no RBAC key and its own openScopeTx. Visibility is a pure READ-TIME
  // window — nothing is enqueued, no worker activates or archives a banner, and nothing fans out
  // (banners are in-app, NOT channel-dispatched).
  registerBannerModule(app, deps);
  // Story 12.2 (`2026-11-01-433`) — the admin MODULE surface (author a partner offer as a draft, partners, publish by a
  // non-author with step-up, withdraw). `module.manage`; the first production caller of the 12.1 primitive. ⛔ Member route.
  registerMarketplaceModule(app, deps);
  // Story 13.1 — register a field worker (`field_worker.register`, district dimension) + allocate their attribution code.
  registerFieldWorkerModule(app, deps);
  // Story 13.3a — the field worker's OWN app: the Pariwar choice, refresh and logout (the sign-in is the member login — `-558`) and
  // the worker's home (`GET /api/v1/field-worker/me` — district + code, through 13.2's door).
  registerFieldWorkerAuthRoutes(app, deps);
  registerFieldWorkerSelfModule(app, deps);
  // Story 14.3 — the personal data breach register (`/api/v1/data-protection/…`; GLOBAL, `breach.manage`; decision `2026-11-20-467`).
  registerDataProtectionModule(app, deps);
  registerSurveyModule(app, deps);
  // Story 10.10 — the FR-56 member-moderation surface: suspend / terminate / restore with
  // registry-driven reason codes, a MANDATORY Tier-1-encrypted rationale, full attribution and —
  // uniquely in Epic 10 — STEP-UP gating on three distinct action contexts. It gates on the EXISTING
  // `member.moderate` key (no new key; PERMISSION_CATALOG_VERSION stays 28). Moderation is an
  // event-derived OVERLAY on the member's own stream: `members.state` is never touched, and the
  // enforcement surface is the moderation conjunction in @twt/validity-service (Decision 8, AMENDED
  // by Story 10.17: `is_valid` = COVERAGE, and the separate `is_assignable` = DONOR ROSTER, on which
  // a SUSPENDED member stays TRUE — only termination removes them).
  registerMemberModerationRoutes(app, deps);
  // Story 3.13 — staff check a typed-in identity while the member is alive (PRD FR-2's "trustee validation"): the queue, the
  // detail, the record and the audited number reveal (`member.validate_identity` / `member.reveal_mobile_for_identity_check`).
  // ⛔ CI gate scans this module (F7b) — its API tests prove the human-actor chain on every route.
  registerIdentityCheckRoutes(app, deps);
  // Story 10.22 — the Niyamavali §8.8 moderation appeal. A SIBLING module, not an extension of the
  // moderation routes above: the two have different audiences (a member and an operator file; the
  // Trustee Panel alone determines) and different gates (`member.moderate` vs the Panel-only
  // `member.decide_moderation_appeal`). Folding them together would put the appeal behind the key
  // held by the authority it exists to hold to account.
  registerModerationAppealRoutes(app, deps);
  // Story 10.11 — the FR-57 Trustee-Lite list + signals surface: ONE read-only GET aggregating six
  // trustee-attention sources (cycle freeze / R9 voting / concealment / appeals / reconciliation /
  // moderation) plus the DETECTION-ONLY R7 violator arm. An AGGREGATOR — it owns no table, no
  // migration, no event type and no permission key (`PERMISSION_CATALOG_VERSION` stays 28), and every
  // row is a read-time lens over a row another story already ships. Per-SECTION authorization runs in
  // the handler over six existing keys (the 10.7 dynamic-key precedent); a section the caller cannot
  // act on is ABSENT, never present-and-empty. NOT step-up-gated — it writes nothing and decrypts
  // nothing (back to the 10.3/10.4/10.5/10.8/10.9 chain).
  registerTrusteeLiteModule(app, deps);
  // Story 11a.3 — the PUBLIC Member Directory read. ⛔ The ONE deliberately-unauthenticated module
  // on this server that serves member PII, and the reason it is here rather than on `apps/public`
  // is capability, not taste (`2026-08-20-143` cl.1): the Tier-1 KYC-name decrypt needs KMS deps,
  // the abuse signal needs the BYPASSRLS audit writer, and the anti-enumeration ceiling needs a
  // rate-limit store — `apps/public` verifiably has none of the three. Its defence is written in
  // `modules/public-pages/routes.ts` and in `login-wall.spec.ts`'s allowlist entry.
  registerPublicPagesModule(app, deps);
  // Story 1.14 — honeypot trap routes (emit abuse.honeypot on a hit; hidden).
  registerHoneypot(app, deps);

  await app.ready();
  return app;
}
