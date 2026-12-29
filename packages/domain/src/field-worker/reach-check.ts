// "CANNOT REACH THIS PERSON" — the store's writes and reads (Story 13.6a, Task 2; AC2, AC3, AC6–AC8, AC11; I1–I6; decisions
// `2026-12-29-721` QE1 A–QE8 A, `2026-12-29-722` Q1 B, Q2 A, Q5 A). The table is `field_worker_reach_checks` (migration 0268).
//
// THE WORKER (their own people, by the code they hold — read by the API through 13.2's door with the guard's worker id, I4):
//   · `checkReachAsk` → `askReachCheck`;  `checkReachWithdraw` → `withdrawReachCheck`.
//   ⭐ CHECK, then APPLY (visit-plan-commands.ts's shape): every refusal happens in the CHECK, on the write transaction, BEFORE the route's
//   `withCompensatingAudit` — so a refusal writes ⛔ row and ⛔ audit line, `_rolled_back` included. The CHECK takes the worker's row
//   `FOR UPDATE` FIRST and the caller holds it to COMMIT: two phones of one worker, a move and an officer's answer all wait, so the cap and
//   "one open" hold. It returns an OPAQUE token only this module mints, used once, on the same client.
// THE OFFICER:
//   · `listReachChecks`, `countOpenReachChecks` — the list and its open count; `getReachCheckStatus` — one check's status, if listed;
//   · `lockOpenReachCheck` — re-judges ONE check under the person's death lock, for the answer and the number; `closeReachCheck` — `open → checked`, once.
//   ⭐ AC7 — ONE predicate (`listedSql`) decides what is on the list, in the count, answerable and callable: a person who is erased, removed by the
//   Trust, who has withdrawn (`2026-12-29-725`, while the Panel is asked), or whose death is reported and stands is in NONE of them. It CALLS the two rules that exist (`notRemovedSql`,
//   `noStandingDeathReportSql`) — ⛔ a second copy (two source fences look for one).
//   ⭐ F14 — TWO kinds of SQL: those two number their own parameters (Drizzle); `stepsFromSql` is text with fixed `$n`. So the page is Drizzle
//   (A) and the joining days of its ≤ 25 lines are a second, raw statement (B).
// ⭐ I1 — a check NEVER ACTS: this file writes `field_worker_reach_checks` and nothing else — ⛔ an event, ⛔ a member, ⛔ a worker, ⛔ a code.
// ⭐ F15 — every stamp is `clock_timestamp()`, ⛔ `now()` (0268's guard refuses a stamp before the ask).
// ⛔ A name, a number or a code in any error (I5). ⛔ Imported here: `signals.ts` (13.6's fence keeps an exact list).

import { type SQL, sql } from 'drizzle-orm';
import type pg from 'pg';

import { noStandingDeathReportSql } from '../claim/death-report.js';
import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { JOINING_EVENT_TYPES } from '../claim/membership-check-read.js';
import { assertPariwarScopeSet, bindScopedDb } from '../db.js';
import type { FieldWorkerId, MemberAttributionId, MemberId, PariwarId } from '../ids/index.js';
import { uniqueViolationConstraint } from '../marketplace/errors.js';
import { notRemovedSql } from '../member/moderation/removed.js';
import {
  countOpenReachChecksForCode,
  readAttributedLineForReach,
  stepsFromSql,
  type AttributedReach,
} from '../member-attribution/read.js';
import { clampLimit } from '../pagination.js';
import type { FieldWorkerReachCheckOutcome, FieldWorkerReachCheckStatus } from '../schema/field_worker_reach_checks.js';
import type { FieldWorkerState } from '../schema/field_workers.js';
import { lockFieldWorkerRow } from './commands.js';
import {
  FieldWorkerAuthorizationStaleError,
  FieldWorkerReachCheckAlreadyClosedError,
  FieldWorkerReachCheckAlreadyOpenError,
  FieldWorkerReachCheckLimitError,
  FieldWorkerReachCheckNotAllowedError,
  FieldWorkerReachCheckNotFoundError,
  FieldWorkerReachPersonNotFoundError,
  FieldWorkerReachWorkerNotActiveError,
} from './errors.js';
import { decodeFieldWorkerCursor, encodeFieldWorkerCursor, lockFieldWorkerForCodeRead } from './read.js';
import { mayUseWorkerApp } from './state.js';

/** QE6 A — the most open checks one worker holds, counting only people whose name still shows. */
export const FIELD_WORKER_REACH_CHECK_OPEN_CAP = 25;
/** The officers' page: 25 at most (each line carries two decrypted names). */
export const FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT = 25;
export const FIELD_WORKER_REACH_CHECKS_MAX_LIMIT = 25;

const ONE_OPEN_INDEX = 'field_worker_reach_checks_one_open_uq';
/** Postgres `text` holds no NUL; binding one would abort the transaction (22021). Built, ⛔ written as an escape. */
const NUL = String.fromCharCode(0);

/** The transaction is scoped to another Pariwar than the one asked for — a programming error (500). */
export class FieldWorkerReachScopeMismatchError extends Error {
  public readonly name = 'FieldWorkerReachScopeMismatchError';
  public constructor(requested: string, bound: string) {
    super(`reach check read / write for Pariwar ${requested} on a transaction scoped to ${bound}`);
  }
}

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) throw new FieldWorkerReachScopeMismatchError(pariwarId, bound);
}

// ── The worker's two acts ────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Whose act it is. `code` is the one the worker holds, `null` with none (then they have no people: 404). ⛔ From the request (I4). */
export interface ReachActScope {
  readonly pariwarId: PariwarId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly code: string | null;
}

declare const checkedReachBrand: unique symbol;
/** The OPAQUE result of a CHECK — only this module mints one; used ONCE, on the client that checked it. */
export interface CheckedReachAct<A extends 'ask' | 'withdraw'> {
  readonly [checkedReachBrand]: A;
}

interface CheckedData {
  readonly act: 'ask' | 'withdraw';
  readonly client: pg.PoolClient;
  readonly scope: ReachActScope;
  readonly attributionId: MemberAttributionId;
  /** The open check a take-back closes; `null` for an ask. */
  readonly checkId: string | null;
  readonly mayBeMarked: boolean;
}

const minted = new WeakMap<object, CheckedData>();

/** A token this module did not mint, already used, or presented for another act or on another client — a caller bug. */
export class FieldWorkerReachTokenInvalidError extends Error {
  public readonly name = 'FieldWorkerReachTokenInvalidError';
  public constructor(reason: string) {
    super(`reach check token refused: ${reason}`);
  }
}

function mint<A extends 'ask' | 'withdraw'>(data: CheckedData & { readonly act: A }): CheckedReachAct<A> {
  const token = Object.freeze({}) as CheckedReachAct<A>;
  minted.set(token, data);
  return token;
}

function take(token: object, act: 'ask' | 'withdraw', client: pg.PoolClient): CheckedData {
  const data = minted.get(token);
  if (data === undefined) throw new FieldWorkerReachTokenInvalidError('not minted by a check, or already used');
  if (data.act !== act) throw new FieldWorkerReachTokenInvalidError(`checked for ${data.act}, applied as ${act}`);
  if (data.client !== client) throw new FieldWorkerReachTokenInvalidError('applied on another client than the one checked');
  minted.delete(token);
  return data;
}

/** The two acts' shared start: the worker's lock, their state NOW, and the line — one 404 for every way it is not theirs. */
async function lockWorkerAndLine(client: pg.PoolClient, scope: ReachActScope, attributionId: MemberAttributionId) {
  await assertScope(client, scope.pariwarId);
  const worker = await lockFieldWorkerRow(client, scope.pariwarId, scope.fieldWorkerId);
  if (worker === null || !mayUseWorkerApp(worker.currentState)) throw new FieldWorkerReachWorkerNotActiveError(scope.fieldWorkerId);
  const line = scope.code === null ? null : await readAttributedLineForReach(client, { pariwarId: scope.pariwarId, code: scope.code, attributionId });
  if (line === null) throw new FieldWorkerReachPersonNotFoundError();
  return line;
}

/**
 * AC2 — every refusal of an ask, in its order, on the WRITE transaction, before any audit line. ⛔ Writes.
 * @throws FieldWorkerReachWorkerNotActiveError, FieldWorkerReachPersonNotFoundError, FieldWorkerReachCheckNotAllowedError,
 *   FieldWorkerReachCheckAlreadyOpenError, FieldWorkerReachCheckLimitError
 */
export async function checkReachAsk(client: pg.PoolClient, scope: ReachActScope, attributionId: MemberAttributionId): Promise<CheckedReachAct<'ask'>> {
  const line = await lockWorkerAndLine(client, scope, attributionId);
  if (!line.mayBeMarked) throw new FieldWorkerReachCheckNotAllowedError();
  if (line.openCheckId !== null) throw new FieldWorkerReachCheckAlreadyOpenError();
  // `code` is not null here: a line was found.
  const open = await countOpenReachChecksForCode(client, { pariwarId: scope.pariwarId, code: scope.code! });
  if (open >= FIELD_WORKER_REACH_CHECK_OPEN_CAP) throw new FieldWorkerReachCheckLimitError(FIELD_WORKER_REACH_CHECK_OPEN_CAP);
  return mint({ act: 'ask', client, scope, attributionId, checkId: null, mayBeMarked: true });
}

/** AC1 — write the ask. `checkId` is the caller's, so its audit intent names the row before it exists. Answers the line's new `reach`. */
export async function askReachCheck(client: pg.PoolClient, token: CheckedReachAct<'ask'>, input: { readonly checkId: string }): Promise<AttributedReach> {
  const d = take(token, 'ask', client);
  let askedOn: string;
  try {
    const res = await client.query<{ asked_on: string }>(
      `INSERT INTO field_worker_reach_checks (check_id, pariwar_id, field_worker_id, attribution_id, asked_at)
       VALUES ($1, $2, $3, $4, clock_timestamp())
       RETURNING (asked_at AT TIME ZONE 'Asia/Kolkata')::date::text AS asked_on`,
      [input.checkId, d.scope.pariwarId, d.scope.fieldWorkerId, d.attributionId],
    );
    askedOn = res.rows[0]!.asked_on;
  } catch (err) {
    // The race backstop — unreachable under the worker's lock (a line belongs to one worker).
    if (uniqueViolationConstraint(err) === ONE_OPEN_INDEX) throw new FieldWorkerReachCheckAlreadyOpenError();
    throw err;
  }
  return { state: 'asked', askedOn, mayAsk: false };
}

/**
 * AC3 — every refusal of a take-back, and the check it would close (the caller's audit intent names it). A line whose name no longer shows is
 * refused BEFORE "none open": the worker cannot tell who it is, and the answer must not say whether they had asked (I3). ⛔ Writes.
 * @throws FieldWorkerReachWorkerNotActiveError, FieldWorkerReachPersonNotFoundError, FieldWorkerReachCheckNotAllowedError,
 *   FieldWorkerReachCheckAlreadyClosedError
 */
export async function checkReachWithdraw(
  client: pg.PoolClient,
  scope: ReachActScope,
  attributionId: MemberAttributionId,
): Promise<{ readonly token: CheckedReachAct<'withdraw'>; readonly checkId: string }> {
  const line = await lockWorkerAndLine(client, scope, attributionId);
  if (!line.nameShown) throw new FieldWorkerReachCheckNotAllowedError();
  if (line.openCheckId === null) throw new FieldWorkerReachCheckAlreadyClosedError();
  return {
    token: mint({ act: 'withdraw', client, scope, attributionId, checkId: line.openCheckId, mayBeMarked: line.mayBeMarked }),
    checkId: line.openCheckId,
  };
}

/** AC3 — take the ask back: `open → withdrawn`. Answers the line's new `reach`. @throws FieldWorkerReachCheckAlreadyClosedError (a lost race) */
export async function withdrawReachCheck(client: pg.PoolClient, token: CheckedReachAct<'withdraw'>): Promise<AttributedReach> {
  const d = take(token, 'withdraw', client);
  const res = await client.query(
    `UPDATE field_worker_reach_checks SET status = 'withdrawn', withdrawn_at = clock_timestamp()
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND check_id = $3 AND status = 'open'`,
    [d.scope.pariwarId, d.scope.fieldWorkerId, d.checkId],
  );
  if ((res.rowCount ?? 0) === 0) throw new FieldWorkerReachCheckAlreadyClosedError();
  return { state: 'none', askedOn: null, mayAsk: d.mayBeMarked };
}

// ── The officers' reads ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** The list's two views (AC6). `withdrawn` checks are never listed. */
export type FieldWorkerReachCheckListStatus = Extract<FieldWorkerReachCheckStatus, 'open' | 'checked'>;

/** One line of the officers' list (AC6). ⛔ A phone, a member id, a code, health, a nominee, a document. */
export interface FieldWorkerReachCheckListItem {
  readonly checkId: string;
  readonly fieldWorkerId: FieldWorkerId;
  readonly workerNameCiphertext: string;
  readonly workerState: FieldWorkerState;
  /** The KYC name ciphertext; `null` with no KYC row. */
  readonly personNameCiphertext: string | null;
  /** The person's CURRENT district (newest posting); `null` with none. */
  readonly personDistrict: string | null;
  /** The IST day of Submit. */
  readonly joinedOn: string | null;
  /** The IST day of the ask. */
  readonly askedOn: string;
  readonly status: FieldWorkerReachCheckListStatus;
  readonly answer: { readonly outcome: FieldWorkerReachCheckOutcome; readonly checkedAt: Date; readonly checkedByDisplay: string } | null;
}

/** The aliases `listedSql` reads: `rc` the check, `ma` its line, `m` the member, `fw` the worker. */
const LIST_FROM = sql`field_worker_reach_checks rc
  JOIN member_attribution ma ON ma.pariwar_id = rc.pariwar_id AND ma.attribution_id = rc.attribution_id
  JOIN members m ON m.pariwar_id = ma.pariwar_id AND m.member_id = ma.member_id
  JOIN field_workers fw ON fw.pariwar_id = rc.pariwar_id AND fw.field_worker_id = rc.field_worker_id`;

/**
 * ⭐ AC7 — THE one predicate of the list, the count, the answer and the number. In the officer's terms: a person who asked to be erased, whom the
 * Trust removed, who has left the Trust, or whose death has been reported is never on it — an officer must not ring a bereaved family to ask why a
 * phone is not answered. ⭐ `withdrawn` is the cautious side while the Panel is asked (`2026-12-29-725`); the worker's screen does ⛔ change.
 * Over the caller's rows aliased as in {@link LIST_FROM}.
 */
function listedSql(): SQL {
  return sql`(m.state NOT IN ('anonymized', 'withdrawn') AND ${notRemovedSql(sql`m.pariwar_id`, sql`m.member_id`)} AND ${noStandingDeathReportSql(sql`m.pariwar_id`, sql`m.member_id`)})`;
}

/** The keyset position of a line — the exact `asked_at::text` and the check id (the field-worker list cursor's codec, re-keyed — F10). */
export function encodeReachCheckCursor(c: { askedAtExact: string; checkId: string }): string {
  return encodeFieldWorkerCursor({ createdAtExact: c.askedAtExact, fieldWorkerId: c.checkId as FieldWorkerId });
}

interface ListSqlRow extends Record<string, unknown> {
  check_id: string;
  field_worker_id: string;
  worker_name_ciphertext: string;
  worker_state: FieldWorkerState;
  attribution_id: string;
  member_id: string;
  person_name_ciphertext: string | null;
  person_district: string | null;
  asked_on: string;
  asked_at_exact: string;
  status: FieldWorkerReachCheckListStatus;
  checked_at: Date | string | null;
  checked_by_display: string | null;
  outcome: FieldWorkerReachCheckOutcome | null;
}

/**
 * AC6 — one page of the officers' list: `status` open or answered, of the workers whose CURRENT `district` is the one named (byte-equal), or of the
 * whole Pariwar when omitted — the caller's gate decided which. Newest ask first, ⛔ any other order. A worker who moves takes their lines along.
 * @throws FieldWorkerCursorInvalidError (before any SQL) | FieldWorkerReachScopeMismatchError | RangeError
 */
export async function listReachChecks(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; status: FieldWorkerReachCheckListStatus; district?: string; cursor?: string; limit?: number },
): Promise<{ items: FieldWorkerReachCheckListItem[]; nextCursor: string | null }> {
  if (input.limit !== undefined && !Number.isInteger(input.limit)) throw new RangeError(`listReachChecks: limit must be an integer, got ${String(input.limit)}`);
  const after = input.cursor === undefined ? null : decodeFieldWorkerCursor(input.cursor);
  await assertScope(client, input.pariwarId);
  if (input.district !== undefined && input.district.includes(NUL)) return { items: [], nextCursor: null };
  const limit = clampLimit(input.limit, { default: FIELD_WORKER_REACH_CHECKS_DEFAULT_LIMIT, cap: FIELD_WORKER_REACH_CHECKS_MAX_LIMIT });
  // (A) The page — Drizzle.
  const inDistrict = input.district === undefined ? sql`` : sql` AND fw.district = ${input.district}`;
  const afterRow = after === null ? sql`` : sql` AND (rc.asked_at, rc.check_id) < (${after.createdAtExact}::timestamptz, ${after.fieldWorkerId}::uuid)`;
  const res = await bindScopedDb(client).execute<ListSqlRow>(sql`
    SELECT rc.check_id, rc.field_worker_id, fw.name_ciphertext AS worker_name_ciphertext, fw.current_state::text AS worker_state,
           rc.attribution_id, ma.member_id, k.name_ciphertext AS person_name_ciphertext,
           (SELECT mp.district FROM member_postings mp
             WHERE mp.pariwar_id = ma.pariwar_id AND mp.member_id = ma.member_id
             ORDER BY mp.created_at DESC, mp.posting_id DESC LIMIT 1) AS person_district,
           (rc.asked_at AT TIME ZONE 'Asia/Kolkata')::date::text AS asked_on, rc.asked_at::text AS asked_at_exact,
           rc.status, rc.checked_at, rc.checked_by_display, rc.outcome
      FROM ${LIST_FROM}
      LEFT JOIN member_kyc_profiles k ON k.pariwar_id = ma.pariwar_id AND k.member_id = ma.member_id
     WHERE rc.pariwar_id = ${input.pariwarId} AND rc.status = ${input.status}${inDistrict}${afterRow} AND ${listedSql()}
     ORDER BY rc.asked_at DESC, rc.check_id DESC
     LIMIT ${limit + 1}`);
  const rows = res.rows.slice(0, limit);
  if (rows.length === 0) return { items: [], nextCursor: null };
  // (B) The joining days of THOSE lines — 13.3b's own definition of the first joining event, raw (F14).
  const joined = await client.query<{ attribution_id: string; joined_on: string | null }>(
    `WITH lines AS (
       SELECT u.attribution_id, u.member_id FROM unnest($2::uuid[], $4::uuid[]) AS u(attribution_id, member_id)
     )
     SELECT l.attribution_id, j.joined_on::text AS joined_on
       FROM ${stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$3' })}`,
    [input.pariwarId, rows.map((r) => r.attribution_id), [...JOINING_EVENT_TYPES], rows.map((r) => r.member_id)],
  );
  const joinedOn = new Map(joined.rows.map((r) => [r.attribution_id, r.joined_on]));
  const last = rows.at(-1)!;
  return {
    items: rows.map((r) => ({
      checkId: r.check_id,
      fieldWorkerId: r.field_worker_id as FieldWorkerId,
      workerNameCiphertext: r.worker_name_ciphertext,
      workerState: r.worker_state,
      personNameCiphertext: r.person_name_ciphertext,
      personDistrict: r.person_district,
      joinedOn: joinedOn.get(r.attribution_id) ?? null,
      askedOn: r.asked_on,
      status: r.status,
      answer:
        r.status === 'checked'
          ? { outcome: r.outcome!, checkedAt: r.checked_at instanceof Date ? r.checked_at : new Date(r.checked_at!), checkedByDisplay: r.checked_by_display! }
          : null,
    })),
    nextCursor: res.rows.length > limit ? encodeReachCheckCursor({ askedAtExact: last.asked_at_exact, checkId: last.check_id }) : null,
  };
}

/** The OPEN lines in scope — the same filter and the same predicate as {@link listReachChecks}. */
export async function countOpenReachChecks(client: pg.PoolClient, input: { pariwarId: PariwarId; district?: string }): Promise<number> {
  await assertScope(client, input.pariwarId);
  if (input.district !== undefined && input.district.includes(NUL)) return 0;
  const inDistrict = input.district === undefined ? sql`` : sql` AND fw.district = ${input.district}`;
  const res = await bindScopedDb(client).execute<{ n: number }>(
    sql`SELECT count(*)::int AS n FROM ${LIST_FROM} WHERE rc.pariwar_id = ${input.pariwarId} AND rc.status = 'open'${inDistrict} AND ${listedSql()}`,
  );
  return res.rows[0]?.n ?? 0;
}

interface ReachCheckKey {
  readonly pariwarId: PariwarId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly checkId: string;
}

/**
 * The check's status when it is THIS worker's in THIS Pariwar and its person is on the list (AC7), else `null` — read by {@link lockOpenReachCheck}
 * BEFORE any audit line, so a pure refusal writes none. ⚠ A check the worker took back still answers `withdrawn`: "already closed", ⛔ "not found".
 */
export async function getReachCheckStatus(
  client: pg.PoolClient,
  input: ReachCheckKey & { readonly lock?: boolean },
): Promise<FieldWorkerReachCheckStatus | null> {
  await assertScope(client, input.pariwarId);
  const lock = input.lock === true ? sql` FOR SHARE OF rc` : sql``;
  const res = await bindScopedDb(client).execute<{ status: FieldWorkerReachCheckStatus }>(
    sql`SELECT rc.status FROM ${LIST_FROM}
         WHERE rc.pariwar_id = ${input.pariwarId} AND rc.field_worker_id = ${input.fieldWorkerId} AND rc.check_id = ${input.checkId} AND ${listedSql()}${lock}`,
  );
  return res.rows[0]?.status ?? null;
}

// ── The officer's write, and the number ──────────────────────────────────────────────────────────────────────────────────────────────

export interface CloseReachCheckInput extends ReachCheckKey {
  readonly outcome: FieldWorkerReachCheckOutcome;
  readonly checkedBy: string;
  /** The officer's CURRENT display name (6.11 R5). */
  readonly checkedByDisplay: string;
}

/**
 * AC8 — record the officer's answer: `open → checked`, exactly once (I6). The UPDATE matches the check only while it is OPEN and THIS worker's, so a
 * second answer, or one that lost to the worker's take-back, waits on the row lock and then matches nothing. Records NOTHING else (I1).
 * @throws FieldWorkerReachCheckAlreadyClosedError | FieldWorkerReachCheckNotFoundError
 */
export async function closeReachCheck(client: pg.PoolClient, input: CloseReachCheckInput): Promise<{ checkedAt: Date }> {
  await assertScope(client, input.pariwarId);
  const key = [input.pariwarId, input.fieldWorkerId, input.checkId];
  const res = await client.query<{ checked_at: Date }>(
    `UPDATE field_worker_reach_checks
        SET status = 'checked', checked_at = clock_timestamp(), checked_by = $4, checked_by_display = $5, outcome = $6
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND check_id = $3 AND status = 'open'
      RETURNING checked_at`,
    [...key, input.checkedBy, input.checkedByDisplay, input.outcome],
  );
  const row = res.rows[0];
  if (row !== undefined) return { checkedAt: row.checked_at };
  const exists = await client.query('SELECT 1 FROM field_worker_reach_checks WHERE pariwar_id = $1 AND field_worker_id = $2 AND check_id = $3', key);
  if ((exists.rowCount ?? 0) > 0) throw new FieldWorkerReachCheckAlreadyClosedError();
  throw new FieldWorkerReachCheckNotFoundError(input.checkId);
}

/**
 * AC8, AC11 — ONE check re-judged for the officer's act: is it still open and listed NOW, and whom is it about. In order, in the caller's transaction,
 * which must stay open until the act is done: (1) the member the check is about; (2) that member's claim-intake lock, so a death cannot be reported, and
 * the person cannot be erased or withdraw, between this judgement and the answer or the showing (⚠ a removal by the Trust takes no lock); (3) the worker's row `FOR SHARE`, still in the gate's `district`;
 * (4) the check itself, locked: open and listed (AC7). ⭐ The answer and the number take their locks in this ONE order.
 * @throws FieldWorkerReachCheckNotFoundError | FieldWorkerAuthorizationStaleError | FieldWorkerReachCheckAlreadyClosedError
 */
export async function lockOpenReachCheck(client: pg.PoolClient, input: ReachCheckKey & { readonly district: string }): Promise<MemberId> {
  await assertScope(client, input.pariwarId);
  const about = await client.query<{ member_id: string }>(
    `SELECT ma.member_id FROM field_worker_reach_checks rc
       JOIN member_attribution ma ON ma.pariwar_id = rc.pariwar_id AND ma.attribution_id = rc.attribution_id
      WHERE rc.pariwar_id = $1 AND rc.field_worker_id = $2 AND rc.check_id = $3`,
    [input.pariwarId, input.fieldWorkerId, input.checkId],
  );
  const memberId = about.rows[0]?.member_id as MemberId | undefined;
  if (memberId === undefined) throw new FieldWorkerReachCheckNotFoundError(input.checkId);
  const deathReported = await lockAndReadDeathReport(client, input.pariwarId, memberId);
  const worker = await lockFieldWorkerForCodeRead(bindScopedDb(client), input.pariwarId, input.fieldWorkerId);
  if (worker === null || worker.district !== input.district) throw new FieldWorkerAuthorizationStaleError(input.fieldWorkerId, input.district);
  const status = deathReported ? null : await getReachCheckStatus(client, { ...input, lock: true });
  if (status === null) throw new FieldWorkerReachCheckNotFoundError(input.checkId);
  if (status !== 'open') throw new FieldWorkerReachCheckAlreadyClosedError();
  return memberId;
}
