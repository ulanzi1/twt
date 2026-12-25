// The RE-FILE GUARD after a closure for no response — Story 6.19c (Task 5; AC15; the shared spec's D19, T9;
// `2026-09-27-254`: a claim closed for silence may be filed again ONLY through a person — the District Admin or the
// helpline CONFIRMS, with a note; `2026-10-01-273` §9 — the member's routing bit).
//
// ⭐ KEYED ON THE CLOSURE (invariant 8, T9) — ⛔ never on `claim.denied_no_appeal`: a stage-3 uphold emits that too, and
// its family re-files freely. The guard applies when the death's MOST RECENT TERMINAL claim (`settled` / `denied`, by
// filing time) carries a `closed` closures row and ⛔ no UNCONSUMED confirmation exists for it.
// ⭐ BOTH mint paths call it (T9): `tryConverge`'s "no candidate" branch and `overrideIntakeAttempt` — each under the
// intake advisory lock it already holds, and the mint CONSUMES the confirmation in the same transaction.
// ⭐ Story 6.24a (`-261` D4 B, `-262` FQ5, `2026-10-07-292` RF2 / RF4) — what it did here: a suspicion refusal's new claim
// is kept apart at the convergence CANDIDATE (so it mints through this guard, which it passes — the guard keys on a
// closures row, ⛔ not a suspicion refusal) and waits at final approval; FQ5's *"appeal allowed → the new claim is closed"*
// is the `closed` STATE (`claim.closed`) and ⛔ never a closures row — this guard's key is unchanged. ⚠ The EFFECT, stated:
// `closed` is in `CLAIM_TERMINAL_STATES`, so `mostRecentTerminalClaim` / `hasLiveClaim` see it; a closed claim has ⛔ no
// closures row ⇒ when it is the death's most recent terminal claim, this arm lets the death re-file freely.
//
// ⭐ THE SECOND ARM — Story 6.22f (`2026-11-21-478` Q8 (c) B; DL6 A, rules H1–H8): a member FOUND ALIVE AND INNOCENT on an earlier claim.
// EVERY new claim for them is held until a DISTRICT ADMIN lets ONE through (⛔ the helpline — N7):
//   · H1 — the key is F, the claim of the LATEST committed `found_innocent` STEP (`acted_at`, then `step_id`), whatever F's own state.
//     Read under the intake key the mint holds; the finding's writer takes the same key FIRST, so a racing finding is seen or ⛔ there.
//     A guilty finding holds ⛔ (the member's account stays locked by its own rule).
//   · H5 — both arms can hold one death. On ONE claim a single found-arm release satisfies both; the no-response arm accepts an open row
//     of EITHER arm on its claim. On two claims both are needed, and the refusal names the found one FIRST.
//   · N6 — a held filing writes ⛔ and locks ⛔ (the refusal is before the mint), so the filer cannot lock the released member again.
// ⛔ This file spells a finding KIND (the source fence) — it keys on the STEP table.
// Transport-free: ⛔ no HTTP, ⛔ no audit, ⛔ no decryption.

import { and, desc, eq, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimFraudInvestigationStepId, ClaimId, MemberId, PariwarId } from '../ids/index.js';
import {
  type ClaimRefileConfirmationRow,
  type RefileConfirmationVia,
  claimCorrectionClosures,
  claimRefileConfirmations,
} from '../schema/claim_correction_closure.js';
import { claimFraudInvestigationSteps } from '../schema/claim_fraud_investigation_steps.js';
import { claims } from '../schema/claims.js';
import { intakeAdvisoryLockKey } from './icp-lock.js';
import { CLAIM_TERMINAL_STATES } from './read.js';

/** Which arm holds the filing. ⚠ STAFF-ONLY on the wire (N9): the member route answers a neutral value. */
export type RefileHoldReason = 'no_response' | 'member_found_alive';

/** 409 `claim.refile_requires_confirmation` — mapped (⛔ never a 500) at the member, helpline and override handlers. */
export class RefileRequiresConfirmationError extends Error {
  public readonly name = 'RefileRequiresConfirmationError';
  public constructor(
    public readonly deceasedMemberId: string,
    /** The claim to record against: the claim closed for no response, or F. */
    public readonly closedClaimCaseId: string,
    public readonly reason: RefileHoldReason,
  ) {
    super(
      reason === 'no_response'
        ? `[refile-guard] the death of ${deceasedMemberId} was closed for no response — a re-file needs a recorded confirmation`
        : `[refile-guard] ${deceasedMemberId} was found alive on an earlier claim — a new claim needs a District Admin's release`,
    );
  }
}

/** A confirmation write is refused — the route maps `409 refile_confirmation.<code>` (`not_found` → 404). */
export type RefileConfirmationRefusal = 'not_found' | 'not_closed' | 'not_most_recent' | 'already_confirmed' | 'district_admin_only';

export class RefileConfirmationRefusedError extends Error {
  public readonly name = 'RefileConfirmationRefusedError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly refusal: RefileConfirmationRefusal,
  ) {
    super(`[refile-guard] claim ${claimCaseId}: ${refusal}`);
  }
}

/** The death's MOST RECENT terminal claim (by filing time), or `null`. */
async function mostRecentTerminalClaim(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<{ readonly claimCaseId: ClaimId } | null> {
  const [row] = await db
    .select({ claimCaseId: claims.claimCaseId })
    .from(claims)
    .where(
      and(
        eq(claims.pariwarId, pariwarId),
        eq(claims.deceasedMemberId, deceasedMemberId),
        inArray(claims.currentState, [...CLAIM_TERMINAL_STATES]),
      ),
    )
    .orderBy(desc(claims.createdAt), desc(claims.claimCaseId))
    .limit(1);
  return row ? { claimCaseId: row.claimCaseId as ClaimId } : null;
}

/** Does the death have a LIVE (non-terminal) claim? */
async function hasLiveClaim(db: Db, pariwarId: PariwarId, deceasedMemberId: MemberId): Promise<boolean> {
  const rows = await db
    .select({ id: claims.claimCaseId })
    .from(claims)
    .where(
      and(
        eq(claims.pariwarId, pariwarId),
        eq(claims.deceasedMemberId, deceasedMemberId),
        notInArray(claims.currentState, [...CLAIM_TERMINAL_STATES]),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** The claim's `closed` closures row id, or `null`. */
async function closedClosureIdOf(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<string | null> {
  const [row] = await db
    .select({ id: claimCorrectionClosures.closureId })
    .from(claimCorrectionClosures)
    .where(
      and(
        eq(claimCorrectionClosures.pariwarId, pariwarId),
        eq(claimCorrectionClosures.claimCaseId, claimCaseId),
        eq(claimCorrectionClosures.state, 'closed'),
      ),
    )
    .limit(1);
  return row?.id ?? null;
}

/** H1 — F: the member's LATEST committed `found_innocent` step in this Pariwar, or `null`. */
async function latestFoundInnocentStep(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<{ readonly claimCaseId: ClaimId; readonly stepId: ClaimFraudInvestigationStepId } | null> {
  const [row] = await db
    .select({ claimCaseId: claimFraudInvestigationSteps.claimCaseId, stepId: claimFraudInvestigationSteps.stepId })
    .from(claimFraudInvestigationSteps)
    .where(
      and(
        eq(claimFraudInvestigationSteps.pariwarId, pariwarId),
        eq(claimFraudInvestigationSteps.deceasedMemberId, memberId),
        eq(claimFraudInvestigationSteps.step, 'found_innocent'),
      ),
    )
    .orderBy(desc(claimFraudInvestigationSteps.actedAt), desc(claimFraudInvestigationSteps.stepId))
    .limit(1);
  return row ?? null;
}

/** Does this claim carry a `found_innocent` step (whether or not it is F)? */
async function hasFoundInnocentStep(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<boolean> {
  const rows = await db
    .select({ id: claimFraudInvestigationSteps.stepId })
    .from(claimFraudInvestigationSteps)
    .where(
      and(
        eq(claimFraudInvestigationSteps.pariwarId, pariwarId),
        eq(claimFraudInvestigationSteps.claimCaseId, claimCaseId),
        eq(claimFraudInvestigationSteps.step, 'found_innocent'),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** The UNCONSUMED confirmations of a claim — at most one per arm (0251's two partial UNIQUEs). */
async function openConfirmationsOf(db: Db, pariwarId: PariwarId, closedClaimCaseId: ClaimId): Promise<ClaimRefileConfirmationRow[]> {
  return db
    .select()
    .from(claimRefileConfirmations)
    .where(
      and(
        eq(claimRefileConfirmations.pariwarId, pariwarId),
        eq(claimRefileConfirmations.closedClaimCaseId, closedClaimCaseId),
        isNull(claimRefileConfirmations.consumedAt),
      ),
    )
    .limit(2);
}

/** ⭐ Story 6.22f (H1, H6) — the hold on new claims for a member found alive and innocent. */
export interface RefileFoundAliveHold {
  /** F — the claim a District Admin releases against. */
  readonly foundClaimCaseId: ClaimId;
  readonly foundStepId: ClaimFraudInvestigationStepId;
  /** The open release on F that lets ONE claim through, else `null`. */
  readonly confirmationId: string | null;
}

/** The member's found-alive hold, or `null` — ⛔ `found_innocent` step on any claim of theirs in this Pariwar. */
export async function readFoundAliveHold(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<RefileFoundAliveHold | null> {
  const found = await latestFoundInnocentStep(db, pariwarId, memberId);
  if (found === null) return null;
  const release = (await openConfirmationsOf(db, pariwarId, found.claimCaseId)).find((c) => c.foundStepId !== null);
  return { foundClaimCaseId: found.claimCaseId, foundStepId: found.stepId, confirmationId: release?.confirmationId ?? null };
}

export interface RefileGuardState {
  /** The death's most recent terminal claim was CLOSED for no response. */
  readonly guarded: boolean;
  readonly closedClaimCaseId: ClaimId | null;
  /** The unconsumed confirmation that lets ONE mint through, else `null`. */
  readonly confirmationId: string | null;
}

/**
 * ⭐ D19's guard (the NO-RESPONSE arm ONLY), read-only: is the death guarded, and is a confirmation waiting? H5 — an open row of EITHER
 * arm on the closed claim is one: a District Admin's found-alive release satisfies `-254` too.
 */
export async function readRefileGuard(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<RefileGuardState> {
  const terminal = await mostRecentTerminalClaim(db, pariwarId, deceasedMemberId);
  if (terminal === null) return { guarded: false, closedClaimCaseId: null, confirmationId: null };
  if ((await closedClosureIdOf(db, pariwarId, terminal.claimCaseId)) === null) {
    return { guarded: false, closedClaimCaseId: null, confirmationId: null };
  }
  const [confirmation] = await openConfirmationsOf(db, pariwarId, terminal.claimCaseId);
  return { guarded: true, closedClaimCaseId: terminal.claimCaseId, confirmationId: confirmation?.confirmationId ?? null };
}

/**
 * ⭐ `-273` §9 — the member's ROUTING BIT, exactly D19's guard: the death has ⛔ no live claim, its most recent terminal
 * claim was closed for no response, and ⛔ no unconsumed confirmation exists. ⛔ Never shown — it routes the claim-entry
 * gate to the calm "please call the helpline" state; once a confirmation is recorded (or consumed by a live new
 * claim) it is false, so the old pointer ⛔ never traps the family.
 * ⚠ It answers for the NO-RESPONSE arm ONLY (6.22f G14): its screen states that reason. A found-alive hold reaches the family through
 * the filing's own 409.
 */
export async function readRefileRequiresConfirmation(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<boolean> {
  if (await hasLiveClaim(db, pariwarId, deceasedMemberId)) return false;
  const guard = await readRefileGuard(db, pariwarId, deceasedMemberId);
  return guard.guarded && guard.confirmationId === null;
}

/**
 * ⭐ THE MINT GUARD — call it INSIDE a mint path, under its intake advisory lock, BEFORE minting and AFTER the claim door. A death held
 * by EITHER arm with ⛔ open confirmation ⇒ `RefileRequiresConfirmationError` (the found-alive arm FIRST — H5); else returns the
 * confirmations this mint must CONSUME, all of them (`[]` — held by ⛔ arm). ⭐ Every open row on a claim that satisfied an arm is
 * consumed with it: one release lets ONE claim through (H1).
 */
export async function assertRefileAllowed(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<readonly string[]> {
  const satisfied = new Set<ClaimId>();
  const hold = await readFoundAliveHold(db, pariwarId, deceasedMemberId);
  if (hold !== null) {
    if (hold.confirmationId === null) {
      throw new RefileRequiresConfirmationError(deceasedMemberId, hold.foundClaimCaseId, 'member_found_alive');
    }
    satisfied.add(hold.foundClaimCaseId);
  }
  const guard = await readRefileGuard(db, pariwarId, deceasedMemberId);
  if (guard.guarded) {
    if (guard.confirmationId === null) {
      throw new RefileRequiresConfirmationError(deceasedMemberId, guard.closedClaimCaseId!, 'no_response');
    }
    satisfied.add(guard.closedClaimCaseId!);
  }
  const toConsume: string[] = [];
  for (const claimCaseId of satisfied) {
    toConsume.push(...(await openConfirmationsOf(db, pariwarId, claimCaseId)).map((c) => c.confirmationId));
  }
  return toConsume;
}

/** CONSUME the confirmations by the claim the mint just created — in the mint's own transaction. */
export async function consumeRefileConfirmations(
  db: Db,
  pariwarId: PariwarId,
  confirmationIds: readonly string[],
  newClaimCaseId: ClaimId,
): Promise<void> {
  if (confirmationIds.length === 0) return;
  const rows = await db
    .update(claimRefileConfirmations)
    .set({ consumedByClaimCaseId: newClaimCaseId, consumedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(claimRefileConfirmations.pariwarId, pariwarId),
        inArray(claimRefileConfirmations.confirmationId, [...confirmationIds]),
        isNull(claimRefileConfirmations.consumedAt),
      ),
    )
    .returning({ id: claimRefileConfirmations.confirmationId });
  // ⛔ Two mints of one death are serialised by the intake lock, so a lost race here is a defect, ⛔ a 409.
  if (rows.length !== confirmationIds.length) {
    throw new Error(`[refile-guard] ${String(confirmationIds.length - rows.length)} of confirmations ${confirmationIds.join(', ')} already consumed`);
  }
}

/**
 * ⭐ RECORD A RE-FILE CONFIRMATION (key (6), `-254`) — a person's confirmation, with a REQUIRED note, that the death of
 * a claim closed for no response may be filed again. Under the death's intake advisory lock (the mints'): the claim
 * must exist here (`not_found`), carry a `closed` closures row (`not_closed`), be the death's MOST RECENT terminal claim
 * (`not_most_recent`), and ⛔ no unconsumed confirmation may already wait (`already_confirmed` — the partial UNIQUE is the
 * backstop). ⭐ A LIVE claim of the death does ⛔ not refuse it: the override path mints a separate claim exactly while
 * one is live (a pending cross-channel attempt needs one), and it is guarded too (T9) — refusing a confirmation then
 * would block that path for good. A confirmation is a person's recorded decision whenever it is made (`-254`).
 *
 * ⭐ Story 6.22f (H4) — WHICH ARM it records is decided HERE, ⛔ by the request, in this order: the claim IS F ⇒ the found-alive release
 * (`via: 'helpline'` ⇒ `district_admin_only`; an open helpline confirmation on it does ⛔ stand in the way — H5); else it was closed for no
 * response ⇒ the arm above, EVEN IF it also carries an older found step (refusing it would lock the family out for good); else it carries
 * an older found step ⇒ `not_most_recent`; else `not_closed`.
 */
export async function recordRefileConfirmation(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly closedClaimCaseId: ClaimId;
    readonly via: RefileConfirmationVia;
    readonly actorId: string;
    readonly actorDisplay: string;
    /** Tier-1 ciphertext of the REQUIRED note. */
    readonly noteCiphertext: string;
  },
): Promise<ClaimRefileConfirmationRow> {
  const db = bindScopedDb(client);
  const [claim] = await db
    .select({ claimCaseId: claims.claimCaseId, deceasedMemberId: claims.deceasedMemberId })
    .from(claims)
    .where(and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, input.closedClaimCaseId)))
    .limit(1);
  if (!claim) throw new RefileConfirmationRefusedError(input.closedClaimCaseId, 'not_found');
  const deceasedMemberId = claim.deceasedMemberId as MemberId;
  await client.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(input.pariwarId, deceasedMemberId).toString()]);
  const refuse = (refusal: RefileConfirmationRefusal): never => {
    throw new RefileConfirmationRefusedError(input.closedClaimCaseId, refusal);
  };
  const hold = await readFoundAliveHold(db, input.pariwarId, deceasedMemberId);
  let key: { readonly foundStepId: ClaimFraudInvestigationStepId } | { readonly closureId: string };
  if (hold !== null && hold.foundClaimCaseId === claim.claimCaseId) {
    if (input.via !== 'district_admin') refuse('district_admin_only');
    if (hold.confirmationId !== null) refuse('already_confirmed');
    key = { foundStepId: hold.foundStepId };
  } else {
    const closureId = await closedClosureIdOf(db, input.pariwarId, input.closedClaimCaseId);
    if (closureId === null) {
      return refuse((await hasFoundInnocentStep(db, input.pariwarId, input.closedClaimCaseId)) ? 'not_most_recent' : 'not_closed');
    }
    const terminal = await mostRecentTerminalClaim(db, input.pariwarId, deceasedMemberId);
    if (terminal?.claimCaseId !== claim.claimCaseId) refuse('not_most_recent');
    if ((await openConfirmationsOf(db, input.pariwarId, input.closedClaimCaseId)).length > 0) refuse('already_confirmed');
    key = { closureId };
  }
  const [row] = await db
    .insert(claimRefileConfirmations)
    .values({
      pariwarId: input.pariwarId,
      deceasedMemberId,
      closedClaimCaseId: claim.claimCaseId as ClaimId,
      ...key,
      via: input.via,
      confirmedByActor: input.actorId,
      confirmedByDisplay: input.actorDisplay,
      noteCiphertext: input.noteCiphertext,
    })
    .returning();
  return row!;
}
