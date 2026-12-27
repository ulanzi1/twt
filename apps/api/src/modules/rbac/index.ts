// RBAC HTTP adapter (Story 1.9, AC-6, Task 3.3) — THE SECOND GUARD, after RLS.
//
// Mounts Story 1.8's framework-agnostic `requirePermission(key, scope,
// resourceLocator)` as a Fastify pre-handler. The actor's grants are loaded from
// `role_grants` scoped by the active `pariwar_id` (RLS returns only this Pariwar's
// rows), then the pure domain check decides allow/deny. On deny it yields the
// structured 403 (`AuthorizationDeniedError → ErrorResponse`) and fires the
// `onAuthorizationDenied` seam into the injectable audit sink (AC-9).
//
// Discharges D3-1.8 (the HTTP-middleware adapter for the framework-agnostic guard).

import { AuthorizationDeniedError, geoTree, rbac } from '@twt/domain';
import type { FastifyRequest, preHandlerHookHandler } from 'fastify';
import type pg from 'pg';

import { ADMIN_GLOBAL_NAMESPACE, type AppDeps } from '../../context.js';
import type { ScopeTx } from '../../types.js';

interface RoleGrantRow {
  /** `role_grants.id` — carried onto `EffectiveGrant.grantId` so an authorization snapshot can name the row (Story 13.1 QE18 (e)). */
  id: string;
  pariwar_id: string;
  role: string;
  scope_dimension: rbac.ScopeDimension;
  scope_value: string | null;
}

/**
 * Load the actor's effective grants in the active scope. Runs raw parameterized
 * SQL on the SCOPED client (RLS is set via `setPariwarScope`, so this returns only
 * the active Pariwar's grants) — keeps drizzle-orm out of apps/api. The W9-CR1.6
 * in-context guard: refuses to query unless the scope tx confirms scope is set.
 */
export async function loadActorGrants(
  scopeTx: ScopeTx,
  actorId: string,
): Promise<rbac.EffectiveGrant[]> {
  if (!scopeTx.scopeSet) {
    throw new Error('[rbac] refused to load grants: pariwar scope not set (W9-CR1.6 guard)');
  }
  const res = await scopeTx.client.query<RoleGrantRow>(
    `SELECT id, pariwar_id, role, scope_dimension, scope_value
       FROM role_grants
      WHERE user_id = $1`,
    [actorId],
  );
  return res.rows.map((r) => ({
    pariwarId: r.pariwar_id,
    role: r.role,
    scopeDimension: r.scope_dimension,
    scopeValue: r.scope_value,
    grantId: r.id,
  }));
}

/**
 * Story 1.18 — the geo-tree resolver for THIS request, or `undefined`.
 *
 * `scopeResolutionHook` loads the active Pariwar's in-force tree ONCE and parks it on
 * `request.geoTree`. This turns it into the `GeoTreeResolver` the domain guard accepts. Returning
 * `undefined` (not a resolver that always denies) is deliberate: `resolveContext` then falls back to
 * `denyDeeperGeoResolver`, so the no-tree path is byte-identically today's behaviour rather than a
 * new object that merely behaves like it.
 *
 * ⛔ PURE + SYNCHRONOUS by construction. It reads an already-loaded document and awaits nothing —
 * `rbac.hasPermission` is a pure synchronous predicate (ADR-0008 Decision 8) and cannot tolerate I/O.
 * ⛔ Do NOT call `geoTree.loadGeoTree` from here. That is the scope-resolution middleware's job, once
 * per request; doing it per check would put a query inside a predicate.
 */
export function geoTreeResolverForRequest(
  request: FastifyRequest,
): rbac.GeoTreeResolver | undefined {
  const tree = request.geoTree;
  if (!tree) return undefined;
  return geoTree.createGeoTreeResolver(tree);
}

/** Shared `authz.denied` audit-emission shape — the standard denial callback every permission gate in this module fires on deny. */
export function auditAuthorizationDenied(
  deps: AppDeps,
  request: FastifyRequest,
  actorId: string,
  pariwarId: string | null,
): (denial: rbac.AuthorizationDenial) => void {
  return (denial) => {
    deps.auditSink.emit({
      type: 'authz.denied',
      actorId,
      pariwarId,
      traceId: request.requestContext.traceId,
      context: {
        permissionKey: denial.permissionKey,
        requiredScope: denial.requiredScope,
        targetLocator: denial.targetLocator,
      },
      at: deps.clock(),
    });
  };
}

export interface RequirePermissionOptions {
  /** The scope dimension the action is required at. Default: `pariwar`. */
  dimension?: rbac.ScopeDimension;
  /**
   * Story 6.17 — resolve the scope DIMENSION per request, when it is a property of the RESOURCE
   * rather than of the route. Takes precedence over `dimension` when supplied.
   *
   * ⚠ WHY THIS EXISTS, stated so it is not mistaken for redundancy: `dimension` is read ONCE, at
   * hook-CONSTRUCTION time (below), unlike `resolveValue`, which correctly re-runs per request
   * inside the returned closure. That is fine for every gate whose dimension is fixed by the route
   * — which was every gate until Story 6.17. Ground-inspection assignments, though, vary
   * block-tagged vs. legacy district-only **row by row under one route registration**
   * (Decision `2026-08-13-104`, D2), so a hook built once at startup can never flip to `'district'`
   * for a legacy row. Rather than special-case that route with an inline factory call, the dimension
   * simply joins the value in being resolved INSIDE the closure.
   *
   * ⛔ SYNCHRONOUS, like `resolveValue`, and for the same reason: `rbac.hasPermission` is a pure
   * predicate (ADR-0008 Decision 8). Resolve from data an earlier preHandler already stashed on the
   * request; ⛔ never query here.
   */
  resolveDimension?: (request: FastifyRequest) => rbac.ScopeDimension;
  /**
   * Resolve the concrete target node from the request. Default: the active
   * `pariwarId` (a pariwar-wide action). Geo/self actions pass a custom resolver.
   */
  resolveValue?: (request: FastifyRequest) => string | null;
}

/**
 * Build a Fastify pre-handler enforcing `key`. MUST run AFTER scope-resolution
 * (which sets `request.scopeTx` + `request.scopeGrants`). On deny the domain guard
 * throws `AuthorizationDeniedError` → the error-mapping middleware renders the 403.
 */
export function requirePermissionHook(
  deps: AppDeps,
  key: string,
  opts: RequirePermissionOptions = {},
): preHandlerHookHandler {
  return async function preHandler(request: FastifyRequest): Promise<void> {
    const { params, scopeTx, actorId } = await permissionAskOf(request, key, opts);

    // ⭐ Story 13.1 (QE18 (c)) — the guard RETURNS the verified authorization; it is stored per KEY on a FRESH per-request
    // object (⛔ `decorateRequest('authorizations', {})` — Fastify 5 rejects a reference default, and it would be shared by
    // every request). A handler that records who authorized an act passes THIS object on and ⛔ never recomputes it from
    // `request.scopeGrants` (TR13).
    const authorization = rbac.requirePermission(params, {
      onAuthorizationDenied: auditAuthorizationDenied(deps, request, actorId, scopeTx.pariwarId),
      // ⭐ SITE 1 (Story 1.18, AC3) — the primary injection point. `undefined` when this Pariwar
      // has published no tree, which `resolveContext` turns back into `denyDeeperGeoResolver`.
      resolver: geoTreeResolverForRequest(request),
    });
    (request.authorizations ??= {})[key] = authorization;
  };
}

/**
 * What `requirePermissionHook` asks of the guard for THIS request, resolved in ONE place so the hook and `holdsPermission` can never
 * disagree about the question (review R2C-2). Both the dimension and the value are resolved INSIDE the per-request closure
 * (Story 6.17): without `resolveDimension` the construction-time `dimension` is used (review R3-24: several callers now pass one - the
 * claims queues, the field-worker lists and the appeals list - so this no longer names them).
 */
async function permissionAskOf(
  request: FastifyRequest,
  key: string,
  opts: RequirePermissionOptions,
): Promise<{ params: rbac.RequirePermissionParams; scopeTx: ScopeTx; actorId: string }> {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) {
    // Programming error — a permission-gated route was registered without the
    // session + scope-resolution pre-handlers ahead of it. Fail loud (500).
    throw new Error('[rbac] requirePermission ran without session + scope-resolution');
  }
  const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
  const dimension = opts.resolveDimension ? opts.resolveDimension(request) : (opts.dimension ?? 'pariwar');
  const value = opts.resolveValue ? opts.resolveValue(request) : scopeTx.pariwarId;
  return { params: { actorId, grants, key, resource: { dimension, value, pariwarId: scopeTx.pariwarId } }, scopeTx, actorId };
}

/**
 * Story 13.1f (review R2C-2) — PURE: does the actor HOLD `key` for this request - the SAME question `requirePermissionHook` asks (one
 * `permissionAskOf`), answered with `rbac.hasPermission`. ⛔ It fires NO denial seam, writes no audit line and throws nothing on a "no": it
 * exists so a caller choosing BETWEEN two keys (the appeal hearer dispatcher, with no hearer) can pick the one to enforce without a
 * denial for the key it did not need landing in the security stream. An infrastructure error (grants not loadable) is NOT a "no": it
 * propagates.
 */
export function holdsPermission(key: string, opts: RequirePermissionOptions = {}): (request: FastifyRequest) => Promise<boolean> {
  return async function holds(request: FastifyRequest): Promise<boolean> {
    const { params } = await permissionAskOf(request, key, opts);
    return rbac.hasPermission(params.grants, params.key, params.resource, { resolver: geoTreeResolverForRequest(request) });
  };
}

/**
 * Story 6.22f — a pre-handler for a read that EITHER of several keys admits: it enforces ONE of them through `requirePermissionHook` itself —
 * the first the caller holds, else the FIRST listed (its fail-closed check and audited denial). ⛔ A denial line for a key the caller did not
 * need; ⛔ a path that passes without an enforced key. Same ordering rule: AFTER the session + scope resolution.
 * ⭐ Story 6.16a (DL2, F10) — a key may carry its OWN scope options (`{ key, opts }`): the appeal reads ask for the review key at the claim's district and for the
 * vote and final keys at the Pariwar. A bare key takes the call's shared `opts`, as before.
 * ⚠ The claim-adjudication-human-actor gate counts this factory as a permission hook BECAUSE every path here ends in one — keep it so.
 */
export type PermissionAlternative = string | { readonly key: string; readonly opts: RequirePermissionOptions };

export function requireAnyPermissionHook(
  deps: AppDeps,
  keys: readonly [PermissionAlternative, ...PermissionAlternative[]],
  opts: RequirePermissionOptions = {},
): preHandlerHookHandler {
  const gates = keys.map((alternative) => {
    const own = typeof alternative === 'string' ? { key: alternative, opts } : alternative;
    return { holds: holdsPermission(own.key, own.opts), enforce: requirePermissionHook(deps, own.key, own.opts) };
  });
  return async function preHandler(request: FastifyRequest, reply: unknown): Promise<void> {
    let chosen = gates[0]!;
    for (const gate of gates) {
      if (await gate.holds(request)) {
        chosen = gate;
        break;
      }
    }
    await (chosen.enforce as unknown as (req: FastifyRequest, rep: unknown) => Promise<void>)(request, reply);
  };
}

// ── GLOBAL-scope gate (Story 1.15, AC-1a) — discharges D4-1.11a ────────────────
//
// `requirePermissionHook` above needs `request.scopeTx` (set from `/:pariwarId/`),
// so it hard-throws 500 on a GLOBAL route (no path param → no scope tx). That was
// the documented D4-1.11a landmine forcing the audit-log surface (and now the
// provisioning surface) to gate on `requireAdminSession` only. This is the missing
// primitive: a global-scope pre-handler that loads the actor's grants WITHOUT a
// scope tx and checks them at `global` scope.

/**
 * Load ALL of the actor's grants across every tenant — the union a GLOBAL-scope
 * check needs. A global route has no active `pariwar_id`, so there is no scope tx
 * to gate on (`loadActorGrants`'s W9-CR1.6 guard would throw). We instead query the
 * BYPASSRLS `servicePool` directly: with no `app.pariwar_id` set, RLS does not
 * filter, so this returns the actor's grant rows across ALL Pariwars. Same SQL +
 * same row→`EffectiveGrant` mapping as `loadActorGrants`.
 */
export async function loadGlobalActorGrants(
  pool: pg.Pool,
  actorId: string,
): Promise<rbac.EffectiveGrant[]> {
  const res = await pool.query<RoleGrantRow>(
    `SELECT id, pariwar_id, role, scope_dimension, scope_value
       FROM role_grants
      WHERE user_id = $1`,
    [actorId],
  );
  return res.rows.map((r) => ({
    pariwarId: r.pariwar_id,
    role: r.role,
    scopeDimension: r.scope_dimension,
    scopeValue: r.scope_value,
    grantId: r.id,
  }));
}

/**
 * Build a Fastify pre-handler enforcing `key` at GLOBAL scope — the sibling of
 * `requirePermissionHook` for routes that are NOT under `/p/:pariwarId/`. MUST run
 * AFTER `requireAdminSession` (which sets `request.requestContext.actorId`); a
 * missing actorId is a programming error → fail loud (500), the same contract as
 * `requirePermissionHook`.
 *
 * Loads grants from the BYPASSRLS `servicePool` (all tenants) and checks them
 * against a `global` resource locator. `ADMIN_GLOBAL_NAMESPACE` (the nil-UUID
 * sentinel) stands in for the absent active Pariwar; a `global` grant bypasses the
 * active-Pariwar filter regardless (check.ts L172), and a non-global grant can
 * never match the nil-UUID active scope → fail-closed deny. On deny the domain
 * guard fires the audit seam (`authz.denied`, `pariwarId: null`) then throws
 * `AuthorizationDeniedError` → the error-mapping middleware renders the 403.
 */
export function requireGlobalPermission(deps: AppDeps, key: string): preHandlerHookHandler {
  return async function preHandler(request: FastifyRequest): Promise<void> {
    const actorId = request.requestContext.actorId;
    if (!actorId) {
      // Programming error — registered without `requireAdminSession` ahead of it.
      throw new Error('[rbac] requireGlobalPermission ran without an admin session');
    }
    const grants = await loadGlobalActorGrants(deps.servicePool, actorId);

    // ⛔ SITE 2 (Story 1.18, AC3) — DELIBERATELY NOT WIRED, and this is the stated reason rather
    // than a silent omission. The check runs at `dimension: 'global'`, and `scopeContains` answers
    // a global target at `scope.ts:202/:214` — before the geo branch is reached at all. There is
    // also no scope tx here (this is the no-`:pariwarId` sibling), so no tree could have been
    // loaded. A resolver is not merely unnecessary here; it is unreachable. Wiring one would be
    // decoration that a later reader might mistake for coverage.
    rbac.requirePermission(
      {
        actorId,
        grants,
        key,
        resource: { dimension: 'global', value: null, pariwarId: ADMIN_GLOBAL_NAMESPACE },
      },
      {
        onAuthorizationDenied: auditAuthorizationDenied(deps, request, actorId, null),
      },
    );
  };
}

/**
 * Build a Fastify pre-handler enforcing `key` at GLOBAL scope OR at `pariwar` scope for ANY of the
 * actor's own tenants — for a global route whose DATA does not vary by tenant (e.g. the feature-flag
 * global catalog: the cross-tenant tier resolved with no per-Pariwar override), so a Pariwar Admin
 * viewing it is not a scope violation the way it would be for a genuinely tenant-scoped resource.
 *
 * ⚠ `requireGlobalPermission` alone cannot express this: `dimension: 'global'` is satisfied ONLY by
 * a `global`-scoped grant (super_admin), by the RBAC model's containment rule (a narrower grant never
 * satisfies a broader-dimension check — [[project_rbac_geo_scope_containment]]). This does NOT widen
 * that rule or touch `packages/domain/src/rbac` (freeze row 9) — it composes the existing PURE
 * `rbac.hasPermission` predicate twice at the HTTP-adapter layer: once at `global` (unchanged), and
 * once per grant at THAT GRANT'S OWN `pariwar` scope (a grant only ever legitimately answers for its
 * own tenant — the same containment rule, just evaluated per-tenant instead of at `global`).
 */
/**
 * ⚠ RE-EXAMINATION TRIGGER + THE EXACT GUARANTEE (Review Pass 3).
 *
 * WHAT THIS GATE ACTUALLY CHECKS, stated without euphemism: "does this actor hold `key` in ANY
 * tenant, according to `role_grants`". The pariwar arm derives the TARGET scope from the grant being
 * tested (`value: g.pariwarId, pariwarId: g.pariwarId`), so the containment comparison can never
 * fail on scope — only the KEY can reject a grant. And `loadGlobalActorGrants` is a bare
 * `SELECT … FROM role_grants WHERE user_id = $1`: there is NO tenant-membership check, NO
 * tenant-liveness check, and no `scopeResolutionHook` on the routes that use this (they have no
 * `:pariwarId` to resolve).
 *
 * WHY THAT IS ACCEPTABLE TODAY — and it is a fact about the repo, not an argument:
 * there is currently NO Pariwar deactivation or suspension concept anywhere in the codebase, and NO
 * `role_grants` revocation path at all. So "a stale grant in a dead tenant" is not a reachable state;
 * a grant exists iff someone deliberately created it. The data this gates is Trust-wide, identical for
 * every reader and contains no tenant data, and each WRITE stays strictly `super_admin` via
 * `requireGlobalPermission`. There are TWO consumers:
 *   (a) the feature-flag CROSS-TENANT catalog — pinned to `pariwar_id IS NULL`;
 *   (b) the degraded-mode bridge-switch GET (Story 5.8b; code review 2026-10-28 (second pass)) — the
 *       switch's state plus its last change: a Super Admin's display name (a staff name, snapshot)
 *       and their free-text reason. Staff data, not tenant data, but it is personal data shown to
 *       every holder of `pariwar.declare_degraded_mode` in any Pariwar.
 *
 * ⚠ RE-EXAMINE THIS GATE BEFORE SHIPPING ANY OF THESE:
 *   1. Pariwar deactivation / suspension — a surviving grant in a dead tenant would then silently
 *      retain cross-tenant catalog access.
 *   2. A `role_grants` revocation path, or any flow that leaves grants behind on offboarding.
 *   3. A wider bridge-switch read — more of the history, an actor id, or anything beyond the state,
 *      when, who (display name) and why — or a reason box that could come to hold tenant or member
 *      data: every reader in every Pariwar would see it.
 * In cases 1–2 this gate needs a liveness/membership predicate before the feature ships, not after;
 * in case 3 the read needs its own narrower gate.
 */
export function requireGlobalOrAnyPariwarPermission(deps: AppDeps, key: string): preHandlerHookHandler {
  return async function preHandler(request: FastifyRequest): Promise<void> {
    const actorId = request.requestContext.actorId;
    if (!actorId) {
      throw new Error('[rbac] requireGlobalOrAnyPariwarPermission ran without an admin session');
    }
    const grants = await loadGlobalActorGrants(deps.servicePool, actorId);

    // ⛔ SITE 3 (Story 1.18, AC3) — DELIBERATELY NOT WIRED, reason stated. BOTH arms check at a
    // dimension the resolver never sees: the first at `global` (answered at `scope.ts:202/:214`),
    // the second at `pariwar` (answered at `scope.ts:236`, which returns true for any pariwar grant
    // BEFORE the resolver is consulted). No geo dimension is evaluated here, and like site 2 this
    // gate has no scope tx to have loaded a tree from.
    const holdsGlobally = rbac.hasPermission(grants, key, {
      dimension: 'global',
      value: null,
      pariwarId: ADMIN_GLOBAL_NAMESPACE,
    });
    const holdsInAnyPariwar = grants.some((g) =>
      rbac.hasPermission([g], key, { dimension: 'pariwar', value: g.pariwarId, pariwarId: g.pariwarId }),
    );

    if (holdsGlobally || holdsInAnyPariwar) return;

    const denial: rbac.AuthorizationDenial = {
      actorId,
      permissionKey: key,
      requiredScope: 'global',
      targetLocator: { dimension: 'global', value: null },
    };
    auditAuthorizationDenied(deps, request, actorId, null)(denial);
    throw new AuthorizationDeniedError(denial);
  };
}
