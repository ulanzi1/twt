// Story 3.19 (Task 6.4; AC9, DL4 (A)) — the receipt's OWN `valid_through` (`vyawastha_shulk_receipts.valid_through`, `paid_at + 1 year`)
// is the PAYMENT's record (FR-1) and MUST NOT be read by any renewal, status or validity path: those read the membership year
// (`packages/domain/src/member/membership-year.ts`, `-585` / `-587` / `-588`). A static fence over every `apps/*/src` and `packages/*/src`
// file (`.ts` `.tsx`; dot-directories included; `node_modules` skipped), TypeScript-AST — keyed on the RECEIPT'S VALUE, ⛔ the bare
// string (`member.valid_through_reached` is an event name; the reminder's `validThrough` is P):
//   (a) in a file that names the receipt row type `VyawasthaShulkReceiptRow`, the Drizzle table `vyawasthaShulkReceipts`, or calls
//       `getLatestReceipt` / `getLatestReceiptAt` / `getReceiptByTr` / `insertVyawasthaShulkReceipt`, EVERY `validThrough` READ — a property
//       access, a literal-key element access (`row['validThrough']`) or a destructuring element (`const { validThrough } = row`) — plus the
//       Drizzle column `vyawasthaShulkReceipts.validThrough` anywhere;
//   (b) a string / template literal that names `vyawastha_shulk_receipts` AND, word-bounded, `valid_through`.
// ⚠ BEST-EFFORT AND NAME-BASED, not a proof: it does not see destructuring ASSIGNMENT, a variable key, `Object.entries` / spread / `in`,
// an aliased accessor import (`getLatestReceipt as glr`), a receipt accessor missing from `RECEIPT_CALLS`, or an interpolated-table `sql`
// fragment — deferred as `3.19-CR3-W1`; none is a hit today (the repo-wide legs below pass).
// Each hit is (file, enclosing symbol). The allow-list is by FILE and SYMBOL (`*` = the whole file); a stale entry (allowed but no longer
// hit) fails too, so the list cannot rot. Run at the pin (`580ef3c4`) BEFORE the change, the hits were exactly the allow-list plus the
// three renewal readers this story removed — the story's Debug Log records the list.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as ts from 'typescript';
import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

/** file → the symbols allowed to read the receipt's own `valid_through` (`*` = any). */
const ALLOWED: Record<string, readonly string[]> = {
  // The table, its columns and the 0028 index.
  'packages/domain/src/schema/vyawastha_shulk_receipts.ts': ['*'],
  // The write.
  'packages/domain/src/payment/receipt-write.ts': ['*'],
  // DL4 — the member's data export lists each receipt with its own horizon (3.19-D1 owns any label).
  'packages/domain/src/data-export/assemble.ts': ['*'],
  // The confirm responses' receipt view (`VyawasthaShulkReceiptView` — declared in `packages/contracts/src/payments/vyawastha-shulk.ts`,
  // which DECLARES the field and reads nothing, so it is not a hit) is built here.
  'apps/api/src/modules/vyawastha-shulk/handlers.ts': ['confirm', 'renewConfirm'],
  // Test-only seed (writes the column as `paid_at + 1 year`, DL4).
  'packages/domain/src/test-utils/membership-year-seed.ts': ['seedMembershipYearMember'],
};

// `getLatestReceiptAt` was deleted by this story (its only reader was the status read) — kept here so a revival is still seen.
const RECEIPT_CALLS = new Set(['getLatestReceipt', 'getLatestReceiptAt', 'getReceiptByTr', 'insertVyawasthaShulkReceipt']);
const SQL_TABLE = /vyawastha_shulk_receipts/;
const SQL_COLUMN = /\bvalid_through\b/;

function listSources(root: string): string[] {
  const out: string[] = [];
  for (const top of ['apps', 'packages']) {
    const base = path.join(root, top);
    let pkgs: string[] = [];
    try {
      pkgs = readdirSync(base);
    } catch {
      continue;
    }
    for (const pkg of pkgs) {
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
          else if (/\.(ts|tsx)$/.test(name)) out.push(full);
        }
      };
      walk(src);
    }
  }
  return out.sort();
}

/** The nearest named container of `node` — a function / method / property / variable name, else `<module>`. */
function enclosingSymbol(node: ts.Node): string {
  for (let n: ts.Node | undefined = node.parent; n; n = n.parent) {
    if ((ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n)) && n.name) return n.name.getText();
    if ((ts.isPropertyAssignment(n) || ts.isVariableDeclaration(n)) && n.name && ts.isIdentifier(n.name)) {
      const init = ts.isPropertyAssignment(n) ? n.initializer : n.initializer;
      if (init && (ts.isFunctionExpression(init) || ts.isArrowFunction(init))) return n.name.text;
    }
  }
  return '<module>';
}

/** The property name a destructuring element reads: `{ validThrough }`, `{ validThrough: v }`, `{ 'validThrough': v }`, `{ ['validThrough']: v }`. */
function bindingKey(n: ts.BindingElement): string {
  const p = n.propertyName;
  if (p !== undefined) {
    if (ts.isIdentifier(p) || ts.isStringLiteral(p)) return p.text;
    if (ts.isComputedPropertyName(p) && ts.isStringLiteralLike(p.expression)) return p.expression.text;
    return '';
  }
  return ts.isIdentifier(n.name) ? n.name.text : '';
}

/**
 * ⭐ Code review rounds 2–3 (R13, R23) — a READ of `validThrough` is a property access (`row.validThrough`), an element access with a
 * literal key (`row['validThrough']`) or an OBJECT-pattern destructuring element (`const { validThrough } = row`, a parameter pattern).
 * Not matched: an object-LITERAL property (`{ validThrough: x }` — a write), an ARRAY-pattern element (`const [validThrough] = parts` reads
 * no property), and — KNOWN LIMITS, `3.19-CR3-W1` — destructuring ASSIGNMENT (`({ validThrough } = row)`, which TypeScript parses as an
 * object literal that is an assignment target), a variable key (`row[k]`), `Object.entries` / spread / `in` / `Reflect.get`.
 */
function isValidThroughRead(n: ts.Node): boolean {
  if (ts.isPropertyAccessExpression(n)) return n.name.text === 'validThrough';
  if (ts.isElementAccessExpression(n)) return ts.isStringLiteralLike(n.argumentExpression) && n.argumentExpression.text === 'validThrough';
  if (ts.isBindingElement(n)) return ts.isObjectBindingPattern(n.parent) && bindingKey(n) === 'validThrough';
  return false;
}

/** Every (file, symbol) in ONE source text that reads the receipt's own `valid_through`. `rel` is the repo-relative path. */
function scanSource(rel: string, text: string, tsx: boolean): string[] {
  const hits = new Set<string>();
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, tsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  let receiptFile = false;
  const accesses: ts.Node[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && (n.text === 'VyawasthaShulkReceiptRow' || n.text === 'vyawasthaShulkReceipts')) receiptFile = true;
    if (ts.isCallExpression(n)) {
      const callee = n.expression;
      const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
      if (RECEIPT_CALLS.has(name)) receiptFile = true;
    }
    if (isValidThroughRead(n)) {
      accesses.push(n);
      // The Drizzle column, anywhere: `vyawasthaShulkReceipts.validThrough`. (Redundant with the receipt-file marker above — naming the
      // table makes the file a receipt file — kept as written in Story 3.19; code review round 2 proved a bracket form of it unobservable.)
      if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'vyawasthaShulkReceipts') hits.add(`${rel}#${enclosingSymbol(n)}`);
    }
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) {
      const raw = n.getText();
      if (SQL_TABLE.test(raw) && SQL_COLUMN.test(raw)) hits.add(`${rel}#${enclosingSymbol(n)}`);
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  if (receiptFile) for (const a of accesses) hits.add(`${rel}#${enclosingSymbol(a)}`);
  return [...hits].sort();
}

/** Every (file, symbol) that reads the receipt's own `valid_through` under `root`. */
function scanReceiptValidThrough(root: string): string[] {
  const hits = new Set<string>();
  for (const file of listSources(root)) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    for (const h of scanSource(rel, readFileSync(file, 'utf8'), file.endsWith('.tsx'))) hits.add(h);
  }
  return [...hits].sort();
}

function isAllowed(hit: string): boolean {
  const [file, symbol] = hit.split('#') as [string, string];
  const allowed = ALLOWED[file];
  return allowed !== undefined && (allowed.includes('*') || allowed.includes(symbol));
}

describe('Story 3.19 — no renewal / status / validity reader of the receipt’s own valid_through (Task 6.4)', () => {
  const hits = scanReceiptValidThrough(repoRoot);

  it('every read of the receipt’s own valid_through is on the allow-list (file AND symbol)', () => {
    expect(hits.filter((h) => !isAllowed(h))).toEqual([]);
  });

  it('every allow-list entry is still a reader (a stale entry fails)', () => {
    for (const [file, symbols] of Object.entries(ALLOWED)) {
      const fileHits = hits.filter((h) => h.startsWith(`${file}#`));
      expect(fileHits.length, `${file} is allowed but reads nothing`).toBeGreaterThan(0);
      for (const s of symbols) {
        if (s !== '*') expect(fileHits, `${file}#${s}`).toContain(`${file}#${s}`);
      }
    }
  });

  it('the fence is not blind: it finds the receipt view builders in the confirm handlers', () => {
    expect(hits).toContain('apps/api/src/modules/vyawastha-shulk/handlers.ts#confirm');
    expect(hits).toContain('apps/api/src/modules/vyawastha-shulk/handlers.ts#renewConfirm');
  });
});

// ⭐ Code review round 2 (R13) — the detector itself, on synthetic source: every FORM of read is a hit, a write and an unrelated file are not.
describe('Story 3.19 — the fence’s detector sees every form of read (R13)', () => {
  const F = 'apps/x/src/f.ts';
  // ⚠ A file is a "receipt file" only if it CALLS a receipt accessor or names the row type / table — an import alone is not enough
  // (the first draft of these legs imported `getLatestReceipt` without calling it, so every `[]` expectation passed vacuously).
  const RECEIPT_CALL = 'const receipt = await getLatestReceipt(tx);';
  const inReceiptFile = (body: string): string[] =>
    scanSource(F, `import { getLatestReceipt } from '@twt/domain';\nexport async function reader(tx: any, row: any) {\n${RECEIPT_CALL}\n${body}\n}\n`, false);
  it('the control: the same function WITHOUT the receipt call is not a receipt file (so a `[]` below proves the body, not the file)', () => {
    expect(scanSource(F, 'export async function reader(row: any) {\nreturn row.validThrough;\n}\n', false)).toEqual([]);
    expect(inReceiptFile('return row.validThrough;')).toEqual([`${F}#reader`]);
  });

  it.each([
    ['a property access', 'return row.validThrough;'],
    ['a literal-key element access', "return row['validThrough'];"],
    ['a template-literal element access', 'return row[`validThrough`];'],
    ['a destructuring element', 'const { validThrough } = row; return validThrough;'],
    ['a renamed destructuring element', 'const { validThrough: vt } = row; return vt;'],
    ['a string-keyed destructuring element', "const { 'validThrough': vt } = row; return vt;"],
    ['a computed-key destructuring element', "const { ['validThrough']: vt } = row; return vt;"],
  ])('%s of the receipt’s validThrough in a receipt file is a hit', (_name, body) => {
    expect(inReceiptFile(body)).toEqual([`${F}#reader`]);
  });

  it('a destructuring PARAMETER is a read too', () => {
    const hits = scanSource(F, `import { getLatestReceipt } from '@twt/domain';\nvoid getLatestReceipt(null);\nexport const f = ({ validThrough }: any) => validThrough;\n`, false);
    expect(hits).toEqual([`${F}#f`]);
  });

  it('an ARRAY-pattern element named `validThrough` reads no property — not a hit (R23)', () => {
    expect(inReceiptFile('const [validThrough] = parts; return validThrough;')).toEqual([]);
    expect(inReceiptFile('return rows.map(([validThrough, n]) => validThrough + n);')).toEqual([]);
  });

  it('the row-TYPE marker: a file that names `VyawasthaShulkReceiptRow` is a receipt file even with no accessor call (R23)', () => {
    const hits = scanSource(F, `import type { VyawasthaShulkReceiptRow } from '@twt/domain';\nexport const v = (r: VyawasthaShulkReceiptRow) => r.validThrough;\n`, false);
    expect(hits).toEqual([`${F}#v`]);
  });

  it('check (b), the SQL string: one naming the receipts table AND `valid_through` is a hit; the event name and a table-only string are not (R23)', () => {
    expect(scanSource(F, "export const q = () => 'SELECT valid_through FROM vyawastha_shulk_receipts WHERE member_id = $1';\n", false)).toEqual([`${F}#q`]);
    expect(scanSource(F, 'export const q2 = () => `SELECT max(valid_through) FROM vyawastha_shulk_receipts`;\n', false)).toEqual([`${F}#q2`]);
    expect(scanSource(F, "export const e = 'member.valid_through_reached';\n", false)).toEqual([]); // an event NAME — `\bvalid_through\b` refuses it
    expect(scanSource(F, "export const c = 'SELECT member_id FROM members ORDER BY valid_through DESC';\n", false)).toEqual([]); // the column word alone, another table
    expect(scanSource(F, "export const t = 'SELECT member_id FROM vyawastha_shulk_receipts';\n", false)).toEqual([]); // the table alone
  });

  it('an object-LITERAL `validThrough` (a write) and other keys are not hits', () => {
    expect(inReceiptFile('return { validThrough: new Date(), other: row.paidAt };')).toEqual([]);
    expect(inReceiptFile("const { paidAt } = row; return row['paidAt'] ?? paidAt;")).toEqual([]);
  });

  it('a file that names no receipt marker is not scanned for `validThrough` reads (P travels under the same word)', () => {
    expect(scanSource(F, 'export const g = (p: any) => { const { validThrough } = p; return p.validThrough ?? p["validThrough"] ?? validThrough; };', false)).toEqual([]);
  });

  it('the Drizzle column is a hit, by property or by element access (both through the receipt-file marker)', () => {
    expect(scanSource(F, 'import { vyawasthaShulkReceipts } from "@twt/domain";\nexport const c = () => vyawasthaShulkReceipts.validThrough;', false)).toEqual([`${F}#c`]);
    expect(scanSource(F, 'import { vyawasthaShulkReceipts } from "@twt/domain";\nexport const d = () => vyawasthaShulkReceipts["validThrough"];', false)).toEqual([`${F}#d`]);
  });
});
