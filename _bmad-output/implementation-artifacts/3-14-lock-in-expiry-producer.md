# Story 3.14: Lock-in Expiry Producer — A Member's Lock-in Ends on Its Day `[PRIMITIVE]`

Status: ready-for-dev

<!-- Created by `bmad-create-story 3-14` on 2026-12-12, on `story/3-14-lock-in-expiry-producer` (own worktree, from `origin/main` `ef148492`).
     ⚠ `epics.md` has NO Story 3.14 section (12.3's Task 0.4 recorded this). The row was minted by the sprint change proposal
     `2026-11-21-registration` (author-commit `2026-11-21-482`) and its scope lives in the `sprint-status.yaml` comment above the row,
     `deferred-work.md` "Deferred from: BigDev's question while preparing Story 6.38's routing note" (2026-10-31) and the items listed in
     "Everything this landing triggers" below. Task 0.6 adds the missing `epics.md` block. -->

## Story

As a member whose lock-in days have run out,
I want the Trust's system to end my lock-in on the day it is due — to `active` if my identity is verified, to `pending-valid` if it is not —
so that renewal, withdrawal, my cover and every screen that reads "active" start meaning something, and so that a member never stays "in lock-in" for ever.

## Why this exists (the observed gap — read it before anything else)

Nothing in production code emits `member.lock_in_expired`. `lock-in` leaves ONLY on that event (`packages/domain/src/member/state.ts`, the
`member.lock_in_expired` arm). So today **no member ever becomes `active` or `pending-valid`**; `is_active` is never true; the 3.8 renewal scheduler
fires grace only from `active`, so grace never starts; withdrawal is allowed only from `active` / `active-in-grace` / `lapsed-unpaid`, so nobody can
withdraw; erasure-after-withdrawal is unreachable; staff's identity confirmation (3.13) changes only the after-death half. Every live-DB fixture that
needs `active` seeds the event by hand — which is why no test shows the gap. [[project_lock_in_never_ends_no_active_members]]
(Traced 2026-10-31 at `01062c51`; re-verified in this create-story on `ef148492`: the only `lock_in_expired` occurrences outside tests are the event
registry, the payload schema and the reducer arm.)

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **changes who is covered and who may contribute**. It adds the first real exit from `lock-in`, and for an unverified member that exit is
`pending-valid` — a state that is **not in `VALID_STATES`** (`packages/validity-service/src/payload.ts:68`). Traced in this create-story:

- `is_valid` = `VALID_STATES.includes(state) && not moderated && not in a restoration lock-in`. `VALID_STATES` = `lock-in`, `active`, `active-in-grace`.
  So a member who typed in their identity (`self_declared` / `documents_uploaded`) and whom staff have **not** checked goes from `is_valid: true`
  (in `lock-in`) to **`is_valid: false`** the day their lock-in ends.
- `is_assignable` (the donor roster, `apps/jobs/src/assignable-roster.ts`) = `VALID_STATES.includes(state) && not terminated`
  (`deriveIsAssignable`, same file). So the same member also **leaves the donor roster** — and pool assignment is the ONLY contribution path
  (Story 7.6, fenced by 8.10). They cannot be asked to contribute until staff check them. This is exactly the shape of the Story 10.10 defect the
  AI-10-1 rule exists for (a one-line predicate that quietly became a permanent ban).
- A member whose identity is verified (DigiLocker `aadhaar_kyc`, or `trustee_verified = true`) goes to `active`: still valid, still assignable,
  now `is_active` (`ACTIVE_STATES = ['active']`).
- Claims never read `is_valid` (the human R5/R8 ladder decides); the after-death identity half (6.39) already reads `trustee_verified`. So the change
  bites at **pool coverage and the donor roster**, not at the claim door.

**The one sentence, in the member's terms (PROPOSED — Task 0 answers it; ⛔ not yet ruled):**
> *"When your lock-in days are over, if the Trust has checked who you are (through DigiLocker, or a trustee has checked what you typed in) you become a
> full member that day. If not, you wait — and until a trustee has checked you, your family is not covered and you are not asked to contribute."*

**Checked against the Niyamavali? NOT YET** — the Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]), so it can never block;
Task 0.3 reads §2.1 / §2.2 / §3.3 and records the result in the decision entry. What IS ratified: PRD FR-2 (*"the member becomes `pending-valid` until that
check"*) and architecture §1.14 rows `lock-in` / `pending-valid` / `active` (lines ~1260–1262) — they specify the **branch**, not the roster/coverage
**consequence** of waiting in `pending-valid`. The consequence is therefore PQ1 below, and it is the Panel's (what the Trust owes a member).

## Acceptance Criteria

1. **The producer exists and ends the lock-in.** Given a member whose state is `lock-in` and whose lock-in has run out at `now`, when the producer ticks,
   then exactly one `member.lock_in_expired` is appended through `projectMemberState(actorId = null)` (the sanctioned system path — never a direct
   `members.state` write), with the strict payload `{ from_state: 'lock-in', to_state: 'active' | 'pending-valid', trigger: 'lock_in_expired',
   actor: 'system', kyc_verified: boolean }`, and the replayed state is `active` when `kyc_verified` else `pending-valid`.
   **The reducer, the event registry and the payload schema are NOT changed** (they already carry this; changing them is out of scope — Dev Notes "Do not touch").
2. **"Run out" has ONE definition, shared with the member's own screen.** The expiry instant is `lock_in_entered.occurred_at + lock_in_days_at_join days`
   — the SAME arithmetic the Home widget uses today (`apps/api/src/modules/member-home/handlers.ts` `lockInStatus`: `setDate(getDate() + lockInDaysAtJoin)`),
   read from the **event payload** (authoritative), never from the `members.lock_in_days_at_join` mirror column and never from the live
   `niy.lock-in.policy` clause (FR-8: a later amendment does not re-lock existing members). That arithmetic moves into ONE exported domain function used by
   BOTH the widget handler and the producer; a test pins that they cannot disagree (a member shown "0 days remaining" is exactly a member the producer will
   expire on its next tick, and never one it expires early).
3. **`kyc_verified` has one source.** It is `isKycIdentityVerified(...)` from `packages/domain/src/kyc/identity-verified.ts` (DigiLocker or `trustee_verified`);
   a member with **no** KYC row is `false` (fails closed → `pending-valid`). Row `3-13`'s header names this story as that reader — no second definition.
4. **Not early, not twice, not backdated.** Idempotent and monotonic: the emit is guarded on the member's CURRENT replayed state being `lock-in`
   (re-run, replay, a missed day or a double tick appends nothing); a member found long past expiry gets ONE `lock_in_expired` stamped at the actual
   emission time (never a fabricated earlier one). A `lock-in` member with no readable `lock_in_entered` marker (absent / malformed payload) is **skipped
   and alarmed**, not guessed (the widget fail-softs to "no clock"; the producer must not invent a clock).
5. **Staff confirmation cannot be lost to a race.** The per-candidate step takes the member's claim INTAKE advisory key FIRST (`lockAndReadDeathReport` /
   `intakeAdvisoryLockKey` — the same key `recordIdentityValidation` takes first, `member/identity-validation.ts` header (1)), then RE-READS state and KYC
   under it. Proven by a two-order live leg: (a) staff confirm commits first → the tick reads `trustee_verified = true` → `active`; (b) the tick commits
   first (`pending-valid`) → staff confirm then sees `pending-valid` and emits its own `member.kyc_completed` → `active`. ⛔ The interleave where the tick
   read `trustee_verified = false`, staff then flip it and (seeing `lock-in`) emit no `kyc_completed`, leaving a verified member stuck in `pending-valid`,
   must be unconstructible. ⛔ A second advisory lock (the intake key is the one key; take nothing before it).
6. **Overlays do not decide the lifecycle.** The producer fires for a `lock-in` member regardless of the moderation overlay (suspended / terminated), the
   death-report overlay and account freeze — expiry is a lifecycle fact; coverage consequences stay where they already live (`deriveIsValid`,
   `deriveIsAssignable`). [[project_death_is_an_overlay_not_a_state]] A member who is `anonymized` / `withdrawn` / any non-`lock-in` state is never a candidate.
   (Proposed decision DL4 — confirm at Task 0.)
7. **The candidate scan is indexed and bounded.** It selects only `state = 'lock-in'` members whose expiry is due, in the cross-tenant (service-login)
   scan the 3.8 scheduler already uses, then runs each candidate in its OWN committed `withPariwarScope` tx. No full-table replay of every member. The
   scan's shape is chosen with `EXPLAIN` evidence at the size 3.13-R1-W1 worries about (Task 4), and a migration (next free number READ LIVE on
   `origin/main` at first commit; `0236` was the last on `ef148492`) adds an index ONLY if the plan needs it. [[project_explain_index_cond_single_element_trap]]
8. **It runs by itself.** A pg-boss cron registered in `apps/jobs/src/boot.ts` beside the 3.8 renewal registration, on its own queue name in
   `@twt/queue` (`QUEUE_NAMES`), IST, cadence from env with a 5-field validation like `MEMBER_RENEWAL_LIFECYCLE_CRON`. One tick's failure for one member
   is logged and skipped (re-evaluated next tick); it never aborts the other members.
9. **It is REACHABLE end to end, in a live-DB spec — not by seeding the event.** One spec drives: a member who joined (3.6b payment or 3.17 Submit) →
   `lock-in` → clock advanced → tick → `active` (verified) / `pending-valid` (unverified) → for `active`: the withdrawal route's `WITHDRAWABLE_STATES` check
   now passes, `is_active` reads true, and — in a Pariwar where the fee is REQUIRED — the 3.8 tick takes the member to grace at `valid_through + 1 day`.
   Existing tests that seed `lock_in_expired` by hand stay valid and untouched.
10. **The member's words stop being false** (3.13a-G2; 3.17 DL12 / F13 / W25 — Task 6): both `lock_in.rationale` and `lock_in.unlock_date_label` are
    reworded in English and Hindi, and the words reach the Panel in this story's own note (PQ2). ⛔ Nothing ships those words before the Panel has answered.
11. **The admin copy stops being false** (RD5 — Task 7): `NO_MEMBER_YET_STATUSES` (`apps/admin/src/modules/marketplace/derive.ts`) and the two i18n lines
    (`module.eligibility.noMemberYet`, `module.eligibility.reachesNoMember`) plus the wizard notice / detail-page warning are corrected to what is TRUE after
    this story: `pending-valid` and `active` now hold members; `active-in-grace` and `lapsed-unpaid` still hold none **while a Pariwar's fee is optional
    (the shipped default — 3.17 gives such members no grace)**. ⚠ Do NOT simply delete the notice.
12. **Nothing in production is affected by merging** ([[project_not_in_production_merge_is_not_golive]]): go-live is a roster row's dated lines (Task 0.5),
    not a code switch (proposed DL5). ⛔ No feature flag unless DL5 is answered otherwise.

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Author's (engineering — an author-commit decision entry, NOT the Panel's; template §0 gate applied: each is "what the code should do" with no change to what a
person sees or is owed):

- **DL1 — Where the producer lives.** (A, recommended) a NEW domain core `packages/domain/src/member/lock-in-expiry.ts` + a NEW jobs wrapper
  `apps/jobs/src/member-lock-in-expiry.ts` + its own cron, mirroring `renewal-scheduler.ts` / `member-renewal-lifecycle.ts`. (B) a second arm inside the 3.8
  renewal tick. Why A: the 3.8 scan is receipt-based (`vyawastha_shulk_receipts`) and a fee-optional member has NO receipt — a lock-in member would never be a
  3.8 candidate; one concern per file.
- **DL2 — Cadence.** (A, recommended) hourly IST (`10 * * * *`), so a member whose widget reads "0 days remaining" never lingers up to ~24 h in `lock-in`.
  (B) daily 03:00 IST like 3.8. Env override `MEMBER_LOCK_IN_EXPIRY_CRON`. The scan is indexed, so hourly costs one cheap query when nothing is due.
- **DL3 — The scan.** SQL narrows conservatively (members in `lock-in` whose `lock_in_entered.occurred_at + days` is within one day of `now`), the EXACT
  decision is made in TypeScript by the shared function from AC2 (so SQL interval arithmetic can never disagree with the widget's `setDate` arithmetic).
- **DL4 — Overlays do not block expiry** (AC6). (A, recommended) fire regardless. (B) skip terminated members. Why A: a terminated member's cover is already
  removed by the moderation overlay; skipping them would leave a lifecycle state wrong for a member who is later restored.
- **DL5 — No switch.** (A, recommended) no feature flag; go-live is a roster row. (B) a per-Pariwar switch default OFF — rejected unless asked for: OFF is
  exactly today's bug (nobody leaves lock-in), a flag needs a capability-bar entry ([[feedback_story_validate_footguns]] #80) and `registry.test` pins flags off
  ([[project_flags_default_off_invert_for_ship_on]]).
- **DL6 — Audit.** The event IS the audit record (`events_log`, written by the projector), as for the 3.8 emits. Task 2 confirms whether 3.8's emits also write an
  `audit_log` row; if they do not, this one does not either.
- **DL7 — A `lock-in` member whose `lock_in_days_at_join` payload is unreadable** is skipped + alarmed (AC4), counted in the tick result, never expired.

**Panel's (what the Trust owes a member — a routing note, written from `trustee-panel-routing-note-TEMPLATE.md` in its ORDER: plain-English question →
the one fact that decides it → options with an honest cost on each → evidence LAST; Hindi drafts shown to BigDev BEFORE it goes out — [[user_bigdev_reads_hindi_member_copy]]):**

- **PQ1 — What is a member owed while their identity is still unchecked after the lock-in ends?** THE ONE FACT: *today every member stays "in lock-in" — covered
  and asked to contribute — for ever; after this story, a member who typed in their identity and whom no trustee has yet checked is, from the day the lock-in
  ends, **not covered and not asked to contribute** until a trustee checks them. DigiLocker members are unaffected.* Options, each with its cost:
  (A) **As specified (FR-2) — not covered, off the roster until checked.** Cost: a member waits on staff speed; with a slow queue this is a quiet ban, and a
  member who cannot contribute cannot keep their standing.
  (B) **Stay covered and on the roster while waiting.** Cost: a typed-in identity nobody has checked earns full cover — the point of FR-2's check is lost;
  needs `VALID_STATES` to gain `pending-valid` (moves coverage; rehashes payloads — see the warning in `payload.ts`).
  (C) **Not covered, but still asked to contribute** (the suspended-member precedent: `is_valid: false`, `is_assignable: true`, Story 10.17).
  Cost: they contribute to a pool whose cover they do not yet have.
  ⚠ Which option is chosen decides whether a follow-on change to `deriveIsAssignable` is needed (C only) — that change is NOT in this story's scope unless
  the Panel picks C; if it does, Task 0 mints it as its own row.
- **PQ2 — The words.** `lock_in.rationale` and `lock_in.unlock_date_label` promise *"You'll be eligible for claim cover once the lock-in ends"* / *"Cover
  begins on"* — false for a member staff may never confirm (3.13a-G2). English proposal for the Panel to approve or amend (the Hindi is drafted at Task 0.3 and
  shown to BigDev first): *"…Your cover begins when the lock-in ends, once the Trust has checked who you are."* and *"Lock-in ends on"*. Whether the
  home screen also **tells** a `pending-valid` member that their cover is waiting is a SEPARATE told-line choice — put it to the Panel as its own question
  ([[feedback_told_line_must_not_carry_panel_choice]]); 3.13a's identity-check card already tells a member when staff could NOT confirm.

## Everything this landing triggers (each has a deferred-work / roster pointer — Task 0.5 re-reads the live text and disposes each: build here, keep deferred with a NEW trigger, or hand to a named row — ⛔ none left pointing at "3-14 lands")

| Pointer | What it says (as found 2026-12-12) | This story's disposition (PROPOSED) |
|---|---|---|
| `3.13a-G2` | The two lock-in lines promise cover | **Build** — AC10 / Task 6, after PQ2 |
| `12.2-RD5` | Admin "no member can be in these statuses yet" copy | **Build** — AC11 / Task 7 |
| `3.17` W2 / W24 | A member already `active-in-grace` / `lapsed-unpaid` when the fee goes optional stays there; optional-Pariwar members past `valid_through` re-scanned every tick | **Now reachable** — re-read, decide, record; not necessarily built |
| `3.17` W9 | Exact-day renewal reminders never retried after a missed tick; "`active` members cannot exist until 3-14" | **Now reachable** — record the new trigger |
| `3.17` DL12 / F13 / W25 | `RenewalStatusWidget` lapsed line, the two withdrawal lines, the presenter's "never onboarded"; unpaid lock-in widget still reads "Cover begins on" | **Words** — fold into PQ2 where they are member words; else keep deferred with the trigger now MET |
| `3.13-R1-W1` | The identity-check queue's SQL is unmeasured at the size 3-14 will make | **Measure** with `EXPLAIN` at Task 4; record |
| `D2` (withdrawal OTP) | An OTP is spent before a permanent refusal; "trigger: row 3-14 landing" | **Trigger MET** — decide: build the cheap pre-read or re-defer with a reason |
| `6.38` / `6.39b` notes | "Every member stays `lock-in` today" — the joining-wait reads the joining event's date + the member's own length, **not** state | **No code change expected** — the producer uses the same inputs; add one leg proving `compareDeathWithJoiningWait` and the producer agree on the day |
| roster Row 57 (d) | "row `3-14` built (until then a check changes only the at-death half — member leaves no `lock-in`)" | **Dated line at landing** — (d) is MET only when LANDED, and "merged ≠ live" |
| roster Row 61 (h) | the 3.16 member words promise deletion on withdrawal / erasure only once 3-14 makes those routes reachable | **Dated line at landing** |
| roster Row 60 | joining-wait note ("Every member stays `lock-in` today") | **Dated line** — the note's premise changes |

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry and the routing note are committed FIRST, each alone, on this branch,
> before any code. Per [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [ ] **Task 0 — Preflight and records (BEFORE any code)** (AC: 1–12)
  - [ ] 0.1 `git fetch origin`; rebase onto `origin/main` if it moved; re-derive the file list and the `0236` migration high-water mark by function. Check `git branch --show-current` before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [ ] 0.2 Put DL1–DL7 to BigDev (recommended option first, one `AskUserQuestion` round). Record the answers in the decision entry.
  - [ ] 0.3 Read Niyamavali §2.1, §2.2, §3.3 and record, in the decision entry, whether the Policy-meaning sentence agrees with them. Write PQ1 + PQ2 as ONE routing note from the TEMPLATE (apply its §0 gate again to each question; stripped of citations, are they still the Panel's?). Draft the Hindi lines, **show them to BigDev**, only then mark the note ready. ⛔ Do not send it — sending is BigDev's.
  - [ ] 0.4 Decision entry (author-commit) carrying DL1–DL7, the Policy-meaning sentence, and what the Panel is asked — written FIRST, committed ALONE. Read `.decision-log.md` for the next free id live; try the write first, ask once if refused ([[project_decision_log_writes_user_inserted]]).
  - [ ] 0.5 Dispose every row of "Everything this landing triggers": re-read each live `deferred-work.md` item, add a dated line with the disposition; roster Rows 57 (d), 60, 61 (h) get a dated line **at landing**, never before ([[feedback_record_unattested_no_backfill]]). `deferred-work.md` heading for this story.
  - [ ] 0.6 Add the missing **Story 3.14** block to `epics.md` (this story's ACs, summarised; a dated pointer for RD5 as 12.3 intended) and update the ledger comment above the row.
  - [ ] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; the file is ~2.7 MB — read first, guard on size). Letters are READ LIVE at landing ([[feedback_git_fetch_before_remote_reasoning]]); a peer session (`twt-34`) was writing `2026-12-12*` lines the same day.

- [ ] **Task 1 — ONE definition of "when lock-in ends"** (AC: 2)
  - [ ] 1.1 Export from `packages/domain/src/member/lock-in.ts` (or a new sibling) `lockInUnlockAt(enteredAt: Date, lockInDays: number): Date` using the SAME leap-safe `setDate` arithmetic; export it through `member/index.ts`.
  - [ ] 1.2 Re-point `apps/api/src/modules/member-home/handlers.ts` `lockInStatus` at it — **behaviour-preserving** (the existing home tests must pass unchanged). `getLockInClock` / `deriveLockInClock` in `member/read.ts` stay the single reader of the marker.
  - [ ] 1.3 Unit test: boundary instants (the exact second, one ms before, month/year rollover, a leap day, an IST-midnight edge); a test that the widget's `daysRemaining === 0` ⇔ the producer considers the member due.

- [ ] **Task 2 — The domain core** (AC: 1, 3–7)
  - [ ] 2.1 NEW `packages/domain/src/member/lock-in-expiry.ts`: `selectLockInExpiryCandidates(pool, cutoff)` (unscoped, indexed, DL3) + `runLockInExpiryTick(pool, now)` returning counts `{ candidates, expired, activeVerified, pendingValid, skippedNoClock, skippedRaced }`.
  - [ ] 2.2 Per candidate, inside `withPariwarScope`: `lockAndReadDeathReport(client, pariwarId, memberId)` FIRST (the intake key — take nothing before it) → replay state with `getCurrentMemberState` (not the `members.state` cache) → if not `lock-in` return → read the marker via `getLockInClock` → if due (shared function) → read KYC standing → `projectMemberState(client, { eventType: 'member.lock_in_expired', actorId: null, payload })`.
  - [ ] 2.3 `kyc_verified` from `isKycIdentityVerified` over `member_kyc_profiles` (`verificationStrength`, `trusteeVerified`); `null` row ⇒ `false`. Read the KYC row UNDER the lock, in the same tx.
  - [ ] 2.4 Export via `member/index.ts` ⇒ `@twt/domain` (jobs imports `member.runLockInExpiryTick`). ⚠ Domain can NEVER call a `@twt/contracts` helper ([[project_contracts_domain_bundle_boundary]]) and cannot import `@twt/events` (turbo cycle). ⚠ A type-only import that closes a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]) — run the unit suite, not just typecheck.
  - [ ] 2.5 DL6: read `renewal-scheduler.ts`'s emits — do they write an `audit_log` row beside `events_log`? Mirror exactly that.

- [ ] **Task 3 — The jobs wrapper and cron** (AC: 8)
  - [ ] 3.1 NEW `apps/jobs/src/member-lock-in-expiry.ts` (thin glue: cron cadence/tz, alarm sink, no logic) + `registerMemberLockInExpiryCron`; mirror `member-renewal-lifecycle.ts`. NEW queue name in `packages/queue/src/` `QUEUE_NAMES` (`member.lock_in_expiry`), plus whatever list of queue names a test pins.
  - [ ] 3.2 Register in `apps/jobs/src/boot.ts` beside the 3.8 block (~line 532) with the `{ pool }` the 3.8 registration uses; add the env var, the default constant, and the 5-field cron validation next to the existing one (~line 329) and the boot log line (~1107).
  - [ ] 3.3 ⚠ Check the pool: [[project_jobs_pool_two_connection_starvation]] — a tick that needs a transaction AND a second connection starves a `max: 2` pool. 3.8 uses the shared `pool`; confirm this tick needs exactly one connection per candidate (the lock and the projector share one `PoolClient`), or give it its own pool.
  - [ ] 3.4 Jobs test: the wrapper registers the cron, the worker body runs a tick with an injected clock, a throwing candidate does not abort the rest.

- [ ] **Task 4 — The scan's shape, with evidence** (AC: 7)
  - [ ] 4.1 Run `EXPLAIN (ANALYZE, BUFFERS)` on the candidate scan with ≥ 10k `lock-in` members and ≥ 100k events; `members` has NO index on `state` today (its indexes are `members_pariwar_id_idx` and the `custom_fields` GIN, `packages/domain/src/schema/members.ts` ~162–170; re-check the migrations for others). Decide: no index / a partial index `ON members (state) WHERE state = 'lock-in'` / an index on the events side. Record the plan in the Debug Log.
  - [ ] 4.2 If an index is needed: a migration (number READ LIVE; drizzle journal + `schema/` in step), and `schema-diff` / `migration` gates. A `WHERE` on an enum cast may not be an index qual on CI's PG 16.16 vs local 16.14 — fence with `OFFSET 0` ([[project_pg1616_leakproof_cast_index_qual]]); a single-id `IN ($1)` folds to `=` in `EXPLAIN` ([[project_explain_index_cond_single_element_trap]]).
  - [ ] 4.3 Measure `3.13-R1-W1` (the identity-check queue) at the same size; record the number.

- [ ] **Task 5 — Tests** (AC: 1–9)
  - [ ] 5.1 Pure unit: payload shape (strict schema parses; `kyc_verified` is a boolean — a missing one makes the reducer return identity, the 10.19 trap), `kyc_verified` truth table over strengths × `trustee_verified` × null row, the expiry-instant boundaries (Task 1.3).
  - [ ] 5.2 Live-DB domain spec (own fixtures; DB tests: [[index_ci_and_db_tests]]): due / not due / one ms early; verified → `active`, unverified → `pending-valid`; no KYC row → `pending-valid`; second tick appends nothing; a member not in `lock-in` untouched; no marker / malformed marker skipped + counted; suspended, terminated, death-reported and frozen members still expire (DL4); two members in two Pariwars each in their own scope; a poisoned member does not abort the batch.
  - [ ] 5.3 The race spec (AC5), both orders, using a held advisory lock to force the interleave deterministically — ⛔ sleeps. Mutate: drop the lock call and prove the "verified member stuck in `pending-valid`" leg goes RED ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
  - [ ] 5.4 The reachability spec (AC9): join → `lock-in` → clock advanced → tick → `active` → withdrawal route accepts → (fee-required Pariwar) 3.8 tick → `active-in-grace`. Also: read the validity payload after the tick (`is_active`, `is_valid`, `is_assignable` for BOTH outcomes) — and **trace how a validity-cache entry learns `members.state` moved** (the 3.8 grace emits go through the same projector; if they need nothing, neither does this; PROVE it with a leg, do not assume — [[project_validity_cache_failopen_pattern]]).
  - [ ] 5.5 One leg proving the producer and `compareDeathWithJoiningWait` (6.39b) agree on the day a member becomes covered.
  - [ ] 5.6 Every new leg is run against a mutant of the code it protects; ⛔ say "proven RED" for a leg you did not mutate. Read dates from the DB, not the machine ([[project_ist_vs_utc_test_date_window]]); `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]).

- [ ] **Task 6 — The member's words** (AC: 10) — ⛔ only after PQ2 is answered
  - [ ] 6.1 `packages/i18n/locales/{en,hi}/common.json`: `lock_in.rationale`, `lock_in.unlock_date_label` (and `lock_in.rationale_unpaid` if PQ2 touches it); the a11y keys that repeat them (`lock_in.unlock_date_a11y`). Hindi shown to BigDev first. Update the copy test's `CARD_KEYS` no-promise guard so the label is covered (3.17 W25).
  - [ ] 6.2 Mobile tests: `apps/mobile/components/lock-in/LockInClockWidget.tsx` renders the new lines; ⛔ a stub that transcribes — new copy keys need a real-`t()` leg ([[feedback_stub_must_call_not_transcribe]]). Microcopy gate: "receipt", "report", "invoice" fail in copy, test ids AND comments ([[project_microcopy_gate_scans_admin_code]]).
  - [ ] 6.3 Device pass on the emulator for the changed Home screen (run it yourself — [[feedback_run_emulator_pass_without_asking]]); TalkBack is non-blocking ([[feedback_talkback_pass_non_blocking]]).

- [ ] **Task 7 — The admin copy** (AC: 11)
  - [ ] 7.1 `derive.ts` `NO_MEMBER_YET_STATUSES` → `active-in-grace`, `lapsed-unpaid` (still empty while the fee is optional); `i18n-en.ts` `module.eligibility.noMemberYet` / `reachesNoMember`, the wizard notice (`ModuleWizard.tsx` ~311) and the detail-page warning: the "step that ends the lock-in period is not built yet" sentence is removed and the grace statuses are explained truthfully.
  - [ ] 7.2 Admin tests + the microcopy gate; `module.status.pending-valid`'s *"Lock-in over — waiting for a trustee to check identity"* is now TRUE — leave it.

- [ ] **Task 8 — Landing and records** (AC: 12)
  - [ ] 8.1 `ci:local` on a fresh container (oversubscription and machine-state reds are known: [[index_ci_and_db_tests]]); GitHub `ci.yml` on the PR tip is the judge ([[project_code_escrow_mirror_red_on_every_push]]).
  - [ ] 8.2 Land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).
  - [ ] 8.3 Records AT landing only: ledger "LANDED", row `review → done`, roster dated lines (Rows 57 (d), 60, 61 (h)), the deferred-work dispositions from 0.5.

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | State today | What this story changes | What must be preserved |
|---|---|---|---|
| `packages/domain/src/member/state.ts` | Reducer; `lock_in_expired` arm branches on `payload.kyc_verified` via `safeParse`; malformed ⇒ identity | **NOTHING** | The arm, its totality test, the transitions table |
| `packages/domain/src/member/events.ts` / `packages/events/src/registry.ts` | `LockInExpiredPayloadSchema = { ...auditShape, kyc_verified: boolean }.strict()` | **NOTHING** | The strict schema; `kyc_verified` REQUIRED |
| `packages/domain/src/member/lock-in.ts` (UPDATE) | Policy resolution + `setLockInDaysAtJoin` | + `lockInUnlockAt` (Task 1.1) | `resolveLockInPolicy`, the snapshot rule |
| `packages/domain/src/member/read.ts` (UPDATE) | `getLockInClock` → `deriveLockInClock(row)` reads the latest `lock_in_entered` ≤ `atTimestamp` | Possibly export a helper; read it end to end first | One reader of the marker |
| `apps/api/src/modules/member-home/handlers.ts` (UPDATE) | `lockInStatus` computes `unlockDate` inline | Calls `lockInUnlockAt` | Response shape (`MemberLockInStatusResponse`), self-suppression when not `lock-in`, fail-soft null clock |
| `packages/domain/src/member/lock-in-expiry.ts` (NEW) | — | The tick | — |
| `apps/jobs/src/member-lock-in-expiry.ts` (NEW) · `boot.ts` (UPDATE) · `packages/queue/src` (UPDATE) | 3.8's cron is the template | New cron + queue name | The 3.8 registration, its env var, its flag reader |
| `packages/domain/src/member/identity-validation.ts` | Takes the intake key FIRST; `kyc_completed` only from `pending-valid` | **NOTHING** (a reader of its header, not an editor) | The lock order (AC5) |
| `packages/i18n/locales/{en,hi}/common.json` · `apps/mobile/components/lock-in/LockInClockWidget.tsx` | The two promise lines | Reworded after PQ2 | The `lock_in.*` key set the widget reads |
| `apps/admin/src/modules/marketplace/{derive.ts,i18n-en.ts,ModuleWizard.tsx}` | RD5's four-status constant + copy | Task 7 | The wizard's behaviour; only the TRUTH of the copy changes |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)

- `VALID_STATES` / `ACTIVE_STATES` and the **signature** of `deriveIsAssignable` (`packages/validity-service/src/payload.ts`) — AI-7-2 / Story 10.17 / 10.23. If PQ1 = C, that is its OWN row, minted at Task 0, not a patch here. [[project_assignability_predicate_is_isvalid_only]]
- `members.state` writes: only `projectMemberState` writes it (the `0018` trigger and the `member-state-invariant` CI gate reject anything else). The producer NEVER does `.update(members).set({ state })`.
- The 3.8 renewal scheduler's behaviour (this story adds a sibling; it does not alter grace).
- `lock_in_days_at_join` mirror semantics — the producer reads the event payload.

### Existing patterns to reuse (do not reinvent)

- **Scheduler shape:** `packages/domain/src/member/renewal-scheduler.ts` — unscoped indexed candidate scan on the pool → per-candidate `withPariwarScope` → emit through `projectMemberState(actorId = null)` → per-candidate try/catch that logs and skips. Its header explains monotonic + idempotent emits ("one step per tick, never a fabricated backdated pair").
- **Jobs glue:** `apps/jobs/src/member-renewal-lifecycle.ts` (thin; owns cron/tz/alarm; domain owns logic). Note 3.17's SAVEPOINT discipline for any SQL that may fail inside a candidate tx: a failed statement leaves Postgres at 25P02 and a later COMMIT silently ROLLS BACK the candidate's earlier writes — recover with `ROLLBACK TO SAVEPOINT`.
- **Lock:** `claim/death-report-lock.ts` `lockAndReadDeathReport` (intake key first).
- **KYC standing:** `kyc/identity-verified.ts` (`isKycIdentityVerified`, `KycIdentityStanding`). Read `member/identity-validation.ts` lines ~225–250 for the KYC read shape (`verification_strength`, `trustee_verified`).
- **Event emit contract:** `projectMemberState` validates the payload against the strict schema before insert; the stream's version conflict surfaces as `MemberStreamConcurrencyError` — treat as "raced, skip, retry next tick".

### Traps recorded by earlier stories (read the story where one applies)

- **10.19:** a seed that omits `kyc_verified` leaves the member in `lock-in` and nothing fails — the reducer returns identity on a malformed payload. Assert the NEW state, not "the event was appended".
- **10.19:** the withdrawal event is `member.withdrawal_completed`; the STATE is `withdrawn`. An unrecognised event type replays to no transition.
- **3.17 R5 / R46:** a reader that runs SQL inside a candidate tx must recover its own failure with a SAVEPOINT.
- **3.13 R3-W3:** `member/moderation/write.ts` takes no advisory lock, so a `terminate` can commit between a validation's overlay read and its marker. The producer's DL4 (overlays don't block) sidesteps this; do not add an overlay read "for safety".
- **Fixtures:** every test that needs `active` today seeds the event by hand. Leave them. New specs use the producer.

### Project Structure Notes

- Domain logic in `packages/domain/src/member/`; jobs glue in `apps/jobs/src/`; queue names in `packages/queue/src/`; tests mirror the existing `packages/domain/tests/integration/member/` and `apps/jobs/tests/` layout. Domain-suite live specs cannot run the apps/api source fence ([[project_source_fence_lives_in_api_unit_suite]]).
- Prettier is not enforced — hand-format ([[project_prettier_not_enforced]]).

### Latest technical information

No new library, SDK or API version is introduced: pg-boss, Drizzle, Zod and `pg` are used exactly as `member-renewal-lifecycle.ts` and `renewal-scheduler.ts` already use them. No external research was needed. (If Task 3 touches a pg-boss option the 3.8 wrapper does not use, look it up then — do not guess.)

### Previous-story intelligence

- **3.13a** (the previous story number in this epic) routed `3.13a-G2` (the promise lines) here by name and said: *"Trigger: 3-14's create-story — reword BOTH keys in both languages and put the words to the Panel in 3-14's own note."* That is PQ2 and AC10.
- **3.17** built the fee switch and left a stack of "unreachable until 3-14" deferrals (W2, W9, W24, DL12/F13, W25) — the table above.
- **3.13** wrote `isKycIdentityVerified` *for* this story (its header names row `3-14` as the third reader) and the intake-key lock order AC5 depends on.
- **3.8** is the scheduler template; its own header records that the "SIE scheduler" referenced by the original design **was never built** — this is it, for the lock-in half.
- **Git (recent work in `packages/domain/src/member` / `apps/jobs/src/member-renewal-lifecycle.ts`):** 3.18 (return to unfinished joining), 11b.5b, 13.3d, 12.4b — none touches the lock-in path; no conflicting in-flight branch for 3-14 exists on `origin` (checked 2026-12-12).

### Open and unverified (the dev agent must verify; ⛔ do not assume either way)

1. Does a validity-cache entry need an invalidation when `members.state` moves through this emit? (5.4 — prove by leg.)
2. Does 3.8's emit write an `audit_log` row beside the event? (DL6 / 2.5.)
3. Is a second connection needed anywhere in the per-candidate step? (3.3.)
4. The roster rows' exact current text for Rows 57 / 60 / 61 — they are edited only by dated lines at landing.

### References

- `_bmad-output/implementation-artifacts/sprint-status.yaml` — the comment block above `3-14-lock-in-expiry-producer`.
- `_bmad-output/implementation-artifacts/deferred-work.md` — "Deferred from: BigDev's question while preparing Story 6.38's routing note" (2026-10-31); `3.13a-G2`; `12.2-RD5`; `3.17` W2 / W9 / W24 / W25; `3.13-R1-W1`; `D2`.
- `_bmad-output/planning-artifacts/sprint-change-proposal-2026-11-21-registration.md` (line ~61: *"3.14 (lock-in producer) is unchanged in shape; under the switch, `lock_in_entered` comes from submission, not payment"*).
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` — FR-2, FR-3, FR-8. `_bmad-output/planning-artifacts/architecture.md` — §1.14 transition table (~1259–1262) and "Time-driven transitions (Cross-Cutting #14 — SIE)" (~1283).
- `.decision-log.md` — `2026-11-21-482`, `2026-11-26-509` (3.13a DL12), `2026-11-28-526` (fee optional; its consequence 2 names this row), `2026-11-28-527`/`-535` (joining wait).
- `docs/launch-gate-inventory/inventory-roster.md` — Rows 57 (d), 60, 61 (h).
- Code: `packages/domain/src/member/{state,events,project,lock-in,read,renewal-scheduler,identity-validation}.ts`, `packages/domain/src/kyc/identity-verified.ts`, `packages/domain/src/claim/{death-report-lock,joining-wait}.ts`, `packages/validity-service/src/payload.ts`, `apps/api/src/modules/member-home/handlers.ts`, `apps/jobs/src/{member-renewal-lifecycle,boot}.ts`.

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5 (`claude-sonnet-5-5`) — `bmad-create-story 3-14`, 2026-12-12.

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created. Status `ready-for-dev` means the story is READY TO START at **Task 0**, not that it may skip it: PQ1 (Panel) and DL1–DL7 (BigDev) are open and Task 6 is gated on PQ2.

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-12 | v1.0 | Created by `bmad-create-story 3-14` from the row's ledger comment, the 2026-10-31 deferred-work trace, the 3.13 / 3.13a / 3.17 hand-offs and a fresh read of the reducer, projector, 3.8 scheduler, the validity payload and the identity-validation lock order. Row `backlog → ready-for-dev`. ⛔ No code. |
