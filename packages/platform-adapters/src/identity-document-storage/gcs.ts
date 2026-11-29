// Live Google Cloud Storage IdentityDocumentStorage adapter — Story 3.16 (DL1 / DL6; the memorial adapter's shape, a NEW port
// instance — each purpose its own port).
//
// The uploaded identity photos (PAN card, masked Aadhaar, selfie — JPEG, metadata-stripped by the API). The bucket is PRIVATE
// and its OWN (`IDENTITY_DOCUMENT_BUCKET`; ⛔ Terraform bucket — env-only, Row 61 (g) records its settings: uniform access, ⛔
// public access, ⛔ versioning, soft-delete retention ZERO). Read access is a 300 s SIGNED URL only, each issue audited by the
// caller BEFORE it is minted. Every object carries `Cache-Control: private, no-store`. The SDK is dynamically imported, so
// importing this module is side-effect-free.

import { IDENTITY_DOCUMENT_OBJECT_METADATA, type IdentityDocumentStorage } from '@twt/contracts';

export interface GcsIdentityDocumentStorageOpts {
  /** The private bucket name (asia-south1). */
  readonly bucketName: string;
  /** Optional explicit GCP project; else Application Default Credentials. */
  readonly projectId?: string;
}

export function createGcsIdentityDocumentStorage(opts: GcsIdentityDocumentStorageOpts): IdentityDocumentStorage {
  let bucketPromise: Promise<import('@google-cloud/storage').Bucket> | null = null;

  async function getBucket(): Promise<import('@google-cloud/storage').Bucket> {
    if (!bucketPromise) {
      bucketPromise = (async () => {
        const { Storage } = await import('@google-cloud/storage');
        const storage = new Storage(opts.projectId ? { projectId: opts.projectId } : {});
        return storage.bucket(opts.bucketName);
      })();
      bucketPromise.catch(() => {
        bucketPromise = null;
      });
    }
    return bucketPromise;
  }

  return {
    async put(key, bytes, putOpts) {
      const bucket = await getBucket();
      await bucket.file(key).save(Buffer.from(bytes), {
        resumable: false,
        contentType: putOpts.contentType,
        metadata: { cacheControl: IDENTITY_DOCUMENT_OBJECT_METADATA.cacheControl },
      });
    },

    async signedReadUrl(key, ttlSeconds) {
      const bucket = await getBucket();
      const [url] = await bucket.file(key).getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: Date.now() + ttlSeconds * 1000,
      });
      return url;
    },

    async delete(key) {
      const bucket = await getBucket();
      await bucket.file(key).delete({ ignoreNotFound: true });
    },

    async getBytes(key) {
      const bucket = await getBucket();
      try {
        const [buf] = await bucket.file(key).download();
        return new Uint8Array(buf);
      } catch (err) {
        if ((err as { code?: unknown }).code === 404) return null;
        throw err;
      }
    },
  };
}
