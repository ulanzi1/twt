---
baseline_commit: d2744a477
---

# Story 7.17: Staff read a stored statement and type in its deposits `[SURFACE / CORRECTIVE]`

Status: ready-for-dev

⛔ **DO NOT START: row `7-19` is built first** (BigDev, `2026-12-27-678`). After it lands, validate this story again: `7-19` changes the bank list, the accepted files, the request and the reader.

**Two answers are needed before code (Task 0):** the Panel's, on who types and who checks (PQ1), and BigDev's, on DL1 to DL12. Tasks 1 to 3 do not depend on PQ1;
Tasks 4 to 6 do.

<!--
v1.0 (2026-12-27) - CREATED by bmad-create-story 7-17 at 488072619 (origin/main then; v1.3 is rebased onto d2744a477, 6.39c landed), worktree .claude/worktrees/7-17-staff-read-statement,
branch story/7-17-staff-read-a-stored-statement-and-type-in-its-deposits. Upstream is origin/main: push the first time with an explicit refspec.

NUMBERS, taken 2026-12-27 over main and the open story branches. Re-take each one immediately before writing it:
  decision id: -676 TAKEN by this story (the owners of two stops); -677 and -678 TAKEN too; next free -679 (11b.24 holds up to -675) | roster row: no new row (Row 81 (f) gets dated lines)
  migration: next free 0261 (0257 to 0260 are on main) | ledger letter: 27g to 27i, 27k, 27m and 27o taken here (27j is 6.39c's, 27l and 27n are 6.16a's; 11b.24 also holds a 27k: the later lander relabels) (11b.24 holds up to 27f)
  permission key: NONE under DL2 as suggested | feature flag: NONE | ADR: NONE new (ADR-0034 and ADR-0035 get addenda)
Code pointers were read at 488072619 and will drift: re-read the FUNCTION they name. 6.39c, landed since, touches none of the reconciliation code.
Every fact below was found by READING code, except F13, which was run.
-->

## Story

As a **member of the Trust's staff**,
I want to open a bank statement the system could not read and type in its deposits,
so that a family whose bank file the system cannot prove is not left with a drive that can never be "Verified".

## Why this story exists

- The family is told: *"someone from our team will read it for you within a day or two."* Only the request was built. Nobody can open the file.
- ADR-0033's ratification and `2026-12-26-666` both rest on staff reading what the system cannot.
- Roster **Row 81 (f)** needs it before the first real drive.
- Row `7-19` will make the system read most files itself. What comes here is a real bank file it cannot prove, for example one with a damaged line. **Photos, and PDFs that are only pictures, are refused at the upload and never come here** (`2026-12-27-678`).

**Done when:** on real code, a closed drive whose only statement from after the close is a bank file whose balance does not add up goes from Closed to Verified: one person types, a different person
checks, the matcher confirms, the drive settles.

## What create-story found (this shapes the story)

| # | Fact at `488072619` | Where |
|---|---|---|
| F1 | The matcher skips every upload with `parsed: false`, for ever. Rows typed for such a file would be matched, but the file would **never be marked read**, so it could never count as the late statement | `matcher-worker.ts`, Phase 2, first `continue` |
| F2 | **A request can never be answered by its own file.** The upload is written first, the request just after it, and only a statement with a LATER place on the stream answers. Reading the very file that was asked about would leave the row and the warning up | `handlers.ts` `raiseFallbackTask`; `settlement-read.ts` `isTranscriptionAnswered` |
| F3 | The review list keeps only the **latest** request per drive. Safe today, because a later statement answers all earlier ones. Once files are answered one by one, an older open request would vanish behind a finished newer one | `reconciliation-review-read.ts`, `transcriptionCases` |
| F4 | A file waiting for a person does not hold its drive (`readable: false`). Once its lines are saved it must hold it, until every verdict is written. Otherwise the drive can settle in between | `settlement-read.ts` `isUnread` |
| F5 | The bank code is a closed list of five in the request, the upload event and the request event. A bank outside it cannot be named at all | `BankCodeSchema`; `events.ts` |
| F6 | An `unknown_bank` request is stored with bank `null`, and `null` is answered by **any** later statement (`-667`, engineering line). Harmless while unreachable. Adding "another bank" makes it common, and an SBI file would then clear the warning about an HDFC file | `handlers.ts`; `reconciliation-review-read.ts` `awaitingTranscription` |
| F7 | "Uploaded after the close" says nothing about the days the file covers. A file sent on Day 17 may stop at Day 10. It would count as the late statement, and members who paid on Days 11 to 15 would be offered for rejection | `poolsWithLateStatementRead` |
| F8 | The Bank statements page shows the row count from the **upload**, which is 0 for these files | `statement-drives-read.ts` `rowsRead` |
| F9 | Staff can add only a CSV, and are told "this drive still needs a statement" when it cannot be read. A PDF handed to staff has no way in | `StatementDrivesList.tsx` `isCsv`, `t.add.fallback` |
| F10 | The file's type is not stored where the API can read it (the storage port returns bytes only). The local-disk adapter's signed link is a `file://` address no browser opens | `statement-storage.ts`; `local-fs.ts` |
| F11 | The matcher never confirms anyone on a line without a usable number. The number members type is 12 digits, or 22 letters and digits. **NEFT numbers have 16**: 26 of 28 in the real samples; a member cannot enter one until row `7-24` (`2026-12-27-677`) | `CONTRIBUTION_UTR_REGEX`; `matcher.ts` |
| F12 | Raw files are deleted after 180 days (ADR-0034). The safety scan is a stand-in that passes every file | `deps.ts` `createNoOpStatementScanner` |
| F13 | **A file's stored type is whatever the uploader's browser said**, never checked, and the signed link serves the file with it. A web page sent as a "statement" would open as a web page. An old Excel file or a HEIC photo can arrive labelled as CSV (`BANK_STATEMENT_CSV_MIME_TYPES` holds `vnd.ms-excel`, `octet-stream`, `text/plain`), and the CSV reader accepts nearly anything: made-up Excel-like bytes gave 245 rows, HEIC-like bytes 239 (run 2026-12-27) | `handlers.ts` step 4; `gcs.ts` `signedReadUrl`; `normalize.ts` |
| F14 | Of two lines with the same number in one drive, the matcher takes the one with the LOWER id. So a line typed with a wrong AMOUNT can go on winning over the right line of a file added later | `matcher.ts` `matchPool`, `matches.find` |
| F15 | The review list reads a mismatch's amounts as 4-byte integers (`::int`). One above 2,147,483,647 paise makes the whole list fail | `reconciliation-review-read.ts`, `depositedAmountPaise` |

## The Panel question - NOT ANSWERED

**PQ1 - who opens and types, and who checks?** Note: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-7-17-who-reads-a-bank-statement.md`
(WRITTEN, not sent). It is the Panel's: it decides who sees a family's whole statement, and `-666` names it as not covered.
Suggested: **A** - the helpline types; the finance officer or the Pariwar Admin checks. In every option two different people act.

⛔ Do not mount a route or show a button that depends on PQ1 before it is ruled. Keep the two permission keys in two named constants, so a different ruling changes two
lines. Under C, or any role that holds neither key today, a grant is needed: stop and re-plan Task 4.

## Build decisions - PROPOSED to BigDev (none answered)

| DL | Proposal | Why, and the cost |
|---|---|---|
| **DL1** Where | A page of its own for one file, opened from the Bank statements list: the file on one side, the lines on the other. The list shows each waiting file with who has it and when it is due | Typing needs the file in view. Cost: one more page |
| **DL2** Two people | The checker can never be someone who typed ANY version of that file's lines. Held by the writer, and by the database for the same version | Roles alone do not do it: the Super Admin holds both keys. Cost: a Pariwar with one staff member cannot finish a file |
| **DL3** Which files | Only a file waiting to be read by hand (status `needs_transcription`), and only while it waits. Not a "failed" file: that is set aside and added again | Nobody can browse statements already dealt with. Cost: to look at a finished file later, a new decision is needed |
| **DL4** Opening | The opening is written to the audit log FIRST; then a link that works for 5 minutes. The link says what the file is from its own bytes, and anything but a PDF can only be downloaded. A PDF shows on the page; a CSV shows as a plain table; anything else (Excel, HEIC) downloads | ADR-0034's signed link. Cost: a downloaded Excel stays on that person's computer; the page asks them to delete it |
| **DL5** What is typed | Deposits only, and only those dated inside the drive's days: date, amount, payment number (or "no payment number is shown"). No names. At most 300 lines | The family's other money is not copied. Cost: withdrawals are not typed, so the running balance cannot prove the typing as it proves a file (`-663`). A file with more than 300 deposits must wait for `7-19` |
| **DL6** The check | The checker opens the file, counts the deposits **dated inside the drive's days** (the page prints the two dates) and enters the count BEFORE the typed lines are shown. The page compares it at once; the server asks again at the end. Then they compare line by line. The checker, never the typist, is shown which numbers match no number a member entered, and where a number matches but the amount is not the drive's: read those again. They accept, or send it back with a fixed reason. They cannot edit | The count catches a missed line. A wrong digit is the worst error: that member would look as if they had not paid. Cost: about as much reading as typing it twice, but less typing. A wrong digit both people miss still gets through |
| **DL7** The days covered | The typist enters the first and the last day the statement covers; the checker confirms both. **If the file does not show them: the date of its first and of its last line** (BigDev, B1). A hand-read file counts as the statement from after the close only if it reaches the drive's LAST day. The FIRST day blocks nothing: it is shown to staff and to the trustee (BigDev, A1) | Closes F7 for these files. Cost of B1: strict, so some families are asked for another page. Cost of A1: a last page covering Days 12 to 16 still counts, and a member who paid on Day 3 can still be listed; the trustee is told, not stopped, until row `7-18` makes the rule. Cost: stricter than for a file the system reads, which has the same hole. Not fixed here: row `7-18` takes it (`2026-12-27-676`) |
| **DL8** Drafts | None. The page warns before it is closed. Lines that were sent back come back filled in | Simple; an admin session lasts 12 hours without use. Cost: a crash loses what was typed |
| **DL9** Closing a request | A reviewer (`reconciliation.review`) can close a request without typing, with a fixed reason. **"The same file has been read since"**: they pick which statement; the warning goes (`7.14-CR-W2`). **"It is not a bank statement"**: the warning goes, because it hides no deposit. **"It cannot be read", "the stored file is missing"**: whoever decides a member's payment is still warned, in the set-aside words. No undo | The first is what BigDev moved here. The others would otherwise leave the request open for good. Cost: in the first two cases one person's judgement removes a warning; who and why is kept |
| ~~**DL10** Any file, any bank, from staff~~ | **WITHDRAWN**, no answer needed: `2026-12-27-678` gives the accepted files to row `7-19`, for the family and for staff | - |
| **DL11** Locked files | Staff do not ask for the password. They ask the family for an unlocked copy, or close the request as "it cannot be read" | Asking for a bank password by phone teaches families to trust a scam. Cost: SBI's and HDFC's locked files wait for `7-19`, which asks in the app |
| **DL12** Where lines are kept | One new table, `statement_transcriptions`: one row per version sent for checking. Accepted lines are also saved as ordinary statement lines. ⛔ In an event or an audit line: any line | The log is permanent. Cost: a migration. The typed versions are kept, like the statement lines themselves (ADR-0034, ledger records) |

**Already answered by BigDev, 2026-12-27** (*"all"*; `2026-12-27-676`, second dated line): **A1** and **B1**, both in DL7. DL7 as a whole, and every other DL, is still proposed.

**Gate (template section 0) for DL1 to DL12: the author's.** New wording for a family, or letting one person both type and check, would be the Panel's: stop.

## Policy meaning (AI-10-1)

DL7 adds a condition to "a statement from after the close has been read". It is a test the drive must pass, not a member. In the member's words: *"If staff read your
family's bank statement by hand, two people must agree on it, and nobody marks your payment as missing because of a statement that stopped before the last day to pay."*
It does not promise that the statement reaches back to the first day: that is shown to the trustee and tested by nothing until row `7-18`.
**Not checked against the Niyamavali for this story** (Task 0.5).

## Acceptance Criteria

**AC1 - The waiting files.** On `GET .../admin/reconciliation/drives` each `needs_transcription` statement gains `hand_reading`:
- `state`: `to_type`, `to_check` or `sent_back`; `due_at` (the upload time plus the request's `slaHours`); and when typed: when, by whom (display name), how many lines;
  when sent back: the reason. `answered`: true when a later statement of the same bank has been read (AC9's function); the page then says so and shows no due date. The file can still be typed or closed.
  Never a line, a payment number or an actor id.
- A file read by hand shows the number of deposits typed, not 0 (F8), that it was read by hand, and the days it covers.
- `missing_statement` gains `by_hand`: closed, no late statement read, none waiting for the matcher, but one from after the close is waiting for staff.
  It also gains `stops_early`: one from after the close was read by hand, and none reaches the last day. Order: `failed`, `unread`, `by_hand`, `stops_early`, `after_close`.
  Today both drives would say "Needs a statement added after the drive closed", which is wrong for the first and puzzling for the second.
  Both words go on both pages. ⚠ The review page's map is a `Record<string, string>`: a missing word there compiles and shows nothing. Type it by `MissingStatement`.
- `can_type` and `can_check` come from the server.

**AC2 - Opening the file.** `GET .../admin/reconciliation/statements/:statementEventId/file`: admin session, scope, the typing OR the checking key at the Pariwar.
- Only while the statement is `needs_transcription` and the drive is `live` or `closed`. Otherwise 409. Unknown, another Pariwar's, or not an upload: one uniform 404.
- The server fetches the bytes through **its own** `ResilientCall` (⛔ the upload's: a few missing files opened in a row would stop families' uploads), decides the kind from the
  **bytes** (never the stored type or the file name), writes the audit line and WAITS for it, and only then makes the link. No audit line, no link (503). Copy `auditDisclosure` in `identity-checks/handlers.ts`.
- Answer: `kind` (`pdf`, `table`, `other`), `url`, `expires_at`, and `rows` for a table (at most 2,000, and it says so when cut). `Cache-Control: no-store`.
- **The kind** (one pure function, `statement-file-kind.ts`): `pdf` starts with `%PDF-`. `table` only if ALL hold: no control character but tab, CR and LF; the first
  character after white space and a byte-order mark is not `<`; `readCsv(decodeInput(bytes))` does not throw; at least one row has two cells or more. Everything else is `other` (Excel, HEIC, a web page
  named `.xls`). ⛔ "The CSV reader accepted it" is not a test (F13). Export both functions from `packages/bank-parsers/src/index.ts`; they can throw `RangeError`.
- **The link says what the bytes are** (F13). `BankStatementStorage.signedReadUrl` gains an optional third argument `{ responseType, attachmentName }`; the GCS adapter passes them as `responseType` and
  `responseDisposition`. `pdf`: `application/pdf`, shown inline. `table`, `other`: `application/octet-stream`, as an attachment. The name is ours, never the uploader's: `statement` plus `.txt` for text,
  `.xlsx` for a ZIP signature, `.xls` for an OLE one, else `.bin`. Test: a web page uploaded as `text/html`, and as `application/pdf`, never comes back inline.
- A file that cannot be fetched: 503 with its own words ("could not be opened just now, or is no longer stored"). It is never called missing: the system cannot tell.
- Only `pdf` is shown in the page, as a file. `other` is a download link. Text from a file is shown as text, never as HTML.

**AC3 - Typing and sending.** `POST .../statements/:statementEventId/transcriptions`: the typing key, step-up `statement_hand_reading`.
- Body, strict: `transcription_id` (made by the client), `covers_from`, `covers_to`, `lines` (0 to 300 of `{ date, amount_paise, payment_number | null }`), `no_deposits`.
- **`lockPaymentDecisions` first, then everything is asked again:** the file still waits to be read by hand, no version waits for a check, the drive is `live` or `closed`. The unique index alone does not
  see a file closed, or a drive settled, meanwhile.
- Refused, each with its own code and words: a date outside the drive's days (`resolveAlertLiveWindow` **with `windowDays: CYCLE_WINDOW_DAYS`**: without it an open drive has no last day; Indian dates); any
  date later than the day the file was added; an amount that is not a positive whole number of paise, or is above 2,147,483,647 (F15); a number that is not 12 digits, or 16 or
  22 letters and digits (`2026-12-27-677`; a pattern of its own, ⛔ `CONTRIBUTION_UTR_REGEX`, which row `7-24` widens); the same number twice; zero lines without `no_deposits: true`, or lines with it; `covers_to` before the last typed line, `covers_from` after the first, or `covers_from` after `covers_to`. A printed period that ends after the day the file was added (1 to 31 January, downloaded on the 16th): the page says to enter the day it was added.
  The page also prints B1's rule beside the two dates: if the file does not show them, the date of its first and of its last line, withdrawals included.
- One version at a time waits for a check; a second is 409. After "sent back" a new version may be sent, by anyone with the typing key, starting from the earlier lines.
- The same `transcription_id` sent again by the same person with the same content answers as the first did. With other content: 409.
- Amounts are typed in rupees and turned into paise with `parseInrToPaise` or its exact mirror. Never `* 100` on a float.

**AC4 - Checking.** `GET .../statements/:statementEventId/transcription` returns the LATEST version with its lines, its days and its state: `submitted` for the checker, `sent_back` (with the reason) so that the
form comes back filled in (DL8). Either key; audited, without a line. 404 when there is none; 409 once the file no longer waits (accepted,
closed, or its drive settled), as in AC2: nobody browses finished statements (DL3).
- To someone who may check THIS version it also gives, per line, `matches_a_member` (does any member of this drive's cycle have that number?) and `amount_differs` (it does, and the amount is not the drive's
  fixed amount in paise). ⛔ To a typist, and to anyone who typed any version of this file, whatever keys they hold: both fields are absent, not `false`.
- **The page:** the count box says which days to count ("deposits from {first day} to {last day}; not withdrawals"). The count is compared before the lines are shown. If it differs, the lines stay hidden and
  the checker counts again or sends it back (`line_missing`, `line_not_in_file`). A statement for three months is counted for the drive's days only.
- `POST .../transcriptions/:transcriptionId/accept` with `{ deposits_counted }`, step-up `statement_hand_check`: the checking key. Refused: a different count (`count_differs`; the
  answer does not say the typed count; asking for the count BEFORE showing the lines is the page's rule, the server cannot prove it); a person who typed any version for this file; not the version waiting; the file closed meanwhile; the drive settled.
- `POST .../transcriptions/:transcriptionId/send-back` with a reason: `line_missing`, `line_wrong`, `line_not_in_file`, `days_wrong` (first or last). No free text. Same key, same exclusion.
- **A lost answer:** the same act sent again by the same person answers 409 with its own code (`already_accepted`, `already_sent_back`), and the page shows it as done, as `isAlreadySetAside` does.
- Each act: display name first (none: 409, nothing written), its own transaction, audit after the commit, refusals audited too. ⛔ A line or a number in an audit line.

**AC5 - What accepting does, in ONE transaction.** `lockPaymentDecisions` first, then the version's row `FOR UPDATE`, then everything is asked again, then:
1. the lines are saved in `bank_statement_entries` under the ORIGINAL upload's event id: `entry_type: 'credit'`, `parser_version: 'hand@1'`, the upload's bank code, an id derived
   from the drive, the statement and the line's place (UUIDv5, a new pinned namespace);
2. `reconciliation.statement-transcribed` on the pool stream: `{ poolId, statementEventId, transcriptionId, lineCount, coversFrom, coversTo, coversClose, typedByActorId, transcribedAt }`, strict, `actor_id` =
   the checker. `coversClose` is worked out here: `coversTo` is on or after the drive's last day
   (`endInclusive`, with `windowDays`; unknown: `false`). `coversFrom` decides nothing here;
3. the version becomes `accepted`.
Then, after the commit, the matcher is told (the route's `onResponse` seam, as the upload does).

**AC6 - The matcher finishes the file (F1, F4).**
- A `parsed: false` upload with a transcribed event is treated as "rows saved": never fetched, matched, and marked read by Phase 5 once every verdict is written. **Zero lines too:** a
  checked statement with no deposits is READ, not `empty` (a CSV holding only withdrawals counts as read today).
- `foldStatementFacts`: a transcribed upload is `readable`, whatever the order of the events. It therefore holds the drive until it is marked read.
- No push, no new verdict kind, no change to `matchPool`.

**AC7 - The days covered (F7, DL7).** `ReadStatements` gains a **required** `stopsBeforeClose` set, filled from `coversClose: false`. `poolsWithLateStatementRead` leaves those out; nothing
else does. The file's lines still match, it still answers its own request, and it still holds the drive until read. `banks_read_since_close` leaves it out too.
- **The first day (A1):** `STATEMENT_EVENT_COLUMNS` carries `coversFrom` and `coversTo`. On an open member case of a closed drive the trustee reads, for each hand-read statement from after the close: *"Staff read a
  statement from {bank} by hand. It covers {first day} to {last day}."* If it starts after the drive's first day, also: *"It does not show payments made before {first day}."* It blocks nothing.
  A new additive-optional field of the case: `hand_read_statements`, `[{ bank_code, covers_from, covers_to, starts_late }]`. For `other` the sentence says "a statement from another bank".

**AC8 - Closing a request (DL9).** `POST .../statements/:statementEventId/close-request`: `reconciliation.review`, step-up `statement_request_close`. It appends `reconciliation.transcription-closed`
(`{ poolId, statementEventId, reasonCode, readStatementEventId | null, closedAt }`, strict).
- `read_in_another_statement` needs `readStatementEventId`: another statement of the SAME drive, read with rows, not set aside. It is refused otherwise. The other three (`not_a_statement`, `cannot_be_read`, `stored_file_missing`) refuse the field.
- Refused while a version waits for a check, and when the file is already transcribed, closed, or its drive settled. Lock and re-ask as AC5. Sent again after a lost answer: `already_closed`, shown as done.
- New status `closed_by_staff`, after `empty` and before `needs_transcription`; the page shows the reason, when and who. It holds nothing and never counts as the late statement.

**AC9 - Requests are answered one by one (F2, F3, F6).** One shared function answers "is this request still open?" for the list and the case.
- It finds the request's own upload by `objectKey` (both events carry it; each upload mints its own). Answered when that upload is transcribed or closed.
- Otherwise today's rules stand: the review list takes a later read statement of any bank; the trustee's warning only one of the **same named bank**. A request for "another
  bank" is answered only through its own file. A request with no `objectKey`, or no bank, keeps today's rule.
- The review list's "Statement transcription" row is there while ANY request of the drive is open, dated by the oldest open one, and links to the Bank statements page.
- The trustee's warnings: `read_in_another_statement` and `not_a_statement` count nowhere; the other two close reasons count under `set_aside`.
- **A transcribed file counts nowhere, from the check on**, finished by the matcher or not: its lines are saved, so they are in front of the trustee (`-667` item 1), and with none, two people agreed there are
  none. `notYetRead` must leave it out by name: today's filter would count one with no lines. **Until the check, its request warns; from the check on, its lines show.** Test each hand-over.

**AC10 - Which files (row `7-19`'s now, `2026-12-27-678`).** ⛔ This story does not widen what staff or a family can add, and adds no "Another bank": row `7-19` decides the accepted files (Excel, CSV, text, a PDF
with readable text), refuses pictures, and replaces the bank list. What stays here:
- a stored file that `7-19` could not prove is shown as `to_type`, and staff who added it read: "The file was added. The system could not read it, so it now waits to be read by hand";
- the request names the upload's bank as `7-19` leaves it. AC9's rules for "another bank" and for no bank are checked again against that.

**AC11 - The table.** `statement_transcriptions`, migration hand-written in the usual order. Tenant-isolated, RLS on and FORCED.
- CHECKs: the state's shape (`submitted` / `accepted` / `sent_back` with who, name, when, reason); checker differs from typist; `line_count` equals `jsonb_array_length(lines)` and is at most 300; `covers_from` not after `covers_to`; names not blank.
- One `submitted` and one `accepted` per statement (partial unique indexes). `twt_app` may update only the check columns; a trigger refuses any change to the typed part, any change once
  decided, and any delete.
- A policy-regression spec asserts each of these directly, by constraint name, and the four RLS cases.

**AC12 - End to end, on a live database, through the real routes and the real matcher.** Extend `pool-lifecycle-live.test.ts` / `statement-drives.spec.ts`:
1. spawn, open, two members enter numbers, close; a CSV with one damaged line (so `parsed: false`) is uploaded after the close;
2. the sweep waits (`no_statement`); the drive says `by_hand`;
3. one person types; the same person's check is 409, though they hold both keys; the matcher has confirmed nobody;
4. a second person checks; before the matcher runs, the sweep still says `no_statement` (that reason is asked first);
5. the matcher runs and never asks storage for that file; the first member is confirmed; the second becomes `no_statement_entry`; a reviewer rejects them; the sweep settles.
- The same with `covers_to` one day short: the member is confirmed, and the drive still waits as `no_statement`.
- F4 on its own drive: a CSV from after the close is already read and every entered payment is resolved; a second file, read by hand, is then accepted. Past the checking period the sweep waits with
  **`unread_statement`** until the matcher has finished that file, then settles. (Only here can that reason show, and only here does "`readable` not widened" go red.)
- `7.14-CR-W2` replayed: an SBI file added as PNB, then as SBI and read: the warning stands. A Bank of Baroda statement read next does not clear it. Closing the first does. On its own drive, the control: a later
  PNB statement that is read DOES clear it (`-667` item 2: the request says PNB).
- A file covering only the drive's last days: accepted, it counts, and the trustee's case says from which day.
- A line typed with a wrong amount, then a good CSV with the same number: a reviewer confirms the member by hand on the good line (F14). That the lower id wins is a unit test of
  `matchPool` with FIXED ids: here the ids depend on the drive's id, and the test would pass or fail by chance.
- Two real connections: two people sending at once; two accepting at once; accept against settle; accept against close; send against close. One winner each time. **Send against settle:** a send
  after the settling is refused; one just before it holds nothing, the drive settles, and its check is then refused.
- Mutations, each must go **red**: the matcher's transcribed branch removed; `readable` not widened; `stopsBeforeClose` ignored; the own-file answer removed (F2); latest-request-only restored
  (F3); the checker-is-typist test removed; the audit line written after the link; the link made without the type; the lock removed from sending.

**AC13 - Records.** Row 81 (f) gets its MET line **at landing**, not before. ADR-0034: a dated addendum (the read link has a caller; what is audited). ADR-0035: a dated addendum (typed lines, the two
events, the days covered). `7.14-CR-W2` closed by a dated line. Every item under Stops has an owner.

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [ ] 0.1 `git fetch`; diff `d2744a477..origin/main` over "Files to change"; re-read what moved. ⛔ STOP unless `7-19` has landed (`2026-12-27-678`) and this story was validated again after it.
  - [ ] 0.2 BigDev answers DL1 to DL12, without DL10 (withdrawn). Record as one decision, committed alone, before code. Carry any change into the ACs AND these tasks.
    The entry must NAME what it changes: `-652` DL4 (c) (DL7 narrows it for a hand-read file) and `-667` item 2 with its engineering line (AC9: a request is also answered through its own file, and one for "another
    bank" only so). `-667` item 1 stands.
  - [ ] 0.3 BigDev sends the PQ1 note. ⛔ Tasks 4, 5 and 6 wait for the ruling; Tasks 1 to 3 do not.
  - [ ] 0.4 Baseline: run the specs under "Tests that will feel this" and record the result, **before** the first change (7.14 skipped this and could not do it later).
  - [ ] 0.5 Check the Policy meaning sentence against the Niyamavali; record the result either way.
- [ ] **Task 1 - Table and events** (AC5, AC8, AC11): migration, schema, policy, the regression spec; two event schemas, the type list and map, `packages/events/src/registry.ts`.
- [ ] **Task 2 - Domain** (AC1, AC4 to AC9)
  - [ ] 2.1 `settlement-read.ts`: transcribed and closed facts, `stopsBeforeClose`, the days covered, `closed_by_staff`, `by_hand`, `stops_early`, the shared "is this request open?". Then all four readers: `readPoolSettlement`,
    `listOpenReconciliationCases`, `getReconciliationCaseDetail`, `listStatementDrives`.
  - [ ] 2.2 New `reconciliation/statement-transcription-write.ts`: submit, accept, send back, close. Not in `matcher-write.ts`: a test pins its two exports.
  - [ ] 2.3 New `reconciliation/statement-transcription-read.ts`: the latest version, its lines, `matches_a_member`, `amount_differs`.
- [ ] **Task 3 - The matcher** (AC6): `listTranscribedStatementEventIds`, the Phase 2 branch, its header.
- [ ] **Task 4 - The API** (AC1 to AC4, AC7, AC8, AC10): the storage port's new argument and its three adapters, the file kind, contracts with lockstep tests, routes, handlers, audit types. After PQ1.
- [ ] **Task 5 - The admin pages** (AC1 to AC4, AC7 to AC10): the file page, the trustee's sentence about the days covered, the list's new states, the words after a file that could not be read (AC10), closing a request, the review page's link. Copy in `bank-statements/i18n-en.ts`; BigDev
  approves the staff wording.
- [ ] **Task 6 - End to end** (AC12), with every mutation run and recorded.
- [ ] **Task 7 - Browser pass** on the real API: type a PDF as one person, check it as another, keyboard only once; a CSV table; 375 px wide.
- [ ] **Task 8 - Records** (AC13), then **full checks**: `pnpm turbo run lint test typecheck`, the root gates, `ci:local` on :5433, before a PR.

## Dev Notes

### Traps

1. **The original upload's event id is the key to everything.** Lines, the transcribed event and the read event all carry it. ⛔ A second upload event for typed lines: its time would be the typing time,
   and an old file would count as the late statement.
2. **"After the close" is judged by when the FILE arrived**, not when it was typed.
3. **Lock order:** `lockPaymentDecisions`, then the row, then stream slots. Read after locking, on every attempt (`withStreamVersionRetry`; stream head first, as in `statement-read-write.ts`).
4. **`STATEMENT_EVENT_TYPES` is scanned by every reader.** The new events must be in it, and `STATEMENT_EVENT_COLUMNS` must carry what the fold needs. Five places fold them: the settle read, the review list, the case, the drives list, and `readStatement` in `statement-read-write.ts`.
5. **`appendStatementRead` refuses a set-aside file.** A transcribed file cannot be set aside: it is never `failed`. Keep it so.
6. **`null` and `'other'` are different answers** (AC9). Do not map one to the other.
7. **The writers fence** (`back-prove-input-writers-fence.test.ts`) counts event insert sites: 27 today, 29 after. Re-pin on purpose; never supply `occurred_at`.
8. **`contracts` cannot import `domain`:** every new enum is declared twice and pinned by a test. New wire values break an old admin tab until it is reloaded: accepted, nothing is in production.
9. **`apiFetch` breaks a multipart body.** `addStatement` in `client.ts` already has the right shape.
10. **The add form builds its bank list from `t.bankNames`**, and the review page reads the same map. `7-19` changes the list: look again. **`microcopy` scans admin code, comments and test ids:** "receipt", "report" and "invoice" fail.
11. **`human-actor` and `access-wrapper` gates** read the `preHandler` array from source: write each chain out.
12. **Lower-case the ids in the path** before comparing them with payload text (7.14's P9).
13. **Real Chrome drops focus** from a disabled button; jsdom does not. `7.14-W1` (the step-up panel) is still open.
14. **In a browser pass the local file link does not open** (F10): use a stand-in that serves the bytes.
15. **Real statements** are in the main checkout's git-ignored `statement/` folder. They hold personal details: never print, copy or commit them. Fixtures are made up.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/domain/src/reconciliation/settlement-read.ts` | The one place that says what a statement's state is | AC6, AC7, AC8, AC9 | DL4's order of reasons; parsed files behave exactly as now |
| `.../reconciliation-review-read.ts` | List and case | AC9 | Order, the one-in-five rule, case keys, `memberCaseExists` |
| `.../statement-drives-read.ts` | The page's list | AC1 | Set-based reads; nothing private returned |
| `.../{events,entries,matcher-reads,index}.ts`, `packages/events/src/registry.ts` | Eight `reconciliation.*` types | Two more; the typed line's id; one read | Existing schemas, saved ids and namespaces |
| `.../statement-transcription-{write,read}.ts` | new | AC3 to AC5, AC8 | - |
| `packages/domain/src/schema/statement_transcriptions.ts`, its policy, migration `0261` | new | AC11 | - |
| `apps/jobs/src/matcher/matcher-worker.ts` | Skips `parsed: false` | AC6 | Per-file isolation; no reversal event named here |
| `apps/api/src/modules/reconciliation/{routes,handlers}.ts` | Two upload routes, list, set-aside | AC2 to AC4, AC8, AC10; new handlers in their own file | The family's route and its answers |
| `packages/contracts/src/reconciliation/` | Upload, drives, review DTOs; the storage port (`statement-storage.ts`) | New DTOs; additive fields; the link's optional argument | `.strict()`; callers with two arguments |
| `packages/platform-adapters/src/bank-statement-storage/{gcs,local-fs,in-memory}.ts` | A link with the stored type | AC2: the type and the download name | The other adapters' links |
| `packages/bank-parsers/src/index.ts` | Exports no reader | Export `decodeInput`, `readCsv` | The parsers stay private |
| `apps/api/src/audit/audit-sink.ts` | A closed list of audit types | The new acts, refusals and openings | - |
| `packages/logger/src/censor-keys.ts` | No payment number | `paymentnumber`. ⛔ Never log a body or a line either way | Its two tests |
| `apps/admin/src/modules/bank-statements/`, `routes/`, `router.tsx`, `api/{client,hooks}.ts` | The list, two forms | AC1 to AC4, AC8, AC10 | One form at a time; the frozen list; focus rules |
| `apps/admin/src/routes/ReconciliationReviewRoute.tsx` | List and case | The link; `by_hand` and `stops_early`; the days covered (AC7) | The four actions |

Patterns to copy: `setStatementAside` and `postSetAside` (a locked act by a person, with refusals); `identity-checks/handlers.ts` `getDocumentLink` (an audited opening); `DocumentPreview.tsx` (PDF and image);
`StepUpPanel`; migration `0246` (shape CHECKs, grants, triggers). No new library, so no version research was needed.

### Tests that will feel this

`domain/tests/reconciliation/payment-resolution.test.ts` (calls every shared function); `domain/tests/integration/reconciliation/{statement-drives-read,review-queue-read,statement-set-aside,matcher}.spec.ts`;
`domain/tests/integration/alert/settle-cycle.spec.ts`; `jobs/tests/{reconciliation-match,pool-lifecycle-live,matcher-races-live,statement-wrong-drive-live}.test.ts`;
`api/tests/integration/reconciliation/{upload-core,statement-drives,review-decision-guards}.spec.ts`; `api/tests/unit/back-prove-input-writers-fence.test.ts`;
`contracts/tests/{reconciliation,reconciliation-review}.test.ts`; `admin/tests/{bank-statements,reconciliation-statement-warnings,reconciliation-review}.test.tsx`.
Requests seeded in these specs carry no `objectKey`: they must keep passing unchanged (AC9's last rule).

Live-database tests run on **:5433**; type `env -u DATABASE_URL` for unit runs. Check the machine's load first; one heavy run at a time. `vitest -t` is a regex: parentheses match nothing and look green.
Say "proven red" only of a mutation you ran.

### Lessons carried from 7.14 and 7.12

- A check made early must be asked **again under the lock**. 7.14's review found this once more, in the matcher.
- A fix to one reader missed another that answers the same question. Hence one shared function and a required field.
- Tests claimed more than they proved (7.14 P4, P6). Make each new test fail once.
- Review the fix diff as well as the first diff.

### What this story does not do

- No pictures at all, no password, no change to the family's app: row `7-19` takes the last two.
- No change to when a drive is Verified, except that a hand-read file must reach the last day (DL7).
- No correction of accepted lines. A missed line, or one with a wrong number, is repaired by adding the file again and reading it again. **A wrong AMOUNT is not** (F14): the typed line can go on winning, so a reviewer
  confirms that payment by hand on the good line. A line that should not be there stays until row `7-16`.
- No rule on the first day covered (A1): row `7-18`.
- No message to the family when the reading is done.

### Stops found on the journey (for AI-11b-11's one list)

| Stop | Effect | Owner |
|---|---|---|
| A file the SYSTEM reads can also stop before the last day (F7) | Members who paid after it stops can be offered for rejection | Row `7-18-a-late-statement-for-each-family-account` (`2026-12-27-676`) |
| The safety scan passes every file (F12). Until now nobody opened these files; from this story staff do | A harmful file reaches a staff computer. Chrome shows a PDF in its own sandbox; a downloaded Excel has no such guard | Roster Row 81 (i), owner BigDev: a real scan before the first real drive (`2026-12-27-676`). Built by row `7-23-a-real-safety-scan-of-uploaded-files` |
| A locked file cannot be opened by staff (DL11) | That family's file waits | Row `7-19` |
| A hand-read or system-read file can START after the drive's first day | A member who paid before it starts can be offered for rejection. For a hand-read file the trustee is told | Row `7-18` (`2026-12-27-676`, second dated line) |
| A wrong accepted line cannot be taken back | It can confirm the wrong member only if its number is exactly theirs. With a wrong amount it can block the right line, and on an open drive the member is sent the "mismatch" message | Row `7-16`; until then a reviewer confirms by hand |
| A member who paid by NEFT cannot enter their 16-character number | They cannot be matched, however well the statement is typed | Row `7-24-accept-a-16-character-payment-number` (`2026-12-27-677`) |
| More than 300 deposits in a file the system cannot prove | Nobody can enter it | No answer yet: ask again when this story is validated after `7-19` |
| A family has only a paper statement or a passbook | Its file is refused, and the drive cannot be Verified until the bank gives a file | Row `7-19` (`2026-12-27-678`): the Panel sees the words; its create-story says what the helpline does |

### References

- [Source: `.decision-log.md`, `2026-12-26-660` item 1; `-663`; `-666`; `-667` and its two dated lines; `-652`, second and third dated lines]
- [Source: `_bmad-output/planning-artifacts/epics.md`, Stories 7.17 and 9.3]
- [Source: `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (f)]
- [Source: `docs/adr/ADR-0034-object-storage-tier-policy.md`; `ADR-0035-reconciliation-matcher-mechanism.md`, "Decision-support scope" and the 7.14 addendum]
- [Source: `_bmad-output/implementation-artifacts/7-14-staff-statement-upload-screen.md`, review findings and traps; `deferred-work.md`, `7.14-CR-W2`]
- [Source: `_bmad/custom/load-bearing-invariant-checklist.md`, families 2, 3, 5, 8, 12, 13]
- [Source: PRD FR-29, FR-30, FR-50; section 2.6 (staff do statement intake)]

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-27: created by `bmad-create-story 7-17`; ultimate context engine analysis completed, comprehensive developer guide created. No code; no test was run.
- 2026-12-27: validated by `bmad-create-story validate 7.17`: 8 findings to fix, 9 smaller, 2 questions (A1, B1); BigDev, *"all"*. The code was read; only the CSV reader was run, on made-up bytes (F13).

### File List

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-27 | 1.0 | Created. DL1 to DL12 proposed; PQ1's note written, not sent; two stops without an owner |
| 2026-12-27 | 1.1 | Both stops have an owner (`2026-12-27-676`): row `7-18`, and Row 81 (i). No acceptance criterion changed. DL1 to DL12 still not answered |
| 2026-12-27 | 1.2 | The safety scan has a build row, `7-23` (`-676`, dated line). No acceptance criterion changed |
| 2026-12-27 | 1.3 | Validated; rebased onto `d2744a477`. F13 to F15 new. AC1 to AC5 and AC7 to AC12 changed: the link's type, the file kind, the lock on sending, the sent-back lines, the count, the days covered, `stops_early`. Two errors corrected: AC12's PNB leg, and AC9 against `-667` item 1. A1 and B1 answered (`-676`, second dated line); DL1 to DL12 still not answered |
| 2026-12-27 | 1.4 | Staff may type a 16-character number (AC3, F11, DL5); row `7-24` minted for the rest (`2026-12-27-677`). DL1 to DL12 still not answered |
| 2026-12-27 | 1.5 | Photos and picture-only PDFs are refused, and row `7-19` comes first (`2026-12-27-678`): do-not-start line, DL10 withdrawn, AC10 cut to what stays, `image` removed from AC2, AC12 uses a bank file with a damaged line. To be validated again after `7-19`. The other DLs still not answered |
