// deriveAppealView unit tests — Story 6.16 (Task 9; AC7). Pure display-logic over the server-computed
// MemberClaimStatusResponse. NO deadline logic (D-E). The external-remedy disclosure rides the exhausted view.

import { describe, expect, it } from 'vitest'

import {
  type MemberAppealStatus,
  REFUSED_LAPSED_KEY,
  REFUSED_LAPSED_WITHIN_90_KEY,
  REFUSED_NOT_MEMBER_KEY,
  REFUSED_WITHIN_WAIT_KEY,
  deriveAppealView,
} from '../../lib/appeal-status'

const base: MemberAppealStatus = {
  claim_state: 'denied',
  request_step: null,
  can_initiate: false,
  appeal_via_helpline: false,
  appeal_status: null,
  current_stage: null,
  appeal_exhausted: false,
  closed_no_response: false,
  refusal_reason: null,
  being_reviewed_again: false,
}

describe('deriveAppealView (AC7)', () => {
  it('⭐ Story 6.24a — a journey CLOSED with its claim shows ⛔ no affordance, ⛔ no status line, ⛔ no outcome', () => {
    // Even were the server's `can_initiate` / `appeal_exhausted` true, the closure wins (the `closed_no_response`
    // precedent, same isolation): the guard must be `appeal_status`-keyed, ⛔ never riding only on those fields.
    const v = deriveAppealView({ ...base, claim_state: 'closed', appeal_status: 'closed', current_stage: '1', can_initiate: true, appeal_exhausted: true })
    expect(v).toEqual({ showFileAffordance: false, showHelplineAppeal: false, eligibleKey: 'appeal.eligible', statusKey: null, reasonKey: null, showReversed: false, showExhausted: false, showExternalRemedy: false })
  })

  // ⭐ Story 6.40 AC3 (`2026-12-15-592` item 2, DL2 (iv)) — a still-initiable refusal whose appeal is filed through the helpline:
  // the "you can ask" line and the card's helpline CTA, ⛔ the button (⛔ `showFileAffordance` — it also carries "no time limit").
  it('⭐ Story 6.41 AC4 (`2026-12-28-698` Q2 B) — while a review is OPEN the told reason stays, at every stage; ⛔ once decided, ⛔ before one, ⛔ without a told reason', () => {
    for (const [refusal_reason, reasonKey] of [
      ['not_a_member_when_died', 'appeal.reason_not_member'],
      ['not_through_joining_wait', 'appeal.reason_within_wait'],
      ['membership_had_lapsed', 'appeal.reason_lapsed'],
      ['membership_had_lapsed_within_90', 'appeal.reason_lapsed'],
    ] as const) {
      for (const current_stage of ['1', '2', '3'] as const) {
        const open = { ...base, claim_state: `appeal_stage_${current_stage}`, appeal_status: 'open' as const, current_stage, refusal_reason }
        expect(deriveAppealView(open)).toMatchObject({ reasonKey, statusKey: `appeal.status_stage${current_stage}`, showFileAffordance: false })
        expect(deriveAppealView({ ...open, refusal_reason: null })).toMatchObject({ reasonKey: null, statusKey: `appeal.status_stage${current_stage}` })
      }
      expect(deriveAppealView({ ...base, can_initiate: true, refusal_reason }).reasonKey, 'before a review').toBeNull()
      expect(deriveAppealView({ ...base, appeal_status: 'upheld_final', current_stage: '3', appeal_exhausted: true, refusal_reason }).reasonKey, 'a final no').toBeNull()
      // A won review, the claim still being looked at: the review line shows (`-698` Q4 A), ⛔ the old reason.
      const won = deriveAppealView({ ...base, claim_state: 'reversed', appeal_status: 'reversed', being_reviewed_again: true, refusal_reason })
      expect(won).toMatchObject({ statusKey: 'appeal.status_stage1', reasonKey: null })
    }
  })

  it('⭐ Story 6.40 — `appeal_via_helpline` shows the helpline appeal, NEVER the file affordance', () => {
    const v = deriveAppealView({ ...base, can_initiate: false, appeal_via_helpline: true })
    expect(v).toMatchObject({ showHelplineAppeal: true, showFileAffordance: false, eligibleKey: 'appeal.eligible', statusKey: null })
    // Defensive: even were the server's `can_initiate` ALSO true, the helpline route wins (⛔ a button and a helpline line).
    expect(deriveAppealView({ ...base, can_initiate: true, appeal_via_helpline: true })).toMatchObject({ showHelplineAppeal: true, showFileAffordance: false })
    // A closure wins over both (the `closed_no_response` / RF4 precedent).
    expect(deriveAppealView({ ...base, appeal_via_helpline: true, closed_no_response: true }).showHelplineAppeal).toBe(false)
    expect(deriveAppealView({ ...base, appeal_via_helpline: true, appeal_status: 'closed' }).showHelplineAppeal).toBe(false)
    // Every other refusal: false.
    expect(deriveAppealView({ ...base, can_initiate: true }).showHelplineAppeal).toBe(false)
  })

  it('⭐ AC16 — Story 6.39 (`-473` Q3 B): a refusal for a fee ⛔ paid before the death says the door\'s reason INSTEAD of the plain line; every other refusal keeps the plain line', () => {
    const told = deriveAppealView({ ...base, can_initiate: true, refusal_reason: 'not_a_member_when_died' })
    expect(told.showFileAffordance).toBe(true)
    expect(told.eligibleKey).toBe(REFUSED_NOT_MEMBER_KEY)
    expect(REFUSED_NOT_MEMBER_KEY).toBe('appeal.refused_not_member')
    expect(deriveAppealView({ ...base, can_initiate: true }).eligibleKey).toBe('appeal.eligible')
  })

  it('⭐ Story 6.39b (AC9; DL9; `-536` Q1 B) — a refusal for a death within the joining wait says the wait line INSTEAD of the plain line', () => {
    const told = deriveAppealView({ ...base, can_initiate: true, refusal_reason: 'not_through_joining_wait' })
    expect(told).toMatchObject({ showFileAffordance: true, eligibleKey: REFUSED_WITHIN_WAIT_KEY })
    expect(REFUSED_WITHIN_WAIT_KEY).toBe('appeal.refused_within_wait')
  })

  it('⭐ Story 6.39c (AC9; `-656` item 13) — a refusal for a lapse says one of two lines: over 90 days, or within them', () => {
    expect(deriveAppealView({ ...base, can_initiate: true, refusal_reason: 'membership_had_lapsed' })).toMatchObject({ showFileAffordance: true, eligibleKey: REFUSED_LAPSED_KEY })
    expect(deriveAppealView({ ...base, can_initiate: true, refusal_reason: 'membership_had_lapsed_within_90' })).toMatchObject({ showFileAffordance: true, eligibleKey: REFUSED_LAPSED_WITHIN_90_KEY })
    expect([REFUSED_LAPSED_KEY, REFUSED_LAPSED_WITHIN_90_KEY]).toEqual(['appeal.refused_lapsed', 'appeal.refused_lapsed_within_90'])
  })

  it('⭐ Story 6.39c (AC9; `-656` item 14) — refused AGAIN after a won appeal, for any reason: the final-no words with the outside remedy, ⛔ "Good news", ⛔ a button', () => {
    for (const refusal_reason of ['membership_had_lapsed_within_90', 'membership_had_lapsed', null] as const) {
      const v = deriveAppealView({ ...base, claim_state: 'denied', appeal_status: 'reversed', refusal_reason })
      expect(v).toMatchObject({ showReversed: false, showExhausted: true, showExternalRemedy: true, showFileAffordance: false })
    }
    // Still on its way after the won appeal: the good news stands.
    for (const claim_state of ['reversed', 'verifier_approved', 'state_trustee_freeze']) {
      expect(deriveAppealView({ ...base, claim_state, request_step: 'being_checked', appeal_status: 'reversed' }), claim_state).toMatchObject({ showReversed: true, showExhausted: false, showExternalRemedy: false })
    }
  })

  it('⛔ Story 6.39c (AC9) — a claim CLOSED after a won appeal says neither "Good news" nor the outside remedy: for no response (`-273` §9), or the death already paid', () => {
    const neither = { showReversed: false, showExhausted: false, showExternalRemedy: false }
    expect(deriveAppealView({ ...base, claim_state: 'denied', appeal_status: 'reversed', closed_no_response: true })).toMatchObject(neither)
    expect(deriveAppealView({ ...base, claim_state: 'closed', appeal_status: 'reversed' })).toMatchObject(neither)
  })

  it('⭐ Story 6.44 (F5, DL8) — "Good news … is being taken forward again" only while the request is being checked: from "Approved" on the step says more, and with ⛔ step nothing does', () => {
    const won = { ...base, claim_state: 'approved', appeal_status: 'reversed' as const }
    expect(deriveAppealView({ ...won, claim_state: 'reversed', request_step: 'being_checked' }).showReversed).toBe(true)
    for (const request_step of ['received', 'approved', 'collection_open', 'collection_closed', 'completed', 'closed', null] as const) {
      expect(deriveAppealView({ ...won, request_step }), String(request_step)).toMatchObject({ showReversed: false, showExhausted: false, statusKey: null })
    }
  })

  it('a denied claim with no prior journey shows the file affordance (no deadline, D-E)', () => {
    const v = deriveAppealView({ ...base, can_initiate: true })
    expect(v.showFileAffordance).toBe(true)
    expect(v.statusKey).toBeNull()
    expect(v.showReversed).toBe(false)
    expect(v.showExhausted).toBe(false)
  })

  it('an in-progress appeal shows the stage-specific status key, not the file affordance', () => {
    expect(deriveAppealView({ ...base, claim_state: 'appeal_stage_1', appeal_status: 'open', current_stage: '1' }).statusKey).toBe('appeal.status_stage1')
    expect(deriveAppealView({ ...base, claim_state: 'appeal_stage_2', appeal_status: 'open', current_stage: '2' }).statusKey).toBe('appeal.status_stage2')
    expect(deriveAppealView({ ...base, claim_state: 'appeal_stage_3', appeal_status: 'open', current_stage: '3' }).statusKey).toBe('appeal.status_stage3')
    expect(deriveAppealView({ ...base, appeal_status: 'open', current_stage: '2' }).showFileAffordance).toBe(false)
  })

  it('a reversed appeal shows the reversed message', () => {
    const v = deriveAppealView({ ...base, claim_state: 'reversed', request_step: 'being_checked', appeal_status: 'reversed' })
    expect(v.showReversed).toBe(true)
    expect(v.showExhausted).toBe(false)
  })

  it('⭐ `-669`, `-672` — a claim still being looked at after a won appeal reads so, ⛔ "Good news": the appeal says `reversed` but nothing is decided', () => {
    for (const claim_state of ['reversed', 'verifier_approved', 'state_trustee_freeze']) {
      const v = deriveAppealView({ ...base, claim_state, request_step: 'being_checked', appeal_status: 'reversed', current_stage: '1', being_reviewed_again: true })
      expect([v.showReversed, v.statusKey, v.showExhausted, v.showFileAffordance], claim_state).toEqual([false, 'appeal.status_stage1', false, false])
    }
    // A closed claim still shows nothing.
    expect(deriveAppealView({ ...base, claim_state: 'closed', appeal_status: 'closed', being_reviewed_again: true }).statusKey).toBeNull()
  })

  it('a Stage-3 uphold shows the exhausted view + the external-remedy disclosure (AC4/AC7)', () => {
    const v = deriveAppealView({ ...base, appeal_status: 'upheld_final', appeal_exhausted: true })
    expect(v.showExhausted).toBe(true)
    expect(v.showExternalRemedy).toBe(true)
    expect(v.showFileAffordance).toBe(false)
  })

  it('⭐ Story 6.19c (AC7, `-273` §9) — a claim CLOSED for no response shows ⛔ no appeal affordance and ⛔ no external-remedy disclosure (a display rule — it refuses nothing)', () => {
    // Even were the server's `can_initiate` true, the closure wins; a closure is ⛔ an exhausted appeal.
    const v = deriveAppealView({ ...base, can_initiate: true, closed_no_response: true })
    expect(v.showFileAffordance).toBe(false)
    expect(v.showExhausted).toBe(false)
    expect(v.showExternalRemedy).toBe(false)
    expect(v.statusKey).toBeNull()
  })

  it('never derives a deadline gate — a denied claim with an existing journey cannot re-initiate (D-F)', () => {
    // can_initiate is server-computed (denied AND no journey); an existing journey ⇒ false, regardless of time.
    const v = deriveAppealView({ ...base, claim_state: 'denied', can_initiate: false, appeal_status: 'upheld_final', appeal_exhausted: true })
    expect(v.showFileAffordance).toBe(false)
  })
})
