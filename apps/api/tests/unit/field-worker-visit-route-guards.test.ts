// Story 13.3c, code review 2026-12-09 (P7; checklist family 3) — the `field_worker.self_plan` permission hook is in the chain of EVERY
// `/me/visits` route, and it asks the worker's OWN `self` scope.
//
// ⚠ THIS IS A SOURCE PIN, NOT A RUNTIME DENIAL TEST — and honestly so. A runtime 403 `authz.forbidden` is not constructible with data:
// the session guard admits a worker only through ONE `self` grant of role `field_worker` whose scope value is the worker's id
// (`field-worker-session-guard.ts`), and that role holds `self_plan` (pinned by `packages/domain/tests/rbac/roles.test.ts`). Taking the
// grant away is a 401 from the GUARD (13.3a's refusal, tested there); no row can SUBTRACT a permission from the role. What is left to
// pin is the chain itself, and it bites on the mutant that matters: a route registered without the hook, or the hook asking another
// key or another scope.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const FILE = join(dirname(fileURLToPath(import.meta.url)), '../../src/modules/field-worker-self/visits.ts')

/** Code only: block comments and whole-line `//` comments stripped (the header cites every name in prose). */
const code = readFileSync(FILE, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .filter((l) => !/^\s*\/\//.test(l))
  .join('\n')

describe('the /me/visits routes carry the self_plan hook (family 3)', () => {
  it('the hook asks `field_worker.self_plan` of the worker’s OWN self scope (the guard’s worker id)', () => {
    expect(code).toContain("export const FIELD_WORKER_SELF_PLAN_KEY = 'field_worker.self_plan'")
    expect(code).toMatch(/const selfTarget = \{ dimension: 'self' as const, resolveValue: \(req: FastifyRequest\) => req\.fieldWorker!\.fieldWorkerId \}/)
    expect((code.match(/requirePermissionHook\(/g) ?? []).length).toBe(1)
    expect(code).toContain('const permission = requirePermissionHook(deps, FIELD_WORKER_SELF_PLAN_KEY, selfTarget)')
  })

  it('every route (1 read + 4 writes) runs the session guard, THEN the hook — from its own array — and no route has any other preHandler', () => {
    expect(code).toContain('const guards = () => [session, permission]')
    // Rounds 2–3 — every registration verb on ANY receiver: `r.get(`, `app.post(`, an alias (`rr.put(`), and a chain
    // (`app.withTypeProvider<…>().get(`). The first form counted only `r.` and `app.`, and a line beside it could never fail alone.
    const VERBS = '(?:get|post|put|patch|delete|head|options|all|route)'
    const routes = code.match(new RegExp(`(?:\\b[A-Za-z_$][\\w$]*|\\))\\s*\\.${VERBS}\\(`, 'g')) ?? []
    expect(routes.length).toBe(5)
    expect((code.match(/preHandler: guards\(\)/g) ?? []).length).toBe(routes.length)
    expect((code.match(/\bpreHandler:/g) ?? []).length).toBe(routes.length) // ⛔ a route with a different, hook-less preHandler
  })
})
