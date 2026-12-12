// One-off evidence harness; excluded from the application's and gate's normal test suites.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const here = path.dirname(fileURLToPath(import.meta.url));
export default defineConfig({
  root: path.resolve(here, '../../../..'),
  test: {
    include: ['_bmad-output/research/fr-100-schema-diff-verification-evidence/scripts/route-table.spec.ts'],
    pool: 'forks',
    testTimeout: 20000,
  },
});
