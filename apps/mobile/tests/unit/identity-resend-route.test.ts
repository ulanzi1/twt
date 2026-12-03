// Story 3.16a (DL11; AC 12, AC 15) — the `(identity)` group, by SOURCE: it shows no header and no swipe-back (the photos flow's Back
// lock is the hardware Back only — Trap 14), it is registered on the root Stack the same way, every way out goes to `'/(tabs)'`
// (⛔ `'/'` — it resolves to `(claim)/index`), the screen is not an `index` (Trap 9), and the card's route literal names a file that
// exists. Each pin was shown RED against a mutant before it was trusted.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8')
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('Story 3.16a — the (identity) group', () => {
  it('⭐ its own Stack hides the header AND the swipe-back gesture', () => {
    const layout = code(read('app/(identity)/_layout.tsx'))
    expect(layout).toMatch(/<Stack\s+screenOptions=\{\{\s*headerShown:\s*false,\s*gestureEnabled:\s*false\s*\}\}\s*\/>/)
  })

  it('⭐ the root layout registers `(identity)` with `headerShown: false` and `gestureEnabled: false`', () => {
    const root = code(read('app/_layout.tsx'))
    expect(root).toMatch(/<Stack\.Screen\s+name="\(identity\)"\s+options=\{\{\s*headerShown:\s*false,\s*gestureEnabled:\s*false,?\s*\}\}\s*\/>/)
  })

  it("⭐ ⛔ `'/'` as a target anywhere in the group; every way out is `dismissTo('/(tabs)')`", () => {
    for (const f of readdirSync(join(ROOT, 'app/(identity)'))) {
      const src = code(read(`app/(identity)/${f}`))
      expect(src, f).not.toMatch(/['"`]\/['"`]/)
    }
    const screen = code(read('app/(identity)/send-photos.tsx'))
    expect(screen).toMatch(/SEND_PHOTOS_LEAVE_HREF = '\/\(tabs\)' as const/)
    expect(screen).toMatch(/router\.dismissTo\(SEND_PHOTOS_LEAVE_HREF\)/)
    expect(screen).toMatch(/mode="resend"/)
  })

  it('⭐ the screen is `send-photos`, ⛔ an `index`; the card opens a route whose file exists', () => {
    expect(readdirSync(join(ROOT, 'app/(identity)')).sort()).toEqual(['_layout.tsx', 'send-photos.tsx'])
    const card = read('components/identity-check/IdentityCheckNoticeCard.tsx')
    const m = card.match(/IDENTITY_CHECK_SEND_PHOTOS_HREF = '([^']+)' as const/)
    expect(m).not.toBeNull()
    expect(existsSync(join(ROOT, `app${m![1]}.tsx`))).toBe(true)
  })
})
