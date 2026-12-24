// Story 13.6 (Task 6.1; AC6 (a)) — THE ASSISTIVE-NOT-AUTO-PUNITIVE INVARIANT, made mechanical. Two source fences (no DB):
//
//   I1 — a pattern NEVER ACTS. The sweep, both signal modules and the signal handlers name ⛔ export of `field-worker/commands.ts` — the
//        lifecycle commands (suspend, end, …) and the helpers that file carries — as an import specifier, an identifier OR a property
//        access (`fieldWorker.suspendFieldWorker(` included: jobs reach the domain through the `fieldWorker` namespace, which exposes every
//        command). The list is READ from `commands.ts`'s exports, so a command added later is covered. And they contain ⛔ WRITE of
//        `events_log` / `field_workers` (`INSERT INTO` / `UPDATE` / `DELETE FROM` in any string or template text) — the candidate SQL
//        legitimately READS both, so only the write forms are matched.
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

/** Every name `commands.ts` exports (functions, consts, classes, types, interfaces, `export { … }`). */
export function exportedNames(src: string): Set<string> {
  const sf = parse(COMMANDS, src);
  const out = new Set<string>();
  const exported = (n: ts.Node): boolean => (ts.canHaveModifiers(n) ? (ts.getModifiers(n) ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword) : false);
  for (const st of sf.statements) {
    if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) && exported(st) && st.name) {
      out.add(st.name.text);
    } else if (ts.isVariableStatement(st) && exported(st)) {
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) out.add(d.name.text);
    } else if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const e of st.exportClause.elements) out.add(e.name.text);
    }
  }
  return out;
}

/** Every identifier in `text` (an import specifier, a reference, a property name of an access) that is one of `names`. */
export function commandHits(file: string, text: string, names: ReadonlySet<string>): string[] {
  const hits: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && names.has(n.text)) hits.push(n.text);
    // A string-keyed access — `fieldWorker['suspendFieldWorker'](…)` — is an access too.
    if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && names.has(n.argumentExpression.text)) hits.push(n.argumentExpression.text);
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text));
  return hits;
}

const WRITE_FORM = /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+"?(events_log|field_workers)"?(?![\w])/i;

/** A WRITE of `events_log` / `field_workers` in any string or template text of `text`. */
export function writeHits(file: string, text: string): string[] {
  const hits: string[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const m = WRITE_FORM.exec(n.text);
      if (m) hits.push(m[0]);
    }
    ts.forEachChild(n, visit);
  };
  visit(parse(file, text));
  return hits;
}

describe('I1 — a pattern never acts (the sweep, the signal modules, the signal handlers)', () => {
  const names = exportedNames(read(COMMANDS));

  it('the command list is read from commands.ts and holds every lifecycle command (non-vacuity)', () => {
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
    ]) {
      expect(names.has(c), c).toBe(true);
    }
  });

  it.each(NEVER_ACT)('%s names ⛔ commands.ts export and writes ⛔ events_log / field_workers', (file) => {
    const text = read(file);
    expect(text.length).toBeGreaterThan(500); // the file exists and is the real one
    expect(commandHits(file, text, names), file).toEqual([]);
    expect(writeHits(file, text), file).toEqual([]);
  });

  it('teeth: a planted import, a property access, a string-keyed access and each write form are caught; a READ and a comment are not', () => {
    const planted = [
      "import { suspendFieldWorker } from '../field-worker/commands.js';",
      'await fieldWorker.suspendFieldWorker(client, input);',
      "await fieldWorker['terminateFieldWorker'](client, input);",
    ];
    for (const p of planted) expect(commandHits('x.ts', p, names), p).not.toEqual([]);
    for (const w of ["q('INSERT INTO events_log (a) VALUES (1)')", 'q(`UPDATE field_workers SET district = $1`)', "q('DELETE FROM \"field_workers\" WHERE x')"]) {
      expect(writeHits('x.ts', w), w).not.toEqual([]);
    }
    expect(writeHits('x.ts', "q('SELECT 1 FROM field_workers fw JOIN events_log e ON true')")).toEqual([]);
    expect(writeHits('x.ts', "q('UPDATE field_worker_signals SET status = $1')")).toEqual([]);
    expect(commandHits('x.ts', '// fieldWorker.suspendFieldWorker is never called here', names)).toEqual([]);
  });
});

// ── I2 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A name of the pattern store, its modules, its routes, its keys, its queue or its copy (matched in code — comments stripped). */
const PATTERN_NAME =
  /field_worker_signals|fieldWorkerSignals|FieldWorkerSignal|field_worker\.(read_signals|review_signal|signal_)|findSignalCandidates|findSignalPariwars|\bopenSignal\b|\blistSignals\b|\bcountOpenSignals\b|\breviewSignal\b|\bgetSignalStatus\b|field-worker-signal|signal-handlers|SIGNAL_SWEEP|fw\.signals|fw\.nav\.signals/;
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

/** Does `file` import / re-export one of the pattern modules (relative specifiers resolved)? */
function importsPatternModule(file: string, text: string): boolean {
  const sf = parse(file, text);
  for (const st of sf.statements) {
    const spec = (ts.isImportDeclaration(st) || ts.isExportDeclaration(st)) && st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier) ? st.moduleSpecifier.text : null;
    if (spec === null || !spec.startsWith('.')) continue;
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
    expect(PATTERN_NAME.test(stripComments('// field_worker_signals is never read here'))).toBe(false);
    expect(importsPatternModule('packages/domain/src/payment/x.ts', "import { listSignals } from '../field-worker/signals.js';")).toBe(true);
    // ⛔ a false hit on the Trustee-Lite module's own `signals.ts` (F9 — a different word, a different table).
    expect(importsPatternModule('packages/domain/src/trustee-lite/x.ts', "import { deriveSignalSeverity } from './signals.js';")).toBe(false);
  });
});
