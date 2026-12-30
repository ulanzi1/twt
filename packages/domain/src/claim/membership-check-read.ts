// The membership check's READS — the joining receipt and the staff preview's plaintext facts (Story 6.39,
// Task 2.2; DL3, DL8, DL10; AC3). Transport-free.
//
// ⛔ No ciphertext is opened here (the no-comparison fence, this story's `it` block): this module reads ids,
// plaintext codes and a receipt's instant. The certificate's date is opened by the API handler; the deceased's name
// and date of birth come from the verifier console's packet, and the latest posting from the ONE existing reader
// (`member-geo`'s `getMemberCurrentDistrict` — the district the route's permission check already resolved) (DL8).
//
// ── The joining receipt (DL3, TR5) ─────────────────────────────────────────────────────────────────────────────
// A member may hold SEVERAL `vyawastha_shulk_receipts` rows: a confirm ALWAYS commits its receipt, even when the
// lock-in gate then fails (the member stays `pending-fee`); a confirm is also accepted from a member already in
// `lock-in` — even after a death — and adds a receipt with ⛔ event; a renewal adds one too. ⛔ Column marks the
// joining receipt. It is the receipt the `pending-fee → lock-in` step was admitted on — the ONE
// `member.vyawastha_shulk_paid` event with `from_state = 'pending-fee'` carries its UTR.
//   · ⛔ NOT the earliest receipt (a gate-failed first attempt is earlier) and ⛔ NOT the latest (`getLatestReceipt`
//     would pick a receipt added after the death);
//   · ⚠ matched by `(pariwar_id, member_id, utr)` — `member_id` is REQUIRED: until `2026-11-21-475` the event carried
//     the REQUEST BODY's UTR, so an event written before it (or a raw one) can name ANOTHER member's receipt under
//     `(pariwar_id, utr)` alone. Since `-475` the joining confirm writes the STORED receipt's UTR, so a re-confirm with
//     a corrected UTR still names this member's receipt; the `member_id` leg stays as the defence;
//   · ⛔ the event's `occurred_at` — that is when lock-in happened, ⛔ when the fee was paid;
//   · ⛔ match ⇒ `null`: the check CANNOT be recorded (fail closed — the claim waits, ⛔ a guess; the staff line says
//     "Please tell the Super Admin." — `-475`). Unreachable through the door since `-475`; kept as the defence.

import { type SQL, and, asc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type {
  ClaimId,
  ClaimMembershipCheckId,
  DeathCertificateReviewId,
  MemberId,
  PariwarId,
  VyawasthaShulkReceiptId,
} from '../ids/index.js';
import {
  type MembershipCheckFeeOutcome,
  type MembershipCheckIdentityOutcome,
  type MembershipCheckIdentityReason,
  type MembershipCheckJoiningWaitOutcome,
  type MembershipCheckLapseOutcome,
  claimMembershipChecks,
} from '../schema/claim_membership_checks.js';
import { LockInEnteredPayloadSchema } from '../member/events.js';
import { eventsLog } from '../schema/events_log.js';
import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';
import {
  DIED_WITHIN_JOINING_WAIT_REASON_CODE,
  FEE_PAID_AFTER_DEATH_REASON_CODE,
  type GENERAL_DENIAL_REASON_CODES,
  LAPSED_BEFORE_DEATH_REASON_CODE,
} from './membership-check-approval.js';

/**
 * The joining receipt, as the comparison needs it. `paidAt` is the SERVER instant of the member's self-attest.
 * ⭐ Story 6.39a (DL4) widens it — ONE reader, ⛔ a second — with the stored `utr` (plaintext Tier-3, SELF-ATTESTED: the
 * bank-date writer compares the finance officer's typed statement reference with it, N3) and `amountInr` (shown on the
 * finance officer's page). ⛔ Neither is ever logged or put in an event.
 */
export interface JoiningFeeReceipt {
  readonly receiptId: VyawasthaShulkReceiptId;
  readonly paidAt: Date;
  readonly utr: string;
  readonly amountInr: number;
}

/**
 * ⭐ DL3 — read the deceased's JOINING receipt: the receipt named by the `pending-fee → lock-in` event.
 * `null` when the member has no such event, the event carries no UTR, or ⛔ receipt of THIS member carries that
 * UTR — the caller refuses `no_fee_receipt` (fail closed).
 *
 * Reads `events_log` directly via Drizzle (the `getLockInClock` pattern, `member/read.ts`) — domain cannot import
 * `@twt/events` (the cycle). RLS-scoped; the explicit `pariwar_id` predicates are defence in depth.
 */
export async function readJoiningFeeReceipt(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<JoiningFeeReceipt | null> {
  // `pending-fee` is entered once (from `pending-kyc`) and left once, so at most ONE such event exists; the
  // ascending order makes the choice deterministic if a raw write ever added a second.
  const [event] = await db
    .select({ payload: eventsLog.payload })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.streamId, memberId),
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventType, 'member.vyawastha_shulk_paid'),
        sql`${eventsLog.payload}->>'from_state' = 'pending-fee'`,
      ),
    )
    .orderBy(asc(eventsLog.eventVersion))
    .limit(1);
  const utr = (event?.payload as { utr?: unknown } | undefined)?.utr;
  if (typeof utr !== 'string' || utr.length === 0) return null;

  const [receipt] = await db
    .select({
      receiptId: vyawasthaShulkReceipts.receiptId,
      paidAt: vyawasthaShulkReceipts.paidAt,
      utr: vyawasthaShulkReceipts.utr,
      amountInr: vyawasthaShulkReceipts.amountInr,
    })
    .from(vyawasthaShulkReceipts)
    .where(
      and(
        eq(vyawasthaShulkReceipts.pariwarId, pariwarId),
        eq(vyawasthaShulkReceipts.memberId, memberId),
        eq(vyawasthaShulkReceipts.utr, utr),
      ),
    )
    .limit(1);
  return receipt
    ? { receiptId: receipt.receiptId, paidAt: receipt.paidAt, utr: receipt.utr, amountInr: receipt.amountInr }
    : null;
}

/** The two events that can take a member OUT of `pending-fee` (Story 3.17 DL2 / I3). */
export const JOINING_EVENT_TYPES = ['member.vyawastha_shulk_paid', 'member.joining_submitted'] as const;

/**
 * ⭐ Story 3.17 (DL8; I2 / I4) — HOW the deceased joined, read from the RECORDED stream (⛔ the switch — this root is barred
 * from reading it, `governance_boundary.yaml`):
 *   · `paid`      — the joining `member.vyawastha_shulk_paid` and its receipt (`readJoiningFeeReceipt`, unchanged): judged
 *                   by the fee date (recorded or bank) — also if the fee is later made optional again (`-525` P1 A);
 *   · `submitted` — `member.joining_submitted`: judged by the IST day of its `occurred_at` (the day of Submit — `-515` Q2 A,
 *                   `-522` F4 A), whatever they pay later — also once the fee is made required again (`-525` P2 A);
 *   · `null`      — the check CANNOT be recorded (fail closed, `no_fee_receipt`): no joining event, a `paid` joining event
 *                   whose receipt cannot be identified, or ⚠ one joining event of EACH type (a raw write — the joining act
 *                   is serialised, I3, so the door cannot produce it).
 * The LOWEST-`event_version` joining event decides (the `readJoiningFeeReceipt` rule, kept — so two `paid` joining events
 * still resolve as today, I1).
 *
 * ⭐ Story 6.39b (DL3) — BOTH arms carry the joining EVENT's `eventId` and `eventVersion`: the wait's length is read from the
 * first `member.lock_in_entered` AFTER that version (`readJoiningWaitLength`) — ONE joining reader, ⛔ a second. The writer's
 * joining-act re-assert still compares by `receiptId` / the Submit event's id only (G3, unchanged).
 */
export type JoiningAct =
  | { readonly kind: 'paid'; readonly receipt: JoiningFeeReceipt; readonly eventId: string; readonly eventVersion: number }
  | { readonly kind: 'submitted'; readonly eventId: string; readonly eventVersion: number; readonly occurredAt: Date };

export async function readJoiningAct(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<JoiningAct | null> {
  // ⭐ Code review 2026-11-28 (R24) — ONE row per joining TYPE: the LOWEST `event_version` of that type (`DISTINCT ON`). At most
  // two rows come back WHATEVER the stream holds, so the fail-closed rule (one of EACH type ⇒ `null`) cannot be hidden by a
  // dirty stream — a fixed row bound over the whole stream (the earlier `.limit(16)`) let 16 events of one type before the
  // other type's first hide the mix. Within one type the lowest version is still the overall lowest: the rule is kept.
  const rows = await db
    .selectDistinctOn([eventsLog.eventType], {
      eventId: eventsLog.eventId,
      eventType: eventsLog.eventType,
      eventVersion: eventsLog.eventVersion,
      occurredAt: eventsLog.occurredAt,
    })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.streamId, memberId),
        eq(eventsLog.pariwarId, pariwarId),
        inArray(eventsLog.eventType, [...JOINING_EVENT_TYPES]),
        sql`${eventsLog.payload}->>'from_state' = 'pending-fee'`,
      ),
    )
    .orderBy(asc(eventsLog.eventType), asc(eventsLog.eventVersion))
    // The bound, stated: one row per joining type, and there are two (a literal — the accessor-invariants gate).
    .limit(2);
  const first = rows[0];
  if (!first) return null;
  if (rows.length > 1) return null; // fail closed — both types are on the stream
  if (first.eventType === 'member.joining_submitted') {
    return { kind: 'submitted', eventId: first.eventId, eventVersion: first.eventVersion, occurredAt: first.occurredAt };
  }
  // `readJoiningFeeReceipt` reads the SAME event (the lowest-version joining `vyawastha_shulk_paid`) for its UTR.
  const receipt = await readJoiningFeeReceipt(db, pariwarId, memberId);
  return receipt ? { kind: 'paid', receipt, eventId: first.eventId, eventVersion: first.eventVersion } : null;
}

/** ⭐ Story 6.39b (DL3) — the member's joining wait, as the check reads it. */
export interface JoiningWaitLength {
  /** The `member.lock_in_entered` event the length was read from — stored on the check (`lock_in_entered_event_id`). */
  readonly lockInEnteredEventId: string;
  /** Its `lock_in_days_at_join` — the length fixed for the member when they joined (`-535` item 5). */
  readonly lengthDays: number;
}

/**
 * ⭐ Story 6.39b (DL3, DL4; N2, N4) — the member's OWN joining-wait length: `lock_in_days_at_join` on the FIRST
 * `member.lock_in_entered` of the member's stream AFTER the joining event (`event_version > joiningEventVersion`). `enterLockIn`
 * (`apps/api`) is its ONE emitter and appends it right after the joining event, in the same transaction, for a payer and a
 * Submit-joiner alike. ⛔ The `members` read-cache column, ⛔ the clause registry at claim time (PQ2 built A), ⛔
 * `getLockInClock` (it takes the LATEST event and carries ⛔ Pariwar predicate).
 *
 * `null` — fail CLOSED (the check cannot be recorded: `joining_wait_unreadable`) — when there is no such event, or its payload
 * does not parse (`LockInEnteredPayloadSchema`, ⛔ a `->>` text cast). Paired by VERSION, ⛔ `version + 1` exactly: a stream
 * with an event between the two still resolves (DL3 (c)). Its `from_state` is `lock-in`, so it cannot be filtered by
 * `pending-fee` as the joining event is (G6). RLS-scoped; the explicit `pariwar_id` predicate is defence in depth.
 */
export async function readJoiningWaitLength(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  joiningEventVersion: number,
): Promise<JoiningWaitLength | null> {
  const [event] = await db
    .select({ eventId: eventsLog.eventId, payload: eventsLog.payload })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.streamId, memberId),
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.eventType, 'member.lock_in_entered'),
        gt(eventsLog.eventVersion, joiningEventVersion),
      ),
    )
    .orderBy(asc(eventsLog.eventVersion))
    .limit(1);
  if (!event) return null;
  const parsed = LockInEnteredPayloadSchema.safeParse(event.payload);
  return parsed.success ? { lockInEnteredEventId: event.eventId, lengthDays: parsed.data.lock_in_days_at_join } : null;
}

/** The claim's LIVE membership check, as the staff preview shows it (⛔ the note). */
export interface LiveMembershipCheckView {
  readonly checkId: ClaimMembershipCheckId;
  readonly deathCertificateReviewId: DeathCertificateReviewId;
  readonly feeOutcome: MembershipCheckFeeOutcome;
  /** ⭐ Story 6.39b — the joining-wait half; `null` on a check recorded before 6.39b. */
  readonly joiningWaitOutcome: MembershipCheckJoiningWaitOutcome | null;
  /** ⭐ Story 6.39c — the lapse half; `null` on a check recorded before 6.39c. */
  readonly lapseOutcome: MembershipCheckLapseOutcome | null;
  readonly identityRequired: boolean;
  readonly identityOutcome: MembershipCheckIdentityOutcome;
  readonly identityReason: MembershipCheckIdentityReason | null;
  readonly hasNote: boolean;
  readonly decidedByDisplay: string;
  readonly decidedAt: Date;
}

/** Read the claim's LIVE membership check for the staff preview (DL10). `null` when nobody has checked yet. */
export async function getLiveMembershipCheck(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<LiveMembershipCheckView | null> {
  const [row] = await db
    .select({
      checkId: claimMembershipChecks.checkId,
      deathCertificateReviewId: claimMembershipChecks.deathCertificateReviewId,
      feeOutcome: claimMembershipChecks.feeOutcome,
      joiningWaitOutcome: claimMembershipChecks.joiningWaitOutcome,
      lapseOutcome: claimMembershipChecks.lapseOutcome,
      identityRequired: claimMembershipChecks.identityRequired,
      identityOutcome: claimMembershipChecks.identityOutcome,
      identityReason: claimMembershipChecks.identityReason,
      hasNote: sql<boolean>`${claimMembershipChecks.noteCiphertext} IS NOT NULL`,
      decidedByDisplay: claimMembershipChecks.decidedByDisplay,
      decidedAt: claimMembershipChecks.decidedAt,
    })
    .from(claimMembershipChecks)
    .where(
      and(
        eq(claimMembershipChecks.pariwarId, pariwarId),
        eq(claimMembershipChecks.claimCaseId, claimCaseId),
        isNull(claimMembershipChecks.supersededAt),
      ),
    );
  return row ? { ...row, hasNote: row.hasNote === true } : null;
}

/** ⭐ Story 6.39b (DL9), 6.39c (DL6) — the deny reasons a family is TOLD about (each in its own words, ⛔ the code). */
export type StandingMembershipRefusalReason =
  | typeof FEE_PAID_AFTER_DEATH_REASON_CODE
  | typeof DIED_WITHIN_JOINING_WAIT_REASON_CODE
  | typeof LAPSED_BEFORE_DEATH_REASON_CODE;

export type StandingMembershipRefusal =
  | { readonly reason: typeof FEE_PAID_AFTER_DEATH_REASON_CODE | typeof DIED_WITHIN_JOINING_WAIT_REASON_CODE }
  | {
      readonly reason: typeof LAPSED_BEFORE_DEATH_REASON_CODE;
      /**
       * ⭐ Story 6.39c (AC9) — did the live membership check put the death within 90 days of the lapse? The family's line says whether a reason outside the
       * member's control can still matter (`2026-12-26-656` W1 B). `false` when the check cannot say.
       */
      readonly lapsedWithin90Days: boolean;
    };

/** ⭐ Story 6.39c (DL7) — which refusal STANDS on a claim, as far as a lapse is concerned: a membership reason, the R9 panel's, or a general one. */
export type StandingRefusal =
  | ({ readonly kind: 'membership' } & StandingMembershipRefusal)
  | { readonly kind: 'r9_panel' }
  | { readonly kind: 'general'; readonly reason: (typeof GENERAL_DENIAL_REASON_CODES)[number] };

/**
 * ⭐ Story 6.16a (Task 5.1) — THE ONE "which transition made this claim `denied`" walk, as a SELECT of one row: extracted from {@link readStandingRefusal} so the appeal
 * page's {@link readRefusalUnderAppeal} (`appeal-read.ts`) reads the SAME refusal, ⛔ a second copy. The latest event into denied from another state. An appeal review
 * (claim.appeal_stageN_reviewed, decision upheld) also lands in denied, but it UPHOLDS the denial it reviewed, so it is skipped and the denial it upheld is the
 * one that stands. ⛔ Never asks whether the claim is refused NOW: the caller filters on its state.
 * `upToVersion` (⭐ Story 6.43) — the walk as it stood at that event: the refusal a review was ABOUT, whatever has been decided since.
 */
export function standingDenialEventSql(pariwarId: PariwarId, claimCaseId: ClaimId, upToVersion?: SQL): SQL {
  return sql`
      SELECT fr_e.event_type, fr_e.payload, fr_e.occurred_at
        FROM events_log fr_e
       WHERE fr_e.pariwar_id = ${pariwarId}::uuid
         AND fr_e.stream_id = ${claimCaseId}::uuid
         AND fr_e.payload->>'to_state' = 'denied'
         AND fr_e.payload->>'from_state' IS DISTINCT FROM 'denied'
         AND fr_e.event_type NOT IN ('claim.appeal_stage1_reviewed', 'claim.appeal_stage2_reviewed', 'claim.appeal_stage3_reviewed')${upToVersion === undefined ? sql`` : sql`
         AND fr_e.event_version <= ${upToVersion}`}
       ORDER BY fr_e.event_version DESC
       LIMIT 1`;
}

/** The states a refusal stands in: refused, or refused and under appeal. */
export const REFUSED_OR_UNDER_APPEAL_STATES = ['denied', 'appeal_stage_1', 'appeal_stage_2', 'appeal_stage_3'] as const;

/**
 * ⭐ THE ONE "which denial stands" walk (`-474` item 4; 6.39b DL9; widened by ⭐ Story 6.39c Task 4.3 — ⛔ a second copy). The refusal is the one that made the
 * claim `denied`:
 *   · the transition that MADE it `denied` is the stream's latest event into `denied` from another state — ⛔ an identity
 *     annotation such as a revise or `claim.denied_no_appeal`, ⛔ an appeal's `upheld` review, which upholds the denial
 *     it reviewed;
 *   · `claim.verifier_denied` ⇒ the P1 verifier's LIVE denied decision; ⭐ 6.39c — or, when there is none, the ESCALATION's (its denial emits the same event,
 *     supersedes the escalated verifier row and writes ⛔ new one: the reason is on the trustee row, phase `escalation_resolution`);
 *   · `claim.state_trustee_denied` ⇒ the final vote's LIVE `frozen_vote` denied decision (the Super Admin's closure refusal writes one too);
 *   · ⭐ 6.39c — `claim.r9_outcome` ⇒ the R9 panel's (its row always says `r9_panel_denied`).
 *   Keying on the denial that produced the CURRENT state is what `-474` item 4's "its LIVE denial" means: an allowed
 *   appeal leaves the old decision row live (the RF1 / F3 precedent), so a LATER denial for another reason ⛔ inherits
 *   its words — and a genuine refusal by the final vote AFTER a reversal is ⛔ blanked (code review 2026-11-21).
 * `null` — the refusal gives another specific reason, or the claim is not refused. Asked of a `denied` claim; with `whileUnderAppeal`, of one in an appeal stage
 * too (the refusal being appealed). ONE statement. RLS-scoped with the explicit `pariwar_id` predicate on every table. ⛔ No ciphertext.
 */
export async function readStandingRefusal(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  opts: { readonly whileUnderAppeal?: boolean } = {},
): Promise<StandingRefusal | null> {
  const states: readonly string[] = opts.whileUnderAppeal === true ? REFUSED_OR_UNDER_APPEAL_STATES : ['denied'];
  const result = await db.execute<{ reason: string | null; lapse_outcome: string | null }>(sql`
    WITH fr_denial AS (${standingDenialEventSql(pariwarId, claimCaseId)}
    )
    SELECT
      CASE (SELECT event_type FROM fr_denial)
        WHEN 'claim.verifier_denied' THEN COALESCE((
          SELECT fr_v.reason_code::text FROM claim_verifier_decisions fr_v
           WHERE fr_v.pariwar_id = fr_c.pariwar_id
             AND fr_v.claim_case_id = fr_c.claim_case_id
             AND fr_v.superseded_at IS NULL
             AND fr_v.outcome = 'denied'
           LIMIT 1), (
          SELECT fr_x.reason_code::text FROM claim_state_trustee_decisions fr_x
           WHERE fr_x.pariwar_id = fr_c.pariwar_id
             AND fr_x.claim_case_id = fr_c.claim_case_id
             AND fr_x.superseded_at IS NULL
             AND fr_x.phase = 'escalation_resolution'
             AND fr_x.outcome = 'denied'
           LIMIT 1))
        WHEN 'claim.state_trustee_denied' THEN (
          SELECT fr_t.reason_code::text FROM claim_state_trustee_decisions fr_t
           WHERE fr_t.pariwar_id = fr_c.pariwar_id
             AND fr_t.claim_case_id = fr_c.claim_case_id
             AND fr_t.superseded_at IS NULL
             AND fr_t.phase = 'frozen_vote'
             AND fr_t.outcome = 'denied'
           LIMIT 1)
        WHEN 'claim.r9_outcome' THEN 'r9_panel_denied'
      END AS reason,
      (SELECT fr_m.lapse_outcome FROM claim_membership_checks fr_m
        WHERE fr_m.pariwar_id = fr_c.pariwar_id
          AND fr_m.claim_case_id = fr_c.claim_case_id
          AND fr_m.superseded_at IS NULL) AS lapse_outcome
      FROM claims fr_c
     WHERE fr_c.pariwar_id = ${pariwarId}::uuid
       AND fr_c.claim_case_id = ${claimCaseId}::uuid
       AND fr_c.current_state IN (${sql.join(states.map((s) => sql`${s}`), sql`, `)})
  `);
  const row = result.rows?.[0];
  switch (row?.reason) {
    case FEE_PAID_AFTER_DEATH_REASON_CODE:
    case DIED_WITHIN_JOINING_WAIT_REASON_CODE:
      return { kind: 'membership', reason: row.reason };
    case LAPSED_BEFORE_DEATH_REASON_CODE:
      return { kind: 'membership', reason: row.reason, lapsedWithin90Days: row.lapse_outcome === 'lapsed_within_90_days' };
    case 'r9_panel_denied':
      return { kind: 'r9_panel' };
    case 'other':
    case 'standing_not_met':
      return { kind: 'general', reason: row.reason };
    default:
      return null;
  }
}

/**
 * ⭐ `2026-11-21-473` Q3 B (built `-474` item 4) and ⭐ Story 6.39b (`2026-11-28-527` Q3 A; DL9) — does the claim's refusal STAND on one of the membership
 * reasons, and which? Feeds the family's appeal card: `fee_paid_after_death` ⇒ the door's general reason (*"the person was
 * not a member of the Trust when they died"*); `died_within_joining_wait` ⇒ the joining-wait line (the Panel's words, ⛔ a
 * number — `2026-12-01-536` Q1 B); ⭐ Story 6.39c — `lapsed_before_death` ⇒ one of the two lapse lines (`2026-12-26-656` W1 B). ⛔ The reason code itself never
 * leaves the server. `null` for every other refusal, the R9 panel's and the general reasons included: the family card keeps its plain line for those.
 * It is {@link readStandingRefusal}, narrowed — ⛔ a second read or walk.
 * ⭐ Story 6.41 (`2026-12-28-698` item 2) — the reason stays while the family's review is going on: `whileUnderAppeal` answers in the appeal stages too.
 */
export async function readStandingMembershipRefusal(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  opts: { readonly whileUnderAppeal?: boolean } = {},
): Promise<StandingMembershipRefusal | null> {
  const standing = await readStandingRefusal(db, pariwarId, claimCaseId, opts);
  if (standing?.kind !== 'membership') return null;
  return standing.reason === LAPSED_BEFORE_DEATH_REASON_CODE
    ? { reason: standing.reason, lapsedWithin90Days: standing.lapsedWithin90Days }
    : { reason: standing.reason };
}
