// Story 11b.23 (AC 6) — a source fence: a nominee-bank ciphertext is only ever decrypted by the helper that uses its writer's class.
//
// Every value in `claim_nominee_bank_accounts` is written under the class `claim_nominee_bank`, and a reader that uses another class
// fails on every real value. Two lists did that (`decryptKycField`) and showed no nominee name, quietly, for three months.
//
// The rule: in the three source roots below, a call to a decrypt helper whose FIRST argument ends in one of the table's ciphertext
// property names must be `decryptNomineeBankField` or `decryptNomineeBankFieldSoft`. The names come from the schema, and the match is
// on the END of the name, ignoring case, so an alias (`nomineeAccountHolderNameCiphertext`) and a new column are covered with no list
// to keep.
//
// ⚠ ITS LIMIT: it reads text. A value passed through a plainly named variable or parameter escapes it (the public single-drive page's
// own `soft(...)` helper already works that way), and so does a direct `decryptTier1(parseEnvelope(x), ...)`. The real proof that the
// name reads back is the live-database test, `tests/integration/contributions/nominee-name-on-drive-lists.spec.ts`.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { stripComments } from './_strip-comments.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const SOURCE_ROOTS = ['apps/api/src', 'apps/jobs/src', 'packages/domain/src'] as const;
const ALLOWED = new Set(['decryptNomineeBankField', 'decryptNomineeBankFieldSoft']);

/** The table's property names whose column is annotated `piiColumn(…, 'claim_nominee_bank')`. */
const CIPHERTEXT_PROPERTIES = Object.entries(schema.claimNomineeBankAccounts)
  .filter(
    ([, col]) =>
      (col as { config?: { fieldConfig?: { fieldClass?: string } } } | undefined)?.config?.fieldConfig?.fieldClass ===
      'claim_nominee_bank',
  )
  .map(([key]) => key);

interface Call {
  readonly helper: string;
  readonly argument: string;
}

/**
 * Every `decrypt…(` call in `source` whose first argument ends in one of the table's ciphertext names. The first argument may start on
 * the next line (both broken calls did), be reached through an object (`row.`, `r?.`), and carry a trailing `!` or `as string`.
 */
function nomineeBankDecrypts(source: string): Call[] {
  const call = new RegExp(
    String.raw`\b(decrypt\w*)\s*\(\s*((?:\w+\s*[!?]?\.\s*)*\w*(?:${CIPHERTEXT_PROPERTIES.join('|')}))\s*!?\s*(?:as\s+\w+\s*)?[,)]`,
    'gi',
  );
  return [...stripComments(source).matchAll(call)].map((m) => ({ helper: m[1] as string, argument: m[2] as string }));
}

const violations = (source: string): Call[] => nomineeBankDecrypts(source).filter((c) => !ALLOWED.has(c.helper));

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

const scanned = SOURCE_ROOTS.flatMap((root) =>
  walk(join(ROOT, root)).map((file) => ({ root, file: relative(ROOT, file), source: readFileSync(file, 'utf8') })),
);

describe('Story 11b.23 — nominee-bank values are read with the class they were written with', () => {
  it('the property names come from the schema, and the holder name is one of them', () => {
    expect(CIPHERTEXT_PROPERTIES).toEqual(
      expect.arrayContaining(['accountHolderNameCiphertext', 'accountNumberCiphertext', 'ifscCiphertext', 'vpaCiphertext']),
    );
    expect(CIPHERTEXT_PROPERTIES).not.toContain('bankName');
  });

  it('no file in the three source roots passes one to another decrypt helper', () => {
    const found = scanned.flatMap(({ file, source }) => violations(source).map((v) => `${file}: ${v.helper}(${v.argument})`));
    expect(found).toEqual([]);
  });

  it('control — the scan is not empty: every root has files, and the known correct calls are seen', () => {
    for (const root of SOURCE_ROOTS) expect(scanned.some((s) => s.root === root), root).toBe(true);
    const filesWithCalls = scanned.filter((s) => nomineeBankDecrypts(s.source).length > 0).map((s) => s.file);
    expect(filesWithCalls).toEqual(
      expect.arrayContaining([
        'apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts',
        'apps/api/src/modules/member-pool/handlers.ts',
        'apps/api/src/modules/payment/handlers.ts',
        'apps/api/src/modules/public-pages/handlers.ts',
      ]),
    );
  });

  it.each([
    [
      'the public list as it was, split over lines',
      'const d = await encryption.decryptKycField(\n  row.nomineeAccountHolderNameCiphertext,\n  pariwarId,\n);',
    ],
    ["the members' list as it was", 'decrypted = await decryptKycField(\n  row.nomineeAccountHolderNameCiphertext,\n  pariwarId,\n);'],
    ['a bare variable', 'decryptKycField(vpaCiphertext, pariwarId, enc)'],
    ['a non-null mark', 'decryptMobile(row.ifscCiphertext!, pariwarId, enc)'],
    ['a cast', 'decryptNomineeField(\n  row.nameDifferenceNoteCiphertext as string,\n  p,\n)'],
    ['an optional chain', 'decryptKycField(rows[0]?.x ?? 1); decryptKycField(row?.accountNumberCiphertext, p, enc)'],
  ])('control — a planted violation is caught: %s', (_label, planted) => {
    expect(violations(planted)).toHaveLength(1);
  });

  it.each([
    ['the right helper', 'decryptNomineeBankField(row.nomineeAccountHolderNameCiphertext, pariwarId, enc)'],
    ['the right helper, fail-soft', 'decryptNomineeBankFieldSoft(\n  account.ifscCiphertext,\n  p,\n)'],
    ["the deceased member's own name", 'decryptKycField(row.deceasedNameCiphertext, pariwarId, enc)'],
    ['a comment', '// decryptKycField(row.nomineeAccountHolderNameCiphertext, …) was the defect'],
  ])('control — allowed code is not flagged: %s', (_label, allowed) => {
    expect(violations(allowed)).toEqual([]);
  });
});
