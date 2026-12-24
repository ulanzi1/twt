// ⛔ THE IN MEMORIAM ROLL'S FORBIDDEN-DEPENDENCY FENCE — Story 11b.6 AC1 (code review round 1, CR1-P3). Pure, DB-free,
// SOURCE-scanning.
//
// AC1: *"⛔ No leg reads `members.state`, ⛔ none reads the overlay … (a source-scan test pins the first two)."* PREMISE 1
// (Trap 4): the account overlay is ⛔ not "deceased" — the freeze starts at an UNVERIFIED intake, lifts at `claim.settled`,
// and a guilty finding keeps a LIVING member frozen — and `members.state` has ⛔ no `deceased` state at all. A roll keyed
// on either would list the living or drop the dead. The roll is keyed on the drive (`pools ⋈ claims`), the member's own
// Terms (`NAME_PUBLICATION_AUTHORISED`) and the finding steps (`NO_LATER_ALIVE_FINDING`) — ⛔ nothing else.
//
// ⭐ WHAT IS SCANNED — the roll's CLOSURE, ⛔ not a file: `listInMemoriamRoll` and every top-level declaration it reaches,
// followed through RELATIVE imports into other domain modules (`claim/public-certificate-date.ts` →
// `claim/death-certificate-approval.ts` today). A schema table object is a LEAF (recorded, ⛔ not entered). So a read added
// to a fragment the roll calls, in this file or another, is inside the fence; an unrelated function beside it is ⛔ not.
// ⭐ COMMENTS ARE NOT READS: TypeScript comments are removed by the compiler's parser (`codeOnly`), and SQL `--` line
// comments inside a template are removed before the scan — a comment naming a prohibited alternative never trips it.
// ⚠ NARROW on purpose: two prohibitions, one function's closure. ⛔ Not a general linter.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { codeOnly } from '../_code-only.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(here, '../../src');

const ROOT_FILE = 'pool/public-read.ts';
const ROOT_FUNCTION = 'listInMemoriamRoll';
const OVERLAY_FILE = 'member/overlay.ts';
const MEMBERS_SCHEMA_FILE = 'schema/members.ts';

type Overrides = Readonly<Record<string, string>>;

const readSource = (file: string, overrides: Overrides): string =>
  overrides[file] ?? readFileSync(path.join(srcRoot, file), 'utf8');

interface ModuleIndex {
  readonly sf: ts.SourceFile;
  /** Top-level declarations by name → the STATEMENT that declares them. */
  readonly decls: ReadonlyMap<string, ts.Statement>;
  /** Local import name → the resolved domain file (relative imports only) and the name imported, or a bare specifier. */
  readonly imports: ReadonlyMap<string, { readonly file: string | null; readonly imported: string; readonly specifier: string }>;
}

function indexModule(file: string, overrides: Overrides): ModuleIndex {
  const sf = ts.createSourceFile(file, readSource(file, overrides), ts.ScriptTarget.Latest, true);
  const decls = new Map<string, ts.Statement>();
  const imports = new Map<string, { file: string | null; imported: string; specifier: string }>();
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name) decls.set(st.name.text, st);
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) if (ts.isIdentifier(d.name)) decls.set(d.name.text, st);
    }
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)) {
      const specifier = st.moduleSpecifier.text;
      const resolved = specifier.startsWith('.')
        ? path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier)).replace(/\.js$/, '.ts')
        : null;
      if (st.importClause?.isTypeOnly) continue;
      const bindings = st.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const el of bindings.elements) {
          if (el.isTypeOnly) continue;
          imports.set(el.name.text, { file: resolved, imported: (el.propertyName ?? el.name).text, specifier });
        }
      } else if (bindings && ts.isNamespaceImport(bindings)) {
        imports.set(bindings.name.text, { file: resolved, imported: '*', specifier });
      }
    }
  }
  return { sf, decls, imports };
}

/** Identifiers a node REFERENCES at runtime (a type, a property name after a dot, or an object key is ⛔ a reference). */
function referencedIdentifiers(node: ts.Node): Set<string> {
  const out = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isTypeNode(n)) return;
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isMemberName = (ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n);
      if (!isMemberName) out.add(n.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return out;
}

/** The statement's CODE: SQL `--` comments removed from its templates, then TypeScript comments removed by the parser. */
function scannableCode(st: ts.Statement, sf: ts.SourceFile): string {
  const start = st.getStart(sf);
  let text = st.getText(sf);
  const pieces: { from: number; to: number }[] = [];
  const visit = (n: ts.Node): void => {
    if (ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      pieces.push({ from: n.getStart(sf) - start, to: n.getEnd() - start });
    }
    ts.forEachChild(n, visit);
  };
  visit(st);
  for (const p of pieces.sort((a, b) => b.from - a.from)) {
    // Stops before `${` and the closing backtick, so an interpolation is never swallowed.
    const cleaned = text.slice(p.from, p.to).replace(/--(?:(?!\$\{)[^\n`])*/g, '');
    text = text.slice(0, p.from) + cleaned + text.slice(p.to);
  }
  return codeOnly(text);
}

interface Closure {
  /** `file#name` for every declaration scanned. */
  readonly scanned: readonly string[];
  /** The scanned code, per declaration. */
  readonly code: ReadonlyMap<string, string>;
  /** Imported leaves: schema tables and package imports, as `specifier#name`, plus the domain file of each schema leaf. */
  readonly leaves: readonly { readonly key: string; readonly file: string | null }[];
}

function rollClosure(overrides: Overrides = {}): Closure {
  const modules = new Map<string, ModuleIndex>();
  const mod = (file: string): ModuleIndex => {
    let m = modules.get(file);
    if (!m) {
      m = indexModule(file, overrides);
      modules.set(file, m);
    }
    return m;
  };
  const seen = new Set<string>();
  const code = new Map<string, string>();
  const leaves = new Map<string, string | null>();
  const queue: [string, string][] = [[ROOT_FILE, ROOT_FUNCTION]];
  while (queue.length > 0) {
    const [file, name] = queue.shift()!;
    const key = `${file}#${name}`;
    if (seen.has(key)) continue;
    const m = mod(file);
    const st = m.decls.get(name);
    if (!st) {
      // Only the ROOT must exist (a rename must move the fence with it). An import that is ⛔ a top-level function or
      // const there (a class, an enum, a re-export) is recorded as a LEAF — the PRESENCE leg pins what must be entered.
      if (file === ROOT_FILE && name === ROOT_FUNCTION) throw new Error(`the fence cannot find ${key}`);
      leaves.set(key, file);
      continue;
    }
    seen.add(key);
    code.set(key, scannableCode(st, m.sf));
    for (const id of referencedIdentifiers(st)) {
      if (id === name) continue;
      if (m.decls.has(id)) {
        queue.push([file, id]);
        continue;
      }
      const imp = m.imports.get(id);
      if (!imp) continue;
      if (imp.file !== null && !imp.file.startsWith('schema/') && imp.imported !== '*') {
        queue.push([imp.file, imp.imported]);
      } else {
        leaves.set(`${imp.specifier}#${imp.imported}`, imp.file);
      }
    }
  }
  return { scanned: [...seen], code, leaves: [...leaves].map(([k, f]) => ({ key: k, file: f })) };
}

/** The overlay module's exported names and the event-type strings it keys on — read from the file, ⛔ hand-typed. */
function overlaySignature(): { names: string[]; literals: string[] } {
  const m = indexModule(OVERLAY_FILE, {});
  const names: string[] = [];
  const literals: string[] = [];
  for (const [name, st] of m.decls) {
    const exported = ts.canHaveModifiers(st) && (ts.getModifiers(st) ?? []).some((x) => x.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) continue;
    names.push(name);
    if (ts.isVariableStatement(st)) {
      const visit = (n: ts.Node): void => {
        if (ts.isStringLiteral(n) && /^[a-z_]+\.[a-z_]+$/.test(n.text)) literals.push(n.text);
        ts.forEachChild(n, visit);
      };
      visit(st);
    }
  }
  return { names, literals };
}

const OVERLAY = overlaySignature();
const MEMBERS_WORD = /(?<![\w$])members(?![\w$])/;

/** Every forbidden dependency the closure carries, as readable findings (empty = clean). */
function violations(overrides: Overrides = {}): string[] {
  const c = rollClosure(overrides);
  const found: string[] = [];
  for (const [key, text] of c.code) {
    if (MEMBERS_WORD.test(text)) found.push(`${key}: reads the members table`);
    for (const n of OVERLAY.names) if (new RegExp(`(?<![\\w$])${n}(?![\\w$])`).test(text)) found.push(`${key}: names the overlay's ${n}`);
    for (const lit of OVERLAY.literals) if (text.includes(`'${lit}'`)) found.push(`${key}: keys on the overlay's event ${lit}`);
    if (key.startsWith(`${OVERLAY_FILE}#`)) found.push(`${key}: the closure enters the overlay module`);
  }
  for (const leaf of c.leaves) if (leaf.file === MEMBERS_SCHEMA_FILE) found.push(`leaf ${leaf.key}: the members schema`);
  return found;
}

// ── Planting helpers ───────────────────────────────────────────────────────────────────────────────────────────────────

/** `file`'s real text with `anchor` (which MUST occur exactly once) followed by `insert`. */
function plantAfter(file: string, anchor: string, insert: string): Overrides {
  const real = readSource(file, {});
  expect(real.split(anchor).length - 1, `the anchor must occur once in ${file}: ${anchor}`).toBe(1);
  return { [file]: real.replace(anchor, anchor + insert) };
}
const plantInRoll = (insert: string, imports = ''): Overrides => {
  const planted = plantAfter(ROOT_FILE, '): Promise<InMemoriamRollPage> {\n', insert)[ROOT_FILE]!;
  return { [ROOT_FILE]: imports + planted };
};

describe('Story 11b.6 AC1 — the In Memoriam roll never reads members.state or the account overlay (CR1-P3)', () => {
  it('⭐ PRESENCE — the closure reaches every fragment the roll uses, across files, and the scan sees real code', () => {
    const c = rollClosure();
    for (const key of [
      `${ROOT_FILE}#${ROOT_FUNCTION}`,
      `${ROOT_FILE}#NAME_PUBLICATION_AUTHORISED`,
      `${ROOT_FILE}#NO_LATER_ALIVE_FINDING`,
      `${ROOT_FILE}#DECEASED_DISTRICT`,
      `${ROOT_FILE}#DECEASED_WORKPLACE_NAME`,
      // Story 3.20 (AC7) — the designation read; `member_designations` / `memberDesignations` do ⛔ match the `members` regex.
      `${ROOT_FILE}#DECEASED_DESIGNATION`,
      `${ROOT_FILE}#DRIVE_CLOSED_AT`,
      'claim/public-certificate-date.ts#ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT',
      'claim/death-certificate-approval.ts#currentDeathCertificateUploadIdSql',
    ]) {
      expect(c.scanned, key).toContain(key);
    }
    // The scan reads CODE: the roll's own tables are visible to it (a vacuous empty text would pass every "not").
    expect(c.code.get(`${ROOT_FILE}#${ROOT_FUNCTION}`)).toMatch(/memberKycProfiles/);
    expect(c.code.get(`${ROOT_FILE}#NO_LATER_ALIVE_FINDING`)).toMatch(/claim_fraud_investigation_steps/);
    expect(c.leaves.map((l) => l.file)).toContain('schema/pools.ts');
    expect(c.leaves.map((l) => l.file)).toContain('schema/member_designations.ts');
    // The overlay's signature was read from the file, ⛔ guessed.
    expect(OVERLAY.names).toEqual(expect.arrayContaining(['evaluateAccountOverlay', 'listAccountFrozenMemberIds']));
    expect(OVERLAY.literals).toEqual(expect.arrayContaining(['claim.intake_initiated', 'claim.settled']));
  });

  it('⭐ the real roll is CLEAN', () => {
    expect(violations()).toEqual([]);
  });

  describe('⛔ PLANTED — each forbidden dependency is caught', () => {
    it('a raw-SQL members.state read in the roll itself', () => {
      const v = violations(
        plantInRoll(`  const planted = sql\`EXISTS (SELECT 1 FROM members m WHERE m.member_id = "claims"."deceased_member_id" AND m.state = 'withdrawn')\`;\n`),
      );
      expect(v.some((x) => x.includes(`${ROOT_FUNCTION}: reads the members table`))).toBe(true);
    });

    it('a Drizzle members.state read (the schema object imported)', () => {
      const v = violations(
        plantInRoll(`  const planted = eq(members.state, 'active');\n`, `import { members } from '../schema/members.js';\n`),
      );
      expect(v).toContain(`leaf ../schema/members.js#members: the members schema`);
      expect(v.some((x) => x.includes('reads the members table'))).toBe(true);
    });

    it('an overlay call through a named import', () => {
      const v = violations(
        plantInRoll(
          `  const frozen = await listAccountFrozenMemberIds(db, pariwarId, []);\n`,
          `import { listAccountFrozenMemberIds } from '../member/overlay.js';\n`,
        ),
      );
      expect(v).toContain(`${OVERLAY_FILE}#listAccountFrozenMemberIds: the closure enters the overlay module`);
      expect(v.some((x) => x.includes(`${ROOT_FUNCTION}: names the overlay's listAccountFrozenMemberIds`))).toBe(true);
    });

    it('an overlay read through a namespace (⛔ no import the closure can follow)', () => {
      const v = violations(plantInRoll(`  const overlay = member.evaluateAccountOverlay([], now);\n`));
      expect(v.some((x) => x.includes("names the overlay's evaluateAccountOverlay"))).toBe(true);
    });

    it("the overlay's freeze event keyed in a fragment the roll calls", () => {
      const v = violations(
        plantAfter(
          ROOT_FILE,
          '       AND laf.acted_at >= "claims"."created_at"\n',
          "       AND NOT EXISTS (SELECT 1 FROM events_log e WHERE e.event_type = 'claim.intake_initiated')\n",
        ),
      );
      expect(v).toContain(`${ROOT_FILE}#NO_LATER_ALIVE_FINDING: keys on the overlay's event claim.intake_initiated`);
    });

    it('a members join added to a fragment in the SAME file (DECEASED_DISTRICT)', () => {
      const v = violations(
        plantAfter(ROOT_FILE, '    SELECT p.district\n', "      JOIN members mm ON mm.member_id = p.member_id AND mm.state <> 'active'\n"),
      );
      expect(v).toContain(`${ROOT_FILE}#DECEASED_DISTRICT: reads the members table`);
    });

    it('a members.state read in ANOTHER module the roll reaches (one hop)', () => {
      const file = 'claim/public-certificate-date.ts';
      const v = violations(
        plantAfter(file, "       AND dcr.verdict = 'accepted'\n", `       AND EXISTS (SELECT 1 FROM "members" WHERE "members"."state" = 'withdrawn')\n`),
      );
      expect(v).toContain(`${file}#ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT: reads the members table`);
    });

    it('a members.state read two modules away (two hops)', () => {
      const file = 'claim/death-certificate-approval.ts';
      const v = violations(
        plantAfter(file, "       AND cur_cd.document_type = 'death_certificate'\n", "       AND (SELECT state FROM members WHERE member_id = cur_u.deceased_member_id) <> 'active'\n"),
      );
      expect(v).toContain(`${file}#currentDeathCertificateUploadIdSql: reads the members table`);
    });
  });

  describe('⭐ NOT reads — comments and unrelated code never trip the fence', () => {
    it('TypeScript comments naming every prohibited alternative', () => {
      expect(
        violations(
          plantInRoll(
            '  // ⛔ never members.state, never evaluateAccountOverlay / listAccountFrozenMemberIds, never claim.intake_initiated\n' +
              "  /* listAccountFrozenMemberIds(db, pariwarId, members) — 'claim.intake_initiated' */\n",
          ),
        ),
      ).toEqual([]);
    });

    it('an SQL `--` comment inside a fragment the roll calls', () => {
      expect(
        violations(
          plantAfter(
            ROOT_FILE,
            '       AND laf.acted_at >= "claims"."created_at"\n',
            "       -- ⛔ never members.state, never the overlay's 'claim.intake_initiated' (PREMISE 1)\n",
          ),
        ),
      ).toEqual([]);
    });

    it('an unrelated function in the same file that reads members (outside the closure)', () => {
      const real = readSource(ROOT_FILE, {});
      expect(
        violations({
          [ROOT_FILE]:
            `import { listAccountFrozenMemberIds } from '../member/overlay.js';\n${real}\n` +
            'export async function unrelatedMembersRead(db: Db) {\n' +
            '  await listAccountFrozenMemberIds(db, undefined as never, []);\n' +
            '  return sql`SELECT state FROM members`;\n}\n',
        }),
      ).toEqual([]);
    });
  });
});
