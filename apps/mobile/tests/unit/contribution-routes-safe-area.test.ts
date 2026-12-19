// Story 11b.8 (Task 7 — the AC8 emulator pass, 2026-12-19; DL8 FIX-HERE) — the two Epic 11b member routes that hide the stack
// header (`headerShown: false`) drew their first line UNDER the status bar on the `Pixel_9` AVD (Android 15 is edge-to-edge):
// the contributor list's "सक्रिय पूल" and the drive detail's opening paragraph sat beneath the clock, at font scale 1.0 and 2.0.
// Each route now pads its content by the top safe-area inset — the memorial screens' fix for the same defect (their header
// "pads itself by the top safe-area inset"). A source pin: the route files have ⛔ no render harness of their own.

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const mobileRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const ROUTES = ['app/(contribution)/contributors.tsx', 'app/(contribution)/drive/[driveToken].tsx']

describe('Story 11b.8 — the header-less 11b routes keep their first line out from under the status bar', () => {
  it.each(ROUTES)('%s pads its content by the top safe-area inset', (file) => {
    const src = readFileSync(path.join(mobileRoot, file), 'utf8')
    expect(src).toMatch(/headerShown: false/) // non-vacuity: the route does draw its own chrome
    expect(src).toMatch(/import \{ useSafeAreaInsets \} from 'react-native-safe-area-context'/)
    expect(src).toMatch(/const insets = useSafeAreaInsets\(\)/)
    expect(src).toMatch(/paddingTop: insets\.top/)
  })
})
