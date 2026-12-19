// Story 11b.5c (MC1 / MC7) — `memberDriveMemorial`: a GET (⛔ never the POST default) to the drive's OWN memorial sub-route, with
// the member bearer and the token URI-encoded; the reply parsed by the `.strict()` contract (an unknown key throws).

import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { ApiError, createMemberAuthClient } from '../src/index';

function fakeFetch(responses: { status: number; body?: unknown }[]) {
  const calls: { url: string; method: string; headers: Record<string, string> }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string> });
    const r = responses.shift()!;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('memberDriveMemorial (Story 11b.5c)', () => {
  it('GETs /member/drive-detail/:token/memorial with the bearer and returns the parsed reply', async () => {
    const memorial = { words: ['Words'], photo: null, kinship: [] };
    const { calls, impl } = fakeFetch([
      { status: 200, body: { familyMemorial: memorial, photoVersion: null } },
      { status: 200, body: { familyMemorial: null, photoVersion: null } },
    ]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test/', getAccessToken: () => 'tok', fetchImpl: impl });
    expect(await c.memberDriveMemorial('a/b c')).toEqual({ familyMemorial: memorial, photoVersion: null });
    expect(await c.memberDriveMemorial('tok-2')).toEqual({ familyMemorial: null, photoVersion: null });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual([
      'GET https://api.test/api/v1/member/drive-detail/a%2Fb%20c/memorial',
      'GET https://api.test/api/v1/member/drive-detail/tok-2/memorial',
    ]);
    for (const call of calls) expect(call.headers['authorization']).toBe('Bearer tok');
  });

  it('an unknown key in the reply is a contract violation — the `.strict()` parse throws a ZodError (⛔ not just any rejection)', async () => {
    const { impl } = fakeFetch([{ status: 200, body: { familyMemorial: null, photoVersion: null, extra: 1 } }]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.memberDriveMemorial('t')).rejects.toBeInstanceOf(ZodError);
  });

  it('a drive ⛔ not visible to this member ⇒ ApiError 404 `memorial.not_found`', async () => {
    const { impl } = fakeFetch([{ status: 404, body: { error: { code: 'memorial.not_found', message: 'Not found', request_id: 'r' } } }]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const err = await c.memberDriveMemorial('t').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 404, code: 'memorial.not_found' });
  });
});
