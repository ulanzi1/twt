// Payment decisions take turns — Story 7.12, code review round 1 (P1, P2, P4).
//
// Four questions about a cycle's payments are answered by reading the alert's stream and then writing to it:
//   · "is every payment of this drive resolved?"        → `pool.settled` (`alert/settle.ts`);
//   · "does this deposit already back someone else?"    → `contribution.confirmed` (the matcher, or a trustee);
//   · "is this case really there, and still open?"      → a trustee's decision (`apps/api`, reconciliation-review);
//   · "may the matcher still write a verdict here?"     → any matcher verdict.
// Between the read and the write another writer could change the answer: a reversal committed after the payments were read still got
// its drive settled, and two runs each confirmed a different member for one UTR (both reproduced, 2026-12-26). The `(stream_id,
// event_version)` slot does ⛔ stop that — its loser retries at the next version WITHOUT asking again. So every one of these writers
// takes ONE lock per alert, and asks AFTER it has it.
//
// ── Why an advisory lock and ⛔ the alert row ─────────────────────────────────────────────────────
// Closing a cycle appends to the alert's stream FIRST and updates the alert row after. A verdict that held the row and then waited for
// that stream slot would deadlock with it. `FOR UPDATE` on the row would also block every insert that references the alert.
//
// ⚠ LOCK ORDER: this lock is taken before any stream slot or row lock of the cycle. Under READ COMMITTED each later statement sees
// what the previous holder committed. Released at COMMIT / ROLLBACK; taking it twice in one transaction is harmless.
//
// A member entering a UTR (`attestContributionUtr`) does ⛔ take it: that needs a `live` alert, and settling needs the checking period
// after the close to be over.

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { AlertId, PariwarId, PoolId } from '../ids/index.js';
import { pools } from '../schema/pools.js';
import { hasConfirmedContribution } from './matcher-reads.js';

/** Take the alert's payment-decision lock for the rest of the caller's transaction. ⭐ Read what decides the write AFTER this. */
export async function lockPaymentDecisions(client: pg.PoolClient, alertId: AlertId): Promise<void> {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`reconciliation.payment-decision:${alertId}`]);
}

/**
 * This deposit already backs another member's LIVE confirmation in the cycle (DL11). ⛔ The UTR and the members are in the message: it reaches
 * logs. `ownerMemberId` is for the caller's own bookkeeping.
 */
export class PaymentAlreadyConfirmedError extends Error {
  constructor(
    readonly alertId: AlertId,
    readonly ownerMemberId: string,
  ) {
    super(`[payment-decision] the deposit already backs another member's live confirmation on alert ${alertId}`);
    this.name = 'PaymentAlreadyConfirmedError';
  }
}

/** May the matcher write its verdict? `pool_settled`: the drive is finished (DL12). `already_confirmed`: never a second verdict on it. */
export type MatcherVerdictClaim = 'write' | 'pool_settled' | 'already_confirmed';

/**
 * The matcher's last question before it writes: takes the lock, then reads the drive and the member's payment AGAIN. A run reads its
 * pools before it fetches files, and the drive can settle meanwhile. ⛔ For a trustee's decision: that one may follow settling (DL12).
 *
 * @throws Error when the pool does not exist in this Pariwar.
 */
export async function claimMatcherVerdict(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly alertId: AlertId; readonly poolId: PoolId; readonly memberId: string },
): Promise<MatcherVerdictClaim> {
  await lockPaymentDecisions(client, input.alertId);
  const db = bindScopedDb(client);
  const [pool] = await db
    .select({ state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, input.pariwarId), eq(pools.poolId, input.poolId)));
  if (!pool) throw new Error(`[claimMatcherVerdict] no pool ${input.poolId} in this Pariwar`);
  if (pool.state === 'settled') return 'pool_settled';
  return (await hasConfirmedContribution(db, input)) ? 'already_confirmed' : 'write';
}
