// The ONE rule that turns a server's settings into its encryption keys — Story 14.9 (AC4.1, AC4.4). The api and the jobs worker both
// use it (`buildEncryptionDeps`, `buildJobsEncryptionDeps`), because what one writes the other must read and `apps` cannot import
// each other. Until this story they were two copies.
//
//   · `KMS_TEST_MODE=live` — Google Cloud KMS, under the keys the `ADMIN_…` settings name. ⛔ The signing key's VERSION is a setting
//     of its own, without a default: Google signs only under a version (F21), and another version gives other search values, so
//     nobody stored under the old one is found.
//   · production without it — ⛔ REFUSED (DL2, ADR-0006). The stand-in keys below come from the password pepper; what is saved under
//     them cannot be read once the real ones are set, and until this story production started on them and said nothing.
//   · unset or `fake` anywhere else — the stand-in keys, the same in both servers for the same pepper.

import { createHash } from 'node:crypto';

import { createCloudKmsProvider } from './cloud-kms-provider.js';
import { createFakeKmsProvider } from './fake-kms-provider.js';
import type { KmsKeyRef, KmsProvider } from './kms-provider.js';

export interface EncryptionMaterial {
  readonly kms: KmsProvider;
  readonly kekRef: KmsKeyRef;
  readonly hmacKeyRef: KmsKeyRef;
}

export interface EncryptionSettingsInput {
  /** Pass `process.env`. */
  readonly env: Readonly<Record<string, string | undefined>>;
  /** The password pepper; only the stand-in keys use it. */
  readonly pepper: string;
  /** Stands in front of every refusal, e.g. `jobs:deps`. */
  readonly who: string;
}

/** A deterministic 32-byte stand-in key (local work and CI only). */
function standInKey(label: string, pepper: string): Uint8Array {
  return new Uint8Array(createHash('sha256').update(`${label}|${pepper}`).digest());
}

export function buildEncryptionFromSettings({ env, pepper, who }: EncryptionSettingsInput): EncryptionMaterial {
  const production = env['NODE_ENV']?.trim().toLowerCase() === 'production';
  const mode = env['KMS_TEST_MODE'] ?? 'fake';

  if (mode === 'live') {
    const settings = {
      ADMIN_KEK_RESOURCE_NAME: env['ADMIN_KEK_RESOURCE_NAME'],
      ADMIN_HMAC_RESOURCE_NAME: env['ADMIN_HMAC_RESOURCE_NAME'],
      ADMIN_HMAC_KEY_VERSION: env['ADMIN_HMAC_KEY_VERSION'],
      ADMIN_KMS_LOCATION: env['ADMIN_KMS_LOCATION'],
      GOOGLE_CLOUD_PROJECT: env['GOOGLE_CLOUD_PROJECT'],
    };
    const missing = Object.entries(settings).filter(([, value]) => !value?.trim()).map(([name]) => name);
    if (missing.length > 0) throw new Error(`[${who}] KMS_TEST_MODE=live requires ${missing.join(', ')}`);
    const { ADMIN_KEK_RESOURCE_NAME, ADMIN_HMAC_RESOURCE_NAME, ADMIN_HMAC_KEY_VERSION, ADMIN_KMS_LOCATION, GOOGLE_CLOUD_PROJECT } =
      settings as Record<keyof typeof settings, string>;
    if (!/^[1-9]\d*$/.test(ADMIN_HMAC_KEY_VERSION)) {
      throw new Error(`[${who}] ADMIN_HMAC_KEY_VERSION must be the version of the signing key, a whole number from 1, got ${JSON.stringify(ADMIN_HMAC_KEY_VERSION)}`);
    }
    if (ADMIN_HMAC_RESOURCE_NAME.includes('/cryptoKeyVersions/')) {
      throw new Error(`[${who}] ADMIN_HMAC_RESOURCE_NAME is the key's name without a version; the version goes into ADMIN_HMAC_KEY_VERSION`);
    }
    const kekRef = { resourceName: ADMIN_KEK_RESOURCE_NAME };
    const hmacKeyRef = { resourceName: ADMIN_HMAC_RESOURCE_NAME, keyVersion: ADMIN_HMAC_KEY_VERSION };
    return {
      kms: createCloudKmsProvider({ kekRef, hmacKeyRef, projectId: GOOGLE_CLOUD_PROJECT, location: ADMIN_KMS_LOCATION }),
      kekRef,
      hmacKeyRef,
    };
  }

  if (production) {
    throw new Error(
      `[${who}] in production KMS_TEST_MODE must be 'live', got ${JSON.stringify(env['KMS_TEST_MODE'] ?? null)}: ` +
        `without it names, mobiles, PAN and bank details would be stored under stand-in keys`,
    );
  }
  if (mode !== 'fake') throw new Error(`[${who}] KMS_TEST_MODE must be 'fake' or 'live', got ${JSON.stringify(mode)}`);
  return {
    kms: createFakeKmsProvider({ kekBytes: standInKey('twt-admin-kek', pepper), hmacKeyBytes: standInKey('twt-admin-hmac', pepper) }),
    kekRef: { resourceName: 'fake:admin-kek' },
    hmacKeyRef: { resourceName: 'fake:admin-hmac' },
  };
}
