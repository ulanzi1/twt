// Story 6.22 — the fraud register's investigation: the helpline operator's FLAG, the District Admin's FINDING, the console
// read, the helpline's per-member list and the District Admin's work-list (DL4–DL7, DL10). `.strict()` throughout.
// ⭐ Story 6.22f — the CLOSE as "the death is real", the one-time RE-OPEN, and the approvers' `fraud_flag` line (DL3, DL4, DL12).
//
// ⛔ No claimant PII on any of these wires (TR14) — ids, states, dates, the staff display name, and the notes ONLY on the
// console read, withheld UNIFORMLY unless the viewer may record a finding (DL7).

import { z } from 'zod';

import { FRAUD_FLAG_WAITS_ON } from './fraud-flag-history.js';
import { ReadableErasable } from './nominee-name-check.js';

/**
 * The admin step-up context of the FINDING. ⚠ Step-up contexts have ⛔ no registry (`requireStepUp(deps, actionContext)` takes
 * a free string) — so the route AND the admin OTP caller import THIS constant, ⛔ a retyped literal (the 10.21 footgun; the
 * `MEMORIAL_TAKEDOWN_STEP_UP_CONTEXT` precedent).
 */
export const FRAUD_FINDING_STEP_UP_CONTEXT = 'fraud_finding';

/** ⭐ Story 6.22f (DL3) — the step-up context of the CLOSE as "the death is real". ⛔ The finding's: one code must not authorise either act. */
export const FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT = 'fraud_flag_close';
/** ⭐ Story 6.22f (DL12) — the step-up context of the one-time RE-OPEN. */
export const FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT = 'fraud_flag_reopen';

/**
 * HOW the member was confirmed alive. ⚠ LOCKSTEP with `@twt/domain`'s `FRAUD_ALIVE_CONFIRMATIONS` and migration 0197's
 * `claim_fraud_investigation_steps_alive_confirmation_check` (a test pins this one ↔ the domain's). Which proofs suffice is
 * the Panel's (Q9) — this is the BUILT set.
 */
export const FraudAliveConfirmation = z.enum(['in_person', 'video_call', 'ground_inspection']);
export type FraudAliveConfirmation = z.output<typeof FraudAliveConfirmation>;

/** The two outcomes (`-238` cl. 4). ⛔ No third. */
export const FraudFindingOutcome = z.enum(['innocent', 'guilty']);
export type FraudFindingOutcome = z.output<typeof FraudFindingOutcome>;

/**
 * Where a claim's investigation stands — the helpline's view (⛔ the outcome: the District Admin's console shows that). ⚠ LOCKSTEP with
 * `@twt/domain`'s `FRAUD_INVESTIGATION_STATUSES` (Story 6.22f N1): `closed` — the death was confirmed (⛔ a finding); `reopened` — that
 * doubt was opened again, once, and the claim waits again.
 */
export const FraudInvestigationStatus = z.enum(['none', 'flagged', 'reopened', 'closed', 'found']);
export type FraudInvestigationStatus = z.output<typeof FraudInvestigationStatus>;

/**
 * A staff note on the wire IN: Tier-1 at rest. ⛔ No `.min(1)` — an empty or visually-empty note is refused by the HANDLER (before it
 * is encrypted: an empty plaintext does ⛔ encrypt to empty) as the audited 400 `fraud_investigation.missing_note`, ⛔ a bare Zod 400.
 */
const NoteIn = z.string().trim().max(2000);

// ── The flag (DL4) ───────────────────────────────────────────────────────────────────────────────────

/** `POST …/admin/claims/:claimCaseId/fraud-investigation/flag`. */
export const FraudFlagRequest = z
  .object({
    /** Client-minted — a retry with the same id REPLAYS the original result. */
    step_id: z.string().uuid(),
    note: NoteIn,
  })
  .strict();
export type FraudFlagRequest = z.output<typeof FraudFlagRequest>;

export const FraudFlagResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    step_id: z.string().uuid(),
    claim_state: z.string(),
    /** `true` ⇒ this request repeated an earlier flag — ⛔ new record. */
    replayed: z.boolean(),
  })
  .strict();
export type FraudFlagResponse = z.output<typeof FraudFlagResponse>;

// ── The finding (DL3) ────────────────────────────────────────────────────────────────────────────────

/** `POST …/admin/claims/:claimCaseId/fraud-investigation/finding` — behind the `FRAUD_FINDING_STEP_UP_CONTEXT` step-up. */
export const FraudFindingRequest = z
  .object({
    /** Client-minted — a retry with the same step id (and outcome) REPLAYS. */
    step_id: z.string().uuid(),
    /** Client-minted — the finding record's own id. */
    finding_id: z.string().uuid(),
    outcome: FraudFindingOutcome,
    /** OPTIONAL on the wire: a missing one is refused by the HANDLER as the audited 400 `fraud_investigation.missing_alive_confirmation`. */
    alive_confirmation: FraudAliveConfirmation.optional(),
    note: NoteIn,
  })
  .strict();
export type FraudFindingRequest = z.output<typeof FraudFindingRequest>;

/** One OTHER claim that still keeps the member's death reported — ids, state, filing date. */
export const StandingDeathReportItem = z
  .object({
    claim_case_id: z.string().uuid(),
    claim_state: z.string(),
    filed_at: z.string().datetime(),
  })
  .strict();
export type StandingDeathReportItem = z.output<typeof StandingDeathReportItem>;

export const FraudFindingResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    step_id: z.string().uuid(),
    finding_id: z.string().uuid(),
    outcome: FraudFindingOutcome,
    /** `true` — the claim is now closed. `false` — see `not_closed_reason`. */
    closed: z.boolean(),
    /** `committed` — approved / paid, so ⛔ stopped by this finding (row 6-22c); `already_closed` — closed earlier. */
    not_closed_reason: z.enum(['committed', 'already_closed']).nullable(),
    /** The member's OTHER claims that still keep them locked (ids, states, dates only). */
    other_standing_claims: z.array(StandingDeathReportItem),
    replayed: z.boolean(),
  })
  .strict();
export type FraudFindingResponse = z.output<typeof FraudFindingResponse>;

// ── The close and the re-open (Story 6.22f — DL3, DL10, DL12) ─────────────────────────────────────────

/** `POST …/fraud-investigation/close` (behind `FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT`) and `…/reopen` (`FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT`). */
export const FraudFlagStepRequest = z
  .object({
    /** Client-minted — a retry with the same id REPLAYS the original result. */
    step_id: z.string().uuid(),
    note: NoteIn,
  })
  .strict();
export type FraudFlagStepRequest = z.output<typeof FraudFlagStepRequest>;

export const FraudFlagCloseResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    step_id: z.string().uuid(),
    /** `death_reconfirmed` — the SECOND close, after a re-open. */
    step: z.enum(['death_confirmed', 'death_reconfirmed']),
    /** Unchanged by the close — it is ⛔ a lifecycle act. */
    claim_state: z.string(),
    replayed: z.boolean(),
  })
  .strict();
export type FraudFlagCloseResponse = z.output<typeof FraudFlagCloseResponse>;

export const FraudFlagReopenResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    step_id: z.string().uuid(),
    claim_state: z.string(),
    replayed: z.boolean(),
  })
  .strict();
export type FraudFlagReopenResponse = z.output<typeof FraudFlagReopenResponse>;

// ── The console read (DL7) ───────────────────────────────────────────────────────────────────────────

/**
 * A fraud-investigation note as the console reads it: `ReadableErasable`'s three states (the RTBF scrub writes the sentinel —
 * `anonymized`, DL15) plus `withheld` — the viewer does ⛔ hold `claim.record_fraud_finding` at this district (DL7), UNIFORM on
 * every step. ⚠ ⛔ `ReadableNote` / `WithheldNote`: their reasons (`own_visit`, `check_failed`) are 6.27b's hide rule, and a
 * missing key is neither — the reason would mislead.
 */
export const FraudInvestigationNote = z.discriminatedUnion('state', [
  ...ReadableErasable.options,
  z.object({ state: z.literal('withheld') }).strict(),
]);
export type FraudInvestigationNote = z.output<typeof FraudInvestigationNote>;

/** ⚠ LOCKSTEP with `@twt/domain`'s `FRAUD_INVESTIGATION_STEPS` and migration 0249's `…_step_check`. */
export const FraudInvestigationStepKind = z.enum(['flagged', 'found_innocent', 'found_guilty', 'death_confirmed', 'reopened', 'death_reconfirmed']);
export type FraudInvestigationStepKind = z.output<typeof FraudInvestigationStepKind>;

export const FraudInvestigationStepView = z
  .object({
    step: FraudInvestigationStepKind,
    actor_display: z.string(),
    acted_at: z.string().datetime(),
    alive_confirmation: FraudAliveConfirmation.nullable(),
    /** WITHHELD on EVERY step unless the viewer may record a finding at this claim's district (uniform). */
    note: FraudInvestigationNote,
  })
  .strict();
export type FraudInvestigationStepView = z.output<typeof FraudInvestigationStepView>;

/** `GET …/admin/claims/:claimCaseId/fraud-investigation` (`claim.verify` at the district). */
export const FraudInvestigationResponse = z
  .object({
    claim_case_id: z.string().uuid(),
    claim_state: z.string(),
    steps: z.array(FraudInvestigationStepView),
    viewer: z
      .object({
        /** Judged on the SERVER: holds `claim.record_fraud_finding` here, did ⛔ flag it and ⛔ close it, and ⛔ finding is recorded yet (Story
         *  6.22f DL11: a finding may follow a close). */
        can_record_finding: z.boolean(),
        /** The viewer FLAGGED this claim — the finding and the close are ⛔ theirs (the ruled two-person chain). */
        is_flagger: z.boolean(),
        /** ⭐ Story 6.22f (DL10) — the flag is OPEN and the viewer may close it as "the death is real": they hold the close key here, did ⛔ flag
         *  it or open it again, and — a Pariwar Admin — the district's ONLY District Admin did. ⛔ Says nothing about `close_blocked`. */
        can_close_flag: z.boolean(),
        /** Why the OPEN flag cannot be closed as real YET, whoever asks; `null` ⇒ nothing in the way (or the flag is ⛔ open). */
        close_blocked: z.enum(['certificate_not_accepted', 'inspection_not_complete']).nullable(),
        /** The viewer opened the doubt again — the second close is ⛔ theirs (`-639` rule 2). */
        is_reopener: z.boolean(),
        /** ⭐ Story 6.22f (DL12) — the viewer may open the closed doubt again, once. */
        can_reopen: z.boolean(),
        /** Why a holder of the finding key may ⛔ open a CLOSED doubt again; `null` ⇒ they may, or it does ⛔ apply. */
        reopen_blocked: z.enum(['reopener_is_closer', 'already_reopened']).nullable(),
        /** ⭐ Story 6.22f (H6) — the viewer may let ONE new claim through: the hold keys on THIS claim, and they are a District Admin of its
         *  district (⛔ the helpline, ⛔ a Super Admin). ⛔ Says nothing about a release already waiting (`refile_hold`). */
        can_release_hold: z.boolean(),
      })
      .strict(),
    /** ⭐ Story 6.22f (H1) — this claim holds every new claim for its member (found alive and innocent on it, latest); `null` ⇒ it does ⛔.
     *  `open_confirmation` — a release is recorded and ⛔ used yet: the next claim goes through. */
    refile_hold: z.object({ open_confirmation: z.boolean() }).strict().nullable(),
  })
  .strict();
export type FraudInvestigationResponse = z.output<typeof FraudInvestigationResponse>;

// ── The helpline's per-member list (DL5) ─────────────────────────────────────────────────────────────

/** `GET …/admin/members/:memberId/fraud-investigation/claims` (`claim.flag_fraud`, pariwar). EVERY state. */
export const MemberFraudClaimsResponse = z
  .object({
    claims: z.array(
      z
        .object({
          claim_case_id: z.string().uuid(),
          claim_state: z.string(),
          filed_at: z.string().datetime(),
          investigation: FraudInvestigationStatus,
          /** What an OPEN flag waits on (the approvers' `waits_on`); `null` when it is ⛔ open, or could not be read. */
          waits_on: z.enum(FRAUD_FLAG_WAITS_ON).nullable(),
        })
        .strict(),
    ),
  })
  .strict();
export type MemberFraudClaimsResponse = z.output<typeof MemberFraudClaimsResponse>;

// ── The District Admin's work-list (DL10 (iv)) ───────────────────────────────────────────────────────

/**
 * `GET …/admin/fraud-investigations` — claims whose flag is OPEN (Story 6.22f N1), in the viewer's districts; to a Pariwar Admin, only
 * those DL10 lets them close. `can_open_console` — the viewer holds `claim.verify` there; `false` ⇒ the row carries the panel itself (a
 * Pariwar Admin does ⛔ hold that key). `can_open_by_id` — the viewer holds it ANYWHERE in this Pariwar; `false` ⇒ ⛔ offer the open-by-id
 * box, whose console would refuse them (each claim is still checked at its own district when opened). `is_flagger` (R2-6):
 * the VIEWER flagged this claim, so another District Admin must record its finding (`finder_is_flagger`) — the row is
 * ⛔ hidden for it (a lone Super Admin must still see the claim exists).
 */
export const OpenFraudInvestigationsResponse = z
  .object({
    items: z.array(
      z
        .object({
          claim_case_id: z.string().uuid(),
          claim_state: z.string(),
          claim_filed_at: z.string().datetime(),
          flagged_at: z.string().datetime(),
          /** When the doubt was opened again (`-639`), else `null`. */
          reopened_at: z.string().datetime().nullable(),
          is_flagger: z.boolean(),
          can_open_console: z.boolean(),
        })
        .strict(),
    ),
    can_open_by_id: z.boolean(),
    /** Claims the CALLER confirmed the death on and can ⛔ open in the console (a Pariwar Admin) — newest first, ⛔ one also in `items`. */
    confirmed_by_you: z.array(
      z
        .object({
          claim_case_id: z.string().uuid(),
          claim_state: z.string(),
          claim_filed_at: z.string().datetime(),
          flagged_at: z.string().datetime(),
          confirmed_at: z.string().datetime(),
          /** What has happened SINCE the caller's confirmation: the doubt was opened again, or a finding was recorded; else `null`. */
          since: z.enum(['reopened', 'found']).nullable(),
          reopened_at: z.string().datetime().nullable(),
        })
        .strict(),
    ),
    /** `confirmed_by_you` was CUT: the caller has confirmed more deaths than are listed. */
    confirmed_by_you_has_more: z.boolean(),
  })
  .strict();
export type OpenFraudInvestigationsResponse = z.output<typeof OpenFraudInvestigationsResponse>;

/** The suffix of every approval route's "waits for the fraud flag" 409 (`verifier_decision.` / `cycle_freeze.` / `r9_voting.` / `closure.`). */
export const FRAUD_FLAG_CLOSURE_REQUIRED_CODE_SUFFIX = '.fraud_flag_closure_required';

/**
 * Every `fraud_investigation.*` code the routes can answer with — the domain's refusal reasons plus `concurrent` (a
 * `ClaimStreamConcurrencyError`, a retriable 409). Pinned to the handlers' `translateFraudRefusal` by `apps/api/tests/unit/fraud-investigation-error-codes.test.ts`,
 * so a new reason cannot become an unlisted code. ⚠ The generic `admin.display_name_missing` (409) is ⛔ one of them: the handler's display-name
 * check throws it before the writer is reached, so the domain's own `missing_display` is a backstop the HTTP path normally never shows.
 */
export const FRAUD_INVESTIGATION_ERROR_CODES = [
  'fraud_investigation.claim_not_found',
  'fraud_investigation.already_flagged',
  'fraud_investigation.not_flagged',
  'fraud_investigation.already_found',
  'fraud_investigation.finder_is_flagger',
  'fraud_investigation.step_conflict',
  'fraud_investigation.missing_note',
  'fraud_investigation.missing_alive_confirmation',
  'fraud_investigation.missing_display',
  // ⭐ Story 6.22f — the close, the finding after it, the re-open.
  'fraud_investigation.already_closed',
  'fraud_investigation.certificate_not_accepted',
  'fraud_investigation.inspection_not_complete',
  'fraud_investigation.closer_is_flagger',
  'fraud_investigation.closer_is_reopener',
  'fraud_investigation.district_admin_available',
  'fraud_investigation.no_longer_yours',
  'fraud_investigation.finder_is_closer',
  'fraud_investigation.not_closed_as_real',
  'fraud_investigation.already_reopened',
  'fraud_investigation.reopener_is_closer',
  'fraud_investigation.claim_not_awaiting_approval',
  'fraud_investigation.concurrent',
] as const;
export type FraudInvestigationErrorCode = (typeof FRAUD_INVESTIGATION_ERROR_CODES)[number];
