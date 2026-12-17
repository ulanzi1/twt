// Story 14.6 (Task 5.1; AC7, DL5 (A), F13) — the FR-100 back-prove is DARK: ⛔ route, contract, OpenAPI entry, admin read or member surface.
// No tool stops a dead export (no knip; the FR-100 non-add scan matches payout destinations only), so this fence does. A TypeScript-AST
// scan (comments are not nodes — a comment quoting a name is ⛔ a hit, [[project_source_pin_first_occurrence_comment_trap]]) of every
// `apps/*/src`, `packages/*/src` and `apps/mobile/{src,app,components,lib,modules}` file (mobile has no `src/` today; `.ts` `.tsx`;
// dot-directories included; `node_modules` skipped; a symlink skipped) for an IDENTIFIER or a STRING naming the functions (`wasVyawasthaShulkPaidOn`,
// `digestBackProof`, `deriveBackProof`), the result's fields in BOTH spellings (`proofDigest` / `proof_digest`, `inPaidYear` / `in_paid_year`,
// `receiptRefs` / `receipt_refs`), the types (`BackProveResult`, `BackProveProved`, `BackProveRefusal`, `BackProveBody`, `BackProof`,
// `BackProveReason`, `BackProveRefusalReason`), the constants (`BACK_PROVE_*`) or the module `vyawastha-shulk-back-prove`, and of
// `openapi/v1.yaml` for the same names — ⛔ with NO comment stripping (a `#` line inside a `description: |` block scalar is CONTENT, and the
// document has no `#` line at all; fail closed: ANY mention of the primitive in the OpenAPI document is a hit). The allow-list is the module itself
// and the domain member barrel; a stale entry fails. Zero hits outside it at the pin (2026-12-17). A consumer (the accident-assistance
// design, `14.6-D-1`) edits THIS list on purpose — that edit is the moment the primitive stops being dark. Code review 14.6 (CR1): the mobile
// roots, the snake_case spellings, the types / constants and the camelCase result fields were added — `apps/mobile` cannot import `@twt/domain`
// (no dependency), so for it the hazard is a WIRE FIELD, not an import.

import { lstatSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

const NAMES = new Set([
  'wasVyawasthaShulkPaidOn', 'digestBackProof', 'deriveBackProof',
  'proofDigest', 'inPaidYear', 'receiptRefs', // the result's fields, camelCase …
  'proof_digest', 'in_paid_year', 'receipt_refs', // … and the wire spelling
  'BackProveResult', 'BackProveProved', 'BackProveRefusal', 'BackProveBody', 'BackProof', 'BackProveReason', 'BackProveRefusalReason',
  'BACK_PROVE_RULE_VERSION', 'BACK_PROVE_SETTLE_MARGIN_HOURS', 'BACK_PROVE_PAYMENT_INSTANT_BASIS',
]);
const MODULE = /vyawastha-shulk-back-prove/;
const ANY_NAME = new RegExp(`\\b(${[...NAMES].join('|')})\\b|${MODULE.source}`);

/** The only files that may name the primitive. */
const ALLOWED = new Set([
  'packages/domain/src/member/vyawastha-shulk-back-prove.ts', // the module
  'packages/domain/src/member/index.ts', // the member barrel's `export *`
]);

function listSources(root: string): string[] {
  const out: string[] = [];
  for (const top of ['apps', 'packages']) {
    const base = path.join(root, top);
    for (const pkg of readdirSync(base)) {
      // `apps/mobile` has no `src/` — its code is `app/`, `components/`, `lib/` and the native `modules/` (CR1); a future `src/` is walked too.
      const subdirs = top === 'apps' && pkg === 'mobile' ? ['src', 'app', 'components', 'lib', 'modules'] : ['src'];
      for (const sub of subdirs) {
        const src = path.join(base, pkg, sub);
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
  }
  return out.sort();
}

/** Does ONE source text name the primitive — an identifier, or a string / template literal (an import specifier included)? */
function namesBackProve(rel: string, text: string, tsx: boolean): boolean {
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let hit = false;
  const visit = (n: ts.Node): void => {
    if (hit) return;
    if ((ts.isIdentifier(n) || ts.isPrivateIdentifier(n)) && NAMES.has(n.text)) hit = true;
    else if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && (MODULE.test(n.text) || ANY_NAME.test(n.text))) hit = true;
    else if (ts.isTemplateExpression(n) && ANY_NAME.test(n.getText())) hit = true;
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return hit;
}

/**
 * The OpenAPI document, ⛔ with NO comment stripping (CR1): a `#` line inside a `description: |` block scalar is content, a trailing ` #…` strip
 * hides the tail of `description: see #12 proofDigest`, and the document has no `#` line today — so the strip bought nothing and cost a
 * false negative. ANY mention of the primitive anywhere in it, a YAML comment included, is a hit (fail closed).
 */
function openapiNamesBackProve(text: string): boolean {
  return text.split('\n').some((line) => ANY_NAME.test(line));
}

describe('Story 14.6 — the back-prove is DARK (AC7)', () => {
  const hits = listSources(repoRoot)
    .filter((f) => namesBackProve(f, readFileSync(f, 'utf8'), f.endsWith('.tsx')))
    .map((f) => path.relative(repoRoot, f).split(path.sep).join('/'));

  it('⛔ a file outside the module and the member barrel names it (apps/*/src, packages/*/src — contracts included)', () => {
    expect(hits.filter((h) => !ALLOWED.has(h))).toEqual([]);
  });

  it('every allow-list entry still names it (a stale entry fails) — and the barrel EXPORTS it', () => {
    expect(hits.filter((h) => ALLOWED.has(h)).sort()).toEqual([...ALLOWED].sort());
    const barrel = readFileSync(path.join(repoRoot, 'packages/domain/src/member/index.ts'), 'utf8');
    expect(barrel).toMatch(/^export \* from '\.\/vyawastha-shulk-back-prove\.js';$/m);
  });

  it('⛔ openapi/v1.yaml names it', () => {
    expect(openapiNamesBackProve(readFileSync(path.join(repoRoot, 'openapi/v1.yaml'), 'utf8'))).toBe(false);
  });

  it('the scan covers apps/mobile (no src/ — ⛔ a blind spot, CR1): app, components, lib AND the native modules', () => {
    const rel = listSources(repoRoot).map((f) => path.relative(repoRoot, f).split(path.sep).join('/'));
    for (const root of ['app', 'components', 'lib', 'modules']) {
      expect(rel.some((f) => f.startsWith(`apps/mobile/${root}/`)), `apps/mobile/${root}/`).toBe(true);
    }
  });

  it('the scan covers packages/contracts (⛔ a blind spot)', () => {
    expect(listSources(repoRoot).some((f) => f.includes(`${path.sep}packages${path.sep}contracts${path.sep}src${path.sep}`))).toBe(true);
  });
});

describe('Story 14.6 — the dark fence’s detector (positive and negative controls)', () => {
  const F = 'apps/x/src/f.ts';
  it.each([
    ['a call', "import { member } from '@twt/domain';\nexport const f = (db: any) => member.wasVyawasthaShulkPaidOn(db, 'p', 'm', new Date(0));"],
    ['a named import', "import { wasVyawasthaShulkPaidOn } from '@twt/domain';\nvoid wasVyawasthaShulkPaidOn;"],
    ['a deep import of the module', "import * as bp from '@twt/domain/src/member/vyawastha-shulk-back-prove.js';\nvoid bp;"],
    ['a wire field', 'export const body = (r: any) => ({ digest: r.proofDigest });'],
    ['a string key', "export const k = (r: any) => r['proofDigest'];"],
    ['a snake_case wire field', 'export const body = (r: any) => ({ digest: r.proof_digest });'],
    ['a snake_case schema key', "export const s = { in_paid_year: { type: 'boolean' } };"],
    ['a receipt_refs property', 'export const t = { receipt_refs: [] as string[] };'],
    ['a camelCase result field', 'export const t = (r: any) => r.inPaidYear;'],
    ['a camelCase receiptRefs field', 'export const t = (r: any) => r.receiptRefs;'],
    ['a type import', "import type { BackProveResult } from '@twt/domain';\nexport type T = BackProveResult;"],
    ['a constant', "import { BACK_PROVE_RULE_VERSION } from '@twt/domain';\nvoid BACK_PROVE_RULE_VERSION;"],
  ])('%s is a hit', (_n, src) => {
    expect(namesBackProve(F, src, false)).toBe(true);
  });
  it('a COMMENT naming it is not a hit; neither is an unrelated name', () => {
    expect(namesBackProve(F, '// wasVyawasthaShulkPaidOn is dark (Story 14.6)\n/* proofDigest */\nexport const x = 1;', false)).toBe(false);
    expect(namesBackProve(F, 'export const getMembershipYear = 1;', false)).toBe(false);
  });
  it('openapi: a path or schema naming it is a hit — and so is a YAML comment, and a `#` line inside a block scalar (fail closed)', () => {
    expect(openapiNamesBackProve('paths:\n  /api/v1/back-prove:\n    get:\n      operationId: wasVyawasthaShulkPaidOn\n')).toBe(true);
    expect(openapiNamesBackProve('components:\n  schemas:\n    X:\n      properties:\n        proofDigest: { type: string }\n')).toBe(true);
    expect(openapiNamesBackProve('# Story 14.6: wasVyawasthaShulkPaidOn stays dark\npaths: {}\n')).toBe(true); // a comment is a hit: nothing in the document mentions it
    expect(openapiNamesBackProve('paths: {} # see proofDigest\n')).toBe(true);
    expect(openapiNamesBackProve('    description: |\n      # proofDigest returns …\n')).toBe(true); // block-scalar content, ⛔ a comment
    expect(openapiNamesBackProve('paths: {}\ncomponents: {}\n')).toBe(false);
    expect(openapiNamesBackProve('components:\n  schemas:\n    X:\n      properties:\n        proof_digest: { type: string }\n')).toBe(true);
    // CR1: a `#` inside a description is not a comment — the old trailing strip hid this hit.
    expect(openapiNamesBackProve('    description: see #12 proofDigest\n')).toBe(true);
  });
});
