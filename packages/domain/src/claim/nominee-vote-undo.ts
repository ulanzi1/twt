// A claim that PASSED THE FINAL VOTE goes back to be approved again — the claim machine's one edge backwards (Story 6.22c; DL5, AC6;
// author-commit `2026-12-25-648` item 6; Trustee-ratified `2026-12-25-649` Q2 (a) A: *"a vote already cast is taken again"*).
//
// Between the final vote and the cycle commit nothing re-reads who the money goes to (G6): ⛔ name check can be recorded, ⛔ vote cast, ⛔ return
// made. So a finding that a nominee took part, a "same person" answer, or a succession authorisation taken back moves every claim of the death
// in `state_trustee_approved` to `verifier_approved` — which is on the cycle-freeze ready list, votable, returnable, and open to a fresh name
// check and an account correction. ⛔ `state_trustee_freeze`: that state is on ⛔ list (TR4).
//
// ⭐ What is undone with it, in the SAME transaction (G14 — an R9 approval leaves different rows):
//   · EVERY live `frozen_vote` and `r9_outcome` row (one claim can carry both: `routeToR9` accepts `state_trustee_approved` and does ⛔
//     supersede the vote; the `-251`, `-260` and D27 approvals write a `frozen_vote` row too);
//   · any live R9 session with its votes — a finished one left live makes `openR9VotingSession` throw for good;
//   · ⭐ and on every OTHER claim of the death, the votes already cast in a panel session still OPEN: they were cast on who stood before
//     (*"a vote already cast is taken again"*). The session and its routing stay, and the panel votes again;
//   · a live `routing` row is KEPT; otherwise, if the approval was the PANEL's, one is written, so the panel decides again and ⛔ one Pariwar Admin.
//
// ⛔ Lock taken here: the caller holds the death's intake key, this claim's closure keys and its row (`lockClaimsOfDeath`).

import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { claimR9Votes } from '../schema/claim_r9_votes.js';
import { claimStateTrusteeDecisions } from '../schema/claim_state_trustee_decisions.js';
import { claims, type ClaimRow } from '../schema/claims.js';
import type { ClaimEventActor, ClaimStepsBackEventType } from './events.js';
import { intakeAdvisoryLockKey } from './icp-lock.js';
import { projectClaimState } from './project.js';
import { readLiveR9VotingSession, supersedeR9VotingSession } from './r9-voting-persist.js';
import { takeClaimClosureKeys } from './suspicion-refusal-persist.js';

/** The state a claim leaves by {@link stepClaimBackAfterFinalVote}. */
export const CLAIM_STEPS_BACK_FROM = 'state_trustee_approved' as const;
/** …and the one it reaches. */
export const CLAIM_STEPS_BACK_TO = 'verifier_approved' as const;

/**
 * ⭐ AC15 — the ONE lock order of every act of Story 6.22c: ONE unlocked read of the claim's (immutable) deceased member, the death's INTAKE
 * key, then every claim of that death in ascending id — each under its closure keys (`appeal:` → `r9:` → trustee) and then its row. The whole
 * death, ⛔ this claim alone: a finding reaches every claim of the death (DL16), and an approval on any of them holds that claim's row.
 * ⚠ A key taken after a row would invert the closure core's order, so the caller must hold ⛔ claim row when it calls this.
 *
 * @returns `null` when the claim is ⛔ in this Pariwar; else the locked rows and the one asked for.
 */
export async function lockClaimsOfDeath(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<{ readonly claim: ClaimRow; readonly all: readonly ClaimRow[] } | null> {
  const db = bindScopedDb(client);
  const [pre] = await db
    .select({ claimCaseId: claims.claimCaseId, deceasedMemberId: claims.deceasedMemberId })
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId)))
    .limit(1);
  if (!pre) return null;
  await client.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(pariwarId, pre.deceasedMemberId).toString()]);
  // Under the intake key ⛔ new claim of the death can be minted, so this list is complete.
  const ids = await db
    .select({ claimCaseId: claims.claimCaseId })
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.deceasedMemberId, pre.deceasedMemberId)))
    .orderBy(claims.claimCaseId);
  const all: ClaimRow[] = [];
  for (const { claimCaseId: id } of ids) {
    await takeClaimClosureKeys(client, pariwarId, id);
    const [row] = await db
      .select()
      .from(claims)
      .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, id)))
      .for('update');
    if (row) all.push(row);
  }
  const claim = all.find((r) => r.claimCaseId === pre.claimCaseId);
  return claim ? { claim, all } : null;
}

export interface StepBackActor {
  readonly actorId: string;
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
}

/** Supersede the live votes of a claim's OPEN panel session — ⛔ the session. A no-op without one. ⛔ The caller holds the claim's `r9:` key. */
async function supersedeOpenR9Votes(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<void> {
  const session = await readLiveR9VotingSession(db, pariwarId, claimCaseId);
  if (!session || session.finalizedAt !== null) return;
  await db
    .update(claimR9Votes)
    .set({ supersededAt: sql`now()` })
    .where(and(eq(claimR9Votes.pariwarId, pariwarId), eq(claimR9Votes.sessionId, session.sessionId), isNull(claimR9Votes.supersededAt)));
}

/** End whatever approved the claim (the module header). A no-op on a claim that has ⛔ passed the final vote. */
async function undoFinalApproval(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, by: StepBackActor): Promise<void> {
  const superseded = await db
    .update(claimStateTrusteeDecisions)
    .set({ supersededAt: sql`now()` })
    .where(
      and(
        eq(claimStateTrusteeDecisions.pariwarId, pariwarId),
        eq(claimStateTrusteeDecisions.claimCaseId, claimCaseId),
        inArray(claimStateTrusteeDecisions.phase, ['frozen_vote', 'r9_outcome']),
        isNull(claimStateTrusteeDecisions.supersededAt),
      ),
    )
    .returning({ phase: claimStateTrusteeDecisions.phase });
  const session = await readLiveR9VotingSession(db, pariwarId, claimCaseId);
  if (session) await supersedeR9VotingSession(db, claimCaseId, session.sessionId);

  const [routing] = await db
    .select({ decisionId: claimStateTrusteeDecisions.decisionId })
    .from(claimStateTrusteeDecisions)
    .where(
      and(
        eq(claimStateTrusteeDecisions.pariwarId, pariwarId),
        eq(claimStateTrusteeDecisions.claimCaseId, claimCaseId),
        eq(claimStateTrusteeDecisions.phase, 'routing'),
        isNull(claimStateTrusteeDecisions.supersededAt),
      ),
    )
    .limit(1);
  if (routing || !superseded.some((r) => r.phase === 'r9_outcome')) return;
  await db.insert(claimStateTrusteeDecisions).values({
    claimCaseId,
    pariwarId,
    phase: 'routing',
    outcome: 'routed_to_r9',
    reasonCode: 'r9_special_case',
    rationaleCiphertext: null,
    actorId: by.actorId,
    actorDisplay: by.actorDisplay,
  });
}

export interface StepClaimBackInput extends StepBackActor {
  readonly pariwarId: PariwarId;
  readonly row: ClaimRow;
  readonly eventType: ClaimStepsBackEventType;
  readonly trigger: string;
  /** The event's own ids (⛔ PII). */
  readonly ids: Readonly<Record<string, string>>;
  readonly auditId?: string;
}

/**
 * Append ONE of the three events to ONE locked claim. In `state_trustee_approved` it moves the claim to `verifier_approved`, with everything
 * that approved it superseded; from every other state it is an identity annotation. ⛔ It decides nothing about the finding itself.
 */
export async function stepClaimBackAfterFinalVote(
  client: pg.PoolClient,
  input: StepClaimBackInput,
): Promise<{ readonly eventVersion: number; readonly state: string; readonly movedBack: boolean }> {
  const { row } = input;
  const movedBack = row.currentState === CLAIM_STEPS_BACK_FROM;
  if (movedBack) await undoFinalApproval(bindScopedDb(client), input.pariwarId, row.claimCaseId, input);
  const projected = await projectClaimState(client, {
    claimCaseId: row.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: row.deceasedMemberId as MemberId,
    intakeChannels: row.intakeChannels,
    claimantActorId: row.claimantActorId,
    eventType: input.eventType,
    payload: {
      from_state: row.currentState,
      to_state: movedBack ? CLAIM_STEPS_BACK_TO : row.currentState,
      trigger: input.trigger,
      actor: input.actor,
      ...input.ids,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });
  return { eventVersion: projected.eventVersion, state: projected.state, movedBack };
}

export interface AppendStepBackInput extends Omit<StepClaimBackInput, 'row'> {
  /** The claim the act was recorded on — its stream ALWAYS carries the event. */
  readonly claim: ClaimRow;
  /** Every claim of the death, locked in {@link lockClaimsOfDeath}'s order. */
  readonly all: readonly ClaimRow[];
}

/**
 * ⭐ DL16 (2) — one act, EVERY claim of the death it moves: the event goes on the claim it was recorded on (whatever its state) and on each
 * other claim that has passed the final vote. The rest need ⛔ event: their declaration is read by death.
 */
export async function appendStepBackToDeath(
  client: pg.PoolClient,
  input: AppendStepBackInput,
): Promise<{ readonly eventVersion: number; readonly movedBackClaimIds: readonly ClaimId[] }> {
  const { claim, all, ...rest } = input;
  let eventVersion = 0;
  const movedBackClaimIds: ClaimId[] = [];
  for (const row of all) {
    const own = row.claimCaseId === claim.claimCaseId;
    // ⭐ EVERY claim of the death, whatever its state: a panel's open session holds votes cast before this act.
    if (row.currentState !== CLAIM_STEPS_BACK_FROM) await supersedeOpenR9Votes(bindScopedDb(client), rest.pariwarId, row.claimCaseId);
    if (!own && row.currentState !== CLAIM_STEPS_BACK_FROM) continue;
    const stepped = await stepClaimBackAfterFinalVote(client, { ...rest, row });
    if (own) eventVersion = stepped.eventVersion;
    if (stepped.movedBack) movedBackClaimIds.push(row.claimCaseId);
  }
  return { eventVersion, movedBackClaimIds };
}
