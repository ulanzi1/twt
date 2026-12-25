// Story 13.7 AC8 — the plain `/invite` page (`2026-12-25-640`). The `/peer-request` way: the pure model is tested directly and
// `invite.astro` is pinned by source scans. The code can ⛔ reach the body BY CONSTRUCTION — the model's one parameter is the env.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buildInvitePageModel } from '../src/lib/invite-render.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const strip = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const read = (rel: string): string => strip(readFileSync(path.join(here, rel), 'utf8'));
const PAGE = read('../src/pages/invite.astro');
const ANDROID_URL = 'https://play.google.com/store/apps/details?id=org.example.fixture';
const IOS_URL = 'https://apps.apple.com/in/app/fixture/id1234567890';

describe('the render model', () => {
  it('both languages, Hindi first; the PRD §4.12 sentence in the Trust\'s own voice; joining is a choice', () => {
    const model = buildInvitePageModel({});
    expect(model.blocks.map((b) => b.lang)).toEqual(['hi', 'en']);
    expect(model.blocks[1]!.paragraphs).toEqual([
      'When a colleague dies, members contribute to help the family. The amount depends on how many members contribute.',
      'If you would like to join, you can do that in the app.',
      'Joining is your own choice.',
    ]);
    for (const paragraph of model.blocks[0]!.paragraphs) expect(paragraph).toMatch(/[ऀ-ॿ]/);
    expect(model.blocks[0]!.paragraphs).toHaveLength(3);
    expect(model.title).toBe('एक निमंत्रण / An invitation');
    expect(`${model.titleParts.hi} / ${model.titleParts.en}`).toBe(model.title);
  });

  it('⛔ a brand, an amount, a number, a promise, urgency or a name', () => {
    const all = JSON.stringify(buildInvitePageModel({}));
    expect(all).not.toMatch(/TWT|Teachers|Welfare|Trust|₹|\d|lakh|लाख|guarantee|insurance|गारंटी|बीमा|today|now|hurry|जल्दी|अभी/i);
  });

  it('names the app only from APP_DISPLAY_NAME; store buttons only when configured, each to its own store', () => {
    expect(buildInvitePageModel({ APP_DISPLAY_NAME: ' Fixture ' }).blocks[1]!.paragraphs[1]).toBe('If you would like to join, you can do that in the Fixture app.');
    expect(buildInvitePageModel({ APP_DISPLAY_NAME: ' Fixture ' }).blocks[0]!.paragraphs[1]).toContain('Fixture');
    expect(buildInvitePageModel({}).storeButtons).toEqual([]);
    expect(buildInvitePageModel({ APP_STORE_URL_ANDROID: IOS_URL, APP_STORE_URL_IOS: 'http://apps.apple.com/x' }).storeButtons).toEqual([]);
    expect(buildInvitePageModel({ APP_STORE_URL_ANDROID: ANDROID_URL, APP_STORE_URL_IOS: IOS_URL }).storeButtons.map((b) => b.href)).toEqual([ANDROID_URL, IOS_URL]);
  });

  it('⛔ can echo the code: its only parameter is the env, and neither module reads a URL or a request', () => {
    expect(buildInvitePageModel.length).toBe(1);
    for (const rel of ['../src/lib/invite-render.ts', '../src/lib/app-link-store-buttons.ts']) expect(read(rel)).not.toMatch(/Astro|searchParams|fetch\(|\brequest\b|process\.env/);
  });
});

describe('invite.astro (source scan)', () => {
  it('noindex, ⛔ branding, ⛔ language toggle, the document in Hindi, the neutral title', () => {
    for (const re of [/\bhideLanguageToggle\b/, /\bnoindex\b/, /branding=\{null\}/, /locale="hi"/, /title=\{model\.title\}/, /trustName=\{model\.title\}/, /trustNameParts=\{model\.titleParts\}/])
      expect(/<PublicShell[^>]*>/.exec(PAGE)?.[0]).toMatch(re);
  });
  it('no-referrer, cacheable, ⛔ Vary; ⛔ a read of the URL, the request or an API', () => {
    expect(PAGE).toContain("Astro.response.headers.set('Referrer-Policy', 'no-referrer')");
    expect(PAGE).toContain("Astro.response.headers.set('Cache-Control', 'public, max-age=300')");
    expect(PAGE).not.toMatch(/Vary|Astro\.url|Astro\.request|searchParams|fetch\(|Astro\.params/);
  });
});
