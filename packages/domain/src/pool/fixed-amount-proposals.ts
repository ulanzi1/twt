// Two trustees decide the contribution amount — Story 7.21 (Trustee-ratified `2026-12-27-673`; `2026-12-29-707` DL1–DL7; migration 0269).
//
// "One person enters it, a different person approves it. Until then the old amount stays." (Q1 A) "Two trustees. ... A Pariwar Admin or
// Super Admin can do neither." (Q2 A)
//
//   · enterFixedAmountProposal    — stores what a trustee wants. It sets ⛔ nothing.
//   · approveFixedAmountProposal  — a DIFFERENT trustee approves it, and the amount is written in the same transaction.
//   · withdrawFixedAmountProposal — any trustee of the Pariwar, while it still waits.
//
// ⭐ WHO MAY ACT is a `trustee_panel` grant AT that Pariwar, ⛔ never a permission key: a Super Admin holds every key. 0269's triggers check
// the same for the app role, so a grant removed in between is refused there.
//
// ⭐ "STILL WAITING" HAS ONE DEFINITION, `fixedAmountProposalStatus`. A change that is too old or was overtaken keeps an OPEN row until the
// next one is entered, so "neither approved nor closed" alone is wrong everywhere.
//
// Every write takes the lock the three acts take (`hashtext(pariwarId)`), then reads the DATABASE's clock ONCE (⛔ a JS clock), and runs in
// the CALLER's transaction.
//
// ⛔ Import nothing from `disaster-window/`: the `disaster-mode-invariant` gate forbids it, and forbids that namespace in the API module too.
// That is why "may this reader act" is answered here (`readFixedAmountStanding`).

import { and, desc, eq, inArray, isNull, lte, ne, gt, or, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { FixedAmountProposalId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { pariwarPassport } from '../schema/pariwar_passport.js';
import type { PoolFixedAmountEmergencyAttestationRow } from '../schema/pool_fixed_amount_emergency_attestations.js';
import {
  type FixedAmountProposalKind,
  type PoolFixedAmountProposalRow,
  poolFixedAmountProposals,
} from '../schema/pool_fixed_amount_proposals.js';
import { type PoolFixedAmountScheduleRow, poolFixedAmountSchedule } from '../schema/pool_fixed_amount_schedule.js';
import {
  PoolFixedAmountAlreadyWaitingError,
  PoolFixedAmountFirstTrusteeLeftError,
  PoolFixedAmountNotTrusteeError,
  PoolFixedAmountProposalExpiredError,
  PoolFixedAmountProposalNotFoundError,
  PoolFixedAmountProposalOvertakenError,
  PoolFixedAmountProposalSettledError,
  PoolFixedAmountReasonRequiredError,
  PoolFixedAmountSamePersonError,
  PoolFixedAmountVersionConflictError,
  PoolFixedAmountWrongApprovalError,
  isFixedAmountUniqueViolation,
} from './errors.js';
import {
  applyEmergencyOverride,
  assertPositiveAmount,
  earliestStandardStart,
  listAmountsPlannedFrom,
  lockAndAssertExpectedVersion,
  readClockAfterLock,
  resolveEffectiveFixedAmountRow,
  scheduleStandardChange,
  setFirstFixedAmount,
} from './fixed-amount.js';

/** How long a change can be approved: LESS than this after it was entered (`-673` item 3). The CHECK in 0269 says the same. */
export const FIXED_AMOUNT_PROPOSAL_TTL_MS = 168 * 60 * 60 * 1000;
/** The longest reason (0269's CHECK; the contract's `POOL_FIXED_AMOUNT_REASON_MAX_CHARS`). */
export const FIXED_AMOUNT_REASON_MAX_CHARS = 1000;

/** The instant from which a change can no longer be approved. */
export function fixedAmountProposalExpiresAt(p: Pick<PoolFixedAmountProposalRow, 'enteredAt'>): Date {
  return new Date(p.enteredAt.getTime() + FIXED_AMOUNT_PROPOSAL_TTL_MS);
}

/** `waiting` is the ONE state in which a change can be approved or withdrawn. `expired` and `overtaken` are read, not only stored. */
export type FixedAmountProposalStatus = 'waiting' | 'approved' | 'withdrawn' | 'expired' | 'overtaken';

/**
 * ⭐ The one definition of "still waiting". PURE. `inForceVersion` is the version in force at `at` (`null` when nothing is): a change planned
 * earlier can start BY ITSELF while this one waits, and then no new version is written, so the newest version says nothing about it.
 */
export function fixedAmountProposalStatus(p: PoolFixedAmountProposalRow, inForceVersion: number | null, at: Date): FixedAmountProposalStatus {
  if (p.approvedAt !== null) return 'approved';
  if (p.closeReason !== null) return p.closeReason;
  if (at.getTime() >= fixedAmountProposalExpiresAt(p).getTime()) return 'expired';
  return p.inForceVersion === inForceVersion ? 'waiting' : 'overtaken';
}

/** How the start of a change is decided. `at_approval`: at once. `on_date`: the date asked for. `notice`: 90 days after the approval. */
export type FixedAmountStartRule = 'at_approval' | 'on_date' | 'notice';

/** PURE — when the change would start if it were approved at `at` (DL1 A): the later of the date asked for and the earliest allowed. */
export function fixedAmountStart(
  p: Pick<PoolFixedAmountProposalRow, 'kind' | 'requestedFrom'>,
  at: Date,
): { readonly startsAt: Date; readonly rule: FixedAmountStartRule } {
  const earliest = p.kind === 'standard' ? earliestStandardStart(at) : at;
  if (p.requestedFrom !== null && p.requestedFrom.getTime() > earliest.getTime()) return { startsAt: p.requestedFrom, rule: 'on_date' };
  return { startsAt: earliest, rule: p.kind === 'standard' ? 'notice' : 'at_approval' };
}

const isTrustee = (db: Db, actorId: string, pariwarId: PariwarId): Promise<boolean> => holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel');

async function requireTrustee(db: Db, actorId: string, pariwarId: PariwarId): Promise<void> {
  if (!(await isTrustee(db, actorId, pariwarId))) throw new PoolFixedAmountNotTrusteeError(actorId);
}

/** The lock of the three acts: every write of a Pariwar's amount, and every entry, approval and withdrawal, one after the other. */
async function lockPariwarAmount(db: Db, pariwarId: PariwarId): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pariwarId}))`);
}

const openRow = () => and(isNull(poolFixedAmountProposals.approvedAt), isNull(poolFixedAmountProposals.closedAt));

// ── ENTER ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface EnterFixedAmountProposalInput {
  readonly pariwarId: PariwarId;
  readonly kind: FixedAmountProposalKind;
  /** The NEWEST version the page showed, `null` for none (`2026-12-26-668`). REQUIRED. */
  readonly expectedVersion: number | null;
  readonly fixedAmount: number;
  /** The date asked for, or `null` for "as soon as allowed". ⛔ Never set for a first amount. */
  readonly requestedFrom: Date | null;
  /** Policy / operational ONLY, never about a member. */
  readonly reason: string;
  readonly actorId: string;
  /** The R5 snapshot of `users.display_name`. */
  readonly actorDisplay: string;
}

/**
 * Store the change a trustee wants. Nothing is set: no schedule row, and members and drives see what they saw before.
 *
 * An open change that no longer waits (too old, or overtaken) is closed here, naming nobody: that is what frees the Pariwar's one place.
 *
 * @throws PoolFixedAmountNotTrusteeError · PoolFixedAmountAlreadyWaitingError · PoolFixedAmountInvalidError · PoolFixedAmountReasonRequiredError
 * @throws PoolFixedAmountVersionConflictError for a page that is out of date, incl. a first amount with one in force, or a change with none.
 */
export async function enterFixedAmountProposal(db: Db, input: EnterFixedAmountProposalInput): Promise<PoolFixedAmountProposalRow> {
  assertPositiveAmount(input.fixedAmount);
  const reason = input.reason.trim();
  if (reason.length === 0 || reason.length > FIXED_AMOUNT_REASON_MAX_CHARS) throw new PoolFixedAmountReasonRequiredError();
  await requireTrustee(db, input.actorId, input.pariwarId);

  await lockPariwarAmount(db, input.pariwarId);
  const at = await readClockAfterLock(db);
  const inForceVersion = (await resolveEffectiveFixedAmountRow(db, input.pariwarId, at))?.version ?? null;

  const [open] = await db
    .select()
    .from(poolFixedAmountProposals)
    .where(and(eq(poolFixedAmountProposals.pariwarId, input.pariwarId), openRow()))
    .limit(1)
    .for('update');
  if (open) {
    const status = fixedAmountProposalStatus(open, inForceVersion, at);
    if (status !== 'expired' && status !== 'overtaken') throw new PoolFixedAmountAlreadyWaitingError(input.pariwarId);
    await db
      .update(poolFixedAmountProposals)
      .set({ closedAt: at, closeReason: status })
      .where(eq(poolFixedAmountProposals.proposalId, open.proposalId));
  }

  const baseVersion = await lockAndAssertExpectedVersion(db, input.pariwarId, input.expectedVersion);
  if ((input.kind === 'first') !== (inForceVersion === null)) {
    throw new PoolFixedAmountVersionConflictError(input.pariwarId, input.expectedVersion, baseVersion);
  }

  try {
    const [row] = await db
      .insert(poolFixedAmountProposals)
      .values({
        pariwarId: input.pariwarId,
        kind: input.kind,
        fixedAmount: input.fixedAmount,
        // A date that is already past asks for nothing: "as soon as allowed" (AC 5). ⚠ Stored as it came, year 0 would be an error of Postgres.
        requestedFrom: input.kind === 'first' || input.requestedFrom === null || input.requestedFrom <= at ? null : input.requestedFrom,
        reason,
        baseVersion,
        inForceVersion,
        enteredByActorId: input.actorId,
        enteredByDisplay: input.actorDisplay,
        enteredAt: at,
      })
      .returning();
    if (!row) throw new Error('[fixed-amount-proposals] enter: INSERT returned no row — check session scope');
    return row;
  } catch (err) {
    // The lock makes this unreachable; the index is the last word.
    if (isFixedAmountUniqueViolation(err)) throw new PoolFixedAmountAlreadyWaitingError(input.pariwarId);
    throw err;
  }
}

// ── APPROVE / WITHDRAW ────────────────────────────────────────────────────────────────────────────────────────────────

export interface FixedAmountProposalActInput {
  readonly pariwarId: PariwarId;
  readonly proposalId: FixedAmountProposalId;
  readonly actorId: string;
  /** The R5 snapshot of `users.display_name`. */
  readonly actorDisplay: string;
}

/** The row, locked, and refused in this order: not found · not a trustee · settled. The caller goes on from there. */
async function loadOpenForAct(db: Db, input: FixedAmountProposalActInput): Promise<PoolFixedAmountProposalRow> {
  const [p] = await db
    .select()
    .from(poolFixedAmountProposals)
    .where(and(eq(poolFixedAmountProposals.pariwarId, input.pariwarId), eq(poolFixedAmountProposals.proposalId, input.proposalId)))
    .limit(1)
    .for('update');
  if (!p) throw new PoolFixedAmountProposalNotFoundError(input.proposalId);
  await requireTrustee(db, input.actorId, input.pariwarId);
  if (p.approvedAt !== null || p.closedAt !== null) throw new PoolFixedAmountProposalSettledError(p.proposalId);
  return p;
}

export interface ApproveFixedAmountProposalInput extends FixedAmountProposalActInput {
  /** Whether the caller proved a confirming code (DL4 A). An emergency is approved ONLY with one; the other two kinds have their own act. */
  readonly emergency: boolean;
}

export interface ApproveFixedAmountProposalResult {
  readonly proposal: PoolFixedAmountProposalRow;
  readonly schedule: PoolFixedAmountScheduleRow;
  /** Only for an emergency. */
  readonly attestation: PoolFixedAmountEmergencyAttestationRow | null;
}

/**
 * Approve a waiting change, and set the amount, in the caller's ONE transaction.
 *
 * ⚠ The approval is written BEFORE the amount: 0269's trigger looks for it. ⚠ ONE JS `Date` for `approved_at` and the start: Postgres keeps
 * microseconds and `Date` milliseconds, so two reads can put the start before the approval, and the trigger refuses that.
 */
export async function approveFixedAmountProposal(db: Db, input: ApproveFixedAmountProposalInput): Promise<ApproveFixedAmountProposalResult> {
  await lockPariwarAmount(db, input.pariwarId);
  const at = await readClockAfterLock(db);
  const p = await loadOpenForAct(db, input);
  if (p.enteredByActorId === input.actorId) throw new PoolFixedAmountSamePersonError(p.proposalId);
  if ((p.kind === 'emergency') !== input.emergency) throw new PoolFixedAmountWrongApprovalError(p.proposalId, p.kind);
  const status = fixedAmountProposalStatus(p, (await resolveEffectiveFixedAmountRow(db, input.pariwarId, at))?.version ?? null, at);
  if (status === 'expired') throw new PoolFixedAmountProposalExpiredError(p.proposalId);
  if (!(await isTrustee(db, p.enteredByActorId, input.pariwarId))) throw new PoolFixedAmountFirstTrusteeLeftError(p.proposalId);
  if (status !== 'waiting') throw new PoolFixedAmountProposalOvertakenError(p.proposalId);

  const [proposal] = await db
    .update(poolFixedAmountProposals)
    .set({ approvedByActorId: input.actorId, approvedByDisplay: input.actorDisplay, approvedAt: at })
    .where(eq(poolFixedAmountProposals.proposalId, p.proposalId))
    .returning();
  if (!proposal) throw new Error('[fixed-amount-proposals] approve: UPDATE returned no row');

  const common = { pariwarId: input.pariwarId, proposalId: p.proposalId, expectedVersion: p.baseVersion, fixedAmount: p.fixedAmount };
  const { startsAt } = fixedAmountStart(p, at);
  try {
    if (p.kind === 'first') {
      return { proposal, schedule: await setFirstFixedAmount(db, { ...common, actorId: p.enteredByActorId }), attestation: null };
    }
    if (p.kind === 'standard') {
      const schedule = await scheduleStandardChange(db, { ...common, effectiveFrom: startsAt, actorId: p.enteredByActorId });
      return { proposal, schedule, attestation: null };
    }
    const result = await applyEmergencyOverride(db, {
      ...common,
      effectiveFrom: startsAt,
      documentedReason: p.reason,
      // `-673` item 3: the record names the two people who really acted, entered then approved.
      panel: [
        { actor_id: p.enteredByActorId, actor_display: p.enteredByDisplay },
        { actor_id: input.actorId, actor_display: input.actorDisplay },
      ],
      attestedByActor: p.enteredByActorId,
      attestedDisplay: p.enteredByDisplay,
    });
    return { proposal, ...result };
  } catch (err) {
    // A change planned earlier can start between the check above and the act's own clock read.
    if (err instanceof PoolFixedAmountVersionConflictError) throw new PoolFixedAmountProposalOvertakenError(p.proposalId);
    throw err;
  }
}

/** Withdraw a change that still waits: any trustee of the Pariwar (DL5 A), also after the one who entered it has left. */
export async function withdrawFixedAmountProposal(db: Db, input: FixedAmountProposalActInput): Promise<PoolFixedAmountProposalRow> {
  await lockPariwarAmount(db, input.pariwarId);
  const at = await readClockAfterLock(db);
  const p = await loadOpenForAct(db, input);
  const status = fixedAmountProposalStatus(p, (await resolveEffectiveFixedAmountRow(db, input.pariwarId, at))?.version ?? null, at);
  if (status === 'expired') throw new PoolFixedAmountProposalExpiredError(p.proposalId);
  if (status !== 'waiting') throw new PoolFixedAmountProposalOvertakenError(p.proposalId);
  const [row] = await db
    .update(poolFixedAmountProposals)
    .set({ closedAt: at, closeReason: 'withdrawn', closedByActorId: input.actorId, closedByDisplay: input.actorDisplay })
    .where(eq(poolFixedAmountProposals.proposalId, p.proposalId))
    .returning();
  if (!row) throw new Error('[fixed-amount-proposals] withdraw: UPDATE returned no row');
  return row;
}

// ── READS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Why this reader cannot approve the waiting change. The person who entered it comes first: it is true whatever else is. */
export type FixedAmountApproveBlock = 'entered_by_you' | 'first_trustee_left';

export interface FixedAmountStanding {
  /** The reader is a trustee of this Pariwar: they may enter, approve and withdraw. */
  readonly canAct: boolean;
  readonly waiting: {
    readonly proposal: PoolFixedAmountProposalRow;
    readonly expiresAt: Date;
    /** If it were approved at the instant of this read. */
    readonly start: ReturnType<typeof fixedAmountStart>;
    /** The planned changes that approval would cancel (DL6 A), earliest first. */
    readonly cancels: readonly PoolFixedAmountScheduleRow[];
    readonly approveBlock: FixedAmountApproveBlock | null;
  } | null;
  /** The last change that came to nothing. ⚠ Only when it is the NEWEST one entered: after an approval, or while one waits, it is old news. */
  readonly lastClosed: { readonly proposal: PoolFixedAmountProposalRow; readonly status: 'withdrawn' | 'expired' | 'overtaken' } | null;
}

/** What the amount page shows about changes, and what THIS reader may do, at `at` (one instant with the page's other reads). */
export async function readFixedAmountStanding(db: Db, pariwarId: PariwarId, actorId: string, at: Date): Promise<FixedAmountStanding> {
  const canAct = await isTrustee(db, actorId, pariwarId);
  const [p] = await db
    .select()
    .from(poolFixedAmountProposals)
    .where(eq(poolFixedAmountProposals.pariwarId, pariwarId))
    .orderBy(desc(poolFixedAmountProposals.enteredAt), desc(poolFixedAmountProposals.proposalId))
    .limit(1);
  if (!p) return { canAct, waiting: null, lastClosed: null };

  const status = fixedAmountProposalStatus(p, (await resolveEffectiveFixedAmountRow(db, pariwarId, at))?.version ?? null, at);
  if (status === 'approved') return { canAct, waiting: null, lastClosed: null };
  if (status !== 'waiting') return { canAct, waiting: null, lastClosed: { proposal: p, status } };

  const start = fixedAmountStart(p, at);
  let approveBlock: FixedAmountApproveBlock | null = null;
  if (p.enteredByActorId === actorId) approveBlock = 'entered_by_you';
  else if (!(await isTrustee(db, p.enteredByActorId, pariwarId))) approveBlock = 'first_trustee_left';
  return {
    canAct,
    waiting: {
      proposal: p,
      expiresAt: fixedAmountProposalExpiresAt(p),
      start,
      cancels: await listAmountsPlannedFrom(db, pariwarId, start.startsAt),
      approveBlock,
    },
    lastClosed: null,
  };
}

/** The two names behind each amount that has an approval, by proposal id. A row written before Story 7.21 has none. */
export async function listFixedAmountApprovers(
  db: Db,
  pariwarId: PariwarId,
  proposalIds: readonly FixedAmountProposalId[],
): Promise<Map<FixedAmountProposalId, { readonly enteredBy: string; readonly approvedBy: string }>> {
  if (proposalIds.length === 0) return new Map();
  const rows = await db
    .select({
      proposalId: poolFixedAmountProposals.proposalId,
      enteredBy: poolFixedAmountProposals.enteredByDisplay,
      approvedBy: poolFixedAmountProposals.approvedByDisplay,
    })
    .from(poolFixedAmountProposals)
    .where(and(eq(poolFixedAmountProposals.pariwarId, pariwarId), inArray(poolFixedAmountProposals.proposalId, [...proposalIds])))
    .limit(200); // the schedule page's cap (`listFixedAmountSchedule`)
  return new Map(rows.flatMap((r) => (r.approvedBy === null ? [] : [[r.proposalId, { enteredBy: r.enteredBy, approvedBy: r.approvedBy }] as const])));
}

export interface FixedAmountProposalWaiting {
  readonly pariwarId: PariwarId;
  readonly displayNameEn: string;
  readonly proposalId: FixedAmountProposalId;
  readonly fixedAmount: number;
  readonly expiresAt: Date;
}

/**
 * The changes waiting for THIS person's approval, over many Pariwars, for the line on every console page (AC 15).
 *
 * ⭐ DELIBERATE (checklist family 9): a CROSS-TENANT read on the service connection, where RLS is bypassed. The gate is the CALLER's: it binds
 * `pariwarIds` to the Pariwars where the person holds a `trustee_panel` grant. There is ⛔ no "all": a Super Admin approves nothing.
 * RE-EXAMINE when any caller other than `getMissing` appears, or when that grant stops being what lets a person approve.
 */
export async function listFixedAmountProposalsWaitingFor(
  db: Db,
  pariwarIds: readonly string[],
  actorId: string,
  at: Date,
): Promise<FixedAmountProposalWaiting[]> {
  if (pariwarIds.length === 0) return [];
  const ids = [...pariwarIds] as PariwarId[];
  // The version in force per Pariwar: `resolveEffectiveFixedAmountRow`'s window and order.
  const inForce = db
    .selectDistinctOn([poolFixedAmountSchedule.pariwarId], {
      pariwarId: poolFixedAmountSchedule.pariwarId,
      version: poolFixedAmountSchedule.version,
    })
    .from(poolFixedAmountSchedule)
    .where(
      and(
        inArray(poolFixedAmountSchedule.pariwarId, ids),
        lte(poolFixedAmountSchedule.effectiveFrom, at),
        or(isNull(poolFixedAmountSchedule.effectiveUntil), gt(poolFixedAmountSchedule.effectiveUntil, at)),
      ),
    )
    .orderBy(poolFixedAmountSchedule.pariwarId, desc(poolFixedAmountSchedule.effectiveFrom), desc(poolFixedAmountSchedule.version))
    .as('in_force');
  const rows = await db
    .select({ proposal: poolFixedAmountProposals, displayNameEn: pariwarPassport.displayNameEn, inForceVersion: inForce.version })
    .from(poolFixedAmountProposals)
    .innerJoin(pariwarPassport, eq(pariwarPassport.pariwarId, poolFixedAmountProposals.pariwarId))
    .leftJoin(inForce, eq(inForce.pariwarId, poolFixedAmountProposals.pariwarId))
    .where(and(inArray(poolFixedAmountProposals.pariwarId, ids), openRow(), ne(poolFixedAmountProposals.enteredByActorId, actorId)))
    .orderBy(poolFixedAmountProposals.pariwarId)
    // At most one open row per Pariwar, so this bounds the Pariwars.
    .limit(clampLimit(ids.length, { default: 500, cap: 500 }));
  return rows
    .filter((r) => fixedAmountProposalStatus(r.proposal, r.inForceVersion ?? null, at) === 'waiting')
    .map((r) => ({
      pariwarId: r.proposal.pariwarId,
      displayNameEn: r.displayNameEn,
      proposalId: r.proposal.proposalId,
      fixedAmount: r.proposal.fixedAmount,
      expiresAt: fixedAmountProposalExpiresAt(r.proposal),
    }));
}
