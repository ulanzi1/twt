// Story 2.8 (Task 4.3; AC 10; `2026-12-31-755` DL6) — every public page's footer links to the terms, in the language of the page. The house
// way (⛔ no `.astro` harness): `PublicShell.astro` is pinned by source scan and the labels go through the REAL `t()`. That every page
// renders the shell is checked over the files; the rendered footer is scanned by the `a11y-axe` job.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { t } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, '../src');
const strip = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
const SHELL = strip(readFileSync(path.join(SRC, 'layouts/PublicShell.astro'), 'utf8'));
const FOOTER = /<footer class="shell-footer">([\s\S]*?)<\/footer>/.exec(SHELL)?.[1] ?? '';

describe('the terms link in the public footer', () => {
  it('a page in one language links to the terms in that language', () => {
    expect(FOOTER).toContain('<a href={termsHref(locale)}>{termsLabel(locale)}</a>');
  });

  it('a page in both languages (`trustNameParts`) has one link for each, marked with its language', () => {
    for (const lang of ['hi', 'en']) {
      expect(FOOTER).toContain(`<a href={termsHref('${lang}')} hreflang="${lang}" lang="${lang}">{termsLabel('${lang}')}</a>`);
    }
    expect(FOOTER).toMatch(/\{trustNameParts \? \(\s*<>\s*<a href=\{termsHref\('hi'\)\}/);
  });

  it('⛔ the address is built from the language alone — never from the current URL, whose `?c=` is a code on two pages', () => {
    expect(SHELL).toContain('const termsHref = (lang: Locale): string => `/terms?lang=${lang}`;');
    expect(FOOTER).not.toMatch(/withLang|Astro/);
    expect(existsSync(path.join(SRC, 'pages/terms.astro'))).toBe(true);
  });

  it('the label is the terms page’s own title, in both languages', () => {
    expect(SHELL).toContain("const termsLabel = (lang: Locale): string => t('page_title', undefined, { locale: lang, namespace: 'terms' });");
    expect(t('page_title', undefined, { locale: 'en', namespace: 'terms' })).toBe('Terms & Conditions');
    expect(t('page_title', undefined, { locale: 'hi', namespace: 'terms' })).toBe('नियम और शर्तें');
  });

  it('Story 2.9 (AC 8) — the Privacy Policy stands beside the terms, after them, in the same two ways and under the same rule for the address', () => {
    expect(FOOTER).toMatch(/\{termsLabel\(locale\)\}<\/a> · <a href=\{privacyHref\(locale\)\}>\{privacyLabel\(locale\)\}<\/a>/);
    for (const lang of ['hi', 'en']) {
      expect(FOOTER).toContain(`<a href={privacyHref('${lang}')} hreflang="${lang}" lang="${lang}">{privacyLabel('${lang}')}</a>`);
    }
    expect(FOOTER.match(/privacyHref\(/g)).toHaveLength(3);
    expect(SHELL).toContain('const privacyHref = (lang: Locale): string => `/privacy?lang=${lang}`;');
    expect(SHELL).toContain("const privacyLabel = (lang: Locale): string => t('page_title', undefined, { locale: lang, namespace: 'privacy' });");
    expect(t('page_title', undefined, { locale: 'en', namespace: 'privacy' })).toBe('Privacy Policy');
    expect(t('page_title', undefined, { locale: 'hi', namespace: 'privacy' })).toBe('गोपनीयता नीति');
    expect(existsSync(path.join(SRC, 'pages/privacy.astro'))).toBe(true);
  });

  it('every page renders the shell, or renders nothing (a redirect or an endpoint)', () => {
    const pages = readdirSync(path.join(SRC, 'pages'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.astro'));
    expect(pages.length).toBeGreaterThan(8);
    const without = pages.filter((f) => !/<PublicShell\b/.test(strip(readFileSync(path.join(SRC, 'pages', f), 'utf8'))));
    for (const f of without) expect(strip(readFileSync(path.join(SRC, 'pages', f), 'utf8')), f).toMatch(/Astro\.redirect\(/);
  });
});
