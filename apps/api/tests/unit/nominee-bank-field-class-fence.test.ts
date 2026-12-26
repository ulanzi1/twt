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
// It reads the parsed code, not the text (code review 11b.23-CR-P1; the first version was a regex): a comment or a quoted example is
// not a call, and `accounts[0]!.xCiphertext` and `row['xCiphertext']` are read like `row.xCiphertext`.
//
// ⚠ ITS LIMIT: it reads the NAME of the first argument. A value passed through a plainly named variable or parameter escapes it (the
// public single-drive page's own `soft(...)` helper already works that way), and so do a computed key (`row[key]`) and an argument that
// is itself an expression (`x ?? y`, or a call, as in a direct `decryptTier1(parseEnvelope(x), ...)`). The real proof that the name reads
// back is the live-database test, `tests/integration/contributions/nominee-name-on-drive-lists.spec.ts`.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { schema } from '@twt/domain';
import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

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
  /** The first argument as written. */
  readonly argument: string;
  /** The last name in the first argument: `accountHolderNameCiphertext` for `accounts[0]!.accountHolderNameCiphertext`. */
  readonly property: string;
}

/** `x` out of `(x)`, `x!`, `x as T`, `<T>x` and `x satisfies T`. */
function unwrap(e: ts.Expression): ts.Expression {
  return ts.isParenthesizedExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isTypeAssertionExpression(e) ||
    ts.isSatisfiesExpression(e)
    ? unwrap(e.expression)
    : e;
}

/** The last name of `x`, `a.x`, `a?.x`, `a[0]!.x` or `a['x']`, seen through `!`, a cast and brackets; `null` for anything else. */
function lastName(expression: ts.Expression): string | null {
  const e = unwrap(expression);
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  if (ts.isElementAccessExpression(e) && ts.isStringLiteralLike(e.argumentExpression)) return e.argumentExpression.text;
  return null;
}

const NAMES_A_CIPHERTEXT = new RegExp(`(?:${CIPHERTEXT_PROPERTIES.join('|')})$`, 'i');
const MAY_HOLD_ONE = new RegExp(CIPHERTEXT_PROPERTIES.join('|'), 'i');

/** Every call of a `decrypt…` helper in `source` whose first argument's last name ends in one of the table's ciphertext names. */
function nomineeBankDecrypts(source: string): Call[] {
  if (!MAY_HOLD_ONE.test(source)) return []; // nothing to find — skip the parse
  const file = ts.createSourceFile('scanned.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const calls: Call[] = [];
  const visit = (node: ts.Node): void => {
    const first = ts.isCallExpression(node) ? node.arguments[0] : undefined;
    if (ts.isCallExpression(node) && first !== undefined) {
      const helper = lastName(node.expression);
      const property = lastName(first);
      if (helper !== null && /^decrypt/i.test(helper) && property !== null && NAMES_A_CIPHERTEXT.test(property)) {
        calls.push({ helper, argument: first.getText(file), property });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return calls;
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

  // The check above asks only for SOME call per file, and the members' file also has single-drive calls, which alone would satisfy it.
  it.each([
    ['the public list', 'apps/api/src/modules/public-pages/handlers.ts'],
    ["the members' list", 'apps/api/src/modules/member-pool/handlers.ts'],
  ])("control — %s: its own holder-name call is seen, with the writer's helper", (_label, file) => {
    const source = scanned.find((s) => s.file === file)?.source ?? '';
    // `nomineeAccountHolderNameCiphertext` is the alias only the two LIST reads give the column.
    const calls = nomineeBankDecrypts(source).filter((c) => c.property === 'nomineeAccountHolderNameCiphertext');
    expect(calls.map((c) => c.helper)).toEqual(['decryptNomineeBankField']);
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
    ['an indexed account', 'decryptKycField(accounts[0]!.accountHolderNameCiphertext, p, enc)'],
    ['a literal property key', "decryptKycField(row['accountHolderNameCiphertext'], p, enc)"],
    ['a call inside a template literal', 'log(`${decryptKycField(row.vpaCiphertext, p, enc)}`)'],
  ])('control — a planted violation is caught: %s', (_label, planted) => {
    expect(violations(planted)).toHaveLength(1);
  });

  it.each([
    ['the right helper', 'decryptNomineeBankField(row.nomineeAccountHolderNameCiphertext, pariwarId, enc)'],
    ['the right helper, fail-soft', 'decryptNomineeBankFieldSoft(\n  account.ifscCiphertext,\n  p,\n)'],
    ["the deceased member's own name", 'decryptKycField(row.deceasedNameCiphertext, pariwarId, enc)'],
    ['a comment', '// decryptKycField(row.nomineeAccountHolderNameCiphertext, …) was the defect'],
    ['a quoted example', "const hint = 'decryptKycField(row.accountHolderNameCiphertext, p, enc)';"],
    ['an example in a template literal', 'const hint = `decryptKycField(row.accountHolderNameCiphertext, p, enc)`;'],
  ])('control — allowed code is not flagged: %s', (_label, allowed) => {
    expect(violations(allowed)).toEqual([]);
  });

  it('control — a quoted example is not counted as a known correct call either', () => {
    expect(nomineeBankDecrypts("const hint = 'decryptNomineeBankField(row.ifscCiphertext, p, enc)';")).toEqual([]);
  });
});
