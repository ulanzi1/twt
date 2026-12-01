// Story 12.3 (Task 4) — the member offers client: every call hits its path and method with the member bearer, the Idempotency-Key
// rides a HEADER on the two writes only, ⛔ a lead id travels, the counts 204 resolves, and a refusal surfaces as ApiError.

import { describe, expect, it } from 'vitest';

import { ApiError, createMemberOffersClient } from '../src/index';

const MOD = '0f8fad5b-d9cb-469f-a165-70867728950e';

function fakeFetch(responses: { status: number; body?: unknown }[]) {
  const calls: { url: string; method: string; headers: Record<string, string>; body: unknown }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const r = responses.shift()!;
    if (r.status === 204) return new Response(null, { status: 204 });
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('createMemberOffersClient', () => {
  it('the seven calls — paths, methods, the bearer, the Idempotency-Key on the two writes only, {} on bodyless POSTs', async () => {
    const form = {
      module_id: MOD,
      name_en: 'n',
      name_hi: 'n',
      partner_name_en: 'p',
      partner_name_hi: 'p',
      details: { full_name: 'Reena', mobile: '+919876543210', district: null, preferred_language: 'hi' },
      details_digest: 'a'.repeat(64),
      language_choice_required: false,
    };
    const { calls, impl } = fakeFetch([
      { status: 200, body: { items: [], next_cursor: 'c/+=', has_interests: false } },
      { status: 200, body: form },
      { status: 201, body: { shown_at: '2026-12-01' } },
      { status: 200, body: { url: 'https://partner.example/apply?offer=x' } },
      { status: 204 },
      { status: 200, body: { items: [], next_cursor: null } },
      { status: 200, body: { withdrawn: true } },
    ]);
    const c = createMemberOffersClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    expect((await c.shelf({ cursor: 'c/+=' })).next_cursor).toBe('c/+=');
    expect(await c.interestForm(MOD)).toEqual(form);
    expect(await c.showInterest(MOD, { details_digest: 'a'.repeat(64), agreed: true, locale: 'hi' }, 'k-interest')).toEqual({ shown_at: '2026-12-01' });
    expect(await c.partnerPage(MOD)).toEqual({ url: 'https://partner.example/apply?offer=x' });
    await expect(c.counts([{ module_id: MOD, kind: 'card_shown' }])).resolves.toBeUndefined();
    expect((await c.interests({ limit: 5 })).items).toEqual([]);
    expect(await c.withdraw(MOD, 'k-withdraw')).toEqual({ withdrawn: true });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual([
      'GET https://api.test/api/v1/member/offers?limit=10&cursor=c%2F%2B%3D',
      `GET https://api.test/api/v1/member/offers/${MOD}/interest-form`,
      `POST https://api.test/api/v1/member/offers/${MOD}/interest`,
      `POST https://api.test/api/v1/member/offers/${MOD}/partner-page`,
      'POST https://api.test/api/v1/member/offers/counts',
      'GET https://api.test/api/v1/member/offers/interests?limit=5',
      `POST https://api.test/api/v1/member/offers/interests/${MOD}/withdraw`,
    ]);
    for (const call of calls) expect(call.headers['authorization']).toBe('Bearer tok');
    expect(calls.map((x) => x.headers['idempotency-key'])).toEqual([undefined, undefined, 'k-interest', undefined, undefined, undefined, 'k-withdraw']);
    expect(calls[2]!.body).toEqual({ details_digest: 'a'.repeat(64), agreed: true, locale: 'hi' });
    expect(calls[3]!.body).toEqual({});
    expect(calls[6]!.body).toEqual({});
    expect(JSON.stringify(calls.map((x) => x.body))).not.toMatch(/lead_id/);
  });

  it('a refusal surfaces as ApiError with the server code (the one 404 for every reason)', async () => {
    const { impl } = fakeFetch([{ status: 404, body: { error: { code: 'module.offer_not_found', message: 'x', request_id: 'r' } } }]);
    const c = createMemberOffersClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const err = await c.partnerPage(MOD).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('module.offer_not_found');
    expect((err as ApiError).status).toBe(404);
  });
});
