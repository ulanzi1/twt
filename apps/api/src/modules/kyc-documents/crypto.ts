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

/** The object key (DL6): opaque, server-minted, ⛔ ever sent to the client. */
export function identityDocumentObjectKey(pariwarId: string, memberId: string, documentId: string): string {
  return `pariwar/${pariwarId.toLowerCase()}/identity-documents/${memberId.toLowerCase()}/${documentId.toLowerCase()}`;
}
