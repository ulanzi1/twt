// The field worker LOGIN-INDEX backfill CLI's LOGIC — Story 13.3a (Task 1.5), extracted in code review round 2 so its exit branches can be
// unit-tested. The bootstrap that opens the real pool and wires the real seams is `field-worker-login-index-backfill-cli.ts` (a thin file
// that runs at import — which is why this logic does not live there).
//
// `runBackfillCli(argv, deps)` returns the PROCESS EXIT CODE (0 or 1); it never touches `process`. Every outside effect is a seam in
// `BackfillCliDeps`: the pool, the cross-Pariwar-read check, the KMS construction, the three database reads/writes, the audit drain, the log.
//
// Exit 1 — never a quiet success — when: the arguments are unusable; the login cannot read across Pariwars (an RLS-bound login would read
// NOTHING and report a clean run); `--all` finds no Pariwar; an explicit Pariwar id matches no Pariwar with a field worker (a typo, or an
// id from another environment, also reads nothing); any Pariwar failed; any mobile was unreadable; the check query failed or did not
// count 0; or the audit writes did not drain (pending KMS audit lines would be cut off by `pool.end()`).

import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';
import { parseBackfillArgs, type PariwarBackfillResult } from './field-worker-login-index-backfill.js';

const TAG = '[field-worker-login-index-backfill]';

export interface BackfillCliDeps {
  /** Open the service login's pool (the caller resolves `SERVICE_DATABASE_URL`). */
  readonly openPool: () => Promise<pg.Pool>;
  /** `smsDelivery.canReadAcrossPariwars` — superuser or BYPASSRLS. */
  readonly canReadAcrossPariwars: (pool: pg.Pool) => Promise<boolean>;
  /** The pepper and the KMS construction exactly as the jobs boot does, with the KMS audit hook INSTALLED and asserted. */
  readonly buildEncryption: (pool: pg.Pool) => Promise<JobsEncryptionDeps>;
  readonly listFieldWorkerPariwars: (pool: pg.Pool) => Promise<string[]>;
  readonly backfillPariwar: (pool: pg.Pool, encryption: JobsEncryptionDeps, pariwarId: string) => Promise<PariwarBackfillResult>;
  readonly countWorkersWithoutLoginIndex: (pool: pg.Pool, pariwarIds?: readonly string[]) => Promise<number>;
  /** `true` when every pending audit write settled before the timeout. */
  readonly drainPool: (pool: pg.Pool) => Promise<boolean>;
  readonly log: { readonly info: (...a: unknown[]) => void; readonly warn: (...a: unknown[]) => void; readonly error: (...a: unknown[]) => void };
}

export async function runBackfillCli(argv: readonly string[], deps: BackfillCliDeps): Promise<number> {
  const parsed = parseBackfillArgs(argv);
  if (!parsed.ok) {
    deps.log.error(parsed.message);
    return 1;
  }
  const pool = await deps.openPool();
  let exit = 1;
  let drained = false;
  try {
    exit = await execute(parsed, pool, deps);
  } finally {
    // A drain that times out can mean pending KMS audit lines are cut off by `pool.end()` — the run's whole point is that every decrypt
    // and HMAC is audited, so that is a FAILED run, not a quiet success.
    drained = await deps.drainPool(pool);
    if (!drained) deps.log.error(`${TAG} audit writes still in flight at shutdown — some audit lines may be missing`);
    await pool.end().catch(() => undefined);
  }
  return drained ? exit : 1;
}

type ParsedOk = Extract<ReturnType<typeof parseBackfillArgs>, { ok: true }>;

async function execute(parsed: ParsedOk, pool: pg.Pool, deps: BackfillCliDeps): Promise<number> {
  let exit = 0;
  // ⭐ FIRST, before anything is read (roster Row 26 `jobs-db-role`): `field_workers` and the index are FORCE-RLS on `app.pariwar_id`,
  // which this CLI never sets. On an RLS-bound login every read returns ZERO rows — `--all` would list no Pariwars, the check query
  // would count 0, and the run would print "workersWithoutIndex: 0" and exit 0 with nobody indexed, so every pre-existing worker would
  // fall through to member signup. The same guard the jobs sweeps carry.
  if (!(await deps.canReadAcrossPariwars(pool))) {
    deps.log.error(
      `${TAG} REFUSED: this login cannot read across Pariwars (it is neither a superuser nor BYPASSRLS), so every read would return nothing. Set SERVICE_DATABASE_URL to the service login.`,
    );
    return 1;
  }
  const enc = await deps.buildEncryption(pool);

  const known = await deps.listFieldWorkerPariwars(pool);
  let targets: string[];
  let unmatched: string[] = [];
  if (parsed.all) {
    targets = known;
    if (targets.length === 0) {
      // The guard above proved this login can see every tenant, so "none" is the database's answer — and still not a clean run to
      // report: nothing was checked. (An environment with no field workers has nothing to backfill, and nothing to gate on.)
      deps.log.error(`${TAG} --all found no Pariwar with a field worker: nothing was checked. Not reporting a clean run.`);
      return 1;
    }
  } else {
    // An explicit id that matches no Pariwar with a field worker reads nothing and would report a clean run — the same false-clean the
    // login guard closes. Each such id is named; the matched ones still run.
    const knownSet = new Set(known);
    targets = parsed.pariwarIds.filter((id) => knownSet.has(id));
    unmatched = parsed.pariwarIds.filter((id) => !knownSet.has(id));
    for (const id of unmatched) {
      deps.log.error(
        TAG,
        JSON.stringify({ pariwarId: id, ok: false, error: 'no field worker in this Pariwar (or no such Pariwar): nothing was checked' }),
      );
    }
    if (unmatched.length > 0) exit = 1;
    if (targets.length === 0) {
      deps.log.error(`${TAG} none of the given Pariwar ids has a field worker: nothing was checked. Not reporting a clean run.`);
      return 1;
    }
  }

  const failures: string[] = [];
  let unreadable = 0;
  for (const pariwarId of targets) {
    try {
      const r = await deps.backfillPariwar(pool, enc, pariwarId);
      unreadable += r.unreadable.length;
      deps.log.info(TAG, JSON.stringify({ pariwarId, missing: r.missing, inserted: r.inserted, unreadable: r.unreadable.length }));
    } catch (error) {
      failures.push(pariwarId);
      deps.log.error(TAG, JSON.stringify({ pariwarId, ok: false, error: error instanceof Error ? error.message : String(error) }));
    }
  }
  // The check query is inside its own guard: a failure here must not lose the per-Pariwar summary (and `null` is "unknown", never 0).
  let remaining: number | null = null;
  try {
    remaining = await deps.countWorkersWithoutLoginIndex(pool, parsed.all ? undefined : targets);
  } catch (error) {
    deps.log.error(`${TAG} the check query failed`, error instanceof Error ? error.message : String(error));
  }
  deps.log.info(
    `${TAG} summary`,
    JSON.stringify({ attempted: targets.length, unmatched: unmatched.length, failed: failures.length, unreadable, workersWithoutIndex: remaining }),
  );
  if (failures.length > 0 || unreadable > 0 || remaining !== 0) exit = 1;
  return exit;
}
