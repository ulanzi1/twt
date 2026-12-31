// Story 7.19 (AC7, AC13) — what the staff page's upload puts on the wire: the confirmed bank by its name, the file and nothing else in the body.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { acceptStatementList, addStatement, closeStatementRequest, getStatementList, openStatement, sendBackStatementList, sendStatementList, getStatementWithdrawal, withdrawStatement } from '../src/api/client';

afterEach(() => vi.unstubAllGlobals());

describe('addStatement', () => {
  it('sends the bank by its name, only when there is one; one of two accounts by its rank (Story 7.18)', async () => {
    const calls: { url: string; fields: string[] }[] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push({ url, fields: [...(init.body as FormData).keys()] });
      return new Response('{}', { status: 503 });
    });
    const file = new File(['x'], 's.csv', { type: 'text/csv' });
    await addStatement('p', 'c', { bankName: 'Uttar Bihar Gramin Bank' }, file).catch(() => undefined);
    await addStatement('p', 'c', { bankName: null }, file).catch(() => undefined);
    await addStatement('p', 'c', { accountRank: 2 }, file).catch(() => undefined);
    expect(calls).toEqual([
      { url: '/api/v1/p/p/reconciliation/statements?bank_name=Uttar+Bihar+Gramin+Bank&claim_case_id=c', fields: ['file'] },
      { url: '/api/v1/p/p/reconciliation/statements?claim_case_id=c', fields: ['file'] },
      { url: '/api/v1/p/p/reconciliation/statements?account_rank=2&claim_case_id=c', fields: ['file'] },
    ]);
  });
});

describe('a statement the system could not read (Story 7.17): what each call puts on the wire', () => {
  it('⭐ every POST has a JSON body — found in the browser pass: the server refuses JSON without one, and nobody could open a file', async () => {
    const calls: [string, string, unknown][] = [];
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      calls.push([init.method ?? 'GET', url.replace('/api/v1/p/p/admin/reconciliation/statements/s/', ''), init.body === undefined ? undefined : JSON.parse(init.body as string)]);
      return new Response('{}', { status: 503 });
    });
    const list = { transcription_id: 't', lines: [], covers: null, no_deposits: true, second_person: false };
    const all = [
      openStatement('p', 's'), sendStatementList('p', 's', list), getStatementList('p', 's', null), getStatementList('p', 's', 0),
      acceptStatementList('p', 's', 't', {}), sendBackStatementList('p', 's', 't', 'line_wrong'), closeStatementRequest('p', 's', { reason_code: 'cannot_be_read' }),
      withdrawStatement('p', 's', 'other_drive'), getStatementWithdrawal('p', 's'),
    ];
    await Promise.allSettled(all);
    expect(calls).toEqual([
      ['POST', 'open', {}],
      ['POST', 'transcriptions', list],
      ['GET', 'transcription', undefined],
      ['GET', 'transcription?deposits_counted=0', undefined],
      ['POST', 'transcriptions/t/accept', {}],
      ['POST', 'transcriptions/t/send-back', { reason: 'line_wrong' }],
      ['POST', 'close-request', { reason_code: 'cannot_be_read' }],
      ['POST', 'withdraw', { reason_code: 'other_drive' }],
      ['GET', 'withdrawal', undefined],
    ]);
  });
});
