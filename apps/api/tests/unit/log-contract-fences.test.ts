// Story 14.7a (AC1 / AC5; DL1 / DL3 / DL6 A) — two static fences for the observability log contract (ADR-0050 contract 1).
//
//   (1) `pino` is imported ONLY by `packages/logger/src` — every server process logs through `@twt/logger` (one configuration: the
//       censor, the err serializer, `severity`, the bound request / job context). A second `pino(...)` would write lines with none of
//       that. A FENCE, ⛔ an ESLint rule: flat-config rule options do not merge, so a `pino` path in `no-restricted-imports` would force
//       re-declaring the `pg` ban wherever it is exempted (TR17 — the parked Story 3.3a problem).
//   (2) `new PgBoss(` appears ONLY in `packages/queue/src` — `createQueueClient` binds every `work` handler to a log context
//       (`bindWorkLogContext`); an instance built elsewhere would run its handlers with no `queue` / `jobId` on their lines.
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
          if (statSync(full).isDirectory()) walk(full);
          else if (/\.(ts|tsx|mts|cts|js|mjs|cjs|astro)$/.test(name)) out.push(full);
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

/** Every `new PgBoss(…)` / `new x.PgBoss(…)` in one source. */
export function pgBossConstructions(fileName: string, text: string): number {
  if (!/\.(ts|tsx|mts|cts)$/.test(fileName)) return (text.match(/\bnew\s+(?:[\w$]+\.)?PgBoss\s*\(/g) ?? []).length;
  const sf = ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, true);
  let hits = 0;
  const visit = (node: ts.Node): void => {
    if (ts.isNewExpression(node)) {
      const e = node.expression;
      if ((ts.isIdentifier(e) && e.text === 'PgBoss') || (ts.isPropertyAccessExpression(e) && e.name.text === 'PgBoss')) hits++;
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
    ["import { getLogger } from '@twt/logger';", 0],
    ["import x from 'pino-std-serializers';", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(pinoImports('apps/jobs/src/planted.ts', src)).toBe(n);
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
    ['const b = createQueueClient(url);', 0],
    ["const name = 'new PgBoss(';", 0],
  ])('planted %s ⇒ %i hit', (src, n) => {
    expect(pgBossConstructions('apps/jobs/src/planted.ts', src)).toBe(n);
  });
});
