// Story 13.9 — the client's calls: method, path, the Idempotency-Key where the server wants one, and answers parsed strictly.

import { describe, expect, it } from 'vitest';

import { createFieldWorkerClient, createMemberAuthClient } from '../src/index.js';

const ID = '3f1b9d3e-6a53-4a8e-9d53-0a5e2f0c1b22';
const AT = '2026-12-29T10:00:00.000Z';
const written = { draftId: ID, startedAt: AT, expiresAt: AT, sections: { details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false }, existing: false };

function recording(body: unknown) {
  const calls: { url: string; method: string; key: string | undefined; body: unknown }[] = [];
  const fetchImpl = (async (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => {
    calls.push({ url: String(url).replace('http://x', ''), method: init.method, key: init.headers['idempotency-key'], body: init.body === undefined ? undefined : (init.body as unknown) instanceof FormData ? init.body : JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
  }) as never;
  const opts = { baseUrl: 'http://x', fetchImpl, getAccessToken: async () => 'token' };
  return { calls, worker: createFieldWorkerClient(opts), member: createMemberAuthClient(opts) };
}

describe('registration drafts — the client', () => {
  it('the worker’s writes carry the key; a section is a PUT on its own path', async () => {
    const { calls, worker } = recording(written);
    await worker.startRegistration({ mobile: '9876543210', personName: 'Asha' }, 'k1');
    await worker.saveRegistrationSection(ID, 'designation', { designation: 'Teacher' }, 'k2');
    await worker.stopRegistration(ID, 'k3');
    const base = '/api/v1/field-worker/me/registrations';
    expect(calls).toEqual([
      { url: base, method: 'POST', key: 'k1', body: { mobile: '9876543210', personName: 'Asha' } },
      { url: `${base}/${ID}/designation`, method: 'PUT', key: 'k2', body: { designation: 'Teacher' } },
      { url: `${base}/${ID}/stop`, method: 'POST', key: 'k3', body: {} },
    ]);
  });

  it('a photo goes as the form it was given, its kind in the query and its key a header (Story 13.9a)', async () => {
    const { calls, worker } = recording(written);
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' }), 'photo.jpg');
    await worker.uploadRegistrationPhoto(ID, 'aadhaar_masked', form, 'k4');
    expect(calls).toEqual([{ url: `/api/v1/field-worker/me/registrations/${ID}/photos?kind=aadhaar_masked`, method: 'POST', key: 'k4', body: form }]);
    expect(calls[0]!.body).toBe(form);
  });

  it('an answer with a name in it does not parse: a write never carries one', async () => {
    const { worker } = recording({ ...written, personName: 'Asha' });
    await expect(worker.stopRegistration(ID, 'k')).rejects.toThrow();
  });

  it('the person’s read and three acts', async () => {
    const read = recording({ status: 'none' });
    expect(await read.member.registrationDraft()).toEqual({ status: 'none' });
    const acts = recording({ result: 'deleted' });
    await acts.member.refuseRegistrationDraft();
    await acts.member.dismissRegistrationDraft();
    expect([...read.calls, ...acts.calls].map((c) => [c.method, c.url, c.key])).toEqual([
      ['GET', '/api/v1/member/registration-draft', undefined],
      ['POST', '/api/v1/member/registration-draft/not-me', undefined],
      ['POST', '/api/v1/member/registration-draft/dismiss', undefined],
    ]);
  });
});
