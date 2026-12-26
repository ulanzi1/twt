---
baseline_commit: e34e308eb
---

# Story 7.14: Staff add a family's bank statement, and set aside one that cannot be read `[SURFACE / CORRECTIVE]`

Status: done

**Landed (2026-12-26; BigDev: *"land when ci is green, push the records and pull main"*).** PR #426, `7afcfc473..f115ac84d`, fast-forward, 20 commits, SHAs
unchanged, `scripts/land.sh 426`. `ci.yml` on the PR tip run `51980688158`, 52/52; on `main` run `51982470130`, 52/52, first attempt. `code-escrow-mirror`
was red on the push as on the ones before it (`MIRROR_DESTINATION_URL` unset, Story 0.3 Task 8). This supersedes "Not pushed", "until it lands" and "the other
live-database lanes ... were NOT run again" in the lines below: CI ran them. **Still not done:** "Done when" was never walked on screen; no screen reader and no
production build were run; Task 0.5 (a baseline before the change) was not done. Merged is not live: nothing is in production.

<!--
v1.0 (2026-12-26) - CREATED by bmad-create-story 7.14 at e34e308eb (= origin/main), worktree .claude/worktrees/7-14-staff-statement-upload,
branch story/7-14-staff-statement-upload-screen. Upstream is origin/main: push the first time with an explicit refspec.
v1.1 (2026-12-26) - VALIDATED: 11 findings applied. DL1-DL10 ANSWERED by BigDev (`2026-12-26-659`); DL3, DL6, DL7 and DL8 changed. No code yet.

NUMBERS, taken 2026-12-26 over main and the four open story branches. Re-take each one immediately before writing it:
  decision id: -659 TAKEN by this story (highest seen elsewhere: -658, 6.22c's branch) | roster row: no new row (Row 81 gets dated lines)
  sprint rows: 7-16 minted by -659, 7-17 and 7-18 by -660 | ledger letter: main holds ag, this branch ah, ak and am
  migration: NONE expected | permission key: NONE | feature flag: NONE | ADR: NONE new (ADR-0035 gets an addendum)
Code pointers were read at e34e308eb and will drift: re-read the FUNCTION they name.
Every fact below was found by READING code. Nothing was run. F4 must be reproduced first (Task 0.4).
-->

## Story

As a **member of the Trust's staff looking after a Sahyog Drive**,
I want to add the family's bank statement from a screen, and to set aside a file that keeps failing to be read,
so that a drive is not left "Closed" for good because a family stopped uploading or a stored file was damaged.

## Why this story exists

- A closed drive becomes "Verified" only after a statement uploaded **after the close** has been read, and no readable statement is still unread
  (`2026-12-26-652`, DL4 and its second dated line).
- The staff upload route has existed since Story 9.3. **No screen calls it.**
- A file that keeps failing to load holds its drive, and only a developer can free it. `-652`'s third dated line gives this row the fix.
- Roster **Row 81 (b)** needs both before the first real drive.

**Done when:** on real code, a drive whose family never uploads after the close, and which also has one file that cannot be read, goes from
Closed to Verified using only the screens.

## The ruling this story builds (`2026-12-26-652`, third dated line; quoted, do not re-open)

1. *"Only a file that has actually FAILED can be set aside, ⛔ one still waiting its turn."*
2. *"A person does it, gives a reason, and it is recorded. ⛔ No automatic give-up after a number of tries."*
3. *"A file set aside stops holding the drive and ⛔ never counts as the statement from after the close: the family or staff still have to upload
   a good one."*
4. *"Every entered payment still needs a confirmation or a standing rejection. A member whose deposit was only in the bad file shows as
   unmatched, so the screen warns the trustee before anyone is rejected."*

It changes item 1 of the second dated line (*"A file that keeps failing to load does block"*) **when this story builds it**.

## What create-story found (this shapes the story)

| # | Fact at `e34e308eb` | Where |
|---|---|---|
| F1 | **No ordinary role can do the whole job.** Upload needs `claim.file` (helpline operator). The review list that shows the stuck drive needs `reconciliation.review` (Pariwar Admin, finance officer). Only the Super Admin has both | `rbac/roles.ts`; `reconciliation/routes.ts`; `reconciliation-review/routes.ts` |
| F2 | The upload route takes a `claim_case_id`. Nothing lists drives with that id for a helpline operator | `reconciliation/routes.ts` |
| F3 | **"Has failed" is recorded nowhere.** A failed fetch, parse or save only writes a log alarm. Item 1 of the ruling cannot be enforced today | `matcher-worker.ts`, Phase 2 |
| F4 | **A file added to the wrong drive spoils the right one.** A bank line's id is made from bank + parser version + row number + row text: no drive in it, and it is the table's primary key. The rows stay with the first drive; adding the same file to the right drive saves nothing, yet still counts as "read". Those members are marked `wrong_pool`, and a trustee cannot confirm them, because the lines are not in their drive. The family's route finds the drive itself; **this screen lets a person choose, so the mistake becomes possible here** | `bank-statement/schema.ts` `deriveBankStatementEntryId`; `entries.ts` `persistStatementEntries`; `matcher.ts` (`entries.find`, any drive, lowest id first) |
| F5 | **A family has two bank accounts; one account's statement is enough** for "a statement from after the close was read". Members who paid into the other account then appear as "No statement entry", ready to reject. An upload records the bank, not the account | `claim_nominee_bank_accounts.ts`; `settlement-read.ts` |
| F6 | The matcher's storage breaker opens after 5 failed files, and later files in that run are **never tried**. That is "waiting", not "failed" | `apps/jobs/src/matcher/resilience.ts` (`circuit_open`) |
| F7 | A statement can also stay unread because a **verdict** could not be written, though its rows are saved. The file is good: it must not be set aside. **But the matcher fetches it again on every run**, so if the stored file is then lost it can never finish and can never be set aside: the drive is stuck for good | `matcher-worker.ts`, `unfinishedPools` |
| F8 | "Is a statement missing or waiting?" is worked out in three places: the settle read, the review list, the case detail. The list has one more inline copy (`lateOnItsWay`) | `settlement-read.ts`; `reconciliation-review-read.ts` |
| F9 | **The settle read asks for the late statement first.** A closed drive with only a broken file waits as `no_statement`, before and after it is set aside. `unread_statement` shows only once a good late statement has been read | `settlement-read.ts` `readPoolSettlement` |
| F10 | **No parser reads the account number**: `source_account` is always null. So nothing in a file says whose account, or which drive, it belongs to | `packages/bank-parsers/bihar/*/parse.ts` |

## Build decisions - ANSWERED (BigDev, 2026-12-26, `2026-12-26-659`)

| DL | Decision | Why, and the cost |
|---|---|---|
| **DL1** Where | One new page, **"Bank statements"**, at `/p/$pariwarId/bank-statements`, linked in the admin header. Either key opens it. It lists every open or closed drive: the late member's name, the drive's identifier, state, close date, the family's banks, and each statement with its status | The people who can act see the same facts. Cost: the finance officer and helpline operator see the late member's name (both already see member names) |
| **DL2** Who | **Unchanged keys.** Adding a statement: `claim.file`. Setting one aside: `reconciliation.review`. Each button shows only to those who may use it | The person who supplies a statement is not the person who sets one aside or confirms payments on it. Cost: a Pariwar Admin who sees a stuck drive must ask the helpline to add the statement. **Letting reviewers upload too would put both in one hand: that is the Panel's question, not ours** |
| **DL3** "Failed" | The matcher records a failure: a new event, at most one per file per Indian day, with the stage (`fetch`, `parse`, `save`). A file skipped by the breaker (F6) is not a failure. **"Failed" means failures on two different Indian days.** After one day it is still "waiting", and the screen shows the failure's date | Makes item 1 of the ruling checkable. One short storage outage cannot make good files look broken, and there is no undo (DL5). No migration. Cost: a file that really is broken waits a day longer |
| **DL4** The reason | One of three fixed reasons, recorded: `stored_file_missing`, `file_unreadable`, `good_copy_added`. No free text | The log is permanent and free text can carry personal data. Cost: no room for an unusual reason |
| **DL5** Undo | None. A file set aside is never fetched again. If it was good after all, add it again | Simple, and honest: a new upload is a new statement |
| **DL6** Wrong drive | Fix F4 here, two small changes: (a) a saved line's id includes its drive; (b) the matcher looks in the member's own drive first, and calls `wrong_pool` only if the number is in another drive alone. Plus a confirm step naming the drive before sending | Adding the file to the right drive then repairs it. Without it, one wrong click needs a developer. Cost: touches the matcher. **Still not repaired:** (i) the wrong drive counts that file as its own late statement; (ii) a member of the wrong drive who paid the other family by mistake is confirmed on it, and the matcher cannot tell (F10). Row `7-16` owns both. (iii) Until the file is added to the right drive, that drive's members may be told "wrong pool" |
| **DL7** The warning | On every open member case of a drive with a file whose deposits nobody could check: one **set aside**, one read as **empty**, or one **still waiting for transcription**, each in its own words. Shown before the reject button. It does not block | Item 4 of the ruling asks for the first. The other two hide deposits in the same way |
| **DL8** Two accounts (F5) | On the same cases, one line of facts: how many accounts the family has and at which banks, and which banks' statements have been read since the close. When two accounts are at the same bank, it says the screen cannot tell which one was read. **The rule for Verified does not change** | A trustee can see that one bank's statement is missing. Cost: a person must notice; nothing stops them |
| **DL9** The family | Told nothing new. No message, no new wording. The "nothing waits on you" panel stays hidden after the close | New family wording would be the Panel's. Cost: staff must phone the family for a new statement |
| **DL10** Opening the stored file | **Not here.** Staff cannot open a PDF the family sent; they must get a CSV. Row `7-17` builds it | It opens a family's full bank statement to staff: its own decision. Cost: until `7-17`, a family that can only send PDFs still needs help outside the system |

**Panel gate (template section 0): no Panel question as decided.** DL2's alternative and any new family wording (DL9) would be the Panel's: stop
and write a note.

## Policy meaning (AI-10-1)

No predicate that gates a benefit is added. One thing changes: which files hold a drive. In the member's words: *"If the bank statement that
shows your payment cannot be read, nobody marks your payment as missing by machine: a trustee decides, and is told first that a statement was
unreadable."* **Not checked against the Niyamavali again for this story.** 7.12 checked its definition of "a skip" on 2026-12-26, and the test for
Verified is unchanged here.

## Acceptance Criteria

**AC1 - The list.** `GET /api/v1/p/:pariwarId/admin/reconciliation/drives`: admin session, scope, then
`requireAnyPermissionHook(deps, ['claim.file', 'reconciliation.review'], { dimension: 'pariwar' })`.
- One row per pool in `STATEMENT_POOL_STATES` (`live`, `closed`). Never `spawned` (it would disclose an approval early, `-196`) or `settled`.
- Each row: `pool_id`, `claim_case_id`, `pool_canonical_identifier`, the late member's name (null when it cannot be decrypted, never a 500), state,
  close date, the family's banks (`bank_name`, `branch` only), what is missing, and its statements.
- Each statement: id, when, by the family or by staff, `bank_code`, rows read, and ONE status, first match wins: `set_aside`, `read`, `empty`,
  `needs_transcription` (upload `parsed: false`), `failed` (DL3: failures on two Indian days, and no saved rows), `waiting`. A failed or waiting one
  adds its first and latest failure, if any; a set-aside one its reason, date and who.
- "Who" is a display name, looked up at read time from the event's `actor_id` (`getDisplayName`), once per different person. No name found: the page
  says "a member of staff", never an id.
- **Never returned:** an account number, IFSC, holder name, object key, payment number or statement row.
- Order: closed drives that need something first (oldest close first), then other closed, then live. Limit 50, cap 200, `truncated` **shown on the page**.
- `can_upload` and `can_set_aside` come from the server (`holdsPermission`). Set-based reads: no query per drive or per statement.
- The read is audited (row count only).

**AC2 - Add a statement.** With `can_upload`, each row has "Add a bank statement": pick the bank (the five codes, none preselected), pick the file, then a
confirm step naming the late member, the drive and the bank. It calls the **existing** route; its contract and permission do not change.
- The picker accepts CSV only, and a file with another extension is refused on the page with words, before anything is sent.
- A 403 `auth.step_up_required` holds the upload and re-sends the same file after the code (context `claim_file`), with the shared `StepUpPanel`.
- `parsed`: rows read and rows skipped, "It will be checked shortly", and the list reloads. `fallback`: says plainly that no payments could be read from
  the file and the drive still needs a statement. **Not** the family's "we will read it for you": staff are the ones who read it.
- Each refusal has its own words: settled meanwhile (`reconciliation.no_live_pool`), too large, refused by the scan, empty, storage unavailable, busy.
  A lost connection says the file **may** have been added, and reloads the list. It is never called a failure.

**AC3 - A failure is recorded.** When the matcher cannot fetch, parse or save a file, it appends `reconciliation.statement-read-failed`
(`{ poolId, statementEventId, stage, failedAt }`, strict, pool stream, actor null).
- At most one per statement per Indian calendar day, asked again on every append attempt. The day is `istDateOf(failedAt)`, from the worker's
  injected clock, for this rule and for DL3's two days. Never `occurred_at`: that is the database's clock, and it cannot be injected.
- One shared function answers "has this file failed?" (two different days). AC1, AC4 and AC6 all call it.
- **Not** written for: a `circuit_open` skip (F6), a verdict that could not be written (F7), an `empty` file, or a file already read or set aside.
- Failing to record it only alarms. The run goes on, and today's alarms stay.
- **A file whose rows are already saved is never fetched again (F7).** The matcher reads which statements have rows (by `statement_event_id`; a save is all
  or nothing), treats them as saved, and finishes them once their verdicts are written. Test: rows saved, a verdict fails, the stored file is
  deleted; the next run records the file as read, with no failure event.

**AC4 - Set a file aside.** `POST /api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/set-aside` with `{ reason_code }`: admin session,
scope, `reconciliation.review` at the Pariwar, step-up context `statement_set_aside`. It appends `reconciliation.statement-set-aside`
(`{ poolId, statementEventId, reasonCode, setAsideAt }`, strict, pool stream, `actor_id` = the person).
- It takes `lockPaymentDecisions` first, then asks everything again under it. 409, each with its own code, when the file: has not failed on two different Indian days;
  has been read (with rows or `empty`); has saved rows (F7); is already set aside; or its drive has settled. An unknown id, one from another
  Pariwar, or an event that is not an upload: one uniform 404.
- The actor's display name is resolved first; missing means 409, nothing written (the 6.11 pattern).
- The page asks for a reason and one confirmation, which says the family or staff must still add a good statement. Audited, refusals included.
- The button shows only on a `failed` file. A lost response, then "already set aside", reloads the list and is not shown as an error.

**AC5 - What setting aside does.** One place decides it: `ReadStatements` gains a **required** `setAside` set. `poolsWithLateStatementRead` takes only a set
of ids today, so the new field would not reach it: **change it to take the whole `ReadStatements`**. Then every caller of both functions fails to compile
until it passes one.
- `poolsWithUnreadStatement`: a set-aside file does not hold the drive.
- `poolsWithLateStatementRead`: a set-aside file never counts, even if a read event for it exists.
- The matcher never fetches it, and `appendStatementRead` refuses it, asked on every attempt. A read and a set-aside racing on two real connections
  leave exactly **one** of the two events.
- With a good late statement read, the drive goes from `unread_statement` to settled, or to showing its unmatched members. With none, it waits as
  `no_statement`, as it did before (F9).

**AC6 - The review list says what is wrong.** `missing_statement` gains `failed` (DL3's meaning): "A statement cannot be read". It wins over `after_close` and
`unread`: it needs a decision that nobody would otherwise know to make. `after_close` needs a person too, and the Bank statements page shows both. The list, the case detail and AC1 all call **one** shared function in `settlement-read.ts`; the inline `lateOnItsWay` goes.
A `takeover` row links to the Bank statements page.

**AC7 - The trustee is warned.** The case detail gains, additive-optional: `unchecked_statements` (`{ set_aside, empty, awaiting_transcription }`, counts),
`family_banks` (one entry per account), and `banks_read_since_close`. On an open **member** case:
- one sentence for each count above zero, each ending *"This member's payment may have been in it."*:
  - set aside: *"A bank statement for this drive could not be read and was set aside."*
  - empty: *"A bank statement for this drive was opened, but no payments could be read from it."* Not counted once the same file has been read with rows;
  - awaiting transcription: *"A bank statement for this drive is still waiting for staff to read it."* Counted by the list's own rule: a **later** statement
    that has been read answers it;
- the warning stands above the actions, whichever action tab is chosen, and is tied to the submit button with `aria-describedby`;
- on a closed drive: the banks line (DL8), with its extra sentence when two accounts are at the same bank;
- neither blocks an action, and the reject route does not change.

*Dated, 2026-12-26 (code review, `2026-12-26-667`; widens DL7 too):* a fourth sentence counts a file that has failed or is waiting to be read, unless its lines
are saved. The "waiting for staff to read it" count is answered only by a later statement of the SAME bank; a request that names no bank, by any.

**AC8 - A file in the wrong drive can be repaired (F4, DL6).**
- `mapParsedEntriesToRows` derives the saved id from the drive and the parser's id (UUIDv5, a new pinned namespace). The parsers, their `entry_id` and
  the 250 golden files do not change. Re-reading a file for the same drive still adds nothing.
- `matchPool` looks for the number among its own pool's credits first, then the others. It stays pure and independent of input order.
- Test, both upload orders and both id orders: B's file added to drive A and to drive B: B's members are confirmed, and no deposit confirms two
  members. A number found **only** in another drive is still `wrong_pool`.
- **One case this does not fix, pinned by its own test so nobody reads it as fixed:** a member of A who paid B's family by mistake is confirmed in A, because
  B's file sits in A too. The same happens today. The test names row `7-16`.

**AC9 - End to end, on a live database, no seeded state.** Extend the 7.12 journey, in this order (F9 decides it):
1. spawn, open, a member's number, close; a file whose stored bytes are gone;
2. the matcher runs with its clock on two different Indian days: two failure events. After the first, setting aside is refused (409);
3. a staff upload after the close: read, and the member is confirmed;
4. past the checking period the settle sweep waits with **`unread_statement`**: only the broken file holds the drive;
5. set aside; the matcher runs again and does **not** ask storage for that file (count the calls for its key); the sweep settles the drive.
- A second drive with only the broken file: the sweep says `no_statement` before and after the set-aside, and the drive never settles.
- Mutations, each must go **red** here: the failure event not written; the `setAside` test removed from `poolsWithUnreadStatement`; the matcher's skip removed.
- The `setAside` test in `poolsWithLateStatementRead` is proved in `payment-resolution.test.ts` instead: no real flow makes a file both read and set aside.
- The HTTP half (routes, roles, step-up, refusals) is proved in `apps/api`, for each of: helpline operator, finance officer, Pariwar Admin, District Admin (403).

**AC11 - A file must prove its own reading** (added by `2026-12-26-663`). Both callers, the upload route and the matcher, read through `readStatement`: the headings must be where the
bank's parser expects them, and every running balance must follow from the one before (oldest or newest first). Otherwise the upload answers `fallback`, and the matcher
records a `parse` failure. A file with one line has only its headings checked.

*Dated, 2026-12-26 (code review):* also refused: a skipped line with a date and an amount other than nil; and the payment-number column must carry its heading.
So a one-line file has more than its headings checked when the parser skipped other lines.

**AC10 - Records.** Row 81 (b) gets a dated MET line **at landing**, not before; (e), (f) and (g), rows `7-16` to `7-18`, stay open. ADR-0035 gets a dated addendum (the two events, the saved id, own drive first).
The registry, the matcher's header and `settlement-read.ts`'s header match the code. Every item in Stops has an owner.

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; diff `e34e308eb..origin/main` over "Files to change"; re-read what moved.
  - [x] 0.2 BigDev answered DL1-DL10 (2026-12-26, with the validation findings). The ACs and tasks below carry the changes.
  - [x] 0.3 The decision, `2026-12-26-659`, is committed alone, before code (`bbcde8bae`; the hash changes on a rebase).
  - [x] 0.4 Reproduce F4 on :5433 with the real matcher, before fixing it. If it does not reproduce, stop and take DL6 back to BigDev.
  - [ ] 0.5 Baseline: run the specs under "Tests that will feel this" and record the result. *(NOT done, and it can no longer be done as written: no run was made before the
    change. In its place: `main` at `7afcfc473` was 52/52 on GitHub, and Task 9 ran all of these specs after the change.)*
- [x] **Task 1 - The two events** (AC3, AC4, AC5)
  - [x] 1.1 Schemas, type list and map in `reconciliation/events.ts`; `packages/events/src/registry.ts`; the reason codes in domain, mirrored in contracts with a lockstep test.
  - [x] 1.2 Writers beside `appendStatementRead`, on `withStreamVersionRetry`. Not in `matcher-write.ts`: a test pins its two exports.
  - [x] 1.3 `ReadStatements.setAside`; the two pool functions, `poolsWithLateStatementRead` with its new signature; the shared "has it failed?" (AC3) and "what
    is missing" (AC6) functions. Then the callers: `readPoolSettlement`, `listOpenReconciliationCases`, `getReconciliationCaseDetail`, and
    `payment-resolution.test.ts`, which calls both functions.
- [x] **Task 2 - The matcher** (AC3, AC5, AC8)
  - [x] 2.1 Record failures at the three Phase 2 catch sites; skip set-aside files; never fetch a file whose rows are saved (AC3).
  - [x] 2.3 (`-663`) `readStatement` in `packages/bank-parsers`, used by the upload route and the matcher (AC11).
  - [x] 2.2 The per-drive saved id and own-drive-first matching.
- [x] **Task 3 - The API** (AC1, AC4, AC6, AC7)
  - [x] 3.1 The list read in domain (`reconciliation/statement-drives-read.ts`), its contract, handler and route.
  - [x] 3.2 The set-aside route and handler; new audit types in `audit-sink.ts`.
  - [x] 3.3 The case detail's three fields; `missing_statement: 'failed'`.
- [x] **Task 4 - The admin page** (AC1, AC2, AC4): `modules/bank-statements/`, its route, the router entry, the header link, client and hooks. Copy in its own `i18n-en.ts`.
- [x] **Task 5 - The review page** (AC6, AC7): the three warnings, the banks line, the new words, the link. Setting aside also reloads the review list and the open case.
- [x] **Task 6 - The end-to-end gate** (AC9), with the mutations run and recorded.
- [x] **Task 7 - Browser pass** on the real API: add a statement as a helpline operator, set one aside as a finance officer, keyboard only once.
- [x] **Task 8 - Records** (AC10): ADR addendum, `deferred-work.md` dated line on the 7.12 item, the story's Stops, the ledger.
- [x] **Task 9 - Full checks**: `pnpm turbo lint test typecheck`, the root gates, then `ci:local` on :5433, before a PR.

### Review Findings

`bmad-code-review 7.14`, 2026-12-26, on `04c0398ff` against `origin/main` `7afcfc473` (code and tests only). Three layers in parallel, read-only.
Rated after reading the code; nothing was run. 3 decision (all answered, now P10-P12), 12 patch, 2 defer, 7 dismissed.
All 12 patches APPLIED the same day (Change Log 1.9; code `089bf3deb`; what was run: Debug Log). The finding text below is as written at review.

**Decisions, answered (BigDev, 2026-12-26, *"1A 2A 3A"*, to the three questions as put).** Each is now a patch below. D1 widens DL7 and D2 changes
one clause of AC7, so they go into `.decision-log.md`, committed alone, before their code.

- D1 (medium) - A file that has failed, or is still waiting its turn, gave the trustee no warning. **A: warn for both.**
- D2 (medium) - ANY later statement, another bank's included, cleared the "waiting for staff to read it" warning. **A: only a later statement from the same bank clears it.**
- D3 (low) - The setter's name is looked up when shown, not saved with the event. **A: leave it, and say in the code that it is deliberate.**

- [x] [Review][Patch] P10 (medium, from D1) - A fourth warning on an open member case, for a file that has failed or is waiting to be read: *"A bank statement for this drive has not been read yet. This member's payment may have been in it."* A file whose lines are already saved is not counted. [`reconciliation-review-read.ts`, the contract's `unchecked_statements`, `ReconciliationReviewRoute.tsx:129`]
- [x] [Review][Patch] P11 (medium, from D2) - The case warning for a file waiting to be read by hand is cleared only by a later READ statement of the same bank. The review list's "Statement transcription" row keeps its rule. [`reconciliation-review-read.ts:1060`]
- [x] [Review][Patch] P12 (low, from D3) - A DELIBERATE note where the name is looked up (checklist families 8 and 9): the event keeps the account id, so who did it is not lost; re-examine if a set-aside is ever disputed or a staff account can be renamed or removed. [`statement-drives.handlers.ts:46`]
- [x] [Review][Patch] P1 (medium) - The matcher can save a file's rows after a person has set it aside: it reads the set-aside list once, at the start of the run, and saves without the payment-decision lock. Members can then be confirmed from a set-aside file, which also never counts as the late statement. Take the lock and ask again in the saving transaction; add the two-connection test. [`matcher-worker.ts:321`, `statement-read-write.ts`] (all three layers)
- [x] [Review][Patch] P2 (medium) - The balance proof sees only accepted lines. A money line the parser rejects at the start or end of a file leaves the chain whole, and one accepted line among many skips the proof; the file counts as read, and a member whose deposit was skipped can be offered for rejection. Refuse a skipped line that has a date and a money figure; apply the one-line limit to a file with one line. [`read-statement.ts:38`] (AC11)
- [x] [Review][Patch] P3 (medium) - The payment-number column's heading is not checked, though the matcher takes the number from it before the narration. Add `ref` to `HEADINGS`; the five golden headings all name it. [`read-statement.ts:20`] (AC11)
- [x] [Review][Patch] P4 (low) - "A reload does not take the form away" cannot fail: it asserts before the reload can render. Await the second fetch and its render, then prove it red without the freeze. [`bank-statements.test.tsx:258`]
- [x] [Review][Patch] P5 (low) - No behaviour test refuses a signed-out or member session on the set-aside route (checklist family 3). [`statement-drives.spec.ts`]
- [x] [Review][Patch] P6 (low) - Tests claim more than they prove: the read/set-aside race also passes with the old order of reads; AC3's "rows saved, verdict fails, file deleted, next run" is a single preset run; the `not_found` refusal's words are not asserted; `drive_settled`, `rows_saved` and `statement_busy` are not proved over HTTP (AC9). [`statement-set-aside.spec.ts`, `reconciliation-match.test.ts`, `bank-statements.test.tsx:249`]
- [x] [Review][Patch] P7 (low) - A copied comment says "garbage row ... zero entries"; the fixture has two valid rows under the real SBI columns. [`upload-core.spec.ts:193`]
- [x] [Review][Patch] P8 (low) - An open, idle form vanishes without a word when a reload changes its row (drive verified, or file no longer failed): the chosen file is lost and focus drops. Close it and say why (new staff wording). [`StatementDrivesList.tsx:410`]
- [x] [Review][Patch] P9 (low) - A set-aside request with the statement id in capitals answers `not_failed` for a failed file (nothing wrong is written; the page sends lower case). Lower-case the id. [`routes.ts:58`]
- [x] [Review][Defer] W1 (low) - An open drive with a failed file sorts below closed drives that need nothing, so past 50 drives it is off the page, with no paging or search; the "cut short" line then overstates. [`statement-drives-read.ts:180`] - deferred: AC1 orders it so, and it bites only past 50 drives. Introduced by this story, not pre-existing.

- [x] [Review][Defer] W2 (low) - A wrong bank pick leaves the "waiting for staff to read it" warning on the drive's cases, even after the file is read under the right bank [`reconciliation-review-read.ts`, `awaitingTranscription`] - deferred to row `7-17` (BigDev, *"can we push this fix to 7.17, if not then fix it"*): staff open the file there, and it is required before the first real drive.

Dismissed (7): the two-Indian-days rule can be met by one outage across midnight (ratified DL3; a later good run still reads the file) | the confirm step names a drive while the upload sends the claim (one drive per claim in v1) | lines saved before the per-drive id could be saved twice (nothing is in production) | untyped 4xx shown as "may have been added" (none of those codes is sent) | "a good copy has been added" is not checked (DL4 gives a person's reason) | a "cannot be read" file reaches the review list only once a takeover row exists (AC6 as written) | a second upload of the same file has no saved rows of its own (needs a lost file too, and the lines are already saved).

How the patches were built, where it differs from the line above: P2 is one rule, a skipped line with a date AND a money figure refuses the file;
with it, a one-line file needs no rule of its own. P10's count is `not_yet_read`. P11: a request that names no bank is answered by any later statement.
P12's note is in `statement-drives.handlers.ts`.

Not shown, as the dev record already says in part: "Done when" (Closed to Verified using only the screens) was not walked on screen; the browser pass seeded the failures.

## Dev Notes

### Traps

1. **The upload route rides the middleware's transaction**, and the matcher is told only in `onResponse`. Keep both; add nothing that commits early.
2. **`apiFetch` breaks a multipart body** (it sets a JSON content type). Copy the `FormData` + `throwIfNotOk` shape in `apps/admin/src/api/client.ts`.
3. **Lock order:** `lockPaymentDecisions` before any stream slot. A 23505 aborts the transaction, hence the SAVEPOINT retry; every attempt re-reads.
4. **`parsed: true` means the API could read the file**, not the matcher. `rowsParsed` comes from the upload event.
5. **A pre-close file can hold the drive too**, so a file on a `live` drive may be set aside as well.
6. **Rows saved are not "rows inserted".** The matcher calls a file read when it has rows, even if every one was already there.
7. **`contracts` cannot import `domain`.** The new enums are declared twice and pinned by a test.
8. **`missing_statement` is a strict enum on the wire.** An old admin tab gets a parse error on `failed` until reloaded. Accepted: nothing is in production.
9. **`microcopy` scans admin code, comments and test ids:** "receipt", "report" and "invoice" fail.
10. **The writers fence** (`back-prove-input-writers-fence.test.ts`) counts `events_log` insert sites: 25. Review and re-pin it on purpose; never supply `occurred_at`.
11. **`human-actor` and `access-wrapper` gates** read the `preHandler` array statically: write the chain out on each route, no shared constant.
12. **Real Chrome drops focus** when a focused button is disabled; jsdom does not. Check focus in Task 7, not only in tests.
13. **Raw SQL timestamps are strings.** Indian day: `istDateOf` from `cycle-calendar`. Do not add another offset.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/domain/src/reconciliation/events.ts`, `packages/events/src/registry.ts` | Six `reconciliation.*` types | Two more | Existing schemas unchanged |
| `packages/domain/src/reconciliation/statement-read-write.ts` | Writes "read", once | Refuses a set-aside file; the two new writers beside it | `empty` then a read with rows is allowed |
| `packages/domain/src/reconciliation/settlement-read.ts` | DL4's conditions; reads two statement event types | `setAside`; the shared "missing" function | DL4's order of reasons; nothing from the queue |
| `packages/domain/src/reconciliation/reconciliation-review-read.ts` | List and detail | AC6, AC7 | Order, the one-in-five rule, case keys, `memberCaseExists` |
| `packages/domain/src/reconciliation/{entries,matcher,matcher-reads}.ts` | Line id without a drive; first match in any drive | AC8; the set-aside read; the "rows are saved" read | `matchPool` pure; one number, one member |
| `packages/domain/src/reconciliation/statement-drives-read.ts` | new | AC1 | - |
| `apps/jobs/src/matcher/matcher-worker.ts` | Alarms on a bad file; fetches every file not yet marked read | AC3, AC5 | Per-file isolation; no reversal event named here |
| `apps/api/src/modules/reconciliation/{routes,handlers}.ts` | Two upload routes | The list and set-aside routes | Both upload routes as they are |
| `apps/api/src/modules/reconciliation-review/handlers.ts` | Queue, detail, four actions | Three detail fields | The four actions |
| `packages/contracts/src/reconciliation/` | Upload and review DTOs | New DTOs; additive fields | `.strict()` |
| `apps/admin/src/routes/ReconciliationReviewRoute.tsx` | List and case | AC6, AC7 | Step-up loop; case-keyed state |
| `apps/admin/src/{router.tsx,routes/RootLayout.tsx}` | - | The page and its link | **6.22c edits both on its branch**: whoever lands second rebases |

Patterns to copy: `modules/fee-bank-dates/` (a page for one role, its error words, lost writes, `StepUpPanel`), `requireAnyPermissionHook` as used in
`claims.fraud-investigation.routes.ts`, and the fail-soft name decrypt in `reconciliation-review/handlers.ts`. No new library.

### Tests that will feel this

`domain/tests/reconciliation/{payment-resolution,matcher,matcher-invariants}.test.ts`;
`domain/tests/integration/reconciliation/{matcher,review-queue-read,statement-pool}.spec.ts`;
`domain/tests/integration/alert/{settle-cycle,payment-decision-races}.spec.ts`; `jobs/tests/{reconciliation-match,reconciliation-match-resilience}.test.ts`;
`jobs/tests/{matcher-races-live,pool-lifecycle-live}.test.ts`; `api/tests/integration/reconciliation/*.spec.ts`;
`api/tests/unit/back-prove-input-writers-fence.test.ts`; `contracts/tests/{reconciliation,reconciliation-review}.test.ts`; `events/tests/smoke.test.ts`;
`admin/tests/{reconciliation-review,trustee-lite}.test.tsx`. Specs that pin a saved line's id equal to the parser's change on purpose (AC8).

Live-database tests run on **:5433**; type `env -u DATABASE_URL` for unit runs. `vitest -t` is a regex: parentheses match nothing and report green. Call a test
"proven red" only if you ran that mutation. Fixtures: `apps/api/tests/integration/memorial/_fixture.ts` and `reconciliation/_staff.ts`.

### Lessons carried from 7.12

- Its review found the same thing twice: a check made early must be asked **again under the lock** when writing. AC4 and AC5 follow that.
- A fix to one reader missed another that answered the same question. Hence one shared function (AC6) and a required field (AC5).
- Review the fix diff as well as the first diff.

### What this story does not do

- No change to who may upload, confirm or reject; no new permission key.
- No change to when a drive is Verified, beyond a set-aside file no longer holding it.
- No automatic give-up, no manual "mark as Verified", no message to a family or a member.
- No way to withdraw a good file added to the wrong drive: row `7-16`.
- No fix for `7.12-CR2-W1` to `W4` (manual-confirm rules, busy stream at the close). Their owner stays BigDev.

### Stops found on the journey (for AI-11b-11's one list)

Every stop has a row: `7-16` (`2026-12-26-659`), `7-17` and `7-18` (`2026-12-26-660`). All three are required before the first real drive. None is built here.

| Stop | Effect | Owner |
|---|---|---|
| Staff cannot open a PDF or photo the family sent: nothing calls the stored file's read link | The "Statement transcription" row can be cleared only by a CSV got another way | Row `7-17-staff-read-a-stored-statement-and-type-in-its-deposits` (Row 81 (f)) |
| A family whose bank is not one of the five cannot upload, and neither can staff | That drive can never be Verified | Row `7-17`: typed lines need no parser |
| One account's statement satisfies the "after the close" test (F5) | Members who paid into the other account look unmatched. DL8 only shows it | Row `7-18-a-late-statement-for-each-family-account` (Row 81 (g)) |
| A good file added to the wrong drive stays there, even after DL6 | It counts as that drive's late statement, so rejections may be invited too early; and it can confirm a member who paid the wrong family. The ruling lets only a **failed** file be set aside | Row `7-16-withdraw-a-statement-added-to-the-wrong-drive`, before the first real drive (Row 81 (e)) |

### References

- [Source: `.decision-log.md`, `2026-12-26-652`, its three dated lines; `2026-12-26-659`, this story's answers]
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (b) and its dated line]
- [Source: `_bmad-output/implementation-artifacts/7-12-pool-open-close-and-settle-producers.md`, DL4, DL5, DL10, code review round 2]
- [Source: `_bmad-output/implementation-artifacts/deferred-work.md`, the 7.12 sections]
- [Source: `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`, the 7.12 addendum; `docs/adr/ADR-0034-object-storage-tier-policy.md`]
- [Source: `packages/bank-parsers/README.md`, "Adding a bank"]
- [Source: PRD FR-29, FR-30, FR-50]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`)

### Debug Log References

- Task 0.1: rebased onto `origin/main` `7afcfc473` (backup branch `backup/7-14-pre-rebase-2026-12-26`); both decision entries byte-identical.
  Hash map: `bbcde8bae` -> `4738b95e3`, `7f16d5b8a` -> `5887e52c3`, `2988efd60` -> `5ef0bd693`, `690f2e430` -> `fe3656533`. Of "Files to change",
  only `registry.ts`, `router.tsx` and `RootLayout.tsx` had moved on main (6.22c), by additions.
- Code review (2026-12-26), after the patches: `pnpm turbo run typecheck lint` 42/42; `turbo run test` 39/39; 35 of `ci-local.sh`'s static jobs green;
  on :5433 the domain reconciliation and alert specs (136), the API reconciliation specs, and the three live matcher journeys (11) green. The other live-database
  lanes, the accessibility scan and the two determinism jobs were NOT run again. The fix diff was reviewed by the three layers, which found the parser rule too strict
  and a false "Nothing was sent"; both fixed, and that second diff reviewed once more. Each new test was seen to FAIL with its fix taken out: the lock and the
  re-check, the old read order, the capital id, the two counts, the frozen list and flags, the closed form, the two halves of the parser rule.
- Task 0.4: F4 REPRODUCED on :5433 with the real matcher before the fix: the file read in A, then added to B, saved 0 of its 2 lines for B.
- Task 0.5: NOT done as written. No baseline was run before the change; see the note on the task.
- Eight mutations RED (2026-12-26): `setAside` out of each pool function; one failed day enough; own drive not first; saved id without the drive;
  the worker's set-aside skip out; a breaker skip recorded as a failure; a saved file fetched again. AC9's own mutations (Task 6), against the journey: failure event not written, `setAside` out of `poolsWithUnreadStatement`,
  matcher skip removed. All RED. (The second first ran against `dist`, which the tests do not load, and changed nothing; it was repeated in `src`.)

### Completion Notes List

- 2026-12-26: created by `bmad-create-story 7.14`; comprehensive developer guide. No code; no test was run.
- 2026-12-26: validated by reading the code at `e34e308eb`; 11 findings applied. No code; no test was run.
- 2026-12-26: Tasks 1 and 2 built. `appendStatementRead` now reads the stream's head BEFORE the statement's events: the old order could have
  let a read and a set-aside both be written.
- Changed on purpose (AC8): one payment number typed by members of two drives, with a line in each drive. The first drive's member is confirmed and
  the other is `entry_already_claimed`; before, the line with the lower id won.
- F10 case (ii) of DL6 no longer depends on which drive's file was read first: with the file in both drives, the member of A is now always confirmed.
- **REAL SAMPLE STATEMENTS RECEIVED** (`-660` item 4), outside git: SBI, HDFC, ICICI, Axis, Canara, Indian Bank. Run through the five parsers:
  - None reads correctly under its own bank. Only SBI is one of the five; no sample yet for PNB, BoB, BoI or the cooperative bank.
  - SBI's file is Excel with a password, not CSV, and has no "Value Date" column. Saved as CSV, `sbi@1` returns 12 rows, all 12 of them withdrawals
    taken as deposits with the BALANCE as the amount, and no payment number. It would count as READ.
  - ANSWERED by BigDev (`-663`): AC11 is added here, and row `7-19-read-a-statement-from-any-bank` is minted. The Panel note on the five-bank list is written, not sent.
- 2026-12-26: Task 9, every job of `ci-local.sh`, in PARTS and not as one run, on a fresh `postgres:16.16-alpine`: all green at the end. First results that were red, and why:
  - `typecheck`, `build`, `crypto-check`: one untyped line in this story's `statement-drives.spec.ts`. Fixed (`1b4cd47b4`); the three jobs and `lint` re-run green. The other 36 static
    jobs were green before that one-line test fix and were not run again.
  - `test (unit)`: one mobile test and five in admin's `helpline-claim-page.test.tsx` failed at a load of 72. Both files pass alone; the mobile file is `11b.5c-CF1` in
    `deferred-work.md`. The cause is taken to be overload, not proved. The failure stopped the job, so admin, mobile, api, jobs and domain were run again IN FULL, two at a time: green.
  - Live database, three lanes, each on its own copy: domain 10,839, api 4,776, jobs 2,737, and events, queue, niyamavali-engine, channels, validity-service and public. The
    accessibility scan is green.
- 2026-12-26: Task 7, the browser pass: headless Chromium through Playwright 1.60 (not BigDev's Chrome) on the real API, a seeded :5433 database and the dev build. The sign-in key, file storage and code
  delivery were test stand-ins, and the statement's two failures were seeded, not produced by the matcher.
  - Seen: the helpline, keyboard only, from the button to the answer, step-up included (the test tool chose the file; a person's file dialog was not used); a PDF refused before
    sending; the real SBI column order answered "no payments could be read"; a good file read (2 lines). The finance officer, keyboard only, set one aside; the member's case then
    showed the warning and the banks line on Reject, with the button still enabled. District Admin: no access. Close returns the focus. 375 px wide: no sideways scroll.
  - A fault was injected: the server answered 200 and the reply was dropped. The page said the file may have been added, and the list showed it. (A first try had never reached the
    server; it was redone.)
  - Checked in the database: who and why on the set-aside, `staff` on the uploads; no name in the audit lines.
  - Found, older than this story: `7.14-W1` in `deferred-work.md`. NOT shown: a screen reader, a production build, the other refusals on screen (tests only).
- 2026-12-26: Task 8, records: ADR-0035 addendum, a dated note on ADR-0033 (its SBI assumption is wrong), `deferred-work.md`, the parsers' README. Row 81 (b) is NOT
  marked met: that waits for the landing (AC10).
- 2026-12-26: Task 6 built: two journeys in `pool-lifecycle-live.test.ts` (settles after the set-aside; a drive with only the broken file never does). They call
  the domain write; the HTTP half is `statement-drives.spec.ts`.
- 2026-12-26: Tasks 4 and 5 built: the page at `/p/$pariwarId/bank-statements`, its header link, the three warnings, the banks line and the link from a takeover row.
  BigDev approved the staff wording (dated line on `-663`): four lines shown, the rest pointed to.
  Nine mutations against the two new admin test files: all RED.
- 2026-12-26: Task 3 built: the drives list, the set-aside route, and the case detail's three facts, proved over HTTP for the helpline operator, finance officer,
  Pariwar Admin and District Admin (403). `missing_statement` can be `failed` on an open drive's takeover row too. `closed_at` is when the close was RECORDED.
- 2026-12-26: AC11 built. Four more mutations RED: headings not asked; balance not asked; newest first forgotten; a missing balance accepted. The six real
  spreadsheet and text samples were tried against all five parsers: 30 of 30 refused. So until `7-19`, those files all go to staff.

### File List

(Every file changed on the branch.)

- `packages/domain/src/reconciliation/{events,settlement-read,statement-read-write,entries,matcher,matcher-reads,reconciliation-review-read,index}.ts`
- `packages/domain/src/reconciliation/family-banks-read.ts` (new)
- `packages/events/src/registry.ts`
- `packages/contracts/src/reconciliation/{index,statement-set-aside,reconciliation-review}.ts` (`statement-set-aside.ts` new); `apps/admin/src/routes/ReconciliationReviewRoute.tsx` (one status word)
- `apps/jobs/src/matcher/matcher-worker.ts`
- `docs/adr/{ADR-0033-bank-statement-intake-pipeline,ADR-0035-reconciliation-matcher-mechanism}.md`, `packages/bank-parsers/README.md`, `packages/domain/src/schema/bank_statement_entries.ts` (a comment)
- `packages/bank-parsers/src/{read-statement,factory,registry,index}.ts`, `packages/bank-parsers/tests/read-statement.test.ts` (`read-statement*` new)
- `apps/api/src/modules/reconciliation/{handlers,index}.ts`, `apps/api/src/{config,server}.ts` (the last three: comments only)
- `apps/api/tests/integration/reconciliation/{upload-core,statement-drives}.spec.ts` (`statement-drives` new)
- `packages/domain/src/reconciliation/statement-drives-read.ts`, `packages/contracts/src/reconciliation/statement-drives.ts` (new)
- `apps/api/src/modules/reconciliation/{routes,statement-drives.handlers}.ts` (handlers new), `apps/api/src/modules/reconciliation-review/handlers.ts`, `apps/api/src/audit/audit-sink.ts`
- `packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts` (new)
- `apps/admin/src/modules/bank-statements/{StatementDrivesList.tsx,errors.ts,i18n-en.ts,index.ts}`, `apps/admin/src/routes/BankStatementsRoute.tsx` (new)
- `apps/admin/src/{router.tsx,routes/RootLayout.tsx,routes/ReconciliationReviewRoute.tsx,api/client.ts,api/hooks.ts}`
- `apps/admin/tests/{bank-statements,reconciliation-statement-warnings}.test.tsx` (new), `apps/admin/tests/reconciliation-review.test.tsx`
- `packages/domain/tests/reconciliation/{payment-resolution,matcher,matcher-invariants}.test.ts`
- `packages/domain/tests/integration/reconciliation/statement-set-aside.spec.ts` (new)
- `packages/contracts/tests/reconciliation.test.ts`
- `apps/jobs/tests/reconciliation-match.test.ts`, `apps/jobs/tests/statement-wrong-drive-live.test.ts` (new), `apps/jobs/tests/pool-lifecycle-live.test.ts`
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts`
- `docs/launch-gate-inventory/inventory-roster.md` (Row 81), `.decision-log.md` (`-659`, `-660`, `-663`), and records under `_bmad-output/`: the epics, `deferred-work.md`, the sprint file,
  the Panel note for row `7-19`

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-26 | 1.0 | Created. DL1-DL10 proposed; four stops named, none minted |
| 2026-12-26 | 1.1 | Validated: 11 findings applied (4 critical). DL1-DL10 answered (`-659`): "failed" needs two days (DL3); what a wrong-drive file still does is named (DL6); the warning covers empty and untranscribed files (DL7); the banks line counts accounts (DL8). A file with saved rows is never fetched again (AC3). AC9 reordered. Row `7-16` minted |
| 2026-12-26 | 1.2 | Every stop has a row: `7-17` and `7-18` minted (`-660`). No acceptance criterion changed except AC10's list of what stays open |
| 2026-12-26 | 1.3 | Dev started: row in-progress. Tasks 1 and 2 done; Task 0.5 not done as written. Real sample statements received and tried |
| 2026-12-26 | 1.4 | AC11 and Task 2.3 added and built (`-663`): a file counts as read only when its headings and running balance prove it. Row `7-19` minted |
| 2026-12-26 | 1.5 | Tasks 3, 4, 5 and 6 done. Open: 7 (browser), 8 (records), 9 (full checks) |
| 2026-12-26 | 1.6 | Tasks 7 (browser pass) and 8 (records) done; staff wording approved. Open: 0.5 as written, and 9 (full checks) |
| 2026-12-26 | 1.7 | Task 9 done, full checks green in parts. Status review. 0.5 was not done as written |
| 2026-12-26 | 1.8 | Records only: the Panel ruled any bank in India (`2026-12-26-666`), for row `7-19`. Nothing in this story changes |
| 2026-12-26 | 1.9 | Code review: 12 patches applied; `2026-12-26-667` (BigDev) widens DL7 to a failed or unread file, narrows AC7's "a later statement answers it" to the same bank for the warning, and keeps the setter's name looked up when shown. New staff wording: the fourth warning and the closed-form line |
| 2026-12-26 | 2.0 | Landed on `main` (PR #426, `f115ac84d`); status review -> done. Roster Row 81 (b) marked met by a dated line |
