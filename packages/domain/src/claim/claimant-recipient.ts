// WHO the claimant of a request is now, and at which number — THE ONE definition (Story 6.41, Task 3.1; `2026-12-30-726` item 1). Lifted out of Story 6.42's
// re-check (`answer-notice.ts`), which calls it: the text that says there is an answer and the helpline's code go to the SAME person, by the same rules.
//
//   · the claim's contact record, at `-293` item 1 B's number (`readRefusedFilerRecipient`): a non-nominee claimant's own number, or, for a nominee, the
//     number on the latest correction of their entry;
//   · under BOTH successor rules of `readCorrectionRecipients` (6.42 DL6);
//   · ⭐ `2026-12-29-716` — while a live finding stands, a NOMINEE claimant whose entry it names is ⛔ this person; one ⛔ yet CLEARED on this claim ⇒ `wait`.
//     6.42 waits; the helpline treats it as nobody (the story's PQ1 A, built until the Panel answers).
// ⛔ The agreement to be contacted: each caller's own rule (6.42 DL7 asks for it; Story 6.41 DL2 does ⛔, because the caller is on the line and asks).
// ⛔ Nothing here decrypts, writes or locks. The deceased is a parameter: every caller has already read its claim row.

import { and, desc, eq } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { getNomineeVersionsByIds } from '../nominee/declaration-history.js';
import { getMemberNominees } from '../nominee/declaration-read.js';
import { memberNomineeVersions } from '../schema/member_nominee_versions.js';
import { type ClaimContactSnapshot, correctionChainOf, readClaimContact, readVersionChainIndex } from './claim-contact-check.js';
import { getEffectiveNomineeDeclaration, payeeOfDeclaration, withheldNomineeRoots } from './nominee-effective.js';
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
  // `2026-12-29-716`. ⭐ CLEARED, ⛔ "not on the withheld list": `withheldNomineeRoots` computes "unanswered" only over the people standing on THIS claim,
  // so an entry re-declared by the person found, or any entry on a claim with ⛔ determination, would pass that list untouched.
  const claimantVersion = (contact.claimantNomineeVersionId as string | null) ?? null;
  if (claimantVersion !== null && declaration.foundRootVersionIds.length > 0) {
    const chain = correctionChainOf(claimantVersion, await readVersionChainIndex(db, pariwarId, deceasedMemberId));
    // Q1 A — the person found: never.
    if (chain.some((v) => declaration.foundRootVersionIds.includes(v))) return { kind: 'claimant_not_authorised', contact };
    // Q2 B — ⛔ yet said: wait.
    const withheld = withheldNomineeRoots(declaration);
    const cleared = new Set(declaration.standing.map((p) => p.rootVersionId as string).filter((root) => !withheld.has(root)));
    if (!chain.some((v) => cleared.has(v))) return { kind: 'wait', contact };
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
 * ⚠ `latest` names ⛔ version (F15), so the newest rank-1 version is read ONCE and serves for both the number and `who`: a nominee declared again meanwhile
 * is another version, and the code dies. A member with ⛔ version at all (declared before versions existed) falls back to the `member_nominees` row, `who` = `latest`.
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
    .select({ versionId: memberNomineeVersions.versionId, mobileCiphertext: memberNomineeVersions.mobileCiphertext })
    .from(memberNomineeVersions)
    .where(and(eq(memberNomineeVersions.pariwarId, pariwarId), eq(memberNomineeVersions.memberId, memberId), eq(memberNomineeVersions.rank, 1)))
    .orderBy(desc(memberNomineeVersions.versionNo))
    .limit(1);
  if (newest) return { mobileCiphertext: newest.mobileCiphertext ?? null, who: newest.versionId };
  const primary = (await getMemberNominees(db, pariwarId, memberId))[0];
  return primary ? { mobileCiphertext: primary.mobileCiphertext, who: 'latest' } : null;
}
