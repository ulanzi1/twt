// What the stop for later migrations is put around (Story 14.13, AC6; `2026-12-31-764` DL4), without a database. That it stops, and what
// it lets through, is in tests/integration/migrations/later-migrations.spec.ts.

import { fileURLToPath } from 'node:url';

import { readMigrationFiles } from 'drizzle-orm/migrator';
import { describe, expect, it } from 'vitest';

import { rowSecurityHint, touchesRows } from '../../scripts/apply-migrations.js';

describe('touchesRows', () => {
  it.each([
    'UPDATE t SET a = 1',
    '  insert into t values (1);',
    '(SELECT 1)',
    '-- a line\n\n/* some\nlines */ DO $$ BEGIN END $$;',
    'CREATE TABLE t (a int); DELETE FROM t;',
    `ALTER TABLE t ALTER a SET DEFAULT ';'; UPDATE t SET a = 1`,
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
  ])('no: %s', (piece) => {
    expect(touchesRows(piece)).toBe(false);
  });

  it.each(['/* one /* in */ another */ UPDATE t SET a = 1', '/* without an end UPDATE t SET a = 1'])('⛔ refuses what it cannot read: %s', (piece) => {
    expect(() => touchesRows(piece)).toThrow('cannot read the comments');
  });

  it('reads every migration we have', () => {
    const migrations = readMigrationFiles({ migrationsFolder: fileURLToPath(new URL('../../migrations', import.meta.url)) });
    const wrapped = migrations.filter((migration) => migration.sql.some(touchesRows));
    expect(wrapped.length).toBeGreaterThan(0);
    expect(wrapped.length).toBeLessThan(migrations.length / 4);
  });
});

describe('rowSecurityHint', () => {
  it('says nothing about another error', () => {
    expect(rowSecurityHint(Object.assign(new Error('permission denied for table t'), { code: '42501' }))).toBeUndefined();
    expect(rowSecurityHint('row-level security')).toBeUndefined();
  });
});
