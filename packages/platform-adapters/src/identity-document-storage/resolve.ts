// Which IdentityDocumentStorage a process uses — Story 3.16 (code review R7). ONE rule for the API and the jobs process, so the two
// can never disagree about where an identity photo lives.
//
//   · `IDENTITY_DOCUMENT_BUCKET` set  → the private GCS bucket (Row 61 (g) records its settings; env-only, no Terraform yet).
//   · unset, `NODE_ENV=production`    → ⛔ the local-disk fake. A store that REFUSES every call: nothing is written, read or
//                                       deleted. Before this, a production process missing the variable stored real PAN / Aadhaar /
//                                       selfie photos on its own disk, and a jobs process missing it (the API having the bucket)
//                                       "deleted" a GCS photo by finding nothing on local disk — then marked the row deleted.
//   · unset, anything else (dev, CI)  → the shared local-disk fake.
//
// A refusal is loud where it matters: an upload fails (the person retries once the variable is set), the sweep's delete fails and
// its row stays pending with an alarm, and the destroy act's immediate delete fails into the sweep's retry. It does not stop the
// process booting — an API deployed before the bucket exists keeps serving everything else.
//
// Story 14.9 (DL3): the rule itself now lies in ../bucket-storage/rule.ts, and every other kind of upload follows it (../bucket-storage/resolve.ts).

import type { IdentityDocumentStorage } from '@twt/contracts';

import { bucketIsUnconfigured, resolveBucketStorage, type BucketStorageEnv } from '../bucket-storage/rule.js';
import { createGcsIdentityDocumentStorage } from './gcs.js';
import { createLocalFsIdentityDocumentStorage } from './local-fs.js';

/** Reads `IDENTITY_DOCUMENT_BUCKET`, `GOOGLE_CLOUD_PROJECT` and `NODE_ENV`. */
export type IdentityDocumentStorageEnv = BucketStorageEnv;

/** A store that refuses every call — a production process with no `IDENTITY_DOCUMENT_BUCKET`. */
export function createUnconfiguredIdentityDocumentStorage(): IdentityDocumentStorage {
  const refuse = (): never => {
    throw new Error('[identity-document storage] IDENTITY_DOCUMENT_BUCKET is not set — no identity photo is stored, read or deleted by this process');
  };
  return {
    async put() {
      refuse();
    },
    async signedReadUrl() {
      return refuse();
    },
    async delete() {
      refuse();
    },
    async getBytes() {
      return refuse();
    },
  };
}

/** The store for this process's environment (see the header). Pass `process.env`. */
export function resolveIdentityDocumentStorage(env: IdentityDocumentStorageEnv): IdentityDocumentStorage {
  return resolveBucketStorage<IdentityDocumentStorage>(env, 'IDENTITY_DOCUMENT_BUCKET', {
    google: createGcsIdentityDocumentStorage,
    localDisk: () => createLocalFsIdentityDocumentStorage(),
    refusing: createUnconfiguredIdentityDocumentStorage(),
  });
}

/** `true` when this environment has NO bucket and is production — the caller logs ONE boot line saying photos are refused. */
export function identityDocumentStorageIsUnconfigured(env: IdentityDocumentStorageEnv): boolean {
  return bucketIsUnconfigured(env, 'IDENTITY_DOCUMENT_BUCKET');
}
