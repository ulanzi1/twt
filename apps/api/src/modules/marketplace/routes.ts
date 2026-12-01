// The admin MODULE routes — Story 12.2 (`2026-11-01-433`; Task 5.1).
//
// NINE scope-gated admin routes under the path `packages/contracts/src/modules/README.md` reserved:
//   · GET  …/p/:pariwarId/modules                      → the cursor list (`state?`, `limit` ≤ 200, `cursor?`)
//   · GET  …/p/:pariwarId/modules/scope-options        → the audience picker's places (QE5)
//   · GET  …/p/:pariwarId/modules/partners             → the Pariwar's partners (`limit` 1–200; ⛔ cursor)
//   · POST …/p/:pariwarId/modules/partners             → register a partner
//   · POST …/p/:pariwarId/modules                      → author a draft
//   · GET  …/p/:pariwarId/modules/:moduleId            → one module (admin shape)
//   · POST …/p/:pariwarId/modules/:moduleId/publish    → publish (a NON-author; step-up `module_publish` — I5)
//   · POST …/p/:pariwarId/modules/:moduleId/withdraw   → archive `trustee_archived` (⛔ step-up — QE10)
//   · POST …/p/:pariwarId/modules/:moduleId/partner-form-totals → Story 12.5b (QE12 (A)): staff enter a partner's totals
//
// The route IS the security control: an authenticated HUMAN admin session (`requireAdminSession` — the login-wall gate)
// → the scope hook (zero grants in this Pariwar ⇒ 404, so tenants cannot be probed; a super_admin needs a grant ROW here)
// → `module.manage` at `dimension: 'pariwar'` (value = the tenant — a narrower grant is INERT, QE2). Static segments
// (`scope-options`, `partners`) beat the `:moduleId` param in find-my-way. EVERY route declares its 200 / 201 response
// schema — the forced-pagination gate examines only routes that do (G7, TR18).

import {
  AuthorModuleRequest,
  AuthorModuleResponse,
  CreateModulePartnerRequest,
  MODULE_PUBLISH_STEP_UP_CONTEXT,
  ModuleDetailResponse,
  ModuleListQuery,
  ModuleListResponse,
  ModulePartnerListQuery,
  ModulePartnerListResponse,
  ModulePartnerResponse,
  ModuleScopeOptionsResponse,
  PublishModuleRequest,
  PublishModuleResponse,
  RecordPartnerFormTotalsRequest,
  RecordPartnerFormTotalsResponse,
  ModuleShelfPositionResponse,
  ModuleWithdrawnAfterDeliveryQuery,
  ModuleWithdrawnAfterDeliveryResponse,
  SetModuleShelfPositionRequest,
  WithdrawModuleRequest,
  WithdrawModuleResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { createMarketplaceHandlers } from './handlers.js';

const TAG = 'modules';

/** The partner-module surface's ONE key (Story 12.2 QE2, catalog v57). */
export const MODULE_MANAGE_KEY = 'module.manage';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const ModuleParam = z.object({ pariwarId: z.string().uuid(), moduleId: z.string().uuid() }).strict();

export function registerMarketplaceRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createMarketplaceHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const guard = [
    requireAdminSession(deps),
    scopeResolutionHook(deps),
    requirePermissionHook(deps, MODULE_MANAGE_KEY, { dimension: 'pariwar' }),
  ];

  r.get(
    '/api/v1/p/:pariwarId/modules',
    {
      schema: { params: PariwarParam, querystring: ModuleListQuery, response: { 200: ModuleListResponse }, tags: [TAG] },
      preHandler: guard,
    },
    h.list,
  );

  r.get(
    '/api/v1/p/:pariwarId/modules/scope-options',
    { schema: { params: PariwarParam, response: { 200: ModuleScopeOptionsResponse }, tags: [TAG] }, preHandler: guard },
    h.scopeOptions,
  );

  r.get(
    '/api/v1/p/:pariwarId/modules/partners',
    {
      schema: {
        params: PariwarParam,
        querystring: ModulePartnerListQuery,
        response: { 200: ModulePartnerListResponse },
        tags: [TAG],
      },
      preHandler: guard,
    },
    h.listPartners,
  );

  r.post(
    '/api/v1/p/:pariwarId/modules/partners',
    {
      schema: {
        params: PariwarParam,
        body: CreateModulePartnerRequest,
        response: { 201: ModulePartnerResponse },
        tags: [TAG],
      },
      preHandler: guard,
    },
    h.createPartner,
  );

  r.post(
    '/api/v1/p/:pariwarId/modules',
    {
      schema: { params: PariwarParam, body: AuthorModuleRequest, response: { 201: AuthorModuleResponse }, tags: [TAG] },
      preHandler: guard,
    },
    h.author,
  );

  r.get(
    '/api/v1/p/:pariwarId/modules/:moduleId',
    { schema: { params: ModuleParam, response: { 200: ModuleDetailResponse }, tags: [TAG] }, preHandler: guard },
    h.get,
  );

  r.post(
    '/api/v1/p/:pariwarId/modules/:moduleId/publish',
    {
      schema: { params: ModuleParam, body: PublishModuleRequest, response: { 200: PublishModuleResponse }, tags: [TAG] },
      // The step-up is checked AFTER the session and the scope, but BEFORE the handler — so before the Idempotency-Key, which
      // `tenantWrite` reads inside the handler (12.2 review RP16: this comment used to put the key before the step-up).
      preHandler: [...guard, requireStepUp(deps, MODULE_PUBLISH_STEP_UP_CONTEXT)],
    },
    h.publish,
  );

  r.post(
    '/api/v1/p/:pariwarId/modules/:moduleId/withdraw',
    {
      schema: { params: ModuleParam, body: WithdrawModuleRequest, response: { 200: WithdrawModuleResponse }, tags: [TAG] },
      preHandler: guard,
    },
    h.withdraw,
  );

  // Story 12.5b (`-486` R3 B; QE12 (A)) — staff enter the partner's OWN totals for a `partner_form` offer. `module.manage`; ⛔ step-up
  // (advisory figures, ⛔ a member — the withdraw precedent); Idempotency-Key as the author route. ⛔ An inbound partner route (I10).
  r.post(
    '/api/v1/p/:pariwarId/modules/:moduleId/partner-form-totals',
    {
      schema: {
        params: ModuleParam,
        body: RecordPartnerFormTotalsRequest,
        response: { 201: RecordPartnerFormTotalsResponse },
        tags: [TAG],
      },
      preHandler: guard,
    },
    h.recordTotals,
  );

  // Story 12.3 (`2026-12-01-538` QE3 A) — the curated shelf position. `module.manage`; ⛔ step-up (an order, ⛔ a member — the withdraw
  // precedent); Idempotency-Key as every module write. And QE16 A — the staff signal (a read; dates only, ⛔ member name).
  r.get(
    '/api/v1/p/:pariwarId/modules/:moduleId/shelf-position',
    { schema: { params: ModuleParam, response: { 200: ModuleShelfPositionResponse }, tags: [TAG] }, preHandler: guard },
    h.getShelfPosition,
  );

  r.put(
    '/api/v1/p/:pariwarId/modules/:moduleId/shelf-position',
    {
      schema: { params: ModuleParam, body: SetModuleShelfPositionRequest, response: { 200: ModuleShelfPositionResponse }, tags: [TAG] },
      preHandler: guard,
    },
    h.setShelfPosition,
  );

  r.get(
    '/api/v1/p/:pariwarId/modules/:moduleId/withdrawn-after-delivery',
    {
      schema: {
        params: ModuleParam,
        querystring: ModuleWithdrawnAfterDeliveryQuery,
        response: { 200: ModuleWithdrawnAfterDeliveryResponse },
        tags: [TAG],
      },
      preHandler: guard,
    },
    h.withdrawnAfterDelivery,
  );
}
