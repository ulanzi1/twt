// Field-worker auth handlers — Story 13.3a (Tasks 2.1, 2.4; AC1, AC3, AC7). The worker's Pariwar choice, refresh and logout.
// The sign-in itself is the MEMBER verify (`2026-12-07-558`); its two worker branches call `completeFieldWorkerLogin` directly.
// Failure codes reuse the member strings exactly (the Errors table — there is no error-code registry); the ONE new code is
// `field_worker.not_active` (403).

import type {
  FieldWorkerSelectPariwarRequest,
  FieldWorkerSelectPariwarResponse,
  FieldWorkerTokenRefreshRequest,
  FieldWorkerTokenRefreshResponse,
} from '@twt/contracts';
import { ids } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../../context.js';
import { UnauthorizedError } from '../../../http-errors.js';
import { FIELD_WORKER_ACCESS_TYP, FIELD_WORKER_PARIWAR_SELECT_TYP } from '../../../plugins/jwt/index.js';
import type { FieldWorkerPariwarSelectClaims } from '../../../plugins/jwt/index.js';
import { emitAuthAudit } from '../shared/audit.js';
import * as memberRepo from '../member/member-auth.repo.js';
import * as repo from './field-worker-auth.repo.js';
import { completeFieldWorkerLogin, notActiveError, rotateFieldWorkerRefresh } from './field-worker-auth.service.js';

export function createFieldWorkerAuthHandlers(deps: AppDeps) {
  return {
    // ── POST /api/v1/field-worker/auth/otp/select-pariwar — the worker picks one of their `active` registrations ──
    async selectPariwar(request: FastifyRequest): Promise<FieldWorkerSelectPariwarResponse> {
      const body = request.body as FieldWorkerSelectPariwarRequest;
      let claims: FieldWorkerPariwarSelectClaims & { iat: number; exp: number };
      try {
        claims = request.server.jwt.verify<FieldWorkerPariwarSelectClaims & { iat: number; exp: number }>(body.selectToken);
      } catch {
        throw new UnauthorizedError('Invalid selection token', 'auth.invalid_select_token');
      }
      // ⛔ The member `pariwar_select` token (or any other) here — I4.
      if (claims.typ !== FIELD_WORKER_PARIWAR_SELECT_TYP) {
        throw new UnauthorizedError('Invalid selection token', 'auth.invalid_select_token');
      }
      // The chosen Pariwar comes from the BODY and is re-checked against the set RE-RESOLVED from the token's hash (I3) — `active` now.
      // ⭐ BRANDED ONCE, here (code review 2026-12-07): the body's `UuidString` accepts an UPPER-CASE uuid, SQL compares uuids case-
      // insensitively, and the audit writer hashes the id AS TYPED while Postgres stores it lower-case — so an unbranded upper-case id
      // wrote a chained row the integrity job could never verify. `ids.pariwarId` validates the shape and lower-cases it.
      const requestedPariwarId = ids.pariwarId(body.pariwarId);
      const registrations = await repo.resolveActiveWorkerRegistrations(deps.servicePool, claims.sub);
      const chosen = registrations.find((r) => r.pariwarId === requestedPariwarId);
      if (!chosen) {
        // Not in the live set: never listed, or it left `active` since the verify. The jti is NOT burned (a retry may pick another).
        const listedButNotActive = await repo.isListedButNotActive(deps.servicePool, claims.sub, requestedPariwarId);
        if (listedButNotActive) {
          emitAuthAudit(deps, request, 'field_worker.session_refused', {
            pariwarId: requestedPariwarId,
            context: { stage: 'select' },
          });
          throw notActiveError();
        }
        emitAuthAudit(deps, request, 'field_worker_login.failure', { context: { reason: 'invalid_pariwar_selection' } });
        throw new UnauthorizedError('Invalid Pariwar selection', 'auth.invalid_select');
      }
      const consume = await memberRepo.consumeFieldWorkerPariwarSelect(deps.pool, claims.jti, deps.clock());
      if (consume !== 'consumed') {
        emitAuthAudit(deps, request, 'field_worker_login.failure', {
          context: {
            reason: consume === 'already' ? 'pariwar_select_replayed' : 'pariwar_select_unknown',
            ...(claims.masked_mobile ? { masked_mobile: claims.masked_mobile } : {}),
          },
        });
        throw new UnauthorizedError('Selection token already used', 'auth.select_token_consumed');
      }
      return completeFieldWorkerLogin(deps, request, chosen, { deviceId: claims.device_id, maskedMobile: claims.masked_mobile });
    },

    // ── POST /api/v1/field-worker/auth/token/refresh — rotate-on-use, the state re-checked (I2) ──
    async tokenRefresh(request: FastifyRequest): Promise<FieldWorkerTokenRefreshResponse> {
      const body = request.body as FieldWorkerTokenRefreshRequest;
      const result = await rotateFieldWorkerRefresh(deps, request.server, body.refreshToken, deps.clock());
      if (!result.ok) {
        if (result.reason === 'reuse') {
          emitAuthAudit(deps, request, 'field_worker_session.reuse_revoked', {
            actorId: result.userId,
            pariwarId: result.pariwarId,
            context: { device_id: result.deviceId },
            resourceLocator: `field_worker:${result.fieldWorkerId}`,
          });
          throw new UnauthorizedError('Invalid refresh token', 'auth.invalid_refresh');
        }
        if (result.reason === 'not_active') {
          emitAuthAudit(deps, request, 'field_worker.session_refused', {
            actorId: result.userId,
            pariwarId: result.pariwarId,
            context: { stage: 'refresh', device_id: result.deviceId },
            resourceLocator: `field_worker:${result.fieldWorkerId}`,
          });
          throw notActiveError();
        }
        if (result.reason === 'concurrent') {
          throw new UnauthorizedError('Refresh already in progress', 'auth.refresh_concurrent');
        }
        emitAuthAudit(deps, request, 'field_worker_session.refresh.failure', { context: { reason: result.reason } });
        throw new UnauthorizedError('Invalid refresh token', 'auth.invalid_refresh');
      }
      emitAuthAudit(deps, request, 'field_worker_session.refresh', {
        actorId: result.userId,
        pariwarId: result.pariwarId,
        context: { device_id: result.deviceId },
        resourceLocator: `field_worker:${result.fieldWorkerId}`,
      });
      return result.session;
    },

    // ── POST /api/v1/field-worker/auth/logout — revoke THIS phone's chain (a token-only gate: a suspended worker can sign out) ──
    async logout(request: FastifyRequest, reply: FastifyReply): Promise<void> {
      const user = request.user;
      if (user?.typ === FIELD_WORKER_ACCESS_TYP) {
        const revoked = await repo.revokeWorkerDeviceChain(deps.pool, user.sub, user.device_id, deps.clock());
        emitAuthAudit(deps, request, 'field_worker_session.logout', {
          actorId: user.sub,
          pariwarId: user.pariwar_id,
          context: { device_id: user.device_id, revoked },
          resourceLocator: `field_worker:${user.field_worker_id}`,
        });
      }
      void reply.status(204).send();
    },
  };
}
