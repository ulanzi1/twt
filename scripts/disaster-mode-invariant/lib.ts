// scripts/disaster-mode-invariant/lib.ts — Story 14.1 (AC8; Decision `2026-12-15-594` item 9; DL9, N6, N7).
//
// PURE matchers for the disaster-mode invariant gate: "a disaster window is governance-throttling, ⛔ policy suspension".
// Every matcher reads the TypeScript AST (the `scripts/governance-boundary/lib.ts` approach) — COMMENTS ARE EXCLUDED, because
// a comment is ⛔ code. What the gate SCANS is stated here and in the README; what it cannot see is stated too (⛔ "cannot be
// disabled" — 14.4 CR-14.4-2).
//
// "The module" = any of (the `partner-boundary-invariant` README rule (c) shape — every non-domain package reaches the module
// through a barrel, so a path-only check would see nothing):
//   · a module specifier (import / export-from / dynamic import / require / `import x = require()` / `import('…').T`) matching
//     /disaster[-_]window/i — with OR without a trailing slash, hyphen OR underscore (`schema/pariwar_disaster_windows.js`);
//   · ANY Identifier naming it — `disasterWindow`, `pariwarDisasterWindows*`, `DisasterWindow*`, `DISASTER_WINDOW_*` — which
//     catches a named import, a destructured one AND a member access through a namespace (`d.disasterWindow`,
//     `schema.pariwarDisasterWindows`), the shapes a specifier-only check cannot see (review 2026-12-16, 14.1 chunk 2).
//
// ⚠ STILL NOT SEEN (the README says so): a name built at run time (`d['disaster' + 'Window']`), and ANY indirect use through a
// function that is itself allowlisted (the gate is import/identifier-reach, ⛔ a data-flow analysis).

import { LineCounter, parseDocument, visit as yamlVisit } from 'yaml';
import * as ts from 'typescript';

export type Leg = 'reach' | 'prohibited' | 'no-switch' | 'no-money' | 'workflow-if';

export interface Finding {
  readonly leg: Leg;
  readonly file: string;
  readonly line: number;
  readonly detail: string;
}

/**
 * The unanchored name matcher of leg (ii) — catches `pariwarDisasterWindows`, `pariwar_disaster_windows`, `disaster-window`,
 * and the window's other names (`disaster_throttle`, `DisasterBudgetExhaustedError`, `disaster.declared`, `disaster.ended`).
 * ⚠ ⛔ `disaster.declare` (the permission KEY) is NOT a match — `declared` ≠ `declare` — and `disaster-mode` is not either.
 * ⭐ Story 14.2 code review (round 2): this matcher was deliberately NOT widened with `WINDOW_IDENTIFIER`'s `CycleFreezeDisasterHold`. It
 * adds the window's EVENT names (`declared` / `ended`) and runs over template text and non-TypeScript lines; the commit-row accessor is
 * a TypeScript identifier, and `scanProhibited` ALSO runs `findModuleUses` (so `WINDOW_IDENTIFIER`), and a file under a prohibited root
 * is outside `REACH_ALLOWLIST`, so leg (i) finds it as well — found by BOTH legs (`lib.test.ts` `(ii-c)`).
 */
export const DISASTER_WINDOW_NAME = /disaster[_.\-]?(window|throttle|budget|declared|ended)/i;

/** Leg (i)'s specifier matcher — no trailing slash needed, hyphen or underscore. */
export const WINDOW_SPECIFIER = /disaster[-_]window/i;
/**
 * Leg (i)'s name matcher — UNANCHORED, applied to every Identifier AND every string literal (a named import, a destructured name, a
 * namespace member access `d.disasterWindow`, and `d['disasterWindow']` / `{ 'pariwarDisasterWindows': … }` all surface as one of the two).
 * ⚠ ANCHORING it (round 1) missed `getActiveDisasterWindow`, `listActiveDisasterWindows`, `getCycleFreezeDisasterThrottle` and
 * `DisasterBudgetExhaustedError` — the claim namespace carries them to any file with a bare `@twt/domain` specifier. ⛔ `disaster.declare`
 * (the permission key) and `disaster-mode` are not matches.
 * ⭐ Story 14.2 code review: `getCycleFreezeDisasterHold` / `CycleFreezeDisasterHold` (what a cycle's own commit row recorded about
 * the window) name none of window / throttle / budget — a second `apps/jobs` file could read the window off the commit row with the
 * gate green. The accessor's name is matched BY NAME.
 */
export const WINDOW_IDENTIFIER = /disaster[_-]?(window|throttle|budget)|CycleFreezeDisasterHold/i;

/** Leg (i) — where the module MAY be used. Directories end with `/`; anything else is an exact file. Test files are allowed. */
export const REACH_ALLOWLIST: readonly string[] = [
  'packages/domain/src/disaster-window/',
  'packages/domain/src/index.ts',
  'packages/domain/src/ids/index.ts',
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
  // Story 14.2 (AC7; DL2 A) — the ONE apps/jobs file that reads a window: the cycle's own commit row (a cycle-open) and the window
  // active at the sweep's instant (a reminder), deciding WORDS ONLY. An exact FILE — ⛔ `apps/jobs/src/` or its `scheduler/` directory.
  'apps/jobs/src/scheduler/disaster-framing.ts',
  // The gate itself and the access-wrapper roots list name the module AS DATA (the two leg-(ii) exemptions below).
  'scripts/disaster-mode-invariant/',
  'scripts/access-wrapper-invariants/check.ts',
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
export const NO_SWITCH_ROOTS: readonly string[] = [
  'packages/domain/src/disaster-window/',
  'apps/api/src/modules/disaster-window/',
  // The files that APPLY the throttle (review 2026-12-16, 14.1 chunk 2): a `process.env.DISASTER_THROTTLE_OFF` read HERE would
  // switch pacing off while the module itself stayed clean.
  'packages/domain/src/claim/commit-recheck.ts',
  'packages/domain/src/claim/cycle-freeze-read.ts',
  'packages/domain/src/claim/state-trustee-decision-persist.ts',
  'apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts',
  'apps/admin/src/modules/disaster-window/',
  // Story 14.2 — a switch here would decide the members' WORDS by env / config / flag instead of by the window (N4).
  'apps/jobs/src/scheduler/disaster-framing.ts',
];

/** Leg (iv) — the window path: ⛔ import of a money module. NOT transitive (the README says so). */
export const NO_MONEY_ROOTS: readonly string[] = [
  'packages/domain/src/disaster-window/',
  'apps/api/src/modules/disaster-window/',
  'packages/domain/src/claim/commit-recheck.ts',
  // The two files that RUN the throttle (the commit and the pending preview) — they hold the budget maths (review 2026-12-16).
  'packages/domain/src/claim/cycle-freeze-read.ts',
  'packages/domain/src/claim/state-trustee-decision-persist.ts',
  // Story 14.2 — the jobs' framing reads (words only; a money import here would put the contribution path on the window path).
  'apps/jobs/src/scheduler/disaster-framing.ts',
];

/** Leg (iv)'s money module specifiers. */
export const MONEY_SPECIFIER =
  /(^|\/)(pool\/fixed-amount[^/]*|contributions?(\/|$|\.)|reconciliation[\w-]*(\/|$|\.)|pool-bound-payment[^/]*|payments?(\/|$|\.)|bank-statements?(\/|$|\.)|schema\/(pools?|pool_[\w]*|contributions?|member_contribution[\w]*|contribution_[\w]*|reconciliation[\w]*|payments?[\w]*|bank_[\w]*)(\.js|\.ts)?$)/;
/** Leg (iv)/(iii) — `@twt/domain` namespaces that are money, and the flags namespace. */
export const MONEY_NAMESPACES: readonly string[] = ['contribution', 'reconciliation', 'bankStatement', 'payment'];
export const FLAGS_NAMESPACE = 'featureFlags';

export function inRoots(file: string, roots: readonly string[]): boolean {
  return roots.some((r) => (r.endsWith('/') ? file.startsWith(r) : file === r));
}

export function isTestFile(file: string): boolean {
  return /\.(test|spec)\.[cm]?[jt]sx?$/.test(file) || /(^|\/)tests?\//.test(file) || /(^|\/)__tests__\//.test(file);
}

function lineOf(sf: ts.SourceFile, node: ts.Node): number {
  return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
}

function parse(file: string, source: string): ts.SourceFile {
  const kind = file.endsWith('.tsx')
    ? ts.ScriptKind.TSX
    : file.endsWith('.jsx')
      ? ts.ScriptKind.JSX
      : /\.(js|mjs|cjs)$/.test(file)
        ? ts.ScriptKind.JS
        : ts.ScriptKind.TS;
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
    if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && ts.isStringLiteralLike(node.moduleReference.expression)) {
      out.push({ specifier: node.moduleReference.expression.text, names: ['*'], node });
    }
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      out.push({ specifier: node.argument.literal.text, names: ['*'], node });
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

/** Drop findings that repeat the same leg on the same line (an import line trips the specifier AND its identifiers). */
function dedupe(fs: Finding[]): Finding[] {
  const seen = new Set<string>();
  return fs.filter((f) => {
    const k = `${f.leg}:${f.file}:${f.line}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Every use of the disaster-window module in `source` (leg (i)'s detector; leg (ii) reuses it). One finding per line. */
export function findModuleUses(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = [];
  for (const imp of importsOf(sf)) {
    if (WINDOW_SPECIFIER.test(imp.specifier)) {
      out.push({ leg: 'reach', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    }
  }
  const visit = (node: ts.Node): void => {
    if (ts.isIdentifier(node) && WINDOW_IDENTIFIER.test(node.text)) {
      out.push({ leg: 'reach', file, line: lineOf(sf, node), detail: `uses \`${node.text}\`` });
    } else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && WINDOW_IDENTIFIER.test(node.text)) {
      out.push({ leg: 'reach', file, line: lineOf(sf, node), detail: `names it in a string: ${JSON.stringify(node.text.slice(0, 60))}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return dedupe(out);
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
  return dedupe(out);
}

/** Leg (ii)'s text scan of a NON-TypeScript file under a prohibited root (`.sh`, `.sql`, `.yml`, …): a non-comment line naming the window. */
export function scanTextLines(file: string, text: string): Finding[] {
  const out: Finding[] = [];
  text.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (t === '' || t.startsWith('#') || t.startsWith('--') || t.startsWith('//')) return;
    if (DISASTER_WINDOW_NAME.test(line)) {
      out.push({ leg: 'prohibited', file, line: i + 1, detail: `names a disaster window: ${JSON.stringify(t.slice(0, 80))}` });
    }
  });
  return out;
}

/** `process` however spelled: `process`, `globalThis.process`, `global.process`. */
const PROCESS_BASE = /^(globalThis\.|global\.)?process$/;
/** A base that is (or reaches) the app's deps / server / request object — where `.config` is the runtime config. */
const DEPS_BASE = /(^|\.)(deps|server|fastify|app)$/;
/** A FEATURE-FLAG name (⛔ `*flag*` — the claim domain already says `verifier_flagged_for_state_trustee`). */
const FLAG_NAME = /feature[-_]?flag|^flags?$|flag(On|Off|Enabled|Disabled|State)|^is\w*Flag/i;
const compact = (n: ts.Node, sf: ts.SourceFile): string => n.getText(sf).replace(/\s+/g, '');

/**
 * Leg (iii) — ⛔ `process.env` (every spelling: `process.env`, `process['env']`, `globalThis.process.env`, `const { env } = process`,
 * `import … from 'node:process'`, `import.meta.env`), ⛔ `deps.config` / `server.config` / `req.server.config` / `deps['config']` /
 * `const { config } = deps` / `AppDeps['config']`, ⛔ the flags namespace or any `*flag*` name from `@twt/domain`, ⛔ a config / env /
 * feature-flags module. ONE finding per line.
 */
export function scanNoSwitch(file: string, source: string): Finding[] {
  const sf = parse(file, source);
  const out: Finding[] = [];
  for (const imp of importsOf(sf)) {
    const domain = imp.specifier === '@twt/domain' || imp.specifier.startsWith('@twt/domain/');
    if (domain && imp.names.some((n) => n === FLAGS_NAMESPACE || FLAG_NAME.test(n))) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, imp.node), detail: 'imports the featureFlags namespace / a flag name' });
    }
    if (imp.specifier === 'node:process' || imp.specifier === 'process') {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    }
    if (/(^|\/)(feature-flags|flags)(\/|$|\.)/.test(imp.specifier) || /(^|\/)(config|env)(\/index)?(\.js|\.ts)?$/.test(imp.specifier)) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, imp.node), detail: `imports '${imp.specifier}'` });
    }
  }
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAccessExpression(node)) {
      const base = compact(node.expression, sf);
      if (PROCESS_BASE.test(base) && node.name.text === 'env') out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'reads process.env' });
      if (ts.isMetaProperty(node.expression) && node.name.text === 'env') out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'reads import.meta.env' });
      if (node.name.text === 'config' && DEPS_BASE.test(base)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `reads ${base}.config` });
    }
    if (ts.isElementAccessExpression(node)) {
      const base = compact(node.expression, sf);
      const arg = ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : null;
      if (PROCESS_BASE.test(base) && arg === 'env') out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: "reads process['env']" });
      if (/^(globalThis\.|global\.)?process\.env$/.test(base)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'reads process.env[…]' });
      if (arg === 'config' && DEPS_BASE.test(base)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `reads ${base}['config']` });
    }
    if (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent)) {
      const name = (node.propertyName ?? node.name).getText(sf);
      const decl = node.parent.parent;
      const init = ts.isVariableDeclaration(decl) && decl.initializer ? compact(decl.initializer, sf) : '';
      if (name === 'env' && PROCESS_BASE.test(init)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: 'destructures env from process' });
      if (name === 'config' && DEPS_BASE.test(init)) out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `destructures config from ${init}` });
    }
    if (ts.isIndexedAccessTypeNode(node) && /^['"]config['"]$/.test(node.indexType.getText(sf))) {
      out.push({ leg: 'no-switch', file, line: lineOf(sf, node), detail: `types ${node.getText(sf)}` });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return dedupe(out);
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

/**
 * Leg (ii)'s scan of a workflow or composite action: ⛔ any `if:` or `continue-on-error:` VALUE — single-line, folded (`>-`), literal
 * (`|`), quoted or flow-style, at any depth — may mention `disaster` (a window must never switch off a CI job or step). The file
 * is PARSED as YAML (the `ci-wiring.test.ts` parser), ⛔ line-matched, so a block scalar's continuation lines are seen. ⚠ A `run:`
 * shell `if [ "$DISASTER" ]` and a `${{ vars.* }}` inside `env:` / `paths-ignore` are NOT seen (the README says so).
 * An unparseable file is itself a finding — the gate must not pass over a file it cannot read.
 */
export function scanWorkflowIf(file: string, text: string): Finding[] {
  const out: Finding[] = [];
  const lc = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lc });
  if (doc.errors.length > 0) {
    out.push({ leg: 'workflow-if', file, line: 1, detail: `unparseable YAML — the gate cannot read it: ${doc.errors[0]!.message.split('\n')[0]}` });
    return out;
  }
  yamlVisit(doc, {
    Pair(_key, pair) {
      const k = pair.key as { value?: unknown; range?: [number, number, number] } | null;
      if (k && (k.value === 'if' || k.value === 'continue-on-error')) {
        const v = pair.value as { toString?: () => string; value?: unknown } | null;
        const valueText = v === null ? '' : typeof v?.value === 'string' ? v.value : JSON.stringify(v?.toJSON?.() ?? v?.value ?? '');
        if (/disaster/i.test(valueText)) {
          const line = k.range ? lc.linePos(k.range[0]).line : 1;
          out.push({ leg: 'workflow-if', file, line, detail: `\`${String(k.value)}:\` mentions disaster: ${valueText.trim().replace(/\s+/g, ' ').slice(0, 100)}` });
        }
      }
    },
  });
  return out;
}

/** The TypeScript / JavaScript extensions the AST legs read. */
export const SOURCE_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
/** The non-source text files leg (ii) line-scans under a prohibited root. */
export const TEXT_EXT = /\.(sh|bash|sql|ya?ml)$/;

/** Apply every leg to ONE file (the check's per-file dispatch — exported so lib.test can plant files at any path). */
export function scanFile(file: string, source: string): Finding[] {
  const out: Finding[] = [];
  const prohibited = inRoots(file, PROHIBITED_ROOTS) && !inRoots(file, PROHIBITED_EXEMPTIONS);
  if (!SOURCE_EXT.test(file)) {
    if (prohibited && TEXT_EXT.test(file)) out.push(...scanTextLines(file, source));
    return out;
  }
  if (!isTestFile(file) && !inRoots(file, REACH_ALLOWLIST)) out.push(...findModuleUses(file, source));
  if (prohibited) out.push(...scanProhibited(file, source));
  if (inRoots(file, NO_SWITCH_ROOTS)) out.push(...scanNoSwitch(file, source));
  if (inRoots(file, NO_MONEY_ROOTS)) out.push(...scanNoMoney(file, source));
  return out;
}

export function formatFinding(f: Finding): string {
  return `  ✗ [${f.leg}] ${f.file}:${f.line} — ${f.detail}`;
}
