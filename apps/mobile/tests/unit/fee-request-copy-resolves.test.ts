// Story 3.19a (AC2, AC3 (b)) — the "Membership fee" REQUEST card's keys and the joining-fee screen's Confirm hint resolve through
// the REAL `t()` in BOTH locales ([[feedback_stub_must_call_not_transcribe]]), ⛔ the key echoed back.
//   · `fee_request.card_title` / `card_body` / `card_cta` — the RULED words, `2026-12-12-586` item 1 (Trustee-ratified, DR + KB,
//     option A), byte for byte as put in the pay-button routing note (en + hi);
//   · `fee_request.card_cta_hint` — the same value as `fee_later.card_cta_hint` (author words), its OWN key: the ruled card must
//     not change if `fee_later` words change;
//   · `joining_fee.confirm_hint` — the author's words (AC3 (b)): every member who reaches that screen has already joined, so
//     ⛔ "…complete signup".
// The card asks and never warns (`-585` item 4): ⛔ lapse / grace / renew / cover / optional / eligib in English, and the Hindi
// equivalents below — NEW constants (the `fee-optional-copy-resolves.test.ts` ones are file-local and narrower), each alternative
// with its own bite control (delete one from a pattern and its control goes red). The render legs live in
// `renewal-status-widget.test.ts` and `joining-fee-home-card.test.ts`.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const RULED: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  ['fee_request.card_title', 'Membership fee', 'सदस्यता शुल्क'],
  [
    'fee_request.card_body',
    'Your fee helps the Trust with its day-to-day work. You can pay it whenever you wish.',
    'आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं।',
  ],
  ['fee_request.card_cta', 'Pay the fee', 'शुल्क का भुगतान करें'],
]
const AUTHOR: ReadonlyArray<readonly [key: string, en: string, hi: string]> = [
  ['fee_request.card_cta_hint', 'Opens the payment screen for the membership fee.', 'सदस्यता शुल्क की भुगतान स्क्रीन खोलता है।'],
  [
    'joining_fee.confirm_hint',
    'Tap to confirm your payment of the membership fee.',
    'सदस्यता शुल्क के अपने भुगतान की पुष्टि करने के लिए टैप करें।',
  ],
]
const ALL = [...RULED, ...AUTHOR]

// ⭐ AC2's forbidden words — ONE definition each, used by the guard AND by its bite controls.
const WARN_EN = /lapse|grace|renew|cover|optional|eligib/i
// Hindi: `fee-optional-copy-resolves.test.ts`'s PROMISE_HI words (वैकल्पिक / ऐच्छिक = optional; पात्र / योग्य / हकदार = eligible /
// entitled; कवर = cover; सुरक्षा = protection) plus समाप्त (ended / lapsed), छूट (grace — "छूट अवधि"), नवीनीकरण (renewal).
const WARN_HI = /वैकल्पिक|ऐच्छिक|पात्र|योग्य|हकदार|कवर|सुरक्षा|समाप्त|छूट|नवीनीकरण/
const EN_CONTROLS = ['has lapsed', 'grace period', 'Renew now', 'your cover', 'is optional', 'eligible']
const HI_CONTROLS = ['वैकल्पिक', 'ऐच्छिक', 'पात्र', 'योग्य', 'हकदार', 'कवर', 'सुरक्षा', 'समाप्त', 'छूट अवधि', 'नवीनीकरण']

const en = (key: string) => t(key, undefined, { locale: 'en', namespace: 'common' })
const hi = (key: string) => t(key, undefined, { locale: 'hi', namespace: 'common' })

describe('Story 3.19a — the request card and the Confirm hint resolve to the ruled / author words (en + hi)', () => {
  for (const [key, wantEn, wantHi] of ALL) {
    it(key, () => {
      expect(en(key)).toBe(wantEn)
      expect(hi(key)).toBe(wantHi)
      expect(en(key)).not.toBe(key)
      expect(hi(key)).not.toBe(en(key))
    })
  }

  it('the ruled words are the routing note’s table, byte for byte (`-586` item 1, as put)', () => {
    const note = readFileSync(
      join(
        __dirname,
        '..',
        '..',
        '..',
        '..',
        '_bmad-output',
        'planning-artifacts',
        'trustee-panel-routing-note-2026-12-12-3-14-pay-button-for-paid-members.md',
      ),
      'utf8',
    )
    for (const [label, key] of [
      ['Title', 'fee_request.card_title'],
      ['Body', 'fee_request.card_body'],
      ['Button', 'fee_request.card_cta'],
    ] as const) {
      expect(note).toContain(`| ${label} | ${en(key)} | ${hi(key)} |`)
    }
  })

  it('the cta hint is the SAME value as `fee_later.card_cta_hint`, under its own key', () => {
    expect(en('fee_request.card_cta_hint')).toBe(en('fee_later.card_cta_hint'))
    expect(hi('fee_request.card_cta_hint')).toBe(hi('fee_later.card_cta_hint'))
  })

  it('⛔ a warning word in any of them — English and Hindi; every alternative of both patterns bites', () => {
    for (const c of EN_CONTROLS) expect(c).toMatch(WARN_EN)
    for (const c of HI_CONTROLS) expect(c).toMatch(WARN_HI)
    expect(WARN_EN.source.split('|')).toHaveLength(EN_CONTROLS.length)
    expect(WARN_HI.source.split('|')).toHaveLength(HI_CONTROLS.length)
    for (const [key] of ALL) {
      expect(en(key), key).not.toMatch(WARN_EN)
      expect(hi(key), key).not.toMatch(WARN_HI)
    }
  })

  it('⛔ "signup" in the joining-fee screen’s Confirm hint (en + hi); the wizard’s own hint keeps it (control)', () => {
    expect(en('joining_fee.confirm_hint')).not.toMatch(/signup|sign up/i)
    expect(hi('joining_fee.confirm_hint')).not.toMatch(/साइनअप/)
    expect(en('payment.confirm_hint')).toMatch(/signup/i)
    expect(hi('payment.confirm_hint')).toMatch(/साइनअप/)
  })
})
