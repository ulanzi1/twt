// Story 3.16 (DL6, AC 9) — `IdentityDocumentStorage` in ALL THREE adapters: the object's own metadata
// (`Content-Type: image/jpeg`, `Cache-Control: private, no-store`), the signed link's TTL, an idempotent delete, and `getBytes`
// answering `null` for a missing object (any other fault re-throws).

import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { IDENTITY_DOCUMENT_URL_TTL_SECONDS } from '@twt/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createGcsIdentityDocumentStorage } from '../../src/identity-document-storage/gcs.js';
import { createInMemoryIdentityDocumentStorage } from '../../src/identity-document-storage/in-memory.js';
import { createLocalFsIdentityDocumentStorage } from '../../src/identity-document-storage/local-fs.js';

const BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const KEY = 'pariwar/p/identity-documents/m/d';

/**
 * What `bucket.file(…)` of the mocked SDK answers in the test that runs. ⚠ ONE mock for the file, and the adapter imported with it above:
 * reloading the modules inside a test (the adapter pulls in all of `@twt/contracts`) once used up the test's 5 s on a busy machine.
 */
const sdk = vi.hoisted(() => ({ file: {} as Record<string, unknown> }));
vi.mock('@google-cloud/storage', () => ({
  Storage: class {
    bucket() {
      return { file: () => sdk.file };
    }
  },
}));

describe('IdentityDocumentStorage — in-memory and local-fs', () => {
  let dir: string | null = null;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
    dir = null;
  });

  it('the signed link lives 300 s (DL6)', () => {
    expect(IDENTITY_DOCUMENT_URL_TTL_SECONDS).toBe(300);
  });

  it('in-memory: records the metadata put sets, the TTL of every link, every delete; `null` once gone; a delete of a missing key is fine', async () => {
    const s = createInMemoryIdentityDocumentStorage();
    expect(await s.getBytes(KEY)).toBeNull();
    await s.put(KEY, BYTES, { contentType: 'image/jpeg' });
    expect(s.store.get(KEY)).toEqual({ bytes: BYTES, contentType: 'image/jpeg', cacheControl: 'private, no-store' });
    await s.signedReadUrl(KEY, 300);
    expect(s.signedUrlCalls).toEqual([{ key: KEY, ttlSeconds: 300 }]);
    await s.delete(KEY);
    await s.delete(KEY);
    expect(s.deleteCalls).toEqual([KEY, KEY]);
    expect(await s.getBytes(KEY)).toBeNull();
  });

  it('in-memory: the failure switches throw (the compensation and sweep legs use them)', async () => {
    const s = createInMemoryIdentityDocumentStorage();
    s.fail.put = true;
    await expect(s.put(KEY, BYTES, { contentType: 'image/jpeg' })).rejects.toThrow(/put failed/);
    s.fail.delete = true;
    await expect(s.delete(KEY)).rejects.toThrow(/delete failed/);
    s.fail.signedReadUrl = true;
    await expect(s.signedReadUrl(KEY, 300)).rejects.toThrow(/signedReadUrl failed/);
    expect(s.signedUrlCalls).toEqual([]);
  });

  it('local-fs: the bytes and a sidecar carrying both metadata fields; `null` after delete; a key escaping the root throws', async () => {
    dir = await mkdtemp(join(tmpdir(), 'identity-document-'));
    const s = createLocalFsIdentityDocumentStorage({ rootDir: dir });
    expect(await s.getBytes(KEY)).toBeNull();
    await s.put(KEY, BYTES, { contentType: 'image/jpeg' });
    expect(new Uint8Array((await s.getBytes(KEY)) ?? [])).toEqual(BYTES);
    expect(JSON.parse(await readFile(join(dir, `${KEY}.meta.json`), 'utf8'))).toEqual({
      contentType: 'image/jpeg',
      cacheControl: 'private, no-store',
    });
    await s.delete(KEY);
    await s.delete(KEY);
    expect(await s.getBytes(KEY)).toBeNull();
    await expect(s.getBytes('../../etc/passwd')).rejects.toThrow(/escapes root/);
  });
});

describe('IdentityDocumentStorage — GCS (the SDK mocked)', () => {
  function gcsWith(file: Record<string, unknown>) {
    sdk.file = file;
    return createGcsIdentityDocumentStorage({ bucketName: 'b' });
  }

  it('⭐ `put` saves with `Content-Type: image/jpeg` AND `Cache-Control: private, no-store`, non-resumable', async () => {
    const save = vi.fn(async () => undefined);
    const s = gcsWith({ save });
    await s.put(KEY, BYTES, { contentType: 'image/jpeg' });
    expect(save).toHaveBeenCalledWith(Buffer.from(BYTES), {
      resumable: false,
      contentType: 'image/jpeg',
      metadata: { cacheControl: 'private, no-store' },
    });
  });

  it('a V4 READ link that expires after the TTL', async () => {
    const getSignedUrl = vi.fn(async () => ['https://signed']);
    const s = gcsWith({ getSignedUrl });
    const before = Date.now();
    expect(await s.signedReadUrl(KEY, 300)).toBe('https://signed');
    const arg = (getSignedUrl.mock.calls[0] as unknown as [{ version: string; action: string; expires: number }])[0];
    expect(arg.version).toBe('v4');
    expect(arg.action).toBe('read');
    expect(arg.expires - before).toBeGreaterThanOrEqual(300_000);
    expect(arg.expires - before).toBeLessThan(301_000);
  });

  it('delete ignores a missing object (idempotent for the sweep)', async () => {
    const del = vi.fn(async () => undefined);
    const s = gcsWith({ delete: del });
    await s.delete(KEY);
    expect(del).toHaveBeenCalledWith({ ignoreNotFound: true });
  });

  it('getBytes: the bytes; a 404 ⇒ `null`; any other fault re-throws', async () => {
    const fault = (code: number, message: string) => Object.assign(new Error(message), { code });
    const download = vi.fn<() => Promise<Buffer[]>>();
    download.mockResolvedValueOnce([Buffer.from(BYTES)]).mockRejectedValueOnce(fault(404, 'No such object')).mockRejectedValueOnce(fault(403, 'forbidden'));
    const s = gcsWith({ download });
    expect(await s.getBytes(KEY)).toEqual(BYTES);
    expect(await s.getBytes(KEY)).toBeNull();
    await expect(s.getBytes(KEY)).rejects.toThrow('forbidden');
    expect(download).toHaveBeenCalledTimes(3);
  });
});
