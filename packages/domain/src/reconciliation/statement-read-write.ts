// `reconciliation.statement-read` WRITE primitive — Story 7.12 (DL10). The matcher worker's "I have finished with this statement".
//
// ── Kept OUT of matcher-write.ts (the 9.4 monotonic-invariant fence) ─────────────────────────────
// matcher-write.ts exports EXACTLY the two verdict emitters, and a structural test pins that. This is ⛔ a verdict: it says nothing
// about any member, only that one file has been dealt with. It rides the POOL stream, beside the upload it answers.
//
// Runs in the caller's pariwar-scoped transaction. Uploads and the pool's own lifecycle events race for the same version slots, hence
// the SAVEPOINT retry.

import { and, desc, eq, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { PariwarId, PoolId } from '../ids/index.js';
import { withStreamVersionRetry } from '../pool/lifecycle.js';
import { eventsLog } from '../schema/events_log.js';
import {
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  ReconciliationStatementReadPayloadSchema,
  type ReconciliationStatementReadPayload,
} from './events.js';

/**
 * Append `reconciliation.statement-read` on the pool stream, once per statement. Returns `false` when the statement already has one
 * (re-checked on every attempt) — except that a read WITH rows may follow an `empty` one. ⛔ The caller calls this ONLY at the end of a
 * run that saved the statement's rows and wrote, or found, every verdict of its pool; or, `empty`, for a file that yielded no rows.
 */
export async function appendStatementRead(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly payload: ReconciliationStatementReadPayload },
): Promise<boolean> {
  const payload = ReconciliationStatementReadPayloadSchema.parse(input.payload);
  if (payload.poolId !== input.poolId) {
    throw new Error(`[statement-read-write] payload.poolId (${payload.poolId}) does not match the target pool stream (${input.poolId})`);
  }
  const db = bindScopedDb(client);
  return withStreamVersionRetry(client, input.poolId, async () => {
    const [already] = await db
      .select({ eventId: eventsLog.eventId })
      .from(eventsLog)
      .where(
        and(
          eq(eventsLog.pariwarId, input.pariwarId),
          eq(eventsLog.streamId, input.poolId),
          eq(eventsLog.eventType, RECONCILIATION_STATEMENT_READ_EVENT_TYPE),
          sql`${eventsLog.payload} ->> 'statementEventId' = ${payload.statementEventId}`,
          // A read WITH rows may follow an `empty` one (a later parser saw them); nothing follows a read with rows.
          ...(payload.empty ? [] : [sql`${eventsLog.payload} ->> 'empty' IS DISTINCT FROM 'true'`]),
        ),
      )
      .limit(1);
    if (already) return false;
    const [head] = await db
      .select({ v: eventsLog.eventVersion })
      .from(eventsLog)
      .where(eq(eventsLog.streamId, input.poolId))
      .orderBy(desc(eventsLog.eventVersion))
      .limit(1);
    if (!head) throw new Error(`[statement-read-write] pool stream ${input.poolId} has no events — no statement was uploaded to it`);
    await db.insert(eventsLog).values({
      streamId: input.poolId,
      eventType: RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
      payload,
      eventVersion: head.v + 1,
      actorId: null, // the matcher — a system producer
      pariwarId: input.pariwarId,
    });
    return true;
  });
}
