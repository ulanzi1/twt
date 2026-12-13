// The joining lock-in ends on its day — Story 3.14 (AC1–AC8; Decision `2026-12-12-582`).
//
// THE FIRST EMITTER of `member.lock_in_expired`. The Story 3.1 reducer has always taken `lock-in` to `active` (when
// `kyc_verified`) or `pending-valid` (when not) on that event; nothing fired it, so no member ever left `lock-in`
// ([[project_lock_in_never_ends_no_active_members]]). This is the domain core of an hourly tick (DL2; the `apps/jobs`
// wrapper is glue only — `apps/jobs/src/member-lock-in-expiry.ts`):
//   1. an UNSCOPED candidate scan (`selectLockInExpiryCandidates` — the service login, BYPASSRLS, as 3.8's): every
//      `lock-in` member whose LATEST `member.lock_in_entered` says the lock-in ends by `cutoff` (`now + 1 day`, computed in
//      TypeScript — ⛔ SQL `now()`), with NO lower bound (a member overdue for weeks — a cron outage, the first run — is
//      still selected), AND every `lock-in` member whose marker is missing or unreadable (so they are counted, AC4);
//      The scan runs on its OWN checked-out, READ ONLY transaction with `SET LOCAL lock_timeout` / `statement_timeout` —
//      each the per-candidate bound capped by the tick's budget (code review R1-P1: an unbounded `pool.query` blocked on
//      `members` outlived the budget and the job's expiry). A scan that hits a bound THROWS (the job fails; the next hourly
//      tick runs) and its connection is released;
//   2. per candidate, in its OWN committed `withPariwarScope` transaction:
//      (a) `SET LOCAL lock_timeout` / `statement_timeout`;
//      (b) ⭐ the claim INTAKE advisory key FIRST (`lockAndReadDeathReport` — AC5 (a)), the key staff's identity check takes
//          first (`identity-validation.ts` (1)): the tick and a staff confirm SERIALISE, so the tick can never read
//          `trustee_verified = false` and then append after staff flipped it (that would strand a verified member in
//          `pending-valid` — `projectMemberState` appends at head + 1 with no expected version). ⛔ Any other advisory lock.
//          The report it reads is IGNORED (DL4 A — expiry is a lifecycle fact; row `3-14a` guards the readers);
//      (c) the CURRENT state, replayed unbounded (`getCurrentMemberState`) — ⛔ the `members.state` cache, ⛔ 3.8's
//          bounded `getMemberStateAt`. Not `lock-in` ⇒ raced (another tick, or a state change since the scan): nothing;
//      (d) the clock — `getLockInClock` (the event PAYLOAD; ⛔ the mirror column, ⛔ the live clause, FR-8). None ⇒ skipped
//          and counted (DL7 — ⛔ guessed; the member stays in `lock-in` until the record is repaired);
//      (e) "due" — the ONE shared definition (`lockInUnlockAt` + `isLockInDue`, `lock-in.ts`; AC2). Not due ⇒ nothing;
//      (f) KYC — `isKycIdentityVerified(getMemberKycProfile(...))`, read UNDER the key (AC3; no row ⇒ `false` ⇒
//          `pending-valid`, fails closed);
//      (g) `member.lock_in_expired` through `projectMemberState(actorId = null)` — the sanctioned system path (⛔ a
//          `members.state` write). `occurred_at` is the transaction's `now()` (never set here) — a member found long past
//          expiry gets ONE event stamped at the real emission time, never a fabricated earlier one (AC4).
//
// ── Overlays (DL4 A) ────────────────────────────────────────────────────────────────────────────────────────────
// A death report, a suspension, a termination or `account-frozen` does NOT stop the expiry. ⛔ A moderation read here
// (AI-7-2; and `member/moderation/write.ts` takes no lock — 3.13 R3-W3). The restoration lock-in (`member.restoration_
// discipline.*`) is a different overlay that never uses `lock_in_entered` — neither read nor touched.
//
// ── Progress across ticks (code review R1-P2) ────────────────────────────────────────────────────────────────────
// The candidates are a RING ordered by `member_id`; a tick starts AFTER `startAfter` (the previous tick's `resumeAfter`)
// and wraps round. ⛔ Always from the lowest id: members that never leave (no clock, a persistent failure, a held key)
// would form an unchanged prefix that could spend the budget every hour and starve every healthy member after it. The
// FIRST candidate always starts against the TIME budget (it is checked from the second on), so every tick that is not
// cancelled advances the ring by at least one; ⭐ Story 3.14a (AC7; `3.19-CR2-W1`) — a job ALREADY aborted starts no candidate
// at all (the exemption is the budget's only, as in the renewal tick). `resumeAfter` is the last candidate started when some
// were left unprocessed; when NONE started, the `startAfter` this tick was GIVEN (the ring does not move, ⛔ it does not
// reset); else `null` (a full pass).
// ⚠ The resume point is the CALLER's to keep (the jobs wrapper holds it in process memory — a restart starts the ring
// from the beginning, which costs at most one budget-limited tick of order, never correctness).
//
// ── Errors ──────────────────────────────────────────────────────────────────────────────────────────────────────
// The candidate's callback never catches SQL errors inside its transaction (so no SAVEPOINT is needed — 3.17 R5 / R46):
// any throw rolls the WHOLE candidate back (`withPariwarScope`) and nothing is written. Classified per candidate:
// a lock timeout (55P03) ⇒ `skippedLockTimeout` (retried next tick); `MemberStreamConcurrencyError` ⇒ `skippedRaced`;
// anything else (a `ZodError` here is a BUG) ⇒ `failed`. One candidate never aborts the others. ⚠ Drizzle wraps EVERY
// statement's pg error in a `DrizzleQueryError` whose `.cause` is the pg error (`.code` is only on the cause) — the
// classification and the `failed` message read the CAUSE (code review R2-P1); only the raw `client.query` advisory wait
// carries its `.code` directly.
//
// ── Audit (DL6) ─────────────────────────────────────────────────────────────────────────────────────────────────
// The event IS the record (`events_log`); ⛔ `audit_log` row — as 3.8's emits.
//
// ── Ordering note ───────────────────────────────────────────────────────────────────────────────────────────────
// `occurred_at` is the tx-start `now()`, which PRECEDES the intake-lock wait: against a key holder whose tx began later,
// `occurred_at` order on the stream can invert `event_version` order. The unbounded replay (by version) is unaffected;
// a bounded `getMemberStateAt` reader must not assume a monotonic `occurred_at`.

import type pg from 'pg';

import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { withPariwarScope } from '../db.js';
import * as ids from '../ids/index.js';
import { isKycIdentityVerified } from '../kyc/identity-verified.js';
import { getMemberKycProfile } from '../kyc/profile-read.js';
import { MemberStreamConcurrencyError } from './errors.js';
import { isLockInDue, lockInUnlockAt } from './lock-in.js';
import { projectMemberState } from './project.js';
import { getCurrentMemberState, getLockInClock } from './read.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Defaults the `apps/jobs` wrapper may override (AC8). */
export const LOCK_IN_EXPIRY_DEFAULT_LOCK_TIMEOUT_MS = 5_000;
export const LOCK_IN_EXPIRY_DEFAULT_STATEMENT_TIMEOUT_MS = 30_000;

/** One row of the candidate scan. `enteredAt` / `lockInDays` are `null` when the marker is missing or unreadable. */
export interface LockInExpiryCandidate {
  readonly memberId: string;
  readonly pariwarId: string;
  readonly enteredAt: Date | null;
  readonly lockInDays: number | null;
}

export interface LockInExpiryScanOptions {
  /**
   * ⚠ TEST SEAM — production passes NOTHING. The live-DB suites run files in parallel (`pool: 'forks'`); a
   * cross-tenant tick would expire OTHER spec files' back-dated `lock-in` fixtures. Scopes the scan to these Pariwars.
   */
  readonly pariwarIds?: readonly string[];
  /** The scan's `SET LOCAL lock_timeout` (ms). Defaults to {@link LOCK_IN_EXPIRY_DEFAULT_LOCK_TIMEOUT_MS}. */
  readonly lockTimeoutMs?: number;
  /** The scan's `SET LOCAL statement_timeout` (ms). Defaults to {@link LOCK_IN_EXPIRY_DEFAULT_STATEMENT_TIMEOUT_MS}. */
  readonly statementTimeoutMs?: number;
}

export interface LockInExpiryTickOptions extends Omit<LockInExpiryScanOptions, 'lockTimeoutMs' | 'statementTimeoutMs'> {
  /**
   * ⚠ TEST SEAM — production passes NOTHING. Fired after the KYC read and before the append (Task 5.3's race legs let
   * a staff check run in between). Runs inside the candidate's transaction; a throw fails that candidate.
   */
  readonly onAfterKycRead?: (memberId: string) => Promise<void>;
  /** `SET LOCAL lock_timeout` per candidate (ms). A candidate that times out on the intake key is retried next tick. */
  readonly lockTimeoutMs?: number;
  /** `SET LOCAL statement_timeout` per candidate (ms). */
  readonly statementTimeoutMs?: number;
  /**
   * Wall-clock budget for the whole tick (ms; AC8). Candidates not started within it are left for the next tick
   * (`unprocessed`). Omitted ⇒ no budget.
   */
  readonly budgetMs?: number;
  /** Monotonic clock for the budget (ms). Defaults to `performance.now` (⛔ the wall clock — an NTP step would stretch or cut the budget). A test seam. */
  readonly elapsedClock?: () => number;
  /**
   * The job's abort signal (R2-P6): checked BEFORE EVERY candidate, the first included (⭐ Story 3.14a, AC7) — an aborted tick
   * starts no further candidate, and an already-aborted one starts none (the rest are `unprocessed`). The candidate in flight is
   * bounded by its own `lock_timeout` / `statement_timeout`.
   */
  readonly signal?: AbortSignal;
  /**
   * Start the ring AFTER this member id — the previous tick's `resumeAfter` (R1-P2). Omitted ⇒ from the lowest id. A
   * stale id (the member has since left `lock-in`) is fine: the ring starts at the next id above it.
   */
  readonly startAfter?: string;
}

/** The tick's outcome — member ids per outcome, so tests assert on THEIR members, never on counts across the DB. */
export interface LockInExpiryTickResult {
  readonly candidates: number;
  readonly expiredActive: string[];
  readonly expiredPendingValid: string[];
  /** In `lock-in` with no readable `lock_in_entered` (DL7) — the wrapper raises ONE alarm per tick for all of them. */
  readonly skippedNoClock: string[];
  /** No longer `lock-in` under the lock (another tick, or a change since the scan), or a stream-version race. */
  readonly skippedRaced: string[];
  /** Timed out waiting for the intake key (55P03) — retried next tick. */
  readonly skippedLockTimeout: string[];
  /** Any other error — logged by the wrapper; retried next tick. */
  readonly failed: { memberId: string; error: string }[];
  /** Candidates not started because the budget ran out (or the job was aborted) — retried next tick. */
  readonly unprocessed: string[];
  /**
   * The next tick's `startAfter` (R1-P2): the last candidate STARTED when some were left `unprocessed`; when NONE started (the
   * job was aborted before the first candidate) the `startAfter` this tick was GIVEN — the ring does not move, ⛔ it does not
   * reset (⭐ Story 3.14a, AC7 — the renewal tick's R6); `null` after a full pass (the next tick starts from the lowest id).
   */
  readonly resumeAfter: string | null;
}

/** Positive safe integer, or a RangeError naming the option (the values are interpolated into `SET LOCAL`). */
function requirePositiveInt(name: string, v: number): number {
  if (!Number.isSafeInteger(v) || v <= 0) throw new RangeError(`[lock-in-expiry] ${name} must be a positive integer (got ${v})`);
  return v;
}

/**
 * The ring order (R1-P2): the candidates (already ordered by `member_id`) whose id is ABOVE `startAfter`, then the rest.
 * Ids compare as lower-case hex strings — Postgres orders `uuid` by its bytes, which is the same order.
 */
export function orderLockInCandidatesFrom<T extends { readonly memberId: string }>(
  candidates: readonly T[],
  startAfter: string | undefined,
): T[] {
  if (startAfter === undefined) return [...candidates];
  const after = startAfter.toLowerCase();
  const i = candidates.findIndex((c) => c.memberId.toLowerCase() > after);
  return i <= 0 ? [...candidates] : [...candidates.slice(i), ...candidates.slice(0, i)];
}

/**
 * The candidate scan (AC7). UNSCOPED — the caller is the cross-tenant service login. `cutoff` is computed by the caller
 * from the SAME `now` the shared function decides with (`now + 1 day`); the SQL interval arithmetic only PRE-filters
 * (a session-time-zone DST hour cannot exclude a due member inside a one-day margin). The days cast is guarded by a
 * regex — a `jsonb_typeof = 'number'` guard is NOT enough (`15.5` or `1e12` pass it and `::int` throws) — so one
 * malformed payload can never abort the scan; a member whose marker is null or unreadable is RETURNED (a LEFT JOIN —
 * an inner join would make `skippedNoClock` structurally 0).
 *
 * Bounded (code review R1-P1): its own checked-out `BEGIN READ ONLY` transaction with `SET LOCAL lock_timeout` /
 * `statement_timeout`; a bound reached THROWS (55P03 / 57014), the transaction is rolled back and the connection released.
 *
 * ⭐ DELIBERATE (checklist family 9; code review R1-P4) — this scan bypasses the per-Pariwar tenant check on purpose: it reads
 * EVERY Pariwar's `members` and `events_log` on the service login (BYPASSRLS in production — `SERVICE_DATABASE_URL`; the
 * superuser locally and in CI). Why: the lock-in ends on its day for every member (AC1, `-582`) and the tick is ONE platform-
 * wide job with no request to take a Pariwar from — 3.8's renewal scan is the precedent. Its reach is CANDIDATE DISCOVERY
 * ONLY: it returns ids and the marker's clock (⛔ name, mobile, KYC or any other personal field), writes nothing, and every
 * mutation runs afterwards in `withPariwarScope(candidate.pariwarId)` — scoped to the member's OWN Pariwar, re-reading state,
 * clock and KYC there under the intake key. ⛔ Re-examine when: the scan reads or returns anything beyond ids and the clock
 * (a joined tenant table, a personal field, a count shown to someone); it writes; it is called from a request path; the
 * per-candidate work stops running in the candidate's own `withPariwarScope`; or the service login's posture changes (roster
 * Row 26 — a login with the grants but ⛔ BYPASSRLS reads NO members and the tick reports 0 candidates SILENTLY).
 */
export async function selectLockInExpiryCandidates(
  pool: pg.Pool,
  cutoff: Date,
  opts: LockInExpiryScanOptions = {},
): Promise<LockInExpiryCandidate[]> {
  const pariwarIds = opts.pariwarIds ? [...opts.pariwarIds] : null;
  const lockTimeoutMs = requirePositiveInt('lockTimeoutMs', opts.lockTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_LOCK_TIMEOUT_MS);
  const statementTimeoutMs = requirePositiveInt(
    'statementTimeoutMs',
    opts.statementTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_STATEMENT_TIMEOUT_MS,
  );
  const client = await pool.connect();
  let rows: { member_id: string; pariwar_id: string; entered_at: Date | null; lock_in_days: number | null }[];
  try {
    await client.query('BEGIN READ ONLY');
    // Integers validated above — the interpolation is safe (SET LOCAL takes no bind parameter).
    await client.query(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
    await client.query(`SET LOCAL statement_timeout = ${statementTimeoutMs}`);
    rows = await scanQuery(client, cutoff, pariwarIds);
    await client.query('COMMIT');
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // The connection is unusable — destroy it rather than return it to the pool.
      client.release(true);
      throw err;
    }
    client.release();
    throw err;
  }
  client.release();
  return rows.map((r) => ({
    memberId: r.member_id,
    pariwarId: r.pariwar_id,
    enteredAt: r.entered_at,
    lockInDays: r.lock_in_days,
  }));
}

async function scanQuery(
  client: pg.PoolClient,
  cutoff: Date,
  pariwarIds: string[] | null,
): Promise<{ member_id: string; pariwar_id: string; entered_at: Date | null; lock_in_days: number | null }[]> {
  const { rows } = await client.query<{
    member_id: string;
    pariwar_id: string;
    entered_at: Date | null;
    lock_in_days: number | null;
  }>(
    `SELECT c.member_id, c.pariwar_id, c.entered_at, c.lock_in_days
       FROM (
         SELECT m.member_id, m.pariwar_id, e.occurred_at AS entered_at,
                CASE WHEN e.payload ->> 'lock_in_days_at_join' ~ '^[1-9][0-9]{0,5}$'
                     THEN (e.payload ->> 'lock_in_days_at_join')::int END AS lock_in_days
           FROM members m
           LEFT JOIN LATERAL (
             SELECT el.occurred_at, el.payload
               FROM events_log el
              WHERE el.stream_id = m.member_id
                AND el.event_type = 'member.lock_in_entered'
              ORDER BY el.event_version DESC
              LIMIT 1
           ) e ON true
          WHERE m.state = 'lock-in'
            AND ($2::uuid[] IS NULL OR m.pariwar_id = ANY($2::uuid[]))
       ) c
      WHERE c.entered_at IS NULL
         OR c.lock_in_days IS NULL
         OR c.entered_at + make_interval(days => c.lock_in_days) <= $1
      ORDER BY c.member_id`,
    [cutoff, pariwarIds],
  );
  return rows;
}

/**
 * The `member.lock_in_expired` payload (AC1): the strict `LockInExpiredPayloadSchema` shape. The reducer branches on
 * `kyc_verified` ONLY; `to_state` is audit metadata that MUST agree with it. One pure builder, so the unit test can pin the
 * payload ⇄ replay agreement without a database (Task 5.1).
 */
export function lockInExpiredPayload(kycVerified: boolean) {
  return {
    from_state: 'lock-in',
    to_state: kycVerified ? 'active' : 'pending-valid',
    trigger: 'lock_in_expired',
    actor: 'system',
    kyc_verified: kycVerified,
  } as const;
}

type CandidateOutcome = 'active' | 'pending-valid' | 'no-clock' | 'raced' | 'not-due';

/**
 * The pg error behind `err` (R2-P1): Drizzle wraps every statement's error in a `DrizzleQueryError` whose `.cause` is the pg
 * error; a raw `client.query` rejection IS the pg error. Mirrors `errors.ts`'s `extractPgError`.
 */
function pgErrorOf(err: unknown): { code?: string; message?: string } | null {
  if (typeof err !== 'object' || err === null) return null;
  const cause = (err as { cause?: unknown }).cause;
  const src = typeof cause === 'object' && cause !== null ? cause : err;
  const { code, message } = src as { code?: unknown; message?: unknown };
  return {
    ...(typeof code === 'string' ? { code } : {}),
    ...(typeof message === 'string' ? { message } : {}),
  };
}

/** Is this a Postgres `lock_not_available` (55P03 — `lock_timeout` expired), however it reached us? @internal (exported for its unit test) */
export function isLockInExpiryLockTimeout(err: unknown): boolean {
  return pgErrorOf(err)?.code === '55P03';
}

/**
 * The text a `failed` outcome carries into the alarm (R2-P1): the pg error's own message — ⛔ Drizzle's
 * `Failed query: <SQL> params: …`, which would put the statement and its bind values into a log line. @internal (exported for its unit test)
 */
export function lockInExpiryFailureMessage(err: unknown): string {
  return pgErrorOf(err)?.message ?? (err instanceof Error ? err.message : String(err));
}

/** Run one lock-in expiry tick at `now`. See the header for the per-candidate order. */
export async function runLockInExpiryTick(
  pool: pg.Pool,
  now: Date,
  opts: LockInExpiryTickOptions = {},
): Promise<LockInExpiryTickResult> {
  const lockTimeoutMs = requirePositiveInt('lockTimeoutMs', opts.lockTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_LOCK_TIMEOUT_MS);
  const statementTimeoutMs = requirePositiveInt(
    'statementTimeoutMs',
    opts.statementTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_STATEMENT_TIMEOUT_MS,
  );
  const budgetMs = opts.budgetMs === undefined ? undefined : requirePositiveInt('budgetMs', opts.budgetMs);
  const elapsed = opts.elapsedClock ?? (() => performance.now());
  const startedAt = elapsed();

  // R1-P1 — the scan is the tick's first act, so the whole budget remains: each scan bound is capped by it.
  const cap = (v: number): number => (budgetMs === undefined ? v : Math.min(v, budgetMs));
  const cutoff = new Date(now.getTime() + DAY_MS);
  const scanned = await selectLockInExpiryCandidates(pool, cutoff, {
    pariwarIds: opts.pariwarIds,
    lockTimeoutMs: cap(lockTimeoutMs),
    statementTimeoutMs: cap(statementTimeoutMs),
  });
  // R2-P4 — the SQL pre-filter is a full day wide (a session-time-zone DST hour must never exclude a due member), so a row
  // due tomorrow would be re-selected ≈24 times, each costing the intake key and a scope transaction for an uncounted
  // 'not-due'. The scan row's clock is the SAME single marker the candidate re-reads under the key, decided by the SAME
  // shared function (`lockInUnlockAt` + `isLockInDue`) — so a row that is not due here is not due there. Rows with no
  // readable clock still go through (counted — DL7).
  const dueOrUnknown = scanned.filter(
    (c) => c.enteredAt === null || c.lockInDays === null || isLockInDue(lockInUnlockAt(c.enteredAt, c.lockInDays), now),
  );
  const candidates = orderLockInCandidatesFrom(dueOrUnknown, opts.startAfter);

  const result: LockInExpiryTickResult = {
    candidates: candidates.length,
    expiredActive: [],
    expiredPendingValid: [],
    skippedNoClock: [],
    skippedRaced: [],
    skippedLockTimeout: [],
    failed: [],
    unprocessed: [],
    resumeAfter: null,
  };

  let lastStarted: string | null = null;
  let spent = false;
  for (const c of candidates) {
    // R1-P2 — the FIRST candidate always starts against the BUDGET (each tick advances the ring); checked from the second on.
    if (!spent && lastStarted !== null && budgetMs !== undefined && elapsed() - startedAt >= budgetMs) spent = true;
    // R2-P6 — an aborted job starts nothing new; ⭐ Story 3.14a (AC7) — the first candidate included (⛔ the budget's exemption).
    if (!spent && opts.signal?.aborted) spent = true;
    if (spent) {
      result.unprocessed.push(c.memberId);
      continue;
    }
    lastStarted = c.memberId;
    try {
      const outcome = await withPariwarScope(pool, c.pariwarId, async (tx, client): Promise<CandidateOutcome> => {
        const memberId = ids.memberId(c.memberId);
        const pariwarId = ids.pariwarId(c.pariwarId);

        // (a) Timeouts — integers validated above, so the interpolation is safe (SET LOCAL takes no bind parameter).
        await client.query(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
        await client.query(`SET LOCAL statement_timeout = ${statementTimeoutMs}`);

        // (b) ⭐ The intake key FIRST (AC5 (a)). The standing-report answer is deliberately unused (DL4 A).
        await lockAndReadDeathReport(client, pariwarId, memberId);

        // (c) The CURRENT state, under the key.
        const state = await getCurrentMemberState(tx, memberId);
        if (state !== 'lock-in') return 'raced';

        // (d) The clock — the event payload, read under the key (the scan's copy is only a pre-filter).
        const clock = await getLockInClock(tx, memberId, now);
        if (!clock) return 'no-clock';

        // (e) Due — the ONE shared definition (AC2).
        const unlockAt = lockInUnlockAt(clock.enteredAt, clock.lockInDaysAtJoin);
        // R2-P3 — a Zod-valid marker with an absurd day count (≳ 1e8) makes an Invalid Date, and `now >= NaN` is false: the
        // member would be 'not-due' for ever, uncounted and unalarmed. An unusable clock is a DL7 skip — counted, alarmed.
        if (Number.isNaN(unlockAt.getTime())) return 'no-clock';
        if (!isLockInDue(unlockAt, now)) return 'not-due';

        // (f) KYC, under the key (AC3).
        const kyc = await getMemberKycProfile(tx, pariwarId, memberId);
        const kycVerified = isKycIdentityVerified(kyc);
        if (opts.onAfterKycRead) await opts.onAfterKycRead(c.memberId);

        // (g) The event (AC1). The reducer branches on `kyc_verified` only; `to_state` is audit metadata that must agree.
        const projected = await projectMemberState(client, {
          memberId,
          pariwarId,
          eventType: 'member.lock_in_expired',
          payload: lockInExpiredPayload(kycVerified),
          actorId: null,
        });
        if (projected.state !== (kycVerified ? 'active' : 'pending-valid')) {
          // The reducer disagreed with the payload — roll the candidate back rather than commit a lying audit line.
          throw new Error(`[lock-in-expiry] replayed state ${projected.state} does not match kyc_verified=${kycVerified}`);
        }
        return kycVerified ? 'active' : 'pending-valid';
      });
      if (outcome === 'active') result.expiredActive.push(c.memberId);
      else if (outcome === 'pending-valid') result.expiredPendingValid.push(c.memberId);
      else if (outcome === 'no-clock') result.skippedNoClock.push(c.memberId);
      else if (outcome === 'raced') result.skippedRaced.push(c.memberId);
      // 'not-due' — the pre-filter's one-day margin; not counted.
    } catch (err) {
      if (isLockInExpiryLockTimeout(err)) result.skippedLockTimeout.push(c.memberId);
      else if (err instanceof MemberStreamConcurrencyError) result.skippedRaced.push(c.memberId);
      else result.failed.push({ memberId: c.memberId, error: lockInExpiryFailureMessage(err) });
    }
  }

  // ⭐ Story 3.14a (AC7) — a tick that started NOTHING (aborted before the first candidate) keeps the position it was given;
  // `lastStarted` is null then, and returning null would reset the caller's ring to the lowest id (the renewal tick's R6).
  return { ...result, resumeAfter: result.unprocessed.length > 0 ? (lastStarted ?? opts.startAfter ?? null) : null };
}
