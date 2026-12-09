// Story 13.3c (Tasks 5.2, 6.2, 6.3; AC8, AC9; I9; TR7, TR8, TR10, TR24) — what jsdom cannot see, pinned by SOURCE:
//   · the NEW route literals (`tsc` with typed routes accepts any two-segment absolute path — a typo'd group route would typecheck), each
//     target file exists, and ⛔ '/' anywhere (it resolves to another group's index — TR10);
//   · the visits query is `gcTime: 0` + `retry: false` (I9 — never the plaintext persister) and the form's mutation spreads the CONSTANT
//     never-queued options; ⛔ a FlatList (TR7); ⛔ `usePreventRemove` (TR8) — the `beforeRemove` listener reads a ref and holds BACK
//     actions only; the lock is cleared BEFORE the post-2xx go back; ⛔ a plain invalidate of the home's `me` (TR24);
//   · each visit's details are ONE `accessible` unit (the jsdom tamagui mock drops `accessible`; the device pass proves the focus), and
//     every write control carries an explicit `accessibilityState` (TR12).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const APP = join(__dirname, '../../app')
const read = (p: string) => readFileSync(join(APP, p), 'utf8')
const home = read('(field-worker)/field-worker/index.tsx')
const visits = read('(field-worker)/field-worker/visits.tsx')
const form = read('(field-worker)/field-worker/visit.tsx')

describe('the visit plan routes (Story 13.3c)', () => {
  it('the home pushes the visits screen; the visits screen pushes the form; each target file exists', () => {
    expect(home).toContain("router.push('/(field-worker)/field-worker/visits')")
    expect(existsSync(join(APP, '(field-worker)/field-worker/visits.tsx'))).toBe(true)
    expect(visits).toContain("pathname: '/(field-worker)/field-worker/visit',")
    expect(existsSync(join(APP, '(field-worker)/field-worker/visit.tsx'))).toBe(true)
  })

  it('back goes back, or replaces BY PATH (the visits screen → the home; the form → the visits screen) — ⛔ "/"', () => {
    expect(visits).toContain('router.back()')
    expect(visits).toContain("router.replace('/(field-worker)/field-worker')")
    expect(form).toContain('router.back()')
    expect(form).toContain("const VISITS_PATH = '/(field-worker)/field-worker/visits'")
    expect(form).toContain('router.replace(VISITS_PATH)')
    for (const src of [home, visits, form]) expect(src).not.toMatch(/router\.(replace|push)\('\/'\)/)
  })
})

describe('the cache and the write (I9; TR7, TR8, TR24)', () => {
  it('the visits query is keyed per view and is gcTime 0 + retry false; ⛔ a FlatList import', () => {
    expect(visits).toMatch(/useInfiniteQuery\(\{\s*queryKey: fieldWorkerVisitsQueryKey\(fieldWorkerId \?\? 'none', view\),[\s\S]*?retry: false,\s*gcTime: 0,/)
    for (const src of [visits, form, home]) expect(src).not.toMatch(/import[^\n]*\bFlatList\b/)
  })

  it('the form’s mutation spreads the CONSTANT never-queued options and is sent with mutateAsync behind a flight ref', () => {
    expect(form).toMatch(/useMutation\(\{\s*\.\.\.FIELD_WORKER_VISIT_MUTATION_OPTIONS,/)
    expect(form).toContain('await send.mutateAsync(')
    expect(form).toMatch(/if \(effective === null \|\| !canSend \|\| flight\.current\) return\s*flight\.current = true/)
    expect(form).not.toMatch(/send\.mutate\(/)
  })

  it('Back is held by a `beforeRemove` listener on a REF, for BACK actions only — ⛔ usePreventRemove; the lock ref is cleared before the post-2xx go back', () => {
    expect(form).not.toMatch(/usePreventRemove\(/) // the header names it as a NEVER — the CALL and the import are pinned
    expect(form).not.toMatch(/import[^\n]*\busePreventRemove\b/)
    expect(form).toContain("const BACK_ACTIONS = new Set(['GO_BACK', 'POP', 'POP_TO', 'POP_TO_TOP'])")
    expect(form).toMatch(/addListener\('beforeRemove', \(e\) => \{\s*if \(lockedRef\.current && BACK_ACTIONS\.has\(e\.data\.action\.type\)\) e\.preventDefault\(\)/)
    const success = form.slice(form.indexOf('// A 2xx releases the key.'), form.indexOf('/** After a busy answer'))
    expect(success.indexOf('lockedRef.current = false')).toBeGreaterThan(-1)
    expect(success.indexOf('lockedRef.current = false')).toBeLessThan(success.indexOf('goBack()'))
  })

  it('TR24 — the home’s `me` is UPDATED (setQueryData); EVERY call in the form that can refetch or reset a query names the visits prefix', () => {
    expect(form).toMatch(/queryClient\.setQueryData<CachedHome>\(fieldWorkerHomeQueryKey\(fieldWorkerId\)/)
    // Code review 2026-12-09 (P4) — the old pin matched ONE spelling (`invalidateQueries({ queryKey: fieldWorkerHomeQueryKey`) and missed
    // a literal key array, a bare `invalidateQueries()` and `refetchQueries`. ⭐ Every such call must be exactly the visits-prefix form.
    // Round 2 — ⛔ the receiver is not part of the pattern (an alias, `useQueryClient().` and `removeQueries` / `cancelQueries` / `clear()`
    // all passed the first form of this pin).
    const heads = form.match(/\b(?:invalidateQueries|refetchQueries|resetQueries|removeQueries|cancelQueries)\(/g) ?? []
    const prefixed = form.match(/\bqueryClient\.(?:invalidateQueries|refetchQueries|resetQueries)\(\{ queryKey: fieldWorkerVisitsPrefix\(fieldWorkerId\) \}\)/g) ?? []
    expect(heads.length).toBe(2) // after a 2xx, and after a refusal that proves the list stale
    expect(prefixed.length).toBe(heads.length)
    expect(form).not.toMatch(/\buseQueryClient\(\)\./)
    expect(form).not.toMatch(/\.(?:refetch|reset|clear)\(/)
  })
})

describe('accessibility (AC8; TR12)', () => {
  it('each visit’s details are ONE `accessible` unit with the row label; the acts carry an explicit accessibilityState', () => {
    const row = visits.slice(visits.indexOf('{g.items.map((v) => ('), visits.indexOf('{moreFailed ?'))
    expect(row).toMatch(/accessible\s+accessibilityRole="text"\s+accessibilityLabel=\{visitRowLabel\(v, t\)\}/)
    expect((row.match(/\baccessible\b/g) ?? []).length).toBe(1)
    const act = visits.slice(visits.indexOf('const actButton'), visits.indexOf('return (\n    <ScrollView'))
    expect(act).toContain('accessibilityState={{ disabled: needsNetwork }}')
    expect(act).toContain('minH={FIELD_TOUCH_TARGET}')
  })

  it('the form NAMES the visit as ONE `accessible` unit (checklist 13 (a)) — the jsdom mock drops `accessible`, so only the source can pin it', () => {
    const at = form.indexOf('testID="field-worker-visit-which"')
    const unit = form.slice(form.lastIndexOf('<YStack', at), at)
    expect(unit).toMatch(/<YStack\s+accessible\s+accessibilityRole="text"\s+accessibilityLabel=\{/)
    expect((unit.match(/\baccessible\b/g) ?? []).length).toBe(1)
  })

  it('each of the home’s next visits is ONE `accessible` line', () => {
    const block = home.slice(home.indexOf('testID="field-worker-visits"'), home.indexOf('testID="field-worker-open-visits"'))
    expect(block).toMatch(/<YStack key=\{v\.visitId\} accessible accessibilityLabel=\{line\}/)
    expect((block.match(/\baccessible\b/g) ?? []).length).toBe(1)
  })

  it('the form’s controls: every button has an explicit accessibilityState where it can be disabled; the inputs and choices are at FIELD_TOUCH_TARGET', () => {
    expect(form).toContain('accessibilityState={{ disabled: !canSend }}')
    expect(form).toContain('accessibilityState={{ checked: kind === k, disabled: frozen }}')
    expect(form).toContain('accessibilityState={{ disabled: locked }}')
    expect((form.match(/minH=\{FIELD_TOUCH_TARGET\}/g) ?? []).length).toBeGreaterThanOrEqual(7)
  })
})
