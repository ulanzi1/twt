// Settling a cycle — Story 7.12 (AC5; DL4, DL6). The production producer of `pool.settled` and `alert.settled`.
//
// `settled` MEANS RECONCILIATION-COMPLETE (`2026-09-04-192` cl.1), ⛔ "paid out": members pay the nominee directly and the Trust pays
// nobody. Each pool settles on its own, when `reconciliation/settlement-read.ts` says it is checked; the alert settles with the last.
// A pool never goes back from `settled` (DL12), and one that is never fully checked stays `closed` (DL5).
//
// ── Why the alert row is locked first (AC3) ─────────────────────────────────────────────────
// Opening and closing append the ALERT's event before any pool's, so the loser of a double run stops there. Settling has no such first
// event — pools settle before their alert. So it takes `SELECT … FOR UPDATE` on the alert row before it reads anything: a second run
// waits, then reads what the first one did.
//
// ── And the payment-decision lock before that (code review round 1, P1) ───────────────────────────
// The row lock stops another settle, ⛔ a trustee: a reversal only appends to the alert's stream. Read the payments, let a reversal commit,
// and the drive was settled over it. So settling takes the lock every payment decision takes, and reads the payments under it.
//
// ── Why it lives in `alert/` ──────────────────────────────────────────────────────────────
// It needs the alert, the pools and the reconciliation reads. `pool/` imports nothing from `alert/`, and must ⛔ start to (a runtime
// import cycle typecheck cannot see).

import { and, asc, eq } from 'drizzle-orm';
import type pg from 'pg';

import { reconciliationTailDeadline } from '../cycle-calendar/holiday-resolver.js';
import { listHolidayWindowsForTail } from '../cycle-calendar/read.js';
import { bindScopedDb } from '../db.js';
import type { AlertId } from '../ids/index.js';
import { advanceCyclePools, withStreamVersionRetry } from '../pool/lifecycle.js';
import { lockPaymentDecisions } from '../reconciliation/payment-decision.js';
import { readPoolSettlement, type SettlementWaitReason } from '../reconciliation/settlement-read.js';
import { deleteStatementPasswords } from '../reconciliation/statement-passwords.js';
import { alerts, type AlertLifecycleState } from '../schema/alerts.js';
import { eventsLog } from '../schema/events_log.js';
import { pools } from '../schema/pools.js';
import { deriveAlertId } from './id.js';
import { projectAlertState } from './project.js';

/** The audit `trigger` on `pool.settled` and `alert.settled`. */
export const RECONCILIATION_SETTLED_TRIGGER = 'reconciliation:settled';

export interface SettleCycleInput {
  /** The cycle boundary (== cycle_freeze_commits.commit_id). */
  readonly cycleId: string;
  /** "Has the checking period passed?" is asked at this instant. ⛔ Read from a wall clock here — the caller injects it. */
  readonly now: Date;
}

export interface SettleCycleResult {
  readonly alertId: AlertId;
  /** The alert's state after this call. */
  readonly state: AlertLifecycleState;
  /** Pools THIS call settled. */
  readonly poolsSettled: number;
  /** `true` iff THIS call settled the alert. */
  readonly alertSettled: boolean;
  /**
   * The cycle's unsettled pools, by why. `pool_not_closed` is a pool still `spawned` or `live` under a closed alert — possible only in
   * development data older than Story 7.12; its cycle can never settle.
   */
  readonly waiting: Readonly<Record<SettlementWaitReason | 'pool_not_closed', number>>;
}

/**
 * Settle every pool of the cycle that is ready, then the alert once all its pools are `settled` — including pools an earlier run
 * settled. A no-op unless the alert is `closed`. Runs on the CALLER's transaction and scope.
 *
 * @throws Error when the cycle has no alert, or a `closed` alert has no `alert.closed` event.
 * @throws PoolLifecycleAppendRetryExhaustedError when a stream stayed busy for the whole retry budget.
 */
export async function settleCycleIfReconciled(client: pg.PoolClient, input: SettleCycleInput): Promise<SettleCycleResult> {
  const db = bindScopedDb(client);
  const alertId = deriveAlertId(input.cycleId);
  const waiting = { tail_open: 0, no_statement: 0, unread_statement: 0, unresolved_contributions: 0, pool_not_closed: 0 };

  // (1) The locks, before ANY other read: no payment is decided, and no other run settles, until this transaction ends.
  await lockPaymentDecisions(client, alertId);
  const [alert] = await db.select().from(alerts).where(eq(alerts.alertId, alertId)).for('update');
  if (!alert) throw new Error(`[settleCycleIfReconciled] no alert for cycle ${input.cycleId} (expected alert ${alertId})`);
  if (alert.currentState !== 'closed') {
    return { alertId, state: alert.currentState, poolsSettled: 0, alertSettled: false, waiting };
  }

  // (2) The close instant is the STORED event's, and the checking period is counted from it.
  const [closed] = await db
    .select({ occurredAt: eventsLog.occurredAt })
    .from(eventsLog)
    .where(and(eq(eventsLog.pariwarId, alert.pariwarId), eq(eventsLog.streamId, alertId), eq(eventsLog.eventType, 'alert.closed')))
    .orderBy(asc(eventsLog.eventVersion))
    .limit(1);
  if (!closed) throw new Error(`[settleCycleIfReconciled] alert ${alertId} is 'closed' but has no alert.closed event`);
  const windows = await listHolidayWindowsForTail(db, alert.pariwarId, closed.occurredAt);
  const { tailDeadlineAt } = reconciliationTailDeadline(closed.occurredAt, windows);

  // (3) The verdict per closed pool, then the move.
  const poolRows = await db
    .select({ poolId: pools.poolId, state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, alert.pariwarId), eq(pools.cycleId, alert.cycleId)));
  waiting.pool_not_closed = poolRows.filter((p) => p.state === 'spawned' || p.state === 'live').length;
  const verdicts = await readPoolSettlement(db, {
    pariwarId: alert.pariwarId,
    alertId,
    poolIds: poolRows.filter((p) => p.state === 'closed').map((p) => p.poolId),
    closedAt: closed.occurredAt,
    tailDeadlineAt,
    now: input.now,
  });
  const ready = [...verdicts].filter(([, v]) => v.ready).map(([poolId]) => poolId);
  for (const v of verdicts.values()) if (!v.ready) waiting[v.reason] += 1;

  const moved = await advanceCyclePools(client, {
    pariwarId: alert.pariwarId,
    cycleId: alert.cycleId,
    from: 'closed',
    eventType: 'pool.settled',
    trigger: RECONCILIATION_SETTLED_TRIGGER,
    only: ready,
  });
  // The work is done: the passwords the family gave for its locked files go with it, or neither happens (Story 7.19, `-681` DL5). An upload keeps
  // one only after asking, under the lock held here, that its drive is not settled.
  await deleteStatementPasswords(db, { pariwarId: alert.pariwarId, poolIds: ready });

  // (4) The alert, with its last pool. Verdicts and trustee decisions append to the alert's stream too, hence the retry; the state
  // itself cannot move under us — the row is locked.
  if (moved.total === 0 || moved.byState.settled !== moved.total) {
    return { alertId, state: 'closed', poolsSettled: moved.advanced, alertSettled: false, waiting };
  }
  const projected = await withStreamVersionRetry(client, alertId, () =>
    projectAlertState(client, {
      alertId,
      cycleId: alert.cycleId,
      pariwarId: alert.pariwarId,
      poolCount: alert.poolCount,
      createdByActor: alert.createdByActor,
      eventType: 'alert.settled',
      payload: { from_state: 'closed', to_state: 'settled', trigger: RECONCILIATION_SETTLED_TRIGGER, actor: 'system' },
      actorId: null,
    }),
  );
  return { alertId, state: projected.state, poolsSettled: moved.advanced, alertSettled: true, waiting };
}
