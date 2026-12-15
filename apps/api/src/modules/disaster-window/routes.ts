// Disaster-window admin routes — Story 14.1 (Decision `2026-12-15-594`; AC2, DL5, DL10).
//
// Writes: [adminSession, scope, requirePermissionHook('disaster.declare', pariwar), requireStepUp('disaster_window_declare')]
// — architecture §2.2 lists the disaster-window declaration among step-up actions. ⚠ Admin step-up is ⛔ deliverable in
// production today (roster R4), so ⛔ window can be declared there until R4 is discharged (roster Row 68 (c)).
// The history GET is bounded (`limit`, clamped in the domain); the actor-scoped active GET is bounded by its own cap.

import {
  DisasterWindowActiveListResponse,
  DisasterWindowActiveQuery,
  DisasterWindowEndRequest,
  DisasterWindowListQuery,
  DisasterWindowListResponse,
  DisasterWindowProposeRequest,
  DisasterWindowResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { DISASTER_DECLARE_KEY, createDisasterWindowHandlers } from './handlers.js';

const TAG = 'disaster-window';
/** The step-up action context for every disaster-window write (an open string — `requireStepUp`). */
export const DISASTER_WINDOW_STEP_UP_CONTEXT = 'disaster_window_declare';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const WindowParams = z.object({ pariwarId: z.string().uuid(), windowId: z.string().uuid() }).strict();

export function registerDisasterWindowRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createDisasterWindowHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const declare = requirePermissionHook(deps, DISASTER_DECLARE_KEY, { dimension: 'pariwar' });
  const stepUp = requireStepUp(deps, DISASTER_WINDOW_STEP_UP_CONTEXT);
  const writeChain = [adminSession, scope, declare, stepUp];
  const base = '/api/v1/p/:pariwarId/admin/disaster-windows';

  r.post(
    base,
    {
      schema: { params: PariwarParam, body: DisasterWindowProposeRequest, response: { 200: DisasterWindowResponse }, tags: [TAG] },
      preHandler: writeChain,
    },
    h.propose,
  );
  r.post(
    `${base}/:windowId/confirm`,
    { schema: { params: WindowParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.confirm,
  );
  r.post(
    `${base}/:windowId/withdraw`,
    { schema: { params: WindowParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.withdraw,
  );
  r.post(
    `${base}/:windowId/end`,
    {
      schema: { params: WindowParams, body: DisasterWindowEndRequest, response: { 200: DisasterWindowResponse }, tags: [TAG] },
      preHandler: writeChain,
    },
    h.end,
  );
  r.get(
    base,
    {
      schema: { params: PariwarParam, querystring: DisasterWindowListQuery, response: { 200: DisasterWindowListResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, declare],
    },
    h.list,
  );
  r.get(
    '/api/v1/admin/disaster-windows/active',
    {
      schema: { querystring: DisasterWindowActiveQuery, response: { 200: DisasterWindowActiveListResponse }, tags: [TAG] },
      preHandler: [adminSession],
    },
    h.active,
  );
}
