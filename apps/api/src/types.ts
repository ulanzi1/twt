// Fastify type augmentations + shared request-scoped types.
//
// Decorations:
//   - request.requestContext — the {traceId, actorId?, pariwarId?} mirror of the
//     AsyncLocalStorage store (request-context middleware, Task 1.3 / §3 L3891).
//   - request.scopeTx — the per-request scope-bound transaction (scope-resolution
//     middleware, Task 3): a pg client with `SET LOCAL app.pariwar_id` set inside
//     an open tx + a Drizzle handle bound to it. Present ONLY on `/p/:pariwarId/…`
//     routes that ran scope resolution.
//
// Session data (the @fastify/session `Session` interface) carries the admin auth
// state. The session id rotates on every auth-state change (§2.4) — `regenerate()`
// mints a new id; we bump `authStateVersion` so a stale parallel cookie is detectable.

import type pg from 'pg';

import type { Db, rbac } from '@twt/domain';

export interface RequestContext {
  /** Request correlation id (architecture §3.2) — generated at entry. */
  traceId: string;
  /** The authenticated admin's user id, once a session is established. */
  actorId?: string;
  /** The active Pariwar, once scope resolution ran (URL-path scope, §2.5). */
  pariwarId?: string;
}

/** The scope-bound transaction a `/p/:pariwarId/…` request runs its DB work in. */
export interface ScopeTx {
  /** The checked-out client with an OPEN tx + `SET LOCAL app.pariwar_id`. */
  client: pg.PoolClient;
  /** Drizzle handle bound to `client` (NOT the pool — so RLS scope applies). */
  tx: Db;
  /** The validated active Pariwar id. */
  pariwarId: string;
  /** True once `setPariwarScope` has run on `client` (W9-CR1.6 tx-active guard). */
  scopeSet: boolean;
  /**
   * True once `closeScopeTx` has run (COMMIT or ROLLBACK attempted, client released) — a second close is a no-op. ⚠ Distinct
   * from `scopeSet`: a route may clear `scopeSet` BEFORE closing (the helpline write's `releaseHookTx`) to keep the lifecycle
   * hooks off a tx it closes itself. Optional — a mocked ScopeTx without it reads as "not closed".
   */
  closed?: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    requestContext: RequestContext;
    scopeTx?: ScopeTx;
    /** The actor's effective grants in the active Pariwar (loaded by scope-resolution). */
    scopeGrants?: readonly rbac.EffectiveGrant[];
    /** Story 13.1 (QE18 (c)) — the VERIFIED authorization each `requirePermissionHook` gate produced, keyed by permission
     *  key. Created per request on the first gate (`??= {}`), ⛔ a decorated default. A handler that records who authorized
     *  an act passes `request.authorizations[key]` on unchanged — ⛔ never a recomputation from `scopeGrants` (TR13). */
    authorizations?: Record<string, rbac.VerifiedAuthorization>;
    /** Story 13.3a — the signed-in FIELD WORKER's registration, set ONLY by `requireFieldWorkerSession` from the token checked against
     *  the link and the `self` grant (I3). A worker route reads its target from HERE — ⛔ a path, query or body id. */
    fieldWorker?: { readonly fieldWorkerId: string };
    /** Story 1.18 — the active Pariwar's in-force GEO TREE, loaded ONCE by scope-resolution
     *  alongside `scopeGrants` and consumed SYNCHRONOUSLY by every downstream permission gate.
     *  ⭐ `null` means this Pariwar has published NO tree — a first-class answer, not a degraded
     *  one: the gate then passes NO resolver and `denyDeeperGeoResolver` applies, i.e. deeper geo
     *  containment denies exactly as it did before Story 1.18 existed.
     *  ⛔ `rbac.hasPermission` is a pure synchronous predicate, so this MUST be preloaded — never
     *  fetch a tree inside a permission check, and never make `contains` async (freeze row 9). */
    geoTree?: import('@twt/domain').geoTree.LoadedGeoTree | null;
    /** Story 6.7 — the ground-inspection assignment a row-sourced route resolved (set by the
     *  `resolveGroundInspectionAssignment` preHandler so `requirePermissionHook`'s district
     *  resolveValue can read the assignment's own district; the handler reuses it). */
    groundInspection?: import('@twt/domain').schema.ClaimGroundInspectionRow;
    /** Story 6.10 — the deceased member's server-derived latest posting district, resolved by the
     *  `resolveVerifierConsoleDistrict` preHandler so `requirePermissionHook`'s (synchronous) district
     *  resolveValue reads it (the client NEVER submits the authz district). `null` when the deceased has
     *  no resolvable posting district → the district gate fails closed (the D3a no-district exception). */
    verifierConsoleDistrict?: string | null;

    /** Story 6.18 — the deceased member's server-derived latest posting district, resolved by the
     *  `resolveNomineeNameCheckDistrict` preHandler so `requirePermissionHook`'s (synchronous)
     *  district `resolveValue` can read it (the client NEVER submits the authz district). `null` when
     *  the claim is absent in this Pariwar or the deceased has no resolvable posting district → the
     *  district gate fails closed (403), so the boundary never leaks a claim's existence. */
    nomineeNameCheckDistrict?: string | null;
    /** Story 13.1a (AD4 a) — the FIELD WORKER's CURRENT reporting district, stashed by `loadFieldWorkerGateDistrict` so the per-worker
     *  routes' (synchronous) district `resolveValue` can read it. `null` when the worker is absent in this Pariwar → the district gate
     *  fails closed (403) for everyone, so the boundary never leaks a worker's existence. */
    fieldWorkerGateDistrict?: string | null;
    /** Story 13.1d (AD5, AD6) — the district a MOVE-REQUEST route gates at, stashed by `loadMoveRequestOpenTarget` /
     *  `loadMoveRequestGate`: the end the opener holds (open), the counterpart (accept / refuse), the opener's end (withdraw), the source
     *  (close), or the end the reader holds (one request's detail). `null` for a missing / foreign request or an officer holding neither
     *  end → the district gate fails closed (403) for everyone, so the boundary never says whether a request exists. */
    moveRequestGateDistrict?: string | null;
    /** Story 13.1f (AD9, AD13) — the APPEAL routes' district target (the worker's — frozen while terminated), stashed by
     *  `loadEndingAppealLodgeGate` / `loadEndingAppealGate`. `null` for a missing / foreign worker or appeal → 403 for everyone. */
    endingAppealGateDistrict?: string | null;
    /** Story 13.1f (AD9) — who hears the appeal: the CURRENT ending's hearer (lodge) or the appeal's `heard_by` (decide / withdraw);
     *  `null` when there is none to match (a worker who is not terminated) — the dispatcher then passes on EITHER hear key. */
    endingAppealHeardBy?: 'pariwar_admin' | 'trustee_panel' | null;
    /**
     * Story 6.18 (AC11) — the scope the CORRECTION-QUEUE list route gates this caller at.
     *
     * ⚠ A list has no single district, so the DIMENSION moves with the caller: a district-scoped
     * grant is gated at `district`; a pariwar-ceiling grant at `pariwar`. ⛔ It is NOT the per-claim
     * `nomineeNameCheckDistrict` stash above, which is derived from the CLAIM's deceased member.
     */
    nomineeNameCheckQueueScope?: { dimension: 'district' | 'pariwar'; value: string | null };
    /**
     * Story 3.13 (DL6, DL6a, DL11) — the scope an IDENTITY-CHECK route gates this caller at, for ITS key. The DIMENSION moves
     * with the caller: a pariwar-or-broader grant holding the key is gated at `pariwar`; a district grant at `district` —
     * against the MEMBER's server-derived current posting district (the per-member routes) or the caller's OWN district (the
     * queue). `null` fails closed (an unposted member, for a district caller). ⛔ Any client-supplied district or dimension.
     */
    identityCheckScope?: { dimension: 'district' | 'pariwar'; value: string | null };
    /**
     * Story 6.19c (AC15) — the scope the RE-FILE CONFIRMATION route gates this caller at: a caller holding
     * `claim.confirm_refile` at a pariwar-or-broader grant is gated at `pariwar`; any other at the CLOSED claim's
     * server-derived posting district (`null` fails closed). ⭐ Story 6.22f (H7) — `foundAlive`: the claim a found-alive hold keys on,
     * gated at its district for EVERY caller.
     */
    refileConfirmationScope?: { dimension: 'district' | 'pariwar'; value: string | null; foundAlive: boolean };
    /** Story 6.11 — the deceased member's server-derived latest posting district, resolved by the
     *  `resolveDecisionDistrict` preHandler so `requirePermissionHook`'s (synchronous) district
     *  resolveValue reads it for the `claim.approve` gate (the client NEVER submits the authz
     *  district — the 6.10 pattern). `null` when the deceased has no resolvable posting district →
     *  the district gate fails closed (403). */
    decisionDistrict?: string | null;
  }

  // @fastify/session merges this `Session` interface into the session data object.
  interface Session {
    /** The authenticated admin (set on full login completion). */
    userId?: string;
    /** Absolute session expiry (epoch ms) — the §2.4 7-day hard cap (idle is the cookie). */
    absoluteExpiry?: number;
    /** Bumped on every auth-state change; rotation tripwire. */
    authStateVersion?: number;
    /** First factor passed, awaiting WebAuthn / recovery code (2nd factor). */
    pendingMfaUserId?: string;
    /** Step-up elevated-context expiry (epoch ms). Undefined = not elevated. */
    elevatedUntil?: number;
    /** The action_context the current elevation authorizes. */
    elevatedAction?: string;
    /** In-flight WebAuthn ceremony challenge (base64url). */
    webauthnChallenge?: string;
    /** Which ceremony the pending challenge belongs to. */
    webauthnChallengeKind?: 'registration' | 'authentication';
  }
}
