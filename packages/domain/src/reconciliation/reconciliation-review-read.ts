// The cross-member reconciliation-review queue read — Story 9.8 (Task 3, the crux; AC1/AC2, D4/D5).
//
// EVERY existing reconciliation/history read is single-scope (one alertId / cycleId / memberId). There is
// NO `reconciliation_cases` projection table (Decision D5: metadata-is-an-event, minimize new schema) and
// NO cross-member reader. This module builds the first one: a bounded, pariwar-scoped scan that enumerates
// every OPEN reconciliation case, deduped open-vs-resolved with the EXISTING `hasLiveConfirmation` chain +
// the new reject marker, ordered by a DERIVED deadline (no persisted deadline field exists).
//
// ── The bound that keeps it safe (D5) ─────────────────────────────────────────────────────────────────
// A case spans TWO stream families — mismatch / self-verify / confirmed / reversed / rejected ride the
// ALERT stream (stream_id = alertId), while statement-upload / manual-transcription ride the POOL stream
// (stream_id = poolId). The scan is bounded to currently-RECONCILING cycles (alerts in `live` / `closed` —
// `settled` is done, pre-live states have no reconciliation yet), so the working set is the handful of
// live cycles per Pariwar. That bound is what makes the final `limit` safe: the rows are sorted by deadline
// proximity BEFORE the slice, so the clamp can never hide the most-urgent case (it is, by construction,
// in-window). The scan excludes settled/pre-live cycles by design — logged as the deliberate bound.
//
// ── Deadline proximity is DERIVED, not a field (D4) ───────────────────────────────────────────────────
// FR-50: "closer to Day-15 = higher priority." No deadline column exists (schema/alerts.ts). For a CLOSED
// cycle the deadline is the calendar-aware reconciliation tail (`reconciliationTailDeadline` off the
// `alert.closed` instant); for a still-LIVE cycle we sort by the expected Day-15 close (pool-open + the
// standard window). Computed per case in memory over the bounded set.
//
// ── What blocks a closed drive from being marked checked (Story 7.12, AC6) ────────────────────────────
// Once a cycle has closed and its checking period has passed, the queue also shows what stops a pool from settling:
//   · an entered UTR with ⛔ statement line — DERIVED here as a `mismatch` case, reason `no_statement_entry`. ⛔ No event is written and
//     the member is told nothing until a trustee acts. ⛔ Only once a statement uploaded AFTER the close has been read: before that,
//     nobody is invited to reject members whose payments were never checked, and the `takeover` row says what is missing instead.
//     ⭐ And only once EVERY account of the family is covered for EVERY day of the drive (Story 7.18; `2026-12-31-745`): a donor may pay into either.
//     ⛔ Nor while ANY readable statement of that pool is still unread (`-652`, second dated line);
//   · a REVERSED payment, as soon as it is reversed (in a live cycle too), until a trustee confirms or rejects it — on a drive already
//     marked Verified as well, in a cycle already `settled` as well. The drive stays Verified (DL12).
// "Is this payment resolved?" is `settlement-read.ts`'s one function, for this list, the detail and the settle read. A pool that is
// already `settled` has ⛔ no row except a reversed payment's. The derived rows sort LAST — a named departure (`2026-12-26-652`) from the
// deadline order: one drive with many of them must not push a dated case past Trustee-Lite's first 50. And one place in five of the page
// is KEPT for them, so that older rows ⛔ hide them for good.
//
// ── A payment whose statement was WITHDRAWN (Story 7.16; `2026-12-30-729`) ─────────────────────────────
// A reviewer may withdraw a statement that should not have been in the drive. That changes no payment, and leaves two things for this list:
//   · a payment CONFIRMED on it that no other statement of the drive shows is a `mismatch` case, reason `statement_withdrawn`, from the moment of the
//     withdrawal (in a live cycle too), until a trustee reverses it or a statement that shows it is added. It wins over whatever else the member's row said,
//     and it is a derived row: one mistaken withdrawal can make hundreds;
//   · a MISMATCH on one of its lines no longer counts. The line may be in another drive than the member's (`wrong_pool`), so its statement is asked for by
//     the line, ⛔ in the drives loaded here.
//
// All reads are tenant-scoped (RLS + an explicit `pariwar_id` predicate) and live in @twt/domain (it owns
// events_log; it cannot import @twt/events — the turbo cycle). Transport-free + decryption-free: the
// apps/api boundary decrypts member identity + mints the screenshot signed URL (AC2).

import { and, eq, inArray, or, sql } from 'drizzle-orm';

import { reconciliationTailDeadline, type HolidayWindow } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { AlertId, ClaimId, CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { alerts } from '../schema/alerts.js';
import { eventsLog } from '../schema/events_log.js';
import { pools } from '../schema/pools.js';
import {
  CONFIRMED_EVENT_TYPE,
  CONFIRMED_PAYLOAD_MEMBER_KEY,
  CONFIRMED_PAYLOAD_POOL_KEY,
  REVERSED_CONFIRMED_EVENT_ID_KEY,
} from '../contribution/read.js';
import { CONTRIBUTION_MISMATCH_EVENT_TYPE } from '../contribution/history.js';
import { CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE } from '../contribution/write.js';
import {
  amountMismatchExcessPaise,
  classifyAmountMismatchDirection,
  getPoolContributionContext,
  type AmountMismatchDirection,
} from '../pool/contribution-binding.js';
import { DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS, computeStaffTakeover } from '../nominee-console/takeover.js';
import { POOL_OPENED_FOR_CONTRIBUTIONS_EVENT_TYPE } from '../nominee-console/read.js';
import { listEntriesForPools } from './entries.js';
import { NO_BANK_RECORDED, differentBanks, isSameBankOnEvents, listFamilyBanks, type FamilyBank } from './family-banks-read.js';
import { alertLiveWindowOf, type AlertWindowEvent } from './matcher-reads.js';
import {
  STATEMENT_EVENT_COLUMNS,
  STATEMENT_EVENT_TYPES,
  accountOf,
  foldPaymentStates,
  foldStatementFacts,
  isClosedUnread,
  isPaymentResolved,
  isTranscriptionRequestOpen,
  listStatementsWithSavedRows,
  missingStatementOf,
  openPayments,
  paymentKey,
  readDriveCoverage,
  statementStatus,
  statementsWithFailedDays,
  type DriveCoverage,
  type MissingStatement,
  type PaymentEvent,
  type PaymentState,
  type TranscriptionRequest,
} from './settlement-read.js';
import {
  RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
  RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
  RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
  RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
} from './events.js';
import { CONFIRMATION_LINE_COLUMNS, findConfirmationsWithoutStatement, findWithdrawnLines, type ConfirmationLineEvent } from './withdrawn-lines-read.js';

/** The four kinds of open reconciliation case the queue surfaces (each closes a reserved Epic-9 seam). */
export type ReconciliationCaseType = 'mismatch' | 'self_verify' | 'manual_transcription' | 'takeover';

/** A resolved case's lifecycle status (queue rows are always `open`; the detail read can be any). */
export type ReconciliationCaseStatus = 'open' | 'confirmed' | 'rejected';

/** The standard contribution window in whole days (FR-22 Day-15 hard close) — the live-cycle proximity clock. */
export const CONTRIBUTION_STANDARD_WINDOW_DAYS = 15;

/** Defensive cap on the reconciling-cycle scan (a Pariwar never has this many live cycles at once). MUST
 *  match the `.limit(500)` literal below — the domain-accessor-invariants gate requires an inline integer
 *  literal there (not an identifier), so this constant exists only for the truncation-detection compare. */
const RECONCILING_CYCLE_SCAN_CAP = 500;

/** Default/cap for the returned queue length (mirrors the r9-voting / cycle-freeze queue ceiling). */
const QUEUE_DEFAULT_LIMIT = 50;
const QUEUE_MAX_LIMIT = 200;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The derived reason for an entered UTR that no statement line matches (Story 7.12) — already in the reject vocabulary. */
const NO_STATEMENT_ENTRY = 'no_statement_entry';
/** The derived reason for a confirmed payment whose only statement was withdrawn (Story 7.16). ⛔ In the reject vocabulary: it is reversed first. */
export const STATEMENT_WITHDRAWN_REASON = 'statement_withdrawn';

/**
 * Is this attested payment waiting for a trustee because no statement line matches it (Story 7.12, AC6)? Shared by the list and the
 * detail, so the two can ⛔ never disagree. `checkingEndedAt` is the end of a CLOSED cycle's checking period, `null` while it is live.
 */
function isNoStatementEntry(input: {
  readonly state: PaymentState | undefined;
  readonly checkingEndedAt: Date | null;
  /** {@link DriveCoverage.mayBeListed}: every account of the family was looked at for every day, and ⛔ readable statement is still unread. */
  readonly mayBeListed: boolean;
  readonly now: Date;
}): input is typeof input & { checkingEndedAt: Date } {
  return (
    input.checkingEndedAt !== null &&
    input.now.getTime() >= input.checkingEndedAt.getTime() &&
    input.mayBeListed &&
    !isPaymentResolved(input.state) &&
    input.state?.resolution !== 'reversed' && // listed as a reversed payment instead
    input.state?.resolution !== 'statement_withdrawn' // listed as a confirmed payment that lost its statement (Story 7.16)
  );
}

/**
 * When the pool's `takeover` row was raised, or `null` for no row (Story 7.12, AC6). On a CLOSED cycle statements — added by anyone, staff included — that
 * show what the drive needs clear it ({@link DriveCoverage.hasWhatItNeeds}, Story 7.18). Without that, the row is raised by
 * the nominee-disengaged clock as before, and
 * in any case once the checking period is over: that missing statement is what keeps the drive from being marked checked.
 */
function takeoverRaisedAt(input: {
  readonly closed: boolean;
  readonly checkingEndedAt: Date | null;
  /** {@link DriveCoverage.hasWhatItNeeds}. ⛔ Not `mayBeListed`: with everybody confirmed one account's statement is enough. */
  readonly hasWhatItNeeds: boolean;
  readonly poolOpenAt: Date | undefined;
  readonly lastNomineeEngagedAt: Date | null;
  readonly thresholdDays: number;
  readonly now: Date;
}): Date | null {
  if (input.closed && input.hasWhatItNeeds) return null;
  if (input.poolOpenAt !== undefined) {
    const verdict = computeStaffTakeover({
      lastEngagedAt: input.lastNomineeEngagedAt,
      poolOpenAt: input.poolOpenAt,
      thresholdDays: input.thresholdDays,
      now: input.now,
    });
    if (verdict.takeoverEligible) return verdict.effectiveLastEngagedAt;
  }
  return input.checkingEndedAt !== null && input.now.getTime() >= input.checkingEndedAt.getTime() ? input.checkingEndedAt : null;
}

/** The later of two instants; `null` counts as "never". */
function latest(a: Date | null, b: Date | null): Date | null {
  if (a === null || b === null) return a ?? b;
  return a.getTime() >= b.getTime() ? a : b;
}

/** When the oldest of these requests was raised; `null` when there is none. */
function oldestOpen(open: readonly { readonly raisedAt: Date }[]): Date | null {
  return open.reduce<Date | null>((oldest, { raisedAt }) => (oldest === null || raisedAt < oldest ? raisedAt : oldest), null);
}

/** Build the stable synthetic case key (the detail + action path segment). */
export function buildCaseKey(caseType: ReconciliationCaseType, poolId: string, memberId: string | null): string {
  return `${caseType}:${poolId}:${memberId ?? ''}`;
}

/** Parse a case key back into its parts. Returns null on a malformed key. */
export function parseCaseKey(
  caseKey: string,
): { caseType: ReconciliationCaseType; poolId: string; memberId: string | null } | null {
  const parts = caseKey.split(':');
  if (parts.length !== 3) return null;
  const [caseType, poolId, memberRaw] = parts as [string, string, string];
  if (
    caseType !== 'mismatch' &&
    caseType !== 'self_verify' &&
    caseType !== 'manual_transcription' &&
    caseType !== 'takeover'
  ) {
    return null;
  }
  if (poolId.length === 0) return null;
  return { caseType, poolId, memberId: memberRaw.length > 0 ? memberRaw : null };
}

/** One open reconciliation case (queue row) — NON-PII provenance; the boundary assembles identity/URLs. */
export interface ReconciliationCaseRow {
  readonly caseKey: string;
  readonly caseType: ReconciliationCaseType;
  readonly poolId: PoolId;
  readonly alertId: AlertId | null;
  readonly memberId: string | null;
  /** The machine mismatch reason for a mismatch/self-verify case; null otherwise. */
  readonly mismatchReason: string | null;
  /** The derived reconciliation-tail deadline (calendar-aware); null when not derivable. */
  readonly deadlineAt: Date | null;
  /** When the latest case-marking event was raised. */
  readonly raisedAt: Date;
  /** The latest self-verify screenshot object key for this case (null if none) — the detail mints the URL. */
  readonly screenshotObjectKey: string | null;
  /**
   * Story 9.11 (AC3) — the over-payment excess in paise, so operators recognise an over-payment in the LIST
   * WITHOUT opening the case. Non-null ONLY for an `amount_mismatch` case whose derived direction is `over`
   * (deposited > expected); null for an under-payment, any non-amount_mismatch case, or a non-derivable one.
   */
  readonly overpaymentExcessPaise: number | null;
  /** On a derived `no_statement_entry` row (Story 7.12) and a `statement_withdrawn` one (Story 7.16): it sorts after every other, here and on Trustee-Lite. */
  readonly derived?: true;
  /**
   * Story 7.12 — on a drive's `takeover` row only: what is wrong with its statements, by {@link missingStatementOf}. `failed` (Story
   * 7.14): one cannot be read, and a person must decide. `after_close`: none from after the close has been read. `unread`: one is waiting.
   */
  readonly missingStatement?: MissingStatement | null;
}

export interface ListOpenReconciliationCasesResult {
  readonly rows: ReconciliationCaseRow[];
  /** True when the deadline-sorted set exceeded `limit` — the operator is told the list may be truncated. */
  readonly truncated: boolean;
}

interface CycleInfo {
  readonly cycleId: CycleFreezeCommitId;
  readonly alertId: AlertId;
  readonly currentState: string;
  /** The `alert.closed` instant (undefined while live). */
  closeInstant?: Date;
  /** The pool-open instant (earliest `pool.opened_for_contributions` across the cycle's pools). */
  poolOpenAt?: Date;
  /** Its `alert.live` and `alert.closed` events: the drive's first and last day. */
  readonly window: AlertWindowEvent[];
}

/**
 * List every OPEN reconciliation case in the Pariwar, ordered by deadline proximity (closest first) —
 * AC1. A case is OPEN iff its payment is not RESOLVED ({@link isPaymentResolved}: a live confirmation, or a rejection newer than
 * the last reversal). Case types:
 *   · mismatch / self_verify — a member's (pool, member) reconciliation is unresolved. MERGED per
 *     (pool, member): a mismatch with an attached self-verify screenshot is ONE case (type=mismatch,
 *     screenshot attached), never two rows. Per-logical-case dedup keeps the LATEST provenance
 *     (closes the 9.7 duplicate-self-verify-upload re-trigger). Story 7.12 adds two kinds of `mismatch` row that have no mismatch
 *     event: a reversed payment (reason null), and an entered UTR with no statement line (reason `no_statement_entry`). Story 7.16 adds a
 *     third: a confirmed payment whose only statement was withdrawn (reason `statement_withdrawn`), which wins over any other row of that member.
 *   · manual_transcription — a pool-level staff-transcription request: one row per pool while ANY of its requests is open, dated by the
 *     oldest open one (Story 7.17, AC10: files are answered one by one, so the latest request may be finished while an older one waits).
 *   · takeover — a pool whose nominee has been disengaged ≥ N days (`computeStaffTakeover`), or a closed pool still without a
 *     read statement from after its close when its checking period ends (Story 7.12).
 * Scoped to reconciling cycles (alerts in live/closed), ⛔ pools already `settled` — except for a reversed payment, which is listed
 * wherever it is. Deadline-sorted, the derived rows last, then clamped with one place in five kept for them.
 */
export async function listOpenReconciliationCases(
  db: Db,
  {
    pariwarId,
    now,
    limit,
    holidayWindows,
    takeoverThresholdDays = DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS,
  }: {
    readonly pariwarId: PariwarId;
    readonly now: Date;
    readonly limit?: number;
    /** The Pariwar's curated holiday windows (calendar-aware tail). Read once by the caller; [] = plain tail. */
    readonly holidayWindows?: readonly HolidayWindow[];
    readonly takeoverThresholdDays?: number;
  },
): Promise<ListOpenReconciliationCasesResult> {
  const windows = holidayWindows ?? [];

  // (1) The reconciling cycles: alerts in `live` / `closed`. `settled` is done; pre-live has no
  //     reconciliation yet. Bounded by a fixed literal cap (a Pariwar never has this many live at once).
  const alertRows = await db
    .select({ alertId: alerts.alertId, cycleId: alerts.cycleId, currentState: alerts.currentState })
    .from(alerts)
    .where(and(eq(alerts.pariwarId, pariwarId), inArray(alerts.currentState, ['live', 'closed'])))
    .limit(500);
  // A reversed payment on a drive already marked Verified is still someone's to decide: those are scanned for it, and only for it.
  // Only a reversal NOT yet decided: one followed by a confirmation or a rejection of the same payment must not keep its cycle in
  // every read for ever.
  const reversalStreams = await db
    .selectDistinct({ streamId: eventsLog.streamId })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventType, RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE),
        sql`NOT EXISTS (
          SELECT 1 FROM events_log d
           WHERE d.stream_id = "events_log"."stream_id"
             AND d.event_version > "events_log"."event_version"
             AND d.event_type IN (${CONFIRMED_EVENT_TYPE}, ${RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE})
             AND d.payload ->> ${CONFIRMED_PAYLOAD_POOL_KEY} = "events_log"."payload" ->> ${CONFIRMED_PAYLOAD_POOL_KEY}
             AND d.payload ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY} = "events_log"."payload" ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}
        )`,
      ),
    )
    .limit(500);
  const reversedAlerts = new Set<string>(reversalStreams.map((r) => r.streamId));
  const settledAlertRows =
    reversedAlerts.size === 0
      ? []
      : await db
          .select({ alertId: alerts.alertId, cycleId: alerts.cycleId, currentState: alerts.currentState })
          .from(alerts)
          .where(
            and(
              eq(alerts.pariwarId, pariwarId),
              eq(alerts.currentState, 'settled'),
              inArray(alerts.alertId, [...reversedAlerts] as AlertId[]),
            ),
          )
          .limit(500);
  const scannedAlertRows = [...alertRows, ...settledAlertRows];
  if (scannedAlertRows.length === 0) return { rows: [], truncated: false };
  // If the query itself hit the cap, cycles beyond it were never scanned — that must surface as truncation
  // even if the resulting (deduped, per-case) row count stays under the display limit below.
  const alertScanCapped =
    alertRows.length === RECONCILING_CYCLE_SCAN_CAP || reversalStreams.length === RECONCILING_CYCLE_SCAN_CAP;

  const cycleByAlert = new Map<string, CycleInfo>();
  const cycleIdToAlert = new Map<string, AlertId>();
  for (const a of scannedAlertRows) {
    cycleByAlert.set(a.alertId, { cycleId: a.cycleId, alertId: a.alertId, currentState: a.currentState, window: [] });
    cycleIdToAlert.set(a.cycleId, a.alertId);
  }

  // (2) The pools of those cycles → poolId ↦ alertId (the two-stream join key).
  const cycleIds = [...cycleIdToAlert.keys()] as CycleFreezeCommitId[];
  const poolRows = await db
    .select({ poolId: pools.poolId, cycleId: pools.cycleId, claimCaseId: pools.claimCaseId, currentState: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), inArray(pools.cycleId, cycleIds)));
  const poolToAlert = new Map<string, AlertId>();
  const poolIds: PoolId[] = [];
  /** Checked and final (DL12): no row of any kind, except a reversed payment's. Their pool streams are not scanned. */
  const settledPools = new Set<string>();
  for (const p of poolRows) {
    const alertId = cycleIdToAlert.get(p.cycleId);
    if (alertId === undefined) continue;
    if (p.currentState === 'settled') {
      if (!reversedAlerts.has(alertId)) continue;
      settledPools.add(p.poolId);
    } else {
      poolIds.push(p.poolId);
    }
    poolToAlert.set(p.poolId, alertId);
  }
  if (poolToAlert.size === 0) return { rows: [], truncated: false };

  const scannedStreamIds = [...new Set<string>([...cycleByAlert.keys(), ...poolIds])];

  // (3) ONE bounded scan over the reconciling streams for every case-marking + resolution + clock event.
  //     Bounded structurally by the reconciling stream set (no caller-controlled limit). The attestations are read for CLOSED
  //     cycles only (Story 7.12): nothing is derived from them while a cycle is live, and there is one per paying member.
  const closedAlertIds = alertRows.filter((a) => a.currentState === 'closed').map((a) => a.alertId as string);
  const eventRows = await db
    .select({
      ...STATEMENT_EVENT_COLUMNS,
      poolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      reason: sql<string | null>`${eventsLog.payload} ->> 'reason'`,
      mismatchReason: sql<string | null>`${eventsLog.payload} ->> 'mismatchReason'`,
      objectKey: sql<string | null>`${eventsLog.payload} ->> 'objectKey'`,
      uploadedByRole: sql<string | null>`${eventsLog.payload} ->> 'uploadedByRole'`,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
      // Story 9.11 — the carried over/under amounts (TEXT→int); NULL for legacy / non-amount_mismatch rows.
      depositedAmountPaise: sql<number | null>`(${eventsLog.payload} ->> 'depositedAmountPaise')::int`,
      expectedAmountPaise: sql<number | null>`(${eventsLog.payload} ->> 'expectedAmountPaise')::int`,
      mismatchLineId: sql<string | null>`${eventsLog.payload} ->> 'bankStatementEntryId'`,
      closeAt: sql<string | null>`${eventsLog.payload} ->> 'close_at'`,
      ...CONFIRMATION_LINE_COLUMNS,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, scannedStreamIds),
        or(
          inArray(eventsLog.eventType, [
            CONTRIBUTION_MISMATCH_EVENT_TYPE,
            RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
            RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
            CONFIRMED_EVENT_TYPE,
            RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
            // The reversal + clock events (deadline + takeover derivation); reject/confirmed above.
            'reconciliation.confirmation-reversed',
            POOL_OPENED_FOR_CONTRIBUTIONS_EVENT_TYPE,
            ...STATEMENT_EVENT_TYPES,
            'alert.live',
            'alert.closed',
          ]),
          and(eq(eventsLog.eventType, CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE), inArray(eventsLog.streamId, closedAlertIds)),
        ),
      ),
    );

  // (4) Fold the scan into per-(pool,member) member cases + per-pool cases + resolution/clock indexes.
  const attested = new Map<string, { poolId: string; memberId: string }>(); // closed cycles only — see the scan
  const statements = foldStatementFacts(eventRows);
  const paymentStates = foldPaymentStates(
    eventRows,
    await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn: statements.withdrawals, events: eventRows }),
  );
  // Story 7.16 (AC6) — ⛔ from `statements`: a "wrong pool" line is in another drive, which may be Verified, and then its events were not read here.
  const withdrawnLines = await findWithdrawnLines(db, {
    pariwarId, lineIds: eventRows.flatMap((r) => (r.eventType === CONTRIBUTION_MISMATCH_EVENT_TYPE ? [r.mismatchLineId] : [])),
  });

  interface MemberCaseAccum {
    poolId: string;
    memberId: string;
    /** The newest mismatch that COUNTS: it gives the reason and the amounts. `null`: none does, only a screenshot. */
    mismatchAt: Date | null;
    mismatchReason: string | null;
    raisedAt: Date;
    screenshotObjectKey: string | null;
    screenshotAt: Date | null;
    // Story 9.11 — the carried amounts off the latest amount_mismatch mismatch event (paise, or null legacy).
    depositedAmountPaise: number | null;
    expectedAmountPaise: number | null;
  }
  const memberCases = new Map<string, MemberCaseAccum>();
  /** Members whose mismatch rested on a withdrawn statement. */
  const mismatchDropped = new Set<string>();

  const transcriptionRequests = new Map<string, (TranscriptionRequest & { readonly raisedAt: Date })[]>(); // every one of each pool

  for (const r of eventRows) {
    const poolId = typeof r.poolId === 'string' && r.poolId.length > 0 ? r.poolId : r.streamId; // pool-stream events
    switch (r.eventType) {
      case CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE: {
        if (typeof r.memberId === 'string' && r.memberId.length > 0) {
          attested.set(paymentKey(poolId, r.memberId), { poolId, memberId: r.memberId });
        }
        break;
      }
      case CONTRIBUTION_MISMATCH_EVENT_TYPE: {
        if (typeof r.memberId !== 'string' || r.memberId.length === 0) break;
        const key = paymentKey(poolId, r.memberId);
        if (withdrawnLines.has(r.mismatchLineId ?? '')) {
          mismatchDropped.add(key);
          break;
        }
        const acc = memberCases.get(key);
        if (acc === undefined) {
          memberCases.set(key, {
            poolId,
            memberId: r.memberId,
            mismatchAt: r.occurredAt,
            mismatchReason: r.reason ?? null,
            raisedAt: r.occurredAt,
            screenshotObjectKey: null,
            screenshotAt: null,
            depositedAmountPaise: r.depositedAmountPaise ?? null,
            expectedAmountPaise: r.expectedAmountPaise ?? null,
          });
        } else {
          if (r.occurredAt >= acc.raisedAt) acc.raisedAt = r.occurredAt;
          if (acc.mismatchAt === null || r.occurredAt >= acc.mismatchAt) {
            acc.mismatchAt = r.occurredAt;
            acc.mismatchReason = r.reason ?? acc.mismatchReason;
            // Capture the carried amounts from the SAME latest mismatch event (Story 9.11).
            acc.depositedAmountPaise = r.depositedAmountPaise ?? null;
            acc.expectedAmountPaise = r.expectedAmountPaise ?? null;
          }
        }
        break;
      }
      case RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE: {
        if (typeof r.memberId !== 'string' || r.memberId.length === 0) break;
        const key = paymentKey(poolId, r.memberId);
        const acc = memberCases.get(key);
        if (acc === undefined) {
          memberCases.set(key, {
            poolId,
            memberId: r.memberId,
            mismatchAt: null,
            mismatchReason: r.mismatchReason ?? null,
            raisedAt: r.occurredAt,
            screenshotObjectKey: r.objectKey ?? null,
            screenshotAt: r.occurredAt,
            // A self-verify event carries no amounts (the mismatch event does); a later mismatch fills these.
            depositedAmountPaise: null,
            expectedAmountPaise: null,
          });
        } else {
          if (r.occurredAt >= acc.raisedAt) acc.raisedAt = r.occurredAt;
          // Per-logical-case dedup: keep the LATEST screenshot object key (9.7 re-trigger).
          if (acc.screenshotAt === null || r.occurredAt >= acc.screenshotAt) {
            acc.screenshotObjectKey = r.objectKey ?? acc.screenshotObjectKey;
            acc.screenshotAt = r.occurredAt;
          }
        }
        break;
      }
      case RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE: {
        const request = { poolId, version: r.eventVersion, objectKey: r.objectKey, raisedAt: r.occurredAt };
        const held = transcriptionRequests.get(poolId);
        if (held) held.push(request);
        else transcriptionRequests.set(poolId, [request]);
        break;
      }
      case POOL_OPENED_FOR_CONTRIBUTIONS_EVENT_TYPE: {
        const alertId = poolToAlert.get(poolId);
        const cyc = alertId ? cycleByAlert.get(alertId) : undefined;
        if (cyc && (cyc.poolOpenAt === undefined || r.occurredAt < cyc.poolOpenAt)) cyc.poolOpenAt = r.occurredAt;
        break;
      }
      case 'alert.live': {
        cycleByAlert.get(r.streamId)?.window.push(r);
        break;
      }
      case 'alert.closed': {
        const cyc = cycleByAlert.get(r.streamId);
        cyc?.window.push(r);
        if (cyc && (cyc.closeInstant === undefined || r.occurredAt > cyc.closeInstant)) cyc.closeInstant = r.occurredAt;
        break;
      }
      default:
        break;
    }
  }

  // Track nominee-engagement heartbeat for takeover (latest nominee statement-upload per pool).
  const lastNomineeEngagedAt = new Map<string, Date>();
  for (const r of eventRows) {
    if (r.eventType !== RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE) continue;
    if (r.uploadedByRole !== 'nominee') continue;
    const poolId = typeof r.poolId === 'string' && r.poolId.length > 0 ? r.poolId : r.streamId;
    const prev = lastNomineeEngagedAt.get(poolId);
    if (prev === undefined || r.occurredAt > prev) lastNomineeEngagedAt.set(poolId, r.occurredAt);
  }

  // (5) Deadline per cycle (D4): closed → calendar-aware tail; live → expected Day-15 close.
  const deadlineByAlert = new Map<string, Date | null>();
  for (const cyc of cycleByAlert.values()) {
    deadlineByAlert.set(cyc.alertId, deriveCaseDeadline(cyc, windows));
  }

  /** The end of the pool's checking period — `null` while its cycle is live. */
  const checkingEndedAtOf = (poolId: string): Date | null => {
    const alertId = poolToAlert.get(poolId);
    if (alertId === undefined || cycleByAlert.get(alertId)?.closeInstant === undefined) return null;
    return deadlineByAlert.get(alertId) ?? null;
  };
  // What each closed drive's statements prove (Story 7.18). One accounts query and one for the shared payments, ⛔ none per cycle.
  const closedPools = poolRows.flatMap((p) => {
    const alertId = settledPools.has(p.poolId) ? undefined : poolToAlert.get(p.poolId);
    const cyc = alertId === undefined ? undefined : cycleByAlert.get(alertId);
    return cyc?.closeInstant === undefined ? [] : [{ ...p, closedAt: cyc.closeInstant, days: alertLiveWindowOf(cyc.window) }];
  });
  const banks = await listFamilyBanks(db, { pariwarId, claimCaseIds: closedPools.map((p) => p.claimCaseId) });
  const coverageOf = await readDriveCoverage(db, {
    pariwarId,
    facts: statements,
    drives: closedPools.map((p) => ({ poolId: p.poolId, closedAt: p.closedAt, days: p.days, accounts: banks.get(p.claimCaseId) ?? [] })),
    unconfirmed: openPayments(attested.values(), paymentStates).unconfirmed,
  });
  const mayBeListed = (poolId: string): boolean => coverageOf.get(poolId)?.mayBeListed === true;
  const savedRows = await listStatementsWithSavedRows(db, { pariwarId, poolIds, statementEventIds: statementsWithFailedDays(statements) });

  // (6) Emit rows. A member case whose payment is not resolved is OPEN.
  const rows: ReconciliationCaseRow[] = [];

  // A reversed payment is listed even when nothing else ever raised a case for it (Story 7.12, AC6), and so is one that lost its statement (Story 7.16).
  for (const [key, state] of paymentStates) {
    const since = state.resolution === 'reversed' ? state.lastReversedAt : state.statementWithdrawnAt;
    if (since === null || memberCases.has(key)) continue;
    memberCases.set(key, {
      poolId: state.poolId,
      memberId: state.memberId,
      mismatchAt: since,
      mismatchReason: null,
      raisedAt: since,
      screenshotObjectKey: null,
      screenshotAt: null,
      depositedAmountPaise: null,
      expectedAmountPaise: null,
    });
  }

  for (const [key, acc] of memberCases) {
    const state = paymentStates.get(key);
    if (isPaymentResolved(state)) continue;
    if (!poolToAlert.has(acc.poolId)) continue; // a settled pool with no reversal, or a cycle out of scope
    if (settledPools.has(acc.poolId) && state?.resolution !== 'reversed') continue;
    const alertId = poolToAlert.get(acc.poolId) ?? null;
    if (state?.resolution === 'statement_withdrawn') {
      // ONE row for the member, and this wins: the older mismatch or screenshot was about a payment that has been confirmed since.
      rows.push({
        caseKey: buildCaseKey('mismatch', acc.poolId, acc.memberId),
        derived: true,
        caseType: 'mismatch',
        poolId: acc.poolId as PoolId,
        alertId,
        memberId: acc.memberId,
        mismatchReason: STATEMENT_WITHDRAWN_REASON,
        deadlineAt: alertId ? (deadlineByAlert.get(alertId) ?? null) : null,
        raisedAt: state.statementWithdrawnAt ?? acc.raisedAt,
        screenshotObjectKey: acc.screenshotObjectKey,
        overpaymentExcessPaise: null,
      });
      continue;
    }
    const caseType: ReconciliationCaseType = acc.mismatchAt !== null ? 'mismatch' : 'self_verify';
    // The reason a screenshot carries is that of the mismatch it answered. When that one no longer counts, neither does its reason (Story 7.16).
    if (acc.mismatchAt === null && mismatchDropped.has(key)) acc.mismatchReason = null;
    // A screenshot alone says nothing about the statement: once it could be told, the row does (AC6, first bullet).
    const unmatched =
      acc.mismatchAt === null &&
      acc.mismatchReason === null &&
      attested.has(key) &&
      isNoStatementEntry({ state, checkingEndedAt: checkingEndedAtOf(acc.poolId), mayBeListed: mayBeListed(acc.poolId), now });
    rows.push({
      caseKey: buildCaseKey(caseType, acc.poolId, acc.memberId),
      caseType,
      poolId: acc.poolId as PoolId,
      alertId,
      memberId: acc.memberId,
      mismatchReason: unmatched ? NO_STATEMENT_ENTRY : acc.mismatchReason,
      deadlineAt: alertId ? (deadlineByAlert.get(alertId) ?? null) : null,
      raisedAt: (state?.resolution === 'reversed' ? latest(acc.raisedAt, state.lastReversedAt) : null) ?? acc.raisedAt,
      screenshotObjectKey: acc.screenshotObjectKey,
      overpaymentExcessPaise: deriveOverpaymentExcessPaise(acc.mismatchReason, acc.depositedAmountPaise, acc.expectedAmountPaise),
    });
  }

  // An entered UTR that no statement line matches (Story 7.12, AC6). A member who already has a case above is on the list already.
  for (const [key, { poolId, memberId }] of attested) {
    if (memberCases.has(key) || !poolToAlert.has(poolId) || settledPools.has(poolId)) continue;
    const verdict = {
      state: paymentStates.get(key),
      checkingEndedAt: checkingEndedAtOf(poolId),
      mayBeListed: mayBeListed(poolId),
      now,
    };
    if (!isNoStatementEntry(verdict)) continue;
    rows.push({
      caseKey: buildCaseKey('mismatch', poolId, memberId),
      derived: true,
      caseType: 'mismatch',
      poolId: poolId as PoolId,
      alertId: poolToAlert.get(poolId) ?? null,
      memberId,
      mismatchReason: NO_STATEMENT_ENTRY,
      deadlineAt: verdict.checkingEndedAt,
      raisedAt: verdict.checkingEndedAt,
      screenshotObjectKey: null,
      overpaymentExcessPaise: null, // no deposit was found, so there is no amount
    });
  }

  for (const [poolId, requests] of transcriptionRequests) {
    if (!poolToAlert.has(poolId)) continue; // settled
    // One row per pool, for as long as any of its requests is open. A later statement of ANY bank answers here, but ⛔ not one of the family's other account
    // (Story 7.18); the trustee's warning also asks for the same bank.
    const raisedAt = oldestOpen(requests.filter((q) => isTranscriptionRequestOpen(q, statements)));
    if (raisedAt === null) continue;
    const alertId = poolToAlert.get(poolId) ?? null;
    rows.push({
      caseKey: buildCaseKey('manual_transcription', poolId, null),
      caseType: 'manual_transcription',
      poolId: poolId as PoolId,
      alertId,
      memberId: null,
      mismatchReason: null,
      deadlineAt: alertId ? (deadlineByAlert.get(alertId) ?? null) : null,
      raisedAt,
      screenshotObjectKey: null,
      overpaymentExcessPaise: null, // a pool-level transcription case has no amount fact
    });
  }

  // Takeover cases: a reconciling pool whose nominee has been disengaged ≥ N days, or whose late statement is missing.
  for (const poolId of poolIds) {
    const alertId = poolToAlert.get(poolId);
    const cyc = alertId ? cycleByAlert.get(alertId) : undefined;
    const raisedAt = takeoverRaisedAt({
      closed: cyc?.closeInstant !== undefined,
      checkingEndedAt: checkingEndedAtOf(poolId),
      hasWhatItNeeds: coverageOf.get(poolId)?.hasWhatItNeeds === true,
      poolOpenAt: cyc?.poolOpenAt,
      lastNomineeEngagedAt: lastNomineeEngagedAt.get(poolId) ?? null,
      thresholdDays: takeoverThresholdDays,
      now,
    });
    if (raisedAt === null) continue;
    rows.push({
      missingStatement: missingStatementOf({ poolId, facts: statements, savedRows, coverage: coverageOf.get(poolId) ?? null }),
      caseKey: buildCaseKey('takeover', poolId, null),
      caseType: 'takeover',
      poolId: poolId as PoolId,
      alertId: alertId ?? null,
      memberId: null,
      mismatchReason: null,
      deadlineAt: alertId ? (deadlineByAlert.get(alertId) ?? null) : null,
      raisedAt,
      screenshotObjectKey: null,
      overpaymentExcessPaise: null, // a takeover case has no amount fact
    });
  }

  // (7) Sort: the derived rows after everything else (Stories 7.12, 7.16), then by deadline proximity ascending
  //     (nulls last), tiebreak raisedAt asc then caseKey asc; clamp.
  rows.sort((a, b) => {
    const last = Number(a.derived === true) - Number(b.derived === true);
    if (last !== 0) return last;
    const da = a.deadlineAt?.getTime() ?? Number.POSITIVE_INFINITY;
    const dbb = b.deadlineAt?.getTime() ?? Number.POSITIVE_INFINITY;
    if (da !== dbb) return da - dbb;
    const ra = a.raisedAt.getTime();
    const rb = b.raisedAt.getTime();
    if (ra !== rb) return ra - rb;
    return a.caseKey < b.caseKey ? -1 : a.caseKey > b.caseKey ? 1 : 0;
  });

  const effectiveLimit = clampLimit(limit, { default: QUEUE_DEFAULT_LIMIT, cap: QUEUE_MAX_LIMIT });
  const truncated = alertScanCapped || rows.length > effectiveLimit;
  // One place in five is kept for the derived rows: `takeover` rows for families that never upload never clear, and would fill the page.
  const derived = rows.filter((r) => r.derived === true);
  const kept = Math.min(derived.length, Math.floor(effectiveLimit / 5));
  const others = rows.filter((r) => r.derived !== true).slice(0, effectiveLimit - kept);
  return { rows: [...others, ...derived.slice(0, effectiveLimit - others.length)], truncated };
}

/**
 * The over-payment excess in paise for a LIST row (Story 9.11, AC3) — non-null ONLY when the case is an
 * `amount_mismatch` whose canonical direction is `over`. Direction is derived by {@link classifyAmountMismatchDirection}
 * (never an inline compare); an under-payment / non-amount_mismatch / non-derivable case yields null so the
 * list flag lights up strictly for over-payments. The list scan carries no per-entry fallback (only the
 * detail read does), so a legacy no-amounts row simply does not flag — the operator still sees it on open.
 */
function deriveOverpaymentExcessPaise(
  mismatchReason: string | null,
  depositedPaise: number | null,
  expectedPaise: number | null,
): number | null {
  if (mismatchReason !== 'amount_mismatch') return null;
  if (depositedPaise === null || expectedPaise === null) return null;
  if (!Number.isInteger(depositedPaise) || !Number.isInteger(expectedPaise)) return null;
  if (classifyAmountMismatchDirection({ expectedPaise, depositedPaise }) !== 'over') return null;
  return amountMismatchExcessPaise({ expectedPaise, depositedPaise });
}

/** Derive a cycle's reconciliation deadline (D4). Closed → calendar-aware tail; live → expected Day-15 close. */
function deriveCaseDeadline(cyc: CycleInfo, windows: readonly HolidayWindow[]): Date | null {
  if (cyc.closeInstant !== undefined) {
    // The window year is resolved inside reconciliationTailDeadline; pass the Pariwar's curated set.
    return reconciliationTailDeadline(cyc.closeInstant, windows).tailDeadlineAt;
  }
  if (cyc.poolOpenAt !== undefined) {
    // Still live: the proximity clock is the expected Day-15 hard close (FR-22).
    return new Date(cyc.poolOpenAt.getTime() + CONTRIBUTION_STANDARD_WINDOW_DAYS * MS_PER_DAY);
  }
  return null;
}

// ── The per-case detail assembler (AC2) ────────────────────────────────────────────────────────────────

/** A bank-statement entry near the case window (amounts are integer paise; date is the raw string date). */
export interface CaseBankEntry {
  readonly entryId: string;
  readonly amountPaise: number;
  readonly valueDate: string | null;
  readonly transactionIdUtr: string | null;
}

/** A provenance note surfaced on the case (statement-upload / manual-transcription context). */
export interface CaseNote {
  readonly kind: string;
  readonly at: Date;
  readonly detail: string | null;
}

/** The raw one-screen review context (AC2). Identity decryption + the screenshot signed URL are the
 *  apps/api boundary's job — this primitive is transport-free + decryption-free. */
export interface ReconciliationCaseDetail {
  readonly caseKey: string;
  readonly caseType: ReconciliationCaseType;
  /** ⭐ A payment that lost its statement (Story 7.16) is `confirmed`, with the reason `statement_withdrawn`: nothing about it has changed yet. */
  readonly status: ReconciliationCaseStatus;
  /**
   * Story 7.12 (W1) — is there really a case for this member in this pool? A case key is only text, and `status` answers `open` for any
   * member. `true` on the LIST's own terms (a mismatch, a screenshot, a reversed payment, or an entered number no statement matches
   * once the checking period is over), or when the payment has been decided. `null` for a pool-level key. ⛔ A trustee's decision without it.
   */
  readonly memberCaseExists: boolean | null;
  readonly poolId: PoolId;
  readonly alertId: AlertId | null;
  readonly memberId: string | null;
  readonly mismatchReason: string | null;
  readonly deadlineAt: Date | null;
  readonly raisedAt: Date | null;
  /** The member's UTR attestation for this cycle, if any (member cases only). */
  readonly attestation: {
    readonly utr: string | null;
    readonly attestedAt: Date | null;
    readonly expectedAmountInr: number | null;
  } | null;
  readonly bankEntries: CaseBankEntry[];
  /** The latest self-verify screenshot object key (member cases); null if none. The boundary mints the URL. */
  readonly screenshotObjectKey: string | null;
  readonly notes: CaseNote[];
  /** The live confirmed event id — the reverse target (AC6). Non-null only for a `confirmed` case. */
  readonly confirmedEventId: string | null;
  /**
   * Story 9.11 (AC3) — the derived over/under direction + signed excess for an `amount_mismatch` case, so a
   * helpdesk operator sees "over by ₹X" (or "under by ₹X") on the one-screen review context. `null` for any
   * non-`amount_mismatch` case (wrong_pool / no_statement_entry / self_verify / takeover / …), or when the
   * amounts are not derivable. Direction is derived by the CANONICAL {@link classifyAmountMismatchDirection}
   * (never an inline compare); `excessPaise` = deposited − expected (positive over-payment, negative under).
   */
  readonly amountMismatch: { readonly direction: AmountMismatchDirection; readonly excessPaise: number } | null;
  /** Story 7.14 (AC6) — what is wrong with the drive's statements: the list's own answer. */
  readonly missingStatement: MissingStatement | null;
  /** Story 7.14 (AC7) — the drive's files whose deposits nobody could check. */
  readonly uncheckedStatements: UncheckedStatements;
  /** The claim the drive collects for: for the accounts' labels, which the boundary makes. */
  readonly claimCaseId: ClaimId;
  /** Story 7.14 (AC7, DL8) — one entry per account of the family. ⛔ Number, holder or IFSC. */
  readonly familyBanks: readonly FamilyBank[];
  /**
   * Story 7.18 (AC6) — on an undecided member's case of a CLOSED drive, else `null`: what its statements prove, account by account. A fact for the trustee; it blocks nothing.
   * ⭐ Such a case means that a payment is not confirmed, so both accounts are needed.
   */
  readonly statementCoverage: DriveCoverage | null;
  /** The drive's last day to pay, where it is known. */
  readonly lastDay: string | null;
  /** Story 7.17 (AC8) — on an open member's case of a closed drive: each statement from after the close that was read from a list staff added. */
  readonly handReadStatements: readonly HandReadStatement[];
  /** Story 7.16 (AC9) — on a member's case that waits for a person: the statements withdrawn from this drive, oldest first. A fact, ⛔ a warning. */
  readonly withdrawnStatements: readonly { readonly at: Date; readonly reasonCode: string }[];
  /**
   * Story 7.16 (AC9) — the list's own answer to "were the statements looked at?": every account for every day, and none left unread
   * ({@link DriveCoverage.mayBeListed}, Story 7.18); `null` while the drive is open. ⛔ Not "what was read SINCE the withdrawal": staff may add the right file first and withdraw the wrong one after.
   */
  readonly statementsChecked: boolean | null;
  /** Story 7.16 (code review) — on a payment that lost its statement: its bank line has no number to search for, so ⛔ no case may say "it is not in the statement". */
  readonly paymentUnsearchable: boolean;
}

/** The days a statement read from a list covers. A fact for the trustee: it blocks nothing (`2026-12-27-676`, A1). */
export interface HandReadStatement {
  /** `null`: the claim names no bank. */
  readonly bankCode: string | null;
  /** Which of the family's accounts it is from (Story 7.18); `null`: nobody knows. */
  readonly accountRank: number | null;
  readonly coversFrom: string;
  readonly coversTo: string;
  /** It starts after the drive's first day: it does not show the payments before. */
  readonly startsLate: boolean;
}

/** How many of a drive's statements hold deposits nobody could check (Story 7.14, DL7). */
export interface UncheckedStatements {
  /** … or its request was closed by a reviewer because it cannot be read, or is no longer stored (Story 7.17, DL9). */
  readonly setAside: number;
  /** Opened, and no payments could be read from it. ⛔ One since read with rows. */
  readonly empty: number;
  /**
   * Waiting for staff to read it by hand: a LATER statement OF THE SAME BANK that has been read answers it (`2026-12-26-667`), of the same ACCOUNT where both name
   * one (Story 7.18), and so does its own list
   * or a reviewer who closed it (Story 7.17).
   */
  readonly awaitingTranscription: number;
  /** Failed, or still waiting its turn, and none of its lines saved (`2026-12-26-667`). ⛔ One read from a list: its lines are saved, if it has any. */
  readonly notYetRead: number;
}

/**
 * Assemble ONE case's full review context (AC2). Resolves the case's cycle (pool → alert), the member's
 * attestation + the pool's expected amount, the pool's bank-statement entries, the latest self-verify
 * screenshot key, provenance notes, and the case status (confirmed/rejected/open + the reverse target).
 * Works for a confirmed case too (NOT in the open queue) so the `reverse` action can reach it (AC6). Returns
 * `null` when the pool is absent in this Pariwar. Compound-read failure is the caller's posture: each section
 * degrades independently (a null field = "unavailable"), never a throw.
 */
export async function getReconciliationCaseDetail(
  db: Db,
  {
    pariwarId,
    caseKey,
    now,
    holidayWindows,
    takeoverThresholdDays = DEFAULT_STAFF_TAKEOVER_THRESHOLD_DAYS,
  }: {
    readonly pariwarId: PariwarId;
    readonly caseKey: string;
    /** The instant the case is read at — the list's own `now` (Story 7.12: a derived case exists only from a given instant). */
    readonly now: Date;
    readonly takeoverThresholdDays?: number;
    readonly holidayWindows?: readonly HolidayWindow[];
  },
): Promise<ReconciliationCaseDetail | null> {
  const parsed = parseCaseKey(caseKey);
  if (parsed === null) return null;
  const { caseType, poolId, memberId } = parsed;
  const windows = holidayWindows ?? [];

  // The pool's cycle + amount context (also the existence check).
  const poolCtx = await getPoolContributionContext(db, pariwarId, poolId as PoolId);
  if (poolCtx === null) return null;

  // The cycle's alert + its live/closed instants (for the deadline).
  const [alertRow] = await db
    .select({ alertId: alerts.alertId, currentState: alerts.currentState })
    .from(alerts)
    .where(and(eq(alerts.pariwarId, pariwarId), eq(alerts.cycleId, poolCtx.cycleId)))
    .limit(1);
  const alertId = alertRow?.alertId ?? null;

  // Resolve close instant (deadline) + the case markers/attestation/screenshot from one scan of the streams.
  const streamIds = [poolId, ...(alertId ? [alertId] : [])];
  const rows = await db
    .select({
      ...STATEMENT_EVENT_COLUMNS,
      uploadedByRole: sql<string | null>`${eventsLog.payload} ->> 'uploadedByRole'`,
      bankCode: sql<string | null>`${eventsLog.payload} ->> 'bankCode'`,
      pPoolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      pMemberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      utr: sql<string | null>`${eventsLog.payload} ->> 'utr'`,
      reason: sql<string | null>`${eventsLog.payload} ->> 'reason'`,
      mismatchReason: sql<string | null>`${eventsLog.payload} ->> 'mismatchReason'`,
      objectKey: sql<string | null>`${eventsLog.payload} ->> 'objectKey'`,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
      // Story 9.11 (AC1/AC3) — the carried over/under amounts on an `amount_mismatch` payload. The JSONB
      // `->>` returns TEXT; the `::int` cast makes pg return a real integer (or NULL for a legacy no-amounts
      // event / a non-amount_mismatch reason) — never a raw string / NaN into the throwing direction helper.
      depositedAmountPaise: sql<number | null>`(${eventsLog.payload} ->> 'depositedAmountPaise')::int`,
      expectedAmountPaise: sql<number | null>`(${eventsLog.payload} ->> 'expectedAmountPaise')::int`,
      // Review fix (Story 9.11) — the exact bank entry the matcher compared against, so the legacy-amount
      // fallback below can match UNAMBIGUOUSLY even when two statement entries share a UTR (a re-uploaded
      // statement). Present on every mismatch event (schema: nullable, not optional).
      bankStatementEntryId: sql<string | null>`${eventsLog.payload} ->> 'bankStatementEntryId'`,
      closeAt: sql<string | null>`${eventsLog.payload} ->> 'close_at'`,
      ...CONFIRMATION_LINE_COLUMNS,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, streamIds),
        inArray(eventsLog.eventType, [
          CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE,
          CONTRIBUTION_MISMATCH_EVENT_TYPE,
          RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
          RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
          ...STATEMENT_EVENT_TYPES,
          POOL_OPENED_FOR_CONTRIBUTIONS_EVENT_TYPE,
          CONFIRMED_EVENT_TYPE,
          RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
          'reconciliation.confirmation-reversed',
          'alert.live',
          'alert.closed',
        ]),
      ),
    );

  let closeInstant: Date | undefined;
  let attestationUtr: string | null = null;
  let attestationAt: Date | null = null;
  let mismatchReason: string | null = null;
  let raisedAt: Date | null = null;
  // Story 9.11 — the carried amounts off the LATEST amount_mismatch mismatch event (paise, or null legacy).
  let carriedDepositedPaise: number | null = null;
  let carriedExpectedPaise: number | null = null;
  // Review fix (Story 9.11) — the SAME latest mismatch event's own bank entry id, for an unambiguous
  // legacy-fallback match (see deriveAmountMismatchDirection).
  let carriedBankStatementEntryId: string | null = null;
  let screenshotObjectKey: string | null = null;
  let screenshotAt: Date | null = null;
  // Story 7.12 — the member's payment events in THIS pool, folded by the shared function below.
  const paymentEvents: (PaymentEvent & ConfirmationLineEvent)[] = [];
  const statements = foldStatementFacts(rows);
  const { uploads, read } = statements;
  const days = alertLiveWindowOf(rows);
  const transcriptionRequests: (TranscriptionRequest & { bankCode: string | null; raisedAt: Date })[] = [];
  const bankOf = new Map<string, string>(); // statement → the bank it was uploaded for
  let mismatchAt: Date | null = null; // of the newest mismatch that counts
  let mismatchDropped = false; // one rested on a withdrawn statement (Story 7.16)
  let screenshotReason: string | null = null;
  let poolOpenAt: Date | undefined;
  let lastNomineeEngagedAt: Date | null = null;
  const notes: CaseNote[] = [];

  // A pool-level case (memberId === null: takeover/manual_transcription) has NO member-scoped provenance
  // of its own — it must never fold another member's mismatch/screenshot/confirmed/rejected events off the
  // shared alert/pool stream (a cross-member data leak + a false confirmed/rejected status for this case).
  // Story 7.12 (W1) — and ⛔ this member's events in ANOTHER pool of the cycle: they share the alert's stream.
  const belongsToMember = (r: { readonly pMemberId: string | null; readonly pPoolId: string | null }): boolean =>
    memberId !== null && r.pMemberId === memberId && r.pPoolId === poolId;
  let caseMarked = false;
  // Story 7.16 (AC6) — asked in the LINE's own drive: this read loads the member's drive only.
  const withdrawnLines = await findWithdrawnLines(db, {
    pariwarId, lineIds: rows.flatMap((r) => (r.eventType === CONTRIBUTION_MISMATCH_EVENT_TYPE && belongsToMember(r) ? [r.bankStatementEntryId] : [])),
  });

  for (const r of rows) {
    switch (r.eventType) {
      case 'alert.closed':
        if (closeInstant === undefined || r.occurredAt > closeInstant) closeInstant = r.occurredAt;
        break;
      case CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE:
        if (belongsToMember(r) && (attestationAt === null || r.occurredAt >= attestationAt)) {
          attestationUtr = r.utr ?? attestationUtr;
          attestationAt = r.occurredAt;
        }
        break;
      case CONTRIBUTION_MISMATCH_EVENT_TYPE:
        if (belongsToMember(r)) {
          if (withdrawnLines.has(r.bankStatementEntryId ?? '')) {
            mismatchDropped = true;
            break;
          }
          caseMarked = true;
          raisedAt = latest(raisedAt, r.occurredAt);
          if (mismatchAt === null || r.occurredAt >= mismatchAt) {
            mismatchAt = r.occurredAt;
            mismatchReason = r.reason ?? mismatchReason;
            // Capture the carried amounts from the SAME (latest) mismatch event that set the reason, so the
            // over/under derivation reflects the current mismatch — not a stale earlier one (Story 9.11).
            carriedDepositedPaise = r.depositedAmountPaise ?? null;
            carriedExpectedPaise = r.expectedAmountPaise ?? null;
            carriedBankStatementEntryId = r.bankStatementEntryId ?? null;
          } else {
            mismatchReason = mismatchReason ?? r.reason ?? null;
          }
        }
        break;
      case RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE:
        if (belongsToMember(r)) {
          caseMarked = true;
          if (screenshotAt === null || r.occurredAt >= screenshotAt) {
            screenshotObjectKey = r.objectKey ?? screenshotObjectKey;
            screenshotAt = r.occurredAt;
          }
          screenshotReason ??= r.mismatchReason ?? null;
          if (raisedAt === null || r.occurredAt >= raisedAt) raisedAt = r.occurredAt;
        }
        break;
      case RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE:
        notes.push({ kind: 'manual_transcription', at: r.occurredAt, detail: r.reason ?? null });
        transcriptionRequests.push({ poolId, version: r.eventVersion, objectKey: r.objectKey, bankCode: r.bankCode, raisedAt: r.occurredAt });
        // ⛔ A member's case: the request is the POOL's, and would put its own date on every member of that pool.
        if (memberId === null && (raisedAt === null || r.occurredAt >= raisedAt)) raisedAt = r.occurredAt;
        break;
      case RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE:
        notes.push({ kind: 'statement_uploaded', at: r.occurredAt, detail: null });
        if (r.bankCode !== null) bankOf.set(r.eventId, r.bankCode);
        if (r.uploadedByRole === 'nominee') lastNomineeEngagedAt = latest(lastNomineeEngagedAt, r.occurredAt);
        break;
      case POOL_OPENED_FOR_CONTRIBUTIONS_EVENT_TYPE:
        if (poolOpenAt === undefined || r.occurredAt < poolOpenAt) poolOpenAt = r.occurredAt;
        break;
      case CONFIRMED_EVENT_TYPE:
      case 'reconciliation.confirmation-reversed':
      case RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE:
        if (belongsToMember(r)) {
          paymentEvents.push({
            eventType: r.eventType,
            eventId: r.eventId,
            eventVersion: r.eventVersion,
            occurredAt: r.occurredAt,
            poolId: r.pPoolId,
            memberId: r.pMemberId,
            reversedConfirmedEventId: r.reversedConfirmedEventId,
            confirmedLineId: r.confirmedLineId,
            utrFromMember: r.utrFromMember,
          });
        }
        break;
      default:
        break;
    }
  }
  // The reason a screenshot carries is that of the mismatch it answered: when that one no longer counts, neither does its reason.
  if (mismatchReason === null && !mismatchDropped) mismatchReason = screenshotReason;
  const withoutStatement = await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn: statements.withdrawals, events: paymentEvents });
  const payment = memberId === null ? undefined : foldPaymentStates(paymentEvents, withoutStatement).get(paymentKey(poolId, memberId));
  /** Story 7.16 (AC5) — confirmed, and no statement of the drive shows it any more. ⭐ Still `confirmed`, so that today's *Reverse* works on it as it is. */
  const lostStatement = payment?.resolution === 'statement_withdrawn';
  // `rejected` only while the rejection STANDS: rejected, then confirmed, then reversed is open again (Story 7.12).
  const status: ReconciliationCaseStatus =
    payment?.resolution === 'confirmed' || lostStatement ? 'confirmed' : payment?.resolution === 'rejected' ? 'rejected' : 'open';
  /** Waits for a person: what else may hold this payment is worth saying. */
  const isUndecided = memberId !== null && (status === 'open' || lostStatement);

  // Bank entries for the pool (integer paise). Bounded by the cycle's uploaded statements.
  let bankEntries: CaseBankEntry[] = [];
  try {
    const entries = await listEntriesForPools(db, { pariwarId, poolIds: [poolId as PoolId] });
    bankEntries = entries.map((e) => ({
      entryId: e.entryId,
      amountPaise: e.amount,
      valueDate: e.transactionDate ?? null,
      transactionIdUtr: e.transactionIdUtr ?? null,
    }));
  } catch {
    bankEntries = []; // section degrades to empty — never a throw (the AR-45 compound-read posture)
  }

  const deadlineAt =
    closeInstant !== undefined
      ? reconciliationTailDeadline(closeInstant, windows).tailDeadlineAt
      : null;

  // Story 7.18 — what the drive's statements prove, by the list's own function. EVERYBODY's payments in this pool, ⛔ this member's alone; nothing of them leaves.
  const familyBanks = (await listFamilyBanks(db, { pariwarId, claimCaseIds: [poolCtx.claimCaseId] })).get(poolCtx.claimCaseId) ?? [];
  let coverage: DriveCoverage | null = null;
  if (closeInstant !== undefined) {
    const inPool = rows.flatMap((r) => (r.pPoolId === poolId ? [{ ...r, poolId: r.pPoolId, memberId: r.pMemberId }] : []));
    const states = foldPaymentStates(inPool, await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn: statements.withdrawals, events: inPool }));
    const entered = inPool.flatMap((r) => (r.eventType === CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE && r.memberId ? [{ poolId, memberId: r.memberId }] : []));
    const drives = [{ poolId, closedAt: closeInstant, days, accounts: familyBanks }];
    coverage = (await readDriveCoverage(db, { pariwarId, facts: statements, drives, unconfirmed: openPayments(entered, states).unconfirmed })).get(poolId) ?? null;
  }
  const mayBeListed = coverage?.mayBeListed === true;

  // Story 7.12 (AC6) — a case with no mismatch event of its own answers with the LIST's reason and `raisedAt`, ⛔ null.
  if (lostStatement) {
    mismatchReason = STATEMENT_WITHDRAWN_REASON;
    raisedAt = payment.statementWithdrawnAt;
  } else if (payment?.resolution === 'reversed') {
    raisedAt = latest(raisedAt, payment.lastReversedAt);
  } else if (memberId !== null && raisedAt === null && attestationAt !== null) {
    const verdict = { state: payment, checkingEndedAt: deadlineAt, mayBeListed, now };
    if (isNoStatementEntry(verdict)) {
      mismatchReason = NO_STATEMENT_ENTRY;
      raisedAt = verdict.checkingEndedAt;
      caseMarked = true;
    }
  } else if (caseType === 'takeover') {
    raisedAt =
      takeoverRaisedAt({
        closed: closeInstant !== undefined,
        checkingEndedAt: deadlineAt,
        hasWhatItNeeds: coverage?.hasWhatItNeeds === true,
        poolOpenAt,
        lastNomineeEngagedAt,
        thresholdDays: takeoverThresholdDays,
        now,
      }) ?? raisedAt;
  } else if (caseType === 'manual_transcription') {
    raisedAt = oldestOpen(transcriptionRequests.filter((q) => isTranscriptionRequestOpen(q, statements))) ?? raisedAt; // the list's own date
  }

  // The list's rule for a screenshot with no mismatch event: the same reason here.
  if (
    memberId !== null &&
    mismatchAt === null &&
    mismatchReason === null &&
    screenshotAt !== null &&
    attestationAt !== null &&
    isNoStatementEntry({ state: payment, checkingEndedAt: deadlineAt, mayBeListed, now })
  ) {
    mismatchReason = NO_STATEMENT_ENTRY;
  }

  // Story 7.14 (AC7) — deposits nobody could check, and which of the family's banks have been read. Facts for the trustee; they block nothing.
  // Every file of the drive: `failed` needs to know which have saved lines, and so does "not read yet".
  const savedRows = await listStatementsWithSavedRows(db, {
    pariwarId, poolIds: [poolId as PoolId], statementEventIds: uploads.map((u) => u.statementEventId),
  });
  const statusOf = (u: (typeof uploads)[number]) => statementStatus(u, statements, savedRows);
  // A request whose bank is no longer on the claim (its name was corrected since): no statement can carry that name again. ⛔ Only where the claim
  // has ONE bank: with two, nothing says which of them the old name was, and the other account's statement says nothing about that file.
  const banksNow = differentBanks(familyBanks);
  const isGone = (bankCode: string): boolean => banksNow.length === 1 && !isSameBankOnEvents(banksNow[0]!, bankCode);
  // Two accounts at one bank: only the account says whether a later statement holds what that file held (Story 7.18, AC5). The request's account is its upload's.
  const rankOf = new Map(uploads.map((u) => [u.statementEventId, u.accountRank]));
  const rankOfFile = new Map(uploads.map((u) => [u.objectKey, u.accountRank]));
  const mayAnswer = (id: string, q: (typeof transcriptionRequests)[number]): boolean => {
    const [asked, answers] = [q.objectKey === null ? null : (rankOfFile.get(q.objectKey) ?? null), rankOf.get(id) ?? null];
    if (asked !== null && answers !== null) return asked === answers;
    return q.bankCode === null || isGone(q.bankCode) || isSameBankOnEvents(bankOf.get(id) ?? '', q.bankCode);
  };
  const uncheckedStatements: UncheckedStatements = {
    setAside: uploads.filter((u) => statusOf(u) === 'set_aside' || (statusOf(u) === 'closed_by_staff' && isClosedUnread(u.statementEventId, statements))).length,
    empty: uploads.filter((u) => statusOf(u) === 'empty').length,
    // A request that names no bank has none to match: any later statement that has been read answers it.
    awaitingTranscription: transcriptionRequests.filter((q) => isTranscriptionRequestOpen(q, statements, (id) => mayAnswer(id, q))).length,
    // ⭐ A list with no deposits saves no lines, and is not unread for that.
    notYetRead: uploads.filter(
      (u) => !savedRows.has(u.statementEventId) && !statements.transcribed.has(u.statementEventId) && (statusOf(u) === 'failed' || statusOf(u) === 'waiting'),
    ).length,
  };
  const closedAt = closeInstant;
  const handRead =
    !isUndecided || closedAt === undefined || alertId === null
      ? []
      : uploads.filter((u) => u.uploadedAt.getTime() >= closedAt.getTime() && statements.transcribed.has(u.statementEventId) && !read.withdrawn.has(u.statementEventId));
  const firstDay = days.startInclusive;
  const handReadStatements = handRead.map((u): HandReadStatement => {
    const { coversFrom, coversTo } = statements.transcribed.get(u.statementEventId)!;
    const bank = bankOf.get(u.statementEventId) ?? NO_BANK_RECORDED;
    return { bankCode: bank === NO_BANK_RECORDED ? null : bank, accountRank: accountOf(u, familyBanks) ?? null, coversFrom, coversTo, startsLate: firstDay !== undefined && coversFrom > firstDay };
  });
  const attestation =
    memberId === null
      ? null
      : { utr: attestationUtr, attestedAt: attestationAt, expectedAmountInr: poolCtx.fixedAmount };

  // Story 9.11 (AC3) — the derived over/under direction + signed excess for an amount_mismatch case. Prefer
  // the AC1 carried amounts; fall back to the matched bank entry (by UTR) vs the pool's expected amount for a
  // legacy no-amounts event. NEVER pass a null/NaN into classifyAmountMismatchDirection (it throws) — every
  // branch below either has two integer paise values or yields null.
  const amountMismatch = deriveAmountMismatchDirection({
    mismatchReason,
    carriedDepositedPaise,
    carriedExpectedPaise,
    carriedBankStatementEntryId,
    attestationUtr,
    expectedAmountInr: poolCtx.fixedAmount,
    bankEntries,
  });

  return {
    caseKey,
    caseType,
    status,
    memberCaseExists: memberId === null ? null : caseMarked || payment !== undefined,
    poolId: poolId as PoolId,
    alertId,
    memberId,
    mismatchReason,
    deadlineAt,
    raisedAt,
    attestation,
    bankEntries,
    screenshotObjectKey,
    notes: notes.sort((a, b) => a.at.getTime() - b.at.getTime()),
    confirmedEventId: payment?.liveConfirmedEventId ?? null,
    amountMismatch,
    missingStatement: missingStatementOf({ poolId, facts: statements, savedRows, coverage }),
    uncheckedStatements,
    claimCaseId: poolCtx.claimCaseId,
    familyBanks,
    statementCoverage: isUndecided ? coverage : null,
    lastDay: days.endInclusive ?? null,
    handReadStatements,
    withdrawnStatements: isUndecided
      ? [...statements.withdrawals.values()].map(({ at, reasonCode }) => ({ at, reasonCode })).sort((a, b) => a.at.getTime() - b.at.getTime())
      : [],
    statementsChecked: closeInstant === undefined ? null : mayBeListed,
    paymentUnsearchable: lostStatement && payment.paymentUnsearchable,
  };
}

/**
 * Derive the over/under direction + signed excess of an `amount_mismatch` case (Story 9.11, AC3). The over/
 * under meaning is derived by the CANONICAL {@link classifyAmountMismatchDirection} — this function only
 * chooses which two amounts to feed it (the AC1 carried amounts, else the legacy fallback), never re-defines
 * "over". Returns `null` for a non-`amount_mismatch` reason or when no two integer paise amounts are derivable.
 */
function deriveAmountMismatchDirection(input: {
  readonly mismatchReason: string | null;
  readonly carriedDepositedPaise: number | null;
  readonly carriedExpectedPaise: number | null;
  readonly carriedBankStatementEntryId: string | null;
  readonly attestationUtr: string | null;
  readonly expectedAmountInr: number | null;
  readonly bankEntries: readonly CaseBankEntry[];
}): { direction: AmountMismatchDirection; excessPaise: number } | null {
  if (input.mismatchReason !== 'amount_mismatch') return null;

  // (1) Preferred — the AC1 carried amounts (both must be present integers; the `::int` cast guarantees it).
  let depositedPaise: number | null = null;
  let expectedPaise: number | null = null;
  if (
    input.carriedDepositedPaise !== null &&
    input.carriedExpectedPaise !== null &&
    Number.isInteger(input.carriedDepositedPaise) &&
    Number.isInteger(input.carriedExpectedPaise)
  ) {
    depositedPaise = input.carriedDepositedPaise;
    expectedPaise = input.carriedExpectedPaise;
  } else if (input.expectedAmountInr !== null) {
    // (2) Legacy fallback (a pre-9.11 no-amounts event) vs the pool's whole-INR expected amount (× 100 to
    //     paise). Match the bank entry by the mismatch event's OWN `bankStatementEntryId` first — the exact
    //     entry the matcher compared against, unambiguous even when two statement entries share a UTR (e.g.
    //     a re-uploaded statement). Only fall back to a UTR match when the entry id isn't carried (an even
    //     older event, pre-dating that field) — no second over/under definition either way (the camelCase
    //     domain interface fields, NOT the contracts snake_case DTO).
    const matched =
      input.carriedBankStatementEntryId !== null
        ? input.bankEntries.find((e) => e.entryId === input.carriedBankStatementEntryId)
        : input.attestationUtr !== null
          ? input.bankEntries.find((e) => e.transactionIdUtr === input.attestationUtr)
          : undefined;
    if (matched !== undefined && Number.isInteger(matched.amountPaise) && Number.isInteger(input.expectedAmountInr)) {
      depositedPaise = matched.amountPaise;
      expectedPaise = input.expectedAmountInr * 100;
    }
  }

  if (depositedPaise === null || expectedPaise === null) return null;
  return {
    direction: classifyAmountMismatchDirection({ expectedPaise, depositedPaise }),
    excessPaise: amountMismatchExcessPaise({ expectedPaise, depositedPaise }),
  };
}
