// Field-worker auth service — Story 13.3a (Tasks 2.3, 2.4; AC1, AC3, AC7; I2, I7, I8; TR28).
//
// ⭐ COMPLETING a worker sign-in (`completeFieldWorkerLogin`) — called by the member verify (one `active` registration) and by the worker's
// Pariwar choice. In ONE scope transaction for the worker's Pariwar:
//   1. `pg_advisory_xact_lock` for the worker FIRST (TR28 — two first sign-ins at once leave ONE `users` row, ONE link, ONE grant);
//   2. the worker's state (`mayUseWorkerApp`, else 403 `field_worker.not_active` — a registration that left `active` between resolving
//      and this lock) and the link (an existing principal whose `users.status` is not `active` is refused the same way — I2);
//   3. inside `audit.withCompensatingAudit` (I8 — ONE chained `field_worker.session_started` line per sign-in, the registration pattern):
//      the principal if absent (`users` with `identity_type` SET EXPLICITLY, the link, the ONE `self` grant), then COMMIT as `mutate`'s last
//      statement; the `users.id` is minted BEFORE the wrapper so the intent line names the actor;
//   4. AFTER the commit: the refresh row on `deps.pool` (the member `issueFullSession` shape) and the access token (`typ:
//      'field_worker_access'`, with `device_id`). If the refresh insert fails: 500, the principal stays (the next sign-in reuses it), and
//      an emit `field_worker_login.failure` (`session_issuance_error`) follows the already-written `session_started` line.
// ⛔ `requestContext.pariwarId` is never assigned here (the reach fence — TR1): `pariwarId` is passed to `openScopeTx` and the emits.
// ⛔ A device cap (members have one; a worker may be signed in on more than one phone, each with its own chain — AC7).
// ⛔ Zero Tier-1 decrypts; zero HMACs (I7).

import { createHash, randomUUID } from 'node:crypto';

import type { FieldWorkerFullSession } from '@twt/contracts';
import { audit, canonicalJsonStringify, fieldWorker } from '@twt/domain';
import type { FastifyInstance, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../../context.js';
import { ForbiddenError } from '../../../http-errors.js';
import { FIELD_WORKER_ACCESS_TYP } from '../../../plugins/jwt/index.js';
import { closeScopeTx, openScopeTx } from '../../multi-tenant/scope-tx.js';
import { emitAuthAudit } from '../shared/audit.js';
import { generateRefreshToken, hashToken } from '../member/tokens.js';
import * as repo from './field-worker-auth.repo.js';

/** The ONE new error code (I2): no state, no reason — the phone shows the Panel's neutral line (`-555` Q2 A). */
export const FIELD_WORKER_NOT_ACTIVE = 'field_worker.not_active';

export function notActiveError(): ForbiddenError {
  return new ForbiddenError('You cannot sign in', FIELD_WORKER_NOT_ACTIVE);
}

const ms2s = (ms: number): number => Math.max(1, Math.floor(ms / 1000));

/** Sign a worker ACCESS token (the member key — `-554` item 3). */
export function signFieldWorkerAccessToken(
  app: FastifyInstance,
  claims: { userId: string; fieldWorkerId: string; pariwarId: string; deviceId: string },
  ttlMs: number,
): string {
  return app.jwt.sign(
    {
      typ: FIELD_WORKER_ACCESS_TYP,
      sub: claims.userId,
      field_worker_id: claims.fieldWorkerId,
      pariwar_id: claims.pariwarId,
      device_id: claims.deviceId,
    },
    { expiresIn: ms2s(ttlMs) },
  );
}

function sessionStartedHash(fieldWorkerId: string, deviceId: string): string {
  return createHash('sha256').update(canonicalJsonStringify({ field_worker_id: fieldWorkerId, device_id: deviceId }), 'utf8').digest('hex');
}

/** Mint the refresh row (deps.pool) and the access token for a principal — the session's wire shape. */
export async function issueFieldWorkerSession(
  deps: AppDeps,
  app: FastifyInstance,
  p: { userId: string; fieldWorkerId: string; pariwarId: string; deviceId: string },
  now: Date,
): Promise<FieldWorkerFullSession> {
  const { token: refreshToken, tokenHash } = generateRefreshToken();
  await repo.insertWorkerRefreshToken(deps.pool, {
    userId: p.userId,
    fieldWorkerId: p.fieldWorkerId,
    pariwarId: p.pariwarId,
    deviceId: p.deviceId,
    tokenHash,
    expiresAt: new Date(now.getTime() + deps.config.memberRefreshTtlMs),
  });
  const accessToken = signFieldWorkerAccessToken(app, p, deps.config.memberAccessTtlMs);
  return {
    sessionType: 'field_worker_session',
    accessToken,
    accessTokenExpiresAt: new Date(now.getTime() + deps.config.memberAccessTtlMs).toISOString(),
    refreshToken,
    deviceId: p.deviceId,
    fieldWorkerId: p.fieldWorkerId,
    pariwarId: p.pariwarId,
  };
}

/** Complete a worker's sign-in for ONE registration (see the header). Throws 403 `field_worker.not_active` when it may not. */
export async function completeFieldWorkerLogin(
  deps: AppDeps,
  request: FastifyRequest,
  registration: { fieldWorkerId: string; pariwarId: string },
  device: { deviceId: string; maskedMobile?: string | undefined },
): Promise<FieldWorkerFullSession> {
  const { fieldWorkerId, pariwarId } = registration;
  let userId: string = randomUUID();
  const scopeTx = await openScopeTx(deps, pariwarId);
  try {
    await repo.lockWorkerLogin(scopeTx.client, fieldWorkerId);
    const state = await repo.readWorkerState(scopeTx.client, pariwarId, fieldWorkerId);
    const link = await repo.findWorkerLogin(scopeTx.client, fieldWorkerId);
    if (state === null || !fieldWorker.mayUseWorkerApp(state as fieldWorker.FieldWorkerState) || (link !== null && link.userStatus !== 'active')) {
      emitAuthAudit(deps, request, 'field_worker.session_refused', {
        actorId: link?.userId ?? null,
        pariwarId,
        context: { stage: 'sign_in' },
        resourceLocator: `field_worker:${fieldWorkerId}`,
      });
      throw notActiveError();
    }
    if (link !== null) userId = link.userId;

    await audit.withCompensatingAudit(deps.servicePool, {
      auditIntent: {
        pariwarId,
        actorId: userId,
        actorRole: 'field_worker',
        action: 'field_worker.session_started',
        resourceLocator: `field_worker/${fieldWorkerId}`,
        requestPayloadHash: sessionStartedHash(fieldWorkerId, device.deviceId),
        traceId: request.requestContext.traceId ?? null,
      },
      mutate: async () => {
        if (link === null) {
          await repo.insertWorkerPrincipal(scopeTx.client, { userId, fieldWorkerId, pariwarId });
        }
        await repo.ensureWorkerSelfGrant(scopeTx.client, { userId, fieldWorkerId, pariwarId });
        await closeScopeTx(scopeTx, true); // COMMIT — the LAST statement of `mutate` (a failed COMMIT writes the compensating line)
      },
    });
  } finally {
    await closeScopeTx(scopeTx, false); // a no-op after the commit
  }

  try {
    return await issueFieldWorkerSession(deps, request.server, { userId, fieldWorkerId, pariwarId, deviceId: device.deviceId }, deps.clock());
  } catch (err) {
    emitAuthAudit(deps, request, 'field_worker_login.failure', {
      actorId: userId,
      pariwarId,
      context: { reason: 'session_issuance_error', ...(device.maskedMobile ? { masked_mobile: device.maskedMobile } : {}) },
      resourceLocator: `field_worker:${fieldWorkerId}`,
    });
    throw err;
  }
}

export type WorkerRotateResult =
  | { ok: true; session: FieldWorkerFullSession; userId: string; fieldWorkerId: string; pariwarId: string; deviceId: string }
  | { ok: false; reason: 'unknown' | 'expired' | 'concurrent' }
  | { ok: false; reason: 'reuse' | 'not_active'; userId: string; fieldWorkerId: string; pariwarId: string; deviceId: string };

/**
 * Rotate-on-use refresh (AC7; F5's member shape, in `field_worker_refresh_tokens`): the member TTL, absolute cap and race grace; a
 * rotated / revoked token presented again ⇒ the (user, device) chain is revoked. ⭐ I2: the worker's state and the principal's status are
 * re-checked on the BYPASSRLS `servicePool`; a refusal REVOKES the chain and answers `not_active` (the handler's 403).
 */
export async function rotateFieldWorkerRefresh(deps: AppDeps, app: FastifyInstance, refreshTokenPlain: string, now: Date): Promise<WorkerRotateResult> {
  const tokenHash = hashToken(refreshTokenPlain);
  const row = await repo.findWorkerRefreshTokenByHash(deps.pool, tokenHash);
  if (!row) return { ok: false, reason: 'unknown' };
  const who = { userId: row.userId, fieldWorkerId: row.fieldWorkerId, pariwarId: row.pariwarId, deviceId: row.deviceId };

  if (row.revokedAt !== null || row.rotatedAt !== null) {
    await repo.revokeWorkerDeviceChain(deps.pool, row.userId, row.deviceId, now);
    return { ok: false, reason: 'reuse', ...who };
  }
  if (row.expiresAt.getTime() <= now.getTime()) return { ok: false, reason: 'expired' };
  if (now.getTime() - row.createdAt.getTime() > deps.config.memberRefreshAbsoluteMs) {
    await repo.revokeWorkerDeviceChain(deps.pool, row.userId, row.deviceId, now);
    return { ok: false, reason: 'expired' };
  }

  const standing = await repo.readWorkerSessionStanding(deps.servicePool, row);
  if (
    !standing.linked ||
    standing.workerState === null ||
    !fieldWorker.mayUseWorkerApp(standing.workerState as fieldWorker.FieldWorkerState) ||
    standing.userStatus !== 'active'
  ) {
    await repo.revokeWorkerDeviceChain(deps.pool, row.userId, row.deviceId, now);
    return { ok: false, reason: 'not_active', ...who };
  }

  const rotated = await repo.markWorkerRefreshTokenRotated(deps.pool, row.id, now);
  if (!rotated) {
    const after = await repo.findWorkerRefreshTokenByHash(deps.pool, tokenHash);
    if (
      after &&
      after.rotatedAt !== null &&
      after.revokedAt === null &&
      now.getTime() - after.rotatedAt.getTime() <= deps.config.memberRefreshRaceGraceMs
    ) {
      return { ok: false, reason: 'concurrent' };
    }
    await repo.revokeWorkerDeviceChain(deps.pool, row.userId, row.deviceId, now);
    return { ok: false, reason: 'reuse', ...who };
  }

  const session = await issueFieldWorkerSession(deps, app, who, now);
  return { ok: true, session, ...who };
}
