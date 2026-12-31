// Story 7.18 (AC8) — what this app sends the server about an account. ⛔ Dropped, nothing else would fail: the server would keep the question to itself,
// and a family with two accounts at one bank could never send a statement.
import { describe, expect, it } from 'vitest';

import { createMemberAuthClient } from '../src/index';

function fakeFetch() {
  const urls: string[] = [];
  const impl = (async (url: string) => {
    urls.push(url);
    return new Response(JSON.stringify({ error: { code: 'x', message: 'x' } }), { status: 503, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { urls, client: createMemberAuthClient({ baseUrl: 'https://api.example', fetchImpl: impl, getAccessToken: async () => 't' }) };
}

describe('the family’s statement calls', () => {
  it('asks the console for the accounts', async () => {
    const { urls, client } = fakeFetch();
    await client.memberNomineeConsole().catch(() => undefined);
    expect(urls[0]).toMatch(/\/nominee-console\?with=accounts$/);
  });

  it('Story 7.25 — Home asks the same address ⛔ without the accounts', async () => {
    const { urls, client } = fakeFetch();
    await client.memberNomineeConsoleEntry().catch(() => undefined);
    expect(urls[0]).toMatch(/\/nominee-console$/);
  });

  it('names the account only when it is known, by its rank', async () => {
    const { urls, client } = fakeFetch();
    await client.memberUploadBankStatement(new FormData(), 2).catch(() => undefined);
    await client.memberUploadBankStatement(new FormData()).catch(() => undefined);
    expect(urls[0]).toMatch(/\/reconciliation\/statements\?account_rank=2$/);
    expect(urls[1]).toMatch(/\/reconciliation\/statements$/);
  });
});
