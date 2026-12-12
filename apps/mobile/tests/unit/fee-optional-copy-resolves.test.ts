// Story 3.17 (Task 7; AC 11) — every new member-facing key resolves through the REAL `t()` in BOTH locales to the words
// approved in the story (DL5 / DL6 — the author's words, `-524` item 7; BigDev reviewed the Hindi: "Hindi is fine",
// 2026-11-28 — Debug Log), ⛔ the key echoed back ([[feedback_stub_must_call_not_transcribe]]). The Hindi is pinned word
// for word, so an edit to it is a visible change that needs the same review. The render legs live in
// `fee-optional-payment-step.test.ts` and `joining-fee-home-card.test.ts`.
// Code review (2026-11-28): R2 added the skip path's own two retry lines and R40 re-worded `payment.go_back_hint` — their
// words are pinned below (BigDev reads the Hindi before they land); R16 runs the "no eligibility promise" negative leg on the
// Hindi as well as the English.

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const COPY: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  ["payment.intro_optional", "For now, paying the membership fee is optional. You can pay now, or continue without paying and pay later from the home screen.", "फ़िलहाल सदस्यता शुल्क देना वैकल्पिक है। आप अभी भुगतान कर सकते हैं, या बिना भुगतान किए आगे बढ़कर बाद में होम स्क्रीन से भुगतान कर सकते हैं।"],
  ["payment.skip_cta", "Continue without paying", "बिना भुगतान के आगे बढ़ें"],
  ["payment.skip_hint", "Finishes joining without paying the fee. You can still pay later.", "शुल्क दिए बिना जुड़ने की प्रक्रिया पूरी करता है। आप बाद में भी भुगतान कर सकते हैं।"],
  ["payment.skip_unavailable", "Paying the membership fee is required again. Please pay to finish joining.", "सदस्यता शुल्क देना फिर से आवश्यक है। जुड़ना पूरा करने के लिए कृपया भुगतान करें।"],
  ["payment.skip_error_generic", "We couldn't finish joining just now. Please try again in a moment.", "हम अभी जुड़ने की प्रक्रिया पूरी नहीं कर सके। कृपया थोड़ी देर में पुनः प्रयास करें।"],
  ["payment.skip_policy_unavailable", "We couldn't finish setting up your membership just now. Please try again shortly.", "हम अभी आपकी सदस्यता पूरी तरह सेट नहीं कर सके। कृपया थोड़ी देर में पुनः प्रयास करें।"],
  ["payment.go_back_hint", "Go back and complete the missing step, then return here to finish joining.", "वापस जाकर छूटा हुआ चरण पूरा करें, फिर जुड़ने की प्रक्रिया पूरी करने के लिए यहाँ लौटें।"],
  ["lock_in.rationale_unpaid", "Your membership starts with a lock-in period.", "आपकी सदस्यता एक लॉक-इन अवधि से शुरू होती है।"],
  ["fee_later.card_title", "Membership fee", "सदस्यता शुल्क"],
  ["fee_later.card_body", "You joined without paying the membership fee. You can pay it at any time.", "आप सदस्यता शुल्क दिए बिना जुड़े हैं। आप इसे कभी भी दे सकते हैं।"],
  ["fee_later.card_cta", "Pay the fee", "शुल्क का भुगतान करें"],
  ["fee_later.card_cta_hint", "Opens the payment screen for the membership fee.", "सदस्यता शुल्क की भुगतान स्क्रीन खोलता है।"],
  ["finish_joining.card_title", "Finish joining", "जुड़ना पूरा करें"],
  ["finish_joining.card_body", "You have not finished joining yet. Continue from where you stopped.", "आपने अभी जुड़ना पूरा नहीं किया है। जहाँ रुके थे, वहीं से आगे बढ़ें।"],
  ["finish_joining.card_cta", "Continue joining", "जुड़ना जारी रखें"],
  ["finish_joining.card_cta_hint", "Opens the step where you stopped.", "वह चरण खोलता है जहाँ आप रुके थे।"],
]

// ⭐ The forbidden-word PATTERNS — ONE definition each, used by the guard AND by its "bite" control (fix-diff review R48). A control
// that re-typed its own regex stayed green when the guard's pattern was narrowed; now narrowing a pattern turns a control red.
const PROMISE_EN = /optional|eligib|cover/
// Hindi: वैकल्पिक / ऐच्छिक = optional; पात्र / योग्य / हकदार = eligible / entitled; कवर (also "कवरेज") = cover; सुरक्षा = protection.
const PROMISE_HI = /वैकल्पिक|ऐच्छिक|पात्र|योग्य|हकदार|कवर|सुरक्षा/
const WITHOUT_PAYING_EN = /without paying|optional/
// Hindi: "बिना भुगतान (के / किए)", "शुल्क दिए बिना", "भुगतान किए बिना", वैकल्पिक.
const WITHOUT_PAYING_HI = /बिना भुगतान|दिए बिना|किए बिना|वैकल्पिक/
const PAYMENT_CLAIM_EN = /payment|paid|saved/
const PAYMENT_CLAIM_HI = /भुगतान|सुरक्षित/ // payment / safe (the payer's "आपका भुगतान सुरक्षित है")
const OLD_HINT_EN = /previous screen|confirm|come back/
const OLD_HINT_HI = /पिछली स्क्रीन|पुष्टि/ // previous screen / confirm

describe('Story 3.17 — the new keys resolve to the approved words (en + hi)', () => {
  for (const [key, en, hi] of COPY) {
    it(key, () => {
      expect(t(key, undefined, { locale: 'en', namespace: 'common' })).toBe(en)
      expect(t(key, undefined, { locale: 'hi', namespace: 'common' })).toBe(hi)
      expect(en).not.toBe(key)
      expect(hi).not.toBe(en)
    })
  }

  it('⛔ the card and widget words promise eligibility or say "optional" (they must stay true if the fee is required again) — in ENGLISH and in HINDI (R16)', () => {
    // Story 3.14 (`-584` Q2 (a); 3.17 W25) — the lock-in label is now promise-free in BOTH languages ("Lock-in ends on"), so it joins.
    const CARD_KEYS = ['fee_later.card_title', 'fee_later.card_body', 'fee_later.card_cta', 'lock_in.rationale_unpaid', 'lock_in.unlock_date_label']
    // The patterns BITE — the SAME constants the guard below uses, each exercised on a string that says what it forbids (an
    // alternative that matches nothing guards nothing; delete one from the constant and its control goes red).
    expect('The fee is optional; you will be eligible for cover').toMatch(PROMISE_EN)
    for (const word of ['वैकल्पिक', 'ऐच्छिक', 'पात्र', 'योग्य', 'हकदार', 'कवर', 'सुरक्षा']) {
      expect(`यह ${word} है`, `PROMISE_HI must catch ${word}`).toMatch(PROMISE_HI)
    }
    // …and it bites on the SHIPPED Hindi: the payer's own "optional" intro really does contain a promise-word.
    expect(t('payment.intro_optional', undefined, { locale: 'hi', namespace: 'common' })).toMatch(PROMISE_HI)
    for (const key of CARD_KEYS) {
      expect(t(key, undefined, { locale: 'en', namespace: 'common' }).toLowerCase(), key).not.toMatch(PROMISE_EN)
      expect(t(key, undefined, { locale: 'hi', namespace: 'common' }), `${key} (hi)`).not.toMatch(PROMISE_HI)
    }
    // The finish-joining card names no step and ⛔ "without paying" (other steps may be outstanding). Story 3.18 (DL4) changed its
    // body / cta / hint to "Continue joining … where you stopped" (BigDev read the Hindi 2026-12-11: "Approve as drafted").
    expect('Continue without paying').toMatch(WITHOUT_PAYING_EN)
    // Each Hindi alternative bites on a SHIPPED string that says it: skip_cta "बिना भुगतान", skip_hint "दिए बिना", the optional intro "वैकल्पिक".
    expect(t('payment.skip_cta', undefined, { locale: 'hi', namespace: 'common' })).toMatch(WITHOUT_PAYING_HI)
    expect(t('payment.skip_hint', undefined, { locale: 'hi', namespace: 'common' })).toMatch(WITHOUT_PAYING_HI)
    expect(t('payment.intro_optional', undefined, { locale: 'hi', namespace: 'common' })).toMatch(WITHOUT_PAYING_HI)
    expect('भुगतान किए बिना आगे बढ़ें').toMatch(WITHOUT_PAYING_HI)
    for (const key of ['finish_joining.card_title', 'finish_joining.card_body', 'finish_joining.card_cta', 'finish_joining.card_cta_hint']) {
      expect(t(key, undefined, { locale: 'en', namespace: 'common' }).toLowerCase(), key).not.toMatch(WITHOUT_PAYING_EN)
      expect(t(key, undefined, { locale: 'hi', namespace: 'common' }), `${key} (hi)`).not.toMatch(WITHOUT_PAYING_HI)
    }
  })

  it('R2 — the SKIP path’s retry lines make no claim about a payment (the member paid nothing) and are not the payer’s lines', () => {
    for (const key of ['payment.skip_error_generic', 'payment.skip_policy_unavailable']) {
      const en = t(key, undefined, { locale: 'en', namespace: 'common' })
      const hi = t(key, undefined, { locale: 'hi', namespace: 'common' })
      expect(en.toLowerCase(), key).not.toMatch(PAYMENT_CLAIM_EN)
      expect(hi, `${key} (hi)`).not.toMatch(PAYMENT_CLAIM_HI)
    }
    // The payer's own lines still say what is true for a payer — and are different strings (the keys are not aliased).
    const payer = (key: string, locale: 'en' | 'hi') => t(key, undefined, { locale, namespace: 'common' })
    expect(payer('payment.policy_unavailable', 'en')).toMatch(/Your payment is saved/)
    expect(payer('payment.policy_unavailable', 'hi')).toMatch(/आपका भुगतान सुरक्षित है/)
    expect(payer('payment.skip_policy_unavailable', 'en')).not.toBe(payer('payment.policy_unavailable', 'en'))
    expect(payer('payment.skip_error_generic', 'en')).not.toBe(payer('payment.error_generic', 'en'))
    // And the patterns bite — the SAME constants catch the payer's shipped line.
    expect(payer('payment.policy_unavailable', 'en').toLowerCase()).toMatch(PAYMENT_CLAIM_EN)
    expect(payer('payment.policy_unavailable', 'hi')).toMatch(PAYMENT_CLAIM_HI)
    expect(payer('payment.error_generic', 'hi')).toMatch(PAYMENT_CLAIM_HI)
  })

  it('R40 — the "Go back" hint claims neither a previous screen nor a "confirm" (it is true from Home’s card AND on the skip path)', () => {
    const en = t('payment.go_back_hint', undefined, { locale: 'en', namespace: 'common' })
    const hi = t('payment.go_back_hint', undefined, { locale: 'hi', namespace: 'common' })
    expect(en.toLowerCase()).not.toMatch(OLD_HINT_EN)
    expect(hi).not.toMatch(OLD_HINT_HI)
    // The old line (pre-R40) is caught by the SAME constants — the leg can fail.
    expect('Return to the previous screen to complete the missing step, then come back here to confirm.'.toLowerCase()).toMatch(OLD_HINT_EN)
    expect('पिछली स्क्रीन पर वापस जाएँ, लापता चरण पूरा करें, फिर यहाँ वापस आकर पुष्टि करें।').toMatch(OLD_HINT_HI)
  })
})
