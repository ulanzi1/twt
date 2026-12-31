// drizzle-kit migrate wrapper.
//
// Resolves the connection string via Secret Manager (or local DATABASE_URL
// fallback) before invoking the drizzle-orm/node-postgres migrator. Exists
// because drizzle-kit's CLI cannot await async credential lookup; this
// wrapper closes that gap.
//
// Invoked by `pnpm --filter @twt/domain db:migrate` (and the root
// `pnpm db:migrate` shortcut). Idempotent: re-running after a successful
// apply is a no-op (drizzle-kit consults __drizzle_migrations).
//
// The work itself, and the stop for a later migration that would silently
// miss rows, is in ./apply-migrations.ts (Story 14.13).

import 'dotenv/config';
import { fileURLToPath } from 'node:url';

import { resolveConnectionString } from '../src/secrets.js';
import { applyMigrations, rowSecurityHint } from './apply-migrations.js';

async function main(): Promise<void> {
  const connectionString = await resolveConnectionString();

  console.log('[migrate] applying migrations from ./migrations …');

  await applyMigrations({
    connectionString,
    migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)),
    // Surface in-flight pool errors during migration as fatal: the default
    // createDb handler only logs, which can leave a partially-applied migration
    // looking like a success.
    onPoolError: (err) => {
      console.error('[migrate] pool error during migration:', err.code, err.message);
      process.exit(1);
    },
  });
  console.log('[migrate] done.');
}

main().catch((err: unknown) => {
  console.error('[migrate] failed:', err);
  const hint = rowSecurityHint(err);
  if (hint !== undefined) console.error(hint);
  process.exit(1);
});
