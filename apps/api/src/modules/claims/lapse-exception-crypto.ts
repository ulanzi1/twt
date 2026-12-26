// Story 6.39c (DL11, DL11a) — the Tier-1 seam of a trustee's decision about a lapsed membership: the written reasons and the note on the proof seen. ONE field
// class, declared once in `@twt/domain` (the erasure scrub binds the same). ⛔ Neither text in an event, a log line, an audit context or a write's response.

import { encryption } from '@twt/domain';

import { CLAIM_LAPSE_EXCEPTION_FIELD_CLASS, type EncryptionDeps } from '../../context.js';

const contextOf = (pariwarId: string) => ({ pariwarId, fieldClass: CLAIM_LAPSE_EXCEPTION_FIELD_CLASS });

export async function encryptLapseExceptionText(value: string, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  return encryption.serializeEnvelope(await encryption.encryptTier1(Buffer.from(value, 'utf-8'), contextOf(pariwarId), deps.kms, deps.kekRef));
}

export async function decryptLapseExceptionText(serialized: string, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  const bytes = await encryption.decryptTier1(encryption.parseEnvelope(serialized), contextOf(pariwarId), deps.kms, deps.kekRef);
  return Buffer.from(bytes).toString('utf-8');
}
