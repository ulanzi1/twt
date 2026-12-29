// The people who entered a field worker's code — Story 13.3b (Tasks 1.2, 1.3; AC1–AC5, AC9; I1–I4, I9; decisions `2026-12-06-555`
// items 1–3, `2026-12-07-556` item 1, `2026-12-08-563` items 1–5, `2026-12-08-564` Q1 B / Q2 A).
//
// TWO reads, ONE definition of a line and of each step:
//   · `pageAttributedForCode` — a keyset page (25 max) for the worker's app, each line with its name CIPHERTEXT only when the name
//     may be shown (the decrypt is the API handler's, inside its compensating audit — `-555` consequence 1);
//   · `countAttributedForCode` — the three counts on the worker's home, over EVERY line (never one page — I9).
// ⭐ Story 13.3f (`-579` Q1 A–Q4 A, `-580` C, `-578` Q2 C) — each line is the JOINING CHECKLIST: terms, identity (five words —
//   `identity-step.ts`), workplace, designation (Story 3.20, `-633` Q5 A), nominees, health form (whether filled only), Submit, fee with the days left of the 30. The first
//   contribution LEFT the worker's app (`-578` Q2 C) — its builder stays for the officers' page (13.4).
//
// ⭐ I1 — a LINE is a `member_attribution` row of this Pariwar whose `attribution_source` is the worker's code, LEAVING OUT a member
//   erased before Submit (`anonymized` with NO first joining event — `-563` item 1) and KEEPING one erased after joining (`-564` Q1 B:
//   the day they joined and its steps after Submit — Submit, identity, fee — no name, still counted). ONE predicate, `LINE_FILTER`, shared by both reads. Erasure is a
//   SOFT delete (`member/anonymize.ts` keeps `members`, `member_attribution`, the events, receipts, the ledger and the two identity
//   columns), so the probe and the steps still read true after one.
// ⭐ The code comes from the CALLER — the API reads it through 13.2's door with the guard's worker id (parent I3). This directory is
//   deliberately OUTSIDE `attribution-code/` (the reach fence's module dir — F15): it never reads the registry.
// ⭐ Steps (each from recorded data, ⛔ re-implemented, ⛔ the joining-fee switch's value today):
//   · joined  — the IST day of the FIRST joining event (`JOINING_EVENT_TYPES`, `payload->>'from_state' = 'pending-fee'` — renewals
//               append `member.vyawastha_shulk_paid` from other states, TR5), `null` before Submit;
//   · terms / workplace / nominees / health — the SAME records as 3.18's next-step rule and the lock-in gate (13.3f DL1), each an
//               `EXISTS (SELECT 1 …)` builder below, LOCKSTEP-pinned to its accessor (⛔ a column of those tables is selected). After
//               Submit terms, nominees and health read ✓ WITHOUT a re-read (DL2: the only Submit emitter ran the gate); workplace is
//               read before and after. The erased line shows none of the four (`null`);
//   · identity — DL3's five words (`identity-step.ts`). "Yes" is `isKycIdentityVerified` over the KYC row's two plaintext columns
//               (QB3: from the data, before and after Submit). The counts compute it IN SQL (`IDENTITY_CHECKED_SQL`), pinned to the
//               function by a LOCKSTEP test over every strength × `trusteeVerified` (I9);
//   · fee     — `paid` when a joining-fee receipt exists (wins — also before Submit, `-564` Q2 A); else `not_paid_optional` when the
//               first joining event is `member.joining_submitted`; else `not_paid` (I4). A receipt is the JOINING fee while lock-in
//               never ends (KD-R1). Only its EXISTENCE is read — ⛔ any other receipt column. The days left of the 30 (`-579` Q4 A;
//               `-522` F1 A, day 30 counting) only when joined, unpaid and the window still runs — display only, ⛔ a gate;
//   · first contribution — an unreversed `member_contribution_ledger` row (⛔ raw events) — the OFFICERS' page only since 13.3f.
// ⭐ The name window, IN SQL, BEFORE any decrypt (I3, TR3; QB4): the ciphertext is selected only when a KYC row exists, the member is
//   not `anonymized`, and `today_IST < start_IST + 4 calendar months` — `start_IST` the Submit day, else the code-entry day
//   (`captured_at`, which for a pre-3.15 row is the payment step where the code was typed — `-556` consequence 1, F4). Postgres clamps a
//   month end (31 Oct + 4 months = 28 Feb, so the name shows through 27 Feb). `today_IST` is the transaction-start clock.
// ⭐ The cursor carries the attribution id only (TR1, `cursor.ts`). Its anchor must be one of THIS code's rows in this Pariwar — an
//   explicit EXISTS with NO state filter (an anchor erased between pages stays valid) BEFORE the page; none ⇒ the same
//   `FieldWorkerCursorInvalidError` a malformed cursor gets (no oracle), and a NULL anchor never reaches the row comparison.
// ⭐ Scope: each read proves the connection's Pariwar first (`assertPariwarScopeSet` ⇔ `pariwarId`) and every statement carries an
//   explicit `pariwar_id = $1` (RLS is the second wall, not the first).
// ⭐ Story 13.6a (AC2, AC4; I3; `2026-12-29-721` QE1 A / QE6 A, `-722` Q3 A) — each line carries `reach`: did the worker tell the Trust they cannot
//   reach this person, and may they tell it now. The LATEST check by `asked_at` is read in statement (2); the word is composed in the line
//   mapping (`reachOf`), after the identity step, because `removed` is known only there. ⭐ I3 — a line whose name is not shown ALWAYS reads
//   `{ none, null, false }`: the day the worker pressed the button would tell them who a nameless line is. ⛔ What the officer found.
//   `readAttributedLineForReach` (one line, for the ask and the take-back) goes through the SAME mapping and starts from the SAME
//   `LINES_FROM_SQL`, so an erased, a foreign and a disowned person are refused by construction.
// ⛔ Selected anywhere here: a phone or an identity number, a document, a nominee, a health answer, an address, a date of birth, the
//   receipt's columns, a member's state or KYC strength in a returned line (I2 — a source test pins the column list, I8), any column
//   of the four step tables (existence only).

import type pg from 'pg';

import { JOINING_EVENT_TYPES } from '../claim/membership-check-read.js';
import { assertPariwarScopeSet } from '../db.js';
import { FieldWorkerCursorInvalidError } from '../field-worker/errors.js';
import type { MemberAttributionId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { decodeAttributedCursor, encodeAttributedCursor } from './cursor.js';
import { readAttributedIdentitySteps, type AttributedIdentityStep, type ResolveRouteClosed } from './identity-step.js';

/** The page size and its ceiling — a bulk-PII guard (each line may carry a decrypted name), ⛔ a tuning knob. */
export const PAGE_ATTRIBUTED_DEFAULT_LIMIT = 25;
export const PAGE_ATTRIBUTED_MAX_LIMIT = 25;

/** How many calendar months a name stays on the worker's line (`-555` item 1; `-556` item 1). */
export const NAME_WINDOW_MONTHS = 4;

/** The fee step's three honest states (`-555` item 1; parent G13). */
export type AttributedFeeStep = 'paid' | 'not_paid' | 'not_paid_optional';

/** `-522` F1 A — the fee counts when paid on or before the 30th day after the day the person pressed Submit (13.4 re-exports it). */
export const FEE_WINDOW_DAYS = 30;

/**
 * One line — the joining checklist (Story 13.3f) — as the domain hands it to the API; the ciphertext is decrypted (or not) there.
 * ⛔ The member id, ⛔ any timestamp. The four step booleans are `null` on the erased nameless line (`-564` Q1 B; BigDev under `-579`
 * item 1: Submit, identity and fee only).
 */
export interface AttributedLine {
  readonly attributionId: MemberAttributionId;
  /** The KYC name ciphertext — ONLY when the name may be shown now (I3); `null` otherwise (no KYC row, out of window, erased). */
  readonly nameCiphertext: string | null;
  /** The IST day of Submit, `YYYY-MM-DD`; `null` before Submit. */
  readonly joinedOn: string | null;
  readonly termsAccepted: boolean | null;
  readonly identity: AttributedIdentityStep;
  readonly workplaceGiven: boolean | null;
  /**
   * Story 3.20 (`2026-12-24-633` Q5 A — a WIDENING of `-579` Q1 A, by name): the person gave a designation — given / not yet ONLY,
   * ⛔ the value (the cost as put). Read before and after Submit, as the workplace is; `null` on the erased nameless line.
   */
  readonly designationGiven: boolean | null;
  readonly nomineesGiven: boolean | null;
  readonly healthFormFilled: boolean | null;
  readonly fee: AttributedFeeStep;
  /** Days left of the 30 to pay the joining fee (30 … 0) — only when joined, not paid, inside the window and not removed; else `null`. */
  readonly feeDaysLeft: number | null;
  /**
   * Story 13.3f DL8 (`-581` C) — the Trust has removed this person (their latest moderation action is `terminate`): the worker's line says
   * so (never why), and shows no days left. ⛔ ever `true` on the erased nameless line (the narrowest reading, BigDev 2026-12-11).
   */
  readonly removed: boolean;
  /** Story 13.6a — the worker's own ask about this person (I3: always empty on a line whose name is not shown). */
  readonly reach: AttributedReach;
}

/**
 * Story 13.6a (AC4) — the worker's own ask about this person: `asked` (open, on `askedOn`), `looked_into` (an officer answered — ⛔ what was
 * found, `-722` Q3 A), else `none`. `mayAsk` — may the worker press "Cannot reach this person" now. ⭐ I3: `none` / `null` / `false` on every
 * line whose name is not shown.
 */
export interface AttributedReach {
  readonly state: 'none' | 'asked' | 'looked_into';
  /** The IST day of the latest ask; `null` when the state is `none`. */
  readonly askedOn: string | null;
  readonly mayAsk: boolean;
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

// ── The shared SQL — BUILDERS (Story 13.4, Task 2.1; TR2) ─────────────────────────────────────────────────────────────────────
// Story 13.3b wrote these as constants bound to `$1` = pariwar id, `$2` = code, `$3` = the joining event types and the aliases `ma` /
// `l`. Story 13.4's "Members brought in" aggregate (`attribution-code/brought-in.ts`) reuses the SAME step definitions over every
// worker of a Pariwar with other placeholder positions — so each fragment is a builder that takes its placeholders AND its outer
// table aliases (⛔ a copy, ⛔ a string-replace of `$n`). Built with 13.3b's own arguments every fragment is TEXTUALLY the old
// constant (a unit test pins the snapshot — `tests/member-attribution/sql-builders.test.ts`). The INNER aliases are fixed and part of
// the contract: `stepsFromSql` names the first joining event `j` (`j.event_type`, `j.joined_on`) and the KYC row `k` — which
// `IDENTITY_CHECKED_SQL` and the name window read.

/** A bare SQL alias or CTE name, and a positional placeholder — the only shapes a builder interpolates (internal callers only). */
const SQL_ALIAS = /^[a-z_][a-z0-9_]*$/;
const SQL_PLACEHOLDER = /^\$[1-9][0-9]*$/;

function alias(a: string): string {
  if (!SQL_ALIAS.test(a)) throw new TypeError(`member-attribution SQL builder: not an alias: ${a}`);
  return a;
}

function placeholder(p: string): string {
  if (!SQL_PLACEHOLDER.test(p)) throw new TypeError(`member-attribution SQL builder: not a placeholder: ${p}`);
  return p;
}

/** The IST "today" on the transaction-start clock (TR6). */
export const TODAY_IST_SQL = `(now() AT TIME ZONE 'Asia/Kolkata')::date`;

/** The first-joining-event probe for the `member_attribution` row aliased `ma` (served by `events_log (pariwar_id, stream_id, event_version)`). */
export function hasJoinedSql(ma: string, joiningTypes: string): string {
  const a = alias(ma);
  return `EXISTS (
      SELECT 1 FROM events_log e
       WHERE e.pariwar_id = ${a}.pariwar_id AND e.stream_id = ${a}.member_id
         AND e.event_type = ANY(${placeholder(joiningTypes)}::text[]) AND e.payload->>'from_state' = 'pending-fee')`;
}

/**
 * Is the member of the `member_attribution` row aliased `ma` erased? A per-row scalar SUBPLAN on `members`' primary key, ⛔ a join: a
 * join lets the planner hash every member of the Pariwar and then SORT the code's rows; a subplan keeps the page an index scan in order
 * that stops at the limit (AC1). `members.state` is the projector's cached column (F6).
 */
export function erasedSql(ma: string): string {
  const a = alias(ma);
  return `coalesce((SELECT m.state = 'anonymized' FROM members m WHERE m.member_id = ${a}.member_id AND m.pariwar_id = ${a}.pariwar_id), false)`;
}

/** ⭐ I1 — ONE predicate for every read of lines: leave out a member erased BEFORE Submit; keep one erased after joining. */
export function lineFilterSql(ma: string, joiningTypes: string): string {
  return `NOT (${erasedSql(ma)} AND NOT ${hasJoinedSql(ma, joiningTypes)})`;
}

/**
 * ⭐ Story 13.9 (I20; `2026-12-29-709` Q12 A) — the person has not disowned the worker: pressed Continue, then "This wasn't me". Such a line is on
 * no list and in no count of the worker's or of the officers' "Members brought in". ⛔ Inside `lineFilterSql`: that one also feeds 13.6's
 * patterns, which keep counting the person (a reason to look, not credit). A scalar subplan, ⛔ a join, for the page's index order (`erasedSql`).
 * ⚠ `IS DISTINCT FROM`, ⛔ `(…) IS NULL` or a `coalesce`: the planner takes those for almost never, or half the time, true, expects few rows and
 * sorts (AC1's EXPLAIN proof caught both). This form it takes for almost always true, which it is.
 */
export function notDisownedSql(ma: string): string {
  const a = alias(ma);
  return `(SELECT mad.attribution_id FROM member_attribution_disowned mad WHERE mad.attribution_id = ${a}.attribution_id) IS DISTINCT FROM ${a}.attribution_id`;
}

/** ⭐ I1, as 13.3b binds it (`ma`, `$3`) — kept exported with its ORIGINAL text. */
export const LINE_FILTER_SQL = lineFilterSql('ma', '$3');

const ERASED_SQL = erasedSql('ma');

/** The lines of a code (`$1` Pariwar, `$2` code), the erasure and the disowned predicates applied. 13.3b's alone — the only fragment that binds the code. */
const LINES_FROM_SQL = `member_attribution ma
 WHERE ma.pariwar_id = $1 AND ma.attribution_source = $2 AND ${LINE_FILTER_SQL} AND ${notDisownedSql('ma')}`;

/**
 * The keyset statement's head (`$1` Pariwar, `$2` code, `$3` joining types; the caller appends the anchor condition, the order and
 * `LIMIT $4`). The EXPLAIN proof (AC1) captures the statement as RUN and plans it.
 */
const PAGE_KEYSET_SELECT_SQL = `SELECT ma.attribution_id, ma.member_id, ma.captured_at::text AS captured_at, ${ERASED_SQL} AS erased
  FROM ${LINES_FROM_SQL}`;

/** ⭐ "Identity checked" IN SQL over the KYC row aliased `k` — LOCKSTEP-pinned to `isKycIdentityVerified` (I9, F7). No row ⇒ false. */
export const IDENTITY_CHECKED_SQL = `coalesce(k.verification_strength::text = 'aadhaar_kyc' OR k.trustee_verified, false)`;

/**
 * The steps of the lines in the relation `lines` aliased `l` (columns `attribution_id, member_id, captured_at, erased` at least) — the
 * first joining event `j` (`j.event_type`, `j.joined_on` = its IST day) and the KYC row `k`. Shared by every read so a step means one thing.
 */
export function stepsFromSql(o: { lines: string; l: string; pariwar: string; joiningTypes: string }): string {
  const l = alias(o.l);
  const p = placeholder(o.pariwar);
  return `${alias(o.lines)} ${l}
  LEFT JOIN LATERAL (
    SELECT e.event_type, (e.occurred_at AT TIME ZONE 'Asia/Kolkata')::date AS joined_on
      FROM events_log e
     WHERE e.pariwar_id = ${p} AND e.stream_id = ${l}.member_id
       AND e.event_type = ANY(${placeholder(o.joiningTypes)}::text[]) AND e.payload->>'from_state' = 'pending-fee'
     ORDER BY e.event_version
     LIMIT 1
  ) j ON true
  LEFT JOIN member_kyc_profiles k ON k.member_id = ${l}.member_id AND k.pariwar_id = ${p}`;
}

/** The fee STEP: a joining-fee receipt EXISTS for the line aliased `l` (only its existence — ⛔ any other column of the receipt). */
export function receiptExistsSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM vyawastha_shulk_receipts r WHERE r.pariwar_id = ${placeholder(pariwar)} AND r.member_id = ${alias(l)}.member_id)`;
}

/** The first-contribution STEP: an unreversed `member_contribution_ledger` row for the line aliased `l` (⛔ raw events). */
export function contributionExistsSql(l: string, pariwar: string): string {
  return `EXISTS (
    SELECT 1 FROM member_contribution_ledger c WHERE c.pariwar_id = ${placeholder(pariwar)} AND c.member_id = ${alias(l)}.member_id AND c.reversed_at IS NULL)`;
}

// ── Story 13.3f — the checklist's four record steps (DL1) — NEW builders beside the snapshot-pinned ones (⛔ inside `stepsFromSql`) ──
// Each is existence only and reads the SAME rows as its accessor (a live LOCKSTEP test pins each pair): terms ⇔ `consentExists(…,
// 'tc_acceptance')` on the DB clock; workplace ⇔ `getMemberPostingLatest` ≠ null; nominees ⇔ `getMemberNominees().length > 0`;
// health ⇔ `getLatestMedicalDisclosure` ≠ null. ⛔ A column of these tables is selected (Tier-1 lives in two of them).

/** Terms: a valid `tc_acceptance` consent for the line aliased `l` — granted ≤ now < revoked, on the DB clock (`consentExists`). */
export function termsAcceptedSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM consent_records cr WHERE cr.pariwar_id = ${placeholder(pariwar)} AND cr.subject_id = ${alias(l)}.member_id
     AND cr.consent_type = 'tc_acceptance' AND cr.granted_at <= now() AND (cr.revoked_at IS NULL OR now() < cr.revoked_at))`;
}

/** Workplace: ANY posting for the line aliased `l` (no filter — `getMemberPostingLatest`). */
export function workplaceGivenSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM member_postings mp WHERE mp.pariwar_id = ${placeholder(pariwar)} AND mp.member_id = ${alias(l)}.member_id)`;
}

/**
 * Designation (Story 3.20, `-633` Q5 A): a row WITH a value for the line aliased `l` (`getMemberDesignationLatest` ≠ null — an erased
 * row is NULL, and erasure NULLs every row of the member, so the two agree). Existence only — ⛔ the text is selected.
 */
export function designationGivenSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM member_designations mdg WHERE mdg.pariwar_id = ${placeholder(pariwar)} AND mdg.member_id = ${alias(l)}.member_id AND mdg.designation IS NOT NULL)`;
}

/** Nominees: ANY nominee row for the line aliased `l` (`getMemberNominees`). */
export function nomineesGivenSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM member_nominees mn WHERE mn.pariwar_id = ${placeholder(pariwar)} AND mn.member_id = ${alias(l)}.member_id)`;
}

/** Health form: ANY medical disclosure for the line aliased `l` (`getLatestMedicalDisclosure`). */
export function healthFormFilledSql(l: string, pariwar: string): string {
  return `EXISTS (SELECT 1 FROM member_medical_disclosures md WHERE md.pariwar_id = ${placeholder(pariwar)} AND md.member_id = ${alias(l)}.member_id)`;
}

/**
 * DL4 — the days left of the 30 for the first joining event aliased `j` (`j.joined_on`), on the DB's IST "today": day 30 counting
 * (D+29 → 1, D+30 → 0, D+31 → negative). `NULL` before Submit (⚠ explicitly — `LEAST` would otherwise ignore the NULL and answer 30).
 * The `LEAST` absorbs a joining event committed past IST midnight after the read's transaction began (it would give 31).
 */
export function feeDaysLeftSql(j: string): string {
  const a = alias(j);
  return `CASE WHEN ${a}.joined_on IS NULL THEN NULL ELSE LEAST(${FEE_WINDOW_DAYS}, (${a}.joined_on + ${FEE_WINDOW_DAYS}) - ${TODAY_IST_SQL}) END`;
}

/**
 * Story 13.6a — the LATEST reach check of the line aliased `l`, as the lateral relation `rc` (`rc.check_id`, `rc.status`, `rc.asked_on` = its IST
 * day). A NEW builder beside the snapshot-pinned ones (⛔ inside `stepsFromSql`: 13.4's aggregate must not read it — I2). At most one check of a
 * line is open and it is always the latest: a new ask is refused while one is open.
 */
export function latestReachCheckSql(l: string, pariwar: string): string {
  return `LEFT JOIN LATERAL (
    SELECT c.check_id, c.status, (c.asked_at AT TIME ZONE 'Asia/Kolkata')::date::text AS asked_on
      FROM field_worker_reach_checks c
     WHERE c.pariwar_id = ${placeholder(pariwar)} AND c.attribution_id = ${alias(l)}.attribution_id
     ORDER BY c.asked_at DESC, c.check_id DESC
     LIMIT 1
  ) rc ON true`;
}

const STEPS_FROM_SQL = stepsFromSql({ lines: 'lines', l: 'l', pariwar: '$1', joiningTypes: '$3' });
const RECEIPT_EXISTS_SQL = receiptExistsSql('l', '$1');

/** ⭐ I3 / QB4 — the name may be shown NOW: a KYC row, not erased, inside four calendar months of Submit (or of the code entry). */
const NAME_IN_WINDOW_SQL = `(k.member_id IS NOT NULL AND NOT l.erased
    AND ${TODAY_IST_SQL} < coalesce(j.joined_on, (l.captured_at AT TIME ZONE 'Asia/Kolkata')::date) + make_interval(months => ${NAME_WINDOW_MONTHS}))`;

const TERMS_ACCEPTED_SQL = termsAcceptedSql('l', '$1');
const WORKPLACE_GIVEN_SQL = workplaceGivenSql('l', '$1');
const DESIGNATION_GIVEN_SQL = designationGivenSql('l', '$1');
const NOMINEES_GIVEN_SQL = nomineesGivenSql('l', '$1');
const HEALTH_FORM_FILLED_SQL = healthFormFilledSql('l', '$1');
const FEE_DAYS_LEFT_SQL = feeDaysLeftSql('j');

const LATEST_REACH_CHECK_SQL = latestReachCheckSql('l', '$1');

const JOINING_TYPES = [...JOINING_EVENT_TYPES];

function feeOf(receipt: boolean, joiningEventType: string | null): AttributedFeeStep {
  if (receipt) return 'paid';
  if (joiningEventType === 'member.joining_submitted') return 'not_paid_optional';
  return 'not_paid';
}

interface PageRow {
  attribution_id: string;
  member_id: string;
  erased: boolean;
  name_ciphertext: string | null;
  joined_on: string | null;
  joining_event_type: string | null;
  terms_accepted: boolean;
  workplace_given: boolean;
  designation_given: boolean;
  nominees_given: boolean;
  health_form_filled: boolean;
  fee_receipt: boolean;
  fee_days_left: number | null;
  name_shown: boolean;
  reach_check_id: string | null;
  reach_status: 'open' | 'withdrawn' | 'checked' | null;
  reach_asked_on: string | null;
}

/** A line's position, as the keyset statement (1) yields it — what the steps statement (2) takes. */
interface KeyedRow {
  attribution_id: string;
  member_id: string;
  captured_at: string;
  erased: boolean;
}

/** One composed line, with what the ask and the take-back judge (⛔ on the page's line: the check id, the two rules behind `mayAsk`). */
interface ComposedLine {
  readonly line: AttributedLine;
  readonly nameShown: boolean;
  readonly mayBeMarked: boolean;
  readonly openCheckId: string | null;
}

const NO_REACH: AttributedReach = { state: 'none', askedOn: null, mayAsk: false };

/** Story 13.6a (AC4; I3) — the line's `reach`. ⭐ A line whose name is not shown carries no trace of a check, whatever the row says. */
function reachOf(r: Pick<PageRow, 'name_shown' | 'reach_status' | 'reach_asked_on'>, mayBeMarked: boolean): AttributedReach {
  if (!r.name_shown) return NO_REACH;
  const mayAsk = mayBeMarked && r.reach_status !== 'open';
  if (r.reach_status === 'open') return { state: 'asked', askedOn: r.reach_asked_on, mayAsk };
  if (r.reach_status === 'checked') return { state: 'looked_into', askedOn: r.reach_asked_on, mayAsk };
  return { ...NO_REACH, mayAsk };
}

/**
 * Statements (2) and (3) and the line mapping, over lines already keyed — ONE place, for the page and for the one-line read (Story 13.6a).
 * ⛔ Exported: a caller could key lines that skip `LINES_FROM_SQL`.
 */
async function composeLines(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  page: readonly KeyedRow[],
  resolveRouteClosed?: ResolveRouteClosed,
): Promise<ComposedLine[]> {
  if (page.length === 0) return [];
  // (2) The steps of THOSE lines, in page order — the name ciphertext only inside its window (I3).
  const { rows } = await client.query<PageRow>(
    `WITH lines AS (
       SELECT u.attribution_id, u.member_id, u.captured_text::timestamptz AS captured_at, u.erased, u.ord
         FROM unnest($2::uuid[], $4::uuid[], $5::text[], $6::boolean[]) WITH ORDINALITY AS u(attribution_id, member_id, captured_text, erased, ord)
     )
     SELECT l.attribution_id, l.member_id, l.erased,
            CASE WHEN ${NAME_IN_WINDOW_SQL} THEN k.name_ciphertext END AS name_ciphertext,
            j.joined_on::text AS joined_on,
            j.event_type AS joining_event_type,
            ${TERMS_ACCEPTED_SQL} AS terms_accepted,
            ${WORKPLACE_GIVEN_SQL} AS workplace_given,
            ${DESIGNATION_GIVEN_SQL} AS designation_given,
            ${NOMINEES_GIVEN_SQL} AS nominees_given,
            ${HEALTH_FORM_FILLED_SQL} AS health_form_filled,
            ${RECEIPT_EXISTS_SQL} AS fee_receipt,
            ${FEE_DAYS_LEFT_SQL} AS fee_days_left,
            ${NAME_IN_WINDOW_SQL} AS name_shown,
            rc.check_id AS reach_check_id, rc.status AS reach_status, rc.asked_on AS reach_asked_on
       FROM ${STEPS_FROM_SQL}
  ${LATEST_REACH_CHECK_SQL}
      ORDER BY l.ord`,
    [
      pariwarId,
      page.map((r) => r.attribution_id),
      JOINING_TYPES,
      page.map((r) => r.member_id),
      page.map((r) => r.captured_at),
      page.map((r) => r.erased),
    ],
  );
  // (3) DL3 — the identity word of THOSE members: one facts statement, then the pure rule (`identity-step.ts`).
  const identities = await readAttributedIdentitySteps(
    client,
    pariwarId,
    rows.map((r) => r.member_id),
    resolveRouteClosed,
  );
  return rows.map((r) => {
    const joined = r.joined_on !== null;
    const fee = feeOf(r.fee_receipt, r.joining_event_type);
    // DL2 — after Submit, terms / nominees / health are done by construction (the gate ran); ⛔ a later change unticks a joined person.
    const gated = (exists: boolean): boolean | null => (r.erased ? null : joined ? true : exists);
    const removed = !r.erased && identities.get(r.member_id)?.removed === true;
    // Story 13.6a (QE1 A) — joined, the name still shown (⇒ not erased) and not removed by the Trust.
    const mayBeMarked = joined && r.name_shown && !r.erased && !removed;
    const line: AttributedLine = {
      attributionId: r.attribution_id as MemberAttributionId,
      nameCiphertext: r.name_ciphertext,
      joinedOn: r.joined_on,
      termsAccepted: gated(r.terms_accepted),
      identity: identities.get(r.member_id)?.identity ?? 'not_yet',
      workplaceGiven: r.erased ? null : r.workplace_given,
      designationGiven: r.erased ? null : r.designation_given,
      nomineesGiven: gated(r.nominees_given),
      healthFormFilled: gated(r.health_form_filled),
      fee,
      // DL8 — a removed person shows no days left (`-581` C); ⛔ on the erased line (never marked removed, its countdown as for any line).
      feeDaysLeft: !removed && fee !== 'paid' && r.fee_days_left !== null && r.fee_days_left >= 0 ? r.fee_days_left : null,
      removed,
      reach: reachOf(r, mayBeMarked),
    };
    return { line, nameShown: r.name_shown, mayBeMarked, openCheckId: r.reach_status === 'open' ? r.reach_check_id : null };
  });
}

/**
 * Story 13.3b — one page of the people who entered `code` in `pariwarId`, newest code entry first (`captured_at DESC, attribution_id
 * DESC`, served by `member_attribution_pariwar_source_idx` — 0233). `cursor` comes from a previous page's `nextCursor`; a malformed
 * one, or one whose anchor is not this code's in this Pariwar, throws `FieldWorkerCursorInvalidError`. A non-integer `limit` throws
 * `RangeError`; the size is clamped to [1, 25]. Story 13.3f — each line is the checklist; `resolveRouteClosed` is the photos route's
 * switch (the API's seam), omitted ⇒ CLOSED (DL3).
 *
 * @throws FieldWorkerCursorInvalidError | AttributedPeopleScopeMismatchError | RangeError
 */
export async function pageAttributedForCode(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; code: string; cursor?: string; limit?: number; resolveRouteClosed?: ResolveRouteClosed },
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
  const keyed = await client.query<KeyedRow>(
    `${PAGE_KEYSET_SELECT_SQL} ${after}
      ORDER BY ma.captured_at DESC, ma.attribution_id DESC
      LIMIT $4`,
    keyParams,
  );
  const page = keyed.rows.slice(0, limit);
  if (page.length === 0) return { lines: [], nextCursor: null };

  const lines = (await composeLines(client, input.pariwarId, page, input.resolveRouteClosed)).map((c) => c.line);
  const last = lines[lines.length - 1];
  return { lines, nextCursor: keyed.rows.length > limit && last !== undefined ? encodeAttributedCursor(last.attributionId) : null };
}

/**
 * Story 13.3b — the counts over EVERY line of `code` in `pariwarId` (I9), with the page's step definitions. ONE statement. Three since
 * Story 13.3f (`-578` Q2 C: the first contribution left the worker's app). ⛔ A name, ⛔ a ciphertext: no window is needed.
 *
 * @throws AttributedPeopleScopeMismatchError
 */
export async function countAttributedForCode(client: pg.PoolClient, input: { pariwarId: PariwarId; code: string }): Promise<AttributedCounts> {
  await assertScope(client, input.pariwarId);
  const { rows } = await client.query<{ used_code: number; identity_checked: number; fee_paid: number }>(
    `WITH lines AS MATERIALIZED (
       SELECT ma.attribution_id, ma.member_id, ma.captured_at, ${ERASED_SQL} AS erased
         FROM ${LINES_FROM_SQL}
     )
     SELECT count(*)::int AS used_code,
            count(*) FILTER (WHERE ${IDENTITY_CHECKED_SQL})::int AS identity_checked,
            count(*) FILTER (WHERE ${RECEIPT_EXISTS_SQL})::int AS fee_paid
       FROM ${STEPS_FROM_SQL}`,
    [input.pariwarId, input.code, JOINING_TYPES],
  );
  const r = rows[0]!;
  return { usedCode: r.used_code, identityChecked: r.identity_checked, feePaid: r.fee_paid };
}

/** What the ask and the take-back judge about ONE line of the worker's (Story 13.6a). */
export interface AttributedLineForReach {
  /** Joined ∧ the name still shown ∧ not erased ∧ not removed (QE1 A). */
  readonly mayBeMarked: boolean;
  /** The name is shown to the worker now — a take-back on a nameless line is refused (I3). */
  readonly nameShown: boolean;
  /** The line's open check, or `null`. */
  readonly openCheckId: string | null;
}

/**
 * Story 13.6a (AC2, AC3) — ONE line of `code` in `pariwarId`, by attribution id, or `null` when it is not among the worker's people (unknown,
 * another code's, another Pariwar's, erased before Submit, or a person who disowned the worker — one answer). The keyset statement's own head,
 * then the page's own mapping: a rule about lines cannot hold on the page and not here.
 *
 * @throws AttributedPeopleScopeMismatchError
 */
export async function readAttributedLineForReach(
  client: pg.PoolClient,
  input: { pariwarId: PariwarId; code: string; attributionId: MemberAttributionId },
): Promise<AttributedLineForReach | null> {
  await assertScope(client, input.pariwarId);
  const keyed = await client.query<KeyedRow>(`${PAGE_KEYSET_SELECT_SQL} AND ma.attribution_id = $4::uuid`, [
    input.pariwarId,
    input.code,
    JOINING_TYPES,
    input.attributionId,
  ]);
  const [one] = await composeLines(client, input.pariwarId, keyed.rows);
  return one === undefined ? null : { mayBeMarked: one.mayBeMarked, nameShown: one.nameShown, openCheckId: one.openCheckId };
}

/**
 * Story 13.6a (AC2's limit; QE6 A) — how many of the code's lines have an OPEN check AND a name the worker may still see. ⭐ The second half is the
 * point: a check on a line whose name has gone can be neither taken back nor, for an erased person, answered — counting it would fill the
 * worker's 25 for good.
 *
 * @throws AttributedPeopleScopeMismatchError
 */
export async function countOpenReachChecksForCode(client: pg.PoolClient, input: { pariwarId: PariwarId; code: string }): Promise<number> {
  await assertScope(client, input.pariwarId);
  const { rows } = await client.query<{ n: number }>(
    `WITH lines AS MATERIALIZED (
       SELECT ma.attribution_id, ma.member_id, ma.captured_at, ${ERASED_SQL} AS erased
         FROM ${LINES_FROM_SQL}
          AND EXISTS (SELECT 1 FROM field_worker_reach_checks c WHERE c.pariwar_id = $1 AND c.attribution_id = ma.attribution_id AND c.status = 'open')
     )
     SELECT count(*) FILTER (WHERE ${NAME_IN_WINDOW_SQL})::int AS n
       FROM ${STEPS_FROM_SQL}`,
    [input.pariwarId, input.code, JOINING_TYPES],
  );
  return rows[0]?.n ?? 0;
}
