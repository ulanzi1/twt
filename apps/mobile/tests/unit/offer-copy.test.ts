// Story 12.3 (Task 8; AC12; `2026-12-01-537` Q3 A) — the offer copy through the REAL `t()` ([[feedback_stub_must_call_not_transcribe]]):
// the Panel-approved words are byte-equal to the ruled table in English AND Hindi; every key exists in both locales; every
// interpolated key fills its tokens with ⛔ stray brace; a missing token THROWS; `partnerForm.notice` is unchanged.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const CATALOG = (loc: 'en' | 'hi') =>
  JSON.parse(readFileSync(join(__dirname, '../../../../packages/i18n/locales', loc, 'marketplace.json'), 'utf8')) as Record<string, string>

/** `-537` Q3 A — the fifteen rows as approved (the labels row is four keys). */
const APPROVED: Record<string, [string, string]> = {
  'interestForm.title': ['Show interest in this offer', 'इस ऑफ़र में रुचि दिखाएँ'],
  'interestForm.lead': ['The Trust will send these four details to {partner}:', 'ट्रस्ट ये चार जानकारियाँ {partner} को भेजेगा:'],
  'interestForm.partnerTerms': ['{partner} will handle these details under its own terms.', '{partner} इन जानकारियों को अपनी शर्तों के अनुसार संभालेगा।'],
  'interestForm.consent': [
    'I agree that the Trust sends these four details to {partner}, so that {partner} can contact me about this offer.',
    'मैं सहमत हूँ कि ट्रस्ट ये चार जानकारियाँ {partner} को भेजे, ताकि {partner} इस ऑफ़र के बारे में मुझसे संपर्क कर सके।',
  ],
  'interestForm.submit': ['Agree and send', 'सहमत हूँ, भेजें'],
  'interestForm.languageChoose': ['Which language should {partner} use with you?', '{partner} आपसे किस भाषा में बात करे?'],
  'interestForm.districtNone': ['Not recorded', 'दर्ज नहीं है'],
  'interestForm.label.name': ['Name', 'नाम'],
  'interestForm.label.mobile': ['Mobile number', 'मोबाइल नंबर'],
  'interestForm.label.district': ['District', 'ज़िला'],
  'interestForm.label.language': ['Language', 'भाषा'],
  'interestForm.detailsChanged': ['Your details have changed. Please check them again before agreeing.', 'आपकी जानकारी बदल गई है। सहमति देने से पहले कृपया इसे फिर से देखें।'],
  'interests.withdrawButton': ['Withdraw my interest', 'मेरी रुचि वापस लें'],
  'interests.withdrawConfirm': ['Withdraw your interest in this offer?', 'क्या आप इस ऑफ़र से अपनी रुचि वापस लेना चाहते हैं?'],
  'interests.withdrawn': ['Your interest is withdrawn.', 'आपकी रुचि वापस ले ली गई है।'],
  'interests.withdrawnOn': ['You withdrew your interest on {date}.', 'आपने {date} को अपनी रुचि वापस ली।'],
  'interests.shownOn': ['You showed interest on {date}.', 'आपने {date} को रुचि दिखाई।'],
  'interests.title': ['Offers you showed interest in', 'जिन ऑफ़र में आपने रुचि दिखाई'],
}

describe('the Panel-approved words (`-537` Q3 A)', () => {
  it.each(Object.entries(APPROVED))('%s is byte-equal to the ruling in en and hi', (key, [en, hi]) => {
    expect(CATALOG('en')[key]).toBe(en)
    expect(CATALOG('hi')[key]).toBe(hi)
  })
})

describe('every new key, through the real t()', () => {
  const keys = Object.keys(CATALOG('en')).filter((k) => !k.startsWith('$comment') && k !== 'partnerForm.notice')
  const params = { partner: 'LIC', date: '01-12-2026' }

  it('exists in both locales, and every $comment is mirrored', () => {
    expect(Object.keys(CATALOG('hi')).sort()).toEqual(Object.keys(CATALOG('en')).sort())
    // 32 = 18 Panel-approved (`APPROVED`: interestForm 12 + interests 6) + 14 chrome (interests.withdrawConfirmYes / .withdrawConfirmNo 2,
    // shelf 4, partnerPage 2, offers 6) — the two withdraw BUTTON labels are chrome, ⛔ approved by the Panel (code review P12 (a)).
    expect(keys.length).toBe(32)
    expect(Object.keys(APPROVED)).toHaveLength(18)
    expect(Object.keys(APPROVED)).not.toContain('interests.withdrawConfirmYes')
    expect(Object.keys(APPROVED)).not.toContain('interests.withdrawConfirmNo')
  })

  it.each(keys)('%s resolves in en and hi with ⛔ stray brace', (key) => {
    for (const locale of ['en', 'hi'] as const) {
      const out = t(key, params, { namespace: 'marketplace', locale })
      expect(out, `${locale} ${key}`).not.toMatch(/[{}]/)
      expect(out.length).toBeGreaterThan(0)
    }
  })

  it.each(keys.filter((k) => /\{(partner|date)\}/.test(CATALOG('en')[k]!)))('%s throws without its token (⛔ a sentence with a hole)', (key) => {
    expect(() => t(key, {}, { namespace: 'marketplace', locale: 'en' })).toThrow(/missing interpolation param/)
    expect(() => t(key, {}, { namespace: 'marketplace', locale: 'hi' })).toThrow(/missing interpolation param/)
  })

  it('partnerForm.notice is byte-unchanged (R5)', () => {
    expect(CATALOG('en')['partnerForm.notice']).toBe("You are being directed to {partner}'s page, where {partner} may ask for your contact information.")
    expect(CATALOG('hi')['partnerForm.notice']).toBe('आपको {partner} के पेज पर भेजा जा रहा है, जहाँ {partner} आपसे संपर्क की जानकारी माँग सकता है।')
  })

  it('no urgency or scarcity words in the shelf copy (UX; tone review)', () => {
    for (const k of keys) expect(CATALOG('en')[k]!.toLowerCase(), k).not.toMatch(/only \d+|hurry|last chance|left\b|limited/)
  })
})
