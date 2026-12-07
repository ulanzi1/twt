// The KMS audit hook (D10-1.5) — every KEK wrap / unwrap and blind-index HMAC writes a system-actor line on the hash chain.
//
// ⭐ MOVED HERE VERBATIM from `apps/api/src/audit/audit-log-sink.ts` by Story 13.3a (Task 1.5). `apps/jobs` had NO KMS audit hook, so a
// jobs decrypt or HMAC wrote no system line; the field worker's login-index backfill (`apps/jobs`) must audit each one (`2026-12-07-557`
// item 3). Apps cannot import apps, and a by-value copy would be a silent-drift hazard on the audit chain — so the mapper and the hook live
// here and BOTH apps install the same one (apps/api re-exports them under their old names; no apps/api import moved).
//
// ⚠ NEVER throws into the caller: the hook is synchronous `void`, the write runs fire-and-forget on the pool it was given, and a mapping
// or write failure is logged and dropped. ⚠ NO secret reaches it by contract (`KmsAuditContext` carries a field class and a row key,
// never a plaintext or a DEK). A one-shot CLI that installs it must let the in-flight writes settle before it ends its pool.

import { createHash } from 'node:crypto';

import type pg from 'pg';

import { canonicalJsonStringify } from '../canonical-json.js';
import type { KmsAuditContext, KmsKeyRef, KmsProvider } from '../encryption/kms-provider.js';
import { writeAuditEntry, type AuditEntryInput } from './write.js';

function sha256Hex(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

/** SHA-256 of the canonical-JSON of a non-secret context ('{}' on a non-canonicalizable one — the line is still written). */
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

type KmsOp = 'encryptDek' | 'decryptDek' | 'computeHmac';

const KMS_OP_ACTION: Record<KmsOp, string> = {
  encryptDek: 'kms.encrypt_dek',
  decryptDek: 'kms.decrypt_dek',
  computeHmac: 'kms.compute_hmac',
};

const BATCH_PURPOSE = /^[a-z][a-z0-9_]{0,63}$/;

/**
 * The row key a line carries. A BATCH of HMACs (Story 6.36b — `blindIndexMany`, 6.36a SW12) writes ONE line whose
 * purpose and count ride the row key (`contact_match:n=1000`): an audit row has ⛔ no context column — the context only
 * feeds the payload hash. A malformed batch context THROWS (the hook logs and drops it) rather than write a misleading line.
 */
function kmsRowKey(ctx: KmsAuditContext): string | undefined {
  if (ctx.count === undefined && ctx.purpose === undefined) return ctx.rowKey;
  if (ctx.purpose === undefined || !BATCH_PURPOSE.test(ctx.purpose)) {
    throw new Error('kmsEventToAuditInput: a batch line needs a plain lower-case purpose');
  }
  if (ctx.count === undefined || !Number.isInteger(ctx.count) || ctx.count < 0) {
    throw new Error('kmsEventToAuditInput: a batch line needs a non-negative integer count');
  }
  return `${ctx.purpose}:n=${String(ctx.count)}`;
}

/** Map a KMS operation onto the canonical audit-row input (system actor). */
export function kmsEventToAuditInput(
  op: KmsOp,
  kekRef: KmsKeyRef,
  ctx: KmsAuditContext,
): AuditEntryInput {
  const rowKey = kmsRowKey(ctx);
  // Throw early on over-length locators (consistent with runAsCrossTenant P5 invariant):
  // silent truncation would corrupt the hash-chain record of which key was used.
  const resourceLocator = `kms:${kekRef.resourceName}/${ctx.fieldClass}${
    rowKey ? `/${rowKey}` : ''
  }`;
  if (resourceLocator.length > 1024) {
    throw new Error(
      `kmsEventToAuditInput: resourceLocator would be ${resourceLocator.length} chars (max 1024) — shorten kekRef.resourceName or ctx.rowKey`,
    );
  }
  return {
    pariwarId: ctx.pariwarId,
    actorId: null, // system-level crypto op
    actorRole: null,
    action: KMS_OP_ACTION[op],
    resourceLocator,
    requestPayloadHash: hashContext({
      op,
      fieldClass: ctx.fieldClass,
      rowKey: rowKey ?? null,
    }),
    responseStatus: 200, // hook fires only on the success path
    traceId: null,
  };
}

/**
 * Populate KmsProvider.auditHook (D10-1.5). Every KEK wrap/unwrap + blind-index
 * HMAC emits a system-actor audit line. Optional/injected — unit tests of
 * envelope/blind-index construct providers without it, so they stay sink-free.
 * Returns a synchronous, never-throwing hook (fire-and-forget on the service pool).
 */
export function createKmsAuditHook(
  servicePool: pg.Pool,
): NonNullable<KmsProvider['auditHook']> {
  return (op, kekRef, ctx): void => {
    try {
      const input = kmsEventToAuditInput(op, kekRef, ctx);
      void writeAuditEntry(servicePool, input).catch((err: unknown) => {
        console.error(
          '[kms-audit-hook] failed to persist kms audit line',
          JSON.stringify({ op, error: errMessage(err) }),
        );
      });
    } catch (err) {
      console.error(
        '[kms-audit-hook] failed to map kms audit event',
        JSON.stringify({ op, error: errMessage(err) }),
      );
    }
  };
}

function errMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
