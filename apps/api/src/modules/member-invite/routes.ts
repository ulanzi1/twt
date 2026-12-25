// Member invite routes — Story 13.7 (Task 3; AC5).
//
//   · POST /api/v1/member/invite-link — the session member's own link (created on first use), or `{ invite: null }`. A POST because the
//     first use writes; ⛔ Idempotency-Key (the unique row makes it repeatable, and ⛔ copy of a name may sit in the idempotency store —
//     Story 3.20's CR1-P1). The body is `{}`, strict: ⛔ anything about a recipient can be sent (I2).
//
// Session-guarded → covered by the Story 1.14 login-wall CI gate; ⛔ on the public allowlist. A per-MEMBER rate limit (`hook: 'preHandler'`
// so the member id is set first — [[project_rate_limit_prehandler_hook_order]]); `logLevel: 'warn'` (⛔ an `info` line per invite — I3, I4).

import { MemberInviteLinkRequest, MemberInviteLinkResponse } from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createMemberInviteHandlers } from './handlers.js';

const MEMBER_INVITE_TAG = 'member-invite';
export const MEMBER_INVITE_LOG_LEVEL = 'warn';

export function registerMemberInviteRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createMemberInviteHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberWrite: RouteRateLimit = { max: deps.config.writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };

  r.post(
    '/api/v1/member/invite-link',
    {
      schema: { body: MemberInviteLinkRequest, response: { 200: MemberInviteLinkResponse }, tags: [MEMBER_INVITE_TAG] },
      config: { rateLimit: memberWrite },
      preHandler: [requireMemberSession(deps)],
      logLevel: MEMBER_INVITE_LOG_LEVEL,
    },
    h.link,
  );
}
