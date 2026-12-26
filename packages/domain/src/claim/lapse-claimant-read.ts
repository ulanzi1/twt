// Story 6.39c (DL10a, Task 4.7) — WHO the trustee asks, and whether there is a number to give them. Ids and ciphertext only: ⛔ nothing is decrypted here.
//
// `2026-12-26-656`: before a final answer the trustee must have asked the family, or tried to. The page names the claimant; the number is its own act.
// ⛔ A second rule about who may be phoned: the CONTACT RECORD's people, their correction chains and the people a finding withholds come from
// `readCertificateRecipients`, and `nomineeCallsCleared` (roster Row 34) is passed in by the api, as for every staff call. ⛔ Any nominee who is not the
// claimant; ⛔ the address.
//
// ⛔ IMPORT DISCIPLINE: nothing in the approval gate, the check or the decision writer imports this module (it reaches the certificate chase).

import type { Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import { getNomineeVersionsByIds } from '../nominee/declaration-history.js';
import { readCertificateRecipients } from './certificate-reminder.js';
import { readClaimContact } from './claim-contact-check.js';
import type { CorrectionMobileSource } from './correction-crypto.js';

/** `available` — there is a stored number that may be shown. Every other value says why not. */
export type LapseClaimantNumberState = 'available' | 'no_record' | 'agreement_not_live' | 'nominee_not_cleared' | 'nominee_withheld';

export interface LapseClaimant {
  /** The claimant's name AS STORED, with the source that decides its decrypt context; `null` ⇒ nobody is recorded. */
  readonly name: { readonly ciphertext: string; readonly source: CorrectionMobileSource } | null;
  readonly number: LapseClaimantNumberState;
  /** Set exactly when `number` is `available`. */
  readonly mobile: { readonly ciphertext: string; readonly source: CorrectionMobileSource } | null;
}

export async function readLapseClaimant(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  opts: { readonly nomineeCallsCleared: boolean },
): Promise<LapseClaimant> {
  const { contact } = await readClaimContact(db, pariwarId, claimCaseId);
  if (contact === null) return { name: null, number: 'no_record', mobile: null };
  const recipients = await readCertificateRecipients(db, pariwarId, claimCaseId);
  const person = recipients.people.find((p) => p.isClaimant);

  const nomineeVersionId = contact.claimantNomineeVersionId as string | null;
  let name: LapseClaimant['name'] = null;
  if (nomineeVersionId !== null) {
    // The HEAD of the chain when it is known (a corrected name), else the version the record points at.
    const [version] = await getNomineeVersionsByIds(db, pariwarId, [person?.versionId ?? nomineeVersionId]);
    if (version?.nameCiphertext != null) name = { ciphertext: version.nameCiphertext, source: 'member_nominee' };
  } else if (contact.claimantNameCiphertext != null) {
    name = { ciphertext: contact.claimantNameCiphertext, source: 'claim_contact' };
  }

  const none = (number: LapseClaimantNumberState): LapseClaimant => ({ name, number, mobile: null });
  if (recipients.cannotRemind === 'agreement_not_live') return none('agreement_not_live');
  // A nominee a finding names (or one staff have not told apart from them); or a claimant block copied from a succession that no longer stands.
  if (person === undefined) return none(nomineeVersionId !== null ? 'nominee_withheld' : 'no_record');
  if (person.role === 'nominee' && !opts.nomineeCallsCleared) return none('nominee_not_cleared');
  if (person.mobileCiphertext === null) return none('no_record');
  return { name, number: 'available', mobile: { ciphertext: person.mobileCiphertext, source: person.mobileSource } };
}
