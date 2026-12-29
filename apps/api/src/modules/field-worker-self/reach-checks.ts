// "Cannot reach this person" — the field worker's own two acts — Story 13.6a (Task 3.2; AC1–AC3; I1, I3–I5; decisions `2026-12-29-721` QE1 A, QE2 A,
// QE5 A, QE6 A, `2026-12-29-722` Q3 A). Both under `field_worker.self_ask_reach_check` on the `self` dimension with the guard's worker id (⛔ a worker id from
// the request, I4) and a per-WORKER rate limit (`hook: 'preHandler'` — after the guard set the actor):
//   `POST /api/v1/field-worker/me/members/:attributionId/reach-check`            → 201 `{ attributionId, reach }` — `field_worker.reach_check_asked`;
//   `POST /api/v1/field-worker/me/members/:attributionId/reach-check/withdraw`   → 200 `{ attributionId, reach }` — `field_worker.reach_check_withdrawn`.
//
// ⭐ The order (AC2): the strict schemas (400) → the guard and the hook (401 / 403) → the limiter → the SAME switch as the people list, fail closed (404
//   `field_worker.people_unavailable`) → `tenantWrite` (the `Idempotency-Key`, 400) → on the WRITE transaction: the worker's code through 13.2's door (none ⇒
//   the same 404 as an unknown person), then the domain's CHECK under the worker's row lock — every refusal BEFORE the audit wrapper, so ⛔ row and ⛔ audit
//   line of this act, `_rolled_back` included — then ONE audited APPLY that COMMITs.
// ⭐ I5 — the audit row holds ids and the act ONLY: locator `field_worker/<worker>/reach_check/<check>`; ⛔ the person, their name or the code.
// ⭐ I1 — ⛔ anything else happens: the domain module writes one table.

import { randomUUID } from 'node:crypto';

import type { FieldWorkerSelfReachCheckResponse } from '@twt/contracts';
import { FieldWorkerSelfPersonParams, FieldWorkerSelfReachCheckBody, FieldWorkerSelfReachCheckResponse as ResponseSchema } from '@twt/contracts';
import { audit, fieldWorker, ids } from '@twt/domain';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { notActiveError } from '../auth/field-worker/field-worker-auth.service.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { readAttributionCodeForRequest } from '../field-worker/attribution-code-access.js';
import { createFieldWorkerWriteSupport, payloadHash } from '../field-worker/write-support.js';
import { closeScopeTx } from '../multi-tenant/scope-tx.js';
import { requirePermissionHook } from '../rbac/index.js';
import { peopleUnavailableError } from './people.js';
import { peopleListOnOrClosed } from './people-switch.js';

/** Tell the Trust, and take it back (`-721` QE5 A) — the `field_worker` role only. */
export const FIELD_WORKER_SELF_ASK_REACH_CHECK_KEY = 'field_worker.self_ask_reach_check';

/** The two chained actions (each with the `_rolled_back` twin of a failed COMMIT). */
export const REACH_CHECK_ASKED_ACTION = 'field_worker.reach_check_asked';
export const REACH_CHECK_WITHDRAWN_ACTION = 'field_worker.reach_check_withdrawn';

export function registerFieldWorkerReachCheckRoutes(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const session = requireFieldWorkerSession(deps);
  const permission = requirePermissionHook(deps, FIELD_WORKER_SELF_ASK_REACH_CHECK_KEY, {
    dimension: 'self' as const,
    resolveValue: (req: FastifyRequest) => req.fieldWorker!.fieldWorkerId,
  });
  // A NEW array per route: `@fastify/rate-limit` pushes its hook onto the route's own `preHandler` array (visits.ts).
  const guards = () => [session, permission];
  const write: RouteRateLimit = { max: deps.config.writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  async function act(request: FastifyRequest, which: 'ask' | 'withdraw'): Promise<FieldWorkerSelfReachCheckResponse> {
    const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
    // BRANDED and lower-cased — one spelling in the key and the check.
    const attributionId = ids.memberAttributionId((request.params as { attributionId: string }).attributionId);
    // The list that shows the button is the list that takes the press — on `serviceDb`, outside any scope transaction.
    if (!(await peopleListOnOrClosed(deps, request.scopeTx!.pariwarId, request.log))) throw peopleUnavailableError();
    return tenantWrite(
      request,
      (p, a) => `field_worker_reach_check.${which}:${p}:${a}:${fieldWorkerId}:${attributionId}`,
      async () => undefined,
      async (ctx): Promise<FieldWorkerSelfReachCheckResponse> => {
        try {
          const client = ctx.scopeTx.client;
          const held = await readAttributionCodeForRequest(request, ctx.scopeTx, { fieldWorkerId });
          const scope = { pariwarId: ids.pariwarId(ctx.pariwarId), fieldWorkerId, code: held?.code ?? null };
          // Every refusal is HERE, before the wrapper; what is left can fail only as a fault.
          let checkId: string;
          let apply: () => ReturnType<typeof fieldWorker.withdrawReachCheck>;
          if (which === 'ask') {
            const token = await fieldWorker.checkReachAsk(client, scope, attributionId);
            const minted = randomUUID(); // inside the claimed key — a replay answers the recorded result
            checkId = minted;
            apply = () => fieldWorker.askReachCheck(client, token, { checkId: minted });
          } else {
            const checked = await fieldWorker.checkReachWithdraw(client, scope, attributionId);
            checkId = checked.checkId;
            apply = () => fieldWorker.withdrawReachCheck(client, checked.token);
          }
          return await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: ctx.pariwarId,
              actorId: ctx.actorId,
              actorRole: 'field_worker',
              action: which === 'ask' ? REACH_CHECK_ASKED_ACTION : REACH_CHECK_WITHDRAWN_ACTION,
              resourceLocator: `field_worker/${fieldWorkerId}/reach_check/${checkId}`,
              requestPayloadHash: payloadHash({ field_worker_id: fieldWorkerId, check_id: checkId, act: which }),
              traceId: ctx.traceId,
            },
            mutate: async (): Promise<FieldWorkerSelfReachCheckResponse> => {
              const reach = await apply();
              await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
              return { attributionId, reach: { state: reach.state, askedOn: reach.askedOn, mayAsk: reach.mayAsk } };
            },
          });
        } catch (err) {
          // The one row that is the worker's app's own (the neutral line on the phone — `-555` Q2 A); the rest are `mapFieldWorkerError`'s.
          if (err instanceof fieldWorker.FieldWorkerReachWorkerNotActiveError) throw notActiveError();
          throw err;
        }
      },
    );
  }

  r.post(
    '/api/v1/field-worker/me/members/:attributionId/reach-check',
    {
      schema: { params: FieldWorkerSelfPersonParams, body: FieldWorkerSelfReachCheckBody, response: { 201: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => reply.code(201).header('Cache-Control', 'no-store').send(await act(request, 'ask')),
  );

  r.post(
    '/api/v1/field-worker/me/members/:attributionId/reach-check/withdraw',
    {
      schema: { params: FieldWorkerSelfPersonParams, body: FieldWorkerSelfReachCheckBody, response: { 200: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => reply.code(200).header('Cache-Control', 'no-store').send(await act(request, 'withdraw')),
  );
}
