// Matcher input reads — Story 9.4 (Task 3; AC1/AC2/AC5). The DB-scoped reads the apps/jobs matcher worker
// loads before calling the pure `matchPool` engine, plus the monotonic-confirmation pre-read (AC5a).
//
// All reads are tenant-scoped (RLS + an explicit `pariwar_id` predicate) and live in @twt/domain (it owns
// events_log + the pools/alerts tables; it cannot import @twt/events — the turbo cycle, the read.ts/member
// precedent). The worker owns the EVENT APPENDS (via @twt/events) + the AR-45 blob fetch; this module is
// transport-free.

import { and, asc, eq, inArray, or, sql } from 'drizzle-orm';

import { istDateOf } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { AlertId, ClaimId, CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { alerts, type AlertLifecycleState } from '../schema/alerts.js';
import { pools, type PoolLifecycleState } from '../schema/pools.js';
import { eventsLog } from '../schema/events_log.js';
import {
  CONFIRMED_EVENT_TYPE,
  CONFIRMED_PAYLOAD_MEMBER_KEY,
  CONFIRMED_PAYLOAD_POOL_KEY,
  REVERSED_CONFIRMED_EVENT_ID_KEY,
} from '../contribution/read.js';
import { CONTRIBUTION_MISMATCH_EVENT_TYPE } from '../contribution/history.js';
import { CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE } from '../contribution/write.js';
import {
  RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
} from './events.js';
import type { MatcherAttestation } from './matcher.js';
import { findWithdrawnLines } from './withdrawn-lines-read.js';

/** The cycle's alert (the contribution-window anchor). The matcher works `live` and `closed` alerts (Story 7.12, DL3). */
export interface CycleAlert {
  readonly alertId: AlertId;
  readonly currentState: AlertLifecycleState;
}

/**
 * Resolve the cycle's alert (1:1 with the cycle via the `alerts_cycle_id_uq` index). `null` when no alert has
 * been minted yet (a cycle whose cycle-open trigger has not run). The worker checks that `currentState` is `live` or `closed`
 * before doing any matching work — any other tick is a cheap no-op (AC1 cron scope note).
 */
export async function getCycleAlert(
  db: Db,
  { pariwarId, cycleId }: { readonly pariwarId: PariwarId; readonly cycleId: CycleFreezeCommitId },
): Promise<CycleAlert | null> {
  const rows = await db
    .select({ alertId: alerts.alertId, currentState: alerts.currentState })
    .from(alerts)
    .where(and(eq(alerts.pariwarId, pariwarId), eq(alerts.cycleId, cycleId)))
    .limit(1);
  const row = rows[0];
  return row ? { alertId: row.alertId, currentState: row.currentState } : null;
}

/** A pool in the cycle + its amount-lock — the matcher's per-pool `fixedAmount` (whole INR, Story 7.5). */
export interface CyclePool {
  readonly poolId: PoolId;
  readonly claimCaseId: ClaimId;
  readonly fixedAmount: number;
  /** The pool's canonical identifier — a stable, NON-PII reference the D6 confirmed-notify seam surfaces. */
  readonly poolCanonicalIdentifier: string;
  /** Story 7.12 — a pool already `settled` gets no new verdict, though its rows still serve wrong-pool detection. */
  readonly currentState: PoolLifecycleState;
}

/**
 * List the cycle's pools + each pool's snapshotted `fixed_amount` (the amount-lock) + originating claim +
 * canonical identifier. Tenant-scoped. Ordered by pool_id for a stable, replay-deterministic set.
 */
export async function listCyclePools(
  db: Db,
  { pariwarId, cycleId }: { readonly pariwarId: PariwarId; readonly cycleId: CycleFreezeCommitId },
): Promise<CyclePool[]> {
  const rows = await db
    .select({
      poolId: pools.poolId,
      claimCaseId: pools.claimCaseId,
      fixedAmount: pools.fixedAmount,
      poolCanonicalIdentifier: pools.poolCanonicalIdentifier,
      currentState: pools.currentState,
    })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), eq(pools.cycleId, cycleId)))
    .orderBy(asc(pools.poolId));
  return rows.map((r) => ({
    poolId: r.poolId,
    claimCaseId: r.claimCaseId,
    fixedAmount: r.fixedAmount,
    poolCanonicalIdentifier: r.poolCanonicalIdentifier,
    currentState: r.currentState,
  }));
}

/** A statement-uploaded provenance record — the matcher re-reads the blob at `objectKey` to re-parse it. */
export interface StatementUpload {
  /** The reconciliation.statement-uploaded events_log event id (the persisted entries' provenance). */
  readonly statementEventId: string;
  readonly poolId: PoolId;
  readonly claimCaseId: ClaimId;
  /** The bank's name as recorded on the claim; one of five codes on older events. */
  readonly bankCode: string;
  /** When the file was added. Its Indian day is an INPUT of the reading (Story 7.19, AC5 rule 4): the same one at every later reading. */
  readonly uploadedAt: Date;
  readonly objectKey: string;
  /** Whether the file was read and proved its reading at the upload (a `false` one waits for a person). */
  readonly parsed: boolean;
  /**
   * The reader that decided `parsed`. One of the five old ones (`sbi@1`, …) did not prove anything: today's reader reads such a file again and
   * decides (Story 7.19; ADR-0033, "Files accepted before").
   */
  readonly parserVersion: string | null;
}

/**
 * List a pool's `reconciliation.statement-uploaded` events (on the POOL stream — Story 9.3 Decision D6) —
 * the matcher's input index: the object keys it re-reads + re-parses (Task 2). Only `parsed: true` uploads
 * carry matchable entries; the worker skips the rest. Ordered by event version (deterministic replay).
 */
export async function listPoolStatementUploads(
  db: Db,
  { pariwarId, poolId }: { readonly pariwarId: PariwarId; readonly poolId: PoolId },
): Promise<StatementUpload[]> {
  const rows = await db
    .select({
      statementEventId: eventsLog.eventId,
      uploadedAt: eventsLog.occurredAt,
      poolId: sql<string | null>`${eventsLog.payload} ->> 'poolId'`,
      claimCaseId: sql<string | null>`${eventsLog.payload} ->> 'claimCaseId'`,
      bankCode: sql<string | null>`${eventsLog.payload} ->> 'bankCode'`,
      objectKey: sql<string | null>`${eventsLog.payload} ->> 'objectKey'`,
      parsed: sql<boolean | null>`(${eventsLog.payload} ->> 'parsed')::boolean`,
      parserVersion: sql<string | null>`${eventsLog.payload} ->> 'parserVersion'`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, poolId),
        eq(eventsLog.eventType, RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion));
  const out: StatementUpload[] = [];
  for (const r of rows) {
    if (
      typeof r.poolId !== 'string' ||
      typeof r.claimCaseId !== 'string' ||
      typeof r.bankCode !== 'string' ||
      typeof r.objectKey !== 'string'
    ) {
      continue; // a malformed provenance row can never re-parse to a real blob — drop it (never a crash).
    }
    out.push({
      statementEventId: r.statementEventId,
      poolId: r.poolId as PoolId,
      claimCaseId: r.claimCaseId as ClaimId,
      bankCode: r.bankCode,
      uploadedAt: r.uploadedAt,
      objectKey: r.objectKey,
      parsed: r.parsed === true,
      parserVersion: r.parserVersion,
    });
  }
  return out;
}

/**
 * The `reconciliation.statement-uploaded` event ids the matcher has FINISHED with, over a set of pools (Story 7.12, DL10) — one
 * `reconciliation.statement-read` each. A SET, so a duplicate event is harmless. Tenant-scoped.
 */
export async function listReadStatementEventIds(
  db: Db,
  { pariwarId, poolIds }: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<ReadonlySet<string>> {
  if (poolIds.length === 0) return new Set();
  const rows = await db
    .select({ statementEventId: sql<string | null>`${eventsLog.payload} ->> 'statementEventId'` })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, [...poolIds]),
        eq(eventsLog.eventType, RECONCILIATION_STATEMENT_READ_EVENT_TYPE),
        // A file read as EMPTY is ⛔ among them: it holds nothing back, but it is fetched again, so a parser fix recovers its rows.
        sql`${eventsLog.payload} ->> 'empty' IS DISTINCT FROM 'true'`,
      ),
    );
  const out = new Set<string>();
  for (const r of rows) if (typeof r.statementEventId === 'string') out.add(r.statementEventId);
  return out;
}

/** The statements a person has SET ASIDE, over a set of pools (Story 7.14, AC5): the matcher never fetches one again. Tenant-scoped. */
export async function listSetAsideStatementEventIds(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<ReadonlySet<string>> {
  return listStatementsWithEvent(db, RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE, input);
}

/**
 * The statements for which a list was accepted, over a set of pools (Story 7.17, AC7): their lines are saved, so the matcher never fetches the file, and
 * marks it read once every verdict is written. Tenant-scoped.
 */
export async function listTranscribedStatementEventIds(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<ReadonlySet<string>> {
  return listStatementsWithEvent(db, RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE, input);
}

async function listStatementsWithEvent(
  db: Db,
  eventType: string,
  { pariwarId, poolIds }: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<ReadonlySet<string>> {
  if (poolIds.length === 0) return new Set();
  const rows = await db
    .select({ statementEventId: sql<string | null>`${eventsLog.payload} ->> 'statementEventId'` })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, [...poolIds]),
        eq(eventsLog.eventType, eventType),
      ),
    );
  return new Set(rows.flatMap((r) => r.statementEventId ?? []));
}

/** The deposit behind a confirmation: the number recorded with it, and the statement line it names. */
export interface ConfirmedDeposit {
  /** `null` when the statement line has no usable number: the line alone is the deposit. */
  readonly utr: string | null;
  readonly entryId: string;
}

/** The LIVE confirmations on this alert stream, oldest first — one walked back by a trustee is ⛔ among them. Tenant-scoped. */
async function listLiveConfirmations(
  db: Db,
  { pariwarId, alertId, deposit }: { readonly pariwarId: PariwarId; readonly alertId: AlertId; readonly deposit?: ConfirmedDeposit },
): Promise<{ readonly memberId: string; readonly utr: string | null; readonly entryId: string | null }[]> {
  // A number the member merely typed (`utrFromMember`) is ⛔ the deposit's number, here or anywhere below.
  const bankUtr = sql<string | null>`CASE WHEN ${eventsLog.payload} -> 'matchProvenance' ->> 'utrFromMember' = 'true' THEN NULL ELSE ${eventsLog.payload} ->> 'utr' END`;
  const entryId = sql<string | null>`${eventsLog.payload} -> 'matchProvenance' ->> 'bankStatementEntryId'`;
  const rows = await db
    .select({
      eventType: eventsLog.eventType,
      eventId: eventsLog.eventId,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      utr: bankUtr,
      entryId,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, alertId),
        inArray(eventsLog.eventType, [CONFIRMED_EVENT_TYPE, RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE]),
        ...(deposit === undefined
          ? []
          : [
              or(
                eq(eventsLog.eventType, RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE),
                ...(deposit.utr === null ? [] : [sql`${bankUtr} = ${deposit.utr}`]),
                sql`${entryId} = ${deposit.entryId}`,
              ),
            ]),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion));
  const reversed = new Set(rows.map((r) => r.reversedConfirmedEventId));
  return rows.flatMap((r) =>
    r.eventType === CONFIRMED_EVENT_TYPE && !reversed.has(r.eventId) && typeof r.memberId === 'string'
      ? [{ memberId: r.memberId, utr: r.utr, entryId: r.entryId }]
      : [],
  );
}

/**
 * The UTRs that back a LIVE confirmation on this alert stream, with the member each belongs to (Story 7.12, DL11). An entry id
 * contains the row number, so the SAME deposit gets a NEW id in a later, overlapping statement and {@link listConfirmedEntryIds}
 * cannot see it is the same money; the UTR can. A confirmation walked back by a trustee frees its UTR. Tenant-scoped.
 */
export async function listLiveConfirmedUtrs(
  db: Db,
  { pariwarId, alertId }: { readonly pariwarId: PariwarId; readonly alertId: AlertId },
): Promise<ReadonlyMap<string, string>> {
  const out = new Map<string, string>();
  for (const { memberId, utr } of await listLiveConfirmations(db, { pariwarId, alertId })) {
    if (utr !== null && utr.length > 0 && !out.has(utr)) out.set(utr, memberId);
  }
  return out;
}

/**
 * ANOTHER member whose live confirmation already rests on this deposit — the same number, or the same statement line — or `null`. The
 * rule of {@link listLiveConfirmedUtrs}, asked at the moment of writing (`matcher-write.ts`). Tenant-scoped.
 */
export async function findOtherOwnerOfDeposit(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly alertId: AlertId; readonly memberId: string; readonly deposit: ConfirmedDeposit },
): Promise<string | null> {
  return (await listLiveConfirmations(db, input)).find((c) => c.memberId !== input.memberId)?.memberId ?? null;
}

/**
 * List the cycle's UTR attestations (on the ALERT stream — Story 8.4), projected to the pure-matcher
 * `MatcherAttestation` shape. The worker groups these by `poolId` and calls `matchPool` per pool. Malformed
 * attestations (missing poolId/memberId/tr/utr) are dropped (integrity anomaly, never a blank verdict).
 * Ordered by event id for a stable set. Tenant-scoped.
 */
export async function listAlertAttestations(
  db: Db,
  { pariwarId, alertId }: { readonly pariwarId: PariwarId; readonly alertId: AlertId },
): Promise<MatcherAttestation[]> {
  const rows = await db
    .select({
      attestationEventId: eventsLog.eventId,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      poolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      tr: sql<string | null>`${eventsLog.payload} ->> 'tr'`,
      utr: sql<string | null>`${eventsLog.payload} ->> 'utr'`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, alertId),
        eq(eventsLog.eventType, CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE),
      ),
    )
    .orderBy(asc(eventsLog.eventId));
  const out: MatcherAttestation[] = [];
  for (const r of rows) {
    if (
      typeof r.memberId !== 'string' ||
      typeof r.poolId !== 'string' ||
      typeof r.tr !== 'string' ||
      typeof r.utr !== 'string' ||
      r.memberId.length === 0 ||
      r.poolId.length === 0 ||
      r.utr.length === 0
    ) {
      continue;
    }
    out.push({
      attestationEventId: r.attestationEventId,
      memberId: r.memberId,
      poolId: r.poolId,
      alertId,
      tr: r.tr,
      utr: r.utr,
    });
  }
  return out;
}

/** The set of `(pool, member)` pairs already carrying a verdict on the alert stream (prior runs). */
export interface ExistingVerdictKeys {
  /** `${poolId}:${memberId}` keys with a `contribution.confirmed` (the monotonic guard input, AC5a). */
  readonly confirmed: ReadonlySet<string>;
  /** `${poolId}:${memberId}:${reason}` keys with a `contribution.reconciliation-mismatch` (the dedup guard
   *  input) — keyed by REASON too, so a member re-flagged with a NEW reason on a later tick re-emits instead
   *  of being silently absorbed by a stale, different-reason mismatch. */
  readonly mismatched: ReadonlySet<string>;
}

/**
 * Compose the batched-verdict key from a pool + member (+ optionally a mismatch reason). The monotonic
 * confirmed-guard never carries a reason (a confirmation has none); the mismatch dedup guard keys on
 * `(pool, member, reason)` so a CHANGED reason on a later tick is a distinct key, not a stale no-op.
 */
export function verdictKey(poolId: string, memberId: string, reason?: string): string {
  return reason === undefined ? `${poolId}:${memberId}` : `${poolId}:${memberId}:${reason}`;
}

/**
 * Batch-load the `(pool, member)` verdict keys already emitted on the alert stream (AC5a monotonic guard +
 * the mismatch dedup guard) — ONE query over the two verdict event types, so the worker does not round-trip
 * per member at 4L scale. `confirmed` drives the monotonic no-op (skip ALL re-emits for an already-confirmed
 * member — never a red-after-green); `mismatched` drives mismatch dedup keyed on `(pool, member, reason)` — a
 * member already flagged for THIS reason is not re-flagged every tick, but a NEW reason (e.g. a later tick's
 * `amount_mismatch` after an earlier `wrong_pool`) re-emits. Tenant-scoped. Malformed rows are dropped.
 *
 * ⭐ Story 7.16 (F8) — a mismatch on a line of a WITHDRAWN statement is ⛔ among them. Its readers no longer count it, so if it still silenced the matcher, a
 * real mismatch with the same reason on a good line would never be recorded.
 */
export async function listExistingVerdictKeys(
  db: Db,
  { pariwarId, alertId }: { readonly pariwarId: PariwarId; readonly alertId: AlertId },
): Promise<ExistingVerdictKeys> {
  const rows = await db
    .select({
      eventType: eventsLog.eventType,
      poolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      reason: sql<string | null>`${eventsLog.payload} ->> 'reason'`,
      mismatchLineId: sql<string | null>`${eventsLog.payload} ->> 'bankStatementEntryId'`, // a mismatch's own; a confirmation's is in its provenance
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, alertId),
        sql`${eventsLog.eventType} IN (${CONFIRMED_EVENT_TYPE}, ${CONTRIBUTION_MISMATCH_EVENT_TYPE})`,
      ),
    );
  const confirmed = new Set<string>();
  const mismatched = new Set<string>();
  const withdrawnLines = await findWithdrawnLines(db, { pariwarId, lineIds: rows.map((r) => r.mismatchLineId) });
  for (const r of rows) {
    if (typeof r.poolId !== 'string' || typeof r.memberId !== 'string' || r.poolId.length === 0 || r.memberId.length === 0) {
      continue;
    }
    if (r.eventType === CONFIRMED_EVENT_TYPE) {
      confirmed.add(verdictKey(r.poolId, r.memberId));
    } else if (typeof r.reason === 'string' && r.reason.length > 0 && !withdrawnLines.has(r.mismatchLineId ?? '')) {
      mismatched.add(verdictKey(r.poolId, r.memberId, r.reason));
    }
  }
  return { confirmed, mismatched };
}

/**
 * The set of bank-statement `entry_id`s bound to a LIVE confirmation on this alert stream (each confirmation's
 * `matchProvenance.bankStatementEntryId`). The matcher's entry-exclusivity spine ACROSS ticks: an entry a prior tick already confirmed
 * can never back a second, different member's confirmation on a later tick — the pure `matchPool` engine treats these as pre-claimed
 * (`claimedEntryIds`) and reports any attestation resolving to one as `entry_already_claimed`, never a second confirmation.
 *
 * ⭐ Story 7.12 — a confirmation walked back by a trustee frees its line, as it frees its number: the writer already said so.
 */
export async function listConfirmedEntryIds(
  db: Db,
  { pariwarId, alertId }: { readonly pariwarId: PariwarId; readonly alertId: AlertId },
): Promise<ReadonlySet<string>> {
  const out = new Set<string>();
  for (const { entryId } of await listLiveConfirmations(db, { pariwarId, alertId })) {
    if (entryId !== null && entryId.length > 0) out.add(entryId);
  }
  return out;
}

/** The AC2 secondary timestamp window, resolved from the alert's OWN lifecycle (no new config). */
export interface AlertLiveWindow {
  /** The INDIAN calendar date (`YYYY-MM-DD`) of `alert.live` — undefined if never observed. */
  readonly startInclusive?: string;
  /** The INDIAN calendar date (`YYYY-MM-DD`) of Day 15 — `alert.closed`'s `close_at`; before the close, counted from the freeze. */
  readonly endInclusive?: string;
}

/** One `alert.live` or `alert.closed` event of an alert. Any other type is ignored, so a wider scan can be passed as it is. */
export interface AlertWindowEvent {
  readonly eventType: string;
  readonly occurredAt: Date;
  /** `payload.close_at`, on `alert.closed`. */
  readonly closeAt: string | null;
}

/** The two bounds, from ONE alert's own events (Story 7.18: the arithmetic of {@link resolveAlertLiveWindow}, for a reader that has the events already). PURE. */
export function alertLiveWindowOf(events: Iterable<AlertWindowEvent>): AlertLiveWindow {
  let startInclusive: string | undefined;
  let endInclusive: string | undefined;
  for (const r of events) {
    if (r.eventType !== 'alert.live' && r.eventType !== 'alert.closed') continue;
    const date = istDateOf(r.eventType === 'alert.closed' && r.closeAt !== null ? new Date(r.closeAt) : r.occurredAt);
    if (r.eventType === 'alert.live' && (startInclusive === undefined || date < startInclusive)) startInclusive = date;
    if (r.eventType === 'alert.closed' && (endInclusive === undefined || date > endInclusive)) endInclusive = date;
  }
  return { startInclusive, endInclusive };
}

/**
 * Resolve the AC2 secondary timestamp window from the alert's OWN lifecycle events (`alert.live` →
 * `alert.closed`) rather than a new config constant — a deposit must fall within the alert's own live period.
 * An alert still `live` (no `alert.closed` yet) ends on Day 15 counted from `cycle.frozen` when the caller passes `windowDays`
 * (Story 7.12: a late or failed close must ⛔ let a later deposit in); without it the window is open-ended (`endInclusive` undefined —
 * `inWindow` treats an absent bound as unbounded on that side). Tenant-scoped.
 *
 * ⭐ Story 7.12 (AC4) — the bounds are INDIAN calendar dates, because the bank prints Indian dates and the matcher compares date with
 * date. A UTC date is one day behind between 00:00 and 05:29 IST, so a deposit dated the close day itself was refused.
 *
 * ⭐ Story 7.12 (W3) — the last day is Day 15 ITSELF, `alert.closed`'s `close_at`. The event is recorded by an hourly job, and one recorded
 * after midnight let in payments made on Day 16. A close with no `close_at` (older than 7.12) falls back to its recording time.
 */
export async function resolveAlertLiveWindow(
  db: Db,
  {
    pariwarId,
    alertId,
    windowDays,
  }: {
    readonly pariwarId: PariwarId;
    readonly alertId: AlertId;
    /** The contribution window in days (FR-22). The caller owns the constant: `@twt/domain` cannot import `@twt/contracts`. */
    readonly windowDays?: number;
  },
): Promise<AlertLiveWindow> {
  const rows = await db
    .select({
      eventType: eventsLog.eventType,
      occurredAt: eventsLog.occurredAt,
      closeAt: sql<string | null>`${eventsLog.payload} ->> 'close_at'`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, alertId),
        inArray(eventsLog.eventType, ['alert.live', 'alert.closed']),
      ),
    );
  const { startInclusive, endInclusive: closedOn } = alertLiveWindowOf(rows);
  let endInclusive = closedOn;
  if (endInclusive === undefined && windowDays !== undefined) {
    const [frozen] = await db
      .select({ committedAt: sql<string | null>`${eventsLog.payload} -> 'attestation' ->> 'committed_at'` })
      .from(alerts)
      .innerJoin(eventsLog, and(eq(eventsLog.streamId, alerts.cycleId), eq(eventsLog.eventType, 'cycle.frozen')))
      .where(and(eq(alerts.pariwarId, pariwarId), eq(alerts.alertId, alertId), eq(eventsLog.pariwarId, pariwarId)))
      .limit(1);
    const committed = frozen?.committedAt ? new Date(frozen.committedAt) : null;
    // The same fixed-ms arithmetic as the close sweep's `closeAt`, so both name one instant.
    if (committed !== null && !Number.isNaN(committed.getTime())) {
      endInclusive = istDateOf(new Date(committed.getTime() + windowDays * 24 * 60 * 60 * 1000));
    }
  }
  return { startInclusive, endInclusive };
}

/**
 * The monotonic-confirmation PRE-READ (AC5a): does a `contribution.confirmed` already exist for this
 * `(member, pool)`? Keyed on the load-bearing forward-contract payload keys (poolId + memberId). When true,
 * the worker SHORT-CIRCUITS — a re-run over an already-confirmed contribution emits nothing (idempotent
 * no-op). This is what makes "confirmation only moves forward" true ACROSS runs (the keyed-store claim
 * covers concurrent ticks within a run). Tenant-scoped.
 */
export async function hasConfirmedContribution(
  db: Db,
  {
    pariwarId,
    poolId,
    memberId,
  }: { readonly pariwarId: PariwarId; readonly poolId: string; readonly memberId: string },
): Promise<boolean> {
  const rows = await db
    .select({ eventId: eventsLog.eventId })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventType, CONFIRMED_EVENT_TYPE),
        sql`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY} = ${poolId}`,
        sql`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY} = ${memberId}`,
      ),
    )
    .limit(1);
  return rows.length > 0;
}
