// Field-worker auth routes — Story 13.3a (Task 2.1; AC2). Under `/api/v1/field-worker/auth/…`. The sign-in is the MEMBER login
// (`2026-12-07-558`): ⛔ a worker OTP request route, ⛔ a worker verify route.
//   · PUBLIC (pre-session; on the login-wall allow-list): `otp/select-pariwar` (holds a worker select token) and `token/refresh` (holds an
//     opaque refresh token). Both carry the member OTP routes' per-IP limit (the `MEMBER_OTP_IP_RATE` shape).
//   · `logout` — `requireFieldWorkerToken` (signature + `typ` only), 204. It declares NO body schema, so a request with no content-type and
//     no body is accepted (TR18) — ⚠ but a JSON content-type with an EMPTY body is Fastify's own 400 (`FST_ERR_CTP_EMPTY_JSON_BODY`, before
//     any hook; code review 2026-12-07). The shipped client sends `{}`. `field-worker-sign-in.spec.ts` ("TR18") pins all three shapes.

import {
  FieldWorkerSelectPariwarRequest,
  FieldWorkerSelectPariwarResponse,
  FieldWorkerTokenRefreshRequest,
  FieldWorkerTokenRefreshResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../../context.js';
import { requireFieldWorkerToken } from '../shared/field-worker-session-guard.js';
import { createFieldWorkerAuthHandlers } from './field-worker-auth.handlers.js';

const TAG = 'field-worker-auth';

export function registerFieldWorkerAuthRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createFieldWorkerAuthHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const IP_RATE = { max: deps.config.loginRateMax, timeWindow: '1 minute' } as const;

  r.post(
    '/api/v1/field-worker/auth/otp/select-pariwar',
    {
      schema: { body: FieldWorkerSelectPariwarRequest, response: { 200: FieldWorkerSelectPariwarResponse }, tags: [TAG] },
      config: { rateLimit: IP_RATE },
    },
    h.selectPariwar,
  );

  r.post(
    '/api/v1/field-worker/auth/token/refresh',
    {
      schema: { body: FieldWorkerTokenRefreshRequest, response: { 200: FieldWorkerTokenRefreshResponse }, tags: [TAG] },
      config: { rateLimit: IP_RATE },
    },
    h.tokenRefresh,
  );

  app.post('/api/v1/field-worker/auth/logout', { schema: { hide: true }, preHandler: [requireFieldWorkerToken(deps)] }, h.logout);
}
