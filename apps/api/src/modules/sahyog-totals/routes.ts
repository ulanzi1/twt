// Per-Pariwar SAHYOG TOTALS admin route — Story 11b.7 (Task 5; AC7; DL4).
//
//   GET /api/v1/p/:pariwarId/admin/sahyog-totals → reconciliation.review (pariwar dimension)
//
// ⭐ DL4 A — the key is REUSED, ⛔ not minted. `reconciliation.review` governs the Pariwar's
// confirmed-contribution truth: the queue read plus the confirm / reject / recover / reverse writes
// that move exactly the rows these totals count. Story 10.7 Decision 6 already reused it for a
// Pariwar-level aggregate. Holders: `pariwar_admin`, `finance_officer`, `super_admin`; a
// `district_admin` gets 403. The host page's queue is gated by the SAME key, so the strip's data
// never 403s where the queue loads.
//
// The scoped admin chain [requireAdminSession, scopeResolutionHook, requirePermissionHook(key)] —
// the `reconciliation-review/routes.ts` chain: 401 no session, 404 no grant in this Pariwar (scope
// resolution never attaches it), 403 a grant without the key. Registered in openapi/v1.yaml.

import { PariwarSahyogTotalsResponse } from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { createSahyogTotalsHandlers } from './handlers.js';

const SAHYOG_TOTALS_TAG = 'sahyog-totals';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();

export function registerSahyogTotalsRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createSahyogTotalsHandlers();
  const r = app.withTypeProvider<ZodTypeProvider>();
  // reconciliation.review at dimension:'pariwar' (EXPLICIT — the target IS the tenant), exactly as
  // the host page's queue route declares it.
  const chain = [
    requireAdminSession(deps),
    scopeResolutionHook(deps),
    requirePermissionHook(deps, h.READ_KEY, { dimension: 'pariwar' }),
  ];

  r.get(
    '/api/v1/p/:pariwarId/admin/sahyog-totals',
    {
      schema: {
        params: PariwarParam,
        response: { 200: PariwarSahyogTotalsResponse },
        tags: [SAHYOG_TOTALS_TAG],
      },
      preHandler: chain,
    },
    h.getTotals,
  );
}
