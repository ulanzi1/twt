// Story 14.10 (AC2.4, AC1) — who reads the visitor's address in apps/api, and what for. DB-free.
//
// A limit counts by `visitorKey(request.ip)`, where one IPv6 connection is one visitor (DL3); a record keeps the whole address. A new
// reader fails here until somebody has written down which of the two it is. What this does NOT prove: that the address is right; that is
// `tests/integration/visitor-address.spec.ts`.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { EDGE_AUTH_HEADER, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

interface Reads {
  /** Places that count: `visitorKey(request.ip)`. */
  readonly counts: number;
  /** Places that use the whole address. */
  readonly whole: number;
}

const READERS: Readonly<Record<string, Reads & { readonly why: string }>> = {
  'plugins/rate-limit/index.ts': { counts: 3, whole: 1, why: 'counts: the general limit, a session, a member; whole: the audit line of a refusal' },
  'modules/step-up/index.ts': { counts: 1, whole: 0, why: 'counts: the step-up codes, with the staff id' },
  'modules/auth/member/otp-rate-limit.ts': { counts: 5, whole: 1, why: 'counts: where no number, member or claim is known; whole: the audit line of a refusal' },
  'modules/public-pages/handlers.ts': { counts: 3, whole: 0, why: 'counts: the signs of somebody copying the public lists' },
  'plugins/security-headers/index.ts': { counts: 0, whole: 1, why: 'whole: the audit line of the honeypot' },
  'modules/auth/admin/admin-auth.handlers.ts': { counts: 0, whole: 2, why: 'whole: Turnstile is told the address' },
  'modules/surveys/member-handlers.ts': { counts: 0, whole: 1, why: 'whole: Turnstile is told the address' },
  'modules/member-moderation-appeals/handlers.ts': { counts: 0, whole: 1, why: 'whole: Turnstile is told the address' },
  'modules/helpdesk/member-handlers.ts': { counts: 0, whole: 1, why: 'whole: Turnstile is told the address' },
};

/** Comments out, line by line; a `//` inside a text such as an address (`https://`) stays. */
const withoutComments = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

function readsIn(text: string): Reads {
  const code = withoutComments(text);
  const counts = code.match(/\bvisitorKey\(\s*(?:request|req)\.ip\s*\)/g)?.length ?? 0;
  const all =
    (code.match(/\b(?:request|req|r)\??\.ips?\b/g)?.length ?? 0) +
    // The connection's own address, whatever the object is called.
    (code.match(/\??\.remoteAddress\b/g)?.length ?? 0) +
    // Taken apart: `const { ip } = request`, or in a handler's parameter.
    (code.match(/\{[^{}]*\bips?\b[^{}]*\}\s*(?:=\s*(?:request|req)\b|:\s*FastifyRequest\b)/g)?.length ?? 0);
  return { counts, whole: all - counts };
}

/** Everything wrong between what the files read and the list above. */
function problems(files: Readonly<Record<string, string>>, listed: Readonly<Record<string, Reads>>): string[] {
  const found: string[] = [];
  for (const [file, text] of Object.entries(files)) {
    const { counts, whole } = readsIn(text);
    const { counts: c, whole: w } = listed[file] ?? { counts: 0, whole: 0 };
    if (counts !== c || whole !== w) found.push(`${file}: counts ${String(counts)}, whole ${String(whole)}; listed are ${String(c)} and ${String(w)}`);
  }
  for (const file of Object.keys(listed)) if (!(file in files)) found.push(`${file}: listed, and not there`);
  return found;
}

const sources = (): Record<string, string> =>
  Object.fromEntries(
    readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.ts'))
      .map((file) => [file, readFileSync(`${SRC}${file}`, 'utf8')]),
  );

describe('who reads the address of a request', () => {
  it('⭐ every reader is listed, with what it reads it for', () => {
    const files = sources();
    expect(Object.keys(files).length).toBeGreaterThan(200);
    expect(problems(files, READERS)).toEqual([]);
  });

  it.each([
    ['in a handler', 'const key = request.ip;'],
    ['as an argument', 'limit({ by: `${id}|${req.ip}` });'],
    ['from the connection', 'log(request.socket.remoteAddress); '],
    ['from the connection below', 'log(request.raw.socket.remoteAddress); '],
    ['from the connection, asked carefully', 'log(request.raw?.socket?.remoteAddress);'],
    ['from the connection, by its older name', 'log(request.raw.connection.remoteAddress);'],
    ['under a short name', 'keyGenerator: (r) => r.ip,'],
    ['the whole list', 'const all = request.ips;'],
    ['taken apart', 'const { ip, url } = request;'],
    ['taken apart in a parameter', 'const h = ({ ip }: FastifyRequest) => ip;'],
    ['through the key', 'const key = visitorKey(request.ip);'],
    ['after an address in a text', "const a = 'https://x.example'; use(request.ip);"],
  ])('⛔ a new reader is caught: %s', (_what, text) => {
    expect(problems({ 'modules/new.ts': text }, {})).toHaveLength(1);
  });

  it.each([
    ['a comment', '// keyed on `request.ip`\n/** `request.ip` */\n  * nothing\nconst a = 1; // request.ip'],
    ['another field', 'const a = request.id; const b = request.ipAddress; const c = row.ip;'],
    ['something else taken apart', 'const { ip } = row; const { id } = request;'],
  ])('control: %s is let through', (_what, text) => {
    expect(problems({ 'modules/new.ts': text }, {})).toEqual([]);
  });

  it('a listed file is let through as it is listed, ⛔ not with one reader more', () => {
    const listed = { 'a.ts': { counts: 1, whole: 1 } };
    const text = 'by(visitorKey(request.ip)); record(request.ip);';
    expect(problems({ 'a.ts': text }, listed)).toEqual([]);
    expect(problems({ 'a.ts': `${text} by(request.ip);` }, listed)).toHaveLength(1);
    expect(problems({}, listed)).toEqual(['a.ts: listed, and not there']);
  });
});

it('⛔ the names of the two headers stand in @twt/edge only, and nobody here reads `X-Forwarded-For`', () => {
  const inCode = (name: string): string[] =>
    Object.entries(sources())
      .filter(([, text]) => withoutComments(text).toLowerCase().includes(name))
      .map(([file]) => file);
  expect(inCode(EDGE_AUTH_HEADER)).toEqual([]);
  expect(inCode(VISITOR_ADDRESS_HEADER)).toEqual([]);
  // The one place that WRITES it, where `request.ip` reads it.
  expect(inCode('x-forwarded-for')).toEqual(['plugins/visitor-address/index.ts']);
});
