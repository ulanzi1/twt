// Where a process keeps uploaded files — Story 14.9 (AC5; DL3; deferred-work R25). ONE rule for every kind of upload, used by the api
// and the jobs worker, so the two can never disagree about where a file lies. (Story 3.16 made it for the ID photos.)
//
//   · the kind's bucket is named           → Google's store;
//   · not named, `NODE_ENV=production`     → ⛔ the local disk: a store that REFUSES every call, and one line at the start that names the
//                                            setting. A container's disk is gone at the next release, and the other server never sees
//                                            it: the api would accept a family's paper and lose it, and the worker would "delete" a
//                                            file by finding nothing and record it as deleted;
//   · not named, anywhere else (dev, CI)   → the local disk both processes share.
//
// A refusal does not stop the process: it serves everything else, and that upload works once the bucket is set.
// ⛔ Never build the refusing store as a `Proxy`: `await` asks an object for `then`, and a store that refuses that breaks its caller.

import type {
  BankStatementStorage,
  ClaimDocumentStorage,
  HelpdeskAttachmentStorage,
  MemorialPhotoStorage,
  SelfVerifyScreenshotStorage,
} from '@twt/contracts';

import { createGcsBankStatementStorage } from '../bank-statement-storage/gcs.js';
import { createLocalFsBankStatementStorage } from '../bank-statement-storage/local-fs.js';
import { createGcsClaimDocumentStorage } from '../claim-document-storage/gcs.js';
import { createLocalFsClaimDocumentStorage } from '../claim-document-storage/local-fs.js';
import { createGcsHelpdeskAttachmentStorage } from '../helpdesk-attachment-storage/gcs.js';
import { createLocalFsHelpdeskAttachmentStorage } from '../helpdesk-attachment-storage/local-fs.js';
import { createGcsMemorialPhotoStorage } from '../memorial-photo-storage/gcs.js';
import { createLocalFsMemorialPhotoStorage } from '../memorial-photo-storage/local-fs.js';
import { createGcsSelfVerifyScreenshotStorage } from '../self-verify-screenshot-storage/gcs.js';
import { createLocalFsSelfVerifyScreenshotStorage } from '../self-verify-screenshot-storage/local-fs.js';
import { bucketIsUnconfigured, resolveBucketStorage, type BucketStorageEnv, type BucketStores } from './rule.js';

/** Writes the one line a production process without the bucket logs at its start. */
export type ReportUnconfigured = (line: string) => void;

function resolveStore<Storage>(
  env: BucketStorageEnv,
  setting: string,
  what: string,
  report: ReportUnconfigured,
  stores: Omit<BucketStores<Storage>, 'refusing'> & { readonly refusing: (refuse: () => Promise<never>) => Storage },
): Storage {
  if (bucketIsUnconfigured(env, setting)) {
    report(`boot: ${setting} is NOT set in production — ${what} are neither stored, read nor deleted by this process until it is`);
  }
  const refuse = (): Promise<never> =>
    Promise.reject(new Error(`[storage] ${setting} is not set — ${what} are neither stored, read nor deleted by this process`));
  return resolveBucketStorage(env, setting, { ...stores, refusing: stores.refusing(refuse) });
}

/** Claim documents: death certificates, family papers. */
export const resolveClaimDocumentStorage = (env: BucketStorageEnv, report: ReportUnconfigured): ClaimDocumentStorage =>
  resolveStore<ClaimDocumentStorage>(env, 'CLAIM_DOCUMENT_BUCKET', 'claim documents', report, {
    google: createGcsClaimDocumentStorage,
    localDisk: () => createLocalFsClaimDocumentStorage(),
    refusing: (refuse) => ({ put: refuse, getBytes: refuse, signedReadUrl: refuse, delete: refuse }),
  });

/** Bank statements. */
export const resolveBankStatementStorage = (env: BucketStorageEnv, report: ReportUnconfigured): BankStatementStorage =>
  resolveStore<BankStatementStorage>(env, 'BANK_STATEMENT_BUCKET', 'bank statements', report, {
    google: createGcsBankStatementStorage,
    localDisk: () => createLocalFsBankStatementStorage(),
    refusing: (refuse) => ({ put: refuse, getBytes: refuse, signedReadUrl: refuse, delete: refuse }),
  });

/** The pictures a member sends to have a payment checked. */
export const resolveSelfVerifyScreenshotStorage = (env: BucketStorageEnv, report: ReportUnconfigured): SelfVerifyScreenshotStorage =>
  resolveStore<SelfVerifyScreenshotStorage>(env, 'SELF_VERIFY_SCREENSHOT_BUCKET', 'self-verify pictures', report, {
    google: createGcsSelfVerifyScreenshotStorage,
    localDisk: () => createLocalFsSelfVerifyScreenshotStorage(),
    refusing: (refuse) => ({ put: refuse, getBytes: refuse, signedReadUrl: refuse, delete: refuse }),
  });

/** Files attached to a helpdesk ticket (its port has no `getBytes`). */
export const resolveHelpdeskAttachmentStorage = (env: BucketStorageEnv, report: ReportUnconfigured): HelpdeskAttachmentStorage =>
  resolveStore<HelpdeskAttachmentStorage>(env, 'HELPDESK_ATTACHMENT_BUCKET', 'helpdesk attachments', report, {
    google: createGcsHelpdeskAttachmentStorage,
    localDisk: () => createLocalFsHelpdeskAttachmentStorage(),
    refusing: (refuse) => ({ put: refuse, signedReadUrl: refuse, delete: refuse }),
  });

/** The photos of a family's memorial. */
export const resolveMemorialPhotoStorage = (env: BucketStorageEnv, report: ReportUnconfigured): MemorialPhotoStorage =>
  resolveStore<MemorialPhotoStorage>(env, 'MEMORIAL_PHOTO_BUCKET', 'memorial photos', report, {
    google: createGcsMemorialPhotoStorage,
    localDisk: () => createLocalFsMemorialPhotoStorage(),
    refusing: (refuse) => ({ put: refuse, getBytes: refuse, signedReadUrl: refuse, delete: refuse }),
  });
