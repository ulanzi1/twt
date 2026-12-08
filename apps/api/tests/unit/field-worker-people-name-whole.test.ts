// Story 13.3b (code-review patch, 2026-12-08, two rounds; I5, AC5) — a people line shows the STORED name, whole (display whitespace
// collapsed), and reveals nothing about a death by the SHAPE of that name: the people code imports and calls none of the presentation
// resolvers a pool or a directory surface uses (`resolveMemberFacingDeceasedName` → "First L." in a `shielded_name` Pariwar; the
// public-directory resolver; the first-name / last-initial split) and names neither the Pariwar's presentation table nor the claims
// table. Scanned: the four people files in `modules/field-worker-self` AND the domain read the route calls (`member-attribution/read.ts`,
// where a claims join would live). The live leg (`field-worker-people.spec.ts`, "AC5 / AC6 / I5 (review)") proves the behaviour in a
// shielded Pariwar with a standing death report; this pin is the cheap, always-on half — it fails the moment one of them appears,
// whatever the data. ⚠ It is a NAME scan: an aliased import of a resolver under a new name would pass it, and the live leg is the backstop.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '../../../..');
const SRC = join(ROOT, 'apps/api/src/modules/field-worker-self');
/**
 * Code only, in ONE pass (strings are matched first, so they are kept whole and nothing inside them is mistaken for a comment; a block
 * comment and a line comment are each dropped as a unit — no order in which one swallows the other's boundary). The files' own headers
 * NAME the transform they must not use, which is why comments cannot be scanned.
 */
const STRING_OR_COMMENT = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const strip = (src: string): string => src.replace(STRING_OR_COMMENT, (_m, str: string | undefined) => str ?? '');
const code = (path: string): string => strip(readFileSync(path, 'utf8'));

const FORBIDDEN = [
  'resolveMemberFacingDeceasedName',
  'resolvePublicMemberName',
  'splitFirstNameLastInitial',
  'publicNameTokens',
  'normalisePublicName',
  'presentationMode',
  'PublicNamePresentation',
  'pariwar_public_name_presentation',
  'pariwarPublicNamePresentation',
  'shielded',
  'isDeathReportStanding',
  'listStandingDeathReports',
  'resolveMemberDisplayName',
];
/** The claims table, as a whole word in code (`FROM claims`, `JOIN claims`, `claims c`) — ⛔ the substring of an unrelated identifier. */
const CLAIMS_TABLE = /\bclaims\b/;

// EVERY file in the module (a fifth file importing a presentation resolver is caught too) plus the domain read the route calls.
const FILES = [
  ...readdirSync(SRC).filter((f) => f.endsWith('.ts')).map((f) => join(SRC, f)),
  join(ROOT, 'packages/domain/src/member-attribution/read.ts'),
];

describe('Story 13.3b — a people line carries the stored name whole (I5)', () => {
  it.each(FILES.map((f) => [f.replace(ROOT, ''), f] as const))('%s uses no name-presentation resolver and reads neither the presentation table nor the claims table', (_name, file) => {
    const src = code(file);
    for (const word of FORBIDDEN) expect(src, `${file} mentions ${word}`).not.toContain(word);
    expect(src, `${file} names the claims table`).not.toMatch(CLAIMS_TABLE);
  });

  it('the scan sees what it must not and ignores what it should: a `//` inside a string hides nothing; a line comment hides only itself — even one that holds `/*`', () => {
    expect(strip("const u = 'http://x'; resolveMemberFacingDeceasedName(a)")).toContain('resolveMemberFacingDeceasedName');
    expect(strip('const a = 1 // resolveMemberFacingDeceasedName')).not.toContain('resolveMemberFacingDeceasedName');
    expect(strip('/* shielded */ const a = 1')).not.toContain('shielded');
    // A line comment that mentions `/*` must not open a block that swallows real code up to the next `*/`.
    expect(strip('// modules/*/x\nconst bad = resolveMemberFacingDeceasedName(a)\n/* later */')).toContain('resolveMemberFacingDeceasedName');
    expect(strip('const s = "a /* not a comment */ shielded"')).toContain('shielded'); // inside a string: kept
  });

  it('every `.ts` file of the module is scanned (a new file cannot slip past a hand-kept list)', () => {
    const names = FILES.map((f) => f.replace(ROOT, ''));
    for (const f of ['people.ts', 'index.ts', 'people-switch.ts', 'people-counts.ts']) expect(names.some((n) => n.endsWith(`/${f}`)), f).toBe(true);
    expect(names.some((n) => n.endsWith('member-attribution/read.ts'))).toBe(true);
  });

  it('the handler’s one transform is the whitespace collapse, and the erasure placeholder is null', () => {
    const src = code(join(SRC, 'people.ts'));
    expect(src).toContain("stored.trim().replace(/\\s+/g, ' ')");
    expect(src).toContain('memberDomain.ANONYMIZED_SENTINEL');
  });
});
