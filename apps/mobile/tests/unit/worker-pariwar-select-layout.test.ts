// Story 13.3a — Task 8.2 D1 (the 2026-12-07 device re-pass): the Pariwar choice's rows are TWO lines (the Pariwar's name, then the worker's
// district) and must GROW with the text. At font 2.0 / 360 dp the rows were a fixed 56 dp and the two lines filled the whole button, flush to
// both edges, because `style={{ minHeight }}` does not override a Tamagui Button's own fixed height. The fix is the repo's long-label recipe
// (`NomineeMarkControl.tsx`): `height="auto"` + `minH` + vertical padding.
//
// ⚠ WHAT THIS PROVES, AND WHAT IT CANNOT. The render harnesses mock `tamagui` as plain elements, so a styling prop is proved only to be
// PASSED — the layout itself was proved on a device (Completion Notes, "Device re-pass"). This pin keeps the props from being "tidied" back
// into `style={{ minHeight }}`, which passes every render test and fails on a phone.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const SRC = readFileSync(join(__dirname, '..', '..', 'components', 'field-worker', 'WorkerPariwarSelect.tsx'), 'utf8')
// Comments stripped, so a comment that QUOTES a prop cannot satisfy (or trip) a pin.
const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/** The opening tag of the registration row's Button: from `<Button` to the `>` after its last prop (`testID`). */
function rowButtonTag(): string {
  const key = code.indexOf('key={r.pariwarId}')
  expect(key, 'the registration row Button is in the file').toBeGreaterThan(-1)
  const open = code.lastIndexOf('<Button', key)
  const lastProp = code.indexOf('testID={`worker-pariwar-${r.pariwarId}`}', key)
  expect(lastProp, 'the row Button keeps its testID as its last prop').toBeGreaterThan(-1)
  return code.slice(open, code.indexOf('>', lastProp) + 1)
}

describe('Story 13.3a D1 — the Pariwar choice rows grow with a two-line label', () => {
  const tag = rowButtonTag()

  it('the row Button is height="auto" with a 56 dp minimum and vertical padding', () => {
    expect(tag).toContain('height="auto"')
    expect(tag).toContain('minH={FIELD_TOUCH_TARGET}')
    expect(tag).toContain('py="$2"')
  })

  it('the row Button does NOT use `style={{ minHeight }}` (a Tamagui Button\'s own fixed height wins over it)', () => {
    expect(tag).not.toMatch(/minHeight/)
    expect(tag).not.toMatch(/style=\{\{/)
  })

  it('the row keeps its two labelled lines and its accessible name (name, then district)', () => {
    expect(tag).toContain('accessibilityLabel={`${r.pariwarName}, ${r.district}`}')
    const afterTag = code.slice(code.indexOf(tag) + tag.length, code.indexOf('</Button>', code.indexOf(tag)))
    expect(afterTag).toContain('{r.pariwarName}')
    expect(afterTag).toContain('{r.district}')
  })

  it('the 56 dp touch target is still the shared constant, not a literal', () => {
    expect(tag).not.toMatch(/minH=\{\d+\}/)
  })
})
