---
baseline_commit: feb2a1d69
---
# Story 6.46: The Helpline Can Tell a Family That Its Request Was Approved or Closed

Status: done

<!-- v1.3 - 2026-12-31: the Panel RULED Q1 A, Q2 A, Q3 A (`-767`). v1.2: DL1-DL9 and S1-S8 APPROVED (`-765`). v1.1 validated, v1.0 by bmad-create-story, the same day. Worktree `.claude/worktrees/6-46-helpline-answers`, branch `story/6-46-helpline-words-for-an-approved-or-closed-request` (no upstream set: push with an
explicit refspec), on `origin/main` = `feb2a1d69`. Read from the code and the rulings; NOTHING was run. No question is open.

NUMBERS (read 2026-12-31 over every local branch and worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: this story holds `-765` and `-767` (`-764` is 14.13's, `-766` 14.10's) => next free `-768`. `main` ends at `-760`.
    Code review, 2026-12-31: it also holds `-771` (`-768` to `-770` are other branches') => next free `-772`.
    ⚠ 2027-01-01: `-772` is taken on the 5.15 branch (`b9e2ee55b`). RE-READ before the next decision.
  - Migration, permission key, flag, event type, DLT template, roster row: NONE needed.
  - Ledger: this file's creation is `2026-12-31cl`, its validation `2026-12-31cn`, the approval `2026-12-31dl` (relabelled from `cq`, which `main` also holds), the Hindi read `2026-12-31ct`, the note sent `2026-12-31cv`, the ruling `2026-12-31cx`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key, never by line number.
Line numbers into code rot too: re-locate by function name. -->

## Story

As **a family that asked for support by phone**,
I want **the helpline to tell me that my request was approved, or why it was closed**,
so that **the text that told me to call leads to an answer.**

**In short.** The text *"There is an answer"* (6.42) goes to every family and says to call. After a refusal the operator has words (6.41). After any other answer they have none. This story adds one card to the helpline page: any caller hears
one short line; the person who made the request hears the answer after a code. The code, its sending, its limits and its text are 6.41's, reused.

**Done when:** for every request the table below gives a line, the operator sends a code, the caller reads it back, and the ruled line stands on the page in English and Hindi.

⛔ **Not changed:** who decides anything, any claim state or event, any text message, any approved line, the refused-claims card, and the app (what an approved family sees there is row `6-44`).

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-30-728` item 2 (Q2 A) | *"Only the person who made the request, after a code. They hear the lines below."* Cost: *"A code even for good news. A family whose number has changed cannot hear it by phone."* | Trustee-ratified |
| `-728`, *Not covered* | *"What a person found to have taken part, or not yet cleared, hears about an answer that is ⛔ a refusal: Q1 was put for a refusal only."* ⇒ **PQ1**, answered by `-767` Q1 A | closed |
| `2026-12-16-596` Q2 C, step 4 | *Collection open*: the words the app will show the same family (below) | Trustee-ratified, for the app; for the phone by `-767` Q2 A |
| ⭐ `2026-12-31-767` Q1 A, Q2 A, Q3 A | *"No code. They hear:"* the short line · *"The lines of the app"* · *"The two new lines"* | Trustee-ratified |
| `2026-12-28-698` item 4 (Q4 A) | *"The review line, as built now."* A won review that is still being looked at reads as a review, ⛔ as good news | Trustee-ratified |
| `2026-12-29-712` Q1 B, Q2 A | A review won on a death already being paid is texted although the request is closed in the same act. A relative the Trust agreed to pay is texted in place of the person who asked | Trustee-ratified |
| `2026-10-11-318` Q3 A | *"No text when a claim is closed this way."* That family may still call: the app tells it to | Trustee-ratified |
| `2026-12-30-726` items 1 to 7, 12 to 15 | 6.41's code: its own key, bound to one claim and one person, 5 minutes, one telling, Hindi first, last four digits shown, five sends and five tries in 15 minutes | author-commit; reused whole |

### The words (byte for byte; new keys in `packages/i18n/locales/{en,hi}/claim.json`)

| Key | English | Hindi | From |
|---|---|---|---|
| `answer_helpline.short_line` | There is an answer. We can tell it only to the person who made the request. | उत्तर आ गया है। इसे हम केवल उसी व्यक्ति को बता सकते हैं जिसने यह अनुरोध किया है। | `-728` |
| `status_line.approved` | We have approved your family's request. The next step is to open its collection. We cannot say when that will be. Your point of contact can tell you more. | हमने आपके परिवार का अनुरोध स्वीकार कर लिया है। अगला चरण इसका सहयोग संग्रह शुरू करना है। यह कब होगा, हम अभी नहीं बता सकते। अधिक जानकारी के लिए आपके संपर्क व्यक्ति से बात करें। | `-728`, `-596` step 3 |
| `status_line.collection_open` | The collection for your family is open. Members are being asked to contribute. | आपके परिवार के लिए सहयोग संग्रह शुरू हो चुका है। सदस्यों से योगदान देने का अनुरोध किया जा रहा है। | `-596` step 4, `-767` Q2 A |
| `answer_helpline.closed_paid_elsewhere` | This request for support was closed, because support for {member}'s family is being given on another request. | सहायता का यह अनुरोध बंद कर दिया गया है, क्योंकि {member} के परिवार को सहायता एक दूसरे अनुरोध पर दी जा रही है। | `-728` |
| `answer_helpline.closed_other_goes_ahead` | This request for support was closed, because another request for {member}'s family is going ahead. | सहायता का यह अनुरोध बंद कर दिया गया है, क्योंकि {member} के परिवार का एक दूसरा अनुरोध आगे बढ़ रहा है। | `-767` Q3 A |
| `answer_helpline.closed_can_file_again` | This request for support was closed. You can now file a request again. | सहायता का यह अनुरोध बंद कर दिया गया था। अब आप फिर से अनुरोध दर्ज कर सकते हैं। | `-767` Q3 A |

Already there and reused: `appeal.reversed` (a won review), `appeal.status_stage1` (a won review still being looked at). `status_line.*` is named for row `6-44`, whose five steps start with the same words: one text, one key.
BigDev has read the Hindi of the `-728` lines (*"Hindi is fine"*, 2026-12-30) and of the two lines of `-767` (the same words, 2026-12-31).

## Policy meaning (AI-10-1)

No predicate that gates a member's or a family's access to a benefit is introduced or changed; only what is said on the phone, and to whom. In the family's words: *"If I made the request, I can hear on the phone that it was approved, or why it was closed, once I show it is me. A stranger hears only that there is an answer."*
⛔ Checked against the Niyamavali: there is no benefit condition to check. **No detection or matching pattern changes** (AI-11a-4), so no both-directions tests are owed.

## What is true today (read on `feb2a1d69`; ⛔ run)

- **F1** `<HelplineAppeal>` lists only `denied` and the three appeal stages (`listHelplineAppealEligibility`). For an approved, reversed or closed request it says *"This member has no refused claim."*
- **F2** The contact and certificate cards on the same page already show staff the state of an approved request in words, and the certificate card that of a closed one (`closedClaimStateLabel`). So the operator can know; what is missing is what to SAY.
- **F3** `helpline-caller-code.ts` takes a `HelplineCodePurpose` (key, context, `resolve`). 6.43 added its own by spreading `refusalReasonPurpose` (`appealWordsPurpose`). The text names no purpose, so it serves here unchanged. `helplineCodeCalls(deps)` gives `send` and `verify` with their audit lines.
- **F4** `readClaimantOnFile` asks no claim state. It already follows the two successor rules (`-712` Q2 A) and answers `claimant_not_authorised` for a person found, `wait` for one not yet cleared. The purposes treat both as nobody.
- **F5** "Finally approved" is `FINALLY_APPROVED_CLAIM_STATES`: `state_trustee_approved`, `approved`, `settled`. ⛔ Production code emits `claim.settled`, so a paid claim stays `approved` for ever. ⭐ Its POOL does say so: `settled` = every payment checked (Story 7.12, `alert/settle.ts`).
- **F6** ⭐ **`approved` outlives the approved line.** At the cycle commit a pool is spawned for the claim (`pools.claim_case_id`; `spawned → live → closed → settled`). Once it is `live`, *"The next step is to open its collection"* is untrue.
- **F7** ⭐ **Not every closed request is "being paid on another request".** `claim.closed` has four triggers. `death_already_finally_approved`: the other request's payment is committed. `suspicion_appeal_allowed`: another request goes ahead, ⛔ yet paid. Two fraud triggers: the member was found alive.
  Later the holding request can itself be refused (`readClosedHolderRefusedBulk`).
- **F8** ⭐ **A won review is an answer too, and `-728` has no words for it.** 6.42 texts it (`answerKindSql`, `'review'`). The request goes to `reversed` and on to a new vote; the app shows `appeal.reversed`, or the stage-1 line while `isWonAppealStillUnderReview` (`deriveAppealView`). On the phone: nothing.
- **F9** The operator's member can have ⛔ name on record (`selected.name` is nullable); `t()` throws on a missing `{member}`.
- **F10** The i18n gate (2.8) allows 30 English words per text. The approved line has 29.
- **F11** ⭐ **A request can stay `approved` although the member was found alive.** `recordFraudFinding` closes only a closable claim; `approved` is ⛔ one, so the finding stands, the claim stays `approved`, and its pool can still open (row `6-22g`, backlog).
  A finding on ANOTHER request of the same member leaves this one open too. `readClosedMemberAliveBulk` returns `closed` claims only. The rule that fits every state exists: `NO_LATER_ALIVE_FINDING` (`pool/public-read.ts`, `-625` Q1 A):
  ⛔ finding on any claim of the member recorded at or after THIS claim was filed. An older finding, before a real death, does ⛔ count.

## What the operator sees and reads (the one definition; AC1 to AC5)

The first row that applies. "Found alive" is: `NO_LATER_ALIVE_FINDING` does ⛔ hold for this claim, or `readClosedMemberAliveBulk` names it (F11); "paid on another" is another claim of the death in `PAYMENT_COMMITTED_CLAIM_STATES` (`readPaymentCommittedClaim`).

| The request | Answer | Any caller | After the claimant's code |
|---|---|---|---|
| ⭐ any state, the member found alive | none | ⛔ on this card | |
| `state_trustee_approved`, or `approved` with ⛔ pool or a `spawned` one | `approved` | the short line | `status_line.approved` |
| `approved`, its pool `live` | `collection_open` | the short line | `status_line.collection_open` |
| `approved`, its pool `closed` / `settled`; or the claim `settled` | none | ⛔ on this card (DL5) | |
| `closed`, paid on another | `closed_paid_elsewhere` | the short line | `answer_helpline.closed_paid_elsewhere` |
| `closed` by a claim that is itself ⛔ `denied`, ⛔ under appeal and ⛔ `closed` | `closed_other_goes_ahead` | the short line | `answer_helpline.closed_other_goes_ahead` |
| `closed`, `readClosedHolderRefusedBulk` names it, the claim door would ⛔ refuse a new filing, and a new one would ⛔ wait for a District Admin (`-771`) | `closed_can_file_again` | the short line | `answer_helpline.closed_can_file_again` |
| any other `closed` (its holder is refused and under appeal; its holder was refused but a third request is open; the door is shut; a new one would wait for a District Admin, `-771`) | none | ⛔ on this card: neither line is true | |
| `denied`, `appeal_stage_1/2/3` | none | the refused-claims card, as today | |
| any other state, its appeal `reversed`, still under review | `being_reviewed_again` | `appeal.status_stage1` | ⛔ code offered |
| any other state, its appeal `reversed` | `review_won` | the short line | `appeal.reversed` |
| anything else | none | ⛔ on this card: there is no answer yet | |

Every line stands in English and Hindi. The database does ⛔ prevent two pools for one claim (`pools_claim_case_id_idx` is ⛔ unique): `live` wins, then `closed` / `settled`, then `spawned`.

## Build decisions: APPROVED by BigDev, 2026-12-31 (`2026-12-31-765`; all are the author's)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | **A card of its own,** `<HelplineAnswer>`, above the refused-claims card, with its own read | The refused-claims card is about appeals and its list drives the appeal button. Cost: one more card and one more small request per member |
| DL2 | **What there is to tell is worked out by one pure function on the server** from the table above, with a test over all 16 claim states | A second copy in the page would drift. Row `6-44` can build on it |
| DL3 | **Before the code the card does ⛔ say which answer it is.** The list carries the filing date and whether a code is needed. The answer comes with the correct code | As 6.41 DL6. Cost: weak on its own, because other cards show staff the state (F2); it keeps the good news off the card the operator reads from |
| DL4 | **Its own key and context** (`helpline-answer:<claim>`, `helpline_answer`); everything else of the code is 6.41's: text, 5 minutes, limits, audit lines | A code for one thing opens nothing else. ⛔ New template |
| DL5 | **When the collection has closed, the request leaves the card** | No ruled line fits the weeks until every payment is checked: *"is open"* is over, *"The support has been paid"* is ⛔ yet true. Row `6-44` asks the Panel for that line (its PQ3) and builds the last step from the pool's `settled`. Cost: a family that first calls weeks later hears nothing here. Row `6-44` must settle that step for the app; the helpline follows it (`deferred-work.md`). ⭐ The CLOSED line stays, also after the other request's collection has closed: it still says why this one was closed. Cost: *"is being given"* is then read late |
| DL6 | **A won review still being looked at needs no code** | It is the review line, which any caller hears today during a review (`-726` item 7) |
| DL7 | **Closed, and no name on record:** after the code a staff sentence stands in place of the line (S8) | The ruled line needs the name (both `closed_paid_elsewhere` and `closed_other_goes_ahead`; `closed_can_file_again` names nobody and is read as it is). ⛔ "the member" inside it. Cost: that family does not hear why; expected to be rare |
| DL8 | **One new audit type,** `helpline_claim.answers_read`, for the list; the code's lines are 6.41's | The sibling list is audited too. ⛔ The answer in the clear: only a hash of the context is stored |
| DL9 | **PQ1 and PQ2 are built on our suggestion (A) until the Panel answers; PQ3 is ⛔ built before it does** | PQ1 A and PQ2 A need no new words. PQ3 needs new ones. ⭐ DISCHARGED by `-767`: all three are ruled A, and all three are built here |

**Staff sentences, APPROVED** (`-765`; keys `helpline.answer.*` in the module's `i18n-en.ts`): S1 heading *"Answer on a request for support"* · S2 *"Select the member and confirm the read-back to see whether there is an answer."* · S3 *"Looking for an answer…"* · S4 *"The answers could not be loaded just now."* · S5 *"There is nothing to read out here for this member. Refused requests are in the next card."* · S6 *"Request filed {date}"* · S7 *"To tell the answer, send a code to the person who made the request."* · S8 *"The request was closed. The line to read out needs the member's name, and no name is on record."*
Reused unchanged: every `helpline.code.*` sentence, among them *"No code can be sent for this request. Read the short line."*, *"Codes cannot be sent just now. Read the short line."* and *"This request has changed."*

## The Panel's three answers: RULED 2026-12-31, `2026-12-31-767` (DR + KB), each our suggestion

The note: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-6-46-other-answers-on-the-helpline.md`. Nothing of this story waits for the Panel any more.

- **PQ1 A** A claimant found to have taken part, or ⛔ yet cleared: no code, the short line, for every answer of this story.
- **PQ2 A** A won review and an open collection: after the code, the app's own lines.
- **PQ3 A** A request closed while another one goes ahead and is ⛔ paid yet, or whose other request was refused later: after the code, two new lines. Each is read only while it is true (`-767`, *Our reading*).

## Acceptance Criteria

1. **The short line.** For every request the table gives a code, the card shows `answer_helpline.short_line` in both languages before any code. The list response carries ⛔ answer, ⛔ claim state and nothing else that differs between an approved, a won and a closed request.
2. **The code goes to the claimant only.** To whom, and to whom not, is `readClaimantOnFile`'s answer, unchanged: a recorded successor in place of the person who asked; a person found, or not yet cleared, ⇒ `{ sent: false }`, ⛔ text, and the operator reads the short line.
3. **The answer after a correct code.** The page shows the table's line, equal to the ruled words byte for byte, and the focus moves to it. A wrong, expired, used or superseded code, five wrong tries, or a claimant who changed since the sending ⇒ `{ verified: false }` and ⛔ answer in the response.
4. **True at that moment.** The answer is worked out again at the send and at the check. If it changed from one coded answer to another (the collection opened), the caller hears the new one. If nothing is left to tell (the approval was taken back) ⇒ 409 `helpline_code.nothing_to_tell`, the card says *"This request has changed."* and reads the list again.
5. **Never an untrue line.** *"The next step is to open its collection"* is ⛔ read once the pool is `live`; *"is being given on another request"* is ⛔ read unless another request's payment is committed; *"is going ahead"* is ⛔ read once the request that closed this one was refused or closed; *"You can now file a request again"* is ⛔ read while any other request of the death is neither refused nor closed, or while the claim door would refuse a new one, or a new one would wait for a District Admin because the member was once found alive (`-771`); and ⛔ line of this story at all is read, in any state, once the member was found alive (F11); *"Good news"* is ⛔ read while the won review is still being looked at.
6. **The code opens nothing else.** It is refused by `refusal-reason/verify` and by `appeal/family/words` (6.43), their codes are refused here, one claim's code is refused for another claim of the same death, and it writes no row in `member_step_up_elevations`.
7. **Nothing private escapes.** ⛔ The code, the full number or the answer in a log, an audit line in the clear, a URL or an error.
8. **It belongs to one member.** What was told or typed disappears on a change of member, a new search or an unconfirmed read-back, and a late answer for the previous member ⛔ appears. A failed refresh of the list ⛔ takes a line off the page while it is being read out. A refresh that SUCCEEDS does: a told line goes when its request is no longer in the list, or no longer needs a code.
9. **Rights and holds.** `claim.file` in this Pariwar, else 403; a claim or member of another Pariwar ⇒ 404; the limits are 6.41's; a template id unset ⇒ 503 `helpline_code.not_available`, a failed send ⇒ 503 `helpline_code.send_failed`, each in words on the card.
10. **Refusals are untouched.** The refused-claims card, its routes and its tests stay as they are.

## Tasks / Subtasks

- [x] **Task 0 — Before any code** (all ACs)
  - [x] 0.1 `git fetch origin`; rebase; re-read the NUMBERS; `ListAgents` and the other worktrees (Dev Notes, *Shared files*).
  - [x] 0.2 DL1–DL9 with their costs and S1–S8 put to BigDev in one message: *"approve"*, 2026-12-31.
  - [x] 0.2a BigDev read the Hindi of PQ3's two lines: *"Hindi is fine"*, 2026-12-31. The note's E4 was run again the same day.
  - [x] 0.2b The Panel note is SENT (BigDev, *"note sent"*, 2026-12-31), as committed at `06056b903`; RULED the same day (`-767`).
    ⚠ Seen after it was written, ⛔ told to the Panel in the note (recorded in `-767`): under Q1 it lists as a cost of A that the nominee who will be paid does not hear the answer by phone. That is as true under B; it follows from `-728` Q2 A.
  - [x] 0.3 Recorded as author-commit `2026-12-31-765`, committed ALONE, before records and code.
- [x] **Task 1 — Words** (AC1, AC3)
  - [x] 1.1 The SIX keys in both locale files, appended, with a `$comment.` naming `-728`, `-596` and `-767`.
  - [x] 1.2 A test beside `packages/i18n/tests/helpline-refusal-copy.test.ts` that reads the words out of the three decision entries, ⛔ typed a second time. ⚠ All three write a pair as *"English"* / *"हिन्दी"* on one line, ⛔ as the quote blocks of `-698`: another extraction.
- [x] **Task 2 — What there is to tell** (AC4, AC5)
  - [x] 2.1 `packages/domain/src/claim/helpline-answer.ts`: the tuple of answers; the pure function over (found alive, claim state, appeal status, still under review, pool state, paid on another, the holder goes ahead, a new request can be filed), found alive asked FIRST; `listHelplineAnswers(db, pariwarId, memberId)` (newest first; the query keeps `state_trustee_approved`, `approved`, `closed`, and any other state but `denied` and the three appeal stages whose appeal is `reversed`, at most 50 through `clampLimit`; ⚠ the answers are worked out, `none` is dropped, and only THEN the first 10 are returned, so a request with nothing to tell ⛔ pushes out one that has an answer); `readHelplineAnswer(db, pariwarId, claimCaseId)`. Reads only, ⛔ lock.
  - [x] 2.2 Use the existing readers: `getAppealJourney`, `isWonAppealStillUnderReview`, `readClosedMemberAliveBulk`, `readPaymentCommittedClaim`. The pool is read by `claim_case_id` from the schema table, with the order given under the table.
  - [x] 2.2a The holder: a small read beside `readClosedHolderRefusedBulk` in `one-payment-per-death.ts` (the same `held_by_claim_case_id` join over `claim.closed`, the same `OP10_EXCLUDED_CLOSE_TRIGGERS`), true when the holder is neither `denied` nor `closed` (⚠ code review: ⛔ under appeal either, AC5). Can file again: `readClosedHolderRefusedBulk` names the claim, AND ⛔ (`mustPassClaimDoor` and `resolveClaimIntakeDoor` says `refused`), as `prefile-outlook.ts` asks it. ⚠ A re-file that needs a recorded confirmation (`assertRefileAllowed`, `no_response`) does ⛔ take the line away: the helpline records it on this page.
  - [x] 2.3 Found alive: import `NO_LATER_ALIVE_FINDING` from `../pool/public-read.js`, ⛔ typed again; it names the bare `"claims"`, so select from `claims` UNALIASED. (That import reaches ⛔ `claim/index.ts`: ⛔ cycle.) If either found-alive read fails, the request fails: ⛔ the label handlers' "degrade to empty", which would read *"support is being given"* for a member who is alive.
- [x] **Task 3 — API** (AC1 to AC4, AC6, AC7, AC9)
  - [x] 3.1 `answerPurpose` in `helpline-caller-code.ts`, spread from `refusalReasonPurpose` as `appealWordsPurpose` is; widen the `context` union.
  - [x] 3.2 Three routes in `claims.helpline.routes.ts`, chain `[adminSession, scope, canFileClaim]`, the two POSTs with the existing `sendThrottle` / `verifyThrottle`:
    - `GET …/admin/members/:memberId/request-answers` → `{ member_id, requests: [{ claim_case_id, created_at, needs_code }] }`
    - `POST …/admin/claims/:claimCaseId/request-answer/code` `{ locale }` → `HelplineCodeSendResponse`
    - `POST …/admin/claims/:claimCaseId/request-answer/verify` `{ code }` → `{ verified: false }` or `{ verified: true, answer }`
  - [x] 3.3 Handlers with `helplineCodeCalls(deps)`. The GET asks `memberDomain.memberExists` first ⇒ 404 `member.not_found`, as `outlookOf` does (⛔ the sibling list, which answers an empty 200); the POSTs `getClaimCase` ⇒ 404 `claim.not_found`. The answer is read BEFORE the code is spent, as `verifyRefusalReasonCode` does (⚠ code review: and AGAIN after a successful check, so a 409 or a failed read there costs the code). `none` and `being_reviewed_again` ⇒ 409 `nothing_to_tell` on both POSTs.
  - [x] 3.4 Contracts in `packages/contracts/src/claims/helpline-answer.ts`, `.strict()`, `HelplineCodeSendResponse` imported. A lockstep test pins the wire answers to the domain's tuple less `being_reviewed_again`.
  - [x] 3.5 `helpline_claim.answers_read` in `audit-sink.ts`: locator `member:<id>` in lower case, context a count, ⛔ the answers. Call `emitAuthAudit` directly: the `audit` of `helplineCodeCalls` carries ⛔ count.
- [x] **Task 4 — The helpline page** (AC1, AC3, AC4, AC5, AC8)
  - [x] 4.1 `HelplineAnswer.tsx`, mounted before `<HelplineAppeal>` with a `key` on the member. It uses `<CallerCode purpose="refusal">` (its sentences point to "the short line", which is what stands here) and `<ReadAloud>`. The line comes from a `Record<answer, key>`, so a new answer fails to compile.
  - [x] 4.2 Copy `HelplineAppeal`'s handling of: a failed refresh, the "has changed" line that is always in the page, and a list that answers for another member. A told line shows only while its row is in the list with `needs_code: true`.
  - [x] 4.3 `selected.name?.trim() || null` is passed in, as `<HelplinePrefileCheck>` gets it; DL7 when it is null.
  - [x] 4.4 Client and hook beside `useRefusalReasonCode`, with `networkMode` and `gcTime` as there.
- [x] **Task 5 — Records**
  - [x] 5.1 Roster, dated lines only: Row 82 (e) is MET when this lands (both rows then have); Row 60: without templates 31 and 32 no answer can be told either; Row 69: two of the five lines are now read on the phone.
  - [x] 5.2 `deferred-work.md`: after the collection closes (DL5; owner row `6-44`); a request closed because the member was found alive, whose family is texted *"Please call the helpline"* (`2026-11-21-477` Q8) and for whom the operator has no approved words; a request that stays `approved` although the member was found alive (F11): ⛔ line until row `6-22g` settles what happens to it; an approval taken back after the family was texted.
  - [x] 5.3 `epics.md`: a line at 6.44 that `status_line.approved` and `status_line.collection_open` exist and are to be reused.
- [x] **Task 6 — Proof** (all ACs): the list below. ⛔ On the Mac: every test runs on the server `twt-test`.

### Review Findings

Code review, 2026-12-31 (`bmad-code-review 6.46`), `feb2a1d69..292f3f7b0`, three layers. Read only: no test was run.

- [x] [Review][Decision] `6.46-D5`: the found-alive hold keeps back *"You can now file a request again"* — the table and AC5 name only the claim door, and no decision entry approves the extra case. It does not contradict `-767` (*Our reading*, not ratified: a new request would not be refused when it is filed). [`packages/domain/src/claim/helpline-answer.ts` `canFileAgain`] — RESOLVED: BigDev keeps it (`2026-12-31-771`, author-commit, committed alone, `97a35d869`); the table and AC5 now name it.
- [x] [Review][Patch] MEDIUM: a holder under appeal is read as *"is going ahead"* — `appeal_stage_1/2/3` pass `NOT IN ('denied', 'closed')`, although that request was refused. AC5: the line is not read once the request that closed this one was refused. Exclude the three stages (then nothing is read), with a domain test [`packages/domain/src/claim/one-payment-per-death.ts:537`] — FIXED: the three stages are excluded; domain test, seen red without the fix.
- [x] [Review][Patch] MEDIUM: a found-alive finding committing between the read and the code check is still answered *"approved"* — the answer is read before the hold, and the finding does not change who the claimant is (AC4, AC5). Keep the read before the code is spent, and read again after a successful check, inside the hold; test with two connections [`apps/api/src/modules/claims/claims.helpline-answer.handlers.ts:63`] — FIXED: read again after the check. ⚠ AFTER the hold, ⛔ inside it as written here: what was committed before the check is seen. Two-connection API test, seen red without the fix.
- [x] [Review][Patch] LOW: a required test leg is missing — no live code crosses the change to a successor (*Tests*, API: "changed to a successor … between send and verify"). The only earlier code is checked before the succession [`apps/api/tests/integration/claims/helpline-answer.spec.ts:228`] — FIXED: a new leg, seen red with the claimant check taken out.
- [x] [Review][Patch] LOW: `6.46-D3`, `D5` and `D6` name a trigger and no owner (checklist family 16; `D5` is since decided, `-771`) [`_bmad-output/implementation-artifacts/deferred-work.md`] — FIXED: `D3` row `6-22g`, `D6` BigDev.
- [x] [Review][Defer] LOW: a member name that fails to decrypt reaches the card as "no name on record", so S8 says something untrue and the family is not told why [`apps/api/src/modules/member-validity/handlers.ts:286`] — deferred, pre-existing
- [x] [Review][Defer] LOW: the staff label on the helpline certificate card, the helpline nominee-finding card and the nominee-refusals page still says another claim *"goes ahead"* when that claim is under appeal (the certificate card and the refusals page through `readClosedHolderRefusedBulk`; the nominee-finding card says it for every closed claim; `6.46-D7`) — deferred, pre-existing

**Who read the fixes (family 14):** three fresh readers (Blind Hunter, Edge Case Hunter, Acceptance Auditor) read the fix diff before it was committed: nothing high or medium; the wording they found is corrected.

Corrected 2027-01-01: the three readers read the code and tests (`f359f3ae5`). The owners (patch 4, in the records commit) were read by the Acceptance Auditor only, as were the comment, test-title and story edits made after the three. A fourth reader, new to the work, then read `f359f3ae5` and `c962ae547`: the code changes do what the findings say, with one gap they bring (`6.46-D8`); `6.46-D7` was missing a screen, and this line claimed more than was done.

- [x] [Review][Defer] LOW: if the second read fails, the operator is told to try again with a code already spent (`6.46-D8`) — deferred, ⛔ not pre-existing: the second read brought it

**Run on `twt-test`, 2026-12-31:** domain helpline specs 47 passed, API helpline specs 33 passed, lint and typecheck of `@twt/api` and `@twt/domain` passed. ⛔ No full run.

## Tests

- **Domain, pure:** every row of the table; all 16 states of `CLAIM_LIFECYCLE_STATES` × appeal `reversed` or not × found alive or not (found alive ⇒ `none`, every time).
- **Domain, live database:** approved before the commit, after it with no pool, with a `spawned`, `live` and `closed` pool; closed by a paid request; closed by one that goes ahead but is not paid ⇒ `closed_other_goes_ahead`; that one then paid ⇒ `closed_paid_elsewhere`; the holder refused, and closed ⇒ `closed_can_file_again`; the holder refused with a third request open ⇒ `none`; the holder refused and the door shut ⇒ `none`; the holder refused after a closure for no response ⇒ still `closed_can_file_again`; found alive on the claim itself and on its holder, each beside a paid request; ⭐ found alive on an `approved` claim with a `spawned` and with a `live` pool, on the PAYING claim when another one held this, and on another claim of a member whose review was won; ⭐ a finding OLDER than the claim ⇒ the ordinary answer; two pools for one claim; eleven newer requests with nothing to tell ⛔ hide one that has an answer; a review won, won and sent back (`check_again`), won with the lapse still standing; an approval taken back.
- **API, live database, over HTTP:** send → verify → the answer, for each coded answer; the claimant found, not cleared, corrected, changed to a successor, each before the send and between send and verify; the pool opened between send and verify ⇒ the new answer; the approval taken back between them ⇒ 409; AC6 in both directions; 403, other Pariwar 404, both throttles; template unset and gateway fault. ⛔ Code, number or answer in the captured log and audit lines.
  **Uniform before the code:** the list rows of an approved, a won and a closed request are equal but for id and date.
- **Admin page,** with the real `t()` in both languages: each answer; no name on record; member switched while a send and a verify are in flight; a refresh that fails while a line is shown; *"has changed"* when the row goes; a told line that goes when a refresh drops its row or turns `needs_code` off. `helpline-caller-code.test.tsx` and `suspicion-refusal-helpline-appeal.test.tsx` pass unedited.
- **Turn each guard off once and see its test fail,** at least: the separate key, the pool check, the paid-on-another check, the holder's state, the third request, the door, found alive (on an `approved` claim and on a `closed` one, apart), still under review, the second read of the answer, the reset on a member change. Say "proven red" only for those actually broken.
- **Seen working:** the card in Chromium and WebKit with the seeded API, approved and the three closed lines, in both languages.
- Before the PR: `turbo` lint and typecheck, `pnpm microcopy:test`, the i18n parity and length check, the OpenAPI determinism check.

## Dev Notes

### Do not
- add a table, a migration, a permission key, a flag, a text template or a staff step-up;
- write a second set of the `status_line.*` texts: row `6-44` (worktree `6-44-family-status-line`, story being written 2026-12-31) adds the SAME keys with the same words, and its word swap changes `appeal.reversed` and `appeal.status_stage1`, which this card reads by key. The later lander keeps one copy of each key;
- write a second rule for who the claimant is, or for "finally approved" and "payment committed";
- reword a ruled line, or swap "claim" in `appeal.reversed` (row `6-44`);
- show an answer to the app, or build the five-step line here.

### Traps
1. F6, F7 and F11: the claim state alone does ⛔ say which line is true. Every line needs the found-alive read. An `approved` claim needs its pool; a `closed` one needs the other claim's state, the third claims of the death, the door and the found-alive read.
2. `isWonAppealStillUnderReview` looks only at `verifier_approved`, `reversed` and `state_trustee_freeze`. For another open state with a won appeal the answer is `review_won`, as `deriveAppealView` shows it.
3. A request that won its review and is then finally approved is `approved`, ⛔ `review_won`: the order of the table decides. The app still says *"taken forward again"* there; that is row `6-44`'s.
4. The two members of a pair of requests for one death look alike on the card but for the date. A code sent for the wrong one goes to the other person. The operator sees the last four digits and asks; ⛔ solve it here.
5. A nominee who will be paid but did ⛔ make the request is not the claimant on file and hears only the short line. That is the ruling's words, ⛔ a defect.
6. The throttle rows of this spec count on the shared `__global__` counter: give them back as `helpline-caller-code.spec.ts` does, or other files answer 429.
7. A comment holding two asterisks followed by a slash closes a block comment. The wording gate reads admin code, test ids and comments too.

### Files

| Change | Files |
|---|---|
| New | `packages/domain/src/claim/helpline-answer.ts` · `packages/contracts/src/claims/helpline-answer.ts` · `apps/api/src/modules/claims/claims.helpline-answer.handlers.ts` · `apps/admin/src/modules/helpline-claims/HelplineAnswer.tsx` · tests |
| Changed | `packages/domain/src/claim/{index,one-payment-per-death}.ts` · `packages/contracts/src/claims/index.ts` · `apps/api/src/modules/claims/{helpline-caller-code,claims.helpline.routes}.ts` · `apps/api/src/audit/audit-sink.ts` · `apps/admin/src/api/{client,hooks}.ts` · `apps/admin/src/modules/helpline-claims/{HelplineClaimPage.tsx,i18n-en.ts}` · `packages/i18n/locales/{en,hi}/claim.json` |

**What the changed files do today, and must go on doing**
- `helpline-caller-code.ts`: three purposes share one send and one verify; the order (who → decrypt → hold, who again, mint → deliver outside the hold) is what stops a finding from slipping in. Add a purpose, ⛔ touch the two functions.
- `HelplineClaimPage.tsx`: `resetDownstreamState` runs on every change of member or search; the cards below the console take `memberId` and `identityConfirmed`. Mount beside them, ⛔ add page state.
- `claims.helpline.routes.ts`: 6.41's five routes; its send and verify limits count by claim id and are shared with 6.43's words routes, which are in `claims.appeal.routes.ts`; an answered request is never a refused one, so sharing the bucket costs nothing.

**Shared files (open branches, read 2026-12-31):** 7.25 changes `packages/domain/src/claim/nominee-handover.ts` (home of `withHandoverHold`) and removes the code from the statement upload only; read its diff after a rebase. Every open branch changes `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml`, `epics.md` and the roster.

No library is added or upgraded, so no version research was needed.

### Go-live items for BigDev

| # | What | Suggested |
|---|---|---|
| 1 | Until templates 31 and 32 are approved and their ids set, no code goes out: every caller hears only the short line | Dated line on Row 60, ⛔ a new row |
| 2 | The lawyers have not read the *Approved* line, nor *Collection open* | Row 69 (a) holds it; the unset template ids keep both lines off the phone meanwhile |
| 3 | The Panel's answers to PQ1 to PQ3 | ✅ MET 2026-12-31 (`-767`) |

### Previous work to read first
`6-41-helpline-words-for-a-refused-claim.md`: its traps, and its review findings on the page (a late answer that replaced a new result; status regions that arrive already filled; a failed refresh that took the reason away). `6-43…`: how a second purpose joined the code. `6-42…`: what counts as an answer. `6-28` and `6-22`: why a request is closed.
The commonest finding in those reviews: a guard copied without its test.

### Project Structure Notes
Rules and reads live in `packages/domain/src/claim/`; decrypting, codes and texts in `apps/api`; staff copy in the module's `i18n-en.ts`; what is read to a family in `claim.json`. No conflict with the unified structure.

### References
- `.decision-log.md`: `-767`, `-765`, `-728`, `-726`, `-698`, `-596`, `-712`, `-716`, `-699`, `-318`, `-291`, `-477`, `-750`
- `_bmad-output/planning-artifacts/epics.md` § Story 6.46; roster Rows 60, 69, 82
- Code: named in F1 to F11

## Dev Agent Record

### Agent Model Used

claude-opus-5-6 (`bmad-dev-story 6.46`, 2026-12-31)

### Debug Log References

- All on the test server `twt-test`, own folder, own databases (`work-6-46`); ⛔ on the Mac.
- **Turned off, each seen red:** 38 of 39 guards, among them every one the story names (the separate key, the pool check, paid on another, the holder's state, the third request, the door, found alive on an `approved` and on a `closed` claim apart, still under review, the second read of the answer). ⚠ **One survived:** the `key` on the member at the mount. It is a second guard: a change of member also takes the confirmed read-back away, which empties the card (that one is red).
- **Full runs, 2026-12-31:** lint and typecheck 21/21 each. Unit: admin 4240, contracts 2186, mobile 4475, i18n 185, and jobs, public, channels, api-client all green. Live database: domain 11,892 passed, 2 failed; API 5,383 passed, 3 failed. ⛔ One clean run of either exists; each of the five passes when its file runs alone:
  - *domain, this story's own test* ("it writes nothing"): it counted whole tables while other files committed to them. FIXED: it counts one death's rows.
  - *domain* `import-workplaces.spec.ts`: a 30-second limit, under load.
  - *API* `sms-step-up-delivery.spec.ts` (two) and `statement-lists-days-and-requests.spec.ts` (one): the shared limit of 1,000 login codes in 15 minutes was used up (1,003 in that window), which is `6.41-D3`. The new spec adds nothing to that count once it is done (measured: 1017 before and after).
- Gates green: microcopy (check and test), i18n parity and length, OpenAPI determinism, PII, domain invariants, access wrapper, claim and pool state, friction, and the others of the root list that read this code.
- The API spec's own mistakes on the way, ⛔ the code's: a missing column in one fixture, a wrong table name, and a finding that (rightly) took an approval back in the middle of a leg.

### Completion Notes List

- 2026-12-31 (dev-story): BUILT, all tasks. ⛔ Migration, key, flag, template, new library.
- **What it does:** a card above the refused-claims card. Any caller hears the short line; after the claimant's code the page shows the one line that is true at that moment, in English and Hindi. The answer is worked out in one place (`helplineAnswerOf`), asked again at the send and at the check.
- ⚠ **One case beyond the story's table, for the reviewer:** *"You can now file a request again"* is also held back while a new request would wait for a District Admin because the member was once found alive on an EARLIER request (`readFoundAliveHold`, Story 6.22f). The table names only the claim door; `-767`'s reading says a new request must ⛔ be refused when it is filed, and that hold refuses it. The hold after a closure for no response does ⛔ take the line away, as Task 2.2a says. That family hears nothing here, as before (`6.46-D5`).
- **Seen working:** the page on the real API with a seeded database, in Chromium and WebKit: the short line, the code, then approved, the three closed lines, and the staff sentence for a missing name; every line in both languages, with the focus on it. ⛔ Seen: a real phone text (templates 31 and 32 are ⛔ registered), a screen reader.
- **Test clean-up:** the new API spec clears only its own Pariwars' code counters. Two older files clear everyone's, which can break a "five sends, then 429" leg running beside them (`6.46-D6`); ⛔ changed here.
- **Row `6-44`** (story being written in its own worktree) finds `status_line.approved` and `status_line.collection_open` here: the later lander keeps one copy.
- **Records:** roster Rows 60, 69, 82 (dated lines, ⛔ leg moves until it lands), `deferred-work.md` `6.46-D1` to `D6`, `epics.md` at 6.44 and 6.46, `friction-budget.md` (declaration affirmed).
- 2026-12-31 (create-story): Ultimate context engine analysis completed - comprehensive developer guide created. Written from the code and the rulings; nothing was run.

### File List

New
- `packages/domain/src/claim/helpline-answer.ts`
- `packages/contracts/src/claims/helpline-answer.ts`
- `apps/api/src/modules/claims/claims.helpline-answer.handlers.ts`
- `apps/admin/src/modules/helpline-claims/HelplineAnswer.tsx`
- `packages/domain/tests/claim/helpline-answer.test.ts`
- `packages/domain/tests/integration/claim/helpline-answer.spec.ts`
- `packages/i18n/tests/helpline-answer-copy.test.ts`
- `apps/api/tests/unit/helpline-answer.test.ts`
- `apps/api/tests/integration/claims/helpline-answer.spec.ts`
- `apps/admin/tests/helpline-answer.test.tsx`

Changed
- `packages/domain/src/claim/index.ts`, `packages/domain/src/claim/one-payment-per-death.ts` (`isClosedHolderGoingAhead`)
- `packages/contracts/src/claims/index.ts`
- `packages/i18n/locales/en/claim.json`, `packages/i18n/locales/hi/claim.json`
- `apps/api/src/modules/claims/helpline-caller-code.ts` (`answerPurpose`), `apps/api/src/modules/claims/claims.helpline.routes.ts`, `apps/api/src/audit/audit-sink.ts`
- `apps/admin/src/api/client.ts`, `apps/admin/src/api/hooks.ts`, `apps/admin/src/modules/helpline-claims/HelplineClaimPage.tsx`, `apps/admin/src/modules/helpline-claims/i18n-en.ts`
- `docs/launch-gate-inventory/inventory-roster.md`, `friction-budget.md`, `_bmad-output/planning-artifacts/epics.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this file

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-31 | 1.0 | Created: `backlog` → `ready-for-dev`. DL1–DL9 and S1–S8 proposed; PQ1 to PQ3 are the Panel's, in one note, ⛔ sent; none blocks the build |
| 2026-12-31 | 1.1 | Validated (reading only). A member found alive gets ⛔ line in any state (F11, the table's first row, AC5, Tasks 2.1 to 2.3, tests). Also: a told line leaves with its row; 404 for another Pariwar's member; the limit of 10 counts answers only; two pools for one claim; DL5's cost for the closed line; the audit call; the 6.43 routes' file; key names. The Panel note completed. Next free decision `-765` |
| 2026-12-31 | 1.2 | DL1–DL9 and S1–S8 approved by BigDev (`2026-12-31-765`). DL5's reason corrected, ⛔ the decision: a pool is `settled` once every payment is checked (F5). The overlap with row `6-44` named. Next free decision `-766` |
| 2026-12-31 | 1.3 | The Panel ruled Q1 A, Q2 A, Q3 A (`2026-12-31-767`). PQ3's two lines are built here: two keys, two answers, three rows of the table, AC5, Tasks 1.1, 1.2, 2.1, 2.2a, tests. No question is open. Next free decision `-768` |
| 2026-12-31 | 1.4 | BUILT (`bmad-dev-story 6.46`): `ready-for-dev` → `in-progress` → `review`. One case beyond the table: the found-alive hold on a new request (Completion Notes; `6.46-D5`). ⛔ Pushed |
| 2026-12-31 | 1.5 | Code review: `6.46-D5` decided by BigDev (`2026-12-31-771`), the table and AC5 name the case; 4 patches open. Next free decision `-772` |
| 2026-12-31 | 1.6 | Code review: the 4 patches applied and read by a second set of readers; 2 deferred. Stays `review` until it lands |
| 2027-01-01 | 1.7 | A fourth reader over the two review commits: records corrected (`6.46-D7`, who read what); `6.46-D8` recorded |
| 2027-01-01 | 1.8 | Rebased onto `origin/main` `8104dce19` (the new-year fix for four `apps/jobs` tests, PR #462). The commit ids changed (below); `git range-diff` shows all 14 commits unchanged |

**Commit ids after the 2027-01-01 rebase** (the lines above keep the ids they were written with):

| Written as | Now |
|---|---|
| `292f3f7b0` (records: built) | `b38dffa34` |
| `97a35d869` (decision `-771`) | `3809f38ef` |
| `f359f3ae5` (review fixes) | `477d3fd4d` |
| `c962ae547` (records: review) | `8990a7d5c` |

**Commit ids after the second rebase of 2027-01-01** (onto `origin/main` `9b565b09b`; 15 commits, each with the same changes; conflicts in the record ledgers and `friction-budget.md` only):

| Written as | After the first rebase | Now |
|---|---|---|
| `292f3f7b0` (records: built) | `b38dffa34` | `5215ce0e8` |
| `97a35d869` (decision `-771`) | `3809f38ef` | `1b39c562d` |
| `f359f3ae5` (review fixes) | `477d3fd4d` | `5585299a8` |
| `c962ae547` (records: review) | `8990a7d5c` | `d3cd448e3` |
| 2027-01-01 | 1.9 | LANDED on `main` by fast-forward: PR #463, `9b565b09b..a5dcc327c`; PR run 57/57, `main`'s run 57/57. `review` → `done`. The "not pushed" lines above are as written at the time |
