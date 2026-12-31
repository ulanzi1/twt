// Member-facing appeal-status derivation — Story 6.16 (Task 9). Pure, transport-free display logic over the
// server-computed MemberClaimStatusResponse (the server owns eligibility + stage/status; this maps them to
// the dignified "fursat"-register copy keys the card renders). Kept pure so it is unit-testable without a
// render harness.

import type { MemberClaimStatusResponse } from '@twt/contracts'

/** The shape the mobile appeal-status card renders (mirrors @twt/contracts MemberClaimStatusResponse). */
export interface MemberAppealStatus {
  claim_state: string
  /** ⭐ Story 6.44 (DL8) — the step on top of the page. This card asks it only whether a won review is still at "being checked". */
  request_step: MemberClaimStatusResponse['request_step']
  can_initiate: boolean
  /** ⭐ Story 6.40 (`2026-12-15-592` item 2) — a still-initiable refusal whose appeal is filed through the HELPLINE (the server
   *  says so from the appeal write's own guard): the card shows the "you can ask" line and its helpline CTA, ⛔ the button. */
  appeal_via_helpline: boolean
  /** Story 6.24a (RF4) — `closed`: the claim was closed mid-appeal (⛔ no affordance, ⛔ no status line — nothing to show). */
  appeal_status: 'open' | 'reversed' | 'upheld_final' | 'closed' | null
  current_stage: '1' | '2' | '3' | null
  appeal_exhausted: boolean
  /** Story 6.19c (AC7, `-273` §9) — the claim was CLOSED for no response: ⛔ appealable, ⛔ no affordance, ⛔ no
   *  external-remedy disclosure (a display rule — the server's `can_initiate` already says false). */
  closed_no_response: boolean
  /** ⭐ Story 6.39 (`2026-11-21-473` Q3 B) and ⭐ Story 6.39b (`-527` Q3 A) — the reason a family is told: a refusal for a
   *  fee ⛔ paid before the death, or for a death within the joining wait; ⭐ Story 6.39c (`2026-12-26-656` W1 B) — or for a membership that
   *  had lapsed before the death, over or within 90 days before it; `null` for every other refusal.
   *  ⭐ Story 6.41 (`2026-12-28-698` item 2) — also while the review is going on (`appeal_status: 'open'`). */
  refusal_reason: 'not_a_member_when_died' | 'not_through_joining_wait' | 'membership_had_lapsed' | 'membership_had_lapsed_within_90' | null
  /** ⭐ `2026-12-26-669`, `2026-12-27-672` — the appeal was won but the claim is ⛔ good news yet: a lapse check was sent back, or a lapse still stands. */
  being_reviewed_again: boolean
}

/** `appeal.eligible` with the door's reason joined in (`-474` item 4: approved word for word, en + hi). */
export const REFUSED_NOT_MEMBER_KEY = 'appeal.refused_not_member'
/** ⭐ Story 6.39b — `appeal.eligible` with the joining-wait reason joined in — the Panel's words, ⛔ a number (`2026-12-01-536`
 *  Q1 B). */
export const REFUSED_WITHIN_WAIT_KEY = 'appeal.refused_within_wait'
/** ⭐ Story 6.39c — `appeal.eligible` with the lapse joined in; within 90 days the line says a reason they could not control can matter
 *  (`2026-12-26-656` item 13, approved word for word). */
export const REFUSED_LAPSED_KEY = 'appeal.refused_lapsed'
export const REFUSED_LAPSED_WITHIN_90_KEY = 'appeal.refused_lapsed_within_90'

/** ⭐ Story 6.41 — the FIRST SENTENCE of each line above, shown over the stage line while a review is going on (both lapse lines start the same). */
export const REASON_NOT_MEMBER_KEY = 'appeal.reason_not_member'
export const REASON_WITHIN_WAIT_KEY = 'appeal.reason_within_wait'
export const REASON_LAPSED_KEY = 'appeal.reason_lapsed'
type ReasonKey = typeof REASON_NOT_MEMBER_KEY | typeof REASON_WITHIN_WAIT_KEY | typeof REASON_LAPSED_KEY

const REASON_KEY: Record<NonNullable<MemberAppealStatus['refusal_reason']>, ReasonKey> = {
  not_a_member_when_died: REASON_NOT_MEMBER_KEY,
  not_through_joining_wait: REASON_WITHIN_WAIT_KEY,
  membership_had_lapsed: REASON_LAPSED_KEY,
  membership_had_lapsed_within_90: REASON_LAPSED_KEY,
}

/** What the card should show, as bounded, testable flags + copy keys (resolved via useClaimT in the card). */
export interface AppealView {
  /** Show the "file appeal" affordance (denied + no prior journey — no deadline, D-E). */
  showFileAffordance: boolean
  /** ⭐ Story 6.40 (DL2 (iv)) — show the "you can ask" line WITHOUT the button or the "no time limit" line: the appeal is filed
   *  through the helpline (the card's own CTA is the way to ask). Never together with `showFileAffordance`. */
  showHelplineAppeal: boolean
  /** The affordance's first line: `appeal.eligible`, or — for a refusal whose reason the family is told (`-473` Q3 B) —
   *  `appeal.refused_not_member` INSTEAD of it. */
  eligibleKey:
    | 'appeal.eligible'
    | typeof REFUSED_NOT_MEMBER_KEY
    | typeof REFUSED_WITHIN_WAIT_KEY
    | typeof REFUSED_LAPSED_KEY
    | typeof REFUSED_LAPSED_WITHIN_90_KEY
  /** Show the in-progress status line + its copy key ('appeal.status_stage1|2|3'). */
  statusKey: string | null
  /** ⭐ Story 6.41 (`2026-12-28-698` item 2, Q2 B) — *"The reason stays"*: the told reason's first sentence, above the stage line of an OPEN review. `null`
   *  for a refusal with no told reason, and once the review is decided (⛔ over the review line of a won appeal still being looked at). */
  reasonKey: ReasonKey | null
  /** Show the reversed-outcome message — ⛔ once the claim was refused again or closed since (Story 6.39c), and ⭐ Story 6.44 (F5, DL8) only at step 2: from "Approved" on the
   *  step says more, and "is being taken forward again" would be old news. */
  showReversed: boolean
  /** Show the exhausted (Stage-3 uphold) outcome, or ⭐ Story 6.39c (`2026-12-26-656` item 14) a claim refused AGAIN after its won appeal — the external-remedy disclosure is surfaced with it. */
  showExhausted: boolean
  /** Show the external-remedy disclosure (always on the exhausted view; never gates anything). */
  showExternalRemedy: boolean
}

/** The affordance's first line: the told reason's line, else the plain one. */
function eligibleKeyOf(status: MemberAppealStatus): AppealView['eligibleKey'] {
  if (status.refusal_reason === 'not_a_member_when_died') return REFUSED_NOT_MEMBER_KEY
  if (status.refusal_reason === 'not_through_joining_wait') return REFUSED_WITHIN_WAIT_KEY
  if (status.refusal_reason === 'membership_had_lapsed') return REFUSED_LAPSED_KEY
  if (status.refusal_reason === 'membership_had_lapsed_within_90') return REFUSED_LAPSED_WITHIN_90_KEY
  return 'appeal.eligible'
}

const STAGE_STATUS_KEY: Record<'1' | '2' | '3', string> = {
  '1': 'appeal.status_stage1',
  '2': 'appeal.status_stage2',
  '3': 'appeal.status_stage3',
}

/**
 * Derive the member-facing appeal view. NO deadline logic (D-E — the claimant may file at any time). The
 * external-remedy disclosure is surfaced with the exhausted outcome (AC7) — never as a gate.
 */
export function deriveAppealView(status: MemberAppealStatus): AppealView {
  const notClosed = !status.closed_no_response && status.appeal_status !== 'closed'
  // ⭐ Story 6.39c (AC9; `2026-12-26-656` item 14) — the family WON its one appeal and the claim was then refused again, for any reason: ⛔ "Good news", but the
  // words of a final no with the outside-remedy line. A claim closed since (for no response, or because the death was already paid) shows neither.
  const refusedAgain = status.appeal_status === 'reversed' && status.claim_state === 'denied' && notClosed
  // ⭐ `-669`, `-672` — the appeal reads `reversed` but the claim is still being looked at: the review line, ⛔ "Good news".
  const sentBack = status.being_reviewed_again && notClosed
  const showReversed = status.appeal_status === 'reversed' && status.request_step === 'being_checked' && status.claim_state !== 'denied' && status.claim_state !== 'closed' && notClosed && !sentBack
  // A closure is ⛔ an exhausted appeal: the family files again through the helpline (the re-file state), ⛔ appeals.
  // Story 6.24a (RF4) — a claim CLOSED mid-appeal (`appeal_status: 'closed'`) is the SAME "nothing to show" rule,
  // defensively guarded here too (⛔ never trusting `can_initiate` / `appeal_exhausted` alone — the `closed_no_response`
  // precedent).
  const showExhausted = (status.appeal_exhausted || refusedAgain) && notClosed
  // ⭐ Story 6.40 — the helpline route wins over the button (defensively: the server already sends `can_initiate: false`).
  const showHelplineAppeal = status.appeal_via_helpline === true && notClosed
  const statusKey = sentBack ? STAGE_STATUS_KEY['1'] : status.appeal_status === 'open' && status.current_stage ? STAGE_STATUS_KEY[status.current_stage] : null
  return {
    showFileAffordance: status.can_initiate && notClosed && !showHelplineAppeal,
    showHelplineAppeal,
    eligibleKey: eligibleKeyOf(status),
    statusKey,
    reasonKey: status.appeal_status === 'open' && statusKey !== null && status.refusal_reason !== null ? REASON_KEY[status.refusal_reason] : null,
    showReversed,
    showExhausted,
    showExternalRemedy: showExhausted,
  }
}
