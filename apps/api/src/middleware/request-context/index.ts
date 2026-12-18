// request-context middleware (AC-5, Task 1.3) — §3 L3891 AsyncLocalStorage.
//
// At request entry it (1) takes the traceId Fastify derived (`genReqId` = `deriveRequestId`, Story 14.7a), (2) hydrates a request-context ALS
// store with `{ traceId, actorId?, pariwarId? }` so deep code (audit emit, error
// mapping) reads the context without threading it through every call, (3) mirrors
// it onto `request.requestContext`, and (4) populates the domain
// `encryptionContextStorage` with the admin-global encryption store so Tier-1
// encrypt/decrypt of the admin email works inside handlers (discharges D14-1.5(b)).
//
// Uses `enterWith` (not `run`) because a Fastify onRequest hook cannot wrap the
// whole request lifecycle in a callback — Fastify runs each request in its own
// async context, so `enterWith` sets the store for that context. The actorId is
// back-filled by the auth layer once the session resolves (the store object is
// mutated in place + re-entered).

import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

import { encryption } from '@twt/domain';
import type { FastifyReply, FastifyRequest, onRequestHookHandler } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ADMIN_EMAIL_FIELD_CLASS, ADMIN_GLOBAL_NAMESPACE } from '../../context.js';
import type { RequestContext } from '../../types.js';

/** The request-context AsyncLocalStorage — read by audit + error-mapping. */
export const requestContextStorage = new AsyncLocalStorage<RequestContext>();

/** Read the current request context (or undefined outside a request). */
export function getRequestContext(): RequestContext | undefined {
  return requestContextStorage.getStore();
}

export const TRACE_HEADER = 'x-request-id';

function sanitizeTraceId(value: string): string {
  // Keep only printable ASCII (0x20–0x7E); strips control chars and non-ASCII.
  return value.replace(/[^ -~]/g, '').slice(0, 128);
}

/**
 * THE request id derivation (Story 14.7a, DL2 A — N3: computed ONCE). Fastify calls it as `genReqId` before
 * `request.log` is created, so the logger binds it to every line of the request (ADR-0050 contract 1.2);
 * `requestContextHook` then reads `request.id`. Only a non-empty STRING header is used (Node joins a repeated
 * header into ONE string — `a, b` — and that string is used, as before; a header that arrives as an array is ignored);
 * it is sanitised to printable ASCII ≤128 chars, else a fresh UUID.
 */
export function deriveRequestId(incoming: unknown): string {
  return typeof incoming === 'string' && incoming.length > 0
    ? sanitizeTraceId(incoming) || randomUUID()
    : randomUUID();
}

/**
 * Build the onRequest hook bound to `deps`. The admin-global encryption store
 * (ADMIN_GLOBAL_NAMESPACE) is what the admin email blind-index + Tier-1 envelope
 * key on (Reconciliation R2 — admin identity is global, not Pariwar-scoped).
 */
export function requestContextHook(deps: AppDeps): onRequestHookHandler {
  return function onRequest(
    request: FastifyRequest,
    reply: FastifyReply,
    done: (err?: Error) => void,
  ): void {
    // Derived ONCE, by Fastify's `genReqId` (`deriveRequestId`) — the value the request logger is bound to (N3).
    const traceId = request.id;

    const ctx: RequestContext = { traceId };
    request.requestContext = ctx;
    requestContextStorage.enterWith(ctx);

    // Admin-identity encryption context (global namespace). Tier-1 admin-email
    // encrypt/decrypt + blindIndex run under this store inside handlers.
    encryption.encryptionContextStorage.enterWith({
      context: { pariwarId: ADMIN_GLOBAL_NAMESPACE, fieldClass: ADMIN_EMAIL_FIELD_CLASS },
      kms: deps.encryption.kms,
      kekRef: deps.encryption.kekRef,
      hmacKeyRef: deps.encryption.hmacKeyRef,
    });

    // Echo the correlation id so clients + the audit trail can stitch the request.
    void reply.header(TRACE_HEADER, traceId);
    done();
  };
}
