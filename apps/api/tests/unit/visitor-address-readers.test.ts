// Story 14.10 (AC2.4, AC1) — who reads the visitor's address in apps/api, and what for. DB-free.
//
// A limit counts by `visitorKey(request.ip)`, where one IPv6 connection is one visitor (DL3); a record keeps the whole address. A new
// reader fails here until somebody has written down which of the two it is. What this does NOT prove: that the address is right; that is
// `tests/integration/visitor-address.spec.ts`.

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { EDGE_AUTH_HEADER, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import ts from 'typescript';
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

// The code is PARSED, not searched: a `*/*` inside a text hides nothing, and no name of a variable decides what counts as a request.
const parse = (text: string): ts.SourceFile => ts.createSourceFile('read.ts', text, ts.ScriptTarget.Latest, true);

/** The file without its comments. */
const withoutComments = (text: string): string => ts.createPrinter({ removeComments: true }).printFile(parse(text));

const isAddressName = (node: ts.Node | undefined): boolean =>
  node !== undefined && (ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && /^(ips?|remoteAddress)$/.test(node.text);

/** A key as written in a pattern: `ip`, `'ip'` or `['ip']`. */
const isAddressKey = (name: ts.Node | undefined): boolean =>
  isAddressName(name !== undefined && ts.isComputedPropertyName(name) && ts.isStringLiteralLike(name.expression) ? name.expression : name);

/** `({ ip } = x)`: an object on the left of `=` takes it apart too. */
const takenApartByAssignment = (node: ts.Node): boolean =>
  ts.isBinaryExpression(node) &&
  node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
  ts.isObjectLiteralExpression(node.left) &&
  node.left.properties.some((property) => isAddressKey(property.name));

/**
 * `x.ip`, `x['ip']`, `const { ip } = x`, `({ ip }) => …`, `({ ip } = x)`: on ANY object, since a request may be called anything. So a
 * row's `ip` is listed here too. `hits[ip]` reads no address: the name there is a variable.
 */
const readsAddress = (node: ts.Node): boolean =>
  (ts.isPropertyAccessExpression(node) && isAddressName(node.name)) ||
  (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression) && isAddressName(node.argumentExpression)) ||
  (ts.isBindingElement(node) && ts.isObjectBindingPattern(node.parent) && isAddressKey(node.propertyName ?? node.name)) ||
  takenApartByAssignment(node);

/** `visitorKey(x.ip)`. */
const countsBy = (node: ts.Node): boolean => {
  if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression) || node.expression.text !== 'visitorKey') return false;
  const [first] = node.arguments;
  return first !== undefined && ts.isPropertyAccessExpression(first) && first.name.text === 'ip';
};

function readsIn(text: string): Reads {
  let all = 0;
  let counts = 0;
  const walk = (node: ts.Node): void => {
    if (readsAddress(node)) all += 1;
    if (countsBy(node)) counts += 1;
    ts.forEachChild(node, walk);
  };
  walk(parse(text));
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
    ['after `*/*` in a text, before a comment', "const a = '*/*'; use(request.ip); /** the end */"],
    ['taken apart where the type comes from elsewhere', 'const o = { keyGenerator: ({ ip }) => ip };'],
    ['under a name with a low line', 'const key = _request.ip;'],
    ['under another name', 'const k = (incoming) => incoming.ip;'],
    ['taken apart from another name', 'const { ip } = incoming;'],
    ['asked for by its name in a text', "const key = request['ip'];"],
    ['taken apart by an assignment', 'let ip; ({ ip } = request);'],
    ['taken apart under a computed name', "const { ['ip']: a } = request;"],
  ])('⛔ a new reader is caught: %s', (_what, text) => {
    expect(problems({ 'modules/new.ts': text }, {})).toHaveLength(1);
  });

  it.each([
    ['a comment', '// keyed on `request.ip`\n/** `request.ip` */\n  * nothing\nconst a = 1; // request.ip'],
    ['another field', 'const a = request.id; const b = request.ipAddress; const ip = row.address;'],
    ['something else taken apart, and a key written', 'const { id } = request; audit({ ip: row.address });'],
    ['a variable used as an index', 'hits[ip] += 1; const b = buckets[ips];'],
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
