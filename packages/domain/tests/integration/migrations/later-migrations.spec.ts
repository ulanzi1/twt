// A later migration under a login that row security binds (Story 14.13, AC6 to AC8; `2026-12-31-764` DL4).
//
// CI's login is a superuser: a migration that changes stored rows works there and does NOTHING, without a word, under a deployment's
// login. `scripts/apply-migrations.ts` makes it stop instead. Here: a database and logins of this file's own, and small migrations of its
// own. ⛔ Not the real folder: in this cluster `twt_app` was made by the superuser, so another login may not give it away (F7). The real
// folder runs under such a login in scripts/image-check.

import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { applyMigrations, rowSecurityHint } from '../../../scripts/apply-migrations.js';
import { hasDatabase } from '../../../src/test-utils/index.js';

const BREAK = '--> statement-breakpoint\n';

/** The first migration: a table whose rules bind its owner, and what only an old migration may do: read rows while there are none. */
const FIRST = [
  'CREATE TABLE things (id int PRIMARY KEY, note text NOT NULL);',
  'ALTER TABLE things ENABLE ROW LEVEL SECURITY;',
  `CREATE POLICY things_own ON things USING (note = current_setting('app.note', true));`,
  'ALTER TABLE things FORCE ROW LEVEL SECURITY;',
  'CREATE PROCEDURE rename_things() LANGUAGE sql AS $$ UPDATE things SET note = $q$called$q$ $$;',
  'DO $$ BEGIN IF EXISTS (SELECT 1 FROM things) THEN RAISE EXCEPTION $m$not empty$m$; END IF; END $$;',
].join(BREAK);

describe.skipIf(!hasDatabase)('migrations under a login that row security binds', () => {
  const suffix = randomUUID().slice(0, 8);
  const login = `mig_app_${suffix}`;
  const databases: string[] = [];
  let superuser: pg.Pool;
  let folder: string;

  const urlOf = (database: string, role?: string): string => {
    const url = new URL(process.env['DATABASE_URL']!);
    url.pathname = `/${database}`;
    if (role !== undefined) {
      url.username = role;
      url.password = 'devpass';
    }
    return url.toString();
  };

  /** Asks as the superuser, whom no row-level rule stops. */
  const ask = async <Row extends pg.QueryResultRow>(database: string, query: string): Promise<Row[]> => {
    const client = new pg.Client({ connectionString: urlOf(database) });
    await client.connect();
    try {
      return (await client.query<Row>(query)).rows;
    } finally {
      await client.end();
    }
  };

  /** A folder as drizzle writes it, with these files in this order. */
  const folderOf = async (...files: string[]): Promise<string> => {
    const place = await mkdtemp(path.join(folder, 'm-'));
    await mkdir(path.join(place, 'meta'));
    const entries = files.map((_, idx) => ({ idx, version: '7', when: 1_000 + idx, tag: `000${String(idx)}_m`, breakpoints: true }));
    await writeFile(path.join(place, 'meta/_journal.json'), JSON.stringify({ version: '7', dialect: 'postgresql', entries }));
    await Promise.all(files.map((text, idx) => writeFile(path.join(place, `000${String(idx)}_m.sql`), text)));
    return place;
  };

  const emptyDatabase = async (): Promise<string> => {
    const name = `mig_${suffix}_${String(databases.length)}`;
    databases.push(name);
    await superuser.query(`CREATE DATABASE ${name} OWNER ${login} TEMPLATE template0`);
    return name;
  };

  /** A database that ran FIRST under the login and has since got one row. */
  const usedDatabase = async (): Promise<string> => {
    const name = await emptyDatabase();
    await applyMigrations({ connectionString: urlOf(name, login), migrationsFolder: await folderOf(FIRST) });
    await ask(name, `INSERT INTO things VALUES (1, 'as before')`);
    return name;
  };

  const run = async (database: string, later: string, role: string | undefined = login): Promise<void> =>
    applyMigrations({ connectionString: urlOf(database, role), migrationsFolder: await folderOf(FIRST, later) });

  const applied = async (database: string): Promise<number> =>
    (await ask<{ n: number }>(database, 'SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations'))[0]!.n;
  const notes = async (database: string): Promise<string[]> =>
    (await ask<{ note: string }>(database, 'SELECT note FROM things ORDER BY id')).map((row) => row.note);
  const exists = async (database: string, table: string): Promise<boolean> =>
    (await ask<{ yes: boolean }>(database, `SELECT to_regclass('public.${table}') IS NOT NULL AS yes`))[0]!.yes;

  beforeAll(async () => {
    superuser = new pg.Pool({ connectionString: process.env['DATABASE_URL'], max: 1 });
    folder = await mkdtemp(path.join(tmpdir(), 'twt-migrations-'));
    await superuser.query(`CREATE ROLE ${login} LOGIN PASSWORD 'devpass' NOSUPERUSER NOBYPASSRLS`);
  });

  afterAll(async () => {
    for (const name of databases) await superuser.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await superuser.query(`DROP ROLE IF EXISTS ${login}`);
    await superuser.end();
    await rm(folder, { recursive: true, force: true });
  });

  it('the first run, on an empty database, is not stopped by a check that reads rows', async () => {
    const database = await emptyDatabase();
    await applyMigrations({ connectionString: urlOf(database, login), migrationsFolder: await folderOf(FIRST) });
    expect(await applied(database)).toBe(1);
  });

  describe('⛔ a later statement that would miss rows stops the run, and nothing of the run stays', () => {
    let database: string;
    beforeAll(async () => {
      database = await usedDatabase();
    });

    it.each<[string, string]>([
      ['UPDATE', `UPDATE things SET note = 'changed';`],
      ['a check that reads rows', 'DO $$ BEGIN IF EXISTS (SELECT 1 FROM things) THEN RAISE EXCEPTION $m$a row is there$m$; END IF; END $$;'],
      ['INSERT … SELECT', 'INSERT INTO before_it SELECT id FROM things;'],
      ['DELETE', 'DELETE FROM things;'],
      ['MERGE', `MERGE INTO things t USING (VALUES (1)) v (id) ON t.id = v.id WHEN MATCHED THEN UPDATE SET note = 'changed';`],
      ['SELECT', 'SELECT count(*) FROM things;'],
      ['WITH', `WITH changed AS (UPDATE things SET note = 'changed' RETURNING id) SELECT count(*) FROM changed;`],
      ['COPY', 'COPY things TO STDOUT;'],
      ['CALL', 'CALL rename_things();'],
      ['one behind comments', `\n-- why; and how\n/* it's old */ UPDATE things SET note = 'changed';`],
      ['one behind another statement, the mark between them forgotten', `CREATE TABLE also_new (id int);\nUPDATE things SET note = 'changed';`],
    ])('%s', async (_what, statement) => {
      const error: unknown = await run(database, ['CREATE TABLE before_it (id int);', statement].join(BREAK)).then(
        () => 'it ran',
        (reason: unknown) => reason,
      );
      expect(error).toMatchObject({ cause: { code: '42501', message: expect.stringContaining('row-level security policy for table "things"') as string } });
      expect(rowSecurityHint(error)).toContain('NO FORCE ROW LEVEL SECURITY');
      expect(await notes(database)).toEqual(['as before']);
      expect(await exists(database, 'before_it')).toBe(false);
      expect(await applied(database)).toBe(1);
    });
  });

  it('with NO FORCE before the change and FORCE after it, the rows are changed and the table is forced again', async () => {
    const database = await usedDatabase();
    await run(
      database,
      ['ALTER TABLE things NO FORCE ROW LEVEL SECURITY;', `UPDATE things SET note = 'changed';`, 'ALTER TABLE things FORCE ROW LEVEL SECURITY;'].join(BREAK),
    );
    expect(await notes(database)).toEqual(['changed']);
    expect(await ask(database, `SELECT relforcerowsecurity AS forced FROM pg_class WHERE relname = 'things'`)).toEqual([{ forced: true }]);
    expect(await applied(database)).toBe(2);
  });

  it('a new table that points at a table with forced row security runs', async () => {
    const database = await usedDatabase();
    await run(
      database,
      ['CREATE TABLE parts (id int PRIMARY KEY, thing int NOT NULL);', 'ALTER TABLE parts ADD CONSTRAINT parts_thing_fk FOREIGN KEY (thing) REFERENCES things (id);'].join(BREAK),
    );
    expect(await exists(database, 'parts')).toBe(true);
    expect(await applied(database)).toBe(2);
  });

  it('a superuser changes the rows without more, and a second run applies nothing', async () => {
    const database = await usedDatabase();
    const later = `UPDATE things SET note = note || ', changed';`;
    // The login of DATABASE_URL itself.
    await applyMigrations({ connectionString: urlOf(database), migrationsFolder: await folderOf(FIRST, later) });
    await applyMigrations({ connectionString: urlOf(database), migrationsFolder: await folderOf(FIRST, later) });
    expect(await notes(database)).toEqual(['as before, changed']);
    expect(await applied(database)).toBe(2);
  });
});
