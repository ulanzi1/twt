---
baseline_commit: 4dd76214
---

# Story 3.14: Lock-in Expiry Producer — A Member's Lock-in Ends on Its Day `[PRIMITIVE]`

Status: review

<!-- Created by `bmad-create-story 3-14` on 2026-12-12, on `story/3-14-lock-in-expiry-producer` (own worktree, from `origin/main` `ef148492`).
     ⚠ `epics.md` has NO Story 3.14 section (12.3's Task 0.4 recorded this). The row was minted by the sprint change proposal
     `2026-11-21-registration` (author-commit `2026-11-21-482`) and its scope lives in the `sprint-status.yaml` comment block above the row
     (cite it by row block, never by line number), `deferred-work.md` "Deferred from: BigDev's question while preparing Story 6.38's routing
     note" (2026-10-31) and the items listed in "Everything this landing triggers" below. Task 0.6 adds the missing `epics.md` block. -->

## Story

As a member whose lock-in days have run out,
I want the Trust's system to end my lock-in on the day it is due — to `active` if my identity is verified, to `pending-valid` if it is not —
so that renewal, withdrawal, my cover and every screen that reads "active" start meaning something, and so that a member never stays "in lock-in" for ever.

## Why this exists (the observed gap — read it before anything else)

Nothing in production code emits `member.lock_in_expired`. `lock-in` leaves ONLY on that event (`packages/domain/src/member/state.ts`, the
`member.lock_in_expired` arm). So today **no member ever becomes `active` or `pending-valid`**; `is_active` is never true; the 3.8 renewal scheduler
fires grace only from `active`, so grace never starts; withdrawal is allowed only from `active` / `active-in-grace` / `lapsed-unpaid`
(`apps/api/src/modules/withdrawal/handlers.ts:34-38` `WITHDRAWABLE_STATES`), so nobody can withdraw; erasure-after-withdrawal and 6.38's claim-door
refusal of a member who has left are unreachable; staff's identity confirmation (3.13) changes only the after-death half. Every live-DB fixture that
needs `active` seeds the event by hand — which is why no test shows the gap. [[project_lock_in_never_ends_no_active_members]]
(Traced 2026-10-31 at `01062c51`; re-verified on `ef148492`: the only `lock_in_expired` occurrences outside tests are the event registry, the payload
schema, the reducer arm and comments. No scheduler stub exists — `renewal-scheduler.ts:4` records that the "SIE scheduler" was never built.)

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **changes who is covered, who may contribute, and who receives the Trust's messages**. It adds the first real exit from `lock-in`.

**What each outcome means for the member** (`packages/validity-service/src/payload.ts`: `VALID_STATES` = `lock-in`, `active`, `active-in-grace` (~line 68);
`ACTIVE_STATES = ['active']`; `deriveIsValid` = in `VALID_STATES` ∧ not moderated ∧ not in a restoration lock-in; `deriveIsAssignable` (payload.ts:151-156)
= in `VALID_STATES` ∧ `moderationStatus !== 'terminated'` — `apps/jobs/src/assignable-roster.ts:73` only reads `payload.isAssignable`):

| Member | Before (in `lock-in`) | After the producer ticks | `is_valid` (pool cover) | `is_assignable` (donor roster) | `is_active` |
|---|---|---|---|---|---|
| Verified (DigiLocker `aadhaar_kyc`, or `trustee_verified = true`) | valid, assignable | `active` | true | true | **true** (first time ever) |
| Typed-in identity (`self_declared` / `documents_uploaded`), not yet checked by staff | valid, assignable | `pending-valid` | **false** | **false** | false |

- Pool assignment is the ONLY contribution path (Story 7.6, fenced by 8.10), so an unchecked member **cannot be asked to contribute** until staff check
  them. This is exactly the shape of the Story 10.10 defect the AI-10-1 rule exists for (a one-line predicate that quietly became a permanent ban).
- **The only way out of `pending-valid` is a staff check** (`identity-validation.ts:488-505` emits `member.kyc_completed` only from `pending-valid`).
  DigiLocker initiate refuses outside `pending-kyc` (`apps/api/src/modules/kyc/kyc.handlers.ts:156`) and confirm emits `kyc_completed` only from
  `pending-kyc` (`:337-338`; it still upserts the profile, `:257`) — PRD FR-2's *"lets `pending-valid`
  state flip to `verified` post-hoc"* (`prd.md` ~270) is **not built**. Recorded as a gap at Task 0.5; it is part of PQ1's cost.
- **Scale:** the typed-in route is open by default (`kyc_manual_fallback` ships ON — the row comment above row `3-13`, and `-502` Q1's accepted cost) ⇒ the
  unchecked group *"could be most members"*.
- Claims never read `is_valid` (the human R5/R8 ladder decides); the after-death identity half (6.39) already reads `trustee_verified`; `pending-valid`
  claims are FILED at the claim door (6.38 note evidence). So the change does **not** bite at the claim door.
- **`active` is read DIRECTLY by features that send things to members — and some lack an overlay filter.** Today each list is empty in production
  because nobody is ever `active`; after this story they fill:

  | Reader (selects on `members.state`) | Death report | Moderation (suspend / terminate) |
  |---|---|---|
  | News `members-all` dispatch — `news-blog/audience.ts:49` `NEWS_DISPATCH_MEMBER_STATES = ['active','active-in-grace']`; `apps/jobs/src/scheduler/news-publish.ts` | ⛔ no filter | ⛔ none — moderation-blind **by design** (`audience.ts:8`) |
  | Surveys — `surveys/read.ts:40` `SURVEY_DISPATCH_MEMBER_STATES` (also `:284`, `:316`) | ⛔ no filter | ⛔ none |
  | 3.8 grace / reminders — `member/renewal-scheduler.ts:189-263` | ⛔ no filter | ⛔ none |
  | Peer-mesh death asks (6.27c) — send gate `claim/peer-mesh-read.ts:511-513` `peerMeshEligibleMemberSql` (used by `peer-mesh-request.ts:191`, `:242`); the `:113` snapshot excludes only this claim's deceased | ✅ the send gate excludes anyone named by a STANDING death report | ⛔ none — and `payload.ts:61-64` (AI-7-2) FORBIDS adding one: a terminated member's peer-mesh reach is acceptable by design, changed only by superseding AI-7-2, never by a guard row |
  | "People who know me" — `member/known-people.ts:109-111`, `:125` | ✅ excludes anyone named by a claim in ANY state (`namedByClaimSql`, stricter than standing) | ⛔ none |
  | Nominee member-links — `nominee/member-links.ts:373` | ✅ same (`namedByClaimSql`) | ⛔ none |

  So, without a guard, a `lock-in` member who has been **reported dead** becomes `active` and the family receives **news and survey pushes** on the
  dead member's phone, and the 3.8 tick runs renewal steps for them; a **terminated** member becomes `active` and reaches the moderation-blind readers
  (peer-mesh by AI-7-2's design). This is a consumer defect that exists for ANY `active` member later reported dead — this story makes it reachable.
  DL4 decides the producer's side; Row 66 (Task 0.5) holds go-live until each reader missing a DEATH filter (news, surveys, 3.8) is guarded by its own
  row or ruled acceptable, and each moderation-blind reader is ruled on (news by design for suspension — `audience.ts:8` says nothing of
  termination; peer-mesh by AI-7-2; surveys, 3.8, known-people and nominee links have no recorded design).

**The one sentence, in the member's terms (PROPOSED — Task 0 answers it; ⛔ not yet ruled; it follows PQ1 = A, the as-built mapping — Task 0.3 rewrites it
if the Panel picks B or C):**
> *"When your lock-in days are over, if the Trust has checked who you are (through DigiLocker, or the Trust's staff have checked what you typed in) you
> become a full member that day. If not, you wait — and until the Trust's staff have checked you, your family is not covered and you are not asked to
> contribute. Only a check by the Trust's staff ends the wait."*

**Checked against the Niyamavali? NOT YET** — the Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]), so it can never
block; it lives OUTSIDE this repo at `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` ([[project_legal_corpus_private_repo_split]]). Task 0.3
reads §2.1 / §2.2 / §3.3 there and records the result in the decision entry. From committed quotes: §2.1 makes identity verification (b) a condition of
membership and §2.2 suspends the right to claim during lock-in — the **coverage** half agrees; §3.3 *"A member in lock-in remains a member and may
continue to contribute"* (quoted in `sprint-change-proposal-2026-08-04.md:43`, the basis of D3 and of `is_assignable`) points the OTHER way on the
**contribution** half. What IS ratified: PRD FR-2 (*"…staff check them, and the member becomes `pending-valid` until that check (Story 3.13)."*,
`prd.md:267`) and architecture §1.14 rows `lock-in` / `pending-valid` / `active` (~1260-1262) — they specify the **branch**, not the coverage/roster
**consequence**. FR-12A defines `is_valid` only as "covered for support if death today" with no state list, and `deferred-work.md` CR-4.6-D7 records
that `VALID_STATES` is *"a DOCUMENTED state-composition, not an enumerated AC… Re-trigger: Trustee/PRD confirmation of the precise 'valid for
death-benefit' state set."* The consequence is therefore PQ1 below, and it is the Panel's (what the Trust owes a member). No decision answers it
(grepped `.decision-log.md` through `-581`).

## Acceptance Criteria

1. **The producer exists and ends the lock-in.** Given a member whose state is `lock-in` and whose lock-in has run out at `now`, when the producer ticks,
   then exactly one `member.lock_in_expired` is appended through `projectMemberState(client, { memberId, pariwarId, eventType: 'member.lock_in_expired',
   actorId: null, payload })` (the sanctioned system path — never a direct `members.state` write), with the payload `{ from_state: 'lock-in',
   to_state: kyc_verified ? 'active' : 'pending-valid', trigger: 'lock_in_expired', actor: 'system', kyc_verified: boolean }`. ⚠ The strict schema
   (`member/events.ts:99-101` + `audit-shape.ts:35-40`) accepts ANY lifecycle state in `from_state` / `to_state` and the reducer ignores `to_state`
   (it branches only on `kyc_verified`, `state.ts:52`, `:98-103`) — so a test asserts the payload's `to_state` EQUALS the replayed state.
   **The reducer, the event registry and the payload schema are NOT changed** (Dev Notes "Do not touch").
2. **"Run out" has ONE definition, shared by every reader.** The expiry instant is `lock_in_entered.occurred_at + lock_in_days_at_join` days, read from the
   **event payload** (authoritative — `getLockInClock` → `deriveLockInClock`), never from the `members.lock_in_days_at_join` mirror column and never from
   the live `niy.lock-in.policy` clause (FR-8). Today the arithmetic exists **twice**: the Home widget (`apps/api/src/modules/member-home/handlers.ts:113-114`,
   local-time `setDate`) and the validity service (`packages/validity-service/src/payload.ts:208-222` `projectLockInStatus` → `addCalendarDaysLocal`,
   `setUTCDate`, `:260-264`). ONE exported domain function, in the **`setUTCDate` form**, replaces both and is used by the producer (three callers). On a UTC
   or Asia/Kolkata host (neither has DST) both existing forms equal `+ n × 86 400 000 ms`, so production behaviour is preserved; they differ by ±1 h only on
   a DST host — a test runs under `TZ=America/New_York` (precedent `apps/admin/tests/marketplace-derive.test.ts:405`). The widget's
   `daysRemaining = max(0, ceil((unlock − now) / DAY))` (`handlers.ts:115-118`) is 0 ⇔ `now ≥ unlock`; the producer's "due" is `now.getTime() ≥ unlock.getTime()`.
   A test pins `daysRemaining === 0 ⇔ due` at unlock − 1 ms, unlock, unlock + 1 ms, through the handler's own computation (an "agree" test over one
   shared function alone is tautological).
3. **`kyc_verified` has one source.** It is `isKycIdentityVerified(standing)` from `packages/domain/src/kyc/identity-verified.ts:14-23`
   (`{ verificationStrength, trusteeVerified } | null`; DigiLocker or `trustee_verified`); a member with **no** KYC row is `false` (fails closed →
   `pending-valid`). Its header (line 10) names row `3-14` as this reader — no second definition. A `getMemberKycProfile(db, pariwarId, memberId)` row
   fits the type directly; read it UNDER the lock, in the candidate tx.
4. **Not early, not twice, not backdated — and a broken clock is never guessed.** The emit is guarded on the member's CURRENT replayed state being
   `lock-in` (`getCurrentMemberState`, unbounded replay — not the `members.state` cache, not 3.8's bounded `getMemberStateAt`); re-run, replay, a missed
   day, a double tick or two CONCURRENT ticks append nothing more. `occurred_at` is the DB `now()` at tx start (`events_log.ts:80-82`; `projectMemberState`
   never sets it), so a member found long past expiry gets ONE event stamped at the real emission time — never a fabricated earlier one. A `lock-in` member
   with no readable `lock_in_entered` marker (absent / malformed payload) is **skipped and counted**, never guessed, and **stays in `lock-in` for ever**
   until someone repairs the record — that is a defect state, not a transient one: the tick reports it in ONE aggregated alarm per tick (never one per
   member per hour).
5. **Staff confirmation cannot be lost to a race — (a) is the defence; (b) is its backstop; each proven by its own RED leg — (a) against the producer, (b) against a writer that skips the intake key.**
   (a) **The producer** takes the member's claim INTAKE advisory key FIRST (`lockAndReadDeathReport(client, pariwarId, memberId)` —
   `claim/death-report-lock.ts:18-25`, `pg_advisory_xact_lock(intakeAdvisoryLockKey(...))`; safe for a member with no death report: it returns `false`),
   the same key `recordIdentityValidation` takes first (`identity-validation.ts:420-423`, header (1)), then RE-READS state and KYC under it. Add the producer
   to `death-report-lock.ts`'s header list of callers.
   (b) **`recordIdentityValidation`** decides `kyc_completed` (and its `from_state`) from the state REPLAYED after its marker is appended, not from its
   earlier state read — `deferred-work.md` `3.13-R1-W3` (Owner: row 3-14; *"decide from the replayed marker state then"*). A member stranded in
   `pending-valid` with `trustee_verified = true` has NO way out: staff get `already_verified` (`identityValidationIneligibility`, `:104-113`, the
   refusal at `:109`) and DigiLocker cannot help (`pending-kyc` only).
   ⛔ With both in place, the interleave where the tick reads `trustee_verified = false`, staff then flip it and emit no `kyc_completed`, leaving a
   verified member in `pending-valid`, is unconstructible. **(a) alone closes it** (the intake key serialises the tick and staff). **(b) alone does
   NOT:** a tick that reads `trustee_verified = false` before staff commit and appends after they commit strands the member, because
   `projectMemberState` appends at head + 1 with no expected version (`project.ts:82-88`) — so (a) is mandatory. (b) closes the order where a writer
   that does NOT take the intake key commits `lock_in_expired` between staff's state read and their marker append — unreachable through the producer
   once (a) is in place, so (b) is a backstop; its leg uses a test-only writer (Task 5.3). ⛔ A second advisory lock (the intake key is the one key; take nothing before it).
6. **The producer's treatment of overlays is DL4's answer, and every `active` reader missing an overlay filter is listed.** Whatever DL4 decides, each
   gap in the Policy-meaning table is disposed at Task 0.5 (a guard row for a missing DEATH filter, or ruled acceptable; peer-mesh's moderation gap is
   fenced by AI-7-2 and is recorded as acceptable by design, never patched), and Row 66 carries a leg for them. A member who
   is `anonymized` / `withdrawn` / any non-`lock-in` state is never a candidate (`anonymized` is a lifecycle state; erasure from `lock-in` is legal only for
   a terminated member and moves them to `anonymized` — `resolveRtbfLegality`). The restoration lock-in is a separate overlay
   (`member.restoration_discipline.*`, `restoration-discipline/status.ts:9-29`) that never uses `lock_in_entered` — the producer neither reads nor touches it.
7. **The candidate scan is safe, indexed and bounded.** It runs on the cross-tenant service login (`SERVICE_DATABASE_URL`, role `twt_service`, BYPASSRLS —
   the 3.8 scan's mechanism; locally/CI it falls back to `resolveConnectionString()`), then runs each candidate in its OWN committed `withPariwarScope` tx.
   The scan: `members WHERE state = 'lock-in'` with a `LEFT JOIN LATERAL` on that member's LATEST `lock_in_entered` (ordered by `event_version DESC`, as
   `getLockInClock` does); the days cast guarded (`payload->>'lock_in_days_at_join' ~ '^[1-9][0-9]{0,5}$'` before `::int` — a `jsonb_typeof = 'number'`
   guard is NOT enough: `15.5` or `1e12` pass it and the cast throws; anything else is returned as unreadable) so one malformed payload can never abort the
   scan; the cutoff is computed in TypeScript from the SAME `now` the shared function decides with (Task 2.1's `cutoff`), never SQL `now()`; the pre-filter `occurred_at + days ≤ now + 1 day` with **NO lower bound** (a member overdue for weeks — a cron outage, the first run — is still
   selected); members whose marker is null or unreadable are RETURNED (so TypeScript skips and counts them — an inner join would make that count
   structurally 0). The exact "due" decision is the shared function from AC2. No full-table replay. `members` has NO index on `state` today (only
   `members_pariwar_id_idx` and the `custom_fields` GIN, `schema/members.ts:162`, `:170`); `events_log` has `(stream_id, event_version)` unique,
   `(pariwar_id, stream_id, event_version)` and `(pariwar_id, occurred_at)` — none on `event_type`. The shape is chosen with `EXPLAIN` evidence (Task 4); a
   migration (next number READ LIVE; `0236` was the last on `ef148492`) adds an index ONLY if the plan needs it.
8. **It runs by itself, and a long run cannot overlap itself into harm.** A pg-boss cron registered in `apps/jobs/src/boot.ts` beside the 3.8 renewal
   registration, on its own queue name in `@twt/queue` (`QUEUE_NAMES`, `packages/queue/src/index.ts:60`), IST, cadence from env with a 5-field validation
   like `MEMBER_RENEWAL_LIFECYCLE_CRON`. The runtime follows `apps/jobs/src/scheduler/claim-correction-reminders.ts:97-130`, NOT the 3.8 wrapper: its own
   pool (the shared `pool` is `max: 2`, `boot.ts:387`), `SET LOCAL lock_timeout` / `statement_timeout` per candidate (a candidate that times out on the
   intake lock is skipped, counted and retried next tick), explicit pg-boss `expireInSeconds` / retry settings (the pg-boss defaults are a 15-minute expiry
   and 2 retries — a long first run would be retried while still running), and a wall-clock budget per tick. One candidate's failure is logged and
   skipped; it never aborts the others. Two overlapping ticks stay correct (AC4's guard under the intake lock); only their counts double.
9. **It is REACHABLE end to end, in a live-DB spec — not by seeding the event.** An `apps/api/tests/integration` spec (`enterLockIn` lives in `apps/api`,
   `vyawastha-shulk/enter-lock-in.ts`; template `claims/joining-wait-length-real-path.spec.ts` — `readyMember`, `seedLockInClause`, POST to submit / confirm,
   `requireJoiningFee`) drives BOTH joining paths: a 3.17 Submit in a fee-optional Pariwar AND a 3.6b payer's Confirm in a fee-required Pariwar → `lock-in`
   → the marker back-dated (`UPDATE events_log SET occurred_at = …`, precedent `packages/domain/tests/integration/claim/correction-closure.spec.ts:622`) → tick at real `now` → `active` (verified)
   / `pending-valid` (unverified). Then, on SEPARATE members (a withdrawn member cannot enter grace): (i) before the tick withdrawal answers 409
   `withdrawal.invalid_state`, after it the route accepts (step-up elevation via `memberAuthRepo.insertElevation`, as `withdrawal/withdrawal.spec.ts:71`);
   (ii) `is_active` / `is_valid` / `is_assignable` read through the validity service for BOTH outcomes; (iii) for the payer in the fee-required Pariwar,
   with `valid_through` back-dated (`renewal-fee-switch.spec.ts:87`), `runRenewalLifecycleTick` with an `isFeeRequired` stub (stated as a stub — the real
   reader is `createJoiningFeeRequiredReader` in `apps/jobs`) takes the member to `active-in-grace`. Existing tests that seed `lock_in_expired` by hand
   stay valid and untouched.
10. **The member's words stop being false** (3.13a-G2; 3.17 F13 / W25 — Task 6): `lock_in.rationale` and `lock_in.unlock_date_label` (and any F13 line
    PQ2 covers) are reworded in English and Hindi AFTER PQ1 and PQ2 are answered, to words true under the option the Panel chose; the words reach the
    Panel in this story's own note. ⛔ Nothing ships those words before the Panel has answered.
11. **The admin copy stops being false** (12.2 RD5 / G18 — Task 7): `NO_MEMBER_YET_STATUSES` (`apps/admin/src/modules/marketplace/derive.ts:34-39` — a
    GLOBAL constant, not per-Pariwar), `module.eligibility.noMemberYet` / `reachesNoMember` (`i18n-en.ts:109-111`), the wizard notice (`ModuleWizard.tsx:311`)
    and the detail-page warning (`ModuleDetailPage.tsx:310-312`) say what is TRUE after this story: `pending-valid` and `active` now hold members;
    `active-in-grace` and `lapsed-unpaid` hold none **in a Pariwar whose fee is optional (the shipped default — 3.17 gives such members no grace)** but CAN in
    a fee-required Pariwar — the copy is conditional, never "no member". ⚠ Do NOT simply delete the notice.
12. **Nothing in production is affected by merging** ([[project_not_in_production_merge_is_not_golive]]): go-live is a NEW roster row (Row 66 —
    `lock-in-expiry-live`; 65 was the highest on `ef148492`), not a code switch (DL5). Its legs: PQ1 ruled; PQ2's words built; each `active` reader that
    ignores an overlay guarded or ruled acceptable (AC6); the first-tick count (members overdue at go-live) and the identity-check queue's size (3.13-R1-W1)
    recorded; the device pass. ⛔ No feature flag unless DL5 is answered otherwise.
13. **The claim-side joining wait and the producer are pinned as they really relate — not as "the same day".** The claim check's first covered day
    (`claim/joining-wait.ts:50-60`, IST calendar dates; the joining day from `claims.membership-check.handlers.ts:215-231`: a payer's receipt `paidAt` or a
    strictly earlier staff bank date — `fee-bank-date-read.ts:99-109` — or a Submit-joiner's `joining_submitted` day; the length from the FIRST
    `lock_in_entered` after joining, `membership-check-read.ts:182-214`) is IST-day-granular (cover from 00:00 IST, `-527` Q2 A: *"Covered for a death from
    16 March (Submit on 1 March…) — 15 full days after the day of joining"*); the producer is instant-exact. A test pins: the producer's expiry date (IST) is
    the SAME as the claim check's first covered day for a Submit-joiner (`enterLockIn` appends `joining_submitted` and `lock_in_entered` in one tx,
    `enter-lock-in.ts:120-150`, so both carry the same `now()`), and the same or LATER for a payer (joining act `member.vyawastha_shulk_paid`, whose
    receipt commits in an EARLIER tx; a member who paid while the fee was optional joined by `joining_submitted` and is a Submit-joiner here —
    `claims.membership-check.handlers.ts:198-206`) (6.39b G17; 6.39b TR5 forbids `Date#setDate` for
    the claim's days). No code change to `joining-wait.ts`.

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Author's (engineering — an author-commit decision entry, NOT the Panel's; template §0 gate applied: each is "what the code should do" with no change to what
a person is owed — DL4 is the exception that touches what a person RECEIVES, so it is put to BigDev with the consumer list and the §0 gate re-applied):

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | Where the producer lives | **(A)** NEW `packages/domain/src/member/lock-in-expiry.ts` + NEW `apps/jobs/src/member-lock-in-expiry.ts` + its own cron. (B) a second arm inside the 3.8 renewal tick. | The 3.8 scan is receipt-based (`renewal-scheduler.ts:118-137`, `vyawastha_shulk_receipts`); a fee-optional member has NO receipt, so a lock-in member would never be a 3.8 candidate. ⚠ Architecture's SIE line puts the driver in `apps/jobs/scheduler/`; 3.8 set the `apps/jobs/src/` precedent — record the deviation in the decision entry. |
| DL2 | Cadence | **(A)** hourly IST (`10 * * * *`). (B) daily 03:00 IST like 3.8. Env override `MEMBER_LOCK_IN_EXPIRY_CRON`. | A member reading "0 days remaining" never lingers ~24 h in `lock-in`. The member flips at the time of day they joined, on the date shown; a joiner between 23:10 and 23:59 IST flips just after midnight on the NEXT IST day (feeds PQ2's "Lock-in ends on" wording). |
| DL3 | The scan | **(A)** AC7's shape: SQL pre-filters conservatively, TypeScript decides with the shared function. | SQL interval arithmetic can never disagree with the widget. |
| DL4 | A `lock-in` member under an overlay (death report, suspension, termination, `account-frozen`) | **(A)** fire regardless — expiry is a lifecycle fact — AND Row 66 holds go-live until each `active` reader missing a DEATH filter (news, surveys, 3.8 — Policy-meaning table) is guarded by its own row or ruled acceptable. (B) the producer SKIPS a member with a standing death report or a termination, re-evaluated every tick (a rejected report or a restoration lets them expire on the next tick). | (A) fixes the consumers where the defect lives — it exists for any `active` member later reported dead, so (B) only covers the slice that is in `lock-in` at expiry. (B) contains the harm inside this story but leaves the lifecycle wrong while the overlay stands and adds an overlay read with no lock (`3.13 R3-W3`: moderation writes take no advisory lock). Either way, ⛔ a moderation filter on peer-mesh or the roster — `payload.ts:61-64` (AI-7-2) forbids it. |
| DL5 | A switch | **(A)** no feature flag; go-live is Row 66. (B) a per-Pariwar switch default OFF. | OFF is exactly today's bug; a flag needs a capability-bar entry ([[feedback_story_validate_footguns]] #80) and `registry.test` pins flags off ([[project_flags_default_off_invert_for_ship_on]]). |
| DL6 | Audit | **Fact, not a choice:** the event IS the audit record (`events_log`, written by the projector). 3.8's emits write NO `audit_log` row (`renewal-scheduler.ts:189-257`); `projectMemberState` writes none. | Mirror 3.8. |
| DL7 | No readable marker | **(A)** skip, count, one aggregated alarm per tick (AC4). | The producer must not invent a clock. |
| DL8 | `3.13-R1-W3` | **(A)** build it here (AC5 (b)) — the item's owner is this row and its trigger is this story. (B) re-defer. | (B) leaves a verified member stuck for ever if the race lands. |

**Panel's (what the Trust owes a member — ONE routing note, written from `trustee-panel-routing-note-TEMPLATE.md` in its ORDER: plain-English question →
the one fact that decides it → options with an honest cost on each → evidence LAST; Hindi drafts shown to BigDev BEFORE it goes out —
[[user_bigdev_reads_hindi_member_copy]]):**

- **PQ1 — What is a member owed while their identity is still unchecked after the lock-in ends?** THE ONE FACT: *today every member stays "in lock-in" —
  covered and asked to contribute — for ever; after this story, a member who typed in their identity and whom the Trust's staff have not yet checked is,
  from the day the lock-in ends, **not covered and not asked to contribute** until staff check them — and only a staff check ends the wait. This could be
  most members (the typed-in route is open by default). DigiLocker members are unaffected.*
  **What the Panel has already been TOLD (quote verbatim in the evidence, as told — ⛔ ruled):** the 3.13 note
  (`trustee-panel-routing-note-2026-11-21-3-13-checking-a-typed-in-identity.md`, ruled as `-502`) says the coverage half in five places — Q1 B's and D's
  costs (`:71`, `:73`), Q2 A's cost (`:87`), "our reading" (`:92`) and "If nothing is decided" (`:141`: *"…once the joining lock-in can end — stops being
  covered at its end with no way to be confirmed."*); `-508` item 6 (shown, not objected to — ⛔ a ruling): *"a never-checked member ⛔ told anything new"*.
  **New to the Panel:** the donor-roster half ("not asked to contribute") — no note has told them.
  Options, each with its cost:
  (A) **As built today (the author's `VALID_STATES` mapping — CR-4.6-D7; ⛔ "as specified": FR-2 specifies only the branch) — not covered, off the roster
  until checked.** Cost: a member waits on staff speed, and only staff can end it (DigiLocker cannot); with a slow queue this is a quiet ban, and a member
  who cannot contribute cannot keep their standing. Mitigation already built: the 3.13 queue lists `lock-in` members (3.13 DL11, Row 57 note (3)), so
  staff can check them BEFORE the lock-in ends.
  (B) **Stay covered and on the roster while waiting.** Cost: a typed-in identity nobody has checked earns full cover — the point of FR-2's check is lost;
  needs `VALID_STATES` to gain `pending-valid` (moves coverage; rehashes payloads — see the warning in `payload.ts`).
  (C) **Not covered, but still asked to contribute.** Basis: Niyamavali §3.3 *"A member in lock-in remains a member and may continue to contribute"*
  (`sprint-change-proposal-2026-08-04.md:43`) and the suspended-member precedent (`is_valid: false`, `is_assignable: true`, Story 10.17). Cost: they
  contribute to a pool whose cover they do not yet have.
  ⚠ B and C each change `VALID_STATES` or `deriveIsAssignable` — both on this story's Do-not-touch list. Whichever of B / C is chosen is minted at Task 0 as
  its OWN row; this story ships A's mapping and Row 66 holds go-live until that row lands. The ruling also disposes CR-4.6-D7 (its re-trigger).
- **PQ2 — The words.** `lock_in.rationale` (*"…You'll be eligible for claim cover once the lock-in ends."*, `common.json:227`) and `lock_in.unlock_date_label`
  (*"Cover begins on"*, `:226`) promise cover a member staff may never confirm (3.13a-G2). (No decision record shows these lines were Panel-approved — the
  only hit for `lock_in.rationale` in `.decision-log.md` is `-509` item 3; `-524` item 7 had the AUTHOR reword the unpaid line. 3.13a nevertheless routed
  both these words and the coverage consequence to this note by name — keep that routing; do not call the old lines "Panel-approved".) The words MUST
  follow PQ1's answer ([[feedback_told_line_must_not_carry_panel_choice]]) — draft one English version per PQ1 option; e.g. under (A):
  *"…Your cover begins when the lock-in ends, once the Trust has checked who you are."* and *"Lock-in ends on"*; under (B) the current promise is true and
  only the label changes. Also put, as their OWN questions: (i) whether the home screen **tells** a `pending-valid` member their cover is waiting (3.13a's
  identity-check card already tells a member when staff could NOT confirm); (ii) 3.17 F13's member lines that turn false for DEFAULT (fee-optional)
  members — the `RenewalStatusWidget` lapsed line and the ₹110 forfeit lines shown to non-payers (`deferred-work.md:16128`); (iii) W25: the unpaid
  wording goes in the same note. ⚠ Copy guard: `apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts:34-36` `PROMISE_EN = /optional|eligib|cover/`,
  `PROMISE_HI` includes `कवर` and `पात्र`; `CARD_KEYS` (`:56`) can gain the LABEL only if its words are promise-free (*"Lock-in ends on"* is; the current
  Hindi label `कवरेज प्रारंभ होने की तिथि` is not); the rationale cannot join `CARD_KEYS` if it mentions cover. `lock_in.unlock_date_a11y` (*"Your lock-in
  period ends on {date}"*, `:240`) is already true — no change.
- **PQ3 — A member graced or lapsed while the fee was required, when it is made optional again** (3.17 W2 + W24: `deferred-work.md:16170-16173`,
  `:16262` — *"put it to the Panel WITH W2's `active-in-grace` half as one question… Owner: row `3-14`'s create-story."*). What do they BECOME — back to
  `active`, or stay graced/lapsed? Today the scheduler returns before every transition while the fee is optional, so nothing moves them. At Task 0.2
  BigDev may instead re-defer it with a NEW trigger (*"before the Super Admin first makes the fee required in any Pariwar"*) and the reason (no Pariwar is
  fee-required today, so nobody can be graced yet) — that is a §0-gate choice, recorded either way.

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each: build here, keep deferred with a NEW trigger, or hand to a named row — ⛔ none left pointing at "3-14 lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-12) | This story's disposition (PROPOSED) |
|---|---|---|
| `3.13a-G2` (`:16034-16042`) | The two lock-in lines promise cover | **Build** — AC10 / Task 6, after PQ1 + PQ2 |
| `3.13-R1-W3` (`:15955`) | `kyc_completed` decided from the pre-marker state read. Owner: row 3-14 | **Build** — AC5 (b), DL8 |
| `12.2-RD5` (`:1710-1711`) + `12.2 G18` (`:1730-1731`; `epics.md` 12.3 block ~7807) | Admin "no member can be in these statuses yet" copy; four eligibility statuses have no member | **Build** — AC11 / Task 7; G18's dated line: two of the four now hold members |
| `3.17` W2 (`:16170-16173`) + W24 (`:16262`) | Graced / lapsed member when the fee goes optional again | **Panel** — PQ3 (or re-defer, Task 0.2) |
| `3.17` W9 (`:16194`) | Exact-day renewal reminders never retried after a missed tick; "`active` members cannot exist until 3-14" | **Now reachable** — record the new trigger |
| `3.17` F13 (`:16128`) / W25 (`:16266`) | `RenewalStatusWidget` lapsed line, the ₹110 forfeit lines, the presenter's "never onboarded"; unpaid lock-in widget still reads "Cover begins on" | **Words** — PQ2 (ii)/(iii); a line not put to the Panel gets a Row 66 leg |
| `3.17` W8 (`:16188-16193`) | Payer's line shown to an unpaid member while loading; re-set trigger: *"the next change to the lock-in widget"* | **Trigger fires** at Task 6 — fix with the words or re-defer with a reason |
| Grace when the fee is made required (`:16123-16127`, `-515` Q3 A) | A free member is never a 3.8 candidate; one-tick compression. Owner: *"a new row or row `3-14`, BigDev's"* | **BigDev at Task 0.2** — this story does not build it; AC9's grace leg therefore uses a PAYER |
| 3.13 DL10 undo of a wrong confirmation (`:838-844`) | Trigger: *"row `3-14` (once lock-in ends, a confirmation also decides coverage)"* | **Trigger MET** — dated line; owner still BigDev's to assign |
| `CR-4.6-D7` (`:10868-10871`) | `VALID_STATES` is documented, not ratified | **Re-trigger fires** — PQ1 disposes it |
| `3.13-R1-W1` (`:15953`) | The identity-check queue's SQL is unmeasured; trigger *"before 3-14's go-live"* | **Measure** with `EXPLAIN` at Task 4; record on Row 66 |
| 6.38 code review round 2, D2 (`:2081-2085`) | Withdrawal OTP spent before a permanent refusal; "Trigger: row 3-14 landing" | **Trigger MET** — build the cheap pre-read or re-defer with a reason |
| DigiLocker after `pending-valid` (NEW) | FR-2's post-hoc DigiLocker flip is not built; only a staff check ends the wait | **New item** at Task 0.5; owner BigDev's; part of PQ1's cost |
| Admin presenter (`packages/ui/src/member-status/presenter.ts:90-95`) (NEW) | A `pending-valid` member who once paid shows as `expired-renewable` — staff told "renew" when the blocker is the identity check | **New item** at Task 0.5 (or build here if trivial — BigDev) |
| `active` readers missing an overlay filter (NEW — Policy-meaning table) | no death filter: news, surveys, 3.8; moderation-blind: all six (news by design for suspension, `audience.ts:8`; peer-mesh fenced by AI-7-2; surveys, 3.8, known-people, nominee links: no recorded design) | **DL4** + a guard row per missing DEATH filter (or ruled acceptable); each moderation gap ruled acceptable (citing its source) or given a guard row (never on peer-mesh / the roster — AI-7-2); Row 66 leg |
| Lock-in longer than the receipt (NEW) | `lock_in_days` has no upper bound (`lock-in.ts:36`); `valid_through` = payment + 1 year (`vyawastha-shulk/handlers.ts:165-166`) ⇒ in a fee-required Pariwar a lock-in ending after `valid_through + 91` goes `active` → grace → `lapsed-unpaid` on consecutive ticks with no reminders | **Record** with an owner (BigDev); not built here |
| 6.38 / 6.39b notes | "Every member stays `lock-in` today" — the joining wait reads the joining date + length, **not** state | **No code change** — AC13's leg pins the real relation |
| roster Row 57 (d) (`inventory-roster.md` ~1310) | *"⏳ OPEN — row `3-14` built (until then a check changes only the at-death half…)"* | **Dated line at landing** — read as MET at landing on `main` (Row 57 (c)'s precedent), "merged ≠ live" |
| roster Row 61 (h) (~1622) | the 3.16 member words promise deletion on withdrawal / erasure only once 3-14 makes those routes reachable | **Dated line at landing** |
| roster Row 60 notes (~1522) | *"⚠ Every member stays `lock-in` today…"* | **Dated line at landing** — the note's premise changes |
| sprint-status row comment | *"what first makes … 6.38's `left` refusal reachable"* | One leg (Task 5.4) or a dated note that it is now reachable |

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry and the routing note are committed FIRST, each alone, on this branch,
> before any code. Per [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [x] **Task 0 — Preflight and records (BEFORE any code)** (AC: 1–13)
  - [x] 0.1 `git fetch origin`; rebase onto `origin/main` if it moved; re-derive the file list, the migration high-water mark (`0236`), the next decision id (`-582` on `ef148492`) and the next roster row (66). Check `git branch --show-current` before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 Put DL1–DL8 to BigDev (recommended option first, one `AskUserQuestion` round; DL4 WITH the Policy-meaning reader table), plus BigDev's two ownership calls: PQ3 to the Panel or re-defer; "grace when the fee is made required" owner. Record the answers in the decision entry.
  - [x] 0.3 Read Niyamavali §2.1, §2.2, §3.3 at `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` and record, in the decision entry, whether the Policy-meaning sentence agrees with them (the §3.3 contribution tension is expected). Write PQ1 + PQ2 + PQ3 (if kept) as ONE routing note from the TEMPLATE (apply its §0 gate again to each question; stripped of citations, are they still the Panel's?); PQ1's evidence quotes the 3.13 note's told lines verbatim. Draft the Hindi lines (one set per PQ1 option), **show them to BigDev**, only then mark the note ready. ⛔ Do not send it — sending is BigDev's.
  - [x] 0.4 Decision entry (author-commit) carrying DL1–DL8, the Policy-meaning sentence, the DL1 path deviation, and what the Panel is asked — written FIRST, committed ALONE. Read `.decision-log.md` for the next free id live; try the write first, ask once if refused ([[project_decision_log_writes_user_inserted]]).
  - [x] 0.5 Dispose every row of "Everything this landing triggers": re-read each live `deferred-work.md` item, add a dated line with the disposition; write the three NEW items (DigiLocker after `pending-valid`; the admin presenter; lock-in longer than the receipt) with owners; mint a guard row per reader missing a DEATH filter that DL4 does not rule acceptable (news, surveys, 3.8); rule on each moderation gap, citing its source (news `audience.ts:8` covers suspension only; peer-mesh AI-7-2; the rest have no recorded design) — acceptable, or a guard row (never on peer-mesh / the roster). Mint roster **Row 66 `lock-in-expiry-live`** with AC12's legs, all OPEN. Rows 57 (d), 60, 61 (h) get a dated line **at landing**, never before ([[feedback_record_unattested_no_backfill]]). `deferred-work.md` heading for this story.
  - [x] 0.6 Add the missing **Story 3.14** block to `epics.md` (this story's ACs, summarised; a dated pointer for RD5 / G18 as 12.3 intended); cite the existing lock-in-exit text (Story 3.1 AC ~1752 `lock-in.expired`; 3.7 AC ~1941; 3.13 block ~2068-2071). Add a dated line to architecture §1.14 (~1260-1262): `active` is entered from `lock-in` on DigiLocker verified **or `trustee_verified`** (`-501` widened it; the table still says DigiLocker only). Update the ledger comment above the row.
  - [x] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; the file is ~2.7 MB — read first, guard on size). Letters are READ LIVE at landing ([[feedback_git_fetch_before_remote_reasoning]]); a peer worktree (`14-5`) sits on the same base and may write `2026-12-12*` letters.

- [x] **Task 1 — ONE definition of "when lock-in ends"** (AC: 2)
  - [x] 1.1 Export `lockInUnlockAt(enteredAt: Date, lockInDays: number): Date` from `packages/domain/src/member/lock-in.ts` (`setUTCDate` form), plus `isLockInDue(unlockAt: Date, now: Date): boolean` (`now ≥ unlockAt`); export through `member/index.ts`.
  - [x] 1.2 Re-point all three: `member-home/handlers.ts` `lockInStatus` (behaviour-preserving — the existing home tests pass unchanged), `validity-service/src/payload.ts` `projectLockInStatus` (call `member.lockInUnlockAt` — `payload.ts:10` already value-imports `member` from `@twt/domain`, no cycle; delete `addCalendarDaysLocal`, its only caller is `:215`), and the producer. `getLockInClock` / `deriveLockInClock` in `member/read.ts` stay the single reader of the marker.
  - [x] 1.3 Unit test: unlock − 1 ms / unlock / unlock + 1 ms; month and year rollover; an IST-midnight edge; under `TZ=America/New_York` the result equals `+ n × 86 400 000 ms`; the handler's `daysRemaining === 0 ⇔ isLockInDue` at the three instants.

- [x] **Task 2 — The domain core** (AC: 1, 3–7)
  - [x] 2.1 NEW `packages/domain/src/member/lock-in-expiry.ts`: `selectLockInExpiryCandidates(pool, cutoff, opts?)` (unscoped, AC7's shape; `cutoff = now + 1 day`, computed in TypeScript) + `runLockInExpiryTick(pool, now, opts?: { pariwarIds?: readonly string[]; onAfterKycRead?: (memberId: string) => Promise<void> })`. Both opts are documented TEST seams; production passes neither. `pariwarIds`: the live-DB suites run files in parallel (`pool: 'forks'`) and a cross-tenant tick would expire OTHER spec files' back-dated `lock-in` fixtures. `onAfterKycRead`: fired after the KYC read and before `projectMemberState`, so the race spec can let staff commit in between (Task 5.3). The result carries member ids per outcome: `{ expiredActive, expiredPendingValid, skippedNoClock, skippedRaced, skippedLockTimeout, skippedOverlay (DL4 = B only), failed }`.
  - [x] 2.2 Per candidate, inside `withPariwarScope` (it passes `(tx, client)`, `db.ts:164-183`): `SET LOCAL lock_timeout` → `lockAndReadDeathReport(client, pariwarId, memberId)` FIRST → `getCurrentMemberState(tx, memberId)` → if not `lock-in` return (raced) → `getLockInClock(tx, memberId, now)` → if no clock, skip + count → `isLockInDue(lockInUnlockAt(...), now)`, if not due return (not counted) → (DL4 = B only) read `getCurrentMemberModerationOverlay(tx, …)` (`member/moderation/overlay.ts:150`) under the key, and skip + count in `skippedOverlay` when `lockAndReadDeathReport` returned `true` or the overlay is `terminated` → read KYC (`getMemberKycProfile`) → `onAfterKycRead?.(memberId)` → `projectMemberState(client, { memberId, pariwarId, eventType: 'member.lock_in_expired', actorId: null, payload })`. `ZodError` = a bug (alarm); `MemberStreamConcurrencyError` = raced (skip, next tick). Any SQL that may fail inside the candidate tx recovers with `ROLLBACK TO SAVEPOINT` (3.17 R5 / R46 — a failed statement leaves 25P02 and a later COMMIT silently rolls back).
  - [x] 2.3 Export via `member/index.ts` ⇒ `@twt/domain` (jobs imports `member.runLockInExpiryTick`). ⚠ Domain can NEVER call a `@twt/contracts` helper ([[project_contracts_domain_bundle_boundary]]) and cannot import `@twt/events` (turbo cycle). ⚠ A type-only import that closes a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]) — run the unit suite, not just typecheck.
  - [x] 2.4 AC5 (b): in `member/identity-validation.ts`, decide `kyc_completed` from `marker.state` (the marker's own replay), not from the step-2 read; the marker's own `from_state` / `to_state` are built before the append and keep the step-2 state — record that in the header as known-stale audit metadata in the backstop order. Keep the intake-key-first order and every other behaviour; update its header.
  - [x] 2.5 Add the producer to `claim/death-report-lock.ts`'s header list of callers.

- [x] **Task 3 — The jobs wrapper and cron** (AC: 8)
  - [x] 3.1 NEW `apps/jobs/src/member-lock-in-expiry.ts` (thin glue: cron cadence/tz, own pool, timeouts, budget, ONE aggregated alarm per tick; no logic) + `registerMemberLockInExpiryCron`; runtime per `scheduler/claim-correction-reminders.ts:97-130`. NEW queue name `member.lock_in_expiry` in `QUEUE_NAMES` (`packages/queue/src/index.ts:60`; `queue-client.test.ts:22-25` checks uniqueness only).
  - [x] 3.2 Register in `apps/jobs/src/boot.ts` beside the 3.8 block (registration ~536-540); add the env var (beside ~215-217), the default constant, the 5-field cron validation next to the existing one (~329-333) and the boot log line (~1107).
  - [x] 3.3 One connection per candidate (the lock, the reads and the projector share one `PoolClient`); the tick's own pool keeps it off the shared `max: 2` pool ([[project_jobs_pool_two_connection_starvation]]).
  - [x] 3.4 Jobs test: the wrapper registers the cron with explicit expiry / retry options, the worker body runs a tick with an injected clock, a throwing candidate does not abort the rest, a lock-timeout candidate is skipped and counted, the alarm fires once per tick however many members have no clock.

- [x] **Task 4 — The scan's shape, with evidence** (AC: 7, 12)
  - [x] 4.1 `EXPLAIN (ANALYZE, BUFFERS)` on the candidate scan with ≥ 10k `lock-in` members and ≥ 100k events. Decide: no index / a partial index `ON members (member_id) WHERE state = 'lock-in'` / an index on the events side. Record the plan in the Debug Log.
  - [x] 4.2 If an index is needed: a migration (number READ LIVE; drizzle journal + `schema/` in step), and `schema-diff` / `migration` gates. A `WHERE` on an enum cast may not be an index qual on CI's PG 16.16 vs local 16.14 — fence with `OFFSET 0` ([[project_pg1616_leakproof_cast_index_qual]]); a single-id `IN ($1)` folds to `=` in `EXPLAIN` ([[project_explain_index_cond_single_element_trap]]).
  - [x] 4.3 Measure `3.13-R1-W1` (the identity-check queue) at the same size; record the number on Row 66.

- [x] **Task 5 — Tests** (AC: 1–9, 13) — every assertion is on THIS run's member ids (from the tick result, scoped with `pariwarIds`), never on counts across the DB.
  - [x] 5.1 Pure unit: payload parses the strict schema and `to_state` matches `kyc_verified`; `kyc_verified` is a boolean (a missing one makes the reducer return identity — the 10.19 trap); the `kyc_verified` truth table over strengths × `trustee_verified` × null row; Task 1.3's boundaries.
  - [x] 5.2 Live-DB domain spec (own fixtures; DB tests: [[index_ci_and_db_tests]]): due / one ms early; verified → `active`, unverified → `pending-valid`, and the payload's `to_state` equals the replayed state; no KYC row → `pending-valid`; **two CONCURRENT ticks (`Promise.all`) on one due member append exactly ONE event** (the mutant without the post-lock state guard appends two — a sequential "second tick" leg cannot fail, because the scan already filters `lock-in`); no marker and malformed marker each skipped + returned in `skippedNoClock` (proves the LEFT JOIN); a malformed `lock_in_days_at_join` does not abort the scan for the others; members under each overlay (death report, suspension, termination, `account-frozen` from `member/overlay.ts`) per DL4's answer; two Pariwars each in their own scope; a poisoned member does not abort the batch; `occurred_at` bracketed between DB `now()` read before and after the tick (never compared with an injected clock).
  - [x] 5.3 The race spec (AC5), deterministic, three connections, ⛔ sleeps: (1) connection C: `BEGIN; SELECT … FROM member_kyc_profiles WHERE member_id = $1 FOR UPDATE`; (2) start `recordIdentityValidation(confirmed)` on connection S — it takes the intake key, reads `lock-in`, then blocks at `markKycTrusteeVerified`; (3) poll until `pg_blocking_pids(S_pid) @> ARRAY[C_pid]`; (4) start the tick on its own pool with an `application_name`; (5) wait until the tick's backend is waiting on an `advisory` lock held by S (or the tick settles); (6) `COMMIT` C. Correct code: the tick waits for S, reads `trustee_verified = true` → its member id is in `expiredActive` (assert the id, not just the final state — the race spec runs the tick with a `lock_timeout` above the harness's longest wait, or it lands in `skippedLockTimeout`). In THIS interleave: mutant 1 (drop (a), keep (b)) still ends `active` — the tick settles before S's flip and S's post-marker replay sees `pending-valid`; mutant 2 (keep (a), revert (b)) still ends `active`; mutant 3 (both reverted) is stuck → RED. Because mutant 1 stays green here, each defence needs its OWN leg: **(a)'s leg** — the tick reads KYC (`trustee_verified = false`) and parks in `onAfterKycRead`; start S and wait until S settles OR S's backend waits on an `advisory` lock held by the tick (`pg_blocking_pids`), then release the hook (⛔ await S's commit first — under correct code that deadlocks). With (a) dropped S has committed (flip, marker, replays `lock-in`, no `kyc_completed`) and the tick then appends at head + 1 → stuck → RED (even with (b) present); with (a) in place S proceeds only after the tick commits, then sees `pending-valid` and emits `kyc_completed` → `active`. **(b)'s leg** — steps (1)–(3) as above (C holds the KYC row; S holds the intake key, has read `lock-in`, and is blocked at `markKycTrusteeVerified`); then on a FOURTH connection W the TEST itself — ⛔ NOT the producer, which under (a) blocks on S's intake key and makes this leg vacuous — runs `BEGIN` + `setPariwarScope` + `projectMemberState(W, { memberId, pariwarId, eventType: 'member.lock_in_expired', payload: { …, to_state: 'pending-valid', kyc_verified: false }, actorId: null })` + `COMMIT`, taking no advisory lock (it stands in for a future writer that skips the key); then `COMMIT` C. With (b): S's post-marker replay is `pending-valid` → `kyc_completed` → `active`. With (b) reverted: S decides from its step-2 `lock-in` → no `kyc_completed` → `pending-valid` with `trustee_verified = true` → RED. (W commits before S's marker, so the marker lands at head + 2 — no version conflict.) Say "proven RED" only for mutants actually run ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
  - [x] 5.4 The reachability spec (AC9): both joining paths; the separate-member legs (withdrawal 409 → accepted; validity reads; the payer's grace); and one leg for the 6.38 claim-door refusal of a withdrawn member, now reachable (or a dated note at Task 0.5). Validity cache: the cache is invalidated by migration `0036_member-validity-cache.sql:93-107` (an AFTER INSERT trigger on `events_log` for `member.%` deleting that member's cache rows; its comment at `:51-53` names `lock_in_expired` from the jobs pool and grants `twt_service` DELETE for it; the cache key also carries the member-stream watermark, `validity-cache/store.ts:88-95`, TTL 60 s) — architecture Cross-Cutting #18 requires it. The leg FILLS the cache before the tick (a read before), then reads after and sees the new state; a leg that reads only after is vacuous.
  - [x] 5.5 AC13's leg: a Submit-joiner — the producer's expiry IST date equals `compareDeathWithJoiningWait`'s first covered day; a payer with an earlier bank date — the producer's date is LATER. Cite `-527` Q2 A and 6.39b G17 in the test header.
  - [x] 5.6 Every new leg is run against a mutant of the code it protects; ⛔ say "proven RED" for a leg you did not mutate. Read dates from the DB, not the machine ([[project_ist_vs_utc_test_date_window]]); `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]); an assertion after a savepoint rollback cannot fail ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).

- [x] **Task 6 — The member's words** (AC: 10) — ⛔ only after PQ1 and PQ2 are answered
  - [x] 6.1 `packages/i18n/locales/{en,hi}/common.json`: `lock_in.rationale`, `lock_in.unlock_date_label` (and `lock_in.rationale_unpaid` / F13 lines if PQ2 covers them) — the words for the option the Panel chose. Hindi shown to BigDev first. `CARD_KEYS` (`fee-optional-copy-resolves.test.ts:56`) gains the label when its words are promise-free in BOTH languages (W25). Dispose 3.17 W8 (this is "the next change to the lock-in widget").
  - [x] 6.2 Mobile tests: `apps/mobile/components/lock-in/LockInClockWidget.tsx` (chooses `rationale_unpaid` vs `rationale` at `:115`) renders the new lines; ⛔ a stub that transcribes — new copy keys need a real-`t()` leg ([[feedback_stub_must_call_not_transcribe]]). Microcopy gate: "receipt", "report", "invoice" fail in copy, test ids AND comments ([[project_microcopy_gate_scans_admin_code]]).
  - [x] 6.3 Trace what Home shows once the lock-in widget self-suppresses: PRD FR-3 (`prd.md:281`) and FR-21 (`:545`) and epics 3.7 AC (~1941) say the widget becomes the "My Pool" card (FR-13) when lock-in expires — confirm it does for `active`, and record what a `pending-valid` member sees (feeds PQ2 (i)).
  - [x] 6.4 Device pass on the emulator for the changed Home screen (run it yourself — [[feedback_run_emulator_pass_without_asking]]); TalkBack is non-blocking ([[feedback_talkback_pass_non_blocking]]).

- [x] **Task 7 — The admin copy** (AC: 11)
  - [x] 7.1 `derive.ts` `NO_MEMBER_YET_STATUSES` → only the statuses that are empty in EVERY Pariwar after this story; the grace statuses get a conditional notice ("no member while this Pariwar's fee is optional"). `i18n-en.ts` `module.eligibility.noMemberYet` / `reachesNoMember`, the wizard notice and the detail-page warning: the "step that ends the lock-in period is not built yet" sentence is removed and the grace statuses explained truthfully.
  - [x] 7.2 Admin tests + the microcopy gate; `module.status.pending-valid` (`i18n-en.ts:104`, *"Lock-in over — waiting for a trustee to check identity"*) is now TRUE — leave it.

- [ ] **Task 8 — Landing and records** (AC: 12)
  - [x] 8.1 `ci:local` on a fresh container (oversubscription and machine-state reds are known: [[index_ci_and_db_tests]]); GitHub `ci.yml` on the PR tip is the judge ([[project_code_escrow_mirror_red_on_every_push]]).
  - [ ] 8.2 Land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).
  - [ ] 8.3 Records AT landing only: ledger "LANDED", row `review → done`, roster dated lines (Rows 57 (d), 60, 61 (h), 66), the deferred-work dispositions from 0.5. Row 66 stays OPEN until its legs are met — merging is not go-live.

### Review Findings

Code review round 1, 2026-12-12 — `bmad-code-review 3.14`, baseline `4dd76214` → `465f02e3`. All three layers completed (Blind Hunter, Edge Case Hunter, Acceptance Auditor); the parent re-read each location and its callers, deduplicated the waiting-card finding and verified the behavior below. **0 decision-needed, 4 patch, 0 defer, 0 dismissed.** BigDev selected option 2, **Leave as action items**. All four findings remain unchecked; no implementation patches applied. Story and sprint row `review` → `in-progress`; landing Tasks 8.2 / 8.3 remain open.

- [x] [Review][Patch] **R1-P1 (medium) — Bound the initial candidate scan, as well as candidate transactions** [`packages/domain/src/member/lock-in-expiry.ts:194`]. AC7 / AC8. `selectLockInExpiryCandidates` awaits `pool.query` before the per-candidate `SET LOCAL` timeouts and before the first budget check. `createDb` supplies a connection timeout but no query/statement timeout. A scan blocked on `members` / `events_log`, or simply running too long, can therefore outlive the 40-minute budget and 50-minute job expiry; another scheduled invocation can consume the pool's second connection and compound the stall. **Reproduced live** on the story's dedicated `twt-3-14-ci` database (:5488): hold `ACCESS EXCLUSIVE` on `members`, call the tick with `budgetMs = lockTimeoutMs = statementTimeoutMs = 30`, observe it still pending at 251 ms, then release the holder and see it complete. Temporary reproducer `/private/tmp/twt-3-14-scan-repro.ts` (not committed). Apply scan-local lock/statement bounds on its own checked-out transaction, include the remaining tick budget in its deadline, and prove a blocked scan terminates and releases its connection.
- [x] [Review][Patch] **R1-P2 (medium) — Make budget-limited retries advance past an unchanged bad prefix** [`packages/domain/src/member/lock-in-expiry.ts:207`]. AC1 / AC8; checklist family 2. The scan always orders by `member_id` (:158), and every tick starts at that same first UUID. Missing-clock, persistently failing and lock-timeout members remain candidates. If that unchanged prefix consumes the budget, every later healthy due member is placed in `unprocessed` on every tick, indefinitely. For the production bounds, 480 earlier members each waiting the 5-second lock timeout consume the full 40 minutes. **Reproduced live** with two isolated members and the elapsed-clock seam: a lower-UUID missing-clock member plus a higher-UUID healthy due member, `budgetMs: 2`, elapsed checks 0 / 1 / 2. Two successive ticks both returned the first in `skippedNoClock` and the second in `unprocessed`, with no expiry for the healthy member. This demonstrates the recurrence mechanism using a synthetic budget, not production load. Temporary reproducer as above. Preserve progress or otherwise rotate work across ticks; add a regression that keeps the same bounded budget on the second tick (the current budget test removes it).
- [x] [Review][Patch] **R1-P3 (medium) — Include a displayed waiting card in the no-retry rule** [`apps/mobile/components/identity-check/useIdentityCheckNoticeQuery.ts:71`]. Task 6 / AC10; the new helper's stated DL6 failed-read-hides discipline; checklist family 6. The new card renders cached `{ notice: null, waiting: true }`, while the retry predicate (:96–97) interprets `notice: null` as showing nothing. A failed/hung re-read retries with TanStack retaining `isSuccess: true` and the old `waiting: true`, so a member already confirmed by staff can still see the stale waiting card beyond `CALL_TIMEOUT_MS`. **Reproduced using the actual hook/component and real QueryClient:** at 15,020 ms after a hung re-read, 3 transport calls (initial success, re-read, retry), query status `success`, waiting card still visible. Temporary test `/private/tmp/twt-3-14-blind/waiting-retry.test.ts`, config beside it; run with `-t 'Blind review repro'` from `apps/mobile` (not committed). Suppress retries while either a notice or a waiting card is held, and test cached-waiting → failed/hung re-read; retain the first-read retry when neither card is held.
- [x] [Review][Patch] **R1-P4 (low) — Document the cross-tenant scan exemption's re-examination trigger** [`packages/domain/src/member/lock-in-expiry.ts:119`]. Checklist family 9 requires an explicit DELIBERATE block, its rationale and a re-examination trigger for tenant-check bypasses. The new BYPASSRLS scan explains its intent but omits the explicit block and trigger. Record that the exemption covers candidate discovery only, mutations remain scoped per member, and which change in the scan's role or data requires review. Documentation constraint gap; no tenant leakage is alleged.

Review verification (2026-12-12, unchanged implementation at `465f02e3`): **157 existing targeted tests passed** — domain arithmetic / joining-wait units 15; jobs wrapper 10; mobile cards / withdrawal / fee copy 106; live domain expiry / race 14; API real-path reachability / notice 12. Live tests used the existing dedicated `twt-3-14-ci` container (:5488), not the shared test database. The first sandboxed live attempt failed on `connect EPERM`; the authorized rerun passed. The waiting-card reproducer also passed its assertion that the defect exists (1 executed, 41 inherited tests filtered out). Scan and starvation reproducers printed the observations above. The prior full `ci:local` evidence remains the author's; the reviewer ran the targeted checks, not a new full pipeline. No source mutations or new mutation-testing claims in this review.

Load-bearing checklist audit, touched families only:

| Family | Verdict / evidence |
|---|---|
| 1 — State-machine totality / guards | covered-by-test — `lock-in-expiry.spec.ts` payload/replay agreement, early boundary, repeated tick, non-lock-in exclusion; reducer/schema unchanged |
| 2 — Concurrency / redelivery | **REAL GAP — R1-P2** for progress across bounded retries; duplicate emission and staff-confirm races covered by the live concurrent-tick leg and all three `lock-in-expiry-race.spec.ts` legs |
| 3 — Tenant / actor boundaries | covered-by-construction — internal scheduled system emitter (`actorId: null`), candidate-derived `withPariwarScope`, session-derived waiting-read IDs with explicit member/Pariwar predicates; scoped exclusion also tested |
| 4 — Event completeness | covered-by-test — exact strict payload, boolean `kyc_verified`, replay result and real emission timestamp in `lock-in-expiry.spec.ts` |
| 6 — Projection / snapshot discipline | **REAL GAP — R1-P3**; clock otherwise uses the event snapshot and the waiting read explicitly selects plaintext standing fields |
| 7 — Aggregate correctness | covered-by-construction — one member row, lateral `LIMIT 1`, each candidate classified once |
| 8 — Audit / attribution | covered-by-construction — event and projection share the candidate transaction; DL6 makes the system event the audit record |
| 9 — Deliberate bypass | **REAL GAP — R1-P4** |
| 10 — Closure honesty | covered-by-construction — equivalent mutants, initial failed checks, unrun TalkBack and incomplete landing/go-live legs disclosed; Row 66 retains successor-story gates |
| 11 — Policy meaning | covered-by-test — `-582` / `-584` state the member consequences; payload / presenter / reachability validity legs pin `pending-valid` versus `active`; Q3 reader changes belong to `3-14b`; obsolete Niyamavali disposition recorded |
| 12 — Cross-member ownership | covered-by-construction — staff backstop uses the authorized member's own marker, no new client resource ID; existing eligibility refuses already-verified members |
| 13 — Semantic accessibility | covered-by-test — waiting-card explicit accessibility, combined label and help navigation in both locales; status text uses the existing accessible renderer |

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | State today | What this story changes | What must be preserved |
|---|---|---|---|
| `packages/domain/src/member/state.ts` | Reducer; `lock_in_expired` arm branches on `kyc_verified` via `safeParse`; malformed or non-`lock-in` ⇒ identity | **NOTHING** | The arm, its totality test, the transitions table |
| `packages/domain/src/member/events.ts` / `packages/events/src/registry.ts` | `LockInExpiredPayloadSchema = { ...auditShape, kyc_verified: boolean }.strict()` | **NOTHING** | The strict schema; `kyc_verified` REQUIRED |
| `packages/domain/src/member/lock-in.ts` (UPDATE) | Policy resolution + `setLockInDaysAtJoin` | + `lockInUnlockAt`, `isLockInDue` | `resolveLockInPolicy`, the snapshot rule |
| `packages/domain/src/member/read.ts` | `getCurrentMemberState(db, id)` (150); `getLockInClock(db, id, at)` (330-348, latest marker ≤ `at`, `version DESC`); `deriveLockInClock(row)` (307, pure, reads the PAYLOAD); all take a Drizzle `Db` | **NOTHING** expected | One reader of the marker |
| `apps/api/src/modules/member-home/handlers.ts` (UPDATE) | `lockInStatus` computes `unlockDate` inline (113-118) | Calls `lockInUnlockAt` | Response shape (`MemberLockInStatusResponse`), self-suppression when not `lock-in`, fail-soft null clock, `daysRemaining` |
| `packages/validity-service/src/payload.ts` (UPDATE) | `projectLockInStatus` (208-222) + `addCalendarDaysLocal` (260-264) | Calls `member.lockInUnlockAt`; `addCalendarDaysLocal` deleted | Its output; `VALID_STATES`, `ACTIVE_STATES`, `deriveIsValid`, `deriveIsAssignable` |
| `packages/domain/src/member/lock-in-expiry.ts` (NEW) | — | The tick | — |
| `packages/domain/src/member/identity-validation.ts` (UPDATE) | Intake key first; decides `kyc_completed` from the step-2 read (488-505) | AC5 (b): decide from the replayed marker state | The lock order, the refusals, `already_verified`, every other output |
| `packages/domain/src/claim/death-report-lock.ts` (UPDATE, header only) | Lists its callers | + the producer | The function |
| `apps/jobs/src/member-lock-in-expiry.ts` (NEW) · `boot.ts` (UPDATE) · `packages/queue/src/index.ts` (UPDATE) | 3.8's registration + `claim-correction-reminders.ts`'s runtime are the templates | New cron + queue name | The 3.8 registration, its env var; its flag reader lives in the wrapper (`createJoiningFeeRequiredReader`, `member-renewal-lifecycle.ts:54`, `:121`) |
| `packages/i18n/locales/{en,hi}/common.json` · `apps/mobile/components/lock-in/LockInClockWidget.tsx` | The two promise lines | Reworded after PQ1 + PQ2 | The `lock_in.*` key set the widget reads |
| `apps/admin/src/modules/marketplace/{derive.ts,i18n-en.ts,ModuleWizard.tsx,ModuleDetailPage.tsx}` | RD5's four-status constant + copy | Task 7 | The wizard's behaviour; only the TRUTH of the copy changes |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)

- `VALID_STATES` / `ACTIVE_STATES` and `deriveIsAssignable` (`packages/validity-service/src/payload.ts`) — AI-7-2 / Story 10.17 / 10.23. If PQ1 = B or C, that is its OWN row, minted at Task 0, not a patch here. [[project_assignability_predicate_is_isvalid_only]]
- `members.state` writes: only `projectMemberState` writes it (the `0018` trigger and the `member-state-invariant` CI gate reject anything else). The producer NEVER does `.update(members).set({ state })`.
- The 3.8 renewal scheduler's behaviour (this story adds a sibling; it does not alter grace).
- `lock_in_days_at_join` mirror semantics — the producer reads the event payload.
- `claim/joining-wait.ts` — AC13 pins its relation; it does not change it.
- The `active` readers missing an overlay filter — each death-filter gap gets its own row (DL4); none is patched here. ⛔ A moderation predicate on `assignable-roster.ts`, `peer-mesh-read.ts` or the other places `payload.ts:61-64` (AI-7-2) names — ever.

### Facts already established (do not re-investigate)

- `projectMemberState(client: pg.PoolClient, { memberId, pariwarId, eventType, payload, actorId: string | null, eventId? })` (`project.ts:44-57`, `:73-76`): runs inside the caller's tx with scope set (opens nothing); throws `ZodError` on a bad payload and `MemberStreamConcurrencyError` on a unique-index race (`:105-108`); writes `events_log` + `members.state` + `member_search_projection`; NO `audit_log`. `actorId: null` is 3.8's usage (`renewal-scheduler.ts:202`, also `:240`, `:254`).
- `lock_in_entered` is emitted once per member: only `enterLockIn` (`enter-lock-in.ts:150`), under a per-member joining advisory lock, only from `pending-fee`, in the same tx as the joining event. `occurred_at` defaults to tx-start `now()`, so it is never later than the tick's `now`.
- The DigiLocker callback (`kyc.handlers.ts:257`) upserts the profile with no intake lock and no state guard; its window is the provider transaction TTL (~15 min) and only from `pending-kyc` — not a realistic 3-14 race.
- One connection per candidate suffices; the risk is pool SIZE (solved by the tick's own pool), not connection count.
- `occurred_at` of the expiry event is tx-start `now()`, which precedes the intake-lock wait — so against a lock holder whose tx BEGAN later but took the key first, `occurred_at` order on the stream can invert `event_version` order. The unbounded replay (by version) is unaffected; bounded `getMemberStateAt` readers must not assume monotonic `occurred_at`.

### Existing patterns to reuse (do not reinvent)

- **Scheduler shape:** `packages/domain/src/member/renewal-scheduler.ts` — unscoped candidate scan on the pool → per-candidate `withPariwarScope` → emit through `projectMemberState(actorId = null)` → per-candidate try/catch that logs and skips (182, 282-288). Its header explains monotonic + idempotent emits.
- **Jobs runtime:** `apps/jobs/src/scheduler/claim-correction-reminders.ts:97-130` (own pool, timeouts, budget, pg-boss options); `apps/jobs/src/member-renewal-lifecycle.ts` for the registration and env shape (default cron `'0 3 * * *'`, tz `Asia/Kolkata`, `:34-35`).
- **Lock:** `claim/death-report-lock.ts` `lockAndReadDeathReport` (intake key first; `icp-lock.ts:14-19`).
- **KYC standing:** `kyc/identity-verified.ts`; read shape in `member/identity-validation.ts` ~225-250; `markKycTrusteeVerified` (`profile-write.ts:99-115`) is the only writer of `trustee_verified`.
- **Real joining path in tests:** `apps/api/tests/integration/claims/joining-wait-length-real-path.spec.ts`; back-dating: `packages/domain/tests/integration/claim/correction-closure.spec.ts:622` (marker), `renewal-fee-switch.spec.ts:87` (`valid_through`); withdrawal: `withdrawal/withdrawal.spec.ts:71`.

### Traps recorded by earlier stories (read the story where one applies)

- **10.19:** a seed that omits `kyc_verified` leaves the member in `lock-in` and nothing fails — the reducer returns identity on a malformed payload. Assert the NEW state, not "the event was appended".
- **10.19:** the withdrawal event is `member.withdrawal_completed`; the STATE is `withdrawn`.
- **3.17 R5 / R46:** a reader that runs SQL inside a candidate tx must recover its own failure with a SAVEPOINT.
- **3.13 R3-W3:** `member/moderation/write.ts` takes no advisory lock — an overlay read in the producer (DL4 B) is unlocked; say so if B is chosen.
- **Fixtures:** every test that needs `active` today seeds the event by hand. Leave them. New specs use the producer, scoped with `pariwarIds`.

### Project Structure Notes

- Domain logic in `packages/domain/src/member/`; jobs glue in `apps/jobs/src/`; queue names in `packages/queue/src/index.ts`; domain live specs in `packages/domain/tests/integration/member/`, jobs tests in `apps/jobs/tests/`, the reachability spec in `apps/api/tests/integration/`. Domain-suite live specs cannot run the apps/api source fence ([[project_source_fence_lives_in_api_unit_suite]]).
- Prettier is not enforced — hand-format ([[project_prettier_not_enforced]]).

### Latest technical information

No new library, SDK or API version is introduced: pg-boss, Drizzle, Zod and `pg` are used exactly as `member-renewal-lifecycle.ts`, `claim-correction-reminders.ts` and `renewal-scheduler.ts` already use them. If Task 3 sets a pg-boss option neither wrapper uses, look it up in the installed version's docs then — do not guess.

### Previous-story intelligence

- **3.13a** routed `3.13a-G2` (the promise lines) here by name: *"Trigger: 3-14's create-story — reword BOTH keys in both languages and put the words to the Panel in 3-14's own note."* — and routed the coverage consequence to the same note (3.13a story ~85-87). That is PQ1, PQ2 and AC10.
- **3.17** built the fee switch and left "unreachable until 3-14" deferrals (W2, W8, W9, W24, F13, W25) and a Panel question for this create-story (PQ3).
- **3.13** wrote `isKycIdentityVerified` *for* this story, the intake-key lock order AC5 depends on, and `3.13-R1-W3` (AC5 (b)), owned by this row. `-501`'s member sentence already promises *"Once they confirm you … you become a full member when your lock-in ends"*.
- **3.8** is the scheduler template; its header records that the "SIE scheduler" was never built — this is it, for the lock-in half.
- **6.39b** built the claim-side joining wait (`-527` / `-535`) and recorded G17 (the widget date is the same as or later than the claim's first covered day) and TR5 (⛔ `Date#setDate` for the claim's days).
- **Git:** 3.18, 11b.5b, 13.3d, 12.4b touched `packages/domain/src/member` recently — none touches the lock-in path; no other branch for 3-14 exists on `origin` (checked 2026-12-12).

### References

- `_bmad-output/implementation-artifacts/sprint-status.yaml` — the comment block above `3-14-lock-in-expiry-producer` (and the block above `3-13` for *"could be most members"*).
- `_bmad-output/implementation-artifacts/deferred-work.md` — every pointer in "Everything this landing triggers".
- `_bmad-output/planning-artifacts/sprint-change-proposal-2026-11-21-registration.md` (~61-62: *"3.14 (lock-in producer) is unchanged in shape; under the switch, `lock_in_entered` comes from submission, ⛔ payment."*); `sprint-change-proposal-2026-08-04.md:43` (§3.3).
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-2 (~267-270), FR-3 (~281), FR-8, FR-12A (~415), FR-21 (~545), glossary "Pending-valid" (~131).
- `_bmad-output/planning-artifacts/architecture.md` — §1.14 (~1260-1262), "Time-driven transitions (Cross-Cutting #14 — SIE)" (~1286-1292: *"transition emission is idempotent and audit-logged"*), Cross-Cutting #18 (~1294-1297: cache invalidation on any member-state transition).
- `.decision-log.md` — `2026-11-21-482`; `2026-11-25-501` (DL4, DL11, member sentence); `-502` (3.13 Panel ruling); `-508` item 6; `2026-11-26-509` (3.13a DL12); `2026-11-27-515` Consequence 2 (grace unreachable until row 3-14); `2026-11-28-524` (fee optional from the start; items 6, 7, 10); `2026-11-28-527` Q2 A; `-535` item 5.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-21-3-13-checking-a-typed-in-identity.md` (the told lines).
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 57 (d), 60, 61 (h); Row 66 (new).
- Code: `packages/domain/src/member/{state,events,project,lock-in,read,renewal-scheduler,identity-validation}.ts`, `packages/domain/src/kyc/identity-verified.ts`, `packages/domain/src/claim/{death-report-lock,joining-wait}.ts`, `packages/validity-service/src/payload.ts`, `apps/api/src/modules/member-home/handlers.ts`, `apps/jobs/src/{member-renewal-lifecycle,boot}.ts`, `apps/jobs/src/scheduler/claim-correction-reminders.ts`.

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5 (`claude-sonnet-5-5`) — `bmad-create-story 3-14`, 2026-12-12. Validated by Claude Opus 5.5 (`claude-opus-5-5`) — `bmad-create-story validate 3.14`, 2026-12-12.

### Debug Log References

- **Task 0.1 (2026-12-12, Claude Opus 5.5 — `bmad-dev-story 3.14`):** `git fetch origin`; `origin/main` = `ef148492` (no rebase needed; branch 2 ahead). Migration high-water `0236_memorial-kinship-removals.sql`; newest decision `-581` on `origin/main`, this branch and the peer worktree `story/14-5-…` ⇒ `-582`; newest roster row 65 ⇒ 66. Ledger letters: `origin/main` has `2026-12-12c`; the peer worktree `14-5` also wrote `2026-12-12d` (this branch's create-story line is `d`, validate `e`) ⇒ this entry `f`; whichever branch lands second relabels.
- **Task 0.3 trace (Home / status for a `pending-valid` member):** `LockInClockWidget` self-suppresses outside `lock-in`; `IdentityCheckNoticeCard` shows only after a "could not confirm"; `deriveHeadlineState` (`packages/ui/src/member-status/presenter.ts`) returns `expired-renewable` ("Expired — you can renew") if ever paid, else `pending-onboarding` — and the SAME presenter renders the MEMBER's own status screen (`apps/mobile/app/(membership)`), not only staff's. ⇒ the story's NEW "admin presenter" item is member words; put to the Panel as the note's Q2 (b) (`deferred-work.md` 3.14-N3). Also: `-524` item 6 already turned off grace and reminders while the fee is optional, so `RenewalStatusWidget`'s `renewal.lapsed` line would be untrue for a payer past `valid_through` in a fee-optional Pariwar ⇒ Q2 (c2).
- **Task 0.3 Niyamavali:** §2.1 (identity verification a condition of membership), §2.2 (lock-in locks beneficiary eligibility), §3.3 (*"A member in lock-in remains a member and may continue to contribute"*) read at `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`. BigDev, mid-task: *"niyamawali sections are out dated"* ⇒ ⛔ relied on anywhere (the note's Q1 C stands on the suspended-member precedent only).
- **Task 1 (2026-12-12):** `lockInUnlockAt` / `isLockInDue` in `member/lock-in.ts`; the widget's figures moved into an exported `lockInClockFigures` (handlers.ts) so the AC2 pin runs through the handler's own arithmetic; `projectLockInStatus` calls the shared function, `addCalendarDaysLocal` deleted. Unit: 13 + 7 green; **proven RED** — the `ceil` → `floor` mutant of the widget's day count fails 2 legs of `member-home-lock-in-figures.test.ts` (run, then restored). The TZ leg proves the zone is in effect (the old local `setDate` form is 1 h short across the 8 March 2026 US DST change on that host). ⏳ The live `member-home/lock-in-status.spec.ts` not yet re-run (Task 1.2's "existing home tests pass unchanged").
- **Task 2 (code, ⏳ unproven):** `member/lock-in-expiry.ts` written per the header's order; `identity-validation.ts` (7) decides from `marker.state`; `death-report-lock.ts` header lists the tick. Typecheck clean; domain unit suite 1496/1496 (`tests/member`, `tests/kyc`, `tests/claim`); gates `member-state`, `domain-invariants`, `access-wrapper`, `kyc-provider` pass. ⛔ Ticked — its live legs (Task 5.2 / 5.3) have not run.
- **Task 3:** `apps/jobs/src/member-lock-in-expiry.ts` + `boot.ts` (own `max: 2` pool, env `MEMBER_LOCK_IN_EXPIRY_CRON` with the 5-field check, registration after 3.8's, both shutdown paths, boot log) + `QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY`. pg-boss options are the names the claim-correction sweep already uses (`expireInSeconds`, `retryLimit`) — ⛔ new API. Wrapper unit test 10/10 (registration with the stated expiry and `retryLimit: 0`, the clock and bounds reaching the tick, one alarm per kind). ⏳ 3.4's "a throwing candidate does not abort the rest / a lock-timeout candidate is skipped and counted" are domain behaviours — their legs are in the live domain spec (not yet run).
- **Task 7:** `NO_MEMBER_YET_STATUSES` → `GRACE_ONLY_WHEN_FEE_REQUIRED_STATUSES` (`active-in-grace`, `lapsed-unpaid`); `reachesNoMemberYet` → `reachesNoMemberWhileFeeOptional`; the two copy keys renamed and reworded conditionally ("may hold no member" / "may reach no member" while the fee is optional — a member graced while it was required stays, 3.17 W2); wizard + detail page + their tests. Admin 130/130 on the three files; microcopy gate passes; `module.status.pending-valid` left as is (now true).
- **The word "cover" (2026-12-12, after Task 0):** BigDev asked to replace "cover/coverage" in member words; *"Not Trust's support … colleague support"*. Decision `-583` (`c98b24c8`, alone) amends `-582` item 10 by name; the note (`69e91415`) now suggests *"your colleagues' support"* / *"साथियों का सहयोग"*, *"पहचान की पुष्टि"* for the identity step, and a new Q2 (d) — eight more member lines that say "cover" (renewal lapsed + date label, suspended / ended status sentences, four retirement lines). BigDev read every Hindi line (*"All eight OK"*). Task 6.1's key list grows by these eight if the Panel accepts them.
- **Test database (2026-12-12):** BigDev: *"use dedicated conatiner"* — `twt-3-14-pg` (`postgres:16.16-alpine`, :5487), 236 migrations, 0 `clause_versions`. Existing specs re-run there first: domain identity-validation ×3 (59) and apps/api `member-home` + `identity-checks` (107) — green, so Task 1.2 holds (the Home tests pass unchanged).
- **Task 5.2** `packages/domain/tests/integration/member/lock-in-expiry.spec.ts` — 11 legs, stable 3×. **Proven RED** (each mutant run, restored): M1 no post-lock state guard → the concurrent leg; M2 KYC fails open → 9 legs; M3 a 60-day lower bound → the overdue leg; M4 inner join → the no-marker leg; M5 unguarded `::int` → the malformed leg; M6 `>` for `>=` → the not-early leg; M7 no intake lock → the concurrent + lock-timeout legs; M8 budget ignored → the budget leg. ⚠ The first concurrent leg was FLAKY (a second tick could scan after the first committed — then M1 is caught by luck); rewritten deterministic: a holder takes the intake key, both ticks are seen queued in `pg_locks`, then released. M3 / M4 were first written as invalid SQL (every leg failed — ⛔ evidence) and re-run as valid mutants.
- **Task 5.3** `lock-in-expiry-race.spec.ts` — 3 legs, ordering by observed DB facts only (`pg_blocking_pids`, a settled promise). **Proven RED:** drop (a) → leg (a) (and leg 1 — but there by the harness wait timing out, since the tick never queues behind staff: a weaker failure than a state assertion); revert (b) → leg (b) only; both → all three. As the story predicted, leg 1 alone does not separate the defences.
- **Task 5.4** `apps/api/tests/integration/member-lifecycle/lock-in-expiry-reachability.spec.ts` — 4 legs, real Submit and real payer Confirm → real tick. The validity leg reads before the tick (the cache holds 6 rows after the run). ⚠ Disabling `0036`'s trigger leaves it GREEN — an EQUIVALENT mutant: the cache key carries the member-stream watermark (`validity-cache/store.ts` `resolveCacheKey`), so a new event is a miss without the trigger; ⛔ "proven RED" for that leg. The 6.38 `left` refusal is a leg (resolveClaimIntakeDoor after a real withdrawal).
- **Task 5.5** `tests/member/lock-in-expiry-vs-joining-wait.test.ts` — 7 legs (also under `TZ=America/New_York` and `Asia/Kolkata`). **Proven RED:** the local-`setDate` form under New York fails 6 legs across both files.
- **Task 4 (EXPLAIN, 2026-12-12, PG 16.16, seeded Pariwar `99999999-1414-…-014`: 10 000 `lock-in` + 10 000 `active` members, 102 829 events, ANALYZEd):** the scan = `Index Scan using members_pkey` (filter `state = 'lock-in'`, 10 237 rows) + per member a `Bitmap Index Scan on events_log_stream_id_event_version_uq` (≈4 rows, LIMIT 1). **jit=off: 45 ms** (members 6 ms); with JIT (cost 245 925 > `jit_above_cost`) 571 ms, of which 162 ms is JIT. Scoped to one Pariwar: 42 ms. ⇒ **⛔ index, ⛔ migration** (an hourly tick; linear in members). **3.13-R1-W1** (`listIdentityCheckQueuePage`, 10 000 typed-in unverified members with postings): whole Pariwar 97–111 ms per page (159 ms cold), one district ≈ 50 ms. The measurement harness was a temporary file, deleted (never committed).
- **The Panel ruled (2026-12-12, `-584`, DR + KB):** *"Q1 A, Q2 (a) suggestion ok, (b) A, (c) suggestion is ok, (d) suggestion is fine. Q3 A"*. Task 6 unblocked; Q3 A → new row `3-14b` (⛔ built here).
- **Task 6.1 / 6.2 (2026-12-12, `efe7b865`):** (a) `lock_in.unlock_date_label` / `lock_in.rationale` (en + hi, ruled); the label joins `CARD_KEYS`; ⛔ explanation line until the fee read SUCCEEDS (`-582` item 9 — 3.17 W8; the 3.17 I1 leg rewritten as an expected edit). (b) A: a REQUIRED `waiting` boolean on `GET /member/identity-check-notice` (`readMemberIdentityConfirmationWaiting` — `members.state` pre-check, then the replay, DL4's `identityValidationIneligibility` on plaintext KYC columns only, ⛔ a standing death report; asked only when there is no notice) and the waiting card (DL10 one-button shape, the ruled title + the `-508` how line + "Ask for help"); the status line via the validity flag `identity_confirmation_pending` (appended LAST; ⛔ change to `isValid` / `isAssignable` / `isActive`) → the presenter's new `awaiting-identity-confirmation` headline (after terminated / suspended; "info"), the literal pinned equal in `apps/api` (lockstep test). (c1) the never-paid leaving words (`ack_body_unpaid`, `confirm_body_unpaid`), shown only once the fee read says `paid: false` — while loading / failed today's words (the author's choice for an unruled state: a consent screen never hides a loss; cost: a never-paid member on a failed read sees the ₹110 line). (c2) the renewal card only once the fee read says `feeOptional: false`. (d) eight lines reworded; ⛔ "cover" / "कवर" left in the member catalogue. **Proven RED** (each mutant run, restored): waiting-read death check → the dead-member leg; eligibility → the removed / confirmed legs; renewal fee gate; withdrawal (two directions); the lock-in old I1 rule; the presenter arm; the service flag; the card ignoring `waiting`. ⚠ EQUIVALENT (kept as defence in depth, ⛔ "proven"): dropping the waiting read's replayed-state check — the `members.state` pre-check answers first and the projector writes both in one transaction. Expected edits to existing tests: the three API specs' notice bodies gain `waiting: false`; the contract test bases; the 3.13a approved-key set gains the ruled title; `death-report-refusal-announcements` mocks `useQuery`.
- **Task 6.3 (trace):** for an `active` member the lock-in card self-suppresses and "My Pool" (`ActiveContributionCard`) shows once they are assigned to a pool (it self-suppresses unless active + assigned — seen on the device for an unassigned active member: no card); a `pending-valid` member now sees the waiting card (Q2 (b) A) and "पहचान की पुष्टि बाकी है" on their status screen.
- **Task 6.4 — device pass (2026-12-12, Android emulator `Pixel_9`, the installed dev client, JS from this branch's Metro — bundle proven by grep: `identity-check-waiting-card` 1, `awaiting-identity-confirmation` 4, `identity_confirmation_pending` 2; API on the story's container :5487; members signed up through the real routes, their states seeded by a temporary untracked `apps/api` script (deleted) and moved by the REAL tick — `expiredActive` [143], `expiredPendingValid` [142], 141 left in lock-in; Hindi, font scale 1.0):** (1) `pending-valid` (…142): Home shows the waiting card — *"पहचान की पुष्टि के बाद आपके परिवार को साथियों का सहयोग मिल सकेगा"*, the 26 Nov how line, *"मदद माँगें"*; ⛔ lock-in card. Status screen: headline *"पहचान की पुष्टि बाकी है"*; the retirement card *"सेवानिवृत्ति के बाद सहयोग" / "…उपलब्ध नहीं है।"*. (2) `lock-in`, never paid (…141): *"12 दिन शेष"*, *"लॉक-इन अवधि समाप्त होने की तिथि 24 दिसंबर 2026"*, the never-paid line; ⛔ waiting card. (3) `active`, never paid (…143): ⛔ lock-in card, ⛔ waiting card, ⛔ My Pool card (unassigned), ⛔ renewal card; "TWT छोड़ें" → the explanation WITHOUT the ₹110 bullet; the confirm screen reads BigDev's line verbatim. Not run: TalkBack (non-blocking, `-568`), English on the device (covered by the real-`t()` unit legs), a fee-REQUIRED Pariwar's renewal card on the device (unit legs only), confirming a withdrawal. Observed, ⛔ caused here: the status screen shows TWO headers ("(membership)" over "index") — layout files this story did not touch. Teardown: emulator killed (font scale 1.0 unchanged), API + Metro stopped, the seed script deleted; the git-ignored `.env` copies stay in the worktree.
- **Task 8.1 — `ci:local` (2026-12-12), two runs, both recorded:** (1) on `efe7b865`, a FRESH `postgres:16.16-alpine` (`twt-3-14-ci`, :5488, 236 migrations): **39/42** — RED `lint` (an unused `DAY_MS` in the new reachability spec), `friction-budget` (no Story 3.14 disposition — the gate diffs COMMITTED history), `test (unit)` (2 legs of `field-worker-people-render.test.ts` [hi] read the page while still loading under load — a file this story does not touch; 36/36 on three solo runs). Fixed in `bbb6a3d9` (the constant removed; a "Story 3.14 disposition" block — words only, ⛔ new friction). (2) on `bbb6a3d9`, the container REBUILT fresh: **42/42 green** (mobile 3540, admin 2796, jobs/domain/api unit green; integration-tests green). ⚠ A red run then a green re-run: the field-worker timing red is ⛔ proven to be load — recorded as seen.
- **Code review round 1 fixes (2026-12-12, `bmad-dev-story 3.14`, review continuation; code `d2d082b8`, records `e6c67638` committed the review's own records first).** Red first on the story's container :5487, then green, then a mutant per new leg (each reverted; `diff` against the backup clean):
  - **R1-P1** — two live legs in `lock-in-expiry.spec.ts` hold `ACCESS EXCLUSIVE` on `members` (≤ 1.5 s; ⛔ DDL) and tick on their OWN `max: 2` pool: (i) 100 ms lock / statement bounds, 60 s budget ⇒ rejected 55P03 / 57014 inside the window, ⛔ client checked out, ⛔ waiter, and the same pool serves the next tick; (ii) 30 s bounds, a 150 ms budget ⇒ rejected inside the window (the budget caps the scan). RED before the fix: both `pending` at 1.5 s (the reviewer's reproduction). Mutants: the scan's two `SET LOCAL` removed ⇒ (i) and (ii) RED; the budget cap removed ⇒ (ii) RED; the `release()` on the error path removed ⇒ (i) and (ii) RED.
  - **R1-P2** — live leg: a lower-UUID no-marker member and a higher-UUID due member, the SAME 5 s budget on each tick with a clock that reads 0 then 10 s: tick 1 ⇒ `skippedNoClock [bad]`, `unprocessed [good]`, `resumeAfter = bad`; the control without the resume point starves `good` again; tick 2 from `resumeAfter` ⇒ `good` → `pending-valid` (replayed and cached), `bad` wrapped to `unprocessed`. The existing budget leg now expects the FIRST candidate to start (progress is guaranteed each tick) and `resumeAfter` null after a full pass. ⚠ Its `budgetMs: 1` + `t++` clock became a 5 s budget + jumping clock: the budget now caps the scan's bounds in REAL ms, so a 1 ms budget would time the scan out. Mutants: `startAfter` ignored ⇒ the R1-P2 leg RED; the budget checked before the first candidate ⇒ both budget legs RED; `resumeAfter` always null ⇒ both RED. Pure unit `lock-in-expiry-ring-order.test.ts` (6; written after the fix — ⛔ claimed red-first). Jobs wrapper: two legs (the registered worker carries `resumeAfter` into the next `startAfter`, a full pass starts over; a throwing tick leaves the point where it was) — RED before, green after; mutants (⛔ write-back; ⛔ holder in `register`; write-back before the tick) each RED.
  - **R1-P3** — three legs in `identity-check-notice-card.test.ts` on the real `QueryClient`: a failed re-read while the waiting card is held hides it and is ⛔ retried (2 calls); a HUNG re-read hides it at `CALL_TIMEOUT_MS` (control 5 ms short: still shown) with ⛔ retry; control: a failed FIRST read is still retried once and shows the card. RED before (3 calls / status `success` past the bound — the reviewer's reproduction); mutant "the rule reads `notice` alone" ⇒ both defect legs RED.
  - **R1-P4** — documentation only (the scan's JSDoc): no test.
  - Verification: domain live specs 17/17 (expiry 14 + race 3); API reachability 4/4; domain `tests/member` 452/452; jobs 2480 passed / 10 skipped — four files errored at load with *"The server does not support SSL connections"* (they build their own pools from the URL; mine lacked `?sslmode=disable`) and passed 115/115 re-run with it; mobile card file 44/44; lint + typecheck clean in domain, jobs, mobile.
  - **`ci:local` on `d2d082b8`** (the story's `twt-3-14-ci` container REBUILT fresh, :5488): **41/42** — every gate, lint, typecheck, build, `friction-budget` and `integration-tests` green; RED `test (unit)`: ONE admin leg, `ground-inspection-discrepancy.test.tsx` "the completion SEEDS the result…", *"Test timed out in 5000ms"* under the full run's load (admin collect 561 s). A file this story does not touch and the fix commit touches no admin code; **37/37 on three solo runs**. Recorded as seen — ⛔ claimed green; GitHub `ci.yml` on the PR tip stays the judge.
- **Status → review again (2026-12-12, after review round 1's fixes).** All four action items checked; 8.2 / 8.3 still wait for the re-review and BigDev's word. Nothing is pushed.
- **Status → review (2026-12-12).** Tasks 0–7 and 8.1 done; **8.2 / 8.3 (push, PR, land by fast-forward, LANDED records) wait for code review and BigDev's word** — as Story 13.4 did, the row stays `review` until the fast-forward. Nothing is pushed.

### Completion Notes List

- ✅ Resolved review finding [medium] R1-P1: the candidate scan runs on its own checked-out `BEGIN READ ONLY` transaction with `SET LOCAL lock_timeout` / `statement_timeout`, each capped by the tick budget; a bound reached throws (the job fails, the next hourly tick runs) after a ROLLBACK and the connection's release (destroyed if the ROLLBACK itself fails). `selectLockInExpiryCandidates` takes the two bounds as options (defaults 5 s / 30 s).
- ✅ Resolved review finding [medium] R1-P2: candidates are a ring by `member_id`; a tick starts after `startAfter` (the previous tick's `resumeAfter`: the last candidate started when the budget left some unprocessed, else null) and the first candidate always starts, so every tick advances. The jobs worker keeps the point in process memory (one holder per `registerMemberLockInExpiryCron`); a restart starts from the lowest id — at most one budget-limited tick of order. ⚠ `budgetMs` is now validated as a positive integer.
- ✅ Resolved review finding [medium] R1-P3: the identity-check read's retry rule asks whether a card is HELD — a notice, or `waiting: true` — so a failed or hung re-read hides the waiting card within `CALL_TIMEOUT_MS`; the first-read retry stays when nothing is held.
- ✅ Resolved review finding [low] R1-P4: a DELIBERATE (checklist family 9) block on the scan: candidate discovery only (ids + the marker's clock, ⛔ write), every mutation in the candidate's own `withPariwarScope`; re-examine on a joined tenant table or personal field, a write, a request-path caller, per-candidate work leaving its own scope, or the service login's posture (roster Row 26 — a non-BYPASSRLS login reads no members and reports 0 SILENTLY).
- Ultimate context engine analysis completed — comprehensive developer guide created. Status `ready-for-dev` means the story is READY TO START at **Task 0**, not that it may skip it: PQ1–PQ3 (Panel / BigDev) and DL1–DL8 (BigDev) are open and Task 6 is gated on PQ1 + PQ2.

### File List

Task 0 (records):
- `.decision-log.md` — Decision `2026-12-12-582` (commit `ab87d1e3`, alone)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-when-the-lock-in-ends.md` — NEW (commit `cb9b4e1d`, alone)
- `_bmad-output/implementation-artifacts/deferred-work.md` — 16 dated dispositions; new section 3.14-N1…N5
- `docs/launch-gate-inventory/inventory-roster.md` — Row 66 `lock-in-expiry-live`
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledger `2026-12-12f`; row 3-14 → in-progress; new rows `3-14a`, `3-17a`
- `_bmad-output/planning-artifacts/epics.md` — Story 3.14 block
- `_bmad-output/planning-artifacts/architecture.md` — §1.14 dated line
- `_bmad-output/implementation-artifacts/3-14-lock-in-expiry-producer.md` — this file
- `.decision-log.md` — Decisions `2026-12-12-583` (`c98b24c8`, alone) and `2026-12-12-584` (`809d60a4`, alone)

Code and tests (Tasks 1–7):
- `apps/admin/src/modules/marketplace/ModuleDetailPage.tsx` — modified
- `apps/admin/src/modules/marketplace/ModuleWizard.tsx` — modified
- `apps/admin/src/modules/marketplace/derive.ts` — modified
- `apps/admin/src/modules/marketplace/i18n-en.ts` — modified
- `apps/admin/src/modules/member-status/i18n-en.ts` — modified
- `apps/admin/tests/marketplace-derive.test.ts` — modified
- `apps/admin/tests/module-detail.test.tsx` — modified
- `apps/admin/tests/module-wizard.test.tsx` — modified
- `apps/api/src/modules/member-home/handlers.ts` — modified
- `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts` — modified
- `apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts` — modified
- `apps/api/tests/integration/member-home/identity-check-notice.spec.ts` — modified
- `apps/api/tests/integration/member-lifecycle/lock-in-expiry-reachability.spec.ts` — NEW
- `apps/api/tests/unit/identity-confirmation-flag-lockstep.test.ts` — NEW
- `apps/api/tests/unit/member-home-lock-in-figures.test.ts` — NEW
- `apps/jobs/src/boot.ts` — modified
- `apps/jobs/src/member-lock-in-expiry.ts` — NEW
- `apps/jobs/tests/member-lock-in-expiry.test.ts` — NEW
- `apps/mobile/app/(withdrawal)/index.tsx` — modified
- `apps/mobile/components/identity-check/IdentityCheckNoticeCard.tsx` — modified
- `apps/mobile/components/identity-check/useIdentityCheckNoticeQuery.ts` — modified
- `apps/mobile/components/lock-in/LockInClockWidget.tsx` — modified
- `apps/mobile/components/renewal/RenewalStatusWidget.tsx` — modified
- `apps/mobile/tests/unit/death-report-refusal-announcements.test.ts` — modified
- `apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts` — modified
- `apps/mobile/tests/unit/identity-check-notice-card.test.ts` — modified
- `apps/mobile/tests/unit/identity-check-notice-copy.test.ts` — modified
- `apps/mobile/tests/unit/joining-fee-home-card.test.ts` — modified
- `apps/mobile/tests/unit/renewal-status-widget.test.ts` — NEW
- `apps/mobile/tests/unit/withdrawal-unpaid-words.test.ts` — NEW
- `packages/contracts/src/members/identity-check-notice.ts` — modified
- `packages/contracts/tests/members-identity-check-notice.test.ts` — modified
- `packages/domain/src/claim/death-report-lock.ts` — modified
- `packages/domain/src/member/identity-validation.ts` — modified
- `packages/domain/src/member/index.ts` — modified
- `packages/domain/src/member/lock-in-expiry.ts` — NEW
- `packages/domain/src/member/lock-in.ts` — modified
- `packages/domain/tests/integration/member/lock-in-expiry-race.spec.ts` — NEW
- `packages/domain/tests/integration/member/lock-in-expiry.spec.ts` — NEW
- `packages/domain/tests/member/lock-in-expiry-vs-joining-wait.test.ts` — NEW
- `packages/domain/tests/member/lock-in-unlock.test.ts` — NEW
- `packages/i18n/locales/en/common.json` — modified
- `packages/i18n/locales/hi/common.json` — modified
- `packages/queue/src/index.ts` — modified
- `packages/ui/src/member-status/i18n-keys.ts` — modified
- `packages/ui/src/member-status/index.ts` — modified
- `packages/ui/src/member-status/presenter.ts` — modified
- `packages/ui/src/member-status/view-model.ts` — modified
- `packages/ui/tests/member-status/presenter.test.ts` — modified
- `packages/validity-service/src/index.ts` — modified
- `packages/validity-service/src/payload.ts` — modified
- `packages/validity-service/tests/payload.test.ts` — modified

Code review round 1 fixes (`d2d082b8`):
- `packages/domain/src/member/lock-in-expiry.ts` — modified (R1-P1, R1-P2, R1-P4)
- `packages/domain/tests/integration/member/lock-in-expiry.spec.ts` — modified (R1-P1 ×2, R1-P2, the budget leg)
- `packages/domain/tests/member/lock-in-expiry-ring-order.test.ts` — NEW (R1-P2)
- `apps/jobs/src/member-lock-in-expiry.ts` — modified (R1-P2 resume point)
- `apps/jobs/tests/member-lock-in-expiry.test.ts` — modified (R1-P2 ×2)
- `apps/mobile/components/identity-check/useIdentityCheckNoticeQuery.ts` — modified (R1-P3)
- `apps/mobile/tests/unit/identity-check-notice-card.test.ts` — modified (R1-P3 ×3)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — ledger `2026-12-12i` (the review's), `2026-12-12j`; row in-progress → review

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-12 | v1.0 | Created by `bmad-create-story 3-14` from the row's ledger comment, the 2026-10-31 deferred-work trace, the 3.13 / 3.13a / 3.17 hand-offs and a fresh read of the reducer, projector, 3.8 scheduler, the validity payload and the identity-validation lock order. Row `backlog → ready-for-dev`. ⛔ No code. |
| 2026-12-12 | v1.1 | Validated (`bmad-create-story validate 3.14`; three read-only verifiers — code as built / governance / premises and test design — at `ef148492`); all 29 findings applied on BigDev's "all". Main changes: the `active` readers missing an overlay filter (news, surveys and 3.8 have no death filter; peer-mesh's moderation gap is fenced by AI-7-2) and DL4 re-put; `3.13-R1-W3` built here (AC5 (b), DL8 — a backstop: the intake lock (a) is the defence, since the projector appends at head + 1 with no expected version); a three-connection race design with a leg per defence and an `onAfterKycRead` test seam; PQ3 (3.17 W2 + W24); DigiLocker cannot end `pending-valid`; the third unlock-arithmetic copy (`projectLockInStatus`) and the `setUTCDate` form; AC13 (claim-side joining wait: same day for Submit-joiners, same or later for payers); AC7's scan (no lower bound, guarded cast, LEFT JOIN LATERAL); the `pariwarIds` test seam; PQ1 relabelled (as built, CR-4.6-D7) with the 3.13 note's told lines; PQ2 per PQ1 option, staff wording, the copy-guard collision; Row 66; `-526` → `-515` / `-524`; the triggers table completed; the `claim-correction-reminders` runtime; open items answered as facts. ⛔ No code. |
| 2026-12-12 | v1.2 | `bmad-dev-story 3.14` — Task 0 done (records only, ⛔ code): BigDev's answers (all as recommended; DL4 A; PQ3 re-deferred; new rows `3-14a` (death filter for news, surveys, 3.8) and `3-17a` (grace when the fee is made required); the moderation gaps to the Panel as the note's Q3); Decision `-582` and the routing note committed alone; Task 0.5 dispositions, roster Row 66, `epics.md` block, architecture dated line, ledger `2026-12-12f`. Row `ready-for-dev → in-progress`. ⚠ AC text is unchanged; where Task 0 moved scope (PQ2 (i) is member words, the note's Q3 is new, W8 is built in Task 6.1 per `-582` item 9) the decision entry and `deferred-work.md` are the record. |
| 2026-12-12 | v1.3 | `bmad-dev-story 3.14` — Tasks 1–7 built and proven on the story's own container (BigDev: *"use dedicated conatiner"*): the shared unlock function, the domain tick + live / race / reachability / AC13 specs (mutants run per leg), the jobs cron, the admin grace copy; "cover" replaced by colleagues' support (`-583`); the Panel RULED the note (`-584`: Q1 A, Q2 as suggested with (b) A, Q3 A → new row `3-14b`); Task 6 built (the ruled words, the waiting card + `waiting`, the status line, the never-paid leaving words, no renewal card while the fee is optional, eight "cover" lines) and the Android device pass run; EXPLAIN — ⛔ index. Status `in-progress → review`; Task 8 (`ci:local` recorded, landing) stays open until landing, as 13.4 did. |
| 2026-12-12 | v1.5 | `bmad-dev-story 3.14` (review continuation) — addressed code review findings, 4 items resolved: R1-P1 the scan bounded on its own READ ONLY tx (timeouts capped by the budget, connection released); R1-P2 ring order with `startAfter` / `resumeAfter` kept by the jobs worker, the first candidate always starts; R1-P3 the waiting card held ⇒ ⛔ retry; R1-P4 the scan's DELIBERATE block. Red-first legs + mutants (domain live, jobs, mobile); `ci:local` 41/42 (one admin load-timing red, 37/37 solo). Code `d2d082b8`. Status in-progress → review. |
| 2026-12-12 | v1.4 | `bmad-code-review 3.14`, round 1 at `465f02e3`: three layers completed; 0 decision-needed, 4 patch (scan bounds, retry progress, stale waiting card, tenant-exemption documentation), 0 defer, 0 dismissed. Findings and invariant verdicts recorded; 157 targeted existing tests green, live scan / starvation and real QueryClient waiting-card reproductions confirmed. BigDev chose option 2, Leave as action items: all four remain unchecked, no implementation patches; story and sprint row review → in-progress. |
