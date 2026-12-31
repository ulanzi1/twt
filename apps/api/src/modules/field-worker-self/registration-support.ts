// What every route of a worker's registrations is made with — Story 13.9 (Task 4), taken out of `registrations.ts` by Story 13.9a so that the photo route
// is made the same way: the switch before anything else, the worker's session, the one permission, a limit per worker, and the one audited write.

import type { RegistrationDraftWriteResponse } from '@twt/contracts';
import { audit, ids, type registrationDraft as drafts } from '@twt/domain';
import type { FastifyRequest, RouteShorthandOptions } from 'fastify';
import type { ZodTypeAny } from 'zod';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { payloadHash, type WriteCtx } from '../field-worker/write-support.js';
import { isManualFallbackEnabled } from '../kyc/manual-fallback-seam.js';
import { closeScopeTx } from '../multi-tenant/scope-tx.js';
import { requirePermissionHook } from '../rbac/index.js';

/** `2026-12-29-709` Q3 A — every route here. */
export const FIELD_WORKER_SELF_REGISTER_KEY = 'field_worker.self_register';

export const REGISTRATIONS_BASE = '/api/v1/field-worker/me/registrations';

export const workerOf = (request: FastifyRequest): ids.FieldWorkerId => ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
export const draftOf = (request: FastifyRequest): ids.RegistrationDraftId => ids.registrationDraftId((request.params as { draftId: string }).draftId);

export const writeAnswer = (draft: drafts.RegistrationDraftRef, existing = false): RegistrationDraftWriteResponse => ({
  draftId: draft.draftId,
  startedAt: draft.startedAt.toISOString(),
  expiresAt: draft.expiresAt.toISOString(),
  sections: draft.sections,
  existing,
});

/**
 * May a worker add photos just now (Story 13.9a, AC13)? Both switches, and the Pariwar lets people send photos. ⛔ The flag `kyc_manual_fallback` itself:
 * it is named for the cutover, and ON means photos are CLOSED. On the request's own scope transaction, so before `tenantWrite` releases it.
 */
export async function registrationPhotosOpen(deps: AppDeps, request: FastifyRequest): Promise<boolean> {
  if (!deps.config.registrationDraftsEnabled || !deps.config.registrationDraftPhotosEnabled) return false;
  const scopeTx = request.scopeTx!;
  return isManualFallbackEnabled(deps, scopeTx.tx, {
    pariwarId: ids.pariwarId(scopeTx.pariwarId),
    memberState: 'pending-kyc',
    onError: (err) => request.log.warn({ errorName: err instanceof Error ? err.name : typeof err }, 'registrations: the manual-fallback flag could not be read, using the config default'),
  });
}

type Act = 'started' | 'reopened' | 'stopped' | `${keyof drafts.RegistrationDraftSectionFlags}_saved`;

export function createRegistrationRouteSupport(deps: AppDeps) {
  const session = requireFieldWorkerSession(deps);
  const permission = requirePermissionHook(deps, FIELD_WORKER_SELF_REGISTER_KEY, {
    dimension: 'self' as const,
    resolveValue: (req: FastifyRequest) => req.fieldWorker!.fieldWorkerId,
  });
  const switchHook = async (): Promise<void> => {
    if (!deps.config.registrationDraftsEnabled) throw new ApiError(404, 'registration_draft.not_available', 'This is not available');
  };
  const limit = (max: number, timeWindow: string): RouteRateLimit => ({ max, timeWindow, keyGenerator: perMemberKey, hook: 'preHandler' });
  /** One route's options. ⚠ A NEW `preHandler` array each time: the limiter pushes its hook onto it (`visits.ts`). */
  const route = (rateLimit: RouteRateLimit, schema: Record<string, unknown> & { response: Record<number, ZodTypeAny> }): RouteShorthandOptions => ({
    schema: { ...schema, tags: ['field-worker-self'] },
    config: { rateLimit },
    onRequest: switchHook,
    preHandler: [session, permission],
  });
  const read = (): RouteRateLimit => limit(deps.config.readRateMax, '1 minute');
  const search = (): RouteRateLimit => limit(deps.config.searchRateMax, '1 minute');
  const write = (): RouteRateLimit => limit(deps.config.writeRateMax, '1 minute');

  /** The one audited write: the intent line, then `apply` and its COMMIT; a failure of either writes the compensating line. */
  function audited<T>(ctx: WriteCtx, fieldWorkerId: ids.FieldWorkerId, draftId: ids.RegistrationDraftId, act: Act, apply: (auditId: string) => Promise<T>): Promise<T> {
    return audit.withCompensatingAudit(deps.servicePool, {
      auditIntent: {
        pariwarId: ctx.pariwarId,
        actorId: ctx.actorId,
        actorRole: 'field_worker',
        action: `registration_draft.${act}`,
        resourceLocator: `field_worker/${fieldWorkerId}/registration_draft/${draftId}`,
        requestPayloadHash: payloadHash({ field_worker_id: fieldWorkerId, draft_id: draftId, act }),
        traceId: ctx.traceId,
      },
      mutate: async ({ auditId }) => {
        const out = await apply(auditId);
        await closeScopeTx(ctx.scopeTx, true);
        return out;
      },
    });
  }

  return { route, limit, read, search, write, audited };
}
