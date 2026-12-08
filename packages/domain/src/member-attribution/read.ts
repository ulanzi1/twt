// The people who entered a field worker's code — Story 13.3b (Tasks 1.2, 1.3; AC1–AC5, AC9; I1–I4, I9; decisions `2026-12-06-555`
// items 1–3, `2026-12-07-556` item 1, `2026-12-08-563` items 1–5, `2026-12-08-564` Q1 B / Q2 A).
//
// TWO reads, ONE definition of a line and of each step:
//   · `pageAttributedForCode` — a keyset page (25 max) for the worker's app, each line with its name CIPHERTEXT only when the name
//     may be shown (the decrypt is the API handler's, inside its compensating audit — `-555` consequence 1);
//   · `countAttributedForCode` — the four counts on the worker's home, over EVERY line (never one page — I9).
//
// ⭐ I1 — a LINE is a `member_attribution` row of this Pariwar whose `attribution_source` is the worker's code, LEAVING OUT a member
//   erased before Submit (`anonymized` with NO first joining event — `-563` item 1) and KEEPING one erased after joining (`-564` Q1 B:
//   the day they joined and the three steps, no name, still counted). ONE predicate, `LINE_FILTER`, shared by both reads. Erasure is a
//   SOFT delete (`member/anonymize.ts` keeps `members`, `member_attribution`, the events, receipts, the ledger and the two identity
//   columns), so the probe and the steps still read true after one.
// ⭐ The code comes from the CALLER — the API reads it through 13.2's door with the guard's worker id (parent I3). This directory is
//   deliberately OUTSIDE `attribution-code/` (the reach fence's module dir — F15): it never reads the registry.
// ⭐ Steps (each from recorded data, ⛔ re-implemented, ⛔ the joining-fee switch's value today):
//   · joined  — the IST day of the FIRST joining event (`JOINING_EVENT_TYPES`, `payload->>'from_state' = 'pending-fee'` — renewals
//               append `member.vyawastha_shulk_paid` from other states, TR5), `null` before Submit;
//   · identity — `isKycIdentityVerified` over the KYC row's two plaintext columns (QB3: from the data, before and after Submit). The
//               counts compute it IN SQL (`IDENTITY_CHECKED_SQL`), pinned to the function by a LOCKSTEP test over every
//               strength × `trusteeVerified` (I9);
//   · fee     — `paid` when a joining-fee receipt exists (wins — also before Submit, `-564` Q2 A); else `not_paid_optional` when the
//               first joining event is `member.joining_submitted`; else `not_paid` (I4). A receipt is the JOINING fee while lock-in
//               never ends (KD-R1). Only its EXISTENCE is read — ⛔ any other receipt column;
//   · first contribution — an unreversed `member_contribution_ledger` row (⛔ raw events).
// ⭐ The name window, IN SQL, BEFORE any decrypt (I3, TR3; QB4): the ciphertext is selected only when a KYC row exists, the member is
//   not `anonymized`, and `today_IST < start_IST + 4 calendar months` — `start_IST` the Submit day, else the code-entry day
//   (`captured_at`, which for a pre-3.15 row is the payment step where the code was typed — `-556` consequence 1, F4). Postgres clamps a
//   month end (31 Oct + 4 months = 28 Feb, so the name shows through 27 Feb). `today_IST` is the transaction-start clock.
// ⭐ The cursor carries the attribution id only (TR1, `cursor.ts`). Its anchor must be one of THIS code's rows in this Pariwar — an
//   explicit EXISTS with NO state filter (an anchor erased between pages stays valid) BEFORE the page; none ⇒ the same
//   `FieldWorkerCursorInvalidError` a malformed cursor gets (no oracle), and a NULL anchor never reaches the row comparison.
// ⭐ Scope: each read proves the connection's Pariwar first (`assertPariwarScopeSet` ⇔ `pariwarId`) and every statement carries an
//   explicit `pariwar_id = $1` (RLS is the second wall, not the first).
// ⛔ Selected anywhere here: a phone or an identity number, a document, a nominee, a health answer, an address, a date of birth, the
//   receipt's columns, a member's state or KYC strength in a returned line (I2 — a source test pins the column list, I8).

import type pg from 'pg';

import { JOINING_EVENT_TYPES } from '../claim/membership-check-read.js';
import { assertPariwarScopeSet } from '../db.js';
import { FieldWorkerCursorInvalidError } from '../field-worker/errors.js';
import type { MemberAttributionId, PariwarId } from '../ids/index.js';
import { isKycIdentityVerified } from '../kyc/identity-verified.js';
import { clampLimit } from '../pagination.js';
import { decodeAttributedCursor, encodeAttributedCursor } from './cursor.js';

/** The page size and its ceiling — a bulk-PII guard (each line may carry a decrypted name), ⛔ a tuning knob. */
export const PAGE_ATTRIBUTED_DEFAULT_LIMIT = 25;
export const PAGE_ATTRIBUTED_MAX_LIMIT = 25;

/** How many calendar months a name stays on the worker's line (`-555` item 1; `-556` item 1). */
export const NAME_WINDOW_MONTHS = 4;

/** The fee step's three honest states (`-555` item 1; parent G13). */
export type AttributedFeeStep = 'paid' | 'not_paid' | 'not_paid_optional';

/** One line, as the domain hands it to the API — the ciphertext is decrypted (or not) there. ⛔ The member id, ⛔ any timestamp. */
export interface AttributedLine {
  readonly attributionId: MemberAttributionId;
  /** The KYC name ciphertext — ONLY when the name may be shown now (I3); `null` otherwise (no KYC row, out of window, erased). */
  readonly nameCiphertext: string | null;
  /** The IST day of Submit, `YYYY-MM-DD`; `null` before Submit. */
  readonly joinedOn: string | null;
  readonly identityChecked: boolean;
  readonly fee: AttributedFeeStep;
  readonly firstContribution: boolean;
}

export interface AttributedPage {
  readonly lines: readonly AttributedLine[];
  readonly nextCursor: string | null;
}

export interface AttributedCounts {
  /** Every line — people who entered the code, before Submit included (I9; the label supersedes `-554` item 7's by name). */
  readonly usedCode: number;
  readonly identityChecked: number;
  /** Lines whose fee step is `paid`. */
  readonly feePaid: number;
  readonly firstContribution: number;
}

/** The connection is scoped to another Pariwar than the one named — a programming error (500), ⛔ a business answer. */
export class AttributedPeopleScopeMismatchError extends Error {
  public readonly name = 'AttributedPeopleScopeMismatchError';
  public constructor(expected: string, actual: string) {
    super(`member-attribution read: the connection is scoped to ${actual}, not ${expected}`);
  }
}

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) throw new AttributedPeopleScopeMismatchError(pariwarId, bound);
}

// ── The shared SQL (every fragment reads `$1` = pariwar id, `$2` = code, `$3` = the joining event types) ─────────────────────────

/** The IST "today" on the transaction-start clock (TR6). */
const TODAY_IST_SQL = `(now() AT TIME ZONE 'Asia/Kolkata')::date`;

/** The first-joining-event probe for the row aliased `ma` (served by `events_log (pariwar_id, stream_id, event_version)`). */
const HAS_JOINED_SQL = `EXISTS (
      SELECT 1 FROM events_log e
       WHERE e.pariwar_id = ma.pariwar_id AND e.stream_id = ma.member_id
         AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee')`;

/**
 * Is the member of the row aliased `ma` erased? A per-row scalar SUBPLAN on `members`' primary key, ⛔ a join: a join lets the planner
 * hash every member of the Pariwar and then SORT the code's rows; a subplan keeps the page an index scan in order that stops at the
 * limit (AC1). `members.state` is the projector's cached column (F6).
 */
const ERASED_SQL = `coalesce((SELECT m.state = 'anonymized' FROM members m WHERE m.member_id = ma.member_id AND m.pariwar_id = ma.pariwar_id), false)`;

/** ⭐ I1 — ONE predicate for the page and the counts: leave out a member erased BEFORE Submit; keep one erased after joining. */
export const LINE_FILTER_SQL = `NOT (${ERASED_SQL} AND NOT ${HAS_JOINED_SQL})`;

/** The lines of a code (`$1` Pariwar, `$2` code), the erasure predicate applied. */
const LINES_FROM_SQL = `member_attribution ma
 WHERE ma.pariwar_id = $1 AND ma.attribution_source = $2 AND ${LINE_FILTER_SQL}`;

/**
 * The keyset statement's head (`$1` Pariwar, `$2` code, `$3` joining types; the caller appends the anchor condition, the order and
 * `LIMIT $4`). The EXPLAIN proof (AC1) captures the statement as RUN and plans it.
 */
const PAGE_KEYSET_SELECT_SQL = `SELECT ma.attribution_id, ma.member_id, ma.captured_at::text AS captured_at, ${ERASED_SQL} AS erased
  FROM ${LINES_FROM_SQL}`;

/** ⭐ "Identity checked" IN SQL over the KYC row aliased `k` — LOCKSTEP-pinned to `isKycIdentityVerified` (I9, F7). No row ⇒ false. */
export const IDENTITY_CHECKED_SQL = `coalesce(k.verification_strength::text = 'aadhaar_kyc' OR k.trustee_verified, false)`;

/**
 * The steps of the lines in the CTE `lines (attribution_id, member_id, captured_at, erased)` — joined day, which event, the two
 * identity columns, receipt and contribution existence. Shared by the page and the counts so a step means one thing.
 */
const STEPS_FROM_SQL = `lines l
  LEFT JOIN LATERAL (
    SELECT e.event_type, (e.occurred_at AT TIME ZONE 'Asia/Kolkata')::date AS joined_on
      FROM events_log e
     WHERE e.pariwar_id = $1 AND e.stream_id = l.member_id
       AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee'
     ORDER BY e.event_version
     LIMIT 1
  ) j ON true
  LEFT JOIN member_kyc_profiles k ON k.member_id = l.member_id AND k.pariwar_id = $1`;

const RECEIPT_EXISTS_SQL = `EXISTS (SELECT 1 FROM vyawastha_shulk_receipts r WHERE r.pariwar_id = $1 AND r.member_id = l.member_id)`;
const CONTRIBUTION_EXISTS_SQL = `EXISTS (
    SELECT 1 FROM member_contribution_ledger c WHERE c.pariwar_id = $1 AND c.member_id = l.member_id AND c.reversed_at IS NULL)`;

/** ⭐ I3 / QB4 — the name may be shown NOW: a KYC row, not erased, inside four calendar months of Submit (or of the code entry). */
const NAME_IN_WINDOW_SQL = `(k.member_id IS NOT NULL AND NOT l.erased
    AND ${TODAY_IST_SQL} < coalesce(j.joined_on, (l.captured_at AT TIME ZONE 'Asia/Kolkata')::date) + make_interval(months => ${NAME_WINDOW_MONTHS}))`;

const JOINING_TYPES = [...JOINING_EVENT_TYPES];

function feeOf(receipt: boolean, joiningEventType: string | null): AttributedFeeStep {
  if (receipt) return 'paid';
  if (joiningEventType === 'member.joining_submitted') return 'not_paid_optional';
  return 'not_paid';
}

interface PageRow {
  attribution_id: string;
  name_ciphertext: string | null;
  joined_on: string | null;
  joining_event_type: string | null;
  verification_strength: string | null;
  trustee_verified: boolean | null;
  fee_receipt: boolean;
  first_contribution: boolean;
}

/**
 * Story 13.3b — one page of the people who entered `code` in `pariwarId`, newest code entry first (`captured_at DESC, attribution_id
 * DESC`, served by `member_attribution_pariwar_source_idx` — 0233). `cursor` comes from a previous page's `nextCursor`; a malformed
 * one, or one whose anchor is not this code's in this Pariwar, throws `FieldWorkerCursorInvalidError`. A non-integer `limit` throws
 * `RangeError`; the size is clamped to [1, 25].
 *
 * @throws FieldWorkerCursorInvalidError | AttributedPeopleScopeMismatchError | RangeError
 */
export async function pageAttributedForCode(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; code: string; cursor?: string; limit?: number },
): Promise<AttributedPage> {
  if (input.limit !== undefined && !Number.isInteger(input.limit)) {
    throw new RangeError(`pageAttributedForCode: limit must be an integer, got ${String(input.limit)}`);
  }
  // STRICT decode BEFORE any SQL (a failed cast would abort the transaction).
  const anchorId = input.cursor === undefined ? undefined : decodeAttributedCursor(input.cursor);
  await assertScope(client, input.pariwarId);
  const limit = clampLimit(input.limit, { default: PAGE_ATTRIBUTED_DEFAULT_LIMIT, cap: PAGE_ATTRIBUTED_MAX_LIMIT });
  const fetch = clampLimit(limit + 1, { default: PAGE_ATTRIBUTED_DEFAULT_LIMIT + 1, cap: PAGE_ATTRIBUTED_MAX_LIMIT + 1 });

  // The anchor: EXISTS within this code's rows, NO state filter; its exact stamp as text (µs — ⛔ a JS Date, ms only).
  let anchor: { capturedAtExact: string; attributionId: string } | undefined;
  if (anchorId !== undefined) {
    const found = await client.query<{ c: string }>(
      `SELECT ma.captured_at::text AS c FROM member_attribution ma
        WHERE ma.pariwar_id = $1 AND ma.attribution_source = $2 AND ma.attribution_id = $3::uuid`,
      [input.pariwarId, input.code, anchorId],
    );
    const row = found.rows[0];
    if (row === undefined) throw new FieldWorkerCursorInvalidError('anchor');
    anchor = { capturedAtExact: row.c, attributionId: anchorId };
  }

  // (1) The keyset page — in index order (0233), the erasure predicate as a filter. ⛔ A name, ⛔ a step: positions only.
  const keyParams: unknown[] = [input.pariwarId, input.code, JOINING_TYPES, fetch];
  let after = '';
  if (anchor !== undefined) {
    keyParams.push(anchor.capturedAtExact, anchor.attributionId);
    after = `AND (ma.captured_at, ma.attribution_id) < ($5::timestamptz, $6::uuid)`;
  }
  const keyed = await client.query<{ attribution_id: string; member_id: string; captured_at: string; erased: boolean }>(
    `${PAGE_KEYSET_SELECT_SQL} ${after}
      ORDER BY ma.captured_at DESC, ma.attribution_id DESC
      LIMIT $4`,
    keyParams,
  );
  const page = keyed.rows.slice(0, limit);
  if (page.length === 0) return { lines: [], nextCursor: null };

  // (2) The steps of THOSE lines, in page order — the name ciphertext only inside its window (I3).
  const { rows } = await client.query<PageRow>(
    `WITH lines AS (
       SELECT u.attribution_id, u.member_id, u.captured_text::timestamptz AS captured_at, u.erased, u.ord
         FROM unnest($2::uuid[], $4::uuid[], $5::text[], $6::boolean[]) WITH ORDINALITY AS u(attribution_id, member_id, captured_text, erased, ord)
     )
     SELECT l.attribution_id,
            CASE WHEN ${NAME_IN_WINDOW_SQL} THEN k.name_ciphertext END AS name_ciphertext,
            j.joined_on::text AS joined_on,
            j.event_type AS joining_event_type,
            k.verification_strength::text AS verification_strength,
            k.trustee_verified AS trustee_verified,
            ${RECEIPT_EXISTS_SQL} AS fee_receipt,
            ${CONTRIBUTION_EXISTS_SQL} AS first_contribution
       FROM ${STEPS_FROM_SQL}
      ORDER BY l.ord`,
    [
      input.pariwarId,
      page.map((r) => r.attribution_id),
      JOINING_TYPES,
      page.map((r) => r.member_id),
      page.map((r) => r.captured_at),
      page.map((r) => r.erased),
    ],
  );
  const lines: AttributedLine[] = rows.map((r) => ({
    attributionId: r.attribution_id as MemberAttributionId,
    nameCiphertext: r.name_ciphertext,
    joinedOn: r.joined_on,
    identityChecked: isKycIdentityVerified(
      r.verification_strength === null ? null : { verificationStrength: r.verification_strength, trusteeVerified: r.trustee_verified === true },
    ),
    fee: feeOf(r.fee_receipt, r.joining_event_type),
    firstContribution: r.first_contribution,
  }));
  const last = lines[lines.length - 1];
  return { lines, nextCursor: keyed.rows.length > limit && last !== undefined ? encodeAttributedCursor(last.attributionId) : null };
}

/**
 * Story 13.3b — the four counts over EVERY line of `code` in `pariwarId` (I9), with the page's step definitions. ONE statement.
 * ⛔ A name, ⛔ a ciphertext: no window is needed.
 *
 * @throws AttributedPeopleScopeMismatchError
 */
export async function countAttributedForCode(client: pg.PoolClient, input: { pariwarId: PariwarId; code: string }): Promise<AttributedCounts> {
  await assertScope(client, input.pariwarId);
  const { rows } = await client.query<{ used_code: number; identity_checked: number; fee_paid: number; first_contribution: number }>(
    `WITH lines AS MATERIALIZED (
       SELECT ma.attribution_id, ma.member_id, ma.captured_at, ${ERASED_SQL} AS erased
         FROM ${LINES_FROM_SQL}
     )
     SELECT count(*)::int AS used_code,
            count(*) FILTER (WHERE ${IDENTITY_CHECKED_SQL})::int AS identity_checked,
            count(*) FILTER (WHERE ${RECEIPT_EXISTS_SQL})::int AS fee_paid,
            count(*) FILTER (WHERE ${CONTRIBUTION_EXISTS_SQL})::int AS first_contribution
       FROM ${STEPS_FROM_SQL}`,
    [input.pariwarId, input.code, JOINING_TYPES],
  );
  const r = rows[0]!;
  return { usedCode: r.used_code, identityChecked: r.identity_checked, feePaid: r.fee_paid, firstContribution: r.first_contribution };
}
