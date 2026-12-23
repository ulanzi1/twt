// Story 3.19b (Task 1.3; Decision `2026-12-23-620`, `-621` DL1 A, DL2 A) — `vyawasthaShulkHomeCards` on the MEMBER AUTH client:
// GET /member/vyawastha-shulk/home-cards with the bearer, the caller's AbortSignal passed through, and the `.strict()` body — a new
// key THROWS (the frozen key set; the phone reads a throw as "no answer" and shows no fee card).

import { describe, expect, it } from 'vitest';

import { createMemberAuthClient } from '../src/index';

function fakeFetch(body: unknown) {
  const calls: { url: string; method: string; headers: Record<string, string>; signal: AbortSignal | undefined }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, signal: init.signal ?? undefined });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('createMemberAuthClient — vyawasthaShulkHomeCards (Story 3.19b)', () => {
  it('GET /api/v1/member/vyawastha-shulk/home-cards with the bearer and the signal; the body parses', async () => {
    const { calls, impl } = fakeFetch({ feeCards: false });
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const ac = new AbortController();
    expect(await c.vyawasthaShulkHomeCards(ac.signal)).toEqual({ feeCards: false });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual(['GET https://api.test/api/v1/member/vyawastha-shulk/home-cards']);
    expect(calls[0]!.headers['authorization']).toBe('Bearer tok');
    expect(calls[0]!.signal).toBe(ac.signal);
  });

  it('a body with an extra key is REFUSED (the key set is frozen)', async () => {
    const { impl } = fakeFetch({ feeCards: true, reason: 'x' });
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.vyawasthaShulkHomeCards()).rejects.toThrow();
  });

  it('a non-boolean feeCards is REFUSED', async () => {
    const { impl } = fakeFetch({ feeCards: 'true' });
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.vyawasthaShulkHomeCards()).rejects.toThrow();
  });
});
