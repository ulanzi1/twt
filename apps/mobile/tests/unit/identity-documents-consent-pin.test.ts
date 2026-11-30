// Story 3.16 (DL5, DL13 (a); code review R23) — the consent words are pinned to the consent VERSION, and the start-up cache sweep
// is wired in the root layout.
//
// The consent a person ticks is the TEXT on the consent screen; its version (`IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION`) is what
// the server records and re-checks on every upload — "a new text is a new version" (DL5). The text lives in the i18n catalogs and
// the version in the contracts, and nothing tied them: DL13 (a) says the retention sentence WILL be re-worded, and the flow tests
// compare the catalog with itself (a tautology) — so the words could change with no red test and no re-consent. This pins the PAIR:
// a hash of the six consent lines in both languages beside the version. Re-wording them fails here until the pin AND the version
// are changed together, on purpose, in the same commit.

import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION } from '@twt/contracts'
import { getCatalog } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')

/** The consent screen's lines, read from the component's own list (⛔ importing it: it loads the whole UI toolkit). */
const CONSENT_LINE_KEYS: string[] = (() => {
  const source = readFileSync(join(ROOT, 'components/identity-documents/ConsentStep.tsx'), 'utf8')
  const list = /CONSENT_LINE_KEYS = \[([\s\S]*?)\] as const/.exec(source)
  if (list === null) throw new Error('CONSENT_LINE_KEYS not found in ConsentStep.tsx')
  return [...list[1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]!)
})()

function consentHash(reword: (locale: string, key: string, line: string) => string = (_l, _k, line) => line): string {
  const parts: string[] = []
  for (const locale of ['en', 'hi'] as const) {
    const catalog = getCatalog(locale, 'common')!
    for (const key of [...CONSENT_LINE_KEYS, 'kyc_documents.consent_title', 'kyc_documents.consent_tick']) {
      const line = catalog[key]
      if (typeof line !== 'string' || line.trim() === '') throw new Error(`${locale} ${key} is missing`)
      parts.push(`${locale}|${key}|${reword(locale, key, line)}`)
    }
  }
  return createHash('sha256').update(parts.join('\n'), 'utf8').digest('hex')
}

describe('the consent words are pinned to the consent version (R23)', () => {
  it('⭐ the consent title, its six lines and the tick, in English and Hindi, belong to THIS version — a re-wording needs a new version in the same commit', () => {
    // To re-word: change the words, change `IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION` (contracts AND domain — a contracts test pins
    // them equal), then update BOTH values below. A person holding only an older version is asked again (DL5).
    expect({ version: IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION, hash: consentHash() }).toEqual({
      version: 'identity-document-storage-2026-11-29',
      hash: '3cc559ce973dd4430468091362b2dd1d2a72ccb5d8c3993b8bc4b9ae5d5b0eda',
    })
  })

  it('the screen has SIX consent lines (what is kept, why, who, how long, the Aadhaar rule, the alternative) — the list the pin reads is not empty', () => {
    expect(CONSENT_LINE_KEYS).toEqual([
      'kyc_documents.consent_kept',
      'kyc_documents.consent_why',
      'kyc_documents.consent_who',
      'kyc_documents.consent_how_long',
      'kyc_documents.consent_aadhaar',
      'kyc_documents.consent_alternative',
    ])
  })

  it('⭐ the pin is not vacuous (code review R44): ONE changed character of ONE line, in either language, changes the hash', () => {
    const real = consentHash()
    expect(real).toMatch(/^[0-9a-f]{64}$/)
    for (const locale of ['en', 'hi']) {
      for (const key of [...CONSENT_LINE_KEYS, 'kyc_documents.consent_title', 'kyc_documents.consent_tick']) {
        expect(consentHash((l, k, line) => (l === locale && k === key ? `${line}.` : line)), `${locale} ${key}`).not.toBe(real)
      }
    }
  })

  it('⭐ the pin reads EVERY consent sentence the screen shows (code review R44, C9): every literal `t(\'…\')` key on the consent screen — of ANY prefix, either quote — is pinned or a button / error label, and the one dynamic `t(k)` is the pinned list', () => {
    const source = readFileSync(join(ROOT, 'components/identity-documents/ConsentStep.tsx'), 'utf8')
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')
    const literal = new Set([...code.matchAll(/\bt\(\s*['"`]([^'"`]+)['"`]\s*\)/g)].map((m) => m[1]!))
    const dynamic = [...code.matchAll(/\bt\(\s*(?!['"`])[^)]/g)]
    // Not consent TEXT: the button / error labels. The title and the tick are pinned beside the six lines above.
    const OTHER = new Set(['kyc_documents.consent_title', 'kyc_documents.consent_tick', 'kyc_documents.consent_continue', 'kyc_documents.consent_alternative_link', 'kyc_documents.upload_failed'])
    expect(literal.size).toBeGreaterThan(0)
    for (const key of literal) expect(CONSENT_LINE_KEYS.includes(key) || OTHER.has(key), `${key} is shown on the consent screen and is not pinned`).toBe(true)
    // the ONE dynamic key is `CONSENT_LINE_KEYS.map((k) => … t(k) …)` — a computed key anywhere else is a sentence the pin cannot see
    expect(dynamic.length, 'a computed `t(…)` key outside the pinned list').toBe(1)
    expect(code).toMatch(/CONSENT_LINE_KEYS\.map\(\(k\) =>[\s\S]{0,80}t\(k\)/)
  })

})

describe('the start-up cache sweep is wired in the root layout (R23, I2)', () => {
  const layout = readFileSync(join(ROOT, 'app/_layout.tsx'), 'utf8')

  /** The text of the `useEffect(…)` call enclosing `needle`, by PARENTHESIS DEPTH — ⛔ a slice cut at the very string it then looks for. */
  function effectAround(source: string, needle: string): string | null {
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1') // a commented-out call is not a call
    const at = code.indexOf(needle)
    if (at < 0) return null
    const start = code.lastIndexOf('useEffect(', at)
    if (start < 0) return null
    let depth = 0
    for (let i = start + 'useEffect'.length; i < code.length; i += 1) {
      if (code[i] === '(') depth += 1
      else if (code[i] === ')' && (depth -= 1) === 0) return code.slice(start, i + 1)
    }
    return null
  }

  it('⭐ the layout calls `sweepIdentityDocumentCaches` from a mount-once effect — ⛔ deleting the effect leaves a killed app’s photos on the phone', () => {
    const effect = effectAround(layout, 'sweepIdentityDocumentCaches()')
    expect(effect, 'no useEffect wraps the sweep call').not.toBeNull()
    expect(effect!).toContain("import('../components/identity-documents/capture-files')")
    expect(/\}\s*,\s*\[\s*\]\s*\)$/.test(effect!), 'the effect has an EMPTY dependency list: once per process, ⛔ per render').toBe(true)
  })

  it('control — the parser sees a dependency list, a missing effect and a commented-out call', () => {
    expect(/\}\s*,\s*\[\s*\]\s*\)$/.test(effectAround("useEffect(() => { void import('x').then((m) => m.sweepIdentityDocumentCaches()) }, [foo])", 'sweepIdentityDocumentCaches()')!)).toBe(false)
    expect(effectAround('useEffect(() => { other() }, [])', 'sweepIdentityDocumentCaches()')).toBeNull()
    expect(effectAround('useEffect(() => { /* sweepIdentityDocumentCaches() */ }, [])', 'sweepIdentityDocumentCaches()')).toBeNull()
  })

  it('control — the matcher fails on a layout without the call', () => {
    const without = layout.replace('sweepIdentityDocumentCaches', 'somethingElse')
    expect(/import\('\.\.\/components\/identity-documents\/capture-files'\)[\s\S]{0,120}sweepIdentityDocumentCaches\(\)/.test(without)).toBe(false)
  })
})
