// Story 14.7a (AC1 / AC5; DL1 / DL3 / DL6 A) — two static fences for the observability log contract (ADR-0050 contract 1).
//
//   (1) `pino` is imported ONLY by `packages/logger/src` — every server process logs through `@twt/logger` (one configuration: the
//       censor, the err serializer, `severity`, the bound request / job context). A second `pino(...)` would write lines with none of
//       that. A FENCE, ⛔ an ESLint rule: flat-config rule options do not merge, so a `pino` path in `no-restricted-imports` would force
//       re-declaring the `pg` ban wherever it is exempted (TR17 — the parked Story 3.3a problem).
//   (2) `new PgBoss(` appears ONLY in `packages/queue/src` — `createQueueClient` binds every `work` handler to a log context
//       (`bindWorkLogContext`); an instance built elsewhere would run its handlers with no `queue` / `jobId` on their lines.
//
//   (4) no log call carries a TOP-LEVEL `message:` key — the Ops Agent copies `msg` over `jsonPayload.message` (CR2-P42).
//   (3) `Fastify({ logger: … })` never appears in `apps/*/src` — `logger: true` / `logger: {…}` makes Fastify build its OWN pino with no
//       censor, no `severity`, no bound request id; the API passes `loggerInstance` (code review CR1-P24).
//
// Scope: every `apps/*/src` and `packages/*/src` source file (`.ts` `.tsx` `.mts` `.cts` by TypeScript AST; `.js` `.mjs` `.cjs` `.astro`
// by text), dot-directories included, `node_modules` skipped. Each allow-list entry must still be HIT (a stale entry fails), and each
// fence is proven to fire on a planted source (positive control).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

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
          let isDir: boolean;
          try {
            isDir = statSync(full).isDirectory();
          } catch {
            continue; // a dangling symlink must not fail the whole suite at import (CR1-P24)
          }
          if (isDir) walk(full);
          else if (/\.(ts|tsx|mts|cts|js|mjs|cjs|jsx|astro)$/.test(name)) out.push(full);
        }
      };
      walk(src);
    }
  }
  return out.sort();
}

const isPino = (spec: string): boolean => spec === 'pino' || spec.startsWith('pino/');

/** Every `pino` module reference in one source: static / type / re-export / dynamic import, `require`. */
export function pinoImports(fileName: string, text: string): number {
  if (!/\.(ts|tsx|mts|cts)$/.test(fileName)) {
    return (text.match(/(?:from\s*|import\s*\(\s*|require\s*\(\s*|import\s+)['"]pino(?:\/[^'"]*)?['"]/g) ?? []).length;
  }
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  let hits = 0;
  const visit = (node: ts.Node): void => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      if (isPino(node.moduleSpecifier.text)) hits++;
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      const e = node.moduleReference.expression;
      if (ts.isStringLiteral(e) && isPino(e.text)) hits++;
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const isDynamic = callee.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(callee) && callee.text === 'require';
      const arg = node.arguments[0];
      if ((isDynamic || isRequire) && arg && ts.isStringLiteralLike(arg) && isPino(arg.text)) hits++;
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal)) {
      if (isPino(node.argument.literal.text)) hits++;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

/**
 * Every construction of a PgBoss in one source: `new PgBoss(…)`, `new x.PgBoss(…)`, and — resolved through the `pg-boss`
 * import — an ALIASED / default / re-bound class (`import { PgBoss as Boss }`, `import Boss from 'pg-boss'`,
 * `const C = PgBoss; new C()`, `new ns.default(…)`) (code review CR1-P24).
 */
export function pgBossConstructions(fileName: string, text: string): number {
  if (!/\.(ts|tsx|mts|cts)$/.test(fileName)) {
    const aliases = [...text.matchAll(/import\s*\{[^}]*\bPgBoss\s+as\s+([\w$]+)/g)].map((m) => m[1]!);
    const defaults = [...text.matchAll(/import\s+([\w$]+)\s+from\s*['"]pg-boss['"]/g)].map((m) => m[1]!);
    const names = ['PgBoss', ...aliases, ...defaults].map((n) => n.replace(/\$/g, '\\$'));
    return (text.match(new RegExp(`\\bnew\\s+(?:[\\w$]+\\.)?(?:${names.join('|')})\\s*\\(`, 'g')) ?? []).length;
  }
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const locals = new Set<string>(['PgBoss']); // identifiers bound to the PgBoss class
  const namespaces = new Set<string>(); // `import * as ns from 'pg-boss'`
  sf.forEachChild((node) => {
    if (!ts.isImportDeclaration(node) || !ts.isStringLiteral(node.moduleSpecifier) || node.moduleSpecifier.text !== 'pg-boss') return;
    const clause = node.importClause;
    if (clause === undefined) return;
    if (clause.name !== undefined) locals.add(clause.name.text); // default import
    const nb = clause.namedBindings;
    if (nb !== undefined && ts.isNamespaceImport(nb)) namespaces.add(nb.name.text);
    if (nb !== undefined && ts.isNamedImports(nb)) {
      for (const el of nb.elements) if ((el.propertyName ?? el.name).text === 'PgBoss' || (el.propertyName ?? el.name).text === 'default') locals.add(el.name.text);
    }
  });
  // `const C = PgBoss` / `const C = ns.PgBoss` — a re-binding, in source order.
  const bind = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer !== undefined) {
      const init = node.initializer;
      if (ts.isIdentifier(init) && locals.has(init.text)) locals.add(node.name.text);
      if (ts.isPropertyAccessExpression(init) && ts.isIdentifier(init.expression) && namespaces.has(init.expression.text) && (init.name.text === 'PgBoss' || init.name.text === 'default')) locals.add(node.name.text);
    }
    ts.forEachChild(node, bind);
  };
  bind(sf);
  let hits = 0;
  const visit = (node: ts.Node): void => {
    if (ts.isNewExpression(node)) {
      const e = node.expression;
      if (ts.isIdentifier(e) && locals.has(e.text)) hits++;
      else if (ts.isPropertyAccessExpression(e) && (e.name.text === 'PgBoss' || (e.name.text === 'default' && ts.isIdentifier(e.expression) && namespaces.has(e.expression.text)))) hits++;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

/** Every `Fastify({ logger: … })` in one source — Fastify then builds its OWN pino (no censor, no `severity`, no bound id). */
export function fastifyOwnLoggers(fileName: string, text: string): number {
  if (!/\.(ts|tsx|mts|cts)$/.test(fileName)) return (text.match(/\bFastify\s*\(\s*\{[^}]*\blogger\s*:/g) ?? []).length;
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  const locals = new Set<string>();
  sf.forEachChild((node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text === 'fastify') {
      const clause = node.importClause;
      if (clause?.name !== undefined) locals.add(clause.name.text);
      const nb = clause?.namedBindings;
      if (nb !== undefined && ts.isNamedImports(nb)) for (const el of nb.elements) if ((el.propertyName ?? el.name).text === 'fastify') locals.add(el.name.text);
    }
  });
  let hits = 0;
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && locals.has(node.expression.text)) {
      const opts = node.arguments[0];
      if (opts !== undefined && ts.isObjectLiteralExpression(opts)) {
        for (const prop of opts.properties) {
          // A quoted key (`'logger': true`) is the same key — `getText` would include the quotes (CR2-P46).
          const name = prop.name;
          const keyText = name !== undefined && (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) ? name.text : undefined;
          if ((ts.isPropertyAssignment(prop) || ts.isShorthandPropertyAssignment(prop)) && keyText === 'logger') hits++;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

const FILES = listSources(repoRoot).map((abs) => ({ rel: path.relative(repoRoot, abs), text: readFileSync(abs, 'utf8') }));

function hitsOf(count: (f: string, t: string) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const { rel, text } of FILES) {
    const n = count(rel, text);
    if (n > 0) m.set(rel, n);
  }
  return m;
}

describe('fence 1 — `pino` is imported only by packages/logger/src (Story 14.7a, AC1)', () => {
  const hits = hitsOf(pinoImports);
  const ALLOWED_DIR = 'packages/logger/src/';

  it('the scan ran (positive control: it saw the logger package and many sources)', () => {
    expect(FILES.length).toBeGreaterThan(1000);
    expect([...hits.keys()].some((f) => f.startsWith(ALLOWED_DIR))).toBe(true); // ⛔ a stale allow-list: the logger DOES import pino
  });

  it('⛔ `pino` outside packages/logger/src', () => {
    expect([...hits.keys()].filter((f) => !f.startsWith(ALLOWED_DIR))).toEqual([]);
  });

  it.each([
    ["import pino from 'pino';", 1],
    ["import { pino } from 'pino';", 1],
    ["import type { Logger } from 'pino';", 1],
    ["export { pino } from 'pino';", 1],
    ["const p = await import('pino');", 1],
    ["const p = require('pino');", 1],
    ["import x from 'pino/file';", 1],
    ["type L = import('pino').Logger;", 1],
    ["import pino = require('pino');", 1],
    ["export * from 'pino';", 1],
    ["import { getLogger } from '@twt/logger';", 0],
    ["import x from 'pino-std-serializers';", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(pinoImports('apps/jobs/src/planted.ts', src)).toBe(n);
  });

  it('planted in a .tsx file ⇒ caught by the AST', () => {
    expect(pinoImports('apps/public/src/x.tsx', "import pino from 'pino';\nexport const L = () => null;")).toBe(1);
  });

  it('planted in an .astro / .mjs file ⇒ caught by text', () => {
    expect(pinoImports('apps/public/src/pages/x.astro', "---\nimport pino from 'pino';\n---")).toBe(1);
    expect(pinoImports('apps/public/src/x.mjs', "const p = await import('pino');")).toBe(1);
  });
});

describe('fence 2 — `new PgBoss(` only in packages/queue/src (Story 14.7a, AC5)', () => {
  const hits = hitsOf(pgBossConstructions);
  const ALLOWED: Record<string, number> = { 'packages/queue/src/index.ts': 1 };

  it('⛔ a PgBoss constructed outside packages/queue/src (every handler must be bound to a log context)', () => {
    expect(Object.fromEntries([...hits].filter(([f]) => !f.startsWith('packages/queue/src/')))).toEqual({});
  });

  it('⛔ a stale allow-list: createQueueClient still constructs exactly one', () => {
    expect(Object.fromEntries([...hits].filter(([f]) => f.startsWith('packages/queue/src/')))).toEqual(ALLOWED);
  });

  it.each([
    ['const b = new PgBoss({ connectionString });', 1],
    ['const b = new pgBoss.PgBoss(url);', 1],
    ["import { PgBoss as Boss } from 'pg-boss';\nconst b = new Boss(url);", 1],
    ["import Boss from 'pg-boss';\nconst b = new Boss(url);", 1],
    ["import { PgBoss } from 'pg-boss';\nconst C = PgBoss;\nconst b = new C(url);", 1],
    ["import * as pgb from 'pg-boss';\nconst b = new pgb.default(url);", 1],
    ["import { PgBoss as Boss } from 'pg-boss';\ntype T = Boss;\nconst b = createQueueClient(url);", 0],
    ["class Boss {}\nconst b = new Boss();", 0],
    ['const b = createQueueClient(url);', 0],
    ["const name = 'new PgBoss(';", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(pgBossConstructions('apps/jobs/src/planted.ts', src)).toBe(n);
  });
});

describe('fence 3 — no Fastify({ logger }) in apps/*/src (Story 14.7a, AC1 — code review CR1-P24)', () => {
  const hits = hitsOf(fastifyOwnLoggers);

  it('⛔ a Fastify built with its own logger option (it would build its OWN pino: no censor, no severity, no bound request id)', () => {
    expect([...hits.keys()]).toEqual([]);
  });

  it('positive control: the API server passes `loggerInstance` (the fence knows that file and finds nothing in it)', () => {
    expect(FILES.some((f) => f.rel === 'apps/api/src/server.ts' && /\bFastify\(/.test(f.text))).toBe(true);
  });

  it.each([
    ["import Fastify from 'fastify';\nconst app = Fastify({ logger: true });", 1],
    ["import Fastify from 'fastify';\nconst app = Fastify({ logger: { level: 'info' } });", 1],
    ["import F from 'fastify';\nconst logger = x;\nconst app = F({ logger });", 1],
    ["import Fastify from 'fastify';\nconst app = Fastify({ loggerInstance: log });", 0],
    ["import Fastify from 'fastify';\nconst app = Fastify({ trustProxy: true });", 0],
    ["import Fastify from 'fastify';\nconst app = Fastify({ 'logger': true });", 1],
    ["const app = Other({ logger: true });", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(fastifyOwnLoggers('apps/api/src/planted.ts', src)).toBe(n);
  });
});

/** Every `<x>.trace|debug|info|warn|error|fatal({ …, message: … })` — a log call with a top-level `message` key. */
export function logCallsWithMessageKey(fileName: string, text: string): number {
  if (!/\.(ts|tsx|mts|cts)$/.test(fileName)) return 0;
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  let hits = 0;
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && /^(trace|debug|info|warn|error|fatal)$/.test(node.expression.name.text)) {
      const first = node.arguments[0];
      if (first !== undefined && ts.isObjectLiteralExpression(first)) {
        for (const prop of first.properties) {
          const name = prop.name;
          if (name !== undefined && (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) && name.text === 'message') hits++;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hits;
}

describe('fence 4 — no log call carries a top-level `message:` key (CR2-P42)', () => {
  it('⛔ a `message` field — the Ops Agent copies `msg` over `jsonPayload.message`, so the field would be lost in Cloud Logging (use `detail`)', () => {
    expect([...hitsOf(logCallsWithMessageKey).keys()]).toEqual([]);
  });

  it.each([
    ["getLogger().warn({ component: 'x', message: err.message }, 'm');", 1],
    ["log.error({ 'message': 1 }, 'm');", 1],
    ["getLogger().warn({ component: 'x', detail: err.message }, 'm');", 0],
    ["getLogger().warn('m', { message: 1 });", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(logCallsWithMessageKey('apps/api/src/planted.ts', src)).toBe(n);
  });
});
