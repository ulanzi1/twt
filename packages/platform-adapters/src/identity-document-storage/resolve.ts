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

import type { IdentityDocumentStorage } from '@twt/contracts';

import { createGcsIdentityDocumentStorage } from './gcs.js';
import { createLocalFsIdentityDocumentStorage } from './local-fs.js';

export interface IdentityDocumentStorageEnv {
  readonly IDENTITY_DOCUMENT_BUCKET?: string | undefined;
  readonly GOOGLE_CLOUD_PROJECT?: string | undefined;
  readonly NODE_ENV?: string | undefined;
}

/** The API's config lower-cases `NODE_ENV`, so `Production` is production there — and must be here (patch review F4a). */
const isProduction = (env: IdentityDocumentStorageEnv): boolean => env.NODE_ENV?.trim().toLowerCase() === 'production';

/**
 * The bucket name this environment names, or `undefined`. A value that is only whitespace is ⛔ a bucket (code review R40): `" "` or
 * an untrimmed typo would build a GCS store for a bucket that does not exist, log no boot line, and — if the SDK answers a missing
 * bucket's delete with success — let the sweep stamp `object_deleted_at` while the photos remain.
 */
const bucketOf = (env: IdentityDocumentStorageEnv): string | undefined => {
  const name = env.IDENTITY_DOCUMENT_BUCKET?.trim();
  return name === undefined || name === '' ? undefined : name;
};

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
  const bucketName = bucketOf(env);
  if (bucketName !== undefined) {
    const projectId = env.GOOGLE_CLOUD_PROJECT?.trim(); // a blank project is no project (code review round 2, S9) — ⛔ `projectId: " "`
    return createGcsIdentityDocumentStorage({
      bucketName,
      ...(projectId ? { projectId } : {}),
    });
  }
  return isProduction(env) ? createUnconfiguredIdentityDocumentStorage() : createLocalFsIdentityDocumentStorage();
}

/** `true` when this environment has NO bucket and is production — the caller logs ONE boot line saying photos are refused. */
export function identityDocumentStorageIsUnconfigured(env: IdentityDocumentStorageEnv): boolean {
  return bucketOf(env) === undefined && isProduction(env);
}
