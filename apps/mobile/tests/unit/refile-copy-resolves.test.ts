// Story 6.19c (AC15, AC8c, `-273` §9) — the re-file "please call the helpline" state's copy resolves through the REAL
// `t()`, in BOTH locales. ⛔ `t()` throws on a missing key — a question put to the resolver, ⛔ a restatement of the answer
// ([[feedback_stub_must_call_not_transcribe]]; the `certificate-copy-resolves.test.ts` pattern — no render harness exists,
// so the pure key table stands in for the screen). The screen itself is source-fenced: it renders <CallHelplineCTA>, ONE
// labelled `accessible={true}` container that is announced, and both routes into it map the SAME code.

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  REFILE_HOLD_REASON_MEMBER,
  REFILE_HOLD_REASON_STAFF,
  REFILE_REQUIRES_CONFIRMATION_CODE as CANONICAL_REFILE_REQUIRES_CONFIRMATION_CODE,
} from '@twt/contracts'
import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

import {
  isRefileHeld,
  REFILE_HELD_COPY,
  REFILE_HELD_VARIANT,
  REFILE_HELPLINE_COPY,
  REFILE_HOLD_REASON,
  REFILE_REQUIRES_CONFIRMATION_CODE,
  refileCopyFor,
} from '../../lib/refile-helpline-copy'

const LOCALES = ['en', 'hi'] as const
const mobileRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string): string => readFileSync(path.join(mobileRoot, rel), 'utf8')
const stripComments = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

describe('Story 6.19c — the re-file state', () => {
  for (const locale of LOCALES) {
    it(`[${locale}] every refile.* key resolves to non-empty copy`, () => {
      for (const key of Object.values(REFILE_HELPLINE_COPY)) {
        const value = t(key, undefined, { locale, namespace: 'claim' })
        expect(value.trim().length, `${locale}/claim :: ${key}`).toBeGreaterThan(0)
      }
    })
  }

  it('the copy names ⛔ no reason code, date or appeal — and says a NEW claim goes through the helpline', () => {
    const en = Object.values(REFILE_HELPLINE_COPY).map((k) => t(k, undefined, { locale: 'en', namespace: 'claim' })).join(' ')
    expect(en).toMatch(/helpline/i)
    expect(en).not.toMatch(/appeal/i)
    expect(en).not.toMatch(/\d{4}-\d{2}-\d{2}/)
  })

  it('the screen renders <CallHelplineCTA>, an accessible labelled container, an announcement and a real back handler', () => {
    const src = stripComments(read('app/(claim)/refile-helpline.tsx'))
    expect(src).toContain('<CallHelplineCTA')
    expect(src).toContain('accessible={true}')
    // Story 3.15b — through the shared helper (`lib/announce.ts`, V4), unconditionally, the SAME text.
    expect(src).toMatch(/^\s*announce\(`\$\{title\}\. \$\{body\}`\)$/m)
    expect(src).toContain("import { announce } from '../../lib/announce'")
    expect(src).toMatch(/onPress=\{\(\) => router\.replace\('\/\(tabs\)'\)\}/)
  })

  it('BOTH routes into it are wired: the entry gate decision and the wizard submit\'s 409 code', () => {
    // Code review patch (2026-10-02): compared against the contracts package's canonical export (added this
    // same review, `packages/contracts/src/claims/death-certificate.ts`), ⛔ a literal self-reassertion — the
    // mobile copy's own file stays "PURE, zero imports" by design, so this cross-check lives in the test instead.
    // A server-side rename now fails THIS assertion instead of silently degrading the flow.
    expect(REFILE_REQUIRES_CONFIRMATION_CODE).toBe(CANONICAL_REFILE_REQUIRES_CONFIRMATION_CODE)
    const entry = stripComments(read('app/(claim)/index.tsx'))
    expect(entry).toContain("decision.kind === 'refile_helpline'")
    expect(entry).toContain("router.replace('/(claim)/refile-helpline')")
    const wizard = stripComments(read('app/(claim)/relationship.tsx'))
    expect(wizard).toContain('e.code === REFILE_REQUIRES_CONFIRMATION_CODE')
    expect(wizard).toContain("router.replace('/(claim)/refile-helpline')")
    const fetcher = stripComments(read('lib/fetch-claim-entry-outcome.ts'))
    expect(fetcher).toContain('data.refile_requires_confirmation')
  })
})

// ⭐ Story 6.22f (DL7, AC11; N9) — a District Admin must check the claim first. The words are the approved ones, word for word
// (`2026-12-25-635`), through the REAL `t()`; the screen says ⛔ why.
describe('Story 6.22f — the HELD variant', () => {
  const say = (key: string, locale: 'en' | 'hi') => t(key, undefined, { locale, namespace: 'claim' })

  it('PQ3 (b) (ruled A) — both locales read exactly as approved, and give ⛔ reason', () => {
    expect([say(REFILE_HELD_COPY.title, 'en'), say(REFILE_HELD_COPY.body, 'en')]).toEqual([
      'This request cannot be filed yet',
      'A District Admin must check this request before it can be filed. Please call the helpline.',
    ])
    expect([say(REFILE_HELD_COPY.title, 'hi'), say(REFILE_HELD_COPY.body, 'hi')]).toEqual([
      'यह अनुरोध अभी दर्ज नहीं किया जा सकता',
      'यह अनुरोध दर्ज होने से पहले ज़िला प्रशासक को इसकी जाँच करनी होगी। कृपया हेल्पलाइन पर कॉल करें।',
    ])
    for (const locale of LOCALES) for (const key of Object.values(REFILE_HELD_COPY)) expect(say(key, locale).trim().length, `${locale} :: ${key}`).toBeGreaterThan(0)
    expect(Object.values(REFILE_HELD_COPY).map((k) => say(k, 'en')).join(' ')).not.toMatch(/alive|fraud|innocent|closed/i)
  })

  it('only the MEMBER route\'s reason opens it; any other 409 keeps the shipped screen', () => {
    expect(REFILE_HOLD_REASON).toBe(REFILE_HOLD_REASON_MEMBER)
    expect(isRefileHeld({ closed_claim_case_id: 'x', reason: REFILE_HOLD_REASON_MEMBER })).toBe(true)
    for (const other of [undefined, null, 'held', {}, { closed_claim_case_id: 'x' }, { reason: REFILE_HOLD_REASON_STAFF }]) expect(isRefileHeld(other)).toBe(false)
    expect(refileCopyFor(REFILE_HELD_VARIANT)).toBe(REFILE_HELD_COPY)
    for (const other of [undefined, 'x', ['held']]) expect(refileCopyFor(other)).toBe(REFILE_HELPLINE_COPY)
  })

  it('the wizard passes the variant, the entry gate ⛔ (G14), and the screen reads it', () => {
    const wizard = stripComments(read('app/(claim)/relationship.tsx'))
    expect(wizard).toContain('if (isRefileHeld(e.details)) {')
    expect(wizard).toContain("router.replace({ pathname: '/(claim)/refile-helpline', params: { variant: REFILE_HELD_VARIANT } })")
    // ORDER (review round 2, CR2-P16): inside the 409's branch the held test comes FIRST and RETURNS before the plain replace. Moved
    // below it, both strings above would still be in the file and the held words could never be reached.
    const heldGoText = "router.replace({ pathname: '/(claim)/refile-helpline', params: { variant: REFILE_HELD_VARIANT } })"
    const branch = wizard.indexOf('e.code === REFILE_REQUIRES_CONFIRMATION_CODE')
    const heldAt = wizard.indexOf('if (isRefileHeld(e.details)) {')
    const heldGo = wizard.indexOf(heldGoText)
    const plainGo = wizard.indexOf("router.replace('/(claim)/refile-helpline')")
    expect(branch).toBeGreaterThan(-1)
    expect([branch < heldAt, heldAt < heldGo, heldGo < plainGo]).toEqual([true, true, true])
    expect(wizard.slice(heldGo + heldGoText.length, plainGo).replace(/[\s;]+/g, '')).toBe('return}')
    expect(stripComments(read('app/(claim)/index.tsx'))).not.toMatch(/REFILE_HELD_VARIANT|variant/)
    expect(stripComments(read('app/(claim)/refile-helpline.tsx'))).toContain('refileCopyFor(useLocalSearchParams<{ variant?: string }>().variant)')
  })
})
