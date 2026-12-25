// Story 6.22c (AC12) — the papers brought to prove succession to a member who is erased. `anonymizeMember` returns their storage keys (Tier-1
// ciphertext, read before the scrub); the two erasure callers (`rtbf/handlers.ts`, `member-data-rights/handlers.ts`) delete the OBJECTS here,
// AFTER COMMIT — storage is ⛔ transactional. Best-effort: a failure is logged and ⛔ fails the erasure. ⚠ The row's key is already scrubbed by then,
// so a failed delete leaves an object nothing points at; the log line is the only trace (the memorial photos' own limit).

import { encryption } from '@twt/domain';
import type { FastifyBaseLogger } from 'fastify';

import type { AppDeps } from '../../context.js';
import { decryptFindingField } from './nominee-finding-crypto.js';

export async function deleteSuccessionPapersAfterErasure(
  deps: Pick<AppDeps, 'claimDocumentStorage' | 'encryption'>,
  log: FastifyBaseLogger,
  pariwarId: string,
  keyCiphertexts: readonly string[],
): Promise<void> {
  for (const ciphertext of keyCiphertexts) {
    try {
      if (typeof deps.claimDocumentStorage.delete !== 'function') throw new Error('this storage cannot delete');
      await deps.claimDocumentStorage.delete(await decryptFindingField(ciphertext, encryption.CLAIM_SUCCESSION_FIELD_CLASS, pariwarId, deps.encryption));
    } catch (err) {
      log.error({ errorName: err instanceof Error ? err.name : typeof err }, 'succession: a paper could not be deleted after an erasure');
    }
  }
}
