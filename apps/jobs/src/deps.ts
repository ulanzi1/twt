// apps/jobs KMS dependency construction — Story 3.11 (Task 4).
//
// The data-export build worker DECRYPTS the member's Tier-1 profile fields (member is the legitimate audience) and RE-encrypts the
// whole ZIP for at-rest storage; the api's download handler decrypts it. Both servers must resolve the IDENTICAL keys, or the
// round-trip fails. Until Story 14.9 this file was a by-value copy of the api's; now both call the one rule in `@twt/domain`
// (`buildEncryptionFromSettings`): the same settings, the same stand-in keys, the same refusal in production.

import { encryption } from '@twt/domain';

/** The subset of encryption material the data-export build worker needs (envelope encrypt/decrypt). */
export interface JobsEncryptionDeps {
  readonly kms: encryption.KmsProvider;
  readonly kekRef: encryption.KmsKeyRef;
  readonly hmacKeyRef: encryption.KmsKeyRef;
}

/** Build the jobs-side encryption deps from the process's settings (see the header). */
export function buildJobsEncryptionDeps(pepper: string): JobsEncryptionDeps {
  return encryption.buildEncryptionFromSettings({ env: process.env, pepper, who: 'jobs:deps' });
}
