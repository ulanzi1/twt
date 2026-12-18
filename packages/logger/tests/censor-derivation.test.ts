// AC7 — the redaction list cannot silently fall behind the schema (ADR-0050 contract 1.3; DL4 A).
//
// Every `piiColumn(…)('<column>')` call and every `text('<…_hash | …_blind_index>')` column in
// `packages/domain/src` is found with the TypeScript AST (⛔ a line regex — a column name can sit on a later line
// or the whole call can be spread over lines). Each column's STEM (`name_ciphertext` → `name`,
// `mobile_blind_index` → `mobile`) must be censored as a BARE key by the logger's matching rule, OR be listed in
// `CENSOR_DERIVATION_EXCEPTIONS`. A `stored-form-only` exception must still be censored in its stored form.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { CENSOR_DERIVATION_EXCEPTIONS, captureLogger, isCensoredKey } from '../src/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DOMAIN_SRC = path.resolve(here, '../../domain/src');

interface FoundColumn {
  readonly column: string;
  readonly file: string;
  readonly via: 'piiColumn' | 'text';
}

function listSourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', 'tests', 'test-utils'].includes(entry.name)) continue;
      listSourceFiles(p, out);
    } else if (p.endsWith('.ts') && !p.endsWith('.test.ts') && !p.endsWith('.spec.ts') && !p.endsWith('.d.ts')) {
      out.push(p);
    }
  }
  return out;
}

function isPiiColumnCallee(node: ts.Expression): boolean {
  if (ts.isIdentifier(node)) return node.text === 'piiColumn';
  if (ts.isPropertyAccessExpression(node)) return node.name.text === 'piiColumn';
  return false;
}

/** Returns the columns found, and every `piiColumn(` call whose column could not be read as a literal. */
function scan(): { columns: FoundColumn[]; unreadable: string[] } {
  const columns: FoundColumn[] = [];
  const unreadable: string[] = [];
  for (const file of listSourceFiles(DOMAIN_SRC)) {
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes('piiColumn') && !/_hash['"]|_blind_index['"]|['"]blind_index['"]/.test(text)) continue;
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const rel = path.relative(DOMAIN_SRC, file);
    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        // piiColumn(tier, class?) — the INNER call. Its parent must be the outer call carrying the column name.
        if (isPiiColumnCallee(node.expression) && rel !== path.join('encryption', 'column.ts')) {
          const outer = node.parent;
          const arg = ts.isCallExpression(outer) && outer.expression === node ? outer.arguments[0] : undefined;
          if (arg !== undefined && ts.isStringLiteralLike(arg)) {
            columns.push({ column: arg.text, file: rel, via: 'piiColumn' });
          } else {
            unreadable.push(`${rel}:${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
          }
        }
        if (ts.isIdentifier(node.expression) && node.expression.text === 'text') {
          const arg = node.arguments[0];
          if (arg !== undefined && ts.isStringLiteralLike(arg) && /(^|_)(hash|blind_index)$/.test(arg.text)) {
            columns.push({ column: arg.text, file: rel, via: 'text' });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return { columns, unreadable };
}

const STORED_SUFFIX = /_(ciphertext|blind_index|hash)$/;

export function stemOf(column: string): string {
  return column.replace(STORED_SUFFIX, '');
}

const EXCEPTION_BY_COLUMN = new Map(CENSOR_DERIVATION_EXCEPTIONS.map((e) => [e.column, e]));

/** The column names the derivation fails on — exported so the RED proofs can call it with a mutated list. */
export function uncoveredColumns(
  columns: readonly FoundColumn[],
  censored: (key: string) => boolean,
  exceptions: ReadonlyMap<string, unknown>,
): string[] {
  const missing = new Set<string>();
  for (const { column, file } of columns) {
    if (exceptions.has(column)) continue;
    if (!censored(stemOf(column))) missing.add(`${column} (${file})`);
  }
  return [...missing].sort();
}

describe('the censor list covers every PII / hash / blind-index column (AC7)', () => {
  const { columns, unreadable } = scan();

  it('finds the columns (positive control — the scan ran)', () => {
    // At 29d4fa50: 96 piiColumn calls with a literal column + 33 text hash / blind-index columns.
    expect(columns.filter((c) => c.via === 'piiColumn').length).toBeGreaterThanOrEqual(96);
    expect(columns.filter((c) => c.via === 'text').length).toBeGreaterThanOrEqual(30);
    // Layouts a line regex would miss are found: the column on a later line / the call spread over lines.
    const files = new Set(columns.map((c) => c.file));
    for (const f of ['nominee_determinations.ts', 'member_medical_disclosures.ts', 'member_moderation_actions.ts']) {
      expect([...files].some((x) => x.endsWith(f))).toBe(true);
    }
  });

  it('every piiColumn( call names its column as a literal (else the derivation cannot read it)', () => {
    expect(unreadable).toEqual([]);
  });

  it('every column stem is censored as a bare key, or is a listed exception', () => {
    expect(uncoveredColumns(columns, isCensoredKey, EXCEPTION_BY_COLUMN)).toEqual([]);
  });

  it('every exception names a column that exists (⛔ stale entries)', () => {
    const found = new Set(columns.map((c) => c.column));
    const stale = CENSOR_DERIVATION_EXCEPTIONS.filter((e) => !found.has(e.column)).map((e) => e.column);
    expect(stale).toEqual([]);
  });

  it('a stored-form-only exception IS censored in its stored forms', () => {
    const cap = captureLogger();
    for (const e of CENSOR_DERIVATION_EXCEPTIONS.filter((x) => x.kind === 'stored-form-only')) {
      const stem = stemOf(e.column);
      const camel = stem.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
      cap.logger.info({ [e.column]: `SENTINEL-${e.column}`, [`${camel}Hash`]: 'SENTINEL-h', [`${camel}Ciphertext`]: 'SENTINEL-c' });
    }
    expect(cap.text()).not.toContain('SENTINEL-');
  });

  it('RED proof: deleting one censor entry or one exception entry fails the derivation', () => {
    // A censor list without `mobile` …
    const withoutMobile = (key: string) => key.toLowerCase().replace(/[_-]/g, '') !== 'mobile' && isCensoredKey(key);
    expect(uncoveredColumns(columns, withoutMobile, EXCEPTION_BY_COLUMN).some((c) => c.startsWith('mobile_'))).toBe(true);
    // … and an exception list without `audit_hash`.
    const withoutAudit = new Map([...EXCEPTION_BY_COLUMN].filter(([column]) => column !== 'audit_hash'));
    expect(uncoveredColumns(columns, isCensoredKey, withoutAudit).some((c) => c.startsWith('audit_hash'))).toBe(true);
  });

  it('aadhaar_masked_id (tier 3) is covered by an explicit censor entry', () => {
    expect(columns.some((c) => c.column === 'aadhaar_masked_id')).toBe(true);
    expect(isCensoredKey('aadhaar_masked_id')).toBe(true);
  });
});
