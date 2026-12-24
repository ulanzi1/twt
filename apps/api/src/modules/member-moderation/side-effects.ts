// Member-moderation SIDE EFFECTS — extracted from `handlers.ts` by Story 6.22d (Task 6, DL6 A: "extract, ⛔ copy") so the fraud
// register's imposing act (`fraud-register/handlers.ts`) writes the SAME audit line and enqueues the SAME notice as `performAction`
// for every membership it ends — each call naming its OWN Pariwar and member (the ban ends memberships in several Pariwars).
//
// Behaviour is UNCHANGED (zero-change extraction, pinned first by `moderation-notice-enqueue.spec.ts`; `member-moderation.spec.ts`
// pins the audit action + `sha256("<action>:<memberId>")`, `moderation-auth-effects.spec.ts` the session revocation):
//   · `resolveModerationActorDisplay` — the R5 display snapshot, fail-closed (⛔ fallback);
//   · `emitModerationAudit`          — the fire-and-forget Story 1.10 chain line; ⛔ the rationale (AC4);
//   · `enqueueModerationNotice`      — the best-effort post-commit member notice (AC8; apps/jobs fans it out);
//   · `moderationAuditPayloadHash`   — `sha256(action:memberId)`.

import { createHash } from 'node:crypto';

import { audit, type ids, member as memberDomain } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError } from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';

type ModerationAction = memberDomain.moderation.ModerationAction;

/** The Story 1.10 audit action per moderation action (AC4). */
export const MODERATION_AUDIT_ACTIONS = {
  suspend: 'member_moderation.suspended',
  terminate: 'member_moderation.terminated',
  restore: 'member_moderation.restored',
} as const satisfies Record<ModerationAction, string>;

/** Who acted, on which member, in which Pariwar — ONE per audit line / notice (a ban builds one per membership). */
export interface ModerationActorContext {
  actorId: string;
  pariwarId: ids.PariwarId;
  memberId: ids.MemberId;
  actorDisplay: string;
  traceId: string;
}

/** The R5 display snapshot from `users.display_name` — ⚠ NO fallback: a missing name BLOCKS the action (AC4). */
export async function resolveModerationActorDisplay(deps: AppDeps, actorId: string): Promise<string> {
  const actorDisplay = await getDisplayName(deps.pool, actorId);
  if (actorDisplay === null) throw new AdminDisplayNameMissingError(actorId);
  return actorDisplay;
}

/** Fire-and-forget action audit (Story 1.10 global chain) — never throws into the request path. */
export function emitModerationAudit(deps: AppDeps, ctx: ModerationActorContext, action: ModerationAction, status: number): void {
  const input: audit.AuditEntryInput = {
    pariwarId: ctx.pariwarId,
    actorId: ctx.actorId,
    actorRole: null,
    action: MODERATION_AUDIT_ACTIONS[action],
    resourceLocator: memberDomain.moderation.moderationResourceLocator(ctx.memberId),
    // ⚠ The RATIONALE is NEVER audited (AC4). Digest the non-secret action + member id only.
    requestPayloadHash: moderationAuditPayloadHash(action, ctx.memberId),
    responseStatus: status,
    traceId: ctx.traceId,
  };
  void audit.writeAuditEntry(deps.servicePool, input).catch((err: unknown) => {
    getLogger().error({ component: 'member-moderation-audit', action, err }, 'failed to persist action audit line');
  });
}

/**
 * Best-effort post-commit member notice (AC8). apps/api ENQUEUES; the apps/jobs worker owns the
 * fan-out — apps/api must NEVER call `fanOutAlertToMembers` (the 10.4 crypto boundary: the
 * fan-out needs MEMBER Tier-1 crypto, this request path carries ADMIN-identity keys).
 * A failed enqueue LOGS and heals; it never fails the committed action.
 */
export function enqueueModerationNotice(
  deps: AppDeps,
  request: FastifyRequest,
  ctx: ModerationActorContext,
  input: { moderationActionId: string; action: ModerationAction; reasonCode: string },
): void {
  const queue = deps.moderationNotifyQueue;
  if (!queue) {
    request.log.info(
      { member_id: ctx.memberId, action: input.action },
      'member-moderation: notify queue not wired; notice skipped',
    );
    return;
  }
  void queue
    .enqueueModerationNotice({
      moderationActionId: input.moderationActionId,
      memberId: ctx.memberId,
      pariwarId: ctx.pariwarId,
      action: input.action,
      reasonCode: input.reasonCode,
      requestId: ctx.traceId,
      actorId: ctx.actorId,
      traceId: ctx.traceId,
    })
    .catch((err: unknown) => {
      request.log.warn({ err }, 'member-moderation: notice enqueue failed (action stands)');
    });
}

/**
 * The Story 1.10 `request_payload_hash` for a moderation action — `sha256(action:memberId)`, the
 * `banners/handlers.ts:277` helper verbatim.
 *
 * ⚠ The RATIONALE is deliberately NOT an input. Hashing it would put a (weakly) member-identifying
 * digest of Tier-1 free text into the audit chain, which AC4 forbids: "the rationale is NEVER
 * audited". The action + member id are the non-secret facts an auditor needs.
 */
export function moderationAuditPayloadHash(action: string, memberId: string): string {
  return createHash('sha256').update(`${action}:${memberId}`, 'utf8').digest('hex');
}
