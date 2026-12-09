// Story 13.3c (Task 3.3; I8) — NOBODY but the worker reads what a visit plan holds: no officer, analytics, export or job reads
// `field_worker_visit_plans` or the `field_worker_visit.*` events. A SOURCE scan over every `apps/*/src` and `packages/*/src` (code only —
// comments stripped), allowed ONLY in the visit plan's own files: the worker's routes (`field-worker-self/visits.ts`, `index.ts`), the
// domain's `visit-plan-*` family, the table's schema, its RLS policy module, the schema / policy barrels that re-export them, and the
// events registry (which binds each type to its schema). A new reader is a disclosure about the WORKER (§0 edge 2 — the Panel's, KD2):
// this test goes red and it must be ruled first. (The Auditor's audit-log report reads audit ROWS generically — the act, the locator,
// the time — never this table or these events; recorded in `2026-12-08-566`.)

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..')

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist') return []
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(p) && !/\.d\.ts$/.test(p) ? [p] : []
  })
}

function srcRoots(): string[] {
  const out: string[] = []
  for (const group of ['apps', 'packages']) {
    for (const pkg of readdirSync(join(ROOT, group))) {
      const src = join(ROOT, group, pkg, 'src')
      try {
        if (statSync(src).isDirectory()) out.push(src)
      } catch {
        // a package without `src`
      }
    }
  }
  return out
}

/** Block and line comments out (a `//` after `:` is a URL, kept). Enough for identifier matching; the file headers cite the table in prose. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

/** The table (SQL or the drizzle name) or the event prefix. */
const READER = /\bfield_worker_visit_plans\b|\bfieldWorkerVisitPlans\b|field_worker_visit\.|['"`]field_worker_visit\b/

const ALLOWED = new Set([
  'apps/api/src/modules/field-worker-self/visits.ts',
  'apps/api/src/modules/field-worker-self/index.ts',
  'packages/domain/src/field-worker/visit-plan-events.ts',
  'packages/domain/src/field-worker/visit-plan-state.ts',
  'packages/domain/src/field-worker/visit-plan-commands.ts',
  'packages/domain/src/field-worker/visit-plan-project.ts',
  'packages/domain/src/field-worker/visit-plan-read.ts',
  'packages/domain/src/field-worker/visit-plan-cursor.ts',
  'packages/domain/src/schema/field_worker_visit_plans.ts',
  'packages/domain/src/schema/index.ts',
  'packages/domain/src/policies/field-worker-visit-plans-rls.ts',
  'packages/domain/src/policies/index.ts',
  'packages/events/src/registry.ts',
])

describe('I8 — no reader of the visit plan but the worker’s own routes (Story 13.3c)', () => {
  const files = srcRoots().flatMap(walk)
  const hits = files.filter((f) => READER.test(stripComments(readFileSync(f, 'utf8')))).map((f) => relative(ROOT, f).split('\\').join('/'))

  it('the scan reaches the apps and packages and SEES the allowed files (non-vacuity)', () => {
    expect(files.length).toBeGreaterThan(500)
    for (const f of ['apps/api/src/modules/field-worker-self/visits.ts', 'packages/domain/src/field-worker/visit-plan-read.ts', 'packages/events/src/registry.ts']) {
      expect(hits, f).toContain(f)
    }
  })

  it('every file that names the table or the event prefix in CODE is one of the visit plan’s own', () => {
    expect(hits.filter((h) => !ALLOWED.has(h))).toEqual([])
  })

  it('the scan has teeth', () => {
    expect(READER.test("await db.select().from(fieldWorkerVisitPlans)")).toBe(true)
    expect(READER.test("SELECT * FROM field_worker_visit_plans")).toBe(true)
    expect(READER.test("WHERE event_type LIKE 'field_worker_visit.%'")).toBe(true)
    expect(READER.test("'field_worker.posted'")).toBe(false)
  })
})
