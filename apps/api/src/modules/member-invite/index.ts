// Member invite module barrel — Story 13.7 (Task 3; AC5; Decision 2026-12-25-640).
//
// ONE member-session-gated route, POST /api/v1/member/invite-link: the session member's own invite link for a message they send from their
// own phone. Wired into server.ts next to registerMemberLanguageModule. ⛔ RBAC key (member routes are `requireMemberSession`-gated), ⛔
// events_log event (⛔ a lifecycle fact), ⛔ repo file (the domain's `member/invite-link.ts` is the ONE writer).

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerMemberInviteRoutes } from './routes.js';

export function registerMemberInviteModule(app: FastifyInstance, deps: AppDeps): void {
  registerMemberInviteRoutes(app, deps);
}
