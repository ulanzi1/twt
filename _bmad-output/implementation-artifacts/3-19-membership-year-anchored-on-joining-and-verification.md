---
baseline_commit: 580ef3c4
---

# Story 3.19: A Member's Membership Year Starts When They Have Joined and Their Identity Is Verified — Payment Never Moves It `[PRIMITIVE]`

Status: in-progress

<!-- Created by `bmad-create-story 3.19` on 2026-12-13, on `story/3-19-membership-year-anchored-on-joining-and-verification` (own worktree
     `.claude/worktrees/3-19-membership-year-anchor`, from `origin/main` `580ef3c4`, fetched).
     ⚠ `epics.md` has NO Story 3.19 section — only the 3.14 LANDED line (~2115) names the row. The scope lives in decision `2026-12-12-585`
     (author-commit, BigDev), the `sprint-status.yaml` comment block above row `3-19-…` (cite by row block, never by line number), and
     `deferred-work.md` `3.14-R2c-Y1`. Task 0.6 adds the missing `epics.md` block (3.14's Task 0.6 precedent). -->

## Story

As a member of a Pariwar,
I want my membership year to start on the day I have both joined and had my identity confirmed — and to come round on that same date every year, whenever I pay —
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
| **Lock-in start** `L` | `occurred_at` of the member's **first** `member.lock_in_entered` event (the joining one — Submit, or payment) = the row with the lowest `event_version`. Its ONE emitter is `enterLockIn` (`apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts:147-160`), once per member. | `-585` item 1; DL2 |
| **Identity-verified date** `V` | The NEW column `member_kyc_profiles.identity_verified_at` (DL1 (C')): the moment the member's profile FIRST became verified under THE definition (`isKycIdentityVerified` — `verification_strength = 'aadhaar_kyc'` OR `trustee_verified`, `kyc/identity-verified.ts:21-24`). Maintained by a `BEFORE INSERT OR UPDATE` **trigger** on the table — so every write path is covered, including the two writers that can make a profile verified (`upsertMemberKycProfile` — the DigiLocker `callback` upsert, `kyc.handlers.ts:257`; `markKycTrusteeVerified` — staff `confirmed`, `identity-validation.ts:477`), which stay UNCHANGED (3.13's narrow UPDATE stays narrow), and the 30 test files that insert profiles directly: `verified(NEW) ⇒ COALESCE(OLD.identity_verified_at, NEW.identity_verified_at, now())` (INSERT: an explicit value is honoured, else `now()`; UPDATE: write-once — the first value stands), `¬verified(NEW) ⇒ NULL`. (⛔ `updated_at`, which both writers bump.) A DB **CHECK** `((identity_verified_at IS NOT NULL) = (verification_strength = 'aadhaar_kyc' OR trustee_verified))` is the backstop — a disagreement cannot be stored even with triggers off (`session_replication_role = 'replica'` disables triggers, never CHECKs). A `not_confirmed` decision never sets it; `kyc_manual_fallback` / `documents_uploaded` (typed-in routes) never set it. No KYC row ⇒ `V = null`. As-of reads use `identity_verified_at ≤ at` (deterministic: write-once). | `-585` item 1; DL1 (C') |
| **Anchor** `A` | `max(L, V)`. If either is missing ⇒ **no year yet** (`null`). DigiLocker always precedes lock-in (initiate refuses outside `pending-kyc`, `kyc.handlers.ts:155-161`; `V` = the callback's upsert, before `confirm`), so a DigiLocker member's `A = L`; a typed-in member's `A` = the day staff confirmed them. A member whose DigiLocker callback lands AFTER they took the typed-in route (the callback has no state check — `kyc.handlers.ts:186-275`; `3.14-R2-W3`) gets `V` = that callback's moment — they are verified, `active`, and now have a year. | `-585` item 1; consistent with `-584` Q1 A |
| **Anniversary** `G_k` | `A + k` calendar years (k ≥ 1), computed in UTC; a 29 Feb anchor falls on 28 Feb in a non-leap year (the same rule as `packages/validity-service/src/calendar.ts:23-35` `addCalendarYears`). `G_0 = A`. Membership year k = `[G_{k-1}, G_k)`. | `-585` item 2 |
| **Paid through** `P` | The fold of the member's payments (receipts ordered by `paid_at`, then `receipt_id`) over the anniversary grid — DL3 (A): `P := null`; for each payment at `p`: let `k` = the year containing `p` (`k = 1` if `p < A`); if `P === null` or `P ≤ G_{k-1}` ⇒ `P := G_k` (the payment pays the year it falls in — late, in grace, or after a lapse); else ⇒ `P := P + 1 year` on the grid (`G_{j+1}` where `P = G_j` — a prepayment pays the next unpaid year). No anchor ⇒ `P = null` even if the member paid. **Every receipt counts, whether or not a state event came with it**: the joining confirm writes a receipt from any non-terminal state and, from `lock-in` onward, appends no event (`handlers.ts:250-251`) — a fee-optional Submit-joiner's later payment travels exactly that route, so the fold is receipt-based, never event-based. | `-585` items 2–3; DL3 — part (i) author's, part (ii) PROPOSED for the Panel (DL3 / DL8) |
| **Ever paid** | ≥ 1 receipt with `paid_at ≤ at`. Independent of the anchor. | DL5 |

Consequences, each pinned by a test: paying never moves `G_k`; a payer in grace returns to `active` and the next anniversary is unchanged (`-585` item 3); a
member who paid while unverified gets `P` the moment they are verified (the fold is recomputed from events every read — deterministic, replayable, FR-12A);
grace starts on `P + 1 day`, lapse on `P + 91 days`, reminders on `P + 30/60/75/89` — and **only where the Pariwar's fee is required** (`-524` item 6, unchanged).

## ⚠ Policy meaning (AI-10-1 — REQUIRED in this file; the dev agent reads it here, not in the ledger)

This story **changes a predicate that gates a member's access to a benefit**: the date from which renewal grace and **lapse** are counted where the fee is
required. A member in `lapsed-unpaid` is not `is_valid` (FR-1A: *"not eligible to claim or contribute"*; `packages/validity-service/src/payload.ts:68-72`
`VALID_STATES` excludes it) — so the day a lapse falls decides whether a family is helped (`-585` Policy meaning: *"a family's eligibility can turn on it"*).

**The one sentence, in the member's terms (CONFIRMED as written by BigDev, 2026-12-13, Task 0.2; the Panel gets it as a non-blocking confirm, DL8):**
> *"Your membership year starts on the day you have both joined and had your identity confirmed, and comes round on that same date every year — paying early,
> late or during the three months' grace never changes the date; until your identity is confirmed you have no membership year; while your Pariwar's fee is
> optional, nothing ends because you have not paid."*

("Confirmed", ⛔ "checked": a member staff checked and recorded `not_confirmed` has no year — and the ruled member words say "confirmed", `-584` Q2 (b) A.)
⚠ "Nothing ends" holds only while the fee STAYS optional: when a Pariwar makes it required, a payer whose `P + 91 d` passed while it was optional is graced
and lapsed on consecutive ticks — `deferred-work.md` "Grace when the fee is made required" (ii), row `3-17a`, unchanged by this story.

What moves, for whom (fee REQUIRED — the only setting where any of it bites):

| Member | Today (payment-anchored) | After this story |
|---|---|---|
| DigiLocker, paid at joining | year from payment ≈ lock-in start | **same day** (`A = L`, and payment starts lock-in) — no change |
| Typed-in, staff confirmed on lock-in day N | year from payment (day 0) | year from day N — the renewal falls **N days later** |
| Typed-in, confirmed from `pending-valid` after M months | year from payment | year from the confirmation — **later**; until confirmed there is no year (they are not covered either, `-584` Q1 A) |
| Pays 20 days early | next date = payment + 1 year (moves ~20 days earlier) | next anniversary unchanged; the payment covers the next year |
| Pays on grace day 40 | next date = payment + 1 year (moves 40 days later) | next anniversary unchanged (`-585` Cost 2: *"a member who pays late renews on the same day next year"*) |

**Checked against the Niyamavali — read 2026-12-13 at `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md` (outside this repo,
[[project_legal_corpus_private_repo_split]]): AGREES.** §2.1: membership needs **all** of registration, identity verification (KYC), payment and
admission — the anchor's "joined ∧ verified" is (a) + (b). §2.3 (two bullets): *"Membership renews **annually** on payment of the renewal Vyawastha Shulk."* ·
*"A **[[3-month]] grace period** applies after the renewal due date. Non-renewal within grace moves the member out of good standing per Part 3 and may be
treated under R7(C) (long gap → new-registration treatment)."* — it fixes the annual cycle and the grace but never says from what date the year runs; the new
anchor keeps both. Its R7(C) sentence bears on DL3 part (ii) (what a payment after a lapse buys) — carry it into that question's evidence. §2.2 (*"First-time
signup is mandatory-upfront with no grace"*; *"a new member's beneficiary eligibility is locked for **[[15 days]]** after fee payment"*) is already departed
from while the fee is optional — `-522` F5 B's accepted cost, not this story's. The Niyamavali is a rulebook, not ratified
([[feedback_niyamavali_rulebook_not_spec]]) — it can never block; Task 0.3 re-reads §2.1–§2.3 and records the result in the decision entry.

## Acceptance Criteria

1. **ONE definition of the anchor, pure.** A NEW pure domain function (DL-placement: `packages/domain/src/member/membership-year.ts`) computes `L`, `V`, `A`
   and `P` exactly as "The rule" table says, from the member's `lock_in_entered` rows, their profile's `identity_verified_at` and their receipts; a DB reader
   `getMembershipYear(db, pariwarId, memberId, at)` (`pariwarId` because receipt readers filter on it — `receipt-read.ts:57`) feeds it **only** events with
   `occurred_at ≤ at`, `identity_verified_at ≤ at` (else `V = null`) and receipts with `paid_at ≤ at` (as-of, like `getLockInClock` `read.ts:330-348`).
   `at` may be `null` = **unbounded** — the tick's form (AC7). `V` is **never** read from `member_kyc_profiles.updated_at` / `created_at` (both writers bump
   `updated_at` — `kyc/profile-write.ts:66-82`, `:99-115`), from `member_identity_validations.decided_at`, or from events. A malformed `lock_in_entered`
   payload does not matter (only `occurred_at` is read).
2. **`V` agrees with THE definition of "verified" — by the database, not a runtime check (DL1 (C')).** ONE migration adds
   `member_kyc_profiles.identity_verified_at timestamptz NULL`, the trigger and the CHECK in "The rule" (production holds no member — `-585` item 6 — so no
   real backfill; but a local / seeded DB already holds verified rows, so BEFORE adding the CHECK the migration sets `identity_verified_at = updated_at`
   on every verified row — the best instant those rows carry; ⛔ adding the CHECK first, which fails on them). The two writers are NOT edited.
   A live-DB test: (a) for every route — DigiLocker; typed-in `self_declared` confirmed in `lock-in`; confirmed from
   `pending-valid`; `documents_uploaded` confirmed; typed-in never confirmed; `not_confirmed`; `not_confirmed` then `confirmed`; no KYC row; and the
   DigiLocker callback landing AFTER the typed-in route (`kyc.handlers.ts:412` refuses the typed-in route only when a DigiLocker profile already exists;
   the callback has no state check) — asserts `(identity_verified_at !== null) ⇔ isKycIdentityVerified(getMemberKycProfile(...))` and that the value is the
   moment of the verifying write; (b) a second verifying write (e.g. the callback over a staff-confirmed profile) leaves the value UNCHANGED; (c) with
   triggers off, a direct UPDATE that breaks the equivalence is REJECTED by the CHECK (23514) — proven RED by dropping the CHECK; (d) a direct INSERT of a
   verified row with no value gets `now()`, with an explicit value keeps it (the fixtures' path) — proven RED by dropping the trigger. No runtime
   agreement check, no skip arm, no alarm for it. The migration's trigger function and the CHECK carry the predicate in SQL — a mirror of
   `isKycIdentityVerified`, pinned by (a). The header of `identity-verified.ts` (line ~10 lists its readers) gains this story's column and the CHECK as the definition's DB mirror —
   ⚠ a future change to `isKycIdentityVerified` must change the CHECK in the same story (the header says so).
3. **Anniversaries are leap-safe calendar years in UTC.** `addMembershipYears(anchor, k)` (domain — the domain cannot import `@twt/validity-service`) equals
   `validity-service`'s `addCalendarYears` on every input a test throws at both (a lockstep unit test over: 29 Feb anchors, 31 Dec 23:59:59.999 UTC, an
   IST-midnight instant, k = 1…5); a test under `TZ=America/New_York` proves no local-time arithmetic (precedent `apps/admin/tests/marketplace-derive.test.ts:405`,
   3.14 Task 1.3). ⛔ `setFullYear` / `setDate` (the local-time trap the receipt code carries).
4. **Paid-through is the fold (DL3), and paying never moves an anniversary.** A pure unit table pins, at minimum: joining payment before `A` ⇒ `P = G_1`; no
   payment ⇒ `P = null`, `everPaid = false`; payment but no anchor ⇒ `P = null`, `everPaid = true`; paid at joining, then 20 days before `G_1` ⇒ `P = G_2`;
   paid at joining, then on `G_1 + 40 d` (grace) ⇒ `P = G_2` (**not** `G_1 + 40 d + 1 y`); paid year 1, nothing in year 2, paid in year 3 ⇒ `P = G_3`
   (reachable: `RENEWABLE_STATES` includes `lapsed-unpaid`, `handlers.ts:64`); the joining payment plus two more prepayments in year 1 ⇒ `P = G_3`; a
   Submit-joiner (fee optional) who pays in month 5 ⇒ `P = G_1`; two joining receipts before `A` (a duplicate confirm, or a gate-failed first attempt —
   `claim/membership-check-read.ts:10-16`) ⇒ `P = G_2`; a payment exactly AT `G_{k-1}` belongs to year k; the order of two receipts with the same `paid_at`
   is decided by `receipt_id` (deterministic). The rows that DL3 part (ii) puts to the Panel (repeated prepayments; a payment after a lapse) are pinned to
   (A) and named in the test so a different ruling is a one-table change.
5. **The status read takes its dates from the anchor.** `getVyawasthaShulkStatus(db, pariwarId, memberId, at)` (`renewal-read.ts:107-119`) returns the SAME shape
   (`validThrough` ⇒ now `P`; `daysUntilGraceEnds = max(0, ceil((P + 91 d − at)/DAY))`; `inRenewalGrace` still from the replayed STATE, never date arithmetic —
   3.8 Decision 2) **plus `everPaid: boolean`** (DL5). `GRACE_END_OFFSET_DAYS = 91` stays; its `addDays` becomes the UTC form. Every input is read as-of
   `at` (receipts `paid_at ≤ at`, events `occurred_at ≤ at`, `identity_verified_at ≤ at`) so the FR-12A payload stays deterministic and replayable (`prd.md` FR-12A). `getLatestReceiptAt`
   is no longer called here — this was its ONLY reader; delete it (and its test) unless a grep at the pin finds another. `getLatestReceipt` stays (`/status`'s
   `paid`).
6. **The 3.8 job scans MEMBERS, keyed on `P`.** In this order (DL6):
   - **Scan** (`selectRenewalCandidates`, its own READ ONLY tx, `SET LOCAL lock_timeout` / `statement_timeout` / `jit = off`; the `pariwarIds` seam kept):
     `members` in state `active` / `active-in-grace` for which EXISTS any `member.lock_in_entered` (⛔ "the latest" — 3.14's LATERAL join; a later lock-in
     would break the bound) with `occurred_at + 1 year ≤ now + 1 day` (conservative: `A ≥ L`
     ⇒ `G_1 ≥ L + 1 y`, and `P ≥ G_1` for any payer; the day's margin absorbs `interval '1 year'`'s session-TimeZone arithmetic around 29 Feb — or compute
     `AT TIME ZONE 'UTC'`). ⛔ a "receipt exists" filter (it would make the never-paid counter dead); ⛔ `GREATEST(L, V)` (Postgres ignores NULLs —
     `GREATEST(L, NULL) = L`). It RETURNS, per member: the `lock_in_entered` rows (`occurred_at`, `event_version`), `member_kyc_profiles.identity_verified_at`, and
     the receipts (`array_agg` of `paid_at`, `receipt_id`, ordered — every receipt the scan's snapshot sees, unbounded) — so TypeScript calls the SAME
     functions (AC1–AC4); ⛔ a second SQL copy of the fold.
   - **Pre-classify in TypeScript, before any per-candidate tx** (3.14 R2-P4), first match wins: (1) no anchor (`L` or `V` null) ⇒ skipped, counted;
     (2) never paid ⇒ skipped, counted (row `3-17a` widens THIS arm — leave a one-line pointer comment); (3) `now < P` ⇒ not due, dropped **uncounted** — EXCEPT state `active-in-grace` with `now < P`: skipped, **counted** (`paidInGrace`) and in the
     aggregated alarm (a paid member left in grace — the DL7 race, or a joining-route Confirm from `active-in-grace`, which `LOCK_IN_OR_PAST` admits,
     `enter-lock-in.ts:42`, and which stores the receipt and appends nothing, `handlers.ts:250-251`; untreated, `grace_expired` would lapse them at
     `G_2 + 91 d`). Only the rest open a per-candidate tx, which re-reads and re-classifies under the key (AC7) — a staff confirmation or a payment may
     have landed since the scan. A test hook `afterPreClassify` (the `afterJoiningStateRead` shape — `fee-optional.spec.ts:295`) runs between
     pre-classification and the candidate tx, so Task 6.1 can commit a payment in exactly that window.
   - **Per candidate**, with `P` read UNBOUNDED under the key (AC7), the existing three steps with `validThrough := P`: (1) the Day-0 marker
   `member.valid_through_reached` once per `P` (`hasValidThroughReachedSince` keyed on `occurred_at ≥ P`) — still before the fee-switch read, a fact not a
   consequence (3.17 DL7); (2) `grace_entered` at `P + 1 d` / `grace_expired` at `P + 91 d`, one step per tick, **only where `isFeeRequired`** (the
   injected reader, unchanged — 3.17 DL7; `renewal-scheduler.ts:227-236`); (3) reminders on the IST date of `P + 30/60/75/89`, fee required only.
   The tick result carries the three named counters (`noAnchor`, `neverPaid`, `paidInGrace`); the jobs glue logs ONE aggregated line per tick for
   `noAnchor` (an `active` member with no year — should be zero: `active` needs a verified identity, 3.14) and `paidInGrace` (3.14 R2-P5's shape) and stays silent on `neverPaid` (it is the normal fee-optional population). Event names, payload
   schemas, the reducer and the reminder offsets are **unchanged**.
7. **Not twice, not early, not backdated — 3.14's discipline.** Per candidate, in its own `withPariwarScope` tx, in this order (3.14
   `lock-in-expiry.ts:15-30`): (a) `SET LOCAL lock_timeout` / `statement_timeout`; (b) ⭐ the claim INTAKE advisory key FIRST (`lockAndReadDeathReport`,
   `claim/death-report-lock.ts` — the key staff's identity check also takes, so the tick and a staff confirmation SERIALISE; the report it reads is
   ignored) — **unconditional**, whatever BigDev answers on DL7; (c) the CURRENT state, replayed unbounded (`getCurrentMemberState` — ⛔ the `members.state`
   cache, ⛔ the bounded `getMemberStateAt`; 3.14 Facts: *"bounded readers must not assume monotonic `occurred_at`"*); (d) the year **unbounded**
   (`getMembershipYear(tx, pariwarId, memberId, null)`) — ⛔ as of the tick's `now`: a renewal payment committed after the tick started has `paid_at` >
   `now`, so an as-of read would see `P = G_1` beside an `active` state and append `grace_entered` to a member who has just paid (the same read takes
   `identity_verified_at` — a staff confirmation serialised by the key is seen); (e) re-classify (AC6) and run the steps. Re-run / double tick / two CONCURRENT ticks on one due member append exactly one event (a
   `Promise.all` leg that waits for both ticks to show in `pg_locks` before releasing a held key — 3.14's `lock-in-expiry.spec.ts:236-254` shape; the
   sequential leg alone cannot fail the mutant); `occurred_at` is the DB `now()` (`projectMemberState` never sets it); a per-candidate failure is logged and
   skipped, never aborting the tick (3.8 P3). A SAVEPOINT is needed only around a read whose error is CAUGHT and the tx continued (the fee reader — 3.17
   R5/R46, 25P02 otherwise); a failed anchor / KYC / state read throws and rolls that candidate back.
8. **The reminder key and nudge carry `P`.** `apps/jobs/src/member-renewal-lifecycle.ts` builds the `singletonKey` as `${memberId}-${P.toISOString().slice(0,10)}-${offset}`
   (`:104-106`) and the nudge's `valid_through` (`packages/contracts/src/notifications/renewal-reminder.ts:36-44`) as `P` — the contract field name is kept;
   its doc comment says it is the membership-year date the member is paid through, not a receipt's.
9. **The API: two reads change, the receipt write does not.** `/renewal-status` (`handlers.ts:465-490`) maps the new status (wire names unchanged —
   PRD FR-12A fixes `paid_through` / `days_until_lapse`; 3.8 kept them); `/status` `validThrough` (`handlers.ts:447`) becomes `P` (undefined when `P` is null).
   The receipt's own `valid_through` column keeps being written as today (DL4 (A) — the payment's own horizon, FR-1 back-proof record) and keeps being
   echoed in the confirm responses' receipt view (`handlers.ts:179`, `:232`, `:635` — `VyawasthaShulkReceiptView`); it MUST NOT be read by any renewal,
   status or validity path after this story — the fence in Task 6.4 proves no such reader remains. `renewConfirm`'s `RENEWABLE_STATES` and its flow are
   unchanged; a renewal from `active` is now a prepayment (AC4) — `renewal.spec.ts:288-304`'s expectation is rewritten to "the status `paid_through` moves
   to the next anniversary", never "> 360 days from now". `/status` `validThrough` is undefined for a payer with no year yet — `apps/api/tests/integration/vyawastha-shulk/vyawastha-shulk.spec.ts:589`
   (`expect(after.body.validThrough).toBeDefined()`, a typed-in member seeded by `kyc_manual_fallback`, `:65-69`) is rewritten to seed a verification
   event and assert `P`, plus a leg asserting `undefined` for the unverified payer.
10. **The validity payload and the status presenter tell the truth for a payer with no year.** `MemberValidityPayloadDto.vyawasthaShulkStatus`
    (`packages/contracts/src/members/validity.ts:57-64`) gains `everPaid` (DL5), mapped in `packages/validity-service/src/service.ts:239-246`. The presenter
    (`packages/ui/src/member-status/presenter.ts`) reads `everPaid` — ⛔ `paidThrough !== null` — for the `expired-renewable` / `pending-onboarding` choice
    (~:95-101) and in `vyawasthaShulkSection` (:114-123), whose three branches become: `!everPaid` ⇒ `vsNeverPaid`, status `warn` (as today);
    **`everPaid ∧ paidThrough === null` (paid, no year yet) ⇒ `detailKeys = []`, status `ok`** — ⛔ `vsNeverPaid` (*"No Vyawastha Shulk payment on
    record"*, `common.json:382` — a lie), ⛔ `vsPaidThrough` (it would render with a null date), ⛔ a new key (AC11); `paidThrough !== null` ⇒ today's
    branch unchanged. A presenter test pins each branch. The `view-model.ts:77-78` doc comment ("null when never paid") is corrected. Every fixture of the
    `.strict()` DTO gains `everPaid` — a fixture without it reads as falsy and flips the headline to `pending-onboarding`:
    `packages/validity-service/tests/{determinism-runner.ts:80, payload.test.ts:37, redaction.test.ts, restoration-discipline-fold.test.ts}`,
    `packages/validity-service/tests/integration/moderation-validity.spec.ts`, `packages/ui/tests/member-status/{presenter,moderation}.test.ts`,
    `packages/ui/tests/contribution-disclosure/presenter.test.ts:40`, `apps/admin/tests/{verifier-console.test.tsx:62, member-status-panel.test.tsx}`,
    `apps/jobs/tests/assignable-roster.test.ts:71` — and a repo grep for the DTO's other fixtures at the pin. The validity service MUST NOT read the fee
    switch (`governance_boundary.yaml:322-326` — a PROHIBITED flag root; `registry.ts:313-314`); `everPaid` does not depend on it.
11. **No member words change, and the 3-19a seam is untouched.** ⛔ any `packages/i18n/locales/{en,hi}/common.json` value or admin copy
    (`apps/admin/src/modules/member-status/i18n-en.ts`); ⛔ the gate at
    `apps/mobile/components/renewal/RenewalStatusWidget.tsx:62-65` (its header, `:10-18`: *"⛔ change this gate outside that row"* — row `3-19a`);
    ⛔ `JoiningFeeHomeCard.tsx`'s `joiningFeeCardFor`. The dates the existing lines show (`renewal.paid_through_label` + date, `RenewalStatusWidget.tsx:121-123`;
    `memberStatus.validThrough`, `apps/mobile/app/(membership)/index.tsx:61-65`; admin `MemberStatusPanel.tsx:71-75`) now show `P`. Where the fee is
    REQUIRED, "Membership valid until …" / "Valid through …" are true of `P`. ⚠ Where it is OPTIONAL they are not fully true for a payer past `P`: the status
    screen (`index.tsx:60-65`, `:102-106`) still shows "Valid through" `P`, `vsPaidThrough` (*"Your contribution is paid for the current cycle."*) and
    `vsDaysUntilLapse` (*"Days remaining until lapse."*, `common.json:381-384`) — and `-585` item 4 says "lapse" words appear only where the fee is required.
    This was already so with receipt dates; the validity service may not read the switch (AC10), so the fix is a copy / client decision outside this
    story: a NEW trigger item (owner BigDev, or row `3-19a`) citing `-585` item 4 — ⛔ fixed here. Every existing mobile copy test
    (`ruled-copy-q2-resolves.test.ts`, `renewal-status-widget.test.ts`, `fee-optional-copy-resolves.test.ts`) passes **unchanged**.
12. **Contracts and documentation stop saying `paid_at + 365 d`.** The doc comments at `packages/contracts/src/payments/vyawastha-shulk.ts:150-160`, `:174-186`
    (and the receipt's `validThrough` doc at `:73-82` — DL4's meaning), `packages/contracts/scripts/emit-openapi.ts` (~2923, ~2992-2995, ~3027) and the
    regenerated `openapi/v1.yaml` (`/status` at ~17868, ~17947, ~17989 — find each by text, not number) say what each date now is (regenerate with
    `pnpm contracts:emit-openapi`, check with `contracts:check-openapi-determinism`; compare with YAML anchors resolved —
    [[project_openapi_yaml_anchor_renumbering]]). PRD FR-1A gets a dated `-585` line superseding its anchor bullet **by name** (the rest stands — `-585`
    Supersedes); PRD FR-1's receipt back-proof line gets a dated pointer (the honest answer to "was this member paid on day D?" is AC4's fold as of D);
    PRD FR-12A (`:421-422`) gets a dated line for `everPaid` on the validity payload; architecture §1.14 (~1255-1277), "Time-driven transitions" (~1294-1299:
    *"`active` → `active_in_grace` on `valid_through + 1 day`"*) and epics.md Story 3.8 (~1957-1959: *"+1 day past `valid_through`"*) get a dated line.
    Before landing these say "Story 3.19 builds: `valid_through` here becomes `P`"; the "now means `P`" form is written only at landing (Task 8.3 —
    [[feedback_record_unattested_no_backfill]]).
13. **Reachability, end to end, on the real producers.** A live-DB spec drives both joining routes through the real handlers and the real 3.14 tick, with the
    fee REQUIRED for the Pariwar. **How time is moved:** the tick always runs at the real `now` (a future `now` breaks the "once per `P`" marker — its real
    `occurred_at` is earlier than a future `P`, so every tick would append one). A member's history is shifted back by Δ **as a whole**, triggers off
    (`session_replication_role = 'replica'` — the events_log guard is a BEFORE UPDATE trigger, `0001_events-log.sql:42-49`): `lock_in_entered`, the joining
    event (`vyawastha_shulk_paid` / `joining_submitted`), the profile's `identity_verified_at` where it precedes lock-in (the CHECK still holds — a non-null
    value moved to another), and the receipt's `paid_at` together — moving only the anchor would leave the receipt's real `paid_at` in year 2 (`P = G_2`, never due). Back-dating by UPDATE does not fire `0036`'s cache
    invalidation (INSERT only) — read validity only after the shift, or clear the cache. Legs: (a) DigiLocker payer (fixture provider,
    `kyc-signup.spec.ts:64,108-138`) — `A = L`, `P = G_1`; shifted so `now ≥ P + 1 d`, the real 3.14 tick (lock-in ⇒ `active`), then the renewal tick
    ⇒ `active-in-grace`; a renewal payment ⇒
    `active` and `P = G_2` (the anniversary did not move); (b) typed-in payer: joining shifted back N days (N below the lock-in length, so they are still
    in `lock-in`), then confirmed by staff at the real now (⛔ producing N by moving `identity_verified_at`) — `A` = the `identity_verified_at` the confirmation set;
    assert the status `paid_through` = `A + 1 y`, exactly N days after the payment-anchored `paid_at + 1 y` (computed from the SHIFTED `paid_at` — ⛔ the
    receipt's `valid_through` column, which is not shifted); then shift the WHOLE history (`identity_verified_at` included) back by `1 y + 2 d` (a 1-day margin is
    tight around 29 Feb), run the real 3.14 tick (lock-in ⇒ `active`) and the renewal tick ⇒ `active-in-grace`; (c) typed-in, never confirmed ⇒ never a renewal candidate, status all-null with `everPaid = true`. The 3.14 reachability spec's grace leg
    (`apps/api/tests/integration/member-lifecycle/lock-in-expiry-reachability.spec.ts:191-207`, which back-dates the receipt's `valid_through`) is re-driven
    by shifting the joining history, and additionally proves that back-dating the receipt's `valid_through` ALONE is now a no-op. Its `readyMember('aadhaar_kyc')`
    (`:36-82` — an `aadhaar_kyc` profile inserted directly, with `kyc_manual_fallback` and no `kyc_completed`) gets its `V` from the trigger at insert —
    no rebuild; shift `identity_verified_at` with the rest. Fee OPTIONAL: (d) the Day-0 marker **once per `P`** (a payer who does not pay again gets it once, at `G_1`, and nothing at later anniversaries);
    ⛔ grace, ⛔ reminder.

## Decisions this story PROPOSED — ANSWERED by BigDev 2026-12-13 (Task 0.2, recorded below; the decision entry, Task 0.4, records them)

> **Task 0.2 answers (BigDev, 2026-12-13, in the validate session):** DL1 **(C') — a profile column + trigger + CHECK** (revised from the original (A) after BigDev asked why a column was not recommended; the trigger rather than writer edits is the session's mechanism inside (C') — 26 test files insert verified profiles directly); DL2 (A); DL3 part (i) (A) — part (ii) goes to the Panel; DL4 (A); DL5 (A); DL6 (A); DL7 **(B)**; DL8 (A); DL9 (A); roster: **Row 59 leg + a deploy leg**; tests on a **dedicated container**; the Policy-meaning sentence **confirmed as written**.

Author's (engineering — one author-commit decision entry; template §0 gate applied: each is "what the code should do" inside `-585`'s rule) — EXCEPT DL3
part (ii), which `-585` does not decide and which is what a member's money buys where the fee is required (template §0: *"what the Trust OWES a member"*;
[[feedback_told_line_must_not_carry_panel_choice]]): it is a **Panel QUESTION** in the DL8 note, never a told line inside a confirm. The build does not
wait for it — (A) is built, and a different ruling is a one-table change (AC4) — but it must be ruled before any Pariwar makes the fee required (a Row 59 leg).

| # | Question | Options (recommended first) | Why |
|---|---|---|---|
| DL1 | Where `V` (identity-verified date) comes from | **(C') ANSWERED** — `member_kyc_profiles.identity_verified_at`, write-once, maintained by a `BEFORE INSERT OR UPDATE` trigger, with a CHECK that it is non-null exactly when the profile is verified ("The rule"; AC2). Rejected: (A) events only — earliest `member.kyc_completed` or `member.identity_validation_recorded{outcome:'confirmed'}`; (B) `member_identity_validations.decided_at` + `kyc_completed`; (C) a column on `members` written by the event producers. | (A) needs no migration but can DISAGREE with the profile (the DigiLocker callback after the typed-in route — verified profile, no `kyc_completed`): a runtime check, an alarm, a counter and a deferred item would watch a gap the CHECK makes impossible. (C') puts the date where "verified" is decided; that member now gets a year. Costs, accepted: one migration (+ a local-DB fill from `updated_at` before the CHECK); the predicate mirrored in SQL (trigger + CHECK), pinned by AC2 (a); an undo of a wrong confirmation (3.13 DL10, not built) must make the profile unverified, and the trigger then clears `V` — its history is gone (events would have kept it). (B) mixes `clock_timestamp()` and tx `now()`; (C) can still drift from the profile. |
| DL2 | Which `lock_in_entered` | **(A)** the FIRST (the joining one). (B) the latest (`getLockInClock`'s choice). | Equal today (one emitter, once — `enter-lock-in.ts`). (A) states the meaning: a later lock-in (if one is ever minted — a restoration lock-in is not this event) must not move the year. |
| DL3 | What a payment covers (the fold) | **(A)** "The rule" table: a payment pays the year it falls in, or — if that year is already paid — the next unpaid year. (B) a payment pays only the year it falls in (an early renewal pays nothing new). (C) `P = G_n` where n = the count of payments. | (A) keeps today's "renew early and it counts" while never moving the anniversary; (B) makes the existing early-renewal route (`RENEWABLE_STATES` includes `active`, `handlers.ts:64`) take money for nothing; (C) charges a lapsed member for the year they lapsed in. **Split by §0.** **(i) Author's, inside `-585` items 2–3 and Cost 2:** a payment in grace pays the year it falls in; an early payment pays the next year. **(ii) The Panel's — `-585` is silent:** (ii-a) **repeated prepayments ADD UP** — the joining payment plus two early ones ⇒ `G_3` (today the latest receipt wins: ≈ one year); options: add up (A) / cap at one year ahead (refuse or treat as a gift — a refusal needs words); (ii-b) **a payment after a lapse buys only the REST of that year** — paying at `G_2 + 200 d` covers to `G_3`: 165 days for ₹110 (today: 365 days); options: rest of the year (A) / through the NEXT anniversary (a year and a bit) / restart the year from the payment (moves the anniversary — against `-585` item 2). Evidence for (ii-b): Niyamavali §2.3's R7(C) sentence and §2.5's rejoin lock. Also pinned under (A): a duplicate joining receipt before `A` ⇒ `G_2` (AC4) — the note names it under (ii-a). |
| DL4 | The receipt's own `valid_through` column | **(A)** keep writing `paid_at + 1 year` as the payment's own record; ⛔ read for renewal / status / validity; docs say so. (B) write `P` at payment time. | (B) is impossible for a typed-in member who pays before staff confirm them (no anchor yet), so the column would hold two meanings. The member data export (`packages/domain/src/data-export/assemble.ts:703-718`) lists receipts with `validThrough` — under (A) it shows the payment's own horizon; Task 0.5 records that as an item for BigDev (label or leave) — ⛔ changed here (export sections are strict-parsed — [[project_data_export_sections_strict_parsed]]). |
| DL5 | "Ever paid" without a year | **(A)** `everPaid` on the domain status and the validity DTO; the presenter reads it. (B) keep `paidThrough` = the receipt horizon when there is no anchor. | (B) gives one field two meanings. Without (A) or (B) AC10's lie ships. The mobile renewal-status wire does NOT need it (`/status` already has `paid`; the widget hides a null `paid_through`). |
| DL6 | The scan's shape and pool | **(A)** AC6 exactly: a READ ONLY scan tx (`SET LOCAL lock_timeout` / `statement_timeout` / `jit = off` — 3.14 R1-P1 and its Debug Log: 45 ms with JIT off vs 571 ms with it), the `L + 1 y ≤ now + 1 d` pre-filter (⛔ a receipt filter, ⛔ `GREATEST`), the scan returning events + receipts + profile columns so TypeScript pre-classifies and drops not-due members before any tx (3.14 R2-P4); a budget + ring resume (3.14 R1-P2; the resume point lives in process memory — 3.14 R2-W2, accepted the same way); `performance.now()` for the budget, the job's `signal` (`jobs[0].signal`) honoured, and the pool's `queryTimeoutMillis` (3.14 R2-P6, `boot.ts:429-433`); its OWN pool like 3.14 instead of the shared `max: 2` pool (`boot.ts:400`) — [[project_jobs_pool_two_connection_starvation]]. EXPLAIN at ≥ 10k members / ≥ 100k events. (B) keep the receipt scan and join the anchor. | `-585` item 5 says "scans MEMBERS"; (A) lets `3-17a` widen ONE arm (never-paid) instead of re-writing the scan. Every member past their first year passes the pre-filter daily and is folded in TypeScript — that is the cost to measure. 3.8 W5 ("the scan accumulates terminal members") is closed by the state filter **only under (A)**. A new cross-tenant scan joining `events_log` and receipts is 3.14's own re-examination trigger for checklist family 9: the code carries a DELIBERATE block (3.14 R1-P4's shape). |
| DL7 | `renewConfirm` vs the tick | The tick ALWAYS takes the intake key first and reads `P` unbounded (AC7) — that closes the tick's own races. The remaining question is `renewConfirm`, which takes no advisory lock and guards on the bounded `getMemberStateAt` (`handlers.ts` ~555): a payment committing between the tick's reads and its `grace_entered` append leaves a member who has just paid in `active-in-grace` (the payment was identity from `active`, `state.ts:82-85`; only a LATER payment moves grace → active), and under the fold their `P` is now `G_2`, so no tick moves them until `G_2 + 91 d` lapses them: a paid member shown "in grace" for a year, then lapsed. **(B)** every receipt writer that can run past lock-in — `renewConfirm` AND the joining Confirm's tx-1 insert (it writes for `active` / `active-in-grace` members too, `LOCK_IN_OR_PAST`, `enter-lock-in.ts:42`) — takes the same intake key first and re-reads state unbounded under it (3.14 AC5 (a) shape). (A) record only — a `deferred-work.md` item whose trigger is "before any Pariwar makes the fee required", with a Row 59 leg (⛔ "owner BigDev" alone). | **(B) ANSWERED.** Checklist family 2 (*"advisory-lock serialization covers ALL entry paths"*) would make (A) a review finding. Pre-existing since 3.8. |
| DL8 | `-585` item 7 — the Panel note | **(A)** ONE note from this story (non-blocking — the build does not wait), from the TEMPLATE, carrying: the CONFIRM of `-585`'s sentence (*"A member's year is counted from the day they have joined and their identity is verified — not from the day they paid."*), saying outright that this also changes who sees the `-586` card — quoting the pay-button note as put (`:40` *"whose paid year has passed"*; `:58` *"a member in their first paid year … (their paid year has not passed)"*) — and DL3 part (ii) as QUESTIONS (ii-a, ii-b; and (ii-c) below) with an honest cost on every option (e.g. (ii-b) "rest of the year": *"a member who pays 200 days after their year came round gets 165 days for ₹110"*). Options for the confirm: "confirm" / "count from the payment instead" / "count from when the member becomes active" (`-585` "Not decided") — cost on the last two: a rework row after landing. (B) fold it into the unsent 14-5 note (see Why). | The pay-button note's RULED header (`:5`) and `-586` item 2 already carry the "membership year (`-585`)" reading — but `-585` was recorded at 21:01, after the note was SENT (20:21, `6f3d4e83`), so the Panel ruled on "paid year"; the header is an author reading inside a Trustee record, and the Panel has not been told. Task 0.5 adds ONE dated line under that header as a RECORD that the confirm went out in this story's note (⛔ "the Panel was told" until BigDev sends it). The 3-19a predicate "`everPaid` ∧ `now ≥ P`" is **PROPOSED for row 3-19a** — it matches the note's "paid year" but NARROWS `-586` item 2's "membership year has passed" for a member who prepaid — who is shown a card asking for money is the Panel's ([[feedback_told_line_must_not_carry_panel_choice]]), so the note ASKS it as **(ii-c)**: *for a member who paid ahead, does the card appear when their membership year comes round (`G_1`) or when the year they paid for ends (`P`)?* — recommend `P` (the note's own `:58` reason: a member who has just paid is not asked again). **"The next note" exists:** `trustee-panel-routing-note-2026-12-12-14-5-trust-paid-rules-switch.md` in the 14-5 worktree (uncommitted, "⛔ SENT") — (A) recommended because its subject (trust-paid rules) is unrelated and its own E4 would have to be re-run; BigDev decides, and the decision entry records why. |
| DL9 | Order with rows `3-14a` / `3-14b` (both add a per-candidate guard to THIS tick) | **(A)** 3.19 first (it rewrites the scan); 3-14a / 3-14b add their guards per candidate on top; a dated line on each row's comment block. (B) after them. | Avoids three rows each deferring to the others ([[feedback_circular_deferral_between_sibling_stories]]). 3-17a is already ordered after 3-19. Cost of (A): roster Row 66 leg (d) (row `3-14a`) waits behind 3.19. |

## Everything this landing triggers (Task 0.5 re-reads the live text and disposes each — ⛔ none left pointing at "3-19 lands")

| Pointer (`deferred-work.md` unless named) | What it says (as found 2026-12-13) | Disposition (PROPOSED) |
|---|---|---|
| `3.14-R2c-Y1` (~16518) | Payment-anchored year; owner row `3-19` | **Closed by** this story at landing (dated line then — ⛔ before) |
| `3.14-R2c-D1` (~16519) / `-586` | The paid-member request card | **Untouched** — row `3-19a`; write ONE line into the row's comment block (no code): its predicate is PROPOSED as "`everPaid` ∧ `now ≥ P`" on AC5's status, pending the DL8 note (it narrows `-586` item 2 for a prepayer) |
| "Story 3.14 LANDED … NOT closed" list (~16524) | Cites `3.14-R2c-Y1` / `-585` with row `3-19`, plus N2, 3.13 DL10, 3.17 W9 | **Dated line at landing**, pointing at each disposition below |
| `3.14-N2` (~16477) | A lock-in longer than a payer's receipt year compresses active → grace → lapsed | **Dated line** — changes shape, not closed: `P ≥ G_1 = A + 1 y` and `A ≥ L`, so the compression now needs a lock-in > 1 year **from the anchor**; trigger unchanged |
| "Grace when the fee is made required" (~16132-16137) / `3-17a` | A free member is never a 3.8 candidate; one-tick compression | **Dated line** — (i) every verified member now HAS an anchor; the never-paid arm (AC6) is the one place `3-17a` widens; (ii) unchanged. Stays OPEN |
| `3.17` W2 (~16181-16182) | First half: graced / lapsed member when the fee goes optional again. Second half: *"optional-Pariwar members past `valid_through` are re-scanned every tick"* | First half **unchanged** (row `3-17a`); second half **dated line** — DL6 changes its shape (members past `L + 1 y` are scanned and folded in TypeScript daily; not-due members are dropped before any tx) |
| `3.17` W24 (~16276) | Graced / lapsed member when the fee goes optional again | **Unchanged** — row `3-17a`; ⛔ here |
| `3.17` W9 (~16207) / 3.8 W1 | Exact-day reminders never retried | **Unchanged**; dated line: now keyed on `P` |
| 3.8 W2 (~10705-10713) | `getLatestReceipt` orders by `paid_at`, the scan by `valid_through` | **Closed by** this story (neither renewal reader uses either ordering any more) |
| 3.8 W5 | The scan accumulates terminal members | **Closed by** DL6's state pre-filter — only if DL6 (A) is chosen |
| 3.8 W6 | A withdrawn member's status still shows a non-null `paid_through` | **Unchanged** (the status read keeps its shape; `P` is computed for any state) — dated line: now `P`, not the receipt |
| 3.13 DL10 (undo of a wrong confirmation, ~838-844) | Owner BigDev's | **Dated line**: an undo must make the profile unverified (so the trigger clears `identity_verified_at` and the CHECK holds) — the anchor then disappears and the member has no year; record that cost in the undo's story |
| `CR-4.5-D2` (~10848) | Whether a lapsed period reduces FR-12's "valid membership years" | **Unrelated** — FR-12 tenure counts from `joined_at` / `signup_initiated`; ⛔ merge the two anchors |
| Data export receipt `validThrough` (NEW, DL4) | The export shows the payment's own horizon, not `P` | **New item**, owner BigDev |
| `renewConfirm` vs the tick (NEW, DL7) | Pre-existing | Built (B), or a **new item** (A) with trigger "before any Pariwar makes the fee required" + a Row 59 leg |
| DigiLocker callback after the typed-in route | Verified profile, no `kyc_completed`; 3.14 makes the member `active` | **Dated line on `3.14-R2-W3`**: under DL1 (C') the member gets a year from the callback's moment (the trigger) — the year question is closed; the callback's missing state guard itself stays `3.14-R2-W3`'s |
| Joining-route payment from `active-in-grace` or `lapsed-unpaid` (NEW) | (From grace: counted and alarmed as `paidInGrace`, AC6 — not fixed.) The joining confirm writes a receipt with no state event from `lock-in` onward (`handlers.ts:250-251`) ⇒ `P` moves, state stays `lapsed-unpaid`; the tick never restores it | **New item**, owner BigDev — pre-existing (today the receipt moves `valid_through` the same way) |
| Fee-optional status lines past `P` (NEW, AC11) | "Valid through" / *"paid for the current cycle"* / *"Days remaining until lapse"* shown to a fee-optional payer past `P` — `-585` item 4 | **New item**, owner BigDev or row `3-19a` |
| DL3 part (ii) (NEW) | Repeated prepayments; a payment after a lapse — the Panel's | **Asked** in the DL8 note; a Row 59 leg "ruled before any Pariwar makes the fee required" |
| roster Row 66 LANDED line (`docs/launch-gate-inventory/inventory-roster.md` ~2222) | *"`-585` … row `3-19` builds it … before any Pariwar makes the fee required"* | **Dated line at landing** (merged ≠ live) |
| roster Row 59 recipe (~1439) | Read the switch's description before the first flip | **Dated line at landing**: the 3.8 job is anchor-keyed; `3-17a` still gates the flip |
| `-585` item 6 "before the 3.8 job runs in production" | No roster leg holds it. The renewal cron is registered unconditionally (`apps/jobs/src/boot.ts:555-563`, no flag) — it runs as soon as the jobs app is deployed, and while the fee is optional it already writes permanent `member.valid_through_reached` markers | **ANSWERED (BigDev, Task 0.2): BOTH** — a leg on Row 59 (the flip) AND a deploy leg (Row 66, or a NEW Row 67 `renewal-job-live` — the row choice is the session's at Task 0.6, recorded) |

## Tasks / Subtasks

> Per [[feedback_governance_commits_precede_implementation]]: the decision entry and the routing note are committed FIRST, each alone, on this branch,
> before any code. Per [[feedback_spec_edits_must_propagate_to_tasks]]: every AC above is carried by a Task below — if you change an AC, change its Task.

- [x] **Task 0 — Preflight and records (BEFORE any code)** (AC: 11, 12)
  - [x] 0.1 `git fetch origin`; rebase onto `origin/main` if it moved; re-derive the next decision id (`-587` on `580ef3c4` — read `.decision-log.md` LIVE on every ref and worktree), the migration high-water mark (`0236` ⇒ this story's ONE migration is `0237` unless it moved — DL1 (C'); read the number live, journal `migrations/meta/_journal.json` + `schema/` in step) and the ledger letter (`2026-12-13a` is this story's creation line ⇒ next `2026-12-13b`, unless it moved). ⚠ The 14-5 worktree will write a decision entry too — the id is contested; re-derive at commit. Check `git branch --show-current` before EVERY commit ([[feedback_concurrent_review_agents_mutate_tree]]); never `cd` to the main checkout ([[feedback_worktree_session_never_cd_to_main_checkout]]).
  - [x] 0.2 Put DL1–DL9 to BigDev (recommended option first, one `AskUserQuestion` round — DL3 asks only part (i); part (ii) goes to the Panel), plus the Policy-meaning sentence, the roster-leg question (last row of the triggers table) and whether to test on a dedicated DB container (3.14 used one at BigDev's direction — its Debug Log; not a documented convention). Record the answers in the decision entry. — DONE 2026-12-13 (answers recorded above the DL table).
  - [x] 0.2b If any answer differs from the recommended option, amend "The rule", every AC and every Task that carries the old answer BEFORE any code, and grep the file for the old wording (an answer changed at one site survives at the others). — DONE 2026-12-13 for DL1 (C') (v1.2).
  - [x] 0.3 Re-read Niyamavali §2.1–§2.3 and record, in the decision entry, that the Policy-meaning sentence agrees (§2.3 fixes neither anchor nor due date).
  - [x] 0.4 Decision entry (author-commit) carrying DL1–DL9, the Policy-meaning sentence and the Niyamavali result — written FIRST, committed ALONE. Try the write first; ask once if refused ([[project_decision_log_writes_user_inserted]]). — DONE 2026-12-13: `2026-12-13-587`, committed alone `3cead0a6` (Niyamavali re-read the same day: AGREES — recorded there).
  - [x] 0.5 Per DL8: the note from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` — apply its §0 gate first (the confirm is a confirm; DL3 (ii-a) and (ii-b) are QUESTIONS); plain English; the one fact; options with an honest cost on each (confirm: "confirm" / "count from the payment instead" / "count from when the member becomes active" — the last is `-585`'s "Not decided"; the last two cost a rework row after landing); say that `-585` changes who sees the `-586` card, quoting the pay-button note `:40` and `:58` as put; ask (ii-c), the 3-19a predicate, as a question with a cost on each option; evidence last (Niyamavali §2.3 R7(C) and §2.5 for (ii-b)); Hindi shown to BigDev before it goes out ([[user_bigdev_reads_hindi_member_copy]]); committed ALONE; "sent" only once BigDev sends it ([[feedback_shown_to_panel_means_sent]]). The pay-button note: ONE dated line under its RULED header recording that the "membership year" reading (already in the header and `-586` item 2) was put to the Panel in this story's note — written only once that note is sent; the body stays as put. — DONE 2026-12-13: the note `trustee-panel-routing-note-2026-12-13-3-19-membership-year.md` (committed alone `074a4952`; E4 run, none empty; no new member words ⇒ no Hindi) SENT to the Panel by BigDev 2026-12-13 — ⛔ no ruling yet; the dated line under the pay-button note's RULED header written the same day.
  - [x] 0.6 Dispose every row of "Everything this landing triggers" (dated lines; the NEW items with owners; ⛔ "Closed by" before landing — [[feedback_closure_language_precision]]). Add the **Story 3.19** block to `epics.md` after 3.18 (this story's ACs, summarised) and the dated lines of AC12 (PRD FR-1A, FR-1, FR-12A, architecture §1.14 + time-driven transitions, epics 3.8) in their pre-landing "Story 3.19 builds …" form. Dated lines on rows `3-14a`, `3-14b`, `3-17a`, `3-19a` per DL9 / the 3-19a predicate. — DONE 2026-12-13: `deferred-work.md` — dated lines on 3.14-N2, "Grace when the fee is made required", 3.17 W2, 3.17 W9, 3.8 W1 / W2 / W5 / W6, 3.13 DL10, 3.14-R2-W3 (W2 and W5 say "Closed by Story 3.19 AT LANDING" — ⛔ closed now); a new section "Deferred from: Story 3.19" holding 3.19-P1 and NEW 3.19-D1 (export label), 3.19-D2 (joining-route payment from grace / lapse), 3.19-D3 (fee-optional status lines); `3.14-R2c-Y1` and the "Story 3.14 LANDED" list wait for landing; CR-4.5-D2 unrelated (no line); DL7 built (B) ⇒ no item. `epics.md` — the Story 3.19 block after 3.18 and a dated line under Story 3.8. PRD — FR-1A (the anchor bullet superseded by name by `-585`; Story 3.19 builds), FR-1 (back-proof = the fold as of D), FR-12A (`everPaid`). Architecture — §1.14 states table and Time-driven transitions. Roster — the deploy leg is a NEW **Row 67 `renewal-job-live`** (legs (a) 3-19 landed, (b) Panel Q2 + Q3, (c) Panel Q1, (d) EXPLAIN — all OPEN; a row of its own because Row 66 is the lock-in expiry cron and roster criteria are never edited) and a Row 59 dated line making the first fee-required flip wait on Row 67 (a) and (b). `sprint-status.yaml` — dated lines in the blocks of `3-14a`, `3-14b`, `3-17a`, `3-19a` (YAML parses).
  - [x] 0.7 Ledger line in `sprint-status.yaml` — SAFE prepend ([[project_sprint_status_safe_prepend]]; ~4.5 MB — read first, guard on size, verify it parses). Letters are read LIVE ([[feedback_git_fetch_before_remote_reasoning]]). — DONE 2026-12-13: `2026-12-13b` (letters read live on `origin/main`, every branch and worktree); row `ready-for-dev → in-progress` (Task 0 complete — 3.14's precedent).

- [x] **Task 1 — The pure core: anchor, anniversaries, fold** (AC: 1, 3, 4)
  - [x] 1.1 NEW `packages/domain/src/member/membership-year.ts`: `deriveMembershipAnchor({ lockInRows, identityVerifiedAt })` → `{ lockInStart, identityVerifiedAt, anchor }` (each `Date | null`); `addMembershipYears(anchor, k)` (UTC, Feb-29 → Feb-28); `anniversaryContaining(anchor, at)`; `foldPaidThrough(anchor, payments)` → `Date | null`. Header comment: the rule table (cite `-585`), the DL choices, and *"⛔ a second definition — 3.19a, 3.17a and the validity payload all read THIS"*.
  - [x] 1.2 `getMembershipYear(db, pariwarId, memberId, at: Date | null)` — ONE query over `events_log` (`stream_id = memberId`, `event_type = 'member.lock_in_entered'`, `occurred_at ≤ at` when `at` is non-null, ordered by `event_version`; the pure derive takes `L` from the lowest version) + ONE read of `member_kyc_profiles.identity_verified_at` (`V`; `null` when after `at`, or no row) + ONE over `vyawastha_shulk_receipts` (`pariwar_id`, `member_id`, `paid_at ≤ at` when non-null, ordered `paid_at, receipt_id`). `null` = unbounded — the tick's form (AC7). Domain reads `events_log` via Drizzle directly (it cannot import `@twt/events` — the turbo cycle, `read.ts` header).
  - [x] 1.3 Export through `member/index.ts`. ⚠ Domain can NEVER call a `@twt/contracts` helper ([[project_contracts_domain_bundle_boundary]]); a type-only import closing a runtime cycle is invisible to `tsc` ([[project_type_only_import_cycle_trap]]) — run the unit suite, not just typecheck.
  - [x] 1.4 The migration (DL1 (C'), AC2): `member_kyc_profiles.identity_verified_at timestamptz NULL`; fill `updated_at` into existing verified rows (local / seeded DBs); the `BEFORE INSERT OR UPDATE` trigger function; THEN the CHECK. The Drizzle schema (`schema/member_kyc_profiles.ts`) gains the column (nullable, ⛔ written by app code — the trigger owns it). Check: `member/anonymize.ts` (erasure scrubs name / dob / photo / masked id only — the column is non-PII and stays, like `verification_strength`); `data-export/assemble.ts` maps the profile's columns explicitly — the column is NOT exported (⛔ a strict-parsed section change — [[project_data_export_sections_strict_parsed]]); the RLS policy (`policies/member-kyc-profiles-rls.ts`) is column-agnostic. `identity-verified.ts`'s header names the column + CHECK as the definition's DB mirror.
  - [x] 1.5 Unit tests: AC3's lockstep against `validity-service`'s `addCalendarYears` (put the test in `packages/validity-service/tests/` — it may import both; the domain may not), the `TZ=America/New_York` leg; AC4's table; `deriveMembershipAnchor` over: `V` before `L` (DigiLocker ⇒ `A = L`), `V` after `L` (staff ⇒ `A = V`), `V` null, `L` null, a second `lock_in_entered` (DL2), `occurred_at` out of version order. The TZ leg switches `process.env.TZ` at runtime and restores it in `finally` (`marketplace-derive.test.ts:409-420`) and includes a 29 Feb input (the mutant is RED only there).

- [x] **Task 2 — The status read** (AC: 5, 10)
  - [x] 2.1 `renewal-read.ts`: `getVyawasthaShulkStatus(db, pariwarId, memberId, at)` reads `getMembershipYear(db, pariwarId, memberId, at)` + `getMemberStateAt` (as-of `at` — the read keeps the bounded replay; only the tick moves to unbounded reads, AC7); `deriveVyawasthaShulkStatus` takes `{ paidThrough, everPaid, state, at }`; `addDays` → UTC. Rename nothing on the type except adding `everPaid` (callers: `service.ts:124`, `handlers.ts:465-490`). Delete `getLatestReceiptAt` if the grep at the pin finds no other reader (AC5).
  - [x] 2.2 Rewrite `packages/domain/tests/member/renewal-read.test.ts` (:22-101) on `P`; keep its as-of and leap legs.

- [x] **Task 3 — The 3.8 tick on members** (AC: 6, 7, 8)
  - [x] 3.1 `renewal-scheduler.ts`: `selectRenewalCandidates` → AC6's scan (raw `client.query`; keep the `pariwarIds` test seam, 3.14 R2-P8; its own READ ONLY tx with `SET LOCAL` timeouts and `jit = off`) and AC6's TypeScript pre-classification; per remaining candidate, AC7's order exactly: `withPariwarScope` → `SET LOCAL` timeouts → `lockAndReadDeathReport` (intake key FIRST — unconditional) → `getCurrentMemberState` → `getMembershipYear(tx, pariwarId, memberId, null)` (unbounded — `V` included) → re-classify → the existing three steps with `validThrough := P`. The scheduler's own `addDays` (`:99-103`, local `setDate`) → UTC. Keep `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`, the `FeeRequiredReader` seam and its SAVEPOINT contract (`:64-80`) exactly. A DELIBERATE block for checklist family 9 at the scan (DL6).
  - [x] 3.2 Budget + ring resume (3.14 `lock-in-expiry.ts:163-171`, `:431`; the resume point in process memory, as 3.14 R2-W2); `performance.now()` for the budget, the job's `signal` honoured (3.14 R2-P6); unwrap `DrizzleQueryError.cause` before classifying pg errors (3.14 R2-P1).
  - [x] 3.3 `apps/jobs/src/member-renewal-lifecycle.ts`: the `singletonKey` and `toNudge` on `P` (AC8); ONE aggregated `console.error` per tick for `noAnchor` / `paidInGrace` (AC6); its own pool (DL6, with `queryTimeoutMillis`) registered in `apps/jobs/src/boot.ts` beside 3.14's (`:429-433`), with `?sslmode=disable` in jobs test pools (3.14 Debug Log). Cron unchanged (`0 3 * * *` IST, `MEMBER_RENEWAL_LIFECYCLE_CRON`).
  - [x] 3.4 DL7 per BigDev's answer: (B) `renewConfirm` and the joining Confirm's tx-1 receipt insert each take the intake key first and re-read state unbounded under it; (A) the deferred item with its trigger and Row 59 leg.
  - [x] 3.5 `EXPLAIN (ANALYZE, BUFFERS)` on the candidate scan at ≥ 10k members past their first year and ≥ 100k events; record the plan in the Debug Log; an index only with evidence (migration number read live; journal `migrations/meta/_journal.json` + `schema/` in step; PG 16.16 enum-cast trap — fence with `OFFSET 0`, [[project_pg1616_leakproof_cast_index_qual]]; single-id `IN ($1)` folds to `=` — [[project_explain_index_cond_single_element_trap]]).

- [x] **Task 4 — API** (AC: 9)
  - [x] 4.1 `handlers.ts`: `/renewal-status` maps the new status; `/status` `validThrough` ← `P`. The two receipt writes (`:164-166`, `:570-572`) stay byte-for-byte (DL4 (A)); add one comment at each: *"the payment's own horizon (FR-1 record) — ⛔ the membership year; renewal reads `member/membership-year.ts` (Story 3.19, `-585`)"*.
  - [x] 4.2 Rewrite `apps/api/tests/integration/vyawastha-shulk/renewal.spec.ts` legs that seed receipts and expect receipt-derived dates (:138-213, :224-265, :288-304): seed the anchor events (`lock_in_entered` + a verification) and assert on `P`; the early-renew leg asserts the anniversary moved by exactly one year on the grid. Rewrite `vyawastha-shulk.spec.ts:570-590` per AC9 (its `seedMember('kyc')` uses the typed-in route, `:65-69` ⇒ no year ⇒ `:589` goes red as written).
  - [x] 4.3 Grep every mobile / admin consumer of a confirm response's `validThrough` (`VyawasthaShulkReceiptView`, `vyawastha-shulk.ts:73-104`, `:213-221`); if any screen renders it, it must show the status `paid_through` instead — else record "no renderer" in the Debug Log.

- [x] **Task 5 — Validity payload, presenter, contracts** (AC: 10, 12)
  - [x] 5.1 `validity.ts` DTO + `service.ts` `toRenewalPayload` + `types.ts` (`:81-90`) gain `everPaid`; EVERY fixture AC10 lists (and any the pin's grep adds) and the determinism runner updated. ⚠ Contracts tests run outside `tsc` — a new required field breaks fixtures only at runtime ([[project_contracts_tests_outside_tsc]]).
  - [x] 5.2 `packages/ui/src/member-status/presenter.ts` reads `everPaid` (~:95-101 and `vyawasthaShulkSection` :114-123, AC10's three branches); `view-model.ts:77-78` doc comment corrected; `packages/ui/tests/member-status/presenter.test.ts` pins each branch, including "paid, no year yet" ⇒ no detail lines, status `ok`; `apps/admin/tests/member-status-panel.test.tsx` still passes.
  - [x] 5.3 Contract doc comments + `emit-openapi.ts` text; `pnpm contracts:emit-openapi`, then `contracts:check-openapi-determinism`; diff `openapi/v1.yaml` with anchors resolved.

- [x] **Task 6 — Tests** (AC: 1–13) — every assertion on THIS run's member ids (`pariwarIds` scoping; suites run in parallel — 3.14 R2-P8), never on counts across the DB.
  - [x] 6.1 Live-DB domain spec (container per Task 0.2's answer; [[index_ci_and_db_tests]]): AC2 (a)–(d) over its routes, including the DigiLocker callback after the typed-in route (now verified, with a year); AC6's three counters, each reached (a never-paid member; an `active` member with no `V`, seeded directly; a `paidInGrace` member — all past `L + 1 y`); a not-due member is dropped uncounted and opens no tx; fee required ⇒ grace at `P + 1 d`, lapse at `P + 91 d`, reminders at exactly `P + 30/60/75/89` and not `+31`; fee optional ⇒ marker only, once per `P`; payment in grace ⇒ `active` and the NEXT tick's `P` is `G_2` (anniversary unchanged); **a renewal payment committed through the `afterPreClassify` hook (after pre-classification, before that candidate's tx) ⇒ no `grace_entered`** (AC7 (d); proven RED against an as-of-`now` mutant of the year read); two concurrent ticks ⇒ one event (the `pg_locks` wait shape, AC7).
  - [x] 6.2 Rewrite the fixtures that seed renewal candidates with NO anchor (`apps/jobs/tests/member-renewal-lifecycle.test.ts:35-77`, `member-renewal-fee-optional.test.ts`, `member-renewal-cron-wrapper-live.test.ts`, `packages/domain/tests/integration/member/renewal-fee-switch.spec.ts:33-141`) — one shared test helper that seeds `lock_in_entered` + a verified KYC profile with an explicit `identity_verified_at` (the trigger honours an explicit value on INSERT) + a receipt, each at a chosen instant. ⚠ A seed without `kyc_verified` on `lock_in_expired` leaves the member in `lock-in` silently (10.19) — assert the state you seeded.
  - [x] 6.3 AC13's reachability spec (fee required: (a)–(c); fee optional: (d)), moving time only by shifting a member's whole joining history (triggers off) and ticking at the real `now`; re-drive `lock-in-expiry-reachability.spec.ts:191-207` the same way, add its "receipt `valid_through` alone is a no-op" leg, and rebuild its `readyMember('aadhaar_kyc')` (`:36-82`) on the fixture DigiLocker route.
  - [x] 6.4 A source fence (unit, in the `apps/api` unit suite — [[project_source_fence_lives_in_api_unit_suite]]) keyed on the RECEIPT'S VALUE, ⛔ on the bare string — every live reader takes `.validThrough` off a whole-row `.select()`, so a column-reference key alone sees none of them: (a) any `.validThrough` read in a production file that imports `VyawasthaShulkReceiptRow` (`schema/vyawastha_shulk_receipts.ts:94`) or calls `getLatestReceipt` / `getLatestReceiptAt` / `getReceiptByTr` / `insertVyawasthaShulkReceipt` (or, type-aware, a `validThrough` property access whose receiver type is `VyawasthaShulkReceiptRow`), plus the Drizzle column `vyawasthaShulkReceipts.validThrough`; and (b) word-bounded SQL `\bvalid_through\b` inside a statement that names `vyawastha_shulk_receipts`. (A bare `valid_through` grep matches `member.valid_through_reached` — `events.ts:384,450`, `events/registry.ts:76-83`, `state.ts:21`, the scheduler.) Allow-list by file AND symbol: the schema (`schema/vyawastha_shulk_receipts.ts`, incl. the 0028 index), `receipt-write.ts` (the write), `data-export/assemble.ts` (DL4), `contracts/payments/vyawastha-shulk.ts` (`ReceiptView`), and the confirm responses' receipt-view builders in `handlers.ts` (`:179`, `:232`, `:635`). Run it at the pin BEFORE the change (expected hits: exactly those, plus the renewal readers this story removes — the scheduler scan (SQL), `renewal-read.ts:114-116` (`latest?.validThrough`) and `/status` `handlers.ts:447` (`latest.validThrough`)) and write the list into the Debug Log.
  - [x] 6.5 Every new leg is run against a mutant of the code it protects; say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]). Dates from the DB ([[project_ist_vs_utc_test_date_window]]); `vitest -t` is a regex ([[project_vitest_t_filter_regex_false_green]]); an assertion after a savepoint rollback cannot fail ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]); flag cache TTL 5 s — seed before the first read or `clearFlagCache()` (3.17 TR13); give each fee-switch reader a leg in BOTH states (3.17 TR15).

- [ ] **Task 7 — Mobile check (no code expected)** (AC: 11)
  - [x] 7.1 Run the mobile unit suite; every copy / widget test passes unchanged. ⛔ edit `RenewalStatusWidget.tsx`'s gate or `JoiningFeeHomeCard.tsx`.
  - [ ] 7.2 Emulator pass on Home and the membership status screen for a fee-required payer past `P` and a fee-optional payer (run it yourself — [[feedback_run_emulator_pass_without_asking]]; TalkBack non-blocking — [[feedback_talkback_pass_non_blocking]]): the date shown is `P`.

- [ ] **Task 8 — Landing and records**
  - [x] 8.1 `ci:local` on a fresh dedicated container (known machine-load reds: [[index_ci_and_db_tests]]); the friction-budget gate needs a "Story 3.19 disposition" block ([[project_friction_budget_baseline_ratchet]]); GitHub `ci.yml` on the PR tip is the judge ([[project_code_escrow_mirror_red_on_every_push]]).
  - [ ] 8.2 Land by fast-forward (`scripts/land.sh <PR>`, dry run first — [[feedback_land_prs_by_fast_forward]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).
  - [ ] 8.3 Records AT landing only: ledger "LANDED", row `review → done`, the "Closed by" lines (`3.14-R2c-Y1`, 3.8 W2, W5 if DL6 (A)), the AC12 dated lines turned to their "now means `P`" form, the `deferred-work.md` ~16524 line, roster dated lines (Row 66 LANDED line; Row 59 recipe; Row 67 leg (a) MET and (d) if recorded — the row minted at Task 0.6). Merging is not go-live ([[project_not_in_production_merge_is_not_golive]]).

## Dev Notes

### Files this story touches (UPDATE = read it completely first)

| File | Today | This story | Preserve |
|---|---|---|---|
| `packages/domain/src/member/renewal-read.ts` (UPDATE) | `paid_through` = latest receipt's `valid_through`; `daysUntilGraceEnds` = ceil(+91 d − at); grace from state; local `setDate` | reads the anchor + fold; adds `everPaid`; UTC | the shape, the as-of discipline, grace-from-state |
| `packages/domain/src/member/renewal-scheduler.ts` (UPDATE) | receipt scan; bounded replay; three steps; fee-switch seam; local `addDays` | member scan; TS pre-classification; intake key first; unbounded state + year; `P` keyed; skip counters; budget; UTC `addDays` | event names, offsets, the `FeeRequiredReader` seam, one step per tick, marker before switch |
| `packages/domain/src/member/membership-year.ts` (NEW) | — | the rule | — |
| `packages/domain/src/member/index.ts` (UPDATE) | exports | + the new module | — |
| `packages/domain/src/kyc/identity-verified.ts` (UPDATE — header only) | lists its readers | + the column and CHECK as the predicate's DB mirror (change both together) | the predicate |
| `packages/domain/migrations/0237_*.sql` (NEW, number read live) + `migrations/meta/_journal.json`, `packages/domain/src/schema/member_kyc_profiles.ts` (UPDATE) | no verified-at column | `identity_verified_at` + trigger + CHECK | every existing column, the RLS policy, the two writers (UNCHANGED) |
| `apps/jobs/src/member-renewal-lifecycle.ts`, `apps/jobs/src/boot.ts` (UPDATE) | singletonKey on receipt `valid_through`; shared pool | on `P`; own pool; one aggregated alarm | cron, reader memo, no-op sink |
| `packages/ui/src/member-status/view-model.ts` (UPDATE — doc comment only) | "null when never paid" | "null when no membership year yet; see `everPaid`" | the type |
| `apps/api/src/modules/vyawastha-shulk/handlers.ts` (UPDATE) | status reads receipts | status reads the anchor | the receipt writes, `RENEWABLE_STATES`, the switch reads and their error policies (confirm: error ⇒ required; submit: 503; status: error ⇒ optional) |
| `packages/contracts/src/payments/vyawastha-shulk.ts`, `…/members/validity.ts`, `…/notifications/renewal-reminder.ts`, `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml` (UPDATE) | docs say `paid_at + 365 d` | docs say `P`; validity DTO + `everPaid` | wire names |
| `packages/validity-service/src/{service,types}.ts` (UPDATE) | maps the receipt status | maps the anchor status + `everPaid` | ⛔ any fee-switch read; `VALID_STATES`, `deriveIsValid`, `deriveIsAssignable` |
| `packages/ui/src/member-status/presenter.ts` (UPDATE) | `everPaid = paidThrough !== null` | reads `everPaid` | every other headline rule |

### ⛔ Do not touch (each is fenced; a reviewer will treat a change here as a finding)
- The reducer (`member/state.ts`), the event registry, every payload schema, `RENEWAL_REMINDER_OFFSETS`, `GRACE_END_OFFSET_DAYS`, event names (`member.valid_through_reached` keeps its name — the architecture vocabulary).
- `members.state` — only `projectMemberState` writes it (DB trigger + `member-state-invariant` gate).
- `VALID_STATES` / `ACTIVE_STATES` / `deriveIsValid` / `deriveIsAssignable` (`payload.ts`).
- `RenewalStatusWidget.tsx`'s fee-optional gate and `JoiningFeeHomeCard.tsx` (row `3-19a`); every `common.json` value.
- The receipt table, its `valid_through` write, its indexes (0028's only reader today is the 3.8 scan; after this story it has none — leave it; dropping it is a migration nobody needs before go-live).
- The 3.14 lock-in producer (`lock-in-expiry.ts`) — the anchor READS its event, never changes it.
- FR-12 tenure (`joined_at` / `signup_initiated`) — a different anchor ([[feedback_trace_internal_state_never_cite_decision_text]]).

### Facts already established (do not re-investigate)
- (Background — since DL1 (C') `V` reads the profile column, not these events.) `member.kyc_completed` has exactly two emitters: DigiLocker confirm (`kyc.handlers.ts:342`, from `pending-kyc`) and staff confirmation from `pending-valid` (`identity-validation.ts:505`). The manual route emits `member.kyc_manual_fallback` (`state.ts:76-78`).
- A staff confirmation while the member is in `lock-in` appends ONLY `member.identity_validation_recorded` (`identity-validation.ts:482-495`); staff may check only `lock-in` / `pending-valid` (`:93`), and `already_verified` blocks a second check after a CONFIRM (`:118`) — so a confirmation is final today; a `not_confirmed` can be re-checked and superseded (`:445-456`).
- `member.lock_in_entered` has one emitter (`enter-lock-in.ts:147-160`), in the same tx as `vyawastha_shulk_paid` or `joining_submitted`, under advisory lock `member_joining:<id>` (`:90`).
- `occurred_at` = tx-start `now()` (`schema/events_log.ts:80-82`).
- The 3.8 tick reads the fee switch only through the injected `FeeRequiredReader` (`apps/jobs/src/member-renewal-lifecycle.ts:54-90`, `SAVEPOINT renewal_joining_fee_flag`, memoised per Pariwar per tick, errors memoised too); a reader throw skips that candidate.
- A receipt is written on joining confirm even while the fee is optional (a payer's Confirm is their Submit — `-524` item 2, citing `-522` F4 A), so a fee-optional payer is a renewal candidate today and gets the Day-0 marker. The joining confirm commits a receipt from ANY non-terminal state and, from `lock-in` onward, appends no state event (`handlers.ts:250-251`).
- The claim INTAKE advisory key (`lockAndReadDeathReport`, `packages/domain/src/claim/death-report-lock.ts`) is the key staff's identity check takes first; 3.14's tick takes it first (`lock-in-expiry.ts:15-30`, `:383`). `projectMemberState` appends at head + 1 with no expected version (`project.ts:80-108`) — without the key, two writers can both append.
- The renewal cron is registered unconditionally in `apps/jobs/src/boot.ts:555-563` (no flag).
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
- No new package ([[feedback_no_premature_package]]); no new library; ONE migration (DL1 (C')) and no index unless EXPLAIN shows one is needed (DL6).

### Previous-story intelligence (3.14, landed 2026-12-12, PR #392)
- No dependency changes in this story (pg-boss `singletonKey` semantics unchanged from 3.8; Drizzle as used by 3.14).
- Its test conventions: a dedicated container (`postgres:16.16-alpine`; 3.14 used :5487 / :5488, at BigDev's direction); jobs files that build their own pools need `?sslmode=disable`; EXPLAIN at 10k / 100k measured 45 ms with JIT off vs 571 ms with it (no index); `ci:local` 41/42 with a known load-timing mobile red, passing solo ×3.
- It deliberately left 3.8 unaltered and put a payer (not a free member) in its grace leg — this story re-drives that leg on the anchor (AC13).
- R2c-D1 → `-586` → row `3-19a`: the widget gate comment is the fence this story must not cross.
- Commit titles: records-only `records(3.x): …`, governance `governance(3.x): …`, docs `docs(3.x): …` — each committed alone.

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

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.19`, 2026-12-13.

### Debug Log References

- **Panel ruling first (2026-12-13, BigDev: *"Panel has ruled / by DR and KB / Q1 A, Q2 A, Q3 A, Q4 A"*).** Governance before code ([[feedback_governance_commits_precede_implementation]]): Decision `2026-12-13-588` (Trustee-ratified) committed alone `39908c70` (the insert passed first try; additive 27/0); the note's RULED block alone `5803ee24`; records `da83f9e6` (deferred-work 3.19-P1 closed by `-588`; roster Row 67 (b), (c) MET; dated lines on the pay-button note, epics 3.19, rows 3-19 / 3-19a; ledger `2026-12-13c`). The build already carried (A) on every question — no AC or Task changed.
- **Task 0.1:** `origin/main` unmoved at `580ef3c4` (fetched twice); next decision id `-588` (highest on every ref and worktree `-587`); migration high-water `0236` ⇒ `0237`; ledger letter `2026-12-13c`. The worktree had no `node_modules` — `@twt/domain` resolved to the MAIN checkout's copy (a test importing the new module would have run against stale code); `pnpm install --frozen-lockfile --offline` in the worktree first.
- **Test database:** a dedicated container `twt-3-19-pg` (`postgres:16.16-alpine`, :5489, `twt_dev`), 237 migrations, 0 `clause_versions` — per BigDev's Task 0.2 answer.
- **Proven RED (each leg run against a mutant of the code it protects; each mutant reverted, `diff` clean):** AC3 TZ leg ← local-time `setFullYear` in `addMembershipYears`; AC4 fold rows (4) ← "a payment pays only its own year"; AC2 (c) ← the CHECK dropped; AC2 (a)/(b)/(d) (10 legs) ← the trigger disabled; AC2 (b) write-once ← `COALESCE(NEW, OLD, now())`; AC10 presenter (2) ← `everPaid = paidThrough !== null`; AC7 (d) ← the year read as of `now`; the concurrent-tick leg ← the tick's intake key removed (it fails at the queue wait — neither tick blocks); AC6 counters ← `paidInGrace` folded into not-due; DL7 (B) renew/confirm ← its key removed; DL7 (B) joining Confirm ← its key removed; AC13 (b), (c) ← an anchor that ignores V. NOT mutated: AC13 (a) and (d), the 3.8 / 3.17 rewritten fixtures (re-seeded, assertions unchanged), the jobs alarm lines.
- **Task 3.5 — EXPLAIN (ANALYZE, BUFFERS)** on the scan SQL verbatim, in a throwaway database `twt_explain` on the same container (dropped after): 12,000 members (10,000 `active` past their first year, 1,000 `lock-in`, 1,000 `lapsed-unpaid`) over 20 Pariwars, 108,000 events, 24,000 receipts. **JIT off: 142.8 ms** (planning 4.5 ms); JIT on: 175.8 ms. Plan: Seq Scan `members` (state filter) ⋈ Hash `member_kyc_profiles` → Merge Semi Join with a Seq Scan of `events_log` for the `EXISTS lock_in_entered` (16 ms over 108k rows) → per member a Bitmap Index Scan on `events_log_stream_id_event_version_uq` (0.007 ms × 10,000) and an Index Scan on `vyawastha_shulk_receipts_pariwar_member_idx` (0.003 ms × 10,000). **No index added** — no evidence one is needed at this size; the `events_log` semi-join is the first to grow (an index on `(event_type, stream_id)` is the candidate if it ever does). Roster Row 67 (d) — recorded here, the dated line written at landing.
- **Task 4.3:** no mobile, admin or UI code renders a confirm response's `receipt.validThrough` (`git grep` over `apps/mobile`, `apps/admin/src`, `packages/ui`) — nothing to change.
- **Task 6.4 — the fence at the pin (`580ef3c4`, sources extracted with `git archive`):** hits = `handlers.ts#confirm`, `#renewConfirm`, **`#status`**, `data-export/assemble.ts#assembleMemberExportWithPolicy`, **`renewal-read.ts#deriveVyawasthaShulkStatus`**, **`#getVyawasthaShulkStatus`**, **`renewal-scheduler.ts#selectRenewalCandidates`**, `receipt-write.ts#insertVyawasthaShulkReceipt`, `schema/vyawastha_shulk_receipts.ts#<module>` — exactly the allow-list plus the renewal readers this story removed (bold). After: the allow-list only (+ the test-only seed helper). `packages/contracts/src/payments/vyawastha-shulk.ts` DECLARES the field and reads nothing, so it is not a hit (the story's allow-list named it; dropped as a stale entry). `getLatestReceiptAt` is kept in the trigger list although deleted — without it the pin run missed `renewal-read.ts`.
- **Deviations, recorded:** (1) AC13's new legs live in a `describe` appended to `lock-in-expiry-reachability.spec.ts` (they reuse its real-route helpers — a spec file exports nothing); (2) AC13 (a)'s DigiLocker identity is `readyMember('aadhaar_kyc')`'s directly inserted profile (V from the 0237 trigger), ⛔ the fixture DigiLocker provider route; (3) AC2's routes are driven through the real writers (`upsertMemberKycProfile`, `recordIdentityValidation`) in the domain suite, ⛔ HTTP; (4) the old R18 positive control ("lock-in / lapsed members ARE scan candidates") is inverted: under DL6 the state pre-filter keeps them out of the scan (3.8 W5) — the leg now asserts they are NOT scanned and never asked; (5) `RenewalTickResult` gained `scanned` and the id lists; `candidates` now counts members that opened a transaction.
- **Task 8.1 — `ci:local` (2026-12-13), two runs, both recorded, each on a FRESH `postgres:16.16-alpine` (`twt-3-19-ci`, :5490, 237 migrations):** (1) on `47693d13`: **41/42** — RED `integration-tests`: ONE domain leg, 3.13's `identity-validation.spec.ts` *"`confirmed` flips `trustee_verified` and ⛔ other KYC column changes (byte-identical except the flag + updated_at)"* — a REAL consequence of this story: the 0237 trigger now stamps `identity_verified_at` on that confirmation. Fixed in `9b693ac7` (the leg names the column: NULL before, the confirming transaction's `now()` after; the writer still writes only the flag + `updated_at`). (2) on `9b693ac7`, the container REBUILT fresh: **42/42 green** — domain 9,859 passed (626 files), api 4,159, jobs 2,492, validity-service 296; every gate, lint, typecheck, build, `friction-budget` and `integration-tests` green. A red run then a green re-run — the red was this story's and is fixed, ⛔ load.
- **Regression runs (dedicated container :5489):** domain unit `membership-year` 26 + `renewal-read` 12; domain live `identity-verified-at` 12, `renewal-membership-year` 6, `renewal-fee-switch` 3; validity-service unit 236 (60 DB-gated skipped); ui `member-status` 47; admin 2 files 62; jobs `assignable-roster` 8 + the three renewal live files 11; contracts 2010; api live `vyawastha-shulk/*` 48 + `lock-in-expiry-reachability` 8; api unit fence 3; mobile fee / renewal copy + widget 126. Typecheck clean (domain, contracts, validity-service, ui, jobs, admin, api); eslint clean on every touched file; `friction:check` green (no member-facing surface touched); OpenAPI determinism green.

### Completion Notes List

- 2026-12-13 — Story created (`bmad-create-story 3.19`): ultimate context engine analysis completed — comprehensive developer guide created. DL1–DL9 PROPOSED for BigDev at Task 0.2; ⛔ code before Task 0.
- 2026-12-13 — v1.1 (validate pass, all findings applied at BigDev's choice): see the Change Log. DL3 part (ii) is now a Panel QUESTION for the DL8 note (non-blocking for the build; a Row 59 leg).
- 2026-12-13 — **The Panel ruled the DL8 note: Q1 A, Q2 A, Q3 A, Q4 A** (relayed by BigDev: *"Panel has ruled / by DR and KB / Q1 A, Q2 A, Q3 A, Q4 A"*) — Decision `2026-12-13-588` (Trustee-ratified) committed alone `39908c70`; the note's RULED block `5803ee24`. Q1 A confirms `-585` (no rework); Q2 A / Q3 A are DL3 part (ii) exactly as "The rule" and AC4 already pin it — the build is unchanged, and AC4's "(ii) pinned to (A)" rows now cite `-588`; Q4 A is row `3-19a`'s predicate (`everPaid` ∧ `now ≥ P`), narrowing `-586` item 2 in part by name. Roster Row 67 (b), (c) MET; deferred-work 3.19-P1 closed by `-588`. Wherever this file says "part (ii) — the Panel's" / "pending the DL8 note", read: ruled (A) by `-588`.
- 2026-12-13 — **BUILT (Tasks 0–6, 7.1).** The membership year is ONE pure module (`member/membership-year.ts`): L = the first `lock_in_entered`, V = the profile's NEW write-once `identity_verified_at` (migration 0237: trigger + CHECK equal to `isKycIdentityVerified`), A = max(L, V), UTC leap-safe anniversaries, and the paid-through fold P (`-588` Q2 A / Q3 A). The status read, `/status`, `/renewal-status` and the validity payload (+ `everPaid`) read it; the presenter reads `everPaid` (a payer with no year sees no "no payment on record"). The 3.8 tick scans MEMBERS, pre-classifies in TypeScript (noAnchor / neverPaid / paidInGrace counted), takes the intake key first and reads state and year unbounded per candidate, keyed on P, on its own pool with a budget, abort signal and ring resume; both receipt writers take the intake key (DL7 (B)). The receipt's own `valid_through` is written as before and fenced from every renewal / status / validity reader. No member words changed; the 3-19a widget gate untouched. OPEN: Task 7.2 (the emulator pass), 8.1 (`ci:local`), 8.2–8.3 (landing and its records — at landing).

### File List

Code and tests (vs `580ef3c4`):
- `packages/domain/migrations/0237_member-kyc-identity-verified-at.sql` (NEW), `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/member/membership-year.ts` (NEW), `packages/domain/src/member/index.ts`, `packages/domain/src/member/renewal-read.ts`, `packages/domain/src/member/renewal-scheduler.ts`
- `packages/domain/src/schema/member_kyc_profiles.ts`, `packages/domain/src/kyc/identity-verified.ts` (header), `packages/domain/src/claim/death-report-lock.ts` (header), `packages/domain/src/payment/receipt-read.ts` (`getLatestReceiptAt` deleted)
- `packages/domain/src/test-utils/membership-year-seed.ts` (NEW — test-only)
- `packages/domain/tests/member/membership-year.test.ts` (NEW), `packages/domain/tests/member/renewal-read.test.ts`, `packages/domain/tests/integration/member/identity-verified-at.spec.ts` (NEW), `packages/domain/tests/integration/member/renewal-membership-year.spec.ts` (NEW), `packages/domain/tests/integration/member/renewal-fee-switch.spec.ts`
- `apps/jobs/src/member-renewal-lifecycle.ts`, `apps/jobs/src/boot.ts`, `apps/jobs/tests/member-renewal-lifecycle.test.ts`, `apps/jobs/tests/member-renewal-fee-optional.test.ts`, `apps/jobs/tests/member-renewal-cron-wrapper-live.test.ts`, `apps/jobs/tests/assignable-roster.test.ts`
- `apps/api/src/modules/vyawastha-shulk/handlers.ts`, `apps/api/tests/integration/vyawastha-shulk/renewal.spec.ts`, `apps/api/tests/integration/vyawastha-shulk/vyawastha-shulk.spec.ts`, `apps/api/tests/integration/member-lifecycle/lock-in-expiry-reachability.spec.ts`, `apps/api/tests/unit/receipt-valid-through-fence.test.ts` (NEW)
- `packages/contracts/src/members/validity.ts`, `packages/contracts/src/payments/vyawastha-shulk.ts`, `packages/contracts/src/notifications/renewal-reminder.ts`, `packages/contracts/scripts/emit-openapi.ts`, `openapi/v1.yaml`
- `packages/validity-service/src/service.ts`, `packages/validity-service/src/types.ts`, `packages/validity-service/tests/membership-year-lockstep.test.ts` (NEW), `packages/validity-service/tests/{determinism-runner.ts,payload.test.ts,redaction.test.ts,restoration-discipline-fold.test.ts}`
- `packages/ui/src/member-status/presenter.ts`, `packages/ui/src/member-status/view-model.ts` (doc comment), `packages/ui/tests/member-status/{presenter,moderation}.test.ts`, `packages/ui/tests/contribution-disclosure/presenter.test.ts`
- `apps/admin/tests/member-status-panel.test.tsx`, `apps/admin/tests/verifier-console.test.tsx`

Records (governance and records commits):
- `.decision-log.md` (`-587`, `-588`), `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-13-3-19-membership-year.md` (NEW), `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-pay-button-for-paid-members.md`
- `_bmad-output/implementation-artifacts/3-19-membership-year-anchored-on-joining-and-verification.md` (this file), `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/planning-artifacts/epics.md`, `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`, `_bmad-output/planning-artifacts/architecture.md`, `docs/launch-gate-inventory/inventory-roster.md`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-13 | v1.0 | Created from `-585` / `-586`, the row block, `deferred-work.md` `3.14-R2c-Y1`, and a code trace at `580ef3c4`. |
| 2026-12-13 | v1.1 | Validate pass (`bmad-create-story validate 3.19`; 3 independent verifiers, every load-bearing finding re-checked at the pin; BigDev: apply all). The tick: intake key first (unconditional), state AND year read unbounded (a mid-tick payment no longer re-graces a payer), AC6's scan / pre-classification order spelled out (the never-paid counter reachable; ⛔ `GREATEST`). AC13 re-driven by shifting the whole joining history (anchor-only back-dating was unbuildable); AC13(d) "once per `P`". DL3 split: (i) author's, (ii) repeated prepayments and after-lapse payments → Panel QUESTIONS in the DL8 note. AC2: an eighth (disagreeing) route, tick-only, alarmed; fixtures made consistent. AC10: the "paid, no year" presenter branch; the full `everPaid` fixture list. AC11 narrowed (fee-optional status lines → new item). DL7 reduced to `renewConfirm`; DL8 corrected (header already carries the reading; the 14-5 note exists); `-585` item 6 → Row 59 + deploy legs; Policy-meaning sentence "confirmed" + caveat; Task 6.4's fence keyed on the column; Task 0.2b; low-severity cites (`pariwarId` signatures, `:288` → `-524` item 2, Niyamavali quotes, OpenAPI lines, ledger letter). Fix-diff review of the patch (1 HIGH, 3 MEDIUM, 3 LOW applied; one cite correction rejected — `handlers.ts:179/:232/:635` verified): Task 6.4's fence keyed on the receipt's VALUE (whole-row selects defeated a column key); AC6 counts `paidInGrace` (a paid member left in grace — DL7 race / joining route from grace) and gains the `afterPreClassify` hook; DL7 (B) covers the joining Confirm's receipt insert too; the 3-19a predicate is ASKED as (ii-c), not named; AC13(b) margin and shifted `paid_at`; the scan's EXISTS over any `lock_in_entered`. |
| 2026-12-13 | v1.2 | Task 0.2 answered by BigDev (all recommended options, except DL1 — revised to (C') after BigDev asked why a column was not recommended): `V` = `member_kyc_profiles.identity_verified_at`, write-once, maintained by a `BEFORE INSERT OR UPDATE` trigger with a CHECK equal to `isKycIdentityVerified` — agreement by construction; AC2's runtime check, skip arm, alarm and the "eighth route" item removed (that member now gets a year); ONE migration (Task 1.4); the two profile writers and the 26 test files inserting verified profiles unchanged. DL7 (B), Row 59 + deploy legs, dedicated container, the Policy-meaning sentence confirmed — recorded above the DL table; Tasks 0.2 / 0.2b done. |
| 2026-12-13 | v1.3 | The Panel ruled the DL8 note Q1 A, Q2 A, Q3 A, Q4 A (`-588`, DR + KB) — records only (Completion Notes); no AC or Task changes: the build already carries (A) on each. |
| 2026-12-13 | v1.4 | BUILT — Tasks 0–6 and 7.1 (code `4bc75817`, `8151604a`, `513f606d`, `439939d2`); Debug Log (mutants, EXPLAIN, the fence at the pin, deviations), File List. Open: 7.2, 8.1–8.3. |
| 2026-12-13 | v1.5 | Task 8.1 — `ci:local` 41/42 (a 3.13 leg seeing the new trigger-stamped column; fixed `9b693ac7`) then 42/42 on a rebuilt fresh container. |
