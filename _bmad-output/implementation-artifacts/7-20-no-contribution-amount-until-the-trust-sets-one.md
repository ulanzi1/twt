---
baseline_commit: 1637c7a11
---

# Story 7.20: No contribution amount until the Trust sets one `[CORRECTIVE]`

Status: done

<!--
v1.0 (2026-12-28) - CREATED by bmad-create-story 7-20 at 1637c7a11 (= origin/main, fetched), worktree .claude/worktrees/7-20-no-contribution-amount,
branch story/7-20-no-contribution-amount-until-the-trust-sets-one. The branch has no upstream: push the first time with an explicit refspec.
No node_modules yet: run `pnpm install` in the worktree first. NOT validated.

v1.1 (2026-12-28) - DL1-DL5 ANSWERED by BigDev ("yes to all"), all A: Decision 2026-12-28-696, committed alone. Still not validated.

v1.2 (2026-12-28) - VALIDATED (bmad-create-story validate 7-20): 14 findings, all applied (BigDev: "all"). Decision 2026-12-28-697 (the link, W10, W11).
Checked by reading at 1637c7a11 plus two small runs: the disaster-mode gate's own scanner on the planned imports, and the real amount functions in a
rolled-back transaction. No test suite was run.

NUMBERS: migration: ONE, a GRANT only (Task 5.0), >= 0263 because 7.17 holds 0262 | permission key: none | feature flag: none | ADR: none | roster row: none.
Decision ids: 2026-12-28-696, -697 (re-check on any rebase; 7.17 holds -690 to -695).

No test suite was run for this story. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As a **trustee**,
I want a new Pariwar to start with no contribution amount instead of a hidden ₹500,
so that members are only ever asked for an amount the Trust chose.

## What is wrong today

1. **Creating a Pariwar writes ₹500.** `apps/api/src/modules/pariwar-provisioning/index.ts` reads `POOL_GENESIS_FIXED_AMOUNT_INR`, 500 when unset, and
   stores it with `seedGenesisFixedAmount`. Nobody is told. No deployment file in the repository sets the value.
2. **Taking the default away alone would make things worse.** Approving a drive (`commitCycleFreeze`) never looks at the amount. The claims would become
   `approved`, and the spawn job would then fail each time it is retried (`PoolFixedAmountNotConfiguredError`). The family is told yes and no drive opens.
3. **There is no way to set a first amount that starts at once.** ⚠ *Found while writing this story; the epic only implies it.* The normal route
   refuses any date less than 90 days away, even when there is nothing to change (`scheduleStandardChange` → `meetsNoticeFloor`). The emergency route needs an
   emailed or texted code that is not delivered in production (deferral R4), and it is not meant for this. A new Pariwar would wait 90 days for its first drive.
4. **Nothing in the console leads to the amount page.** `/p/$pariwarId/pool-fixed-amount` is in the router, and no link points to it.

All four must be fixed together. Removing the default without 2 and 3 is a regression.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-26-670`** (author-commit, BigDev), items 1 to 4: *"No default. A Pariwar is created without an amount."* · *"The check comes before the drive is
  approved. With no amount set, approving the drive is refused in plain words."* · *"The first amount is not a change. It replaces nothing, so the 90 days'
  notice (`-124` cl.1) has nothing to run from, and it can start at once."* · *"The missing amount is shown to staff from the day the Pariwar is created, not
  only when a family is waiting."* Its accepted cost: *"if a claim is ready before any amount is set, that family's drive waits until it is."*
- **`2026-08-16-124`** (Trustee-ratified) cl.1 and cl.8: 90 days for a change; the emergency change stays. Neither moves.
- **`2026-12-27-673`** (Trustee-ratified): two trustees decide the amount, the first one included. **Row `7-21` builds that, not this story.** Until then the
  people who hold `pool.fixed_amount_set` today (Pariwar Admin, Trustee Panel, Super Admin) set the first amount alone. ⚠ Each needs a role **in that Pariwar**: see
  "Who can open the amount page".
- **`2026-12-26-668`** (author-commit): a stale save is refused and a retry is not a second change. The new first-amount act follows both rules.

The Panel was told of items 1 and 3 in the poll note of 2026-12-26 and no objection was relayed. **No new Panel question:** nothing here changes what the
Trust owes, discloses, or who may decide.

## Decisions for BigDev - ANSWERED 2026-12-28, all A (`2026-12-28-696`)

| # | Question | A (recommended) | B |
|---|---|---|---|
| DL1 | When does a first amount start? | **At once, always.** No date to fill in. *Cost:* it cannot be prepared for a later day. | The person may also choose a later date. *Cost:* one more field, and a Pariwar can look "set" while drives are still refused. |
| DL2 | What protects against a wrong first amount (₹3100 for ₹310)? | **A second press:** the page repeats the amount and says a later change takes 90 days. *Cost:* one extra click; a mistake confirmed anyway still takes 90 days, or the emergency route, to correct. | Nothing extra. *Cost:* one slip decides what the first members are asked for. (Letting a first amount be corrected at once would loosen the Panel's 90 days, so it is the Panel's to decide, and is not offered here.) |
| DL3 | Where is the missing amount shown? | **A line at the top of every console page**, naming the Pariwar, to people who can set the amount or approve drives, with a link to the amount page. It follows the disaster-window line. *Cost:* one small read per console page. | Only on the drive approval page and the amount page. *Cost:* nobody sees it until they open one of those, which `-670` item 4 wanted to avoid. |
| DL4 | Is approval refused even when no claim is waiting? | **Yes, always,** while there is no amount. *Cost:* none known; such an approval does nothing today. | Only when a claim would be approved. *Cost:* a second path to build and test. |
| DL5 | The staff words W1 to W9 below, English only | As written | BigDev's changes |

### Staff words (DL5) - approved, use them exactly

| # | Where | Words |
|---|---|---|
| W1 | Approval refused | *"No contribution amount is set for this Pariwar yet, so no drive can be approved. Nothing was approved and the claims stay as they are. Set the amount first, then approve again."* |
| W2 | Line on every page | *"{Pariwar name} has no contribution amount yet. No drive can be approved until one is set."* Link: *"Open the contribution amount page"* |
| W3 | That line could not be read | *"We could not check whether a Pariwar has no contribution amount. Reload the page."* |
| W4 | Amount page, nothing set | *"No contribution amount is set. No drive can be approved until one is."* |
| W5 | Heading, field and hint of the first-amount form | *"Set the first amount"* · *"Amount for each drive (₹, whole rupees)"* · *"It starts at once, because it replaces nothing. Any later change needs 90 days' notice."* |
| W6 | Button | *"Set the amount"* |
| W7 | Second press | *"Set ₹{amount} as the contribution amount? It starts at once. Changing it later takes 90 days' notice."* Buttons: *"Yes, set ₹{amount}"* · *"Go back"* |
| W8 | Saved | *"The contribution amount is now ₹{amount}."* |
| W9 | Link in the top menu | *"Contribution amount"* |
| W10 | Line on every page, instead of the link, when the reader cannot open the page (`-697`) | *"Someone with a role in this Pariwar who may set the amount must do it."* |
| W11 | More than 20 Pariwars without an amount (`-697`) | *"…and {N} more."* If the list itself was cut off: *"…and at least {N} more."* |

A stale save, a save in progress and a lost connection reuse the approved words of `-668` item 2 (`fixedAmount.save.*`).

## Policy meaning (AI-10-1)

This story adds a condition to approving a drive, so it touches when a family is helped. In a family's terms: **"Your drive cannot open until the Trust has set
the amount each member is asked for."** Checked against the draft Niyamavali §4.2 in `2026-12-26-670`: it says the Board sets the amount and says nothing about a
drive with none set, so nothing contradicts it. It is a wait, never a refusal of the claim. The claim stays `state_trustee_approved`.

## Acceptance Criteria

1. **No default.** Creating a Pariwar writes no row in `pool_fixed_amount_schedule`. `POOL_GENESIS_FIXED_AMOUNT_INR` is read nowhere, and setting it to anything,
   a bad value included, changes nothing.
2. **Approval is refused before anything is recorded.** With no amount in force at the approval's own instant, `commitCycleFreeze` refuses: no claim changes state,
   no `cycle_freeze_commits` row, no `phase='commit'` row, no spawn job. The API answers 409 `cycle_freeze.contribution_amount_not_set` with W1, and one
   `admin_cycle_freeze.rejected` audit event carries `reason: 'contribution_amount_not_set'` (the stored row keeps only a hash of it, as for every reason). The page shows W1
   without a raw code.
3. **The check and the spawn agree.** The check resolves the amount at the same `at` that is stored as `committed_at`, which is the instant the spawn job reads. An
   approval that passes never produces a spawn that finds no amount.
4. **A repeated approval still replays.** An approval already recorded, sent again with the same `commit_id`, returns its recorded result and is never refused by the new check.
5. **After a refusal, the same page can approve.** Once the amount is set, pressing again (same `commit_id`) approves the waiting claims and the drives open at that amount.
6. **A first amount starts at once.** With no amount in force, a holder of `pool.fixed_amount_set` sets one by giving only the amount. It is in force from the database's clock,
   not the browser's or the app server's. The other limits hold: whole rupees, above 0, at most 1 crore.
7. **It cannot be used as a change.** With an amount in force, the first-amount act is refused with 409 `pool.fixed_amount_version_conflict` and writes nothing. The 90 days
   and the emergency rules are unchanged, tests included. Any change scheduled ahead that has not started is closed by the first amount, however many there are: the first amount
   stays in force until somebody changes it.
8. **Two people at once, or one person twice.** Two first amounts sent together: exactly one is stored and the other gets the 409. The same `Idempotency-Key` sent again gives
   the first answer, with no second row, audit line or notification. The person who was refused still reads why after the page has reloaded and the form is gone.
9. **The audit line says it was the first.** Its own event type, `admin_pool_fixed_amount.first`, readable in the stored row's `action`. A refusal writes `admin_pool_fixed_amount.rejected` with
   `action: 'first'`.
10. **Shown from the first day (DL3 A).** A signed-in admin sees W2 for each Pariwar without an amount in force where they hold `pool.fixed_amount_set` or `cycle.freeze`; a
    global holder sees every such Pariwar. Everyone else gets an empty list, not a 403, and no denial line. It appears right after a Pariwar is created and goes right after
    the amount is set, without a manual reload. A failed read shows W3, never silence. The link is shown only for a Pariwar whose amount page the reader can open; otherwise W10.
11. **The amount page fits an empty Pariwar.** With no amount in force it shows W4 and the first-amount form with its second press (DL2 A), and hides the standard and
    emergency forms. It never says that an "amount above stays in force" when there is none. With one in force it is as today. The top menu links to it inside a Pariwar (W9).
12. **Nothing else moves.** Pariwars that already have an amount behave exactly as before, and migrations `0075` to `0077` are not edited.

## Tasks / Subtasks

- [x] **Task 0: before code**
  - [x] 0.1 `git fetch`; read again what 7.17 has landed (see "Shared with 7.17"). `pnpm install`.
  - [x] 0.2 DL1 to DL5 answered, all A, and recorded as `2026-12-28-696`, committed alone.
  - [x] 0.3 Do the two items in "Check first".
- [x] **Task 1: the domain (AC 6, 7, 8)** in `packages/domain/src/pool/fixed-amount.ts`
  - [x] 1.1 Add `setFirstFixedAmount(db, { pariwarId, expectedVersion, fixedAmount, actorId })`: `assertPositiveAmount`; `lockAndAssertExpectedVersion`; read **one**
        `clock_timestamp()` after the lock (a small local read in this file: importing `readClockNow` from `disaster-window/` fails the `disaster-mode-invariant` gate); if `resolveEffectiveFixedAmountRow` at that instant finds a row, throw `PoolFixedAmountVersionConflictError`; otherwise close what is scheduled ahead (1.2) and call `insertNewHead`
        with that instant and `changeType: 'standard'`.
  - [x] 1.2 The condition is "nothing **in force**", not "no rows". An amount scheduled ahead by API on an empty Pariwar would otherwise lock it out until that date.
        ⚠ `closeOpenHead` closes only the open one. With two scheduled ahead the earlier one survives and later takes over (seen in a run: ₹700 from day 95 and ₹900 from
        day 125, then ₹310 now; day 96 gave ₹700, day 126 gave ₹310). So first set `effective_until = effective_from` on **every** row of the Pariwar that starts after
        that instant and is not already closed that way. Do it here, not in `closeOpenHead`, which the other two acts share.
  - [x] 1.3 Leave `scheduleStandardChange` and `applyEmergencyOverride` alone. Do not add an "if none, skip the 90 days" branch to either.
  - [x] 1.4 Delete `seedGenesisFixedAmount` (no caller is left after Task 2) and move `pool-fixed-amount-concurrency.spec.ts` to `setFirstFixedAmount`. Correct the comments that
        say an amount always exists: `errors.ts` (`PoolFixedAmountNotConfiguredError`) and `apps/jobs/src/cycle-spawn.ts`, whose alarm text also sends the operator to migration 0076.
        Two more comments only name the deleted function: `cycle-calendar/read.ts` and `apps/jobs/tests/pool-cohort-seed.ts`.
- [x] **Task 2: creating a Pariwar (AC 1)** in `apps/api/src/modules/pariwar-provisioning/index.ts`
  - [x] 2.1 Remove the constant, its range check, the seed call and the unused `poolDomain` import. The passport write and its transaction stay as they are.
- [x] **Task 3: approving a drive (AC 2, 3, 4, 5)**
  - [x] 3.1 In `commitCycleFreeze` (`packages/domain/src/claim/state-trustee-decision-persist.ts`), directly after `at` is read and **before** the disaster-window read: call
        `assertDriveAmountSet(db, input.pariwarId, at)`. It must come **after** the replay return (AC 4).
  - [x] 3.1a Put that function in a new file, `packages/domain/src/claim/drive-amount-set.ts`: if `resolveEffectiveFixedAmountRow(db, pariwarId, at)` is null, throw the existing
        `PoolFixedAmountNotConfiguredError`. It only reads. ⚠ **Do not import `pool/fixed-amount` into `state-trustee-decision-persist.ts`:** the `disaster-mode-invariant` gate, leg (iv), bans it there
        and fails CI. The separate file passes (both tried on the gate's own scanner). Do not change the gate's lists. Add a dated line to `scripts/disaster-mode-invariant/README.md`, where it says leg (iv) is
        not transitive: this helper, why it exists, and that the check is the same with or without a disaster window.
  - [x] 3.1b In that file import from `../pool/fixed-amount.js`, not `../pool/index.js`: other `pool/` files import from `claim/`, and the index would make a runtime cycle.
  - [x] 3.2 Keep the throw in `planCycleSpawn` as the last line of defence.
  - [x] 3.3 In `claims.cycle-freeze.handlers.ts`: map it in `translateCycleFreezeError` to the 409 of AC 2, and add the reason to `postCommit`'s rejected audit line.
  - [x] 3.4 In `CycleFreezePage.tsx` `errorMessage`: show the server's words for this code, as for `cycle_freeze.disaster_budget_used`. On this refusal also refresh the line of Task 5.
- [x] **Task 4: setting the first amount (AC 6 to 9)**
  - [x] 4.1 Contract in `packages/contracts/src/pools/fixed-amount.ts`: `PoolFixedAmountFirstRequest` = `{ expected_version, fixed_amount }`, `.strict()`, same rules as its siblings, no date. Response: `PoolFixedAmountScheduleResponse`.
  - [x] 4.2 `POST /api/v1/p/:pariwarId/admin/pool-fixed-amount/first`, with `[adminSession, scope, requireSet]` written out in the route (a gate reads that array as text). No step-up: production cannot deliver the code yet (R4).
  - [x] 4.3 Handler `postFirst`, shaped like `postSchedule`: key check, `contextOf`, `once(…, 'first', …)`, audit after the commit, then the hook with cadence `queued`, as for a normal change. Extend `once`'s route type.
  - [x] 4.4 Add `admin_pool_fixed_amount.first` to `AuthAuditEventType` (`audit-sink.ts`, with its comment line) and to the list in `apps/api/tests/unit/audit-log-sink.test.ts`. ⚠ `context` is stored only
        as a hash, so a flag inside it could never be read back.
- [x] **Task 5: the line on every page (AC 10)**
  - [x] 5.0 Migration, written by hand (no `db:generate`), with its `_journal.json` entry (its `when` must be later than every earlier one: see "Shared with 7.17"): `GRANT SELECT` on `pariwar_passport` and `pool_fixed_amount_schedule` to `twt_service`. Nothing else in it.
  - [x] 5.1 Domain read `listPariwarsWithoutFixedAmount(db, 'all' | { pariwarIds }, at, limit)`: `pariwar_passport` rows with no schedule row in force at `at` (exclusive end, as in `resolveEffectiveFixedAmountRow`); returns id and English display name, ordered by id, limited through `clampLimit`, with `truncated`.
  - [x] 5.1a Contract, beside the others in `packages/contracts/src/pools/fixed-amount.ts`, all `.strict()`: `PoolFixedAmountMissingQuery` = `{ limit? }` (1 to 500) and
        `PoolFixedAmountMissingListResponse` = `{ items: [{ pariwar_id, display_name, can_open }], limit, truncated }`. The amount types are not in `emit-openapi.ts` today; add none.
  - [x] 5.2 `GET /api/v1/admin/pool-fixed-amount/missing`, `[adminSession]` only. Copy the shape and the reasoning comment of `disaster-window/handlers.ts` `active`: the grant check inside the handler is the boundary, and the Pariwar set is bound explicitly.
        ⚠ **One thing not to copy:** `active` passes `new Date()`. The first amount starts on the **database's** clock, so an app clock slightly behind would still list the Pariwar right after the save, and nothing
        reads again. Take `at` from `poolDomain.readDbNow(deps.serviceDb)`.
  - [x] 5.2a `can_open` is true only if one of the reader's grants **whose `pariwarId` is that Pariwar** gives `pool.fixed_amount_set` there. A global grant held in another Pariwar does not count (see "Who can open the
        amount page"). It decides what is shown; the page's own checks stay the boundary.
  - [x] 5.3 `MissingAmountBanner` in `apps/admin/src/modules/pool-fixed-amount/`, mounted once in `RootLayout` beside `DisasterWindowBanner`, with the same `sessionLive` and `actorId`. The `role="status"` element is always mounted while signed in; the admin's id is in the query key; at most 20 rows, then W11 (N = `items.length` minus 20; the second form when `truncated`). The link when `can_open`, otherwise W10.
  - [x] 5.4 Refresh it after `useAddPariwar` and after a first, standard or emergency save. Remove it on sign-out, as `activeDisasterWindowsKey` is. ⚠ Do not wait for this refresh
        (`void`, not returned): `fixedAmountWriteOptions` returns its refetch, and a slow line would keep the save pending.
- [x] **Task 6: the amount page (AC 11)** in `FixedAmountPage.tsx`, `i18n-en.ts`, `RootLayout.tsx`
  - [x] 6.1 With `effective_amount === null`: W4 (it replaces "No effective amount configured…") and the first-amount form, without the other two. Hide the "Scheduled" section unless
        `upcoming` is set: its empty text says *"The amount above stays in force until one is."* Keep the history. Reuse `attemptKey`, `sameAttemptBody`, `noteAttemptOutcome`, `useSeenVersion` and `saveErrorMessage`; do not write a second version of any of them.
  - [x] 6.2 The second press sends the amount shown in W7. Editing the field after W7 appears takes W7 away.
  - [x] 6.3 ⚠ On success the view reloads and the form disappears with it. W8 must sit in a `role="status"` element that stays on the page, and focus must not fall to the page body.
  - [x] 6.3a ⚠ **The refusal has the same problem.** On a 409 the hook reloads the view, an amount is now in force, and the form goes with any message inside it; the person could take the other amount for their own.
        Keep the conflict message in a `role="alert"` **outside** the form, so it survives the reload. If the view shows somebody else's amount while this person was still typing, show the same words
        (`fixedAmount.save.versionConflict`): what they typed is gone, so "what you typed is still here" would be untrue. A "no connection" or "still saving" message is dropped once an amount is in force.
        ⚠ **Amended 2026-12-28 (code review, BigDev):** they are dropped only when the amount in force is the one this person sent, or their save is in the schedule. Otherwise the refused-save words are shown.
  - [x] 6.4 Add the W9 link, only inside a Pariwar. It is not gated in the browser; the server's 403 is the boundary, as for its neighbours.
- [x] **Task 7: tests** (see "Building the tests"), then `turbo lint`, `turbo typecheck`, `turbo test`, the microcopy checks, and one full `ci:local` at the end.
- [x] **Task 8: a browser pass** with seeded data: create a Pariwar → the line appears, with W10 → give an account a role there (`scripts/provision-admin.ts`, `ADMIN_PARIWAR_ID`) → the link appears → approval refused with W1 → set the first amount → the line goes → the same approval passes and the drive opens at that amount.
- [x] **Task 9: records.** Close `11b.24-N1` in `deferred-work.md`; add a dated line to `epics.md` Story 7.20 for the first-amount act; update the sprint row and the ledger.

### Review Findings

Code review 2026-12-28 (`bmad-code-review 7.20`): three read-only reviewers over the code diff `121023b2f...16a1801d0`. Findings checked by reading the code; no test was run.

- [x] [Review][Patch] (low) A lost answer, then somebody else's amount: nothing is said. If this person's save gets no answer and was not stored, and another person sets a different amount, the reload takes the form and the "we do not know whether your change was saved" message away together. **Decided by BigDev, 2026-12-28:** show the approved refused-save words (`fixedAmount.save.versionConflict`) when the amount in force differs from the amount sent. This amends Task 6.3a, which drops the message once any amount is in force; it is still dropped when the two are the same. Accepted: if the save did go through and an emergency override changed it straight after, the words are wrong [apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx:159-165]
- [x] [Review][Patch] (medium) The emergency form's default date is refused after the first amount. The amount starts on the database's clock to the millisecond; the date field holds whole minutes, so "now" falls before it (`pool.fixed_amount_emergency_backdated_before_head`). `resetEmergency()` in `onSaved` does not prevent this, and when the amount arrives by another person's save or a lost answer the form opens with the date from page load. Only an edit, or a later remount, gets past it [apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx:307-314,465-471]
- [x] [Review][Patch] (low) With no amount in force and one scheduled ahead, the "Scheduled" section says pools still take "the current amount". There is none (AC 11) [apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx:492]
- [x] [Review][Patch] (low) With more than 20 Pariwars lacking an amount, the only one the reader can open may fall into "and N more", because the rows are ordered by id. Show `can_open` rows first [apps/admin/src/modules/pool-fixed-amount/MissingAmountBanner.tsx:32]
- [x] [Review][Patch] (low) `formHadFocus` is never cleared, so focus is pulled to the message area after the person has left the form, when somebody else's amount loads [apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx:121-126,174-176]
- [x] [Review][Patch] (low) No test fails reliably if the first amount is timed by the app server's clock (AC 6): both clock reads in the test share the host clock, and the slow-clock API test skews only after the save [packages/domain/tests/integration/pool/pool-first-amount.spec.ts:49-57]
- [x] [Review][Patch] (low) The AC 4 proof in the story's test table (the replay returns 200 with the schedule row removed) exists only at the domain; no HTTP test [apps/api/tests/integration/claims/cycle-freeze.spec.ts:576]
- [x] [Review][Patch] (low) The "new Pariwar is on the line" assertion is skipped when the list is cut at 500 [apps/api/tests/integration/pariwar-provisioning.spec.ts:179]
- [x] [Review][Patch] (low) The new constant was put between `useCommitCycleFreeze` and its doc comment [apps/admin/src/api/hooks.ts:1511-1513]
- [x] [Review][Defer] (low) An emergency override closes only the row in force and the open one, so with two changes scheduled ahead the earlier one later takes over from it [packages/domain/src/pool/fixed-amount.ts:425-497] — deferred, pre-existing

**Applied 2026-12-28.** All nine patches, each with a test where one is possible. The fixes were then reviewed themselves, in two rounds:

- **Round 1 (three reviewers) found a fault in the first fix of the emergency date (medium).** It moved an untouched date whenever the amount in force changed, so an override could be recorded hours back, and a retry after a lost answer could become a new change. **Replaced:** the date is now set only when the two change forms come onto the page, to "now" or the next whole minute of the amount in force, whichever is later.
- Also from round 1: a save that did land is never called refused (the schedule is checked); a person who has left the form keeps their focus; the new-Pariwar test no longer skips at 500 (a reader whose only role is there); the replay test has a control; four tests made able to fail.
- **Round 2 (edge cases only): nothing above low.** One case closed at once (a lost answer, then a retry failing another way). Its other two points were closed next (BigDev: "address the open items"): (a) a version conflict answering a retry of a save that had landed is no longer called refused; (b) an untouched emergency date now follows the amount in force forwards, to "now" or its first whole minute, never while a save runs or after a lost answer. **This replaces "set only when the forms come onto the page" above.** Seven deliberate breakages each fail a test.
- **Round 3 (edge cases, on those two): nothing above low. Four left as they are** (BigDev to reopen if wanted): (1) if the reload after that conflict is slow or fails, "not saved" can show for a save that landed; (2) after a step-up prompt, "Verify & apply" can send a date that moved forward while the code was fetched (visible on screen; the refused send saved nothing); (3) after a lost answer, a DIFFERENT change typed with the old untouched date is refused once; (4) two lost sends of different amounts with no reload between them, then the first again: only the last lost amount is remembered.
- **Accepted:** an override made within the same minute a first amount started begins at the next whole minute.

**Checked.** Admin: five files, 137 of 137, typecheck and lint. Domain `pool-first-amount` 15 of 15; API `cycle-freeze` and `pariwar-provisioning` 40 of 40, on a temporary PostgreSQL 16.16, removed afterwards; domain and API typechecks. Eighteen deliberate breakages of the fixes each fail a test (one needed a new test first; one of the earlier ones was of code since replaced). The HTTP replay test was not broken on purpose.

**Full run, 2026-12-28, on `e2ab3c4ae`** (`ci:local`, temporary PostgreSQL 16.16, removed afterwards). 42 of 43 jobs green in the one run, with `integration-tests` (API 4,954 passed, 2 skipped; domain 11,108, 1 skipped; jobs 2,747) and `a11y-axe`. Red: `test (unit)`, three time limits in `@twt/bank-parsers` (code this story does not touch), which stopped `turbo` before every package had run. Run again: that package alone, 301 of 301; all the others with `--continue`, 38 of 38 tasks green (admin 3,624, mobile 4,103, contracts 2,125).

**Browser pass of the fixes**, headless Chromium, Vite dev server, two signed-in people: 10 of 10. Saved: focus on the message (Chrome had moved it to the body while the button was disabled), and the emergency date not before the first amount. Moved to the menu during a save: focus stays. Clicked plain text, then another's amount: focus not pulled, no message. Lost answer then another amount: the refused-save words, focused. Lost answer with the save stored, with and without a refused retry: no "not saved". *Faults were injected* (dropped answers; the retry's 409 was made up). *Not shown:* Safari or Firefox, a screen reader, a production build.

Dismissed (7): a first amount closing what was scheduled ahead (AC 7 orders it; the state needs a direct API call); Pariwars already at ₹500 keeping it (AC 12); `getView` on the app clock (it reads the database's); one Pariwar's saved amount showing on another (the route is keyed by `pariwarId`); the first press accepting an amount over 1 crore (the server refuses, as for the two older forms); the removed seed function and readers that now find no amount (no caller is left, and the other reader handles none); the line's `aria-label` on an empty status region (the disaster-window line's pattern).

**Rebased again 2026-12-28 onto `main` `3a052c18c`** (11b.18's open items landed, PRs #434 and #435); conflicts in the decision log and the ledger only. 11b.18 had since given the two amount writes a step the first-amount route lacked, and Git merged it without adding it there: the request's own transaction is ended before the write. Without it a saved first amount answered **500** when every connection broke at its COMMIT (the new `first` leg of `lost-commit-answer.spec.ts`, seen failing before the fix). Added. **Checked:** web API 159 of 159 and domain 47 of 47 on the touched specs, typecheck and lint 42 of 42 tasks, OpenAPI determinism, every unit test (39 of 39 tasks). The full integration run is left to GitHub's CI on the pull request; the browser pass was not repeated. Ids in the table below moved once more:

| Before this rebase | After | Commit |
|---|---|---|
| `6811a25e8` | `2270fedc2` | decision(2026-12-28-696): story 7.20 |
| `5ae116265` | `8e3f9b845` | records(7.20): story created, v1.1 |
| `dd8ff36ed` | `b34dafcf5` | decision(2026-12-28-697): story 7.20 |
| `ebfd0d684` | `173e59b8b` | records(7.20): story validated, v1.2 |
| `2760f3c03` | `96aebff5b` | feat(7.20): no contribution amount until the Trust sets one |
| `ca2464e03` | `7de60c19e` | fix(7.20): two type errors; records |
| `dfcc4b291` | `3266bfdc9` | test(7.20): the focus checks after a refusal can fail |
| `10ba7670a` | `d2ff2cf02` | docs(7.20): the jobs boot comment no longer says an amount i |
| `ac8f2ec34` | `feb1a50dc` | records(7.20): built |
| `7e304b12f` | `7529a7bf0` | records(7.20): row in-progress -> review; ledger 2026-12-28p |
| `f249825a5` | `c68be2713` | fix(7.20): code review |
| `6918e3ce3` | `83db7fdb5` | records(7.20): code review |
| `06075740c` | `b0ae0fe5d` | fix(7.20): a retried save that landed is not called refused, |
| `1e81696f4` | `ad9f4ddad` | records(7.20): code review rounds 2 and 3 |
| `3638208eb` | `2e4730e4c` | records(7.20): code review |
| `af3ad2779` | `94d40016b` | test(7.20): a lost COMMIT answer on the first amount (rebase |
| `a4c41be4d` | `36837fe63` | records(7.20): the full run after the rebase; records only |
| `a99901b4b` | `52793e493` | records(7.20): the browser pass after the rebase |


**Rebased 2026-12-28 onto `main` `33bdfa9fc`** (11b.18 landed). Conflicts: the decision log and the ledger (every entry kept, 7.20's two byte for byte, no id renumbered; ledger letters `28p` and `28q` yield to 11b.18 and are now `28u` and `28v`), and `pool-fixed-amount/handlers.ts`. 11b.18 had changed how the amount writes commit (`2026-12-28-704` item 2), so the first-amount route now follows it: its answer is recorded in the write's own transaction, and a lost COMMIT reply is settled before anything is logged. Three tests added; the two lost-reply ones fail when the route commits the old way. A read-only review of the merge found no fault. Commit ids named above are the old ones:

**Full run after the rebase, 2026-12-28, on `af3ad2779`** (fresh temporary PostgreSQL 16.16, removed afterwards). 42 of 43 jobs green in the one run, with `integration-tests` (API 4,967 passed, 2 skipped; domain 11,085, 1 skipped; jobs 2,747) and `a11y-axe`. Red: `test (unit)`, time limits in `@twt/bank-parsers` again. Run again: that package alone 301 of 301, all the others 38 of 38 tasks green (admin 3,664, mobile 4,103, contracts 2,121). The browser pass was not repeated after the rebase: 11b.18 did not change the amount page or its hooks.

**Browser pass repeated after the rebase, 2026-12-28, on `a4c41be4d`** (the first-amount route had been rewritten, so the earlier pass no longer covered it). The admin app's **production build** behind `vite preview`, the real API, a fresh temporary PostgreSQL 16.16, two signed-in people, headless **Chromium and WebKit**: 30 of 30 (15 each). As the earlier ten, plus: saved by mouse (focus on the message); an emergency override with its date untouched, submitted with step-up and two attestors, **accepted**; and the story's journey: the line on the approval page, the approval refused in plain words, the first amount set from the line's link, the line gone without a reload, the same claim then approved. *Faults were injected* as before. *Not shown:* Firefox (it does not start on this Mac, macOS 27.3); the Safari app itself; a screen reader; creating a Pariwar and granting the role (unchanged since the first pass); the spawn job.

| Before | After | Commit |
|---|---|---|
| `7fa6c0526` | `6811a25e8` | decision(2026-12-28-696): story 7.20 |
| `c8ffd700f` | `5ae116265` | records(7.20): story created, v1.1 |
| `bd750ab72` | `dd8ff36ed` | decision(2026-12-28-697): story 7.20 |
| `f25466cb9` | `ebfd0d684` | records(7.20): story validated, v1.2 |
| `5e8358377` | `2760f3c03` | feat(7.20): no contribution amount until the Trust sets one |
| `2b0464871` | `ca2464e03` | fix(7.20): two type errors; records |
| `312bfa11e` | `dfcc4b291` | test(7.20): the focus checks after a refusal can fail |
| `fe8112428` | `10ba7670a` | docs(7.20): the jobs boot comment no longer says an amount i |
| `cfad197b9` | `ac8f2ec34` | records(7.20): built |
| `16a1801d0` | `7e304b12f` | records(7.20): row in-progress -> review; ledger 2026-12-28p |
| `d589182f5` | `f249825a5` | fix(7.20): code review |
| `91f149142` | `6918e3ce3` | records(7.20): code review |
| `8e09179fd` | `06075740c` | fix(7.20): a retried save that landed is not called refused, |
| `e2ab3c4ae` | `1e81696f4` | records(7.20): code review rounds 2 and 3 |
| `d56e7788a` | `3638208eb` | records(7.20): code review |


## Dev Notes

### Check first

1. **The line on every page needs a GRANT migration.** In production `deps.serviceDb` logs in as a role that inherits `twt_service` only (`0007`, its header). No migration grants
   `pariwar_passport` or `pool_fixed_amount_schedule` to `twt_service`; `0239` had to do exactly this for the disaster-window line. ⚠ Tests will **not** catch a missing grant: the
   development login inherits `twt_app` as well (`0002`). Search the grants once more before writing it.
2. **Does staging already hold Pariwars at ₹500?** Those rows stay (AC 12). They cannot be told apart from a chosen amount: `created_by_actor` is the real admin who created the Pariwar. If staging has any, tell BigDev; do not write a data fix.

### Who can open the amount page

A page under `/p/<pariwar>/` answers 404 `pariwar.not_found` to anyone with no `role_grants` row **in that Pariwar** (`middleware/scope-resolution`). A Super Admin's global grant is one row in one Pariwar, so it does not open the others.
Roles are given only by `scripts/provision-admin.ts`; there is no screen for it. In a Pariwar created a minute ago, the only person who sees W2 is a Super Admin who cannot open the page. Hence `can_open` and W10. Do not loosen scope resolution.

### Current state of each file, and what must survive

| File | Today | Keep |
|---|---|---|
| `pool/fixed-amount.ts` | One history per Pariwar. Windows never overlap and never leave a gap, so once an amount is in force there is always one. | The lock key `hashtext(pariwarId)`; closing the old row before inserting; the version check from 11b.24 |
| `state-trustee-decision-persist.ts` | `commitCycleFreeze`: Pariwar lock → replay check → `at` → disaster window → claims → commit row | That order. The replay return comes first |
| `claims.cycle-freeze.handlers.ts` | Refusals go through `translateCycleFreezeError` | Spawn trigger only after a clean commit |
| `pool-fixed-amount/handlers.ts` | Key first, then version; audit after the commit | A replay repeats no audit line and no hook call |
| `FixedAmountPage.tsx` | A failed **reload** keeps the forms on screen | That. Choose the form from held data, never from `view.isError` |
| `RootLayout.tsx` | One disaster line, read only while signed in | A 5xx must not make a line vanish as if all were well |

### Design notes

- **Why a separate act and not a flag on the normal change.** The two have opposite rules about notice. A shared path needs a branch that skips the 90 days, and that branch is what a later edit would get wrong. Row `7-21` lists *"a first amount, a normal change or an emergency change"* as three things too.
- **Approval racing the first amount.** If the approval runs before the first amount is committed it is refused, and pressing again works. No extra lock is needed.
- **`change_type` stays `standard`.** A third value would need an enum migration and a contract change for a fact the audit line's own event type carries. Members see no "amount changed" note on the first drive: `resolveFirstCycleUnderAmount` returns false when there is no earlier amount. Assert it.
- **After row `7-21`** Pariwar Admins lose `pool.fixed_amount_set` but keep `cycle.freeze`, so they still see W2. That is why AC 10 names both keys.

### Building the tests

⚠ **The new check breaks tests that have nothing to do with it.** These call the approval and seed no amount:

- `packages/domain/tests/integration/claim/`: `fee-bank-date-check`, `fraud-flag-approval`, `lapse-exception`, `last-refusal`, `membership-check-approval`, `nominee-finding-approval`, `nominee-finding-concurrency`, `nominee-name-check-return-loop`, `one-payment-per-death`, `one-payment-per-death-closure`, `one-payment-per-death-concurrency`, `state-trustee-cycle-freeze`, `succession`, `suspicion-refusal`
- `packages/domain/tests/integration/disaster-window/`: `ends`, `framing-reads`, `throttle`, `throttle-concurrency`, `subtractive-property` (mentions the table; check it)
- `apps/api/tests/integration/claims/`: `cycle-freeze`, `lapse-exception-routes`, `one-payment-per-death-routes`

Another breaks for a different reason: `apps/admin/tests/fixed-amount-page.test.tsx`, "no schedule yet — null is sent", fills both old forms on a Pariwar with no amount, and those forms are now hidden. Move that case to the first-amount form.

Seed an amount in each. **Never weaken the check, and never make it skippable, to get them green.** A test that expects *no* claim to be approved would now pass for the wrong reason: assert the reason too.

⚠ **Seed it without blocking other files.** Many of these share `PARIWAR_A` and run in parallel inside transactions that are rolled back. Two uncommitted rows with the same version, or two open-ended rows, make one file wait for the other, and `ends.spec.ts` takes the approval lock first, so waiting can become a deadlock (40P01 was seen in 11b.24).
Put **one** helper in `tests/integration/_helpers.ts` that inserts a **random high `version`** and a **far-future `effective_until`** (never NULL). Neither unique index can then collide, and no lock is needed. Tests of the schedule itself keep their own seeds.
The API tests cannot use that helper and they commit for real: give them a sibling, `apps/api/tests/integration/_contribution-amount-fixture.ts`, with the same row, and delete the rows by Pariwar in `afterAll`.
⚠ Inside one rolled-back transaction `now()` is the start of the transaction, which is **before** a first amount set in it: pass an explicit instant when reading it back.

| AC | Must be proven |
|---|---|
| 1 | Create through the API, with the variable unset and set to `abc`: zero schedule rows, and the server starts |
| 2 | One approved claim waiting, no amount: the 409, claim state unchanged, no commit row, trigger not called, one audit line. Control: the same with an amount approves |
| 3 | An amount starting one minute **after** `at` is refused; the approved pool's `fixed_amount` equals the amount in force at `committed_at` |
| 4 | A recorded approval in a Pariwar whose schedule row the test removed: the replay returns 200 |
| 6, 7 | In force at once; refused with an amount in force; allowed with one future row **and with two**, all closed, and the first amount is still the one in force on days after both; a short-notice standard change on an empty Pariwar is **still** refused |
| 8 | Two real connections: one row, one 409. Same key twice: one row, one audit line, one hook call. On the page: after the 409 and the reload, the refusal is still on screen |
| 9 | The **stored** audit row's `action` is `admin_pool_fixed_amount.first` |
| 10 | Pariwar holder, other Pariwar's holder, global holder, no grant; a Pariwar with a future-only row **is** listed; a failed read shows W3. One Pariwar with an amount and one without in the same read: only the second is listed. For the "all" read give the Pariwar a very low id: the list stops at 500 and a shared database may hold more |
| 10 | `can_open`: true for a holder in that Pariwar; false for a Super Admin whose only grant is in another one, who then sees W10 and no link |
| 10 | `has_table_privilege('twt_service', …, 'SELECT')` is true for both tables (the only test that can see a missing grant) |
| 11 | Second press, "Go back", edit after W7, W8 still present after the reload |

Call a test "proven" only if you broke the code it guards and saw it fail.

- **Layout tests:** about 17 files in `apps/admin/tests` render `RootLayout` or the router. A new read there calls the network in each, and a second `role="status"` breaks `getByRole('status')`. Run the whole admin suite.
- Any run without `env -u DATABASE_URL` writes to the database on :5432. Check the machine's load first; 7.17's session may be running its own tests.

### Shared with 7.17 (in review on another branch)

Both change `apps/admin/src/api/client.ts`, `api/hooks.ts` and `audit-sink.ts`, adding lines only, and both add a migration (`_journal.json` will conflict). 7.17 will probably land first: rebase, and keep both sides. No logic overlaps.

⚠ **Migrations.** 7.17 holds `0262`, `when` 1798286700000. After it, this story is `0263`, `when` 1798286760000. The migrator skips an entry whose `when` is older than one already applied. If this story lands **first**, it takes `0262` and
7.17 must take the next number **and** a later `when`; otherwise 7.17's migration is silently skipped on every database already updated. Tell 7.17's session.

### Lessons from 11b.24 (the last story on this page)

- A status element added together with its text is often not read aloud. Keep it mounted.
- The version to send is the **newest**, not the one in force.
- After a lost answer, the same change typed again must reuse its key, or it is saved twice.
- Fields stay closed while a save is in progress.

### Not in this story

- Two trustees for every amount, and refusing a Pariwar Admin or Super Admin: row `7-21`. Polls: row `7-22`.
- Changing the ₹500 of any Pariwar that already has it.
- Translating the older English text on the amount page into the copy file.
- Delivery of the admin step-up code (R4).

### References

- `epics.md` Story 7.20, 7.21 · `.decision-log.md` `2026-12-28-696`, `-697`, `2026-12-26-670`, `-668`, `2026-12-27-673`, `2026-08-16-124` · `deferred-work.md` `11b.24-N1`
- Code: `packages/domain/src/pool/fixed-amount.ts`, `pool/spawn.ts` (`planCycleSpawn`), `claim/state-trustee-decision-persist.ts` (`commitCycleFreeze`), `disaster-window/active.ts` (`listActiveDisasterWindowsPage`)
- Code: `apps/api/src/modules/pariwar-provisioning/index.ts`, `pool-fixed-amount/`, `disaster-window/handlers.ts` (`active`), `apps/jobs/src/cycle-spawn.ts`
- Code: `apps/admin/src/modules/pool-fixed-amount/`, `disaster-window/DisasterWindowBanner.tsx`, `routes/RootLayout.tsx`
- `_bmad/custom/load-bearing-invariant-checklist.md` families 2, 3, 9, 13

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 7.20`, 2026-12-28.

### Debug Log References

- **Rebase.** Onto `main` `f2c87d4a7`, after 7.17 landed and its landing CI run (52262124910) was green. Conflicts in the decision log and the ledger only; every entry kept, `-696` and `-697` byte for byte, no id renumbered.
  `baseline_commit` stays as create-story wrote it (`1637c7a11`): review the code against `f2c87d4a7`.
- **Check first, 1.** No migration granted either table to `twt_service`: confirmed, so `0263` is needed. **Check first, 2.** The repository shows no staging environment that runs (14.7a: no compute host, no state), so there is nothing to report. The
  real environment was not looked at.
- **The new check, before any test was given an amount:** 66 domain tests failed, in all 19 integration spec files that approve drives: exactly the domain files listed in "Building the tests", `subtractive-property` included.
- **A trap avoided.** `NOT EXISTS` in Drizzle prints the outer `pariwar_id` without its table, so one Pariwar with an amount would hide all others. The list uses a left join; a test reads one Pariwar with an amount and one without together.
- **Mutants: 23 of 23 caught** (8 domain, 6 API, 9 admin). One of them showed that two focus checks could not fail (the page body "contains" everything); they were corrected and then failed as they should.
- **The full run** (`ci:local`, in two lanes on a machine another session was also testing on; private PostgreSQL 16.16). Static: 41 jobs green, one red, `test (unit)`: two time limits in `@twt/bank-parsers`, code this story does not touch. `turbo` stops at a
  red package, so nine others had not finished. Run again: that package alone, 301 of 301; all the others with `--continue`, all green (admin 3,609, mobile 4,103, contracts 2,125). Integration: 20,697 passed, one failed,
  `import-workplaces.spec.ts`, a 30-second limit; alone 14 of 14, that test in 26 seconds, so it may trip again on a busy machine. Accessibility: green.
- **Browser pass** (Task 8), headless Chromium, two signed-in people, a private PostgreSQL 16.16: 29 of 29. Pariwar created in the console → the line with W10 → a role given with `scripts/provision-admin.ts` → the link → approval refused with W1 → ₹3100
  asked and corrected to ₹310 → saved, the line gone → a second tab with the old page refused, its message still there → the same approval passes → the drive opens at ₹310. *Not shown:* the spawn job itself (its two functions were called by hand), a
  production build, a screen reader.

### Completion Notes List

- Story context created 2026-12-28 (`bmad-create-story 7-20`). No code.
- **Built 2026-12-28.** A new Pariwar has no contribution amount and nothing supplies one. Approving a drive is refused in plain words before anything is recorded, at the same instant the spawn job reads. A first amount is its own act: no date, in force from the
  database's clock after the lock, refused when one is in force, and it closes every change scheduled ahead. Every console page names each Pariwar without an amount, to those who set it or approve drives. The amount page is linked from the top menu.
- **Choices inside the tasks.** (1) On the amount page the messages about the first save sit outside the form, and take the focus when the form goes. (2) If the reload after a save fails, the page counts the saved amount as in force and does not offer the form
  again. (3) After the first amount is saved the two change forms start again, so that an emergency date from before the first amount is not sent. (4) `limit` on the list is asked at its most, 500, like the disaster-window line.
- **One thing no test can show today:** that a holder of `cycle.freeze` alone sees the line. Every role that has it also has `pool.fixed_amount_set`; row `7-21` separates them and should add that test.
- **Seen, not changed (older than this story):** the console's "warn" colours (`status-warn-*`) are defined nowhere, so this line, the disaster-window line and other warnings show without a colour.
- **For whoever creates the first real Pariwar:** after creating it, give somebody a role in it (`scripts/provision-admin.ts`), and that person sets the amount. `docs/runbooks/multi-pariwar-provisioning.md` does not say so yet.

### File List

**New**

- `_bmad-output/implementation-artifacts/7-20-no-contribution-amount-until-the-trust-sets-one.md`
- `apps/admin/src/modules/pool-fixed-amount/MissingAmountBanner.tsx`
- `apps/admin/tests/first-amount-page.test.tsx`
- `apps/admin/tests/missing-amount-banner.test.tsx`
- `apps/api/tests/integration/_contribution-amount-fixture.ts`
- `apps/api/tests/integration/pool-fixed-amount/first-amount.spec.ts`
- `apps/api/tests/unit/pool-fixed-amount-lockstep.test.ts`
- `packages/domain/migrations/0263_missing-amount-service-read.sql`
- `packages/domain/src/claim/drive-amount-set.ts`
- `packages/domain/tests/integration/claim/drive-amount-set.spec.ts`
- `packages/domain/tests/integration/pool/pool-first-amount.spec.ts`

**Changed**

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx`
- `apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx`
- `apps/admin/src/modules/pool-fixed-amount/i18n-en.ts`
- `apps/admin/src/modules/pool-fixed-amount/local-datetime.ts`
- `apps/admin/src/routes/RootLayout.tsx`
- `apps/admin/tests/cycle-freeze-page.test.tsx`
- `apps/admin/tests/fixed-amount-page.test.tsx`
- `apps/admin/tests/settings-write-idempotency-header.test.ts`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`
- `apps/api/src/modules/pariwar-provisioning/index.ts`
- `apps/api/src/modules/pool-fixed-amount/handlers.ts`
- `apps/api/src/modules/pool-fixed-amount/index.ts`
- `apps/api/tests/integration/claims/cycle-freeze.spec.ts`
- `apps/api/tests/integration/claims/lapse-exception-routes.spec.ts`
- `apps/api/tests/integration/claims/one-payment-per-death-routes.spec.ts`
- `apps/api/tests/integration/pariwar-provisioning.spec.ts`
- `apps/api/tests/unit/audit-log-sink.test.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/cycle-spawn.ts`
- `apps/jobs/tests/pool-cohort-seed.ts`
- `packages/contracts/src/pools/fixed-amount.ts`
- `packages/contracts/tests/pools-fixed-amount.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/state-trustee-decision-persist.ts`
- `packages/domain/src/cycle-calendar/read.ts`
- `packages/domain/src/pool/errors.ts`
- `packages/domain/src/pool/fixed-amount.ts`
- `packages/domain/src/pool/index.ts`
- `packages/domain/tests/integration/_helpers.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts`
- `packages/domain/tests/integration/claim/fraud-flag-approval.spec.ts`
- `packages/domain/tests/integration/claim/lapse-exception.spec.ts`
- `packages/domain/tests/integration/claim/last-refusal.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-approval.spec.ts`
- `packages/domain/tests/integration/claim/nominee-finding-approval.spec.ts`
- `packages/domain/tests/integration/claim/nominee-finding-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/nominee-name-check-return-loop.spec.ts`
- `packages/domain/tests/integration/claim/one-payment-per-death-closure.spec.ts`
- `packages/domain/tests/integration/claim/one-payment-per-death-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/one-payment-per-death.spec.ts`
- `packages/domain/tests/integration/claim/state-trustee-cycle-freeze.spec.ts`
- `packages/domain/tests/integration/claim/succession.spec.ts`
- `packages/domain/tests/integration/claim/suspicion-refusal.spec.ts`
- `packages/domain/tests/integration/disaster-window/ends.spec.ts`
- `packages/domain/tests/integration/disaster-window/framing-reads.spec.ts`
- `packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts`
- `packages/domain/tests/integration/disaster-window/throttle-concurrency.spec.ts`
- `packages/domain/tests/integration/disaster-window/throttle.spec.ts`
- `packages/domain/tests/integration/pool/pool-fixed-amount-concurrency.spec.ts`
- `scripts/disaster-mode-invariant/README.md`

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-28 | 1.0 | Created. DL1 to DL5 proposed, not answered. Not validated. |
| 2026-12-28 | 1.1 | DL1 to DL5 answered, all A (`2026-12-28-696`). Not validated. |
| 2026-12-28 | 1.2 | Validated: 14 findings, all applied (`2026-12-28-697` for the link, W10 and W11). |
| 2026-12-28 | 2.0 | Built via `bmad-dev-story 7.20`: all tasks, 23 of 23 mutants caught, browser pass 29 of 29, full run as recorded above. Status: review. |
| 2026-12-28 | 2.1 | Code review: 1 decision (BigDev), 9 patches applied, 1 deferred, 7 dismissed. Task 6.3a amended. Status stays review until the full run and landing. |
| 2026-12-29 | 2.2 | LANDED on `main`: PR #436, `3a052c18c..4b7dd581b`, fast-forward, 20 commits, `scripts/land.sh 436`; `ci.yml` on the PR tip run `52352450189`, 53/53 on attempt 1; `main`'s own run `52356072126`, 53/53 on attempt 1. Row → `done`. |
