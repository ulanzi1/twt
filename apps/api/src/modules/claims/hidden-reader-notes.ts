// A HIDDEN READER's staff notes — Story 6.27b code review round 2, AC7's D1 B + V1 A (BigDev, 2026-10-13 / 2026-10-14).
//
// For a reader the neighbours' section is hidden from on a claim (their OWN ground visit there is pending — PM25 (c)'s ONE
// predicate, `peerSectionHiddenFromActorSql`), EVERY prior staff NOTE on that claim is WITHHELD — approval, denial,
// escalation, R9 vote (approve or deny), the Pariwar Admin's return, the correction-closure notes — on every surface that
// decrypts one for them: a District Admin who acts on a contradicting neighbour must escalate and SAY WHY (P1), so any of
// those notes can carry a neighbour's answer (`-310` CF2: *"the inspector ⛔ nothing before completing their own
// record"*). UNIFORM for the hidden reader, so a blank carries ⛔ no per-note signal (D1 A's per-record withholding did);
// the hidden reader loses their OWN earlier notes too. Every other reader sees every note.
// ⭐ X1 A (X6) — and every OTHER free-text staff note on the claim's records (visit notes and photo captions, the
// death-certificate review note, nominee determination / correction notes) that the reader did ⛔ not write themselves
// (`isSameActorId`); a note whose author is ⛔ recorded is withheld whoever wrote it (fail CLOSED). ⚠ The V6 surfaces above
// withhold even the reader's OWN notes (the asymmetry is recorded).
// ⭐ Story 6.27e — TWO instructions are released to the person they are written for (6.27b Y2 A, and X1 A's reach over
// them — X1 A's list named "a direction addressed to them" — superseded for these two instructions only by Trustee-ratified
// `2026-11-27-521` C; built as author-commit `2026-11-29-530` decided):
//   · the visit BRIEFING, to the row's inspector — `visitNoteWithheld` (VB1 (C) with the status conjunct: the note was
//     written AS the briefing, `notes_is_briefing`, and the row is still `scheduled`);
//   · a Super Admin's DIRECTION's text, to its directee (`claims.correction-escalation.handlers.ts`, VB3 (A)).
// Both release on `own_visit` AND `check_failed` — both branches of the hide allow them. Every other note above stays as it is.
// ⭐ X2 — ONE explicit representation (`@twt/contracts` `withheld-note.ts`): a `state` union gains
// `{ state: 'withheld', reason }`; a plain-string field keeps its text empty and sets its `…_withheld` / `…Withheld`
// sibling. The reason: `own_visit` (the reader's own visit is pending) or `check_failed` (the hide read FAILED).
// ⛔ Never decrypted, ⛔ never a placeholder that says "hidden" or names the neighbours.
// ⭐ FAIL CLOSED: a hide read that FAILS ⇒ `null` from `readClaimsHiddenFromReader` ⇒ `withheldReasonOn` is
// `check_failed` for every claim on that surface (the reader's hide is unknown — the V11 trade-off, recorded).

import type { NoteWithheldReason, WithheldNote } from '@twt/contracts';
import { claim, ids, type Db } from '@twt/domain';

import { underSavepoint } from './later-approval-warnings.js';

/** The claims (lower-case ids) hidden from the reader, or `null` when the hide read FAILED (⇒ withhold everywhere). */
export type HiddenClaims = ReadonlySet<string> | null;

/**
 * The claims among `claimCaseIds` whose neighbours' section is hidden from `actorId` — ONE set-based statement (≤ 500 ids
 * each, `readOwnVisitPendingClaimIds`) under a raw SAVEPOINT named `label`, so a failure ⛔ never aborts the request's
 * transaction. ⛔ No claim ⇒ ⛔ no read. A failure is logged (ids only) and returns `null`.
 */
export async function readClaimsHiddenFromReader(
  client: { query(text: string): Promise<unknown> },
  db: Db,
  pariwarId: string,
  claimCaseIds: readonly string[],
  actorId: string,
  opts: { readonly label: string; readonly log?: { warn: (obj: unknown, msg: string) => void } },
): Promise<HiddenClaims> {
  if (claimCaseIds.length === 0) return new Set();
  try {
    return await underSavepoint(client, opts.label, () =>
      claim.readOwnVisitPendingClaimIds(db, ids.pariwarId(pariwarId), claimCaseIds, actorId),
    );
  } catch (err) {
    opts.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', label: opts.label },
      'hidden-reader notes: the own-visit read failed; withholding every staff note on this surface',
    );
    return null;
  }
}

/** WHY the notes on `claimCaseId` are withheld from this reader — `null` ⇔ ⛔ withheld. */
export function withheldReasonOn(hidden: HiddenClaims, claimCaseId: string): NoteWithheldReason | null {
  if (hidden === null) return 'check_failed';
  return hidden.has(claimCaseId.toLowerCase()) ? 'own_visit' : null;
}

/** The same for a one-claim hide flag (`true` hidden, `false` ⛔ hidden, `null` the read FAILED). */
export function withheldReasonOf(hidden: boolean | null): NoteWithheldReason | null {
  return hidden === null ? 'check_failed' : hidden ? 'own_visit' : null;
}

/**
 * X6 — the reason a note AUTHORED by `authorActorId` is withheld from `readerActorId`: ⛔ withheld when the reader wrote
 * it themselves (`isSameActorId`); `authorActorId === null` (⛔ author recorded) is withheld (fail CLOSED).
 */
export function withheldUnlessAuthor(reason: NoteWithheldReason | null, authorActorId: string | null, readerActorId: string): NoteWithheldReason | null {
  if (reason === null) return null;
  return authorActorId !== null && claim.isSameActorId(authorActorId, readerActorId) ? null : reason;
}

/** The visit-row columns `visitNoteWithheld` decides on — every one is already on the row the read holds (⛔ new read). */
export interface VisitNoteRow {
  readonly inspectorActorId: string;
  readonly notesAuthorActorId: string | null;
  readonly notesIsBriefing: boolean;
  readonly status: string;
}

/**
 * ⭐ Story 6.27e (AC2; `2026-11-27-521` C as built by `2026-11-29-530` VB1 (C) with the status conjunct, VB2 (A)) — the reason
 * a VISIT NOTE is withheld from `readerActorId`, the ONE rule of BOTH surfaces that decrypt one (the ground-inspection detail
 * and the verifier console — own AND inherited rows; X6's uniformity). ⛔ withheld when:
 *   · the reader wrote it themselves (`withheldUnlessAuthor` — 6.27b Y8, unchanged); or
 *   · it is THE BRIEFING of the reader's own visit: the reader is the row's inspector (`isSameActorId`) AND the note was
 *     written as the briefing (`notesIsBriefing` — schedule, reschedule or the scheduler's update; findings, completion and
 *     refusal clear it) AND the row is still `scheduled` (⛔ a superseded, completed or inherited row's note — those are
 *     "other visits' notes", which `-521` keeps withheld).
 * Otherwise the reason stands, for `own_visit` AND `check_failed` alike. A note-less row reads the reason as before (6.27b Y3
 * kept — VB2 (A)). Photo captions ⛔ use this — they keep `withheldUnlessAuthor`.
 */
export function visitNoteWithheld(reason: NoteWithheldReason | null, row: VisitNoteRow, readerActorId: string): NoteWithheldReason | null {
  if (reason === null) return null;
  if (withheldUnlessAuthor(reason, row.notesAuthorActorId, readerActorId) === null) return null;
  const isOwnBriefing = row.notesIsBriefing === true && row.status === 'scheduled' && claim.isSameActorId(row.inspectorActorId, readerActorId);
  return isOwnBriefing ? null : reason;
}

/** The `state`-union variant for a withheld note. */
export function withheldNote(reason: NoteWithheldReason): WithheldNote {
  return { state: 'withheld', reason };
}
