// The Trustee Panel's RECORDED decision — Story 14.1a (migration 0240; PQ4 B, Decision `2026-12-16-595` item 5: "The Panel decides
// and records it"; `-597`; author-commit `-598` DL1 A, DL2 "D-two", DL10 B).
//
// ⭐ DL2 D-two: ANY Trustee Panel account at the Pariwar records a decision and ANY OTHER confirms it; only a CONFIRMED decision is
// LIVE. Each actor holds a `trustee_panel` grant at THAT Pariwar — a `super_admin` grant does not count (BigDev chose the Panel
// recording ALONE, ⛔ a Super Admin fallback). The 0240 guard trigger checks the same for the app role.
// Set by the author with it (BigDev may overrule): a pending decision goes stale after 7 days (the next record closes it,
// naming nobody); ANY trustee of the Pariwar withdraws a pending one; ONE trustee revokes a live one — a revocation stops NEW
// windows resting on it and never holds a family (a window in force is ended by two Pariwar Admin accounts — N2, N4).
//
// Every write runs on the caller's Pariwar SCOPE tx under the Pariwar's window lock (`lockDisasterWindow`), at ONE
// `clock_timestamp()`. The handler runs the same checks first as PRE-CHECKS (a refused act writes ⛔ chain line).
//
// ⛔ Money; ⛔ events (DL9 A — a decision's acts are audit chain lines only).

import { type SQL, and, desc, eq, gte, isNotNull, isNull, lte, not, notExists, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { DisasterDecisionId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import {
  type PariwarDisasterDecisionRow,
  pariwarDisasterDecisions,
  pariwarDisasterWindows,
} from '../schema/pariwar_disaster_windows.js';
import {
  DisasterDecisionDuplicateRefError,
  DisasterDecisionInvalidError,
  DisasterDecisionNotFoundError,
  DisasterDecisionNotPendingError,
  DisasterDecisionNotRevocableError,
  DisasterDecisionNotTrusteeError,
  DisasterDecisionSelfConfirmError,
  DisasterDecisionStaleError,
} from './errors.js';
import { holdsPariwarRole, lockDisasterWindow, readClockNow, requireDisplay } from './lock.js';
import {
  DISASTER_DECISION_PENDING_STALE_MS,
  DISASTER_WINDOW_MAX_LEAD_MS,
  DISASTER_WINDOW_PROPOSAL_STALE_MS,
  validateDisasterDecision,
  validateDisasterDecisionRevokeReason,
} from './validate.js';

/** The decisions list's bounds (forced pagination — G21). Lockstep-tested against the contract's `DISASTER_DECISION_LIST_MAX`. */
export const DISASTER_DECISION_LIST_LIMIT_DEFAULT = 20;
export const DISASTER_DECISION_LIST_LIMIT_CAP = 100;

/**
 * The longest `valid_until` for a decision starting at `validFrom`: 30 days' lead (`DISASTER_WINDOW_MAX_LEAD_MS`, exact hours) THEN
 * 12 calendar months in INDIA time — the order a window is built (`expiresAtSql`), so a 12-month window proposed at `valid_from`
 * with the full lead always fits. The SAME arithmetic as CHECK `pariwar_disaster_decisions_period_ck`.
 */
export function decisionMaxValidUntilSql(validFrom: Date): SQL {
  const leadHours = DISASTER_WINDOW_MAX_LEAD_MS / (60 * 60 * 1000);
  return sql`((((${validFrom}::timestamptz) + make_interval(hours => ${leadHours}::int)) AT TIME ZONE 'Asia/Kolkata') + make_interval(months => 12)) AT TIME ZONE 'Asia/Kolkata'`;
}

async function maxValidUntil(db: Db, validFrom: Date): Promise<Date> {
  const [row] = (await db.execute<{ m: Date | string }>(sql`SELECT ${decisionMaxValidUntilSql(validFrom)} AS m`)).rows;
  if (!row) throw new Error('[disaster-decision] the period bound returned no row');
  return row.m instanceof Date ? row.m : new Date(row.m);
}

/** LIVE at `at`: confirmed, not withdrawn, not revoked, `valid_from ≤ at ≤ valid_until` (the 0240 trigger's own test). */
export function isDecisionLiveAt(d: PariwarDisasterDecisionRow, at: Date): boolean {
  return (
    d.confirmedAt !== null &&
    d.withdrawnAt === null &&
    d.revokedAt === null &&
    d.validFrom.getTime() <= at.getTime() &&
    d.validUntil.getTime() >= at.getTime()
  );
}

function isPendingDecision(d: PariwarDisasterDecisionRow): boolean {
  return d.confirmedAt === null && d.withdrawnAt === null;
}

export async function loadDecision(
  db: Db,
  pariwarId: PariwarId,
  decisionId: string,
  lock: 'update' | 'share' | false,
): Promise<PariwarDisasterDecisionRow> {
  const q = db
    .select()
    .from(pariwarDisasterDecisions)
    .where(and(eq(pariwarDisasterDecisions.pariwarId, pariwarId), eq(pariwarDisasterDecisions.decisionId, decisionId as DisasterDecisionId)));
  const rows = lock === 'update' ? await q.for('update') : lock === 'share' ? await q.for('share') : await q;
  const row = rows[0];
  if (!row) throw new DisasterDecisionNotFoundError(decisionId);
  return row;
}

async function requireTrustee(db: Db, actorId: string, pariwarId: PariwarId): Promise<void> {
  if (!(await holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel'))) throw new DisasterDecisionNotTrusteeError(actorId);
}

// ── RECORD ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface RecordDisasterDecisionInput {
  /** Pre-generated by the audited handler so the intent line can name it. */
  readonly decisionId?: string;
  readonly pariwarId: PariwarId;
  readonly actorId: string;
  /** The R5 snapshot of `users.display_name` — NULL fails closed. */
  readonly actorDisplay: string | null;
  readonly decisionRef: string;
  readonly maxMonthlyClaimCap: number;
  readonly validFrom: Date;
  readonly validUntil: Date;
  readonly summary: string;
}

async function checkRecordable(db: Db, input: RecordDisasterDecisionInput, now: Date): Promise<string> {
  validateDisasterDecision(input, now);
  const display = requireDisplay(input.actorId, input.actorDisplay);
  if (input.validUntil.getTime() > (await maxValidUntil(db, input.validFrom)).getTime()) {
    throw new DisasterDecisionInvalidError('valid_until', 'can be at most 30 days and 12 months after valid from');
  }
  await requireTrustee(db, input.actorId, input.pariwarId);
  const ref = input.decisionRef.trim();
  const [dup] = await db
    .select({ id: pariwarDisasterDecisions.decisionId })
    .from(pariwarDisasterDecisions)
    .where(
      and(
        eq(pariwarDisasterDecisions.pariwarId, input.pariwarId),
        eq(pariwarDisasterDecisions.decisionRef, ref),
        // A withdrawn or stale-closed decision never took effect — its reference is free (the DB's partial unique says the same). A
        // pending decision gone STALE (older than 7 days, not yet closed) is free too: the record below closes it first, so the
        // route's pre-check must not refuse what the act would do.
        isNull(pariwarDisasterDecisions.withdrawnAt),
        not(
          and(
            isNull(pariwarDisasterDecisions.confirmedAt),
            lte(pariwarDisasterDecisions.recordedAt, new Date(now.getTime() - DISASTER_DECISION_PENDING_STALE_MS)),
          ) as SQL,
        ),
      ),
    );
  if (dup) throw new DisasterDecisionDuplicateRefError(ref);
  return display;
}

/** Pre-check for a record: ranges, the period bound, a display name, the trustee grant, a fresh reference. */
export async function assertDecisionRecordable(db: Db, input: RecordDisasterDecisionInput, now: Date): Promise<void> {
  await checkRecordable(db, input, now);
}

/**
 * Record a decision (the FIRST trustee). Under the window lock: closes every STALE pending decision of the Pariwar
 * (`withdraw_reason = 'proposal_stale'`, naming nobody), re-runs the checks, inserts the PENDING row. ⛔ Live until confirmed.
 */
export async function recordDisasterDecision(db: Db, input: RecordDisasterDecisionInput): Promise<PariwarDisasterDecisionRow> {
  await lockDisasterWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  await db
    .update(pariwarDisasterDecisions)
    .set({ withdrawnAt: at, withdrawReason: 'proposal_stale' })
    .where(
      and(
        eq(pariwarDisasterDecisions.pariwarId, input.pariwarId),
        isNull(pariwarDisasterDecisions.confirmedAt),
        isNull(pariwarDisasterDecisions.withdrawnAt),
        lte(pariwarDisasterDecisions.recordedAt, new Date(at.getTime() - DISASTER_DECISION_PENDING_STALE_MS)),
      ),
    );
  const display = await checkRecordable(db, input, at);
  const [row] = await db
    .insert(pariwarDisasterDecisions)
    .values({
      ...(input.decisionId !== undefined ? { decisionId: input.decisionId as DisasterDecisionId } : {}),
      pariwarId: input.pariwarId,
      decisionRef: input.decisionRef.trim(),
      maxMonthlyClaimCap: input.maxMonthlyClaimCap,
      validFrom: input.validFrom,
      validUntil: input.validUntil,
      summary: input.summary.trim(),
      recordedByActorId: input.actorId,
      recordedByDisplay: display,
      recordedAt: at,
    })
    .returning();
  if (!row) throw new Error('[disaster-decision] record: INSERT returning produced no row');
  return row;
}

// ── CONFIRM / WITHDRAW / REVOKE ────────────────────────────────────────────────────────────────────────────────────────

export interface DisasterDecisionActInput {
  readonly pariwarId: PariwarId;
  readonly decisionId: string;
  readonly actorId: string;
  readonly actorDisplay: string | null;
}

async function checkDecisionConfirmable(db: Db, d: PariwarDisasterDecisionRow, input: DisasterDecisionActInput, now: Date): Promise<string> {
  if (!isPendingDecision(d)) throw new DisasterDecisionNotPendingError(d.decisionId);
  if (d.recordedAt.getTime() <= now.getTime() - DISASTER_DECISION_PENDING_STALE_MS) throw new DisasterDecisionStaleError(d.decisionId);
  if (d.recordedByActorId === input.actorId) throw new DisasterDecisionSelfConfirmError(d.decisionId);
  await requireTrustee(db, input.actorId, input.pariwarId);
  return requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for a confirm: pending, ⛔ stale, a DIFFERENT trustee from the recorder, the trustee grant, a display name. */
export async function assertDecisionConfirmable(db: Db, input: DisasterDecisionActInput, now: Date): Promise<void> {
  await checkDecisionConfirmable(db, await loadDecision(db, input.pariwarId, input.decisionId, false), input, now);
}

/** Confirm a pending decision (the SECOND trustee) — from this instant it is LIVE within its period. */
export async function confirmDisasterDecision(db: Db, input: DisasterDecisionActInput): Promise<PariwarDisasterDecisionRow> {
  await lockDisasterWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const d = await loadDecision(db, input.pariwarId, input.decisionId, 'update');
  const display = await checkDecisionConfirmable(db, d, input, at);
  const [row] = await db
    .update(pariwarDisasterDecisions)
    .set({ confirmedByActorId: input.actorId, confirmedByDisplay: display, confirmedAt: at })
    .where(and(eq(pariwarDisasterDecisions.pariwarId, input.pariwarId), eq(pariwarDisasterDecisions.decisionId, d.decisionId)))
    .returning();
  if (!row) throw new Error('[disaster-decision] confirm: UPDATE returned no row');
  return row;
}

async function checkDecisionWithdrawable(db: Db, d: PariwarDisasterDecisionRow, input: DisasterDecisionActInput): Promise<string> {
  if (!isPendingDecision(d)) throw new DisasterDecisionNotPendingError(d.decisionId);
  await requireTrustee(db, input.actorId, input.pariwarId);
  return requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for a withdraw: a PENDING decision (a stale one may still be withdrawn), any trustee of the Pariwar, a display name. */
export async function assertDecisionWithdrawable(db: Db, input: DisasterDecisionActInput): Promise<void> {
  await checkDecisionWithdrawable(db, await loadDecision(db, input.pariwarId, input.decisionId, false), input);
}

/** Withdraw a pending decision (any trustee of the Pariwar). */
export async function withdrawDisasterDecision(db: Db, input: DisasterDecisionActInput): Promise<PariwarDisasterDecisionRow> {
  await lockDisasterWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const d = await loadDecision(db, input.pariwarId, input.decisionId, 'update');
  const display = await checkDecisionWithdrawable(db, d, input);
  const [row] = await db
    .update(pariwarDisasterDecisions)
    .set({ withdrawnAt: at, withdrawReason: 'withdrawn', withdrawnByActorId: input.actorId, withdrawnByDisplay: display })
    .where(and(eq(pariwarDisasterDecisions.pariwarId, input.pariwarId), eq(pariwarDisasterDecisions.decisionId, d.decisionId)))
    .returning();
  if (!row) throw new Error('[disaster-decision] withdraw: UPDATE returned no row');
  return row;
}

export interface RevokeDisasterDecisionInput extends DisasterDecisionActInput {
  readonly reason: string;
}

async function checkDecisionRevocable(db: Db, d: PariwarDisasterDecisionRow, input: RevokeDisasterDecisionInput): Promise<string> {
  validateDisasterDecisionRevokeReason(input.reason);
  if (d.confirmedAt === null || d.revokedAt !== null) throw new DisasterDecisionNotRevocableError(d.decisionId);
  await requireTrustee(db, input.actorId, input.pariwarId);
  return requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for a revoke: a confirmed, un-revoked decision, a reason, ONE trustee of the Pariwar, a display name. */
export async function assertDecisionRevocable(db: Db, input: RevokeDisasterDecisionInput): Promise<void> {
  await checkDecisionRevocable(db, await loadDecision(db, input.pariwarId, input.decisionId, false), input);
}

/**
 * Revoke a confirmed decision (ONE trustee). It stops the NEXT propose and a confirm that has not happened — ⛔ a window already in
 * force (two Pariwar Admin accounts end that — N2).
 */
export async function revokeDisasterDecision(db: Db, input: RevokeDisasterDecisionInput): Promise<PariwarDisasterDecisionRow> {
  await lockDisasterWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const d = await loadDecision(db, input.pariwarId, input.decisionId, 'update');
  const display = await checkDecisionRevocable(db, d, input);
  const [row] = await db
    .update(pariwarDisasterDecisions)
    .set({ revokedAt: at, revokedByActorId: input.actorId, revokedByDisplay: display, revokeReason: input.reason.trim() })
    .where(and(eq(pariwarDisasterDecisions.pariwarId, input.pariwarId), eq(pariwarDisasterDecisions.decisionId, d.decisionId)))
    .returning();
  if (!row) throw new Error('[disaster-decision] revoke: UPDATE returned no row');
  return row;
}

// ── READS ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A Pariwar's recorded decisions, newest first (bounded). */
export async function listDisasterDecisions(db: Db, pariwarId: PariwarId, limit?: number): Promise<PariwarDisasterDecisionRow[]> {
  return db
    .select()
    .from(pariwarDisasterDecisions)
    .where(eq(pariwarDisasterDecisions.pariwarId, pariwarId))
    .orderBy(desc(pariwarDisasterDecisions.recordedAt))
    .limit(clampLimit(limit, { default: DISASTER_DECISION_LIST_LIMIT_DEFAULT, cap: DISASTER_DECISION_LIST_LIMIT_CAP }));
}

/**
 * The predicate "this window still RESTS on its decision at `at`" (DL10 B): not withdrawn AND ⛔ a pending proposal that has gone STALE
 * (never activated, never ended, older than the 7-day proposal window) — the next propose closes that one `proposal_stale` and frees
 * its decision, so the pre-check and the live-decision list must not count it either (else the route refuses what the act would do).
 */
export function windowRestsOnDecisionAt(at: Date): SQL | undefined {
  return and(
    isNull(pariwarDisasterWindows.withdrawnAt),
    not(
      and(
        isNull(pariwarDisasterWindows.activatedAt),
        isNull(pariwarDisasterWindows.endedAt),
        lte(pariwarDisasterWindows.proposedAt, new Date(at.getTime() - DISASTER_WINDOW_PROPOSAL_STALE_MS)),
      ) as SQL,
    ),
  );
}

/**
 * The decisions a window can rest on NOW — live at `at` AND ⛔ already resting a non-withdrawn window (DL10 B). A Pariwar may hold
 * several; the propose form picks one. Bounded.
 */
export async function listLiveDisasterDecisions(
  db: Db,
  pariwarId: PariwarId,
  at: Date,
  limit?: number,
): Promise<PariwarDisasterDecisionRow[]> {
  return db
    .select()
    .from(pariwarDisasterDecisions)
    .where(
      and(
        eq(pariwarDisasterDecisions.pariwarId, pariwarId),
        isNotNull(pariwarDisasterDecisions.confirmedAt),
        isNull(pariwarDisasterDecisions.withdrawnAt),
        isNull(pariwarDisasterDecisions.revokedAt),
        lte(pariwarDisasterDecisions.validFrom, at),
        gte(pariwarDisasterDecisions.validUntil, at),
        notExists(
          db
            .select({ one: sql`1` })
            .from(pariwarDisasterWindows)
            .where(
              and(
                eq(pariwarDisasterWindows.pariwarId, pariwarId),
                eq(pariwarDisasterWindows.decisionId, pariwarDisasterDecisions.decisionId),
                windowRestsOnDecisionAt(at),
              ),
            ),
        ),
      ),
    )
    .orderBy(desc(pariwarDisasterDecisions.confirmedAt))
    .limit(clampLimit(limit, { default: DISASTER_DECISION_LIST_LIMIT_DEFAULT, cap: DISASTER_DECISION_LIST_LIMIT_CAP }));
}

/** The decision's status as read at `now` (the page's label — computed, ⛔ stored). */
export type DisasterDecisionStatusAt = 'pending' | 'stale' | 'withdrawn' | 'revoked' | 'scheduled' | 'live' | 'expired';
export function disasterDecisionStatusAt(d: PariwarDisasterDecisionRow, now: Date): DisasterDecisionStatusAt {
  // A stale-closed decision (the next record closed it `proposal_stale`) keeps reading `stale`, not `withdrawn` — no label flip.
  if (d.withdrawnAt !== null) return d.withdrawReason === 'proposal_stale' ? 'stale' : 'withdrawn';
  if (d.confirmedAt === null) {
    return d.recordedAt.getTime() <= now.getTime() - DISASTER_DECISION_PENDING_STALE_MS ? 'stale' : 'pending';
  }
  if (d.revokedAt !== null) return 'revoked';
  if (d.validFrom.getTime() > now.getTime()) return 'scheduled';
  if (d.validUntil.getTime() < now.getTime()) return 'expired';
  return 'live';
}
