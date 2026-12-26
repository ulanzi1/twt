// When is a drive CHECKED? — Story 7.12 (AC5; DL4). The read behind `pool.settled`, and the ONE answer to "is this payment resolved?"
// shared by the settle read, the review queue and the case detail.
//
// `settled` is shown to the public as "Verified — every contribution has been checked against bank records" (`2026-09-04-193`). That
// is an absolute claim, so a pool is ready only when ALL of these hold:
//   (a) the pool and its alert are `closed`                                   — the caller (`alert/settle.ts`) checks this;
//   (b) the calendar-aware checking period has passed;
//   (c) at least one statement uploaded AT OR AFTER the close has been READ by the matcher (with rows), and ⛔ readable statement of the
//       pool, whenever uploaded, is still unread (`-652`, second dated line);
//   (d) every member who entered a UTR for the pool has a live confirmation or a standing rejection.
//
// ⛔ NEVER computed from the review queue: its `takeover` and `manual_transcription` rows do not mean "a payment is unresolved", so
// "the queue is empty" is ⛔ the test. ⛔ NOR from `listPendingMatchMembersForPool`: that one answers "should we remind?" — it stops at
// 500 rows and counts a mismatch as resolved, so it would call a large drive ready.
//
// Set-based per cycle: a pool can hold thousands of members, so there is ⛔ no query per member. Transport-free, no member identity.

import { and, asc, eq, inArray, sql } from 'drizzle-orm';

import {
  CONFIRMED_EVENT_TYPE,
  CONFIRMED_PAYLOAD_MEMBER_KEY,
  CONFIRMED_PAYLOAD_POOL_KEY,
  REVERSED_CONFIRMED_EVENT_ID_KEY,
  hasLiveConfirmation,
} from '../contribution/read.js';
import { CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE } from '../contribution/write.js';
import type { Db } from '../db.js';
import type { AlertId, PariwarId, PoolId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import {
  RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
  RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
} from './events.js';

// ── Is this payment resolved? ─────────────────────────────────────────────────

/** One alert-stream event that bears on a member's payment. Any other event type is ignored, so a wider scan can be passed as it is. */
export interface PaymentEvent {
  readonly eventType: string;
  readonly eventId: string;
  /** The alert stream's own order. ⛔ `occurredAt`, which can tie. */
  readonly eventVersion: number;
  readonly occurredAt: Date;
  readonly poolId: string | null;
  readonly memberId: string | null;
  readonly reversedConfirmedEventId: string | null;
}

/**
 * Where one member's payment to one pool stands.
 *   · `confirmed` — it has a live confirmation (the shared {@link hasLiveConfirmation} rule). RESOLVED.
 *   · `rejected`  — no live confirmation, and a trustee's rejection that is NEWER than the last reversal. RESOLVED.
 *   · `reversed`  — a trustee walked its confirmation back and nothing has been decided since. ⛔ Resolved: the member reads "is being
 *                   re-checked by our team". A rejection from BEFORE the reversal does ⛔ count — it was about an earlier question.
 *   · `open`      — none of these.
 */
export type PaymentResolution = 'confirmed' | 'rejected' | 'reversed' | 'open';

export interface PaymentState {
  readonly poolId: string;
  readonly memberId: string;
  readonly resolution: PaymentResolution;
  /** The first live confirmation's event id — what a trustee's reversal names. `null` unless `confirmed`. */
  readonly liveConfirmedEventId: string | null;
  /** When the confirmation was last walked back; `null` if it never was. */
  readonly lastReversedAt: Date | null;
}

export function paymentKey(poolId: string, memberId: string): string {
  return `${poolId}:${memberId}`;
}

export function isPaymentResolved(state: Pick<PaymentState, 'resolution'> | undefined): boolean {
  return state?.resolution === 'confirmed' || state?.resolution === 'rejected';
}

/**
 * Fold alert-stream events into one {@link PaymentState} per `(pool, member)` that has a confirmation or a rejection. A payment with
 * neither is absent, which reads as `open`. PURE; the order of `events` does not matter.
 */
export function foldPaymentStates(events: Iterable<PaymentEvent>): ReadonlyMap<string, PaymentState> {
  const confirmations = new Map<string, string[]>();
  const ownerOfConfirmation = new Map<string, string>();
  const lastRejection = new Map<string, number>();
  const reversals: { confirmedEventId: string; version: number; at: Date }[] = [];
  const parts = new Map<string, { poolId: string; memberId: string }>();

  for (const e of events) {
    if (e.eventType === RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE) {
      if (e.reversedConfirmedEventId) {
        reversals.push({ confirmedEventId: e.reversedConfirmedEventId, version: e.eventVersion, at: e.occurredAt });
      }
      continue;
    }
    if (e.eventType !== CONFIRMED_EVENT_TYPE && e.eventType !== RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE) continue;
    if (!e.poolId || !e.memberId) continue;
    const key = paymentKey(e.poolId, e.memberId);
    parts.set(key, { poolId: e.poolId, memberId: e.memberId });
    if (e.eventType === CONFIRMED_EVENT_TYPE) {
      const held = confirmations.get(key);
      if (held) held.push(e.eventId);
      else confirmations.set(key, [e.eventId]);
      ownerOfConfirmation.set(e.eventId, key);
    } else {
      lastRejection.set(key, Math.max(lastRejection.get(key) ?? 0, e.eventVersion));
    }
  }

  const reversedIds = new Set<string>();
  const lastReversal = new Map<string, { version: number; at: Date }>();
  for (const r of reversals) {
    reversedIds.add(r.confirmedEventId);
    const key = ownerOfConfirmation.get(r.confirmedEventId); // a reversal walks back exactly the confirmation it names
    if (key === undefined) continue;
    const prev = lastReversal.get(key);
    if (prev === undefined || r.version > prev.version) lastReversal.set(key, { version: r.version, at: r.at });
  }

  const out = new Map<string, PaymentState>();
  for (const [key, { poolId, memberId }] of parts) {
    const reversal = lastReversal.get(key);
    const rejection = lastRejection.get(key);
    const resolution: PaymentResolution = hasLiveConfirmation(confirmations.get(key) ?? [], reversedIds)
      ? 'confirmed'
      : rejection !== undefined && rejection > (reversal?.version ?? 0)
        ? 'rejected'
        : reversal !== undefined
          ? 'reversed'
          : 'open';
    out.set(key, {
      poolId,
      memberId,
      resolution,
      liveConfirmedEventId: confirmations.get(key)?.find((id) => !reversedIds.has(id)) ?? null,
      lastReversedAt: reversal?.at ?? null,
    });
  }
  return out;
}

// ── Has a statement uploaded after the close been read? ───────────────────────────

/** One uploaded statement, whoever uploaded it. */
export interface UploadedStatement {
  readonly statementEventId: string;
  readonly poolId: string;
  readonly uploadedAt: Date;
  /** The upload said the file parsed, so the matcher can read it. A file waiting for hand transcription is ⛔ readable. */
  readonly readable: boolean;
}

/** The matcher's `reconciliation.statement-read` events, split by whether the file had rows. */
export interface ReadStatements {
  readonly withRows: ReadonlySet<string>;
  readonly empty: ReadonlySet<string>;
}

/**
 * The pools holding a statement the matcher can read and has ⛔ yet — whenever it was uploaded. Deposits in it are unchecked, so the
 * drive neither settles nor offers a member for rejection (`-652`, second dated line). PURE.
 */
export function poolsWithUnreadStatement(uploads: Iterable<UploadedStatement>, read: ReadStatements): ReadonlySet<string> {
  const out = new Set<string>();
  for (const u of uploads) {
    if (u.readable && !read.withRows.has(u.statementEventId) && !read.empty.has(u.statementEventId)) out.add(u.poolId);
  }
  return out;
}

/**
 * The pools for which DL4 (c) holds: a statement uploaded AT OR AFTER the close — by the family or by staff — that the matcher has
 * read. ⛔ An earlier statement says nothing about the payments that came after it, however completely it was read. PURE.
 */
export function poolsWithLateStatementRead(
  uploads: Iterable<UploadedStatement>,
  readStatementEventIds: ReadonlySet<string>,
  closedAt: Date,
): ReadonlySet<string> {
  const out = new Set<string>();
  for (const u of uploads) {
    if (u.uploadedAt.getTime() >= closedAt.getTime() && readStatementEventIds.has(u.statementEventId)) out.add(u.poolId);
  }
  return out;
}

// ── The settle read ────────────────────────────────────────────────────

export const SETTLEMENT_WAIT_REASONS = ['tail_open', 'no_statement', 'unread_statement', 'unresolved_contributions'] as const;
/** Why a closed pool is not checked yet — the FIRST condition that fails, in DL4's order. */
export type SettlementWaitReason = (typeof SETTLEMENT_WAIT_REASONS)[number];

export type PoolSettlementVerdict =
  | { readonly ready: true }
  | { readonly ready: false; readonly reason: SettlementWaitReason };

/**
 * Conditions (b), (c) and (d) of DL4 for a set of closed pools of ONE cycle. `closedAt` is the stored `alert.closed` instant and
 * `tailDeadlineAt` the calendar-aware end of the checking period, which is EXCLUSIVE: still open while `now < tailDeadlineAt`.
 * Tenant-scoped (RLS + the explicit `pariwar_id`).
 */
export async function readPoolSettlement(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly alertId: AlertId;
    readonly poolIds: readonly PoolId[];
    readonly closedAt: Date;
    readonly tailDeadlineAt: Date;
    readonly now: Date;
  },
): Promise<ReadonlyMap<PoolId, PoolSettlementVerdict>> {
  const verdicts = new Map<PoolId, PoolSettlementVerdict>();
  if (input.poolIds.length === 0) return verdicts;
  if (input.now.getTime() < input.tailDeadlineAt.getTime()) {
    for (const poolId of input.poolIds) verdicts.set(poolId, { ready: false, reason: 'tail_open' });
    return verdicts;
  }

  const statementRows = await db
    .select({
      eventType: eventsLog.eventType,
      eventId: eventsLog.eventId,
      streamId: eventsLog.streamId,
      occurredAt: eventsLog.occurredAt,
      statementEventId: sql<string | null>`${eventsLog.payload} ->> 'statementEventId'`,
      parsed: sql<string | null>`${eventsLog.payload} ->> 'parsed'`,
      empty: sql<string | null>`${eventsLog.payload} ->> 'empty'`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, input.pariwarId),
        inArray(eventsLog.streamId, [...input.poolIds]),
        inArray(eventsLog.eventType, [RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE, RECONCILIATION_STATEMENT_READ_EVENT_TYPE]),
      ),
    );
  const uploads: UploadedStatement[] = [];
  const read = { withRows: new Set<string>(), empty: new Set<string>() };
  for (const r of statementRows) {
    if (r.eventType === RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE) {
      uploads.push({ statementEventId: r.eventId, poolId: r.streamId, uploadedAt: r.occurredAt, readable: r.parsed === 'true' });
    } else if (r.statementEventId) {
      (r.empty === 'true' ? read.empty : read.withRows).add(r.statementEventId);
    }
  }
  const lateRead = poolsWithLateStatementRead(uploads, read.withRows, input.closedAt);
  const unread = poolsWithUnreadStatement(uploads, read);

  const paymentRows = await db
    .select({
      eventType: eventsLog.eventType,
      eventId: eventsLog.eventId,
      eventVersion: eventsLog.eventVersion,
      occurredAt: eventsLog.occurredAt,
      poolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, input.pariwarId),
        eq(eventsLog.streamId, input.alertId),
        inArray(eventsLog.eventType, [
          CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE,
          CONFIRMED_EVENT_TYPE,
          RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
          RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
        ]),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion));
  const states = foldPaymentStates(paymentRows);
  const unresolvedPools = new Set<string>();
  for (const r of paymentRows) {
    if (r.eventType !== CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE || !r.poolId || !r.memberId) continue;
    if (!isPaymentResolved(states.get(paymentKey(r.poolId, r.memberId)))) unresolvedPools.add(r.poolId);
  }

  for (const poolId of input.poolIds) {
    if (!lateRead.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'no_statement' });
    else if (unread.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'unread_statement' });
    else if (unresolvedPools.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'unresolved_contributions' });
    else verdicts.set(poolId, { ready: true });
  }
  return verdicts;
}
