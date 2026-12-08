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
})
