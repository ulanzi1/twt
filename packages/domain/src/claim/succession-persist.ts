// Payment on PROOF OF SUCCESSION — recording a person, their papers, giving way, and the trustee's yes, no and taking-back (Story 6.22c, Task 5;
// DL6, DL8; AC11, AC13, AC15). Transport-free.
//
// `2026-12-25-649` Q4 (Trustee-ratified, DR + KB): (a) *"A Trustee Panel member who had no part in the finding or its review"* · (b) *"Any paper the
// trustee finds sufficient, with a written reason"* · (c) *"One person is paid. If the relatives disagree, the claim waits until they agree or
// bring a court's paper"* · (d) *"they may bring more papers and ask again. A yes can be taken back until the drive opens."* `-651` Q1 (b): a
// person refused hears what was missing, in one sentence the trustee writes for them.
//
// ⭐ N6 — ⛔ payment to a non-nominee without a live authorisation, and ⛔ one while an honest nominee stands. An authorisation is given ON the
// declaration as it stands (its token); ANY later change voids it for good, without a writer having to notice (`nominee-effective.ts`).
// ⭐ Until the claim is approved to pay them: from then on it keeps counting (Story 6.45 DL9; `2026-12-31-750` Q2 (b) B).
// ⭐ AC15 — the death's locks → authority and the actor exclusions → the REPLAY → everything else. A replay is the same id, actor and act AND
// a record still in the state that act produced: an authorise retried after a withdrawal is refused, ⛔ answered "authorised".
// ⛔ Note, name, paper or reason in an event or an error (N7). ⛔ This module decides who a member's heirs are.

import { and, eq, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, ClaimSuccessionClaimId, ClaimSuccessionProofId, PariwarId } from '../ids/index.js';
import { sameId } from '../ids/same-id.js';
import type { NomineeRelationshipCode } from '../nominee/relationship.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import {
  type ClaimSuccessionClaimRow,
  type ClaimSuccessionProofRow,
  type SuccessionProofContentType,
  type SuccessionYieldBasis,
  claimSuccessionClaims,
  claimSuccessionProofs,
} from '../schema/claim_succession.js';
import type { ClaimRow } from '../schema/claims.js';
import { type SuccessionRefusalReason, SuccessionRefusedError } from './errors.js';
import type { ClaimEventActor } from './events.js';
import { type EffectiveNomineeDeclaration, getEffectiveNomineeDeclaration } from './nominee-effective.js';
import { haveRelativesDisagreed, readNomineeFindingWait, readNomineeInvestigationsOfDeath } from './nominee-finding-approval.js';
import { NOMINEE_DOUBT_RAISABLE_STATES } from './nominee-lock.js';
import { appendStepBackToDeath, lockClaimsOfDeath } from './nominee-vote-undo.js';
import { getClaimCase } from './read.js';

interface ActInput {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  readonly successionClaimId: ClaimSuccessionClaimId;
  readonly actorId: string;
  /** Resolved server-side by the caller — ⛔ a fallback, ⛔ email-derived. */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
}

export interface SuccessionActResult {
  readonly successionClaimId: ClaimSuccessionClaimId;
  readonly status: ClaimSuccessionClaimRow['status'];
  /** The claims a withdrawal took back from the final vote (DL5). */
  readonly movedBackClaimIds: readonly ClaimId[];
  readonly replayed: boolean;
}

interface Act {
  readonly client: pg.PoolClient;
  readonly db: Db;
  readonly claim: ClaimRow;
  readonly all: readonly ClaimRow[];
  /** Everybody recorded on this claim, oldest first. */
  readonly people: readonly ClaimSuccessionClaimRow[];
  readonly refuse: (reason: SuccessionRefusalReason, detail: string, endsOn?: string | null) => SuccessionRefusedError;
}

async function openAct(client: pg.PoolClient, input: Omit<ActInput, 'successionClaimId'>): Promise<Act> {
  const refuse: Act['refuse'] = (reason, detail, endsOn = null) => new SuccessionRefusedError(input.claimCaseId, reason, detail, endsOn);
  if (input.actorDisplay.trim() === '') throw refuse('missing_display', 'an act is attributed to a named human');
  const locked = await lockClaimsOfDeath(client, input.pariwarId, input.claimCaseId);
  if (!locked) throw refuse('claim_not_found', 'no such claim');
  const db = bindScopedDb(client);
  const people = await db
    .select()
    .from(claimSuccessionClaims)
    .where(and(eq(claimSuccessionClaims.pariwarId, input.pariwarId), eq(claimSuccessionClaims.claimCaseId, locked.claim.claimCaseId)))
    .orderBy(claimSuccessionClaims.recordedAt, claimSuccessionClaims.successionClaimId);
  return { client, db, claim: locked.claim, all: locked.all, people, refuse };
}

function personOf(act: Pick<Act, 'people' | 'refuse'>, id: string): ClaimSuccessionClaimRow {
  const row = act.people.find((p) => sameId(p.successionClaimId, id));
  if (!row) throw act.refuse('person_not_found', 'no such person on this claim');
  return row;
}

/** DL4 — recorded, decided and taken back while the claim is in review or between the final vote and the commit. */
function assertInWindow(act: Pick<Act, 'claim' | 'refuse'>): void {
  const state = act.claim.currentState;
  if (state === 'approved' || state === 'settled') throw act.refuse('claim_committed', `the claim is '${state}'`);
  if (!(NOMINEE_DOUBT_RAISABLE_STATES as readonly string[]).includes(state)) throw act.refuse('claim_not_in_window', `the claim is '${state}'`);
}

/** Why the succession route is ⛔ open on this declaration, or nothing. ⭐ TR3: it keys on WHY nobody stands, ⛔ on "nobody stands". */
function assertRouteOpen(act: Act, d: EffectiveNomineeDeclaration): void {
  switch (d.status) {
    case 'succession':
      return;
    case 'empty':
      if (d.emptiedBy === 'disqualification') return;
      throw act.refuse('no_finding', 'nobody stands, but not because of a finding — another route serves that family');
    case 'effective':
      throw act.refuse('honest_nominee_stands', 'a nominee who can be paid still stands');
    case 'person_unconfirmed':
      throw act.refuse('person_unconfirmed', 'a District Admin first says who a standing nominee is');
    case 'undetermined':
    case 'unversioned':
    case 'incoherent':
      throw act.refuse('not_determined', 'the District Admin settles who the nominees are first');
    default: {
      const undecided: never = d.status;
      throw new Error(`[succession] undecided declaration status ${String(undecided)}`);
    }
  }
}

const isUniqueViolation = (err: unknown): boolean =>
  ((err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code) === '23505';

const resultOf = (row: Pick<ClaimSuccessionClaimRow, 'successionClaimId'>, status: ClaimSuccessionClaimRow['status'], replayed: boolean, moved: readonly ClaimId[] = []): SuccessionActResult => ({
  successionClaimId: row.successionClaimId,
  status,
  movedBackClaimIds: moved,
  replayed,
});

/** Still to be answered, or the person agreed to NOW (`agreed` is the accessor's, so a yes the nominees' change voided is ⛔ counted). */
const isStillStanding = (p: ClaimSuccessionClaimRow, agreed: string | null): boolean =>
  p.status === 'recorded' || (agreed !== null && p.successionClaimId === agreed);

/** Whom `p` gave way to, while that person still stands; else `undefined`. */
function givenWayTo(people: readonly ClaimSuccessionClaimRow[], p: ClaimSuccessionClaimRow, agreed: string | null): ClaimSuccessionClaimRow | undefined {
  const to = people.find((x) => x.successionClaimId === p.yieldsToId);
  return to && isStillStanding(to, agreed) ? to : undefined;
}

/** Would `from`, following who gave way to whom, arrive at `target`? */
function leadsTo(people: readonly ClaimSuccessionClaimRow[], from: ClaimSuccessionClaimRow, target: ClaimSuccessionClaimRow, agreed: string | null): boolean {
  const seen = new Set<string>();
  for (let at = givenWayTo(people, from, agreed); at && !seen.has(at.successionClaimId); at = givenWayTo(people, at, agreed)) {
    if (at === target) return true;
    seen.add(at.successionClaimId);
  }
  return false;
}

/** ⭐ AC15 — an act on a person who has since been answered is ⛔ replayed as if it still stood. */
function assertStillRecorded(act: Pick<Act, 'refuse'>, person: ClaimSuccessionClaimRow): void {
  if (person.status !== 'recorded') throw act.refuse('not_waiting', 'this person was answered since');
}

// ── Recording a person, their papers, and giving way (the helpline) ─────────────────────────────────

export interface RecordSuccessionClaimInput extends ActInput {
  /** Tier-1 — encrypted by the caller under `CLAIM_SUCCESSION_FIELD_CLASS`. */
  readonly nameCiphertext: string;
  readonly mobileCiphertext: string;
  readonly addressCiphertext: string;
  readonly relationship: NomineeRelationshipCode;
  readonly noteCiphertext: string | null;
  /** The helpline's own statement that this is ⛔ a person found to have taken part (AC11). ⛔ A computed comparison. */
  readonly confirmedNotAPersonFound: boolean;
}

/** ⭐ AC11 — a person who says they succeed the member. A declined or withdrawn person may be recorded AGAIN, as a new record. */
export async function recordSuccessionClaim(client: pg.PoolClient, input: RecordSuccessionClaimInput): Promise<SuccessionActResult> {
  const act = await openAct(client, input);
  const same = act.people.find((p) => sameId(p.successionClaimId, input.successionClaimId));
  if (same) {
    if (!sameId(same.recordedByActorId, input.actorId) || same.relationship !== input.relationship) throw act.refuse('id_conflict', 'that id is already used');
    // ⭐ AC15 — a replay answers ⛔ only while the record is still in the state this act produced.
    assertStillRecorded(act, same);
    return resultOf(same, same.status, true);
  }
  if (!input.confirmedNotAPersonFound) throw act.refuse('not_confirmed', 'say that this is not a person found to have taken part');
  assertInWindow(act);
  assertRouteOpen(act, await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId));
  try {
    await act.db.insert(claimSuccessionClaims).values({
      successionClaimId: input.successionClaimId,
      claimCaseId: act.claim.claimCaseId,
      pariwarId: input.pariwarId,
      deceasedMemberId: act.claim.deceasedMemberId,
      nameCiphertext: input.nameCiphertext,
      mobileCiphertext: input.mobileCiphertext,
      addressCiphertext: input.addressCiphertext,
      relationship: input.relationship,
      notAPersonFound: true,
      noteCiphertext: input.noteCiphertext,
      recordedByActorId: input.actorId,
      recordedByDisplay: input.actorDisplay,
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw act.refuse('id_conflict', 'that id is already used');
    throw err;
  }
  return resultOf(input, 'recorded', false);
}

export interface AddSuccessionProofInput extends ActInput {
  readonly proofId: ClaimSuccessionProofId;
  /** Tier-1 — the object's own key in the document store. */
  readonly objectKeyCiphertext: string;
  readonly contentType: SuccessionProofContentType;
  readonly sizeBytes: number;
}

/** What `addSuccessionProof` refuses, and its replay — one rule for the check before the file is scanned and for the write. */
async function checkProof(
  act: Pick<Act, 'db' | 'claim' | 'people' | 'refuse'>,
  input: Pick<AddSuccessionProofInput, 'pariwarId' | 'successionClaimId' | 'proofId' | 'actorId'>,
): Promise<{ readonly person: ClaimSuccessionClaimRow; readonly replay: { readonly proofId: string; readonly replayed: true } | null }> {
  const person = personOf(act, input.successionClaimId);
  const [same] = await act.db
    .select()
    .from(claimSuccessionProofs)
    .where(and(eq(claimSuccessionProofs.pariwarId, input.pariwarId), eq(claimSuccessionProofs.proofId, input.proofId)))
    .limit(1);
  if (same) {
    if (!sameId(same.successionClaimId, person.successionClaimId) || !sameId(same.uploadedByActorId, input.actorId)) {
      throw act.refuse('id_conflict', 'that id is already used');
    }
    assertStillRecorded(act, person);
    return { person, replay: { proofId: same.proofId, replayed: true } };
  }
  assertInWindow(act);
  if (person.status !== 'recorded') throw act.refuse('not_waiting', 'this person was already answered — record them again to add papers');
  return { person, replay: null };
}

/**
 * Story 7.23 — asked BEFORE a paper is scanned and stored: a paper already on file answers as the replay, whatever the scanner does now, and a paper that
 * could not be recorded is refused without being scanned. ⛔ No lock and nothing written: `addSuccessionProof` asks the same again under its locks.
 */
export async function precheckSuccessionProof(
  db: Db,
  input: Pick<AddSuccessionProofInput, 'claimCaseId' | 'pariwarId' | 'successionClaimId' | 'proofId' | 'actorId'>,
): Promise<{ readonly proofId: string; readonly replayed: true } | null> {
  const refuse: Act['refuse'] = (reason, detail, endsOn = null) => new SuccessionRefusedError(input.claimCaseId, reason, detail, endsOn);
  const claimRow = await getClaimCase(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw refuse('claim_not_found', 'no such claim');
  const people = await db
    .select()
    .from(claimSuccessionClaims)
    .where(and(eq(claimSuccessionClaims.pariwarId, input.pariwarId), eq(claimSuccessionClaims.claimCaseId, claimRow.claimCaseId)));
  return (await checkProof({ db, claim: claimRow, people, refuse }, input)).replay;
}

/** ⭐ DL8 — one more paper. ⛔ It replaces an earlier one. While the person still waits for an answer. */
export async function addSuccessionProof(client: pg.PoolClient, input: AddSuccessionProofInput): Promise<{ readonly proofId: string; readonly replayed: boolean }> {
  const act = await openAct(client, input);
  const { person, replay } = await checkProof(act, input);
  if (replay !== null) return replay;
  try {
    await act.db.insert(claimSuccessionProofs).values({
      proofId: input.proofId,
      successionClaimId: person.successionClaimId,
      claimCaseId: act.claim.claimCaseId,
      pariwarId: input.pariwarId,
      deceasedMemberId: act.claim.deceasedMemberId,
      objectKeyCiphertext: input.objectKeyCiphertext,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      uploadedByActorId: input.actorId,
      uploadedByDisplay: input.actorDisplay,
    });
  } catch (err) {
    if (isUniqueViolation(err)) throw act.refuse('id_conflict', 'that id is already used');
    throw err;
  }
  return { proofId: input.proofId, replayed: false };
}

export interface RecordSuccessionYieldInput extends ActInput {
  /** The person who is to be paid instead of `successionClaimId`. */
  readonly yieldsToId: string;
  readonly basis: SuccessionYieldBasis;
  /** Tier-1, REQUIRED — what the trustee reads about it. */
  readonly noteCiphertext: string;
}

/** ⭐ PQ4 (c) A — the helpline records that this person agrees that ANOTHER be paid, or that a court's paper decides it. */
export async function recordSuccessionYield(client: pg.PoolClient, input: RecordSuccessionYieldInput): Promise<SuccessionActResult> {
  const act = await openAct(client, input);
  if (input.noteCiphertext.trim() === '') throw act.refuse('missing_note', 'say how it was settled');
  const person = personOf(act, input.successionClaimId);
  const other = personOf(act, input.yieldsToId);
  if (person.yieldsToId === other.successionClaimId && person.yieldBasis === input.basis && sameId(person.yieldedByActorId, input.actorId)) {
    assertStillRecorded(act, person);
    return resultOf(person, person.status, true);
  }
  assertInWindow(act);
  const { successionClaimId: agreed } = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId);
  const waiting = (p: ClaimSuccessionClaimRow) => isStillStanding(p, agreed);
  if (person.status !== 'recorded' || !waiting(other) || person === other) throw act.refuse('not_waiting', 'both people must still be waiting');
  // ⛔ An earlier agreement that names somebody no longer standing, or who has since given way themselves, is ⛔ in the way.
  const before = givenWayTo(act.people, person, agreed);
  if (before && givenWayTo(act.people, before, agreed) === undefined) throw act.refuse('already_gave_way', 'this person already gave way');
  // ⛔ No circle of people each giving way to the next: whoever was agreed to would have given way. A court's paper DECIDES it, so it replaces
  // the other's agreement, which breaks the circle.
  if (leadsTo(act.people, other, person, agreed)) {
    if (input.basis !== 'court_paper') throw act.refuse('already_gave_way', 'the other person already gave way to this one');
    await act.db
      .update(claimSuccessionClaims)
      .set({ yieldsToId: null, yieldBasis: null, yieldNoteCiphertext: null, yieldedByActorId: null, yieldedByDisplay: null, yieldedAt: null })
      .where(eq(claimSuccessionClaims.successionClaimId, other.successionClaimId));
  }
  await act.db
    .update(claimSuccessionClaims)
    .set({
      yieldsToId: other.successionClaimId,
      yieldBasis: input.basis,
      yieldNoteCiphertext: input.noteCiphertext,
      yieldedByActorId: input.actorId,
      yieldedByDisplay: input.actorDisplay,
      yieldedAt: sql`now()`,
    })
    .where(eq(claimSuccessionClaims.successionClaimId, person.successionClaimId));
  return resultOf(person, 'recorded', false);
}

// ── The trustee's yes, no and taking-back ───────────────────────────────────────────────────────────

/**
 * PQ4 (a) A — a Trustee Panel member OF THIS PARIWAR who neither raised, found, answered nor reviewed any doubt about a nominee of this death,
 * nor recorded this person. A derived / global `super_admin` is `not_trustee`. Answered before anything about the claim (AC15).
 */
async function assertTrusteeMayDecide(act: Act, input: ActInput): Promise<ClaimSuccessionClaimRow> {
  if (!(await holdsPariwarRole(act.db, input.actorId, input.pariwarId, 'trustee_panel'))) {
    throw act.refuse('not_trustee', 'a Trustee Panel member of this Pariwar decides');
  }
  const person = personOf(act, input.successionClaimId);
  const { investigations } = await readNomineeInvestigationsOfDeath(act.db, input.pariwarId, act.claim.deceasedMemberId);
  if (hadAPartInDeath(investigations, input.actorId) || sameId(person.recordedByActorId, input.actorId)) {
    throw act.refuse('trustee_had_a_part', 'the trustee had a part in the finding, its review, or this record');
  }
  return person;
}

/** Did `actorId` do anything in a nominee's investigation of this death that JUDGED (⛔ a call recorded by the helpline)? */
export function hadAPartInDeath(investigations: Awaited<ReturnType<typeof readNomineeInvestigationsOfDeath>>['investigations'], actorId: string): boolean {
  const calls: readonly string[] = ['nominee_told', 'nominee_not_reached', 'review_asked'];
  return investigations.some((i) => i.steps.some((s) => !calls.includes(s.step) && sameId(s.actorId, actorId)));
}

export interface DecideSuccessionInput extends ActInput {
  /** Tier-1, REQUIRED — the trustee's OWN written reason. ⛔ Shown to the helpline. */
  readonly noteCiphertext: string;
}

/**
 * ⭐ AC11 — a trustee agrees to pay ONE person. Refused while an honest nominee stands, while the person found may still have a review, while a
 * second person has ⛔ given way (`relatives_disagree`), and without a single paper.
 */
export async function authoriseSuccession(client: pg.PoolClient, input: DecideSuccessionInput): Promise<SuccessionActResult> {
  const act = await openAct(client, input);
  const person = await assertTrusteeMayDecide(act, input);
  const declaration = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId);
  if (declaration.successionClaimId === person.successionClaimId && sameId(person.decidedByActorId, input.actorId)) {
    return resultOf(person, 'authorised', true);
  }
  if (input.noteCiphertext.trim() === '') throw act.refuse('missing_note', 'a decision carries a written reason');
  assertInWindow(act);
  assertWaiting(act, person, declaration);
  assertRouteOpen(act, declaration);
  if (declaration.status === 'succession') throw act.refuse('another_authorised', 'somebody else was already agreed to on this claim');
  const wait = await readNomineeFindingWait(act.db, input.pariwarId, act.claim.claimCaseId, act.claim.deceasedMemberId);
  switch (wait?.reason) {
    case 'nominee_investigation_open':
      throw act.refuse('investigation_open', 'a doubt about a nominee is still open');
    case 'nominee_person_unconfirmed':
      throw act.refuse('person_unconfirmed', 'a District Admin first says who a standing nominee is');
    case 'nominee_review_period':
      throw act.refuse('review_running', 'the person found may still ask for a review', wait.endsOn);
    case 'nominee_review_undecided':
      throw act.refuse('review_undecided', 'a review of the finding is undecided');
    case 'relatives_disagree':
    case undefined:
      break;
  }
  // ⭐ A person who agreed that ANOTHER be paid, and that other still waits, is ⛔ paid.
  const gaveWayTo = act.people.find((p) => p.successionClaimId === person.yieldsToId);
  if (gaveWayTo && isStillStanding(gaveWayTo, declaration.successionClaimId)) throw act.refuse('already_gave_way', 'this person gave way');
  if (await haveRelativesDisagreed(act.db, input.pariwarId, act.claim.claimCaseId, person.successionClaimId)) {
    throw act.refuse('relatives_disagree', 'more than one relative has come forward');
  }
  const [proof] = await act.db
    .select({ proofId: claimSuccessionProofs.proofId })
    .from(claimSuccessionProofs)
    .where(eq(claimSuccessionProofs.successionClaimId, person.successionClaimId))
    .limit(1);
  if (!proof) throw act.refuse('no_proof', 'there is no paper to decide on');

  // The declaration is ⛔ in `succession`, so an authorisation still marked live was given on an older one: it is void, for good (DL8).
  await act.db
    .update(claimSuccessionClaims)
    .set({ voidedAt: sql`now()` })
    .where(
      and(
        eq(claimSuccessionClaims.pariwarId, input.pariwarId),
        eq(claimSuccessionClaims.claimCaseId, act.claim.claimCaseId),
        eq(claimSuccessionClaims.status, 'authorised'),
        isNull(claimSuccessionClaims.voidedAt),
      ),
    );
  try {
    await act.db
      .update(claimSuccessionClaims)
      .set({
        status: 'authorised',
        decidedByActorId: input.actorId,
        decidedByDisplay: input.actorDisplay,
        decidedAt: sql`now()`,
        decisionNoteCiphertext: input.noteCiphertext,
        declarationToken: declaration.token,
      })
      .where(eq(claimSuccessionClaims.successionClaimId, person.successionClaimId));
  } catch (err) {
    // The one-live-authorisation index — unreachable under the death's locks; the DB's own last word (N6).
    if (isUniqueViolation(err)) throw act.refuse('another_authorised', 'somebody else was already agreed to on this claim');
    throw err;
  }
  return resultOf(person, 'authorised', false);
}

/** A person already answered says HOW they were answered. */
function assertWaiting(act: Act, person: ClaimSuccessionClaimRow, declaration: EffectiveNomineeDeclaration): void {
  switch (person.status) {
    case 'recorded':
      return;
    case 'authorised':
      throw declaration.successionClaimId === person.successionClaimId
        ? act.refuse('already_authorised', 'this person was already agreed to')
        : act.refuse('authorisation_void', 'the nominees changed after this person was agreed to — record them again');
    case 'declined':
      throw act.refuse('already_declined', 'this person was already answered');
    case 'withdrawn':
      throw act.refuse('already_withdrawn', 'the agreement with this person was taken back');
  }
}

export interface DeclineSuccessionInput extends DecideSuccessionInput {
  /** Tier-1, REQUIRED — one sentence on what was missing or unclear, READ OUT to the person (`-651` Q1 (b) A). */
  readonly toldMissingCiphertext: string;
}

/** ⭐ AC11 — ⛔ yet. The person hears what was missing and may come again with more papers. ⛔ A denial of the claim. */
export async function declineSuccession(client: pg.PoolClient, input: DeclineSuccessionInput): Promise<SuccessionActResult> {
  const act = await openAct(client, input);
  const person = await assertTrusteeMayDecide(act, input);
  if (person.status === 'declined' && sameId(person.decidedByActorId, input.actorId)) return resultOf(person, 'declined', true);
  if (input.noteCiphertext.trim() === '') throw act.refuse('missing_note', 'a decision carries a written reason');
  if (input.toldMissingCiphertext.trim() === '') throw act.refuse('missing_told_missing', 'the person is told what was missing');
  assertInWindow(act);
  assertWaiting(act, person, await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId));
  await act.db
    .update(claimSuccessionClaims)
    .set({
      status: 'declined',
      decidedByActorId: input.actorId,
      decidedByDisplay: input.actorDisplay,
      decidedAt: sql`now()`,
      decisionNoteCiphertext: input.noteCiphertext,
      toldMissingCiphertext: input.toldMissingCiphertext,
    })
    .where(eq(claimSuccessionClaims.successionClaimId, person.successionClaimId));
  return resultOf(person, 'declined', false);
}

/**
 * ⭐ PQ4 (d) A — *"A yes can be taken back until the drive opens"* (BigDev's reading: until the cycle COMMIT). A claim past the final vote goes
 * back to `verifier_approved` with its approval superseded (DL5), where a new authorisation can carry it to payment.
 */
export async function withdrawSuccession(client: pg.PoolClient, input: DecideSuccessionInput): Promise<SuccessionActResult> {
  const act = await openAct(client, input);
  const person = await assertTrusteeMayDecide(act, input);
  if (person.status === 'withdrawn' && sameId(person.withdrawnByActorId, input.actorId)) return resultOf(person, 'withdrawn', true);
  if (input.noteCiphertext.trim() === '') throw act.refuse('missing_note', 'a decision carries a written reason');
  assertInWindow(act);
  if (person.status === 'withdrawn') throw act.refuse('already_withdrawn', 'the agreement was already taken back');
  if (person.status !== 'authorised') throw act.refuse('not_authorised', 'nobody agreed to pay this person');
  const declaration = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId);
  if (declaration.successionClaimId !== person.successionClaimId) throw act.refuse('authorisation_void', 'the nominees changed after this person was agreed to');
  await act.db
    .update(claimSuccessionClaims)
    .set({
      status: 'withdrawn',
      withdrawnByActorId: input.actorId,
      withdrawnByDisplay: input.actorDisplay,
      withdrawnAt: sql`now()`,
      withdrawalNoteCiphertext: input.noteCiphertext,
    })
    .where(eq(claimSuccessionClaims.successionClaimId, person.successionClaimId));
  const moved = await appendStepBackToDeath(client, {
    pariwarId: input.pariwarId,
    claim: act.claim,
    all: act.all,
    eventType: 'claim.succession_authorisation_withdrawn',
    trigger: 'succession_authorisation_withdrawn',
    ids: { succession_claim_id: person.successionClaimId, recorded_on_claim_case_id: act.claim.claimCaseId },
    actorId: input.actorId,
    actorDisplay: input.actorDisplay,
    actor: input.actor,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });
  return resultOf(person, 'withdrawn', false, moved.movedBackClaimIds);
}

// ── Reads — ciphertext AS STORED (the boundary decrypts, or withholds) ──────────────────────────────

/** Everybody recorded on one claim, oldest first, with their papers. */
export async function listSuccessionClaims(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<readonly { readonly person: ClaimSuccessionClaimRow; readonly proofs: readonly ClaimSuccessionProofRow[] }[]> {
  const people = await db
    .select()
    .from(claimSuccessionClaims)
    .where(and(eq(claimSuccessionClaims.pariwarId, pariwarId), eq(claimSuccessionClaims.claimCaseId, claimCaseId)))
    .orderBy(claimSuccessionClaims.recordedAt, claimSuccessionClaims.successionClaimId);
  if (people.length === 0) return [];
  const proofs = await db
    .select()
    .from(claimSuccessionProofs)
    .where(and(eq(claimSuccessionProofs.pariwarId, pariwarId), eq(claimSuccessionProofs.claimCaseId, claimCaseId)))
    .orderBy(claimSuccessionProofs.uploadedAt, claimSuccessionProofs.proofId);
  return people.map((person) => ({ person, proofs: proofs.filter((p) => p.successionClaimId === person.successionClaimId) }));
}

/** One paper, on ITS claim — or `null`. */
export async function getSuccessionProof(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, proofId: string): Promise<ClaimSuccessionProofRow | null> {
  const [row] = await db
    .select()
    .from(claimSuccessionProofs)
    .where(
      and(
        eq(claimSuccessionProofs.pariwarId, pariwarId),
        eq(claimSuccessionProofs.claimCaseId, claimCaseId),
        eq(claimSuccessionProofs.proofId, proofId as ClaimSuccessionProofId),
      ),
    )
    .limit(1);
  return row ?? null;
}

/** The person a trustee agreed to pay on this claim — the LIVE authorisation, or `null`. */
export async function getAuthorisedSuccessor(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<ClaimSuccessionClaimRow | null> {
  const { successionClaimId } = await getEffectiveNomineeDeclaration(db, pariwarId, claimCaseId);
  if (successionClaimId === null) return null;
  const [row] = await db
    .select()
    .from(claimSuccessionClaims)
    .where(and(eq(claimSuccessionClaims.pariwarId, pariwarId), eq(claimSuccessionClaims.successionClaimId, successionClaimId)))
    .limit(1);
  return row ?? null;
}
