// CLI bootstrap for the field worker NUMBER-OVERLAP report — Story 13.3d (Task 6.1; AC9). The work is in
// `field-worker-number-overlap-report.ts`; the CLI's logic (arguments, refusals, the exit code) is `runOverlapReportCli` in
// `field-worker-number-overlap-report-run.ts`. THIS file only opens the real pool and wires the real seams, and RUNS AT IMPORT, so nothing
// but the `package.json` script imports it. The backfill bootstrap's shape (`field-worker-login-index-backfill-cli.ts`).
//
// Run: `pnpm --filter @twt/jobs field-worker:number-overlap-report -- <pariwarId> [<pariwarId> …]`   |   `… -- --all`

import { audit, createDb, resolveConnectionString, resolveSecretValue, smsDelivery } from '@twt/domain';

import { buildJobsEncryptionDeps } from './deps.js';
import { drainPool, listFieldWorkerPariwars } from './field-worker-login-index-backfill.js';
import { assertOverlapKmsAuditHookInstalled, scanPariwarNumberOverlaps } from './field-worker-number-overlap-report.js';
import { runOverlapReportCli } from './field-worker-number-overlap-report-run.js';

void runOverlapReportCli(process.argv.slice(2), {
  openPool: async () => {
    const connectionString = process.env['SERVICE_DATABASE_URL'] ?? (await resolveConnectionString());
    return createDb(connectionString, { max: 4, logger: false }).pool;
  },
  canReadAcrossPariwars: (pool) => smsDelivery.canReadAcrossPariwars(pool),
  buildEncryption: async (pool) => {
    const pepperSecretName = process.env['ARGON2_PEPPER_SECRET_NAME'];
    const pepper = pepperSecretName
      ? await resolveSecretValue(pepperSecretName, { envFallback: process.env['ARGON2_PEPPER_ENV_FALLBACK'] ?? 'ARGON2_PEPPER' })
      : (process.env['ARGON2_PEPPER'] ?? '');
    const enc = buildJobsEncryptionDeps(pepper);
    enc.kms.auditHook = audit.createKmsAuditHook(pool);
    assertOverlapKmsAuditHookInstalled(enc);
    return enc;
  },
  listFieldWorkerPariwars,
  scanPariwar: (pool, encryption, pariwarId) => scanPariwarNumberOverlaps({ pool, encryption, log: (l) => console.warn(l) }, pariwarId),
  drainPool: (pool) => drainPool(pool),
  out: (line) => console.log(line),
  log: console,
})
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error: unknown) => {
    console.error('[field-worker-number-overlap-report] fatal', error);
    process.exitCode = 1;
  });
