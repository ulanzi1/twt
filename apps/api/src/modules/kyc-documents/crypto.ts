// Story 3.16 (DL6) — the identity photo's OBJECT KEY is Tier-1 (`member_identity_documents.storage_object_key_ciphertext`):
// encrypted before the row is written, decrypted only to delete the object or mint a signed link. ⛔ The key in a log line, an
// event, an audit line or a response.

import { encryption } from '@twt/domain';

import { type EncryptionDeps, MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS } from '../../context.js';

export async function encryptIdentityDocumentKey(key: string, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  const ct = await encryption.encryptTier1(
    Buffer.from(key, 'utf-8'),
    { pariwarId, fieldClass: MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS },
    deps.kms,
    deps.kekRef,
  );
  return encryption.serializeEnvelope(ct);
}

export async function decryptIdentityDocumentKey(serialized: string, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  const bytes = await encryption.decryptTier1(
    encryption.parseEnvelope(serialized),
    { pariwarId, fieldClass: MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS },
    deps.kms,
    deps.kekRef,
  );
  return Buffer.from(bytes).toString('utf-8');
}

/**
 * The object key (DL6): server-minted, and never sent to a client as a key. ⚠ It is ⛔ opaque (code review R24): it is rebuilt from
 * three plaintext columns of the SAME row (`pariwar_id`, `member_id`, `document_id`), so encrypting it as Tier-1 hides nothing from
 * anyone who can read the row — the envelope protects it only at rest in a backup or a partial leak of one column. The ids ARE the
 * object's name, so they appear in every signed URL staff receive and in any proxy or access log on its path. If that is ever
 * unwanted, mint a random object name and keep it only inside the envelope.
 */
export function identityDocumentObjectKey(pariwarId: string, memberId: string, documentId: string): string {
  return `pariwar/${pariwarId.toLowerCase()}/identity-documents/${memberId.toLowerCase()}/${documentId.toLowerCase()}`;
}
