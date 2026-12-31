// What the stop is put around (Story 14.13, AC6; `2026-12-31-764` DL4 and its dated lines), without a database. That it stops, and what
// it lets through, is in tests/integration/migrations/later-migrations.spec.ts.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { readMigrationFiles, type MigrationMeta } from 'drizzle-orm/migrator';
import { describe, expect, it } from 'vitest';

import { OLD_MIGRATIONS, rowSecurityHint, statementsOf, touchesRows, withStops } from '../../scripts/apply-migrations.js';

const FOLDER = fileURLToPath(new URL('../../migrations', import.meta.url));
const STRINGS = 'SET LOCAL standard_conforming_strings = on';
const OFF = 'SET LOCAL row_security = off';
const ON = 'SET LOCAL row_security = on';
/**
 * The old migrations that hold a statement which begins with one of the words. They never get the stop; the list shows when the
 * reader changes its mind about real text. Read off on 2026-12-31, where the first reader and this one agreed on every piece.
 */
const OLD_WITH_ROW_STATEMENTS = [
  ...['0002', '0007', '0009', '0011', '0013', '0035', '0076', '0093', '0114', '0153', '0154', '0155'],
  ...['0168', '0176', '0182', '0183', '0187', '0188', '0194', '0206', '0237', '0238', '0272'],
];

describe('touchesRows', () => {
  it.each([
    'UPDATE t SET a = 1',
    '  insert into t values (1);',
    '(SELECT 1)',
    '-- a line\n\n/* some\nlines */ DO $$ BEGIN END $$;',
    'CREATE TABLE t (a int); DELETE FROM t;',
    `ALTER TABLE t ALTER a SET DEFAULT ';'; UPDATE t SET a = 1`,
    // Every word of the list.
    ...['INSERT INTO t VALUES (1)', 'UPDATE t SET a = 1', 'DELETE FROM t', 'MERGE INTO t USING u ON true WHEN MATCHED THEN DELETE', 'DO $$ BEGIN END $$'],
    ...['SELECT 1', 'WITH w AS (SELECT 1) SELECT * FROM w', 'COPY t TO STDOUT', 'CALL p()', 'EXPLAIN ANALYZE UPDATE t SET a = 1', 'EXECUTE p'],
    ...['DECLARE c CURSOR FOR SELECT * FROM t', 'TABLE t', 'VALUES ((SELECT count(*) FROM t))'],
    // ⛔ Valid for Postgres, and misread by the first reader (code review of 2026-12-31): each ran without the stop or was refused.
    `/* outer /* inner */ -- outer */ UPDATE t SET a = 1;`,
    `/* outer /* inner */ it's still outer */ UPDATE t SET a = 1;`,
    `/* a /* b */ " */ UPDATE t SET a = 1 WHERE "id" = 1;`,
    `/* a /* b */ $$ */ UPDATE t SET a = 1; COMMENT ON TABLE t IS $$z$$;`,
    '/* a /* b */ c */ UPDATE t SET a = 1',
    '-- why\rUPDATE t SET a = 1;',
    '-- one\r-- two\rUPDATE t SET a = 1;',
    'CREATE TABLE helper$tag$ (id int); UPDATE t SET a = 1; DROP TABLE helper$tag$;',
    'CREATE TABLE h$$ (id int); UPDATE t SET a = 1; DROP TABLE h$$;',
    `COMMENT ON TABLE t IS E'a'\n'\\''; UPDATE t SET a = 1; --'`,
    `COMMENT ON TABLE t IS E'a' \t\n  -- between\n  '\\''; UPDATE t SET a = 1; --'`,
    // ⛔ Misread by the second reader too: a comment BEFORE the line break does not end the text either.
    `COMMENT ON TABLE t IS E'a' -- why\n'\\''; UPDATE t SET a = 1; --'`,
    `COMMENT ON TABLE t IS E'a'--why\r'\\''; UPDATE t SET a = 1; --'`,
    // Other places where a quote, a mark or a `$` could mislead.
    `COMMENT ON TABLE t IS 'a'\n'b; '; UPDATE t SET a = 1;`,
    `CREATE TABLE "it's" (id int); UPDATE t SET a = 1; DROP TABLE "it's";`,
    `COMMENT ON TABLE t IS $q$it's$q$; UPDATE t SET a = 1;`,
    'CREATE FUNCTION f() RETURNS text LANGUAGE sql AS $ä$ SELECT 1 $ä$; UPDATE t SET a = 1;',
    'PREPARE p (int) AS SELECT $1; UPDATE t SET a = 1;',
    'CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN ATOMIC SELECT CASE WHEN true THEN 1 END; END; UPDATE t SET a = 1;',
    '-- /*\nUPDATE t SET a = 1; -- */',
  ])('yes: %s', (piece) => {
    expect(touchesRows(piece)).toBe(true);
  });

  it.each([
    '',
    '-- only a comment, with no line after it',
    'ALTER TABLE t ADD CONSTRAINT f FOREIGN KEY (a) REFERENCES u (id) ON UPDATE CASCADE ON DELETE SET NULL;',
    'CREATE FUNCTION f() RETURNS trigger LANGUAGE plpgsql AS $body$ BEGIN; UPDATE t SET a = 1; END $body$;',
    `COMMENT ON TABLE t IS 'one; UPDATE two; it''s';`,
    `COMMENT ON TABLE t IS E'one\\'; UPDATE two';`,
    'CREATE TABLE "a; UPDATE b" (c int); -- ; UPDATE t',
    'CREATE POLICY p ON t FOR SELECT USING (true);',
    // A comment in a comment hides what stands in it, to its real end.
    '/* outer /* inner */ UPDATE t SET a = 1; still outer */ CREATE TABLE u (id int);',
    `-- UPDATE t SET a = 1;\r\nCREATE TABLE u (id int);`,
    // Where Postgres reads one text, name or statement, so do we.
    `COMMENT ON TABLE t IS 'a'\n'; UPDATE t SET a = 1; ';`,
    // The `$b$` belongs to the name; what follows is one text in quotes.
    `CREATE TABLE a$b$ (c text DEFAULT 'x$b$; UPDATE t SET a = 1; --');`,
    // One E text over two lines, a comment before the line break: its second line is no text of its own.
    `COMMENT ON TABLE t IS E'a' -- why\n'\\'; UPDATE t SET a = 1; ';`,
    'SAVEPOINT s; ROLLBACK WORK TO SAVEPOINT s; ROLLBACK TRANSACTION TO s;',
    // A prepared statement that is called `transaction` ends nothing.
    'PREPARE transaction AS SELECT 1; PREPARE transaction (int) AS SELECT $1; PREPARE "transaction" AS SELECT 1;',
    // The setting's name inside a text or a quoted name is no use of it.
    `COMMENT ON TABLE t IS 'standard_conforming_strings'; CREATE TABLE "standard_conforming_strings" (id int);`,
    'CREATE FUNCTION f() RETURNS int LANGUAGE sql AS $ä$ SELECT 1; UPDATE t SET a = 1 RETURNING 1 $ä$;',
    'CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN ATOMIC UPDATE t SET a = 1; SELECT 1; END;',
    'CREATE OR REPLACE PROCEDURE p() LANGUAGE sql BEGIN ATOMIC DELETE FROM t; INSERT INTO t VALUES (1); END',
    'CREATE RULE r AS ON INSERT TO t DO ALSO (UPDATE u SET a = 1; DELETE FROM u);',
    'CREATE TABLE selects (id int); ALTER TABLE update_log ADD COLUMN do_it int;',
    // The words must begin the statement.
    'ALTER TABLE t ADD COLUMN b int DEFAULT 1; CREATE INDEX i ON t (b) WHERE b IN (SELECT 1);',
    'SAVEPOINT s; ROLLBACK TO SAVEPOINT s; RELEASE s;',
  ])('no: %s', (piece) => {
    expect(touchesRows(piece)).toBe(false);
  });

  it.each([
    ['a comment', '/* without an end UPDATE t SET a = 1'],
    ['a comment', '/* one /* in */ and no end of the outer one UPDATE t SET a = 1'],
    ['a text in quotes', `COMMENT ON TABLE t IS 'no end; UPDATE t SET a = 1`],
    ['a text in quotes', `COMMENT ON TABLE t IS E'ends in a backslash\\'; UPDATE t SET a = 1`],
    ['a quoted name', 'CREATE TABLE "no end (id int); UPDATE t SET a = 1'],
    ['a dollar-quoted text', 'DO $a$ BEGIN END $b$; UPDATE t SET a = 1'],
  ])('⛔ refuses what does not end (%s): %s', (what, piece) => {
    expect(() => touchesRows(piece)).toThrow(`cannot read this statement (${what} does not end)`);
  });

  it.each(['COMMIT;', 'CREATE TABLE u (id int); commit', 'ROLLBACK', 'ROLLBACK WORK;', 'ABORT;', 'END;', '-- why\n/* so */ End', `PREPARE TRANSACTION 'x';`, `prepare transaction $$x$$`, `PREPARE TRANSACTION U&'x'`, `Prepare Transaction E'x'`, 'PREPARE TRANSACTION'])(
    '⛔ refuses a statement that would end the transaction of the run: %s',
    (piece) => {
      expect(() => touchesRows(piece)).toThrow("must not end the run's transaction");
    },
  );
});

describe('a routine written with BEGIN ATOMIC', () => {
  const routine = 'CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN ATOMIC';

  // ⛔ Columns and routines called begin, case or end are valid, and misled both earlier readers, which counted those words.
  it.each([
    `${routine} SELECT 1 AS begin; END; UPDATE t SET a = 1; SELECT 2 AS end;`,
    `${routine} SELECT c.case FROM c; END; UPDATE t SET a = 1; SELECT x.end FROM x;`,
    `${routine} SELECT 1 AS end; SELECT 2; END; UPDATE t SET a = 1;`,
    `${routine} END; UPDATE t SET a = 1;`,
    `CREATE OR REPLACE PROCEDURE p() LANGUAGE sql BEGIN ATOMIC SELECT 1; -- last\n /* then */ END; UPDATE t SET a = 1;`,
    'CREATE FUNCTION begin() RETURNS int LANGUAGE sql RETURN 1; UPDATE t SET a = 1; SELECT 1 AS end;',
    // A column, parameter or type called atomic, directly before the END of a CASE or before a label end: it closes no body.
    `${routine} SELECT CASE WHEN true THEN atomic END FROM t; END; UPDATE t SET a = 1;`,
    'CREATE FUNCTION f(atomic int) RETURNS int LANGUAGE sql BEGIN ATOMIC SELECT CASE WHEN true THEN 1 ELSE atomic END; END; UPDATE t SET a = 1;',
    `${routine} SELECT x.atomic end FROM x; END; UPDATE t SET a = 1;`,
    `${routine} SELECT CASE WHEN true THEN 1::atomic END; END; UPDATE t SET a = 1;`,
    // The words begin and atomic where they open no body: a routine's name, a parameter and its type, a view, a name with a dot.
    'CREATE FUNCTION atomic() RETURNS int LANGUAGE sql RETURN 1; UPDATE t SET a = 1;',
    'CREATE FUNCTION f(begin atomic) RETURNS int LANGUAGE sql RETURN 1; UPDATE t SET a = 1;',
    'CREATE VIEW v AS SELECT begin atomic FROM periods; UPDATE t SET a = 1;',
    'CREATE FUNCTION begin.atomic() RETURNS int LANGUAGE sql RETURN 1; UPDATE t SET a = 1;',
    // A comment between the two words; a routine that is not the piece's first statement; two routines.
    'CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN /* so */\n ATOMIC SELECT 1; END; UPDATE t SET a = 1;',
    `CREATE TABLE u (id int); ${routine} SELECT 1; END; UPDATE t SET a = 1;`,
    `${routine} SELECT 1; END; CREATE FUNCTION g() RETURNS int LANGUAGE sql BEGIN ATOMIC SELECT 2; END; UPDATE t SET a = 1;`,
  ])('a row statement behind it is seen: %s', (piece) => {
    expect(touchesRows(piece)).toBe(true);
  });

  it.each([
    `${routine} UPDATE t SET a = 1; SELECT 1 AS end; SELECT CASE WHEN true THEN 1 END; SELECT x.begin FROM x; END;`,
    `${routine} SELECT 1 AS begin; SELECT 2 AS "end"; END`,
    'CREATE FUNCTION app.begin() RETURNS int LANGUAGE sql RETURN 1;',
    'create function f() returns int language sql begin atomic update t set a = 1; end',
    `${routine} SELECT CASE WHEN true THEN atomic END FROM t; UPDATE t SET a = 1; END`,
  ])('what stands in its body is no statement of the piece: %s', (piece) => {
    expect(touchesRows(piece)).toBe(false);
  });

  it('is cut where Postgres cuts it', () => {
    const one = `${routine} SELECT 1 AS begin; SELECT 2 AS end; SELECT CASE WHEN true THEN 3 END; END`;
    expect(statementsOf(`${one}; SELECT 9`).map((statement) => statement.text)).toEqual([one, ' SELECT 9']);
  });

  it.each([
    ['CREATE FUNCTION begin() RETURNS int LANGUAGE sql RETURN 1; UPDATE t SET a = 1; END;', "must not end the run's transaction (END)"],
    ['CREATE FUNCTION app.begin() RETURNS int LANGUAGE sql RETURN 1; COMMIT; DELETE FROM t; SELECT x.end FROM x;', "must not end the run's transaction (COMMIT)"],
    [`${routine} SELECT 1; UPDATE t SET a = 1;`, "a routine's BEGIN ATOMIC body does not end"],
    [`${routine} SELECT 1 AS end`, "a routine's BEGIN ATOMIC body does not end"],
  ])('⛔ refuses: %s', (piece, why) => {
    expect(() => touchesRows(piece)).toThrow(why);
  });
});

describe('what would let the reader and Postgres read differently later', () => {
  it.each([
    'SET standard_conforming_strings = off;',
    'CREATE TABLE u (id int); set local Standard_Conforming_Strings to off',
    'RESET standard_conforming_strings',
    'ALTER ROLE x IN DATABASE y SET standard_conforming_strings = off',
  ])(
    '⛔ refuses a statement that names the setting standard_conforming_strings: %s',
    (piece) => {
      expect(() => touchesRows(piece)).toThrow('must not name the setting standard_conforming_strings');
    },
  );

  // Postgres 16 answers a vertical tab with a syntax error; 17 reads it as white space, also between the lines of one text.
  it.each(['SELECT\v1', 'CREATE TABLE u (id int\v)', `COMMENT ON TABLE t IS E'a'\v\n'\\''; UPDATE t SET a = 1; --'`])('⛔ refuses a vertical tab outside a text: %j', (piece) => {
    expect(() => touchesRows(piece)).toThrow('a vertical tab outside a text');
  });

  it('a vertical tab inside a text, a comment or a quoted name is read', () => {
    expect(touchesRows(`COMMENT ON TABLE t IS 'a\vb'; /* \v */ CREATE TABLE "a\vb" (id int); COMMENT ON TABLE u IS $$a\vb$$; -- \v\nUPDATE t SET a = 1`)).toBe(true);
  });
});

describe('statementsOf', () => {
  it('cuts a piece at the `;` that end statements, and drops what is only a comment', () => {
    const piece = `-- first\nCREATE TABLE u (id int, note text DEFAULT ';');\n/* then */ UPDATE t SET a = 1 ;; -- done\n`;
    expect(statementsOf(piece)).toEqual([
      { text: `-- first\nCREATE TABLE u (id int, note text DEFAULT ';')`, touchesRows: false },
      { text: '\n/* then */ UPDATE t SET a = 1 ', touchesRows: true },
    ]);
  });

  it('does not cut inside the body of a routine written in SQL, or inside brackets', () => {
    const routine = 'CREATE FUNCTION f() RETURNS int LANGUAGE sql BEGIN ATOMIC UPDATE t SET a = 1; SELECT 1; END';
    const rule = 'CREATE RULE r AS ON INSERT TO t DO ALSO (UPDATE u SET a = 1; DELETE FROM u)';
    expect(statementsOf(`${routine};${rule};SELECT 1`).map((statement) => statement.text)).toEqual([routine, rule, 'SELECT 1']);
  });
});

describe('withStops', () => {
  const migration = (folderMillis: number, ...sql: string[]): MigrationMeta => ({ sql, bps: true, folderMillis, hash: `h${String(folderMillis)}` });

  it('puts the stop around each row statement by itself, leaves a piece without one whole, and sets how texts are read before every query', () => {
    const untouched = '-- a new table\nCREATE TABLE u (id int);\n';
    const mixed = 'CREATE TABLE parts (id int);\nALTER TABLE parts ADD CONSTRAINT f FOREIGN KEY (id) REFERENCES t (id);\nUPDATE t SET a = 1;\nSELECT 1;';
    const [given] = withStops([migration(10, untouched, mixed)], 0, undefined);
    expect(given).toEqual({
      ...migration(10),
      sql: [
        ...[STRINGS, untouched],
        ...[STRINGS, 'CREATE TABLE parts (id int)'],
        ...[STRINGS, '\nALTER TABLE parts ADD CONSTRAINT f FOREIGN KEY (id) REFERENCES t (id)'],
        ...[STRINGS, OFF, '\nUPDATE t SET a = 1', ON],
        ...[STRINGS, OFF, '\nSELECT 1', ON],
      ],
    });
  });

  it('⛔ leaves the old migrations alone, by their place in the journal', () => {
    const all = [migration(10, 'UPDATE t SET a = 1'), migration(20, 'UPDATE t SET a = 2'), migration(30, 'UPDATE t SET a = 3')];
    const given = withStops(all, 2, undefined);
    expect(given.map((one) => one.sql.length)).toEqual([1, 1, 4]);
    expect(given.slice(0, 2)).toEqual(all.slice(0, 2));
  });

  it('⛔ an applied migration that cannot be read does not stop a later run; a pending one does', () => {
    const applied = migration(20, '/* a comment without an end', 'COMMIT');
    const all = [migration(10, 'SELECT 1'), applied, migration(30, 'UPDATE t SET a = 3')];
    // Applied up to 20: only the third is pending. Drizzle's rule: pending when the newest applied date is BELOW the migration's.
    const given = withStops(all, 0, 20);
    // An applied one that can be read gets the stop all the same: drizzle does not run it, and nothing rests on our copy of its rule.
    expect(given[0]?.sql).toEqual([STRINGS, OFF, 'SELECT 1', ON]);
    expect(given[1]).toBe(applied);
    expect(given[2]?.sql).toEqual([STRINGS, OFF, 'UPDATE t SET a = 3', ON]);
    // Nothing applied, or the tracking table empty after a failed first run: all are pending, so the same file is read, and refused.
    expect(() => withStops(all, 0, undefined)).toThrow('cannot read this statement');
    expect(() => withStops(all, 0, 19)).toThrow('cannot read this statement');
  });
});

describe('the real folder', () => {
  const migrations = readMigrationFiles({ migrationsFolder: FOLDER });
  const journal = JSON.parse(readFileSync(`${FOLDER}/meta/_journal.json`, 'utf8')) as { entries: { tag: string }[] };

  it('⛔ OLD_MIGRATIONS still ends at 0275: the old ones are the journal\'s first 272, no more', () => {
    expect(OLD_MIGRATIONS).toBe(272);
    expect(journal.entries[OLD_MIGRATIONS - 1]?.tag).toBe('0275_statement-list-days-printed');
  });

  it('reads every piece of every migration, and finds the row statements where they are', () => {
    // Every piece, not only up to a file's first row statement: a piece that cannot be read throws here.
    const withRows = migrations.map((migration, place) => (migration.sql.map(touchesRows).includes(true) ? journal.entries[place]?.tag.slice(0, 4) : undefined));
    expect(withRows.slice(0, OLD_MIGRATIONS).filter((tag) => tag !== undefined)).toEqual(OLD_WITH_ROW_STATEMENTS);
  });
});

describe('rowSecurityHint', () => {
  const refused = (message: string): Error => Object.assign(new Error(message), { code: '42501' });

  it('names the way out when Postgres stopped a statement under the stop, also inside what drizzle wraps it in', () => {
    const stopped = refused('query would be affected by row-level security policy for table "members"');
    expect(rowSecurityHint(stopped)).toContain('NO FORCE ROW LEVEL SECURITY');
    expect(rowSecurityHint(new Error('Failed query', { cause: stopped }))).toContain('NO FORCE ROW LEVEL SECURITY');
  });

  it('says nothing about another error', () => {
    expect(rowSecurityHint(refused('permission denied for table t'))).toBeUndefined();
    expect(rowSecurityHint(refused('new row violates row-level security policy for table "t"'))).toBeUndefined();
    expect(rowSecurityHint('query would be affected by row-level security policy')).toBeUndefined();
  });
});
