// Story 3.17 (Task 7; AC 11) — every new member-facing key resolves through the REAL `t()` in BOTH locales to the words
// approved in the story (DL5 / DL6 — the author's words, `-524` item 7; BigDev reviewed the Hindi: "Hindi is fine",
// 2026-11-28 — Debug Log), ⛔ the key echoed back ([[feedback_stub_must_call_not_transcribe]]). The Hindi is pinned word
// for word, so an edit to it is a visible change that needs the same review. The render legs live in
// `fee-optional-payment-step.test.ts` and `joining-fee-home-card.test.ts`.

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const COPY: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  ["payment.intro_optional", "For now, paying the membership fee is optional. You can pay now, or continue without paying and pay later from the home screen.", "फ़िलहाल सदस्यता शुल्क देना वैकल्पिक है। आप अभी भुगतान कर सकते हैं, या बिना भुगतान किए आगे बढ़कर बाद में होम स्क्रीन से भुगतान कर सकते हैं।"],
  ["payment.skip_cta", "Continue without paying", "बिना भुगतान के आगे बढ़ें"],
  ["payment.skip_hint", "Finishes joining without paying the fee. You can still pay later.", "शुल्क दिए बिना जुड़ने की प्रक्रिया पूरी करता है। आप बाद में भी भुगतान कर सकते हैं।"],
  ["payment.skip_unavailable", "Paying the membership fee is required again. Please pay to finish joining.", "सदस्यता शुल्क देना फिर से आवश्यक है। जुड़ना पूरा करने के लिए कृपया भुगतान करें।"],
  ["lock_in.rationale_unpaid", "Your membership starts with a lock-in period.", "आपकी सदस्यता एक लॉक-इन अवधि से शुरू होती है।"],
  ["fee_later.card_title", "Membership fee", "सदस्यता शुल्क"],
  ["fee_later.card_body", "You joined without paying the membership fee. You can pay it at any time.", "आप सदस्यता शुल्क दिए बिना जुड़े हैं। आप इसे कभी भी दे सकते हैं।"],
  ["fee_later.card_cta", "Pay the fee", "शुल्क का भुगतान करें"],
  ["fee_later.card_cta_hint", "Opens the payment screen for the membership fee.", "सदस्यता शुल्क की भुगतान स्क्रीन खोलता है।"],
  ["finish_joining.card_title", "Finish joining", "जुड़ना पूरा करें"],
  ["finish_joining.card_body", "You have not finished joining yet. Open the last step to finish.", "आपने अभी जुड़ना पूरा नहीं किया है। जुड़ना पूरा करने के लिए अंतिम चरण खोलें।"],
  ["finish_joining.card_cta", "Open the last step", "अंतिम चरण खोलें"],
  ["finish_joining.card_cta_hint", "Opens the last step of joining.", "जुड़ने का अंतिम चरण खोलता है।"],
]

describe('Story 3.17 — the new keys resolve to the approved words (en + hi)', () => {
  for (const [key, en, hi] of COPY) {
    it(key, () => {
      expect(t(key, undefined, { locale: 'en', namespace: 'common' })).toBe(en)
      expect(t(key, undefined, { locale: 'hi', namespace: 'common' })).toBe(hi)
      expect(en).not.toBe(key)
      expect(hi).not.toBe(en)
    })
  }

  it('⛔ the card and widget words promise eligibility or say "optional" (they must stay true if the fee is required again)', () => {
    for (const key of ['fee_later.card_title', 'fee_later.card_body', 'fee_later.card_cta', 'lock_in.rationale_unpaid']) {
      const en = t(key, undefined, { locale: 'en', namespace: 'common' })
      expect(en.toLowerCase(), key).not.toMatch(/optional|eligib|cover/)
    }
    // The finish-joining card promises only "the last step" — ⛔ "without paying" (other steps may be outstanding).
    for (const key of ['finish_joining.card_title', 'finish_joining.card_body', 'finish_joining.card_cta', 'finish_joining.card_cta_hint']) {
      expect(t(key, undefined, { locale: 'en', namespace: 'common' }).toLowerCase(), key).not.toMatch(/without paying|optional/)
    }
  })
})
