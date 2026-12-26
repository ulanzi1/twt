// Verifier-adjudication persistence writers — Story 6.11 (Task 4, domain side). Transport-free.
//
// The two-authority WRITE (AC0): every adjudication writes BOTH the `claim.verifier_*` LIFECYCLE event
// (via projectClaimState — the sole claims.current_state writer, the LIFECYCLE authority) AND the
// `claim_verifier_decisions` DECISION-METADATA row (reason-code, rationale ciphertext, actor_display
// snapshot — the DECISION-METADATA authority), in ONE scope-tx so they can never diverge. Neither is a
// projection of the other. Claim STATE is ALWAYS derived from event replay, NEVER from the decision row.
//
// CONCURRENCY (AC9): every verb first takes a transaction-scoped advisory lock on (pariwarId,
// claimCaseId) (the intake precedent) so concurrent decisions on one claim serialize; the write-path
// state guard then makes a second verdict find the claim no longer in `verifier_review` (natural
// idempotency); the events_log `(stream_id, event_version)` unique index + the decision table's
// partial-unique `(claim_case_id) WHERE superseded_at IS NULL` are the structural backstops.
//
// PII: the rationale is ALREADY ENCRYPTED by the CALLER (the route encrypts before the writer — the
// 6.7/6.8 posture); the writer takes ciphertext (or null). The `actorDisplay` is ALREADY RESOLVED by the
// caller server-side (R5) — a non-empty snapshot; the writer never resolves it and never falls back.
//
// The write-path guards live here (the reducer stays TOTAL — never encode a business precondition in
// it; the ground-inspection/nominee-bank lesson). NOT surfaced at the top-level barrel (claim namespace
// only); the route maps these typed errors to stable 4xx codes.

import { createHash } from 'node:crypto';

import { and, eq, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, PariwarId, VerifierDecisionId } from '../ids/index.js';
import { claimAppeals } from '../schema/claim_appeals.js';
import { claims } from '../schema/claims.js';
import {
  type ClaimVerifierDecisionRow,
  claimVerifierDecisions,
} from '../schema/claim_verifier_decisions.js';
import { assertActorMayApprove } from './approver-own-visit.js';
import { type ClaimEventActor } from './events.js';
import { lockActiveApprovalWarningReason } from './approval-warning-reasons.js';
import {
  type ApprovalWarningKind,
  assertApprovalReasonCoversWarnings,
  insertClaimWarningApprovalRecord,
  readClaimApprovalWarnings,
} from './approval-warnings.js';
import { assertClaimContactRecorded } from './claim-contact-check.js';
import {
  LapseReasonAfterAppealError,
  LapseReasonRequiredError,
  SuspicionReasonLockedError,
  WarningReasonUngroundedError,
} from './errors.js';
import { intakeAdvisoryLockKey } from './icp-lock.js';
import { POST_DEATH_NOMINEE_CHANGE_REASON_CODE } from './suspicion-refusal.js';
import {
  DIED_WITHIN_JOINING_WAIT_REASON_CODE,
  FEE_PAID_AFTER_DEATH_REASON_CODE,
  LAPSED_BEFORE_DEATH_REASON_CODE,
  assertFeePaidAfterDeathShown,
  assertGeneralReasonHidesNoLapse,
  assertLapsedBeforeDeathShown,
  assertWithinJoiningWaitShown,
  membershipCheckApprovalState,
} from './membership-check-approval.js';
import { assertMembershipCheckedBeforeGeneralRefusal } from './lapse-exception-read.js';
import { assertClaimApprovable } from './nominee-name-check.js';
import { projectClaimState } from './project.js';
import {
  isReasonCodeValidForOutcome,
  type VerifierDecisionOutcome,
  type VerifierReasonCode,
} from './verifier-decision.js';

// ── State windows (the write-path allowlists) ─────────────────────────────────

/** The pre-verdict states escalation is valid from (D-D, AC3) — an escalate NEVER auto-enters review. */
export const VERIFIER_ESCALATABLE_STATES = ['verification_in_progress', 'verifier_review'] as const;

/** The post-verdict, pre-freeze window a decision may be REVISED in (D-E, AC5). */
export const VERIFIER_DECISION_REVISABLE_STATES = ['verifier_approved', 'denied'] as const;

// ── Typed write-path guards (the route maps each to a stable 4xx) ─────────────

/** Thrown by approve/deny when the claim is not (and cannot enter) `verifier_review` (D-C, AC2). */
export class ClaimNotInVerifierReviewError extends Error {
  public readonly name = 'ClaimNotInVerifierReviewError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly currentState: string,
  ) {
    super(
      `[verifier-decision] claim ${claimCaseId} is '${currentState}' — cannot approve/deny (not in verifier_review)`,
    );
  }
}

/** Thrown by escalate when the claim is outside `{verification_in_progress, verifier_review}` (D-D, AC3). */
export class ClaimNotEscalatableError extends Error {
  public readonly name = 'ClaimNotEscalatableError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly currentState: string,
  ) {
    super(
      `[verifier-decision] claim ${claimCaseId} is '${currentState}' — not escalatable (must be pre-verdict)`,
    );
  }
}

/** Why a revision was rejected — drives the route's clear error message (AC5). Story 6.23a (NW7) adds two:
 *  `warning_approval_final` — an approval on a claim that shows a warning, or that carries ANY District Admin
 *  warning record (`-279` A8), is FINAL in its words (a written note is ⛔ never replaced — NW18);
 *  `warnings_not_current` — the live determination is absent or out of date, so whether a warning shows is ⛔ not
 *  known (fail closed — `-279` A3): re-record the determination against the accepted certificate first. */
export type DecisionNotRevisableReason =
  | 'out_of_window'
  | 'no_live_decision'
  | 'cross_outcome'
  | 'warning_approval_final'
  | 'warnings_not_current';

/** Thrown by revise when the claim is out of the post-verdict pre-freeze window, has no live decision,
 *  or the requested outcome differs from the live decision's (cross-outcome reversal is Story 6.16). */
export class ClaimDecisionNotRevisableError extends Error {
  public readonly name = 'ClaimDecisionNotRevisableError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly reason: DecisionNotRevisableReason,
    public readonly detail: string,
  ) {
    super(`[verifier-decision] claim ${claimCaseId} decision not revisable (${reason}): ${detail}`);
  }
}

/** Thrown when the reason-code is incompatible with the outcome (AC8 — domain defense-in-depth behind
 *  the contract superRefine). A mismatched combination must never persist even if the contract is bypassed. */
export class ReasonCodeOutcomeMismatchError extends Error {
  public readonly name = 'ReasonCodeOutcomeMismatchError';
  public constructor(
    public readonly outcome: string,
    public readonly reasonCode: string,
  ) {
    super(`[verifier-decision] reason code '${reasonCode}' is not valid for outcome '${outcome}'`);
  }
}

/**
 * Story 6.20 (AC4, D14, `-239`) — the `post_death_nominee_change` refusal is permitted ONLY *"where a
 * version marked `discarded` exists"*: the claim's LIVE nominee determination must carry at least one
 * `discarded` item. ⛔ Outcome compatibility alone never grounds it — the refusal feeds AC13's
 * ground-inspection inheritance, so an ungrounded one would carry an inspection to a refile on a suspicion
 * nobody recorded (code review 2026-09-24). → 409.
 */
export class PostDeathRefusalUngroundedError extends Error {
  public readonly name = 'PostDeathRefusalUngroundedError';
  public constructor(public readonly claimCaseId: string) {
    super(`[verifier-decision] claim ${claimCaseId}: a post-death nominee-change refusal needs a live determination with a discarded version`);
  }
}

/** The `-239` ground check (AC4) — read under the caller's claim row lock. */
async function assertPostDeathRefusalGrounded(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<void> {
  const result = await db.execute<{ grounded: number }>(sql`
    SELECT 1 AS grounded
      FROM nominee_determinations d
      JOIN nominee_determination_items i
        ON i.determination_id = d.determination_id
       AND i.pariwar_id = d.pariwar_id
       AND i.mark = 'discarded'
     WHERE d.pariwar_id = ${pariwarId}
       AND d.claim_case_id = ${claimCaseId}
       AND d.superseded_at IS NULL
     LIMIT 1
  `);
  if ((result.rows ?? []).length === 0) throw new PostDeathRefusalUngroundedError(claimCaseId);
}

/** Thrown when a concurrent revision already superseded the target decision (0-row conditional UPDATE)
 *  — the loser aborts (409); the partial-unique index is the second backstop (AC5/AC9). */
export class DecisionRevisionConflictError extends Error {
  public readonly name = 'DecisionRevisionConflictError';
  public constructor(public readonly claimCaseId: string) {
    super(`[verifier-decision] claim ${claimCaseId} revision lost a concurrent race — decision already superseded`);
  }
}

/** Thrown when no claim row exists for the id the writer targets (tenant-scoped miss). */
export class VerifierDecisionClaimNotFoundError extends Error {
  public readonly name = 'VerifierDecisionClaimNotFoundError';
  public constructor(public readonly claimCaseId: string) {
    super(`[verifier-decision] no claim found for id ${claimCaseId} in scope`);
  }
}

/** Thrown by approve/deny/escalate when the claim already carries a LIVE (non-superseded) decision row
 *  — escalating twice, or adjudicating a claim that was already escalated. Escalate is terminal-for-write
 *  (D-D keeps it a standalone identity annotation, not something a later approve/deny supersedes); the
 *  claim state alone does not guard this because escalate never changes it. Only `reviseDecision` may
 *  supersede a live row. Route maps this to 409. */
export class ClaimDecisionConflictError extends Error {
  public readonly name = 'ClaimDecisionConflictError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly existingOutcome: string,
  ) {
    super(
      `[verifier-decision] claim ${claimCaseId} already has a live decision (outcome '${existingOutcome}') — cannot record another without revising`,
    );
  }
}

/** True iff `err` (or its wrapped cause) is a Postgres unique-violation (23505) — the defense-in-depth
 *  backstop behind the app-level live-decision check above (same race class as `receipt-write.ts` /
 *  `niyamavali/write.ts`). */
function isUniqueViolation(err: unknown): boolean {
  const direct = (err as { code?: string }).code;
  const cause = (err as { cause?: { code?: string } }).cause?.code;
  return direct === '23505' || cause === '23505';
}

// ── Advisory lock + claim row lock helpers ────────────────────────────────────

/**
 * The transaction-scoped advisory-lock key for one claim's adjudication (AC9). Postgres advisory locks
 * take a bigint — derive a stable one from the (pariwarId, claimCaseId) pair via a truncated SHA-256
 * (the `intakeAdvisoryLockKey` precedent; a distinct namespace prefix keeps it from colliding with the
 * intake lock, which keys on deceasedMemberId).
 */
export function verifierDecisionAdvisoryLockKey(pariwarId: string, claimCaseId: string): bigint {
  const hex = createHash('sha256').update(`verifier_decision:${pariwarId}:${claimCaseId}`).digest('hex');
  // 15 hex chars (60 bits) → always positive, safely inside Postgres' signed bigint advisory-lock arg.
  return BigInt(`0x${hex.slice(0, 15)}`);
}

/** Acquire the tx-scoped advisory lock for a claim's adjudication (released on COMMIT/ROLLBACK).
 *  Exported for Story 6.23a's late-warning reason (NW14), which takes the SAME lock order — ⛔ never copy it. */
export async function acquireDecisionLock(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<void> {
  await client.query('SELECT pg_advisory_xact_lock($1)', [
    verifierDecisionAdvisoryLockKey(pariwarId, claimCaseId).toString(),
  ]);
}

/** Lock the claim row (`SELECT … FOR UPDATE`) to serialize concurrent edits + read its state.
 *  Exported for Story 6.23a's NW14 (the SAME lock order). */
export async function lockClaim(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId) {
  const rows = await db
    .select()
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId)))
    .for('update');
  return rows[0];
}

// ── Inputs / results ──────────────────────────────────────────────────────────

interface DecisionWriteBase {
  claimCaseId: ClaimId;
  pariwarId: PariwarId;
  reasonCode: VerifierReasonCode;
  /** ALREADY-ENCRYPTED Tier-1 rationale ciphertext (the route encrypts before the writer); null when
   *  no rationale was given (the writer/contract enforce required-on-other/deny, not the column). */
  rationaleCiphertext: string | null;
  /** The acting verifier's actor id (audit; non-PII query/join key). */
  actorId: string;
  /** The decision-time SNAPSHOT of the actor's display name (R5/AC7) — ALREADY RESOLVED, non-empty. */
  actorDisplay: string;
  /** Who caused the event (`operator` for the admin adjudication path). */
  actor: ClaimEventActor;
  auditId?: string;
}

export interface AdjudicateClaimInput extends DecisionWriteBase {
  /** `approved` or `denied` (escalate has its own writer). */
  outcome: 'approved' | 'denied';
  /**
   * Story 6.23a (NW5) — the WARNING REASON, in its OWN field beside the real `reasonCode` (invariant 11): a code from
   * the Pariwar's ACTIVE list. Required on an approval while a warning shows (with a rationale); refused when ⛔ no
   * warning shows, and on a denial (⛔ a denial is never gated — invariant 4).
   */
  warningReasonCode?: string | null;
}

export interface EscalateClaimInput extends DecisionWriteBase {
  outcome?: 'escalated';
}

export interface ReviseDecisionInput extends DecisionWriteBase {
  /** The SAME outcome as the live decision (cross-outcome reversal is Story 6.16). */
  outcome: VerifierDecisionOutcome;
  /** Optional client assertion of which decision it believes it is revising (must match the live row). */
  supersedesDecisionId?: VerifierDecisionId;
}

export interface VerifierDecisionResult {
  decision: ClaimVerifierDecisionRow;
  eventVersion: number;
  /** The claim's lifecycle state AFTER the decision (verdict advances it; escalate/revise leave it). */
  claimState: string;
  /** Story 6.23a (NW12) — the warning kinds an APPROVAL covered (empty otherwise; for the audit line). */
  approvalWarningKinds?: readonly ApprovalWarningKind[];
}

// ── Shared decision-row insert ────────────────────────────────────────────────

/** The claim's LIVE (non-superseded) decision row, if any (partial-unique guarantees ≤1). Scope-safe
 *  (RLS + explicit predicate) — shared by the pre-write conflict check, `reviseDecision` and Story 6.23a's NW14. */
export async function getLiveDecision(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<ClaimVerifierDecisionRow | undefined> {
  const rows = await db
    .select()
    .from(claimVerifierDecisions)
    .where(
      and(
        eq(claimVerifierDecisions.pariwarId, pariwarId),
        eq(claimVerifierDecisions.claimCaseId, claimCaseId),
        isNull(claimVerifierDecisions.supersededAt),
      ),
    );
  return rows[0];
}

async function insertDecisionRow(
  db: Db,
  input: DecisionWriteBase & {
    outcome: VerifierDecisionOutcome;
    supersedesDecisionId?: VerifierDecisionId | null;
  },
): Promise<ClaimVerifierDecisionRow> {
  const rows = await db
    .insert(claimVerifierDecisions)
    .values({
      claimCaseId: input.claimCaseId,
      pariwarId: input.pariwarId,
      outcome: input.outcome,
      reasonCode: input.reasonCode,
      rationaleCiphertext: input.rationaleCiphertext,
      actorId: input.actorId,
      actorDisplay: input.actorDisplay,
      ...(input.supersedesDecisionId != null ? { supersedesDecisionId: input.supersedesDecisionId } : {}),
    })
    .returning();
  return rows[0]!;
}

// ── Approve / Deny (the verdict path, D-C) ────────────────────────────────────

/**
 * Record a verifier APPROVE or DENY decision (AC2). In one scope-tx (the caller owns BEGIN +
 * setPariwarScope): advisory-lock the claim, row-lock + read its state, re-check reason↔outcome compat
 * (AC8 defense-in-depth), auto-emit `claim.verifier_reviewing` when the claim is still
 * `verification_in_progress` (D-C — enter review in the write path, not a separate step), assert it is
 * now `verifier_review` (else `ClaimNotInVerifierReviewError`), emit the verdict event
 * (`claim.verifier_approved`/`denied`, auditShape only), and insert the decision row — the two
 * authorities in ONE tx (AC0). Takes a raw `pg.PoolClient` (projectClaimState needs `SET LOCAL`).
 */
export async function adjudicateClaim(
  client: pg.PoolClient,
  input: AdjudicateClaimInput,
): Promise<VerifierDecisionResult> {
  if (!isReasonCodeValidForOutcome(input.outcome, input.reasonCode)) {
    throw new ReasonCodeOutcomeMismatchError(input.outcome, input.reasonCode);
  }
  // Story 6.23a (NW5) — a warning reason belongs to an APPROVAL only (the contract's 400 is the real enforcement).
  const warningReasonCode = input.warningReasonCode ?? null;
  if (input.outcome !== 'approved' && warningReasonCode !== null) {
    throw new WarningReasonUngroundedError(input.claimCaseId);
  }
  await acquireDecisionLock(client, input.pariwarId, input.claimCaseId);
  const db = bindScopedDb(client);

  const claimRow = await lockClaim(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw new VerifierDecisionClaimNotFoundError(input.claimCaseId);

  // A live decision already exists (e.g. the claim was escalated) — state alone doesn't guard this
  // because escalate never changes claim state. Fail fast, before any write (only revise may supersede).
  const existingLive = await getLiveDecision(db, input.pariwarId, input.claimCaseId);
  if (existingLive) {
    throw new ClaimDecisionConflictError(input.claimCaseId, existingLive.outcome);
  }
  // `-239` grounding — AFTER the live-decision guard (code review 2026-09-24b): a claim that cannot take a
  // decision at all must hear THAT, ⛔ not "record the determination first", which would not unblock it.
  if (input.reasonCode === 'post_death_nominee_change') {
    await assertPostDeathRefusalGrounded(db, input.pariwarId, input.claimCaseId);
  }
  // ⭐ Story 6.39 (DL9 (a), N6) — `fee_paid_after_death` is accepted ONLY while the live, current membership check says
  // so. A guard on the REASON, ⛔ on the denial (N5): the same denial with another reason is never gated. Placed with
  // the `-239` grounding, after the live-decision guard, for the same reason.
  if (input.reasonCode === FEE_PAID_AFTER_DEATH_REASON_CODE) {
    await assertFeePaidAfterDeathShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  }
  // ⭐ Story 6.39b (DL8) — the twin: `died_within_joining_wait` only while the gate answers `within_joining_wait`.
  if (input.reasonCode === DIED_WITHIN_JOINING_WAIT_REASON_CODE) {
    await assertWithinJoiningWaitShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  }
  // ⭐ Story 6.39c (DL6) — the third: `lapsed_before_death` only while the gate answers it, and a GENERAL reason never in its place.
  if (input.reasonCode === LAPSED_BEFORE_DEATH_REASON_CODE) {
    await assertLapsedBeforeDeathShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  }
  await assertGeneralReasonHidesNoLapse(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId, input);
  await assertMembershipCheckedBeforeGeneralRefusal(db, input.pariwarId, claimRow, input);

  // (a) Enter review in the write path when still gathering signals (D-C) — approve/deny ONLY.
  if (claimRow.currentState === 'verification_in_progress') {
    await projectClaimState(client, {
      claimCaseId: input.claimCaseId,
      pariwarId: input.pariwarId,
      deceasedMemberId: claimRow.deceasedMemberId,
      intakeChannels: claimRow.intakeChannels,
      claimantActorId: claimRow.claimantActorId,
      eventType: 'claim.verifier_reviewing',
      payload: {
        from_state: 'verification_in_progress',
        to_state: 'verifier_review',
        trigger: 'verifier_console_enter_review',
        actor: input.actor,
      },
      actorId: input.actorId,
      ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
    });
  } else if (claimRow.currentState !== 'verifier_review') {
    // Any state that is neither the gathering window nor review — reject (the natural idempotency for
    // a re-submitted verdict: after the first approve the claim is `verifier_approved`, not review).
    throw new ClaimNotInVerifierReviewError(input.claimCaseId, claimRow.currentState);
  }

  // (a2) P1 — the nominee NAME CHECK gate (Story 6.18, AC4; `2026-09-19-226` cl.3-cl.5, cl.7).
  //      An APPROVAL requires the claim's two live bank accounts AND a current, passing check.
  //      ⛔ A DENIAL IS NEVER GATED, and that asymmetry is the ruling: cl.6 sends a non-clerical
  //      mismatch BACK for correction and cl.7 makes a claim without accounts WAIT — neither is
  //      ever a ground to refuse a death claim. Gating the deny path would quietly turn a missing
  //      account into an obstacle to the one outcome that should always remain available.
  //      Inside the tx, after the claim lock — a check read before the lock could be invalidated by
  //      a concurrent helpline correction.
  //      ⭐ Story 6.21a (D7) — through the OUTER helper, which first requires a CURRENT, ACCEPTED death
  //      certificate (a rejected one makes the claim WAIT, ⛔ never a denial — `-236` BB).
  if (input.outcome === 'approved') {
    // ⭐ Story 6.27b BD4 (`-327` decision 2) — FIRST, before the gate and any warnings read: an approver whose OWN ground visit on the claim is pending is refused, unconditionally (⛔ kind on the refusal).
    await assertActorMayApprove(db, input.pariwarId, input.claimCaseId, input.actorId);
    // 6.23b EA2 — the wait is VACUOUS here (⛔ no live approval exists while the District Admin approves).
    await assertClaimApprovable(
      db,
      input.pariwarId,
      input.claimCaseId,
      claimRow.deceasedMemberId,
      // ⭐ Story 6.24a RF5 — the District Admin's approval is ⛔ never held by the suspicion appeal (FQ5).
      { approvingActorIds: [input.actorId], step: 'district_admin' },
    );
    // ⭐ Story 6.19a (D14) — then the claim's CONTACT RECORD: an address for each nominee in force at the death,
    // the claimant's details when the claimant is none of them, and a live agreement to be contacted. AFTER
    // the gate above (every existing refusal keeps its code when several are missing), approve-only, and
    // ⛔ never a denial — the claim WAITS, and the helpline can complete the record in this state (W3).
    await assertClaimContactRecorded(db, input.pariwarId, input.claimCaseId);
  }

  // (a3) ⭐ Story 6.23a (NW6; `-262` FQ2, `-264` FQ12) — THE ONE RULE: approving while ANY nominee-change warning shows
  //      needs a warning reason from the Pariwar's ACTIVE list and a note. AFTER the gate and the contact check (every
  //      earlier refusal keeps its code and order — 6.19a D14), so the determination is CURRENT here and the warnings
  //      are exact (Trap 2). The chosen reason row is locked `FOR SHARE` (Trap 16). ⛔ A denial is never gated.
  let warningKinds: readonly ApprovalWarningKind[] = [];
  let warningKeys: readonly string[] = [];
  let warningReason: Awaited<ReturnType<typeof lockActiveApprovalWarningReason>> = null;
  if (input.outcome === 'approved') {
    const warnings = await readClaimApprovalWarnings(db, input.pariwarId, input.claimCaseId);
    warningKinds = warnings.kinds;
    warningKeys = warnings.keys;
    const resolved =
      warnings.kinds.length > 0 && warningReasonCode !== null
        ? await lockActiveApprovalWarningReason(db, input.pariwarId, warningReasonCode)
        : null;
    warningReason = assertApprovalReasonCoversWarnings({
      claimCaseId: input.claimCaseId,
      kinds: warnings.kinds,
      warningReasonCode,
      resolvedReason: resolved,
      note: input.rationaleCiphertext,
    });
  }

  // (b) Emit the verdict event (auditShape only — reason/rationale live in the decision row, D-G).
  const verdictEvent = input.outcome === 'approved' ? 'claim.verifier_approved' : 'claim.verifier_denied';
  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: verdictEvent,
    payload: {
      from_state: 'verifier_review',
      to_state: input.outcome === 'approved' ? 'verifier_approved' : 'denied',
      trigger: input.outcome === 'approved' ? 'verifier_console_approve' : 'verifier_console_deny',
      actor: input.actor,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  // (c) Insert the DECISION-METADATA row in the SAME tx (AC0 — two authorities, never diverge). The
  // pre-check above handles the normal case; catching 23505 here is the defense-in-depth backstop.
  let decision: ClaimVerifierDecisionRow;
  try {
    decision = await insertDecisionRow(db, { ...input, outcome: input.outcome });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ClaimDecisionConflictError(input.claimCaseId, 'unknown');
    }
    throw err;
  }
  // (d) ⭐ Story 6.23a (NW13; fact 4) — an approval over a warning SNAPSHOTS what it covered: the chosen reason and
  //     EXACTLY the current keys, in the SAME transaction (its FK is the decision row just written). ⛔ No row when ⛔ no
  //     warning shows. Its note is the decision's rationale.
  if (warningReason !== null) {
    await insertClaimWarningApprovalRecord(db, {
      pariwarId: input.pariwarId,
      claimCaseId: input.claimCaseId,
      deceasedMemberId: claimRow.deceasedMemberId,
      step: 'district_admin_approval',
      verifierDecisionId: decision.decisionId,
      reason: warningReason,
      keys: warningKeys,
      noteCiphertext: null,
      actorId: input.actorId,
      actorDisplay: input.actorDisplay,
    });
  }
  return {
    decision,
    eventVersion: projected.eventVersion,
    claimState: projected.state,
    approvalWarningKinds: warningKinds,
  };
}

// ── Escalate (its own annotation + guard, D-D) ────────────────────────────────

/**
 * Record a verifier ESCALATION to the State Trustee (AC3). Its OWN state-window guard
 * (`{verification_in_progress, verifier_review}`) — it does NOT auto-emit `verifier_reviewing`
 * (escalating is not "entering review"; contrast approve/deny). Emits the `claim.verifier_escalated`
 * identity annotation + inserts a decision row with outcome `escalated` (excluded from resolved
 * precedents, AC6). No lifecycle-state change, no queue mutation (6.12/6.13 own the State queue).
 */
export async function escalateClaim(
  client: pg.PoolClient,
  input: EscalateClaimInput,
): Promise<VerifierDecisionResult> {
  if (!isReasonCodeValidForOutcome('escalated', input.reasonCode)) {
    throw new ReasonCodeOutcomeMismatchError('escalated', input.reasonCode);
  }
  await acquireDecisionLock(client, input.pariwarId, input.claimCaseId);
  const db = bindScopedDb(client);

  const claimRow = await lockClaim(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw new VerifierDecisionClaimNotFoundError(input.claimCaseId);

  if (!(VERIFIER_ESCALATABLE_STATES as readonly string[]).includes(claimRow.currentState)) {
    throw new ClaimNotEscalatableError(input.claimCaseId, claimRow.currentState);
  }

  // A live decision already exists (e.g. a prior escalate, or approve/deny — state alone doesn't guard
  // this since escalate never changes claim state). Fail fast, before any write.
  const existingLive = await getLiveDecision(db, input.pariwarId, input.claimCaseId);
  if (existingLive) {
    throw new ClaimDecisionConflictError(input.claimCaseId, existingLive.outcome);
  }

  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.verifier_escalated',
    payload: {
      // Identity — no state change (the reducer has no `escalated` state).
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'verifier_console_escalate',
      actor: input.actor,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  // The pre-check above handles the normal case; catching 23505 here is the defense-in-depth backstop.
  let decision: ClaimVerifierDecisionRow;
  try {
    decision = await insertDecisionRow(db, { ...input, outcome: 'escalated' });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ClaimDecisionConflictError(input.claimCaseId, 'unknown');
    }
    throw err;
  }
  return { decision, eventVersion: projected.eventVersion, claimState: projected.state };
}

// ── Revise (same-outcome correction + atomic supersession, D-E) ───────────────

/**
 * REVISE a prior SAME-outcome decision's reason-code/rationale (AC5). Guards the post-verdict pre-freeze
 * window (`{verifier_approved, denied}`), resolves the claim's LIVE decision (partial-unique — at most
 * one), requires the requested outcome to equal the live decision's (cross-outcome reversal is Story
 * 6.16), then ATOMICALLY supersedes it: a conditional `UPDATE … SET superseded_at = now() WHERE
 * decision_id = $target AND superseded_at IS NULL RETURNING` (0 rows ⇒ a concurrent revise already won ⇒
 * `DecisionRevisionConflictError` 409), inserts the new row (`supersedes_decision_id = $target`; the
 * partial-unique index is the backstop), and emits the `claim.verifier_decision_revised` identity
 * annotation (NOT a verdict re-emit — claim state is unchanged). The route adds requireStepUp.
 */
export async function reviseDecision(
  client: pg.PoolClient,
  input: ReviseDecisionInput,
): Promise<VerifierDecisionResult> {
  if (!isReasonCodeValidForOutcome(input.outcome, input.reasonCode)) {
    throw new ReasonCodeOutcomeMismatchError(input.outcome, input.reasonCode);
  }
  const db = bindScopedDb(client);
  // ⭐ Story 6.24a RF13 (v1.4 — the lock): a revision OFF `-239` must serialise with a new claim being MINTED for the same
  // death (the mint runs under the death's intake lock and never reads a `denied` claim). ⇒ read the claim's immutable
  // `deceased_member_id` UNLOCKED, take the INTAKE lock FIRST, THEN the decision lock and the row — the intake-then-row
  // order `convergeIntakeAttempt` already uses (the `refile-guard.ts` read-then-key precedent). A missing claim takes ⛔
  // no key (the not-found check below answers).
  const [deathOf] = await db
    .select({ deceasedMemberId: claims.deceasedMemberId })
    .from(claims)
    .where(and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, input.claimCaseId)))
    .limit(1);
  if (deathOf) {
    await client.query('SELECT pg_advisory_xact_lock($1)', [
      intakeAdvisoryLockKey(input.pariwarId, deathOf.deceasedMemberId).toString(),
    ]);
  }
  await acquireDecisionLock(client, input.pariwarId, input.claimCaseId);

  const claimRow = await lockClaim(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw new VerifierDecisionClaimNotFoundError(input.claimCaseId);

  if (!(VERIFIER_DECISION_REVISABLE_STATES as readonly string[]).includes(claimRow.currentState)) {
    throw new ClaimDecisionNotRevisableError(
      input.claimCaseId,
      'out_of_window',
      `claim is '${claimRow.currentState}', not in {verifier_approved, denied}`,
    );
  }

  // The LIVE decision for this claim (partial-unique guarantees ≤1).
  const live = await getLiveDecision(db, input.pariwarId, input.claimCaseId);
  if (!live) {
    throw new ClaimDecisionNotRevisableError(
      input.claimCaseId,
      'no_live_decision',
      'no live decision exists to revise',
    );
  }
  // Same-outcome only — cross-outcome reversal (e.g. denied → approved) stays Story 6.16 (appeal).
  if (live.outcome !== input.outcome) {
    throw new ClaimDecisionNotRevisableError(
      input.claimCaseId,
      'cross_outcome',
      `revision must keep the same outcome '${live.outcome}' — cross-outcome reversal is Story 6.16 (appeal)`,
    );
  }
  // Optional client optimistic assertion: the decision it thinks it is revising must be the live one.
  if (input.supersedesDecisionId != null && input.supersedesDecisionId !== live.decisionId) {
    throw new DecisionRevisionConflictError(input.claimCaseId);
  }
  // ⭐ Story 6.24a RF13 (`2026-10-07-293` item 2 A — the reason lock): a live `-239` reason can ⛔ not be moved OFF while ANY
  // other claim of the same death — RF5's own scope, a claim that PREDATES the refusal included — is in any state but
  // `closed` (`approved` / `state_trustee_approved` / `settled` and `denied` included): else S would stop standing, R's
  // final approval would proceed, and S — now an ordinary refusal with ⛔ no time limit — could be appealed, reversed and
  // approved too: one death paid twice. A note-only revision that KEEPS `-239` is ⛔ not refused. AFTER the window / live
  // / same-outcome guards (a revision that cannot happen is refused for its real reason).
  if (live.reasonCode === POST_DEATH_NOMINEE_CHANGE_REASON_CODE && input.reasonCode !== POST_DEATH_NOMINEE_CHANGE_REASON_CODE) {
    const [held] = await db
      .select({ claimCaseId: claims.claimCaseId })
      .from(claims)
      .where(
        and(
          eq(claims.pariwarId, input.pariwarId),
          eq(claims.deceasedMemberId, claimRow.deceasedMemberId),
          sql`${claims.claimCaseId} <> ${input.claimCaseId}`,
          sql`${claims.currentState} <> 'closed'`,
        ),
      )
      .orderBy(claims.claimCaseId)
      .limit(1);
    if (held) throw new SuspicionReasonLockedError(input.claimCaseId, held.claimCaseId);
  }
  // `-239` grounding — AFTER the window / live-decision / same-outcome guards (code review 2026-09-24b), so a
  // revision that cannot happen is refused for its real reason.
  if (input.reasonCode === 'post_death_nominee_change') {
    await assertPostDeathRefusalGrounded(db, input.pariwarId, input.claimCaseId);
  }
  // ⭐ Story 6.39 (DL9 (a)) — a revise ONTO (or keeping) `fee_paid_after_death` needs the live membership check to say
  // so, exactly as the first decision does (a same-outcome revise can switch reason codes).
  if (input.reasonCode === FEE_PAID_AFTER_DEATH_REASON_CODE) {
    await assertFeePaidAfterDeathShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  }
  // ⭐ Story 6.39b (DL8) — likewise for `died_within_joining_wait`.
  if (input.reasonCode === DIED_WITHIN_JOINING_WAIT_REASON_CODE) {
    await assertWithinJoiningWaitShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  }
  // ⭐ Story 6.39c (DL6) — ONTO `lapsed_before_death`: not once the claim has an appeal (S18 — it was made against another reason, and only a trustee may judge
  // this one); otherwise only while the gate answers it. OFF it: not while the gate still answers it (S14), whatever the new reason — the family's
  // appeal would leave the trustee. Keeping the reason (a note-only revise) is neither. A general reason is refused as on the first decision.
  if (input.reasonCode === LAPSED_BEFORE_DEATH_REASON_CODE) {
    if (live.reasonCode !== LAPSED_BEFORE_DEATH_REASON_CODE) {
      const [appeal] = await db
        .select({ appealId: claimAppeals.appealId })
        .from(claimAppeals)
        .where(and(eq(claimAppeals.pariwarId, input.pariwarId), eq(claimAppeals.claimCaseId, input.claimCaseId)))
        .limit(1);
      if (appeal) throw new LapseReasonAfterAppealError(input.claimCaseId);
    }
    await assertLapsedBeforeDeathShown(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
  } else if (live.reasonCode === LAPSED_BEFORE_DEATH_REASON_CODE) {
    const gate = await membershipCheckApprovalState(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId);
    if (!gate.passed && gate.reason === 'lapsed_before_death') throw new LapseReasonRequiredError(input.claimCaseId);
  }
  await assertGeneralReasonHidesNoLapse(db, input.pariwarId, input.claimCaseId, claimRow.deceasedMemberId, input);
  // ⭐ Story 6.23a (NW7; NW18) — an APPROVAL on a warned claim is FINAL in its words: a revise would re-record an
  //    approval over a warning with ⛔ no reason channel, or replace a written note. AFTER the window / live /
  //    same-outcome guards (a revise that cannot happen is refused for its real reason). Something new about a warned
  //    claim is ADDED (NW14's late reason), ⛔ never written over. ⛔ A denied decision's revise is unchanged.
  if (input.outcome === 'approved') {
    // ⭐ Story 6.27b BD4 (`-327` decision 2) — FIRST, before the gate and any warnings read: an approver whose OWN ground visit on the claim is pending is refused, unconditionally (⛔ kind on the refusal). A denial's revise is ⛔ touched.
    await assertActorMayApprove(db, input.pariwarId, input.claimCaseId, input.actorId);
    const warnings = await readClaimApprovalWarnings(db, input.pariwarId, input.claimCaseId);
    if (warnings.coverage.records.length > 0 || warnings.kinds.length > 0) {
      throw new ClaimDecisionNotRevisableError(
        input.claimCaseId,
        'warning_approval_final',
        'an approval on a claim that shows (or showed) a nominee-change warning is final in its words',
      );
    }
    if (warnings.postDeath === 'awaiting_determination') {
      throw new ClaimDecisionNotRevisableError(
        input.claimCaseId,
        'warnings_not_current',
        'the nominee determination is not current — re-record it against the accepted death certificate first',
      );
    }
  }

  // Atomic supersession — 0 rows ⇒ a concurrent revise already superseded the target ⇒ conflict (409).
  const superseded = await db
    .update(claimVerifierDecisions)
    .set({ supersededAt: sql`now()` })
    .where(
      and(
        eq(claimVerifierDecisions.decisionId, live.decisionId),
        isNull(claimVerifierDecisions.supersededAt),
      ),
    )
    .returning({ decisionId: claimVerifierDecisions.decisionId });
  if (superseded.length === 0) {
    throw new DecisionRevisionConflictError(input.claimCaseId);
  }

  // Insert the new live row linked to its predecessor (the partial-unique index is the second backstop).
  // A revise submitted with NO rationale means "this correction doesn't touch it" — carry the prior
  // rationale forward rather than silently nulling it out (a reason-code-only correction must not erase
  // a previously recorded rationale).
  const decision = await insertDecisionRow(db, {
    ...input,
    outcome: input.outcome,
    rationaleCiphertext: input.rationaleCiphertext ?? live.rationaleCiphertext,
    supersedesDecisionId: live.decisionId,
  });

  // The dedicated identity annotation — NOT a re-emit of the verdict; claim state is unchanged (D-E).
  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.verifier_decision_revised',
    payload: {
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'verifier_console_revise_decision',
      actor: input.actor,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  return { decision, eventVersion: projected.eventVersion, claimState: projected.state };
}
