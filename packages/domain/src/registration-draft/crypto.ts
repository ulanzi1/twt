// Story 13.9 — the ONE place a draft's contents are sealed and opened (class `registration_draft`, `rowKey = draft_id`).
//
// Bound to the draft, so one draft's ciphertext cannot be opened as another's. A refusal's two values are COPIED ciphertext and open the same
// way, with the deleted draft's id. ⛔ Call either inside a transaction (TR13). ⛔ A plaintext in any log or error.
// The failure is classified by WHERE it happened, as `field-worker/crypto.ts` does (`-449`).

import * as encryption from '../encryption/index.js';
import { REGISTRATION_DRAFT_FIELD_CLASS } from '../encryption/field-classes.js';
import type { KmsKeyRef, KmsProvider } from '../encryption/kms-provider.js';
import { RegistrationDraftDecryptUnavailableError, RegistrationDraftUnreadableError } from './errors.js';

/** Structural: the API's and the jobs' encryption deps both satisfy it. */
export interface RegistrationDraftCryptoDeps {
  readonly kms: KmsProvider;
  readonly kekRef: KmsKeyRef;
}

const GRPC_INVALID_ARGUMENT = 3;

const contextOf = (pariwarId: string, draftId: string) => ({
  pariwarId: pariwarId.toLowerCase(),
  fieldClass: REGISTRATION_DRAFT_FIELD_CLASS,
  rowKey: draftId.toLowerCase(),
});

export async function sealDraftValue(
  value: string,
  draft: { readonly pariwarId: string; readonly draftId: string },
  enc: RegistrationDraftCryptoDeps,
): Promise<string> {
  const sealed = await encryption.encryptTier1(Buffer.from(value, 'utf-8'), contextOf(draft.pariwarId, draft.draftId), enc.kms, enc.kekRef);
  return encryption.serializeEnvelope(sealed);
}

export async function openDraftValue(
  serialized: string,
  draft: { readonly pariwarId: string; readonly draftId: string },
  enc: RegistrationDraftCryptoDeps,
): Promise<string> {
  let envelope: ReturnType<typeof encryption.parseEnvelope>;
  try {
    envelope = encryption.parseEnvelope(serialized);
  } catch {
    throw new RegistrationDraftUnreadableError('envelope');
  }
  if (envelope.aadShape !== 'v1') throw new RegistrationDraftUnreadableError('envelope');
  let unwrapped = false;
  const kms = new Proxy(enc.kms, {
    get(t, prop) {
      const value: unknown = Reflect.get(t, prop, t);
      if (typeof value !== 'function') return value;
      if (prop !== 'decryptDek') return (value as (...a: unknown[]) => unknown).bind(t);
      return async (...args: unknown[]) => {
        const dek: unknown = await (value as (...a: unknown[]) => Promise<unknown>).apply(t, args);
        unwrapped = true;
        return dek;
      };
    },
  });
  try {
    const bytes = await encryption.decryptTier1(envelope, contextOf(draft.pariwarId, draft.draftId), kms, enc.kekRef);
    return Buffer.from(bytes).toString('utf-8');
  } catch (err) {
    if (unwrapped) throw new RegistrationDraftUnreadableError('authentication');
    if (typeof err === 'object' && err !== null && (err as { code?: unknown }).code === GRPC_INVALID_ARGUMENT) {
      throw new RegistrationDraftUnreadableError('key_rejected');
    }
    throw new RegistrationDraftDecryptUnavailableError();
  }
}
