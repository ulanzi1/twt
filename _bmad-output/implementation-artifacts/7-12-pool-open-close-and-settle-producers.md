---
baseline_commit: 492dbdba7
---

# Story 7.12: Pools open, close and settle in production `[SUBSTRATE / CORRECTIVE]`

Status: done

<!--
v1.0 (2026-12-26) - CREATED by bmad-create-story 7-12 at a4e6ae200 (= origin/main), worktree
.claude/worktrees/7-12-pool-producers, branch story/7-12-pool-open-close-and-settle-producers.
Upstream is origin/main: push the first time with an explicit refspec.

v1.1 (2026-12-26) - VALIDATED; 15 findings applied. Branch fast-forwarded to 492dbdba7. Between a4e6ae200 and 492dbdba7 nothing under
"Files to change" moved (in apps/jobs/src only staff-email-config.ts did); the shared records did.

v1.2 (2026-12-26) - DL1-DL12 answered (`-652`); rows 7-13, 7-14, 7-15 minted. Tasks 0.2 and 0.3 done.

NUMBERS, taken 2026-12-26 over every local + remote branch and worktree. Re-take each one immediately before writing it:
  decision id: -652 is this story's, next -653 | roster row: highest seen 80, next 81 | ledger letter: this branch holds e to g, next h
  migration: NONE expected | permission key: NONE | feature flag: NONE | ADR: NONE (ADR-0035 gets an addendum)
Code pointers (file:line) were read at a4e6ae200 (same code at 492dbdba7) and will drift: re-read the FUNCTION they name.
Claims marked [read] were found by reading code, not by running it. F10 alone was run.
-->

## Story

As a **member who gives to a Sahyog Drive, and as the family it is for**,
I want the drive to really open when I am asked to give, really close on Day 15, and be marked checked only once it has been checked,
so that what the Trust shows about the drive is true, and a payment I made in time still counts when the bank statement arrives after the close.

## Why this story exists

No production code emits `pool.opened_for_contributions`, `pool.closed` or `pool.settled`. Only `pool.spawned` has an emitter
(`packages/domain/src/pool/spawn.ts`). Every drive page, the nominee console, the statement upload and the memorial all wait for a state
no pool can reach. Tests seed the state by hand, so the suites are green. Epic 11b retrospective, action **AI-11b-2**.

`alert.closed` had the same defect and Story 8.14 fixed it. Read that story's lesson first: **a gate that passes over code that never runs
proves nothing. The gate for this story is end to end (AC9).**

**Done when:** a pool goes from spawned to settled with no seeded state.

## What create-story found (this shapes the whole story)

Emitting three events is the small part. Closing pools for real breaks things that only look fine because no pool has ever been `live`.

| # | Fact at `a4e6ae200` | Where |
|---|---|---|
| F1 | The alert already opens (`openCycleAlert`) and closes (`closeCycleAlert`, hourly at :10). Pools sit in `spawned` throughout | `alert/project.ts` |
| F2 | **The matcher stops at the close.** The run returns early unless the alert is `live`; the sweep selects `current_state = 'live'`. A payment made on Day 15 whose statement arrives on Day 16 is never matched | `apps/jobs/src/matcher/matcher-worker.ts:209`, `:492` |
| F3 | **Statement upload needs a `live` pool**, for the family and for staff. After a real close both answer 404 and the family's console disappears | `nominee-console/read.ts` `resolveActiveNomineePool`, `reconciliation/read.ts` `resolveLivePoolByClaim` |
| F4 | The matcher's window compares **UTC** dates with the bank's printed (Indian) dates. If the close is recorded between 00:00 and 05:29 IST, a deposit dated that day is refused. Harmless today because of F2; **live the moment F2 is fixed** | `reconciliation/matcher-reads.ts` `resolveAlertLiveWindow`, `matcher.ts` `inWindow` |
| F5 | A member who entered a UTR that no statement line matches is **on no staff list**. The reviewer can reject such a case, but nothing shows it | `reconciliation-review-read.ts` (the scan has no `contribution.utr-attested`) |
| F6 | The review queue's `takeover` row clears only on a family upload, and `manual_transcription` never clears. **"The queue is empty" can never be the settled test** | same file |
| F7 | `DRIVE_CLOSED_AT` takes the **latest** of closed / settled, so "Closed on" would jump to the settlement date, and the district shown with it | `pool/public-read.ts` |
| F8 | `alert.settled` has no emitter either. The registry gives it to "Epic 9 EXCLUSIVELY"; Epic 9 is done and never built it (`deferred-work.md`, 8.14's RECORD ONLY item) | `packages/events/src/registry.ts` |
| F9 | **`claim.settled` is not safe to emit today** - see DL8 | |
| F10 | **One deposit can confirm two members.** An entry id contains the row number, so the same deposit in a later statement gets a new id, and the exclusivity check goes by entry id. Run 2026-12-26 on the built `matchPool`: A already confirmed, B typed the same UTR, a second statement carries the row again: B was confirmed in one of four orderings. Exists today; overlapping statements become routine here | `bank-statement/schema.ts` `deriveBankStatementEntryId`, `matcher.ts` |
| F11 | An upload's `parsed` flag says the API could read the file. It does **not** say the matcher has fetched and matched it. Saved bank rows cannot say so either: a re-uploaded file adds none (`ON CONFLICT DO NOTHING`) | `reconciliation/handlers.ts`, `entries.ts` |
| F12 | A reversed payment is **not** finished: the member reads *"is being re-checked by our team"* (`statusPill.held_a11y`). The matcher never confirms it again by itself, and with no mismatch event it is on no staff list | `common.json`, `reconciliation-review-read.ts` |

## Rulings this story builds on (quoted; do not re-open)

- **`2026-09-04-193`** (Trustee-ratified, DR + KB): the words are **Live / Closed / Verified**; Verified drives appear *"the day settlement
  ships"* with no further decision. It upgrades `-192` cl.1: *"`settled` MEANS RECONCILIATION-COMPLETE"*, *"every contribution matched
  against bank records"*. The Trust never pays anyone out; members pay the nominee directly.
- **Public copy for Verified** (`sahyog-shared.json` `stage.verified.help`): *"Every contribution has been checked against bank records."*
  That is an absolute claim. Settling a drive with an unchecked contribution would make it false.
- **PRD FR-22:** *"hard close at Day 15"*. Story 8.9 re-ratified it. The close never moves; holidays move only the checking period after it.
- **A late confirmation still counts** (Panel, 2026-08-05 and 2026-08-07; Niyamavali, the operational definition of "a skip"): a cycle is a
  skip only if there is no live confirmation *"AS OF THE TIME OF EVALUATION, not frozen at the moment the cycle closed"*, and a confirmation
  *"after cycle closure (whether through later reconciliation …) clears the skip"*.
- **`-398` MA14:** memorial writing opens when the pool is `closed` or `settled`, *"keyed on the pool's own state"*.
- **`-196`:** a `spawned` pool is never listed; it would disclose the approval early.
- **`-637` Q1 A:** a doubt raised after approval stops nothing. A member **found alive** after approval is unruled and belongs to row
  `6-22g` (on 6.22c's branch). This story adds no stop.

## Policy meaning (AI-10-1)

No predicate that gates a benefit is added. One existing behaviour that feeds such a predicate changes: which payments can still be confirmed
after the close. In the member's words: *"If you paid before the drive closed and entered your payment number, your payment still counts when
the family's bank statement arrives later; you are not recorded as having missed it."* **Checked against the Niyamavali 2026-12-26: it agrees**
(the definition of "a skip", quoted above). Today's code does the opposite after Day 15, so this restores the ruled meaning.

## Build decisions - ANSWERED by BigDev, 2026-12-26 (`2026-12-26-652`)

| DL | Decision | Why, and the cost |
|---|---|---|
| **DL1** Open | In `openCycleAlert`'s own transaction: when the alert goes `live`, all the cycle's pools go `live` | A member is asked to pay the moment the alert is live, so the drive must be open at that moment. No new job. Cost: one failing pool stops the whole cycle opening; the job retries |
| **DL2** Close | In `closeCycleAlert`'s own transaction, beside `alert.closed` | One instant for both. Separate jobs could leave an alert closed while uploads still say open |
| **DL3** After the close | Statements are accepted, and the matcher keeps matching, until the pool is `settled`. **No cut-off date** | Follows the Panel's "late confirmation counts". **Departs, by name, from the UX spec** ("UTRs that don't match within ~7 days post-close are not retro-added"), which would mark a member who paid on time as having missed. The deposit must still be dated on or before the close day |
| **DL4** Settle | Automatic, by an hourly sweep, per pool, when ALL hold: (a) the pool and its alert are `closed`; (b) the calendar-aware tail has passed (`reconciliationTailDeadline`: 2 days, not counting the Pariwar's holidays, at most 7); (c) at least one statement **uploaded at or after the close** has been **read by the matcher** (DL10); (d) every member who entered a UTR for that pool has a live confirmation or a standing rejection. **A reversed payment is not resolved** (F12): it blocks settling until a trustee confirms or rejects it | (c) an early statement says nothing about later payments. Cost: a family that uploaded on Day 15 just before the close must upload once more, and a statement with no rows never counts. (d) keeps the public sentence true. |
| **DL5** Never complete | The pool stays **Closed**, never Verified. The sweep reports how many wait, and why | Honest, but a drive whose family never uploads stays "being checked" until staff act. Staff have no upload screen today (see Stops) |
| **DL6** `alert.settled` | Emitted in the same transaction as the cycle's last pool settling | Ends the queue, the matcher and the reminders for that cycle. Takes over 8.14's unowned item |
| **DL7** "Closed on" | `DRIVE_CLOSED_AT` reads the **earliest** close / settle event | The date a drive closed must not move when it is verified. Its doc-block says not to re-point it, because published rows would change; no production row has ever been closed or settled, so none can. Name this in the author-commit |
| **DL8** `claim.settled` | **Not emitted here.** The claim stays `approved`. Row `7-15` | Two things would break for a dead member's family [read]: the app would open the **new-claim form** instead of their contact person (`claim-entry-gate.ts` treats `settled` as `terminal`), and the degraded-mode SMS would start going to the dead member's phone (it checks only the freeze, which `claim.settled` lifts). The paid claim would also vanish from the helpline's list. Nothing on a drive page needs it |
| **DL9** Pushes after the close | Record a mismatch, do not send its push. The pending-match reminders (*"Check status or retry"*, *"Please check or retry"*) also stop: `runPendingMatchRetrySweep` scans `live` only | Both lead to a screen that no longer works after the close, and "retry" could make a member pay twice. **Departs, by name, from Story 9.10** (scans `live` and `closed`) and, after the close only, from `2026-10-23-389` FS1 (d), BigDev's author-commit that texts "payment still not confirmed". Cost: a member who paid on Day 15 is not told it is still unconfirmed; the passbook shows it |
| **DL10** "Read by the matcher" | New event `reconciliation.statement-read` on the pool stream, one per statement, written by the matcher at the end of a run | The only honest signal (F11). Also lets the matcher skip files it has read. No migration: `event_type` is text |
| **DL11** One UTR, one confirmation | Within a cycle, a UTR that already has a live confirmation for one member gives any other member `entry_already_claimed` | Closes F10 before the matcher starts running on closed drives. If the wrong member was confirmed first, the right one reaches the reviewer, as today |
| **DL12** Verified is final | A pool never goes back from `settled`, even if a trustee later reverses a payment on it | The state machine has no way back. The member still sees "Held under review"; the public page still says Verified |

**Panel gate (template section 0): no Panel question.** The meaning of Verified, the Day-15 close and late confirmation are all ruled. If
BigDev prefers a cut-off date in DL3, or a manual "mark as Verified" in DL5, **that is the Panel's** (it changes what a member is owed or what
the public is told): stop and write a note.

## Acceptance Criteria

**AC1 - Open.** Given a cycle whose `cycle.frozen` has landed, when `openCycleAlert` mints the alert, then in the **same transaction** every
pool of the cycle gets one `pool.opened_for_contributions` event through `projectPoolState` and reads `live`.
- The payload is `from_state: 'spawned'`, `to_state: 'live'`, `actor: 'system'`, `actorId: null`, trigger `cycle.frozen:cycle_open`.
- The number of pools found equals the alert's `pool_count`; otherwise throw.
- Redelivery (`minted: false`): if the alert is `live`, open any pool still `spawned`; if it is `closed` or `settled`, touch nothing.
- A pool that is already `live` gets no second event, on any path, retry included.

**AC2 - Close.** When `closeCycleAlert` closes the alert, then in the same transaction every `live` pool of the cycle gets one `pool.closed`
event (trigger `CLOSE_OF_CYCLE_TRIGGER`), and `pool.closed` and `alert.closed` carry the same `occurred_at`.
- The Day-15 instant, `CYCLE_WINDOW_DAYS` and the sweep's timing do not change.
- A pool still `spawned` under a live alert (possible only in old development data) is **not** closed and **not** opened to be closed: the
  alert closes, and the result reports the count so the sweep alarms.

**AC3 - A busy pool stream does not lose the close.** Statement uploads write to the pool's own stream. When an upload takes the version slot
first, the open / close / settle append retries under a SAVEPOINT (bounded, as `reconciliation-review-write.ts` does).
- **Every attempt re-reads the pool's state first** and does nothing if the pool has already moved. `projectPoolState` does not check: it would
  append a second `pool.closed` that the reducer ignores.
- Open and close append the **alert's** event before any pool's, so the loser of a double run stops at the alert.
- Settle has no such first event, so it takes `SELECT ... FOR UPDATE` on the alert row before it reads anything.
- Test with two real connections: two closes, and two settles, leave exactly one event per pool and one per alert.
- Exhausted retries throw a **different** error from `PoolStreamConcurrencyError`, because the close sweep counts that one as "already closed".

**AC4 - The checking period works.** Given a `closed`, not `settled`, cycle:
- the family's upload (`POST /api/v1/member/reconciliation/statements`) and the staff upload both succeed, and the family's console still
  shows. A `live` pool is preferred if the person has both; otherwise the most recent. A `settled` pool answers 404 as today;
- the matcher run and its sweep process `live` and `closed` cycles. The sweep takes `live` first, then pages through **all** closed cycles
  (keyset on `created_at, alert_id`), so none is starved;
- a statement with a `reconciliation.statement-read` event is not fetched again. Its saved rows are still matched on every run;
- in a closed cycle, a pool already `settled` gets no new verdict. Its rows still count for wrong-pool detection in the others;
- the matcher writes `reconciliation.statement-read` at the **end** of a run, once per statement, only if its rows were saved and every verdict
  of that pool was written or already existed. A fetch, parse, save or append failure, or a claim held by another run, writes nothing; the next
  run tries again;
- a UTR with a live confirmation for one member never confirms another in the same cycle, whatever the entry ids (DL11). Test all four orderings of F10;
- a deposit dated on the close day, in Indian time, is accepted whatever the UTC date; one dated the day after is not. Same for the opening day;
- a confirmation after the close still sends the "confirmed" push. A mismatch is recorded without a push, and no pending-match reminder goes out (DL9);
- `deriveContributionFacts` no longer counts the cycle as a skip once the late confirmation lands.

**AC5 - Settle.** A pool settles when, and only when, all four conditions of DL4 hold.
- It gets one `pool.settled` event, trigger `reconciliation:settled`. Pools of one cycle settle independently.
- When the last pool settles, `alert.settled` is appended in the same transaction. If a run finds a `closed` alert whose pools are **all** already
  `settled`, it settles the alert.
- The condition is computed from `contribution.utr-attested` events, **never** from the review queue (F6), and uses `hasLiveConfirmation`.
- One shared function answers "is this payment resolved?" for the settle read, the queue and the case detail: a live confirmation, or a rejection
  **newer than the last reversal**. Rejected, then confirmed, then reversed is therefore open again; today the detail read calls it `rejected`.
- Condition (c) has three failing tests: a statement read before the close only; one uploaded after it but not yet read; none at all. Condition
  (d) has one for a reversed payment.
- Each of the four conditions has a test in which **only that condition fails** and the pool stays `closed`.
- The sweep is registered from `boot.ts`, hourly at :30 IST (`SETTLE_CYCLE_SWEEP_CRON` overrides), paged through every closed cycle per run, isolated per
  candidate, and logs `settled` and `waiting` counts by reason. No member data in the logs.

**AC6 - Staff can see what blocks a drive.** In the review queue, for a `closed` cycle after its tail:
- each unresolved UTR is listed as a `mismatch` case with reason `no_statement_entry`, **only if that pool meets DL4 (c)**: a statement uploaded
  after the close and read by the matcher. Otherwise the single `takeover` row says what is missing, whatever the takeover clock says, and nobody
  is invited to reject members whose payments were never checked. An earlier statement is not enough;
- a **reversed** payment is listed as soon as it is reversed, in a `live` or a `closed` cycle, until a trustee confirms or rejects it. It has no
  mismatch reason (null) unless a mismatch event gave it one;
- a derived row's `raisedAt` is the tail's end (for a reversed payment, the reversal), and the detail read returns the same reason and `raisedAt`
  as the list, not null;
- derived `no_statement_entry` rows sort **after** every other case. Trustee-Lite reads the same list with its default of 50 rows: one drive with
  many of them must not hide a dated case. This departs, by name, from the list's plain deadline order;
- a pool already `settled` has no row of any kind, though its cycle is still `closed`;
- the row is derived at read time. **No event is written and the member is not told anything** until a reviewer acts;
- opening it, and rejecting it with `no_statement_entry`, works through the existing detail and reject routes;
- a `takeover` row on a closed cycle clears when a statement anyone uploaded after the close, staff included, has been read; a
  `manual_transcription` row clears when a later statement on that pool is read.

**AC7 - Dates and words.** "Closed on" and the district shown are the same before and after settlement on `/sahyog`, the drive page, the member
list, the member detail and In Memoriam. A settled drive reads "Verified" and moves to the Verified section. No copy changes.

**AC8 - The record is corrected.** `packages/events/src/registry.ts`, `pool/events.ts`, `alert/events.ts` and `schema/pools.ts` stop saying
"disbursed", "no producer" or "Epic 9 EXCLUSIVELY" for these events and name the real emitter. `claim.settled`'s entry says it has none, and
names its row. `reconciliation.statement-read` is registered with its real emitter. The "no producer" / "inert" notes are corrected in
`memorial/resolve.ts`, `pool/public-read.ts` (two), `schema/alerts.ts`, `apps/public/src/pages/sahyog.astro` and
`sahyog-vivran/[driveToken].astro`, with a dated line where they quote a ruling. The matcher's header, `packages/queue/src/index.ts`, ADR-0035 (a dated addendum)
and `contribution-notify-triggers.ts`'s "live+closed" note match the code.

**AC9 - The gate is end to end.** One live-database test, with **no seeded pool or alert state and no hand-inserted lifecycle event**, drives:
spawn saga -> `runCycleOpenAlert` -> pool `live` -> a member's UTR through the real writer -> `runCloseCycleAlertSweep` past Day 15 -> pool
`closed` -> a statement uploaded **after** the close -> `runReconciliationMatch` confirms it -> the settle sweep before the tail ends does
nothing -> after it, pool and alert are `settled`. It also reads the drive through the real public and member readers at each stage.
- **Clock:** the sweeps take an injected `now`, but `events_log.occurred_at` is the database's. The alert therefore opens and closes at the real
  time; inject `now` = real time + 15 days and more for the close, and count the tail from the stored `alert.closed`. Date the deposit from the
  **database's** Indian date, not the process clock.
- **The upload:** a jobs test cannot call the API handler. Put the file in the test's `BankStatementStorage` and append
  `reconciliation.statement-uploaded` with its real schema. That is an input, not a lifecycle event. The HTTP half (both routes answer on a
  `closed` pool) is proved in `apps/api/tests/integration/reconciliation/upload-core.spec.ts`.
- Remove each producer in turn (open, close, settle) and the matcher change: the test must go **red** each time. Record the four results.

**AC10 - Records.** Roster Row 41 (f) gets a dated MET line at landing (the row itself stays open). One new roster row (Task 7). Every item in
"Stops" has an owner.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; diff `492dbdba7..origin/main` over the files in "Files to change". Re-read what moved. Check 6.22c and any `6-22g` story for new drive rulings.
  - [x] 0.2 BigDev answered DL1-DL12 (all as recommended) and minted the three rows in "Stops", 2026-12-26.
  - [x] 0.3 Author-commit `2026-12-26-652`, committed alone before code (`1730c4d2c`). If a rebase renumbers it, fix the id here, in the ledger and in the rows.
  - [x] 0.4 Baseline: run the specs listed under "Tests that will feel this" and record the result.
- [x] **Task 1 - Move a cycle's pools together** (AC1, AC2, AC3)
  - [x] 1.1 New `packages/domain/src/pool/lifecycle.ts`: `advanceCyclePools(client, { pariwarId, cycleId, from, eventType, trigger })`. Reads the cycle's pools `ORDER BY pool_index`, filters `pariwar_id` itself (the jobs pool bypasses RLS), appends through `projectPoolState`, returns counts per state. Retry that re-reads the state on every attempt (AC3) + typed exhaustion error in `pool/errors.ts`.
  - [x] 1.2 Call it from `mintAndOpenAlert` / `openCycleAlert`, including the redelivery arm. Alert event first, then pools.
  - [x] 1.3 Call it from `closeCycleAlert`; add the "still spawned" count to its result; alarm in `close-cycle-alert.ts`.
- [x] **Task 2 - The checking period** (AC4)
  - [x] 2.1 `resolveActiveNomineePool` and `resolveLivePoolByClaim` accept `live` and `closed`, `live` first. Rename the second one to say what it does; fix its one caller.
  - [x] 2.2 `runReconciliationMatch` and `runReconciliationMatchSweep` accept `closed`, with the paging, the settled-pool skip and the read-statement skip of AC4. Keep the no-op for every other state.
  - [x] 2.3 `resolveAlertLiveWindow` returns Indian calendar dates (`istDateOf` from `cycle-calendar`). Do not add another IST offset.
  - [x] 2.4 No mismatch push when the alert is not `live`; `runPendingMatchRetrySweep` scans `live` only (DL9).
  - [x] 2.5 `reconciliation.statement-read` (DL10): strict schema `{ poolId, statementEventId, readAt }`, no member data, in `reconciliation/events.ts` (type list and schema map) and the registry. Its writer goes in a **new file**: `matcher-invariants.test.ts` pins `matcher-write.ts` to its two emitters. Pool stream, so SAVEPOINT retry. Readers use a set of statement ids, so a duplicate is harmless.
  - [x] 2.6 One UTR, one confirmation (DL11): the worker passes `matchPool` the live confirmed UTRs with their member, and adds to it across the pools of a run. Read them in `matcher-reads.ts`: `matcher-invariants.test.ts` fails if `matcher.ts`, `matcher-write.ts` or `matcher-worker.ts` names the reversal event. `matchPool` stays pure.
- [x] **Task 3 - Settle** (AC5)
  - [x] 3.1 New read in `packages/domain/src/reconciliation/settlement-read.ts`: per pool, `{ ready: true } | { ready: false, reason }`, with reasons `tail_open`, `no_statement`, `unresolved_contributions`. Set-based per cycle: a pool can hold thousands of members, so no query per member. **Do not reuse `listPendingMatchMembersForPool`**: it stops at 500 rows, counts a mismatch as resolved, and would call a large drive ready. Put the shared "is it resolved?" function here (AC5).
  - [x] 3.2 New `packages/domain/src/alert/settle.ts`: `settleCycleIfReconciled(client, { cycleId, now })`, locking the alert row, settling ready pools, then the alert when all its pools are `settled`, including ones settled earlier. Holiday windows from `listHolidayWindowsForTail`; the close instant from the `alert.closed` event.
  - [x] 3.3 New `apps/jobs/src/scheduler/settle-cycle.ts`, shaped like `close-cycle-alert.ts`; `QUEUE_NAMES.SETTLE_CYCLE_SWEEP`; registered in `boot.ts`.
  - [x] 3.4 The scan pages through all closed cycles in one run (keyset on `created_at, alert_id`, the batch size is the page size): one that can never settle must not hide the next. Test with a page of one and two cycles, the older one stuck.
- [x] **Task 4 - The review queue** (AC6). Extend the existing single scan in `listOpenReconciliationCases`; do not add a second one. The detail read uses the shared function and returns `open`, the reason and `raisedAt` for a case with no mismatch event. Check the admin list and detail render a null reason. Add a Trustee-Lite leg: 60 derived rows and one dated case, the dated case still shows.
- [x] **Task 5 - "Closed on"** (AC7). Change `DRIVE_CLOSED_AT`, rewrite both doc-blocks, keep `DRIVE_MASKING_FROM` as its own name. Update `in-memoriam-roll-source-fence.test.ts` and the two public-pages specs only where the meaning changed.
- [x] **Task 6 - The end-to-end gate and the corrected record** (AC8, AC9)
- [x] **Task 7 - Records** (AC10)
  - [x] 7.1 Roster: dated line on Row 41 (f); new row `drives-open-close-and-settle-live`: (a) the jobs process is deployed with the open, close, match and settle sweeps seen running; (b) staff can upload a statement from a screen; (c) the journey walk (AI-11b-11) has been done; (d) row `6-22g`, a member found alive after approval, is ruled.
  - [x] 7.2 `deferred-work.md`, dated lines, nothing deleted: 11b.4 (13) (its trigger has fired); 8.14's `alert.settled` item (closed by this story); the 8.9-tail item on "no deposit after the window" (the staff half is built, the member half is not); the untested operator / trustee actor branch (still not triggered: the actor is `system`).
  - [x] 7.3 `sprint-status.yaml`: the row, `AI-11b-2`, and the rows BigDev approves.
- [x] **Task 8 - Full checks**: `pnpm turbo lint test typecheck`, then `ci:local` on :5433, before opening a PR.

### Review Findings

Code review round 1, 2026-12-26 — full diff `6d443ca4a..5a23c5990` (66 files, +4,402 / -274), after the rebase.
Blind Hunter, Edge Case Hunter and Acceptance Auditor all completed. Findings are deduplicated and verified against callers;
**0 decision-needed, 5 patch, 3 defer, 0 dismissed**. No implementation patch has been applied. DL1-DL12 stay answered; no Panel question.

**Disposition (BigDev, 2026-12-26): option 2 — leave as action items.** P1-P5 remain unchecked; no implementation fixes were
authorized or applied. W1-W3 remain recorded as pre-existing deferrals. Story and sprint row move from `review` to `in-progress`.

**Later the same day:** BigDev ran `bmad-dev-story 7.12` again; P1-P5 fixed in `7b5999e7b`. Not reviewed a second time yet.

**And after that:** BigDev, *"yes, fix W1, F1, F2 and W3"*: fixed in `6da913284` (decision `-652`, dated line). Only W2 stays deferred.

- [x] [Review][Patch] **7.12-CR1-P1 — High: serialize settlement with payment decisions.**
  [`packages/domain/src/alert/settle.ts:92`](../../packages/domain/src/alert/settle.ts#L92). AC5 / DL4(d), invariant families 1 and 2.
  Readiness is computed once, then the ready pools are settled. The alert-row lock serializes settlers, but
  `appendConfirmationReversed` writes `events_log` without that lock. A reversal can commit after the payment read and BEFORE
  `pool.settled`; the final alert append retries its stream version without recomputing readiness. **Reproduced on two real :5433
  connections**: a real spawn/open/attest/confirm/close cycle, a qualifying statement-read, then payment snapshot -> reversal
  committed as alert-stream version 7 -> settle resumed and emitted `alert.settled` as version 8. Result: `poolsSettled: 1`,
  `alertSettled: true`, all waiting counts zero. This is a reversal BEFORE settlement, so DL12's later-reversal rule does not cover it.
  Share serialization with payment decision writers and re-read readiness under that protection; add the two-connection regression.
- [x] [Review][Patch] **7.12-CR1-P2 — High: enforce one UTR owner at confirmation commit.**
  [`apps/jobs/src/matcher/matcher-worker.ts:323`](../../apps/jobs/src/matcher/matcher-worker.ts#L323). AC4 / DL11, invariant family 2.
  `confirmedUtrs` is a Phase-1 snapshot. The durable claim remains per member and entry (:350), and the later pre-read checks only
  that member. Two overlapping runs can select different first members when the second snapshot includes a newly attested,
  earlier-sorting event. **Reproduced with two real `runReconciliationMatch` workers on :5433**: hold the older run at blob fetch,
  attest another member whose event sorts first, finish the newer run, then release the older run. Each returned `confirmed: 1`;
  the alert contained two live confirmations for distinct members with UTR `123456789012`. Stream version retries do not enforce
  ownership. Lock the cycle/UTR (or otherwise serialize the relevant writers), re-read the live owner in the confirmation's own
  transaction, and test this interleaving, including the manual confirmation path.
- [x] [Review][Patch] **7.12-CR1-P3 — Medium: suppress pending and mismatch messages when the delivery job runs after close.**
  [`apps/jobs/src/matcher/matcher-worker.ts:496`](../../apps/jobs/src/matcher/matcher-worker.ts#L496) and
  [`apps/jobs/src/scheduler/contribution-notify-triggers.ts:1630`](../../apps/jobs/src/scheduler/contribution-notify-triggers.ts#L1630).
  AC4 / DL9, invariant families 1 and 2. These guards control enqueueing using an earlier state. `runContributionNotifyChild`
  (:853, pending kinds) and `runContributionMismatchNotify` (:1809) never re-read lifecycle state before fan-out. A job queued while
  live and delayed or retried until after close still sends the forbidden check/retry or mismatch message and unavailable recovery
  link. The matcher can also enqueue after close using its pre-fetch `ctx.alertLive`. Add a delivery-time live-state guard and
  delayed/retried-job coverage. Confirmed notifications remain permitted after close.
- [x] [Review][Patch] **7.12-CR1-P4 — Medium: recheck the settled-pool guard inside the matcher verdict transaction.**
  [`apps/jobs/src/matcher/matcher-worker.ts:328`](../../apps/jobs/src/matcher/matcher-worker.ts#L328). AC4, invariant family 1.
  The only settled-pool check uses the pool state read in Phase 1, before blob IO and separate per-verdict transactions. A closed
  pool can settle while the run is paused; the resumed worker still appends a new verdict. A concrete eligible path is a standing
  rejected attestation plus an earlier qualifying statement-read: a fresh statement can let a paused matcher confirm that rejected
  member, while the settle read independently treats the standing rejection as resolved. The writer itself has no terminal-state
  guard. Re-read pool state in the append transaction under serialization shared with settlement; do not append a matcher verdict
  once settled. Add a paused-run/settlement regression. This is separate from P1's incorrect readiness: here settlement can be
  correct, but the in-flight matcher mutates an already final pool afterward.
- [x] [Review][Patch] **7.12-CR1-P5 — Low: document when the new cross-tenant scan must be reconsidered.**
  [`apps/jobs/src/scheduler/closed-cycles.ts:11`](../../apps/jobs/src/scheduler/closed-cycles.ts#L11). Invariant family 9.
  The header explains the deliberate BYPASSRLS service scan, but lacks the checklist's explicit DELIBERATE block and re-examination
  trigger. Record its rationale and the change in worker/tenant authorization topology that would require revisiting it. No new
  runtime gate or package is needed.
- [x] [Review][Defer] **7.12-CR1-W1 — High: an invented member case is actionable.**
  [`packages/domain/src/reconciliation/reconciliation-review-read.ts:903`](../../packages/domain/src/reconciliation/reconciliation-review-read.ts#L903)
  — deferred, pre-existing. Family 12 REAL GAP. The detail read establishes that the pool exists, but an arbitrary supplied member
  with no matching case still gets `status: open`; `postReject` accepts it. The new derived-case predicate at :930 only fills the
  reason/date and does not deny action when its prerequisites fail. A direct action can therefore reject before the tail/statement
  prerequisites, or name an unrelated member. The permissive default and handler already exist at the baseline. Owner: BigDev;
  trigger: the next change to reconciliation review actions, before staff use the new derived cases. Validate case existence and
  pool/member ownership inside the mutation transaction, retaining the intentional ability to reverse a real confirmation.
- [x] [Review][Defer] **7.12-CR1-W2 — Medium: the review queue can omit closed cycles permanently.**
  [`packages/domain/src/reconciliation/reconciliation-review-read.ts:256`](../../packages/domain/src/reconciliation/reconciliation-review-read.ts#L256)
  — deferred, pre-existing. Its unordered `LIMIT 500` cycle scan has no continuation; `truncated` discloses the cap but cannot reach
  omitted cycles. Closed cycles can already accumulate at the baseline; DL5 makes that indefinite waiting explicit. The new matcher
  and settle sweeps page this population, but the staff queue still cannot. Owner: BigDev; trigger: the next queue pagination change
  or before a Pariwar approaches 500 reconciling cycles. Page/filter the underlying cycles without losing global case priority.
- [x] [Review][Defer] **7.12-CR1-W3 — Medium: a delayed close uses the recording day as the matching deadline.**
  [`packages/domain/src/reconciliation/matcher-reads.ts:393`](../../packages/domain/src/reconciliation/matcher-reads.ts#L393)
  — deferred, pre-existing. The window ends on `alert.closed.occurred_at`, which is transaction time, while `closeCycleAlert` checks
  but does not persist the supplied hard Day-15 `closeAt`. A sweep delayed across an Indian midnight can admit a deposit dated after
  the intended deadline. This timestamp choice and the window source predate this diff; Story 8.14 explicitly accepted the recording
  timestamp tradeoff, and 7.12 AC9 explicitly uses that stored event clock. This finding does not reopen either decision. Owner:
  BigDev; trigger: the close-deadline persistence/reader correction. Preserve recording time and separately use the authoritative
  business deadline for payment eligibility.

**Validation run by this reviewer (2026-12-26):** jobs orchestration/reminder unit suites, 254/254; domain matcher/payment-resolution/
matcher-invariant unit suites, 61/61; focused domain live suites on :5433, 57/57 (`settle-cycle`, `cycle-lifecycle`,
`cycle-lifecycle-concurrency`, `statement-pool`, `review-queue-read`). No full CI rerun was performed during review. The two additional
race reproductions above exercise real writers/workers; fixture rows are cleaned. P3/P4/P5 and W1-W3 are source-verified, not newly
reproduced here. Green existing tests do not close P1/P2.

**Touched invariant-family verdicts:** 1 REAL GAP P1/P3/P4; 2 REAL GAP P1/P2/P3; 3 covered by `statement-pool.spec.ts` cross-Pariwar
negative plus explicit scoped lifecycle queries and server-owned system attribution; 4 covered by strict lifecycle/statement-read
payload construction; 6 covered by the existing real-producer `pool-lifecycle-live.test.ts` reader/date/district assertions; 7 covered
by one-row-per-pool counts and set-based payment folds, with the pre-existing review-cycle scan limitation W2 disclosed; 8 covered by
server-controlled attribution for the new system producers in their caller transactions (existing privileged review audit behavior
unchanged); 9 REAL GAP P5; 10 covered by the built-not-landed roster record and disclosed test limits; 11 covered by the story's member
meaning sentence plus the existing late-confirmation/skip end-to-end assertion; 12 REAL GAP W1 (pre-existing, deferred at High severity).
Untouched families skipped. References to existing tests in this verdict are source inspections unless listed in the validation run above.

#### Code review round 2, 2026-12-26 — full branch `6d443ca4a..6fb1130c3`, in three chunks

Chunks: (A) open / close / settle and public dates, (B) matcher, upload and messages, (C) payment decisions and the review queue.
Blind Hunter, Edge Case Hunter and Acceptance Auditor ran on each chunk (nine reviews), all completed, all read-only.
**5 decision-needed, 10 patch, 3 defer, 15 dismissed.** Verified by reading the code; **nothing was run or reproduced**.
Severity is this triage's. No Panel question is raised by the findings as they stand; new family-facing wording under D2 would be one.

**D1-D5 answered by BigDev, 2026-12-26: *"all as recommended"*.** They are now patches (15 in all). D1, D3 and D4 change what
`-652` says (DL4 (c), AC6, DL7): write its dated line, committed alone, before the code.

- [x] [Review][Patch] **7.12-CR2-D1 — Medium: one read statement counts even while a newer one is still unread.**
  `settlement-read.ts:226` needs ANY one post-close statement read. A second upload can be unread (fetch or parse failed, run not
  yet due, waiting for transcription) while the drive settles, or while the queue invites a trustee to reject members whose deposit is
  in that file. A settled drive gets no more verdicts. A re-uploaded pre-close file, or one adding no rows for this pool, also counts.
  The code matches DL4 (c) as worded. Options: keep; or also require every parsed post-close upload to be read (then a file that can
  never be read blocks the drive for good).
  **ANSWERED, patch:** wait for every parsed post-close upload, both to settle and to list `no_statement_entry` rows. A file that
  parses to no rows does not block. A file that keeps failing to load still does.
- [x] [Review][Patch] **7.12-CR2-D2 — High: a closed drive can tell the family that nothing waits on them.**
  The nominee console now shows closed pools. `computeStaffTakeover` (`nominee-console/handlers.ts:115`) puts up "Someone from our
  team is looking after today's reconciliation for you, so nothing waits on you" once the family has not uploaded for 7 days, and a
  closed pool is at least 15 days old. The drive cannot settle without a statement uploaded after the close, and staff have no upload
  screen (row 7-14). Options: hide the panel on a closed pool; new wording asking for one more statement; or hold until 7-14.
  **ANSWERED, patch:** hide the takeover panel on a closed pool. No new wording.
- [x] [Review][Patch] **7.12-CR2-D3 — Medium: a payment reversed after its drive settled is on no staff list.**
  `reconciliation-review-read.ts:282` skips settled pools. The reverse route allows it, the member reads "being re-checked by our
  team", and the admin screen can only open a case from the list. Two clauses of AC6 meet here: "a reversed payment is listed … until
  a trustee confirms or rejects it" and "a pool already `settled` has no row of any kind". DL12 keeps the drive Verified either way.
  **ANSWERED, patch:** list a reversed payment until a trustee decides it, on a settled pool or cycle too. The drive stays
  Verified (DL12). Narrows AC6's "no row of any kind".
- [x] [Review][Patch] **7.12-CR2-D4 — Low: "Closed on" can show the day after Day 15.**
  `DRIVE_CLOSED_AT` (`pool/public-read.ts:473`) reads when `pool.closed` was recorded. When Day 15 ends after the 23:10 run, or the
  job is down, the public and member pages show a later date, and the matcher refuses a deposit dated that day (W3 moved only its
  window to `close_at`). DL7 words the date as the close event's. Option: show `close_at`'s date.
  **ANSWERED, patch:** "Closed on" and the district read at the same instant show the Day-15 date (`close_at`). Amends DL7.
- [x] [Review][Patch] **7.12-CR2-D5 — Medium: where the derived rows sit in the queue fails both ways.**
  They sort after everything (`reconciliation-review-read.ts:612`). `takeover` rows for families that never upload never clear, the
  admin screen asks for no limit (50) and shows no truncation notice, so 50 of them hide every `no_statement_entry` case for good.
  Trustee-Lite re-sorts by deadline (`trustee-lite/signals.ts:116`), so there the same rows rank ABOVE a case still in time.
  **ANSWERED, patch:** keep 10 of the 50 places for derived rows; on Trustee-Lite rank them below dated cases.
- [x] [Review][Patch] **7.12-CR2-P1 — Medium: members already decided still take deposits inside a matcher run.**
  [`matcher-worker.ts:324`] The worker passes `matchPool` every attestation. A member confirmed by a trustee on another line, or
  reversed, can "claim" a second member's line and number; the write is skipped, but that member is flagged `entry_already_claimed`
  and is never confirmed automatically. `listConfirmedEntryIds` (`matcher-reads.ts:372`) also keeps a reversed confirmation's line as
  taken, though the writer treats it as free. No test runs the matcher after a manual confirm or a reversal.
- [x] [Review][Patch] **7.12-CR2-P2 — Medium: a bank line with no number still refuses the real payer.**
  [`reconciliation-review/handlers.ts:292`] The confirm records the member's TYPED number when the line has none. If that number
  backs someone else, the trustee gets "already confirmed for another member" for a different deposit, and the reverse order makes a
  typed number "own" a deposit. Check such a line by entry id only, and do not treat its recorded number as taken.
- [x] [Review][Patch] **7.12-CR2-P3 — Low: the Day-15 last date is not applied until the close is recorded.**
  [`matcher-reads.ts:415`] While the alert is still `live` the window is open-ended, so a late or failed close lets a Day-16 deposit
  be confirmed, for good. The run's window is also read once, before the files. W3 covered only the recorded close.
- [x] [Review][Patch] **7.12-CR2-P4 — Low: no test fails if the manual confirm stops asking again when it writes.**
  [`review-decision-guards.spec.ts:166`] The two race tests overtake a reject and a reverse only.
- [x] [Review][Patch] **7.12-CR2-P5 — Low: no test fails if the redelivery path's alert-row lock is removed.**
  [`alert/project.ts:305`] AC3 / invariant family 2. The settle's `FOR UPDATE` is now behind the advisory lock, so the test named
  "the second WAITS on the alert row" would stay green without it.
- [x] [Review][Patch] **7.12-CR2-P6 — Low: an unmatched number with a screenshot carries no `no_statement_entry` reason.**
  [`reconciliation-review-read.ts:539`] AC6 first bullet. It stays a `self_verify` row, dated at the upload.
- [x] [Review][Patch] **7.12-CR2-P7 — Low: the `takeover` row does not say what is missing.**
  [`reconciliation-review-read.ts:597`] AC6 first bullet. Null reason; the screen reads only "Staff takeover".
- [x] [Review][Patch] **7.12-CR2-P8 — Low: `suppressed` counts some members twice after a mid-job close.**
  [`contribution-notify-triggers.ts:1195`] Log and result only.
- [x] [Review][Patch] **7.12-CR2-P9 — Low: comments still say the old thing.**
  `schema/alerts.ts:61`, `alert/state.ts:21-28`, `pool/public-read.ts:104`, `pool/state.ts:21` (AC8); `queue/src/index.ts:305`,
  `nominee-console/handlers.ts:56`, `reconciliation/routes.ts:14` still say `live` only. The new comment at
  `close-cycle-alert.ts:246` says an alert-stream conflict means the alert IS closed; see CR2-W3.
- [x] [Review][Patch] **7.12-CR2-P10 — Low: two records name the wrong owner.**
  The FR-19 stop says "no owner"; `deferred-work.md` 14.2-D-6 says BigDev. The member half of "no deposit after the window" is given
  to row 7-13, whose scope does not mention it.
- [x] [Review][Defer] **7.12-CR2-W1 — Medium: a manual confirm accepts a debit, a reversal line or a late deposit.**
  [`reconciliation-review/handlers.ts:292`] — deferred, pre-existing. The matcher refuses all three. Owner: BigDev.
- [x] [Review][Defer] **7.12-CR2-W2 — Low: one deposit with no number can confirm two members across overlapping statements.**
  [`reconciliation-review/handlers.ts:292`] — deferred, pre-existing. It gets a new entry id and has no number to compare. The F1
  records say one deposit counts once; that holds only for lines with a number.
- [x] [Review][Defer] **7.12-CR2-W3 — Low: a busy alert stream at the close is counted as "already closed", with no alarm.**
  [`close-cycle-alert.ts:246`] — deferred, pre-existing. The close append does not retry, so a member's UTR can take the version slot
  and the alert (now with its pools) stays `live` until the next hourly run.

**Dismissed (15):** matcher confirming over a standing rejection (a late confirmation, as ruled); a reversed row keeping its old reason
(AC6 as written); `foldPaymentStates` order with two live confirmations (not reachable); counting from the recorded close (the safer
cut); `advanceCyclePools` not self-guarding (its callers guard); logs not naming stuck drives (the queue does); sweep growth;
`pool_count` unchecked at settle; cross-tenant sweeps in tests (CI runs packages one at a time); unreleased savepoints; a partly
rejected file marked read; the repeated zero-row alarm (intended); the console gate returning closed pools (two callers, both meant
to); a screenshot with no UTR (direct API only); the 200-row holiday-window cap.

**All 15 patches applied, 2026-12-26** (BigDev chose "apply every patch").

- **D1, correction to its answered line:** the ruling is every READABLE statement of the drive, whenever uploaded (the second dated line),
  ⛔ only those from after the close.
- **D5 / P6:** an unmatched number with a screenshot stays the member's own `self_verify` case, in its own place and dated at the
  upload. It now says `no_statement_entry`. The reserved places and the low Trustee-Lite rank are for the derived rows.
- **The second dated line supersedes, where they differ:** AC5 / DL4 (c) (the unread-statement condition), AC6 ("a settled pool has no
  row of any kind": a reversed payment is listed), DL7 ("Closed on" reads `close_at`).
- **The stops table:** the FR-19 close-of-cycle message has an owner, BigDev (`deferred-work.md` 14.2-D-6). Row `7-13` also covers
  telling a member whose payment number matches no statement line.

**The fix diff was then reviewed** (three read-only reviewers over the uncommitted changes). Fixed from it:

- **High:** a statement of about 5,000 rows or more could never be saved (one INSERT, 13 values a row), so under D1 it would have held
  its drive for good. Now saved 1,000 rows at a time.
- **Medium:** an upload in flight while the drive settled was still filed. It asks again under the lock: 404, stored file removed.
- **Medium:** the takeover row asked for a statement that had arrived and was only unread.
- **Low:** an `empty` file was never fetched again, so a parser fix could not recover it; the queue kept scanning cycles whose reversal
  was already decided; stale comments; two missing tests (a reversal on a Verified drive over HTTP, the district's instant).
- **Not changed:** a standing rejection does not stop the matcher confirming that member later (ruled: a late confirmation counts) — see
  `7.12-CR2-W4`. A walked-back line can now confirm another member who typed its number (P1, intended). The queue's reversal cap is
  unordered at 500.

## Dev Notes

### Traps

1. **Same error, two meanings.** `PoolStreamConcurrencyError` is thrown for alert **and** pool streams. `close-cycle-alert.ts` counts it as "another worker already closed this" and raises no alarm. A pool-stream race must never surface as that error (AC3).
2. **A 23505 aborts the transaction.** Retrying without a SAVEPOINT fails with 25P02. The genesis code in `mintAndOpenAlert` shows the shape.
3. **`projectPoolState` wants the whole pool identity** on every call, not only at spawn. Read it from the row. It mints and discards a public token on later events; that is deliberate, leave it.
4. **Import direction.** `alert/` may import `pool/`. `pool/` imports nothing from `alert/` today: keep it so, or a runtime import cycle appears that typecheck cannot see. Settling needs both plus `reconciliation/`, hence `alert/settle.ts`.
5. **The two resolution reads differ on purpose.** `listPendingMatchMembersForPool` answers "should we remind?"; the new function answers "is it
   finished?". Do not merge them.
6. **`@twt/domain` cannot import `@twt/contracts`.** `CYCLE_WINDOW_DAYS` stays in the jobs. The tail defaults live in domain (`holiday-resolver.ts`).
7. **Never apply the tail to the close.** `close-cycle-alert.test.ts` pins that. The tail belongs to settling only.
8. **`tailDeadlineAt` is exclusive:** still open while `now < tailDeadlineAt`.
9. **CI scans.** `pool-state-invariant` allows only `projectPoolState` to write the state. `pool-support-category-invariant` walks `pool/` for death-specific words: none in `lifecycle.ts`. Domain `.limit()` needs a literal or a clamp.
10. **`microcopy` scans comments** in admin code: "receipt", "report" and "invoice" fail.
11. **Payload schemas are `.strict()`** and need no new field.
12. **A pool can hold no members** when claims outnumber the roster. It opens and closes normally and never settles (DL4 (c)).
13. **Raw SQL timestamps arrive as strings.** Use `coerceDriveInstant`. Seeding no event is what hid a live 500 on `/sahyog` before.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/domain/src/alert/project.ts` | Opens and closes the alert only | Moves the pools in the same transaction | `projectAlertState` unchanged; idempotent redelivery; not-`live` errors |
| `packages/domain/src/pool/lifecycle.ts` | new | `advanceCyclePools` | - |
| `packages/domain/src/alert/settle.ts` | new | `settleCycleIfReconciled` | - |
| `packages/domain/src/reconciliation/settlement-read.ts` | new | The four conditions | - |
| `packages/domain/src/reconciliation/{read,matcher-reads,reconciliation-review-read}.ts` | `live` only; UTC window; F5 / F6 / F12 | AC4, AC6 | Case keys, deadline order of the existing cases, truncation flag |
| `packages/domain/src/reconciliation/{matcher,events}.ts` + a new writer file | Exclusivity by entry id; no "read" signal | DL10, DL11 | `matchPool` pure and order-independent |
| `apps/jobs/src/scheduler/contribution-notify-triggers.ts` | Reminders on `live` and `closed` | `live` only (DL9) | Tiers, once-ever claims |
| `packages/domain/src/nominee-console/read.ts` | `live` only | `live`, then `closed` | Fail-soft; 404 with no hint that a pool exists |
| `packages/domain/src/pool/public-read.ts` | Latest event | Earliest event | Bare table qualifiers; the coercion |
| `apps/jobs/src/matcher/matcher-worker.ts` | `live` only | `live` and `closed`, paged; skips read files and settled pools; writes `statement-read` | Never un-confirms; never emits `no_statement_entry` |
| `apps/jobs/src/scheduler/close-cycle-alert.ts` | Closes alerts | Alarms on pools left `spawned` | Hourly timing; payload anchor |
| `apps/jobs/src/scheduler/settle-cycle.ts`, `boot.ts`, `packages/queue/src/index.ts` | - | The settle sweep | - |
| `packages/events/src/registry.ts` + the event / schema comments | Wrong owners | AC8; the new event (DL10) | Existing schemas unchanged |

### Tests that will feel this

They open or close a cycle, so their pools now move, and cleanup must also remove the pool-stream events:
`domain/tests/integration/alert/{cycle-open-derisk,close-of-cycle,alert-stream-concurrency}.spec.ts`,
`.../sms-delivery/bridge-send-row-alert-fk.spec.ts`, `.../reconciliation/{matcher,review-queue-read}.spec.ts`,
`apps/jobs/tests/{close-cycle-alert,close-cycle-alert-live,cycle-open-alert,missed-cycle-visibility-live,restoration-discipline-production-path-live,degraded-bridge-live,announcement-channel-post-live}.test.ts`,
and the matcher worker's "not live is a no-op" leg.
Also: `matcher.spec.ts`'s `resolveAlertLiveWindow` leg pins UTC ISO strings (Task 2.3 changes them on purpose);
`contribution-notify-triggers.test.ts` pins the `live` + `closed` scan (DL9 changes it on purpose); `apps/api/tests/unit/nominee-console.test.ts`;
`apps/api/tests/integration/reconciliation/upload-core.spec.ts`; `domain/tests/reconciliation/{matcher,matcher-invariants}.test.ts`; and the
`settled` leg of `sahyog-vivran.spec.ts`, which says `DRIVE_CLOSED_AT` is the latest event. **A red test here may be right.** Find the cause before changing an assertion.

Live-database tests run on **:5433**, never the shell's `DATABASE_URL` (:5432): type `env -u DATABASE_URL` for unit runs. Use a fresh Pariwar
per suite and assert membership, not global counts. `vitest -t` is a regex: parentheses in a name match nothing and report green. Call a
test "proven red" only if you ran that exact mutation.

### What this story does not do

- **No close-of-cycle message to members** (FR-19). Unbuilt and unowned before this story (`14.2-D-6`), and still so.
- **No stop for a drive whose member is found alive.** Row `6-22g`. `advanceCyclePools` must not assume a cycle's pools always share a state.
- **No change to the outcome sentence shown while a closed drive is still being checked** ("The trust met its commitment to the family").
  Ruled copy; it may change from one ruled sentence to the other when late payments land.
- **No member screen changes after the close.** See the first stop.
- **No fix for one UTR used in two different cycles.** DL11 works within a cycle; the second stop owns the rest.

### Stops found on the journey (for AI-11b-11's one list)

Found by reading. The three new rows were minted by `-652` (`backlog`).

| Stop | Effect | Owner |
|---|---|---|
| A member who paid late on Day 15 cannot enter the UTR once the alert closes, nor upload a screenshot, and the My Pool card disappears | They paid and are recorded as having missed. Exists since 8.14 | Row `7-13-paying-member-after-the-close` |
| On that refusal, `pay.tsx` fetches a fresh reference and sends the **same UTR** again. If the member is in another live cycle, the old payment is attached to the new drive and uses its one reference | Wrong drive credited. **Not reproduced: reproduce first** | `7-13`, first task |
| No admin screen calls the staff statement upload | A family that stops uploading leaves its drive "Closed" for good | Row `7-14-staff-statement-upload-screen` |
| `claim.settled` has no emitter, and three readers are not ready (DL8) | The claim stays "approved" for ever | Row `7-15-claim-settled-after-its-drive` |
| A dead member stays on the donor roster and can be assigned to pools, even their own | Already recorded: `3.14a-D3`; left standing by `-584` item 3 | Existing item; the Panel's |
| Close-of-cycle message (FR-19) | Members are never told the outcome | Existing item, no owner |

### Parallel work

6.22c (`.claude/worktrees/6-22c-disqualified-nominee`) treats "until the drive opens" as "until the cycle commit" (`-649`); this story does not
change that. 11b-23 edits the public and member drive lists, and 11b-18 the drive target: agree who lands first if either starts.
Never `cd` to the main checkout from this worktree.

### References

- [Source: `_bmad-output/implementation-artifacts/epic-11b-retro-2026-12-25.md`, sections 2, 5 and 7 (AI-11b-2, AI-11b-11)]
- [Source: `_bmad-output/implementation-artifacts/8-14-close-of-cycle-emitter.md`] - the pattern and its lesson
- [Source: `.decision-log.md`, decisions `2026-09-04-192`, `-193`, `-196`, `2026-12-25-637`]
- [Source: `_bmad-output/planning-artifacts/architecture.md`, "Data flow - monthly contribution cycle (canonical)"]
- [Source: `_bmad-output/planning-artifacts/ux-design-specification.md`, "Calendar-aware close-of-cycle timing"]
- [Source: `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`, D5 and D7]
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 41 (f)]

No library is added or upgraded, so no outside documentation was needed.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-26.

### Debug Log References

**Test database.** `twt-test-pg` no longer exists, so a container `twt-712-pg` (`postgres:16.16-alpine`, CI's image) was started on :5433.
Suites that run at the same time each get their own database, cloned from the migrated one: the jobs sweeps scan across tenants and would
otherwise change another suite's rows.

**Task 0.4 baseline** (before any change): 449 + 92 + 234 + 66 + 107 tests green over the listed specs.

**Mutations actually run** (each restored afterwards):

| Mutation | Result |
|---|---|
| `advanceCyclePools` does not re-read the pool's state | RED (3 tests) |
| retry exhaustion throws the shared `PoolStreamConcurrencyError` | RED (1) |
| one attempt only, no retry | RED (2) |
| matcher runs on `live` only | RED (18, unit) |
| mismatch push sent after the close | RED (1) |
| a settled pool still gets verdicts | RED (1) |
| `statement-read` written although a verdict of the pool failed | RED (5) |
| a read statement is fetched again | RED (1) |
| the closed-cycle scan stops after one page | RED (1) |
| the confirmed UTR is not carried between the pools of one run | **SURVIVED - equivalent.** Within one run the matcher always resolves a UTR to the row that sorts first, so the entry id already decides it. The UTR rule does its work across runs. Kept, as Task 2.6 asks for it |

**AC9 - the end-to-end gate with each producer removed:**

| Removed | Result |
|---|---|
| open | RED: expected `live/live`, got `live/spawned` |
| close | RED: expected `closed/closed`, got `closed/live` |
| settle | RED: expected `settled/settled`, got `closed/closed` |
| matcher change (`live` only) | RED (both tests; the first attempt timed out under machine load and was run again) |

And with `DRIVE_CLOSED_AT` back on the latest event: RED.

**Task 8 - full checks.** Three runs, all 2026-12-26:

1. On `3043cb59c`: `lint` and `typecheck` green, then stopped during `build` for lack of memory. Not a result.
2. `ci:local` in one piece, before the rebase onto 3.17a: **two jobs red.**
   - `friction-budget`: the two public pages were touched (comments only) and no disposition was written. Written now; it names the one real
     cost, that a family may upload one more statement after the close (DL4 (c)).
   - `integration-tests`: 6 tests in 7 `apps/api` files, every error a timeout or a dropped connection. The seven files alone: 37 of 37. Read as
     the machine stalling; the cause is not proven.
   - Before it, the unit suite had one true red: Story 14.6's fence counts the writers of `events_log`, and `appendStatementRead` is a new one. It
     was read (six columns, no `occurred_at`) and the pin moved from 24 to 25.
3. On the tree rebased onto `6d443ca4a`: **every job of `ci:local` green, run in parts and not as one `pnpm ci:local`.** Lint, typecheck and build 63 of 63
   tasks; unit suites 39 of 39 tasks; the 28 root gates; both determinism runs; the accessibility scan. Live database: domain 10,647, api 4,694, jobs
   2,701, public 923, channels 468, validity-service 299, niyamavali-engine 144, events 60, queue 13. Two exceptions, each run again alone and green:
   `import-workplaces.spec.ts` timed out once (14 of 14 alone); `restoration-discipline-production-path-live` runs only on a database named `twt_dev`, so
   it was run there (3 of 3). Its guard was not overridden.

The mutations above were run before the rebase and not again after it.

**SHA map, rebase of 2026-12-26 onto `6d443ca4a`** (Story 3.17a had landed). Same subjects and the same changed lines, commit by commit; decision `-652` is
byte-identical. Conflicts: the decision log, the ledger and `friction-budget.md`, both sides kept.

| Before | After | | Before | After |
|---|---|---|---|---|
| `1730c4d2c` (`-652`) | `b594a8d80` | | `ef7d7ef86` | `5d08618cc` |
| `d1334de49` | `1a0ef0ab8` | | `3043cb59c` | `03b4373bc` |
| `49c9842ed` | `a01a36eb4` | | `ccca85e94` | `93ec00e17` |
| `8c29dd2b4` | `c2811bdb1` | | `eda156ba3` | `6f8785464` |
| `96516d5d0` | `baaedf08f` | | `457648b45` | `9d0dbf39f` |
| `d885d2683` | `f2eb88c3c` | | | |

**Code review round 1 fixes (`7b5999e7b`), 2026-12-26.** Written test first: P1, P2 and P4 were red on the old code for the review's own reasons (a
drive settled over a reversal; two confirmations for one UTR; a verdict on a settled drive).

| Mutation (each restored afterwards) | Result |
|---|---|
| settle takes no payment lock | RED (3) |
| reject / reverse take no lock | RED (2) |
| confirm takes no lock | RED (1) |
| confirm does not ask who owns the UTR | RED (1) |
| the one-UTR read ignores reversals | RED (1) |
| the matcher's last question takes no lock | RED (1) |
| ... or ignores a settled pool | RED (2) |
| the confirm arm ignores its answer | RED (2) |
| the mismatch arm ignores its answer | RED (2) |
| the mismatch push uses the state from the start of the run | RED (1) |
| a lost UTR race is an alarm | RED (1) |
| the real UTR owner is not carried to later pools | RED (1) |
| pending reminders: no check when sending | RED (4) |
| pending reminders: asked once, not per chunk | RED (1) |
| mismatch message: no check when sending | RED (2) |

**Full checks on `7b5999e7b`**, run in parts and not as one `pnpm ci:local`: lint and typecheck 42 of 42 tasks; build 21 of 21; the 35 root
gates; both determinism runs; the accessibility scan. Live database, on fresh databases: domain 10,654, api 4,695, jobs 2,712, public 923,
channels 468, validity-service 299, niyamavali-engine 144, events 60, queue 13. `restoration-discipline-production-path-live` refuses any
database not named `twt_dev`, so it ran there: 3 of 3. Unit suites: 39 of 39 tasks.

**W1, F1, F2 and W3 (`6da913284`), 2026-12-26.** Written test first: all four were red on the old code. The F1 test also showed a side effect
of P2: a member who typed someone else's number but made their own deposit was refused on that deposit.

| Mutation (each restored afterwards) | Result |
|---|---|
| W1: another pool's case counts as this one | RED (1) |
| W1: every member has a case | RED (3) |
| W1: a decided payment is no case | RED (1) |
| W1: confirm / reject not asked again when written | RED (1) |
| W1: reversal not asked again when written | RED (1) |
| W1: recover not checked | RED (1) |
| F1: the statement line is not compared | RED (1) |
| F1: the confirm records what the member typed | RED (1) |
| F2: only "check or retry" messages ask | RED (4) |
| W3: the window reads the recording time | RED (1) |
| W3: the close does not record Day 15 | RED (1) |

**Full checks on `6da913284`**, run in parts: lint and typecheck 42 of 42 tasks; build; the 35 root gates; both determinism
runs; the accessibility scan. Live database, on fresh databases: domain 10,660, api 4,699, jobs 2,717, public 923, channels 468, validity-service 299,
niyamavali-engine 144, events 60, queue 13; the restoration gate 3 of 3 on `twt_dev`. Unit suites 39 of 39 tasks **on the second run**: the first had
one timeout, in `platform-adapters` (`IdentityDocumentStorage`, 5,074 ms against a 5-second limit), while the determinism and browser runs
shared the machine. This branch does not touch that package; the file alone passes 8 of 8 in 1.3 s.

**Code review round 2 (`7aedcab22`), 2026-12-26.** The new tests were written first and failed on the old code (the settle specs partly
only because the expected counts gained `unread_statement`), except the redelivery row-lock test, the upload lock's and the
confirm re-check's, which pin guards and were proven by removing each:

| Mutation (each restored afterwards) | Result |
|---|---|
| the manual confirm does not ask again under the lock | RED (1) |
| the redelivery takes no alert-row lock | RED (1) |
| the upload takes no payment-decision lock | RED (1) |

**Full checks on `7aedcab22`'s tree**, every `ci:local` job one at a time: lint, typecheck, build; unit suites; the root gates; both
determinism runs; the accessibility scan. Live database, fresh: domain 10,681, api 4,704, jobs 2,720, public 923, channels 468,
validity-service 299, niyamavali-engine 144, events 60, queue 13; the restoration gate on `twt_dev`. Two tests failed once and passed
when their file was run alone, both in code this story does not touch: `joining-next-step.spec.ts` (3.18, counts rows in a shared table;
28 of 28 alone) and `kyc-documents.spec.ts` (3.16, a lock-wait timing leg; 30 of 30 alone). `restoration-discipline-production-path-live`
refuses any database but `twt_dev` and was run there.

**SHA map, second rebase of 2026-12-26 onto `3d99e8544`** (a CI change and a test fix had landed; BigDev: *"rebase it"*). All 24 commits replayed
with identical changes and no conflicts (`git range-diff`). Every SHA cited above and in the ledger is a "Before" one.

| Before | After | | Before | After |
|---|---|---|---|---|
| `b594a8d80` | `3941bb69d` | | `f156838a7` | `0c3dde4e1` |
| `1a0ef0ab8` | `bed8858f9` | | `7b5999e7b` | `988f70b2d` |
| `a01a36eb4` | `73820b24d` | | `9c212d1d1` | `e0668f037` |
| `c2811bdb1` | `c11442bfa` | | `23c4bf468` | `186428cbd` |
| `baaedf08f` | `2d12b10f6` | | `6da913284` | `9b74716b5` |
| `f2eb88c3c` | `95e8691e5` | | `6fb1130c3` | `e2da2be08` |
| `5d08618cc` | `83b1980f9` | | `3da97bad9` | `a5aa8da76` |
| `03b4373bc` | `57b5860f2` | | `7aedcab22` | `d437468db` |
| `93ec00e17` | `f3d800a13` | | `dd79af55d` | `98d9aaa1a` |
| `6f8785464` | `55d9b8819` | | `4911ae0d3` | `9266886cf` |
| `9d0dbf39f` | `c326a9576` | | `851ee87b4` | `103a521f4` |
| `5a23c5990` | `aac942912` | | `97c907bb8` | `f5a1ad8bc` |

### Completion Notes List

- **Task 1.** `pool/lifecycle.ts` moves a cycle's pools; `mintAndOpenAlert` and `closeCycleAlert` call it after the alert's own event. On a
  redelivery the alert row is locked and its state read again, so a close running at the same moment cannot leave a pool opened under a
  closed alert (the story did not name that race).
- **Task 2.** `resolveLivePoolByClaim` is now `resolveStatementPoolByClaim`; both upload paths choose a pool with one function. The
  worker's result field `live` became `ran`, because it is now true for a closed cycle too. A statement whose file parses to no rows is not
  marked as read, and alarms.
- **Task 3.** The keyset cursor travels as text: a JS date loses the microseconds, and the same page would come back for ever. The settle
  result has a fourth reason, `pool_not_closed`, for a pool still `spawned` or `live` under a closed alert (old development data).
- **Task 4.** A member who sent a screenshot and has no mismatch event keeps their own, dated `self_verify` row; they do not get a second,
  derived one. In the detail, a pool's transcription request no longer dates a member's case. Admin already renders a null reason.
- **Task 5.** `DRIVE_CLOSED_AT` and `DRIVE_MASKING_FROM` now answer alike and keep separate names.
- **Roster.** Row 41 (f) has a "BUILT, not landed" line; its MET line is written at landing (AC10).
- ✅ Resolved review finding [High]: **P1**, settlement and payment decisions take turns. Confirm, reject, reverse and settle each take one
  advisory lock per alert before they read (`reconciliation/payment-decision.ts`). Not the alert row's lock: closing writes to the stream
  first and the row after, so that could deadlock.
- ✅ Resolved review finding [High]: **P2**, one UTR owner, enforced when the confirmation is written. A second matcher run gives way without
  an alarm. A trustee's manual confirm answers 409 `reconciliation_review.utr_already_confirmed` until the other one is reversed.
- ✅ Resolved review finding [Medium]: **P3**, pending-match and mismatch messages check that the drive is live when they are sent, for each
  chunk of a large pool. "Confirmed" still goes out after the close.
- ✅ Resolved review finding [Medium]: **P4**, the matcher asks again, in the verdict's own transaction, whether the drive has settled. This
  covers mismatches as well, and stops a mismatch written just after another run's confirmation.
- ✅ Resolved review finding [Low]: **P5**, `closed-cycles.ts` has its DELIBERATE block and says when to re-examine it.
- **W1.** The case detail says whether a member really has a case in that pool (`memberCaseExists`), on the review list's own terms. Confirm,
  reject and recover answer 409 `no_open_case` without one. Confirm, reject and reverse ask again under the payment-decision lock.
- **F1.** One deposit, one member, checked on the number and on the statement line. A manual confirm records the line's own number; members
  still see the number they typed. The 409 code is now `payment_already_confirmed` (never released under its first name).
- **F2.** All per-drive messages (cycle open, day 5 to 14 reminders, pending match, mismatch) ask whether the drive is live when they are sent.
- **W3.** `alert.closed` carries `close_at` (additive, no migration), and the last deposit date is that day. The end-to-end test's cycles are now
  frozen on the day it runs; it used a freeze in May, which only worked while the recording time was read.
- **Found on the way.** `review-derived-case.spec.ts` (this story's) passed only once per database: a fixed `tr` under a unique index. Fixed, and
  run twice. Two older gaps, `7.12-F1` and `7.12-F2`, were recorded then and fixed in the next round.

### File List

**Source**

- `apps/api/src/modules/reconciliation-review/handlers.ts` (modified)
- `apps/api/src/modules/reconciliation/routes.ts` (modified)
- `apps/jobs/src/boot.ts` (modified)
- `apps/jobs/src/matcher/matcher-worker.ts` (modified)
- `apps/jobs/src/scheduler/close-cycle-alert.ts` (modified)
- `apps/jobs/src/scheduler/closed-cycles.ts` (new)
- `apps/jobs/src/scheduler/contribution-notify-triggers.ts` (modified)
- `apps/jobs/src/scheduler/settle-cycle.ts` (new)
- `apps/public/src/pages/sahyog-vivran/[driveToken].astro` (modified)
- `apps/public/src/pages/sahyog.astro` (modified)
- `packages/domain/src/alert/events.ts` (modified)
- `packages/domain/src/alert/index.ts` (modified)
- `packages/domain/src/alert/project.ts` (modified)
- `packages/domain/src/alert/read.ts` (modified)
- `packages/domain/src/alert/settle.ts` (new)
- `packages/domain/src/alert/state.ts` (modified)
- `packages/domain/src/claim/nominee-bank-masking.ts` (modified)
- `packages/domain/src/memorial/resolve.ts` (modified)
- `packages/domain/src/nominee-console/read.ts` (modified)
- `packages/domain/src/pool/errors.ts` (modified)
- `packages/domain/src/pool/events.ts` (modified)
- `packages/domain/src/pool/index.ts` (modified)
- `packages/domain/src/pool/lifecycle.ts` (new)
- `packages/domain/src/pool/public-read.ts` (modified)
- `packages/domain/src/pool/sahyog-vivran-read.ts` (modified)
- `packages/domain/src/pool/state.ts` (modified)
- `packages/domain/src/reconciliation/events.ts` (modified)
- `packages/domain/src/reconciliation/index.ts` (modified)
- `packages/domain/src/reconciliation/matcher-reads.ts` (modified)
- `packages/domain/src/reconciliation/matcher-write.ts` (modified)
- `packages/domain/src/reconciliation/matcher.ts` (modified)
- `packages/domain/src/reconciliation/payment-decision.ts` (new)
- `packages/domain/src/reconciliation/read.ts` (modified)
- `packages/domain/src/reconciliation/reconciliation-review-read.ts` (modified)
- `packages/domain/src/reconciliation/reconciliation-review-write.ts` (modified)
- `packages/domain/src/reconciliation/settlement-read.ts` (new)
- `packages/domain/src/reconciliation/statement-read-write.ts` (new)
- `packages/domain/src/schema/alerts.ts` (modified)
- `packages/domain/src/schema/pools.ts` (modified)
- `packages/events/src/registry.ts` (modified)
- `packages/queue/src/index.ts` (modified)

**Tests**

- `apps/api/tests/integration/public-pages/in-memoriam.spec.ts` (modified)
- `apps/api/tests/integration/public-pages/sahyog-vivran.spec.ts` (modified)
- `apps/api/tests/integration/reconciliation/_staff.ts` (new)
- `apps/api/tests/integration/reconciliation/review-decision-guards.spec.ts` (new)
- `apps/api/tests/integration/reconciliation/review-derived-case.spec.ts` (new)
- `apps/api/tests/integration/reconciliation/upload-core.spec.ts` (modified)
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts` (modified)
- `apps/jobs/tests/close-cycle-alert-live.test.ts` (modified)
- `apps/jobs/tests/contribution-notify-triggers.test.ts` (modified)
- `apps/jobs/tests/matcher-races-live.test.ts` (new)
- `apps/jobs/tests/pool-cohort-seed.ts` (modified)
- `apps/jobs/tests/pool-lifecycle-live.test.ts` (new)
- `apps/jobs/tests/reconciliation-match.test.ts` (modified)
- `apps/jobs/tests/settle-cycle.test.ts` (new)
- `packages/domain/tests/integration/alert/alert-stream-concurrency.spec.ts` (modified)
- `packages/domain/tests/integration/alert/close-of-cycle.spec.ts` (modified)
- `packages/domain/tests/integration/alert/payment-decision-races.spec.ts` (new)
- `packages/domain/tests/integration/alert/settle-cycle.spec.ts` (new)
- `packages/domain/tests/integration/pool/_cycle-fixture.ts` (new)
- `packages/domain/tests/integration/pool/cycle-lifecycle-concurrency.spec.ts` (new)
- `packages/domain/tests/integration/pool/cycle-lifecycle.spec.ts` (new)
- `packages/domain/tests/integration/reconciliation/matcher.spec.ts` (modified)
- `packages/domain/tests/integration/reconciliation/review-queue-read.spec.ts` (modified)
- `packages/domain/tests/integration/reconciliation/statement-pool.spec.ts` (new)
- `packages/domain/tests/reconciliation/matcher.test.ts` (modified)
- `packages/domain/tests/reconciliation/payment-resolution.test.ts` (new)

**Records and docs**

- `.decision-log.md` (modified)
- `_bmad-output/implementation-artifacts/7-12-pool-open-close-and-settle-producers.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md` (modified)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modified)
- `_bmad-output/planning-artifacts/epics.md` (modified)
- `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md` (modified)
- `docs/launch-gate-inventory/inventory-roster.md` (modified)
- `friction-budget.md` (modified)

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-26 | v1.0 | Created by `bmad-create-story 7-12` at `a4e6ae200`. DL1-DL9 proposed, not answered. Nothing was run; findings are from reading. |
| 2026-12-26 | v1.1 | Validated; 15 findings applied (BigDev: "all"). DL4 (c) and (d) changed; DL9 widened; DL10-DL12 and F10-F12 added; AC3-AC6, AC8, AC9 and Tasks 0-4 follow. Fast-forwarded to `492dbdba7`. F10 was run on the built matcher; everything else is from reading. |
| 2026-12-26 | v1.2 | DL1-DL12 answered, all as recommended (`2026-12-26-652`); three rows minted; Tasks 0.2 and 0.3 done. |
| 2026-12-26 | v2.0 | Tasks 1-7 built via `bmad-dev-story 7-12`; rebased onto `9b45ca74b`. Task 8 open: the full `ci:local` has not finished. |
| 2026-12-26 | v2.1 | Task 8 done; row in-progress -> review. Rebased onto `6d443ca4a` (SHA map above). Two gaps the full run found are fixed: the 14.6 writers fence and the friction-budget disposition. Not pushed; no code review yet. |
| 2026-12-26 | v2.2 | Code review round 1: 0 decisions, 5 patches left as action items by BigDev option 2, 3 pre-existing deferrals, 0 dismissed. P1-P5 remain unchecked; 0 implementation fixes. 372 focused tests passed; the settlement/reversal and duplicate-UTR races reproduced against PostgreSQL. Story and sprint row review -> in-progress. Records only; not pushed. |
| 2026-12-26 | v2.3 | Addressed code review findings: 5 items resolved (P1-P5, `7b5999e7b`); 15 mutations run, all RED; every `ci:local` job green, run in parts. W1-W3 still deferred; `7.12-F1` and `7.12-F2` recorded. Row in-progress -> review. Not pushed. |
| 2026-12-26 | v2.5 | Code review round 2 over the whole branch: 5 questions answered by BigDev (all as recommended; `-652` second dated line), 15 patches applied (`7aedcab22`), the fix diff reviewed twice until only Low items remained; 3 older items deferred, plus `7.12-CR2-W4`. Row stays `review`. Not pushed. |
| 2026-12-26 | v2.6 | LANDED on `main` by fast-forward (PR #422, `3d99e8544..17df321b8`): `ci.yml` 52 / 52 on the PR tip and on `main`'s own run 51916590722. Row `review` -> `done`; roster Row 41 (f) MET. The "Not pushed" notes above are of their own dates. |
| 2026-12-26 | v2.4 | W1, F1, F2 and W3 fixed (`6da913284`; decision `-652`, dated line); 11 mutations run, all RED; every `ci:local` job green, run in parts, one unit timeout re-run. Only W2 stays deferred. Row stays `review`. Not pushed. |
