// Story 11b.24 (AC 11) — a source fence: a handler that writes its audit line with `withCompensatingAudit` never makes up an audit id.
//
// `withCompensatingAudit` writes the line and hands ITS id to `mutate`. Two handlers ignored that, stored a `randomUUID()` in the row's
// `audit_id`, and every row pointed at a line that does not exist. The column has no foreign key and the domain only checks that the
// id is not null, so nothing failed.
//
// The rule, for each file under `apps/api/src/modules` that calls `withCompensatingAudit`: a value made by `randomUUID()` may not go
// into a variable, a property or an assignment whose name ends in `auditId` / `audit_id`. Any other `randomUUID()` is fine.
// It reads the parsed code, not the text: a comment or a quoted example is not a call, `crypto.randomUUID()` and
// `import { randomUUID as mint }` are both seen, and so is an id that reaches the property through a plainly named variable.
//
// ⚠ ITS LIMITS. It judges one file at a time, and only names: an id made in another file, returned from a helper function, or passed as
// a positional argument (`write(tx, randomUUID())`) is not seen. The real proof is the live-database tests that compare the stored id
// with the audit line's own (`nominee-bank-masking/admin.spec.ts`, `directory-publication/admin.spec.ts`, `drive-target/admin.spec.ts`).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const MODULES = join(ROOT, 'apps/api/src/modules');
const AUDIT_ID = /audit_?id$/i;

/** The name of `x`, `a.x` or `a['x']`, as called or assigned to. */
function nameOf(node: ts.Node): string | null {
  if (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) return node.text;
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) return node.argumentExpression.text;
  if (ts.isComputedPropertyName(node)) return nameOf(node.expression);
  return null;
}

interface Scan {
  readonly callsCompensatingAudit: boolean;
  /** Every audit id made with `randomUUID()`, as written. */
  readonly minted: string[];
}

function scan(source: string): Scan {
  const file = ts.createSourceFile('scanned.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const all: ts.Node[] = [];
  const collect = (n: ts.Node): void => {
    all.push(n);
    ts.forEachChild(n, collect);
  };
  collect(file);

  const mintNames = new Set(['randomUUID']);
  for (const n of all) {
    if (ts.isImportSpecifier(n) && n.propertyName?.text === 'randomUUID') mintNames.add(n.name.text);
  }
  const holders = new Set<string>(); // plainly named variables that hold a made-up id
  const isMinted = (e: ts.Node): boolean => {
    if (ts.isCallExpression(e)) {
      const callee = nameOf(e.expression);
      // `randomUUID()`, or a brand / cast helper around one: `ids.auditId(randomUUID())`.
      return (callee !== null && mintNames.has(callee)) || (e.arguments.length === 1 && isMinted(e.arguments[0]!));
    }
    if (ts.isIdentifier(e)) return holders.has(e.text);
    if (ts.isConditionalExpression(e)) return isMinted(e.whenTrue) || isMinted(e.whenFalse);
    if (ts.isBinaryExpression(e)) return isMinted(e.left) || isMinted(e.right);
    if (
      ts.isParenthesizedExpression(e) ||
      ts.isAsExpression(e) ||
      ts.isNonNullExpression(e) ||
      ts.isSatisfiesExpression(e) ||
      ts.isTypeAssertionExpression(e)
    ) {
      return isMinted(e.expression);
    }
    return false;
  };

  /** Every `name ← value` in the file. */
  const flows: { node: ts.Node; name: string; value: ts.Node }[] = [];
  for (const n of all) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
      flows.push({ node: n, name: n.name.text, value: n.initializer });
    } else if (ts.isPropertyAssignment(n)) {
      const name = nameOf(n.name);
      if (name !== null) flows.push({ node: n, name, value: n.initializer });
    } else if (ts.isShorthandPropertyAssignment(n)) {
      flows.push({ node: n, name: n.name.text, value: n.name });
    } else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const name = nameOf(n.left);
      if (name !== null) flows.push({ node: n, name, value: n.right });
    }
  }
  // A made-up id may pass through several variables: repeat until nothing new is found. Only a VARIABLE carries it on by name.
  for (let before = -1; before !== holders.size; ) {
    before = holders.size;
    for (const f of flows) {
      const variable = ts.isVariableDeclaration(f.node) || (ts.isBinaryExpression(f.node) && ts.isIdentifier(f.node.left));
      if (variable && !AUDIT_ID.test(f.name) && isMinted(f.value)) holders.add(f.name);
    }
  }
  return {
    callsCompensatingAudit: all.some((n) => ts.isCallExpression(n) && nameOf(n.expression) === 'withCompensatingAudit'),
    minted: flows.filter((f) => AUDIT_ID.test(f.name) && isMinted(f.value)).map((f) => f.node.getText(file)),
  };
}

const violations = (source: string): string[] => {
  if (!source.includes('withCompensatingAudit')) return []; // skip the parse
  const s = scan(source);
  return s.callsCompensatingAudit ? s.minted : [];
};

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') ? [p] : [];
  });
}

const files = walk(MODULES).map((f) => ({ file: relative(ROOT, f), source: readFileSync(f, 'utf8') }));

describe('Story 11b.24 — a stored audit id is the id of a real audit line', () => {
  it('no module that writes a compensated audit line makes up an audit id', () => {
    expect(files.flatMap(({ file, source }) => violations(source).map((v) => `${file}: ${v}`))).toEqual([]);
  });

  it('control — the scan reaches the files it is about', () => {
    const calling = files.filter((f) => f.source.includes('withCompensatingAudit') && scan(f.source).callsCompensatingAudit);
    expect(calling.map((f) => f.file)).toEqual(
      expect.arrayContaining([
        'apps/api/src/modules/nominee-bank-masking/handlers.ts',
        'apps/api/src/modules/directory-publication/handlers.ts',
        'apps/api/src/modules/drive-target/handlers.ts',
      ]),
    );
  });

  const file = (body: string, head = "import { randomUUID } from 'node:crypto';"): string =>
    `${head}\nexport const h = () => {\n${body}\nreturn audit.withCompensatingAudit(pool, { auditIntent, mutate: async () => write(tx) });\n};`;

  it.each([
    ['the defect itself', file('const auditId = randomUUID();')],
    ['in the row', file('const row = { auditId: randomUUID() };')],
    ['snake case, quoted', file("const row = { 'audit_id': randomUUID() };")],
    ['through crypto', file('const auditId = crypto.randomUUID();', "import crypto from 'node:crypto';")],
    ['under another import name', file('const auditId = mint();', "import { randomUUID as mint } from 'node:crypto';")],
    ['through a plainly named variable', file('const id = randomUUID();\nconst row = { auditId: id };')],
    ['through two of them, branded', file('const a = randomUUID();\nconst b = ids.auditId(a);\nconst row = { auditId: b };')],
    ['as a fallback', file('const auditId = given ?? randomUUID();')],
    ['assigned later', file('let auditId: string;\nauditId = randomUUID() as string;')],
    ['with a differently prefixed name', file('const newAuditId = randomUUID();')],
  ])('a planted violation is caught — %s', (_label, source) => {
    expect(violations(source)).not.toEqual([]);
  });

  it.each([
    ['a randomUUID() for something else', file('const requestId = randomUUID();\nconst row = { requestId };')],
    ['the id the helper hands over', file('const f = async ({ auditId }) => write({ auditId, rowId: randomUUID() });')],
    ['a comment and a quoted example', file("// const auditId = randomUUID();\nconst s = 'auditId: randomUUID()';")],
    ['a file that does not call withCompensatingAudit', "import { randomUUID } from 'node:crypto';\n// not withCompensatingAudit(\nconst auditId = randomUUID();"],
  ])('an allowed case is not flagged — %s', (_label, source) => {
    expect(violations(source)).toEqual([]);
  });
});
