// The real matcher, once, in a process of its own — Story 7.19 (AC15). Started by
// `apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts`: a password must come from the TABLE, so nothing of the upload's
// process may be at hand. Input on stdin; the answer is the last line of stdout. ⛔ A `*.test.ts`: vitest does not collect it.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BankStatementStorage } from '@twt/contracts';
import { createDb } from '@twt/domain';

import { buildJobsEncryptionDeps } from '../../src/deps.js';
import { runReconciliationMatch } from '../../src/matcher/matcher-worker.js';

const input = JSON.parse(readFileSync(0, 'utf8')) as { databaseUrl: string; pepper: string; files: string; pariwarId: string; cycleId: string };
const { pool } = createDb(input.databaseUrl, { ssl: false, max: 4 });
try {
  const result = await runReconciliationMatch(
    {
      pool,
      encryption: buildJobsEncryptionDeps(input.pepper),
      // The stored files, by the name the upload gave them.
      bankStatementStorage: { getBytes: async (key: string) => new Uint8Array(readFileSync(join(input.files, encodeURIComponent(key)))) } as unknown as BankStatementStorage,
    },
    { requestId: 'e2e', pariwarId: input.pariwarId, actorId: null, traceId: 'e2e', payload: { cycleId: input.cycleId } },
  );
  process.stdout.write(`\n${JSON.stringify(result)}`);
} finally {
  await pool.end();
}
