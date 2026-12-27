// Story 7.17 (AC2) — a stored statement's link DOWNLOADS, under our own name: a text or a PDF would open in the browser, under the type it is stored with.
import { describe, expect, it, vi } from 'vitest';

import { createGcsBankStatementStorage } from '../../src/bank-statement-storage/gcs.js';
import { createInMemoryBankStatementStorage } from '../../src/bank-statement-storage/in-memory.js';
import { createLocalFsBankStatementStorage } from '../../src/bank-statement-storage/local-fs.js';

const getSignedUrl = vi.fn<(config: Record<string, unknown>) => Promise<string[]>>(async () => ['https://signed.example/x']);
vi.mock('@google-cloud/storage', () => ({
  Storage: class {
    bucket() {
      return { file: () => ({ getSignedUrl }) };
    }
  },
}));
const AS = { responseType: 'application/octet-stream', attachmentName: 'statement-P-2026-07-ead.pdf' };

describe('a stored statement’s link', () => {
  it('GCS: a short v4 read link; with `as`, an attachment of our name and type; without it, exactly as before', async () => {
    const storage = createGcsBankStatementStorage({ bucketName: 'b' });
    await storage.signedReadUrl('k', 300, AS);
    expect(getSignedUrl.mock.calls[0]![0]).toEqual({ version: 'v4', action: 'read', expires: expect.any(Number), responseType: 'application/octet-stream', responseDisposition: 'attachment; filename="statement-P-2026-07-ead.pdf"' });
    expect((getSignedUrl.mock.calls[0]![0]['expires'] as number) - Date.now()).toBeLessThanOrEqual(300_000);
    await storage.signedReadUrl('k', 300);
    expect(Object.keys(getSignedUrl.mock.calls[1]![0]).sort()).toEqual(['action', 'expires', 'version']);
  });

  it('⛔ GCS: nothing in the name can end the header or start another', async () => {
    await createGcsBankStatementStorage({ bucketName: 'b' }).signedReadUrl('k', 300, { ...AS, attachmentName: 'a"; filename="b\r\nX: y.pdf' });
    expect(getSignedUrl.mock.calls.at(-1)![0]['responseDisposition']).toBe('attachment; filename="a___filename__b__X__y.pdf"');
  });

  it('the two local ones say it in their address', async () => {
    expect(await createInMemoryBankStatementStorage().signedReadUrl('k', 300, AS)).toBe('memory://bank-statements/k?ttl=300&type=application%2Foctet-stream&attachment=statement-P-2026-07-ead.pdf');
    expect(await createLocalFsBankStatementStorage({ rootDir: '/tmp/none' }).signedReadUrl('k', 300, AS)).toBe('file:///tmp/none/k?ttl=300&attachment=statement-P-2026-07-ead.pdf');
  });
});
