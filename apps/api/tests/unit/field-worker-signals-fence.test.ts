// Story 13.6 (Task 6.1; AC6 (a)) — THE ASSISTIVE-NOT-AUTO-PUNITIVE INVARIANT, made mechanical. Two source fences (no DB):
//
//   I1 — a pattern NEVER ACTS. The sweep, both signal modules and the signal handlers name ⛔ export of a lifecycle WRITER module of the
//        domain (`field-worker/commands.ts` and every `*-commands.ts` / `*-project.ts` / `*-supersede.ts` / `project.ts` beside it — the
//        lifecycle commands and the helpers those files carry; `export *` and `export default` followed) as an import specifier, an
//        identifier OR a property access (`fieldWorker.suspendFieldWorker(` included: jobs reach the domain through the `fieldWorker`
//        namespace, which exposes every command), and ⛔ import any of those modules at all (static, `import()`, `require`). The lists are
//        READ from the files, so a command added later is covered — and the writer set is DERIVED, not named by file: every module of the
//        field-worker / attribution-code domain directories whose own source writes an acted table (`login-index.ts`, `notices.ts`,
//        `code-sms.ts`, `attribution-code/allocate.ts` …) except the pattern store, plus the `*-commands` / `*-project` / `*-supersede`
//        files that carry the lifecycle through those. And they contain ⛔ WRITE of `events_log` / a field-worker table other than
//        the pattern store — `INSERT INTO` / `UPDATE [ONLY]` / `DELETE FROM [ONLY]`, schema-qualified or quoted, a table name that is
//        interpolated or concatenated, in any string or template text (a bare verb is a SQL STATEMENT START — the start of the literal, after
//        `;`, `(`, `)` (a CTE), a newline, `*/`, `EXPLAIN [ANALYZE]` or `PREPARE x AS` — so `FOR UPDATE`, `DO UPDATE SET ${x}` and prose are not it); `MERGE INTO`, `TRUNCATE [TABLE]` and
//        `COPY <table> FROM` are write forms too; and a drizzle `.insert(` / `.update(` / `.delete(` of those tables'
//        objects — the candidate SQL legitimately READS them, so only the write forms are matched.
//   I2 — nothing that decides credit, eligibility or attribution reads a pattern. The files under `apps/*/src` and `packages/*/src` that
//        name the pattern store, its modules, its routes or its keys are EXACTLY the reviewed list below — a member-attribution, payment,
//        attribution-resolve / brought-in, field-worker state, member-signup or future 13.5 / 13.8 file that does is a finding. Tests are ⛔
//        in scope (a teardown deletes the table) — the `moderation-removed-fence.test.ts` shape; comments are stripped (they cite the rule).
// Each half has a non-vacuity floor and a planted-snippet leg (teeth), and was proven RED by three named mutants (the story's Debug Log).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { stripComments } from './_strip-comments.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const rel = (p: string): string => relative(ROOT, p);
const read = (r: string): string => readFileSync(join(ROOT, r), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === 'dist') return [];
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(name) && !/\.d\.ts$/.test(name) ? [p] : [];
  });
}

const parse = (file: string, text: string): ts.SourceFile => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

// ── I1 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const COMMANDS = 'packages/domain/src/field-worker/commands.ts';
/** The files that must never act: the sweep, both signal modules, the signal handlers (I1). */
const NEVER_ACT = [
  'apps/jobs/src/scheduler/field-worker-signal-sweep.ts',
  'packages/domain/src/attribution-code/signals.ts',
  'packages/domain/src/field-worker/signals.ts',
  'apps/api/src/modules/field-worker/signal-handlers.ts',
] as const;

/** Reads a repo file by its root-relative path; `null` when it does not exist (a teeth leg injects its own). */
type SourceReader = (relPath: string) => string | null;
const readOrNull: SourceReader = (r) => {
  try {
    return read(r);
  } catch {
    return null;
  }
};

/** The root-relative `.ts` path a module specifier resolves to, or `null` for a bare package specifier. */
function resolveSpecifier(file: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  return `${rel(resolve(dirname(join(ROOT, file)), spec)).replace(/\.js$/, '')}.ts`;
}

/**
 * Every module specifier `sf` names, ANYWHERE in the file: a static `import` / `export … from`, a dynamic `import('…')`, a `require('…')`,
 * an `import x = require('…')` and an `import('…').T` type. (A top-level scan sees only the first.)
 */
function moduleSpecifiers(sf: ts.SourceFile): string[] {
  const out: string[] = [];
  const visit = (n: ts.Node): void => {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteralLike(n.moduleSpecifier)) out.push(n.moduleSpecifier.text);
    else if (ts.isImportEqualsDeclaration(n) && ts.isExternalModuleReference(n.moduleReference) && ts.isStringLiteralLike(n.moduleReference.expression)) out.push(n.moduleReference.expression.text);
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && ts.isStringLiteralLike(n.argument.literal)) out.push(n.argument.literal.text);
    else if (ts.isCallExpression(n) && n.arguments.length > 0 && ts.isStringLiteralLike(n.arguments[0]!)) {
      const callee = n.expression;
      if (callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === 'require')) out.push((n.arguments[0] as ts.StringLiteralLike).text);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/**
 * Every name `file` (default `commands.ts`) exports — functions, consts, classes, types, interfaces, enums, `export { … }` (incl. `as` and
 * `from` forms), `export * from './x.js'` (the named exports of that file, recursively), `export * as ns from` (`ns`) and `export default`
 * (`default`, plus the declaration's own name when it has one).
 */
export function exportedNames(src: string, file: string = COMMANDS, reader: SourceReader = readOrNull, seen: Set<string> = new Set()): Set<string> {
  const sf = parse(file, src);
  const out = new Set<string>();
  seen.add(file);
  const has = (n: ts.Node, kind: ts.SyntaxKind): boolean => (ts.canHaveModifiers(n) ? (ts.getModifiers(n) ?? []).some((m) => m.kind === kind) : false);
  const exported = (n: ts.Node): boolean => has(n, ts.SyntaxKind.ExportKeyword);
  for (const st of sf.statements) {
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) && exported(st)) {
      if (st.name) out.add(st.name.text);
      if (has(st, ts.SyntaxKind.DefaultKeyword)) out.add('default');
    } else if (ts.isVariableStatement(st) && exported(st)) {
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) out.add(d.name.text);
    } else if (ts.isExportAssignment(st)) {
      out.add('default'); // `export default <expr>` (and `export = x`)
      if (ts.isIdentifier(st.expression)) out.add(st.expression.text);
    } else if (ts.isExportDeclaration(st)) {
      if (st.exportClause && ts.isNamedExports(st.exportClause)) {
        for (const e of st.exportClause.elements) out.add(e.name.text);
      } else if (st.exportClause && ts.isNamespaceExport(st.exportClause)) {
        out.add(st.exportClause.name.text);
      } else if (!st.exportClause && st.moduleSpecifier && ts.isStringLiteralLike(st.moduleSpecifier)) {
        // `export * from './x.js'` — every name of x (a bare package specifier has no file here; it is not a domain writer).
        const target = resolveSpecifier(file, st.moduleSpecifier.text);
        const text = target === null || seen.has(target) ? null : reader(target);
        if (target !== null && text !== null) for (const n of exportedNames(text, target, reader, seen)) out.add(n);
      }
    }
  }
  return out;
}

/**
 * The domain's WRITER modules (the names no pattern file may use, the modules it may not import). Two sources, UNIONED:
 *   · DERIVED — every `.ts` module under the field-worker and attribution-code domain directories whose own source writes an ACTED table
 *     (SQL write forms in a string / template, or a drizzle `.insert` / `.update` / `.delete` of an acted table's object), EXCEPT the
 *     pattern store (`signals.ts`, both directories). So `login-index.ts` (`insertLoginIndex`), `notices.ts` (`writeFieldWorkerNotices`) and
 *     `code-sms.ts` (`enqueueFieldWorkerCodeSms`) are writers though their names say nothing of "commands" — the first version took writers by
 *     file name and a pattern file calling one of those passed with no hit.
 *   · BY NAME — `commands.ts`, `project.ts` and every `*-commands.ts`, `*-project.ts`, `*-supersede.ts` beside them: the lifecycle commands
 *     reach the table through helpers (a `*-commands.ts` may carry no SQL of its own), so the name floor stays.
 * Read from the directories, so a writer added later is covered.
 */
const WRITER_DIR = 'packages/domain/src/field-worker';
const WRITER_SCAN_DIRS = [WRITER_DIR, 'packages/domain/src/attribution-code'] as const;
const PATTERN_STORE_FILE = /(^|\/)signals\.ts$/;
const NAMED_WRITER = /^(commands|project)\.ts$|-(commands|project|supersede)\.ts$/;

/** The derived half over an arbitrary listing (root-relative `.ts` paths) and reader — the teeth legs plant their own. */
export function derivedWriterModules(files: readonly string[], reader: SourceReader): string[] {
  return files
    .filter((f) => !PATTERN_STORE_FILE.test(f))
    .filter((f) => {
      const text = reader(f);
      return text !== null && actedWriteHits(f, text).length > 0;
    })
    .sort();
}

export function writerModules(): string[] {
  const listing = WRITER_SCAN_DIRS.flatMap((d) =>
    readdirSync(join(ROOT, d))
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.d.ts'))
      .map((f) => `${d}/${f}`),
  );
  const named = readdirSync(join(ROOT, WRITER_DIR))
    .filter((f) => NAMED_WRITER.test(f))
    .map((f) => `${WRITER_DIR}/${f}`);
  return [...new Set([...named, ...derivedWriterModules(listing, readOrNull)])].sort();
}

/** The union of what the writer modules export — the names no pattern file may use. */
export function writerNames(modules: readonly string[] = writerModules()): Set<string> {
  const out = new Set<string>();
  for (const m of modules) for (const n of exportedNames(read(m), m)) if (n !== 'default') out.add(n);
  return out;
}

/**
 * Every identifier in `text` (an import specifier, a reference, a property name of an access) that is one of `names`, AND every specifier
 * that resolves to one of the writer `modules` (static, `import()`, `require`) — a bare `import * as w from './commands.js'` names no export.
 */
export function commandHits(file: string, text: string, names: ReadonlySet<string>, modules: ReadonlySet<string> = new Set(writerModules())): string[] {
  const hits: string[] = [];
  const sf = parse(file, text);
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && names.has(n.text)) hits.push(n.text);
    // A string-keyed access — `fieldWorker['suspendFieldWorker'](…)` — is an access too.
    if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && names.has(n.argumentExpression.text)) hits.push(n.argumentExpression.text);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  for (const spec of moduleSpecifiers(sf)) {
    const target = resolveSpecifier(file, spec);
    if (target !== null && modules.has(target)) hits.push(`import ${spec}`);
  }
  return hits;
}

/**
 * The tables a pattern file may ⛔ write: `events_log` and every field-worker table EXCEPT the pattern store itself — READ from the schema
 * files (`pgTable('<sql name>'`, `export const <drizzle name>`), so a table added later is covered. The name is read single-quoted,
 * double-quoted or as a plain template literal (a name built from an interpolation has no literal name to read, and is not matched).
 */
const SCHEMA_DIR = 'packages/domain/src/schema';
const PATTERN_TABLE = 'field_worker_signals';
/** Every `export const <drizzle> = pgTable(<quote><sql><quote>` in `text` — the pattern store included (the caller drops it). */
export function pgTables(text: string): Array<{ drizzle: string; sql: string }> {
  return [...text.matchAll(/export const (\w+) = pgTable\(\s*(['"`])(\w+)\2/g)].map((m) => ({ drizzle: m[1]!, sql: m[3]! }));
}
export function actedTables(): { sql: string[]; drizzle: string[] } {
  const sql: string[] = [];
  const drizzle: string[] = [];
  for (const f of readdirSync(join(ROOT, SCHEMA_DIR)).filter((n) => /^(events_log|field_workers?(_\w+)?)\.ts$/.test(n))) {
    for (const t of pgTables(read(`${SCHEMA_DIR}/${f}`))) {
      if (t.sql === PATTERN_TABLE) continue; // the pattern store — the one table this feature writes
      drizzle.push(t.drizzle);
      sql.push(t.sql);
    }
  }
  return { sql, drizzle };
}
const ACTED = actedTables();

/** `[<any schema>.]["]<acted table>["]` — a whole identifier (a `field_worker_signals` / `field_workers_x` is not `field_workers`). */
const SCHEMA_QUALIFIER = String.raw`(?:"?[A-Za-z_][\w$]*"?\s*\.\s*)?`;
const ACTED_NAME = String.raw`${SCHEMA_QUALIFIER}"?(?:${ACTED.sql.join('|')})"?(?![\w])`;
// `UPDATE [ONLY] [public.]["]events_log|field_workers…` — the table right after the verb, schema-qualified and/or quoted — and the other
// write verbs: `MERGE INTO`, `TRUNCATE [TABLE] [ONLY]` (a comma list: any acted table in it), `COPY <table> [(cols)] FROM`.
const WRITE_FORM = new RegExp(
  String.raw`\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?|MERGE\s+INTO(?:\s+ONLY)?)\s+${ACTED_NAME}` +
    String.raw`|\bTRUNCATE\s+(?:TABLE\s+)?(?:ONLY\s+)?(?:[\w".]+\s*,\s*)*${ACTED_NAME}` +
    String.raw`|\bCOPY\s+${ACTED_NAME}\s*(?:\([^)]*\)\s*)?FROM\b`,
  'i',
);
// A literal that ENDS right after a write verb (+ an opening quote / schema): the table name follows in the next template part or the next
// operand of a `+` — `UPDATE ${table}`, `'DELETE FROM ' + t`, `TRUNCATE TABLE ${t}`, `COPY ${t} FROM` — so it can be ANY table, and is
// refused. The verb must open a SQL STATEMENT (STATEMENT_START): the start of the literal, or right after `;`, `(` or `)` (a CTE's
// `WITH x AS (…) UPDATE …`, a parenthesised statement), a newline, a block comment's `*/`, `EXPLAIN [ANALYZE|VERBOSE]` or
// `PREPARE x [(types)] AS` — leading whitespace ignored — so a lock clause (`… FOR UPDATE`, `FOR NO KEY UPDATE`), an upsert
// (`… DO UPDATE ` + `${set}`) and prose (`'could not update'`, `'update'`) are not writes. The name may be schema-qualified (any schema),
// and a comma-list TRUNCATE head may end in `, ` (the interpolated table is a later item of the list).
const STATEMENT_START = String.raw`(?:(?:^|[;\n()]|\*/)\s*|\b(?:EXPLAIN(?:\s+(?:ANALY[SZ]E|VERBOSE))*|PREPARE\s+\w+\s*(?:\([^)]*\))?\s*AS)\s+)`;
const WRITE_VERB_THEN_NAME_ELSEWHERE = new RegExp(
  STATEMENT_START +
    String.raw`(?:(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?|MERGE\s+INTO(?:\s+ONLY)?|COPY|TRUNCATE(?:\s+TABLE)?(?:\s+ONLY)?)(?:\s+|(?="))` +
    String.raw`|TRUNCATE(?:\s+TABLE)?(?:\s+ONLY)?\s+(?:"?[\w$]+"?(?:\s*\.\s*"?[\w$]+"?)?\s*,\s*)+)${SCHEMA_QUALIFIER}"?\s*$`,
  'i',
);

const isSqlText = (n: ts.Node): n is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail =>
  ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n);

/** A WRITE of an ACTED table named in the code: SQL text in a string / template, or a drizzle builder call on its object. */
export function actedWriteHits(file: string, text: string): string[] {
  const hits: string[] = [];
  const visit = (n: ts.Node): void => {
    if (isSqlText(n)) {
      const m = WRITE_FORM.exec(n.text);
      if (m) hits.push(m[0]);
    }
    // `db.insert(fieldWorkers)`, `tx.update(schema.eventsLog)`, `x.delete(fieldWorkerMoveRequests)` …
    if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && /^(insert|update|delete)$/.test(n.expression.name.text) && n.arguments.length > 0) {
      const a = n.arguments[0]!;
      const name = ts.isIdentifier(a) ? a.text : ts.isPropertyAccessExpression(a) ? a.name.text : null;
      if (name !== null && ACTED.drizzle.includes(name)) hits.push(`${n.expression.name.text}(${name})`);
    }
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text));
  return hits;
}

/** A WRITE of `events_log` / a field-worker table (not the pattern store), or of a table NOT NAMED in the literal (the name follows). */
export function writeHits(file: string, text: string): string[] {
  const hits = actedWriteHits(file, text);
  const visit = (n: ts.Node): void => {
    if (isSqlText(n)) {
      const m = WRITE_VERB_THEN_NAME_ELSEWHERE.exec(n.text);
      if (m) hits.push(m[0].trim());
    }
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text));
  return hits;
}

describe('I1 — a pattern never acts (the sweep, the signal modules, the signal handlers)', () => {
  const names = writerNames();

  it('the command list is read from the writer modules and holds every lifecycle command (non-vacuity)', () => {
    for (const c of [
      'registerFieldWorker',
      'recordFieldWorkerKycCompleted',
      'activateFieldWorker',
      'suspendFieldWorker',
      'reactivateFieldWorker',
      'terminateFieldWorker',
      'postFieldWorker',
      'undoFieldWorkerEnding',
      'allowFieldWorkerEndingAppeal',
      'allowFieldWorkerEndingAppealAwaitingNumber',
      'restoreFieldWorkerOnNewNumber',
      // the other writer modules (appeal, move request, visit plan, the projectors, the supersede helpers)
      'lodgeFieldWorkerEndingAppeal',
      'openFieldWorkerMoveRequest',
      'planVisit',
      'projectFieldWorkerTransition',
      'supersedeOpenEndingAppeal',
    ]) {
      expect(names.has(c), c).toBe(true);
    }
    const modules = writerModules();
    for (const m of ['commands.ts', 'project.ts', 'ending-appeal-commands.ts', 'move-request-commands.ts', 'visit-plan-commands.ts', 'ending-appeal-supersede.ts']) {
      expect(modules, m).toContain(`${WRITER_DIR}/${m}`);
    }
  });

  it('the table lists are read from the schema and hold the worker row and the event log, never the pattern store (non-vacuity)', () => {
    expect(ACTED.sql).toEqual(expect.arrayContaining(['events_log', 'field_workers', 'field_worker_move_requests']));
    expect(ACTED.drizzle).toEqual(expect.arrayContaining(['eventsLog', 'fieldWorkers', 'fieldWorkerMoveRequests']));
    expect(ACTED.sql).not.toContain('field_worker_signals');
    expect(ACTED.drizzle).not.toContain('fieldWorkerSignals');
  });

  it('the writer set is DERIVED from what the modules write, not named by file — login-index, notices, code-sms, commands are in it; the pattern store never is (non-vacuity)', () => {
    const modules = writerModules();
    for (const m of ['commands.ts', 'login-index.ts', 'notices.ts', 'code-sms.ts', 'notice-email.ts']) expect(modules, m).toContain(`${WRITER_DIR}/${m}`);
    expect(modules).toContain('packages/domain/src/attribution-code/allocate.ts'); // an attribution-code module that writes the codes table
    for (const store of ['packages/domain/src/field-worker/signals.ts', 'packages/domain/src/attribution-code/signals.ts']) expect(modules, store).not.toContain(store);
    // the derived half ALONE (no file-name floor) already holds the modules whose names say nothing of "commands"
    const listing = WRITER_SCAN_DIRS.flatMap((d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.ts')).map((f) => `${d}/${f}`));
    const derived = derivedWriterModules(listing, readOrNull);
    // (`commands.ts` writes through `project.ts` — no SQL of its own — so it is in the set by the file-name floor, not by derivation)
    for (const m of ['login-index.ts', 'notices.ts', 'code-sms.ts', 'project.ts']) expect(derived, m).toContain(`${WRITER_DIR}/${m}`);
    // a read module is not a writer (`read.ts` / `*-read.ts` only SELECT or lock)
    for (const m of ['read.ts', 'move-request-read.ts', 'ending-appeal-read.ts', 'visit-plan-read.ts', 'state.ts']) expect(derived, m).not.toContain(`${WRITER_DIR}/${m}`);
    // …and so the exports of those modules are names no pattern file may use
    for (const n of ['insertLoginIndex', 'replaceLoginIndex', 'writeFieldWorkerNotices', 'enqueueFieldWorkerCodeSms', 'suspendFieldWorker']) expect(names.has(n), n).toBe(true);
  });

  it('teeth: a pattern file calling a helper whose SQL lives in another module is a commandHit — `insertLoginIndex`, `writeFieldWorkerNotices`, `enqueueFieldWorkerCodeSms`, or an import of that module', () => {
    const file = 'packages/domain/src/field-worker/signals.ts';
    for (const p of [
      'await insertLoginIndex(client, input);',
      'await replaceLoginIndex(client, input);',
      'await fieldWorker.writeFieldWorkerNotices(client, input);',
      'await fieldWorker.enqueueFieldWorkerCodeSms(client, input);',
      "import { insertLoginIndex } from './login-index.js';",
    ]) {
      expect(commandHits(file, p, names), p).not.toEqual([]);
    }
    for (const p of ["import * as n from './notices.js';", "import * as c from './code-sms.js';", "const l = await import('./login-index.js');"]) {
      expect(commandHits(file, p, new Set()), p).not.toEqual([]);
    }
    // control: the store's own read sibling is not a writer module
    expect(commandHits(file, "import * as r from './read.js'; await lockFieldWorkerForCodeRead(tx, id);", names)).toEqual([]);
  });

  it('teeth: the writer derivation flags a planted module that writes an acted table and ignores read-only ones, the pattern store, and a write to a non-acted table', () => {
    const dir = WRITER_DIR;
    const planted: Record<string, string> = {
      [`${dir}/plant-sql.ts`]: "export async function f(c) { await c.query('UPDATE field_workers SET district = $1'); }",
      [`${dir}/plant-drizzle.ts`]: 'export async function g(tx) { await tx.insert(fieldWorkerNotices).values(v); }',
      [`${dir}/plant-truncate.ts`]: "export const h = 'TRUNCATE TABLE field_worker_logins';",
      [`${dir}/plant-copy.ts`]: "export const i = 'COPY field_worker_login_index (a, b) FROM STDIN';",
      [`${dir}/plant-merge.ts`]: "export const j = 'MERGE INTO field_workers fw USING x ON true';",
      // controls — NOT writers
      [`${dir}/ctl-read.ts`]: "export const r = 'SELECT 1 FROM field_workers fw JOIN events_log e ON true FOR UPDATE';",
      [`${dir}/ctl-upsert.ts`]: "export const u = `INSERT INTO field_worker_signals (a) VALUES (1) ON CONFLICT (a) DO UPDATE SET b = ${x}`;",
      [`${dir}/ctl-other-table.ts`]: "export const o = 'UPDATE helpdesk_tickets SET a = 1'; export const d = (tx) => tx.insert(helpdeskTickets);",
      [`${dir}/signals.ts`]: "export const s = 'UPDATE field_workers SET district = $1';", // the pattern store itself, even if it wrote one
      'packages/domain/src/attribution-code/signals.ts': "export const t = 'DELETE FROM events_log';",
      [`${dir}/ctl-comment.ts`]: '// UPDATE field_workers SET a = 1\nexport const c = 1;',
    };
    const got = derivedWriterModules(Object.keys(planted), (f) => planted[f] ?? null);
    expect(got).toEqual([`${dir}/plant-copy.ts`, `${dir}/plant-drizzle.ts`, `${dir}/plant-merge.ts`, `${dir}/plant-sql.ts`, `${dir}/plant-truncate.ts`]);
  });

  it('teeth: the table list reads `pgTable(` names single-quoted, double-quoted and as a plain template; an interpolated name is not read', () => {
    expect(pgTables("export const a = pgTable('t_single', {});")).toEqual([{ drizzle: 'a', sql: 't_single' }]);
    expect(pgTables('export const b = pgTable("t_double", {});')).toEqual([{ drizzle: 'b', sql: 't_double' }]);
    expect(pgTables('export const c = pgTable(`t_template`, {});')).toEqual([{ drizzle: 'c', sql: 't_template' }]);
    expect(pgTables("export const d = pgTable(\n  't_nl',\n  {},\n);")).toEqual([{ drizzle: 'd', sql: 't_nl' }]);
    // controls: a mismatched quote pair, an interpolated name and a non-table call
    expect(pgTables("export const e = pgTable('t_bad\", {});")).toEqual([]);
    expect(pgTables('export const f = pgTable(`${prefix}_x`, {});')).toEqual([]);
    expect(pgTables("export const g = pgEnum('t_enum', []);")).toEqual([]);
  });

  it.each(NEVER_ACT)('%s names ⛔ a writer-module export, imports ⛔ a writer module, and writes ⛔ events_log / a field-worker table', (file) => {
    const text = read(file);
    expect(text.length).toBeGreaterThan(500); // the file exists and is the real one
    expect(commandHits(file, text, names), file).toEqual([]);
    expect(writeHits(file, text), file).toEqual([]);
  });

  it('teeth: a planted import, a property access, a string-keyed access, a module import (static / dynamic / require) are caught; a comment is not', () => {
    const planted = [
      "import { suspendFieldWorker } from '../field-worker/commands.js';",
      'await fieldWorker.suspendFieldWorker(client, input);',
      "await fieldWorker['terminateFieldWorker'](client, input);",
      // another writer module's export (the first version read `commands.ts` only)
      'await fieldWorker.openFieldWorkerMoveRequest(client, input);',
      'await fieldWorker.lodgeFieldWorkerEndingAppeal(client, input);',
    ];
    for (const p of planted) expect(commandHits('packages/domain/src/field-worker/signals.ts', p, names), p).not.toEqual([]);
    // a module imported WITHOUT naming one of its exports (a namespace import, a dynamic import, a require, an `import type(...)`)
    for (const p of [
      "import * as w from './commands.js';",
      "import * as w from './move-request-commands.js';",
      "const w = await import('./ending-appeal-commands.js');",
      "const w = require('./visit-plan-commands.js');",
      "import w = require('./project.js');",
      "export * from './ending-appeal-project.js';",
      "type T = import('./move-request-supersede.js').X;",
    ]) {
      expect(commandHits('packages/domain/src/field-worker/signals.ts', p, new Set()), p).not.toEqual([]);
    }
    // ⛔ a false hit: the pattern store's own sibling module, and a bare package specifier
    expect(commandHits('packages/domain/src/field-worker/signals.ts', "import { x } from './read.js'; import y from 'pg';", new Set())).toEqual([]);
    expect(commandHits('x.ts', '// fieldWorker.suspendFieldWorker is never called here', names)).toEqual([]);
  });

  it('teeth: exportedNames follows `export *`, `export * as`, `export default` and `export { x as y } from` (a writer behind a re-export is still a writer)', () => {
    const files: Record<string, string> = {
      'packages/domain/src/field-worker/helpers.ts': 'export function hiddenCommand() {}\nexport * from "./deeper.js";',
      'packages/domain/src/field-worker/deeper.ts': 'export const deepCommand = 1;',
    };
    const reader = (r: string): string | null => files[r] ?? null;
    const f = 'packages/domain/src/field-worker/commands.ts';
    const got = exportedNames(
      [
        "export * from './helpers.js';",
        "export * as nsAll from './helpers.js';",
        "export { orig as renamed } from './elsewhere.js';",
        'export default function defaultCommand() {}',
        'export type { SomeType } from "./t.js";',
      ].join('\n'),
      f,
      reader,
    );
    for (const n of ['hiddenCommand', 'deepCommand', 'nsAll', 'renamed', 'defaultCommand', 'default', 'SomeType']) expect(got.has(n), n).toBe(true);
    expect(exportedNames('const x = 1; export default x;', f, reader).has('x')).toBe(true);
    // a cycle (commands -> b -> commands) terminates and still yields b's names
    const cyc: Record<string, string> = { 'packages/domain/src/field-worker/b.ts': "export * from './commands.js'; export const a = 1;" };
    expect(exportedNames("export * from './b.js';", f, (r) => cyc[r] ?? null).has('a')).toBe(true);
  });

  it('teeth: each write form is caught — plain, ONLY, schema-qualified, quoted, interpolated / concatenated name, drizzle builder; a READ and the pattern store are not', () => {
    const sqls = [
      "q('INSERT INTO events_log (a) VALUES (1)')",
      'q(`UPDATE field_workers SET district = $1`)',
      "q('DELETE FROM \"field_workers\" WHERE x')",
      "q('UPDATE ONLY field_workers SET district = $1')",
      "q('DELETE FROM ONLY events_log')",
      "q('UPDATE public.field_workers SET district = $1')",
      "q('INSERT INTO public.events_log (a) VALUES (1)')",
      "q('UPDATE \"public\".\"field_workers\" SET a = 1')",
      "q('UPDATE field_worker_move_requests SET a = 1')",
      // the table name is not in the literal: a template interpolation, a quoted interpolation, a concatenation
      'q(`UPDATE ${table} SET a = 1`)',
      'q(`INSERT INTO ${schema}.${table} (a) VALUES (1)`)',
      'q(`DELETE FROM public.${table}`)',
      'q(`UPDATE "${table}" SET a = 1`)',
      "q('DELETE FROM ' + table)",
      // statement-start forms the anchored verb must still see: after `;`, after a newline, in a CTE, with leading whitespace
      'q(`SELECT 1; UPDATE ${table} SET a = 1`)',
      'q(`WITH moved AS (\n   UPDATE ${table} SET a = 1 RETURNING 1)\n SELECT 1`)',
      'q(`WITH moved AS (UPDATE ${table} SET a = 1 RETURNING 1) SELECT 1`)',
      "q('  UPDATE ONLY ' + table)",
      'q(`UPDATE ONLY ${table} SET a = 1`)',
      // the added write verbs — a named acted table, and the name elsewhere
      "q('MERGE INTO field_workers fw USING src ON true WHEN MATCHED THEN DELETE')",
      "q('MERGE INTO public.events_log e USING src ON true WHEN NOT MATCHED THEN INSERT DEFAULT VALUES')",
      'q(`MERGE INTO ${table} t USING src ON true`)',
      "q('TRUNCATE field_workers')",
      "q('TRUNCATE TABLE events_log')",
      "q('TRUNCATE TABLE ONLY public.field_worker_move_requests')",
      "q('TRUNCATE field_worker_signals, field_workers')",
      "q('TRUNCATE TABLE \"field_workers\" RESTART IDENTITY')",
      'q(`TRUNCATE ${table}`)',
      'q(`TRUNCATE TABLE ${table} CASCADE`)',
      "q('TRUNCATE TABLE ' + table)",
      "q('COPY field_workers FROM STDIN')",
      "q('COPY public.events_log (a, b) FROM \\'/tmp/x.csv\\'')",
      "q('COPY \"field_workers\" (a) FROM STDIN WITH (FORMAT csv)')",
    ];
    for (const w of sqls) expect(writeHits('x.ts', w), w).not.toEqual([]);
    const builders = [
      'await db.insert(fieldWorkers).values(v);',
      'await tx.update(eventsLog).set(v);',
      'await tx.delete(schema.fieldWorkers);',
      'await tx.update(fieldWorkerMoveRequests).set(v);',
    ];
    for (const w of builders) expect(writeHits('x.ts', w), w).not.toEqual([]);
    for (const ok of [
      "q('SELECT 1 FROM field_workers fw JOIN events_log e ON true')",
      "q('UPDATE field_worker_signals SET status = $1')",
      "q('UPDATE public.field_worker_signals SET status = $1')",
      "q('INSERT INTO field_worker_signals (a) VALUES (1)')",
      'q(`UPDATE field_worker_signals SET a = ${x}`)',
      'await db.insert(fieldWorkerSignals).values(v);',
      'await db.select().from(fieldWorkers);',
      "q('ON CONFLICT (a) DO UPDATE SET b = 1')",
      // ⛔ the false positives: a lock clause, an upsert's update with an interpolated set, prose that ends in the word, a bare word
      "q('SELECT 1 FROM field_workers WHERE a = $1 FOR UPDATE')",
      'q(`SELECT 1 FROM ${table} WHERE a = $1 FOR UPDATE`)',
      "q('SELECT 1 FROM t FOR NO KEY UPDATE')",
      'q(`INSERT INTO field_worker_signals (a) VALUES (1) ON CONFLICT (a) DO UPDATE ${set}`)',
      'q(`INSERT INTO field_worker_signals (a) VALUES (1) ON CONFLICT (a) DO UPDATE SET ${set}`)',
      "throw new Error('could not update')",
      "log('field worker could not update')",
      "const verb = 'update'",
      "const label = 'Delete from'",
      "const w = 'insert into'",
      // the added verbs: the pattern store, a read-direction COPY, a bare word, prose
      "q('MERGE INTO field_worker_signals s USING x ON true')",
      "q('TRUNCATE field_worker_signals')",
      "q('TRUNCATE TABLE ONLY public.field_worker_signals')",
      "q('COPY field_workers TO STDOUT')",
      "q('COPY (SELECT 1 FROM events_log) TO STDOUT')",
      "q('COPY field_worker_signals FROM STDIN')",
      "q('truncate')",
      "q('Merge into the queue')",
      // a similar-looking table: `field_workers_x` is not `field_workers` (a whole identifier)
      "q('TRUNCATE field_workers_archive')",
    ]) {
      expect(writeHits('x.ts', ok), ok).toEqual([]);
    }
  });

  // Review round 3 — the anchored verb had false NEGATIVES: a write verb that does not follow `;` / a newline / `(` was not seen. One leg per
  // form, so a mutant that removes one piece of the boundary fails only ITS leg.
  const seen = (forms: readonly string[]): void => {
    for (const w of forms) expect(writeHits('x.ts', w), w).not.toEqual([]);
  };

  it('teeth: a write verb after a CTE\'s closing `)` is seen — `WITH x AS (…) UPDATE ${t}`, a second CTE, an interpolated CTE body, INSERT / DELETE', () => {
    seen([
      'q(`WITH c AS (SELECT 1) UPDATE ${t} SET a = 1`)',
      'q(`WITH c AS (SELECT 1), d AS (SELECT 2) DELETE FROM ${t}`)',
      'q(`WITH c AS (SELECT 1)\n INSERT INTO ${t} (a) SELECT 1`)',
      'q(`WITH c AS (${sub}) UPDATE ${t} SET a = 1`)',
      'q(`WITH c AS MATERIALIZED (SELECT 1) MERGE INTO ${t} USING c ON true`)',
      "q('WITH c AS (SELECT 1) DELETE FROM ' + t)",
      'q(`(SELECT 1) UPDATE ${t} SET a = 1`)',
    ]);
  });

  it('teeth: a write verb after `EXPLAIN [ANALYZE|VERBOSE]` or `EXPLAIN (…)` is seen', () => {
    seen([
      'q(`EXPLAIN UPDATE ${t} SET a = 1`)',
      'q(`EXPLAIN ANALYZE UPDATE ${t} SET a = 1`)',
      'q(`explain analyse verbose DELETE FROM ${t}`)',
      'q(`EXPLAIN VERBOSE INSERT INTO ${t} (a) VALUES (1)`)',
      'q(`EXPLAIN (ANALYZE, BUFFERS) UPDATE ${t} SET a = 1`)',
      'q(`WITH c AS (SELECT 1) EXPLAIN ANALYZE UPDATE ${t} SET a = 1`)',
    ]);
  });

  it('teeth: a write verb after `PREPARE x [(types)] AS` is seen', () => {
    seen(['q(`PREPARE p AS UPDATE ${t} SET a = $1`)', 'q(`PREPARE p (int, text) AS DELETE FROM ${t} WHERE a = $1`)', "q('PREPARE ins AS INSERT INTO ' + t)"]);
  });

  it('teeth: a write verb after a leading `/* … */` comment (or a `--` line) is seen', () => {
    seen([
      'q(`/* hint */ UPDATE ${t} SET a = 1`)',
      'q(`/* a */ /* b */ DELETE FROM ${t}`)',
      'q(`/*+ one\nline */INSERT INTO ${t} (a) VALUES (1)`)',
      'q(`-- why\nUPDATE ${t} SET a = 1`)',
    ]);
  });

  it('teeth: an interpolated `COPY ${t} FROM` is seen, bare or schema-qualified', () => {
    seen(['q(`COPY ${t} FROM STDIN`)', 'q(`COPY public.${t} (a, b) FROM STDIN`)', "q('COPY ' + t + ' FROM STDIN')", 'q(`COPY "${t}" FROM STDIN`)']);
  });

  it('teeth: a comma-list TRUNCATE whose interpolated table is a later item is seen (the head ends in `, `)', () => {
    seen([
      'q(`TRUNCATE a, ${t}`)',
      'q(`TRUNCATE TABLE a, b, ${t} CASCADE`)',
      'q(`TRUNCATE TABLE ONLY public.a, ${t}`)',
      'q(`TRUNCATE "a", public."b", ${t}`)',
      "q('TRUNCATE a,' + t)",
    ]);
  });

  it('teeth: ANY `schema.` qualifier is seen — an interpolated table behind a non-public schema, and a named acted table behind one', () => {
    seen([
      'q(`UPDATE tenant_1.${t} SET a = 1`)',
      'q(`INSERT INTO "myschema".${t} (a) VALUES (1)`)',
      'q(`DELETE FROM app . ${t}`)',
      'q(`MERGE INTO other.${t} USING x ON true`)',
      'q(`TRUNCATE TABLE ONLY archive.${t}`)',
      "q('COPY app.' + t + ' FROM STDIN')",
      // a NAMED acted table behind a non-public schema (the named form, WRITE_FORM)
      "q('UPDATE other.field_workers SET a = 1')",
      "q('DELETE FROM \"other\".\"events_log\"')",
      "q('INSERT INTO app.field_worker_move_requests (a) VALUES (1)')",
      "q('TRUNCATE app.field_workers')",
      "q('COPY app.events_log FROM STDIN')",
    ]);
  });

  it('teeth: the widened boundary still passes `FOR UPDATE`, `FOR NO KEY UPDATE`, `DO UPDATE SET ${set}`, prose, and the pattern store behind any schema (controls)', () => {
    for (const ok of [
      // a lock clause after a `)` / a CTE / an EXPLAIN / a comment — the verb is NOT at a statement start
      'q(`WITH c AS (SELECT 1) SELECT * FROM ${t} WHERE (a = 1) FOR UPDATE`)',
      'q(`WITH c AS (SELECT 1) SELECT * FROM x FOR UPDATE ${tail}`)',
      'q(`SELECT 1 FROM x WHERE (a = 1) FOR NO KEY UPDATE`)',
      'q(`SELECT 1 FROM x WHERE (a = 1) FOR NO KEY UPDATE ${tail}`)',
      'q(`SELECT 1 FROM x WHERE (a = 1) FOR UPDATE ${tail}`)',
      'q(`EXPLAIN ANALYZE SELECT 1 FROM ${t} FOR UPDATE`)',
      'q(`/* lock */ SELECT 1 FROM ${t} FOR NO KEY UPDATE`)',
      // an upsert's update with an interpolated set, after a `)`
      'q(`INSERT INTO field_worker_signals (a) VALUES (1) ON CONFLICT (a) DO UPDATE SET ${set}`)',
      'q(`WITH c AS (SELECT 1) INSERT INTO field_worker_signals (a) SELECT 1 ON CONFLICT (a) DO UPDATE ${set}`)',
      // prose that ends in the word, with and without a `)` / `*/` / EXPLAIN before it
      "throw new Error('could not update')",
      "log('(twice) could not update')",
      "log('explain: could not update')",
      "log('see /* note */ could not update')",
      "const verb = 'update'",
      "const w = 'copy'",
      // the pattern store itself, behind any schema
      "q('UPDATE tenant_1.field_worker_signals SET a = 1')",
      "q('TRUNCATE app.field_worker_signals')",
      "q('COPY app.field_worker_signals FROM STDIN')",
      // a read-direction COPY and a similar-looking table
      "q('COPY app.field_workers TO STDOUT')",
      "q('UPDATE app.field_workers_archive SET a = 1')",
    ]) {
      expect(writeHits('x.ts', ok), ok).toEqual([]);
    }
  });
});

// ── I2 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A name of the pattern store, its modules, its routes, its keys, its queue or its copy (matched in code — comments stripped). */
const PATTERN_NAME =
  /field_worker_signals|fieldWorkerSignals|FieldWorkerSignal|FIELD_WORKER_READ_SIGNALS_KEY|FIELD_WORKER_REVIEW_SIGNAL_KEY|\/field-workers\/signals|field_worker\.(read_signals|review_signal|signal_)|findSignalCandidates|findSignalPariwars|\bopenSignal\b|\blistSignals\b|\bcountOpenSignals\b|\breviewSignal\b|\bgetSignalStatus\b|field-worker-signal|signal-handlers|SIGNAL_SWEEP|fw\.signals|fw\.nav\.signals/;
/** The modules a file may import the store through (resolved paths, so `./signals.js` inside the two modules' directories counts). */
const PATTERN_MODULES = new Set([
  'packages/domain/src/attribution-code/signals.ts',
  'packages/domain/src/field-worker/signals.ts',
  'packages/domain/src/schema/field_worker_signals.ts',
  'packages/domain/src/policies/field-worker-signals-rls.ts',
  'apps/api/src/modules/field-worker/signal-handlers.ts',
  'apps/jobs/src/scheduler/field-worker-signal-sweep.ts',
  'packages/contracts/src/field-workers/signals.ts',
  // The admin components — an importer of one mounts a pattern surface.
  'apps/admin/src/modules/field-workers/SignalsPage.tsx',
  'apps/admin/src/modules/field-workers/WorkerSignals.tsx',
  'apps/admin/src/modules/field-workers/SignalItem.tsx',
  'apps/admin/src/modules/field-workers/SignalReviewForm.tsx',
  'apps/admin/src/routes/FieldWorkerSignalsRoute.tsx',
]);

/** Does `file` import / re-export one of the pattern modules — static, `import('…')`, `require('…')` (relative specifiers resolved)? */
function importsPatternModule(file: string, text: string): boolean {
  for (const spec of moduleSpecifiers(parse(file, text))) {
    if (!spec.startsWith('.')) continue;
    const base = rel(resolve(dirname(join(ROOT, file)), spec)).replace(/\.js$/, '');
    if (PATTERN_MODULES.has(`${base}.ts`) || PATTERN_MODULES.has(`${base}.tsx`)) return true;
  }
  return false;
}

/**
 * ⭐ The EXACT files that may name a pattern — each reviewed (Story 13.6). ⛔ `member-attribution/`, `payment/`, `attribution-code/{resolve,
 * brought-in,allocate,…}`, `field-worker/state.ts` / `commands.ts`, member signup, or any 13.5 / 13.8 file (credit, pay, eligibility).
 */
const ALLOWED = [
  // The admin console — the officers' queue, the panel, the review (reads + one write, all through the API).
  'apps/admin/src/api/client.ts',
  'apps/admin/src/api/hooks.ts',
  'apps/admin/src/modules/field-workers/FieldWorkerNav.tsx',
  'apps/admin/src/modules/field-workers/SignalItem.tsx',
  'apps/admin/src/modules/field-workers/SignalReviewForm.tsx',
  'apps/admin/src/modules/field-workers/SignalsPage.tsx',
  'apps/admin/src/modules/field-workers/WorkerSignals.tsx',
  'apps/admin/src/modules/field-workers/derive.ts',
  'apps/admin/src/modules/field-workers/i18n-en.ts',
  'apps/admin/src/modules/field-workers/index.ts',
  'apps/admin/src/modules/field-workers/WorkerDetail.tsx',
  // The "show more" rule both pattern lists share (review round 2) — a hook that names the signals copy keys; it reads no pattern.
  'apps/admin/src/modules/field-workers/useShowMore.ts',
  'apps/admin/src/router.tsx',
  'apps/admin/src/routes/FieldWorkerSignalsRoute.tsx',
  // The API — the four routes, their handlers, their error rows.
  'apps/api/src/modules/field-worker/errors.ts',
  'apps/api/src/modules/field-worker/routes.ts',
  'apps/api/src/modules/field-worker/signal-handlers.ts',
  // The sweep and its wiring.
  'apps/jobs/src/boot.ts',
  'apps/jobs/src/scheduler/field-worker-signal-sweep.ts',
  // The wire contracts.
  'packages/contracts/src/field-workers/index.ts',
  'packages/contracts/src/field-workers/signals.ts',
  // The domain — the store, the detection read, the barrels, the schema, the policies, the two keys.
  'packages/domain/src/attribution-code/index.ts',
  'packages/domain/src/attribution-code/signals.ts',
  'packages/domain/src/field-worker/index.ts',
  'packages/domain/src/field-worker/signals.ts',
  'packages/domain/src/policies/field-worker-signals-rls.ts',
  'packages/domain/src/policies/index.ts',
  'packages/domain/src/rbac/permissions.ts',
  'packages/domain/src/rbac/roles.ts',
  'packages/domain/src/schema/field_worker_signals.ts',
  'packages/domain/src/schema/index.ts',
  // The queue name.
  'packages/queue/src/index.ts',
].sort();

function namingFiles(): string[] {
  const roots = ['apps', 'packages'].flatMap((top) =>
    readdirSync(join(ROOT, top))
      .map((d) => join(ROOT, top, d, 'src'))
      .filter((p) => {
        try {
          return statSync(p).isDirectory();
        } catch {
          return false;
        }
      }),
  );
  return roots
    .flatMap(walk)
    .map(rel)
    .filter((f) => {
      const text = read(f);
      return PATTERN_NAME.test(stripComments(text)) || importsPatternModule(f, text);
    })
    .sort();
}

describe('I2 — nothing that decides credit, eligibility or attribution reads a pattern', () => {
  it('the files under apps/*/src and packages/*/src naming a pattern are EXACTLY the reviewed list (each exists and names one)', () => {
    const found = namingFiles();
    expect(found.length).toBeGreaterThanOrEqual(25); // non-vacuity: the scan reaches the real surface
    expect(found).toEqual(ALLOWED);
  });

  it('no file of the credit / attribution / eligibility surfaces is on the list (a reviewed list cannot quietly grow one)', () => {
    for (const f of ALLOWED) {
      expect(f, f).not.toMatch(/\/member-attribution\/|\/payment\/|attribution-code\/(resolve|brought-in|allocate|flags|code)\.ts$|field-worker\/(state|commands|project)\.ts$|\/signup|commission|qualif/);
    }
  });

  it('teeth: a planted credit-side reader is caught — by the table, a store function, a route key, or an import of the store', () => {
    for (const s of [
      "await client.query('SELECT 1 FROM field_worker_signals WHERE field_worker_id = $1')",
      'const rows = await fieldWorker.listSignals(client, input);',
      "if (await holdsPermission('field_worker.read_signals')(request)) {}",
    ]) {
      expect(PATTERN_NAME.test(stripComments(s)), s).toBe(true);
    }
    // the exported key constants and the route path (a caller that gates or calls the pattern routes without naming the table)
    for (const s of [
      "import { FIELD_WORKER_READ_SIGNALS_KEY } from '../field-worker/index.js';",
      'requirePermissionHook(deps, FIELD_WORKER_REVIEW_SIGNAL_KEY)',
      "fetch(`/api/v1/p/${p}/field-workers/signals/count`)",
    ]) {
      expect(PATTERN_NAME.test(stripComments(s)), s).toBe(true);
    }
    expect(PATTERN_NAME.test(stripComments('// field_worker_signals is never read here'))).toBe(false);
    expect(PATTERN_NAME.test(stripComments("fetch('/api/v1/p/x/field-workers/districts')"))).toBe(false);
    expect(importsPatternModule('packages/domain/src/payment/x.ts', "import { listSignals } from '../field-worker/signals.js';")).toBe(true);
    // a dynamic `import()`, a `require()`, an `import x = require()`, an `import('…').T` type and a re-export — none is a top-level import
    for (const s of [
      "const m = await import('../field-worker/signals.js');",
      "const m = require('../field-worker/signals.js');",
      "import m = require('../field-worker/signals.js');",
      "type T = import('../field-worker/signals.js').FieldWorkerSignalRow;",
      "export * from '../field-worker/signals.js';",
      "async function f() { if (x) { return (await import('../attribution-code/signals.js')).findSignalCandidates; } }",
    ]) {
      expect(importsPatternModule('packages/domain/src/payment/x.ts', s), s).toBe(true);
    }
    expect(importsPatternModule('packages/domain/src/payment/x.ts', "const m = await import('pg'); const n = require('node:fs');")).toBe(false);
    // ⛔ a false hit on the Trustee-Lite module's own `signals.ts` (F9 — a different word, a different table).
    expect(importsPatternModule('packages/domain/src/trustee-lite/x.ts', "import { deriveSignalSeverity } from './signals.js';")).toBe(false);
  });
});
