// Story 13.3c (Task 4.1; AC6, AC9) — the field worker client's five visit methods: the paths, the methods (POST action routes — C2, no
// PATCH), the worker bearer, the `idempotency-key` HEADER (never the body), cancel's `{}` body, the strict page / response parsed, and a
// refusal surfacing as a typed ApiError carrying its code.

import { describe, expect, it } from 'vitest';

import { ApiError, createFieldWorkerClient } from '../src/index';

const ID = '44444444-4444-4444-8444-444444444444';
const visit = { visitId: ID, plannedOn: '2026-12-10', kind: 'school_visit', expectedPeople: 12, status: 'planned', metPeople: null };

function fakeFetch(responses: { status: number; body: unknown }[]) {
  const calls: { url: string; method: string; headers: Record<string, string>; body: unknown }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, body: init.body === undefined ? undefined : JSON.parse(init.body as string) });
    const r = responses.shift()!;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

describe('createFieldWorkerClient — the visit plan (Story 13.3c)', () => {
  it('visits(view, cursor?) — a GET with the view and the URL-encoded cursor; the strict page parsed', async () => {
    const { calls, impl } = fakeFetch([
      { status: 200, body: { items: [visit], nextCursor: 'abc' } },
      { status: 200, body: { items: [], nextCursor: null } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    expect(await c.visits('upcoming')).toEqual({ items: [visit], nextCursor: 'abc' });
    expect(await c.visits('past', 'a/+=')).toEqual({ items: [], nextCursor: null });
    expect(calls.map((x) => `${x.method} ${x.url}`)).toEqual([
      'GET https://api.test/api/v1/field-worker/me/visits?view=upcoming',
      'GET https://api.test/api/v1/field-worker/me/visits?view=past&cursor=a%2F%2B%3D',
    ]);
    for (const x of calls) expect(x.headers['authorization']).toBe('Bearer tok');
  });

  it('the four writes — POST action routes, the key in the idempotency-key HEADER, the exact bodies (cancel sends {})', async () => {
    const done = { ...visit, status: 'done', metPeople: 9 };
    const { calls, impl } = fakeFetch([
      { status: 201, body: { visit } },
      { status: 200, body: { visit } },
      { status: 200, body: { visit: done } },
      { status: 200, body: { visit: { ...visit, status: 'cancelled' } } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const fields = { plannedOn: '2026-12-10', kind: 'school_visit', expectedPeople: 12 } as const;
    expect(await c.planVisit(fields, 'k1')).toEqual({ visit });
    expect(await c.changeVisit(ID, fields, 'k2')).toEqual({ visit });
    expect(await c.completeVisit(ID, { metPeople: 9 }, 'k3')).toEqual({ visit: done });
    expect((await c.cancelVisit(ID, 'k4')).visit.status).toBe('cancelled');
    expect(calls.map((x) => [x.method, x.url, x.headers['idempotency-key'], x.body])).toEqual([
      ['POST', 'https://api.test/api/v1/field-worker/me/visits', 'k1', fields],
      ['POST', `https://api.test/api/v1/field-worker/me/visits/${ID}/change`, 'k2', fields],
      ['POST', `https://api.test/api/v1/field-worker/me/visits/${ID}/complete`, 'k3', { metPeople: 9 }],
      ['POST', `https://api.test/api/v1/field-worker/me/visits/${ID}/cancel`, 'k4', {}],
    ]);
    for (const x of calls) expect(x.headers['authorization']).toBe('Bearer tok');
  });

  it('a refusal is an ApiError with its code; an extra key on a visit fails the strict parse', async () => {
    const { impl } = fakeFetch([
      { status: 409, body: { error: { code: 'field_worker.visit_closed', message: 'x' } } },
      { status: 200, body: { visit: { ...visit, place: 'school' } } },
    ]);
    const c = createFieldWorkerClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const err = await c.cancelVisit(ID, 'k').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('field_worker.visit_closed');
    await expect(c.cancelVisit(ID, 'k')).rejects.toThrow();
  });
});
