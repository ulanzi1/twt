// ⭐ THE ROLL'S REMEMBRANCE-NOT-ANALYTICS INVARIANT IS IN ALL THREE PLACES — Story 11b.6 (Task 6; AC6). The twin of
// `sahyog-invariant.test.ts`, with the ROLL's own prohibitions: its failure mode is ⛔ neither a social graph nor a
// leaderboard — it is a roll of the dead made into a metric. A CONTENT check (comment prefixes stripped), because what
// must survive a refactor is the PROHIBITION and the QUESTION, ⛔ not a heading. The behaviour is
// `in-memoriam-render.test.ts`'s.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (rel: string): string =>
  readFileSync(join(repoRoot, rel), 'utf8')
    .split('\n')
    .map((l) => l.replace(/^\s*(\/\/|#)\s?/, ''))
    .join(' ')
    .replace(/\s+/g, ' ');

const THE_THREE_PLACES = [
  'apps/public/src/pages/in-memoriam.astro',
  'apps/public/src/lib/in-memoriam-render.ts',
  'packages/contracts/public-pages/directory-abuse-rules.yaml',
] as const;

/** The roll's five prohibitions, each by the word that carries it. */
const FIVE_PROHIBITIONS = [/counts? of any kind/i, /rankings/i, /social actions/i, /popularity/i, /links? from an entry/i] as const;

describe('AC6 — the roll’s remembrance-not-analytics invariant is in all THREE places', () => {
  for (const place of THE_THREE_PLACES) {
    describe(place, () => {
      const text = read(place);
      it('states the invariant by name', () => {
        expect(text).toMatch(/in memoriam roll\**\s*exists under: remembrance,?\s*not\s*analytics/i);
      });
      for (const prohibition of FIVE_PROHIBITIONS) {
        it(`states the prohibition matching ${String(prohibition)}`, () => {
          expect(text).toMatch(prohibition);
        });
      }
      it('states THE TEST a proposal must pass', () => {
        expect(text).toMatch(/remembrance,?\s*transparency\s*or\s*claim\s*discoverability/i);
        expect(text).toMatch(/rejected/i);
      });
      it('⛔ states that the ORDER is not a ranking — never by a count, never by name', () => {
        expect(text).toMatch(/order\s*is\s*not\s*a\s*ranking/i);
        expect(text).toMatch(/never\s*by\s*a\s*count/i);
        expect(text).toMatch(/never\s*by\s*name/i);
      });
    });
  }

  it('⛔ the abuse-rules artifact keeps the OTHER TWO invariants — ⛔ not replaced', () => {
    const rules = read('packages/contracts/public-pages/directory-abuse-rules.yaml');
    expect(rules).toMatch(/legitimacy surface, not a social graph/i);
    expect(rules).toMatch(/invariant the \*\*sahyog drive\*\* exists under/i);
  });
});
