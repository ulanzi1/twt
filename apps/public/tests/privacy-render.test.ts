// Story 2.9 (Task 2, 3.4; AC 1 to 4) — which version `/privacy` shows, what stands above the text, and that the page is the thin wrapper it
// should be. The `.astro` page has no test harness here: it is pinned by source; the rendered page is scanned by the `a11y-axe` job.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { t } from '@twt/i18n';
import { describe, expect, it } from 'vitest';

import { buildPrivacyRenderModel, pickPolicy, renderPrivacyHtml, type PrivacyRenderLabels } from '../src/lib/privacy-render.js';

const labelsIn = (locale: 'hi' | 'en'): PrivacyRenderLabels => {
  const tr = (key: string): string => t(key, undefined, { locale, namespace: 'privacy' });
  return { versionLabel: tr('version_label'), effectiveLabel: tr('effective_label'), emptyTitle: tr('empty_title'), emptyBody: tr('empty_body') };
};
const pair = (n: number): string[] => [`v${n}.hi.markdown`, `v${n}.en.markdown`];

describe('pickPolicy', () => {
  it('none: an empty folder, or no complete version', () => {
    expect(pickPolicy([])).toBeNull();
    expect(pickPolicy(['v1.hi.markdown', 'v2.en.markdown'])).toBeNull();
  });
  it('one complete version', () => {
    expect(pickPolicy(pair(1))).toEqual({ version: 1, files: { hi: 'v1.hi.markdown', en: 'v1.en.markdown' } });
  });
  it('two complete versions: the newer, in whatever order the names come', () => {
    expect(pickPolicy([...pair(1), ...pair(2)])?.version).toBe(2);
    expect(pickPolicy([...pair(2), ...pair(1)])?.version).toBe(2);
  });
  it('the newer one in one language only: the older one, in both', () => {
    for (const half of pair(2)) expect(pickPolicy([...pair(1), half])).toEqual(pickPolicy(pair(1)));
  });
  it('versions are numbers: 10 comes after 9', () => {
    expect(pickPolicy([...pair(10), ...pair(9)])?.version).toBe(10);
  });
  it('a `.md` file, or any other name, is not picked', () => {
    expect(pickPolicy(['v1.hi.md', 'v1.en.md'])).toBeNull();
    expect(pickPolicy(['v1.hi.md', 'v1.en.markdown'])).toBeNull();
    expect(pickPolicy(['v01.hi.markdown', 'v01.en.markdown', 'v1.fr.markdown'])).toBeNull();
  });
  it('the names as the page’s glob gives them keep their path', () => {
    const names = pair(3).map((n) => `../privacy-policy/${n}`);
    expect(pickPolicy(names)?.files).toEqual({ hi: names[0], en: names[1] });
  });
});

describe('the model and the block above the text', () => {
  const two = { 'v1.hi.markdown': '2027-05-01', 'v1.en.markdown': '2027-05-01' };

  it.each(['hi', 'en'] as const)('[%s] before publication: the heading and the line, and no version, date or text', (locale) => {
    const model = buildPrivacyRenderModel({}, locale, labelsIn(locale));
    expect(model).toMatchObject({ hasContent: false, bodyFile: null, version: null, effective: null });
    const html = renderPrivacyHtml(model);
    expect(html).toContain(`<h2 class="privacy-empty__title">${t('empty_title', undefined, { locale, namespace: 'privacy' })}</h2>`);
    expect(html).toContain(`<p>${t('empty_body', undefined, { locale, namespace: 'privacy' })}</p>`);
    expect(html).not.toMatch(/privacy-meta|null/);
  });

  it.each(['hi', 'en'] as const)('[%s] published: that language’s file, the version, and the date as 01-05-2027 in Latin digits', (locale) => {
    const model = buildPrivacyRenderModel(two, locale, labelsIn(locale));
    expect(model).toMatchObject({ hasContent: true, bodyFile: `v1.${locale}.markdown`, version: 1, effective: '01-05-2027' });
    const html = renderPrivacyHtml(model);
    expect(html).toContain(`<dt>${t('version_label', undefined, { locale, namespace: 'privacy' })}</dt><dd>1</dd>`);
    expect(html).toContain(`<dt>${t('effective_label', undefined, { locale, namespace: 'privacy' })}</dt><dd>01-05-2027</dd>`);
    expect(html).not.toContain('privacy-empty');
  });

  it('a date that is not a quoted date throws: what Astro makes of an unquoted one, a Date, or none', () => {
    for (const bad of ['2027-05-01T00:00:00.000Z', new Date('2027-05-01'), undefined]) {
      expect(() => buildPrivacyRenderModel({ ...two, 'v1.hi.markdown': bad }, 'hi', labelsIn('hi'))).toThrow(/v1\.hi\.markdown/);
    }
  });

  it('labels are escaped', () => {
    const labels = { ...labelsIn('en'), emptyTitle: '<b>"&' };
    expect(renderPrivacyHtml(buildPrivacyRenderModel({}, 'en', labels))).toContain('&lt;b&gt;&quot;&amp;');
  });
});

describe('the page and the module (source)', () => {
  const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src');
  const read = (rel: string): string => readFileSync(path.join(SRC, rel), 'utf8');
  const PAGE = read('pages/privacy.astro');

  it('the page reads the `.markdown` files of the folder, renders the chosen one, and no other way', () => {
    expect(PAGE).toContain("('../privacy-policy/v*.markdown', { eager: true })");
    expect(PAGE).toContain('{Content && <div class="privacy-body"><Content /></div>}');
  });
  it('no script, session, cookie or `noindex`; the same cache header as the terms', () => {
    expect(PAGE).not.toMatch(/<script|client:|Astro\.session|Astro\.cookies|noindex/);
    const cache = /headers\.set\('Cache-Control', '([^']+)'\)/;
    expect(cache.exec(PAGE)?.[1]).toBe(cache.exec(read('pages/terms.astro'))?.[1]);
    expect(PAGE).toContain("headers.set('Vary', 'Accept-Language')");
  });
  /** What a file loads when it runs: imports and re-exports over one line or several, for their effect alone, or called. */
  const runtimeImports = (source: string): string[] =>
    [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;'"=]*?from\s+)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]/gm)].map((m) => (m[1] ?? m[2])!);

  it('⛔ the module imports nothing at run time but `./surface-fields.js`: the a11y job’s loader breaks on the workspace packages', () => {
    expect(runtimeImports(read('lib/privacy-render.ts'))).toEqual(['./surface-fields.js']);
  });
  it('the guard above sees every form, and passes over types and an export of its own', () => {
    const loads = "import {\n  t,\n} from '@twt/i18n';\nimport \"@twt/domain\";\nexport * from '@twt/tokens';\nconst x = await import('@twt/logger');\n";
    expect(runtimeImports(loads)).toEqual(['@twt/i18n', '@twt/domain', '@twt/tokens', '@twt/logger']);
    expect(runtimeImports("import type { A } from '@twt/contracts';\nexport type { B } from './b.js';\nexport const label = 'privacy';\n")).toEqual([]);
  });
});
