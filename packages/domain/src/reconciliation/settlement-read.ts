// When is a drive CHECKED? — Story 7.12 (AC5; DL4). The read behind `pool.settled`, and the ONE answer to "is this payment resolved?"
// shared by the settle read, the review queue and the case detail.
//
// `settled` is shown to the public as "Verified — every contribution has been checked against bank records" (`2026-09-04-193`). That
// is an absolute claim, so a pool is ready only when ALL of these hold:
//   (a) the pool and its alert are `closed`                                   — the caller (`alert/settle.ts`) checks this;
//   (b) the calendar-aware checking period has passed;
//   (c) its statements show what the drive needs ({@link accountCoverage}, Story 7.18; `2026-12-31-745`). The family has two accounts, and a donor may pay into
//       either: BOTH are covered for every day of the drive, or everybody who entered a number is confirmed and one statement from after the close
//       reaches the last day. And ⛔ readable statement of the pool, whenever uploaded, is still unread (`-652`, second dated line) — except one a person
//       has SET ASIDE after it kept failing (its third dated line, Story 7.14) or a reviewer has WITHDRAWN (Story 7.16): it holds nothing and counts for nothing;
//   (d) every member who entered a UTR for the pool has a live confirmation or a standing rejection — and a confirmation whose only statement was
//       withdrawn is ⛔ resolved until a person has looked at it (Story 7.16, `2026-12-30-729` DL2).
//
// ⛔ NEVER computed from the review queue: its `takeover` and `manual_transcription` rows do not mean "a payment is unresolved", so
// "the queue is empty" is ⛔ the test. ⛔ NOR from `listPendingMatchMembersForPool`: that one answers "should we remind?" — it stops at
// 500 rows and counts a mismatch as resolved, so it would call a large drive ready.
//
// Set-based per cycle: a pool can hold thousands of members, so there is ⛔ no query per member. Transport-free, no member identity.

import { and, asc, eq, inArray, isNotNull, ne, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

import {
  CONFIRMED_EVENT_TYPE,
  CONFIRMED_PAYLOAD_MEMBER_KEY,
  CONFIRMED_PAYLOAD_POOL_KEY,
  REVERSED_CONFIRMED_EVENT_ID_KEY,
  hasLiveConfirmation,
} from '../contribution/read.js';
import { CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE } from '../contribution/write.js';
import { addCalendarDays, istDateOf } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { AlertId, PariwarId, PoolId } from '../ids/index.js';
import { bankStatementEntries } from '../schema/bank_statement_entries.js';
import { eventsLog } from '../schema/events_log.js';
import { pools } from '../schema/pools.js';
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
import { isSameBankOnEvents, listFamilyBanks, type FamilyBank } from './family-banks-read.js';
import { resolveAlertLiveWindow, type AlertLiveWindow } from './matcher-reads.js';
import {
  CONFIRMATION_LINE_COLUMNS,
  findConfirmationsWithoutStatement,
  type ConfirmationsWithoutStatement,
  type StatementWithdrawal,
  type StatementWithdrawals,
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

// ── Which statements count? ──────────────────────────────────────────────────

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
  /** On an upload: the bank's name, and which of the family's accounts the file is from (`'1'` / `'2'`; Story 7.18). */
  readonly bankCode?: string | null;
  readonly accountRank?: string | null;
  /** The days it covers: on the upload of a file that was read (Story 7.18), and on an accepted list (Story 7.17). */
  readonly coversFrom?: string | null;
  readonly coversTo?: string | null;
  /** On such an upload: `'true'` when the file prints its days, `'false'` when they are its first and last line. */
  readonly daysPrinted?: string | null;
  /** On an accepted list: how many deposits it holds. */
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
  daysPrinted: sql<string | null>`${eventsLog.payload} ->> 'daysPrinted'`,
  bankCode: sql<string | null>`${eventsLog.payload} ->> 'bankCode'`,
  accountRank: sql<string | null>`${eventsLog.payload} ->> 'accountRank'`,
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
  readonly bankCode: string | null;
  /** The account that the person who added it named; `null` on an older event. See {@link accountOf}. */
  readonly accountRank: number | null;
  /** `null`: nobody knows (a file that waits for staff, an older event). It then covers nothing. */
  readonly days: StatementDays | null;
}

/** The days a statement covers, both ends included (`YYYY-MM-DD`). */
export interface StatementDays {
  readonly from: string;
  readonly to: string;
  /** Does the FILE print them? `null` for one read from a list: nobody recorded it. */
  readonly printed: boolean | null;
}

/** A statement whose list was accepted (Story 7.17). */
export interface TranscribedStatement {
  readonly coversFrom: string;
  readonly coversTo: string;
  readonly lineCount: number;
  /** Did the file print those days? `null`: nobody knows. */
  readonly daysPrinted: boolean | null;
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
    withRows: new Set<string>(), empty: new Set<string>(), setAside: new Set<string>(), withdrawn: new Set<string>(),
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
        bankCode: e.bankCode ?? null, accountRank: e.accountRank ? Number(e.accountRank) : null,
        days: e.coversFrom && e.coversTo ? { from: e.coversFrom, to: e.coversTo, printed: e.daysPrinted ? e.daysPrinted === 'true' : null } : null,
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
      transcribed.set(e.statementEventId, { coversFrom: e.coversFrom ?? '', coversTo: e.coversTo ?? '', lineCount: Number(e.lineCount ?? 0), daysPrinted: e.daysPrinted ? e.daysPrinted === 'true' : null });
    } else if (e.eventType === RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE) {
      closedByStaff.set(e.statementEventId, e.reasonCode ?? '');
      if (e.readStatementEventId) readInAnother.set(e.statementEventId, e.readStatementEventId);
    } else if (e.eventType === RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE) {
      read.withdrawn.add(e.statementEventId);
      withdrawals.set(e.statementEventId, { poolId: e.streamId, at: e.withdrawnAt ? new Date(e.withdrawnAt) : e.occurredAt, reasonCode: e.reasonCode ?? '' });
    }
  }
  // Once every event is seen, ⛔ as the upload goes by: the order of `events` does not matter.
  const uploads = found.map((u) => {
    const list = transcribed.get(u.statementEventId);
    if (list === undefined) return u;
    return { ...u, readable: true, days: list.coversFrom && list.coversTo ? { from: list.coversFrom, to: list.coversTo, printed: list.daysPrinted } : null };
  });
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

// ── What do a drive's statements prove? (Story 7.18, AC3, AC4; `2026-12-31-745` DL1, DL3, DL10) ──────────────────────
//
// ⭐ TWO answers, ⛔ never one flag for both:
//   · `mayBeListed`    — may a member be told "there is no statement entry for your payment"? Only when EVERY account of the family was looked at for every day;
//   · `hasWhatItNeeds` — may the drive settle? Also when nobody is missing: everybody who entered a number is confirmed.

/** What is true of ONE of the family's accounts, of a closed drive. */
export const ACCOUNT_STATES = ['covered', 'unread', 'by_hand', 'after_close', 'wrong_days', 'stops_early', 'days_missing', 'same_payments'] as const;
export type AccountState = (typeof ACCOUNT_STATES)[number];

export interface AccountCoverage {
  /** `null`: the claim has no account, and all its statements are taken together. */
  readonly accountRank: number | null;
  readonly state: AccountState;
  /** On `stops_early` only: the last day that a statement from after the close covers. */
  readonly stopsOn: string | null;
  /** On `days_missing` only: the first days in a row that no statement shows. */
  readonly gap: { readonly from: string; readonly to: string } | null;
  /**
   * Is the family asked for a statement of it, and why (AC8)? `none`: it has none yet; `days`: those it has do not show every day. `null`: it is not asked.
   * ⭐ The ONE answer: the family's page asks, and staff are told to phone, exactly then.
   */
  readonly askedFor: 'none' | 'days' | null;
  /** Does the file of its newest statement that counts print its days? `null`: there is none, or nobody knows. */
  readonly newestPrintsDays: boolean | null;
}

export interface DriveCoverage {
  /** In account order. */
  readonly accounts: readonly AccountCoverage[];
  readonly mayBeListed: boolean;
  readonly hasWhatItNeeds: boolean;
  /** Everybody who entered a number is confirmed. */
  readonly everyoneConfirmed: boolean;
  /** Two accounts, and somebody who entered a number is not confirmed. */
  readonly bothNeeded: boolean;
  /** The days a statement must show, from here to today (DL7). `null`: the drive's first day is not known. */
  readonly askFrom: string | null;
  /** What the drive's statements lack, in one word; `null` when it has what it needs. See {@link missingStatementOf}. */
  readonly missing: Exclude<MissingStatement, 'failed'> | null;
}

/** What the rule must be told about a closed drive. ⭐ Every field REQUIRED: a reader that forgets one does not compile. */
export interface ClosedDrive {
  readonly poolId: string;
  /** The cycle's `alert.closed` instant. */
  readonly closedAt: Date;
  /** Its first and last day. ⛔ An unknown one is covered by nothing. */
  readonly days: AlertLiveWindow;
  /** The claim's accounts, from {@link listFamilyBanks}. */
  readonly accounts: readonly Pick<FamilyBank, 'accountRank' | 'bankName'>[];
  /** The statements of both accounts show the same payment, from {@link findPoolsWithSamePayments}. */
  readonly samePayments: boolean;
  /** Does everybody who entered a number have a live confirmation? ⛔ `rejected` is no confirmation. `true` when nobody entered one. */
  readonly everyoneConfirmed: boolean;
}

/** A bank that prints no period then usually shows a line before Day 1 (DL7). */
const ASK_DAYS_BEFORE = 7;

/** The claim's accounts as the rule counts them: one without a name when it has none. */
const accountRanks = (accounts: ClosedDrive['accounts']): (number | null)[] => (accounts.length === 0 ? [null] : accounts.map((a) => a.accountRank));

/**
 * Whose statement is it? The account that the person who added it named; on an event that names none, the one account at its bank if there is exactly one.
 * `undefined`: nobody's, so it counts for none (AC2).
 */
export function accountOf(u: Pick<FoldedStatement, 'accountRank' | 'bankCode'>, accounts: ClosedDrive['accounts']): number | null | undefined {
  if (accounts.length === 0) return null;
  if (u.accountRank !== null) return accounts.find((a) => a.accountRank === u.accountRank)?.accountRank;
  const atItsBank = accounts.filter((a) => u.bankCode !== null && isSameBankOnEvents(u.bankCode, a.bankName));
  return atItsBank.length === 1 ? atItsBank[0]!.accountRank : undefined;
}

/**
 * What the statements of a CLOSED drive prove, per account and for the drive (AC3). An account is `covered` when, of its statements that count as read,
 * one was added at or after the close and reaches the last day; each day of the drive is shown by at least one; and none of its payments stands in the
 * other account's statements. A file does not show the evening of the day it was taken, so that day counts only from the close on. PURE.
 */
export function accountCoverage(drive: ClosedDrive, facts: StatementFacts): DriveCoverage {
  const { closedAt, accounts, days: { startInclusive: first, endInclusive: last } } = drive;
  const all = facts.uploads.filter((u) => u.poolId === drive.poolId);
  const isLate = (u: FoldedStatement): boolean => u.uploadedAt.getTime() >= closedAt.getTime(); // ⛔ when the FILE arrived, never when its list did
  // A file for staff waits only until a later statement of the SAME account answers it (AC5). Where it names no account, any later one does.
  const isAnswered = (u: FoldedStatement): boolean => {
    const own = accountOf(u, accounts);
    return isTranscriptionAnswered(u.poolId, u.version, facts, (id) => own === undefined || all.some((other) => other.statementEventId === id && accountOf(other, accounts) === own));
  };
  const isWaiting = (u: FoldedStatement): boolean => isUnread(u, facts.read) || (statementStatus(u, facts, NOTHING_SAVED) === 'needs_transcription' && !isAnswered(u));
  const nobodyAsked = all.some((u) => isLate(u) && isWaiting(u)); // the first file may be the one that is being matched
  const bothNeeded = accounts.length > 1 && !drive.everyoneConfirmed;

  const reaches = (u: FoldedStatement): boolean => u.days !== null && last !== undefined && u.days.from <= last && u.days.to >= last;
  const isEndReached = all.some((u) => isLate(u) && countsAsRead(u.statementEventId, facts.read) && accountOf(u, accounts) !== undefined && reaches(u));
  // ⭐ Where a statement is still needed, a payment shown by both accounts outranks what days are missing: staff are told, and nobody is asked, until one
  // file is withdrawn (DL10). Needed: somebody is not confirmed, or everybody is and no statement from after the close reaches the last day (`-758`).
  const isShared = drive.samePayments && accounts.length > 1 && (bothNeeded || !isEndReached);
  const coverageOf = (accountRank: number | null): AccountCoverage => {
    const own = all.filter((u) => accountOf(u, accounts) === accountRank);
    const counted = own.filter((u) => countsAsRead(u.statementEventId, facts.read));
    const late = own.filter(isLate);
    const lateRead = counted.filter(isLate);
    const reachesTheEnd = lateRead.some(reaches);
    const gap = first === undefined || last === undefined ? null : firstGap(counted, { first, last }, isLate);
    const isDriveDay = ({ days }: FoldedStatement): boolean => days !== null && first !== undefined && last !== undefined && days.from <= last && days.to >= first;

    const state = ((): AccountState => {
      if (reachesTheEnd) {
        if (own.some((u) => isUnread(u, facts.read))) return 'unread'; // it may fill the gap, and nobody is listed over it
        if (isShared) return 'same_payments';
        if (first === undefined) return 'wrong_days';
        return gap !== null ? 'days_missing' : drive.samePayments ? 'same_payments' : 'covered';
      }
      if (late.some((u) => isUnread(u, facts.read))) return 'unread';
      if (isShared) return 'same_payments';
      if (late.some(isWaiting)) return 'by_hand';
      if (lateRead.length === 0) return 'after_close';
      return lateRead.some(isDriveDay) ? 'stops_early' : 'wrong_days';
    })();
    const isAsked = bothNeeded && !nobodyAsked && state !== 'covered' && state !== 'same_payments' && state !== 'unread';
    const account: AccountCoverage = {
      accountRank,
      state,
      stopsOn: state === 'stops_early' ? lateRead.filter(isDriveDay).reduce((to, { days }) => (days!.to > to ? days!.to : to), '') : null,
      gap: state === 'days_missing' ? gap : null,
      askedFor: !isAsked ? null : counted.length === 0 ? 'none' : 'days',
      newestPrintsDays: counted[counted.length - 1]?.days?.printed ?? null, // the uploads stand in the order of the stream
    };
    return account;
  };

  const found = accountRanks(accounts).map(coverageOf);
  const isNoneUnread = !all.some((u) => isUnread(u, facts.read));
  const isEveryAccountCovered = found.every((a) => a.state === 'covered');
  const mayBeListed = isEveryAccountCovered && isNoneUnread;
  const hasWhatItNeeds = mayBeListed || (drive.everyoneConfirmed && isEndReached && isNoneUnread);
  const missing = ((): DriveCoverage['missing'] => {
    if (hasWhatItNeeds) return null;
    const states = found.map((a) => a.state);
    // One statement is enough here, so the account that is furthest on says what is missing.
    if (drive.everyoneConfirmed) {
      if (isEndReached || states.includes('unread')) return 'unread';
      return isShared ? 'same_payments' : (FURTHEST_FIRST.find((state) => states.includes(state)) ?? 'after_close');
    }
    return states.find((state) => state !== 'covered') ?? 'unread'; // every account covered: a statement that names no account waits
  })();
  // Everybody confirmed, yet no statement from after the close reaches the last day: the drive cannot be Verified, and ONE account is asked for, though a
  // statement of either would do (`2026-12-31-758`, Trustee-ratified). ⛔ As above, nobody over a waiting file or the same payments.
  const isOneAsked = accounts.length > 1 && drive.everyoneConfirmed && !isEndReached && !nobodyAsked && !drive.samePayments && first !== undefined && last !== undefined;
  const oneAsked = isOneAsked ? accountToAsk(found) : null;
  return {
    accounts: found.map((account) => (account === oneAsked ? { ...account, askedFor: account.state === 'after_close' ? 'none' : 'days' } : account)),
    mayBeListed, hasWhatItNeeds, everyoneConfirmed: drive.everyoneConfirmed, bothNeeded,
    askFrom: first === undefined ? null : addCalendarDays(first, -ASK_DAYS_BEFORE),
    missing,
  };
}
const NOTHING_SAVED: ReadonlySet<string> = new Set();
/** Which one account, where one statement is enough: the one whose statement stops short (of two, the further on), else the one sent without a day of the drive, else the first. */
function accountToAsk(accounts: readonly AccountCoverage[]): AccountCoverage | undefined {
  const short = accounts.filter((a) => a.state === 'stops_early').sort((a, b) => (b.stopsOn ?? '').localeCompare(a.stopsOn ?? ''));
  return short[0] ?? accounts.find((a) => a.state === 'wrong_days') ?? accounts[0];
}
const FURTHEST_FIRST = ['unread', 'by_hand', 'stops_early', 'wrong_days'] as const;

/** The first days in a row, from `first` to `last`, that none of these statements shows. */
function firstGap(
  statements: readonly FoldedStatement[],
  { first, last }: { readonly first: string; readonly last: string },
  isLate: (u: FoldedStatement) => boolean,
): { readonly from: string; readonly to: string } | null {
  const shown = statements.flatMap((u) => (u.days === null ? [] : [{ from: u.days.from, to: u.days.to, before: isLate(u) ? null : istDateOf(u.uploadedAt) }]));
  const isShown = (day: string): boolean => shown.some((s) => s.from <= day && day <= s.to && (s.before === null || day < s.before));
  let from = first;
  while (from <= last && isShown(from)) from = addCalendarDays(from, 1);
  if (from > last) return null;
  let to = from;
  for (let next = addCalendarDays(to, 1); next <= last && !isShown(next); next = addCalendarDays(next, 1)) to = next;
  return { from, to };
}

/**
 * What is wrong with a drive's statements, or `null` (Story 7.12 AC6, Story 7.14 AC6, Story 7.17 AC1, Story 7.18 AC4).
 *   · `failed`        — one cannot be read, and a person must decide about it. FIRST: nobody would otherwise know to. On an open drive too.
 * and of a closed drive that has not what it needs, of its first account that is not covered (or, where one statement is enough, the one furthest on):
 *   · `unread`        — a readable one is still waiting its turn.
 *   · `by_hand`       — one from after the close waits for a list from staff.
 *   · `stops_early`   — one from after the close was read, but none reaches the last day to pay.
 *   · `wrong_days`    — what was read from after the close holds none of the drive's days (`2026-12-28-694`).
 *   · `after_close`   — none added since the close has been read or is on its way.
 *   · `days_missing`  — some days of the drive are in no statement.
 *   · `same_payments` — the statements of both accounts show the same payment: one of them was added under the wrong account.
 */
export const MISSING_STATEMENTS = ['failed', 'unread', 'by_hand', 'stops_early', 'wrong_days', 'after_close', 'days_missing', 'same_payments'] as const;
export type MissingStatement = (typeof MISSING_STATEMENTS)[number];

/** The ONE answer to "what is missing?", for the review queue, the case detail and the Bank statements page. PURE. */
export function missingStatementOf(input: {
  readonly poolId: string;
  readonly facts: StatementFacts;
  readonly savedRows: ReadonlySet<string>;
  /** {@link accountCoverage} of the closed drive; `null` while it is open. */
  readonly coverage: DriveCoverage | null;
}): MissingStatement | null {
  const { facts, coverage } = input;
  if (facts.uploads.some((u) => u.poolId === input.poolId && statementStatus(u, facts, input.savedRows) === 'failed')) return 'failed';
  return coverage?.missing ?? null;
}

/**
 * The pools where a payment line stands in a counted statement of BOTH accounts: the same number, date, amount and direction (AC3, DL10). It says that one file was
 * added under the wrong account, and until it is withdrawn neither account is covered. One query, and none where only one account has a statement. ⛔ A line that
 * stands twice in ONE account's files is nothing: daily files overlap. ⛔ Nor one without a number.
 */
export async function findPoolsWithSamePayments(
  db: Db,
  { pariwarId, facts, drives }: { readonly pariwarId: PariwarId; readonly facts: StatementFacts; readonly drives: readonly Pick<ClosedDrive, 'poolId' | 'accounts'>[] },
): Promise<ReadonlySet<string>> {
  const accountsOf = new Map(drives.map((d) => [d.poolId, d.accounts]));
  const counted = new Map<string, Map<number, string[]>>(); // pool → account → its statements
  for (const u of facts.uploads) {
    const accounts = accountsOf.get(u.poolId);
    const rank = accounts === undefined ? undefined : accountOf(u, accounts);
    if (rank === undefined || rank === null || !countsAsRead(u.statementEventId, facts.read)) continue;
    const own = counted.get(u.poolId) ?? new Map<number, string[]>();
    own.set(rank, [...(own.get(rank) ?? []), u.statementEventId]);
    counted.set(u.poolId, own);
  }
  const asked = [...counted].filter(([, own]) => own.size > 1);
  if (asked.length === 0) return new Set();
  const one = asked.flatMap(([, own]) => [...own.values()][0]!);
  const others = asked.flatMap(([, own]) => [...own.values()].slice(1).flat());
  const [a, b] = [alias(bankStatementEntries, 'a'), alias(bankStatementEntries, 'b')];
  const rows = await db
    .selectDistinct({ poolId: a.poolId })
    .from(a)
    .innerJoin(
      b,
      and(
        eq(b.pariwarId, a.pariwarId), eq(b.poolId, a.poolId), eq(b.transactionIdUtr, a.transactionIdUtr),
        eq(b.transactionDate, a.transactionDate), eq(b.amount, a.amount), eq(b.entryType, a.entryType),
      ),
    )
    .where(
      and(
        eq(a.pariwarId, pariwarId), inArray(a.poolId, asked.map(([poolId]) => poolId as PoolId)), isNotNull(a.transactionIdUtr), ne(a.transactionIdUtr, ''),
        inArray(a.statementEventId, one), inArray(b.statementEventId, others),
      ),
    );
  return new Set(rows.map((r) => r.poolId));
}

/** {@link accountCoverage} for several closed drives: what every reader calls. `unconfirmed`: the pools with somebody who entered a number and is not confirmed. */
export async function readDriveCoverage(
  db: Db,
  { pariwarId, facts, drives, unconfirmed }: {
    readonly pariwarId: PariwarId;
    readonly facts: StatementFacts;
    readonly drives: readonly Pick<ClosedDrive, 'poolId' | 'closedAt' | 'days' | 'accounts'>[];
    readonly unconfirmed: ReadonlySet<string>;
  },
): Promise<ReadonlyMap<string, DriveCoverage>> {
  const same = await findPoolsWithSamePayments(db, { pariwarId, facts, drives });
  return new Map(drives.map((d) => [d.poolId, accountCoverage({ ...d, samePayments: same.has(d.poolId), everyoneConfirmed: !unconfirmed.has(d.poolId) }, facts)]));
}

/**
 * Has a LATER statement of the pool been read? It then answers a transcription request made at `version` on that pool's stream. `mayAnswer`
 * narrows WHICH statements can: the trustee's warning takes only one of the same bank (`2026-12-26-667`); the review list takes any but the family's other account (7.18). ⛔ A list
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
 *     ⛔ Never a statement of the OTHER account, where both name theirs (Story 7.18, `2026-12-31-745`, seventh dated line).
 */
export function isTranscriptionRequestOpen(
  { poolId, version, objectKey }: TranscriptionRequest,
  facts: StatementFacts,
  mayAnswer?: (statementEventId: string) => boolean,
): boolean {
  const own = objectKey === null ? undefined : facts.uploads.find((u) => u.poolId === poolId && u.objectKey === objectKey);
  if (own && (facts.transcribed.has(own.statementEventId) || facts.closedByStaff.has(own.statementEventId) || facts.read.withdrawn.has(own.statementEventId))) return false;
  const rankOf = (id: string): number | null => facts.uploads.find((u) => u.statementEventId === id)?.accountRank ?? null;
  const asked = own?.accountRank ?? null;
  const isOfTheOtherAccount = (id: string): boolean => asked !== null && rankOf(id) !== null && rankOf(id) !== asked;
  return !isTranscriptionAnswered(poolId, version, facts, (id) => !isOfTheOtherAccount(id) && (mayAnswer?.(id) ?? true));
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

/** Whose payment is still open, per pool (DL4 (d); Story 7.18, DL1). */
export interface OpenPayments {
  /** Pools with a member who entered a number and is neither confirmed nor rejected. */
  readonly unresolved: ReadonlySet<string>;
  /** Pools with a member who entered a number and has no live confirmation. ⛔ A rejected one is among them: a screenshot can be rejected before a statement is read. */
  readonly unconfirmed: ReadonlySet<string>;
}

/** {@link OpenPayments} from who entered a number and the folded states. PURE; the ONE place where "is everybody confirmed?" is answered. */
export function openPayments(entered: Iterable<{ readonly poolId: string; readonly memberId: string }>, states: ReadonlyMap<string, PaymentState>): OpenPayments {
  const [unresolved, unconfirmed] = [new Set<string>(), new Set<string>()];
  for (const { poolId, memberId } of entered) {
    const state = states.get(paymentKey(poolId, memberId));
    if (!isPaymentResolved(state)) unresolved.add(poolId);
    if (state?.resolution !== 'confirmed') unconfirmed.add(poolId);
  }
  return { unresolved, unconfirmed };
}

/** {@link openPayments} read from the database, for the pools of several cycles. `withdrawals`: every withdrawn statement of those pools. Tenant-scoped. */
export async function readOpenPayments(
  db: Db,
  { pariwarId, alertIds, withdrawals }: { readonly pariwarId: PariwarId; readonly alertIds: readonly AlertId[]; readonly withdrawals: StatementWithdrawals },
): Promise<OpenPayments> {
  if (alertIds.length === 0) return { unresolved: new Set(), unconfirmed: new Set() };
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
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.streamId, [...alertIds]),
        inArray(eventsLog.eventType, [
          CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE,
          CONFIRMED_EVENT_TYPE,
          RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
          RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
        ]),
      ),
    )
    .orderBy(asc(eventsLog.streamId), asc(eventsLog.eventVersion));
  const withoutStatement = await findConfirmationsWithoutStatement(db, { pariwarId, withdrawn: withdrawals, events: paymentRows });
  const entered = paymentRows.flatMap((r) => (r.eventType === CONTRIBUTION_UTR_ATTESTED_EVENT_TYPE && r.poolId && r.memberId ? [{ poolId: r.poolId, memberId: r.memberId }] : []));
  return openPayments(entered, foldPaymentStates(paymentRows, withoutStatement));
}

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

  const facts = foldStatementFacts(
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
  const unread = poolsWithUnreadStatement(facts.uploads, facts.read);
  const { unresolved, unconfirmed } = await readOpenPayments(db, { pariwarId: input.pariwarId, alertIds: [input.alertId], withdrawals: facts.withdrawals });

  // ⭐ Asked here, ⛔ handed in: a caller cannot settle a drive without them (Story 7.18).
  const days = await resolveAlertLiveWindow(db, { pariwarId: input.pariwarId, alertId: input.alertId });
  const claimOf = await db
    .select({ poolId: pools.poolId, claimCaseId: pools.claimCaseId })
    .from(pools)
    .where(and(eq(pools.pariwarId, input.pariwarId), inArray(pools.poolId, [...input.poolIds])));
  const accounts = await listFamilyBanks(db, { pariwarId: input.pariwarId, claimCaseIds: claimOf.map((p) => p.claimCaseId) });
  const drives = claimOf.map((p) => ({ poolId: p.poolId, closedAt: input.closedAt, days, accounts: accounts.get(p.claimCaseId) ?? [] }));
  const coverage = await readDriveCoverage(db, { pariwarId: input.pariwarId, facts, drives, unconfirmed });

  for (const poolId of input.poolIds) {
    if (!coverage.get(poolId)?.hasWhatItNeeds) verdicts.set(poolId, { ready: false, reason: unread.has(poolId) ? 'unread_statement' : 'no_statement' });
    else if (unresolved.has(poolId)) verdicts.set(poolId, { ready: false, reason: 'unresolved_contributions' });
    else verdicts.set(poolId, { ready: true });
  }
  return verdicts;
}
