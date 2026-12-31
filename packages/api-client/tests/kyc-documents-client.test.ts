// Story 3.16 (AC 5, AC 6) — the member identity-photo client: the four calls hit their paths and methods with the bearer; the
// upload sends the caller's FormData UNTOUCHED (its one field `file`), its `kind` in the QUERY STRING only and the Idempotency-Key
// as a HEADER — ⛔ any other field or query parameter (⛔ a number, OCR text or a barcode payload ever leaves the phone).

import { describe, expect, it } from 'vitest';

import { ApiError, createMemberAuthClient } from '../src/index';

function fakeFetch(responses: { status: number; body: unknown }[]) {
  const calls: { url: string; method: string; headers: Record<string, string>; body: unknown }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method ?? 'GET', headers: (init.headers ?? {}) as Record<string, string>, body: init.body });
    const r = responses.shift()!;
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

const DOC = '00000000-0000-4000-8000-000000000001';

describe('Story 3.16 — the identity-photo member client', () => {
  it('⭐ the upload: the FormData as given, `kind` alone in the query, the Idempotency-Key a header, the bearer', async () => {
    const { calls, impl } = fakeFetch([{ status: 201, body: { document_id: DOC, kind: 'aadhaar_masked' } }]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' }), 'photo.jpg');
    expect(await c.kycDocumentUpload(form, 'aadhaar_masked', 'k-1')).toEqual({ document_id: DOC, kind: 'aadhaar_masked' });
    const call = calls[0]!;
    const url = new URL(call.url);
    expect(url.pathname).toBe('/api/v1/member/kyc/documents');
    expect([...url.searchParams.keys()]).toEqual(['kind']);
    expect(url.searchParams.get('kind')).toBe('aadhaar_masked');
    expect(call.method).toBe('POST');
    expect(call.body).toBe(form);
    expect([...(call.body as FormData).keys()]).toEqual(['file']);
    const headers = Object.fromEntries(Object.entries(call.headers).map(([k, v]) => [k.toLowerCase(), v]));
    expect(headers['idempotency-key']).toBe('k-1');
    expect(headers['authorization']).toBe('Bearer tok');
  });

  it('consent, status and submit — their paths, methods and bodies', async () => {
    const status = { memberKycState: 'manual_pending', lifecycleState: 'pending-fee', manualFallbackEnabled: true };
    const { calls, impl } = fakeFetch([
      { status: 200, body: { consent_current: true } },
      { status: 200, body: { held: ['pan_card'], consent_current: true, from_field_worker: null } },
      { status: 200, body: status },
    ]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    expect(await c.kycDocumentsConsent('hi')).toEqual({ consent_current: true });
    expect(await c.kycDocumentsStatus()).toEqual({ held: ['pan_card'], consent_current: true, from_field_worker: null });
    expect(await c.kycDocumentsSubmit({ name: 'Asha Devi', dob: '1980-01-18' })).toMatchObject({ lifecycleState: 'pending-fee' });
    expect(calls.map((x) => [new URL(x.url).pathname, x.method])).toEqual([
      ['/api/v1/member/kyc/documents/consent', 'POST'],
      ['/api/v1/member/kyc/documents', 'GET'],
      ['/api/v1/member/kyc/documents/submit', 'POST'],
    ]);
    expect(JSON.parse(String(calls[0]!.body))).toEqual({ locale: 'hi' });
    expect(JSON.parse(String(calls[2]!.body))).toEqual({ name: 'Asha Devi', dob: '1980-01-18' });
  });

  it('Story 3.16a — resend: POST to its own path with an EMPTY JSON object (⛔ name, ⛔ date), parsed as the documents status', async () => {
    const { calls, impl } = fakeFetch([{ status: 200, body: { held: [], consent_current: true, from_field_worker: null } }]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    expect(await c.kycDocumentsResend()).toEqual({ held: [], consent_current: true, from_field_worker: null });
    expect(calls.map((x) => [new URL(x.url).pathname, x.method])).toEqual([['/api/v1/member/kyc/documents/resend', 'POST']]);
    expect(JSON.parse(String(calls[0]!.body))).toEqual({});
  });

  it('Story 13.9a — the consent before a field worker’s photos, a link to one, and "Use"', async () => {
    const after = { held: ['pan_card'], consent_current: true, from_field_worker: null };
    const { calls, impl } = fakeFetch([
      { status: 200, body: { consent_current: true } },
      { status: 200, body: { url: 'https://store.test/x', expires_at: '2026-12-31T10:00:00.000Z' } },
      { status: 200, body: after },
    ]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    await c.kycDocumentsConsent('hi', 'field_worker_photos');
    expect(await c.kycFieldWorkerPhotoLink('aadhaar_masked')).toMatchObject({ url: 'https://store.test/x' });
    expect(await c.kycUseFieldWorkerPhotos(['pan_card'])).toEqual(after);
    expect(calls.map((x) => [new URL(x.url).pathname, x.method])).toEqual([
      ['/api/v1/member/kyc/documents/consent', 'POST'],
      ['/api/v1/member/kyc/documents/from-field-worker/aadhaar_masked', 'GET'],
      ['/api/v1/member/kyc/documents/from-field-worker', 'POST'],
    ]);
    expect(JSON.parse(String(calls[0]!.body))).toEqual({ locale: 'hi', for: 'field_worker_photos' });
    expect(JSON.parse(String(calls[2]!.body))).toEqual({ kinds: ['pan_card'] });
  });

  it('a refusal is a typed ApiError carrying the server code (the app keys its lines on it)', async () => {
    const { impl } = fakeFetch([{ status: 409, body: { error: { code: 'kyc_documents.consent_required', message: 'x' } } }]);
    const c = createMemberAuthClient({ baseUrl: 'https://api.test', getAccessToken: () => 'tok', fetchImpl: impl });
    const err = await c.kycDocumentUpload(new FormData(), 'pan_card', 'k').then(() => null, (e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('kyc_documents.consent_required');
  });
});
