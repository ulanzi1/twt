// A reviewer WITHDRAWS a bank statement that should not have been in this drive — Story 7.16 (AC2; `2026-12-30-729`). On the POOL stream, beside the upload.
//
// ⛔ Not setting aside (`statement-read-write.ts`): that is for a file that FAILED on two days, and a trustee is warned that a payment may have been in it.
// A withdrawn file was read perfectly well; it was another family's, its list has a wrong line, or it stands under the wrong one of the family's two accounts.
//
// ⛔ It changes no payment. A confirmation that rested on it goes to a person (DL2; ADR-0035: the matcher takes none back), and that person may be the same
// one (`-729` item 11). ⛔ Undo: the file is added again (DL7).
//
// The order is the one of every writer in this folder: the payment-decision lock FIRST, then on every attempt the stream's head and after it the
// statement's own events. Runs in the caller's pariwar-scoped transaction.

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { withStreamVersionRetry } from '../pool/lifecycle.js';
import { eventsLog } from '../schema/events_log.js';
import { pools } from '../schema/pools.js';
import { statementTranscriptions } from '../schema/statement_transcriptions.js';
import {
  RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
  ReconciliationStatementWithdrawnPayloadSchema,
  type StatementWithdrawReasonCode,
} from './events.js';
import { listFamilyBanks } from './family-banks-read.js';
import { lockPaymentDecisions } from './payment-decision.js';
import { readStatementOnStream } from './statement-read-write.js';
import { findStoredStatement } from './statement-transcription-read.js';

/** Why a statement cannot be withdrawn. */
export type StatementWithdrawRefusal =
  | 'already_withdrawn'
  /** Set aside, or closed by staff without a list: it counts for nothing already. */
  | 'no_longer_counts'
  | 'drive_settled'
  /** A list for it waits for a second person: they send it back first. */
  | 'list_waits'
  /** "Its list has a wrong line", of a statement that was not read from a list. */
  | 'not_from_list'
  /** "It was added under the wrong account", on a claim that has not two (Story 7.18, DL5). */
  | 'not_two_accounts';

export type StatementWithdrawResult =
  /** `cycleId`: the matcher is told, for a member's payment may be in another statement. */
  | { readonly outcome: 'withdrawn'; readonly poolId: PoolId; readonly cycleId: CycleFreezeCommitId }
  /** Unknown, another Pariwar's, or not an upload: ONE answer. */
  | { readonly outcome: 'not_found' }
  | { readonly outcome: 'refused'; readonly poolId: PoolId; readonly reason: StatementWithdrawRefusal };

export async function withdrawStatement(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly statementEventId: string;
    readonly reasonCode: StatementWithdrawReasonCode;
    readonly actorId: string;
    readonly now: Date;
  },
): Promise<StatementWithdrawResult> {
  const { pariwarId, reasonCode } = input;
  const db = bindScopedDb(client);
  const statement = await findStoredStatement(db, input); // lower-cases the id: payloads hold it as text
  if (statement === null) return { outcome: 'not_found' };
  const { poolId, cycleId, statementEventId } = statement;
  await lockPaymentDecisions(client, statement.alertId);

  return withStreamVersionRetry(client, poolId, async (): Promise<StatementWithdrawResult> => {
    const { head, facts } = await readStatementOnStream(db, { pariwarId, poolId, statementEventId });
    const refused = (reason: StatementWithdrawRefusal): StatementWithdrawResult => ({ outcome: 'refused', poolId, reason });
    // First, so that a lost answer asked again hears "already withdrawn", even if the drive has settled since.
    if (facts.read.withdrawn.has(statementEventId)) return refused('already_withdrawn');
    if (facts.read.setAside.has(statementEventId) || facts.closedByStaff.has(statementEventId)) return refused('no_longer_counts');
    const [pool] = await db
      .select({ state: pools.currentState })
      .from(pools)
      .where(and(eq(pools.pariwarId, pariwarId), eq(pools.poolId, poolId)));
    if (pool?.state === 'settled') return refused('drive_settled');
    const [waiting] = await db
      .select({ id: statementTranscriptions.transcriptionId })
      .from(statementTranscriptions)
      .where(
        and(
          eq(statementTranscriptions.pariwarId, pariwarId),
          eq(statementTranscriptions.statementEventId, statementEventId),
          eq(statementTranscriptions.state, 'submitted'),
        ),
      )
      .limit(1);
    if (waiting) return refused('list_waits');
    if (reasonCode === 'list_line_wrong' && !facts.transcribed.has(statementEventId)) return refused('not_from_list');
    if (reasonCode === 'wrong_account' && ((await listFamilyBanks(db, { pariwarId, claimCaseIds: [statement.claimCaseId] })).get(statement.claimCaseId)?.length ?? 0) < 2) {
      return refused('not_two_accounts');
    }
    await db.insert(eventsLog).values({
      streamId: poolId,
      eventType: RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
      payload: ReconciliationStatementWithdrawnPayloadSchema.parse({ poolId, statementEventId, reasonCode, withdrawnAt: input.now.toISOString() }),
      eventVersion: head + 1,
      actorId: input.actorId,
      pariwarId,
    });
    return { outcome: 'withdrawn', poolId, cycleId };
  });
}
