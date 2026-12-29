// The ANSWER NOTICE — the domain half of the text that says there is an answer on a request for support (Story 6.42, Task 3; AC1–AC6, AC9;
// `2026-12-28-699` Q1 A / Q2 A and `2026-12-29-712` Q1 B / Q2 A, Trustee-ratified; `2026-12-29-711` DL1–DL15). Transport-free; ⛔ nothing here
// decrypts (the jobs child does, AFTER the claiming commit). `suspicion-notice.ts` is the machine this one copies.
//
// ⭐ AN ANSWER IS ONE EVENT of the claim's stream (F1: every change of state leaves one). `answerKindSql` is the ONLY definition of an answer (DL2);
// the selector, the locked re-check and the "a later answer" question all read it. ⛔ No decision writer is edited (DL1).
//   refusal   — `claim.verifier_denied`; `claim.state_trustee_denied` but ⛔ the two bank-detail closures (their own text); `claim.r9_outcome` denied;
//   approval  — `claim.state_trustee_approved`; `claim.r9_outcome` approved, ⛔ of a claim already approved (DL15: nothing changes for the family);
//   review    — a stage's `…_reviewed` that decided (`reversed` / `upheld`), ⛔ an `advance`, ⛔ a trustee's `check_again` on a lapse, which is written
//               as the SAME event as a real win (F5) and is told apart by the event just before it (the two are written in one transaction).
// ⛔ Never an answer: the District Admin's approval, the cycle commit, `claim.reversed` (written beside the review event: counting it doubles the text).
//
// ⭐ A refusal on SUSPICION keeps its own texts (`-699`, told). It is still a CANDIDATE, flagged `suspicion`, because staff can revise its reason later
// (F7), which would leave the old event looking like an ordinary refusal: the sweep records ONE finished row the first time it sees it (DL14).
//
// ⭐ Only an APPROVAL is judged again at send time (DL5): it can be taken back or closed before the text goes. A refusal or an answered review is
// always sent, also when the claim has been closed since (`-712` Q1 B for a review won on a death already being paid).
//
// ⭐ WHO (DL6): the claimant now on the claim's contact record, at `-293` item 1 B's number (`readRefusedFilerRecipient`), under BOTH successor rules
// of `readCorrectionRecipients`; ⛔ its `nobody` arm (a refused claim may have no determination, and its claimant still asked). Agreement (DL7): live
// AND given by the claimant now on file.
// ⭐ `2026-12-29-716` Q1 A / Q2 B (Trustee-ratified): while a live finding stands, a NOMINEE claimant whose entry it NAMES is ⛔ texted; one whose entry is
// ⛔ yet CLEARED on this claim (standing and unanswered by nobody — `-715`'s dated line) WAITS: ⛔ row for a fresh answer, so it is due again every day; a
// claimed row is PARKED. A refusal and an answered review are ⛔ held up by a finding, and neither successor rule sees this person.
//
// ⭐ The due rule: (a candidate with no FINISHED row) OR (an `attempting` row): a crashed send is ALWAYS taken up again. A re-check that fails on an
// `attempting` row ends it `error` — a claiming commit happened, so a text MAY have gone — ⛔ never `skipped_superseded` / `no_target`.
// ⚠ AT-LEAST-ONCE: a crash after a gateway accept may produce a second text; `attempt_count` and `first_detail` record it.
// ⭐ LOCKS: ONLY the claim row (`FOR UPDATE`, `SET LOCAL lock_timeout`). ⛔ NOTHING here writes a claim decision, event or state.
//
// ⚠ ⛔ Never a Drizzle correlated subquery — raw SQL with explicit `an_` aliases.

import { type SQL, sql } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { ANSWER_NOTICE_DETAIL_PATTERN } from '../schema/claim_answer_notices.js';
import { correctionChainOf, readClaimContact, readClaimContactAgreementState, readVersionChainIndex } from './claim-contact-check.js';
import { CORRECTION_SEND_LEASE_MS } from './correction-reminder-record.js';
import { getEffectiveNomineeDeclaration, payeeOfDeclaration, withheldNomineeRoots } from './nominee-effective.js';
import { FINALLY_APPROVED_CLAIM_STATES } from './one-payment-per-death.js';
import {
  readRefusedFilerRecipient,
  SUSPICION_NOTICE_LOCK_TIMEOUT,
  SUSPICION_NOTICE_PAGE_CAP,
  suspicionNoticeDetail,
  type SuspicionNoticeDetailInput,
  type SuspicionNoticeRecipient,
} from './suspicion-notice.js';
import { POST_DEATH_NOMINEE_CHANGE_REASON_CODE } from './suspicion-refusal.js';

/** The sweep's page size cap. */
export const ANSWER_NOTICE_PAGE_CAP = SUSPICION_NOTICE_PAGE_CAP;
/** `claimed_by_job` of an `attempting` row a HELD sweep parked. ⚠ LOCKSTEP with 0266's parked CHECK and its trigger. */
export const ANSWER_NOTICE_PARKED_BY = 'sweep:held';

type Queryable = Pick<pg.Pool, 'query'> | Pick<pg.PoolClient, 'query'>;

const dialect = new PgDialect();

async function run<T extends pg.QueryResultRow>(q: Queryable, statement: SQL): Promise<T[]> {
  const { sql: text, params } = dialect.sqlToQuery(statement);
  const { rows } = await q.query<T>(text, params as unknown[]);
  return rows;
}

const toDate = (v: Date | string): Date => (v instanceof Date ? v : new Date(v));

// ── The `detail` grammar — ONE builder ───────────────────────────────────────────────────────────────────────────

/** Why a fresh row finished with ⛔ text to send (`skipped_superseded`). ⚠ LOCKSTEP with 0266's grammar. */
export const ANSWER_NOTICE_SKIP_REASONS = ['claim_closed', 'approval_withdrawn', 'suspicion_refusal'] as const;
export type AnswerNoticeSkipReason = (typeof ANSWER_NOTICE_SKIP_REASONS)[number];
/** Why ⛔ person could be texted (`no_target`). ⚠ LOCKSTEP, as above. */
export const ANSWER_NOTICE_NO_TARGET_REASONS = ['no_contact_record', 'agreement_not_live', 'claimant_not_authorised', 'no_sendable_number'] as const;
export type AnswerNoticeNoTargetReason = (typeof ANSWER_NOTICE_NO_TARGET_REASONS)[number];
/** Why a locked re-check ended an `attempting` row. ⚠ LOCKSTEP, as above. */
export const ANSWER_NOTICE_RECHECK_REASONS = [
  'claim_closed',
  'approval_withdrawn',
  'not_an_answer',
  'no_contact_record',
  'agreement_not_live',
  'claimant_not_authorised',
] as const;
export type AnswerNoticeRecheckReason = (typeof ANSWER_NOTICE_RECHECK_REASONS)[number];

export type AnswerNoticeDetailInput =
  | { readonly kind: 'skipped'; readonly reason: AnswerNoticeSkipReason }
  | { readonly kind: 'no_target'; readonly reason: AnswerNoticeNoTargetReason }
  | { readonly kind: 'recheck'; readonly reason: AnswerNoticeRecheckReason }
  /** The analog's own values, built by its builder (one classification of a gateway / config result, ⛔ a second). */
  | Extract<SuspicionNoticeDetailInput, { kind: 'exhausted_three_days' | 'name' | 'pre_send' | 'send' }>;

/** ⭐ THE ONLY way a `detail` / `first_detail` of this table is built (0266 CHECKs the SAME grammar). */
export function answerNoticeDetail(d: AnswerNoticeDetailInput): string {
  switch (d.kind) {
    case 'skipped':
      return `skipped:${d.reason}`;
    case 'no_target':
      return `no_target:${d.reason}`;
    case 'recheck':
      return `exhausted:recheck_${d.reason}`;
    default:
      return suspicionNoticeDetail(d);
  }
}

const DETAIL_PATTERN = new RegExp(ANSWER_NOTICE_DETAIL_PATTERN);

/** Does `detail` match the grammar (0266's CHECK — the SAME pattern)? */
export function isAnswerNoticeDetail(detail: string): boolean {
  return DETAIL_PATTERN.test(detail);
}

function assertDetail(detail: string | null): void {
  if (detail !== null && !isAnswerNoticeDetail(detail)) {
    throw new Error('[answer-notice] a detail outside the fixed grammar — build it with answerNoticeDetail');
  }
}

// ── ⭐ THE ONE DEFINITION OF AN ANSWER (DL2) ───────────────────────────────────────────────────────────────────────

export type AnswerKind = 'refusal' | 'approval' | 'review';

/** The two bank-detail closures (`writeClosureChain`): their family has its own text. ⛔ `correction_super_admin_refusal`, an ordinary refusal. */
const CLOSURE_TRIGGERS = ['correction_closure_approved', 'correction_closure_super_admin'] as const;

const listSql = (values: readonly string[]): SQL => sql.join(values.map((v) => sql`${v}`), sql`, `);

/** The answer an event is — `'refusal' | 'approval' | 'review'` — or NULL. `alias` is a row of `events_log`. */
function answerKindSql(alias: string): SQL {
  const e = sql.raw(alias);
  return sql`(CASE
    WHEN ${e}.event_type = 'claim.verifier_denied' THEN 'refusal'
    WHEN ${e}.event_type = 'claim.state_trustee_denied'
     AND COALESCE(${e}.payload->>'trigger', '') NOT IN (${listSql(CLOSURE_TRIGGERS)}) THEN 'refusal'
    WHEN ${e}.event_type = 'claim.state_trustee_approved' THEN 'approval'
    WHEN ${e}.event_type = 'claim.r9_outcome' AND ${e}.payload->>'outcome' = 'denied' THEN 'refusal'
    WHEN ${e}.event_type = 'claim.r9_outcome' AND ${e}.payload->>'outcome' = 'approved'
     AND ${e}.payload->>'from_state' IS DISTINCT FROM 'state_trustee_approved' THEN 'approval'
    WHEN ${e}.event_type IN ('claim.appeal_stage1_reviewed', 'claim.appeal_stage2_reviewed', 'claim.appeal_stage3_reviewed')
     AND ${e}.payload->>'decision' IN ('reversed', 'upheld')
     AND NOT EXISTS (
       SELECT 1 FROM events_log an_prev
        WHERE an_prev.pariwar_id = ${e}.pariwar_id
          AND an_prev.stream_id = ${e}.stream_id
          AND an_prev.event_version = ${e}.event_version - 1
          AND an_prev.event_type = 'claim.lapse_exception_decided'
          AND an_prev.payload->>'decision' = 'check_again'
          AND an_prev.payload->>'from_state' = 'appeal_stage_1') THEN 'review'
  END)`;
}

/**
 * DL14 — is this event a refusal the claim's LIVE decision row calls a suspicion? ⛔ `standingSuspicionRefusalSql`: it stops being true once the
 * review is won or the claim is closed, so it cannot say what a past refusal WAS (F7).
 */
function isSuspicionRefusalEventSql(alias: string): SQL {
  const e = sql.raw(alias);
  return sql`(${e}.event_type = 'claim.verifier_denied' AND EXISTS (
    SELECT 1 FROM claim_verifier_decisions an_d
     WHERE an_d.pariwar_id = ${e}.pariwar_id
       AND an_d.claim_case_id = ${e}.stream_id
       AND an_d.superseded_at IS NULL
       AND an_d.outcome = 'denied'
       AND an_d.reason_code = ${POST_DEATH_NOMINEE_CHANGE_REASON_CODE}))`;
}

// ── The selector — cross-tenant, BYPASSRLS pool, keyset-paged on (claim, event version) ─────────────────────────────

/** One due answer. */
export interface DueAnswerNotice {
  readonly pariwarId: PariwarId;
  readonly claimCaseId: ClaimId;
  readonly answerEventVersion: number;
  /** DL14 — a refusal on suspicion: recorded as skipped, ⛔ texted. */
  readonly suspicion: boolean;
  /** A crash left an `attempting` row: it is taken up again whatever the event is now. */
  readonly hasAttemptingRow: boolean;
}

/** ⭐ The cursor is the PAIR — on the claim alone, a claim's second answer would be skipped at a page's edge. */
export interface AnswerNoticeCursor {
  readonly claimCaseId: string;
  readonly answerEventVersion: number;
}

/**
 * ⭐ DL1 — the answers due a text, one keyset page: a candidate with ⛔ FINISHED row, or any event with an `attempting` row. `allow` (tests) narrows it.
 *
 * ── DELIBERATE: a CROSS-TENANT READ on the BYPASSRLS pool (family 9) ──
 * The sweep has ⛔ no tenant to start from: it must find every Pariwar's due answers, and a per-tenant loop would first need a cross-tenant read to
 * enumerate the Pariwars (the same bypass). It RETURNS ids, an event's position and two flags — ⛔ PII, ⛔ a value of one tenant reaching another; every
 * write that follows runs in its own `withPariwarScope` transaction, under RLS, after a locked re-check. RE-EXAMINE when: the result ever carries
 * more than that, a write is added on this pool, the pool loses BYPASSRLS, or a per-tenant scheduler exists.
 */
export async function selectDueAnswerNotices(
  q: Queryable,
  input: { readonly after: AnswerNoticeCursor | null; readonly limit: number; readonly allow: readonly string[] | null },
): Promise<readonly DueAnswerNotice[]> {
  const size = clampLimit(input.limit, { default: ANSWER_NOTICE_PAGE_CAP, cap: ANSWER_NOTICE_PAGE_CAP });
  const after =
    input.after === null
      ? sql``
      : sql` AND (an_c.claim_case_id, an_e.event_version) > (${input.after.claimCaseId}::uuid, ${input.after.answerEventVersion}::bigint)`;
  // ⚠ `sql.param` — a bare array in a Drizzle template is EXPANDED into one parameter per element.
  const allow = input.allow === null ? sql`` : sql` AND an_c.pariwar_id = ANY(${sql.param([...input.allow])}::uuid[])`;
  const rows = await run<{ pariwar_id: string; claim_case_id: string; event_version: string; suspicion: boolean; has_attempting: boolean }>(
    q,
    sql`
      SELECT an_c.pariwar_id, an_c.claim_case_id, an_e.event_version::text AS event_version,
             ${isSuspicionRefusalEventSql('an_e')} AS suspicion,
             (an_n.notice_id IS NOT NULL) AS has_attempting
        FROM claims an_c
        JOIN events_log an_e ON an_e.pariwar_id = an_c.pariwar_id AND an_e.stream_id = an_c.claim_case_id
        LEFT JOIN claim_answer_notices an_n
          ON an_n.pariwar_id = an_c.pariwar_id AND an_n.claim_case_id = an_c.claim_case_id AND an_n.answer_event_version = an_e.event_version
       WHERE ((an_n.notice_id IS NULL AND ${answerKindSql('an_e')} IS NOT NULL) OR an_n.outcome = 'attempting')${after}${allow}
       ORDER BY an_c.claim_case_id ASC, an_e.event_version ASC
       LIMIT ${sql.raw(String(size))}
    `,
  );
  return rows.map((r) => ({
    pariwarId: r.pariwar_id as PariwarId,
    claimCaseId: r.claim_case_id as ClaimId,
    answerEventVersion: Number(r.event_version),
    suspicion: r.suspicion,
    hasAttemptingRow: r.has_attempting,
  }));
}

// ── The hold and the give-up — the hold's unit is the PARIWAR (one text: the templates are every Pariwar's, the helpline is its own) ──

/**
 * The Pariwars of every `attempting` row past the send lease, so the sweep can decide which are HELD before it parks or gives up anything.
 *
 * ── DELIBERATE: a CROSS-TENANT READ on the BYPASSRLS pool (family 9) ──
 * The park's and the give-up's twin: they span every tenant, and so must the scopes they act on. It RETURNS Pariwar ids only. RE-EXAMINE when: the
 * result ever carries more, the pool loses BYPASSRLS, or a per-tenant scheduler exists.
 */
export async function listStalledAnswerNoticePariwars(
  q: Queryable,
  input: { readonly now: Date; readonly allow: readonly string[] | null },
): Promise<PariwarId[]> {
  const { rows } = await q.query<{ pariwar_id: string }>(
    `SELECT DISTINCT pariwar_id FROM claim_answer_notices
      WHERE outcome = 'attempting' AND claimed_at < $1
        AND ($2::uuid[] IS NULL OR pariwar_id = ANY($2::uuid[]))
      ORDER BY pariwar_id`,
    [new Date(input.now.getTime() - CORRECTION_SEND_LEASE_MS), input.allow === null ? null : [...input.allow]],
  );
  return rows.map((r) => r.pariwar_id as PariwarId);
}

/**
 * THE HOLD PARK: every `attempting` row of a HELD Pariwar past the send lease, ⛔ already parked. Returns the claims, for ONE alarm (ids only).
 *
 * ── DELIBERATE: a CROSS-TENANT WRITE on the BYPASSRLS pool (family 9) ──
 * `parkHeldSuspicionNotices`' reasoning, unchanged: its predicate and its effect (one marker value and the run's instant) read and write ⛔ nothing
 * tenant-derived; `allow` (tests) narrows it; a child re-claiming the row concurrently is settled by the two UPDATEs' own predicates. RE-EXAMINE
 * when: the statement ever writes a value derived from another row or tenant, the pool loses BYPASSRLS, or a per-tenant scheduler exists.
 */
export async function parkHeldAnswerNotices(
  q: Queryable,
  input: { readonly now: Date; readonly held: readonly PariwarId[] },
): Promise<ClaimId[]> {
  if (input.held.length === 0) return [];
  const { rows } = await q.query<{ claim_case_id: string }>(
    `UPDATE claim_answer_notices
        SET claimed_by_job = $2, parked_at = $3::timestamptz, updated_at = clock_timestamp()
      WHERE outcome = 'attempting' AND claimed_at < $1 AND claimed_by_job <> $2
        AND pariwar_id = ANY($4::uuid[])
      RETURNING claim_case_id`,
    [new Date(input.now.getTime() - CORRECTION_SEND_LEASE_MS), ANSWER_NOTICE_PARKED_BY, input.now, [...input.held]],
  );
  return rows.map((r) => r.claim_case_id as ClaimId);
}

/**
 * THE GIVE-UP, over the UN-HELD Pariwars only: a row still `attempting` whose anchor (`aging_since`, plus the time a parked row has sat parked) is
 * before `cutoff`, and claimed before the send lease, becomes `error` / `exhausted:attempting_three_days`. Returns the claims, for the alarm.
 *
 * ── DELIBERATE: a CROSS-TENANT WRITE on the BYPASSRLS pool (family 9) ──
 * `expireExhaustedSuspicionNotices`' reasoning, unchanged: a time bound over every tenant's rows whose predicate and effect read and write ⛔ nothing
 * tenant-derived. The lease guard leaves a row a live child holds to that child's own compare-and-set. RE-EXAMINE when: the statement ever writes a
 * value derived from another row or tenant, the pool loses BYPASSRLS, a per-tenant scheduler exists, or `CORRECTION_SEND_LEASE_MS` moves.
 */
export async function expireExhaustedAnswerNotices(
  q: Queryable,
  input: { readonly cutoff: Date; readonly now: Date; readonly pariwars: readonly PariwarId[] },
): Promise<ClaimId[]> {
  if (input.pariwars.length === 0) return [];
  const { rows } = await q.query<{ claim_case_id: string }>(
    `UPDATE claim_answer_notices
        SET outcome = 'error',
            first_detail = COALESCE(first_detail, detail),
            detail = $4,
            updated_at = clock_timestamp()
      WHERE outcome = 'attempting' AND claimed_at < $2
        AND (CASE WHEN claimed_by_job = $5
                  THEN aging_since + GREATEST($3::timestamptz - parked_at, interval '0')
                  ELSE aging_since END) < $1
        AND pariwar_id = ANY($6::uuid[])
      RETURNING claim_case_id`,
    [
      input.cutoff,
      new Date(input.now.getTime() - CORRECTION_SEND_LEASE_MS),
      input.now,
      answerNoticeDetail({ kind: 'exhausted_three_days' }),
      ANSWER_NOTICE_PARKED_BY,
      [...input.pariwars],
    ],
  );
  return rows.map((r) => r.claim_case_id as ClaimId);
}

// ── The locked claim and the re-check ────────────────────────────────────────────────────────────────────────────

interface LockedClaim {
  readonly currentState: string;
  readonly deceasedMemberId: MemberId;
}

async function lockClaim(client: pg.PoolClient, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<LockedClaim> {
  await client.query(`SET LOCAL lock_timeout = '${SUSPICION_NOTICE_LOCK_TIMEOUT}'`);
  const { rows } = await client.query<{ current_state: string; deceased_member_id: string }>(
    `SELECT current_state::text AS current_state, deceased_member_id FROM claims
      WHERE pariwar_id = $1 AND claim_case_id = $2 FOR UPDATE`,
    [pariwarId, claimCaseId],
  );
  const row = rows[0];
  // The selector read this claim moments ago; claims are ⛔ never deleted — a data fault.
  if (!row) throw new Error(`[answer-notice] claim ${claimCaseId} is missing under Pariwar ${pariwarId}`);
  return { currentState: row.current_state, deceasedMemberId: row.deceased_member_id as MemberId };
}

interface AnswerFacts {
  readonly kind: AnswerKind | null;
  readonly suspicion: boolean;
  /**
   * A LATER event of the claim is another answer, or takes a final approval back (F4).
   * ⚠ The take-back arm is a SECOND lock, redundant by construction today: a step-back leaves the claim ⛔ finally approved (the state check
   * catches it), and the only way back to finally approved writes a later answer. ⇒ ⛔ no leg can fail without it alone.
   */
  readonly overtaken: boolean;
}

/** What the event is NOW, on the locked transaction's client — the selector's OWN definition. */
async function readAnswerFacts(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, answerEventVersion: number): Promise<AnswerFacts> {
  const result = await db.execute<{ kind: AnswerKind | null; suspicion: boolean; overtaken: boolean }>(sql`
    SELECT ${answerKindSql('an_e')} AS kind,
           ${isSuspicionRefusalEventSql('an_e')} AS suspicion,
           EXISTS (
             SELECT 1 FROM events_log an_l
              WHERE an_l.pariwar_id = an_e.pariwar_id
                AND an_l.stream_id = an_e.stream_id
                AND an_l.event_version > an_e.event_version
                AND (${answerKindSql('an_l')} IS NOT NULL
                     OR (an_l.payload->>'from_state' = 'state_trustee_approved' AND an_l.payload->>'to_state' = 'verifier_approved'))
           ) AS overtaken
      FROM events_log an_e
     WHERE an_e.pariwar_id = ${pariwarId} AND an_e.stream_id = ${claimCaseId} AND an_e.event_version = ${answerEventVersion}
  `);
  return result.rows?.[0] ?? { kind: null, suspicion: false, overtaken: false };
}

type Recheck =
  | { readonly ok: true; readonly recipient: SuspicionNoticeRecipient; readonly locale: 'hi' | 'en' }
  /** `-716` Q2 B — ⛔ decided yet: nothing is finished, and the answer stays due. */
  | { readonly ok: 'wait' }
  /** A fresh row ends as `fresh` says (`null` ⇒ ⛔ row); an `attempting` one ends `error` with `attempting`. */
  | {
      readonly ok: false;
      readonly fresh: { readonly outcome: 'skipped_superseded' | 'no_target'; readonly detail: string } | null;
      readonly attempting: AnswerNoticeRecheckReason;
    };

/** The whole re-check, in order: suspicion (DL14), still an answer, DL5, the contact record, DL7, DL6, `-716`. ⛔ No decrypt. */
async function recheck(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, claim: LockedClaim, answerEventVersion: number): Promise<Recheck> {
  const facts = await readAnswerFacts(db, pariwarId, claimCaseId, answerEventVersion);
  const skip = (reason: AnswerNoticeSkipReason, attempting: AnswerNoticeRecheckReason): Recheck => ({
    ok: false,
    fresh: { outcome: 'skipped_superseded', detail: answerNoticeDetail({ kind: 'skipped', reason }) },
    attempting,
  });
  const noTarget = (reason: Exclude<AnswerNoticeNoTargetReason, 'no_sendable_number'>): Recheck => ({
    ok: false,
    fresh: { outcome: 'no_target', detail: answerNoticeDetail({ kind: 'no_target', reason }) },
    attempting: reason,
  });

  if (facts.suspicion) return skip('suspicion_refusal', 'not_an_answer');
  if (facts.kind === null) return { ok: false, fresh: null, attempting: 'not_an_answer' };
  // DL5 — ⛔ a refusal, ⛔ a review: "there is an answer" stays true of them whatever happened to the claim since.
  if (facts.kind === 'approval') {
    if (claim.currentState === 'closed') return skip('claim_closed', 'claim_closed');
    if (facts.overtaken || !(FINALLY_APPROVED_CLAIM_STATES as readonly string[]).includes(claim.currentState)) {
      return skip('approval_withdrawn', 'approval_withdrawn');
    }
  }

  const { contact } = await readClaimContact(db, pariwarId, claimCaseId);
  if (contact === null) return noTarget('no_contact_record');
  // DL7 — live, AND given by the claimant now on file (`2026-10-20-369` decision 1). Read by the record's OWN agreement id, ⛔ by subject.
  const agreement = await readClaimContactAgreementState(db, pariwarId, contact.agreementConsentId);
  if (agreement !== 'live' || contact.agreementClaimantGeneration !== contact.claimantGeneration) return noTarget('agreement_not_live');
  // DL6 — `readCorrectionRecipients`' two successor rules. ⚠ ALWAYS read: rule (a) is exactly the case of a record that names ⛔ successor yet.
  const declaration = await getEffectiveNomineeDeclaration(db, pariwarId, claimCaseId);
  const recordedSuccessor = contact.claimantSuccessionClaimId ?? null;
  if (payeeOfDeclaration(declaration.status) === 'authorised_person' && recordedSuccessor !== declaration.successionClaimId) {
    return noTarget('claimant_not_authorised');
  }
  if (contact.claimantNomineeVersionId === null && recordedSuccessor !== null && recordedSuccessor !== declaration.successionClaimId) {
    return noTarget('claimant_not_authorised');
  }
  // `2026-12-29-716`. ⭐ CLEARED, ⛔ "not on the withheld list": `withheldNomineeRoots` computes "unanswered" only over the people standing on THIS claim,
  // so an entry re-declared by the person found, or any entry on a claim with ⛔ determination, would pass that list untouched.
  const claimantVersion = (contact.claimantNomineeVersionId as string | null) ?? null;
  if (claimantVersion !== null && declaration.foundRootVersionIds.length > 0) {
    const chain = correctionChainOf(claimantVersion, await readVersionChainIndex(db, pariwarId, claim.deceasedMemberId));
    // Q1 A — the person found: never.
    if (chain.some((v) => declaration.foundRootVersionIds.includes(v))) return noTarget('claimant_not_authorised');
    // Q2 B — ⛔ yet said: wait.
    const withheld = withheldNomineeRoots(declaration);
    const cleared = new Set(declaration.standing.map((p) => p.rootVersionId as string).filter((root) => !withheld.has(root)));
    if (!chain.some((v) => cleared.has(v))) return { ok: 'wait' };
  }
  const { recipient, locale } = await readRefusedFilerRecipient(db, pariwarId, claimCaseId);
  return { ok: true, recipient, locale };
}

const INSERT_FINISHED = `INSERT INTO claim_answer_notices (pariwar_id, claim_case_id, answer_event_version, outcome, detail)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (pariwar_id, claim_case_id, answer_event_version) DO NOTHING`;

/**
 * ⭐ DL14 — the ONE finished row of a refusal on suspicion, written by the SWEEP itself before any config check (a held child writes ⛔ nothing, and a
 * reason revised meanwhile would make the old refusal look ordinary). On the caller's scope transaction: the claim lock, the re-check, the row.
 * `not_suspicion` ⇒ the reason was revised before the lock: an ordinary refusal, ⛔ row — the caller goes on as for any other answer.
 */
export async function recordSuspicionSkip(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly claimCaseId: ClaimId; readonly answerEventVersion: number },
): Promise<'recorded' | 'already_recorded' | 'not_suspicion'> {
  const claimCaseId = String(input.claimCaseId).toLowerCase() as ClaimId;
  await lockClaim(client, input.pariwarId, claimCaseId);
  const facts = await readAnswerFacts(bindScopedDb(client), input.pariwarId, claimCaseId, input.answerEventVersion);
  if (!facts.suspicion) return 'not_suspicion';
  const inserted = await client.query(INSERT_FINISHED, [
    input.pariwarId,
    claimCaseId,
    input.answerEventVersion,
    'skipped_superseded',
    answerNoticeDetail({ kind: 'skipped', reason: 'suspicion_refusal' }),
  ]);
  return (inserted.rowCount ?? 0) > 0 ? 'recorded' : 'already_recorded';
}

export type BeginAnswerNoticeResult =
  | {
      readonly kind: 'begun';
      readonly noticeId: string;
      readonly attemptCount: number;
      readonly deceasedMemberId: MemberId;
      readonly recipient: SuspicionNoticeRecipient;
      readonly locale: 'hi' | 'en';
    }
  | { readonly kind: 'already_final' }
  | { readonly kind: 'held_by_other' }
  /** The event is ⛔ an answer — ⛔ row written. */
  | { readonly kind: 'not_due' }
  /** `-716` Q2 B — staff have ⛔ yet said whether the claimant is the person found. ⛔ Nothing is finished; the next run asks again. */
  | { readonly kind: 'waiting' }
  /** A FRESH answer finished with ⛔ text (`detail` as written). */
  | { readonly kind: 'skipped'; readonly detail: string }
  | { readonly kind: 'no_target'; readonly detail: string }
  /** An `attempting` row ended `error` by a failed re-check: a text MAY have gone; the caller alarms. */
  | { readonly kind: 'expired'; readonly detail: string };

/**
 * ⭐ THE CLAIMING TRANSACTION — on the ONE client of the caller's scope transaction: lock the claim row, re-check under it, resolve the recipient and
 * claim (or finish) the row. ⛔ No KMS, ⛔ no decrypt: the caller COMMITS, then decrypts and sends. ⛔ Never catch a DB error inside.
 */
export async function beginAnswerNotice(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly claimCaseId: ClaimId;
    readonly answerEventVersion: number;
    readonly jobId: string;
    readonly now: Date;
  },
): Promise<BeginAnswerNoticeResult> {
  const db = bindScopedDb(client);
  const { pariwarId, answerEventVersion, jobId, now } = input;
  const claimCaseId = String(input.claimCaseId).toLowerCase() as ClaimId;
  const leaseBefore = new Date(now.getTime() - CORRECTION_SEND_LEASE_MS);
  const claim = await lockClaim(client, pariwarId, claimCaseId);

  const existing = (
    await client.query<{ notice_id: string; outcome: string; claimed_at: Date | string | null; claimed_by_job: string | null }>(
      `SELECT notice_id, outcome, claimed_at, claimed_by_job FROM claim_answer_notices
        WHERE pariwar_id = $1 AND claim_case_id = $2 AND answer_event_version = $3`,
      [pariwarId, claimCaseId, answerEventVersion],
    )
  ).rows[0];
  if (existing && existing.outcome !== 'attempting') return { kind: 'already_final' };
  if (existing) {
    const free =
      existing.claimed_by_job === jobId ||
      existing.claimed_by_job === ANSWER_NOTICE_PARKED_BY ||
      (existing.claimed_at !== null && toDate(existing.claimed_at).getTime() < leaseBefore.getTime());
    if (!free) return { kind: 'held_by_other' };
  }

  const check = await recheck(db, pariwarId, claimCaseId, claim, answerEventVersion);
  if (check.ok === 'wait') {
    // A claimed row is parked as a hold parks it, so the give-up leaves it while it waits. `parked_at` is set ONCE: the re-claim credits from it.
    if (existing && existing.claimed_by_job !== ANSWER_NOTICE_PARKED_BY) {
      await client.query(
        `UPDATE claim_answer_notices SET claimed_by_job = $2, parked_at = $3::timestamptz, updated_at = clock_timestamp()
          WHERE notice_id = $1 AND outcome = 'attempting'`,
        [existing.notice_id, ANSWER_NOTICE_PARKED_BY, now],
      );
    }
    return { kind: 'waiting' };
  }
  if (!check.ok) {
    if (existing) {
      const detail = answerNoticeDetail({ kind: 'recheck', reason: check.attempting });
      const expired = await client.query(
        `UPDATE claim_answer_notices
            SET outcome = 'error', first_detail = COALESCE(first_detail, detail), detail = $2,
                claimed_by_job = $3, claimed_at = $4, updated_at = clock_timestamp()
          WHERE notice_id = $1 AND outcome = 'attempting'`,
        [existing.notice_id, detail, jobId, now],
      );
      // The give-up takes ⛔ claim-row lock, so it can finish the row between the SELECT above and this UPDATE.
      return (expired.rowCount ?? 0) === 0 ? { kind: 'already_final' } : { kind: 'expired', detail };
    }
    if (check.fresh === null) return { kind: 'not_due' };
    const { outcome, detail } = check.fresh;
    const inserted = await client.query(INSERT_FINISHED, [pariwarId, claimCaseId, answerEventVersion, outcome, detail]);
    if ((inserted.rowCount ?? 0) === 0) return { kind: 'already_final' };
    return { kind: outcome === 'no_target' ? 'no_target' : 'skipped', detail };
  }

  let claimed: { notice_id: string; attempt_count: number } | undefined;
  if (existing) {
    claimed = (
      await client.query<{ notice_id: string; attempt_count: number }>(
        `UPDATE claim_answer_notices
            SET claimed_at = $2, claimed_by_job = $3, attempt_count = attempt_count + 1,
                -- a PARKED row is credited ONLY the time it sat parked (SET reads the OLD holder / parked_at); never backward.
                aging_since = CASE WHEN claimed_by_job = $4
                                   THEN aging_since + GREATEST($2::timestamptz - parked_at, interval '0')
                                   ELSE aging_since END,
                parked_at = NULL,
                first_detail = COALESCE(first_detail, detail), updated_at = clock_timestamp()
          WHERE notice_id = $1 AND outcome = 'attempting'
            AND (claimed_by_job = $3 OR claimed_by_job = $4 OR claimed_at < $5)
          RETURNING notice_id, attempt_count`,
        [existing.notice_id, now, jobId, ANSWER_NOTICE_PARKED_BY, leaseBefore],
      )
    ).rows[0];
    if (!claimed) {
      const current = (await client.query<{ outcome: string }>(`SELECT outcome FROM claim_answer_notices WHERE notice_id = $1`, [existing.notice_id])).rows[0];
      return current?.outcome === 'attempting' ? { kind: 'held_by_other' } : { kind: 'already_final' };
    }
  } else {
    claimed = (
      await client.query<{ notice_id: string; attempt_count: number }>(
        `INSERT INTO claim_answer_notices (pariwar_id, claim_case_id, answer_event_version, outcome, claimed_at, claimed_by_job)
         VALUES ($1, $2, $3, 'attempting', $4, $5)
         ON CONFLICT (pariwar_id, claim_case_id, answer_event_version) DO NOTHING
         RETURNING notice_id, attempt_count`,
        [pariwarId, claimCaseId, answerEventVersion, now, jobId],
      )
    ).rows[0];
    if (!claimed) return { kind: 'already_final' };
  }
  return {
    kind: 'begun',
    noticeId: claimed.notice_id,
    attemptCount: claimed.attempt_count,
    deceasedMemberId: claim.deceasedMemberId,
    recipient: check.recipient,
    locale: check.locale,
  };
}

// ── The compare-and-set and the transient note ───────────────────────────────────────────────────────────────────

/** `attempting` → final, only by the job holding the row; `false` when the row moved on. ⛔ Never `delivered`. */
export async function finaliseAnswerNotice(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly noticeId: string;
    readonly jobId: string;
    readonly outcome: 'accepted' | 'rejected_invalid_number' | 'rejected_unreachable' | 'no_target' | 'error';
    readonly providerMessageId?: string | null;
    /** ⭐ Built by `answerNoticeDetail` — asserted here, BEFORE the statement. */
    readonly detail?: string | null;
    readonly recipientVersionId?: string | null;
    readonly recipientNumberHash?: string | null;
  },
): Promise<boolean> {
  assertDetail(input.detail ?? null);
  const result = await db.execute<{ notice_id: string }>(sql`
    UPDATE claim_answer_notices
       SET outcome = ${input.outcome},
           provider_message_id = ${input.providerMessageId ?? null},
           detail = ${input.detail ?? null},
           recipient_version_id = ${input.recipientVersionId ?? null}::uuid,
           recipient_number_hash = ${input.recipientNumberHash ?? null},
           updated_at = clock_timestamp()
     WHERE pariwar_id = ${input.pariwarId}
       AND notice_id = ${input.noticeId}::uuid
       AND outcome = 'attempting'
       AND claimed_by_job = ${input.jobId}
    RETURNING notice_id
  `);
  return (result.rows?.length ?? 0) > 0;
}

/** A TRANSIENT failure: the row stays `attempting` (the retry re-claims it at once) with the classified detail; `false` when it moved on. */
export async function noteAnswerNoticeTransient(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly noticeId: string; readonly jobId: string; readonly detail: string },
): Promise<boolean> {
  assertDetail(input.detail);
  const result = await db.execute<{ notice_id: string }>(sql`
    UPDATE claim_answer_notices
       SET detail = ${input.detail}, updated_at = clock_timestamp()
     WHERE pariwar_id = ${input.pariwarId}
       AND notice_id = ${input.noticeId}::uuid
       AND outcome = 'attempting'
       AND claimed_by_job = ${input.jobId}
     RETURNING notice_id
  `);
  return (result.rows?.length ?? 0) > 0;
}
