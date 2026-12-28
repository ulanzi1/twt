// The person's four routes of a registration a field worker started for them — Story 13.9 (Task 5). Each: the member session guard and a per-MEMBER
// limit (`hook: 'preHandler'`, or the key falls back to the IP). `no-store` on all: a name, a date of birth and nominees are in the read.
// ⛔ The switch here (TR9): it stops new drafts only.

import {
  MemberRegistrationDraft,
  RegistrationDraftAcceptResponse,
  RegistrationDraftActBody,
  RegistrationDraftDeleteResponse,
} from '@twt/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import type { ZodTypeAny } from 'zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createRegistrationDraftHandlers } from './handlers.js';

const BASE = '/api/v1/member/registration-draft';

export function registerRegistrationDraftModule(app: FastifyInstance, deps: AppDeps): void {
  const h = createRegistrationDraftHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);
  const limit = (max: number): RouteRateLimit => ({ max, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' });

  r.get(
    BASE,
    { schema: { response: { 200: MemberRegistrationDraft }, tags: ['member-signup'] }, config: { rateLimit: limit(deps.config.readRateMax) }, preHandler: [memberSession] },
    async (request, reply) => reply.header('Cache-Control', 'no-store').send(await h.read(request)),
  );

  const act = (path: string, response: ZodTypeAny, handler: (request: FastifyRequest) => Promise<unknown>): void => {
    r.post(
      `${BASE}/${path}`,
      { schema: { body: RegistrationDraftActBody, response: { 200: response }, tags: ['member-signup'] }, config: { rateLimit: limit(deps.config.writeRateMax) }, preHandler: [memberSession] },
      async (request, reply) => reply.header('Cache-Control', 'no-store').send(await handler(request)),
    );
  };
  act('accept', RegistrationDraftAcceptResponse, h.accept);
  act('not-me', RegistrationDraftDeleteResponse, h.notMe);
  act('dismiss', RegistrationDraftDeleteResponse, h.dismiss);
}
