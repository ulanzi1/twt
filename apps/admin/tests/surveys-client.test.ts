// Where each act on a poll is POSTed — Story 7.22. The page tests mock the client whole, so only this asks which address a button reaches.

import { afterEach, describe, expect, it, vi } from 'vitest';

import { actOnSurvey, type SurveyAct } from '../src/api/client.js';

afterEach(() => vi.unstubAllGlobals());

describe('actOnSurvey', () => {
  it.each<[SurveyAct, string, unknown]>([
    [{ act: 'send' }, 'send', {}],
    [{ act: 'take-back' }, 'take-back', {}],
    [{ act: 'close' }, 'close', {}],
    [{ act: 'approve', body: { submission: 2 } }, 'approve', { submission: 2 }],
    [{ act: 'send-back', body: { submission: 2, note: 'n' } }, 'send-back', { submission: 2, note: 'n' }],
    [{ act: 'stop', body: { note: 'n' } }, 'stop', { note: 'n' }],
    [{ act: 'decisions', body: { option_ids: ['a'], other: null, reason: null } }, 'decisions', { option_ids: ['a'], other: null, reason: null }],
    [{ act: 'approve-decision', decisionId: 'd-1' }, 'decisions/d-1/approve', {}],
    [{ act: 'withdraw-decision', decisionId: 'd-1' }, 'decisions/d-1/withdraw', {}],
  ])('%o', async (act, tail, body) => {
    const fetch = vi.fn(async () => new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    await actOnSurvey('p-1', 's-1', act).catch(() => undefined); // the empty answer is not a poll: only the request is asked about
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect([init.method, url.endsWith(`/p-1/surveys/s-1/${tail}`), JSON.parse(init.body as string)]).toEqual(['POST', true, body]);
  });
});
