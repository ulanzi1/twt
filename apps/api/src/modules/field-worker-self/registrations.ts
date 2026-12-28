// The registrations a field worker starts for people — Story 13.9 (Task 4; AC1–AC5, AC15; I1–I9, I12, I13, I15; `2026-12-26-661`, `2026-12-29-709`).
//
//   `POST /api/v1/field-worker/me/registrations`                                    start one, for a number and a name
//   `GET  /api/v1/field-worker/me/registrations?cursor=&limit=`                     the ones this worker started
//   `PUT  …/registrations/:draftId/{details,workplace,designation,nominees}`        replace one section
//   `POST …/registrations/:draftId/stop`                                            give one up
//   `GET  …/registrations/workplaces/districts`, `GET …/registrations/workplaces`   the workplace picker's reads (the member ones need a member)
//
// ⭐ WRITE-ONLY for the worker (QE3 A): no route answers a stored number, date of birth, workplace, designation or nominee. The list answers the
// person's name and which sections are filled. A WRITE answers not even the name: the `Idempotency-Key` store keeps its answer for a day (I15).
//
// ⭐ THE ORDER OF REFUSALS (AC2). (1) 404, the switch — an `onRequest` hook, before the body is even read; (2) 403, the guard; (3) 429, ten start
// ATTEMPTS an hour, refused ones counted; (4) 409, another Pariwar than the one the app signs people up to; (5) 503, the text cannot go out;
// then, in the domain's one transaction, (6) the worker's own draft, (7) the caps, (8) ONE refusal for every reason a number cannot be used.
// Every KMS call is in `prepare`, with no transaction open (TR13).
// ⛔ A number, a name or a hash of either in a log line, an audit line or a payload hash (I12): ids and the act only.

import { randomUUID } from 'node:crypto';

import type {
  RegistrationDraftDesignationBody,
  RegistrationDraftDetailsBody,
  RegistrationDraftNomineesBody,
  RegistrationDraftsQuery,
  RegistrationDraftStartBody,
  RegistrationDraftWorkplaceBody,
  WorkplaceDistrictsQuery,
  WorkplaceSearchQuery,
} from '@twt/contracts';
import {
  DESIGNATION_INVALID_CODE,
  RegistrationDraftDesignationBody as DesignationBodySchema,
  RegistrationDraftDetailsBody as DetailsBodySchema,
  RegistrationDraftNomineesBody as NomineesBodySchema,
  RegistrationDraftParams,
  RegistrationDraftsPage,
  RegistrationDraftsQuery as QuerySchema,
  RegistrationDraftStartBody as StartBodySchema,
  RegistrationDraftStopBody,
  RegistrationDraftWorkplaceBody as WorkplaceBodySchema,
  RegistrationDraftWriteResponse,
  WorkplaceDistrictsQuery as DistrictsQuerySchema,
  WorkplaceDistrictsResponse,
  WorkplaceSearchQuery as SearchQuerySchema,
  WorkplaceSearchResponse,
} from '@twt/contracts';
import { audit, encryption, ids, member as memberDomain, registrationDraft as drafts } from '@twt/domain';
import type { FastifyInstance, FastifyRequest, RouteShorthandOptions } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { ZodTypeAny } from 'zod';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { numberHeldByCurrentWorker } from '../auth/field-worker/field-worker-auth.repo.js';
import { requireFieldWorkerSession } from '../auth/shared/field-worker-session-guard.js';
import { lockNumberRole } from '../auth/shared/number-role-lock.js';
import { fieldWorkerLoginIndexFor, memberNumberIndexFor } from '../field-worker/field-worker-crypto.js';
import { createFieldWorkerWriteSupport, payloadHash, releaseHookTx, type WriteCtx } from '../field-worker/write-support.js';
import { DIRECTORY_DECRYPT_CONCURRENCY, mapWithConcurrency } from '../kyc/bounded-decrypt.js';
import { assertDraftWorkplace, readWorkplaceDistricts, searchListedWorkplaces } from '../life-events/workplace-reads.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { requirePermissionHook } from '../rbac/index.js';
import { mapDraftError } from '../registration-draft/errors.js';

/** `2026-12-29-709` Q3 A — every route here. */
export const FIELD_WORKER_SELF_REGISTER_KEY = 'field_worker.self_register';
/** QE7 A — start attempts per worker per hour, refused ones counted. ⚠ Held in memory, per API instance: a brake, not a guarantee. */
export const REGISTRATION_START_ATTEMPTS_PER_HOUR = 10;

const BASE = '/api/v1/field-worker/me/registrations';

/** Drafts are on, and people sign up to this worker's Pariwar (F2: a draft in any other could never be found by the person). */
export function registrationsOpenIn(deps: AppDeps, pariwarId: string): boolean {
  return deps.config.registrationDraftsEnabled && deps.config.defaultSignupPariwarId?.toLowerCase() === pariwarId.toLowerCase();
}

const writeAnswer = (draft: drafts.RegistrationDraftRef, existing = false): RegistrationDraftWriteResponse => ({
  draftId: draft.draftId,
  startedAt: draft.startedAt.toISOString(),
  expiresAt: draft.expiresAt.toISOString(),
  sections: draft.sections,
  existing,
});

type Act = 'started' | 'reopened' | 'stopped' | `${drafts.RegistrationDraftSection}_saved`;

export function registerFieldWorkerRegistrationRoutes(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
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
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  const workerOf = (request: FastifyRequest): ids.FieldWorkerId => ids.fieldWorkerId(request.fieldWorker!.fieldWorkerId);
  const draftOf = (request: FastifyRequest): ids.RegistrationDraftId => ids.registrationDraftId((request.params as { draftId: string }).draftId);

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

  // ── Start (AC1, AC2) ───────────────────────────────────────────────────────────────────────────────────────────────────────

  r.post(
    BASE,
    route(limit(REGISTRATION_START_ATTEMPTS_PER_HOUR, '1 hour'), { body: StartBodySchema, response: { 200: RegistrationDraftWriteResponse, 201: RegistrationDraftWriteResponse } }),
    async (request, reply) => {
      const fieldWorkerId = workerOf(request);
      const body = request.body as RegistrationDraftStartBody;
      if (!registrationsOpenIn(deps, request.requestContext.pariwarId!)) {
        throw new ApiError(409, 'registration_draft.pariwar_not_open', 'People cannot join this Pariwar in the app yet');
      }
      if (!deps.config.registrationDraftSmsReady) {
        throw new ApiError(503, 'registration_draft.text_unavailable', 'The text message to the person cannot be sent just now');
      }
      const mobile = encryption.normalizeMobile(body.mobile);
      if (mobile === null) throw new ApiError(422, 'registration_draft.mobile_invalid', 'Enter a 10-digit mobile number');

      const out = await tenantWrite(
        request,
        (p, a) => `registration_draft.start:${p}:${a}:${fieldWorkerId}`,
        async (ctx) => {
          const pariwarId = ids.pariwarId(ctx.pariwarId);
          const mobileBlindIndex = await memberNumberIndexFor(mobile, deps.encryption);
          const loginIndex = await fieldWorkerLoginIndexFor(mobile, deps.encryption);
          // A stopped draft is re-opened under its OWN id, and the name must be sealed for that id: look before sealing. Everybody pays for the
          // look and for the seals, so a refusal costs what a start costs.
          const look = await openScopeTx(deps, ctx.pariwarId);
          let own: ids.RegistrationDraftId | null = null;
          try {
            own = await drafts.findOwnDraftForNumber(look.client, { pariwarId, fieldWorkerId, mobileBlindIndex });
          } finally {
            await closeScopeTx(look, false);
          }
          const fresh = ids.registrationDraftId(randomUUID());
          const seal = (value: string, draftId: string) => drafts.sealDraftValue(value, { pariwarId, draftId }, deps.encryption);
          return {
            mobileBlindIndex,
            loginIndex,
            fresh: { sealedFor: fresh, personNameCiphertext: await seal(body.personName, fresh), mobileCiphertext: await seal(mobile, fresh) },
            own: own === null ? null : { sealedFor: own, personNameCiphertext: await seal(body.personName, own), mobileCiphertext: '' },
          };
        },
        async (ctx, pre): Promise<RegistrationDraftWriteResponse> => {
          try {
            const client = ctx.scopeTx.client;
            const scope = { pariwarId: ids.pariwarId(ctx.pariwarId), fieldWorkerId, mobileBlindIndex: pre.mobileBlindIndex };
            await lockNumberRole(client, pre.mobileBlindIndex);
            // Both, always, on the service pool AFTER the lock: they see a racing sign-up's or registration's committed row.
            const numberHeldByMember = await memberDomain.memberNumberHeld(deps.servicePool, pre.mobileBlindIndex);
            const numberHeldByWorker = await numberHeldByCurrentWorker(deps.servicePool, pre.loginIndex);
            const plan = await drafts.checkDraftStart(client, { ...scope, numberHeldByMember, numberHeldByWorker });
            if (plan.kind === 'existing') return writeAnswer(plan.draft, true);
            const sealed = plan.kind === 'reopen' ? pre.own : pre.fresh;
            if (sealed === null) throw new drafts.RegistrationDraftChangedMeanwhileError();
            const draft = await audited(ctx, fieldWorkerId, sealed.sealedFor, plan.kind === 'reopen' ? 'reopened' : 'started', (auditId) =>
              drafts.applyDraftStart(client, plan, { ...scope, ...sealed, auditId }),
            );
            return writeAnswer(draft);
          } catch (err) {
            return mapDraftError(err);
          }
        },
      );
      return reply.code(out.existing ? 200 : 201).header('Cache-Control', 'no-store').send(out);
    },
  );

  // ── The sections (AC3) ─────────────────────────────────────────────────────────────────────────────────────────────────────

  /** `values`: checks the body, then the text to seal; the name too for `details`. It runs with no transaction open and may read. */
  function sectionRoute<B>(section: drafts.RegistrationDraftSection, body: ZodTypeAny, values: (b: B, pariwarId: ids.PariwarId) => Promise<{ text: string; personName?: string }>): void {
    r.put(`${BASE}/:draftId/${section}`, route(write(), { params: RegistrationDraftParams, body, response: { 200: RegistrationDraftWriteResponse } }), async (request, reply) => {
      const fieldWorkerId = workerOf(request);
      const draftId = draftOf(request);
      const out = await tenantWrite(
        request,
        (p, a) => `registration_draft.${section}:${p}:${a}:${fieldWorkerId}:${draftId}`,
        async (ctx): Promise<drafts.DraftSectionValue> => {
          const pariwarId = ids.pariwarId(ctx.pariwarId);
          const v = await values(request.body as B, pariwarId);
          const seal = (value: string) => drafts.sealDraftValue(value, { pariwarId, draftId }, deps.encryption);
          const ciphertext = await seal(v.text);
          return section === 'details' ? { section, ciphertext, personNameCiphertext: await seal(v.personName!) } : { section, ciphertext };
        },
        async (ctx, value): Promise<RegistrationDraftWriteResponse> => {
          try {
            const own = { pariwarId: ids.pariwarId(ctx.pariwarId), fieldWorkerId, draftId };
            await drafts.checkDraftSave(ctx.scopeTx.client, own);
            return writeAnswer(await audited(ctx, fieldWorkerId, draftId, `${section}_saved`, () => drafts.applyDraftSave(ctx.scopeTx.client, own, value)));
          } catch (err) {
            return mapDraftError(err);
          }
        },
      );
      return reply.header('Cache-Control', 'no-store').send(out);
    });
  }

  sectionRoute<RegistrationDraftDetailsBody>('details', DetailsBodySchema, (b) => {
    if (b.dateOfBirth > memberDomain.istToday(deps.clock())) {
      throw new ApiError(422, 'registration_draft.date_of_birth_invalid', 'The date of birth cannot be in the future');
    }
    return Promise.resolve({ text: b.dateOfBirth, personName: b.personName });
  });
  sectionRoute<RegistrationDraftWorkplaceBody>('workplace', WorkplaceBodySchema, async (b, pariwarId) => {
    const scopeTx = await openScopeTx(deps, pariwarId);
    try {
      await assertDraftWorkplace(scopeTx.tx, pariwarId, b, deps.clock());
    } finally {
      await closeScopeTx(scopeTx, false);
    }
    return { text: JSON.stringify(b) };
  });
  sectionRoute<RegistrationDraftDesignationBody>('designation', DesignationBodySchema, (b) => {
    const text = memberDomain.normaliseDesignationText(b.designation);
    if (!memberDomain.isValidDesignationText(text)) throw new ApiError(422, DESIGNATION_INVALID_CODE, 'That designation cannot be used');
    return Promise.resolve({ text });
  });
  sectionRoute<RegistrationDraftNomineesBody>('nominees', NomineesBodySchema, (b) => Promise.resolve({ text: JSON.stringify(b.nominees) }));

  // ── Stop (QE6) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

  r.post(`${BASE}/:draftId/stop`, route(write(), { params: RegistrationDraftParams, body: RegistrationDraftStopBody, response: { 200: RegistrationDraftWriteResponse } }), async (request, reply) => {
    const fieldWorkerId = workerOf(request);
    const draftId = draftOf(request);
    const nothing = { details: false, workplace: false, designation: false, nominees: false };
    const out = await tenantWrite(
      request,
      (p, a) => `registration_draft.stop:${p}:${a}:${fieldWorkerId}:${draftId}`,
      () => Promise.resolve(undefined),
      async (ctx): Promise<RegistrationDraftWriteResponse> => {
        try {
          const own = { pariwarId: ids.pariwarId(ctx.pariwarId), fieldWorkerId, draftId };
          const { draft, act } = await drafts.checkDraftStop(ctx.scopeTx.client, own);
          if (act !== 'none') await audited(ctx, fieldWorkerId, draftId, 'stopped', () => drafts.applyDraftStop(ctx.scopeTx.client, own, act));
          return writeAnswer({ ...draft, sections: nothing });
        } catch (err) {
          return mapDraftError(err);
        }
      },
    );
    return reply.header('Cache-Control', 'no-store').send(out);
  });

  // ── The list (AC4) ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  r.get(BASE, route(read(), { querystring: QuerySchema, response: { 200: RegistrationDraftsPage } }), async (request, reply) => {
    const scopeTx = request.scopeTx!;
    const fieldWorkerId = workerOf(request);
    const pariwarId = ids.pariwarId(scopeTx.pariwarId);
    const q = request.query as RegistrationDraftsQuery;
    try {
      const page = await drafts.pageOwnDrafts(scopeTx.client, {
        pariwarId,
        fieldWorkerId,
        ...(q.cursor === undefined ? {} : { cursor: q.cursor }),
        ...(q.limit === undefined ? {} : { limit: q.limit }),
      });
      await releaseHookTx(request); // before any KMS call
      const named = page.lines.filter((l) => l.personNameCiphertext !== null).map((l) => l.draftId);
      const out = await audit.withCompensatingAudit(deps.servicePool, {
        auditIntent: {
          pariwarId,
          actorId: request.requestContext.actorId!,
          actorRole: 'field_worker',
          action: 'registration_draft.list_read',
          // Whose name was shown is answerable from the line: 25 ids at most.
          resourceLocator: named.length === 0 ? `field_worker/${fieldWorkerId}` : `field_worker/${fieldWorkerId}/registration_draft/${named.join(',')}`,
          requestPayloadHash: payloadHash({ cursor: q.cursor ?? null, limit: q.limit ?? null, draft_ids: page.lines.map((l) => l.draftId) }),
          traceId: request.requestContext.traceId ?? null,
        },
        mutate: async () => {
          const names = await mapWithConcurrency(page.lines, DIRECTORY_DECRYPT_CONCURRENCY, (l) =>
            l.personNameCiphertext === null ? Promise.resolve(null) : drafts.openDraftValue(l.personNameCiphertext, { pariwarId, draftId: l.draftId }, deps.encryption),
          );
          return {
            items: page.lines.map((l, n) => ({
              draftId: l.draftId,
              state: l.state,
              personName: names[n] ?? null,
              startedAt: l.startedAt.toISOString(),
              expiresAt: l.expiresAt.toISOString(),
              sections: l.sections,
              text: l.text,
            })),
            nextCursor: page.nextCursor,
          };
        },
      });
      return reply.header('Cache-Control', 'no-store').send(out);
    } catch (err) {
      return mapDraftError(err);
    }
  });

  // ── The workplace picker's reads (F23) ─────────────────────────────────────────────────────────────────────────────────────

  r.get(`${BASE}/workplaces/districts`, route(read(), { querystring: DistrictsQuerySchema, response: { 200: WorkplaceDistrictsResponse } }), (request) =>
    readWorkplaceDistricts(request.scopeTx!.tx, ids.pariwarId(request.scopeTx!.pariwarId), request.query as WorkplaceDistrictsQuery),
  );
  r.get(`${BASE}/workplaces`, route(search(), { querystring: SearchQuerySchema, response: { 200: WorkplaceSearchResponse } }), (request) =>
    searchListedWorkplaces(request.scopeTx!.tx, ids.pariwarId(request.scopeTx!.pariwarId), request.query as WorkplaceSearchQuery),
  );
}
