// Story 6.39c — the routes of ONE trustee's decision about a lapsed membership (`2026-12-25-644` F3 A). All behind `claim.decide_lapse_exception` at the PARIWAR
// (`trustee_panel` only); the handlers and the domain ask for the OFFICE as well. The number and the decision each need a fresh step-up of their own.

import {
  LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT,
  LAPSE_EXCEPTION_STEP_UP_CONTEXT,
  LapseClaimantNumberResponse,
  LapseExceptionCaseResponse,
  LapseExceptionListQuery,
  LapseExceptionListResponse,
  LapseExceptionRequest,
  LapseExceptionResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { LAPSE_EXCEPTION_KEY, createLapseExceptionHandlers } from './claims.lapse-exception.handlers.js';

const TAG = 'lapse-exception';
const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();

export function registerLapseExceptionRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createLapseExceptionHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const canDecide = requirePermissionHook(deps, LAPSE_EXCEPTION_KEY, { dimension: 'pariwar' });
  const decisionStepUp = requireStepUp(deps, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
  const contactStepUp = requireStepUp(deps, LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT);
  // Bound to a name: the human-actor gate reads identifiers, ⛔ member expressions.
  const precheckNumber = h.precheckNumber;

  // ⛔ The paths are written out: the human-actor gate reads plain string literals only.
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/lapse-exceptions',
    { schema: { params: PariwarParam, querystring: LapseExceptionListQuery, response: { 200: LapseExceptionListResponse }, tags: [TAG] }, preHandler: [adminSession, scope, canDecide] },
    h.getList,
  );
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/lapse-exception',
    { schema: { params: ClaimParam, response: { 200: LapseExceptionCaseResponse }, tags: [TAG] }, preHandler: [adminSession, scope, canDecide] },
    h.getCase,
  );
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/lapse-exception/number',
    { schema: { params: ClaimParam, response: { 200: LapseClaimantNumberResponse }, tags: [TAG] }, preHandler: [adminSession, scope, canDecide, precheckNumber, contactStepUp] },
    h.readNumber,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/lapse-exception',
    {
      schema: { params: ClaimParam, body: LapseExceptionRequest, response: { 200: LapseExceptionResponse, 201: LapseExceptionResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, canDecide, decisionStepUp],
    },
    h.postDecision,
  );
}
