// THE DECEASED MEMBER'S NAME FOR A CLAIM TEXT — moved out of the suspicion child by Story 6.42 (Task 5.1; DL12), so the two jobs that text a claimant
// share ONE copy of the steps: the Pariwar's name mode → the KYC name decrypted → the erased sentinel → the mode-resolved name (`-181`) → the two
// boxes (`smsMemberName`, `2026-10-22-379` Q1 A: whole up to 60, else the Panel's shortened form). A name that STILL does not fit goes on UNCHANGED as
// `member1`: the send core refuses it before any send (`value_too_long` + alarm — `2026-10-22-380` decision 5).
// ⛔ It writes nothing, ⛔ it alarms nothing, ⛔ a name in a log line: the caller records what it returns.
// ⚠ TWO calls, on purpose: the mode is read in its OWN transaction BEFORE the claiming one (⛔ a catch inside that one), the name only AFTER it
// commits (⛔ KMS under the claim-row lock).

import { encryption, kyc as kycDomain, member as memberDomain, notifications, withPariwarScope, type Db, type ids } from '@twt/domain';

import type { ClaimCorrectionReminderDeps } from './claim-correction-reminders.js';
import { smsMemberName } from './sms-member-name.js';

export type DeceasedNameDeps = Pick<ClaimCorrectionReminderDeps, 'pool' | 'encryption'>;

export type DeceasedNameMode = Awaited<ReturnType<typeof kycDomain.resolvePublicNamePresentationMode>>;

/** The Pariwar's name mode, in its OWN scope transaction. A throw is the caller's to classify (transient). */
export function readDeceasedNameMode(deps: DeceasedNameDeps, pariwarId: ids.PariwarId): Promise<DeceasedNameMode> {
  return withPariwarScope(deps.pool, pariwarId, (db: Db) => kycDomain.resolvePublicNamePresentationMode(db, pariwarId));
}

export type DeceasedNameForSms =
  | { readonly kind: 'boxes'; readonly member1: string; readonly member2: string }
  /** ⛔ A name to send: none on record, erased, or empty once resolved. */
  | { readonly kind: 'no_name'; readonly reason: 'none' | 'erased' | 'unresolvable' }
  /** The KYC name could ⛔ be decrypted now — transient. */
  | { readonly kind: 'decrypt_failed' };

/** ⭐ The name in its two boxes. Called AFTER the claiming commit. */
export async function deceasedNameForSms(
  deps: DeceasedNameDeps,
  input: { readonly pariwarId: ids.PariwarId; readonly deceasedMemberId: ids.MemberId; readonly mode: DeceasedNameMode },
): Promise<DeceasedNameForSms> {
  const { pariwarId } = input;
  const profile = await withPariwarScope(deps.pool, pariwarId, (db: Db) => kycDomain.getMemberKycProfile(db, pariwarId, input.deceasedMemberId));
  if (!profile || profile.nameCiphertext === null) return { kind: 'no_name', reason: 'none' };
  let storedName: string;
  try {
    storedName = await encryption.decryptKycField(profile.nameCiphertext, pariwarId, deps.encryption);
  } catch {
    return { kind: 'decrypt_failed' };
  }
  if (storedName === memberDomain.ANONYMIZED_SENTINEL) return { kind: 'no_name', reason: 'erased' };
  const member = notifications.resolveMemberFacingDeceasedName(input.mode, storedName);
  if (member === '') return { kind: 'no_name', reason: 'unresolvable' };
  const chosen = smsMemberName(member);
  const [member1, member2] = chosen.kind === 'too_long' ? [member, ''] : chosen.boxes;
  return { kind: 'boxes', member1, member2 };
}
