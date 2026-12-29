// Claims module barrel — Story 6.2 (member app) + Story 6.3 (helpline).
//
// The module now serves BOTH claim-filing surfaces, both live callers of the Story 6.1 claim
// primitive, both converging on the SAME `initiateIntake` dedup core (claims.service.ts):
//   · member-app (Ravi-mode, 6.2): /api/v1/member/claims/* — handover-trust OTP + intake,
//     member-session-gated, deriving the pariwar from the session.
//   · helpline (operator, 6.3): /api/v1/p/:pariwarId/admin/claims/intake — the operator files
//     on a caller's behalf, scope-gated by the admin chain + the operator's own admin step-up.
//
// Wired into server.ts next to registerNomineeModule. The member surface owns its scope tx
// (openScopeTx); the helpline surface rides the scope-resolution middleware's scope tx.

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerConvergenceRoutes } from './claims.convergence.routes.js';
import { registerGroundInspectionRoutes } from './claims.ground-inspection.routes.js';
import { registerHelplineClaimsRoutes } from './claims.helpline.routes.js';
import { registerClaimsRoutes } from './claims.routes.js';
import { registerVerificationDecisionRoutes } from './claims.verification-decision.routes.js';
import { registerVerifierConsoleRoutes } from './claims.verifier-console.routes.js';
import { registerNomineeNameCheckRoutes } from './claims.nominee-name-check.routes.js';
import { registerNomineeDeclarationRoutes } from './claims.nominee-declaration.routes.js';
import { registerDeathCertificateRoutes } from './claims.death-certificate.routes.js';
import { registerFraudInvestigationRoutes } from './claims.fraud-investigation.routes.js';
import { registerNomineeInvestigationRoutes } from './claims.nominee-investigation.routes.js';
import { registerMembershipCheckRoutes } from './claims.membership-check.routes.js';
import { registerLapseExceptionRoutes } from './claims.lapse-exception.routes.js';
import { registerFeeBankDateRoutes } from './claims.fee-bank-date.routes.js';
import { registerRenewalReferenceRoutes } from './claims.renewal-reference.routes.js';
import { registerClaimContactRoutes } from './claims.contact.routes.js';
import { registerCorrectionChaseRoutes } from './claims.correction-chase.routes.js';
import { registerCorrectionClosureRoutes } from './claims.correction-closure.routes.js';
import { registerCertificateReminderRoutes } from './claims.certificate-reminder.routes.js';
import { registerCorrectionEscalationRoutes } from './claims.correction-escalation.routes.js';
import { registerRefileConfirmationRoutes } from './claims.refile-confirmation.routes.js';
import { registerShepherdRoutes } from './claims.shepherd.routes.js';
import { registerCycleFreezeRoutes } from './claims.cycle-freeze.routes.js';
import { registerR9VotingRoutes } from './claims.r9-voting.routes.js';
import { registerConcealmentAssessmentRoutes } from './claims.concealment-assessment.routes.js';
import { registerAppealRoutes } from './claims.appeal.routes.js';
import { registerPeerRequestHelplineRoutes } from './claims.peer-request.helpline.routes.js';
import { registerPeerRequestMemberRoutes } from './claims.peer-request.member.routes.js';
import { registerPeerAnswersRoutes } from './claims.peer-answers.routes.js';

export function registerClaimsModule(app: FastifyInstance, deps: AppDeps): void {
  registerClaimsRoutes(app, deps);
  registerHelplineClaimsRoutes(app, deps);
  // Story 6.4 — the ICP convergence-resolution surface (pending list + merge + override).
  registerConvergenceRoutes(app, deps);
  // Story 6.7 — the ground-inspection admin surface (schedule/reschedule/findings/complete/refusal/photos/read).
  registerGroundInspectionRoutes(app, deps);
  // Story 6.10 — the READ-ONLY verifier-console bounded compound signals view (one district-gated GET).
  registerVerifierConsoleRoutes(app, deps);
  // Story 6.27b (PM24) — the approvers' read of the neighbours' answers (one `cycle.freeze`-gated GET, at a later step only).
  registerPeerAnswersRoutes(app, deps);
  // Story 6.18 — the nominee NAME CHECK: the district-gated read that shows each account's holder
  // name beside the declared nominees, and the District Admin's recorded verdict (`-226` cl.3/cl.5).
  registerNomineeNameCheckRoutes(app, deps);
  // Story 6.20 — the nominee declaration history: timeline, snapshots, determination, corrections, refusals.
  registerNomineeDeclarationRoutes(app, deps);
  // Story 6.21a — the death certificate's clear-date rule: the District Admin's accept / reject review and
  // the on-demand history of every certificate (each kept — `2026-09-25-243`).
  registerDeathCertificateRoutes(app, deps);
  // Story 6.22 — the fraud register's investigation (the flag, the finding, the console read, the helpline list, the work-list).
  registerFraudInvestigationRoutes(app, deps);
  registerNomineeInvestigationRoutes(app, deps);
  // Story 6.39 — the staff membership check before any drive (`-424` Q1 (a) C, `-430` Q1 B): the District Admin's
  // preview (both dates, the comparison the system made) and the recorded check.
  registerMembershipCheckRoutes(app, deps);
  // Story 6.39c — one trustee decides about a claim whose membership had lapsed before the death.
  registerLapseExceptionRoutes(app, deps);
  // Story 6.39a — the finance officer's bank date for a joining fee recorded after the death (`-473` Q2 B): the list of
  // claims held on their fee and the recorded date (step-up). The membership check then compares it (DL6).
  registerFeeBankDateRoutes(app, deps);
  // Story 6.39d — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim.
  registerRenewalReferenceRoutes(app, deps);
  // Story 6.19a — the claim CONTACT RECORD's admin routes: the helpline's write (claim.file + step-up), the
  // presence-only read (claim.view_nominee_name_check, district) and the operator's plaintext read-back.
  registerClaimContactRoutes(app, deps);
  // Story 6.19b — the correction-return chase: the District Admin's mark change and posted letters (keys (1), (7)).
  registerCorrectionChaseRoutes(app, deps);
  // Story 6.19c — the correction CLOSURE: the District Admin's request and "no correction needed" (keys (2), (8)), the
  // Pariwar Admin's decision (key (3), D27 under cycle.freeze), the closure letter (key (1)); the Super Admin's review and
  // decision (keys (5), (4)) and the directee's inbox; the re-file confirmation after a closure (key (6)).
  registerCorrectionClosureRoutes(app, deps);
  // Story 6.19d — the replacement-certificate reminder's District Admin list and its ONE letter (key (1)).
  registerCertificateReminderRoutes(app, deps);
  registerCorrectionEscalationRoutes(app, deps);
  registerRefileConfirmationRoutes(app, deps);
  // Story 6.11 — the verifier adjudication WRITE surface (approve/deny/escalate + step-up-gated revise).
  registerVerificationDecisionRoutes(app, deps);
  // Story 6.12 — the R6 manual shepherd reassignment WRITE surface (claim.assign_shepherd, district-gated).
  registerShepherdRoutes(app, deps);
  // Story 6.13 — the State-Trustee cycle-freeze (bulk-approval) surface: the two-bucket pending list +
  // per-claim decision + the step-up-gated bulk commit (cycle.freeze, pariwar-gated; the FIRST
  // state_trustee-facing surface). The commit fires the POST-COMMIT pool-spawn trigger seam (AC6).
  registerCycleFreezeRoutes(app, deps);
  // Story 6.14 — the R9 special-case voting panel surface: the queue + per-claim panel + open/vote/finalize/
  // cancel + votes-by-trustee (claim.r9_vote, pariwar-gated; finalize additionally r9_finalize step-up-gated).
  // The CONSUMER end of 6.13's routeToR9 parking seam; finalize is the sole lifecycle-changer (claim.r9_outcome).
  registerR9VotingRoutes(app, deps);
  // Story 6.15 — the verifier concealment-linkage assessment WRITE surface (claim.verify, district-gated):
  // records/revises the human-supplied claim.concealed_ima_condition_linked fact. A review annotation — it
  // flags/routes, NEVER denies (the State Trustee alone decides at cycle-freeze, D-B).
  registerConcealmentAssessmentRoutes(app, deps);
  // Story 6.16 — the internal 3-stage appeal surface (the LAST story of Epic 6): member/operator initiate +
  // member status + Stage-1 District-Admin review (district-gated) + the Stage-2 State-Trustee panel
  // (pariwar-gated; finalize step-up-gated) + Stage-3 Trustee discretion (pariwar-gated + step-up) + the AC6
  // decisions-by-reviewer audit query. Reversal emits the claim.reversed publish hook (D-A; no public page reads it since Story 6.39c); every admin
  // stage route is covered by the claim-adjudication human-actor CI gate. Gated per-Pariwar by the D-G
  // legal-review go-live config until counsel clears it.
  registerAppealRoutes(app, deps);
  // Story 6.27a (PM11) — the neighbours' answer screens, the MEMBER side: the open list, one request, the auto-save and
  // Submit (member-session-gated; ⛔ Turnstile; DARK until 6.27c texts anyone — an untexted ping is a 404).
  registerPeerRequestMemberRoutes(app, deps);
  // Story 6.27a (PM12) — the HELPLINE side: the operator records the answers of a neighbour who phones (6.3's chain +
  // step-up; the same texted-only gate; ONLY that neighbour's answers).
  registerPeerRequestHelplineRoutes(app, deps);
}
