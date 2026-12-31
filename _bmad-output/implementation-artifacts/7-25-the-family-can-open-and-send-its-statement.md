---
baseline_commit: 2cdcda6a5
---

# Story 7.25: The family can open and send its statement `[CORRECTIVE]`

Status: ready-for-dev

<!--
v1.0 (2026-12-31) - CREATED by bmad-create-story 7.25 at 2cdcda6a5 (= origin/main, fetched), worktree .claude/worktrees/7-25-family-opens-statement,
branch story/7-25-the-family-can-open-and-send-its-statement (no upstream set: push the first time with an explicit refspec). `pnpm install` was NOT run there.
OPEN: DL1 to DL7 (BigDev). PQ1 and PQ2, the family's words (the Panel; the note is WRITTEN, not sent; BigDev reads the Hindi first).

NUMBERS, seen 2026-12-31 over main and the local branches. Re-take each one immediately before writing it:
  decision id: next free -760 | migration: NONE | permission key: NONE | feature flag: NONE | route: NONE | contract field: NONE
  ADR: none | roster row: none new (Row 81 (k) gets a dated line at landing) | ledger letter: 2026-12-31bt (all before it are taken)

ORDER: 7.18 has landed (PR #457), so the wait set by `-745` is over.
  Open branches that touch the same files: 5.15 (`(tabs)/index.tsx`, `app/_layout.tsx`, `top-bar-titles-render.test.ts`), 2.8 (`(tabs)/index.tsx`, `memorial.json`). Small merges, no order needed.

"Read" = read in the code at 2cdcda6a5. "Seen" = seen on the emulator by Story 7.19. "Inferred" = follows from the code, not run. Nothing was run for this story: Task 0 does that.
Line numbers drift, so functions are named instead.
-->

## Story

As a **nominee whose drive is open or being checked**,
I want to find the page for my bank statement in the app, and be asked there for the code it needs,
so that I can send the statement myself, weeks after the claim was filed.

**Done when:** on the first day of its drive, a family signed in with the member's account sees a button on Home. It opens the page. The family chooses a file, types the code that came to the nominee's phone, and the
same file is taken without being chosen again. A locked file whose password took ten minutes to find works too. Nothing on the page tells the family to wait when waiting cannot help.

**This is a phone-app story.** No server, database or contract change is needed (F4, F5). If one seems necessary, stop and ask.

## What was found (this shapes the story)

| # | Fact | Where |
|---|---|---|
| F1 | Nothing opens `(nominee)`. The page itself works | read; seen (`7.19-D1`) |
| F2 | The upload route wants a fresh `claim_handover` step-up. It lasts 5 minutes. The answer without one is `403 auth.step_up_required`, which this page does not know: it says *"try again in a little while"* | read: `requireMemberStepUp`, `uploadErrorNoticeKey`; seen (`7.19-D2`) |
| F3 | ⭐ **The hard part exists.** The memorial has a state machine for the code (`handover-gate.ts`), a hook around any action (`useHandoverGatedAction`), a panel (`HandoverCodePanel`) and the code request (`useHandoverOtp`). ⛔ Do not write a second one | read |
| F4 | `GET /member/nominee-console` without `with=` answers whether there is a page, with ⛔ no account number and no decryption. For nearly everybody it ends after one query | read: `nomineeConsole`, `resolveActiveNomineePool` |
| F5 | That read counts a drive from the day it opens (`live`) until it is Verified (`closed`, not `settled`), as `-746` asks. The session is the DECEASED member's: the family is signed in with that account | read: `STATEMENT_POOL_STATES` |
| F6 | ⛔ **The page goes blank when the answer is "no".** `NomineeConsole` returns `null`, on a page without a bar or a back button. The server also answers "no" for any fault of its own | read: `resolveNomineeConsoleView`; the handler's catch |
| F7 | ⛔ **The same "no" can come in the middle of an upload.** The page asks again every 60 seconds. One "no" takes the upload off the screen, and with it the held file, the typed password and the code | read: `useNomineeConsoleQuery`; inferred |
| F8 | ⛔ The machine reads a 5xx as "proves nothing about the code", because the memorial's may come from before the check. Here every `reconciliation.*` answer comes from AFTER it, the 503 too. Taken over unchanged, a family told to try again later, and coming back after 5 minutes, would be sent to the helpline instead of getting a new code | read: `handoverGateAnswerOf`; the route's `preHandler` order |
| F9 | ⛔ The same after an answer lost on the way: the machine takes the next press for the same retry, and its 403 ends at the helpline. `content_changed` puts it back to the start | read: `handoverGateReduce`, `retry_pending` |
| F10 | `useHandoverOtp.verify` says `false` for a wrong code, for a lost connection and for the limit (5 checks in 15 minutes). All three then read *"That code did not match"* | read; `memberClaimHandoverVerifyThrottle` |
| F11 | The panel's words belong to the memorial (*"Your writing is safe on this phone"*). It uses Tamagui `Paragraph` and a plain `Button`, which cut Hindi vowel signs and long words at letter size 2.0 on this very card | read; the comment and `WideButton` in `BankStatementUpload.tsx` |
| F12 | ⛔ **"People who have helped so far" lists the wrong drive.** `PoolContributorList` reads the signed-in member's own drive as a PAYER. A family would mostly read *"You have no live pool right now"*, or the names of another family's drive | read: `resolveMemberLivePool`; `deferred-work.md`, 9.1's review |
| F13 | *"Where each pool stands … is being prepared"* promises a view that no row builds, and points at the list of F12 | read: `status_slot.*` |
| F14 | After 7 days without a statement on an open drive the page says *"Someone from our team is looking after today's reconciliation for you, so nothing waits on you."* Staff get a line on the review list, and cannot do anything without the family's file. `-652` (second dated line, item 2) took it off closed drives for that reason | read: `takeover.*`, `computeStaffTakeover` |
| F15 | The code goes to the first nominee, or to the one who remains after a finding. For a family paid through a proof of succession there may be nobody to send it to: the answer is an empty number | read: `resolveClaimNomineeRecipient` |
| F16 | A check that comes before the file: the 403 is given before the server reads the file. With a small file the app got it (seen). ⚠ With 5 MB on a slow phone it was never tried; if the app saw a broken connection instead, it would never ask for the code | seen / not tried: Task 0.3 |

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-31-746`** (Trustee-ratified): *"Family should have option to upload both account statement from first day itself."* The app asks on the statement page, and staff phone.
- **`2026-12-31-747`** (Trustee-ratified): the family sees its whole account number on that page. ⛔ On Home it does not.
- **`2026-12-27-683`** (Trustee-ratified): the words for a refused photo and a locked file. ⛔ Not a word changes.
- **`2026-12-27-681` DL4:** staff never ask for a file's password, so a locked file can come only from the family.
- **`2026-12-31-745`**, sixth dated line: the account numbers are not saved on the phone.
- **`2026-12-27-685`:** both gaps in one story; every new sentence for a family is the Panel's.

## Decisions - PROPOSED, not answered (BigDev)

| # | Question | A (recommended) | B |
|---|---|---|---|
| **DL1** | How does Home know? | **The console's own read, asked without the accounts** (F4). *Cost:* one more small request each time Home comes to the front, for every member; if the server has a fault, the button is missing until the next time. | A route of its own that says yes or no. *Cost:* route, contract and tests for the same answer. |
| **DL2** | Where on Home? | **High: right below the "My Pool" card and its two links.** *Cost:* above the Trust's other requests, on that one account. | Beside "A few words about them", far down. *Cost:* a family may not find it. |
| **DL3** | When is the code asked for? | **Only when the server says that it needs one,** as for the memorial. *Cost:* the file (5 MB at most) then goes up twice on the family's data. | Before every file. *Cost:* a text and a code also when the last one still holds. |
| **DL4** | The panel for the code | **One panel and one hook for both pages; each passes its own words.** *Cost:* the memorial's two screens change a little and are looked at again. | A copy for this page. *Cost:* every later repair is made twice. |
| **DL5** | The list of helpers and the "being prepared" box (F12, F13) | **Both come off the page.** *Cost:* the family does not see in the app who helped; the drive's public page shows it. Narrows Story 9.1's first criterion. | Build the family's own list now. *Cost:* a new server read, contract and tests: roughly doubles the story. |
| **DL6** | The box "Someone from our team is looking after …" (F14) | **It comes off open drives too.** The line on the staff's list stays. *Cost:* after a quiet week the page says nothing of it. Narrows Story 9.1's takeover criterion. | Leave it. *Cost:* every family that sends nothing for a week reads something that is not so. |
| **DL7** | Two older gaps that real families would meet | **Both closed here:** the phone's copy of the file is deleted once it was sent or refused; an upload that hangs ends after two minutes (`UPLOAD_TIMEOUT_MS`). *Cost:* a file given up after two minutes may have arrived; sending it again does no harm. | Left in `deferred-work.md`. *Cost:* bank statements stay in the app's cache; the wheel can turn for ever. |

**The Panel gate (template section 0), applied.** Where the button stands, how the code works and what comes off are the author's. What the family READS is the Panel's:
`trustee-panel-routing-note-2026-12-31-7-25-the-way-to-the-statement-page-and-the-code.md`. **PQ1:** the words on Home (one calm line; the same with a line while a statement is needed; others). **PQ2:** the ten texts below. The note tells the Panel of DL5 and DL6: if BigDev
answers B to either, correct the note before it goes out.

### Words (PROPOSED; ⛔ not in force before the Panel answers)

Home: `upload.intro` and `upload.title`, both as they stand. New keys in `nominee-console`:

| # | Key | English | Hindi |
|---|---|---|---|
| 1 | `code.title` · `code.body` | *"A code for the nominee"* · *"We have sent a code to the nominee's phone ({masked}). Please type it here, and we will share your statement. You do not need to choose the file again."* | *"नॉमिनी के लिए एक कोड"* · *"हमने नॉमिनी के फ़ोन ({masked}) पर एक कोड भेजा है। कृपया उसे यहाँ लिखिए, फिर हम आपका स्टेटमेंट साझा कर देंगे। फ़ाइल दोबारा चुनने की ज़रूरत नहीं है।"* |
| 2 | `code.not_verified` | *"That code did not match. Please check the code and type it again."* | *"वह कोड मेल नहीं खाया। कृपया कोड देखकर फिर से लिखिए।"* |
| 3 | `code.resend_note` | *"We can send a new code to the nominee's phone."* | *"हम नॉमिनी के फ़ोन पर नया कोड भेज सकते हैं।"* |
| 4 | `code.send_failed` | *"We could not send the code just now. Please try again in a little while, or call us."* | *"हम अभी कोड नहीं भेज पाए। कृपया थोड़ी देर बाद फिर कोशिश कीजिए, या हमें फ़ोन कीजिए।"* |
| 5 | `code.not_checked` | *"We could not check the code just now. Please try again in a little while, or call us."* | *"हम अभी कोड की जाँच नहीं कर पाए। कृपया थोड़ी देर बाद फिर कोशिश कीजिए, या हमें फ़ोन कीजिए।"* |
| 6 | `code.no_nominee` | *"We do not have a phone number to send the code to. Please call us and we will help."* | *"कोड भेजने के लिए हमारे पास कोई फ़ोन नंबर नहीं है। कृपया हमें फ़ोन कीजिए, हम मदद करेंगे।"* |
| 7 | `code.still_refused` | *"We could not share your statement this time. Please call us and we will help."* | *"इस बार हम आपका स्टेटमेंट साझा नहीं कर पाए। कृपया हमें फ़ोन कीजिए, हम मदद करेंगे।"* |
| 8 | `upload.error.checked` | *"The payments to your family have been checked. We do not need another statement. Thank you."* | *"आपके परिवार को मिले भुगतानों की जाँच पूरी हो चुकी है। अब हमें कोई और स्टेटमेंट नहीं चाहिए। धन्यवाद।"* |
| 9 | `page.not_opened` | *"We could not open this page just now. Please try again in a little while, or call us."* | *"हम अभी यह पन्ना नहीं खोल पाए। कृपया थोड़ी देर बाद फिर कोशिश कीजिए, या हमें फ़ोन कीजिए।"* |
| 10 | `page.nothing_here` | *"There is nothing to do here just now. If we asked you for a statement, please call us."* | *"अभी यहाँ करने के लिए कुछ नहीं है। अगर हमने आपसे स्टेटमेंट माँगा है, तो कृपया हमें फ़ोन कीजिए।"* |

The field and the buttons take the memorial's words: *"The code sent to the nominee"*, *"Confirm"*, *"Send a new code"*, *"Try again"* (`handover.code_label`, `.confirm`, `.resend`, `view_missing.retry`).
⛔ Do not add *"our staff never ask for this code"*: on another path (Story 6.41) the helpline does ask a caller for a texted code.

## Policy meaning (AI-10-1)

**No predicate on a benefit is introduced or changed.** What a family receives does not depend on whether it opens this page. In the family's terms, the one new condition is: *"While my drive is open or still being checked, I find the page for my statement on Home."*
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
**And** when the read fails or takes too long: text 9, *Try again*, and the helpline button
**And** when the answer is "no": text 10, *Try again*, and the helpline button. ⛔ Never a blank page.

**AC3 — nothing takes the upload away.**
**Given** a file that is on its way, waits for a code or waits for its password
**When** the console's next answer is "no", or fails
**Then** the upload stays as it is, with its file, password and code. The server's answer to the upload itself says what is so. Once nothing waits, the page follows the console again.

**AC4 — the code.**
**Given** the server answers an upload with `auth.step_up_required`
**Then** one text goes to the nominee's phone, and the page asks for the code in text 1, with the number as the server masks it
**And** when the code is right, the SAME file goes again by itself: the same bytes (also when the phone has deleted its copy), the same password if one was typed, and the account chosen when the family pressed, whatever the console has answered since
**And** a file without a password, then a password that takes more than five minutes, then a second code, all work on one file and one screen
**And** a wrong code: text 2. A check that did not take place (no connection, 429, 5xx): text 5, ⛔ never text 2
**And** *Send a new code* (text 3) after 60 seconds, or at once when the text could not be sent (text 4); three times at most on one screen, then only the helpline
**And** no number to send to: text 6 and the helpline. The right code and still refused: text 7 and the helpline, and no further text
**And** ⛔ no text is ever sent without a press by the family: a file, a password, or *Send a new code*
**And** *Share a different file instead* stands there too: the new file takes the waiting one's place, and the code already sent still serves.

**AC5 — after an answer that proves the code, a lapse asks for a new one.**
Every `reconciliation.*` answer proves that the check was passed, the 503 included (F8). A new press after a lost answer is a new attempt (F9). In both cases a later 403 asks for a new code; ⛔ it does not end at the helpline.

**AC6 — "try again in a little while" only where waiting helps.** All answers of the route:

| Answer | What the family reads |
|---|---|
| `auth.step_up_required` | AC4 |
| `reconciliation.no_active_pool` (404) | text 8; the held file is forgotten and no file button stays |
| `reconciliation.empty`, `reconciliation.no_file` (400) | the words for a file we could not accept (`upload.error.quarantined`) |
| the picked file is gone from the phone and was not held | the same words: choosing it again is what helps |
| `reconciliation.password_malformed` (400) | `upload.password.wrong`, on the password screen, the file kept |
| too large · quarantined · not a statement · locked · wrong password · the account | as today |
| `storage_unavailable`, `append_contention` (503), 429, any other 5xx, no connection, 401 | *"… try again in a little while"*, as today |
| any other 4xx | text 7 and the helpline |

A 401 stays with waiting: on a poor connection the app sends no token, and the next try works (read: `refreshAccessToken`).

**AC7 — the three boxes** (if DL5 and DL6 are A). The list of helpers with its heading, the "being prepared" box and the "looking after" box are gone from the page, and their unused texts from both languages. The staff's review list is untouched.

**AC8 — it can be read and used by everyone.**
The waiting line is an announced status, ⛔ a `progressbar` without a value. Text 1 is said aloud when it appears, and each of texts 2 to 7 as it comes; the code field is ready to type in. At letter size 2.0, in Hindi, no word or vowel sign is cut, and the keyboard covers
neither the field nor its button.

**AC9 — nothing is left behind.**
The code is in no draft, address or log. The file's bytes and the password are forgotten after a final answer, and when the page closes. If DL7 is A: the picker's copy is deleted after a final answer, and kept while a code or password is awaited.

**AC10 — the helpline's page tells the truth.** `helpline-bank-statement-files.md`: the ⚠ about row `7-25` goes; where the button is; which account to be signed in with; the code (to whose phone, five minutes, what to do without that phone); what to say.

## Tasks / Subtasks

⛔ **Tests run on the server (`twt-test`), never on the Mac.** Answers to DL1 to DL7 come before Task 1. The Panel's answer comes before Task 7 is closed and before landing; Tasks 1 to 6 may be built with the proposed words.

- [ ] **Task 0 — before any code**
  - [ ] 0.1 Fetch, rebase if `main` moved; `pnpm install` in this worktree; re-take the numbers in the header.
  - [ ] 0.2 Record the answers to DL1 to DL7 (one decision entry, committed alone), and the Panel's ruling when it comes (its own entry, alone).
  - [ ] 0.3 ⭐ **Measure F16** on the emulator: a 5 MB file, a lapsed code, a slow network profile. Does the app receive the 403? If not, stop: DL3 is asked again with that fact.
- [ ] **Task 1 — one hook, one panel** (AC4, AC5; DL4)
  - [ ] 1.1 Move the machine's React half (`useHandoverGate`, `useCodeRequestSms`, `panelState`, `useHandoverGatedAction`) out of `use-memorial-send.ts` into `lib/use-handover-gated-action.ts`. `useHandoverGatedAction` takes an optional `answerOf`; the memorial's stays the default. ⛔ The reducer does not change.
  - [ ] 1.2 `useHandoverOtp`: `verify` keeps its boolean; beside it a value says why the last check failed: wrong, or not checked. The claim's two screens keep their behaviour.
  - [ ] 1.3 Move `HandoverCodePanel` to `components/common/`, words passed in; the memorial passes its own, unchanged. `Text` and `WideButton` (moved there too) in place of `Paragraph` and `Button` (F11).
  - [ ] 1.4 Point the source pins at the new files (`memorial-source-pins.test.ts`, `memorial-screens-render.test.ts`). ⛔ A pin that no longer finds its subject must fail, not pass. All memorial tests stay green with no change to what they expect.
- [ ] **Task 2 — the upload asks for the code** (AC4, AC5, AC6, AC9)
  - [ ] 2.1 A stage `code`. What waits (file, typed password, account rank) is held in one ref, taken when the family presses.
  - [ ] 2.2 Each press first sends `content_changed`, then runs the gated action (F9). A press while the code is asked replaces what waits and shows the panel again: the machine ignores a `press` there.
  - [ ] 2.3 The answers of AC6, as pure functions in `upload-view.ts`, with this page's own `answerOf` (F8).
  - [ ] 2.4 DL7: `withTimeout(…, UPLOAD_TIMEOUT_MS)`; delete the picker's copy after a final answer.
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
- [ ] **Task 6 — records** (AC10): the runbook; `friction-budget.md` (one row: the code at sending, forced; and the disposition block); a row in `docs/tone-review-checklist.md`; `epics.md` (7.25 built; dated notes at 9.1 for DL5 and DL6); `deferred-work.md` (`7.19-D1`, `-D2`, the progressbar item, "lasts 5 minutes", 9.1's
  list item, and with DL7 A the cache and timeout items discharged by name; `11b.8-D14` in part).
- [ ] **Task 7 — the words** (PQ1, PQ2): put in what the Panel ruled, with a test that reads them from the decision entry (as `statement-refusal-copy.test.ts` does). The microcopy gate, `fursat-pressure` included.
- [ ] **Task 8 — prove it**
  - [ ] 8.1 Render and unit tests (below), typecheck after writing them, lint, the wording gates.
  - [ ] 8.2 ⭐ Emulator, Hindi and English, letter size 1.0 and 2.0, with a real API and a made-up drive: Home → page → file → code → read; a locked file with more than five minutes before its password; a wrong code; airplane mode during the check; both accounts one after the other; the drive settled while the page is
    open; the arrow back. The memorial's code panel once more. TalkBack does not block (`-568`).
  - [ ] 8.3 One full `ci:local` on the server, after the code review.

## Traps

1. ⛔ `useStepUpGate` texts the SESSION's phone, which is the deceased member's. Only `useHandoverOtp`.
2. ⛔ The effect that sends the text hangs on the machine's counter, never on `otp.send`: that is new on every render and would text the nominee in a loop.
3. ⛔ `hook.error` holds the claim's words. Never show it.
4. ⛔ `upload()` today clears the pick, the held bytes and the draft on an unknown error. A 403 for the code must not go down that path.
5. The confirm press comes from a later render than the upload press. Whatever the action reads from props or state is then new: read the ref (2.1).
6. ⛔ `sent` holds `restored: true` for a copy written back from memory; it is deleted in `finally`. The retry after the code must write it again, not reuse its address.
7. ⛔ Do not reuse the key `['member', 'nominee-console']` for Home: its answer has the numbers and is polled. The longer key is still removed by `clearNomineeConsoleCache`, which works by prefix; a test must show it.
8. ⛔ TanStack's `refetch` ignores `enabled`: guard it, or a signed-out Home asks.
9. With a bar above, `KeyboardAvoidingView` needs the page's own `pageY` as offset (`(claim)/shepherd.tsx`).
10. ⛔ No `<Stack.Screen options>` for the bar inside the group's layout: it is re-sent while the group is being left (comment in `app/_layout.tsx`).
11. The machine's "at most three new codes" is per screen; the server's limit is five texts in 15 minutes, counted per member, for claim, memorial and statement together.
12. A mocked Tamagui shows neither cut words nor a covered field. Only the emulator does.

## Dev Notes

### Files

| File (`apps/mobile/` unless said) | Now | Change | Must stay |
|---|---|---|---|
| `components/nominee-console/BankStatementUpload.tsx` | picks, holds and sends a file; password; account; what is asked | stage `code`, AC6, status line, DL7 | all of 7.18 and 7.19: the pick cleared after an answer, requests hidden until a newer answer, password before the file, ruled words |
| `components/nominee-console/upload-view.ts` | pure mapping of answers | AC6, `answerOf` | account and request functions |
| `components/nominee-console/NomineeConsole.tsx`, `console-view.ts`, `useNomineeConsoleQuery.ts` | the page, `null` on "no" | AC2, AC3, AC7 | the 60-second re-read; no numbers saved |
| `components/nominee-console/StatementEntry.tsx`, `useStatementEntryQuery.ts` | — | NEW | |
| `components/common/HandoverCodePanel.tsx`, `WideButton.tsx`; `lib/use-handover-gated-action.ts` | in the memorial's files | MOVED | the memorial's behaviour |
| `lib/use-handover-otp.ts` | shared by claim and memorial | why a check failed | both users |
| `app/(tabs)/index.tsx`, `app/_layout.tsx`, `app/(nominee)/index.tsx` | | entry, bar, comments | My Pool stays topmost (8.2) |
| `packages/api-client/src/index.ts` | `memberNomineeConsole()` | one method | `with=accounts` for the page |
| `packages/i18n/locales/{en,hi}/nominee-console.json` | | ten texts in, unused out | the ruled ones, letter for letter |

⛔ Not touched: `apps/api`, `packages/domain`, `packages/contracts`, `lib/handover-gate.ts`.

No new library. In use: Expo 55, React Native 0.83.6, expo-router 55, Tamagui 2.1, TanStack Query 5.101. No version question came up, so no web research was done.

### Tests

Extend `bank-statement-upload-render.test.ts` (it runs the component with a real locale and a fake file system) with the memorial tests' way of holding a request open. Each of these must be red without its line of code:

- 403 → one text → code → the same bytes, the same password before the file, the same account rank, although the console answered in between with other accounts
- the phone deletes its copy while the code is awaited
- file → code → "locked" → 403 on the password → second code → read: two texts in all, and one choice of file
- 503 after a code, then a 403: a new text, ⛔ the helpline (F8). A lost answer, then a 403: the same (F9)
- wrong code against lost connection against 429: text 2, 5, 5
- another file chosen while the code is asked: no new text, and the new file goes
- the console says "no" while a file, code or password waits: nothing is lost; when nothing waits, text 10
- every row of AC6, from one table, in both languages; a code the app does not know with 4xx and with 5xx
- the code stands in no stored draft and no address
- Home: shown for yes; not for no, not signed in, a field worker; kept after a failed re-read; gone after a "no"; gone on each of the four account-change paths; nothing written to the phone's storage; the request carries no `with=`
- the page: failed, "no", loading; the bar's title in both languages

### What earlier stories taught

- 7.18 and 7.19 found their screen faults only on the emulator: cut vowel signs, buttons that look like text, a pressed-looking button that is not. Look at the real screen before the review.
- 7.19: the phone empties the app's cache between two sends. `held-file.ts` exists for that.
- 11b.4 needed four rounds for the code's logic, until it became one table of states. ⛔ No clock and no second flag beside it.
- The emulator recipe (a seeded drive, a launcher, reading codes) is in 7.19's completion notes. The seeded confirmation lapses after five minutes: here that is what we want to see.

### What this story does not do

| # | Left out | What it means | Where |
|---|---|---|---|
| 1 | A family with nobody to receive the code (F15), or whose nominee has another number now | It must phone; staff can add an unlocked file only, and the official address for that does not exist yet | runbook; Row 81 (h) |
| 2 | A family that can no longer sign in, because the member's SIM is gone | Same | runbook says so; count the cases |
| 3 | A text or notification that the page exists | Staff phone (`-746`) | — |
| 4 | The names of those who helped, for the family (DL5 A) | Public page only | `deferred-work.md` |
| 5 | A real safety scan of the file | Still passes every file | row `7-23`, Row 81 (i) |
| 6 | *"Resume failed"* offers only the helpline though its words say one can start again | Older than this story; needs no new words | `deferred-work.md`, 7.19's second review |

### References

- `epics.md`, Story 7.25; Story 9.1 · `.decision-log.md`: `-745`, `-746`, `-747`, `-758` (2026-12-31), `-681`, `-683`, `-685` (2026-12-27), `-652` (2026-12-26)
- `7-18-a-late-statement-for-each-family-account.md`, `7-19-read-a-statement-from-any-bank.md`, `11b-4-memorial-authorship-surface-family-writes-the-story.md` (AC7a, Trap 13)
- `deferred-work.md`: 7.19 development and both reviews; 9.1's code review; `11b.8-D14`
- `docs/launch-gate-inventory/inventory-roster.md`, Row 81 (k) · `docs/runbooks/helpline-bank-statement-files.md`

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-31: Ultimate context engine analysis completed - comprehensive developer guide created. Not validated by a second reader.

### File List
