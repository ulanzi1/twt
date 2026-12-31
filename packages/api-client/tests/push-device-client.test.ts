// Story 5.15 (AC 4, 16) — the one call that sends this phone's address, and what is left of the address when it fails.
import { describe, expect, it, vi } from 'vitest';

import { createMemberAuthClient } from '../src/index.js';

const ADDRESS = 'fcm-address-SECRET';
const client = (answer: () => Promise<Response>) => {
  const fetchImpl = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => answer());
  return { fetchImpl, api: createMemberAuthClient({ baseUrl: 'https://api.example', getAccessToken: () => 'bearer', fetchImpl: fetchImpl as unknown as typeof fetch }) };
};
const json = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('registerPushDevice', () => {
  it('sends the platform and the address, as the signed-in member', async () => {
    const { api, fetchImpl } = client(json(201, { status: 'registered', platform: 'android' }));
    await expect(api.registerPushDevice({ platform: 'android', token: ADDRESS })).resolves.toEqual({ status: 'registered', platform: 'android' });
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect([url, init.method, init.body]).toEqual(['https://api.example/api/v1/member/device-tokens', 'POST', JSON.stringify({ platform: 'android', token: ADDRESS })]);
    expect(init.headers).toMatchObject({ authorization: 'Bearer bearer' });
  });

  it.each<[string, () => Promise<Response>]>([
    ['refused', json(400, { error: { code: 'request.invalid', message: 'Invalid' } })],
    ['answered with something else', json(200, { nonsense: true })],
    ['no internet', () => Promise.reject(new TypeError('Network request failed'))],
  ])('⛔ the address is not in the error when it is %s', async (_what, answer) => {
    const error: unknown = await client(answer).api.registerPushDevice({ platform: 'android', token: ADDRESS }).then(() => null, (e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    const e = error as Error & Record<string, unknown>;
    expect(`${String(e)} ${e.stack} ${JSON.stringify(Object.fromEntries(Object.getOwnPropertyNames(e).map((k) => [k, e[k]])))}`).not.toContain('SECRET');
  });
});
