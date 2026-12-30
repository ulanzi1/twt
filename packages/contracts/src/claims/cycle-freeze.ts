// packages/contracts/src/claims/cycle-freeze.ts
//
// State-Trustee cycle-freeze (bulk-approval) transport DTOs — Story 6.13 (the FIRST state_trustee WRITE
// surface + the FIRST live emitter of the Story 6.1 cycle-freeze events). The request/response wire
// shapes for the three surfaces:
//   · GET  /api/v1/p/:pariwarId/admin/cycle-freeze/pending  → the two-bucket pending list (AC1)
//   · POST /api/v1/p/:pariwarId/admin/cycle-freeze/decision → per-claim vote/route/resolve (AC2/AC3/AC4/AC4b)
//   · POST /api/v1/p/:pariwarId/admin/cycle-freeze/commit   → the step-up-gated bulk commit (AC5)
//
// ── Contracts discipline (the verification-decision.ts precedent) ───────────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). So the trustee outcome
// + reason-code wire enums AND the compat/required rules are RE-DECLARED here, value-aligned with the
// domain `state_trustee_decision_outcome` / `state_trustee_reason_code` pgEnums + the domain
// `REASON_CODE_OUTCOME_COMPAT` / `reasonCodeRequiredForOutcome` (D-F). The DOMAIN copy is the canonical
// source of truth + the defense-in-depth enforcement point; THIS is the value-aligned wire mirror that
// produces the 400 at the boundary. A cross-package LOCKSTEP test pins the two. ALL objects `.strict()`.
//
// ── R5 — the request carries NO actor identity (server-derived only) ────────────────────────
// `actor_display` (and any actor id) is NEVER accepted from the client — the server resolves it from
// `users.display_name` and snapshots it. The DTOs are `.strict()`, so a smuggled `actor_display` (or any
// unknown field) is a 400.
//
// ── claim_case_id is a BODY field, not a path param (Task 1 note) ────────────────────────────
// Unlike the 6.11 path-scoped `:claimCaseId` route, this surface's RBAC is PARIWAR-dimension (not
// claim-scoped), so there is no structural need for a `:claimCaseId` path segment — the target claim is a
// strict-UUID body field.

import { z } from 'zod';

import { isBlank } from '../_common/primitives.js';

// ⭐ ONE TUPLE, IMPORTED — ⛔ not a fourth hand-written copy (code review 2026-09-20). The
// browser-bundle rule forbids importing `@twt/domain` from a contract; it says nothing about
// importing a SIBLING CONTRACT in the same package, which is what this is. Before this there were
// five copies of the clerical-reason tuple (domain, the claim event payload, this file,
// `nominee-name-check.ts` and `verifier-console.ts`), and the responses are serializer-PARSED — so
// a value present in one copy and missing from another is a 500 in production with no failing test.
import { NomineeNameClericalReason } from './nominee-name-check.js';
// Story 6.19b — `CorrectionMustAct` lives in `correction-chase.ts`, which imports ⛔ nothing from its siblings (a runtime
// import cycle through `nominee-name-check.ts` left a schema `undefined` at init).
import { CorrectionMustAct } from './correction-chase.js';
import { ApprovalNameHighlight } from './correction-closure.js';
// Story 6.23b — `verification-decision.ts` imports ⛔ nothing but zod (a leaf), so this cannot close a cycle.
import { ApprovalWarningReasonOption, ApprovalWarningsSummary, WarningReasonCode } from './verification-decision.js';
import { FinallyApprovedElsewhere } from './one-payment-per-death.js';
import { FraudFlagHistory } from './fraud-flag-history.js';
import { NomineeFindingLine } from './nominee-finding-line.js';
import { NoteWithheldFlag, refineWithheldPair } from './withheld-note.js';

// ── Trustee decision vocabulary wire mirror (value-aligned with @twt/domain) ────────────────

/** The three trustee decision outcomes (value-aligned with the domain `state_trustee_decision_outcome`). */
export const StateTrusteeDecisionOutcome = z.enum([
  'approved',
  'denied',
  'routed_to_r9',
  // Story 6.18 (AC11) — the Pariwar Admin RETURNED the claim to the District Admin for correction
  // (`2026-09-20-227` cl.10). ⛔ NOT a denial: the claim keeps its state, no appeal flow starts, and
  // the family is asked to fix a detail — never told their claim failed.
  'returned_for_correction',
]);
export type StateTrusteeDecisionOutcome = z.output<typeof StateTrusteeDecisionOutcome>;

/** The bounded trustee reason codes (value-aligned with the domain `state_trustee_reason_code` pgEnum).
 *  A NEW trustee-scoped set — NOT the 6.11 `VerifierReasonCode` (D-F). `other` requires the rationale. */
export const StateTrusteeReasonCode = z.enum([
  'standing_not_met',
  'documents_insufficient',
  'concealment_upheld',
  'r9_special_case',
  'r9_panel_denied',
  // Story 6.15 (AC2) — the concealment OVERRIDE approve code (the only code valid for `approved`).
  'concealment_override',
  // Story 6.39 (DL9 (b)) — the final-vote DENY's reason when the joining fee was paid after the death (the domain
  // accepts it on the final vote only, and only while the membership check says so). Mirrors the domain tuple + 0211.
  'fee_paid_after_death',
  // ⭐ Story 6.39b (DL8) — the final-vote DENY's reason when the member died within the joining wait (the domain accepts it
  // on the final vote only, and only while the gate answers `within_joining_wait`). Mirrors the domain tuple + 0226.
  'died_within_joining_wait',
  // ⭐ Story 6.39c (DL6) — the membership had LAPSED before the death (deny only; on the final vote only, while the gate answers
  // `lapsed_before_death`). Mirrors the domain tuple + 0259.
  'lapsed_before_death',
  'other',
]);
export type StateTrusteeReasonCode = z.output<typeof StateTrusteeReasonCode>;

/** Max rationale length (mirrors the 6.11 ≤500 posture). */
export const TRUSTEE_RATIONALE_MAX_CHARS = 500;

/**
 * The wire mirror of the domain `REASON_CODE_OUTCOME_COMPAT` (D-F). Which outcomes each reason code is
 * valid for. Keep value-aligned with packages/domain/src/claim/state-trustee-decision.ts (the canonical
 * source; the lockstep test pins it). NOTE `approved` requires NO code, so no code maps to it.
 */
// NOTE the DISTINCT names (`TRUSTEE_` / `isTrustee…`): the 6.11 `verification-decision.ts` contract already
// exports the generic `REASON_CODE_OUTCOME_COMPAT` / `isReasonCodeValidForOutcome` names, and both modules
// are re-exported via `export *` from the claims barrel — trustee-scoped names avoid the collision.
export const TRUSTEE_REASON_CODE_OUTCOME_COMPAT: Readonly<
  Record<StateTrusteeReasonCode, readonly StateTrusteeDecisionOutcome[]>
> = {
  standing_not_met: ['denied'],
  documents_insufficient: ['denied'],
  concealment_upheld: ['denied'],
  r9_special_case: ['routed_to_r9'],
  r9_panel_denied: ['denied'],
  // Story 6.15 (AC2) — the concealment override approves; the ONLY code pinned to `approved`. The D-F
  // presence rule is unchanged (an ordinary approve still requires no code).
  concealment_override: ['approved'],
  // Story 6.39 (DL9 (b)) — deny only.
  fee_paid_after_death: ['denied'],
  // Story 6.39b (DL8) — deny only.
  died_within_joining_wait: ['denied'],
  lapsed_before_death: ['denied'],
  // Story 6.18 (AC11) — `other` is the ONLY code valid for a return: `-227` cl.10 asks for a NOTE
  // explaining the discrepancy, ⛔ not a category, and the Panel named no return-reason vocabulary.
  other: ['denied', 'routed_to_r9', 'returned_for_correction'],
};

/** Does `outcome` REQUIRE a reason code (the D-F presence rule)? `denied` + `routed_to_r9` do; `approved`
 *  does not. Value-aligned with the domain `trusteeReasonCodeRequiredForOutcome`. */
export function trusteeReasonCodeRequiredForOutcome(outcome: string): boolean {
  // Story 6.18 (AC11) — a RETURN requires a code (always `other`) because `-227` cl.10 requires the
  // NOTE, and the rationale is what carries it. Mirrors the domain copy; the lockstep test pins both.
  return outcome === 'denied' || outcome === 'routed_to_r9' || outcome === 'returned_for_correction';
}

/** Is `reasonCode` valid for `outcome`? Value-aligned with the domain `isTrusteeReasonCodeValidForOutcome`. */
export function isTrusteeReasonCodeValidForOutcome(outcome: string, reasonCode: string): boolean {
  const allowed = TRUSTEE_REASON_CODE_OUTCOME_COMPAT[reasonCode as StateTrusteeReasonCode];
  return allowed !== undefined && allowed.includes(outcome as StateTrusteeDecisionOutcome);
}

// ── AC1 — the two-bucket pending list read model ────────────────────────────────────────────

/**
 * ONE pending case's denormalized provenance (AC1). NON-PII except the route-decrypted `verifier_rationale`
 * (ciphertext-as-stored in the accessor; decrypted only AFTER authorization at the route, AC10). The
 * verifier provenance (decision id + display + reason-code) is from `claim_verifier_decisions`; the
 * `concealment_flags` carry `concealment_review_required` from the REAL claim-scoped concealment signal
 * (Story 6.15, AC6) — sourced from the tri-state producer over the verifier ASSESSMENT
 * (`assessClaimConcealmentBulk`, ONE clamped read for the whole pending page, no per-claim N+1), NOT the
 * pre-6.15 decision-history placeholder heuristic.
 */
export const CycleFreezePendingItem = z
  .object({
    claim_case_id: z.string().uuid(),
    deceased_member_id: z.string().uuid(),
    current_state: z.string(),
    /** The live verifier decision backing this case (null if none — e.g. a reversed appeal). */
    verifier_decision_id: z.string().uuid().nullable(),
    verifier_actor_display: z.string().nullable(),
    verifier_reason_code: z.string().nullable(),
    /** The verifier's rationale — decrypted AFTER authorization at the route (fail-soft to '' on absence). ⭐ Story 6.27b
     *  code review round 2 (S18 / V6 / X2) — `null` when WITHHELD (see `verifier_rationale_withheld`). */
    verifier_rationale: z.string().nullable(),
    /** ⭐ Story 6.27b code review round 2 (X2; `withheld-note.ts`) — REQUIRED: `null` ⇔ ⛔ withheld; else `own_visit` (the
     *  reader's own ground visit on the claim is pending — EVERY bucket, whatever the note says) or `check_failed`. */
    verifier_rationale_withheld: NoteWithheldFlag,
    /** A compact, deterministic signals summary (intake provenance + verification posture). */
    signals_summary: z.string(),
    /** `[concealment_review_required]` when the claim-scoped concealment producer resolves `flagged`; else []. */
    concealment_flags: z.array(z.string()),
    /** True when the claim carries a LIVE route-to-R9 exclusion row → excluded from the commit set (AC4). */
    routed_to_r9: z.boolean(),
    /** ⭐ Story 6.16a (DL19) — the R9 panel has already APPROVED this claim: it cannot be sent to R9 again (409 `cycle_freeze.r9_already_approved`), so the card
     *  offers no referral. ⛔ True after a finding has sent the claim back to the panel. */
    r9_approved: z.boolean(),
    /** Story 6.18 (AC5/AC11) — the claim is SENT BACK FOR CORRECTION, from EITHER half: a LIVE
     *  `correction_return` row the Pariwar Admin wrote that has not been resubmitted, OR a CURRENT
     *  name check carrying a `does_not_match` (the District Admin's own verdict — no return needed).
     *  ⛔ NOT a denial — it is excluded from the commit set until the corrected accounts + a fresh
     *  passing name check land. */
    under_correction: z.boolean(),
    /** Story 6.18 (AC8) — the clerical reason CODES on the claim's CURRENT AND PASSING name check,
     *  when it accepted a difference (`-226` cl.5's highlight). ⭐ NON-PII: codes only, ⛔ never a
     *  name. Empty when no difference was recorded, or when no check exists, or when the latest
     *  check is stale or not passing. */
    name_difference_reasons: z.array(NomineeNameClericalReason),
    /** ⭐ Story 6.19c (`-273` §7) — a Super Admin approval made WITHOUT a current passing name check, or `null`. */
    approval_name_highlight: ApprovalNameHighlight.nullable(),
    /** ⭐ Story 6.23b (EA7) — the nominee-change warnings, as the viewing Pariwar Admin would approve over them. */
    /** ⭐ Story 6.28 (OP14 (b)) — another claim of this death passed the final vote / is paid (by REFERENCE), or `null`. */
    finally_approved_elsewhere: FinallyApprovedElsewhere.nullable(),
    approval_warnings: ApprovalWarningsSummary,
    /** ⭐ Story 6.22f (DL4) — the claim's fraud flag, as every approver sees it; `available: false` ⇒ Approve is disabled. */
    fraud_flag: FraudFlagHistory,
    /** ⭐ Story 6.22c (AC9) — who is paid after a finding against a nominee, in one line. */
    nominee_finding: NomineeFindingLine,
    /** ⭐ Story 6.43 (DL22, S28) — the claim was refused before, and a review changed that: the card leads to both sides, and to what the family sent. */
    after_won_appeal: z.boolean(),
    /** ⭐ Story 6.43 (DL18, S24) — when the family last sent something with its review; `null` — nothing, or the reader refused the claim (⛔ which). */
    family_sent_at: z.string().datetime().nullable(),
  })
  .strict()
  // Y5 (a) — a withheld rationale ⛔ rides beside its words.
  .superRefine(refineWithheldPair('verifier_rationale', 'verifier_rationale_withheld', null));
export type CycleFreezePendingItem = z.output<typeof CycleFreezePendingItem>;

/** ⭐ Story 14.1 (AC6) — the disaster-window throttle on the pending view (a preview). */
export const CycleFreezeDisasterThrottle = z
  .object({
    window_id: z.string().uuid(),
    monthly_claim_cap: z.number().int().min(1),
    committed_this_month: z.number().int().nonnegative(),
    remaining: z.number().int().nonnegative(),
    would_hold_claim_ids: z.array(z.string().uuid()),
  })
  .strict();
export type CycleFreezeDisasterThrottle = z.output<typeof CycleFreezeDisasterThrottle>;

/**
 * The pending-list response (AC1). Three buckets: (a) `ready_to_freeze` — claims in `verifier_approved` /
 * `reversed` ready to freeze; (b) `escalated` — the "verifier_flagged_for_state_trustee" set awaiting
 * resolution (a live `escalated` verifier decision, still at verifier_review / verification_in_progress);
 * (c) `voted_pending_commit` — claims already voted `state_trustee_approved` (this session or an earlier
 * one) that the NEXT commit will act on — surfaced so the trustee can review the full committable set
 * before pressing Commit, not just the ones they voted on just now. ⭐ Story 14.1 adds `disaster_throttle`.
 */
export const CycleFreezePendingResponse = z
  .object({
    pariwar_id: z.string().uuid(),
    ready_to_freeze: z.array(CycleFreezePendingItem),
    escalated: z.array(CycleFreezePendingItem),
    voted_pending_commit: z.array(CycleFreezePendingItem),
    /** ⭐ Story 6.23b (EA7) — the Pariwar's ACTIVE warning reasons, ONCE per response (the generic first). */
    reason_options: z.array(ApprovalWarningReasonOption),
    /**
     * ⭐ Story 14.1 (AC6, DL10 iii) — the active disaster window's pacing, or null when none is active. `would_hold_claim_ids`
     * is a PREVIEW of which approved claims the next commit would hold back (the commit, under its locks, decides).
     */
    disaster_throttle: CycleFreezeDisasterThrottle.nullable(),
  })
  .strict();
export type CycleFreezePendingResponse = z.output<typeof CycleFreezePendingResponse>;

// ── AC2/AC3/AC4/AC4b — the per-claim decision request ────────────────────────────────────────

/**
 * Story 6.18 (AC11) — the claim states a Pariwar Admin's `return_to_district_admin` is accepted from.
 * ⭐ A MIRROR of the domain's `TRUSTEE_RETURNABLE_STATES` (which the admin app cannot import — it
 * would pull `pg` into the bundle), held equal by `apps/api/tests/unit/cycle-freeze-returnable-parity.test.ts`.
 * The card uses it so it never offers a Return the server is guaranteed to refuse (code review
 * 2026-09-23b — the button showed on every `escalated` card).
 */
export const CYCLE_FREEZE_RETURNABLE_STATES = [
  'verifier_approved',
  'reversed',
  'state_trustee_freeze',
] as const;

/** The four per-claim actions. `approve`/`deny` are the frozen votes (AC2/AC3); `route_to_r9` is the
 *  metadata-only routing (AC4); `resolve_escalation` resolves a verifier escalation (AC4b, direction in
 *  `escalation_outcome`). */
export const CycleFreezeDecisionAction = z.enum([
  'approve',
  'deny',
  'route_to_r9',
  'resolve_escalation',
  // Story 6.18 (AC11) — the Pariwar Admin returns the claim to the District Admin WITH A NOTE
  // (`2026-09-20-227` cl.10). Metadata-only, the `route_to_r9` shape: ⛔ no event, ⛔ no state change,
  // ⛔ not a denial, ⛔ no appeal flow.
  'return_to_district_admin',
]);
export type CycleFreezeDecisionAction = z.output<typeof CycleFreezeDecisionAction>;

/**
 * How each outcome is NAMED in the "a reason_code is required" 400 — the words the person on the
 * other end reads. ⚠ A `Partial` on purpose: an outcome absent here falls back to its own code
 * rather than being mislabelled as a different action.
 */
const REASON_CODE_REQUIRED_LABEL: Partial<Record<StateTrusteeDecisionOutcome, string>> = {
  denied: 'deny',
  routed_to_r9: 'route-to-R9',
  returned_for_correction: 'return-to-District-Admin',
};

/** The effective outcome an action resolves to (drives the required-reason-code rule). */
function effectiveOutcome(
  action: CycleFreezeDecisionAction,
  escalationOutcome: 'approved' | 'denied' | undefined,
): StateTrusteeDecisionOutcome | undefined {
  switch (action) {
    case 'approve':
      return 'approved';
    case 'deny':
      return 'denied';
    case 'route_to_r9':
      return 'routed_to_r9';
    case 'return_to_district_admin':
      return 'returned_for_correction';
    case 'resolve_escalation':
      return escalationOutcome; // approved | denied (validated present by the superRefine)
    // Code review 2026-10-06: this WAS a bare fallthrough with ⛔ no `default` — a missing arm for a future action
    // would make the required-reason-code AND required-rationale rules never run for it, and `tsc` would ⛔ not
    // catch it (a return with no note is precisely what `-227` cl.10 forbids). An exhaustiveness check now makes
    // that a typecheck failure instead of a silent gap.
    default: {
      const exhaustive: never = action;
      throw new Error(`[cycle-freeze] effectiveOutcome: unhandled action ${String(exhaustive)}`);
    }
  }
}

/**
 * The per-claim decision request (AC2/AC3/AC4/AC4b). `claim_case_id` is a strict-UUID BODY field (the
 * RBAC is pariwar-dimension, so no `:claimCaseId` path segment). `escalation_outcome` is REQUIRED iff
 * `action === 'resolve_escalation'` and FORBIDDEN otherwise. The `superRefine` enforces (per D-F):
 * reason-code REQUIRED for `deny` + `route_to_r9` (and a `resolve_escalation` that denies), OPTIONAL for
 * `approve`; a supplied reason-code must be outcome-compatible; the rationale is required on `other`/deny
 * and ≤500 chars. `.strict()` — a smuggled `actor_display`/unknown field is a 400.
 */
export const CycleFreezeDecisionRequest = z
  .object({
    claim_case_id: z.string().uuid(),
    action: CycleFreezeDecisionAction,
    /** Required iff action === 'resolve_escalation' — the direction the escalation resolves to. */
    escalation_outcome: z.enum(['approved', 'denied']).optional(),
    reason_code: StateTrusteeReasonCode.optional(),
    rationale: z.string().max(TRUSTEE_RATIONALE_MAX_CHARS).optional(),
    /**
     * ⭐ Story 6.19b (AC16; `2026-09-27-258`, D25) — WHO MUST ACT on a return: `family` (the family is reminded and
     * can later be closed "for no response") or `staff` (staff are chased, ⛔ never the family). REQUIRED iff
     * `action === 'return_to_district_admin'` and FORBIDDEN otherwise (the `escalation_outcome` pattern — optional
     * in the object so every other action's payload is unchanged).
     */
    must_act: CorrectionMustAct.optional(),
    /**
     * ⭐ Story 6.23b (EA3, EA4; Trap 2) — the WARNING REASON, its OWN field (⛔ never `reason_code`, which stays free for
     * `concealment_override` — Trap 3). Allowed ONLY when the action APPROVES (`approve`, or `resolve_escalation` →
     * `approved`); when present a non-blank rationale is required (its note). Whether a warning shows — and so whether
     * it is REQUIRED — is the server's (409 `cycle_freeze.warning_reason_required`). An un-warned approve omits it.
     */
    warning_reason_code: WarningReasonCode.optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    // (−1) Story 6.19b — `must_act` presence rule: required for a return, forbidden otherwise.
    if (val.action === 'return_to_district_admin' && val.must_act === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['must_act'],
        message: 'must_act is required when returning a claim to the District Admin — say who must put it right',
      });
    }
    if (val.action !== 'return_to_district_admin' && val.must_act !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['must_act'],
        message: 'must_act is only valid when action is "return_to_district_admin"',
      });
    }
    // (0) escalation_outcome presence rule — required for resolve_escalation, forbidden otherwise.
    if (val.action === 'resolve_escalation' && val.escalation_outcome === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['escalation_outcome'],
        message: 'escalation_outcome is required when action is "resolve_escalation"',
      });
      return; // effective outcome is undefined without it — skip the downstream reason checks
    }
    if (val.action !== 'resolve_escalation' && val.escalation_outcome !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['escalation_outcome'],
        message: 'escalation_outcome is only valid when action is "resolve_escalation"',
      });
    }

    const outcome = effectiveOutcome(val.action, val.escalation_outcome);
    if (outcome === undefined) return;

    // (6.23b) a warning reason belongs to an APPROVAL only, and it needs its note.
    if (val.warning_reason_code !== undefined) {
      if (outcome !== 'approved') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['warning_reason_code'],
          message: 'a warning reason belongs to an approval only',
        });
      } else if (isBlank(val.rationale)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['rationale'],
          message: 'a note is required when a warning reason is chosen',
        });
      }
    }

    // (a) reason-code REQUIRED for deny + route_to_r9 (+ a denying escalation resolution) — D-F.
    if (trusteeReasonCodeRequiredForOutcome(outcome) && val.reason_code === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason_code'],
        // ⚠ NAME THE ACTUAL ACTION. This was a two-way ternary that called EVERY non-deny outcome a
        // *"route-to-R9 decision"*, so a Pariwar Admin who clicked Return with no reason code was
        // told off about R9 (code review 2026-09-20).
        message: `a reason_code is required for a ${REASON_CODE_REQUIRED_LABEL[outcome] ?? outcome} decision`,
      });
    }
    // (b) a SUPPLIED reason-code must be outcome-compatible (rejects a code on an approve, or a mismatch).
    if (val.reason_code !== undefined && !isTrusteeReasonCodeValidForOutcome(outcome, val.reason_code)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason_code'],
        message: `reason_code '${val.reason_code}' is not valid for this decision`,
      });
    }
    // (c) rationale required on `other`, on a deny (the appeal record needs the ground), and on a
    //     `concealment_override` approve (Story 6.15 AC2 — an override MUST carry a mandatory rationale);
    //     ≤500 chars.
    const rationale = val.rationale?.trim() ?? '';
    // ⭐ … AND ON A RETURN, NAMED IN ITS OWN RIGHT (Story 6.18, AC11 / `-227` cl.10). The note is
    // ⛔ not optional on a return: it is the only thing that tells the District Admin WHAT to get
    // corrected, and with ⛔ no event minted for the return, that note plus the audit line IS the
    // trail. It happens to be covered today because a return requires `reason_code: 'other'`, but
    // relying on that coincidence would make the rule silently disappear if the compat map changed.
    if (
      (val.reason_code === 'other' ||
        val.reason_code === 'concealment_override' ||
        outcome === 'denied' ||
        outcome === 'returned_for_correction') &&
      rationale === ''
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rationale'],
        message:
          outcome === 'returned_for_correction'
            ? 'a note is required when returning a claim to the District Admin'
            : 'a rationale is required for the "other" and "concealment_override" reason codes and for a deny',
      });
    }
    if ((val.rationale?.length ?? 0) > TRUSTEE_RATIONALE_MAX_CHARS) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_big,
        path: ['rationale'],
        maximum: TRUSTEE_RATIONALE_MAX_CHARS,
        type: 'string',
        inclusive: true,
        message: `rationale must be at most ${TRUSTEE_RATIONALE_MAX_CHARS} characters`,
      });
    }
  });
export type CycleFreezeDecisionRequest = z.output<typeof CycleFreezeDecisionRequest>;

/** The per-claim decision response — NON-PII decision metadata only (never the rationale). `claim_state`
 *  is the post-decision lifecycle state so the UI can react. */
export const CycleFreezeDecisionResponse = z
  .object({
    decision_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    // The full state_trustee_decision_phase vocabulary. `r9_outcome` (Story 6.14) is a valid table phase
    // (the R9 finalize writes one) though a cycle-freeze DECISION response itself never carries it — the
    // enum mirrors the shared domain phase set, value-aligned with STATE_TRUSTEE_DECISION_PHASES.
    // Story 6.18 (AC11) adds `correction_return`. ⚠ Responses are SERIALIZER-PARSED, so a phase
    // missing from this enum makes the 201 fail strict serialization with a 500 — and this enum is
    // deliberately NOT lockstep-pinned to the domain tuple today, so a new phase can drift silently.
    phase: z.enum([
      'frozen_vote',
      'commit',
      'escalation_resolution',
      'routing',
      'r9_outcome',
      'correction_return',
    ]),
    outcome: StateTrusteeDecisionOutcome,
    reason_code: StateTrusteeReasonCode.nullable(),
    actor_display: z.string(),
    decided_at: z.string(),
    claim_state: z.string(),
  })
  .strict();
export type CycleFreezeDecisionResponse = z.output<typeof CycleFreezeDecisionResponse>;

// ── AC5 — the step-up-gated bulk commit ──────────────────────────────────────────────────────

/**
 * The bulk commit request (AC5). `commit_id` is a CLIENT-GENERATED UUID submitted in the request and
 * echoed in the response — the idempotency key that lets a client safely retry a commit call that failed
 * or timed out before a response arrived. The commit advances EVERY claim in `state_trustee_approved`
 * (not carrying a live route-to-R9 row) to `approved`; there is no per-claim id list (the committed set
 * is server-derived from the durable freeze/vote state — D-D). `.strict()`.
 */
export const CycleFreezeCommitRequest = z
  .object({
    commit_id: z.string().uuid(),
  })
  .strict();
export type CycleFreezeCommitRequest = z.output<typeof CycleFreezeCommitRequest>;

/** The bulk commit response — the durable commit record's identity + the committed set + the trigger flag. */
export const CycleFreezeCommitResponse = z
  .object({
    commit_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    actor_display: z.string(),
    committed_claim_ids: z.array(z.string().uuid()),
    trigger_delivered: z.boolean(),
    committed_at: z.string(),
    /** True when this response reflects a re-submitted (idempotent) commit rather than a fresh one. */
    idempotent_replay: z.boolean(),
    /**
     * ⭐ Story 14.1 (DL8) — how many committable approved claims a disaster window HELD BACK in this commit (0 with no window).
     * Held claims stay approved and are committed by a later commit. Read from the commit record (a replay reads it).
     */
    held_count: z.number().int().nonnegative(),
    /** ⭐ Story 14.1 — the disaster window this commit was paced by, or null when none was active at the commit instant. */
    disaster_window_id: z.string().uuid().nullable(),
  })
  .strict();
export type CycleFreezeCommitResponse = z.output<typeof CycleFreezeCommitResponse>;
