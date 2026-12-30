// The Bank statements page's list — Story 7.14 (AC1; DL1). Every drive that takes statements, what is missing on it, and what became of
// each of its files. Read by the helpline (who adds a statement) and by a reviewer (who sets one aside, or withdraws one).
//
// ⛔ Never `spawned` (it would disclose an approval early, `-196`), ⛔ never `settled` (finished). ⛔ Never returned: an account number, an
// IFSC, a holder's name, a stored file's key, a payment number or a statement line.
//
// Set-based: a fixed number of queries whatever the number of drives or files. A Pariwar has a handful of drives open or being checked at a
// time, so all are read, ordered in memory, and only then cut to the page: what is missing on a drive decides its place.
//
// Transport-free and decryption-free: the late member's name leaves here as ciphertext, and people as actor ids.

import { and, eq, inArray, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { AlertId, ClaimId, PariwarId, PoolId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { alerts } from '../schema/alerts.js';
import { claims } from '../schema/claims.js';
import { eventsLog } from '../schema/events_log.js';
import { memberKycProfiles } from '../schema/member_kyc_profiles.js';
import { pools } from '../schema/pools.js';
import type { TranscriptionSendBackReason, TranscriptionWait } from '../schema/statement_transcriptions.js';
import {
  RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
  RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
} from './events.js';
import { listFamilyBanks, type FamilyBank } from './family-banks-read.js';
import { STATEMENT_POOL_STATES } from './read.js';
import {
  STATEMENT_EVENT_COLUMNS,
  STATEMENT_EVENT_TYPES,
  foldStatementFacts,
  isTranscriptionRequestOpen,
  listStatementsWithSavedRows,
  missingStatementOf,
  statementStatus,
  statementsWithFailedDays,
  type MissingStatement,
  type StatementStatus,
} from './settlement-read.js';
import { listLatestStatementLists } from './statement-transcription-read.js';

const HOUR_MS = 3_600_000;
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;
/** ⚠ MUST equal the `.limit(1000)` literal below (the domain-accessor-invariants gate wants a literal there). */
const DRIVE_SCAN_CAP = 1000;

export interface DriveStatement {
  /** The `reconciliation.statement-uploaded` event id. */
  readonly statementEventId: string;
  readonly uploadedAt: Date;
  readonly uploadedByRole: 'nominee' | 'staff';
  readonly bankCode: string;
  /** Rows the upload itself read; for a file read from a list, that list's deposits; 0 for a file waiting for a person. */
  readonly rowsRead: number;
  readonly status: StatementStatus;
  /** On a `failed` or `waiting` statement only: when the matcher first and last failed on it. */
  readonly failures: { readonly firstAt: Date; readonly lastAt: Date } | null;
  /** On a `set_aside` statement only. */
  readonly setAside: { readonly reasonCode: string; readonly at: Date; readonly actorId: string | null } | null;
  /** Story 7.17 (AC1) — on a `needs_transcription` statement only. */
  readonly handReading: HandReading | null;
  /** Story 7.17 — a list was accepted for it: the days it covers. */
  readonly fromList: { readonly coversFrom: string; readonly coversTo: string } | null;
  /** Story 7.17 (AC9) — on a `closed_by_staff` statement only. */
  readonly closedByStaff: { readonly reasonCode: string; readonly at: Date; readonly actorId: string | null } | null;
  /** Story 7.16 — on a `withdrawn` statement only. */
  readonly withdrawn: { readonly reasonCode: string; readonly at: Date; readonly actorId: string | null } | null;
}

/** Where a file that waits for a person stands (Story 7.17). ⛔ A line, a payment number or an actor id. */
export interface HandReading {
  readonly state: 'to_add' | 'to_check' | 'sent_back';
  /** When the family was told it would be read by: the upload and the request's own hours. `null` when there is no request. */
  readonly dueAt: Date | null;
  /** A later statement has answered the request: nothing is due any more. */
  readonly answered: boolean;
  /** The latest version, once one was sent. */
  readonly sent: { readonly at: Date; readonly byName: string; readonly lineCount: number; readonly waitsFor: TranscriptionWait | null } | null;
  readonly sendBackReason: TranscriptionSendBackReason | null;
}

export interface StatementDrive {
  readonly poolId: PoolId;
  /** ⛔ On the wire. For the drive's days (`resolveAlertLiveWindow`). */
  readonly alertId: AlertId | null;
  readonly claimCaseId: ClaimId;
  readonly poolCanonicalIdentifier: string;
  readonly deceasedNameCiphertext: string | null;
  readonly state: (typeof STATEMENT_POOL_STATES)[number];
  /** When the close was recorded: the instant "a statement from after the close" is measured from. `null` while the drive is open. */
  readonly closedAt: Date | null;
  readonly familyBanks: readonly FamilyBank[];
  readonly missing: MissingStatement | null;
  /** Newest first. */
  readonly statements: readonly DriveStatement[];
}

/**
 * Every open or closed drive of the Pariwar. Closed drives that need something come first, the oldest close first; then the other closed
 * ones; then the open ones. Tenant-scoped (RLS + the explicit `pariwar_id`).
 */
export async function listStatementDrives(
  db: Db,
  { pariwarId, limit }: { readonly pariwarId: PariwarId; readonly limit?: number },
): Promise<{ readonly drives: readonly StatementDrive[]; readonly truncated: boolean }> {
  const poolRows = await db
    .select({
      poolId: pools.poolId,
      cycleId: pools.cycleId,
      claimCaseId: pools.claimCaseId,
      poolCanonicalIdentifier: pools.poolCanonicalIdentifier,
      state: pools.currentState,
      createdAt: pools.createdAt,
      alertId: alerts.alertId,
      deceasedNameCiphertext: memberKycProfiles.nameCiphertext,
    })
    .from(pools)
    .leftJoin(alerts, and(eq(alerts.pariwarId, pools.pariwarId), eq(alerts.cycleId, pools.cycleId)))
    .leftJoin(claims, and(eq(claims.pariwarId, pools.pariwarId), eq(claims.claimCaseId, pools.claimCaseId)))
    .leftJoin(memberKycProfiles, eq(memberKycProfiles.memberId, claims.deceasedMemberId))
    .where(and(eq(pools.pariwarId, pariwarId), inArray(pools.currentState, [...STATEMENT_POOL_STATES])))
    .limit(1000);
  if (poolRows.length === 0) return { drives: [], truncated: false };
  const poolIds = poolRows.map((p) => p.poolId);
  const alertIds = [...new Set(poolRows.flatMap((p) => p.alertId ?? []))];

  const closedAtByAlert = new Map<string, Date>();
  if (alertIds.length > 0) {
    const closes = await db
      .select({ alertId: eventsLog.streamId, at: eventsLog.occurredAt })
      .from(eventsLog)
      .where(and(eq(eventsLog.pariwarId, pariwarId), inArray(eventsLog.streamId, alertIds), eq(eventsLog.eventType, 'alert.closed')));
    for (const { alertId, at } of closes) {
      const held = closedAtByAlert.get(alertId);
      if (held === undefined || at > held) closedAtByAlert.set(alertId, at); // the review list's own choice
    }
  }

  const events = await db
    .select({
      ...STATEMENT_EVENT_COLUMNS,
      actorId: eventsLog.actorId,
      bankCode: sql<string | null>`${eventsLog.payload} ->> 'bankCode'`,
      uploadedByRole: sql<string | null>`${eventsLog.payload} ->> 'uploadedByRole'`,
      rowsParsed: sql<number | null>`(${eventsLog.payload} ->> 'rowsParsed')::int`,
      setAsideAt: sql<string | null>`${eventsLog.payload} ->> 'setAsideAt'`,
      slaHours: sql<number | null>`(${eventsLog.payload} ->> 'slaHours')::int`,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, poolIds),
        inArray(eventsLog.eventType, [...STATEMENT_EVENT_TYPES, RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE]),
      ),
    );
  const facts = foldStatementFacts(events);
  const savedRows = await listStatementsWithSavedRows(db, { pariwarId, poolIds, statementEventIds: statementsWithFailedDays(facts) });
  const banks = await listFamilyBanks(db, { pariwarId, claimCaseIds: poolRows.map((p) => p.claimCaseId) });

  const uploadOf = new Map(events.filter((e) => e.eventType === RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE).map((e) => [e.eventId, e]));
  const about = (type: string) => new Map(events.flatMap((e) => (e.eventType === type && e.statementEventId ? [[e.statementEventId, e] as const] : [])));
  const setAsideOf = about(RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE);
  const closedOf = about(RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE);
  const withdrawnOf = about(RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE);
  // Each upload has a stored file of its own, and its request names it.
  const requestOf = new Map(
    events.flatMap((e) => (e.eventType === RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE && e.objectKey ? [[`${e.streamId}|${e.objectKey}`, e] as const] : [])),
  );
  const waitingForStaff = facts.uploads.filter((u) => statementStatus(u, facts, savedRows) === 'needs_transcription');
  const lists = await listLatestStatementLists(db, { pariwarId, statementEventIds: waitingForStaff.map((u) => u.statementEventId) });
  const handReadingOf = (u: (typeof facts.uploads)[number]): HandReading => {
    const request = requestOf.get(`${u.poolId}|${u.objectKey}`);
    const list = lists.get(u.statementEventId);
    return {
      state: list?.state === 'submitted' ? 'to_check' : list?.state === 'sent_back' ? 'sent_back' : 'to_add',
      dueAt: request?.slaHours ? new Date(u.uploadedAt.getTime() + request.slaHours * HOUR_MS) : null,
      answered: request !== undefined && !isTranscriptionRequestOpen({ poolId: u.poolId, version: request.eventVersion, objectKey: u.objectKey }, facts),
      sent: list ? { at: list.sentAt, byName: list.sentByName, lineCount: list.lineCount, waitsFor: list.waitsFor } : null,
      sendBackReason: list?.sendBackReason ?? null,
    };
  };
  const statementsOf = new Map<string, DriveStatement[]>();
  for (const u of facts.uploads) {
    const raw = uploadOf.get(u.statementEventId)!;
    const status = statementStatus(u, facts, savedRows);
    const failedAt = facts.failures.get(u.statementEventId) ?? [];
    const aside = setAsideOf.get(u.statementEventId);
    const closed = closedOf.get(u.statementEventId);
    const withdrawal = facts.withdrawals.get(u.statementEventId);
    const fromList = facts.transcribed.get(u.statementEventId);
    const list = statementsOf.get(u.poolId) ?? [];
    list.unshift({
      statementEventId: u.statementEventId,
      uploadedAt: u.uploadedAt,
      uploadedByRole: raw.uploadedByRole === 'staff' ? 'staff' : 'nominee',
      bankCode: raw.bankCode ?? '',
      rowsRead: fromList?.lineCount ?? raw.rowsParsed ?? 0,
      status,
      failures:
        (status === 'failed' || status === 'waiting') && failedAt.length > 0
          ? { firstAt: failedAt[0]!, lastAt: failedAt[failedAt.length - 1]! }
          : null,
      setAside:
        status === 'set_aside' && aside
          ? { reasonCode: aside.reasonCode ?? '', at: aside.setAsideAt ? new Date(aside.setAsideAt) : aside.occurredAt, actorId: aside.actorId }
          : null,
      handReading: status === 'needs_transcription' ? handReadingOf(u) : null,
      fromList: fromList ? { coversFrom: fromList.coversFrom, coversTo: fromList.coversTo } : null,
      closedByStaff: status === 'closed_by_staff' && closed ? { reasonCode: closed.reasonCode ?? '', at: closed.occurredAt, actorId: closed.actorId } : null,
      withdrawn: withdrawal ? { reasonCode: withdrawal.reasonCode, at: withdrawal.at, actorId: withdrawnOf.get(u.statementEventId)?.actorId ?? null } : null,
    });
    statementsOf.set(u.poolId, list);
  }

  const drives = poolRows.map((p) => {
    const closedAt = p.state === 'closed' && p.alertId !== null ? (closedAtByAlert.get(p.alertId) ?? null) : null;
    return {
      createdAt: p.createdAt,
      drive: {
        poolId: p.poolId,
        alertId: p.alertId,
        claimCaseId: p.claimCaseId,
        poolCanonicalIdentifier: p.poolCanonicalIdentifier,
        deceasedNameCiphertext: p.deceasedNameCiphertext,
        state: p.state as StatementDrive['state'],
        closedAt,
        familyBanks: banks.get(p.claimCaseId) ?? [],
        missing: missingStatementOf({ poolId: p.poolId, facts, savedRows, closedAt }),
        statements: statementsOf.get(p.poolId) ?? [],
      } satisfies StatementDrive,
    };
  });
  const rank = (d: StatementDrive): number => (d.state === 'closed' ? 0 : 2) + (d.missing === null ? 1 : 0);
  drives.sort((a, b) => {
    if (rank(a.drive) !== rank(b.drive)) return rank(a.drive) - rank(b.drive);
    const [ta, tb] = [a.drive.closedAt ?? a.createdAt, b.drive.closedAt ?? b.createdAt].map((d) => d.getTime()) as [number, number];
    return ta - tb || (a.drive.poolId < b.drive.poolId ? -1 : 1);
  });
  const effective = clampLimit(limit, { default: DEFAULT_LIMIT, cap: MAX_LIMIT });
  return {
    drives: drives.slice(0, effective).map((d) => d.drive),
    truncated: drives.length > effective || poolRows.length === DRIVE_SCAN_CAP,
  };
}
