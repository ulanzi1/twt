// packages/contracts/src/claims/index.ts
//
// Claim-subsystem contracts barrel (Story 6.2). Consume via the `@twt/contracts` TOP
// barrel (the nominee/index.ts convention — there is no subpath `exports` map):
//   import { ClaimIntakeInitiateRequest } from '@twt/contracts';
//
// 6.2 lands the member-app claim-filing DTOs (handover-trust OTP + intake). 6.3 adds the
// helpline-mediated (operator-console) intake DTOs (./helpline.ts). The claim case object /
// verification-stage / appeal surfaces land at 6.5+/6.10+.

export * from './filing.js';
export * from './helpline.js';
// Story 6.38 — the claim door's 409 code + the five refusal reasons (mirrored from the domain).
export * from './intake-refusal.js';
// Story 6.4 — the ICP convergence-resolution DTOs (pending list + merge + override) for the
// operator/trustee <ConvergenceDecisionStrip>.
export * from './convergence.js';
// Story 6.5 — the FROZEN OcrProvider port + DTOs + the provider-neutral error taxonomy
// (death-certificate OCR extraction seam) and the claim-document upload wire DTOs +
// the reusable ClaimDocumentStorage port.
export * from './ocr.js';
export * from './documents.js';
// Story 6.8 — the claim-time nominee bank-detail collection DTOs (dual-account #1/#2 collection +
// the IFSC-lookup read). NON-PII presence-view responses; the IFSC wire regex re-declared.
export * from './nominee-bank.js';
// Story 6.9 — the claim-time DPDPA consent DTOs (three granular opt-ins + revoke; CONSUMER of the
// Story 2.7 consent registry). Constrained ['en','hi'] locale; NON-PII presence-view responses; the
// request carries box selections + locale only (the server resolves the canonical consent copy).
export * from './dpdpa-consent.js';
// Story 6.10 — the READ-ONLY verifier-console compound read model (VerifierConsolePacket): the six
// signal sections over the four-state vocabulary (present|empty|unavailable|not_available_yet), the
// D10 concealment tri-state, and the response envelope. NO adjudication controls (Story 6.11).
export * from './verifier-console.js';
// Story 6.27b (PM24) — the approvers' read of the neighbours' answers (the console's peer-mesh section, reused).
export * from './peer-answers.js';
// Story 6.11 — the verifier adjudication (approve/deny/escalate/revise) DTOs (the FIRST verifier WRITE):
// the request DTOs (outcome + reason_code + rationale?, .strict() — server-derived actor identity, R5),
// the outcome↔reason-code compat superRefine (AC8), and the NON-PII decision response.
export * from './verification-decision.js';
// Story 6.23a (NW16, NW17) — the Super Admin's warning-reason list: list / add / replace (⛔ no edit, ⛔ no delete).
export * from './approval-warning-reasons.js';
// Story 6.18 — the nominee NAME CHECK DTOs (`2026-09-19-226` cl.3/cl.5): the district-gated read that
// shows each live bank account's HOLDER NAME beside the nominees the deceased member DECLARED, plus the
// filer's note — the ONE named exception to nominee-bank.ts's "never echo the holder name" rule, named
// there too — and the District Admin's per-account verdict write (matches | clerical_difference + one of
// the three cl.2 reasons | does_not_match). ⛔ NO join, NO match rule and NO computer comparison anywhere
// (Trap 1): two independent lists are shown, a person decides, the decision is recorded. The name fields
// are DISCRIMINATED UNIONS, not nullable strings — responses are serializer-parsed, and `unreadable` vs
// `anonymized` are different facts a District Admin must not be shown as one another.
export * from './nominee-name-check.js';
export * from './withheld-note.js';
// Story 6.20 — the nominee declaration history on the console: timeline, snapshots, determination,
// correction (raise + two approvals) and the Pariwar Admin's `-239` refusal read surface.
export * from './nominee-declaration.js';
// Story 6.21a — the District Admin's death-certificate REVIEW (accept / reject) and its on-demand HISTORY.
export * from './death-certificate.js';
// Story 6.19a — the claim CONTACT RECORD: the member's full request (by rank) and the helpline's partial one (by
// nominee version), the admin presence read (⛔ no value) and the operator's plaintext read-back (plain bounded
// strings — the decrypt-failed sentinel must parse). The claimant-to-nominee relationship is the DERIVED
// `ClaimantNomineeRelationship` (nominee/declaration.ts).
export * from './contact.js';
// Story 6.12 — the member-facing shepherd read DTO (GET /member/claims/:id/shepherd) backing the mobile
// <ShepherdContactCard>: a discriminated union (assigned → display_name + role_label + contact snapshot |
// not_assigned). The E.164 wire regex is re-declared (no @twt/domain import).
export * from './shepherd.js';
// Story 6.13 — the State-Trustee cycle-freeze (bulk-approval) DTOs (the FIRST state_trustee WRITE surface):
// the two-bucket pending-list read model (CycleFreezePendingResponse), the per-claim decision request
// (approve | deny | route_to_r9 | resolve_escalation, with the D-F required-reason-code superRefine), and
// the client-generated-idempotency-key bulk commit request/response. The trustee outcome/reason-code wire
// enums are re-declared value-aligned with the @twt/domain pgEnums (the browser-bundle rule; lockstep-pinned).
export * from './cycle-freeze.js';
// Story 6.19b — the correction-return chase: the District Admin's mark change, the posted letters (write, delivery,
// the gated address read, the screenshot's signed read).
export * from './correction-chase.js';
// Story 6.19c — the correction CLOSURE: the request, the Pariwar Admin's decision, the Super Admin's review and decision,
// the directions, "no correction needed", the closure letters and the re-file confirmation.
export * from './correction-closure.js';
// Story 6.19d — the replacement-certificate reminder: the District Admin's list, the ONE letter, its delivery, the gated
// address read and the screenshot's signed read (key (1)).
export * from './certificate-reminder.js';
// Story 6.37c — the District Admin's CALL RECORD (both chases) and the gated number reveal.
export * from './contact-call.js';
// Story 6.37c — the LEAF the chase views and the call record share (the ladder's follow-up / ask, the call DTO).
export * from './contact-ladder.js';
// Story 6.14 — the R9 special-case voting DTOs (the R9 panel surface + the FIRST claim-flow read of the
// niyamavali clause registry): the queue + per-claim panel model (clause snapshot + immutable panel roster +
// live votes + tally), the open (clause-id superRefine + non-empty roster) / vote (rationale required ≤500) /
// finalize / cancel requests, and the votes-by-trustee transcript. The R9 wire enums + clause-id set are
// re-declared value-aligned with the @twt/domain pgEnums + R9_VOTING_CLAUSE_IDS (browser-bundle rule; lockstep-pinned).
export * from './r9-voting.js';
// Story 6.15 — the verifier concealment-linkage assessment DTOs (the human-supplied
// claim.concealed_ima_condition_linked fact): the tri-state record/revise request (kind + optional Tier-1
// note, .strict() — server-derived actor identity, R5) + the NON-PII assessment response. `kind` is
// re-declared value-aligned with the @twt/domain claim_concealment_assessment_kind pgEnum (browser-bundle rule).
export * from './concealment-assessment.js';
// Story 6.16 — the internal 3-stage appeal DTOs (the LAST story of Epic 6): initiate (no deadline, D-E),
// Stage-1 District-Admin review, the Stage-2 panel open/vote/finalize/cancel (the R9 shape minus the clause),
// Stage-3 Trustee decision, the AC6 decisions-by-reviewer audit query (+ the D-H sla_breached/elapsed_days
// fields), and the member-facing appeal-status view. All enums re-declared value-aligned with the @twt/domain
// appeal pgEnums (browser-bundle rule); a lockstep test pins them.
export * from './appeal.js';
// Story 6.28 (OP14 (b)) — one payment per death: the approval surfaces' `finally_approved_elsewhere` + the close action.
export * from './one-payment-per-death.js';
// Story 6.27a (PM11, PM12) — the neighbours' answer screens: the member's and the helpline's list / detail / save / submit
// shapes, mirroring the domain questionnaire's WIRE shape (a test-only lockstep — ⛔ never a domain import here).
export * from './peer-request.js';
// Story 6.32 — the inspector's questionnaire for the family at the ground inspection (reuses the neighbours' served shape).
export * from './ground-inspection-questionnaire.js';
// Story 6.22 — the fraud register's investigation: the flag, the finding (behind FRAUD_FINDING_STEP_UP_CONTEXT), the console
// read (notes withheld uniformly), the helpline's per-member list and the District Admin's work-list. `alive_confirmation`
// is value-aligned with @twt/domain's FRAUD_ALIVE_CONFIRMATIONS (lockstep-pinned).
export * from './fraud-flag-history.js';
export * from './fraud-investigation.js';
export * from './nominee-finding-line.js';
export * from './nominee-investigation.js';
// Story 6.39 — the staff membership check before any drive: its request (⛔ a date), write response, preview, the
// console packet's gate section and the domain-mirrored vocabularies (pinned by `claims-membership-check.test.ts`).
export * from './membership-check.js';
// Story 6.39c — one trustee's decision about a lapsed membership: the lists, the case, the claimant's number and the decision (each behind its own step-up).
export * from './lapse-exception.js';
// Story 6.39a — the finance officer's bank date for a joining fee recorded after the death: the POST (behind
// FEE_BANK_DATE_STEP_UP_CONTEXT), the three-section list and the domain-mirrored vocabularies (pinned by `claims-fee-bank-date.test.ts`).
export * from './fee-bank-date.js';
// Story 6.39d — staff enter the payment reference the family gives for a yearly fee, while a lapse holds the claim.
export * from './renewal-reference.js';
// Story 6.41 — the helpline's code: the refusal's reason after the claimant's code, and the check before a family files.
export * from './helpline-caller-code.js';
export * from './helpline-answer.js';
// Story 6.43 — what a family writes and sends with its review; the code text's language.
export * from './appeal-family.js';
export * from './helpline-code-locale.js';
