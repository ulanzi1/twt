// Story 14.9 (AC8) — prints the address of every page file of the public site, one a line, its parameters filled; `/500` is left out.
// The same reading as `addressOfPage` in apps/admin/tests/deployed-address.test.ts.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// A path, not a URL's pathname: that one writes a space as %20, and the slice below would cut in the wrong place.
const pages = fileURLToPath(new URL('../../apps/public/src/pages/', import.meta.url));
const files = readdirSync(pages, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => `${entry.parentPath}/${entry.name}`.replaceAll('//', '/').slice(pages.length));
for (const file of files.sort()) {
  const parts = file.replace(/\.(astro|ts|js|mjs|md|mdx|html)$/, '').split('/');
  if (parts.some((part) => part.startsWith('_'))) continue;
  if (parts.at(-1) === 'index') parts.pop();
  const address = `/${parts.map((part) => part.replace(/\[\.\.\.[^\]]+\]/g, 'a/b').replace(/\[[^\]]+\]/g, 'nope')).join('/')}`;
  if (address !== '/500') console.log(address);
}
