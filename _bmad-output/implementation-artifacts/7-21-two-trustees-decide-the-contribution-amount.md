---
baseline_commit: 3dc7b5ffe
---

# Story 7.21: Two trustees decide the contribution amount `[GOVERNANCE]`

Status: done

<!--
v1.0 (2026-12-29) - CREATED by bmad-create-story 7.21 at 3dc7b5ffe (= origin/main, fetched), worktree .claude/worktrees/7-21-two-trustees,
branch story/7-21-two-trustees-decide-the-contribution-amount. The branch has no upstream: push the first time with an explicit refspec.
No node_modules yet: run `pnpm install` in the worktree first.

v1.1 (2026-12-29) - DL1-DL7 ANSWERED by BigDev ("agreed"), all A: Decision 2026-12-29-707, committed alone. Still not validated.

v1.2 (2026-12-29) - VALIDATED: 11 findings, 6 of them must-fix, all applied (BigDev: "all"). Six more staff wordings: Decision 2026-12-29-708, committed alone.
Checked by reading the code. No test was run, and the trial under "What was tried" was not repeated.

NUMBERS (read 2026-12-29 on every local and fetched branch and in every worktree; read again at Task 0 and on any rebase):
decision ids: 2026-12-29-707 and -708 used, next free -709 | migration: ONE, 0264, `when` later than 1798286760000 | PERMISSION_CATALOG_VERSION 81 -> 82, keys stay 119 | new key, flag, ADR: none.
Story 6.39d is being worked on at the same base and may take the same numbers. The later lander renumbers.

TRIED while writing this: a draft of the migration on a throwaway PostgreSQL 18 (removed from use afterwards; CI is 16.16). See "What was tried".
No repository code was changed. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As a **trustee**,
I want a second trustee to approve every change to the contribution amount,
so that no one person decides alone what every member is asked to pay.

## What is wrong today

1. **One person sets the amount alone.** `POST …/admin/pool-fixed-amount/first`, `/schedule` and `/emergency` each save it in one request.
2. **A Pariwar Admin or a Super Admin can do it.** The `pariwar_admin` role holds both keys, and `super_admin` holds every key by derivation.
3. **An emergency record names people who were never asked.** The person entering the change ticks at least two names, their own allowed. The server checks only that each may attest.
4. **The database would accept an amount from any request.** The app role may insert a row in `pool_fixed_amount_schedule`, and may change `fixed_amount` on a stored one.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-27-673`** (Trustee-ratified). **Q1 A:** *"**Yes, for every change.** One person enters it, a different person approves it. Until then the old amount stays."* **Q2 A:** *"**Two
  trustees.** One enters it, another approves it. A Pariwar Admin or Super Admin can do neither."* Accepted cost: *"With two trustees, both must be available. If one is ill or away, nothing can change."*
- **`-673` item 3**, told to the Panel, no objection relayed, **not ratified**: the 90 days run from the approval · a change nobody approves within 7 days is dropped · the approver sees the old amount, the
  new amount, the date and the reason first · an emergency record names the two people who really acted · the same two people set a Pariwar's **first** amount.
- **`-673`, "Supersedes":** *"the build must refuse a Super Admin by grant, as `2026-12-16-598` DL2 does for the disaster decision."*
- **`2026-08-16-124`** (Trustee-ratified) cl.1 and cl.8: 90 days for a change; the emergency change stays. Neither moves.
- **`2026-12-26-670`** item 3 and **`2026-12-28-696`** DL1: a first amount starts at once and takes no date.
- **`2026-12-26-668`**: a stale save is refused, and a retry is not a second change. Entering, approving and withdrawing all follow both rules.

### What becomes of the list of names (`2026-08-16-123` cl.2 to 5)

`-673` asks this story to state it. **A real approval takes the list's place. The picker, its route and its check are removed.** Clause by clause:

| Clause | What it said | Now |
|---|---|---|
| 2 | Who may be named: an actor holding `pool.fixed_amount_emergency` at this Pariwar | Nobody is named by somebody else. The two who act must be trustees of this Pariwar, and both hold that key |
| 3 | The person entering may name themselves (offered to the Panel, not ruled) | Nothing left to act on: the second person must be a different one (Q1 A) |
| 4, 5 | The Deed's quorum is not checked; two is a floor, not the quorum | Unchanged. Still two, still not the quorum. Do not compute one |

Nothing was found that contradicts `-673`'s own reading, so **nothing goes back to the Panel.**

### Two readings, stated so nobody has to guess

1. **An emergency amount never starts before it is approved.** Today it may be dated back to the start of the amount in force. Q1 A says *"Until then the old amount stays"*, so a change approved on Friday cannot start on
   Wednesday. `-124` cl.6 (as clarified by `-125`) stays in the code as it is; the new rule is stricter, so it is always met.
2. **An account that is a trustee AND a Pariwar Admin of the same Pariwar may act,** because it acts as a trustee. This is how the disaster decision works (`-598` DL2). The system can prove two accounts, not two people.

## Decisions for BigDev - ANSWERED 2026-12-29, all A (`2026-12-29-707`)

| # | Question | A (recommended) | B |
|---|---|---|---|
| DL1 | When does a normal change start? | **90 days after the approval, or on a later date if the trustee asked for one.** A date asked for that turns out too early moves to the 90th day, and the approver sees the real date. *Cost:* it can start up to 7 days later than the first trustee had in mind. | The date is fixed when it is entered. If fewer than 90 days are left at the approval, it is refused and entered again. *Cost:* the earliest date can almost never be approved. |
| DL2 | May a Pariwar Admin, or a Super Admin with a role there, still **look** at the amount page? | **Yes, without any button.** They approve drives, so they should see the amount, what is planned and what is waiting. *Cost:* they see a proposed amount before it is decided. | No. The page is for trustees only. *Cost:* the person who approves drives cannot see the amount in the console. |
| DL3 | How does the second trustee learn that a change is waiting? | **A line at the top of every console page**, for the trustees of that Pariwar who did not enter it. *Cost:* a trustee who does not sign in is not told, so the first one must call them; after 7 days the change is dropped. | The line **and** an email. *Cost:* a new table and sending job, about as large as the rest of this story; it would be its own row. |
| DL4 | Who types the confirming code? | **Both trustees, for an emergency change only.** Today the one person does. *Cost:* two codes. As today, no emergency change can be made in production until that code can be delivered there (R4). First and normal amounts need no code, or a new Pariwar could not set its amount. | Only the one who approves. *Cost:* an emergency can be entered from a computer left signed in. |
| DL5 | How many changes may wait at once? | **One per Pariwar.** Any trustee there may withdraw it. *Cost:* if an emergency comes while a normal change waits, the normal one is withdrawn and entered again. | One of each kind. *Cost:* the approver must judge two at once, and approving one can make the other impossible. |
| DL6 | What happens to a change already planned for later? | **A newly approved amount cancels every one planned to start after it,** and the page says so before the approval. Today this happens when one is planned; with two, the earlier one comes back by itself (a known fault, `deferred-work.md`). *Cost:* a planned change that is still wanted must be entered again. | Leave the fault. *Cost:* an amount nobody expects takes over on its old date. |
| DL7 | The staff words below, English only. They move the second press of `-696` DL2 from the one who enters to the one who approves, for every kind, because the approval is what makes it count | As written | BigDev's changes |

### Staff words (DL7, `-708`) - approved, use them exactly

**Changed from `-696`** (they stop being true):

| # | Where | Words |
|---|---|---|
| W1 | Approval of a drive refused | *"No contribution amount is set for this Pariwar yet, so no drive can be approved. Nothing was approved and the claims stay as they are. Two trustees must set the amount first; then approve again."* |
| W5 | Hint of the first-amount form | *"It starts as soon as another trustee approves it. Any later change needs 90 days' notice."* |
| W6 | Button of all three forms | *"Send for approval"* |
| W10 | Line on every page, for a reader who is not a trustee there | *"Two trustees of this Pariwar must set it: one enters it, another approves it."* |
| - | Text under the page heading | *"What each member is asked to give for a drive. Two trustees decide it: one enters a change, another approves it. A change needs 90 days' notice, except in an emergency."* |
| W3 | The line on every page could not be read (`-708`) | *"We could not check the contribution amounts. Reload the page."* |

W7 is replaced by X5. W8 is replaced by X7. W2, W4, W9, W11 and the four `fixedAmount.save.*` sentences stay.

**New:**

| # | Where | Words |
|---|---|---|
| X1 | The page, for a reader who is not a trustee there | *"You can see the amount here but not change it. Two trustees of this Pariwar decide it."* |
| X2 | The waiting change: heading and lines | *"Waiting for a second trustee"* · *"Now: ₹{old}"* or *"Now: no amount"* · *"New amount: ₹{new}"* · *"Reason: {reason}"* · *"Entered by {name} on {date}. It is dropped if nobody approves it by {date and time}."* |
| X3 | Its start | First or emergency: *"Starts as soon as it is approved."* · with a later date: *"Starts on {date}."* · Normal: *"Starts on {date} if it is approved today: 90 days' notice, counted from the approval."* |
| X4 | It cancels something (DL6) | *"It cancels the change to ₹{amount} planned for {date}."* |
| X5 | Approving | *"Approve ₹{new}"* · second press: *"Approve ₹{new} as the contribution amount? Every member will be asked for it."* · *"Yes, approve ₹{new}"* · *"Go back"* |
| X6 | Withdrawing; and for the one who entered it | *"Withdraw this change"* · *"Another trustee must approve this. You cannot approve what you entered yourself."* |
| X7 | Done | *"Sent. The amount changes only when another trustee approves it."* · *"Approved. ₹{new} starts on {date}."* · at once: *"Approved. The contribution amount is now ₹{new}."* · *"The change to ₹{new} was withdrawn."* |
| X8 | The last change that came to nothing | *"The change to ₹{new}, entered by {name}, was not approved within 7 days and was dropped."* · *"… was withdrawn by {name}."* · *"… could not be approved, because the amount in force changed first."* |
| X9 | Refusals | Not a trustee: *"Only a trustee of this Pariwar can enter, approve or withdraw a contribution amount."* · Same person: *"A different trustee must approve this change."* · Too late: *"This change was not approved within 7 days, so it can no longer be approved. Enter it again."* · Overtaken: *"The contribution amount has changed since this was entered, so it can no longer be approved. Enter it again."* · Settled: *"This change is no longer waiting. Reload the page to see what happened."* · One already waiting: *"Another change is already waiting. Approve or withdraw it first."* · The first trustee has left: *"The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again."* |
| X10 | Line on every page (DL3) | *"{Pariwar name}: a contribution amount of ₹{new} is waiting for your approval. It is dropped if nobody approves it by {date}."* Link: *"Open the contribution amount page"* |
| X11 | The reason field of the first and normal forms | *"Reason (the other trustee reads it; never write about a member)"* |
| X12 | Date of a normal change | *"Start date (optional; empty means 90 days after the approval)"* |
| X13 | Date of an emergency change | *"Start date (optional; empty means as soon as it is approved)"* |
| X14 | Each amount in the history that has an approval | *"Entered by {name}, approved by {name}"* |
| X15 | The name of the line on every page, for screen readers (`fixedAmount.missing.label`) | *"Contribution amount"* |
| X16 | The button after typing the code (was *"Verify & apply"*) | *"Verify and continue"* |
| X17 | A first amount sent with no answer, when an amount of the same number is now in force; where the form was (`-723`, code review) | *"We do not know whether your entry was saved. An amount is now in force: the history below shows who entered and approved it."* |

## Policy meaning (AI-10-1)

This story adds no predicate that gates a member's access to a benefit, and changes none. In a member's terms: **"The amount I am asked to give is always decided by two trustees."** `-673` checked that sentence against
the draft Niyamavali §4.2, which gives the amount to the Board: it fits. The wait for a family whose Pariwar has no amount (Story 7.20) can last longer, because two people are needed; the Panel accepted that cost.

## Acceptance Criteria

1. **Entering sets nothing.** A trustee enters a first amount, a normal change or an emergency change. No row is written in `pool_fixed_amount_schedule`, no notification fires, and members and drives see what they saw before. A drive
   approved meanwhile opens at the old amount.
2. **A different trustee's approval sets it.** One transaction marks the approval and writes the amount. The person who entered it is refused, by the server and by the database.
3. **Only trustees.** A person acts only through a `trustee_panel` grant at that Pariwar. A Pariwar Admin, a Super Admin and a trustee of another Pariwar are refused when they enter, approve or withdraw, by the server **and**
   by the database. `pariwar_admin` holds neither amount key.
4. **There is no other way in.** The three old write routes and the attestor list are gone (404). The database refuses the app role an amount with no matching approval, a second amount from one approval, a change to a stored amount,
   and an end date moved later, removed or set in the past.
5. **When it starts.** First: at the approval. Emergency: at the approval, or on a later date asked for; never earlier. Normal: 90 days after the approval, or on a later date asked for (DL1 A). The database's clock decides, read after the lock.
6. **Seven days.** From 168 hours after it was entered, a change cannot be approved. It does not block a new one, and the page says it was dropped.
7. **Overtaken.** If the amount in force is not the one it was entered against, it cannot be approved. ⚠ This includes a change planned earlier that **starts by itself** while this one waits: no new version is written then. It is then no longer waiting anywhere: see "Still waiting" in the Dev Notes.
8. **One at a time (DL5 A).** A second change is refused while one waits. Any trustee of the Pariwar may withdraw it. One that is too old or overtaken no longer waits: it cannot be withdrawn, and the next one entered closes it, naming nobody.
9. **With no amount in force only a first amount can be entered; with one in force, only a change.** Anything else is the 409 of a stale page.
10. **The reason.** Every kind has one, 1 to 1,000 characters. The approver sees the old amount, the new amount, the start, the reason, who entered it, until when, and what it cancels, before pressing anything.
    When this reader cannot approve it, the page says why without a press: they entered it (X6), or the first trustee has left (X9, last sentence). In the second case it can still be withdrawn.
11. **The record names the two who acted.** The history shows who entered and who approved each amount (X14). An emergency record's panel is exactly those two. Records written before this story are shown as they were.
12. **It cancels what was planned later (DL6 A),** however many there are, for all three kinds.
13. **Two at once, or one twice.** Two approvals sent together, or an approval and a withdrawal: exactly one happens. The same `Idempotency-Key` again gives the first answer, with no second row, audit event or notification, also when the
    answer to the COMMIT was lost. The page never says *"Sent"* of a change that no longer waits, or *"Approved"* of an amount that is no longer the newest.
14. **Looking (DL2 A).** Someone who approves drives but is not a trustee sees the page and X1, and no form or button. The top menu link does not lead them to an error.
15. **The line on every page (DL3 A).** Each trustee of the Pariwar who did not enter the change sees X10 while it is still waiting: not once it is approved, withdrawn, too old **or overtaken**. Nobody else sees it.
16. **A code for an emergency (DL4 A).** Entering and approving one each need step-up. An emergency sent to the plain approval route is refused.
17. **A refusal shows what is there now.** Every refusal that means the page is out of date loads the page and the line again, and its words stay on the screen.
18. **Audit.** Entering and withdrawing have their own event types. The approval keeps `admin_pool_fixed_amount.first`, `.schedule` and `.emergency`, so the stored row still says which kind it was. A refusal writes `.rejected`.
19. **Nothing else moves.** Amounts already stored behave as before. `0075` to `0077` and `0263` are not edited. The 90 days, the limits on an amount and the check before a drive is approved are unchanged.

## Tasks / Subtasks

- [x] **Task 0: before code**
  - [x] 0.1 `git fetch`; read the NUMBERS again; `pnpm install`. If 6.39d has landed, rebase first.
  - [x] 0.2 DL1 to DL7 answered, all A, and recorded as `2026-12-29-707`, committed alone. It amends `-696` items 2 and 5 and `-697` item 2 (W10) by name.
- [x] **Task 1: the database (AC 2 to 4, 6, 8)** - one hand-written migration with its `_journal.json` entry; no `db:generate`
  - [x] 1.1 `pool_fixed_amount_proposals`: the columns, CHECKs and grants under "The table". Row security as in `0240`. `SELECT` to `twt_service`.
  - [x] 1.2 Its guard trigger, for `twt_app` as in `0240`: born open; the person entering, approving or withdrawing holds `trustee_panel` there; at the approval **both** still do; an approved or closed row never changes. Reuse `pariwar_disaster_holds_role(actor, pariwar, role)`; do not write a second one.
  - [x] 1.3 `pool_fixed_amount_schedule` gains a nullable `proposal_id`, with a composite foreign key and a partial unique index: one approval, one amount.
  - [x] 1.4 Its guard trigger, for `twt_app`: an insert needs an **approved** proposal of that Pariwar with the same amount, matching kind and `created_by_actor` = the person who entered it, and `effective_from` not before the approval nor before the date asked for. An update may only move `effective_until` earlier, and never to before `date_trunc('milliseconds', now())`: an end in the past would rewrite what past drives were based on. (The acts end a row at the new start or, for a planned one, at its own start; neither is ever in the past. This last condition was not in the draft that was tried: probe it.)
  - [x] 1.5 `REVOKE UPDATE` on the schedule from `twt_app`, then `GRANT UPDATE (effective_until)`.
  - [x] 1.6 ⚠ Do **not** put the 90 days into SQL: `FIXED_AMOUNT_NOTICE_DAYS` is the single source.
  - [x] 1.7 Schema files, policy file and both barrels. A branded id for the proposal (`ids/index.ts`, lower-case rule).
- [x] **Task 2: the domain (AC 1, 2, 5 to 13)** - new file `packages/domain/src/pool/fixed-amount-proposals.ts`
  - [x] 2.1 `enterFixedAmountProposal`: refuse someone who is not a trustee there (2.4) → lock → one clock read → close a waiting one that is too old or overtaken → refuse if one still waits → version check (`lockAndAssertExpectedVersion`) → AC 9 → insert with `base_version` and `in_force_version`.
  - [x] 2.2 `approveFixedAmountProposal`: the order under "Approving". It calls the existing act of that kind with the computed start and `proposalId`. `createdByActor` is the person who **entered** it (1.4 checks this). ⚠ A planned change can start between the overtaken check and the act's own clock read: `setFirstFixedAmount` then throws the version conflict. Any `PoolFixedAmountVersionConflictError` from the act becomes "overtaken" here.
  - [x] 2.3 `withdrawFixedAmountProposal`; and reads for the waiting one, the last one that came to nothing, and the names per version. All use **one** definition: "Still waiting" in the Dev Notes. The last one that came to nothing is returned only when it is the **newest** change entered.
  - [x] 2.4 Refuse by grant with `holdsPariwarRole(…, 'trustee_panel')`. ⚠ Import it from `rbac-grants/holds-pariwar-role.js`, not from `disaster-window/`: the `disaster-mode-invariant` gate forbids that. ⚠ The API reaches that function only through the `disasterWindow` namespace, which the same gate forbids in `pool-fixed-amount/`. So the view's "may this reader act" and "why can they not approve" are answered by a function in this new domain file.
  - [x] 2.5 The three existing acts take a `proposalId` and store it. Keep their checks. Do not add an approval branch inside them.
  - [x] 2.6 DL6 A: move the "close every row that starts later" step from `setFirstFixedAmount` into `closeOpenHead`, so all three share it.
  - [x] 2.7 The emergency record: `panel` = the two, in the order entered, approved; `attested_by_actor` = the person who entered it.
  - [x] 2.8 Delete `assertFixedAmountPanelAuthorized`, `resolveEligibleFixedAmountAttestors` and their tests. Correct the comments that say one person sets the amount, or that attestors are only named (`fixed-amount.ts`, `fixed-amount-panel.ts` if anything is left of it, both schema files, `server.ts`).
- [x] **Task 3: roles (AC 3)**
  - [x] 3.1 Remove both keys from `pariwar_admin` in `roles.ts`. Rewrite the notes there and on `trustee_panel` that say *"concurrent, not exclusive"*. Catalog 81 → 82 with its note; the key count does not move.
  - [x] 3.2 Update the two pinned tests in `roles.test.ts` (Story 10.13's holders) and the version in `permissions.test.ts`.
- [x] **Task 4: the API (AC 1 to 4, 13, 14, 16, 18)** in `apps/api/src/modules/pool-fixed-amount/`
  - [x] 4.1 The routes under "Routes". Remove the three old writes and `eligible-attestors`. Write each `preHandler` array out in full, as the file does now. (No gate checks this for these routes: the human-actor gate covers claims only.)
  - [x] 4.2 Every write keeps the shape of `postSchedule`: usable key → `contextOf` → `endRequestTx` → `once` → `record` → `commitOrUnknown` → audit → hook. ⚠ `endRequestTx` was missed once in 7.20 and gave a 500 on a saved amount. The hook fires at the **approval** only.
  - [x] 4.3 Reading: `pool.fixed_amount_set` **or** `cycle.freeze`, with `holdsPermission` first so that a reader with one key leaves no denial line. Copy `declareOrRecord` in `disaster-window/routes.ts`.
  - [x] 4.4 Map every new refusal to X9, and the triggers' `23000` errors to the same ones (copy the shape of `fromTrigger` in `disaster-window/handlers.ts`; import nothing from it). A race must never be a 500.
  - [x] 4.5 Audit types `admin_pool_fixed_amount.entered` and `.withdrawn` in `audit-sink.ts` and in the list of `audit-log-sink.test.ts`.
  - [x] 4.6 W1 in `claims.cycle-freeze.handlers.ts`.
- [x] **Task 5: contracts** in `packages/contracts/src/pools/fixed-amount.ts`, all `.strict()`
  - [x] 5.1 Three entry requests, one approval response, the waiting change and the last closed one in the view, and the two names on each schedule entry. Remove the attestor types and the panel limits nobody uses. None of this is in `emit-openapi.ts`; add none.
  - [x] 5.2 The server computes and sends: `can_act`; `approve_block` (`null`, `entered_by_you` or `first_trustee_left`; ⛔ not a bare yes or no, the page needs the reason); the start if approved now, until when, and what it would cancel. ⛔ The page does not calculate the 90 or the 7 days.
- [x] **Task 6: the lines on every page (AC 15)**
  - [x] 6.1 The missing-amount read also returns `waiting`, by the definition of "Still waiting": it must read the amount in force too, or it shows an overtaken change. ⚠ "Is a trustee there" is a `trustee_panel` grant **in that Pariwar**, not the key: a Super Admin holds the key. Bind the Pariwar set explicitly, limit it, and take the time from the database, as `getMissing` does.
  - [x] 6.2 `can_open` becomes `can_set`, by the same test: the link for a trustee, W10 for everyone else.
  - [x] 6.3 X10 in `MissingAmountBanner`, inside the element that is always mounted, named X15. The X10 lines come **first**, before the Pariwars with no amount, and the cut at 20 never hides one. Refresh it after entering, approving and withdrawing, with `void`.
- [x] **Task 7: the page (AC 10, 11, 13, 14, 17)** in `apps/admin/src/modules/pool-fixed-amount/`
  - [x] 7.1 Put the waiting change in its own file; `FixedAmountPage.tsx` is already 812 lines. While one waits, no form is shown.
  - [x] 7.2 The forms: amount, reason, and an **optional** date for a change (empty = as soon as allowed). The rules that kept an untouched emergency date up to date go away with the default date, and `localDatetimeNotBefore` with them. Work out the picker's 90-day minimum when the form is drawn, not once when the code loads.
  - [x] 7.3 Reuse `attemptKey`, `sameAttemptBody`, `noteAttemptOutcome`, `useSeenVersion` and `saveErrorMessage`. Do not write a second version of any of them.
  - [x] 7.4 ⚠ Keep what 7.20's reviews paid for: messages live outside the part that disappears; a refusal survives the reload; focus does not fall to the page body, and is not pulled from someone who moved on; fields are closed while saving; a save that landed is never called refused.
  - [x] 7.5 If the waiting change is replaced while the second press is open, the question goes away. The id sent is always that of the amount on screen.
  - [x] 7.6 ⚠ **Which refusals load again.** `fixedAmountWriteOptions` (`api/hooks.ts`) reads the page and the line again only after a version conflict. Do it for every new refusal too: one already waiting, settled, too late, overtaken, same person, the first trustee has left, not a trustee. Without it, *"Approve or withdraw it first"* is shown to someone who cannot see the change. ⛔ Not after a lost answer or "still being saved". Do not return the promise. These refusals also settle the attempt, as a version conflict does: pass `noteAttemptOutcome` the code that came, when it is one of them. It is shared with the masking page; do not change it.
  - [x] 7.7 ⚠ **After a lost answer a retry gets the first answer back,** though the change may since have been withdrawn or approved. Show X7 *"Sent"* only while the change with that id is the one waiting on the loaded page; otherwise the page's own state speaks (X8, or the history). Show *"Approved"* only while that version is the newest.
  - [x] 7.8 The step-up prompt serves both emergency acts, and sends again the act that was refused.
- [x] **Task 8: tests** (see "Building the tests"), then lint, typecheck, `turbo test`, the root gates (`disaster-mode`, `microcopy`, `domain-invariants`, `access-wrapper`) and one full `ci:local` at the end.
- [x] **Task 9: a browser pass**, three signed-in people (trustee, second trustee, Pariwar Admin): the line with W10 → the first trustee enters ₹310 → cannot approve it → the second sees X10 → approves with the second press → the line goes and a drive can be approved; then a normal change withdrawn; then an emergency with both codes; the Pariwar Admin sees X1 throughout.
- [x] **Task 10: records and documents**
  - [x] 10.1 `docs/runbooks/multi-pariwar-provisioning.md` §2.4a is wrong once this lands: it says the default role, `pariwar_admin`, may set the amount. New steps: **two** accounts with `ADMIN_ROLE=trustee_panel` in the new Pariwar; one enters, the other approves. Its two-trustee re-sign is already owed; say so once.
  - [x] 10.2 `docs/runbooks/observability-log-sink.md`, the "outcome of the COMMIT is unknown" line: look at the proposal too.
  - [x] 10.3 PRD FR-15 and `architecture.md`, the "Hostile trustee" row: a dated line, two trustees for every amount.
  - [x] 10.4 `deferred-work.md`: close the **five** entries that name row `7-21`: 10.13's "an attestor is not an approver"; 10.13's "may list themselves"; 7.20's two changes ahead; what was left of `11b.24-B1` (suggested dates that go stale: 7.2); and, for the amount page, "A retry that gets the FIRST save back says nothing of its own" (7.7; it stays open for the masking page). `epics.md` 7.21, the sprint row, the ledger.

### Review Findings

Direct code review, 2026-12-29, of `3dc7b5ffe..548c5113f`. **0 decisions, 3 patches, 0 newly deferred items, 2 candidates dismissed.** All three independent review layers (Blind Hunter, Edge Case Hunter, Acceptance Auditor) failed to complete because of the service usage limit, including retries. The Edge Case Hunter returned the candidate behind R1 before stopping; the primary reviewer independently checked it and continued the code, acceptance and invariant review. This is **not** a completed three-layer review. No production code was patched. BigDev selected option 2 (leave as action items). R1–R3 remain unchecked and unresolved; status is `in-progress`, synchronized with sprint tracking. No fixes were applied.

- [x] [Review][Patch] **R1 — medium: do not discard a lost-send draft merely because another proposal set the same amount.** [apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx:101] The `schedule.some` branch treats the next version plus matching rupees as proof that this attempt landed, without correlating the proposal, entering actor, reason or requested date. Reproduced: a standard proposal for ₹350 with a 2031 start never reaches the server; two other trustees approve ₹350 with a 2027 start; a refetch empties the original amount, reason and date and clears its retry key. The approved amount is not evidence that this person's proposal was saved. Preserve the draft/attempt until its identity is established (for example by replaying its idempotency key), and add the same-amount/different-proposal regression. Violates Task 7.4's preservation of typed values and Task 7.7/AC13's attempt-specific recovery.
  - **Fixed 2026-12-29** (commit "code review R1, R2"): the amount alone no longer counts. Only the person's own waiting change with the same kind, amount, reason **and start** settles a lost send. Otherwise the draft and its key stay, and the next press asks the server, which looks for the key before the version. A refused retry is now said, also when the amount in force is the same.)
- [x] [Review][Patch] **R2 — medium: retain focus and announce why approval became unavailable for the same proposal.** [apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx:63] Reproduced: open the second-press confirmation, then refetch the same proposal with `approve_block: 'first_trustee_left'`. `asked` becomes false and removes the focused confirmation; `useFocusWhenGone(id)` sees no id change, so focus falls to `document.body`. The replacement explanation at line 161 is ordinary text outside a live region. Handle the confirmation/permission transition as well as proposal replacement, moving focus only if it was lost from the removed controls and announcing the explanation. Violates Task 7.4 and checklist family 13(d); AC10 specifically makes this blocked state reachable. The probe proves DOM focus loss; no screen-reader session was performed.
  - **Fixed 2026-12-29** (the same commit): the reason stands in a status element that is always in the box, and takes the focus when the control that had it is gone. Also when the second press is refused, and when the person is no longer a trustee. The question does not come back by itself.)
- [x] [Review][Patch] **R3 — medium: complete the migration-level policy regression coverage.** [packages/domain/tests/integration/pool/fixed-amount-proposals.spec.ts:632] The new tests directly exercise several guards and constraints, but the tenant-isolation test checks only SELECT under another/absent scope. There is no proposal-table policy regression spec, FORCE-RLS catalog assertion, cross-tenant/no-scope INSERT denial, direct composite approval/Pariwar FK assertion, or direct one-open-proposal index regression independent of the domain guard. Searches for the new table in `tests/integration/rls` and for those constraint names in domain tests returned no matches. The migration currently declares these protections; this finding is missing regression coverage, not a demonstrated tenant escape. Add direct SQL positive and negative controls that distinguish RLS/FK/index/CHECK failures from earlier application/trigger refusals. **REAL GAP** under checklist family 5, applied alongside AC2–4 and Task 1.
  - **Fixed 2026-12-29** (commit "code review R3"): `rls/pool-fixed-amount-proposals-policy-regression.spec.ts`, 39 tests. The guard trigger runs before the policy and refuses another Pariwar's row first, so the policy is asked with the triggers off, for that transaction only.)

#### Review validation and limits

- **420 existing focused tests passed:** admin amount pages/banner 184; fixed-amount contracts 22; domain fixed-amount helpers and RBAC 214. `git diff --check 3dc7b5ffe..548c5113f` passed.
- **Two additional regression probes failed as predicted**, reproducing R1 and R2 against the real page, hooks and query cache with mocked HTTP client functions. Probe source retained at `/tmp/twt-review-721-probes.test.tsx`; output at `/tmp/twt-review-721-probes.log`. Copy the source to `apps/admin/tests/review-721-lost-entry.test.tsx` and run from `apps/admin`: `env -u DATABASE_URL pnpm exec vitest run tests/review-721-lost-entry.test.tsx --maxWorkers=1 --minWorkers=1`. The temporary file was removed from the worktree after the review.
- Live-database, browser and full CI suites were **not rerun** in this review. The build record above describes the developer's earlier runs; it is not new review evidence. No mutation-testing claim is made for the review probes.
- Dismissed after tracing surrounding code: (1) the standard act's second clock read shortening/rejecting the 90-day floor — it uses transaction `now()`, while the proposal's floor comes from the later, post-lock clock; (2) normal logout/login reusing another actor's amount-page cache — the page unmounts and the shared query client has `gcTime: 0`. Neither is counted as a finding.

#### Load-bearing-invariant lens

Verdicts below distinguish tests inspected from tests rerun. Untouched families are omitted.

| Family | Verdict and evidence |
|---|---|
| 1 — state guards | **covered-by-test (inspected):** `fixed-amount-proposals.spec.ts` exercises settled, expired and overtaken approval/withdrawal refusals; the status function covers all five outcomes. No event reducer is introduced. |
| 2 — concurrency/idempotency | **covered-by-test (inspected):** `fixed-amount-proposals-concurrency.spec.ts` forces two connections to contend for the advisory lock for approve/approve, approve/withdraw, withdraw/approve and enter/enter; `fixed-amount.spec.ts` and `settings/lost-commit-answer.spec.ts` exercise replay and lost COMMIT answers. UI correlation is a **REAL GAP**, R1. |
| 3 — tenant/actor boundaries | **covered-by-test (inspected):** the API and domain `only a trustee` cases cover Pariwar Admin, Super Admin, another Pariwar's trustee and self-approval; domain tests cover a proposal from another Pariwar. Session identity is resolved server-side by `requireAdminSession`. Additional DB-policy regression coverage is tracked in R3. |
| 4 — consumer payloads | **covered-by-construction:** the existing notification payload retains Pariwar, version, amount, start and change type; only approval calls the hook. API tests inspect no notification on entry and one on approval. No new timeline-event consumer is introduced. |
| 5 — DB backstops | **REAL GAP:** R3. Existing direct-SQL tests cover matching approvals, one amount per approval, immutable columns, actor guards and approval age, but do not complete the required policy/FK/index regression lens. |
| 6 — projections/snapshots | **covered-by-construction:** handlers explicitly pick response fields; actor displays are resolved server-side and stored on the proposal, whose entered fields cannot be updated by `twt_app`. Approved/closed proposals are guarded against later mutation. |
| 8 — audit/attribution | **covered-by-test (inspected) for attribution and action identity:** the API's missing-display-name cases and `the STORED audit rows say what each act was` check this. Proposal approval and amount commit together. **Atomic audit-sink delivery is not claimed:** this story explicitly retains the existing post-commit sink/hook design (Task 4.2), whose unknown-outcome limitation is documented in the runbook. |
| 9 — deliberate bypasses | **covered-by-construction:** migration 0264 documents the owner exemption and re-examination trigger; the missing-amount handler documents its service-connection cross-tenant read, explicit grant-bound Pariwar set and re-examination triggers. |
| 10 — closure honesty | **covered-by-construction:** the build record discloses the red full-run unit job, isolated reruns and unperformed device checks; this review separately records failed layers and its narrower executed checks. |
| 13 — semantic accessibility | **REAL GAP:** R2. Existing live status elements and real button handlers remain, but the same-proposal loss of approval permission drops focus and does not announce the new explanation. |

#### Second review, 2026-12-29: three layers over three parts

Of `d13a64aab..80c906723`: (1) database and domain rules, (2) API and contracts, (3) admin pages with the unreviewed R1/R2 fixes. **All nine reviewer runs completed.** 1 decision (answered, now a patch), 8 patches, 6 deferred, 34 dismissed. Nothing high. Nothing for the Trustee Panel. No tests were run in this review: each finding kept was checked by reading the code, none reproduced by a test.

- [x] [Review][Patch] **D1 (low): a lost send of a FIRST amount goes silent when an amount of the same number comes into force** [apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx:118-167]. The form goes for good, "we do not know whether your change was saved" goes with it, `mayHaveLanded` suppresses the other words, and the focus lands on an empty box. The history below says who entered and who approved. **BigDev, 2026-12-29: option 1, add one sentence:** *"We do not know whether your entry was saved. An amount is now in force: the history below shows who entered and approved it."*
- [x] [Review][Patch] **P1 (medium): an earlier lost send erases a later edit and hides the refusal that answered it** [apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx:101-124,153]. `lost` is cleared only by `clear()`. Send 350 (saved, answer lost), change to 400 and send: "Another change is already waiting" comes back, the page re-reads, `landed` matches the OLD `lost`, the refusal is hidden and the 400 draft wiped. A re-read on window focus wipes an edited, unsent draft the same way. AC17, Task 7.4. (auditor, edge)
- [x] [Review][Patch] **P2 (medium): another trustee's act takes the question or the code check away and nothing is said** [apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx:79-81, shared.tsx:91-99]. The waiting change is replaced or approved elsewhere: the focus goes to an empty box. During code verification the approval is dropped with no word. Say the approved X9 "This change is no longer waiting…" sentence. REAL GAP, checklist family 13(d), Task 7.5. (auditor, edge, blind)
- [x] [Review][Patch] **P3 (medium): the PRD labels four unratified points "Trustee-ratified"** [_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md:503]. `-673` ratified Q1 and Q2 only; the first amount, 90 days from the approval and the 7-day drop are "told, no objection relayed, NOT ratified", and "an emergency never starts before approval" is this story's reading. Task 10.3. (auditor)
- [x] [Review][Patch] **P4 (low): the code prompt is silent** [apps/admin/src/modules/pool-fixed-amount/shared.tsx:129-186]. Not announced and not focused after "Yes, approve"; the focus falls to the page after a right code; a failed "Send verification code" is never shown. Carried over from 7.5, now also on the second trustee's approval. Family 13(d), AC16. (auditor, edge, blind)
- [x] [Review][Patch] **P5 (low): "the person who entered this is no longer a trustee" is said twice** after that refusal, in the alert and in the reason line [apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx:133-174]. (auditor, edge, blind)
- [x] [Review][Patch] **P6 (low): the app role can close a waiting change as `expired` or `overtaken` when it is neither**, with no trustee and no name [packages/domain/migrations/0269_two-trustees-fixed-amount.sql, proposals guard]. No route does it; 0269 is not landed, so tighten it now (at least `expired` needs 168 hours, and `closed_at` the database clock). (blind, auditor)
- [x] [Review][Patch] **P7 (low): two missing tests**: the act's version conflict reported as "overtaken" (`fixed-amount-proposals.ts:278`; every overtaken leg is refused earlier), and the `pariwar_entered_idx` index in the policy regression spec. (auditor)
- [x] [Review][Patch] **P8 (low): comments**: `schema/pool_fixed_amount_proposals.ts:7` names `stillWaiting` (it is `fixedAmountProposalStatus`); `claim/appeal-read.ts:475` names the deleted `resolveEligibleFixedAmountAttestors`; the cross-Pariwar read at `fixed-amount-proposals.ts:383` has no re-examination trigger (family 9). (auditor, blind)
- [x] [Review][Defer] **Landing order (medium): migrations 0267 (row 6.39d) and 0268 (row 13.6a) carry earlier journal times than 0269** [packages/domain/migrations/meta/_journal.json]. The migrator skips anything older than the newest applied, so if 7.21 lands first, an existing database never runs them; CI on a fresh database stays green — deferred, settled when the later row lands.
- [x] [Review][Defer] **An approval can differ from the start and cancellations on screen** [apps/api/src/modules/pool-fixed-amount/index.ts:99]. Only when a planned date falls between "read + 90 days" and "press + 90 days", or a requested date passes in between — deferred, narrow; closing it needs a request body.
- [x] [Review][Defer] **A suspended or disabled account still counts as a trustee** [packages/domain/src/rbac-grants/holds-pariwar-role.ts] — deferred, pre-existing.
- [x] [Review][Defer] **The amount page shows dates in two zones and formats** (India time in the new box, the browser's in "Scheduled" and the history) [apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx] — deferred, pre-existing.
- [x] [Review][Defer] **A bad amount or empty reason moves the focus with no words; `1e3` is taken as 1000** [apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx:127] — deferred, pre-existing.
- [x] [Review][Defer] **The code check pauses silently offline** and then sends by itself on reconnect [apps/admin/src/api/hooks.ts:366] — deferred, pre-existing.

R1 and R2: both do what their finding asked; P1 and D1 are what is left of R1's "keep the draft", P5 is a side effect of R2.

**All nine patches fixed 2026-12-29** (`f00033349`; X17 is `-723`, committed first at `02455d4ae`). Each behaviour fix has a test that failed before it.

**The fixes were reviewed before the commit** (three layers), and the fixes to those were reviewed again (one layer). The first round found two medium faults in the fixes themselves, both repaired: a change taken away while the approval was still on its way was said by nobody, and the first press on "Approve" erased "we do not know". It also found the PRD calling the emergency rule unruled (it is `-707`, author-commit). The second round found two low items, recorded below with the other leftovers.

- [x] [Review][Defer] **An old refusal or "Approved" line can stand beside a later question** [apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx]. A refusal of an earlier press is not dropped when the next question is opened; an earlier "Approved" comes back at the second press — deferred: low, and `f00033349`'s parent did the same in both.
- [x] [Review][Defer] **A lost approval, then another trustee approves the same change: the question goes with no words** [apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx] — deferred: the page cannot tell it from their own approval having landed; the history names who approved.
- [x] [Review][Defer] **After a lost first-amount send, "another change is waiting" or "not a trustee" is said instead of "we do not know"**, and a second, different send that fails says nothing of the first [apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx] — deferred: needs two events before the page is read again.

**Run on `f00033349`, PostgreSQL 16.16:** `ci:local` 44 of 45 green, the live-database job among them (domain 11,323, API 5,075, jobs 2,821, public 906). The unit job was red on three time limits in `bank-parsers`, which this story does not touch, and stopped at 25 of 34 tasks. Run again with `--continue`: 39 of 39 (admin 3,811). `bank-parsers` alone: 334 of 334. **No browser pass of these fixes**: the focus moves (P2, P4) are seen in jsdom only. A development database that applied `0269` before `f00033349` keeps the old guard: recreate it.

**Browser pass of the fixes, later the same day** (it replaces "No browser pass of these fixes" above): the real page on the Vite dev server with every API answer stubbed, 12 legs, by mouse and by keyboard, in Chromium and WebKit: **48 of 48**. Control: the same script on the page before `f00033349` fails 44 of 48 (the four that pass are the "own approval" leg, which holds both ways). Not shown: the real API, a screen reader, a delivered code, a production build.

**The second round's tests and the PRD line, reviewed later the same day** (it corrects "Each behaviour fix has a test that failed before it" above: several of the second round's changes had none). A reader who had not written them found four gaps in the tests and a missing condition in the PRD line; a second read of the repairs found five low points. All fixed (`b03d29786`). Each of 13 deliberate breaks of the page made a test fail. The last five low repairs were not read again by anyone else. `@twt/admin`: 3,821 tests pass.

## Dev Notes

### The table

`pool_fixed_amount_proposals`, one row per change entered. The first group is never updated: the app role has no grant to.

| Columns | Rule |
|---|---|
| `proposal_id`, `pariwar_id`, `kind` (`first`, `standard`, `emergency`), `fixed_amount`, `requested_from` (null = as soon as allowed), `reason`, `base_version`, `in_force_version`, `entered_by_actor_id`, `entered_by_display`, `entered_at` | 1 to 1 crore; reason trimmed, 1 to 1,000; `first` exactly when `in_force_version` is null, and then no `requested_from` |
| `approved_by_actor_id`, `approved_by_display`, `approved_at` | All or none; a different person; from `entered_at` until less than 168 hours after it |
| `closed_at`, `close_reason` (`withdrawn`, `expired`, `overtaken`), `closed_by_actor_id`, `closed_by_display` | A person is named only for `withdrawn`; never both approved and closed |

Partial unique index on `pariwar_id` where neither approved nor closed: one waiting change.

**Why `in_force_version` as well as `base_version`.** `base_version` is the newest version (`-668`). A change planned in September that starts in December, while a new one waits, writes no version: only the version **in force** shows that the old amount the first trustee saw is gone.

**Why the kinds are not a new `change_type`.** `standard` and `emergency` stay as they are; a first amount is stored as `standard`, as in 7.20. The kind is on the proposal.

### Still waiting - one definition

A change **still waits** when all of this is true at the database's clock: it is neither approved nor closed; it was entered less than 168 hours ago; and the version in force now is the one it was entered against (`IS NOT DISTINCT FROM`, because a first amount has none).

Nobody closes a change that is too old or overtaken until the next one is entered. Its row stays open, so **"neither approved nor closed" alone is wrong everywhere.** Use the definition in: the view (what waits, and what came to nothing), the line on every page, entering, approving and withdrawing. Withdrawing one that no longer waits is refused with "too late" or "overtaken".

A change whose first trustee has left still waits: it cannot be approved, but it can be withdrawn. The line on every page may show it.

The line reads many Pariwars in one query, the others read one. Test both on the same rows: waiting, approved, withdrawn, 168 hours old, overtaken, and a first amount.

### Approving

1. The Pariwar's lock (`hashtext(pariwarId)`, the one the three acts use). 2. **One** `clock_timestamp()`. 3. The row, `FOR UPDATE`. 4. Refuse, in this order: not found (404) · not a trustee · settled · same person · too late · the first trustee has left · overtaken.
5. Mark it approved. 6. Start = the later of `requested_from` and (that instant, plus 90 days for a normal change). 7. The existing act, with `proposalId`. 8. The caller records its answer and commits.

- The approval comes **before** the amount: the trigger looks for it.
- Use the same JavaScript `Date` for `approved_at` and the start. PostgreSQL keeps microseconds and `Date` milliseconds; two separate reads can put the start before the approval, and the trigger refuses it.
- `setFirstFixedAmount` reads its own clock later. That is fine: later is allowed.
- A drive approved in the same instant as an emergency amount can open at the new amount, as today. Nothing here makes that window wider; the end of backdating closes the larger one.

### Routes

All under `/api/v1/p/:pariwarId/admin/pool-fixed-amount`.

| Route | Chain after session and scope |
|---|---|
| `GET /` | either key (4.3) |
| `POST /proposals/first`, `POST /proposals/standard` | `pool.fixed_amount_set` |
| `POST /proposals/emergency` | `pool.fixed_amount_emergency`, step-up |
| `POST /proposals/:proposalId/approve` | `pool.fixed_amount_set`; refuses an emergency |
| `POST /proposals/:proposalId/approve-emergency` | `pool.fixed_amount_emergency`, step-up; refuses the other two |
| `POST /proposals/:proposalId/withdraw` | `pool.fixed_amount_set` |

Two approval routes, because a route's chain is fixed before the row is read. The step-up context stays `pool_fixed_amount_emergency`. The keys only admit; the grant decides (Task 2.4). The Idempotency-Key namespace includes the route and, for the last three, the proposal's id.

### Current state of each file, and what must survive

| File | Today | Keep |
|---|---|---|
| `pool/fixed-amount.ts` | Three acts, one shared `insertNewHead` | The lock key; closing before inserting; the version check; 7.20's "nothing in force" condition |
| `pool-fixed-amount/handlers.ts` | Answer recorded in the write's own transaction (11b.18) | The order in 4.2; a replay repeats no event and no hook call |
| `rbac/roles.ts` | Both roles hold both keys | `trustee_panel` keeps both (`-123` cl.1, the half that stands); no grant to `state_trustee` or `district_admin` |
| `FixedAmountPage.tsx` | First amount, or two change forms | A failed reload keeps what is on screen; the page is keyed by Pariwar |
| `MissingAmountBanner.tsx` | Always mounted; readers who can act come first | Both |
| `claim/drive-amount-set.ts` | Refuses a drive with no amount in force | Untouched: a waiting amount is not in force |

### What was tried

A draft of Task 1 was applied after `0263` on a throwaway PostgreSQL 18.3, and 18 statements were run as `twt_app`. All 18 behaved as AC 2 to 4, 6 and 8 say, each for its own reason: among them a Pariwar Admin and a Super Admin entering, a Super Admin
and the same person approving, an approval at 168 hours, an amount with no approval, with another amount, dated one second back, or used twice, `fixed_amount` changed on a stored row, and an end date removed.
The draft is **not** in the repository; write the migration from this story, and probe it again on 16.16.

**The guard breaks tests that have nothing to do with it.** The 35 domain spec files that touch the schedule were run with and without it (518 tests). It breaks **105 tests in 25 files**, because they seed an amount after switching to `twt_app`:

- **67 tests in 19 files** (`claim/`, `disaster-window/`) go through **one** helper, `seedContributionAmount` in `tests/integration/_helpers.ts`. Fix it there: `SET LOCAL ROLE NONE`, insert, then return to the role it found. (Tried: it works inside the same transaction.)
- **38 tests in 6 files** write or call the acts themselves: `pool-first-amount` (10), `pool-fixed-amount` (9), `pool-fixed-amount-concurrency` (12), `drive-amount-set` (4), `drive-target-obligation-isolation` (2), `contribution-binding` (1). Give them a helper that enters and approves with two seeded trustees, or run the act as the owner where the subject is the schedule itself.

⛔ Never weaken the guard, or widen it past `twt_app`, to get these green. The API and jobs suites were **not** run; their fixtures insert on the login connection, which the guard does not bind.

### What becomes of the tests that exist

About 2,500 lines of API and admin tests are built on the old routes and forms. They also prove protections that stay. Work through them leg by leg; do not delete a file whole except where this says so.

| Tests | What to do |
|---|---|
| `fixed-amount.spec.ts` (API): the panel member with no grant, the one from another Pariwar, eligibility before the display name, and the three legs of the attestor directory | Delete |
| Same file: `ROUTES` legs (stale or missing version, lost COMMIT, undone COMMIT, 503, same key twice, same key with another body, bad and busy keys, a failed attempt, 401 / 404 / 403, 24 hours, a key per route) | **Keep every one**, for the three entries; and for approving and withdrawing where a version or a body is not what is tested |
| Same file: short notice, and an emergency dated before the amount in force | Rewrite: no longer refused; they start on the 90th day, and at the approval |
| Same file: `upcoming`, the superseded change, no display name, the step-up leg | Keep, through entering and approving |
| `first-amount.spec.ts` (API) | The legs about setting it move to entering and approving. The legs about the list stay, with `can_set` |
| `fixed-amount-page.test.tsx` (admin): the picker block, and "a failed RELOAD of the trustee list" | Delete |
| Same file: "the version the person saw", keys and retries, closed fields, the status element | Keep, for the new forms |
| `first-amount-page.test.tsx` (admin): refusals, focus, lost answers, a save that landed | Keep, for entering and for approving |
| Same file: the legs about an untouched emergency date | Delete with the default date. Keep "a date the person set is not moved" |
| `missing-amount-banner.test.tsx` | Keep; W3, X15 and `can_set` change |
| `cycle-freeze-page.test.tsx` (admin) and `cycle-freeze.spec.ts` (API) | Both pin the old W1. The second also sets an amount as a Pariwar Admin: it needs two trustees |
| `pariwar-provisioning.spec.ts` (API) | Its Pariwar Admin gets `can_set: false` now; add a trustee who gets `true` |
| `settings-write-idempotency-header.test.ts` (admin) | The three amount writes become the five new ones |
| `pools-fixed-amount.test.ts` (contracts) | The panel and attestor legs go; `.strict()` and the limits stay |
| `fixed-amount-panel.test.ts`, and the eligibility and directory legs of `pool-fixed-amount.spec.ts` (domain) | Delete, except "the schedule row AND its immutable record together", which moves to the approval |

### Building the tests

| AC | Must be proven |
|---|---|
| 1 | For each kind: no schedule row, no hook call, `upcoming` and the member's card unchanged; a drive approved while it waits opens at the old amount |
| 2, 3 | Over HTTP **and** by direct SQL as `twt_app`: Pariwar Admin, Super Admin, a trustee of another Pariwar, the same person. A trustee whose grant was removed after entering. Control: a second trustee passes |
| 4 | The four old paths answer 404. Each refusal of 1.4 and 1.5 by direct SQL, asserting the trigger's own message, with a control that passes |
| 5 | Approved 3 days after entering, with a date asked for 91 days ahead: it starts 90 days after the approval. An emergency asked for yesterday starts at the approval. With the app clock an hour behind, nothing changes |
| 6 | One millisecond before 168 hours, and at 168 hours. A new change can then be entered |
| 4 | As `twt_app`: an end date set one second in the past is refused; ending the amount in force now, and a planned one at its own start, pass |
| 7 | ⭐ Two amounts, the second planned; a change entered; the planned one starts (move its dates as the owner); the approval is refused as overtaken with `base_version` unchanged. The second trustee no longer sees X10, and the page shows X8 |
| 12 | Two planned ahead, then each kind that is possible: neither comes back on its old date |
| 13 | Two real connections: approve and approve, approve and withdraw, enter and enter. The three legs of `lost-commit-answer.spec.ts` become entering, approving and withdrawing |
| 14, 15 | A holder of `cycle.freeze` alone (7.20 noted that no test could show this until now) sees the page and the missing-amount line, never X10. A Super Admin sees no X10. The person who entered it sees none |
| 15 | `has_table_privilege('twt_service', 'pool_fixed_amount_proposals', 'SELECT')`: a development login hides a missing grant |
| 16 | An emergency on the plain approval route: refused, still waiting |
| 10 | The first trustee's grant is removed: the page says so without a press, offers no approval, and the withdrawal works |
| 13 | Admin page: entering is saved but its answer is lost, another trustee withdraws it, the first presses again: the page does not say "Sent" |
| 17 | Admin page, for each refusal in 7.6: the page and the line are read again, and the words stay. A second trustee whose page shows nothing waiting is refused, then sees the change |
| 18 | The **stored** audit row's `action` for entering, approving each kind, and withdrawing |

- A test that expects a refusal must assert **which** one. Several refusals share a status code, and a wrong seed looks the same. (It happened while probing the draft: the users had not been inserted, and most refusals were for the wrong reason.)
- Call a test "proven" only if you broke the code it guards and saw it fail.
- Any run without `env -u DATABASE_URL` writes to the database on :5432. Check the machine's load first; 6.39d's session may be testing.

### Before the first real Pariwar

Both trustees need an account with `trustee_panel` **in that Pariwar**; a grant in another one does not count. `-597` item 5 names DR and KB for now. Until both exist, no amount can be set there and no drive approved. The runbook step (10.1) is what carries this.

### Not in this story

- Polls (row `7-22`), which leaves the decision to these two trustees.
- An email to the second trustee (DL3 B). Delivery of the code in production (R4).
- Computing the Deed's quorum. Changing any amount already stored.
- Guarding what is written in the emergency record by the database: the proposal row, which is guarded, is the proof.
- Translating the older English text of the page into the copy file.

### References

- `epics.md` Story 7.21 · `.decision-log.md` `2026-12-27-673`, `2026-08-16-123` to `-125`, `2026-12-16-597` item 5, `-598` DL2, `2026-12-26-668`, `-670`, `2026-12-28-696`, `-697`, `-704`, `2026-12-29-707`, `-708`
- `trustee-panel-routing-note-2026-12-26-second-approval-for-the-contribution-amount.md` · `deferred-work.md` (Story 10.13; code review of 7.20)
- The pattern to copy: `0240_disaster-decisions-and-two-account-end.sql`, `disaster-window/decisions.ts`, `apps/api/src/modules/disaster-window/`
- Code: `packages/domain/src/pool/fixed-amount.ts`, `fixed-amount-panel.ts`, `rbac/roles.ts`, `rbac-grants/holds-pariwar-role.ts`, `apps/api/src/modules/pool-fixed-amount/`, `apps/api/src/lib/optional-idempotency.ts`, `apps/admin/src/modules/pool-fixed-amount/`
- `_bmad/custom/load-bearing-invariant-checklist.md` families 2, 3, 5, 8, 9, 13

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story`, 2026-12-29.

### Debug Log References

- **Full run** (`ci:local`, a new PostgreSQL 16.16 container): 45 of 46 jobs green, the live-database job among them (domain 11,098, API 5,019, jobs 2,747 passed). **The unit job was RED:** three time limits in
  `bank-parsers` (`work.test.ts`), a package this story does not touch. Run alone it is green, 301 of 301. The red job had stopped before other packages, so all of them were run again to the end: green (admin 3,762,
  mobile 4,103, contracts 2,117).
- **Broken on purpose:** 57 guards (domain 16, database triggers 17, API 9, admin page 15). Two were not noticed at first (a refusal kept when the waiting change is the person's own; the focus not pulled back from
  someone who moved on). Tests were added; all 57 are caught.
- **Browser pass** (Task 9): a production build of the console, three signed-in people, Chromium and WebKit, 41 of 41 each. Not shown: a real passkey, a screen reader, a delivered code.

- **After the code review (R1 to R3), 2026-12-29:**
  - `ci:local` on a new PostgreSQL 16.16: 44 of 45 jobs green, the live-database job among them (domain 11,137, API 5,019, jobs 2,747 passed). **The unit job was RED** again on three time limits in `bank-parsers`, which this story
    does not touch: alone it is green, 301 of 301. Every package the red job had skipped was then run to the end: green (admin 3,776, mobile 4,103, API 1,821, jobs 1,832).
  - **Broken on purpose:** 33 database rules (in copies of the throwaway database) and 21 page guards, all caught. The first round found four unnoticed page guards (one was a line that did nothing: removed; three got tests), and two
    policy changes that only the catalog test saw: `INSERT … RETURNING` also asks the SELECT policy, so the probe has no RETURNING now.
  - **Browsers:** the real page with stubbed server answers, 20 of 20 in Chromium and WebKit (focus after each loss, by mouse and by keyboard; the draft and its key). Not shown: a screen reader.

- **Rebased 2026-12-29 onto main `d13a64aab`** (13.9, 6.42 and 7.24 had landed): 15 commits, each compared with its original: identical changes, but for the catalog note. The copy from before is `backup/7-21-pre-rebase-2026-12-29`.
  - **Migration `0264` is now `0269`** (`when` 1798287120000). Main has `0265` and `0266`, and a database that had them would have skipped `0264` without a word. Rows `6-39d` and `13-6a` hold `0267` and `0268`: if this story lands first,
    each of them must take a number and a `when` above `0269`. Where this file says `0264`, read `0269`. **Catalog 82 -> 83,** 120 keys (13.9 took 82); `6-39d` holds 83 too, and the later one to land changes it.
  - **Checked again on a new PostgreSQL 16.16.** `ci:local` without a database: 41 checks green, only the unit job red, on three time limits in `bank-parsers` (alone 334 of 334). With a database: API 5,075, domain 11,318, jobs 2,821,
    public 906. Two tests of `field-worker/log.spec.ts` ran out of time beside another run; alone 4 of 4. Every package the red unit job skipped is green (admin 3,796, mobile 4,246), and so is `a11y-axe`.
  - Commit ids in the records above are the old ones:

  | Before | Now | Commit |
  |---|---|---|
  | `eaffb1174` | `74659a9e7` | decision(2026-12-29-707): story 7.21 |
  | `c4e73a7f3` | `75c85a149` | records(7.21): story created, v1.1 |
  | `57999ca95` | `9b071f2cc` | decision(2026-12-29-708): story 7.21 validation |
  | `b61172ab8` | `376dda54f` | records(7.21): validated, v1.2 |
  | `594893a6e` | `01dc46ebb` | records(7.21): dev-story started, ready-for-dev -> in-progress; ledger 2026-12-2 |
  | `849f1b6c0` | `8289f18d1` | feat(7.21): migration 0264 and domain |
  | `a6f73bfa6` | `49eeeb52b` | feat(7.21): contracts and API |
  | `19a67fbd4` | `068cbcab8` | feat(7.21): admin |
  | `2d9b07f32` | `84bad8b0a` | docs(7.21): runbooks, PRD FR-15, architecture, epics and deferred work |
  | `a8265390b` | `80baaa603` | fix(7.21): admin |
  | `548c5113f` | `6f66be2aa` | records(7.21): built, in-progress -> review; story v2.0; ledger 2026-12-29h; rec |
  | `c1cd10e7a` | `186afb9d2` | records(7.21): code review |
  | `3e4b743ba` | `0eec75e08` | fix(7.21): code review R1, R2 |
  | `beb688cae` | `b9718866d` | test(7.21): code review R3 |
  | `c40ee6747` | `f4e100587` | records(7.21): R1 to R3 fixed |

### Completion Notes List

- Story context created 2026-12-29 (`bmad-create-story 7.21`), validated the same day. No code.
- **Built 2026-12-29.** One trustee enters a change, which sets nothing; a different one approves it, and the amount is written in the same transaction; any trustee withdraws one that waits. The server and
  migration `0264` both hold it. `pariwar_admin` has lost both keys. The one-person routes, the attestor list and its picker are gone.
- **"Still waiting" is one function,** `fixedAmountProposalStatus`: the page, the line on every page, entering, approving and withdrawing all use it. The line and the page are tested on the same eight cases.
- **Choices the story left open:**
  - The guard also refuses the app role an `entered_at` or `approved_at` that is not the database's clock. Otherwise 168 hours, and "not before the approval", could be stated freely.
  - A date asked for that is already past is stored as "as soon as allowed".
  - The amount page is read through the existing `requireAnyPermissionHook`, which does what Task 4.3 asks (no denial line for a reader with one key), instead of a copy of `declareOrRecord`.
  - `authz.forbidden` is shown as X9 "Only a trustee…" and reads the page again: a trustee who lost that role but has another one there no longer holds the key, so the route refuses first.
  - An emergency sent to the plain approval route, and an unknown change, have plain server words of their own; the page cannot cause either.
- **Found in the browser pass and fixed:** in Safari the focus fell to the page body after "Send for approval", because Safari gives a clicked button no focus.
- ✅ Resolved review finding [medium]: R1, a lost draft was thrown away when somebody else's change set the same amount.
- ✅ Resolved review finding [medium]: R2, the focus fell to the page body when a waiting change could no longer be approved.
- ✅ Resolved review finding [medium]: R3, the policy regression tests for `pool_fixed_amount_proposals`.
- **Before the first real Pariwar:** two trustees need an account with `trustee_panel` there (runbook §2.4a). The runbook's two-trustee re-sign is still owed.

### File List

- `_bmad-output/implementation-artifacts/deferred-work.md` (changed)
- `_bmad-output/planning-artifacts/architecture.md` (changed)
- `_bmad-output/planning-artifacts/epics.md` (changed)
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` (changed)
- `apps/admin/src/api/client.ts` (changed)
- `apps/admin/src/api/hooks.ts` (changed)
- `apps/admin/src/modules/pool-fixed-amount/ChangeForm.tsx` (new)
- `apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx` (changed)
- `apps/admin/src/modules/pool-fixed-amount/MissingAmountBanner.tsx` (changed)
- `apps/admin/src/modules/pool-fixed-amount/WaitingChange.tsx` (new)
- `apps/admin/src/modules/pool-fixed-amount/i18n-en.ts` (changed)
- `apps/admin/src/modules/pool-fixed-amount/local-datetime.ts` (changed)
- `apps/admin/src/modules/pool-fixed-amount/shared.tsx` (new)
- `apps/admin/src/routes/FixedAmountRoute.tsx` (changed)
- `apps/admin/src/routes/RootLayout.tsx` (changed)
- `apps/admin/tests/_amount-page.tsx` (new)
- `apps/admin/tests/cycle-freeze-page.test.tsx` (changed)
- `apps/admin/tests/first-amount-page.test.tsx` (changed)
- `apps/admin/tests/fixed-amount-page.test.tsx` (changed)
- `apps/admin/tests/fixed-amount-route.test.tsx` (changed)
- `apps/admin/tests/missing-amount-banner.test.tsx` (changed)
- `apps/admin/tests/settings-write-idempotency-header.test.ts` (changed)
- `apps/admin/tests/waiting-change.test.tsx` (new)
- `apps/api/src/audit/audit-sink.ts` (changed)
- `apps/api/src/lib/optional-idempotency.ts` (changed)
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts` (changed)
- `apps/api/src/modules/pool-fixed-amount/handlers.ts` (changed)
- `apps/api/src/modules/pool-fixed-amount/index.ts` (changed)
- `apps/api/src/modules/pool-fixed-amount/notification-hook.ts` (changed)
- `apps/api/src/server.ts` (changed)
- `apps/api/tests/integration/_contribution-amount-fixture.ts` (changed)
- `apps/api/tests/integration/claims/cycle-freeze.spec.ts` (changed)
- `apps/api/tests/integration/pariwar-provisioning.spec.ts` (changed)
- `apps/api/tests/integration/pool-fixed-amount/_world.ts` (new)
- `apps/api/tests/integration/pool-fixed-amount/first-amount.spec.ts` (changed)
- `apps/api/tests/integration/pool-fixed-amount/fixed-amount.spec.ts` (changed)
- `apps/api/tests/integration/settings/lost-commit-answer.spec.ts` (changed)
- `apps/api/tests/unit/audit-log-sink.test.ts` (changed)
- `docs/runbooks/multi-pariwar-provisioning.md` (changed)
- `docs/runbooks/observability-log-sink.md` (changed)
- `packages/contracts/src/pools/fixed-amount.ts` (changed)
- `packages/contracts/tests/pools-fixed-amount.test.ts` (changed)
- `packages/domain/migrations/0264_two-trustees-fixed-amount.sql` (new)
- `packages/domain/migrations/meta/_journal.json` (changed)
- `packages/domain/src/ids/index.ts` (changed)
- `packages/domain/src/policies/index.ts` (changed)
- `packages/domain/src/policies/pool-fixed-amount-proposals-rls.ts` (new)
- `packages/domain/src/pool/errors.ts` (changed)
- `packages/domain/src/pool/fixed-amount-panel.ts` (deleted)
- `packages/domain/src/pool/fixed-amount-proposals.ts` (new)
- `packages/domain/src/pool/fixed-amount.ts` (changed)
- `packages/domain/src/pool/index.ts` (changed)
- `packages/domain/src/rbac/permissions.ts` (changed)
- `packages/domain/src/rbac/roles.ts` (changed)
- `packages/domain/src/schema/index.ts` (changed)
- `packages/domain/src/schema/pool_fixed_amount_emergency_attestations.ts` (changed)
- `packages/domain/src/schema/pool_fixed_amount_proposals.ts` (new)
- `packages/domain/src/schema/pool_fixed_amount_schedule.ts` (changed)
- `packages/domain/tests/integration/_helpers.ts` (changed)
- `packages/domain/tests/integration/claim/drive-amount-set.spec.ts` (changed)
- `packages/domain/tests/integration/pool/_amount-acts.ts` (new)
- `packages/domain/tests/integration/pool/contribution-binding.spec.ts` (changed)
- `packages/domain/tests/integration/pool/drive-target-obligation-isolation.spec.ts` (changed)
- `packages/domain/tests/integration/pool/fixed-amount-proposals-concurrency.spec.ts` (new)
- `packages/domain/tests/integration/pool/fixed-amount-proposals.spec.ts` (new)
- `packages/domain/tests/integration/pool/pool-first-amount.spec.ts` (changed)
- `packages/domain/tests/integration/pool/pool-fixed-amount-concurrency.spec.ts` (changed)
- `packages/domain/tests/integration/pool/pool-fixed-amount.spec.ts` (changed)
- `packages/domain/tests/integration/rls/pool-fixed-amount-proposals-policy-regression.spec.ts` (new)
- `packages/domain/tests/pool/fixed-amount-panel.test.ts` (deleted)
- `packages/domain/tests/pool/fixed-amount.test.ts` (changed)
- `packages/domain/tests/rbac/permissions.test.ts` (changed)
- `packages/domain/tests/rbac/roles.test.ts` (changed)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (changed)
- this file (changed)

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-29 | 1.0 | Created. DL1 to DL7 proposed, not answered. Not validated. |
| 2026-12-29 | 1.1 | DL1 to DL7 answered, all A (`2026-12-29-707`). Not validated. |
| 2026-12-29 | 1.2 | Validated: 11 findings, 6 of them must-fix, all applied. Six more wordings (`2026-12-29-708`). |
| 2026-12-29 | 2.0 | Built (`bmad-dev-story`): Tasks 0 to 10 done, in-progress -> review. Not pushed. Not code-reviewed. |
| 2026-12-29 | 2.1 | Direct code review: 3 medium patch findings retained as action items by BigDev (option 2); 0 fixed, 0 newly deferred, 2 dismissed. Independent layers failed due to usage limits. 420 focused tests passed; 2 regression probes reproduced R1/R2. Status review -> in-progress; sprint tracking synchronized. |
| 2026-12-29 | 2.2 | Addressed code review findings - 3 items resolved (R1 to R3). in-progress -> review. The fixes themselves are not reviewed. Not pushed. |
| 2026-12-29 | 2.3 | Rebased onto main `d13a64aab`: migration `0269`, catalog 83. Checks run again, green. Status unchanged: review. Not pushed. |
| 2026-12-29 | 2.4 | Second code review (`bmad-code-review`, three layers over three parts): D1 and P1 to P8 fixed (`f00033349`), X17 added (`-723`); fix diff reviewed twice. Full checks green but for the `bank-parsers` time limits (334 of 334 alone). Status unchanged: review. Not pushed. |
| 2026-12-29 | 2.5 | Browser pass of the review fixes: 48 of 48 in Chromium and WebKit, stubbed server answers; the page before the fixes fails 44. No code changed. Status unchanged: review. Not pushed. |
| 2026-12-29 | 2.6 | Tests for the review's second-round changes, and PRD FR-15 relabelled (`b03d29786`). No product code changed. Status unchanged: review. |
| 2026-12-30 | 2.7 | LANDED on `main`: PR #440, fast-forward `d13a64aab..5ecb5a17f`, 23 commits, `scripts/land.sh 440`. `ci.yml` on the PR tip run `52583275006`, 53/53 on attempt 1; `main`'s own run `52586430781`, 53/53 on attempt 1. review -> done. Nothing is deployed. |
