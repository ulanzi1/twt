// Story 14.9 (AC2.3) — run INSIDE the api image (`node --import tsx /check/probe-api.mts`): the parts of it that are not TypeScript and
// that a start alone does not touch. Every import is by its place in the image. Ends with code 1 when one of them does not work.

import { readFile } from 'node:fs/promises';

let failed = 0;

async function works(what: string, look: () => Promise<string | false>): Promise<void> {
  const from = Date.now();
  try {
    const seen = await look();
    if (seen === false) throw new Error('not what was expected');
    console.log(`ok    ${what}: ${seen} (${String(Date.now() - from)} ms)`);
  } catch (error) {
    failed += 1;
    console.error(`FAILED ${what}: ${String((error as Error).stack ?? error).slice(0, 600)}`);
  }
}

await works('governance_boundary.yaml, the list of flags that may be set', async () => {
  // Read here, ⛔ not through the module that uses it: a script may not reach the feature flags (`governance-boundary` gate).
  const { parse } = await import('/app/packages/domain/node_modules/yaml/dist/index.js');
  const { allow } = parse(await readFile('/app/governance_boundary.yaml', 'utf8')) as { allow: unknown[] };
  return allow.length > 0 && `${String(allow.length)} flags`;
});
await works('the name in fr-100-non-add.yaml (without the file it is silently null)', async () => {
  const { fr100ForbiddenColumnPrefix } = await import('/app/packages/domain/src/custom-fields/frozen-governance.ts');
  return fr100ForbiddenColumnPrefix() === 'payout_destination' && 'payout_destination';
});
await works('argon2', async () => {
  const { hash } = await import('/app/apps/api/node_modules/@node-rs/argon2/index.js');
  return (await hash('x')).startsWith('$argon2id$') && 'a hash';
});
await works('sharp', async () => {
  const { default: sharp } = await import('/app/apps/api/node_modules/sharp/lib/index.js');
  const picture = await sharp({ create: { width: 9, height: 9, channels: 3, background: 'red' } }).jpeg().toBuffer();
  return picture.length > 0 && 'a picture';
});

let pdf = new Uint8Array();
await works('a Hindi PDF through Chromium', async () => {
  const { createChromiumContributionNotePdfRenderer } = await import('/app/packages/platform-adapters/src/contribution-note-pdf/chromium.ts');
  const { devanagariFontDataUris } = await import('/app/apps/api/src/modules/member-pool/note-assets.ts');
  const renderer = createChromiumContributionNotePdfRenderer({ executablePath: process.env['CHROMIUM_EXECUTABLE_PATH'] });
  const style = `@font-face{font-family:N;src:url(${devanagariFontDataUris().regular})}body{font-family:N}`;
  pdf = await renderer.render(`<!doctype html><html lang="hi"><head><title>t</title><style>${style}</style></head><body><h1>सहयोग</h1></body></html>`, { title: 't', lang: 'hi' });
  await renderer.close?.();
  return Buffer.from(pdf).toString('latin1').includes('NotoSansDevanagari') && 'with its own face';
});
await works('a page of it, drawn in its own thread', async () => {
  const { drawPaperPage } = await import('/app/apps/api/src/modules/claims/paper-pages.ts');
  const { jpeg, width, height, pages } = await drawPaperPage(pdf, 'application/pdf', 1);
  return pages === 1 && Buffer.from(jpeg).subarray(0, 2).toString('hex') === 'ffd8' && `${String(width)} by ${String(height)}`;
});
await works('a bank file, opened in its own thread', async () => {
  const { openFile } = await import('/app/packages/bank-parsers/src/open-file.ts');
  const opened = await openFile({ kind: 'text', text: 'Date,Amount\n01/01/2026,100\n', passwords: [] });
  return opened.outcome === 'opened' && JSON.stringify(opened.tables).includes('01/01/2026') && 'opened, its row read';
});

process.exit(failed === 0 ? 0 : 1);
