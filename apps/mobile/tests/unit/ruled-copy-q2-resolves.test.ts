// Story 3.14 code review R2c-P2 — the member lines the Panel ruled in `-584` Q2 resolve through the REAL `t()` in BOTH locales to the
// words in the routing note's table, ⛔ the key echoed back ([[feedback_stub_must_call_not_transcribe]]). Until now the new status
// headline was asserted only as a key STRING (`HEADLINE_KEYS[...]`), and (d3)–(d8) / the Hindi (c1) had no leg at all — a mistyped
// Hindi value, a missing key (a raw key on a Hindi-first member's screen) or a revert to "कवरेज" left every gate green.
//
// The strings below are COPIED FROM THE NOTE (`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-…`,
// § (b), (c1), (d)), not from `common.json` — so an edit to the catalogue is a visible change that needs the same review.

import { getCatalog, t } from '@twt/i18n'
import { HEADLINE_KEYS } from '@twt/ui'
import { describe, expect, it } from 'vitest'


const tr = (key: string, locale: 'en' | 'hi') => t(key, { reason: 'a stated reason' }, { locale, namespace: 'common' })

/** key, English, Hindi — the whole string. */
const WHOLE: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  ['memberStatus.headline.awaitingIdentityConfirmation', 'Waiting for identity confirmation', 'पहचान की पुष्टि बाकी है'],
  [
    'identity_check.waiting.title',
    "Your family can receive your colleagues' support once your identity is confirmed",
    'पहचान की पुष्टि के बाद आपके परिवार को साथियों का सहयोग मिल सकेगा',
  ],
  // (d1), (d2)
  [
    'renewal.lapsed',
    "Your membership has lapsed. Renew so your family can again receive your colleagues' support.",
    'आपकी सदस्यता समाप्त हो गई है। नवीनीकरण करें, ताकि आपके परिवार को फिर से साथियों का सहयोग मिल सके।',
  ],
  ['renewal.paid_through_label', 'Membership valid until', 'सदस्यता इस तिथि तक मान्य'],
  // (d5)–(d8)
  ['memberStatus.section.retirement', 'Support after retirement', 'सेवानिवृत्ति के बाद सहयोग'],
  [
    'memberStatus.detail.retirementActive',
    "Retired — for the years you earned, your family can still receive your colleagues' support.",
    'सेवानिवृत्त — अर्जित वर्षों तक आपके परिवार को साथियों का सहयोग मिल सकेगा।',
  ],
  ['memberStatus.detail.retirementEarnedNotRetired', 'You have earned years of support after retirement.', 'आपने सेवानिवृत्ति के बाद सहयोग के वर्ष अर्जित किए हैं।'],
  ['memberStatus.detail.retirementUnavailable', 'Support after retirement is not available.', 'सेवानिवृत्ति के बाद सहयोग उपलब्ध नहीं है।'],
]

/** Story 2.8 — `2026-12-31-756` Q2 B and Q3 A, copied from the decision's table: the leaving pages and the lock-in card. */
const WHOLE_756: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  [
    'withdrawal.ack_body',
    'If you leave:\n\n• Your Vyawastha Shulk will not be refunded.\n• Your contribution history stays on record. After leaving, you can ask the Trust to anonymise it.\n• You cannot rejoin under the same identity for 12 months.\n\nNothing happens until you confirm.',
    'यदि आप सदस्यता छोड़ते हैं:\n\n• आपका व्यवस्था शुल्क वापस नहीं किया जाएगा।\n• आपका योगदान इतिहास रिकॉर्ड में रहेगा। छोड़ने के बाद आप ट्रस्ट से इसे गुमनाम करने को कह सकते हैं।\n• आप 12 महीने तक उसी पहचान से दोबारा शामिल नहीं हो पाएंगे।\n\nजब तक आप पुष्टि नहीं करते, कुछ नहीं होगा।',
  ],
  [
    'withdrawal.ack_body_unpaid',
    'If you leave:\n\n• Your contribution history stays on record. After leaving, you can ask the Trust to anonymise it.\n• You cannot rejoin under the same identity for 12 months.\n\nNothing happens until you confirm.',
    'यदि आप सदस्यता छोड़ते हैं:\n\n• आपका योगदान इतिहास रिकॉर्ड में रहेगा। छोड़ने के बाद आप ट्रस्ट से इसे गुमनाम करने को कह सकते हैं।\n• आप 12 महीने तक उसी पहचान से दोबारा शामिल नहीं हो पाएंगे।\n\nजब तक आप पुष्टि नहीं करते, कुछ नहीं होगा।',
  ],
  [
    'withdrawal.confirm_body',
    'When you confirm, your membership ends. Your Vyawastha Shulk is not refunded, and you will have to wait 12 months to rejoin under the same identity.',
    'पुष्टि करने पर आपकी सदस्यता समाप्त हो जाएगी। आपका व्यवस्था शुल्क वापस नहीं होगा, और उसी पहचान से दोबारा शामिल होने के लिए 12 महीने का इंतज़ार करना पड़ेगा।',
  ],
  [
    'lock_in.rationale',
    'Your membership starts with a lock-in period. Once the lock-in has ended and the Trust has confirmed who you are, your family can receive your colleagues\' support.',
    'आपकी सदस्यता एक लॉक-इन अवधि से शुरू होती है। लॉक-इन अवधि समाप्त होने और ट्रस्ट द्वारा आपकी पहचान की पुष्टि हो जाने के बाद, आपके परिवार को साथियों का सहयोग मिल सकेगा।',
  ],
]

/** (d3), (d4) — the ruled MIDDLE sentence inside a longer status sentence that keeps its other words. */
const MIDDLE: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  [
    'memberStatus.detail.moderationSuspended',
    "While the review is open, your family cannot receive your colleagues' support.",
    'समीक्षा खुली रहने तक आपके परिवार को साथियों का सहयोग नहीं मिल सकेगा।',
  ],
  [
    'memberStatus.detail.moderationTerminated',
    "Your family cannot receive your colleagues' support.",
    'आपके परिवार को साथियों का सहयोग नहीं मिल सकेगा।',
  ],
]

describe('Story 3.14 — the ruled member lines resolve through the real t() (en + hi)', () => {
  it.each(WHOLE)('%s — the ruled words, both languages', (key, wantEn, wantHi) => {
    expect(tr(key, 'en')).toBe(wantEn)
    expect(tr(key, 'hi')).toBe(wantHi)
  })

  it.each(WHOLE_756)('%s — word for word as `-756` rules it, both languages (Story 2.8)', (key, wantEn, wantHi) => {
    expect(tr(key, 'en')).toBe(wantEn)
    expect(tr(key, 'hi')).toBe(wantHi)
  })

  it.each(MIDDLE)('%s — carries the ruled sentence, both languages', (key, wantEn, wantHi) => {
    expect(tr(key, 'en')).toContain(wantEn)
    expect(tr(key, 'hi')).toContain(wantHi)
  })

  it('EVERY headline key resolves — ⛔ a raw key — in both languages (the new `awaitingIdentityConfirmation` arm included)', () => {
    for (const key of Object.values(HEADLINE_KEYS)) {
      for (const locale of ['en', 'hi'] as const) {
        const got = tr(key, locale)
        expect(got, `${key} (${locale})`).not.toBe(key)
        expect(got.length).toBeGreaterThan(0)
      }
    }
  })

  it('the Hindi (c1) leaving explanation is the Hindi explanation minus ONLY the line about the fee (`-756` Q2 B, Story 2.8) — "its other sentences unchanged" (the English leg lives in withdrawal-unpaid-words)', () => {
    const full = tr('withdrawal.ack_body', 'hi')
    const withoutFee = full
      .split('\n')
      .filter((line) => !line.includes('व्यवस्था शुल्क'))
      .join('\n')
    expect(full).not.toBe(withoutFee) // the premise: the ruled line exists in the Hindi
    expect(tr('withdrawal.ack_body_unpaid', 'hi')).toBe(withoutFee)
  })

  it('"cover / coverage / कवर / कवरेज" is GONE from the member catalogue (Q2 (d)) — a revert, or a new line in the old words, fails here', () => {
    const offenders = (catalogue: Record<string, unknown>, pattern: RegExp) =>
      Object.entries(catalogue)
        .filter(([, v]) => typeof v === 'string' && pattern.test(v))
        .map(([k]) => k)
    const en = getCatalog('en', 'common')
    const hi = getCatalog('hi', 'common')
    expect(en && Object.keys(en).length).toBeGreaterThan(100) // the premise: the catalogue was read
    expect(hi && Object.keys(hi).length).toBeGreaterThan(100)
    expect(offenders(en!, /cover/i)).toEqual([])
    expect(offenders(hi!, /कवर|कवरेज/)).toEqual([])
  })
})
