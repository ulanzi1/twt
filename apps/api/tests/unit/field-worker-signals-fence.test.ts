// Story 13.6 (Task 6.1; AC6 (a)) — THE ASSISTIVE-NOT-AUTO-PUNITIVE INVARIANT, made mechanical. Two source fences (no DB):
//
//   I1 — a pattern NEVER ACTS. The sweep, both signal modules and the signal handlers name ⛔ export of a lifecycle WRITER module of the
//        domain (`field-worker/commands.ts` and every `*-commands.ts` / `*-project.ts` / `*-supersede.ts` / `project.ts` beside it — the
//        lifecycle commands and the helpers those files carry; `export *` and `export default` followed) as an import specifier, an
//        identifier OR a property access (`fieldWorker.suspendFieldWorker(` included: jobs reach the domain through the `fieldWorker`
//        namespace, which exposes every command), and ⛔ import any of those modules at all (static, `import()`, `require`). The lists are
//        READ from the files, so a command added later is covered. And they contain ⛔ WRITE of `events_log` / a field-worker table other than
//        the pattern store — `INSERT INTO` / `UPDATE [ONLY]` / `DELETE FROM [ONLY]`, schema-qualified or quoted, a table name that is
//        interpolated or concatenated, in any string or template text; and a drizzle `.insert(` / `.update(` / `.delete(` of those tables'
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
 * The domain's lifecycle WRITER modules: `commands.ts` and every `*-commands.ts`, `*-project.ts`, `*-supersede.ts` and `project.ts` beside it
 * (the appeal, move-request and visit-plan families). Read from the directory, so a writer added later is covered.
 */
const WRITER_DIR = 'packages/domain/src/field-worker';
export function writerModules(): string[] {
  return readdirSync(join(ROOT, WRITER_DIR))
    .filter((f) => /^(commands|project)\.ts$|-(commands|project|supersede)\.ts$/.test(f))
    .map((f) => `${WRITER_DIR}/${f}`)
    .sort();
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
 * files (`pgTable('<sql name>'`, `export const <drizzle name>`), so a table added later is covered.
 */
const SCHEMA_DIR = 'packages/domain/src/schema';
export function actedTables(): { sql: string[]; drizzle: string[] } {
  const sql: string[] = [];
  const drizzle: string[] = [];
  for (const f of readdirSync(join(ROOT, SCHEMA_DIR)).filter((n) => /^(events_log|field_workers?(_\w+)?)\.ts$/.test(n))) {
    for (const m of read(`${SCHEMA_DIR}/${f}`).matchAll(/export const (\w+) = pgTable\(\s*'(\w+)'/g)) {
      if (m[2] === 'field_worker_signals') continue; // the pattern store — the one table this feature writes
      drizzle.push(m[1]!);
      sql.push(m[2]!);
    }
  }
  return { sql, drizzle };
}
const ACTED = actedTables();

// `UPDATE [ONLY] [public.]["]events_log|field_workers…` — the table right after the verb, schema-qualified and/or quoted.
const WRITE_FORM = new RegExp(
  String.raw`\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?)\s+(?:"?public"?\s*\.\s*)?"?(?:${ACTED.sql.join('|')})"?(?![\w])`,
  'i',
);
// A literal that ENDS right after the verb (+ an opening quote / schema): the table name follows in the next template part or the next
// operand of a `+` — `UPDATE ${table}`, `'DELETE FROM ' + t` — so it can be ANY table, and is refused.
const WRITE_VERB_THEN_NAME_ELSEWHERE = /\b(?:INSERT\s+INTO|UPDATE(?:\s+ONLY)?|DELETE\s+FROM(?:\s+ONLY)?)\s*(?:"?public"?\s*\.\s*)?"?\s*$/i;

/** A WRITE of `events_log` / a field-worker table (not the pattern store): SQL text in a string / template, or a drizzle builder call. */
export function writeHits(file: string, text: string): string[] {
  const hits: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const m = WRITE_FORM.exec(n.text) ?? WRITE_VERB_THEN_NAME_ELSEWHERE.exec(n.text);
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
