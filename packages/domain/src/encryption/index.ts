// @twt/domain encryption substrate per AR-12 + architecture §2.7 + §5.2 + §5.9
// + §Cross-cutting concerns line 4539.
//
// Public API:
//   - Tier model: PiiTier, PII_TIER_1/2/3
//   - KMS seam: KmsProvider, KmsKeyRef, EncryptionContext
//   - Providers: createCloudKmsProvider (production), createFakeKmsProvider (tests);
//     buildEncryptionFromSettings chooses between them from a server's settings
//   - Tier-1 envelope: encryptTier1, decryptTier1, Tier1Ciphertext,
//                      serializeEnvelope, parseEnvelope
//   - Tier-2 blind index: blindIndex
//   - Tier-3 pass-through: passThroughTier3, TIER_3_MARKER
//   - Drizzle integration: piiColumn, withEncryptionContext,
//                           encryptionContextStorage, getEncryptionStore,
//                           EncryptionStore

export type { PiiTier } from './tiers.js';
export { PII_TIER_1, PII_TIER_2, PII_TIER_3 } from './tiers.js';

export type { EncryptionContext, KmsAuditContext, KmsKeyRef, KmsProvider } from './kms-provider.js';

export {
  encryptTier1,
  decryptTier1,
  serializeEnvelope,
  parseEnvelope,
  type Tier1Ciphertext,
} from './envelope.js';

export {
  BATCH_HMAC_MAX_IN_FLIGHT,
  blindIndex,
  blindIndexMany,
  createConcurrencyLimiter,
  type BatchHmacAudit,
  type ConcurrencyLimiter,
} from './blind-index.js';

export { passThroughTier3, TIER_3_MARKER } from './pass-through.js';

export {
  piiColumn,
  withEncryptionContext,
  encryptionContextStorage,
  getEncryptionStore,
  type EncryptionStore,
  type PiiColumnConfig,
} from './column.js';

export { createCloudKmsProvider, type CloudKmsProviderOpts } from './cloud-kms-provider.js';
export { createFakeKmsProvider } from './fake-kms-provider.js';
// Story 14.9 (AC4) — a server's keys from its settings, one rule for the api and the jobs worker.
export { buildEncryptionFromSettings, type EncryptionMaterial, type EncryptionSettingsInput } from './from-settings.js';

// Story 8.8 (Task 1) — the member PII field-class constants + the field crypto helpers, relocated
// from apps/api so apps/jobs' live notification fan-out can resolve delivery targets under the SAME
// encryption context the apps/api write path used (apps cannot import apps). apps/api re-exports
// every symbol below from its original module, so no apps/api call site changed.
export {
  ADMIN_GLOBAL_NAMESPACE,
  MEMBER_IDENTITY_NAMESPACE,
  MEMBER_MOBILE_FIELD_CLASS,
  MEMBER_KYC_FIELD_CLASS,
  MEMBER_DEVICE_TOKEN_FIELD_CLASS,
  // Story 6.19b (Task 4) — relocated for the correction-reminder job (apps/jobs), + the number-hash class.
  MEMBER_NOMINEE_FIELD_CLASS,
  CLAIM_CONTACT_FIELD_CLASS,
  CLAIM_CONTACT_MOBILE_FIELD_CLASS,
  // Story 6.26a (GI5) — the date-of-death blind-index class (one class for the inspection AND the review).
  DEATH_DATE_INDEX_FIELD_CLASS,
  ANSWER_CODE_INDEX_FIELD_CLASS,
  // Story 11b.4 (MA5 / MA15) — the family memorial's Tier-1 class (the words, the alt text, the reviewer's notes).
  MEMORIAL_FIELD_CLASS,
  // Story 6.22 (DL1 / DL15) — the fraud investigation's flag and finding notes.
  CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS,
  // Story 6.22c — a nominee's investigation (notes, the reason read out) and a payment on proof of succession (the person, papers, notes).
  CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS,
  CLAIM_SUCCESSION_FIELD_CLASS,
  // Story 6.43 — what a family writes and sends with its review.
  CLAIM_APPEAL_FAMILY_FIELD_CLASS,
  // Story 6.22f (H3) — a re-file confirmation's note (relocated from the API for the erasure).
  CLAIM_REFILE_CONFIRMATION_FIELD_CLASS,
  FRAUD_REGISTER_BAN_FIELD_CLASS,
  // Story 6.39 (DL1 / DL14) — the membership check's optional staff note.
  CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS,
  // Story 6.39c (DL11a) — a trustee's reasons and proof note on a lapse.
  CLAIM_LAPSE_EXCEPTION_FIELD_CLASS,
  // Story 6.39a (DL1) — the bank-date record's required staff note.
  CLAIM_FEE_BANK_DATE_FIELD_CLASS,
  // Story 3.13 (DL1 / DL14) — the identity check's staff note.
  MEMBER_IDENTITY_VALIDATION_FIELD_CLASS,
  MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS,
  // Story 12.5 (QE11 (A)) — a partner lead's sealed member fields.
  MODULE_LEAD_FIELDS_FIELD_CLASS,
  // Story 13.1 (QE4) — the field worker's Tier-1 class (name, mobile) and its disjoint mobile blind-index class.
  FIELD_WORKER_FIELD_CLASS,
  FIELD_WORKER_MOBILE_FIELD_CLASS,
  // Story 13.3a — the field worker's LOGIN hash class and its fixed namespace (`-557`).
  FIELD_WORKER_LOGIN_FIELD_CLASS,
  FIELD_WORKER_LOGIN_NAMESPACE,
  // Story 7.19 (AC11) — a family's password for its locked statement file.
  STATEMENT_PASSWORD_FIELD_CLASS,
  type FieldCryptoDeps,
} from './field-classes.js';
// Story 13.3a — the field worker's LOGIN index (fixed namespace inside both helpers).
export { fieldWorkerLoginIndex, fieldWorkerLoginIndexMany } from './field-worker-login.js';
export {
  encryptDeviceToken,
  decryptDeviceToken,
  deviceTokenBlindIndex,
  normalizeMobile,
  maskMobile,
  mobileBlindIndex,
  mobileBlindIndexMany,
  encryptMobile,
  decryptMobile,
  encryptKycField,
  decryptKycField,
} from './member-fields.js';
// Story 6.25 (`-299` RE8 (i), ADR-0040) — the ADMIN email's class, envelope context and decrypt, relocated from apps/api for the
// staff-email child in apps/jobs. ⚠ `decryptAdminEmail`'s callers are allowlisted by a source fence.
export { ADMIN_EMAIL_FIELD_CLASS, ADMIN_EMAIL_ENCRYPTION_CONTEXT, decryptAdminEmail } from './admin-email.js';
