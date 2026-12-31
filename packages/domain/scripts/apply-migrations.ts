// What `pnpm db:migrate` does (Story 14.13; `2026-12-31-764` DL4 and its dated lines). `migrate.ts` is the command; this file only
// has the work, with a folder and an address as arguments, so that a test can call it and importing it starts nothing.
//
// ⛔ Why a migration is not simply given to drizzle: a deployment's login is no superuser, and our tables force row security on their
// owner too. A migration that changes stored rows then finds none: `UPDATE 0`, no error, and a check that reads rows passes. In
// development and CI the login is a superuser, so nothing would ever show it. With `row_security = off` Postgres refuses such a statement
// instead of leaving rows out (it does NOT switch row security off for a login it binds; for a superuser it changes nothing), also when
// the table is empty.
//
// Which migrations get the stop: every one after the first OLD_MIGRATIONS of the journal, on every database, also an empty one. So CI's
// image check, which migrates an empty database under a login shaped like a deployment's, stops most such migrations in their pull
// request (not one whose statement Postgres only reaches when rows are stored: that one is stopped at a deployment).
// The old ones never get it: 13 of them would stop (F14). They were tried as they are from an empty database, which is the only way a
// deployment's database gets them, all in one run: the same rows under either login.
//
// ⛔ Only around the statements that read or change rows, never for the whole run and never for ALTER TABLE: a foreign key to a table with
// forced row security would stop too, and 122 of our first 272 migrations with it (F14). What is not caught is in the README, §3.

import { readMigrationFiles, type MigrationConfig, type MigrationMeta } from 'drizzle-orm/migrator';

import { createDb, type Db } from '../src/db.js';

/**
 * The migrations that existed when the stop was built: the journal's first 272, `0000` to `0275_statement-list-days-printed` (four
 * numbers were never used). ⛔ Never raise it: a migration left out of the stop can miss rows without a word.
 */
export const OLD_MIGRATIONS = 272;

/** A statement that begins with one of these reads or changes rows. `DECLARE`, not `FETCH`: a cursor's query is read when it is declared. */
const ROW_WORDS = new Set(['INSERT', 'UPDATE', 'DELETE', 'MERGE', 'DO', 'SELECT', 'WITH', 'COPY', 'CALL', 'EXPLAIN', 'EXECUTE', 'DECLARE', 'TABLE', 'VALUES']);
/** After one of these the run's one transaction is over: `SET LOCAL` then only warns, and what ran before stays when a later statement fails. */
const ENDS_THE_RUN = new Set(['COMMIT', 'ROLLBACK', 'ABORT', 'END']);

/** Postgres 16's white space (scan.l). A vertical tab is refused below: 16 answers it with a syntax error, and 17 reads it as white space. */
const WHITESPACE = new Set([' ', '\t', '\n', '\r', '\f']);
const WORD_START = /[A-Za-z_\u0080-\uffff]/;
const WORD_REST = /[A-Za-z0-9_$\u0080-\uffff]*/y;
const NUMBER_REST = /[A-Za-z0-9_.]*/y;
const DOLLAR_QUOTE = /\$(?:[A-Za-z_\u0080-\uffff][A-Za-z0-9_\u0080-\uffff]*)?\$/y;

export interface Statement {
  /** As it stands in the file, with its comments and without the `;` that ends it. */
  readonly text: string;
  readonly touchesRows: boolean;
}

/**
 * The statements of one piece of a migration (what stands between two `--> statement-breakpoint` marks). A piece should be one
 * statement; where somebody forgot a mark it is several.
 *
 * It reads the text as Postgres does (scan.l), because whatever it reads differently can hide a statement: comments may hold comments;
 * a `--` comment ends at `\n` or `\r`; a `$` inside a name begins no dollar quote; a text in quotes goes on when only white space
 * with a line break in it and `--` comments stand before the next quote, and an `E'…'` text keeps its backslashes there.
 * `standard_conforming_strings` must be on: applyMigrations asks before the run, and withStop sets it before every query.
 * A `;` ends a statement only outside brackets and outside the body of a routine written in SQL. That body, by Postgres's grammar
 * (gram.y, `routine_body`; tried on 16): it opens at `BEGIN ATOMIC` inside CREATE [OR REPLACE] FUNCTION | PROCEDURE, each of its
 * statements ends with `;`, none can begin with END, and so it closes at the first END that stands directly behind a `;` or behind
 * the opening BEGIN ATOMIC. ⛔ Not by counting BEGIN, CASE and END, as psql does: a column or routine called so misleads a count.
 *
 * @throws when a comment, a text, a quoted name or a routine's body does not end; when a statement would end the run's transaction or
 *   names `standard_conforming_strings` as a bare word; at a vertical tab outside a text, a comment or a quoted name.
 */
export function statementsOf(piece: string): Statement[] {
  const statements: Statement[] = [];
  const end = piece.length;
  let start = 0;
  let words: string[] = [];
  let hasCode = false;
  let brackets = 0;
  /** Inside the BEGIN ATOMIC … END of a routine. */
  let inBody = false;
  /** The token of code before this one: a word in capitals, `;`, `BEGIN ATOMIC` for the two words that open a body, or nothing for any other. */
  let previous = '';
  /** The statement's first three tokens of code: a word in capitals, or the sign that begins any other token. */
  let tokens: string[] = [];
  let at = 0;

  const unreadable = (what: string): never => {
    throw new Error(`[migrate] cannot read this statement (${what} does not end), so nothing is run: ${piece.slice(start).trim().slice(0, 120)}`);
  };
  /** From the quote that opens a text to behind the quote that closes it, its continuations on later lines included. */
  const behindText = (open: number, backslashes: boolean): number => {
    let i = open + 1;
    for (;;) {
      for (;;) {
        if (i >= end) return unreadable('a text in quotes');
        const sign = piece[i];
        if (backslashes && sign === '\\') i += 2;
        else if (sign !== "'") i += 1;
        else if (piece[i + 1] === "'") i += 2;
        else break;
      }
      i += 1;
      // Does it go on? Only white space and `--` comments may stand before the next quote, with a line break among them (a comment
      // ends at one). ⛔ Also a comment BEFORE the first line break: `E'a' -- why` and `'\''` on the next line are one text.
      let next = i;
      let lineBreak = false;
      for (;;) {
        const sign = piece[next];
        if (sign === '\n' || sign === '\r') lineBreak = true;
        else if (sign === '-' && piece[next + 1] === '-') {
          while (next < end && piece[next] !== '\n' && piece[next] !== '\r') next += 1;
          continue;
        } else if (sign === undefined || !WHITESPACE.has(sign)) break;
        next += 1;
      }
      if (!lineBreak || piece[next] !== "'") return i;
      i = next + 1;
    }
  };
  const close = (semicolon: number): void => {
    if (hasCode) {
      const [first = '', second, third] = words;
      if (inBody) unreadable("a routine's BEGIN ATOMIC body");
      // ROLLBACK [WORK | TRANSACTION] TO a savepoint ends nothing.
      const toSavepoint = first === 'ROLLBACK' && (second === 'TO' || ((second === 'WORK' || second === 'TRANSACTION') && third === 'TO'));
      // PREPARE TRANSACTION and then a text of any kind. Only `PREPARE transaction AS …` and `PREPARE transaction (…) AS …` are a
      // prepared statement of that name.
      const prepared = tokens[0] === 'PREPARE' && tokens[1] === 'TRANSACTION' && tokens[2] !== 'AS' && tokens[2] !== '(';
      if ((ENDS_THE_RUN.has(first) && !toSavepoint) || prepared) {
        throw new Error(`[migrate] a migration must not end the run's transaction (${first}), so nothing is run: ${piece.slice(start, semicolon).trim().slice(0, 120)}`);
      }
      statements.push({ text: piece.slice(start, semicolon), touchesRows: ROW_WORDS.has(first) });
    }
    start = semicolon + 1;
    words = [];
    hasCode = false;
    brackets = 0;
    inBody = false;
    previous = '';
    tokens = [];
  };

  while (at < end) {
    const sign = piece.charAt(at);
    if (WHITESPACE.has(sign)) {
      at += 1;
    } else if (sign === '-' && piece[at + 1] === '-') {
      while (at < end && piece[at] !== '\n' && piece[at] !== '\r') at += 1;
    } else if (sign === '/' && piece[at + 1] === '*') {
      let depth = 1;
      at += 2;
      while (depth > 0) {
        if (at >= end) unreadable('a comment');
        if (piece[at] === '/' && piece[at + 1] === '*') {
          depth += 1;
          at += 2;
        } else if (piece[at] === '*' && piece[at + 1] === '/') {
          depth -= 1;
          at += 2;
        } else at += 1;
      }
    } else if (sign === ';' && brackets === 0 && !inBody) {
      close(at);
      at += 1;
    } else if (sign === '\v') {
      throw new Error(`[migrate] a vertical tab outside a text, a comment or a quoted name, so nothing is run: ${piece.slice(start).trim().slice(0, 120)}`);
    } else {
      hasCode = true;
      let token = '';
      if (sign === "'") {
        at = behindText(at, false);
      } else if (sign === '"') {
        at += 1;
        for (;;) {
          if (at >= end) unreadable('a quoted name');
          if (piece[at] !== '"') at += 1;
          else if (piece[at + 1] === '"') at += 2;
          else break;
        }
        at += 1;
      } else if (sign === '$') {
        DOLLAR_QUOTE.lastIndex = at;
        const tag = DOLLAR_QUOTE.exec(piece)?.[0];
        if (tag === undefined) {
          at += 1; // `$1`
        } else {
          const closing = piece.indexOf(tag, at + tag.length);
          if (closing < 0) unreadable('a dollar-quoted text');
          at = closing + tag.length;
        }
      } else if (WORD_START.test(sign)) {
        WORD_REST.lastIndex = at + 1;
        WORD_REST.exec(piece);
        const word = piece.slice(at, WORD_REST.lastIndex).toUpperCase();
        at = WORD_REST.lastIndex;
        if (word === 'E' && piece[at] === "'") {
          at = behindText(at, true);
        } else {
          if (word === 'STANDARD_CONFORMING_STRINGS') {
            throw new Error(`[migrate] a migration must not name the setting standard_conforming_strings (the migrations are read with it on), so nothing is run: ${piece.slice(start).trim().slice(0, 120)}`);
          }
          if (words.length < 4) words.push(word);
          token = word;
          const [first, second, third, fourth] = words;
          const routine = first === 'CREATE' && (isRoutine(second) || (second === 'OR' && third === 'REPLACE' && isRoutine(fourth)));
          if (routine && brackets === 0) {
            if (!inBody && word === 'ATOMIC' && previous === 'BEGIN') {
              inBody = true;
              token = 'BEGIN ATOMIC'; // ⛔ not ATOMIC: a column, parameter or type may be called atomic, and stand before a CASE's END
            } else if (inBody && word === 'END' && (previous === ';' || previous === 'BEGIN ATOMIC')) inBody = false;
          }
        }
      } else if (sign >= '0' && sign <= '9') {
        NUMBER_REST.lastIndex = at + 1;
        NUMBER_REST.exec(piece);
        at = NUMBER_REST.lastIndex;
      } else {
        if (sign === '(') brackets += 1;
        else if (sign === ')' && brackets > 0) brackets -= 1;
        else if (sign === ';') token = ';'; // inside brackets or a routine's body: it ends no statement of the piece
        at += 1;
      }
      previous = token;
      if (tokens.length < 3) tokens.push(token === '' ? sign : token);
    }
  }
  close(end);
  return statements;
}

function isRoutine(word: string | undefined): boolean {
  return word === 'FUNCTION' || word === 'PROCEDURE';
}

/** Does this piece hold a statement that reads or changes rows? */
export function touchesRows(piece: string): boolean {
  return statementsOf(piece).some((statement) => statement.touchesRows);
}

/**
 * Sent before every query of a migration that gets the stop. Postgres reads a whole query string with the setting as it is when the
 * string arrives (tried on 16). A migration can switch it off in ways the reader does not see (the name in quotes, inside a DO block,
 * `set_config`); the next query would then be read with a backslash as an escape, and a statement could hide behind a text.
 */
const STRINGS_ON = 'SET LOCAL standard_conforming_strings = on';

/** `SET LOCAL`: it needs, and ends with, the one transaction in which drizzle runs all pending migrations. */
function withStop(migration: MigrationMeta): MigrationMeta {
  return {
    ...migration, // the hash and the date stay the file's own
    sql: migration.sql.flatMap((piece) => {
      const statements = statementsOf(piece);
      // Nothing to stop: the piece goes as it is. Otherwise each statement goes by itself, so that a foreign key which shares a piece
      // with a row statement (a forgotten mark) is not put under the stop with it (F14).
      if (!statements.some((statement) => statement.touchesRows)) return [STRINGS_ON, piece];
      return statements.flatMap(({ text, touchesRows: rows }) =>
        rows ? [STRINGS_ON, 'SET LOCAL row_security = off', text, 'SET LOCAL row_security = on'] : [STRINGS_ON, text],
      );
    }),
  };
}

/**
 * The folder's migrations as they are given to drizzle. The first `oldMigrations` of the journal are left as they are; every other one
 * gets the stop. ⛔ One exception: a migration that cannot be read and that drizzle will not run (applied, by drizzle's rule of dates)
 * is left as it is: it must not be able to stop a later run. (Those that can be read get the stop although drizzle will not run them:
 * so a mistake in our copy of drizzle's rule cannot take the stop from a migration that does run.)
 *
 * @param lastApplied `created_at` of the newest applied migration, as drizzle reads it; undefined when none is applied.
 */
export function withStops(migrations: readonly MigrationMeta[], oldMigrations: number, lastApplied: number | undefined): MigrationMeta[] {
  // Pending: drizzle's own rule (pg-core/dialect.js).
  const pending = (migration: MigrationMeta): boolean => lastApplied === undefined || lastApplied < migration.folderMillis;
  return migrations.map((migration, place) => {
    if (place < oldMigrations) return migration;
    try {
      return withStop(migration);
    } catch (unreadable) {
      if (pending(migration)) throw unreadable;
      return migration;
    }
  });
}

/** What `migrate()` of drizzle-orm/node-postgres/migrator.js calls; its types hide both. ⚠ Look there again when drizzle is upgraded. */
interface DrizzleInside {
  readonly dialect: { migrate(migrations: MigrationMeta[], session: unknown, config: MigrationConfig): Promise<void> };
  readonly session: unknown;
}

/** As drizzle asks it (pg-core/dialect.js), before drizzle has made its table. */
async function dateOfLastApplied(db: Db): Promise<number | undefined> {
  const table = await db.execute<{ yes: boolean }>(`SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS yes`);
  if (table.rows[0]?.yes !== true) return undefined;
  const newest = await db.execute<{ created_at: string | null }>('SELECT created_at FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1');
  const row = newest.rows[0];
  return row === undefined ? undefined : Number(row.created_at);
}

/** The reader takes a backslash in a plain text for a backslash. With this setting off Postgres does not, and a statement could hide. */
async function refuseOldStrings(db: Db): Promise<void> {
  const setting = await db.execute<{ value: string }>(`SELECT current_setting('standard_conforming_strings') AS value`);
  if (setting.rows[0]?.value !== 'on') {
    throw new Error('[migrate] standard_conforming_strings is not on for this login or database, so the migrations cannot be read safely; nothing is run.');
  }
}

export interface ApplyMigrationsOptions {
  readonly connectionString: string;
  readonly migrationsFolder: string;
  /** How many of the journal's first migrations never get the stop. The command gives OLD_MIGRATIONS; without it every migration gets the stop. */
  readonly oldMigrations?: number;
  /** An idle connection broke. The command ends the process: a half-seen run must not look like a success. */
  readonly onPoolError?: (error: Error & { code?: string }) => void;
}

/** Applies every pending migration of the folder in one transaction: all of them, or nothing. */
export async function applyMigrations({ connectionString, migrationsFolder, oldMigrations = 0, onPoolError }: ApplyMigrationsOptions): Promise<void> {
  // max: 1 — migrations run serially; a single connection prevents concurrent
  // apply. logger: false — never emit DDL via the query logger, even when
  // DRIZZLE_LOG_QUERIES=1, to avoid leaking schema details from migration runs.
  const { db, pool } = createDb(connectionString, { max: 1, logger: false });
  if (onPoolError) pool.on('error', onPoolError);

  const config: MigrationConfig = { migrationsFolder, migrationsTable: '__drizzle_migrations', migrationsSchema: 'drizzle' };
  try {
    const { dialect, session } = db as unknown as DrizzleInside;
    await refuseOldStrings(db);
    await dialect.migrate(withStops(readMigrationFiles(config), oldMigrations, await dateOfLastApplied(db)), session, config);
  } finally {
    // Don't let a pool.end() failure (idle-client teardown race) mask a
    // successful run — log and continue.
    await pool.end().catch((e: unknown) => {
      console.warn('[migrate] pool.end() warning:', e);
    });
  }
}

/** The way out, when Postgres stopped a statement under the stop; otherwise nothing. */
export function rowSecurityHint(error: unknown): string | undefined {
  // drizzle wraps the driver's error.
  for (let at: unknown = error; at instanceof Error; at = at.cause) {
    if ((at as Error & { code?: string }).code === '42501' && at.message.includes('query would be affected by row-level security policy')) {
      return (
        '[migrate] nothing was applied. This login is bound by row security, and the statement would have missed rows. In the migration, ' +
        'write ALTER TABLE … NO FORCE ROW LEVEL SECURITY before the statement and ALTER TABLE … FORCE ROW LEVEL SECURITY after it, for each ' +
        'table it reads or changes; a foreign key made inside a DO block needs the same for each of its two tables that has forced row ' +
        'security (packages/domain/README.md §3).'
      );
    }
  }
  return undefined;
}
