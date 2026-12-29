// Story 13.3b (Task 3.4; AC10, AC11; F24) — the two NEW route literals, pinned by SOURCE: `tsc` with typed routes accepts any two-segment
// absolute path, so a typo'd group route would typecheck. The home pushes '/(field-worker)/field-worker/people' and that screen file
// exists; the people page's back fallback is the home, '/(field-worker)/field-worker' (⛔ '/', which resolves to another group's index).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const APP = join(__dirname, '../../app')
const home = readFileSync(join(APP, '(field-worker)/field-worker/index.tsx'), 'utf8')
const people = readFileSync(join(APP, '(field-worker)/field-worker/people.tsx'), 'utf8')

describe('the people page routes (Story 13.3b)', () => {
  it('the home pushes the people page, and that file exists', () => {
    expect(home).toContain("router.push('/(field-worker)/field-worker/people')")
    expect(existsSync(join(APP, '(field-worker)/field-worker/people.tsx'))).toBe(true)
  })

  it('the people page goes back, or replaces with the HOME — ⛔ "/"', () => {
    expect(people).toContain('router.back()')
    expect(people).toContain("router.replace('/(field-worker)/field-worker')")
    expect(existsSync(join(APP, '(field-worker)/field-worker/index.tsx'))).toBe(true)
    expect(people).not.toMatch(/router\.(replace|push)\('\/'\)/)
  })

  it('the people query is gcTime 0 and retry false (TR9)', () => {
    expect(people).toMatch(/useInfiniteQuery\(\{[\s\S]*?retry: false,[\s\S]*?gcTime: 0,/)
    expect(people).not.toMatch(/import[^\n]*\bFlatList\b/) // ⛔ a FlatList (TR7) — the header comment names it, so the IMPORT is pinned
  })

  // Code review 2026-12-08 (checklist 13 (a)): the home's four COUNT rows are accessibility elements too — a label on a container that is
  // not `accessible` is never announced, and the jsdom mock ignores the prop (`getByLabelText` passes without it), so the source carries it.
  it('each count row is ONE `accessible` unit with its "label: count" label; nothing inside it is a second unit', () => {
    const block = home.slice(home.indexOf('testID="field-worker-counts"'), home.indexOf('testID="field-worker-counts-note"'))
    expect((block.match(/<XStack/g) ?? []).length).toBe(1) // ONE row template (a nested XStack would end the slice early and hide the rest)
    const row = block.slice(block.indexOf('<XStack'), block.indexOf('</XStack>'))
    expect(row).toMatch(/key=\{id\}[\s\S]*?\baccessible\b\s+accessibilityLabel=\{`\$\{t\(key\)\}: \$\{formatCount\(n\)\}`\}/)
    expect((row.match(/\baccessible\b/g) ?? []).length).toBe(1)
  })

  // F-TB1 (BigDev, 2026-12-08): the ROW is the one accessible unit; a step must not become a separate one again (the jsdom tamagui mock
  // drops `accessible`, so this source pin carries it; the device pass proves the focus).
  it('the row is `accessible` with the row label; no step carries `accessible`', () => {
    const row = people.slice(people.indexOf('function PersonRow('), people.indexOf('export default function'))
    expect(row).toMatch(/accessible\s+accessibilityRole="text"\s+accessibilityLabel=\{personRowLabel\(line, t, locale\)\}/)
    expect((row.match(/\baccessible\b/g) ?? []).length).toBe(1)
  })

  // Story 13.6a (F6) — a button INSIDE that one unit cannot be reached with TalkBack: it is the row's sibling, and is itself no part of one.
  it('"Cannot reach this person" is mounted beside the row, ⛔ inside it; no container around the pair, or in it, is `accessible`', () => {
    const row = people.slice(people.indexOf('function PersonRow('), people.indexOf('export default function'))
    expect(row).not.toContain('PersonReach')
    const list = people.slice(people.indexOf('testID="field-worker-people-list"'), people.indexOf('{moreFailed ?'))
    expect(list).toMatch(/<PersonRow [^>]*\/>[\s\S]*<PersonReach /)
    expect(list).not.toMatch(/\baccessible\b/)
    const reach = readFileSync(join(APP, '../components/field-worker/PersonReach.tsx'), 'utf8').replace(/^\/\/.*$/gm, '')
    expect(reach).toContain('accessibilityLabel={`${words}, ${name}`}')
    expect(reach).not.toMatch(/\baccessible\b(?!R|L|S)/)
  })
})
