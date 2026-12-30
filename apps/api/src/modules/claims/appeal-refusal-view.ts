// WHO refused a claim, as staff are shown it — Story 6.16a (DL4) wrote it inside the appeal case; ⭐ Story 6.43 (Tasks 3.8, 5.7) took it out for its second user, the
// trustee's lapse page, and added what each of them shows after a won review: the refusal the review was ABOUT (AC16).
//
// `withheld` is the reader's ONE answer for every note here (6.16a AC6): with it set, ⛔ one is decrypted, and every note says so whether or not one was written.

import type { AppealRefusal, InspectorVisit, NoteWithheldReason } from '@twt/contracts';
import { claim, type ids } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import type { ScopeTx } from '../../types.js';
import { APPEAL_RATIONALE_DECRYPT_FAILED_SENTINEL } from './appeal-crypto.js';
import { underSavepoint } from './later-approval-warnings.js';
import { decryptR9VoteRationale } from './r9-vote-crypto.js';
import { decryptTrusteeRationale } from './state-trustee-decision-crypto.js';
import { decryptVerifierRationale } from './verifier-decision-crypto.js';

type Note = { readonly note: string | null; readonly note_withheld: NoteWithheldReason | null };

/** A note is REQUIRED on some of these and optional on others, so one that cannot be read says so in words, ⛔ blank. */
export async function staffNote(
  request: FastifyRequest,
  claimCaseId: string,
  withheld: NoteWithheldReason | null,
  ciphertext: string | null,
  decrypt: (c: string) => Promise<string>,
): Promise<Note> {
  if (withheld !== null) return { note: null, note_withheld: withheld };
  if (ciphertext === null) return { note: null, note_withheld: null };
  try {
    return { note: await decrypt(ciphertext), note_withheld: null };
  } catch (err) {
    request.log.error({ claim_case_id: claimCaseId, err: err instanceof Error ? err.name : 'unknown' }, 'appeal case: a note could not be decrypted');
    return { note: APPEAL_RATIONALE_DECRYPT_FAILED_SENTINEL, note_withheld: null };
  }
}

/** The refusal that stands or, once a review was won, the one it was about. A claim refused AGAIN shows the newest: the first question answers. */
export async function readRefusalView(
  deps: Pick<AppDeps, 'encryption'>,
  request: FastifyRequest,
  scopeTx: ScopeTx,
  pariwarId: ids.PariwarId,
  claimCaseId: ids.ClaimId,
  withheld: NoteWithheldReason | null,
): Promise<AppealRefusal | null> {
  const enc = deps.encryption;
  const note = (ciphertext: string | null, decrypt: (c: string) => Promise<string>) => staffNote(request, claimCaseId, withheld, ciphertext, decrypt);
  const refusal = (await claim.readRefusalUnderAppeal(scopeTx.tx, pariwarId, claimCaseId)) ?? (await claim.readRefusalReviewed(scopeTx.tx, pariwarId, claimCaseId));
  if (refusal === null) return null;
  if (refusal.kind === 'r9_panel') {
    const denials = [];
    for (const d of refusal.denials) denials.push({ by_display: d.byDisplay, ...(await note(d.noteCiphertext, (c) => decryptR9VoteRationale(c, pariwarId, enc))) });
    return { kind: 'r9_panel', at: refusal.at.toISOString(), approve_count: refusal.approveCount, deny_count: refusal.denyCount, denials };
  }
  return {
    kind: 'one_person',
    office: refusal.office,
    by_display: refusal.byDisplay,
    at: refusal.at.toISOString(),
    reason_code: refusal.reasonCode,
    // Each table's own field class: a District Admin's note is the verifier's, every other office's the trustee's.
    ...(await note(refusal.noteCiphertext, (c) => (refusal.office === 'district_admin' ? decryptVerifierRationale(c, pariwarId, enc) : decryptTrusteeRationale(c, pariwarId, enc)))),
  };
}

/** ⭐ DL23 (AC17) — has an inspector visited, and when last? Under its own SAVEPOINT: if it cannot be read the page says neither, and the rest of the case still opens. */
export async function readVisitView(request: FastifyRequest, scopeTx: ScopeTx, pariwarId: ids.PariwarId, claimCaseId: ids.ClaimId): Promise<InspectorVisit | null> {
  return underSavepoint(scopeTx.client, 'appeal_last_visit', () => claim.readLastVisit(scopeTx.tx, pariwarId, claimCaseId)).then(
    ({ visited, at }) => ({ visited, at: at?.toISOString() ?? null }),
    (err: unknown) => {
      request.log.error({ claim_case_id: claimCaseId, err: err instanceof Error ? err.name : 'unknown' }, 'appeal case: the last visit could not be read');
      return null;
    },
  );
}

/** ⭐ DL18 — the mark and "a review changed it", for a page of claims, under its own SAVEPOINT: a failed read shows ⛔ mark, ⛔ takes the page down. */
export async function readFamilyMarksView(request: FastifyRequest, scopeTx: ScopeTx, pariwarId: ids.PariwarId, claimCaseIds: readonly string[], actorId: string) {
  const marks = await underSavepoint(scopeTx.client, 'appeal_family_marks', () => claim.readFamilyMarks(scopeTx.tx, pariwarId, claimCaseIds, actorId)).catch((err: unknown) => {
    request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'appeal family: the marks could not be read');
    return new Map<string, claim.FamilyMark>();
  });
  return (claimCaseId: string) => {
    const mark = claim.familyMarkOf(marks, claimCaseId);
    return { after_won_appeal: mark.afterWonAppeal, family_sent_at: mark.familySentAt?.toISOString() ?? null };
  };
}
