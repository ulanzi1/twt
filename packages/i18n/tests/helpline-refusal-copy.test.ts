// What the helpline reads to a family — ratified by the Trustee Panel, `2026-12-28-698` items 1 to 3 (Story 6.41, AC12).
// ⛔ Not one character may differ from the entry, so the words are read from the entry itself, not typed here a second time.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog, type Locale } from '../src/index.js';

const log = readFileSync(fileURLToPath(new URL('../../../.decision-log.md', import.meta.url)), 'utf8');
const from = log.indexOf('### Decision 2026-12-28-698:');
const entry = log.slice(from, log.indexOf('\n### Decision ', from + 1));
/** The entry's quoted lines in order, a leading bold label dropped. The first three are the relay; then en, hi, en, hi … */
const quoted = entry
  .split('\n')
  .filter((line) => line.startsWith('> '))
  .map((line) => line.slice(2).replace(/^\*\*[^*]+\*\* /, ''));

const RULED = [
  'appeal_helpline.short_line',
  'prefile_helpline.general',
  'prefile_helpline.joining_fee',
  'prefile_helpline.joining_wait',
  'prefile_helpline.lapse',
  'prefile_helpline.always',
] as const;

const catalogOf = (locale: Locale): Readonly<Record<string, string>> => getCatalog(locale, 'claim')!;

describe('the ratified words of `2026-12-28-698`', () => {
  it('the entry still holds the relay and six pairs', () => {
    expect(from).toBeGreaterThan(0);
    expect(quoted).toHaveLength(3 + RULED.length * 2);
  });

  it.each(RULED.map((key, i) => [key, i] as const))('%s — letter for letter, in English and Hindi', (key, i) => {
    expect(catalogOf('en')[key]).toBe(quoted[3 + i * 2]);
    expect(catalogOf('hi')[key]).toBe(quoted[3 + i * 2 + 1]);
  });
});

describe('the reason kept during a review is the first sentence of the approved line (Q2 B)', () => {
  const PARENTS = [
    ['appeal.reason_not_member', 'appeal.refused_not_member'],
    ['appeal.reason_within_wait', 'appeal.refused_within_wait'],
    ['appeal.reason_lapsed', 'appeal.refused_lapsed'],
    // Both lapse lines start with the same sentence: one key serves the two.
    ['appeal.reason_lapsed', 'appeal.refused_lapsed_within_90'],
  ] as const;

  it.each(PARENTS)('%s is the exact start of %s, up to and including the first full stop', (reason, parent) => {
    for (const [locale, stop] of [['en', '.'], ['hi', '।']] as const) {
      const line = catalogOf(locale)[parent]!;
      expect(catalogOf(locale)[reason]).toBe(line.slice(0, line.indexOf(stop) + 1));
    }
  });
});
