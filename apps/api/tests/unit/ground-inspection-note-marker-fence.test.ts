// Story 6.27e code review round 2 (R7; invariant family 5, Trap 8) — the briefing MARKER moves WITH the note: fenced in code.
//
// `claim_ground_inspections.notes_is_briefing` records that the visit note was written AS the briefing; the visitor's own
// briefing is released on it (`visitNoteWithheld`). It fails OPEN: a writer that changes `notes_ciphertext` and leaves a
// stale `true` releases a note that was never a briefing — the hazard VB1 (C) exists to prevent. A database check cannot
// say it (the scheduler's update writer legitimately keeps the marker `true` while it changes the note), so the rule is a
// source fence. Over every write to the table in the apps' and packages' source (drizzle `.update(` / `.insert(` … `.set(` /
// `.values(` / `.onConflictDoUpdate(`; raw SQL `UPDATE` / `INSERT INTO`):
//   (1) a write that sets the note sets the marker in the SAME object / the SAME conditional branch;
//   (2) the converse — a write that sets the marker sets the note (a marker moved on its own, M25, hides a briefing);
//   (3) the marker's VALUE: the literal `true` is written in exactly ONE place (the scheduler's update); every other write
//       sets `false`, or an expression built from the note (`input.notesCiphertext != null`) — ⛔ a free-standing value;
//   (4) the fence can SEE what it checks: a write whose argument is not an object literal (`.set(patch)`, a helper call, a
//       bare `...spread`) is a violation of its own — fail CLOSED.
// ⭐ ONE checker (`check`) serves the real files and the planted controls. POSITIVE CONTROLS: a planted violation of each
// rule IS caught, in every shape the review found (alias, namespace, local const, spread, conflict clause, quoted /
// qualified / interpolated SQL); a marker named only in a COMMENT does ⛔ satisfy a rule; a COMMENTED violation is ⛔ one; a
// `//` comment that contains a block-comment opener does ⛔ hide the code after it. NON-VACUITY: the scheduling persist
// file alone must show the six real writers (schedule, reschedule, findings, the briefing update, completion, refusal).
// ⚠ Scope: source files (ts, tsx, js, mjs, cjs, sql) outside tests and `migrations/` — a migration is immutable history, read
// as a migration; a data-changing migration is reviewed there.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const PERSIST = 'packages/domain/src/claim/ground-inspection-persist.ts';

/**
 * Comments out, in ONE pass that knows strings: a `//` comment that contains a block-comment opener (`claims/*` in a route
 * comment) ⛔ opens a block comment and swallows the code after it. A `'` / `"` string ends at its line.
 */
function stripComments(src: string): string {
  let out = '';
  let quote: string | null = null;
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    const next = src[i + 1];
    if (quote !== null) {
      out += ch;
      if (ch === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      if (ch === quote || (quote !== '`' && ch === '\n')) quote = null;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      out += ' ';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    out += ch;
    i += 1;
  }
  return out;
}

/** The text inside the balanced brackets whose opener is at `open` (`(`, `{` or `[`); quoted strings are skipped. THROWS if unbalanced. */
function balancedAt(code: string, open: number): string {
  const opener = code[open]!;
  const closer = opener === '(' ? ')' : opener === '{' ? '}' : ']';
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < code.length; i += 1) {
    const ch = code[i]!;
    if (quote !== null) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') quote = ch;
    else if (ch === opener) depth += 1;
    else if (ch === closer) {
      depth -= 1;
      if (depth === 0) return code.slice(open + 1, i);
    }
  }
  throw new Error(`the fence could not balance "${opener}" at offset ${String(open)} — it must not read the rest of the file as the write`);
}

/** An object KEY (or shorthand), quoted or not — ⛔ a read such as `reason: notesCiphertext` or `input.notesCiphertext`. */
const keyRe = (name: string) => new RegExp(`(?:^|[{,])\\s*['"]?${name}['"]?\\s*(?::|(?=\\s*(?:[,}]|$)))`);
const NOTE_KEY = keyRe('notesCiphertext');
const MARKER_KEY = keyRe('notesIsBriefing');
const MARKER_VALUE = /(?:^|[{,])\s*['"]?notesIsBriefing['"]?\s*:\s*([^,}]+)/;

/** Every `...( … )` region of an object body: the body with the regions blanked, and the regions' own text. */
function splitSpreads(body: string): { top: string; groups: string[] } {
  let top = '';
  const groups: string[] = [];
  let i = 0;
  while (i < body.length) {
    if (body.startsWith('...(', i)) {
      const open = i + 3;
      const inner = balancedAt(body, open);
      groups.push(inner);
      i = open + inner.length + 2;
      top += ' ';
    } else {
      top += body[i]!;
      i += 1;
    }
  }
  return { top, groups };
}

/** The top-level `{ … }` literals of a write's argument: the object itself, or each element of an array of objects; `null` ⇒ not a literal. */
function objectLiterals(args: string): string[] | null {
  const a = args.trim();
  if (a.startsWith('{')) return [balancedAt(a, 0)];
  if (!a.startsWith('[')) return null;
  const inner = balancedAt(a, 0);
  const rows: string[] = [];
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '{') {
      const body = balancedAt(inner, i);
      rows.push(body);
      i += body.length + 1;
    }
  }
  return rows;
}

interface Tally {
  violations: string[];
  noteWrites: number;
  trueLiterals: number;
}

/** Rules (1)–(4) over ONE object literal's body. */
function checkObject(file: string, body: string, tally: Tally): void {
  if (/\.\.\.\s*[\w$]/.test(body)) {
    tally.violations.push(`${file}: a write spreads a prebuilt object (\`...x\`) — the fence cannot see its keys`);
  }
  const { top, groups } = splitSpreads(body);
  for (const part of [top, ...groups]) {
    const note = NOTE_KEY.test(part);
    const marker = MARKER_KEY.test(part);
    if (note) tally.noteWrites += 1;
    if (note && !marker) tally.violations.push(`${file}: a write sets notesCiphertext without notesIsBriefing in the same object / branch`);
    if (marker && !note) tally.violations.push(`${file}: a write sets notesIsBriefing without notesCiphertext in the same object / branch`);
    const value = MARKER_VALUE.exec(part)?.[1]?.trim();
    if (value === undefined) continue;
    if (value === 'true') tally.trueLiterals += 1;
    else if (value !== 'false' && !/\bnotesCiphertext\b/.test(value)) {
      tally.violations.push(`${file}: notesIsBriefing is set to \`${value}\` — a value not built from the note`);
    }
  }
}

/** The names the table is reached by in this file: its export, an `as` alias, a local `const` of it. */
function tableNames(code: string): string[] {
  const names = new Set(['claimGroundInspections']);
  for (const m of code.matchAll(/\bclaimGroundInspections\s+as\s+([\w$]+)/g)) names.add(m[1]!);
  for (const m of code.matchAll(/\b(?:const|let|var)\s+([\w$]+)\s*=\s*(?:[\w$]+\.)*claimGroundInspections\b/g)) names.add(m[1]!);
  return [...names];
}

/** ⭐ ONE checker for the fence and its controls. */
function check(files: ReadonlyMap<string, string>): Tally {
  const tally: Tally = { violations: [], noteWrites: 0, trueLiterals: 0 };
  for (const [file, src] of files) {
    const isSql = file.endsWith('.sql');
    const code = isSql ? src : stripComments(src);
    const names = tableNames(code);
    const nameAlt = names.map((n) => n.replace(/\$/g, '\\$')).join('|');

    if (!isSql) {
      const drizzle = new RegExp(`\\.(?:update|insert)\\(\\s*(?:[\\w$]+\\.)*(?:${nameAlt})\\s*\\)\\s*\\.(?:set|values)\\(`, 'g');
      for (const m of code.matchAll(drizzle)) {
        const open = m.index! + m[0].length - 1;
        const args = balancedAt(code, open);
        const rows = objectLiterals(args);
        if (rows === null) {
          tally.violations.push(`${file}: a write's argument is not an object literal (${args.trim().slice(0, 40)}) — the fence cannot see its keys`);
        } else {
          for (const row of rows) checkObject(file, row, tally);
        }
        // `.onConflictDoUpdate({ set: { … } })` in the same statement is a write of its own.
        const end = code.indexOf(';', open);
        const tail = code.slice(open + args.length + 2, end === -1 ? code.length : end);
        const conflict = /\.onConflictDoUpdate\(/.exec(tail);
        if (conflict) {
          const cArgs = balancedAt(tail, conflict.index + conflict[0].length - 1);
          const set = /\bset\s*:\s*\{/.exec(cArgs);
          if (!set) tally.violations.push(`${file}: an onConflictDoUpdate has no literal \`set: { … }\` — the fence cannot see its keys`);
          else checkObject(file, balancedAt(cArgs, set.index + set[0].length - 1), tally);
        }
      }
    }

    const sqlWrite = new RegExp(
      `(?:UPDATE(?:\\s+ONLY)?|INSERT\\s+INTO)\\s+(?:(?:"?[\\w$]+"?\\.)?"?claim_ground_inspections"?(?![\\w$])|\\$\\{\\s*(?:[\\w$]+\\.)*(?:${nameAlt})\\s*\\})[^;\`]*`,
      'gi',
    );
    for (const m of code.matchAll(sqlWrite)) {
      // A SQL `--` comment is ⛔ code; the note / marker are judged in the SET or column list, ⛔ in WHERE / RETURNING.
      const setPart = m[0].replace(/--[^\n]*/g, '').split(/\b(?:WHERE|RETURNING)\b/i)[0]!;
      const note = /\bnotes_ciphertext\b/i.test(setPart);
      const marker = /\bnotes_is_briefing\b/i.test(setPart);
      if (note) tally.noteWrites += 1;
      if (note && !marker) tally.violations.push(`${file}: a raw-SQL write sets notes_ciphertext without notes_is_briefing`);
      if (marker && !note) tally.violations.push(`${file}: a raw-SQL write sets notes_is_briefing without notes_ciphertext`);
      if (/\bnotes_is_briefing\s*=\s*true\b/i.test(setPart)) tally.trueLiterals += 1;
    }
  }
  return tally;
}

/** Every source file of an app or a package that names the table — tests and `migrations/` excluded. */
function tableFiles(): Map<string, string> {
  const out = new Map<string, string>();
  const SKIP_DIR = new Set(['node_modules', 'dist', 'build', 'coverage', 'tests', 'test', '__tests__', 'migrations']);
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || SKIP_DIR.has(e.name)) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (/\.(?:[cm]?[jt]sx?|sql)$/.test(e.name) && !e.name.endsWith('.d.ts') && !/\.(?:test|spec)\./.test(e.name)) {
        const src = readFileSync(full, 'utf-8');
        if (/claimGroundInspections|claim_ground_inspections/.test(src)) out.set(path.relative(repoRoot, full), src);
      }
    }
  };
  for (const group of ['apps', 'packages']) {
    for (const pkg of readdirSync(path.join(repoRoot, group), { withFileTypes: true })) if (pkg.isDirectory()) walk(path.join(repoRoot, group, pkg.name));
  }
  walk(path.join(repoRoot, 'scripts'));
  return out;
}

describe('⛔ Story 6.27e review round 2 R7 — the briefing marker moves with the note (Trap 8, family 5)', () => {
  it('⭐ every write to claim_ground_inspections that sets the note sets the marker, and the converse — over the real source', () => {
    const files = tableFiles();
    expect([...files.keys()]).toContain(PERSIST);
    const all = check(files);
    expect(all.violations).toEqual([]);
    // NON-VACUITY: the persist file ALONE shows schedule, reschedule, findings, the briefing update, completion, refusal.
    expect(check(new Map([[PERSIST, files.get(PERSIST)!]])).noteWrites).toBeGreaterThanOrEqual(6);
    // The literal `true` is written in ONE place: the scheduler's update. A second one is a new meaning of "briefing" to review.
    expect(all.trueLiterals).toBe(1);
  });

  describe('positive controls — the checker is not vacuous', () => {
    const one = (code: string, file = 'planted.ts') => check(new Map([[file, code]]));
    const caught = (code: string, file?: string) => expect(one(code, file).violations.length).toBeGreaterThan(0);
    const clean = (code: string, file?: string) => expect(one(code, file).violations).toEqual([]);

    it('a planted writer of the note WITHOUT the marker is caught (drizzle set and insert, raw SQL)', () => {
      caught('await db.update(claimGroundInspections).set({ notesCiphertext: c, updatedAt: now });');
      caught('await db.insert(claimGroundInspections).values({ notesCiphertext: c, status: "scheduled" });');
      caught('await client.query(`UPDATE claim_ground_inspections SET notes_ciphertext = $1 WHERE ground_inspection_id = $2`, [c, id]);');
      caught('await client.query(`INSERT INTO claim_ground_inspections (ground_inspection_id, notes_ciphertext) VALUES ($1, $2)`, [id, c]);');
    });

    it('a planted writer of the marker WITHOUT the note is caught (the converse — M25)', () => {
      caught('await db.update(claimGroundInspections).set({ notesIsBriefing: false });');
      caught('await db.insert(claimGroundInspections).values({ status: "scheduled", notesIsBriefing: false });');
      caught('await client.query(`UPDATE claim_ground_inspections SET notes_is_briefing = false WHERE ground_inspection_id = $1`, [id]);');
    });

    it('the real shapes pass: both keys together, the findings writer\'s conditional spread, an insert, raw SQL with both', () => {
      clean('await db.update(claimGroundInspections).set({ notesCiphertext: c, notesAuthorActorId: a, notesIsBriefing: true, updatedAt: sql`now()` });');
      clean(
        'await db.update(claimGroundInspections).set({ ...(input.notesCiphertext !== undefined ? { notesCiphertext: input.notesCiphertext, notesIsBriefing: false } : {}), updatedAt: sql`now()` });',
      );
      clean('await db.insert(claimGroundInspections).values({ notesCiphertext: input.notesCiphertext ?? null, notesIsBriefing: input.notesCiphertext != null });');
      clean('await client.query(`UPDATE claim_ground_inspections SET notes_ciphertext = $1, notes_is_briefing = false WHERE ground_inspection_id = $2`, [c, id]);');
      clean('await db.update(claimGroundInspections).set({ status: "completed", deathDateCiphertext: d });'); // anonymize-style: other columns
    });

    it('a marker named only in a COMMENT does ⛔ satisfy a rule; a COMMENTED violation is ⛔ one; a block opener inside a `//` comment hides ⛔ code', () => {
      caught('await db.update(claimGroundInspections).set({ notesCiphertext: c }); // notesIsBriefing: false');
      caught('await db.update(claimGroundInspections).set({ notesCiphertext: c /* notesIsBriefing: false, */ });');
      clean('// await db.update(claimGroundInspections).set({ notesCiphertext: c });');
      // The route-comment idiom of this repo: `// …/claims/*` — the old two-pass stripper opened a block here and ate the write.
      caught('// the route is /api/v1/member/claims/* and nothing else\nawait db.update(claimGroundInspections).set({ notesCiphertext: c });\n/** doc */');
    });

    it('a READ of the note in a write of other columns is ⛔ a note write; another table is ⛔ this one', () => {
      clean('await db.update(claimGroundInspections).set({ status: "completed", reason: input.notesCiphertext });');
      clean('await db.update(claimGroundInspections).set({ reason: notesCiphertext, status: "x" });');
      clean('await db.update(someOtherTable).set({ notesCiphertext: c });');
    });

    it('the table reached by an alias, a namespace or a local const is still seen', () => {
      caught('import { claimGroundInspections as gi } from "x"; await db.update(gi).set({ notesCiphertext: c });');
      caught('await db.update(schema.claimGroundInspections).set({ notesCiphertext: c });');
      caught('const t = claimGroundInspections; await db.insert(t).values({ notesCiphertext: c });');
    });

    it('a write whose argument the fence cannot read is a violation of its own (fail CLOSED)', () => {
      caught('await db.update(claimGroundInspections).set(patch);');
      caught('await db.update(claimGroundInspections).set(buildNotePatch(c));');
      caught('await db.update(claimGroundInspections).set({ ...patch, status: "x" });');
      caught('await db.insert(claimGroundInspections).values(rows);');
    });

    it('a conflict clause, a conditional marker, and a values array are judged per object and per branch', () => {
      caught('await db.insert(claimGroundInspections).values({ notesCiphertext: c, notesIsBriefing: false }).onConflictDoUpdate({ target: x, set: { notesCiphertext: c } });');
      clean('await db.insert(claimGroundInspections).values({ notesCiphertext: c, notesIsBriefing: false }).onConflictDoUpdate({ target: x, set: { notesCiphertext: c, notesIsBriefing: false } });');
      caught('await db.update(claimGroundInspections).set({ notesCiphertext: c, ...(f ? { notesIsBriefing: false } : {}) });');
      caught('await db.insert(claimGroundInspections).values([{ notesCiphertext: a, notesIsBriefing: false }, { notesCiphertext: b }]);');
      clean('await db.insert(claimGroundInspections).values([{ notesCiphertext: a, notesIsBriefing: false }, { notesCiphertext: b, notesIsBriefing: false }]);');
    });

    it('the marker\'s VALUE: `true` is counted (one allowed place), `false` and a value built from the note pass, a free-standing value is caught', () => {
      expect(one('await db.update(claimGroundInspections).set({ notesCiphertext: c, notesIsBriefing: true });').trueLiterals).toBe(1);
      expect(one('await client.query(`UPDATE claim_ground_inspections SET notes_ciphertext = $1, notes_is_briefing = true`, [c]);').trueLiterals).toBe(1);
      expect(one('await db.update(claimGroundInspections).set({ notesCiphertext: c, notesIsBriefing: false });').trueLiterals).toBe(0);
      caught('await db.update(claimGroundInspections).set({ notesCiphertext: c, notesIsBriefing: flag });');
    });

    it('raw SQL: qualified, quoted, ONLY and interpolated table names; a `--` comment and a WHERE / RETURNING are ⛔ the SET', () => {
      caught('await client.query(`UPDATE public.claim_ground_inspections SET notes_ciphertext = $1`, [c]);');
      caught('await client.query(`UPDATE "claim_ground_inspections" SET notes_ciphertext = $1`, [c]);');
      caught('await client.query(`UPDATE ONLY claim_ground_inspections SET notes_ciphertext = $1`, [c]);');
      caught('await db.execute(sql`UPDATE ${claimGroundInspections} SET notes_ciphertext = ${c}`);');
      caught('await client.query(`UPDATE claim_ground_inspections SET notes_ciphertext = $1 -- notes_is_briefing = false`, [c]);');
      caught('await client.query(`UPDATE claim_ground_inspections SET notes_ciphertext = $1 WHERE notes_is_briefing = false`, [c]);');
      clean('await client.query(`UPDATE claim_ground_inspections SET status = $1 WHERE notes_ciphertext IS NOT NULL RETURNING notes_ciphertext`, [s]);');
    });

    it('an unbalanced write THROWS rather than reading the rest of the file as its argument', () => {
      expect(() => one('await db.update(claimGroundInspections).set({ notesCiphertext: c, notesIsBriefing: false')).toThrow(/could not balance/);
    });
  });
});
