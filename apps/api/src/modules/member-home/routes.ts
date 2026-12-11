// Member home-screen read routes — Story 3.7 (Task 3). The committed lock-in home-widget API surface.
//
// ONE route under /api/v1/member (member-session-gated, token-bearer like the 3.5 medical / 3.6a terms
// / 3.6b vyawastha-shulk surfaces): GET /lock-in-status reads the lock-in clock for the home widget.
// Session-guarded → automatically covered by the Story 1.14 login-wall CI gate; NOT added to the
// allowlist (it is NOT public).

import {
  MemberHomeSectionsResponse,
  MemberIdentityCheckNoticeResponse,
  MemberJoiningNextStepResponse,
  MemberLockInStatusResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createMemberHomeHandlers } from './handlers.js';

const MEMBER_HOME_TAG = 'member-home';
/** Story 12.4 (QE10, I8) — the home-sections read logs at `warn` and above only: ⛔ an `info` line pairing a member with offers. */
export const MEMBER_HOME_SECTIONS_LOG_LEVEL = 'warn';

export function registerMemberHomeRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createMemberHomeHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);

  r.get(
    '/api/v1/member/lock-in-status',
    {
      schema: { response: { 200: MemberLockInStatusResponse }, tags: [MEMBER_HOME_TAG] },
      preHandler: [memberSession],
    },
    h.lockInStatus,
  );

  // Story 3.13a (DL5) — the member's own "could not confirm" notice: the closed reason code ONLY (N3). Session-guarded ⇒
  // the login-wall gate covers it; ⛔ on the public allowlist; ⛔ OpenAPI entry (`-509`, as `lock-in-status`).
  r.get(
    '/api/v1/member/identity-check-notice',
    {
      schema: { response: { 200: MemberIdentityCheckNoticeResponse }, tags: [MEMBER_HOME_TAG] },
      preHandler: [memberSession],
    },
    h.identityCheckNotice,
  );

  // Story 3.18 (DL3) — the step the member stopped at while joining (the Home "Finish joining" card). The `identity-check-notice`
  // route options: session-guarded ⇒ the login-wall gate covers it; ⛔ on the public allowlist; ⛔ rate limit (as there). Unlike the
  // two reads above it HAS an OpenAPI entry (DL3, like `/vyawastha-shulk/status`).
  r.get(
    '/api/v1/member/joining/next-step',
    {
      schema: { response: { 200: MemberJoiningNextStepResponse }, tags: [MEMBER_HOME_TAG] },
      preHandler: [memberSession],
    },
    h.joiningNextStep,
  );

  // Story 12.4 (Decision `2026-12-02-542` QE10) — is there an offers section on the member's home right now? ONE boolean. Session-
  // guarded ⇒ the login-wall gate covers it; ⛔ on the public allowlist; ⛔ OpenAPI entry (`-509`). The three things this module did
  // not have before: a per-member `read` rate limit (the `modules-shelf` shape — `hook: 'preHandler'` so the member id is set first),
  // `logLevel: 'warn'` (I8), and `private, no-store` (set in the handler). ⛔ under `/api/v1/member/offers` and ⛔ in `modules-shelf/`
  // (that module's file list is pinned — G9): the phone asks THIS before it may ask any offer route.
  const read: RouteRateLimit = { max: deps.config.readRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  r.get(
    '/api/v1/member/home-sections',
    {
      schema: { response: { 200: MemberHomeSectionsResponse }, tags: [MEMBER_HOME_TAG] },
      config: { rateLimit: read },
      preHandler: [memberSession],
      logLevel: MEMBER_HOME_SECTIONS_LOG_LEVEL,
    },
    h.homeSections,
  );
}
