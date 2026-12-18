// apps/api entry point + boot guard (AC-5, Task 1.5).
//
// Re-exports `buildServer` (the test surface imports it from here or server.ts)
// and, when run directly (`node dist/index.js` / `tsx src/index.ts`), wires
// production deps and listens. The boot guard prevents `main()` from running when
// the module is imported (e.g. by tests).

import 'dotenv/config';
import { pathToFileURL } from 'node:url';

import { questionnaireVersions } from '@twt/domain';
import { getLogger, parseLogLevel, setProcessLogger } from '@twt/logger';

import { loadConfig } from './config.js';
import { createDeps } from './deps.js';
import { createApiLogger } from './logger.js';
import { buildServer } from './server.js';

export { buildServer } from './server.js';
export type { AppDeps } from './context.js';

async function main(): Promise<void> {
  // FIRST act (Story 14.7a, AC1): the ONE process logger — an invalid LOG_LEVEL refuses to start (DL5 A). Every line
  // after this, from deps.ts or any package, is structured JSON with `service: 'api'`; Fastify gets the SAME instance.
  const logger = createApiLogger({ level: parseLogLevel(process.env) });
  setProcessLogger(logger);
  const config = loadConfig();
  // Story 6.37c (LD11) — logged at boot by BOTH apps (jobs logs the same switch), so a drift between them shows here.
  logger.info(
    { nomineeCallsCleared: config.claimNomineeCallsCleared },
    config.claimNomineeCallsCleared
      ? 'contact calls: nominee calls CLEARED'
      : 'contact calls: nominee calls NOT cleared (G1 — roster Row 34)',
  );
  const deps = await createDeps(config);
  // End the service pool only when it is a DISTINCT pool (prod SERVICE_DATABASE_URL);
  // in dev/CI it aliases deps.pool, so ending it once via deps.pool suffices.
  const endPools = async (): Promise<void> => {
    // Drain the send-only data-export queue client (Story 3.11) before the pools.
    await deps.dataExportQueue.close?.().catch(() => undefined);
    // Drain the send-only claim OCR + parity queue client (Story 6.5).
    await deps.claimOcrParityQueue.close?.().catch(() => undefined);
    // Drain the send-only reconciliation-match queue client (Story 9.4, D7).
    await deps.reconciliationMatchQueue?.close?.().catch(() => undefined);
    // Drain the send-only pool-spawn parent-job queue client (Story 7.3).
    await deps.poolSpawnQueue.close?.().catch(() => undefined);
    await deps.pool.end().catch(() => undefined);
    if (deps.servicePool !== deps.pool) {
      await deps.servicePool.end().catch(() => undefined);
    }
  };

  let app;
  try {
    // Story 6.33 (QE3) — ⛔ a code questionnaire id stored as a database version (a migration cannot see the code registry).
    await questionnaireVersions.assertNoCodeVersionInDatabase(deps.serviceDb);
    app = await buildServer(deps, { logger });
  } catch (err) {
    await endPools();
    throw err;
  }

  let closing = false;
  const close = async (): Promise<void> => {
    if (closing) return;
    closing = true;
    await app.close();
    await endPools();
  };
  process.on('SIGTERM', () => void close().then(() => process.exit(0)));
  process.on('SIGINT', () => void close().then(() => process.exit(0)));

  await app.listen({ port: config.port, host: '0.0.0.0' });
}

// Run only when executed as the entry module, never when imported (tests).
const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((err: unknown) => {
    getLogger().fatal({ err }, 'fatal boot error');
    process.exit(1);
  });
}
