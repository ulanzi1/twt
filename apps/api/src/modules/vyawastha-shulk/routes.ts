// Signup ₹110 Vyawastha Shulk routes — Story 3.6b (Task 6). The committed signup-fee member API surface.
//
// The routes under /api/v1/member/vyawastha-shulk (member-session-gated, token-bearer like the 3.5
// medical / 3.6a terms surfaces): POST /intent builds the UPI Intent URL, POST /confirm self-attests
// the UTR + runs the lock-in gate, GET /status reads the paid/lock-in view. Story 3.17 adds POST /submit
// ("Continue without paying" while the joining fee is optional); Story 3.8 the renewal routes; Story 3.19b
// GET /home-cards (may Home show the three fee cards). ALL require a member session — session-guarded (NOT
// public; NOT added to the login-wall allowlist, unlike 3.6a's /signup/create); /home-cards ALSO carries a
// per-member read rate limit (the only route here that does).

import {
  VyawasthaShulkConfirmRequest,
  VyawasthaShulkConfirmResponse,
  VyawasthaShulkHomeCardsResponse,
  VyawasthaShulkIntentResponse,
  VyawasthaShulkRenewalConfirmResponse,
  VyawasthaShulkRenewalStatusResponse,
  VyawasthaShulkStatusResponse,
  VyawasthaShulkSubmitRequest,
  VyawasthaShulkSubmitResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createVyawasthaShulkHandlers } from './handlers.js';

const VYAWASTHA_SHULK_TAG = 'member-vyawastha-shulk';
/** Story 3.19b (as `-542` QE10 sets for `home-sections`) — the home-cards read logs at `warn` and above only: ⛔ an `info` line
 * pairing a member with the answer. */
export const VYAWASTHA_SHULK_HOME_CARDS_LOG_LEVEL = 'warn';

export function registerVyawasthaShulkRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createVyawasthaShulkHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);

  r.post(
    '/api/v1/member/vyawastha-shulk/intent',
    {
      schema: { response: { 200: VyawasthaShulkIntentResponse }, tags: [VYAWASTHA_SHULK_TAG] },
      preHandler: [memberSession],
    },
    h.intent,
  );

  r.post(
    '/api/v1/member/vyawastha-shulk/confirm',
    {
      schema: {
        body: VyawasthaShulkConfirmRequest,
        response: { 200: VyawasthaShulkConfirmResponse },
        tags: [VYAWASTHA_SHULK_TAG],
      },
      preHandler: [memberSession],
    },
    h.confirm,
  );

  // Story 3.17 (DL3) — "Continue without paying": joining without a payment while the fee is optional. An
  // EMPTY strict body (the api-client sends `{}` on every non-GET); a body with any key is 400.
  r.post(
    '/api/v1/member/vyawastha-shulk/submit',
    {
      schema: {
        body: VyawasthaShulkSubmitRequest,
        response: { 200: VyawasthaShulkSubmitResponse },
        tags: [VYAWASTHA_SHULK_TAG],
      },
      preHandler: [memberSession],
    },
    h.submit,
  );

  r.get(
    '/api/v1/member/vyawastha-shulk/status',
    {
      schema: { response: { 200: VyawasthaShulkStatusResponse }, tags: [VYAWASTHA_SHULK_TAG] },
      preHandler: [memberSession],
    },
    h.status,
  );

  // Story 3.19b (Decision `2026-12-23-620` option A; `-621` DL1 A, DL2 A) — may Home show the three fee cards? ONE boolean.
  // `feeCards: false` ⇔ a death report stands against the member (`-620`). ⛔ Add a reason for `false` without a ruling — it would
  // hide fee cards from a member the Panel did not name. Session-guarded ⇒ the login-wall gate covers it; ⛔ on the public allowlist.
  // The `home-sections` shape (`member-home/routes.ts`): a per-member `read` rate limit (`hook: 'preHandler'` so the member id is set
  // first), `logLevel: 'warn'`, `private, no-store` (set in the handler). ⚠ `preHandler` is a FRESH array literal: the rate-limit
  // plugin pushes its own preHandler onto the route's array, so a shared array would collect every route's limiter.
  const read: RouteRateLimit = { max: deps.config.readRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  r.get(
    '/api/v1/member/vyawastha-shulk/home-cards',
    {
      schema: { response: { 200: VyawasthaShulkHomeCardsResponse }, tags: [VYAWASTHA_SHULK_TAG] },
      config: { rateLimit: read },
      preHandler: [memberSession],
      logLevel: VYAWASTHA_SHULK_HOME_CARDS_LOG_LEVEL,
    },
    h.homeCards,
  );

  // ── Story 3.8 — annual renewal surface (renewal-status read + renew intent/confirm) ──────────────
  // All member-session-gated (token-bearer), like the signup routes above — NOT login-wall-allowlisted.
  r.get(
    '/api/v1/member/vyawastha-shulk/renewal-status',
    {
      schema: { response: { 200: VyawasthaShulkRenewalStatusResponse }, tags: [VYAWASTHA_SHULK_TAG] },
      preHandler: [memberSession],
    },
    h.renewalStatus,
  );

  r.post(
    '/api/v1/member/vyawastha-shulk/renew/intent',
    {
      schema: { response: { 200: VyawasthaShulkIntentResponse }, tags: [VYAWASTHA_SHULK_TAG] },
      preHandler: [memberSession],
    },
    h.renewIntent,
  );

  r.post(
    '/api/v1/member/vyawastha-shulk/renew/confirm',
    {
      schema: {
        body: VyawasthaShulkConfirmRequest,
        response: { 200: VyawasthaShulkRenewalConfirmResponse },
        tags: [VYAWASTHA_SHULK_TAG],
      },
      preHandler: [memberSession],
    },
    h.renewConfirm,
  );
}
