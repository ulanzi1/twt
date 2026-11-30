// Story 3.16 (code review R9 (iii)/(iv), R44) — the KYC step's two NEW buttons are `BigButton`s, in SOURCE.
//
// `BigButton` is the one button whose label wraps (`noTextWrap` + its own Text — the longest Hindi label is 36 characters) and is a
// real accessibility element (`accessible`, family 13 (a)). The entry-points render test's tamagui stand-in forwards only `onClick`,
// `disabled` and `aria-label`, so it could not tell a `BigButton` from a bare `<Button height={56}>` with a string child — reverting
// either button stayed green. This reads the screen's SOURCE: each label belongs to a `<BigButton`, and the control proves the
// matcher fails on the old shape.

import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const code = readFileSync(join(ROOT, 'app/(signup)/kyc.tsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

/** Is `label` the label of a `<BigButton …>` element? (`label` is the first attribute after the tag name in this screen.) */
const isBigButton = (src: string, key: string): boolean => new RegExp(`<BigButton\\s+label=\\{t\\('${key.replace(/\./g, '\\.')}'\\)\\}`).test(src)

describe('the KYC step’s two new buttons are BigButtons (R9 (iii)/(iv))', () => {
  for (const key of ['kyc.documents_cta', 'kyc.documents_instead']) {
    it(`⭐ ${key} is the label of a <BigButton> — ⛔ a bare <Button height={56}> with a string child`, () => {
      expect(isBigButton(code, key)).toBe(true)
    })
  }

  it('control — the matcher fails on the old shape', () => {
    const old = code.replace('<BigButton\n          label={t(\'kyc.documents_cta\')}', "<Button chromeless height={56}>{t('kyc.documents_cta')}</Button><X\n          label={t('kyc.documents_cta')}")
    expect(old).not.toBe(code)
    expect(isBigButton(old, 'kyc.documents_cta')).toBe(false)
  })
})
