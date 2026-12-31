// The investigation of a NOMINEE — the raise, the finding, the "same person?" answer, the calls and the review (Story 6.22c, Task 2; DL2–DL4,
// DL13, DL16; AC3, AC5, AC15). Transport-free.
//
// `2026-12-25-649` (Trustee-ratified, DR + KB): Q1 (a) *"The helpline or the District Admin raises it; a different person, a District Admin,
// decides"*; (b) a District Admin who did ⛔ raise it says whether another entry names the same person; (c) *"Once more."* · Q3 (a) one review,
// 15 days, by *"a Trustee Panel member who neither raised nor decided it"*. `-651` Q1 (a): the finding carries what the helpline reads out.
//
// ⭐ N4 — this is about a REAL death: ⛔ member finding, ⛔ release, ⛔ freeze, ⛔ claim close. The one finding it writes is
// `nominee_disqualified`, through `recordNomineeDisqualificationFinding`.
//
// ⭐ AC15 — ONE ORDER for every act here: the death's locks (`lockClaimsOfDeath`) → authority and the actor exclusions → the REPLAY → the
// refusals that say something about the claim. ⇒ ⛔ refusal tells a caller who may ⛔ act what state a claim is in.
// ⭐ A REPLAY is the same step id, actor and request AND a record still in the state that act produced: a step overtaken since (a finding a review
// has set aside) is `step_superseded`, ⛔ answered as if it stood.
//
// ⭐ Any claim of the death may be the one the caller is looking at (DL16): every act but the raise finds its investigation by id, on any
// claim of the same deceased member, and is recorded on the claim the doubt was raised on.
// ⭐ Story 6.45 (`2026-12-29-717` B) — the "same person?" answer, ⛔ any other act, is also taken from a REFUSED claim when ⛔ claim of the death is open.
//
// The RBAC keys (who may call at all, at which district, behind which step-up) are the API's; what only the DB knows — who raised, who found, a
// `trustee_panel` grant AT this Pariwar — is checked HERE, under the locks. ⛔ Note, name or reason in an event or an error (N7).

import type pg from 'pg';

import { isRealCalendarDate, istDateOf } from '../cycle-calendar/holiday-resolver.js';
import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, ClaimNomineeFindingId, ClaimNomineeInvestigationStepId, NomineeVersionId, PariwarId } from '../ids/index.js';
import { sameId } from '../ids/same-id.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { type NomineeInvestigationStep, claimNomineeInvestigationSteps } from '../schema/claim_nominee_investigation_steps.js';
import type { ClaimRow } from '../schema/claims.js';
import {
  ClaimNomineeFindingRefusedError,
  type NomineeInvestigationRefusalReason,
  NomineeInvestigationRefusedError,
} from './errors.js';
import type { ClaimEventActor } from './events.js';
import { getEffectiveNomineeDeclaration, type StandingNominee } from './nominee-effective.js';
import { closingHandoverOn } from './nominee-handover.js';
import {
  type FoundPerson,
  type NomineeInvestigation,
  type NomineeStepFact,
  readNomineeInvestigationsOfDeath,
  samePersonRoots,
} from './nominee-finding-approval.js';
import { NOMINEE_DOUBT_RAISABLE_STATES, nomineeActStateRefusal, nomineePersonAnswerStateRefusal, recordNomineeDisqualificationFinding } from './nominee-lock.js';
import { readNomineeVersionRoot } from './nominee-person.js';
import { appendStepBackToDeath, lockClaimsOfDeath } from './nominee-vote-undo.js';

/** At most this many investigations of one person for one death, however the first ended (`-649` Q1 (c); BigDev, `-648` 2026-12-25). */
export const NOMINEE_INVESTIGATIONS_PER_PERSON = 2;
/** `-649` Q3 (a) (iii) — *"the day of the third failed call, each call on a different day"*. */
export const NOMINEE_FAILED_CALLS = 3;

interface StepInput {
  /** The claim the caller is looking at — any claim of the death. */
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** Producer-supplied — the replay key, with the actor and the request. */
  readonly stepId: ClaimNomineeInvestigationStepId;
  readonly actorId: string;
  /** Resolved server-side by the caller — ⛔ a fallback, ⛔ email-derived. */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
}
interface JudgedStepInput extends StepInput {
  /** Tier-1 — encrypted by the caller under `CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS`. REQUIRED wherever a person judges. */
  readonly noteCiphertext: string;
}
interface CallStepInput extends StepInput {
  readonly investigationId: string;
  /** The person called — a root (`FoundPerson.rootVersionId`). */
  readonly rootVersionId: string;
  readonly noteCiphertext?: string | null;
}

export interface NomineeStepResult {
  readonly stepId: ClaimNomineeInvestigationStepId;
  readonly investigationId: string;
  readonly step: NomineeInvestigationStep;
  /** The claim the investigation belongs to — ⛔ always the one the caller named. */
  readonly recordedOnClaimCaseId: ClaimId;
  readonly rootVersionId: string;
  readonly findingId: string | null;
  /** The claims this act took back from the final vote (DL5). Empty on a replay. */
  readonly movedBackClaimIds: readonly ClaimId[];
  readonly replayed: boolean;
}

/** One act's view of the death, under its locks. */
interface Act {
  readonly client: pg.PoolClient;
  readonly db: Db;
  readonly claim: ClaimRow;
  readonly all: readonly ClaimRow[];
  readonly investigations: readonly NomineeInvestigation[];
  readonly clock: Date;
  readonly refuse: (reason: NomineeInvestigationRefusalReason, detail: string) => NomineeInvestigationRefusedError;
}

async function openAct(client: pg.PoolClient, input: StepInput): Promise<Act> {
  const refuse: Act['refuse'] = (reason, detail) => new NomineeInvestigationRefusedError(input.claimCaseId, reason, detail);
  if (input.actorDisplay.trim() === '') throw refuse('missing_display', 'a step is attributed to a named human');
  // A judged step's note is REQUIRED by its type; a blank one, on any step, is refused (a call's note may be absent).
  if ((input as Partial<JudgedStepInput>).noteCiphertext?.trim() === '') throw refuse('missing_note', 'a judgement carries a note');
  const locked = await lockClaimsOfDeath(client, input.pariwarId, input.claimCaseId);
  if (!locked) throw refuse('claim_not_found', 'no such claim');
  const db = bindScopedDb(client);
  const { investigations, clock } = await readNomineeInvestigationsOfDeath(db, input.pariwarId, locked.claim.deceasedMemberId);
  return { client, db, claim: locked.claim, all: locked.all, investigations, clock, refuse };
}

function investigationOf(act: Act, investigationId: string): NomineeInvestigation {
  const inv = act.investigations.find((i) => sameId(i.investigationId, investigationId));
  if (!inv) throw act.refuse('investigation_not_found', 'no such investigation for this death');
  return inv;
}

const ownClaimOf = (act: Act, inv: NomineeInvestigation): ClaimRow => act.all.find((c) => c.claimCaseId === inv.claimCaseId)!;

/** The step already recorded under this id for this death, or `null`; anything that ⛔ repeats it exactly is `step_conflict`. */
function replayOf(
  act: Act,
  input: StepInput,
  matches: (s: NomineeStepFact) => boolean,
  stillStands: (s: NomineeStepFact, inv: NomineeInvestigation) => boolean = () => true,
): NomineeStepResult | null {
  const inv = act.investigations.find((i) => i.steps.some((s) => sameId(s.stepId, input.stepId)));
  const same = inv?.steps.find((s) => sameId(s.stepId, input.stepId));
  if (!inv || !same) return null;
  if (!sameId(same.actorId, input.actorId) || !matches(same)) throw act.refuse('step_conflict', 'that step id was used for something else');
  if (!stillStands(same, inv)) throw act.refuse('step_superseded', 'something recorded since has overtaken that step');
  return resultOf(inv, same.stepId, same.step, same.rootVersionId, same.findingId, [], true);
}

function resultOf(
  inv: Pick<NomineeInvestigation, 'investigationId' | 'claimCaseId'>,
  stepId: string,
  step: NomineeInvestigationStep,
  rootVersionId: string,
  findingId: string | null,
  movedBackClaimIds: readonly ClaimId[],
  replayed: boolean,
): NomineeStepResult {
  return {
    stepId: stepId as ClaimNomineeInvestigationStepId,
    investigationId: inv.investigationId,
    step,
    recordedOnClaimCaseId: inv.claimCaseId as ClaimId,
    rootVersionId,
    findingId,
    movedBackClaimIds,
    replayed,
  };
}

const STEPS_PRIMARY_KEY = 'claim_nominee_investigation_steps_pkey';
/** A step id used in ANOTHER Pariwar (or for another death): only the global primary key can meet it. Typed, ⛔ a raw 23505. */
function isStepIdCollision(err: unknown): boolean {
  const e = err as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  return (e.code ?? e.cause?.code) === '23505' && (e.constraint ?? e.cause?.constraint) === STEPS_PRIMARY_KEY;
}

interface StepRow {
  readonly investigationId: string;
  readonly claimCaseId: string;
  readonly step: NomineeInvestigationStep;
  readonly nomineeVersionId: string;
  readonly rootVersionId: string;
  readonly findingId?: string;
  readonly noteCiphertext?: string | null;
  readonly toldReasonCiphertext?: string;
  readonly failedCallDates?: readonly string[];
}

async function insertStep(act: Act, input: StepInput, row: StepRow): Promise<void> {
  try {
    await act.db.insert(claimNomineeInvestigationSteps).values({
      stepId: input.stepId,
      investigationId: row.investigationId as ClaimNomineeInvestigationStepId,
      claimCaseId: row.claimCaseId as ClaimId,
      pariwarId: input.pariwarId,
      deceasedMemberId: act.claim.deceasedMemberId,
      nomineeVersionId: row.nomineeVersionId as NomineeVersionId,
      nomineeRootVersionId: row.rootVersionId as NomineeVersionId,
      step: row.step,
      findingId: (row.findingId ?? null) as ClaimNomineeFindingId | null,
      failedCallDates: row.failedCallDates ? [...row.failedCallDates] : null,
      noteCiphertext: row.noteCiphertext ?? null,
      toldReasonCiphertext: row.toldReasonCiphertext ?? null,
      actorId: input.actorId,
      actorDisplay: input.actorDisplay,
    });
  } catch (err) {
    if (isStepIdCollision(err)) throw act.refuse('step_conflict', 'that step id is already used');
    throw err;
  }
}

function assertActsOpen(act: Act, own: ClaimRow): void {
  const refusal = nomineeActStateRefusal(own, act.all);
  if (refusal !== null) throw act.refuse(refusal, `the claim is '${own.currentState}'`);
}

// ── The raise (AC3, DL4) ────────────────────────────────────────────────────────────────────────────

export interface RaiseNomineeDoubtInput extends JudgedStepInput {
  /** A version of the nominee doubted. Their chain must stand on this claim. */
  readonly nomineeVersionId: string;
}

/**
 * ⭐ PQ1 (a) A — the helpline, or a District Admin, doubts ONE standing nominee. Every approval of every claim of the death then waits. Refused:
 * outside the review window and `state_trustee_approved` (DL4; `claim_committed` from `approved` on) · before the District Admin has settled who
 * the nominees are · a person who does ⛔ stand, whom nobody has identified yet, who already has an open doubt or a live finding · a THIRD
 * investigation of one person for one death (`nominee_already_raised_twice`), on any claim.
 */
export async function raiseNomineeDoubt(client: pg.PoolClient, input: RaiseNomineeDoubtInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  const root = await readNomineeVersionRoot(act.db, input.pariwarId, input.nomineeVersionId);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === 'raised' && sameId(s.claimCaseId, act.claim.claimCaseId) && sameId(s.rootVersionId, root),
    (_s, inv) => inv.outcome === 'open',
  );
  if (replay) return replay;

  const state = act.claim.currentState;
  if (state === 'approved' || state === 'settled') throw act.refuse('claim_committed', `the claim is '${state}'`);
  if (!(NOMINEE_DOUBT_RAISABLE_STATES as readonly string[]).includes(state)) throw act.refuse('claim_not_in_window', `the claim is '${state}'`);
  const declaration = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId);
  if (declaration.status === 'undetermined' || declaration.status === 'unversioned') {
    throw act.refuse('not_determined', 'the District Admin settles who the nominees are first');
  }
  const person = declaration.standing.find((p) => sameId(p.rootVersionId, root));
  if (!person) throw act.refuse('not_a_standing_nominee', 'that person does not stand on this claim');
  if (person.disqualifiedByFindingId !== null) throw act.refuse('already_found', 'that person was already found to have taken part');
  if (person.unansweredFindingIds.length > 0) throw act.refuse('person_unconfirmed', 'a District Admin first says who this person is');
  const roots = samePersonRoots(act.investigations, person.rootVersionId);
  const theirs = act.investigations.filter((i) => [i.raisedRootVersionId, ...i.people.map((p) => p.rootVersionId)].some((r) => roots.has(r)));
  if (theirs.some((i) => i.outcome === 'open')) throw act.refuse('already_raised', 'a doubt about this person is already open');
  if (theirs.length >= NOMINEE_INVESTIGATIONS_PER_PERSON) {
    throw act.refuse('nominee_already_raised_twice', 'one person is looked into at most twice for one death');
  }
  const inv = { investigationId: input.stepId as string, claimCaseId: act.claim.claimCaseId as string };
  await insertStep(act, input, {
    ...inv,
    step: 'raised',
    nomineeVersionId: person.versionId,
    rootVersionId: person.rootVersionId,
    noteCiphertext: input.noteCiphertext,
  });
  return resultOf(inv, input.stepId, 'raised', person.rootVersionId, null, [], false);
}

// ── The finding (AC3; DL2, DL16) ────────────────────────────────────────────────────────────────────

/** `-649` Q1 (a) — *"decides: took part, or did not."* ⛔ No third. */
export const NOMINEE_FINDING_OUTCOMES = ['took_part', 'not_took_part'] as const;
export type NomineeFindingOutcome = (typeof NOMINEE_FINDING_OUTCOMES)[number];

export type RecordNomineeFindingInput = JudgedStepInput & { readonly investigationId: string } & (
    | {
        readonly outcome: 'took_part';
        /** Producer-supplied — the finding's own id. */
        readonly findingId: ClaimNomineeFindingId;
        /** Tier-1 — one or two sentences the helpline READS OUT to the person found (`-651` Q1 (a) A). ⛔ The note. */
        readonly toldReasonCiphertext: string;
      }
    | { readonly outcome: 'not_took_part' }
  );

/**
 * ⭐ PQ1 (a) A — a DIFFERENT person decides. `took_part` writes the `nominee_disqualified` finding (AC1) in the same transaction, takes back every
 * claim of the death that has passed the final vote (DL5, DL16 (2)), and needs the reason to be read out. `not_took_part` writes ⛔ finding
 * and moves ⛔ token. A person who ⛔ longer stands can still be found ⛔ to have taken part, so a doubt never holds a claim for ever.
 */
export async function recordNomineeFinding(client: pg.PoolClient, input: RecordNomineeFindingInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  if (input.outcome === 'took_part' && input.toldReasonCiphertext.trim() === '') {
    throw act.refuse('missing_told_reason', 'the person found is told a short reason');
  }
  const inv = investigationOf(act, input.investigationId);
  if (sameId(inv.raisedByActorId, input.actorId)) throw act.refuse('finder_is_raiser', 'the person who raised the doubt cannot decide it');
  const step = input.outcome === 'took_part' ? ('found_took_part' as const) : ('found_not_took_part' as const);
  const findingId = input.outcome === 'took_part' ? (input.findingId as string) : null;
  const replay = replayOf(
    act,
    input,
    (s) => s.step === step && sameId(s.investigationId, inv.investigationId) && (findingId === null || sameId(s.findingId, findingId)),
    (_s, i) => i.outcome === 'not_took_part' || i.live,
  );
  if (replay) return replay;
  if (inv.outcome !== 'open') throw act.refuse('already_decided', 'this doubt was already decided');
  const own = ownClaimOf(act, inv);
  assertActsOpen(act, own);

  if (input.outcome === 'not_took_part') {
    await insertStep(act, input, {
      investigationId: inv.investigationId,
      claimCaseId: inv.claimCaseId,
      step,
      nomineeVersionId: inv.raisedVersionId,
      rootVersionId: inv.raisedRootVersionId,
      noteCiphertext: input.noteCiphertext,
    });
    return resultOf(inv, input.stepId, step, inv.raisedRootVersionId, null, [], false);
  }

  // The finding names the version that stands NOW — the one a correction since the raise produced, if any (AC2 (iii)).
  // ⭐ It is judged on the doubt's OWN claim, or — where that claim can ⛔ no longer say the person stands (denied, then corrected; or they
  // stand only on the newer filing) — on the claim the District Admin is acting on. ⛔ A doubt must never be decidable only as "did not".
  let on = own;
  let standing: StandingNominee | undefined;
  for (const candidate of own.claimCaseId === act.claim.claimCaseId ? [own] : [own, act.claim]) {
    const declaration = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, candidate.claimCaseId);
    if (declaration.status === 'undetermined' || declaration.status === 'unversioned') continue;
    standing = declaration.standing.find((p) => sameId(p.rootVersionId, inv.raisedRootVersionId));
    if (standing) {
      on = candidate;
      break;
    }
  }
  let moved: readonly ClaimId[];
  const nomineeVersionId = standing?.versionId ?? inv.raisedVersionId;
  try {
    // ⭐ DL9 — if the filing code goes to this person today, the step-up it opened and every unused code end in THIS transaction.
    const recorded = await closingHandoverOn(client, input.pariwarId, act.claim.deceasedMemberId, inv.raisedRootVersionId, () => recordNomineeDisqualificationFinding(client, {
      claimCaseId: on.claimCaseId,
      pariwarId: input.pariwarId,
      findingId: input.findingId,
      nomineeVersionId,
      actorId: input.actorId,
      actorDisplay: input.actorDisplay,
      actor: input.actor,
      ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
    }));
    // Nothing recorded under this step id, yet the finding id exists: it belongs to something else.
    if (recorded.replayed) throw act.refuse('step_conflict', 'that finding id is already used');
    moved = recorded.movedBackClaimIds;
  } catch (err) {
    if (err instanceof ClaimNomineeFindingRefusedError) throw act.refuse(FINDING_REFUSAL[err.reason], 'the finding was refused');
    throw err;
  }
  await insertStep(act, input, {
    investigationId: inv.investigationId,
    // ⚠ The claim the FINDING is on: the step's foreign key names the finding's row by (finding, claim, kind).
    claimCaseId: on.claimCaseId,
    step,
    nomineeVersionId,
    rootVersionId: inv.raisedRootVersionId,
    findingId: input.findingId,
    noteCiphertext: input.noteCiphertext,
    toldReasonCiphertext: input.toldReasonCiphertext,
  });
  return { ...resultOf(inv, input.stepId, step, inv.raisedRootVersionId, input.findingId, moved, false), recordedOnClaimCaseId: on.claimCaseId };
}

/** EXHAUSTIVE — a new reason of the finding writer does ⛔ compile until it has an answer here (⛔ a 500). */
const FINDING_REFUSAL: Record<ClaimNomineeFindingRefusedError['reason'], NomineeInvestigationRefusalReason> = {
  claim_not_found: 'claim_not_found',
  missing_display: 'missing_display',
  duplicate: 'already_found',
  finding_conflict: 'step_conflict',
  not_a_standing_nominee: 'not_a_standing_nominee',
  person_unconfirmed: 'person_unconfirmed',
  not_determined: 'not_determined',
  claim_committed: 'claim_committed',
  claim_not_open: 'claim_not_open',
};

// ── "Is this the same person?" (AC2 (iv), DL3; PQ1 (b) A) ───────────────────────────────────────────

export interface AnswerNomineePersonInput extends JudgedStepInput {
  readonly investigationId: string;
  /** The entry asked about: a version standing on the claim the caller is looking at. */
  readonly nomineeVersionId: string;
  readonly answer: 'same_person' | 'different_person';
}

/**
 * ⭐ N1 — the system ⛔ ever decides who is the same person: a District Admin who did ⛔ raise the doubt says so, FOR ONE FINDING. `same_person`
 * extends the finding to that entry — on every claim of the death, taking back those past the final vote — and gives that person the same
 * right to a review. `different_person` lets them stand, and they can be looked into in their own right.
 * ⭐ Story 6.45 — also on a refused claim: it moves ⛔ claim there (the event is an annotation), sends ⛔ text (the daily sweep finds the claimant
 * cleared), and counts on every claim of the death, a later one too.
 */
export async function answerNomineePerson(client: pg.PoolClient, input: AnswerNomineePersonInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  const inv = investigationOf(act, input.investigationId);
  if (sameId(inv.raisedByActorId, input.actorId)) throw act.refuse('answerer_is_raiser', 'the person who raised the doubt cannot answer');
  const step = input.answer === 'same_person' ? ('version_same_person' as const) : ('version_different_person' as const);
  const root = await readNomineeVersionRoot(act.db, input.pariwarId, input.nomineeVersionId);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === step && sameId(s.investigationId, inv.investigationId) && sameId(s.rootVersionId, root),
    (s, i) => i.live && !i.people.some((p) => p.rootVersionId === s.rootVersionId && p.review === 'set_aside'),
  );
  if (replay) return replay;
  const own = ownClaimOf(act, inv);
  const stateRefusal = nomineePersonAnswerStateRefusal(own, act.claim, act.all);
  if (stateRefusal !== null) throw act.refuse(stateRefusal, `the doubt's claim is '${own.currentState}', the one looked at '${act.claim.currentState}'`);
  if (!inv.live || inv.findingId === null) throw act.refuse('not_found_took_part', 'there is no finding that stands');
  const declaration = await getEffectiveNomineeDeclaration(act.db, input.pariwarId, act.claim.claimCaseId);
  const person = declaration.standing.find((p) => sameId(p.rootVersionId, root));
  if (!person || !person.unansweredFindingIds.includes(inv.findingId)) {
    throw act.refuse('nothing_to_answer', 'nobody is waiting to be told apart from the person found');
  }
  const record = async () => {
    await insertStep(act, input, {
      investigationId: inv.investigationId,
      claimCaseId: inv.claimCaseId,
      step,
      nomineeVersionId: person.versionId,
      rootVersionId: person.rootVersionId,
      noteCiphertext: input.noteCiphertext,
    });
    return { replayed: false };
  };
  // ⭐ DL9 — a "same person" answer names a person as much as the finding did.
  if (step === 'version_same_person') await closingHandoverOn(client, input.pariwarId, act.claim.deceasedMemberId, person.rootVersionId, record);
  else await record();
  if (step === 'version_different_person') return resultOf(inv, input.stepId, step, person.rootVersionId, null, [], false);
  const moved = await appendStepBackToDeath(client, {
    pariwarId: input.pariwarId,
    claim: own,
    all: act.all,
    eventType: 'claim.nominee_same_person_recorded',
    trigger: 'nominee_same_person_answer',
    ids: {
      step_id: input.stepId,
      finding_id: inv.findingId,
      nominee_version_id: person.versionId,
      recorded_on_claim_case_id: inv.claimCaseId,
    },
    actorId: input.actorId,
    actorDisplay: input.actorDisplay,
    actor: input.actor,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });
  return resultOf(inv, input.stepId, step, person.rootVersionId, null, moved.movedBackClaimIds, false);
}

// ── The calls (AC5; PQ3 (a) (iii), (b) A) ───────────────────────────────────────────────────────────

function foundPersonOf(act: Act, inv: NomineeInvestigation, rootVersionId: string): FoundPerson {
  const person = inv.live ? inv.people.find((p) => sameId(p.rootVersionId, rootVersionId)) : undefined;
  if (!person) throw act.refuse('not_found_took_part', 'that person was not found to have taken part, or the finding was set aside');
  return person;
}

async function recordCallStep(
  act: Act,
  input: CallStepInput,
  inv: NomineeInvestigation,
  step: 'nominee_told' | 'nominee_not_reached' | 'review_asked',
  extra: { readonly failedCallDates?: readonly string[] } = {},
): Promise<NomineeStepResult> {
  const person = foundPersonOf(act, inv, input.rootVersionId);
  const versionId = inv.steps.find((s) => s.rootVersionId === person.rootVersionId)!.nomineeVersionId;
  await insertStep(act, input, {
    investigationId: inv.investigationId,
    claimCaseId: inv.claimCaseId,
    step,
    nomineeVersionId: versionId,
    rootVersionId: person.rootVersionId,
    noteCiphertext: input.noteCiphertext ?? null,
    ...extra,
  });
  return resultOf(inv, input.stepId, step, person.rootVersionId, null, [], false);
}

/** ⭐ PQ3 (b) A — the helpline TOLD the person found: their 15 days start today (or started with the third failed call, if that came first). */
export async function recordNomineeTold(client: pg.PoolClient, input: CallStepInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  const inv = investigationOf(act, input.investigationId);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === 'nominee_told' && sameId(s.investigationId, inv.investigationId) && sameId(s.rootVersionId, input.rootVersionId),
    (_s, i) => i.live,
  );
  if (replay) return replay;
  assertActsOpen(act, ownClaimOf(act, inv));
  const person = foundPersonOf(act, inv, input.rootVersionId);
  if (inv.steps.some((s) => s.step === 'nominee_told' && s.rootVersionId === person.rootVersionId)) {
    throw act.refuse('already_told', 'this person was already told');
  }
  return recordCallStep(act, input, inv, 'nominee_told');
}

export interface RecordNomineeNotReachedInput extends CallStepInput {
  /** The IST days the calls failed on. Exactly three, all different, the last of them TODAY, none before the person was found. */
  readonly failedCallDates: readonly string[];
}

/** ⭐ PQ3 (a) (iii) — the THIRD failed call, each on a different day: the 15 days start today, though nobody was reached. */
export async function recordNomineeNotReached(client: pg.PoolClient, input: RecordNomineeNotReachedInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  const inv = investigationOf(act, input.investigationId);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === 'nominee_not_reached' && sameId(s.investigationId, inv.investigationId) && sameId(s.rootVersionId, input.rootVersionId),
    (_s, i) => i.live,
  );
  if (replay) return replay;
  assertActsOpen(act, ownClaimOf(act, inv));
  const person = foundPersonOf(act, inv, input.rootVersionId);
  if (person.startedAt !== null) throw act.refuse('already_told', 'this person’s days have already started');
  const dates = [...input.failedCallDates].sort();
  const foundOn = istDateOf(
    inv.steps.find((s) => s.rootVersionId === person.rootVersionId && (s.step === 'found_took_part' || s.step === 'version_same_person'))!.actedAt,
  );
  const valid =
    dates.length === NOMINEE_FAILED_CALLS &&
    new Set(dates).size === NOMINEE_FAILED_CALLS &&
    dates.every(isRealCalendarDate) &&
    dates[0]! >= foundOn &&
    dates.at(-1) === istDateOf(act.clock);
  if (!valid) throw act.refuse('failed_calls_invalid', 'three calls, each on a different day since the finding, the third today');
  return recordCallStep(act, input, inv, 'nominee_not_reached', { failedCallDates: dates });
}

/** ⭐ PQ3 (a) A — the person asked, ONCE, inside their days, for a trustee to look again. Judged by the DB's clock. */
export async function recordNomineeReviewAsked(client: pg.PoolClient, input: CallStepInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  const inv = investigationOf(act, input.investigationId);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === 'review_asked' && sameId(s.investigationId, inv.investigationId) && sameId(s.rootVersionId, input.rootVersionId),
    (s, i) => i.people.find((p) => p.rootVersionId === s.rootVersionId)?.review === 'asked',
  );
  if (replay) return replay;
  // ⭐ The days run by the clock, whatever the claims do: with every claim of the death denied or closed the person may STILL ask, inside their
  // days (`-649` Q3 (a)). ⛔ Only a committed claim refuses. The review is DECIDED once a claim is open again (DL16 (1)).
  const stateRefusal = nomineeActStateRefusal(ownClaimOf(act, inv), act.all);
  if (stateRefusal === 'claim_committed') throw act.refuse(stateRefusal, 'the claim is committed');
  const person = foundPersonOf(act, inv, input.rootVersionId);
  switch (person.review) {
    case 'may_ask':
      return recordCallStep(act, input, inv, 'review_asked');
    case 'not_told':
      throw act.refuse('not_told_yet', 'the person is told first');
    case 'days_over':
      throw act.refuse('review_days_over', 'the days in which a review may be asked for are over');
    case 'asked':
      throw act.refuse('review_already_asked', 'a review is asked for once');
    case 'upheld':
    case 'set_aside':
      throw act.refuse('review_already_decided', 'the review was decided');
  }
}

// ── The review (AC5; DL13; PQ3 (a) A) ───────────────────────────────────────────────────────────────

export interface DecideNomineeReviewInput extends JudgedStepInput {
  readonly investigationId: string;
  readonly rootVersionId: string;
  readonly decision: 'upheld' | 'set_aside';
}

/**
 * ⭐ A Trustee Panel member OF THIS PARIWAR, who neither raised, nor found, nor answered about this person, decides the review. `set_aside`:
 * the person stands again with their share — the finding row is ⛔ edited, the accessor ignores it, and its id stays in the declaration's token,
 * so an old name check is ⛔ current again. A derived / global `super_admin` is `not_trustee`.
 */
export async function decideNomineeReview(client: pg.PoolClient, input: DecideNomineeReviewInput): Promise<NomineeStepResult> {
  const act = await openAct(client, input);
  if (!(await holdsPariwarRole(act.db, input.actorId, input.pariwarId, 'trustee_panel'))) {
    throw act.refuse('not_trustee', 'a review is decided by a Trustee Panel member of this Pariwar');
  }
  const inv = investigationOf(act, input.investigationId);
  if (hadAPartInFinding(inv, input.rootVersionId, input.actorId)) {
    throw act.refuse('reviewer_had_a_part', 'the person who raised or decided it cannot review it');
  }
  const step = input.decision === 'upheld' ? ('review_upheld' as const) : ('review_set_aside' as const);
  const replay = replayOf(
    act,
    input,
    (s) => s.step === step && sameId(s.investigationId, inv.investigationId) && sameId(s.rootVersionId, input.rootVersionId),
    // ⭐ AC15 — an "upheld" answered again after the whole finding was released is ⛔ the state that act produced.
    (s, i) => s.step === 'review_set_aside' || i.live,
  );
  if (replay) return replay;
  assertActsOpen(act, ownClaimOf(act, inv));
  const person = inv.people.find((p) => sameId(p.rootVersionId, input.rootVersionId));
  if (!person) throw act.refuse('not_found_took_part', 'that person was not found to have taken part');
  if (person.review === 'upheld' || person.review === 'set_aside') throw act.refuse('review_already_decided', 'the review was decided');
  if (person.review !== 'asked') throw act.refuse('review_not_asked', 'nobody asked for a review');
  await insertStep(act, input, {
    investigationId: inv.investigationId,
    claimCaseId: inv.claimCaseId,
    step,
    nomineeVersionId: inv.steps.find((s) => s.rootVersionId === person.rootVersionId)!.nomineeVersionId,
    rootVersionId: person.rootVersionId,
    noteCiphertext: input.noteCiphertext,
  });
  return resultOf(inv, input.stepId, step, person.rootVersionId, null, [], false);
}

/** Did `actorId` raise this investigation, decide it, or add this person to it? (`-649` Q3 (a): *"neither raised nor decided it"*.) */
export function hadAPartInFinding(inv: NomineeInvestigation, rootVersionId: string, actorId: string): boolean {
  return inv.steps.some(
    (s) =>
      sameId(s.actorId, actorId) &&
      (s.step === 'raised' || s.step === 'found_took_part' || (s.step === 'version_same_person' && sameId(s.rootVersionId, rootVersionId))),
  );
}
