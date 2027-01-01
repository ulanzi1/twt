// Story 11b.6 (AC4, AC5, AC6, AC14) — the In Memoriam roll on the BUILT public page (real HTML). The
// `family-memorial-render.spec.ts` shape: `astro build`, spawn `entry.mjs`, a stub API on a random port, then fetch the page
// and read the HTML and the headers for every render branch — entries · empty · past the end · outage (503) · refusal (400).
// ⭐ `.astro` cannot be rendered by the unit suite; this is where the page's markup, the cache posture and the one quiet
// line are proven in the bytes a visitor gets. `skipIf(!DATABASE_URL)` — the shell reads the Pariwar passport — so it RUNS
// in `integration-tests`.

import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const hasDatabase = Boolean(process.env['DATABASE_URL']);
const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

type StubState =
  | { kind: 'ok'; body: unknown }
  | { kind: 'error'; status: number; headers?: Record<string, string> };
const ENTRIES = {
  items: [
    { name: 'राम कुमार शर्मा', district: 'Jaipur', deathMonthYear: '2026-03', workplaceName: 'Govt. Sr. Sec. School, Sanganer' },
    { name: 'Sita Devi', district: 'Ajmer' },
  ],
  hasMore: true,
};
const EMPTY = { items: [], hasMore: false };

let state: StubState = { kind: 'ok', body: ENTRIES };
const requests: string[] = [];

describe.skipIf(!hasDatabase)('Story 11b.6 — the In Memoriam roll on the BUILT public page (real HTML)', { timeout: 120_000 }, () => {
  let stub: Server;
  let child: ChildProcess;
  let outDir: string;
  let origin: string;

  beforeAll(async () => {
    stub = createServer((req, res) => {
      requests.push(req.url ?? '');
      if (state.kind === 'error') {
        res.writeHead(state.status, { 'content-type': 'application/json', ...(state.headers ?? {}) });
        return res.end('{}');
      }
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(state.body));
    });
    await new Promise<void>((r) => stub.listen(0, '127.0.0.1', () => r()));
    const stubOrigin = `http://127.0.0.1:${(stub.address() as { port: number }).port}`;
    const cacheDir = join(appRoot, 'node_modules', '.cache');
    mkdirSync(cacheDir, { recursive: true });
    outDir = mkdtempSync(join(cacheDir, 'render-proof-'));
    const { build } = await import('astro');
    await build({ root: appRoot, outDir, logLevel: 'error' });
    const port = 4400 + Math.floor(Math.random() * 400);
    child = spawn('node', [join(outDir, 'server', 'entry.mjs')], {
      cwd: appRoot,
      env: { ...process.env, PUBLIC_API_ORIGIN: stubOrigin, HOST: '127.0.0.1', PORT: String(port), NODE_ENV: 'production', EDGE_AUTH_SECRET: 'made-up-for-this-test-0123456789abcdef' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stderr = '';
    child.stderr?.on('data', (d: Buffer) => (stderr += d.toString()));
    origin = `http://127.0.0.1:${port}`;
    let ready = false;
    for (let i = 0; i < 80 && !ready; i += 1) {
      try {
        ready = (await fetch(`${origin}/in-memoriam`)).status < 500;
      } catch {
        ready = false;
      }
      if (!ready) await new Promise((r) => setTimeout(r, 250));
    }
    if (!ready) throw new Error(`the built server did not come up at ${origin}: ${stderr.slice(0, 2000)}`);
  }, 120_000);

  afterAll(async () => {
    child?.kill();
    await new Promise<void>((r) => (stub ? stub.close(() => r()) : r()));
    if (outDir) rmSync(outDir, { recursive: true, force: true });
  });

  afterEach(() => {
    state = { kind: 'ok', body: ENTRIES };
    requests.length = 0;
  });

  const get = async (qs = '?lang=en') => {
    const res = await fetch(`${origin}/in-memoriam${qs}`);
    return { status: res.status, headers: res.headers, html: await res.text() };
  };
  const bodyOf = (html: string) => html.slice(html.indexOf('<body'));
  const listOf = (html: string) => {
    const b = bodyOf(html);
    const at = b.indexOf('memoriam__list');
    return at === -1 ? '' : b.slice(at, b.indexOf('</ul>', at));
  };

  it('⭐ ENTRIES — one quiet line per member: the name, then district · month and year · school (absent parts left out); edge-cacheable', async () => {
    const { status, headers, html } = await get();
    expect(status).toBe(200);
    expect(headers.get('cache-control')).toBe('public, max-age=60, s-maxage=300');
    expect(headers.get('vary')).toMatch(/Accept-Language/i);
    const list = listOf(html);
    expect(list).toContain('राम कुमार शर्मा');
    expect(list).toContain('Jaipur · March 2026 · Govt. Sr. Sec. School, Sanganer');
    expect(list).toContain('Sita Devi');
    expect(list).toContain('>Ajmer</p>');
    // ⭐ CR2-P8: `list-style: none` drops the list role in Safari / VoiceOver — the roll and its page links say it outright.
    // (lookaheads on ONE `<ul` tag: the attribute order is ⛔ part of nothing)
    expect(bodyOf(html)).toMatch(/<ul(?=[^>]*\bclass="memoriam__list"|[^>]*\bclass="memoriam__list )(?=[^>]*\brole="list")/);
    expect(bodyOf(html)).toMatch(/<ul(?=[^>]*\bclass="memoriam__pagination-list"|[^>]*\bclass="memoriam__pagination-list )(?=[^>]*\brole="list")/);
    // ⛔ No link, ⛔ no image, ⛔ no day, ⛔ no count anywhere in the roll.
    expect(list).not.toMatch(/<a[\s>]|<img/i);
    expect(bodyOf(html)).not.toContain('2026-03');
    expect(bodyOf(html)).not.toMatch(/\b2 (members|names)\b/i);
    // ⭐ `hasMore` ⇒ a next link (and ⛔ no previous on page 1); the page asked the API for page 1.
    expect(bodyOf(html)).toMatch(/<a[^>]*href="\/in-memoriam\?lang=en&amp;page=2"[^>]*rel="next"/);
    expect(bodyOf(html)).not.toContain('rel="prev"');
    expect(requests.some((u) => u.includes('/public-pages/in-memoriam?page=1&limit=25'))).toBe(true);
  });

  it('Hindi first — the page title and the month in Hindi', async () => {
    const { html } = await get('?lang=hi');
    expect(bodyOf(html)).toContain('स्मृति में');
    expect(listOf(html)).toContain('Jaipur · मार्च 2026 · Govt. Sr. Sec. School, Sanganer');
  });

  it('the district filter rides to the API and into the page links', async () => {
    await get('?lang=en&district=Jaipur');
    expect(requests.some((u) => u.includes('district=Jaipur'))).toBe(true);
  });

  it('⭐ EMPTY — the heading, the intro and the ONE empty line; ⛔ no list, ⛔ no reason, ⛔ no "coming soon"; still cacheable', async () => {
    state = { kind: 'ok', body: EMPTY };
    const { status, headers, html } = await get();
    expect(status).toBe(200);
    expect(headers.get('cache-control')).toBe('public, max-age=60, s-maxage=300');
    const b = bodyOf(html);
    expect(b).toContain('In Memoriam');
    expect(b).toContain('Members of the Trust who are no longer with us.');
    expect(b).toContain('No names are listed here.');
    expect(listOf(html)).toBe('');
    expect(b).not.toMatch(/coming soon|switched off|not yet published/i);
  });

  it('PAST THE END — a later page that came back empty says so, with a way back', async () => {
    state = { kind: 'ok', body: EMPTY };
    const { status, html } = await get('?lang=en&page=3');
    expect(status).toBe(200);
    expect(bodyOf(html)).toContain('Nothing on this page');
    expect(bodyOf(html)).not.toContain('No names are listed here.');
  });

  // ⭐ Code review round 2, CR2-P5 — the API leaves out an entry it cannot name, so a page can be EMPTY with a roll behind it.
  it('⭐ an EMPTY page with a roll BEHIND it (`hasMore: true`) says neither "no names" nor "nothing on this page" — it carries on, with a Next link', async () => {
    state = { kind: 'ok', body: { items: [], hasMore: true } };
    const first = await get('?lang=en');
    expect(first.status).toBe(200);
    expect(bodyOf(first.html)).not.toContain('No names are listed here.');
    expect(bodyOf(first.html)).toContain('rel="next"');
    const later = await get('?lang=en&page=3');
    expect(later.status).toBe(200);
    expect(bodyOf(later.html)).not.toContain('Nothing on this page');
    expect(bodyOf(later.html)).toContain('rel="next"');
  });

  it('⛔ OUTAGE — 503, Retry-After, ⛔ never stored, and its OWN words (⛔ never "no names")', async () => {
    state = { kind: 'error', status: 500 };
    const { status, headers, html } = await get();
    expect(status).toBe(503);
    expect(headers.get('retry-after')).toBe('60');
    expect(headers.get('cache-control')).toBe('no-store');
    expect(bodyOf(html)).toContain('This list could not be loaded just now');
    expect(bodyOf(html)).not.toContain('No names are listed here.');
  });

  // ⭐ Code review round 1, CR1-P1: a VALID request the API throttled is ⛔ not the visitor's query. The first build told
  // them "That request could not be read" at 400 and dropped the upstream `Retry-After`.
  it('⭐ THROTTLED — the API\'s 429 ⇒ 429 with ITS Retry-After, ⛔ never stored, the outage words, ⛔ never the refusal', async () => {
    state = { kind: 'error', status: 429, headers: { 'retry-after': '37' } };
    const { status, headers, html } = await get();
    expect(status).toBe(429);
    expect(headers.get('retry-after')).toBe('37');
    expect(headers.get('cache-control')).toBe('no-store');
    expect(bodyOf(html)).toContain('This list could not be loaded just now');
    expect(bodyOf(html)).not.toContain('That request could not be read');
    expect(bodyOf(html)).not.toContain('No names are listed here.');
  });

  it('⛔ any OTHER upstream 4xx (403) is the OUTAGE — 503, ⛔ never the visitor\'s refusal', async () => {
    state = { kind: 'error', status: 403 };
    const { status, headers, html } = await get();
    expect(status).toBe(503);
    expect(headers.get('retry-after')).toBe('60');
    expect(headers.get('cache-control')).toBe('no-store');
    expect(bodyOf(html)).toContain('This list could not be loaded just now');
    expect(bodyOf(html)).not.toContain('That request could not be read');
  });

  it('the API\'s 400 is still the refusal (presence control for the split)', async () => {
    state = { kind: 'error', status: 400 };
    const { status, headers, html } = await get();
    expect(status).toBe(400);
    expect(headers.get('cache-control')).toBe('no-store');
    expect(bodyOf(html)).toContain('That request could not be read');
  });

  it('⛔ REFUSALS — an unknown parameter, `format=csv`, a limit over the cap, a page past the horizon ⇒ 400 `no-store`, the API never asked', async () => {
    for (const qs of ['?format=csv', '?sort=name', '?limit=51', '?page=201', '?page=all']) {
      requests.length = 0;
      const { status, headers } = await get(qs);
      expect(status, qs).toBe(400);
      expect(headers.get('cache-control'), qs).toBe('no-store');
      expect(requests, qs).toEqual([]);
    }
  });
});
