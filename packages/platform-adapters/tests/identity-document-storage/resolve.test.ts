// Story 3.16 (code review R7) — which IdentityDocumentStorage a process gets, ONE rule for the API and the jobs process.
//
// The bug this pins: with no `IDENTITY_DOCUMENT_BUCKET`, a PRODUCTION process fell back to the local-disk fake — real PAN /
// Aadhaar / selfie photos on its own disk — and a jobs process missing the variable (the API having the bucket) "deleted" a GCS
// photo by finding nothing on local disk, then marked the row deleted. Now: bucket set → GCS; unset in production → a store that
// refuses every call; unset elsewhere → the local-disk fake.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const gcsFactory = vi.fn((opts: { bucketName: string; projectId?: string }) => ({ sentinel: 'gcs', opts }));

vi.mock('../../src/identity-document-storage/gcs.js', () => ({
  createGcsIdentityDocumentStorage: (opts: { bucketName: string; projectId?: string }) => gcsFactory(opts),
}));

const { createUnconfiguredIdentityDocumentStorage, identityDocumentStorageIsUnconfigured, resolveIdentityDocumentStorage } = await import(
  '../../src/identity-document-storage/resolve.js'
);

const KEY = 'pariwar/p/identity-documents/m/d';

describe('resolveIdentityDocumentStorage (R7)', () => {
  beforeEach(() => gcsFactory.mockClear());

  it('a bucket set → the GCS store, with the bucket and the project (in production AND elsewhere)', () => {
    for (const NODE_ENV of ['production', 'development', 'test'] as const) {
      const s = resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET: 'twt-identity-docs', GOOGLE_CLOUD_PROJECT: 'twt-proj', NODE_ENV });
      expect(s).toMatchObject({ sentinel: 'gcs', opts: { bucketName: 'twt-identity-docs', projectId: 'twt-proj' } });
    }
    expect(gcsFactory).toHaveBeenCalledTimes(3);
  });

  it('a bucket set with no project → no `projectId` key', () => {
    resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET: 'b', NODE_ENV: 'production' });
    expect(gcsFactory).toHaveBeenCalledWith({ bucketName: 'b' });
  });

  it('⭐ unset (or blank) in PRODUCTION → a store that refuses put, link, delete and read — it never touches disk or GCS', async () => {
    for (const IDENTITY_DOCUMENT_BUCKET of [undefined, ''] as const) {
      const s = resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET, NODE_ENV: 'production' });
      await expect(s.put(KEY, new Uint8Array([1]), { contentType: 'image/jpeg' })).rejects.toThrow('IDENTITY_DOCUMENT_BUCKET is not set');
      await expect(s.signedReadUrl(KEY, 300)).rejects.toThrow('IDENTITY_DOCUMENT_BUCKET is not set');
      await expect(s.delete(KEY)).rejects.toThrow('IDENTITY_DOCUMENT_BUCKET is not set');
      await expect(s.getBytes(KEY)).rejects.toThrow('IDENTITY_DOCUMENT_BUCKET is not set');
    }
    expect(gcsFactory).not.toHaveBeenCalled();
  });

  it('⭐ patch review F4a — `Production` is production (the API’s config lower-cases NODE_ENV): the same refusal, ⛔ the local-disk fallback', async () => {
    for (const NODE_ENV of ['Production', 'PRODUCTION', ' production '] as const) {
      await expect(resolveIdentityDocumentStorage({ NODE_ENV }).delete(KEY), NODE_ENV).rejects.toThrow('IDENTITY_DOCUMENT_BUCKET is not set');
      expect(identityDocumentStorageIsUnconfigured({ NODE_ENV }), NODE_ENV).toBe(true);
    }
  });

  it('⭐ R40 — a whitespace-only bucket is UNSET (⛔ a GCS store for a bucket named " "), and a padded name is trimmed', async () => {
    for (const IDENTITY_DOCUMENT_BUCKET of [' ', '\t', '  \n '] as const) {
      await expect(resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET, NODE_ENV: 'production' }).delete(KEY), JSON.stringify(IDENTITY_DOCUMENT_BUCKET)).rejects.toThrow(
        'IDENTITY_DOCUMENT_BUCKET is not set',
      );
      expect(identityDocumentStorageIsUnconfigured({ IDENTITY_DOCUMENT_BUCKET, NODE_ENV: 'production' })).toBe(true);
    }
    expect(gcsFactory).not.toHaveBeenCalled();
    resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET: '  twt-identity-docs ', NODE_ENV: 'production' });
    expect(gcsFactory).toHaveBeenCalledWith({ bucketName: 'twt-identity-docs' });
    gcsFactory.mockClear();
    resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET: 'b', GOOGLE_CLOUD_PROJECT: '   ', NODE_ENV: 'production' }); // S9: a blank project is no project
    expect(gcsFactory).toHaveBeenCalledWith({ bucketName: 'b' });
    gcsFactory.mockClear();
    resolveIdentityDocumentStorage({ IDENTITY_DOCUMENT_BUCKET: 'b', GOOGLE_CLOUD_PROJECT: ' twt-proj ', NODE_ENV: 'production' });
    expect(gcsFactory).toHaveBeenCalledWith({ bucketName: 'b', projectId: 'twt-proj' });
  });

  it('control: unset OUTSIDE production → the local-disk fake, which answers `null` for a missing key instead of refusing', async () => {
    for (const NODE_ENV of ['development', 'test', undefined] as const) {
      const s = resolveIdentityDocumentStorage({ NODE_ENV });
      await expect(s.getBytes('pariwar/none/identity-documents/none/none')).resolves.toBeNull();
    }
  });

  it('the unconfigured store is the same refusal wherever it is built', async () => {
    await expect(createUnconfiguredIdentityDocumentStorage().delete(KEY)).rejects.toThrow('no identity photo is stored, read or deleted');
  });

  it('identityDocumentStorageIsUnconfigured is true only for "no bucket AND production" — the boot line', () => {
    expect(identityDocumentStorageIsUnconfigured({ NODE_ENV: 'production' })).toBe(true);
    expect(identityDocumentStorageIsUnconfigured({ NODE_ENV: 'production', IDENTITY_DOCUMENT_BUCKET: '' })).toBe(true);
    expect(identityDocumentStorageIsUnconfigured({ NODE_ENV: 'production', IDENTITY_DOCUMENT_BUCKET: 'b' })).toBe(false);
    expect(identityDocumentStorageIsUnconfigured({ NODE_ENV: 'development' })).toBe(false);
    expect(identityDocumentStorageIsUnconfigured({})).toBe(false);
  });
});
