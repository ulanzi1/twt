// Story 6.20 — the nominee declaration surfaces' error wording, shared by the verifier console, the
// Pariwar Admin's queue and the helpline's raise (one table, so the three can ⛔ never drift). PURE.

import { isMembershipCheckWaitReason } from '@twt/contracts';

import { ApiError } from '../../api/client.js';
import { formatIstDate } from '../identity-checks/format.js';
import { fraudInvestigationEn, verifierConsoleEn as t } from './i18n-en.js';

/**
 * Story 6.20 (AC5) — the approval gate's `nominee_determination_required` 409, worded by its REASON
 * (`never_determined` | `empty_declaration` | `unversioned` | `incoherent`, and since Story 6.22c
 * `person_unconfirmed` | `no_honest_nominee`). Shared with the trustee
 * surfaces, which meet the same 409 when a correction supersedes the determination.
 */
export function nomineeDeterminationRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'never_determined';
  return t.nomineeDeclaration.approvalGate[reason] ?? t.nomineeDeclaration.approvalGate.never_determined!;
}

/**
 * The same 409 on a TRUSTEE surface (the cycle freeze, R9 voting), worded by its REASON (code review
 * 2026-09-24b) — `unversioned` / `empty_declaration` are ⛔ not "waiting for the District Admin to determine".
 */
export function trusteeDeterminationRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'never_determined';
  return t.nomineeDeclaration.trusteeApprovalGateByReason[reason] ?? t.nomineeDeclaration.trusteeApprovalGate;
}

/**
 * Story 6.21a (D7) — the approval gate's `…death_certificate_acceptance_required` 409, worded by its REASON
 * (`no_certificate` | `not_reviewed` | `rejected` | `determination_stale`). ⛔ Never a denial: the claim waits.
 */
export function deathCertificateAcceptanceRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'not_reviewed';
  return t.deathCertificate.approveBlocked[reason] ?? t.deathCertificate.approveBlocked.not_reviewed!;
}

/** The same 409 on a TRUSTEE surface (the cycle freeze, R9 voting) — the District Admin or the family acts. */
export function trusteeDeathCertificateAcceptanceRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'not_reviewed';
  return t.deathCertificate.trusteeApprovalGate[reason] ?? t.deathCertificate.trusteeApprovalGate.not_reviewed!;
}

/**
 * ⭐ Story 6.26a (GI11) — the approval gate's `…ground_inspection_required` 409 (`verifier_decision.` / `cycle_freeze.` /
 * `r9_voting.`), worded by its REASON (`no_completed_inspection` | `certificate_check_required`). ⛔ Never a denial.
 */
export function groundInspectionRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'no_completed_inspection';
  return t.groundInspectionGate.approveBlocked[reason] ?? t.groundInspectionGate.approveBlocked.no_completed_inspection!;
}

/** The same 409 on a TRUSTEE surface (the cycle freeze, R9 voting) — the inspector acts, the claim waits. */
export function trusteeGroundInspectionRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'no_completed_inspection';
  return t.groundInspectionGate.trusteeApprovalGate[reason] ?? t.groundInspectionGate.trusteeApprovalGate.no_completed_inspection!;
}

/**
 * ⭐ Story 6.24a (RF5, F9) — a FINAL approval's `…suspicion_appeal_pending` 409 (`cycle_freeze.` / `r9_voting.` /
 * `verifier_decision.`), worded by its REASON (`appeal_not_filed` | `appeal_open`). ⛔ Never a denial: the claim waits.
 */
export function suspicionAppealPendingMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason;
  const gate = t.suspicionRefusal.approvalGate;
  return reason === 'appeal_not_filed' || reason === 'appeal_open' ? gate[reason] : t.suspicionRefusal.approvalGateUnknown;
}

/**
 * ⭐ Story 6.28 (OP2, OP14 (c)) — a FINAL approval's `…death_already_finally_approved` 409 (`cycle_freeze.` / `r9_voting.` /
 * `verifier_decision.` — defensive, P1 is ⛔ never stopped). ⛔ Never a denial: the claim is stopped, ⛔ never refused.
 */
export function deathAlreadyFinallyApprovedMessage(): string {
  return t.onePaymentPerDeath.approvalGate;
}

/**
 * ⭐ Story 6.24a (RF13) — `reviseDecision`'s `…suspicion_reason_locked` 409. Names the HELD claim by its reference
 * only (RF10's convention — ⛔ no name, ⛔ no note), read from the server's `details.held_claim_reference`. Missing
 * ⇒ "another claim" (a complete, grammatical phrase — ⛔ never a bare empty splice).
 */
export function reasonLockedMessage(err: ApiError): string {
  const reference = (err.details as { held_claim_reference?: string } | undefined)?.held_claim_reference;
  const held = reference ? `${t.suspicionRefusal.claim} ${reference}` : t.suspicionRefusal.anotherClaim;
  return t.suspicionRefusal.reasonLocked.replace('{held}', held);
}

/**
 * Story 6.19a (D14) — the approval gate's `…claim_contact_required` 409 (`verifier_decision.` / `cycle_freeze.` /
 * `r9_voting.`), worded by its REASON — the same words on every screen: the claim WAITS, and the helpline can add
 * the details. ⛔ Never a denial, ⛔ never "try again".
 */
export function claimContactRequiredMessage(err: ApiError): string {
  const reason = (err.details as { reason?: string } | undefined)?.reason ?? 'no_record';
  return t.claimContact.approvalGate[reason] ?? t.claimContact.approvalGate.no_record!;
}

/**
 * ⭐ Story 6.39 (DL5, DL12; G16) — the approval gate's `…membership_check_required` 409 (`verifier_decision.` /
 * `cycle_freeze.` / `r9_voting.`), worded by its REASON (`not_checked` | `stale` | `fee_after_death` |
 * `identity_not_confirmed`) for the SURFACE it is shown on — the instruction for a fee paid after the death differs:
 * the console's District Admin denies with the reason, the final vote refuses with it, and the R9 panel's denial
 * does not take it (⛔ instruction there). ⛔ Never a raw code: an unknown reason falls back to "not checked".
 * (The `closure.` surfaces show the API's own message — `closureErrorText`.)
 */
export function membershipCheckRequiredMessage(err: ApiError, surface: 'console' | 'final_vote' | 'r9'): string {
  const reason = (err.details as { reason?: unknown } | undefined)?.reason;
  const words = surface === 'console' ? t.membershipCheck.approveBlocked : surface === 'final_vote' ? t.membershipCheck.finalVoteGate : t.membershipCheck.r9Gate;
  return (isMembershipCheckWaitReason(reason) ? words[reason] : undefined) ?? words.not_checked!;
}

/**
 * ⭐ Story 6.22f (DL4) — the approval gate's `….fraud_flag_closure_required` 409, the same words on every screen: the claim WAITS.
 * Review round 2 (CR2-D1): the words follow the 409's `details` — WHO it waits on (`reason`) and whether the doubt was opened again
 * (`reopened_at`) — so a raced refusal reads as the flag line does once the page is refreshed. An unknown or absent reason is the
 * first line (⛔ a raw code, ⛔ a blank). ALL five approval surfaces word it here (`closureErrorText` calls this too): ⛔ the
 * API's message, whose date the server printed.
 */
export function fraudFlagClosureRequiredMessage(err?: ApiError): string {
  const a = fraudInvestigationEn.approver;
  const details = (err?.details ?? {}) as { reason?: unknown; reopened_at?: unknown };
  const reopened = typeof details.reopened_at === 'string' ? formatIstDate(details.reopened_at) : null;
  if (details.reason === 'flag_open_no_district_admin') return reopened === null ? a.waitingNoDistrictAdmin : a.waitingReopenedNoDistrictAdmin(reopened);
  if (details.reason === 'flag_open_super_admin_only') return reopened === null ? a.waitingSuperAdminOnly : a.waitingReopenedSuperAdminOnly(reopened);
  return reopened === null ? a.waiting : a.waitingReopened(reopened);
}

/** ⭐ Story 6.39b — `….died_within_joining_wait_not_shown` (DL8) — the deny reason needs the gate to show the wait. */
export function diedWithinJoiningWaitNotShownMessage(): string {
  return t.membershipCheck.diedWithinJoiningWaitNotShown;
}

/**
 * ⭐ Story 6.39c (DL6, DL8a, DL9, DL9a) — the lapse's guards on a denial, by the code's LAST part (`verifier_decision.` / `cycle_freeze.` / `r9_voting.` /
 * `closure.`), one table for every surface. `undefined` for any other error.
 */
export function lapseGuardMessage(err: ApiError): string | undefined {
  const table = t.membershipCheck.lapseGuard;
  const key = err.code.slice(err.code.lastIndexOf('.') + 1);
  return err.status === 409 && Object.hasOwn(table, key) ? table[key] : undefined;
}

/** `….fee_paid_after_death_not_shown` (DL9) — the deny reason needs a membership check that found it. */
export function feePaidAfterDeathNotShownMessage(): string {
  return t.membershipCheck.feePaidAfterDeathNotShown;
}

/** Story 6.39 — recording the check: the typed refusals (`membership_check.<reason>`), each with its instruction. */
export function membershipCheckErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'admin.display_name_missing') return t.decision.displayNameMissing;
    if (err.status === 401) return t.membershipCheck.sessionExpired;
    if (err.status === 403) return t.membershipCheck.forbidden;
    const reason = err.code.startsWith('membership_check.') ? err.code.slice('membership_check.'.length) : '';
    const text = t.membershipCheck.refused[reason];
    if (text) return text;
  }
  return t.membershipCheck.refusedGeneric;
}

/** Story 6.21a — the review's typed refusals (`death_certificate_review.<reason>`), each with its instruction. */
export function deathCertificateReviewErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'admin.display_name_missing') return t.decision.displayNameMissing;
    if (err.status === 401) return t.deathCertificate.sessionExpired;
    if (err.status === 403) return t.deathCertificate.forbidden;
    const reason = err.code.startsWith('death_certificate_review.') ? err.code.slice('death_certificate_review.'.length) : '';
    const text = t.deathCertificate.refused[reason];
    if (text) return text;
    if (err.status === 400) return t.deathCertificate.invalid;
  }
  return t.deathCertificate.refusedGeneric;
}

/** Story 6.20 — the determination's typed refusals, each with the instruction that fixes it. */
export function nomineeDeterminationErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'admin.display_name_missing') return t.decision.displayNameMissing;
    if (err.status === 401) return t.nomineeDeclaration.determine.sessionExpired;
    if (err.status === 403) return t.nomineeDeclaration.determine.forbidden;
    // The handler answers a missing claim as `claim.not_found`, ⛔ not a `nominee_determination.` code.
    if (err.code === 'claim.not_found') return t.nomineeDeclaration.determine.refused.not_found!;
    const reason = err.code.startsWith('nominee_determination.') ? err.code.slice('nominee_determination.'.length) : '';
    const text = t.nomineeDeclaration.determine.refused[reason];
    if (text) return text;
    // A schema refusal (`request.invalid`) — after the typed codes, so a typed 400 keeps its own words.
    if (err.status === 400) return t.nomineeDeclaration.determine.invalid;
  }
  return t.nomineeDeclaration.determine.refusedGeneric;
}

/**
 * Story 6.20 — a nominee correction's typed refusals. `kind` picks the schema-refusal wording: a RAISE is
 * about the name and mobile, a DECISION about the note (adversarial review 2026-09-24b).
 */
// ⚠ `kind` is REQUIRED (review 2026-09-24c): a default let a raise caller that forgot it show the note wording.
export function nomineeCorrectionErrorMessage(err: unknown, kind: 'raise' | 'decide'): string {
  if (err instanceof ApiError) {
    if (err.code === 'admin.display_name_missing') return t.decision.displayNameMissing;
    if (err.status === 401) return t.nomineeDeclaration.corrections.sessionExpired;
    if (err.status === 403) return t.nomineeDeclaration.corrections.forbidden;
    if (err.code === 'claim.not_found') return t.nomineeDeclaration.corrections.refused.claim_not_found!;
    const reason = err.code.startsWith('nominee_correction.') ? err.code.slice('nominee_correction.'.length) : '';
    const text = t.nomineeDeclaration.corrections.refused[reason];
    if (text) return text;
    // A schema refusal (`request.invalid`) — after the typed codes, so a typed 400 keeps its own words.
    if (err.status === 400) {
      return kind === 'raise' ? t.nomineeDeclaration.corrections.invalid : t.nomineeDeclaration.corrections.invalidDecision;
    }
  }
  return t.nomineeDeclaration.corrections.refusedGeneric;
}

// ── Story 6.23b — the LATER approvers' warning refusals (`cycle_freeze.` / `r9_voting.` / `closure.`), one helper per
// code suffix, wired by each page's `errorMessage` through an `endsWith` arm (RD6). ⛔ Never "try again", ⛔ never a code.

/** `….warning_reason_required` — a reason (or its note) is missing while a warning shows. */
export function warningReasonRequiredMessage(err: ApiError): string {
  // Code review 2026-10-06 (P36): a runtime check, not a blind `as` cast — `details` crosses the HTTP wire
  // untyped (`Record<string, unknown>`), so a differently-shaped payload must not silently pick the wrong copy.
  const details = err.details as Record<string, unknown> | undefined;
  const missing = typeof details?.['missing'] === 'string' ? details['missing'] : undefined;
  return missing === 'note' ? t.approvalWarnings.noteRequiredError : t.approvalWarnings.errors.warningReasonRequired;
}

/** `….warning_reason_ungrounded` — a reason was sent while ⛔ no warning shows. */
export function warningReasonUngroundedMessage(): string {
  return t.approvalWarnings.errors.warningReasonUngrounded;
}

/** `….warning_reason_unavailable` — the chosen reason was replaced since the page loaded. */
export function warningReasonUnavailableMessage(): string {
  return t.approvalWarnings.errors.warningReasonUnavailable;
}

/** `….late_warning_reason_required` — THE WAIT; with `own_reason_excluded`, why the approver's own reason cannot clear their own approval. */
export function lateWarningReasonRequiredMessage(err: ApiError, surface: 'trustee' | 'r9' = 'trustee'): string {
  const details = err.details as Record<string, unknown> | undefined;
  const own = details?.['own_reason_excluded'] === true;
  const base = t.approvalWarnings.errors.lateWarningReasonRequired;
  if (!own) return base;
  return `${base} ${surface === 'r9' ? t.approvalWarnings.later.ownReasonExcludedR9 : t.approvalWarnings.later.ownReasonExcluded}`;
}

/** `r9_voting.approve_votes_need_warning_reason` — the voters named must revise. */
export function approveVotesNeedWarningReasonMessage(err: ApiError): string {
  const details = err.details as Record<string, unknown> | undefined;
  const rawIds = details?.['vote_ids'];
  const ids = Array.isArray(rawIds) ? rawIds.filter((i): i is string => typeof i === 'string') : [];
  // Code review 2026-10-06 (P37): `vote_ids` is always non-empty when the server throws this error — but if a
  // malformed/missing payload ever slipped through, `Math.max(ids.length, 1)` would confidently show "One approve
  // vote…" even when the true count is higher. Say so without a number instead of guessing one.
  if (ids.length === 0) return t.approvalWarnings.errors.approveVotesNeedWarningReasonUnknownCount;
  return t.approvalWarnings.errors.approveVotesNeedWarningReason(ids.length);
}

/**
 * Every 6.23b warning refusal in ONE place for a page's `errorMessage` (each arm keyed on the code SUFFIX, so the same
 * words reach `cycle_freeze.`, `r9_voting.` and `closure.`). `undefined` ⇔ none of them.
 */
export function laterApprovalWarningErrorMessage(err: unknown, surface: 'trustee' | 'r9' = 'trustee'): string | undefined {
  if (!(err instanceof ApiError)) return undefined;
  // Story 6.27b (BD4) — the ONE neutral refusal (⛔ a kind, ⛔ a count).
  if (err.code.endsWith('.own_ground_visit_pending')) return t.ownVisitPending;
  if (err.code.endsWith('.warning_reason_required')) return warningReasonRequiredMessage(err);
  if (err.code.endsWith('.warning_reason_ungrounded')) return warningReasonUngroundedMessage();
  if (err.code.endsWith('.warning_reason_unavailable')) return warningReasonUnavailableMessage();
  if (err.code.endsWith('.late_warning_reason_required')) return lateWarningReasonRequiredMessage(err, surface);
  if (err.code.endsWith('.approve_votes_need_warning_reason')) return approveVotesNeedWarningReasonMessage(err);
  return undefined;
}
