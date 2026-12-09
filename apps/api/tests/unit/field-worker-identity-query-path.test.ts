// Story 13.3a — two source pins (no DB):
//   · TR38 (ADR-0009 §5 / ADR-0040, read by `2026-12-07-558` item 5): every query of `users`, `role_grants`, `field_worker_logins` this
//     story adds lives in `src/modules/auth/`. The worker's login tables are named in code ONLY there, and the worker's home module and
//     the officers' field-worker module never query the three identity tables.
//     ⭐ Code review 2026-12-07: the pins were SQL-STRING-only and `apps/api/src`-only. They now also catch Drizzle-style access
//     (`.from(users)`, `.insert(roleGrants)`, `fieldWorkerLogins`) and pin, EXACTLY, the files under `apps/jobs/src` and
//     `packages/domain/src` that name a worker login table in code — a new one is a new query path and is added to the list on purpose.
//   · I11 — nothing money: no `₹`, "commission", "earned", "pending payment", "qualified", "credit" or "payment" in this row's server code
//     or DTOs (comments stripped — they cite the crediting predicate by name). The allow-list is EMPTY (13-3b adds its own line by name).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const API_SRC = join(ROOT, 'apps/api/src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

/**
 * Strip block and line comments, KEEPING strings and template literals (the SQL-string pins read them). String-aware (code review
 * round 2): the first version removed block comments with a greedy regex, so a string that merely CONTAINED an opening block-comment
 * marker (a path glob such as apps-slash-star) hid every line of code up to the next closing marker. A backslash pair is copied whole
 * (so a slash inside a regex literal never opens a comment); a single- or double-quoted string ends at its closing quote or at the end
 * of the line (a lone quote inside a regex literal cannot swallow the file); a template literal is walked with its dollar-brace parts
 * treated as code. A regex literal holding a bare double slash or an unbalanced quote is the one shape this cannot parse — none exists in
 * the scanned trees (the comparison against the old stripper found no disagreement on 1,593 files).
 */
export function stripComments(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i] as string;
    const d = src[i + 1];
    if (c === '\\') {
      out += c + (d ?? '');
      i += 2;
    } else if (c === '/' && d === '/') {
      while (i < n && src[i] !== '\n') i++;
    } else if (c === '/' && d === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
    } else if (c === "'" || c === '"') {
      out += c;
      i++;
      while (i < n && src[i] !== c && src[i] !== '\n') {
        if (src[i] === '\\') {
          out += (src[i] as string) + (src[i + 1] ?? '');
          i += 2;
        } else {
          out += src[i];
          i++;
        }
      }
      if (i < n && src[i] === c) {
        out += c;
        i++;
      }
    } else if (c === '`') {
      out += c;
      i++;
      while (i < n && src[i] !== '`') {
        if (src[i] === '\\') {
          out += (src[i] as string) + (src[i + 1] ?? '');
          i += 2;
        } else if (src[i] === '$' && src[i + 1] === '{') {
          i += 2;
          const start = i;
          let depth = 1;
          while (i < n && depth > 0) {
            if (src[i] === '{') depth++;
            else if (src[i] === '}') depth--;
            if (depth > 0) i++;
          }
          out += '${' + stripComments(src.slice(start, i)) + '}';
          i++;
        } else {
          out += src[i];
          i++;
        }
      }
      if (i < n) {
        out += '`';
        i++;
      }
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

function code(file: string): string {
  return stripComments(readFileSync(file, 'utf8'));
}

const rel = (p: string) => relative(ROOT, p);

/**
 * A worker LOGIN table named in code — the SQL names, the two Drizzle table objects that are unambiguous, and (round 2) the INDEX table
 * object in the two forms that cannot be the hash helper: `schema.fieldWorkerLoginIndex` and an import of it from its schema module.
 * ⚠ A bare `fieldWorkerLoginIndex` is still left OUT: it is also the name of the KEYED-HASH helper (`encryption.fieldWorkerLoginIndex(e164,
 * enc)`), so matching it would flag every caller of the hash.
 */
const LOGIN_TABLE_NAME =
  /\b(field_worker_logins|field_worker_refresh_tokens|field_worker_login_index|fieldWorkerLogins|fieldWorkerRefreshTokens)\b|\bschema\.fieldWorkerLoginIndex\b|import\s*\{[^}]*\bfieldWorkerLoginIndex\b[^}]*\}\s*from\s*['"][^'"]*field_worker_login_index(?:\.js)?['"]/;
/**
 * A Drizzle-style read or write of an identity table (the SQL-string pin below cannot see these): the builder verbs, EVERY join, and (round
 * 2) the index table object — safe to name here because it is anchored on a builder verb, which the hash helper never follows.
 */
const DRIZZLE_IDENTITY =
  /\.(?:from|insert|update|delete|leftJoin|innerJoin|rightJoin|fullJoin|crossJoin)\(\s*(?:schema\.)?(?:users|roleGrants|fieldWorkerLogins|fieldWorkerRefreshTokens|fieldWorkerLoginIndex)\b/;
/** The relational query API: `db.query.users.findFirst(…)`, `tx.query.roleGrants.findMany(…)`. */
const DRIZZLE_RELATIONAL = /\.query\.(?:users|roleGrants|fieldWorkerLogins|fieldWorkerRefreshTokens|fieldWorkerLoginIndex)\b/;
const REACHES_IDENTITY = (text: string): boolean => DRIZZLE_IDENTITY.test(text) || DRIZZLE_RELATIONAL.test(text);

describe('TR38 — the worker identity queries live in apps/api/src/modules/auth', () => {
  it('the worker login tables are named in code only under modules/auth/', () => {
    const naming = walk(API_SRC)
      .filter((f) => LOGIN_TABLE_NAME.test(code(f)))
      .map(rel)
      .sort();
    expect(naming.length).toBeGreaterThan(0);
    for (const f of naming) expect(f, f).toMatch(/^apps\/api\/src\/modules\/auth\//);
  });

  it('the worker home module and the officers’ field-worker module never query users / role_grants / field_worker_logins', () => {
    const IDENTITY_SQL = /\b(FROM|JOIN|INTO|UPDATE)\s+(users|role_grants|field_worker_logins)\b/i;
    const files = [...walk(join(API_SRC, 'modules/field-worker-self')), ...walk(join(API_SRC, 'modules/field-worker'))];
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((f) => IDENTITY_SQL.test(code(f))).map(rel);
    expect(offenders).toEqual([]);
  });

  it('the pin has teeth: the pattern flags a planted query', () => {
    expect(/\b(FROM|JOIN|INTO|UPDATE)\s+(users|role_grants|field_worker_logins)\b/i.test("await c.query('SELECT 1 FROM role_grants')")).toBe(true);
  });

  it('the same two modules never reach an identity table through Drizzle either (builder verbs, every join, the relational API)', () => {
    const files = [...walk(join(API_SRC, 'modules/field-worker-self')), ...walk(join(API_SRC, 'modules/field-worker'))];
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((f) => REACHES_IDENTITY(code(f))).map(rel)).toEqual([]);
  });

  it('the Drizzle pin has teeth: EVERY form is flagged when planted (verbs, joins, relational, the index object); the harmless and the hash helper are not', () => {
    const planted = [
      'db.select().from(users)',
      'tx.insert(roleGrants).values(x)',
      'db.delete(schema.fieldWorkerLogins)',
      'db.update(fieldWorkerRefreshTokens)',
      'db.select().from(members).leftJoin(users, eq(a, b))',
      'db.select().from(members).innerJoin(roleGrants, eq(a, b))',
      'db.select().from(members).rightJoin(schema.fieldWorkerLogins, eq(a, b))',
      'db.select().from(members).fullJoin(fieldWorkerRefreshTokens, eq(a, b))',
      'db.select().from(members).crossJoin(users)',
      'await db.query.users.findFirst({ where })',
      'await tx.query.roleGrants.findMany()',
      'await db.query.fieldWorkerLoginIndex.findFirst()',
      'db.insert(schema.fieldWorkerLoginIndex).values(row)',
      'db.select().from(fieldWorkerLoginIndex)',
    ];
    for (const p of planted) expect(REACHES_IDENTITY(p), p).toBe(true);
    for (const harmless of [
      'db.select().from(members)',
      'db.select().from(members).leftJoin(pariwars, eq(a, b))',
      'await db.query.members.findFirst()',
      'const h = await encryption.fieldWorkerLoginIndex(e164, enc)', // the keyed-hash helper, never behind a builder verb
      'const h = await fieldWorkerLoginIndex(e164, enc)',
    ]) {
      expect(REACHES_IDENTITY(harmless), harmless).toBe(false);
    }
  });
});

describe('TR38 (code review round 2) — stripComments is string-aware', () => {
  it('a string holding an opening block-comment marker does not hide the code after it', () => {
    const star = '/' + '*';
    const closer = '*' + '/';
    const src = `const glob = 'apps${star}'; db.select().from(users); const end = '${closer}';`;
    const out = stripComments(src);
    expect(REACHES_IDENTITY(out)).toBe(true);
    // The OLD greedy regex hid exactly this (kept here as the regression it was written for).
    const old = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    expect(REACHES_IDENTITY(old)).toBe(false);
  });

  it('real comments are removed, strings and URLs are kept, a template literal`s code part is walked', () => {
    const src = "const u = 'http://x/y'; // .from(users)\n/* .leftJoin(roleGrants, x) */ const t = `a ${ db.query.users /* c */ } b`;";
    const out = stripComments(src);
    expect(out).toContain("'http://x/y'");
    expect(out).not.toContain('.from(users)');
    expect(out).not.toContain('.leftJoin(roleGrants');
    expect(out).toContain('db.query.users'); // a template literal's `${ … }` is code
  });

  it('a backslash pair is copied whole: an escaped slash in a regex literal never opens a comment', () => {
    const src = 'const re = /https?:\\/\\//; db.select().from(roleGrants);';
    expect(REACHES_IDENTITY(stripComments(src))).toBe(true);
  });

  it('an unterminated quote ends at the line, so one stray quote cannot swallow the rest of the file', () => {
    const src = "const re = /'/;\ndb.select().from(users);\n";
    expect(REACHES_IDENTITY(stripComments(src))).toBe(true);
  });
});

describe('TR38 (code review 2026-12-07) — outside apps/api, the files naming a worker login table are EXACTLY the sanctioned ones', () => {
  const named = (dir: string): string[] =>
    walk(join(ROOT, dir))
      .filter((f) => LOGIN_TABLE_NAME.test(code(f)))
      .map(rel)
      .sort();

  it('apps/jobs/src: only the login-index backfill (it writes index rows — the one-off, audited, service-login job)', () => {
    expect(named('apps/jobs/src')).toEqual(['apps/jobs/src/field-worker-login-index-backfill.ts']);
  });

  it('packages/domain/src: only the three schema files + their barrel, the RLS policies, and the registration writer (`insertLoginIndex`)', () => {
    expect(named('packages/domain/src')).toEqual([
      'packages/domain/src/field-worker/login-index.ts',
      'packages/domain/src/policies/field-worker-login-rls.ts',
      'packages/domain/src/schema/field_worker_login_index.ts',
      'packages/domain/src/schema/field_worker_logins.ts',
      'packages/domain/src/schema/field_worker_refresh_tokens.ts',
      'packages/domain/src/schema/index.ts',
    ]);
  });

  it('the scan has teeth: the sanctioned lists are non-empty and a planted name is flagged', () => {
    expect(LOGIN_TABLE_NAME.test("await pool.query('SELECT 1 FROM field_worker_refresh_tokens')")).toBe(true);
    expect(LOGIN_TABLE_NAME.test('const rows = await db.select().from(fieldWorkerLogins)')).toBe(true);
    expect(LOGIN_TABLE_NAME.test('await encryption.fieldWorkerLoginIndex(e164, enc)')).toBe(false); // the hash helper, not a table
    // Round 2: the INDEX table object, in the two forms that cannot be the helper.
    expect(LOGIN_TABLE_NAME.test('await db.insert(schema.fieldWorkerLoginIndex).values(row)')).toBe(true);
    expect(LOGIN_TABLE_NAME.test("import { fieldWorkerLoginIndex } from '../schema/field_worker_login_index.js'")).toBe(true);
    expect(LOGIN_TABLE_NAME.test('const h = await fieldWorkerLoginIndex(e164, enc)')).toBe(false);
  });
});

describe('I11 — nothing money in this row’s server code and DTOs', () => {
  const MONEY = /₹|commission|earned|pending payment|qualified|credit|payment/i;
  const ROW_FILES = [
    ...walk(join(API_SRC, 'modules/field-worker-self')),
    ...walk(join(API_SRC, 'modules/auth/field-worker')),
    join(API_SRC, 'modules/auth/shared/field-worker-session-guard.ts'),
    join(ROOT, 'packages/contracts/src/field-workers/self.ts'),
    // Story 13.3b (AC14; I10) — the people reads. `modules/field-worker-self` above already holds the people route and its switch.
    ...walk(join(ROOT, 'packages/domain/src/member-attribution')),
    // Story 13.3c (I7) — the visit plan's domain files (`modules/field-worker-self/visits.ts` is reached by the walk above), the table and
    // the migration's sibling schema. A new domain file is not scanned unless added here (F12).
    ...walk(join(ROOT, 'packages/domain/src/field-worker')).filter((f) => /\/visit-plan-[a-z]+\.ts$/.test(f)),
    join(ROOT, 'packages/domain/src/schema/field_worker_visit_plans.ts'),
    join(ROOT, 'packages/domain/src/policies/field-worker-visit-plans-rls.ts'),
  ];

  it('Story 13.3b — the scan reaches the people reads (the route, the switch, the domain directory)', () => {
    const names = ROW_FILES.map(rel);
    for (const f of ['modules/field-worker-self/people.ts', 'modules/field-worker-self/people-switch.ts', 'packages/domain/src/member-attribution/read.ts', 'packages/domain/src/member-attribution/cursor.ts']) {
      expect(names.some((n) => n.endsWith(f)), f).toBe(true);
    }
  });

  it('Story 13.3c — the scan reaches the visit plan (the routes, the six domain files, the schema, the policy module)', () => {
    const names = ROW_FILES.map(rel);
    for (const f of [
      'modules/field-worker-self/visits.ts',
      'packages/domain/src/field-worker/visit-plan-events.ts',
      'packages/domain/src/field-worker/visit-plan-state.ts',
      'packages/domain/src/field-worker/visit-plan-commands.ts',
      'packages/domain/src/field-worker/visit-plan-project.ts',
      'packages/domain/src/field-worker/visit-plan-read.ts',
      'packages/domain/src/field-worker/visit-plan-cursor.ts',
      'packages/domain/src/schema/field_worker_visit_plans.ts',
      'packages/domain/src/policies/field-worker-visit-plans-rls.ts',
    ]) {
      expect(names.some((n) => n.endsWith(f)), f).toBe(true);
    }
  });

  it('no money word in code (comments stripped); the allow-list is EMPTY', () => {
    const offenders = ROW_FILES.filter((f) => MONEY.test(code(f))).map(rel);
    expect(offenders).toEqual([]);
  });

  it('the scan has teeth', () => {
    expect(MONEY.test("export const x = 'pending payment';")).toBe(true);
  });
});
