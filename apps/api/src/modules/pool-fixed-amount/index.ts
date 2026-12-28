// Fixed-amount schedule admin routes — Story 7.5 (Task 4; AC1/AC3/AC4).
//
// FIVE scope-gated admin routes, and one actor-scoped read — the FR-15 fixed-amount schedule surface:
//   · GET  …/admin/pool-fixed-amount                     → the current + SCHEDULED amount (AC1; 10.13 AC4)
//   · GET  …/admin/pool-fixed-amount/eligible-attestors  → the eligible-attestor directory (10.13 AC2)
//   · POST …/admin/pool-fixed-amount/first               → the FIRST amount, in force at once (Story 7.20)
//   · POST …/admin/pool-fixed-amount/schedule            → a STANDARD (90-day-notice) change (AC1)
//   · POST …/admin/pool-fixed-amount/emergency           → an EMERGENCY adjustment override (AC3/AC4)
//   · GET  /api/v1/admin/pool-fixed-amount/missing       → the Pariwars with no amount in force (Story 7.20; ⛔ under /p/)
//
// The route IS the security control: an authenticated HUMAN admin session + the fixed-amount WRITE
// key at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the cycle.freeze / claim.r9_vote
// pariwar-wide precedent; the fixed amount is a Pariwar-wide policy) + tenant match — fail-closed,
// audited. v1 actor = pariwar_admin-as-Trustee-Lite; direct state_trustee gating DEFERRED to the
// rank ordering — scope.ts §RANK-ORDER; no resolver can lift it (see permissions.ts).
//
// ── The emergency route is ADDITIONALLY step-up-gated (D3) ─────────────────────
// The emergency override requires a FRESH ~5-min elevation bound to `pool_fixed_amount_emergency`
// (requireStepUp) — added AFTER the permission hook so an unauthorized actor never reaches step-up
// (the R9-finalize / cycle-freeze-commit precedent). This is the governance posture EQUIVALENT to
// R9 — step-up, recorded trustee attestation, auditability — WITHOUT the R9 voting lifecycle (no
// session/vote/quorum). Do NOT reuse the R9 voting subsystem here.

import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  PoolFixedAmountEligibleAttestorsResponse,
  PoolFixedAmountEmergencyRequest,
  PoolFixedAmountEmergencyResponse,
  PoolFixedAmountFirstRequest,
  PoolFixedAmountMissingListResponse,
  PoolFixedAmountMissingQuery,
  PoolFixedAmountScheduleRequest,
  PoolFixedAmountScheduleResponse,
  PoolFixedAmountView,
} from '@twt/contracts';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { createPoolFixedAmountHandlers, FIXED_AMOUNT_SET_KEY } from './handlers.js';

const TAG = 'pool-fixed-amount';

/** Story 7.5 — the pariwar-dimension emergency-override key. */
const FIXED_AMOUNT_EMERGENCY_KEY = 'pool.fixed_amount_emergency';
/** The step-up action context for the emergency override (free-form string — no registry to extend). */
const EMERGENCY_STEP_UP_CONTEXT = 'pool_fixed_amount_emergency';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();

export function registerPoolFixedAmountModule(app: FastifyInstance, deps: AppDeps): void {
  const h = createPoolFixedAmountHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  // Both keys at dimension:'pariwar' (EXPLICIT — the target IS the tenant; resolveValue defaults to
  // scopeTx.pariwarId, the cycle.freeze pariwar-wide precedent). Each route inlines the
  // [adminSession, scope, require…] human-actor chain explicitly (the human-actor CI gate scans the
  // preHandler array statically — a shared/spread variable is opaque to it; the 6.13/6.14 pattern).
  const requireSet = requirePermissionHook(deps, FIXED_AMOUNT_SET_KEY, { dimension: 'pariwar' });
  const requireEmergency = requirePermissionHook(deps, FIXED_AMOUNT_EMERGENCY_KEY, { dimension: 'pariwar' });

  // AC1 — the current schedule + effective amount.
  r.get(
    '/api/v1/p/:pariwarId/admin/pool-fixed-amount',
    {
      schema: { params: PariwarParam, response: { 200: PoolFixedAmountView }, tags: [TAG] },
      preHandler: [adminSession, scope, requireSet],
    },
    h.getView,
  );

  // ⭐ Story 10.13 (AC2) — the eligible-attestor directory the emergency picker consumes.
  // ⛔ GATED ON THE **EMERGENCY** KEY, NOT THE SET KEY, and that is the entire reason this is a
  // sibling route rather than a field on the view above: enumerating who may attest an emergency
  // override is itself emergency-surface information, and a response field cannot carry a different
  // permission gate from the response it rides on.
  // ⚠ NOT step-up gated — reading the directory is not the privileged ACT; submitting the override is,
  // and that route keeps its step-up. Requiring elevation merely to populate a picker would push
  // trustees to elevate before they have decided to act, which weakens what elevation means.
  // ⚠ The human-actor CI gate scans this preHandler array STATICALLY — the chain is inlined literally
  // here (a shared/spread variable is opaque to it), matching the three routes around it.
  r.get(
    '/api/v1/p/:pariwarId/admin/pool-fixed-amount/eligible-attestors',
    {
      schema: {
        params: PariwarParam,
        response: { 200: PoolFixedAmountEligibleAttestorsResponse },
        tags: [TAG],
      },
      preHandler: [adminSession, scope, requireEmergency],
    },
    h.getEligibleAttestors,
  );

  // Story 7.20 (AC 6, 7) — the FIRST amount, in force at once. The same key as a standard change. ⛔ No step-up: production cannot deliver the
  // code yet (deferral R4), and a new Pariwar must be able to set its amount.
  r.post(
    '/api/v1/p/:pariwarId/admin/pool-fixed-amount/first',
    {
      schema: {
        params: PariwarParam,
        body: PoolFixedAmountFirstRequest,
        response: { 201: PoolFixedAmountScheduleResponse },
        tags: [TAG],
      },
      preHandler: [adminSession, scope, requireSet],
    },
    h.postFirst,
  );

  // AC1 — a STANDARD (90-day-notice) change. The server re-checks the +90d floor (DB-authoritative).
  r.post(
    '/api/v1/p/:pariwarId/admin/pool-fixed-amount/schedule',
    {
      schema: {
        params: PariwarParam,
        body: PoolFixedAmountScheduleRequest,
        response: { 201: PoolFixedAmountScheduleResponse },
        tags: [TAG],
      },
      preHandler: [adminSession, scope, requireSet],
    },
    h.postSchedule,
  );

  // AC3/AC4 — an EMERGENCY override. Same human-actor chain + an ADDITIONAL step-up gate (after the
  // permission hook, so an unauthorized actor never reaches step-up).
  r.post(
    '/api/v1/p/:pariwarId/admin/pool-fixed-amount/emergency',
    {
      schema: {
        params: PariwarParam,
        body: PoolFixedAmountEmergencyRequest,
        response: { 201: PoolFixedAmountEmergencyResponse },
        tags: [TAG],
      },
      preHandler: [adminSession, scope, requireEmergency, requireStepUp(deps, EMERGENCY_STEP_UP_CONTEXT)],
    },
    h.postEmergency,
  );

  // Story 7.20 (AC 10) — the line on every console page. `[adminSession]` only, DELIBERATE: see `getMissing`.
  r.get(
    '/api/v1/admin/pool-fixed-amount/missing',
    {
      schema: { querystring: PoolFixedAmountMissingQuery, response: { 200: PoolFixedAmountMissingListResponse }, tags: [TAG] },
      preHandler: [adminSession],
    },
    h.getMissing,
  );
}
