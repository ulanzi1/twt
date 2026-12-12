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
// ── Errors ──────────────────────────────────────────────────────────────────────────────────────────────────────
// The candidate's callback never catches SQL errors inside its transaction (so no SAVEPOINT is needed — 3.17 R5 / R46):
// any throw rolls the WHOLE candidate back (`withPariwarScope`) and nothing is written. Classified per candidate:
// a lock timeout (55P03) ⇒ `skippedLockTimeout` (retried next tick); `MemberStreamConcurrencyError` ⇒ `skippedRaced`;
// anything else (a `ZodError` here is a BUG) ⇒ `failed`. One candidate never aborts the others.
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
}

export interface LockInExpiryTickOptions extends LockInExpiryScanOptions {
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
  /** Monotonic-ish clock for the budget (ms). Defaults to `Date.now`. A test seam. */
  readonly elapsedClock?: () => number;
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
  /** Candidates not started because the budget ran out — retried next tick. */
  readonly unprocessed: string[];
}

/**
 * The candidate scan (AC7). UNSCOPED — the caller is the cross-tenant service login. `cutoff` is computed by the caller
 * from the SAME `now` the shared function decides with (`now + 1 day`); the SQL interval arithmetic only PRE-filters
 * (a session-time-zone DST hour cannot exclude a due member inside a one-day margin). The days cast is guarded by a
 * regex — a `jsonb_typeof = 'number'` guard is NOT enough (`15.5` or `1e12` pass it and `::int` throws) — so one
 * malformed payload can never abort the scan; a member whose marker is null or unreadable is RETURNED (a LEFT JOIN —
 * an inner join would make `skippedNoClock` structurally 0).
 */
export async function selectLockInExpiryCandidates(
  pool: pg.Pool,
  cutoff: Date,
  opts: LockInExpiryScanOptions = {},
): Promise<LockInExpiryCandidate[]> {
  const pariwarIds = opts.pariwarIds ? [...opts.pariwarIds] : null;
  const { rows } = await pool.query<{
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
  return rows.map((r) => ({
    memberId: r.member_id,
    pariwarId: r.pariwar_id,
    enteredAt: r.entered_at,
    lockInDays: r.lock_in_days,
  }));
}

type CandidateOutcome = 'active' | 'pending-valid' | 'no-clock' | 'raced' | 'not-due';

/** Is this a Postgres `lock_not_available` (55P03 — `lock_timeout` expired)? */
function isLockTimeout(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { code?: unknown }).code === '55P03';
}

/** Run one lock-in expiry tick at `now`. See the header for the per-candidate order. */
export async function runLockInExpiryTick(
  pool: pg.Pool,
  now: Date,
  opts: LockInExpiryTickOptions = {},
): Promise<LockInExpiryTickResult> {
  const lockTimeoutMs = opts.lockTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_LOCK_TIMEOUT_MS;
  const statementTimeoutMs = opts.statementTimeoutMs ?? LOCK_IN_EXPIRY_DEFAULT_STATEMENT_TIMEOUT_MS;
  for (const [name, v] of [
    ['lockTimeoutMs', lockTimeoutMs],
    ['statementTimeoutMs', statementTimeoutMs],
  ] as const) {
    if (!Number.isSafeInteger(v) || v <= 0) throw new RangeError(`[lock-in-expiry] ${name} must be a positive integer (got ${v})`);
  }
  const elapsed = opts.elapsedClock ?? Date.now;
  const startedAt = elapsed();

  const cutoff = new Date(now.getTime() + DAY_MS);
  const candidates = await selectLockInExpiryCandidates(pool, cutoff, { pariwarIds: opts.pariwarIds });

  const result: LockInExpiryTickResult = {
    candidates: candidates.length,
    expiredActive: [],
    expiredPendingValid: [],
    skippedNoClock: [],
    skippedRaced: [],
    skippedLockTimeout: [],
    failed: [],
    unprocessed: [],
  };

  for (const c of candidates) {
    if (opts.budgetMs !== undefined && elapsed() - startedAt >= opts.budgetMs) {
      result.unprocessed.push(c.memberId);
      continue;
    }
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
        if (!isLockInDue(lockInUnlockAt(clock.enteredAt, clock.lockInDaysAtJoin), now)) return 'not-due';

        // (f) KYC, under the key (AC3).
        const kyc = await getMemberKycProfile(tx, pariwarId, memberId);
        const kycVerified = isKycIdentityVerified(kyc);
        if (opts.onAfterKycRead) await opts.onAfterKycRead(c.memberId);

        // (g) The event (AC1). The reducer branches on `kyc_verified` only; `to_state` is audit metadata that must agree.
        const projected = await projectMemberState(client, {
          memberId,
          pariwarId,
          eventType: 'member.lock_in_expired',
          payload: {
            from_state: 'lock-in',
            to_state: kycVerified ? 'active' : 'pending-valid',
            trigger: 'lock_in_expired',
            actor: 'system',
            kyc_verified: kycVerified,
          },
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
      if (isLockTimeout(err)) result.skippedLockTimeout.push(c.memberId);
      else if (err instanceof MemberStreamConcurrencyError) result.skippedRaced.push(c.memberId);
      else result.failed.push({ memberId: c.memberId, error: (err as Error).message ?? String(err) });
    }
  }

  return result;
}
