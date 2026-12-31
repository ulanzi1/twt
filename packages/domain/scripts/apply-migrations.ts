// What `pnpm db:migrate` does (Story 14.13; `2026-12-31-764` DL4). `migrate.ts` is the command; this file only has the work, with a
// folder and an address as arguments, so that a test can call it and importing it starts nothing.
//
// ⛔ Why a later migration is not simply given to drizzle: a deployment's login is no superuser, and our tables force row security on
// their owner too. A migration that changes stored rows then finds none: `UPDATE 0`, no error, and a check that reads rows passes. In
// development and CI the login is a superuser, so nothing would ever show it. With `row_security = off` Postgres refuses such a statement
// instead of leaving rows out (it does NOT switch row security off for a login it binds; for a superuser it changes nothing).
//
// ⛔ Only around the statements that read or change rows, never for the whole run and never for ALTER TABLE: a foreign key to a table with
// forced row security would stop too, and 122 of our first 272 migrations with it (F14). What is not caught is in the README, §3.

import { readMigrationFiles, type MigrationConfig, type MigrationMeta } from 'drizzle-orm/migrator';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

import { createDb, type Db } from '../src/db.js';

/** Comments, strings, quoted names and dollar-quoted bodies: what may hide or imitate the beginning of a statement. */
const NOT_CODE =
  /--[^\n]*|\/\*[\s\S]*?\*\/|\$([A-Za-z_]\w*)?\$[\s\S]*?\$\1\$|\b[eE]'(?:[^'\\]|\\[\s\S]|'')*'|'(?:[^']|'')*'|"(?:[^"]|"")*"/g;
const TOUCHES_ROWS = /^[\s(]*(?:INSERT|UPDATE|DELETE|MERGE|DO|SELECT|WITH|COPY|CALL)\b/i;

/**
 * Does this piece of a migration (what stands between two `--> statement-breakpoint` marks) read or change rows? A piece should be one
 * statement; where somebody forgot a mark it is several, and each is looked at.
 */
export function touchesRows(piece: string): boolean {
  const code = piece.replace(NOT_CODE, (found) => (found.startsWith('--') || found.startsWith('/*') ? ' ' : ' x '));
  // A comment inside a comment, or one that does not end: the statement behind it would run without the stop, and say nothing.
  if (/\/\*|\*\//.test(code)) {
    throw new Error(`[migrate] cannot read the comments of this statement, so nothing is run: ${piece.trim().slice(0, 120)}`);
  }
  return code.split(';').some((statement) => TOUCHES_ROWS.test(statement));
}

/** `SET LOCAL`: it needs, and ends with, the one transaction in which drizzle runs all pending migrations. */
function withStop(migrations: readonly MigrationMeta[]): MigrationMeta[] {
  return migrations.map((migration) => ({
    ...migration, // the hash and the date stay the file's own
    sql: migration.sql.flatMap((piece) =>
      touchesRows(piece) ? ['SET LOCAL row_security = off', piece, 'SET LOCAL row_security = on'] : [piece],
    ),
  }));
}

/** What `migrate()` of drizzle-orm/node-postgres/migrator.js calls; its types hide both. ⚠ Look there again when drizzle is upgraded. */
interface DrizzleInside {
  readonly dialect: { migrate(migrations: MigrationMeta[], session: unknown, config: MigrationConfig): Promise<void> };
  readonly session: unknown;
}

async function hasAppliedMigrations(db: Db): Promise<boolean> {
  const one = async (query: string): Promise<boolean> =>
    (await db.execute<{ yes: boolean }>(query)).rows[0]?.yes === true;
  if (!(await one(`SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS yes`))) return false;
  return one('SELECT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations) AS yes');
}

export interface ApplyMigrationsOptions {
  readonly connectionString: string;
  readonly migrationsFolder: string;
  /** An idle connection broke. The command ends the process: a half-seen run must not look like a success. */
  readonly onPoolError?: (error: Error & { code?: string }) => void;
}

/** Applies every pending migration of the folder in one transaction: all of them, or nothing. */
export async function applyMigrations({ connectionString, migrationsFolder, onPoolError }: ApplyMigrationsOptions): Promise<void> {
  // max: 1 — migrations run serially; a single connection prevents concurrent
  // apply. logger: false — never emit DDL via the query logger, even when
  // DRIZZLE_LOG_QUERIES=1, to avoid leaking schema details from migration runs.
  const { db, pool } = createDb(connectionString, { max: 1, logger: false });
  if (onPoolError) pool.on('error', onPoolError);

  const config: MigrationConfig = { migrationsFolder, migrationsTable: '__drizzle_migrations', migrationsSchema: 'drizzle' };
  try {
    if (await hasAppliedMigrations(db)) {
      const { dialect, session } = db as unknown as DrizzleInside;
      await dialect.migrate(withStop(readMigrationFiles(config)), session, config);
    } else {
      // A new database has no rows to miss, and 13 of the first 272 migrations would stop here (F14).
      await migrate(db, config);
    }
  } finally {
    // Don't let a pool.end() failure (idle-client teardown race) mask a
    // successful run — log and continue.
    await pool.end().catch((e: unknown) => {
      console.warn('[migrate] pool.end() warning:', e);
    });
  }
}

/** The way out, when Postgres stopped a migration because of row security; otherwise nothing. */
export function rowSecurityHint(error: unknown): string | undefined {
  // drizzle wraps the driver's error.
  for (let at: unknown = error; at instanceof Error; at = at.cause) {
    if ((at as Error & { code?: string }).code === '42501' && at.message.includes('row-level security')) {
      return (
        '[migrate] nothing was applied. This login is bound by row security and would have missed rows. In the migration, write ' +
        'ALTER TABLE … NO FORCE ROW LEVEL SECURITY before the statement and ALTER TABLE … FORCE ROW LEVEL SECURITY after it, for each ' +
        'table it reads or changes (packages/domain/README.md §3).'
      );
    }
  }
  return undefined;
}
