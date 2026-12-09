// The field worker NUMBER-OVERLAP report CLI's LOGIC — Story 13.3d (Task 6.1; AC9). The backfill CLI's shape
// (`field-worker-login-index-backfill-run.ts`): `runOverlapReportCli(argv, deps)` returns the PROCESS EXIT CODE and never touches
// `process`; every outside effect is a seam. The bootstrap is `field-worker-number-overlap-report-cli.ts`.
//
// Output (`deps.out`, one line each): ONE JSON line per number found to be both — `{ field_worker_id, pariwar_id, state }` — then ONE
// summary line `{ scanned, overlaps, unreadable }`. Ids, states and counts only (I8).
//
// Exit 0 whether or not overlaps are found. Exit 1 only when the report could not run: unusable arguments; a login that cannot read
// across Pariwars (an RLS-bound login reads NOTHING and would report a clean run); `--all` with no Pariwar; an explicit id matching no
// Pariwar with a field worker; a Pariwar whose scan failed; the KMS audit hook missing (`buildEncryption` throws); the audit writes not
// drained before the pool closes.

import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';
import { parseBackfillArgs } from './field-worker-login-index-backfill.js';
import { NUMBER_OVERLAP_USAGE, type NumberOverlap, type PariwarOverlapResult } from './field-worker-number-overlap-report.js';

const TAG = '[field-worker-number-overlap-report]';

export interface OverlapReportCliDeps {
  readonly openPool: () => Promise<pg.Pool>;
  readonly canReadAcrossPariwars: (pool: pg.Pool) => Promise<boolean>;
  /** The jobs KMS construction with the KMS audit hook INSTALLED and asserted (throws otherwise). */
  readonly buildEncryption: (pool: pg.Pool) => Promise<JobsEncryptionDeps>;
  readonly listFieldWorkerPariwars: (pool: pg.Pool) => Promise<string[]>;
  readonly scanPariwar: (pool: pg.Pool, encryption: JobsEncryptionDeps, pariwarId: string) => Promise<PariwarOverlapResult>;
  readonly drainPool: (pool: pg.Pool) => Promise<boolean>;
  /** The report's own lines (stdout). */
  readonly out: (line: string) => void;
  readonly log: { readonly error: (...a: unknown[]) => void };
}

export async function runOverlapReportCli(argv: readonly string[], deps: OverlapReportCliDeps): Promise<number> {
  const parsed = parseBackfillArgs(argv, NUMBER_OVERLAP_USAGE);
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
    drained = await deps.drainPool(pool);
    if (!drained) deps.log.error(`${TAG} audit writes still in flight at shutdown — some audit lines may be missing`);
    await pool.end().catch(() => undefined);
  }
  return drained ? exit : 1;
}

type ParsedOk = Extract<ReturnType<typeof parseBackfillArgs>, { ok: true }>;

async function execute(parsed: ParsedOk, pool: pg.Pool, deps: OverlapReportCliDeps): Promise<number> {
  let exit = 0;
  if (!(await deps.canReadAcrossPariwars(pool))) {
    deps.log.error(
      `${TAG} REFUSED: this login cannot read across Pariwars (it is neither a superuser nor BYPASSRLS), so every read would return nothing. Set SERVICE_DATABASE_URL to the service login.`,
    );
    return 1;
  }
  let enc: JobsEncryptionDeps;
  try {
    enc = await deps.buildEncryption(pool);
  } catch (error) {
    deps.log.error(`${TAG} REFUSED: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }

  const known = await deps.listFieldWorkerPariwars(pool);
  let targets: string[];
  if (parsed.all) {
    targets = known;
    if (targets.length === 0) {
      deps.log.error(`${TAG} --all found no Pariwar with a field worker: nothing was checked.`);
      return 1;
    }
  } else {
    const knownSet = new Set(known);
    targets = parsed.pariwarIds.filter((id) => knownSet.has(id));
    const unmatched = parsed.pariwarIds.filter((id) => !knownSet.has(id));
    for (const id of unmatched) {
      deps.log.error(TAG, JSON.stringify({ pariwarId: id, ok: false, error: 'no field worker in this Pariwar (or no such Pariwar): nothing was checked' }));
    }
    if (unmatched.length > 0) exit = 1;
    if (targets.length === 0) {
      deps.log.error(`${TAG} none of the given Pariwar ids has a field worker: nothing was checked.`);
      return 1;
    }
  }

  let scanned = 0;
  let unreadable = 0;
  const overlaps: NumberOverlap[] = [];
  for (const pariwarId of targets) {
    try {
      const r = await deps.scanPariwar(pool, enc, pariwarId);
      scanned += r.scanned;
      unreadable += r.unreadable.length;
      overlaps.push(...r.overlaps);
    } catch (error) {
      exit = 1;
      deps.log.error(TAG, JSON.stringify({ pariwarId, ok: false, error: error instanceof Error ? error.message : String(error) }));
    }
  }
  for (const o of overlaps) deps.out(JSON.stringify({ field_worker_id: o.field_worker_id, pariwar_id: o.pariwar_id, state: o.state }));
  deps.out(JSON.stringify({ scanned, overlaps: overlaps.length, unreadable }));
  return exit;
}
