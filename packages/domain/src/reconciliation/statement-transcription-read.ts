// A list that staff add for a statement the system could not read — the READS (Story 7.17, AC1 to AC5). Transport-free and decryption-free.
//
// ⚠ Lines and payment numbers leave here only through `getLatestStatementList`, for the page of ONE file, and what members entered only as yes or no per
// line, for a person who may check that version. ⛔ In a log, an event or an audit line. Tenant-scoped (RLS + the explicit `pariwar_id`).

import { and, desc, eq, inArray, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { AlertId, ClaimId, CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import { pools, type PoolLifecycleState } from '../schema/pools.js';
import { statementTranscriptions, type StatementTranscriptionRow, type TranscribedLine } from '../schema/statement_transcriptions.js';
import { RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE } from './events.js';
import { getCycleAlert, listAlertAttestations } from './matcher-reads.js';

/** One uploaded statement and its drive, as the writers and the routes need it. ⛔ `objectKey` on the wire. */
export interface StoredStatement {
  readonly statementEventId: string;
  readonly poolId: PoolId;
  readonly cycleId: CycleFreezeCommitId;
  readonly alertId: AlertId;
  readonly claimCaseId: ClaimId;
  readonly poolCanonicalIdentifier: string;
  readonly poolState: PoolLifecycleState;
  /** The drive's amount, in whole rupees. */
  readonly fixedAmount: number;
  /** The bank's name as recorded on the claim when the file was added. */
  readonly bankCode: string;
  readonly objectKey: string;
  readonly uploadedAt: Date;
}

/** `null`: unknown, another Pariwar's, or not an upload — ONE answer. ⭐ The id is lower-cased: payloads hold it as text. */
export async function findStoredStatement(
  db: Db,
  { pariwarId, statementEventId }: { readonly pariwarId: PariwarId; readonly statementEventId: string },
): Promise<StoredStatement | null> {
  const [row] = await db
    .select({
      statementEventId: eventsLog.eventId,
      uploadedAt: eventsLog.occurredAt,
      bankCode: sql<string | null>`${eventsLog.payload} ->> 'bankCode'`,
      objectKey: sql<string | null>`${eventsLog.payload} ->> 'objectKey'`,
      poolId: pools.poolId,
      cycleId: pools.cycleId,
      claimCaseId: pools.claimCaseId,
      poolCanonicalIdentifier: pools.poolCanonicalIdentifier,
      poolState: pools.currentState,
      fixedAmount: pools.fixedAmount,
    })
    .from(eventsLog)
    .innerJoin(pools, and(eq(pools.poolId, sql`${eventsLog.streamId}`), eq(pools.pariwarId, pariwarId)))
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventId, statementEventId.toLowerCase()),
        eq(eventsLog.eventType, RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE),
      ),
    );
  if (!row || row.bankCode === null || row.objectKey === null) return null;
  const alert = await getCycleAlert(db, { pariwarId, cycleId: row.cycleId });
  if (alert === null) return null; // a statement needs an open drive, and an open drive has its alert
  return { ...row, bankCode: row.bankCode, objectKey: row.objectKey, alertId: alert.alertId };
}

/** The latest version of each of these files' lists, ⛔ without its lines: for the Bank statements page. */
export type StatementListSummary = Omit<StatementTranscriptionRow, 'lines' | 'doubts' | 'contentDigest' | 'pariwarId' | 'poolId'>;

export async function listLatestStatementLists(
  db: Db,
  { pariwarId, statementEventIds }: { readonly pariwarId: PariwarId; readonly statementEventIds: readonly string[] },
): Promise<ReadonlyMap<string, StatementListSummary>> {
  if (statementEventIds.length === 0) return new Map();
  const t = statementTranscriptions;
  const rows = await db
    .selectDistinctOn([t.statementEventId], {
      transcriptionId: t.transcriptionId,
      statementEventId: t.statementEventId,
      versionNo: t.versionNo,
      lineCount: t.lineCount,
      coversFrom: t.coversFrom,
      coversTo: t.coversTo,
      coversEntered: t.coversEntered,
      daysPrinted: t.daysPrinted,
      waitsFor: t.waitsFor,
      sentByActorId: t.sentByActorId,
      sentByName: t.sentByName,
      sentAt: t.sentAt,
      state: t.state,
      checkedBy: t.checkedBy,
      checkedByActorId: t.checkedByActorId,
      checkedByName: t.checkedByName,
      checkedAt: t.checkedAt,
      sendBackReason: t.sendBackReason,
    })
    .from(t)
    .where(and(eq(t.pariwarId, pariwarId), inArray(t.statementEventId, [...statementEventIds])))
    .orderBy(t.statementEventId, desc(t.versionNo));
  return new Map(rows.map((r) => [r.statementEventId, r]));
}

/** The LATEST version of a file's list, with its lines; `null` when none was sent. */
export async function getLatestStatementList(
  db: Db,
  { pariwarId, statementEventId }: { readonly pariwarId: PariwarId; readonly statementEventId: string },
): Promise<StatementTranscriptionRow | null> {
  const t = statementTranscriptions;
  const [row] = await db
    .select()
    .from(t)
    .where(and(eq(t.pariwarId, pariwarId), eq(t.statementEventId, statementEventId.toLowerCase())))
    .orderBy(desc(t.versionNo))
    .limit(1);
  return row ?? null;
}

/** Did this person send ANY version of the file's list? They are never its second person (DL2). */
export async function hasSentStatementList(
  db: Db,
  { pariwarId, statementEventId, actorId }: { readonly pariwarId: PariwarId; readonly statementEventId: string; readonly actorId: string },
): Promise<boolean> {
  const t = statementTranscriptions;
  const [row] = await db
    .select({ id: t.transcriptionId })
    .from(t)
    .where(and(eq(t.pariwarId, pariwarId), eq(t.statementEventId, statementEventId.toLowerCase()), eq(t.sentByActorId, actorId)))
    .limit(1);
  return row !== undefined;
}

/** The payment numbers that members of this drive's CYCLE entered, whichever of its drives they paid to. */
export async function listEnteredPaymentNumbers(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly alertId: AlertId },
): Promise<ReadonlySet<string>> {
  return new Set((await listAlertAttestations(db, input)).map((a) => a.utr));
}

/** For the second person only (AC5). */
export interface LineForChecker {
  /** A member of this cycle entered that number. ⛔ Which member, or how many. */
  readonly matchesAMember: boolean;
  /** … and the amount is not the drive's. */
  readonly amountDiffers: boolean;
}

/** PURE. `fixedAmount`: the drive's, in whole rupees. */
export function describeLinesForChecker(lines: readonly TranscribedLine[], entered: ReadonlySet<string>, fixedAmount: number): LineForChecker[] {
  return lines.map((line) => {
    const matchesAMember = line.payment_number !== null && entered.has(line.payment_number);
    return { matchesAMember, amountDiffers: matchesAMember && line.amount_paise !== fixedAmount * 100 };
  });
}

/** When the drive's cycle closed (`alert.closed`, the latest one); `null` while it is open. */
export async function getAlertClosedAt(db: Db, { pariwarId, alertId }: { readonly pariwarId: PariwarId; readonly alertId: AlertId }): Promise<Date | null> {
  const [row] = await db
    .select({ at: eventsLog.occurredAt })
    .from(eventsLog)
    .where(and(eq(eventsLog.pariwarId, pariwarId), eq(eventsLog.streamId, alertId), eq(eventsLog.eventType, 'alert.closed')))
    .orderBy(desc(eventsLog.occurredAt))
    .limit(1);
  return row?.at ?? null;
}

