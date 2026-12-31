// Story 6.39b (AC9; DL11) — the family's joining-wait line resolves through the REAL `t()`, in BOTH locales, WORD FOR WORD as the
// Panel ruled it ([[feedback_stub_must_call_not_transcribe]]). ⛔ This test does not render the card: the pure view's key stands in for
// the screen, and that `AppealStatusCard.tsx` calls exactly `t(view.eligibleKey)` is read from source, ⛔ run here (a 6.36c render
// harness exists — `announcement-channels-render.test.ts` and its siblings — but AC9 asks for no render leg).
//
// ⭐ `2026-12-01-536` Q1 B (Trustee-ratified, DR + KB): the words WITHOUT the number of days. The English is the Panel's as put; the
// Hindi is candidate (ii) — read by BigDev on 2026-12-01 with the number — less "{days} दिन की", as the note put it; BigDev then read
// the full sentence the same day (roster Row 60 (b) MET). This proves the KEY resolves — ⛔ that a family sees it (the card is mounted
// on ⛔ screen yet: row `6-40`, TR10).
// [2026-12-15 — mounted by row `6-40` on `(claim)/shepherd.tsx`, landed `8b767d88`; the render proof is
// `appeal-status-section-render.test.ts`. The sentence above is kept as the record of what was true when it was written.]

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

import { REFUSED_WITHIN_WAIT_KEY, deriveAppealView } from '../../lib/appeal-status'

const claimT = (key: string, locale: 'en' | 'hi') => t(key, undefined, { locale, namespace: 'claim' })

// `-536` Q1 B — the approved words, as `2026-12-31-770` Q2 A made them shorter.
const APPROVED = {
  en: 'This request was not approved: the waiting period after joining was not over when the person died. If you think this is wrong, you can ask us to look again.',
  hi: 'यह अनुरोध स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय सदस्य बनने के बाद की प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको यह गलत लगता है, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।',
} as const

const view = deriveAppealView({
  claim_state: 'denied',
  request_step: null, // Story 6.44
  can_initiate: true,
  appeal_via_helpline: false, // ⭐ Story 6.40
  appeal_status: null,
  current_stage: null,
  appeal_exhausted: false,
  closed_no_response: false,
  being_reviewed_again: false,
  refusal_reason: 'not_through_joining_wait',
})

describe('Story 6.39b — the joining-wait key resolves to the approved words (`-536` Q1 B)', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`[${locale}] the view's key resolves, with no params, to the approved sentence exactly`, () => {
      expect(view.eligibleKey).toBe(REFUSED_WITHIN_WAIT_KEY)
      expect(claimT(view.eligibleKey, locale)).toBe(APPROVED[locale])
    })
  }

  it('⛔ the reason CODE, a number, a slot, the word "fee" / "शुल्क" reaches the line', () => {
    const all = (['en', 'hi'] as const).map((l) => claimT(REFUSED_WITHIN_WAIT_KEY, l)).join(' ')
    expect(all).not.toMatch(/died_within_joining_wait|not_through_joining_wait|within_wait|fee|\d|\{|\}/i)
    expect(all).not.toMatch(/शुल्क/)
  })

  it("the second sentence is `appeal.eligible`'s own, byte for byte, in both languages (`-474` item 4's join)", () => {
    for (const locale of ['en', 'hi'] as const) {
      const eligible = claimT('appeal.eligible', locale)
      const second = eligible.slice(eligible.indexOf(locale === 'en' ? '. ' : '। ') + 2)
      expect(claimT(REFUSED_WITHIN_WAIT_KEY, locale).endsWith(second), locale).toBe(true)
    }
  })
})
