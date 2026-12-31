// A new migration under a login that row security binds (Story 14.13, AC6 to AC8; `2026-12-31-764` DL4 and its dated lines).
//
// CI's login is a superuser: a migration that changes stored rows works there and does NOTHING, without a word, under a deployment's
// login. `scripts/apply-migrations.ts` makes it stop instead. Here: a database and logins of this file's own, and small migrations of its
// own; the first of them stands for the old migrations, which never get the stop. ⛔ Not the real folder: in this cluster `twt_app` was
// made by the superuser, so another login may not give it away (F7). The real folder runs under such a login in scripts/image-check.

import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { applyMigrations, rowSecurityHint } from '../../../scripts/apply-migrations.js';
import { hasDatabase } from '../../../src/test-utils/index.js';

const BREAK = '--> statement-breakpoint\n';
/** How many of each folder's migrations are old ones: FIRST. */
const OLD = 1;
const CHANGE = `UPDATE things SET note = 'changed'`;
const NO_FORCE = 'ALTER TABLE things NO FORCE ROW LEVEL SECURITY;';
const FORCE = 'ALTER TABLE things FORCE ROW LEVEL SECURITY;';
const PARTS = 'CREATE TABLE parts (id int PRIMARY KEY, thing int NOT NULL);';
const PARTS_KEY = 'ALTER TABLE parts ADD CONSTRAINT parts_thing_fk FOREIGN KEY (thing) REFERENCES things (id);';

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
    await applyMigrations({ connectionString: urlOf(name, login), migrationsFolder: await folderOf(FIRST), oldMigrations: OLD });
    await ask(name, `INSERT INTO things VALUES (1, 'as before')`);
    return name;
  };

  const run = async (database: string, later: string): Promise<void> =>
    applyMigrations({ connectionString: urlOf(database, login), migrationsFolder: await folderOf(FIRST, later), oldMigrations: OLD });
  const stopped = async (database: string, later: string): Promise<unknown> =>
    run(database, later).then(
      () => 'it ran',
      (reason: unknown) => reason,
    );
  const forced = async (database: string): Promise<boolean> =>
    (await ask<{ forced: boolean }>(database, `SELECT relforcerowsecurity AS forced FROM pg_class WHERE relname = 'things'`))[0]!.forced;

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

  it('an old migration is not stopped by its check that reads rows', async () => {
    const database = await emptyDatabase();
    await applyMigrations({ connectionString: urlOf(database, login), migrationsFolder: await folderOf(FIRST), oldMigrations: OLD });
    expect(await applied(database)).toBe(1);
  });

  it('⛔ a new migration is stopped on an empty database too, in the same run as the old ones, and nothing of the run stays', async () => {
    const database = await emptyDatabase();
    const error = await stopped(database, `${CHANGE};`);
    expect(error).toMatchObject({ cause: { code: '42501', message: expect.stringContaining('row-level security policy for table "things"') as string } });
    expect(await exists(database, 'things')).toBe(false);
    expect(await applied(database)).toBe(0);
  });

  it('⛔ without a number of old migrations every migration gets the stop', async () => {
    const database = await emptyDatabase();
    const error: unknown = await applyMigrations({ connectionString: urlOf(database, login), migrationsFolder: await folderOf(FIRST) }).then(
      () => 'it ran',
      (reason: unknown) => reason,
    );
    // FIRST's own check reads rows.
    expect(error).toMatchObject({ cause: { code: '42501' } });
    expect(await exists(database, 'things')).toBe(false);
  });

  describe('⛔ a new statement that would miss rows stops the run, and nothing of the run stays', () => {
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
      // The second dated line's words.
      ['EXPLAIN ANALYZE', `EXPLAIN ANALYZE ${CHANGE};`],
      ['EXECUTE', `PREPARE change_them AS ${CHANGE}; EXECUTE change_them;`],
      ['DECLARE', 'DECLARE all_things CURSOR FOR SELECT * FROM things;'],
      ['TABLE', 'TABLE things;'],
      ['VALUES', 'VALUES ((SELECT count(*) FROM things));'],
      // ⛔ Each of these ran, changed nothing and was recorded before the code review of 2026-12-31.
      ['one behind a comment in a comment', `/* outer /* inner */ -- outer */ ${CHANGE};`],
      ['one behind a comment in a comment with a quote in it', `/* outer /* inner */ it's still outer */ ${CHANGE};`],
      ['one behind a line comment that a bare carriage return ends', `-- why\r${CHANGE};`],
      ['one between names with a $ in them', `CREATE TABLE helper$tag$ (id int); ${CHANGE}; DROP TABLE helper$tag$;`],
      ['one behind an E text that goes on in the next line', `COMMENT ON TABLE things IS E'a'\n'\\''; ${CHANGE}; --'`],
      ['one behind an E text that goes on after a comment', `COMMENT ON TABLE things IS E'a' -- why\n'\\''; ${CHANGE}; --'`],
    ])('%s', async (_what, statement) => {
      const error = await stopped(database, ['CREATE TABLE before_it (id int);', statement].join(BREAK));
      expect(error).toMatchObject({ cause: { code: '42501', message: expect.stringContaining('row-level security policy for table "things"') as string } });
      expect(rowSecurityHint(error)).toContain('NO FORCE ROW LEVEL SECURITY');
      expect(await notes(database)).toEqual(['as before']);
      expect(await exists(database, 'before_it')).toBe(false);
      expect(await applied(database)).toBe(1);
    });

    it('in a piece with a new table and its foreign key, the marks forgotten: it is the UPDATE that stops, not the key', async () => {
      const error = await stopped(database, [PARTS, PARTS_KEY, `${CHANGE};`].join('\n'));
      expect(error).toMatchObject({ cause: { code: '42501', message: expect.stringContaining('row-level security policy for table "things"') as string } });
      // The foreign key's own check would name its query here.
      expect((error as { cause: { where?: string } }).cause.where).toBeUndefined();
      expect(await exists(database, 'parts')).toBe(false);
      expect(await applied(database)).toBe(1);
    });

    it('a foreign key made inside a DO block is stopped too, by its own check', async () => {
      const inBlock = `DO $$ BEGIN ${PARTS_KEY} EXCEPTION WHEN duplicate_object THEN NULL; END $$;`;
      const error = await stopped(database, [PARTS, inBlock].join(BREAK));
      expect(error).toMatchObject({ cause: { code: '42501', where: expect.stringContaining('SELECT fk.') as string } });
      expect(rowSecurityHint(error)).toContain('inside a DO block');
      expect(await exists(database, 'parts')).toBe(false);
      expect(await applied(database)).toBe(1);
    });

    it('a COMMIT in a migration is refused before anything runs', async () => {
      const error = await stopped(database, ['CREATE TABLE before_it (id int);', 'COMMIT;', `${CHANGE};`].join(BREAK));
      expect(error).toMatchObject({ message: expect.stringContaining("must not end the run's transaction (COMMIT)") as string });
      expect(await exists(database, 'before_it')).toBe(false);
      expect(await applied(database)).toBe(1);
    });
  });

  it('with NO FORCE before the change and FORCE after it, the rows are changed and the table is forced again', async () => {
    const database = await usedDatabase();
    await run(database, [NO_FORCE, `${CHANGE};`, FORCE].join(BREAK));
    expect(await notes(database)).toEqual(['changed']);
    expect(await forced(database)).toBe(true);
    expect(await applied(database)).toBe(2);
  });

  // The stop ends with its statement: what follows a row statement in the same run, or in the same piece, is not under it.
  it.each<[string, string]>([
    ['with the marks', BREAK],
    ['the marks forgotten', '\n'],
  ])('a change of rows and then a new table that points at the forced table run together, %s', async (_what, joint) => {
    const database = await usedDatabase();
    await run(database, [NO_FORCE, `${CHANGE};`, FORCE, PARTS, PARTS_KEY].join(joint));
    expect(await notes(database)).toEqual(['changed']);
    expect(await forced(database)).toBe(true);
    expect(await exists(database, 'parts')).toBe(true);
    expect(await applied(database)).toBe(2);
  });

  it('a new table, its foreign key and a statement that touches no forced table run in one piece, the marks forgotten', async () => {
    const database = await usedDatabase();
    await run(database, [PARTS, PARTS_KEY, 'SELECT 1;'].join('\n'));
    expect(await exists(database, 'parts')).toBe(true);
    expect(await applied(database)).toBe(2);
  });

  it('a foreign key made inside a DO block runs with NO FORCE and FORCE around the block', async () => {
    const database = await usedDatabase();
    const inBlock = `DO $$ BEGIN ${PARTS_KEY} EXCEPTION WHEN duplicate_object THEN NULL; END $$;`;
    await run(database, [PARTS, NO_FORCE, inBlock, FORCE].join(BREAK));
    expect(await forced(database)).toBe(true);
    expect(await ask(database, `SELECT conname FROM pg_constraint WHERE conname = 'parts_thing_fk'`)).toHaveLength(1);
    expect(await applied(database)).toBe(2);
  });

  it('⛔ a migration that already ran and that the reader refuses does not stop a later run', async () => {
    const database = await emptyDatabase();
    // It ran as an old one. ⚠ Its COMMIT really ends drizzle's transaction; that is why the reader refuses one in a new migration.
    const ended = ['CREATE TABLE two (id int);', 'COMMIT;'].join(BREAK);
    await applyMigrations({ connectionString: urlOf(database, login), migrationsFolder: await folderOf(FIRST, ended), oldMigrations: 2 });
    expect(await applied(database)).toBe(2);
    await applyMigrations({
      connectionString: urlOf(database, login),
      migrationsFolder: await folderOf(FIRST, ended, 'CREATE TABLE three (id int);'),
      oldMigrations: OLD,
    });
    expect(await exists(database, 'three')).toBe(true);
    expect(await applied(database)).toBe(3);
  });

  it('⛔ a database where a backslash in a plain text is no backslash is refused before anything runs', async () => {
    const database = await usedDatabase();
    await superuser.query(`ALTER DATABASE ${database} SET standard_conforming_strings = off`);
    const error = await stopped(database, 'CREATE TABLE never (id int);');
    expect(error).toMatchObject({ message: expect.stringContaining('standard_conforming_strings is not on') as string });
    expect(await exists(database, 'never')).toBe(false);
    expect(await applied(database)).toBe(1);
  });

  // With the setting off, Postgres reads `\'` as a quote inside the text: the text ends there and the UPDATE is a statement of its own,
  // which the reader did not see and so did not stop. The runner sets it on again before every query.
  it.each([
    ['its name in quotes', 'SET "standard_conforming_strings" = off;'],
    ['inside a DO block', 'DO $$ BEGIN SET standard_conforming_strings = off; END $$;'],
    ['through set_config', `SELECT set_config('standard_conforming_strings', 'off', false);`],
  ])('⛔ a migration that switches off how texts are read (%s) hides no statement in what comes after', async (_, switchOff) => {
    const database = await usedDatabase();
    const text = String.raw`a\'; UPDATE things SET note = $$changed$$; --`;
    // In the file the quote is doubled, as a quote inside a text is written.
    await run(database, [switchOff, `COMMENT ON TABLE things IS '${text.replaceAll("'", "''")}';`].join(BREAK));
    // One COMMENT statement, as the reader read it: its text is all of it. Read the other way the comment would be `a'`.
    expect(await ask(database, `SELECT obj_description('things'::regclass) AS comment`)).toEqual([{ comment: text }]);
    expect(await notes(database)).toEqual(['as before']);
    expect(await applied(database)).toBe(2);
  });

  it('under the same login a second run applies nothing, and is not stopped by what the first one ran', async () => {
    const database = await usedDatabase();
    const later = [NO_FORCE, `UPDATE things SET note = note || ', changed';`, FORCE].join(BREAK);
    await run(database, later);
    await run(database, later);
    expect(await notes(database)).toEqual(['as before, changed']);
    expect(await applied(database)).toBe(2);
  });

  it('a new table that points at a table with forced row security runs', async () => {
    const database = await usedDatabase();
    await run(database, [PARTS, PARTS_KEY].join(BREAK));
    expect(await exists(database, 'parts')).toBe(true);
    expect(await applied(database)).toBe(2);
  });

  it('a superuser changes the rows without more, and a second run applies nothing', async () => {
    const database = await usedDatabase();
    const later = `UPDATE things SET note = note || ', changed';`;
    // The login of DATABASE_URL itself.
    const asSuperuser = async (): Promise<void> =>
      applyMigrations({ connectionString: urlOf(database), migrationsFolder: await folderOf(FIRST, later), oldMigrations: OLD });
    await asSuperuser();
    await asSuperuser();
    expect(await notes(database)).toEqual(['as before, changed']);
    expect(await applied(database)).toBe(2);
  });
});
