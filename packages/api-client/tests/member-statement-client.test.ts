// Story 7.19 (AC7) — what this app sends the server about a bank. ⛔ Dropped, nothing else would fail: the server would keep the question to itself,
// and a family whose claim holds two banks could never send its statement.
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
  it('asks the console for the banks', async () => {
    const { urls, client } = fakeFetch();
    await client.memberNomineeConsole().catch(() => undefined);
    expect(urls[0]).toMatch(/\/nominee-console\?with=banks$/);
  });

  it('names the bank only when one was chosen, by its name', async () => {
    const { urls, client } = fakeFetch();
    await client.memberUploadBankStatement(new FormData(), 'Uttar Bihar Gramin Bank').catch(() => undefined);
    await client.memberUploadBankStatement(new FormData()).catch(() => undefined);
    expect(urls[0]).toMatch(/\/reconciliation\/statements\?bank_name=Uttar%20Bihar%20Gramin%20Bank$/);
    expect(urls[1]).toMatch(/\/reconciliation\/statements$/);
  });
});
