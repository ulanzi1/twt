// When is a drive CHECKED? — Story 7.12 (AC5; DL4). The read behind `pool.settled`, and the ONE answer to "is this payment resolved?"
// shared by the settle read, the review queue and the case detail.
//
// `settled` is shown to the public as "Verified — every contribution has been checked against bank records" (`2026-09-04-193`). That
// is an absolute claim, so a pool is ready only when ALL of these hold:
//   (a) the pool and its alert are `closed`                                   — the caller (`alert/settle.ts`) checks this;
//   (b) the calendar-aware checking period has passed;
//   (c) at least one statement uploaded AT OR AFTER the close has been READ by the matcher (with rows), and ⛔ readable statement of the
//       pool, whenever uploaded, is still unread (`-652`, second dated line) — except one a person has SET ASIDE after it kept failing
//       (its third dated line, Story 7.14), which holds nothing and ⛔ counts as the late statement either. A statement read from a LIST
//       that staff added counts only when it reaches the drive's last day (Story 7.17, DL7; `2026-12-27-691`). ⛔ Nor one a reviewer has
//       WITHDRAWN (Story 7.16): it holds nothing and counts for nothing;
//   (d) every member who entered a UTR for the pool has a live confirmation or a standing rejection — and a confirmation whose only statement was
//       withdrawn is ⛔ resolved until a person has looked at it (Story 7.16, `2026-12-30-729` DL2).
//
// ⛔ NEVER computed from the review queue: its `takeover` and `manual_transcription` rows do not mean "a payment is unresolved", so
// "the queue is empty" is ⛔ the test. ⛔ NOR from `listPendingMatchMembersForPool`: that one answers "should we remind?" — it stops at
// 500 rows and counts a mismatch as resolved, so it would call a large drive ready.
//
// Set-based per cycle: a pool can hold thousands of members, so there is ⛔ no query per member. Transport-free, no member identity.

import { and, asc, eq, inArray, sql } from 'drizzle-orm';

import {
  CONFIRMED_EVENT_TYPE,
  CONFIRMED_PAYLOAD_MEMBER_KEY,
  CONFIRMED_PAYLOAD_POOL_KEY,
  REVERSED_CONFIRMED_EVENT_ID_KEY,
  hasLiveConfirmation,
} from '../contribution/read.js';
import { CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE } from '../contribution/write.js';
import { istDateOf } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { AlertId, PariwarId, PoolId } from '../ids/index.js';
import { bankStatementEntries } from '../schema/bank_statement_entries.js';
import { eventsLog } from '../schema/events_log.js';
import {
  RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
  RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
  RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
} from './events.js';
import {
  CONFIRMATION_LINE_COLUMNS,
  findConfirmationsWithoutStatement,
  type ConfirmationsWithoutStatement,
  type StatementWithdrawal,
} from './withdrawn-lines-read.js';

// ── Is this payment resolved? ─────────────────────────────────────────────────

/** One alert-stream event that bears on a member's payment. Any other event type is ignored, so a wider scan can be passed as it is. */
export interface PaymentEvent {
  readonly eventType: string;
  readonly eventId: string;
  /** The alert stream's own order. ⛔ `occurredAt`, which can tie. */
  readonly eventVersion: number;
  readonly occurredAt: Date;
  readonly poolId: string | null;
  readonly memberId: string | null;
  readonly reversedConfirmedEventId: string | null;
}

/**
 * Where one member's payment to one pool stands.
 *   · `confirmed` — it has a live confirmation (the shared {@link hasLiveConfirmation} rule). RESOLVED.
 *   · `rejected`  — no live confirmation, and a trustee's rejection that is NEWER than the last reversal. RESOLVED.
 *   · `reversed`  — a trustee walked its confirmation back and nothing has been decided since. ⛔ Resolved: the member reads "is being
 *                   re-checked by our team". A rejection from BEFORE the reversal does ⛔ count — it was about an earlier question.
 *   · `statement_withdrawn` — it has a live confirmation, but every one rests on a statement that has been withdrawn, and no other statement of the drive
 *                   shows the payment (Story 7.16, AC5). ⛔ Resolved: a person decides. ⭐ Until then nothing changes for the member, who reads "confirmed".
 *   · `open`      — none of these.
 */
export type PaymentResolution = 'confirmed' | 'rejected' | 'reversed' | 'statement_withdrawn' | 'open';

export interface PaymentState {
  readonly poolId: string;
  readonly memberId: string;
  readonly resolution: PaymentResolution;
  /** The first live confirmation's event id — what a trustee's reversal names. `null` unless `confirmed` or `statement_withdrawn`. */
  readonly liveConfirmedEventId: string | null;
  /** On `statement_withdrawn` only: the latest withdrawal of a statement that showed the payment. */
  readonly statementWithdrawnAt: Date | null;
  /** On `statement_withdrawn` only: a line it rests on shows no number to search for, so no other statement was looked at. */
  readonly paymentUnsearchable: boolean;
  /** When the confirmation was last walked back; `null` if it never was. */
  readonly lastReversedAt: Date | null;
}

export function paymentKey(poolId: string, memberId: string): string {
  return `${poolId}:${memberId}`;
}

export function isPaymentResolved(state: Pick<PaymentState, 'resolution'> | undefined): boolean {
  return state?.resolution === 'confirmed' || state?.resolution === 'rejected';
}

/**
 * Fold alert-stream events into one {@link PaymentState} per `(pool, member)` that has a confirmation or a rejection. A payment with
 * neither is absent, which reads as `open`. PURE; the order of `events` does not matter.
 *
 * `withoutStatement`: the confirmations whose statement was withdrawn, from {@link findConfirmationsWithoutStatement}. REQUIRED, so that a reader which
 * forgets it does not compile: settling, the list and the case must agree (Story 7.16).
 */
export function foldPaymentStates(events: Iterable<PaymentEvent>, withoutStatement: ConfirmationsWithoutStatement): ReadonlyMap<string, PaymentState> {
  const confirmations = new Map<string, string[]>();
  const ownerOfConfirmation = new Map<string, string>();
  const lastRejection = new Map<string, number>();
  const reversals: { confirmedEventId: string; version: number; at: Date }[] = [];
  const parts = new Map<string, { poolId: string; memberId: string }>();

  for (const e of events) {
    if (e.eventType === RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE) {
      if (e.reversedConfirmedEventId) {
        reversals.push({ confirmedEventId: e.reversedConfirmedEventId, version: e.eventVersion, at: e.occurredAt });
      }
      continue;
    }
    if (e.eventType !== CONFIRMED_EVENT_TYPE && e.eventType !== RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE) continue;
    if (!e.poolId || !e.memberId) continue;
    const key = paymentKey(e.poolId, e.memberId);
    parts.set(key, { poolId: e.poolId, memberId: e.memberId });
    if (e.eventType === CONFIRMED_EVENT_TYPE) {
      const held = confirmations.get(key);
      if (held) held.push(e.eventId);
      else confirmations.set(key, [e.eventId]);
      ownerOfConfirmation.set(e.eventId, key);
    } else {
      lastRejection.set(key, Math.max(lastRejection.get(key) ?? 0, e.eventVersion));
    }
  }

  const reversedIds = new Set<string>();
  const lastReversal = new Map<string, { version: number; at: Date }>();
  for (const r of reversals) {
    reversedIds.add(r.confirmedEventId);
    const key = ownerOfConfirmation.get(r.confirmedEventId); // a reversal walks back exactly the confirmation it names
    if (key === undefined) continue;
    const prev = lastReversal.get(key);
    if (prev === undefined || r.version > prev.version) lastReversal.set(key, { version: r.version, at: r.at });
  }

  const out = new Map<string, PaymentState>();
  for (const [key, { poolId, memberId }] of parts) {
    const reversal = lastReversal.get(key);
    const rejection = lastRejection.get(key);
    const live = (confirmations.get(key) ?? []).filter((id) => !reversedIds.has(id));
    const lost = live.length > 0 && live.every((id) => withoutStatement.has(id)); // one that still has a statement is enough
    const resolution: PaymentResolution = hasLiveConfirmation(live, reversedIds)
      ? lost
        ? 'statement_withdrawn'
        : 'confirmed'
      : rejection !== undefined && rejection > (reversal?.version ?? 0)
        ? 'rejected'
        : reversal !== undefined
          ? 'reversed'
          : 'open';
    out.set(key, {
      poolId,
      memberId,
      resolution,
      liveConfirmedEventId: live[0] ?? null,
      statementWithdrawnAt: lost ? live.map((id) => withoutStatement.get(id)!.at).reduce((a, b) => (b > a ? b : a)) : null,
      paymentUnsearchable: lost && live.some((id) => withoutStatement.get(id)!.unsearchable),
      lastReversedAt: reversal?.at ?? null,
    });
  }
  return out;
}

// ── Has a statement uploaded after the close been read? ───────────────────────────

/** One uploaded statement, whoever uploaded it. */
export interface UploadedStatement {
  readonly statementEventId: string;
  readonly poolId: string;
  readonly uploadedAt: Date;
  /** The matcher can read it: the upload said the file parsed, or a list for it was accepted (Story 7.17). A file waiting for a person is ⛔ readable. */
  readonly readable: boolean;
}

/** What has happened to the uploaded statements since: read (with rows, or `empty`), set aside by a person, or withdrawn by one. */
export interface ReadStatements {
  readonly withRows: ReadonlySet<string>;
  readonly empty: ReadonlySet<string>;
  /** Story 7.14 (AC5) — set aside by a person. REQUIRED, so that a reader which forgets it does not compile. */
  readonly setAside: ReadonlySet<string>;
  /**
   * Story 7.17 (AC8, DL7) — read from a list, and it stops before the drive's last day: never the statement from after the close, and that is ALL. Its
   * lines match, it answers its request, and it holds the drive until it is read. REQUIRED, for the same reason.
   */
  readonly stopsBeforeClose: ReadonlySet<string>;
  /** Story 7.16 (AC4) — withdrawn by a person: it holds nothing and counts for nothing, read or not. REQUIRED, for the same reason. */
  readonly withdrawn: ReadonlySet<string>;
}

/** The matcher can read it, and it has ⛔ been dealt with: not read, not `empty`, not set aside, not withdrawn. The ONE meaning of "unread". */
function isUnread(u: Pick<UploadedStatement, 'statementEventId' | 'readable'>, read: ReadStatements): boolean {
  const id = u.statementEventId;
  return u.readable && !read.withRows.has(id) && !read.empty.has(id) && !read.setAside.has(id) && !read.withdrawn.has(id);
}

/** Read, with rows, and ⛔ set aside and ⛔ withdrawn — such a file never counts, even if a read event for it exists. */
function countsAsRead(statementEventId: string, read: ReadStatements): boolean {
  return read.withRows.has(statementEventId) && !read.setAside.has(statementEventId) && !read.withdrawn.has(statementEventId);
}

/**
 * The pools holding a statement the matcher can read and has ⛔ yet — whenever it was uploaded. Deposits in it are unchecked, so the
 * drive neither settles nor offers a member for rejection (`-652`, second dated line). A statement SET ASIDE by a person holds nothing
 * (its third dated line, Story 7.14). PURE.
 */
export function poolsWithUnreadStatement(uploads: Iterable<UploadedStatement>, read: ReadStatements): ReadonlySet<string> {
  const out = new Set<string>();
  for (const u of uploads) if (isUnread(u, read)) out.add(u.poolId);
  return out;
}

/**
 * The pools for which DL4 (c) holds: a statement uploaded AT OR AFTER the close — by the family or by staff — that the matcher has
 * read. ⛔ An earlier statement says nothing about the payments that came after it, however completely it was read. ⛔ One set aside. ⛔ One read from a
 * list that stops before the last day to pay: it says nothing about the payments after ITS last day (Story 7.17). PURE.
 */
export function poolsWithLateStatementRead(
  uploads: Iterable<UploadedStatement>,
  read: ReadStatements,
  closedAt: Date,
): ReadonlySet<string> {
  const out = new Set<string>();
  for (const u of uploads) {
    const late = u.uploadedAt.getTime() >= closedAt.getTime(); // when the FILE arrived, ⛔ when its list did
    if (late && countsAsRead(u.statementEventId, read) && !read.stopsBeforeClose.has(u.statementEventId)) out.add(u.poolId);
  }
  return out;
}

// ── One statement's story (Story 7.14) ─────────────────────────────────────────────

/** The pool-stream event types that say what happened to a statement. Every reader scans exactly these. */
export const STATEMENT_EVENT_TYPES = [
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
  RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
] as const;

/** One pool-stream event about a statement. Any other event type is ignored, so a wider scan can be passed as it is. */
export interface StatementEvent {
  readonly eventType: string;
  readonly eventId: string;
  readonly eventVersion: number;
  readonly streamId: string;
  readonly occurredAt: Date;
  /** `payload.statementEventId` — on every type but the upload itself. */
  readonly statementEventId: string | null;
  /** `payload.parsed`, on an upload: `'true'` / `'false'`. */
  readonly parsed: string | null;
  /** `payload.empty`, on a read: `'true'` or absent. */
  readonly empty: string | null;
  /** `payload.failedAt`, on a failure. */
  readonly failedAt: string | null;
  /** `payload.objectKey`, on an upload and on a request: it says which request is about which upload. ⛔ Never returned by a reader. */
  readonly objectKey?: string | null;
  /** On an accepted list (Story 7.17): the days it covers, `'true'` when it reaches the drive's last day, and how many deposits it holds. */
  readonly coversFrom?: string | null;
  readonly coversTo?: string | null;
  readonly coversClose?: string | null;
  readonly coversDrive?: string | null;
  readonly lineCount?: string | null;
  /** On a set-aside, a closed request or a withdrawal. */
  readonly reasonCode?: string | null;
  /** On a request closed because the file was read in ANOTHER statement: which one (Story 7.17; read since Story 7.16, F11). */
  readonly readStatementEventId?: string | null;
  /** On a withdrawal (Story 7.16). */
  readonly withdrawnAt?: string | null;
}

/** The columns of a {@link StatementEvent}, for any reader of the pool stream. */
export const STATEMENT_EVENT_COLUMNS = {
  eventType: eventsLog.eventType,
  eventId: eventsLog.eventId,
  eventVersion: eventsLog.eventVersion,
  streamId: eventsLog.streamId,
  occurredAt: eventsLog.occurredAt,
  statementEventId: sql<string | null>`${eventsLog.payload} ->> 'statementEventId'`,
  parsed: sql<string | null>`${eventsLog.payload} ->> 'parsed'`,
  empty: sql<string | null>`${eventsLog.payload} ->> 'empty'`,
  failedAt: sql<string | null>`${eventsLog.payload} ->> 'failedAt'`,
  objectKey: sql<string | null>`${eventsLog.payload} ->> 'objectKey'`,
  coversFrom: sql<string | null>`${eventsLog.payload} ->> 'coversFrom'`,
  coversTo: sql<string | null>`${eventsLog.payload} ->> 'coversTo'`,
  coversClose: sql<string | null>`${eventsLog.payload} ->> 'coversClose'`,
  coversDrive: sql<string | null>`${eventsLog.payload} ->> 'coversDrive'`,
  lineCount: sql<string | null>`${eventsLog.payload} ->> 'lineCount'`,
  reasonCode: sql<string | null>`${eventsLog.payload} ->> 'reasonCode'`,
  readStatementEventId: sql<string | null>`${eventsLog.payload} ->> 'readStatementEventId'`,
  withdrawnAt: sql<string | null>`${eventsLog.payload} ->> 'withdrawnAt'`,
} as const;

export interface FoldedStatement extends UploadedStatement {
  /** Its place on the pool stream — "a LATER statement" is decided by it, ⛔ by a clock that can tie. */
  readonly version: number;
  /** Which stored file it is. ⛔ Never returned by a reader. */
  readonly objectKey: string | null;
}

/** A statement whose list was accepted (Story 7.17). */
export interface TranscribedStatement {
  readonly coversFrom: string;
  readonly coversTo: string;
  readonly lineCount: number;
  /** `false`: its days hold none of the drive's (`2026-12-28-694`). It then stops before the close too, and has its own word. */
  readonly coversDrive: boolean;
}

/** Every statement of the scanned pools, and what became of each. */
export interface StatementFacts {
  readonly uploads: readonly FoldedStatement[];
  readonly read: ReadStatements;
  /** When the matcher failed on it, oldest first, by the matcher's own clock. */
  readonly failures: ReadonlyMap<string, readonly Date[]>;
  /** Story 7.17 — a list was accepted for it: its lines are saved, whether or not the matcher has finished with it. */
  readonly transcribed: ReadonlyMap<string, TranscribedStatement>;
  /** Story 7.17 (DL9) — a reviewer closed its request without a list: statement → the reason code. */
  readonly closedByStaff: ReadonlyMap<string, string>;
  /** Of those, the ones closed because the file was read in another statement: statement → that other one. */
  readonly readInAnother: ReadonlyMap<string, string>;
  /** Story 7.16 — the statements a reviewer withdrew. */
  readonly withdrawals: ReadonlyMap<string, StatementWithdrawal>;
}

/** Fold pool-stream events into {@link StatementFacts}. PURE; the order of `events` does not matter. */
export function foldStatementFacts(events: Iterable<StatementEvent>): StatementFacts {
  const found: FoldedStatement[] = [];
  const read = {
    withRows: new Set<string>(), empty: new Set<string>(), setAside: new Set<string>(), stopsBeforeClose: new Set<string>(), withdrawn: new Set<string>(),
  };
  const failures = new Map<string, Date[]>();
  const transcribed = new Map<string, TranscribedStatement>();
  const closedByStaff = new Map<string, string>();
  const readInAnother = new Map<string, string>();
  const withdrawals = new Map<string, StatementWithdrawal>();
  for (const e of events) {
    if (e.eventType === RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE) {
      found.push({
        statementEventId: e.eventId, poolId: e.streamId, uploadedAt: e.occurredAt, version: e.eventVersion, readable: e.parsed === 'true', objectKey: e.objectKey ?? null,
      });
      continue;
    }
    if (!e.statementEventId) continue;
    if (e.eventType === RECONCILIATION_STATEMENT_READ_EVENT_TYPE) {
      (e.empty === 'true' ? read.empty : read.withRows).add(e.statementEventId);
    } else if (e.eventType === RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE) {
      read.setAside.add(e.statementEventId);
    } else if (e.eventType === RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE && e.failedAt !== null) {
      const at = new Date(e.failedAt);
      const held = failures.get(e.statementEventId);
      if (held) held.push(at);
      else failures.set(e.statementEventId, [at]);
    } else if (e.eventType === RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE) {
      transcribed.set(e.statementEventId, { coversFrom: e.coversFrom ?? '', coversTo: e.coversTo ?? '', lineCount: Number(e.lineCount ?? 0), coversDrive: e.coversDrive !== 'false' });
      if (e.coversClose !== 'true') read.stopsBeforeClose.add(e.statementEventId);
    } else if (e.eventType === RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE) {
      closedByStaff.set(e.statementEventId, e.reasonCode ?? '');
      if (e.readStatementEventId) readInAnother.set(e.statementEventId, e.readStatementEventId);
    } else if (e.eventType === RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE) {
      read.withdrawn.add(e.statementEventId);
      withdrawals.set(e.statementEventId, { poolId: e.streamId, at: e.withdrawnAt ? new Date(e.withdrawnAt) : e.occurredAt, reasonCode: e.reasonCode ?? '' });
    }
  }
  // Once every event is seen, ⛔ as the upload goes by: the order of `events` does not matter.
  const uploads = found.map((u) => (transcribed.has(u.statementEventId) ? { ...u, readable: true } : u));
  uploads.sort((a, b) => (a.poolId < b.poolId ? -1 : a.poolId > b.poolId ? 1 : a.version - b.version));
  for (const at of failures.values()) at.sort((a, b) => a.getTime() - b.getTime());
  return { uploads, read, failures, transcribed, closedByStaff, readInAnother, withdrawals };
}

/**
 * Has this statement FAILED? Only after failures on TWO different Indian days (`2026-12-26-659`, DL3): one short storage outage must not make
 * good files look broken, and setting one aside cannot be undone. ⭐ The ONE answer, for the list, the review queue and the write. PURE.
 */
export function hasStatementFailed(failedAt: Iterable<Date>): boolean {
  const days = new Set<string>();
  for (const at of failedAt) days.add(istDateOf(at));
  return days.size >= 2;
}

/**
 * `closed_by_staff`: a reviewer closed its request without a list (Story 7.17). It holds nothing and never counts as the late statement. `withdrawn`: a reviewer
 * took it back (Story 7.16). ⚠ FIRST, and for people: what holds a drive and what counts is `isUnread` and `countsAsRead`.
 */
export const STATEMENT_STATUSES = ['withdrawn', 'set_aside', 'read', 'empty', 'closed_by_staff', 'needs_transcription', 'failed', 'waiting'] as const;
export type StatementStatus = (typeof STATEMENT_STATUSES)[number];

/**
 * One statement's status — the FIRST that holds, in the order of {@link STATEMENT_STATUSES}. `savedRows` are the statements whose rows are in
 * the database: such a file is good, only its verdicts are unfinished, so it is `waiting` and ⛔ `failed` (Story 7.14, F7). PURE.
 */
export function statementStatus(
  u: Pick<UploadedStatement, 'statementEventId' | 'readable'>,
  facts: Pick<StatementFacts, 'read' | 'failures' | 'closedByStaff'>,
  savedRows: ReadonlySet<string>,
): StatementStatus {
  const id = u.statementEventId;
  if (facts.read.withdrawn.has(id)) return 'withdrawn';
  if (facts.read.setAside.has(id)) return 'set_aside';
  if (facts.read.withRows.has(id)) return 'read';
  if (facts.read.empty.has(id)) return 'empty';
  if (facts.closedByStaff.has(id)) return 'closed_by_staff';
  if (!u.readable) return 'needs_transcription';
  if (!savedRows.has(id) && hasStatementFailed(facts.failures.get(id) ?? [])) return 'failed';
  return 'waiting';
}

/** The statements whose failures alone would make them `failed` — the only ones for which `savedRows` has to be asked. PURE. */
export function statementsWithFailedDays(facts: StatementFacts): string[] {
  return facts.uploads
    .filter((u) => isUnread(u, facts.read) && hasStatementFailed(facts.failures.get(u.statementEventId) ?? []))
    .map((u) => u.statementEventId);
}

/**
 * What is wrong with a drive's statements, or `null` (Story 7.12 AC6, Story 7.14 AC6, Story 7.17 AC1). The FIRST that holds, in this order.
 *   · `failed`      — one cannot be read, and a person must decide about it. FIRST: nobody would otherwise know to. On an open drive too.
 *   · `unread`      — closed, and a readable one is still waiting its turn.
 *   · `by_hand`     — closed, and one from after the close waits for a list from staff.
 *   · `stops_early` — closed, and one from after the close was read from a list, but none reaches the last day to pay.
 *   · `wrong_days`  — closed, and what was read from after the close holds none of the drive's days (`2026-12-28-694`).
 *   · `after_close` — closed, and none uploaded since the close has been read or is on its way.
 */
export const MISSING_STATEMENTS = ['failed', 'unread', 'by_hand', 'stops_early', 'wrong_days', 'after_close'] as const;
export type MissingStatement = (typeof MISSING_STATEMENTS)[number];

/** The ONE answer to "what is missing?", for the review queue, the case detail and the Bank statements page. PURE. */
export function missingStatementOf(input: {
  readonly poolId: string;
  readonly facts: StatementFacts;
  readonly savedRows: ReadonlySet<string>;
  /** The cycle's `alert.closed` instant; `null` while it is open. */
  readonly closedAt: Date | null;
}): MissingStatement | null {
  const { facts, closedAt } = input;
  const own = facts.uploads.filter((u) => u.poolId === input.poolId);
  if (own.some((u) => statementStatus(u, facts, input.savedRows) === 'failed')) return 'failed';
  if (closedAt === null) return null;
  const unread = own.filter((u) => isUnread(u, facts.read));
  if (poolsWithLateStatementRead(own, facts.read, closedAt).size > 0) return unread.length > 0 ? 'unread' : null;
  const late = own.filter((u) => u.uploadedAt.getTime() >= closedAt.getTime());
  if (late.some((u) => isUnread(u, facts.read))) return 'unread';
  if (late.some((u) => statementStatus(u, facts, input.savedRows) === 'needs_transcription')) return 'by_hand';
  // Every late one that was read stops early or holds none of the drive's days, or the drive would have its late statement.
  const lateRead = late.filter((u) => countsAsRead(u.statementEventId, facts.read));
  if (lateRead.length === 0) return 'after_close';
  return lateRead.every((u) => facts.transcribed.get(u.statementEventId)?.coversDrive === false) ? 'wrong_days' : 'stops_early';
}

/**
 * Has a LATER statement of the pool been read? It then answers a transcription request made at `version` on that pool's stream. `mayAnswer`
 * narrows WHICH statements can: the trustee's warning takes only one of the same bank (`2026-12-26-667`); the review list takes any. ⛔ A list
 * with NO deposits answers nothing but its own file: it says nothing about what another one holds (as an `empty` file never did). PURE.
 */
export function isTranscriptionAnswered(
  poolId: string,
  version: number,
  facts: Pick<StatementFacts, 'uploads' | 'read' | 'transcribed'>,
  mayAnswer: (statementEventId: string) => boolean = () => true,
): boolean {
  return facts.uploads.some(
    (u) => u.poolId === poolId && u.version > version && countsAsRead(u.statementEventId, facts.read) && facts.transcribed.get(u.statementEventId)?.lineCount !== 0 && mayAnswer(u.statementEventId),
  );
}

/** One request to staff to read a file (`reconciliation.manual_transcription_requested`). */
export interface TranscriptionRequest {
  readonly poolId: string;
  /** Its place on the pool stream. */
  readonly version: number;
  /** The stored file it is about; `null` on a request without one. */
  readonly objectKey: string | null;
}

/**
 * Is this request still open? The ONE answer, for the review list, the case detail and the Bank statements page (Story 7.17, AC10). PURE.
 *   · Its OWN file, found by the stored file's key, was dealt with: a list for it was accepted, or a reviewer closed it or withdrew the file.
 *   · Or a LATER statement answers it, by {@link isTranscriptionAnswered}. ⭐ A file cannot do that for its own request: the request stands after it.
 */
export function isTranscriptionRequestOpen(
  { poolId, version, objectKey }: TranscriptionRequest,
  facts: StatementFacts,
  mayAnswer?: (statementEventId: string) => boolean,
): boolean {
  const own = objectKey === null ? undefined : facts.uploads.find((u) => u.poolId === poolId && u.objectKey === objectKey);
  if (own && (facts.transcribed.has(own.statementEventId) || facts.closedByStaff.has(own.statementEventId) || facts.read.withdrawn.has(own.statementEventId))) return false;
  return !isTranscriptionAnswered(poolId, version, facts, mayAnswer);
}

/**
 * Closed without a list, and its deposits are still unchecked: whoever decides a member's payment is warned (Story 7.17, DL9). ⛔ Not after "it is no bank
 * statement", nor after "read in another statement" — unless THAT one has been withdrawn since (Story 7.16, F11). PURE.
 */
export function isClosedUnread(statementEventId: string, facts: Pick<StatementFacts, 'read' | 'closedByStaff' | 'readInAnother'>): boolean {
  const reason = facts.closedByStaff.get(statementEventId);
  if (reason === 'cannot_be_read' || reason === 'stored_file_missing') return true;
  return reason === 'read_in_another_statement' && facts.read.withdrawn.has(facts.readInAnother.get(statementEventId) ?? '');
}

/** Of these statements, the ones with rows saved in the database. A save is all or nothing. Tenant-scoped. */
export async function listStatementsWithSavedRows(
  db: Db,
  { pariwarId, poolIds, statementEventIds }: {
    readonly pariwarId: PariwarId;
    readonly poolIds: readonly PoolId[];
    /** Omitted ⇒ every statement of the pools. */
    readonly statementEventIds?: readonly string[];
  },
): Promise<ReadonlySet<string>> {
  if (poolIds.length === 0 || statementEventIds?.length === 0) return new Set();
  const rows = await db
    .selectDistinct({ id: bankStatementEntries.statementEventId })
    .from(bankStatementEntries)
    .where(
      and(
        eq(bankStatementEntries.pariwarId, pariwarId),
        inArray(bankStatementEntries.poolId, [...poolIds]),
        ...(statementEventIds === undefined ? [] : [inArray(bankStatementEntries.statementEventId, [...statementEventIds])]),
      ),
    );
  return new Set(rows.map((r) => r.id));
}

// ── The settle read ────────────────────────────────────────────────────

export const SETTLEMENT_WAIT_REASONS = ['tail_open', 'no_statement', 'unread_statement', 'unresolved_contributions'] as const;
/** Why a closed pool is not checked yet — the FIRST condition that fails, in DL4's order. */
export type SettlementWaitReason = (typeof SETTLEMENT_WAIT_REASONS)[number];

export type PoolSettlementVerdict =
  | { readonly ready: true }
  | { readonly ready: false; readonly reason: SettlementWaitReason };

/**
 * Conditions (b), (c) and (d) of DL4 for a set of closed pools of ONE cycle. `closedAt` is the stored `alert.closed` instant and
 * `tailDeadlineAt` the calendar-aware end of the checking period, which is EXCLUSIVE: still open while `now < tailDeadlineAt`.
 * Tenant-scoped (RLS + the explicit `pariwar_id`).
 */
export async function readPoolSettlement(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly alertId: AlertId;
    readonly poolIds: readonly PoolId[];
    readonly closedAt: Date;
    readonly tailDeadlineAt: Date;
    readonly now: Date;
  },
): Promise<ReadonlyMap<PoolId, PoolSettlementVerdict>> {
  const verdicts = new Map<PoolId, PoolSettlementVerdict>();
  if (input.poolIds.length === 0) return verdicts;
  if (input.now.getTime() < input.tailDeadlineAt.getTime()) {
    for (const poolId of input.poolIds) verdicts.set(poolId, { ready: false, reason: 'tail_open' });
    return verdicts;
  }

  const { uploads, read, withdrawals } = foldStatementFacts(
    await db
      .select(STATEMENT_EVENT_COLUMNS)
      .from(eventsLog)
      .where(
        and(
          eq(eventsLog.pariwarId, input.pariwarId),
          inArray(eventsLog.streamId, [...input.poolIds]),
          inArray(eventsLog.eventType, [...STATEMENT_EVENT_TYPES]),
        ),
      ),
  );
  const lateRead = poolsWithLateStatementRead(uploads, read, input.closedAt);
  const unread = poolsWithUnreadStatement(uploads, read);

  const paymentRows = await db
    .select({
      eventType: eventsLog.eventType,
      eventId: eventsLog.eventId,
      eventVersion: eventsLog.eventVersion,
      occurredAt: eventsLog.occurredAt,
      poolId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_POOL_KEY}`,
      memberId: sql<string | null>`${eventsLog.payload} ->> ${CONFIRMED_PAYLOAD_MEMBER_KEY}`,
      reversedConfirmedEventId: sql<string | null>`${eventsLog.payload} ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY}`,
      ...CONFIRMATION_LINE_COLUMNS,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, input.pariwarId),
        eq(eventsLog.streamId, input.alertId),
        inArray(eventsLog.eventType, [
          CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE,
          CONFIRMED_EVENT_TYPE,
          RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
          RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
        ]),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion));
  const withoutStatement = await findConfirmationsWithoutStatement(db, { pariwarId: input.pariwarId, withdrawn: withdrawals, events: paymentRows });
  const states = foldPaymentStates(paymentRows, withoutStatement);
  const unresolvedPools = new Set<string>();
  for (const r of paymentRows) {
    if (r.eventType !== CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE || !r.poolId || !r.memberId) continue;
    if (!isPaymentResolved(states.get(paymentKey(r.poolId, r.memberId)))) unresolvedPools.add(r.poolId);
  }

  for (const poolId of input.poolIds) {
    if (!lateRead.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'no_statement' });
    else if (unread.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'unread_statement' });
    else if (unresolvedPools.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'unresolved_contributions' });
    else verdicts.set(poolId, { ready: true });
  }
  return verdicts;
}
