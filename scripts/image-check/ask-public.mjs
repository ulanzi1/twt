// Story 14.9 (AC8) — read by the public image's own Node from its standard input (scripts/image-check/check.sh); nothing is copied in.
// Asks every page given as an argument. 503 is right for the pages that ask the api: none runs beside this image. 500 never is, and
// "no such page" is right only for `/404` itself, for a page of something that does not exist (`nope`), and for the two app-link files,
// which wait for their settings.
let wrong = 0;
for (const page of process.argv.slice(2)) {
  const answer = await fetch(`http://127.0.0.1:4321${page}`, { redirect: 'manual' });
  const body = await answer.text();
  const mayBeMissing = page === '/404' || page.includes('nope') || page.startsWith('/.well-known/');
  const allowed = page === '/peer-request' ? [200] : mayBeMissing ? [200, 404, 503] : [200, 302, 503];
  const right = allowed.includes(answer.status);
  if (!right) wrong += 1;
  console.log(`${right ? 'ok    ' : 'WRONG '} ${answer.status} ${page} ${/<title>([^<]*)/.exec(body)?.[1] ?? ''}`);
}
process.exit(wrong === 0 ? 0 : 1);
