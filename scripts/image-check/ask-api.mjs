// Story 14.9 (AC8) — read by the api image's own Node from its standard input (scripts/image-check/check.sh); nothing is copied in.
const origin = 'http://127.0.0.1:3000/api/v1';

/** A staff sign-in with a wrong password, as it comes through Cloudflare (`from`, with the proof), or with headers of its own. */
async function signIn(headers) {
  const answer = await fetch(`${origin}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://admin.example.org', ...headers },
    body: JSON.stringify({ email: 'nobody@example.org', password: 'not-the-password' }),
  });
  return { status: answer.status, text: (await answer.text()).slice(0, 200) };
}
let wrong = 0;
function expect(what, seen, right) {
  const ok = JSON.stringify(seen) === JSON.stringify(right);
  if (!ok) wrong += 1;
  console.log(`${ok ? 'ok    ' : 'WRONG '} ${what}: ${seen.join(' ')}${ok ? '' : ` (right: ${right.join(' ')})`}`);
}

// Story 14.10 (AC6.1) — each visitor has a count of their own. The secret is the one this container was started with.
const proven = (address) => ({ 'x-twt-edge-auth': process.env.EDGE_AUTH_SECRET, 'cf-connecting-ip': address });

// A wrong password must be answered 401. With a signing key that has no version it was 500 (F21). A visitor of its own.
const first = await signIn(proven('192.0.2.77'));
expect(`a staff sign-in with a wrong password (${first.text})`, [first.status], [401]);

const LIMIT = 10; // LOGIN_RATE_MAX, which compose.yaml does not set
const TOO_MANY = [...new Array(LIMIT).fill(401), 429];
const each = async (headersOf) => {
  const seen = [];
  for (let n = 0; n <= LIMIT; n += 1) seen.push((await signIn(headersOf(n))).status);
  return seen;
};
expect('visitor A, one sign-in too many', await each(() => proven('203.0.113.10')), TOO_MANY);
expect('visitor B, in the same minute', [(await signIn(proven('198.51.100.20'))).status], [401]);
// ⛔ Not in `X-Forwarded-For`: this script runs inside the container, so it is the direct caller, the one that is believed.
expect('without the proof, a new false address each time', await each((n) => ({ 'cf-connecting-ip': `10.0.0.${n}` })), TOO_MANY);
process.exit(wrong === 0 ? 0 : 1);
