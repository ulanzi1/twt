// "Members brought in" — Story 13.4 (Task 2.2; AC1, AC2, AC5, AC6; I1–I4, I6; decisions `2026-12-10-576` (QE1 B, QE3–QE6, QE11–QE13,
// RP1–RP3), `2026-12-10-577` Q2 A / Q4 A, `2026-12-10-578` Q1 A / Q2 C, `2026-11-27-522` F1 A / F3 A, `2026-11-27-515` Q4 / R1).
//
// TWO reads for the officers' page (the API reaches them ONLY through the door, `attribution-code-access.ts` — the reach fence, F2):
//   · `summariseBroughtIn` — a keyset page of the Pariwar's field workers (any state) with each worker's counts; on the FIRST page also
//     the district rows and — in the whole-Pariwar view only — the Pariwar totals and the lines with no matching code (RP3);
//   · `pageBroughtInMembers` — a keyset page of ONE worker's JOINED members (QE6), F3 A's field set (I4), with the worker's name
//     ciphertext, code and the Pariwar's display name once per page.
//
// ⭐ I2 — the worker of a line is the HOLDER of the line's code at its `captured_at` (`allocated_at <= captured_at`, compared IN SQL at
//   microsecond precision — exactly `resolveAttribution`'s `{ captureId }` rule). A line whose code had no holder then is counted ONLY in
//   `codeNotMatched` — ⛔ in any worker, district or Pariwar total.
// ⭐ I1 — every step is 13.3b's own fragment (`member-attribution/read.ts` builders): the line filter (erased BEFORE Submit leaves; erased
//   after joining stays), the joined day, identity checked, the fee step, the first contribution. ⛔ a second definition.
// ⭐ I3 / `-578` Q1 A — the TWO conditions: identity checked ∧ the joining fee paid on or before Submit + 30 days (IST dates; a payment
//   BEFORE Submit counts — `-515` R1 via `-522` F1 A). The fee's day is the EARLIEST receipt's IST day (QE4 A — a reading, TOLD). ⛔ any
//   contribution condition; ⛔ any time limit on the identity check. ONE expression (`standingSql`) yields each joined line's standing —
//   `meets_all` | `can_no_longer_meet` (the fee was not paid by Submit + 30 and today is past that day) | `can_still_meet` (the rest) —
//   and the counts, the line and the `status` filter all read it. The three PARTITION the joined.
// ⭐ The fee DATE lives HERE, ⛔ in `member-attribution/` (F14c: `paid_at` is a withheld column there).
// ⭐ Story 13.9 (I20) — a person who disowned the worker ("This wasn't me" after Continue) is on no line and in no count here, as on the worker's
//   own list (`notDisownedSql`). ⛔ A standing for them: this page shows names, to officers who were never told of the refusal.
// ⛔ Read here: a phone, an identity number, a document, a nominee, a health answer, a UTR, an amount, a receipt id, a member's state in
//   a returned line, a contribution's date (I4), any `field_worker_visit.*` event (C10).

import type pg from 'pg';

import { JOINING_EVENT_TYPES } from '../claim/membership-check-read.js';
import { UUID_REGEX } from '../db.js';
import { FieldWorkerCursorInvalidError } from '../field-worker/errors.js';
import { decodeFieldWorkerCursor, encodeFieldWorkerCursor } from '../field-worker/read.js';
import type { FieldWorkerId, MemberAttributionId, PariwarId } from '../ids/index.js';
import {
  contributionExistsSql,
  erasedSql,
  FEE_WINDOW_DAYS,
  IDENTITY_CHECKED_SQL,
  lineFilterSql,
  notDisownedSql,
  receiptExistsSql,
  stepsFromSql,
  TODAY_IST_SQL,
} from '../member-attribution/read.js';
import { clampLimit } from '../pagination.js';
import type { FieldWorkerState } from '../schema/field_workers.js';
import { assertTxBoundScope } from './tx-guard.js';

/** Both pages: 25 a page, 25 at most — a bulk-PII guard (each row carries a decrypted name), ⛔ a tuning knob (TR15: the locator edge). */
export const BROUGHT_IN_DEFAULT_LIMIT = 25;
export const BROUGHT_IN_MAX_LIMIT = 25;

/**
 * `-522` F1 A — the fee counts when paid on or before the 30th day after the day the person pressed Submit. DECLARED in
 * `member-attribution/read.ts` since Story 13.3f (the worker's countdown reads the same window — one number); re-exported here so this
 * module's public surface is unchanged.
 */
export { FEE_WINDOW_DAYS } from '../member-attribution/read.js';

/** The three standings of a joined line (I3) — the wire's `standing` and the drill-down's `status` filter. */
export const BROUGHT_IN_STANDINGS = ['meets_all', 'can_still_meet', 'can_no_longer_meet'] as const;
export type BroughtInStanding = (typeof BROUGHT_IN_STANDINGS)[number];
export type BroughtInStatusFilter = 'all' | BroughtInStanding;

/**
 * The counts of a set of lines. The 13.3b family (`usedCode`, `identityChecked`, `feePaid`, `firstContribution`) is over EVERY line,
 * joined or not, exactly as the worker's own home counts them — kept for the LOCKSTEP (I6); the page shows `usedCode` and the joined
 * family (`joined` and the seven after it, over the joined lines only).
 */
export interface BroughtInCounts {
  readonly usedCode: number;
  readonly identityChecked: number;
  readonly feePaid: number;
  readonly firstContribution: number;
  readonly joined: number;
  readonly joinedIdentityChecked: number;
  readonly feeWithin30Days: number;
  readonly joinedFirstContribution: number;
  readonly meetsAll: number;
  readonly canStillMeet: number;
  readonly canNoLongerMeet: number;
}

export interface BroughtInWorkerRow {
  readonly fieldWorkerId: FieldWorkerId;
  /** The worker's name ciphertext — decrypted by the API inside its compensating audit (I5). */
  readonly nameCiphertext: string;
  /** The REPORTING district (13.1 QE17) — the page groups workers by who manages them (F7). */
  readonly district: string;
  readonly state: FieldWorkerState;
  readonly counts: BroughtInCounts;
}

export interface BroughtInDistrictRow {
  readonly district: string;
  readonly counts: BroughtInCounts;
}

export interface BroughtInSummary {
  /** The whole Pariwar's totals — first page of the whole-Pariwar view only; `null` otherwise (RP3). */
  readonly pariwar: BroughtInCounts | null;
  /** First page only: every district's row (whole view) or the chosen district's row alone (district view); `null` on later pages. */
  readonly districts: readonly BroughtInDistrictRow[] | null;
  /** First page of the whole-Pariwar view only: lines whose code had no holder at capture (I2); `null` otherwise. */
  readonly codeNotMatched: number | null;
  readonly workers: readonly BroughtInWorkerRow[];
  readonly nextCursor: string | null;
}

export interface SummariseBroughtInInput {
  pariwarId: PariwarId;
  /** The district VIEW (RP3) — byte-equal match against the worker's reporting district. */
  district?: string;
  /** A previous page's `nextCursor` (the field-worker list cursor — `created_at`, `field_worker_id`). */
  cursor?: string;
  limit?: number;
}

export interface BroughtInMemberLine {
  readonly attributionId: MemberAttributionId;
  /** The member's KYC name ciphertext; `null` with no KYC row or for a member erased after joining (`-577` Q2 A — ⛔ decrypted). */
  readonly nameCiphertext: string | null;
  /** The member's CURRENT district (newest posting); `null` with none. Survives erasure (non-PII Tier 3). */
  readonly district: string | null;
  /** The IST day the member pressed Submit, `YYYY-MM-DD`. */
  readonly joinedOn: string;
  readonly feePaid: boolean;
  /** The IST day of the EARLIEST receipt (QE4 A), `YYYY-MM-DD`; `null` when none. */
  readonly feePaidOn: string | null;
  readonly feeWithin30Days: boolean;
  readonly identityChecked: boolean;
  /** Information only (`-578` Q2 C) — any confirmed, unreversed contribution at any time; ⛔ its date (I4). */
  readonly firstContribution: boolean;
  readonly standing: BroughtInStanding;
}

export interface BroughtInMembersPage {
  /** The worker's name ciphertext (the API decrypts it inside the same audit). */
  readonly fieldWorkerNameCiphertext: string;
  /** The worker's code — any state (`-577` Q4 A); `null` when the worker never held one. */
  readonly fieldWorkerCode: string | null;
  /** `pariwar_passport.display_name_en`, else the Pariwar id (F17). */
  readonly pariwarName: string;
  readonly lines: readonly BroughtInMemberLine[];
  readonly nextCursor: string | null;
}

export interface PageBroughtInMembersInput {
  pariwarId: PariwarId;
  fieldWorkerId: FieldWorkerId;
  status?: BroughtInStatusFilter;
  cursor?: string;
  limit?: number;
}

// ── The SQL ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Every statement binds `$1` = the Pariwar and `$2` = the joining event types; further placeholders are numbered per statement.

const JOINING_TYPES = [...JOINING_EVENT_TYPES];
const NUL = String.fromCharCode(0);

/**
 * The CTEs `lines` → `stepped` → `judged` over the Pariwar's lines (I1's filter), each with its HOLDER at capture (I2; `NULL` when
 * none), narrowed by `holderWhere` (an extra predicate on the holder `fwac`, or empty). `judged` carries the step columns and ONE
 * `standing` (I3). The KYC name ciphertext rides along for the drill-down (⛔ selected by the summary).
 */
function judgedCtes(holderWhere: string): string {
  const narrowed = holderWhere === '' ? '' : `AND ${holderWhere}`;
  return `lines AS MATERIALIZED (
       SELECT ma.attribution_id, ma.member_id, ma.captured_at, ${erasedSql('ma')} AS erased, fwac.field_worker_id
         FROM member_attribution ma
         LEFT JOIN field_worker_attribution_codes fwac
           ON fwac.pariwar_id = ma.pariwar_id AND fwac.code = ma.attribution_source AND fwac.allocated_at <= ma.captured_at
        WHERE ma.pariwar_id = $1 AND ${lineFilterSql('ma', '$2')} AND ${notDisownedSql('ma')} ${narrowed}
     ),
     stepped AS (
       SELECT l.attribution_id, l.member_id, l.field_worker_id, l.erased, j.joined_on,
              ${IDENTITY_CHECKED_SQL} AS identity_checked,
              ${receiptExistsSql('l', '$1')} AS fee_paid,
              ${contributionExistsSql('l', '$1')} AS first_contribution,
              (SELECT min((r.paid_at AT TIME ZONE 'Asia/Kolkata')::date)
                 FROM vyawastha_shulk_receipts r WHERE r.pariwar_id = $1 AND r.member_id = l.member_id) AS paid_on,
              k.name_ciphertext AS kyc_name_ciphertext
         FROM ${stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$2' })}
     ),
     windowed AS (
       SELECT s.*, (s.joined_on IS NOT NULL AND s.paid_on IS NOT NULL AND s.paid_on <= s.joined_on + ${FEE_WINDOW_DAYS}) AS fee_within
         FROM stepped s
     ),
     judged AS (
       SELECT w.*, ${standingSql('w')} AS standing FROM windowed w
     )`;
}

/**
 * ⭐ I3 — THE standing of a line aliased `w` (columns `joined_on`, `identity_checked`, `fee_within`), on the DB's IST "today". `NULL`
 * before Submit. `-578` Q1 A: both conditions ⇒ `meets_all` (⛔ a contribution term, ⛔ a deadline on the identity check); the fee not
 * paid by Submit + 30 and today past that day ⇒ `can_no_longer_meet` (a fee paid LATER still lands here — the `-515` Q4 (b) members);
 * every other joined line ⇒ `can_still_meet`.
 */
function standingSql(w: string): string {
  return `CASE WHEN ${w}.joined_on IS NULL THEN NULL
            WHEN ${w}.identity_checked AND ${w}.fee_within THEN 'meets_all'
            WHEN NOT ${w}.fee_within AND ${TODAY_IST_SQL} > ${w}.joined_on + ${FEE_WINDOW_DAYS} THEN 'can_no_longer_meet'
            ELSE 'can_still_meet' END`;
}

/** The counts over the `judged` rows aliased `x` (possibly LEFT-joined — a NULL row counts nowhere). */
function countsSql(x: string): string {
  return `count(${x}.attribution_id)::int AS used_code,
            count(*) FILTER (WHERE ${x}.identity_checked)::int AS identity_checked,
            count(*) FILTER (WHERE ${x}.fee_paid)::int AS fee_paid,
            count(*) FILTER (WHERE ${x}.first_contribution)::int AS first_contribution,
            count(*) FILTER (WHERE ${x}.joined_on IS NOT NULL)::int AS joined,
            count(*) FILTER (WHERE ${x}.joined_on IS NOT NULL AND ${x}.identity_checked)::int AS joined_identity_checked,
            count(*) FILTER (WHERE ${x}.fee_within)::int AS fee_within_30_days,
            count(*) FILTER (WHERE ${x}.joined_on IS NOT NULL AND ${x}.first_contribution)::int AS joined_first_contribution,
            count(*) FILTER (WHERE ${x}.standing = 'meets_all')::int AS meets_all,
            count(*) FILTER (WHERE ${x}.standing = 'can_still_meet')::int AS can_still_meet,
            count(*) FILTER (WHERE ${x}.standing = 'can_no_longer_meet')::int AS can_no_longer_meet`;
}

interface CountsRow {
  used_code: number;
  identity_checked: number;
  fee_paid: number;
  first_contribution: number;
  joined: number;
  joined_identity_checked: number;
  fee_within_30_days: number;
  joined_first_contribution: number;
  meets_all: number;
  can_still_meet: number;
  can_no_longer_meet: number;
}

function countsOf(r: CountsRow): BroughtInCounts {
  return {
    usedCode: r.used_code,
    identityChecked: r.identity_checked,
    feePaid: r.fee_paid,
    firstContribution: r.first_contribution,
    joined: r.joined,
    joinedIdentityChecked: r.joined_identity_checked,
    feeWithin30Days: r.fee_within_30_days,
    joinedFirstContribution: r.joined_first_contribution,
    meetsAll: r.meets_all,
    canStillMeet: r.can_still_meet,
    canNoLongerMeet: r.can_no_longer_meet,
  };
}

const ZERO_COUNTS: BroughtInCounts = countsOf({
  used_code: 0,
  identity_checked: 0,
  fee_paid: 0,
  first_contribution: 0,
  joined: 0,
  joined_identity_checked: 0,
  fee_within_30_days: 0,
  joined_first_contribution: 0,
  meets_all: 0,
  can_still_meet: 0,
  can_no_longer_meet: 0,
});

function checkLimit(fn: string, limit: number | undefined): number {
  if (limit !== undefined && !Number.isInteger(limit)) throw new RangeError(`${fn}: limit must be an integer, got ${String(limit)}`);
  return clampLimit(limit, { default: BROUGHT_IN_DEFAULT_LIMIT, cap: BROUGHT_IN_MAX_LIMIT });
}

/**
 * Story 13.4 — the counts page (AC1). A page of the Pariwar's workers in ANY state (QE13), newest first (`created_at DESC,
 * field_worker_id DESC`), each with its counts; `district` narrows to that district's workers (byte-equal). With no `cursor`, also the
 * district rows and — with no `district` — the Pariwar totals and `codeNotMatched`; with a `district`, those two are ⛔ COMPUTED (RP3);
 * with a `cursor`, none of the three. A NUL in `district` can match no stored district and would abort the transaction (22021) ⇒ an
 * empty answer and ⛔ statement (the `pageFieldWorkersForPariwar` guard).
 *
 * @throws FieldWorkerCursorInvalidError (malformed cursor) | RangeError (non-integer limit) | AttributionCodeRequiresTransactionError /
 *         AttributionPariwarScopeMismatchError (the handle, `assertTxBoundScope`)
 */
export async function summariseBroughtIn(client: pg.PoolClient, input: SummariseBroughtInInput): Promise<BroughtInSummary> {
  // PURE checks first (⛔ statement): the limit, the cursor (a failed cast would abort the transaction).
  const limit = checkLimit('summariseBroughtIn', input.limit);
  const after = input.cursor === undefined ? undefined : decodeFieldWorkerCursor(input.cursor);
  await assertTxBoundScope(client, input.pariwarId);

  const first = after === undefined;
  const district = input.district;
  if (district !== undefined && district.includes(NUL)) {
    return { pariwar: null, districts: first ? [] : null, codeNotMatched: null, workers: [], nextCursor: null };
  }

  // R1 — ONE statement gives the page, district rows and Pariwar totals the same snapshot even on READ COMMITTED.
  // Later pages judge only their workers' lines; the district view never computes the Pariwar totals or unmatched lines (RP3).
  const params: unknown[] = [input.pariwarId, JOINING_TYPES];
  const conds = ['fw.pariwar_id = $1'];
  if (district !== undefined) {
    params.push(district);
    conds.push(`fw.district = $${params.length}`);
  }
  let pageWhere = '';
  if (after !== undefined) {
    params.push(after.createdAtExact, after.fieldWorkerId);
    pageWhere = `WHERE (fw.created_at, fw.field_worker_id) < ($${params.length - 1}::timestamptz, $${params.length}::uuid)`;
  }
  params.push(limit + 1);
  const includeTotals = first && district === undefined;
  const holderWhere = !first
    ? 'fwac.field_worker_id IN (SELECT p.field_worker_id FROM page p)'
    : district === undefined
      ? ''
      : 'fwac.field_worker_id IN (SELECT v.field_worker_id FROM workers_in_view v)';
  type WorkerCountsRow = CountsRow & {
    field_worker_id: FieldWorkerId;
    name_ciphertext: string;
    district: string;
    state: FieldWorkerState;
    created_at_exact: string;
  };
  const result = await client.query<{
    workers: WorkerCountsRow[];
    districts: (CountsRow & { district: string })[] | null;
    totals: (CountsRow & { code_not_matched: number }) | null;
  }>(
    `WITH workers_in_view AS (
       SELECT fw.field_worker_id, fw.name_ciphertext, fw.district, fw.current_state::text AS state, fw.created_at,
              fw.created_at::text AS created_at_exact
         FROM field_workers fw
        WHERE ${conds.join(' AND ')}
     ),
     page AS (
       SELECT fw.* FROM workers_in_view fw
        ${pageWhere}
        ORDER BY fw.created_at DESC, fw.field_worker_id DESC
        LIMIT $${params.length}
     ),
     ${judgedCtes(holderWhere)},
     worker_counts AS (
       SELECT p.field_worker_id, p.name_ciphertext, p.district, p.state, p.created_at, p.created_at_exact,
            ${countsSql('x')}
         FROM page p LEFT JOIN judged x ON x.field_worker_id = p.field_worker_id
        GROUP BY p.field_worker_id, p.name_ciphertext, p.district, p.state, p.created_at, p.created_at_exact
     )
     ${first ? `,
     district_counts AS (
       SELECT fw.district, ${countsSql('x')}
         FROM workers_in_view fw LEFT JOIN judged x ON x.field_worker_id = fw.field_worker_id
        GROUP BY fw.district
     )` : ''}
     ${includeTotals ? `,
     totals AS (
       SELECT ${countsSql('h')},
              (SELECT count(*)::int FROM judged u WHERE u.field_worker_id IS NULL) AS code_not_matched
         FROM judged h WHERE h.field_worker_id IS NOT NULL
     )` : ''}
     SELECT coalesce((SELECT jsonb_agg(to_jsonb(w) ORDER BY w.created_at DESC, w.field_worker_id DESC)
                        FROM worker_counts w), '[]'::jsonb) AS workers,
            ${first ? `(SELECT coalesce(jsonb_agg(to_jsonb(d) ORDER BY d.district), '[]'::jsonb) FROM district_counts d)` : 'NULL::jsonb'} AS districts,
            ${includeTotals ? '(SELECT to_jsonb(t) FROM totals t)' : 'NULL::jsonb'} AS totals`,
    params,
  );
  const summary = result.rows[0]!;
  const rows = summary.workers.slice(0, limit);
  const last = rows[rows.length - 1];
  const workers: BroughtInWorkerRow[] = rows.map((r) => ({
    fieldWorkerId: r.field_worker_id,
    nameCiphertext: r.name_ciphertext,
    district: r.district,
    state: r.state,
    counts: countsOf(r),
  }));
  const nextCursor =
    summary.workers.length > limit && last !== undefined
      ? encodeFieldWorkerCursor({ createdAtExact: last.created_at_exact, fieldWorkerId: last.field_worker_id })
      : null;
  if (!first) return { pariwar: null, districts: null, codeNotMatched: null, workers, nextCursor };

  const districts: BroughtInDistrictRow[] = summary.districts!.map((r) => ({ district: r.district, counts: countsOf(r) }));
  if (district !== undefined) {
    return {
      pariwar: null,
      districts: districts.length > 0 ? districts : [{ district, counts: ZERO_COUNTS }],
      codeNotMatched: null,
      workers,
      nextCursor,
    };
  }

  const tr = summary.totals!;
  return { pariwar: countsOf(tr), districts, codeNotMatched: tr.code_not_matched, workers, nextCursor };
}

// ── The drill-down cursor ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** The drill-down's keyset position, tied to the `status` and the worker it was minted for (AC2). */
export interface BroughtInMembersCursor {
  readonly joinedOn: string;
  readonly attributionId: string;
  readonly status: BroughtInStatusFilter;
  readonly fieldWorkerId: string;
}

/** The longest cursor accepted (a server-built one is ~170 characters). */
export const BROUGHT_IN_MEMBERS_CURSOR_MAX_LENGTH = 256;

const STATUS_FILTERS: readonly string[] = ['all', ...BROUGHT_IN_STANDINGS];
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const LOWER_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

/** Opaque: base64url (⛔ padding) of the CANONICAL `{"d":…,"a":…,"s":…,"w":…}`. */
export function encodeBroughtInMembersCursor(c: BroughtInMembersCursor): string {
  return Buffer.from(JSON.stringify({ d: c.joinedOn, a: c.attributionId, s: c.status, w: c.fieldWorkerId }), 'utf8').toString('base64url');
}

/** A real calendar day in a sane range — a shape-valid `2026-02-30` would 22008 at the cast and abort the transaction. */
function isRealDay(day: string): boolean {
  const m = ISO_DAY.exec(day);
  if (m === null) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 2000 || y > 9999 || mo < 1 || mo > 12) return false;
  return d >= 1 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
}

/**
 * Decode a drill-down cursor STRICTLY, in JS, before any SQL (the `decodeFieldWorkerCursor` steps, keys `d`, `a`, `s`, `w`).
 *
 * @throws FieldWorkerCursorInvalidError
 */
export function decodeBroughtInMembersCursor(s: unknown): BroughtInMembersCursor {
  const fail = (reason: string): never => {
    throw new FieldWorkerCursorInvalidError(reason);
  };
  if (typeof s !== 'string' || s.length < 1 || s.length > BROUGHT_IN_MEMBERS_CURSOR_MAX_LENGTH) fail('length');
  const str = s as string;
  if (!BASE64URL.test(str) || str.length % 4 === 1) fail('alphabet');
  const bytes = Buffer.from(str, 'base64url');
  if (bytes.toString('base64url') !== str) fail('not canonical base64url');
  let text = '';
  try {
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail('not utf-8');
  }
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch {
    fail('not json');
  }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) fail('not an object');
  const rec = obj as Record<string, unknown>;
  const keys = Object.keys(rec);
  if (keys.length !== 4 || keys[0] !== 'd' || keys[1] !== 'a' || keys[2] !== 's' || keys[3] !== 'w') fail('keys');
  const { d, a, s: st, w } = rec;
  if (typeof d !== 'string' || typeof a !== 'string' || typeof st !== 'string' || typeof w !== 'string') fail('field types');
  if (text !== JSON.stringify({ d, a, s: st, w })) fail('not canonical json');
  if (!isRealDay(d as string)) fail('joined_on');
  if (!LOWER_UUID.test(a as string) || !LOWER_UUID.test(w as string)) fail('ids');
  if (!STATUS_FILTERS.includes(st as string)) fail('status');
  return { joinedOn: d as string, attributionId: a as string, status: st as BroughtInStatusFilter, fieldWorkerId: w as string };
}

// ── The drill-down ────────────────────────────────────────────────────────────────────────────────────────────────────────────

interface MemberRow {
  attribution_id: MemberAttributionId;
  name_ciphertext: string | null;
  district: string | null;
  joined_on: string;
  fee_paid: boolean;
  fee_paid_on: string | null;
  fee_within: boolean;
  identity_checked: boolean;
  first_contribution: boolean;
  standing: BroughtInStanding;
}

/**
 * Story 13.4 — ONE worker's JOINED members (AC2; QE6 A), newest Submit first (`joined_on DESC, attribution_id DESC`), optionally of
 * one standing. `null` when the worker is not this Pariwar's (the API answers 404 first — I8). A cursor minted for another `status` or
 * another worker, or malformed, throws `FieldWorkerCursorInvalidError`. A member erased after joining keeps the line with
 * `nameCiphertext: null` (`-577` Q2 A); erased before Submit ⇒ no line (I1).
 *
 * @throws FieldWorkerCursorInvalidError | RangeError | TypeError (status) | AttributionCodeRequiresTransactionError /
 *         AttributionPariwarScopeMismatchError
 */
export async function pageBroughtInMembers(
  client: pg.PoolClient,
  input: PageBroughtInMembersInput,
): Promise<BroughtInMembersPage | null> {
  const limit = checkLimit('pageBroughtInMembers', input.limit);
  const status = input.status ?? 'all';
  if (!STATUS_FILTERS.includes(status)) throw new TypeError(`pageBroughtInMembers: unknown status ${String(status)}`);
  const after = input.cursor === undefined ? undefined : decodeBroughtInMembersCursor(input.cursor);
  const workerId = typeof input.fieldWorkerId === 'string' ? input.fieldWorkerId.toLowerCase() : '';
  if (after !== undefined && (after.status !== status || after.fieldWorkerId !== workerId)) {
    throw new FieldWorkerCursorInvalidError(after.status !== status ? 'status' : 'field worker');
  }
  await assertTxBoundScope(client, input.pariwarId);
  if (!UUID_REGEX.test(workerId)) return null;

  // (1) The worker, its code (any state — `-577` Q4 A) and the Pariwar's display name — once per page (F17).
  const head = await client.query<{ name_ciphertext: string; code: string | null; pariwar_name: string }>(
    `SELECT fw.name_ciphertext, fwac.code, coalesce(pp.display_name_en, fw.pariwar_id::text) AS pariwar_name
       FROM field_workers fw
       LEFT JOIN field_worker_attribution_codes fwac ON fwac.pariwar_id = fw.pariwar_id AND fwac.field_worker_id = fw.field_worker_id
       LEFT JOIN pariwar_passport pp ON pp.pariwar_id = fw.pariwar_id
      WHERE fw.pariwar_id = $1 AND fw.field_worker_id = $2::uuid`,
    [input.pariwarId, workerId],
  );
  const h = head.rows[0];
  if (h === undefined) return null;

  // (2) The joined lines of THAT worker, the ONE standing as the filter.
  const params: unknown[] = [input.pariwarId, JOINING_TYPES, workerId];
  const conds = ['x.joined_on IS NOT NULL'];
  if (status !== 'all') {
    params.push(status);
    conds.push(`x.standing = $${params.length}`);
  }
  if (after !== undefined) {
    params.push(after.joinedOn, after.attributionId);
    conds.push(`(x.joined_on, x.attribution_id) < ($${params.length - 1}::date, $${params.length}::uuid)`);
  }
  params.push(limit + 1);
  const { rows } = await client.query<MemberRow>(
    `WITH ${judgedCtes('fwac.field_worker_id = $3::uuid')}
     SELECT x.attribution_id,
            CASE WHEN x.erased THEN NULL ELSE x.kyc_name_ciphertext END AS name_ciphertext,
            (SELECT mp.district FROM member_postings mp
              WHERE mp.pariwar_id = $1 AND mp.member_id = x.member_id
              ORDER BY mp.created_at DESC, mp.posting_id DESC LIMIT 1) AS district,
            x.joined_on::text AS joined_on,
            x.fee_paid,
            x.paid_on::text AS fee_paid_on,
            x.fee_within,
            x.identity_checked,
            x.first_contribution,
            x.standing
       FROM judged x
      WHERE ${conds.join(' AND ')}
      ORDER BY x.joined_on DESC, x.attribution_id DESC
      LIMIT $${params.length}`,
    params,
  );
  const page = rows.slice(0, limit);
  const lines: BroughtInMemberLine[] = page.map((r) => ({
    attributionId: r.attribution_id,
    nameCiphertext: r.name_ciphertext,
    district: r.district,
    joinedOn: r.joined_on,
    feePaid: r.fee_paid,
    feePaidOn: r.fee_paid_on,
    feeWithin30Days: r.fee_within,
    identityChecked: r.identity_checked,
    firstContribution: r.first_contribution,
    standing: r.standing,
  }));
  const last = lines[lines.length - 1];
  return {
    fieldWorkerNameCiphertext: h.name_ciphertext,
    fieldWorkerCode: h.code,
    pariwarName: h.pariwar_name,
    lines,
    nextCursor:
      rows.length > limit && last !== undefined
        ? encodeBroughtInMembersCursor({ joinedOn: last.joinedOn, attributionId: last.attributionId, status, fieldWorkerId: workerId })
        : null,
  };
}
