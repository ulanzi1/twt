// Member invite module barrel — Story 13.7 (Task 3; AC5; Decision 2026-12-25-640).
//
// ONE member-session-gated route, POST /api/v1/member/invite-link: the session member's own invite link for a message they send from their
// own phone. Wired into server.ts next to registerMemberLanguageModule. ⛔ RBAC key (member routes are `requireMemberSession`-gated), ⛔
// events_log event (⛔ a lifecycle fact), ⛔ repo file (the domain's `member/invite-link.ts` is the ONE writer).

import type { FastifyInstance } from 'fastify';

import type { AppDeps } from '../../context.js';
import { registerMemberInviteRoutes } from './routes.js';

/** The alarm name jobs already uses for the same bad base (`claim-peer-mesh-requests.ts`) — one name for the operator to look for. */
export const INVITE_LINKS_BASE_INVALID_ALARM = 'config:app_links_base_url_invalid';

export function registerMemberInviteModule(app: FastifyInstance, deps: AppDeps): void {
  // Review round 2 (CR2-P8) — the switch is ON but there is ⛔ usable base: every member gets `{ invite: null }` (QE10 A — ⛔ a boot failure,
  // on purpose), and until now ⛔ line said so. ONE warn line at start. ⛔ The raw value in it (a bad base may hold credentials).
  const { enabled, origin } = deps.config.inviteLinks;
  if (enabled && origin === null) {
    app.log.warn(
      { alarm: INVITE_LINKS_BASE_INVALID_ALARM },
      'member-invite: INVITE_LINKS_ENABLED is 1 but APP_LINKS_BASE_URL is unset or is not a bare https origin — invite links stay OFF',
    );
  }
  registerMemberInviteRoutes(app, deps);
}
