// packages/contracts/src/claims/appeal.ts
//
// Internal 3-stage appeal transport DTOs — Story 6.16 (the LAST story of Epic 6). The request/response wire
// shapes for the appeal surfaces:
//   · POST …/claims/:claimCaseId/appeal                          → initiate from denied (AC1)
//   · POST …/admin/claims/:claimCaseId/appeal/stage1             → Stage-1 District-Admin review (AC2)
//   · POST …/admin/claims/:claimCaseId/appeal/stage2/{open,vote,finalize,cancel} → Stage-2 panel (AC3)
//   · POST …/admin/claims/:claimCaseId/appeal/stage3             → Stage-3 Trustee decision, final (AC4)
//   · GET  …/admin/claims/appeal/decisions-by-reviewer          → the AC6 audit query (+ D-H SLA fields)
//   · GET  …/admin/claims/appeal/cases                          → ⭐ Story 6.16a: the appeal page's two lists
//   · GET  …/admin/claims/appeal/reviewers                      → ⭐ Story 6.16a: who has decided a step here, by name
//   · GET  …/admin/claims/:claimCaseId/appeal/stage2/eligible   → ⭐ Story 6.16a: who may sit on the panel, by name
//   · GET  …/member/claims/:claimCaseId/status                   → the family's status view (AC7; ⭐ Story 6.44: moved from `…/appeal`)
//
// ── Contracts discipline (the r9-voting.ts / cycle-freeze.ts precedent) ──────────────────────
// A contracts SOURCE file MUST NOT import `@twt/domain` (the browser-bundle rule). So the appeal wire enums
// are RE-DECLARED here, value-aligned with the domain `appeal_decision` / `appeal_panel_vote` /
// `appeal_panel_outcome` / `appeal_disposition_category` / `appeal_stage` pgEnums. A cross-package LOCKSTEP
// test pins them. ALL objects `.strict()` — a smuggled `reviewer_display` / actor id is a 400 (R5: the server
// resolves + snapshots actor identity, never the client). NO window/deadline field anywhere (D-E — the PRD's
// "no formal time limit, grief-aware" rule removed the claimant-facing deadline).

import { z } from 'zod';

import { FamilySeen, InspectorVisit, MemberAppealFamily } from './appeal-family.js';
import { AppealRefusal } from './appeal-refusal.js';
import { ClaimLifecycleState } from './filing.js';
import { AppealTrusteeAnswer } from './lapse-exception.js';
import { ReadableErasable } from './nominee-name-check.js';
import { NoteWithheldFlag, refineWithheldPair } from './withheld-note.js';

/** `YYYY-MM-DD`, IST (the `death-certificate.ts` / `nominee-declaration.ts` `DateShape` / `CalendarDate` precedent). */
const CalendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'a YYYY-MM-DD calendar date');

// ── Appeal vocabulary wire mirror (value-aligned with @twt/domain) ──────────────────────────

/** The appeal stage (value-aligned with the domain `appeal_stage`). */
export const AppealStage = z.enum(['1', '2', '3']);
export type AppealStage = z.output<typeof AppealStage>;

// Its own file since Story 6.43 (the lapse page shows it too); every caller keeps its import.
export { AppealRefusal };

/** Stage-1/2 outcome — reverse OR do-not-reverse(advance) ONLY (D-C — never `upheld` in v1). */
export const AppealReviewDecision = z.enum(['reversed', 'advance']);
export type AppealReviewDecision = z.output<typeof AppealReviewDecision>;

/** Stage-3 outcome — reverse OR uphold-final ONLY (the appealFinalDecisionSchema; no `advance`, D-C). */
export const AppealFinalDecision = z.enum(['reversed', 'upheld']);
export type AppealFinalDecision = z.output<typeof AppealFinalDecision>;

/** An individual Stage-2 panelist's vote (value-aligned with the domain `appeal_panel_vote`). */
export const AppealPanelVote = z.enum(['reverse', 'deny']);
export type AppealPanelVote = z.output<typeof AppealPanelVote>;

/** The finalized Stage-2 panel outcome (value-aligned with the domain `appeal_panel_outcome`). */
export const AppealPanelOutcome = z.enum(['reversed', 'advance']);
export type AppealPanelOutcome = z.output<typeof AppealPanelOutcome>;

/** The bounded NON-PII public disposition tag (value-aligned with the domain `appeal_disposition_category`;
 *  D-A). The exact taxonomy + its public wording template is a D-G legal-counsel sign-off item.
 *  2026-12-26 (Story 6.39c; `2026-12-26-656` item 11): the tag is ⛔ public any more, so there is no wording template to sign off. */
export const AppealDispositionCategory = z.enum([
  'new_evidence_presented',
  'procedural_correction',
  'reconsideration_on_merits',
]);
export type AppealDispositionCategory = z.output<typeof AppealDispositionCategory>;

/** The journey terminal status (value-aligned with the domain `appeal_journey_status`). */
// Story 6.24a (`2026-10-07-292` RF4) — `closed`: the claim was closed mid-appeal (another claim of the death won its appeal, or — Story 6.28 OP4 — is paid).
export const AppealJourneyStatus = z.enum(['open', 'reversed', 'upheld_final', 'closed']);
export type AppealJourneyStatus = z.output<typeof AppealJourneyStatus>;

/** Max rationale length (mirrors the 6.11/6.13/6.14 ≤500 posture). */
export const APPEAL_RATIONALE_MAX_CHARS = 500;
/** Stage-2 panel MINIMUM roster size (D-B — PRD-mandated, stricter than R9's ≥1). */
export const APPEAL_PANEL_MIN_MEMBERS = 2;
/** Stage-2 panel roster upper bound (value-aligned with the domain APPEAL_PANEL_MAX_MEMBERS). */
export const APPEAL_PANEL_MAX_MEMBERS = 25;

/**
 * ⭐ Story 6.16a (DL5) — the step-up action contexts of the two acts that need a fresh code: closing the panel vote and the final decision. HERE so that the route
 * that asks for a code and the page that sends for one can never name two different acts.
 */
export const APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT = 'appeal_stage2_finalize';
export const APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT = 'appeal_stage3_decide';

// ── AC1 — initiate the appeal (no deadline field, D-E) ─────────────────────────

/**
 * The initiate request (AC1). No body fields are required — the claim id is a path param and the actor is
 * the authenticated session (a claimant self-initiate, or an operator on-behalf under AR-61; the route
 * derives `on_behalf` from the session kind, never the client). `.strict()` — NO window/deadline field (D-E).
 */
export const InitiateAppealRequest = z.object({}).strict();
export type InitiateAppealRequest = z.output<typeof InitiateAppealRequest>;

export const InitiateAppealResponse = z
  .object({
    appeal_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    current_stage: AppealStage,
    status: AppealJourneyStatus,
    initiated_on_behalf: z.boolean(),
    /** The claim's lifecycle state AFTER initiation (appeal_stage_1). */
    claim_state: z.string(),
  })
  .strict();
export type InitiateAppealResponse = z.output<typeof InitiateAppealResponse>;

// ── AC2 — Stage-1 review (District Admin reviewer ≠ original) ───────────────────

/**
 * The Stage-1 review request (AC2). `decision` is reverse|advance ONLY; `rationale` is REQUIRED (≤500);
 * `disposition_category` is REQUIRED iff `decision === 'reversed'` and MUST be absent otherwise (D-A —
 * the superRefine). `.strict()` — reviewer identity is server-derived (R5).
 */
export const AppealStage1ReviewRequest = z
  .object({
    decision: AppealReviewDecision,
    rationale: z.string().trim().min(1).max(APPEAL_RATIONALE_MAX_CHARS),
    disposition_category: AppealDispositionCategory.optional(),
  })
  .strict()
  .superRefine((val, ctx) => enforceDisposition(val.decision, val.disposition_category, ctx));
export type AppealStage1ReviewRequest = z.output<typeof AppealStage1ReviewRequest>;

/** The single-decider (Stage 1 / Stage 3) decision response — NON-PII (never the rationale). */
export const AppealDecisionResponse = z
  .object({
    appeal_decision_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    stage: AppealStage,
    decision: z.enum(['reversed', 'advance', 'upheld']),
    disposition_category: AppealDispositionCategory.nullable(),
    /** The claim's lifecycle state AFTER the decision. */
    claim_state: z.string(),
    /** True when this decision reversed the denial (the D-A publish hook fired). */
    reversed: z.boolean(),
  })
  .strict();
export type AppealDecisionResponse = z.output<typeof AppealDecisionResponse>;

// ── AC3 — Stage-2 panel (open / vote / finalize / cancel) ──────────────────────

/** The open-panel request (AC3). `panel_actor_ids` is the immutable roster — MINIMUM 2 (D-B), de-dup
 *  enforced. `.strict()` — opener identity is server-derived (R5). */
export const AppealStage2OpenRequest = z
  .object({
    panel_actor_ids: z.array(z.string().uuid()).min(APPEAL_PANEL_MIN_MEMBERS).max(APPEAL_PANEL_MAX_MEMBERS),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (new Set(val.panel_actor_ids).size !== val.panel_actor_ids.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['panel_actor_ids'],
        message: 'panel_actor_ids must not contain duplicates',
      });
    }
  });
export type AppealStage2OpenRequest = z.output<typeof AppealStage2OpenRequest>;

/** The cast/revise vote request (AC3). `rationale` is REQUIRED for EVERY vote. `.strict()`. */
export const AppealStage2VoteRequest = z
  .object({
    vote: AppealPanelVote,
    rationale: z.string().trim().min(1).max(APPEAL_RATIONALE_MAX_CHARS),
  })
  .strict();
export type AppealStage2VoteRequest = z.output<typeof AppealStage2VoteRequest>;

/**
 * The finalize request (AC3). `rationale` is REQUIRED (the uniform stage-2 audit row). `disposition_category`
 * is OPTIONAL here — the outcome is computed server-side from the live votes, so the contract cannot know in
 * advance whether it reverses; the surface shows the provisional tally and supplies it when the tally will
 * reverse, and the domain finalize rejects a reversing tally with no disposition (→ 400). `.strict()`.
 */
export const AppealStage2FinalizeRequest = z
  .object({
    rationale: z.string().trim().min(1).max(APPEAL_RATIONALE_MAX_CHARS),
    disposition_category: AppealDispositionCategory.optional(),
  })
  .strict();
export type AppealStage2FinalizeRequest = z.output<typeof AppealStage2FinalizeRequest>;

/** ⭐ Story 6.16a (DL8) — why a panel is cancelled: one of three. It goes into the audit line, which is never erased, so ⛔ free text. */
export const AppealPanelCancelReason = z.enum(['wrong_members', 'member_cannot_act', 'other']);
export type AppealPanelCancelReason = z.output<typeof AppealPanelCancelReason>;

/** The cancel request (AC3). ⭐ Story 6.16a (DL8) — ⛔ a written reason: the server never read or kept the one it used to ask for. */
export const AppealStage2CancelRequest = z.object({ reason_code: AppealPanelCancelReason }).strict();
export type AppealStage2CancelRequest = z.output<typeof AppealStage2CancelRequest>;

/** The panel session-summary response (open + cancel). NON-PII session metadata. */
export const AppealPanelSessionResponse = z
  .object({
    session_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    pariwar_id: z.string().uuid(),
    panel_actor_ids: z.array(z.string().uuid()),
    quorum_required: z.number().int().positive(),
    opened_display: z.string(),
    opened_at: z.string(),
    outcome: AppealPanelOutcome.nullable(),
    superseded_at: z.string().nullable(),
  })
  .strict();
export type AppealPanelSessionResponse = z.output<typeof AppealPanelSessionResponse>;

/** The vote response — NON-PII metadata (never the rationale). `revised` = replaced a prior live vote. */
export const AppealPanelVoteResponse = z
  .object({
    vote_id: z.string().uuid(),
    session_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    voter_actor_id: z.string(),
    voter_display: z.string(),
    vote: AppealPanelVote,
    cast_at: z.string(),
    revised: z.boolean(),
  })
  .strict();
export type AppealPanelVoteResponse = z.output<typeof AppealPanelVoteResponse>;

/** The finalize response — the computed outcome + tally + the post-finalize claim state. */
export const AppealPanelFinalizeResponse = z
  .object({
    session_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    outcome: AppealPanelOutcome,
    reverse_count: z.number().int().nonnegative(),
    deny_count: z.number().int().nonnegative(),
    disposition_category: AppealDispositionCategory.nullable(),
    finalized_display: z.string(),
    finalized_at: z.string(),
    /** The claim's lifecycle state AFTER finalize (reversed → reversed; advance → appeal_stage_3). */
    claim_state: z.string(),
    /** True when this reflects a re-finalize of an already-finalized session (idempotent replay). */
    idempotent_replay: z.boolean(),
  })
  .strict();
export type AppealPanelFinalizeResponse = z.output<typeof AppealPanelFinalizeResponse>;

// ── AC4 — Stage-3 decision (Trustee discretion, final) ─────────────────────────

/**
 * The Stage-3 decision request (AC4). `decision` is reverse|uphold ONLY; `rationale` REQUIRED;
 * `disposition_category` REQUIRED iff `decision === 'reversed'` (D-A superRefine). `.strict()`.
 */
export const AppealStage3DecideRequest = z
  .object({
    decision: AppealFinalDecision,
    rationale: z.string().trim().min(1).max(APPEAL_RATIONALE_MAX_CHARS),
    disposition_category: AppealDispositionCategory.optional(),
    /** ⭐ Story 6.43 (DL12) — what the page had open of the family's words and papers. Absent reads as "nothing". Asked for `upheld` only. */
    family_seen: FamilySeen.optional(),
  })
  .strict()
  .superRefine((val, ctx) => enforceDisposition(val.decision, val.disposition_category, ctx));
export type AppealStage3DecideRequest = z.output<typeof AppealStage3DecideRequest>;

// ── AC6 — the decisions-by-reviewer audit query (+ D-H SLA fields) ─────────────

/** The audit-query params (reviewer + optional stage + window + bounded limit). */
export const AppealDecisionsByReviewerQuery = z
  .object({
    reviewerActorId: z.string().uuid(),
    stage: AppealStage.optional(),
    sinceDays: z.coerce.number().int().positive().max(3650).optional(),
    limit: z.coerce.number().int().positive().max(500).optional(),
  })
  .strict();
export type AppealDecisionsByReviewerQuery = z.output<typeof AppealDecisionsByReviewerQuery>;

/** One decision in the audit transcript. AC6: NON-PII ONLY — "rationale text itself is Tier-1, never on the
 *  audit line/event", indexed on `(actor_id, stage, decided_at)`; the rationale ciphertext is deliberately
 *  NEVER decrypted/returned here (6.16 review finding — read the full rationale via the per-claim case view
 *  instead, where it is scoped to the claim's own adjudicators). The D-H `sla_breached`/`elapsed_days` are
 *  read-time-derived (never persisted; never a gate). */
export const AppealDecisionsByReviewerItem = z
  .object({
    appeal_decision_id: z.string().uuid(),
    claim_case_id: z.string().uuid(),
    stage: AppealStage,
    decision: z.enum(['reversed', 'advance', 'upheld']),
    disposition_category: AppealDispositionCategory.nullable(),
    decided_at: z.string(),
    superseded_at: z.string().nullable(),
    /** D-H — true iff the step was decided after the Pariwar's own number of days had PASSED since it began (⭐ Story 6.16a DL17: the one rule for "late"). */
    sla_breached: z.boolean(),
    /** D-H — whole days elapsed in this stage (null when the stage-entry event is not found). */
    elapsed_days: z.number().int().nullable(),
  })
  .strict();
export type AppealDecisionsByReviewerItem = z.output<typeof AppealDecisionsByReviewerItem>;

export const AppealDecisionsByReviewerResponse = z
  .object({
    reviewer_actor_id: z.string(),
    since_days: z.number().int().positive(),
    decisions: z.array(AppealDecisionsByReviewerItem),
  })
  .strict();
export type AppealDecisionsByReviewerResponse = z.output<typeof AppealDecisionsByReviewerResponse>;

// ── AC7 — the family's status view ──────────────────────────────────

/**
 * The reasons a family is TOLD for a refusal — a closed value, ⛔ the reason code. Shared by the app's appeal card and the helpline's answer after a code
 * (Story 6.41); the field below says what each one means.
 */
export const ToldRefusalReason = z.enum(['not_a_member_when_died', 'not_through_joining_wait', 'membership_had_lapsed', 'membership_had_lapsed_within_90']);
export type ToldRefusalReason = z.output<typeof ToldRefusalReason>;

/**
 * ⭐ Story 6.44 — which line stands on top of the family's request page (`2026-12-16-596` item 2; `2026-12-31-770` Q3 A). ⚠ MIRRORED, ⛔ imported: the domain owns
 * `REQUEST_STEPS` and the rule; `request-step-lockstep.test.ts` (apps/api) pins the pair. *Document needed* is ⛔ here: the phone knows it.
 */
export const RequestStep = z.enum(['received', 'being_checked', 'approved', 'collection_open', 'collection_closed', 'completed', 'closed']);
export type RequestStep = z.output<typeof RequestStep>;

/**
 * The family's status response (AC7). Non-PII narrative: eligibility (no deadline, D-E), the
 * current stage/status, and whether the D-G external-remedy disclosure applies (always true — surfaced
 * prominently on a Stage-3-uphold). NO reviewer identity / rationale (those are Tier-1 / staff-only).
 */
export const MemberClaimStatusResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    claim_state: z.string(),
    /**
     * ⭐ Story 6.44 — the step the family reads. `null` — ⛔ line: a refused request or one under review (its card says it), and one whose member was found alive, or whose
     * collection ended with ⛔ confirmed payment. ⛔ Why a request waits.
     */
    request_step: RequestStep.nullable(),
    /**
     * True when the family may file the appeal NOW, from the app — judged by the appeal write's own initiation guard
     * (⭐ Story 6.40, `2026-12-15-592` item 2: ⛔ a second copy of it) — a "file appeal" affordance is shown. False for a
     * refusal whose appeal is filed through the helpline (`appeal_via_helpline`).
     */
    can_initiate: z.boolean(),
    /**
     * ⭐ Story 6.40 (`2026-12-15-592` item 2) — true iff the claim is initiable AND its live refusal heads a standing
     * refusal on suspicion of a post-death nominee change: its appeal is filed through the helpline (the card shows the
     * "you can ask" line and the helpline, ⛔ the button, ⛔ "no time limit"). A CHANNEL, ⛔ the reason — though for the
     * holder of the account it is a proxy for one (named in `-592`). Required: ⛔ installed app parses this response.
     */
    appeal_via_helpline: z.boolean(),
    /** The appeal journey status, or null when no appeal has been filed. */
    appeal_status: AppealJourneyStatus.nullable(),
    /** The current appeal stage, or null when no appeal has been filed. */
    current_stage: AppealStage.nullable(),
    /** True once the internal appeal ladder is exhausted (Stage-3 uphold) — the external-remedy disclosure
     *  is surfaced prominently. */
    appeal_exhausted: z.boolean(),
    /**
     * ⭐ Story 6.19c (AC7, `-273` §9) — the claim was CLOSED for no response: the second refusal, ⛔ appealable.
     * `can_initiate` is `false` and `appeal_exhausted` stays `false` — ⛔ no appeal affordance, ⛔ no external-remedy
     * disclosure for it.
     */
    closed_no_response: z.boolean(),
    /**
     * ⭐ Story 6.39 (`2026-11-21-473` Q3 B; built `-474` item 4) and ⭐ Story 6.39b (`2026-11-28-527` Q3 A; `-535` item 7, which
     * AMENDS `-474` item 4's "ONE closed value") — the reason the family is told, a CLOSED value:
     *   · `not_a_member_when_died` — the claim is `denied` and its live refusal is for a joining fee ⛔ paid before the death
     *     (`fee_paid_after_death`, on the P1 or the final-vote denial) and ⛔ appeal reversed it: the card says the door's
     *     words (*"…the person was not a member of the Trust when they died…"*);
     *   · `not_through_joining_wait` — likewise for a death within the member's joining wait (`died_within_joining_wait`): the
     *     card names the reason in the Panel's words — WITHOUT the number of days (`2026-12-01-536` Q1 B);
     *   · ⭐ Story 6.39c (`2026-12-26-656` W1 B) — `membership_had_lapsed` / `membership_had_lapsed_within_90` — likewise for a membership that had lapsed before the
     *     death (`lapsed_before_death`), over or within 90 days before it: the second line says a reason outside the member's control can matter;
     *   · else `null`. ⛔ The reason CODE never leaves the server; every other refusal stays `null` (no reason shown).
     * ⭐ Story 6.41 (`2026-12-28-698` item 2) — also while the claim is UNDER APPEAL (`appeal_status: 'open'`): the reason stays until the review is decided,
     * and the card shows its first sentence above the review line. `null` again once the review reversed the refusal.
     */
    refusal_reason: ToldRefusalReason.nullable(),
    /**
     * ⭐ `2026-12-26-669`, `2026-12-27-672` — the appeal reads `reversed` but the claim is ⛔ good news yet (a lapse check was sent back, or a lapse still stands
     * against the claim): the card shows the review line, ⛔ the won-appeal line.
     */
    being_reviewed_again: z.boolean(),
    /** ⭐ Story 6.43 (AC1, DL1) — the two boxes, for as long as the review is OPEN; `null` before, after, and while only `being_reviewed_again` (DL20). */
    family: MemberAppealFamily.nullable(),
  })
  .strict();
export type MemberClaimStatusResponse = z.output<typeof MemberClaimStatusResponse>;

// ── Admin per-claim appeal case model (the Stage surfaces read this) ───────────

/** One panel member with its resolved R5 display. */
export const AppealPanelMember = z.object({ actor_id: z.string(), actor_display: z.string() }).strict();
export type AppealPanelMember = z.output<typeof AppealPanelMember>;

/** One LIVE panel vote (rationale decrypted AFTER authorization at the route). `rationale` is null until the
 *  REQUESTING panelist has ALSO cast their own vote in this session — a peer's rationale is withheld
 *  beforehand (the herding/bias guard, the R9 precedent this panel mirrors; 6.16 review finding) — ⭐ Story 6.16a (DL16) or until
 *  the vote is CLOSED: then everybody who may open the case reads them, or the person making the final decision never could. ⭐ Story 6.27b code review round 2 (V6 / X2) —
 *  also `null` when WITHHELD from a reader whose own ground visit on the claim is pending (or whose hide check failed) —
 *  `rationale_withheld` says so, so it ⛔ never reads as the herding guard's `null`. */
export const AppealPanelVoteView = z
  .object({
    vote_id: z.string().uuid(),
    voter_actor_id: z.string(),
    voter_display: z.string(),
    vote: AppealPanelVote,
    cast_at: z.string(),
    rationale: z.string().nullable(),
    /** ⭐ Story 6.27b code review round 2 (X2) — REQUIRED: `null` ⇔ ⛔ withheld; else `own_visit` / `check_failed`. */
    rationale_withheld: NoteWithheldFlag,
  })
  .strict()
  // Y5 (a) — a withheld rationale ⛔ rides beside its words.
  .superRefine(refineWithheldPair('rationale', 'rationale_withheld', null));
export type AppealPanelVoteView = z.output<typeof AppealPanelVoteView>;

/** The running Stage-2 tally (panel-size denominator). */
export const AppealPanelTally = z
  .object({
    reverse_count: z.number().int().nonnegative(),
    deny_count: z.number().int().nonnegative(),
    cast_votes: z.number().int().nonnegative(),
    panel_size: z.number().int().positive(),
    quorum_required: z.number().int().positive(),
    /** The outcome the current live votes WOULD produce (preview; finalize is authoritative). */
    provisional_outcome: AppealPanelOutcome,
    quorum_met: z.boolean(),
  })
  .strict();
export type AppealPanelTally = z.output<typeof AppealPanelTally>;

/** The open Stage-2 panel session view. */
export const AppealPanelSessionView = z
  .object({
    session_id: z.string().uuid(),
    panel: z.array(AppealPanelMember),
    quorum_required: z.number().int().positive(),
    opened_display: z.string(),
    opened_at: z.string(),
    outcome: AppealPanelOutcome.nullable(),
    finalized_display: z.string().nullable(),
    finalized_at: z.string().nullable(),
  })
  .strict();
export type AppealPanelSessionView = z.output<typeof AppealPanelSessionView>;

/** The D-H SLA status for the claim's CURRENT stage (read-time; never a gate). */
export const AppealSlaStatus = z
  .object({
    stage: AppealStage,
    sla_days: z.number().int(),
    elapsed_days: z.number().int().nullable(),
    breached: z.boolean(),
    /** ⭐ Story 6.16a (S12) — when the step began, or `null` when its entry event is not found. */
    stage_entered_at: z.string().datetime().nullable(),
  })
  .strict();
export type AppealSlaStatus = z.output<typeof AppealSlaStatus>;

// ── ⭐ Story 6.16a — the case's facts, and what the reader may do (DL3, DL4) ─────────────────

/** The next act an open appeal needs (value-aligned with the domain `APPEAL_NEXT_STEPS`). `trustee` — only a Trustee Panel member decides it. */
export const AppealNextStep = z.enum(['review', 'open_panel', 'vote', 'close_vote', 'final_decision', 'trustee']);
export type AppealNextStep = z.output<typeof AppealNextStep>;

/**
 * What THIS reader may do on the case now — the server's answer, which the page draws and ⛔ works out again (DL3). Every `may_*` that decides
 * something is `false` while appeals are switched off in the Pariwar (DL13; ⛔ `may_see_paper_form`, which decides nothing); `for_you` is ⛔ changed by the switch: it says whose turn it is.
 */
export const AppealCaseViewer = z
  .object({
    /** The reader's own display name (S15 beside the final decision). */
    display: z.string(),
    for_you: z.boolean(),
    /** They decided or voted on the CLAIM, whatever they decided. */
    took_part: z.boolean(),
    /** They hold the review key here, and only having taken part stops them (S14). */
    barred_from_review: z.boolean(),
    on_panel: z.boolean(),
    has_voted: z.boolean(),
    own_vote: AppealPanelVote.nullable(),
    /** The id of that saved vote: a vote changed to the same choice is a NEW one, and starts an empty form (AC8). */
    own_vote_id: z.string().uuid().nullable(),
    may_review: z.boolean(),
    may_open_panel: z.boolean(),
    may_vote: z.boolean(),
    may_close_vote: z.boolean(),
    may_cancel_panel: z.boolean(),
    may_decide_final: z.boolean(),
    /** ⭐ Story 6.43 (AC8) — they hold the review key at the member's district and the review is open: the page offers "take in a paper", ⛔ whether they may. */
    may_see_paper_form: z.boolean(),
  })
  .strict();
export type AppealCaseViewer = z.output<typeof AppealCaseViewer>;

/** One step of the appeal already decided. */
export const AppealEarlierDecision = z
  .object({
    stage: AppealStage,
    decision: z.enum(['reversed', 'advance', 'upheld']),
    disposition_category: AppealDispositionCategory.nullable(),
    by_display: z.string(),
    at: z.string().datetime(),
    note: z.string().nullable(),
    note_withheld: NoteWithheldFlag,
  })
  .strict()
  .superRefine(refineWithheldPair('note', 'note_withheld', null));
export type AppealEarlierDecision = z.output<typeof AppealEarlierDecision>;

/** Why the claim was refused, and what the appeal has decided so far (DL4). */
export const AppealCaseFacts = z
  .object({
    /** The dead member; `null` ⇒ no name on record. */
    deceased_name: ReadableErasable.nullable(),
    /**
     * The refusal that stands or, ⭐ Story 6.43 (DL22, AC16), after a won review the one the review was ABOUT: whoever decides anew sees both sides.
     * `null` ⇒ neither can be found.
     */
    refusal: AppealRefusal.nullable(),
    decisions: z.array(AppealEarlierDecision),
  })
  .strict();
export type AppealCaseFacts = z.output<typeof AppealCaseFacts>;

/** The admin per-claim appeal case model (the Stage-1/2/3 surfaces read this). */
export const AdminAppealCaseResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    claim_state: z.string(),
    /** ⭐ Story 6.39c (AC5) — the appeal is about a lapsed membership: only a trustee decides it, and stage-1 review is refused (409 `appeal.trustee_decides`). */
    trustee_decides: z.boolean(),
    /** ⭐ Story 6.16a (DL15) — a TRUSTEE decided this appeal (S33), whatever the answer and whatever became of the claim since. `facts` is then `null`. */
    trustee_decided: z.boolean(),
    /** ⭐ Story 6.16a (DL3) — whose turn it is, or `null` when no appeal is open. */
    next_step: AppealNextStep.nullable(),
    /** ⭐ Story 6.16a (DL13) — `false` while the Pariwar's legal review is not finished: every decision answers 503, and the page offers no form (S4). */
    appeal_flow_live: z.boolean(),
    /** ⭐ Story 6.16a (F13, S16) — `false` ⇒ no district is on record for the member, so nobody can pass step 1's check. */
    district_on_record: z.boolean(),
    viewer: AppealCaseViewer,
    /** ⭐ Story 6.16a (DL4) — `null` when no appeal was made, and on an appeal a trustee decides or decided. */
    facts: AppealCaseFacts.nullable(),
    /**
     * ⭐ Story 6.43 (DL22; amends 6.16a's DL15 for one reader) — an appeal a TRUSTEE decided, for somebody who may vote on the claim now: the refusal and the
     * trustee's whole answer. `null` for everybody else, who is shown S33 alone.
     */
    trustee_answer: z.object({ refusal: AppealRefusal.nullable(), answer: AppealTrusteeAnswer }).strict().nullable(),
    /** ⭐ Story 6.43 (DL23, AC17) — on every appeal that shows its refusal; `null` ⇒ not asked, or it could not be read. */
    inspector_visit: InspectorVisit.nullable(),
    /** The journey anchor, or null when no appeal has been filed. */
    journey: z
      .object({
        status: AppealJourneyStatus,
        current_stage: AppealStage,
        initiated_on_behalf: z.boolean(),
      })
      .strict()
      .nullable(),
    /** The live Stage-2 panel session + votes + tally, or null when no live session. */
    session: AppealPanelSessionView.nullable(),
    votes: z.array(AppealPanelVoteView),
    tally: AppealPanelTally.nullable(),
    /** The current stage's SLA status (D-H), or null when not in an appeal stage. */
    sla: AppealSlaStatus.nullable(),
    /**
     * ⭐ Story 6.24a (`2026-10-07-291` Q1 A, RF14) — for a claim whose LIVE refusal is on suspicion of a post-death nominee
     * change: the last IST date it can be appealed (`YYYY-MM-DD`, D + 90) and whether that limit has passed; `null` for
     * any other claim (⛔ no time limit — 6.16 D-E).
     */
    suspicion_appeal_limit: z.object({ appeal_until: CalendarDate, passed: z.boolean() }).strict().nullable(),
  })
  .strict();
export type AdminAppealCaseResponse = z.output<typeof AdminAppealCaseResponse>;

// ── ⭐ Story 6.16a — the two lists (AC2–AC4; DL2) ──────────────────────────────────────────────

export const APPEAL_CASES_MAX_LIMIT = 100;

export const AppealCasesQuery = z
  .object({
    part: z.enum(['for_you', 'others']),
    limit: z.coerce.number().int().positive().max(APPEAL_CASES_MAX_LIMIT).optional(),
    cursor: z.string().min(1).max(200).optional(),
  })
  .strict();
export type AppealCasesQuery = z.output<typeof AppealCasesQuery>;

/** One open appeal. ⛔ A name, ⛔ a reason: opening the case shows them, and is recorded. */
export const AppealCaseListItem = z
  .object({
    claim_case_id: z.string().uuid(),
    stage: AppealStage,
    next_step: AppealNextStep.nullable(),
    /** The live panel, or `null` when none is chosen. */
    panel: z.object({ size: z.number().int().positive(), cast: z.number().int().nonnegative() }).strict().nullable(),
    stage_entered_at: z.string().datetime(),
    /** The Pariwar's own number of days for this step, and whether they have passed (DL17). */
    sla_days: z.number().int(),
    late: z.boolean(),
    /** ⭐ Story 6.43 (DL18, S24) — when the family last sent something; `null` — nothing, or the reader refused the claim (⛔ which). */
    family_sent_at: z.string().datetime().nullable(),
  })
  .strict();
export type AppealCaseListItem = z.output<typeof AppealCaseListItem>;

export const AppealCasesResponse = z
  .object({
    part: z.enum(['for_you', 'others']),
    appeal_flow_live: z.boolean(),
    /** The reader may use "decisions by one person" (DL7). The page asks for the names only then: asking without the key writes a denial line. */
    may_read_decisions: z.boolean(),
    items: z.array(AppealCaseListItem),
    /** Set exactly when there is at least one more. */
    next_cursor: z.string().nullable(),
  })
  .strict();
export type AppealCasesResponse = z.output<typeof AppealCasesResponse>;

// ── ⭐ Story 6.16a — people by name (AC10; DL6, DL7) ───────────────────────────────────────────

/** Who may sit on this claim's panel. `took_part` is a FACT shown beside the name (S15); ⛔ it stops nobody. */
export const AppealEligiblePanelResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    people: z.array(z.object({ actor_id: z.string().uuid(), display: z.string(), took_part: z.boolean(), is_you: z.boolean() }).strict()),
  })
  .strict();
export type AppealEligiblePanelResponse = z.output<typeof AppealEligiblePanelResponse>;

/** The people who have decided a step of an appeal in this Pariwar, by the name saved with their latest decision. */
export const AppealReviewersResponse = z
  .object({ reviewers: z.array(z.object({ actor_id: z.string(), display: z.string() }).strict()) })
  .strict();
export type AppealReviewersResponse = z.output<typeof AppealReviewersResponse>;

// ── Shared superRefine: disposition_category set iff reversed (D-A) ─────────────

function enforceDisposition(
  decision: string,
  disposition: AppealDispositionCategory | undefined,
  ctx: z.RefinementCtx,
): void {
  if (decision === 'reversed' && disposition === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['disposition_category'],
      message: 'disposition_category is required when decision is "reversed" (D-A)',
    });
  }
  if (decision !== 'reversed' && disposition !== undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['disposition_category'],
      message: 'disposition_category must be omitted unless decision is "reversed" (D-A)',
    });
  }
}

// ── Story 6.24a RF14 (b) — the HELPLINE appeal screen (`2026-10-07-292`; AR-61) ───────────────────────────────────

/**
 * Where a refused claim stands for an appeal the helpline files for the family (value-aligned with the domain
 * `HelplineAppealEligibility` — judged by the initiation guard itself).
 */
export const HelplineAppealEligibility = z.enum([
  'can_appeal',
  'under_appeal',
  'time_limit_passed',
  'already_appealed',
  'not_appealable',
]);
export type HelplineAppealEligibility = z.output<typeof HelplineAppealEligibility>;

/**
 * `GET /api/v1/p/:pariwarId/admin/members/:memberId/appeals` (`claim.file`) — the selected deceased member's refused
 * claims and whether each can be appealed now. ⛔ No PII — ids, states, a date. `appeal_until` (`YYYY-MM-DD`, IST) only
 * for a refusal on suspicion of a post-death nominee change (`2026-10-07-291` Q1 A — 90 days); `null` for any other
 * refusal (⛔ no time limit). The operator files through the EXISTING on-behalf route (`POST …/admin/claims/:id/appeal`).
 */
export const HelplineAppealClaimsResponse = z
  .object({
    member_id: z.string().uuid(),
    claims: z.array(
      z
        .object({
          claim_case_id: z.string().uuid(),
          claim_state: ClaimLifecycleState,
          created_at: z.string().datetime(),
          eligibility: HelplineAppealEligibility,
          appeal_until: CalendarDate.nullable(),
          /** ⭐ Story 6.28 (OP10) — a `closed` claim whose HOLDING claim was since refused / closed. */
          closed_holder_refused: z.boolean(),
          /** ⭐ Story 6.22 (DL10 (iii) / (v)) — a `closed` claim whose member was FOUND ALIVE; WINS over `closed_holder_refused`. */
          closed_member_alive: z.boolean(),
        })
        .strict(),
    ),
  })
  .strict();
export type HelplineAppealClaimsResponse = z.output<typeof HelplineAppealClaimsResponse>;
