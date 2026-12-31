// Story 11b.8 (Task 4.2; AC4; DL3 — the AI-11a-3 "revisit mechanization at 11b.8") — checklist family 13 (a) and (b) over the
// Epic 11b member-app surfaces, the family's statement page and the way to it (Story 7.25, by name), plus `components/panchayat` (the 11a.6 noticeboard, whose 13 (a)/(b) defects 11b.8 fixes).
//
// What it checks, from SOURCE (a parsed-JSX walk — `./_a11y-walker.ts`, shared with `memorial-a11y-scan.test.ts`):
//   13 (a) — a labelled container is `accessible={true}`, and a labelled text element is never nested in another text run
//            (the walker's T11 / V14 (c) / W10 / X7 rules — they come with it).
//   13 (b) — an element whose `accessibilityRole` OR `role` is `progressbar` / `adjustable` / `slider` supplies
//            `accessibilityValue` OR `aria-valuenow` / `aria-valuetext`.
//
// ⚠ What it does ⛔ NOT check — stated so a green run is not read as more than it is:
//   - 13 (c) (a control has a real handler) and 13 (d) (a reachable state is ANNOUNCED) stay human-checked: (d) cannot be judged
//     from source at all — whether TalkBack / VoiceOver speaks a state is a device question (Row 74 (e)/(g)).
//   - the memorial scan's live-region-literal rule and its memorial-tuned floors are ⛔ applied here (they would flag the 11b
//     dirs' `"polite"` sites on day one; that rule is the memorial announcement plan's, ⛔ a family-13 rule);
//   - ⛔ app-wide: only the flat dirs and the files named below. Known app-wide 13 (a)/(b) sites (the `Spinner` family,
//     `ActiveContributionCard.tsx`, `SelfVerifySurface.tsx`, the `(fee)` screen) are owned elsewhere
//     (Story 11b.8's register, evidence file §7) and an app-wide gate would be red on day one.
//   - the walk is NON-recursive per dir (a new sub-dir is ⛔ scanned until it is listed here).

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { labelledElements, rangeRolesWithoutValue, unannounced } from './_a11y-walker'

const mobileRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** The flat dirs scanned (every `.tsx` directly inside). */
const DIRS = ['components/drive-list', 'components/drive-detail', 'components/contributor-list', 'components/sahyog-vivran', 'components/panchayat']
/** The 11b route files and render sites, BY NAME (their dirs hold non-11b screens). */
const ROUTE_FILES = [
  'app/(tabs)/sahyog.tsx',
  'app/(contribution)/drive/[driveToken].tsx',
  'app/(contribution)/contributors.tsx',
  // The family's statement page (once a second render site of `<PoolContributorList>`), its upload, and the way to it on Home (Story 7.25, AC8).
  'components/nominee-console/NomineeConsole.tsx',
  'components/nominee-console/BankStatementUpload.tsx',
  'components/nominee-console/StatementEntry.tsx',
]

const sources = (): Array<{ file: string; source: string }> => [
  ...DIRS.flatMap((dir) =>
    readdirSync(path.join(mobileRoot, dir))
      .filter((f) => f.endsWith('.tsx'))
      .map((f) => `${dir}/${f}`),
  ),
  ...ROUTE_FILES,
].map((file) => ({ file, source: readFileSync(path.join(mobileRoot, file), 'utf8') }))

describe('Story 11b.8 — family 13 (a)(b) over the Epic 11b member surfaces + the noticeboard', () => {
  it('scans real files and real labels (the scan is not vacuous)', () => {
    const files = sources()
    // 11b: MemberDriveList, MemberDriveDetail, PoolContributorList, ViewContributorsEntry, SahyogVivranEntry; panchayat: 2; routes: 3.
    expect(files.length).toBeGreaterThanOrEqual(10)
    for (const f of ROUTE_FILES) expect(files.some((s) => s.file === f), f).toBe(true)
    const all = files.flatMap((f) => labelledElements(f.source).map((e) => ({ ...e, file: f.file })))
    expect(all.length).toBeGreaterThanOrEqual(8)
    // Labelled containers that say `accessible` exist in each of the three 11b list/detail components — the shape (a) guards.
    for (const name of ['MemberDriveList.tsx', 'MemberDriveDetail.tsx', 'PoolContributorList.tsx']) {
      expect(all.some((e) => e.file.endsWith(name) && e.accessible), `${name} has an accessible labelled container`).toBe(true)
    }
  })

  it('Story 11b.5c — the scan reaches `DriveFamilyMemorial.tsx` and sees its labelled photo (the `Image` — the headings and paragraphs carry no label)', () => {
    const f = sources().find((s) => s.file === 'components/drive-detail/DriveFamilyMemorial.tsx')
    expect(f).toBeDefined()
    const labelled = labelledElements(f!.source)
    expect(labelled.length).toBeGreaterThanOrEqual(1)
    expect(labelled.some((e) => e.accessible)).toBe(true)
  })

  it.each(sources().map((f) => [f.file, f.source] as const))('13 (a) — %s: no labelled plain view without `accessible`', (_file, source) => {
    expect(unannounced(source)).toEqual([])
  })

  it.each(sources().map((f) => [f.file, f.source] as const))('13 (b) — %s: every range role carries a value', (_file, source) => {
    expect(rangeRolesWithoutValue(source).map((h) => `<${h.tag} role=${h.role}> at line ${h.line}`)).toEqual([])
  })

  it('13 (b) is not vacuous: a range role exists in the scanned set and carries a value', () => {
    // The noticeboard's skeleton is the one live `progressbar` in these files (Story 11b.8 DL8); its value is pinned here so a
    // removal of the role does not silently leave the rule with nothing to check.
    const src = readFileSync(path.join(mobileRoot, 'components/panchayat/PanchayatNoticeboard.tsx'), 'utf8')
    expect(src).toMatch(/accessibilityRole="progressbar"/)
    expect(rangeRolesWithoutValue(src)).toEqual([])
  })

  describe('PLANTED — 13 (b) can fail', () => {
    it.each([
      ['a progressbar with no value', `const A = () => <YStack accessible accessibilityLabel="x" accessibilityRole="progressbar" />`],
      ['a slider given by `role`', `const A = () => <View role="slider" aria-label="x" />`],
      ['an adjustable role in an expression', `const A = () => <View accessibilityRole={'adjustable'} />`],
      ['a conditional that can be a progressbar', `const A = () => <View accessibilityRole={busy ? 'progressbar' : 'none'} />`],
    ])('flags %s', (_name, src) => {
      expect(rangeRolesWithoutValue(src)).toHaveLength(1)
    })

    it.each([
      ['a progressbar with accessibilityValue', `const A = () => <View accessibilityRole="progressbar" accessibilityValue={{ text: t('loading') }} />`],
      ['a slider with aria-valuenow', `const A = () => <View role="slider" aria-valuenow={3} />`],
      ['a progressbar with aria-valuetext', `const A = () => <View role="progressbar" aria-valuetext="x" />`],
      ['a non-range role', `const A = () => <View accessibilityRole="list" accessibilityLabel="x" />`],
    ])('passes %s', (_name, src) => {
      expect(rangeRolesWithoutValue(src)).toEqual([])
    })
  })
})
