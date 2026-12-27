// Story 7.19 (AC7, AC13) — what the staff page's upload puts on the wire: the confirmed bank by its name, the file and nothing else in the body.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { addStatement } from '../src/api/client';

afterEach(() => vi.unstubAllGlobals());

describe('addStatement', () => {
  it('sends the bank by its name, only when there is one', async () => {
    const calls: { url: string; fields: string[] }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push({ url, fields: [...(init.body as FormData).keys()] });
      return new Response('{}', { status: 503 });
    });
    const file = new File(['x'], 's.csv', { type: 'text/csv' });
    await addStatement('p', 'c', 'Uttar Bihar Gramin Bank', file).catch(() => undefined);
    await addStatement('p', 'c', null, file).catch(() => undefined);
    expect(calls).toEqual([
      { url: '/api/v1/p/p/reconciliation/statements?bank_name=Uttar+Bihar+Gramin+Bank&claim_case_id=c', fields: ['file'] },
      { url: '/api/v1/p/p/reconciliation/statements?claim_case_id=c', fields: ['file'] },
    ]);
  });
});
