---
baseline_commit: ba93288ce
---

# Story 7.26: A Program That Lists a Statement's Payments, on an Office Computer `[TOOLING]`

Status: ready-for-dev

**Answered by BigDev on 2026-12-30 (`-739`):** DL1 to DL13 and all staff words. No question for the Panel.

⛔ **THE APP IS NOT BUILT NOW.** BigDev (DL12): *"It will be developed later separately on WIndows Machine"*. Tasks 0.4, 2.2, 2.3, 4, 5, 6 and the program's part of 7 wait for that. **Tasks 2.1 and 3** are plain code of our packages and can be built and landed on this Mac before it.

⚠ **2026-12-31, Story 7.27 (on its branch, not landed): the server functions that AC3 and F7 name changed their FORM.** ⛔ What they decide did not. `openStatement(bytes, passwords)` is now `withStatement(bytes, passwords, work)`: the file keeps its place until `work` is done. `withinTime(work)` is async and takes a generator, without a deadline; `rowsOfFile`, `proveTable` and `paymentsWithoutNumber` are generators (`yield*` before each call; `atOnce(…)` runs one in one piece, for tests). So "unchanged" in AC3 means: called as `check-list.ts` calls them.

⛔ **AC7 and Task 1 (the new doubt, DL4) MOVED to row `7-28`,** built now. They stay below as the source for its create-story; ⛔ do not build them here.

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.26 at ba93288ce (= origin/main, fetched), worktree .claude/worktrees/7-26-statement-list-program,
branch story/7-26-program-that-lists-a-statements-payments, no upstream: push the first time with an explicit refspec.
v1.1 (2026-12-30) - VALIDATED by bmad-create-story validate 7.26: the code read, rulings read word for word, five small trials (counts only; no repo code). 9 must-fix and 12 smaller, all applied.
v1.2 (2026-12-30) - REWRITTEN on BigDev's answers: DL1 is B, a program on each office computer, as a Windows app; ⛔ the admin-site page of v1.0 and v1.1. AC1, AC2, AC3, AC8, AC10, the tasks, traps and
files are new; AC4 to AC7 and AC9 are as they were. Tried: our reader inside Electron, on this Mac. ⛔ On Windows nothing was tried.
origin/main is two records-only commits further (106c281e8): no clash.
Only the dependencies of `@twt/bank-parsers` are installed there: run a full `pnpm install` first.

NUMBERS, seen 2026-12-30 over main and the local branches. Re-take each one immediately before writing it:
  decision id: -739 is this story's; the next free is -740 (-733 is on main, -734 to -738 on 6.43's branch) | migration: NONE | permission key: NONE | feature flag: NONE | event type: NONE | ADR: ONE new (the first desktop app; ADR-0053 is the highest seen) and an addendum to 0033
  roster row: none new (Row 81 (l) gets a dated line at landing) | READER_VERSION: must NOT change

"Measured" = the repo's own reader run on BigDev's real samples by a scratch script, counts only. "Tried" = a scratch page or script. No repo code was written.
Line numbers drift: re-read the FUNCTION that is named.
-->

## Story

As a **member of the Trust's staff**,
I want a program on the office computer to make the list of payments from a bank's file,
so that nobody types a statement in by hand and no family's statement leaves the office.

## Why this story exists

Since Story 7.17 staff can add a list for a statement the system could not read, and the system checks it. Nothing makes the list: today it is made by hand in a spreadsheet. Roster **Row 81 (l)**
needs the program before the first real drive.

**What is ruled:** a list of date, payment number and amount, made on an office computer by a program made for it or an AI that runs there; ⛔ nothing is sent anywhere (`2026-12-27-690` items 2, 3).
The list's one format (`2026-12-28-700`). The helpline prepares it; a second person checks only when the system has a doubt or cannot prove the file (`2026-12-28-692`, Trustee-ratified).

**Done when:** a member of staff opens a waiting PDF whose payment numbers are off their lines, locked or not, makes its list in the program without typing a line, pastes it on the statement's page, and the system's check passes.

## What was found (this shapes the story)

| # | Fact | How known |
|---|---|---|
| F1 | **The dates and amounts are solved.** `proveTable`, on rows read with `keepNear`, proves every line of the Axis (135), Canara (178) and ICICI (431) PDFs | Measured |
| F2 | **The numbers are not. Which side a payment's text stands on differs by bank: ABOVE its line for Axis, BELOW it for Canara and ICICI.** On the right side the program finds 39, 58 and 130 numbers. Against the same accounts' CSV or Excel file none is wrong; 2 of ICICI's cannot be compared (its Excel line gives no single number) | Measured |
| F3 | ⛔ **On the wrong side nearly every number is a neighbour's, and Story 7.17's check does not see it.** Axis, wrong side: 30 numbers can be compared, 30 are wrong, and `checkListAgainstFile` answers `agrees` with no doubt, so no second person looks. ICICI, wrong side: 97 of 116 differ; its only doubts (`number_twice`) are there on the right side too. Only numbers that members have already entered raise `number_left_out` | Measured |
| F4 | Why: a deposit that prints no number on its own line may take ANY number next to it (`depositOf`, `reach`). The Panel was told *"in a rare case a number could stand on the wrong payment"* (`-692` Q2 A). A wrong side makes that the whole file | Read |
| F5 | **A sign of the side:** how many payments (money out too) name UPI, IMPS, NEFT or RTGS and get no number. Right side: 0, 0, 0. Wrong side: 4 (Axis), 20 (Canara), 53 (ICICI) | Measured |
| F5a | ⚠ **On a shorter statement the sign is weak for a bank like Axis.** The samples cut to every run of N payments: on the wrong side it stayed silent in 53 of 96 cuts of 40 Axis payments, 14 of 56 cuts of 80, 0 of 16 cuts of 120. ICICI and Canara: 1 of 379 cuts of 10, none from 20 on. The right side never raised it | Measured (v1.1) |
| F6 | ⛔ **The sign must not choose by itself.** One odd line on the right side turns it round: "the side with none missing" was then wrong in 112 of 133 three-payment cuts of Axis, and never right. Story 7.19 banned it for the same reason (`2026-12-27-689`). A person can see the side in the file at a glance | Measured |
| F7 | **The reader runs as it is inside a Windows-app framework.** Electron 45.8.3 (Node 24.24): our own `openStatement`, `rowsOfFile` and `proveTable`, bundled into three files (6.7 MB), opened a made-up locked PDF, a locked Excel file and a CSV, unpacked and packed (`app.asar`). `Worker.getHeapStatistics`, which the memory limit needs, is there. A `fetch` from its window was blocked | Tried (v1.2), on a Mac |
| F8 | ⛔ **`@twt/domain`'s barrel must stay out of the program:** bundled with it, 141 packages come along (Postgres, Google Cloud, web clients) and it does not start. With only `bank-statement/schema.ts` and `contribution/payment-number.ts` it works, but `ids/index.ts` takes one constant (`UUID_REGEX`) from `db.ts`, and that alone still brings Postgres and `net`, `tls`, `dns` | Tried (v1.2) |
| F8a | The app leaves a dozen folders in its profile (`Cache`, `Local Storage`, `blob_storage` …), even with a window that keeps nothing | Tried (v1.2) |
| F9 | On Windows, Electron's spelling checker fetches word lists from Google unless it is off | Its documentation |
| F10 | **Indian Bank's sample fails for one reason only: it covers 536 days,** and a statement may cover 366 (`MAX_SPAN_DAYS`; `7.19-D4`). A shorter statement is the answer, ⛔ a new rule | Measured |
| F11 | ICICI: 9 payments (money out included) print two different numbers | Measured |
| F12 | **A signing certificate would not take the Windows warning away.** Since 2024 no kind of certificate does so at once: the warning goes when many computers have run the program. Ours has a few | electron-builder's documentation |
| F13 | The Bank statements page takes a pasted list (`AddList.tsx`), so a list need never be saved as a file. Its reader (`readList`) leaves out lines outside the drive's days, but only after they were pasted | Read |
| F14 | HDFC's and SBI's locked samples were not tried: their passwords are BigDev's to type | - |

## Build decisions (all the author's). ANSWERED 2026-12-30, `-739`

| DL | Question | Proposed, and its cost | Other options |
|---|---|---|---|
| **DL1** | What is the program? | ✅ **B: a program on each office computer.** Our server's reading rules, unchanged; it opens locked Excel files too. Cost: installing it, Windows warnings about an unknown program, and an old copy on some computer after each fix | A: a page of the admin site, barred from the network (was proposed). C: an AI on the computer |
| **DL2** ✅ | Who says on which side the text stands? | **A: the person, for three payments, by looking at the file.** The program shows both texts and asks; all three answers must agree. Then it does the rest. ⭐ A third answer, "Neither, or I am not sure", because a bank may print a text on both sides of its line. Cost: three clicks for such a file | **B:** the program decides by F5's sign. No clicks. Cost: F6, and F3 means that nobody would notice. **C:** the person says it for every payment. Cost: hundreds of clicks |
| **DL3** ✅ | The answer and F5's sign disagree? | **A: the program says so and asks once more.** The same answer again is accepted, and the system's check then asks for a second person (DL4). Cost: a rare extra question | **B:** no list. Cost: a file with a few odd lines is left to handwork |
| **DL4** ✅ | Should the system's own check see a wrong side (F3)? | **A: yes, a new doubt in `checkListAgainstFile`: `number_other_side`** (AC7). It protects against any list, made here or by hand. Cost: one more doubt code in four places; now and then a second person for a right list with odd lines. ⚠ **It is a second line of defence, ⛔ a proof:** on a short statement of a bank like Axis it misses about half (F5a). DL2 is what protects there. ⚠ Row `7-27` changes the same function: build one after the other | **B:** no. Cost: one wrong answer in DL2 can put a whole file's numbers on the wrong payments, unseen. That is no longer the "rare case" the Panel accepted: **B would need the Panel** |
| **DL5** ✅ | What does it leave on the computer? | **A: nothing. "Copy the list" puts it on the clipboard, to be pasted.** "Save as a CSV file" is the second choice. Cost: the clipboard keeps the list until something else is copied; the program says so. ⚠ Windows can keep a clipboard history and copy it to other computers: both must be off (AC10) | **B:** always a file. Cost: a file to delete each time |
| **DL6** ✅ | A file whose balances or dates do not prove it? | **A: no list; the program says why and what to do** (a shorter statement; Excel or CSV). Cost: a file with a damaged balance is still made by hand | **B:** a list anyway, marked "not proved". Cost: a list that may be misread, on which a second person must compare every line |
| **DL7** | A locked Excel file? | ✅ Accepted as proposed (staff save a copy without the password), **and not needed under DL1 B:** the program opens it with its password, as the server does. *Read as:* no extra copy | - |
| **DL8** ✅ | A payment that prints two different numbers, or a 16-character word with nothing that says NEFT? | **A: the program shows what is printed; the person picks one, or none.** ⛔ No box to type in. Cost: a few clicks; and "none" sends the list to a second person, because the check then says `number_missing` | **B:** always left empty. Cost: each such list goes to a second person, and that member looks unpaid until a trustee decides |
| **DL9** ✅ | What form? | **A proper Windows app:** an installer and its own window. Cost: a new, large tool to maintain; Windows warnings. ⚠ The question named a yearly certificate as the way to weaker warnings: F12 says that it would not help here (DL11) | A folder with a start file and a page in the browser |
| **DL10** ✅ | How does it reach the computers? | **BigDev copies it to each one. No version is shown.** Windows only. Cost: nobody notices an old copy. The system's check still refuses wrong dates and amounts, but a wrong payment number can pass | The statement's page names the current version. Staff download it from the admin site |
| **DL11** ✅ | Sign it? | **A: no.** Cost: Windows warns at the first start ("Unknown publisher"); BigDev, who installs it, passes that once on each computer | **B:** a certificate. Cost: a yearly price, and the warning stays (F12) |
| **DL12** ✅ | Where is it built? | **On a Windows machine, later and separately** (BigDev's own answer). Cost: until then lists are made by hand, and Row 81 (l) stays open | A GitHub job on a Windows machine (was proposed). This Mac |
| **DL13** ✅ | How does it know the drive's days? | **A: staff type the first and last day, which the statement's page shows.** Cost: two dates to type; a wrong one is caught by the system's check, as missing or added deposits | **B:** it lists every deposit in the file. Cost: questions about payments of other months, and more of the family's money on the clipboard |

**Gate (template section 0): the author's.** How a tool for staff works, and one more reason for a second person, which `-692` Q2 A already asks for when *"the system has a doubt"*. With DL2 A and DL4 A a whole file on the wrong side needs a person who misreads three payments the same way AND a file that shows no sign (F5a): still the "rare case" that the Panel accepted.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. DL4 adds a reason for a second person to look at a list. For a member who paid: *"If the payment numbers in a list may stand on the wrong
payments, a person looks before the list is used."* Not checked against the Niyamavali.

## Acceptance Criteria

Written for the answers of `-739`. AC1, AC2, AC3, AC8 and AC9 are met on the Windows machine.

**AC1 - The app.** A new workspace app, `apps/statement-list` (`@twt/statement-list`): Electron, for Windows 10 and 11, 64-bit. An installer for one person's account (no administrator needed), and one window.
- The window goes from top to bottom: the days, the file, the password if it is locked, the questions if there are any, the list. "Start again" empties it.
- The days are typed (DL13): both are asked for, the first not after the last. No sign-in, and no data of the Trust in the app.
- Staff English only. Plain and readable at 200%; keyboard and focus as on the admin pages: every new answer takes the focus once.
- ⛔ A version on the screen (DL10). ⛔ An updater.

**AC2 - Nothing leaves the computer.**
- **The window:** `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, `spellcheck: false` (F9), its pages from the app's own scheme (⛔ `file://`), a session that is not kept, and the policy `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'`. The session cancels every request that is not the app's own; new windows, navigation and every permission are refused. The preload gives the window a few named functions, ⛔ `ipcRenderer` itself, and each call is checked for its sender.
- **The program behind it can use the network, and no setting of Electron forbids that.** What holds there is a test on the BUILT files: in the main bundle no `net`, `tls`, `http`, `https`, `http2`, `dgram`, `dns`, `undici` or `child_process`, no `fetch(`, no `electron.net`, no Postgres, no logger. The PDF library's own files hold `fetch(` for files given by address: ours gets bytes only, and the test names those two files as the one exception.
- ⛔ A crash reporter, `autoUpdater`, `shell.openExternal`, a log. Electron's fuses: `RunAsNode`, `NODE_OPTIONS` and the inspect arguments off, only the packed app is loaded.
- **Seen once on a real Windows computer:** Windows' Resource Monitor shows no connection of the program from choosing a file to copying the list; and with the network cable out it works the same.
- **What it leaves (F8a):** its profile is a folder in the temporary directory, removed at the end, and at the next start if the last one crashed. ⛔ No file's name, content or password is written anywhere but in the CSV that a person saves. The password box is cleared as soon as the file is open or refused.

**AC3 - The file.** One PDF, CSV, text or Excel file, read by the **server's own code, unchanged**: `openStatement` with the password typed, `rowsOfFile` with `keepNear`, `withinTime`, `proveTable`. So the kind comes from its bytes, and the limits of time and memory hold as on the server.
- Locked, PDF or Excel: it asks for the password; a wrong one says so and asks again. `not_opened` is no wrong password: "try again".
- `addedOn` is today's day in India. The days typed are the `window`.
- The window says that it is working before the reading starts.
- Each case has its own words (table below): a picture or scan; not a statement; no headings, or two tables; the balances do not follow; more than 366 days; too large or took too long. ⛔ A library's message, or a cell, in any of them.

**AC4 - The numbers.** For each deposit (`change > 0`, not reversed, inside the days: exactly those that `checkListAgainstFile` asks for):
1. what `findPaymentNumber` finds on the payment's own line;
2. else, when a side is known, what it finds in the own text joined with ALL the text on that side, in printed order. ⭐ Joined, because a number may be broken over the two;
3. `two` or `unsure`: shown to the person with the numbers that are printed there (DL8);
4. nothing found: empty. If the payment names a channel it is listed under "look at these".
- ⛔ A number from the other side, "the nearest", or one put in because none was missing. ⛔ A second copy of any of these rules: they are the package's functions. This function is new and pure, in `packages/bank-parsers`, so that its tests stand beside the check's.

**AC5 - The side (DL2, DL3).** Asked only when, for at least one deposit in the days, the two sides give different answers.
- Three such payments, spread over the file (first, middle, last; fewer if there are fewer), money out allowed. Each shows its date, amount and direction, and the two texts as printed. The question is put in words of the FILE: "Which text belongs to this payment?"
- Three answers: above, below, **neither or not sure**. None is preselected, and the program does not say which one it finds likelier.
- Answers that do not agree, or a "not sure": the program says so and lets the person look again and change them. ⛔ One wrong click must not end in asking a family for another file. If it stays so: no list, and the words for it.
- The chosen side leaves MORE payments with a channel and no number than the other: the program asks once more (DL3), naming how many.

**AC6 - The list.** Before it is taken: how many deposits, their total, first and last date, how many have a number, and the marked ones (no number though a channel is named; one number on two payments).
- **The format of `-700`, exactly:** `YYYY-MM-DD,1500.00,512345678901`, one deposit a line, no heading row, no comma in an amount, an empty third value for no number, the number as `savedPaymentNumber` gives it.
- `readList` of the admin site reads the text back to the same deposits, with no problem and none outside the days: a test, for every made-up file.
- More than 5,000: no list, and the words of the add-a-list page. None in the days: it says so, and that staff say it on the statement's page.
- "Copy the list" (it says so if that fails), "Save as a CSV file", "Start again".

**AC7 - ⛔ MOVED to row `7-28` (its story's AC1 is the rule in force: part (a) below was tried and dropped; the counting function is `paymentsWithoutNumber`). The system's check sees a wrong side (DL4).** `checkListAgainstFile`:
- For each paired deposit whose own line does not print its number, note whether the number is printed above or below it. A number is "printed" on a side also when it is broken over the side and the payment's own line.
- **One doubt `number_other_side`, `line: null`, `date` the first deposit's** (the field is required; no word shows it), when (a) numbers were taken from both sides, a number printed on both counting for neither; or (b) all were taken from one side, and that side leaves more payments of the file with a channel and no number than the other side does (F5; money out counts).
- One function counts for this and for AC5's second question.
- The sender and the second person read: *"Many payment numbers may stand on the wrong payment. …"* (table). ⛔ It never says which number, nor that a member entered one. It leads to a second person exactly as the other doubts do.
- ⛔ **Today the second person would not see it:** `getList` hands on a doubt only with its line, or as `left_out_near`. So `TranscriptionResponse` gets `numbers_other_side: z.boolean().optional()`, absent (⛔ false) for whoever may not check, as its neighbours are. `CheckList.tsx` shows the sentence first and opens the whole list, for no line is marked.
- **`readStatementFile` gives the same answer for every file and `READER_VERSION` does not change:** `unchanged.test.ts` passes unedited. The text called `near` stays letter for letter what it is.
- On the samples: the right lists raise it 0 times in 3, the wrong-side lists 3 times in 3, with no number entered by anybody. ⚠ On shorter files it is silent as F5a says: write that in the ADR, ⛔ "the check sees a wrong side".

**AC8 - One set of rules.** The program holds no rule of its own about headings, money, dates, proof or numbers. **The built app, on the Windows machine, gives for every made-up file of the package the same proved lines as the source does on our Node:** the app runs on another Node (24, ours is 22), and on Windows.

**AC9 - Tried on real samples before staff use it** (the epic's third criterion). On BigDev's samples, with the program's own code, on BigDev's computer, counts only: per file, deposits, numbers found, wrong against the CSV or Excel twin, and the answer of 7.17's check. HDFC's and SBI's locked files with BigDev typing the password, or a line that says they were not tried. ⛔ No content of a file in the repository, a log, a test or the story.

**AC10 - The papers.**
- `staff-bank-statement-list.md`: "That program does not exist yet" goes, step 3 becomes the program, with how to tell the side in a file; what stays on the computer (the bank's file in the downloads folder and the bin; the clipboard; a saved CSV); the new doubt in its table. Rule 2 (no website) stays as it is.
- **A new part for BigDev:** how to install it, the Windows warning, the list of computers that have it, **Windows' clipboard history and its sync between devices turned off on each,** and: a change to the reading rules means a new copy on every one of them (DL10: nobody else would notice).
- A new ADR: the first desktop app; why Electron (it runs our reader as it is); what bars the network and what does not (AC2); no certificate; no updater. ⚠ Electron supports its last three major versions only, about half a year: say what is done about that. ADR-0033 gets an addendum (F3, DL4, F5a). `packages/bank-parsers/README.md` names the new user of its functions.

### Words (staff, English). APPROVED 2026-12-30 (`-739`), the rows marked NEW too

| Where | Text |
|---|---|
| The care line on the statement's page (`file.care`) | ⛔ **Not changed.** BigDev approved a new one for DL1 A, where the list was made on a web page. Under DL1 B the present line is right: *"… upload it to any website or online AI …"* |
| Top of the window ("page" became "program") | This program makes the list of deposits on this computer. The file and its password are not sent anywhere. |
| Password | This file is locked. Enter the password shown on the statement's page. · That password does not open it. |
| NEW: the days | The drive's days, as the statement's page shows them · First day · Last day · Enter both days, the first one first. |
| NEW: the file | Choose the bank's file · Reading the file… |
| NEW: not opened in time | The file could not be opened just now. Try again. |
| NEW: none | The bank's file shows no deposit in these days. Say so on the statement's page. |
| Side | Some payment numbers are printed on another line than their payment. Open the bank's file and find this payment. Which text belongs to it? · The text above · The text below · Neither, or I am not sure |
| Answers differ, or not sure | The answers do not agree, or one is not sure. Look at these payments in the bank's file again. If it stays so, no list can be made from this file: ask the family for Excel or CSV from the bank. |
| Ask again | With this answer, {count} payments name UPI, IMPS, NEFT or RTGS and have no number. Look at the file again: does the text stand above the payment, or below it? |
| Two numbers | Two numbers are printed at this payment. Which one is the payment number? · None of these |
| Not a statement | This is a picture or a scan. · This does not look like a bank statement. |
| Headings | The columns of this file could not be told apart. Ask the family for Excel or CSV from the bank. |
| Balances | The balances in this file do not follow from one line to the next, so no list can be made from it. Ask the family for Excel or CSV from the bank. |
| Dates | This statement covers more than a year, or its dates cannot be right. Ask the family for a statement of the days of this drive only. |
| Limits | This file is too large, or could not be opened. Ask the family for Excel or CSV from the bank. |
| Done | {count} deposits, {total} in all, from {first} to {last}. {numbers} have a payment number. · Copy the list · Save as a CSV file · Start again |
| After copying | Copied. Paste it on the statement's page. The list stays on the clipboard until you copy something else. |
| The new doubt (AC7) | Many payment numbers may stand on the wrong payment. Check in the bank's file whether the text of a payment stands above its line or below it. |
| The same doubt, in the runbook's table | If the text stands on the other side, make the list again and choose that side. If the list is right, send it to a second person. |

## Tasks / Subtasks

- [ ] **Task 0 - Before any code**
  - [ ] 0.1 `git fetch`; re-take the NUMBERS; has row `7-27` or `7-18` started? They touch `check-list.ts` and `prove.ts`. Full `pnpm install`.
  - [x] 0.2 DL1 to DL10 and the words: `-739`. Commit that entry alone, before any code.
  - [x] 0.3 DL11 to DL13 and the words marked NEW: `-739` items 9 and 10.
  - [ ] 0.4 ⚠ **On the Windows machine, before Tasks 4 and 5:** an empty app with its installer, started once on ONE real office computer. If Windows or its virus scanner stops it, tell BigDev before more is built.
- **Task 1 - ⛔ MOVED to row `7-28`: the server's check first** (AC7). When this story starts, 7-28 has landed: take its counting function for AC5's second question
  - 1.1 A failing test: a made-up PDF with its text above, a list made with the text below, nothing entered: `agrees` with no doubt today.
  - 1.2 `withNear` also hands on the text above and below (⛔ `near` unchanged); the counting function; the doubt.
  - 1.3 The code in `TRANSCRIPTION_DOUBTS` (domain), `LIST_DOUBTS` (contracts), the staff words, the new field `numbers_other_side`, `statement-lists.handlers.ts` (`getList`; the sender's view needs nothing), and `CheckList.tsx`. ⛔ Not through its table of words for a line. `reconciliation.test.ts` pins the two lists of codes together. No migration: `doubts` is `jsonb` with no list of codes. Check `openapi/v1.yaml`.
  - 1.4 The mirrored case (text below, list from above); numbers from both sides; a right list with one odd line; a CSV; the checker's page with this doubt alone; the 5,000-line case of `work.test.ts` still in time.
- [ ] **Task 2 - The reader without the server around it** (AC2; F8)
  - [ ] 2.1 `UUID_REGEX` to a file of its own in `packages/domain/src/`, given on by `db.ts` as before (11 files name it: none changes).
  - [ ] 2.2 The app's build (esbuild): `@twt/domain` is replaced by a small file of the app that gives `bankStatement` and `contribution` from their own files. ⛔ No other change to the package's imports, ⛔ to `open-file.worker.mjs`. It is bundled by itself beside the main file, with the PDF library's `pdf.worker.mjs`.
  - [ ] 2.3 The test of AC2 on the built files. Prove it red with the barrel put back.
- [ ] **Task 3 - The list** (AC4, AC5, AC6): a pure function in the package, from proved lines, days, side and picks to the list and its marks, with the payments to ask about. Tests on made-up files built to break it: text above, below, both and centred on the date; a number broken over two lines; a page break between a payment and its text; money out between deposits; NEFT; two numbers; one number twice.
- [ ] **Task 4 - The app, on the Windows machine** (AC1, AC2, AC3): the workspace app with its lint, typecheck, build and test scripts; the main file, the preload, the window (React, as the admin site); the messages between them checked with zod. The pure parts (what is asked next, the words for each answer) apart from Electron, so that vitest runs them.
- [ ] **Task 5 - On Windows** (AC2, AC8; DL12), on the machine where it is developed: build, the installer, and the built app driven by Playwright's Electron support: a made-up locked PDF from choosing to copying, the blocked requests, every fixture of AC8, an empty profile afterwards. Write the commands into the app's README: no CI job runs them. Then the two looks of AC2 on a real office computer; write who, when and what was seen.
- [ ] **Task 6 - Real samples** (AC9), counts only: the samples are on BigDev's Mac, git-ignored; how they reach the Windows machine is BigDev's to say (⛔ by e-mail or a website).
- [ ] **Task 7 - Papers** (AC10), `microcopy` gate, then review; the full gate once, after all review chunks. Row 81 (l) and the epics get their dated lines at landing.

## Tests

- **Prove red:** undo each fix and see its test fail: the doubt (AC7 a and b, each by itself), the three answers that must agree, the second question, "joined, not alone", the days, the network test of AC2, the emptied profile. Say "proved red" only for those that were run so.
- ⛔ Made-up data only. New shapes go into `packages/bank-parsers/tests/support/files.ts`.
- **End to end:** a made-up PDF → the program's list → `readList` → `checkListAgainstFile`: `agrees`, no doubts, for the text above and for the text below; and with the wrong answer given twice: `number_other_side`. ⚠ The made-up file must hold payments that show the sign (F5a), else this leg proves nothing.
- `tests/work.test.ts` and `open-file.test.ts` fail on a busy machine: check the load first, and run the package alone before calling a red a fault.

## Dev Notes

### Do not
- choose a side by F5's sign, by "the nearest line", by where a page ends or by spacing (F6; `-689`);
- help `readStatementFile` to read more files, or touch `READER_VERSION`;
- copy a rule about headings, money, dates, proof or numbers into the app;
- relax the 366 days, add OCR or photos (`2026-12-27-678`), a bank by name, or a box to type a payment in (`-690` item 2);
- send the list to the statement's page by any channel but the person's own copy and paste; the program knows no address of ours.

### Traps
1. **Compare with a twin by date, amount AND balance, ⛔ by position.** Axis's CSV starts one line later than its PDF: compared by position the WRONG side looked right in 44 of 47 deposits. It happened while this story was written.
2. A right list and the server's check share their rules, so "the check passes" does not prove the numbers. Only a twin does (AC9).
3. The app runs on Electron's Node, ⛔ ours: AC8's run is what shows that they agree. ⚠ `electron` asks for `@types/node` 24; modules are hoisted here (`.npmrc`): check that the other packages still get 22, by the full typecheck.
4. Since version 42 `electron` fetches its program at the first run, ⛔ at `pnpm install`: the ordinary CI jobs do not need it. No test of the ordinary jobs may start it.
5. The app's two bundles need `require` where a library is old CommonJS (`createRequire` in a banner; the trial did so). The thread's file must lie beside the main file: `open-file.ts` looks for it there.
6. A list pasted into Excel loses its long numbers; the clipboard way avoids it. Keep that order in the runbook.
7. Gates: the wording gate reads admin code, test ids and comments ("report", "receipt", "invoice" fail). It does not read a new app: add `apps/statement-list/src` to `microcopy.yaml`'s `code_globs`. `@twt/admin` runs vitest 3, `bank-parsers` vitest 2.
8. Paths: Windows writes `\\`; a file name may hold Hindi letters. Read the file by the path that the dialog gives, and never show or keep that path.
9. A comment that holds two asterisks followed by a slash closes a block comment.

### Files

| Change | Files |
|---|---|
| New | `apps/statement-list/*` · `packages/bank-parsers/src/`: the list function and the count of AC7 · the file of `UUID_REGEX` · the ADR · tests |
| Changed | `packages/bank-parsers/src/{check-list,pdf-rows,index}.ts`, `README.md` · `packages/domain/src/{db,ids/index,schema/statement_transcriptions}.ts` · `packages/contracts/src/reconciliation/statement-transcription.ts` · `apps/api/src/modules/reconciliation/statement-lists.handlers.ts` · `apps/admin/src/modules/bank-statements/{CheckList.tsx,i18n-en.ts}` · `microcopy.yaml` · `pnpm-lock.yaml` · the runbook, ADR-0033, `openapi/v1.yaml` |

**Current behaviour that must stay**
- `rowsOfFile` / `pdfRows` without `keepNear`: every branch that answers `ambiguous`. The upload and the matcher rest on it.
- `checkListAgainstFile`: `disagrees` before any doubt; the pairing; the five doubts and their order; `StatementReaderBusyError` for a file that was not opened.
- `open-file.worker.mjs` runs without a TypeScript loader and without the server's environment.
- `OpenFile.tsx` is not touched: staff copy the password there and paste it into the program.

**Other rows:** `7-27` (the check's two seconds) changes `check-list.ts` and its caller: ⛔ at the same time as `7-28` (once Task 1 here). `7-18` may change `settlement-read.ts` and what a statement covers: no clash seen. `7-22`, `6-43`, `13-9a`: 7.22 changes `openapi/v1.yaml` (looked up 2026-12-30: no other shared file); 6.43 will.

### Libraries
**New, pinned exactly:** `electron` 45.8.3 and `electron-builder` 26.18.0 (npm, 2026-12-30; both MIT), `@electron/fuses`: build tools of the new app only. Look the versions up again at the start. The reader's own libraries do not change.

### Go-live (Row 81 (l))
Met when this has landed and AC9's counts are recorded. ⛔ Not met by it: the deployment (a), the real safety scan (i): until row `7-23` lands staff open files that nothing has checked.

Also needed before the first real drive: the program installed on the office computers, and the clipboard settings of AC10.

The admin site's address (`infra/dokploy/compose.yaml` sends only `/admin` to it) is **not this story's**: row `14-8`, minted by `-739`.

### References
`2026-12-27-689`, `-690`, `-691` · `2026-12-28-692`, `-693`, `-700`, `-706` · `2026-12-29-713` · `2026-12-30-739` · Stories 7.17, 7.19, 7.24 · `packages/bank-parsers/README.md` · `docs/runbooks/staff-bank-statement-list.md` · epics.md, Story 7.26 · roster Row 81.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-30: ultimate context engine analysis completed - comprehensive developer guide created. The code was read; scratch scripts ran on BigDev's real samples, counts only; a scratch page ran in Chromium and WebKit. No repo code, no test suite.
- 2026-12-30 (v1.1): validated. Trials in a scratch folder: both PDF builds on Node; a two-entry `vite build` under the policy in Chromium 148 and WebKit 26.4 (locked PDF, worker `fetch` with and without the header, `.mjs` type); `vite dev` under the policy; locked `.xls` / `.xlsx`; F5a on the real samples, counts only. Not run: real nginx, the repo's test suites.
- 2026-12-30 (v1.2): BigDev's answers. Trials: the reader bundled and run from an empty folder on plain Node, then inside Electron 45.8.3, unpacked and packed, on a Mac: made-up locked PDF, locked Excel, CSV. ⛔ Not tried: Windows, the installer, the window.

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created. DL1 to DL8 and the words proposed. Found: a list made with the wrong side passes 7.17's check (F3). Not validated |
| 2026-12-30 | 1.1 | Validated, 9 must-fix and 12 smaller applied: the `legacy` PDF build; a third answer and a second look at the side question; what DL4's doubt misses (F5a); the second person must see it; the care line and rule 2 forbade the page; limits a page can keep; `prove.ts` split; the policy put in at build; the admin address |
| 2026-12-30 | 1.2 | BigDev's answers (`-739`): a Windows app on each office computer, copied by BigDev, no version shown; DL2 to DL8 and the words as proposed. AC1 to AC3, AC8, AC10, tasks, traps and files rewritten; the page of v1.1 is gone. DL11 and DL13 as proposed; DL12: the app is developed later, separately, on a Windows machine; Tasks 1, 2.1 and 3 do not wait for it |
| 2026-12-30 | 1.3 | AC7 and Task 1 moved to row `7-28`, to be built now (dated line in `-739`) |
| 2026-12-31 | 1.3 | Dated line: the reader's functions changed their form in Story 7.27 |
