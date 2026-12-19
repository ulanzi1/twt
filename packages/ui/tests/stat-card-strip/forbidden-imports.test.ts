// AC6 — THE FORBIDDEN-IMPORT SCAN for `stat-card-strip/`, over PARSED IMPORT SPECIFIERS (Story 11b.7).
//
// Copied from `tests/contribution-list/forbidden-imports.test.ts`, keeping both its teeth: a
// `moduleFiles.length` floor (the scan is not vacuous) and *"imports ONLY relative intra-module paths"*.
// ⭐ The import scan is what closes the `@twt/tokens` devDependency hole that
// `package-boundary.test.ts` (a `dependencies`-shape assertion) is blind to by construction.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const MODULE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/stat-card-strip',
);

// Comments stripped — doc-blocks may NAME what they forbid.
const stripComments = (src: string): string =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

// ⭐ readdirSync, ⛔ never a hardcoded file list — a fifth module file is covered automatically.
const moduleFiles = readdirSync(MODULE_DIR).filter((f) => f.endsWith('.ts'));

interface ParsedImport {
  readonly file: string;
  readonly specifier: string;
}

// Matches dynamic `import('…')`, bare `import '…'`, and `import … from` / `export … from` (barrel
// re-exports). ⚠ The `from` forms are anchored to a STATEMENT START and cannot cross a `;` or a quote:
// an unanchored lazy `[\s\S]*?` starting at any `export` ran to the next `from '…'` and swallowed a
// dynamic or bare import in between (`export const A = 1; await import('react'); export * from './x'`).
const IMPORT_RE =
  /import\(\s*['"]([^'"]+)['"]\s*\)|(?:^|[;{}\n])\s*import\s*['"]([^'"]+)['"]|(?:^|[;{}\n])\s*(?:import|export)\s+(?:type\s+)?[^;'"]*?\bfrom\s*['"]([^'"]+)['"]/g;

function parseSource(file: string, raw: string): ParsedImport[] {
  const src = stripComments(raw);
  const found: ParsedImport[] = [];
  const re = new RegExp(IMPORT_RE.source, 'g');
  let m: RegExpExecArray | null = re.exec(src);
  while (m !== null) {
    found.push({ file, specifier: m[1] ?? m[2] ?? m[3] ?? '' });
    m = re.exec(src);
  }
  return found;
}

const parseImports = (file: string): ParsedImport[] =>
  parseSource(file, readFileSync(path.join(MODULE_DIR, file), 'utf8'));

const imports = moduleFiles.flatMap(parseImports);

const FORBIDDEN_PACKAGES = [
  '@twt/domain',
  '@twt/i18n',
  'react',
  'react-native',
  'astro',
  '@twt/tokens',
] as const;

describe('AC6 — the stat-card-strip module imports nothing it is forbidden to import', () => {
  it('the parse found imports (the scan is not vacuous)', () => {
    expect(moduleFiles.length).toBeGreaterThanOrEqual(4);
    expect(imports.length).toBeGreaterThan(0);
    expect(imports.some((i) => i.specifier.startsWith('./'))).toBe(true);
  });

  it('the parser is not blinded by an `export` statement before a dynamic or bare import', () => {
    const hostile = [
      "import { a } from './a.js';",
      'export const A = 1;',
      "const r = await import('react');",
      "import '@twt/domain';",
      "export type { B } from './b.js';",
      "export * from './x.js';",
    ].join('\n');
    expect(parseSource('hostile.ts', hostile).map((i) => i.specifier)).toEqual([
      './a.js',
      'react',
      '@twt/domain',
      './b.js',
      './x.js',
    ]);
  });

  it("the parse sees `index.ts`'s `export { … } from` re-exports too", () => {
    expect(imports.some((i) => i.file === 'index.ts')).toBe(true);
  });

  for (const pkg of FORBIDDEN_PACKAGES) {
    it(`⛔ no import resolves to '${pkg}'`, () => {
      const offenders = imports.filter(
        (i) => i.specifier === pkg || i.specifier.startsWith(`${pkg}/`),
      );
      expect(offenders.map((o) => `${o.file} → ${o.specifier}`)).toEqual([]);
    });
  }

  it('⛔ the module imports ONLY relative intra-module paths — it has no external dependency at all', () => {
    const external = imports.filter((i) => !i.specifier.startsWith('.'));
    expect(
      external.map((e) => `${e.file} → ${e.specifier}`),
      'a headless presenter needs nothing outside itself; a new external import is a governance question',
    ).toEqual([]);
  });

  it('the module is GENERIC — it names no consuming surface (raw text, comments included)', () => {
    for (const file of moduleFiles) {
      const raw = readFileSync(path.join(MODULE_DIR, file), 'utf8');
      expect(/sahyog/i.test(raw), `${file} names a consuming surface`).toBe(false);
    }
  });
});
