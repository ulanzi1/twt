// The PATTERNS TO CHECK — the store's reads and its two writes — Story 13.6 (Task 2.3; AC1, AC3; I1–I7; decision `2026-12-24-628` QE5 A,
// QE10 A, QE12 A, QE13 A). The table is `field_worker_signals` (migration 0246; `schema/field_worker_signals.ts`).
//
//   · `findSignalPariwars` — the SWEEP's Pariwar source (across tenants, a pool; bounded).
//   · `openSignal`      — the SWEEP's one write: an OPEN pattern with the numbers and the thresholds in force (`INSERT … ON CONFLICT DO
//                         NOTHING` on the one-open-per-(worker, kind) index — a lost race throws, so the caller's audit wrapper writes its
//                         `_rolled_back` twin). Called inside the sweep's `withPariwarScope` on the jobs login.
//   · `listSignals`     — a keyset page (`opened_at DESC, signal_id DESC` — ⛔ any other order, I3), joined to the worker's CURRENT row
//                         (name ciphertext, state, district); filtered by status, by the worker's CURRENT district, or to one worker.
//   · `countOpenSignals` — the open count, scoped exactly as the queue (TR12).
//   · `reviewSignal`    — the officer's one write: `open → reviewed`, ONCE (`expected_status` — I6), with the note ALREADY sealed by the API
//                         (`noteCiphertext` — the domain never sees the plaintext, TR14).
//
// ⭐ I1 — a pattern NEVER ACTS: this file calls ⛔ lifecycle command and writes ⛔ `events_log` / `field_workers` (the source fence,
//   `apps/api/tests/unit/field-worker-signals-fence.test.ts`, reads `commands.ts`'s exports and fails any of them named here).
// ⭐ I4 — every statement binds `pariwar_id`; each function first proves the transaction is scoped to that Pariwar
//   (`assertPariwarScopeSet` + equality — ⛔ `assertTxBoundScope`, which is the attribution-code module's PRIVATE guard, F16).
// ⛔ Imported from `../attribution-code/` (the barrel's rule): the candidate shape is declared here structurally.

import type pg from 'pg';

import { assertPariwarScopeSet } from '../db.js';
import type { FieldWorkerId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import type { FieldWorkerState } from '../schema/field_workers.js';
import type {
  FieldWorkerSignalContext,
  FieldWorkerSignalKind,
  FieldWorkerSignalOutcome,
  FieldWorkerSignalStatus,
} from '../schema/field_worker_signals.js';
import { decodeFieldWorkerCursor, encodeFieldWorkerCursor } from './read.js';

/** One page of the queue or of a worker's panel: 25 at most (each row carries a decrypted name). */
export const FIELD_WORKER_SIGNALS_DEFAULT_LIMIT = 25;
export const FIELD_WORKER_SIGNALS_MAX_LIMIT = 25;

/** The transaction is scoped to another Pariwar than the one asked for — a programming error (500). */
export class FieldWorkerSignalScopeMismatchError extends Error {
  public readonly name = 'FieldWorkerSignalScopeMismatchError';
  public constructor(
    public readonly requested: string,
    public readonly bound: string,
  ) {
    super(`pattern read / write for Pariwar ${requested} on a transaction scoped to ${bound}`);
  }
}

/** An open pattern of this (worker, kind) already exists — the sweep's race backstop (I7). The caller's wrapper rolls back. */
export class FieldWorkerSignalAlreadyOpenError extends Error {
  public readonly name = 'FieldWorkerSignalAlreadyOpenError';
  public constructor(
    public readonly fieldWorkerId: string,
    public readonly kind: string,
  ) {
    super(`an open ${kind} pattern already exists for field worker ${fieldWorkerId}`);
  }
}

/** The pattern is not this worker's in this Pariwar (or does not exist) → 404 `field_worker.signal_not_found`. */
export class FieldWorkerSignalNotFoundError extends Error {
  public readonly name = 'FieldWorkerSignalNotFoundError';
  public constructor(public readonly signalId: string) {
    super(`no pattern ${signalId} for this field worker`);
  }
}

/** The pattern was already reviewed (a second review, or a lost race) → 409 `field_worker.signal_already_reviewed` (I6). */
export class FieldWorkerSignalAlreadyReviewedError extends Error {
  public readonly name = 'FieldWorkerSignalAlreadyReviewedError';
  public constructor(public readonly signalId: string) {
    super(`pattern ${signalId} has already been reviewed`);
  }
}

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) throw new FieldWorkerSignalScopeMismatchError(pariwarId, bound);
}

// ── The sweep's Pariwar source ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** The most Pariwars one tick enumerates — a bound, ⛔ a tuning knob. */
export const SIGNAL_PARIWARS_MAX = 1000;

/**
 * The Pariwars with at least one worker who could be swept (AC1; the Pariwar SOURCE QE11 A's fence entry names). Across tenants, on the
 * sweep's OWN pool (the jobs login is BYPASSRLS — the caller checks `canReadAcrossPariwars` first); returns Pariwar ids only. There is ⛔
 * `pariwars` table (the `contribution-projection-backfill.ts` shape). Ordered so a bounded tick is stable. Here, ⛔ in
 * `attribution-code/signals.ts`: it reads `field_workers` alone, and every export of that module refuses a pool (AT8 v2 i).
 */
export async function findSignalPariwars(pool: Pick<pg.Pool, 'query'>, opts: { limit?: number } = {}): Promise<PariwarId[]> {
  const limit = clampLimit(opts.limit, { default: SIGNAL_PARIWARS_MAX, cap: SIGNAL_PARIWARS_MAX });
  const res = await pool.query<{ pariwar_id: string }>(
    `SELECT DISTINCT fw.pariwar_id FROM field_workers fw
      WHERE fw.current_state IN ('active', 'suspended')
      ORDER BY fw.pariwar_id
      LIMIT $1`,
    [limit],
  );
  return res.rows.map((r) => r.pariwar_id as PariwarId);
}

// ── The sweep's write ────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** What the sweep opens — the detection read's candidate plus the thresholds in force (snapshotted on the row). */
export interface OpenFieldWorkerSignalInput {
  readonly pariwarId: PariwarId;
  /** Caller-minted, so the audit intent can name `field_worker_signal/<id>` before the write. */
  readonly signalId: string;
  readonly fieldWorkerId: FieldWorkerId;
  readonly kind: FieldWorkerSignalKind;
  readonly windowFrom: Date;
  readonly windowTo: Date;
  readonly observed: number;
  /** `few_identity_checked` only; `null` for `many_signups` (the CHECK). */
  readonly checked: number | null;
  readonly thresholdCount: number;
  /** `few_identity_checked` only; `null` for `many_signups` (the CHECK). */
  readonly thresholdPercent: number | null;
}

/**
 * Open ONE pattern (AC1). `client` is the sweep's scoped transaction. `ON CONFLICT DO NOTHING` on the one-open index; a conflict (a race
 * the candidate SQL's open-exclusion did not see) throws `FieldWorkerSignalAlreadyOpenError` so the audit wrapper writes its twin.
 * The composite FK refuses a worker of another Pariwar (I4).
 */
export async function openSignal(client: pg.PoolClient, input: OpenFieldWorkerSignalInput): Promise<{ signalId: string; openedAt: Date }> {
  await assertScope(client, input.pariwarId);
  const res = await client.query<{ signal_id: string; opened_at: Date }>(
    `INSERT INTO field_worker_signals
       (signal_id, pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (pariwar_id, field_worker_id, kind) WHERE status = 'open' DO NOTHING
     RETURNING signal_id, opened_at`,
    [
      input.signalId,
      input.pariwarId,
      input.fieldWorkerId,
      input.kind,
      input.windowFrom,
      input.windowTo,
      input.observed,
      input.checked,
      input.thresholdCount,
      input.thresholdPercent,
    ],
  );
  const row = res.rows[0];
  if (row === undefined) throw new FieldWorkerSignalAlreadyOpenError(input.fieldWorkerId, input.kind);
  return { signalId: row.signal_id, openedAt: row.opened_at };
}

// ── The officers' reads ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A queue / panel row: the pattern, the worker's CURRENT name ciphertext, state and district (QE12). ⛔ A member, ⛔ a recommendation. */
export interface FieldWorkerSignalRow {
  readonly signalId: string;
  readonly fieldWorkerId: FieldWorkerId;
  readonly nameCiphertext: string;
  readonly fieldWorkerState: FieldWorkerState;
  readonly district: string;
  readonly kind: FieldWorkerSignalKind;
  readonly windowFrom: Date;
  readonly windowTo: Date;
  readonly observed: number;
  readonly checked: number | null;
  readonly thresholdCount: number;
  readonly thresholdPercent: number | null;
  readonly openedAt: Date;
  readonly status: FieldWorkerSignalStatus;
  /** `null` while open. `noteCiphertext` is `null` once row 13-1e has scrubbed it (KD2). */
  readonly review: {
    readonly outcome: FieldWorkerSignalOutcome;
    readonly context: FieldWorkerSignalContext | null;
    readonly noteCiphertext: string | null;
    readonly reviewedAt: Date;
    readonly reviewedByDisplay: string;
  } | null;
}

export type FieldWorkerSignalStatusFilter = FieldWorkerSignalStatus | 'all';

/** The keyset position of a row — the exact `opened_at::text` and the signal id (the field-worker list cursor's codec, re-keyed). */
export function encodeFieldWorkerSignalCursor(c: { openedAtExact: string; signalId: string }): string {
  return encodeFieldWorkerCursor({ createdAtExact: c.openedAtExact, fieldWorkerId: c.signalId as FieldWorkerId });
}

/** Strict decode BEFORE any SQL (the list cursor's five steps). @throws FieldWorkerCursorInvalidError */
export function decodeFieldWorkerSignalCursor(s: unknown): { openedAtExact: string; signalId: string } {
  const c = decodeFieldWorkerCursor(s);
  return { openedAtExact: c.createdAtExact, signalId: c.fieldWorkerId };
}

interface SignalSqlRow {
  signal_id: string;
  field_worker_id: string;
  name_ciphertext: string;
  current_state: FieldWorkerState;
  district: string;
  kind: FieldWorkerSignalKind;
  window_from: Date;
  window_to: Date;
  observed: number;
  checked: number | null;
  threshold_count: number;
  threshold_percent: number | null;
  opened_at: Date;
  opened_at_exact: string;
  status: FieldWorkerSignalStatus;
  reviewed_at: Date | null;
  reviewed_by_display: string | null;
  outcome: FieldWorkerSignalOutcome | null;
  context: FieldWorkerSignalContext | null;
  note_ciphertext: string | null;
}

function toRow(r: SignalSqlRow): FieldWorkerSignalRow {
  return {
    signalId: r.signal_id,
    fieldWorkerId: r.field_worker_id as FieldWorkerId,
    nameCiphertext: r.name_ciphertext,
    fieldWorkerState: r.current_state,
    district: r.district,
    kind: r.kind,
    windowFrom: r.window_from,
    windowTo: r.window_to,
    observed: r.observed,
    checked: r.checked,
    thresholdCount: r.threshold_count,
    thresholdPercent: r.threshold_percent,
    openedAt: r.opened_at,
    status: r.status,
    review:
      r.status === 'reviewed'
        ? {
            outcome: r.outcome as FieldWorkerSignalOutcome,
            context: r.context,
            noteCiphertext: r.note_ciphertext,
            reviewedAt: r.reviewed_at as Date,
            reviewedByDisplay: r.reviewed_by_display as string,
          }
        : null,
  };
}

/**
 * One keyset page of patterns (AC3) — the queue (`district` = the worker's CURRENT district, or the whole Pariwar when omitted — the
 * caller's list gate decided which), or one worker's panel (`fieldWorkerId`). `status` defaults to `open`. Ordered `opened_at DESC,
 * signal_id DESC` ONLY (I3). Over-fetches one row for `nextCursor`. A district holding a NUL matches nothing (Postgres `text` holds none —
 * binding one would abort the transaction, 22021).
 * @throws FieldWorkerCursorInvalidError (a malformed cursor, before any SQL — from `decodeFieldWorkerCursor`)
 */
export async function listSignals(
  client: pg.PoolClient,
  input: {
    pariwarId: PariwarId;
    status?: FieldWorkerSignalStatusFilter;
    district?: string;
    fieldWorkerId?: FieldWorkerId;
    cursor?: string;
    limit?: number;
  },
): Promise<{ items: FieldWorkerSignalRow[]; nextCursor: string | null }> {
  if (input.limit !== undefined && !Number.isInteger(input.limit)) throw new RangeError(`listSignals: limit must be an integer, got ${String(input.limit)}`);
  const after = input.cursor === undefined ? null : decodeFieldWorkerSignalCursor(input.cursor);
  await assertScope(client, input.pariwarId);
  if (input.district !== undefined && input.district.includes('\u0000')) return { items: [], nextCursor: null };
  const limit = clampLimit(input.limit, { default: FIELD_WORKER_SIGNALS_DEFAULT_LIMIT, cap: FIELD_WORKER_SIGNALS_MAX_LIMIT });
  const status = input.status ?? 'open';
  const res = await client.query<SignalSqlRow>(
    `SELECT s.signal_id, s.field_worker_id, fw.name_ciphertext, fw.current_state, fw.district, s.kind, s.window_from, s.window_to,
            s.observed, s.checked, s.threshold_count, s.threshold_percent, s.opened_at, s.opened_at::text AS opened_at_exact, s.status,
            s.reviewed_at, s.reviewed_by_display, s.outcome, s.context, s.note_ciphertext
       FROM field_worker_signals s
       JOIN field_workers fw ON fw.pariwar_id = s.pariwar_id AND fw.field_worker_id = s.field_worker_id
      WHERE s.pariwar_id = $1
        AND ($2::text = 'all' OR s.status = $2::text)
        AND ($3::text IS NULL OR fw.district = $3::text)
        AND ($4::uuid IS NULL OR s.field_worker_id = $4::uuid)
        AND ($5::timestamptz IS NULL OR (s.opened_at, s.signal_id) < ($5::timestamptz, $6::uuid))
      ORDER BY s.opened_at DESC, s.signal_id DESC
      LIMIT $7`,
    [input.pariwarId, status, input.district ?? null, input.fieldWorkerId ?? null, after?.openedAtExact ?? null, after?.signalId ?? null, limit + 1],
  );
  const rows = res.rows.slice(0, limit);
  const last = rows.at(-1);
  const nextCursor =
    res.rows.length > limit && last !== undefined ? encodeFieldWorkerSignalCursor({ openedAtExact: last.opened_at_exact, signalId: last.signal_id }) : null;
  return { items: rows.map(toRow), nextCursor };
}

/** The OPEN count, scoped exactly as `listSignals` (TR12): the whole Pariwar, or the workers whose CURRENT district is `district`. */
export async function countOpenSignals(client: pg.PoolClient, input: { pariwarId: PariwarId; district?: string }): Promise<number> {
  await assertScope(client, input.pariwarId);
  if (input.district !== undefined && input.district.includes('\u0000')) return 0;
  const res = await client.query<{ n: number }>(
    `SELECT count(*)::int AS n
       FROM field_worker_signals s
       JOIN field_workers fw ON fw.pariwar_id = s.pariwar_id AND fw.field_worker_id = s.field_worker_id
      WHERE s.pariwar_id = $1 AND s.status = 'open' AND ($2::text IS NULL OR fw.district = $2::text)`,
    [input.pariwarId, input.district ?? null],
  );
  return res.rows[0]?.n ?? 0;
}

/**
 * The pattern's status if it is THIS worker's in THIS Pariwar, else `null` — the review handler's PRE-READ, so a pure refusal (an unknown
 * pattern, one already reviewed) answers BEFORE the audit wrapper and writes ⛔ line (13.1's convention); `reviewSignal` still decides
 * the race under the row lock.
 */
export async function getSignalStatus(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; signalId: string },
): Promise<FieldWorkerSignalStatus | null> {
  await assertScope(client, input.pariwarId);
  const res = await client.query<{ status: FieldWorkerSignalStatus }>(
    'SELECT status FROM field_worker_signals WHERE pariwar_id = $1 AND field_worker_id = $2 AND signal_id = $3',
    [input.pariwarId, input.fieldWorkerId, input.signalId],
  );
  return res.rows[0]?.status ?? null;
}

// ── The officer's write ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ReviewFieldWorkerSignalInput {
  readonly pariwarId: PariwarId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly signalId: string;
  readonly outcome: FieldWorkerSignalOutcome;
  /** Only with `has_reason` (the CHECK; the handler refuses it first — 422). */
  readonly context: FieldWorkerSignalContext | null;
  /** The note, ALREADY sealed by the API (`encryptFieldWorkerField`) — ⛔ plaintext here (TR14). */
  readonly noteCiphertext: string;
  readonly reviewedBy: string;
  /** The reviewer's CURRENT display name (6.11 R5). */
  readonly reviewedByDisplay: string;
}

/**
 * Record the officer's finding (AC3): `open → reviewed`, exactly once (I6). The UPDATE matches the pattern only while it is OPEN and is
 * THIS worker's in THIS Pariwar, so a concurrent second review waits on the row lock and then matches nothing. Zero rows ⇒ the pattern
 * is this worker's and already reviewed (409) or is not this worker's (404). Records NOTHING else — ⛔ the worker, ⛔ the code, ⛔ any
 * credit (I1).
 * @throws FieldWorkerSignalAlreadyReviewedError | FieldWorkerSignalNotFoundError
 */
export async function reviewSignal(client: pg.PoolClient, input: ReviewFieldWorkerSignalInput): Promise<{ reviewedAt: Date }> {
  await assertScope(client, input.pariwarId);
  const res = await client.query<{ reviewed_at: Date }>(
    `UPDATE field_worker_signals
        SET status = 'reviewed', reviewed_at = now(), reviewed_by = $4, reviewed_by_display = $5, outcome = $6, context = $7, note_ciphertext = $8
      WHERE pariwar_id = $1 AND field_worker_id = $2 AND signal_id = $3 AND status = 'open'
      RETURNING reviewed_at`,
    [input.pariwarId, input.fieldWorkerId, input.signalId, input.reviewedBy, input.reviewedByDisplay, input.outcome, input.context, input.noteCiphertext],
  );
  const row = res.rows[0];
  if (row !== undefined) return { reviewedAt: row.reviewed_at };
  const exists = await client.query('SELECT 1 FROM field_worker_signals WHERE pariwar_id = $1 AND field_worker_id = $2 AND signal_id = $3', [
    input.pariwarId,
    input.fieldWorkerId,
    input.signalId,
  ]);
  if ((exists.rowCount ?? 0) > 0) throw new FieldWorkerSignalAlreadyReviewedError(input.signalId);
  throw new FieldWorkerSignalNotFoundError(input.signalId);
}
