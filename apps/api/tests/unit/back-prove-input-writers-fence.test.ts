// Story 14.6 (Task 5.1; DL8 (ii), F4) — the back-prove's three inputs have exactly the WRITERS they had at the pin, and no production code
// back-dates one. `2026-12-17-601` DL8 (A): pins, ⛔ a migration. A TypeScript-AST scan of every `apps/*/src` and `packages/*/src` file
// (`.ts` `.tsx`; dot-directories included; `node_modules` skipped; comments are not nodes); `packages/domain/src/test-utils/**` is exempt
// BY NAME (the membership-year seed back-dates on purpose). Each list below was WRITTEN FROM THE SCAN at the pin (2026-12-17, `b734f382`
// + this story) — a new hit AND a stale entry both fail, so the lists cannot rot:
//
//   (1) STAMPS — ⛔ production file supplies `paidAt` (receipts), `occurredAt` (events_log) or `identityVerifiedAt` (KYC profiles) on an
//       insert / update / upsert: a Drizzle `.insert(T).values({…})`, `.update(T).set({…})` or `onConflictDoUpdate({ set: {…} })` on one of
//       the three tables, or a SQL string that INSERTs into / UPDATEs one of them naming `paid_at` / `occurred_at` / `identity_verified_at`.
//   (2) RECEIPT WRITERS — exactly `insertVyawasthaShulkReceipt`, called from exactly the two confirm handlers and ⭐ Story 6.39d's
//       staff entry (`enterRenewalReference`); ⛔ an UPDATE or DELETE.
//   (3) PROFILE WRITERS — the callers of `upsertMemberKycProfile` (it can LOWER a profile — and clear V — before lock-in; F4 (iii)) and of
//       `markKycTrusteeVerified`; ⛔ a production DELETE of `member_kyc_profiles` (a delete + re-insert would reset V).
//   (4) EVENTS — ⛔ an UPDATE or DELETE of `events_log` (the 0001 guard triggers refuse one anyway; this sees the attempt in source).
// ⚠ NAME-BASED, like `receipt-valid-through-fence.test.ts`: an aliased import, an interpolated table name or a table passed through a
// variable is not seen. What actually protects V is the pending-kyc GUARDS on the lowering paths (DL8 (iii), cited in the story) — ⛔ this
// fence is a tripwire on top of them, not the protection.
// ⭐ Code review 14.6 (CR1, patch): the payload of a `.values` / `.set` / `onConflictDoUpdate` on one of the three tables must be a LITERAL
// the scan can read (an object / array literal, through parentheses, conditionals and spreads of literals; a string-literal computed key is
// read). Anything else — `.values(row)`, `.set(patch)`, `...someVar`, a computed key from a variable — is UNANALYSED: the scan cannot say
// whether it supplies a stamp, so each such site must be PINNED below (`PINNED_UNANALYSED`, read by hand at the pin) instead
// of silently passing: a new one AND a stale one fail. SQL is matched
// with an optional schema prefix (`public.events_log`, `"public"."events_log"`), `ONLY` after INSERT INTO / UPDATE / DELETE FROM, a trailing
// word boundary (`events_log_archive` is ⛔ the fenced table), and `TRUNCATE` of ANY table in its list. Wrappers (`as T`, `satisfies T`, `x!`,
// `<T>x`) are looked through. Each unanalysed id carries an ORDINAL within its symbol, and the one pinned site's content is checked by the AST
// below (ten named columns, ⛔ a stamp, ⛔ a spread) — the pin is not "read by hand once". Still NOT seen: an aliased import, an interpolated
// table name, a table passed through a variable, a BUILDER held in a variable (`const q = db.update(T); q.set({…})` — `chainRoot` finds no
// table), `TRUNCATE … CASCADE` and a foreign-key `ON DELETE CASCADE` from `members`, a `COPY`, a `MERGE`, SQL built by concatenation.

import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const EXEMPT = /^packages\/domain\/src\/test-utils\//;

/** Drizzle table identifier → its SQL name and the stamp column this story fences. */
const TABLES: Record<string, { sql: string; stamp: string; stampSql: string }> = {
  vyawasthaShulkReceipts: { sql: 'vyawastha_shulk_receipts', stamp: 'paidAt', stampSql: 'paid_at' },
  eventsLog: { sql: 'events_log', stamp: 'occurredAt', stampSql: 'occurred_at' },
  memberKycProfiles: { sql: 'member_kyc_profiles', stamp: 'identityVerifiedAt', stampSql: 'identity_verified_at' },
};
const SQL_NAME_TO_TABLE = new Map(Object.entries(TABLES).map(([id, t]) => [t.sql, id]));

function listSources(root: string): string[] {
  const out: string[] = [];
  for (const top of ['apps', 'packages']) {
    const base = path.join(root, top);
    for (const pkg of readdirSync(base)) {
      const src = path.join(base, pkg, 'src');
      try {
        if (!statSync(src).isDirectory()) continue;
      } catch {
        continue;
      }
      const walk = (dir: string): void => {
        for (const name of readdirSync(dir)) {
          if (name === 'node_modules') continue;
          const full = path.join(dir, name);
          const st = lstatSync(full); // ⛔ statSync: a dangling symlink / a loop THROWS the whole suite (CR1) — a symlink is skipped
          if (st.isSymbolicLink()) continue;
          if (st.isDirectory()) walk(full);
          else if (/\.(ts|tsx)$/.test(name)) out.push(full);
        }
      };
      walk(src);
    }
  }
  return out.sort();
}

function enclosingSymbol(node: ts.Node): string {
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent) {
    if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n)) && n.name) return n.name.getText();
    if ((ts.isPropertyAssignment(n) || ts.isVariableDeclaration(n)) && n.name && ts.isIdentifier(n.name)) {
      const init = n.initializer;
      if (init && (ts.isFunctionExpression(init) || ts.isArrowFunction(init))) return n.name.text;
    }
  }
  return '<module>';
}

/** The method name a call invokes: `x.y.values(…)` → `values`; `f(…)` → `f`. */
function calleeName(call: ts.CallExpression): string {
  const c = call.expression;
  return ts.isIdentifier(c) ? c.text : ts.isPropertyAccessExpression(c) ? c.name.text : '';
}

/** A table argument: `eventsLog` or `schema.eventsLog` (⭐ `@twt/events`' `appendEvent` writes the latter) → its identifier. */
function tableArg(a: ts.Expression | undefined): string | null {
  if (a === undefined) return null;
  if (ts.isIdentifier(a)) return a.text;
  if (ts.isPropertyAccessExpression(a)) return a.name.text;
  return null;
}

/** Walk a Drizzle chain down to the `.insert(T)` / `.update(T)` / `.delete(T)` that roots it: `[verb, T]`, or null. */
function chainRoot(expr: ts.Expression): [string, string] | null {
  for (let e: ts.Expression = expr; ; ) {
    if (ts.isCallExpression(e)) {
      const name = calleeName(e);
      const table = e.arguments.length === 1 ? tableArg(e.arguments[0]) : null;
      if ((name === 'insert' || name === 'update' || name === 'delete') && table !== null) return [name, table];
      e = e.expression;
    } else if (ts.isPropertyAccessExpression(e)) e = e.expression;
    else if (ts.isAwaitExpression(e) || ts.isParenthesizedExpression(e)) e = e.expression;
    else return null;
  }
}

/** A property name the scan can read: an identifier, a string / numeric literal, or a computed key that is a string literal. Else null. */
function propName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNoSubstitutionTemplateLiteral(name) || ts.isNumericLiteral(name)) return name.text;
  if (ts.isComputedPropertyName(name)) {
    const e = name.expression;
    return ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) ? e.text : null;
  }
  return null;
}

/** Look through the wrappers that change a type, not a value: `(x)`, `x as T`, `x satisfies T`, `x!`, `<T>x`. */
function unwrap(n: ts.Node): ts.Node {
  let e: ts.Node = n;
  while (
    ts.isParenthesizedExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isSatisfiesExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isTypeAssertionExpression(e)
  ) {
    e = e.expression;
  }
  return e;
}

/** Can the scan read EVERY key this payload supplies? An identifier, a call, a spread of one, a variable computed key: no (⇒ UNANALYSED, pinned). */
function analysable(node: ts.Node | undefined): boolean {
  if (node === undefined) return true;
  const n = unwrap(node);
  if (ts.isConditionalExpression(n)) return analysable(n.whenTrue) && analysable(n.whenFalse);
  if (ts.isArrayLiteralExpression(n)) return n.elements.every((e) => analysable(e));
  if (!ts.isObjectLiteralExpression(n)) return false;
  return n.properties.every((p) => {
    if (ts.isSpreadAssignment(p)) return analysable(p.expression);
    if (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) return propName(p.name) !== null;
    return false; // a method / accessor
  });
}

/** The keys of an object literal (or of each object literal in an array literal), through spreads of literals / conditionals. */
function literalKeys(node: ts.Node | undefined): string[] {
  if (node === undefined) return [];
  const n = unwrap(node);
  if (ts.isConditionalExpression(n)) return [...literalKeys(n.whenTrue), ...literalKeys(n.whenFalse)];
  if (ts.isArrayLiteralExpression(n)) return n.elements.flatMap((e) => literalKeys(e));
  if (!ts.isObjectLiteralExpression(n)) return [];
  return n.properties.flatMap((p) => {
    if (ts.isSpreadAssignment(p)) return literalKeys(p.expression);
    if (!ts.isPropertyAssignment(p) && !ts.isShorthandPropertyAssignment(p)) return [];
    const key = propName(p.name);
    return key === null ? [] : [key];
  });
}

interface Scan {
  stamps: string[]; // file#symbol#column
  writes: string[]; // file#symbol#verb:table  (Drizzle or SQL)
  calls: string[]; // file#symbol#callee  for the named writer functions
  unanalysed: string[]; // file#symbol#payload:table — a `.values` / `.set` / upsert payload the scan cannot read (CR1)
}

const WRITER_CALLS = new Set(['insertVyawasthaShulkReceipt', 'upsertMemberKycProfile', 'markKycTrusteeVerified']);
// Optional schema prefix (`public.`, `"public".`), `ONLY` after the verb, and a trailing word boundary — `events_log_archive` is not the fenced
// table (CR1). TRUNCATE has its OWN matcher (a list of tables): `TRUNCATE a, events_log`.
const SQL_WRITE =
  /\b(insert\s+into(?:\s+only)?|update(?:\s+only)?|delete\s+from(?:\s+only)?)\s+(?:"?[a-z_][a-z0-9_]*"?\s*\.\s*)?"?(vyawastha_shulk_receipts|events_log|member_kyc_profiles)"?(?![a-z0-9_])/gi;
const SQL_TRUNCATE = /\btruncate\b([^;]*)/gi;
const fencedTableIn = (text: string): string[] =>
  Object.values(TABLES)
    .map((t) => t.sql)
    .filter((name) => new RegExp(`(?<![a-z0-9_])${name}(?![a-z0-9_])`, 'i').test(text));

function scanSource(rel: string, text: string, tsx: boolean): Scan {
  const out: Scan = { stamps: [], writes: [], calls: [], unanalysed: [] };
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const at = (n: ts.Node, what: string) => `${rel}#${enclosingSymbol(n)}#${what}`;
  const seen = new Map<string, number>();
  /** An id with an ORDINAL within its symbol: a SECOND unreadable payload in one function is ⛔ collapsed into the first (CR1). */
  const nth = (id: string): string => {
    const k = (seen.get(id) ?? 0) + 1;
    seen.set(id, k);
    return `${id}#${k}`;
  };
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n)) {
      const name = calleeName(n);
      if (WRITER_CALLS.has(name)) out.calls.push(at(n, name));
      if (name === 'insert' || name === 'update' || name === 'delete') {
        const root = chainRoot(n);
        if (root && TABLES[root[1]]) out.writes.push(at(n, `${root[0]}:${TABLES[root[1]]!.sql}`));
      }
      if ((name === 'values' || name === 'set' || name === 'onConflictDoUpdate') && ts.isPropertyAccessExpression(n.expression)) {
        const root = chainRoot(n.expression.expression);
        const table = root ? TABLES[root[1]] : undefined;
        if (table) {
          const arg = n.arguments[0];
          let payload: ts.Node | undefined = arg;
          let readable = true;
          if (name === 'onConflictDoUpdate') {
            const lit = arg ? unwrap(arg) : undefined;
            const objectArg = lit && ts.isObjectLiteralExpression(lit) ? lit : undefined;
            const set = objectArg?.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && propName(p.name) === 'set');
            // the same rule as `analysable`: a spread of a LITERAL is readable; a spread of anything else may carry `set` / `target` unseen
            const spreadsReadable = objectArg?.properties.every((p) => !ts.isSpreadAssignment(p) || analysable(p.expression)) ?? false;
            payload = set?.initializer;
            readable = set !== undefined && spreadsReadable;
          }
          const keys = literalKeys(payload);
          if (keys.includes(table.stamp)) out.stamps.push(at(n, table.stampSql));
          if (!readable || !analysable(payload)) out.unanalysed.push(nth(at(n, `${name}:${table.sql}`)));
        }
      }
    }
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) {
      const raw = n.getText();
      for (const m of raw.matchAll(SQL_WRITE)) {
        const v = m[1]!.toLowerCase();
        const verb = v.startsWith('insert') ? 'insert' : v.startsWith('update') ? 'update' : 'delete';
        const table = TABLES[SQL_NAME_TO_TABLE.get(m[2]!.toLowerCase())!]!;
        out.writes.push(at(n, `${verb}:${table.sql}`));
        if (verb !== 'delete' && new RegExp(`\\b${table.stampSql}\\b`).test(raw.slice(m.index))) out.stamps.push(at(n, table.stampSql));
      }
      for (const m of raw.matchAll(SQL_TRUNCATE)) {
        for (const name of fencedTableIn(m[1]!)) out.writes.push(at(n, `truncate:${name}`));
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

function scanRepo(): Scan {
  const all: Scan = { stamps: [], writes: [], calls: [], unanalysed: [] };
  for (const file of listSources(repoRoot)) {
    const rel = path.relative(repoRoot, file).split(path.sep).join('/');
    if (EXEMPT.test(rel)) continue;
    const s = scanSource(rel, readFileSync(file, 'utf8'), file.endsWith('.tsx'));
    all.stamps.push(...s.stamps);
    all.writes.push(...s.writes);
    all.calls.push(...s.calls);
    all.unanalysed.push(...s.unanalysed);
  }
  const uniq = (xs: string[]) => [...new Set(xs)].sort();
  return { stamps: uniq(all.stamps), writes: uniq(all.writes), calls: uniq(all.calls), unanalysed: uniq(all.unanalysed) };
}

// ── The pinned lists (the scan at the pin, 2026-12-17) ─────────────────────────────────────────────────────────────────────────────
/** Every write of a receipt or a KYC profile in production source — Drizzle or SQL. (events_log INSERTS are appends: counted below.) */
const PINNED_WRITES = [
  'packages/domain/src/kyc/profile-write.ts#markKycTrusteeVerified#update:member_kyc_profiles',
  'packages/domain/src/kyc/profile-write.ts#upsertMemberKycProfile#insert:member_kyc_profiles',
  // RTBF: overwrites the name / dob / photo ciphertexts and the masked Aadhaar — ⛔ V (the stamp list below is empty).
  'packages/domain/src/member/anonymize.ts#anonymizeMember#update:member_kyc_profiles',
  'packages/domain/src/payment/receipt-write.ts#insertVyawasthaShulkReceipt#insert:vyawastha_shulk_receipts',
];

/**
 * Every call of a named writer. `upsertMemberKycProfile` can LOWER a profile (clearing V). Guards at the pin: `manual` refuses a member past
 * pending-kyc (`kyc.not_pending`, DL8 (iii), pinned by a leg); `kyc-documents#submit` refuses `mode !== 'signup'` (DL8 (iii) too — the same pending-kyc guards; (iv) is the write-once V leg). ⚠ `callback`
 * has NO member-state check — only its transaction's `pending` status, set at `initiate` — and no leg pins one: whether a late callback can
 * lower a profile is UNPROVEN (deferred, `14.6-CR1-W2`).
 */
const PINNED_CALLS = [
  'apps/api/src/modules/kyc-documents/handlers.ts#submit#upsertMemberKycProfile',
  'apps/api/src/modules/kyc/kyc.handlers.ts#callback#upsertMemberKycProfile',
  'apps/api/src/modules/kyc/kyc.handlers.ts#manual#upsertMemberKycProfile',
  'apps/api/src/modules/vyawastha-shulk/handlers.ts#confirm#insertVyawasthaShulkReceipt',
  'apps/api/src/modules/vyawastha-shulk/handlers.ts#renewConfirm#insertVyawasthaShulkReceipt',
  // Story 6.39d (DL7 A) — staff enter the reference a family gives for a yearly fee. ⛔ A stamp: the database dates it the moment it is entered.
  'packages/domain/src/claim/renewal-reference-persist.ts#enterRenewalReference#insertVyawasthaShulkReceipt',
  'packages/domain/src/member/identity-validation.ts#recordIdentityValidation#markKycTrusteeVerified',
];

/**
 * Every payload on the three tables the scan cannot read (CR1) — each with an ORDINAL within its symbol, and each READ at the pin. ONE:
 * `upsertMemberKycProfile` passes a local `const values = {…}` (ten named columns: ⛔ `identityVerifiedAt` — the trigger stamps V, never the
 * caller) to `.values(values)`; the `onConflictDoUpdate` set beside it IS a literal and is scanned. Before CR1 this site passed unseen. The
 * const's CONTENT is checked mechanically in the leg below — a pin that only names the site goes stale unseen.
 */
const PINNED_UNANALYSED = ['packages/domain/src/kyc/profile-write.ts#upsertMemberKycProfile#values:member_kyc_profiles#1'];

/** The ten columns `upsertMemberKycProfile`'s local `values` object names — ⛔ `identityVerifiedAt` (the `0237` trigger stamps V). */
const PROFILE_VALUES_KEYS = [
  'aadhaarMaskedId', 'dobCiphertext', 'kycTransactionId', 'memberId', 'nameCiphertext',
  'pariwarId', 'photoCiphertext', 'source', 'trusteeVerified', 'verificationStrength',
];

describe('Story 14.6 — DL8 (ii): the back-prove inputs’ writers are exactly those at the pin', () => {
  const s = scanRepo();
  const eventsWrites = s.writes.filter((w) => w.endsWith(':events_log'));

  it('(1) ⛔ production code supplies paid_at, occurred_at or identity_verified_at on an insert / update / upsert', () => {
    expect(s.stamps).toEqual([]);
  });

  it('(2) + (3) the receipt and KYC-profile writes are exactly the pinned list (a new one AND a stale one fail) — ⛔ a receipt UPDATE / DELETE, ⛔ a profile DELETE', () => {
    expect(s.writes.filter((w) => !w.endsWith(':events_log'))).toEqual(PINNED_WRITES);
  });

  it('(2) + (3) the writer CALLS are exactly the pinned list: two receipt call sites, three profile upserts, one trustee-verified mark', () => {
    expect(s.calls).toEqual(PINNED_CALLS);
  });

  it('(5) ⛔ no payload on the three tables is unreadable by the scan — each is pinned (CR1: a `.values(row)` would otherwise pass unseen)', () => {
    expect(s.unanalysed).toEqual(PINNED_UNANALYSED);
  });

  it('(5b) ⛔ the ONE pinned unreadable payload — `upsertMemberKycProfile`\'s `const values` — is a literal of exactly the ten named columns: no stamp, no spread, no method', () => {
    const rel = 'packages/domain/src/kyc/profile-write.ts';
    const sf = ts.createSourceFile(rel, readFileSync(path.join(repoRoot, rel), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    const found: ts.ObjectLiteralExpression[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isFunctionDeclaration(n) && n.name?.text === 'upsertMemberKycProfile') {
        const inner = (m: ts.Node): void => {
          if (ts.isVariableDeclaration(m) && ts.isIdentifier(m.name) && m.name.text === 'values' && m.initializer) {
            const init = unwrap(m.initializer);
            if (ts.isObjectLiteralExpression(init)) found.push(init);
          }
          ts.forEachChild(m, inner);
        };
        inner(n);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    expect(found).toHaveLength(1);
    const lit = found[0]!;
    expect(lit.properties.every((p) => ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p))).toBe(true); // ⛔ spread, method
    expect(analysable(lit)).toBe(true);
    expect([...literalKeys(lit)].sort()).toEqual(PROFILE_VALUES_KEYS);
    expect(literalKeys(lit)).not.toContain('identityVerifiedAt');
  });

  it('(4) events_log is only ever INSERTED into (appends) — ⛔ an UPDATE or DELETE; and the scan sees `@twt/events`’ appendEvent (⛔ blind)', () => {
    expect(eventsWrites.filter((w) => !w.endsWith('#insert:events_log'))).toEqual([]);
    expect(eventsWrites).toContain('packages/events/src/events-log.ts#appendEvent#insert:events_log');
    expect(eventsWrites).toContain('packages/domain/src/member/project.ts#projectMemberState#insert:events_log');
    // Story 7.12's append site, reviewed 2026-12-26: it names six columns and ⛔ `occurredAt` — the database stamps it.
    expect(eventsWrites).toContain('packages/domain/src/reconciliation/statement-read-write.ts#appendStatementRead#insert:events_log');
    expect(eventsWrites).toContain('packages/domain/src/reconciliation/statement-withdraw-write.ts#withdrawStatement#insert:events_log');
    expect(eventsWrites.length).toBe(30); // 24 at the pin + 7.12's one + 7.14's two (a failed and a set-aside statement) + 7.17's two (an accepted list, a closed request) + 7.16's one (a withdrawn statement) — a new append site is reviewed for a supplied occurred_at here
  });
});

// The detector, on synthetic source: every form it claims to see is a hit; a write of another table, or of another column, is not.
describe('Story 14.6 — the writers fence’s detector (positive and negative controls)', () => {
  const F = 'packages/x/src/f.ts';
  const scan = (body: string) => scanSource(F, `export async function w(db: any, schema: any) {\n${body}\n}\n`, false);
  it.each([
    ['a Drizzle insert supplying paidAt', 'await db.insert(vyawasthaShulkReceipts).values({ memberId: 1, paidAt: new Date(0) });', 'paid_at'],
    ['a schema.X insert supplying occurredAt', 'await db.insert(schema.eventsLog).values({ streamId: 1, occurredAt: new Date(0) });', 'occurred_at'],
    ['a SPREAD conditional occurredAt', 'await db.insert(eventsLog).values({ streamId: 1, ...(x ? { occurredAt: y } : {}) });', 'occurred_at'],
    ['an array of rows', 'await db.insert(vyawasthaShulkReceipts).values([{ paidAt: a }, { paidAt: b }]);', 'paid_at'],
    ['an update.set of V', 'await db.update(memberKycProfiles).set({ identityVerifiedAt: null }).where(x);', 'identity_verified_at'],
    ['an upsert’s onConflictDoUpdate set', 'await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ target: t, set: { identityVerifiedAt: z } });', 'identity_verified_at'],
    ['a SQL INSERT naming paid_at', "await c.query('INSERT INTO vyawastha_shulk_receipts (member_id, paid_at) VALUES ($1, $2)');", 'paid_at'],
    ['a SQL UPDATE of occurred_at', 'await c.query(`UPDATE events_log SET occurred_at = $1`);', 'occurred_at'],
    ['a schema-qualified SQL UPDATE', 'await c.query(`UPDATE public.events_log SET occurred_at = $1`);', 'occurred_at'],
    ['a quoted-schema SQL INSERT', "await c.query('INSERT INTO \"public\".\"events_log\" (occurred_at) VALUES ($1)');", 'occurred_at'],
    ['a computed string key', "await db.insert(vyawasthaShulkReceipts).values({ ['paidAt']: d });", 'paid_at'],
  ])('%s is a STAMP hit', (_n, body, col) => {
    expect(scan(body).stamps).toEqual([`${F}#w#${col}`]);
  });
  it('a write of the SAME column name to ANOTHER table, and an insert without the stamp, are not stamp hits', () => {
    expect(scan('await db.insert(auditLogEntries).values({ occurredAt: new Date(0) });').stamps).toEqual([]);
    expect(scan('await db.insert(vyawasthaShulkReceipts).values({ memberId: 1, utr: "x" });').stamps).toEqual([]);
    expect(scan("await c.query('INSERT INTO events_log (stream_id) VALUES ($1)');").stamps).toEqual([]);
  });
  it('writes and deletes are seen by verb and table (Drizzle and SQL); a writer call is seen by name', () => {
    expect(scan('await db.delete(memberKycProfiles).where(x);').writes).toEqual([`${F}#w#delete:member_kyc_profiles`]);
    expect(scan("await c.query('DELETE FROM vyawastha_shulk_receipts WHERE 1=1');").writes).toEqual([`${F}#w#delete:vyawastha_shulk_receipts`]);
    expect(scan('await db.update(schema.eventsLog).set({ payload: {} });').writes).toEqual([`${F}#w#update:events_log`]);
    expect(scan('await kyc.upsertMemberKycProfile(tx, {});').calls).toEqual([`${F}#w#upsertMemberKycProfile`]);
  });
  it('⛔ a payload the scan cannot read is UNANALYSED (not silently clean); a literal payload is not', () => {
    expect(scan('const row = { occurredAt: x }; await db.insert(eventsLog).values(row);').unanalysed).toEqual([`${F}#w#values:events_log#1`]);
    expect(scan('await db.update(memberKycProfiles).set(patch).where(x);').unanalysed).toEqual([`${F}#w#set:member_kyc_profiles#1`]);
    expect(scan('await db.insert(vyawasthaShulkReceipts).values({ ...base, memberId: 1 });').unanalysed).toEqual([`${F}#w#values:vyawastha_shulk_receipts#1`]);
    expect(scan('await db.insert(vyawasthaShulkReceipts).values({ [k]: d });').unanalysed).toEqual([`${F}#w#values:vyawastha_shulk_receipts#1`]);
    expect(scan('await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate(cfg);').unanalysed).toEqual([`${F}#w#onConflictDoUpdate:member_kyc_profiles#1`]);
    // a SECOND unreadable payload in the SAME function is its own id (⛔ collapsed into the first by `uniq`)
    expect(scan('await db.insert(eventsLog).values(a); await db.insert(eventsLog).values(b);').unanalysed).toEqual([
      `${F}#w#values:events_log#1`,
      `${F}#w#values:events_log#2`,
    ]);
    // wrappers are looked through: readable (not unanalysed) AND the stamp inside is SEEN
    expect(scan('await db.insert(vyawasthaShulkReceipts).values({ paidAt: x } as NewRow);').unanalysed).toEqual([]);
    expect(scan('await db.insert(vyawasthaShulkReceipts).values({ paidAt: x } as NewRow);').stamps).toEqual([`${F}#w#paid_at`]);
    expect(scan('await db.insert(eventsLog).values({ occurredAt: x } satisfies NewRow);').stamps).toEqual([`${F}#w#occurred_at`]);
    expect(scan('await db.insert(eventsLog).values(<NewRow>{ occurredAt: x });').stamps).toEqual([`${F}#w#occurred_at`]);
    expect(scan('await db.insert(eventsLog).values({ streamId: 1 }!);').unanalysed).toEqual([]);
    // onConflictDoUpdate: a quoted `\'set\'` key and a spread of a LITERAL are readable (and the stamp in them is seen); a shorthand `set` is not
    expect(scan("await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ target: t, 'set': { identityVerifiedAt: z } });").stamps).toEqual([`${F}#w#identity_verified_at`]);
    expect(scan('await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ ...{ target: t }, set: { a: 2 } });').unanalysed).toEqual([]);
    expect(scan('await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ target: t, set });').unanalysed).toEqual([`${F}#w#onConflictDoUpdate:member_kyc_profiles#1`]);
    expect(scan('await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ ...cfg, set: { a: 2 } });').unanalysed).toEqual([`${F}#w#onConflictDoUpdate:member_kyc_profiles#1`]);
    expect(scan('await db.insert(eventsLog).values({ streamId: 1, ...(x ? { payload: y } : {}) });').unanalysed).toEqual([]);
    expect(scan('await db.insert(memberKycProfiles).values({ a: 1 }).onConflictDoUpdate({ target: t, set: { a: 2 } });').unanalysed).toEqual([]);
  });
  it('⛔ TRUNCATE and the schema-qualified / ONLY / quoted forms are seen by verb and table', () => {
    expect(scan('await c.query(`TRUNCATE vyawastha_shulk_receipts`);').writes).toEqual([`${F}#w#truncate:vyawastha_shulk_receipts`]);
    expect(scan("await c.query('TRUNCATE TABLE ONLY public.events_log');").writes).toEqual([`${F}#w#truncate:events_log`]);
    expect(scan("await c.query('UPDATE ONLY \"public\".member_kyc_profiles SET x = 1');").writes).toEqual([`${F}#w#update:member_kyc_profiles`]);
    expect(scan("await c.query('DELETE FROM public.vyawastha_shulk_receipts');").writes).toEqual([`${F}#w#delete:vyawastha_shulk_receipts`]);
    expect(scan("await c.query('UPDATE other_table SET paid_at = 1');").writes).toEqual([]);
    // CR1 (round 2): a table LIST, `ONLY` after DELETE FROM / INSERT INTO, and a look-alike name that is ⛔ the fenced table
    expect(scan('await c.query(`TRUNCATE TABLE members, events_log`);').writes).toEqual([`${F}#w#truncate:events_log`]);
    expect(scan("await c.query('TRUNCATE other_t, vyawastha_shulk_receipts RESTART IDENTITY');").writes).toEqual([`${F}#w#truncate:vyawastha_shulk_receipts`]);
    expect(scan("await c.query('DELETE FROM ONLY public.events_log');").writes).toEqual([`${F}#w#delete:events_log`]);
    expect(scan("await c.query('INSERT INTO ONLY member_kyc_profiles (a) VALUES ($1)');").writes).toEqual([`${F}#w#insert:member_kyc_profiles`]);
    expect(scan("await c.query('INSERT INTO member_kyc_profiles_history (a) VALUES ($1)');").writes).toEqual([]);
    expect(scan("await c.query('UPDATE events_log_archive SET occurred_at = $1');")).toEqual({ stamps: [], writes: [], calls: [], unanalysed: [] });
    expect(scan("await c.query('TRUNCATE members, events_log_archive');").writes).toEqual([]);
  });
  it('a COMMENT is not a hit', () => {
    expect(scan('// await db.delete(memberKycProfiles)\n/* INSERT INTO events_log (occurred_at) */\nreturn 1;')).toEqual({ stamps: [], writes: [], calls: [], unanalysed: [] });
  });
});
