// A field worker's OWN visit plan — Story 13.3c (Task 3.1; AC1–AC4, AC6, AC14; I2, I3, I6, I7; decisions `2026-12-06-554` item 11,
// `2026-12-08-565` C1–C6 / QC1 (A) / QC2, `2026-12-08-566` C7). FIVE routes, all under `field_worker.self_plan` on the `self` dimension
// with the guard's worker id (⛔ an id from the path for the WORKER — the path's `:visitId` is looked up scoped by the worker, I2), and a
// per-WORKER rate limit (`perMemberKey` + `hook: 'preHandler'` — the limiter runs after the guard set the actor; QC2 (f)):
//   `GET  /api/v1/field-worker/me/visits?view=upcoming|past&cursor=&limit=` → `{ items, nextCursor }` — ONE emit `field_worker.self_visits_read`;
//   `POST /api/v1/field-worker/me/visits`                        → 201 `{ visit }` — `field_worker_visit.planned`;
//   `POST /api/v1/field-worker/me/visits/:visitId/change`        → 200 `{ visit }` — `field_worker_visit.changed`;
//   `POST /api/v1/field-worker/me/visits/:visitId/complete`      → 200 `{ visit }` — `field_worker_visit.completed`;
//   `POST /api/v1/field-worker/me/visits/:visitId/cancel`        → 200 `{ visit }` — `field_worker_visit.cancelled` (C2: POST action
//     routes — the phone's client has no PATCH).
//
// ⭐ A WRITE, in order (I3 — refuse BEFORE the audit wrapper, TR21; the `tenantWrite` shape of 13.1, `write-support.ts`):
//   the strict schemas (400 `request.validation` — C7) → the guard and the hook → the rate limiter → `tenantWrite`: the
//   `Idempotency-Key` (namespaced by act, Pariwar, actor, worker and visit — TR4: the store keeps no body fingerprint; the phone mints a
//   new key per payload) → the guard's READ transaction committed → the claim (a replay answers the RECORDED result) → the WRITE
//   transaction → `fieldWorker.checkVisitAct` (the worker's row `FOR UPDATE` + `mayPlanVisits` → 403 `field_worker.not_active` (C5);
//   the visit scoped by worker, after the lock → 404; its status → 409; the IST window / complete-before-the-date → 422
//   `visit_invalid`; the cap → 422 `visit_limit`) — every refusal here writes NO row, NO event and NO chained visit line — THEN ONE
//   `audit.withCompensatingAudit` (the intent line in its own `servicePool` transaction) whose `mutate` runs ONLY the APPLY function (the
//   projector) and the COMMIT → `recordResult`. A failure after the intent (the projector's backstops, a failed COMMIT) writes the
//   `_rolled_back` twin. TR5 — `recordResult` after COMMIT can fail: the key is released and a retry re-executes (for `plan`, a SECOND
//   visit). An accepted residual of the house shape; the cap bounds it.
// ⭐ I6 — the audit row holds ids and the act ONLY: `action` = the event type, locator `field_worker/<worker>/visit/<visit>`,
//   `requestPayloadHash` over `{ field_worker_id, visit_id, act }` — ⛔ the body (a date / kind / count hash is reversible by
//   enumeration, and the audit chain must not become a second reader of the plan).
// ⭐ I7 — nothing decrypted, nothing about money. ⛔ Any query of `users` / `role_grants` / `field_worker_logins` here (TR38).

import { randomUUID } from 'node:crypto';

import type {
  FieldWorkerVisit,
  FieldWorkerVisitChangeBody,
  FieldWorkerVisitCompleteBody,
  FieldWorkerVisitPlanBody,
  FieldWorkerVisitResponse,
  FieldWorkerVisitsPage,
  FieldWorkerVisitsQuery,
} from '@twt/contracts';
import {
  FieldWorkerVisitCancelBody,
  FieldWorkerVisitChangeBody as ChangeBodySchema,
  FieldWorkerVisitCompleteBody as CompleteBodySchema,
  FieldWorkerVisitParams,
  FieldWorkerVisitPlanBody as PlanBodySchema,
  FieldWorkerVisitResponse as ResponseSchema,
  FieldWorkerVisitsPage as PageSchema,
  FieldWorkerVisitsQuery as QuerySchema,
} from '@twt/contracts';
import { audit, fieldWorker, ids } from '@twt/domain';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { notActiveError } from '../auth/field-worker/field-worker-auth.service.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { createFieldWorkerWriteSupport, payloadHash } from '../field-worker/write-support.js';
import { closeScopeTx } from '../multi-tenant/scope-tx.js';
import { requirePermissionHook } from '../rbac/index.js';

/** Story 13.3c — every `/me/visits` route (`-555` Q3 A: confirmed, minted and on the `field_worker` role since 13.3a). */
export const FIELD_WORKER_SELF_PLAN_KEY = 'field_worker.self_plan';

/** The list read's ONE emit (⛔ a chained line — the read releases nothing about anyone else). */
export const VISITS_READ_EMIT = 'field_worker.self_visits_read';

type VisitAct = fieldWorker.VisitAct;

const ACT_EVENT: Record<VisitAct, fieldWorker.FieldWorkerVisitEventType> = {
  plan: 'field_worker_visit.planned',
  change: 'field_worker_visit.changed',
  complete: 'field_worker_visit.completed',
  cancel: 'field_worker_visit.cancelled',
};

/** 404 — not this worker's visit, or none (I2: never 403, never "closed" — existence is checked before status). */
export function visitNotFoundError(): ApiError {
  return new ApiError(404, 'field_worker.visit_not_found', 'This visit was not found');
}
/** 409 (C3) — ⛔ `field_worker.illegal_transition`, whose message speaks of the worker. */
export function visitClosedError(): ApiError {
  return new ApiError(409, 'field_worker.visit_closed', 'This visit is already marked done or cancelled');
}

/**
 * Map this module's domain errors to their codes; rethrow anything else unchanged (`tenantWrite` passes an `ApiError` through
 * `mapFieldWorkerError`; anything unmapped is the central mapper's 500). ⛔ A date, a kind or a count in any message (I6). ⛔ Returns.
 */
export function mapVisitError(err: unknown): never {
  if (err instanceof ApiError) throw err;
  if (err instanceof fieldWorker.FieldWorkerVisitPlannerNotActiveError) throw notActiveError();
  if (err instanceof fieldWorker.FieldWorkerVisitNotFoundError) throw visitNotFoundError();
  if (err instanceof fieldWorker.FieldWorkerVisitClosedError) throw visitClosedError();
  if (err instanceof fieldWorker.FieldWorkerVisitInvalidError) {
    throw new ApiError(
      422,
      'field_worker.visit_invalid',
      err.reason === 'outside_window' ? 'The date must be from today to 90 days ahead' : 'A visit can be marked done only on or after its date',
    );
  }
  if (err instanceof fieldWorker.FieldWorkerVisitLimitError) {
    throw new ApiError(422, 'field_worker.visit_limit', 'Too many visits are planned — mark some done or cancel them first');
  }
  // The race backstop (unreachable under I3's lock): the projector's head check AND the version slot's `(stream_id, event_version)`
  // 23505 — the projector converts that 23505 into this typed error itself (visit-plan-project.ts).
  if (err instanceof fieldWorker.FieldWorkerVisitStreamConcurrencyError) throw visitClosedError();
  if (err instanceof fieldWorker.FieldWorkerCursorInvalidError) {
    throw new ApiError(400, 'field_worker.cursor_invalid', 'The list position is not valid — start the list again');
  }
  throw err;
}

/** The wire shape — EXACTLY QC2 (h)'s six keys (⛔ district, ⛔ timestamps). */
function toDto(v: fieldWorker.FieldWorkerVisitView): FieldWorkerVisit {
  return { visitId: v.visitId, plannedOn: v.plannedOn, kind: v.kind, expectedPeople: v.expectedPeople, status: v.status, metPeople: v.metPeople };
}

export function registerFieldWorkerVisitRoutes(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const session = requireFieldWorkerSession(deps);
  const selfTarget = { dimension: 'self' as const, resolveValue: (req: FastifyRequest) => req.fieldWorker!.fieldWorkerId };
  const permission = requirePermissionHook(deps, FIELD_WORKER_SELF_PLAN_KEY, selfTarget);
  // A NEW array per route: `@fastify/rate-limit` PUSHES its hook onto the route's own `preHandler` array — one array shared by the five
  // routes would collect all five limiters (a review finding the AC14 leg caught).
  const guards = () => [session, permission];
  // QC2 (f) — per WORKER (the guard sets `requestContext.actorId` = the worker's user id), ⛔ per IP (`perSessionKey` reads the IP for a
  // worker — F13). The limiter's hook joins the route's own preHandler array AFTER the guard ([[project_rate_limit_prehandler_hook_order]]).
  const write: RouteRateLimit = { max: deps.config.writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  const read: RouteRateLimit = { max: deps.config.readRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  /** The shared write: I3's checks on the write transaction, THEN one audited APPLY that COMMITs. */
  async function act(
    request: FastifyRequest,
    which: VisitAct,
    visitIdFromPath: ids.FieldWorkerVisitId | null,
    input: (visitId: ids.FieldWorkerVisitId) => fieldWorker.CheckVisitActInput,
  ): Promise<FieldWorkerVisitResponse> {
    const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
    return tenantWrite(
      request,
      (p, a) => `field_worker_visit.${which}:${p}:${a}:${fieldWorkerId}:${visitIdFromPath ?? 'new'}`,
      async () => undefined,
      async (ctx): Promise<FieldWorkerVisitResponse> => {
        try {
          const pariwarId = ids.pariwarId(ctx.pariwarId);
          const client = ctx.scopeTx.client;
          // `plan` mints the visit id HERE, inside the claimed key — a replay answers the recorded one.
          const visitId = visitIdFromPath ?? ids.fieldWorkerVisitId(randomUUID());
          // I3 — every refusal BEFORE the wrapper (no row, no event, no chained visit line).
          const checked = await fieldWorker.checkVisitAct(client, { pariwarId, fieldWorkerId }, input(visitId));
          return await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: ctx.pariwarId,
              actorId: ctx.actorId,
              actorRole: 'field_worker',
              action: ACT_EVENT[which],
              resourceLocator: `field_worker/${fieldWorkerId}/visit/${visitId}`,
              // I6 — ids and the act ONLY (⛔ the body).
              requestPayloadHash: payloadHash({ field_worker_id: fieldWorkerId, visit_id: visitId, act: which }),
              traceId: ctx.traceId,
            },
            mutate: async (): Promise<FieldWorkerVisitResponse> => {
              const actor = { actorId: ctx.actorId };
              const view =
                which === 'plan'
                  ? await fieldWorker.planVisit(client, checked as fieldWorker.CheckedVisitAct<'plan'>, actor)
                  : which === 'change'
                    ? await fieldWorker.changeVisit(client, checked as fieldWorker.CheckedVisitAct<'change'>, actor)
                    : which === 'complete'
                      ? await fieldWorker.completeVisit(client, checked as fieldWorker.CheckedVisitAct<'complete'>, actor)
                      : await fieldWorker.cancelVisit(client, checked as fieldWorker.CheckedVisitAct<'cancel'>, actor);
              await closeScopeTx(ctx.scopeTx, true); // COMMIT — inside `mutate`, so a failed COMMIT writes the compensating line
              return { visit: toDto(view) };
            },
          });
        } catch (err) {
          return mapVisitError(err);
        }
      },
    );
  }

  /** The BRANDED, lower-cased `:visitId` — one spelling in the key, the check and the locator. */
  const visitIdOf = (request: FastifyRequest): ids.FieldWorkerVisitId =>
    ids.fieldWorkerVisitId((request.params as { visitId: string }).visitId);

  r.get(
    '/api/v1/field-worker/me/visits',
    {
      schema: { querystring: QuerySchema, response: { 200: PageSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: read },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const scopeTx = request.scopeTx!;
      const fieldWorkerId = ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const q = request.query as FieldWorkerVisitsQuery;
      let page: fieldWorker.VisitsPage;
      try {
        // A bad cursor is 400 BEFORE the emit (the codec decodes before any SQL).
        page = await fieldWorker.listVisits(scopeTx.client, {
          pariwarId,
          fieldWorkerId,
          view: q.view,
          ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
          ...(q.limit === undefined ? {} : { limit: q.limit }),
        });
      } catch (err) {
        return mapVisitError(err);
      }
      emitAuthAudit(deps, request, VISITS_READ_EMIT, { resourceLocator: `field_worker:${fieldWorkerId}` });
      const body: FieldWorkerVisitsPage = { items: page.items.map(toDto), nextCursor: page.nextCursor };
      return reply.header('Cache-Control', 'no-store').send(body);
    },
  );

  r.post(
    '/api/v1/field-worker/me/visits',
    {
      schema: { body: PlanBodySchema, response: { 201: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as FieldWorkerVisitPlanBody;
      const out = await act(request, 'plan', null, (visitId) => ({ act: 'plan', visitId, plannedOn: b.plannedOn, kind: b.kind, expectedPeople: b.expectedPeople }));
      return reply.code(201).header('Cache-Control', 'no-store').send(out);
    },
  );

  r.post(
    '/api/v1/field-worker/me/visits/:visitId/change',
    {
      schema: { params: FieldWorkerVisitParams, body: ChangeBodySchema, response: { 200: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as FieldWorkerVisitChangeBody;
      const out = await act(request, 'change', visitIdOf(request), (visitId) => ({
        act: 'change',
        visitId,
        plannedOn: b.plannedOn,
        kind: b.kind,
        expectedPeople: b.expectedPeople,
      }));
      return reply.code(200).header('Cache-Control', 'no-store').send(out);
    },
  );

  r.post(
    '/api/v1/field-worker/me/visits/:visitId/complete',
    {
      schema: { params: FieldWorkerVisitParams, body: CompleteBodySchema, response: { 200: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const b = request.body as FieldWorkerVisitCompleteBody;
      const out = await act(request, 'complete', visitIdOf(request), (visitId) => ({ act: 'complete', visitId, metPeople: b.metPeople }));
      return reply.code(200).header('Cache-Control', 'no-store').send(out);
    },
  );

  r.post(
    '/api/v1/field-worker/me/visits/:visitId/cancel',
    {
      schema: { params: FieldWorkerVisitParams, body: FieldWorkerVisitCancelBody, response: { 200: ResponseSchema }, tags: ['field-worker-self'] },
      config: { rateLimit: write },
      preHandler: guards(),
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const out = await act(request, 'cancel', visitIdOf(request), (visitId) => ({ act: 'cancel', visitId }));
      return reply.code(200).header('Cache-Control', 'no-store').send(out);
    },
  );
}
