// Story 13.3b (Task 2.4) — the field worker client's `people(cursor?)` and the widened `me()`: the path, the GET, the worker bearer, the
// cursor URL-encoded in the query string; the strict page parsed; the switch's 404 a typed ApiError carrying its code. Story 13.3f —
// the line is the joining checklist (thirteen fields since Story 13.6a's `reach`) and the counts are three; a 13.3b-shaped line or count FAILS the client's parse.

import { describe, expect, it } from 'vitest';

import { ApiError, createFieldWorkerClient } from '../src/index';

const ID = '33333333-3333-4333-8333-333333333333';
/** Story 13.3f — a valid checklist line (DL7). */
const LINE = {
  attributionId: ID,
  name: null,
  joinedOn: null,
  termsAccepted: false,
  identity: 'not_yet',
  workplaceGiven: false,
  designationGiven: false,
  nomineesGiven: false,
  healthFormFilled: false,
  fee: 'not_paid',
  feeDaysLeft: null,
  removed: false,
  reach: { state: 'none', askedOn: null, mayAsk: false },
} as const;

function fakeFetch(responses: { status: number; body: unknown }[]) {
  const calls: { url: string; method: string; headers: Record<string, string> }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string> });
    const r = responses.shift()!;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('createFieldWorkerClient — people() and me()', () => {
  it('pages with and without a cursor; me() carries counts', async () => {
    const line = LINE;
    const { calls, impl } = fakeFetch([
      { status: 200, body: { items: [line], nextCursor: 'eyJhIjoiMyJ9' } },
      { status: 200, body: { items: [], nextCursor: null } },
      { status: 200, body: { district: 'Patna', code: '123456', counts: { usedCode: 1, identityChecked: 0, feePaid: 0 }, nextVisits: [], canStartRegistrations: false } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    expect(await c.people()).toEqual({ items: [line], nextCursor: 'eyJhIjoiMyJ9' });
    expect(await c.people('a/+=')).toEqual({ items: [], nextCursor: null });
    expect((await c.me()).counts).toEqual({ usedCode: 1, identityChecked: 0, feePaid: 0 });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual([
      'GET https://api.test/api/v1/field-worker/me/members',
      'GET https://api.test/api/v1/field-worker/me/members?cursor=a%2F%2B%3D',
      'GET https://api.test/api/v1/field-worker/me',
    ]);
    for (const x of calls) expect(x.headers['Authorization'] ?? x.headers['authorization']).toBe('Bearer tok');
  });

  it('the switch off ⇒ ApiError with code field_worker.people_unavailable; an extra key on a line fails the strict parse', async () => {
    const { impl } = fakeFetch([
      { status: 404, body: { error: { code: 'field_worker.people_unavailable', message: 'x' } } },
      { status: 200, body: { items: [{ ...LINE, name: 'A', fee: 'paid', mobile: '9' }], nextCursor: null } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const err = await c.people().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('field_worker.people_unavailable');
    await expect(c.people()).rejects.toThrow();
  });

  it('I10 (code review 2026-12-09) — a 13.3a / 13.3b-shaped /me body (NO nextVisits) fails the client’s parse: the installed-client premise, from the client’s side', async () => {
    const counts = { usedCode: 1, identityChecked: 0, feePaid: 0 };
    const { impl } = fakeFetch([
      { status: 200, body: { district: 'Patna', code: '123456', counts } },
      { status: 200, body: { district: 'Patna', code: '123456', counts: null } },
      { status: 200, body: { district: 'Patna', code: '123456', counts, nextVisits: [], canStartRegistrations: false } },
      { status: 200, body: { district: 'Patna', code: '123456', counts, nextVisits: null, canStartRegistrations: false } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.me()).rejects.toThrow();
    await expect(c.me()).rejects.toThrow();
    expect((await c.me()).nextVisits).toEqual([]);
    // Decision `2026-12-09-567` — `null` ("could not be read just now") parses and stays `null`; it is ⛔ turned into `[]`.
    expect((await c.me()).nextVisits).toBeNull();
  });

  it('13.3f — a 13.3b-shaped line (identityChecked / firstContribution) and a four-count /me both FAIL the client\'s parse', async () => {
    const { impl } = fakeFetch([
      { status: 200, body: { items: [{ attributionId: ID, name: null, joinedOn: null, identityChecked: false, fee: 'not_paid', firstContribution: false }], nextCursor: null } },
      { status: 200, body: { district: 'Patna', code: '123456', counts: { usedCode: 1, identityChecked: 0, feePaid: 0, firstContribution: 0 }, nextVisits: [], canStartRegistrations: false } },
      { status: 200, body: { items: [{ ...LINE, identity: 'could_not_confirm', feeDaysLeft: 0 }], nextCursor: null } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await expect(c.people()).rejects.toThrow();
    await expect(c.me()).rejects.toThrow();
    expect((await c.people()).items[0]).toMatchObject({ identity: 'could_not_confirm', feeDaysLeft: 0 });
  });

  it('13.6a — ask and take back: POST, `{}`, the key as a header, the id encoded; the answer parsed; a refusal keeps its code', async () => {
    const bodies: unknown[] = [];
    const reach = { state: 'asked', askedOn: '2026-12-20', mayAsk: false } as const;
    const { calls, impl } = fakeFetch([
      { status: 201, body: { attributionId: ID, reach } },
      { status: 200, body: { attributionId: ID, reach: LINE.reach } },
      { status: 409, body: { error: { code: 'field_worker.reach_check_already_closed', message: 'x' } } },
      { status: 201, body: { attributionId: ID, reach, checkId: ID } },
    ]);
    const spy = ((url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      return impl(url, init);
    }) as unknown as typeof fetch;
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: spy });
    expect(await c.askReachCheck(ID, 'k1')).toEqual({ attributionId: ID, reach });
    expect(await c.withdrawReachCheck('a/b', 'k2')).toEqual({ attributionId: ID, reach: LINE.reach });
    const err = await c.withdrawReachCheck(ID, 'k3').catch((e: unknown) => e);
    expect((err as ApiError).code).toBe('field_worker.reach_check_already_closed');
    await expect(c.askReachCheck(ID, 'k4')).rejects.toThrow(); // strict: an extra key fails the parse
    expect(calls.slice(0, 2).map((x) => `${x.method} ${x.url}`)).toEqual([
      `POST https://api.test/api/v1/field-worker/me/members/${ID}/reach-check`,
      'POST https://api.test/api/v1/field-worker/me/members/a%2Fb/reach-check/withdraw',
    ]);
    expect(calls.slice(0, 2).map((x) => x.headers['idempotency-key'])).toEqual(['k1', 'k2']);
    expect(bodies).toEqual([{}, {}, {}, {}]);
  });
});
