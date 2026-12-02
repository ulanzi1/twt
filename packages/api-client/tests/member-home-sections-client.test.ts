// Story 12.4 (Task 2.3; QE10) — `memberHomeSections` on the MEMBER AUTH client (⛔ the offers client): GET /member/home-sections with the
// bearer, the caller's AbortSignal passed through, and the `.strict()` body — a new key THROWS (the frozen key set).

import { describe, expect, it } from 'vitest';

import { createMemberAuthClient, createMemberOffersClient } from '../src/index';

function fakeFetch(body: unknown) {
  const calls: { url: string; method: string; headers: Record<string, string>; signal: AbortSignal | undefined }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, signal: init.signal ?? undefined });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('createMemberAuthClient — memberHomeSections (Story 12.4)', () => {
  it('GET /api/v1/member/home-sections with the bearer and the signal; the body parses', async () => {
    const { calls, impl } = fakeFetch({ offers: false });
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const ac = new AbortController();
    expect(await c.memberHomeSections(ac.signal)).toEqual({ offers: false });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual(['GET https://api.test/api/v1/member/home-sections']);
    expect(calls[0]!.headers['authorization']).toBe('Bearer tok');
    expect(calls[0]!.signal).toBe(ac.signal);
  });

  it('a body with an extra key is REFUSED (the key set is frozen — the phone reads it as no answer)', async () => {
    const { impl } = fakeFetch({ offers: true, reason: 'x' });
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.memberHomeSections()).rejects.toThrow();
  });

  it('the offers client has NO home-sections method (the gate sits in front of it, never on it)', () => {
    const offers = createMemberOffersClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok' }) as unknown as Record<string, unknown>;
    expect(offers['memberHomeSections']).toBeUndefined();
    expect(Object.keys(offers).some((k) => /home/i.test(k))).toBe(false);
  });
});
