// The family's words for a refused photo and for a locked file's password — ratified by the Trustee Panel, `2026-12-27-683`.
// ⛔ Not one character may differ from the entry. So the words are read from the entry itself, not typed here a second time.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { getCatalog } from '../src/index.js';

const log = readFileSync(fileURLToPath(new URL('../../../.decision-log.md', import.meta.url)), 'utf8');
const from = log.indexOf('### Decision 2026-12-27-683');
const entry = log.slice(from, log.indexOf('\n### Decision ', from + 1));
/** The quoted blocks that start with a bold heading, in the entry's order: Q1 en, Q1 hi, Q2 en, Q2 hi. */
const blocks = entry
  .split(/\n(?!>)/)
  .map((block) => block.split('\n').filter((line) => line.startsWith('>')).map((line) => line.slice(1).trim()))
  .filter((lines) => lines[0]?.startsWith('**'));

describe('the ratified words of `2026-12-27-683`', () => {
  it('the entry still holds four blocks', () => {
    expect(blocks.map((b) => b.length)).toEqual([3, 3, 6, 6]);
  });

  it.each([
    ['en', 0],
    ['hi', 1],
  ] as const)('%s: letter for letter', (locale, at) => {
    const catalog = getCatalog(locale, 'nominee-console')!;
    const [refused, locked] = [blocks[at]!, blocks[at + 2]!];
    expect([catalog['upload.refused.title'], catalog['upload.refused.body'], catalog['upload.refused.paper']]).toEqual([refused[0]!.replaceAll('*', ''), refused[1], refused[2]]);
    expect([catalog['upload.password.title'], catalog['upload.password.ask'], catalog['upload.password.kept'], catalog['upload.password.never']]).toEqual([
      locked[0]!.replaceAll('*', ''),
      locked[1],
      locked[2],
      locked[3],
    ]);
    // "*If it does not open:* This password …" — the lead-in is the entry's, not the family's.
    expect(locked[5]).toMatch(/^\*[^*]+\* /);
    expect(catalog['upload.password.wrong']).toBe(locked[5]!.replace(/^\*[^*]+\* /, ''));
  });
});
