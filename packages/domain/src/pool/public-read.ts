// The PUBLIC SAHYOG DRIVE pool index read — Story 11b.1 (Task 1; AC1, AC2, AC4).
//
// One bounded page of the unauthenticated Sahyog Drive, resolved in ONE query: the pool's
// public identity, its district, its close/settle instant, its CONFIRMED contribution count,
// its Pool-Reality-#2 outcome, and — for the deceased member the drive is FOR — the KYC name
// CIPHERTEXT AS STORED plus the per-subject consent VERDICT.
//
// ── ⛔ THIS MODULE DECIDES A RENDER, NEVER A BENEFIT ─────────────────────────────────
// Copied verbatim in posture from `member/directory-read.ts`, because the hazard is identical.
// It reads `pools.current_state` and a per-Pariwar publication flag — both of which ALSO feed
// operational paths — but ONLY to decide whether a row appears on a web page. ⛔ No `is_valid`,
// no `is_assignable`, no eligibility, pool-assignment, validity or peer-mesh predicate is
// written, conjoined or consulted here, and a diff in which a drive-listing predicate reaches an
// eligibility path must be rejected in review (the Story 10.10 shape,
// [[project_moderation_model_correct_course]]).
//
// ── TRANSPORT-FREE, AUDIT-FREE, AND ⛔ DECRYPT-FREE BY RULE ──────────────────────────
// ⛔ NO HTTP, ⛔ no audit, ⛔ no decryption, ⛔ no permission check, ⛔ no presentation policy.
// This module returns `name_ciphertext` exactly as `member_kyc_profiles` stores it. The decrypt
// is `apps/api/src/modules/public-pages/`'s work and NOWHERE else: `apps/public` provably holds
// no KMS material (`no-kms-in-public.test.ts` scans the whole app), so if that handler does not
// decrypt, NOTHING does (`2026-08-20-143` cl.1).
//
// ── ⛔ THE CLAIM'S SUBJECT COMES FROM THE CLAIM, ⛔ NEVER FROM A LIFECYCLE STATE ─────
// ⭐ THE POOL→CLAIM LINK *IS* THE SUBJECT FACT: `pools.claim_case_id` → `claims.deceased_member_id`.
// ⛔ NO predicate in this module may try to re-derive that subject from `members.state`, and it does
// ⛔ not need to. `MEMBER_LIFECYCLE_STATES` carries no label for it at all — the condition is an
// OVERLAY, ⛔ never a lifecycle label — so a predicate reading `members.state` is blind to it BY
// CONSTRUCTION and cannot be fixed by widening a tuple. ⚠ The memory note recording that is cited
// by its slug in `member/overlay.ts` and `member/directory-read.ts`, ⛔ deliberately not repeated
// here: the slug itself contains a category-specific token, and the gate below scans this file for
// exactly that. ⭐ The gate being blunt about slugs is a fair price for it being blunt about code.
// ⭐ AND NOTE THE FAILURE MODE HERE IS THE **INVERSE** OF STORY 11a.3'S, which is why the C-5
// correction must ⛔ NOT be pasted in: 11a.3 wrongly PUBLISHED a member it should have omitted, so
// it needed the `account-frozen` overlay conjunct ADDED. This index would wrongly **OMIT** the very
// people it exists to commemorate. ⛔ Do not add that conjunct here.
//
// ⚠ ⛔ AND THIS MODULE IS CATEGORY-AGNOSTIC, deliberately: it joins pool → claim and reads the
// claim's subject, which holds for EVERY `support_category`. ⛔ There is no branch on
// `support_category` here and there must never be one — v2 `_daan` activation is a config change,
// ⛔ not an engine refactor (Story 7.1 AC4). ⭐ The `pool-support-category-invariant` gate enforces
// exactly that, and it scans COMMENTS too on the stated ground that a pool-engine comment thinking
// in category-specific terms is itself the smell. ⛔ Do not reintroduce that framing here.
//
// ── ⭐ ONE SET-BASED QUERY, ⛔ NEVER A PER-ROW FAN-OUT (D7(a)) ───────────────────────
// Two separate doors lead to the same AR-65 N+1 here, and BOTH are shut in this module:
//   1. `listConfirmedContributorsForPool` scans `events_log` and reconciles the event-id chain
//      in JS, PER POOL. Calling it for 25 rows is 25 scans — the N+1 Story 10.11 paid
//      44s → 220s for. ⇒ the count is a LATERAL AGGREGATE below.
//   2. ⭐ `consentExists` is ONE `LIMIT 1` QUERY PER SUBJECT. Calling it per rendered pool is 50
//      round-trips for one page — the IDENTICAL N+1, arriving through a different door. ⇒ the
//      verdict is a correlated EXISTS below, resolved for the whole page in the same query.
//      ⚠⛔ AND SINCE STORY 11b.9 THAT VERDICT IS A **TWO-JOIN** SUBQUERY
//      (`consent_records` → `terms_and_conditions_pinned_clauses` → `clause_versions`), so the
//      temptation to hoist it into JS is STRONGER, not weaker. ⛔ Resist it: the door is the same
//      door. See {@link NAME_PUBLICATION_AUTHORISED}.
// ⚠ ONE injected `now` feeds every time-bounded fragment AND the count accessor, so the page and
// its total can never disagree about the instant they describe.
//
// ⚠ Literal outer-table qualifiers in every correlated subquery
// ([[project_epic6_drizzle_correlated_subquery_bug]]): interpolating an outer `Column` into a
// subquery whose own FROM has a column of that name collapses the correlation into a tautology,
// and every DB-free test stays green while it does.

import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';

import { ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT } from '../claim/public-certificate-date.js';
import { classifyCycleOutcome, type CycleFundingOutcome } from '../close-of-cycle/framing.js';
import type { Db } from '../db.js';
import { type ClauseId, type MemberId, type PariwarId, type PoolId, clauseId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { poolDeliveredTotalInr } from './delivered-total.js';
import { MAX_DERIVED_DRIVE_TARGET_INR, type DriveTargetVisibility } from './drive-target.js';
import { resolveDriveTargetVisibility } from './drive-target-policy.js';
import { poolIndexFromLetterCodeOrNull } from './naming.js';
import { claims } from '../schema/claims.js';
import { memberDesignations } from '../schema/member_designations.js';
import { memberKycProfiles } from '../schema/member_kyc_profiles.js';
import { memberPostings } from '../schema/member_postings.js';
import { memberPoolAssignments } from '../schema/member_pool_assignments.js';
import { claimNomineeBankAccounts } from '../schema/claim_nominee_bank_accounts.js';
import type { FraudInvestigationStep } from '../schema/claim_fraud_investigation_steps.js';
import { pools } from '../schema/pools.js';
import { workplaces } from '../schema/workplaces.js';

/**
 * ⭐ THE LISTING PREDICATE, HALF ONE — which pool states appear publicly.
 *
 * ⚠⛔ **CORRECTED 2026-09-04 (`#decision-2026-09-04-192`) — THIS GLOSS WAS WRONG, AND IT MISLED A
 * REVIEW.** It read: *"`closed` → **Active** (the collection window has shut; **the family is not yet
 * paid**). `settled` → **Archive** (**disbursed**; terminal)."* ⛔ Both halves describe a
 * DISBURSEMENT the trust ⛔ never performs.
 * ⭐⭐ **THE MONEY NEVER TOUCHES THE TRUST.** `upi-intent.ts` builds the payment SERVER-SIDE with the
 * **nominee's own VPA as the payee** — member → nominee, DIRECTLY. The two accounts exist only
 * because one cannot receive contributions from the whole roster under per-account limits
 * ([[project_nominee_bank_disbursement_channel]]). ⇒ there is ⛔ no trust-held pot, ⛔ no payout
 * engine (9.9), and the family is being paid **THROUGHOUT the drive**, ⛔ not at the end of it. By the
 * time the window shuts they already hold essentially all of it.
 * ⇒ the states mean:
 * `closed`  → **Closed**   (the contribution window has shut; contributions are still being verified).
 * `settled` → **Verified** (every contribution reconciled against bank records — ⛔ NOT "paid").
 * ⭐ 2026-12-26 (Story 7.12): `settled` HAS a producer — the settle sweep (`alert/settle.ts`), once a drive is fully checked. Until then
 * this line said it had none.
 * ⇒ it was excluded from the public index until settlement shipped (`-192` cl.2); it is now listed, as Verified.
 *
 * ⚠⛔⛔ **AMENDED 2026-09-07 (Story 11b.14, AC1) — `live` IS NOW LISTED. ⭐ The prior clause is
 * NAMED, ⛔ never deleted ([[feedback_supersede_never_reinterpret]]).** It read:
 *
 * > *"⛔ `spawned` and `live` are ABSENT deliberately: a drive still collecting is not a
 * > transparency record, it is an open solicitation, and publishing it would invite exactly the
 * > 'who has given so far' reading this surface exists to refuse. ⛔ Widening this tuple is a
 * > ruling change, not a tuning knob."*
 *
 * ⭐⭐ **THE LAST SENTENCE WAS RIGHT, AND THE RULING CAME.** `2026-09-04-189` **cl.2** —
 * *"(Q2) — **YES: A COLLECTING DRIVE IS LISTED**"* (Trustee-ratified) — and behind it **FR-76**,
 * *"Sahyog Drive — Active + Archive. **Active page near-real-time during live alert**"*, a standing,
 * un-superseded requirement since the PRD that was cited in ⛔ **ZERO** implementation records until
 * `2026-09-04-187` found it. ⇒ the exclusion rested on an **AC parenthetical and this comment**,
 * ⛔ never on a ruling. ⭐ Recorded at `2026-09-07-204`.
 *
 * ⛔⛔ **`spawned` REMAINS A PURE DENY** — a pool that never opened has no drive to publish, and it
 * has ⛔ no public word at all (see the map below, which is what proves it).
 *
 * ⚠⛔ **AND WIDENING THIS TUPLE IS ⛔ NOT ONE EDIT — IT IS FIVE, ⛔ TWO OF WHICH FAIL SILENTLY**
 * (Story 11b.14, Trap 6): this constant · `PublicSahyogDriveStatus` (`packages/contracts`) ·
 * `PUBLIC_STATUS_BY_POOL_STATE` below (⭐ where the compile break is the gate **working**) ·
 * `apps/public/src/lib/sahyog.server.ts`'s hand-typed literal-set guard (⛔ invisible to the
 * typecheck; miss it and `/sahyog` serves its **OUTAGE** page to everyone) · and
 * `sahyog-render.ts`'s section partition + label ternary (⛔ miss it and every live drive renders
 * under *"Closed drives"*, labelled *"Closed"*).
 */
export const SAHYOG_DRIVE_VISIBLE_POOL_STATES = ['live', 'closed', 'settled'] as const;
export type SahyogDriveVisiblePoolState = (typeof SAHYOG_DRIVE_VISIBLE_POOL_STATES)[number];

/**
 * The PUBLIC vocabulary — **Live · Closed · Verified**.
 *
 * ⚠ **AMENDED 2026-09-07 (Story 11b.14, AC1):** it was *"The two-label PUBLIC vocabulary —
 * **Closed · Verified**"*. ⭐ `live` joins it because `-189` cl.2 lists a collecting drive; ⭐ the
 * word itself is story B's (`-190` cl.5 / `-191` cl.3 / `-193` cl.1), ⛔ not minted here.
 *
 * ⛔⛔ THE PREVIOUS RULE HERE IS SUPERSEDED, AND IT IS NAMED RATHER THAN OVERWRITTEN
 * ([[feedback_supersede_never_reinterpret]]). It read: *"⛔ **THE WIRE TOKEN IS NEVER THE INTERNAL
 * ONE** — `2026-08-21-144` cl.8 records `/members` having leaked the internal `lock-in` value onto a
 * public JSON route, and this surface is built not to repeat it."*
 *
 * ⚠ That rule is **FALSE AS WRITTEN** from Story 11b.12 (**D1(b)**, BigDev 2026-09-04, implementing
 * Trustee-ratified `2026-09-04-190` cl.5 / `-191` cl.3 / `-193` cl.1). The wire is ALIGNED to the
 * ruled public words, so `closed` deliberately appears on **both** sides of the boundary.
 *
 * ⭐⭐ THAT COINCIDENCE IS **RULED**, ⛔ NOT A LEAK. The property cl.8 protects is *"⛔ no **UN-RULED**
 * internal vocabulary crosses"*, ⛔ **not** *"these four particular strings never appear"*. ⇒ every
 * anti-leak assertion over this surface is an **ALLOW-list** (exactly this tuple), ⛔ never a
 * deny-list. ⚠⛔ ⛔ Do ⛔ NOT "fix" the overlap by reverting the wire — read D1(b) first.
 * ⚠ `spawned` remains a **PURE DENY** — see the map below, which is what proves it.
 */
export const SAHYOG_DRIVE_STATUSES = ['live', 'closed', 'verified'] as const;
export type SahyogDriveStatus = (typeof SAHYOG_DRIVE_STATUSES)[number];

/**
 * ⛔⛔ THIS MAP IS **NOT** A NO-OP, AND ⛔ IT MAY NOT BE DELETED — read this before "simplifying" it.
 *
 * ⚠ After Story 11b.12 it is **PART-IDENTITY**: `closed → 'closed'` maps a state to itself, and only
 * `settled → 'verified'` does not. ⚠ Story 11b.14 makes that **TWO** of three (`live → 'live'` too)
 * ⇒ it looks redundant **harder**, and deleting it would silently **re-fuse the internal state to
 * the wire token** and lose the boundary it exists to hold.
 *
 * ⭐ `spawned` is the proof it is load-bearing: an internal pool state with ⛔ **no public token at
 * all**. The map is a TOTAL function on `SahyogDriveVisiblePoolState` precisely so that widening the
 * visible set without minting a public word fails to compile.
 * ⭐⭐ **AND THAT IS EXACTLY WHAT HAPPENED AT 11b.14** — admitting `live` above broke this line until
 * the word was minted. ⛔ That compile break is the gate **WORKING**, ⛔ not an obstacle to route
 * around.
 */
const PUBLIC_STATUS_BY_POOL_STATE: Record<SahyogDriveVisiblePoolState, SahyogDriveStatus> = {
  live: 'live',
  closed: 'closed',
  settled: 'verified',
};

/**
 * ⭐ The map's ⛔ ONLY reader outside this module — exported so the totality property can be
 * asserted from a test without exporting the map itself (which would invite a call site that
 * indexes it with an unchecked string).
 */
export function publicStatusForPoolState(state: SahyogDriveVisiblePoolState): SahyogDriveStatus {
  return PUBLIC_STATUS_BY_POOL_STATE[state];
}

/** The event types whose `occurred_at` IS the drive's close/settle instant. */
const POOL_CLOSED_EVENT_TYPE = 'pool.closed' as const;
const POOL_SETTLED_EVENT_TYPE = 'pool.settled' as const;

/**
 * Canonical financial truth ([[project_contribution_event_name_contract]]).
 * ⚠ The reversal is `reconciliation.*`, deliberately OFF the 8.10 `contribution.*` fence —
 * ⛔ do not try to select both by prefix, and ⛔ do not filter reversals out by one.
 */
const CONFIRMED_EVENT_TYPE = 'contribution.confirmed' as const;
const CONFIRMATION_REVERSED_EVENT_TYPE = 'reconciliation.confirmation-reversed' as const;
const CONFIRMED_PAYLOAD_POOL_KEY = 'poolId' as const;
const REVERSED_CONFIRMED_EVENT_ID_KEY = 'reversedConfirmedEventId' as const;

/**
 * ⛔⛔ RETIRED AS AN AUTHORITY, ⛔ PRESERVED AS A RECORD — Story 11b.9 (AC9), `2026-08-28-160` cl.5.
 *
 * This is the consent type Story 11b.1 shipped as the per-subject publication gate (AC12 / D4(b)).
 * `2026-08-28-160` **de-authorised** it: the basis for publishing a deceased member's name is the
 * member's OWN accepted versioned T&C, ⛔ never a tick-box the family ticked at claim time. The live
 * predicate is {@link NAME_PUBLICATION_AUTHORISED}; this constant is ⛔ NOT consulted by it.
 *
 * ⛔⛔ AND IT IS ⛔ NOT DEAD CODE — ⛔ DO NOT DELETE IT. `-160` cl.5 preserves the `consent_type`
 * value, migration `0112`, and every existing `consent_records` row **explicitly**. Since 11b.9 the
 * type is **write-never** (Story 11b.9 Task 4 removed the claim-screen box that wrote it) and
 * **read-never** (this module stopped reading it), which is exactly what makes it LOOK deletable.
 * ⛔ Deleting it requires a SEPARATE trustee decision finding it has no remaining purpose — the rows
 * stay actionable (both revoke routes and the GET presence view survive, story D7(a)).
 *
 * ⚠ Kept exported because tests assert the value still exists — the guard against a future
 * "cleanup" ([[feedback_supersede_never_reinterpret]]).
 */
export const SAHYOG_DRIVE_CONSENT_TYPE = 'sahyog_drive_publication' as const;

/**
 * ⭐ THE LIVE BASIS — the member's own T&C acceptance (Story 3.6a's write path, `tc_acceptance`).
 *
 * `apps/api/src/modules/terms/member-terms.handlers.ts:153` writes this row with the SERVER-resolved
 * `tcVersionId` in `consent_artifact_ref`, and `member/lock-in-gate.ts` already makes it a signup
 * lock-in requirement — so this is existing, load-bearing substrate, ⛔ not a new one.
 */
export const TC_ACCEPTANCE_CONSENT_TYPE = 'tc_acceptance' as const;

/**
 * ⭐⭐ THE POSTHUMOUS PUBLICATION CLAUSE — the single place this literal may appear.
 *
 * ⚠ Worded WITHOUT the category noun on purpose: the `pool-support-category-invariant` gate scans
 * this module's COMMENTS too, on the stated ground that a pool-engine comment thinking in
 * category-specific terms is itself the smell. ⛔ This module is category-agnostic (Story 7.1 AC4).
 *
 * The stable `clause_id` of the Niyamavali clause carrying T&C clause 14 *"Public Disclosure of
 * Member Information"*, which the accepted T&C version must PIN for a deceased member's name to
 * render (Story 11b.9 AC1/AC2(d); D6(a), `.decision-log.md#decision-2026-08-28-161`).
 *
 * ⛔⛔ A `clause_id`, ⛔ NEVER A `clause_version_id` — and the distinction is load-bearing (T3).
 * `clause_versions.clause_id` is the STABLE slug that survives amendment; `clause_version_id` is the
 * per-amendment uuid. The disclosure clause is rulebook content and WILL be amended, so pinning the
 * predicate to a single `clause_version_id` would make the FIRST amendment silently un-publish every
 * name in the system, with ⛔ no error and ⛔ no failing test. Resolving through `clause_id` means
 * ANY version of the clause satisfies the basis.
 *
 * ⚠⛔ PROVISIONAL VALUE (story D3). Counsel's FINAL clause text — the v0.2 draft is still in the
 * Annex round — decides this literal. ⭐ That is why it is a single exported constant and why ⛔ no
 * inline string may appear in the predicate, the API layer, or ⛔ any test: counsel's answer is a
 * ONE-LINE change here and ⛔ zero changes anywhere else.
 *
 * ⭐⛔ UNTIL A MATCHING `clause_versions` ROW EXISTS AND IS PINNED, THIS PREDICATE IS FALSE FOR EVERY
 * MEMBER AND ⛔ NO NAME RENDERS. That is **AC8's designed inert state** — fail-closed, correct, and
 * ⛔ NOT A BUG. ⛔ Do ⛔ not seed a placeholder `clause_versions` row to make the surface look alive:
 * a stand-in makes names render on an authority that does ⛔ not exist, which is the exact defect
 * this story corrects (D3).
 *
 * ⚠ Built with the `clauseId()` smart constructor, ⛔ never a bare string — a typo then fails at
 * MODULE LOAD (`InvalidClauseIdError`) rather than silently at render time as an everyone-unnamed
 * page. Precedent: `member/lock-in.ts`, `member/moderation/dwell.ts`, `medical/ima-list.ts`.
 */
export const SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID: ClauseId = clauseId(
  'niy.public-disclosure.member-information',
);

/** Page size served when the caller asks for nothing, and the hard ceiling. */
export const SAHYOG_DRIVE_PAGE_SIZE_DEFAULT = 25;
export const SAHYOG_DRIVE_PAGE_SIZE_CAP = 50;

/**
 * ⭐⭐ EXPORTED AT STORY 11b.3 — SHARED WITH `sahyog-vivran-read.ts`, ⛔ NEVER RE-SPELLED THERE.
 *
 * The four correlated fragments below (this one, {@link DRIVE_CLOSED_AT}, {@link DECEASED_DISTRICT}
 * and {@link ASSIGNED_MEMBER_COUNT}) were module-private while this file was their only consumer.
 * The per-claim Sahyog Vivran read needs the SAME four, and copying them would fork the definition
 * of *"how many contributions were confirmed"* into two places that drift silently — the exact
 * failure the *"change one, check the other"* pairings in this file exist to prevent.
 *
 * ⚠⛔ THEY CARRY LITERAL OUTER-TABLE QUALIFIERS (`"pools"."pariwar_id"`, `"claims"."deceased_member_id"`),
 * so ANY consumer MUST select from `pools` INNER JOINed to `claims` under those exact aliases. That is
 * deliberate ([[project_epic6_drizzle_correlated_subquery_bug]]): interpolating an outer `Column` into
 * a subquery whose own FROM has a column of that name collapses the correlation into a TAUTOLOGY, and
 * every DB-free test stays green while it does.
 *
 * ⛔ Exporting them is ⛔ NOT an invitation to widen them. A consumer needing different semantics needs
 * its OWN fragment with its own name, ⛔ never a parameter bolted onto one of these.
 */
/**
 * ⭐ THE CONFIRMED COUNT, WITH ITS REVERSALS COMPENSATED — set-based, per row, in ONE pass.
 *
 * Counts live `contribution.confirmed` events for the pool that have NOT been walked back by a
 * `reconciliation.confirmation-reversed` naming them. ⛔ Yellow / attested / pending / projected
 * can never satisfy this, structurally: the type is hard-filtered, with no parameter that could
 * admit one (Story 9.5). ⛔ And it is a COUNT of confirmations, ⛔ never a SUM of amounts.
 *
 * ⚠ This is the set-based form of `contribution/read.ts`'s JS event-id reconciliation, and it
 * must stay observationally equivalent to it ([[project_contribution_fact_projection_substrate]]).
 * ⭐ "Change one, check the other" — `listConfirmedContributorsForPool` is the other.
 */
export const CONFIRMED_CONTRIBUTION_COUNT = (now: Date) => sql<string>`(
    SELECT count(*)
      FROM events_log c
     WHERE c.pariwar_id = "pools"."pariwar_id"
       AND c.event_type = ${CONFIRMED_EVENT_TYPE}
       AND c.payload ->> ${CONFIRMED_PAYLOAD_POOL_KEY} = "pools"."pool_id"::text
       AND c.occurred_at <= ${now}
       AND NOT EXISTS (
         SELECT 1
           FROM events_log r
          WHERE r.pariwar_id = c.pariwar_id
            AND r.event_type = ${CONFIRMATION_REVERSED_EVENT_TYPE}
            AND r.payload ->> ${REVERSED_CONFIRMED_EVENT_ID_KEY} = c.event_id::text
            AND r.occurred_at <= ${now}
       )
  )`;

/**
 * ⭐⭐ THE PUBLICATION BASIS, BATCHED — the member's OWN accepted T&C, ⛔ not the family's tick-box.
 *
 * Story 11b.9 / `2026-08-28-160` cl.3-5. True iff the DECEASED member holds a VALID `tc_acceptance`
 * consent whose accepted T&C version PINS the posthumous publication clause
 * ({@link SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID}). ⛔ `sahyog_drive_publication` is ⛔ NOT consulted —
 * it was de-authorised, ⛔ not ANDed and ⛔ not ORed (story D2, ruled in substance by `-160` cl.5).
 *
 * ⛔⛔ AND THE FAMILY'S DECLINE PATH IS GONE ON PURPOSE (`-160` cl.6). 11b.1 shipped this gate as
 * "declinable and revocable"; that is REVERSED by ruling, because the family is not asked to speak
 * for the member — the member already answered. ⛔ A later reader must ⛔ not restore it as a
 * "missing feature".
 *
 * ── ⛔ TWO CONJUNCTS THAT LOOK MISSING AND ARE DELIBERATELY ABSENT ───────────────────
 * 1. ⛔ NO "the accepted version is still EFFECTIVE" conjunct. The gate is the version the member
 *    ACCEPTED, ⛔ not whether that version is still the Pariwar's current one: a later
 *    effective-window change is ⛔ not a withdrawal of the member's own authority. ⚠ Adding
 *    `AND the version is effective` is the Story 10.10 `is_valid: false` shape exactly — a one-line
 *    conjunct carrying constitutional meaning that every CI gate stays green through.
 *    ⭐ CONSEQUENCE, STATED SO NOBODY DISCOVERS IT LATER: publishing a NEW T&C version that DROPS
 *    the clause does ⛔ NOT un-publish anyone who accepted an earlier version carrying it.
 *    ⛔ "Amend the T&C" is ⛔ NOT an un-publish lever; withdrawal runs through revocation of the
 *    member's own `tc_acceptance` row, and ⛔ nothing else.
 * 2. ⛔ NO physical-document conjunct. The 90-day physical copy is track-and-chase with ⛔ no
 *    punitive effect (`-160` cl.8): the DIGITAL acceptance is operative, and a missing physical
 *    copy must ⛔ not stop publication.
 *
 * ── ⭐ THE ONE CAST, IN THE ONE SAFE DIRECTION — it closes TWO traps at once ─────────
 * `consent_records.consent_artifact_ref` is `text`, NULLABLE, with ⛔ NO FK and ⛔ no check ("the
 * ref is polymorphic across artifact tables; resolution is the consumer's concern" —
 * `schema/consent_records.ts`), while `terms_and_conditions_pinned_clauses.tc_version_id` is
 * `uuid`. ⇒ the comparison NEEDS a cast (uncast raises `operator does not exist: uuid = text`,
 * 42883) — ⛔ this is the MIRROR IMAGE of the subject comparison below, where both sides are
 * already `uuid` and a cast is what BREAKS it.
 * ⭐⭐ CAST THE `uuid` COLUMN TO `text`, ⛔ NEVER THE `text` COLUMN TO `uuid`. `uuid → text` is
 * TOTAL; `text → uuid` is PARTIAL and would raise `22P02 invalid input syntax for type uuid` on any
 * row whose ref is `''` or any non-UUID string — taking down the whole public page. In this
 * direction a malformed, empty or NULL ref simply FAILS TO MATCH and excludes that member, ⛔ it
 * does not raise.
 *
 * ── ⚠ TENANCY: THREE TABLES, THREE `pariwar_id`s, ALL SCOPED EXPLICITLY ─────────────
 * `terms_and_conditions_pinned_clauses`' own header warns that its FK "targets the global PK and
 * would happily link a DIFFERENT Pariwar's clause version" — the same-Pariwar guard is a DOMAIN
 * pre-check, ⛔ not the FK. ⇒ every leg is scoped to `"pools"."pariwar_id"` directly. ⛔ Do not rely
 * on RLS alone inside a correlated subquery on a public, UNAUTHENTICATED route.
 *
 * ⚠ A MISSING acceptance, a REVOKED one, and one against a version that does ⛔ not pin the clause
 * are the SAME verdict — fail-closed in every direction (AC7). ⛔ None of them omits the ROW — see
 * {@link SahyogDriveEntry.namePublicationAuthorised}.
 *
 * ⚠ ⛔ NO `::text` CAST ON THE SUBJECT COMPARISON. `consent_records.subject_id` is a `uuid`
 * COLUMN — Story 2.7 kept the subject polymorphic in MEANING, ⛔ not in TYPE — so casting either
 * side raises `operator does not exist: uuid = text` (42883). Both sides are already uuid.
 *
 * ⭐⭐ "CHANGE ONE, CHECK THE OTHER" — THIS PREDICATE NOW HAS **TWO** PAIRINGS, ⛔ NOT ONE:
 *   1. `consent/read.ts` (`consentExists`) — the VALIDITY WINDOW. This expression is the set-based
 *      form of that same window (`granted_at <= at AND (revoked_at IS NULL OR at < revoked_at)`)
 *      and must stay observationally equivalent to it. ⛔ The D7(a) N+1 must not return through
 *      this door: `consentExists` is one `LIMIT 1` query PER SUBJECT.
 *   2. ⭐⛔ `apps/api/src/modules/terms/member-terms.handlers.ts` — the T&C acceptance WRITER, which
 *      stores `consentArtifactRef: tcVersionId`. ⛔ IF THAT WRITER EVER STORES ANYTHING ELSE IN
 *      `consent_artifact_ref`, THIS PREDICATE RETURNS FALSE FOR EVERY MEMBER — silently, with ⛔ no
 *      error anywhere and ⛔ no failing test. That coupling is invisible from either file alone,
 *      which is exactly why it is written down in both.
 *
 * ⭐⭐ **EXPORTED AT STORY 11b.3b (Task 2) — ⛔ ONE PREDICATE, TWO SURFACES, ⛔ NEVER TWO COPIES.**
 * The per-claim Sahyog Vivran page (`sahyog-vivran-read.ts`) names the deceased member under the
 * SAME authority (`2026-09-02-173`), so it imports this expression rather than re-typing it.
 * ⚠⛔ **A SECOND COPY WOULD BE THE DEFECT, ⛔ not a convenience:** this is a FAIL-CLOSED
 * authorisation gate with four independently subtle legs (the one-directional `uuid → text` cast,
 * the three explicit `pariwar_id` scopes, the validity window, and the clause-id match). A fork
 * would drift silently — ⛔ no error, ⛔ no failing test, and the failure mode is a name rendering on
 * an authority that does ⛔ not exist, which is the exact defect `2026-09-02-173`'s build exists to
 * prevent. ⇒ ⭐ change it HERE and both surfaces change together.
 * ⚠ **IT CORRELATES TO `"pools"` AND `"claims"` BY BARE TABLE NAME** ⇒ ⛔ every consumer must select
 * `.from(pools).innerJoin(claims, …)` UNALIASED, as both do today. ⛔ Aliasing either table in a
 * consumer silently breaks the correlation; ⛔ do ⛔ not "tidy" this into aliases at one call site.
 */
export const NAME_PUBLICATION_AUTHORISED = (now: Date) => sql<boolean>`EXISTS (
    SELECT 1
      FROM consent_records cr
      JOIN terms_and_conditions_pinned_clauses tcpc
        ON tcpc.pariwar_id = "pools"."pariwar_id"
       AND tcpc.tc_version_id::text = cr.consent_artifact_ref
      JOIN clause_versions cv
        ON cv.clause_version_id = tcpc.clause_version_id
       AND cv.pariwar_id = "pools"."pariwar_id"
     WHERE cr.pariwar_id = "pools"."pariwar_id"
       AND cr.subject_id = "claims"."deceased_member_id"
       AND cr.consent_type = ${TC_ACCEPTANCE_CONSENT_TYPE}
       AND cr.granted_at <= ${now}
       AND (cr.revoked_at IS NULL OR ${now} < cr.revoked_at)
       AND cv.clause_id = ${SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID}
  )`;

/**
 * ⭐⭐ THE `timestamptz`-FROM-A-RAW-`sql` COERCION — ⛔ AND IT IS ⛔ NOT DEFENSIVE TYPING.
 *
 * ⚠⛔ **A LIVE 500 ON A SHIPPED PUBLIC ROUTE, FOUND AT STORY 11b.3 AND FIXED HERE.**
 * {@link DRIVE_CLOSED_AT} is a RAW `sql` fragment, ⛔ not a mapped Drizzle column, so its declared
 * `sql<Date | null>` is a CLAIM the runtime does not honour: the value arrives as an ISO **STRING**.
 * ⇒ every consumer calling `.toISOString()` on it threw `TypeError: … is not a function`, and
 * `apps/api`'s `sahyogDrive` handler does exactly that — so **`GET /sahyog` returned HTTP 500 for any
 * Pariwar with a real `pool.closed` / `pool.settled` event**, which is every closed drive in
 * production.
 *
 * ⭐⛔ WHY NO TEST CAUGHT IT, RECORDED SO THE SHAPE IS NOT REPEATED: the route's own live-DB spec
 * seeds pools but ⛔ **never seeds a close/settle EVENT**, so `driveClosedAt` was `null` on every
 * fixture row and the `.toISOString()` branch was ⛔ never executed. ⚠ The suite was green over a
 * branch it could not reach — the vacuous-leg defect, in a spec rather than a gate.
 *
 * ⭐ FIXED AT THE **SOURCE**, ⛔ not at each call site: the fragment is shared by
 * `listPublicSahyogDrivePools` and `sahyog-vivran-read.ts`, so a per-consumer patch would leave the
 * declared type lying and the next consumer would inherit the same break.
 *
 * ⛔ `new Date(<already a Date>)` is safe and total, so this is correct under EITHER driver
 * behaviour — ⛔ do not "simplify" it to a cast. An unparseable value yields `null` rather than an
 * `Invalid Date` that would serialize as `null` anyway but read as a Date to every type check.
 */
export function coerceDriveInstant(value: unknown): Date | null {
  if (value === null || value === undefined) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * ⭐ THE `count(*)`-AS-STRING COERCION — same family as {@link coerceDriveInstant}: a raw `sql<string>`
 * fragment's declared type is a claim the runtime does not enforce.
 *
 * ⚠ `Number("5")` is safe, but `Number(<garbage>)` is silently `NaN`, and `NaN` surviving into
 * {@link classifyCycleOutcome}'s arithmetic or onto the public wire is worse than a loud failure —
 * ⛔ never let it pass through un-checked. A non-finite or negative result coerces to `0`, the same
 * "nobody confirmed / nobody assigned" answer an empty count already means.
 */
export function coerceCount(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * The instant the drive CLOSED — the **EARLIEST** close/settle event on the pool's own stream.
 *
 * ⭐ Every surface renders this as *"Closed on"*, and {@link DECEASED_DISTRICT}, {@link DECEASED_WORKPLACE_NAME} and
 * {@link DECEASED_DESIGNATION} freeze against it. A pool emits `pool.closed` and, days later, `pool.settled` when it is marked
 * Verified: the date a drive closed must ⛔ move because it was checked, and neither must the district shown with it.
 *
 * ⚠ **CHANGED BY STORY 7.12 (DL7, author-commit `2026-12-26-652`)** — until then it took the LATEST such event, and this file told the
 * reader ⛔ to re-point it, because already-published rows would change. ⛔ No such row exists: no pool had ever closed or settled in
 * production (7.12 built the first producers of both events), so the change moves nothing that anyone has seen.
 *
 * ⭐ **THE DATE IS DAY 15 ITSELF** (`-652`, second dated line): `pool.closed` carries `close_at`, and that is what is read. The hourly job
 * that records the close can run after midnight, and a payment dated the next day does ⛔ count. An event with no `close_at` answers with
 * its recording time.
 *
 * The settle event stays in the list for a pool whose stream carries only that one (a data anomaly), so such a drive still has a date.
 */
export const DRIVE_CLOSED_AT = (now: Date) => sql<Date | null>`(
    SELECT COALESCE((e.payload ->> 'close_at')::timestamptz, e.occurred_at)
      FROM events_log e
     WHERE e.stream_id = "pools"."pool_id"
       AND e.event_type IN (${POOL_CLOSED_EVENT_TYPE}, ${POOL_SETTLED_EVENT_TYPE})
       AND e.occurred_at <= ${now}
     ORDER BY e.occurred_at ASC, e.event_version ASC
     LIMIT 1
  )`;

/**
 * The instant the nominee-bank MASKING WINDOW is measured from — the **EARLIEST** close/settle event.
 *
 * ⭐ **SINCE STORY 7.12 (`2026-12-26-652`) {@link DRIVE_CLOSED_AT} TAKES THE EARLIEST EVENT TOO**, so the two answer alike today. This
 * one keeps its OWN name: what "closed on" shows and what a masking window is measured from are different questions, and either may
 * move alone. ⛔ Do not fold them into one.
 *
 * ⭐⭐ **WHY IT WAS WRITTEN AS A SECOND FRAGMENT** (Story 11b.3a, second-pass review 2026-09-03; BigDev ruled option (a) the same day —
 * the history below is as it stood THEN).
 *
 * `DRIVE_CLOSED_AT` took the **LATEST** close/settle event. A pool emits `pool.closed` at T0 and, later,
 * `pool.settled` at T0+45 — so that fragment's answer **MOVES FORWARD** when settlement lands. Read by
 * the masking predicate on an `after_days: N` schedule, `now >= closedAt + N` then flips back to
 * **`false`**, and a drive that had been masked since T0+N **re-publishes the complete account number,
 * account holder name, IFSC and VPA for another N days**. cl.10(c)'s window silently becomes
 * `(settle − close) + N`, and the ladder's documented monotonicity (*"`true` from then on"*) does not hold.
 *
 * ⛔ **The fix was ⛔ NOT to re-point `DRIVE_CLOSED_AT` at the earliest event** (7.12 did so later, once it was known that no row had been
 * published). That fragment is SHARED by
 * `listPublicSahyogDrivePools` and the per-claim Sahyog Vivran read, and {@link DECEASED_DISTRICT} freezes
 * the posting district against it — changing it would move `/sahyog`'s rendered `closedAt` and the district
 * freeze instant for every already-published Archive row. ⇒ this file's own standing rule applies, and is
 * FOLLOWED rather than bent: *"a consumer needing different semantics needs its OWN fragment with its own
 * name, ⛔ never a parameter bolted onto one of these."*
 *
 * ⚠ **Latent when written, ⛔ not theoretical:** there was then no producer of `pool.settled` anywhere. ⭐ 2026-12-26: there is one —
 * Story 7.12's settle sweep (`alert/settle.ts`).
 *
 * ⚠ Carries the same literal outer-table qualifier as its siblings, so any consumer MUST select from
 * `pools` under that exact alias ([[project_epic6_drizzle_correlated_subquery_bug]]).
 *
 * ⭐⛔⛔ **STATUS AS OF STORY 11b.11 — THIS FRAGMENT HAS ⛔ NO CONSUMER.** `2026-09-04-190` cl.1
 * (Trustee-ratified) withdrew the nominee banking coordinates from the public surface, so
 * `sahyog-vivran-read.ts` — its ⛔ only caller — stopped selecting it and stopped resolving the
 * masking schedule at all. ⛔ It is RETAINED, ⛔ not deleted, under `-190` **cl.4** (*"we may use it
 * in future"*), together with `isNomineeBankMasked`, `resolveEffectiveNomineeBankMasking`, the
 * `pariwar_nominee_bank_masking_schedule` table, its permission key and every one of its tests.
 * ⚠⛔ **⛔ DO ⛔ NOT DESCRIBE ANY OF IT AS A LIVE SAFEGUARD** — here, in a doc-block, or on any
 * Trustee-facing material — until something consumes it again. Everything above this paragraph
 * describes a defect this fragment PREVENTS **when a consumer exists**; today it prevents nothing,
 * ⭐ because there is nothing to prevent.
 * ⭐ Whoever re-points it at a surface inherits the three REACTIVATION PRECONDITIONS recorded on
 * `resolveEffectiveNomineeBankMasking` — ⛔ they are DORMANT, ⛔ not resolved.
 */
export const DRIVE_MASKING_FROM = (now: Date) => sql<Date | null>`(
    SELECT e.occurred_at
      FROM events_log e
     WHERE e.stream_id = "pools"."pool_id"
       AND e.event_type IN (${POOL_CLOSED_EVENT_TYPE}, ${POOL_SETTLED_EVENT_TYPE})
       AND e.occurred_at <= ${now}
     ORDER BY e.occurred_at ASC, e.event_version ASC
     LIMIT 1
  )`;

/**
 * The deceased member's posting district, RAW — ⛔ never lifted through the geo tree.
 *
 * ⭐ FROZEN AS OF THE DRIVE'S CLOSE/SETTLE INSTANT, ⛔ never `now` — this surface calls the
 * Archive section "a permanent record" (Review finding, 2026-08-26), so a posting correction
 * made AFTER a pool closed must never retroactively change what an already-published row shows.
 * `COALESCE(..., now)` only covers the already-flagged data anomaly of a closed/settled pool
 * whose stream carries no close/settle event yet ({@link DRIVE_CLOSED_AT}) — it is not a second
 * intended code path.
 */
export const DECEASED_DISTRICT = (now: Date) => sql<string | null>`(
    SELECT p.district
      FROM ${memberPostings} p
     WHERE p.member_id = "claims"."deceased_member_id"
       AND p.pariwar_id = "claims"."pariwar_id"
       AND p.created_at <= COALESCE(${DRIVE_CLOSED_AT(now)}, ${now})
     ORDER BY p.created_at DESC, p.posting_id DESC
     LIMIT 1
  )`;

/**
 * ⭐ THE DECEASED MEMBER'S SCHOOL / OFFICE NAME — Story 11b.6 (AC2 (iv)), Trustee-ratified `2026-12-24-625` Q3
 * (*"school/office/institution"*), public on In Memoriam ONLY (`-625` supersedes `-330` SW2 there and nowhere else).
 *
 * ⭐ THE SAME POSTING {@link DECEASED_DISTRICT} READS — the latest posting as at `COALESCE(DRIVE_CLOSED_AT(now), now)`,
 * `created_at DESC, posting_id DESC` — so the district and the workplace on one roll line can ⛔ never come from two
 * different postings. ⭐ "CHANGE ONE, CHECK THE OTHER": the two fragments share that choice by construction, ⛔ by a
 * parameter on the shared fragment (this file's standing rule: a consumer needing different semantics gets its OWN
 * fragment). ⚠ The workplace is LEFT-joined to the CHOSEN posting, ⛔ inner-joined before the pick: an inner join would
 * skip a newer posting with ⛔ no workplace and show an OLDER posting's school.
 * ⛔ No workplace on that posting (an *"isn't listed"* request, a retirement posting, ⛔ none given) ⇒ NULL ⇒ the line
 * shows ⛔ no workplace. A `delisted` workplace is still the member's own posting fact and is shown.
 */
export const DECEASED_WORKPLACE_NAME = (now: Date) => sql<string | null>`(
    SELECT w.name
      FROM ${memberPostings} p
      LEFT JOIN ${workplaces} w
        ON w.workplace_id = p.workplace_id
       AND w.pariwar_id = p.pariwar_id
     WHERE p.member_id = "claims"."deceased_member_id"
       AND p.pariwar_id = "claims"."pariwar_id"
       AND p.created_at <= COALESCE(${DRIVE_CLOSED_AT(now)}, ${now})
     ORDER BY p.created_at DESC, p.posting_id DESC
     LIMIT 1
  )`;

/**
 * ⭐ THE DECEASED MEMBER'S DESIGNATION — Story 3.20 (AC7; DL7 A), the one selection `2026-12-24-627` item 14 owed to row `3-20`;
 * Trustee-ratified `2026-12-24-625` Q3 (*"… + designation"*), collected at registration per `2026-12-24-626` F1. Public on In
 * Memoriam ONLY (the directory, `/sahyog` and the Sahyog Vivran page keep excluding it).
 *
 * ⭐ THE DISTRICT'S INSTANT — the newest designation RECORDED at or before `COALESCE(DRIVE_CLOSED_AT(now), now)`, the instant
 * {@link DECEASED_DISTRICT} / {@link DECEASED_WORKPLACE_NAME} freeze against ("CHANGE ONE, CHECK THE OTHER"): a designation
 * recorded after a drive closed never rewrites an already-published line. Correlated to the bare `"claims"` (⛔ aliased —
 * 11b.6 Trap 1). Its own fragment (this file's standing rule) — a designation is ⛔ a posting fact.
 * An erased value (NULL — 3.12 RTBF, DL5 A) or ⛔ row ⇒ NULL ⇒ the line shows ⛔ designation (`-625`'s designation half is true
 * ONLY for members who have a stored value).
 */
export const DECEASED_DESIGNATION = (now: Date) => sql<string | null>`(
    SELECT d.designation
      FROM ${memberDesignations} d
     WHERE d.member_id = "claims"."deceased_member_id"
       AND d.pariwar_id = "claims"."pariwar_id"
       AND d.created_at <= COALESCE(${DRIVE_CLOSED_AT(now)}, ${now})
     ORDER BY d.created_at DESC, d.designation_id DESC
     LIMIT 1
  )`;

/**
 * The two investigation steps that mean the Trust found the MEMBER ALIVE — `found_innocent` and `found_guilty`. Both
 * require an `alive_confirmation` (migration 0197's coherence CHECK), so EITHER one says the member lived when that claim
 * was made. ⛔ `flagged` is ⛔ not a finding.
 * ⚠ Keyed on the STEP values, ⛔ never the finding-kind literals: the N1 fence (the erasure fence in `apps/api`'s
 * unit suite) pins those to named files.
 */
export const ALIVE_FINDING_STEPS = ['found_innocent', 'found_guilty'] as const satisfies readonly FraudInvestigationStep[];

const ALIVE_FINDING_STEPS_SQL = sql.join(
  ALIVE_FINDING_STEPS.map((s) => sql`${s}`),
  sql`, `,
);

/**
 * ⭐⭐ ⛔ NO FINDING ON THE DRIVE'S OWN CLAIM — Trustee-ratified `2026-12-24-625` **Q4 A** (`/sahyog`) and
 * `2026-12-24-626` **F2 A** (the per-claim Sahyog Vivran page and its photo route). Story 11b.6 (AC15, AC16).
 *
 * As put to the Panel: *"Remove the drive from the public page when a District Admin records a finding (innocent or
 * guilty) on its claim."* ⇒ the drive's OWN claim only (⛔ not In Memoriam's any-claim rule, {@link NO_LATER_ALIVE_FINDING})
 * and ⛔ no time bound. ⭐ ONE definition for all three surfaces — exported, ⛔ never re-typed (`-416` §2's discipline for
 * the publication basis, applied to this conjunct).
 *
 * ⛔ It moves ⛔ no pool and touches ⛔ no claim, contribution or payment: it decides only what the PUBLIC pages list.
 * ⚠ It correlates to the BARE `"pools"` (its `pariwar_id`, `claim_case_id`) — every consumer selects `pools` UNALIASED.
 */
export const NO_FINDING_ON_DRIVE_CLAIM = sql<boolean>`NOT EXISTS (
    SELECT 1
      FROM claim_fraud_investigation_steps dfs
     WHERE dfs.pariwar_id = "pools"."pariwar_id"
       AND dfs.claim_case_id = "pools"."claim_case_id"
       AND dfs.step IN (${ALIVE_FINDING_STEPS_SQL})
  )`;

/**
 * ⭐⭐ IN MEMORIAM'S EXCLUSION — ⛔ never anyone the Trust found ALIVE after the drive's claim was made.
 * Trustee-ratified `2026-12-24-625` **Q1 A** (*"never anyone the Trust finds alive after that claim was made"*); the build
 * is IM2 (a), BigDev's (`2026-12-24-627` item 2). Story 11b.6 (AC1 (iii)).
 *
 * ⛔ No `found_innocent` / `found_guilty` step for this MEMBER in this Pariwar RECORDED (`acted_at`) at or after the drive's
 * claim was filed (`"claims"."created_at"`) — on ANY claim of the member, the pooled one included.
 * ⭐ The test is on the FINDING's time, ⛔ never the other claim's filing time: a finding recorded after this claim was
 * filed means the member was alive after it, whichever claim it sits on. ⭐ A finding recorded BEFORE it does ⛔ not
 * exclude — a member who genuinely died after an earlier false report is remembered.
 * ⚠ FAILS CLOSED: a finding recorded late (the alive check happened earlier) leaves a dead member OFF the roll — an
 * omission, ⛔ never a living person on a memorial.
 * ⛔ Not `member/overlay.ts`'s member-keyed sticky freeze (it would drop that genuinely dead member for ever).
 * ⚠ The steps table carries `deceased_member_id` itself, so ⛔ no second `claims` is joined (a nested unaliased `claims`
 * would shadow the outer one — [[project_epic6_drizzle_correlated_subquery_bug]]).
 */
export const NO_LATER_ALIVE_FINDING = sql<boolean>`NOT EXISTS (
    SELECT 1
      FROM claim_fraud_investigation_steps laf
     WHERE laf.pariwar_id = "claims"."pariwar_id"
       AND laf.deceased_member_id = "claims"."deceased_member_id"
       AND laf.step IN (${ALIVE_FINDING_STEPS_SQL})
       AND laf.acted_at >= "claims"."created_at"
  )`;

/**
 * ⭐⭐ THE NOMINEE'S NAME, AS CIPHERTEXT — Story 11b.14 (AC7), Trustee-ratified 2026-09-05;
 * recorded at `2026-09-07-205`.
 *
 * ⛔⛔ **THIS MODULE DOES ⛔ NOT DECRYPT, AND ⛔ MUST NEVER GAIN THE CAPABILITY.** The KEK is shared
 * across EVERY Tier-1 field class, so granting it for ONE field grants it for ALL
 * (`2026-08-20-143` cl.1, D6(a)). The value stays ciphertext until `apps/api` resolves it, exactly
 * as `deceasedNameCiphertext` does on this same row.
 *
 * ⭐⭐ **ONE ACCOUNT, ⛔ NOT TWO — AND THE REASON IS A RULING, ⛔ not an optimisation.** The two
 * accounts are **EQUAL PAYMENT DESTINATIONS for the SAME nominee** — an RBI per-account-cap
 * workaround, ⛔ not one row per declared nominee ([[project_nominee_bank_disbursement_channel]];
 * 6.8 **D1**). ⇒ there is ⛔ ONE name to publish, and decrypting the second would be a Tier-1
 * decrypt **with no authorising purpose**, which this handler's own basis-before-decrypt rule
 * forbids. ⭐ `ORDER BY account_rank` makes the choice **deterministic**, so *"page N is the same
 * page N on every request"* survives.
 * ⚠ ⭐ **THIS CORRECTS AC7(b)'s VOLUME FRAMING A SECOND TIME, ⛔ measured, ⛔ not assumed:** the step
 * is **50 → up to 100** (one name + one nominee per row), ⛔ not the *"up to 150"* an earlier
 * estimate carried on the assumption that both accounts would be decrypted.
 *
 * ⚠⛔ **AND ⛔ NO `member_nominees` JOIN.** 6.8 **D1** removed that linkage on purpose. ⛔ Do ⛔ not
 * "fix" the unverified value here — `2026-09-07-205` cl.4 forbids it by name and routes it to
 * **Story 6.18**.
 *
 * ⚠ It is a CORRELATED SUBQUERY over quoted outer identifiers, ⛔ never a Drizzle `Column` object
 * inside a same-named subquery — that shape collapses correlation into a tautology
 * ([[project_epic6_drizzle_correlated_subquery_bug]]). ⭐ Same construction as
 * {@link DECEASED_DISTRICT} above.
 */
export const NOMINEE_ACCOUNT_HOLDER_NAME_CIPHERTEXT = sql<string | null>`(
    SELECT n.account_holder_name_ciphertext
      FROM ${claimNomineeBankAccounts} n
     WHERE n.claim_case_id = "pools"."claim_case_id"
       AND n.pariwar_id = "pools"."pariwar_id"
     ORDER BY n.account_rank ASC
     LIMIT 1
  )`;

/** How many members were assigned to contribute to this pool — the EXPECTED side of the outcome. */
export const ASSIGNED_MEMBER_COUNT = sql<string>`(
    SELECT count(*)
      FROM ${memberPoolAssignments} a
     WHERE a.pool_id = "pools"."pool_id"
       AND a.pariwar_id = "pools"."pariwar_id"
  )`;

/**
 * ⭐⭐ THE PUBLIC METER'S FILL — **`confirmedCount ÷ assignedCount`**, a whole percent, Story 11b.14
 * (AC2). Trustee-ratified 2026-09-07: *"Progress bar should show the % of contributor already
 * contributed in that pool."* ⇒ recorded at `2026-09-07-204`.
 *
 * ⚠⛔ **IT MEASURES PEOPLE, ⛔ NOT RUPEES, AND THAT SUPERSEDES A RATIFIED CLAUSE.**
 * `2026-09-04-191` **cl.4** read *"THE PROGRESS BAR FILLS AGAINST A **RUPEE** TARGET"*; the Panel
 * took contributors three days on. ⭐ Named, ⛔ not re-read ([[feedback_supersede_never_reinterpret]]).
 *
 * ⭐⭐ **AND IT IS THE SAME NUMBER AS THE SHIPPED MEMBER CARD'S** (`@twt/ui` `pool-progress`,
 * `presenter.ts` — `min(100, round(confirmedCount / rosterSize × 100))`), because
 * **`rosterSize == assignedCount`** by construction: `member_pool_assignments`' PK is
 * `(pool_id, member_id)` and its rows are written from the SAME `memberAssignments` value
 * `serializePoolSnapshot` receives, ⛔ never a naive re-run of `assignMembersToPools`. ⇒ the public
 * bar and the member card share a DENOMINATOR and cannot drift on the underlying ratio. ⛔ Do ⛔ not
 * add a reconciling guard, and ⛔ do ⛔ not re-derive either side.
 *
 * ⚠⛔ **THEY CAN STILL DIFFER BY ONE POINT, AND THAT IS BY RULING** (Review finding, 2026-09-08).
 * The prior text here read *"⇒ the public bar and the member card ⛔ CANNOT disagree for the same
 * pool"* — kept as the intent, ⛔ its overclaim of exact equality corrected. The card `round`s; this
 * bar `Math.floor`s (the *"⛔ never overstate"* posture below), so `(2, 3)` is `67` on the card and
 * `66` here. That is the accepted cost of the floor, ⛔ not a defect to reconcile.
 *
 * ⚠⛔ **IT CLAMPS; IT DOES ⛔ NOT THROW — ⭐ deliberately UNLIKE the member card.** There,
 * `confirmedCount > rosterSize` is an IMPOSSIBLE state over a roster the card owns, and throwing is
 * right. Here the two counts are two subqueries over the same frozen assignment set, and a public,
 * edge-cached page must ⛔ never 500 on a race. ⇒ `Math.min(100, …)`.
 *
 * ⚠ A **ZERO-ASSIGNEE** pool is **0%**, ⛔ not an error and ⛔ not a divide-by-zero.
 */
export function driveConfirmedPercentage(
  confirmedContributionCount: number,
  assignedCount: number,
): number {
  if (assignedCount <= 0) return 0;
  // ⚠⛔⛔ **`Math.floor`, ⛔ NOT `Math.round` — ⭐ THE BAR MUST ⛔ NEVER OVERSTATE.** `Math.round`
  // reached **100** from 99.5%: 199 of 200 confirmed painted a **visually complete** bar and put
  // `100` on the wire for a drive still collecting, beside the ruled *"and counting"* sentence
  // (Review finding, 2026-09-07). ⭐ It is the same posture `formatCurrencyShort` is ruled to take
  // for the money figure — *"the figure must ⛔ never overstate what has been contributed"* — and
  // ⛔ the two must ⛔ not disagree on one row.
  // ⭐ 100 therefore means **COMPLETE**, ⛔ nothing else: it is reachable ⛔ only when every assigned
  // contribution is confirmed. ⚠ `Math.min` still clamps the two-subquery race the block above
  // describes; ⛔ it is ⛔ not the thing that produces 100 on a full drive.
  //
  // ⚠⛔⛔ **SCALE FIRST, DIVIDE SECOND** (Review finding, 2026-09-08). The prior text of this line
  // was `Math.floor((confirmedContributionCount / assignedCount) * 100)`, which divides in IEEE-754
  // BEFORE scaling: `29 / 100` is `0.28999…`, `× 100` is `28.999…`, and `Math.floor` eats the point
  // ⇒ a drive at 29% painted **28%**. ⭐ Same fix `formatCurrencyShort` took two files over; the
  // ordering was ⛔ never applied here. Integer-first is exact for every reachable count pair.
  return Math.min(100, Math.floor((confirmedContributionCount * 100) / assignedCount));
}

/**
 * ⭐⭐ **लक्ष्य — THE DRIVE'S OWN EXPECTED CONTRIBUTION, `assignedCount × fixedAmount`.**
 * Trustee-ratified 2026-09-07: *"Use the derived total."* ⇒ recorded at `2026-09-07-204`.
 *
 * ⚠⛔ **IT IS DERIVED, AND THERE IS ⛔ NO SETTER.** `2026-09-04-189` **cl.2(d)** (*"Superadmin-
 * settable, PER-PARIWAR … the SAME target for every drive"*) is superseded **as to the VALUE**, and
 * `2026-09-04-190` **cl.7(a)** (*"the PARIWAR ADMIN sets the target, from day 1"*) is superseded
 * outright. ⇒ ⛔ **do ⛔ NOT call `resolveEffectiveDriveTargetInr`, and ⛔ do ⛔ not read
 * `pariwar_drive_target_schedule`** — both are RETAINED but have ⛔ no consumer, and calling either
 * would re-introduce the setter the supersession removed.
 *
 * ⭐ **WHAT SURVIVES IS THE VISIBILITY RULE.** cl.7(b) and cl.7(c) **STAND**: the figure is hidden
 * by default and ⛔ only a `super_admin` may reveal it, separately for member and for public. ⇒ this
 * function is gated on {@link resolveDriveTargetVisibility}, whose absent-row default is
 * **FAIL-CLOSED** ⇒ ⛔ **nothing at launch, for any Pariwar**.
 *
 * ⚠⛔ **AND IT ANSWERS `deferred-work.md`'s *"a reveal configured for a Pariwar that has ⛔ no target
 * at all"*, routed to Story 11b.14 Task 3 BY NAME.** Under the derived rule the schedule table is
 * ⛔ never consulted, so *"revealed with no target"* resolves to **the derived total** — ⛔ never a
 * blank, ⛔ never `₹0`. ⭐ The ⛔ ONLY residual absence is a **ZERO-ASSIGNEE** pool, and the answer
 * there is **SILENCE** — the same posture this module already applies to `fundingOutcome`, and for
 * the same reason: no expectation was ever set, so the surface says nothing rather than something
 * false. ⛔ Do ⛔ not invent a placeholder.
 */
export function resolveDriveTargetForPublic(
  assignedCount: number,
  fixedAmount: number,
  visibility: Pick<DriveTargetVisibility, 'revealToPublic'>,
): number | null {
  if (!visibility.revealToPublic) return null;
  if (assignedCount <= 0) return null;
  // ⚠⛔ **AND A NON-POSITIVE `fixed_amount` IS SILENCE TOO — ⛔ NOT `0`.** `pools.fixed_amount`
  // carries ⛔ no positivity CHECK (migration 0115 says so in terms), so a `0` there produced a
  // `driveTargetInr` of `0`, which the handler then spread onto the entry (`0 !== null`) — and the
  // contract is `z.number().int().positive().optional()` ⇒ **the response failed validation and
  // 500'd the route** (Review finding, 2026-09-07). ⭐ The guard is the SAME silence AC2 already
  // rules for a zero-assignee pool; ⛔ it is ⛔ not a new posture.
  if (fixedAmount <= 0) return null;
  const derived = assignedCount * fixedAmount;
  // ⚠⛔ **ABOVE THE DATA-SANITY CEILING IS SILENCE TOO** (Review finding, 2026-09-08). A product
  // past it is a data anomaly (an implausible assignee count × fixed amount), ⛔ not a real target
  // ⇒ the same silence a zero-assignee pool gets, ⛔ never an over-ceiling figure on a public page.
  //
  // ⚠⛔⛔ **AND THE CEILING IS `MAX_DERIVED_DRIVE_TARGET_INR`, ⛔ NOT `MAX_DRIVE_TARGET_INR`** —
  // corrected in the THIRD review pass (BigDev, 2026-09-08), which found the first version clamping
  // at the **admin setter's** ₹10-crore bound. ⛔ That bound is for a figure a human TYPED; this one
  // is a PRODUCT of two independently legitimate values, and ordinary configurations cross ₹10 crore
  // (6,485 assignees × ₹20,000 = ₹12.97 crore). ⇒ a legitimately large Pariwar's लक्ष्य rendered
  // NOTHING once a `super_admin` switched the reveal ON, **byte-identical to the fail-closed
  // default**. ⭐ See the constant's own doc-block — the two bound different quantities and ⛔ must
  // ⛔ not be aligned.
  if (derived > MAX_DERIVED_DRIVE_TARGET_INR) return null;
  return derived;
}

/**
 * ⭐⭐ **लक्ष्य ON THE MEMBER AXIS — the SAME derived figure, gated on `revealToMembers`.**
 * Story 11b.15 (AC8b), `#decision-2026-09-09-211`.
 *
 * ⛔⛔ **WHY THIS EXISTS AS ITS OWN FUNCTION RATHER THAN A PARAMETER ON THE ONE ABOVE.**
 * `-211` **cl.4** rules it in terms: {@link resolveDriveTargetForPublic} *"is named for its axis and
 * takes `{ revealToPublic }`"* ⇒ add a member analogue **beside it**, ⛔ never a parameter bolted
 * onto the public one. That is `public-read.ts:283-284`'s standing rule applied to a resolver
 * instead of a SQL fragment: *"a consumer needing different semantics needs its OWN fragment with
 * its own name."*
 * ⭐ **AND IT LIVES IN THIS FILE ON PURPOSE.** The two axes are ⛔ not interchangeable and the ⛔ only
 * way a reader can see that is to find them adjacent. ⚠ A member-axis resolver in a member module
 * would leave `resolveDriveTargetForPublic` looking like *the* target resolver, which is the
 * misreading cl.4 exists to prevent. ⛔ This adds ⛔ NO public behaviour — ⛔ nothing on any public
 * surface calls it (Story 11b.15 AC8).
 *
 * ⚠⛔⛔ **THE GATE IS `reveal_to_members`, ⛔ NOT `reveal_to_public` — ⭐ A CHOICE, ⛔ NOT A
 * TRANSCRIPTION** (`-211` **cl.2**). The 2026-09-07 routing note's **§13.3** said story E must show
 * the figure *"on that same condition"*, and read literally *"that same condition"* is the **public**
 * switch. `-211` cl.2 reads the **MEMBER** axis instead, on three recorded grounds:
 *   · ⭐ `2026-09-04-190` **cl.7(c)** already reserves the reveal to a Superadmin *"separately for
 *     member and for public"* ⇒ a member-only reveal is an **already-ruled-legitimate** state,
 *     ⛔ not a new disclosure class.
 *   · ⭐ `-189` **cl.3** (*member ≥ public*) holds in **BOTH** directions anyway, because the DB
 *     enforces the one-way order: `NOT (reveal_to_public AND NOT reveal_to_members)` is a CHECK
 *     constraint (`schema/pariwar_drive_target_visibility.ts:96`; mirrored at `drive-target.ts:135`
 *     and in the admin form at `RevealSwitchesForm.tsx:105`). ⇒ public-on **implies** member-on, so
 *     reading the member axis can ⛔ never show a member LESS than the public, and may show more.
 *   · ⚠⛔ reading `reveal_to_public` here would leave the member switch **INERT** — shipping a
 *     Superadmin control that changes ⛔ nothing on any screen, the precise defect the routing note
 *     was written to surface.
 * ⛔ **Do ⛔ not "align" this with the public resolver by reversing it.**
 *
 * ⭐ Every OTHER rule is deliberately identical to the public arm, and each is load-bearing there
 * for a reason that holds here too — a zero-assignee pool, a non-positive `fixed_amount` and a
 * product past {@link MAX_DERIVED_DRIVE_TARGET_INR} all resolve to **SILENCE**, ⛔ never `0` and
 * ⛔ never an over-ceiling figure. ⚠ ⛔ The ceiling is `MAX_DERIVED_DRIVE_TARGET_INR`, ⛔ NOT
 * `MAX_DRIVE_TARGET_INR`: the latter bounds a figure a human TYPED, this one a PRODUCT of two
 * legitimate values, and ordinary configurations cross ₹10 crore.
 *
 * ⚠⛔ **`null` IS THE STATE AT LAUNCH, FOR EVERY PARIWAR, AND IT IS CORRECT — ⛔ NOT A GAP.** No
 * `pariwar_drive_target_visibility` row exists for any Pariwar and the absent-row default is
 * FAIL-CLOSED (`-190` cl.7(b)) ⇒ ⛔ no expected figure renders to any member on the day this ships.
 */
export function resolveDriveTargetForMembers(
  assignedCount: number,
  fixedAmount: number,
  visibility: Pick<DriveTargetVisibility, 'revealToMembers'>,
): number | null {
  if (!visibility.revealToMembers) return null;
  if (assignedCount <= 0) return null;
  if (fixedAmount <= 0) return null;
  const derived = assignedCount * fixedAmount;
  if (derived > MAX_DERIVED_DRIVE_TARGET_INR) return null;
  return derived;
}

/** One Sahyog Drive row, as the substrate holds it. ⛔ The name is CIPHERTEXT, not a name. */
export interface SahyogDriveEntry {
  /** The pool's canonical id. ⚠ INTERNAL — ⛔ never serialized onto the public wire (AC8). */
  poolId: PoolId;
  /** The 0-based index within the cycle; `poolLetterCode()` is a pure function of it. */
  poolIndex: number;
  /** `P-YYYY-MM-###` (Story 7.2). Public, and one of the three searchable dimensions. */
  poolCanonicalIdentifier: string;
  /**
   * ⭐ THE DRIVE'S OPAQUE PUBLIC ADDRESS TOKEN — Story 11b.10 (AC3). PUBLIC and serialized, unlike
   * `poolId` above: it is what `/sahyog-vivran/[driveToken]` is addressed by, so the index's
   * per-row link cannot be built without it.
   * ⛔ It is ⛔ NOT a search dimension — ⛔ do not add a filter on it. Filtering by an address you
   * already hold answers nothing, and a token filter would turn this index into an ORACLE for
   * testing guessed addresses at collection rates, which is the inverse of AC1.
   */
  publicToken: string;
  /**
   * `closed` (contributions finished, being checked against bank records) | `verified` (every
   * contribution checked). The PUBLIC token — ⚠ which since Story 11b.12 **deliberately coincides**
   * with the internal `pools.current_state` word for `closed`. ⭐ That is RULED (D1(b)), ⛔ not a
   * leak. ⚠⛔ The previous text here read *"`active` (window closed) | `archive` (disbursed)"* —
   * ⛔ both tokens are retired and *"disbursed"* was false (`2026-09-04-192`).
   */
  status: SahyogDriveStatus;
  /** The close/settle instant. `null` when the pool's stream carries no such event yet. */
  driveClosedAt: Date | null;
  /** The deceased member's latest posting district, RAW. `null` = no posting row. */
  district: string | null;
  /**
   * Confirmed contributions, reversals compensated. ⛔ A count, ⛔ never a sum, ⛔ never a score.
   *
   * ⚠⛔⛔ **AMENDED 2026-09-07 (Story 11b.14, `D2`) — ⭐ the sentence above is NARROWED, ⛔ never
   * deleted** ([[feedback_supersede_never_reinterpret]]). `2026-09-04-190` **cl.6** puts a rupee
   * figure on the public index (`-189` cl.5: the boundary is *"newly crossed"*), so this row now
   * carries {@link SahyogDriveEntry.amountRaisedInr} — **which IS a sum**.
   * ⭐ *"never a sum"* was an **AUTHOR'S EXTENSION** of 11b.1 **AC5**, which prohibits leaderboards,
   * rankings, gamification and popularity metrics and ⛔ does ⛔ **not** name a sum.
   * ⭐ **AC5's ordering half stays ENFORCED:** ⛔ nothing orders by either figure, ⛔ no
   * *"most-supported"* view, ⛔ no ranking, ⛔ no comparison **between** drives.
   * ⚠ ⛔ This comment's wording differs from the contract's — ⭐ deliberately, and it always has:
   * it carries ⛔ no *"of amounts"* and ⛔ no ordering tail. ⛔ Do ⛔ not "unify" the two by editing
   * one to match a quotation of the other.
   */
  confirmedContributionCount: number;
  /**
   * ⭐⭐ THE PUBLIC METER'S FILL, 0-100 — Story 11b.14 (AC2), `2026-09-07-204` cl.1.
   * See {@link driveConfirmedPercentage} for the arithmetic, the `rosterSize == assignedCount`
   * identity and why it CLAMPS rather than throws.
   *
   * ⚠⛔ **THE WIRE CARRIES THE PERCENTAGE, ⛔ NEVER `assignedCount`** — minimum disclosure.
   * ⚠ ⭐ **AND THE CONSEQUENCE IS RECORDED RATHER THAN GLOSSED:** the confirmed COUNT is on the same
   * row, so a reader can divide and recover the assignee count. ⭐ That is **inherent to the ruling**
   * — a participation percentage cannot be shown without it — and it is what CLOSED the arithmetic
   * channel that used to recover the *target* (`D3`): the division now returns the roster size,
   * ⛔ not a rupee figure. ⛔ Do ⛔ not "fix" it by quantising the fill; that was considered and is moot.
   *
   * ⚠⛔⛔ **`null` UNLESS THE DRIVE IS `live` — Trustee-ratified `2026-09-08-207` cl.1 (DR + KB),
   * routing note §3, RULING (A).** The recoverable-roster-size property above is accepted **for
   * `live` rows** (where the `82%` is printed); ⛔ it is deliberately made unavailable for `closed`
   * and `verified` rows, so an **archived** drive's roster size can ⛔ no longer be recovered from
   * the JSON route **BY DIVISION**. ⭐ The renderer already blanked this off-Live; the wire now
   * matches.
   *
   * ⚠⛔⛔ **AND THE CHANNEL IS ⛔ NOT FULLY CLOSED — ⭐ RECORDED OPENLY, ⛔ never glossed**
   * ([[feedback_record_unattested_no_backfill]]). Third review pass, 2026-09-08; **accepted as a
   * known channel by BigDev**, ⛔ not escalated and ⛔ not patched. `fundingOutcome` still crosses on
   * every archived row, and `classifyCycleOutcome` is `deliveredTotal >= expectedTotal` ⟺
   * `confirmedCount >= assignedCount`. Since `confirmedCount <= assignedCount` in non-racing data,
   * **`fundingOutcome: 'fully_funded'` on an archived row means `assignedCount ===
   * confirmedContributionCount` EXACTLY** — and that count is on the same row. ⇒ the roster size of
   * every fully-funded archived drive remains recoverable **without dividing**.
   * ⭐ **WHY IT STANDS:** roster size is a headcount naming ⛔ no individual — the same argument the
   * Panel weighed in ruling (A) — and gating `fundingOutcome` off-Live would strip the archived
   * funding outcome from the public page, which ⛔ no ruling authorises. ⚠ It was ⛔ never put to the
   * Panel; ⭐ if cl.1's channel-closure is ever revisited, **this is the other half.**
   */
  confirmedPercentage: number | null;
  /**
   * ⭐⭐ **लक्ष्य — THE DRIVE'S EXPECTED CONTRIBUTION, REVEALED OR `null`** — Story 11b.14 (AC2, `D4`),
   * `2026-09-07-204` cl.2-4. See {@link resolveDriveTargetForPublic}.
   *
   * ⭐⭐ **`resolveDriveTargetVisibility` FINALLY HAS A PRODUCTION CONSUMER, AND IT IS THIS LINE.**
   * `2026-09-04-196` **cl.8** names this story the target's *"first consumer, **server-side**"*, and
   * the Panel closed it on 2026-09-07: *"expected figure shows only when Trust switches on. And it
   * should be turned off."* ⇒ ⭐ **`-190` cl.7(b) and cl.7(c) are ⛔ NOT superseded — they STAND**,
   * and the reveal is what gates this value.
   *
   * ⚠⛔⛔ **`null` IS THE STATE AT LAUNCH, FOR EVERY PARIWAR, AND THAT IS CORRECT — ⛔ NOT A GAP.**
   * No visibility row exists for any Pariwar, and the absent-row default is FAIL-CLOSED ⇒ ⛔ no
   * expected figure renders anywhere until a `super_admin` acts. ⛔ Do ⛔ not "fix" it.
   *
   * ⚠⛔ **AND ONE RATIFIED CONCERN IS DEFERRED TO THE ACT THAT WOULD TRIGGER IT, ⛔ NOT WITHDRAWN.**
   * `2026-09-04-189` **cl.2(c)**'s own consequence block records that *"a bar with ⛔ no visible
   * target is ⛔ not a comparison to a target"* — which is how **Pool-Reality #2** (Story 7.8,
   * 11b.1 AC5) was resolved on this surface. ⇒ ⛔ **naming लक्ष्य beside the bar makes it a
   * comparison again.** ⭐ With the switch OFF it does ⛔ not arise; ⚠ **whoever first turns a
   * Pariwar on meets this paragraph before they do.** ⭐ Likewise `-189` cl.3 (*member ≥ public*):
   * story **E** owes members the figure ⛔ only on that same condition.
   */
  driveTargetInr: number | null;
  /**
   * Pool-Reality #2, as an OPAQUE ENUM. ⭐ The target is QUARANTINED by construction: the totals
   * are compared inside this module and ⛔ only this enum leaves it, so no expected-total,
   * percentage, shortfall or comparison figure can reach any render model (AC4).
   *
   * ⭐⛔ `null` MEANS NO EXPECTATION WAS EVER SET — the pool closed with ZERO assigned
   * contributors, so there is ⛔ nothing to compare a delivery against (Review finding,
   * 2026-08-27). ⚠ `classifyCycleOutcome` compares `deliveredTotal >= expectedTotal`, which at
   * `0 >= 0` is VACUOUSLY TRUE ⇒ it returned `fully_funded` for a drive that collected nothing.
   * The surface then published *"The cycle closed with the support it needed."* beside *"0
   * confirmed"*, edge-cached, on the one page whose premise is that its statements can be checked.
   * ⇒ the zero-expectation case is resolved BEFORE the call and the row SAYS NOTHING.
   */
  fundingOutcome: CycleFundingOutcome | null;
  /**
   * ⭐⭐ **THE RULED PUBLIC MONEY FIGURE — what has reached the family so far, in whole rupees.**
   * `2026-09-04-190` **cl.6** (Trustee-ratified), with `-189` **cl.5** recording that this
   * *"puts a RUPEE FIGURE on a public page for the first time … the boundary is newly crossed and is
   * recorded as such."* Story 11b.14 (AC3).
   *
   * ⭐ It is `confirmedContributionCount × pools.fixed_amount` — **9.12 Decision 3's canonical
   * identity**, and the SAME binding `classifyCycleOutcome` receives as `deliveredTotal`. ⛔ It is
   * ⛔ not a second multiplication ([[project_amount_raised_canonical_producer]]).
   *
   * ⚠⛔ **AND THE COUNT BESIDE IT IS THE CONFIRMED CONTRIBUTOR COUNT, ⛔ NEVER THE ROSTER** — the two
   * figures are internally consistent by that identity, so a reader who divides gets `fixed_amount`
   * and ⛔ nothing else.
   *
   * ⛔ **AC5 IS UNTOUCHED:** ⛔ nothing orders by it, ⛔ no *"most-supported"* view at any tier, ⛔ no
   * ranking, ⛔ no comparison **between** drives. ⭐ The *"never a sum of amounts"* sentence this
   * crosses was an **AUTHOR'S EXTENSION** of 11b.1 AC5 (which prohibits leaderboards, rankings,
   * gamification and popularity metrics, and ⛔ does ⛔ **not** name a sum) — it is **amended and
   * NAMED** at every site, ⛔ never deleted.
   */
  amountRaisedInr: number;
  /**
   * ⭐⭐ THE NOMINEE'S NAME, **CIPHERTEXT** — Story 11b.14 (AC7), `2026-09-07-205` cl.1.
   * `null` when the claim's bank details were ⛔ never collected (6.8 **AC3**'s absence signal).
   *
   * ⛔ ⛔ **THE NAME IS CIPHERTEXT, ⛔ NOT A NAME** — see {@link NOMINEE_ACCOUNT_HOLDER_NAME_CIPHERTEXT}
   * for why exactly ONE account is read and why this module must ⛔ never decrypt.
   * ⚠⛔ **AND ⛔ NO OTHER NOMINEE-BANK VALUE IS ON THIS ROW, UNDER ANY NAME** — ⛔ no account number,
   * ⛔ no last-4, ⛔ no IFSC, ⛔ no VPA, ⛔ no bank, ⛔ no branch. `2026-09-04-190` cl.1 + `-191` cl.1
   * withdrew them from the public surface; ⛔ do ⛔ not "restore" one here.
   */
  nomineeAccountHolderNameCiphertext: string | null;
  /**
   * The consent subject — `claims.deceased_member_id`.
   * ⚠ INTERNAL, for the consent join and the decrypt ONLY. ⛔ NEVER serialized onto the public
   * wire: a per-member permalink is an enumeration primitive in its own right (11a.3, control 5).
   */
  deceasedMemberId: MemberId;
  /**
   * Tier-1 `member_kyc_profiles.name_ciphertext` AS STORED, or `null` when the deceased member
   * has no KYC profile row. ⛔ The boundary decrypts, ⛔ not this module.
   */
  deceasedNameCiphertext: string | null;
  /**
   * ⭐ WHETHER THE ROW MAY BE *NAMED* — ⛔ NEVER WHETHER IT MAY *EXIST*.
   *
   * `false` ⇒ the boundary skips the decrypt entirely (⛔ zero KMS calls, and ⛔ no decrypt
   * without an authorising basis) and renders the row WITHOUT a name. Everything else — letter
   * code, canonical identifier, district, close date, confirmed count, framing — renders
   * regardless. ⇒ the index degrades PER-POOL, ⛔ never per-page, and an absent basis removes a
   * NAME, ⛔ never a DRIVE from the public record.
   *
   * ⚠⛔ NAMED FOR THE BASIS, ⛔ NOT FOR A CONSENT (Story 11b.9 AC6). It carried a consent-shaped
   * name while 11b.1's family tick-box was the authority; the value no longer reflects a
   * per-subject consent act at all, so that name would now be a documentation defect. The
   * authority is the MEMBER'S OWN accepted T&C — see {@link NAME_PUBLICATION_AUTHORISED}.
   *
   * ⚠⭐ `false` FOR EVERY ROW IS THE EXPECTED DAY-ONE STATE, ⛔ not a fault: until a
   * `clause_versions` row for {@link SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID} exists AND is pinned into
   * a T&C version, nothing can satisfy the basis. The surface is INERT, ⛔ not broken — and the
   * API boundary emits a diagnostic that says which of the two inert states it is (AC8).
   */
  namePublicationAuthorised: boolean;
}

/** The three ruled search dimensions (D2(a)) — ⭐ all answerable WITHOUT a single decrypt. */
export interface SahyogDriveFilters {
  /** Exact district match against the deceased member's latest posting. */
  district?: string;
  /** Inclusive lower bound on the drive's close/settle instant. */
  closedFrom?: Date;
  /** Inclusive upper bound on the drive's close/settle instant. */
  closedTo?: Date;
  /**
   * The pool's canonical identifier or its letter code.
   * ⛔ There is NO name filter, and ⛔ none may be added by scanning, caching or re-reading
   * rendered pages: `member_kyc_profiles` carries no blind index and envelope encryption gives
   * every name its own DEK, so there is no ciphertext equality to match on (D2(a), deferred on
   * the `name_blind_index` trigger). ⭐ A RENDERED name is still not a SEARCHABLE one — rendering
   * reads one row you already selected; searching needs a predicate over every row you have not.
   */
  poolCode?: string;
}

export interface ListSahyogDriveOptions extends SahyogDriveFilters {
  /** Page size. ⛔ Routed through `clampLimit` — the `domain-accessor-invariants` invariant. */
  limit?: number;
  /** Row offset. Bounded at 0 below; the CALLER owns the deep-pagination horizon. */
  offset?: number;
  /** The as-of instant. Injected rather than read from the clock so a test can pin it. */
  now?: Date;
}

/**
 * The FULL listing predicate, shared by the page read and the count so the two cannot drift into
 * two different indexes. ⛔ Never re-spell any half at a call site.
 *
 * ⚠ `now` is REQUIRED, ⛔ not defaulted here: both callers must resolve the index as of ONE
 * instant, and a default would let the page read and its total silently take two.
 *
 * `pariwar_id` rides ALONGSIDE RLS as an explicit predicate — defense-in-depth, and what keeps
 * the read correct if a caller ever passes a BYPASSRLS pool.
 */
function sahyogDrivePredicate(pariwarId: PariwarId, now: Date, filters: SahyogDriveFilters) {
  const conjuncts = [
    eq(pools.pariwarId, pariwarId),
    inArray(pools.currentState, [...SAHYOG_DRIVE_VISIBLE_POOL_STATES]),
    // ⭐ Dated 2026-12-24 (Story 11b.6, AC15): Trustee-ratified `2026-12-24-625` Q4 A — a drive leaves the public index
    // once a finding is recorded on its claim. ⭐ HERE, so the page and its `total` drop it together.
    NO_FINDING_ON_DRIVE_CLAIM,
  ];

  if (filters.district !== undefined) {
    // Case/whitespace-folded on both sides: the RENDERED district is trimmed (handlers.ts), so
    // the filter must match under the same normalization or a district that displays correctly
    // becomes unfindable by filtering on it (Review finding, 2026-08-26).
    conjuncts.push(
      sql`trim(lower(${DECEASED_DISTRICT(now)})) = lower(trim(${filters.district}))`,
    );
  }
  // ⭐⭐ A CLOSE-DATE FILTER ⛔ NEVER HIDES A LIVE DRIVE — Trustee-ratified `2026-09-07-206` cl.5.
  //
  // ⚠⛔ {@link DRIVE_CLOSED_AT} is **structurally NULL** for a `live` pool (its close event has not
  // happened), and NULL fails **BOTH** comparisons ⇒ before this exemption, ⛔ ANY `closedFrom` /
  // `closedTo` made the **ENTIRE Live section vanish** — ⛔ silently, because the "no drives match
  // your filter" copy never fires while archive rows still match (Review finding, 2026-09-07).
  //
  // ⭐ The exemption tests **`current_state = 'live'`**, ⛔ NOT `IS NULL`. ⚠ The two are ⛔ not the
  // same: a pool whose close event is **after** the injected `now` also reads NULL here, and that
  // row is a `closed` drive being viewed as-of an earlier instant — ⛔ it is ⛔ not exempt. ⭐ The
  // ruling is about **live drives**, ⛔ not about missing dates.
  if (filters.closedFrom !== undefined) {
    conjuncts.push(
      sql`(${pools.currentState} = 'live' OR ${DRIVE_CLOSED_AT(now)} >= ${filters.closedFrom})`,
    );
  }
  if (filters.closedTo !== undefined) {
    conjuncts.push(
      sql`(${pools.currentState} = 'live' OR ${DRIVE_CLOSED_AT(now)} <= ${filters.closedTo})`,
    );
  }
  if (filters.poolCode !== undefined) {
    // Matched against the canonical identifier OR the letter code the pool index yields.
    // ⛔ An EXACT match, ⛔ never a LIKE/prefix scan: a prefix filter over a public index is an
    // enumeration primitive wearing a search box.
    //
    // The letter code is decoded (bijective base-26, case-insensitive) rather than matched in
    // SQL — `poolIndexFromLetterCode` is the one inverse of `poolLetterCode` and must stay the
    // only decoder (Review finding, 2026-08-26: this OR half was previously never wired in).
    // ⚠ THE TOTAL FORM, ⛔ NEVER THE THROWING ONE (Review finding, 2026-08-27). This value comes
    // from a public search box on an UNAUTHENTICATED route: a visitor typing `LUCKNOW` is asking a
    // question, ⛔ not violating a contract. `poolIndexFromLetterCodeOrNull` returns null for a
    // non-letter string, an over-long one, OR one decoding past int4 — and null falls through to
    // the canonical-identifier-only branch below, which correctly matches nothing.
    // ⛔ The unbounded decode this replaces was a 500: `pool_index` is int4 and drizzle BINDS the
    // decoded value, so Postgres resolved `$n` to int4 and raised `22003` on any 7-letter code.
    const upperPoolCode = filters.poolCode.toUpperCase();
    const letterIndex = poolIndexFromLetterCodeOrNull(upperPoolCode);
    conjuncts.push(
      letterIndex === null
        ? sql`${pools.poolCanonicalIdentifier} = ${filters.poolCode}`
        : sql`(${pools.poolCanonicalIdentifier} = ${filters.poolCode} OR ${pools.poolIndex} = ${letterIndex})`,
    );
  }

  return and(...conjuncts);
}

/**
 * Resolve ONE page of the public Sahyog Drive in ONE query.
 *
 * ⭐ THE ORDER IS the close/settle instant DESCENDING with a PRIMARY-KEY TIE-BREAK, and both
 * halves are load-bearing. Offset paging over a NON-deterministic order silently duplicates rows
 * onto one page and drops them from another; "page N is the same page N on every request" is a
 * property of this ORDER BY. ⛔ AND THE ORDER IS NOT A RANKING: ⛔ never by contribution count,
 * ⛔ never by amount, and ⛔ no "most-supported" ordering is offered at any tier (AC5).
 *
 * ⚠ THE JOIN TO `claims` IS PART OF THE PREDICATE — and it is the SUBJECT FACT, ⛔ not a
 * convenience: `pools.claim_case_id → claims.deceased_member_id` is how this module knows who the
 * drive is FOR without ever reading a lifecycle state. ⛔ An INNER join on purpose: a pool with no
 * claim has no subject and no drive to publish.
 *
 * ⚠ THE JOIN TO `member_kyc_profiles` IS A *LEFT* JOIN, DELIBERATELY, AND THIS IS THE ONE PLACE
 * THIS MODULE MUST NOT COPY `/members`. There, a missing KYC profile omits the ROW, because a
 * directory row where a person's name belongs must never be blank. HERE THE ROW STILL CARRIES THE
 * DRIVE — its code, district, date and confirmed count are all true and all public — so a missing
 * profile omits the NAME and keeps the ROW (AC2). ⛔ A shorter index is not acceptable here; a
 * nameless row is.
 */
export async function listPublicSahyogDrivePools(
  db: Db,
  pariwarId: PariwarId,
  opts: ListSahyogDriveOptions = {},
): Promise<SahyogDriveEntry[]> {
  const now = opts.now ?? new Date();
  const offset = Math.max(0, opts.offset ?? 0);

  // ⭐⭐ THE REVEAL GATE, RESOLVED ONCE PER PAGE — ⛔ never per row (it is a Pariwar-level posture,
  // and a per-row read would be an N+1 on a constant). ⭐ Story 11b.14 (`D4`) is
  // `resolveDriveTargetVisibility`'s FIRST production consumer: before this, a governed,
  // disclosure-classed, `super_admin`-gated control with a table, an RLS policy, a two-layer CHECK
  // and an admin form rendered NOTHING, anywhere.
  // ⚠⛔ ⛔ THE SIBLING RESOLVER IS ⛔ NOT CALLED. `resolveEffectiveDriveTargetInr` reads the
  // schedule table, and the 2026-09-07 ruling REMOVED its role — लक्ष्य is DERIVED. Calling it would
  // re-introduce the setter `-190` cl.7(a)'s supersession took away.
  // ⭐ Its absent-row default is FAIL-CLOSED, so an RLS scope failure lands on non-disclosure.
  const targetVisibility = await resolveDriveTargetVisibility(db, pariwarId);

  const rows = await db
    .select({
      poolId: pools.poolId,
      poolIndex: pools.poolIndex,
      poolCanonicalIdentifier: pools.poolCanonicalIdentifier,
      // Story 11b.10 — the public address the row's link is built from.
      publicToken: pools.publicToken,
      currentState: pools.currentState,
      fixedAmount: pools.fixedAmount,
      deceasedMemberId: claims.deceasedMemberId,
      deceasedNameCiphertext: memberKycProfiles.nameCiphertext,
      district: DECEASED_DISTRICT(now),
      driveClosedAt: DRIVE_CLOSED_AT(now),
      // ⚠ `count(*)` is `bigint` ⇒ the driver hands back a STRING, not a number. Coerced at the
      // accessor boundary below — ⛔ never left to an implicit `+` somewhere downstream.
      confirmedCount: CONFIRMED_CONTRIBUTION_COUNT(now),
      assignedCount: ASSIGNED_MEMBER_COUNT,
      // ⭐ Story 11b.14 (AC7) — CIPHERTEXT. ⛔ This module never decrypts.
      nomineeAccountHolderNameCiphertext: NOMINEE_ACCOUNT_HOLDER_NAME_CIPHERTEXT,
      namePublicationAuthorised: NAME_PUBLICATION_AUTHORISED(now),
    })
    .from(pools)
    .innerJoin(claims, eq(claims.claimCaseId, pools.claimCaseId))
    .leftJoin(memberKycProfiles, eq(memberKycProfiles.memberId, claims.deceasedMemberId))
    .where(sahyogDrivePredicate(pariwarId, now, opts))
    // ⚠⛔⛔ **LIVE DRIVES SORT FIRST — ⭐ AND WITHOUT THIS KEY THEY SORT DEAD LAST** (Review finding,
    // 2026-09-07). ⭐ Story 11b.14 widened the predicate to admit `live`, and ⛔ every live row's
    // `driveClosedAt` is **structurally NULL** ⇒ under `NULLS LAST` alone they sorted **behind every
    // closed and settled drive**. ⚠ With any Pariwar past one page of history the Live section was
    // therefore **EMPTY on page 1**, while the template places it **first, deliberately** — ⛔ which
    // defeats **FR-76**, the requirement this whole story exists to land.
    //
    // ⛔⛔ **THE PRIOR COMMENT IS AMENDED, ⛔ NOT DELETED — ⭐ and it had gone FALSE:**
    //   > "⚠ EXPLICIT `NULLS LAST` — the predicate already restricts to closed/settled pools, so a
    //   > null `driveClosedAt` here is a data anomaly, not a legitimate 'not yet closed' row."
    // ⭐ That was exactly right when it was written (Review finding, 2026-08-26) and `NULLS LAST`
    // still earns its place — ⚠ but a null is ⛔ no longer an anomaly: it is now **precisely** the
    // legitimate "not yet closed" row the old text said could not exist.
    //
    // ⭐ Postgres orders `false < true`, so `(… IS NULL) DESC` puts the NULL-dated (live) rows first;
    // the second key then orders the archive by recency exactly as before.
    // ⚠ Among live rows the tie-break stays `poolId DESC` — a UUIDv5, so **arbitrary but stable**.
    // ⛔ Do ⛔ not "improve" that into a recency or amount order without a ruling: ordering drives
    // against each other is what **11b.1 AC5** forbids.
    .orderBy(
      sql`(${DRIVE_CLOSED_AT(now)} IS NULL) DESC`,
      sql`${DRIVE_CLOSED_AT(now)} DESC NULLS LAST`,
      desc(pools.poolId),
    )
    .limit(
      clampLimit(opts.limit, {
        default: SAHYOG_DRIVE_PAGE_SIZE_DEFAULT,
        cap: SAHYOG_DRIVE_PAGE_SIZE_CAP,
      }),
    )
    .offset(offset);

  return rows.map((r) => {
    const confirmedContributionCount = Number(r.confirmedCount ?? 0);
    const assignedCount = Number(r.assignedCount ?? 0);
    // ⭐⭐ HOISTED, ⛔ NOT DUPLICATED — Story 11b.14 (AC3, Task 4). This exact product was already
    // computed inline as `classifyCycleOutcome`'s `deliveredTotal`; the ruled public **amount** is
    // the SAME figure, so it is lifted to a binding and USED TWICE.
    // ⛔⛔ **A SECOND `× fixedAmount` ANYWHERE WOULD BE THE DEFECT.** Story 11b.3's **D1(c)** is
    // REFUSED in terms — *"`confirmedCount × fixedAmount` written anywhere in this diff … forks the
    // canonical definition of a money figure into a second site"* — and the canonical producer is
    // `@twt/ui`'s `pool-progress` presenter (9.12 Decision 3). ⇒ ⛔ do ⛔ not re-derive this in
    // `apps/api`, and ⛔ **NEVER** in `apps/public`, where the refusal is scoped *"anywhere in this
    // app"* ([[project_amount_raised_canonical_producer]]).
    // ⚠⛔ **CLAMPED AT 0 FOR A NON-POSITIVE `fixed_amount`** (Review finding, 2026-09-08).
    // `pools.fixed_amount` has ⛔ no DB positivity CHECK (migration 0115); a negative value here
    // makes `amountRaisedInr` negative, which the contract's `.nonnegative()` rejects ⇒ a 500 for
    // the whole Pariwar index — the exact failure `resolveDriveTargetForPublic` was hardened
    // against, on the sibling path the 2026-09-07 pass missed. `0` and negatives both resolve to
    // the same silence a zero-assignee pool already gets.
    // ⭐ Dated (2026-12-19, Story 11b.7 DL3): the product now lives in ONE helper,
    // `poolDeliveredTotalInr` (`./delivered-total.ts`), which the Pariwar totals read also calls —
    // behaviour byte-identical (`Math.max(0, n * f)`).
    const deliveredTotal = poolDeliveredTotalInr(confirmedContributionCount, r.fixedAmount);
    return {
      poolId: r.poolId,
      poolIndex: r.poolIndex,
      poolCanonicalIdentifier: r.poolCanonicalIdentifier,
      publicToken: r.publicToken,
      // The predicate admits only these two; the cast records that rather than re-checking it.
      status: PUBLIC_STATUS_BY_POOL_STATE[r.currentState as SahyogDriveVisiblePoolState],
      // ⭐ COERCED — the raw `sql` fragment hands back an ISO STRING despite its declared type.
      // See {@link coerceDriveInstant}: without this, `apps/api`'s `.toISOString()` threw and the
      // route 500'd for every real closed drive.
      driveClosedAt: coerceDriveInstant(r.driveClosedAt),
      district: r.district,
      confirmedContributionCount,
      // ⭐ The meter's fill. ⛔ `assignedCount` itself stays OFF the entry — see the field's doc.
      // ⚠⛔⛔ **STAGE-GATED — `null` UNLESS `live`. Trustee-ratified `2026-09-08-207` cl.1 (DR + KB),
      // routing note §3, RULING (A).** With the figure on the wire for `closed`/`verified` rows too,
      // `confirmedContributionCount ÷ confirmedPercentage` recovered the roster size of every
      // ARCHIVED drive from the JSON route. The Panel ruled that channel closed for archived rows —
      // the render layer already blanked it off-Live; the wire now matches. ⛔ `2026-09-07-206` cl.1
      // is NOT reversed: on a `live` row the figure still crosses and still prints as `82%`.
      confirmedPercentage:
        r.currentState === 'live'
          ? driveConfirmedPercentage(confirmedContributionCount, assignedCount)
          : null,
      // ⭐ लक्ष्य, gated. ⛔ `null` for every Pariwar until a `super_admin` reveals it, and `null`
      // for a zero-assignee pool even then.
      //
      // ⚠⛔⛔ **AND GATED ON THE STAGE TOO — ⭐ LIVE ROWS ONLY** (Review finding, 2026-09-07).
      // ⭐ Its ruled slot is *"right of the progress bar, on a LIVE row"* (`2026-09-07-204` cl.2),
      // and the renderer already gates on `status === 'live'` — ⛔ but the SERVER did not, so with
      // a Pariwar revealed the figure sat in the **JSON payload of every closed and verified row**:
      // ⛔ invisible in HTML, ⭐ present to anyone reading the API. ⚠ ⛔ Contained until now only
      // because the switch is default-OFF everywhere, ⛔ which is ⛔ not a gate.
      // ⇒ ⭐ the wire now matches the ruled slot, and the render gate stops being the only one.
      driveTargetInr:
        r.currentState === 'live'
          ? resolveDriveTargetForPublic(assignedCount, r.fixedAmount, targetVisibility)
          : null,
      // ⚠⛔⛔ **THE QUARANTINE BELOW IS SUPERSEDED, AND IT IS NAMED RATHER THAN DELETED**
      // ([[feedback_supersede_never_reinterpret]]). It read:
      //
      //   > "⭐ THE TARGET IS QUARANTINED HERE AND NOWHERE ELSE. Both totals are whole INR — the
      //   > unit `classifyCycleOutcome` documents — and BOTH DIE ON THIS LINE: only the opaque
      //   > outcome enum is returned. ⛔ Do not widen `SahyogDriveEntry` to carry either of them,
      //   > under any name: `classifyCycleOutcome` quarantines the target by construction and this
      //   > surface must not smuggle one past it (AC4)."
      //
      // ⭐⭐ **BOTH TOTALS NOW CROSS, BY RULING, AND EACH UNDER ITS OWN NAME** (Story 11b.14):
      //  · `expectedTotal` (`assignedCount × fixedAmount`) is **लक्ष्य** — `2026-09-07-204` cl.2,
      //    ⛔ gated on the `super_admin` public reveal and `null` by default.
      //    ⚠⛔ **THE PRIOR TEXT OF THIS BULLET WAS FALSE AND IS AMENDED, ⛔ NOT DELETED:** it read
      //    *"⛔ and it does ⛔ not reach a response body"*. ⭐ It DOES — as `driveTargetInr`, which
      //    `apps/api/.../handlers.ts` spreads onto the entry whenever it is non-null. ⭐ That is
      //    RULED and correct; ⛔ what was wrong was this sentence, a leftover of the mid-build
      //    correction that fixed the field's own doc-block and missed this line (Review finding,
      //    2026-09-07). ⇒ ⭐ the real quarantine is stated in the paragraph below, ⛔ not here.
      //  · `deliveredTotal` (`confirmedContributionCount × fixedAmount`) is the ruled public
      //    **amount** — `2026-09-04-190` cl.6, with `-189` cl.5 recording the rupee boundary as
      //    NEWLY CROSSED.
      //
      // ⚠⛔ **WHAT THE QUARANTINE WAS ACTUALLY PROTECTING SURVIVES INTACT:** ⛔ no SHORTFALL figure,
      // ⛔ no comparison-to-target framing and ⛔ no percentage-of-target reaches the copy path —
      // `classifyCycleOutcome` still takes both totals and still emits ⛔ only the opaque enum, and
      // the amount below is a FIGURE, ⛔ never a comparison. ⛔ Do ⛔ not pass a total into
      // `framingFor` or any copy resolver.
      //
      // ⭐⛔ ZERO ASSIGNEES ⇒ NO CLASSIFICATION AT ALL, ⛔ never a vacuous one (Review finding,
      // 2026-08-27). `assignedCount === 0` makes `expectedTotal` 0, and `0 >= 0` is TRUE, so the
      // classifier returned `fully_funded` for a drive that collected nothing. ⚠ AND IT IS
      // REACHABLE ON THE ORDINARY PATH — `pool/assign.ts` returns an empty assignment on an empty
      // roster (its own comment: *"the common (B)-scope case"*), and `capacity[i] = floor(m/n) +
      // (i < m % n)` gives 0 to the trailing `n − m` pools whenever approved claims outnumber the
      // assignable roster. Pools spawn one per approved claim, independently of roster size.
      // ⛔ `classifyCycleOutcome` is NOT patched: it is shared with the Panchayat Noticeboard and
      // Sahyog Vivran and its union's ordering is provenance-stable. ⛔ `partial` is NOT reused
      // either — its copy says "Reconciliation is still in progress", which is not true of a drive
      // that had nobody assigned. The honest render for "no expectation was ever set" is SILENCE.
      // ⚠⛔ **AND A NON-POSITIVE `fixed_amount` TAKES THE SAME BRANCH** (Review finding, 2026-09-08):
      // `expectedTotal` would be `assignedCount × 0 = 0`, and `0 >= 0` hands back a vacuous
      // `fully_funded` for a drive that set no per-member figure. ⇒ skip the classification rather
      // than classify against a zero expectation — the mirror of the `assignedCount === 0` guard.
      fundingOutcome:
        assignedCount === 0 || r.fixedAmount <= 0
          ? null
          : classifyCycleOutcome({
              expectedTotal: assignedCount * r.fixedAmount,
              deliveredTotal,
            }),
      amountRaisedInr: deliveredTotal,
      deceasedMemberId: r.deceasedMemberId,
      deceasedNameCiphertext: r.deceasedNameCiphertext,
      nomineeAccountHolderNameCiphertext: r.nomineeAccountHolderNameCiphertext,
      namePublicationAuthorised: r.namePublicationAuthorised,
    };
  });
}

/**
 * Count the pools the public Sahyog Drive would list, under the SAME predicate.
 *
 * ⭐ WHY THIS EXISTS: the honest "next" link and the deep-pagination horizon both need a real
 * total. ⛔ Deriving *"there is a next page"* from a full-page result is a lie — an index with
 * exactly `limit` drives would advertise a page-2 that is empty.
 *
 * ⚠ AND `total` IS INDEX SIZE, ⛔ NOT RENDERED-ROW COUNT — but note the reason DIFFERS from
 * `/members`, which is the seam where "copy members.astro in every respect" stops. There, an
 * unresolvable name suppresses the ROW, so the page really can come up short of `total`. Here
 * AC2 rules the opposite: an unconsented or unresolvable name omits the NAME and the ROW
 * SURVIVES. ⇒ rendered rows and `total` agree except for pagination and the publication switch —
 * a NAMELESS row still counts. ⛔ Never add an omission count either: a per-row "name withheld"
 * tally is exactly the enumeration signal AC2 forbids announcing.
 */
export async function countPublicSahyogDrivePools(
  db: Db,
  pariwarId: PariwarId,
  opts: Omit<ListSahyogDriveOptions, 'limit' | 'offset'> = {},
): Promise<number> {
  const now = opts.now ?? new Date();

  const rows = await db
    .select({ total: sql<string>`count(*)` })
    .from(pools)
    .innerJoin(claims, eq(claims.claimCaseId, pools.claimCaseId))
    .where(sahyogDrivePredicate(pariwarId, now, opts));

  // ⚠ `count(*)` is bigint ⇒ a STRING from the driver.
  return Number(rows[0]?.total ?? 0);
}

/**
 * ⭐⭐ AC8's DISCRIMINATOR — is this Pariwar PROVISIONING-INERT, or is the gap PER-MEMBER?
 *
 * `true` ⇔ the Pariwar's currently-EFFECTIVE T&C version pins
 * {@link SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID}. `false` ⇒ ⛔ NO member of this Pariwar can EVER be
 * named right now, whatever their own record says — a WHOLE-PARIWAR condition with a
 * PROVISIONING answer.
 *
 * ⛔⛔ THIS IS A DIAGNOSTIC, ⛔ NOT A GATE. It is ⛔ NOT conjoined into
 * {@link NAME_PUBLICATION_AUTHORISED} and ⛔ must never be: the render basis is the version the
 * member ACCEPTED, ⛔ not whichever version happens to be effective now (see that predicate's
 * "two conjuncts deliberately absent"). Wiring this into the gate would silently un-publish every
 * member the moment a Pariwar rolled a new T&C version — the exact failure the ruling forbids.
 *
 * ⚠ WHY IT EXISTS AT ALL: without it a first responder cannot tell
 *   (i)  PROVISIONING-INERT — nothing pins the clause, so the whole Pariwar renders unnamed; from
 *   (ii) PER-MEMBER — the clause IS pinned, but this member has no valid `tc_acceptance`, has
 *        revoked it, or accepted a version that does not pin it.
 * ⛔ A diagnostic that cannot separate those sends the responder to the WRONG HALF of the system:
 * (i) is answered by provisioning, (ii) by a member record.
 *
 * ⭐ Per-Pariwar divergence is a VALID state, ⛔ not an error (story D4(a)): multi-Pariwar means
 * Pariwars adopt T&C versions at DIFFERENT times, and a build that treated ordinary rollout skew
 * as a failure would be wrong on day one. ⇒ this returns a fact; it ⛔ does not throw and ⛔ does
 * not block the surface.
 *
 * ⚠ ONE query for the whole page, called at most ONCE per request and ⛔ only when at least one row
 * came back unnamed — the D7(a) N+1 must not return through this door either.
 *
 * ⚠ The effective-window predicate is `getEffectiveTc`'s, re-spelled set-based here for the same
 * reason the verdict above is: ⭐ "change one, check the other" — `terms-and-conditions/read.ts`
 * is the other. `legal_review_status = 'approved'` is part of it, ⛔ not an extra.
 */
export async function isSahyogDrivePublicationClausePinned(
  db: Db,
  pariwarId: PariwarId,
  now: Date = new Date(),
): Promise<boolean> {
  const rows = await db.execute<{ pinned: boolean }>(sql`
    SELECT EXISTS (
      SELECT 1
        FROM terms_and_conditions_versions tcv
        JOIN terms_and_conditions_pinned_clauses tcpc
          ON tcpc.tc_version_id = tcv.tc_version_id
         AND tcpc.pariwar_id = ${pariwarId}
        JOIN clause_versions cv
          ON cv.clause_version_id = tcpc.clause_version_id
         AND cv.pariwar_id = ${pariwarId}
       WHERE tcv.pariwar_id = ${pariwarId}
         AND tcv.legal_review_status = 'approved'
         AND tcv.effective_from <= ${now}
         AND (tcv.effective_until IS NULL OR ${now} < tcv.effective_until)
         AND cv.clause_id = ${SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID}
    ) AS pinned
  `);

  // ⚠ `db.execute` hands back `{ rows }` (the `dbNow` precedent in `pool/fixed-amount.ts`), ⛔ not a
  // bare array. `EXISTS` cannot produce zero rows, but the optional read keeps this total anyway.
  const row = rows.rows[0] as { pinned: boolean } | undefined;
  return row?.pinned === true;
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// ⭐⭐ THE PUBLIC IN MEMORIAM ROLL — Story 11b.6 (AC1, AC2, AC3). Trustee-ratified `2026-12-24-625` (Q1 A who is listed,
// Q2 B the name form, Q3 what else shows) and `-626`; the build is `2026-12-24-627` (author-commit, IM1–IM11).
//
// ⭐ IT LIVES IN THIS FILE ON PURPOSE (IM1): the roll is drawn from the SAME drive set `/sahyog` lists and names its
// members under the SAME basis, {@link NAME_PUBLICATION_AUTHORISED}, CALLED — ⛔ never copied (`-416` §2: unchanged). A
// member-keyed roll could not call that predicate at all (it correlates to the bare `"pools"` / `"claims"`), and a
// second copy would be the defect its doc-block names.
//
// ⛔ THIS MODULE STILL DECIDES A RENDER, ⛔ NEVER A BENEFIT — nothing a claim, contribution, pool, nominee check or
// eligibility rule reads is touched by whether a member is on the roll.
// ⛔ NO DECRYPT — the name and the certificate date leave as CIPHERTEXT; the API decrypts after the basis held here.
// ⛔ The overlay and `members.state` are ⛔ never read: neither means "died" (Story 11b.6 PREMISE 1).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════

/** The roll's page size when the caller asks for none, and its hard ceiling — the drive page's own numbers. */
export const IN_MEMORIAM_PAGE_SIZE_DEFAULT = SAHYOG_DRIVE_PAGE_SIZE_DEFAULT;
export const IN_MEMORIAM_PAGE_SIZE_CAP = SAHYOG_DRIVE_PAGE_SIZE_CAP;

/** One roll entry, as the substrate holds it. ⛔ The name and the date are CIPHERTEXT. */
export interface InMemoriamRollEntry {
  /** ⚠ INTERNAL — ⛔ never serialized (a per-member public key is an enumeration primitive). */
  deceasedMemberId: MemberId;
  /** Tier-1 `member_kyc_profiles.name_ciphertext` AS STORED; `null` = no KYC profile (the API leaves the entry out). */
  nameCiphertext: string | null;
  /** The posting district, RAW, as at the kept drive's close/settle instant (as at `now` for a live drive). */
  district: string | null;
  /** The school / office on the SAME posting; `null` = none on it. */
  workplaceName: string | null;
  /** The designation as at the same instant (Story 3.20, {@link DECEASED_DESIGNATION}); `null` = none recorded, or erased. */
  designation: string | null;
  /** The drive claim's CURRENT ACCEPTED certificate date, CIPHERTEXT (`YYYY-MM-DD` inside); `null` = none accepted. */
  certificateDateCiphertext: string | null;
}

export interface InMemoriamRollPage {
  entries: InMemoriamRollEntry[];
  /**
   * ⭐ Whether a further page exists — from a `limit + 1` look-ahead, ⛔ never from a short page (the API may LEAVE OUT
   * an entry whose name cannot be resolved, so a page can be short of `limit` with more behind it) and ⛔ never a count
   * (IM4: ⛔ no "N members" headline).
   */
  hasMore: boolean;
}

export interface ListInMemoriamRollOptions {
  /** Page size. ⛔ Routed through `clampLimit` — the `domain-accessor-invariants` invariant. */
  limit?: number;
  /** Row offset. Bounded at 0 below; the CALLER owns the deep-pagination horizon. */
  offset?: number;
  /** The as-of instant. Injected so the basis window, the district instant and a test all agree. */
  now?: Date;
  /** Exact district match (trimmed, case-folded — `/sahyog`'s rule) against the district the entry SHOWS. */
  district?: string;
}

/**
 * Resolve ONE page of the In Memoriam roll in ONE statement.
 *
 * ⭐ SHAPE (IM1): an inner `DISTINCT ON (claims.deceased_member_id)` over `pools` ⋈ `claims` UNALIASED — every predicate in
 * ITS WHERE, so the basis, the finding rule and the visible states choose among a member's drives BEFORE one is kept —
 * keeping the EARLIEST drive (`pools.created_at`, then `pools.pool_id`); wrapped as the derived table `roll`, whose alias
 * names the DERIVED table, ⛔ not a base table (the correlations inside are untouched). Postgres needs `DISTINCT ON`'s
 * ORDER BY to LEAD with the distinct key, so "one per member" and "newest first" cannot share one level.
 * ⚠ The one-per-member dedup is an application-invariant BACKSTOP: ⛔ no code path spawns two visible drives for one
 * member, but ⛔ no DB constraint forbids it.
 *
 * ⭐ THE DISTRICT FILTER runs on the OUTER level, over the district the entry SHOWS — so a filtered page can never show
 * a district other than the one asked for (with two drives for one member, the kept drive's district is the shown one).
 *
 * ⭐ ORDER (IM4): the kept drive's `pools.created_at` DESC, then `deceased_member_id` DESC — ⛔ never a count, ⛔ never a
 * name. ⚠ Drives spawned in one commit TIE on `created_at` (`defaultNow()`); the member-id key orders them arbitrarily
 * but STABLY, so "page N is the same page N on every request" holds.
 */
export async function listInMemoriamRoll(
  db: Db,
  pariwarId: PariwarId,
  opts: ListInMemoriamRollOptions = {},
): Promise<InMemoriamRollPage> {
  const now = opts.now ?? new Date();
  const offset = Math.max(0, opts.offset ?? 0);
  const pageSize = clampLimit(opts.limit, {
    default: IN_MEMORIAM_PAGE_SIZE_DEFAULT,
    cap: IN_MEMORIAM_PAGE_SIZE_CAP,
  });

  const roll = db
    .selectDistinctOn([claims.deceasedMemberId], {
      deceasedMemberId: claims.deceasedMemberId,
      keptDriveCreatedAt: pools.createdAt,
      nameCiphertext: memberKycProfiles.nameCiphertext,
      district: DECEASED_DISTRICT(now).as('district'),
      workplaceName: DECEASED_WORKPLACE_NAME(now).as('workplace_name'),
      designation: DECEASED_DESIGNATION(now).as('designation'),
      certificateDateCiphertext: ACCEPTED_CERTIFICATE_DATE_CIPHERTEXT.as('certificate_date_ciphertext'),
    })
    .from(pools)
    .innerJoin(claims, eq(claims.claimCaseId, pools.claimCaseId))
    .leftJoin(
      memberKycProfiles,
      and(
        eq(memberKycProfiles.memberId, claims.deceasedMemberId),
        eq(memberKycProfiles.pariwarId, pariwarId),
      ),
    )
    .where(
      and(
        eq(pools.pariwarId, pariwarId),
        eq(claims.pariwarId, pariwarId),
        inArray(pools.currentState, [...SAHYOG_DRIVE_VISIBLE_POOL_STATES]),
        // ⭐ THE BASIS — the member's OWN accepted T&C pinning the posthumous clause. In WHERE (the first consumer to put
        // it there; the correlation is the same as in a column). ⛔ No basis ⇒ ⛔ not listed, ⛔ never listed unnamed.
        NAME_PUBLICATION_AUTHORISED(now),
        // ⭐ `-625` Q1 A — ⛔ never anyone found alive after this drive's claim was made.
        NO_LATER_ALIVE_FINDING,
      ),
    )
    .orderBy(claims.deceasedMemberId, asc(pools.createdAt), asc(pools.poolId))
    .as('roll');

  const rows = await db
    .select()
    .from(roll)
    .where(
      opts.district === undefined
        ? undefined
        : sql`trim(lower(${roll.district})) = lower(trim(${opts.district}))`,
    )
    .orderBy(desc(roll.keptDriveCreatedAt), desc(roll.deceasedMemberId))
    // ⭐ The look-ahead row: one more than the page, so `hasMore` is TRUE only when a further entry exists.
    // ⚠ Written as a `clampLimit` call so the `domain-accessor-invariants` gate sees the bound.
    .limit(clampLimit(pageSize + 1, { default: pageSize + 1, cap: IN_MEMORIAM_PAGE_SIZE_CAP + 1 }))
    .offset(offset);

  return {
    entries: rows.slice(0, pageSize).map((r) => ({
      deceasedMemberId: r.deceasedMemberId,
      nameCiphertext: r.nameCiphertext,
      district: r.district,
      workplaceName: r.workplaceName,
      designation: r.designation,
      certificateDateCiphertext: r.certificateDateCiphertext,
    })),
    hasMore: rows.length > pageSize,
  };
}
