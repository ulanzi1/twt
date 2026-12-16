// Disaster-window writes — Story 14.1 (migration 0239; Decision `2026-12-15-594` items 4, 6, 8; AC1, DL4, DL6, N4, N5, TR8).
//
// Every write runs on the caller's Pariwar SCOPE tx (RLS enforces the tenant; every WHERE also binds `pariwar_id`
// explicitly). Each takes `pg_advisory_xact_lock(hashtext('disaster.window:' || pariwarId))` first — serialising
// propose / confirm / withdraw / end of one Pariwar; CONFIRM and END then ALSO take the `disaster.commit:` lock (N5), the
// lock every cycle-freeze commit takes first, so an activation (or an end) and a commit can never interleave: whichever
// holds the lock first is wholly before the other. The instant each act stamps is ONE `clock_timestamp()` read AFTER the
// locks (⛔ the tx-start `now()`, ⛔ an app clock — TR18).
//
// ⛔ Audit here: the API handler wraps each act in `audit.withCompensatingAudit` AFTER running the same refusal checks as
// PRE-CHECKS (`assertProposable`, `assertConfirmable`, … below), so a refused act writes ⛔ chain line (DL8). The checks are
// re-run here under the lock — a race lost between the pre-check and the lock is refused here (and compensated).
//
// ⛔ Money: nothing here reads or writes an amount, a contribution, a pool-bound payment or reconciliation (N7).

import { type SQL, and, asc, eq, gt, isNotNull, isNull, lte, max, or, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { DisasterWindowId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import {
  type PariwarDisasterWindowRow,
  pariwarDisasterWindowSignatures,
  pariwarDisasterWindows,
} from '../schema/pariwar_disaster_windows.js';
import {
  DisasterWindowAlreadyEndedError,
  DisasterWindowInvalidError,
  DisasterWindowNotActiveError,
  DisasterWindowNotFoundError,
  DisasterWindowNotPendingError,
  DisasterWindowPendingExistsError,
  DisasterWindowProposalStaleError,
  DisasterWindowSameSignerError,
  DisasterWindowSignerDisplayMissingError,
} from './errors.js';
import {
  DISASTER_DECLARED,
  DISASTER_ENDED,
  DisasterDeclaredPayloadSchema,
  type DisasterEndedPayload,
  DisasterEndedPayloadSchema,
} from './events.js';
import { DISASTER_WINDOW_PROPOSAL_STALE_MS, codePointLength, hasNulChar, validateDisasterWindowProposal } from './validate.js';

/** The commit lock namespace — `claim.commitCycleFreeze` takes `hashtext('disaster.commit:' || pariwarId)` FIRST, always. */
export function disasterCommitLockKey(pariwarId: string): string {
  return `disaster.commit:${pariwarId}`;
}
function windowLockKey(pariwarId: string): string {
  return `disaster.window:${pariwarId}`;
}

async function lockWindow(db: Db, pariwarId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${windowLockKey(pariwarId)}))`);
}
/** Take the Pariwar's commit lock (N5). Exported for `commitCycleFreeze` — the one other taker. */
export async function lockDisasterCommit(db: Db, pariwarId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${disasterCommitLockKey(pariwarId)}))`);
}

/**
 * `expires_at` = `effective_from` + N CALENDAR months, counted in INDIA time (the Trust's one "month" — the zone `deriveFreezeMonth`
 * uses), ⛔ UTC: the two differ near a month-length clamp (30 Jan 20:00Z is 31 Jan IST: +1 month is 28 Feb IST, ⛔ 28 Feb UTC). ONE
 * fragment, exported so a test can run it on a PINNED instant (the propose path's own date is "now" — it cannot).
 */
export function expiresAtSql(effectiveFrom: Date, months: number): SQL {
  return sql`((${effectiveFrom}::timestamptz AT TIME ZONE 'Asia/Kolkata') + make_interval(months => ${months}::int)) AT TIME ZONE 'Asia/Kolkata'`;
}

/** ONE `clock_timestamp()` — read AFTER the locks (TR18). */
export async function readClockNow(db: Db): Promise<Date> {
  const [row] = (await db.execute<{ clock: Date | string }>(sql`SELECT clock_timestamp() AS clock`)).rows;
  if (!row) throw new Error('[disaster-window] clock_timestamp() returned no row');
  return row.clock instanceof Date ? row.clock : new Date(row.clock);
}

function requireDisplay(actorId: string, display: string | null): string {
  if (display === null || display.trim() === '') throw new DisasterWindowSignerDisplayMissingError(actorId);
  return display;
}

async function loadWindow(db: Db, pariwarId: PariwarId, windowId: string, forUpdate: boolean) {
  const q = db
    .select()
    .from(pariwarDisasterWindows)
    .where(and(eq(pariwarDisasterWindows.pariwarId, pariwarId), eq(pariwarDisasterWindows.windowId, windowId as DisasterWindowId)));
  const rows = forUpdate ? await q.for('update') : await q;
  const row = rows[0];
  if (!row) throw new DisasterWindowNotFoundError(windowId);
  return row;
}

function isPending(w: PariwarDisasterWindowRow): boolean {
  return w.activatedAt === null && w.withdrawnAt === null && w.endedAt === null;
}

async function nextStreamVersion(db: Db, streamId: string): Promise<number> {
  const [row] = await db
    .select({ v: max(eventsLog.eventVersion) })
    .from(eventsLog)
    .where(eq(eventsLog.streamId, streamId));
  return (row?.v ?? 0) + 1;
}

async function emitEnded(db: Db, actorId: string, payload: DisasterEndedPayload): Promise<void> {
  const parsed = DisasterEndedPayloadSchema.parse(payload);
  await db.insert(eventsLog).values({
    streamId: parsed.window_id,
    eventType: DISASTER_ENDED,
    payload: parsed,
    eventVersion: await nextStreamVersion(db, parsed.window_id),
    actorId,
    pariwarId: parsed.pariwar_id,
  });
}

// ── PRE-CHECKS (the handler runs these BEFORE the audit wrapper — DL8) ─────────────────────────────────────────────────

/** The live pending proposal of a Pariwar that is NOT stale at `now`, or null. */
async function readLivePending(db: Db, pariwarId: PariwarId, now: Date): Promise<PariwarDisasterWindowRow | null> {
  const [row] = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(
      and(
        eq(pariwarDisasterWindows.pariwarId, pariwarId),
        isNull(pariwarDisasterWindows.activatedAt),
        isNull(pariwarDisasterWindows.withdrawnAt),
        isNull(pariwarDisasterWindows.endedAt),
        gt(pariwarDisasterWindows.proposedAt, new Date(now.getTime() - DISASTER_WINDOW_PROPOSAL_STALE_MS)),
      ),
    );
  return row ?? null;
}

export interface ProposeDisasterWindowInput {
  /** Pre-generated by the audited handler so the intent line can name it (the degraded-mode precedent). */
  readonly windowId?: string;
  readonly pariwarId: PariwarId;
  readonly actorId: string;
  /** The R5 snapshot of `users.display_name` — NULL fails closed. */
  readonly actorDisplay: string | null;
  readonly disasterLabel: string;
  readonly effectiveFrom: Date;
  readonly expectedDurationMonths: number;
  readonly monthlyClaimCap: number;
  readonly reason: string;
}

/** Pre-check for a propose: ranges (DL6), a display name, and ⛔ live pending proposal. */
export async function assertProposable(db: Db, input: ProposeDisasterWindowInput, now: Date): Promise<void> {
  validateDisasterWindowProposal(input, now);
  requireDisplay(input.actorId, input.actorDisplay);
  const pending = await readLivePending(db, input.pariwarId, now);
  if (pending) throw new DisasterWindowPendingExistsError(pending.windowId);
}

/** Pre-check for a confirm: the window is a live (not stale) pending proposal of this Pariwar, signed by another account. */
export async function assertConfirmable(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; actorId: string; actorDisplay: string | null },
  now: Date,
): Promise<void> {
  const w = await loadWindow(db, input.pariwarId, input.windowId, false);
  await checkConfirmable(db, w, input.actorId, now);
  requireDisplay(input.actorId, input.actorDisplay);
}

async function checkConfirmable(db: Db, w: PariwarDisasterWindowRow, actorId: string, now: Date): Promise<void> {
  if (!isPending(w)) throw new DisasterWindowNotPendingError(w.windowId);
  if (w.proposedAt.getTime() <= now.getTime() - DISASTER_WINDOW_PROPOSAL_STALE_MS) {
    throw new DisasterWindowProposalStaleError(w.windowId);
  }
  const [same] = await db
    .select({ id: pariwarDisasterWindowSignatures.signatureId })
    .from(pariwarDisasterWindowSignatures)
    .where(
      and(
        eq(pariwarDisasterWindowSignatures.pariwarId, w.pariwarId),
        eq(pariwarDisasterWindowSignatures.windowId, w.windowId),
        eq(pariwarDisasterWindowSignatures.signerActorId, actorId),
      ),
    );
  if (same) throw new DisasterWindowSameSignerError(w.windowId);
}

/**
 * Pre-check for a withdraw: the window is a pending proposal of this Pariwar (a stale one may still be withdrawn), and the actor
 * has a display name — checklist family 8: a missing name BLOCKS a privileged act (the row keeps the actor id; the name is checked,
 * ⛔ stored — AC1 snapshots a name only on the signatures).
 */
export async function assertWithdrawable(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; actorId: string; actorDisplay: string | null },
): Promise<void> {
  const w = await loadWindow(db, input.pariwarId, input.windowId, false);
  if (!isPending(w)) throw new DisasterWindowNotPendingError(w.windowId);
  requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for an end: the window was activated, its end is not already set, and the actor has a display name (see `assertWithdrawable`). */
export async function assertEndable(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; note: string; actorId: string; actorDisplay: string | null },
): Promise<void> {
  checkEndNote(input.note);
  const w = await loadWindow(db, input.pariwarId, input.windowId, false);
  checkEndable(w);
  requireDisplay(input.actorId, input.actorDisplay);
}

function checkEndable(w: PariwarDisasterWindowRow): void {
  if (w.activatedAt === null) throw new DisasterWindowNotActiveError(w.windowId);
  if (w.endedAt !== null) throw new DisasterWindowAlreadyEndedError(w.windowId, w.endedAt);
}

function checkEndNote(note: string): void {
  const n = note.trim();
  if (hasNulChar(n)) throw new DisasterWindowInvalidError('reason', 'must not contain a NUL character');
  const len = codePointLength(n); // code points — the unit of the DB's `char_length` CHECK, ⛔ UTF-16 units
  if (len < 10 || len > 2000) throw new DisasterWindowInvalidError('reason', 'must be 10–2000 characters');
}

// ── WRITES ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Propose a window (the FIRST signature). Under the window lock: closes a STALE pending proposal of the Pariwar
 * (`withdrawn_at`, `withdraw_reason = 'proposal_stale'`), refuses while a live one is pending, then inserts the window
 * (`expires_at = effective_from + months`, computed in IST) and the proposer's signature. ⛔ Active yet.
 */
export async function proposeDisasterWindow(db: Db, input: ProposeDisasterWindowInput): Promise<PariwarDisasterWindowRow> {
  await lockWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  validateDisasterWindowProposal(input, at);
  const display = requireDisplay(input.actorId, input.actorDisplay);

  await db
    .update(pariwarDisasterWindows)
    .set({ withdrawnAt: at, withdrawReason: 'proposal_stale' })
    .where(
      and(
        eq(pariwarDisasterWindows.pariwarId, input.pariwarId),
        isNull(pariwarDisasterWindows.activatedAt),
        isNull(pariwarDisasterWindows.withdrawnAt),
        isNull(pariwarDisasterWindows.endedAt),
        // ONE cutoff, computed here and bound — the SAME `DISASTER_WINDOW_PROPOSAL_STALE_MS` the live-pending read and the
        // confirm use (⛔ a second `interval '7 days'`, which is a calendar shift under a DST session zone).
        lte(pariwarDisasterWindows.proposedAt, new Date(at.getTime() - DISASTER_WINDOW_PROPOSAL_STALE_MS)),
      ),
    );
  const pending = await readLivePending(db, input.pariwarId, at);
  if (pending) throw new DisasterWindowPendingExistsError(pending.windowId);

  const [row] = await db
    .insert(pariwarDisasterWindows)
    .values({
      ...(input.windowId !== undefined ? { windowId: input.windowId as DisasterWindowId } : {}),
      pariwarId: input.pariwarId,
      disasterLabel: input.disasterLabel.trim(),
      effectiveFrom: input.effectiveFrom,
      expectedDurationMonths: input.expectedDurationMonths,
      // IST calendar months (the Trust's one "month" — the same zone `deriveFreezeMonth` uses).
      expiresAt: expiresAtSql(input.effectiveFrom, input.expectedDurationMonths),
      monthlyClaimCap: input.monthlyClaimCap,
      reason: input.reason.trim(),
      proposedAt: at,
    })
    .returning();
  if (!row) throw new Error('[disaster-window] propose: INSERT returning produced no row');
  await db.insert(pariwarDisasterWindowSignatures).values({
    windowId: row.windowId,
    pariwarId: input.pariwarId,
    signerActorId: input.actorId,
    signerDisplay: display,
    role: 'proposer',
    signedAt: at,
  });
  return row;
}

export interface ConfirmDisasterWindowResult {
  readonly window: PariwarDisasterWindowRow;
  /** The windows this confirm closed — `superseded` or `expired` — with their (new) end. */
  readonly closed: readonly { windowId: string; endReason: 'superseded' | 'expired'; endedAt: Date }[];
}

/**
 * Confirm a pending proposal by a DIFFERENT account (the SECOND signature) — the window becomes ACTIVE. Under the window
 * lock THEN the commit lock (N5), at ONE `at`:
 *   1. re-check: pending, ⛔ stale (> 7 days), signer ≠ the proposer (the DB unique is the backstop);
 *   2. BEFORE activating, compute `b = greatest(at, new.effective_from)` and close EVERY activated row of the Pariwar still
 *      running at or after `b` (`ended_at IS NULL OR ended_at > b` — a window already scheduled to end later, or activated
 *      but not yet started, is caught too): `ended_at = least(b, expires_at)`; `superseded` (+ `superseded_by_window_id`)
 *      when `b < expires_at`, else `expired` (⛔ chained — DL2). Each close emits `disaster.ended`.
 *   3. insert the confirmer signature, set `activated_at = at`, emit `disaster.declared`.
 * The order matters: activating before closing the old row fails 23505 on `pariwar_disaster_windows_one_active_uq`.
 */
export async function confirmDisasterWindow(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; actorId: string; actorDisplay: string | null },
): Promise<ConfirmDisasterWindowResult> {
  await lockWindow(db, input.pariwarId);
  await lockDisasterCommit(db, input.pariwarId);
  const at = await readClockNow(db);
  const w = await loadWindow(db, input.pariwarId, input.windowId, true);
  await checkConfirmable(db, w, input.actorId, at);
  const display = requireDisplay(input.actorId, input.actorDisplay);

  const b = new Date(Math.max(at.getTime(), w.effectiveFrom.getTime()));
  const running = await db
    .select()
    .from(pariwarDisasterWindows)
    .where(
      and(
        eq(pariwarDisasterWindows.pariwarId, input.pariwarId),
        isNotNull(pariwarDisasterWindows.activatedAt),
        or(isNull(pariwarDisasterWindows.endedAt), gt(pariwarDisasterWindows.endedAt, b)),
      ),
    )
    .orderBy(asc(pariwarDisasterWindows.activatedAt))
    .for('update');

  const closed: { windowId: string; endReason: 'superseded' | 'expired'; endedAt: Date }[] = [];
  for (const old of running) {
    const superseded = b.getTime() < old.expiresAt.getTime();
    const endedAt = superseded ? b : old.expiresAt;
    const endReason = superseded ? ('superseded' as const) : ('expired' as const);
    await db
      .update(pariwarDisasterWindows)
      .set({
        endedAt,
        endReason,
        supersededByWindowId: superseded ? w.windowId : null,
        endedByActorId: null,
        endNote: null,
      })
      .where(and(eq(pariwarDisasterWindows.pariwarId, input.pariwarId), eq(pariwarDisasterWindows.windowId, old.windowId)));
    await emitEnded(db, input.actorId, {
      window_id: old.windowId,
      pariwar_id: input.pariwarId,
      end_reason: endReason,
      ended_at: endedAt.toISOString(),
      ended_by: null,
      superseded_by_window_id: superseded ? w.windowId : null,
    });
    closed.push({ windowId: old.windowId, endReason, endedAt });
  }

  await db.insert(pariwarDisasterWindowSignatures).values({
    windowId: w.windowId,
    pariwarId: input.pariwarId,
    signerActorId: input.actorId,
    signerDisplay: display,
    role: 'confirmer',
    signedAt: at,
  });
  const [activated] = await db
    .update(pariwarDisasterWindows)
    .set({ activatedAt: at })
    .where(and(eq(pariwarDisasterWindows.pariwarId, input.pariwarId), eq(pariwarDisasterWindows.windowId, w.windowId)))
    .returning();
  if (!activated) throw new Error('[disaster-window] confirm: activation UPDATE returned no row');

  const [proposer] = await db
    .select({ actorId: pariwarDisasterWindowSignatures.signerActorId })
    .from(pariwarDisasterWindowSignatures)
    .where(
      and(
        eq(pariwarDisasterWindowSignatures.pariwarId, input.pariwarId),
        eq(pariwarDisasterWindowSignatures.windowId, w.windowId),
        eq(pariwarDisasterWindowSignatures.role, 'proposer'),
      ),
    );
  if (!proposer) throw new Error('[disaster-window] confirm: the proposer signature is missing');
  const payload = DisasterDeclaredPayloadSchema.parse({
    window_id: activated.windowId,
    pariwar_id: input.pariwarId,
    disaster_label: activated.disasterLabel,
    effective_from: activated.effectiveFrom.toISOString(),
    expires_at: activated.expiresAt.toISOString(),
    monthly_claim_cap: activated.monthlyClaimCap,
    proposer_actor_id: proposer.actorId,
    confirmer_actor_id: input.actorId,
    supersedes: closed.filter((c) => c.endReason === 'superseded').map((c) => c.windowId),
  });
  await db.insert(eventsLog).values({
    streamId: activated.windowId,
    eventType: DISASTER_DECLARED,
    payload,
    eventVersion: await nextStreamVersion(db, activated.windowId),
    actorId: input.actorId,
    pariwarId: input.pariwarId,
  });
  return { window: activated, closed };
}

/** Withdraw a pending proposal (the proposer or any holder of the key — the route checks the key). Audit-only (⛔ event). */
export async function withdrawDisasterWindow(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; actorId: string },
): Promise<PariwarDisasterWindowRow> {
  await lockWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const w = await loadWindow(db, input.pariwarId, input.windowId, true);
  if (!isPending(w)) throw new DisasterWindowNotPendingError(w.windowId);
  const [row] = await db
    .update(pariwarDisasterWindows)
    .set({ withdrawnAt: at, withdrawReason: 'withdrawn', withdrawnByActorId: input.actorId })
    .where(and(eq(pariwarDisasterWindows.pariwarId, input.pariwarId), eq(pariwarDisasterWindows.windowId, w.windowId)))
    .returning();
  if (!row) throw new Error('[disaster-window] withdraw: UPDATE returned no row');
  return row;
}

/**
 * End an activated window EARLY — ONE holder + a reason (DL6 — the BUILD, ⛔ the ruling: PQ4 B, Decision `-595`, makes it TWO distinct accounts; not built — roster Row 70). Under the window lock
 * THEN the commit lock (N5), at ONE `at`:
 *   · ⛔ activated ⇒ refused (a pending one is withdrawn); its end already set (ended, or SCHEDULED by a supersession) ⇒ 409;
 *   · past its `expires_at` but still open ⇒ closed `expired` at `expires_at` (⛔ `ended_early`, ⛔ the holder's name);
 *   · else ⇒ `ended_at = at`, `ended_early`, the holder and the note. An activated window not yet started ends now; the
 *     window it was to replace keeps its own (earlier-set) end.
 * Emits `disaster.ended` either way.
 */
export async function endDisasterWindow(
  db: Db,
  input: { pariwarId: PariwarId; windowId: string; actorId: string; note: string },
): Promise<PariwarDisasterWindowRow> {
  checkEndNote(input.note);
  await lockWindow(db, input.pariwarId);
  await lockDisasterCommit(db, input.pariwarId);
  const at = await readClockNow(db);
  const w = await loadWindow(db, input.pariwarId, input.windowId, true);
  checkEndable(w);
  const expired = w.expiresAt.getTime() <= at.getTime();
  const set = expired
    ? { endedAt: w.expiresAt, endReason: 'expired' as const, endedByActorId: null, endNote: null }
    : { endedAt: at, endReason: 'ended_early' as const, endedByActorId: input.actorId, endNote: input.note.trim() };
  const [row] = await db
    .update(pariwarDisasterWindows)
    .set(set)
    .where(and(eq(pariwarDisasterWindows.pariwarId, input.pariwarId), eq(pariwarDisasterWindows.windowId, w.windowId)))
    .returning();
  if (!row) throw new Error('[disaster-window] end: UPDATE returned no row');
  await emitEnded(db, input.actorId, {
    window_id: row.windowId,
    pariwar_id: input.pariwarId,
    end_reason: set.endReason,
    ended_at: set.endedAt.toISOString(),
    ended_by: set.endedByActorId,
    superseded_by_window_id: null,
  });
  return row;
}
