// The contribution amount's admin routes — Story 7.5 (FR-15); Story 7.20; Story 7.21 (two trustees decide every amount, `2026-12-27-673`).
//
//   · GET  …/admin/pool-fixed-amount                                         → the amount, the schedule, the change that waits
//   · POST …/admin/pool-fixed-amount/proposals/{first,standard,emergency}    → a trustee ENTERS a change; it sets nothing
//   · POST …/admin/pool-fixed-amount/proposals/:proposalId/approve           → a DIFFERENT trustee approves a first or a normal change
//   · POST …/admin/pool-fixed-amount/proposals/:proposalId/approve-emergency → the same for an emergency change
//   · POST …/admin/pool-fixed-amount/proposals/:proposalId/withdraw          → any trustee withdraws one that waits
//   · GET  /api/v1/admin/pool-fixed-amount/missing                           → the line on every console page (⛔ under /p/)
//
// ⛔ There is NO route that sets an amount in one request: `/first`, `/schedule`, `/emergency` and `/eligible-attestors` were removed by 7.21.
//
// ⚠ The key on a route only ADMITS (session + tenant match + key at `dimension: 'pariwar'`, fail-closed, audited). WHO may act is a
// `trustee_panel` grant at the Pariwar, asked by the domain and by migration 0269: a Super Admin holds both keys and is refused.
//
// ── Step-up (D3; `2026-12-29-707` DL4 A) ─────────────────────
// Entering AND approving an EMERGENCY change each need a FRESH ~5-min elevation bound to `pool_fixed_amount_emergency`, AFTER the permission
// hook so an unauthorized actor never reaches step-up. ⛔ Not the other kinds: production cannot deliver the code yet (deferral R4), and a new
// Pariwar must be able to set its amount.

import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  PoolFixedAmountApprovalResponse,
  PoolFixedAmountEmergencyProposalRequest,
  PoolFixedAmountFirstProposalRequest,
  PoolFixedAmountMissingListResponse,
  PoolFixedAmountMissingQuery,
  PoolFixedAmountProposalResponse,
  PoolFixedAmountStandardProposalRequest,
  PoolFixedAmountView,
} from '@twt/contracts';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requireAnyPermissionHook, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { createPoolFixedAmountHandlers, CYCLE_FREEZE_KEY, FIXED_AMOUNT_SET_KEY } from './handlers.js';

const TAG = 'pool-fixed-amount';

/** Enter or approve an emergency change. */
const FIXED_AMOUNT_EMERGENCY_KEY = 'pool.fixed_amount_emergency';
/** The step-up action context of both emergency acts (free-form string — no registry to extend). */
const EMERGENCY_STEP_UP_CONTEXT = 'pool_fixed_amount_emergency';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const ProposalParams = z.object({ pariwarId: z.string().uuid(), proposalId: z.string().uuid() }).strict();
const BASE = '/api/v1/p/:pariwarId/admin/pool-fixed-amount';

export function registerPoolFixedAmountModule(app: FastifyInstance, deps: AppDeps): void {
  const h = createPoolFixedAmountHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  // Both keys at dimension:'pariwar' (EXPLICIT — the target IS the tenant; resolveValue defaults to scopeTx.pariwarId). ⚠ Every route writes
  // its [adminSession, scope, …] chain out in full. ⛔ No CI gate checks these routes (the human-actor gate covers claims only).
  const requireSet = requirePermissionHook(deps, FIXED_AMOUNT_SET_KEY, { dimension: 'pariwar' });
  const requireEmergency = requirePermissionHook(deps, FIXED_AMOUNT_EMERGENCY_KEY, { dimension: 'pariwar' });
  // DL2 A — whoever approves drives may SEE the amount. A reader with either key leaves no denial line.
  const requireRead = requireAnyPermissionHook(deps, [FIXED_AMOUNT_SET_KEY, CYCLE_FREEZE_KEY], { dimension: 'pariwar' });

  r.get(
    BASE,
    {
      schema: { params: PariwarParam, response: { 200: PoolFixedAmountView }, tags: [TAG] },
      preHandler: [adminSession, scope, requireRead],
    },
    h.getView,
  );

  r.post(
    `${BASE}/proposals/first`,
    {
      schema: { params: PariwarParam, body: PoolFixedAmountFirstProposalRequest, response: { 201: PoolFixedAmountProposalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireSet],
    },
    h.enterFirst,
  );
  r.post(
    `${BASE}/proposals/standard`,
    {
      schema: { params: PariwarParam, body: PoolFixedAmountStandardProposalRequest, response: { 201: PoolFixedAmountProposalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireSet],
    },
    h.enterStandard,
  );
  r.post(
    `${BASE}/proposals/emergency`,
    {
      schema: { params: PariwarParam, body: PoolFixedAmountEmergencyProposalRequest, response: { 201: PoolFixedAmountProposalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireEmergency, requireStepUp(deps, EMERGENCY_STEP_UP_CONTEXT)],
    },
    h.enterEmergency,
  );
  r.post(
    `${BASE}/proposals/:proposalId/approve`,
    {
      schema: { params: ProposalParams, response: { 201: PoolFixedAmountApprovalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireSet],
    },
    h.approve,
  );
  r.post(
    `${BASE}/proposals/:proposalId/approve-emergency`,
    {
      schema: { params: ProposalParams, response: { 201: PoolFixedAmountApprovalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireEmergency, requireStepUp(deps, EMERGENCY_STEP_UP_CONTEXT)],
    },
    h.approveEmergency,
  );
  r.post(
    `${BASE}/proposals/:proposalId/withdraw`,
    {
      schema: { params: ProposalParams, response: { 200: PoolFixedAmountProposalResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireSet],
    },
    h.withdraw,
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
