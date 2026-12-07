// The field worker's OWN home — Story 13.3a (Task 3.2; AC4, AC5; I3, I7, I9). ONE route:
//   `GET /api/v1/field-worker/me` → `{ district, code }` — the worker's district (plaintext on `field_workers`) and their 6-digit code,
//   read ONLY through Story 13.2's door (`readAttributionCodeForRequest` — I9; the field is `code`).
// Gates: `requireFieldWorkerSession` (the worker's scope transaction, the state re-checked — I2; the target from the token checked
// against the link and the `self` grant — I3), then `field_worker.self_read` on the `self` dimension with the guard's worker id. ⛔ No
// `/p/:pariwarId/` prefix and ⛔ any id from the path, query or body. A `null` from the door is an INVARIANT BREACH (every registered
// worker has a code — the registration allocates it in its own transaction) ⇒ 500 with a logged error, ⛔ a fake. The read is an emit
// `field_worker.self_home_read`. ⛔ Any query of `users` / `role_grants` / `field_worker_logins` here (TR38 — they live in modules/auth).
// Zero decrypts, zero HMACs (I7).

import { FieldWorkerSelfHome } from '@twt/contracts';
import { fieldWorker, ids } from '@twt/domain';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { readAttributionCodeForRequest } from '../field-worker/attribution-code-access.js';
import { requirePermissionHook } from '../rbac/index.js';

export const FIELD_WORKER_SELF_READ_KEY = 'field_worker.self_read';

export function registerFieldWorkerSelfModule(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const session = requireFieldWorkerSession(deps);

  r.get(
    '/api/v1/field-worker/me',
    {
      schema: { response: { 200: FieldWorkerSelfHome }, tags: ['field-worker-self'] },
      preHandler: [
        session,
        requirePermissionHook(deps, FIELD_WORKER_SELF_READ_KEY, {
          dimension: 'self',
          resolveValue: (req: FastifyRequest) => req.fieldWorker!.fieldWorkerId,
        }),
      ],
    },
    async (request: FastifyRequest): Promise<FieldWorkerSelfHome> => {
      const scopeTx = request.scopeTx!;
      const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const view = await fieldWorker.getFieldWorker(scopeTx.tx, pariwarId, fieldWorkerId);
      const held = await readAttributionCodeForRequest(request, scopeTx, { fieldWorkerId });
      if (view === null || held === null) {
        request.log.error({ fieldWorkerId, missing: view === null ? 'worker' : 'code' }, '[field-worker-self] invariant breach: a signed-in worker without a row or a code');
        throw new Error('field-worker-self: invariant breach');
      }
      emitAuthAudit(deps, request, 'field_worker.self_home_read', { resourceLocator: `field_worker:${fieldWorkerId}` });
      return { district: view.district, code: held.code };
    },
  );
}
