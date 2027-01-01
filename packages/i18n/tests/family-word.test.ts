// Story 6.44 (AC10, AC14; `2026-12-16-596` Q3 B; `2026-12-31-768` DL12) — the check for the word a family does ⛔ read, tested in BOTH directions (AI-11a-4): what it must
// catch, and what it must let through. The last describe runs it over the REAL locale files and the REAL exceptions.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { checkFamilyWord, formatFinding, parseClaimWordExceptions, type LocaleCatalogs } from '../scripts/lib.js';
import { parseClassificationConfig } from '../src/classification.js';

const classification = parseClassificationConfig({ default: 'member-facing', namespaces: { staff: 'admin-facing' } });
const run = (en: LocaleCatalogs, hi: LocaleCatalogs = {}, exceptions: Record<string, string> = {}) => checkFamilyWord({ en, hi, classification, exceptions });

describe('checkFamilyWord — what it catches', () => {
  it.each(['Your claim is open.', 'Claims are checked.', "The claimant's name", 'CLAIM 12', 'A pre-claim check'])('English: %s', (text) => {
    const findings = run({ common: { a: text } });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ file: 'locales/en/common.json', namespace: 'common', key: 'a' });
    expect(formatFinding(findings[0]!)).toContain('claim-word-exceptions.json');
  });

  it.each(['आपका दावा खुला है', 'इस दावे के लिए', 'दावों की जाँच', 'दावेदार का नाम', 'दावा', '“दावा”', '(दावे)', 'आपका क्लेम', 'क्लेम की स्थिति', 'क्\u200Dलेम', 'दा\u200Cवा'])('Hindi: %s', (text) => {
    const findings = run({}, { common: { a: text } });
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ file: 'locales/hi/common.json', key: 'a' });
  });

  it('⭐ the word in the OTHER language’s text: "claim" in a Hindi one, "दावा" in an English one', () => {
    expect(run({}, { common: { a: 'आपका Claim खुला है', b: 'claim ID' } }).map((f) => `${f.file}:${f.key}`)).toEqual(['locales/hi/common.json:a', 'locales/hi/common.json:b']);
    expect(run({ common: { a: 'Your दावा' } }).map((f) => f.file)).toEqual(['locales/en/common.json']);
  });

  it('⭐ both languages are read, each on its own: a clean one does ⛔ hide the other', () => {
    expect(run({ common: { a: 'claim' } }, { common: { a: 'अनुरोध' } }).map((f) => f.file)).toEqual(['locales/en/common.json']);
    expect(run({ common: { a: 'request' } }, { common: { a: 'दावा' } }).map((f) => f.file)).toEqual(['locales/hi/common.json']);
    expect(run({ common: { a: 'claim' } }, { common: { a: 'दावा' } })).toHaveLength(2);
  });
});

describe('checkFamilyWord — what it lets through', () => {
  it.each(['Reclaim your account', 'You proclaimed it', 'A request for support', 'exclaim, acclaim, disclaimer'])('English: %s', (text) => {
    expect(run({ common: { a: text } })).toEqual([]);
  });

  it.each(['दावत में आइए', 'अच्छी पैदावार', 'सहायता का अनुरोध', 'दवा', 'बदाव', 'क्लेश', 'Reclaim के लिए'])('Hindi: %s', (text) => {
    expect(run({}, { common: { a: text } })).toEqual([]);
  });

  it('a `$comment` and a staff namespace', () => {
    expect(run({ common: { $comment: 'claim', '$comment.a': 'the claimant' }, staff: { a: 'claim' } }, { common: { '$comment.a': 'दावा' }, staff: { a: 'दावा' } })).toEqual([]);
  });

  it('a listed text, in both languages — and the line covers ONLY its own namespace and key', () => {
    const says = { a: 'claim', b: 'claim' };
    expect(run({ common: { a: 'claim' } }, { common: { a: 'दावा' } }, { 'common:a': 'why' })).toEqual([]);
    expect(run({ common: says, helpdesk: { a: 'claim' } }, {}, { 'common:a': 'why' }).map((f) => `${f.namespace}:${f.key}`).sort()).toEqual(['common:b', 'helpdesk:a']);
  });
});

describe('checkFamilyWord — the exceptions stay true', () => {
  const one = (en: LocaleCatalogs, hi: LocaleCatalogs, exceptions: Record<string, string>): string => {
    const findings = run(en, hi, exceptions);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.file).toBe('claim-word-exceptions.json');
    return findings[0]!.message;
  };

  it.each([['empty', ''], ['only white space', ' \n ']])('its reason is %s ⇒ fails', (_label, reason) => {
    expect(one({ common: { a: 'claim' } }, {}, { 'common:a': reason })).toMatch(/reason/);
  });

  it('the text is gone ⇒ fails (a missing key, a missing namespace, an inherited object name)', () => {
    expect(one({ common: { b: 'x' } }, {}, { 'common:a': 'why' })).toMatch(/no longer exists/);
    expect(one({}, {}, { 'common:a': 'why' })).toMatch(/no longer exists/);
    expect(one({ common: { b: 'x' } }, {}, { 'common:constructor': 'why' })).toMatch(/no longer exists/);
  });

  it('⭐ no longer needed ⇒ fails; still needed while ONE language says it', () => {
    expect(one({ common: { a: 'request' } }, { common: { a: 'अनुरोध' } }, { 'common:a': 'why' })).toMatch(/no longer says the word/);
    expect(run({ common: { a: 'request' } }, { common: { a: 'दावा' } }, { 'common:a': 'why' })).toEqual([]);
    expect(run({ common: { a: 'claim' } }, { common: { a: 'अनुरोध' } }, { 'common:a': 'why' })).toEqual([]);
  });

  it('a line for a text that is ⛔ checked ⇒ fails: it does nothing', () => {
    expect(one({ common: { $comment: 'claim' } }, {}, { 'common:$comment': 'why' })).toMatch(/not checked/);
    expect(one({ staff: { a: 'claim' } }, {}, { 'staff:a': 'why' })).toMatch(/not checked/);
  });

  it('the list is an object of strings, or it throws', () => {
    for (const bad of [null, [], 'x', { 'common:a': 1 }]) expect(() => parseClaimWordExceptions(bad)).toThrow(/claim-word-exceptions\.json/);
  });
});

describe('the real files', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const json = (rel: string): unknown => JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
  const load = (locale: string): LocaleCatalogs =>
    Object.fromEntries(
      readdirSync(path.join(root, `locales/${locale}`))
        .filter((f) => f.endsWith('.json'))
        .map((f) => [f.slice(0, -'.json'.length), json(`locales/${locale}/${f}`) as Record<string, string>]),
    );
  const [en, hi] = [load('en'), load('hi')];
  const real = parseClassificationConfig(json('locales/classification.json'));
  const exceptions = parseClaimWordExceptions(json('claim-word-exceptions.json'));

  it('⭐ no text of a family says "claim" / "दावा" but the listed ones, and every line of the list is still true', () => {
    expect(checkFamilyWord({ en, hi, classification: real, exceptions }).map(formatFinding)).toEqual([]);
  });

  it('the control: without the list the same files DO fail — for each of its lines, and for nothing else', () => {
    const findings = checkFamilyWord({ en, hi, classification: real, exceptions: {} });
    expect([...new Set(findings.map((f) => `${f.namespace}:${f.key}`))].sort()).toEqual(Object.keys(exceptions).sort());
    // Both halves bite on the real files: ⛔ a pattern that never matches Hindi.
    for (const locale of ['en', 'hi']) expect(findings.some((f) => f.file.startsWith(`locales/${locale}/`)), locale).toBe(true);
  });
});
