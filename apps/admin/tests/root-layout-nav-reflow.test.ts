// Story 11b.8 (Task 6 web audit; WCAG 1.4.10 Reflow) — the admin header's primary nav NEVER wrapped, so every admin page scrolled
// sideways at every tested width (scrollWidth 1480 / 1966 at 1280). jsdom does no layout, so this pins the wrapping classes in
// the source (the audit measured the overflow in Chromium).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'routes', 'RootLayout.tsx'), 'utf8');

describe('Story 11b.8 — the admin header and its primary nav wrap instead of overflowing', () => {
  it('the header, its left group and the nav each carry flex-wrap', () => {
    expect(src).toMatch(/<header className="flex flex-wrap [^"]*">/);
    expect(src).toMatch(/<div className="flex min-w-0 flex-wrap [^"]*">\s*<span className="font-bold">TWT Admin<\/span>/);
    expect(src).toMatch(/<nav aria-label="Primary" className="flex flex-wrap [^"]*">/);
  });
});
