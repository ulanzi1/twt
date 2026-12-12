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

  it('the Hindi (c1) leaving explanation is the Hindi explanation minus ONLY the ₹110 line — "its other sentences unchanged" (the English leg lives in withdrawal-unpaid-words)', () => {
    const full = tr('withdrawal.ack_body', 'hi')
    const without110 = full
      .split('\n')
      .filter((line) => !line.includes('₹110'))
      .join('\n')
    expect(full).not.toBe(without110) // the premise: the ruled line exists in the Hindi
    expect(tr('withdrawal.ack_body_unpaid', 'hi')).toBe(without110)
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
