---
baseline_commit: 580ef3c4
---

# Story 3.19: A Member's Membership Year Starts When They Have Joined and Their Identity Is Verified — Payment Never Moves It `[PRIMITIVE]`

Status: ready-for-dev

<!-- Created by `bmad-create-story 3.19` on 2026-12-13, on `story/3-19-membership-year-anchored-on-joining-and-verification` (own worktree
     `.claude/worktrees/3-19-membership-year-anchor`, from `origin/main` `580ef3c4`, fetched).
     ⚠ `epics.md` has NO Story 3.19 section — only the 3.14 LANDED line (~2115) names the row. The scope lives in decision `2026-12-12-585`
     (author-commit, BigDev), the `sprint-status.yaml` comment block above row `3-19-…` (cite by row block, never by line number), and
     `deferred-work.md` `3.14-R2c-Y1`. Task 0.6 adds the missing `epics.md` block (3.14's Task 0.6 precedent). -->

## Story

As a member of a Pariwar,
I want my membership year to start on the day I have both joined and had my identity checked — and to come round on that same date every year, whenever I pay —
so that my renewal date (where the fee is required) is the same for everyone who joined the same way, never shifts because I paid early or late,
and so that a member who joined without paying (while the fee is optional) has a year at all.

## Why this exists (the observed gap — read it before anything else)

Every "valid until / paid through / grace / lapse" value in the product is the **latest payment receipt's** `valid_through`, stamped
`paid_at + 1 year` when the payment is recorded (`apps/api/src/modules/vyawastha-shulk/handlers.ts:164-166` joining confirm, `:570-572` renewal
confirm — local-time `setFullYear`). It is read in exactly two server places: `getVyawasthaShulkStatus` (`packages/domain/src/member/renewal-read.ts:107-119`,
via `getLatestReceiptAt`) and the `/status` handler (`handlers.ts:442-447`, `getLatestReceipt`). The 3.8 renewal job scans **only**
`vyawastha_shulk_receipts` (`packages/domain/src/member/renewal-scheduler.ts:125-149`, `DISTINCT ON (member_id) … ORDER BY valid_through DESC`).

That was a side effect of the fee being mandatory up-front. Since `-515` / `-522` / `-524` the fee is **optional by default**, and:
- a member who joined by Submit and pays months later gets a year that starts on the payment day;
- a member who never paid has **no date at all** — no year, no anniversary (this is what makes `3-17a` unbuildable on today's scan);
- paying early, late, or in grace **moves** the next renewal date (each receipt = its own `paid_at + 1 year`; an early renewal from `active` simply adds a receipt one year from NOW — `renewal.spec.ts:288-304` pins "early renew → `valid_through` > 360 d").

BigDev's rule (`-585`, author-commit, 2026-12-12, verbatim): *"Year starts at KYC completion always, however since fee wasn't optional earlier system
calculated from the date paid, but under fee being optional we cannot use that and therefore fee is going to be counted from KYC completion date"* — agreed
reading: *"the later of the lock-in start and the identity-verified date, one rule for both settings"* — *"agreed. the code is not in production so there is no member"*.

**Nothing is in production; no member exists ⇒ no data migration** (`-585` item 6). This row must land **before any Pariwar makes the fee required and
before the 3.8 job runs in production** (same item).

## The rule, in one place (every AC below refers back here — ⛔ a second definition anywhere)

| Term | Definition | Source |
|---|---|---|
| **Lock-in start** `L` | `occurred_at` of the member's **first** `member.lock_in_entered` event (the joining one — Submit, or payment). Its ONE emitter is `enterLockIn` (`apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts:147-160`), once per member. | `-585` item 1; DL2 |
| **Identity-verified date** `V` | `occurred_at` of the member's **earliest** of: `member.kyc_completed` (any trigger — its only emitters are DigiLocker confirm from `pending-kyc`, `kyc.handlers.ts:342`, and staff confirmation from `pending-valid`, `identity-validation.ts:505`), or `member.identity_validation_recorded` with `outcome: 'confirmed'` (staff confirmation while the member is in `lock-in`, `identity-validation.ts:482-495` — which appends **only** the marker, never `kyc_completed`). ⛔ `member.kyc_manual_fallback` (the typed-in route at signup — it is NOT verification). | `-585` item 1; DL1 |
| **Anchor** `A` | `max(L, V)`. If either is missing ⇒ **no year yet** (`null`). DigiLocker always precedes lock-in (initiate refuses outside `pending-kyc`, `kyc.handlers.ts:155-161`), so a DigiLocker member's `A = L`; a typed-in member's `A` = the day staff confirmed them. | `-585` item 1; consistent with `-584` Q1 A |
| **Anniversary** `G_k` | `A + k` calendar years (k ≥ 1), computed in UTC; a 29 Feb anchor falls on 28 Feb in a non-leap year (the same rule as `packages/validity-service/src/calendar.ts:23-35` `addCalendarYears`). `G_0 = A`. Membership year k = `[G_{k-1}, G_k)`. | `-585` item 2 |
| **Paid through** `P` | The fold of the member's payments (receipts ordered by `paid_at`, then `receipt_id`) over the anniversary grid — DL3 (A): `P := null`; for each payment at `p`: let `k` = the year containing `p` (`k = 1` if `p < A`); if `P === null` or `P ≤ G_{k-1}` ⇒ `P := G_k` (the payment pays the year it falls in — late, in grace, or after a lapse); else ⇒ `P := P + 1 year` on the grid (`G_{j+1}` where `P = G_j` — a prepayment pays the next unpaid year). No anchor ⇒ `P = null` even if the member paid. | `-585` items 2–3; DL3 |
| **Ever paid** | ≥ 1 receipt with `paid_at ≤ at`. Independent of the anchor. | DL5 |

Consequences, each pinned by a test: paying never moves `G_k`; a payer in grace returns to `active` and the next anniversary is unchanged (`-585` item 3); a
member who paid while unverified gets `P` the moment they are verified (the fold is recomputed from events every read — deterministic, replayable, FR-12A);
grace starts on `P + 1 day`, lapse on `P + 91 days`, reminders on `P + 30/60/75/89` — and **only where the Pariwar's fee is required** (`-524` item 6, unchanged).

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **changes a predicate that gates a member's access to a benefit**: the date from which renewal grace and **lapse** are counted where the fee is
required. A member in `lapsed-unpaid` is not `is_valid` (FR-1A: *"not eligible to claim or contribute"*; `packages/validity-service/src/payload.ts:68-72`
`VALID_STATES` excludes it) — so the day a lapse falls decides whether a family is helped (`-585` Policy meaning: *"a family's eligibility can turn on it"*).

**The one sentence, in the member's terms (PROPOSED — Task 0.2 confirms it with BigDev; the Panel gets it as a non-blocking confirm, DL8):**
> *"Your membership year starts on the day you have both joined and had your identity checked, and comes round on that same date every year — paying early,
> late or during the three months' grace never changes the date; while your Pariwar's fee is optional, nothing ends because you have not paid."*

What moves, for whom (fee REQUIRED — the only setting where any of it bites):

| Member | Today (payment-anchored) | After this story |
|---|---|---|
| DigiLocker, paid at joining | year from payment ≈ lock-in start | **same day** (`A = L`, and payment starts lock-in) — no change |
| Typed-in, staff confirmed on lock-in day N | year from payment (day 0) | year from day N — the renewal falls **N days later** |
| Typed-in, confirmed from `pending-valid` after M months | year from payment | year from the confirmation — **later**; until confirmed there is no year (they are not covered either, `-584` Q1 A) |
| Pays 20 days early | next date = payment + 1 year (moves ~20 days earlier) | next anniversary unchanged; the payment covers the next year |
| Pays on grace day 40 | next date = payment + 1 year (moves 40 days later) | next anniversary unchanged (`-585` Cost 2: *"a member who pays late renews on the same day next year"*) |

**Checked against the Niyamavali — read 2026-12-13 at `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` (outside this repo,
[[project_legal_corpus_private_repo_split]]): AGREES.** §2.3: *"Membership renews **annually** on payment of the renewal Vyawastha Shulk. A [[3-month]]
grace period applies after the renewal due date."* — it fixes the annual cycle and the grace but never says from what date the year runs; the new anchor
keeps both. §2.2 (*"mandatory-upfront … lock-in for 15 days after fee payment"*) is already departed from while the fee is optional — `-522` F5 B's
accepted cost, not this story's. The Niyamavali is a rulebook, not ratified ([[feedback_niyamavali_rulebook_not_spec]]) — it can never block; Task 0.3 re-reads
§2.1–§2.3 and records the result in the decision entry.

## Acceptance Criteria

1. **ONE definition of the anchor, pure and event-derived.** A NEW pure domain function (DL-placement: `packages/domain/src/member/membership-year.ts`)
   computes `L`, `V` and `A` from a member's event rows exactly as "The rule" table says, and a DB reader `getMembershipYear(db, memberId, at)` feeds it
   **only** rows with `occurred_at ≤ at` (as-of, like `getLockInClock` `read.ts:330-348`). `V` is **never** read from `member_kyc_profiles.updated_at` /
   `created_at` (`upsertMemberKycProfile` and `markKycTrusteeVerified` rewrite `updated_at` — `kyc/profile-write.ts:66-82`, `:99-115`) and never from
   `member_identity_validations.decided_at` (`clock_timestamp()`, not the event's tx `now()`; and absent on the DigiLocker route). A malformed
   `lock_in_entered` payload does not matter here (only `occurred_at` is read); an event with an unparseable `outcome` is ignored (fails closed ⇒ no `V`).
2. **The lockstep: the event-derived `V` agrees with THE definition of "verified".** For every fixture route (DigiLocker; typed-in `self_declared` confirmed in
   `lock-in`; typed-in confirmed from `pending-valid`; `documents_uploaded` confirmed; typed-in never confirmed; `not_confirmed`; no KYC row), a live-DB test
   asserts `V !== null ⇔ isKycIdentityVerified(getMemberKycProfile(...))` (`packages/domain/src/kyc/identity-verified.ts:21-24`). Production code that finds
   them disagreeing for a member treats the member as having **no year** and counts it (one aggregated line per tick — never one per member), never guesses.
   The header of `identity-verified.ts` (line ~10 lists its readers) gains this story's reader.
3. **Anniversaries are leap-safe calendar years in UTC.** `addMembershipYears(anchor, k)` (domain — the domain cannot import `@twt/validity-service`) equals
   `validity-service`'s `addCalendarYears` on every input a test throws at both (a lockstep unit test over: 29 Feb anchors, 31 Dec 23:59:59.999 UTC, an
   IST-midnight instant, k = 1…5); a test under `TZ=America/New_York` proves no local-time arithmetic (precedent `apps/admin/tests/marketplace-derive.test.ts:405`,
   3.14 Task 1.3). ⛔ `setFullYear` / `setDate` (the local-time trap the receipt code carries).
4. **Paid-through is the fold (DL3), and paying never moves an anniversary.** A pure unit table pins, at minimum: joining payment before `A` ⇒ `P = G_1`; no
   payment ⇒ `P = null`, `everPaid = false`; payment but no anchor ⇒ `P = null`, `everPaid = true`; paid at joining, then 20 days before `G_1` ⇒ `P = G_2`;
   paid at joining, then on `G_1 + 40 d` (grace) ⇒ `P = G_2` (**not** `G_1 + 40 d + 1 y`); paid year 1, nothing in year 2, paid in year 3 ⇒ `P = G_3`; two
   prepayments in year 1 ⇒ `P = G_3`; a Submit-joiner (fee optional) who pays in month 5 ⇒ `P = G_1`; a payment exactly AT `G_{k-1}` belongs to year k; the
   order of two receipts with the same `paid_at` is decided by `receipt_id` (deterministic).
5. **The status read takes its dates from the anchor.** `getVyawasthaShulkStatus(db, memberId, at)` (`renewal-read.ts:107-119`) returns the SAME shape
   (`validThrough` ⇒ now `P`; `daysUntilGraceEnds = max(0, ceil((P + 91 d − at)/DAY))`; `inRenewalGrace` still from the replayed STATE, never date arithmetic —
   3.8 Decision 2) **plus `everPaid: boolean`** (DL5). `GRACE_END_OFFSET_DAYS = 91` stays; its `addDays` becomes the UTC form. Every input is read as-of
   `at` (receipts `paid_at ≤ at`, events `occurred_at ≤ at`) so the FR-12A payload stays deterministic and replayable (`prd.md` FR-12A). `getLatestReceiptAt`
   is no longer called here (it stays exported for its other readers).
6. **The 3.8 job scans MEMBERS, keyed on `P`.** `selectRenewalCandidates` reads `members` (state `active` / `active-in-grace`), joined to their anchor
   events and to the existence of a receipt (DL6 — the SQL is a CONSERVATIVE pre-filter; TypeScript decides with AC1–AC4's functions, never a second SQL
   copy of the fold). Per candidate, the tick computes `P` as of `now` and runs the existing three steps with `validThrough := P`: (1) the Day-0 marker
   `member.valid_through_reached` once per `P` (`hasValidThroughReachedSince` keyed on `occurred_at ≥ P`) — still before the fee-switch read, a fact not a
   consequence (3.17 DL7); (2) `grace_entered` at `P + 1 d` / `grace_expired` at `P + 91 d`, one step per tick, **only where `isFeeRequired`** (the
   injected reader, unchanged — 3.17 DL7; `renewal-scheduler.ts:227-236`); (3) reminders on the IST date of `P + 30/60/75/89`, fee required only.
   A candidate with **no anchor**, **never paid** (row `3-17a` widens this arm — leave a one-line pointer comment), or **AC2 disagreement** is skipped and
   counted in the tick result (three named counters). Event names, payload schemas, the reducer and the reminder offsets are **unchanged**.
7. **Not twice, not early, not backdated — 3.14's discipline.** The emit guard reads the member's CURRENT replayed state (`getCurrentMemberState`, unbounded —
   ⛔ the `members.state` cache, ⛔ the bounded `getMemberStateAt` for the guard; 3.14 Facts: *"bounded readers must not assume monotonic `occurred_at`"*);
   re-run / double tick / two CONCURRENT ticks on one due member append exactly one event (a `Promise.all` leg — the sequential leg alone cannot fail the
   mutant); `occurred_at` is the DB `now()` (`projectMemberState` never sets it); a per-candidate failure is logged and skipped, never aborting the tick
   (3.8 P3); SQL errors inside a candidate tx are recovered with a SAVEPOINT (3.17 R5/R46 — 25P02 otherwise).
8. **The reminder key and nudge carry `P`.** `apps/jobs/src/member-renewal-lifecycle.ts` builds the `singletonKey` as `${memberId}-${P.toISOString().slice(0,10)}-${offset}`
   (`:104-106`) and the nudge's `valid_through` (`packages/contracts/src/notifications/renewal-reminder.ts:36-44`) as `P` — the contract field name is kept;
   its doc comment says it is the membership-year date the member is paid through, not a receipt's.
9. **The API: two reads change, the receipt write does not.** `/renewal-status` (`handlers.ts:465-490`) maps the new status (wire names unchanged —
   PRD FR-12A fixes `paid_through` / `days_until_lapse`; 3.8 kept them); `/status` `validThrough` (`handlers.ts:447`) becomes `P` (undefined when `P` is null).
   The receipt's own `valid_through` column keeps being written as today (DL4 (A) — the payment's own horizon, FR-1 back-proof record; ⛔ read by any renewal,
   status or validity path after this story — a grep leg in Task 7 proves no reader remains). `renewConfirm`'s `RENEWABLE_STATES` and its flow are unchanged;
   a renewal from `active` is now a prepayment (AC4) — `renewal.spec.ts:288-304`'s expectation is rewritten to "the status `paid_through` moves to the next
   anniversary", never "> 360 days from now".
10. **The validity payload and the status presenter tell the truth for a payer with no year.** `MemberValidityPayloadDto.vyawasthaShulkStatus`
    (`packages/contracts/src/members/validity.ts:57-64`) gains `everPaid` (DL5), mapped in `packages/validity-service/src/service.ts:239-246`. The presenter
    (`packages/ui/src/member-status/presenter.ts`) reads `everPaid` — ⛔ `paidThrough !== null` — for the `expired-renewable` / `pending-onboarding` choice
    (~:95) and for `vsNeverPaid` (~:115): a member who paid but is not yet verified must **never** be shown *"No Vyawastha Shulk payment on record"*
    (`memberStatus.detail.vsNeverPaid`, `common.json:382`) — a presenter test pins it (it is FALSE today only because `paidThrough` is the receipt's;
    after AC5 it would silently lie). The determinism runner / payload fixtures (`packages/validity-service/tests/determinism-runner.ts:80`,
    `payload.test.ts:37`, `redaction.test.ts`, `restoration-discipline-fold.test.ts`) are updated for the new field; ⛔ the validity service reads the fee
    switch (`governance_boundary.yaml:322-326` — a PROHIBITED flag root; `registry.ts:313-314`).
11. **No member words change, and the 3-19a seam is untouched.** ⛔ any `packages/i18n/locales/{en,hi}/common.json` value; ⛔ the gate at
    `apps/mobile/components/renewal/RenewalStatusWidget.tsx:62-65` (its header, `:10-18`: *"⛔ change this gate outside that row"* — row `3-19a`);
    ⛔ `JoiningFeeHomeCard.tsx`'s `joiningFeeCardFor`. The dates the existing lines show (`renewal.paid_through_label` + date, `RenewalStatusWidget.tsx:121-123`;
    `memberStatus.validThrough`, `apps/mobile/app/(membership)/index.tsx:61-65`; admin `MemberStatusPanel.tsx:71-75`) now show `P` — all three were reviewed
    against "Membership valid until …" / "Valid through …" and remain true of `P`. Every existing mobile copy test (`ruled-copy-q2-resolves.test.ts`,
    `renewal-status-widget.test.ts`, `fee-optional-copy-resolves.test.ts`) passes **unchanged**.
12. **Contracts and documentation stop saying `paid_at + 365 d`.** The doc comments at `packages/contracts/src/payments/vyawastha-shulk.ts:150-160`, `:174-186`
    (and the receipt's `validThrough` doc at `:73-82` — DL4's meaning), `packages/contracts/scripts/emit-openapi.ts` (~2923, ~2992-2995, ~3027) and the
    regenerated `openapi/v1.yaml` (~4257, ~17947, ~17989) say what each date now is (compare with YAML anchors resolved —
    [[project_openapi_yaml_anchor_renumbering]]). PRD FR-1A gets a dated `-585` line superseding its anchor bullet **by name** (the rest stands — `-585`
    Supersedes); PRD FR-1's receipt back-proof line gets a dated pointer (the honest answer to "was this member paid on day D?" is AC4's fold as of D);
    architecture §1.14 (~1255-1277) and "Time-driven transitions" (~1294-1299: *"`active` → `active_in_grace` on `valid_through + 1 day`"*) get a dated line
    (`valid_through` there now means `P`).
13. **Reachability, end to end, on the real producers.** A live-DB spec drives both joining routes through the real handlers and the real 3.14 tick, with the
    fee REQUIRED for the Pariwar: (a) DigiLocker payer — `A = L`, `P = G_1`; ticks at `P + 1 d` ⇒ `active-in-grace`, a renewal payment ⇒ `active` and `P = G_2`
    (the anniversary did not move); (b) typed-in payer confirmed by staff on lock-in day N — `A` = the confirmation's `occurred_at`, grace lands N days later
    than the payment-anchored date would have (the leg computes both and asserts they differ by N days); (c) typed-in, never confirmed ⇒ never a renewal
    candidate, status all-null with `everPaid = true`. The 3.14 reachability spec's grace leg (`apps/api/tests/integration/member-lifecycle/lock-in-expiry-reachability.spec.ts:191-207`,
    which back-dates the receipt's `valid_through`) is re-driven by back-dating the ANCHOR events, never the receipt. Fee OPTIONAL: (d) the same members get the
    Day-0 marker only — no grace, no reminder — at every anniversary.

## Decisions this story PROPOSES (answered at Task 0 — the dev agent asks BigDev; never assumes)

Author's (engineering — one author-commit decision entry; template §0 gate applied: each is "what the code should do" inside `-585`'s rule. DL3 is the one
that touches what a payment buys where the fee is required — so it travels to the Panel inside DL8's non-blocking confirm, never as a blocking question):

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | Where `V` (identity-verified date) comes from | **(A)** events only: earliest `member.kyc_completed` or `member.identity_validation_recorded{outcome:'confirmed'}` + AC2's lockstep. (B) `member_identity_validations.decided_at` for staff and `kyc_completed` for DigiLocker. (C) a NEW `members.identity_verified_at` column written by both producers. | No column holds the date (`member_kyc_profiles.ts:89-105`: boolean + strength + `created_at`/`updated_at` only). (A) is replayable for FR-12A and needs no migration; (B) mixes `clock_timestamp()` and tx `now()`; (C) adds a write to two producers and a backfill-free migration for a value the events already hold. ⚠ 3.13 DL10 (undo of a wrong confirmation) is NOT built — if it lands it must append an event that AC1 reads; record that in its deferred item. |
| DL2 | Which `lock_in_entered` | **(A)** the FIRST (the joining one). (B) the latest (`getLockInClock`'s choice). | Equal today (one emitter, once — `enter-lock-in.ts`). (A) states the meaning: a later lock-in (if one is ever minted — a restoration lock-in is not this event) must not move the year. |
| DL3 | What a payment covers (the fold) | **(A)** "The rule" table: a payment pays the year it falls in, or — if that year is already paid — the next unpaid year. (B) a payment pays only the year it falls in (an early renewal pays nothing new). (C) `P = G_n` where n = the count of payments. | (A) keeps today's "renew early and it counts" while never moving the anniversary; (B) makes the existing early-renewal route (`RENEWABLE_STATES` includes `active`, `handlers.ts:64`) take money for nothing; (C) charges a lapsed member for the year they lapsed in. §0: inside `-585` items 2–3 ⇒ author's; the confirm (DL8) carries one sentence on it. |
| DL4 | The receipt's own `valid_through` column | **(A)** keep writing `paid_at + 1 year` as the payment's own record; ⛔ read for renewal / status / validity; docs say so. (B) write `P` at payment time. | (B) is impossible for a typed-in member who pays before staff confirm them (no anchor yet), so the column would hold two meanings. The member data export (`packages/domain/src/data-export/assemble.ts:703-718`) lists receipts with `validThrough` — under (A) it shows the payment's own horizon; Task 0.5 records that as an item for BigDev (label or leave) — ⛔ changed here (export sections are strict-parsed — [[project_data_export_sections_strict_parsed]]). |
| DL5 | "Ever paid" without a year | **(A)** `everPaid` on the domain status and the validity DTO; the presenter reads it. (B) keep `paidThrough` = the receipt horizon when there is no anchor. | (B) gives one field two meanings. Without (A) or (B) AC10's lie ships. The mobile renewal-status wire does NOT need it (`/status` already has `paid`; the widget hides a null `paid_through`). |
| DL6 | The scan's shape and pool | **(A)** a READ ONLY scan tx with `SET LOCAL lock_timeout` / `statement_timeout` (3.14 R1-P1), SQL pre-filter `state IN ('active','active-in-grace')` ∧ a receipt exists ∧ `GREATEST(L, V) + interval '1 year' ≤ now` (conservative — `P ≥ G_1` always), TypeScript decides; a budget + ring resume (3.14 R1-P2); its OWN pool like 3.14 (`boot.ts:429-433`) instead of the shared `max: 2` pool (`boot.ts:400`) — [[project_jobs_pool_two_connection_starvation]]. EXPLAIN at ≥ 10k members / ≥ 100k events. (B) keep the receipt scan and join the anchor. | `-585` item 5 says "scans MEMBERS"; (A) lets `3-17a` widen ONE arm (never-paid) instead of re-writing the scan. Every member past their first year passes the pre-filter daily — that is the cost to measure (3.8 W5 "the scan accumulates terminal members" is moot: terminal states are excluded by the state filter). |
| DL7 | The tick vs a concurrent renewal payment | **(A)** record only: `renewConfirm` takes no advisory lock and guards on the bounded `getMemberStateAt` (`handlers.ts` ~555) — a payment committing between the tick's receipt read and its `grace_entered` append leaves a member who has just paid in `active-in-grace` (the payment was identity from `active`, `state.ts:82-85`; only a LATER payment moves grace → active) — and under the fold their `P` is now `G_2`, so no tick moves them until `G_2 + 91 d` lapses them: a paid member shown "in grace" for a year, then lapsed. Pre-existing since 3.8; new `deferred-work.md` item, owner BigDev. (B) fix here: the tick and `renewConfirm` take one per-member advisory key (the intake key — 3.14's precedent) and re-read under it. | (B) is cheap and closes it (3.14 AC5 (a) shape); (A) keeps the story's scope to `-585`. BigDev's call — recommend **(B)** only if the dev measures it as ≤ a day; else (A). |
| DL8 | `-585` item 7 — the Panel confirm | **(A)** ONE short confirm-only note from this story (non-blocking — the build does not wait), from the TEMPLATE, carrying `-585`'s sentence (*"A member's year is counted from the day they have joined and their identity is verified — not from the day they paid."*) and DL3's one sentence (*"A payment made before the year is due counts for the next year; a payment made late counts for the year it is made in."*); PLUS the one-line clarification dated under the pay-button note's RULED header. (B) wait for "the next note" from some other story; a tracking line in `deferred-work.md`. | Neither half is done (grepped 2026-12-13: the pay-button note body still says *"whose paid year has passed"*, `:40`; no note carries the sentence; `-586` "Not decided": *"with a non-blocking confirm still to carry"*). No other note is planned. |
| DL9 | Order with rows `3-14a` / `3-14b` (both add a per-candidate guard to THIS tick) | **(A)** 3.19 first (it rewrites the scan); 3-14a / 3-14b add their guards per candidate on top; a dated line on each row's comment block. (B) after them. | Avoids three rows each deferring to the others ([[feedback_circular_deferral_between_sibling_stories]]). 3-17a is already ordered after 3-19. |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-19 lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-13) | Disposition (PROPOSED) |
|---|---|---|
| `3.14-R2c-Y1` (~16518) | Payment-anchored year; owner row `3-19` | **Closed by** this story at landing (dated line then — ⛔ before) |
| `3.14-R2c-D1` (~16519) / `-586` | The paid-member request card | **Untouched** — row `3-19a`; its predicate becomes "`everPaid` ∧ `now ≥ P`" on AC5's status (write that one line into the row's comment block — no code) |
| `3.14-N2` (~16477) | A lock-in longer than a payer's receipt year compresses active → grace → lapsed | **Dated line** — changes shape, not closed: `P ≥ G_1 = A + 1 y` and `A ≥ L`, so the compression now needs a lock-in > 1 year **from the anchor**; trigger unchanged |
| "Grace when the fee is made required" (~16132-16137) / `3-17a` | A free member is never a 3.8 candidate; one-tick compression | **Dated line** — (i) every verified member now HAS an anchor; the never-paid arm (AC6) is the one place `3-17a` widens; (ii) unchanged. Stays OPEN |
| `3.17` W2 + W24 (~16181, ~16276) | Graced / lapsed member when the fee goes optional again | **Unchanged** — row `3-17a`; ⛔ here |
| `3.17` W9 (~16207) / 3.8 W1 | Exact-day reminders never retried | **Unchanged**; dated line: now keyed on `P` |
| 3.8 W2 (~10705-10713) | `getLatestReceipt` orders by `paid_at`, the scan by `valid_through` | **Closed by** this story (neither renewal reader uses either ordering any more) |
| 3.8 W5 | The scan accumulates terminal members | **Closed by** DL6's state pre-filter |
| 3.13 DL10 (undo of a wrong confirmation, ~838-844) | Owner BigDev's | **Dated line**: an undo must append an event AC1 reads, or the anchor silently stands |
| `CR-4.5-D2` (~10848) | Whether a lapsed period reduces FR-12's "valid membership years" | **Unrelated** — FR-12 tenure counts from `joined_at` / `signup_initiated`; ⛔ merge the two anchors |
| Data export receipt `validThrough` (NEW, DL4) | The export shows the payment's own horizon, not `P` | **New item**, owner BigDev |
| The tick vs `renewConfirm` race (NEW, DL7) | Pre-existing | **New item** (A) or built (B) |
| roster Row 66 LANDED line (`docs/launch-gate-inventory/inventory-roster.md` ~2222) | *"`-585` … row `3-19` builds it … before any Pariwar makes the fee required"* | **Dated line at landing** (merged ≠ live) |
| roster Row 59 recipe (~1440) | Read the switch's description before the first flip | **Dated line at landing**: the 3.8 job is anchor-keyed; `3-17a` still gates the flip |
| `-585` item 6 "before the 3.8 job runs in production" | No roster leg holds it | **BigDev at Task 0.2**: a leg on Row 59 or a NEW Row 67 (`renewal-job-live`) — recommend a leg on Row 59 (the flip is what first makes the job bite) |

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry and the routing note are committed FIRST, each alone, on this branch,
> before any code. Per [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [ ] **Task 0 — Preflight and records (BEFORE any code)** (AC: 11, 12)
  - [ ] 0.1 `git fetch origin`; rebase onto `origin/main` if it moved; re-derive the next decision id (`-587` on `580ef3c4` — read `.decision-log.md` LIVE on every ref and worktree), the migration high-water mark (`0236`; this story should need none — if DL1 (C) or an index is chosen, read the number live) and the ledger letter (after `2026-12-12k`). Check `git branch --show-current` before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]); never `cd` to the main checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]).
  - [ ] 0.2 Put DL1–DL9 to BigDev (recommended option first, one `AskUserQuestion` round), plus the Policy-meaning sentence and the roster-leg question (last row of the triggers table). Record the answers in the decision entry.
  - [ ] 0.3 Re-read Niyamavali §2.1–§2.3 and record, in the decision entry, that the Policy-meaning sentence agrees (§2.3 fixes neither anchor nor due date).
  - [ ] 0.4 Decision entry (author-commit) carrying DL1–DL9, the Policy-meaning sentence and the Niyamavali result — written FIRST, committed ALONE. Try the write first; ask once if refused ([[project_decision_log_writes_user_inserted]]).
  - [ ] 0.5 Per DL8: (A) the confirm note from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` — apply its §0 gate first; plain English; the one fact; options with an honest cost on each ("confirm" / "count from the payment instead" / "count from when the member becomes active" — the last is `-585`'s "Not decided"); evidence last; Hindi shown to BigDev before it goes out ([[user_bigdev_reads_hindi_member_copy]]); committed ALONE; "sent" only once BigDev sends it ([[feedback_shown_to_panel_means_sent]]). The pay-button note: ONE dated line under its RULED header (*"'paid year' in the question means the membership year (`-585`): counted from the day the member had joined and their identity was verified — not from the day they paid"*) — the body stays as put.
  - [ ] 0.6 Dispose every row of "Everything this landing triggers" (dated lines; the NEW items with owners; ⛔ "Closed by" before landing — [[feedback_closure_language_precision]]). Add the **Story 3.19** block to `epics.md` after 3.18 (this story's ACs, summarised) and the dated lines of AC12 (PRD FR-1A, FR-1, architecture §1.14 + time-driven transitions). Dated lines on rows `3-14a`, `3-14b`, `3-17a`, `3-19a` per DL9 / the 3-19a predicate.
  - [ ] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; ~4.5 MB — read first, guard on size, verify it parses). Letters are read LIVE ([[feedback_git_fetch_before_remote_reasoning]]).

- [ ] **Task 1 — The pure core: anchor, anniversaries, fold** (AC: 1, 3, 4)
  - [ ] 1.1 NEW `packages/domain/src/member/membership-year.ts`: `deriveMembershipAnchor(rows)` → `{ lockInStart, identityVerifiedAt, anchor } ` (each `Date | null`); `addMembershipYears(anchor, k)` (UTC, Feb-29 → Feb-28); `anniversaryContaining(anchor, at)`; `foldPaidThrough(anchor, payments)` → `Date | null`. Header comment: the rule table (cite `-585`), the DL choices, and *"⛔ a second definition — 3.19a, 3.17a and the validity payload all read THIS"*.
  - [ ] 1.2 `getMembershipYear(db, memberId, at)` — ONE query over `events_log` (`stream_id = memberId`, `event_type IN ('member.lock_in_entered','member.kyc_completed','member.identity_validation_recorded')`, `occurred_at ≤ at`, ordered by `event_version`) + ONE over `vyawastha_shulk_receipts` (`member_id`, `paid_at ≤ at`, ordered `paid_at, receipt_id`). Domain reads `events_log` via Drizzle directly (it cannot import `@twt/events` — the turbo cycle, `read.ts` header). Parse the marker's `outcome` with `IdentityValidationRecordedPayloadSchema.safeParse` (`member/events.ts`) — a failed parse is ignored.
  - [ ] 1.3 Export through `member/index.ts`. ⚠ Domain can NEVER call a `@twt/contracts` helper ([[project_contracts_domain_bundle_boundary]]); a type-only import closing a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]) — run the unit suite, not just typecheck.
  - [ ] 1.4 Unit tests: AC3's lockstep against `validity-service`'s `addCalendarYears` (put the test in `packages/validity-service/tests/` — it may import both; the domain may not), the `TZ=America/New_York` leg; AC4's table; `deriveMembershipAnchor` over: DigiLocker (`kyc_completed` before `lock_in_entered`), lock-in confirmation (marker only), `pending-valid` confirmation (marker + `kyc_completed` in one tx, same `occurred_at`), `not_confirmed` only, `kyc_manual_fallback` only, a malformed marker payload, a second `lock_in_entered` (DL2).

- [ ] **Task 2 — The status read** (AC: 5, 10)
  - [ ] 2.1 `renewal-read.ts`: `getVyawasthaShulkStatus` reads `getMembershipYear` + `getMemberStateAt` (as-of `at` — the read keeps the bounded replay; only the tick's emit guard moves to the unbounded one, AC7); `deriveVyawasthaShulkStatus` takes `{ paidThrough, everPaid, state, at }`; `addDays` → UTC. Rename nothing on the type except adding `everPaid` (callers: `service.ts:124`, `handlers.ts:465-490`).
  - [ ] 2.2 Rewrite `packages/domain/tests/member/renewal-read.test.ts` (:22-101) on `P`; keep its as-of and leap legs.

- [ ] **Task 3 — The 3.8 tick on members** (AC: 6, 7, 8)
  - [ ] 3.1 `renewal-scheduler.ts`: `selectRenewalCandidates` → DL6's SQL (keep the `pariwarIds` test seam, 3.14 R2-P8); its own READ ONLY tx with `SET LOCAL` timeouts; per candidate: `withPariwarScope` → `getCurrentMemberState` → `getMembershipYear(tx, memberId, now)` → AC2 check (needs `getMemberKycProfile`) → the existing three steps with `validThrough := P`. Never-paid / no-anchor / disagreement ⇒ skip + count. Keep `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`, the `FeeRequiredReader` seam and its SAVEPOINT contract (`:64-80`) exactly.
  - [ ] 3.2 Budget + ring resume (3.14 `lock-in-expiry.ts:163-171`, `:431`); `performance.now()` for the budget (3.14 R2-P6); unwrap `DrizzleQueryError.cause` before classifying pg errors (3.14 R2-P1).
  - [ ] 3.3 `apps/jobs/src/member-renewal-lifecycle.ts`: the `singletonKey` and `toNudge` on `P` (AC8); its own pool (DL6) registered in `apps/jobs/src/boot.ts` beside 3.14's (`:429-433`), with `?sslmode=disable` in jobs test pools (3.14 Debug Log). Cron unchanged (`0 3 * * *` IST, `MEMBER_RENEWAL_LIFECYCLE_CRON`).
  - [ ] 3.4 DL7 per BigDev's answer.
  - [ ] 3.5 `EXPLAIN (ANALYZE, BUFFERS)` on the candidate scan at ≥ 10k members past their first year and ≥ 100k events; record the plan in the Debug Log; an index only with evidence (migration number read live; journal `migrations/meta/_journal.json` + `schema/` in step; PG 16.16 enum-cast trap — fence with `OFFSET 0`, [[project_pg1616_leakproof_cast_index_qual]]; single-id `IN ($1)` folds to `=` — [[project_explain_index_cond_single_element_trap]]).

- [ ] **Task 4 — API** (AC: 9)
  - [ ] 4.1 `handlers.ts`: `/renewal-status` maps the new status; `/status` `validThrough` ← `P`. The two receipt writes (`:164-166`, `:570-572`) stay byte-for-byte (DL4 (A)); add one comment at each: *"the payment's own horizon (FR-1 record) — ⛔ the membership year; renewal reads `member/membership-year.ts` (Story 3.19, `-585`)"*.
  - [ ] 4.2 Rewrite `apps/api/tests/integration/vyawastha-shulk/renewal.spec.ts` legs that seed receipts and expect receipt-derived dates (:138-213, :224-265, :288-304): seed the anchor events (`lock_in_entered` + a verification) and assert on `P`; the early-renew leg asserts the anniversary moved by exactly one year on the grid.
  - [ ] 4.3 Grep every mobile / admin consumer of a confirm response's `validThrough` (`VyawasthaShulkReceiptView`, `vyawastha-shulk.ts:73-104`, `:213-221`); if any screen renders it, it must show the status `paid_through` instead — else record "no renderer" in the Debug Log.

- [ ] **Task 5 — Validity payload, presenter, contracts** (AC: 10, 12)
  - [ ] 5.1 `validity.ts` DTO + `service.ts` `toRenewalPayload` + `types.ts` (`:81-90`) gain `everPaid`; fixtures and the determinism runner updated; the hash-pin warning in `payload.ts` read and honoured. ⚠ Contracts tests run outside `tsc` — a new required field breaks fixtures only at runtime ([[project_contracts_tests_outside_tsc]]).
  - [ ] 5.2 `packages/ui/src/member-status/presenter.ts` reads `everPaid` (~:95 and ~:115); `packages/ui/tests/member-status/presenter.test.ts` gains the "paid, no year yet" leg (⛔ *"No Vyawastha Shulk payment on record"*); `apps/admin/tests/member-status-panel.test.tsx` still passes.
  - [ ] 5.3 Contract doc comments + `emit-openapi.ts` text; regenerate `openapi/v1.yaml` and diff with anchors resolved.

- [ ] **Task 6 — Tests** (AC: 1–13) — every assertion on THIS run's member ids (`pariwarIds` scoping; suites run in parallel — 3.14 R2-P8), never on counts across the DB.
  - [ ] 6.1 Live-DB domain spec (dedicated container — 3.14's precedent; [[index_ci_and_db_tests]]): AC2's lockstep over the seven routes; AC6's three skip counters; fee required ⇒ grace at `P + 1 d`, lapse at `P + 91 d`, reminders at exactly `P + 30/60/75/89` and not `+31`; fee optional ⇒ marker only, once per `P`; payment in grace ⇒ `active` and the NEXT tick's `P` is `G_2` (anniversary unchanged); two concurrent ticks ⇒ one event.
  - [ ] 6.2 Rewrite the fixtures that seed renewal candidates with NO anchor (`apps/jobs/tests/member-renewal-lifecycle.test.ts:35-77`, `member-renewal-fee-optional.test.ts`, `member-renewal-cron-wrapper-live.test.ts`, `packages/domain/tests/integration/member/renewal-fee-switch.spec.ts:33-141`) — one shared test helper that seeds `lock_in_entered` + a verification event + a receipt at chosen instants. ⚠ A seed without `kyc_verified` on `lock_in_expired` leaves the member in `lock-in` silently (10.19) — assert the state you seeded.
  - [ ] 6.3 AC13's reachability spec (fee required: (a)–(c); fee optional: (d)); re-drive `lock-in-expiry-reachability.spec.ts:191-207` on back-dated anchor events.
  - [ ] 6.4 A grep leg (unit, like the source fences in `apps/api` — [[project_source_fence_lives_in_api_unit_suite]]): outside `payment/receipt-*`, `data-export/assemble.ts` and the receipt write, no production file reads `valid_through` / `validThrough` off a receipt.
  - [ ] 6.5 Every new leg is run against a mutant of the code it protects; say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). Dates from the DB ([[project_ist_vs_utc_test_date_window]]); `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]); an assertion after a savepoint rollback cannot fail ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]); flag cache TTL 5 s — seed before the first read or `clearFlagCache()` (3.17 TR13); give each fee-switch reader a leg in BOTH states (3.17 TR15).

- [ ] **Task 7 — Mobile check (no code expected)** (AC: 11)
  - [ ] 7.1 Run the mobile unit suite; every copy / widget test passes unchanged. ⛔ edit `RenewalStatusWidget.tsx`'s gate or `JoiningFeeHomeCard.tsx`.
  - [ ] 7.2 Emulator pass on Home and the membership status screen for a fee-required payer past `P` and a fee-optional payer (run it yourself — [[feedback_run_emulator_pass_without_asking]]; TalkBack non-blocking — [[feedback_talkback_pass_non_blocking]]): the date shown is `P`.

- [ ] **Task 8 — Landing and records**
  - [ ] 8.1 `ci:local` on a fresh dedicated container (known machine-load reds: [[index_ci_and_db_tests]]); the friction-budget gate needs a "Story 3.19 disposition" block ([[project_friction_budget_baseline_ratchet]]); GitHub `ci.yml` on the PR tip is the judge ([[project_code_escrow_mirror_red_on_every_push]]).
  - [ ] 8.2 Land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).
  - [ ] 8.3 Records AT landing only: ledger "LANDED", row `review → done`, the "Closed by" lines (`3.14-R2c-Y1`, 3.8 W2, W5), roster dated lines (Row 66 LANDED line; Row 59 recipe; the leg from Task 0.2). Merging is not go-live ([[project_not_in_production_merge_is_not_golive]]).

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/member/renewal-read.ts` (UPDATE) | `paid_through` = latest receipt's `valid_through`; `daysUntilGraceEnds` = ceil(+91 d − at); grace from state; local `setDate` | reads the anchor + fold; adds `everPaid`; UTC | the shape, the as-of discipline, grace-from-state |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | receipt scan; bounded replay; three steps; fee-switch seam | member scan; unbounded emit guard; `P` keyed; skip counters; budget | event names, offsets, the `FeeRequiredReader` seam, one step per tick, marker before switch |
| `packages/domain/src/member/membership-year.ts` (NEW) | — | the rule | — |
| `packages/domain/src/member/index.ts` (UPDATE) | exports | + the new module | — |
| `packages/domain/src/kyc/identity-verified.ts` (UPDATE — header only) | lists its readers | + this story's lockstep | the predicate |
| `apps/jobs/src/member-renewal-lifecycle.ts`, `apps/jobs/src/boot.ts` (UPDATE) | singletonKey on receipt `valid_through`; shared pool | on `P`; own pool | cron, reader memo, no-op sink |
| `apps/api/src/modules/vyawastha-shulk/handlers.ts` (UPDATE) | status reads receipts | status reads the anchor | the receipt writes, `RENEWABLE_STATES`, the switch reads and their error policies (confirm: error ⇒ required; submit: 503; status: error ⇒ optional) |
| `packages/contracts/src/payments/vyawastha-shulk.ts`, `…/members/validity.ts`, `…/notifications/renewal-reminder.ts`, `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` (UPDATE) | docs say `paid_at + 365 d` | docs say `P`; validity DTO + `everPaid` | wire names |
| `packages/validity-service/src/{service,types}.ts` (UPDATE) | maps the receipt status | maps the anchor status + `everPaid` | ⛔ any fee-switch read; `VALID_STATES`, `deriveIsValid`, `deriveIsAssignable` |
| `packages/ui/src/member-status/presenter.ts` (UPDATE) | `everPaid = paidThrough !== null` | reads `everPaid` | every other headline rule |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)
- The reducer (`member/state.ts`), the event registry, every payload schema, `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`, event names (`member.valid_through_reached` keeps its name — the architecture vocabulary).
- `members.state` — only `projectMemberState` writes it (DB trigger + `member-state-invariant` gate).
- `VALID_STATES` / `ACTIVE_STATES` / `deriveIsValid` / `deriveIsAssignable` (`payload.ts`).
- `RenewalStatusWidget.tsx`'s fee-optional gate and `JoiningFeeHomeCard.tsx` (row `3-19a`); every `common.json` value.
- The receipt table, its `valid_through` write, its indexes (0028 stays — other readers).
- The 3.14 lock-in producer (`lock-in-expiry.ts`) — the anchor READS its event, never changes it.
- FR-12 tenure (`joined_at` / `signup_initiated`) — a different anchor ([[feedback_trace_internal_state_never_cite_decision_text]]).

### Facts already established (do not re-investigate)
- `member.kyc_completed` has exactly two emitters: DigiLocker confirm (`kyc.handlers.ts:342`, from `pending-kyc`) and staff confirmation from `pending-valid` (`identity-validation.ts:505`). The manual route emits `member.kyc_manual_fallback` (`state.ts:76-78`).
- A staff confirmation while the member is in `lock-in` appends ONLY `member.identity_validation_recorded` (`identity-validation.ts:482-495`); staff may check only `lock-in` / `pending-valid` (`:93`), and `already_verified` blocks a second check (`:118`) — so a confirmation is final today.
- `member.lock_in_entered` has one emitter (`enter-lock-in.ts:147-160`), in the same tx as `vyawastha_shulk_paid` or `joining_submitted`, under advisory lock `member_joining:<id>` (`:90`).
- `occurred_at` = tx-start `now()` (`schema/events_log.ts:80-82`).
- The 3.8 tick reads the fee switch only through the injected `FeeRequiredReader` (`apps/jobs/src/member-renewal-lifecycle.ts:54-90`, `SAVEPOINT renewal_joining_fee_flag`, memoised per Pariwar per tick, errors memoised too); a reader throw skips that candidate.
- A receipt is written on joining confirm even while the fee is optional (a payer's Confirm is their Submit — `-522` F4 A), so a fee-optional payer is a renewal candidate today and gets the Day-0 marker.
- `receipt-read.ts` `getLatestReceipt` / `getLatestReceiptAt` order by `paid_at DESC`; other receipt readers use `paid_at`, not `valid_through` (`claim/membership-check-read.ts:94-109`, `claim/fee-bank-date-read.ts:147-205`, `attribution-code/brought-in.ts:177-178`, `member-attribution/read.ts:212`) — untouched.
- No `renewal_due` / `renewalDue` exists anywhere. No admin column shows `valid_through`. No copy key says "paid year" (the phrase lives only in the pay-button note).
- `project-context.md` does not exist in this repo — the persistent facts are `_bmad/custom/bmad-create-story.toml`; the review checklist is `_bmad/custom/load-bearing-invariant-checklist.md` (families 1–13).

### Existing patterns to reuse (do not reinvent)
- The 3.14 tick (`packages/domain/src/member/lock-in-expiry.ts`): scan on its own READ ONLY tx (`:195-233`), LATERAL join to the latest `lock_in_entered` (`:246-266`), per-candidate `withPariwarScope` + `SET LOCAL` timeouts, outcome classification (55P03, `MemberStreamConcurrencyError`), ring resume (`:163-171`, `:431`), own pool. Its jobs glue `apps/jobs/src/member-lock-in-expiry.ts` (budget, expiry, `retryLimit 0`, one aggregated alarm per tick).
- `getLockInClock` / `deriveLockInClock` (`member/read.ts:300-348`) — the as-of events read + pure derive split.
- `validity-service/src/calendar.ts` `addCalendarYears` — the leap rule to match.
- The idempotent-write shape: COMMIT, then `recordResult` ([[project_idempotent_write_handler_shape]]); 23505 needs a SAVEPOINT ([[project_domain_limit_clamp_and_savepoint_retry]]).

### Traps recorded by earlier stories (read the story where one applies)
- 3.8: leap-safe calendar math, never fixed-ms; "re-run adds nothing" needs a fresh member per test.
- 3.14: R2-P1 (`DrizzleQueryError.cause`), R2-P4 (pre-skip not-due in TS), R2-P8 (`pariwarIds` scoping); `projectMemberState`'s `finally` can mask the real error with 25P02 (`3.14-R2-W1`).
- 3.17: TR4 (`vyawastha_shulk_paid` is ALSO the renewal event), TR10 (IST dates via `istDateOf`), TR13 / TR14 / TR15 (flag cache, SAVEPOINT, both switch states).
- IN-subquery + `SKIP LOCKED` over-claims — use a MATERIALIZED CTE if the scan ever claims rows ([[project_in_subquery_limit_skip_locked_overclaim]]).
- Drizzle correlated subquery with a same-named outer column is a tautology ([[project_epic6_drizzle_correlated_subquery_bug]]) — DL6's SQL is raw `client.query`, like 3.14's.
- Markdown `**cl.3**` inside a JSDoc closes it ([[project_markdown_emphasis_closes_jsdoc]]); Prettier is not enforced — hand-format ([[project_prettier_not_enforced]]).

### Project Structure Notes
- The scheduler stays in `apps/jobs/src/` (3.8 / 3.14 precedent; architecture's `apps/jobs/scheduler/` deviation is already recorded at §1.14's 3.14 line).
- No new package ([[feedback_no_premature_package]]); no new library; no migration expected (DL1 (A), DL6 without an index).

### Latest technical information
- No dependency changes. pg-boss 12.x (architecture ~805) — `singletonKey` semantics unchanged from 3.8; Drizzle as used by 3.14. Nothing in this story needs a version lookup.

### Previous-story intelligence (3.14, landed 2026-12-12, PR #392)
- Its test conventions: a dedicated container per story (`postgres:16.16-alpine`; 3.14 used :5487 / :5488); jobs files that build their own pools need `?sslmode=disable`; EXPLAIN at 10k / 100k measured 45 ms with jit off (no index); `ci:local` 41/42 with a known load-timing mobile red, passing solo ×3.
- It deliberately left 3.8 unaltered and put a payer (not a free member) in its grace leg — this story re-drives that leg on the anchor (AC13).
- R2c-D1 → `-586` → row `3-19a`: the widget gate comment is the fence this story must not cross.

### Git intelligence
- `580ef3c4` (3.14 LANDED records), `d2e5371c` (round-2 verification), `02afb516` (the `-586` records), `e27d811f` (`RenewalStatusWidget` header comment only), `fd13a4b6` (the pay-button note). Records-only commits are committed alone and titled `records(3.x): …`; governance `governance(3.x): …`; docs `docs(3.x): …`.

### References
- `.decision-log.md` `2026-12-12-585` (the rule; items 1–7; Supersedes FR-1A's anchor by name), `-586` (row 3-19a; item 2's "year"), `-584` Q1 A, `-524` item 6, `-522` F4 A, `-515` Q1 B / Q3 A.
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` FR-1A (:245-263), FR-1 (:221-240), FR-12A (:407-450).
- `_bmad-output/planning-artifacts/architecture.md` §1.14 (~1255-1277), time-driven transitions (~1294-1299), time source (~1104-1113), Hook 3 (~1185-1193).
- `_bmad-output/planning-artifacts/epics.md` Story 3.8 (~1947-1967), 3.14 (~2113-2143), 3.17 (~2314-2334).
- Story files: `3-8-annual-renewal-…md` (Decisions 1–5, W1–W8), `3-14-lock-in-expiry-producer.md`, `3-17-joining-and-renewal-fee-optional-switch.md` (DL7, F12, W2, W9, W24, TR4–TR15).
- `deferred-work.md` `3.14-R2c-Y1`, `3.14-R2c-D1`, `3.14-N2`, "Grace when the fee is made required", 3.17 W2 / W9 / W24, 3.8 W1–W8.
- `docs/launch-gate-inventory/inventory-roster.md` Rows 59, 66.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-pay-button-for-paid-members.md`; `…/trustee-panel-routing-note-TEMPLATE.md`.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-13 — Story created (`bmad-create-story 3.19`): ultimate context engine analysis completed — comprehensive developer guide created. DL1–DL9 PROPOSED for BigDev at Task 0.2; ⛔ code before Task 0.

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-13 | v1.0 | Created from `-585` / `-586`, the row block, `deferred-work.md` `3.14-R2c-Y1`, and a code trace at `580ef3c4`. |
