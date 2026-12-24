// Story 11b.6 (AC5, IM8) — <MemorialRecord> is the roll's ONE entry, and its source keeps the memorial components' guards:
// props EXACTLY the ruled fields, static inline token styles, ⛔ no class, ⛔ no <style>, ⛔ no set:html, ⛔ no photo, ⛔ no link.
// `.astro` cannot be rendered by this Vitest, so the shape is pinned by SOURCE (the `portrait-frame-source.test.ts` twin);
// the render is the built-server spec's and the a11y job's.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Strip `//` and block comments, and Astro's `{/* … *\/}` / HTML comments — prose is ⛔ not code. */
function code(src: string): string {
  return src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const src = code(readFileSync(join(appRoot, 'src/components/MemorialRecord.astro'), 'utf-8'));
const template = src.slice(src.indexOf('---', 3) + 3);
const CLASS_ATTR = /(?<![\w-])class(?::list)?\s*=/i;

/** Every `apps/public` file this story adds to the render path — ⛔ no `set:html`, ⛔ no `innerHTML` in any. */
const TOUCHED = [
  'src/components/MemorialRecord.astro',
  'src/pages/in-memoriam.astro',
  'src/lib/in-memoriam-render.ts',
  'src/lib/in-memoriam.server.ts',
];

describe('<MemorialRecord> — the roll entry (AC5)', () => {
  it('its props are EXACTLY the ruled fields — the name, then district / month-year / workplace / designation (`-625`, `-626`)', () => {
    expect(src).toMatch(
      /interface Props \{\s*name: string;\s*district\?: string \| undefined;\s*monthYear\?: string \| undefined;\s*workplaceName\?: string \| undefined;\s*designation\?: string \| undefined;\s*\}/,
    );
    expect(src).toContain('const { name, district, monthYear, workplaceName, designation } = Astro.props;');
  });

  it('renders <li> → the name, then the ONE detail line only when there is one', () => {
    expect(template).toMatch(/^\s*<li style="[^"]+">\s*<p style="[^"]+">\{name\}<\/p>\s*\{details !== null && <p style="[^"]+">\{details\}<\/p>\}\s*<\/li>\s*$/);
  });

  it('⛔ no link, ⛔ no image / photo / frame, ⛔ no class, ⛔ no <style>, ⛔ no object style, ⛔ no set:html, ⛔ no matrix call', () => {
    expect(src).not.toMatch(/<a[\s>]|href/i);
    expect(src).not.toMatch(/<img|PortraitFrame|photo/i);
    expect(src).not.toMatch(CLASS_ATTR);
    expect(src).not.toMatch(/<style(?=[\s>/])/i);
    expect(src).not.toMatch(/style\s*=\s*\{/i);
    expect(src).not.toMatch(/\bset:html\b|\binnerHTML\b/);
    expect(src).not.toContain('visibilityOf');
    expect([...template.matchAll(/\sstyle="/g)]).toHaveLength(3);
  });

  it('the class guard has teeth (positive control)', () => {
    expect(CLASS_ATTR.test('<li class="x">')).toBe(true);
    expect(CLASS_ATTR.test('<li class:list={["x"]}>')).toBe(true);
    expect(CLASS_ATTR.test('<li data-class="x">')).toBe(false);
  });
});

describe('⛔ no `set:html` on the roll’s render path', () => {
  it.each(TOUCHED)('%s carries ⛔ no `set:html` and ⛔ no `innerHTML`', (rel) => {
    const s = code(readFileSync(join(appRoot, rel), 'utf-8'));
    expect(s.length).toBeGreaterThan(0);
    expect(s).not.toMatch(/\bset:html\b/);
    expect(s).not.toMatch(/\binnerHTML\b/);
  });

  it('the page asks the matrix for EVERY field it draws (⛔ markup that bypasses the matrix)', () => {
    const page = code(readFileSync(join(appRoot, 'src/pages/in-memoriam.astro'), 'utf-8'));
    for (const id of ['deceased_member_name', 'district', 'death_month_year', 'workplace_name', 'designation']) {
      expect(page, id).toContain(`visible('${id}')`);
    }
    expect(page).toContain("visibilityOf('in-memoriam', fieldId, 'public').visible");
    // …and EACH verdict gates ITS OWN prop (a call whose result is dropped would pass the line above — mutant B4, 11b.6).
    for (const [prop, key] of [['district', 'district'], ['monthYear', 'monthYear'], ['workplaceName', 'workplaceName'], ['designation', 'designation']]) {
      expect(page, prop).toContain(`${prop}={show.${key} ? e.${prop} : undefined}`);
    }
    expect(page).toContain('const entries = show.name && view !== null ? view.entries : [];');
    // ⛔ No sort control, ⛔ no total / count, ⛔ no link to a drive page anywhere on the page.
    expect(page).not.toMatch(/name="sort"|<select/i);
    expect(page).not.toMatch(/sahyog-vivran|driveToken|publicToken/);
    expect(page).not.toMatch(/\btotal\b/);
  });
});
