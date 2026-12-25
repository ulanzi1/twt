import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { evaluateAdjudicationRoute, scanAdjudicationRoutes, scanRouteRegistrations } from './lib.js';

// The known-bad + known-good fixtures are embedded INLINE here (the exact claim-state-invariant /
// claim-canonical-id-invariant precedent — NOT a separate fixture file). They prove the gate's teeth
// before Story 6.11's approve/deny/escalate endpoints exist.

const COVERED = ['verifier-console', 'approve', 'deny', 'escalate'];

/** A CONFORMANT adjudication route (the shape claims.verifier-console.routes.ts ships). */
const GOOD_ROUTE = `
  export function register(app, deps) {
    const r = app.withTypeProvider();
    const adminSession = requireAdminSession(deps);
    const scope = scopeResolutionHook(deps);
    const requireVerify = requirePermissionHook(deps, 'claim.verify', { dimension: 'district', resolveValue });
    r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/verifier-console',
      { schema: {}, preHandler: [adminSession, scope, resolveDistrict, requireVerify] },
      h.getVerifierConsole);
  }
`;

describe('scanAdjudicationRoutes — human-actor invariant gate teeth', () => {
  // ── SELF-GREEN: the real 6.10 shape must pass ──────────────────────────────────

  it('PASSES the conformant [adminSession, scope, requirePermissionHook] chain', () => {
    const { findings, matchedPaths } = scanAdjudicationRoutes('verifier-console.routes.ts', GOOD_ROUTE, COVERED);
    expect(matchedPaths).toHaveLength(1);
    expect(findings).toHaveLength(0);
  });

  // ── KNOWN-BAD fixtures (the teeth) ─────────────────────────────────────────────

  it('FLAGS an adjudication route MISSING the permission hook', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/approve',
          { preHandler: [adminSession, scope] }, h.approve);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /missing the PERMISSION hook/.test(f.detail))).toBe(true);
  });

  it('FLAGS an adjudication route MISSING the admin session guard', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const scope = scopeResolutionHook(deps);
        const requireApprove = requirePermissionHook(deps, 'claim.approve', {});
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/deny',
          { preHandler: [scope, requireApprove] }, h.deny);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /missing the admin SESSION guard/.test(f.detail))).toBe(true);
  });

  it('FLAGS a forbidden non-human actor hook (a system/service principal) on an adjudication route', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        const requireApprove = requirePermissionHook(deps, 'claim.approve', {});
        const systemActor = requireSystemActor(deps);
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/escalate',
          { preHandler: [adminSession, scope, requireApprove, systemActor] }, h.escalate);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /forbidden non-human actor hook/.test(f.detail))).toBe(true);
  });

  it('FLAGS an adjudication route with NO preHandler chain at all', () => {
    const src = `
      export function register(app) {
        const r = app.withTypeProvider();
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/approve', { schema: {} }, h.approve);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /NO preHandler chain/.test(f.detail))).toBe(true);
  });

  it('Story 6.22f — credits `requireAnyPermissionHook` (the either-key factory), and ⛔ a hand-written wrapper under a neutral name', () => {
    const route = (binding: string) => `
      function register(app, deps) {
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        ${binding}
        r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/verifier-console', { preHandler: [adminSession, scope, canRead] }, h.read);
      }`;
    const run = (binding: string) => scanRouteRegistrations('x.ts', route(binding)).registrations.flatMap((reg) => evaluateAdjudicationRoute('x.ts', reg));
    expect(run("const canRead = requireAnyPermissionHook(deps, ['claim.verify', 'claim.close_fraud_flag'], {});")).toEqual([]);
    expect(run('const canRead = async function preHandler(request) {};').map((f) => f.detail).join()).toMatch(/missing the PERMISSION hook/);
  });

  it('resolves the hook category through a directly-called factory in the array (inline requirePermissionHook)', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/verifier-console',
          { preHandler: [adminSession, scope, requirePermissionHook(deps, 'claim.verify', {})] }, h.read);
      }`;
    const { findings } = scanAdjudicationRoutes('verifier-console.routes.ts', src, COVERED);
    expect(findings).toHaveLength(0);
  });

  it('does NOT credit a disguised machine-actor hook merely named `require*` as the permission hook (code review 2026-07-11)', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        const requireWorkerToken = someMachineGuard(deps);
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/approve',
          { preHandler: [adminSession, scope, requireWorkerToken] }, h.approve);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /missing the PERMISSION hook/.test(f.detail))).toBe(true);
  });

  it('FLAGS a spread element in the preHandler array as unresolved rather than silently passing (code review 2026-07-11)', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        const scope = scopeResolutionHook(deps);
        const requireApprove = requirePermissionHook(deps, 'claim.approve', {});
        r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/deny',
          { preHandler: [adminSession, scope, ...maybeHiddenHooks, requireApprove] }, h.deny);
      }`;
    const { findings } = scanAdjudicationRoutes('decision.routes.ts', src, COVERED);
    expect(findings.some((f) => /could not be statically classified/.test(f.detail))).toBe(true);
  });

  // ── Scoping: a NON-covered route in the same file is not an adjudication route ──

  it('IGNORES a non-adjudication route (path not in the coverage set) even if it lacks a permission hook', () => {
    const src = `
      export function register(app, deps) {
        const r = app.withTypeProvider();
        const adminSession = requireAdminSession(deps);
        r.get('/api/v1/p/:pariwarId/admin/health', { preHandler: [adminSession] }, h.health);
      }`;
    const { findings, matchedPaths } = scanAdjudicationRoutes('health.routes.ts', src, COVERED);
    expect(matchedPaths).toHaveLength(0);
    expect(findings).toHaveLength(0);
  });

  it('does NOT match a token inside a comment or unrelated string', () => {
    const src = `
      // this file has no approve/deny/escalate route; requirePermissionHook is mentioned in prose only
      export const NOTE = 'verifier-console is read-only';
      export function register(app) { app.get('/api/v1/p/:pariwarId/admin/other', {}, h.other); }`;
    const { findings, matchedPaths } = scanAdjudicationRoutes('notes.ts', src, COVERED);
    expect(matchedPaths).toHaveLength(0);
    expect(findings).toHaveLength(0);
  });
});

describe('scanRouteRegistrations + evaluateAdjudicationRoute — units', () => {
  it('classifies the three human-actor hooks from local const bindings', () => {
    const { registrations: regs, unresolved } = scanRouteRegistrations('r.ts', GOOD_ROUTE);
    expect(regs).toHaveLength(1);
    expect(unresolved).toHaveLength(0);
    expect(regs[0]!.hooks).toEqual({ session: true, scope: true, permission: true });
    expect(regs[0]!.forbidden).toHaveLength(0);
    expect(evaluateAdjudicationRoute('r.ts', regs[0]!)).toHaveLength(0);
  });

  // ⚠⚠ THE GATE'S OWN BLIND SPOT, now pinned (code review 2026-09-20). A route whose path is not
  // a plain string literal was SILENTLY DROPPED — not scanned, and not reported as unscanned. Since
  // a coverage entry passes as soon as ANY route in its file matches, a file could contain an
  // unguarded WRITE registered through a template literal and the gate would print a cheerful ✓.
  it('⛔ REPORTS a route whose path is not a literal, rather than skipping it', () => {
    const TEMPLATED = [
      "const BASE = '/api/v1/p/:pariwarId/admin';",
      'export function reg(app) {',
      '  const r = app.withTypeProvider();',
      '  r.post(`${BASE}/claims/:claimCaseId/nominee-name-check`, {}, h.post);',
      '}',
    ].join('\n');
    const { registrations, unresolved } = scanRouteRegistrations('r.ts', TEMPLATED);
    expect(registrations).toHaveLength(0);
    expect(unresolved).toHaveLength(1);
    expect(unresolved[0]!.method).toBe('post');
  });
});

// ⭐ Story 6.37c (LD10, T21) — the CALL routes live on the chases' OWN path grammar, so the gate SCANS them; a call route
// moved outside it (`/calls` without `/correction/`, ⛔ `certificate-reminders`) would be UNSCANNED and the gate GREEN
// over a smaller set — the expected-method multiset is what turns that RED (the gate-bites leg, on the REAL files).
describe('Story 6.37c — the call routes are scanned, and a renamed one bites', () => {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const CASES = [
    {
      file: 'apps/api/src/modules/claims/claims.correction-chase.routes.ts',
      substrings: ['/correction/'],
      callPath: '/correction/calls',
      renamed: '/contact-calls',
      want: ['post', 'post', 'post', 'get', 'get', 'post', 'get'],
    },
    {
      file: 'apps/api/src/modules/claims/claims.certificate-reminder.routes.ts',
      substrings: ['certificate-reminders'],
      callPath: '/certificate-reminders/calls',
      renamed: '/certificate-calls',
      want: ['get', 'post', 'post', 'get', 'get', 'post', 'get'],
    },
  ];
  const sorted = (m: readonly string[]): string => [...m].sort().join(',');

  for (const c of CASES) {
    it(`${c.file}: both call routes are matched and conform (the expected multiset holds)`, () => {
      const src = fs.readFileSync(path.join(repoRoot, c.file), 'utf8');
      const { findings, matchedPaths, matchedMethods } = scanAdjudicationRoutes(c.file, src, c.substrings);
      expect(findings).toEqual([]);
      expect(matchedPaths.filter((p) => p.includes(c.callPath))).toHaveLength(2);
      expect(sorted(matchedMethods)).toBe(sorted(c.want));
    });

    it(`${c.file}: a call path RENAMED out of the grammar ⇒ EXACTLY the two call routes drop out (the gate goes RED)`, () => {
      const src = fs.readFileSync(path.join(repoRoot, c.file), 'utf8').split(c.callPath).join(c.renamed);
      const { findings, matchedPaths, matchedMethods } = scanAdjudicationRoutes(c.file, src, c.substrings);
      // Review round 2, P34 — pinned to WHAT dropped (the record's POST + the reveal's GET), ⛔ merely "something
      // differs" (which a source that no longer parsed, or matched nothing, would also satisfy).
      const remaining = [...c.want];
      for (const dropped of ['post', 'get']) {
        const at = remaining.indexOf(dropped);
        expect(at).toBeGreaterThanOrEqual(0); // ⛔ splice(-1, 1) silently drops the LAST element (fix-diff review)
        remaining.splice(at, 1);
      }
      expect(findings).toEqual([]);
      expect(matchedPaths.filter((p) => p.includes(c.callPath) || p.includes(c.renamed))).toEqual([]);
      expect(sorted(matchedMethods)).toBe(sorted(remaining));
      expect(matchedMethods).toHaveLength(c.want.length - 2);
    });
  }
});
