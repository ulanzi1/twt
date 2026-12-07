// CLI for the field worker LOGIN-INDEX backfill — Story 13.3a (Task 1.5). The work is in `field-worker-login-index-backfill.ts`.
//
// Run: `pnpm --filter @twt/jobs field-worker:login-index-backfill -- <pariwarId> [<pariwarId> …]`   |   `… -- --all`
//
// The `contribution-projection-backfill.ts` structure: the service login (`SERVICE_DATABASE_URL`) or the app connection locally; the
// SAME KMS construction and pepper as the jobs boot (`buildJobsEncryptionDeps`), with the KMS audit hook INSTALLED before anything runs.
// Prints the per-Pariwar counts and the check query's result; a non-zero exit if any Pariwar failed, any mobile was unreadable or the
// check query is not 0.

import { audit, createDb, resolveConnectionString, resolveSecretValue } from '@twt/domain';

import { buildJobsEncryptionDeps } from './deps.js';
import {
  assertKmsAuditHookInstalled,
  backfillPariwarLoginIndex,
  countWorkersWithoutLoginIndex,
  drainPool,
  listFieldWorkerPariwars,
} from './field-worker-login-index-backfill.js';

async function main(): Promise<void> {
  const args = process.argv.slice(2).filter((a) => a.length > 0);
  if (args.length === 0) {
    console.error('usage: field-worker:login-index-backfill -- <pariwarId> [<pariwarId> …]   |   … -- --all');
    process.exitCode = 1;
    return;
  }
  const connectionString = process.env['SERVICE_DATABASE_URL'] ?? (await resolveConnectionString());
  const { pool } = createDb(connectionString, { max: 4, logger: false });
  try {
    // The pepper, exactly as the jobs boot resolves it (fake-KMS mode derives the keys from it; live mode ignores it).
    const pepperSecretName = process.env['ARGON2_PEPPER_SECRET_NAME'];
    const pepper = pepperSecretName
      ? await resolveSecretValue(pepperSecretName, { envFallback: process.env['ARGON2_PEPPER_ENV_FALLBACK'] ?? 'ARGON2_PEPPER' })
      : (process.env['ARGON2_PEPPER'] ?? '');
    const enc = buildJobsEncryptionDeps(pepper);
    enc.kms.auditHook = audit.createKmsAuditHook(pool);
    assertKmsAuditHookInstalled(enc);

    const all = args.includes('--all');
    const targets = all ? await listFieldWorkerPariwars(pool) : args;
    const failures: string[] = [];
    let unreadable = 0;
    for (const pariwarId of targets) {
      try {
        const r = await backfillPariwarLoginIndex({ pool, encryption: enc, log: (l) => console.warn(l) }, pariwarId);
        unreadable += r.unreadable.length;
        console.info(
          '[field-worker-login-index-backfill]',
          JSON.stringify({ pariwarId, missing: r.missing, inserted: r.inserted, unreadable: r.unreadable.length }),
        );
      } catch (error) {
        failures.push(pariwarId);
        console.error('[field-worker-login-index-backfill]', JSON.stringify({ pariwarId, ok: false, error: error instanceof Error ? error.message : String(error) }));
      }
    }
    const remaining = await countWorkersWithoutLoginIndex(pool, all ? undefined : targets);
    console.info('[field-worker-login-index-backfill] summary', JSON.stringify({ attempted: targets.length, failed: failures.length, unreadable, workersWithoutIndex: remaining }));
    if (failures.length > 0 || unreadable > 0 || remaining !== 0) process.exitCode = 1;
  } finally {
    if (!(await drainPool(pool))) console.error('[field-worker-login-index-backfill] audit writes still in flight at shutdown');
    await pool.end().catch(() => undefined);
  }
}

void main().catch((error: unknown) => {
  console.error('[field-worker-login-index-backfill] fatal', error);
  process.exitCode = 1;
});
