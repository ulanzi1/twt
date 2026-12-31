// Story 2.8 (AC 2, 3; `2026-12-31-755` DL2) — the length check of the wording gate, tested in BOTH directions (AI-11b-6): what it must
// catch, and what it must let through. The last describe runs it over the REAL locale files and the REAL list.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { parseClassificationConfig } from '../src/classification.js';
import { checkLength, countWords, formatFinding, parseLongTexts, type LocaleCatalogs } from '../scripts/lib.js';

const memberDefault = parseClassificationConfig({ default: 'member-facing', namespaces: { staff: 'admin-facing' } });
/** A text of exactly `n` words. */
const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const run = (en: LocaleCatalogs, longTexts: Record<string, string> = {}) => checkLength({ en, classification: memberDefault, longTexts });

describe('countWords', () => {
  it('counts what stands between white space, line breaks included; the ends do not count', () => {
    expect(countWords('one two  three')).toBe(3);
    expect(countWords('  one\n\n• two\n')).toBe(3);
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
  });
});

describe('checkLength — a long text that is not on the list', () => {
  it('31 words, not listed ⇒ one finding that names the key, its count and the list', () => {
    const findings = run({ common: { a: words(31) } });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ file: 'locales/en/common.json', namespace: 'common', key: 'a' });
    const line = formatFinding(findings[0]!);
    expect(line).toContain("key 'a'");
    expect(line).toContain('31');
    expect(line).toContain('packages/i18n/long-texts.json');
  });

  it('exactly 30 words passes', () => {
    expect(run({ common: { a: words(30) } })).toEqual([]);
  });

  it('31 words, listed with a reason, passes — and the entry covers ONLY its own namespace and key', () => {
    expect(run({ common: { a: words(31) } }, { 'common:a': 'it costs money' })).toEqual([]);
    const other = run({ common: { a: words(31), b: words(31) }, claim: { a: words(31) } }, { 'common:a': 'it costs money' });
    expect(other.map((f) => `${f.namespace}:${f.key}`).sort()).toEqual(['claim:a', 'common:b']);
  });

  it('a `$` key and an admin-facing namespace are not counted', () => {
    expect(run({ common: { $comment: words(80), '$comment.a': words(80) }, staff: { a: words(80) } })).toEqual([]);
  });
});

describe('checkLength — the list stays true', () => {
  const one = (en: LocaleCatalogs, longTexts: Record<string, string>) => {
    const findings = run(en, longTexts);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.file).toBe('long-texts.json');
    return findings[0]!;
  };

  it('listed, and the text is gone ⇒ fails (a missing key, a missing namespace)', () => {
    expect(one({ common: { b: 'short' } }, { 'common:a': 'why' }).message).toMatch(/no longer exists/);
    expect(one({}, { 'common:a': 'why' }).message).toMatch(/no longer exists/);
  });

  it('listed, and the text now has 30 words ⇒ fails with the count', () => {
    expect(one({ common: { a: words(30) } }, { 'common:a': 'why' }).message).toMatch(/\b30\b/);
  });

  it.each([['empty', ''], ['only white space', '  \n ']])('listed, and the reason is %s ⇒ fails', (_label, reason) => {
    expect(one({ common: { a: words(31) } }, { 'common:a': reason }).message).toMatch(/reason/);
  });

  it('listed, and the text is one that is not counted (`$` key, admin-facing) ⇒ fails: the line does nothing', () => {
    expect(one({ common: { $comment: words(40) } }, { 'common:$comment': 'why' }).message).toMatch(/not counted/);
    expect(one({ staff: { a: words(40) } }, { 'staff:a': 'why' }).message).toMatch(/not counted/);
  });

  it('a line whose key is an inherited object name is ⛔ found by accident', () => {
    expect(one({ common: { b: 'short' } }, { 'common:constructor': 'why' }).message).toMatch(/no longer exists/);
    expect(one({ common: { b: 'short' } }, { 'toString:name': 'why' }).message).toMatch(/no longer exists/);
  });
});

describe('parseLongTexts', () => {
  it('takes an object of strings and refuses anything else', () => {
    expect(parseLongTexts({ 'common:a': 'why' })).toEqual({ 'common:a': 'why' });
    for (const bad of [null, [], 'x', { 'common:a': 1 }, { 'common:a': null }]) expect(() => parseLongTexts(bad)).toThrow(/long-texts\.json/);
  });
});

describe('the real files', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const json = (rel: string): unknown => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  const en: LocaleCatalogs = Object.fromEntries(
    readdirSync(path.join(root, 'locales/en'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => [f.slice(0, -'.json'.length), json(`locales/en/${f}`) as Record<string, string>]),
  );
  const classification = parseClassificationConfig(json('locales/classification.json'));
  const longTexts = parseLongTexts(json('long-texts.json'));

  it('every text over 30 words is on the list with a reason, and every line of the list is still true', () => {
    expect(checkLength({ en, classification, longTexts }).map(formatFinding)).toEqual([]);
  });

  it('the control: without the list the same files DO fail — once for each of its lines', () => {
    const findings = checkLength({ en, classification, longTexts: {} });
    expect(findings.map((f) => `${f.namespace}:${f.key}`).sort()).toEqual(Object.keys(longTexts).sort());
    expect(findings.length).toBeGreaterThan(0);
  });
});
