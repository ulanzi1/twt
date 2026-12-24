// Story 11b.6 (AC10) — the In Memoriam roll's copy is IN SCOPE and the gate has TEETH on it.
// ⭐ The scope claim is a config READ of `copy_globs` (⛔ the header comment), then the real strings are scanned clean, then
// planted violations prove the rules bite in BOTH locales ([[feedback_gate_scope_semantic_coverage]]: a green scan over a
// newly-scanned file proves nothing on its own).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { type MicrocopyConfig, checkTone, checkVocabulary, parseMicrocopyConfig } from './lib.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const readRepo = (rel: string): string => readFileSync(path.join(repoRoot, rel), 'utf8');
const config: MicrocopyConfig = parseMicrocopyConfig(readRepo('microcopy.yaml'));

const EN_FILE = 'packages/i18n/locales/en/in-memoriam.json';
const HI_FILE = 'packages/i18n/locales/hi/in-memoriam.json';

describe('the In Memoriam copy is IN SCOPE — the premise of every test below', () => {
  it('both locale files are in scope.copy_globs, by name', () => {
    expect(config.scope.copyGlobs).toContain(EN_FILE);
    expect(config.scope.copyGlobs).toContain(HI_FILE);
  });
});

describe('the real In Memoriam copy is clean', () => {
  it.each([EN_FILE, HI_FILE])('%s — register + tone', (file) => {
    const text = readRepo(file);
    expect(checkVocabulary(file, text, config, { includeMemberOnly: true })).toEqual([]);
    expect(checkTone(file, text, config)).toEqual([]);
  });

  it('⛔ no count, ⛔ no "coming soon" and ⛔ no reason on the empty line (`2026-08-21-144` cl.5)', () => {
    for (const file of [EN_FILE, HI_FILE]) {
      const empty = (JSON.parse(readRepo(file)) as Record<string, string>)['empty.body']!;
      expect(empty).not.toMatch(/\d|\{|soon|yet|जल्द|अभी तक/i);
    }
  });
});

describe('the tone rules bite this namespace (planted)', () => {
  const planted: Array<[string, string, string]> = [
    ['urgency (en)', EN_FILE, '{ "page.intro": "Act now — share this page today." }'],
    ['urgency (hi)', HI_FILE, '{ "page.intro": "अभी करें — यह पृष्ठ आज ही साझा करें।" }'],
  ];
  for (const [label, file, line] of planted) {
    it(`flags ${label}`, () => {
      expect(checkTone(file, line, config).length).toBeGreaterThan(0);
    });
  }

  it('the member-only register bites (donor / user)', () => {
    for (const line of ['{ "page.intro": "Every donor remembered." }', '{ "page.intro": "Each user who has died." }']) {
      expect(checkVocabulary(EN_FILE, line, config, { includeMemberOnly: true }).length).toBeGreaterThan(0);
    }
  });
});
