// Story 6.22c — the Tier-1 seams of a nominee's investigation and of a payment on proof of succession: the notes, the lines read out, a succession
// person's details and their papers' storage keys. Two field classes, both declared once in `@twt/domain` (the erasure scrub binds the same).
// ⛔ None of it in an event, a log line, an audit context or a write's response (N7).

import type { ReadableErasable } from '@twt/contracts';
import { encryption, member as memberDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { EncryptionDeps } from '../../context.js';

export type NomineeFindingFieldClass =
  | typeof encryption.CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS
  | typeof encryption.CLAIM_SUCCESSION_FIELD_CLASS
  // ⭐ Story 6.43 — what a family writes and sends with its review: the same seams, its own class.
  | typeof encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS;

export async function encryptFindingField(value: string, fieldClass: NomineeFindingFieldClass, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  return encryption.serializeEnvelope(await encryption.encryptTier1(Buffer.from(value, 'utf-8'), { pariwarId, fieldClass }, deps.kms, deps.kekRef));
}

export async function decryptFindingField(serialized: string, fieldClass: NomineeFindingFieldClass, pariwarId: string, deps: EncryptionDeps): Promise<string> {
  const bytes = await encryption.decryptTier1(encryption.parseEnvelope(serialized), { pariwarId, fieldClass }, deps.kms, deps.kekRef);
  return Buffer.from(bytes).toString('utf-8');
}

/** One value for the screen: readable, erased, or could ⛔ be read — ⛔ a 500 for one bad envelope, and ⛔ silently blank. */
export async function toReadable(request: FastifyRequest, what: string, read: () => Promise<string>): Promise<ReadableErasable> {
  try {
    const value = await read();
    if (value === memberDomain.ANONYMIZED_SENTINEL) return { state: 'anonymized' };
    return value === '' ? { state: 'unreadable' } : { state: 'readable', value };
  } catch (err) {
    request.log.warn({ err: err instanceof Error ? err.name : 'unknown', what }, 'nominee-finding: a field could not be decrypted');
    return { state: 'unreadable' };
  }
}
