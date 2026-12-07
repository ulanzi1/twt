// requireFieldWorkerSession / requireFieldWorkerToken — the field worker's gates (Story 13.3a, Task 2.5; AC2, AC3, AC5; I2, I3, I4).
//
// ⭐ `requireFieldWorkerSession` — every guarded worker route. Verifies the bearer JWT (the member key, algorithm pinned by the jwt plugin),
// requires `typ === 'field_worker_access'` (a member access token, a select token or anything else ⇒ 401 `auth.session_required` — I4),
// then opens the SCOPE TRANSACTION for the token's Pariwar and reads, in it, on EVERY request (I2 — no cache, no token claim):
//   · the link row for the token's worker id — it must name the token's principal and Pariwar;
//   · the principal's single `self` grant (`role = 'field_worker'`) — its `scope_value` must equal the token's worker id (I3);
//   · `field_workers.current_state` and `users.status`.
// A mismatch (no link, another principal, no grant, a grant for another worker) is 401 `auth.session_required` with an emit
// `field_worker_login.failure`; a worker who is not `active`, or a principal not `active`, is 403 `field_worker.not_active` with an emit
// `field_worker.session_refused` (`-555` Q2 A — the body carries no state and no reason). It then sets `request.scopeTx` (the root `onSend`
// commits it), `request.scopeGrants`, `requestContext.actorId` (the user id), `requestContext.pariwarId` and `request.fieldWorker`. The
// target of every worker route comes from HERE — ⛔ a path, query or body id (I3).
// ⭐ `requireFieldWorkerToken` — logout ONLY: signature and `typ` alone (⛔ scope transaction, ⛔ state read), so a suspended worker can
// still sign out. It assigns ⛔ `.pariwarId` (the reach fence's exact writer list names THIS file for the full guard's one assignment).
// Both are tagged `FIELD_WORKER_SESSION_GUARD` so `login-wall.spec.ts` (and `partner-boundary.spec.ts`'s copy) recognise them.
// ⛔ A feature flag (`governance_boundary.yaml`).

import type { rbac } from '@twt/domain';
import type { FastifyRequest, preHandlerHookHandler } from 'fastify';

import type { AppDeps } from '../../../context.js';
import { UnauthorizedError } from '../../../http-errors.js';
import { FIELD_WORKER_ACCESS_TYP } from '../../../plugins/jwt/index.js';
import type { FieldWorkerAccessClaims, MemberJwtClaims } from '../../../plugins/jwt/index.js';
import { closeScopeTx, openScopeTx } from '../../multi-tenant/scope-tx.js';
import { notActiveError } from '../field-worker/field-worker-auth.service.js';
import { readWorkerGuardFacts } from '../field-worker/field-worker-auth.repo.js';
import { emitAuthAudit } from './audit.js';

/** Marks a preHandler as a field-worker login wall (login-wall.spec.ts gate). */
export const FIELD_WORKER_SESSION_GUARD = Symbol('twt.requireFieldWorkerSession');

function tag(guard: preHandlerHookHandler): preHandlerHookHandler {
  Object.defineProperty(guard, FIELD_WORKER_SESSION_GUARD, { value: true, enumerable: false });
  return guard;
}

/** Verify the bearer and require a WORKER access token, or 401. */
async function verifyWorkerToken(request: FastifyRequest): Promise<FieldWorkerAccessClaims> {
  let payload: MemberJwtClaims & { iat: number; exp: number };
  try {
    payload = await request.jwtVerify<MemberJwtClaims & { iat: number; exp: number }>();
  } catch {
    throw new UnauthorizedError('Authentication required', 'auth.session_required');
  }
  if (payload.typ !== FIELD_WORKER_ACCESS_TYP) {
    throw new UnauthorizedError('Authentication required', 'auth.session_required');
  }
  return payload;
}

export function requireFieldWorkerSession(deps: AppDeps): preHandlerHookHandler {
  return tag(async function preHandler(request: FastifyRequest): Promise<void> {
    const token = await verifyWorkerToken(request);
    const scopeTx = await openScopeTx(deps, token.pariwar_id);
    try {
      const facts = await readWorkerGuardFacts(scopeTx.client, {
        userId: token.sub,
        fieldWorkerId: token.field_worker_id,
        pariwarId: token.pariwar_id,
      });
      const selfGrants = facts.grants.filter(
        (g) => g.role === 'field_worker' && g.scopeDimension === 'self' && g.pariwarId === token.pariwar_id,
      );
      const grant = selfGrants.length === 1 ? selfGrants[0]! : null;
      const consistent =
        facts.link !== null &&
        facts.link.userId === token.sub &&
        facts.link.pariwarId === token.pariwar_id &&
        grant !== null &&
        grant.scopeValue === token.field_worker_id &&
        facts.userStatus !== null &&
        facts.workerState !== null;
      if (!consistent) {
        emitAuthAudit(deps, request, 'field_worker_login.failure', {
          actorId: token.sub,
          pariwarId: token.pariwar_id,
          context: { reason: 'session_mismatch' },
          resourceLocator: `field_worker:${token.field_worker_id}`,
        });
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      if (facts.workerState !== 'active' || facts.userStatus !== 'active') {
        emitAuthAudit(deps, request, 'field_worker.session_refused', {
          actorId: token.sub,
          pariwarId: token.pariwar_id,
          context: { stage: 'request' },
          resourceLocator: `field_worker:${token.field_worker_id}`,
        });
        throw notActiveError();
      }
      request.scopeTx = scopeTx;
      request.scopeGrants = facts.grants.map((g) => ({
        pariwarId: g.pariwarId,
        role: g.role,
        scopeDimension: g.scopeDimension as rbac.ScopeDimension,
        scopeValue: g.scopeValue,
        grantId: g.id,
      }));
      request.requestContext.actorId = token.sub;
      request.requestContext.pariwarId = token.pariwar_id;
      request.fieldWorker = { fieldWorkerId: token.field_worker_id };
    } catch (err) {
      await closeScopeTx(scopeTx, false);
      throw err;
    }
  });
}

/** Logout's gate: a valid WORKER access token, nothing more (a suspended worker can still sign out — AC7). */
export function requireFieldWorkerToken(deps: AppDeps): preHandlerHookHandler {
  void deps;
  return tag(async function preHandler(request: FastifyRequest): Promise<void> {
    await verifyWorkerToken(request);
  });
}
