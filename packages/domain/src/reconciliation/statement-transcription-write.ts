// A list that staff add for a statement the system could not read — the WRITES (Story 7.17, AC3, AC5, AC6, AC9; `2026-12-27-690`, `2026-12-28-692`).
//
//   · `sendStatementList`        — a person sends a version: accepted at once by the system, or it waits for a second person;
//   · `acceptStatementList`      — a SECOND person accepts the version that waits;
//   · `sendBackStatementList`    — … or sends it back with a fixed reason;
//   · `closeTranscriptionRequest`— a reviewer closes the request without a list.
//
// ⛔ Not in matcher-write.ts, which exports exactly the two verdict emitters. Nothing here is a verdict: no member is confirmed or refused. Accepting saves
// lines and says so on the pool stream; the matcher does the rest.
//
// ── The order, in every one of them ─────────────────────────────────────────────────
// `lockPaymentDecisions` FIRST, then the version's row `FOR UPDATE`, then the pool stream's head, then EVERYTHING about the drive and the file is asked
// again. ⭐ The bank's file was opened and checked before this transaction began (⛔ under a lock, ⛔ with a connection held), so the drive may have
// settled, a colleague may have finished the file, or a reviewer may have closed it meanwhile. The unique indexes alone see none of that.
//
// ⛔ A line, a payment number or a password in an error or an event. Each runs in the caller's pariwar-scoped transaction.

import { createHash } from 'node:crypto';

import { and, desc, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { CycleFreezeCommitId, PariwarId, PoolId, StatementTranscriptionId } from '../ids/index.js';
import { withStreamVersionRetry } from '../pool/lifecycle.js';
import type { BankStatementEntryInsertRow } from '../schema/bank_statement_entries.js';
import { eventsLog } from '../schema/events_log.js';
import { pools } from '../schema/pools.js';
import {
  needsBlindCount,
  statementTranscriptions,
  type StatementTranscriptionRow,
  type TranscribedLine,
  type TranscriptionDoubt,
  type TranscriptionSendBackReason,
  type TranscriptionWait,
} from '../schema/statement_transcriptions.js';
import { LIST_PARSER_VERSION, deriveListLineId, persistStatementEntries } from './entries.js';
import {
  RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
  RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
  ReconciliationStatementTranscribedPayloadSchema,
  ReconciliationTranscriptionClosedPayloadSchema,
  type TranscriptionCloseReasonCode,
} from './events.js';
import { resolveAlertLiveWindow } from './matcher-reads.js';
import { lockPaymentDecisions } from './payment-decision.js';
import { STATEMENT_POOL_STATES } from './read.js';
import { statementStatus, type StatementFacts } from './settlement-read.js';
import { readStatementOnStream } from './statement-read-write.js';
import { findStoredStatement, type StoredStatement } from './statement-transcription-read.js';

/** The most deposits one list may hold (`2026-12-27-690` item 7). ⚠ LOCKSTEP with the CHECK of migration 0262. */
export const MAX_LIST_LINES = 5_000;

interface Ids {
  readonly pariwarId: PariwarId;
  /** The ORIGINAL upload's event id. */
  readonly statementEventId: string;
}
interface Person {
  readonly actorId: string;
  /** Their current display name, kept with what they did. */
  readonly actorName: string;
}

/** Which drive an outcome is about: for the audit line, and to tell the matcher. */
export interface TranscriptionTarget {
  readonly poolId: PoolId;
  readonly cycleId: CycleFreezeCommitId;
}
export type NotFound = { readonly outcome: 'not_found' };
type Refused<Reason extends string> = TranscriptionTarget & { readonly outcome: 'refused'; readonly reason: Reason };

/** Why nothing can be done with the file any more: a list was accepted, a reviewer closed it, or it never waited. */
export type FileRefusal = 'file_not_waiting' | 'drive_settled';

interface Asked {
  readonly head: number;
  readonly facts: StatementFacts;
  readonly refusal: FileRefusal | null;
}

/** Can anything still be done with this file? For a route, BEFORE the file is opened; every write asks again under the lock. */
export async function whyFileIsClosed(db: Db, { pariwarId, statement }: { readonly pariwarId: PariwarId; readonly statement: StoredStatement }): Promise<FileRefusal | null> {
  return (await askAgain(db, statement, pariwarId)).refusal;
}

/** Under the lock: the stream's head first, then the file and the drive as they are NOW. */
async function askAgain(db: Db, statement: StoredStatement, pariwarId: PariwarId): Promise<Asked> {
  const { poolId, statementEventId } = statement;
  const { head, facts } = await readStatementOnStream(db, { pariwarId, poolId, statementEventId });
  const [pool] = await db
    .select({ state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), eq(pools.poolId, poolId)));
  const [upload] = facts.uploads;
  const waits = upload !== undefined && statementStatus(upload, facts, new Set()) === 'needs_transcription';
  const isOpen = (STATEMENT_POOL_STATES as readonly string[]).includes(pool?.state ?? '');
  return { head, facts, refusal: !isOpen ? 'drive_settled' : waits ? null : 'file_not_waiting' };
}

const targetOf = ({ poolId, cycleId }: StoredStatement): TranscriptionTarget => ({ poolId, cycleId });

/** Find the file and take the lock of its cycle. `null`: unknown, another Pariwar's, or not an upload — ONE answer. */
async function lockStatement(client: pg.PoolClient, db: Db, ids: Ids): Promise<StoredStatement | null> {
  const statement = await findStoredStatement(db, ids);
  if (statement === null) return null;
  await lockPaymentDecisions(client, statement.alertId);
  return statement;
}

const versionsOf = ({ pariwarId, statementEventId }: Ids) =>
  and(eq(statementTranscriptions.pariwarId, pariwarId), eq(statementTranscriptions.statementEventId, statementEventId.toLowerCase()));

// ── Sending ───────────────────────────────────────────────────────────────────

/** What a person sent, as one value: the same act sent again after a lost answer is told by it. */
export function transcriptionDigest(content: {
  readonly statementEventId: string;
  readonly lines: readonly TranscribedLine[];
  readonly covers: { readonly from: string; readonly to: string } | null;
  readonly secondPerson: boolean;
}): string {
  const { statementEventId, lines, covers, secondPerson } = content;
  return createHash('sha256')
    .update(JSON.stringify([statementEventId.toLowerCase(), lines.map((l) => [l.date, l.amount_paise, l.payment_number]), covers && [covers.from, covers.to], secondPerson]))
    .digest('hex');
}

export type SendRefusal = FileRefusal | 'another_waits' | 'id_used';
/** `accepted`: by the system, and the lines are saved. `waiting`: a second person must accept. */
export type SendResult =
  | (TranscriptionTarget & { readonly outcome: 'accepted'; readonly lineCount: number; readonly replayed: boolean })
  | (TranscriptionTarget & { readonly outcome: 'waiting'; readonly lineCount: number; readonly waitsFor: TranscriptionWait; readonly replayed: boolean })
  | NotFound
  | Refused<SendRefusal>;

/** The answer that this version got when it was first sent, whatever became of it since. */
function firstAnswer(row: Pick<StatementTranscriptionRow, 'lineCount' | 'waitsFor'>, target: TranscriptionTarget, replayed: boolean): SendResult {
  const { lineCount, waitsFor } = row;
  return waitsFor === null ? { ...target, outcome: 'accepted', lineCount, replayed } : { ...target, outcome: 'waiting', lineCount, waitsFor, replayed };
}

/**
 * Was this version sent already? `null`: no. The same id from the same person with the same content answers as the first did; anything else is
 * `id_used`. ⭐ Asked BEFORE the bank's file is opened too: after a lost answer the file may be finished, and there is nothing to check any more.
 */
export async function findSentVersion(
  db: Db,
  { pariwarId, statement, transcriptionId, actorId, contentDigest }: {
    readonly pariwarId: PariwarId;
    readonly statement: StoredStatement;
    readonly transcriptionId: StatementTranscriptionId;
    readonly actorId: string;
    readonly contentDigest: string;
  },
): Promise<SendResult | null> {
  const [row] = await db
    .select()
    .from(statementTranscriptions)
    .where(and(eq(statementTranscriptions.pariwarId, pariwarId), eq(statementTranscriptions.transcriptionId, transcriptionId)));
  if (!row) return null;
  if (row.sentByActorId !== actorId || row.contentDigest !== contentDigest || row.statementEventId !== statement.statementEventId) {
    return { ...targetOf(statement), outcome: 'refused', reason: 'id_used' };
  }
  return firstAnswer(row, targetOf(statement), true);
}

export interface SendStatementListInput extends Ids, Person {
  /** Made by the client. */
  readonly transcriptionId: StatementTranscriptionId;
  readonly lines: readonly TranscribedLine[];
  readonly covers: { readonly from: string; readonly to: string };
  /** Staff entered the days; else they are the file's own first and last line. */
  readonly coversEntered: boolean;
  /** Where the days are the file's own: did it print them? `null` or absent: nobody knows. */
  readonly daysPrinted?: boolean | null;
  readonly doubts: readonly TranscriptionDoubt[];
  /** `null`: every check of the system passed, and the system accepts (`2026-12-28-692`, PQ2 A). */
  readonly waitsFor: TranscriptionWait | null;
  readonly contentDigest: string;
  /** The contribution window in days (FR-22), which `@twt/domain` cannot import. */
  readonly windowDays: number;
  readonly now: Date;
}

/** Save one version of a list. A version that waits is written under the SAME lock and after the same questions as one that is accepted. */
export async function sendStatementList(client: pg.PoolClient, input: SendStatementListInput): Promise<SendResult> {
  const { pariwarId } = input;
  const db = bindScopedDb(client);
  const statement = await lockStatement(client, db, input);
  if (statement === null) return { outcome: 'not_found' };
  const target = targetOf(statement);
  const refused = (reason: SendRefusal): SendResult => ({ ...target, outcome: 'refused', reason });
  const before = await findSentVersion(db, { ...input, statement }); // two of the same act at once: the second waited for the lock
  if (before !== null) return before;

  return withStreamVersionRetry(client, statement.poolId, async (): Promise<SendResult> => {
    const asked = await askAgain(db, statement, pariwarId);
    if (asked.refusal !== null) return refused(asked.refusal);
    const versions = await db
      .select({ state: statementTranscriptions.state, versionNo: statementTranscriptions.versionNo })
      .from(statementTranscriptions)
      .where(versionsOf(input))
      .orderBy(desc(statementTranscriptions.versionNo));
    if (versions.some((v) => v.state === 'submitted')) return refused('another_waits');
    const [row] = await db
      .insert(statementTranscriptions)
      .values({
        transcriptionId: input.transcriptionId,
        pariwarId,
        poolId: statement.poolId,
        statementEventId: statement.statementEventId,
        versionNo: (versions[0]?.versionNo ?? 0) + 1,
        lines: input.lines,
        lineCount: input.lines.length,
        coversFrom: input.covers.from,
        coversTo: input.covers.to,
        coversEntered: input.coversEntered,
        daysPrinted: input.daysPrinted ?? null,
        doubts: input.doubts,
        waitsFor: input.waitsFor,
        contentDigest: input.contentDigest,
        sentByActorId: input.actorId,
        sentByName: input.actorName,
        sentAt: input.now,
        ...(input.waitsFor === null ? { state: 'accepted' as const, checkedBy: 'system' as const, checkedAt: input.now } : { state: 'submitted' as const }),
      })
      .onConflictDoNothing({ target: statementTranscriptions.transcriptionId }) // another Pariwar's id cannot be seen, only met
      .returning();
    if (!row) return refused('id_used');
    if (input.waitsFor === null) await saveAccepted(db, { statement, row, head: asked.head, actorId: input.actorId, windowDays: input.windowDays, now: input.now });
    return firstAnswer(row, target, false);
  });
}

/** AC6, steps 1 and 2: the lines as ordinary statement lines under the ORIGINAL upload, and the event that says so. */
async function saveAccepted(
  db: Db,
  { statement, row, head, actorId, windowDays, now }: {
    readonly statement: StoredStatement;
    readonly row: StatementTranscriptionRow;
    readonly head: number;
    readonly actorId: string;
    readonly windowDays: number;
    readonly now: Date;
  },
): Promise<void> {
  const { pariwarId, poolId, statementEventId } = row;
  await persistStatementEntries(
    db,
    row.lines.map(
      (line, place): BankStatementEntryInsertRow => ({
        entryId: deriveListLineId(poolId, statementEventId, place),
        pariwarId,
        poolId,
        statementEventId,
        claimCaseId: statement.claimCaseId,
        bankCode: statement.bankCode,
        transactionIdUtr: line.payment_number,
        senderVpa: null,
        amount: line.amount_paise,
        transactionDate: line.date,
        entryType: 'credit',
        sourceAccount: null,
        parserVersion: LIST_PARSER_VERSION,
      }),
    ),
  );
  const { startInclusive, endInclusive } = await resolveAlertLiveWindow(db, { pariwarId, alertId: statement.alertId, windowDays });
  const coversDrive = !(endInclusive !== undefined && row.coversFrom > endInclusive) && !(startInclusive !== undefined && row.coversTo < startInclusive);
  await db.insert(eventsLog).values({
    streamId: poolId,
    eventType: RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
    payload: ReconciliationStatementTranscribedPayloadSchema.parse({
      poolId,
      statementEventId,
      transcriptionId: row.transcriptionId,
      lineCount: row.lineCount,
      coversFrom: row.coversFrom,
      coversTo: row.coversTo,
      coversDrive,
      coversClose: coversDrive && endInclusive !== undefined && row.coversTo >= endInclusive, // the last day unknown: it is not said to reach it
      ...(row.daysPrinted === null ? {} : { daysPrinted: row.daysPrinted }),
      sentByActorId: row.sentByActorId,
      checkedBy: row.waitsFor === null ? 'system' : 'person',
      transcribedAt: now.toISOString(),
    }),
    eventVersion: head + 1,
    actorId,
    pariwarId,
  });
}

// ── The second person ─────────────────────────────────────────────────────────

export type CheckRefusal =
  | FileRefusal
  /** The same person did the same thing already: a lost answer, shown as done. */
  | 'already_accepted'
  | 'already_sent_back'
  /** Somebody decided it meanwhile. */
  | 'version_not_waiting'
  /** They sent a version of this file's list, this one or another. */
  | 'is_sender';
export type AcceptRefusal = CheckRefusal | 'count_required' | 'count_differs';

export type CheckResult<Reason extends string> =
  | (TranscriptionTarget & { readonly outcome: 'done'; readonly lineCount: number })
  | NotFound
  | Refused<Reason>;

interface CheckInput extends Ids, Person {
  readonly transcriptionId: StatementTranscriptionId;
  readonly now: Date;
}

/** What accepting and sending back share: the lock, the row, who may, and everything asked again. */
async function decideVersion<Reason extends string>(
  client: pg.PoolClient,
  input: CheckInput,
  doneAs: 'accepted' | 'sent_back',
  decide: (db: Db, at: { readonly statement: StoredStatement; readonly row: StatementTranscriptionRow; readonly head: number }) => Promise<Reason | null>,
): Promise<CheckResult<Reason | CheckRefusal>> {
  const { pariwarId, actorId } = input;
  const db = bindScopedDb(client);
  const statement = await lockStatement(client, db, input);
  if (statement === null) return { outcome: 'not_found' };
  const [row] = await db
    .select()
    .from(statementTranscriptions)
    .where(and(versionsOf(input), eq(statementTranscriptions.transcriptionId, input.transcriptionId)))
    .for('update');
  if (!row) return { outcome: 'not_found' };
  const refused = (reason: Reason | CheckRefusal): CheckResult<Reason | CheckRefusal> => ({ ...targetOf(statement), outcome: 'refused', reason });
  // First, so that a lost answer asked again hears that it was done, whatever has happened to the drive since.
  if (row.state === doneAs && row.checkedByActorId === actorId) return refused(doneAs === 'accepted' ? 'already_accepted' : 'already_sent_back');
  const [sent] = await db
    .select({ id: statementTranscriptions.transcriptionId })
    .from(statementTranscriptions)
    .where(and(versionsOf(input), eq(statementTranscriptions.sentByActorId, actorId)))
    .limit(1);
  if (sent) return refused('is_sender');
  if (row.state !== 'submitted') return refused('version_not_waiting');

  return withStreamVersionRetry(client, statement.poolId, async () => {
    const asked = await askAgain(db, statement, pariwarId);
    if (asked.refusal !== null) return refused(asked.refusal);
    const reason = await decide(db, { statement, row, head: asked.head });
    return reason === null ? { ...targetOf(statement), outcome: 'done', lineCount: row.lineCount } : refused(reason);
  });
}

const checkedNow = ({ actorId, actorName, now }: Person & { readonly now: Date }) => ({ checkedBy: 'person' as const, checkedByActorId: actorId, checkedByName: actorName, checkedAt: now });

/**
 * A second person accepts the version that waits (AC5, AC6). `depositsCounted`: for a file that proves nothing, or whose check did not finish
 * (`needsBlindCount`), how many deposits they counted in it before they saw a line. ⛔ The refusal never says the right count.
 */
export async function acceptStatementList(
  client: pg.PoolClient,
  input: CheckInput & { readonly depositsCounted: number | null; readonly windowDays: number },
): Promise<CheckResult<AcceptRefusal>> {
  return decideVersion<AcceptRefusal>(client, input, 'accepted', async (db, { statement, row, head }) => {
    if (needsBlindCount(row.waitsFor)) {
      if (input.depositsCounted === null) return 'count_required';
      if (input.depositsCounted !== row.lineCount) return 'count_differs';
    }
    await db
      .update(statementTranscriptions)
      .set({ state: 'accepted', ...checkedNow(input) })
      .where(eq(statementTranscriptions.transcriptionId, row.transcriptionId));
    await saveAccepted(db, { statement, row, head, actorId: input.actorId, windowDays: input.windowDays, now: input.now });
    return null;
  });
}

/** … or sends it back, with a fixed reason. ⛔ They never edit a line. After that anyone who may add a list sends a new version. */
export async function sendBackStatementList(
  client: pg.PoolClient,
  input: CheckInput & { readonly reason: TranscriptionSendBackReason },
): Promise<CheckResult<CheckRefusal>> {
  return decideVersion<never>(client, input, 'sent_back', async (db, { row }) => {
    await db
      .update(statementTranscriptions)
      .set({ state: 'sent_back', sendBackReason: input.reason, ...checkedNow(input) })
      .where(eq(statementTranscriptions.transcriptionId, row.transcriptionId));
    return null;
  });
}

// ── Closing a request without a list ──────────────────────────────────────────

export type CloseRequestRefusal =
  | FileRefusal
  | 'already_closed'
  | 'already_transcribed'
  /** A version waits for a second person: they accept it or send it back first. */
  | 'list_waits'
  /** The statement they picked is not another one of this drive that has been read, with deposits. */
  | 'other_not_read';

export type CloseRequestResult = (TranscriptionTarget & { readonly outcome: 'closed' }) | NotFound | Refused<CloseRequestRefusal>;

/** A reviewer closes the request to staff without a list (AC9; `2026-12-27-691`, DL9). ⛔ Undo. */
export async function closeTranscriptionRequest(
  client: pg.PoolClient,
  input: Ids & {
    readonly reasonCode: TranscriptionCloseReasonCode;
    /** With `read_in_another_statement`, and only with it. */
    readonly readStatementEventId: string | null;
    readonly actorId: string;
    readonly now: Date;
  },
): Promise<CloseRequestResult> {
  const { pariwarId, reasonCode } = input;
  const db = bindScopedDb(client);
  const statement = await lockStatement(client, db, input);
  if (statement === null) return { outcome: 'not_found' };
  const { poolId, statementEventId } = statement;
  const readStatementEventId = input.readStatementEventId?.toLowerCase() ?? null;

  return withStreamVersionRetry(client, poolId, async (): Promise<CloseRequestResult> => {
    const refused = (reason: CloseRequestRefusal): CloseRequestResult => ({ ...targetOf(statement), outcome: 'refused', reason });
    const { head, facts, refusal } = await askAgain(db, statement, pariwarId);
    // First, so that a lost answer asked again hears "already closed", even if the drive has settled since.
    // ⛔ Only the SAME close by the SAME person is "done already". Somebody else's, perhaps for a reason that drops the warning, is not theirs.
    if (facts.closedByStaff.has(statementEventId)) {
      const own = await isOwnClose(db, { pariwarId, poolId, statementEventId, actorId: input.actorId, reasonCode, readStatementEventId });
      return refused(own ? 'already_closed' : 'file_not_waiting');
    }
    if (facts.transcribed.has(statementEventId)) return refused('already_transcribed');
    if (refusal !== null) return refused(refusal);
    const [waiting] = await db
      .select({ id: statementTranscriptions.transcriptionId })
      .from(statementTranscriptions)
      .where(and(versionsOf(input), eq(statementTranscriptions.state, 'submitted')))
      .limit(1);
    if (waiting) return refused('list_waits');
    if (readStatementEventId !== null && !(await isOtherStatementRead(db, { pariwarId, poolId, statementEventId, other: readStatementEventId }))) return refused('other_not_read');
    await db.insert(eventsLog).values({
      streamId: poolId,
      eventType: RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
      payload: ReconciliationTranscriptionClosedPayloadSchema.parse({ poolId, statementEventId, reasonCode, readStatementEventId, closedAt: input.now.toISOString() }),
      eventVersion: head + 1,
      actorId: input.actorId,
      pariwarId,
    });
    return { ...targetOf(statement), outcome: 'closed' };
  });
}

/** Did this person close this file's request, with this reason and this other statement? */
async function isOwnClose(
  db: Db,
  { pariwarId, poolId, statementEventId, actorId, reasonCode, readStatementEventId }: {
    readonly pariwarId: PariwarId;
    readonly poolId: PoolId;
    readonly statementEventId: string;
    readonly actorId: string;
    readonly reasonCode: TranscriptionCloseReasonCode;
    readonly readStatementEventId: string | null;
  },
): Promise<boolean> {
  const closes = await db
    .select({ actorId: eventsLog.actorId, payload: eventsLog.payload })
    .from(eventsLog)
    .where(and(eq(eventsLog.pariwarId, pariwarId), eq(eventsLog.streamId, poolId), eq(eventsLog.eventType, RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE)));
  return closes.some(({ actorId: closer, payload }) => {
    const closed = ReconciliationTranscriptionClosedPayloadSchema.safeParse(payload);
    return (
      closed.success && closed.data.statementEventId === statementEventId &&
      closer === actorId && closed.data.reasonCode === reasonCode && closed.data.readStatementEventId === readStatementEventId
    );
  });
}

/** Another statement of the SAME drive, read with deposits, not set aside. */
async function isOtherStatementRead(
  db: Db,
  { pariwarId, poolId, statementEventId, other }: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly statementEventId: string; readonly other: string },
): Promise<boolean> {
  if (other === statementEventId) return false;
  const { facts } = await readStatementOnStream(db, { pariwarId, poolId, statementEventId: other });
  const [upload] = facts.uploads;
  return upload !== undefined && statementStatus(upload, facts, new Set()) === 'read' && facts.transcribed.get(other)?.lineCount !== 0;
}
