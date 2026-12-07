// CLI bootstrap for the field worker LOGIN-INDEX backfill — Story 13.3a (Task 1.5). The work is in `field-worker-login-index-backfill.ts`;
// the CLI's own logic (arguments, the cross-Pariwar-read refusal, the unmatched-id and zero-Pariwar refusals, the exit code) is
// `runBackfillCli` in `field-worker-login-index-backfill-run.ts` — extracted in code review round 2 so its exit branches are unit-tested.
// THIS file only opens the real pool and wires the real seams, and RUNS AT IMPORT, so nothing but the `package.json` script imports it.
//
// Run: `pnpm --filter @twt/jobs field-worker:login-index-backfill -- <pariwarId> [<pariwarId> …]`   |   `… -- --all`
//
// The `contribution-projection-backfill.ts` structure: the service login (`SERVICE_DATABASE_URL`); the SAME KMS construction and pepper
// as the jobs boot (`buildJobsEncryptionDeps`), with the KMS audit hook INSTALLED before anything runs. The run REFUSES a login that
// cannot read across Pariwars (an RLS-bound login — the app connection — would read nothing and report a clean run).

import { audit, createDb, resolveConnectionString, resolveSecretValue, smsDelivery } from '@twt/domain';

import { buildJobsEncryptionDeps } from './deps.js';
import {
  assertKmsAuditHookInstalled,
  backfillPariwarLoginIndex,
  countWorkersWithoutLoginIndex,
  drainPool,
  listFieldWorkerPariwars,
} from './field-worker-login-index-backfill.js';
import { runBackfillCli } from './field-worker-login-index-backfill-run.js';

void runBackfillCli(process.argv.slice(2), {
  openPool: async () => {
    const connectionString = process.env['SERVICE_DATABASE_URL'] ?? (await resolveConnectionString());
    return createDb(connectionString, { max: 4, logger: false }).pool;
  },
  canReadAcrossPariwars: (pool) => smsDelivery.canReadAcrossPariwars(pool),
  buildEncryption: async (pool) => {
    // The pepper, exactly as the jobs boot resolves it (fake-KMS mode derives the keys from it; live mode ignores it).
    const pepperSecretName = process.env['ARGON2_PEPPER_SECRET_NAME'];
    const pepper = pepperSecretName
      ? await resolveSecretValue(pepperSecretName, { envFallback: process.env['ARGON2_PEPPER_ENV_FALLBACK'] ?? 'ARGON2_PEPPER' })
      : (process.env['ARGON2_PEPPER'] ?? '');
    const enc = buildJobsEncryptionDeps(pepper);
    enc.kms.auditHook = audit.createKmsAuditHook(pool);
    assertKmsAuditHookInstalled(enc);
    return enc;
  },
  listFieldWorkerPariwars,
  backfillPariwar: (pool, encryption, pariwarId) => backfillPariwarLoginIndex({ pool, encryption, log: (l) => console.warn(l) }, pariwarId),
  countWorkersWithoutLoginIndex,
  drainPool: (pool) => drainPool(pool),
  log: console,
})
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error('[field-worker-login-index-backfill] fatal', error);
    process.exitCode = 1;
  });
