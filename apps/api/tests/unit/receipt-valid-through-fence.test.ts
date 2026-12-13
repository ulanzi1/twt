// Story 3.19 (Task 6.4; AC9, DL4 (A)) — the receipt's OWN `valid_through` (`vyawastha_shulk_receipts.valid_through`, `paid_at + 1 year`)
// is the PAYMENT's record (FR-1) and MUST NOT be read by any renewal, status or validity path: those read the membership year
// (`packages/domain/src/member/membership-year.ts`, `-585` / `-587` / `-588`). A static fence over every `apps/*/src` and `packages/*/src`
// file (`.ts` `.tsx`; dot-directories included; `node_modules` skipped), TypeScript-AST — keyed on the RECEIPT'S VALUE, ⛔ the bare
// string (`member.valid_through_reached` is an event name; the reminder's `validThrough` is P):
//   (a) in a file that names the receipt row type `VyawasthaShulkReceiptRow`, the Drizzle table `vyawasthaShulkReceipts`, or calls
//       `getLatestReceipt` / `getLatestReceiptAt` / `getReceiptByTr` / `insertVyawasthaShulkReceipt`, EVERY `.validThrough` property access — plus the
//       Drizzle column `vyawasthaShulkReceipts.validThrough` anywhere;
//   (b) a string / template literal that names `vyawastha_shulk_receipts` AND, word-bounded, `valid_through`.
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

/** Every (file, symbol) that reads the receipt's own `valid_through` under `root`. */
function scanReceiptValidThrough(root: string): string[] {
  const hits = new Set<string>();
  for (const file of listSources(root)) {
    const rel = path.relative(root, file).split(path.sep).join('/');
    const text = readFileSync(file, 'utf8');
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    let receiptFile = false;
    const accesses: ts.Node[] = [];
    const visit = (n: ts.Node): void => {
      if (ts.isIdentifier(n) && (n.text === 'VyawasthaShulkReceiptRow' || n.text === 'vyawasthaShulkReceipts')) receiptFile = true;
      if (ts.isCallExpression(n)) {
        const callee = n.expression;
        const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
        if (RECEIPT_CALLS.has(name)) receiptFile = true;
      }
      if (ts.isPropertyAccessExpression(n) && n.name.text === 'validThrough') {
        accesses.push(n);
        if (ts.isIdentifier(n.expression) && n.expression.text === 'vyawasthaShulkReceipts') hits.add(`${rel}#${enclosingSymbol(n)}`);
      }
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) {
        const raw = n.getText();
        if (SQL_TABLE.test(raw) && SQL_COLUMN.test(raw)) hits.add(`${rel}#${enclosingSymbol(n)}`);
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
    if (receiptFile) for (const a of accesses) hits.add(`${rel}#${enclosingSymbol(a)}`);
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
