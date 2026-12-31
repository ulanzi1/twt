// The family's words on the way to its statement page and on it — ratified by the Trustee Panel, `2026-12-31-762` (Story 7.25).
// ⛔ Not one character may differ from the entry. So the words are read from the entry itself, not typed here a second time.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog } from '../src/index.js';

const log = readFileSync(fileURLToPath(new URL('../../../.decision-log.md', import.meta.url)), 'utf8');
const from = log.indexOf('### Decision 2026-12-31-762');
const entry = log.slice(from, log.indexOf('\n### Decision ', from + 1));
const lines = entry.split('\n');
/** Q1: a quoted line, and the button's words in bold brackets on the line below it. English, then Hindi. */
const asks = lines.flatMap((line, i) => {
  const button = /^> \*\*\[ (.+) \]\*\*$/.exec(lines[i + 1] ?? '');
  return button && line.startsWith('> ') ? [{ line: line.slice(2), button: button[1]! }] : [];
});
/** Q2: the table's rows, `| n | when | English | Hindi |`. */
const texts = lines.flatMap((line) => {
  const row = /^\| (\d) \| [^|]+ \| ([^|]+) \| ([^|]+) \|$/.exec(line);
  return row ? [{ n: row[1]!, en: row[2]!, hi: row[3]! }] : [];
});
const KEYS = ['upload.error.call_us', 'upload.error.checked', 'page.not_opened', 'page.nothing_here'] as const;

describe('the ratified words of `2026-12-31-762`', () => {
  it('the entry still holds one line and one button in each language, and four texts', () => {
    expect([asks.length, texts.map((t) => t.n)]).toEqual([2, ['1', '2', '3', '4']]);
  });

  it.each([
    ['en', 0],
    ['hi', 1],
  ] as const)('%s: letter for letter', (locale, at) => {
    const catalog = getCatalog(locale, 'nominee-console')!;
    expect([catalog['upload.intro'], catalog['upload.title']]).toEqual([asks[at]!.line, asks[at]!.button]);
    expect(KEYS.map((key) => catalog[key])).toEqual(texts.map((t) => t[locale]));
    // The entry's own words for the button of text 3 are the memorial's.
    expect(catalog['page.retry']).toBe(getCatalog(locale, 'memorial')!['view_missing.retry']);
  });

  it('⛔ what came off the page is in neither language: its first line, the list’s heading and the three boxes', () => {
    for (const locale of ['en', 'hi'] as const) {
      const gone = Object.keys(getCatalog(locale, 'nominee-console')!).filter((key) => /^(intro|contributors_heading|status_slot\.|takeover\.|upload_slot\.)/.test(key));
      expect(gone, locale).toEqual([]);
    }
  });
});
