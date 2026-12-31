---
baseline_commit: a5c28288e
---

# Story 7.27: The Check of a Long List Does Not Run Out of Time `[CORRECTIVE]`

Status: done

**Decided:** the row (`2026-12-28-706` item 4); no second person when every check passes (`2026-12-28-692` Q2 A). DL1 to DL4, all as proposed (BigDev, `2026-12-30-743`). Nothing is open. No question for the Panel: how our own server does its work, and two staff sentences.

<!--
v1.2 (2026-12-30) - VALIDATED (bmad-create-story validate 7.27): 4 must-fix, 7 smaller, all written in. The mark `outOfTime` was tried in a scratch copy.
v1.1 (2026-12-30) - DL1 to DL4 answered.
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.27. Worktree .claude/worktrees/7-27-check-long-list, branch story/7-27-the-check-of-a-long-list-does-not-run-out-of-time, at a5c28288e.
Its upstream is origin/main: push with an explicit refspec.
NUMBERS, seen 2026-12-30, to be taken again before writing one: decision id -743 TAKEN by this story (-741 and -742 are on other branches) | migration next free 0274 (0273 is on the 6.43 branch) | permission key, flag, event type, ADR: NONE | READER_VERSION must NOT change.
"Tried" = built in a scratch copy of packages/bank-parsers and run there (removed since). "Measured" = on an 8-core Mac, made-up files. No repo code was written.
-->

## Story

As a **member of the Trust's staff**,
I want a long list to be checked by the system also when the server is busy,
so that nobody compares thousands of lines by hand because a clock ran out.

## Why this story exists

Staff add a list for a statement the system could not read (Story 7.17), and `checkListAgainstFile` compares it with the bank's file. Our own part of that work runs **on the server's own thread, in one piece, with two seconds by the clock**
(`OPEN_FILE_LIMITS.proofMs`). The clock also counts the time in which the machine did something else. So on a busy server a right list ends as `limits`: it is saved, a second person must count and compare every line, and the page says
*"The balances in this file do not prove it"*, which is not the reason. And while the check runs, the server answers nobody.

## What was found

| # | Fact | How known |
|---|---|---|
| F1 | **Reproduced.** 5,000 deposits, a right list, two busy programs per core: today's code answered `not_proved`, `limits` for one list, and for both of two sent together. With the change of DL1: `agrees`, every time | Measured |
| F2 | It is little work: about 0.25 s for 5,000 deposits on a quiet machine. The clock is what fails, ⛔ the size | Measured |
| F3 | **The server stands still meanwhile.** Longest stretch without an answer to anybody: 0.28 s for one list, 0.48 s for four at once on a quiet machine; 2.0 to 3.4 s on a busy one. With DL1: 0.03 to 0.06 s, and 0.19 s | Measured |
| F4 | `main`'s run `52798940686`, attempt 1, failed on this again (2026-12-30): two of the 5,000-deposit tests, `limits`. Its own CI job (`-706`) did not end it | GitHub log |
| F5 | **The family's upload and the matcher use the same functions and the same two seconds** (`readStatementFile` → `withinTime`). There `limits` sends a good file to staff, and at the matcher it counts as a failed reading (`recordFailure`, `parse`), which can end in staff setting a good file aside | Read |
| F6 | ⛔ **A thread of its own for our code is not a small change.** A `.ts` worker that imports another file starts neither under `tsx` nor under vitest (7.19 F21), and `check-list.ts` and `prove.ts` import `@twt/domain`. It would need a bundling step | Read |
| F7 | The two seconds are cut further by the opening: `withinTime` takes the EARLIER of two seconds from now and the opening's own 30-second end. A file that waited 20 s for a thread and was open after 10 has no time left at all | Read |
| F8 | **The largest files the limits allow** still have long single steps, because some loops never look at the clock. 99,000 CSV rows: 0.50 s in one step (`nearInTable` / `withNear`). 200,000 words of PDF: 0.26 s and 0.15 s | Measured |
| F9 | `limits` has FOUR causes, and only two are about time: the opening thread's 10 seconds; our own time; **a file that is too large or that the library cannot open** (a damaged PDF, one cut in half, 301 pages, 100,002 rows: all tried); **a fault of ours** (`fault`). The last two end the same way at every try. Today nothing in the answer tells them apart, but for the fault | Tried |
| F10 | `not_proved` means "count first, blind" in FOUR places of code and one of SQL. A new reason that is missed in one of them either shows the right count or accepts without one | Read |

## Decisions - ANSWERED, all A (`2026-12-30-743`)

| | Question | Decided | ⛔ Not taken |
|---|---|---|---|
| **DL1** | How does the check get enough time? | **A: in short turns, with 20 seconds.** After about 15 thousandths of a second the check lets the server do its other work, then goes on. Cost: seven files of the reader change form (⛔ what they decide), and a list may take some seconds longer when the server is busy | **B:** a thread of its own. Cost: a bundling step in the build, the tests and both apps (F6). **C:** only a longer limit. Cost: the server stands still for all of it |
| **DL2** | Also for reading a family's file (upload, matcher)? | **A: yes.** It is the same code (F5), and leaving it out would need both forms. Cost: the upload is tested again too | **B:** lists only. Cost: a good file can still go to staff because the server was busy |
| **DL3** | And if the time still runs out? | **A: nothing is saved.** The page says so, and offers to check again or to send the list to a second person. Cost: one more answer on the page, one more reason in the database (a migration) | **B:** saved at once for a second person, with the true reason. Cost: a busy minute again costs somebody a comparison of thousands of lines. **C:** only "try again". Cost: a file that never finishes has no way on |
| **DL4** | The words | **The two sentences of AC4 and AC5,** as written there | - |

## Acceptance Criteria

**AC1 - Short turns (DL1).** All of our own work on an open file runs in turns: after 15 ms or a little more it gives the thread back and goes on in a later turn of the event loop. Files in hand at the same time share ONE turn at a time, so four lists hold the server up no longer than one.

**AC2 - Twenty seconds of its own.** `proofMs` is 20,000 and counts from the end of the opening, ⛔ cut by the opening's 30 seconds (F7). Out of time and a fault of ours stay answers (`limits`, and `fault` with the class only), never an error. The thread's limits do not change.

**AC3 - No answer changes (DL2).** `readStatementFile` and `checkListAgainstFile` keep their inputs, their answers and `READER_VERSION`. `unchanged.test.ts` passes **unedited**, and so do the assertions of the other tests, but for the calls named in Task 1.4, the made-up clock, and the three timer legs of Task 1.6.

**AC4 - The sender reads the true reason (DL3).**
- **Only when the TIME ran out** (`-743` item 3: *"when the time still runs out"*): the check's answer carries `outOfTime: true`, set by the opening thread's 10 seconds and by our own 20, and by nothing else. ⛔ Not every `limits`: a file that cannot be opened, or is too large, never finishes, and *"check it again in a few minutes"* would be said about it for ever (F9). Those, and a fault of ours, go as today (AC6).
- **Given** a list whose check ran out of time, sent without `second_person`, **then** the answer is a 200 `{ outcome: 'not_finished' }`. Nothing is saved, the days are ⛔ asked for, the audit line is `statement_list_sent` with the code `not_finished`, and no number, amount or line stands in it.
- The page says: *"The system could not finish checking this list. Nothing was saved, and it does not mean that the list is wrong. Check it again in a few minutes. If this happens again, send it to a second person."* The button **Check the list** stays; **Send it to a second person** stands under the sentence, as for doubts.
- **Send it to a second person** needs the days (the database asks for them). ⭐ **The PAGE asks for them, before it sends:** with none entered it opens the two day fields with today's sentence *"The system cannot tell which days this file covers…"*, and no request goes out. ⛔ Not by waiting for the server's 422: that comes only after one more whole check, up to a minute. (Only after `not_finished`; after `doubts` the days are not needed, as today.)
- Filling the days in does not take THIS answer and its button away; changing the LIST does. ⛔ Without that the only button left is **Check the list**, which sends no `second_person`, and the person goes round for ever. After every other answer a change of the days clears it, as today.
- With `second_person: true` the system still checks first. If it finishes this time, that answer counts, like any other (accepted, disagrees, …); with days that are not the file's own it waits with `days`, as today. If its time runs out again, the list is saved and waits, with the reason `not_finished`.

**AC5 - The second person reads it too.** `waits_for: 'not_finished'` reads: *"The system could not finish checking this list, so a person must compare it with the bank's file."* Everything else is as for `not_proved`: they count first, blind; the right count is said nowhere before (⛔ the drives page either); then the whole list is open, with *"Compare every line with the bank's file."*; accepting without the count, or with another one, is refused.

**AC6 - `not_proved` keeps its meaning.** A file whose balances, headings or dates prove nothing, that no kept password opens, that is damaged or too large, or on which our own code failed (`fault`, logged as today), is answered and saved as today, with today's sentence.

**AC7 - The tests stop racing the clock.** No test of `packages/bank-parsers` fails because the machine is busy (Task 1.5, Task 4).

**Policy meaning (AI-10-1):** no condition on a member's benefit is added or changed. For a member who paid: *"A list of payments is checked by the system also when it is busy; if it cannot finish, a person compares it."* Not checked against the Niyamavali: there is no such condition to check.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; rebase if main has code; take the NUMBERS again; `pnpm install --frozen-lockfile` in this worktree. ⛔ Not at the same time as another change to `check-list.ts` or `prove.ts` (`7-18`, `7-26`).
  - [x] 0.2 `-743` is written in `.decision-log.md` on this branch: committed alone, before the code. Take its number again first.
- [x] **Task 1 - Short turns** (AC1, AC2, AC3)
  - [x] 1.1 RED first: the "turns" test and the "time of its own" test of "Tests".
  - [x] 1.2 New `src/turns.ts` (outline below). `pdfRows`, `rowsWithoutHeadings`, `proveTable`, `readTable`, `rowsOfFile`, `paymentsWithoutNumber`, `compare`, `pairOff` become generators: `inTime()` becomes `yield`, a call becomes `yield*`. ⛔ A callback (`flatMap`, `forEach`, `reduce`) cannot yield: make it a `for`. `inTime` is gone everywhere.
  - [x] 1.3 More `yield`s where a single step is long (F8; ⛔ tried only for the placing of PDF words): `nearInTable` and `withNear`, the counting of page heads and feet in `pdfRows`, its last part (the rows). Aim: on the largest files no step above about 50 ms on a quiet machine. Measure it, write the numbers down, ⛔ no test of milliseconds.
  - [x] 1.4 Tests that call `pdfRows`, `readTable` or `paymentsWithoutNumber` themselves run them through `atOnce(...)`. Nothing else in them changes.
  - [x] 1.5 `read-file-limits.test.ts`, "our own work … ends in time too": its made-up clock moves 5 ms at each look, which no longer reaches the limit. Move it further (100 ms). Comments that say "2 seconds": `open-file.ts`, `work.test.ts`, `read-file.ts` (`withinTime`), `pdf-rows.ts` (`inTime`).
  - [x] 1.6 **The mark `outOfTime?: true`** (AC4), tried: on `OpenedFile`'s `limits`, set by the TIMER in `run()` alone (⛔ the memory stop, a crash, the thread's own `limits`); carried by `openStatement` and `withinTime` (`OutOfTime` only, ⛔ a fault); handed out by `checkListAgainstFile` alone. ⛔ `readStatementFile` does not say it: its answers stay (AC3). `stop` is also given to `worker.once('error' | 'exit')`: called with their argument it would read as "late", so wrap it. Exactly three legs of `open-file.test.ts` then expect the mark: the thread that never ends, and the two `while (true)` legs of "an end after the lock was open".
- [x] **Task 2 - The upload and the matcher** (DL2): no code of their own. Run their suites: `upload-core.spec.ts`, `statement-lists*.spec.ts`, `reconciliation-match.test.ts`, `statement-wrong-drive-live.test.ts`.
- [x] **Task 3 - When it still runs out** (AC4, AC5, AC6)
  - [x] 3.1 `not_finished` in `TRANSCRIPTION_WAITS`, in the domain AND in the contracts (a test holds them equal), after `not_proved`.
  - [x] 3.2 Migration: drop and add again `statement_transcriptions_waits_for_check` and `statement_transcriptions_waits_with_cause` (0262): the new value in the list, and beside `not_proved` and `days` in the rule that asks for `covers_entered`. Hand-written, with its journal entry; the entry's `when` must be later than every one already on main (⛔ an earlier one is skipped without a word). If `6-43` (0273) or another row lands first, take number AND `when` again.
  - [x] 3.3 One function in the domain, `needsBlindCount(waitsFor)`, true for `not_proved` and `not_finished`. Use it in all of F10's places: `acceptStatementList` (`statement-transcription-write.ts`), `getList` (`statement-lists.handlers.ts`), `line_count` (`statement-drives.handlers.ts`); and the same test twice in `CheckList.tsx` (`isAlwaysOpen`, the "compare" sentence).
  - [x] 3.4 Contract: `{ outcome: 'not_finished' }` in `SendStatementListResponse`. Handler `postList`: `outOfTime` is asked BEFORE the days; every other `not_proved` as today. The comment on `statement_list_sent` in `audit-sink.ts`.
  - [x] 3.5 Page: `AddList.tsx` (`Finding`, the sentence, the button, the days asked by the page itself), `i18n-en.ts` (`waits`, the sentence). ⚠ The answer's sentence is chosen by a chain that ENDS in `t.doubts` (*"Dates and amounts agree…"*): a new outcome that is not named there says that, and the types do not notice.
- [x] **Task 4 - The other racing tests**
  - [x] 4.1 `work.test.ts`: "the longest cell" (200 ms) and "a great many times" (1.5 s) are backstops, ⛔ speed budgets. Measure them by the PROCESSOR's time (`process.cpuUsage()`), ⛔ the clock: time spent waiting for a busy machine is then not counted. Today, on a quiet machine: 14 thousandths of a second at most for the cells, 153 for the balances. New limits: 1 s and 1.5 s. ⛔ Not 2 s or more: the old code took 2 to 7 s, and a limit above that proves nothing. Show that each still fails with its old code put back (before `3037ddf4a`).
  - [x] 4.2 `open-file.test.ts`, "an end after the lock was open says so": 3 s for a thread to start is not enough on a full runner (seen at 6.39d, 6.42 and 13-10). Give that leg the full 10 s. ⛔ Do not let the thread end by itself instead: this leg is the only one that shows `opened` and `outOfTime` together (1.6).
  - [x] 4.3 `11b.18-CR-W8`: `seedPool` (`packages/domain/tests/integration/_helpers.ts`) names a pool with 3 characters of its id, and two can meet. Use the whole id. Its trigger names this row. A test that spells the old name out must be found first (`grep "P-2026-07-"`).
- [x] **Task 5 - Papers**
  - [x] 5.1 `packages/bank-parsers/README.md` ("What comes back is read on the SERVER's thread: 2 seconds…"): turns, 20 seconds, and the rule for new code: a loop over rows, words or lines yields.
  - [x] 5.2 ADR-0033: a dated note and a changelog line. ⛔ Do not edit the older notes that say 2 seconds.
  - [x] 5.3 `docs/runbooks/staff-bank-statement-list.md`: a row in the table "It says / What to do", and *could not finish checking* beside *do not prove it* under "Checking a list".
  - [x] 5.4 `deferred-work.md`: `11b.18-CR-W5`, `-W8` and the two "Owner: NONE" notes of 2026-12-30 about this package; and `13.6a-D9` and `6.41-CR-W5` (2), which are `-W8` seen again.
  - [x] 5.5 Story `7-26`: a dated line. Its AC3 has the Windows app use `withinTime`, `rowsOfFile` and `proveTable` *"unchanged"*; after this story the first is async and takes a generator, and the others are generators.
- [x] **Task 6 -** (done; the gate's result stands under Review Findings) Review; then lint, typecheck and tests of all packages, `microcopy`, the OpenAPI check; the full gate once, after the review. Look at both admin pages in a browser (Chromium and WebKit).

### Review Findings

Code review 2026-12-31, `a5c28288e..f6eb5aa1f`: Blind Hunter, Edge Case Hunter and Acceptance Auditor completed; duplicates merged. Three medium-severity patches; no decision needed, deferral or dismissed finding. BigDev chose option 1, apply every patch, after the findings were presented.

- [x] [Review][Patch] **7.27-CR-W1 (medium): Check the deadline before advancing work and before returning its final result.** `inTurns` advances the generator and returns a completed result before asking the clock. Reproduced through `withinTime` and `rowsOfFile`: advance the clock to 25,000 ms in the first queued turn and an Excel/text file with no headings returns `no_headings`, without `outOfTime`, despite its 20,000 ms limit. A final successful result can escape the same way. The API can consequently ask for days or save a version instead of returning the unsaved `not_finished` answer (AC2, AC4). Cover both an expired queued turn and expiry during the final step. [packages/bank-parsers/src/turns.ts:25]
- [x] [Review][Patch] **7.27-CR-W2 (medium): Yield inside the scan of a payment's neighbouring text.** `depositOf` yields before and after `numbersAround`, but the whole scan itself remains synchronous, as do its side scans. A real-worker check of a permitted 4,851,289-byte CSV, with three deposits and 99,000 undated footer rows, returned `agrees` while a `setImmediate` heartbeat observed about 105 ms without a turn. A permitted 18.99-million-character footer took 307–325 ms in the scan alone. Make the scan resumable while preserving numbers broken over two lines; counting total turns does not establish a bound on an individual step (AC1, Task 1.3). [packages/bank-parsers/src/check-list.ts:129]
- [x] [Review][Patch] **7.27-CR-W3 (medium): Yield during workbook discovery, before its existing row-scan yields.** Sheet conversion, `findHeading` and `hasLines` all run synchronously before `tableOfWorkbook` can yield. A permitted workbook shape of 200 rows by 5,000 `narration` cells (one million physical cells, two million counted by the worker, nine million characters) completes a single `rowsOfFile(...).next()` with `no_headings` and no yield. That step took 156–166 ms in the verifying run (about 230 ms in the independent review). Chunk heading/cell discovery and sheet/line discovery as well as the later no-heading scan (AC1, Task 1.3). [packages/bank-parsers/src/read-file.ts:172]

Review verification: local bank-parsers suite **399/399** and admin `statement-file.test.tsx` **54/54** passed. Deadline and long-step probes exposed the boundaries above despite those green suites; measurements are observations, not timing assertions. Existing API/domain live tests and the migration backstops were inspected, not independently run. The full gate remains open in Task 6. Touched invariant families 1, 2, 4, 5, 6, 8, 10 and 13 were checked; no separate invariant finding. The branch's migration 0274 `when` (1798287420000) is later than main's now-landed 0273 (1798287360000); preserve both journal entries when integrating.

Review patches applied: W1 checks the deadline on both sides of every generator step. W2 scans neighboring text in resumable 32 KiB parts, preserves arbitrary channel prefixes and broken numbers, and uses the resumable scanner for both sides. W3 yields during row conversion, heading/cell discovery, payment-line discovery and all three cell passes on a second sheet without headings. The independent follow-up reviews found no remaining defect. The new `review-boundaries.test.ts` has 17 passing cases; `unchanged.test.ts` passes unedited, and lint/typecheck are green. The original deadline/workbook tests failed before their fixes (the new scanner export did not yet exist in that first red run). Ordered scanner results matched the old scanner in 20,350 local comparisons and a separate 12,168-case independent probe. Longest observed steps on the patched probes: 8.9 ms for the 19M-character footer; 9.7 ms for the wide workbook. These are measurements, not test assertions. The full `ci:local` gate is running against the isolated `twt-7-27-review-pg` database on port 5441; its result is not recorded as green yet.

#### Second review, 2026-12-31 (on the branch and the three patches above, uncommitted)

Claude Opus 5.6 / Sonnet 5.6 session: Blind Hunter, Edge Case Hunter and Acceptance Auditor completed. No decision needed, 7 patches, 1 deferred, 8 dismissed. Probes ran on `twt-test`, `~/work-7-27-review`, made-up files. With the three patches there: `bank-parsers` 416 of 416, `statement-file.test.tsx` 54 of 54. The patched scanners gave no different answer by reading.

- [x] [Review][Patch] **7.27-CR-W4 (high): A small file with very many `Narration` columns stops the whole server for minutes.** `nearInTable` keeps every text cell of every row, and `withNear` joins columns times rows under one payment in ONE step (`textsOf`). Through `checkListAgainstFile`, CSV: 98 KB, 9.9 s without a turn and 1.1 GB; 215 KB, **186 s without a turn, 3.3 GB**, the answer after 203 s. Reachable: the upload reads such a file in 1 s as `not_proved` (102 KB, tried), so it waits to be typed, and staff's check then holds the server 14 s. The same code is on `main` (7.17, 7.28); AC1 is not met. [packages/bank-parsers/src/pdf-rows.ts `withNear`, src/read-file.ts `nearInTable`]
- [x] [Review][Patch] **7.27-CR-W5 (medium): A long foot still holds the server in one step, on the wrong-side path.** `paymentsWithoutNumber` gives a side's whole text to `findPaymentNumber`. Through `checkListAgainstFile`, a 4.85 MB CSV (under the 5 MB limit): **410 ms** without a turn; the function alone, 18.9 million characters: 2.6 s. CR-W2 split the other route only, so the README's "footer exception … now split" is true in part. Its "about 50 ms at most" is also untrue for very long cells (`readTable`, 300 rows of 64,000 characters: 618 ms). (AC1, Task 1.3) [packages/bank-parsers/src/check-list.ts:190, README.md:100-103]
- [x] [Review][Patch] **7.27-CR-W6 (medium): The turn-count floors no longer catch a missing `yield`.** CR-W2 raised the counts and the floors were not moved: now 30,420 against a floor of 4,890, 271,413 against 91,200, 23,323 against 4,690. With `depositOf`'s three `yield`s taken out, `turns.test.ts` passes 19 of 19. Set the floors again and prove each generator red again. [packages/bank-parsers/tests/turns.test.ts:66]
- [x] [Review][Patch] **7.27-CR-W7 (medium): A locked file keeps one of the two places while its passwords are fetched.** `passwords()` (database and key service, no time limit of ours) now runs inside `inPlace`. Two slow fetches: every other upload and check is told the reader is busy, unlocked files too. New with trap 2. [packages/bank-parsers/src/read-file.ts:54,64]
- [x] [Review][Patch] **7.27-CR-W8 (low): After `not_finished`, a second-person send that fails takes its button away.** `submit()` calls `edited()` before the send, and `onError` does not give the answer back. On `reader_busy`, likely just then, only **Check the list** is left and one more whole check is needed. (AC4) [apps/admin/src/modules/bank-statements/AddList.tsx:221]
- [x] [Review][Patch] **7.27-CR-W9 (low): The new crash test is close to its time limit.** 150 threads in turn under the package's 30 s: 22 to 26 s with two busy loops per core (passed 5 of 5). Give it a limit of its own. [packages/bank-parsers/tests/open-file.test.ts:37]
- [x] [Review][Patch] **7.27-CR-W10 (low): Replaced code stays in `src` for the tests only.** `numbersAround` (the oracle of `review-boundaries.test.ts`) and `findHeading` (used as a type) are second copies of the rules; a change to one is not seen in the other. [packages/bank-parsers/src/payment-number.ts:201, src/columns.ts:84]
- [x] [Review][Patch] **7.27-CR-W11 (high, found by the review of the fixes): A payment's line with very many cells is read again for each of its cells, in one step.** `depositOf` asked `numbersIn(cell, all)`, and each call asks all of `all` about NEFT. As on `main`: 98 KB, 843 ms without a turn; 391 KB, 13.7 s; it grows with the square. Fixed: asked once, and the cells read in turns: 16 ms; 1.9 million cells (3.7 MB), 61 ms. The answers are the same. [packages/bank-parsers/src/check-list.ts `depositOf`]
- [x] [Review][Defer] **A family file that only ran out of time counts at the matcher as a failed reading** [packages/bank-parsers/src/read-file.ts `readOpened`, apps/jobs/src/matcher/matcher-worker.ts] — deferred, pre-existing; AC3 keeps this answer unchanged.
- [x] [Review][Defer] **After `doubts`, a second-person send that fails takes the doubts and the button away** [apps/admin/src/modules/bank-statements/AddList.tsx `submit`] — deferred, pre-existing (7.17).

**Fixed (BigDev chose to apply every fix), 2026-12-31:**
- W4: at most 8 narration and 8 reference columns are read (`TEXT_COLUMNS`), and `withNear` takes a turn between them: 215 KB, 24 ms without a turn and 357 MB (was 186 s and 3.3 GB). ⚠ A file with more such columns has the further ones not read as text.
- W5: a side over 32 KB is asked line by line only: 4.7 MB CSV, 46 ms (was 410 ms). ⚠ There a number is not seen that only the whole rule finds (README).
- W6: floors set again. Each of the 28 generators had its own `yield`s removed: 27 turned a test red, `digitAtEdge` did not; a test was added and it does.
- W7: no place is held while the passwords are fetched; a locked file takes a place twice, by one deadline (as before this story).
- W8, W9, W10: as described. `findHeading` and `numbersAround` are gone from `src`.
- W4, W5, W7, W8, W11: each new test was seen red with its fix taken out.
- **Run on `twt-test`** (⛔ not on the Mac, BigDev): `bank-parsers` 426 of 426, `admin` 4,068 of 4,068, typecheck and lint of both, `microcopy:check` and `microcopy:test`.
- **Full gate, on `twt-test`, 2026-12-31** (05:54 to 06:53 UTC), on a server-only merge of this worktree, uncommitted files included, with `origin/main` `4de35a6e2` (conflicts: the journal, 0273 before 0274, and three record files, both sides kept). Every job green but `test (unit)`: one `admin` test, `disaster-window.test.tsx` (a page this story does not touch), passed its 5 s limit on a busy server, and the job stopped at 35 of 39 tasks. `integration-tests`: `domain` 11,672 (1 skipped), `api` 5,283 (2 skipped), `jobs` 2,845, all passed. The unit job again with `--continue`: 39 of 39 tasks, `admin` 4,119 of 4,119.
- **W8 seen in a browser** (`twt-test`, Chromium and WebKit, the real admin app, every API answer scripted): after an unfinished check, a second-person send answered `reader_busy` leaves the sentence and the button; pressed again by keyboard, the same list is sent with no new check, and saved.
- **Rebased onto `main` `d897cebbf`** (7.29 landed after the gate's `4de35a6e2`; ⛔ the gate has not run with its code). Conflicts: the decision log and the sprint ledger (both entries kept, this story's on top), the journal (0273 before 0274), `deferred-work.md`. The same changed lines in each file as before. Old → new: `d5cf6482d` → `66df3e54e` (`-743`) · `bec604619` → `09471377c` · `aaa0f6080` → `438a225de` · `87b5b3fd2` → `15ea4ad22` · `92a28f8d3` → `8d0f96723` · `a5877a50a` → `7e7f93c8b` · `f6eb5aa1f` → `d4ac3e26e` · `46b75347b` → `fd829512e` · `a93165466` → `f88c8c2b5`.
- **W11 and the last tests had a second reader** (2026-12-31, by reading, before the landing): no fault in the code or the tests. One README omission (a mobile's shape in a reference column is missed too), corrected after the landing, text only.
- **LANDED** on `main` by fast-forward, PR #453: `d897cebbf..c0381667a`, 10 commits, `scripts/land.sh 453`; PR run `52922975925` 53/53 on attempt 1; `main`'s run `52925342716` 53/53 on attempt 2 (attempt 1: one `api` test, `member-moderation.spec.ts` AC4, read the audit line after a fixed 200 ms and found none; a test this story does not touch).

## Tests

⛔ Made-up data only. ⛔ No test may compare milliseconds to show that turns are taken: count turns.

- **Turns** (new `turns.test.ts`): with a made-up `performance.now` that moves 20 ms at each look, every `yield` ends a turn. While a check runs on prepared pages (`openFile` replaced, as in `read-file-limits.test.ts`), a chain of `setImmediate` started beside it gets at least 100 turns; today: next to none. Two checks started together: their steps alternate, and neither waits for the other's end. One that throws or runs out of time leaves the other going (⛔ the shared queue must not stay broken).
- **Time of its own:** the opening ends at its last moment, and the work still has its 20 s (F7). Out of time gives `limits` without `fault`; a `TypeError` in the middle of a turn gives `fault: 'TypeError'`.
- **5,000 deposits** (`work.test.ts`, today's cases): unchanged answers. Then the whole package twice with every core busy (two `node` loops per core): green.
- **API** (`statement-lists.spec.ts`): the seam that replaces `checkListAgainstFile` gets a mode that answers `limits` with `outOfTime`. Without `second_person`: `not_finished`, no version, nothing saved, the audit code; the same with `covers` given. With it and no days: 422 `list_days_required`. With both: `waiting`, `not_finished`; the drives page says it with `line_count: null`; the second person: `count: needed`, no lines; the wrong and the right count; accept without a count: 409. `second_person: true` and a check that finishes: `accepted`. A wrong balance: `not_proved`, as today. ⭐ **Not through the seam:** a stored PDF that nothing can open (`%PDF-1.4 and nothing else`): 422 without days, then `waiting`, `not_proved`, ⛔ `not_finished`; and `limits` with a `fault`: the same, and the log line. Two out of time one after the other with the same `transcription_id`, then a check that finishes: saved once.
- **The mark** (`read-file-limits.test.ts`, `open-file.test.ts`): our own time and the thread's time carry it; too many pages, a damaged file, a crash and a `TypeError` do not; `readStatementFile` never does.
- **Domain:** accepting a `not_finished` version without a count (`count_required`) and with a wrong one. RLS spec: `covers_entered` for the new wait in "what is accepted" (its row is built by hand there), and `not_finished` with days of its own is refused by `waits_with_cause`.
- **Contracts:** the lockstep; the new answer, and refused with an extra key.
- **Admin** (`statement-file.test.tsx`): the sentence and the button; second person with no days: the fields open and NO request goes out, the button stays while they are filled in, then one request goes out with both; after `doubts` a change of the days still takes the answer away; another list takes the answer away; the second person's page: count first, then the whole list, no `check-all` button.
- **Prove red:** the `yield`s taken out of `compare`; the 20 s cut by the opening's end again; `not_finished` left out of each place of 3.3, one at a time; the days asked before `outOfTime`; the mark set for every `limits`; the page's own question for the days taken out. Say "proved red" only for those that were run so.

## Dev Notes

### The tried code, in outline
374 of the package's 375 tests passed with it; the one that failed is the made-up clock of 1.5.

```ts
// turns.ts
export type Work<T> = Generator<void, T, void>;
let line: Promise<void> = Promise.resolve();
/** One turn for ALL the files in hand: the next starts only after the server has done its other work. */
const nextTurn = () => (line = line.then(() => new Promise<void>((resolve) => setImmediate(resolve))));
export async function inTurns<T>(work: Work<T>, untilMs: number): Promise<T> {
  await nextTurn();
  let from = performance.now();
  for (;;) {
    const step = work.next();
    if (step.done === true) return step.value;
    if (Date.now() > untilMs) throw new OutOfTime();
    if (performance.now() - from >= TURN_MS) { await nextTurn(); from = performance.now(); }
  }
}
export function atOnce<T>(work: Work<T>): T { /* next() until done: for tests */ }

// read-file.ts: `withinTime(work)` is async; no `deadline`. The caller passes `(function* () { … })()`.
return await inTurns(work, Date.now() + OPEN_FILE_LIMITS.proofMs); // inside today's try / catch
```
⛔ `return await`, not `return`: without it the `catch` that turns a fault into an answer never sees it.

### What must be preserved
- No database connection is held while a file is fetched or read (`2026-12-27-686` item 2): `postList` closes the scope transaction first. This story makes that wait longer, so it matters more.
- The writers ask everything again under the payment-decision lock. A drive may settle during a longer check: that is handled there today.
- `StatementReaderBusyError` (503) means nothing is known about the FILE; `not_finished` means it was open and the check did not end. ⛔ Do not merge them.
- `not_opened` (a locked file that a limit ended before it opened) stays a 503.

### Traps
1. **How long a request may take:** the fetch (two tries of 5 s), 30 s for the opening, 20 s for the work: about a minute at worst. Cloudflare gives up after 125 s (its page on error 524, looked up 2026-12-30). ⛔ Do not raise the limits past that.
2. A longer check keeps an opened file in memory longer. The opening is held to two at once, the work after it is not. Measure four of the largest files together; if the memory is more than a few hundred MB, keep the opening's place until the work is done, and say so in the README.
3. What a thread hands back is unpacked on the server's own thread in one step, before our first turn. ⛔ Measured. Write down what it costs for the largest file; it is not part of AC1.
4. `yield*` missing before a call gives a generator object instead of an answer. The types catch most of it, ⛔ a truth test (`if (compare(...))`).
5. `submit()` in `AddList.tsx` calls `edited()`, which clears the answer, and so does every change of the days: AC4 needs both looked at.
6. The wording gate reads admin code, test ids and comments ("report", "receipt", "invoice" fail).
7. **The family waits longer too (DL2).** At worst about 56 s for an upload (scan 3, opening 30, our work 20, storing 3), where it was 38, and only when the server is so busy that the file went to staff before. The app sets no limit of its own: Android's is off; for an iPhone the request carries 0, and what iOS makes of that was ⛔ not checked (its usual limit is 60 s). One more reason not to raise the limits.
8. Check the load before a test run; the live specs need `env -u DATABASE_URL` or their own database.

### Files

| File | Today | Change |
|---|---|---|
| `packages/bank-parsers/src/turns.ts` | - | new |
| `…/open-file.ts` | the limits | `proofMs` and its comment; `outOfTime` (1.6) |
| `…/read-file.ts` | `withinTime` runs the work in one piece; `rowsOfFile`, `nearInTable` | AC1, AC2 |
| `…/pdf-rows.ts`, `pdf-without-headings.ts`, `prove.ts`, `check-list.ts` | look at the clock through `inTime` | `yield` instead |
| `packages/domain/src/schema/statement_transcriptions.ts`, a migration | four waits | the fifth; `needsBlindCount` |
| `packages/domain/src/reconciliation/statement-transcription-write.ts` | the count for `not_proved` | 3.3 |
| `packages/contracts/src/reconciliation/statement-transcription.ts` | five answers, four waits | one more of each |
| `apps/api/src/modules/reconciliation/statement-lists.handlers.ts`, `statement-drives.handlers.ts` | `limits` is saved as `not_proved` | 3.3, 3.4 |
| `apps/admin/src/modules/bank-statements/{AddList,CheckList}.tsx`, `i18n-en.ts` | | 3.3, 3.5 |

`openapi/v1.yaml` holds none of these routes: nothing to emit. **Libraries:** none new, none changed.

### Not in this story
- The other causes of `not_proved` share one sentence about balances, also when the file is locked or has no headings. Older than this row.
- The parser as a separate service, and the safety scan: row `7-23`. The Windows app: `7-26`; it uses `withinTime`, `rowsOfFile` and `proveTable`, whose form changes here (Task 5.5).

### References
`2026-12-30-743` · `2026-12-28-706` · `2026-12-28-692` · `2026-12-27-686` item 2 · `2026-12-30-739` · `deferred-work.md` `11b.18-CR-W5`, `-W8` · Story 7.17 (AC4, AC5) · Story 7.19 (AC10, F21) · Story 7.28 · ADR-0033 · `packages/bank-parsers/README.md` · epics.md, Story 7.27 · [Cloudflare, error 524](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (claude-opus-5-6), bmad-dev-story, 2026-12-30 and 31. Code review and the three authorized review patches: Codex (GPT-6), 2026-12-31.

### Debug Log References

Test server `twt-test`: `~/work-7-27*`, `~/out-7-27`, container `twt-7-27-pg` (:5440). To be removed after the landing.

### Completion Notes List

- 2026-12-30: ultimate context engine analysis completed - comprehensive developer guide created. DL1 was built in a scratch copy of `packages/bank-parsers` and measured against today's code. The domain, contract, API and admin parts: read, not tried.
- 2026-12-30, validation: F8's steps measured again and the same; the outline of `turns.ts` run with three jobs at once (they take turns, one that throws or runs out leaves the others going, longest hold 16 ms); the mark of 1.6 built in a scratch copy: 373 of 375 tests pass, the two that fail hold the three legs named there. ⛔ Not tried: the page, the database, an iPhone, the processor-time limits on a busy machine.

- **2026-12-31, BUILT.** Tasks 0 to 5 done. ⛔ Task 6 is open: the code review, then the full gate once. Of its other parts done now: lint, typecheck and the unit suites, the root gates, both admin pages in Chromium and WebKit.
  - **Short turns** (`src/turns.ts`). ⛔ What is read does not change: `unchanged.test.ts` is unedited; on 15 of the largest shapes the rows, the proof and a family file's reading were compared with the old code's: the same. The pairing of a list was not compared so: its tests keep their assertions.
  - **Green on the test server:** `domain` whole on a real database (733 files, 11,592 tests); `api`, the 7 statement spec files (88), and `jobs`, the matcher (72); the unit suites of all packages, the OpenAPI and the other package checks (66 of 66 tasks); lint, typecheck, build (63 of 63); the 58 root gates.
    ⛔ Not run: the rest of `api`'s and `jobs`' live suites. The full gate will.
  - **Proved on a full machine.** Four cores, two busy loops on each: the new package 390 of 390, twice; the OLD code under the same load: 6 failed, all five 5,000-line checks among them.
  - **Longest steps now** (Task 1.3): about 50 ms on the largest files, garbage collection apart. More places needed a `yield` than F8 named: the search for readable text (1.7 s in one step), other tables, printed balances, a workbook's second sheet, the
    file without headings. ⭐ And one inside the allowed size: 5,000 list lines whose numbers are not in the file, 0.4 s in one step. Exception: one payment with 90,000 rows under it, 0.13 s.
  - **Trap 2 applied:** four of the largest files took 690 MB more, so a file keeps its place until our work on it is done (`withStatement`, which replaces `openStatement`); then 576 MB. Cost: a third file at once may wait longer, up to today's 20 s, and
    is then told that the reader is busy (503, nothing saved). For a LOCKED file the opening may take 10 s more than the 30 of trap 1, as before this story: about 70 s at worst.
  - **Trap 3:** what the thread hands back is unpacked without a hold above 6 ms (10.7 MB of CSV, a PDF of 3.6 MB).
  - **Task 4.2 found a fault, not only a short time.** A thread that crashed right after it had said "it is open" lost that notice when the server was busy, 42 times in 300: a locked file was then answered as if nobody knew whether it opens. The end is now taken from the
    thread's `exit`; its own test, proved red.
  - **Task 4.1, two corrections.** The balances' slow code is older than `8f5a1bf74`, not `3037ddf4a`: 2.35 s against the limit of 1.5. A date of blanks and an address that never starts were NEVER slow: ⛔ no old code makes those two legs fail. The other five cells were seen red (2.6 to 6.6 s).
    The PDF ceilings are measured by the processor's time too.
  - **Proved red, each by its own mutant:** the `yield`s of each of the 16 generators that hold one; the 20 s cut by the opening; the mark for every `limits` (three ways); each place of 3.3; the days asked before `outOfTime`; `limits` said as `not_finished`; the page's own question; the days taking the answer away, and not taking it away.
    ⚠ My first turn counts were too low: a whole function without its `yield`s passed them. The floors now stand just under the counts.
  - **Not done:** an iPhone's own time limit for a long upload (trap 7) was not looked at. In the browser pass the "out of time" answer was injected; everything else there was real.
  - ⚠ **At the landing:** 0273 is on the 6.43 branch, which has been told. Whichever lands second takes its number AND `when` again.

### File List

- `.decision-log.md` · `.github/workflows/ci.yml` (a comment)
- `apps/admin/src/modules/bank-statements/AddList.tsx`, `CheckList.tsx`, `i18n-en.ts` · `apps/admin/tests/statement-file.test.tsx`
- `apps/api/src/audit/audit-sink.ts` (a comment) · `apps/api/src/modules/reconciliation/statement-drives.handlers.ts`, `statement-lists.handlers.ts` · `apps/api/tests/integration/reconciliation/statement-lists.spec.ts`
- `docs/adr/ADR-0033-bank-statement-intake-pipeline.md` · `docs/runbooks/staff-bank-statement-list.md`
- `packages/bank-parsers/README.md`, `src/turns.ts` (new), `src/check-list.ts`, `open-file.ts`, `opening-password.ts`, `payment-number.ts` (a comment), `pdf-rows.ts`, `pdf-without-headings.ts`, `prove.ts`, `read-file.ts`
- Review additions: `packages/bank-parsers/src/columns.ts` and `tests/review-boundaries.test.ts` (new).
- Second review: the files above, and `packages/bank-parsers/tests/open-file.test.ts`.
- `packages/bank-parsers/tests/turns.test.ts` (new), `check-list.test.ts`, `open-file.test.ts`, `pdf.test.ts`, `read-file-limits.test.ts`, `work.test.ts`
- `packages/contracts/src/reconciliation/statement-transcription.ts` · `packages/contracts/tests/reconciliation.test.ts`
- `packages/domain/migrations/0274_statement-list-check-not-finished.sql` (new), `migrations/meta/_journal.json`
- `packages/domain/src/schema/statement_transcriptions.ts`, `src/reconciliation/statement-transcription-write.ts`
- `packages/domain/tests/integration/_helpers.ts`, `reconciliation/statement-transcription.spec.ts`, `rls/statement-transcriptions-policy-regression.spec.ts`
- `_bmad-output/…`: this file, `7-26-…md` (dated line), `deferred-work.md`, `sprint-status.yaml`; `epics.md` (from its creation)

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created. DL1 to DL4 proposed |
| 2026-12-30 | 1.1 | DL1 to DL4 answered, all as proposed (`2026-12-30-743`). No acceptance criterion changed. Not validated |
| 2026-12-30 | 1.2 | Validated. AC4 and AC6: `not_finished` only when the time ran out, ⛔ for a file that cannot be opened (F9 was wrong). The page asks for the days itself. Tasks 1.6 and 5.5 new; 3.2, 3.4, 3.5, 4.1, 4.2, 5.4, the tests and the traps made exact. No decision changed |
| 2026-12-31 | 2.0 | Built. Tasks 0 to 5 done; Task 6 open for the review and the full gate. Also: a file keeps its place until our work on it is done (trap 2), and a crash no longer hides that the file was open |
| 2026-12-31 | 2.1 | Code review: three medium patches applied (deadline completion, footer scanning and workbook discovery). Boundary tests and compatibility checks green; full gate running. No decision changed |
| 2026-12-31 | 2.2 | Second code review: 7.27-CR-W4 to W11 applied, two of them high (a small file could stop the server for minutes, as on `main`); two older points deferred. The gate of 2.1 has no recorded result: it is still to be run. No decision changed |
| 2026-12-31 | 2.3 | Full gate run on the test server after the review: green but for one `admin` timeout in the unit job, which passed on the rerun (39 of 39). Task 6 done. No decision changed |
| 2026-12-31 | 2.4 | Rebased onto `main` `d897cebbf`; W8 looked at in Chromium and WebKit; for the pull request. No decision changed |
| 2026-12-31 | 3.0 | PR #453 LANDED on `main`, `c0381667a`; second reader for W11; story and row done. No decision changed |
