// Is the family asked for a statement? — Story 7.18 (AC8; `2026-12-31-746`, Trustee-ratified). The console's read: the FIFTH reader of `accountCoverage`, with that
// one function, so that the app never asks for what the drive does not need, and staff are told to phone exactly when the app asks.
//
// ⛔ It says of an account whether it is asked for, why and from which day. ⛔ Never that a payment is not confirmed, how many, or whose.
//
// One pool. Tenant-scoped (RLS + the explicit `pariwar_id`).

import { and, eq, inArray, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import type { FamilyBank } from './family-banks-read.js';
import { alertLiveWindowOf, getCycleAlert } from './matcher-reads.js';
import { STATEMENT_EVENT_COLUMNS, STATEMENT_EVENT_TYPES, foldStatementFacts, readDriveCoverage, readOpenPayments, type DriveCoverage } from './settlement-read.js';

/** {@link accountCoverage} of a closed drive; `null` when its close is not recorded. */
export async function readFamilyDriveCoverage(
  db: Db,
  { pariwarId, pool, accounts }: {
    readonly pariwarId: PariwarId;
    readonly pool: { readonly poolId: PoolId; readonly cycleId: CycleFreezeCommitId; readonly claimCaseId: ClaimId };
    readonly accounts: readonly FamilyBank[];
  },
): Promise<DriveCoverage | null> {
  const alert = await getCycleAlert(db, { pariwarId, cycleId: pool.cycleId });
  if (alert === null) return null;
  const rows = await db
    .select({ ...STATEMENT_EVENT_COLUMNS, closeAt: sql<string | null>`${eventsLog.payload} ->> 'close_at'` })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, [pool.poolId, alert.alertId]),
        inArray(eventsLog.eventType, [...STATEMENT_EVENT_TYPES, 'alert.live', 'alert.closed']),
      ),
    );
  const closedAt = rows.reduce<Date | null>((at, r) => (r.eventType === 'alert.closed' && (at === null || r.occurredAt > at) ? r.occurredAt : at), null);
  if (closedAt === null) return null;
  const facts = foldStatementFacts(rows);
  const { unconfirmed } = await readOpenPayments(db, { pariwarId, alertIds: [alert.alertId], withdrawals: facts.withdrawals });
  const drives = [{ poolId: pool.poolId, closedAt, days: alertLiveWindowOf(rows), accounts }];
  return (await readDriveCoverage(db, { pariwarId, facts, drives, unconfirmed })).get(pool.poolId) ?? null;
}
