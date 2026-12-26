---
baseline_commit: b340da8be
---
# Story 3.17a: When a Pariwar's fee is made required, every member who owes it gets a full 90 days to pay

Status: done

<!-- v1.0 — created 2026-12-25 by bmad-create-story in worktree `.claude/worktrees/3-17a-grace-fee-required`, branch
`story/3-17a-grace-when-fee-made-required`, baseline `b340da8be` (= `origin/main`, fetched 2026-12-25). v1.1 — validated 2026-12-25
(three fresh-context verifiers; BigDev: "apply all, drop AC3"). Task 0 DONE 2026-12-25 (v1.12): decisions `-641` … `-645`; Task 1 may start.

Glyph register: `⛔` NEGATES the words after it ("⛔ API change" = no API change) · `⭐` = action / emphasis · `⚠` = hazard. -->

## Story

As a member who joined without paying (or whose paid year ended) while the fee was optional,
I want a full 90 days to pay (the same grace a renewing member gets), counted from the night the app starts it for me, and to be told so in the app,
so that a change the Trust makes never ends my membership — and my family's help — before I had a fair chance to pay.

## What is ruled, and what is not (read first)

| Ruled, verbatim | Source |
|---|---|
| *"They are given the same 3-month grace a renewing member gets"* to pay; *"if they do not, their membership lapses as a renewal would"*. *"A free member is told, has three months, and can keep their membership by paying."* Cost accepted: *"Some will lapse — and a lapsed member's family is ⛔ helped."* | `2026-11-27-515` Q3 A (Trustee-ratified) |
| While optional: *"nobody loses their membership for not renewing"* | `-515` Q1 B |
| The Super Admin makes the fee required, one Pariwar at a time, and may turn it off again | `2026-11-28-525` P4 (the Panel's own answer); `-527` item 4 (*"Part B is fine"*) |
| A free member's CLAIM stays judged by the day of Submit once the fee is required | `-525` P2 A |
| A payment after a lapse buys *"The rest of the year they are in."* Each payment buys *"the next year not yet paid."* | `2026-12-13-588` Q3 A, Q2 A |
| *"Grace (+1 … +90 days), lapse and the reminders … count from the anniversary and exist ONLY where the Pariwar's fee is required"*; the anniversary never moves | `2026-12-12-585` items 2–3 (author) — **confirmed by the Panel**, `-588` item 1 ⇒ changing the start for a PAYER is the Panel's (PQ1 (b)) |
| A reported-dead member: ⛔ reminders, but grace and lapse run on | `-589` (author) / `-590` (Trustee-ratified) |
| A removed member: *"Only the pushes stop. … the fee cards inside the app stay as they are until the sign-in switch is turned on"*; grace and lapse run on | `2026-12-19-618` Q3 A, Q1 A (Trustee-ratified) |
| A never-paid member *"keeps the existing "Membership fee" card … — unchanged"* | `-586` item 2 (Trustee-ratified) ⇒ replacing it with `fee_due` NARROWS it (PQ4) |
| ⛔ Fee cards on Home while a death report stands — it names THREE cards; `fee_due` is a fourth (our reading: the same rule; told as T2) | `2026-12-23-620` option A |

**✅ RULED 2026-12-25 (Trustee-ratified, DR + KB) — build the (PQn)-marked parts as written.**
- ✅ **The words are final — build the table under PQ4 as it stands** (`-642` Q4 A; the five body / intro lines by `2026-12-25-646`, *"Kindly pay it …"*). ⛔ Use the wording inside the sent notes or older entries. Nothing in this story waits on the Panel.
- `-642`: PQ1 (a) A, (b) A · PQ2 A · PQ3 A (as built) · PQ4 A (the three existing lines stay) · PQ6 B (a separate build). `-643`: PQ2's second question A — a member reported dead or removed is ⛔ lifted (AC10).
- `-644` (the follow-up note): **F1 A SUPERSEDES PQ5 B** — no lapsed member's family is helped, except by the Panel's exception, open to every lapsed member. **F2 A** — the lapsed card no longer speaks of the family (words now by `-646`). **F3 A** — one trustee alone may decide the exception.
- ⛔ Built here: the claim-side check of a lapse and the exception (`3.17a-D1`, row `6-39c`). They must exist before the first fee-required flip.

**Policy meaning (AI-10-1) — this story CHANGES who loses their membership, and when.** In the member's terms, CONFIRMED by BigDev 2026-12-25 (`2026-12-25-645` item 1; a record, ⛔ app copy):
*"If the Trust makes the fee required in your Pariwar and the year you are in is not paid for, you have 90 days to pay, counted from when the app starts them (after your joining wait and identity check). The app shows a fee card on Home. Your family can still be helped during those days. If you do not pay, your
membership lapses, and your family is not helped until you pay — unless the Trustee Panel decides otherwise in a genuine case."*
⚠ "The app shows a fee card" does ⛔ hold while a death report stands (`-620`), while the gate read fails (`3.19b-D2`), or for a member who does not open the app (DL8).
**Checked against the Niyamavali** (`docs/legal/niyamavali.md` in the main checkout; a rulebook, ⛔ ratified — [[feedback_niyamavali_rulebook_not_spec]]):
- §2.3 *"A **[[3-month]] grace period** applies after the renewal due date."* — **AGREES** on the length; its words tie the start to the due date, which supports PQ1 B. It has no fee-optional mode.
- §2.3 next sentence (R7(C), *"long gap → new-registration treatment"*) — **unruled, nothing built** (`-588` "Not decided here").
- §2.5 *"A member who is terminated or lapses may re-attempt membership only after a [[12-month]] rejoin lock"* — **CONFLICTS** with "until you pay"; `-589` recorded it as superseded in effect by `-588` Q3 A.

⚠ **How a lapse reaches a family today: it does not, in code.** The claim door is OPEN for `lapsed-unpaid` (`intake-door.ts` `lifecycleRefusal` ⇒ `null`) and the membership check reads the joining act, ⛔ the lapse.
PRD FR-1A says a lapsed member is *"not eligible to claim"*. ⛔ Built here: deferred item `3.17a-D1` (Task 0.5) and a Row 59 leg own it. `-644` F1 A ⇒ the check is owed for EVERY lapsed member, with the Panel's exception.

## What is broken today (traced at `b340da8be`)

1. **A free member never gets a grace.** `classifyRenewalCandidate` answers `never-paid` and the tick skips them for ever (`renewal-scheduler.ts`).
2. ⭐ **A free member in their FIRST YEAR is not even scanned.** The scan needs a `lock_in_entered` at least one year old. The row's comment
   ("the never-paid arm is THE one place 3-17a widens — no scan rewrite") holds only under PQ1 B; under PQ1 A the scan's `WHERE` must widen too — for `active` AND for
   `active-in-grace` (else a first-year member is graced once and then never found again: ⛔ reminders, ⛔ lapse).
3. **Two-day lapse.** Grace ends at `P + 91 d`. A payer whose `P + 91 d` passed while the fee was optional is graced on the first tick after the
   flip and lapsed on the next.
4. **The app calls them lapsed before the job has run.** `days_until_lapse` is `P + 91 d` date arithmetic, clamped to 0, whatever the state; `RenewalStatusWidget` computes
   `lapsed = !in_renewal_grace && days_until_lapse === 0`. From the flip to the next 03:00 tick, an `active` payer past `P + 91 d` reads *"Your membership has lapsed."* — untrue.
5. **A graced free member is told nothing.** `deriveVyawasthaShulkStatus` returns `inRenewalGrace: false` and null days whenever `paidThrough` is null; Home
   still shows *"You can pay it at any time."* Once lapsed, the status headline reads *"Pending onboarding"*.
6. **Paying from Home's own button does not restore them (`3.19-D2`, roster Row 67 (e)).** The "Membership fee" card opens `(fee)/joining-fee` → the joining
   Confirm, which stores the receipt and appends ⛔ event from `active-in-grace` / `lapsed-unpaid`. For free members this is the MAIN route: they would pay and stay lapsed.
7. **Going back to optional strands people.** `if (!feeRequired) return 'done'` precedes every transition: a graced member stays in grace for ever, a lapsed one stays lapsed (W2, W24). And the tick
   returns before the switch for every never-paid, `paid-in-grace` and `lapsed-unpaid` member (the classifier's first-match order; the state guard).
8. **`RenewalStatusWidget` hides any card with a null `paid_through` TWICE** — inside `renewalCardFor` and again in the component's own guard after it. A never-paid member always has a null `paid_through`.

## Acceptance Criteria

ACs marked **(PQn)** are written to the recommended option; the ruling governs. ⛔ Build a PQ-marked part before its ruling.
`P`, `A` and the fold are `membership-year.ts`'s. All day arithmetic uses `addUtcDays`.

**AC1 — One rule for when a grace ends, recorded on the event.** When the tick appends `member.grace_entered`, the payload carries `grace_ends_at` (ISO instant):

| Member (state `active`, anchor `A` present, fee required) | Graced | `grace_ends_at` |
|---|---|---|
| Paid; `now < P + 1 d` | ⛔ | — |
| Paid; `P + 1 d ≤ now < P + 2 d` (the on-time nightly run) | this tick | `P + 91 d` — today's dates, unchanged |
| **(PQ1 (b))** Paid; `now ≥ P + 2 d` — the year ended while the fee was optional, the job was down, or the lock-in outlasted the year (`3.14-N2`) | this tick | `now + 90 d` |
| **(PQ1 (a))** Never paid, first year included | this tick | `now + 90 d` |
| No anchor, or still in `lock-in` / `pending-valid` | ⛔ — starts on the first tick after they become `active` | — |

⛔ "Since when has the fee been required" is ⛔ computed anywhere: the grace counts from the member's OWN entry (v1.1 — BigDev dropped AC3).
(PQ1 (a) ruled A ⇒ ⛔ re-plan.)

**AC2 — One effective end, used by the tick and the status read.** `effectiveGraceEnd = the LATER of (the latest grace_entered's grace_ends_at, if any) and (P + 91 d, if P is set)`; "latest" = highest `event_version`.
`grace_expired` fires only from `active-in-grace`, at `now ≥ effectiveGraceEnd`, with the fee required. ⇒ an event without the field (all of them today) reads `P + 91 d`, and a member who paid while in grace is never lapsed on
the old end. Neither value ⇒ ⛔ lapsed: counted in a new `graceWithoutEnd` list and alarmed (fail toward the member). `grace_ends_at` is OPTIONAL in `GraceEnteredPayloadSchema` (`.strict()` kept).

**AC3 — WITHDRAWN (v1.1).** It derived the start of the current fee-required run from the flag's version history. ⛔ Build it. Two consequences, recorded: a run of nights off costs a member nothing (they get `now + 90 d`); and if a
member's lift (AC10) failed on EVERY night of an optional period, their old end still stands at the next flip — accepted as rare and listed as `3.17a-D2`. ⚠ If the Panel rules **PQ2 C**, that case becomes certain ⇒ re-plan AC2 before building. It is certain too for a member PQ2 leaves unlifted (reported dead, removed) — the note says so as a cost.

**AC4 — The tick finds everyone.** The scan returns, in one query: `active` members as today (first lock-in ≥ 1 year ago); **every** `active-in-grace` and `lapsed-unpaid` member, whatever their join date; **(PQ1 (a))** every `active` member with ⛔ receipt,
whatever their join date. After the scan, for each Pariwar that has a never-paid, in-grace or lapsed row, the tick asks the EXISTING `isFeeRequired` reader once, in a short `withPariwarScope` transaction of its own; the reader's memo then serves the candidates.
- One read and at most one alarm per Pariwar per tick (both pinned today). A flip during a tick takes effect on the NEXT tick — write that in the header.
- Only rows with work to do become candidates: a lapsed, unpaid member of a fee-required Pariwar and a never-paid `active` member of an optional one open ⛔ transaction. The latter stay counted in `neverPaid`, ⛔ alarmed.
- An unreadable switch affects ITS Pariwar only: never-paid rows, and lapsed rows with `now ≥ P` or no `P`, are skipped this tick; a lapsed or in-grace row with `now < P` is still restored (AC6a); paid rows past `P` behave as today (Day-0 marker kept, the rest skipped).
- The read's transaction sets the same `SET LOCAL` timeouts. A failure OUTSIDE the reader (connect, scope) counts as unreadable for that Pariwar only, alarmed once — ⛔ it ends the tick. If the budget or the abort signal stops the reads, the rows of Pariwars not yet read go to `unprocessed`, and `resumeAfter` keeps the position the tick was given if no candidate started.
- A global version of the switch is honoured by the reader for every Pariwar, as today (a governance violation, ⛔ special-cased).

**AC4a — Order inside a candidate's transaction.** Timeouts → intake key + death report → current state (`active`, `active-in-grace` or `lapsed-unpaid`, else `raced`) → year, unbounded → **(1)** paid but not restored (AC6a) →
**(2)** the Day-0 marker, as today (paid members only) → **(3)** the switch; unreadable ⇒ stop, marker kept → **(4) (PQ2 A)** optional ⇒ lift (AC10), decided from STATE and, if PQ2 rules so, the two guards (the death answer already read; `isMemberRemoved`), before any classification of the year → **(5)** required ⇒ classify, at most ONE transition, then reminders.

**AC5 — Reminders follow the member's own grace.** With `B = effectiveGraceEnd − 91 d`, reminders fall on the IST date of `B + 30 / 60 / 75 / 89`, for a member in grace; the nudge's `valid_through` and the `singletonKey` date carry `B`. On-time grace ⇒ `B = P`, output
unchanged. The death-report and removed-member guards stay as they are, in their order. ⛔ Day-0 `valid_through_reached` for a never-paid member (there is no `P`).

**AC6 — Paying by EITHER route restores the member (closes `3.19-D2`, both arms).** In the joining Confirm's tx-1, under the intake key it already holds:
- **Fresh receipt**, state `active-in-grace` or `lapsed-unpaid` ⇒ append `member.vyawastha_shulk_paid` (`kind: 'renewal'`, `actor: 'member'`, the stored receipt's UTR) ⇒ `active`, whatever the switch says.
- **Same-`tr` re-confirm**, state still in grace or lapsed and the stored receipts give `P > now` ⇒ the SAME append (it repairs a lost one). Already `active` ⇒ ⛔ event.
- **Same UTR, new `tr`** (`isReceiptPariwarUtrDuplicate`): the member's OWN receipt, and either the state is `pending-fee` / `lock-in` / `pending-valid` or the stored receipts give `P > now` ⇒ the re-confirm above, with THAT receipt (found by UTR + `memberId`) carried into tx-2, ⛔ re-read there by `body.tr`.
  The member's own receipt with `P ≤ now` (last year's payment typed again), or anyone else's ⇒ 409 `vyawastha_shulk.utr_already_used`, as `renewConfirm` — ⛔ a success that bought nothing. (Today: an unmapped error — 3.17 W12 server half, W26.)
- **Every idempotent path now COMMITs tx-1** (`ok1 = true`). Today it leaves `ok1 = false` and `closeScopeTx` ROLLS BACK, which would silently undo the repair.
- **The receipt is never lost to the append.** The insert gets its own SAVEPOINT (a duplicate no longer aborts tx-1); the append gets a SECOND one, released only AFTER it succeeds, with its own `catch`. On `MemberStreamConcurrencyError`: roll back to it, re-read the state, append only if still in grace or lapsed; three tries.
  Still failing ⇒ the receipt commits, an error is logged with the member id only, and AC6a repairs it that night.
- The `member_vyawastha_shulk.paid` audit carries `kind: 'renewal'` when the event was appended.
- From every other state the route is unchanged apart from the UTR mapping. The claim's joining-act read is unmoved (`from_state = 'pending-fee'` only) — prove it with a leg.

_2026-12-25, code review: `pending-kyc` joins the states in which a member's own reference typed again is a re-confirm (a Confirm there stores the receipt and answers `outstanding`); and a re-confirm that returns a member to `active` writes the `paid` audit with the STORED receipt's UTR and amount._

_2026-12-25, code review round 2 (CR2-P3, `3.17a-D3`): "the stored receipts give `P > now`" is ⛔ enough for the member's own reference under a new `tr` — once they have joined it must also be their LATEST payment; an older one ⇒ 409. A repair names the latest payment, as AC6a does. The `paid` audit fires after tx-1's commit, whatever tx-2 does._

**AC6a — The tick restores a member who has paid (DL10).** State `active-in-grace` or `lapsed-unpaid` with `now < P` can only mean "paid, event missing". The tick appends the same `member.vyawastha_shulk_paid` (`actor: 'system'`, the latest stored receipt's UTR and amount), whatever the switch says and
even if it is unreadable. The `paidInGrace` list becomes `restoredPaid`, still alarmed once per tick (it signals a failed append).

_2026-12-25, `-647` item 1: ALSO restored — a member in grace or lapsed with a receipt newer than their latest `grace_entered`, whether or not the date paid for has passed, and with or without an anchor (`paidSinceGraceSql`). "`now < P` can only mean" above is one of two tests, ⛔ the only one._

**AC7 — The status read tells the truth.** `getVyawasthaShulkStatus` (as of `at`, every input bounded by `at`):

| State | P | `daysUntilGraceEnds` | `inRenewalGrace` | `graceRemainingDays` |
|---|---|---|---|---|
| `active-in-grace` | any | days to `effectiveGraceEnd` | true | same |
| `active-in-grace`, no end known | null | null | true | null |
| `lapsed-unpaid`, `P > at` (paid, not yet restored) | set | today's figure (> 91 ⇒ ⛔ card asks them to pay again) | false | null |
| `lapsed-unpaid`, otherwise | any | 0 | false | null |
| `active`, `at ≥ P + 91 d` | set | **91** (due, ⛔ lapsed; still `≤ 91`, so 3.19a's request card is unmoved) | false | null |
| anything else | set | today's figure | false | null |
| anything else | null | null | false | null |

`paid_through` stays null for a never-paid member. ⛔ New wire key on `renewal-status` or the validity payload (`.strict()` clients — an installed app would fail to parse). Contract prose and `openapi/v1.yaml` say the days can be set while `paid_through` is null. `packages/validity-service` still reads ⛔ flag.
Known and recorded: an `active` payer between `P + 2 d` and `P + 91 d` right after a flip has a wire figure lower than the 90 days they will get; no screen prints it.

**AC8 — Home (PQ4 words).** A third card, `fee_due`, in the renewal slot: title, a grace body (or the last-day body when the count is ≤ 1), or the lapsed body; button → `JOINING_FEE_HREF`. ONE hook gives BOTH components the same decision from the same inputs — the fee status only while `isSuccess`, the renewal status, and the
`useFeeCardsGate` answer:

| Gate | Fee status (never paid) | Renewal status | Renewal slot | `JoiningFeeHomeCard` |
|---|---|---|---|---|
| false (death report, or its read failed) | any | any | nothing | ⛔ `fee_later` |
| true | optional | any | ⛔ `fee_due` | `fee_later`, as today |
| true | required | in grace with a count, or lapsed (`days = 0`) | **`fee_due`** | ⛔ `fee_later` |
| true | required | loaded, neither | nothing | `fee_later` (PQ4 asks its words) |
| true | required | loading or failed, no data | nothing | ⛔ `fee_later` ("at any time" may be untrue) |
| true | loading or failed | any | nothing | as today, but ⛔ `fee_later` when the last good fee status says required AND the last good renewal status is absent or shows grace or lapse |

- `finish_joining` and paid members' cards: unchanged, words included. A REMOVED member who can still sign in sees `fee_due` (`-618` Q3 A).
- Both null-`paid_through` guards in `RenewalStatusWidget` must let `fee_due` through; the card shows ⛔ "valid until" line. Status text is a polite live region like the renewal card; numerals Latin; the button is 48 dp.
- Home re-reads the fee status and the renewal status on focus and on return to the foreground, the way `useFeeCardsGate` does (`cancelRefetch: false`). Today both are up to 1 h old and an open Home never re-reads them.
- `(fee)/joining-fee`'s intro: `joiningFeeIntroKey` also takes the renewal status; a member in grace or lapsed gets the new intro, ⛔ *"You can pay it at any time."*

**AC9 — Status screen.** A never-paid lapsed member: headline *"Expired — you can renew"* (⛔ "Pending onboarding"). In grace the headline follows from AC7. The fee section keeps "No … payment on record" and adds the grace line while in grace. ⛔ "Days remaining until lapse." for a never-paid member: the line has no number in it,
and it would be wrong once lapsed. The same on the admin variant. `vsInGrace` while the fee is optional stays as it is (under PQ2 A it lasts until the next tick).

**AC10 — (PQ2 A) Back to optional.** On the next tick after a Pariwar's fee stops being required, a member in `active-in-grace` or `lapsed-unpaid` returns to `active` by a new `member.fee_requirement_lifted` (system actor; identity from every other state). It must work for each of: never paid; paid, past `P`; no anchor; first-year; lapsed.
A reported-dead or removed member is NOT lifted (PQ2's second question, A); a member found alive or restored is lifted on the next tick while the fee is still optional. A suspended member IS lifted. If the fee is required again later, AC1 gives them a fresh 90 days. An unreadable switch changes ⛔ anybody. A staged or malformed version reads as optional, as for every other reader, and DOES lift.

**AC11 — The switch's own words.** The flag description and the `governance_boundary.yaml` cost lines stop saying *"graced and lapsed on two days in a row"* and *"a free member has no renewal date at all"*; they say what now happens (≤ 512 chars) and that the rule is to use only `full` (in code, a staged state whose cohort matches also turns it on).
Edited deliberately: both golden hashes, the word-for-word `toContain` in `capability-bar.test.ts`, and the registry comment above the description. The old words were BigDev's (`-526` item 2): the new ones are put to BigDev at Task 0.2 and supersede them by name.
Draft (475 chars; the "Off again" sentence follows PQ2, the "next nightly run" one PQ1): *"Off (the default) = the joining fee is optional: a member may finish joining without paying (Story 3.17). On = the fee is required in this Pariwar: from the next nightly run, each member who has not paid for the year they are in has 90 days to pay, then lapses. Off again = members in grace or lapsed return to active. Use only the full state. Only the Super Admin may change it, one Pariwar at a time (Decision 2026-11-28-525 P4); a global version is a governance violation."*

_2026-12-25, `-647` item 2: the description's "Off again" sentence ends "(not if reported dead or removed)" (509 characters)._

**AC12 — Cost measured before the flip (`3.19-CR2-W3`).** Recorded in the story: the widened scan's `EXPLAIN (ANALYZE, BUFFERS)` at ≥ 10 000 members (free, in grace and lapsed included), and one real tick gracing ≥ 10 000 free members — time per candidate, and how many ticks the 40-minute budget needs. Members graced on a later tick still get their full 90 days.
A payer left `unprocessed` on their exact reminder day loses that reminder: record how many (DL7).

**AC13 — End to end, on real producers.** Free member joins by the real Submit route → real lock-in expiry tick → Super Admin flips the switch through the real route to `full` → renewal tick, with the real reader from `@twt/jobs/src/member-renewal-lifecycle.js`, graces them (first year) → `renewal-status` shows 90 days → (a) pays by the joining route → `active`;
(b) does not pay → still in grace at day 89, lapsed at day 90 (shift the history with the extended `shiftMemberHistory`), both reached by the REAL scan.

## Tasks / Subtasks

- [x] **Task 0 — Decisions and records (⛔ code before 0.1–0.3)**
  - [x] 0.1 Preflight: `git fetch origin`; re-read the next free ids LIVE in every worktree (at validation: Decision `-641`, roster row 80, ledger after `2026-12-25z`; peers hold migrations to `0252`; this story needs ⛔ migration). `ListAgents`.
  - [x] 0.2 **DONE 2026-12-25:** *"all as recommended, Hindi is fine"* ⇒ Decision `2026-12-25-641`, committed alone `8c7ab08fa`. As asked: BigDev answers DL1, DL2 and DL4–DL10 (DL3 is withdrawn), confirms the Policy-meaning sentence, and reads the AC11 description. Record one author-commit Decision, committed ALONE. It names what it supersedes: `-526` item 2 (the warning's words); `-619` DL2 *"The server path is unchanged (… ⛔ event past lock-in)"*.
  - [x] 0.3 **WRITTEN and SENT 2026-12-25** (BigDev: *"note sent"*; ⛔ ruled yet): `trustee-panel-routing-note-2026-12-25-3-17a-when-the-fee-is-made-required.md` (its Q1–Q6 = PQ1–PQ6; Q4 also asks about three existing lines); Hindi read by BigDev; E4 run, all as stated. As asked: BigDev reads the Hindi drafts (below), then the Panel note from `trustee-panel-routing-note-TEMPLATE.md` (§0 gate first; run E4 before sending) with PQ1–PQ6 and T1–T3; committed ALONE; BigDev sends.
  - [x] 0.4 **DONE 2026-12-25:** Decision `2026-12-25-642`, committed alone `e491b9771`. PQ2's second table: A, Decision `2026-12-25-643`. The lapsed card's words and the equal treatment of lapsed members: F1 A, F2 A, F3 A, Decision `2026-12-25-644`. The politer words: option A, Decision `2026-12-25-646`. Nothing is still owed to the Panel. As asked: On the ruling: transcribe verbatim, a Trustee-ratified Decision ALONE that narrows BY NAME what the answers change (`-585` item 3's "count from the anniversary" for PQ1 (b); `-586` item 2 for PQ4; `-525` P2 A if PQ5 is A), then adjust the (PQn) ACs and tasks HERE before building them ([[feedback_spec_edits_must_propagate_to_tasks]]).
  - [x] 0.5 **DONE 2026-12-25** (Row 59 legs (g), (h); row `6-39c` minted by `2026-12-25-645`). As asked: Dispose the deferred items in the table below (dated lines; "Closed by" only at landing); add `3.17a-D1` and `3.17a-D2`; correct the 2026-12-13 "THE one place" line in `deferred-work.md`. Roster Row 59: new leg **(g)** (DL8), a leg for PQ5 + `3.17a-D1`, and the pointers named in the table. `epics.md`: a Story 3.17a block after 3.17. PRD FR-1A and architecture §1.14 dated lines.
- [x] **Task 1 — The scan and the switch (AC4, AC4a)** — the lapsed and in-grace arms: ⛔ PQ; the never-paid arm: PQ1 (a) ruled A, build it
  - [x] 1.0 FIRST scope the five unscoped ticks with `pariwarIds` (Trap 3) — the widened scan, AC6a and the lift would otherwise move other suites' members.
  - [x] 1.1 `selectRenewalCandidates`: the widened `WHERE`; rewrite the DELIBERATE cross-tenant block (what it now returns, and why lapsed members are in it).
  - [x] 1.2 `runRenewalLifecycleTick`: after the scan, one `isFeeRequired` call per distinct Pariwar with a never-paid, in-grace or lapsed row, inside the budget and the abort check. ⛔ Change `FeeRequiredReader` or `createJoiningFeeRequiredReader`.
  - [x] 1.3 `classifyRenewalCandidate` takes "required?" (yes / no / unreadable) and gives an answer for every state × year × switch row; an exhaustive unit table, the SAME function before the transaction and under the key. No anchor and the fee required ⇒ `no-anchor` wins, even in grace: alarmed, ⛔ lapsed.
- [x] **Task 2 — The grace end (AC1, AC2, AC5; PQ1 ruled A, A: build every row)**
  - [x] 2.1 `events.ts`: optional `grace_ends_at`; `packages/events/src/registry.ts` descriptions.
  - [x] 2.2 A PURE `graceEndFor(...)` and `effectiveGraceEnd(...)` beside `membership-year.ts` (AC1's table and AC2 = their unit tests) and one reader for the latest recorded grace end, `at`-bounded or unbounded. ⛔ Touch the fold (`FOLD_RULE`, `BACK_PROVE_RULE_VERSION` stay).
  - [x] 2.3 `renewal-scheduler.ts`: AC4a's order; AC6a's repair. Move `GRACE_END_OFFSET_DAYS` to one home (it is defined twice).
  - [x] 2.4 Header comments; `graceWithoutEnd` and `restoredPaid` in the result, alarms, info line and job output.
  - [x] 2.5 `membership-year-seed.ts`: an option for `grace_ends_at`; `shiftMemberHistory` also moves `payload.grace_ends_at` (else a shifted member never lapses).
- [x] **Task 3 — folded into Task 1 (v1.1).**
- [x] **Task 4 — The joining Confirm restores (AC6; ⛔ PQ)** — `handlers.ts` tx-1. ⛔ Change `enterLockIn`.
  - [x] 4.1 The two savepoints, the re-confirm repair, the UTR mapping (a `getReceiptByUtr` filtered by `memberId`, beside `getReceiptByTr`), the audit `kind`; mobile maps the 409 to `payment.error_utr_used` (that key only, after PQ4).
  - [x] 4.2 A tx-1 hook in `VyawasthaShulkHandlerTestHooks` (the existing one runs inside `enterLockIn`, in tx-2) so a leg can force the stream race.
  - [x] 4.3 `renewConfirm`: move `RELEASE SAVEPOINT` to after the append — today a failing append makes the `catch` roll back to a released savepoint and hides the real error.
  - [x] 4.4 Prose that becomes false: `handlers.ts` ("stores the receipt (tx-1) and emits nothing"), `(fee)/joining-fee.tsx` header, the `/confirm` description in `emit-openapi.ts`, the title of the "emits nothing" leg in `fee-optional.spec.ts` (it seeds only a joined member — add grace and lapsed legs).
- [x] **Task 5 — The status read (AC7; ⛔ PQ)** — `renewal-read.ts`, contract prose, OpenAPI regen, validity payload legs.
- [x] **Task 6 — Member surfaces (AC8, AC9; PQ4 ruled A; every word is final, `-642` / `-646`)**
  - [x] 6.1 The one hook; `renewalCardFor` gains `paid` in its input and `fee_due` in its answer; BOTH null guards in `RenewalStatusWidget`; `joiningFeeCardFor` takes the hook's answer; keys en + hi; `presenter.ts` (and the `vsInGrace` comment that leaves the question to this row).
  - [x] 6.2 The focus / foreground re-reads; the `(fee)/joining-fee` intro.
  - [x] 6.3 Small go-live items on the same path (DL9): `(renewal)/payment.tsx` also invalidates `memberValidityKey` (`3.19a-CR2-W1`); reword `fee-optional-for-status.ts`'s header (`3.19a-CR2-W3`).
- [x] **Task 7 — Back to optional (AC10; PQ2 ruled A, A — `-642`, `-643`)**
  - [x] 7.1 The event (28 → 29 types), schema, registry, reducer arm + `transitions` row, tick arm with the guards PQ2 rules; the count and coverage tests; confirm `door-input-fence.test.ts` stays green unedited.
- [x] **Task 8 — The switch's words (AC11; PQ1 and PQ2 ruled as the draft assumes — re-read 2026-12-25, no change)** — registry description and comment, `governance_boundary.yaml`, the `toContain` leg, both hashes.
- [x] **Task 9 — Proof**
  - [x] 9.1 Live-DB legs (Testing), AC12's measurements, AC13's reachability spec.
  - [x] 9.2 `pnpm turbo lint typecheck test`, root gates incl. `pnpm microcopy:test`, `openapi` check, capability-bar gate; live suites on a fresh container.
  - [x] 9.3 Emulator pass (Pixel_9, Hindi): `fee_due` in grace and lapsed, and at the last day; the switch flipped while Home is open, then a return to the foreground; pay from each → card gone, status active; a payer past `P + 91 d` right after a flip reads "due", ⛔ "lapsed"; ⛔ card with a death report standing.
- [x] **Task 10 — Landing records** — "Closed by" lines, Row 59 / Row 67 (e) dated lines, epics LANDED, row → done, ledger. Merged ≠ live.

### Review Findings

_`bmad-code-review 3.17a`, 2026-12-25, over `b340da8be..078ed32f4` (code and tests; records left out). Blind Hunter, Edge Case Hunter and Acceptance Auditor, all three returned. Findings read in code; ⛔ nothing executed._

- [x] [Review][Patch] (medium) (was Decision 1; BigDev 2026-12-25: A) A lost restore is never repaired once the paid-through date has passed, or with no anchor — the tick restores only while `now < P`. Make the tick also restore a member in grace or lapsed whose stored payment is newer than their lapse or latest grace entry; new legs; re-measure the scan (AC12). Widens AC6a: needs a decision entry and a dated line. [`packages/domain/src/member/renewal-scheduler.ts:399`]
- [x] [Review][Patch] (low) (was Decision 2; BigDev 2026-12-25: B) The flag description omits `-643`: add "(not if reported dead or removed)" after "return to active"; re-pin both golden hashes. Changes `-641` item 10's words: needs the same decision entry. [`packages/domain/src/feature-flags/registry.ts:329`]
- [x] [Review][Patch] (medium) A re-confirm that restores a member writes no `member_vyawastha_shulk.paid` audit (AC6; checklist family 8) — the audit is still inside `if (!idempotent)`, and both repair paths set `idempotent`. Emit when `!idempotent || restored`, UTR and amount from the stored receipt; assert it on both repair legs. [`apps/api/src/modules/vyawastha-shulk/handlers.ts:387`]
- [x] [Review][Patch] (low) The lift can append after a removal that commits between its `isMemberRemoved` check and its append (moderation does not take the intake key), against `-643` — re-check after the append and roll back. [`packages/domain/src/member/renewal-scheduler.ts:606`]
- [x] [Review][Patch] (low) The payment screen's intro vanishes while Home's new foreground re-read is in flight (the return from the UPI app) — `freshData` requires `!isFetching`. A failed re-read still blanks it. [`apps/mobile/app/(fee)/joining-fee.tsx:53`]
- [x] [Review][Patch] (low) A `pending-kyc` member's own UTR under a new `tr` is refused as "already used" — `JOINING_STATES` follows AC6's list, which omits it; needs a dated line on AC6. Reachable only by the gate's defensive path. [`apps/api/src/modules/vyawastha-shulk/handlers.ts:71`]
- [x] [Review][Patch] (low) The unreadable-switch leg accepts `active` OR `lapsed-unpaid` for all three members, so a wrong lift of a lapsed one passes that line — assert each member's one state. [`packages/domain/tests/integration/member/renewal-required-grace.spec.ts:280`]
- [x] [Review][Patch] (low) A failing `SAVEPOINT` in the jobs switch reader sits outside its `try`: no alarm from either side, and that Pariwar's never-paid and lapsed rows are dropped uncounted. Theoretical. [`apps/jobs/src/member-renewal-lifecycle.ts:113`]
- [x] [Review][Defer] A `paid` audit is lost if tx-2 fails after tx-1 committed (the receipt, and now possibly the restore) — the audit fires only after tx-2. [`apps/api/src/modules/vyawastha-shulk/handlers.ts:389`] — deferred, pre-existing placement

**Patched 2026-12-25** (`32a960f21` the decision `-647`, `ce18914dc` the code). A fresh reviewer then read the patch diff and found one fault of the patch's own: dropping `!isFetching` could pair a new renewal answer with an old fee status and show "You can pay it at any time" just after paying. Replaced before commit: the freshness rule is back, and the screen keeps the last good line while a read runs again OR fails (so the "still blanks it" above is fixed too). Each new leg was run against its fix removed and went red; one (the pairing leg) first stayed green, asserting before the re-render, and was corrected. After: domain member + flag suites 1 216 / 1 217 (the one red, `joining-next-step.spec.ts`, the known shared-database flake, 28 / 28 alone), jobs 2 668, mobile 3 937, API unit 1 659 (1 skipped), API confirm + lifecycle 95, typecheck and lint of the four touched packages green. ⛔ Run: the full `ci:local`; an emulator pass over the intro change.

**Round 2** — _`bmad-code-review 3.17a`, 2026-12-25, over the whole code diff `b340da8be..68063080c` (records left out), split server / client: Blind Hunter and Edge Case Hunter on each half, Acceptance Auditor on the full diff; all five returned. Round 1's eight fixes are all in the code. Findings read in code; ⛔ nothing executed._

- [x] [Review][Patch] (low) (was Decision; BigDev 2026-12-25: B — the words stay, the steps are explained in the registry comment and `governance_boundary.yaml`) CR2-D1 — "Use only the full state" cannot be followed as written — the flag ladder forces `off → canary → rollout → full` (`registry.ts:71`, enforced at the write), and neither the description nor `governance_boundary.yaml:240` says so. From the console the steps serve nobody (it forwards the empty cohort and has no cohort editor); by the API a matching cohort starts the 90 days early. The words are BigDev's (`-641` item 10, `-647` item 2). [`packages/domain/src/feature-flags/registry.ts:329`]
- [x] [Review][Patch] (low) (was Decision; BigDev 2026-12-25: A — keep the last good answer; replaces a 3.19a test) CR2-D2 — while the fee is optional, one FAILED re-read makes an open status screen show a paid member "Days remaining until lapse." and, once their year has ended, a past "Valid through" — `feeOptionalForStatus` drops the last good answer when the read fails (a 3.19a choice, pinned by a test). Home's new foreground re-read makes such a failure ordinary (the app reopened with no signal). [`apps/mobile/components/member-status/fee-optional-for-status.ts:14`]
- [x] [Review][Patch] (medium) CR2-P1 — just after paying, Home can say "You joined without paying … You can pay it at any time" with a Pay button: fee required, the renewal answer already new (`paid_through` set), the fee status still old (slower than the 2 s wait, or failed). `feeDueStanding` answers null for "has paid" and `feeLaterFor` reads it as "their 90 days have not started". A set `paid_through` must rule the card out; new leg. [`apps/mobile/components/fee/useFeeHomeCards.ts:90`]
- [x] [Review][Patch] (medium) CR2-P2 — the fee-status and renewal-status reads have no timeout, and Home's re-read joins the one in flight (`cancelRefetch: false`): one request that never settles is joined by every later focus and foreground, so Home keeps the old card and `(fee)/joining-fee` opens with no intro. Bound both reads, as the gate does. [`apps/mobile/components/fee/useFeeHomeCards.ts:109`]
- [x] [Review][Patch] (low) CR2-P3 — a member's own OLDER reference under a new `tr` answers 200 when a DIFFERENT payment covers them: `paidAhead()` folds all their receipts, ⛔ the one typed. A real second payment is then unrecorded but reported as done; from grace or lapsed the permanent event and audit name the wrong payment (also by an old `tr`), while the nightly run uses the latest. Accept only the latest receipt there, restore with the latest; legs with two receipts; a dated line on AC6, whose words allow it. [`apps/api/src/modules/vyawastha-shulk/handlers.ts:289`, `:308`]
- [x] [Review][Patch] (low) CR2-P4 — the renewal screen shows "already been used" beside a reference that was never tried, when the field is edited while Confirm runs; `FeePaymentBody` guards this (R52), this screen does not. [`apps/mobile/app/(renewal)/payment.tsx:85`]
- [x] [Review][Patch] (low) CR2-P5 — the held payment intro keeps "You can pay it at any time" after a fresh fee status says REQUIRED, while the renewal read runs or fails (AC8). From round 1's own fix; its legs all start from `intro_lapsed`. Drop a held `fee_later` line then. [`apps/mobile/app/(fee)/joining-fee.tsx:70`]
- [x] [Review][Patch] (low) CR2-P6 — a Confirm whose reply was lost refreshes nothing: Home re-reads on focus, but the status screen can say "Expired — you can renew" for up to 1 h after a stored payment. Invalidate the validity read in both `catch` paths. [`apps/mobile/app/(renewal)/payment.tsx:84`, `apps/mobile/components/fee/FeePaymentBody.tsx:242`]
- [x] [Review][Patch] (low) CR2-P7 — three stated behaviours have no leg: own reference, new `tr`, from `pending-fee` ⇒ joins with the STORED reference (the case that closes 3.17 W12); a staged version that matches nobody reads optional and DOES lift (AC10); a stream race that MOVES the member out of grace ⇒ ⛔ second append (`handlers.ts:148` is never reached). [`apps/api/tests/integration/vyawastha-shulk/confirm-restores.spec.ts:156`]
- [x] [Review][Patch] (low) CR2-P8 — prose this story made false: `validity-service/src/types.ts:86` ("null when `paidThrough` is null"); `contracts/src/members/validity.ts:63` (no note); `membership-year.ts:18` ("appends nothing from `lock-in` onward"); the registry comment, the `capability-bar.test.ts` leg and the Task 8 note call the description `-641`'s words, ⛔ naming `-647`; the presenter header's never-paid arm. [`packages/domain/src/member/membership-year.ts:18`]
- [x] [Review][Defer] CR2-W1 — `renewConfirm` refuses the member's OWN reference after a lost reply, now with "Check the UTR … and enter it again" though they are renewed [`apps/api/src/modules/vyawastha-shulk/handlers.ts:761`] — deferred, the refusal is pre-existing
- [x] [Review][Defer] CR2-W2 — a stream race in `renewConfirm` rolls the receipt back and answers 500; the joining Confirm now retries [`apps/api/src/modules/vyawastha-shulk/handlers.ts:764`] — deferred, pre-existing
- [x] [Review][Defer] CR2-W3 — Home and the status screen can disagree for up to 1 h after a nightly run moves the member (the validity read is not re-read on focus) [`apps/mobile/components/member-status/useMemberValidityQuery.ts:24`] — deferred, pre-existing cache rule
- [x] [Review][Defer] CR2-W4 — a never-paid member in grace AND in a restoration lock-in reads "Pending onboarding" [`packages/ui/src/member-status/presenter.ts:137`] — deferred, unreachable while the restoration-discipline flag is off

**Patched 2026-12-25, round 2** (`954cccd74`; BigDev: "1 B, 2 A, apply all, include D3"; `3.17a-D3` closed with them: the `paid` audit fires right after tx-1's commit). A fresh reviewer read the patch diff and found one fault of the patch's own: P5 first dropped the held line for every fee-required member, so one whose 90 days had not started lost a true line on each return from the UPI app. Narrowed to a line worked out while the fee was optional, with legs both ways. Every mobile fix was removed in turn and its leg went red. The live legs ran on a fresh `postgres:16.16-alpine` (BigDev: "yes do it"; migrations on that container only, since removed): API fee + lifecycle 102, domain renewal + flags 168, jobs renewal 39, validity service 299; five server mutations red. Without a database: mobile 3 946, API unit 1 663 (2 skipped), contracts 2 079, ui 331; typecheck and lint of the touched packages green. ⛔ Run: the full `ci:local`.

**Emulator pass, round 2, 2026-12-25** (`Pixel_9`, English — ⛔ seen in Task 9.3; dev client of 2026-12-08, this worktree's bundle, checked by a marker; real API and nightly run, a throwaway database since removed; one member; faults injected by a proxy). SEEN: the payment screen opened while the fee was optional, the fee then made required with the renewal read failing ⇒ ⛔ "You can pay it at any time"; required all along, the 90 days not started, the same failure ⇒ the line KEPT; after the nightly run ⇒ "now required" (P5). Both status reads hung on a return to the app ⇒ asked again after 16 s, Home from 90 to 40 days (P2). Paid with the fee-status read failing ⇒ ⛔ fee card on Home (P1). The status screen, fee optional, that read failing ⇒ ⛔ "Days remaining until lapse.", seen just before with the fee required (D2). The renewal screen: "already been used" shown for an unedited reference, ⛔ for one edited meanwhile (P4); a stored payment whose reply was lost ⇒ no card on Home, the status screen re-read (9/26/2027 ⇒ 12/15/2027) (P6). The switch was written as a version row and the member's days were shifted in the database. ⛔ Seen: P6 on the joining screen; Hindi; TalkBack (non-blocking, `-568`).

Dismissed (6): an old grace end after a held lift (`-643`'s accepted cost, `3.17a-D2`); the lost `paid` audit (already `3.17a-D3`); the re-confirm's narrower repair rule (the nightly run repairs it, `-647`); Home reading the last good renewal status (AC8's table); the card's live region (the renewal card's pattern, AC8; `-568`); the intro for a grace with no known end (unreachable).

## Decisions for BigDev (DL — the author's)

✅ **ANSWERED 2026-12-25 — every one (A), Decision `2026-12-25-641`.** DL2's late-grace half: PQ1 (b) ruled A (`-642`).

| # | Question | Recommended | Other |
|---|---|---|---|
| DL1 | Where does "when does this grace end" live? | **(A)** On the `grace_entered` event. Replayable; the validity service can show it without reading the switch, which it may not do. | (B) Work it out from the switch's history on every read — barred in the validity root. (C) A column on `members` — a migration and a second truth. |
| DL2 | The on-time band | **(A)** A member graced within a day of `P + 1 d` keeps today's dates; anyone later gets 90 days from that night (the PQ1 (b) half is the Panel's). No 1-day grace after a job outage; closes `3.14-N2`. | (B) Today's `P + 91 d` unless it has already passed: a member first graced on day 90 gets one day. |
| DL3 | **WITHDRAWN (v1.1)** — the "required since" reader is not built (BigDev: "drop AC3"). | — | — |
| DL4 | Fix `3.19-D2` here? | **(A)** Yes, both arms, on the server. It is the route Home's button uses, and Row 67 (e) blocks the first flip anyway. | (B) Only point the new card at the renewal route; an older app still strands a payer. ⚠ Leaving the lapsed arm is the PANEL's, ⛔ BigDev's (Row 67 (e)). |
| DL5 | An `active` payer past `P + 91 d` | **(A)** Report 91 ("due"). Matches the full 90 days they will get. | (B) A new wire field — breaks installed `.strict()` clients. |
| DL6 | The new card's button | **(A)** The joining-fee screen: it is about a first payment and refreshes five reads. Its intro is NOT true in grace — AC8 changes it. | (B) The renewal screen: "renewal" words for a first payment. |
| DL7 | Reminders missed when the job skips a day (3.17 W9, `3.19-CR3-W2`) | **(A)** Re-defer to the story that builds delivery. Nothing is delivered today: the queue ends in a no-op. | (B) Add catch-up here, unobservable until delivery exists. |
| DL8 | "A free member is **told**" (`-515` Q3 A), but reminder pushes are not delivered yet | **(A)** Build the in-app card; add a Row 59 leg: ⛔ first flip until reminders are really delivered, including one at the START of the grace (the first today is day 30). | (B) Treat the in-app card as enough — a member who does not open the app lapses untold. ⚠ This narrows a ratified *"told"* ⇒ the PANEL's; T1 is true only under (A). |
| DL9 | Two small open items on this path (`3.19a-CR2-W1`, `-W3`) | **(A)** Fix with Task 6. | (B) Leave open. |
| DL10 | A payment whose restoring event was lost | **(A)** The nightly run restores the member (AC6a), as well as a re-confirm. | (B) Re-confirm only; the member stays lapsed until they or staff notice ⇒ a deferred item and a Row 59 leg. |

## Questions for the Panel (PQ) and told lines

✅ **ANSWERED — see "RULED" near the top, `2026-12-25-642`, `-643` and `-644`.** Kept below as drafted.

- **PQ1 — From which day do the 90 days count?** Two groups, one answer each. Tell the Panel that its ruled words, *"the same 3-month grace a renewing member gets"*, can be read either way: a renewing member's grace follows their due date (B); the session's note beside the ruling said *"you will be told and have three months to pay"* (A). In the app
  "three months" is 90 days, for everyone.
  - **(a) A member who joined free.** **A (our reading):** 90 days from the night the app starts them — the first nightly run after the fee becomes required, or after they become active. *Cost:* someone who joined free last month must pay within 90 days. **B:** they keep the rest of their current membership year first, then 90 days. *Cost:* some must pay up to a year
    later than a neighbour; "required" is not required for them until then.
  - **(b) A member who paid once, and whose grace starts late** — their year ended while the fee was optional, or the nightly run was down, or the joining wait outlasted their year (one answer: the app cannot tell these apart). You confirmed that grace counts from the yearly date (`-588` Q1). Kept as it is, someone whose date passed over 90 days ago is warned one night and lapsed the next.
    **A (our reading):** 90 days from the night the app starts them. *Cost:* narrows that rule for them; after an outage some get a few extra days. **B:** keep the rule. *Cost:* some lapse with one day's warning, or lose the days the app did not tell them.
- **PQ2 — The fee is made optional again: what happens to members in grace, or already lapsed?** **A (our reading):** both become ordinary active members again the next night. *Cost:* someone who did not pay is treated like someone who did. **B:** members in grace return; lapsed members must still pay. *Cost:* a former member's family is not helped, while a stranger who joins free the same day is
  covered. **C:** nothing changes for either. *Cost:* as B, for both; it sits against your *"nobody loses their membership for not renewing"*; and when the fee is required again they lapse at once.
  - **And for a member reported dead, or removed?** **A (our reading):** they stay as they are; every other member returns, a suspended one included. *Cost:* a member wrongly reported dead waits for the finding, and if the fee is required again first, their old 90 days still count and they can lapse at once. **B:** they return too. *Cost:* someone who died while lapsed then shows as "active" on the staff claim screen,
    which shows today's status; a removed member's lapse, which you let run in December (`-618` Q1 A), is undone.
  - *(Build note, ⛔ Panel text: C ⇒ re-plan AC2, see AC3.)*
- **PQ3 — A free member's first payment close to their yearly date.** Example: joined 1 March; fee required 1 February; they pay 10 February. Your December answer (`-588` Q3) covered paying AFTER a lapse; this member never lapsed. **A (our reading, as built):** it buys the rest of the year they are in, so the next fee is due 1 March, with 90 days to pay it. *Cost:* ₹110 buys 19 days, and a
  neighbour who waits three weeks, still inside their 90 days, gets a whole year for the same ₹110. **B:** the first payment after the fee becomes required also covers the next year. *Cost:* a special case; someone who pays just after their date gets nearly two years for one fee. (B changes the fold: a new `FOLD_RULE` and `BACK_PROVE_RULE_VERSION` — re-plan Task 2.)
- **PQ4 — The words** (Hindi to BigDev first). The new card REPLACES, for a never-paid member in grace or lapsed, the card you ruled stays *"unchanged"* (`-586` item 2) — say so:

| Key | English (final) | Hindi (final) |
|---|---|---|
| `fee_due.card_title` | Membership fee | सदस्यता शुल्क |
| `fee_due.grace_body` | The membership fee is now required. Kindly pay it within {count} days to keep your membership active. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे {count} दिन के भीतर दें। |
| `fee_due.last_day_body` (count ≤ 1) | The membership fee is now required. Kindly pay it today to keep your membership active. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे आज ही दें। |
| `fee_due.lapsed_body` | Your membership has lapsed because the membership fee was not paid. Kindly pay it to restore your membership. | सदस्यता शुल्क न देने के कारण आपकी सदस्यता समाप्त हो गई है। अपनी सदस्यता फिर से चालू करने के लिए कृपया शुल्क दें। |
| `fee_due.card_cta` / `_hint` | Pay the fee / Opens the payment screen for the membership fee. | the approved `fee_later` words |
| `fee_due.intro_grace` (payment screen) | The membership fee is now required. Kindly pay it below to keep your membership active. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता सक्रिय रखने के लिए कृपया इसे नीचे दें। |
| `fee_due.intro_lapsed` (payment screen) | Kindly pay the membership fee below to restore your membership. | अपनी सदस्यता फिर से चालू करने के लिए कृपया नीचे सदस्यता शुल्क दें। |
| `payment.error_utr_used` (the 409; ⛔ copy exists today) | This payment reference has already been used. Check the UTR in your UPI app and enter it again. | यह भुगतान संदर्भ पहले इस्तेमाल हो चुका है। अपने UPI ऐप में UTR देखें और फिर से लिखें। |

  "Pariwar" is left out on purpose: in Hindi it reads as "family". ⛔ "cover" (`-583`). Ask also whether these stay: *"You are in the renewal grace window."* and *"Expired — you can renew"* for someone who never paid; and *"You can pay it at any time."* for a free member in a fee-required Pariwar whose 90 days have not started.
- **PQ5 — A member who joined free, did not pay in the 90 days, lapsed, and then dies: is the family helped?** Two of your rulings point different ways (our reading). Neither names a lapse, but the second answered how the claim is judged *"meanwhile, or later"*, and you accepted that *"refused if the fee was never paid"* does ⛔ apply to them *"even while the fee is required again"*. So A narrows it: the fee ruling's cost, *"a lapsed member's family is ⛔ helped"* (`-515` Q3 A), and *"A member you let join free stays covered exactly as when they joined"* (`-525` P2 A). **A (our reading):** not helped — the second
  ruling is about how joining is judged, the lapse is a separate, later fact. *Cost:* a family is refused over ₹110. **B:** still judged by the day of Submit only. *Cost:* the lapse then has no effect on a free member's family, while a payer who lapses loses the help. Nothing in the app refuses a claim for a lapse today, for ANY member ⇒ BOTH answers need a build (`3.17a-D1`) before the first flip: A for every lapsed member, B for lapsed payers only. B also needs new `fee_due.lapsed_body` words.
- **PQ6 — May a lapsed member's family ever be helped, by exception?** (Added 2026-12-25, BigDev; free members and payers alike under PQ5 A, payers only under PQ5 B.) **A:** never. **B (our reading):** only by the Panel, on the family's appeal, within five limits — the rule stands and the app promises nothing; written reasons; a proven reason beyond the member's control; death within 90 days of the lapse; ⛔ late payment by the family counts. **C:** the Panel, no limits. ⛔ Built in this story:
  B or C belongs with `3.17a-D1`, because a membership check that refuses a lapse would also block a claim whose appeal was allowed. ⛔ PQ-gates nothing here.
- **Told (⛔ asked):** T1 reminder pushes are not delivered yet, and the fee will not be made required anywhere until they are (DL8 A). T2 a member **reported dead** gets no reminder and no fee card, this new one included (your 13 and 23 December answers); a **removed** member gets no reminder but still sees the card while they can sign in (your 19 December answer); for both, the 90 days still run. T3 paying from either payment
  screen restores a lapsed member; if the app fails to do it at once, the nightly run does.

## Dev Notes

### Files to change — today / change / keep

- **`packages/domain/src/member/renewal-scheduler.ts`** (525 lines) — read all of it. KEEP: the READ ONLY scan with `SET LOCAL` timeouts and `jit = off`; intake key first; unbounded state and year; one transition per tick; per-candidate commit; budget, abort and ring; the reader's shape, memo and SAVEPOINT contract; "a reader's failure ⇒ marker kept, rest skipped".
- **`packages/domain/src/member/renewal-read.ts`** — `getVyawasthaShulkStatus` feeds the API route AND the validity payload; one change moves both.
- **`packages/domain/src/member/events.ts`, `state.ts`** — `grace_entered` / `grace_expired` carry only `auditShape` today; the reducer stays pure and ignores `grace_ends_at`.
- **`packages/domain/src/feature-flags/registry.ts`** — the description and its comment ONLY. ⛔ `flagVersionInForce`, ⛔ `evaluate.ts`, ⛔ a new history read.
- **`apps/jobs/src/member-renewal-lifecycle.ts`** — alarms, info line, job output (the reader stays as it is). Its pool is its own (⛔ the shared max-2 pool).
- **`apps/api/src/modules/vyawastha-shulk/handlers.ts`** — `confirm` tx-1 already holds the intake key and an unbounded state. A same-`tr` duplicate ABORTS tx-1 today (23505), hence the insert's own savepoint. `renewConfirm` is the model for the event's PAYLOAD only, ⛔ its savepoint order (Task 4.3).
- **`apps/mobile/components/renewal/RenewalStatusWidget.tsx`, `components/fee/JoiningFeeHomeCard.tsx`, `packages/ui/src/member-status/presenter.ts`** — AC8, AC9. A never-paid member: `inRenewalGrace` ⇒ in grace (the count can be null, AC7 row 2 ⇒ `fee_later` stays); `!inRenewalGrace ∧ daysUntilLapse === 0` ⇒ lapsed.

### Traps

1. **⛔ Flag read under `claim/`, `pool/`, `contribution/` or `validity-service/src`** (`governance_boundary.yaml`). That is why the end date is on the event.
2. **Existing legs that change DELIBERATELY** (edit each by name, ⛔ weaken): `renewal-membership-year.spec.ts` AC6 leg (never paid ⇒ graced; paid-in-grace ⇒ restored; `scanned`, `candidates`, `opened`); `renewal-fee-switch.spec.ts` R18 leg (lapsed IS scanned and asked) and the "grace and the reminder" leg (`P − 30 d`, `active` ⇒ a late grace, ⛔ reminder that night);
   `renewal-removed.spec.ts` AC4 a/b/d/e/f and `renewal-death-report.spec.ts` AC3 a/c (the same shape — seed `active-in-grace` at `P − 30 d`, and move their `grace_entered` assertions to an on-time leg); `member-renewal-cron-wrapper-live.test.ts` (the same shape);
   `renewal-tick-controls.spec.ts` paid-in-grace leg (now restored); `member-renewal-lifecycle-wrapper.test.ts` (`paidInGrace` → `restoredPaid`); `member-renewal-lifecycle.test.ts` (graced at `P + 2 d`, lapsed at `P + 91 d`); `renewal-read.test.ts` UTC leg (`active` at exactly `P + 91 d` ⇒ 0, now 91 — keep its boundary purpose with `active-in-grace`); `life-events-markers.test.ts` and `personal-event-assertion.test.ts` (28 → 29);
   `capability-bar.test.ts` (AC11). Then run both suites: this list came from reading, ⛔ from a run.
3. **Five ticks pass no `pariwarIds`:** `renewal-fee-switch.spec.ts` (three), `member-renewal-fee-optional.test.ts` (the `tick` helper), `member-renewal-cron-wrapper-live.test.ts` (one). Scope them (Task 1.0); assert on your own members (`3.19-CR3-W3`). ⛔ The reader's "asked" set now includes lapsed members' Pariwars.
4. **`seedMembershipYearMember`** appends `grace_entered` without `grace_ends_at` — that is AC2's old-event case. For a never-paid seed it is the `graceWithoutEnd` case.
5. **Daily jitter:** a tick a few ms earlier than `now + 90 d` lapses the member a day later. Correct direction; ⛔ "fix" by rounding down. The same jitter, or one skipped night, can push an on-time member just past `P + 2 d`: they get `now + 90 d`, a day or two more. Also fine.
6. **The fee switch read fails as `feeOptional: true`** on `/status`, so `fee_due` is absent and `fee_later` shows (`3.14-R2c-W1`) — recorded, ⛔ a new departure to hide.
7. **Microcopy gate** scans `common.json` keys and values ("receipt", "report", "invoice"); **markdown `**/` closes JSDoc**; **vitest `-t` is a regex** (a parenthesis ⇒ all skipped, rc 0).
8. **Emulator:** `Pixel_9`; move `occurred_at` / `identity_verified_at` / `paid_at` / `payload.grace_ends_at` together, with the extended `shiftMemberHistory`.
9. **`twt_service` has ⛔ grant on `feature_flag_versions`** (roster Row 26, existing): the per-Pariwar read after the scan is one more statement on that list.

### Testing

- Unit: AC1's table row by row, with both edges of the on-time band; AC2 (old event; paid while in grace; neither value); the classifier's full table; AC7's table; the AC8 table; both locales through the real `t()`.
- **RENDERED** legs (en + hi) for `fee_due` in grace, on the last day and lapsed, with `RenewalStatusWidget` AND `JoiningFeeHomeCard` mounted together — a pure-function leg passes while the component's own guard hides the card. Every negative leg first waits for the gate, the fee status and the renewal status to settle.
- Live DB: a payer at `P + 200 d` when the fee is made required ⇒ graced, still in grace 89 days later, lapsed at 90; a free first-year member the same, found by the REAL scan on every tick; required → optional → required; each of AC10's five cases; a member who becomes `active` after the flip; a payment committed between pre-classification and the transaction ⇒ ⛔ grace; two concurrent ticks ⇒ one event;
  one unreadable Pariwar beside a readable one; paid-but-lapsed ⇒ restored, switch unreadable included; a paid member stuck in grace is ⛔ lapsed at the new `P`.
- API: joining Confirm from grace and lapse (fresh; same-`tr` replay after a lost append ⇒ restored; same-`tr` when already `active` ⇒ ⛔ event; same UTR with a new `tr`: own from grace ⇒ restored AND committed, own from `active` past `P` ⇒ 409, another member's ⇒ 409; forced stream race ⇒ receipt kept); a Submit-joiner who later pays from grace is still judged `submitted` by the membership check.
- Mutate and see RED: always `P + 91 d`; drop the never-paid scan arm; drop the in-grace scan arm; classify before the lift; drop the Confirm's append; drop the "later of" in AC2; restore the component's null guard. Say "proven RED" only for those actually run.

### Deferred items this story touches

| Item | Disposition |
|---|---|
| "Grace when the fee is made required" (i), (ii) | Closed at landing |
| 3.17 W2 (first half), W24 | Closed at landing (PQ2 A) |
| `3.19-D2` / Row 67 (e) | Closed at landing (DL4 A) |
| `3.14-N2` | Closed at landing (PQ1 (b) A) |
| `3.19-CR2-W3` | AC12's measurement; close or re-trigger on the figure |
| 3.17 W9 / 3.8 W1 / `3.19-CR3-W2` | Re-deferred (DL7 A) |
| 3.17 W12 (server half), W26; `3.19a-D2` (duplicate-UTR half) | Closed at landing (AC6). `3.19a-D2`'s "signup" payment note stays open |
| `3.14a-D2` (the verifier console shows today's status: a member who died IN GRACE reads "Not valid" after the lapse) | ⛔ Here; its trigger is the first flip — Row 59 pointer. It undercuts "your family can still be helped during those days" |
| `3.19b-D2` (cards hide while the gate read fails) | ⛔ Here; `fee_due` inherits it — Row 59 pointer |
| `3.14-R2c-W1` (a failed switch read answers "optional") | ⛔ Here (Trap 6) — Row 59 pointer |
| `3.19b-D1` (other fee words on a reported member's phone) | ⛔ Here, but AC9 WIDENS it to never-paid members — a dated line saying so; stays under Row 46 |
| **NEW `3.17a-D1`** — ⛔ claim-side check of a lapse at death, for EVERY lapsed member (`-644` F1 A), with the Panel's exception, its five limits (`-642` item 7) and one trustee deciding (`-644` F3 A). Families' words go to the Panel first | Owner BigDev; needs its own ROW; before the first flip (Row 59 leg) |
| **NEW `3.17a-D2`** — an old grace end survives an optional period in which every lift failed | Owner BigDev; trigger: a Pariwar goes required → optional → required, or PQ2 is ruled C |
| 3.17 fix-diff review W17 (the R8 remainder: a staged state not explained in the description) | Closed by AC11 |
| `3.19a-CR2-W1`, `-W3` | Closed (DL9 A) |
| `3.19a-D3` (renewal screen's "complete signup" hint), `3.19a-D4` (paid member in `lock-in` past `P`), 3.17 W4, W11 | ⛔ Here. Each still triggers on the first fee-required flip — name them in Row 59's dated line so the flip cannot walk past them |

### Previous-story and git intelligence

- **3.19** put the whole year in one module and warned that the never-paid arm would be widened here; **3.14a / 3.14b** added guards at step (3) only — do not move them. **3.19a / 3.19b** froze key sets and made cards fail closed; keep both habits.
- A recurring defect here is a line that is true in one switch position and false in the other (3.14's R2c-D1; "lapsed" while optional; finding 4 above). Write each leg for: optional, required, just flipped, flipped back.
- Peers now: `13-7` (Decisions to `-640`, roster Row 79) edits `openapi/v1.yaml` and `emit-openapi.ts`; `6-22f` edits `packages/events/src/registry.ts`. Textual overlap only — expect it at rebase, and compare OpenAPI with anchors resolved.

### Libraries

No new dependency and no version change: Drizzle, pg, pg-boss, Zod, TanStack Query and Tamagui as already used in these files. No web research was needed or done.

### Project structure

Domain (`member/`, `payment/receipt-read.ts`, the flag description), jobs glue, one API handler, contract prose + OpenAPI, `packages/events` registry, `packages/ui`, mobile, i18n. ⛔ Migration, ⛔ new flag, ⛔ new route, ⛔ change to flag resolution.

### References

- `.decision-log.md`: `-515` Q1 B, Q3 A · `-524` item 6 · `-525` P2, P4 · `-526` · `-527` Q2 A · `-582` item 12 · `-583` · `-584` Q2 (c2) / (d1), Q3 A, T3 · `-585` · `-586` item 2, "Not decided here" · `-587` items 3, 10 · `-588` · `-589` / `-590` · `-618` · `-619` · `-620`
- `deferred-work.md`: "Grace when the fee is made required"; Story 3.17 review W2, W9, W24; `3.14-N2`; `3.19-D2`, `3.19-CR2-W3`, `3.19-CR3-W2`; `3.19a-CR2-W1` / `-W3`, `3.19a-D3` / `-D4`
- `docs/launch-gate-inventory/inventory-roster.md` Rows 59, 66, 67 · PRD FR-1A · `architecture.md` §1.14
- Stories 3.8, 3.14, 3.17, 3.19, 3.19a, 3.19b

## Dev Agent Record

### Implementation Plan

- `member/renewal-grace.ts` (new, beside `membership-year.ts`) is the one place a grace end is decided (AC1), combined (AC2) and read; the tick and the status read both call it.
- The tick reads the switch once per Pariwar before the candidates, on a scope transaction of its own, and keeps the answer for the whole tick; `classifyRenewalCandidate(state, year, now, fee)` is the same function before the transaction and under the key. Called with `'unreadable'` it gives exactly the answers that do not need the switch.
- `components/fee/useFeeHomeCards.ts` (new) is the one decision for both Home components; the pure deciders moved there from `RenewalStatusWidget`.
- Two result lists beyond the story's `graceWithoutEnd` and `restoredPaid`: `liftHeld` (reported dead or removed, ⛔ alarmed) and `switchReadFailed` (AC4's failure outside the reader, alarmed by the job); and a count, `lifted`.

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), Claude Code.

### Debug Log References

- **AC12, measured 2026-12-25** (throwaway `postgres:16.16-alpine`, a local 8 GB Mac; 20 000 members in 12 Pariwars: 12 000 active and never paid, 1 500 in grace, 1 500 lapsed, 5 000 payers not due):
  the widened scan returned 15 000 rows in **88 ms** (`EXPLAIN (ANALYZE, BUFFERS)`: 135 388 shared hits, no disk reads; both `NOT EXISTS` / `EXISTS` arms run as hashed subplans over one sequential scan of `events_log` and one of the receipts), 125 ms seen by the client.
  One real tick graced **12 000** free members (13 500 candidates): 145.5 s, **10.8 ms per candidate**, 0 failed, 0 unprocessed ⇒ at that rate the 40-minute budget holds about 222 000 candidates, so a first flip of 12 000 takes ONE tick and no payer missed a reminder. ⚠ The database was local: each candidate makes about twenty round trips, so production is slower by its network time — ⛔ measured.
- **AC12, scan re-measured after `-647`, 2026-12-25** (same image and machine, a fresh database: 20 000 members in 12 Pariwars — 12 000 active never paid, 1 500 in grace, 1 500 lapsed, the 3 000 of those two groups each with one older receipt, 5 000 payers not due): 15 000 rows, **105 ms** server (`EXPLAIN ANALYZE`, 166 109 shared hits), 122–158 ms at the client. The new subquery runs for the 3 000 in grace or lapsed only. ⛔ Re-measured: a whole tick.
- **Mutations, each run and RED** (14): always `P + 91 d` for a payer; drop the never-paid scan arm; drop the in-grace scan arm; classify before the lift; drop "the later of"; lift a reported-dead or removed member; reminders on `P`, not `B`; drop the Confirm's append; roll tx-1 back on an idempotent path; accept the member's own old UTR; no second try after a race; release the savepoint before the renewal append; restore the component's null guard; a lapsed never-paid member reads null.
- The one full `ci:local` run was stopped by Claude Code for low memory after lint, typecheck and build passed and most unit suites had; the remaining jobs were run one by one (Completion Notes).

### Completion Notes List

- 2026-12-25 — Ultimate context engine analysis completed - comprehensive developer guide created. ⛔ Code, ⛔ decision entry, ⛔ Panel note yet.
- **Task 1, 2, 7** — the scan returns every member in grace or lapsed and every active member with no receipt; one switch read per Pariwar; the order of AC4a; `grace_ends_at` on the event; the lift. Changed deliberately beyond Trap 2's list, found by running the suites: `renewal-tick-controls.spec.ts` "never-paid" leg (now asks with the fee optional), `member-renewal-fee-optional.test.ts` (the reminder controls are members graced on time).
- **Task 4** — `confirm-restores.spec.ts` (new). A same-`tr` belonging to another member is still 409 `receipt_not_found`.
- **Task 5, 6** — the joining-fee intro follows Home's own rule: while the fee is optional a member still in grace reads the `fee_later` line, ⛔ "now required" (it would be untrue until the next nightly run). The renewal payment screen maps the used-reference 409 too.
- **Task 8** — the switch's description is `-641` item 10 as changed by `-647` item 2, word for word (509 characters); both golden hashes re-pinned with their reasons.
- **AC13** — `fee-made-required-reachability.spec.ts` (new): real Submit, real lock-in tick, the Super Admin's flips through the real route (`canary` → `rollout` → `full`; back by `rolled_back`), the production reader.
- **Task 9.2, run 2026-12-25 on a fresh `postgres:16.16-alpine`:** lint and typecheck 42/42 tasks, build 21/21; mobile 3 934, admin 3 070; domain 10 434 (2 failed in the full run, both files 42/42 when run without the others: `import-workplaces.spec.ts` hit its 30 s CLI limit under load, `joining-next-step.spec.ts` counts rows of the whole shared database while other files commit — a known flake; ⛔ neither file is touched here); jobs 2 667; API 4 621 in three shards; events, queue, engine, validity, channels, public all green; every root gate of `ci-local.sh` green (`friction-budget` after its disposition was written). One more load failure in the stopped run, `field-worker-people-render.test.ts`, passed 36/36 three times alone. ⛔ Run: `a11y-axe` (public pages; `apps/public` is ⛔ touched) — CI runs it.
- **Task 9.3, emulator pass 2026-12-25** (`Pixel_9`, Hindi, installed dev client of 2026-12-08, no native change since; real API and a throwaway database). SEEN: a free member with the fee optional ⇒ the old card; the switch turned on and the nightly run done while Home stayed open ⇒ on return to the foreground *"… 90 दिन के भीतर दें।"*; the last day *"… आज ही दें।"*; lapsed, its card, and the status screen *"समाप्त — आप नवीनीकरण कर सकते हैं"*; the payment screen's intro in grace and in lapse; somebody else's reference ⇒ its own red line; paying from lapse and from grace ⇒ `active`, the card gone from Home; a payer about 215 days past their date with the fee required and no nightly run yet ⇒ "due", ⛔ "lapsed", then 90 days after the run; a death report ⇒ no card, with the same member's card seen just before; the fee optional again ⇒ that reported member stays in grace. The switch was written as a version row, ⛔ through the admin page (AC13 covers the route). ⛔ Seen: TalkBack (non-blocking, `-568`); English.
- **3.17 W26** ("the missing invalidation is to be checked"): a failed Confirm still invalidates nothing, but Home now re-reads both statuses when it regains focus, so the stale card lasts one round trip, ⛔ up to an hour.
- **Code review, 2026-12-25** (`bmad-code-review 3.17a`): see Review Findings. BigDev: "1 A , 2 B" (`-647`), then apply every patch. The row stays `review` until it lands.
- **Code review round 2, 2026-12-25:** see Review Findings, "Round 2". The row stays `review` until it lands.
- Task 10 (landing records) stays open until this lands. _2026-12-26: landed; Task 10 done (v2.0)._

### File List

**New:** `_bmad-output/implementation-artifacts/3-17a-grace-when-fee-made-required.md` · `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-3-17a-follow-up.md` · `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-3-17a-politer-fee-words.md` · `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-3-17a-when-the-fee-is-made-required.md` · `apps/api/tests/integration/member-lifecycle/fee-made-required-reachability.spec.ts` · `apps/api/tests/integration/vyawastha-shulk/confirm-restores.spec.ts` · `apps/mobile/components/fee/useFeeHomeCards.ts` · `apps/mobile/tests/unit/fee-due-card.test.ts` · `packages/domain/src/member/renewal-grace.ts` · `packages/domain/tests/integration/member/renewal-required-grace.spec.ts` · `packages/domain/tests/member/renewal-grace.test.ts`

**Modified:** `.decision-log.md` · `_bmad-output/implementation-artifacts/deferred-work.md` · `_bmad-output/implementation-artifacts/sprint-status.yaml` · `_bmad-output/planning-artifacts/architecture.md` · `_bmad-output/planning-artifacts/epics.md` · `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` · `apps/api/src/modules/vyawastha-shulk/handlers.ts` · `apps/api/tests/integration/vyawastha-shulk/fee-optional.spec.ts` · `apps/jobs/src/member-renewal-lifecycle.ts` · `apps/jobs/tests/member-renewal-cron-wrapper-live.test.ts` · `apps/jobs/tests/member-renewal-fee-optional.test.ts` · `apps/jobs/tests/member-renewal-fee-reader.test.ts` · `apps/jobs/tests/member-renewal-lifecycle-wrapper.test.ts` · `apps/jobs/tests/member-renewal-lifecycle.test.ts` · `apps/mobile/app/(fee)/joining-fee.tsx` · `apps/mobile/app/(renewal)/payment.tsx` · `apps/mobile/components/fee/FeePaymentBody.tsx` · `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` · `apps/mobile/components/member-status/fee-optional-for-status.ts` · `apps/mobile/components/renewal/RenewalStatusWidget.tsx` · `apps/mobile/components/renewal/useRenewalStatusQuery.ts` · `apps/mobile/tests/unit/joining-fee-home-card.test.ts` · `apps/mobile/tests/unit/renewal-status-widget.test.ts` · `docs/launch-gate-inventory/inventory-roster.md` · `friction-budget.md` · `governance_boundary.yaml` · `openapi/v1.yaml` · `packages/api-client/src/index.ts` · `packages/contracts/scripts/emit-openapi.ts` · `packages/contracts/src/notifications/renewal-reminder.ts` · `packages/contracts/src/payments/vyawastha-shulk.ts` · `packages/domain/src/claim/death-report-lock.ts` · `packages/domain/src/feature-flags/registry.ts` · `packages/domain/src/member/events.ts` · `packages/domain/src/member/index.ts` · `packages/domain/src/member/renewal-read.ts` · `packages/domain/src/member/renewal-scheduler.ts` · `packages/domain/src/member/state.ts` · `packages/domain/src/payment/receipt-read.ts` · `packages/domain/src/test-utils/membership-year-seed.ts` · `packages/domain/tests/feature-flags/capability-bar.test.ts` · `packages/domain/tests/integration/member/renewal-death-report.spec.ts` · `packages/domain/tests/integration/member/renewal-fee-switch.spec.ts` · `packages/domain/tests/integration/member/renewal-membership-year.spec.ts` · `packages/domain/tests/integration/member/renewal-removed.spec.ts` · `packages/domain/tests/integration/member/renewal-tick-controls.spec.ts` · `packages/domain/tests/member/life-events-markers.test.ts` · `packages/domain/tests/member/personal-event-assertion.test.ts` · `packages/domain/tests/member/renewal-read.test.ts` · `packages/domain/tests/member/state.test.ts` · `packages/events/src/registry.ts` · `packages/i18n/locales/en/common.json` · `packages/i18n/locales/hi/common.json` · `packages/ui/src/member-status/presenter.ts` · `packages/ui/tests/member-status/presenter.test.ts` · `packages/validity-service/tests/integration/validity-service.spec.ts` · `_bmad-output/implementation-artifacts/3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional.md` · `apps/api/tests/integration/vyawastha-shulk/vyawastha-shulk.spec.ts` · `apps/mobile/components/fee/useVyawasthaShulkStatusQuery.ts` · `apps/mobile/tests/unit/fee-optional-for-status.test.ts` · `packages/contracts/src/members/validity.ts` · `packages/domain/src/member/membership-year.ts` · `packages/validity-service/src/types.ts`

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-25 | v1.0 | `bmad-create-story 3.17a` — created. Found while tracing: free members in their first year are not scanned; an `active` payer past `P + 91 d` reads "lapsed" right after a flip; Home's pay button does not restore a graced or lapsed member (`3.19-D2`). Task 0 OPEN: DL1–DL9, PQ1–PQ4. |
| 2026-12-25 | v1.1 | `bmad-create-story validate 3.17a` — three fresh-context verifiers; BigDev: "apply all, drop AC3". Critical: the scan lost first-year members in grace; the lift was unreachable; a lost append stranded a payer (AC6a, DL10 new) and could lapse them with no new grace (AC2's "later of"); an old end after off → on; the card could never render; T2 untrue; the payers' start is the Panel's (PQ1 (b)); PQ5 new. A fix-diff review of v1.1 (3 HIGH, 6 MEDIUM, all the validate pass's own) applied: PQ1's (b) and (c) merged; the PQ2 guards; the re-confirm's rollback and the own-UTR false success; the unreadable-switch and budget rules; more red legs named. AC3, DL3 and the "required since" reader withdrawn; Task 3 folded into Task 1. ⛔ Tests run, ⛔ code. |
| 2026-12-25 | v1.2 | Task 0.1–0.2 done: DL1, DL2, DL4–DL10 all (A), the Policy-meaning sentence, the switch's description and the Hindi confirmed (`-641`). The Panel note written, ⛔ sent (0.3). ⛔ Code; Task 0.5's records still open. |
| 2026-12-25 | v1.3 | PQ6 added at BigDev's request (an exception for a lapsed member's family, decided by the Panel); PQ5 corrected (both answers need a claim check). Note updated, ⛔ sent. ⛔ Code. |
| 2026-12-25 | v1.4 | Task 0.3 done: the Panel note SENT by BigDev (six questions). Waiting on the ruling (0.4). ⛔ Code. |
| 2026-12-25 | v1.5 | The Panel RULED (`-642`): all as our readings except PQ5 B. PQ gates lifted; two parts still wait (a reported-dead or removed member at a flip back; the lapsed card's last sentence). ⛔ Re-plan. ⛔ Code. |
| 2026-12-25 | v1.6 | PQ2's second table RULED A (`-643`): reported-dead and removed members are not lifted. One part still waits: the lapsed card's last sentence. ⛔ Code. |
| 2026-12-25 | v1.7 | Follow-up Panel note WRITTEN, ⛔ sent (F1 whose family loses the help after a lapse; F2 the lapsed card's new last sentence, Hindi read by BigDev). ⛔ Code. |
| 2026-12-25 | v1.8 | Follow-up note's F1 rewritten on BigDev's principle (*"we should treat equally both never paid and paid then lapsed member"*); suggestion A = none helped except by the Panel's exception, open to all. ⛔ Sent. ⛔ Code. |
| 2026-12-25 | v1.9 | Follow-up note: BigDev confirmed F1 A as the suggestion (*"not helped, except by the Panel's exception"*); F3 ADDED at BigDev's request — may one trustee alone make the exception (suggestion: yes). ⛔ Built in this story. ⛔ Sent. ⛔ Code. |
| 2026-12-25 | v1.10 | Follow-up Panel note SENT by BigDev (F1, F2, F3). Waiting on the ruling. ⛔ Code. |
| 2026-12-25 | v1.11 | The Panel RULED the follow-up note: F1 A, F2 A, F3 A (`-644`); PQ5 B superseded; the lapsed card's words approved. ⛔ Panel question left in this story. ⛔ Code. |
| 2026-12-25 | v1.12 | Task 0.5 done; the Policy-meaning sentence confirmed; row `6-39c` minted (`-645`). The politer `fee_due` words go to the Panel (note written, ⛔ sent) — the one hold. Task 1 may start. ⛔ Code. |
| 2026-12-25 | v1.13 | The politer-words note SENT by BigDev. Waiting on the ruling; it holds only the five `fee_due` lines. ⛔ Code. |
| 2026-12-25 | v1.14 | The politer words RULED A (`-646`); the PQ4 table now holds the FINAL words. ⛔ Hold left. Task 1 may start. ⛔ Code. |
| 2026-12-25 | v1.15 | `bmad-dev-story 3.17a` — Tasks 1–9 built and tested; row → review. 14 mutations red; AC12 measured; the emulator pass run. Task 10 waits for the landing. |
| 2026-12-25 | v1.16 | `bmad-code-review 3.17a` — 8 findings patched (`-647`: the nightly run also restores on a payment newer than the grace start; the switch description names the `-643` exception; the re-confirm audit; the lift re-reads removal; the payment intro holds through a re-read; `pending-kyc`; two test/alarm gaps), 1 deferred (`3.17a-D3`). Row stays `review`; Task 10 waits for the landing. |
| 2026-12-25 | v1.17 | `bmad-code-review 3.17a`, round 2 over the whole code diff — 2 decisions resolved (BigDev: "1 B, 2 A, apply all, include D3"), 8 findings patched, `3.17a-D3` fixed, 4 deferred (`3.17a-CR2-W1`…`W4`), 6 dismissed. Just after paying, Home no longer asks again; both status reads are bounded; an older own reference is refused and a repair names the latest payment. Row stays `review`; Task 10 waits for the landing. |
| 2026-12-26 | v1.18 | REBASED onto `main` `9b45ca74b` (51 commits; backup branch `backup/3-17a-pre-rebase-2026-12-26`). Overlaps in four record files only (`.decision-log.md`, `sprint-status.yaml`, `deferred-work.md`, `friction-budget.md`), both sides kept; `-641`…`-647` and every entry of `main` byte-identical; each commit's changed lines equal to the original's. ⛔ Migration on this branch. **SHA map (cited by the OLD ids in this story, the ledger, the decision log and the Panel notes):** `1552535fa` → `51ac2885b` · `8c7ab08fa` → `ada4022f4` · `2536f55d5` → `6d004ff34` · `e491b9771` → `827c571ff` · `47381af3c` → `78770cdab` · `7b1c4bdd0` → `645919dc9` · `da7c5682c` → `9d8f13070` · `a7e25fd8d` → `fd8871c90` · `f53f413db` → `1e064c951` · `bfa76ae8e` → `c0ce2d107` · `078ed32f4` → `e1f57c202` · `32a960f21` → `075df04f6` · `ce18914dc` → `e178235d2` · `68063080c` → `1f9960db0` · `954cccd74` → `854e04c33`. Checks on the rebased code: typecheck, lint and build green; unit suites green without a database (mobile 4 039, API 1 721, jobs 1 773, admin 3 199, the other packages); the 29 root gates and the other static jobs green; live legs on a fresh `postgres:16.16-alpine` migrated to `0252`: API fee / lifecycle / flags / invite 146, domain member / fee / flags / death report 1 145 (its unit legs included), jobs renewal 39, validity service 299. ⛔ Run locally since the rebase: the FULL integration job and the a11y scan — the PR's CI runs both. Row stays `review`; Task 10 waits for the landing. |
| 2026-12-26 | v2.0 | **LANDED on `main`** by fast-forward (BigDev: *"land it on main by fast-forward and push the Task 10 landing records then pull main"*): PR #419 MERGED 2026-12-26T01:26:33Z (06:56 IST), PR #419, `9b45ca74b..c86fe164b`, fast-forward, 52 commits, SHAs unchanged, `scripts/land.sh 419`; `ci.yml` on the PR tip run `51845942732`, 44/44; `main` run `51877391820` on the landed tip, 44/44. The live-DB suites and the a11y scan ran there for the first time since the rebase, green. Task 10 done, row review → done: "Closed by" lines in `deferred-work.md`; Row 67 (e) ✅ MET; Row 59 dated line, with `3.17a-CR2-W1`…`W3` added to the items the first flip must not walk past; epics. `3.17a-D1`, `-D2` and `3.17a-CR2-W1`…`W4` stay OPEN. ⛔ Merged ≠ live. Ledger `2026-12-26o`. |
