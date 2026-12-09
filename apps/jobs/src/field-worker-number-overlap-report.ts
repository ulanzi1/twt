// The field worker NUMBER-OVERLAP report — Story 13.3d (Task 6.1; AC9; `2026-12-07-559` "Not covered": a number ALREADY both when the
// check is built — "the build REPORTS any, changes nothing").
//
// Run: `pnpm --filter @twt/jobs field-worker:number-overlap-report -- <pariwarId> [<pariwarId> …]`   |   `… -- --all`
//
// ── What ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// From Story 13.3d on, no write path can leave a number that is BOTH a current worker's (`pending_kyc` / `active` / `suspended`) and a
// member's (any membership, any state, any Pariwar — `-571` Q1 A). A number that was both BEFORE the check existed is not changed by
// anyone: this one-off, READ-ONLY report lists it, by ids, for the Trust to look at.
//
// ── How ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Per Pariwar, keyset-paged by worker id over the CURRENT workers (`fieldWorker.CURRENT_WORKER_STATES` passed as a parameter — no SQL twin
// to drift) read from `field_workers` ONLY (⛔ the worker login tables — the identity-query-path fence lists the backfill alone):
//   (1) each worker's mobile is decrypted INSIDE its own `audit.withCompensatingAudit` line (action
//       `field_worker.number_overlap_report_mobile_decrypted`, locator `field_worker/<id>`, actor `system` — the backfill's shape);
//   (2) the batch's numbers are hashed as MEMBER numbers with `mobileBlindIndexMany` OUTSIDE any transaction — ONE KMS audit line per batch;
//   (3) `member.memberNumbersHeld` — the SAME predicate the API's officer routes use (`@twt/domain`; `apps/jobs` cannot import the API).
// It writes NO row except the audit lines. The KMS audit hook is REQUIRED (the run refuses to start without it). The service login
// (`SERVICE_DATABASE_URL`, BYPASSRLS in production); the CLI refuses a login that cannot read across Pariwars (every read would be empty).
// ⭐ DELIBERATE (code review 2026-12-09; checklist family 9) — this scan crosses Pariwars on the BYPASSRLS service login and decrypts EVERY
// current worker's number, on purpose: `-559`'s "Not covered" asks the build to REPORT any number already both, and that cannot be found one
// Pariwar at a time. Each decrypt is inside its own audited line, the member-hash batch is ONE KMS audit line, and the output is ids, states
// and counts only. ⛔ Re-examine when: it is run on a schedule or by anyone but the operator at go-live (it is a one-off), or its output ever
// carries more than ids / a state / counts.
// ⛔ NEVER log a mobile, a ciphertext or a hash — only ids, states and counts.

import { createHash } from 'node:crypto';

import { audit, canonicalJsonStringify, encryption, fieldWorker, member } from '@twt/domain';
import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';

export const FIELD_WORKER_NUMBER_OVERLAP_AUDIT_ACTION = 'field_worker.number_overlap_report_mobile_decrypted';
export const FIELD_WORKER_NUMBER_OVERLAP_PURPOSE = 'field_worker_number_overlap_report';
const DEFAULT_BATCH_SIZE = 100;

export const NUMBER_OVERLAP_USAGE = 'usage: field-worker:number-overlap-report -- <pariwarId> [<pariwarId> …]   |   … -- --all';

export interface NumberOverlapDeps {
  /** The service login's pool (BYPASSRLS in production). Also the pool the audit lines are written on. */
  readonly pool: pg.Pool;
  readonly encryption: JobsEncryptionDeps;
  readonly batchSize?: number;
  readonly log?: (line: string) => void;
}

/** One number found to be BOTH — ids and the worker's state only. */
export interface NumberOverlap {
  readonly field_worker_id: string;
  readonly pariwar_id: string;
  readonly state: string;
}

export interface PariwarOverlapResult {
  readonly pariwarId: string;
  /** Current workers read. */
  readonly scanned: number;
  readonly overlaps: readonly NumberOverlap[];
  /** Workers whose stored mobile could not be read or normalised — reported by id, never hashed. */
  readonly unreadable: readonly string[];
}

/** ⭐ The audit hook gate: the run refuses to start unless the KMS provider carries one. */
export function assertOverlapKmsAuditHookInstalled(enc: JobsEncryptionDeps): void {
  if (typeof enc.kms.auditHook !== 'function') {
    throw new Error('[field-worker-number-overlap-report] refusing to run: the KMS audit hook is not installed');
  }
}

/** Scan ONE Pariwar. Throws only on an infrastructure failure (a DB or KMS-HMAC error); an unreadable mobile is reported. */
export async function scanPariwarNumberOverlaps(deps: NumberOverlapDeps, pariwarId: string): Promise<PariwarOverlapResult> {
  assertOverlapKmsAuditHookInstalled(deps.encryption);
  const batchSize = deps.batchSize ?? DEFAULT_BATCH_SIZE;
  let after = '00000000-0000-0000-0000-000000000000';
  let scanned = 0;
  const overlaps: NumberOverlap[] = [];
  const unreadable: string[] = [];

  for (;;) {
    const { rows } = await deps.pool.query<{ field_worker_id: string; current_state: string; mobile_ciphertext: string }>(
      `SELECT field_worker_id, current_state::text AS current_state, mobile_ciphertext FROM field_workers
        WHERE pariwar_id = $1 AND current_state::text = ANY($2::text[]) AND field_worker_id > $3
        ORDER BY field_worker_id LIMIT $4`,
      [pariwarId, [...fieldWorker.CURRENT_WORKER_STATES], after, batchSize],
    );
    if (rows.length === 0) break;
    after = rows[rows.length - 1]!.field_worker_id;
    scanned += rows.length;

    // (1) one audited decrypt per worker
    const ready: { fieldWorkerId: string; state: string; e164: string }[] = [];
    for (const row of rows) {
      let plain: string;
      try {
        plain = await audit.withCompensatingAudit(deps.pool, {
          auditIntent: {
            pariwarId,
            actorId: null,
            actorRole: 'system',
            action: FIELD_WORKER_NUMBER_OVERLAP_AUDIT_ACTION,
            resourceLocator: `field_worker/${row.field_worker_id}`,
            requestPayloadHash: createHash('sha256')
              .update(canonicalJsonStringify({ field_worker_id: row.field_worker_id, purpose: FIELD_WORKER_NUMBER_OVERLAP_PURPOSE }), 'utf8')
              .digest('hex'),
            traceId: null,
          },
          mutate: () => fieldWorker.decryptFieldWorkerField(row.mobile_ciphertext, pariwarId, deps.encryption),
        });
      } catch (err) {
        if (err instanceof fieldWorker.FieldWorkerIdentityUnreadableError) {
          unreadable.push(row.field_worker_id);
          deps.log?.(`[field-worker-number-overlap-report] ${JSON.stringify({ pariwarId, fieldWorkerId: row.field_worker_id, unreadable: err.stage })}`);
          continue;
        }
        throw err;
      }
      const e164 = encryption.normalizeMobile(plain);
      if (e164 === null) {
        unreadable.push(row.field_worker_id);
        deps.log?.(`[field-worker-number-overlap-report] ${JSON.stringify({ pariwarId, fieldWorkerId: row.field_worker_id, unreadable: 'not_a_mobile' })}`);
        continue;
      }
      ready.push({ fieldWorkerId: row.field_worker_id, state: row.current_state, e164 });
    }
    if (ready.length === 0) continue;

    // (2) one MEMBER-hash batch, outside any transaction — ONE KMS audit line
    const hashes = await encryption.mobileBlindIndexMany(
      ready.map((r) => r.e164),
      deps.encryption,
      { pariwarId, purpose: FIELD_WORKER_NUMBER_OVERLAP_PURPOSE },
    );

    // (3) the API's own predicate, batched
    const held = await member.memberNumbersHeld(deps.pool, hashes);
    ready.forEach((r, i) => {
      if (held.has(hashes[i]!)) overlaps.push({ field_worker_id: r.fieldWorkerId, pariwar_id: pariwarId, state: r.state });
    });
  }
  return { pariwarId, scanned, overlaps, unreadable };
}
