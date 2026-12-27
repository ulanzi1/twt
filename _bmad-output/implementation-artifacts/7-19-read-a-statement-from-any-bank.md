---
baseline_commit: 89b0e0fbd
---

# Story 7.19: Read a statement from any bank `[CORRECTIVE]`

Status: done

**Every question is answered:** DL1 to DL10 (BigDev, `2026-12-27-681` and `-682`); PQ1 and PQ2, both A (the Panel, `2026-12-27-683`). No task waits for an answer.

<!--
v1.3 (2026-12-27) - VALIDATED by bmad-create-story validate 7.19. The real samples were read again by a second trial script (counts only); F16 to F21 are its findings. No repo code.
v1.0 (2026-12-27) - CREATED by bmad-create-story 7.19 at 89b0e0fbd (origin/main), worktree .claude/worktrees/7-19-read-a-statement-from-any-bank,
branch story/7-19-read-a-statement-from-any-bank (made with --no-track: push the first time with an explicit refspec).

NUMBERS, seen 2026-12-27 over main and the local story branches. Re-take each one immediately before writing it:
  decision id: -681 to -683 TAKEN by this story (6.16a's branch holds -680) | migration: next free 0261 | ledger letter: 27ac taken here
  roster row: no new row (Row 81 (h) gets dated lines) | permission key: NONE | feature flag: NONE | ADR: NONE new (0032, 0033, 0034 and 0035 get addenda)
Code pointers were read at 76809af8a / 89b0e0fbd and will drift: re-read the FUNCTION they name.
"Measured" = run in a scratch folder on BigDev's real samples, counts and masked shapes only. It was a trial script, not the reader. No repo code was written or run.
-->

## Story

As a **nominee whose account is at any bank in India**,
I want to send the one file my bank gives me,
so that the payments made to my family are checked without anyone typing them in.

## Why this story exists

- None of the six real banks' files reads correctly today (`2026-12-26-663`). The five parsers were written without a real statement.
- The Panel ruled **any bank in India** (`2026-12-26-666`). Roster **Row 81 (h)** needs it before the first real drive.
- BigDev ruled **no photos and no picture-only PDFs** (`2026-12-27-678`), and that this row comes before `7-17`.

**Done when:** on real code, a family at a bank outside the five sends its locked Excel file after the close, gives the password once, sends a second file without being asked again, the member's payment
is confirmed, the drive becomes Verified, and the password is gone.

## The rulings this story builds (quoted; do not re-open)

1. `-666`, Panel: *"The system accepts a file only when its own arithmetic proves it was read correctly: each balance must follow from the one before it. If not, staff read it."*
2. `-663` item 2: *"Files are opened with ready-made libraries: we do not write our own Excel or PDF reader."*
3. `-663` item 3: the password is *"asked once, kept ON THE SERVER, used for each later file of the same drive, and deleted when the work is done"*, encrypted, *"never in a log, an event or an audit line"*.
4. `-678` item 1: *"**Accepted:** Excel, CSV, text, and a PDF whose text can be read. **Refused, never stored:** a photo or any picture, and a PDF with no readable text. The same for the family and for staff, and by the server, not only the screen. A refused file raises no request to staff."*
5. `-678` item 3: *"The refusal is not switched on for families before the Panel has answered."*

## What create-story found (this shapes the story)

| # | Fact | Basis |
|---|---|---|
| F1 | **The balance proves the amounts, not the payment numbers.** Reading Axis's PDF line by line, the balance held at all 134 steps, yet **0 of 47 deposits** had a payment number: it is printed on the line ABOVE the date and the amount. Canara's PDF lost 20 the same way. Such a file would count as read, and every member who paid would look as if they had not | Measured |
| F2 | The opposite check works: in the seven CSV, text and Excel files, every deposit that says UPI, IMPS, NEFT or RTGS carries a payment number, except **one** line of ICICI's 126 | Measured |
| F3 | Headings plus balance read all six banks' CSV, text or Excel files: Axis 134/134, HDFC 210/210, ICICI 430/430, SBI 21/21, Indian Bank 16/16 steps. (`-663` recorded one bad step in SBI's file; this trial did not see it) | Measured |
| F4 | **Canara prints a reversal as a NEGATIVE withdrawal** (2 lines). `parseInrToPaise` drops the sign, so a good file fails at those 2 steps (175/177). With the sign kept, all follow | Measured; `schema.ts` |
| F5 | **ICICI's first date column is "Value Date"**; "Transaction Date" is the next. Canara has both, the other way round. The matcher's window needs the transaction date | Measured |
| F6 | Other real shapes: dates `dd/mm/yyyy`, `dd-mm-yyyy hh:mm:ss` and `dd Mmm yyyy` (`normalizeDate` reads neither of the last two); balances such as `1234.500 CR` (a third decimal, always 0; `parseInrToPaise` refuses it); HDFC pads its 12-digit number to **16 digits with four leading zeros**; SBI breaks a narration over two lines inside a cell | Measured |
| F7 | An Excel date cell must be read from its VALUE. With Excel's default format SheetJS shows 1 February 2026 as `2/1/26`, which `normalizeDate` reads as 2 January | Measured |
| F8 | "The library opened it" is not a test of the kind: SheetJS accepts JPEG-like bytes and returns one row | Measured |
| F9 | **The matcher reads the stored file again**, up to hours later, in another process (`apps/jobs`). A locked file therefore needs its password there too | `matcher-worker.ts`, Phase 2 |
| F10 | The bank the family picks chooses the parser today, and also decides whose warning a later statement clears (`-667` item 2). When the reader no longer needs it, the second use remains | `handlers.ts`; `reconciliation-review-read.ts` `awaitingTranscription` |
| F11 | The family's own bank names are already stored in clear on the claim, one per account; the IFSC is encrypted | `family-banks-read.ts` |
| F12 | The upload stores the file BEFORE it reads it. "Refused, never stored" needs the reverse | `handlers.ts` steps 4 and 5 |
| F13 | Architecture section 5.3 requires that a parser that crashes, hangs or runs out of memory does not take the rest with it, and that each run has limits. A CSV parser needed none of it; an Excel or PDF library fed by strangers does. In a trial, a worker thread contained an endless loop and a memory hog, and the process lived on (not one made of byte arrays: F18) | `architecture.md` 5.3; measured |
| F14 | **The SBI and HDFC PDF samples are not the bank's files.** They were re-printed to remove the password ("Foxit PDF Editor Printer"), and their text comes out as nonsense characters. All 12 samples open without a password. So **no real locked file, and no real SBI or HDFC PDF, has been tried** | Measured |
| F15 | ICICI's PDF has headings on two lines ("Withdrawal" above "Amount (INR)"); a one-line heading search does not find them | Measured |

Found by the validation (2026-12-27):

| # | Fact | Basis |
|---|---|---|
| F16 | **"The one reading in which no number is missing" can choose the WRONG reading.** One odd line (F2's) makes the right reading fail, and the wrong one, every number moved by one line, then fits. Simulated on the samples' real lines, cut into statements of 10 to 80 lines: 6 wrong choices in 6,520, all in ICICI's. Asked of the whole file, that rule would also send ICICI's own PDF to staff for its one odd line | Measured |
| F17 | **What shows the side is a number at the END of a page:** above the first dated line, or below the last. On the four readable PDFs it gave the right side on every page that had one, and never both (Axis: above on 2 of 5 pages; ICICI: below on 29 of 29; Canara: below on 3 of 24; Indian Bank: below on 2 of 3). In the simulation: no wrong choice, about 1 in 10 not decided | Measured |
| F18 | **A worker's memory limit does not count byte arrays.** With `resourceLimits` at 256 MB, a worker took 700 MB of them and was not stopped; a 598 KB made-up PDF unpacked to 565 MB and was read to the end. When the parent asked `worker.getHeapStatistics()` every 50 ms and ended the worker itself, the same PDF was stopped after 0.5 seconds, at 293 MB | Measured, Node 22.22.2 |
| F19 | **The month-first check missed half the cases.** A file of 1 to 12 December printed month first reads as 12 January to 12 December: all past, all within 366 days. Of 132 short statements tried (2 to 12 days, each month), 66 passed. The shorter-span rule (AC5 rule 4) let none through | Computed |
| F20 | **Words such as "refund", "return" or "fee" make today's reader save money in as `reversal` or `charge`, and the matcher takes only `credit`.** A member who writes "fee" in the UPI note would never be confirmed. In HDFC's file 2 deposits with a payment number were typed that way | Measured; `normalize.ts` `deriveEntryType`; `matcher.ts` |
| F21 | **Nothing built can be started with plain `node` today.** Every `@twt` package's `main` is its TypeScript source (`ERR_MODULE_NOT_FOUND` when tried), and the images copy no `node_modules` (`deferred-work.md`, the `sharp` item: "the first Dokploy deploy"). Apps run under `tsx`, tests under vitest. In both, a `.ts` worker that imports another file does not start; a plain `.mjs` worker does | Run |

## Panel questions - ANSWERED: PQ1 A, PQ2 A (`2026-12-27-683`)

Note: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-7-19-words-for-a-refused-or-locked-statement.md` (SENT by BigDev, 2026-12-27, as committed at `81dd98843`; ruled the same day; BigDev read the Hindi, 2026-12-27: *"Hindi is fine"*).
- **PQ1** - what a family reads when its photo or scan is refused.
- **PQ2** - what a family reads when asked for the file's password, and whether being told on that screen that we keep it is enough.

**Both are ruled A** (DR + KB, `2026-12-27-683`): the note's words, exactly, in both languages; a button to call us on the refusal; no tick box on the password screen. ⛔ Copy them from that entry; change nothing, not even punctuation.
Until Task 6 is built, the family's route works as it does today.

## Build decisions - ANSWERED, all as proposed (BigDev, 2026-12-27: DL1 to DL9 `2026-12-27-681`, DL10 `2026-12-27-682`)

| DL | Decision | Why, and the cost |
|---|---|---|
| **DL1** Which bank | The family is asked only when its claim holds accounts at two different banks, and chooses between those two names. With one bank it is not asked. Staff choose the same way. The bank's name as recorded on the claim is stored with the file | One question less for a grieving family, and any bank fits. Cost: if staff typed the bank's name wrongly on the claim, the file carries that name |
| **DL2** A second proof | A deposit inside the drive's days that says UPI, IMPS, NEFT or RTGS must show a payment number. If one does not, the file goes to staff | Without it a file can be "read" with every number lost (F1), and members who paid be offered for rejection. Cost: one odd line sends a good file to staff. Seen once in 126 lines at ICICI, over a much longer period than a drive |
| **DL3** Nonsense text | A PDF whose text comes out as nonsense (F14) is refused like a scan, with the same words | `-678` accepts *"a PDF whose text can be read"*. Cost: a person could have read it on screen. If a real bank's own PDF turns out like this, its families must send Excel or CSV |
| **DL4** Locked files | Nothing is stored until the file opens. Passwords kept for the drive are tried first; only if none fits is the family asked, in the app. **Staff have no password box**: a kept password opens the file for them too; otherwise the family sends the file in the app | Asking for a bank password by phone teaches families to trust a scam. Cost: a family that cannot use the app must get an unlocked file |
| **DL5** When the password goes | Deleted in the same step that marks the drive Verified. If a drive is never Verified: 180 days after it last opened a file, by a daily job | 180 days is how long the files themselves are kept (ADR-0034); after that there is nothing left to open. Cost: database backups hold the encrypted password until they expire |
| **DL6** Libraries | `pdfjs-dist` 6.5.438 (Mozilla) for PDF; SheetJS CE 0.20.3 for Excel, old and new; `officecrypto-tool` 0.0.19 to unlock Excel. Versions pinned exactly | The one set tried; it opened all 12 samples. Cost: SheetJS's fixed versions are not on npm under their own name (0.18.5 there has two known holes): take it from the maker's site, or from the `@e965/xlsx` copy, which is what was tried. `officecrypto-tool` is small and rests on `crypto-js`, no longer maintained |
| **DL7** Limits | The reading runs in its own thread: 10 seconds, 256 MB, two at a time per process. A file that hits a limit is stored and goes to staff | F13. Cost: not the separate service architecture 5.3 names first ("or equivalent"); the thread shares the server's identity. Recorded in ADR-0033, revisited with `7-23` |
| **DL8** Reversals | A negative withdrawal counts as money in for the arithmetic, is saved as `reversal`, and never confirms a member | F4 |
| **DL9** Only paper | The helpline (a) tells the family how to get the file: the bank's app or website, or asking the branch to e-mail it; (b) says any phone may be used to send it; (c) if the family has the file but cannot use the app, staff add it on the Bank statements page, if it is not locked. Staff do **not** type from paper | `-678` item 2 names this cost. Cost: a family whose bank gives only paper has no way through, and its drive stays Closed. The number of such families is not known |
| **DL10** Words in the text | Money in that has a payment number is saved as `credit`, whatever words stand beside it. Only a sign (DL8), or money in WITHOUT a payment number, may be `reversal` or `charge` | F20: otherwise a member who paid is not matched because of a word in the note. Cost: a shop's refund to the family is saved as a deposit too. It can confirm only a member who typed that same number, for the same amount |

**Gate (template section 0): the author's.** Any other new sentence for a family is the Panel's: stop.

## Policy meaning (AI-10-1)

No condition on a member's benefit is added. DL10 changes which bank lines can confirm a member, in the member's favour: *"My payment is counted even if I wrote a word such as 'fee' beside it."* Two conditions on a FILE change. For the family: *"I must send the file my bank gives me; a photo is not taken."* For a member who paid: *"A statement whose payment numbers
the system could not find is never used against me."* **Not checked against the Niyamavali** (Task 0.5; `-678` asks it of this story).

## Acceptance Criteria

**AC1 - What kind of file it is, from its bytes.** One pure function in `packages/bank-parsers`, `statementFileKind(bytes)`: `excel`, `text`, `pdf`, `picture`, `other`. ⛔ Never the browser's type or the file's name.
- `pdf`: `%PDF-` in the first 1,024 bytes. `excel`: a ZIP that holds `xl/workbook`; an OLE file that holds a `Workbook` / `Book` stream or an `EncryptedPackage`; or an HTML table (`<` first, `<table` inside), which some banks call `.xls`.
- `text`: decodes as UTF-8, UTF-16 with a byte-order mark, or latin1, with no control character but tab, CR and LF. `picture`: JPEG, PNG, GIF, WebP, TIFF, BMP, HEIC. `other`: the rest, a Word file included.
- `picture` and `other` are refused: 422 `reconciliation.not_a_statement_file`. Row `7-17` reuses this function.

**AC2 - A PDF that is only a picture, or nonsense (DL3).** Refused with the same code when no page's text has a date AND an amount with two decimals. Counted over all pages, not the first only. A password-locked PDF is asked for its password first.

**AC3 - Getting rows out.** One shape for all kinds: rows of cells, each cell a text, a number or a date.
- **Excel:** a date cell from its value, never its shown text (F7; respect the 1904 date setting). A number cell to paise exactly: refuse one more than a hundredth of a paisa away from a whole paisa. Formulas are never worked out: the saved value is used.
  More than one sheet with headings and lines: not proved.
- **Text:** comma, tab, semicolon and pipe are each tried; the one that gives a heading row wins. The 5 MB, 100,000 row and 64 KB cell caps stand.
- **PDF:** words are placed by position. Each word goes to the column whose heading it lies under; repeated headings and page footers are dropped. Headings may take two lines (F15).
- **A PDF line's wrapped text may stand above or below its date (F1).** The WHOLE file has one side, and only this shows it (F16, F17): a payment number, in the text columns, between the headings and a page's FIRST dated line (above),
  or between a page's LAST dated line and its footer or totals (below). Every page is asked. All that answer must agree. No page answers, or two disagree: not proved (`ambiguous`), when any payment number stands off its dated line.
  ⛔ A deposit without a number plays no part in choosing the side; DL2's rule is asked afterwards. ⛔ Never "the nearest line": it can put one member's number on another member's amount.
  Cost: a one-page PDF whose end line has no number goes to staff (about 1 in 10 in the simulation). Only PDFs with text off the dated line are affected.
- ⛔ **SUPERSEDED in part 2026-12-27 (`2026-12-27-689`; `-686` item 1 and `-687` with it).** A side is shown ONLY by a wrapped text that repeats the number of its own line's reference column, on one side alone. The ends of pages and the spacing of lines choose nothing: without that proof a PDF with a number off its line goes to staff. The bullet above about page ends no longer holds. **And (dated line):** a wrapped number is taken only when it is the number in the same payment's reference column.

**AC4 - Finding the columns.** By heading, anywhere in the first 200 rows (real files have 0 to 26 rows above it). Needed: a date, a balance, and either two amount columns or one amount with Dr/Cr.
- Transaction / txn / tran / posting date before a plain "Date"; "Value Date" only when it is the only one (F5).
- Two columns that both claim one role, for amounts or balance: not proved.

**AC5 - The proof.** A file is read only when ALL hold; otherwise it goes to staff with a reason code (for the log and the audit line: `no_headings`, `line_unread`, `balance`, `dates`, `payment_number`, `limits`, `ambiguous`):
1. every balance follows from the one before it, in one direction through the whole file. Signs are kept: a negative withdrawal is money in, a negative deposit money out, a `Dr` balance is below zero;
2. where the file prints an opening or a closing balance, the first and the last line follow from it;
3. no line below the headings has an amount and was skipped, except a totals line (no date, and its amounts are the columns' sums) and an opening or closing balance;
4. all dates lie within 366 days, and none is after the Indian day the file was added. The day is passed IN, so that the matcher's later reading gives the same answer: it is the upload event's `occurred_at`, which `StatementUpload` does not carry today.
   **Month first (F19):** when every date written as text can also be read month first, and that reading spans FEWER days, the file is not proved (`dates`). Excel date cells are exempt: they are read from their value;
5. DL2's rule, for deposits dated inside the drive's days. The window is `resolveAlertLiveWindow` **with `windowDays: CYCLE_WINDOW_DAYS`**, as the matcher asks it.
- A file with ONE line has no second balance: only its headings, and rule 2 if it can, are checked (`-663`, unchanged).
- ⛔ The upload and the matcher call the SAME function with the same inputs.

**AC6 - The payment number.** Looked for in the reference column first, then in the narration after the channel word, with line breaks inside a cell taken out.
- Accepted: 12 digits; 22 letters and digits; and 16 digits that start with `0000`, saved as the last 12 (F6).
- **16 letters and digits (NEFT):** counts as "a number is there" for DL2, and the line is saved with NO number. Row `7-24` makes it usable; keep the pattern in one constant for it. ⚠ `7-24` must not take HDFC's padded 16 digits for a NEFT number.
- **Order:** a number in the reference column wins. Else the number standing right after the channel word. Else the only number in the text. Two different numbers left after that: that line is saved with NO number. It makes the file not proved
  (`payment_number`) only when it is a deposit inside the drive's days, as in AC5 rule 5. ⛔ Not for the whole file: ICICI's sample has 10 such lines in 431, nine of them withdrawals. ⛔ A 12-digit number that starts `91` and then 6 to 9 is a mobile number unless it stands in the reference column or right after the channel word.
- **Amended 2026-12-27 (second review).** A mobile right after the channel word, with another usable number on the line, leaves the line with no number.
- **Amended 2026-12-27 (`2026-12-27-686` item 3).** A number in the reference column and a DIFFERENT one right after the channel word leave the line with no number; AC5 rule 5 then applies.
- **The line's type (DL10):** money in with a payment number, or with a 16-character one, is `credit`; the words "fee", "refund", "return" do not change it.
- `sender_vpa` and `sender_name` as today.

**AC7 - The bank (DL1).** The upload names a bank only if it must.
- `GET /member/nominee-console` gains `banks`: the different bank names of the claim's accounts (compared without case or extra spaces). The app asks only when there are two or more, with the existing question.
- The request's `bank_code` becomes an optional `bank_name`. Given: it must be one of the claim's, else 400. Missing with exactly one: the server fills it. Missing with several: 400 `reconciliation.bank_required`.
- The events' `bankCode`, `bank_statement_entries.bank_code` and the canonical row take the recorded name (text, 1 to 100 characters). Old values stay valid. The claim always has an account by the time its drive exists: prove it, or store `unknown` and treat it as no bank.
- `-667` item 2 stands, on the new names. `unknown_bank` is never raised again; the enum value stays for old events.

**AC8 - The upload, in this order:** size and emptiness; safety scan; kind (AC1); open and read, in the limited thread (AC10); refuse, or ask for a password; only then store; then the lock, the settled check, the event, the password, as one transaction.
- Refused or still locked: nothing stored, **no event, no request to staff**, one audit line with the reason code, never the file's name.
- Not proved: stored, `parsed: false`, request raised, as today. Read: as today. `parser_version` comes from the reader (`table@1`); `toSummary` hard-codes `{bank}@1` today.
- Heading rows, footers, totals and opening balances are not "rejected rows": the family's success line counts those as "set aside for a closer look".

**AC9 - The password (DL4, DL5).**
- It travels as a form field, **sent before the file** (the multipart reader sees only fields that come before it). ⛔ Never in the address, the app's saved draft, a log, an event, an audit line or an error text. 1 to 128 characters, used exactly as typed.
- Locked and nothing opens it: 422 `reconciliation.password_needed`; a password given but wrong: 422 `reconciliation.password_wrong`. The app keeps the picked file in memory and sends it again. A PDF with only an owner's lock opens without one: do not ask.
- Kept passwords are tried first, newest first. A new one is saved only when no kept one opened the file AND the upload is committed.
- Staff: a password field is refused (400). A locked file no kept password opens: 422 `reconciliation.file_locked`.
- **The matcher** loads and decrypts the drive's passwords only when a file turns out to be locked. None opens it: a `parse` failure, as today. The key service being down is NOT the file's failure: alarm, record nothing, try at the next run (as an open breaker is treated).
- Deleted for each pool settled, **in `settleCycleIfReconciled`'s own transaction**. A daily job deletes any whose `last_used_at` is over 180 days old.

**AC10 - The limited thread (DL7).** One runner used by both processes: starts a `worker_threads` Worker, passes the bytes, gets plain data back, ends it at 10 seconds or 256 MB. ⛔ `resourceLimits` alone does not hold the 256 MB (F18): the parent also asks `worker.getHeapStatistics()` every 50 ms, adds `external_memory` and `used_heap_size`, and ends the worker above 256 MB. At most two at once per process; others wait, and waiting counts toward a 30-second cap (then 503, nothing stored).
- **The worker is a plain `.mjs` file that imports only the libraries** (F21): bytes in; rows of cells out (for text, one set of rows per separator tried), or placed words for a PDF. Kind, headings, proof and number are our own TypeScript and run outside it, on what comes back. What comes back is bounded too: 100,000 rows, 64 KB a cell.
- Before opening a ZIP (its listed sizes are the sender's claim; the memory stop is the real guard): refuse one whose listed contents exceed 100 MB unpacked, or more than 1,000 entries. PDF: at most 300 pages. PDF.js gets no script evaluation, no fonts from the system, no address to fetch.
- A crash, a hang or no memory gives `limits`: the file is stored and goes to staff; the server goes on.
- ⛔ No reading while `lockPaymentDecisions` is held.

**AC11 - The table.** `statement_file_passwords`, migration written by hand: `password_id`, `pariwar_id`, `pool_id`, `password_ciphertext` (`piiColumn(1, 'statement_password')`), `created_at`, `last_used_at`. RLS on and FORCED. `twt_app`: SELECT, INSERT, DELETE, and
UPDATE of `last_used_at` only. No foreign key, as on `bank_statement_entries`. The field class is declared once in `field-classes.ts`. A policy-regression spec covers the four RLS cases and the column grant.

**AC12 - The family's app (words: `2026-12-27-683`).** The picker offers Excel, CSV, text and PDF. ⚠ Phones label files badly: the picker helps, the server decides. The refusal shows the ruled words, a "choose another file" button and the existing call button; `other` (a Word file) shows the same words, because a new sentence would be the Panel's. The password step: ruled words, one field
(hidden, can be shown), wrong-password line; announced to a screen reader; focus goes to the field. `parse-failure` and its words stay as they are for a real bank file. The five-bank buttons go.

**AC13 - The staff page.** Takes the same files; `.csv`-only check and wording go; the bank choice follows AC7 and is not shown when there is one bank. Own staff words for: not a statement file, locked, not proved ("It now waits to be read by hand"). BigDev approves them. `bankNames` stays only to show old codes, there and on the review page.

**AC14 - What goes.** The five parsers, their golden files (250 pairs), `bank-allowlist.yaml`, its loader and test, `registry.ts`, `UnsupportedBankError`, `RECONCILIATION_PARIWAR_SLUG` in both apps. In their place:
- **made-up** fixtures in the real shapes: each layout of F3 to F7 and F15, each as file and expected rows; every proof rule has one file that fails it alone;
- `docs`: the bank-parsers README rewritten. `scripts/governance-boundary` and `capability-bar` mention the allowlist only in comments: check, do not guess.

**AC15 - End to end, live database, real routes, real matcher.** The "Done when" line, plus:
- the matcher, in a fresh process, confirms from a locked file; after settling the password row is gone and the file cannot be opened;
- the same payment sent as CSV and as PDF gives the same date, amount and number for every line;
- a picture, a scan, a Word file: refused for staff and family, storage empty, no event;
- another Pariwar's or another drive's kept password is never tried;
- a drive that settles while a locked file is on its way: 404, no file, no password left;
- a search of every log line, audit row and event of the run for the password finds nothing.
- Mutations, each must go **red**: DL2's rule removed; the sign dropped; "Value Date" preferred; wrapped text put on the nearest line; the store moved before the refusal; the delete removed from settling; the matcher not given passwords; the month-first check removed (use a file of 1 to 12 December: an early-January one is caught by the "not after today" half); the side of a PDF's text chosen by missing numbers (F16's case);
  the parent's memory stop removed (a small PDF that unpacks to 600 MB); DL10's rule removed (a member whose UPI note says "fee" must be confirmed).

**AC16 - Records.** ADR-0033: addendum (reading by headings, the libraries, the thread, 50 golden files per bank replaced). ADR-0032: `bank_code` is a name; a word no longer sets the type of money in that has a number (DL10), a stated exception to its note on `reversal` (`-682`, dated lines). ADR-0034: the password's life. ADR-0035: the second proof. Row 81 (h) gets its MET line **at landing**. Story 7.17 is validated again after this lands.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; diff `89b0e0fbd..origin/main` over "Files to change"; re-read what moved.
  - [x] 0.2 BigDev answered DL1 to DL9: `2026-12-27-681`, no AC changed. Committed alone, 34bf85205.
  - [x] 0.3 The Panel ruled, relayed by BigDev 2026-12-27: `2026-12-27-683`, committed alone. Task 6 may be built.
  - [x] 0.4 BigDev can get them (2026-12-27); not received yet: the ORIGINAL locked SBI and HDFC files, Excel and PDF, with their passwords typed by BigDev on this machine, never in chat (F14). Without them: go on, and record "locked files: made-up only".
  - [x] 0.5 Check the three Policy meaning sentences against the Niyamavali; record the result either way.
  - [x] 0.6 Baseline: run the specs under "Tests that will feel this" before the first change.
  - [x] 0.7 BigDev answered DL10, as proposed: `2026-12-27-682`, committed alone.
- [x] **Task 1 - The reader, pure** (AC1 to AC6): kind, rows, headings, proof, number. Fixtures first. Then run it on the real samples (counts only) and record the numbers beside F1 to F3 and F17.
- [x] **Task 2 - The limited thread** (AC10), started from both apps under `tsx` (how they run today) and under vitest. ⛔ Do not claim the built output: `node dist/...` starts for no app yet (F21). Make the build copy the `.mjs` into `dist` beside its caller, and add one line to that
  `deferred-work.md` item: the images must also carry this worker, PDF.js, SheetJS and `officecrypto-tool`.
- [x] **Task 3 - Table, encryption, deletion** (AC9, AC11): migration, schema, policy, write / read / delete, the settle step, the daily job.
- [x] **Task 4 - The upload and the matcher** (AC5, AC7 to AC9): both call the one reader. Contracts, events, domain, api-client.
- [x] **Task 5 - The staff page** (AC13) and staff refusals.
- [x] **Task 6 - The family's app and refusals** (AC7, AC12). Copy in both languages exactly as ruled (`2026-12-27-683`), with a test that compares it. Then the emulator pass, Hindi and English.
- [x] **Task 7 - Remove the old parsers** (AC14). Last of the code, so that each step before it can be compared.
- [x] **Task 8 - End to end** (AC15), every mutation run and recorded. Browser pass on the staff page.
- [x] **Task 9 - The helpline** (DL9; ⚠ the ruled words promise *"We will help you get the file"*, so this lands with Task 6, not after it): a short page in `docs/runbooks/` with what to say to a family that has only paper; linked from Row 81 (h).
- [x] **Task 10 - Records** (AC16), then **full checks**: `pnpm turbo run lint test typecheck`, the root gates, `ci:local` on :5433, before a PR.

### Review Findings

2026-12-27 — Full three-layer code review of `89b0e0fbd...df5a58392`. The open items below need engineering fixes under the existing decisions. The review found no new question for the Trustee Panel.

- [x] [Review][Patch] **Blocker · The pinned Node version can crash the API and jobs during a read.** The memory timer calls `Worker.getHeapStatistics()`, added in Node 22.16. CI and the declared minimum use 22.12.0. PDF.js also requires a newer runtime. Align the runtime and CI pins and retain the external-memory monitor. [`packages/bank-parsers/src/open-file.ts:135`, `.github/workflows/ci.yml:161`] — **Fixed:** CI, `.nvmrc`, `engines` and the four images name one version, 22.22.2 (22.16 is the least); `ci-wiring` keeps them together. On an older Node the reader refuses to start instead of ending the server.
- [x] [Review][Patch] **Blocker · The production jobs login cannot use the password table.** Migration 0261 grants the app role only. In a fresh PostgreSQL 16 database, a BYPASSRLS login inheriting `twt_service` had no SELECT, DELETE or UPDATE permission on `last_used_at`. Even a drive with unlocked files can fail to settle because settling deletes from the table. Grant the required operations and test under both roles. Exercise the expected schema and column grants in the migration test. [`packages/domain/migrations/0261_statement-file-passwords.sql:22`, `packages/domain/src/alert/settle.ts:120`] — **Fixed:** `twt_service` has SELECT, DELETE and UPDATE of `last_used_at` (0261, not landed yet, changed in place); tested as a BYPASSRLS login that holds only that role, in the policy spec and in the sweep.
- [x] [Review][Patch] **High · A password can expire between opening and filing a locked statement.** A zero-row refresh still allows a parsed upload to commit. Two new uploads with the same newly typed password can also insert duplicate rows. Serialize or reconcile the password write with expiry and concurrent uploads, and exercise those races with two connections. [`apps/api/src/modules/reconciliation/handlers.ts:329`, `packages/domain/src/reconciliation/statement-passwords.ts:63`] — **Fixed:** A lock per drive around keeping a password; one that was deleted since is kept again; both races run over real HTTP with two connections.
- [x] [Review][Patch] **High · A locked file can reach storage before its password has opened it.** The second worker's timeout or crash becomes `not_proved` with a null password, even when the worker never unlocked the file. An extraction limit after a successful unlock also loses the password index. Distinguish unlock from extraction and preserve the successful index. [`packages/bank-parsers/src/read-file.ts:41`, `packages/bank-parsers/src/open-file.worker.mjs:179`] — **Fixed:** The thread says when the lock is open. A limit before that is a new answer, `not_opened`: 503, nothing stored, no password called wrong. After it the password is kept.
- [x] [Review][Patch] **High · Pending uploads can fail after the parser rollout.** The matcher discards the version persisted on the upload event. A previously accepted SBI fixture with repeated rows now fails balance proof. Preserve version-aware replay or define and test a transition for pending legacy uploads. [`packages/domain/src/reconciliation/matcher-reads.ts:120`, `apps/jobs/src/matcher/matcher-worker.ts:312`] — **Fixed:** A transition, defined in ADR-0033 and tested: today's reader decides. A file that does not prove itself is recorded as a failure for staff, the run goes on, and the file sent again is read.
- [x] [Review][Patch] **High · A heading-less PDF can invert deposits and withdrawals.** The first column assignment that balances wins even when the other assignment also works in the opposite order. A signed fixture with three deposits and a negative withdrawal reproduced the inversion. Require exactly one assignment under decision `-684(c)`. [`packages/bank-parsers/src/pdf-without-headings.ts:57`] — **Fixed:** Both ways follow: `ambiguous`.
- [x] [Review][Patch] **High · A repeated heading on the same PDF page drops earlier payments.** A two-payment fixture with the same header twice returned only the second payment, with zero rejected rows. Retain both sections or send the page for review when the table is ambiguous. [`packages/bank-parsers/src/pdf-rows.ts:199`] — **Fixed:** Both parts are read. A payment above the headings of a LATER page: `ambiguous`.
- [x] [Review][Patch] **High · Competing PDF wrap evidence can attach text to the wrong payment.** A reference echo overrides conflicting page-end evidence, and some off-date lines are assigned by nearest Y. Keep printed references attached to their dated row and require unambiguous ownership of wrapped references. [`packages/bank-parsers/src/pdf-rows.ts:281`, `packages/bank-parsers/src/pdf-rows.ts:321`, `packages/bank-parsers/src/pdf-rows.ts:347`] — **Fixed:** A page end that says the opposite is refused, unless its number is the reference of the payment on the other page; a text that touches two lines belongs to neither; a whole reference on the payment's own line stays alone.
- [x] [Review][Patch] **High · Competing payment numbers can confirm the first candidate.** Multiple distinct references at the same priority and multiple channel-adjacent numbers return whichever the loop sees first. Apply AC6's precedence and treat unresolved ties as ambiguous. [`packages/bank-parsers/src/payment-number.ts:44`, `packages/bank-parsers/src/payment-number.ts:54`, `packages/bank-parsers/src/payment-number.ts:84`] — **Fixed:** Two different numbers of one rank are `two`, a NEFT number among them; an address is no number.
- [x] [Review][Patch] **High · Undated amounts can disappear from a proved statement.** Swapped debit and credit totals pass because the code checks membership in a shared set of absolute sums. A blank line and three short labels can also hide the remainder of the file, including a malformed payment. Verify signed sums by column and require evidence that a following block is a separate table. [`packages/bank-parsers/src/prove.ts:80`, `packages/bank-parsers/src/prove.ts:197`] — **Fixed:** Sums by column, with their sign. Another table must show money headings of its own over every amount, name no channel and no number, and it ends at the next blank line.
- [x] [Review][Patch] **High · Printed balance endpoints can go unchecked.** A single transaction with no running balance skips endpoint arithmetic, integer text balances are missed, and one matching endpoint masks a conflicting one. Check all printable endpoints and reconcile a one-row statement against them whenever the evidence permits. [`packages/bank-parsers/src/prove.ts:89`, `packages/bank-parsers/src/prove.ts:119`] — **Fixed:** Every printed balance must be one of the file's; whole numbers count; one line without a balance is checked against the two printed ones.
- [x] [Review][Patch] **High · A payment memo can turn the payment into an opening-balance row.** A dated, numbered UPI credit containing “Opening Balance” was discarded when the credit equalled its running balance. Only standalone balance rows should take the exception. [`packages/bank-parsers/src/prove.ts:184`] — **Fixed:** Only a row that says nothing else is a balance row, and payments' own rows are no source of printed balances.
- [x] [Review][Patch] **High · PDF proof can stall the parent process after its worker exits.** Column inference and text assignment perform repeated scans over the worker's returned words on the API or jobs thread. Bound the work for large statements and preserve isolation and the deadline through reconstruction. [`packages/bank-parsers/src/read-file.ts:50`, `packages/bank-parsers/src/pdf-rows.ts:125`, `packages/bank-parsers/src/pdf-rows.ts:281`] — **Fixed:** 5,000 words a page, 200,000 a file, 2 million cells, 20 million letters; the work grows with the size of the file; it ends after 2 seconds (`limits`). ⚠ It still runs on the server's thread, as AC10 asks.
- [x] [Review][Patch] **High · The nominee console can fail during client rollout or cache hydration.** The old strict response rejects the new `banks` field, the API rejects the old `bank_code` upload query, and a new client can hydrate a cached response without `banks` and dereference it. Provide a compatible wire transition and handle cached responses from the previous build. [`packages/contracts/src/nominee-console/nominee-console.ts:73`, `apps/api/src/modules/reconciliation/routes.ts:56`, `apps/mobile/components/nominee-console/upload-view.ts:107`] — **Fixed:** The app asks for `banks` (`?with=banks`), an older one gets the old answer; its `bank_code` is taken; an old answer on the phone shows the console, and the list is fetched again when the server must know.
- [x] [Review][Patch] **Medium · Conflicting direction markers produce a proved payment.** An Amount marked `Cr` and a direction cell marked `Dr` can produce a debit, including on a one-line statement. Treat contradictory signs as unreadable. [`packages/bank-parsers/src/prove.ts:58`] — **Fixed:** `line_unread`.
- [x] [Review][Patch] **Medium · A sheet with malformed dates can hide a second table.** A second worksheet with recognized headings and a payment is ignored when the payment date cannot parse. Identify candidate payment sheets before validating their dates. [`packages/bank-parsers/src/read-file.ts:79`] — **Fixed:** A sheet with money below its headings counts.
- [x] [Review][Patch] **Medium · An SVG picture can be stored and sent to staff.** The kind check recognizes raster formats, then treats ordinary SVG as text. Refuse vector pictures at classification while preserving support for HTML tables exported as Excel. [`packages/bank-parsers/src/kind.ts:63`] — **Fixed:** Refused, PostScript too; an HTML table with a drawn logo stays Excel.
- [x] [Review][Patch] **Medium · A bank name cannot clear the same bank's legacy warning.** Normalizing case and spaces leaves codes such as `sbi` unequal to their recorded names. Match legacy codes deliberately and preserve historical event values. [`packages/domain/src/reconciliation/reconciliation-review-read.ts:1064`] — **Fixed:** The five old codes stand for their banks when EVENTS are compared. Events are unchanged.
- [x] [Review][Patch] **Medium · Audit rows cannot identify the refusal or proof result.** The bounded reason code is only in the auth audit context, which production hashes. Persist the controlled reason and include it in structured logging without statement or password contents. [`apps/api/src/modules/reconciliation/handlers.ts:288`, `apps/api/src/modules/reconciliation/handlers.ts:362`, `apps/api/src/audit/audit-log-sink.ts:123`] — **Fixed:** The code stands in `resource_locator` (`statement-pool:<id>:<code>`) and in one log line.
- [x] [Review][Patch] **Medium · A staff password field can pass silently.** An explicitly empty field becomes absent, and a field after the file is missed. Check staff field presence throughout the multipart request and preserve the family's field ordering. [`apps/api/src/modules/reconciliation/handlers.ts:133`, `apps/api/src/modules/reconciliation/handlers.ts:214`] — **Fixed:** The body is read to its end; for staff the field is refused wherever it stands, also empty.
- [x] [Review][Patch] **Medium · The phone can lose a picked statement before the password prompt.** The app holds bytes after the first upload returns. If Android evicts the picker copy during that wait, the password screen cannot resend it. Retain the bounded file earlier or recover by returning to the picker when the copy is gone. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:155`] — **Fixed:** The bytes are held before the first request (up to 5 MB); when the file is gone all the same, the app goes back to choosing.
- [x] [Review][Patch] **Medium · Staff can confirm one bank and file under a different bank after a claim edit.** The form names the only bank, then submits no expectation. If the claim changes before the write or step-up retry, the server can file the old selection under the new bank. Bind the write to the confirmed bank without requiring another choice. [`apps/admin/src/modules/bank-statements/StatementDrivesList.tsx:120`, `apps/admin/src/modules/bank-statements/StatementDrivesList.tsx:207`] — **Fixed:** The confirmed bank is sent, also when it is the only one.
- [x] [Review][Defer] **A failed fallback append can orphan a stored statement.** The fallback append is outside the blob cleanup block. [`apps/api/src/modules/reconciliation/handlers.ts:379`] — deferred, pre-existing.
- [x] [Review][Defer] **An upload success audit can precede a rolled-back change.** The detached sink writes independently of the scope transaction. [`apps/api/src/audit/audit-log-sink.ts:133`] — deferred, pre-existing.
- [x] [Review][Defer] **The upload progressbar has no announced value.** The progress region predates 7.19. An announced indeterminate status would avoid implying a measured value. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:375`] — deferred, pre-existing.

**Load-bearing invariants.** State guards and tenant ownership are exercised by the settled-during-upload test and the other-drive password tests. Event correlation, field-picking, historical snapshots, and validating a bank against the loaded claim are covered by construction. The story records its policy meaning and the scope of the 7.25 launch dependency. The gaps above cover password concurrency, database privileges, old warning counts, audit attribution and semantic accessibility. The password sweep documents its cross-tenant discovery, IDs-only result and scoped deletes. Add its re-examination trigger alongside the service-role SQL and test.

**Triage.** 22 patches, three pre-existing deferrals and four dismissals. The two-decimal PDF recognition threshold and DL10's treatment of words were explicitly approved. Plain text is an accepted kind under AC1. The handoff of unproved locked files is already tracked for 7.17. Story 7.25 remains the recorded launch dependency for app entry and handover step-up.

**Review verification.** All 159 reader tests passed serially on Node 22.22.2. The first run on Node 26.6.0 passed 158 and timed out in the memory-limit test. On fresh PostgreSQL 16, all 39 API, 28 domain and one jobs integration tests passed with the test login. A separate production-shaped jobs login had none of the required password table privileges. All 55 targeted mobile, 37 admin and three copy tests passed. The full CI suite and a new device walkthrough were outside this review run.

### Review Findings (second pass)

2026-12-27 - Second three-layer review, of the whole branch `89b0e0fbd...660f0522e`, in three parts (reader; server and database; app and staff page), nine reviewers, none failed. No finding is a Trustee Panel question. Made-up data only; no test suite, build, database or device was run.

- [x] [Review][Patch] **High - A PDF's side is chosen from one end sign, and a wrong sign gives each member another's number.** A footer number under the last line, or a text split over a page break, is the only "below" sign; the file reads as `read` with every number moved by one payment (reproduced). AC3 as written allows it. [`packages/bank-parsers/src/pdf-rows.ts:359`] **BigDev, 2026-12-27: A** - keep reading such PDFs, but accept a side only when each wrapped number also sits clearly nearer the payment it is given to; nearness only refuses, it never assigns. A footer number or a page break must not choose the side alone. Re-run the real samples, counts only. AC3 is amended with it.
- [x] [Review][Patch] **Medium - The upload holds a database connection while it waits for a reader thread and reads.** 2 threads, up to about 30 s, a pool of 10: about ten slow uploads stall every other API request. [`apps/api/src/modules/reconciliation/routes.ts:125`] **BigDev, 2026-12-27: A** - read the file outside the database transaction; rework the upload handler and its race tests.
- [x] [Review][Patch] **Low - A reference column wins over a different number beside the channel word.** As AC6 says; a bank whose "Txn ID" column holds 12 digits would have every number wrong. [`packages/bank-parsers/src/payment-number.ts:103`] **BigDev, 2026-12-27: A** - two different numbers give the line none, so a deposit inside the drive's days sends the file to staff. AC6 is amended with it.
- [x] [Review][Patch] **Low - The helpline runbook names no channel on which a family's statement reaches staff, and no deletion of the helpline's copy.** [`docs/runbooks/helpline-bank-statement-files.md:25`] **BigDev, 2026-12-27: A** - a family's statement reaches the helpline only at an official Trust address, never a personal phone; the copy is deleted once it is added. That address does not exist yet: record it as a go-live need.

- [x] [Review][Patch] **High - A number broken over two lines is invisible to the side check, and with no side chosen the text BELOW is still attached.** Every number moves to the payment before it (reproduced). Without a broken number, names, addresses and type words still come from the next payment. [`packages/bank-parsers/src/pdf-rows.ts:310`, `:373`, `:402`, `:419`]
- [x] [Review][Patch] **High - Payments above the first recognised headings are dropped unchecked.** Page 1 unrecognised, page 2 recognised: read with 4 of 8 (reproduced). The first review's "repeated heading" fix covers later pages only. A dated row above a CSV or Excel heading is dropped the same way. [`packages/bank-parsers/src/pdf-rows.ts:239`]
- [x] [Review][Patch] **High - A PDF whose dates are written `01/Dec/2026`, `01.Dec.2026` or `01Dec2026` is refused as a scan.** Nothing stored, no request to staff; the same dates read in CSV. `endOfPageHead` also misses dates written with spaces. [`packages/bank-parsers/src/pdf-rows.ts:28`, `:199`]
- [x] [Review][Patch] **Medium - A second sheet or HTML table with payments but no headings is ignored, and the file reads.** (reproduced) [`packages/bank-parsers/src/read-file.ts:97`]
- [x] [Review][Patch] **Medium - Any unexpected reader error counts as "not tried".** The matcher retries for ever and never records a failure, so staff cannot set the file aside and the drive cannot settle. The upload answers 503 for ever, logged as a password problem. One password row that cannot be decrypted does this to every locked file of its drive. [`apps/jobs/src/matcher/matcher-worker.ts:310`, `apps/api/src/modules/reconciliation/handlers.ts:412`, `packages/domain/src/reconciliation/statement-passwords.ts:67`]
- [x] [Review][Patch] **Medium - The matcher records `not_opened` as the file's failure.** Two loaded days let staff set aside a good locked file, which cannot be undone. [`apps/jobs/src/matcher/matcher-worker.ts:329`]
- [x] [Review][Patch] **Medium - A 16-character id discards the UPI number on the same line, and the file still passes.** The member appears not to have paid. [`packages/bank-parsers/src/payment-number.ts:49`, `:103`]
- [x] [Review][Patch] **Medium - The password screen has no bank question.** If the claim's banks change while a locked file waits, every retry fails; a first `bank_required` also says "try again" rather than showing the way. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:174`, `:252`]
- [x] [Review][Patch] **Medium - "Choose a file to share" on the refusal screen opens no file window.** It only removes the explanation and shows the same button. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:299`]
- [x] [Review][Patch] **Medium - A screen reader is not told that the password is kept (family 13(d)).** Only the title is announced before focus goes to the field. The "file gone" and "which bank" recoveries are silent too. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:105`]
- [x] [Review][Patch] **Low - A payer's mobile right after the channel word beats the real number beside it.** [`packages/bank-parsers/src/payment-number.ts:65`]
- [x] [Review][Patch] **Low - A balance chain that runs against the dates is accepted**, so swapped amount columns would go unnoticed. [`packages/bank-parsers/src/prove.ts:199`]
- [x] [Review][Patch] **Low - A dated row whose amount slipped out of its columns is set aside and the file reads (AC5 rule 3).** [`packages/bank-parsers/src/prove.ts:270`]
- [x] [Review][Patch] **Low - The 2-second bound has two holes:** opening x closing balances are compared pair by pair, and `rowsWithoutHeadings` gets no `inTime`. [`packages/bank-parsers/src/prove.ts:192`, `packages/bank-parsers/src/pdf-rows.ts:258`]
- [x] [Review][Patch] **Low - A PDF without headings can drop a last payment alone on the last page when its amount has no decimals (`-684` (b)).** [`packages/bank-parsers/src/pdf-without-headings.ts:114`]
- [x] [Review][Patch] **Low - An app or admin page from before 7.19 reads a successful upload as a failure**, so the file is sent again. The first review's "rollout" fix does not cover the upload answer. No such build is in the field. [`apps/api/src/modules/reconciliation/handlers.ts:123`]
- [x] [Review][Patch] **Low - A corrected bank name leaves the trustee's "awaiting transcription" warning on.** [`packages/domain/src/reconciliation/reconciliation-review-read.ts:1065`]
- [x] [Review][Patch] **Low - When writing the held file back fails, the app keeps the missing original**, so the password screen can never send, and a partial copy stays on the phone. [`apps/mobile/lib/held-file.ts:30`]
- [x] [Review][Patch] **Low - After a wrong password the masked text stays in the field**, so typing again appends to it. Not checked on a device. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:168`]
- [x] [Review][Patch] **Low - The staff list shows "unknown" as a bank name.** [`apps/admin/src/modules/bank-statements/StatementDrivesList.tsx:427`]
- [x] [Review][Patch] **Low - The phone's file window leaves out `.tsv`, `application/csv` and `text/x-csv`.** [`apps/mobile/components/nominee-console/upload-view.ts:122`]
- [x] [Review][Patch] **Low - Two runbooks are wrong:** staff CAN add a locked file when the drive's kept password opens it (DL4); the reconciliation runbook still describes the five-bank parsers. [`docs/runbooks/helpline-bank-statement-files.md:26`, `docs/runbooks/reconciliation-manual-intervention.md:13`]
- [x] [Review][Patch] **Low - The test of the ruled words reads `.decision-log.md`, and a text-only push does not run it.** [`scripts/ci-text-only.sh`, `packages/i18n/tests/statement-refusal-copy.test.ts:11`]
- [x] [Review][Patch] **Low - Comments that are not true:** the jobs side writes no key-audit line for a password decryption; contracts still calls `BankCodeSchema` kept in step with a removed domain type; Row 26's trigger is missing beside the grants in 0261 and in the sweep test. [`packages/domain/src/reconciliation/statement-passwords.ts`, `packages/contracts/src/index.ts:185`, `packages/domain/migrations/0261_statement-file-passwords.sql`]
- [x] [Review][Patch] **Low - Test gaps:** the two-column Cr/Dr contradiction; the 1,000-entry ZIP cap; the word and letter caps; another drive of the SAME Pariwar at the matcher (AC15 - today's test uses two Pariwars); nothing pins `?with=banks` or `bank_name` on the client; the "file cannot be opened" check passes no password. [`packages/bank-parsers/tests/`, `apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts:265`]

- [x] [Review][Defer] **The handover step-up lasts 5 minutes, less than finding a bank's password can take.** Extends 7.19-D2 (row 7-25). [`apps/api/src/config.ts:428`] - deferred, pre-existing.
- [x] [Review][Defer] **The picker's copy of the statement stays in the app's cache.** [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:189`] - deferred, pre-existing.
- [x] [Review][Defer] **A multipart upload has no timeout on Android.** [`packages/api-client/src/index.ts`] - deferred, pre-existing.
- [x] [Review][Defer] **"Resume failed" says the family can start again and offers only the helpline.** [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:463`] - deferred, pre-existing.

**Triage.** 4 decisions (all answered A by BigDev the same day, now patches), 25 more patches - 29 patches in all, 4 pre-existing deferrals, 8 dismissed: no payment line read before the printed balances are asked (the upload sends it to staff); a one-line file without a balance (AC5 allows it); a form feed or Ctrl-Z refused (AC1 says so); Excel's default password (not verified); a second file part called "too large" (no client sends one); the orphaned blob (already deferred above); an older app with two banks (no such build is in the field); the wording when the picked file is gone (a new sentence would be the Panel's).

**Outcome (2026-12-27): all 29 patches applied** (`47c5e04d5` the reader, `cac7bed85` the server, `43eee6722` the app, staff page, runbooks and CI). Each part's targeted tests, lint and typecheck passed. Of the new reader
tests, 20 were red on the old reader; the rest guard rules that already existed and were not mutated. Two server rules were broken on purpose and their tests went red (a password kept for the next drive; reading inside a
transaction). Full `ci:local` on a fresh PostgreSQL 16.16: every job passed, the live-database one too, except `test (unit)`: six reader tests timed out or passed their speed limit at a machine load of about 30. The worst-case
shapes are as fast on the new reader as on the old (about 340 and 430 ms), and the unit tests, re-run with `--continue` at two at a time, passed 39 of 39.

**Still open (the row stays `in-progress`):**
- ✅ **ICICI's PDF** (answered, `2026-12-27-687`, `55aae6178`): read again. All 16 samples come out as before the second review; 236 reader tests pass.
- **The four locked originals** are not re-run since these fixes: they need BigDev's passwords.
- ✅ **The staff word** (answered, `2026-12-27-688`): "Bank not entered" ("Bank not recorded" was not OK).
- **Numbers alone** (BigDev asked, `-688`): not matched. Row `7-17` also takes an imported list of date, amount and number, checked by a second person.


### Review Findings (review of the fixes)

2026-12-27 - Three reviewers on the fix diff `b61d2dafc..997475384` (code and tests only). None failed. The reader findings were reproduced on made-up data. No Trustee Panel question.

- [x] [Review][Decision] **High - The `-687` exception reads some files wrongly.** Evenly spaced, four or more pages, rows split across pages: every number moves to the next payment and the file reads (reproduced end to end). ICICI's own page ends show the same pattern as the mirror of that file (most pages, the first, not the last, never the other side), so the signs cannot tell them apart. Requiring the far end of the file closes it and refuses ICICI again. [`packages/bank-parsers/src/pdf-rows.ts:436`] **BigDev, 2026-12-27: stop guessing wrapped numbers** (`-689`).

- [x] [Review][Patch] **High - Nearness is measured from the edges of the wrapped block, not from the line that holds the number.** With rows under 12 apart a page break still moves every number (reproduced end to end). Patch 1 is not done. [`packages/bank-parsers/src/pdf-rows.ts:408`]
- [x] [Review][Patch] **High - A wrapped UPI number beside the bank's own transaction id is dropped, and the bank's id is saved as the number.** The joined lines say `two`, which counts as no number off the line. [`packages/bank-parsers/src/pdf-rows.ts:341`, `:499`]
- [x] [Review][Patch] **Medium - A page head with a named date ("Balance as on 01 Dec 2026") now gets an ordinary PDF refused.** [`packages/bank-parsers/src/pdf-rows.ts:209`]
- [x] [Review][Patch] **Medium - Payments printed without decimals are still dropped in silence:** above the headings, slipped out of their column, or on a second table. [`packages/bank-parsers/src/prove.ts:255`, `:283`, `packages/bank-parsers/src/read-file.ts:113`]
- [x] [Review][Patch] **Medium - A wrapped NEFT number now sends the whole file to staff** (AC6). A regression of the "no side, no text" patch. [`packages/bank-parsers/src/pdf-rows.ts:499`]
- [x] [Review][Patch] **Medium - A balance summary table or cover sheet, and a header line with two amounts, now get a good file refused.** [`packages/bank-parsers/src/read-file.ts:105`, `packages/bank-parsers/src/pdf-rows.ts:223`, `packages/bank-parsers/src/prove.ts:255`]
- [x] [Review][Patch] **Medium - A password row that cannot be decrypted still answers 503 to every locked upload of its drive**, and as the only row it stalls the matcher. The test uses a row that is no envelope, so it would pass without the rule. [`packages/domain/src/reconciliation/statement-passwords.ts:74`, `apps/api/src/modules/reconciliation/handlers.ts:453`]
- [x] [Review][Patch] **Medium - A passing key-service failure on one of a drive's passwords is recorded against a good locked file.** Two such days allow an irreversible set-aside. [`packages/domain/src/reconciliation/statement-passwords.ts:74`, `apps/jobs/src/matcher/matcher-worker.ts:336`]
- [x] [Review][Patch] **Medium - After a bank name is corrected, a statement of ANOTHER bank clears the trustee's warning.** [`packages/domain/src/reconciliation/reconciliation-review-read.ts:1062`]
- [x] [Review][Patch] **Low - A fault of ours in the reader is recorded as `limits` with no trace of it anywhere.** [`packages/bank-parsers/src/read-file.ts:74`]
- [x] [Review][Patch] **Low - A number broken over two lines beside a 16-character id on a UPI line is still lost.** [`packages/bank-parsers/src/payment-number.ts:129`]
- [x] [Review][Patch] **Low - The review page still prints "unknown"** where the staff word is "Bank not entered". [`apps/admin/src/routes/ReconciliationReviewRoute.tsx:162`]
- [x] [Review][Patch] **Low - A failed COMMIT keeps the stored file and logs no key for it.** [`apps/api/src/modules/reconciliation/handlers.ts:351`]
- [x] [Review][Patch] **Low - The phone after a bank refusal:** no visible words when the refetch brings the same banks; a later picker error is hidden; a screen reader hears "try again" first. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:103`]
- [x] [Review][Patch] **Low - "Choose a file" on the refusal screen keeps the earlier bank without asking** when the claim has two. [`apps/mobile/components/nominee-console/BankStatementUpload.tsx:322`]
- [x] [Review][Patch] **Low - The reconciliation runbook still says "parser allowlist (5 banks at v1)".** [`docs/runbooks/reconciliation-manual-intervention.md:28`]
- [x] [Review][Patch] **Low - The "file cannot be opened" check still passes no password.** [`apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts:224`]
- [x] [Review][Patch] **Low - Records:** AC6 does not say what now happens to a mobile beside another number; the handler's header and Dev Notes trap 7 are out of date; nothing tests that a failed COMMIT keeps the file. [story, `apps/api/src/modules/reconciliation/handlers.ts`]

**Triage.** 1 decision, 18 patches, 5 dismissed: a NEFT line with a bank id in the reference column gives `two` (as `-686` says); wrapped names no longer joined where numbers stay on the line (deliberate); a dated Excel information row with a serial number goes to staff (safe side); a locked file that always times out in jobs (not shown to happen); an evenly spaced PDF of one or two pages goes to staff (as decided).

**Outcome (2026-12-27):** the decision is built and the 18 patches applied (`e01c402c5` the reader, `9efde0f35` the server, then the app, staff page and runbook). The first High patch (nearness measured from the block) needed no code of its
own: the nearness rules are gone. Of the 16 samples, the Axis, Canara, ICICI and Indian Bank PDFs now go to staff; every other one comes out as before. 242 reader, 42 upload-route, 290 domain, 76 jobs, 101 mobile and 60 admin
tests passed in targeted runs, with lint and typecheck. The reader changes are still to be reviewed, and the full run is owed.


### Review Findings (review of the reader changes)

2026-12-27 - Two reviewers on the code of the previous section: an Edge Case Hunter on the reader, an Auditor on all of it. Both Blockers were reproduced. Fixed the same day; ⚠ these last fixes are not reviewed again.

- [x] [Review][Patch] **Blocker - One coincidence (a charge carrying its neighbour's number) "proved" the wrong side, and every number moved.** Now a wrapped number is taken only when it is that payment's own reference (`-689`, dated line).
- [x] [Review][Patch] **Blocker - A continuation sheet or table whose text holds no digit was dropped in silence.**
- [x] [Review][Patch] **High - A page of payments that start with a transaction id was cut away as the page head.**
- [x] [Review][Patch] **High - A password row whose wrapped key the key service rejects (code 3) counted as an outage** and closed its drive.
- [x] [Review][Patch] **Medium - Ordinary page heads, payers named "Bal", serial-number columns, and "try again" after choosing a bank**; a broken UPI or NEFT number; a lost assertion; missing tests.
- [x] [Review][Decision] **Medium - The path for headings drawn as shapes (`-684`, SBI's PDF) still assigns wrapped text by the gaps between lines.** With gaps inside a payment wider than between payments, numbers move and the file reads (made up; no such bank is known). Not changed: `-689` named it as not decided. **BigDev, 2026-12-27: keep SBI's own method** (`-689`, second dated line). [`packages/bank-parsers/src/pdf-without-headings.ts:151`]

## Dev Notes

### Traps

1. **Proved is not complete.** The balance cannot see a lost payment number (F1). Any new shortcut in the reader must be tried against DL2's rule.
2. **`decodeInput` falls back to latin1**, so nearly any bytes become "text". Kind first, reading after.
3. **Never write an error text that quotes a cell.** `BankAmountParseError` carries the value; the matcher's alarm prints `String(err)`. Return reason codes from the thread, not messages.
4. **A line's id** is made from the bank, the reader's version, the row number and the row's cells. The cells must be the same at both readings: no date-dependent or locale-dependent text in `raw_row`. Changing the reader later means a new version; a stored file not yet read then gets other ids, which is harmless, a file half saved is not possible (a save is all or nothing).
5. **`parsed` is decided at upload.** If the matcher's later reading disagrees, that is a `parse` failure and the file can be set aside after two days. Same inputs (AC5 rule 4) keep that rare.
6. **`request.file()`** gives only the form fields before the file. `limits.fields` is 8 and allows it. React Native keeps the order of `append`.
7. ~~**The scope transaction is open while the file is read**~~ - no longer true since `2026-12-27-686` item 2: no database connection is held while a file arrives, waits for a thread or is read; the upload runs short transactions of its own.
8. **The images' start commands (`node apps/jobs/dist/src/boot.js`, `node apps/api/dist/index.js`) do not work yet** (F21); that is older than this story and not its job. `tsc` copies no `.mjs`; PDF.js needs its own worker module path in Node.
9. **`pdfjs-dist`** wants Node 22.13 or later (the images use `node:22-alpine`) and has `@napi-rs/canvas` as an optional part. Text came out without it. Import the `legacy` build.
10. **`contracts` cannot import `domain`**: the bank enum's lockstep test goes with the enum.
11. **`microcopy` scans admin code, comments and test ids:** "receipt", "report" and "invoice" fail. Family copy passes the tone and language gates: no "error", "invalid", "failed".
12. **The writers fence** counts 27 event insert sites: this story adds none.
13. **Bulk decrypts** each write a key-audit line: decrypt a drive's passwords once per run, only when a file is locked.
14. **Real statements** are in the main checkout's git-ignored `statement/` folder. Never print, copy or commit them, or a line from them. The password of a real file is as private as the file.
15. **`turbo`'s cache and the lockfile:** a library taken from the maker's site must be in `pnpm-lock.yaml` with its checksum, and CI and both images must be able to fetch it.

### Files to change

| File | Today | Change | Must keep |
|---|---|---|---|
| `packages/bank-parsers/src/` | Five parsers by position; `readStatement` proves headings and balance | AC1 to AC6, AC10; the only exported reader | Pure reading; `RejectedRow` reasons; the caps |
| `packages/bank-parsers/bihar/`, `bank-allowlist.yaml` | The five banks | Removed (AC14) | - |
| `packages/domain/src/bank-statement/schema.ts` | `BankCode` of five; amounts lose their sign | The bank is a name; a signed amount helper beside `parseInrToPaise` | Integer paise; the id's namespace; `amount` never below zero |
| `packages/domain/src/reconciliation/{events,matcher-reads,statement-drives-read,reconciliation-review-read,entries}.ts` | `BankCode` in events; same-bank rule | Names (AC7); `StatementUpload` gains the upload's instant (AC5 rule 4) | Old stored events parse; `-667` item 2 |
| `packages/domain/src/alert/settle.ts` | Settles ready pools | Deletes their passwords (AC9) | The lock first; one transaction |
| `packages/domain/src/schema/statement_file_passwords.ts`, policy, migration `0261`, `encryption/field-classes.ts` | new | AC11 | - |
| `packages/domain/src/nominee-console/read.ts`, its contract and handler | Pool, takeover | `banks` (AC7) | Self-suppressing answer |
| `packages/contracts/src/reconciliation/{parse-result,statement-storage,statement-drives}.ts` | Five codes; CSV types | Names; new codes | `.strict()` |
| `apps/api/src/modules/reconciliation/{handlers,routes}.ts` | Store, then read | AC7 to AC9 | Lock, settled check, clean-up of the stored file, post-commit enqueue |
| `apps/jobs/src/matcher/matcher-worker.ts`, `boot.ts` | Reads by slug and bank | The one reader; passwords; key service from `deps.ts` | Per-file isolation; F7 of 7.14 (never fetch saved files again) |
| `apps/jobs/src/` daily job | `identity-document-sweep.ts` is the pattern | New sweep (AC9) | - |
| `apps/mobile/components/nominee-console/{BankStatementUpload.tsx,upload-view.ts,console-resume.ts}`, `packages/i18n/locales/{en,hi}/nominee-console.json`, `packages/api-client/src/index.ts` | Five buttons; pictures allowed | AC12 | Save-and-resume; the words for a real file |
| `apps/admin/src/modules/bank-statements/`, `api/{client,hooks}.ts` | CSV only; five banks | AC13 | One form at a time; the confirm step; focus rules |

### Tests that will feel this

`bank-parsers/tests/*`; `domain/tests/bank-statement/schema.test.ts`; `domain/tests/reconciliation/matcher-invariants.test.ts`; `domain/tests/integration/reconciliation/{matcher,statement-drives-read,statement-set-aside}.spec.ts`; `domain/tests/integration/alert/settle-cycle.spec.ts`;
`domain/tests/integration/nominee-console/last-engaged.spec.ts`; `jobs/tests/{reconciliation-match,matcher-races-live,pool-lifecycle-live,statement-wrong-drive-live}.test.ts`; `api/tests/integration/reconciliation/{upload-core,statement-drives,review-decision-guards}.spec.ts`; `contracts/tests/reconciliation.test.ts`; `admin/tests/bank-statements.test.tsx`;
`mobile/tests/unit/{bank-statement-upload-view,nominee-console-resume}.test.ts`. `upload-core.spec.ts` pins today's "a PDF routes to the human fallback": it changes on purpose.

Live-database tests run on **:5433**; type `env -u DATABASE_URL` for unit runs. Check the machine's load first; one heavy run at a time. `vitest -t` is a regex: parentheses match nothing and look green. Say "proven red" only of a mutation you ran.

### Library notes (looked up 2026-12-27)

- **SheetJS:** `xlsx` on npm stops at 0.18.5 with CVE-2023-30533 (fixed in 0.19.3) and CVE-2024-22363 (fixed in 0.20.2). Fixed versions come from `cdn.sheetjs.com`. `@e965/xlsx` 0.20.3 is another person's copy on npm. Check the newest version on the maker's site before pinning. It cannot open a locked `.xlsx` itself ("File is password-protected").
- **`exceljs`** was not chosen: it does not read the old `.xls`, which is what ICICI gives.
- **PDF.js:** CVE-2024-4367 (a font that runs code) was fixed in 4.2.67. Locked files: `PasswordException`, code 1 = none given, 2 = wrong.
- **`officecrypto-tool`:** unlocked a made-up `.xlsx` in 0.2 seconds; a wrong password throws "The password is incorrect". Not tried: a locked `.xls`.
- **`csv-parse` 5.6.0** (already used) has GHSA-8cw4-87c7-c6xx, fixed in 7.0.2. It concerns the `columns` option, which we do not use. Upgrading is a separate choice.

### Lessons carried from 7.14 and 7.17

- A check made early is asked again under the lock. The settled check already is; the kept password must follow it.
- One question, one function: the upload and the matcher once had room to disagree about "read".
- Tests claimed more than they proved. Make each new test fail once. Review the fix diff as well.

### What this story does not do

- No NEFT number usable (row `7-24`); no "which account?" and no first or last day covered (row `7-18`); no taking a file back (row `7-16`); no typing by staff (row `7-17`); no real safety scan (row `7-23`).
- No reading of pictures. No check that the file belongs to this family: some files print an IFSC or an account number above the headings, others (HDFC's text, Canara's CSV) print neither. For `7-16` and `7-18` to weigh.
- A made-up statement with correct arithmetic still passes. The Panel was told (`-666`, option A's cost).

### Stops found on the journey (for AI-11b-11's one list)

| Stop | Effect | Owner |
|---|---|---|
| A family whose bank gives only paper | Its drive can never be Verified | DL9: helpline help only. No row. BigDev to accept or mint one |
| Until `7-24` lands, SBI transfers by NEFT (all 6 electronic deposits in the sample) have no usable number | Those members cannot be matched | Row `7-24`, required before the first real drive |
| A locked file that opens but cannot be proved goes to staff, who cannot open it (`7-17` DL11) | It waits | `7-17`, when it is validated again: the kept password could open it for them |
| A drive stopped because the member is found alive | Its password stays until the 180 days | Row `6-22g`: delete it there too |

### References

- [Source: `.decision-log.md`, `2026-12-26-663`; `-666`; `-667` item 2; `2026-12-27-676`; `-677`; `-678`]
- [Source: `_bmad-output/planning-artifacts/epics.md`, Stories 7.17 to 7.19, 7.23, 7.24, 9.2, 9.3; PRD FR-28 to FR-31]
- [Source: `_bmad-output/planning-artifacts/architecture.md`, section 5.3, "Bank statement parser sandbox"]
- [Source: `docs/adr/ADR-0032`, `ADR-0033`, `ADR-0034`, `ADR-0035`; `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (h)]
- [Source: `_bmad-output/implementation-artifacts/7-14-staff-statement-upload-screen.md`; `7-17-staff-read-a-stored-statement-and-type-in-its-deposits.md`, F6, F13, AC2, AC10, DL11]
- [Source: `_bmad/custom/load-bearing-invariant-checklist.md`, families 2, 3, 5, 8, 10, 11, 13]

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 7.19`, 2026-12-27.

### Debug Log References

**Task 0.** 0.1: `origin/main` was the baseline, nothing had moved. 0.5: the three Policy meaning sentences are consistent with the Niyamavali (it says nothing about a statement's format or a payer's note). 0.6: every
listed spec was green before the first change.
**0.4, the locked originals (BigDev typed the passwords into hidden boxes; counts only):** all four open and read.

| File | Payments | Note |
|---|---|---|
| SBI Excel, locked | 22 | 10 deposits, none with a usable number; 6 name a channel (NEFT: row `7-24`) |
| SBI PDF, locked | 109 | 48 deposits, 13 with a number, 32 name a channel. SBI prints its own count, 61 out and 48 in, and both are what was read (the Excel file too: 12 and 10). It covers a year more than four years before the Excel file's, so no line can be compared |
| SBI PDF, locked, the same days as the Excel file (BigDev's fourth) | 22 | every line the same as the Excel file: 8 with the same number, 14 with none in either |
| HDFC PDF, locked | 211 | 69 of 73 deposits numbered; the same as the HDFC text file on every line (209 directly; the other 2 are lines whose day, amount and balance occur twice, which the comparison mixed up) |

⚠ **The fourth file found a fault that a balance cannot show: one payment number too many.** Two 6-digit numbers, one below the other, had been joined into twelve digits. Beside it, 3 card purchases of the older SBI PDF had
passed for 22-character RTGS numbers. All four were money out. Both fixed: a number stands whole on one line, or right after its channel word; an RTGS number starts with the bank's four letters and ends in sixteen digits.

⚠ On the first try NEITHER PDF read: the samples used until then had been printed again. HDFC repeats a page head on every page, prints its headings once, and lets a text run over the page break. SBI draws its headings as shapes: `2026-12-27-684`.
An old locked `.xls` from a bank was never seen: tried on files locked by us only.

**Task 1 on the real samples (counts only; every balance step follows in each file that reads):**

| File | Payments | Note |
|---|---|---|
| Axis CSV, PDF | 135, 135 | 39 of 46 deposits numbered; the 134 payments that both files cover agree |
| HDFC text | 211 | 69 of 73 deposits numbered |
| ICICI old Excel, PDF | 431, 431 | the same number on 427; 4 found only in the PDF; none different |
| Canara CSV, PDF | 178, 178 | the same on every line |
| SBI Excel | 22 | |
| Indian Bank Excel, PDF | refused (`dates`) | the file spans 536 days and AC5 rule 4 allows 366; cut to one year, both read |
| HDFC PDF, SBI PDF (printed again) | refused as no text | their letters decode to nonsense, as F1 says; the originals above read |

**Mutations of AC15, each run, each RED:** DL2 removed; sign dropped; "Value Date" preferred; wrapped text on the nearest line; stored before the refusal; delete removed from settling; matcher without passwords; month-first
check removed; the side chosen by missing numbers (falls on F16's case); the memory stop removed; DL10 removed (reader AND end to end). Thirteen more: the app sending the phone's own copy without the held bytes, and twelve on what the original PDFs needed (each of `-684`'s conditions, the page head, the
reference column's echo, a number in the headings, the summary row, a number joined over a line break, any 22 characters).

**After the code review.** 22 legs of the reader's findings were run first and were RED on the old code. The other fixes were each undone once, and each was RED, 32 in all: 14 in the reader and its
thread (a limit before the lock is open, the password lost on a limit, no time limit on the proof, no caps, any block taken for another table, swapped totals, a page end passed over, the nearer line), 5 in the app,
1 on the staff page, 9 in the upload (no password lock, a deleted password not kept again, the staff field behind the file, no reason in the row, an unopened file called locked, the banks for every app),
the jobs role's grants (2 specs) and the old bank codes. The longest cells were measured on the old code: 2 to 7 seconds each, and an amount of blanks 5 seconds at 2,000 characters.
Real samples before and after: the same counts and the same hash of every line, 16 files, every day counted as the drive's: 7 read, 5 refused or not proved, 4 locked and not opened. 

**Full checks after the code review,** at the last code commit: `turbo lint typecheck` 42 of 42; the 36 root gates of `ci:local`; unit tests 39 of 39 tasks; build 21 of 21; both determinism runs; the public
accessibility scan; and on a fresh PostgreSQL 16.16 (:5433), in three lanes: domain 10,989, `apps/api` 4,885, jobs 2,744, public 906, channels 468, validity-service 299, niyamavali-engine 144, events 60, queue 13. No failure.
Run in parts, not as one `ci:local`.
**Emulator again (Pixel_9, Hindi), for the two fixes in the app only:** the server was held during the first upload and the phone's copy deleted: the password screen came, a wrong password was called wrong, the right one was
read (8 lines), no copy and no password left on the phone or in the API's log. A second bank added to the claim while the page was open: the upload was refused once and the question then stood there with both names. TalkBack not
run (non-blocking, `-568`).

**Emulator pass after the later review rounds (Pixel_9, Hindi; 2026-12-27, the app as pushed for PR #431; a seeded drive, made-up files).** A second bank added while the password screen was open: the send was refused once, the bank question
stood on that screen with both names, the typed password was kept, and no “try again later”; with the bank chosen the file was read, one password kept, none in the server's log. A chosen bank renamed before “choose a file”: the choice was cleared
and the question showed the new names. **At double letter size, two defects, both fixed:** the typed password was cut in half (this story's field), and the “choose a file” button's words were cut off (older than this story); both seen fixed there.
⚠ Also seen: when the family's handover confirmation has lapsed (a few minutes), an upload is refused (403) and the app says “try later”, which cannot help; the app has no place to confirm again (Row 81 (k), row `7-25`). Text scrolls under the
status bar on this screen (not this story's layout). TalkBack not run (non-blocking, `-568`); iOS not seen.

**Full checks (before the code review).** `ci:local` on :5433: every job green but one test of `apps/api` (4,881 passed), a mistake of mine in a test's expected answer (`statement-drives.spec.ts`), fixed. The reader changed while it ran, so after the last change these were run again, all green:
bank-parsers 159, domain 202 (statement, reconciliation, settle, password policy), jobs 71 (matcher, races, lifecycle, wrong drive, password sweep), `apps/api` reconciliation 48 and console 10, `turbo lint typecheck` 42 of 42, friction, microcopy, ci-wiring.
In an earlier run one field-worker screen test of `apps/mobile` failed under load; it passed alone and in the last full run.

**Browser pass, staff page (Chromium, real API, made-up files):** Excel and PDF added; photo and locked file refused in their own words; a file that is not sure waits for a person; the bank asked only for the family with two;
the step-up sends the same file again.
**Emulator pass (Pixel_9, Hindi and English):** refusal, password step, wrong password, "Show", a second locked file not asked about, two banks, refusal and bank choice at double letter size. The password is in no API log line and not in the
phone's storage. Not seen: the password step at double letter size; TalkBack (not run; non-blocking, `-568`); iOS. **Defects it found, fixed:** a nearly full phone deletes its copy of the picked file before the password is typed, so
the second send could never work; the keyboard covered the field and the "wrong password" line; "Show" took two taps; a long bank name was cut.

### Completion Notes List

- 2026-12-27: created by `bmad-create-story 7.19`; ultimate context engine analysis completed, comprehensive developer guide created. No repo code; no repo test was run. The samples were read by a trial script outside the repo, counts only.
- 2026-12-27: **built by `bmad-dev-story 7.19`.** One reader for any bank replaces the five parsers. Upload and matcher call it with the same inputs. A file counts as read only when its balances follow AND each electronic deposit in
  the drive's days shows its number. A photo, a scan or a Word file is refused and not stored. A locked file opens with the family's password, kept as Tier-1 ciphertext for that drive and deleted when the drive is Verified.
- **For BigDev to decide or approve:**
  1. **The app cannot reach this yet (both gaps are older than this story, from 9.3).** Nothing in the app opens the family's page, and the upload needs a handover code the app does not ask for there (`deferred-work.md` `7.19-D1`, `-D2`; Row 81).
     The "Done when" line is proved over the real routes, and on the emulator only after I opened the page by its address and set the code by hand.
  2. **Staff wording (AC13)** in `apps/admin/src/modules/bank-statements/i18n-en.ts`: `add.file`, `add.confirmNoBank`, `add.fallback`, and the four new refusals; and the helpline's sentences in `docs/runbooks/helpline-bank-statement-files.md`.
  3. **"passbook"** is on the copy gate's list of words to avoid (it asks for "Yogdaan Bahi"). The ruled sentence means the bank's own passbook, so it has a pinned exception in `microcopy.yaml`.
  4. **Three small words of the app are not in the ruling:** "Continue" (the app's existing word), "Show" and "Hide" in both languages.
  - ⭐ **2026-12-27, items 2, 3 and 4 APPROVED (BigDev; author-commit), verbatim: *"approve staff wording, Show/Hide and the passbook exception"*.** That covers the Bank statements page's new texts (AC13), the helpline page's sentences,
    "Show" / "Hide" (दिखाइए / छिपाइए) and the pinned exception in `microcopy.yaml`. "Continue" is the app's existing word. The helpline page is still unsigned in the operational-readiness ledger. **Item 1 has an owner since the same day:** row `7-25` (`2026-12-27-685`; Row 81 (k)).
- **Where the build is narrower or wider than the text:**
  - AC5 rule 3 has one exception: a second small table after a blank row, under headings of its own, is not payments. Axis prints its charges there; without this every real Axis CSV would go to staff.
  - DL2 looks for a channel word in every cell of the line, also under a heading the reader does not know.
  - A file with headings and no payment goes to a person; its audit code is `no_lines`.
  - AC4 has one exception, ruled: a PDF whose headings cannot be read, where the arithmetic names the columns (`2026-12-27-684`).
  - AC3: a text that repeats the number of its line's own reference column shows the side of the wrapped text, before the end of a page does (HDFC).
  - AC6: the 22-character number is narrower than the text ("22 letters and digits"): the bank's four letters first, sixteen digits last. A number that is broken over two lines counts only right after its channel word; Axis
    prints card purchases that way, and three of them (money out) show none in its PDF.
  - AC5 rule 3: a summary row is passed over only when three amounts or more are all our own totals or end balances (SBI, HDFC).
  - AC5 rule 4 (366 days) refuses one real sample (`7.19-D4`).
- 2026-12-27, **after the code review: all 22 patches made** (`99c03a65b`, `ae93b64ec`, `26ef14a14`, `a70f8cead` and the commits after them); the three deferrals stand. No new sentence for a family or for staff, no new decision. What each one became stands beside its finding.
  - Found while doing it, fixed with it: **one cell could have frozen the server.** An "amount" of blanks took 5 seconds at 2,000 characters and grew with the cube of its length (`parseSignedInr`); a cell may hold 65,536.
  - Stricter for good files too: a file goes to a person when a printed balance is none of its own, when two numbers of one rank differ, or when a PDF's signs disagree. The seven real samples that read without a password still read, line for line the same.
  - **BigDev's four locked originals, read again after the fixes** (passwords typed by BigDev into hidden boxes; counts only): SBI PDF 109 payments, 48 deposits, 13 with a number; HDFC PDF 211, 73, 69; SBI Excel 22, 10, none;
    the SBI PDF of the same days 22, 10, none. The same counts as before the code review. This time only the counts were compared, not each line.
- 2026-12-27: validated by `bmad-create-story validate 7.19` (v1.3). Read against the code at `89b0e0fbd`; the samples read again, counts only; the libraries and the worker tried in a scratch folder. No repo code; no repo test was run.

### Rebase onto main 58078f7b6 (2026-12-27): commit ids

Records and decision entries written before the rebase cite the old ids.

| Before | After |
|---|---|
| `34bf85205` | `1486bd5dc` |
| `81dd98843` | `97e2add6a` |
| `df5a58392` | `585c2f04a` |
| `e8b6fa24b` | `29ccae7f5` |
| `99c03a65b` | `3037ddf4a` |
| `ae93b64ec` | `9421db116` |
| `26ef14a14` | `9819c86e4` |
| `a70f8cead` | `328c54596` |
| `660f0522e` | `b3eee559b` |
| `c5ac7199f` | `db3fe7266` |
| `b61d2dafc` | `ce891c4cc` |
| `47c5e04d5` | `8f5a1bf74` |
| `cac7bed85` | `db31eb706` |
| `43eee6722` | `d04f71550` |
| `55aae6178` | `47c115019` |
| `997475384` | `d6caabb1a` |
| `e2afc19cf` | `939c42007` |
| `e01c402c5` | `11e1a61e0` |
| `9efde0f35` | `86551de30` |
| `cf3d286a1` | `5693d31ff` |
| `67f86204e` | `fb0774c69` |
| `c236cd573` | `e07d92e66` |

### File List

Added by the second review's fixes: `apps/admin/tests/bank-statement-client.test.ts`, `packages/api-client/tests/member-statement-client.test.ts`; also changed: `scripts/ci-text-only.sh`, `docs/runbooks/reconciliation-manual-intervention.md`.

**New**

- `_bmad-output/implementation-artifacts/7-19-read-a-statement-from-any-bank.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-7-19-words-for-a-refused-or-locked-statement.md`
- `apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts`
- `apps/jobs/src/statement-password-sweep.ts`
- `apps/jobs/tests/statement-password-sweep-live.test.ts`
- `apps/jobs/tests/support/match-once.ts`
- `apps/mobile/lib/held-file.ts`
- `apps/mobile/tests/unit/bank-statement-upload-render.test.ts`
- `docs/runbooks/helpline-bank-statement-files.md`
- `packages/bank-parsers/src/cells.ts`
- `packages/bank-parsers/src/columns.ts`
- `packages/bank-parsers/src/kind.ts`
- `packages/bank-parsers/src/open-file.ts`
- `packages/bank-parsers/src/open-file.worker.mjs`
- `packages/bank-parsers/src/payment-number.ts`
- `packages/bank-parsers/src/pdf-rows.ts`
- `packages/bank-parsers/src/pdf-without-headings.ts`
- `packages/bank-parsers/src/prove.ts`
- `packages/bank-parsers/src/read-file.ts`
- `packages/bank-parsers/src/words.ts`
- `packages/bank-parsers/tests/kind.test.ts`
- `packages/bank-parsers/tests/open-file.test.ts`
- `packages/bank-parsers/tests/payment-number.test.ts`
- `packages/bank-parsers/tests/pdf.test.ts`
- `packages/bank-parsers/tests/read-file-limits.test.ts`
- `packages/bank-parsers/tests/read-file.test.ts`
- `packages/bank-parsers/tests/support/files.ts`
- `packages/bank-parsers/tests/work.test.ts`
- `packages/domain/migrations/0261_statement-file-passwords.sql`
- `packages/domain/src/policies/statement-file-passwords-rls.ts`
- `packages/domain/src/reconciliation/statement-passwords.ts`
- `packages/domain/src/schema/statement_file_passwords.ts`
- `packages/domain/tests/integration/rls/statement-file-passwords-policy-regression.spec.ts`
- `packages/domain/tests/reconciliation/statement-bank.test.ts`
- `packages/i18n/tests/statement-refusal-copy.test.ts`

**Changed**

- `.decision-log.md`
- `.github/workflows/ci.yml`
- `.github/workflows/deploy-staging.yml`
- `.github/workflows/nightly-integrity.yml`
- `.nvmrc`
- `README.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/Dockerfile`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/bank-statements/StatementDrivesList.tsx`
- `apps/admin/src/modules/bank-statements/errors.ts`
- `apps/admin/src/modules/bank-statements/i18n-en.ts`
- `apps/admin/tests/bank-statements.test.tsx`
- `apps/api/Dockerfile`
- `apps/api/src/config.ts`
- `apps/api/src/http-errors.ts`
- `apps/api/src/modules/nominee-console/handlers.ts`
- `apps/api/src/modules/nominee-console/routes.ts`
- `apps/api/src/modules/reconciliation/handlers.ts`
- `apps/api/src/modules/reconciliation/index.ts`
- `apps/api/src/modules/reconciliation/routes.ts`
- `apps/api/src/modules/reconciliation/statement-drives.handlers.ts`
- `apps/api/src/server.ts`
- `apps/api/tests/integration/reconciliation/statement-drives.spec.ts`
- `apps/api/tests/integration/reconciliation/upload-core.spec.ts`
- `apps/api/tests/unit/nominee-console.test.ts`
- `apps/jobs/Dockerfile`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/matcher/matcher-worker.ts`
- `apps/jobs/tests/matcher-races-live.test.ts`
- `apps/jobs/tests/pool-lifecycle-live.test.ts`
- `apps/jobs/tests/reconciliation-match.test.ts`
- `apps/jobs/tests/statement-wrong-drive-live.test.ts`
- `apps/mobile/components/nominee-console/BankStatementUpload.tsx`
- `apps/mobile/components/nominee-console/NomineeConsole.tsx`
- `apps/mobile/components/nominee-console/console-resume.ts`
- `apps/mobile/components/nominee-console/console-view.ts`
- `apps/mobile/components/nominee-console/upload-view.ts`
- `apps/mobile/tests/unit/bank-statement-upload-view.test.ts`
- `apps/mobile/tests/unit/nominee-console-resume.test.ts`
- `apps/mobile/tests/unit/nominee-console-view.test.ts`
- `apps/public/Dockerfile`
- `docs/adr/ADR-0032-bank-statement-normalization-schema.md`
- `docs/adr/ADR-0033-bank-statement-intake-pipeline.md`
- `docs/adr/ADR-0034-object-storage-tier-policy.md`
- `docs/adr/ADR-0035-reconciliation-matcher-mechanism.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/README.md`
- `docs/runbooks/personal-data-breach-response.md`
- `friction-budget.md`
- `governance_boundary.yaml`
- `microcopy.yaml`
- `package.json`
- `packages/api-client/src/index.ts`
- `packages/bank-parsers/README.md`
- `packages/bank-parsers/package.json`
- `packages/bank-parsers/src/index.ts`
- `packages/bank-parsers/tsconfig.json`
- `packages/contracts/src/member-moderation/evidence-refs.ts`
- `packages/contracts/src/nominee-console/nominee-console.ts`
- `packages/contracts/src/reconciliation/parse-result.ts`
- `packages/contracts/src/reconciliation/statement-drives.ts`
- `packages/contracts/src/reconciliation/statement-storage.ts`
- `packages/contracts/tests/member-moderation-evidence-refs.test.ts`
- `packages/contracts/tests/nominee-console.test.ts`
- `packages/contracts/tests/reconciliation.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/alert/settle.ts`
- `packages/domain/src/bank-statement/schema.ts`
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/feature-flags/capability-bar.ts`
- `packages/domain/src/index.ts`
- `packages/domain/src/member/moderation/evidence-refs.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/reconciliation/events.ts`
- `packages/domain/src/reconciliation/family-banks-read.ts`
- `packages/domain/src/reconciliation/index.ts`
- `packages/domain/src/reconciliation/matcher-reads.ts`
- `packages/domain/src/reconciliation/reconciliation-review-read.ts`
- `packages/domain/src/reconciliation/review-reason-codes.ts`
- `packages/domain/src/schema/bank_statement_entries.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/tests/bank-statement/schema.test.ts`
- `packages/domain/tests/feature-flags/capability-bar.test.ts`
- `packages/domain/tests/integration/alert/settle-cycle.spec.ts`
- `packages/domain/tests/integration/reconciliation/statement-drives-read.spec.ts`
- `packages/i18n/locales/en/nominee-console.json`
- `packages/i18n/locales/hi/nominee-console.json`
- `packages/queue/src/index.ts`
- `pnpm-lock.yaml`
- `scripts/ci-wiring/ci-wiring.test.ts`
- `scripts/governance-boundary/lib.test.ts`

**Removed**

- `bank-allowlist.yaml`
- `packages/bank-parsers/scripts/gen-golden-inputs.ts`
- `packages/bank-parsers/scripts/regen-golden.ts`
- `packages/bank-parsers/src/allowlist.ts`
- `packages/bank-parsers/src/errors.ts`
- `packages/bank-parsers/src/factory.ts`
- `packages/bank-parsers/src/normalize.ts`
- `packages/bank-parsers/src/read-statement.ts`
- `packages/bank-parsers/src/registry.ts`
- `packages/bank-parsers/tests/allowlist.test.ts`
- `packages/bank-parsers/tests/defensive.test.ts`
- `packages/bank-parsers/tests/golden.test.ts`
- `packages/bank-parsers/tests/read-statement.test.ts`
- `packages/bank-parsers/tests/registry.test.ts`
- `packages/bank-parsers/tests/schema-conformance.test.ts`
- `packages/bank-parsers/bihar/**`: the five parsers and their 250 golden pairs

### Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-27 | 1.0 | Created. DL1 to DL9 proposed; the Panel note (PQ1, PQ2) written, not sent |
| 2026-12-27 | 1.1 | DL1 to DL9 answered, all as proposed (`2026-12-27-681`). No acceptance criterion changed |
| 2026-12-27 | 1.2 | The Panel note is sent; PQ1 and PQ2 not ruled yet |
| 2026-12-27 | 1.3 | Validated. Changed: how a PDF's wrapped text finds its line (AC3); the month-first check (AC5 rule 4); which number is taken, and that two numbers on one line no longer refuse the whole file (AC6); the memory limit, and a plain `.mjs` worker (AC10); Task 2 no longer asks for a check of the built output, which cannot start. F16 to F21, DL10 (proposed), Task 0.7 and three mutations added. DL1 to DL9 unchanged |
| 2026-12-27 | 1.4 | DL10 answered, as proposed (`2026-12-27-682`). Policy meaning gains its sentence; Task 0.5 checks three. AC6 unchanged but for the word "proposed" |
| 2026-12-27 | 1.5 | The Panel ruled PQ1 A and PQ2 A (`2026-12-27-683`). Nothing waits for an answer any more; Task 6 may be built |
| 2026-12-27 | 2.0 | Built (Tasks 0 to 10). One reader for any bank; the password's table (0261); staff page, family's app, helpline page; the five parsers removed. Two gaps in the family's app recorded (`7.19-D1`, `-D2`). Status: review |
| 2026-12-27 | 2.1 | BigDev approved the staff wording, "Show" / "Hide" and the "passbook" exception. No code changed |
| 2026-12-27 | 2.2 | Addressed code review findings - 22 items resolved. One Node version everywhere (22.22.2); migration 0261 also grants the jobs role. No acceptance criterion changed |
| 2026-12-27 | 2.3 | Second code review (whole branch, three parts): 29 patches, four of them BigDev's answers (`2026-12-27-686`). AC3 and AC6 amended. Status: in-progress |
| 2026-12-27 | 2.4 | The second review's 29 patches applied. Full checks green but for load timeouts, re-run green. Open: ICICI's PDF under 1A, the locked originals, one staff word. Status: in-progress |
| 2026-12-27 | 2.5 | ICICI's evenly spaced PDF read again (`2026-12-27-687`); AC3 amended. "Bank not recorded" rejected. Open: that wording, the locked originals |
| 2026-12-27 | 2.6 | The staff word is "Bank not entered"; row 7-17 also takes an imported list (`2026-12-27-688`). Open: the locked originals |
| 2026-12-27 | 2.7 | The fixes reviewed: 1 decision (the `-687` exception), 18 patches, 5 dismissed |
| 2026-12-27 | 2.8 | A wrapped number is never guessed (`2026-12-27-689`); AC3 superseded in part, AC6 amended. The fix review's 18 patches applied |
| 2026-12-27 | 2.9 | The reader changes reviewed: 2 blockers and more, fixed; a wrapped number is taken only when it is the payment's own reference. Open: the headings-as-shapes path, the locked originals |
| 2026-12-27 | 3.0 | Full `ci:local` on a fresh PostgreSQL 16.16: every job passed, the live-database one too, but `test (unit)` (three reader speed legs under load; speeds unchanged, old against new). Unit tests re-run with `--continue`: 39 of 39. One test given 30 seconds (`cf3d286a1`) |
| 2026-12-27 | 3.1 | The four locked originals read again (passwords typed by BigDev into hidden boxes; counts only), before the second review against now: SBI PDF (109 lines), SBI Excel (22) and the SBI PDF of the same days (22) line for line the same, the last against its Excel 8 numbers the same, 14 none, 0 different. **The HDFC PDF no longer reads** (`not_proved: ambiguous`); before, it read 211 lines, 207 compared with the HDFC text file, 189 numbers the same, 0 different. Cause not yet looked into |
| 2026-12-27 | 3.2 | The HDFC PDF diagnosed (copies of the reader, one password, counts only): refused by the own-reference rule of `-689`'s first dated line alone, not by the line-joining patches. 3 of 211 payments have no usable number in their reference column and a whole number printed in their wrapped text. Without that rule it reads and agrees with the HDFC text file on all 207 compared lines (189 the same, 18 none, 0 different). SBI's own method kept (BigDev) |
| 2026-12-27 | 3.3 | The narrower rule (`-689`, third dated line) built and measured: the HDFC PDF reads again, 189 numbers as its text file, 18 none, 0 different. ⛔ NOT COMMITTED: a reviewer broke it (reproduced). Made-up PDFs now read that lose a payer's number, or save an account or mobile number; no member got another member's. Open: BigDev |
| 2026-12-27 | 3.4 | BigDev: stay with the stricter rule (`-689`, fourth dated line); the narrower code was never committed. So the HDFC PDF goes to staff (`ambiguous`); HDFC's text file reads. Every review item is answered. Status: review (done at landing) |
| 2026-12-27 | 3.5 | Rebased onto main `58078f7b6`; commit id map added |
| 2026-12-27 | 3.6 | Full `ci:local` on the rebased branch, fresh PostgreSQL 16.16: every job passed but `test (unit)` (one speed ceiling, 5.5 s at load 23); ceiling raised for the PDF worst cases (`5763bc1a2`), unit tests re-run 39 of 39. `passwordId` branded |
| 2026-12-27 | 3.7 | PR #431 opened. CI's first run: two reader tests too tight for its runner, fixed (`cc308bb67`). Emulator pass over the later screen changes; two large-letter defects fixed |
| 2026-12-27 | 3.8 | LANDED on `main` by fast-forward: PR #431, `58078f7b6..7325c078b`, 78 commits, SHAs unchanged (`scripts/land.sh 431`). PR run `52138957369` 52/52 on the tip; `main`'s run `52141155827` 52/52. Row -> `done` |
