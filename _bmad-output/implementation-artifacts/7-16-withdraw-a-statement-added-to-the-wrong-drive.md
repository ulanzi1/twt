---
baseline_commit: c329403c9
---

# Story 7.16: Withdraw a bank statement added to the wrong drive `[CORRECTIVE]`

Status: done

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.16 at c329403c9 (= origin/main, fetched), worktree .claude/worktrees/7-16-withdraw-a-statement,
branch story/7-16-withdraw-a-statement-added-to-the-wrong-drive. The branch tracks origin/main: push the first time with an explicit refspec. `pnpm install` is NOT done there.
v1.1 (2026-12-30) - VALIDATED: 15 findings, all applied. DL1 to DL10 and the words ANSWERED, all as recommended (`2026-12-30-729`). Nothing waits for an answer.

NUMBERS, seen 2026-12-30 over main and the local branches. Re-take each one immediately before writing it:
  decision id: -729 is this story's; next free -730 | migration: NONE | permission key: NONE | feature flag: NONE | ADR: none new (0035 gets an addendum)
  roster row: none new (Row 81 (e) gets a dated line at landing) | ledger letter: this branch holds 30n and 30o (6.41's branch has 30g to 30l, 7.22's 30m)
  shared files: 6.41's branch also changes `audit-sink.ts`, `apps/admin/src/api/client.ts` and `hooks.ts`; whoever lands second rebases over them

"Read" = read in the code at c329403c9. NOTHING here was run or reproduced: Task 0.3 does that. Line numbers drift, so functions are named instead.
-->

## Story

As a **member of the Trust's staff looking after a Sahyog Drive**,
I want to take back a bank statement that was added to the wrong drive, or whose list has a wrong line,
so that it does not stand in for the right family's statement, or keep a payment confirmed that the family never received.

**Done when:** B's file is added to drive A by mistake, and a reviewer withdraws it on the screen. Drive A then waits for its own statement. A member of A who was confirmed only
on B's file is on the review list, and a reviewer can decide about them there. Nothing about that member changed before the reviewer decided.

**"A reviewer"** below is whoever holds `reconciliation.review`: the finance officer or the Pariwar Admin. The same two may withdraw, and one person may do both (`-729` item 11).

## What is wrong today

A file in the wrong drive cannot be taken back. It does two kinds of harm (`2026-12-26-659` item 4):

1. **It counts as that drive's statement from after the close.** Members are then offered for rejection although their family's statement was never read, and the drive can become
   "Verified" on it.
2. **It can confirm a member who paid the wrong family.** A member of A who paid B's family is confirmed in A, because B's file is there.

Story 7.17 left the same gap for a list: once accepted, a wrong line in it cannot be taken back (`staff-bank-statement-list.md`, "Rollback").

## What was found (this shapes the story)

| # | Fact | Where (read) |
|---|---|---|
| F1 | ⛔ **Withdrawing alone would make "add it again" useless.** A saved line's id is made from the drive and the parser's id, and saving skips an id that exists. If a file is withdrawn and the same file is added again, **no line is saved**: the lines still belong to the withdrawn one | `entries.ts` `deriveStatementLineId`, `persistStatementEntries` |
| F2 | ⛔ **The same skip loses lines of a GOOD file.** Families send a file every few days, each holding the earlier days again. Lines the two files share are saved once, under the first. Withdraw the first, and those payments vanish from the second, which is already "read" and never fetched again | the same; `matcher-worker.ts` Phase 2 |
| F3 | A list's lines do not have this problem: their id already holds the statement's id | `deriveListLineId` |
| F4 | ⛔ **No screen can reach a confirmed payment.** The review list holds open cases only, and the page opens a case only from that list. *Reverse* works only in the same visit, right after confirming | `listOpenReconciliationCases`; `ReconciliationReviewRoute.tsx` |
| F5 | ⛔ **The matcher never confirms a member twice.** Once a confirmation existed, even a reversed one, the matcher skips that member for good. After a reversal only a person can confirm them | `hasConfirmedContribution`; `listExistingVerdictKeys`; Phase 4 |
| F6 | A REJECTED member is still matched. If the right statement arrives later and shows their payment, they are confirmed by themselves, unless the drive is Verified by then | `claimMatcherVerdict`; `foldPaymentStates` |
| F7 | A mismatch names a bank line. While B's file sits in A, members of B who paid correctly are told *"it went to a different pool than your assigned one"*. **Seven readers** take any such event as true for ever: three in `history.ts`, one in `self-verify.ts`, the review list, the case detail, and the matcher's "already said" set | `bankStatementEntryId` in the payload |
| F8 | The matcher's "already said" set goes by drive, member and reason, not by line. If F7's readers stop counting a mismatch on a withdrawn line and this set does not, a REAL mismatch with the same reason on a good line is never recorded | `verdictKey(…, reason)` |
| F9 | The matcher loads the lines in Phase 3 and writes verdicts later, one transaction each. A withdrawal can commit in between. A trustee's confirm has the same gap: the line is picked before the lock is taken, and only the CASE is asked again | `matcher-worker.ts`; `postConfirm`, `assertStillOpen` |
| F10 | "Has it been dealt with?" and "does it count as read?" are each one function (`isUnread`, `countsAsRead`), fed by `ReadStatements`, whose fields are required so that a forgetful reader does not compile | `settlement-read.ts` |
| F11 | A request closed with "the same file has been read since" points at another statement. If THAT one is withdrawn, the deposits are unchecked again and nobody is warned | `closeTranscriptionRequest`; `isClosedUnread` |
| F12 | Nothing in most files says whose account it is (7.14 F10; 7.19: some print an account number, HDFC's text and Canara's CSV do not). So the system cannot find a wrong file by itself: a person must notice | 7.19, "What this story does not do" |
| F13 | A Verified drive never goes back (`-652` DL12), takes no more verdicts, and is not on the Bank statements page | `settle.ts`; `statement-drives-read.ts` |

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-26-659`**: *"`-652` lets only a FAILED file be set aside, so a good file in the wrong drive needs its own act … Its own create-story settles who may withdraw, what
  happens to confirmations resting on the file, and whether any of it is the Panel's."*
- **`2026-12-26-652`** third dated line: *"⛔ No automatic give-up"*; a set-aside file *"never counts as the statement from after the close"*. Setting aside does not change here.
- **ADR-0035** (Trustee-ratified, `2026-08-01-071`): the matcher never takes a confirmation back. The only way is a trustee's review-and-reverse, with a reason.
- **`2026-12-26-652`** second dated line, item 3: a reversed payment stays on the review list until a trustee decides it.

## Decisions - ANSWERED, all A (`2026-12-30-729`)

| # | Question | A (recommended) | B |
|---|---|---|---|
| DL1 | Who may withdraw? | **Whoever may set a statement aside today**: the finance officer and the Pariwar Admin (`reconciliation.review`), with a fresh code. *Cost:* the helpline person who notices their own mistake must ask one of them. | The helpline too. *Cost:* one person could add a statement, let it confirm payments, and take it back. That is the Panel's question, not ours. |
| DL2 | What happens to a payment confirmed only on the withdrawn file? | **Nothing by itself. It goes on the review list, and a reviewer decides**, with the *Reverse* action they have today. Until then the member still reads "confirmed", and the drive cannot become Verified. *Cost:* a wrong "confirmed" stands until somebody looks. | Take all of them back at once. *Cost:* every such member gets the "being re-checked" message, also when the withdrawal was itself a mistake. It changes the ratified ADR-0035, so the Panel first. |
| DL3 | …and if another statement of the drive shows the same payment? | **Then nothing is wrong and nobody is asked**: same payment number, same amount, money in. *Cost:* none seen. | Ask every time. *Cost:* after a mistaken withdrawal, a reviewer would have to decide hundreds of good payments by hand. |
| DL4 | When does it go on the list? | **At once**, and the case says whether the drive's statement from after the close has been read. A member who paid the wrong family can then still be told before the drive closes. *Cost:* a reviewer may act too early; F5 then means confirming that member by hand. The case tells them to wait. | Only after the close, once the right statement is read. *Cost:* the member hears of it when it is too late to pay the right family. |
| DL5 | Which statements? | **Any statement of an open or closed drive** that was not set aside, closed or withdrawn already: read, empty, waiting, failed, or waiting for staff. Not in a Verified drive (F13). *Cost:* see Stops, 1. | Only read ones. *Cost:* somebody who sees their mistake at once must wait for the file to do its harm first. |
| DL6 | Which reasons? | **Three fixed ones, no free text:** it belongs to another drive; it is not from this family's account; its list has a wrong line (only for a statement read from a list). *Cost:* no room for an unusual reason. | Free text. *Cost:* the log is permanent, and free text can carry names. |
| DL7 | Undo? | **None. Add the file again.** With Task 1 that brings everything back: the lines, the late statement, and every confirmation (DL3). *Cost:* somebody must still have the file. | An "un-withdraw" button. *Cost:* a second act with its own races, for a rare case. |
| DL8 | Saved lines (F1, F2) | **Each statement keeps its own lines** (the statement's id goes into the line's id, as for a list). Where several statements show one deposit, it is used and shown once. *Cost:* more rows: a family that sends six files has up to six copies in the table. | Keep one copy and repair it when a file is withdrawn. *Cost:* the good file must be fetched and read again, and that can fail. |
| DL9 | Who is told? | **Nobody new.** A member of B who was shown "wrong pool" because of the file goes back to what they saw before it (F7), in words that exist. *Cost:* nobody tells them that the earlier message was our mistake; if the drive is still open they may get the usual reminder. The family is not told either: staff must ask for the right file. | Tell them. *Cost:* new words for members or families: a Panel note first. |
| DL10 | A guard against withdrawing a GOOD file | **The confirm step says how many confirmed payments would be left without a statement.** For a file of another family that is close to none; a large number means "stop, this may be the right file". For a wrong line in the right file a large number is normal, and the words say so. *Cost:* one more read before the button. | No number. *Cost:* the one mistake that hurts most looks like any other. |

**The Panel gate (template section 0), applied: no question as recommended.** Who confirms, rejects or reverses does not change; what a member or family is told does not change; the
test for Verified gets stricter only where a payment has lost its evidence. `-659` keeps one thing for the Panel: one role that both ADDS a statement and decides payments on it. That is not done here.

### Words (staff only, English; answered in `-729`, use them exactly)

| # | Where | Words |
|---|---|---|
| W1 | Button | *"Withdraw this statement"* |
| W2 | Question | *"Why is it being withdrawn?"* |
| W3 | Reasons | *"It belongs to another drive"* · *"It is not from this family's account"* · *"Its list has a wrong line"* |
| W4 | Confirm step | always: *"This cannot be undone. The statement will no longer count for this drive, and its payments will no longer be matched."* Then, for the first two reasons: *"If the drive still needs a statement, the right one must be added. If you withdraw a right one by mistake, add it again. If the drive has closed, add a statement that runs up to today."* For the third: *"Then add the same file again, with a correct list."* |
| W5 | Confirm step, the count | none: *"No confirmed payment rests on this statement alone."* One: *"1 confirmed payment rests on this statement alone. The finance officer or the Pariwar Admin must decide about it, unless a statement added later shows it."* More: *"{count} confirmed payments rest on this statement alone. The finance officer or the Pariwar Admin must decide about each one, unless a statement added later shows it."* After "More", for the first two reasons: *"If this number is large, check again that this is the wrong statement."* After "One" or "More", for the third: *"Payments that the correct list shows will need no decision."* Not to be had: *"We could not count the confirmed payments that rest on it. Close this and try again."* |
| W6 | Done | *"The statement has been withdrawn."* |
| W7 | On the page afterwards | status *"Withdrawn"*, and *"{reason}. Withdrawn on {date} by {who}."* |
| W8 | Refusals | verified meanwhile: the line that setting aside has today. Set aside or closed meanwhile: *"This statement no longer counts already, so there is nothing to withdraw."* A list waits: *"A list for this file waits for a second person. Send it back first."* Reason does not fit: *"This statement was not read from a list."* Not found, busy, no display name: the lines that setting aside has today. Lost answer: *"The connection was lost, so the statement may have been withdrawn. The list has been reloaded."* |
| W9 | Review list | *"Confirmed on a withdrawn statement"* |
| W10 | The case | *"This payment was confirmed on a bank statement that has been withdrawn, and no other statement of this drive shows it."* Then one of three. Drive open: *"The drive is still open. Unless you know that the payment went to another family, wait for the statement from after the close."* Closed, `statementsChecked` false: *"This drive still needs a statement from after the close, or has one that has not been read yet. Wait for it: the payment may be in it."* Closed, `statementsChecked` true: *"This drive's statement from after the close has been read, and the payment is not in it."* |
| W11 | Every open member's case of that drive | *"A bank statement was withdrawn from this drive on {date}: {reason}."* |
| W12 | "Add a bank statement", confirm step (two lines change) | *"A file added to the wrong drive cannot be taken back yet."* becomes *"If it turns out to be the wrong drive, the finance officer or the Pariwar Admin must withdraw it."* |
| W13 | The case, a payment whose bank line has no usable payment number (added by the code review; `-729`, second dated line) | *"The system cannot search other statements for this payment, because its bank line had no usable number. It may be there. After Reverse, look for it in the list of deposits."* On such a case W10's first sentence stops after *"withdrawn."* and its third line is not shown; the two lines that say to wait stay. |

## Policy meaning (AI-10-1)

No condition on a member's benefit is added. One condition on a drive becomes stricter: it is not "Verified" while a payment rests only on a withdrawn statement. In the member's
words: *"If my payment was confirmed on a wrong bank statement, a person of the Trust looks at it before anything changes, and the drive is not called checked until they have."*
**Not checked against the Niyamavali:** its text is not in this repository. Story 7.12 checked its definition of "a skip" on 2026-12-26; nothing here changes when a payment counts as one.

## Acceptance Criteria

**AC1 - Each statement keeps its own lines (DL8).**
**Given** two statements of one drive that share lines, or the same file added twice
**When** both are read
**Then** each has all its own lines, and reading one again adds nothing
**And** `listEntriesForPools` gives a deposit once: of lines of ONE drive with the same number, amount, date and type it returns the one saved FIRST
(`created_at`, then the id). ⛔ Not the lowest id: ids are random, so the shown one would change when a copy arrives, and a page left open could no longer confirm it. A line with no number is never
merged, because everybody pays the same amount and two such lines may be two people
**And** the matcher's verdicts for files that do not overlap are the same as before.

**AC2 - Withdraw.** `POST /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/withdraw` with `{ reason_code }`: admin session, scope, `reconciliation.review` at the
Pariwar, step-up context `statement_withdraw`. It appends `reconciliation.statement-withdrawn` (`{ poolId, statementEventId, reasonCode, withdrawnAt }`, strict, pool stream, `actor_id` = the person).
- `lockPaymentDecisions` first; then everything is asked again under it, on every attempt, the stream's head before the statement's events.
- 409, each with its own code: already withdrawn (asked FIRST, so a lost answer asked again hears it); set aside, or closed by staff; the drive has settled; a list for it waits for a second
  person; the "wrong line" reason for a statement not read from a list.
- Unknown, another Pariwar's, or not an upload: one uniform 404. The id is lower-cased. No display name: 409, nothing written.
- Audited, refusals included: ids and codes only.
- After the answer the matcher is told: `onResponse: [firePendingMatchEnqueue]`, as an accepted list does. The result therefore carries the `cycleId` too (`setStatementAside`'s does not).

**AC3 - The count (DL10).** `GET …/statements/:statementEventId/withdrawal`: the same key, no step-up, answers `{ confirmed_payments }`: how many live confirmations would be left with no
other statement of the drive behind them. A number only, no member. It is AC5's set with this statement withdrawn too, LESS AC5's set now: a payment confirmed on an earlier, already
withdrawn statement counts when only a copy in THIS one still backs it. It uses AC5's own rule, never a second one. Audited.

**AC4 - It no longer counts.** `ReadStatements` gains a **required** `withdrawn` set, and `isUnread` and `countsAsRead` ask it. So a withdrawn statement:
- does not hold the drive, is never the statement from after the close, and answers nobody's request to staff; its own request is closed;
- has the status `withdrawn`, first in `STATEMENT_STATUSES`, in domain and contracts;
- is never fetched again; its lines are never saved after the withdrawal, never marked read, and it takes no list, no closing and no setting aside;
- gives no line to the matcher, to the case's list of deposits, to "which banks were read", or to `handReadStatements` (that one asks only whether a list was accepted, so it needs its own test). **Its saved lines stay in the table**: AC5 and AC6 need them.
- With it the only late statement, the drive waits as `no_statement` again and offers nobody for rejection.
- A request closed as "read in another statement" counts as unread again for the trustee's warning once that other statement is withdrawn (F11). The event holds its id
  (`readStatementEventId`), but `STATEMENT_EVENT_COLUMNS` does not read it yet.

**AC5 - A confirmed payment that lost its statement (DL2 to DL4).** One function in domain answers: which live confirmations name a line of a withdrawn statement, where no counting
line of the SAME drive has the same number and amount and is a `credit`? A confirmation whose number the member typed (`utrFromMember`) has no number of its own: it always needs a person.
- `foldPaymentStates` takes that set as a **required** argument and gives such a payment its own resolution, `statement_withdrawn`. It is **not resolved**: the settle sweep waits with
  `unresolved_contributions`.
- The review list shows it as a `mismatch` case, reason `statement_withdrawn`, raised at the LATEST withdrawal of a statement that held the line or a copy of it.
  It is not offered as "no statement entry" as well.
- **A member who already has a row** (an older mismatch, a screenshot) keeps ONE row, and this state wins: type `mismatch`, reason `statement_withdrawn`, no over-payment amount. A screenshot stays attached.
- The row is `derived`: it sorts last, here and on Trustee-Lite, and shares the one place in five kept for such rows. Otherwise one mistaken withdrawal fills the 50 rows of the page.
- The case's `status` stays `confirmed` and it keeps `confirmed_event_id`, so today's *Reverse* works on it as it is. The page opens it with Reverse chosen and offers no other action:
  the other three would answer "already resolved". ⚠ `foldPaymentStates` no longer says `confirmed` for it, so the detail must map the new resolution to `confirmed`.
- After the reversal it is an ordinary reversed payment: a reviewer confirms it on another line, or rejects it. The page must offer those at once: the action panel keeps its state for as long as
  the case key is the same, so its React key must also change when the case stops being such a one.
- When a statement that shows the payment is read, the case goes away by itself.
- **Until a reviewer reverses it, nothing changes for the member or on the public page:** no event, no message, no other status.
- No withdrawn statement in the drives read: no extra query beyond the events already loaded.

**AC6 - A mismatch that rests on a withdrawn line stops counting (DL9).** One shared helper answers "which of these line ids belong to a withdrawn statement?", asked only when there is a
mismatch at all. All seven readers of F7 use it.
- ⛔ **It looks in the LINE's own drive, found from the line's id, never in the member's.** A "wrong pool" line is by definition in another drive. The review list does not load the events of a Verified
  drive, and the case detail loads only its own drive's, so neither may answer this from what it has loaded.
- A member of B told "wrong pool" because of B's file in A reads what they read before the mismatch, in the history, the note, the self-verify screen and the review list.
- The matcher may say the same reason again when a GOOD line shows it (F8).
- A mismatch on any other line is untouched.

**AC7 - Nothing slips through while a statement is being withdrawn (F9).** Under the lock, before any verdict is written, the line's statement is asked once more, in the LINE's own drive (AC6; all drives of a cycle share the lock):
- the matcher writes neither a confirmation nor a mismatch on such a line, does not mark that drive's statements as read in this run, and the next run decides afresh;
- a reviewer's confirm on such a line is refused: 409 `reconciliation_review.statement_withdrawn`, *"That deposit is in a statement that has been withdrawn. Reload and choose again."*
- ⭐ **the ordinary late press gets the same answer.** A page opened before the withdrawal and used after it never reaches the lock: the line has left the case's list, and `postConfirm` answers 400
  *"The bank-statement entry does not belong to this case"*. Before that answer, ask whether the line belongs to a withdrawn statement of this drive.
- On two real connections, a withdrawal against (a) the matcher's save, (b) its confirmation, (c) its read event, (d) a reviewer's confirm, (e) settling: whoever is second sees the first.

**AC8 - The page.** With `can_withdraw` (from the server), every statement DL5 allows has W1. The form asks for a reason (the third only when it was read from a list), shows W5 and W4, then acts.
The parts of W4 and W5 that depend on the reason appear once one is chosen.
While the count loads or has failed, the button that acts is off.
- A step-up holds the act and repeats it after the code, a lost answer reloads the list, "already withdrawn" is shown as done, and the focus goes where it goes for setting aside.
- An open form whose statement can no longer be withdrawn closes and says so. A `failed` statement shows both buttons.
- W7's line comes FIRST in `detailOf`: a statement read from a list would otherwise still show its deposit count, and not who withdrew it.
- The two W12 lines change; nothing else in the helpline's form does.

**AC9 - What a reviewer sees.** W9 and W10 on the case. Which W10 line shows is decided by the review list's own `statementsChecked` (a counting statement from after the close is read, and none is
unread). ⛔ Not by what was read SINCE the withdrawal: staff may add the right file first and withdraw the wrong one after, and the case would then say "wait" for ever.
The warnings, the banks line and the list lines that an open case has show on this case too, although its `status` is `confirmed`: they say what else may hold the payment.
W11 on every open member's case of the drive, as a fact beside the banks line, not a warning: it blocks nothing.
W13 on a case whose bank line has no usable number (code review): nothing was searched, so the case does not say that no statement shows the payment.

**AC10 - End to end, on a live database, with the real matcher and sweeps.** ⚠ No settle sweep between steps 1 and 2: with a1 rejected and a2 confirmed, A would be Verified, and the withdrawal refused.
1. B's file is added to A after A's close and read. a2, a member of A who paid B's family, is confirmed; a1, who paid A, is offered as "no statement entry" and rejected.
2. It is withdrawn: A waits with `no_statement`; a2 is on the review list, still confirmed; a member of B who was "wrong pool" no longer is.
3. A's own file is added and read: a1 is confirmed, in spite of the rejection (F6). The sweep waits with `unresolved_contributions`, because of a2.
4. A reviewer reverses a2 and rejects them, on the screen's own route: the sweep settles A.
- **The right file first:** A's own file is added and read, then B's is withdrawn: a2's case says that the statement from after the close has been read (AC9).
- **A wrong line:** a list is withdrawn, the file is added again and a correct list accepted: only the payment of the wrong line is still a case.
- **Two withdrawals:** files 1 and 2 share a line that confirmed a member; file 1 is withdrawn (no case, count 0), then the count for file 2 is 1, and withdrawing it raises the case.
- **A Verified neighbour:** B's member is "wrong pool" on a line in A; the file is withdrawn, A settles, and that member's mismatch still does not count.
- **The mistaken withdrawal:** a right file is withdrawn, then the SAME bytes are added again: lines are saved, no case is left, no confirmation was touched, and the drive settles.
- **F2:** files 1 and 2 share lines; file 1 is withdrawn; a member whose payment is in both stays resolved, and one not yet matched is confirmed from file 2.
- Mutations, each must go **red**: the statement's id out of the line's id; `withdrawn` out of `isUnread`, and out of `countsAsRead`; the new resolution counted as resolved; the withdrawn lines
  given to the matcher; the question of AC7 left out; the matcher's "already said" set unfiltered;
  the line's statement asked in the MEMBER's drive (AC6, AC7).
- `statement-wrong-drive-live.test.ts` has a test named *NOT FIXED (row 7-16)*. It stays true without a withdrawal: rename it, and add the withdrawal beside it.

**AC11 - Records.** Row 81 (e) gets its MET line **at landing**, not before. ADR-0035 gets a dated addendum. Both runbooks say how to withdraw, and the helpline's
also says to check that a statement is this family's before anyone is rejected (`-729` item 12). Every item under Stops has an owner.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 DL1 to DL10 and the words are answered: `2026-12-30-729`.
  - [x] 0.2 `git fetch`; diff `c329403c9..origin/main` over "Files to change"; re-read what moved. `pnpm install` in the worktree.
  - [x] 0.3 Reproduce on :5433 with the real matcher, before fixing: **F2** (the same file added twice to one drive: the second has no lines of its own) and **F5**. If either does not
        reproduce, stop: DL8 or DL4 rests on it.
  - [x] 0.4 Baseline: run the specs under "Tests that will feel this" and write down the result.
- [x] **Task 1 - Lines per statement (AC1).** Do this first and alone; it changes what every reader gets.
  - [x] 1.1 `deriveStatementLineId(poolId, statementEventId, parsedEntryId)`. Keep the namespace: the name inside it changes, so no old id can come out again. ⛔ Do not touch the parsers, their
        `entry_id` or the golden files.
  - [x] 1.2 The one-deposit-once rule in `listEntriesForPools`, in SQL (`DISTINCT ON`, a line with no number keyed by its own id, the first by `created_at` and then the id), so that the copies never reach Node. Correct the comments that
        say a second upload adds nothing (`entries.ts`, the table's header, `ReconciliationStatementReadPayloadSchema`).
  - [x] 1.3 Time the read on :5433 with one drive, 5,000 lines and six overlapping statements, before and after. Write the numbers here. **Measured 2026-12-30 (test server, 15 reads each):** before, 5,000 lines saved once, median 10 ms, worst 22 ms; after, 30,000 lines saved, one of each deposit given, median 86 ms, worst 103 ms.
- [x] **Task 2 - The event and the act (AC2, AC4)**
  - [x] 2.1 Schema, type, list and map in `events.ts`; `packages/events/src/registry.ts`; the reason codes in domain, mirrored in contracts with a lockstep test.
  - [x] 2.2 `ReadStatements.withdrawn`, `STATEMENT_EVENT_TYPES`, `foldStatementFacts`, the status, `isTranscriptionRequestOpen`, F11 (with its new column).
  - [x] 2.3 `withdrawStatement` in a new `statement-withdraw-write.ts`, shaped like `setStatementAside`, its result with the `cycleId`. Then every other writer about a statement refuses a withdrawn one: `appendStatementRead`,
        `appendStatementReadFailed`, `persistStatementEntriesUnlessSetAside`, `setStatementAside`, and 7.17's writers (they ask `statementStatus`; prove it).
  - [x] 2.4 The writers fence (`back-prove-input-writers-fence.test.ts`) counts 29 `events_log` insert sites: 30 now, reviewed on purpose. ⛔ Never supply `occurred_at`.
- [x] **Task 3 - Payments and mismatches (AC5, AC6)**
  - [x] 3.1 New `withdrawn-lines-read.ts`: the withdrawn statements of some drives; which line ids belong to one; the confirmations of AC5; the count of AC3 ("as if this one were withdrawn too").
        ⛔ It imports only `reconciliation/events.ts`, `contribution/read.ts` (the confirmation's keys and `hasLiveConfirmation`; it does not import `history.ts`), the
        schemas and ids: `contribution/history.ts` will import it, and `matcher-reads.ts` already imports `history.ts` (a cycle that typecheck does not see).
  - [x] 3.2 `foldPaymentStates` with its required second argument, and its three callers: `readPoolSettlement`, `listOpenReconciliationCases`, `getReconciliationCaseDetail`.
        `isNoStatementEntry` leaves the new resolution out, as it does `reversed`. The row for a member who already has one, `derived`, and the detail's `status`: AC5.
  - [x] 3.3 The seven readers of F7. In the review list the newest mismatch that still COUNTS gives the reason, the date and the amounts, not simply the newest. A case with no mismatch left, and
        no screenshot, is not a case.
  - [x] 3.4 `listEntriesForPools` leaves out the lines of withdrawn statements, BEFORE it merges copies: a copy in a good statement must survive.
- [x] **Task 4 - The matcher (AC4, AC7)**
  - [x] 4.1 Phase 1 reads the withdrawn statements beside the set-aside ones; Phase 2 skips them.
  - [x] 4.2 `claimMatcherVerdict` takes the line's id (its `poolId` is the MEMBER's drive, not the line's) and can answer `statement_withdrawn`: release the claim, add the drive to `unfinishedPools`, count it as `noop`, no alarm.
        ⛔ Do not `recordResult` as the other skips do.
  - [x] 4.3 `appendConfirmedContribution` asks too, under its lock, and throws a typed error: that covers the reviewer's race. `translateWriteError` maps it, and `postConfirm` gives the same answer for the late press (AC7). ⛔ `matcher-write.ts` keeps exactly
        its two exports; the error class lives beside `PaymentAlreadyConfirmedError`.
- [x] **Task 5 - The API (AC2, AC3, AC5, AC9)**
  - [x] 5.1 Contracts: the request, the answer, the count; `StatementStatus`; on a statement `withdrawn: { reason_code, at, by } | null`; `can_withdraw`; on the case `withdrawn_statements` and
        `statements_checked`, both optional.
  - [x] 5.2 The two routes, each with its `preHandler` array written out: the `human-actor` and `access-wrapper` gates read it statically. The handlers copy `postSetAside`. Audit types.
        The names of the people who withdrew join the one lookup in `getDrives`.
  - [x] 5.3 Regenerate `openapi/v1.yaml`; compare it with anchors resolved.
- [x] **Task 6 - The screens (AC8, AC9)**
  - [x] 6.1 `StatementDrivesList.tsx`: a third kind of open form. Its "is the open form still valid?" test and its frozen copy of the flags name `set-aside` and `failed` today: both need the new kind.
  - [x] 6.2 Client, hook (`useStatementsChanged` reloads the right lists already), `errors.ts`, `i18n-en.ts`. The count is never served from the cache of an earlier opening.
  - [x] 6.3 `ReconciliationReviewRoute.tsx`: W9 to W11, Reverse alone on such a case, and the panel's key (AC5). `StatementFacts` and `warningsOf` ask for `status === 'open'` today: such a case shows them too. ⚠ Trustee-Lite prints the raw reason code; it does so for every reason today.
- [x] **Task 7 - The journeys and mutations of AC10.** Record each mutation you ran and what went red. Only those may be called "proven red".
- [x] **Task 8 - Walk it** in Chromium and WebKit, by yourself: a finance officer withdraws with the keyboard only; the helpline sees no button; the same person opens the case from the list, reverses it, and is then offered Confirm and Reject.
- [x] **Task 9 - Records (AC11).** ADR-0035; `helpline-bank-statement-files.md` ("Rollback") and `staff-bank-statement-list.md` ("Rollback"); `epics.md` 7.16; `deferred-work.md`; the ledger. Also the three places that say a file cannot be taken back: the head comment of `StatementDrivesList.tsx`, ADR-0035's 7.14 addendum
  (by the new one) and the comment above the test of AC10.
- [x] **Task 10 - Full checks**: `pnpm turbo run lint test typecheck`, `pnpm microcopy:check`, `pnpm microcopy:test`, then `ci:local` on a fresh database, before a PR.

### Review Findings

`bmad-code-review 7.16`, 2026-12-30, at `164143cc1`: Blind Hunter, Edge Case Hunter and Acceptance Auditor over `main...HEAD` (by reading; nothing was run). 28 findings raised: 3 decisions, 8 patches, 2 deferred (the second found while fixing), 12 dismissed, the rest duplicates. None found for the Panel.

- [x] [Review][Decision] (medium) A case whose confirmation has no usable bank number says the payment "is not in" the statement, but nothing looked for it — `findConfirmationsWithoutStatement` marks every `utrFromMember` or numberless line as lost without searching (`withdrawn-lines-read.ts:174`, as AC5 says). So W10's third line can be false, also after the same file is added again, and *Reverse* is the only action offered. W5's "unless a statement added later shows it" and "Payments that the correct list shows will need no decision" are untrue for these too. **→ A (BigDev): the case says that it could not search (W13).**
- [x] [Review][Decision] (medium) The check the runbook asks for cannot be done — `helpline-bank-statement-files.md:53` says "Open it and look at whose account it is"; "Open this file" exists only for a statement that waits for staff (`waitingFile` refuses every other). `-729` item 12 relies on this check before anyone is rejected. **→ A: the runbook says whom to ask, and to do nothing while unsure.**
- [x] [Review][Decision] (low) One staff sentence was never answered — "This statement has been withdrawn meanwhile, so it cannot be set aside." (`bank-statements/i18n-en.ts:120`), outside W1 to W12. **→ A: kept.**
- [x] [Review][Patch] (medium) Both runbooks promise too much for "add the same file again": "everything comes back by itself" is untrue for a confirmation with a typed or missing number; a list must be added again; staff hold no copy (the runbook says delete it), so the family must send it; and after the close an old file added again counts as the statement from after the close [`docs/runbooks/helpline-bank-statement-files.md:49`, `docs/runbooks/staff-bank-statement-list.md:81`] **→ Fixed, steps 2 and 5 too.**
- [x] [Review][Patch] (low) The matcher keeps the line in `claimedEntryIds` and the number in `confirmedUtrs` when it leaves a withdrawn line to the next run, so another member with the same number in a later drive can get a false `entry_already_claimed` in that run (a later run can still confirm them) [`apps/jobs/src/matcher/matcher-worker.ts:447`, `:501`] **→ Fixed: the number stays held for the run, and nobody is told that it is taken. The first fix (forget it) was taken out: a later drive could then be confirmed on it.**
- [x] [Review][Patch] (low) AC4 asks for a test of `handReadStatements` with a withdrawn statement; there is none, and removing the filter turns nothing red [`packages/domain/src/reconciliation/reconciliation-review-read.ts:1188`] **→ Fixed.**
- [x] [Review][Patch] (low) The live F8 assertion does not repeat a reason: `m3` had no verdict before, so the `wrong_pool` it checks is the first [`apps/jobs/tests/statement-wrong-drive-live.test.ts:227`] **→ Fixed.**
- [x] [Review][Patch] (low) Two assertions cannot fail: the count after a reversal is asked of a statement already withdrawn (returns 0 early), and "no acceptance" passes a random `transcriptionId`, so it answers `not_found` before asking about the statement [`packages/domain/tests/integration/reconciliation/statement-withdraw.spec.ts:499`, `:352`] **→ Fixed: the count after a reversal has its own test; the acceptance assertion is removed, for no list can wait on a withdrawn statement.**
- [x] [Review][Patch] (low) The "first saved, not lowest id" test lets the lowest-id mutant survive about 1 run in 8 (random ids), and no test gives one copy a time and the other none [`packages/domain/tests/integration/reconciliation/statement-withdraw.spec.ts:248`] **→ Fixed.**
- [x] [Review][Patch] (low) The `DELIBERATE` block for looking names up when shown does not name the withdrawal (checklist families 8 and 9) [`apps/api/src/modules/reconciliation/statement-drives.handlers.ts:68`] **→ Fixed.**
- [x] [Review][Patch] (low) AC11 says every item under Stops has an owner; Stop 3 has "None proposed" [this file, Stops] **→ Fixed.**
- [x] [Review][Defer] (medium) A file read by the system counts as the statement from after the close by its upload time, whatever days it covers [`packages/domain/src/reconciliation/settlement-read.ts:233`] — deferred, pre-existing; row `7-18` (the days a statement covers). Withdrawing and adding again makes it easier to hit
- [x] [Review][Defer] (low) A confirmation the matcher could not write still holds its number for that run, so another member with the same number can be told `entry_already_claimed` [`apps/jobs/src/matcher/matcher-worker.ts`] — deferred, pre-existing; owner BigDev

Dismissed (12): one numberless deposit backing two members (accepted, `-729` item 13, `7.12-CR2-W2`); the count not checked again at the press (DL10 as answered; every payment still goes to a reviewer); a mismatch message queued just before a withdrawal (seconds wide; DL9); a repeated mismatch message held back (needs the same reason again within about an hour); a failed or unread file may be withdrawn at once (DL5); a request closed as "read in another" is not reopened (AC4); the button shows while a list waits (AC8, W8); rows saved with the old line ids (nothing is in production); withdrawn lines are kept (AC4, trap 2); an unknown id on the count read is not audited (AC2's "refusals included" is for the act); the curly apostrophe in W3 (the file's convention); copies merged by day, not full date (in the ADR and the completion notes).

**The fixes were reviewed before they were committed** (the same three layers over the fix diff, then the edge-case reviewer again). Two medium faults, both fixed: two runbook steps still contradicted the new rule, and nothing tested that the API sends the flag. One narrow risk in the first matcher fix, which was replaced (above). The last round found nothing above low; its two points are fixed.

**A fresh reader then read the two commits** (`94d12fec3`, `7726e1c05`) and found three medium faults. Two were in the helpline runbook, both fixed: step 5 let a reviewer reverse and reject before the right statement was read, and nothing said that a reversed payment is never confirmed again by the system. The third was the screen's own words:

- [x] [Review][Decision] (medium) The confirm step still says "If you withdraw a right one by mistake, add the same file again" and "Then add the same file again, with a correct list" (W4). In a closed drive an old file added again counts as the statement from after the close. These are answered words (`-729`). **→ A (BigDev): the first sentence is changed (`-729`, last dated line). The list sentence stays: a list's days are checked.**

**The nine deliberate breaks** of the first fixes, each red: the skip of a left number removed; the API's flag removed; the lowest id shown; the full date compared instead of the day; a withdrawn statement kept in the hand-read list; `unsearchable` never set; the page ignoring the flag; the "already said" set unfiltered; the left number's drive marked read. The API test asserts only `payment_unsearchable: false`: a handler that always sent `false` would pass it.

**Left as they are:** W5 still says "unless a statement added later shows it" and "Payments that the correct list shows will need no decision", which is not true of a line with no usable number (the runbooks say so). W13 says "the list of deposits": the page calls it *Bank entries near the window*, and two deposits of one day and amount cannot be told apart there.

## Dev Notes

### Traps

1. ⛔ **Marking the statement is the easy half.** Without Task 1 the repair ("add it again") saves nothing and says nothing, and a good file can lose payments (F1, F2).
2. ⛔ **Do not delete the withdrawn lines.** The app role may, and it looks tidy. AC5 and AC6 find out through those rows what a confirmation rested on.
3. ⛔ **Do not reverse anything automatically**, and do not write a rejection. DL2.
4. **Withdrawn is not set aside.** Setting aside is for a file that FAILED on two days, and its warning says *"this member's payment may have been in it"*. Do not reuse that event, its reasons or its count.
5. **Two sets and one status.** `isUnread` and `countsAsRead` decide what holds a drive and what counts; the status is for people. Changing only the status fixes the page and not the drive.
6. **Ask again under the lock, on every attempt.** 7.12's review found the missing second question twice, 7.14's once.
7. **The matcher's claim key holds the line's id.** With the old ids a file added again met its own old key and was skipped. Task 1 cures that too; 4.2 must not bring it back.
8. **Drizzle and correlated subqueries:** two tables with a column of the same name gave a condition that is always true once (Epic 6). Read the ids first, then filter by the set.
9. **A strict answer with a new field or status fails in an admin tab opened before the deploy**, until it is reloaded. Accepted since 7.14: nothing is in production.
10. **`microcopy` scans admin code, comments and test ids:** "receipt", "report" and "invoice" fail there.
11. **Safari gives a clicked button no focus**, and jsdom keeps the focus on a disabled one. Check the focus in Task 8, not only in tests.
12. **A line's drive is not always the member's** (AC6, AC7). A check in the member's drive passes every same-drive test and misses exactly the "wrong pool" case.
13. `vitest -t` is a regex: parentheses match nothing, and everything is skipped green. For unit runs type `env -u DATABASE_URL`.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/domain/src/reconciliation/entries.ts` | One copy of a line per drive; every line returned | AC1; leaves out withdrawn lines | The parsers' ids; list lines; inserts in parts |
| `…/events.ts`, `packages/events/src/registry.ts` | Ten `reconciliation.*` types | One more | Existing schemas |
| `…/settlement-read.ts` | DL4's conditions; one answer to "resolved?" | `withdrawn`; the new resolution | The order of the wait reasons |
| `…/statement-read-write.ts` | The matcher's events, setting aside | Each refuses a withdrawn statement | `empty` then a read with rows |
| `…/statement-withdraw-write.ts`, `…/withdrawn-lines-read.ts` | new | Tasks 2.3, 3.1 | - |
| `…/matcher-reads.ts`, `matcher-write.ts`, `payment-decision.ts` | "Already said"; one deposit, one member; the lock | AC6, AC7 | Two exports in `matcher-write.ts`; `matchPool` is not touched |
| `…/reconciliation-review-read.ts` | List and detail | AC5, AC6, AC9 | Order; one place in five for derived rows; case keys; `memberCaseExists` |
| `…/statement-drives-read.ts` | The page's list | The withdrawn facts | No query per statement |
| `packages/domain/src/contribution/{history,self-verify}.ts` | Any mismatch counts for ever | AC6 | Green before held before red; the limits of 500 |
| `apps/jobs/src/matcher/matcher-worker.ts` | Skips read and set-aside files | Task 4 | One file's failure never stops the run |
| `apps/api/src/modules/reconciliation/{routes,statement-drives.handlers}.ts`, `reconciliation-review/handlers.ts`, `audit/audit-sink.ts` | - | Task 5 | The upload, set-aside and list routes |
| `packages/contracts/src/reconciliation/*` | - | 5.1 | `.strict()`; no `@twt/domain` import |
| `apps/admin/src/modules/bank-statements/*`, `routes/ReconciliationReviewRoute.tsx`, `api/{client,hooks}.ts` | - | Task 6 | The step-up loop; the case-keyed state |

No new library, so no version research was done. No migration: the event log takes a new type, and `bank_statement_entries` keeps its columns.

### Tests that will feel this

`domain/tests/reconciliation/{payment-resolution,matcher-invariants,matcher}.test.ts` (one pins `deriveStatementLineId`);
`domain/tests/integration/reconciliation/{matcher,review-queue-read,statement-drives-read,statement-set-aside,statement-transcription,self-verify-read}.spec.ts`;
`domain/tests/integration/contribution/{member-history,pending-match-members,live-confirmation-parity}.spec.ts`; `domain/tests/integration/alert/{settle-cycle,payment-decision-races}.spec.ts`;
`domain/tests/contribution/canonical-financial-truth.test.ts`; `jobs/tests/{reconciliation-match,matcher-races-live,pool-lifecycle-live,statement-wrong-drive-live}.test.ts`;
`api/tests/integration/reconciliation/*.spec.ts`; `api/tests/unit/back-prove-input-writers-fence.test.ts`; `contracts/tests/{reconciliation,reconciliation-review}.test.ts`; `events/tests/smoke.test.ts`;
`admin/tests/{bank-statements,reconciliation-review,reconciliation-statement-warnings,trustee-lite}.test.tsx`.

Fixtures: `apps/api/tests/integration/reconciliation/{_journey,_office,_staff}.ts` drive the real routes, reader, matcher and sweeps; `statement-wrong-drive-live.test.ts` already opens two drives in
one cycle. The close and settle sweeps touch every Pariwar: use `_journey.ts`'s scoped pool.

### Lessons carried from 7.14, 7.17 and 7.19

- A required field makes every reader that forgets it fail to compile. Hence `withdrawn` and the second argument of `foldPaymentStates`.
- One question, one function: the count (AC3), the settle read, the list and the detail must agree.
- 7.14's review found that the matcher could save a file's lines after it was set aside. The same race is AC7 (a).
- Review the fix diff as well as the first diff.

### What this story does not do

- It does not find a wrong file by itself (F12), and does not move one to the right drive: somebody adds it there, as today.
- It does not ask which of the family's accounts a statement is from, or which days it covers (row `7-18`).
- It does not touch a Verified drive, and does not give a trustee a way to search for any confirmed payment: only the ones that lost their statement are listed.
- No message to a member or a family, no new permission.

### Stops found on the way

| # | Stop | Effect | Owner |
|---|---|---|---|
| 1 | **A drive that became Verified on the wrong file stays Verified** (F13). A member rejected on it has no way back: the drive takes no verdict, a rejected case cannot be reopened, and the page does not show the drive | The harm of point 1 above, if nobody notices in the checking period | **Accepted** (BigDev, `-729` item 12): `-652` DL12 stands, and the runbook tells reviewers to check the statement first |
| 2 | One deposit with NO payment number can back two members, once per copy (`7.12-CR2-W2`). DL8 makes copies the rule instead of the exception | Only by a trustee's hand, on two copies of one line. Rare: a file whose payments show no number goes to staff | BigDev, with `7.12-CR2-W2` (`-729` item 13); no change here |
| 3 | The helpline has nowhere on the page to say "this is the wrong drive"; they must tell somebody | As today; the runbook says whom | BigDev; no change proposed |

### References

- [Source: `.decision-log.md`, `2026-12-30-729` (this story's answers)]
- [Source: `.decision-log.md`, `2026-12-26-652` with its three dated lines, `-659`, `-660`, `-667`; `2026-12-27-691`; `2026-12-28-692`, `-694`]
- [Source: `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`, the addenda of 7.12, 7.14, 7.17; "Recovery, not automatic reversal"]
- [Source: `_bmad-output/implementation-artifacts/7-14-staff-statement-upload-screen.md`, F4, F10, DL6, AC8, Stops; `7-17-…`, "What this story does not do"]
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (e)]
- [Source: `docs/runbooks/helpline-bank-statement-files.md`, `staff-bank-statement-list.md`]
- [Source: `_bmad-output/planning-artifacts/epics.md`, Story 7.16]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story`, 2026-12-30.

### Debug Log References

**Reproduced before any code (Task 0.3), on a live database with the real matcher.** F2: the same file added twice to one drive; the second was marked read and had no line of its own (0 saved). F5: a confirmed member was reversed and the same payment shown again in a new file; the matcher confirmed nobody.

**Baseline (Task 0.4):** domain 431, jobs 75, API 115, contracts, events and admin 121: all green.

**Mutations run (Task 7).** 24, each on a scratch copy, against the two unit files and `statement-withdraw.spec.ts`. All 24 went red; only these may be called "proven red":

| # | What was broken | # | What was broken |
|---|---|---|---|
| M1 | the statement's id out of the line's id | M13 | lines with no number merged |
| M2 | `withdrawn` out of `isUnread` | M14 | a number the member typed counts as backed |
| M3 | `withdrawn` out of `countsAsRead` | M15 | any type of line backs a payment |
| M4 | the new resolution counted as resolved | M16 | a waiting list does not stop a withdrawal |
| M5 | withdrawn lines given to the matcher | M17 | the matcher's save does not ask |
| M6 | AC7's question left out of the matcher's claim | M18 | the read event does not ask |
| M7 | AC7's question left out of the confirmation writer | M19 | the self-verify reader forgets |
| M8 | the "already said" set unfiltered | M20 | F11 forgotten |
| M9 | the line asked in the MEMBER's drive (AC7) | M21 | no lock |
| M10 | the same (AC6, review list) | M22 | the latest withdrawal of a copy ignored |
| M11 | the same (AC6, history) | M23 | the case no longer says `confirmed` |
| M12 | the shown copy chosen by id | M24 | a screenshot keeps the reason of a dropped mismatch |

M14 survived the first time: the test used a line with no number at all. It now also uses a line whose number cannot be used, with a second statement that shows the same one.
⚠ Not mutated: the screens, the routes and the worker's own branch (they have ordinary tests).

**Full checks (Task 10), 2026-12-30, test server:** `ci:local` on a fresh copy and a fresh Postgres 16.16, at `bf2b55e7c`: 45 of 45 jobs green, none rerun (lint, typecheck and tests of every package, the live-database suites and a11y among them); `microcopy:check` clean, `microcopy:test` 453.

**Walk (Task 8), 2026-12-30:** the real API, seeded through the shipped routes, reader and matcher; Chromium and WebKit (Playwright, headless, Linux). Same result in both. The finance officer withdrew with the keyboard only: focus on the first reason, back to the button after *Close*, into the code panel when held, on the outcome line at the end.
The helpline saw no button, and the new words of W12. The same person opened the case from the list, saw W9, W10, W11 and *Reverse* alone, reversed it, and was then offered all four actions with nothing left in the fields.
One thing seen, there before this story: in Chromium the focus falls to the page after *Send the code* in the shared code panel; WebKit keeps it on the button. It is the same for every act that uses that panel. Not changed here.

### Completion Notes List

- 2026-12-30: created by `bmad-create-story 7.16`: ultimate context engine analysis completed, comprehensive developer guide created. The code was read at `c329403c9`; nothing was run.
- 2026-12-30: validated by `bmad-create-story validate 7.16`, reading only, at the same commit; nothing was run. F12 was not checked again.
- 2026-12-30: built by `bmad-dev-story 7.16`. What it came to:
  - **Lines:** every statement keeps its own; `listEntriesForPools` gives one deposit once, the first saved, in SQL. It also takes the DAY of a line's date, for the same payment may carry a time in one file and none in another.
  - **One module for "what rested on it"** (`withdrawn-lines-read.ts`): the settle read, the list, the case and the count ask the same function. No withdrawn statement in the drives read: no query more.
  - **The act** is `withdrawStatement`. Every other writer about a statement refuses a withdrawn one.
  - **The list and the case** choose the newest mismatch that still counts by its own date. Before, a screenshot newer than the mismatch could hide its amounts, depending on the order of the rows. A screenshot whose mismatch no longer counts loses the reason it had copied from it.
  - **The matcher** frees its claim and leaves the drive's statements unread for the next run.
- **Three things for BigDev to see; none waits for an answer:**
  1. **One staff sentence that W1 to W12 did not have.** Somebody who sets a statement aside just after a colleague withdrew it now reads: *"This statement has been withdrawn meanwhile, so it cannot be set aside."* Without it the page would say that the connection was lost.
  2. **W4 says "by mistake", which the wording gate forbids in members' copy.** It is a staff sentence and it was answered, so it is on the gate's allow-list, that sentence in that file only.
  3. **OpenAPI did not change** (Task 5.3): none of the staff statement routes is in it, before or now.
- One test of Story 7.12 changed its meaning: a held deposit's copy in a later statement is no longer offered, so naming it answers 400, not 409 (`review-decision-guards.spec.ts`).
- Row 81 (e) is NOT met yet: at landing (AC11).

**Commit ids after the rebase** (2026-12-30, onto `5dbc27719` after 6.41 landed, then onto `b527b6ad2`, its last records line). The text above and the ledger cite the ids from before it; all 17 commits were replayed with the same added and removed lines.

| Before | After | Before | After |
|---|---|---|---|
| `400f99049` | `383e66c56` | `bf2b55e7c` | `920f5c9f2` |
| `0126deb95` | `5652b5375` | `164143cc1` | `e227c92bb` |
| `11694da33` | `3c7707ae8` | `08c004df1` | `14df3b055` |
| `218982f89` | `ea192c073` | `94d12fec3` | `f79be4d72` |
| `3174265ac` | `2621960bb` | `7726e1c05` | `81e13e091` |
| `2441c1401` | `fe469b998` | `b9778fd23` | `9132a6747` |
| `b7dc98b54` | `e0afbc3d5` | `b8715119d` | `9065eb4ca` |
| `ffd2965f7` | `aa37b4682` | `21ff142d5` | `266e3c7a0` |
| `aa8f7a4c0` | `68fa6f95e` | | |

### File List

**New**

- `_bmad-output/implementation-artifacts/7-16-withdraw-a-statement-added-to-the-wrong-drive.md`
- `apps/admin/src/modules/bank-statements/WithdrawStatement.tsx`
- `apps/api/tests/integration/reconciliation/statement-withdraw-end-to-end.spec.ts`
- `apps/api/tests/integration/reconciliation/statement-withdraw.spec.ts`
- `packages/contracts/src/reconciliation/statement-withdraw.ts`
- `packages/domain/src/reconciliation/statement-withdraw-write.ts`
- `packages/domain/src/reconciliation/withdrawn-lines-read.ts`
- `packages/domain/tests/integration/reconciliation/statement-withdraw.spec.ts`

**Changed**

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/bank-statements/StatementDrivesList.tsx`
- `apps/admin/src/modules/bank-statements/errors.ts`
- `apps/admin/src/modules/bank-statements/i18n-en.ts`
- `apps/admin/src/modules/bank-statements/index.ts`
- `apps/admin/src/modules/bank-statements/write-state.tsx`
- `apps/admin/src/routes/BankStatementsRoute.tsx`
- `apps/admin/src/routes/ReconciliationReviewRoute.tsx`
- `apps/admin/tests/bank-statement-client.test.ts`
- `apps/admin/tests/bank-statements.test.tsx`
- `apps/admin/tests/reconciliation-statement-warnings.test.tsx`
- `apps/admin/tests/statement-file.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/reconciliation-review/handlers.ts`
- `apps/api/src/modules/reconciliation/routes.ts`
- `apps/api/src/modules/reconciliation/statement-drives.handlers.ts`
- `apps/api/tests/integration/reconciliation/_office.ts`
- `apps/api/tests/integration/reconciliation/review-decision-guards.spec.ts`
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts`
- `apps/jobs/src/matcher/matcher-worker.ts`
- `apps/jobs/tests/reconciliation-match.test.ts`
- `apps/jobs/tests/statement-wrong-drive-live.test.ts`
- `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`
- `docs/runbooks/helpline-bank-statement-files.md`
- `docs/runbooks/staff-bank-statement-list.md`
- `microcopy.yaml`
- `packages/contracts/src/reconciliation/index.ts`
- `packages/contracts/src/reconciliation/reconciliation-review.ts`
- `packages/contracts/src/reconciliation/statement-drives.ts`
- `packages/contracts/tests/reconciliation.test.ts`
- `packages/domain/src/contribution/history.ts`
- `packages/domain/src/contribution/self-verify.ts`
- `packages/domain/src/reconciliation/entries.ts`
- `packages/domain/src/reconciliation/events.ts`
- `packages/domain/src/reconciliation/index.ts`
- `packages/domain/src/reconciliation/matcher-reads.ts`
- `packages/domain/src/reconciliation/matcher-write.ts`
- `packages/domain/src/reconciliation/payment-decision.ts`
- `packages/domain/src/reconciliation/reconciliation-review-read.ts`
- `packages/domain/src/reconciliation/settlement-read.ts`
- `packages/domain/src/reconciliation/statement-drives-read.ts`
- `packages/domain/src/reconciliation/statement-read-write.ts`
- `packages/domain/src/schema/bank_statement_entries.ts`
- `packages/domain/tests/integration/alert/payment-decision-races.spec.ts`
- `packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts`
- `packages/domain/tests/reconciliation/matcher-invariants.test.ts`
- `packages/domain/tests/reconciliation/payment-resolution.test.ts`
- `packages/events/src/registry.ts`

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created. DL1 to DL10 and W1 to W12 proposed; three stops named, no row minted |
| 2026-12-30 | 1.1 | Validated: 15 findings applied. DL1-DL10 and W1-W12 answered (`-729`). Which W10 line shows comes from `statementsChecked`, not from what was read since; the late press gets the right refusal; the line's own drive is asked; words by reason, naming who decides; one row per member; first saved copy; the count after an earlier withdrawal; four more journeys |
| 2026-12-30 | 2.0 | Built (`bmad-dev-story`): Tasks 0 to 10 done, row to review. 24 mutations red; walked in Chromium and WebKit; full `ci:local` on a fresh database 45 of 45. Not pushed |
| 2026-12-30 | 2.1 | Code review (`bmad-code-review`): 3 decisions, all A (`-729`, second dated line), 8 patches, 2 deferred; a fourth reader's faults fixed in the runbooks, and one W4 sentence changed on BigDev's answer. After the fixes: domain 299, contracts 45, jobs 87, API 127, admin 168 tests green, typecheck and lint 38 of 38, microcopy clean; 9 deliberate breaks of the fixes each turned a test red. Full `ci:local` not run again. Row stays review. Not pushed |
| 2026-12-30 | 2.2 | Rebased onto `5dbc27719` (after 6.41), then onto `b527b6ad2` (one records line). On the rebased branch: lint, typecheck and unit tests 81 of 81 tasks; on a fresh database the whole API suite (371 files, 5,205 tests), the domain reconciliation, settle and member-history specs (167) and the matcher's jobs specs (87); microcopy clean. Full `ci:local` not run: the pull request's CI covers the rest. Pushed; row stays review |
| 2026-12-30 | 3.0 | PR #444 LANDED on main by fast-forward, `b527b6ad2..ba93288ce`, 20 commits, `scripts/land.sh 444`; PR run `52712109981` 53/53 on attempt 3; `main`'s run `52719704396` 53/53 on attempt 2. Every failed attempt was the `test (rest)` job, on mobile screen tests of other stories; 7.16 changes no mobile file. Row done; Row 81 (e) MET. The rebase table's `After` ids are the ones on `main` |
