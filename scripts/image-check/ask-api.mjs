// Story 14.9 (AC8) — read by the api image's own Node from its standard input (scripts/image-check/check.sh); nothing is copied in.
// A wrong password must be answered 401. With a signing key that has no version it was 500 (F21).
const origin = 'http://127.0.0.1:3000/api/v1';
const answer = await fetch(`${origin}/auth/login`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://admin.example.org' },
  body: JSON.stringify({ email: 'nobody@example.org', password: 'not-the-password' }),
});
console.log(`a staff sign-in with a wrong password: ${answer.status} ${(await answer.text()).slice(0, 200)}`);
process.exit(answer.status === 401 ? 0 : 1);
