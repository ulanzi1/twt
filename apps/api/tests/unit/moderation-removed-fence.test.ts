// Story 3.14b (AC9; `2026-12-19-613` DL2 A) — the ONE "removed" predicate, fenced in code. `2026-12-12-584` item 3's build note:
// *"ONE "removed" predicate"*. The predicate lives in `packages/domain/src/member/moderation/removed.ts` (`notRemovedSql`,
// `isMemberRemoved`); a SEVENTH hand copy of "terminated" anywhere in source must fail CI until it is classified here.
//
// THE SCAN: every `.ts` / `.tsx` / `.js` / `.mjs` file under `packages/*/src` and `apps/*/src`, comments stripped. A HIT is a
// non-comment use of the terminate event type in any of its spellings — `MODERATION_ACTION_EVENT_TYPES.terminate`, the bracket
// form `MODERATION_ACTION_EVENT_TYPES['terminate']`, a destructured `{ terminate } = MODERATION_ACTION_EVENT_TYPES`, or the
// literal `'member.moderation.terminated'` (any quote). The fence is keyed on the VALUE, ⛔ a function name
// ([[feedback_story_validate_footguns]] #82 (d)). Each allowed file carries its expected COUNT and its class:
//   · DEFINITIONS / REGISTRY — where the event type is declared and registered;
//   · PRE-EXISTING PREDICATE COPIES — left as they are by DL2 A (`identity-validation.ts`, the staff check queue;
//     `identity-step.ts`, the field worker's 3-valued status — `-581`, the ruled reach of the worker's list);
//   · THE ONE PREDICATE — `removed.ts`.
// OUT of this fence, named so the limit is visible:
//   · a check on the OVERLAY's `.status === 'terminated'` (the sign-in seam, the claim intake door) — a single-member read of the
//     fold, ⛔ a SQL copy of the rule;
//   · the latest-ACTION-ROW readers — a SECOND SOURCE (`member_moderation_actions`), kept by their own rulings:
//     `packages/domain/src/member/directory-read.ts` (`NOT_UNDER_SANCTION`), `packages/domain/src/member/moderation/read.ts`,
//     `apps/api/src/modules/auth/member/member-auth.repo.ts` (the sign-in lookup);
//   · `write.ts`'s dynamic `MODERATION_ACTION_EVENT_TYPES[input.action]` (the writer — it matches none of the spellings).
// ⭐ POSITIVE CONTROLS: the scan is a pure function over `{ file: source }`, run once on the tree and once per spelling with a planted
// copy that MUST be caught. ⭐ LEAF PIN (the TR1 shape): `removed.ts` imports exactly `drizzle-orm`, `./status.js` and, type-only,
// `../../db.js` / `../../ids/index.js` — so news, surveys, claim, known-people and nominee code import it with no runtime init cycle.
// ⚠ A TEXTUAL tripwire: a spelling it does not name (a constant reached through another file) escapes it; the live specs are the proof.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');
const THIS_FILE = path.relative(repoRoot, fileURLToPath(import.meta.url)).split(path.sep).join('/');
const REMOVED = 'packages/domain/src/member/moderation/removed.ts';

/** The terminate event type, in every spelling the fence names. */
const TERMINATE_SPELLINGS = new RegExp(
  [
    String.raw`MODERATION_ACTION_EVENT_TYPES\s*\.\s*terminate\b`,
    String.raw`MODERATION_ACTION_EVENT_TYPES\s*\[\s*['"\x60]terminate['"\x60]\s*\]`,
    String.raw`\{[^}]*\bterminate\b[^}]*\}\s*=\s*MODERATION_ACTION_EVENT_TYPES\b`,
    String.raw`['"\x60]member\.moderation\.terminated['"\x60]`,
  ].join('|'),
  'g',
);

/** The allow-list: file → [expected count, class]. Any other hit — or a count that moved — fails until classified here. */
const ALLOWED: Readonly<Record<string, readonly [number, string]>> = {
  'packages/domain/src/member/moderation/status.ts': [3, 'DEFINITION — the action → event-type map, the tuple, the inverse map'],
  'packages/events/src/registry.ts': [2, 'REGISTRY — the event registry entry'],
  'packages/domain/src/member/moderation/events.ts': [1, 'DEFINITION — the payload schema map'],
  'packages/domain/src/member/events.ts': [1, 'REGISTRY — the member event union'],
  'packages/domain/src/member/identity-validation.ts': [1, 'PRE-EXISTING PREDICATE COPY — the staff identity-check queue (DL2 A: left as it is)'],
  'packages/domain/src/member-attribution/identity-step.ts': [1, "PRE-EXISTING PREDICATE COPY — the field worker's 3-valued status (`-581`; DL2 A)"],
  [REMOVED]: [1, 'THE ONE PREDICATE — `notRemovedSql` / `isMemberRemoved` (Story 3.14b)'],
};

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(ts|tsx|js|mjs)$/.test(name)) out.push(path.relative(repoRoot, full).split(path.sep).join('/'));
  }
  return out;
}

type Tree = Readonly<Record<string, string>>;
function loadTree(): Tree {
  const roots: string[] = [];
  for (const top of ['packages', 'apps']) {
    for (const name of readdirSync(path.join(repoRoot, top))) {
      const src = path.join(repoRoot, top, name, 'src');
      try {
        if (statSync(src).isDirectory()) roots.push(src);
      } catch {
        // a package without `src` — nothing to scan
      }
    }
  }
  const tree: Record<string, string> = {};
  for (const f of roots.flatMap(sourceFiles)) {
    if (f === THIS_FILE) continue;
    tree[f] = stripComments(readFileSync(path.join(repoRoot, f), 'utf-8'));
  }
  return tree;
}

/** file → hit count, for every file with at least one hit (pure). */
function terminateHits(tree: Tree): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [f, src] of Object.entries(tree)) {
    const n = [...src.matchAll(TERMINATE_SPELLINGS)].length;
    if (n > 0) out[f] = n;
  }
  return out;
}

/** The module specifiers a source imports (the N1 fence's matcher — every way to pull a module in). */
function importsOf(src: string): string[] {
  const specs = new Set<string>();
  const patterns = [
    /^[ \t]*(?:import|export)\s+(?:type\s+)?[^'";]*?\sfrom\s+['"]([^'"]+)['"]/gm,
    /^[ \t]*import\s+['"]([^'"]+)['"]/gm,
    /\bimport\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
    /\brequire\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
  ];
  for (const re of patterns) for (const m of src.matchAll(re)) specs.add(m[1]!);
  return [...specs].sort();
}

const expected = Object.fromEntries(Object.entries(ALLOWED).map(([f, [n]]) => [f, n]));

describe('Story 3.14b — the ONE "removed" predicate (source fence; AC9, DL2 A)', () => {
  const tree = loadTree();

  it('non-vacuity: the scan reaches every allowed file and more than a handful of sources', () => {
    expect(Object.keys(tree).length).toBeGreaterThan(500);
    for (const f of Object.keys(ALLOWED)) expect(tree[f]?.length ?? 0, f).toBeGreaterThan(0);
  });

  it('the terminate event type is named ONLY in the allow-list, with exactly the recorded counts', () => {
    expect(terminateHits(tree)).toEqual(expected);
  });

  it.each([
    ['the dot form', 'export const x = MODERATION_ACTION_EVENT_TYPES.terminate;'],
    ['the bracket form', "export const x = MODERATION_ACTION_EVENT_TYPES['terminate'];"],
    ['a destructured name', 'const { terminate } = MODERATION_ACTION_EVENT_TYPES;\nexport const x = terminate;'],
    ['a single-quoted literal', "export const x = sql`e.event_type = ${'member.moderation.terminated'}`;"],
    ['a double-quoted literal', 'export const x = "member.moderation.terminated";'],
    ['a backtick literal', 'export const x = `member.moderation.terminated`;'],
  ])('⭐ positive control — a planted copy in %s is caught', (_label, planted) => {
    const file = 'packages/domain/src/news-blog/planted-copy.ts';
    expect(terminateHits({ ...tree, [file]: planted })[file]).toBe(1);
    expect(terminateHits({ ...tree, [file]: planted })).not.toEqual(expected);
  });

  it('⭐ positive control — a SECOND use inside an allowed file moves its count and fails', () => {
    const planted = { ...tree, [REMOVED]: `${tree[REMOVED]!}\nexport const again = MODERATION_ACTION_EVENT_TYPES.terminate;` };
    expect(terminateHits(planted)[REMOVED]).toBe(2);
  });

  it('⭐ a COMMENT naming the event type is not a hit (comments are stripped)', () => {
    const file = 'packages/domain/src/news-blog/planted-comment.ts';
    expect(terminateHits({ [file]: stripComments("// 'member.moderation.terminated'\n/* MODERATION_ACTION_EVENT_TYPES.terminate */\nexport const y = 1;") })).toEqual({});
  });

  it('LEAF — `removed.ts` imports only drizzle-orm, ./status.js and (type-only) ../../db.js, ../../ids/index.js', () => {
    expect(importsOf(tree[REMOVED]!)).toEqual(['../../db.js', '../../ids/index.js', './status.js', 'drizzle-orm']);
  });

  it('⭐ LEAF positive control — a planted barrel or claim import is caught', () => {
    expect(importsOf(`${tree[REMOVED]!}\nimport { moderateMember } from './write.js';`)).toContain('./write.js');
    expect(importsOf(`${tree[REMOVED]!}\nimport './index.js';`)).toContain('./index.js');
  });
});
