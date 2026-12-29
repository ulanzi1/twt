// TanStack Router route tree (Story 1.11b, DD-1).
//
// Code-based routing (a recorded DD-1 deviation from file-based codegen — keeps the
// `tsc → vite build` gate + CI deterministic for this 3-route dev surface; the
// committed TanStack Router stack, §4.7, is unchanged). Routes:
//   /                 → redirect to /audit/integrity
//   /login            → the minimal admin login (DD-2)
//   /audit/integrity  → the trustee verify surface, gated on audit.verify (AC-1)

import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';

import { ChannelConfigRoute } from './routes/ChannelConfigRoute.js';
import { CycleFreezeRoute } from './routes/CycleFreezeRoute.js';
import { DegradedModeRoute } from './routes/DegradedModeRoute.js';
import { DisasterWindowRoute } from './routes/DisasterWindowRoute.js';
import { DirectoryPublicationRoute } from './routes/DirectoryPublicationRoute.js';
import { DriveTargetRoute } from './routes/DriveTargetRoute.js';
import { NomineeBankMaskingRoute } from './routes/NomineeBankMaskingRoute.js';
import { GroundInspectionRoute } from './routes/GroundInspectionRoute.js';
import { HelpdeskOperatorRoute } from './routes/HelpdeskOperatorRoute.js';
import { CorrectionQueueRoute } from './routes/CorrectionQueueRoute.js';
import {
  ClosureLettersRoute,
  CorrectionClosuresRoute,
  CorrectionDirectionsRoute,
  CorrectionEscalationsRoute,
  EscalationsPickerRoute,
} from './routes/CorrectionClosureRoutes.js';
import { CertificateRemindersRoute } from './routes/CertificateReminderRoutes.js';
import { FeeBankDatesRoute } from './routes/FeeBankDatesRoute.js';
import { ApprovalWarningReasonsRoute } from './routes/ApprovalWarningReasonsRoute.js';
import { QuestionnaireVersionsRoute } from './routes/QuestionnaireVersionsRoute.js';
import { WorkplaceRequestsRoute } from './routes/WorkplaceRequestsRoute.js';
import { WorkplacesRoute } from './routes/WorkplacesRoute.js';
import { NomineeRefusalsRoute } from './routes/NomineeRefusalsRoute.js';
import { FraudInvestigationsRoute } from './routes/FraudInvestigationsRoute.js';
import { NomineeWorkRoute } from './routes/NomineeWorkRoute.js';
import { BankStatementsRoute } from './routes/BankStatementsRoute.js';
import { StatementFileRoute } from './routes/StatementFileRoute.js';
import { FraudRegisterRoute } from './modules/fraud-register/index.js';
import { LapseExceptionsRoute } from './modules/lapse-exceptions/index.js';
import { ClaimAppealsRoute, validateClaimAppealsSearch } from './routes/ClaimAppealsRoute.js';
import { IdentityCheckDetailRoute } from './modules/identity-checks/IdentityCheckDetailPage.js';
import { IdentityChecksRoute } from './modules/identity-checks/IdentityChecksPage.js';
import { NomineeCorrectionsRoute } from './routes/NomineeCorrectionsRoute.js';
import { HelpdeskQueueRoute } from './routes/HelpdeskQueueRoute.js';
import { NewsRoute } from './routes/NewsRoute.js';
import { BannersRoute } from './routes/BannersRoute.js';
import { ModuleDetailRoute, ModuleNewRoute, ModulesRoute, validateModuleDetailSearch, validateModuleNewSearch } from './routes/ModulesRoute.js';
import { FieldWorkerApprovalsRoute } from './routes/FieldWorkerApprovalsRoute.js';
import { FieldWorkerBroughtInRoute } from './routes/FieldWorkerBroughtInRoute.js';
import { FieldWorkerBroughtInWorkerRoute } from './routes/FieldWorkerBroughtInWorkerRoute.js';
import { FieldWorkerFindRoute } from './routes/FieldWorkerFindRoute.js';
import { FieldWorkerAppealsRoute } from './routes/FieldWorkerAppealsRoute.js';
import { FieldWorkerReachChecksRoute } from './routes/FieldWorkerReachChecksRoute.js';
import { FieldWorkerSignalsRoute } from './routes/FieldWorkerSignalsRoute.js';
import { FieldWorkerMoveRequestsRoute } from './routes/FieldWorkerMoveRequestsRoute.js';
import { FieldWorkerRegisterRoute } from './routes/FieldWorkerRegisterRoute.js';
import { SurveysRoute } from './routes/SurveysRoute.js';
import { FeatureFlagsRoute } from './routes/FeatureFlagsRoute.js';
import { CustomFieldsRoute } from './routes/CustomFieldsRoute.js';
import { ReportsRoute } from './routes/ReportsRoute.js';
import { HelpdeskTicketRoute } from './routes/HelpdeskTicketRoute.js';
import { HelplineClaimRoute } from './routes/HelplineClaimRoute.js';
import { R9VotingRoute } from './routes/R9VotingRoute.js';
import { FixedAmountRoute } from './routes/FixedAmountRoute.js';
import { ReconciliationReviewRoute } from './routes/ReconciliationReviewRoute.js';
import { TrusteeLiteRoute } from './routes/TrusteeLiteRoute.js';
import { ModerationAppealsRoute } from './routes/ModerationAppealsRoute.js';
import { MemorialReviewDetailRoute, MemorialReviewRoute } from './routes/MemorialReviewRoute.js';
import { MemorialTakedownDriveRoute, MemorialTakedownRoute } from './routes/MemorialTakedownRoute.js';
import { VerifierConsoleRoute } from './routes/VerifierConsoleRoute.js';
import { BreachIncidentRoute, BreachReportingRoute } from './routes/BreachReportingRoute.js';
import { IntegrityRoute } from './routes/IntegrityRoute.js';
import { LoginPage } from './routes/LoginPage.js';
import { validateLoginSearch } from './routes/login-next.js';
import { MemberSearchRoute } from './routes/MemberSearchRoute.js';
import { NiyamavaliRoute } from './routes/NiyamavaliRoute.js';
import { ProvisioningRoute } from './routes/ProvisioningRoute.js';
import { RootErrorComponent, RootLayout } from './routes/RootLayout.js';

const rootRoute = createRootRoute({
  component: RootLayout,
  errorComponent: RootErrorComponent,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/audit/integrity' });
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  // Story 6.25 (RE9 A) — the sign-in return path: `next` is carried as given and ALLOWLISTED by `LoginPage` (`login-next.ts`) —
  // only the allowlisted routes' own paths are ever followed — the nominee-refusal list, the fraud work-list, the Move requests page (⛔ an
  // open redirect).
  validateSearch: validateLoginSearch,
  component: LoginPage,
});

const integrityRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/audit/integrity',
  component: IntegrityRoute,
});

// Story 14.3 (decision `2026-11-20-467`) — the personal data breach register. Trust-wide (no Pariwar in the path); gated on the
// GLOBAL `breach.manage` grant by the module's own gate (advisory — the server is the boundary).
const breachReportingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/data-protection/breaches',
  component: BreachReportingRoute,
});
const breachIncidentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/data-protection/breaches/$incidentId',
  component: BreachIncidentRoute,
});

const provisioningRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/provisioning',
  component: ProvisioningRoute,
});

// Story 2.4 — the FIRST `/p/:pariwarId/`-scoped admin route (the Niyamavali
// amendment workflow). The path-scoped `pariwarId` threads into the tenant-scoped
// API calls.
const niyamavaliRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/niyamavali',
  component: NiyamavaliRoute,
});

// Story 4.7 — the tenant-scoped admin member-search + `<MemberStatusPanel>` surface.
const memberSearchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/members',
  component: MemberSearchRoute,
  // Story 6.22d (6.22d-CR1-P2) — `?member=<id>` opens one member (the fraud register's cards link here). A UUID or nothing.
  validateSearch: (search: Record<string, unknown>): { member?: string } =>
    typeof search['member'] === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search['member'])
      ? { member: search['member'].toLowerCase() }
      : {},
});

// Story 5.3 — the tenant-scoped trustee WhatsApp Business config surface (FR-72).
const channelConfigRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/channel-config',
  component: ChannelConfigRoute,
});

// Story 5.8 — the tenant-scoped trustee degraded-mode declare/revoke surface (AR-20 SMS bridge).
const degradedModeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/degraded-mode',
  component: DegradedModeRoute,
});

// Story 14.1 — the tenant-scoped disaster window (propose / confirm by a different account / withdraw). Story 14.1a — the Trustee
// Panel's recorded decisions and the two-account end on the same page; linked from the TopBar inside any Pariwar (DL6 A — the server's
// 403 is the gate: Pariwar Admins hold `disaster.declare`, the Trustee Panel `disaster.record_decision`).
const disasterWindowRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/disaster-window',
  component: DisasterWindowRoute,
});

// Story 10.30 — the tenant-scoped directory-publication KILL SWITCH (super_admin only). The surface
// Decision 2026-08-21-147 cl.1 made a launch gate for the public Member Directory. Un-linked by
// design, like its degraded-mode / feature-flags / cycle-freeze siblings.
const directoryPublicationRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/directory-publication',
  component: DirectoryPublicationRoute,
});

// Story 11b.3a — the tenant-scoped NOMINEE-BANK MASKING SCHEDULE (super_admin only). `2026-08-28-160`
// cl.10(b)-(d)'s knob, made operable without database access. ⚠ The project's FIRST self-serve
// presentation-toggle UI — 11a.1 shipped none by design. Un-linked, like its siblings.
const nomineeBankMaskingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/nominee-bank-masking',
  component: NomineeBankMaskingRoute,
});

// Story 11b.13 — the tenant-scoped page that decides who may SEE a drive's target (`2026-09-04-190` cl.7(c)): ⛔ only a super_admin
// changes it; a pariwar_admin is told so, on the server's 403 rather than on any client-side role check. ⛔ Nobody sets the target:
// it is calculated (Story 11b.18). Un-linked, like its siblings.
const driveTargetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/drive-target',
  component: DriveTargetRoute,
});

// Story 6.3 — the tenant-scoped helpline operator console (claim intake on a caller's behalf).
const helplineRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/helpline',
  component: HelplineClaimRoute,
});

// Story 10.3 — the tenant-scoped helpdesk operator console (call-to-ticket on a member's behalf, SM-1 C3).
const helpdeskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/helpdesk',
  component: HelpdeskOperatorRoute,
});

// Story 10.4 — the tenant-scoped helpdesk RESPONDER console (queue + ticket detail with transitions).
const helpdeskQueueRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/helpdesk/queue',
  component: HelpdeskQueueRoute,
});
const helpdeskTicketRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/helpdesk/tickets/$ticketId',
  component: HelpdeskTicketRoute,
});

// Story 10.5 — the tenant-scoped News/Blog authoring console (list + editor + submit/approve/schedule/publish).
const newsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/news',
  component: NewsRoute,
});

// Story 10.9 — the tenant-scoped banner/popup console (list + editor + live preview + the AC5
// visibility verdict + publish/retract). Distinct from the News/Blog console above: banners are
// time-bounded in-app chrome, not dispatched announcements.
const bannersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/banners',
  component: BannersRoute,
});

// Story 12.2 — the tenant-scoped partner-offer (module) console: the list, the authoring wizard (`?from=` pre-fills a
// corrected copy) and one module (publish by a non-author with step-up; withdraw; `?created=true` right after Create draft).
// The static `new` segment outranks the `$moduleId` param.
const modulesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/modules',
  component: ModulesRoute,
});

const moduleNewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/modules/new',
  validateSearch: validateModuleNewSearch,
  component: ModuleNewRoute,
});

const moduleDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/modules/$moduleId',
  validateSearch: validateModuleDetailSearch,
  component: ModuleDetailRoute,
});

// Story 13.1a — the field-worker console: find a worker and show their code (the nav link's target), register a worker, and the
// workers awaiting approval. The static `register` / `approvals` segments are their own routes.
const fieldWorkersFindRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers',
  component: FieldWorkerFindRoute,
});

const fieldWorkersRegisterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/register',
  component: FieldWorkerRegisterRoute,
});

const fieldWorkersApprovalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/approvals',
  component: FieldWorkerApprovalsRoute,
});

// Story 13.1d (AD10) — the move requests between District Admins, and the officer's notices.
const fieldWorkersRequestsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/requests',
  component: FieldWorkerMoveRequestsRoute,
});

// Story 13.1f (AD13) — the appeals against endings.
const fieldWorkersAppealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/appeals',
  component: FieldWorkerAppealsRoute,
});

// Story 13.4 — "Members brought in": the counts page (a static segment) and one worker's members (beside the `$fieldWorkerId` param).
const fieldWorkersBroughtInRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/brought-in',
  component: FieldWorkerBroughtInRoute,
});

const fieldWorkersBroughtInWorkerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/$fieldWorkerId/brought-in',
  component: FieldWorkerBroughtInWorkerRoute,
});

// Story 13.6 — "Patterns to check" (a static segment, beside the others).
const fieldWorkersSignalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/patterns',
  component: FieldWorkerSignalsRoute,
});

// Story 13.6a — "People who cannot be reached" (a static segment, beside the others).
const fieldWorkersReachChecksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/field-workers/not-reached',
  component: FieldWorkerReachChecksRoute,
});

// Story 10.15 — the tenant-scoped survey/poll console (list + authoring editor + the aggregate
// results dashboard + publish/close). ⚠ A SURVEY IS ADVISORY: it gathers member views and decides
// nothing. Distinct from the banners console above (time-bounded in-app chrome) and from News/Blog
// (dispatched announcements) — the three share no component.
const surveysRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/surveys',
  component: SurveysRoute,
});

// Story 10.7 — the tenant-scoped reports-&-exports console (request/poll/one-time-download).
const reportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/reports',
  component: ReportsRoute,
});

// Story 10.8 — the tenant-scoped feature-flag inventory console (the "no secret flags" surface + the flip).
// Story 10.12 — the tenant-scoped per-Pariwar custom-fields console (FR-54): the in-force definition
// list, the publish form over the FIXED type allowlist, and the per-definition Retire action.
// Deliberately minimal — the UX spec has no form-builder or per-Pariwar settings grammar (§11 calls
// component grammar tenant-invariant), so a richer surface would mean inventing UX (ESCALATION 5).
// There is NO member-facing renderer: custom-field VALUES are written through the API only in v1.
const customFieldsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/custom-fields',
  component: CustomFieldsRoute,
});

const featureFlagsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/feature-flags',
  component: FeatureFlagsRoute,
});

// Story 6.7 — the tenant-scoped ground-inspection console (schedule/notes/photos/complete/refusal).
const groundInspectionRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/ground-inspection',
  component: GroundInspectionRoute,
});

// Story 6.10 — the tenant-scoped READ-ONLY verifier console (single-case, entered by claim id).
const verifierConsoleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/claims/$claimCaseId/verify',
  component: VerifierConsoleRoute,
});

// Story 6.18 (AC11) — the District Admin's CORRECTION QUEUE: the claims a Pariwar Admin sent back,
// and the ones this District Admin's own check marked `does_not_match`.
// ⭐ A STATIC segment, and it ⛔ cannot collide with the `$claimCaseId` route above — that route's
// param is validated as a UUID at the API boundary, and TanStack Router prefers a static segment
// over a parametric one at the same depth.
const correctionQueueRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/claims/under-correction',
  component: CorrectionQueueRoute,
  // Story 6.19b (AC4, AC8b) — `?claim=<id>` highlights one row; `?escalated=true` is the Pariwar Admin's filter.
  validateSearch: (search: Record<string, unknown>): { claim?: string; escalated?: boolean } => ({
    ...(typeof search['claim'] === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search['claim'])
      ? { claim: search['claim'] }
      : {}),
    ...(search['escalated'] === true || search['escalated'] === 'true' ? { escalated: true } : {}),
  }),
});

// Story 6.19c (AC8c) — the correction CLOSURE's pages: the Pariwar Admin's decisions, the Super Admin's held claims
// (`?claim=` opens one), the named directee's inbox, the District Admin's closure letters, and the Super Admin's
// top-level Pariwar picker (a global role — ⛔ never a cross-tenant read).
const correctionClosuresRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/correction/closures',
  component: CorrectionClosuresRoute,
});
const correctionEscalationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/correction/escalations',
  component: CorrectionEscalationsRoute,
  validateSearch: (search: Record<string, unknown>): { claim?: string } =>
    typeof search['claim'] === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search['claim'])
      ? { claim: search['claim'] }
      : {},
});
const correctionDirectionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/correction/directions',
  component: CorrectionDirectionsRoute,
});
const closureLettersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/correction/closure-letters',
  component: ClosureLettersRoute,
});
// Story 6.19d (AC5) — the District Admin's "Certificate reminders" list and its one-letter form (key (1)).
const certificateRemindersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/certificate-reminders',
  component: CertificateRemindersRoute,
});
// Story 6.39a (DL10) — the finance officer's bank dates for joining fees recorded after the death.
const feeBankDatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/fee-bank-dates',
  component: FeeBankDatesRoute,
});
// Story 6.23a (NW17) — the Super Admin's warning-reason list (add / replace; ⛔ never edit or delete).
const approvalWarningReasonsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/approval-warning-reasons',
  component: ApprovalWarningReasonsRoute,
});
// Story 6.33 (QE16) — the questionnaire chain: propose / approve / return / withdraw; the Super Admin makes live, adds
// directly, reverts (both kinds on ONE page).
const questionnaireVersionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/questionnaires',
  component: QuestionnaireVersionsRoute,
});
// Story 6.36c (SW9 A) — the Super Admin's workplace list (add / rename / delist / relist a STAFF row; ⛔ delete).
const workplacesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/workplaces',
  component: WorkplacesRoute,
});
// Story 6.36c (SW9 A / SW16 (5)) — the Pariwar Admin's "isn't listed" queue (suggest / close) + the campaign control.
const workplaceRequestsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/workplace-requests',
  component: WorkplaceRequestsRoute,
});
const escalationsPickerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/correction/escalations',
  component: EscalationsPickerRoute,
});

// Story 6.20 (D14) — the Pariwar Admin's `-239` refusal READ surface (a notification, ⛔ never an
// approval step).
const nomineeRefusalsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/nominee-refusals',
  component: NomineeRefusalsRoute,
});

// Story 6.22 (DL10 (iv)) — the District Admin's work-list of claims flagged for a fraud investigation.
const fraudInvestigationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/fraud-investigations',
  component: FraudInvestigationsRoute,
});

// Story 6.22c (N8) — what waits about a nominee and a fraud, or about paying a person who proves succession.
const nomineeWorkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/nominee-work',
  component: NomineeWorkRoute,
});

// Story 6.22d (AC11) — the fraud register: the member bans (refer → impose / decline → lift). The server's 403 is the gate.
const fraudRegisterRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/fraud-register',
  component: FraudRegisterRoute,
});

// Story 6.16a (AC1) — the appeals of refused claims. The server's 403 is the gate.
const claimAppealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/claim-appeals',
  component: ClaimAppealsRoute,
  validateSearch: validateClaimAppealsSearch,
});
// Story 6.39c (AC10) — the trustees' cases about lapsed memberships. The server's 403 is the gate.
const lapseExceptionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/lapse-exceptions',
  component: LapseExceptionsRoute,
});

// Story 3.13 (DL11, DL13) — the identity-check queue (FR-2's trustee-action queue) and one member's identity check.
const identityChecksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/identity-checks',
  component: IdentityChecksRoute,
});
const identityCheckDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/identity-checks/$memberId',
  component: IdentityCheckDetailRoute,
});

// Story 6.20 (AC7) — the Pariwar Admin's queue of NOMINEE corrections awaiting step 2.
const nomineeCorrectionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/nominee-corrections',
  component: NomineeCorrectionsRoute,
});

// Story 6.13 — the tenant-scoped State-Trustee cycle-freeze (bulk-approval) surface.
const cycleFreezeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/cycle-freeze',
  component: CycleFreezeRoute,
});

// Story 6.14 — the tenant-scoped R9 special-case voting panel surface.
const r9VotingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/r9-voting',
  component: R9VotingRoute,
});

// Story 7.5 — the tenant-scoped trustee fixed-amount schedule surface (FR-15).
const fixedAmountRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/pool-fixed-amount',
  component: FixedAmountRoute,
});

// Story 9.8 — the tenant-scoped reconciliation review queue (the trustee adjudication surface).
const reconciliationReviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/reconciliation-review',
  component: ReconciliationReviewRoute,
});

// Story 7.14 (DL1) — the drives with their bank statements: the helpline adds one, a reviewer sets one aside.
const bankStatementsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/bank-statements',
  component: BankStatementsRoute,
});

// Story 7.17 (DL1) — one statement that the system could not read: its file, the list, the second person.
const statementFileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/bank-statements/$statementEventId',
  component: StatementFileRoute,
});

// Story 10.11 — the Trustee-Lite worklist: every trustee-attention item across six sources, in one
// list, each row cross-linking to the surface where the trustee actually acts.
const trusteeLiteRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/trustee',
  component: TrusteeLiteRoute,
});

// Story 10.22 — the Trustee Panel's §8.8 moderation-appeal console. ⚠ NOT reachable from the
// helpdesk: `trustee_panel` holds no helpdesk capability at all, so a filed appeal has no operator
// queue to surface on and this route IS its discoverability (D6).
const moderationAppealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/moderation/appeals',
  component: ModerationAppealsRoute,
});

// Story 11b.4 — the Trustee Panel's review of a family's memorial (AC9): the queue (pending / decided) and one version with
// its whole chain. ⚠ Reachable from the nav inside a Pariwar context — `trustee_panel` holds ⛔ helpdesk capability, so no
// other queue would surface a memorial waiting for review.
const memorialReviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/memorial-reviews',
  component: MemorialReviewRoute,
});

const memorialReviewDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/memorial-reviews/$submissionId',
  component: MemorialReviewDetailRoute,
});

// Story 11b.4a — the helpline's take-down of a family memorial at the nominee's request (AC11): the lookup by registered
// mobile + the open requests, and one drive (the call-back, the smaller-fix script, the take-down).
const memorialTakedownRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/memorial-takedowns',
  component: MemorialTakedownRoute,
});

const memorialTakedownDriveRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/p/$pariwarId/memorial-takedowns/$poolId',
  component: MemorialTakedownDriveRoute,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  integrityRoute,
  breachReportingRoute,
  breachIncidentRoute,
  provisioningRoute,
  niyamavaliRoute,
  memberSearchRoute,
  channelConfigRoute,
  degradedModeRoute,
  disasterWindowRoute,
  directoryPublicationRoute,
  nomineeBankMaskingRoute,
  driveTargetRoute,
  helplineRoute,
  helpdeskRoute,
  helpdeskQueueRoute,
  helpdeskTicketRoute,
  newsRoute,
  bannersRoute,
  modulesRoute,
  moduleNewRoute,
  moduleDetailRoute,
  fieldWorkersFindRoute,
  fieldWorkersRegisterRoute,
  fieldWorkersApprovalsRoute,
  fieldWorkersRequestsRoute,
  fieldWorkersAppealsRoute,
  fieldWorkersBroughtInRoute,
  fieldWorkersSignalsRoute,
  fieldWorkersReachChecksRoute,
  fieldWorkersBroughtInWorkerRoute,
  surveysRoute,
  reportsRoute,
  featureFlagsRoute,
  customFieldsRoute,
  groundInspectionRoute,
  verifierConsoleRoute,
  correctionQueueRoute,
  correctionClosuresRoute,
  correctionEscalationsRoute,
  correctionDirectionsRoute,
  closureLettersRoute,
  certificateRemindersRoute,
  feeBankDatesRoute,
  approvalWarningReasonsRoute,
  questionnaireVersionsRoute,
  workplacesRoute,
  workplaceRequestsRoute,
  escalationsPickerRoute,
  nomineeRefusalsRoute,
  fraudInvestigationsRoute,
  nomineeWorkRoute,
  fraudRegisterRoute,
  lapseExceptionsRoute,
  claimAppealsRoute,
  identityChecksRoute,
  identityCheckDetailRoute,
  nomineeCorrectionsRoute,
  cycleFreezeRoute,
  r9VotingRoute,
  fixedAmountRoute,
  reconciliationReviewRoute,
  bankStatementsRoute,
  statementFileRoute,
  trusteeLiteRoute,
  moderationAppealsRoute,
  memorialReviewRoute,
  memorialReviewDetailRoute,
  memorialTakedownRoute,
  memorialTakedownDriveRoute,
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
