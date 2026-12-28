// The effective-dated fixed-amount schedule — resolver + write paths. Story 7.5 (Task 2;
// AC1/AC3/AC4/AC5).
//
// The per-Pariwar `fixed_amount` schedule that RETIRES the boot-time POOL_SPAWN_FIXED_AMOUNT_INR
// env constant. Three surfaces:
//   · getEffectiveFixedAmount — the change_type-BLIND window resolver (mirrors getEffectiveTc). The
//     spawn saga reads it at the cycle-freeze committed_at, so each pool snapshots the amount in
//     force at the moment the cycle froze — deterministic + replay-safe.
//   · scheduleStandardChange — the 90-day-notice write (effective_from >= now()+90d, evaluated
//     against DB-authoritative now() — D6; no attestation; change_type='standard').
//   · applyEmergencyOverride — the emergency write (NO notice floor; change_type='emergency') that
//     ALSO writes an immutable Emergency Adjustment Record atomically (D3) — the schedule row and
//     its attestation are written together or not at all.
//
// ── Governance posture (D3) — equivalent to R9, WITHOUT the R9 voting lifecycle ──
// The emergency path records a step-up-gated trustee attestation and is auditable — the governance
// posture is EQUIVALENT to R9. It is deliberately NOT the R9 voting lifecycle (no session, no
// quorum, no per-vote encrypted rationale): a recorded, attestable sign-off, not a vote. Do NOT
// pull the R9 session/vote/quorum subsystem in here.
//
// ── Transaction contract (the terms-and-conditions/write.ts precedent) ─────────
// These accessors run their statements DIRECTLY on the passed `db` and do NOT open their own
// transaction. Atomicity — the standard/emergency close-prior-head + insert-new-head, and the
// emergency schedule-row + attestation pair — comes from the CALLER's transaction, which is
// MANDATORY anyway: RLS scope (SET LOCAL app.pariwar_id) is transaction-scoped, so any scoped
// caller is already inside a transaction (withPariwarScope opens it on the route/worker path; the
// per-test harness opens it in tests).
//
// ── Support-category-token-free (Story 7.5 Task 2; [[project_pool_primitive_substrate]]) ──
// This module is auto-scanned by the pool-support-category-invariant gate's recursive pool/ walk —
// it carries NO hardcoded support-category string branches (it never inspects support_category at all;
// the amount schedule is category-agnostic). v2 `_daan` activation stays a config change, not an edit here.

import { and, asc, desc, eq, gt, gte, inArray, isNull, lt, lte, ne, or, sql } from 'drizzle-orm';

import { clampLimit } from '../pagination.js';
import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { cycleFreezeCommits } from '../schema/cycle_freeze_commits.js';
import { pariwarPassport } from '../schema/pariwar_passport.js';
import {
  type PoolFixedAmountEmergencyAttestationRow,
  type PoolFixedAmountPanelMember,
  poolFixedAmountEmergencyAttestations,
} from '../schema/pool_fixed_amount_emergency_attestations.js';
import {
  type PoolFixedAmountScheduleRow,
  poolFixedAmountSchedule,
} from '../schema/pool_fixed_amount_schedule.js';
import { pools } from '../schema/pools.js';
import {
  PoolFixedAmountAttestationRequiredError,
  PoolFixedAmountEmergencyBackdatedBeforeHeadError,
  PoolFixedAmountInvalidError,
  PoolFixedAmountNoticeTooShortError,
  PoolFixedAmountNotConfiguredError,
  PoolFixedAmountPanelDuplicateActorError,
  PoolFixedAmountPanelTooSmallError,
  PoolFixedAmountReasonRequiredError,
  PoolFixedAmountVersionConflictError,
  isFixedAmountUniqueViolation,
} from './errors.js';

// ── The window resolver — PURE core + DB shell (the getEffectiveTc precedent) ──

/** The notice floor, in days (D6). 90 calendar days = the standard-change cooling-off.
 *  ⛔ Decision `2026-08-16-124` clause 1 (Story 7.11) — 90, SUPERSEDING the 60 days of Decision
 *  `2026-08-16-123` clause 6, which itself replaced the original 365. 90 is the smallest floor at
 *  which UX-DR25's Month-3 member-card stage can fire for a minimum-notice change (three calendar
 *  months = 90-92 days), so the four-stage transition is a POLICY guarantee, not trustee practice.
 *  ⛔ This is the SINGLE source of the floor — no second literal, no per-caller override. */
export const FIXED_AMOUNT_NOTICE_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Guard-rail ceiling on `fixed_amount` (1 crore INR) — review hardening. Mirrors the retired
 * `MAX_POOL_SPAWN_FIXED_AMOUNT_INR` boot-time guard: a misconfigured/fat-fingered trustee input (an
 * extra zero) must not silently snapshot an absurd per-pool contribution. Applies to BOTH write
 * paths (standard and emergency) — the emergency path bypasses the 90-day notice floor, never the
 * amount sanity bound.
 */
export const MAX_POOL_FIXED_AMOUNT_INR = 10_000_000;

/** Minimum distinct-actor size of an emergency attesting panel (review hardening) — a lone actor is
 *  not a "panel"; it lets a single admin be their own sole attester, undercutting the R9-equivalent
 *  governance posture (D3).
 *
 *  ── ✅ THE COMPOUND DEFERRAL IS CLOSED. Both halves. ─────────────────────────────────────────────
 *    · ✅ THE RBAC GEO-SCOPE RESOLVER HALF — delivered by Story 1.18 (ADR-0038). A grant held at a
 *      broader geographic node can authorize a narrower target wherever a tree is published.
 *    · ✅ THE TRUSTEE-DIRECTORY HALF — **CLOSED BY EDIT** at Story 10.13
 *      ([[feedback_closure_language_precision]]): not deferred again, not re-pointed. Decision
 *      `2026-08-16-123` clause 2 (Q2.1 option (a)) rules that an eligible emergency attestor IS
 *      "an actor holding `pool.fixed_amount_emergency` at this Pariwar", and
 *      `assertFixedAmountPanelAuthorized` (pool/fixed-amount-panel.ts) enforces it server-side inside
 *      the scope transaction with a typed, audited refusal. ⛔ NO trustee_directory table was built,
 *      and none is needed: the key IS the credential, the `claim.r9_vote` / `claim.appeal_vote`
 *      precedent made a third instance.
 *
 *  ── ⛔ THIS CONSTANT IS A FLOOR AND IT IS **NOT** THE DEED QUORUM ────────────────────────────────
 *  Decision `2026-08-16-123` clauses 4-5 (Q3, ruled expressly). Trust Deed **Clause 19(b)** sets Board
 *  quorum at *"one-half of the Trustees then in office, or two, whichever is HIGHER"*. This value is
 *  that formula's LOWER bound — it is the `two`, never the `one-half`.
 *  The Panel ruled the emergency path does NOT additionally check the Deed quorum, and recorded WHY:
 *  the system holds no roster of "the Trustees then in office" distinct from grant-holders, so
 *  "one-half" is UNCOMPUTABLE without inventing the very trustee directory the epic forbids.
 *  ⛔ Approximating it as ⌈half of current key-holders⌉ was put to the Panel and EXPRESSLY REJECTED:
 *  it would make a governance quorum a function of GRANT ISSUANCE, so revoking a grant would LOWER the
 *  quorum, and it would redefine "Trustees then in office" as "current key holders", which the Deed
 *  does not say. ⛔ Do not re-raise Clause 19(b) here as an unnoticed gap; it was noticed and ruled.
 *  ⛔ Story 1.18 changed no value here, and neither did Story 10.13. */
export const POOL_FIXED_AMOUNT_MIN_PANEL_SIZE = 2;

/** The minimal window fields the pure selector reasons over (a schedule row provides them all). */
interface FixedAmountWindow {
  readonly effectiveFrom: Date;
  readonly effectiveUntil: Date | null;
  readonly version: number;
}

/**
 * PURE window selection (DB-free, unit-testable — the boundary semantics ARE the contract). The single
 * row whose effective window contains `asOf` — `effective_from <= asOf AND (effective_until IS NULL OR
 * asOf < effective_until)` — newest `effective_from` (then highest `version`) when several match.
 * `effective_from` INCLUSIVE, `effective_until` EXCLUSIVE. Returns `null` when none is effective.
 * change_type-BLIND (AC5). The DB resolver fetches the (small) per-Pariwar row set and delegates here,
 * so replay is a pure function of the immutable rows + the explicit `asOf`, never a SQL clock read.
 */
export function selectEffectiveFixedAmountRow<T extends FixedAmountWindow>(
  rows: readonly T[],
  asOf: Date,
): T | null {
  const t = asOf.getTime();
  let best: T | null = null;
  for (const row of rows) {
    const from = row.effectiveFrom.getTime();
    const until = row.effectiveUntil === null ? null : row.effectiveUntil.getTime();
    const inWindow = from <= t && (until === null || t < until);
    if (!inWindow) continue;
    if (
      best === null ||
      from > best.effectiveFrom.getTime() ||
      (from === best.effectiveFrom.getTime() && row.version > best.version)
    ) {
      best = row;
    }
  }
  return best;
}

/** PURE 90-day-notice check (DB-free, unit-testable): `effectiveFrom >= dbNow + 90 days`. `dbNow`
 *  MUST be the DB-authoritative instant (§1.11/D6 — the write path sources it from `SELECT now()`),
 *  never a JS clock, so a hostile trustee cannot shrink the cooling-off window via an app-server clock. */
export function meetsNoticeFloor(effectiveFrom: Date, dbNow: Date): boolean {
  return effectiveFrom.getTime() >= dbNow.getTime() + FIXED_AMOUNT_NOTICE_DAYS * DAY_MS;
}

/** PURE emergency-backdating check (DB-free, unit-testable): an emergency `effectiveFrom` may not
 *  precede the `effectiveFrom` of the amount **currently IN FORCE**.
 *
 *  Decision `2026-08-16-124` clause 6 (Q1 option (b)), as clarified by Decision `2026-08-16-125`.
 *
 *  ⚠ **"In force", NOT "the open head".** Those differ whenever a standard change is scheduled ahead:
 *  the future-dated row becomes the open-ended head while the PRIOR row is still the amount in force.
 *  Binding to the open-ended row would forbid an emergency from firing at all while a planned change
 *  pends — which would gut the emergency mechanism that clause 8 preserves, and would reject the write
 *  `closeOpenHead`'s `max(...)` clamp exists to handle. Binding to the amount IN FORCE gives clause 6
 *  the effect its own stated reason asks for: an emergency cannot reach BEHIND an amount a committed
 *  cycle-freeze may already have resolved against (7.5's replay concern), while an emergency
 *  SUPERSEDING a pending future change stays legal.
 *
 *  ⚠ A BACKDATING bound, NOT a notice floor — the emergency path still bypasses the 90-day notice
 *  entirely (clause 8). Do not describe it as a notice floor.
 *
 *  ⛔ VACUOUS AT GENESIS: `inForceEffectiveFrom === null` (no amount in force at `dbNow`) accepts,
 *  because there is nothing to reach behind.
 *
 *  ⛔ Option (d) — a bound at the latest `cycle_freeze_commits.committed_at` — is tighter in intent
 *  and was deliberately NOT taken: it would couple this write path to cycle-freeze state. */
export function meetsEmergencyBackdatingFloor(
  effectiveFrom: Date,
  inForceEffectiveFrom: Date | null,
): boolean {
  if (inForceEffectiveFrom === null) return true;
  return effectiveFrom.getTime() >= inForceEffectiveFrom.getTime();
}

/** Read the DB-authoritative `now()` (§1.11) — the single sanctioned "now" for the write floor + the
 *  admin "effective now" default. */
async function dbNow(db: Db): Promise<Date> {
  const res = await db.execute<{ now: unknown }>(sql`SELECT now() AS now`);
  const row = res.rows[0] as { now: unknown } | undefined;
  if (!row) throw new Error('[fixed-amount] SELECT now() returned no row — check session');
  // drizzle's raw execute may hand back the timestamptz as a Date OR an ISO string depending on the
  // driver's type-parser wiring — coerce to a Date either way (DB-authoritative instant, §1.11).
  return row.now instanceof Date ? row.now : new Date(row.now as string);
}

/**
 * ⭐ Story 10.13 (AC4) — the DB-authoritative `now()` (§1.11), exported so a READ surface can pin ONE
 * instant across several schedule reads.
 *
 * The admin view resolves "effective now" AND "next not yet in force" from the same table; those two
 * predicates partition the schedule at `asOf`, so reading them at two different instants could show
 * the same entry as BOTH or as NEITHER. Sourcing the instant once and passing it to both closes that.
 * ⛔ Never a JS `new Date()` — the same §1.11 rule that governs the write floor governs this read,
 * because a trustee-controllable app clock must not decide what counts as "already in force".
 */
export async function readDbNow(db: Db): Promise<Date> {
  return dbNow(db);
}

/**
 * The single schedule row effective at `asOf`. `asOf` defaults to DB `now()` (DB-authoritative,
 * §1.11), but the SPAWN path MUST pass `committed_at` explicitly so the snapshot is the amount
 * effective at the cycle-freeze instant, never a clock read. Returns `null` when no row is effective
 * (the admin GET renders "not configured"; the spawn path's throwing wrapper turns it into
 * PoolFixedAmountNotConfiguredError).
 *
 * Filters the window predicate IN SQL (`effective_from <= asOf AND (effective_until IS NULL OR asOf <
 * effective_until)`, `ORDER BY effective_from DESC, version DESC LIMIT 1`) rather than pulling the
 * Pariwar's full schedule history into JS — the hot spawn-time path stays O(1) rows regardless of how
 * many changes a Pariwar has accumulated over its lifetime. The window is non-overlapping by
 * construction (the partial-unique open-head index + `insertNewHead`'s close-then-insert mechanic), so
 * SQL-side filtering yields the identical result the pure {@link selectEffectiveFixedAmountRow}
 * selector would over the full row set — that selector stays exported + unit-tested as the boundary-
 * semantics CONTRACT (DB-free), even though the DB shell no longer routes through it.
 */
export async function resolveEffectiveFixedAmountRow(
  db: Db,
  pariwarId: PariwarId,
  asOf?: Date,
): Promise<PoolFixedAmountScheduleRow | null> {
  const at = asOf ?? (await dbNow(db));
  const rows = await db
    .select()
    .from(poolFixedAmountSchedule)
    .where(
      and(
        eq(poolFixedAmountSchedule.pariwarId, pariwarId),
        lte(poolFixedAmountSchedule.effectiveFrom, at),
        or(isNull(poolFixedAmountSchedule.effectiveUntil), gt(poolFixedAmountSchedule.effectiveUntil, at)),
      ),
    )
    .orderBy(desc(poolFixedAmountSchedule.effectiveFrom), desc(poolFixedAmountSchedule.version))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * The effective `fixed_amount` (whole INR) at `asOf` — the SPAWN consumer entry point.
 * @throws PoolFixedAmountNotConfiguredError when no schedule entry is effective (fail loud — the
 *         PoolNameListExhaustedError philosophy; NOT a silent default). The saga passes
 *         `committed_at` as `asOf`; do NOT rely on the now() default on the spawn path.
 */
export async function getEffectiveFixedAmount(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
): Promise<number> {
  const row = await resolveEffectiveFixedAmountRow(db, pariwarId, asOf);
  if (!row) {
    throw new PoolFixedAmountNotConfiguredError(pariwarId, asOf.toISOString());
  }
  return row.fixedAmount;
}

/**
 * The NEXT scheduled fixed-amount change that has not yet taken effect at `asOf`. Returns the
 * earliest-starting row whose `effective_from` is strictly in the FUTURE (`effective_from > asOf`),
 * ordered `effective_from ASC, version ASC`; `null` when no future change is scheduled. Two consumers:
 * the trustee's setter view (`upcoming`, read at DB now() with no options) and the member's My Pool
 * card (Story 8.15 — read as of `max(committed_at, now)` with `excludeAmount`, feeding the staged
 * transition copy; Review round 2 RD1 — read as of `committed_at` alone, a row already in force could
 * be returned here and hide the real future change behind it). DISPLAY context only; a pool's amount stays its SNAPSHOTTED `fixed_amount`
 * (8.2 D3), never this future value.
 *
 * ⛔ A MOOT row is never upcoming (Story 8.15 AC2). `closeOpenHead` can leave a ZERO-WIDTH window
 * (`effective_until = effective_from`) — a pending change superseded before it took effect — which can
 * never be in force. Returning it told a member about a change the trustees had cancelled. The
 * conjunct `effective_until IS NULL OR effective_until > effective_from` excludes it; the admin
 * `schedule` LIST still shows it (history, correct).
 *
 * `excludeAmount` (Story 8.15 D6): skip rows carrying this amount — a "change" to the amount the
 * pool already holds is no change for its member. ⚠ It is applied IN THE WHERE CLAUSE, never as a
 * post-filter: the read is `LIMIT 1`, so a post-filter would let a nearer same-amount row HIDE a later
 * real change and suppress its notice.
 *
 * This is deliberately DISTINCT from {@link resolveEffectiveFixedAmountRow} (the row effective NOW):
 * a read surface needs to look FORWARD, not resolve the current window. Per-Pariwar (the schedule is
 * a Pariwar-level record, not per-pool); RLS-scoped by the caller. O(1) rows (`ORDER BY … LIMIT 1`).
 * change_type-BLIND: the returned row carries `changeType` for the caller to read.
 */
export async function resolveUpcomingFixedAmountChange(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
  options: { readonly excludeAmount?: number } = {},
): Promise<PoolFixedAmountScheduleRow | null> {
  const rows = await db
    .select()
    .from(poolFixedAmountSchedule)
    .where(
      and(
        eq(poolFixedAmountSchedule.pariwarId, pariwarId),
        gt(poolFixedAmountSchedule.effectiveFrom, asOf),
        or(
          isNull(poolFixedAmountSchedule.effectiveUntil),
          gt(poolFixedAmountSchedule.effectiveUntil, poolFixedAmountSchedule.effectiveFrom),
        ),
        options.excludeAmount === undefined
          ? undefined
          : ne(poolFixedAmountSchedule.fixedAmount, options.excludeAmount),
      ),
    )
    .orderBy(asc(poolFixedAmountSchedule.effectiveFrom), asc(poolFixedAmountSchedule.version))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * ⭐ Story 8.15 D5 — is the live pool the FIRST cycle committed under a changed amount? Feeds the My
 * Pool card's `first_cycle` note ("the new contribution starts with this cycle"). `true` iff ALL of:
 *
 *  1. The row in force at the pool's `committedAt` (F, by {@link resolveEffectiveFixedAmountRow}) exists
 *     and carries `poolFixedAmount`. ⚠ The SNAPSHOT GUARD: no FK links a pool to its schedule row, and a
 *     BACKDATED emergency (`effective_from ≤ committed_at`, legal under `-125` cl.1) written after the
 *     spawn makes F the emergency while the pool still holds the old amount — without this, a member on
 *     a ₹500 pool would be told a new contribution starts with it. `pools.fixed_amount` is the only fact.
 *  2. The row in force just before F (`F.effectiveFrom − 1ms`, same resolver — zero-width rows never
 *     match, so a moot row is never the predecessor) exists and carries a DIFFERENT amount. Genesis and
 *     a same-amount change → false.
 *  3. NO pool of the Pariwar HOLDING `poolFixedAmount` belongs to a cycle committed in
 *     `[F.effectiveFrom, committedAt)`. ⚠ POOLS, ⛔ never a bare `cycle_freeze_commits` count: a
 *     zero-claim commit is writable and spawns no pool, and counting it would suppress the note before
 *     any member paid the new amount. Pools of the SAME cycle all share `committedAt` (excluded by the
 *     half-open range), so they are all "first". ⚠ The AMOUNT condition is load-bearing (Review P1): a
 *     BACKDATED emergency makes F start BEFORE a pool that was spawned — and still holds — the old amount;
 *     without it that old-amount pool would count as "an earlier pool at the new amount" and the first
 *     pool that really is at it would get no note (Decision `-383`: the first pool at the new amount
 *     carries it). In the ordinary case every pool in the range already holds F's amount.
 *
 * change_type-BLIND: an emergency F gets the note too (Decision `2026-10-22-383`, PQ1 = B — a plain fact
 * after the change). ⚠ Known residue (Review P2 — NOT emergency-only): the predecessor is read from the
 * SCHEDULE, not from the member's previous pool, so it may not be the amount the member last paid — e.g.
 * two standard rows with no pool between them (700 from Jan 1, back to 500 from Jan 10; the next pool
 * holds 500 and still gets the note). RLS-scoped by the caller (both tables).
 * Three O(1)-row reads; runs inside the caller's scope transaction.
 */
export async function resolveFirstCycleUnderAmount(
  db: Db,
  pariwarId: PariwarId,
  input: { readonly committedAt: Date; readonly poolFixedAmount: number },
): Promise<boolean> {
  const inForce = await resolveEffectiveFixedAmountRow(db, pariwarId, input.committedAt);
  if (inForce === null || inForce.fixedAmount !== input.poolFixedAmount) return false;
  const predecessor = await resolveEffectiveFixedAmountRow(
    db,
    pariwarId,
    new Date(inForce.effectiveFrom.getTime() - 1),
  );
  if (predecessor === null || predecessor.fixedAmount === inForce.fixedAmount) return false;
  const earlier = await db
    .select({ poolId: pools.poolId })
    .from(pools)
    .innerJoin(cycleFreezeCommits, eq(pools.cycleId, cycleFreezeCommits.commitId))
    .where(
      and(
        eq(pools.pariwarId, pariwarId),
        eq(cycleFreezeCommits.pariwarId, pariwarId),
        eq(pools.fixedAmount, input.poolFixedAmount),
        gte(cycleFreezeCommits.committedAt, inForce.effectiveFrom),
        lt(cycleFreezeCommits.committedAt, input.committedAt),
      ),
    )
    .limit(1);
  return earlier.length === 0;
}

// ── head-read helpers (the T&C latestTcVersion / currentOpenTcVersion precedent) ──

/** The latest row by `version` REGARDLESS of window — the head the write path bumps
 *  (`(latest?.version ?? 0) + 1`). Not the effective resolver. */
async function latestScheduleVersion(db: Db, pariwarId: PariwarId): Promise<number> {
  const rows = await db
    .select({ version: poolFixedAmountSchedule.version })
    .from(poolFixedAmountSchedule)
    .where(eq(poolFixedAmountSchedule.pariwarId, pariwarId))
    .orderBy(desc(poolFixedAmountSchedule.version))
    .limit(1);
  return rows[0]?.version ?? 0;
}

/**
 * Close whichever row(s) would otherwise OVERLAP the new open-ended head starting at
 * `newEffectiveFrom`. At-most-one open head (partial-unique index) going in, and at-most-one row is
 * ever effective at a single instant coming in (the schedule's non-overlapping-windows invariant), so
 * this touches 0, 1, or 2 rows; a genesis write touches 0. MUST run BEFORE inserting the new open head
 * so the partial-unique constraint is never transiently violated.
 *
 * Two DISTINCT rows can need closing, and they are the SAME row only in the ordinary case:
 *
 * 1. **The row actually EFFECTIVE AT `newEffectiveFrom`** (found the same way
 *    {@link resolveEffectiveFixedAmountRow} would, as-of `newEffectiveFrom`) — clamped to
 *    `effective_until = newEffectiveFrom`. This is the row the new head actually abuts. In the
 *    ordinary case (no pending future change) this IS the current open head, and clamping it to
 *    `newEffectiveFrom` is safe because both write paths guarantee `newEffectiveFrom >=` this row's
 *    own `effective_from` (the 90-day notice floor / the emergency backdating bound) — never inverted.
 * 2. **The literal CURRENT OPEN HEAD** (`effective_until IS NULL`), if it is a DIFFERENT row — only
 *    possible when a standard change is already scheduled ahead (the open head is FUTURE-dated) and
 *    this write reaches behind it. Closed at its OWN `effective_from` — a zero-width,
 *    permanently-unreachable window (`effective_from === effective_until` can never satisfy
 *    `from <= asOf < until`) — moot but well-formed, never inverted (review hardening, carried
 *    forward). This is `max(newEffectiveFrom, openHead.effectiveFrom)`'s original purpose, restated
 *    as a distinct case rather than folded into (1)'s clamp.
 *
 * Before this split (Story 7.11 review D3), only (2) was closed: a backdated emergency reaching
 * BEHIND a pending future change left row (1)'s `effective_until` pointing at the now-mooted future
 * head — an overlapping, stale window on the audit trail (`listFixedAmountSchedule`) even though
 * point-in-time resolution self-healed via the `effective_from DESC` tie-break. Doing both restores
 * the non-overlapping-windows invariant {@link resolveEffectiveFixedAmountRow}'s own doc comment
 * already claims. Applies equally to `scheduleStandardChange` (a second standard change can also be
 * scheduled to land before an already-scheduled further-out one) — this is the shared mechanic.
 */
async function closeOpenHead(db: Db, pariwarId: PariwarId, newEffectiveFrom: Date): Promise<void> {
  // (1) the row effective AT newEffectiveFrom — same predicate as resolveEffectiveFixedAmountRow.
  const inForceRows = await db
    .select({
      version: poolFixedAmountSchedule.version,
      effectiveUntil: poolFixedAmountSchedule.effectiveUntil,
    })
    .from(poolFixedAmountSchedule)
    .where(
      and(
        eq(poolFixedAmountSchedule.pariwarId, pariwarId),
        lte(poolFixedAmountSchedule.effectiveFrom, newEffectiveFrom),
        or(
          isNull(poolFixedAmountSchedule.effectiveUntil),
          gt(poolFixedAmountSchedule.effectiveUntil, newEffectiveFrom),
        ),
      ),
    )
    .orderBy(desc(poolFixedAmountSchedule.effectiveFrom), desc(poolFixedAmountSchedule.version))
    .limit(1);
  const inForceRow = inForceRows[0] ?? null;
  if (inForceRow) {
    await db
      .update(poolFixedAmountSchedule)
      .set({ effectiveUntil: newEffectiveFrom })
      .where(
        and(
          eq(poolFixedAmountSchedule.pariwarId, pariwarId),
          eq(poolFixedAmountSchedule.version, inForceRow.version),
        ),
      );
  }

  // (2) the literal current open head, only if it's a DIFFERENT row from (1).
  const openRows = await db
    .select({
      version: poolFixedAmountSchedule.version,
      effectiveFrom: poolFixedAmountSchedule.effectiveFrom,
    })
    .from(poolFixedAmountSchedule)
    .where(
      and(
        eq(poolFixedAmountSchedule.pariwarId, pariwarId),
        isNull(poolFixedAmountSchedule.effectiveUntil),
      ),
    )
    .limit(1);
  const openRow = openRows[0] ?? null;
  if (openRow && openRow.version !== inForceRow?.version) {
    await db
      .update(poolFixedAmountSchedule)
      .set({ effectiveUntil: openRow.effectiveFrom })
      .where(
        and(
          eq(poolFixedAmountSchedule.pariwarId, pariwarId),
          eq(poolFixedAmountSchedule.version, openRow.version),
        ),
      );
  }
}

/** Validate a `fixed_amount`: a strictly-positive integer within the guard-rail ceiling
 *  ({@link MAX_POOL_FIXED_AMOUNT_INR}). Applies to every write path (standard, emergency, first). */
function assertPositiveAmount(fixedAmount: number): void {
  if (!Number.isInteger(fixedAmount) || fixedAmount <= 0 || fixedAmount > MAX_POOL_FIXED_AMOUNT_INR) {
    throw new PoolFixedAmountInvalidError(fixedAmount);
  }
}

// ── scheduleStandardChange (AC1) ──────────────────────────────────────────────

export interface ScheduleStandardChangeInput {
  readonly pariwarId: PariwarId;
  /**
   * The NEWEST version in the schedule the caller was shown, or `null` for *"I believe there is no schedule yet"* (Story 11b.24;
   * `2026-12-26-668`). REQUIRED: an omission is a compile error, ⛔ never an unguarded write. ⚠ The newest version, ⛔ not the one
   * in force: they differ whenever a change is scheduled ahead.
   */
  readonly expectedVersion: number | null;
  /** New amount (whole INR, strictly positive). */
  readonly fixedAmount: number;
  /** When the change comes into force — MUST be >= DB now() + 90 days (the 90-day notice). */
  readonly effectiveFrom: Date;
  /** The trustee/actor writing the change (snapshotted in created_by_actor). */
  readonly actorId: string;
  /** ⚠ The route passes ⛔ NOTHING here and the column stays NULL: its audit line is written AFTER the commit
   *  (`schema/pool_fixed_amount_schedule.ts` records it). ⛔ Never pass a made-up id: NULL claims nothing. */
  readonly auditId?: string | null;
}

/**
 * Append a STANDARD (90-day-notice) fixed-amount change. Validates the +90-day floor against
 * DB-authoritative `now()` (D6 — SQL-side comparison, NEVER a JS `Date`), and a positive integer
 * amount; allocates the next monotonic `version`; closes the prior open-ended head then inserts the
 * new open head; `change_type='standard'`.
 *
 * @throws PoolFixedAmountNoticeTooShortError on the floor violation.
 * @throws PoolFixedAmountInvalidError on a non-positive/non-integer amount.
 * @throws PoolFixedAmountVersionConflictError when `expectedVersion` is not the newest version (or on a 23505 race).
 */
export async function scheduleStandardChange(
  db: Db,
  input: ScheduleStandardChangeInput,
): Promise<PoolFixedAmountScheduleRow> {
  assertPositiveAmount(input.fixedAmount);

  // DB-authoritative 90-day floor (D6). A trustee-controllable app-server clock would let a hostile
  // trustee shrink the cooling-off window (architecture L1311), so the floor is evaluated against the
  // DB's `now()` (sourced here), never a JS `new Date()`. The comparison itself is the pure helper.
  const now = await dbNow(db);
  if (!meetsNoticeFloor(input.effectiveFrom, now)) {
    throw new PoolFixedAmountNoticeTooShortError(input.effectiveFrom.toISOString());
  }

  const actualVersion = await lockAndAssertExpectedVersion(db, input.pariwarId, input.expectedVersion);

  return insertNewHead(db, {
    pariwarId: input.pariwarId,
    expectedVersion: input.expectedVersion,
    actualVersion,
    fixedAmount: input.fixedAmount,
    effectiveFrom: input.effectiveFrom,
    changeType: 'standard',
    actorId: input.actorId,
    auditId: input.auditId ?? null,
  });
}

// ── applyEmergencyOverride (AC3, AC4) ─────────────────────────────────────────

export interface ApplyEmergencyOverrideInput {
  readonly pariwarId: PariwarId;
  /**
   * The NEWEST version in the schedule the caller was shown, or `null` for *"I believe there is no schedule yet"* (Story 11b.24;
   * `2026-12-26-668`). REQUIRED: an omission is a compile error, ⛔ never an unguarded write. ⚠ The newest version, ⛔ not the one
   * in force: they differ whenever a change is scheduled ahead.
   */
  readonly expectedVersion: number | null;
  /** New amount (whole INR, strictly positive). */
  readonly fixedAmount: number;
  /** When the change comes into force — MAY be <= now() (the 90-day notice floor does NOT apply).
   *  ⛔ BOUNDED BELOW since Decision `2026-08-16-124` clause 6 (Q1 option (b)), as clarified by
   *  `2026-08-16-125`: it may NOT precede the `effective_from` of the amount currently IN FORCE.
   *  ⚠ Not the open-ended head — an emergency superseding a PENDING future change is still legal.
   *  That is a backdating bound, not a notice floor. */
  readonly effectiveFrom: Date;
  /** Policy/operational justification ONLY — never member-specific (D3). Non-empty. */
  readonly documentedReason: string;
  /** The attesting trustee panel COMPOSITION — non-empty roster of {actor_id, actor_display}.
   *  ⚠ Story 10.13: every member's ELIGIBILITY is asserted by the CALLER before this point
   *  (`assertFixedAmountPanelAuthorized`), because the check needs the scope tx's raw client and this
   *  accessor takes a Drizzle `Db`. The guards below stay ARITHMETIC by design — eligibility is an
   *  additional predicate at the caller, never a replacement for these. */
  readonly panel: readonly PoolFixedAmountPanelMember[];
  /** The attesting actor + resolved R5 display snapshot (fail-closed on a missing display upstream). */
  readonly attestedByActor: string;
  readonly attestedDisplay: string;
  /** ⚠ The route passes ⛔ NOTHING here and the column stays NULL: its audit line is written AFTER the commit
   *  (`schema/pool_fixed_amount_schedule.ts` records it). ⛔ Never pass a made-up id: NULL claims nothing. */
  readonly auditId?: string | null;
}

export interface ApplyEmergencyOverrideResult {
  readonly schedule: PoolFixedAmountScheduleRow;
  readonly attestation: PoolFixedAmountEmergencyAttestationRow;
}

/**
 * Apply an EMERGENCY fixed-amount override in ONE (caller's) transaction: (a) the same
 * close-head + insert-new-head mechanics as the standard path but with NO notice floor and
 * `change_type='emergency'`; (b) the immutable Emergency Adjustment Record referencing the
 * just-written schedule `version`, denormalizing the amount, and recording the panel composition +
 * attestation metadata + documented reason. The schedule entry and its attestation are written
 * together or not at all — a `change_type:'emergency'` row without an attestation record is
 * impossible (the caller's tx rolls back both on any failure).
 *
 * @throws PoolFixedAmountReasonRequiredError on an empty documented_reason.
 * @throws PoolFixedAmountAttestationRequiredError on an empty panel.
 * @throws PoolFixedAmountPanelTooSmallError on a non-empty panel below {@link POOL_FIXED_AMOUNT_MIN_PANEL_SIZE}.
 * @throws PoolFixedAmountPanelDuplicateActorError when the same actor id appears more than once in the panel.
 * @throws PoolFixedAmountInvalidError on a non-positive/non-integer/over-ceiling amount.
 * @throws PoolFixedAmountEmergencyBackdatedBeforeHeadError when `effective_from` precedes the amount
 *         currently in force's.
 * @throws PoolFixedAmountVersionConflictError when `expectedVersion` is not the newest version (or on a 23505 race).
 */
export async function applyEmergencyOverride(
  db: Db,
  input: ApplyEmergencyOverrideInput,
): Promise<ApplyEmergencyOverrideResult> {
  assertPositiveAmount(input.fixedAmount);
  if (input.documentedReason.trim().length === 0) {
    throw new PoolFixedAmountReasonRequiredError();
  }
  if (input.panel.length === 0) {
    throw new PoolFixedAmountAttestationRequiredError();
  }
  if (input.panel.length < POOL_FIXED_AMOUNT_MIN_PANEL_SIZE) {
    throw new PoolFixedAmountPanelTooSmallError(input.panel.length, POOL_FIXED_AMOUNT_MIN_PANEL_SIZE);
  }
  if (new Set(input.panel.map((m) => m.actor_id)).size !== input.panel.length) {
    throw new PoolFixedAmountPanelDuplicateActorError();
  }

  // Serialize concurrent writers to THIS Pariwar's schedule BEFORE reading "the amount in force" for
  // the backdating-bound check below (Story 7.11 review D4). Without this, two concurrent emergency
  // overrides can each read a since-stale "in force" snapshot, both pass the bound check against it,
  // and the second commits behind an amount the first (already-committed) emergency put in force —
  // exactly what the bound exists to prevent. Transaction-scoped, auto-released at COMMIT/ROLLBACK;
  // mirrors the `pg_advisory_xact_lock(hashtext(...))` convention in degraded-mode/declarations.ts +
  // device-token/registration.ts (do NOT introduce a different hash function). `insertNewHead` below
  // re-acquires the same key, which is a harmless no-op re-lock within the same transaction.
  // ⭐ Story 11b.24 — the version check comes right after the lock and BEFORE the start-date rule: a page that is out of date must
  // be told so, ⛔ not that its date is wrong (the amount it was judged against is not the one the person saw).
  const actualVersion = await lockAndAssertExpectedVersion(db, input.pariwarId, input.expectedVersion);

  // The BACKDATING bound (Decision `2026-08-16-124` clause 6, as clarified by `2026-08-16-125`). NOT a
  // notice floor — the emergency path still bypasses the 90-day notice entirely — but it may not reach
  // behind the amount currently IN FORCE. ⚠ Deliberately NOT the open-ended head: a scheduled future
  // change is the open head while the PRIOR row is still in force, and binding there would block the
  // emergency path outright whenever a planned change pends. §1.11 — the instant is DB-authoritative,
  // never a JS clock, so a trustee-controllable app-server clock cannot shift the bound. Read AFTER the
  // lock above, so this is the freshest committed state any concurrent writer could have left behind.
  const emergencyNow = await dbNow(db);
  const inForce = await resolveEffectiveFixedAmountRow(db, input.pariwarId, emergencyNow);
  if (!meetsEmergencyBackdatingFloor(input.effectiveFrom, inForce?.effectiveFrom ?? null)) {
    // inForce is guaranteed non-null here: meetsEmergencyBackdatingFloor only rejects when
    // `inForceEffectiveFrom !== null` (its vacuous-at-genesis branch always accepts). Narrowed by a
    // real check, not an assertion, so a future edit to the predicate's contract fails loudly here
    // instead of resurfacing as an `undefined.toISOString()` crash (Story 7.11 review P2).
    if (!inForce) {
      throw new Error(
        '[applyEmergencyOverride] unreachable: meetsEmergencyBackdatingFloor rejected with no amount in force',
      );
    }
    throw new PoolFixedAmountEmergencyBackdatedBeforeHeadError(
      input.effectiveFrom.toISOString(),
      inForce.effectiveFrom.toISOString(),
    );
  }

  // (a) the emergency schedule entry — no NOTICE floor (AC4: effective_from may be <= now()).
  const schedule = await insertNewHead(db, {
    pariwarId: input.pariwarId,
    expectedVersion: input.expectedVersion,
    actualVersion,
    fixedAmount: input.fixedAmount,
    effectiveFrom: input.effectiveFrom,
    changeType: 'emergency',
    actorId: input.attestedByActor,
    auditId: input.auditId ?? null,
  });

  // (b) the immutable Emergency Adjustment Record — same tx (atomic pairing).
  let attestationRows: PoolFixedAmountEmergencyAttestationRow[];
  try {
    attestationRows = await db
      .insert(poolFixedAmountEmergencyAttestations)
      .values({
        pariwarId: input.pariwarId,
        scheduleVersion: schedule.version,
        fixedAmount: input.fixedAmount,
        panel: [...input.panel],
        attestedByActor: input.attestedByActor,
        attestedDisplay: input.attestedDisplay,
        documentedReason: input.documentedReason,
        auditId: input.auditId ?? null,
      })
      .returning();
  } catch (err) {
    if (isFixedAmountUniqueViolation(err)) {
      throw new PoolFixedAmountVersionConflictError(input.pariwarId, input.expectedVersion, actualVersion);
    }
    throw err;
  }
  const attestation = attestationRows[0];
  if (!attestation) {
    throw new Error('[applyEmergencyOverride] attestation insert returned no row — check session scope');
  }

  return { schedule, attestation };
}

// ── the shared head-insert mechanic ───────────────────────────────────────────

/**
 * Take the per-Pariwar lock, read the newest version, and refuse a caller whose page is out of date (Story 11b.24;
 * `2026-12-26-668`, applying `2026-09-05-201` cl.1-4 to this table). Returns the version read, `null` when there is no schedule.
 *
 * ⚠ The lock and the check are ⛔ NOT alternatives. The lock alone turns a collision into a queue: both writers succeed and the
 * second replaces a change its author never saw. The check alone races.
 */
async function lockAndAssertExpectedVersion(
  db: Db,
  pariwarId: PariwarId,
  expectedVersion: number | null,
): Promise<number | null> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pariwarId}))`);
  const latest = await latestScheduleVersion(db, pariwarId);
  const actualVersion = latest === 0 ? null : latest;
  if (expectedVersion !== actualVersion) {
    throw new PoolFixedAmountVersionConflictError(pariwarId, expectedVersion, actualVersion);
  }
  return actualVersion;
}

interface InsertNewHeadInput {
  readonly pariwarId: PariwarId;
  /** Both only for the conflict a 23505 becomes: after one, the transaction is aborted and nothing can be read again. */
  readonly expectedVersion: number | null;
  readonly actualVersion: number | null;
  readonly fixedAmount: number;
  readonly effectiveFrom: Date;
  readonly changeType: 'standard' | 'emergency';
  readonly actorId: string;
  readonly auditId: string | null;
}

/** Allocate the next version, close the prior open head, insert the new open head. Shared by both
 *  write paths (they differ only in the floor check + change_type + the emergency attestation). */
async function insertNewHead(
  db: Db,
  input: InsertNewHeadInput,
): Promise<PoolFixedAmountScheduleRow> {
  // Serialize concurrent writers to THIS Pariwar's schedule (Story 7.11 review D4) — a harmless
  // no-op re-lock: since Story 11b.24 both callers hold the same key already
  // (`lockAndAssertExpectedVersion`). Kept so this mechanic is safe on its own. Transaction-scoped, mirrors
  // the `pg_advisory_xact_lock(hashtext(...))` convention in degraded-mode/declarations.ts.
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${input.pariwarId}))`);

  const nextVersion = (await latestScheduleVersion(db, input.pariwarId)) + 1;

  // Close/clamp whatever row(s) would otherwise overlap the new head FIRST (0-2 rows) so the
  // partial-unique open-head index is never transiently violated when the new open head is inserted.
  await closeOpenHead(db, input.pariwarId, input.effectiveFrom);

  let rows: PoolFixedAmountScheduleRow[];
  try {
    rows = await db
      .insert(poolFixedAmountSchedule)
      .values({
        pariwarId: input.pariwarId,
        version: nextVersion,
        fixedAmount: input.fixedAmount,
        effectiveFrom: input.effectiveFrom,
        effectiveUntil: null,
        changeType: input.changeType,
        createdByActor: input.actorId,
        auditId: input.auditId,
      })
      .returning();
  } catch (err) {
    // 23505 on (pariwar_id, version) OR the partial-unique open-head index → a write got past the lock. It becomes the same
    // conflict as a stale version: the person reloads and decides again (⛔ not a silent re-read and retry — Story 11b.24).
    if (isFixedAmountUniqueViolation(err)) {
      throw new PoolFixedAmountVersionConflictError(input.pariwarId, input.expectedVersion, input.actualVersion);
    }
    throw err;
  }
  const row = rows[0];
  if (!row) {
    throw new Error('[insertNewHead] schedule insert returned no row — check session scope');
  }
  return row;
}

// ── setFirstFixedAmount (Story 7.20) ──────────────────────────────────────────

export interface SetFirstFixedAmountInput {
  readonly pariwarId: PariwarId;
  /** As on the other two acts: the NEWEST version the caller was shown, `null` for *"there is no schedule yet"*. REQUIRED. */
  readonly expectedVersion: number | null;
  /** The amount (whole INR, strictly positive). */
  readonly fixedAmount: number;
  /** The person setting it (snapshotted in created_by_actor). */
  readonly actorId: string;
  /** ⚠ The route passes ⛔ NOTHING here, as on the other two acts. */
  readonly auditId?: string | null;
}

/**
 * Set a Pariwar's FIRST contribution amount (Story 7.20; Decision `2026-12-26-670` item 3: *"The first amount is not a change. It
 * replaces nothing, so the 90 days' notice has nothing to run from, and it can start at once."*). It is in force from the DATABASE's
 * clock, read after the lock. There is no date to give (`2026-12-28-696` DL1).
 *
 * ⛔ Its own act, ⛔ never a branch of `scheduleStandardChange` that skips the 90 days: the two have opposite rules about notice.
 *
 * The condition is "nothing IN FORCE", ⛔ not "no rows": an amount scheduled ahead on an empty Pariwar would otherwise lock it out until
 * that date. ⚠ EVERY row that starts later is closed at its own start, not only the open one (`closeOpenHead` closes only that): with
 * two scheduled ahead, the earlier one kept its window and later took over from the first amount.
 *
 * @throws PoolFixedAmountInvalidError on a non-positive / non-integer / over-ceiling amount.
 * @throws PoolFixedAmountVersionConflictError when `expectedVersion` is not the newest version, or an amount is already in force.
 */
export async function setFirstFixedAmount(
  db: Db,
  input: SetFirstFixedAmountInput,
): Promise<PoolFixedAmountScheduleRow> {
  assertPositiveAmount(input.fixedAmount);
  const actualVersion = await lockAndAssertExpectedVersion(db, input.pariwarId, input.expectedVersion);

  const at = await readClockAfterLock(db);
  if ((await resolveEffectiveFixedAmountRow(db, input.pariwarId, at)) !== null) {
    throw new PoolFixedAmountVersionConflictError(input.pariwarId, input.expectedVersion, actualVersion);
  }

  await db
    .update(poolFixedAmountSchedule)
    .set({ effectiveUntil: sql`${poolFixedAmountSchedule.effectiveFrom}` })
    .where(
      and(
        eq(poolFixedAmountSchedule.pariwarId, input.pariwarId),
        gt(poolFixedAmountSchedule.effectiveFrom, at),
        or(
          isNull(poolFixedAmountSchedule.effectiveUntil),
          ne(poolFixedAmountSchedule.effectiveUntil, poolFixedAmountSchedule.effectiveFrom),
        ),
      ),
    );

  return insertNewHead(db, {
    pariwarId: input.pariwarId,
    expectedVersion: input.expectedVersion,
    actualVersion,
    fixedAmount: input.fixedAmount,
    effectiveFrom: at,
    changeType: 'standard',
    actorId: input.actorId,
    auditId: input.auditId ?? null,
  });
}

/**
 * The database's clock NOW (`clock_timestamp()`), ⛔ the transaction's start (`now()`), which predates a wait for the lock.
 * ⚠ A small local read on purpose: `readClockNow` lives in `disaster-window/`, and importing it here fails the `disaster-mode-invariant` gate.
 */
async function readClockAfterLock(db: Db): Promise<Date> {
  const res = await db.execute<{ now: unknown }>(sql`SELECT clock_timestamp() AS now`);
  const row = res.rows[0] as { now: unknown } | undefined;
  if (!row) throw new Error('[fixed-amount] SELECT clock_timestamp() returned no row — check session');
  return row.now instanceof Date ? row.now : new Date(row.now as string);
}

// ── Pariwars with no amount in force (Story 7.20, DL3) ────────────────────────

/** The bound of {@link listPariwarsWithoutFixedAmount} (the console line's read; the disaster-window line's bound). */
export const PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP = 500;

export interface PariwarWithoutFixedAmount {
  readonly pariwarId: PariwarId;
  readonly displayNameEn: string;
}

/**
 * Every Pariwar of a SET, or of all (`'all'`), with NO amount in force at `at`, ordered by id. A Pariwar whose only amount is scheduled
 * ahead is listed: nothing is in force there yet. The window is {@link resolveEffectiveFixedAmountRow}'s: start inclusive, end exclusive.
 *
 * ⭐ DELIBERATE (checklist family 9): `'all'` is a CROSS-TENANT read on the service connection, where RLS is bypassed, so the gate is the
 * CALLER's convention: the API handler passes `'all'` only to a GLOBAL holder of `pool.fixed_amount_set` or `cycle.freeze`, and the
 * Pariwar set otherwise. RE-EXAMINE when any other caller appears.
 */
export async function listPariwarsWithoutFixedAmount(
  db: Db,
  scope: { readonly pariwarIds: readonly string[] } | 'all',
  at: Date,
  limit?: number,
): Promise<{ readonly rows: PariwarWithoutFixedAmount[]; readonly truncated: boolean }> {
  if (scope !== 'all' && scope.pariwarIds.length === 0) return { rows: [], truncated: false };
  const bound = clampLimit(limit, {
    default: PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP,
    cap: PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP,
  });
  const rows = await db
    .select({ pariwarId: pariwarPassport.pariwarId, displayNameEn: pariwarPassport.displayNameEn })
    .from(pariwarPassport)
    // ⚠ A LEFT JOIN, ⛔ a correlated NOT EXISTS: in a one-table select Drizzle prints the outer `pariwar_id` without its table, the
    // subquery then compares its own column with itself, and one Pariwar with an amount hides every other.
    .leftJoin(
      poolFixedAmountSchedule,
      and(
        eq(poolFixedAmountSchedule.pariwarId, pariwarPassport.pariwarId),
        lte(poolFixedAmountSchedule.effectiveFrom, at),
        or(isNull(poolFixedAmountSchedule.effectiveUntil), gt(poolFixedAmountSchedule.effectiveUntil, at)),
      ),
    )
    .where(
      and(
        scope === 'all' ? undefined : inArray(pariwarPassport.pariwarId, scope.pariwarIds as PariwarId[]),
        isNull(poolFixedAmountSchedule.id),
      ),
    )
    .orderBy(pariwarPassport.pariwarId)
    .limit(clampLimit(bound + 1, { default: bound + 1, cap: PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP + 1 }));
  return { rows: rows.slice(0, bound), truncated: rows.length > bound };
}

// ── audit/admin reads ─────────────────────────────────────────────────────────

/** A capped list result that also reports whether older rows exist beyond the returned page (review
 *  hardening — a capped list with no signal that more exists silently looks like "the whole history"). */
export interface FixedAmountListPage<T> {
  readonly rows: readonly T[];
  /** `true` iff older rows exist beyond `rows` (the caller hit the page cap). */
  readonly hasMore: boolean;
}

/** `cap(200) + 1` — the fixed N+1 over-fetch ceiling {@link listFixedAmountSchedule} /
 *  {@link listEmergencyAttestations} use to detect `hasMore` without a separate COUNT query. Routed
 *  through `clampLimit` (rather than a bare `limit + 1`) so the domain-accessor-invariants gate's
 *  static scan — which only accepts a `.limit(...)` argument that is an integer literal or a literal
 *  `clampLimit(...)` call — can verify the over-fetch stays bounded; `limit` is itself already
 *  clamped to `[1, 200]`, so `limit + 1 ∈ [2, 201]` and this clamp is a structural no-op. */
const FIXED_AMOUNT_LIST_OVER_FETCH_CAP = 201;

/** The schedule for a Pariwar, newest `version` first, paginated (the audit/admin surface). Fetches
 *  one extra row beyond the requested page to detect `hasMore` without a separate COUNT query. */
export async function listFixedAmountSchedule(
  db: Db,
  pariwarId: PariwarId,
  opts: { limit?: number } = {},
): Promise<FixedAmountListPage<PoolFixedAmountScheduleRow>> {
  const limit = clampLimit(opts.limit, { default: 50, cap: 200 });
  const rows = await db
    .select()
    .from(poolFixedAmountSchedule)
    .where(eq(poolFixedAmountSchedule.pariwarId, pariwarId))
    .orderBy(desc(poolFixedAmountSchedule.version))
    .limit(
      clampLimit(limit + 1, {
        default: FIXED_AMOUNT_LIST_OVER_FETCH_CAP,
        cap: FIXED_AMOUNT_LIST_OVER_FETCH_CAP,
      }),
    );
  const hasMore = rows.length > limit;
  return { rows: hasMore ? rows.slice(0, limit) : rows, hasMore };
}

/**
 * The immutable Emergency Adjustment Record for an emergency schedule `version` (write-once — no
 * mutating accessor exists). Returns `null` for a standard entry (no attestation) or an unknown
 * version.
 */
export async function getEmergencyAttestation(
  db: Db,
  pariwarId: PariwarId,
  scheduleVersion: number,
): Promise<PoolFixedAmountEmergencyAttestationRow | null> {
  const rows = await db
    .select()
    .from(poolFixedAmountEmergencyAttestations)
    .where(
      and(
        eq(poolFixedAmountEmergencyAttestations.pariwarId, pariwarId),
        eq(poolFixedAmountEmergencyAttestations.scheduleVersion, scheduleVersion),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/** Emergency attestation records for a Pariwar, newest `schedule_version` first, paginated
 *  (audit/admin). Same N+1 `hasMore` detection as {@link listFixedAmountSchedule}. */
export async function listEmergencyAttestations(
  db: Db,
  pariwarId: PariwarId,
  opts: { limit?: number } = {},
): Promise<FixedAmountListPage<PoolFixedAmountEmergencyAttestationRow>> {
  const limit = clampLimit(opts.limit, { default: 50, cap: 200 });
  const rows = await db
    .select()
    .from(poolFixedAmountEmergencyAttestations)
    .where(eq(poolFixedAmountEmergencyAttestations.pariwarId, pariwarId))
    .orderBy(desc(poolFixedAmountEmergencyAttestations.scheduleVersion))
    .limit(
      clampLimit(limit + 1, {
        default: FIXED_AMOUNT_LIST_OVER_FETCH_CAP,
        cap: FIXED_AMOUNT_LIST_OVER_FETCH_CAP,
      }),
    );
  const hasMore = rows.length > limit;
  return { rows: hasMore ? rows.slice(0, limit) : rows, hasMore };
}
