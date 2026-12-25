// Renewal-lifecycle scheduler tick — Story 3.8 (Task 5; AC1/AC3), rewritten by ⭐ Story 3.19 (AC6–AC8; `-585` item 5,
// `-587` DL6 / DL7, the fold ruled by `-588` Q2 A / Q3 A).
//
// THE FIRST EMITTER of the renewal/grace lifecycle events. A daily tick that
//   1. SCANS MEMBERS (⛔ receipts — Story 3.19 DL6; widened by Story 3.17a AC4): `active` members whose first lock-in start is at
//      least a year old (a cheap superset — P ≥ G_1 = A + 1 y ≥ L + 1 y), every `active` member with ⛔ receipt whatever their join
//      date (`2026-12-25-642` PQ1 (a) A), and EVERY `active-in-grace` / `lapsed-unpaid` member — returning each member's raw
//      membership-year inputs (lock-in rows, the identity-verified date, every receipt's `paid_at`) so TypeScript decides with the
//      SAME functions as the status read (`member/membership-year.ts` — ⛔ a second SQL copy of the fold);
//   2. ⭐ Story 3.17a — READS THE SWITCH once per Pariwar that has a never-paid, in-grace or lapsed row, in a short scope transaction
//      of its own, then PRE-CLASSIFIES in TypeScript (`classifyRenewalCandidate`, 3.14 R2-P4) so that only rows with work to do
//      open a transaction: a lapsed, unpaid member of a fee-required Pariwar and a never-paid `active` member of a fee-optional one
//      do not (the latter is counted in `neverPaid`). ⚠ A flip of the switch DURING a tick takes effect on the NEXT tick — the
//      answer is taken once, as of the tick's `now`. An unreadable switch affects ITS Pariwar only;
//   3. for each remaining candidate, in its OWN `withPariwarScope` transaction (3.14's order): (a) `SET LOCAL` timeouts;
//      (b) ⭐ the claim INTAKE advisory key FIRST (`lockAndReadDeathReport` — the key staff's identity check, `renewConfirm` and
//      the joining Confirm's receipt insert also take: Story 3.19 DL7 (B) — a payment or a confirmation can never land between
//      this tick's reads and its append); ⭐ Story 3.14a (DL1 A, `-589` / `-590`) KEEPS the answer it reads — whether a death
//      report STANDS for the member (the claim module's ONE predicate) — and uses it ONLY for the reminders and the lift below;
//      (c) the CURRENT state, replayed unbounded; (d) the membership year UNBOUNDED (`getMembershipYear(…, null)` — ⛔ as of `now`: a payment committed after the tick started has
//      `paid_at` > `now`); then, in Story 3.17a's order (AC4a): (1) paid but still in grace or lapsed (`now < P`, or a
//      receipt newer than the latest `grace_entered` — `-647`) ⇒ RESTORED — the event a payment should have written was lost (AC6a), whatever the switch says; (2) the Day-0 marker
//      `member.valid_through_reached` once per P (a fact, before the switch — 3.17 DL7; paid members only); (3) the switch —
//      unreadable ⇒ stop, the marker kept; (4) the fee OPTIONAL ⇒ a member in grace or lapsed is LIFTED back to `active`
//      (`-642` PQ2 A), decided from the STATE, except one reported dead or removed (`-643`; removal is read again after the
//      append, so one committed in between undoes it); (5) the fee REQUIRED ⇒ re-classify, at
//      most ONE transition — `grace_entered` with its recorded end / `grace_expired` at the effective end (`renewal-grace.ts`) — and
//      the reminders, for a member in grace, on the IST date of B + 30 / 60 / 75 / 89, where B = the effective end − 91 d (on-time
//      grace ⇒ B = P) — ⭐ EXCEPT for a member whose death report stands (Story 3.14a): a reminder due that day is NOT
//      pushed and the member is listed in `deathReported` instead. The marker, grace and lapse run for them as for anyone (a
//      death report discharges no duty — `-589`); a reminder withheld is never sent late (the reminders are not retried), so a
//      release by a `member_found_innocent` finding brings back only the reminders still to come.
//      ⭐ AND EXCEPT a REMOVED member (Story 3.14b; `2026-12-12-584` Q3 A — *"A removed member is not sent … renewal
//      reminders"*; `2026-12-19-613` DL5 A, confirmed by `2026-12-19-618` Q1 A): on a matching offset, AFTER the death guard,
//      the ONE "removed" predicate (`moderation/removed.ts` `isMemberRemoved` — moderation status `terminated`) withholds the
//      reminder and lists the member in `removed`. The reminders ONLY: the marker, grace and lapse run on as for anyone (a
//      removed member who is later restored and lapsed is not covered until they pay — `-588` Q3 A, the cost `-618` Q1 A
//      accepted). A SUSPENDED member is unchanged. The read is UNLOCKED (the moderation writer takes no lock — 3.13 R3-W3):
//      a termination committed during the tick can miss that tick's reminder by one — recorded, ⛔ fixed.
//
// ── Monotonic + idempotent (Decision 4 — load-bearing) ──────────────────────────────────────────────
// Every transition emit is guarded on the CURRENT replayed state, read under the intake key: `grace_entered` fires only from
// `active`, `grace_expired` only from `active-in-grace`, the lift and the restore only from grace or lapsed. A re-run / missed day /
// two concurrent ticks append ONE event. A member found long past +91d while still `active` is graced with a FULL 90 days from this
// tick (Story 3.17a; before it, they lapsed on the next tick) — it NEVER fabricates a backdated pair.
// `valid_through_reached` is identity (no state change), so its idempotency is an events_log existence check scoped to THIS P (occurred_at ≥ P).
//
// ── System actor (SIE) ──────────────────────────────────────────────────────────────────────────────
// All emits use `projectMemberState(actorId = null)` — the sanctioned system/SIE write path (project.ts). `members.state` stays
// projector-only; the scheduler NEVER writes state directly.
//
// ── Errors, budget, ring (3.14's) ───────────────────────────────────────────────────────────────────
// A candidate's failure never aborts the tick: 55P03 ⇒ `skippedLockTimeout`; `MemberStreamConcurrencyError` / a state that
// moved since the scan ⇒ `skippedRaced`; anything else ⇒ `failed` (the pg error's own message — ⛔ Drizzle's SQL + params).
// The fee reader's error is the one error CAUGHT inside the transaction — its SAVEPOINT contract is below. A wall-clock budget,
// the job's abort signal and a ring resume point (`startAfter` / `resumeAfter`, held by the caller) as 3.14's tick; ⭐ Story 3.17a —
// the switch reads before the ring run inside the same budget and abort check: rows that wait on an unread switch are `unprocessed`.

import type pg from 'pg';

import { getLogger } from '@twt/logger';

import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { type Db, withPariwarScope } from '../db.js';
import * as ids from '../ids/index.js';
import { getLatestReceipt } from '../payment/receipt-read.js';
import { MemberStreamConcurrencyError } from './errors.js';
import {
  isLockInExpiryLockTimeout,
  lockInExpiryFailureMessage,
  orderLockInCandidatesFrom,
} from './lock-in-expiry.js';
import {
  type LockInEnteredRow,
  type MembershipPayment,
  type MembershipYear,
  addUtcDays,
  deriveMembershipYear,
  getMembershipYear,
} from './membership-year.js';
import { isMemberRemoved } from './moderation/removed.js';
import { projectMemberState } from './project.js';
import { getCurrentMemberState } from './read.js';
import { GRACE_END_OFFSET_DAYS, effectiveGraceEnd, graceEndFor, readLatestGraceEnd } from './renewal-grace.js';
import type { MemberLifecycleState } from './state.js';

/** Whole-day milliseconds. */
const DAY_MS = 24 * 60 * 60 * 1000;
/** The reminder cadence — days past B (the grace's own start, `effectiveGraceEnd − 91 d`; P for an on-time grace) (3.17a AC5). */
export const RENEWAL_REMINDER_OFFSETS = [30, 60, 75, 89] as const;

/** Per-candidate / scan bounds (3.14's values). */
export const RENEWAL_DEFAULT_LOCK_TIMEOUT_MS = 5_000;
export const RENEWAL_DEFAULT_STATEMENT_TIMEOUT_MS = 30_000;

/** A renewal-reminder nudge the runtime forwards to the FR-23 seam (Epic 5 delivers; Epic 3 schedules). */
export interface RenewalReminder {
  memberId: string;
  pariwarId: string;
  /** One of 30/60/75/89 — days past B. */
  reminderOffsetDays: number;
  /**
   * The reminder cycle key: ⭐ Story 3.17a (AC5) — B = the member's effective grace end − 91 d. For a grace that started on time B = P,
   * the membership year's paid-through date (Story 3.19; ⛔ a receipt's own `valid_through`); for a late grace, or a member who never
   * paid, the day before their 90 days started. The field name is kept.
   */
  validThrough: Date;
  /** Days of grace remaining at this tick (ceil-clamped ≥0). */
  graceRemainingDays: number;
}

/** The tick outcome — counts for observability, member ids per skip kind (tests assert on THEIR members), the reminders due. */
export interface RenewalTickResult {
  /** Members past the scan's pre-filter (before pre-classification). */
  scanned: number;
  /** Members that opened a per-candidate transaction (after pre-classification and the budget). */
  candidates: number;
  validThroughReached: number;
  graceEntered: number;
  graceExpired: number;
  /** ⭐ Story 3.17a (AC10) — members returned to `active` because the fee is optional again. */
  lifted: number;
  remindersDue: RenewalReminder[];
  /**
   * ⭐ Story 3.19 — a member with no membership year (L or V missing): an `active` one whatever the switch says; ⭐ Story 3.17a — one in
   * grace or lapsed where the fee is required (never graced, never lapsed). Should be zero; alarmed.
   */
  noAnchor: string[];
  /** ⭐ Story 3.19 — `active`, never paid, the fee OPTIONAL (3.17a: a required fee starts their grace instead). ⛔ alarmed. */
  neverPaid: string[];
  /**
   * ⭐ Story 3.17a (AC6a, DL10 A; `-647`) — in grace or lapsed although paid through a date not yet reached, or paid since their grace
   * began: the event of a stored payment was
   * lost, and this tick appended it (was 3.19's `paidInGrace`, which only counted them). Alarmed — it signals a failed append.
   */
  restoredPaid: string[];
  /** ⭐ Story 3.17a (AC2) — in grace with no known end (never paid, an event without `grace_ends_at`): ⛔ lapsed, alarmed. */
  graceWithoutEnd: string[];
  /** ⭐ Story 3.17a (AC10, `-643`) — the fee is optional again but a death report stands or the member is removed: ⛔ lifted. ⛔ alarmed. */
  liftHeld: string[];
  /**
   * ⭐ Story 3.17a (AC4) — Pariwars whose switch read failed OUTSIDE the reader (no connection, the scope could not be set): treated as
   * unreadable for this tick. The reader alarms its own failures; the caller alarms these — at most one alarm per Pariwar.
   */
  switchReadFailed: { pariwarId: string; error: string }[];
  /** The state moved since the scan, or a stream-version race. */
  skippedRaced: string[];
  /** Timed out waiting for the intake key (55P03) — retried next tick. */
  skippedLockTimeout: string[];
  /** Any other error — retried next tick. */
  failed: { memberId: string; error: string }[];
  /** Not started because the budget ran out (or the job was aborted) — retried next tick. */
  unprocessed: string[];
  /**
   * ⭐ Story 3.14a (DL1 A) — a reminder due today was WITHHELD: a death report stands for the member (the claim module's ONE
   * predicate, read under the intake key). Listed only when a reminder day matched — ⛔ "reported members scanned"; the
   * member's marker / grace / lapse ran as for anyone. ⛔ alarmed (a normal population, like `neverPaid`). Counted inside the
   * candidate transaction like the other counters (`3.19-CR2-W4` — over-counts only if COMMIT fails after the push). Means a
   * standing death report ONLY (a removed member is listed in `removed`, Story 3.14b).
   */
  deathReported: string[];
  /**
   * ⭐ Story 3.14b (`2026-12-19-613` DL5 A) — a reminder due today was WITHHELD: the member is removed (moderation status
   * `terminated` — `moderation/removed.ts`), ⛔ a suspended member. Counted only when a reminder day matched and no death
   * report stands (a member both reported and removed is in `deathReported` only — every withheld reminder counted once);
   * ⛔ alarmed; counted inside the candidate transaction (`3.19-CR2-W4`).
   */
  removed: string[];
  /**
   * The next tick's `startAfter`: the last candidate started when some were left `unprocessed`; when NONE started (the job was
   * aborted before the first candidate) the `startAfter` this tick was GIVEN — the ring does not move, ⛔ it does not reset;
   * else null (a full pass).
   */
  resumeAfter: string | null;
}

/**
 * ⭐ Story 3.17 (DL7) — is the joining (and renewal) fee REQUIRED in this Pariwar? INJECTED by the caller (the `apps/jobs`
 * wrapper reads `joining_fee_required` under a named SAVEPOINT, once per Pariwar per tick) so `feature-flags` stays out of
 * the domain package. Called on the candidate's OWN scope transaction. A THROW means the switch could not be read: that
 * candidate's grace, grace expiry and reminders are SKIPPED this tick (I8 — a grace delayed by a day harms no one; a
 * wrong grace could cost a membership the Panel said nobody loses). ⚠ Named for the NON-default (TR15): `true` = the fee
 * required (today's renewal); `false` — the shipped default — = optional: ⛔ grace, ⛔ expiry, ⛔ reminder.
 * ⭐ Story 3.17a — also called once per Pariwar BEFORE the candidates, on a scope transaction of its own.
 *
 * ⚠⛔ CONTRACT (code review 2026-11-28, R5 / R46): a reader that runs SQL MUST recover its OWN failure with a SAVEPOINT
 * (`ROLLBACK TO SAVEPOINT` before it rethrows or returns). This function does NOT do it for the reader (it could — opening a
 * SAVEPOINT around the reader call here would remove the reliance on every reader's author, deferred: W19): it catches the throw
 * and RETURNS, and `withPariwarScope` then COMMITs — but a transaction left aborted by a failed statement (25P02) turns that
 * COMMIT into a silent ROLLBACK, so this candidate's Day-0 `member.valid_through_reached` marker (written above, already
 * counted in `validThroughReached`) is LOST. The `apps/jobs` reader does it (`createJoiningFeeRequiredReader`, proven by a
 * real-SQL-failure leg); a reader that only throws a plain JS error is safe without one.
 */
export type FeeRequiredReader = (tx: Db, client: pg.PoolClient, pariwarId: ids.PariwarId) => Promise<boolean>;

export interface RenewalTickOptions {
  /** REQUIRED — ⛔ a default: a caller that forgot it would grace members while the fee is optional. */
  readonly isFeeRequired: FeeRequiredReader;
  /**
   * ⚠ TEST SEAM — production passes NOTHING (the scan stays cross-tenant). The live-DB suites run files in parallel; an
   * unscoped tick would also move OTHER files' back-dated members. Scopes the scan to these Pariwars (Story 3.14 review R2-P8;
   * the lock-in expiry tick's `pariwarIds` is the same seam).
   */
  readonly pariwarIds?: readonly string[];
  /**
   * ⚠ TEST SEAM (Story 3.19 AC6) — production passes NOTHING. Runs after pre-classification and BEFORE each remaining
   * candidate's transaction (outside it), so a test can commit a payment or a confirmation in exactly that window.
   */
  readonly afterPreClassify?: (memberId: string) => Promise<void>;
  /**
   * ⚠ TEST SEAM (3.17a code review) — production passes NOTHING. Runs INSIDE the candidate's transaction, after the lift's two
   * guards passed and BEFORE its append, so a test can commit a removal in exactly that window.
   */
  readonly beforeLiftAppend?: (memberId: string) => Promise<void>;
  /** `SET LOCAL lock_timeout` for the scan and per candidate (ms). */
  readonly lockTimeoutMs?: number;
  /** `SET LOCAL statement_timeout` for the scan and per candidate (ms). */
  readonly statementTimeoutMs?: number;
  /** Wall-clock budget for the whole tick (ms). Candidates not started within it are `unprocessed`. Omitted ⇒ none. */
  readonly budgetMs?: number;
  /** Monotonic clock for the budget (ms). Defaults to `performance.now` (⛔ the wall clock). A test seam. */
  readonly elapsedClock?: () => number;
  /** The job's abort signal — checked BETWEEN candidates. */
  readonly signal?: AbortSignal;
  /** Start the ring AFTER this member id — the previous tick's `resumeAfter`. Omitted ⇒ from the lowest id. */
  readonly startAfter?: string;
}

/** One scanned member with the raw inputs of its membership year. */
export interface RenewalScanRow {
  readonly memberId: string;
  readonly pariwarId: string;
  readonly state: string;
  readonly lockInRows: readonly LockInEnteredRow[];
  readonly identityVerifiedAt: Date | null;
  readonly payments: readonly MembershipPayment[];
  /** ⭐ 3.17a code review (`-647`) — in grace or lapsed with a receipt newer than their latest `grace_entered`; false for `active`. */
  readonly paidSinceGrace: boolean;
}

/**
 * ⭐ Story 3.17a code review (`2026-12-25-647` item 1) — TRUE when a stored payment is newer than the member's LATEST
 * `member.grace_entered`. A payment made since the grace began returns a member to `active`; one still in grace or lapsed
 * despite it has lost that event. It catches what "paid through a date not yet reached" cannot: the date passed before this
 * run, or there is no anchor. No `grace_entered` ⇒ FALSE. The ONE definition: the scan and the candidate's own read use it.
 * `member` / `pariwar` are column references or bind placeholders — never values.
 */
function paidSinceGraceSql(member: string, pariwar: string): string {
  return `EXISTS (
    SELECT 1 FROM vyawastha_shulk_receipts r2
     WHERE r2.member_id = ${member} AND r2.pariwar_id = ${pariwar}
       AND r2.paid_at > (SELECT eg.occurred_at FROM events_log eg
                          WHERE eg.stream_id = ${member} AND eg.event_type = 'member.grace_entered'
                          ORDER BY eg.event_version DESC LIMIT 1))`;
}

/** The candidate's own read of `paidSinceGraceSql`, under the intake key. */
async function readPaidSinceGrace(client: pg.PoolClient, pariwarId: string, memberId: string): Promise<boolean> {
  const { rows } = await client.query<{ paid_since_grace: boolean }>(
    `SELECT ${paidSinceGraceSql('$1::uuid', '$2::uuid')} AS paid_since_grace`,
    [memberId, pariwarId],
  );
  return rows[0]!.paid_since_grace;
}

/** Positive safe integer, or a RangeError naming the option (the values are interpolated into `SET LOCAL`). */
function requirePositiveInt(name: string, v: number): number {
  if (!Number.isSafeInteger(v) || v <= 0) throw new RangeError(`[renewal-lifecycle] ${name} must be a positive integer (got ${v})`);
  return v;
}

/**
 * Format a Date as an IST calendar-date string (YYYY-MM-DD). IST = UTC+5:30 = +330 min. Used for
 * reminder offset matching so a daily cron firing at any UTC time within the IST calendar day still
 * produces the correct match (fixed-ms division is off by one across DST / leap days — P4 fix).
 */
function toISTDateString(date: Date): string {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

/**
 * The member scan (Story 3.19 AC6; ⭐ widened by Story 3.17a AC4). ONE query returns: every `active-in-grace` and every
 * `lapsed-unpaid` member, whatever their join date (a first-year member who was graced must be found again; a lapsed one may have
 * paid without an event, or be lifted when the fee is optional again); every `active` member with ⛔ receipt, whatever their join date
 * (their 90 days start as soon as the fee is required); and the `active` payers past the year bound below.
 * `cutoff` = `now + 1 day` (computed in TypeScript — ⛔ SQL `now()`): EXISTS any
 * `member.lock_in_entered` with `occurred_at + 1 year ≤ cutoff` (⛔ "the latest" — a later lock-in would break the bound; the
 * day's margin absorbs `interval '1 year'`'s session-time-zone arithmetic around 29 Feb). ⛔ `GREATEST(L, V)` (Postgres ignores
 * NULLs). Returns the raw inputs — the fold is
 * TypeScript's. Its own `BEGIN READ ONLY` transaction with `SET LOCAL lock_timeout` / `statement_timeout` / `jit = off`
 * (3.14 R1-P1 and its Debug Log: 45 ms with JIT off vs 571 ms with it); a bound reached THROWS and releases the connection.
 *
 * ⭐ 3.17a code review (`-647`): a row in grace or lapsed also carries `paid_since_grace` (a boolean, `paidSinceGraceSql`).
 *
 * ⭐ DELIBERATE (checklist family 9; 3.14 R1-P4's shape) — this scan bypasses the per-Pariwar tenant check on purpose: it reads
 * EVERY Pariwar's `members`, `events_log`, `member_kyc_profiles` and `vyawastha_shulk_receipts` on the service login (BYPASSRLS
 * in production — `SERVICE_DATABASE_URL`; the superuser locally and in CI). Why: the membership year comes round for every
 * member (`-585`) and the tick is ONE platform-wide job with no request to take a Pariwar from — 3.8's receipt scan and 3.14's
 * lock-in scan are the precedents. ⭐ Story 3.17a: it now also returns members who never paid and members who have LAPSED — the first
 * because their grace starts here, the second because only this scan can find a payment whose event was lost, or a Pariwar that
 * stopped requiring the fee. Its reach is still CANDIDATE DISCOVERY ONLY: it returns ids, a state, instants and receipt ids (⛔
 * name, mobile, KYC strength or any other personal field — `identity_verified_at` is a timestamp), writes nothing, and every
 * mutation runs afterwards in `withPariwarScope(candidate.pariwarId)`, re-reading state and the year there under the intake
 * key. ⛔ Re-examine when: the scan reads or returns anything beyond ids, a state and instants; it writes; it is called from a
 * request path; the per-candidate work stops running in the candidate's own `withPariwarScope`; or the service login's posture
 * changes (roster Row 26).
 */
export async function selectRenewalCandidates(
  pool: pg.Pool,
  cutoff: Date,
  opts: { pariwarIds?: readonly string[]; lockTimeoutMs?: number; statementTimeoutMs?: number } = {},
): Promise<RenewalScanRow[]> {
  const pariwarIds = opts.pariwarIds ? [...opts.pariwarIds] : null;
  const lockTimeoutMs = requirePositiveInt('lockTimeoutMs', opts.lockTimeoutMs ?? RENEWAL_DEFAULT_LOCK_TIMEOUT_MS);
  const statementTimeoutMs = requirePositiveInt('statementTimeoutMs', opts.statementTimeoutMs ?? RENEWAL_DEFAULT_STATEMENT_TIMEOUT_MS);
  type Row = {
    member_id: string;
    pariwar_id: string;
    state: string;
    lock_in_at: Date[] | null;
    lock_in_versions: number[] | null;
    identity_verified_at: Date | null;
    paid_at: Date[] | null;
    receipt_ids: string[] | null;
    paid_since_grace: boolean;
  };
  const client = await pool.connect();
  let rows: Row[];
  try {
    await client.query('BEGIN READ ONLY');
    // Integers validated above — the interpolation is safe (SET LOCAL takes no bind parameter).
    await client.query(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
    await client.query(`SET LOCAL statement_timeout = ${statementTimeoutMs}`);
    await client.query('SET LOCAL jit = off');
    ({ rows } = await client.query<Row>(
      `SELECT m.member_id, m.pariwar_id, m.state::text AS state,
              li.lock_in_at, li.lock_in_versions,
              k.identity_verified_at,
              rc.paid_at, rc.receipt_ids,
              CASE WHEN m.state = 'active' THEN false
                   ELSE ${paidSinceGraceSql('m.member_id', 'm.pariwar_id')}
              END AS paid_since_grace
         FROM members m
         LEFT JOIN member_kyc_profiles k ON k.member_id = m.member_id AND k.pariwar_id = m.pariwar_id
         LEFT JOIN LATERAL (
           SELECT array_agg(el.occurred_at ORDER BY el.event_version) AS lock_in_at,
                  array_agg(el.event_version ORDER BY el.event_version) AS lock_in_versions
             FROM events_log el
            WHERE el.stream_id = m.member_id AND el.event_type = 'member.lock_in_entered'
         ) li ON true
         LEFT JOIN LATERAL (
           SELECT array_agg(r.paid_at ORDER BY r.paid_at, r.receipt_id) AS paid_at,
                  array_agg(r.receipt_id::text ORDER BY r.paid_at, r.receipt_id) AS receipt_ids
             FROM vyawastha_shulk_receipts r
            WHERE r.member_id = m.member_id AND r.pariwar_id = m.pariwar_id
         ) rc ON true
        WHERE m.state IN ('active', 'active-in-grace', 'lapsed-unpaid')
          AND ($2::uuid[] IS NULL OR m.pariwar_id = ANY($2::uuid[]))
          AND (
            m.state IN ('active-in-grace', 'lapsed-unpaid')
            OR NOT EXISTS (
              SELECT 1 FROM vyawastha_shulk_receipts r1
               WHERE r1.member_id = m.member_id AND r1.pariwar_id = m.pariwar_id
            )
            OR EXISTS (
              SELECT 1 FROM events_log e1
               WHERE e1.stream_id = m.member_id
                 AND e1.event_type = 'member.lock_in_entered'
                 AND e1.occurred_at + interval '1 year' <= $1
            )
          )
        ORDER BY m.member_id`,
      [cutoff, pariwarIds],
    ));
    await client.query('COMMIT');
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      client.release(true);
      throw err;
    }
    client.release();
    throw err;
  }
  client.release();
  return rows.map((r) => {
    const at = r.lock_in_at ?? [];
    const versions = r.lock_in_versions ?? [];
    const paid = r.paid_at ?? [];
    const rid = r.receipt_ids ?? [];
    return {
      memberId: r.member_id,
      pariwarId: r.pariwar_id,
      state: r.state,
      lockInRows: at.map((occurredAt, i) => ({ occurredAt, eventVersion: Number(versions[i]) })),
      identityVerifiedAt: r.identity_verified_at,
      payments: paid.map((paidAt, i) => ({ paidAt, receiptId: rid[i]! })),
      paidSinceGrace: r.paid_since_grace,
    };
  });
}

/** What this tick knows about a Pariwar's switch (Story 3.17a, AC4). */
export type FeeSwitch = 'required' | 'optional' | 'unreadable';

/**
 * What a member needs from the tick (Story 3.19 AC6; Story 3.17a AC4 / AC4a):
 *   · `restore`           in grace or lapsed although paid through a date not yet reached, or paid since their grace began
 *                         (`-647`) — append the lost payment event;
 *   · `lift`              the fee is optional and the member is in grace or lapsed — back to `active` (guards inside the transaction);
 *   · `due`               the marker, a transition or a reminder may be owed;
 *   · `not-due`           an `active` member paid ahead;
 *   · `never-paid`        `active`, never paid, the fee optional — the normal population, counted;
 *   · `no-anchor`         no membership year — ⛔ graced, ⛔ lapsed, counted and alarmed;
 *   · `lapsed`            lapsed, unpaid, the fee required — nothing to do until they pay;
 *   · `switch-unreadable` the answer depends on the switch and the switch could not be read — skipped this tick.
 * Only the first three open a transaction.
 */
export type RenewalClassification =
  | 'restore'
  | 'lift'
  | 'due'
  | 'not-due'
  | 'never-paid'
  | 'no-anchor'
  | 'lapsed'
  | 'switch-unreadable';

/**
 * ⭐ THE one classification — the SAME function before the transaction and under the key; every state × year × switch row has an answer
 * (Story 3.17a Task 1.3). First match wins, in AC4a's order: a payment outranks the switch; the lift is decided from the STATE before
 * the year is looked at (else a member with no year, or in their first one, would never be lifted). Called with `'unreadable'` it gives
 * exactly the answers that do not need the switch.
 */
export function classifyRenewalCandidate(
  state: string,
  year: MembershipYear,
  now: Date,
  fee: FeeSwitch,
  paidSinceGrace: boolean,
): RenewalClassification {
  const p = year.paidThrough;
  if (state !== 'active') {
    // `active-in-grace` / `lapsed-unpaid` — the scan and the in-transaction guard admit no other state.
    if (paidSinceGrace || (p !== null && now.getTime() < p.getTime())) return 'restore';
    if (fee === 'optional') return 'lift';
    // A paid member in grace keeps their transaction: it logs the skip, as it did before 3.17a.
    if (fee === 'unreadable') return state === 'active-in-grace' && p !== null ? 'due' : 'switch-unreadable';
    if (year.anchor === null) return 'no-anchor';
    return state === 'active-in-grace' ? 'due' : 'lapsed';
  }
  if (year.anchor === null) return 'no-anchor';
  if (p === null) return fee === 'required' ? 'due' : fee === 'optional' ? 'never-paid' : 'switch-unreadable';
  return now.getTime() < p.getTime() ? 'not-due' : 'due';
}

/** Has a `valid_through_reached` already been emitted for THIS P (occurred_at ≥ P)? */
async function hasValidThroughReachedSince(client: pg.PoolClient, memberId: string, paidThrough: Date): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT 1 FROM events_log
      WHERE stream_id = $1 AND event_type = 'member.valid_through_reached' AND occurred_at >= $2
      LIMIT 1`,
    [memberId, paidThrough],
  );
  return rows.length > 0;
}

type CandidateOutcome = 'done' | 'raced' | 'restored' | 'lift-held' | 'grace-without-end' | RenewalClassification;

/**
 * Run one renewal-lifecycle tick at `now` (see the header). Each candidate runs in its OWN committed `withPariwarScope` tx
 * (own-committing — tests assert on their members, never counts across the DB). A throw from the SCAN propagates (the job
 * fails; the next daily tick runs); a candidate's failure never does.
 */
export async function runRenewalLifecycleTick(
  pool: pg.Pool,
  now: Date,
  opts: RenewalTickOptions,
): Promise<RenewalTickResult> {
  const lockTimeoutMs = requirePositiveInt('lockTimeoutMs', opts.lockTimeoutMs ?? RENEWAL_DEFAULT_LOCK_TIMEOUT_MS);
  const statementTimeoutMs = requirePositiveInt('statementTimeoutMs', opts.statementTimeoutMs ?? RENEWAL_DEFAULT_STATEMENT_TIMEOUT_MS);
  const budgetMs = opts.budgetMs === undefined ? undefined : requirePositiveInt('budgetMs', opts.budgetMs);
  const elapsed = opts.elapsedClock ?? (() => performance.now());
  const startedAt = elapsed();
  const cap = (v: number): number => (budgetMs === undefined ? v : Math.min(v, budgetMs));

  const scanned = await selectRenewalCandidates(pool, new Date(now.getTime() + DAY_MS), {
    ...(opts.pariwarIds ? { pariwarIds: opts.pariwarIds } : {}),
    lockTimeoutMs: cap(lockTimeoutMs),
    statementTimeoutMs: cap(statementTimeoutMs),
  });

  const result: RenewalTickResult = {
    scanned: scanned.length,
    candidates: 0,
    validThroughReached: 0,
    graceEntered: 0,
    graceExpired: 0,
    lifted: 0,
    remindersDue: [],
    noAnchor: [],
    neverPaid: [],
    restoredPaid: [],
    graceWithoutEnd: [],
    liftHeld: [],
    switchReadFailed: [],
    skippedRaced: [],
    skippedLockTimeout: [],
    failed: [],
    unprocessed: [],
    deathReported: [],
    removed: [],
    resumeAfter: null,
  };

  // ⭐ Story 3.17a (AC4) — the switch, ONCE per Pariwar that has a never-paid, in-grace or lapsed row, each in a short scope
  // transaction of its own, inside the budget and the abort check. A Pariwar absent from the map afterwards was not read.
  const needsSwitch = (row: RenewalScanRow): boolean => row.state !== 'active' || row.payments.length === 0;
  const switches = new Map<string, { fee: FeeSwitch; err?: unknown }>();
  for (const pariwarId of new Set(scanned.filter(needsSwitch).map((row) => row.pariwarId))) {
    if (opts.signal?.aborted || (budgetMs !== undefined && elapsed() - startedAt >= budgetMs)) break;
    let answer: boolean | undefined;
    let readerFailed = false;
    try {
      await withPariwarScope(pool, pariwarId, async (tx, client) => {
        await client.query(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
        await client.query(`SET LOCAL statement_timeout = ${statementTimeoutMs}`);
        try {
          answer = await opts.isFeeRequired(tx, client, ids.pariwarId(pariwarId));
        } catch (err) {
          readerFailed = true;
          throw err;
        }
      });
      switches.set(pariwarId, { fee: answer === true ? 'required' : 'optional' });
    } catch (err) {
      if (answer !== undefined) {
        // The read itself succeeded; only closing its (read-only) transaction failed. The answer stands.
        switches.set(pariwarId, { fee: answer ? 'required' : 'optional' });
        continue;
      }
      switches.set(pariwarId, { fee: 'unreadable', err });
      // The reader alarms its own failure. A failure around it is this tick's to report (⛔ it never ends the tick).
      if (!readerFailed) result.switchReadFailed.push({ pariwarId, error: lockInExpiryFailureMessage(err) });
    }
  }

  // Pre-classify in TypeScript (3.14 R2-P4) — only rows with work to do open a transaction.
  const due: RenewalScanRow[] = [];
  for (const row of scanned) {
    const known = switches.get(row.pariwarId);
    const c = classifyRenewalCandidate(row.state, deriveMembershipYear(row), now, known?.fee ?? 'unreadable', row.paidSinceGrace);
    if (c === 'no-anchor') result.noAnchor.push(row.memberId);
    else if (c === 'never-paid') result.neverPaid.push(row.memberId);
    else if (c === 'due' || c === 'lift' || c === 'restore') due.push(row);
    // The budget (or the abort) stopped the reads before this Pariwar's — the row waits for the next tick.
    else if (c === 'switch-unreadable' && known === undefined) result.unprocessed.push(row.memberId);
    // 'not-due' / 'lapsed' / 'switch-unreadable' (the Pariwar's read failed, alarmed once) — dropped uncounted.
  }
  const candidates = orderLockInCandidatesFrom(due, opts.startAfter);

  let lastStarted: string | null = null;
  let spent = false;
  for (const c of candidates) {
    // The first candidate may exceed the budget so the ring advances; cancellation prevents EVERY new candidate.
    if (!spent && lastStarted !== null && budgetMs !== undefined && elapsed() - startedAt >= budgetMs) spent = true;
    if (!spent && opts.signal?.aborted) spent = true;
    if (spent) {
      result.unprocessed.push(c.memberId);
      continue;
    }
    lastStarted = c.memberId;
    result.candidates += 1;
    try {
      if (opts.afterPreClassify) await opts.afterPreClassify(c.memberId);
      const outcome = await withPariwarScope(pool, c.pariwarId, async (tx, client): Promise<CandidateOutcome> => {
        const memberId = ids.memberId(c.memberId);
        const pariwarId = ids.pariwarId(c.pariwarId);

        // (a) Timeouts — integers validated above.
        await client.query(`SET LOCAL lock_timeout = ${lockTimeoutMs}`);
        await client.query(`SET LOCAL statement_timeout = ${statementTimeoutMs}`);
        // (b) ⭐ The intake key FIRST — unconditional (AC7 (b); DL7 (B): every receipt writer takes it too). ⭐ Story 3.14a
        // keeps the answer: it decides ONLY whether step (3) pushes a reminder (⛔ the marker, the switch read, grace or lapse) — ⭐ Story 3.17a: and whether step (4) lifts.
        const deathReported = await lockAndReadDeathReport(client, pariwarId, memberId);
        // (c) The CURRENT state, replayed unbounded (⛔ the cache, ⛔ the bounded `getMemberStateAt`).
        const state: MemberLifecycleState = await getCurrentMemberState(tx, memberId);
        if (state !== 'active' && state !== 'active-in-grace' && state !== 'lapsed-unpaid') return 'raced';
        // (d) The year UNBOUNDED (⛔ as of `now` — a payment committed after the tick started must be seen).
        const year = await getMembershipYear(tx, pariwarId, memberId, null);
        const paidThrough = year.paidThrough;
        // (e) Re-classify under the key — first the answers that do NOT need the switch.
        const paidSinceGrace = state !== 'active' && (await readPaidSinceGrace(client, c.pariwarId, c.memberId));
        const beforeSwitch = classifyRenewalCandidate(state, year, now, 'unreadable', paidSinceGrace);

        // (1) ⭐ Story 3.17a (AC6a, DL10 A; `-647`) — paid through a date not yet reached, or since their grace began, but still in
        // grace or lapsed: the payment is stored and its event is missing. Append it, whatever the switch says and even if it cannot be read.
        if (beforeSwitch === 'restore') {
          const receipt = await getLatestReceipt(tx, pariwarId, memberId);
          if (receipt === null) throw new Error('renewal restore: the member has paid but no receipt was read');
          await projectMemberState(client, {
            memberId,
            pariwarId,
            eventType: 'member.vyawastha_shulk_paid',
            payload: {
              from_state: state,
              to_state: 'active',
              trigger: 'vyawastha_shulk_paid',
              actor: 'system',
              utr: receipt.utr,
              amount_inr: receipt.amountInr,
              kind: 'renewal',
            },
            actorId: null,
          });
          return 'restored';
        }
        if (beforeSwitch === 'no-anchor' || beforeSwitch === 'not-due') return beforeSwitch;

        // (2) Day-0 marker (identity in the reducer) — once per P, before the switch (a fact, not a consequence — 3.17 DL7). Paid
        // members only: a member who never paid has no P.
        if (state === 'active' && paidThrough !== null && !(await hasValidThroughReachedSince(client, c.memberId, paidThrough))) {
          await projectMemberState(client, {
            memberId,
            pariwarId,
            eventType: 'member.valid_through_reached',
            payload: { from_state: 'active', to_state: 'active', trigger: 'valid_through_reached', actor: 'system' },
            actorId: null,
          });
          result.validThroughReached += 1;
        }

        // (3) ⭐ Story 3.17 (DL7) — the switch: this tick's answer for the Pariwar when it was read before the ring, else the reader (it
        // memoises per Pariwar per tick). Fee optional (the default) ⇒ ⛔ grace, ⛔ expiry, ⛔ reminder; a read error ⇒ the same skip this
        // tick, logged; required ⇒ renewal.
        const known = switches.get(c.pariwarId);
        let feeRequired: boolean;
        try {
          if (known?.fee === 'unreadable') throw known.err;
          feeRequired = known === undefined ? await opts.isFeeRequired(tx, client, pariwarId) : known.fee === 'required';
        } catch (err) {
          getLogger().error(
            { component: 'renewal-lifecycle', pariwarId: c.pariwarId, err },
            'joining_fee_required unreadable — grace, expiry and the reminders due today skipped this tick (reminders fire only on their exact day and are not retried)',
          );
          return 'done';
        }

        const cls = classifyRenewalCandidate(state, year, now, feeRequired ? 'required' : 'optional', paidSinceGrace);
        // (4) ⭐ Story 3.17a (AC10; `-642` PQ2 A, `-643`) — the fee is optional: grace and lapse end, except for a member reported dead or
        // removed (they stay as they are until found alive or restored). A SUSPENDED member IS lifted.
        if (cls === 'lift') {
          if (deathReported || (await isMemberRemoved(tx, pariwarId, memberId))) return 'lift-held';
          if (opts.beforeLiftAppend) await opts.beforeLiftAppend(c.memberId);
          await client.query('SAVEPOINT renewal_lift');
          await projectMemberState(client, {
            memberId,
            pariwarId,
            eventType: 'member.fee_requirement_lifted',
            payload: { from_state: state, to_state: 'active', trigger: 'fee_requirement_lifted', actor: 'system' },
            actorId: null,
          });
          // ⭐ 3.17a code review — moderation does ⛔ take the intake key, so a removal can commit between the check above and
          // the append. Read AGAIN after it: a removal the append's version counted is visible now (a later one conflicts on
          // the version). Removed ⇒ undo the append (`-643`).
          if (await isMemberRemoved(tx, pariwarId, memberId)) {
            await client.query('ROLLBACK TO SAVEPOINT renewal_lift');
            await client.query('RELEASE SAVEPOINT renewal_lift');
            return 'lift-held';
          }
          await client.query('RELEASE SAVEPOINT renewal_lift');
          result.lifted += 1;
          return 'done';
        }
        if (cls !== 'due') return cls;
        if (!feeRequired) return 'done'; // an `active` payer past P: the marker only

        // (5) The fee is REQUIRED — ONE transition per tick (monotonic), guarded on the current replayed state.
        let graceEnd: Date | null;
        if (state === 'active') {
          graceEnd = graceEndFor({ paidThrough, now });
          if (graceEnd === null) return 'done'; // P ≤ now < P + 1 d
          await projectMemberState(client, {
            memberId,
            pariwarId,
            eventType: 'member.grace_entered',
            payload: {
              from_state: 'active',
              to_state: 'active-in-grace',
              trigger: 'grace_entered',
              actor: 'system',
              grace_ends_at: graceEnd.toISOString(),
            },
            actorId: null,
          });
          result.graceEntered += 1;
        } else {
          graceEnd = effectiveGraceEnd({ paidThrough, recordedGraceEnd: await readLatestGraceEnd(tx, pariwarId, memberId, null) });
          if (graceEnd === null) return 'grace-without-end';
          if (now.getTime() >= graceEnd.getTime()) {
            await projectMemberState(client, {
              memberId,
              pariwarId,
              eventType: 'member.grace_expired',
              payload: { from_state: 'active-in-grace', to_state: 'lapsed-unpaid', trigger: 'grace_expired', actor: 'system' },
              actorId: null,
            });
            result.graceExpired += 1;
            return 'done';
          }
        }

        // Reminder cadence, for a member in grace — on the IST calendar day of B + offset (P4 fix), B = the end − 91 d (3.17a AC5).
        // The ONLY place a reminder is decided.
        const cycleStart = addUtcDays(graceEnd, -GRACE_END_OFFSET_DAYS);
        const todayIST = toISTDateString(now);
        for (const offset of RENEWAL_REMINDER_OFFSETS) {
          if (toISTDateString(addUtcDays(cycleStart, offset)) === todayIST) {
            // ⭐ Story 3.14a (DL1 A) — a standing death report: no reminder, listed instead (the offsets are distinct — at most once).
            if (deathReported) {
              result.deathReported.push(c.memberId);
              continue;
            }
            // ⭐ Story 3.14b (DL5 A) — a REMOVED member: no reminder, listed instead. AFTER the death guard (counted once), and
            // only on a matching offset (one read per reminder day, ⛔ per candidate). Unlocked — see the header.
            if (await isMemberRemoved(tx, pariwarId, memberId)) {
              result.removed.push(c.memberId);
              continue;
            }
            result.remindersDue.push({
              memberId: c.memberId,
              pariwarId: c.pariwarId,
              reminderOffsetDays: offset,
              validThrough: cycleStart,
              graceRemainingDays: Math.max(0, Math.ceil((graceEnd.getTime() - now.getTime()) / DAY_MS)),
            });
          }
        }
        return 'done';
      });
      if (outcome === 'raced') result.skippedRaced.push(c.memberId);
      else if (outcome === 'no-anchor') result.noAnchor.push(c.memberId);
      else if (outcome === 'never-paid') result.neverPaid.push(c.memberId);
      else if (outcome === 'restored') result.restoredPaid.push(c.memberId);
      else if (outcome === 'lift-held') result.liftHeld.push(c.memberId);
      else if (outcome === 'grace-without-end') result.graceWithoutEnd.push(c.memberId);
      // 'done' / 'not-due' (a payment landed since the scan) / 'lapsed' — not counted.
    } catch (err) {
      if (isLockInExpiryLockTimeout(err)) result.skippedLockTimeout.push(c.memberId);
      else if (err instanceof MemberStreamConcurrencyError) result.skippedRaced.push(c.memberId);
      else result.failed.push({ memberId: c.memberId, error: lockInExpiryFailureMessage(err) });
    }
  }

  // ⭐ Code review round 2 (R6) — a tick that started NOTHING (aborted before the first candidate) keeps the position it was given;
  // `lastStarted` is null then, and returning null would reset the caller's ring to the lowest id.
  return { ...result, resumeAfter: result.unprocessed.length > 0 ? (lastStarted ?? opts.startAfter ?? null) : null };
}
