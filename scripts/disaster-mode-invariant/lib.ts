// scripts/disaster-mode-invariant/lib.ts — Story 14.1 (AC8; Decision `2026-12-15-594` item 9; DL9, N6, N7).
//
// PURE matchers for the disaster-mode invariant gate: "a disaster window is governance-throttling, ⛔ policy suspension".
// Every matcher reads the TypeScript AST (the `scripts/governance-boundary/lib.ts` approach) — COMMENTS ARE EXCLUDED, because
// a comment is ⛔ code. What the gate SCANS is stated here and in the README; what it cannot see is stated too (⛔ "cannot be
// disabled" — 14.4 CR-14.4-2).
//
// "The module" = any of (the `partner-boundary-invariant` README rule (c) shape — every non-domain package reaches the module
// through a barrel, so a path-only check would see nothing):
//   · a module specifier (import / export-from / dynamic import) containing `disaster-window/`;
//   · the `disasterWindow` namespace imported from `@twt/domain`;
//   · a named import from `@twt/contracts` matching /DisasterWindow/.

import * as ts from 'typescript';

export type Leg = 'reach' | 'prohibited' | 'no-switch' | 'no-money' | 'workflow-if';

export interface Finding {
  readonly leg: Leg;
  readonly file: string;
  readonly line: number;
  readonly detail: string;
}

/** The unanchored name matcher of leg (ii) — catches `pariwarDisasterWindows`, `pariwar_disaster_windows`, `disaster-window`. */
export const DISASTER_WINDOW_NAME = /disaster[_-]?window/i;

/** Leg (i) — where the module MAY be used. Directories end with `/`; anything else is an exact file. Test files are allowed. */
export const REACH_ALLOWLIST: readonly string[] = [
  'packages/domain/src/disaster-window/',
  'packages/domain/src/index.ts',
  'packages/domain/src/schema/',
  'packages/domain/src/claim/state-trustee-decision-persist.ts',
  'packages/domain/src/claim/cycle-freeze-read.ts',
  'packages/domain/src/claim/commit-recheck.ts',
  'packages/contracts/src/disaster-window/',
  'packages/contracts/src/index.ts',
  'packages/contracts/src/claims/cycle-freeze.ts',
  'packages/contracts/scripts/emit-openapi.ts',
  'apps/api/src/modules/disaster-window/',
  'apps/api/src/server.ts',
  'apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts',
  'packages/events/src/registry.ts',
  'apps/admin/src/modules/disaster-window/',
  'apps/admin/src/modules/cycle-freeze/',
  'apps/admin/src/routes/DisasterWindowRoute.tsx',
  'apps/admin/src/router.tsx',
  'apps/admin/src/routes/RootLayout.tsx',
  'apps/admin/src/api/client.ts',
  'apps/admin/src/api/hooks.ts',
];

/** Leg (ii) — the roots a disaster window must never reach (the epic's must-not-suspend (a)–(e)). Directories end with `/`. */
export const PROHIBITED_ROOTS: readonly string[] = [
  'packages/domain/src/audit/',
  'packages/domain/src/consent/',
  'packages/domain/src/contribution/',
  'packages/domain/src/reconciliation/',
  'packages/domain/src/rbac/',
  'packages/domain/src/wa-opt-in/',
  'packages/domain/src/telegram-opt-in/',
  'packages/domain/src/terms-and-conditions/',
  'packages/domain/src/validity-cache/',
  'packages/validity-service/src/',
  'apps/api/src/modules/wa-opt-in/',
  'apps/api/src/modules/telegram-opt-in/',
  'apps/api/src/modules/terms/',
  'apps/api/src/modules/member-validity/',
  'apps/api/src/middleware/',
  'scripts/',
];

/** Leg (ii)'s EXACTLY TWO exemptions — the gate itself, and the access-wrapper roots list (the module PATH as data). */
export const PROHIBITED_EXEMPTIONS: readonly string[] = ['scripts/disaster-mode-invariant/', 'scripts/access-wrapper-invariants/check.ts'];

/** Leg (iii) — where ⛔ switch may live: ⛔ `process.env`, ⛔ `deps.config`, ⛔ `AppDeps['config']`, ⛔ flags, ⛔ a config module. */
export const NO_SWITCH_ROOTS: readonly string[] = ['packages/domain/src/disaster-window/', 'apps/api/src/modules/disaster-window/'];

/** Leg (iv) — the window path: ⛔ import of a money module. NOT transitive (the README says so). */
export const NO_MONEY_ROOTS: readonly string[] = [
  'packages/domain/src/disaster-window/',
  'apps/api/src/modules/disaster-window/',
  'packages/domain/src/claim/commit-recheck.ts',
];

/** Leg (iv)'s money module specifiers. */
export const MONEY_SPECIFIER = /(^|\/)(pool\/fixed-amount[^/]*|contribution(\/|$|\.)|reconciliation(\/|$|\.)|pool-bound-payment[^/]*)/;
/** Leg (iv)/(iii) — `@twt/domain` namespaces that are money, and the flags namespace. */
export const MONEY_NAMESPACES: readonly string[] = ['contribution', 'reconciliation'];
export const FLAGS_NAMESPACE = 'featureFlags';

export function inRoots(file: string, roots: readonly string[]): boolean {
  return roots.some((r) => (r.endsWith('/') ? file.startsWith(r) : file === r));
}

export function isTestFile(file: string): boolean {
  return /\.(test|spec)\.tsx?$/.test(file) || /(^|\/)tests?\//.test(file) || /(^|\/)__tests__\//.test(file);
}

function lineOf(sf: ts.SourceFile, node: ts.Node): number {
  return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
}

function parse(file: string, source: string): ts.SourceFile {
  const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
}

interface ImportLike {
  readonly specifier: string;
  readonly names: readonly string[];
  readonly node: ts.Node;
}

/** Every import / export-from / dynamic import / require, with its named bindings. */
function importsOf(sf: ts.SourceFile): ImportLike[] {
  const out: ImportLike[] = [];
  const visit = (node: ts.Node): void => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const names: string[] = [];
      if (ts.isImportDeclaration(node)) {
        const b = node.importClause?.namedBindings;
        if (b && ts.isNamedImports(b)) for (const e of b.elements) names.push((e.propertyName ?? e.name).text);
        if (b && ts.isNamespaceImport(b)) names.push('*');
        if (node.importClause?.name) names.push('default');
      } else if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const e of node.exportClause.elements) names.push((e.propertyName ?? e.name).text);
      }
      out.push({ specifier: node.moduleSpecifier.text, names, node });
    }
    if (ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteralLike(node.arguments[0]!)) {
      const isDynamic = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      if (isDynamic || isRequire) out.push({ specifier: (node.arguments[0] as ts.StringLiteral).text, names: ['*'], node });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Every use of the disaster-window module in `source` (leg (i)'s detector; leg (ii) reuses it). */
export function findModuleUses(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = [];
  for (const imp of importsOf(sf)) {
    if (imp.specifier.includes('disaster-window/')) {
      out.push({ leg: 'reach', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    } else if (imp.specifier === '@twt/domain' && imp.names.includes('disasterWindow')) {
      out.push({ leg: 'reach', file, line: lineOf(sf, imp.node), detail: 'imports the `disasterWindow` namespace from @twt/domain' });
    } else if (imp.specifier === '@twt/contracts' && imp.names.some((n) => /DisasterWindow/.test(n))) {
      out.push({ leg: 'reach', file, line: lineOf(sf, imp.node), detail: 'imports a DisasterWindow* name from @twt/contracts' });
    }
  }
  return out;
}

/** Leg (ii) — a module use, an Identifier, or a string literal (incl. raw SQL in a template) matching DISASTER_WINDOW_NAME. */
export function scanProhibited(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = findModuleUses(file, source).map((f) => ({ ...f, leg: 'prohibited' as const }));
  const visit = (node: ts.Node): void => {
    let text: string | null = null;
    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) text = node.text;
    else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) text = node.text;
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) text = node.text;
    if (text !== null && DISASTER_WINDOW_NAME.test(text)) {
      out.push({ leg: 'prohibited', file, line: lineOf(sf, node), detail: `names a disaster window: ${JSON.stringify(text.slice(0, 80))}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Leg (iii) — ⛔ `process.env`, ⛔ `deps.config` / `AppDeps['config']`, ⛔ the flags namespace, ⛔ a config module. */
export function scanNoSwitch(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = [];
  for (const imp of importsOf(sf)) {
    if (imp.specifier === '@twt/domain' && imp.names.includes(FLAGS_NAMESPACE)) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, imp.node), detail: 'imports the featureFlags namespace' });
    }
    if (/(^|\/)feature-flags(\/|$|\.)/.test(imp.specifier) || /(^|\/)config(\.js|\.ts)?$/.test(imp.specifier)) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    }
  }
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAccessExpression(node)) {
      const base = node.expression.getText(sf);
      if (base === 'process' && node.name.text === 'env') out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'reads process.env' });
      if (node.name.text === 'config' && /(^|\.)deps$/.test(base)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `reads ${base}.config` });
    }
    if (ts.isElementAccessExpression(node) && node.expression.getText(sf) === 'process.env') {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'reads process.env[…]' });
    }
    if (ts.isIndexedAccessTypeNode(node) && /^['"]config['"]$/.test(node.indexType.getText(sf))) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `types ${node.getText(sf)}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

/** Leg (iv) — ⛔ import of a money module (direct only — NOT transitive). */
export function scanNoMoney(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = [];
  for (const imp of importsOf(sf)) {
    if (MONEY_SPECIFIER.test(imp.specifier)) {
      out.push({ leg: 'no-money', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    }
    if (imp.specifier === '@twt/domain') {
      for (const n of imp.names) {
        if (MONEY_NAMESPACES.includes(n)) out.push({ leg: 'no-money', file, line: lineOf(sf, imp.node), detail: `imports the ${n} namespace` });
      }
    }
  }
  return out;
}

/** Leg (ii)'s text scan of a workflow: ⛔ `if:` line may mention `disaster` (a window must never switch off a CI job or step). */
export function scanWorkflowIf(file: string, text: string): Finding[] {
  const out: Finding[] = [];
  text.split('\n').forEach((line, i) => {
    if (/^\s*(-\s+)?if\s*:/.test(line) && /disaster/i.test(line)) {
      out.push({ leg: 'workflow-if', file, line: i + 1, detail: `an \`if:\` mentions disaster: ${line.trim().slice(0, 100)}` });
    }
  });
  return out;
}

/** Apply every leg to ONE file (the check's per-file dispatch — exported so lib.test can plant files at any path). */
export function scanFile(file: string, source: string): Finding[] {
  const out: Finding[] = [];
  if (!isTestFile(file) && !inRoots(file, REACH_ALLOWLIST)) out.push(...findModuleUses(file, source));
  if (inRoots(file, PROHIBITED_ROOTS) && !inRoots(file, PROHIBITED_EXEMPTIONS)) out.push(...scanProhibited(file, source));
  if (inRoots(file, NO_SWITCH_ROOTS)) out.push(...scanNoSwitch(file, source));
  if (inRoots(file, NO_MONEY_ROOTS)) out.push(...scanNoMoney(file, source));
  return out;
}

export function formatFinding(f: Finding): string {
  return `  ✗ [${f.leg}] ${f.file}:${f.line} — ${f.detail}`;
}
