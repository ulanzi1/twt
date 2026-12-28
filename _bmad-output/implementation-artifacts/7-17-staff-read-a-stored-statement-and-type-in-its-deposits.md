---
baseline_commit: 1637c7a11
---

# Story 7.17: Staff add a list made from a stored statement, and the system checks it against the bank's file `[SURFACE / CORRECTIVE]`

Status: done

**The row's key keeps its old name** ("staff read a stored statement and type in its deposits"). Since `2026-12-27-690` nobody types a statement in.

**Every question is answered:** the build decisions (BigDev, `2026-12-27-691`); PQ1 and PQ2, both A (the Panel, `2026-12-28-692`). No task waits for an answer.

<!--
v2.0 (2026-12-27) - VALIDATED again after 7-19 landed, and rewritten around `2026-12-27-690`. Worktree .claude/worktrees/7-17-staff-read-statement, moved forward to 1637c7a11 (origin/main).
Branch story/7-17-staff-read-a-stored-statement-and-type-in-its-deposits. Its upstream is origin/main: push with an explicit refspec.

NUMBERS, seen 2026-12-27. Re-take each one immediately before writing it:
  decision id: -690, -691 and `2026-12-28-692` TAKEN by this story; next free -693 | migration: next free 0262 | ledger letters: 27bh and 27bi taken here
  roster row: no new row (Row 81 (f) gets dated lines) | permission key: NONE under PQ1 A or B | feature flag: NONE | ADR: NONE new (0034 and 0035 get addenda)
Code pointers were read at 1637c7a11 and will drift: re-read the FUNCTION they name.
"Measured" = a trial script on BigDev's real samples, counts only. No repo code was written.
-->

## Story

As a **member of the Trust's staff**,
I want to add a list of deposits that a program made from a family's statement, and have the system check it against the bank's own file,
so that a family whose file the system cannot read by itself is not left with a drive that can never be "Verified", and nobody types a statement in by hand.

## Why this story exists

- The family is told: *"someone from our team will read it for you within a day or two."* Only the request was built. Nobody can open the file.
- `2026-12-26-666` (Trustee-ratified): a file counts only when its own arithmetic proves the reading; *"If not, staff read it."*
- Since `7-19`, the PDFs of Axis, Canara, HDFC, ICICI and Indian Bank come to staff (`2026-12-27-689`). A drive may hold thousands of deposits (the pilot is 1,000 to 5,000 members), so typing is no answer.
- Roster **Row 81 (f)** needs it before the first real drive.

**The flow (`2026-12-27-690`):** the system could not prove a file → staff download it → a program **on an office computer** makes a list (date, payment number, amount) → staff upload the list → the system checks it
against the bank's file → it is matched. A second person looks only when the system cannot be sure (`2026-12-28-692`). A file the system proves by itself never comes here.

**Done when:** on real code, a closed drive whose only statement from after the close is a **PDF with its payment numbers off their lines** goes from Closed to Verified, locked or not: one person opens it and adds a list, the system's check
passes, the matcher confirms, the drive settles. And a file whose balance does not add up does the same with a second person.

## What the validation found (this shapes the story)

| # | Fact at `1637c7a11` | Where |
|---|---|---|
| F1 | The matcher skips every upload with `parsed: false`, for ever. Rows saved for such a file would be matched, but the file would **never be marked read**, so it could never count as the late statement | `matcher-worker.ts`, Phase 2, first `continue` |
| F2 | **A request can never be answered by its own file.** The request is written just after its upload, and only a statement with a LATER place on the stream answers | `handlers.ts` `raiseFallbackTask`; `settlement-read.ts` `isTranscriptionAnswered` |
| F3 | The review list keeps only the **latest** request per drive. Once files are answered one by one, an older open request would vanish behind a finished newer one | `reconciliation-review-read.ts`, `transcriptionCases` |
| F4 | A file waiting for a person does not hold its drive (`readable: false`). Once its lines are saved it must, until every verdict is written | `settlement-read.ts` `isUnread` |
| F5 | The bank is the name recorded on the claim. A claim with no account stores `unknown` on the upload and `null` on the request; any later statement that has been read answers a `null` request | `family-banks-read.ts` `NO_BANK_RECORDED`; `raiseFallbackTask` |
| F6 | 7.19 added a rule: a request whose bank name was corrected on the claim since is answered by any later read statement, if the claim has ONE bank (`isGone`) | `getReconciliationCaseDetail` |
| F7 | "Uploaded after the close" says nothing about the days the file covers. A file sent on Day 17 may stop at Day 10 | `poolsWithLateStatementRead` |
| F8 | The Bank statements page shows the row count from the **upload**, which is 0 for these files | `statement-drives-read.ts` `rowsRead` |
| F9 | **A locked file is stored still locked**, with its password kept encrypted for the drive (`statement_file_passwords`). Only the server can open it | 7.19; `statement-passwords.ts` |
| F10 | The local-disk adapter's signed link is a `file://` address no browser opens. The stored type now comes from the file's bytes (7.19), and the link serves it: text and PDF open in the browser instead of downloading | `local-fs.ts`; `handlers.ts` `STORED_TYPE` |
| F11 | The matcher needs a line whose number equals the member's, letter for letter. A member can enter 12 digits, or 22 letters and digits; 16 (NEFT) only from row `7-24` | `CONTRIBUTION_UTR_REGEX`; `matcher.ts` |
| F12 | Raw files go after 180 days (ADR-0034). The safety scan passes every file (row `7-23`) | `createNoOpStatementScanner` |
| F13 | **HDFC pads a 12-digit number to 16 digits (`0000...`).** Copied as printed, it never equals the member's number. The reader saves the last 12 | `payment-number.ts` `usable` |
| F14 | Of two lines with the same number in one drive, the matcher takes the one with the LOWER id | `matcher.ts` `matchPool` |
| F15 | The review list reads a mismatch's amounts as 4-byte integers (`::int`): one above 2,147,483,647 paise makes the whole list fail | `reconciliation-review-read.ts` |
| F16 | ⛔ **No database connection may be held while a file is fetched or read** (`2026-12-27-686` item 2). The admin routes hold one from the scope hook on; 7.19's staff upload ends it first (`closeScopeTx`) | `routes.ts`, the staff upload |
| F17 | The reader works on two files at a time per process, shared with the families' uploads. When none comes free it throws `StatementReaderBusyError` | `open-file.ts` |
| F18 | **Measured:** in the Axis, Canara and ICICI PDFs, with the payment numbers left aside, every rule of 7.19's proof held. All 743 lines they share with the same accounts' CSV or Excel file had the same date, amount and balance | Trial script |
| F19 | **Measured:** of 199 deposits with a number, it stood on the payment's line for 51, next to it for 147, and was not found there for 1 | Trial script |
| F20 | **Measured:** the lines next to a deposit often hold another number too (Axis 11 of 45 deposits, Canara 30 of 67, ICICI 85 of 133), often a withdrawal's. So "next to it" alone does not catch a number taken from the neighbour, and "a number was left out" cannot be asked of every number | Trial script |
| F21 | Not measured: HDFC's PDF (locked). Indian Bank's sample fails the date rule, as its Excel does | - |

## The Panel questions - ANSWERED: PQ1 A, PQ2 A (`2026-12-28-692`)

Note: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-7-17-who-reads-a-bank-statement.md` (SENT by BigDev, recorded 2026-12-28, as committed at `73562ab32`; ruled the same day).

| | Question | Ruled (DR + KB) | In the code |
|---|---|---|---|
| **PQ1** | Who opens the file and adds the list, and who checks when a check is needed? | **A:** the helpline adds; the finance officer or the Pariwar Admin checks | Adding: `claim.file`. Checking: `reconciliation.review`. No new grant |
| **PQ2** | When every check of the system passes, is a second person still needed? | **A:** no. One is needed when the system has a doubt, or cannot prove the file | `ACCEPT_WITHOUT_SECOND_PERSON` is on |

**The password of a locked file** is shown to whoever may open the file (BigDev, `2026-12-27-691`, dated line). PQ1's note says so. The family is told in counsel's Claim Terms, before go-live: no work here.

Keep the two permission keys in two named constants, and PQ2 in one (`ACCEPT_WITHOUT_SECOND_PERSON`), so that a later ruling changes a line.

## Build decisions

**Answered by BigDev** (`2026-12-27-690`): only for a file the system could not prove; a list, no typing form; staff download the file; the program runs on an office computer; the system checks the list; 5,000 lines.
**Answered earlier** (`2026-12-27-676`, second dated line): A1 (the first day covered is shown to the trustee and blocks nothing) and B1 (a file that shows no days: the dates of its first and last line).

**Agreed by BigDev, all as proposed** (`2026-12-27-691`):

| DL | Decision | Why, and the cost |
|---|---|---|
| **DL1** Where | A page of its own for one file, opened from the Bank statements list | Cost: one more page |
| **DL2** A second person, when one is needed | Can never be someone who sent ANY version of that file's list. Held by the writer, and by the database for the same version | The Super Admin holds both keys. Cost: a Pariwar with one staff member cannot finish such a file |
| **DL3** Which files | Only a file with status `needs_transcription`, while it waits | Nobody can browse statements already dealt with. Cost: to look at a finished file later, a new decision is needed |
| **DL5** What the list holds | Every deposit dated inside the drive's days, and nothing else: date, amount, number or none. Other columns are dropped in the browser and never sent | The family's other money is not copied. Cost: none seen |
| **DL6** The second person's check | A doubt about a number: they see the marked lines first. A file whose balance proves nothing: they open the file, count the deposits in the drive's days and enter the count BEFORE the lines are shown, then compare every line. They accept or send back with a fixed reason; they cannot edit | Cost: for a long file with a damaged balance this is real work. Asking for Excel or CSV is quicker |
| **DL7** The days covered | Filled in by the system from the file's first and last line when it proved the file. If the file prints other days, staff may enter those, and then a second person must accept. The statement counts as the one from after the close only if it reaches the drive's LAST day | Closes F7 for these files. Cost: strict: a file with no payment on the last day needs the printed days and a second person |
| **DL9** Closing a request | A reviewer (`reconciliation.review`) closes a request without a list, with a fixed reason. **"The same file has been read since"** (they pick which) and **"It is not a bank statement"**: the warning goes. **"It cannot be read"** and **"The stored file is missing"**: whoever decides a member's payment is still warned. No undo | `7.14-CR-W2`. Cost: in the first two, one person's judgement removes a warning; who and why is kept |
| **DL12** Where lists are kept | One new table, `statement_transcriptions`, one row per version sent. Accepted lines are also saved as ordinary statement lines. ⛔ A line in an event or an audit line | The log is permanent. Cost: a migration |

DL4, DL8, DL10 and DL11 of v1.5 are gone: `-690` answers them, or 7.19 built them.

**Gate (template section 0): the author's.** Any other new sentence for a family is the Panel's: stop.

## Policy meaning (AI-10-1)

DL7 adds a condition to "a statement from after the close has been read". It is a test the drive must pass, not a member. In the member's words: *"If the family's bank statement could not be read by the system, a list made from it is checked against the
bank's own file before it is used, and nobody marks my payment as missing because of a statement that stopped before the last day to pay."*
It does not promise that the statement reaches back to the first day: that is shown to the trustee and tested by nothing until row `7-18`. **Not checked against the Niyamavali** (Task 0.5).

## Acceptance Criteria

**AC1 - The waiting files.** On `GET .../admin/reconciliation/drives` each `needs_transcription` statement gains `hand_reading`:
- `state`: `to_add`, `to_check` or `sent_back`; `due_at` (the upload time plus the request's `slaHours`); once sent: when, by whom (display name), how many lines, and why it waits (`numbers`, `not_proved`, `days`, `always`); when sent back: the reason.
  `answered`: true when a later statement has answered the request (AC10's function); no due date is shown then. ⛔ A line, a payment number, an actor id.
- A file finished with a list shows its number of deposits, not 0 (F8), that it was read from a list, and the days it covers.
- `missing_statement` gains `by_hand` (closed, no late statement read, none waiting for the matcher, one from after the close waiting for staff) and `stops_early` (one from after the close was read from a list and none reaches the last day).
  Order: `failed`, `unread`, `by_hand`, `stops_early`, `after_close`. (Code review, `2026-12-28-694`: `wrong_days` between the last two, for a late list holding none of the drive's days.) Both words on both pages. ⚠ The review page's map is a `Record<string, string>`: a missing word compiles and shows nothing. Type it by `MissingStatement`.
- `can_add_list` and `can_check` come from the server.
- **The page suggests the easier way first:** "If the family can get an Excel or CSV file from the bank, add that instead. It usually needs no list." A later file of the same bank that is read answers the request by itself, as today.

**AC2 - Opening the file.** `POST .../admin/reconciliation/statements/:statementEventId/open`: admin session, scope, the adding OR the checking key at the Pariwar, step-up `statement_file_open`. A POST, so that no error, focus or return to the page opens it again by itself: one audit line per opening.
- Only while the statement is `needs_transcription` and the drive is `live` or `closed`; otherwise 409. Unknown, another Pariwar's, or not an upload: one uniform 404.
- **⛔ The scope transaction is ended before the file is fetched (F16)**, as the staff upload does. The bytes come through this route's **own** `ResilientCall` (⛔ the upload's: a few missing files would stop families' uploads).
- **The answer:** `url`, `file_name`, `expires_at` (5 minutes), `days` (the drive's first and last day), `locked`, `password`. `Cache-Control: no-store`.
- **Locked:** the server tries the drive's kept passwords, newest first, in 7.19's limited thread, and returns only the ONE that opens this file. None opens it, or the key service is down: `locked: true`, `password: null`, and the page says "This file is locked and we have no password that opens it. Never ask the family for it.
  Ask for a file without a password, or for Excel or CSV." A PDF with only an owner's lock is not locked. A password that opened it is marked used, as the matcher does.
- **(Code review, `2026-12-28-695`)** When the key service does not give a password that may be the file's, the answer also says `password_unavailable` and the page says *"We could not get the password just now. Try again in a minute."*; the audit line's code is `password_unavailable`.
- **Audit first:** one line, written and WAITED for before the link is made or the password returned, with `password_shown: true | false` (⛔ the password). No line, no answer (503). Copy `auditDisclosure` in `identity-checks/handlers.ts`.
- **Always a download.** `BankStatementStorage.signedReadUrl` gains an optional third argument `{ responseType, attachmentName }`; the GCS adapter passes them as `responseType` (`application/octet-stream`) and `responseDisposition` (attachment). The name is ours, never the uploader's: `statement-{drive code}` plus
  `.pdf`, `.txt`, `.xlsx` or `.xls`, from the bytes. ⚠ A locked `.xlsx` is an OLE file with an `EncryptedPackage`: its ending is `.xlsx`. One pure function beside `statementFileKind`.
- No free thread: 503 with its own words ("The system is busy. Try again in a minute."). A file that cannot be fetched: 503 ("could not be opened just now, or is no longer stored"). ⛔ Never "missing": the system cannot tell.
- **On the page:** the password is shown on request, with a copy button, is never kept beyond the page, and goes from memory when it is left (`gcTime: 0`, nothing persisted). Fixed words: "Work on this file only on this office computer. Do not send it, or upload it to any website or online AI. Delete the file and
  your list when this statement is done."

**AC3 - Adding the list.** `POST .../statements/:statementEventId/transcriptions`: the adding key, step-up `statement_hand_reading`.
- ⚠ **Changed 2026-12-28 (`-700`):** the next bullet's heading words and *"Every other column is dropped here"* are superseded. A list is exactly `date`, `amount`, `payment_number`, with no heading row or that one; anything else is refused and nothing is sent.
- **In the browser:** paste, or choose a CSV or text file. Comma, tab and semicolon; a heading row is found by its words (date; amount or deposit; payment number, UTR or reference), else the order is date, amount, number. Dates: `DD/MM/YYYY`, `DD-MM-YYYY`, `YYYY-MM-DD`, day first. ⛔ An Excel file: save it as CSV.
  Every other column is dropped here and never sent. Lines dated outside the drive's days are left out and counted ("12 lines outside 1 to 15 December were left out"). Bad lines are named by their row, and nothing is sent. A number shown as `4.12E+11` or with fewer than 12 digits: "Excel has changed this number. Format the column as text."
  Then a preview: how many deposits, their total, the first and last date.
- **Body, strict:** `transcription_id` (made by the client), `lines` (0 to 5,000 of `{ date, amount_paise, payment_number | null }`), `covers` (`{ from, to }` or `null`), `no_deposits`, `second_person` (true: send it on in spite of doubts). About 450 KB at 5,000 lines; the server's limit is 1 MiB.
- **Refused before the file is asked:** a date outside the drive's days (`resolveAlertLiveWindow` **with `windowDays: CYCLE_WINDOW_DAYS`**; Indian dates) or after the day the file was added; an amount that is not a positive whole number of paise, or above 2,147,483,647 (F15); zero lines without `no_deposits: true`, or lines with it;
  `covers.from` after `covers.to`, `covers.to` before the last line, `covers.from` after the first.
- **The number (F13), one exported function of `payment-number.ts`, for the list and for the file alike:** 12 digits; 22 letters and digits; 16 that fit `NEFT_NUMBER`; `0000` and 12 digits, saved as the last 12. All zeros, or any other 16 digits: refused. No change of case. ⛔ `CONTRIBUTION_UTR_REGEX`.
- Amounts become paise with `parseInrToPaise` or its exact mirror. Never `* 100` on a float.
- One version at a time waits for a second person; another is 409. After "sent back" anyone with the adding key may send a new one. The same `transcription_id` from the same person with the same content answers as the first did; with other content 409.
- **(Code review, `2026-12-28-694`)** A file added after the close whose last line is before the last day to pay is first answered `stops_early` (nothing saved); sent again with `confirmed_stops_early`, it goes on.
- **The answer is a 200 with an `outcome`**, like the upload's: `accepted`; `waiting` (saved, a second person must accept, with why); `disagrees` and `doubts` (AC4: the lines by row number and code; nothing saved).

**AC4 - The system's check, against the bank's own file.** `checkListAgainstFile({ bytes, context, passwords, lines, entered })` in `packages/bank-parsers`: pure but for the thread, and it uses 7.19's reader. `context` is the matcher's (bank name, day added, window). `entered`: the numbers that members of this drive's cycle entered.
- **What the file proves.** Every rule of 7.19's proof except the one about payment numbers (AC5 rule 5 there): one heading row, one direction, every balance, the printed balances, no line skipped, the dates. For a PDF, text off a payment's line no longer refuses the file; it is kept as text NEXT TO that payment: every line without a date and without money
  between the payment before and the payment after, across a page break too, page heads and footers left out. ⛔ `readStatementFile` gives the same answer as today for every file: its tests stay as they are, and `READER_VERSION` does not change.
- **Not provable** (balance, headings, dates, limits, a second table; or none of the kept passwords opens it): the list is saved and waits for a second person (`not_proved`). `covers: null` is then refused: staff enter the days.
- **`disagrees`** (the file proves it, so there is no way round it; correct the list): `deposit_missing`, `deposit_added`. Compared as date and amount, each as often as it stands there: the file's money in, inside the drive's days, not reversed. A wrong date or amount shows as one missing and one added; the page puts them side by side.
- **`doubts`** (correct the list, or send it to a second person):
  - `number_not_beside`: a line's number is not printed on or next to a deposit with that date and amount. Several deposits may share both, so ask whether the lines and the deposits can be paired off, never "the first one that fits";
  - `number_differs` (added by the code review, `2026-12-28-693`): the number is printed at a deposit with that date and amount, but that deposit's own line prints another. A deposit takes the number right after `UPI`, `IMPS`, `NEFT` or `RTGS` on its line; else one on its own line; only a deposit that prints none takes one next to it;
  - `number_missing`: a line has no number, and one is printed on its payment's own line;
  - `number_left_out`: a number in `entered` is printed in the file, on or next to a deposit in the drive's days, and no line has it. This is what catches a number taken from the neighbour (F20). ⛔ The person who added the list reads only "a payment number may be missing or on the wrong line near {date}": never that a member entered it, nor the number;
  - `number_twice`: one number on two lines.
- **`covers`:** `null` means the file's first and last line. Other days than those need a second person (`days`).
- Runs outside every transaction and lock, inside 7.19's limits (10 seconds, 256 MB, two at once; 2 seconds for our own work). No free thread or key service: 503, nothing saved. A fault of ours on the file: `not_proved`, logged by its class.

**AC5 - The second person.** `GET .../statements/:statementEventId/transcription`: the LATEST version with its lines, days, state and why it waits. Either key; audited, without a line. 404 when there is none; 409 once the file no longer waits.
- To someone who may check THIS version it also gives, per line, the doubts, `matches_a_member` and `amount_differs` (a member of this cycle entered that number; and the amount is not the drive's). ⛔ To anyone who sent any version of this file, whatever keys they hold: all of these are absent, not `false`.
- **Waiting for `numbers` or `days`:** the marked lines or the days stand first; the rest is folded away. **Waiting for `not_proved`:** the count box first ("deposits from {first day} to {last day}; not withdrawals"); the lines stay hidden while the count differs. **Waiting for `always`** (only with `ACCEPT_WITHOUT_SECOND_PERSON` off): "The system checked every line against the bank's file and found no problem."
- `POST .../transcriptions/:transcriptionId/accept`, step-up `statement_hand_check`, the checking key; `{ deposits_counted }` only for `not_proved` (`count_differs` does not say the right count). Refused: a person who sent any version for this file; not the version waiting; the file closed meanwhile; the drive settled.
- `POST .../transcriptions/:transcriptionId/send-back`: `line_missing`, `line_wrong`, `line_not_in_file`, `days_wrong`. No free text. Same key, same exclusion.
- **A lost answer:** the same act sent again by the same person answers 409 with its own code (`already_accepted`, `already_sent_back`), shown as done, as `isAlreadySetAside` does.
- Each act: display name first (none: 409, nothing written), its own transaction, audit after the commit, refusals audited too. ⛔ A line or a number in an audit line.

**AC6 - What accepting does, in ONE transaction** (code review, `2026-12-28-694`: the event also carries `coversDrive`), whether the system or a person accepts. `lockPaymentDecisions` first, then the version's row `FOR UPDATE` when there is one, then **everything about the drive and the file is asked again** (the file still waits, no other version waits, the drive is `live` or `closed`), then:
1. the lines are saved in `bank_statement_entries` under the ORIGINAL upload's event id: `entry_type: 'credit'`, `parser_version: 'list@1'`, the upload's bank, an id derived from the drive, the statement and the line's place (UUIDv5, a new pinned namespace);
2. `reconciliation.statement-transcribed` on the pool stream: `{ poolId, statementEventId, transcriptionId, lineCount, coversFrom, coversTo, coversClose, sentByActorId, checkedBy: 'system' | 'person', transcribedAt }`, strict; `actor_id` is whoever accepted, or the sender when the system did. `coversClose`: `coversTo` is on or after the drive's last day
   (`endInclusive`, with `windowDays`; unknown: `false`). `coversFrom` decides nothing here;
3. the version is `accepted`.
After the commit the matcher is told (the route's `onResponse` seam, as the upload does). ⛔ `accepted` by the system only when `ACCEPT_WITHOUT_SECOND_PERSON` is on, the file was proved, there is no doubt, and `covers` is `null`.
A version that waits is written under the same lock, after the same questions: the unique index alone does not see a file closed, or a drive settled, meanwhile.

**AC7 - The matcher finishes the file (F1, F4).**
- A `parsed: false` upload with a transcribed event is treated as "rows saved": never fetched, matched, and marked read by Phase 5 once every verdict is written. **Zero lines too:** a checked statement with no deposits is READ, not `empty`.
- `foldStatementFacts`: a transcribed upload is `readable`, whatever the order of the events. It holds the drive until it is marked read.
- No push, no new verdict kind, no change to `matchPool`.

**AC8 - The days covered (F7, DL7).** (Code review, `2026-12-28-694`: a list whose days hold none of the drive's never counts, whichever day it reaches; the event carries `coversDrive`, so `coversFrom` now decides that one thing.) `ReadStatements` gains a **required** `stopsBeforeClose` set, filled from `coversClose: false`. `poolsWithLateStatementRead` leaves those out; nothing else does. The file's lines still match, it still answers its own request, and it still holds the drive until read. `banks_read_since_close` leaves it out too.
- **The first day (A1):** `STATEMENT_EVENT_COLUMNS` carries `coversFrom` and `coversTo`. On an open member case of a closed drive the trustee reads, for each such statement from after the close: *"A statement from {bank} was read from a list that staff added. It covers {first day} to {last day}."* If it starts after the drive's first day, also:
  *"It does not show payments made before {first day}."* It blocks nothing. New additive-optional field of the case: `hand_read_statements`, `[{ bank_code, covers_from, covers_to, starts_late }]`. With no bank on the claim: "A statement was read from a list ...".

**AC9 - Closing a request (DL9).** `POST .../statements/:statementEventId/close-request`: `reconciliation.review`, step-up `statement_request_close`. It appends `reconciliation.transcription-closed` (`{ poolId, statementEventId, reasonCode, readStatementEventId | null, closedAt }`, strict).
- `read_in_another_statement` needs `readStatementEventId`: another statement of the SAME drive, read with rows, not set aside. Refused otherwise. The other three (`not_a_statement`, `cannot_be_read`, `stored_file_missing`) refuse the field.
- Refused while a version waits, and when the file is already transcribed, closed, or its drive settled. Lock and re-ask as AC6. Sent again after a lost answer: `already_closed`, shown as done.
- New status `closed_by_staff`, after `empty` and before `needs_transcription`; the page shows the reason, when and who. It holds nothing and never counts as the late statement.

**AC10 - Requests are answered one by one (F2, F3, F5, F6).** (Code review: a later list with NO deposits answers no other file's request, though it is `read`.) One shared function answers "is this request still open?" for the list and the case.
- It finds the request's own upload by `objectKey` (both events carry it; each upload mints its own). Answered when that upload is transcribed or closed.
- **Otherwise today's rules stand, all of them:** the review list takes a later read statement of any bank; the trustee's warning only one of the same bank (`isSameBankOnEvents`), or any when the request names no bank, or when its bank is no longer on a claim with one bank (`isGone`). A request with no `objectKey` keeps today's rule.
- The review list's "Statement transcription" row is there while ANY request of the drive is open, dated by the oldest open one, and links to the Bank statements page.
- The trustee's warnings: `read_in_another_statement` and `not_a_statement` count nowhere; the other two reasons count under `set_aside`.
- **A transcribed file counts nowhere, from acceptance on**, finished by the matcher or not: its lines are saved, so they are in front of the trustee (`-667` item 1). `notYetRead` must leave it out by name: today's filter would count one with no lines. Until then its request warns. Test each hand-over.

**AC11 - The table.** `statement_transcriptions`, migration hand-written in the usual order. Tenant-isolated, RLS on and FORCED.
- CHECKs: the state's shape (`submitted` / `accepted` / `sent_back` with who, name, when, reason); why it waits; a person who accepts differs from the sender; accepted by the system only with nothing to wait for; `line_count` equals `jsonb_array_length(lines)` and is at most 5,000; `covers_from` not after `covers_to`; names not blank.
- One `submitted` and one `accepted` per statement (partial unique indexes). `twt_app` may update only the check columns; a trigger refuses any change to the sent part, any change once decided, and any delete.
- A policy-regression spec asserts each of these directly, by constraint name, and the four RLS cases.

**AC12 - End to end, on a live database, through the real routes, the real reader and the real matcher.** Extend `pool-lifecycle-live.test.ts` / `statement-drives.spec.ts`. All files are made up, in the real shapes of 7.19's fixtures.
1. Spawn, open, two members enter numbers, close. A **PDF with its numbers above and below their lines** is uploaded after the close: `parsed: false`.
2. The sweep waits (`no_statement`); the drive says `by_hand`.
3. One person opens it: the link downloads, one audit line. They add the right list: `accepted`, `checkedBy: 'system'`. Before the matcher runs the sweep still says `no_statement`.
4. The matcher runs and never asks storage for that file; the first member is confirmed; the second becomes `no_statement_entry`; a reviewer rejects them; the sweep settles.
- **The same file, locked,** sent by the family with its password: with two kept passwords, only the one that opens this file is returned, and the audit line says it was shown; the list is checked, because the server opens the file with it too.
- **With `ACCEPT_WITHOUT_SECOND_PERSON` off** the same list waits (`always`); the sender's own acceptance is 409, though they hold both keys; a second person's goes through.
- **A CSV with one damaged balance:** `not_proved`; the count; a second person; Verified.
- **The check, one list each, and nothing saved:** one deposit left out; one added; an amount wrong by one paisa; two deposits of the same day and amount with their numbers swapped (passes: both members are confirmed either way); a number with one digit changed (`number_not_beside`); a number taken from the withdrawal next to the deposit while a member entered the right one
  (`number_left_out`, and the sender's answer does not contain the number); HDFC's padded number (passes, saved as 12 digits).
- `covers.to` one day short: the member is confirmed, and the drive still waits as `no_statement`. A file covering only the drive's last days: it counts, and the trustee's case says from which day.
- F4 on its own drive: a CSV from after the close is already read and every payment resolved; a second file's list is then accepted. Past the checking period the sweep waits with **`unread_statement`** until the matcher has finished that file, then settles.
- `7.14-CR-W2` replayed, on a claim with accounts at **two** banks: a file of the second bank added as the first, then again under the right one and read: the warning stands. Closing the first does clear it. The control: a later statement of the first bank that is read DOES clear it.
- **No connection held:** with the pool at its smallest, a slow file being opened does not stop another request (7.19 has the pattern).
- Two real connections: two people sending at once; two accepting at once; accept against settle; accept against close; send against close. One winner each time. A list still waiting holds nothing: the drive may settle, and its acceptance is then refused.
- A search of every log line, audit row and event of the run for the password, and for each payment number of the list, finds nothing.
- Mutations, each must go **red**: the matcher's transcribed branch removed; `readable` not widened; `stopsBeforeClose` ignored; the own-file answer removed (F2); latest-request-only restored (F3); the checker-is-sender test removed; the audit line written after the link; the link made without the attachment; the lock removed from sending; `isGone` dropped;
  the pairing replaced by "the first that fits"; `number_left_out` removed; the padded number kept at 16; the whole proof skipped for a proved file; the scope transaction left open while the file is read.

**AC13 - Records.** Row 81 (f) gets its MET line **at landing**, not before. ADR-0034: a dated addendum (the read link has a caller, what is audited, and the one exception to "never sent anywhere"), and the header rule in `statement-passwords.ts` with it. ADR-0035: a dated addendum (lists, the system's check, the two events, the days covered).
**A runbook for staff, `docs/runbooks/staff-bank-statement-list.md`:** the list's format; only on an office computer; no website and no online AI; the password only for opening this file, never written down; delete both files afterwards. `helpline-bank-statement-files.md` step 6 points to it. `7.14-CR-W2` closed by a dated line. Every item under Stops has an owner.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; diff `1637c7a11..origin/main` over "Files to change"; re-read what moved.
  - [x] 0.2 The build decisions are agreed, all as proposed (`2026-12-27-691`, committed alone). It names `-652` DL4 (c) and `-667` item 2 as changed; `-667` item 1 stands.
  - [x] 0.3 The note is sent and ruled: PQ1 A, PQ2 A (`2026-12-28-692`).
  - [x] 0.4 Baseline: run the specs under "Tests that will feel this" and record the result, **before** the first change.
  - [x] 0.5 Check the Policy meaning sentence against the Niyamavali; record the result either way.
- [x] **Task 1 - The reader** (AC3's number, AC4, AC2's file ending): first the test that `readStatementFile` is unchanged on every fixture; then the text next to a payment, `checkListAgainstFile`, the pairing, the shared number function, the function that says which password opens a file. Then re-run it on BigDev's samples, counts only, HDFC's locked PDF with BigDev's password if they are there to type it.
- [x] **Task 2 - Table, events and domain** (AC1, AC5, AC6, AC8 to AC11)
  - [x] 2.1 Migration, schema, policy, the regression spec; two event schemas, the type list and map, `packages/events/src/registry.ts`.
  - [x] 2.2 `settlement-read.ts`: transcribed and closed facts, `stopsBeforeClose`, the days covered, `closed_by_staff`, `by_hand`, `stops_early`, the shared "is this request open?". Then all four readers: `readPoolSettlement`, `listOpenReconciliationCases`, `getReconciliationCaseDetail`, `listStatementDrives`.
  - [x] 2.3 New `reconciliation/statement-transcription-write.ts`: send, accept, send back, close. Not in `matcher-write.ts`: a test pins its two exports.
  - [x] 2.4 New `reconciliation/statement-transcription-read.ts`: the latest version, its lines, the numbers entered, `matches_a_member`, `amount_differs`.
- [x] **Task 3 - The matcher** (AC7): `listTranscribedStatementEventIds`, the Phase 2 branch, its header.
- [x] **Task 4 - The API** (AC1 to AC6, AC8, AC9): the storage port's new argument and its three adapters, contracts with lockstep tests, routes, handlers, audit types.
- [x] **Task 5 - The admin pages** (AC1 to AC5, AC8 to AC10): the file page with opening, paste or import, the answer by line, the second person's view; the list's new states; closing a request; the trustee's sentence; the review page's link. Copy in `bank-statements/i18n-en.ts`; BigDev approves the staff wording.
- [x] **Task 6 - End to end** (AC12), with every mutation run and recorded.
- [x] **Task 7 - Browser pass** on the real API: open a locked PDF, paste a list with a mistake, correct it, accept; once with a second person; keyboard only once; 375 px wide; 5,000 lines pasted.
- [x] **Task 8 - Records** (AC13), then **full checks**: `pnpm turbo run lint test typecheck`, the root gates, `ci:local` on :5433, before a PR.

### Review Findings

Code review, chunk 1 of 4 (`packages/bank-parsers`), 2026-12-28, diff `1637c7a11..3310afce2`. Blind Hunter, Edge Case Hunter and Acceptance Auditor all reported. The false passes below marked "reproduced" were run again on made-up files by the reviewing session.

- [x] [Review][Patch] (medium) A list's number that differs from the one right after UPI, IMPS or NEFT on the deposit's line goes to a second person [packages/bank-parsers/src/check-list.ts:95] — DECIDED by BigDev, 2026-12-28, in this review: *"require a second person when the number after UPI/IMPS/NEFT differs"*. Today a list that takes the bank's own Ref column (or an account number) for every deposit gives `agrees`, no doubts (reproduced), while `readStatementFile` refuses the same line (`-686`). Not decided, and left as it is: a line with two numbers where neither stands right after a channel word. Measure the new doubts on BigDev's samples (counts only).
- [x] [Review][Patch] (medium) A neighbour's number stands in for the deposit's own, with no doubt, against the function's comment [packages/bank-parsers/src/check-list.ts:223] — the second pass pairs deposits that have an own number with nearby text, and its augmenting search can move a deposit off its own number. Reproduced. After the fix, re-run BigDev's samples (counts only) for new doubts.
- [x] [Review][Patch] (medium) A number broken over two lines is glued to the neighbouring lines' fragments and lost from the "next to" text [packages/bank-parsers/src/pdf-rows.ts:276] — a right list gets `number_not_beside` on 3 to 4 lines of 5, and a broken number that a member entered is missed by `number_left_out`. Reproduced.
- [x] [Review][Patch] (medium) CSV, text and Excel files get no "next to" text, so a number on an undated row under its payment is invisible [packages/bank-parsers/src/read-file.ts:97] — a list that leaves those numbers blank passes with no doubts although both members entered theirs; the right list gets `number_not_beside` on every line. Reproduced on a made-up file; none of BigDev's samples is known to have this shape.
- [x] [Review][Patch] (low) Page heads and footers stay in the "next to" text, against AC4 [packages/bank-parsers/src/pdf-rows.ts:335] — a repeated footer that holds a number is kept, and the path without headings removes none; the footer's number is accepted for the last payment.
- [x] [Review][Patch] (low) Two numbers left out at one deposit give two identical doubts [packages/bank-parsers/src/check-list.ts:163]
- [x] [Review][Patch] (low) AC12's HDFC padded-number test cannot fail: no list line holds a `0000` number, and the assertions hold with all 16 digits kept [packages/bank-parsers/tests/check-list.test.ts:178]
- [x] [Review][Defer] (low) A deposit above 2,147,483,647 paise inside the drive's days means no list can ever pass [packages/bank-parsers/src/check-list.ts:132] — deferred, pre-existing (F15: the review list reads amounts as 4-byte integers). The request can be closed "It cannot be read", which keeps the warning.

**Patched 2026-12-28** (the 7 above). Each new test was run with its fix undone and failed. On BigDev's Axis, Canara and ICICI samples (counts only) the right lists raise the same doubts as before (0, 0, 9) and every changed or borrowed number that was tried is seen; those lists are made with the reader's own rules, so a program that picks numbers another way was not tried. HDFC's PDF is locked and was not tried. The reading of the fix diff found one fault in the page-foot fix (short tails of wrapped numbers were dropped on a two-page file); fixed, with a test that failed first. What is left: a page foot that does not repeat (a one-page file) is still read as next to the last payment.

Dismissed (8): "a number printed on a withdrawal's or an out-of-drive payment's OWN line can raise `number_left_out`", first filed here as a patch and wrong: the text next to a deposit never holds another payment's own line (now pinned by a test); the Blind Hunter's case was a number printed OFF its line, which nobody can give to one payment (AC4); a member's number moved to another amount (the matcher raises `amount_mismatch` for a reviewer); `number_left_out` with no line when no line stands for the deposit; the extra rows `keepNear` gives the proof (they can only refuse a file, never pass one); the doubt code showing that a member entered a number (AC4's design); the `no_text` cast; the 5,000-deposit test against the time limit (0.5 to 0.7 s of 2 s); `number_missing` and a 22-character number that is not RTGS-shaped (deliberate, commented).

**Chunk 2 of 4 (the data layer), 2026-12-28, diff `1637c7a11..7ec6372e3` of `packages/domain`, `contracts`, `events`, `logger`.** All three reviewers reported. No finding against the locking or the asking-again under it.

- [x] [Review][Patch] (high) A statement read from a list that holds none of the drive's days must not count as the one from after the close, and gets its own sentence [packages/domain/src/reconciliation/statement-transcription-write.ts:278] — DECIDED by BigDev (`2026-12-28-694` item 1). Today a wrong-period file, "no deposit in these days" ticked, is accepted and the drive is Verified (reproduced by the Edge Case Hunter).
- [x] [Review][Patch] (medium) Ask before accepting a list from a file added after the close whose last line is before the last day to pay [packages/domain/src/reconciliation/statement-transcription-write.ts:278, apps/api/src/modules/reconciliation/statement-lists.handlers.ts] — DECIDED by BigDev (`2026-12-28-694` item 2). Today it is accepted at once on the file's own days and cannot be replaced.
- [x] [Review][Patch] (medium) A later list with NO deposits answers an older file's request and clears the warning, though nobody read that file [packages/domain/src/reconciliation/settlement-read.ts:420] — reproduced. A read file with no deposits never answered a request before (7.14 `empty`), and AC9's "read in another statement" already refuses it.
- [x] [Review][Patch] (low) A second reviewer's close, with another reason, is shown to them as their own success [packages/domain/src/reconciliation/statement-transcription-write.ts:421] — `already_closed` compares neither person nor reason; accept and send-back compare the person.
- [x] [Review][Patch] (low) Two legs of `statement_transcriptions_waits_with_cause` have no test that could fail (`days` with days not entered; `always` with days entered) [packages/domain/tests/integration/reconciliation/statement-transcriptions-policy-regression.spec.ts:116]
- [x] [Review][Patch] (low) The list-line UUIDv5 namespace is pinned by no test [packages/domain/src/reconciliation/entries.ts:54]
- [x] [Review][Patch] (low) A warnings test builds a close event the real schema rejects (no `readStatementEventId`) [packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts]
- [x] [Review][Patch] (low) The contract says the link downloads "once"; it works for five minutes [packages/contracts/src/reconciliation/statement-transcription.ts:57]
- [x] [Review][Defer] (low) A later read statement answers an older file's request whatever days it covers [packages/domain/src/reconciliation/settlement-read.ts] — deferred, pre-existing (`-667` item 2, Story 7.14)

Dismissed (11): a sent-back list accepted on a re-send (AC3 allows a new version; the same lines draw the same doubts); the CHECK refusing an unproved list with doubts (the route sends none for one); no checker or no withdraw (DL2's stated cost); the blind count can be guessed, and a sent-back list can be read first (the count is a diligence check, and every reading is recorded); an empty `deposits_counted` read as 0 (accepting takes its own number); "read in another statement" comparing no bank or days (AC9, a reviewer's judgement); no warning for an accepted list not yet matched (AC10, `-667` item 1); the request schema letting contradictions through (the route refuses them); the lists never erased (ADR-0034 addendum, financial records); closing an answered file bringing a warning back (AC10 as written); `by_hand` ahead of an older unread file (as `after_close` already did).

**Patched 2026-12-28** (the 8 above). Each new test was run with its fix undone and failed; the two database-rule legs were proved by weakening the rule on a throwaway database. The domain test of the writers had a drive whose first day was after its last (the fixture's freeze is in July, its go-live was today's clock): it now goes live inside its own window.

**Chunk 3 of 4 (the server), 2026-12-28, diff `1637c7a11..7aad9300d` of `apps/api`, `apps/jobs`, `packages/platform-adapters`.** All three reviewers reported. No finding against who can reach another Pariwar's statement, the second-person exclusion, the audit line before the link, or a connection held while a file is fetched or read.

- [x] [Review][Patch] (low) On opening a locked file, a key service that does not answer was shown as "we have no password that opens it" — DECIDED by BigDev (`2026-12-28-695`): the page says it is temporary.
- [x] [Review][Patch] (medium) A locked file that could not be opened in time is treated as proving nothing: the list is saved unchecked, and opening it says we have no password [packages/bank-parsers/src/check-list.ts:81, packages/bank-parsers/src/opening-password.ts:11] — reproduced: a wrong amount and a made-up number were saved and accepted with a deposit count. The upload (503) and the matcher (tries again) treat this as "nothing is known".
- [x] [Review][Patch] (medium) Days typed that equal the file's own skip the question about a file that stops before the last day, and the list is accepted [apps/api/src/modules/reconciliation/statement-lists.handlers.ts:297] — a fault in this review's own chunk 2 patch (`-694` item 2).
- [x] [Review][Patch] (medium) No test fails if any of the five new routes stops asking for step-up, though a test title says "without a fresh code" [apps/api/tests/integration/reconciliation/statement-lists.spec.ts:212] — nor for a nameless accept, send-back or close.
- [x] [Review][Patch] (low) The audit line of an opening says `passwords_failed: false` when the key service did not answer for one of several passwords [apps/api/src/modules/reconciliation/statement-lists.handlers.ts:176]
- [x] [Review][Patch] (low) A covered day in the year 0000 passes validation and answers 500 [packages/contracts/src/reconciliation/statement-transcription.ts:26] — reproduced.
- [x] [Review][Patch] (low) One process-wide breaker: one Pariwar's missing file makes every Pariwar's opens and sends answer "or is no longer stored" for 30 s [apps/api/src/modules/reconciliation/statement-lists.handlers.ts:86]
- [x] [Review][Patch] (low) A failed "password last used" write throws away a finished check [apps/api/src/modules/reconciliation/statement-lists.handlers.ts:272]
- [x] [Review][Patch] (low) Assertions absent: a password marked used by open or send; a partial key-service failure on send; the matcher told after a person accepts; the read and send-back audit lines; swapped numbers both confirmed; "starts late" on the case at route level [apps/api/tests/integration/reconciliation]
- [x] [Review][Patch] (low) The audit type's comment omits the `stops_early` outcome [apps/api/src/audit/audit-sink.ts]
- [x] [Review][Defer] (low) The key service is asked while a database connection is open (Dev Notes trap 3) [apps/api/src/modules/reconciliation/statement-lists.handlers.ts:152] — deferred, pre-existing pattern of Story 7.19's upload.

Dismissed (11): "opened" recorded though signing then failed (AC2 orders the line first); a number entered while the check runs (the story's listed stop); the list readable without step-up (AC5); refusals on reading a list not audited; `read_statement_event_id` case (the writer lower-cases it); the test sweep's filter; the stored key inside a signed link; the blind count and the sent-back lines (chunk 2); `number_left_out` found out by repeated sends (AC4's design); a passing time limit on an unlocked file (AC4: limits are "not provable"); AC4 and AC6 wording days differently.

**Patched 2026-12-28** (the 10 above). Each new test was run with its fix undone and failed; the step-up test was run against each of the five routes without its check. A side effect: a locked file that can never be opened within the limits now answers "busy" at opening and at sending, where it could be downloaded before; without its password it was of no use, and the request can still be closed.

**Chunk 4 of 4 (the screens), 2026-12-28, diff `1637c7a11..d1bc94acd` of `apps/admin`.** All three reviewers reported. No path found where the password survives leaving the page, or where the same list is saved twice.

- [x] [Review][Patch] (high) A number heading the reader does not know (`payment_number`, `Transaction ID`, `UTR_No`, `UTRNumber`, `Number`) drops every payment number, with nothing said; the preview does not count numbers [apps/admin/src/modules/bank-statements/list-reader.ts:112] — reproduced. For a PDF with its numbers off their lines, and no member's number yet, the list is accepted with none and cannot be replaced. A list without headings that keeps the number in a fourth column does the same.
- [x] [Review][Patch] (high) A refusal or lost-answer message on "Add a list" vanishes with the form [apps/admin/src/modules/bank-statements/AddList.tsx:157] — the reload removes the part; the person never learns the list was not saved. Reproduced.
- [x] [Review][Patch] (medium) The reader takes in wrong data without a word: an unclosed quote swallows the lines after it; CR-only line endings keep the first line alone; an unquoted `1,500` in a comma file is sent as ₹1 [apps/admin/src/modules/bank-statements/list-reader.ts:85] — reproduced.
- [x] [Review][Patch] (medium) Withdrawals are sent as deposits: `500 Dr`, `₹-500`, `Rs. -500`, and a `DR` in a Dr/Cr column [apps/admin/src/modules/bank-statements/list-reader.ts:153] — reproduced.
- [x] [Review][Patch] (medium) An office PC clock five minutes fast makes every file "ended" at once, with an audit line each press; a slow one keeps the password on screen [apps/admin/src/modules/bank-statements/OpenFile.tsx:45] — reproduced.
- [x] [Review][Patch] (medium) A ticked "no deposit" box survives a new list, and a refused file choice leaves the old text ready to send [apps/admin/src/modules/bank-statements/AddList.tsx:133]
- [x] [Review][Patch] (medium) The second person is not told that a list says the file has no deposit [apps/admin/src/modules/bank-statements/CheckList.tsx:99]
- [x] [Review][Patch] (low) The wrong column is read as the amount (`Deposit Date`, `Balance after credit`, `Deposit Slip`), and `500,00` is read as ₹50,000 [apps/admin/src/modules/bank-statements/list-reader.ts:111]
- [x] [Review][Patch] (low) A failed count request removes the whole checking section, with no retry; a second wrong count announces nothing [apps/admin/src/modules/bank-statements/CheckList.tsx:127]
- [x] [Review][Patch] (low) Focus is lost on closing "Send it back"; a repeated prompt and an ended link are not announced [apps/admin/src/modules/bank-statements/CheckList.tsx:261]
- [x] [Review][Patch] (low) "1 deposits"; and a statement staff added says "The family was told that it would be read by" a date [apps/admin/src/modules/bank-statements/i18n-en.ts:131]
- [x] [Review][Patch] (low) Copy throws where the browser has no clipboard; two statements of one bank and the same days share a React key [apps/admin/src/modules/bank-statements/OpenFile.tsx:73]
- [x] [Review][Patch] (low) Tests: "gone with the page" cannot fail; "already accepted", "already closed", too many lines and a failed load are untested; the test pinned to the server's rules can pass from cache [apps/admin/tests, turbo.json]
- [x] [Review][Defer] (low) A statement beyond the drives list's cut-off is shown as "does not wait for staff any more" [apps/admin/src/routes/StatementFileRoute.tsx:21] — deferred: needs more drives than a pilot has.

Dismissed (5): the page reporting the opposite of what was decided (the server answers `already_…` only to the same act by the same person); a copied password staying in the clipboard (AC2 orders a copy button); the "left out" sentence with an unknown day (a live or closed drive always has a first day); "send to a second person" forgotten after the question (the question comes before the doubts); "read in another statement" offering earlier files (AC9 as written).

**Patched 2026-12-28** (the 13 above), with six new staff sentences approved by BigDev in the review. Each new test was run with its fix undone and failed. The cache inputs of `@twt/admin#test` now name the two server files its reader test loads. Walked in a real browser afterwards (below).

**After the four chunks, 2026-12-28.**
- **Full run** (`ci:local`, fresh PostgreSQL 16.16, at `76e7d934d`): 44 of 45 jobs passed; `test (unit)` failed. Its 5,000-deposit timing test had hit the 2 s limit: the chunk 1 fix for broken numbers had raised the check's own work from a median 110 ms to 149 ms. Fixed in `84ad484b4` (125 ms, against 125 ms for the code before the review in the same session).
- **Unit tests again:** at `--concurrency=4` they failed two more times under load from the run itself (parser time limits and speed checks; module-loading timeouts in api and jobs files this story does not touch; a mobile timing test once). At `--concurrency=2` all 39 tasks passed, 36 of them from turbo's cache. So: passed at two, failed at four, never one clean run.
- The API reconciliation tests (102) were run again after `84ad484b4`.
- **Browser pass** (headless Chromium, real API and admin dev server, seeded drives, a helpline worker and a finance officer): 31 of 31 checks, with axe on the list, the form and the checking view, one step by keyboard and one view at 375 px. It found one flaw no test had: "Compare every line with the bank's file" over a list with no line. Fixed, and walked again from a fresh seed (31 of 31). Not shown in the browser: the `wrong_days` sentence (it needs the matcher), a real Google bucket, a screen reader, another browser.
- **Samples:** a correction to what chunk 1 recorded. On ICICI, "every changed number is seen" could not fail, because its right list already raises 9 doubts. Counting only NEW doubts: Axis 22 of 22, Canara 15 of 15, ICICI 66 of 66.

**Review of the fixes, 2026-12-28, diff `3310afce2..6e2a7f8e7`** (BigDev asked whether the patches had been reviewed; they had been read back by the session only). All three reviewers reported. The Acceptance Auditor: of the 38 patched items, 33 done, 5 done in part, none missing.

- [x] [Review][Patch] (medium) A "Transaction ID" column is taken before "UTR" or "Reference No": wrong numbers go out, or a right list is refused. A fault of the chunk 4 fix [apps/admin/src/modules/bank-statements/list-reader.ts:136] — reproduced.
- [x] [Review][Patch] (medium) `Debit/Credit`, `D/C` and `Cr/Dr Indicator` columns are not recognised, so a `DR` row is sent as a deposit; with `Debit/Credit` it was refused before the fix [apps/admin/src/modules/bank-statements/list-reader.ts:138] — reproduced.
- [x] [Review][Patch] (medium) An unquoted `1,500` is still sent as ₹1 when a column follows the amount within the headings [apps/admin/src/modules/bank-statements/list-reader.ts:180] — reproduced.
- [x] [Review][Patch] (medium) After "your count differs", a count request that fails shows "differs" for the new number, which nobody checked. A fault of the chunk 4 fix [apps/admin/src/modules/bank-statements/CheckList.tsx:187] — reproduced.
- [x] [Review][Patch] (medium) The test "a nameless close is refused" cannot fail: a version is waiting, so it is 409 either way [apps/api/tests/integration/reconciliation/statement-lists.spec.ts:283]
- [x] [Review][Patch] (low) A stray quotation mark still drops lines when the date is not the first column; and a closed two-line note with a date on its second line refuses the whole list [apps/admin/src/modules/bank-statements/list-reader.ts:69]
- [x] [Review][Patch] (low) A deposit whose line shows only a mobile number can no longer take the number on the next row: a right list is doubted. A fault of the chunk 1 fix [packages/bank-parsers/src/check-list.ts:105] — reproduced.
- [x] [Review][Patch] (low) The checking view keeps the old list after "no longer waits"; "The sender says …" is shown to the sender too; its two prompts are not announced when repeated [apps/admin/src/modules/bank-statements/CheckList.tsx]
- [x] [Review][Patch] (low) Records and documents: ADR-0035's and ADR-0034's addenda and the runbook predate `-693` to `-695`; a stale comment (`statement-lists.handlers.ts:186`); AC6, AC10, "How the check works" and the File List; `-694`'s sentence not checked against the Niyamavali.

Dismissed (7): `500/-` refused (it was refused before the fix too); a locked file that never opens in time (the recorded side effect); a refused file choice clearing typed text (the fix's purpose); a fourth column in a list without headings refusing a cash row (nothing is sent, and a heading row is a way out); a short unproved file not asked when staff type the days (the second person checks the days); a CSV foot with no blank line before it read as next to the last payment (the same limit as a one-page PDF); the failed-mark test (seen to fail without the fix).

**Patched 2026-12-28** (the 9 above), with one new staff sentence approved by BigDev. Each code fix has a test that was run with the fix undone and failed; two of those tests first passed without their fix and were rewritten until they failed. On BigDev's samples the right lists raise the same doubts and every changed or borrowed number is seen.

**`-694`'s member sentence against the Niyamavali** (the draft rulebook): its only related text is the definition of a skip (Part 3: a cycle that closed with no live, unreversed confirmation), which `-694` does not change, and no clause says when a bank statement counts. No clause to amend.

**One reviewer on those 9 patches, 2026-12-28, diff `6e2a7f8e7..33a8b5377`.** Nothing found in the checking view or the mobile-number rule (by reading). In the list reader:

- [x] [Review][Patch] (medium) A "Tran Type" column hides the real "Dr/Cr" column, so a `DR` row is sent as a deposit; refused before this patch [apps/admin/src/modules/bank-statements/list-reader.ts:161]
- [x] [Review][Patch] (low) A "Ref No./Cheque No." column beats "Transaction ID" even when it holds cheque numbers or nothing [apps/admin/src/modules/bank-statements/list-reader.ts:160]
- [x] [Review][Patch] (low) A correct two-digit amount in quotation marks before a 2 to 3 digit value is refused as "split", with advice that cannot help [apps/admin/src/modules/bank-statements/list-reader.ts:182]
- [x] [Review][Patch] (low) `1,500/-`, `1,500 INR` or `1,500.00 Dr` unquoted, with a column after, is still sent as ₹1 [apps/admin/src/modules/bank-statements/list-reader.ts:182]
- [x] [Review][Patch] (low) A two-line note with a date and a comma on its second line refuses the list as an open quotation mark [apps/admin/src/modules/bank-statements/list-reader.ts:123]

**Settled by changing the format, not by patching (`2026-12-28-700`, BigDev).** After three rounds on the same reader, a list is now three values a line and no column is guessed. The first four items above cannot happen any more: there is no column to choose, and an unquoted thousands comma always leaves a value that is no payment number. The fifth: a value over two lines is refused, with words that are true ("a quotation mark is not closed on this line"). Six new rules, each undone and seen to fail a test. Admin reconciliation and statement tests pass.

**Rebased onto `origin/main` before the push, 2026-12-28** (main had moved by records only; the branch's code is unchanged). Two conflicts, both in the newest-first ledgers. The resolution lost one `---` between `-690` and `-701`; it was put back inside the commit that adds `-690`, and every decision entry, the branch's and main's, was then compared byte for byte.

Commit ids written above, before the rebase → after:

| Before | After |
|---|---|
| `9a238325c` | `f2ecbb862` |
| `5e75209df` | `6df684656` |
| `73562ab32` | `12cf28bd6` |
| `b78e2c9d5` | `c4fbf68ab` |
| `3310afce2` | `cc7916230` |
| `7ec6372e3` | `08aaba1ac` |
| `7aad9300d` | `f6b3c7316` |
| `d1bc94acd` | `72989ef6d` |
| `76e7d934d` | `f8f8aada6` |
| `84ad484b4` | `6b7f0fe26` |
| `6e2a7f8e7` | `9263223ca` |
| `33a8b5377` | `a84ba96bc` |

**Browser pass again, after the rebase** (same set-up, script brought up to the fixed format): 37 of 37. It adds the four new row sentences, a refused heading row with the button disabled, an amount with a comma in quotation marks, and that neither the sender nor a list with no line shows the second person's sentences.


## Dev Notes

### Traps

1. **The original upload's event id is the key to everything.** Lines, the transcribed event and the read event all carry it. ⛔ A second upload event for the list: its time would be the time of the list, and an old file would count as the late statement.
2. **"After the close" is judged by when the FILE arrived**, not when the list did.
3. **Lock order:** `lockPaymentDecisions`, then the row, then stream slots. Read after locking, on every attempt (`withStreamVersionRetry`; stream head first, as in `statement-read-write.ts`). ⛔ No file is fetched, opened or checked, and no key service asked, under a lock or with a connection open (F16).
4. **`STATEMENT_EVENT_TYPES` is scanned by every reader.** The new events must be in it, and `STATEMENT_EVENT_COLUMNS` must carry what the fold needs. Five places fold them: the settle read, the review list, the case, the drives list, and `readStatement` in `statement-read-write.ts`.
5. **`appendStatementRead` refuses a set-aside file.** A transcribed file cannot be set aside: it is never `failed`. Keep it so.
6. **7.19's reader took three reviews to stop moving numbers between payments.** ⛔ Do not reuse this story's "next to" text to let `readStatementFile` read more files: here a person's list says which number is whose, and the file only confirms it.
7. **The writers fence** (`back-prove-input-writers-fence.test.ts`) counts event insert sites: 27 today, 29 after. Re-pin on purpose; never supply `occurred_at`.
8. **`contracts` cannot import `domain`,** and the admin app cannot import `bank-parsers` (it needs Node): the browser's list reader is its own small module, and the server checks everything again. Every new enum is declared twice and pinned by a test.
9. **The password** is on the logger's censor list as `password`. ⛔ Never in a URL, a saved query, an error, a log or an audit line.
10. **`microcopy` scans admin code, comments and test ids:** "receipt", "report" and "invoice" fail.
11. **`human-actor` and `access-wrapper` gates** read the `preHandler` array from source: write each chain out.
12. **Lower-case the ids in the path** before comparing them with payload text (7.14's P9).
13. **Real Chrome drops focus** from a disabled button; jsdom does not. `7.14-W1` (the step-up panel) is still open.
14. **In a browser pass the local file link does not open** (F10): use a stand-in that serves the bytes.
15. **Real statements** are in the main checkout's git-ignored `statement/` folder. They hold personal details: never print, copy or commit them. Fixtures are made up.
16. **Node 22.22.2** (`.nvmrc`): the reader's thread needs 22.16 or later.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/bank-parsers/src/{pdf-rows,prove,read-file,payment-number,kind,index}.ts`, new `check-list.ts` | 7.19's reader | AC2 to AC4: a way to keep the text next to a payment instead of refusing; the check | Every answer of `readStatementFile`; `READER_VERSION`; the limits |
| `packages/domain/src/reconciliation/settlement-read.ts` | The one place that says what a statement's state is | AC7 to AC10 | DL4's order of reasons; parsed files behave exactly as now |
| `.../reconciliation-review-read.ts` | List and case | AC10 | Order, the one-in-five rule, case keys, `memberCaseExists`, `isGone` |
| `.../statement-drives-read.ts` | The page's list | AC1 | Set-based reads; nothing private returned |
| `.../{events,entries,matcher-reads,index}.ts`, `packages/events/src/registry.ts` | Eight `reconciliation.*` types | Two more; the list line's id; one read | Existing schemas, saved ids and namespaces |
| `.../statement-passwords.ts` | "A password leaves here only as the answer to open this locked file" | Its header rule: the one exception | Its three functions' scope |
| `.../statement-transcription-{write,read}.ts` | new | AC5, AC6, AC9 | - |
| `packages/domain/src/schema/statement_transcriptions.ts`, its policy, migration `0262` | new | AC11 | - |
| `apps/jobs/src/matcher/matcher-worker.ts` | Skips `parsed: false` | AC7 | Per-file isolation; no reversal event named here |
| `apps/api/src/modules/reconciliation/{routes,handlers}.ts` | Two upload routes, list, set-aside | AC2 to AC6, AC9; new handlers in their own file | The family's route and its answers |
| `packages/contracts/src/reconciliation/` | Upload, drives, review DTOs; the storage port (`statement-storage.ts`) | New DTOs; additive fields; the link's optional argument | `.strict()`; callers with two arguments |
| `packages/platform-adapters/src/bank-statement-storage/{gcs,local-fs,in-memory}.ts` | A link with the stored type | AC2: always a download, with our name | The other adapters' links |
| `apps/api/src/audit/audit-sink.ts` | A closed list of audit types | The new acts, refusals and openings | - |
| `packages/logger/src/censor-keys.ts` | `password`; no payment number | `paymentnumber`. ⛔ Never log a body or a line either way | Its two tests |
| `apps/admin/src/modules/bank-statements/`, `routes/`, `router.tsx`, `api/{client,hooks}.ts` | The list, two forms | AC1 to AC5, AC9 | One form at a time; the frozen list; focus rules |
| `apps/admin/src/routes/ReconciliationReviewRoute.tsx` | List and case | The link; the new words; the days covered (AC8) | The four actions |

Patterns to copy: `setStatementAside` and `postSetAside` (a locked act by a person, with refusals); the staff upload route (ending the scope transaction, then `scopeRunner`); `identity-checks/handlers.ts` `auditDisclosure`; `StepUpPanel`; migration `0246` (shape CHECKs, grants, triggers). No new library.

### Tests that will feel this

All of `packages/bank-parsers/tests`; `domain/tests/reconciliation/payment-resolution.test.ts` (calls every shared function); `domain/tests/integration/reconciliation/{statement-drives-read,review-queue-read,statement-set-aside,matcher}.spec.ts`; `domain/tests/integration/alert/settle-cycle.spec.ts`;
`jobs/tests/{reconciliation-match,pool-lifecycle-live,matcher-races-live,statement-wrong-drive-live}.test.ts`; `api/tests/integration/reconciliation/{upload-core,statement-drives,review-decision-guards}.spec.ts`; `api/tests/unit/back-prove-input-writers-fence.test.ts`;
`contracts/tests/{reconciliation,reconciliation-review}.test.ts`; `admin/tests/{bank-statements,reconciliation-statement-warnings,reconciliation-review}.test.tsx`.
Requests seeded in these specs may carry no `objectKey`: they must keep passing unchanged (AC10).

Live-database tests run on **:5433**; type `env -u DATABASE_URL` for unit runs. Check the machine's load first; one heavy run at a time. `vitest -t` is a regex: parentheses match nothing and look green. Say "proven red" only of a mutation you ran.

### Lessons carried from 7.12, 7.14 and 7.19

- A check made early must be asked **again under the lock**.
- A fix to one reader missed another that answers the same question. Hence one shared function and a required field.
- Tests claimed more than they proved. Make each new test fail once.
- "The nearest line" put one member's number on another's payment, three times. Try every rule about numbers on made-up files built to break it, and on the real samples, counts only.
- Review the fix diff as well as the first diff.

### What this story does not do

- It does not build or choose the program that makes the list: row `7-26`.
- No reading of a file the system can prove by itself, and no change to which files those are.
- No change to when a drive is Verified, except that such a file must reach the last day (DL7).
- No correction of accepted lines: a line that should not be there stays until row `7-16`. After a check that passed, a wrong date or amount is not possible; after a second person's, F14 applies, and a reviewer confirms that payment by hand on the good line.
- No rule on the first day covered (A1): row `7-18`. No message to the family when the reading is done.

### Stops found on the journey (for AI-11b-11's one list)

| Stop | Effect | Owner |
|---|---|---|
| The program that makes the list | Without it staff must make the list themselves, by hand | Row `7-26-a-program-that-lists-a-statements-payments`, Row 81 (l) (`2026-12-27-691`) |
| The Claim Terms must say that staff may open a locked file and see its password | The family should be told | Counsel's Claim Terms, before go-live (`2026-12-27-691`, dated line) |
| **A member who enters their number after the list was accepted** | If the list took a neighbour's number for that deposit, `number_left_out` could not see it: the member is listed as having no entry, and a trustee decides | The trustee's case, as for any unmatched payment. BigDev was told, 2026-12-27 |
| A drive with more than 5,000 deposits in a file the system cannot prove | Its list cannot be sent | Excel or CSV from the family; the limit is BigDev's (`-690`) |
| A file the SYSTEM reads can also stop before the last day (F7), or start after the first | Members outside those days can be offered for rejection | Row `7-18` (`2026-12-27-676`) |
| The safety scan passes every file (F12), and staff now download them | A harmful file reaches a staff computer | Row `7-23`, Row 81 (i) |
| A locked file that no kept password opens | It waits for a file without a password | The helpline runbook; row `7-25` for the family's own page |
| A wrong accepted line cannot be taken back | See "What this story does not do" | Row `7-16` |
| A member who paid by NEFT cannot enter their 16-character number | They cannot be matched | Row `7-24` (`2026-12-27-677`) |
| A family has only paper | The drive cannot be Verified until the bank gives a file | `2026-12-27-681` DL9: the helpline helps the family get it |

### References

- [Source: `.decision-log.md`, `2026-12-28-692`; `2026-12-27-691`; `-690`; `-688`; `-689`; `-686` item 2; `-683`; `-681`; `-678`; `-677`; `-676`; `2026-12-26-667`, `-666`, `-663`, `-660`; `-652`, second and third dated lines]
- [Source: `_bmad-output/planning-artifacts/epics.md`, Stories 7.17 and 9.3]
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (f)]
- [Source: `docs/adr/ADR-0033`; `ADR-0034`, the 7.19 addendum; `ADR-0035`, "Decision-support scope" and the 7.14 and 7.19 addenda]
- [Source: `_bmad-output/implementation-artifacts/7-19-read-a-statement-from-any-bank.md`; `7-14-staff-statement-upload-screen.md`; `deferred-work.md`, `7.14-CR-W2`]
- [Source: `_bmad/custom/load-bearing-invariant-checklist.md`, families 2, 3, 5, 8, 12, 13]
- [Source: PRD FR-29, FR-30, FR-50; section 2.6 (staff do statement intake); section 12, Phase 1 (the pilot's size)]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-28.

### Debug Log References

**Baseline (Task 0.4)**, before the first change, on a throwaway PostgreSQL 16.16 (`twt-717-pg`, :5433): bank-parsers 246, contracts 41, admin 59, jobs 81, api 77, domain 224 of 225. The one failure is older than this story and has nothing to do with it: `seedPool` makes a pool's
number from 3 hex digits of a random id, so two pools sometimes get the same one (`pools_pariwar_canonical_identifier_uq`). It passed on the run before. ⚠ This worktree's install was incomplete at first; `pnpm install --frozen-lockfile` mended it.

**Task 0.5, the Policy meaning sentence.** Read against the Niyamavali, which is a draft and not final (BigDev, again on 2026-12-28): Parts 3, 4, 6 and 10. Nothing in it says when a bank statement counts, or that a payment may be marked missing because of one. Part 3 counts a skip by *"no live, unreversed
confirmation"*, which this story does not change. No clause to amend.

**Real samples (Task 1), counts only.** Lists were made from the same accounts' CSV or Excel files. Axis: 42 deposits, 35 with a number: no doubt. Canara: 63, 34 with a number: no doubt. ICICI: 133, 122 with a number: 9 doubts, none a false alarm: 5 are NEFT numbers that the trial's list had left out, 1 is a line that prints two numbers, 3 are deposits that share one number.
Every number changed by a digit was seen (52 of 52); every number replaced by the next deposit's was seen (51 of 51; the 52nd line has no next one). ⚠ HDFC's locked PDF was not tried: its password is BigDev's to type. Indian Bank's fails the date rule, as F21 says.

**Mutations: each was run, and each went red.** The matcher's transcribed branch removed; `readable` not widened; `stopsBeforeClose` ignored; the own-file answer removed (F2); latest request only (F3); `isGone` dropped; `notYetRead` without the name; the checker-is-sender test removed; the lock removed from the writers;
not asked again under the lock; the link made before the audit line; no attachment; the scope transaction left open (opening, sending); the check skipped for a proved file; `number_left_out` removed; `number_left_out` naming its line; "the first that fits"; own numbers not first; the padded number kept at 16; a totals row taken as text; the lines sent before the count.
⚠ Three survived at first and each showed something: two were missing tests, and one was a weakness in my own pairing (a neighbour's number could quietly stand for a deposit whose own line prints another), which was changed.

**Browser pass (Task 7)**, headless Chromium on the real API and seeded drives, three signed-in people: 30 checks passed. One person (a locked PDF opened, its password shown and copied, a list with a mistake, corrected, accepted); two people on a damaged CSV, the second by keyboard only at 375 px; 5,000 lines pasted (read in 0.1 s, checked and saved in about 1.5 s); axe on three pages.
⭐ It found a defect that every test had missed: opening a file sent JSON without a body, which the server refuses, so **nobody could have opened a file**. Fixed, and what each call puts on the wire is pinned. Also fixed: the line table could not be reached by keyboard on a narrow screen. Not shown: a real Google bucket, a screen reader, another browser.

**Full checks.** `ci:local` on a fresh database at `b78e2c9d5`: 43 of 45 jobs passed. The two red ones, `test (unit)` and `integration-tests`, each had ONE failure in a file this story does not touch, and both passed when run again alone: a 5-second timeout in `platform-adapters/tests/identity-document-storage`, and port 4607 already in use in
`public/.../in-memoriam-render.spec.ts`. Turbo stops there and hides the packages behind them, so those were run in full by hand: unit, all 39 tasks green with `--continue`; live database, api (two shards), jobs, channels, validity-service and public all green; domain, events, queue and niyamavali-engine had passed in the run itself. ⚠ So no SINGLE run was green from end to end. After that run only
comments, documents and two new API tests changed (21 of 21 in their file).

### Completion Notes List

- 2026-12-28: **built** (all tasks). What it does: a file the system cannot prove is opened by staff, a list of its deposits is added and checked by the system against the bank's own file, a second person looks only when the system is not sure, and the drive goes on to Verified. Proved over HTTP with the real reader, the real matcher in its own process and the real sweeps.
- **How the check works** (`packages/bank-parsers/src/check-list.ts`): 7.19's proof without its rule about payment numbers gives the dates and amounts; the lines and the deposits of one day and amount are then paired off, each deposit taking only the number right after its channel word, else one on its own line, and only a deposit that prints none one next to it (as changed by the code review, `-693`). `readStatementFile` answers exactly as before on 19 shapes, pinned before the first change.
- **Differences from the text of the story, each on purpose:**
  1. AC1 says that the list shows how many lines a sent list has. For a file that proves nothing it shows none: the second person must count the deposits BEFORE seeing the list's number (DL6), and the page beside it would have told them. The API holds the lines back too, not only the page.
  2. An audit row keeps only a hash of its context, so "password shown: yes or no" and the statement's id stand in the row's `resource_locator`, where a person can read them.
  3. A text that stands ON the next payment's line is that payment's, not "next to" this one.
  4. A last day covered that is later than the day the file was added is refused, as a line with such a date is.
  5. The waiting file on the drives list also carries the drive's days: the page needs them to leave out lines from other days.
  6. `statement_transcriptions` has no separate check on `state`: the shape check already lists the three states, and the other could never fire.
  7. (code review, `2026-12-28-693`) A fifth doubt, `number_differs`, with one new sentence for staff: *"the bank's file prints a different payment number on this deposit's own line."* The text next to a payment is read in CSV and Excel files too.
  8. (code review, `2026-12-28-694`) The sixth missing-statement word `wrong_days`, the question `stops_early` before a short file's list is accepted, and a list with no deposits answers no other file's request. Three new sentences for staff, approved by BigDev in the review.
  9. (code review, `2026-12-28-695`) A key service that does not answer at opening is said to be temporary. A locked file not opened in time is "busy", never "proves nothing".
  10. (code review, chunk 4) The list preview says how many lines have a payment number; three more row problems (an open quote, more values than headings, a number further on than the third value); the second person is told a list says the file has no deposit; a file that staff added says when it is due, not what "the family was told".
  11. (review of the fixes) One more row problem, for an amount that an unquoted comma split in two.
  12. (`-700`) The list's format is fixed; the headings and value-count refusals are reworded, and two row problems are gone.
- **Shared test harness:** the journey of 7.19's end-to-end spec moved to `_journey.ts`. Its sweeps now see only their own Pariwar's cycles: spec files run side by side on one database, and another file's sweep closed or settled this one's drive in the middle of a test (seen once).
- **The staff wording is approved** by BigDev (2026-12-28, in session, from its main sentences).
- **Not done here, and whose it is:** Row 81 (f) gets its MET line at landing. The program that makes the list is row `7-26`. HDFC's locked sample waits for BigDev's password. The signed link was tested against a stand-in, not a real bucket.
- 2026-12-27: created by `bmad-create-story 7-17`; ultimate context engine analysis completed, comprehensive developer guide created. No code; no test was run.
- 2026-12-27: validated by `bmad-create-story validate 7.17`: 8 findings to fix, 9 smaller, 2 questions (A1, B1); BigDev, *"all"*. The code was read; only the CSV reader was run, on made-up bytes (F13).
- 2026-12-27: validated again after `7-19` landed, and rewritten around `2026-12-27-690`. The code was read; three trial scripts ran on BigDev's real samples, counts only (F18 to F20). No repo code, no test suite.

### File List

**New**

- `apps/admin/src/modules/bank-statements/AddList.tsx`
- `apps/admin/src/modules/bank-statements/CheckList.tsx`
- `apps/admin/src/modules/bank-statements/CloseRequest.tsx`
- `apps/admin/src/modules/bank-statements/OpenFile.tsx`
- `apps/admin/src/modules/bank-statements/StatementFile.tsx`
- `apps/admin/src/modules/bank-statements/list-reader.ts`
- `apps/admin/src/modules/bank-statements/words.ts`
- `apps/admin/src/modules/bank-statements/write-state.tsx`
- `apps/admin/src/routes/StatementFileRoute.tsx`
- `apps/admin/tests/statement-file.test.tsx`
- `apps/admin/tests/statement-list-reader.test.ts`
- `apps/api/src/modules/reconciliation/statement-list.policy.ts`
- `apps/api/src/modules/reconciliation/statement-lists.handlers.ts`
- `apps/api/tests/integration/reconciliation/_journey.ts`
- `apps/api/tests/integration/reconciliation/_office.ts`
- `apps/api/tests/integration/reconciliation/statement-lists-days-and-requests.spec.ts`
- `apps/api/tests/integration/reconciliation/statement-lists-end-to-end.spec.ts`
- `apps/api/tests/integration/reconciliation/statement-lists.spec.ts`
- `docs/runbooks/staff-bank-statement-list.md`
- `packages/bank-parsers/src/check-list.ts`
- `packages/bank-parsers/src/opening-password.ts`
- `packages/bank-parsers/tests/check-list.test.ts`
- `packages/bank-parsers/tests/unchanged.test.ts`
- `packages/contracts/src/reconciliation/statement-transcription.ts`
- `packages/domain/migrations/0262_statement-transcriptions.sql`
- `packages/domain/src/policies/statement-transcriptions-rls.ts`
- `packages/domain/src/reconciliation/statement-transcription-read.ts`
- `packages/domain/src/reconciliation/statement-transcription-write.ts`
- `packages/domain/src/schema/statement_transcriptions.ts`
- `packages/domain/tests/integration/reconciliation/statement-transcription.spec.ts`
- `packages/domain/tests/integration/rls/statement-transcriptions-policy-regression.spec.ts`
- `packages/platform-adapters/tests/bank-statement-storage/signed-download.test.ts`

**Changed**

- `_bmad-output/implementation-artifacts/7-17-staff-read-a-stored-statement-and-type-in-its-deposits.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/bank-statements/StatementDrivesList.tsx`
- `apps/admin/src/modules/bank-statements/errors.ts`
- `apps/admin/src/modules/bank-statements/i18n-en.ts`
- `apps/admin/src/modules/bank-statements/index.ts`
- `apps/admin/src/router.tsx`
- `apps/admin/src/routes/BankStatementsRoute.tsx`
- `apps/admin/src/routes/ReconciliationReviewRoute.tsx`
- `apps/admin/tests/bank-statement-client.test.ts`
- `apps/admin/tests/bank-statements.test.tsx`
- `apps/admin/tests/reconciliation-statement-warnings.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/reconciliation-review/handlers.ts`
- `apps/api/src/modules/reconciliation/routes.ts`
- `apps/api/src/modules/reconciliation/statement-drives.handlers.ts`
- `apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts`
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts`
- `apps/jobs/src/matcher/matcher-worker.ts`
- `apps/jobs/tests/reconciliation-match.test.ts`
- `docs/adr/ADR-0034-object-storage-tier-policy.md`
- `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/README.md`
- `docs/runbooks/helpline-bank-statement-files.md`
- `docs/runbooks/personal-data-breach-response.md`
- `packages/bank-parsers/README.md`
- `packages/bank-parsers/tests/read-file-limits.test.ts`
- `packages/bank-parsers/src/cells.ts`
- `packages/bank-parsers/src/index.ts`
- `packages/bank-parsers/src/kind.ts`
- `packages/bank-parsers/src/payment-number.ts`
- `packages/bank-parsers/src/pdf-rows.ts`
- `packages/bank-parsers/src/pdf-without-headings.ts`
- `packages/bank-parsers/src/prove.ts`
- `packages/bank-parsers/src/read-file.ts`
- `packages/bank-parsers/tests/work.test.ts`
- `packages/contracts/src/reconciliation/index.ts`
- `packages/contracts/src/reconciliation/reconciliation-review.ts`
- `packages/contracts/src/reconciliation/statement-drives.ts`
- `packages/contracts/src/reconciliation/statement-storage.ts`
- `packages/contracts/tests/reconciliation.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/reconciliation/entries.ts`
- `packages/domain/src/reconciliation/events.ts`
- `packages/domain/src/reconciliation/index.ts`
- `packages/domain/src/reconciliation/matcher-reads.ts`
- `packages/domain/src/reconciliation/reconciliation-review-read.ts`
- `packages/domain/src/reconciliation/settlement-read.ts`
- `packages/domain/src/reconciliation/statement-drives-read.ts`
- `packages/domain/src/reconciliation/statement-passwords.ts`
- `packages/domain/src/reconciliation/statement-read-write.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts`
- `packages/domain/tests/reconciliation/matcher-invariants.test.ts`
- `packages/domain/tests/reconciliation/payment-resolution.test.ts`
- `packages/events/src/registry.ts`
- `packages/logger/src/censor-keys.ts`
- `packages/platform-adapters/src/bank-statement-storage/gcs.ts`
- `packages/platform-adapters/src/bank-statement-storage/in-memory.ts`
- `packages/platform-adapters/src/bank-statement-storage/local-fs.ts`
- `turbo.json`

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-27 | 1.0 | Created. DL1 to DL12 proposed; PQ1's note written, not sent; two stops without an owner |
| 2026-12-27 | 1.1 | Both stops have an owner (`2026-12-27-676`): row `7-18`, and Row 81 (i). No acceptance criterion changed. DL1 to DL12 still not answered |
| 2026-12-27 | 1.2 | The safety scan has a build row, `7-23` (`-676`, dated line). No acceptance criterion changed |
| 2026-12-27 | 1.3 | Validated; rebased onto `d2744a477`. F13 to F15 new. AC1 to AC5 and AC7 to AC12 changed: the link's type, the file kind, the lock on sending, the sent-back lines, the count, the days covered, `stops_early`. Two errors corrected: AC12's PNB leg, and AC9 against `-667` item 1. A1 and B1 answered (`-676`, second dated line); DL1 to DL12 still not answered |
| 2026-12-27 | 1.4 | Staff may type a 16-character number (AC3, F11, DL5); row `7-24` minted for the rest (`2026-12-27-677`). DL1 to DL12 still not answered |
| 2026-12-27 | 1.5 | Photos and picture-only PDFs are refused, and row `7-19` comes first (`2026-12-27-678`): do-not-start line, DL10 withdrawn, AC10 cut to what stays, `image` removed from AC2, AC12 uses a bank file with a damaged line. To be validated again after `7-19`. The other DLs still not answered |
| 2026-12-27 | 2.0 | Validated again at `1637c7a11`, after `7-19` landed, and rewritten (`2026-12-27-690`): no typing; staff download the file, a program on an office computer makes a list, the system checks it against the bank's file. A second person only when the system cannot be sure, and staff see a locked file's password, both if the Panel agrees (PQ2, PQ3 new). Limit 5,000 lines. From 7.19: no connection held while a file is read, its file kinds, its bank rules, the padded number. The do-not-start line is gone. ACs renumbered: old AC6 to AC9 are now AC7 to AC10; old AC10 is gone |
| 2026-12-27 | 2.1 | Build decisions agreed, all as proposed; row `7-26` minted for the program (`2026-12-27-691`). PQ3: our suggestion is now to tell the family in the Claim Terms, which nobody can accept in the app yet, so under B this story returns no password. AC2, AC12, Tasks 0 and 5, Stops |
| 2026-12-28 | 2.2 | Simpler (BigDev, `2026-12-27-691`, dated line): staff see a locked file's password from the start; PQ3 is gone; the family is told in counsel's Claim Terms before go-live. No new row |
| 2026-12-28 | 2.3 | The Panel note is sent; PQ1 and PQ2 not ruled. Nothing else changed |
| 2026-12-28 | 2.4 | The Panel ruled PQ1 A and PQ2 A (`2026-12-28-692`). No acceptance criterion changed: both were written this way. Every task may be built |
| 2026-12-28 | 3.0 | Built: all tasks, `ready-for-dev` -> `in-progress` -> `review`. Six differences from the text, listed in the Completion Notes. Migration 0262. Full checks: every package green, though not in one single run (Debug Log) |
| 2026-12-28 | 3.1 | Code review, chunk 1 of 4 (`bank-parsers`): 1 decision (`-693`), 7 patched, 1 deferred, 8 dismissed; doubt `number_differs` added |
| 2026-12-28 | 3.2 | Code review, chunk 2 of 4 (data layer): 2 decisions (`-694`), 8 patched, 1 deferred, 11 dismissed |
| 2026-12-28 | 3.3 | Code review, chunk 3 of 4 (server): 1 decision (`-695`), 10 patched, 1 deferred, 11 dismissed |
| 2026-12-28 | 3.4 | Code review, chunk 4 of 4 (screens): 13 patched, 1 deferred, 5 dismissed. All four chunks reviewed |
| 2026-12-28 | 3.5 | Full run and browser pass after the review; the check's own work back to its earlier time; one wording flaw fixed |
| 2026-12-28 | 3.6 | Review of the review's own fixes: 9 patched, 7 dismissed |
| 2026-12-28 | 3.7 | A list has one fixed format (`-700`): the column guessing is gone |
| 2026-12-28 | 3.8 | LANDED on `main`: PR #432, `9cf423bae..f2c87d4a7`, fast-forward, 29 commits, `scripts/land.sh 432`; `ci.yml` on the PR tip run `52259061644`, 52/52; `main`'s own run for the landed tip `52262124910`, 52/52 on attempt 1. Row -> `done` |
