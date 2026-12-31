---
baseline_commit: 2cdcda6a5
---

# Story 7.25: The family can open and send its statement `[CORRECTIVE]`

Status: ready-for-dev

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 7.25 at 2cdcda6a5 (= origin/main, fetched), worktree .claude/worktrees/7-25-family-opens-statement,
branch story/7-25-the-family-can-open-and-send-its-statement (no upstream set: push the first time with an explicit refspec). `pnpm install` was NOT run there.
v1.1 (2026-12-31) - NO CODE for sending a statement (BigDev; `2026-12-31-760`, committed alone). DL3 and DL4 fell away, and with them the code panel, its hook and six texts. One route of the server changes.
v1.2 (2026-12-31) - DL1, DL2, DL5, DL6, DL7 ANSWERED, all A (BigDev; `2026-12-31-761`). BigDev has read the Hindi ("Hindi is fine").
v1.3 (2026-12-31) - "There is no hurry" goes from Home's line and from the page (BigDev; `-761`, dated line).
v1.4 (2026-12-31) - the page's first line (`intro`) goes whole (BigDev; `-761`, second dated line).
v1.5 (2026-12-31) - the line on Home and on the page asks for statements at regular intervals (BigDev; `-761`, third dated line).
v1.6 (2026-12-31) - that line says "twice a week" (BigDev; `-761`, fourth dated line); its Hindi is approved.
v1.7 (2026-12-31) - the Panel has RULED (`2026-12-31-762`, Trustee-ratified, DR + KB): Q1 A, Q2 A. The words below are in force.
OPEN: nothing. Every question is answered.

NUMBERS, seen 2026-12-31 over main and the local branches. Re-take each one immediately before writing it:
  decision id: next free -763 | migration: NONE | permission key: NONE | feature flag: NONE | new route: NONE | contract field: NONE
  ⚠ Branch 2.8 has taken decision id -760 too (seen 2026-12-31). Whichever lands second renumbers: here -760, -761 and -762 with every mention (story, note, epics, Row 81, ledger, the words test of Task 7).
  ADR: none | roster row: none new (Row 81 (k) gets a dated line at landing) | ledger letter: 2026-12-31cc (all before it are taken)

ORDER: 7.18 has landed (PR #457), so the wait set by `-745` is over.
  Open branches that touch the same files: 5.15 (`(tabs)/index.tsx`, `app/_layout.tsx`, `top-bar-titles-render.test.ts`), 2.8 (`(tabs)/index.tsx`, `memorial.json`). Small merges, no order needed.

"Read" = read in the code at 2cdcda6a5. "Seen" = seen on the emulator by Story 7.19. "Inferred" = follows from the code, not run. Nothing was run for this story: Task 0 does that.
Line numbers drift, so functions are named instead.
-->

## Story

As a **nominee whose drive is open or being checked**,
I want to find the page for my bank statement in the app, and send the statement there without a code,
so that I can send the statement myself, weeks after the claim was filed.

**Done when:** on the first day of its drive, a family signed in with the member's account sees a button on Home. It opens the page, the family chooses a file, and the file is taken: weeks after the claim was filed, with no code. A locked file
whose password took ten minutes to find works too. Nothing on the page tells the family to wait when waiting cannot help.

**Mostly the phone app.** On the server one route stops asking for the code and gets a limit per member (AC4). No migration, no new route, no contract change. If more seems necessary, stop and ask.

## What was found (this shapes the story)

| # | Fact | Where |
|---|---|---|
| F1 | Nothing opens `(nominee)`. The page itself works | read; seen (`7.19-D1`) |
| F2 | The upload route wants a fresh `claim_handover` step-up, which lasts 5 minutes. Without one it answers `403 auth.step_up_required`, and the page says *"try again in a little while"* | read: the route's `preHandler`; seen (`7.19-D2`) |
| F3 | The step-up was taken over from claim filing (9.1 decision 3, 9.3 D4); no entry weighed it for this page. It goes (`-760`) | read |
| F4 | `GET /member/nominee-console` without `with=` answers whether there is a page, with ⛔ no account number and no decryption. For nearly everybody it ends after one query | read: `nomineeConsole`, `resolveActiveNomineePool` |
| F5 | That read counts a drive from the day it opens (`live`) until it is Verified (`closed`, not `settled`), as `-746` asks. The session is the DECEASED member's: the family is signed in with that account | read: `STATEMENT_POOL_STATES` |
| F6 | ⛔ **The page goes blank when the answer is "no".** `NomineeConsole` returns `null`, on a page without a bar or a back button. The server also answers "no" for any fault of its own | read: `resolveNomineeConsoleView`; the handler's catch |
| F7 | ⛔ **The same "no" can come in the middle of an upload.** The page asks again every 60 seconds. One "no" takes the upload off the screen, and with it the held file and the typed password | read: `useNomineeConsoleQuery`; inferred |
| F8 | The route has ⛔ no limit of its own. The code was a weak one: without it a signed-in phone could send 5 MB files, each opened and read by the server, as fast as the general limit per address allows | read: `registerReconciliationRoutes`; compare `memberWrite` in the memorial's routes |
| F9 | `closingHandoverOn` cancels the step-up of a nominee found not to be entitled. Until now that also stopped them sending a statement; it no longer does (told in `-760`) | read: `nominee-handover.ts` |
| F10 | ⛔ **"People who have helped so far" lists the wrong drive.** `PoolContributorList` reads the signed-in member's own drive as a PAYER. A family would mostly read *"You have no live pool right now"*, or the names of another family's drive | read: `resolveMemberLivePool`; `deferred-work.md`, 9.1's review |
| F11 | *"Where each pool stands … is being prepared"* promises a view that no row builds, and points at the list of F10 | read: `status_slot.*` |
| F12 | After 7 days without a statement on an open drive the page says *"Someone from our team is looking after today's reconciliation for you, so nothing waits on you."* Staff get a line on the review list, and cannot do anything without the family's file. `-652` (second dated line, item 2) took it off closed drives for that reason | read: `takeover.*`, `computeStaffTakeover` |

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-31-746`** (Trustee-ratified): *"Family should have option to upload both account statement from first day itself."* The app asks on the statement page, and staff phone.
- **`2026-12-31-747`** (Trustee-ratified): the family sees its whole account number on that page. ⛔ On Home it does not.
- **`2026-12-27-683`** (Trustee-ratified): the words for a refused photo and a locked file. ⛔ Not a word changes.
- **`2026-12-27-681` DL4:** staff never ask for a file's password, so a locked file can come only from the family.
- **`2026-12-31-745`**, sixth dated line: the account numbers are not saved on the phone.
- **`2026-12-31-762`** (Trustee-ratified, DR + KB): *"Q1 A, Q2 A"*: the line and button on Home, `intro` gone, the four texts.
- **`2026-12-31-760`** (BigDev, *"B"*): no code for sending a statement. Claim filing, its papers, bank details and the memorial keep it.
- **`2026-12-27-685`:** both gaps in one story; every new sentence for a family is the Panel's. Its asking for the code is narrowed by `-760`.

## Decisions - ANSWERED, all A (`2026-12-31-761`)

| # | Question | A (⭐ CHOSEN) | B |
|---|---|---|---|
| **DL1** | How does Home know? | **The console's own read, asked without the accounts** (F4). *Cost:* one more small request each time Home comes to the front, for every member; if the server has a fault, the button is missing until the next time. | A route of its own that says yes or no. *Cost:* route, contract and tests for the same answer. |
| **DL2** | Where on Home? | **High: right below the "My Pool" card and its two links.** *Cost:* above the Trust's other requests, on that one account. | Beside "A few words about them", far down. *Cost:* a family may not find it. |
| DL3, DL4 | When the code is asked for; one panel for it | **Fell away** (`-760`). | |
| **DL5** | The list of helpers and the "being prepared" box (F10, F11) | **Both come off the page.** *Cost:* the family does not see in the app who helped; the drive's public page shows it. Narrows Story 9.1's first criterion. | Build the family's own list now. *Cost:* a new server read, contract and tests: as much work again as the rest of the story. |
| **DL6** | The box "Someone from our team is looking after …" (F12) | **It comes off open drives too.** The line on the staff's list stays. *Cost:* after a quiet week the page says nothing of it. Narrows Story 9.1's takeover criterion. | Leave it. *Cost:* every family that sends nothing for a week reads something that is not so. |
| **DL7** | Two older gaps that real families would meet | **Both closed here:** the phone's copy of the file is deleted once it was sent or refused; an upload that hangs ends after two minutes (`UPLOAD_TIMEOUT_MS`). *Cost:* a file given up after two minutes may have arrived; sending it again does no harm. | Left in `deferred-work.md`. *Cost:* bank statements stay in the app's cache; the wheel can turn for ever. |

**The Panel gate (template section 0), applied; both questions RULED (`-762`).** Where the button stands, whether a code is needed and what comes off are the author's. What the family READS is the Panel's:
`trustee-panel-routing-note-2026-12-31-7-25-the-way-to-the-statement-page.md`. **PQ1:** the words on Home (one line that asks for a statement twice a week; the same with a line while a statement is needed; others). PQ1 also holds the page's first line going. **PQ2:** the four texts below. The note tells the Panel of `-760`, DL5 and DL6.

### Words (RULED, `2026-12-31-762`: ⛔ not a word is changed)

Home: `upload.intro` and `upload.title`. ⭐ `upload.intro` gets new words (BigDev, `-761`, third and fourth dated lines), on Home and on the page:

| Key | English | Hindi |
|---|---|---|
| `upload.intro` (page and Home) | *"Please share your bank statement twice a week, so that we can match it with the contributions."* | *"कृपया हफ़्ते में दो बार अपना बैंक स्टेटमेंट साझा कीजिए, ताकि हम उसका मिलान योगदानों से कर सकें।"* |

`intro`, the page's first line, goes whole, with nothing in its place (`-761`, second dated line): the key and its line in `NomineeConsole.tsx`.

It asks; nothing depends on it, and no reminder is built. ⛔ Other pages keep *"There is no hurry"*, and the `fursat-pressure` rule goes on allowing it. New keys in `nominee-console`:

| # | Key | English | Hindi |
|---|---|---|---|
| 1 | `upload.error.call_us` | *"We could not share your statement this time. Please call us and we will help."* | *"इस बार हम आपका स्टेटमेंट साझा नहीं कर पाए। कृपया हमें फ़ोन कीजिए, हम मदद करेंगे।"* |
| 2 | `upload.error.checked` | *"The payments to your family have been checked. We do not need another statement. Thank you."* | *"आपके परिवार को मिले भुगतानों की जाँच पूरी हो चुकी है। अब हमें कोई और स्टेटमेंट नहीं चाहिए। धन्यवाद।"* |
| 3 | `page.not_opened` | *"We could not open this page just now. Please try again in a little while, or call us."* | *"हम अभी यह पन्ना नहीं खोल पाए। कृपया थोड़ी देर बाद फिर कोशिश कीजिए, या हमें फ़ोन कीजिए।"* |
| 4 | `page.nothing_here` | *"There is nothing to do here just now. If we asked you for a statement, please call us."* | *"अभी यहाँ करने के लिए कुछ नहीं है। अगर हमने आपसे स्टेटमेंट माँगा है, तो कृपया हमें फ़ोन कीजिए।"* |

*"Try again"* / *"फिर से कोशिश करें"* is the memorial's (`view_missing.retry`), copied into this namespace.

## Policy meaning (AI-10-1)

**No predicate on a benefit is introduced or changed.** What a family receives does not depend on whether it opens this page. In the family's terms, the one new condition is: *"While my drive is open or still being checked, I find the page for my statement on Home, and I can send it whenever I am signed in."*
Not checked against the Niyamavali, because it decides no benefit. **No detection pattern changes** (AI-11a-4), so no both-directions tests are owed.

## Acceptance Criteria

**AC1 — the way in.**
**Given** the account of a member whose drive is open, or closed and not yet Verified
**When** Home is in front
**Then** it shows the two texts of PQ1 as one line and one button, and the button opens `/(nominee)`
**And** it is there from the drive's first day, and goes once the drive is Verified, without the app being restarted
**And** nobody else sees it: any other member, a field worker, nobody signed in, or the next person after a change of account
**And** ⛔ no account number is asked for, held or shown by Home, and the answer is not saved on the phone.
A re-read that FAILS keeps the last answer: a missing button is the worse mistake, and AC2 covers a stale one.

**AC2 — the page opens on something, always.**
**Then** the page has the app's bar with its back arrow, titled `upload.title`, and no text runs under the status bar
**And** when the read fails or takes too long: text 3, *Try again*, and the helpline button
**And** when the answer is "no": text 4, *Try again*, and the helpline button. ⛔ Never a blank page.

**AC3 — nothing takes the upload away.**
**Given** a file that is on its way, or waits for its password
**When** the console's next answer is "no", or fails
**Then** the upload stays as it is, with its file and password. The server's answer to the upload itself says what is so. Once nothing waits, the page follows the console again.

**AC4 — no code.**
**Given** the signed-in account of a member whose drive takes statements, and no `claim_handover` step-up, or one that has lapsed
**When** a statement is sent, with or without a password
**Then** it is taken as today: same checks, same answers, same events
**And** a request without a session is still refused, and so is the account of anybody without such a drive
**And** claim filing, its papers, bank details and the memorial still answer `auth.step_up_required` without a fresh code
**And** the route has the per-member limit other member writes have (`writeRateMax` a minute, counted after the session check). Over it: 429, before the file is read.

**AC5 — one file, one choice.** A locked file whose password is typed ten minutes later is sent without being chosen again (built in 7.19; until now the lapsed code stopped it). It works on a phone that has emptied its cache meanwhile.

**AC6 — "try again in a little while" only where waiting helps.** All answers of the route:

| Answer | What the family reads |
|---|---|
| `reconciliation.no_active_pool` (404) | text 2; the held file is forgotten and no file button stays |
| `reconciliation.empty`, `reconciliation.no_file` (400) | the words for a file we could not accept (`upload.error.quarantined`) |
| the picked file is gone from the phone and was not held | the same words: choosing it again is what helps |
| `reconciliation.password_malformed` (400) | `upload.password.wrong`, on the password screen, the file kept |
| too large · quarantined · not a statement · locked · wrong password · the account | as today |
| `storage_unavailable`, `append_contention` (503), 429, any other 5xx, no connection, 401 | *"… try again in a little while"*, as today |
| any other 4xx | text 1 and the helpline |

A 401 stays with waiting: on a poor connection the app sends no token, and the next try works (read: `refreshAccessToken`).

**AC7 — the three boxes** (DL5, DL6). The list of helpers with its heading, the "being prepared" box and the "looking after" box are gone from the page, and their unused texts from both languages. The staff's review list is untouched.

**AC8 — it can be read and used by everyone.**
The waiting line is an announced status, ⛔ a `progressbar` without a value. Texts 1 and 2 are said aloud when they appear. At letter size 2.0, in Hindi, no word or vowel sign is cut, on Home too, and the keyboard covers neither the password field nor its button.

**AC9 — nothing is left behind.**
The file's bytes and the password are forgotten after a final answer, and when the page closes. The picker's copy is deleted after a final answer, and kept while a password is awaited.

**AC10 — the helpline's page tells the truth.** `helpline-bank-statement-files.md`: the ⚠ about row `7-25` goes; where the button is; that the phone must be signed in with the MEMBER's account; that no code is needed, and nobody from the Trust asks for one there; what to say, also to *"how often?"* and *"must I?"* (nothing depends on it; after the close a full statement is needed).

## Tasks / Subtasks

⛔ **Tests run on the server (`twt-test`), never on the Mac.** No answer is waited for.

- [ ] **Task 0 — before any code**
  - [ ] 0.1 Fetch, rebase if `main` moved; `pnpm install` in this worktree; re-take the numbers in the header.
- [ ] **Task 1 — the server** (AC4)
  - [ ] 1.1 `modules/reconciliation/routes.ts`: take `requireMemberStepUp` off the member route, with its constant and import; add the limit (copy `memberWrite` from `modules/memorial/routes.ts`: `perMemberKey`, `hook: 'preHandler'`). ⛔ The staff route keeps its own step-up.
  - [ ] 1.2 Comments that say the upload needs the code: `reconciliation/routes.ts` and `handlers.ts`, `nominee-console/routes.ts` and `handlers.ts`, `self-verify/routes.ts`, `member-auth.handlers.ts` (`stepUpRequest`), `packages/domain`: `nominee-console/read.ts`, `claim/nominee-handover.ts`; `packages/api-client`: `memberUploadBankStatement`. ⛔ Comments only in those.
  - [ ] 1.3 Tests: a statement with no step-up and with a lapsed one is taken; no session 401; no drive 404; the 429. `handover(…)` goes out of `upload-core.spec.ts` and `_journey.ts` where only the statement needed it: ⛔ left in, no test would notice the code coming back.
- [ ] **Task 2 — the upload's answers** (AC5, AC6, AC9)
  - [ ] 2.1 The answers of AC6 as pure functions in `upload-view.ts`, and in the component where each leads: words, stage, helpline button, whether the file is kept.
  - [ ] 2.2 DL7: `withTimeout(…, UPLOAD_TIMEOUT_MS)`; delete the picker's copy after a final answer.
- [ ] **Task 3 — the page** (AC2, AC3, AC7)
  - [ ] 3.1 `resolveNomineeConsoleView` tells "no" from "the read failed"; the read gets a limit (`CALL_TIMEOUT_MS`).
  - [ ] 3.2 The bar: `title` for `(nominee)` in `app/_layout.tsx`, as `(claim)` has. `top-bar-titles-render.test.ts` covers it.
  - [ ] 3.3 While the upload holds something, keep the last console on screen (AC3).
  - [ ] 3.4 Take the three boxes off; delete unused keys in both languages; with the list gone the page is one scrolling column. `contributor-list-render.test.ts` and `family13-11b-scan.test.ts` name this file as a place of the list: change them on purpose, and keep the page in the second one's scan.
  - [ ] 3.5 Correct the stale comments at the top of `NomineeConsole.tsx` and `(nominee)/index.tsx`.
- [ ] **Task 4 — Home** (AC1)
  - [ ] 4.1 `memberNomineeConsoleEntry()` in the api client: the same address without `with=`.
  - [ ] 4.2 `useStatementEntryQuery`: key `['member', 'nominee-console', 'entry', pariwarId, memberId]`, `gcTime: 0`, `staleTime: 0`, `withTimeout`, re-read on focus and on return to the app (copy the shape of `useAnnouncementChannelsQuery`).
  - [ ] 4.3 `<StatementEntry />` in `(tabs)/index.tsx` right after `<SahyogVivranEntry />` (DL2).
- [ ] **Task 5 — reading and hearing** (AC8). `BankStatementUpload.tsx` joins the 13 (b) scan.
- [ ] **Task 6 — records** (AC10): the runbook; `friction-budget.md` (one new row, optional: a statement twice a week; the disposition block also says that the code goes); a row in `docs/tone-review-checklist.md`; `epics.md` (7.25 built; dated notes at 9.1 for DL5 and DL6); `deferred-work.md` (`7.19-D1`, `-D2`, the progressbar item, "lasts 5 minutes" (its cause is gone), 9.1's
  list item, the cache and timeout items discharged by name; `11b.8-D14` in part).
- [ ] **Task 7 — the words** (PQ1, PQ2): put in the ruled words, the new `upload.intro` and the removed `intro` included, with a test that reads them from the entry `2026-12-31-762` (as `statement-refusal-copy.test.ts` does). The microcopy gate, `fursat-pressure` included.
- [ ] **Task 8 — prove it**
  - [ ] 8.1 Unit, render and API tests (below), typecheck after writing them, lint, the wording gates.
  - [ ] 8.2 ⭐ Emulator, Hindi and English, letter size 1.0 and 2.0, with a real API and a made-up drive whose code has lapsed: Home → page → file → read; a locked file with more than five minutes before its password; both accounts one after the other; airplane mode; the drive settled while the page is open; the arrow
    back. TalkBack does not block (`-568`).
  - [ ] 8.3 One full `ci:local` on the server, after the code review.

## Traps

1. ⛔ Do not touch `claim_handover` anywhere else: the same guard protects bank details and the memorial.
2. ⛔ The limit runs AFTER the session check (`hook: 'preHandler'`), or it counts by address and one family's phone can use up another's.
3. ⛔ Do not reuse the key `['member', 'nominee-console']` for Home: its answer has the numbers and is polled. The longer key is still removed by `clearNomineeConsoleCache`, which works by prefix; a test must show it.
4. ⛔ TanStack's `refetch` ignores `enabled`: guard it, or a signed-out Home asks.
5. With a bar above, `KeyboardAvoidingView` needs the page's own `pageY` as offset (`(claim)/shepherd.tsx`).
6. ⛔ No `<Stack.Screen options>` for the bar inside the group's layout: it is re-sent while the group is being left (comment in `app/_layout.tsx`).
7. An upload given up after two minutes is still running and may be filed (`CallTimeoutError`): ask the console again, as after any lost answer.
8. ⛔ The picker's copy must outlive "locked": delete it only after a final answer. The bytes held in memory are the second line, not the first.
9. A mocked Tamagui shows neither cut words nor a covered field. Only the emulator does.

## Dev Notes

### Files

| File (`apps/mobile/` unless said) | Now | Change | Must stay |
|---|---|---|---|
| `components/nominee-console/BankStatementUpload.tsx` | picks, holds and sends a file; password; account; what is asked | AC6, status line, DL7 | all of 7.18 and 7.19: the pick cleared after an answer, requests hidden until a newer answer, password before the file, ruled words |
| `components/nominee-console/upload-view.ts` | pure mapping of answers | AC6 | account and request functions |
| `components/nominee-console/NomineeConsole.tsx`, `console-view.ts`, `useNomineeConsoleQuery.ts` | the page, `null` on "no" | AC2, AC3, AC7 | the 60-second re-read; no numbers saved |
| `components/nominee-console/StatementEntry.tsx`, `useStatementEntryQuery.ts` | — | NEW | |
| `apps/api/src/modules/reconciliation/routes.ts` | session, then step-up | the step-up off, a limit on | the staff route; the order of all later checks |
| `app/(tabs)/index.tsx`, `app/_layout.tsx`, `app/(nominee)/index.tsx` | | entry, bar, comments | My Pool stays topmost (8.2) |
| `packages/api-client/src/index.ts` | `memberNomineeConsole()` | one method | `with=accounts` for the page |
| `packages/i18n/locales/{en,hi}/nominee-console.json` | | four texts and one button in, unused out | the ruled ones, letter for letter |

⛔ Not touched: `packages/contracts`, the memorial's and the claim's screens, `lib/handover-gate.ts`, `use-handover-otp.ts`. In `packages/domain` comments only.

No new library. In use: Expo 55, React Native 0.83.6, expo-router 55, Tamagui 2.1, TanStack Query 5.101. No version question came up, so no web research was done.

### Tests

Extend `bank-statement-upload-render.test.ts` (it runs the component with a real locale and a fake file system) and `upload-core.spec.ts`. Each of these must be red without its line of code:

- the server: taken with no step-up and with a lapsed one; 401; 404; 429; and one claim or memorial route still 403
- the console says "no", or fails, while a file is on its way or waits for its password: nothing is lost; when nothing waits, text 4
- the picker's copy: kept while the password is awaited, gone after read, after "a person will read it" and after a refusal
- an upload that never answers: the words after two minutes, and the console asked again
- every row of AC6, from one table, in both languages; a code the app does not know with 4xx and with 5xx
- Home: shown for yes; not for no, not signed in, a field worker; kept after a failed re-read; gone after a "no"; gone on each of the four account-change paths; nothing written to the phone's storage; the request carries no `with=`
- the page: failed, "no", loading; the bar's title in both languages

### What earlier stories taught

- 7.18 and 7.19 found their screen faults only on the emulator: cut vowel signs, buttons that look like text, a pressed-looking button that is not. Look at the real screen before the review.
- 7.19: the phone empties the app's cache between two sends. `held-file.ts` exists for that.
- The emulator recipe (a seeded drive, a launcher, reading codes) is in 7.19's completion notes. It renews the seeded code every 150 seconds: ⛔ leave that out here, so that a code still asked for would show.

### What this story does not do

| # | Left out | What it means | Where |
|---|---|---|---|
| 1 | Whoever holds the signed-in phone can send a file (`-760`) | Staff can withdraw a wrong one, only until the drive is Verified; nothing in the system notices a made-up file whose balances add up | `-760` |
| 2 | A family that can no longer sign in, because the member's SIM is gone | It must phone. Staff can add an unlocked file only, and the official address for that does not exist yet | runbook says so; count the cases; Row 81 (h) |
| 3 | A text or notification that the page exists | Staff phone (`-746`) | — |
| 4 | The names of those who helped, for the family (DL5 A) | Public page only | `deferred-work.md` |
| 5 | A real safety scan of the file | Still passes every file | row `7-23`, Row 81 (i) |
| 6 | *"Resume failed"* offers only the helpline though its words say one can start again | Older than this story; needs no new words | `deferred-work.md`, 7.19's second review |

### References

- `epics.md`, Story 7.25; Story 9.1 · `.decision-log.md`: `-745`, `-746`, `-747`, `-758`, `-760` (2026-12-31), `-681`, `-683`, `-685` (2026-12-27), `-652` (2026-12-26)
- `7-18-a-late-statement-for-each-family-account.md`, `7-19-read-a-statement-from-any-bank.md`
- `deferred-work.md`: 7.19 development and both reviews; 9.1's code review; `11b.8-D14`
- `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (k) · `docs/runbooks/helpline-bank-statement-files.md`

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-31: Ultimate context engine analysis completed - comprehensive developer guide created. Not validated by a second reader.

### File List
