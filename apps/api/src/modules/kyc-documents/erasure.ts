// Story 3.16 (DL7 (c)) — the identity photos' OBJECTS on ERASURE. `anonymizeMember` marks the rows `erased` IN the scope tx and
// RETURNS their keys (Tier-1 ciphertext); the two erasure callers (`rtbf/handlers.ts`, `member-data-rights/handlers.ts`) delete
// the objects here, AFTER COMMIT — storage is ⛔ transactional — and record each deletion (`recordIdentityDocumentObjectDeleted`,
// key NULLed). Best-effort: a failure is logged and the sweep retries it (DL7 (i)); it never fails the erasure.

import { ids, kyc } from '@twt/domain';
import type { FastifyBaseLogger } from 'fastify';

import type { AppDeps } from '../../context.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { decryptIdentityDocumentKey } from './crypto.js';

export async function deleteIdentityDocumentsAfterErasure(
  deps: AppDeps,
  log: FastifyBaseLogger,
  pariwarId: string,
  copies: readonly kyc.DestroyedCopy[],
): Promise<void> {
  for (const copy of copies) {
    try {
      await deps.identityDocumentStorage.delete(await decryptIdentityDocumentKey(copy.storageObjectKeyCiphertext, pariwarId, deps.encryption));
      const tx = await openScopeTx(deps, pariwarId);
      let ok = false;
      try {
        await kyc.recordIdentityDocumentObjectDeleted(tx.tx, ids.pariwarId(pariwarId), copy.documentId);
        ok = true;
      } finally {
        await closeScopeTx(tx, ok);
      }
    } catch (err) {
      log.warn({ errorName: err instanceof Error ? err.name : typeof err }, 'identity-documents: photo delete after erasure failed — the sweep retries it');
    }
  }
}
