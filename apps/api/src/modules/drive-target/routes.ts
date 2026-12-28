// Per-Pariwar DRIVE TARGET admin routes: who may SEE the target (Story 11b.13; the setting half removed by Story 11b.18).
//
//   GET  /admin/drive-target/visibility  → pariwar.manage_drive_target_visibility (⛔ super_admin)
//   PUT  /admin/drive-target/visibility  → pariwar.manage_drive_target_visibility (⛔ super_admin)
//
// ⛔ THERE IS NO ROUTE THAT SETS THE TARGET. The system calculates it for each drive (`2026-09-07-204` cl.2). `/admin/drive-target`
// itself answers 404. ⛔ Do not add a setter back.
//
// ⛔ THE HOLDER IS A RULING, ⛔ NOT AN AUTHORING CHOICE: `2026-09-04-190` cl.7(c) (Trustee Panel) reserves the reveal to the Super
// Admin. A `pariwar_admin` gets a **403** from the route's gate; ⛔ no handler branches on the caller's role.
//
// The scoped admin chain [requireAdminSession, scopeResolutionHook, requirePermissionHook(key)] —
// the `nominee-bank-masking` precedent. Scope-resolution sets request.scopeTx + request.scopeGrants;
// the permission hook fail-closes on deny — 401 no session, 403 no permission, ⛔ never a silent
// no-op and ⛔ never a 200. Both register in openapi/v1.yaml.
//
// ⛔ The chain is the ONLY permission boundary that matters here. The admin console deliberately
// carries NO client-side capability check: the key is a PARIWAR-dimension grant and never appears
// in an admin session's `nationalGrants`, so a client-side gate modelled on the global-scope pattern
// would deny every operator including `super_admin`.

import { DriveTargetVisibilityResponse, SetDriveTargetVisibilityRequest } from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { createDriveTargetHandlers } from './handlers.js';

const DRIVE_TARGET_TAG = 'drive-target';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();

export function registerDriveTargetRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createDriveTargetHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);

  const revealChain = [
    adminSession,
    scope,
    requirePermissionHook(deps, h.MANAGE_DRIVE_TARGET_VISIBILITY_KEY),
  ];

  r.get(
    '/api/v1/p/:pariwarId/admin/drive-target/visibility',
    {
      schema: {
        params: PariwarParam,
        response: { 200: DriveTargetVisibilityResponse },
        tags: [DRIVE_TARGET_TAG],
      },
      preHandler: revealChain,
    },
    h.getVisibility,
  );

  // ⭐ The `body` schema is the 400 boundary a blank rationale hits. ⛔ The body carries neither a display name (resolved
  // server-side: a browser-supplied one would let an operator lie about who made the change) nor a target; `.strict()` refuses both.
  r.put(
    '/api/v1/p/:pariwarId/admin/drive-target/visibility',
    {
      schema: {
        params: PariwarParam,
        body: SetDriveTargetVisibilityRequest,
        response: { 200: DriveTargetVisibilityResponse },
        tags: [DRIVE_TARGET_TAG],
      },
      preHandler: revealChain,
    },
    h.setVisibility,
  );
}
