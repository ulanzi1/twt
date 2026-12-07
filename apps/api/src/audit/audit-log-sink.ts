// Real audit sinks — Story 1.10 (Task 7.1 + 7.2, AC-7). The FR-47 tamper-evident
// hash-chain backends for the seams Story 1.8/1.9 left injectable:
//   - createAuditLogSink  → the AuthAuditSink (D2-1.9). Also carries the rbac
//     `onAuthorizationDenied` (D2-1.8) + `scope.change` (§2.5) emissions, which
//     already route through `deps.auditSink.emit`, so swapping this sink in
//     `createDeps` lights them up WITHOUT touching auth/rbac/middleware code.
//   - createKmsAuditHook  → KmsProvider.auditHook (D10-1.5): every KEK
//     wrap/unwrap + blind-index HMAC emits an audit line.
//
// Both map their event onto a @twt/domain `AuditEntryInput` and call
// `writeAuditEntry(servicePool, …)` — the advisory-lock global-chain writer.
//
// ⚠ NEVER throw into the request path. `writeAuditEntry` runs on the SERVICE pool
// (separate from the request's app-pool transaction) as fire-and-forget: the
// mapping is wrapped in try/catch and the async write's rejection is caught and
// structured-logged. (Durability note: the audit write is not awaited within the
// request lifecycle because the seam signatures are synchronous `void`; a future
// enhancement could thread an await through the request hooks. The off-site 6h
// mirror + the append-only chain remain the integrity backstop.)
//
// ⚠ NO secret material reaches these sinks by contract (AuthAuditEvent carries
// otp_hash never the code; EncryptionContext carries field-class/row-key never
// the plaintext/DEK). `requestPayloadHash` is the SHA-256 of the canonical-JSON
// of that non-secret context — never a raw payload.

import { createHash } from 'node:crypto';

import { audit, canonicalJsonStringify } from '@twt/domain';
import type pg from 'pg';

import type { AuthAuditEvent, AuthAuditSink } from './audit-sink.js';

const { writeAuditEntry } = audit;
type AuditEntryInput = audit.AuditEntryInput;

/** The nil-UUID sentinel for global / no-specific-tenant audit rows. */
const GLOBAL_AUDIT_PARIWAR = '00000000-0000-0000-0000-000000000000';

function sha256Hex(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

/**
 * SHA-256 of the canonical-JSON of a non-secret context object.
 * Falls back to sha256Hex('{}') if the context is non-canonicalizable (e.g. contains
 * a Date, Symbol, or BigInt), so the audit line is still written with a known-safe
 * hash rather than being silently dropped.
 */
function hashContext(context: unknown): string {
  try {
    return sha256Hex(canonicalJsonStringify(context ?? {}));
  } catch (err) {
    console.error(
      '[audit-log-sink] context not canonicalizable, using {} hash fallback',
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
    );
    return sha256Hex('{}');
  }
}

/**
 * `resourceLocator`'s runtime guard — Story 11a.3 code-review finding. The doc comment on
 * `AuthAuditEvent.resourceLocator` says "NON-PII-only" and "a short, caller-authored locator", but
 * nothing enforced it — a future emitter could put anything there, including exactly the PII the
 * hashing + this field's own default scheme exists to defend against. This does NOT detect PII —
 * that is undecidable from a bare string — but a LOCATOR-shaped allowlist (short, lowercase,
 * colon/dot/dash/underscore-delimited, no whitespace) rejects the shape a human name, email, phone
 * number, or free-text payload would take, which is the actual failure mode worth catching here.
 */
const RESOURCE_LOCATOR_PATTERN = /^[a-z0-9][a-z0-9:_.-]{0,127}$/;

/** HTTP-equivalent status for an auth event type. */
function statusForAuthEvent(type: AuthAuditEvent['type']): number {
  if (type === 'authz.denied') return 403;
  // Story 13.3a — a field worker who is not `active` is refused with 403 `field_worker.not_active` (I8).
  if (type === 'field_worker.session_refused') return 403;
  // Story 13.3a code review — a replayed rotated / revoked worker refresh token is ANSWERED 401 `auth.invalid_refresh`; without this the
  // theft-class line fell through to 200, so a query on `response_status >= 400` missed every worker token-reuse signal. (The member
  // `member_session.reuse_revoke` line has the same gap — pre-existing, not changed here.)
  if (type === 'field_worker_session.reuse_revoked') return 401;
  if (type === 'login.lockout') return 429;
  // A tripped rate limit maps to its HTTP-equivalent 429 (Story 1.14, AC-5).
  if (type === 'rate_limit.exceeded') return 429;
  // A honeypot hit returns a benign 200 to the bot (the trap looks like a normal
  // response so it does not tip off the scanner); the `abuse.honeypot` action is
  // what flags it as an abuse signal, not the status (Story 1.14, AC-4 — documented).
  if (type === 'abuse.honeypot') return 200;
  // A suspected-enumeration signal is a DETECTION, not a refusal: the request itself was served
  // normally (the rate limit is the enforcement, this is the signal — `2026-08-20-143` cl.4), so
  // the honest HTTP-equivalent is the 200 the visitor actually received. ⛔ Mapping it to 429 would
  // make the audit trail claim a throttle that did not happen.
  if (type === 'directory.abuse_suspected') return 200;
  if (type.endsWith('.failure')) return 401;
  return 200;
}

/** Map an AuthAuditEvent onto the canonical audit-row input. */
export function authEventToAuditInput(event: AuthAuditEvent): AuditEntryInput {
  return {
    // Admin auth is GLOBAL (pre-scope) — null pariwar maps to the nil sentinel.
    pariwarId: event.pariwarId ?? GLOBAL_AUDIT_PARIWAR,
    actorId: event.actorId,
    actorRole: (() => {
      const v = event.context?.['actorRole'];
      // Guard: empty string fails the writer's min(1) and > 128 chars fails max(128).
      // Both would cause writeAuditEntry to throw and drop the audit line silently.
      if (typeof v !== 'string' || v.length === 0 || v.length > 128) return null;
      return v;
    })(),
    action: event.type, // already a dotted lowercase resource.action
    // ⛔ The DEFAULT is unchanged and remains the rule: `user:<actorId|anonymous>`. The override is
    // opt-in, used today by exactly one emitter (the Story 11a.3 directory-abuse signal, which has
    // no actor to name), and is documented at `AuthAuditEvent.resourceLocator` as non-PII-only.
    // ⚠ Guarded, not trusted on comment alone: an override failing the locator-shape allowlist
    // falls back to the same safe default rather than being written as-is.
    resourceLocator: (() => {
      if (event.resourceLocator === undefined) return `user:${event.actorId ?? 'anonymous'}`;
      if (RESOURCE_LOCATOR_PATTERN.test(event.resourceLocator)) return event.resourceLocator;
      console.error(
        '[audit-log-sink] resourceLocator failed its locator-shape guard — falling back to the default rather than writing it as-is',
        JSON.stringify({ type: event.type }),
      );
      return `user:${event.actorId ?? 'anonymous'}`;
    })(),
    requestPayloadHash: hashContext(event.context),
    responseStatus: statusForAuthEvent(event.type),
    traceId: event.traceId ?? null,
  };
}

/**
 * The real AuthAuditSink (Story 1.10). Persists every privileged auth event as a
 * tamper-evident audit line. Never throws into the request path.
 */
export function createAuditLogSink(servicePool: pg.Pool): AuthAuditSink {
  return {
    emit(event: AuthAuditEvent): void {
      try {
        const input = authEventToAuditInput(event);
        void writeAuditEntry(servicePool, input).catch((err: unknown) => {
          console.error(
            '[audit-log-sink] failed to persist auth audit line',
            JSON.stringify({ type: event.type, error: errMessage(err) }),
          );
        });
      } catch (err) {
        // Mapping failure (e.g., a non-canonicalizable context) must not break
        // the request — log and drop.
        console.error(
          '[audit-log-sink] failed to map auth audit event',
          JSON.stringify({ type: event.type, error: errMessage(err) }),
        );
      }
    },
  };
}

// ── The KMS audit hook (D10-1.5) — MOVED to `@twt/domain` `audit` by Story 13.3a (Task 1.5) ───────────────────────────────────────
// `apps/jobs` had NO KMS audit hook (a jobs decrypt / HMAC wrote no system line), and apps cannot import apps; the field worker's
// login-index backfill must audit every decrypt and HMAC. A by-value copy would be a silent-drift hazard on the audit chain, so the
// mapper and the hook moved down VERBATIM (`packages/domain/src/audit/kms-audit-hook.ts`) and are re-exported here under their old
// names — every apps/api import is unchanged.
export const kmsEventToAuditInput = audit.kmsEventToAuditInput;
export const createKmsAuditHook = audit.createKmsAuditHook;

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
