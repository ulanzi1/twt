// WHO the claimant of a request is now, and at which number — THE ONE definition (Story 6.41, Task 3.1; `2026-12-30-726` item 1). Lifted out of Story 6.42's
// re-check (`answer-notice.ts`), which calls it: the text that says there is an answer and the helpline's code go to the SAME person, by the same rules.
//
//   · the claim's contact record, at `-293` item 1 B's number (`readRefusedFilerRecipient`): a non-nominee claimant's own number, or, for a nominee, the
//     number on the latest correction of their entry;
//   · under BOTH successor rules of `readCorrectionRecipients` (6.42 DL6);
//   · ⭐ `2026-12-29-716` — while a live finding stands, a NOMINEE claimant whose entry it names is ⛔ this person; one ⛔ yet CLEARED ⇒ `wait`.
//     6.42 waits; the helpline treats it as nobody (`2026-12-30-728` Q1 A). CLEARED is a fact of the DEATH, ⛔ of this claim (Story 6.45 DL5).
// ⛔ The agreement to be contacted: each caller's own rule (6.42 DL7 asks for it; Story 6.41 DL2 does ⛔, because the caller is on the line and asks).
// ⛔ Nothing here decrypts, writes or locks. The deceased is a parameter: every caller has already read its claim row.

import { and, desc, eq } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { getNomineeVersionsByIds } from '../nominee/declaration-history.js';
import { getMemberNominees } from '../nominee/declaration-read.js';
import { memberNomineeVersions } from '../schema/member_nominee_versions.js';
import { type ClaimContactSnapshot, correctionChainOf, readClaimContact, readVersionChainIndex } from './claim-contact-check.js';
import { getEffectiveNomineeDeclaration, payeeOfDeclaration } from './nominee-effective.js';
import { resolveClaimNomineeRecipient } from './nominee-handover.js';
import { readRefusedFilerRecipient, type SuspicionNoticeRecipient } from './suspicion-notice.js';

type ContactRecord = NonNullable<ClaimContactSnapshot['contact']>;

export type ClaimantOnFile =
  | { readonly kind: 'no_contact_record'; readonly contact: null }
  | { readonly kind: 'claimant_not_authorised'; readonly contact: ContactRecord }
  /** `-716` Q2 B — staff have ⛔ yet said whether the claimant is the person found. */
  | { readonly kind: 'wait'; readonly contact: ContactRecord }
  | {
      readonly kind: 'claimant';
      readonly contact: ContactRecord;
      readonly recipient: SuspicionNoticeRecipient;
      readonly locale: 'hi' | 'en';
      /**
       * WHO, as a stable key: the nominee version whose number is used, or `claimant:<contact>:<generation>`. It changes with a correction and with a new
       * claimant, so whatever was given to one person is ⛔ good for another. Ids only.
       */
      readonly who: string;
    };

/** The claimant now on file for this claim, or why there is none. ⛔ The claim's state is ⛔ asked. */
export async function readClaimantOnFile(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, deceasedMemberId: MemberId): Promise<ClaimantOnFile> {
  const { contact } = await readClaimContact(db, pariwarId, claimCaseId);
  if (contact === null) return { kind: 'no_contact_record', contact: null };
  // `readCorrectionRecipients`' two successor rules. ⚠ ALWAYS read: rule (a) is exactly the case of a record that names ⛔ successor yet.
  const declaration = await getEffectiveNomineeDeclaration(db, pariwarId, claimCaseId);
  const recordedSuccessor = contact.claimantSuccessionClaimId ?? null;
  if (payeeOfDeclaration(declaration.status) === 'authorised_person' && recordedSuccessor !== declaration.successionClaimId) {
    return { kind: 'claimant_not_authorised', contact };
  }
  if (contact.claimantNomineeVersionId === null && recordedSuccessor !== null && recordedSuccessor !== declaration.successionClaimId) {
    return { kind: 'claimant_not_authorised', contact };
  }
  // `2026-12-29-716`. ⭐ CLEARED (Story 6.45 DL5, which widens `-715`'s dated line): EVERY live finding of the death has settled this entry — it stood
  // beside the person found, or a District Admin told it apart — and ⛔ none names it. Whether it stands on THIS claim is ⛔ asked: a refused claim may
  // have ⛔ determination and can ⛔ get one, so its honest claimant would wait for ever. ⛔ "Not on the withheld list": `withheldNomineeRoots` computes
  // "unanswered" only over the people standing HERE, so an entry declared again by the person found would pass it untouched.
  const claimantVersion = (contact.claimantNomineeVersionId as string | null) ?? null;
  if (claimantVersion !== null && declaration.foundRootVersionIds.length > 0) {
    const chain = correctionChainOf(claimantVersion, await readVersionChainIndex(db, pariwarId, deceasedMemberId));
    // Q1 A — the person found: never.
    if (chain.some((v) => declaration.foundRootVersionIds.includes(v))) return { kind: 'claimant_not_authorised', contact };
    // Q2 B — ⛔ yet said: wait.
    if (!chain.some((v) => declaration.clearedRootVersionIds.includes(v))) return { kind: 'wait', contact };
  }
  const { recipient, locale } = await readRefusedFilerRecipient(db, pariwarId, claimCaseId);
  return {
    kind: 'claimant',
    contact,
    recipient,
    locale,
    who: recipient.versionId ?? `claimant:${contact.contactId as string}:${String(contact.claimantGeneration)}`,
  };
}

/** Whoever gets the helpline's code before a family files: ⛔ decrypted. `who` as on {@link ClaimantOnFile}. */
export interface PrefileNominee {
  readonly mobileCiphertext: string | null;
  readonly who: string;
}

/**
 * ⭐ Story 6.41 (`2026-12-28-698` item 3) — the nominee the helpline's code goes to BEFORE a request is filed: the app's own answer
 * (`resolveClaimNomineeRecipient` — ⛔ a second rule), read by VERSION ID. `null` — nobody can be reached.
 * ⚠ `latest` names ⛔ version (F15). The NUMBER is the `member_nominees` row, as the app's own send reads it: a correction of an older declaration's entry
 * takes the next `version_no` but leaves that row alone. `who` is the newest rank-1 version, read FIRST: a declaration landing between the two reads then
 * leaves an old `who` beside a new number, and the second look refuses it. A member with ⛔ version at all (declared before versions existed): `latest`.
 */
export async function readPrefileNominee(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<PrefileNominee | null> {
  const recipient = await resolveClaimNomineeRecipient(db, pariwarId, memberId);
  if (recipient.kind === 'none') return null;
  if (recipient.kind !== 'latest') {
    const [version] = await getNomineeVersionsByIds(db, pariwarId, [recipient.versionId]);
    // `twt_app` has ⛔ no DELETE on the table — a data fault.
    if (!version) throw new Error(`[claimant-recipient] the nominee version ${recipient.versionId as string} is missing`);
    return { mobileCiphertext: version.mobileCiphertext ?? null, who: recipient.versionId };
  }
  const [newest] = await db
    .select({ versionId: memberNomineeVersions.versionId })
    .from(memberNomineeVersions)
    .where(and(eq(memberNomineeVersions.pariwarId, pariwarId), eq(memberNomineeVersions.memberId, memberId), eq(memberNomineeVersions.rank, 1)))
    .orderBy(desc(memberNomineeVersions.versionNo))
    .limit(1);
  const primary = (await getMemberNominees(db, pariwarId, memberId))[0];
  return primary ? { mobileCiphertext: primary.mobileCiphertext, who: newest?.versionId ?? 'latest' } : null;
}
