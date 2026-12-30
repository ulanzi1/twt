// What rested on a statement that has been WITHDRAWN? — Story 7.16 (AC3, AC5, AC6, AC7; `2026-12-30-729`). The reads behind four questions:
//
//   · `listWithdrawnStatements`           — which statements of these drives were withdrawn, when and why;
//   · `findWithdrawnLines`                — which of these statement lines belong to one (a mismatch on such a line no longer counts);
//   · `findConfirmationsWithoutStatement` — which live confirmations have lost the only statement of the drive that showed the payment;
//   · `countConfirmationsLosingStatement` — how many more would, if THIS one were withdrawn too.
//
// ⛔ Nothing here changes a payment. The matcher takes no confirmation back (ADR-0035), and neither does a withdrawal: it goes to a person (DL2).
//
// ⭐ A withdrawn statement's lines stay in the table, and these reads work through them.
//
// ⛔ IMPORTS: `reconciliation/events.ts`, `contribution/read.ts`, the schemas and the ids, and nothing else of these two folders. `contribution/history.ts`
// imports this file, and `matcher-reads.ts` imports `history.ts`: one more edge is a cycle, which typecheck does not see.
//
// Set-based; tenant-scoped (RLS + the explicit `pariwar_id`). ⛔ A member, a payment number or a line in a log.

import { and, eq, inArray, sql } from 'drizzle-orm';

import { CONFIRMED_EVENT_TYPE, CONFIRMED_PAYLOAD_POOL_KEY, REVERSED_CONFIRMED_EVENT_ID_KEY, hasLiveConfirmation } from '../contribution/read.js';
import type { Db } from '../db.js';
import type { AlertId, BankStatementEntryId, PariwarId, PoolId } from '../ids/index.js';
import { bankStatementEntries } from '../schema/bank_statement_entries.js';
import { eventsLog } from '../schema/events_log.js';
import { RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE, RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE } from './events.js';

/** Values per `IN (…)`: well inside Postgres's 65,535 a statement. */
const IN_CHUNK = 5_000;
function* chunks<T>(values: Iterable<T>): Generator<T[]> {
  const all = [...new Set(values)];
  for (let i = 0; i < all.length; i += IN_CHUNK) yield all.slice(i, i + IN_CHUNK);
}

/** One withdrawn statement. */
export interface StatementWithdrawal {
  readonly poolId: string;
  readonly at: Date;
  readonly reasonCode: string;
}
/** Statement event id → its withdrawal. */
export type StatementWithdrawals = ReadonlyMap<string, StatementWithdrawal>;

export async function listWithdrawnStatements(
  db: Db,
  { pariwarId, poolIds }: { readonly pariwarId: PariwarId; readonly poolIds: readonly string[] },
): Promise<StatementWithdrawals> {
  const out = new Map<string, StatementWithdrawal>();
  for (const part of chunks(poolIds)) {
    const rows = await db
      .select({
        poolId: eventsLog.streamId,
        occurredAt: eventsLog.occurredAt,
        statementEventId: sql<string | null>`${eventsLog.payload} ->> 'statementEventId'`,
        withdrawnAt: sql<string | null>`${eventsLog.payload} ->> 'withdrawnAt'`,
        reasonCode: sql<string | null>`${eventsLog.payload} ->> 'reasonCode'`,
      })
      .from(eventsLog)
      .where(
        and(
          eq(eventsLog.pariwarId, pariwarId),
          inArray(eventsLog.streamId, part),
          eq(eventsLog.eventType, RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE),
        ),
      );
    for (const r of rows) {
      if (r.statementEventId === null) continue;
      out.set(r.statementEventId, { poolId: r.poolId, at: r.withdrawnAt === null ? r.occurredAt : new Date(r.withdrawnAt), reasonCode: r.reasonCode ?? '' });
    }
  }
  return out;
}

/**
 * Which of these lines belong to a withdrawn statement (AC6, AC7)? Line → the drive it is in. No query for an empty list.
 *
 * ⛔ Asked in the LINE's own drive, found from the line. A `wrong_pool` line is by definition in another drive than the member's, and a caller that answered
 * from the member's drive would miss exactly that case; nor may a caller answer from the drives it happens to have loaded.
 */
export async function findWithdrawnLines(
  db: Db,
  { pariwarId, lineIds }: { readonly pariwarId: PariwarId; readonly lineIds: Iterable<string | null> },
): Promise<ReadonlyMap<string, string>> {
  const out = new Map<string, string>();
  const lines: { readonly entryId: string; readonly poolId: string; readonly statementEventId: string }[] = [];
  for (const part of chunks([...lineIds].flatMap((id) => id ?? []))) {
    lines.push(
      ...(await db
        .select({ entryId: bankStatementEntries.entryId, poolId: bankStatementEntries.poolId, statementEventId: bankStatementEntries.statementEventId })
        .from(bankStatementEntries)
        .where(and(eq(bankStatementEntries.pariwarId, pariwarId), inArray(bankStatementEntries.entryId, part as BankStatementEntryId[])))),
    );
  }
  if (lines.length === 0) return out;
  const withdrawn = await listWithdrawnStatements(db, { pariwarId, poolIds: lines.map((l) => l.poolId) });
  for (const l of lines) if (withdrawn.has(l.statementEventId)) out.set(l.entryId, l.poolId);
  return out;
}

/** What {@link findConfirmationsWithoutStatement} needs of a confirmation, beside the columns that every reader of payments selects already. */
export const CONFIRMATION_LINE_COLUMNS = {
  confirmedLineId: sql<string | null>`${eventsLog.payload} -> 'matchProvenance' ->> 'bankStatementEntryId'`,
  utrFromMember: sql<string | null>`${eventsLog.payload} -> 'matchProvenance' ->> 'utrFromMember'`,
} as const;

/** An alert-stream event. Any type but a confirmation and a reversal is ignored, so a wider scan can be passed as it is. */
export interface ConfirmationLineEvent {
  readonly eventType: string;
  readonly eventId: string;
  readonly reversedConfirmedEventId: string | null;
  readonly confirmedLineId: string | null;
  /** `'true'`: the number is what the MEMBER typed, for the line shows none that can be used. */
  readonly utrFromMember: string | null;
}

export interface LostStatement {
  /** The LATEST withdrawal of a statement that held the confirmation's line or a copy of it. */
  readonly at: Date;
  /** The bank line shows no payment number that can be searched for: ⛔ nothing has looked for the payment in another statement. */
  readonly unsearchable: boolean;
}

/** A confirmation's event id → what it lost. */
export type ConfirmationsWithoutStatement = ReadonlyMap<string, LostStatement>;

/**
 * Which LIVE confirmations name a line of a withdrawn statement, where no other statement of the SAME drive shows the payment: the same number, the same
 * amount, money in (AC5; DL2, DL3)? A confirmation whose number the member typed has no number of its own to look for, so it always needs a person.
 * ⭐ The ONE answer, for settling, the review list, the case and the count. `withdrawn` empty ⇒ no query at all.
 */
export async function findConfirmationsWithoutStatement(
  db: Db,
  { pariwarId, withdrawn, events }: {
    readonly pariwarId: PariwarId;
    /** Every withdrawn statement of the drives that `events` speaks of. */
    readonly withdrawn: StatementWithdrawals;
    readonly events: Iterable<ConfirmationLineEvent>;
  },
): Promise<ConfirmationsWithoutStatement> {
  const out = new Map<string, LostStatement>();
  if (withdrawn.size === 0) return out;

  const reversed = new Set<string>();
  const confirmations: ConfirmationLineEvent[] = [];
  for (const e of events) {
    if (e.eventType === CONFIRMED_EVENT_TYPE) confirmations.push(e);
    else if (e.eventType === RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE && e.reversedConfirmedEventId !== null) reversed.add(e.reversedConfirmedEventId);
  }
  const live = confirmations.filter((c) => c.confirmedLineId !== null && hasLiveConfirmation([c.eventId], reversed));
  if (live.length === 0) return out;

  const lines = bankStatementEntries;
  const columns = { entryId: lines.entryId, poolId: lines.poolId, statementEventId: lines.statementEventId, utr: lines.transactionIdUtr, amount: lines.amount };
  // The lines of the withdrawn statements that a confirmation names. Read first, then filtered by the set: ⛔ a correlated subquery (Epic 6).
  const lost = new Map<string, { readonly poolId: string; readonly statementEventId: string; readonly utr: string | null; readonly amount: number }>();
  for (const part of chunks(live.map((c) => c.confirmedLineId!))) {
    const rows = await db.select(columns).from(lines).where(and(eq(lines.pariwarId, pariwarId), inArray(lines.entryId, part as BankStatementEntryId[])));
    for (const r of rows) if (withdrawn.has(r.statementEventId)) lost.set(r.entryId, r);
  }
  if (lost.size === 0) return out;

  // Every line of those drives that shows one of their numbers as money in: in a statement that counts it backs the payment; in a withdrawn one it is a copy.
  const depositKey = (l: { readonly poolId: string; readonly utr: string | null; readonly amount: number }): string => `${l.poolId}|${l.utr ?? ''}|${String(l.amount)}`;
  const backed = new Set<string>();
  const lastWithdrawal = new Map<string, Date>();
  const poolIds = [...new Set([...lost.values()].map((l) => l.poolId))] as PoolId[];
  for (const part of chunks([...lost.values()].flatMap((l) => l.utr || []))) {
    const rows = await db
      .select(columns)
      .from(lines)
      .where(and(eq(lines.pariwarId, pariwarId), inArray(lines.transactionIdUtr, part), inArray(lines.poolId, poolIds), eq(lines.entryType, 'credit')));
    for (const r of rows) {
      const key = depositKey(r);
      const withdrawal = withdrawn.get(r.statementEventId);
      if (withdrawal === undefined) backed.add(key);
      else if ((lastWithdrawal.get(key)?.getTime() ?? 0) < withdrawal.at.getTime()) lastWithdrawal.set(key, withdrawal.at);
    }
  }
  for (const c of live) {
    const line = lost.get(c.confirmedLineId!);
    if (line === undefined) continue;
    const own = withdrawn.get(line.statementEventId)!.at;
    if (c.utrFromMember === 'true' || !line.utr) out.set(c.eventId, { at: own, unsearchable: true });
    else if (!backed.has(depositKey(line))) out.set(c.eventId, { at: lastWithdrawal.get(depositKey(line)) ?? own, unsearchable: false });
  }
  return out;
}

/**
 * How many live confirmations would be left with no statement of the drive behind them if THIS one were withdrawn too (AC3, DL10)? The set of
 * {@link findConfirmationsWithoutStatement} with it, less the set as it is: a payment confirmed on an earlier, already withdrawn statement counts when only
 * a copy in this one still backs it.
 */
export async function countConfirmationsLosingStatement(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly alertId: AlertId; readonly poolId: PoolId; readonly statementEventId: string; readonly now: Date },
): Promise<number> {
  const { pariwarId, poolId } = input;
  const withdrawn = await listWithdrawnStatements(db, { pariwarId, poolIds: [poolId] });
  if (withdrawn.has(input.statementEventId)) return 0;
  const events = await db
    .select({
      eventType: eventsLog.eventType,
      eventId: eventsLog.eventId,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
      ...CONFIRMATION_LINE_COLUMNS,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, input.alertId),
        inArray(eventsLog.eventType, [CONFIRMED_EVENT_TYPE, RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE]),
        sql`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY} = ${poolId}`,
      ),
    );
  const asIs = await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn, events });
  const withThis = new Map(withdrawn).set(input.statementEventId, { poolId, at: input.now, reasonCode: '' });
  return (await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn: withThis, events })).size - asIs.size;
}
