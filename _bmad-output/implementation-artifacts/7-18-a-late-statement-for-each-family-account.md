---
baseline_commit: 4de35a6e2
---

# Story 7.18: A late statement for each of the family's accounts `[CORRECTIVE]`

Status: done

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 7.18 at 4de35a6e2 (= origin/main, fetched), worktree .claude/worktrees/7-18-late-statement-each-account,
branch story/7-18-a-late-statement-for-each-family-account (no upstream set: push the first time with an explicit refspec). `pnpm install --ignore-scripts` was run there.
v1.1 (2026-12-31) - VALIDATED (bmad-create-story validate): 11 must-fix, 8 smaller, all applied. DL1 to DL11 and W1 to W10 are ANSWERED (`2026-12-31-745`; DL1 is B).
v1.2 (2026-12-31) - the staff sentences and the reading of a rejected payment are ANSWERED (`-745`, dated line). The Panel note: `trustee-panel-routing-note-2026-12-31-7-18-asking-a-family-for-its-other-statement.md`.
v1.5 (2026-12-31) - the Panel has RULED (`2026-12-31-746`, Trustee-ratified): PQ1 A and C together, amended; PQ2 A. Task 6 waits for no answer any more.
v1.6 (2026-12-31) - the family sees its WHOLE account number (BigDev; `-745`, third dated line). The Panel has RULED it: A (`2026-12-31-747`; `trustee-panel-routing-note-2026-12-31-7-18-follow-up-whole-account-number.md`).
OPEN: nothing. Every question is answered.

NUMBERS, seen 2026-12-31 over main and the local branches. Re-take each one immediately before writing it:
  decision id: this branch holds -747, so next free -748 | migration: NONE | permission key: NONE | feature flag: NONE
  ADR: none new (0035 and 0033 get an addendum) | roster row: none new (Row 81 (g) gets a dated line at landing) | ledger letter: 2026-12-31y (all before it are taken)

ORDER: row 7-27 (review, not landed) rewrites `prove.ts`, `read-file.ts`, `check-list.ts` and `statement-lists.handlers.ts`. ⛔ Task 1 starts only on a main that holds it.
  ⛔ Row 7-25 does not land before this story's Task 6 (`-745`).

"Read" = read in the code at 4de35a6e2. "Measured" = run on BigDev's samples on 2026-12-31, counts only. Nothing else was run and nothing was built: Task 0.4 does that.
Line numbers drift, so functions are named instead.
-->

## Story

As a **member who paid into one of a family's two accounts**,
I want a drive to be checked against the statements of both accounts, for every day I had to pay in,
so that my payment is not taken for missing because the other account, or other days, were looked at.

**Done when:** a drive has closed, only one account's statement has been read, and a payment that a member entered is not confirmed. The drive is not Verified, nobody is listed as
"no statement entry", and staff see which account is missing and which days. When the second account's statement is read, and every day of the drive is covered for both, the list and the
settling go on as today. Where everybody who entered a number is confirmed, one account's statement is enough, as today.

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
| F8 | "Has a late statement been read?" is one function, `poolsWithLateStatementRead`, with four callers: the settle read, the review list, the case detail and `missingStatementOf`. "Settling, the list and the case must agree". ⭐ The family's page (AC8) becomes the fifth | read: `settlement-read.ts`, `reconciliation-review-read.ts` |
| F9 | A list that staff add (7.17) already carries `coversFrom`, `coversTo`, `coversDrive` and `coversClose`. Its days are the file's first and last LINE, or typed by staff and then checked by a second person | read: `checkListAgainstFile`, `saveAccepted`, `postList` |
| F10 | `STATEMENT_EVENT_COLUMNS` already reads `coversFrom` and `coversTo` from the payload of ANY statement event. The upload event does not carry them | read |
| F11 | The matcher does not fetch a file again once its lines are saved. Days written by the matcher would be lost in that case, so they belong on the UPLOAD event | read: `runReconciliationMatch`, Phase 2 |
| F12 | A file with headings and no payment line goes to staff (`no_lines`). For a quiet second account this will happen | read: `uploadBankStatement`, step 4 |
| F13 | ⛔ After every read file the app tells the family *"There is nothing more you need to do right now."*, and after a file that goes to staff *"You do not need to do anything more."* On a closed drive both can turn out untrue | read: `upload.success.body`, `upload.fallback.body` |
| F14 | A wrong pick of account has no way back: 7.16's three reasons do not fit it | read: `STATEMENT_WITHDRAW_REASON_CODES` |
| F15 | A member who sent a screenshot has an open case at once, and a trustee can reject it before any statement is read. Today only warnings stand there | read: `listOpenReconciliationCases`, step 6 |
| F16 | Nothing in the app opens the family's statement page yet, and its upload is refused for want of a code (row `7-25`). So the family's half of this story cannot be reached by a family until `7-25` lands | read: `7.19-D1`, `-D2` |
| F17 | ⭐ **Accounts go for weeks without a line** (13 to 83 days in five samples). By first and last line alone, a file asked for from seven days before the drive to a week after the close would reach over a whole drive in 77 to 93 of 100 cases for four busy accounts, and in 12 for a quiet one. Staff can give days only for a file that WAITS for them, never for one the system read | measured; `whyFileIsClosed` |
| F18 | ⛔ **For a PDF whose headings cannot be read (SBI), the page's head is dropped**: `rowsWithoutHeadings` puts its own headings in row 0. For other PDFs, and for data files, the head stands above the headings | read: `pdf-without-headings.ts`; `pdf-rows.ts` part (5) |
| F19 | ⛔ A line's id is made from its ROW NUMBER, and `proveTable` looks for balances and stray payments above the headings. So rows put in there change ids and proofs | read: `deriveBankStatementEntryId`; `printing`, `joins` |
| F20 | The same payment under both accounts shows a file added under the wrong one. Four readable samples of different accounts shared no line (number, date, amount, direction) in any of the six pairs; 60 to 95 of every 100 of their credits have a number | measured |
| F21 | The review list's scan holds `alert.closed`, but not `alert.live`, and not the `close_at` of either | read: `listOpenReconciliationCases`, step 3 |
| F22 | The app knows two refusals about the bank; any other reads *"Please try again in a little while."* | read: `isBankListOld`, `uploadErrorNoticeKey` |
| F23 | A request to staff names its bank and its stored file, not its account: the account is that of the upload with the same `objectKey` | read: `ReconciliationManualTranscriptionRequestedPayloadSchema` |
| F24 | ⛔ **After a file was read the app has no button for another one**, and the bank picked first stays picked (after a file for staff there is *"Share a different file instead"*). The server takes files from the day the drive opens | read: `BankStatementUpload.tsx`, stages `parse-success` and `parse-failure`; `STATEMENT_POOL_STATES` |

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-31-746`** (Trustee-ratified, DR + KB): *"Q1 Ask in the app as well as our staff will phone the family. Family should have option to upload both account statement from first day itself. Q2 A"*. F1 to F6 are in force as
  written, but for the account's label.
- **`2026-12-31-747`** (Trustee-ratified, DR + KB): *"option A"*: the family sees its whole account number. Our reading: "first day" is the first day of the drive; staff phone when the app asks, and do not give the reason either.
- **`2026-12-31-745`**: this story's own answers (below). It narrows the next line by name.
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

## Decisions - ANSWERED (`2026-12-31-745`): DL1 is B, all others A

| # | Question | A | B |
|---|---|---|---|
| **DL1** | When is a drive Verified? | As `-660` ruled: only when both accounts are covered, even if every payment number that members entered is already confirmed. *Cost:* every family sends two files (F1), and one bank that gives no file keeps the drive Closed for good, although nobody is missing. | **⭐ CHOSEN.** Both accounts are needed before anyone is LISTED as missing. Where every entered number is CONFIRMED, one account's late statement is enough, as today. ⛔ A payment that stands rejected is not confirmed: such a drive needs both accounts, because a screenshot case can be rejected before any statement is read (F15). *Cost:* money that came into the other account with no number entered is never looked at; a drive with a rightly rejected member waits for the other account. |
| DL2 | How are a file's days known? | **⭐ The period the bank prints above the headings, widened by the first and last line; where none is printed, the first and last line.** ⛔ Not believed when a line stands more than one day outside it. Used for a list's check too. *Cost:* we trust what the bank prints: a file taken on Day 15 at noon that prints "to Day 15" counts for the whole of Day 15. | Lines only. *Cost:* measured, in three of the four files that print a period it would say "stops early" by 2 to 7 days (F5); worst for a quiet account. |
| DL3 | The first days | **⭐ Every day of the drive must be covered for the account, by one file or by several together.** *Cost:* one missing day holds the whole list back until a file with it comes. | Only tell the trustee, as 7.17 does. *Cost:* the member who paid on Day 3 can still be rejected; the epic's third criterion is not met. |
| DL4 | Which account is a file from? | **⭐ The person adding it says.** With two banks, the bank's name, as today. With one bank, staff see the bank and the whole account number. The family sees both for each account, always. *Cost:* a person can pick the wrong one (DL5); a photo of the staff list can take several families' numbers. | The system finds the account number in the file. *Cost:* some files print none (7.19), and the samples have theirs removed, so it cannot be proved. |
| DL5 | A wrong pick | **⭐ A fourth reason for withdrawing: "It was added under the wrong account".** Then the file is added again. *Cost:* two steps, and a reviewer is needed. | Let staff change the account. *Cost:* a new act with its own races, for a rare mistake. |
| DL6 | A quiet account's file with no payment line | **⭐ One member of staff says "no deposit in these days"; the printed period then proves the days, so no second person is needed** (DL2). *Cost:* one staff step for such a file. | The system accepts it alone. *Cost:* no sample to prove it on, and it changes "a file with no rows never counts" (`-652`). |
| DL7 | Which days do we ask for? | **⭐ From seven days before the drive opened, to today.** A bank that prints no period (F5) then usually shows a line before Day 1. *Cost:* we see one more week of a family's account. | From the drive's first day. *Cost:* for such banks a file whose first line is on Day 2 leaves Day 1 open, and the family is asked again. |
| DL8 | An account for which no statement can be had | **⭐ Not solved here.** The drive stays Closed, and the runbook says to count such cases (Stops, 1). *Cost:* as DL1; with DL1 B it happens only where a payment is unmatched. | Let a reviewer declare it. *Cost:* what "Verified" then means is the Panel's. |
| DL9 | Is the family told by a message? | **⭐ No text message. Its statement page asks, and staff phone too (`-746`).** *Cost:* calls for the helpline. | A text message. *Cost:* new template, new cost, a second Panel question. |
| DL10 | The same file under both accounts | **⭐ While a counted statement of each account shows the same payment, neither account is covered, and staff are told.** *Cost:* a false match holds the drive until staff withdraw one file. | Only the person's pick, and withdrawing (DL5). *Cost:* a family asked for "the other account" may share the same file again; account 2 then looks covered, and whoever paid into it is listed. |
| DL11 | A file that prints no days, and whose lines do not reach | **⭐ Staff and the family are told to get one that prints its days** (HDFC's PDF does, says `pdf-rows.ts`; its text file does not). *Cost:* one more request to some families. | A staff screen for entering the days, checked by a second person. *Cost:* a new act, event and form. |

**What DL1 B means for each reader.** Two questions, one function (AC3): *may anyone be listed?* and *has the drive what it needs?* ⛔ Never one flag for both.

**The Panel gate (template section 0), applied.** Which file counts, how days are read, who picks and what staff read are the author's. What a FAMILY is asked and told is the Panel's:

- **PQ1 - F1, F2, F3 and F6 below; PQ2 - F4 and F5.** RULED (`-746`): PQ1 A and C together, amended; PQ2 A. The note: `trustee-panel-routing-note-2026-12-31-7-18-asking-a-family-for-its-other-statement.md`. PQ1's options: the words as drafted; the same with the reason; nothing in the app and staff phone; other words. PQ2's: the new words; today's; other words. The note also states as facts: a family is asked for a second
  statement only where a payment is not confirmed; the app never says so, and never names a member; the page's own first lines say *"nothing here is due"* (`intro`), right above such a request; staff see the whole account number (and the family the last four digits: changed since, see F1); one more week of the account is asked for (DL7).
  BigDev has read the Hindi (`-745`, dated line).

### Words

**For a family (RULED, `-746` and `-747`: ⛔ not a word is changed; `{account}` is the family's label, AC5):**

| # | When | English | Hindi |
|---|---|---|---|
| F1 | Both accounts at one bank; the label everywhere | *"Which account is this statement from?"* · *"{bank}, account {number}"* | *"यह स्टेटमेंट किस खाते का है?"* · *"{bank}, खाता संख्या {number}"* |
| F2 | An account is asked for (AC8), and it has no statement yet | *"We also need a statement for this account: {account}. It should show {from} to today, even if no money came in."* | *"हमें इस खाते का स्टेटमेंट भी चाहिए: {account}। इसमें {from} से आज तक के दिन होने चाहिए, चाहे कोई पैसा न आया हो।"* |
| F3 | An account is asked for, and days are missing | *"The statement for this account does not show all the days we need: {account}. Please share one from {from} to today."* | *"इस खाते के स्टेटमेंट में वे सभी दिन नहीं हैं जो हमें चाहिए: {account}। कृपया {from} से आज तक का स्टेटमेंट साझा कीजिए।"* |
| F4 | Drive closed, a file was read: in place of *"Thank you. There is nothing more you need to do right now."* | *"Thank you. We will check it now. If we need anything more, you will see it here."* | *"धन्यवाद। अब हम इसकी जाँच करेंगे। अगर हमें और कुछ चाहिए होगा, तो वह आपको यहीं दिखेगा।"* |
| F5 | Drive closed, a file goes to staff: in place of *"You do not need to do anything more."* | *"If we need anything more, you will see it here."* | *"अगर हमें और कुछ चाहिए होगा, तो वह आपको यहीं दिखेगा।"* |
| F6 | After F3, when that account's newest statement prints no days (DL11) | *"The file you sent does not say which days it covers. If your bank also gives a PDF, please share that one."* | *"आपकी भेजी हुई फ़ाइल में यह नहीं लिखा है कि वह किन दिनों की है। अगर आपका बैंक PDF भी देता है, तो कृपया वही साझा कीजिए।"* |

**For staff (English; ANSWERED, all of them: `-745` and its dated lines; `{account}` is the staff's label, AC5):**

| # | Where | Words |
|---|---|---|
| W1 | Bank statements, intro | *"Every open or closed drive, and the statements added to it. After a drive closes it needs a statement. If a payment is not confirmed, each of the family's two accounts needs one, and every day of the drive must be covered."* |
| W2 | One line per account, closed drive, where both are needed (AC5) | covered: *"{account}: every day of the drive is covered."* · none: *"{account}: needs a statement added after the drive closed."* · unread: *"{account}: a statement is waiting to be read."* · by hand: *"{account}: a statement waits for staff."* · early: *"{account}: its statement stops on {to}, before the last day to pay ({last})."* · wrong days: *"{account}: its statement covers no day of this drive."* · gap: *"{account}: no statement shows {from} to {to}."* (one day: *"… shows {from}."*) |
| W3 | What to ask for, under W2 | *"Phone the family and ask for a statement from {from} to today. The app asks them too."* |
| W4 | Add form | *"Which account is the statement from?"* · *"Choose an account…"* · prompt *"Choose the account."* |
| W5 | Add form, confirm | today's sentence, with *"as a statement from {account}"* |
| W6 | Add form, refused | *"Choose which account the statement is from."* · *"The family's accounts have changed meanwhile. Nothing was added. Open the form again and choose the account."* |
| W7 | A statement's row: `{account}` stands where `{bank}` stands today, also on the case page. Below it, on a statement that was read | *"It covers {from} to {to}."* · where the file prints no period: *"It covers {from} to {to}, by its first and last line. The file does not print its days."* |
| W8 | Withdraw, fourth reason | *"It was added under the wrong account"* · confirm: *"Then add the same file again, under the right account."* · beside the number of confirmed payments, in place of *"If this number is large, check again that this is the wrong statement."*: *"Payments that the file shows under the right account will need no decision."* |
| W9 | `missing`, new code `days_missing` | page: *"Some days of the drive are in no statement."* · review list: *"Some days are in no statement"* |
| W10 | The case page, in place of the "Statements read since…" line and of `sameBank` | W2's lines. In `lostWhile.checked`: *"The statements from after the close have been read, and the payment is not in them."* |
| W11 | DL1 B, closed drive, everybody confirmed, one late statement read: in place of W2 and W3 | *"Every payment that members entered is confirmed, so no other statement is needed."* |
| W12 | DL10: W2 for both accounts, and `missing`, new code `same_payments` | W2: *"{account}: its statement shows the same payments as the other account's. One of the two was added under the wrong account."* · page: *"The statements of both accounts show the same payments. One must be withdrawn."* · review list: *"Both accounts show the same payments"* |
| W13 | DL11: after W3, when that account's newest statement prints no days | *"The file does not print its days. Ask for the bank's PDF, or an Excel file that prints them."* |
| W14 | `list.stopsEarly`, when the days were printed (AC7) | *"This file covers the days to {date}, before the last day to pay ({last}). If the statement prints a later last day, enter it. If not, send the list again."* |

## Policy meaning (AI-10-1)

This story tightens a predicate that can lead to a member's payment being marked as missing. In the member's words: *"Nobody says my payment is missing until the statements of both of the
family's accounts have been read for every day I had to pay in."* It only ever protects a member; it takes nothing away from one. **Not checked against the Niyamavali:** its text is
not in this repository. Story 7.12 checked its definition of "a skip" on 2026-12-26; nothing here changes when a payment counts as one.

## Acceptance Criteria

**AC1 - A file says which days it covers (DL2).**
**Given** a statement that the system reads
**When** it proves its reading
**Then** the reading carries `days: { from, to, printed }`, and `null` only when there is neither a period nor a line
- The period: a row of the file's HEAD (what stands above the headings) that holds exactly two dates, the first not after the second, with "period" or "from … to" beside them. ⛔ Never a row below the
  headings (F7). Two different periods in the head: none is believed.
- ⛔ A period that leaves any dated line more than ONE day outside it is not believed (F6 needs the one day). `12/01/2026 to 12/05/2026`, written month first, reads as January to May: believed, it would cover a whole year.
- The head is handed over BESIDE the rows, for every kind of file, and for a PDF without readable headings too (F18). ⛔ Never put into the rows (F19).
- `from` is the earlier of the printed first day and the first line; `to` the later of the printed last day and the last line (F6). Every dated line counts, withdrawals too.
- ⛔ A printed last day AFTER the day the file was added is not believed: the last line is used. The first day may still be. A period of more than 366 days is not believed.
- The line ids do not change: `READER_VERSION` stays.
- These seven forms, seen in the samples, are tests rebuilt with made-up data: "for the period (From : D To : D)", "From D To D", "Date from D to D", "Statement From : D to D", "For period: D - D", no period, and an
  interest line with a range below the headings. So are: a month-first period, a period with a line two days outside, and a PDF without readable headings whose first page prints one.
- *Added 2026-12-31 (BigDev, `-745`, fifth dated line):* "statement" before the first date with "to" between the two says a period too, *"Statement of … Account … (D to D)"*; and in the head a date may have the month's name first,
  *"for the period December 1, 2026 - December 31, 2026"*. ⛔ How a payment line's date is read does not change.

**AC2 - An upload says which account it is from (DL4).**
**Given** a claim with its two accounts
**When** the family or staff add a statement
**Then** the event `reconciliation.statement-uploaded` carries `accountRank` (1 or 2), `coversFrom`, `coversTo` and `daysPrinted`, all optional in the schema, and `bankCode` as today
- The request takes `account_rank`. With two banks, `bank_name` (or an old app's `bank_code`) still names the account. With one bank and no `account_rank`: 400 `reconciliation.account_required`, nothing stored. A
  rank that is not on the claim: 400 `reconciliation.account_not_on_claim`. The app reads both as it reads `bank_required` today (F22): it asks the console again, and never says "try again in a little while".
- `coversFrom` and `coversTo` are absent on a file for staff; its list brings them.
- A claim with no account takes the file as today, and counts as having one unnamed account.
- A statement whose event names no account counts for the one account at its bank, if there is exactly one such; else for none. (Nothing is in production; this is for test data and old events.)

**AC3 - One rule for "what do this drive's statements prove?" (DL1 B, DL3, DL10).**
An account is **covered** when all three hold, looking only at statements of that account that count as read (`countsAsRead`: not set aside, not withdrawn):
1. one of them was uploaded at or after the close and reaches the drive's last day;
2. every day of the drive is covered by at least one of them. A file covers a day when `from <= day <= to` and the day is before the Indian day the file was added, or the file was added at or
   after the close. (A file taken at noon does not show the evening.)
3. no payment line of theirs stands in a counted statement of the OTHER account too: the same number, date, amount and direction, the number not empty. Else NEITHER account is covered (`same_payments`).

One pure function in `settlement-read.ts` gives, for a closed drive, each account's state with its first gap, and two answers. ⛔ Every reader takes the one it needs:

| Answer | True when | Who asks |
|---|---|---|
| **may be listed** | EVERY account is covered, and no readable statement of the drive is unread | "no statement entry" in the list and the case; `statements_checked` |
| **has what it needs** | may be listed; OR everybody who entered a number has a live confirmation, a statement of either account meets 1, and none is unread | settling (with today's condition (d)); the `takeover` row; `missingStatementOf` (`null`) |

- "Everybody is confirmed" is `foldPaymentStates`' `confirmed` for every entered number. ⛔ `rejected`, `reversed` and `statement_withdrawn` are not. A drive for which nobody entered a number counts as confirmed, as today.
- A drive that has not what it needs waits with `no_statement` (nothing unread) or `unread_statement`, as today. ⛔ No new wait reason.
- `poolsWithLateStatementRead` goes. The function REQUIRES the accounts, the drive's days, the shared payments and who is confirmed as arguments, so that a caller which forgets one does not compile.
- A list (7.17) is asked by its days too, not by `coversClose` and `coversDrive`; the event keeps both fields. An unknown first or last day of the drive covers nothing.
- The table of cases is a unit test: one file for all days; two files that meet; two that leave one day; two where the first was added on the day it ends (that day is open); early stop; starts late; none of the
  days; right days but added before the close; the other account only; one shared payment; the same number with another amount (not shared); a line without a number on both (not shared); each with a withdrawn or
  set-aside twin; and the two answers with everybody confirmed, one rejected, one reversed.

**AC4 - What is missing, and where.** `missingStatementOf` keeps its order and gets `days_missing`, then `same_payments`, last. Beside it every closed drive gives, per account: its label, one of `covered`, `unread`,
`by_hand`, `after_close`, `wrong_days`, `stops_early`, `days_missing`, `same_payments`, the days that W2 needs, and whether its newest statement prints its days. The drive's own answer is `failed` if any file failed,
else the first account that is not covered; `null` when the drive has what it needs. The drive also says whether both accounts are needed.
- *Changed 2026-12-31 (the code review):* where somebody is not confirmed, or everybody is and no statement from after the close reaches the last day (`-758`), `same_payments` outranks the day states: an account that also misses days reads `same_payments`, so staff are told and nobody is asked (DL10).

**AC5 - Staff add and see (W1 to W8).** The Bank statements page asks for the account whenever the claim has two, shows W2, W3 and W13 for each account of a closed drive
where both are needed, W11 where they are not, and W7 on each statement.
- ⛔ Not twice: where W2 stands, the drive's own line (`missing`) shows only for `failed`. It stays for an open drive, for a claim without two accounts, and for `after_close` when everybody is confirmed.
- ⭐ **The label** (`-745`, second and third dated lines), made on the server by one function. For the FAMILY always *"{bank}, account {the whole number}"*. For STAFF the same where both accounts are at one bank; where the banks differ
  the bank's name alone, and no number is decrypted (the Panel was told so). ⛔ Never the holder, the IFSC or the UPI id. The head comments of the contract and of `family-banks-read.ts` say *"never an account number"* and are corrected.
- ⛔ The number stands in these answers and nowhere else: not in an event, an audit line, a log, an error, an address or the saved draft. The three answers go out with `cache-control: no-store` (the staff's two do not today). The
  console's answer is kept on the family's phone for reading offline, as the drive's page with both numbers is today.
- *Changed 2026-12-31 (the code review; `-745`, sixth dated line):* the copy kept on the phone holds NO account: the drive's page does not keep its numbers. From that copy no file is taken until the console has answered.
- A label must tell the two apart. A number that cannot be decrypted: the branch is added in its place; when that is the same or missing too, *"first account"* / *"second account"*, as the page lists them. Never a 500.
- Withdrawing offers the fourth reason (domain, contracts, lockstep test) only where the claim has two accounts.
- ⭐ **W3 is what tells staff to phone** (`-746`). It shows for an account exactly when the app asks for it: AC8's condition, one function. ⛔ Not while a statement from after the close waits to be read, nor for `same_payments`
  (staff withdraw one first). No list of calls and no record of a call is built.
- *Widened 2026-12-31 (`-745`, seventh dated line): everywhere - page, list, case and rule - not only for the warning.* A request to staff is answered, for the trustee's warning, only by a later statement of the SAME account, where both name one (it narrows `-667` item 2, which says the same bank). The request's account is its upload's (F23).
- Withdrawing for `wrong_account` shows W8's two sentences, and ⛔ not *"If this number is large…"*: the right file under the wrong account leaves many payments, and they come back when it is added again.

**AC6 - The case page (W10).** An undecided member's case of a closed drive shows W2's line for each account, also a case raised by a screenshot (F15). It blocks nothing, as today. (A payment is undecided there, so both accounts are needed.) `banks_read_since_close`
and the sentence that two accounts "cannot be told apart" go.

**AC7 - A list's days (DL2, DL6).** `checkListAgainstFile` returns AC1's days. So staff are asked for the days, and a second person for them, only where the file shows none, or where the check could not finish
(`not_proved`, and row 7-27's `not_finished`: both as they are). The question *"The last line of this file is dated …"* is asked only when the file's days, not its last line, stop early. Its answer carries `printed`: the
page says W14 when the days were printed, and today's sentence only when {date} IS the last line's.

**AC8 - The family's page (PQ1, PQ2: `-746`).**
**Given** a nominee on the statement page
**When** both accounts are at one bank, the page asks F1 before the file window; with two banks the bank question stays as it is
**And** ⭐ from the FIRST day of the drive until it is Verified the page offers both accounts, asked for or not: after a file is sent (read, or for staff) the question and *"Choose a file to share"* stand there again below the
answer, with NO account picked (F24). No new words: the ones the page has
**And** ⭐ the page always NAMES THE BANK (BigDev, 2026-12-31: *"can we name the bank in upload section as well"*): each account is a choice of its own with its bank's name on it, in both cases (F1's label, the number too).
The picked account's label stays on screen while the file is sent, on the password step and above the answer, so the family sees which account a file went to. A label only: ⛔ no new sentence
**And** the page ASKS for an account (F2 or F3, with F6) when all of these hold: the drive has closed; both accounts are needed (AC3: somebody who entered a number is not confirmed); this account is not covered; and no
statement from after the close, of either account, waits for the system or for staff. ⭐ Else a family would be asked for a second file in the minutes before its first one is matched
**And** on a closed drive F4 and F5 replace the two sentences of F13; on an open drive those stand
**And** both accounts `same_payments`: the family is asked nothing. Staff withdraw one first
- ⭐ The console is a FIFTH reader of AC3's rule: a read of its own in `@twt/domain` for one pool, with that one function. It says per account: rank, label, asked or not, why, from which day. ⛔ Never that a payment is
  unmatched, how many, or whose. A fault in it hides the request and nothing else.
- The console sends the accounts only to an app that asks for them (`with=accounts`, beside today's `banks`): an app that does not know a field refuses the whole answer. The upload's answer does not change; the page asks
  the console again after an upload.
- The picked account is in the saved draft like the bank today, by its rank. ⛔ Never the digits.
- Hindi and English, at letter sizes 1.0 and 2.0 on the emulator; the question is a header, each choice says whether it is selected.
- *Added 2026-12-31 (`-758`, Trustee-ratified):* where everybody is confirmed and no statement from after the close reaches the last day (and none waits, and no payments are shared), ONE account is asked for and staff are told to phone for it: the one whose statement stops short, else the first. AC5's staff page shows that account's line alone.

**AC9 - End to end, on a live database, with the real matcher and sweeps.** A family with accounts 1 and 2 at one bank; a drive of Days 1 to 15; m1 paid into 1; m2 paid into 2 on Day 11; m3 entered a number and never paid.
1. The drive closes; account 1's statement for all days is read; the checking period ends. m1 is confirmed. ⛔ Nobody is listed, the sweep waits with `no_statement`, and the page names account 2.
2. Account 2's statement holds Days 1 to 10: still nobody is listed; the page says `stops_early` and names the day it stops.
3. Another one for account 2 holds Days 12 to 16: `days_missing`, Day 11. Still nobody is listed.
4. A third one that holds Day 11 is read: m2 is confirmed and m3 alone is listed. m3 is rejected, and the drive settles.
- **Everybody confirmed (DL1 B):** a drive with m1 only, and account 1's statement read: it settles; the page says W11, and the family is not asked. The same drive where m2 sent a screenshot and was rejected before
  any statement: it waits, account 2's statement confirms m2, and it settles.
- **The same file again:** account 1's file is added under account 1, and again under account 2: ⛔ nobody is listed, both accounts say `same_payments`. The second is withdrawn with the fourth reason: m1 stays
  confirmed on the first copy, and the drive waits for account 2.
- **Both on the first day:** on Day 1 the family sends account 1's file and, without leaving the page, account 2's: two uploads, each under its own account. After the close one from after the close is still needed (`-652`).
- **A quiet account:** a file with a printed period and no line: staff say "no deposit in these days", no second person is asked, and the account is covered.
- Mutations, each must go **red**: the account left out of the rule; the last day; the first day; one gap day; the half day; a range below the headings believed; a future last day believed; a period
  with a line two days outside believed; a withdrawn file counted; the shared payment left out; a rejected payment taken for a confirmed one; the two answers of AC3 swapped; each of the five readers given yesterday's rule.

**AC10 - Records.** ADR-0035 and ADR-0033 get an addendum each. `helpline-bank-statement-files.md`: two accounts, DL7's days, and the ⚠ paragraph *"A file that the system reads counts … by the day it arrives, whatever days it
holds"*, which is untrue from now on; which files print no days, and to ask for the PDF (DL11); before adding a file, compare the account number on the page with the one the file prints, if it prints one, and ⛔ never read a whole number out on the phone; ⭐ a new step, *phoning the family* (`-746`): when W3 stands under a drive, phone, name the bank and the last four digits, and the days; the app says the same; ⛔ not why, and never that a member's payment
  has not been found; the family may send both accounts' statements from the first day; the count of banks that give no file (Stops, 1). `staff-bank-statement-list.md`: the days. Section 4's *"one statement added after it closed"*. Row 81 (g) gets its MET line **at landing**, not before.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 DL1 to DL11 and W1 to W10 are answered and recorded: `2026-12-31-745`, committed alone.
  - [x] 0.1a W11 to W14, the new sentences in W1, W8 and W10, and the reading of a rejected payment are answered (`-745`, dated line).
  - [x] 0.2 PQ1 and PQ2: the note is written (`trustee-panel-routing-note-2026-12-31-7-18-asking-a-family-for-its-other-statement.md`), after BigDev read the Hindi.
  - [x] 0.2a It is SENT (BigDev, 2026-12-31, as committed at `577754ab2`). ⛔ Its questions are frozen: a change is a follow-up note.
  - [x] 0.2b It is ruled and recorded: `2026-12-31-746`.
  - [x] 0.2c W3's new wording is answered (`-745`, fourth dated line).
  - [x] 0.2d The follow-up note (`trustee-panel-routing-note-2026-12-31-7-18-follow-up-whole-account-number.md`) is ruled: A (`2026-12-31-747`).
  - [x] 0.3 ⛔ Row `7-27` is on `main`. `git fetch`, rebase, diff `4de35a6e2..origin/main` over "Files to change", re-read what moved. It turns `proveTable` and `readTable` into generators that work in
        turns: write AC1 in that form.
  - [x] 0.4 Reproduce the three harms of "What is wrong today" with the real matcher on a fresh database, before fixing. If one does not reproduce, stop.
  - [x] 0.5 Baseline: run the specs under "Tests that will feel this" and write the result down.
- [x] **Task 1 - The days of a file (AC1, AC7)**
  - [x] 1.1 `coveredDays(head, lines, addedOn)` in a new `packages/bank-parsers/src/days.ts`, pure. ⚠ `parseDate` takes a WHOLE cell: find the dates inside a text with `DATE_IN_TEXT` of `pdf-rows.ts` (share it, made
        global), not `DAY_IN_TEXT` of `prove.ts`, which misses `01/Dec/2026`; then read each with `parseDate`. `BankParseResult` gains `days`.
  - [x] 1.2 The head (F18, F19): `rows.slice(0, headingIndex)` for a data file and for a PDF with headings. `rowsWithoutHeadings` returns `head` as a field of its own: the lines above "Balance" on its first page of payments,
        and the pages before. ⛔ Its `rows` do not change. Prove with the existing suite that no line id and no proof moved, and with a PDF test of each kind that the period is found.
  - [x] 1.3 `checkListAgainstFile` returns the same days. Its answer for a file with no line but a printed period: the period, no longer `null`.
  - [x] 1.4 Measure again on BigDev's samples (`statement/` in the main checkout, git-ignored): counts and yes/no only, ⛔ never a line, a name or a number. Write the table into Debug Log.
- [x] **Task 2 - The account and the days on the event (AC2)**
  - [x] 2.1 `ReconciliationStatementUploadedPayloadSchema`: the four optional fields. `FamilyBank` gains `accountRank`. `chooseStatementAccount` beside `chooseStatementBank`, which it uses.
  - [x] 2.2 `bankOf` in `routes.ts` becomes `accountOf`, for both routes; `UploadTarget` carries the rank. Contracts: `account_rank`, the two refusals. Regenerate `openapi/v1.yaml`, compare with anchors resolved.
  - [x] 2.3 A reader of the account numbers beside `listFamilyBanks`, that returns ciphertext: for the family's claim always, for staff only for claims whose accounts are at one bank. The API decrypts and makes the
        label with one function. Tests: staff get no number where the banks differ; no event, audit line, log or draft holds one.
- [x] **Task 3 - The rule (AC3, AC4)**
  - [x] 3.1 `accountCoverage` in `settlement-read.ts`: pure, both answers, unit-tested by AC3's table first. `foldStatementFacts` keeps each statement's account and days; `coversFrom` and `coversTo` are read already (F10),
        `accountRank` and `daysPrinted` join `STATEMENT_EVENT_COLUMNS`.
  - [x] 3.1a Shared payments: ONE query over `bank_statement_entries` for all pools asked about (a self-join on pool, number, date, amount and type, two statements), only for pools where both accounts have a counted
        statement. ⛔ A number that stands twice in ONE account's files is nothing: daily files overlap.
  - [x] 3.1b Who is confirmed: take the payment half of `readPoolSettlement` out as a reader for several alerts, and use it there, for the drives page, for a `takeover` case and for the console. The review list has the facts already.
  - [x] 3.2 `readPoolSettlement` asks for the accounts and the drive's days itself. ⚠ It runs in the jobs process: prove that its login may read `claim_nominee_bank_accounts` (0056 grants `twt_app` only, as 0071, 0078 and 0083 do for
        `pools`, `alerts` and the lines it reads today) with the login the sweeps really use, not a superuser.
  - [x] 3.3 `listOpenReconciliationCases`: one accounts query for all pools, and the drive's days from its one scan, which must first take in `alert.live` and the column `close_at`
        (F21). ⛔ No query per cycle. Take the arithmetic
        out of `resolveAlertLiveWindow` as a pure function and use it in both, so there are not two.
  - [x] 3.4 `getReconciliationCaseDetail`, `listStatementDrives`, `missingStatementOf`; the two new codes mirrored in contracts and in the two maps of words.
  - [x] 3.5 Then delete `poolsWithLateStatementRead` and `ReadStatements.stopsBeforeClose`. `banksReadSinceClose` goes with W10.
- [x] **Task 4 - The API and the fourth reason (AC5, AC6)**
  - [x] 4.1 `StatementDrive.accounts` and the case's `statement_accounts` in contracts, strict, with labels made on the server. 4.2 The reason `wrong_account`; the API refuses it for a claim with one account or none.
- [x] **Task 5 - Staff screens (AC5, AC6; W1 to W14)**: `StatementDrivesList.tsx`, `WithdrawStatement.tsx`, `i18n-en.ts`, `ReconciliationReviewRoute.tsx`, client and hooks.
- [x] **Task 6 - The family's page (AC8)**: the domain read, the console's contract and handler, `upload-view.ts`, `BankStatementUpload.tsx`, `console-resume.ts`, both locale files. Then the emulator pass, by yourself.
      ⛔ The story may land without this task only while row `7-25` has not; the row then stays `in-progress`, and `7-25` waits for it (`-745`).
- [x] **Task 7 - AC9's journey and mutations.** Record each mutation you ran and what went red. Only those may be called "proven red".
- [x] **Task 8 - Walk the staff pages** in Chromium and WebKit, by yourself: add a file under each account, the same file under both, a wrong pick withdrawn, a drive with everybody confirmed, the case page.
- [x] **Task 9 - Records (AC10)**, `deferred-work.md` (`7.19-D4` stays, with a note that DL7 asks for few days), the ledger.
- [x] **Task 10 - Full checks** once, after the code review: `pnpm turbo run lint test typecheck`, `pnpm microcopy:check`, `pnpm microcopy:test`, `ci:local` on a fresh database. ⭐ Answered by GitHub CI on the exact tip (PR run `52965615244` 53/53; `main` run `52968535960` 53/53 on attempt 1), the gate under ADR-0047. A server `ci:local` started earlier was stopped before it finished, because the code changed; nothing waited on it. The first PR run (`52962995595`) failed `friction-budget` alone: no declaration for the app change.

### Review Findings

Code review, 2026-12-31 (bmad-code-review): three readers over source, tests and docs at `951b769e8..08160266d`, merged with the three reader reports of a Codex run of the same skill the same day, which had recorded nothing. Every item below was checked against the code by reading it; no test or project code was run for this review. Checklist families 14 to 17 (added on `main` after this branch split) are applied: 15 is a gap (the jobs-login item), 14 applies to every patch below, 16 holds (row in review, Task 10 open), 17 is met except the "till / until" item.

**Decisions (BigDev)**

- [x] [Review][Decision] (high) The family's two whole account numbers are saved on the phone's disk - the console query has no `gcTime: 0`, so `components/Provider.tsx` writes the answer to MMKV (no encryption key) for up to 7 days. AC5 allows it *"as the drive's page with both numbers is today"*, and that is not so: the drive page sets `gcTime: 0` to keep the numbers off the disk (`useMemberDriveDetailQuery.ts`, header). Options: **A** (recommended) keep the console's offline copy but drop `accounts` from what is saved; offline nothing can be sent anyway. **B** save them as now, and only clear them on sign-out (the patch below). [apps/mobile/components/nominee-console/useNomineeConsoleQuery.ts:19] **ANSWERED: A (BigDev, `-745`, sixth dated line). Patch below.**
- [x] [Review][Decision] (medium) Closed drive, everybody confirmed, no late file reaching the last day: the family reads *"If we need anything more, you will see it here"* and is never asked; staff get no *Phone the family* line, and the drive stays unverified. Follows AC8 (asked only where both accounts are needed), against the words of `-746` Q2. Options: **A** (recommended) ask in this case too, which changes what a family is asked, so a Panel note; **B** no app change, and the runbook tells staff to phone from the drive's own missing line; **C** accept. Nothing is live: no family can open the page until row 7-25. [packages/domain/src/reconciliation/settlement-read.ts:540] **ANSWERED: A - to the Panel (same line). Note SENT by BigDev 2026-12-31, RULED `-758` (A): `trustee-panel-routing-note-2026-12-31-7-18-asking-when-every-payment-is-confirmed.md`.**
- [x] [Review][Decision] (medium) The helpline runbook gives staff a sentence for a family that nobody ruled: *"We check the statements of both accounts. Please send this one too, even if nothing came in."* `-746` "Not covered: any other new sentence for a family", and the option with a reason was not chosen. AC10 does not ask for the row. Options: **A** (recommended) remove it; **B** keep it and put it to the Panel. [docs/runbooks/helpline-bank-statement-files.md:48] **ANSWERED: replace the answer with F2's words (same line). Patch below.**

- [x] [Review][Decision] (medium) Found by the review of the fixes: a file for staff of one account, when a later statement of the OTHER account has been read. The drive waits on it (the account reads `by_hand`), and while it waits **neither** account is asked for and no phone line shows; yet the staff page says *"A later statement has been read, so nothing is due any more"* and the review list raises no row for it. AC5 and `-667` item 2 make only the trustee's warning go by the same account, and `-667` says in terms that the list's row keeps its rule. Options: **A** (recommended) a file is answered only by a statement of the same account everywhere: page, list, case and rule; narrows `-667` item 2. **B** leave it: staff find it by the account's line *"a statement waits for staff"*. [packages/domain/src/reconciliation/statement-drives-read.ts:211] **ANSWERED: A (BigDev, `-745`, seventh dated line). Patch below.**

**Patches**

- [x] [Review][Patch] (medium) A file waiting for staff is answered only by a statement of the same account: page, list, case and rule. [packages/domain/src/reconciliation/settlement-read.ts:718]
- [x] [Review][Patch] (high) Keep the two account numbers off the phone's disk: save the console's answer without `accounts` (decision 1 A). [apps/mobile/components/nominee-console/useNomineeConsoleQuery.ts:19]
- [x] [Review][Patch] (medium) The helpline's answer to "Why do you need the other account too?" becomes F2's words, with the account named as the phoning step names it (decision 3). [docs/runbooks/helpline-bank-statement-files.md:48]
- [x] [Review][Patch] (medium) RULED `-758` (A), built: ask the family also where everybody is confirmed and no late statement reaches the last day (decision 2 A), and the runbook's phoning step with it. [packages/domain/src/reconciliation/settlement-read.ts:540]
- [x] [Review][Patch] (high) A period printed month-first is believed when the file has payment lines: `12/01/2026 to 12/12/2026` (1 to 12 December) reads as 12 January to 12 December, the December lines sit inside it, and days the file never showed count as covered, so a member can be listed wrongly. The month-first check runs only for a file with no lines. Fix: where the month-first reading is shorter AND also holds the lines (one day's leeway), take the lines only. [packages/bank-parsers/src/days.ts:103]
- [x] [Review][Patch] (high) An old file that went to staff, already answered by a later read statement, still counts as "waiting": the family is never asked for the other account and staff get no phone line, while the staff page says nothing is due for the old file. Fix: count a `needs_transcription` file only while its request is unanswered, by a statement of the same account. [packages/domain/src/reconciliation/settlement-read.ts:515]
- [x] [Review][Patch] (medium) The same payments under both accounts go unsaid when an account also misses days: it reads `stops_early` or `days_missing`, the family is asked, staff are told to phone, and nothing says a file is under the wrong account. Against DL10 ("staff are told") and AC5 / AC8 (nobody asked). Fix: the shared payment outranks the day states; `account-coverage.test.ts` "it is the LAST thing said" pins today's order and changes with it, as does AC4's order for this case. [packages/domain/src/reconciliation/settlement-read.ts:530]
- [x] [Review][Patch] (medium) An account stays picked after a lost answer, and after *Start again* (it is seeded from the draft): the next file, of the other account, is filed under it (Trap 11). Fix: clear the pick on *Start again* and after a failure that may have been a filed one. [apps/mobile/components/nominee-console/BankStatementUpload.tsx:100]
- [x] [Review][Patch] (medium) Nothing clears the console's answer on sign-out or a change of account (the key names no member), so the next member on the phone can be shown the family's console, now with both account numbers. Fix: remove `['member','nominee-console']` on every member-data clear path in `session-context.tsx`. [apps/mobile/lib/session-context.tsx:245]
- [x] [Review][Patch] (medium) Screen reader: a new request (F2, F3, F6) appears without being announced, and F4 / F5 are hidden behind the group's fixed label (`upload.success.a11y`, `upload.fallback.a11y`), so they are never heard. Checklist 13(d). [apps/mobile/components/nominee-console/BankStatementUpload.tsx:504]
- [x] [Review][Patch] (medium) The settle sweep's new reads are never run as the jobs login: the "Task 3.2" test compares table grants and passes even if `twt_service` may read none of the four tables. Checklist 15. Fix: run the real settle reads under a role shaped like that login, RLS included; which login production uses is still to be stated. [packages/domain/tests/integration/reconciliation/account-coverage.spec.ts:240]
- [x] [Review][Patch] (medium) Helpline runbook against the pages: with two banks the staff page shows no number, so "name the bank and the last four digits" and "compare it with the one on the page" cannot be done; "nothing else finds a wrong pick" contradicts section 3; the phone line does not go "once a file has been added and read", only once the account is covered or everybody is confirmed. [docs/runbooks/helpline-bank-statement-files.md:27]
- [x] [Review][Patch] (low) A file read from a staff list never gets W13 or F6: the list's days are folded as `printed: null`, though the list check knows whether the file printed them (DL11). Fix: carry that on the transcribed event. [packages/domain/src/reconciliation/settlement-read.ts:381]
- [x] [Review][Patch] (low) After "statement", the reader also takes "till", "until" and "up to"; `-745`'s fifth dated line says "to", these two forms and no others. [packages/bank-parsers/src/days.ts:36]
- [x] [Review][Patch] (low) The test that no number is decrypted for staff at two banks compares two identical requests, so it passes either way. [apps/api/tests/integration/reconciliation/statement-each-account.spec.ts:277]
- [x] [Review][Patch] (low) No test of the case page at two banks: `'at_one_bank'` changed to `'own_claim'` would show whole numbers there unnoticed. [apps/api/src/modules/reconciliation-review/handlers.ts:209]
- [x] [Review][Patch] (low) No test that a request to staff is answered only by the same account (AC5): deleting that line leaves the tests green. [packages/domain/src/reconciliation/reconciliation-review-read.ts:1206]
- [x] [Review][Patch] (low) The mutation "answers swapped in the review list" can be seen: it raises a takeover row where everybody is confirmed. The five-reader test reads a row whose missing value is `null` as no row. Assert no takeover row, and correct the story's "cannot be seen". [packages/domain/tests/integration/reconciliation/account-coverage.spec.ts:147]
- [x] [Review][Patch] (low) Every five-reader case has one member, so a case page that used only the opened member's payment would pass. Add one confirmed and one unconfirmed member. [packages/domain/tests/integration/reconciliation/account-coverage.spec.ts]
- [x] [Review][Patch] (low) ADR-0033 says the days are written once, on the upload's event; for a list they are on the transcribed event. [docs/adr/ADR-0033-bank-statement-intake-pipeline.md:218]

**Deferred**

- [x] [Review][Defer] (low) One bank spelled two ways on a claim ("SBI", "State Bank of India") counts as two banks, so staff read no account numbers and cannot match a file to an account [packages/domain/src/reconciliation/family-banks-read.ts:27] - deferred, pre-existing (7.19's matching)

**Dismissed (12):** an unrelated head range with "period" (AC1 as written) · upload time standing for the time a file was taken (AC3 as written) · an older app with two accounts at one bank (AC2; page unreachable until 7-25) · "The app asks them too" before 7-25 (ruled words) · the console reading the cycle's payment events (existing reader) · the console hidden by a fault (existing fail-soft) · shared debit lines with no override (DL10 as ruled) · old statements without days (nothing deployed) · one-account claims losing the "read since close" line (AC6) · "also" when nothing was sent (ruled words) · `coversClose` / `coversDrive` unread (AC7 keeps them) · AC4's furthest-on account where everybody is confirmed (dev note 2).

**The patches (2026-12-31, BigDev: "1", apply every patch).** 18 applied, commit `f67ad8c5b`. Not applied: the one that waits for the Panel. **Who read them (checklist 14):** a reviewer who did not write them, twice - the fixes, then the changes made after that read; its six and four points are fixed, but for the open decision above. The last four of them were not read by anybody else. The new tests were checked to fail against the old sources (date reader 2, rule 3, app 12). Two choices made while patching, to know: the shared payment outranks the day states only where somebody is not confirmed; a staff list now keeps whether its file printed the days (migration 0275).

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
9. **A name with a capital or a space** is one bank (`isSameBank`); "SBI" and "State Bank of India" are two. Then staff see two bank names and no number; the family sees both numbers all the same.
10. ⛔ **Two answers, not one flag** (AC3). "May be listed" in the settle read keeps every drive waiting for two files; "has what it needs" in the list offers members for rejection on one.
11. ⛔ **An account that stays picked** sends the second file under the first account, and both then say `same_payments` or, worse, account 2 looks covered. Clear it after EVERY answer, *"Share a different file instead"* too.
12. ⛔ **Do not ask the family while a file is on its way** (AC8). Right after an upload almost nobody is confirmed yet.
13. The microcopy gate reads comments and test ids in `apps/admin/src/**`.

### Files to change

| File | Today | What changes | Must stay |
|---|---|---|---|
| `packages/bank-parsers/src/{prove,read-file,words,check-list,index}.ts`, `pdf-{rows,without-headings}.ts`, new `days.ts` | proves lines; a list's days are its first and last line | the days covered | every proof of 7.19, line ids, `READER_VERSION`, 7-27's turns |
| `packages/domain/src/reconciliation/events.ts` | strict upload payload | four optional fields, one reason code | older events parse |
| `…/settlement-read.ts` | (c): any late read file | AC3's rule, per account; its payment half as a reader of its own | `isUnread`, `countsAsRead`, the order of `missing`, `foldPaymentStates` |
| `…/reconciliation-review-read.ts` | list and case ask (c) | the new rule, accounts on the case | one place in five for derived rows; reversed and withdrawn cases |
| `…/statement-drives-read.ts`, `…/family-banks-read.ts` | banks and branches only | accounts, their numbers as ciphertext | a fixed number of queries |
| `…/matcher-reads.ts` | `resolveAlertLiveWindow` | its arithmetic as a pure function | its answers |
| `…/statement-withdraw-write.ts` | three reasons | the fourth | lock order, "already withdrawn" first |
| `apps/api/src/modules/reconciliation/{routes,handlers,statement-drives.handlers,statement-lists.handlers}.ts` | bank by name | account by rank, days on the event | no connection held while a file is read; refusals store nothing |
| `apps/api/src/modules/{reconciliation-review,nominee-console}/handlers.ts` | banks | accounts; who is asked (AC8), by a new domain read | the console's fail-soft; `banks` for older apps |
| `packages/contracts/src/{reconciliation,nominee-console}/*.ts`, `openapi/v1.yaml` | | the new fields | lockstep tests |
| `apps/admin/src/modules/bank-statements/*`, `apps/admin/src/routes/ReconciliationReviewRoute.tsx` | | W1 to W14 | step-up, lost answers, focus |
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
| 1 | A bank that gives no file for one account | Where a payment is not confirmed, or stands rejected, the drive stays Closed for good | DL8: none yet. BigDev decides after the first counted case |
| 2 | A family cannot reach the page (F16) | F1 to F6 are seen by nobody until then; staff add the files | row `7-25` (Row 81 (k)) |
| 3 | A file taken on Day 15 before the close, and uploaded after it, that prints "to Day 15" | Payments of that afternoon look missing | DL2's cost; not closed |
| 4 | A quiet account whose bank prints its days in no kind of file | It is covered only when a line happens to stand after the last day and one before the first (F17) | DL11: ask for another kind of file; count the cases with 1 |
| 5 | A wrong pick that shares no payment (another month's file of account 1 under account 2; a file with no numbers) | Account 2 looks covered | DL5: staff see the account on every row (W7), and can compare its number with the one printed in the file while they hold it. Not closed |
| 6 | A true payment that stands in both accounts' files | Both say `same_payments`, and the drive waits | DL10's cost; none seen in the samples (F20) |

### References

- Decision `2026-12-31-745` (this story)
- Decisions `2026-12-26-652` (DL3 to DL5, DL12), `-659`, `-660` item 2, `-667`; `2026-12-27-676` with both dated lines, `-678`; `2026-12-28-691` (DL7), `-692`, `-694`; `2026-12-30-729`
- `epics.md`, Story 7.18; roster Row 81 (g); ADR-0033, ADR-0034, ADR-0035; Stories 7.12, 7.14, 7.16, 7.17, 7.19
- `docs/runbooks/helpline-bank-statement-files.md`, `docs/runbooks/staff-bank-statement-list.md`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), bmad-dev-story, 2026-12-31.

### Debug Log References

- 2026-12-31, create-story: the period measurement (F5 to F7) was made with a throwaway script over the 16 sample files in `statement/`, printing only counts, yes/no and masked words. Six opened as data; four
  were locked; six PDFs opened, and four of those have a line with two dates near the top of page 1 that reads like a period (not HDFC's, not the SBI one). The script got no dated line from any PDF, so there the period was
  not compared with the lines.
- 2026-12-31, validate: F17 and F20 were made the same way, with the package's own reader over the same files, counts only: five files proved, four of them read with their numbers. AC1's rule found exactly one period in each of
  the four data files that print one. No PDF of the samples is read at present, so the rule was not tried on a real PDF.
- 2026-12-31, dev-story, Task 0: the branch was rebased onto main `951b769e8` (from `4de35a6e2`; frontmatter keeps the old one). All tests run on the test server `twt-test`, own folder, database and port.
  - 0.4, on the code as it was, real routes, matcher and sweeps, a drive whose fifteen days are over: all THREE harms reproduce. Each time the member who had paid was offered as `no_statement_entry`.
  - 0.5, baseline, all green: api reconciliation 110, domain (reconciliation, settle, races) 296, jobs live 13, bank-parsers 426, contracts 15, admin 91, mobile 67.
- 2026-12-31, Task 1.4, the 16 samples again, on BigDev's Mac, counts and yes/no only. "Wider" is how many days the printed period adds before the first line and after the last:

  | Kind | Files | Printed days believed | Wider at the start | Wider at the end |
  |---|---|---|---|---|
  | Data files that prove and print a period | 4 | 4 | 0, 1, 2, 15 days | 0, 2, 6, 7 days |
  | Data file that proves and prints none | 1 | 0 | - | - |
  | PDF read for a list, period believed | 1 | 1 | 2 days | 7 days |
  | PDFs read for a list, a period AC1's rule does not know | 2 | 0 | - | - |
  | Not proved by their dates | 2 | - | - | - |
  | Locked, or no text | 6 | - | - | - |

  ⚠ The two PDFs of the fourth row DO print their days: one as "Statement of … account … (D to D)", with neither "period" nor "from"; one as "for the period …" with dates in a form that no reader of ours knows.
  AC1 names the words, so the rule was not widened: such a file counts by its first and last line, which only ever asks for more. Put to BigDev at the end of the story.
- 2026-12-31, Task 3.2, the sweeps' login. Settling runs on the jobs service login and switches to no role. `pools`, `alerts` and `bank_statement_entries`, which it reads today, are granted to `twt_app` only, and so is
  `claim_nominee_bank_accounts`: whoever may settle today may read the accounts (pinned in `account-coverage.spec.ts`). ⚠ Which role the PRODUCTION jobs login holds is written nowhere (ADR-0040): not proven here.
- 2026-12-31, Task 7, mutations, each on a copy, one at a time. ⭐ PROVEN RED (25 in the domain, unit + live): the account left out; the last day; the first day; one gap day; the half day; the half day by the UTC day; "after the
  close" by the day; a withdrawn file counted; the shared payment left out, and without its amount, day, direction, or with an empty number; a rejected payment taken for a confirmed one; the two answers swapped in the settle read
  and in the case; each of the FIVE readers given yesterday's rule; the family asked while a file waits, and though everybody is confirmed; an unread file passed over; staff's reader taking every number.
  In `bank-parsers` (9): a period below the headings believed; a future last day believed, with lines and with none; a month-first period with no line; a line two days outside believed, and none allowed outside; the lines alone; the
  first of two periods; the head of a PDF without headings dropped. On the family's page (6): the account left picked; asked while the file is on its way; an old answer brings the request back; no chooser below the answer; the open
  drive's words on a closed one; the number in the draft. ⚠ Two of these survived at first. The period below the headings: no test covered it, one was added. The request while a file is on its way: the mutated line did nothing, it was
  removed, and the condition that does the work was mutated instead.
- 2026-12-31, the checks on the final code `b26e5ed85`, all on the test server, all green. With a database: api reconciliation 123 (AC9's journey is one of them), domain (reconciliation, settle, races, console) 191, jobs live 13.
  Every package's own suite without a database: bank-parsers 458, contracts 2,186, domain 5,236, api 1,903, admin 4,145, mobile 4,454, jobs 1,902 and the smaller ones. ⚠ There the database tests are SKIPPED (in the domain 6,518, in the API
  3,411): beyond the live ones named here they have not been run on this code. That is Task 10. Typecheck and lint of every package, microcopy, friction, survey-advisory, i18n parity and OpenAPI: green.
  ⚠ SURVIVED, and cannot be seen: the two answers swapped in the review LIST. They differ only when everybody is confirmed, and then there is nobody to list. ⛔ *Corrected by the code review, 2026-12-31:* it can be seen - the swap raises a takeover row where everybody is confirmed; the five-readers test now says whether there is one.
- 2026-12-31, Task 8, the staff pages in Chromium and in WebKit, 19 of 19 checks in each, on a seeded API with real sign-ins and codes: a file under each account, one that stops early, the same payment under both, a wrong pick
  withdrawn, a drive with everybody confirmed, two banks (names, no number), the case page. Nothing in the console; no account number in the server's log.
- 2026-12-31, Task 6, the emulator (Pixel_9), Hindi and English, letter size 1.0 and 2.0: both accounts asked for; a file for account 1; the question again below the answer with nothing picked; after the matcher only account 2 is asked
  for; a file that stops early, then F3 and F6; a file for staff (F5), and nothing asked meanwhile. Found there and fixed: an account not picked looked like plain text; a button that cannot be pressed did not look it; the tops of Hindi
  vowel signs were cut at 2.0; *"Share a different file instead"* was cut at 2.0 (changed after the walk, not looked at again). Also found, by a mutation that survived: a photo sent right
  after a file brought back the request from before that file (fixed, pinned). Not walked there: two banks, the password step (render tests only). TalkBack: not run (non-blocking, `-568`).

- 2026-12-31, the widened rule (`-745`, fifth dated line). Tests first: 6 red on the old rule, then the whole of bank-parsers green, 468. The 16 samples again, on BigDev's Mac, counts only: the two PDFs' days are believed, each 0 days
  wider at the start and 2 at the end; the other fourteen read as in the table above. PROVEN RED (5): a dash enough after "statement"; "statement" anywhere in the row; inside another word; not known; the month's name first not known.
  Live again on the rebuilt reader: api reconciliation 123, jobs 13, both green.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- 2026-12-31, dev-story. AC1 to AC10 are built. Tasks 0 to 9 are done; ⛔ Task 10 (one full `ci:local`) waits for the code review, as the task says.
- ⭐ The rule is one pure function, `accountCoverage`, with two answers. `poolsWithLateStatementRead`, `stopsBeforeClose` and `banksReadSinceClose` are gone.
- **Read this in review, choices the story left open or that differ from today:**
  1. A drive that waits and has ANY unread statement now says `unread_statement`, also when no late one was read (AC3's words). Until now it said `no_statement` there. Five tests pinned the old word and were changed.
  2. Where everybody is confirmed and one statement is enough, `missing` names the account that is furthest on, not the first (else the page would say "needs a statement" beside one that is being read).
  3. A printed last day in the future with NO line at all gives no days (there is no last line to take): staff enter them. A period with no line that is shorter read month first is not believed either.
  4. The family's fallback label, where a number cannot be had and the branch says nothing, is *"Account 1"* / *"खाता 1"*, the words the drive's own page has: *"first account"* has no ruled Hindi. Staff read *"first account"*.
  5. The refusal "wrong account" on a claim without two accounts shows an existing sentence on the page; the page never offers that reason there.
- `openapi/v1.yaml` does not change: these routes were never in it.
- The two sample PDFs whose printed days AC1's rule did not know are read now: BigDev, *"widen it"* (`2026-12-31-745`, fifth dated line; AC1's last point; commit `2371b6e5d`).

### File List

- `.decision-log.md` (changed)
- `_bmad-output/implementation-artifacts/7-18-a-late-statement-for-each-family-account.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md` (changed)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (changed)
- `_bmad-output/planning-artifacts/epics.md` (changed)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-7-18-asking-a-family-for-its-other-statement.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-7-18-follow-up-whole-account-number.md` (new)
- `apps/admin/src/api/client.ts` (changed)
- `apps/admin/src/api/hooks.ts` (changed)
- `apps/admin/src/modules/bank-statements/AddList.tsx` (changed)
- `apps/admin/src/modules/bank-statements/CloseRequest.tsx` (changed)
- `apps/admin/src/modules/bank-statements/StatementDrivesList.tsx` (changed)
- `apps/admin/src/modules/bank-statements/StatementFile.tsx` (changed)
- `apps/admin/src/modules/bank-statements/WithdrawStatement.tsx` (changed)
- `apps/admin/src/modules/bank-statements/i18n-en.ts` (changed)
- `apps/admin/src/modules/bank-statements/index.ts` (changed)
- `apps/admin/src/modules/bank-statements/words.ts` (changed)
- `apps/admin/src/routes/ReconciliationReviewRoute.tsx` (changed)
- `apps/admin/tests/bank-statement-client.test.ts` (changed)
- `apps/admin/tests/bank-statements.test.tsx` (changed)
- `apps/admin/tests/reconciliation-statement-warnings.test.tsx` (changed)
- `apps/admin/tests/statement-file.test.tsx` (changed)
- `apps/api/src/modules/nominee-console/handlers.ts` (changed)
- `apps/api/src/modules/reconciliation-review/handlers.ts` (changed)
- `apps/api/src/modules/reconciliation/account-labels.ts` (new)
- `apps/api/src/modules/reconciliation/handlers.ts` (changed)
- `apps/api/src/modules/reconciliation/routes.ts` (changed)
- `apps/api/src/modules/reconciliation/statement-drives.handlers.ts` (changed)
- `apps/api/src/modules/reconciliation/statement-lists.handlers.ts` (changed)
- `apps/api/tests/integration/reconciliation/_journey.ts` (changed)
- `apps/api/tests/integration/reconciliation/review-derived-case.spec.ts` (changed)
- `apps/api/tests/integration/reconciliation/statement-drives.spec.ts` (changed)
- `apps/api/tests/integration/reconciliation/statement-each-account.spec.ts` (new)
- `apps/api/tests/integration/reconciliation/statement-lists-days-and-requests.spec.ts` (changed)
- `apps/api/tests/integration/reconciliation/statement-lists-end-to-end.spec.ts` (changed)
- `apps/api/tests/integration/reconciliation/statement-lists.spec.ts` (changed)
- `apps/api/tests/unit/account-labels.test.ts` (new)
- `apps/api/tests/unit/nominee-console.test.ts` (changed)
- `apps/jobs/tests/matcher-races-live.test.ts` (changed)
- `apps/jobs/tests/pool-lifecycle-live.test.ts` (changed)
- `apps/jobs/tests/statement-wrong-drive-live.test.ts` (changed)
- `apps/mobile/components/nominee-console/BankStatementUpload.tsx` (changed)
- `apps/mobile/components/nominee-console/NomineeConsole.tsx` (changed)
- `apps/mobile/components/nominee-console/console-resume.ts` (changed)
- `apps/mobile/components/nominee-console/console-view.ts` (changed)
- `apps/mobile/components/nominee-console/upload-view.ts` (changed)
- `apps/mobile/tests/unit/bank-statement-upload-render.test.ts` (changed)
- `apps/mobile/tests/unit/bank-statement-upload-view.test.ts` (changed)
- `apps/mobile/tests/unit/nominee-console-resume.test.ts` (changed)
- `apps/mobile/tests/unit/nominee-console-view.test.ts` (changed)
- `docs/adr/ADR-0033-bank-statement-intake-pipeline.md` (changed)
- `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md` (changed)
- `docs/launch-gate-inventory/inventory-roster.md` (changed)
- `docs/runbooks/helpline-bank-statement-files.md` (changed)
- `docs/runbooks/staff-bank-statement-list.md` (changed)
- `packages/api-client/src/index.ts` (changed)
- `packages/api-client/tests/member-statement-client.test.ts` (changed)
- `packages/bank-parsers/README.md` (changed)
- `packages/bank-parsers/src/cells.ts` (changed)
- `packages/bank-parsers/src/check-list.ts` (changed)
- `packages/bank-parsers/src/days.ts` (new)
- `packages/bank-parsers/src/index.ts` (changed)
- `packages/bank-parsers/src/pdf-rows.ts` (changed)
- `packages/bank-parsers/src/pdf-without-headings.ts` (changed)
- `packages/bank-parsers/src/prove.ts` (changed)
- `packages/bank-parsers/src/read-file.ts` (changed)
- `packages/bank-parsers/src/words.ts` (changed)
- `packages/bank-parsers/tests/check-list.test.ts` (changed)
- `packages/bank-parsers/tests/days.test.ts` (new)
- `packages/contracts/src/nominee-console/nominee-console.ts` (changed)
- `packages/contracts/src/reconciliation/reconciliation-review.ts` (changed)
- `packages/contracts/src/reconciliation/statement-drives.ts` (changed)
- `packages/contracts/src/reconciliation/statement-storage.ts` (changed)
- `packages/contracts/src/reconciliation/statement-transcription.ts` (changed)
- `packages/contracts/src/reconciliation/statement-withdraw.ts` (changed)
- `packages/contracts/tests/reconciliation.test.ts` (changed)
- `packages/domain/src/reconciliation/events.ts` (changed)
- `packages/domain/src/reconciliation/family-banks-read.ts` (changed)
- `packages/domain/src/reconciliation/family-statement-read.ts` (new)
- `packages/domain/src/reconciliation/index.ts` (changed)
- `packages/domain/src/reconciliation/matcher-reads.ts` (changed)
- `packages/domain/src/reconciliation/reconciliation-review-read.ts` (changed)
- `packages/domain/src/reconciliation/settlement-read.ts` (changed)
- `packages/domain/src/reconciliation/statement-drives-read.ts` (changed)
- `packages/domain/src/reconciliation/statement-withdraw-write.ts` (changed)
- `packages/domain/tests/integration/_helpers.ts` (changed)
- `packages/domain/tests/integration/alert/payment-decision-races.spec.ts` (changed)
- `packages/domain/tests/integration/alert/settle-cycle.spec.ts` (changed)
- `packages/domain/tests/integration/pool/cycle-lifecycle-concurrency.spec.ts` (changed)
- `packages/domain/tests/integration/reconciliation/account-coverage.spec.ts` (new)
- `packages/domain/tests/integration/reconciliation/review-queue-read.spec.ts` (changed)
- `packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts` (changed)
- `packages/domain/tests/integration/reconciliation/statement-set-aside.spec.ts` (changed)
- `packages/domain/tests/integration/reconciliation/statement-transcription.spec.ts` (changed)
- `packages/domain/tests/integration/reconciliation/statement-withdraw.spec.ts` (changed)
- `packages/domain/tests/reconciliation/account-coverage.test.ts` (new)
- `packages/domain/tests/reconciliation/payment-resolution.test.ts` (changed)
- `packages/i18n/locales/en/nominee-console.json` (changed)
- `packages/i18n/locales/hi/nominee-console.json` (changed)

### Rebased for the pull request (2026-12-31)

The branch's 44 commits were rebuilt on main `53cbfb652` (which had gained Stories 14.8, 6.45 and the Epic 12 retrospective); its tip was then `0c0be723d`. Only record files conflicted. Each commit keeps its message and its change to every file; `main`'s decision entries and this branch's are unchanged byte for byte. The commit ids that the records above cite:

| Cited | Now |
|---|---|
| `b26e5ed85` | `3c2afc095` |
| `2371b6e5d` | `ca6d49893` |
| `08160266d` | `3458c6a39` |
| `3c04c9675` | `d0f773adf` |
| `f67ad8c5b` | `3caf9a3da` |

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-31 | 1.0 | Created. DL1 to DL9, W1 to W10 and the family's drafts F1 to F4 proposed, not answered; PQ1's note not written |
| 2026-12-31 | 1.1 | Validated: 11 must-fix, 8 smaller, all applied. DL1 B, DL2 to DL9 A, new DL10 and DL11, W1 to W10 answered (`2026-12-31-745`). The rule now gives two answers; the same payment under both accounts holds a drive; a period is checked against the lines; the head of a PDF without headings is kept; F4 to F6 redrafted. The staff sentences marked ⚠ proposed; PQ1's note not written |
| 2026-12-31 | 1.2 | The staff sentences, the reading of a rejected payment and the Hindi answered by BigDev (`-745`, dated line). The Panel note written, not sent: PQ1 (asking for the other statement) and PQ2 (after a file is sent) |
| 2026-12-31 | 1.3 | Staff see the whole account number where the label needs one, the family the last four digits (BigDev; `-745`, second dated line); the Panel note corrected before sending |
| 2026-12-31 | 1.4 | The Panel note is SENT (BigDev), not ruled; its questions are frozen |
| 2026-12-31 | 1.5 | The Panel has ruled (`2026-12-31-746`): the app asks and staff phone; both accounts from the first day; F1 to F6 in force. New: F24, the second file on the same page, W3 as the sign to phone, the runbook's step, the bank named throughout the upload (AC8, BigDev). W3's new wording proposed |
| 2026-12-31 | 1.6 | The family sees its whole account number, always (BigDev; `-745`, third dated line). A follow-up note to the Panel written, not sent |
| 2026-12-31 | 1.7 | W3 replaced: staff phone the family (`-745`, fourth dated line). The follow-up note is SENT, not ruled |
| 2026-12-31 | 1.8 | The Panel has ruled the follow-up: A, the whole account number (`2026-12-31-747`). No question is open |
| 2026-12-31 | 2.0 | Built (bmad-dev-story), on main `951b769e8`: AC1 to AC10, Tasks 0 to 9. Status in-progress -> review. Task 10 follows the code review |
| 2026-12-31 | 2.1 | AC1 widened by two forms of printing the days (BigDev, `2026-12-31-745`, fifth dated line). Status stays review |
| 2026-12-31 | 2.2 | Code review (bmad-code-review): 4 decisions (3 answered, 1 open), 18 patches applied, 1 waiting for the Panel, 1 deferred, 12 dismissed. Status review -> in-progress |
| 2026-12-31 | 2.3 | The open choice answered (A, `-745` seventh dated line) and the Panel ruled the all-confirmed case (`-758`, A); both built and read by the reviewer. Rebased onto main for the pull request. Status in-progress -> review |
| 2026-12-31 | 2.4 | **LANDED** on `main`: PR #457, `53cbfb652..1b1458174`, 46 commits, `scripts/land.sh 457`; PR run `52965615244` 53/53; `main` run `52968535960` 53/53 on attempt 1. Story and row `done`. ⛔ Not done: the app changes made after the code review were not walked on an emulator again |
