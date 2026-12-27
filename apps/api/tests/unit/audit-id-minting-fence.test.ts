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
// Since the code review of 2026-12-27 it also sees: `withCompensatingAudit` and `randomUUID` under another name (an import alias,
// `const mint = randomUUID`, `const { randomUUID: mint } = crypto`), `auditId ??= randomUUID()` and `||=`, a default value in a
// parameter or a destructuring, and an id wrapped in `await`, a method call (`.toString()`) or a template string.
//
// ⚠ ITS LIMITS. It judges one file at a time, and only names: an id made in another file, returned from a helper function, or passed as
// a positional argument (`write(tx, randomUUID())`) is not seen. It follows names through the whole file, not scopes, and reads any
// call with ONE made-up argument as a wrapper around it, so `const auditId = await lookUp(requestId)` is flagged when `requestId`
// was made up: that fails loudly, and the answer is to rename or restructure. Nor is an id from another generator (the `uuid` package), a
// `withCompensatingAudit` reached through a variable (`const run = audit.withCompensatingAudit`), or a caller outside
// `apps/api/src/modules` (`apps/jobs`, `packages/domain`: none makes up an id today). The real proof is the live-database tests that
// compare the stored id with the audit line's own (`nominee-bank-masking/admin.spec.ts`, `directory-publication/admin.spec.ts`,
// `drive-target/admin.spec.ts`).

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../../..');
const MODULES = join(ROOT, 'apps/api/src/modules');
const AUDIT_ID = /audit_?id$/i;
/** `=`, and the three that assign on a condition: `??=`, `||=`, `&&=`. */
const ASSIGNMENTS = new Set([
  ts.SyntaxKind.EqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken,
  ts.SyntaxKind.BarBarEqualsToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken,
]);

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

  // Other names for the two functions: `import { x as y }`, `const y = x` / `const y = crypto.x`, `const { x: y } = crypto`.
  const mintNames = new Set(['randomUUID']);
  const compensatingNames = new Set(['withCompensatingAudit']);
  for (let before = -1; before !== mintNames.size; ) {
    before = mintNames.size;
    for (const n of all) {
      if (ts.isImportSpecifier(n) && n.propertyName !== undefined) {
        if (mintNames.has(n.propertyName.text)) mintNames.add(n.name.text);
        if (compensatingNames.has(n.propertyName.text)) compensatingNames.add(n.name.text);
      } else if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && !ts.isCallExpression(n.initializer)) {
        const from = nameOf(n.initializer);
        if (from !== null && mintNames.has(from)) mintNames.add(n.name.text);
      } else if (ts.isBindingElement(n) && ts.isIdentifier(n.name) && n.propertyName !== undefined) {
        const from = nameOf(n.propertyName);
        if (from !== null && mintNames.has(from)) mintNames.add(n.name.text);
      }
    }
  }
  const holders = new Set<string>(); // plainly named variables that hold a made-up id
  const isMinted = (e: ts.Node): boolean => {
    if (ts.isCallExpression(e)) {
      const callee = nameOf(e.expression);
      // `randomUUID()`, or a brand / cast helper around one: `ids.auditId(randomUUID())`, or a method on one: `randomUUID().toString()`.
      return (
        (callee !== null && mintNames.has(callee)) ||
        (e.arguments.length === 1 && isMinted(e.arguments[0]!)) ||
        (ts.isPropertyAccessExpression(e.expression) && isMinted(e.expression.expression))
      );
    }
    if (ts.isAwaitExpression(e)) return isMinted(e.expression);
    if (ts.isTemplateExpression(e)) return e.templateSpans.some((span) => isMinted(span.expression));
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

  /** Every `name ← value` in the file. `binds` is false for a name that is only a PROPERTY of something else, not a variable. */
  const flows: { node: ts.Node; name: string; value: ts.Node; binds?: false }[] = [];
  for (const n of all) {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
      flows.push({ node: n, name: n.name.text, value: n.initializer });
    } else if (ts.isPropertyAssignment(n)) {
      const name = nameOf(n.name);
      if (name !== null) flows.push({ node: n, name, value: n.initializer });
    } else if (ts.isShorthandPropertyAssignment(n)) {
      flows.push({ node: n, name: n.name.text, value: n.name });
    } else if (ts.isBinaryExpression(n) && ASSIGNMENTS.has(n.operatorToken.kind)) {
      const name = nameOf(n.left);
      if (name !== null) flows.push({ node: n, name, value: n.right });
    } else if ((ts.isBindingElement(n) || ts.isParameter(n)) && n.initializer) {
      // A default value: `({ auditId = randomUUID() })`, `({ auditId: id = randomUUID() })`, `(auditId = randomUUID()) =>`.
      if (ts.isIdentifier(n.name)) flows.push({ node: n, name: n.name.text, value: n.initializer });
      const property = ts.isBindingElement(n) && n.propertyName !== undefined ? nameOf(n.propertyName) : null;
      // `{ auditId: id = randomUUID() }`: the property name is checked as an audit id, but it is ⛔ not a variable of this file, so it
      // must not carry the made-up id on to every later `id`.
      if (property !== null) flows.push({ node: n, name: property, value: n.initializer, binds: false });
    }
  }
  // A made-up id may pass through several variables: repeat until nothing new is found. Only a VARIABLE carries it on by name.
  for (let before = -1; before !== holders.size; ) {
    before = holders.size;
    for (const f of flows) {
      const variable =
        f.binds !== false &&
        (ts.isVariableDeclaration(f.node) ||
          ts.isBindingElement(f.node) ||
          ts.isParameter(f.node) ||
          (ts.isBinaryExpression(f.node) && ts.isIdentifier(f.node.left)));
      if (variable && !AUDIT_ID.test(f.name) && isMinted(f.value)) holders.add(f.name);
    }
  }
  return {
    callsCompensatingAudit: all.some((n) => {
      const callee = ts.isCallExpression(n) ? nameOf(n.expression) : null;
      return callee !== null && compensatingNames.has(callee);
    }),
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
    // Code review 2026-12-27 — forms the first version did not see.
    [
      'in a file that imports withCompensatingAudit under another name',
      "import { randomUUID } from 'node:crypto';\nimport { withCompensatingAudit as wca } from '@twt/domain/audit';\nexport const h = () => {\nconst auditId = randomUUID();\nreturn wca(pool, { auditIntent, mutate: async () => write(tx, auditId) });\n};",
    ],
    ['assigned only when missing', file('let auditId = input.auditId;\nauditId ??= randomUUID();')],
    ['assigned only when empty', file('let auditId = input.auditId;\nauditId ||= randomUUID();')],
    ['overwritten when present', file('let auditId = input.auditId;\nauditId &&= randomUUID();')],
    ['as a destructuring default', file('const { auditId = randomUUID() } = input;')],
    ['as a renamed destructuring default', file('const { auditId: id = randomUUID() } = input;')],
    ['as a parameter default', file('const write2 = (auditId = randomUUID()) => write(tx, auditId);')],
    ['through a method call', file('const auditId = randomUUID().toString();')],
    ['inside a template string', file('const auditId = `${randomUUID()}`;')],
    ['awaited', file('const auditId = await Promise.resolve(randomUUID());')],
    ['through a variable that names the function', file('const mint = randomUUID;\nconst auditId = mint();')],
    ['through a destructured function', file('const { randomUUID: mint } = crypto;\nconst auditId = mint();', "import crypto from 'node:crypto';")],
  ])('a planted violation is caught — %s', (_label, source) => {
    expect(violations(source)).not.toEqual([]);
  });

  it.each([
    ['a randomUUID() for something else', file('const requestId = randomUUID();\nconst row = { requestId };')],
    ['the id the helper hands over', file('const f = async ({ auditId }) => write({ auditId, rowId: randomUUID() });')],
    ['a comment and a quoted example', file("// const auditId = randomUUID();\nconst s = 'auditId: randomUUID()';")],
    ['a file that does not call withCompensatingAudit', "import { randomUUID } from 'node:crypto';\n// not withCompensatingAudit(\nconst auditId = randomUUID();"],
    ['a default for something else', file('const { rowId = randomUUID(), auditId } = input;\nconst row = { auditId, rowId };')],
    ['a method call on something else', file('const auditId = given.toString();\nconst other = randomUUID().toString();')],
    [
      'a destructured default for another property, whose NAME is used elsewhere for the real id',
      file('const { id: rowId = randomUUID() } = input;\nconst f = async ({ auditId: id }) => write({ auditId: id, rowId });'),
    ],
  ])('an allowed case is not flagged — %s', (_label, source) => {
    expect(violations(source)).toEqual([]);
  });
});
