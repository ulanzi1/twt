// Story 14.9 (AC8) — read by the public image's own Node from its standard input (scripts/image-check/check.sh); nothing is copied in.
// Asks every page given as an argument. 503 is right for the pages that ask the api: none runs beside this image. 500 never is.
let wrong = 0;
for (const page of process.argv.slice(2)) {
  const answer = await fetch(`http://127.0.0.1:4321${page}`, { redirect: 'manual' });
  const body = await answer.text();
  const right = page === '/peer-request' ? answer.status === 200 : answer.status < 500 || answer.status === 503;
  if (!right) wrong += 1;
  console.log(`${right ? 'ok    ' : 'WRONG '} ${answer.status} ${page} ${/<title>([^<]*)/.exec(body)?.[1] ?? ''}`);
}
process.exit(wrong === 0 ? 0 : 1);
