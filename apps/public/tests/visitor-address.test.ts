// Story 14.10 (AC3, AC4.1, AC4.2; `2026-12-31-766`) — the public site tells the api who the visitor is: the address Cloudflare proves,
// otherwise the one this server sees. ⛔ Never what the visitor wrote into `X-Forwarded-For` (`2026-08-21-145` item 2).

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { EDGE_AUTH_HEADER, EDGE_WARNING_INTERVAL_MS, VISITOR_ADDRESS_HEADER } from '@twt/edge';
import { captureLogger } from '@twt/logger';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const SECRET = 'a-made-up-edge-secret-0123456789abcdef';
const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const VISITOR = '203.0.113.10';
/** What `Astro.clientAddress` is behind Traefik, for everybody. */
const TRAEFIK = '172.18.0.5';
const T0 = Date.parse('2027-01-01T10:00:00.000Z');

// Each leg loads the module again, its packages included: about a second, the first time five.
vi.setConfig({ testTimeout: 30_000 });

let log: ReturnType<typeof captureLogger>;

/** The module as a server loads it: the settings are checked then. */
async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  // The logger is loaded again too: the one the module will ask is this one.
  (await import('@twt/logger')).setProcessLogger(log.logger);
  return import('../src/lib/directory.server.js');
}
const headers = (values: Record<string, string>): Headers => new Headers(values);

beforeEach(() => {
  log = captureLogger();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('buildForwardedFor — the address sent on to the api', () => {
  it('⭐ with proof, the visitor\'s whole address; two visitors are two', async () => {
    const { buildForwardedFor } = await load({ EDGE_AUTH_SECRET: SECRET });
    const from = (address: string) => buildForwardedFor(headers({ [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: address }), TRAEFIK, T0);
    expect(from(VISITOR)).toBe(VISITOR);
    expect(from('2001:db8:0:1::1')).toBe('2001:db8:0:1::1');
    expect(from(VISITOR)).not.toBe(from('198.51.100.20'));
  });

  it.each<[string, Record<string, string>]>([
    ['nothing', {}],
    ['an address without the secret', { [VISITOR_ADDRESS_HEADER]: VISITOR }],
    ['a wrong secret', { [EDGE_AUTH_HEADER]: 'another-text', [VISITOR_ADDRESS_HEADER]: VISITOR }],
    ['the secret, and no address', { [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: 'unknown' }],
    ['a false X-Forwarded-For', { 'x-forwarded-for': '10.0.0.1, 10.0.0.2' }],
  ])('⛔ %s: the address this server sees', async (_what, sent) => {
    const { buildForwardedFor } = await load({ EDGE_AUTH_SECRET: SECRET });
    expect(buildForwardedFor(headers(sent), TRAEFIK, T0)).toBe(TRAEFIK);
  });

  it('without the setting (development) nobody is believed', async () => {
    const { buildForwardedFor } = await load({ EDGE_AUTH_SECRET: undefined });
    expect(buildForwardedFor(headers({ [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: VISITOR }), TRAEFIK, T0)).toBe(TRAEFIK);
  });

  it('⭐ one warning every 10 minutes for each reason, ⛔ without an address or the secret', async () => {
    const { buildForwardedFor } = await load({ EDGE_AUTH_SECRET: SECRET });
    const noProof = headers({ [VISITOR_ADDRESS_HEADER]: VISITOR });
    const wrongProof = headers({ [EDGE_AUTH_HEADER]: 'sent-in-place-of-it', [VISITOR_ADDRESS_HEADER]: VISITOR });
    buildForwardedFor(headers({}), TRAEFIK, T0);
    buildForwardedFor(headers({ [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: VISITOR }), TRAEFIK, T0);
    expect(log.lines()).toHaveLength(0);
    for (const sent of [noProof, noProof, wrongProof, wrongProof]) buildForwardedFor(sent, TRAEFIK, T0);
    buildForwardedFor(wrongProof, TRAEFIK, T0 + EDGE_WARNING_INTERVAL_MS);
    expect(log.lines().map((line) => line['edgeReason'])).toEqual(['no_proof', 'wrong_proof', 'wrong_proof']);
    expect(log.text()).not.toMatch(/203\.0\.113|172\.18|made-up-edge|sent-in-place/);
  });

  it('⛔ neither the secret nor Cloudflare\'s header goes on to the api: only the address', async () => {
    const calls: RequestInit[] = [];
    vi.stubGlobal('fetch', async (_url: URL, init: RequestInit) => {
      calls.push(init);
      return new Response('{}', { status: 500 });
    });
    const { buildForwardedFor, fetchMemberDirectory } = await load({ EDGE_AUTH_SECRET: SECRET });
    const forwardedFor = buildForwardedFor(headers({ [EDGE_AUTH_HEADER]: SECRET, [VISITOR_ADDRESS_HEADER]: VISITOR, cookie: 'a=b' }), TRAEFIK, T0);
    await fetchMemberDirectory({ page: 1, limit: 25, forwardedFor });
    expect(calls.map((init) => init.headers)).toEqual([{ accept: 'application/json', 'x-forwarded-for': VISITOR }]);
  });
});

describe('the setting EDGE_AUTH_SECRET', () => {
  const PRODUCTION = { NODE_ENV: 'production', PUBLIC_API_ORIGIN: 'http://api:3000' };

  it.each([undefined, '', 'x'.repeat(31)])('⛔ in production %j stops the page and names the setting', async (value) => {
    await expect(load({ ...PRODUCTION, EDGE_AUTH_SECRET: value })).rejects.toThrow('EDGE_AUTH_SECRET');
  });

  it('control: 32 characters load; in development it may be missing', async () => {
    await expect(load({ ...PRODUCTION, EDGE_AUTH_SECRET: 'x'.repeat(32) })).resolves.toBeDefined();
    await expect(load({ NODE_ENV: 'development', EDGE_AUTH_SECRET: undefined })).resolves.toBeDefined();
  });
});

// ── Every page asks the helper ───────────────────────────────────────────────────────────────────

/** Comments out: a page's comments may talk about the address. */
const withoutComments = (text: string): string =>
  text.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

/** Uses of the connection's address that do not go through the helper. */
function usedDirectly(text: string): number {
  const code = withoutComments(text);
  const handedOver = code
    // Handed to the helper, together with the headers of the SAME request.
    .replace(/\bbuildForwardedFor\(\s*Astro\.request\.headers,\s*Astro\.clientAddress,?\s*\)/g, '')
    .replace(/\bbuildForwardedFor\(\s*request\.headers,\s*clientAddress,?\s*\)/g, '')
    // An endpoint takes it out of its context to hand it over.
    // ⛔ Under its own name only: under another one (`clientAddress: ip`) the uses could not be found.
    .replace(/=\s*(?:async\s*)?\(\{(?![^{}()]*clientAddress\s*:)[^{}()]*\}\)\s*=>/g, '');
  return handedOver.match(/clientAddress/g)?.length ?? 0;
}

const sources = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(astro|ts)$/.test(file))
  .map((file) => ({ file, text: readFileSync(`${SRC}${file}`, 'utf8') }));

describe('every use of the connection\'s address goes through the helper', () => {
  it('⭐ in the four pages and the photo endpoint, and nowhere else', () => {
    const asks = sources.filter(({ file, text }) => file !== 'lib/directory.server.ts' && /\bbuildForwardedFor\(/.test(withoutComments(text)));
    expect(asks.map(({ file }) => file).sort()).toEqual([
      'pages/in-memoriam.astro',
      'pages/members.astro',
      'pages/sahyog-vivran/[driveToken].astro',
      'pages/sahyog-vivran/[driveToken]/memorial-photo.ts',
      'pages/sahyog.astro',
    ]);
    // The helper's own file holds the name as its parameter.
    const direct = sources.filter(({ file }) => file !== 'lib/directory.server.ts').filter(({ text }) => usedDirectly(text) > 0);
    expect(direct.map(({ file }) => file)).toEqual([]);
  });

  it.each([
    ['a page that sends it on itself', 'fetchX({ forwardedFor: Astro.clientAddress });'],
    ['a page that uses it beside the helper', 'const f = buildForwardedFor(Astro.request.headers, Astro.clientAddress); log(Astro.clientAddress);'],
    ['the helper without the request\'s headers', 'buildForwardedFor(new Headers(), Astro.clientAddress);'],
    ['an endpoint that sends it on itself', 'export const GET: APIRoute = async ({ clientAddress }) => send(clientAddress);'],
    ['an endpoint that names it otherwise', 'export const GET = async ({ clientAddress: ip }) => send(ip);'],
    ['one that names it otherwise', 'const { clientAddress: a } = Astro; send(a);'],
  ])('⛔ caught: %s', (_what, text) => {
    expect(usedDirectly(text)).toBeGreaterThan(0);
  });

  it.each([
    ['a page that hands it over', 'const f = buildForwardedFor(Astro.request.headers, Astro.clientAddress);'],
    ['an endpoint that hands it over', 'export const GET: APIRoute = async ({ params, request, clientAddress }) => {\n  send(buildForwardedFor(request.headers, clientAddress));\n};'],
    ['a comment', '// Astro.clientAddress ONLY\n/* clientAddress */ <!-- clientAddress -->'],
  ])('control, let through: %s', (_what, text) => {
    expect(usedDirectly(text)).toBe(0);
  });

  it('⛔ the names of the two headers stand in @twt/edge only', () => {
    for (const name of [EDGE_AUTH_HEADER, VISITOR_ADDRESS_HEADER]) {
      expect(sources.filter(({ text }) => withoutComments(text).toLowerCase().includes(name)).map(({ file }) => file)).toEqual([]);
    }
  });
});
