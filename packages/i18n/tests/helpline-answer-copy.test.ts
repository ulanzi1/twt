// What the helpline reads to a family whose answer is ⛔ a refusal (Story 6.46, AC1, AC3) — ratified by the Trustee Panel: `2026-12-16-596` Q2 C (steps 3 and 4),
// `2026-12-30-728` Q2 A and `2026-12-31-767` Q3 A.
// ⛔ Not one character may differ from the entries, so the words are read from them, not typed here a second time. All three write a pair as *"English"* / *"हिन्दी"*
// on one line, after a bold label.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog, type Locale } from '../src/index.js';

const log = readFileSync(fileURLToPath(new URL('../../../.decision-log.md', import.meta.url)), 'utf8');
function entry(id: string): string {
  const from = log.indexOf(`### Decision ${id}:`);
  expect(from, id).toBeGreaterThan(0);
  return log.slice(from, log.indexOf('\n### Decision ', from + 1));
}
/** The pair on the ONE line of the entry that starts with this bold label. */
function pair(id: string, label: string): { en: string; hi: string } {
  const lines = entry(id).split('\n').map((l) => l.trim()).filter((l) => l.includes(`**${label}**`) && l.includes('"* / *"'));
  expect(lines, `${id} ${label}`).toHaveLength(1);
  const [, en, hi] = /\*"([^"]+)"\* \/ \*"([^"]+)"\*/.exec(lines[0]!)!;
  return { en: en!, hi: hi! };
}

const RULED = [
  ['answer_helpline.short_line', '2026-12-30-728', 'Anyone else:'],
  ['status_line.approved', '2026-12-30-728', 'Approved'],
  ['answer_helpline.closed_paid_elsewhere', '2026-12-30-728', 'Closed, because the death is being paid on another request'],
  ['status_line.collection_open', '2026-12-16-596', 'Collection open'],
  ['answer_helpline.closed_other_goes_ahead', '2026-12-31-767', 'The other request goes ahead:'],
  ['answer_helpline.closed_can_file_again', '2026-12-31-767', 'The other request was refused later:'],
] as const;

const catalogOf = (locale: Locale): Readonly<Record<string, string>> => getCatalog(locale, 'claim')!;

describe('the ratified words of the helpline’s other answers', () => {
  it.each(RULED)('%s — letter for letter, in English and Hindi (%s)', (key, id, label) => {
    const ruled = pair(id, label);
    expect(catalogOf('en')[key]).toBe(ruled.en);
    expect(catalogOf('hi')[key]).toBe(ruled.hi);
  });

  it('`-728` took step 3 from `-596` unchanged: both entries hold the same words', () => {
    expect(pair('2026-12-30-728', 'Approved')).toEqual(pair('2026-12-16-596', 'Approved'));
  });

  it('⛔ other line of the helpline’s own group: a new one needs its own ruling', () => {
    // ⛔ `status_line.*`: row 6-44 adds the other steps there.
    const own = (keys: readonly string[]) => keys.filter((k) => k.startsWith('answer_helpline.')).sort();
    for (const locale of ['en', 'hi'] as const) expect(own(Object.keys(catalogOf(locale)))).toEqual(own(RULED.map(([key]) => key)));
  });
});
