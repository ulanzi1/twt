// Story 6.39b (AC9; DL11; `2026-11-28-527` Q3 A; `2026-12-01-535` item 3) — the family's joining-wait line resolves through the
// REAL `t()`, in BOTH locales, WITH THE VIEW'S OWN PARAMS, word for word as written in `-535` ([[feedback_stub_must_call_not_transcribe]]
// — no render harness exists, so the pure view's key and params stand in for the screen; the card passes exactly these).
//
// ⚠ These are DRAFT words — ⛔ Panel-approved (go-live gate Row 60 (b)); the Hindi is candidate (ii), read by BigDev on
// 2026-12-01. This test proves the KEY resolves with the view's params — ⛔ that a family sees it (the card is mounted on
// ⛔ screen yet: row `6-40`, TR10).

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

import { REFUSED_WITHIN_WAIT_KEY, deriveAppealView } from '../../lib/appeal-status'

const claimT = (key: string, locale: 'en' | 'hi', params?: { days: number }) => t(key, params, { locale, namespace: 'claim' })

// `-535` item 3 — the draft words, with the member's own number of days filled in (15 here).
const DRAFT_15 = {
  en: 'This claim was not approved: the person had not yet completed the 15-day waiting period after joining when they died. If you believe that was a mistake, you can ask us to look at it again.',
  hi: 'यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय तक सदस्य बनने के बाद की उनकी 15 दिन की प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।',
} as const

const viewFor = (days: number) =>
  deriveAppealView({
    claim_state: 'denied',
    can_initiate: true,
    appeal_status: null,
    current_stage: null,
    appeal_exhausted: false,
    closed_no_response: false,
    refusal_reason: 'not_through_joining_wait',
    joining_wait_days: days,
  })

describe('Story 6.39b — the family is told why: the joining wait (`-527` Q3 A — DRAFT words)', () => {
  for (const locale of ['en', 'hi'] as const) {
    it(`[${locale}] the view's key, resolved with the VIEW'S OWN params (a status carrying joining_wait_days: 15), is the draft sentence exactly`, () => {
      const view = viewFor(15)
      expect(view.eligibleKey).toBe(REFUSED_WITHIN_WAIT_KEY)
      expect(view.eligibleParams).toEqual({ days: 15 })
      expect(claimT(view.eligibleKey, locale, view.eligibleParams ?? undefined)).toBe(DRAFT_15[locale])
    })

    it(`[${locale}] the number is the member's own (30 resolves as 30), and ⛔ \`{days}\` survives unfilled`, () => {
      const view = viewFor(30)
      const line = claimT(view.eligibleKey, locale, view.eligibleParams ?? undefined)
      expect(line).toContain('30')
      expect(line).not.toContain('15')
      expect(line).not.toMatch(/\{days\}|\{|\}/)
    })

    it(`[${locale}] ⚠ WITHOUT the params the resolver THROWS (why the card must pass them — G13, TR12)`, () => {
      expect(() => claimT(REFUSED_WITHIN_WAIT_KEY, locale)).toThrow(/missing interpolation param/)
    })
  }

  it('⛔ the reason CODE, the word "fee" / "शुल्क" or a date reaches the line — only the member\'s number of days', () => {
    const all = (['en', 'hi'] as const).map((l) => claimT(REFUSED_WITHIN_WAIT_KEY, l, { days: 15 })).join(' ')
    expect(all).not.toMatch(/died_within_joining_wait|not_through_joining_wait|within_wait|fee/i)
    expect(all).not.toMatch(/शुल्क/)
    // The only digits are the length itself.
    expect(all.match(/\d+/g)).toEqual(['15', '15'])
  })

  it("the second sentence is `appeal.eligible`'s own, byte for byte, in both languages (`-474` item 4's join)", () => {
    for (const locale of ['en', 'hi'] as const) {
      const eligible = claimT('appeal.eligible', locale)
      const second = eligible.slice(eligible.indexOf(locale === 'en' ? '. ' : '। ') + 2)
      expect(claimT(REFUSED_WITHIN_WAIT_KEY, locale, { days: 15 }).endsWith(second), locale).toBe(true)
    }
  })
})
