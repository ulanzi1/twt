// The field worker LOGIN-INDEX backfill — Story 13.3a (Task 1.5; AC8; decision `2026-12-07-557` item 3).
//
// Run: `pnpm --filter @twt/jobs field-worker:login-index-backfill -- <pariwarId> [<pariwarId> …]`   |   `… -- --all`
//
// ── Why ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// From Story 13.3a on, the registration route writes each worker's login index row in the registration's own transaction (`-557`
// item 1). Workers registered BEFORE it have none, and a worker without one can never sign in. `-557` item 3: *"The one-off backfill
// covers EVERY existing worker row (⛔ only `active` ones): one audited Tier-1 decrypt and one keyed hash per worker, batched, its KMS
// audit installed, idempotent."*
//
// ── How ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Per Pariwar (`SELECT DISTINCT pariwar_id FROM field_workers` for `--all`), keyset-paged by worker id over the workers WITHOUT an index
// row (a re-run reads nothing it already wrote; a worker whose mobile cannot be read is skipped and reported, never retried in a loop):
//   (1) each worker's mobile is decrypted INSIDE its own `audit.withCompensatingAudit` line (action
//       `field_worker.login_index_backfill_mobile_decrypted`, locator `field_worker/<id>`, actor `system` — the 13.1b sweep's shape);
//   (2) the batch's numbers are hashed with `fieldWorkerLoginIndexMany` OUTSIDE any transaction — ONE KMS audit line per batch (TR15);
//       the hash equals the registration's for the same number (TR37 — the stored mobile IS the normalised E.164 the registration
//       sealed; it is re-normalised here and a value that does not normalise is reported, never hashed);
//   (3) the rows are inserted `ON CONFLICT (field_worker_id) DO NOTHING` (idempotent — a concurrent registration may have written one).
// ⭐ The KMS audit hook (`audit.createKmsAuditHook`, moved to `@twt/domain` by this story) is INSTALLED on the jobs KMS provider, and
// the run REFUSES to start without it — every decrypt's DEK unwrap and every HMAC batch writes its system line.
// The service login (`SERVICE_DATABASE_URL`, BYPASSRLS in production — it reads and writes across tenants). ⛔ NOT the app connection, locally
// or anywhere: `field_workers` and the index are FORCE-RLS on `app.pariwar_id`, so an RLS-bound login reads NOTHING and would report a clean
// run — the CLI (`runBackfillCli`) REFUSES any login that is neither a superuser nor BYPASSRLS (`canReadAcrossPariwars`), and refuses a run
// that checked nothing (`--all` with no Pariwar; an explicit id that matches no Pariwar with a field worker).
// ⛔ NEVER log a mobile, a ciphertext or a hash — only ids and counts.

import { createHash } from 'node:crypto';

import { audit, canonicalJsonStringify, encryption, fieldWorker, ids } from '@twt/domain';
import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';

export const FIELD_WORKER_LOGIN_INDEX_BACKFILL_AUDIT_ACTION = 'field_worker.login_index_backfill_mobile_decrypted';
export const FIELD_WORKER_LOGIN_INDEX_BACKFILL_PURPOSE = 'field_worker_login_index_backfill';
const DEFAULT_BATCH_SIZE = 100;

export const BACKFILL_USAGE = 'usage: field-worker:login-index-backfill -- <pariwarId> [<pariwarId> …]   |   … -- --all';

export type BackfillArgs =
  | { readonly ok: true; readonly all: true }
  | { readonly ok: true; readonly all: false; readonly pariwarIds: readonly string[] }
  | { readonly ok: false; readonly message: string };

/**
 * The CLI's arguments, parsed BEFORE anything touches a database (code review 2026-12-07). Every Pariwar id goes through
 * `ids.pariwarId` — validated AND lower-cased, because an id is hashed into the audit chain as typed while Postgres stores `uuid`
 * lower-case (an upper-case argv id wrote a row the integrity job could never verify). `--all` takes no ids; any other `-…` option
 * is refused (`--dry-run` used to be read as a Pariwar id, then failed later at a `::uuid[]` cast, outside the guarded loop). A bare
 * `--` (a runner that passes it through) is ignored. Pure — no I/O. Story 13.3d: `usage` lets the number-overlap report share this parser
 * with its own usage line.
 */
export function parseBackfillArgs(argv: readonly string[], usage: string = BACKFILL_USAGE): BackfillArgs {
  const args = argv.filter((a) => a.length > 0 && a !== '--');
  if (args.length === 0) return { ok: false, message: usage };
  const flags = args.filter((a) => a.startsWith('-'));
  const positional = args.filter((a) => !a.startsWith('-'));
  const unknown = flags.filter((f) => f !== '--all');
  if (unknown.length > 0) return { ok: false, message: `unknown option ${unknown.map((f) => JSON.stringify(f)).join(' ')}\n${usage}` };
  if (flags.length > 0) {
    if (positional.length > 0) return { ok: false, message: `--all cannot be combined with Pariwar ids\n${usage}` };
    return { ok: true, all: true };
  }
  const branded: string[] = [];
  for (const raw of positional) {
    try {
      branded.push(ids.pariwarId(raw));
    } catch {
      return { ok: false, message: `not a Pariwar id (a uuid): ${JSON.stringify(raw)}\n${usage}` };
    }
  }
  return { ok: true, all: false, pariwarIds: [...new Set(branded)] };
}

export interface LoginIndexBackfillDeps {
  /** The service login's pool (BYPASSRLS in production). Also the pool the audit lines are written on. */
  readonly pool: pg.Pool;
  readonly encryption: JobsEncryptionDeps;
  readonly batchSize?: number;
  readonly log?: (line: string) => void;
}

export interface PariwarBackfillResult {
  readonly pariwarId: string;
  /** Workers that lacked a row when the run reached them. */
  readonly missing: number;
  /** Rows this run inserted (a concurrent writer's row is not counted). */
  readonly inserted: number;
  /** Workers whose stored mobile could not be read or normalised — reported by id, never hashed. */
  readonly unreadable: readonly string[];
}

/** Every Pariwar that has a worker — the `--all` target set. */
export async function listFieldWorkerPariwars(pool: pg.Pool): Promise<string[]> {
  const { rows } = await pool.query<{ pariwar_id: string }>('SELECT DISTINCT pariwar_id FROM field_workers ORDER BY pariwar_id');
  return rows.map((r) => r.pariwar_id);
}

/** The check query (AC8): workers, in the given Pariwars (or all), without an index row. Must be 0 after a clean run. */
export async function countWorkersWithoutLoginIndex(pool: pg.Pool, pariwarIds?: readonly string[]): Promise<number> {
  const { rows } = await pool.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM field_workers w
       LEFT JOIN field_worker_login_index i ON i.field_worker_id = w.field_worker_id
      WHERE i.field_worker_id IS NULL AND ($1::uuid[] IS NULL OR w.pariwar_id = ANY($1::uuid[]))`,
    [pariwarIds === undefined ? null : [...pariwarIds]],
  );
  return Number(rows[0]!.n);
}

/** ⭐ The audit hook gate: the run refuses to start unless the KMS provider carries one. */
export function assertKmsAuditHookInstalled(enc: JobsEncryptionDeps): void {
  if (typeof enc.kms.auditHook !== 'function') {
    throw new Error('[field-worker-login-index-backfill] refusing to run: the KMS audit hook is not installed');
  }
}

/** Backfill ONE Pariwar. Throws only on an infrastructure failure (a DB or KMS-HMAC error); an unreadable mobile is reported. */
export async function backfillPariwarLoginIndex(deps: LoginIndexBackfillDeps, pariwarId: string): Promise<PariwarBackfillResult> {
  assertKmsAuditHookInstalled(deps.encryption);
  const batchSize = deps.batchSize ?? DEFAULT_BATCH_SIZE;
  let after = '00000000-0000-0000-0000-000000000000';
  let missing = 0;
  let inserted = 0;
  const unreadable: string[] = [];

  for (;;) {
    const { rows } = await deps.pool.query<{ field_worker_id: string; mobile_ciphertext: string }>(
      `SELECT w.field_worker_id, w.mobile_ciphertext FROM field_workers w
         LEFT JOIN field_worker_login_index i ON i.field_worker_id = w.field_worker_id
        WHERE w.pariwar_id = $1 AND i.field_worker_id IS NULL AND w.field_worker_id > $2
        ORDER BY w.field_worker_id LIMIT $3`,
      [pariwarId, after, batchSize],
    );
    if (rows.length === 0) break;
    after = rows[rows.length - 1]!.field_worker_id;
    missing += rows.length;

    // (1) one audited decrypt per worker
    const ready: { fieldWorkerId: string; e164: string }[] = [];
    for (const row of rows) {
      let plain: string;
      try {
        plain = await audit.withCompensatingAudit(deps.pool, {
          auditIntent: {
            pariwarId,
            actorId: null,
            actorRole: 'system',
            action: FIELD_WORKER_LOGIN_INDEX_BACKFILL_AUDIT_ACTION,
            resourceLocator: `field_worker/${row.field_worker_id}`,
            requestPayloadHash: createHash('sha256')
              .update(canonicalJsonStringify({ field_worker_id: row.field_worker_id, purpose: FIELD_WORKER_LOGIN_INDEX_BACKFILL_PURPOSE }), 'utf8')
              .digest('hex'),
            traceId: null,
          },
          mutate: () => fieldWorker.decryptFieldWorkerField(row.mobile_ciphertext, pariwarId, deps.encryption),
        });
      } catch (err) {
        if (err instanceof fieldWorker.FieldWorkerIdentityUnreadableError) {
          unreadable.push(row.field_worker_id);
          deps.log?.(`[field-worker-login-index-backfill] ${JSON.stringify({ pariwarId, fieldWorkerId: row.field_worker_id, unreadable: err.stage })}`);
          continue;
        }
        throw err;
      }
      const e164 = encryption.normalizeMobile(plain);
      if (e164 === null) {
        unreadable.push(row.field_worker_id);
        deps.log?.(`[field-worker-login-index-backfill] ${JSON.stringify({ pariwarId, fieldWorkerId: row.field_worker_id, unreadable: 'not_a_mobile' })}`);
        continue;
      }
      ready.push({ fieldWorkerId: row.field_worker_id, e164 });
    }
    if (ready.length === 0) continue;

    // (2) one HMAC batch, outside any transaction — ONE KMS audit line
    const hashes = await encryption.fieldWorkerLoginIndexMany(
      ready.map((r) => r.e164),
      deps.encryption,
      { pariwarId, purpose: FIELD_WORKER_LOGIN_INDEX_BACKFILL_PURPOSE },
    );

    // (3) idempotent insert
    const res = await deps.pool.query(
      `INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index)
         SELECT unnest($1::uuid[]), $2::uuid, unnest($3::text[])
       ON CONFLICT (field_worker_id) DO NOTHING`,
      [ready.map((r) => r.fieldWorkerId), pariwarId, hashes],
    );
    inserted += res.rowCount ?? 0;
  }
  return { pariwarId, missing, inserted, unreadable };
}

/** Wait until the fire-and-forget KMS audit writes have returned their connections (a one-shot CLI must not end its pool first). */
export async function drainPool(pool: pg.Pool, timeoutMs = 15_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (pool.waitingCount === 0 && pool.idleCount === pool.totalCount) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}
