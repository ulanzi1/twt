// The line on top of a family's request page — ratified by the Trustee Panel: seven sentences in `2026-12-16-596` item 2, an eighth in `2026-12-31-770` item 3 (Story 6.44, AC2).
// ⛔ Not one character may differ from the entries, so the words are read from the entries themselves, not typed here a second time.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog, type Locale } from '../src/index.js';

const log = readFileSync(fileURLToPath(new URL('../../../.decision-log.md', import.meta.url)), 'utf8');
const entryOf = (id: string): string => {
  const from = log.indexOf(`### Decision ${id}:`);
  expect(from, id).toBeGreaterThan(0);
  return log.slice(from, log.indexOf('\n### Decision ', from + 1));
};
/** *"English"* / *"Hindi"* — the first such pair of a line. */
const PAIR = /\*"([^"]+)"\* \/ \*"([^"]+)"\*/;
const lineOf = (key: string, locale: Locale): string | undefined => getCatalog(locale, 'claim')![`status_line.${key}`];

describe('the ruled words of the status line', () => {
  it.each([
    ['received', 'Received'],
    ['being_checked', 'Being checked'],
    ['approved', 'Approved'],
    ['collection_open', 'Collection open'],
    ['completed', 'Completed'],
    ['closed', 'Closed'],
    ['document_needed', 'Document needed'],
  ])('status_line.%s — `-596` item 2, "%s", letter for letter, in English and Hindi', (key, name) => {
    const lines = entryOf('2026-12-16-596').split('\n').filter((l) => new RegExp(`^ {3}(?:\\d\\.|-) \\*\\*${name}\\*\\*`).test(l));
    expect(lines).toHaveLength(1);
    const pair = PAIR.exec(lines[0]!)!;
    expect(lineOf(key, 'en')).toBe(pair[1]);
    expect(lineOf(key, 'hi')).toBe(pair[2]);
  });

  it('status_line.collection_closed — `-770` item 3 (Q3 A), letter for letter, in English and Hindi', () => {
    const lines = entryOf('2026-12-31-770').split('\n').filter((l) => l.startsWith('3. **Q3 — A.**'));
    expect(lines).toHaveLength(1);
    const pair = PAIR.exec(lines[0]!)!;
    expect(lineOf('collection_closed', 'en')).toBe(pair[1]);
    expect(lineOf('collection_closed', 'hi')).toBe(pair[2]);
  });

  it('the English names of the steps are the ruling’s own', () => {
    const entry = entryOf('2026-12-16-596');
    for (const step of ['received', 'being_checked', 'approved', 'collection_open', 'completed']) expect(entry).toContain(`. **${lineOf(`title.${step}`, 'en')}** — `);
  });
});
