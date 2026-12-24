// THE OTHER PARIWAR IS TOLD — the fraud register ban's Pariwar Admin EMAIL, the domain half (Story 6.22d, AC10; DL10 A — author-commit
// `2026-12-23-622`; the Panel's `2026-12-24-623` Q6 A: "every Pariwar Admin of another affected Pariwar is emailed and sees who and
// when, ⛔ why", widening `2026-11-21-480` F5 B; ADR-0052). Transport-free; ⛔ nothing here decrypts (the jobs child does, AFTER the
// claiming commit). ⭐ A MIRROR of Story 13.1g's `../field-worker/notice-email.ts` (itself 11b.4a's `../memorial/takedown-approver-email.ts`
// and 6.25's `../claim/suspicion-staff-email.ts`) — the same lease, park, give-up, compare-and-set and transient note — on migration
// 0243's outbox, keyed `(told Pariwar, ban, recipient)`.
//
// ⭐ THE WRITE is the IMPOSING transaction's (DL10 A: "rows written in the imposing tx"): `recordFraudBanPariwarAdminEmails` runs while
// the API orchestrator's transaction is re-scoped to the Pariwar being TOLD (DL5 A / DL15 A), AFTER the origin scope wrote the ban's
// keys. ONE `due` row per Pariwar Admin who passes Q5 (`./pariwar-admin-email-read.ts`); ⛔ none ⇒ ONE `no_target` row. ⛔ Claim freeze.
// Written ONCE per (told Pariwar, ban): a second call writes ⛔ row (the recipients are frozen at the act).
// ⭐ THE ONE DEPARTURE from 13.1g / 11b.4a (0243's header): their sweeps CREATE the row at the first claim; here it pre-exists as `due`,
// so the claim moves `due → attempting` (or `due → skipped` when Q5 now fails — nothing was tried). The rest is 13.1g's.
// ⭐ THE Q-2 RULE, 13.1g's (ADR-0045), on this table: every `due` row is emailed — EXCEPT one that expires under the held-backlog cutoff
// (3 IST days, `suspicionStaffEmailReclaimCutoff`): (i) a row still `due` (⛔ claimed) by the cutoff is NEVER emailed — it stays `due`,
// ⛔ selected again (13.1g's "no email row by the cutoff"); (ii) a send still `attempting` 3 IST days after its first claim (parked time
// not counted) is given up. Either way the fraud register page still shows the ban (the console half).
// ⭐ THE DEDUP IS THE UNIQUE KEY + A ROW-KEYED ADVISORY LOCK in the claim (13.1g's notice lock, on the outbox row's own id).
// ⚠ DELIBERATE (13.1g's G18): the child runs on the jobs pool inside `withPariwarScope`, which sets `app.pariwar_id` and ⛔ role — on a
// BYPASSRLS login RLS does ⛔ separate Pariwars there, so EVERY per-row statement below carries an explicit `pariwar_id` predicate. It
// also stays inside 0243's `twt_app` column grants, so it is right under `SET LOCAL ROLE twt_app` too. RE-EXAMINE when roster Row 26
// chooses the jobs login's posture, or any per-row statement loses its `pariwar_id`.
// ⛔⛔ NOTHING here writes a ban, a ban step or key, a membership, a moderation row, `events_log`, `role_grants`, `users` or
// `admin_credentials` (`apps/jobs/tests/fraud-ban-pariwar-admin-email-no-decision.test.ts`).
// ⚠ ⛔ Never a Drizzle correlated subquery — raw SQL with explicit `fa_` aliases ([[project_epic6_drizzle_correlated_subquery_bug]]).

import { type SQL, sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type pg from 'pg';

import {
  STAFF_EMAIL_SEND_LEASE_MS,
  SUSPICION_STAFF_EMAIL_PARKED_BY,
  SUSPICION_STAFF_EMAIL_RECLAIM_DAYS,
  sanitizeProviderErrorName,
  suspicionStaffEmailReclaimCutoff,
} from '../claim/suspicion-staff-email.js';
import type { Db } from '../db.js';
import type { FraudRegisterBanId, PariwarId, UserId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN } from '../schema/fraud_ban_pariwar_admin_emails.js';
import { fraudBanPariwarAdminEmailEligibleSql } from './pariwar-admin-email-read.js';

/** The sweep's page size cap. */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PAGE_CAP = 1000;
/** The held-backlog cutoff and the give-up — 6.25's 3 IST calendar days (the Q-2 rule's exception). */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_RECLAIM_DAYS = SUSPICION_STAFF_EMAIL_RECLAIM_DAYS;
/** The claiming transaction's wait on the row lock (`SET LOCAL`). */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LOCK_TIMEOUT = '30s';
/** THE LEASE — 6.25's (30 min). */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS = STAFF_EMAIL_SEND_LEASE_MS;
/** THE PARKED MARKER — 6.25's value; ⚠ LOCKSTEP with 0243's `…_parked_check` and the trigger (both hard-code `sweep:held`). */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY = SUSPICION_STAFF_EMAIL_PARKED_BY;

type Queryable = Pick<pg.Pool, 'query'> | Pick<pg.PoolClient, 'query'>;

const dialect = new PgDialect();

async function run<T extends pg.QueryResultRow>(q: Queryable, statement: SQL): Promise<T[]> {
  const { sql: text, params } = dialect.sqlToQuery(statement);
  const { rows } = await q.query<T>(text, params as unknown[]);
  return rows;
}

function toDate(v: Date | string): Date {
  return v instanceof Date ? v : new Date(v);
}

// ── The `detail` vocabulary — ONE builder; ⛔ no free text, ⛔ never provider message text ───────────────────────────────────

/** Why ⛔ address could be used after `begun`. ⚠ LOCKSTEP with 0243's grammar. */
export const FRAUD_BAN_PARIWAR_ADMIN_EMAIL_ERROR_REASONS = ['no_address', 'invalid_address'] as const;
export type FraudBanPariwarAdminEmailErrorReason = (typeof FRAUD_BAN_PARIWAR_ADMIN_EMAIL_ERROR_REASONS)[number];

export type FraudBanPariwarAdminEmailDetailInput =
  | { readonly kind: 'no_pariwar_admin' }
  | { readonly kind: 'not_eligible' }
  | { readonly kind: 'transient'; readonly name: string }
  | { readonly kind: 'held'; readonly name: string }
  | { readonly kind: 'pre_call'; readonly step: 'read_failed' | 'decrypt_failed' | 'render_failed' }
  | { readonly kind: 'rejected'; readonly http: number; readonly name: string }
  | { readonly kind: 'error'; readonly reason: FraudBanPariwarAdminEmailErrorReason }
  | { readonly kind: 'exhausted_three_days' }
  | { readonly kind: 'recheck_not_eligible' };

/** ⭐ THE ONLY way a `detail` / `first_detail` is built (0243 CHECKs ≤ 200 chars and the grammar). */
export function fraudBanPariwarAdminEmailDetail(d: FraudBanPariwarAdminEmailDetailInput): string {
  switch (d.kind) {
    case 'no_pariwar_admin':
      return 'no_pariwar_admin';
    case 'not_eligible':
      return 'skipped:not_eligible';
    case 'transient':
      return `transient:${sanitizeProviderErrorName(d.name)}`;
    case 'held':
      return `held:${sanitizeProviderErrorName(d.name)}`;
    case 'pre_call':
      return `transient:${d.step}`;
    case 'rejected':
      return `rejected:${String(Number.isInteger(d.http) && d.http >= 100 && d.http <= 599 ? d.http : 0)}:${sanitizeProviderErrorName(d.name)}`;
    case 'error':
      return `error:${d.reason}`;
    case 'exhausted_three_days':
      return 'exhausted:attempting_three_days';
    case 'recheck_not_eligible':
      return 'exhausted:recheck_not_eligible';
  }
}

const DETAIL_PATTERN = new RegExp(FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN);

/** Does `detail` match the vocabulary's grammar (0243's CHECK — the SAME pattern)? */
export function isFraudBanPariwarAdminEmailDetail(detail: string): boolean {
  return DETAIL_PATTERN.test(detail);
}

function assertDetail(detail: string | null): void {
  if (detail !== null && !isFraudBanPariwarAdminEmailDetail(detail)) {
    throw new Error('[fraud-ban-pariwar-admin-email] a detail outside the fixed vocabulary — build it with fraudBanPariwarAdminEmailDetail');
  }
}

// ── The WRITE — in the imposing transaction, scoped to the Pariwar being told ─────────────────────────────────────────────────

export interface RecordFraudBanPariwarAdminEmailsInput {
  readonly banId: FraudRegisterBanId;
  /** The Pariwar being TOLD — the caller's transaction is scoped to it; ⛔ the ban's origin. */
  readonly pariwarId: PariwarId;
}

export interface RecordFraudBanPariwarAdminEmailsResult {
  /** The rows written NOW — one `due` row per eligible Pariwar Admin, or the ONE `no_target` row; 0 on a second call. */
  readonly rows: number;
  /** The `no_target` row was written NOW — ⛔ Pariwar Admin there can be emailed (the caller may log it; the register page still shows the ban). */
  readonly noTarget: boolean;
}

/**
 * ⭐ AC10 — the outbox rows for ONE told Pariwar, on the ONE client of the caller's imposing transaction, which is scoped to
 * `input.pariwarId` (as `twt_app`: 0243's INSERT policy and column grant, `role_grants`' read policy). Recipients = every Pariwar Admin
 * of that Pariwar passing Q5 (active, an admin login, a `pariwar_admin` grant scoped `pariwar` to it) — ⛔ claim freeze; ⛔ any ⇒ ONE
 * `no_target` row. ONCE per (told Pariwar, ban): a Pariwar that already holds ANY row for the ban gets ⛔ more (a second impose
 * attempt writes none). Concurrent calls for one ban are serialised by the caller's subject lock (`persist.ts`, TR4); the UNIQUE key
 * backs the recipient rows. ⛔ Never catch a DB error inside the caller's transaction.
 * @throws Error the precondition fails: ⛔ `member_id` key of this ban names `input.pariwarId`, or it IS the ban's origin (the origin
 *   is ⛔ told by email — DL10 A / AC10: "rows only for the other Pariwar, none for the origin"). The keys are written BEFORE the hop.
 */
export async function recordFraudBanPariwarAdminEmails(
  client: pg.PoolClient,
  input: RecordFraudBanPariwarAdminEmailsInput,
): Promise<RecordFraudBanPariwarAdminEmailsResult> {
  const banId = String(input.banId).toLowerCase();
  const pariwarId = String(input.pariwarId).toLowerCase();
  // The precondition — explicit predicates (⛔ RLS alone), so it holds on any login. `ban_pariwar_id` is the ban's ORIGIN.
  const [told] = await run<{ ok: boolean }>(
    client,
    sql`SELECT EXISTS (SELECT 1 FROM fraud_register_ban_keys fa_k
                        WHERE fa_k.ban_id = ${banId}::uuid AND fa_k.key_kind = 'member_id'
                          AND fa_k.key_pariwar_id = ${pariwarId}::uuid AND fa_k.ban_pariwar_id <> ${pariwarId}::uuid) AS ok`,
  );
  if (!told?.ok) {
    throw new Error(`[fraud-ban-pariwar-admin-email] ban ${banId} ended ⛔ membership in Pariwar ${pariwarId} outside its origin — ⛔ told`);
  }
  const noRowYet = sql`NOT EXISTS (SELECT 1 FROM fraud_ban_pariwar_admin_emails fa_x
                                    WHERE fa_x.pariwar_id = ${pariwarId}::uuid AND fa_x.ban_id = ${banId}::uuid)`;
  const recipients = await run<{ notice_id: string }>(
    client,
    sql`INSERT INTO fraud_ban_pariwar_admin_emails (pariwar_id, ban_id, recipient_user_id, outcome)
        SELECT ${pariwarId}::uuid, ${banId}::uuid, fa_r.user_id, 'due'
          FROM (SELECT DISTINCT fa_rg.user_id
                  FROM role_grants fa_rg
                 WHERE fa_rg.pariwar_id = ${pariwarId}::uuid
                   AND fa_rg.role = 'pariwar_admin'
                   AND ${fraudBanPariwarAdminEmailEligibleSql(sql`fa_rg.user_id`, sql`${pariwarId}::uuid`)}) fa_r
         WHERE ${noRowYet}
        ON CONFLICT ON CONSTRAINT fraud_ban_pariwar_admin_emails_pariwar_ban_recipient_uq DO NOTHING
        RETURNING notice_id`,
  );
  if (recipients.length > 0) return { rows: recipients.length, noTarget: false };
  // ⛔ Pariwar Admin can be emailed — ONE `no_target` row (0187's MP11 form), only where the Pariwar holds ⛔ row for the ban yet.
  const noTarget = await run<{ notice_id: string }>(
    client,
    sql`INSERT INTO fraud_ban_pariwar_admin_emails (pariwar_id, ban_id, recipient_user_id, outcome, detail)
        SELECT ${pariwarId}::uuid, ${banId}::uuid, NULL, 'no_target', ${fraudBanPariwarAdminEmailDetail({ kind: 'no_pariwar_admin' })}
         WHERE ${noRowYet}
        ON CONFLICT ON CONSTRAINT fraud_ban_pariwar_admin_emails_pariwar_ban_recipient_uq DO NOTHING
        RETURNING notice_id`,
  );
  return { rows: noTarget.length, noTarget: noTarget.length > 0 };
}

// ── The selector — cross-tenant, BYPASSRLS pool, keyset-paged on `notice_id`, clamped ──────────────────────────────────────────

/** One due outbox row — ids and a flag ONLY. */
export interface DueFraudBanPariwarAdminEmail {
  readonly pariwarId: PariwarId;
  readonly noticeId: string;
  /** An `attempting` row — the predicate was bypassed so its locked re-check finishes it. */
  readonly hasAttemptingRow: boolean;
}

export interface DueFraudBanPariwarAdminEmailPage {
  readonly due: readonly DueFraudBanPariwarAdminEmail[];
  /** The keyset cursor: the page's last `notice_id` (⛔ a timestamp — a JS `Date` drops microseconds). */
  readonly last: string | null;
  readonly scanned: number;
}

/**
 * ⭐ The due rows, one keyset page. Two disjoint branches:
 *   (i) every `due` row created at or after the held-backlog cutoff (`suspicionStaffEmailReclaimCutoff(now)` — the give-up's own
 *       cutoff, so one clock rules both); a `due` row older than it is ⛔ selected again (the Q-2 rule's exception (i));
 *   (ii) every `attempting` row, whatever its age — its locked re-check finishes it (a row parked by a held run is otherwise never
 *       selected again).
 *
 * ── DELIBERATE: a CROSS-TENANT READ on the BYPASSRLS pool (family 9) ──
 * The sweep has ⛔ tenant to start from. It RETURNS ids only (`notice_id`, `pariwar_id`, a boolean) and reads ⛔ identity data (Q5 runs
 * in the child, under the lock). ⛔ PII and ⛔ value from one tenant reaches another; every write that follows runs in the child's own
 * `withPariwarScope` transaction with an explicit `pariwar_id` predicate. RE-EXAMINE when: the result carries more than ids / flags, the
 * read projects a content column, a write is added on this pool, the pool loses BYPASSRLS, or a per-tenant scheduler exists.
 */
export async function selectDueFraudBanPariwarAdminEmails(
  q: Queryable,
  input: { readonly after: string | null; readonly limit: number; readonly now: Date; readonly allow: readonly string[] | null },
): Promise<DueFraudBanPariwarAdminEmailPage> {
  const size = clampLimit(input.limit, { default: FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PAGE_CAP, cap: FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PAGE_CAP });
  // ⚠ `sql.param` — a bare array in a Drizzle template is EXPANDED into one parameter per element.
  const allow = input.allow === null ? sql`` : sql` AND fa_e.pariwar_id = ANY(${sql.param([...input.allow])}::uuid[])`;
  const after = input.after === null ? sql`` : sql` AND fa_e.notice_id > ${input.after}::uuid`;
  const cutoff = suspicionStaffEmailReclaimCutoff(input.now);
  const rows = await run<{ notice_id: string; pariwar_id: string; has_attempting: boolean }>(
    q,
    sql`
      SELECT fa_e.notice_id, fa_e.pariwar_id, (fa_e.outcome = 'attempting') AS has_attempting
        FROM fraud_ban_pariwar_admin_emails fa_e
       WHERE ((fa_e.outcome = 'due' AND fa_e.created_at >= ${cutoff}::timestamptz) OR fa_e.outcome = 'attempting')${allow}${after}
       ORDER BY fa_e.notice_id ASC
       LIMIT ${sql.raw(String(size))}
    `,
  );
  const due = rows.map((r) => ({ pariwarId: r.pariwar_id as PariwarId, noticeId: r.notice_id, hasAttemptingRow: r.has_attempting }));
  return { due, last: rows.at(-1)?.notice_id ?? null, scanned: rows.length };
}

// ── The give-up and the hold park — 6.25's, on this table ─────────────────────────────────────────────────────────────────────

/** The held-backlog cutoff: 00:00 IST of (today − 2) — a `due` row created before it is ⛔ emailed; an `attempting` row aging from before it is given up. */
export function fraudBanPariwarAdminEmailReclaimCutoff(now: Date): Date {
  return suspicionStaffEmailReclaimCutoff(now);
}

/**
 * THE EXHAUSTED-ROW FINALISER (the Q-2 rule's exception (ii)): every `attempting` row whose `aging_since` is before `cutoff`, claimed
 * before the lease and ⛔ parked ⇒ `error` / `exhausted:attempting_three_days`, `may_have_sent`. Run ONLY on an un-held run. Returns
 * the rows, for the caller's ONE alarm.
 *
 * ── DELIBERATE: a CROSS-TENANT WRITE on the BYPASSRLS pool (family 9) ──
 * A time bound over EVERY tenant's rows; its predicate and its effect read and write ⛔ nothing tenant-derived — ⛔ PII, ⛔ cross-row
 * join; `allow` (tests) narrows it. RE-EXAMINE when: it writes a value derived from another row or tenant, the pool loses BYPASSRLS, a
 * per-tenant scheduler exists, or the lease approaches the reclaim horizon.
 */
export async function expireExhaustedFraudBanPariwarAdminEmails(
  q: Queryable,
  input: { readonly cutoff: Date; readonly now: Date; readonly allow: readonly string[] | null },
): Promise<{ readonly noticeId: string; readonly pariwarId: PariwarId }[]> {
  const { rows } = await q.query<{ notice_id: string; pariwar_id: string }>(
    `UPDATE fraud_ban_pariwar_admin_emails
        SET outcome = 'error',
            may_have_sent = true,
            first_detail = COALESCE(first_detail, detail),
            detail = $4,
            updated_at = clock_timestamp()
      WHERE outcome = 'attempting' AND aging_since < $1 AND claimed_at < $3 AND claimed_by_job <> $5
        AND ($2::uuid[] IS NULL OR pariwar_id = ANY($2::uuid[]))
      RETURNING notice_id, pariwar_id`,
    [
      input.cutoff,
      input.allow === null ? null : [...input.allow],
      new Date(input.now.getTime() - FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS),
      fraudBanPariwarAdminEmailDetail({ kind: 'exhausted_three_days' }),
      FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY,
    ],
  );
  return rows.map((r) => ({ noticeId: r.notice_id, pariwarId: r.pariwar_id as PariwarId }));
}

/**
 * THE HOLD PARK (6.25's `parkHeldSuspicionStaffEmails`, on this table): on a HELD run, every `attempting` row past the lease is marked
 * parked, so the give-up cannot burn it while ⛔ retry runs; the next child re-claims it (crediting the parked time). A `due` row is
 * ⛔ touched (⛔ claimed — nothing to park). Returns how many.
 *
 * ── DELIBERATE: a CROSS-TENANT WRITE on the BYPASSRLS pool (family 9) ── the give-up's twin; same bounds, same RE-EXAMINE list.
 */
export async function parkHeldFraudBanPariwarAdminEmails(q: Queryable, input: { readonly now: Date; readonly allow: readonly string[] | null }): Promise<number> {
  const { rowCount } = await q.query(
    `UPDATE fraud_ban_pariwar_admin_emails
        SET claimed_by_job = $3, parked_at = $4, updated_at = clock_timestamp()
      WHERE outcome = 'attempting' AND claimed_at < $1 AND claimed_by_job <> $3
        AND ($2::uuid[] IS NULL OR pariwar_id = ANY($2::uuid[]))`,
    [new Date(input.now.getTime() - FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS), input.allow === null ? null : [...input.allow], FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY, input.now],
  );
  return rowCount ?? 0;
}

// ── The claiming transaction ──────────────────────────────────────────────────────────────────────────────────────────────────

export type BeginFraudBanPariwarAdminEmailResult =
  | {
      readonly kind: 'begun';
      readonly noticeId: string;
      /** The row's recipient — the ONLY person this email may go to (⛔ re-derived). */
      readonly recipientUserId: UserId;
      readonly attemptCount: number;
      /** The row's `detail` BEFORE this claim cleared it — the held-fault alarm's "is this fault new?". */
      readonly previousDetail: string | null;
      readonly mayHaveSent: boolean;
    }
  | { readonly kind: 'already_final' }
  | { readonly kind: 'held_by_other' }
  /** A `due` row that expired under the backlog cutoff — nothing written or sent (the Q-2 rule's exception (i)). */
  | { readonly kind: 'past_cutoff' }
  /** A `due` row whose recipient is ⛔ eligible (Q5) — finished `skipped`; nothing sent. */
  | { readonly kind: 'skipped' }
  /** An existing `attempting` row finished `error` by a failed re-check — the caller ALWAYS alarms "may have sent". */
  | { readonly kind: 'expired'; readonly detail: string };

interface OutboxRow {
  outcome: string;
  recipient_user_id: string | null;
  detail: string | null;
  claimed_at: Date | string | null;
  claimed_by_job: string | null;
  within_backlog: boolean;
}

/** A compare-and-set on the row matched nothing: it is still `attempting` under another holder (`held_by_other`), or it has finished (`already_final`). */
async function rowMovedOn(client: pg.PoolClient, pariwarId: PariwarId, noticeId: string): Promise<{ kind: 'held_by_other' } | { kind: 'already_final' }> {
  const current = (
    await client.query<{ outcome: string }>(`SELECT outcome FROM fraud_ban_pariwar_admin_emails WHERE pariwar_id = $1 AND notice_id = $2`, [pariwarId, noticeId])
  ).rows[0];
  return current?.outcome === 'attempting' ? { kind: 'held_by_other' } : { kind: 'already_final' };
}

/**
 * ⭐ THE CLAIMING TRANSACTION — on the ONE client of the caller's scope transaction: take the row lock, read the row, re-check Q5 under
 * the lock, and claim (or finish) the row. ⛔ KMS, ⛔ decrypt, ⛔ address here — the caller COMMITS, then reads Q2, decrypts and sends.
 * ⛔ Never catch a DB error inside this transaction.
 * @throws Error the row is missing under this Pariwar — a data fault (rows are ⛔ deleted but by the `claims` teardown cascade).
 */
export async function beginFraudBanPariwarAdminEmail(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly noticeId: string; readonly jobId: string; readonly now: Date | (() => Date) },
): Promise<BeginFraudBanPariwarAdminEmailResult> {
  const { pariwarId, jobId } = input;
  const noticeId = String(input.noticeId).toLowerCase();
  await client.query(`SET LOCAL lock_timeout = '${FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LOCK_TIMEOUT}'`);
  await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`fraud-ban-pariwar-admin-email:${noticeId}`]);
  // 13.1g CR1: the clock is read AFTER waiting for the lock, which may itself cross midnight IST.
  const now = typeof input.now === 'function' ? input.now() : input.now;
  const row = (
    await client.query<OutboxRow>(
      `SELECT outcome, recipient_user_id, detail, claimed_at, claimed_by_job, created_at >= $3::timestamptz AS within_backlog
         FROM fraud_ban_pariwar_admin_emails WHERE pariwar_id = $1 AND notice_id = $2`,
      [pariwarId, noticeId, fraudBanPariwarAdminEmailReclaimCutoff(now)],
    )
  ).rows[0];
  if (!row) throw new Error(`[fraud-ban-pariwar-admin-email] row ${noticeId} is missing under Pariwar ${pariwarId}`);
  if (row.outcome !== 'due' && row.outcome !== 'attempting') return { kind: 'already_final' };
  // ⛔ An `attempting` row has a NULL recipient (0243: NULL ⇔ `no_target`, a final row).
  const recipientUserId = row.recipient_user_id as UserId;
  const due = row.outcome === 'due';
  // A queued envelope is not a claim: re-check the floor before the FIRST claim; an `attempting` row keeps park / retry recovery.
  if (due && !row.within_backlog) return { kind: 'past_cutoff' };
  if (!due) {
    const ownRetry = row.claimed_by_job === jobId;
    const parked = row.claimed_by_job === FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY;
    const leaseExpired = row.claimed_at !== null && toDate(row.claimed_at).getTime() < now.getTime() - FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS;
    if (!ownRetry && !parked && !leaseExpired) return { kind: 'held_by_other' };
  }

  // ⭐ Q5 — the ONE re-check. It only REMOVES: the recipient is the row's.
  const [check] = await run<{ eligible: boolean }>(
    client,
    sql`SELECT ${fraudBanPariwarAdminEmailEligibleSql(sql`${recipientUserId}::uuid`, sql`${pariwarId}::uuid`)} AS eligible`,
  );
  if (!check?.eligible) {
    if (due) {
      const skipped = await client.query(
        `UPDATE fraud_ban_pariwar_admin_emails
            SET outcome = 'skipped', detail = $3, updated_at = clock_timestamp()
          WHERE pariwar_id = $1 AND notice_id = $2 AND outcome = 'due'`,
        [pariwarId, noticeId, fraudBanPariwarAdminEmailDetail({ kind: 'not_eligible' })],
      );
      return (skipped.rowCount ?? 0) === 0 ? rowMovedOn(client, pariwarId, noticeId) : { kind: 'skipped' };
    }
    const detail = fraudBanPariwarAdminEmailDetail({ kind: 'recheck_not_eligible' });
    // 13.1g R2-1: the SAME holder / lease predicate as the re-claim below — a holder can refresh `claimed_at` between the read above and
    // this UPDATE (the transient note takes no advisory lock); without it a live holder's row is forced to `error`.
    const expired = await client.query(
      `UPDATE fraud_ban_pariwar_admin_emails
          SET outcome = 'error', may_have_sent = true, first_detail = COALESCE(first_detail, detail), detail = $3,
              claimed_by_job = $4, claimed_at = $5, parked_at = NULL, updated_at = clock_timestamp()
        WHERE pariwar_id = $1 AND notice_id = $2 AND outcome = 'attempting'
          AND (claimed_by_job = $4 OR claimed_by_job = $6 OR claimed_at < $7)`,
      [pariwarId, noticeId, detail, jobId, now, FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY, new Date(now.getTime() - FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS)],
    );
    if ((expired.rowCount ?? 0) === 0) return rowMovedOn(client, pariwarId, noticeId);
    return { kind: 'expired', detail };
  }

  let claimed: { attempt_count: number; may_have_sent: boolean } | undefined;
  if (due) {
    // The FIRST claim: `due → attempting`; the give-up's clock starts NOW (0243's trigger lets this one claim move `aging_since` forward).
    claimed = (
      await client.query<{ attempt_count: number; may_have_sent: boolean }>(
        `UPDATE fraud_ban_pariwar_admin_emails
            SET outcome = 'attempting', claimed_at = $3, claimed_by_job = $4,
                aging_since = GREATEST(aging_since, $3::timestamptz), updated_at = clock_timestamp()
          WHERE pariwar_id = $1 AND notice_id = $2 AND outcome = 'due'
          RETURNING attempt_count, may_have_sent`,
        [pariwarId, noticeId, now, jobId],
      )
    ).rows[0];
  } else {
    claimed = (
      await client.query<{ attempt_count: number; may_have_sent: boolean }>(
        `UPDATE fraud_ban_pariwar_admin_emails
            SET claimed_at = $3, claimed_by_job = $4, attempt_count = attempt_count + 1,
                -- 6.25 / decision -301: a PARKED row is credited ONLY the time it sat parked; never backward (the trigger).
                aging_since = CASE WHEN claimed_by_job = $5
                                   THEN aging_since + GREATEST($3::timestamptz - parked_at, interval '0')
                                   ELSE aging_since END,
                parked_at = NULL,
                may_have_sent = may_have_sent OR detail IS NULL,
                first_detail = COALESCE(first_detail, detail), detail = NULL, updated_at = clock_timestamp()
          WHERE pariwar_id = $1 AND notice_id = $2 AND outcome = 'attempting'
            AND (claimed_by_job = $4 OR claimed_by_job = $5 OR claimed_at < $6)
          RETURNING attempt_count, may_have_sent`,
        [pariwarId, noticeId, now, jobId, FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY, new Date(now.getTime() - FRAUD_BAN_PARIWAR_ADMIN_EMAIL_LEASE_MS)],
      )
    ).rows[0];
  }
  if (!claimed) return rowMovedOn(client, pariwarId, noticeId);
  return {
    kind: 'begun',
    noticeId,
    recipientUserId,
    attemptCount: claimed.attempt_count,
    previousDetail: due ? null : row.detail,
    mayHaveSent: claimed.may_have_sent,
  };
}

// ── The compare-and-set and the transient note ────────────────────────────────────────────────────────────────────────────────

/** ⭐ `attempting` → final, only by the job holding the row. `null` ⇒ the row moved on (the caller alarms). */
export async function finaliseFraudBanPariwarAdminEmail(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly noticeId: string;
    readonly jobId: string;
    readonly outcome: 'accepted' | 'rejected' | 'error';
    readonly providerMessageId?: string | null;
    readonly detail?: string | null;
  },
): Promise<{ readonly mayHaveSent: boolean } | null> {
  assertDetail(input.detail ?? null);
  const result = await db.execute<{ may_have_sent: boolean }>(sql`
    UPDATE fraud_ban_pariwar_admin_emails
       SET outcome = ${input.outcome},
           provider_message_id = ${input.providerMessageId ?? null},
           detail = ${input.detail ?? null},
           updated_at = clock_timestamp()
     WHERE pariwar_id = ${input.pariwarId}
       AND notice_id = ${input.noticeId}::uuid
       AND outcome = 'attempting'
       AND claimed_by_job = ${input.jobId}
    RETURNING may_have_sent
  `);
  const row = result.rows?.[0];
  return row ? { mayHaveSent: row.may_have_sent } : null;
}

/** A TRANSIENT failure (incl. the HELD class): keep `attempting`, record the detail, refresh the lease. Returns the row count. */
export async function noteFraudBanPariwarAdminEmailTransient(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly noticeId: string;
    readonly jobId: string;
    readonly detail: string;
    readonly mayHaveSent: boolean;
    readonly now: Date;
  },
): Promise<number> {
  assertDetail(input.detail);
  const result = await db.execute<{ notice_id: string }>(sql`
    UPDATE fraud_ban_pariwar_admin_emails
       SET detail = ${input.detail},
           may_have_sent = may_have_sent OR ${input.mayHaveSent},
           claimed_at = ${input.now},
           updated_at = clock_timestamp()
     WHERE pariwar_id = ${input.pariwarId}
       AND notice_id = ${input.noticeId}::uuid
       AND outcome = 'attempting'
       AND claimed_by_job = ${input.jobId}
     RETURNING notice_id
  `);
  return result.rows?.length ?? 0;
}
