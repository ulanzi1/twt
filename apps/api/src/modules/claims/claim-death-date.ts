// The accepted certificate's DATE OF DEATH, opened — ONE place (Story 6.39 wrote it inside the membership check's handler; ⭐ Story 6.39c moved it here for its
// second reader, the trustee's case). ⛔ A second place that opens the date, and ⛔ the domain: its claim files may not (the no-comparison fence).

import { claim as claimDomain, cycleCalendar, type ids, member as memberDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { EncryptionDeps } from '../../context.js';
import { decryptDeathCertificateReviewField } from './death-certificate-crypto.js';

type Db = Parameters<typeof claimDomain.getClaimCase>[0];

/** The accepted certificate's date of death, as a handler can use it. */
export type DeathDate =
  | { readonly state: 'none' }
  | { readonly state: 'readable'; readonly reviewId: string; readonly date: string }
  | { readonly state: 'unreadable' | 'anonymized'; readonly reviewId: string };

/**
 * Open the CURRENT accepted certificate's date of death. `none` while there is no accepted review; `anonymized` for
 * the RTBF sentinel (it DECRYPTS cleanly — it must be named, or it would be compared as a date); `unreadable` for a
 * failed / empty decrypt or a value that is not a real calendar date. ⛔ The date is never logged.
 */
export async function readDeathDate(
  db: Db,
  pariwarId: ids.PariwarId,
  claimCaseId: ids.ClaimId,
  enc: EncryptionDeps,
  log: FastifyRequest['log'],
): Promise<DeathDate> {
  const accepted = await claimDomain.getCurrentAcceptedDeathCertificate(db, pariwarId, claimCaseId);
  if (!accepted) return { state: 'none' };
  const reviewId = accepted.reviewId as string;
  let value: string;
  try {
    value = await decryptDeathCertificateReviewField(accepted.acceptedDateCiphertext, pariwarId, enc);
  } catch (err) {
    // ⚠ The class name only — ⛔ never the ciphertext or a fragment of a decrypt.
    log.warn({ err: err instanceof Error ? err.name : 'unknown', claimCaseId }, 'claim: accepted certificate date unreadable');
    return { state: 'unreadable', reviewId };
  }
  if (value === memberDomain.ANONYMIZED_SENTINEL) return { state: 'anonymized', reviewId };
  if (value === '' || !cycleCalendar.isRealCalendarDate(value)) return { state: 'unreadable', reviewId };
  return { state: 'readable', reviewId, date: value };
}
