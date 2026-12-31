// Story 3.16 (AC 13 (d), I2, DL3) — no file of the photos flow IMPORTS the gallery, the media store or a file picker. An IMPORT
// fence (⛔ a call-name grep — an alias would evade that): every `import … from '<x>'`, `import('<x>')` and `require('<x>')` in
// the flow's files is read, and none may name `expo-image-picker`, `expo-document-picker` or `expo-media-library`. The scope is
// the flow folder, `app/(signup)/kyc.tsx`, the native module's JS, and every `lib/` helper the flow imports (followed from the
// files themselves, so a new helper joins the scope). Today's `launchCameraAsync` in `lib/use-death-certificate-upload.ts` and
// the pickers in other screens are outside it and stay as they are.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const BANNED = ['expo-image-picker', 'expo-document-picker', 'expo-media-library'] as const

/** Every module specifier a source file imports (static, dynamic, require). */
export function importsOf(source: string): string[] {
  const out: string[] = []
  const patterns = [
    /\bimport\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:type\s+)?[^'"]*?\s+from\s+['"]([^'"]+)['"]/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
  ]
  for (const p of patterns) for (const m of source.matchAll(p)) out.push(m[1]!)
  return out
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : /\.(ts|tsx)$/.test(name) ? [full] : []
  })
}

function resolveLocal(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null
  const base = resolve(dirname(from), spec)
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate
  }
  return null
}

/** The flow's files: the seeds, plus every local `lib/` (and module) file they import, transitively. */
function flowFiles(): string[] {
  const seeds = [
    ...walk(join(ROOT, 'components/identity-documents')),
    ...walk(join(ROOT, 'modules/aadhaar-gate')),
    join(ROOT, 'app/(signup)/kyc.tsx'),
    // Story 3.16a (DL11; AC 15) — the re-send host.
    join(ROOT, 'app/(identity)/send-photos.tsx'),
    // Story 13.9a — the field worker's camera.
    join(ROOT, 'app/(field-worker)/field-worker/registrations/photo.tsx'),
  ]
  const seen = new Set<string>()
  const queue = [...seeds]
  while (queue.length > 0) {
    const file = queue.pop()!
    if (seen.has(file)) continue
    seen.add(file)
    for (const spec of importsOf(readFileSync(file, 'utf8'))) {
      const target = resolveLocal(file, spec)
      if (target === null) continue
      const rel = relative(ROOT, target)
      if (rel.startsWith('lib/') || rel.startsWith('components/identity-documents/') || rel.startsWith('modules/aadhaar-gate/')) {
        queue.push(target)
      }
    }
  }
  return [...seen].sort()
}

describe('Story 3.16 — the photos flow never imports the gallery, the media store or a file picker (AC 13 (d))', () => {
  it('the scan is not vacuous: the flow folder, kyc.tsx and the lib helpers it imports are all scanned', () => {
    const files = flowFiles().map((f) => relative(ROOT, f))
    expect(files.length).toBeGreaterThanOrEqual(10)
    expect(files).toContain('app/(signup)/kyc.tsx')
    expect(files).toContain('components/identity-documents/CaptureStep.tsx')
    expect(files).toContain('components/identity-documents/capture-files.ts')
    expect(files).toContain('lib/announce.ts')
    expect(files).toContain('app/(field-worker)/field-worker/registrations/photo.tsx')
    expect(files).toContain('lib/worker-registration.ts')
    expect(files).toContain('modules/aadhaar-gate/src/AadhaarGateModule.ts')
  })

  it('⭐ no scanned file imports a banned module', () => {
    const offenders = flowFiles().flatMap((f) =>
      importsOf(readFileSync(f, 'utf8'))
        .filter((spec) => BANNED.some((b) => spec === b || spec.startsWith(`${b}/`)))
        .map((spec) => `${relative(ROOT, f)} → ${spec}`),
    )
    expect(offenders).toEqual([])
  })

  it('the scanner catches a planted violation in every import form (red on a plant)', () => {
    const planted = [
      "import * as Picker from 'expo-image-picker'",
      "import { getDocumentAsync as pick } from 'expo-document-picker'",
      "const m = await import('expo-media-library')",
      "const p = require('expo-image-picker')",
      "export { launchCameraAsync } from 'expo-image-picker'",
      "import type { ImagePickerAsset } from 'expo-image-picker'",
    ]
    for (const line of planted) {
      expect(importsOf(line).some((s) => BANNED.includes(s as (typeof BANNED)[number])), line).toBe(true)
    }
  })
})
