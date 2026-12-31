---
baseline_commit: 4de35a6e2
---

# Story 7.18: A late statement for each of the family's accounts `[CORRECTIVE]`

Status: ready-for-dev

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 7.18 at 4de35a6e2 (= origin/main, fetched), worktree .claude/worktrees/7-18-late-statement-each-account,
branch story/7-18-a-late-statement-for-each-family-account (no upstream set: push the first time with an explicit refspec). `pnpm install --ignore-scripts` was run there.
DL1 to DL9 and the staff words are PROPOSED, not answered. PQ1 (the family's words) is the Panel's: its note is not written. Not validated.

NUMBERS, seen 2026-12-31 over main and the local branches. Re-take each one immediately before writing it:
  decision id: main holds up to -740, unlanded branches -741, -742, -743 and -744, so next free -745 | migration: NONE | permission key: NONE | feature flag: NONE
  ADR: none new (0035 and 0033 get an addendum) | roster row: none new (Row 81 (g) gets a dated line at landing) | ledger letter: 2026-12-31g (a to f are taken)

ORDER: row 7-27 (review, not landed) rewrites `prove.ts`, `read-file.ts`, `check-list.ts` and `statement-lists.handlers.ts`. ⛔ Task 1 starts only on a main that holds it.

"Read" = read in the code at 4de35a6e2. "Measured" = run on BigDev's samples on 2026-12-31, counts only. Nothing else was run: Task 0.4 does that.
Line numbers drift, so functions are named instead.
-->

## Story

As a **member who paid into one of a family's two accounts**,
I want a drive to be checked against the statements of both accounts, for every day I had to pay in,
so that my payment is not taken for missing because the other account, or other days, were looked at.

**Done when:** a drive has closed and only one account's statement has been read. The drive is not Verified, nobody is listed as "no statement entry", and staff see which account
is missing and which days. When the second account's statement is read, and every day of the drive is covered for both, the list and the settling go on as today.

## What is wrong today

One file, uploaded after the close and read, is enough for the whole drive (`-652` DL4 (c)). That hurts a member who did pay, in three ways:

1. **The other account.** They paid into account 2, and only account 1's statement was read.
2. **The last days.** The file was uploaded after the close but stops on Day 10. They paid on Day 12.
3. **The first days.** The file holds only Days 12 to 16. They paid on Day 3.

In each case the review list says "no statement entry", and a trustee may reject the member. A drive that is then Verified never goes back (`-652` DL12).

## What was found (this shapes the story)

| # | Fact | Where |
|---|---|---|
| F1 | ⭐ **Every family has two accounts, not some.** A claim's accounts are written as exactly two, ranks 1 and 2, with different numbers. So this rule touches every drive. Decision `-660` spoke of "a family with two accounts" as one case among others | read: `recordClaimNomineeBankAccounts` (`NomineeBankAccountSetError`); contracts `.length(2)`, `accountNumbersAreDistinct` |
| F2 | A donor may pay into either account; the Trust routes nobody | read: `claim_nominee_bank_accounts` header (Story 9.9) |
| F3 | The two accounts cannot change while a drive runs: they are writable up to `verifier_approved`, or for a claim under correction, which is kept out of the freeze. So `account_rank` names an account for the whole drive | read: `NOMINEE_BANK_COLLECTABLE_STATES`, `NOMINEE_BANK_ADMIN_CORRECTION_STATES` |
| F4 | An upload says which BANK it is from, and only when the two banks differ. Two accounts at one bank cannot be told apart, and the case page says so | read: `chooseStatementBank`, `differentBanks`; `t.sameBank` |
| F5 | ⭐ **The last payment line is a poor sign of the last day covered.** Six samples open as data. Four print their period above the headings (Axis, ICICI, SBI, Canara); in three of those the last line is 2, 6 and 7 days before the printed last day. HDFC's text and Indian Bank's Excel print none | measured |
| F6 | The Axis CSV's printed period ends one day BEFORE its last line. So neither source alone is right: take the wider of the two | measured |
| F7 | ⛔ **Date ranges also stand in payment lines** (interest "from … to …"). A search through the whole file finds wrong periods beside the right one: four in the Axis CSV, four in the Canara CSV. Look only ABOVE the headings | measured |
| F8 | "Has a late statement been read?" is one function, `poolsWithLateStatementRead`, with four callers: the settle read, the review list, the case detail and `missingStatementOf`. "Settling, the list and the case must agree" | read: `settlement-read.ts`, `reconciliation-review-read.ts` |
| F9 | A list that staff add (7.17) already carries `coversFrom`, `coversTo`, `coversDrive` and `coversClose`. Its days are the file's first and last LINE, or typed by staff and then checked by a second person | read: `checkListAgainstFile`, `saveAccepted`, `postList` |
| F10 | `STATEMENT_EVENT_COLUMNS` already reads `coversFrom` and `coversTo` from the payload of ANY statement event. The upload event does not carry them | read |
| F11 | The matcher does not fetch a file again once its lines are saved. Days written by the matcher would be lost in that case, so they belong on the UPLOAD event | read: `runReconciliationMatch`, Phase 2 |
| F12 | A file with headings and no payment line goes to staff (`no_lines`). For a quiet second account this will happen | read: `uploadBankStatement`, step 4 |
| F13 | ⛔ After every read file the app tells the family *"There is nothing more you need to do right now."* With this story that is untrue while the other account is missing | read: `upload.success.body` |
| F14 | A wrong pick of account has no way back: 7.16's three reasons do not fit it | read: `STATEMENT_WITHDRAW_REASON_CODES` |
| F15 | A member who sent a screenshot has an open case at once, and a trustee can reject it before any statement is read. Today only warnings stand there | read: `listOpenReconciliationCases`, step 6 |
| F16 | Nothing in the app opens the family's statement page yet, and its upload is refused for want of a code (row `7-25`). So the family's half of this story cannot be reached by a family until `7-25` lands | read: `7.19-D1`, `-D2` |

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-26-660`** item 2: *"An upload says which of the family's accounts it is for, and a drive becomes "Verified" only after EACH account has a statement read from after the
  close. Cost: a family with two accounts sends two statements, even if one received nothing."* And: *"the app must ask the family "which account?", which is new family wording and
  probably a short Panel note."*
- **`2026-12-27-676`** item 1: a file that stops before the last day does not count as the statement from after the close; *"how the last day is known, because the last line's date is
  not the last day the file covers"* is asked of this story.
- **`-676`**, second dated line: this story makes the rule for the FIRST day too, for a file the system reads and for one read from a list. B1: where a file does not show its days,
  *"use the date of the last line"*.
- **`2026-12-28-694`**: a list that holds none of the drive's days does not count, with its own sentence. This story widens it to every file.
- **`2026-12-26-652`**: no cut-off date (DL3); a drive that is never fully checked stays Closed (DL5); no readable statement may be left unread (second dated line).
- **`2026-12-30-729`**: withdrawing a statement, and what happens to payments confirmed on it.

## Decisions - PROPOSED, not answered

| # | Question | A | B |
|---|---|---|---|
| **DL1** | When is a drive Verified? | **As ruled (`-660`): only when both accounts are covered**, even if every payment number that members entered is already confirmed. *Cost:* every family sends two files (F1), and one bank that gives no file keeps the drive Closed for good, although nobody is missing. | **⭐ Recommended, because of F1.** Both accounts are needed before anyone is LISTED as missing. If every entered number is already confirmed or decided, one account's late statement is enough, as today. *Cost:* money that came into the other account with no number entered is never looked at. It amends `-660` item 2, Row 81 (g) and the first criterion of the epic. |
| DL2 | How are a file's days known? | **⭐ The period the bank prints above the headings, widened by the first and last line; where none is printed, the first and last line.** Used for a list's check too. *Cost:* we trust what the bank prints: a file taken on Day 15 at noon that prints "to Day 15" counts for the whole of Day 15. | Lines only. *Cost:* measured, in three of the four files that print a period it would say "stops early" by 2 to 7 days (F5); worst for a quiet account. |
| DL3 | The first days | **⭐ Every day of the drive must be covered for the account, by one file or by several together.** *Cost:* one missing day holds the whole list back until a file with it comes. | Only tell the trustee, as 7.17 does. *Cost:* the member who paid on Day 3 can still be rejected; the epic's third criterion is not met. |
| DL4 | Which account is a file from? | **⭐ The person adding it says.** With two banks, the bank's name, as today. With one bank, *"State Bank of India, account ending 4321"*. *Cost:* a person can pick the wrong one (DL5). | The system finds the account number in the file. *Cost:* some files print none (7.19), and the samples have theirs removed, so it cannot be proved. |
| DL5 | A wrong pick | **⭐ A fourth reason for withdrawing: "It was added under the wrong account".** Then the file is added again. *Cost:* two steps, and a reviewer is needed. | Let staff change the account. *Cost:* a new act with its own races, for a rare mistake. |
| DL6 | A quiet account's file with no payment line | **⭐ One member of staff says "no deposit in these days"; the printed period then proves the days, so no second person is needed** (DL2). *Cost:* one staff step for such a file. | The system accepts it alone. *Cost:* no sample to prove it on, and it changes "a file with no rows never counts" (`-652`). |
| DL7 | Which days do we ask for? | **⭐ From seven days before the drive opened, to today.** A bank that prints no period (F5) then usually shows a line before Day 1. *Cost:* we see one more week of a family's account. | From the drive's first day. *Cost:* for such banks a file whose first line is on Day 2 leaves Day 1 open, and the family is asked again. |
| DL8 | An account for which no statement can be had | **⭐ Not solved here.** The drive stays Closed, and the runbook says to count such cases (Stops, 1). *Cost:* as DL1; with DL1 B it happens only where a payment is unmatched. | Let a reviewer declare it. *Cost:* what "Verified" then means is the Panel's. |
| DL9 | Is the family told by a message? | **⭐ No. Only on its statement page.** *Cost:* until row `7-25` lands the helpline must phone them. | A text message. *Cost:* new template, new cost, a second Panel question. |

⭐ **This story is written for DL1 A, because that is the decision in force.** If BigDev answers B, only this changes: `readPoolSettlement` keeps today's condition (c) (one late statement that reaches the
last day, of either account); AC3's first line, AC9's "everybody confirmed" journey and Row 81 (g) are reworded; everything else stands.

**The Panel gate (template section 0), applied.** Which file counts, how days are read, who picks and what staff read are the author's. What a FAMILY is asked and told is the Panel's:

- **PQ1 - the family's words F1 to F4 below.** Options: the words as drafted; other words; or nothing in the app and staff phone. The note also states as facts: every family sends two
  statements; the family sees the last four digits of its own account number, and so do staff who add a statement; one more week of the account is asked for (DL7).
  ⛔ Show BigDev the Hindi first. Only Task 6 waits for the ruling.

### Words

**For a family (DRAFTS for PQ1; `{account}` is DL4's label):**

| # | When | English | Hindi |
|---|---|---|---|
| F1 | Both accounts at one bank | *"Which account is this statement from?"* · *"{bank}, account ending {last4}"* | *"यह स्टेटमेंट किस खाते का है?"* · *"{bank}, खाते के अंतिम अंक {last4}"* |
| F2 | Drive closed, an account has no statement yet | *"We also need a statement for this account: {account}. It should show {from} to today, even if no money came in."* | *"हमें इस खाते का स्टेटमेंट भी चाहिए: {account}। इसमें {from} से आज तक के दिन होने चाहिए, चाहे कोई पैसा न आया हो।"* |
| F3 | Drive closed, days are missing | *"The statement for this account does not show all the days we need: {account}. Please share one from {from} to today."* | *"इस खाते के स्टेटमेंट में वे सभी दिन नहीं हैं जो हमें चाहिए: {account}। कृपया {from} से आज तक का स्टेटमेंट साझा कीजिए।"* |
| F4 | A file was read, and F2 or F3 still holds | *"Thank you."* and then F2 or F3, in place of *"There is nothing more you need to do right now."* | *"धन्यवाद।"* and then F2 or F3 |

**For staff (English; PROPOSED):**

| # | Where | Words |
|---|---|---|
| W1 | Bank statements, intro | *"Every open or closed drive, and the statements added to it. After a drive closes, each of the family's two accounts needs a statement, and every day of the drive must be covered, before it can be verified."* |
| W2 | One line per account, closed drive | covered: *"{account}: every day of the drive is covered."* · none: *"{account}: needs a statement added after the drive closed."* · unread: *"{account}: a statement is waiting to be read."* · by hand: *"{account}: a statement waits for staff."* · early: *"{account}: its statement stops on {to}, before the last day to pay ({last})."* · wrong days: *"{account}: its statement covers no day of this drive."* · gap: *"{account}: no statement shows {from} to {to}."* (one day: *"… shows {from}."*) |
| W3 | What to ask for, under W2 | *"Ask the family for a statement from {from} to today."* |
| W4 | Add form | *"Which account is the statement from?"* · *"Choose an account…"* · prompt *"Choose the account."* |
| W5 | Add form, confirm | today's sentence, with *"as a statement from {account}"* |
| W6 | Add form, refused | *"Choose which account the statement is from."* · *"The family's accounts have changed meanwhile. Nothing was added. Open the form again and choose the account."* |
| W7 | A statement's row | *"It covers {from} to {to}."* · where the file prints no period: *"It covers {from} to {to}, by its first and last line. The file does not print its days."* |
| W8 | Withdraw, fourth reason | *"It was added under the wrong account"* · confirm: *"Then add the same file again, under the right account."* |
| W9 | `missing`, new code `days_missing` | page: *"Some days of the drive are in no statement."* · review list: *"Some days are in no statement"* |
| W10 | The case page, in place of the "Statements read since…" line and of `sameBank` | W2's lines |

## Policy meaning (AI-10-1)

This story tightens a predicate that can lead to a member's payment being marked as missing. In the member's words: *"Nobody says my payment is missing until the statements of both of the
family's accounts have been read for every day I had to pay in."* It only ever protects a member; it takes nothing away from one. **Not checked against the Niyamavali:** its text is
not in this repository. Story 7.12 checked its definition of "a skip" on 2026-12-26; nothing here changes when a payment counts as one.

## Acceptance Criteria

**AC1 - A file says which days it covers (DL2).**
**Given** a statement that the system reads
**When** it proves its reading
**Then** the reading carries `days: { from, to, printed }`, and `null` only when there is neither a period nor a line
- The period: a row ABOVE the headings that holds exactly two dates, the first not after the second, with "period" or "from … to" beside them. ⛔ Never a row below the headings (F7). Two different
  periods above the headings: none is believed.
- `from` is the earlier of the printed first day and the first line; `to` the later of the printed last day and the last line (F6). Every dated line counts, withdrawals too.
- ⛔ A printed last day AFTER the day the file was added is not believed: the last line is used. The first day may still be. A period of more than 366 days is not believed.
- The line ids do not change: `READER_VERSION` stays.
- These seven forms, seen in the samples, are tests rebuilt with made-up data: "for the period (From : D To : D)", "From D To D", "Date from D to D", "Statement From : D to D", "For period: D - D", no period, and an
  interest line with a range below the headings.

**AC2 - An upload says which account it is from (DL4).**
**Given** a claim with its two accounts
**When** the family or staff add a statement
**Then** the event `reconciliation.statement-uploaded` carries `accountRank` (1 or 2), `coversFrom`, `coversTo` and `daysPrinted`, all optional in the schema, and `bankCode` as today
- The request takes `account_rank`. With two banks, `bank_name` (or an old app's `bank_code`) still names the account. With one bank and no `account_rank`: 400 `reconciliation.account_required`, nothing stored. A
  rank that is not on the claim: 400 `reconciliation.account_not_on_claim`.
- `coversFrom` and `coversTo` are absent on a file for staff; its list brings them.
- A claim with no account takes the file as today, and counts as having one unnamed account.
- A statement whose event names no account counts for the one account at its bank, if there is exactly one such; else for none. (Nothing is in production; this is for test data and old events.)

**AC3 - One rule for "this drive's statements have been checked" (DL1 A, DL3).**
An account is **covered** when both hold, looking only at statements of that account that count as read (`countsAsRead`: not set aside, not withdrawn):
1. one of them was uploaded at or after the close and reaches the drive's last day;
2. every day of the drive is covered by at least one of them. A file covers a day when `from <= day <= to` and the day is before the Indian day the file was added, or the file was added at or
   after the close. (A file taken at noon does not show the evening.)

**Then** the drive's statements are checked when EVERY account is covered and no readable statement of the drive is unread. Until then the drive is not Verified (`no_statement`), and nobody is offered as "no
statement entry".
- One pure function in `settlement-read.ts` answers it, per account, with the reason and the first gap. ⛔ All four callers of F8 use it; `poolsWithLateStatementRead` goes. It REQUIRES the accounts and the
  drive's days as arguments, so that a caller which forgets them does not compile.
- A list (7.17) is asked by its days too, not by `coversClose` and `coversDrive`; the event keeps both fields. An unknown first or last day of the drive covers nothing.
- The table of cases is a unit test: one file for all days; two files that meet; two that leave one day; two where the first was added on the day it ends (that day is open); early stop; starts late; none of the
  days; right days but added before the close; the other account only; each with a withdrawn or set-aside twin.

**AC4 - What is missing, and where.** `missingStatementOf` keeps its order and gets `days_missing` last. Beside it every closed drive gives, per account: its label, one of `covered`, `unread`,
`by_hand`, `after_close`, `wrong_days`, `stops_early`, `days_missing`, and the days that W2 needs. The drive's own answer is `failed` if any file failed, else the first account that is not covered.

**AC5 - Staff add and see (W1 to W8).** The Bank statements page asks for the account whenever the claim has two, shows W2 and W3 for each account of a closed drive, and W7 on each statement read.
- The last four digits are decrypted on the server, and ONLY when both accounts are at one bank. ⛔ Never the whole number, the holder or the IFSC on the wire; the contract's head comment and
  `family-banks-read.ts`'s say so and are corrected. A number that cannot be decrypted: *"first account"* / *"second account"*, never a 500.
- Withdrawing offers the fourth reason (domain, contracts, lockstep test) only where the claim has two accounts.
- A request to staff is answered, for the trustee's warning, only by a later statement of the SAME account, where both name one (it narrows `-667` item 2, which says the same bank).

**AC6 - The case page (W10).** An undecided member's case of a closed drive shows W2's line for each account, also a case raised by a screenshot (F15). It blocks nothing, as today. `banks_read_since_close`
and the sentence that two accounts "cannot be told apart" go.

**AC7 - A list's days (DL2, DL6).** `checkListAgainstFile` returns AC1's days. So staff are asked for the days, and a second person for them, only where the file shows none. The question *"The last line of this
file is dated …"* is asked only when the file's days, not its last line, stop early. The words of 7.17 stand.

**AC8 - The family's page (waits for PQ1).**
**Given** a nominee on the statement page
**When** both accounts are at one bank, the page asks F1 before the file window; with two banks the bank question stays as it is
**And** when the drive has closed and an account is not covered and nothing for it is waiting to be read, the page shows F2 or F3, also right after a file was read (F4)
- The console sends the accounts only to an app that asks for them (`with=accounts`, beside today's `banks`): an app that does not know a field refuses the whole answer. The upload's answer does not change; the page asks
  the console again after an upload.
- The picked account is in the saved draft like the bank today, by its rank. ⛔ Never the digits.
- Hindi and English, at letter sizes 1.0 and 2.0 on the emulator; the question is a header, each choice says whether it is selected.

**AC9 - End to end, on a live database, with the real matcher and sweeps.** A family with accounts 1 and 2 at one bank; a drive of Days 1 to 15; m1 paid into 1; m2 paid into 2 on Day 11; m3 entered a number and never paid.
1. The drive closes; account 1's statement for all days is read; the checking period ends. m1 is confirmed. ⛔ Nobody is listed, the sweep waits with `no_statement`, and the page names account 2.
2. Account 2's statement holds Days 1 to 10: still nobody is listed; the page says `stops_early` and names the day it stops.
3. Another one for account 2 holds Days 12 to 16: `days_missing`, Day 11. Still nobody is listed.
4. A third one that holds Day 11 is read: m2 is confirmed and m3 alone is listed. m3 is rejected, and the drive settles.
- **Everybody confirmed (DL1 A):** a drive with m1 only, and account 1's statement read: it still waits for account 2.
- **A wrong pick:** account 1's file is added under account 1, and again under account 2: m2 is listed, wrongly. The second is withdrawn with the fourth reason: m2 is off the list, m1 stays confirmed on the first
  copy, and the drive waits for account 2.
- **A quiet account:** a file with a printed period and no line: staff say "no deposit in these days", no second person is asked, and the account is covered.
- Mutations, each must go **red**: the account left out of the rule; the last day; the first day; one gap day; the half day; a range below the headings believed; a future last day believed; a withdrawn file
  counted; each of the four callers given yesterday's rule.

**AC10 - Records.** ADR-0035 and ADR-0033 get an addendum each. `helpline-bank-statement-files.md`: two accounts, DL7's days, and the ⚠ paragraph *"A file that the system reads counts … by the day it arrives, whatever days it
holds"*, which is untrue from now on; the count of banks that give no file (Stops, 1). `staff-bank-statement-list.md`: the days. `epics.md` 7.18. Row 81 (g) gets its MET line **at landing**, not before.

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [ ] 0.1 DL1 to DL9 and W1 to W10 are answered and recorded as a decision, committed alone, before any code.
  - [ ] 0.2 PQ1: write the note from `trustee-panel-routing-note-TEMPLATE.md`, after BigDev has read the Hindi. Only Task 6 waits for the ruling.
  - [ ] 0.3 ⛔ Row `7-27` is on `main`. `git fetch`, rebase, diff `4de35a6e2..origin/main` over "Files to change", re-read what moved. It turns `proveTable` and `readTable` into generators that work in
        turns: write AC1 in that form.
  - [ ] 0.4 Reproduce the three harms of "What is wrong today" with the real matcher on a fresh database, before fixing. If one does not reproduce, stop.
  - [ ] 0.5 Baseline: run the specs under "Tests that will feel this" and write the result down.
- [ ] **Task 1 - The days of a file (AC1, AC7)**
  - [ ] 1.1 `coveredDays(rowsAboveHeadings, lines, addedOn)` in a new `packages/bank-parsers/src/days.ts`, pure, with the dates read by `parseDate`. `BankParseResult` gains `days`.
  - [ ] 1.2 `proveTable` has the rows above the headings already (`rows.slice(0, headingIndex)`), for a PDF too: the page's head is put there by `pdfRows`. Prove that with a PDF test; `pdf-without-headings.ts` has no
        headings row of its own, so look at what stands above its first payment.
  - [ ] 1.3 `checkListAgainstFile` returns the same days. Its answer for a file with no line but a printed period: the period, no longer `null`.
  - [ ] 1.4 Measure again on BigDev's samples (`statement/` in the main checkout, git-ignored): counts and yes/no only, ⛔ never a line, a name or a number. Write the table into Debug Log.
- [ ] **Task 2 - The account and the days on the event (AC2)**
  - [ ] 2.1 `ReconciliationStatementUploadedPayloadSchema`: the four optional fields. `FamilyBank` gains `accountRank`. `chooseStatementAccount` beside `chooseStatementBank`, which it uses.
  - [ ] 2.2 `bankOf` in `routes.ts` becomes `accountOf`, for both routes; `UploadTarget` carries the rank. Contracts: `account_rank`, the two refusals. Regenerate `openapi/v1.yaml`, compare with anchors resolved.
  - [ ] 2.3 A last-four reader beside `listFamilyBanks`, that returns ciphertext and only for claims whose accounts are at one bank. The API decrypts.
- [ ] **Task 3 - The rule (AC3, AC4)**
  - [ ] 3.1 `accountCoverage` in `settlement-read.ts`: pure, unit-tested by AC3's table first. `foldStatementFacts` keeps each statement's account and days; `coversFrom` and `coversTo` are read already (F10).
  - [ ] 3.2 `readPoolSettlement` asks for the accounts and the drive's days itself. ⚠ It runs in the jobs process: prove that its login may read `claim_nominee_bank_accounts` (0056 grants `twt_app` only) with the
        login the sweeps really use, not a superuser.
  - [ ] 3.3 `listOpenReconciliationCases`: one accounts query for all pools, and the drive's days from the events it scans anyway (`alert.live`, and `close_at` on `alert.closed`). ⛔ No query per cycle. Take the arithmetic
        out of `resolveAlertLiveWindow` as a pure function and use it in both, so there are not two.
  - [ ] 3.4 `getReconciliationCaseDetail`, `listStatementDrives`, `missingStatementOf`; the new code mirrored in contracts and in the two maps of words.
  - [ ] 3.5 Then delete `poolsWithLateStatementRead` and `ReadStatements.stopsBeforeClose`. `banksReadSinceClose` goes with W10.
- [ ] **Task 4 - The API and the fourth reason (AC5, AC6)**
  - [ ] 4.1 `StatementDrive.accounts` and the case's `statement_accounts` in contracts, strict, with labels made on the server. 4.2 The reason `wrong_account`; the API refuses it for a claim with one account or none.
- [ ] **Task 5 - Staff screens (AC5, AC6; W1 to W10)**: `StatementDrivesList.tsx`, `WithdrawStatement.tsx`, `i18n-en.ts`, `ReconciliationReviewRoute.tsx`, client and hooks.
- [ ] **Task 6 - The family's page (AC8)** ⛔ after PQ1: the console's contract and handler, `upload-view.ts`, `BankStatementUpload.tsx`, `console-resume.ts`, both locale files. Then the emulator pass, by yourself.
- [ ] **Task 7 - AC9's journey and mutations.** Record each mutation you ran and what went red. Only those may be called "proven red".
- [ ] **Task 8 - Walk the staff pages** in Chromium and WebKit, by yourself: add a file under each account, a wrong pick withdrawn, the case page.
- [ ] **Task 9 - Records (AC10)**, `deferred-work.md` (`7.19-D4` stays, with a note that DL7 asks for few days), the ledger.
- [ ] **Task 10 - Full checks** once, after the code review: `pnpm turbo run lint test typecheck`, `pnpm microcopy:check`, `pnpm microcopy:test`, `ci:local` on a fresh database.

## Dev Notes

### Traps

1. ⛔ **"Uploaded after the close" is the FILE's time, never the list's.** 7.17 has it right (`uploadedAt`); keep it.
2. ⛔ **The close is an instant on Day 15.** A file added later that same day counts as after the close and may cover Day 15. AC3's "before the day it was added" must not refuse it.
3. **Indian days.** The day a file was added is `istDateOf(uploadedAt)`. ⛔ Never `toISOString().slice(0, 10)`.
4. ⛔ **Do not count the unread file as covering.** `parsed: true` on the upload says that the API read it, not that the matcher saved its lines. Coverage asks `countsAsRead`.
5. **`empty` never covers**, whatever period it prints (`-652`). A list with no deposits does: the matcher marks it read, not `empty`.
6. **The matcher reads the file again.** ⛔ It must not write or compare days: the upload's are the ones.
7. ⚠ **Test data.** 23 test files name the upload event, most of them writing it by hand. Without an account and days those statements stop counting, and many drives in tests will no longer settle. Give the shared helpers
   (`_journey.ts` and the domain ones) both, and fix the rest one by one. ⛔ Do not make the rule lenient to keep them green.
8. ⛔ **`.strict()` answers.** An older app refuses a whole answer for one unknown field: hence `with=accounts`.
9. **A name with a capital or a space** is one bank (`isSameBank`); "SBI" and "State Bank of India" are two. Then the family sees two choices for one bank: right, and no digits are shown.
10. The microcopy gate reads comments and test ids in `apps/admin/src/**`.

### Files to change

| File | Today | What changes | Must stay |
|---|---|---|---|
| `packages/bank-parsers/src/{prove,read-file,words,check-list,index}.ts`, new `days.ts` | proves lines; a list's days are its first and last line | the days covered | every proof of 7.19, line ids, `READER_VERSION`, 7-27's turns |
| `packages/domain/src/reconciliation/events.ts` | strict upload payload | four optional fields, one reason code | older events parse |
| `…/settlement-read.ts` | (c): any late read file | AC3's rule, per account | `isUnread`, `countsAsRead`, the order of `missing`, `foldPaymentStates` |
| `…/reconciliation-review-read.ts` | list and case ask (c) | the new rule, accounts on the case | one place in five for derived rows; reversed and withdrawn cases |
| `…/statement-drives-read.ts`, `…/family-banks-read.ts` | banks and branches only | accounts, last four ciphertext | a fixed number of queries |
| `…/matcher-reads.ts` | `resolveAlertLiveWindow` | its arithmetic as a pure function | its answers |
| `…/statement-withdraw-write.ts` | three reasons | the fourth | lock order, "already withdrawn" first |
| `apps/api/src/modules/reconciliation/{routes,handlers,statement-drives.handlers,statement-lists.handlers}.ts` | bank by name | account by rank, days on the event | no connection held while a file is read; refusals store nothing |
| `apps/api/src/modules/{reconciliation-review,nominee-console}/handlers.ts` | banks | accounts | the console's fail-soft; `banks` for older apps |
| `packages/contracts/src/{reconciliation,nominee-console}/*.ts`, `openapi/v1.yaml` | | the new fields | lockstep tests |
| `apps/admin/src/modules/bank-statements/*`, `apps/admin/src/routes/ReconciliationReviewRoute.tsx` | | W1 to W10 | step-up, lost answers, focus |
| `apps/mobile/components/nominee-console/*`, `packages/i18n/locales/{en,hi}/nominee-console.json` | | Task 6 | the password stage, the held file, the draft |

### Tests that will feel this

`packages/domain/tests/reconciliation/{payment-resolution,statement-bank}.test.ts`; `packages/domain/tests/integration/reconciliation/{review-queue-read,statement-drives-read,statement-set-aside,statement-transcription,statement-withdraw}.spec.ts`;
`…/alert/{settle-cycle,payment-decision-races}.spec.ts`; `…/pool/cycle-lifecycle-concurrency.spec.ts`; `apps/jobs/tests/{pool-lifecycle-live,matcher-races-live,statement-wrong-drive-live}.test.ts`; all of
`apps/api/tests/integration/reconciliation/`; `packages/bank-parsers/tests/`; `packages/contracts/tests/reconciliation.test.ts`; `apps/admin/tests/{bank-statements,bank-statement-client,reconciliation-statement-warnings}.*`;
`apps/mobile/tests/unit/bank-statement-upload-*.test.ts`. ⚠ Close and settle sweeps touch every Pariwar: use `_journey.ts`'s own pool, and `env -u DATABASE_URL` for every unscoped run.

### Lessons carried from 7.14, 7.16, 7.17, 7.19 and 7.28

- Settling, the list and the case drifted apart whenever a new state was added to one of them. Hence required arguments, not optional ones.
- A check proven only on whole samples broke on an ordinary line they lack. AC1's tests are made-up files, and the samples come after.
- 7.16's review found that staff cannot open a statement that has been read. So a wrong account can be noticed only from what people say, or from W2's days.
- The refusal of 7.17's staff list for an early stop is asked before the doubts; keep that order.

### What this story does not do

- It does not open the family's page or ask for its code (row `7-25`), and sends no message (DL9).
- It does not find the account by itself, and does not check that a file belongs to this family (F12 of 7.16 stands).
- It does not block a trustee from rejecting a screenshot case early (F15): the page now says what is missing.
- It changes nothing for a drive that is already Verified.

### Stops found on the way

| # | Stop | What it does | Owner |
|---|---|---|---|
| 1 | A bank that gives no file for one account | The drive stays Closed for good. Two accounts per family make this about twice as likely as before (DL1 A) | DL8: none yet. BigDev decides after the first counted case, or now by DL1 B |
| 2 | A family cannot reach the page (F16) | F1 to F4 are seen by nobody until then; staff add both files | row `7-25` (Row 81 (k)) |
| 3 | A file taken on Day 15 before the close, and uploaded after it, that prints "to Day 15" | Payments of that afternoon look missing | DL2's cost; not closed |

### References

- Decisions `2026-12-26-652` (DL3 to DL5, DL12), `-659`, `-660` item 2, `-667`; `2026-12-27-676` with both dated lines, `-678`; `2026-12-28-691` (DL7), `-692`, `-694`; `2026-12-30-729`
- `epics.md`, Story 7.18; roster Row 81 (g); ADR-0033, ADR-0034, ADR-0035; Stories 7.12, 7.14, 7.16, 7.17, 7.19
- `docs/runbooks/helpline-bank-statement-files.md`, `docs/runbooks/staff-bank-statement-list.md`

## Dev Agent Record

### Agent Model Used

### Debug Log References

- 2026-12-31, create-story: the period measurement (F5 to F7) was made with a throwaway script over the 16 sample files in `statement/`, printing only counts, yes/no and masked words. Six opened as data; four
  were locked; six PDFs opened, and four of those have a line with two dates near the top of page 1 that reads like a period (not HDFC's, not the SBI one). The script got no dated line from any PDF, so there the period was
  not compared with the lines.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.

### File List

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-31 | 1.0 | Created. DL1 to DL9, W1 to W10 and the family's drafts F1 to F4 proposed, not answered; PQ1's note not written |
