// What became of an uploaded statement — the WRITE primitives (Story 7.12, DL10; Story 7.14, AC3 / AC4). On the POOL stream, beside the
// upload they answer:
//   · `appendStatementRead`       — the matcher: "I have finished with this statement";
//   · `appendStatementReadFailed` — the matcher: "I tried it and could not read it", at most once per Indian day;
//   · `setStatementAside`         — a PERSON: "it keeps failing; it no longer holds the drive".
// And, beside them, `persistStatementEntriesUnlessSetAside`: the matcher saves a file's ROWS only while nobody has set that file aside.
// ⛔ None of them does anything to a statement that a reviewer has WITHDRAWN (Story 7.16, `statement-withdraw-write.ts`): each asks.
//
// ── Kept OUT of matcher-write.ts (the 9.4 monotonic-invariant fence) ─────────────────────────────
// matcher-write.ts exports EXACTLY the two verdict emitters, and a structural test pins that. These are ⛔ verdicts: they say nothing
// about any member, only what happened to one file.
//
// ── The order inside every attempt ────────────────────────────────────────────────────
// Uploads, reads, failures, set-asides and the pool's own lifecycle events race for the same version slots, hence the SAVEPOINT retry. The
// stream's HEAD is read FIRST and the statement's own events AFTER it: whatever commits in between takes the slot this attempt is about to
// use, so the insert conflicts and everything is asked again. The other way round, a read and a set-aside could both be written.
//
// Each runs in the caller's pariwar-scoped transaction.

import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type pg from 'pg';

import { istDateOf } from '../cycle-calendar/holiday-resolver.js';
import { bindScopedDb, type Db } from '../db.js';
import type { AlertId, PariwarId, PoolId } from '../ids/index.js';
import { withStreamVersionRetry } from '../pool/lifecycle.js';
import { eventsLog } from '../schema/events_log.js';
import type { BankStatementEntryInsertRow } from '../schema/bank_statement_entries.js';
import { pools } from '../schema/pools.js';
import {
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
  ReconciliationStatementReadFailedPayloadSchema,
  ReconciliationStatementReadPayloadSchema,
  ReconciliationStatementSetAsidePayloadSchema,
  type ReconciliationStatementReadFailedPayload,
  type ReconciliationStatementReadPayload,
  type StatementSetAsideReasonCode,
} from './events.js';
import { persistStatementEntries } from './entries.js';
import { getCycleAlert, listSetAsideStatementEventIds } from './matcher-reads.js';
import { lockPaymentDecisions } from './payment-decision.js';
import {
  STATEMENT_EVENT_COLUMNS,
  STATEMENT_EVENT_TYPES,
  foldStatementFacts,
  listStatementsWithSavedRows,
  statementStatus,
  type StatementFacts,
} from './settlement-read.js';
import { listWithdrawnStatements } from './withdrawn-lines-read.js';

/** The stream's head, then what has happened to this ONE statement — in that order (see the header). For the writers of this folder. */
export async function readStatementOnStream(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly statementEventId: string },
): Promise<{ readonly head: number; readonly facts: StatementFacts }> {
  const [head] = await db
    .select({ v: eventsLog.eventVersion })
    .from(eventsLog)
    .where(eq(eventsLog.streamId, input.poolId))
    .orderBy(desc(eventsLog.eventVersion))
    .limit(1);
  if (!head) throw new Error(`[statement-read-write] pool stream ${input.poolId} has no events — no statement was uploaded to it`);
  const rows = await db
    .select(STATEMENT_EVENT_COLUMNS)
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, input.pariwarId),
        eq(eventsLog.streamId, input.poolId),
        inArray(eventsLog.eventType, [...STATEMENT_EVENT_TYPES]),
        sql`(${eventsLog.eventId} = ${input.statementEventId}::uuid OR ${eventsLog.payload} ->> 'statementEventId' = ${input.statementEventId})`,
      ),
    );
  return { head: head.v, facts: foldStatementFacts(rows) };
}

function assertSamePool(payloadPoolId: string, poolId: PoolId): void {
  if (payloadPoolId !== poolId) {
    throw new Error(`[statement-read-write] payload.poolId (${payloadPoolId}) does not match the target pool stream (${poolId})`);
  }
}

/**
 * Append `reconciliation.statement-read` on the pool stream, once per statement. Returns `false` when the statement already has one
 * (re-checked on every attempt) — except that a read WITH rows may follow an `empty` one — or when a person has SET IT ASIDE (Story 7.14,
 * AC5) or WITHDRAWN it (Story 7.16). ⛔ The caller calls this ONLY at the end of a run that saved the statement's rows and wrote, or found, every verdict of its pool;
 * or, `empty`, for a file that yielded no rows.
 */
export async function appendStatementRead(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly payload: ReconciliationStatementReadPayload },
): Promise<boolean> {
  const payload = ReconciliationStatementReadPayloadSchema.parse(input.payload);
  assertSamePool(payload.poolId, input.poolId);
  const db = bindScopedDb(client);
  const id = payload.statementEventId;
  return withStreamVersionRetry(client, input.poolId, async () => {
    const { head, facts } = await readStatementOnStream(db, { ...input, statementEventId: id });
    // A read WITH rows may follow an `empty` one (a later parser saw them); nothing follows a read with rows.
    if (facts.read.withdrawn.has(id) || facts.read.setAside.has(id) || facts.read.withRows.has(id) || (payload.empty && facts.read.empty.has(id))) return false;
    await db.insert(eventsLog).values({
      streamId: input.poolId,
      eventType: RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
      payload,
      eventVersion: head + 1,
      actorId: null, // the matcher — a system producer
      pariwarId: input.pariwarId,
    });
    return true;
  });
}

/**
 * Append `reconciliation.statement-read-failed` (Story 7.14, AC3): the matcher tried this statement and could not fetch, parse or save it.
 * Returns `false`, writing nothing, when it already has a failure on the same INDIAN day (of `failedAt`, ⛔ `occurred_at`), or has been
 * read, set aside or withdrawn meanwhile. Asked again on every attempt.
 */
export async function appendStatementReadFailed(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly payload: ReconciliationStatementReadFailedPayload },
): Promise<boolean> {
  const payload = ReconciliationStatementReadFailedPayloadSchema.parse(input.payload);
  assertSamePool(payload.poolId, input.poolId);
  const db = bindScopedDb(client);
  const id = payload.statementEventId;
  const day = istDateOf(new Date(payload.failedAt));
  return withStreamVersionRetry(client, input.poolId, async () => {
    const { head, facts } = await readStatementOnStream(db, { ...input, statementEventId: id });
    if (facts.read.withdrawn.has(id) || facts.read.setAside.has(id) || facts.read.withRows.has(id) || facts.read.empty.has(id)) return false;
    if ((facts.failures.get(id) ?? []).some((at) => istDateOf(at) === day)) return false;
    await db.insert(eventsLog).values({
      streamId: input.poolId,
      eventType: RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE,
      payload,
      eventVersion: head + 1,
      actorId: null, // the matcher — a system producer
      pariwarId: input.pariwarId,
    });
    return true;
  });
}

/**
 * Save one statement's rows, UNLESS a person has set it aside or withdrawn it (Story 7.16, AC7): `null`, and nothing saved (Story 7.14, code review P1). The matcher reads the
 * two lists once, when its run starts, so it asks again here, under the lock {@link setStatementAside} decides under, in the save's OWN
 * transaction. Whoever is first wins: a set-aside first, and the rows are never saved; the rows first, and the set-aside is refused
 * `rows_saved`. A withdrawal may follow the rows: they stay, and nobody matches them.
 */
export async function persistStatementEntriesUnlessSetAside(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly alertId: AlertId;
    readonly poolId: PoolId;
    readonly statementEventId: string;
    readonly rows: readonly BankStatementEntryInsertRow[];
  },
): Promise<number | null> {
  await lockPaymentDecisions(client, input.alertId);
  const db = bindScopedDb(client);
  const setAside = await listSetAsideStatementEventIds(db, { pariwarId: input.pariwarId, poolIds: [input.poolId] });
  if (setAside.has(input.statementEventId)) return null;
  if ((await listWithdrawnStatements(db, { pariwarId: input.pariwarId, poolIds: [input.poolId] })).has(input.statementEventId)) return null;
  return persistStatementEntries(db, input.rows);
}

/** Why a statement cannot be set aside. */
export type StatementSetAsideRefusal = 'already_set_aside' | 'withdrawn' | 'already_read' | 'drive_settled' | 'rows_saved' | 'not_failed';

export type StatementSetAsideResult =
  | { readonly outcome: 'set_aside'; readonly poolId: PoolId }
  /** Unknown, another Pariwar's, or not an upload: ONE answer. */
  | { readonly outcome: 'not_found' }
  | { readonly outcome: 'refused'; readonly poolId: PoolId; readonly reason: StatementSetAsideRefusal };

/**
 * A person sets aside a statement that keeps failing (Story 7.14, AC4; `2026-12-26-652`, third dated line). Takes the payment-decision lock
 * FIRST and asks everything after it, on every attempt: the drive may settle, or the matcher may read the file, while the person decides.
 * ⛔ Undo. ⛔ A file still waiting its turn, one that was read, or one whose rows are saved: those are good files.
 */
export async function setStatementAside(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly statementEventId: string;
    readonly reasonCode: StatementSetAsideReasonCode;
    readonly actorId: string;
    readonly now: Date;
  },
): Promise<StatementSetAsideResult> {
  const { pariwarId } = input;
  // The id is compared with text in the payloads: a UUID typed in capitals would find the upload and none of its events.
  const statementEventId = input.statementEventId.toLowerCase();
  const db = bindScopedDb(client);
  const [upload] = await db
    .select({ poolId: pools.poolId, cycleId: pools.cycleId })
    .from(eventsLog)
    .innerJoin(pools, and(eq(pools.poolId, sql`${eventsLog.streamId}`), eq(pools.pariwarId, pariwarId)))
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventId, statementEventId),
        eq(eventsLog.eventType, RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE),
      ),
    );
  if (!upload) return { outcome: 'not_found' };
  const alert = await getCycleAlert(db, { pariwarId, cycleId: upload.cycleId });
  if (alert === null) return { outcome: 'not_found' }; // a statement needs an open drive, and an open drive has its alert
  const { poolId } = upload;
  await lockPaymentDecisions(client, alert.alertId);

  return withStreamVersionRetry(client, poolId, async (): Promise<StatementSetAsideResult> => {
    const { head, facts } = await readStatementOnStream(db, { pariwarId, poolId, statementEventId });
    const refused = (reason: StatementSetAsideRefusal): StatementSetAsideResult => ({ outcome: 'refused', poolId, reason });
    // First, so that a lost answer asked again hears "already set aside", even if the drive has settled on it since.
    if (facts.read.setAside.has(statementEventId)) return refused('already_set_aside');
    if (facts.read.withdrawn.has(statementEventId)) return refused('withdrawn');
    if (facts.read.withRows.has(statementEventId) || facts.read.empty.has(statementEventId)) return refused('already_read');
    const [pool] = await db
      .select({ state: pools.currentState })
      .from(pools)
      .where(and(eq(pools.pariwarId, pariwarId), eq(pools.poolId, poolId)));
    if (pool?.state === 'settled') return refused('drive_settled');
    const saved = await listStatementsWithSavedRows(db, { pariwarId, poolIds: [poolId], statementEventIds: [statementEventId] });
    if (saved.has(statementEventId)) return refused('rows_saved');
    const [statement] = facts.uploads;
    if (!statement || statementStatus(statement, facts, saved) !== 'failed') return refused('not_failed');
    await db.insert(eventsLog).values({
      streamId: poolId,
      eventType: RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
      payload: ReconciliationStatementSetAsidePayloadSchema.parse({
        poolId, statementEventId, reasonCode: input.reasonCode, setAsideAt: input.now.toISOString(),
      }),
      eventVersion: head + 1,
      actorId: input.actorId,
      pariwarId,
    });
    return { outcome: 'set_aside', poolId };
  });
}
