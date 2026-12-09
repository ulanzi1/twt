// The field worker's Tier-1 encryption and mobile blind index — Story 13.1 (Task 1; QE4, G6).
//
// Encryption is an APP-LAYER concern (G6, deferred-work T10): the registration route seals the worker's name and mobile
// HERE, BEFORE the domain writer, and the domain command receives three opaque strings. A hybrid of the two twins:
//   · the Tier-1 envelope — `claims/claim-contact-crypto.ts` (keyed on the worker's REAL `pariwarId`, class
//     `field_worker`, matching `piiColumn(1, 'field_worker')`);
//   · the keyed hash — `@twt/domain` `claim/correction-crypto.ts` (`correctionNumberHash`): `blindIndex` of the NORMALISED
//     E.164 number under the NEW class `field_worker_mobile`, bound to the REAL `pariwarId` — ⛔ never STORE `mobileBlindIndex`
//     on a worker row: it is the MEMBER login key (`member_mobile` under `MEMBER_IDENTITY_NAMESPACE`), and storing it would make a
//     worker row joinable to a member's login hash. Story 13.3d (`-559` (ii) / (iv)) COMPUTES it here (`memberNumberIndexFor`) for
//     the number-role check only — to ask "is this number a member's?" and to key the number-role lock — and never writes it anywhere.
// Normalisation (`normalizeMobile`) and the name rules are the handler's content checks and run BEFORE this module; it
// takes the already-normalised values. Each call fires one KMS audit line (TR5: three per registration, asynchronous — FOUR since
// Story 13.3a: the registration route also computes the worker's LOGIN hash through `fieldWorkerLoginIndexFor`, BESIDE the seal — `-557`; FIVE since Story 13.3d: the MEMBER hash of the typed number,
// `memberNumberIndexFor`, for the number-role check, AFTER the district check and BEFORE the seal).
//
// ⛔ NEVER log a plaintext or a decrypted value; ⛔ never put one in an event payload, an audit line or an error body (I8).
// Story 13.1a added the DECRYPT (`decryptFieldWorkerField`) for its audited reads (AD9) — called only AFTER the caller has
// written its actor-naming audit line (AD7) and released the hook's transaction. Story 13.1b (AD6) moved it to `@twt/domain`
// (`field-worker/crypto.ts`), because the code SMS sweep in `apps/jobs` needs it; it is re-exported here, so no call site moved.
// ⛔ Error classes here (13.1's handler unit test mocks this module with ONE export — TR10): they live in `errors.ts`.

import { encryption, fieldWorker } from '@twt/domain';

import { FIELD_WORKER_FIELD_CLASS, FIELD_WORKER_MOBILE_FIELD_CLASS, type EncryptionDeps } from '../../context.js';

export const decryptFieldWorkerField = fieldWorker.decryptFieldWorkerField;

/** The three stored strings of a worker's identity — what `registerFieldWorker` writes. */
export interface SealedFieldWorkerIdentity {
  readonly nameCiphertext: string;
  readonly mobileCiphertext: string;
  readonly mobileBlindIndex: string;
}

/** Tier-1 envelope ciphertext (serialized `enc:v1:…`) of a field-worker field. */
export async function encryptFieldWorkerField(value: string, pariwarId: string, enc: EncryptionDeps): Promise<string> {
  const ct = await encryption.encryptTier1(
    Buffer.from(value, 'utf-8'),
    { pariwarId, fieldClass: FIELD_WORKER_FIELD_CLASS },
    enc.kms,
    enc.kekRef,
  );
  return encryption.serializeEnvelope(ct);
}

/** The keyed hash of a NORMALISED E.164 mobile (`normalizeMobile`'s output), bound to the worker's REAL Pariwar. */
export function fieldWorkerMobileIndex(e164: string, pariwarId: string, enc: EncryptionDeps): Promise<string> {
  return encryption.blindIndex(FIELD_WORKER_MOBILE_FIELD_CLASS, e164, { pariwarId }, enc.kms, enc.hmacKeyRef);
}

/**
 * Story 13.3a (`2026-12-07-557` item 1; TR35, TR37) — the worker's LOGIN hash: the keyed hash of the SAME normalised E.164 the seal
 * receives, under the class `field_worker_login` and its FIXED namespace (the domain helper sets it — a caller cannot pass a Pariwar).
 * Computed BESIDE `sealFieldWorkerIdentity`, ⛔ inside it (13.1's handler unit test mocks this module export by export). One KMS HMAC.
 */
export function fieldWorkerLoginIndexFor(e164: string, enc: EncryptionDeps): Promise<string> {
  return encryption.fieldWorkerLoginIndex(e164, enc);
}

/**
 * Story 13.3d (`2026-12-07-559` (ii) / (iv); TR12) — the MEMBER blind index of a NORMALISED E.164 (`member_mobile`, the fixed member
 * namespace — the key `member_identities` is looked up by). ⛔ STORED on a worker row, logged, or put in an event or audit payload (I8):
 * it is computed for the number-role check and its lock only. One KMS HMAC (registration 2 → 3; undo / allowed appeal +1 — I7).
 */
export async function memberNumberIndexFor(e164: string, enc: EncryptionDeps): Promise<string> {
  const index = await encryption.mobileBlindIndex(e164, enc);
  // The callers pass `normalizeMobile`'s output, which always normalises again — a null here is a programming error.
  if (index === null) throw new Error('[field-worker] memberNumberIndexFor was given a number that does not normalise');
  return index;
}

/**
 * Seal a worker's ALREADY-VALIDATED name (NFC, trimmed) and E.164 mobile: two Tier-1 encrypts and one keyed hash. A KMS
 * failure propagates unmapped (the route answers 500 and nothing is written — the Errors table's last row).
 */
export async function sealFieldWorkerIdentity(
  identity: { readonly name: string; readonly mobileE164: string },
  pariwarId: string,
  enc: EncryptionDeps,
): Promise<SealedFieldWorkerIdentity> {
  const nameCiphertext = await encryptFieldWorkerField(identity.name, pariwarId, enc);
  const mobileCiphertext = await encryptFieldWorkerField(identity.mobileE164, pariwarId, enc);
  const mobileBlindIndex = await fieldWorkerMobileIndex(identity.mobileE164, pariwarId, enc);
  return { nameCiphertext, mobileCiphertext, mobileBlindIndex };
}
