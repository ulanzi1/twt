// Disaster-window writes — Story 14.1 (migration 0239; Decision `2026-12-15-594` items 4, 6, 8; AC1, DL4, DL6, N4, N5, TR8).
//
// ⭐ Story 14.1a (0240; PQ4 B — Decision `-595` item 5: "The Panel decides and records it; two Pariwar Admins then carry it out;
// ending also takes two"; `-597`; author-commit `-598`): a window is proposed and confirmed ONLY on a LIVE recorded Panel decision
// that covers its cap and its whole term (DL10 B — one decision, one window), by two DIFFERENT accounts each holding a
// `pariwar_admin` grant at the Pariwar (DL11 A), neither of whom recorded or confirmed that decision (N3); it is ENDED by an END
// PROPOSAL and a CONFIRMATION by two different such accounts (DL7 A) — the one-holder `endDisasterWindow` is REMOVED (DL8 A).
// The 0240 triggers are the backstop for every one of these checks.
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

import { type SQL, and, asc, eq, gt, isNotNull, isNull, lte, max, ne, or, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { DisasterDecisionId, DisasterEndProposalId, DisasterWindowId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import {
  type PariwarDisasterDecisionRow,
  type PariwarDisasterWindowEndProposalRow,
  type PariwarDisasterWindowRow,
  pariwarDisasterWindowEndProposals,
  pariwarDisasterWindowSignatures,
  pariwarDisasterWindows,
} from '../schema/pariwar_disaster_windows.js';
import { isDecisionLiveAt, loadDecision, windowRestsOnDecisionAt } from './decisions.js';
import {
  DisasterDecisionNotFoundError,
  DisasterWindowAlreadyEndedError,
  DisasterWindowCapExceedsDecisionError,
  DisasterWindowDecisionAlreadyUsedError,
  DisasterWindowDecisionNotLiveError,
  DisasterWindowEndPendingExistsError,
  DisasterWindowEndProposalNotFoundError,
  DisasterWindowEndProposalNotOpenError,
  DisasterWindowEndProposalStaleError,
  DisasterWindowEndSameSignerError,
  DisasterWindowInvalidError,
  DisasterWindowNotActiveError,
  DisasterWindowNotFoundError,
  DisasterWindowNotPendingError,
  DisasterWindowOutlastsDecisionError,
  DisasterWindowPendingExistsError,
  DisasterWindowProposalStaleError,
  DisasterWindowRecorderCannotSignError,
  DisasterWindowSameSignerError,
  DisasterWindowSignerNotPariwarAdminError,
} from './errors.js';
import {
  DISASTER_DECLARED,
  DISASTER_ENDED,
  DisasterDeclaredPayloadSchema,
  type DisasterEndedPayload,
  DisasterEndedPayloadSchema,
} from './events.js';
import { holdsPariwarRole, lockDisasterCommit, lockDisasterWindow as lockWindow, readClockNow, requireDisplay } from './lock.js';
import {
  DISASTER_END_PROPOSAL_STALE_MS,
  DISASTER_WINDOW_PROPOSAL_STALE_MS,
  codePointLength,
  hasNulChar,
  validateDisasterWindowProposal,
} from './validate.js';

// The 14.1 names, now defined in `lock.ts` (Story 14.1a) — re-exported so `claim/` keeps importing them from here.
export { disasterCommitLockKey, lockDisasterCommit, readClockNow } from './lock.js';

/**
 * `expires_at` = `effective_from` + N CALENDAR months, counted in INDIA time (the Trust's one "month" — the zone `deriveFreezeMonth`
 * uses), ⛔ UTC: the two differ near a month-length clamp (30 Jan 20:00Z is 31 Jan IST: +1 month is 28 Feb IST, ⛔ 28 Feb UTC). ONE
 * fragment, exported so a test can run it on a PINNED instant (the propose path's own date is "now" — it cannot).
 */
export function expiresAtSql(effectiveFrom: Date, months: number): SQL {
  return sql`((${effectiveFrom}::timestamptz AT TIME ZONE 'Asia/Kolkata') + make_interval(months => ${months}::int)) AT TIME ZONE 'Asia/Kolkata'`;
}

async function expiresAtOf(db: Db, effectiveFrom: Date, months: number): Promise<Date> {
  const [row] = (await db.execute<{ e: Date | string }>(sql`SELECT ${expiresAtSql(effectiveFrom, months)} AS e`)).rows;
  if (!row) throw new Error('[disaster-window] the expiry fragment returned no row');
  return row.e instanceof Date ? row.e : new Date(row.e);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// ── Story 14.1a — the signer and the decision (DL11 A, N3, DL10 B) ───────────────────────────────────────────────────────

interface SignerDecisionCheck {
  readonly decisionId: string | null;
  readonly actorId: string;
  readonly monthlyClaimCap: number;
  readonly expiresAt: Date;
  /** The window being confirmed — its own row does not count as "already used". */
  readonly windowId?: string;
}

/**
 * The checks every SIGNER of a window passes at the act's instant `at` (propose AND confirm — AC3), in this order:
 * a `pariwar_admin` grant at the Pariwar (DL11 A); the decision exists in THIS Pariwar and is LIVE; the signer neither recorded nor
 * confirmed it (N3); the window's cap within the decision's; the window's end within `valid_until` (DL10); the decision rests no
 * other non-withdrawn window (DL10 B). Under the lock the decision row is read `FOR SHARE` (a concurrent revoke cannot interleave).
 */
async function checkSignerAndDecision(
  db: Db,
  pariwarId: PariwarId,
  c: SignerDecisionCheck,
  at: Date,
  lock: 'share' | false,
): Promise<PariwarDisasterDecisionRow> {
  if (!(await holdsPariwarRole(db, c.actorId, pariwarId, 'pariwar_admin'))) throw new DisasterWindowSignerNotPariwarAdminError(c.actorId);
  if (c.decisionId === null) throw new DisasterWindowDecisionNotLiveError(null);
  let d: PariwarDisasterDecisionRow;
  try {
    d = await loadDecision(db, pariwarId, c.decisionId, lock);
  } catch (err) {
    if (err instanceof DisasterDecisionNotFoundError) throw new DisasterWindowDecisionNotLiveError(c.decisionId);
    throw err;
  }
  if (!isDecisionLiveAt(d, at)) throw new DisasterWindowDecisionNotLiveError(d.decisionId);
  if (d.recordedByActorId === c.actorId || d.confirmedByActorId === c.actorId) throw new DisasterWindowRecorderCannotSignError(d.decisionId);
  if (c.monthlyClaimCap > d.maxMonthlyClaimCap) throw new DisasterWindowCapExceedsDecisionError(d.decisionId, d.maxMonthlyClaimCap);
  if (c.expiresAt.getTime() > d.validUntil.getTime()) throw new DisasterWindowOutlastsDecisionError(d.decisionId, d.validUntil);
  const [used] = await db
    .select({ id: pariwarDisasterWindows.windowId })
    .from(pariwarDisasterWindows)
    .where(
      and(
        eq(pariwarDisasterWindows.pariwarId, pariwarId),
        eq(pariwarDisasterWindows.decisionId, d.decisionId),
        // Not withdrawn AND not a STALE pending proposal (the propose below closes that one first — the pre-check must agree).
        windowRestsOnDecisionAt(at),
        ...(c.windowId !== undefined ? [ne(pariwarDisasterWindows.windowId, c.windowId as DisasterWindowId)] : []),
      ),
    );
  if (used) throw new DisasterWindowDecisionAlreadyUsedError(d.decisionId);
  return d;
}

function checkDecisionIdShape(decisionId: string): void {
  if (!UUID_RE.test(decisionId)) throw new DisasterWindowInvalidError('decision_id', 'must name a recorded decision');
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
  /** Story 14.1a — the LIVE recorded Panel decision this window rests on (DL1 A, DL10 B). */
  readonly decisionId: string;
}

/**
 * Pre-check for a propose: ranges (DL6), the decision id's shape, a display name, the signer and the decision (DL11 A, N3, DL10 —
 * `checkSignerAndDecision`), and ⛔ live pending proposal.
 */
export async function assertProposable(db: Db, input: ProposeDisasterWindowInput, now: Date): Promise<void> {
  validateDisasterWindowProposal(input, now);
  checkDecisionIdShape(input.decisionId);
  requireDisplay(input.actorId, input.actorDisplay);
  const expiresAt = await expiresAtOf(db, input.effectiveFrom, input.expectedDurationMonths);
  await checkSignerAndDecision(
    db,
    input.pariwarId,
    { decisionId: input.decisionId, actorId: input.actorId, monthlyClaimCap: input.monthlyClaimCap, expiresAt },
    now,
    false,
  );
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
  await checkSignerAndDecision(
    db,
    input.pariwarId,
    { decisionId: w.decisionId, actorId: input.actorId, monthlyClaimCap: w.monthlyClaimCap, expiresAt: w.expiresAt, windowId: w.windowId },
    now,
    false,
  );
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
  checkDecisionIdShape(input.decisionId);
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
  // After the stale close (a stale proposal frees its decision — DL10 B counts non-withdrawn windows only).
  await checkSignerAndDecision(
    db,
    input.pariwarId,
    {
      decisionId: input.decisionId,
      actorId: input.actorId,
      monthlyClaimCap: input.monthlyClaimCap,
      expiresAt: await expiresAtOf(db, input.effectiveFrom, input.expectedDurationMonths),
    },
    at,
    'share',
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
      decisionId: input.decisionId.toLowerCase() as DisasterDecisionId,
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
 *   1. re-check: pending, ⛔ stale (> 7 days), signer ≠ the proposer (the DB unique is the backstop); and (Story 14.1a) the
 *      confirmer and the decision at THIS instant — a decision revoked or expired since the propose leaves the window pending;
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
  const decision = await checkSignerAndDecision(
    db,
    input.pariwarId,
    { decisionId: w.decisionId, actorId: input.actorId, monthlyClaimCap: w.monthlyClaimCap, expiresAt: w.expiresAt, windowId: w.windowId },
    at,
    'share',
  );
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
    // Story 14.1a (AC4) — an open end proposal of a window this confirm closes can never be confirmed: close it stale (no actor).
    await closeOpenEndProposals(db, input.pariwarId, old.windowId, at);
    await emitEnded(db, input.actorId, {
      window_id: old.windowId,
      pariwar_id: input.pariwarId,
      end_reason: endReason,
      ended_at: endedAt.toISOString(),
      ended_by: null,
      end_proposed_by: null,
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
    decision_id: decision.decisionId,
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

// ── Story 14.1a — the two-account END (DL7 A; N4; AC4) ──────────────────────────────────────────────────────────────────

function isOpenEndProposal(p: PariwarDisasterWindowEndProposalRow): boolean {
  return p.confirmedAt === null && p.withdrawnAt === null;
}

/** Close every OPEN end proposal of a window as `proposal_stale` (no actor) — the window's end was set by something else. */
async function closeOpenEndProposals(db: Db, pariwarId: PariwarId, windowId: string, at: Date): Promise<void> {
  await db
    .update(pariwarDisasterWindowEndProposals)
    .set({ withdrawnAt: at, withdrawReason: 'proposal_stale' })
    .where(
      and(
        eq(pariwarDisasterWindowEndProposals.pariwarId, pariwarId),
        eq(pariwarDisasterWindowEndProposals.windowId, windowId as DisasterWindowId),
        isNull(pariwarDisasterWindowEndProposals.confirmedAt),
        isNull(pariwarDisasterWindowEndProposals.withdrawnAt),
      ),
    );
}

/** The OPEN, not-stale end proposal of a window at `now`, or null. */
async function readLiveEndProposal(db: Db, pariwarId: PariwarId, windowId: string, now: Date) {
  const [row] = await db
    .select()
    .from(pariwarDisasterWindowEndProposals)
    .where(
      and(
        eq(pariwarDisasterWindowEndProposals.pariwarId, pariwarId),
        eq(pariwarDisasterWindowEndProposals.windowId, windowId as DisasterWindowId),
        isNull(pariwarDisasterWindowEndProposals.confirmedAt),
        isNull(pariwarDisasterWindowEndProposals.withdrawnAt),
        gt(pariwarDisasterWindowEndProposals.proposedAt, new Date(now.getTime() - DISASTER_END_PROPOSAL_STALE_MS)),
      ),
    );
  return row ?? null;
}

async function loadEndProposal(db: Db, pariwarId: PariwarId, proposalId: string, forUpdate: boolean) {
  const q = db
    .select()
    .from(pariwarDisasterWindowEndProposals)
    .where(
      and(
        eq(pariwarDisasterWindowEndProposals.pariwarId, pariwarId),
        eq(pariwarDisasterWindowEndProposals.proposalId, proposalId as DisasterEndProposalId),
      ),
    );
  const rows = forUpdate ? await q.for('update') : await q;
  const row = rows[0];
  if (!row) throw new DisasterWindowEndProposalNotFoundError(proposalId);
  return row;
}

async function requireCarrier(db: Db, actorId: string, pariwarId: PariwarId): Promise<void> {
  if (!(await holdsPariwarRole(db, actorId, pariwarId, 'pariwar_admin'))) throw new DisasterWindowSignerNotPariwarAdminError(actorId);
}

export interface ProposeDisasterWindowEndInput {
  /** Pre-generated by the audited handler so the intent line can name it. */
  readonly proposalId?: string;
  readonly pariwarId: PariwarId;
  readonly windowId: string;
  readonly actorId: string;
  readonly actorDisplay: string | null;
  /** Why the window should end — 10–2000 code points; copied to the window's `end_note` at the confirm. */
  readonly reason: string;
}

async function checkEndProposable(db: Db, w: PariwarDisasterWindowRow, input: ProposeDisasterWindowEndInput, now: Date): Promise<string> {
  checkEndable(w);
  await requireCarrier(db, input.actorId, input.pariwarId);
  const display = requireDisplay(input.actorId, input.actorDisplay);
  const open = await readLiveEndProposal(db, input.pariwarId, w.windowId, now);
  if (open) throw new DisasterWindowEndPendingExistsError(open.proposalId);
  return display;
}

/** Pre-check for a propose-to-end: the reason, an activated window whose end is not set, a carrier (DL11 A), ⛔ open proposal. */
export async function assertEndProposable(db: Db, input: ProposeDisasterWindowEndInput, now: Date): Promise<void> {
  checkEndNote(input.reason);
  await checkEndProposable(db, await loadWindow(db, input.pariwarId, input.windowId, false), input, now);
}

/**
 * Propose to END an activated window (the FIRST of two accounts). Under the window lock: closes a STALE open proposal of the window
 * (`proposal_stale`, no actor), refuses while a live one is open, inserts the proposal. ⛔ The window keeps pacing until a DIFFERENT
 * carrier confirms (ending is slower — the Panel's accepted cost).
 */
export async function proposeDisasterWindowEnd(
  db: Db,
  input: ProposeDisasterWindowEndInput,
): Promise<PariwarDisasterWindowEndProposalRow> {
  checkEndNote(input.reason);
  await lockWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const w = await loadWindow(db, input.pariwarId, input.windowId, true);
  await db
    .update(pariwarDisasterWindowEndProposals)
    .set({ withdrawnAt: at, withdrawReason: 'proposal_stale' })
    .where(
      and(
        eq(pariwarDisasterWindowEndProposals.pariwarId, input.pariwarId),
        eq(pariwarDisasterWindowEndProposals.windowId, w.windowId),
        isNull(pariwarDisasterWindowEndProposals.confirmedAt),
        isNull(pariwarDisasterWindowEndProposals.withdrawnAt),
        lte(pariwarDisasterWindowEndProposals.proposedAt, new Date(at.getTime() - DISASTER_END_PROPOSAL_STALE_MS)),
      ),
    );
  const display = await checkEndProposable(db, w, input, at);
  const [row] = await db
    .insert(pariwarDisasterWindowEndProposals)
    .values({
      ...(input.proposalId !== undefined ? { proposalId: input.proposalId as DisasterEndProposalId } : {}),
      windowId: w.windowId,
      pariwarId: input.pariwarId,
      proposedByActorId: input.actorId,
      proposedByDisplay: display,
      reason: input.reason.trim(),
      proposedAt: at,
    })
    .returning();
  if (!row) throw new Error('[disaster-window] propose end: INSERT returning produced no row');
  return row;
}

export interface DisasterWindowEndActInput {
  readonly pariwarId: PariwarId;
  readonly proposalId: string;
  readonly actorId: string;
  readonly actorDisplay: string | null;
}

async function checkEndConfirmable(
  db: Db,
  p: PariwarDisasterWindowEndProposalRow,
  w: PariwarDisasterWindowRow,
  input: DisasterWindowEndActInput,
  now: Date,
): Promise<string> {
  if (!isOpenEndProposal(p)) throw new DisasterWindowEndProposalNotOpenError(p.proposalId);
  if (p.proposedAt.getTime() <= now.getTime() - DISASTER_END_PROPOSAL_STALE_MS) throw new DisasterWindowEndProposalStaleError(p.proposalId);
  if (p.proposedByActorId === input.actorId) throw new DisasterWindowEndSameSignerError(p.proposalId);
  checkEndable(w);
  await requireCarrier(db, input.actorId, input.pariwarId);
  return requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for an end confirmation: an open, not-stale proposal, a DIFFERENT carrier, the window still endable, a display name. */
export async function assertEndConfirmable(db: Db, input: DisasterWindowEndActInput, now: Date): Promise<void> {
  const p = await loadEndProposal(db, input.pariwarId, input.proposalId, false);
  await checkEndConfirmable(db, p, await loadWindow(db, input.pariwarId, p.windowId, false), input, now);
}

export interface ConfirmDisasterWindowEndResult {
  readonly window: PariwarDisasterWindowRow;
  readonly proposal: PariwarDisasterWindowEndProposalRow;
}

/**
 * Confirm an end proposal (the SECOND account). Under the window lock THEN the commit lock (N5), at ONE `at`: re-check; mark the
 * proposal confirmed FIRST (the 0240 `pariwar_disaster_windows_end_check` trigger needs it — the order is load-bearing), THEN close
 * the window: past its `expires_at` but still open ⇒ `expired` at `expires_at` (⛔ a holder or a note); else `ended_early` now with
 * `ended_by_actor_id` = the CONFIRMER (the closing act's actor) and `end_note` = the proposer's reason. Emits `disaster.ended`
 * carrying both (`ended_by`, `end_proposed_by`).
 */
export async function confirmDisasterWindowEnd(db: Db, input: DisasterWindowEndActInput): Promise<ConfirmDisasterWindowEndResult> {
  await lockWindow(db, input.pariwarId);
  await lockDisasterCommit(db, input.pariwarId);
  const at = await readClockNow(db);
  const p = await loadEndProposal(db, input.pariwarId, input.proposalId, true);
  const w = await loadWindow(db, input.pariwarId, p.windowId, true);
  const display = await checkEndConfirmable(db, p, w, input, at);
  const [proposal] = await db
    .update(pariwarDisasterWindowEndProposals)
    .set({ confirmedByActorId: input.actorId, confirmedByDisplay: display, confirmedAt: at })
    .where(and(eq(pariwarDisasterWindowEndProposals.pariwarId, input.pariwarId), eq(pariwarDisasterWindowEndProposals.proposalId, p.proposalId)))
    .returning();
  if (!proposal) throw new Error('[disaster-window] confirm end: proposal UPDATE returned no row');
  const expired = w.expiresAt.getTime() <= at.getTime();
  const set = expired
    ? { endedAt: w.expiresAt, endReason: 'expired' as const, endedByActorId: null, endNote: null }
    : { endedAt: at, endReason: 'ended_early' as const, endedByActorId: input.actorId, endNote: p.reason };
  const [row] = await db
    .update(pariwarDisasterWindows)
    .set(set)
    .where(and(eq(pariwarDisasterWindows.pariwarId, input.pariwarId), eq(pariwarDisasterWindows.windowId, w.windowId)))
    .returning();
  if (!row) throw new Error('[disaster-window] confirm end: window UPDATE returned no row');
  await emitEnded(db, input.actorId, {
    window_id: row.windowId,
    pariwar_id: input.pariwarId,
    end_reason: set.endReason,
    ended_at: set.endedAt.toISOString(),
    ended_by: set.endedByActorId,
    end_proposed_by: expired ? null : p.proposedByActorId,
    superseded_by_window_id: null,
  });
  return { window: row, proposal };
}

async function checkEndWithdrawable(
  db: Db,
  p: PariwarDisasterWindowEndProposalRow,
  w: PariwarDisasterWindowRow,
  input: DisasterWindowEndActInput,
): Promise<string> {
  if (!isOpenEndProposal(p)) throw new DisasterWindowEndProposalNotOpenError(p.proposalId);
  checkEndable(w);
  await requireCarrier(db, input.actorId, input.pariwarId);
  return requireDisplay(input.actorId, input.actorDisplay);
}

/** Pre-check for an end withdrawal: an open proposal (a stale one may still be withdrawn), the window still endable, a carrier. */
export async function assertEndWithdrawable(db: Db, input: DisasterWindowEndActInput): Promise<void> {
  const p = await loadEndProposal(db, input.pariwarId, input.proposalId, false);
  await checkEndWithdrawable(db, p, await loadWindow(db, input.pariwarId, p.windowId, false), input);
}

/** Withdraw an open end proposal — any carrier of the Pariwar, the proposer included. Audit-only (⛔ event). */
export async function withdrawDisasterWindowEnd(
  db: Db,
  input: DisasterWindowEndActInput,
): Promise<PariwarDisasterWindowEndProposalRow> {
  await lockWindow(db, input.pariwarId);
  const at = await readClockNow(db);
  const p = await loadEndProposal(db, input.pariwarId, input.proposalId, true);
  const w = await loadWindow(db, input.pariwarId, p.windowId, false);
  const display = await checkEndWithdrawable(db, p, w, input);
  const [row] = await db
    .update(pariwarDisasterWindowEndProposals)
    .set({ withdrawnAt: at, withdrawReason: 'withdrawn', withdrawnByActorId: input.actorId, withdrawnByDisplay: display })
    .where(and(eq(pariwarDisasterWindowEndProposals.pariwarId, input.pariwarId), eq(pariwarDisasterWindowEndProposals.proposalId, p.proposalId)))
    .returning();
  if (!row) throw new Error('[disaster-window] withdraw end: UPDATE returned no row');
  return row;
}
