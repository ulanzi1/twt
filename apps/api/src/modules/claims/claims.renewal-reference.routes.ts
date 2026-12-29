// Story 6.39d — the ONE route by which staff enter the payment reference a family gives for a yearly fee (Task 5.1; DL7 A, DL9). `claim.enter_renewal_reference` at
// the deceased member's SERVER-DERIVED posting district (a trustee's Pariwar-wide grant contains it). ⛔ Step-up: alone it changes no claim.

import { RenewalReferenceRequest, RenewalReferenceResponse } from '@twt/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { resolveNomineeNameCheckDistrict } from './claims.nominee-name-check.routes.js';
import { RENEWAL_REFERENCE_KEY, createRenewalReferenceHandlers } from './claims.renewal-reference.handlers.js';

const TAG = 'renewal-reference';
const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();

export function registerRenewalReferenceRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createRenewalReferenceHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const resolveDistrict = resolveNomineeNameCheckDistrict();
  const districtFromStash = (request: FastifyRequest): string | null => request.nomineeNameCheckDistrict ?? null;
  const canEnter = requirePermissionHook(deps, RENEWAL_REFERENCE_KEY, { dimension: 'district', resolveValue: districtFromStash });

  // ⛔ The path is written out: the human-actor gate reads plain string literals only.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/renewal-reference',
    {
      schema: { params: ClaimParam, body: RenewalReferenceRequest, response: { 200: RenewalReferenceResponse, 201: RenewalReferenceResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveDistrict, canEnter],
    },
    h.postReference,
  );
}
