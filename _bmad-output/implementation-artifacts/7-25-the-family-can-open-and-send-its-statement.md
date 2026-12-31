---
baseline_commit: 2cdcda6a5
---

# Story 7.25: The family can open and send its statement `[CORRECTIVE]`

Status: done

**Landed 2027-01-01:** PR #461 by fast-forward, `8104dce19..45a7f9070`, 39 commits (`scripts/land.sh 461`); the pull request's CI run `53025965253` and `main`'s run `53028417929`, both 57/57. ⚠ Not deployed. Still owed: the tone review of the words.

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 7.25 at 2cdcda6a5 (= origin/main, fetched), worktree .claude/worktrees/7-25-family-opens-statement,
branch story/7-25-the-family-can-open-and-send-its-statement (no upstream set: push the first time with an explicit refspec). `pnpm install` was NOT run there.
v1.1 (2026-12-31) - NO CODE for sending a statement (BigDev; `2026-12-31-763`, committed alone). DL3 and DL4 fell away, and with them the code panel, its hook and six texts. One route of the server changes.
v1.2 (2026-12-31) - DL1, DL2, DL5, DL6, DL7 ANSWERED, all A (BigDev; `2026-12-31-761`). BigDev has read the Hindi ("Hindi is fine").
v1.3 (2026-12-31) - "There is no hurry" goes from Home's line and from the page (BigDev; `-761`, dated line).
v1.4 (2026-12-31) - the page's first line (`intro`) goes whole (BigDev; `-761`, second dated line).
v1.5 (2026-12-31) - the line on Home and on the page asks for statements at regular intervals (BigDev; `-761`, third dated line).
v1.6 (2026-12-31) - that line says "twice a week" (BigDev; `-761`, fourth dated line); its Hindi is approved.
v1.7 (2026-12-31) - the Panel has RULED (`2026-12-31-762`, Trustee-ratified, DR + KB): Q1 A, Q2 A. The words below are in force.
v1.8 (2026-12-31) - VALIDATED (bmad-create-story validate 7.25, a second reader, by reading only: nothing was run). 17 findings, all applied (BigDev: "all"). New: an upload's answer stays on screen (AC3); which answers are final, and when the
  phone's copy goes (AC6, AC9); text 3 also where the phone kept an old answer (AC2); every answer is said aloud (AC8); 10 uploads a minute (AC4). No ruled word changed.
OPEN: nothing. Every question is answered.
v2.0 (2026-12-31) - BUILT (bmad-dev-story). Decision -760 of this story is now -763: Story 2.8 landed first with -760. Task 8.3 waits for the code review and the pull request.
v2.1 (2026-12-31) - CODE REVIEW done (see Review Findings). Task 8.3 waits for the pull request.

NUMBERS, seen 2026-12-31 over main and the local branches. Re-take each one immediately before writing it:
  decision id: next free -764 | migration: NONE | permission key: NONE | feature flag: NONE | new route: NONE | contract field: NONE
  Renumbered 2026-12-31: Story 2.8 landed with -760, so this story's -760 is -763, with every mention. -761 and -762 were free and keep their numbers (no other branch holds them; the Panel's -762 is not touched).
  ADR: none | roster row: none new (Row 81 (k) gets a dated line at landing) | ledger letter: 2026-12-31ck
  `main` moved to b0da2bc52 (14.9 landed, with -753, -757 and -759): no clash in the app or server files of this story; the records need a rebase.

ORDER: 7.18 has landed (PR #457), so the wait set by `-745` is over.
  Open branches that touch the same files: 5.15 (`(tabs)/index.tsx`, `app/_layout.tsx`, `top-bar-titles-render.test.ts`), 2.8 (`(tabs)/index.tsx`, `memorial.json`), 13.9a and 5.15 (`packages/api-client/src/index.ts`). Small merges, no order needed.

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
| F3 | The step-up was taken over from claim filing (9.1 decision 3, 9.3 D4); no entry weighed it for this page. It goes (`-763`) | read |
| F4 | `GET /member/nominee-console` without `with=` answers whether there is a page, with ⛔ no account number and no decryption. For nearly everybody it ends after one query | read: `nomineeConsole`, `resolveActiveNomineePool` |
| F5 | That read counts a drive from the day it opens (`live`) until it is Verified (`closed`, not `settled`), as `-746` asks. The session is the DECEASED member's: the family is signed in with that account | read: `STATEMENT_POOL_STATES` |
| F6 | ⛔ **The page goes blank when the answer is "no".** `NomineeConsole` returns `null`, on a page without a bar or a back button. The server also answers "no" for any fault of its own | read: `resolveNomineeConsoleView`; the handler's catch |
| F7 | ⛔ **The same "no" can come in the middle of an upload.** The page asks again every 60 seconds. One "no" takes the upload off the screen, and with it the held file and the typed password | read: `useNomineeConsoleQuery`; inferred |
| F8 | The route has ⛔ no limit of its own. The code was a weak one: without it a signed-in phone could send 5 MB files, each opened and read by the server, as fast as the general limit per address allows | read: `registerReconciliationRoutes`; compare `memberWrite` in the memorial's routes |
| F9 | `closingHandoverOn` cancels the step-up of a nominee found not to be entitled. Until now that also stopped them sending a statement; it no longer does (told in `-763`) | read: `nominee-handover.ts` |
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
- **`2026-12-31-763`** (BigDev, *"B"*): no code for sending a statement. Claim filing, its papers, bank details and the memorial keep it.
- **`2026-12-27-685`:** both gaps in one story; every new sentence for a family is the Panel's. Its asking for the code is narrowed by `-763`.

## Decisions - ANSWERED, all A (`2026-12-31-761`)

| # | Question | A (⭐ CHOSEN) | B |
|---|---|---|---|
| **DL1** | How does Home know? | **The console's own read, asked without the accounts** (F4). *Cost:* one more small request each time Home comes to the front, for every member; if the server has a fault, the button is missing until the next time. | A route of its own that says yes or no. *Cost:* route, contract and tests for the same answer. |
| **DL2** | Where on Home? | **High: right below the "My Pool" card and its two links.** *Cost:* above the Trust's other requests, on that one account. | Beside "A few words about them", far down. *Cost:* a family may not find it. |
| DL3, DL4 | When the code is asked for; one panel for it | **Fell away** (`-763`). | |
| **DL5** | The list of helpers and the "being prepared" box (F10, F11) | **Both come off the page.** *Cost:* the family does not see in the app who helped; the drive's public page shows it. Narrows Story 9.1's first criterion. | Build the family's own list now. *Cost:* a new server read, contract and tests: as much work again as the rest of the story. |
| **DL6** | The box "Someone from our team is looking after …" (F12) | **It comes off open drives too.** The line on the staff's list stays. *Cost:* after a quiet week the page says nothing of it. Narrows Story 9.1's takeover criterion. | Leave it. *Cost:* every family that sends nothing for a week reads something that is not so. |
| **DL7** | Two older gaps that real families would meet | **Both closed here:** the phone's copy of the file is deleted once it was sent or refused; an upload that hangs ends after two minutes (`UPLOAD_TIMEOUT_MS`). *Cost:* a file given up after two minutes may have arrived; sending it again does no harm. | Left in `deferred-work.md`. *Cost:* bank statements stay in the app's cache; the wheel can turn for ever. |

**The Panel gate (template section 0), applied; both questions RULED (`-762`).** Where the button stands, whether a code is needed and what comes off are the author's. What the family READS is the Panel's:
`trustee-panel-routing-note-2026-12-31-7-25-the-way-to-the-statement-page.md`. **PQ1:** the words on Home (one line that asks for a statement twice a week; the same with a line while a statement is needed; others). PQ1 also holds the page's first line going. **PQ2:** the four texts below. The note tells the Panel of `-763`, DL5 and DL6.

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
**And** when the answer is "no": text 4, *Try again*, and the helpline button. ⛔ Never a blank page
**And** text 3 also stands where the read failed and the only answer is the one kept on the phone. That one has no accounts (`accountsKnown` is `false`), so the page would show a file button that cannot be pressed and no reason
**And** the page asks afresh each time it opens. An old "no" from the phone is not shown: the loading line stands until the new answer is there
**And** *Try again* shows the loading line at once, and the answer is said aloud. The re-read every 60 seconds does neither.

**AC3 — nothing takes the upload away.**
**Given** a file that is on its way, or waits for its password
**When** the console's next answer is "no", or fails
**Then** the upload stays as it is, with its file and password. The server's answer to the upload itself says what is so
**And** ⛔ that answer is not taken away either: whatever an upload ended with (read, a person will read it, refused, texts 1 and 2, "try again") stays on screen until the family leaves the page or chooses another file. After text 2 the console always says "no": without this rule text 4 would replace it within a second.
The same holds while the phone's file window is open. Otherwise the page follows the console.

**AC4 — no code.**
**Given** the signed-in account of a member whose drive takes statements, and no `claim_handover` step-up, or one that has lapsed
**When** a statement is sent, with or without a password
**Then** it is taken as today: same checks, same answers, same events
**And** a request without a session is still refused, and so is the account of anybody without such a drive
**And** claim filing, its papers, bank details and the memorial still answer `auth.step_up_required` without a fresh code
**And** the route takes 10 uploads a minute from one member, counted after the session check. Over it: 429, before the file is read. (Not the usual `writeRateMax`, 30: the server opens and reads each file, as it re-encodes each memorial photo, which has 10 too. *Cost:* a family that tries more than 10 times in a minute waits a moment.)

**AC5 — one file, one choice.** A locked file whose password is typed ten minutes later is sent without being chosen again (built in 7.19; until now the lapsed code stopped it). It works on a phone that has emptied its cache meanwhile.

**AC6 — "try again in a little while" only where waiting helps.** All answers of the route:

| Answer | What the family reads | Final? | Then |
|---|---|---|---|
| read · a person will read it | as today | yes | as today, the next file below it |
| `reconciliation.no_active_pool` (404) | text 2 | yes | ⛔ no file button |
| not a statement | as today | yes | as today |
| too large: `reconciliation.too_large`, or any 413 | `upload.error.too_large` | yes | choose a file |
| `reconciliation.file_quarantined`, `.empty`, `.no_file` (400) | `upload.error.quarantined` | yes | choose a file |
| the picked file is gone from the phone and was not held | `upload.error.quarantined`: choosing it again is what helps | yes | choose a file |
| any other 4xx | text 1 and the helpline | yes | choose a file |
| locked · wrong password | as today | no | the password screen, the file kept |
| `reconciliation.password_malformed` (400) | `upload.password.wrong` | no | the password screen, the file kept |
| the account (four codes) | as today | no | as today |
| `storage_unavailable`, `append_contention` (503), 429, 408, 401, any 5xx, no connection, no answer after two minutes | *"… try again in a little while"*, as today | no | with a password typed: the password screen, the file kept; else choose a file, as today |

**A final answer** ends that file: the file, its bytes, the password and the saved note of it (`clearNomineeConsoleUploadDraft`) are forgotten, on the password screen too. ⛔ Today a locked file refused for good stays there, to be sent again in vain, and a refused file brings up *"You have a statement you started sharing"* on the next visit.

A 401 stays with waiting: on a poor connection the app sends no token, and the next try works (read: `refreshAccessToken`).

**AC7 — the three boxes** (DL5, DL6). The list of helpers with its heading, the "being prepared" box and the "looking after" box are gone from the page. From both languages go: `intro`, `contributors_heading`, `status_slot.*`, `takeover.*`, and `upload_slot.*`, which nothing has used since 9.3. The staff's review list is untouched, and the server goes on sending `takeover` (no contract change).

**AC8 — it can be read and used by everyone.**
The waiting line is an announced status, ⛔ a `progressbar` without a value. **Every** answer to an upload is said aloud when it appears: texts 1 and 2, and also "read", "a person will read it", too large, not accepted and "try again", which are silent today. Texts 3 and 4 too, when they appear while the page is open.
At letter size 2.0, in Hindi, no word or vowel sign is cut, on Home too, and the keyboard covers neither the password field nor its button. The phone's own bar at the top may shorten its title: the same words stand in full on the page.

**AC9 — nothing is left behind.**
The file's bytes and the password are forgotten after a final answer (AC6), and when the page closes. The picker's copy is on the phone only for as long as the page can still send it:
- it is kept while the password screen holds the file;
- it is deleted after a final answer, after "try again" or the account question where the family chooses the file anew, when another file is chosen instead, and when the page closes;
- ⛔ it is never deleted while a request is still reading it, also one given up after two minutes or left behind by closing the page: then it goes when that request ends.
An app that is killed can leave a copy, as today; the phone clears that folder by itself.

**AC10 — the helpline's page tells the truth.** `helpline-bank-statement-files.md`: the ⚠ about row `7-25` goes; where the button is; that the phone must be signed in with the MEMBER's account (section 2, step 3 says *"where the nominee is signed in"*: correct it); that no code is needed, and nobody from the Trust asks for one there; what to say, also to *"how often?"* and *"must I?"* (nothing depends on it; after the close a full statement is needed).

## Tasks / Subtasks

⛔ **Tests run on the server (`twt-test`), never on the Mac.** No answer is waited for.

- [x] **Task 0 — before any code**
  - [x] 0.1 Fetch, rebase if `main` moved; `pnpm install` in this worktree; re-take the numbers in the header.
- [x] **Task 1 — the server** (AC4)
  - [x] 1.1 `modules/reconciliation/routes.ts`: take `requireMemberStepUp` off the member route, with its constant and import; add the limit (copy `membersAppPhotoRate` from `modules/memorial/routes.ts`: `max: 10`, `perMemberKey`, `hook: 'preHandler'`). ⛔ The staff route keeps its own step-up.
  - [x] 1.2 Comments that say the upload needs the code: `reconciliation/routes.ts` and `handlers.ts`, `nominee-console/routes.ts` and `handlers.ts`, `self-verify/routes.ts`, `member-auth.handlers.ts` (`stepUpRequest`), `packages/domain`: `nominee-console/read.ts`, `claim/nominee-handover.ts`; `packages/api-client`: `memberUploadBankStatement`. ⛔ Comments only in those.
  - [x] 1.3 Tests: a statement with no step-up and with a lapsed one is taken; no session 401; no drive 404; the 429 on the 11th in a minute. ⚠ The bank test in `upload-core.spec.ts` sends about ten as one member: if a test meets the limit, use a second drive, ⛔ do not raise the number. `handover(…)` goes out of `upload-core.spec.ts` and `_journey.ts` where only the statement needed it: ⛔ left in, no test would notice the code coming back.
- [x] **Task 2 — the upload's answers** (AC5, AC6, AC9)
  - [x] 2.1 The answers of AC6 as pure functions in `upload-view.ts`, and in the component where each leads: words, stage, helpline button, final or not. One place ends a file (AC6's last paragraph), ⛔ not each branch for itself.
  - [x] 2.2 DL7: `withTimeout(…, UPLOAD_TIMEOUT_MS)` around the call, with the call's own promise kept: the clean-up of AC9 waits for THAT one, ⛔ not for the limit. `dropRestored` deletes any address, the picker's too.
  - [x] 2.3 A copy written back by `fileToSend` gets a new name for each try (its `copyName`), and is deleted when its own request ends. ⛔ Today's `finally` would delete it at two minutes, and the next try would write over the file that the old request is still reading.
- [x] **Task 3 — the page** (AC2, AC3, AC7)
  - [x] 3.1 `resolveNomineeConsoleView` tells "no" from "the read failed"; the read gets a limit (`CALL_TIMEOUT_MS`) and `refetchOnMount: 'always'`. "Failed" includes: failed, and `accountsKnown` is `false`; and failed with only an old "no" from the phone. `isFetchedAfterMount` tells an old answer from a new one. ⚠ With an old answer in hand TanStack keeps `isLoading` `false` and the status `error` during a re-read: *Try again* needs its own "asking" state (`MemorialViewMissing.tsx` has one, with a guard against two taps).
  - [x] 3.2 The bar: `title` for `(nominee)` in `app/_layout.tsx`, as `(claim)` has. `(nominee)/_layout.tsx` hides its own bar with `screenOptions={{ headerShown: false }}`, as `(claim)/_layout.tsx` does, and the screen's own `<Stack.Screen>` goes: else two bars can flash. `top-bar-titles-render.test.ts` covers the title.
  - [x] 3.3 The upload tells the page when it holds something: the file window open, a file on its way, a password awaited, an answer on screen. For as long as it does, the page keeps the last console on screen (AC3).
  - [x] 3.4 Take the three boxes off; delete the keys named in AC7; delete `staffTakeover` and `isStaffTakeoverActive` from `console-view.ts` with their tests in `nominee-console-view.test.ts`; with the list gone the page is one scrolling column. `contributor-list-render.test.ts` and `family13-11b-scan.test.ts` name this file as a place of the list: change them on purpose, and keep the page in the second one's scan.
  - [x] 3.5 Correct the stale comments at the top of `NomineeConsole.tsx` and `(nominee)/index.tsx`.
- [x] **Task 4 — Home** (AC1)
  - [x] 4.1 `memberNomineeConsoleEntry()` in the api client: the same address without `with=`.
  - [x] 4.2 `useStatementEntryQuery`: key `['member', 'nominee-console', 'entry', pariwarId, memberId]`, `gcTime: 0`, `staleTime: 0`, `withTimeout`, re-read on focus and on return to the app (copy the shape of `useAnnouncementChannelsQuery`).
  - [x] 4.3 `<StatementEntry />` in `(tabs)/index.tsx` right after `<SahyogVivranEntry />` (DL2).
- [x] **Task 5 — reading and hearing** (AC8)
  - [x] 5.1 Move `WideButton` out of `BankStatementUpload.tsx` to `components/common/WideButton.tsx` and use it on Home and for *Try again*: a Tamagui `Button` cuts its words to one line. ⛔ No Tamagui `Paragraph` in these texts (it cuts Hindi vowel signs at 2.0).
  - [x] 5.2 Say every answer aloud with `announce()`, the same words as the box's `accessibilityLabel`.
  - [x] 5.3 `BankStatementUpload.tsx` and `StatementEntry.tsx` join `family13-11b-scan.test.ts`. Its list runs 13 (a) too, which does not know `WideButton`: add it to `ACCESSIBLE_BY_DEFAULT` in `_a11y-walker.ts` (it is a `Button`). Correct the header comment that names the upload as owned elsewhere.
- [x] **Task 6 — records** (AC10): the runbook; `friction-budget.md` (one new row, optional: a statement twice a week; the disposition block also says that the code goes); a row in `docs/tone-review-checklist.md`; `epics.md` (7.25 built; dated notes at 9.1 for DL5 and DL6); `deferred-work.md` (`7.19-D1`, `-D2`, the progressbar item, "lasts 5 minutes" (its cause is gone), 9.1's
  list item, the cache and timeout items discharged by name; `11b.8-D14` in part; `6.22c-CR-W8`: its upload half ends, because no code is needed, and its memorial half stays; `6.22c-CR-W3`: no longer touches statements; *"Nominee Console reads the member contributor list"* ends with DL5;
  `6.43-D5`: its trigger, *"the first screen that clears them"*, is this story: say so there. The appeal's paper is ⛔ not changed here; its owner stays BigDev).
- [x] **Task 7 — the words** (PQ1, PQ2): put in the ruled words, the new `upload.intro` and the removed `intro` included, with a test that reads them from the entry `2026-12-31-762` (as `statement-refusal-copy.test.ts` does). The microcopy gate, `fursat-pressure` included.
- [x] **Task 8 — prove it**
  - [x] 8.1 Unit, render and API tests (below), typecheck after writing them, lint, the wording gates.
  - [x] 8.2 ⭐ Emulator, Hindi and English, letter size 1.0 and 2.0, with a real API and a made-up drive whose code has lapsed: Home → page → file → read; a locked file with more than five minutes before its password; both accounts one after the other; airplane mode, on a phone that has opened the page before and on one that has not; the drive settled while the page is open, and text 2 still there a minute later; the arrow
    back. TalkBack does not block (`-568`).
  - [x] 8.3 After the code review: the pull request's CI run, green on its last commit. Write its run id here. ⛔ No `ci:local` beside it (BigDev, 2026-12-31). **Run `53025965253` on `45a7f9070`: 57/57.** An earlier run, `53010602014`, was red twice
    on live tests in `apps/jobs` that depend on the year (none of them this story's); they were fixed on their own branch first (PR #462, `8104dce19`, tests only).

### Review Findings

Code review 2026-12-31 (`878975b92` against `feb2a1d69`): Blind Hunter, Edge Case Hunter, Acceptance Auditor, all three ran, by reading only. It gave 0 decisions, 6 patches, 2 deferred, 11 dismissed. BigDev chose "apply every patch".
What came of it: 4 patches applied, 1 looked at and not so, 1 built and then taken out (BigDev); 2 more faults found while applying them, both fixed; 6 items deferred in all.

- [x] [Review][Patch] MEDIUM: the helpline button might cut its words at letter size 2.0 (AC8). **Looked at, ⛔ not so, no change:** Hindi and English at 2.0, at 411 dp and (Hindi) at 360 dp, it stands whole on one line [components/common/CallHelplineCTA.tsx]
- [x] [Review][Patch] LOW: the runbook now has a line for "it could not open this page" (text 3) [docs/runbooks/helpline-bank-statement-files.md]
- [x] [Review][Patch] LOW: the comments that spoke of the "staff is helping" box and of a page that vanishes are corrected; `packages/contracts` untouched [nominee-console/handlers.ts; domain takeover.ts, read.ts]
- [x] [Review][Patch] LOW: a test: the drive's own member id under another Pariwar's session is refused [apps/api/tests/integration/reconciliation/upload-core.spec.ts]
- [x] [Review][Patch] LOW: English at 2.0 was not recorded for Task 8.2. It has now been run (Debug Log, below the emulator table)
- [x] [Review][Patch] LOW, found on the emulator while applying: after the keyboard closed a band of 205 px stayed under the page. Android puts a hidden keyboard short of the screen's bottom, and this story's
  `keyboardVerticalOffset` turned that into padding. The room is now made only while the keyboard is up (iOS as before) [apps/mobile/components/nominee-console/NomineeConsole.tsx]
- [x] [Review][Patch] LOW, found while applying: leaving while a file is on its way and coming back showed "you started sharing"; when the first upload was then taken, the card lost its prompt and had no file button, with
  an account still picked. It now goes back to choosing, with nothing picked [apps/mobile/components/nominee-console/BankStatementUpload.tsx]
- [x] [Review][Defer] LOW: an upload that succeeds after the two-minute limit leaves "try again" on screen and the saved note behind (7.25-CR-W6) — deferred, BigDev 2026-12-31 (*"yes"*, to taking the fix out): a fix that showed
  the late answer was built, each round of review found a new fault in it, and a second send does no harm (DL7)
- [x] [Review][Defer] LOW: a request with no session now meets no rate limit on this route: a route's own limit replaces the global per-address one, and it counts after the session check [apps/api/src/modules/reconciliation/routes.ts:173] — deferred: the other member routes with a limit per member have the same shape; to be fixed in one place
- [x] [Review][Defer] LOW: leaving the page while a file is on its way and coming back: the first answer is never shown, and its success forgets the note of a second try [apps/mobile/components/nominee-console/BankStatementUpload.tsx] — deferred: how the upload card was built before this story; a second send does no harm (DL7)
- [x] [Review][Defer] LOW: the shepherd page gives the keyboard the same offset and may keep the same band; not looked at [apps/mobile/app/(claim)/shepherd.tsx:60] — deferred, pre-existing
- [x] [Review][Defer] LOW: at letter size 2.0 the sign-in screens cut the Hindi headings' vowel signs and the typed number and code [the app's sign-in screens] — deferred, pre-existing; seen on the way in
- [x] [Review][Defer] LOW: comments in `packages/contracts` still describe the "staff is helping" box and a page that vanishes; the story does not touch that package — deferred, comments only

**Who read the fixes.** A second reader, three times, and then the three layers again on the whole fix diff, all by reading only. They found faults in the late-answer fix every time, which is why it was taken out. A further reader, who had
written none of it, then read the result: no fault in the code, nothing left of the removed fix; one record and three comments corrected after that read (comments and records only, nothing run again).

## Traps

1. ⛔ Do not touch `claim_handover` anywhere else: the same guard protects bank details and the memorial.
2. ⛔ The limit runs AFTER the session check (`hook: 'preHandler'`), or it counts by address and one family's phone can use up another's.
3. ⛔ Do not reuse the key `['member', 'nominee-console']` for Home: its answer has the numbers and is polled. The longer key is still removed by `clearNomineeConsoleCache`, which works by prefix; a test must show it.
4. ⛔ TanStack's `refetch` ignores `enabled`: guard it, or a signed-out Home asks.
5. With a bar above, `KeyboardAvoidingView` needs the page's own `pageY` as offset (`(claim)/shepherd.tsx`).
6. ⛔ No `<Stack.Screen options>` for the bar inside the group's layout: it is re-sent while the group is being left (comment in `app/_layout.tsx`).
7. An upload given up after two minutes is still running and may be filed (`CallTimeoutError`): ask the console again, as after any lost answer.
8. ⛔ The picker's copy must outlive "locked" (AC9). The bytes held in memory are the second line, not the first.
9. A mocked Tamagui shows neither cut words nor a covered field. Only the emulator does.
10. ⛔ After every upload the page asks the console again, so "nothing is on its way" is not the moment to follow a "no": an answer on screen counts as held (AC3).

## Dev Notes

### Files

| File (`apps/mobile/` unless said) | Now | Change | Must stay |
|---|---|---|---|
| `components/nominee-console/BankStatementUpload.tsx` | picks, holds and sends a file; password; account; what is asked | AC3, AC6, AC8, AC9, DL7; `WideButton` out | all of 7.18 and 7.19: the pick cleared after an answer, requests hidden until a newer answer, password before the file, ruled words |
| `components/common/WideButton.tsx` | private to the upload | MOVED here, unchanged | two lines, pale when it cannot be pressed |
| `lib/held-file.ts` | a restored copy, always under one name | nothing, or a small helper for AC9 | the appeal's papers use it too |
| `components/nominee-console/upload-view.ts` | pure mapping of answers | AC6 | account and request functions |
| `components/nominee-console/NomineeConsole.tsx`, `console-view.ts`, `useNomineeConsoleQuery.ts` | the page, `null` on "no" | AC2, AC3, AC7 | the 60-second re-read; no numbers saved |
| `components/nominee-console/StatementEntry.tsx`, `useStatementEntryQuery.ts` | — | NEW | |
| `apps/api/src/modules/reconciliation/routes.ts` | session, then step-up | the step-up off, a limit on | the staff route; the order of all later checks |
| `app/(tabs)/index.tsx`, `app/_layout.tsx`, `app/(nominee)/_layout.tsx`, `app/(nominee)/index.tsx` | | entry, bar, comments | My Pool stays topmost (8.2) |
| `packages/api-client/src/index.ts` | `memberNomineeConsole()` | one method | `with=accounts` for the page |
| `packages/i18n/locales/{en,hi}/nominee-console.json` | | four texts and one button in, unused out | the ruled ones, letter for letter |

⛔ Not touched: `packages/contracts`, the memorial's and the claim's screens, `lib/handover-gate.ts`, `use-handover-otp.ts`. In `packages/domain` comments only.

No new library. In use: Expo 55, React Native 0.83.6, expo-router 55, Tamagui 2.1, TanStack Query 5.101. No version question came up, so no web research was done.

### Tests

Extend `bank-statement-upload-render.test.ts` (it runs the component with a real locale and a fake file system) and `upload-core.spec.ts`. Each of these must be red without its line of code:

- the server: taken with no step-up and with a lapsed one; 401; 404; 429; and one claim or memorial route still 403
- the console says "no", or fails, while a file is on its way or waits for its password: nothing is lost; ⭐ a 404 to the upload and then a "no" from the console: text 2 stays; the same after "read"; with nothing held, text 4
- the picker's copy: kept while the password is awaited, gone after each final answer, after "try again" without a password, after *a different file*, and after the page closes on the password screen
- an upload that never answers: the words after two minutes, the console asked again, and ⛔ no file deleted until that request ends; a second try with a restored copy writes to another name
- a locked file that is then too large, not accepted or refused with another 4xx: back to choosing a file, no password screen, no saved note
- each answer said aloud once, in both languages
- every row of AC6, from one table, in both languages; a code the app does not know with 4xx and with 5xx; a bare 413 and a 408
- Home: shown for yes; not for no, not signed in, a field worker; kept after a failed re-read; gone after a "no"; gone on each of the four account-change paths; nothing written to the phone's storage; the request carries no `with=`
- the page: failed, "no", loading; failed with the phone's old answer (text 3, ⛔ no pale button); an old "no" kept on the phone is not shown; *Try again* shows the loading line and asks once for two taps; the bar's title in both languages

### What earlier stories taught

- 7.18 and 7.19 found their screen faults only on the emulator: cut vowel signs, buttons that look like text, a pressed-looking button that is not. Look at the real screen before the review.
- 7.19: the phone empties the app's cache between two sends. `held-file.ts` exists for that.
- The emulator recipe (a seeded drive, a launcher, reading codes) is in 7.19's completion notes. It renews the seeded code every 150 seconds: ⛔ leave that out here, so that a code still asked for would show.

### What this story does not do

| # | Left out | What it means | Where |
|---|---|---|---|
| 1 | Whoever holds the signed-in phone can send a file (`-763`) | Staff can withdraw a wrong one, only until the drive is Verified; nothing in the system notices a made-up file whose balances add up | `-763` |
| 2 | A family that can no longer sign in, because the member's SIM is gone | It must phone. Staff can add an unlocked file only, and the official address for that does not exist yet | runbook says so; count the cases; Row 81 (h) |
| 3 | A text or notification that the page exists | Staff phone (`-746`) | — |
| 4 | The names of those who helped, for the family (DL5 A) | Public page only | `deferred-work.md` |
| 5 | A real safety scan of the file | Still passes every file | row `7-23`, Row 81 (i) |
| 6 | *"Resume failed"* offers only the helpline though its words say one can start again | Older than this story; needs no new words | `deferred-work.md`, 7.19's second review |

### References

- `epics.md`, Story 7.25; Story 9.1 · `.decision-log.md`: `-745`, `-746`, `-747`, `-758`, `-763` (2026-12-31), `-681`, `-683`, `-685` (2026-12-27), `-652` (2026-12-26)
- `7-18-a-late-statement-for-each-family-account.md`, `7-19-read-a-statement-from-any-bank.md`
- `deferred-work.md`: 7.19 development and both reviews; 9.1's code review; `11b.8-D14`
- `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (k) · `docs/runbooks/helpline-bank-statement-files.md`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), bmad-dev-story, 2026-12-31.

### Debug Log References

**Rebased four times** (twice while the branch was unpushed): onto `b0da2bc52` (old head `72b5117b6`) and onto `feb2a1d69` (old head `e3b614124`). The old heads are kept as `refs/backup/7-25-before-rebase-1` and `-2`. The frontmatter keeps the first baseline.
The third, for the pull request, onto `origin/main` `976855e96` (backup branch `backup/7-25-pre-rebase3-2026-12-31`): 38 commits for 38, only the status ledger's context differs, the decision log byte for byte. The reviewed commit `878975b92` is now `ad9591e27`; the review's fix `e55c62d94` -> `609806766`, its record `0634279e9` -> `25c5a5cc0`. The tests ran before this rebase, which brought in records only.
The fourth, onto `8104dce19` (PR #462, the year fix): 39 commits for 39, every one identical. **The ids as landed:** the reviewed commit is `dc65668d7`; the review's fix `692b0b1b9`, its record `ea7785a66`; the tip `45a7f9070`.

**Tests** all ran on `twt-test` (own folder, database and port), none on the Mac.
- After the first rebase: the whole API suite, 5,358 passed, 2 skipped; the app 4,584 passed; i18n, api-client, 16 gates, lint and typecheck green.
- After the second rebase: the app 4,594 passed; `upload-core` and `statement-lists` 60 passed; i18n 181; api-client, typecheck (api, app), app lint, i18n parity with 2.8's length check, wording, friction, governance and CI-wiring gates green. ⛔ The whole API suite was not run a second time: 2.8 changed texts, and the pull request's CI runs it.
- Commit messages before the renumbering still say `-760` where they mean `-763`.
- 33 mutants of the app code: each protecting line taken out in turn. 32 turn a test red. One does not: `asked` in the page's effect; the change of view already covers it.
- The limit turned `statement-lists.spec.ts` red (one family sent about thirty files in seconds). It now has five families who take turns; ⛔ the number is not raised.

**Emulator** (Pixel_9, a dev build, a seeded API, codes lapsed a day before; BigDev has not looked):

| Leg | Seen |
|---|---|
| Home, first day of the drive; Hindi 1.0 and 2.0, English 1.0 | line and button below "My Pool"; nothing cut |
| The page | the bar with its arrow; the arrow goes back to Home |
| Account 1, a plain file; then account 2, a locked one | both read; no code asked |
| The password 5 min 15 s after the choice, the phone's cache emptied by hand | taken, not chosen again |
| The phone's copies | gone after "read"; there while the password is awaited; gone after the photo and the empty file |
| No connection: a phone that had opened the page, and a fresh one | text 3, *Try again*, call us; back online *Try again* opens the page |
| Verified while the password is awaited | text 2; still there 76 s and three console reads later; Home's button gone; the page by its address: text 4 |
| A photo; an empty file (Hindi 2.0) | the ruled words; "not accepted" |
| The keyboard, 1.0 and 2.0 | after a fix: field, *Show* and *Continue* above it |

**Found on the emulator and fixed:** (1) the keyboard covered *Continue* and half the field: React Native tells a keyboard's height once, and Gboard adds a row afterwards; (2) *Show* lost the top of its Hindi vowel sign at 2.0; (3) after text 2 the page still asked for a statement twice a week.

**After the code review** (Pixel_9, letter size 2.0, the same build with the review's fixes; a seeded drive on `twt-test`, made-up files): Hindi: Home and the page, at 411 and 360 dp, nothing cut in either. English: Home, the page,
a plain file read, a locked file (field, *Show* and *Continue* above the keyboard), read. The band under the page seen, fixed, and gone after the fix.

**Tests after the code review,** on `twt-test`, on the final code: the whole app 4,597 passed, `upload-core` and `statement-lists` 60; build, typecheck (app, API, domain), app and API lint, microcopy, governance, friction and
CI-wiring green. The lines that protect the no-button guard (two) and the keyboard room (two), each taken out in turn, turned a test red. ⛔ The whole API suite was not run: the pull request's CI runs it.

**Not run:** TalkBack (does not block, `-568`); iOS; a real phone; *"no answer after two minutes"* and text 1 on a device (unit tests only).

### Completion Notes List

- 2026-12-31: Ultimate context engine analysis completed - comprehensive developer guide created. Not validated by a second reader.
- 2026-12-31: validated by a second reader (v1.8): 17 findings, all applied. By reading only; nothing was run.
- 2026-12-31, BUILT:
  - **Server:** the statement route asks for the session only, and takes 10 a minute from one member, counted after the session check and before the file is read. Claim filing, its papers and bank details still answer `auth.step_up_required` (tested in the same drive); the memorial's own tests are unchanged and pass.
  - **The answers** are one table in `upload-view.ts` (`resolveUploadFailure`); one function ends a file (`endFile`).
  - **The phone's copy:** `pickedCopy` in `held-file.ts` knows which requests still read it, and deletes it only when the last has ended, also one given up after two minutes.
  - **The page** always shows words; the upload tells it when it holds something, and the last console then stays.
  - **Home** asks the console's own read without the accounts and keeps only yes or no, in memory.
- **Choices of mine, for the reviewer:** the line that asks for statements is hidden after text 2, because the Panel was told that it stands *"until the drive is marked Verified"* (`-762`). A read of the page that ran out of time is not tried a second time by itself. The buttons *Share a different file*, *Start again* and *Call us* stand outside the spoken groups, or a screen reader on an iPhone could not reach them. The new words test also runs in the CI job for text-only changes (`ci.yml`).
- **Open:** Task 8.3, the pull request's CI run, after the code review. The tone review of the words is owed (`docs/tone-review-checklist.md`).

### File List

- `.decision-log.md`
- `.github/workflows/ci.yml`
- `_bmad-output/implementation-artifacts/7-25-the-family-can-open-and-send-its-statement.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-7-25-the-way-to-the-statement-page.md` (new)
- `apps/api/src/modules/auth/member/member-auth.handlers.ts`
- `apps/api/src/modules/nominee-console/handlers.ts`
- `apps/api/src/modules/nominee-console/routes.ts`
- `apps/api/src/modules/reconciliation/handlers.ts`
- `apps/api/src/modules/reconciliation/routes.ts`
- `apps/api/src/modules/self-verify/routes.ts`
- `apps/api/tests/integration/reconciliation/_journey.ts`
- `apps/api/tests/integration/reconciliation/statement-lists.spec.ts`
- `apps/api/tests/integration/reconciliation/upload-core.spec.ts`
- `apps/mobile/app/(nominee)/_layout.tsx`
- `apps/mobile/app/(nominee)/index.tsx`
- `apps/mobile/app/(tabs)/index.tsx`
- `apps/mobile/app/_layout.tsx`
- `apps/mobile/components/common/WideButton.tsx` (new)
- `apps/mobile/components/nominee-console/BankStatementUpload.tsx`
- `apps/mobile/components/nominee-console/NomineeConsole.tsx`
- `apps/mobile/components/nominee-console/StatementEntry.tsx` (new)
- `apps/mobile/components/nominee-console/console-view.ts`
- `apps/mobile/components/nominee-console/nominee-console-cache.ts`
- `apps/mobile/components/nominee-console/upload-view.ts`
- `apps/mobile/components/nominee-console/useNomineeConsoleQuery.ts`
- `apps/mobile/components/nominee-console/useStatementEntryQuery.ts` (new)
- `apps/mobile/lib/held-file.ts`
- `apps/mobile/tests/unit/_a11y-walker.ts`
- `apps/mobile/tests/unit/bank-statement-upload-render.test.ts`
- `apps/mobile/tests/unit/bank-statement-upload-view.test.ts`
- `apps/mobile/tests/unit/contributor-list-render.test.ts`
- `apps/mobile/tests/unit/family13-11b-scan.test.ts`
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts`
- `apps/mobile/tests/unit/nominee-console-page-render.test.ts` (new)
- `apps/mobile/tests/unit/nominee-console-view.test.ts`
- `apps/mobile/tests/unit/statement-entry-render.test.ts` (new)
- `apps/mobile/tests/unit/top-bar-titles-render.test.ts`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/helpline-bank-statement-files.md`
- `docs/tone-review-checklist.md`
- `friction-budget.md`
- `packages/api-client/src/index.ts`
- `packages/api-client/tests/member-statement-client.test.ts`
- `packages/domain/src/claim/nominee-handover.ts`
- `packages/domain/src/nominee-console/read.ts`
- `packages/domain/src/nominee-console/takeover.ts` (code review: comments)
- `packages/i18n/locales/en/nominee-console.json`
- `packages/i18n/locales/hi/nominee-console.json`
- `packages/i18n/tests/statement-page-copy.test.ts` (new)
- `scripts/ci-wiring/ci-wiring.test.ts`
- `scripts/microcopy/moderation-advice.test.ts`

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-31 | 2.1 | Code review: three readers, then readers of the fixes. 4 patches applied, 1 looked at and not so, 1 taken out and deferred, 2 more faults found while applying and fixed; 6 deferred, 11 dismissed. Status stays review: 8.3 (the pull request's CI run) open, and not landed |
| 2027-01-01 | 2.2 | LANDED on main (PR #461, `8104dce19..45a7f9070`, run `53025965253` 57/57). Status: done |
| 2026-12-31 | 2.0 | Built: Tasks 0 to 7, 8.1 and 8.2. Decision `-760` renumbered `-763`. Status in-progress -> review; 8.3 open |
