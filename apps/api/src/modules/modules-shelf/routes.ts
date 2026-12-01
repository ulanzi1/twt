// THE MEMBER'S PARTNER OFFERS — the member routes (Story 12.3, Task 5; Decision `2026-12-01-538` QE5, QE13; G14, G15, G15b, G16).
//
// SEVEN routes under `/api/v1/member/offers`, every one member-session-gated (`requireMemberSession` — the Story 1.14 login wall covers
// them through the MEMBER_SESSION_GUARD tag; the partner-boundary spec requires it of `/partner-page`), rate-limited PER MEMBER
// (`perMemberKey`, `hook: 'preHandler'` so the member id is set first — [[project_rate_limit_prehandler_hook_order]]), and run at
// `logLevel: 'warn'` (QE13 — no `info` request line pairs the session member with a module id in the URL; R2 C's 90 days stay true in
// the logs, 12.5b KB-2). Both lists declare their 200 schema and a bounded `limit` (the forced-pagination spec — G15b). ⛔ An inbound
// partner route (I10).

import {
  MemberOfferCountsRequest,
  MemberOfferInterestFormResponse,
  MemberOfferInterestRequest,
  MemberOfferInterestResponse,
  MemberOfferInterestsQuery,
  MemberOfferInterestsResponse,
  MemberOfferPartnerPageRequest,
  MemberOfferPartnerPageResponse,
  MemberOffersQuery,
  MemberOffersResponse,
  MemberOfferWithdrawRequest,
  MemberOfferWithdrawResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createModulesShelfHandlers } from './handlers.js';

const TAG = 'member-offers';
export const MEMBER_OFFERS_BASE = '/api/v1/member/offers';
/** QE13 — every route here logs at `warn` and above only. */
export const MEMBER_OFFERS_LOG_LEVEL = 'warn';

const ModuleParams = z.object({ moduleId: z.string().uuid() }).strict();

export function registerModulesShelfRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createModulesShelfHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);
  const write: RouteRateLimit = { max: deps.config.writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  const read: RouteRateLimit = { max: deps.config.readRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  const logLevel = MEMBER_OFFERS_LOG_LEVEL;

  r.get(
    MEMBER_OFFERS_BASE,
    {
      schema: { querystring: MemberOffersQuery, response: { 200: MemberOffersResponse }, tags: [TAG] },
      config: { rateLimit: read },
      preHandler: [memberSession],
      logLevel,
    },
    h.shelf,
  );

  // Registered BEFORE the `:moduleId` routes so the static segments win (Fastify matches static first anyway).
  r.post(
    `${MEMBER_OFFERS_BASE}/counts`,
    {
      schema: { body: MemberOfferCountsRequest, tags: [TAG] },
      config: { rateLimit: write },
      preHandler: [memberSession],
      logLevel,
    },
    h.counts,
  );

  r.get(
    `${MEMBER_OFFERS_BASE}/interests`,
    {
      schema: { querystring: MemberOfferInterestsQuery, response: { 200: MemberOfferInterestsResponse }, tags: [TAG] },
      config: { rateLimit: read },
      preHandler: [memberSession],
      logLevel,
    },
    h.interests,
  );

  r.post(
    `${MEMBER_OFFERS_BASE}/interests/:moduleId/withdraw`,
    {
      schema: { params: ModuleParams, body: MemberOfferWithdrawRequest, response: { 200: MemberOfferWithdrawResponse }, tags: [TAG] },
      config: { rateLimit: write },
      preHandler: [memberSession],
      logLevel,
    },
    h.withdraw,
  );

  r.get(
    `${MEMBER_OFFERS_BASE}/:moduleId/interest-form`,
    {
      schema: { params: ModuleParams, response: { 200: MemberOfferInterestFormResponse }, tags: [TAG] },
      config: { rateLimit: read },
      preHandler: [memberSession],
      logLevel,
    },
    h.interestForm,
  );

  r.post(
    `${MEMBER_OFFERS_BASE}/:moduleId/interest`,
    {
      schema: { params: ModuleParams, body: MemberOfferInterestRequest, response: { 201: MemberOfferInterestResponse }, tags: [TAG] },
      config: { rateLimit: write },
      preHandler: [memberSession],
      logLevel,
    },
    h.interest,
  );

  r.post(
    `${MEMBER_OFFERS_BASE}/:moduleId/partner-page`,
    {
      schema: { params: ModuleParams, body: MemberOfferPartnerPageRequest, response: { 200: MemberOfferPartnerPageResponse }, tags: [TAG] },
      config: { rateLimit: write },
      preHandler: [memberSession],
      logLevel,
    },
    h.partnerPage,
  );
}
