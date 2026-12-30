// The PAPERS of an erased member's claims: brought to prove succession (Story 6.22c AC12), or sent by the family with a review (⭐ Story 6.43 AC15; the caller names the
// field class of the keys it passes). `anonymizeMember` returns their storage keys (Tier-1 ciphertext, read before the scrub); the two erasure callers (`rtbf/handlers.ts`, `member-data-rights/handlers.ts`) delete the OBJECTS here,
// AFTER COMMIT — storage is ⛔ transactional. Best-effort: a failure is logged and ⛔ fails the erasure. ⚠ The row's key is already scrubbed by then,
// so a failed delete leaves an object nothing points at; the log line is the only trace (the memorial photos' own limit).

import { encryption } from '@twt/domain';
import type { FastifyBaseLogger } from 'fastify';

import type { AppDeps } from '../../context.js';
import { decryptFindingField } from './nominee-finding-crypto.js';

export async function deleteClaimPapersAfterErasure(
  deps: Pick<AppDeps, 'claimDocumentStorage' | 'encryption'>,
  log: FastifyBaseLogger,
  pariwarId: string,
  fieldClass: typeof encryption.CLAIM_SUCCESSION_FIELD_CLASS | typeof encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS,
  keyCiphertexts: readonly string[],
): Promise<void> {
  for (const ciphertext of keyCiphertexts) {
    try {
      if (typeof deps.claimDocumentStorage.delete !== 'function') throw new Error('this storage cannot delete');
      await deps.claimDocumentStorage.delete(await decryptFindingField(ciphertext, fieldClass, pariwarId, deps.encryption));
    } catch (err) {
      log.error({ errorName: err instanceof Error ? err.name : typeof err, fieldClass }, 'claim papers: one could not be deleted after an erasure');
    }
  }
}
