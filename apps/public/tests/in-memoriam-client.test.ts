// The `apps/public` → `apps/api` In Memoriam client — Story 11b.6 (AC3, AC4; code review round 1, CR1-P1).
//
// ⭐ THE PROPERTY THIS FILE EXISTS FOR: an upstream answer is sorted into the state that is TRUE of it — never into a
// neighbouring one. A 400 is the visitor's own query (the refusal state, "that request could not be read"); a 429 is
// a valid request that was throttled (⛔ not the visitor's query — the page answers 429 with the upstream
// `Retry-After`); any other refusal (401 / 403 / 404 / 405 …) is the API failing a request this page built itself, so
// it is the OUTAGE state. ⚠ The first build folded every 4xx into `'rejected'`: a throttled visitor was told their
// request could not be read, and the `Retry-After` was lost (CR1-P1).

import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchInMemoriam } from '../src/lib/in-memoriam.server.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubFetch(impl: () => Response): { urls: string[] } {
  const urls: string[] = [];
  vi.stubGlobal('fetch', async (url: URL) => {
    urls.push(String(url));
    return impl();
  });
  return { urls };
}

const OPTS = { page: 1, limit: 25, forwardedFor: '203.0.113.7' } as const;
const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

describe('fetchInMemoriam — each upstream answer lands in its own state (CR1-P1)', () => {
  it('a valid answer is returned as data (presence control)', async () => {
    const { urls } = stubFetch(() => json({ items: [{ name: 'Sita Devi' }], hasMore: false }));
    const res = await fetchInMemoriam(OPTS);
    expect(res).toEqual({ ok: true, data: { items: [{ name: 'Sita Devi' }], hasMore: false } });
    expect(urls[0]).toContain('/public-pages/in-memoriam?page=1&limit=25');
  });

  it('a 400 is the visitor\'s own query ⇒ `rejected`', async () => {
    stubFetch(() => json({ error: 'bad' }, 400));
    expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'rejected' });
  });

  it('⭐ a 429 is ⛔ NOT a refusal of the query ⇒ `throttled`, carrying the upstream Retry-After', async () => {
    stubFetch(() => json({ error: 'slow down' }, 429, { 'retry-after': '37' }));
    expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'throttled', retryAfterSeconds: 37 });
  });

  it('⭐ the smallest usable Retry-After is 1 s (the presence control for the `0` ⇒ 60 s leg below)', async () => {
    stubFetch(() => json({}, 429, { 'retry-after': '1' }));
    expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'throttled', retryAfterSeconds: 1 });
  });

  // ⭐ CR3-P5: one test per header value (a failing value no longer hides the ones after it) and the usable edge values
  // (a 5-digit hint, surrounding space, leading zeros) are asserted as ACCEPTED, beside the unusable ones.
  it.each([
    [undefined, 60],
    ['Wed, 24 Dec 2026 10:00:00 GMT', 60],
    ['-5', 60],
    ['1e3', 60],
    ['999999999', 60],
    ['0', 60],
    ['00', 60],
    ['99999', 99999],
    [' 7 ', 7],
    ['07', 7],
  ] as const)('a 429 with Retry-After %j ⇒ `throttled` with %i s', async (header, seconds) => {
    stubFetch(() => json({}, 429, header === undefined ? {} : { 'retry-after': header }));
    try {
      expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'throttled', retryAfterSeconds: seconds });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('⛔ any OTHER 4xx is the API failing a request this page built ⇒ the OUTAGE (`bad_response`), ⛔ never `rejected`', async () => {
    for (const status of [401, 403, 404, 405, 409, 413, 422]) {
      stubFetch(() => json({}, status));
      expect(await fetchInMemoriam(OPTS), String(status)).toEqual({ ok: false, reason: 'bad_response' });
      vi.unstubAllGlobals();
    }
  });

  it('a 5xx and a malformed body are the OUTAGE', async () => {
    stubFetch(() => json({}, 502));
    expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'bad_response' });
    vi.unstubAllGlobals();
    stubFetch(() => json({ items: [{ name: 'X', total: 3 }], hasMore: false }));
    expect(await fetchInMemoriam(OPTS)).toEqual({ ok: false, reason: 'bad_response' });
  });
});
