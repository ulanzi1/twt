// The settle sweep — Story 7.12 (AC5; DL4, DL5, DL6). The runtime half of `alert.settleCycleIfReconciled`.
//
// Hourly, over EVERY cycle whose alert is `closed`: settle the pools that are fully checked, and the alert with its last pool. Like
// the close sweep this is the PRIMARY mechanism: "the checking period has passed" is a time boundary with nothing to hook.
//
// ⭐ A drive that is never fully checked stays `closed` for good (DL5) — honest, but staff must be able to see it. So each run logs how
// many pools wait, and why. ⛔ No member data in the logs: counts and cycle ids only.
//
// ⭐ The scan PAGES through all closed cycles in one run (`closed-cycles.ts`); a cycle that can never settle must not hide the next.
//
// ⛔ The reconciliation tail belongs HERE and only here. It never moves the Day-15 close (`close-cycle-alert.ts`).

import { alert as alertDomain, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import { pageClosedCycles } from './closed-cycles.js';

/** Hourly at :30 IST — clear of cycle-open :20, close :10, contribution-notify :40 and pending-match :50. Overridable in boot.ts. */
export const DEFAULT_SETTLE_CYCLE_SWEEP_CRON = '30 * * * *';
export const SETTLE_CYCLE_SWEEP_TZ = 'Asia/Kolkata';

/** Closed cycles read per PAGE. ⛔ A cap on the run. */
export const DEFAULT_SETTLE_CYCLE_SWEEP_PAGE_SIZE = 200;

export interface SettleCycleDeps {
  /** BYPASSRLS service pool — the cross-tenant scan, and the `withPariwarScope` pool for each cycle's own transaction. */
  readonly pool: pg.Pool;
  readonly pageSize?: number;
  /** Injected clock: decides whether the checking period has passed. */
  readonly now?: () => Date;
  readonly onAlarm?: (message: string) => void;
}

/** What one run did. NON-PII — counts only. */
export interface SettleCycleSweepResult {
  readonly scanned: number;
  readonly poolsSettled: number;
  readonly cyclesSettled: number;
  /** Pools still waiting, by reason. */
  readonly waiting: Record<keyof alertDomain.SettleCycleResult['waiting'], number>;
  /** Cycles whose settle failed and was isolated; the next tick retries them. */
  readonly failed: number;
}

export async function runSettleCycleSweep(deps: SettleCycleDeps): Promise<SettleCycleSweepResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const now = deps.now?.() ?? new Date();
  const waiting: SettleCycleSweepResult['waiting'] = { tail_open: 0, no_statement: 0, unread_statement: 0, unresolved_contributions: 0, pool_not_closed: 0 };
  let scanned = 0;
  let poolsSettled = 0;
  let cyclesSettled = 0;
  let failed = 0;

  for await (const page of pageClosedCycles(deps.pool, deps.pageSize ?? DEFAULT_SETTLE_CYCLE_SWEEP_PAGE_SIZE)) {
    for (const row of page) {
      scanned += 1;
      try {
        // One transaction per cycle: its locks are short, and its failure is its own.
        const result = await withPariwarScope(deps.pool, row.pariwar_id, (_db, client) =>
          alertDomain.settleCycleIfReconciled(client, { cycleId: row.cycle_id, now }),
        );
        poolsSettled += result.poolsSettled;
        if (result.alertSettled) cyclesSettled += 1;
        for (const reason of Object.keys(waiting) as (keyof typeof waiting)[]) waiting[reason] += result.waiting[reason];
      } catch (err) {
        failed += 1;
        alarm(
          `[jobs] settle-cycle-sweep: failed to settle cycle ${row.cycle_id} — isolated, run continues: ` +
            `${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  const result = { scanned, poolsSettled, cyclesSettled, waiting, failed };
  getLogger().info({ component: 'jobs', ...result }, 'settle-cycle-sweep');
  return result;
}

/** Register the settle sweep. ⛔ MUST be called from `boot.ts` — a registration nobody calls is code that never runs. */
export async function registerSettleCycleWorkers(
  boss: QueueClient,
  deps: SettleCycleDeps,
  opts: { sweepCron?: string; sweepTz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.SETTLE_CYCLE_SWEEP);
  await boss.work(QUEUE_NAMES.SETTLE_CYCLE_SWEEP, async () => {
    try {
      return await runSettleCycleSweep(deps);
    } catch (err) {
      getLogger().error({ component: 'jobs', err }, 'settle-cycle-sweep failed');
      throw err;
    }
  });
  await boss.schedule(
    QUEUE_NAMES.SETTLE_CYCLE_SWEEP,
    opts.sweepCron ?? DEFAULT_SETTLE_CYCLE_SWEEP_CRON,
    {},
    { tz: opts.sweepTz ?? SETTLE_CYCLE_SWEEP_TZ },
  );
}
