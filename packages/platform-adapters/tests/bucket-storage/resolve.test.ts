// Story 14.9 (AC5, F10, DL3) — which store each kind of upload gets: ONE rule for the api and the jobs worker.
//
// The bug this pins: a production server without the bucket's name wrote claim papers, bank statements, self-verify pictures,
// helpdesk attachments and memorial photos to its own disk. They were gone at the next release, and the other server never saw them.

import { beforeEach, describe, expect, it, vi } from 'vitest';

interface Opts {
  bucketName: string;
  projectId?: string;
}
const gcs = vi.hoisted(() => vi.fn((kind: string, opts: unknown) => ({ sentinel: kind, opts })));

vi.mock('../../src/claim-document-storage/gcs.js', () => ({ createGcsClaimDocumentStorage: (o: Opts) => gcs('claim', o) }));
vi.mock('../../src/bank-statement-storage/gcs.js', () => ({ createGcsBankStatementStorage: (o: Opts) => gcs('statement', o) }));
vi.mock('../../src/self-verify-screenshot-storage/gcs.js', () => ({ createGcsSelfVerifyScreenshotStorage: (o: Opts) => gcs('screenshot', o) }));
vi.mock('../../src/helpdesk-attachment-storage/gcs.js', () => ({ createGcsHelpdeskAttachmentStorage: (o: Opts) => gcs('attachment', o) }));
vi.mock('../../src/memorial-photo-storage/gcs.js', () => ({ createGcsMemorialPhotoStorage: (o: Opts) => gcs('photo', o) }));

const {
  resolveBankStatementStorage,
  resolveClaimDocumentStorage,
  resolveHelpdeskAttachmentStorage,
  resolveMemorialPhotoStorage,
  resolveSelfVerifyScreenshotStorage,
} = await import('../../src/index.js');

/** Each store, its setting, and every method its port has (`getBytes` is not one of the helpdesk's). */
const STORES = [
  ['CLAIM_DOCUMENT_BUCKET', 'claim', resolveClaimDocumentStorage, ['put', 'getBytes', 'signedReadUrl', 'delete']],
  ['BANK_STATEMENT_BUCKET', 'statement', resolveBankStatementStorage, ['put', 'getBytes', 'signedReadUrl', 'delete']],
  ['SELF_VERIFY_SCREENSHOT_BUCKET', 'screenshot', resolveSelfVerifyScreenshotStorage, ['put', 'getBytes', 'signedReadUrl', 'delete']],
  ['HELPDESK_ATTACHMENT_BUCKET', 'attachment', resolveHelpdeskAttachmentStorage, ['put', 'signedReadUrl', 'delete']],
  ['MEMORIAL_PHOTO_BUCKET', 'photo', resolveMemorialPhotoStorage, ['put', 'getBytes', 'signedReadUrl', 'delete']],
] as const;

type Call = (...args: unknown[]) => Promise<unknown>;
const callEach = (store: unknown, method: string): Promise<unknown> => {
  const call = (store as Record<string, Call>)[method]!;
  if (method === 'put') return call('k', new Uint8Array([1]), { contentType: 'image/jpeg' });
  return method === 'signedReadUrl' ? call('k', 300) : call('k');
};

describe.each(STORES)('%s', (setting, kind, resolve, methods) => {
  beforeEach(() => gcs.mockClear());

  it.each([undefined, '', '  ', '\t'])('⭐ unset or blank (%j) in production: every call is refused, and one line names the setting', async (value) => {
    for (const NODE_ENV of ['production', ' Production ']) {
      const lines: string[] = [];
      const store = resolve({ [setting]: value, NODE_ENV }, (line) => lines.push(line));
      expect(Object.keys(store).sort()).toEqual([...methods].sort());
      for (const method of methods) await expect(callEach(store, method), method).rejects.toThrow(`${setting} is not set`);
      expect(lines).toEqual([expect.stringContaining(setting)]);
    }
    expect(gcs).not.toHaveBeenCalled();
  });

  it('⛔ a refusing store is a plain object: awaiting it does not call it', async () => {
    const store = resolve({ NODE_ENV: 'production' }, () => undefined);
    await expect(Promise.resolve(store)).resolves.toBe(store);
  });

  it('the bucket set: Google’s store, in production and elsewhere, names trimmed, a blank project left out', () => {
    const lines: string[] = [];
    for (const NODE_ENV of ['production', 'test', undefined]) {
      gcs.mockClear();
      resolve({ [setting]: ' twt-b ', GOOGLE_CLOUD_PROJECT: ' p ', NODE_ENV }, (line) => lines.push(line));
      expect(gcs.mock.calls).toEqual([[kind, { bucketName: 'twt-b', projectId: 'p' }]]);
      gcs.mockClear();
      resolve({ [setting]: 'twt-b', GOOGLE_CLOUD_PROJECT: ' ', NODE_ENV }, (line) => lines.push(line));
      expect(gcs.mock.calls).toEqual([[kind, { bucketName: 'twt-b' }]]);
    }
    expect(lines).toEqual([]);
  });

  it('control: unset outside production: the local disk, and no line', async () => {
    const lines: string[] = [];
    for (const NODE_ENV of ['development', 'test', undefined]) {
      const store = resolve({ NODE_ENV }, (line) => lines.push(line));
      await expect(callEach(store, 'signedReadUrl')).resolves.toEqual(expect.any(String));
    }
    expect(lines).toEqual([]);
    expect(gcs).not.toHaveBeenCalled();
  });
});
