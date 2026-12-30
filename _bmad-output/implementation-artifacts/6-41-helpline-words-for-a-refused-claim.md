---
baseline_commit: f0a37611a
---
# Story 6.41: The Helpline Can Tell a Family Why Its Request Was Refused, and Prepare One Whose Records Show a Problem

Status: done

<!-- v1.1 - 2026-12-29, validated (reading only; the wording check was run on the new lines). v1.0 the same day by bmad-create-story. Worktree `.claude/worktrees/6-41-helpline-words`, branch `story/6-41-helpline-words-for-a-refused-claim`
(no upstream set: push with an explicit refspec), on `main` = `f0a37611a`. Read from the code; NO tests were run. DL1-DL16 are PROPOSED, not committed.

v1.2 - 2026-12-30: DL1-DL16 APPROVED (`2026-12-30-726`); rebased onto `main` = `a609caeb2` (6.39d, 7.21, 7.24 and 13.6a landed). Decision `-726` is this story's; its ledger goes on at `2026-12-30g`.
The numbers below are those of v1.1.

NUMBERS (read 2026-12-29 over every local branch and worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: highest on any branch `-725` (13.6a) => next free `-726`. `main` itself ends at `-717`.
  - `main` is 18 commits ahead of this baseline (7.24 landed): rebase first.
  - Migrations: NONE needed. (`0266` is the highest on `main`; `0267` to `0269` are taken by 6.39d, 13.6a and 7.21.)
  - DLT template sheet: `main` ends at 30. This story adds `31` (hi) and `32` (en).
  - Ledger: this file's creation is `2026-12-29z`, its validation `2026-12-29au`.

BUILD ORDER: best AFTER 6.39d lands (it changes `readLapseAtDeath` and the membership-check handler this story reads). 7.21 and 13.6a need not land first.
No Panel decision of those three changes a word or a rule here (read 2026-12-29).

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item /
row key, never by line number. Line numbers into code rot too: re-locate by function name. -->

## Story

As **a family that asked for support by phone**,
I want **the helpline to tell me why our request was refused, and to prepare me before I file if the Trust's records show a problem**,
so that **I hear the same truth as a family that used the app, and a stranger does not.**

**In short.** Three pieces:
1. **After a refusal, on the phone.** The operator sends a code to the claimant's own number. If the caller reads it back, the operator sees the reason line and reads it out. Anyone else hears one short line.
2. **While a review is going on, in the app and on the phone.** The reason stays, above the review line. Today it disappears.
3. **Before filing, on the phone.** If our records show a problem with the membership on the day of death, the operator reads one general line. After a code to the nominee, the operator can also say what the problem is. Otherwise nothing is said.

**Why it matters now.** It is owed before go-live (roster Rows 59, 60), and Story 6.42's answer text, which tells a family to call, waits for this row (Row 82 (e)).

⛔ **Not changed:** who decides anything, any claim state or event, who may file or ask for a review, any line already approved, any existing text message, and the app before filing.

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-28-698` item 1 (Q1 D, AMENDED) | *"**Only the claimant, checked with a code.** We send a code to the nominee's mobile number, the one the member gave us, and the caller reads it back. If the person who made the request is not a nominee, the code goes to the number on the request."* … *"Anyone else hears the short line below."* The second check, once a number is held, is **the full PAN or the last 4 digits of Aadhaar**. Cost: *"… A family whose number has changed hears only the short line, and so does one whose request has no claimant on record."* | Trustee-ratified |
| `-698`, *"When each check can be asked"* | Until a number is held *"the code alone is the check"*. *"Row `6-41` ⛔ waits for `6-22e`."* | recorded there as a fact |
| `-698` item 2 (Q2 B) | *"**The reason stays, in the app and on the phone.** The line about the review is shown below it."* Only the first sentence of the line is kept, up to the full stop. The note: *"until the review is decided"* | Trustee-ratified; supersedes `-592` item 7 |
| `-698` item 3 (Q3 D) | *"**Words only when our records show a problem.** The caller hears the general line below, which does not say what the problem is. If the nominee then reads back a code sent to their mobile, they also hear what it is. When our records show no problem, nothing is said."* | Trustee-ratified |
| `-698` item 4 (Q4 A) | *"The review line, as built now."* | Trustee-ratified; **already built** (6.39c). Nothing to do but correct one code comment (Task 5.4) |
| The note's *Told, not asked* 1 to 5 (⛔ a ratification) | 1: nobody is stopped from filing. 2: a refusal on suspicion *"keeps the words you gave it … give no reason"*. 3: after a final no the helpline reads what the app shows then, with the line about help outside. 4: the app does ⛔ get Q3's words. 5: *"Nobody has to give a code … Only the reason is held back."* | told |
| `2026-12-25-649` Q3 (c) A | A person found to have taken part ⛔ longer gets the filing code; *"the other nominee gets them"* | Trustee-ratified |
| `2026-12-29-716` Q1 A, Q2 B | A person found gets no answer text; a person not yet cleared waits. About the answer TEXT only | Trustee-ratified; see PQ1 |
| `2026-12-16-596` Q3 B | The new lines say "request for support". The older lines change with row `6-44`, ⛔ here | Trustee-ratified |

Note file: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-6-41-helpline-words-for-a-refused-claim.md` (version 2).

### The words (byte for byte)

New keys in `packages/i18n/locales/{en,hi}/claim.json`:

| Key | English | Hindi |
|---|---|---|
| `appeal_helpline.short_line` | This request for support was not approved. We can tell the reason only to the person who made the request. Please ask them to call us. | सहायता का यह अनुरोध स्वीकृत नहीं हुआ। इसका कारण हम केवल उसी व्यक्ति को बता सकते हैं जिसने यह अनुरोध किया है। कृपया उनसे कहें कि वे हमें कॉल करें। |
| `prefile_helpline.general` | We can file this request for support now. Our officers will need to check some details of the membership. Please do file the request. | हम सहायता का यह अनुरोध अभी दर्ज कर सकते हैं। हमारे अधिकारियों को सदस्यता की कुछ जानकारी जाँचनी होगी। कृपया अनुरोध ज़रूर दर्ज करें। |
| `prefile_helpline.joining_fee` | Our records do not show that {member}'s joining fee reached us before they died. | हमारे रिकॉर्ड में यह नहीं दिखता कि {member} का सदस्य बनने का शुल्क उनकी मृत्यु से पहले हमें मिला था। |
| `prefile_helpline.joining_wait` | Our records show that the waiting period after joining was not over when {member} died. | हमारे रिकॉर्ड के अनुसार, {member} की मृत्यु के समय सदस्य बनने के बाद की प्रतीक्षा अवधि पूरी नहीं हुई थी। |
| `prefile_helpline.lapse` | Our records show that {member}'s membership had lapsed before they died, because the membership fee was not paid. | हमारे रिकॉर्ड के अनुसार, सदस्यता शुल्क न देने के कारण {member} की सदस्यता उनकी मृत्यु से पहले समाप्त हो चुकी थी। |
| `prefile_helpline.always` | Our records may be wrong, and our officers will check them. You can still file this request now, and we ask you to do so. | हमारे रिकॉर्ड में भूल हो सकती है, और हमारे अधिकारी इसकी जाँच करेंगे। आप यह अनुरोध अभी भी दर्ज कर सकते हैं, और हमारा आग्रह है कि आप इसे दर्ज करें। |

Three more keys hold the FIRST SENTENCE of lines already approved (Q2 B). A test pins each as the exact start of its parent, up to and including the first `.` / `।`:
`appeal.reason_not_member` (of `appeal.refused_not_member`), `appeal.reason_within_wait` (of `appeal.refused_within_wait`), `appeal.reason_lapsed` (of BOTH `appeal.refused_lapsed` and `appeal.refused_lapsed_within_90`: their first sentence is the same).

**The text message with the code — PROPOSED, ours (`-698` *"Ours"*); BigDev reads the Hindi at Task 0:**
- 32 (en): `TWT: {#var#} is the code for your call with our helpline. Tell it to the helpline on that call. If you did not call us, tell nobody. Valid 5 min.` (144 characters with a six-digit code, 1 part)
- 31 (hi): `TWT: हेल्पलाइन से आपकी बातचीत का कोड {#var#} है। इसे केवल उसी कॉल पर बताएँ। कॉल आपने नहीं की, तो किसी को न बताएँ। 5 मिनट तक मान्य।` (129 characters, 2 Unicode parts)

## Policy meaning (AI-10-1)

This story introduces and changes **no** predicate that gates a member's or a family's access to a benefit. Filing and asking for a review stay open to every caller who can do them today.
In the family's words: *"If I made the request, I can hear on the phone why it was refused, once I show it is me. A stranger cannot. If the Trust's records show a problem before I file, I am told that something
needs checking, and I am asked to file all the same."* ⛔ Checked against the Niyamavali: there is no benefit condition to check.

## What is true today (read on `f0a37611a`; ⛔ run)

**After a refusal**
- **F1** `<HelplineAppeal>` lists the selected member's claims in `denied` and the three appeal stages (`listHelplineAppealEligibility`). It shows a state, a date for a refusal on suspicion, and a button to file the appeal. No reason; the caller is checked only by reading back the member's name, on the page.
- **F2** The app gets its reason from `getMemberStatus` (`claims.appeal.handlers.ts`): `readStandingMembershipRefusal` gives a membership reason, mapped inline to four wire values, `null` for every other refusal. `deriveAppealView` (`apps/mobile/lib/appeal-status.ts`) picks the line.
- **F3** Why the reason disappears during a review: `readStandingMembershipRefusal` calls `readStandingRefusal` without `whileUnderAppeal`, so it answers only for a `denied` claim. The option already exists on the inner function. The app also shows the reason only inside the "ask for a review" block.
- **F4** A refusal on suspicion is recognised by `readSuspicionChainStart`; that stays true through an appeal. `appeal_until` in the helpline list is non-null exactly for those claims.
- **F5** After a final no (or a second refusal after a won appeal) the app shows `appeal.upheld_final` and `appeal.external_remedy`. In the helpline list both cases are `already_appealed`.

**Who the claimant is**
- **F6** `recheck` in `packages/domain/src/claim/answer-notice.ts` (6.42) already works out "the claimant now on file, or nobody": no contact record; two successor rules; a nominee who is found, or not yet cleared; then `readRefusedFilerRecipient` for the number. It is written inside the notice's own function.
- **F7** A refused claim's contact record can no longer be written, and filing does not create one. So some refused claims have no claimant on record.

**Codes**
- **F8** `sendHandoverOtp` / `verifyHandoverOtp` (`claims.service.ts`) send the app's code. The number comes from `resolveClaimNomineeRecipient`; `withHandoverHold` stops a finding from slipping in between. The code lives in `member_auth_otps` under a made-up key (`handover:<memberId>`), 3 minutes, 5 wrong tries. A correct code records the `claim_handover` step-up, which opens intake, **bank details** and more in the app.
- **F9** The sender is `deps.stepUpDelivery` with `intent: 'login'` (a caller-supplied number) and an optional `template: 'step_up'`. Off production it only logs the code.
- **F10** `buildMemberStepUpDelivery` (`apps/api/src/deps.ts`) refuses to start production without the two OTP template ids, and names a template in its log by `entry.text === login ? 'login' : 'step_up'`.
- **F11** `requestOtp` picks the lifetime from the pool's intent; there is no way to pass one.

**Before filing**
- **F12** The helpline asks for no date of death. After the read-back the operator picks the relationship and files.
- **F13** The three questions exist as pure rules and readers: `readJoiningAct`, `compareFeeCalendarDateWithDeathDate`, `readJoiningWaitLength`, `compareDeathWithJoiningWait`, `readLapseAtDeath`, `readCountedLapseDecision`. `getPreview` in `claims.membership-check.handlers.ts` puts them together for one claim, with the certificate's date **and the claim's bank-date record**, if the finance officer made one (6.39a: the joining fee; 6.39d: a yearly fee too).
- **F14** Filing can fail or join another claim: the claim door (`mustPassClaimDoor` + `resolveClaimIntakeDoor`), the re-file guard (`assertRefileAllowed`), an open claim of the same death (`getConvergenceCandidate`), a death whose payment is committed (`readPaymentCommittedClaimOfDeath`). All four are reads and take no lock of their own. ⚠ An ordinary refusal stops none of them: `denied` is a terminal state, so the family can file again and a new claim is made.
- **F15** `resolveClaimNomineeRecipient` answers `latest` in the ordinary case, and `latest` carries ⛔ version id; nor does a `member_nominees` row. The id is on the newest rank-1 row of `member_nominee_versions` (`currentRecipientRoot` in `nominee-handover.ts` reads it so).
- **F16** A failed send is a thrown `StepUpDeliveryError`, which ⛔ nothing maps to HTTP: left alone it is a 500. A template with no id throws `errorClass` `no_delivery_target`; a gateway fault throws another class.

## What the operator sees and reads (the one definition; AC1 to AC5)

| The claim in the list | Any caller | After the claimant's code |
|---|---|---|
| `can_appeal`, no date | the short line | the app's line for that refusal, whole: one of the four membership lines, else `appeal.eligible` |
| `under_appeal`, no date | the short line, then the stage line (`appeal.status_stage1/2/3`) | the reason's first sentence, then the stage line. No told reason ⇒ the stage line only |
| `can_appeal`, `under_appeal` or `time_limit_passed`, WITH a date (suspicion) | today's date line; under appeal the stage line | ⛔ no code offered |
| `already_appealed` | `appeal.upheld_final`, then `appeal.external_remedy` | ⛔ no code offered |
| `not_appealable` | as today | ⛔ no code offered |

Every line is shown in English and Hindi, as the read-back is today. "File an appeal for the family" stays where it is, for any caller.

## Build decisions: PROPOSED (BigDev to approve at Task 0; all are the author's)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | **The claimant's number comes from one shared function,** moved out of 6.42's `recheck` (from the contact record to the recipient, WITHOUT the agreement check): `packages/domain/src/claim/claimant-recipient.ts`. 6.42 calls it too, with no change in behaviour | A second copy of who the claimant is would drift. Cost: touches tested 6.42 code; its tests must pass unedited |
| DL2 | **The agreement to be contacted is ⛔ asked for** before sending the code | The caller is on the line and asks for it, as the app's code is sent today. Cost: a person who withdrew the agreement can still get this one text |
| DL3 | **Its own code, useless anywhere else.** Pool `step_up`, key `helpline-reason:<claimCaseId>` or `helpline-prefile:<memberId>`; `action_context` = `helpline_reason:<who>` / `helpline_prefile:<who>`, where `<who>` is the nominee version id, or `claimant:<contactId>:<claimantGeneration>`. For `latest` (F15) it is the id of the newest rank-1 version; if the member has ⛔ version at all, the word `latest`. Verifying works out `<who>` again and accepts only a match. ⛔ Never `claim_handover`, ⛔ no step-up recorded | A code told to an operator must not open bank details in the app (F8). Binding it to the person means a finding, a correction or a new claimant kills it. No table, no migration |
| DL4 | **Valid 5 minutes**, not 3 (`requestOtp` gets an optional `ttlMs`) | A grieving person must find the text during a call, on the same phone. Cost: two more minutes in which it can be guessed; five wrong tries still end it |
| DL5 | **One code, one telling.** The answer to a correct code carries the reason. The page keeps it only while that member is on screen; nothing is stored | Nothing to expire or leak. Cost: a page reload needs a new code |
| DL6 | **Every ordinary refusal looks the same before the code,** whether or not we have a reason to tell. After the code, a refusal without a told reason gives `appeal.eligible`, and the operator reads a staff hint: *"No reason is given for this kind of refusal."* | If only membership refusals offered a code, the offer itself would tell a stranger the reason. Cost: some claimants go through a code and hear no reason |
| DL7 | **The review line, the final words and the appeal button need no code** | Told line 5: *"Only the reason is held back"* |
| DL8 | **Before filing, the operator asks for the date of death** and presses "Check our records". The date is used for that one answer and ⛔ stored, logged or audited. It ⛔ blocks filing; a line on the page reminds the operator | The certificate does not exist yet, and the note told the Panel we would rely on the caller's date. Cost: one more hard question; an operator can skip it, and then the family is not prepared |
| DL9 | **"Our records show a problem"** = the first that applies, in the approval check's order: joining fee on or after the day of death; death within the joining wait; membership lapsed, with no exception a trustee allowed for that lapse. **A record that cannot be read is ⛔ a problem** (nothing is said) | The same rules and order as the officer's check, from the app's own records. Cost: a family with an unreadable record is not prepared. ⚠ **The officer can still answer otherwise:** they may have the bank's date for a payment, and before filing there is none. So a family can hear *"had lapsed"* or *"did not reach us"* and be cleared later. The approved "always" line (*"Our records may be wrong"*) is what covers it |
| DL10 | **Nothing is said when filing now would ⛔ start a new request** (F14: door, guard, open claim, payment committed), **⭐ or when this death already has a refused request** (any claim in `REFUSED_OR_UNDER_APPEAL_STATES`). The page's words are the same in every case | The first four: *"We can file this request for support now"* would be untrue. The fifth: the general line, read to any caller, would tell a stranger that the refusal was about the membership, which `-698` Q1 and DL6 hold back. Cost: a nominee who files again is not prepared. It narrows Q3 D, so it is asked: PQ3 |
| DL11 | A person who joined without paying (Submit) on or after the day of death: the general line, ⛔ code | No approved line is true for them. They paid nothing, and the fee line would suggest they should have |
| DL12 | The operator picks the text's language, Hindi first | They are speaking with the person. One rule for both codes |
| DL13 | The operator sees the number masked to its last four digits, with *"Do not read this number out."* | So they can answer *"I got nothing"*. They can already open the full number on the contact card. Cost: four digits on a screen |
| DL14 | Limits: 5 codes in 15 minutes per claim (or per member before filing), and the same for tries, with the existing throttle | Stops texts being used to trouble a family. Its shared overall limit also counts these |
| DL15 | **Template ids unset ⇒ 503 `helpline_code.not_available`,** and the page says to read the short (or general) line. **Any other failed send ⇒ 503 `helpline_code.send_failed`,** and the operator can send again. ⛔ The API still starts. Hindi and English are independent | A missing helpline template must not stop every login (F10). Two codes, because only one of them is worth trying again (F16) |
| DL16 | **PAN and Aadhaar: ⛔ built, ⛔ empty field on the page.** The duty is written on row `6-22e`: once it stores a number, the helpline must also ask for it | Nothing is held to compare, and an empty box invites staff to collect one. Cost: a note must be read later |

## Questions for the Panel (none blocks the build)

**PQ1 — a claimant found to have taken part in a fraud, or not yet cleared, calls and asks why.**
**§0:** `-698` says *"only the claimant"* hears the reason, and they are the claimant; telling them less than that is a narrowing, so it is the Panel's.
**The one fact:** you already decided they get no filing code (`-649`) and no answer text, or a delayed one (`-716`).

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** (built meanwhile) | No code; they hear the short line | A person found is not texted by us | They are asked to have *"the person who made the request"* call, and that is them. An honest one not yet cleared hears no reason until staff have said. ⚠ On a refused request with no appeal and no other request, staff cannot say it until row `6-45` lands (`-717`), so until then that person may never hear it |
| **B** | The code and the reason, as for any claimant | They hear what the app may show them anyway | We text a person found to have taken part |

**Our suggestion: A.** It follows both earlier answers. B is one condition.

**PQ2 — what the operator says when the answer is ⛔ a refusal.** Found writing this story; `-712` left it to this row, and `-698` answers only refusals.
6.42's text goes to every family and says to call. When the request was **approved**, or was **closed because the death is being paid on another request**, the operator sees the state and has no words. That the helpline carries the news is ruled (`2026-09-27-260` G3 A); the words, and who may hear them, are not.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | The claimant after a code hears the app's coming lines (`-596` step 3 *Approved*; for a closed request, new words). Anyone else: *"There is an answer. We can tell it only to the person who made the request."* | A stranger does not learn that money is coming | One more code on a happy call; new words to approve |
| **B** | Any caller who confirms the member's name hears it | No code | A stranger learns it |

**Our suggestion: A.** ⛔ Built here. **BigDev decides at Task 0** whether it is added to this story once ruled, or gets its own row. Until it is settled, Row 82 (e) is ⛔ met by this story's landing.

**PQ3 — a family whose request was refused files again. Does the operator say, before filing, that something needs checking?** Found at validation.
**§0:** `-698` Q3 D gives the general line when our records show a problem and makes no exception; saying less is a narrowing, so it is the Panel's.
**The one fact:** after a refusal, *"anyone else hears the short line"* (`-698` Q1). The general line, read to any caller, tells them the refusal was probably about the membership.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** (built meanwhile) | Nothing is said before filing. The reason is heard after the claimant's code, as after any refusal | A stranger learns nothing about the refusal | A nominee who is not the claimant files again without being prepared, and may be refused for the same reason |
| **B** | The general line, and the problem after the nominee's code, as for any family | That nominee is prepared | A stranger can learn that the refusal was about the membership; the nominee can hear the reason for a request someone else made |

**Our suggestion: A.** B is one condition removed.

## Acceptance Criteria

1. **The short line.** For every claim in the table's first two rows the page shows `appeal_helpline.short_line` in both languages before any code, whatever the refusal's reason. The list response does ⛔ carry a reason, or anything that differs by reason.
2. **The code goes to the claimant only (DL1).** Own number on the contact record; or, for a nominee claimant, the number on the latest correction of their entry; a recorded successor where 6.42's rules say so. No contact record, no sendable number, an unauthorised claimant, or a claimant who is found or not yet cleared ⇒ `{ sent: false }`, ⛔ no text, one staff sentence for all of them.
3. **The reason after a correct code.** The page shows the lines of the table's last column, equal to the app's approved lines byte for byte. A wrong, expired, used or superseded code, five wrong tries, or a claimant who changed since the sending ⇒ `{ verified: false }` and ⛔ no reason in the response.
4. **During a review.** The app shows the reason's first sentence above the stage line for the four told reasons, at all three stages, in both languages. It is gone once the review is decided. A refusal with no told reason, or on suspicion, shows the stage line only.
5. **Unchanged lines.** A refusal on suspicion shows its date line and ⛔ the short line and ⛔ a code. After a final no, or a second refusal after a won appeal, the helpline reads `appeal.upheld_final` and `appeal.external_remedy`. A claim sent back to staff still shows the review line in the app (Q4 A).
6. **Before filing, no problem.** No problem, an unreadable record, or any of DL10's five cases ⇒ `{ needs_checking: false, code_useful: false }` and one staff sentence, the same for all: the page does ⛔ show which.
7. **Before filing, a problem.** The page shows the general line. The page shows the date that was checked beside the result, so a mistyped year is seen. The response says that something needs checking and whether a code is worth sending, ⛔ which problem: `code_useful` is `true` when one of the three approved problem lines applies, `false` for DL11. ⛔ It says whether the nominee can be reached; that is the send's `{ sent: false }`. After the nominee's code (`resolveClaimNomineeRecipient`): the one matching line with the member's name, then the "always" line. With no name on record, the general line only and ⛔ no code: **the page** decides this from the selected member (the server ⛔ opens the name).
8. **Nobody is stopped.** Filing and "File an appeal for the family" work with no code, a wrong code, no date and no check.
9. **The code opens nothing else.** It creates no row in `member_step_up_elevations`; it is refused by the app's `handover-otp/verify`; an app code is refused here; a claim's code is refused for another claim of the same death.
10. **Nothing private escapes.** ⛔ The code, the full number, the date of death or the reason in any log, audit context in the clear, URL or error. Audit lines: code sent (or not), code accepted, code refused, records checked — with claim or member id, the operator and the keyed code tag. ⚠ The sink stores only a HASH of `context`, so the audit cannot say later WHICH line was told; that is accepted, because the reason must ⛔ stand in the clear there. ⛔ Put it in the type or the locator.
11. **Holds.** A template id unset ⇒ 503 `helpline_code.not_available` and the staff sentence, and the API starts. A gateway failure ⇒ 503 `helpline_code.send_failed`, and the operator can send again. Each writes the "code not sent" audit line. ⛔ A 500.
12. **Words.** The six new keys equal `-698` byte for byte in both languages; the three `appeal.reason_*` keys are the exact start of their parents; the two templates equal the DLT sheet.

## Tasks / Subtasks

- [x] **Task 0 — Before any code** (all ACs)
  - [x] 0.1 `git fetch origin`; rebase (`main` has moved); re-check the NUMBERS above; `ListAgents` and the other worktrees. Has 6.39d landed? If not, tell BigDev before starting. Files shared with open branches: Dev Notes, *Shared files*.
  - [x] 0.2 Put to BigDev in one message: DL1–DL16 with their costs; the Hindi and English of the code's text; the staff sentences (Task 4.5); PQ1, PQ2, PQ3 and where PQ2 is built.
  - [x] 0.3 Record the answers as an author-commit in `.decision-log.md`, committed ALONE, before records and code.
  - [x] 0.4 Write one Panel note for PQ1, PQ2 and PQ3 from `trustee-panel-routing-note-TEMPLATE.md`. BigDev reads and sends it. The build does not wait.
  - [x] 0.5 Write the counsel question `-698` owes (`counsel-question-<date>-6-41-checking-a-caller.md`): may a full PAN, or four Aadhaar digits, be used to check a caller. Blocks nothing here.
- [x] **Task 1 — Words and templates** (AC12)
  - [x] 1.1 The nine keys in both locale files, with a `$comment.` naming `-698`. Append only.
  - [x] 1.2 `packages/channels/src/otp-sms-template.ts`: widen `OtpIntent` with `helpline_hi` and `helpline_en`; keys `sms.dlt.template_id.otp_helpline.{hi,en}`; `OTP_SLOTS`; `version: 1`. Extend its test's `REGISTERED` table and its list.
  - [x] 1.3 Leave the two fixed lists at login and step-up: `OTP_INTENTS` in `apps/jobs/src/sms-otp-preflight.ts` and the boot loop in `deps.ts`.
  - [x] 1.4 DLT sheet: rows 31 (hi) and 32 (en) in the main table, the registered-text table, the cost line, the fixed share, SMS type (31 Unicode, 32 Normal), a row in *"If DLT rejects a template"* (BigDev's words, ⛔ the Panel's) and except them from the *"every Hindi text"* row, a Record row. `apps/jobs/tests/dlt-template-sheet.test.ts`: add both to `OTP_ROWS`; `EVERY_TEMPLATE` hard-codes `locale: 'en'` for OTP rows, so give each row its own locale. ⚠ The leg *"covers sixteen distinct sheet rows"* expects exactly 1 to 16 and goes red: make it the sixteen plus 31 and 32, listed, ⛔ a bare count; correct the file's "1–16" titles.
  - [x] 1.5 `packages/channels/tests/otp-sms-template.test.ts` and `apps/api/tests/unit/member-step-up-delivery-wiring.test.ts` each choose between login and step-up only (`versionFor` in the second): extend both to the new two.
- [x] **Task 2 — Sending seam** (AC9, AC11)
  - [x] 2.1 `StepUpOtpDelivery` (`step-up-delivery.ts`): the `login` arm's `template` also takes the two new values; `assertPayloadShape` in `sms-step-up-delivery.ts` allows exactly the three.
  - [x] 2.2 `deps.ts` `configKeyOf`: look the entry up in the registry by its text, ⛔ the two-way test (F10), or a helpline template's fault is logged as the step-up template's.
  - [x] 2.3 `requestOtp`: optional `ttlMs`. Default unchanged for every caller.
- [x] **Task 3 — Domain and API** (AC2, AC3, AC6 to AC11)
  - [x] 3.1 DL1: `claimant-recipient.ts`, returning the recipient with `<who>`, or a reason, or "wait". Rewire `recheck` with the same ANSWERS in the same order. The function returns the contact record too, so `recheck` can: (1) call it; (2) `no_contact_record` ⇒ as now; (3) judge the agreement on that record ⇒ `agreement_not_live`; (4) only then use the function's other answers (`claimant_not_authorised`, wait, recipient). ⚠ An agreement not live AND a claimant not authorised must still end `agreement_not_live`: add that leg.
  - [x] 3.2 `readStandingMembershipRefusal`: pass `whileUnderAppeal` through. Move the inline mapping of `getMemberStatus` into one function (reason → the four wire values) that both routes call. `getMemberStatus` passes `whileUnderAppeal: true`; update the contract's comment on `refusal_reason`.
  - [x] 3.3 `packages/domain/src/claim/prefile-outlook.ts`: DL9 to DL11 for `(member, date of death)`. Reuse the readers and rules of F13 and F14; export `mustPassClaimDoor`; read `lapse-at-death.ts` directly, ⛔ through `renewal-scheduler.ts`. A caught `RefileRequiresConfirmationError` means "nothing to say". DL10's fifth case is a read of the death's claims in `REFUSED_OR_UNDER_APPEAL_STATES`. ⛔ Lock, ⛔ write, ⛔ bank-date record (there is no claim yet): call `readLapseAtDeath` WITHOUT 6.39d's `bankPayment`, and compare the joining fee's recorded day.
  - [x] 3.4 `apps/api/src/modules/claims/helpline-caller-code.ts`: one `send` and one `verify` for both purposes, after `deliverHandoverOtp` / `verifyHeldHandoverOtp`: resolve; decrypt with `claim.resolveCorrectionMobile`; inside `withHandoverHold` (on the request's scope client, `inTransaction: true`) resolve again and mint; then deliver OUTSIDE the hold. `latest`: read the newest rank-1 version once and use it for both the number and `<who>` (F15). Catch `StepUpDeliveryError` around `deliver`: call `onPrimaryDeliveryFailure`, audit, then `ServiceUnavailableError` with `not_available` for `no_delivery_target`, else `send_failed` (F16). The number is always given, so there `no_delivery_target` can only mean the template. Verify: inside the hold, resolve, `verifyOtp` with `expectedMemberId`, compare `action_context`.
  - [x] 3.5 Five POST routes in `claims.helpline.routes.ts`, chain `[adminSession, scope, canFileClaim, throttle]`, no operator step-up (nothing is written to the claim):
    - `…/admin/claims/:claimCaseId/refusal-reason/code` `{ locale }` → `{ sent, mobile_masked }`
    - `…/admin/claims/:claimCaseId/refusal-reason/verify` `{ code }` → `{ verified: false }` or `{ verified: true, refusal_reason, claim_state }`
    - `…/admin/members/:memberId/prefile-check` `{ date_of_death }` → `{ needs_checking, code_useful }`
    - `…/admin/members/:memberId/prefile-check/code` `{ date_of_death, locale }` → `{ sent, mobile_masked }`
    - `…/admin/members/:memberId/prefile-check/verify` `{ date_of_death, code }` → `{ verified: false }` or `{ verified: true, problem }`

    Both `refusal-reason` routes first check that the claim is one of the table's first two rows (`readMemberAppealEligibility`: `can_appeal` or `under_appeal`, and ⛔ on a suspicion chain), else 409 `helpline_code.nothing_to_tell`; the `prefile-check` code route does the same when nothing needs checking. A claim or member outside the Pariwar ⇒ 404. `date_of_death`: a real calendar date, ⛔ after today in IST.
  - [x] 3.6 Two throttles in `otp-rate-limit.ts` (send, verify), keyed on the claim or member id from the path, LOWER-CASED (as the code's own key is), or another spelling of the same id gets a fresh limit.
  - [x] 3.7 Four audit types in `audit-sink.ts` under `helpline_claim.`; the resource locator is `claim:<id>` or `member:<id>`.
  - [x] 3.8 Contracts in `packages/contracts/src/claims/helpline-caller-code.ts`, `.strict()`. The reason enum is shared with `MemberAppealStatusResponse`, ⛔ typed twice.
- [x] **Task 4 — The helpline page** (AC1, AC3, AC5 to AC8, AC11)
  - [x] 4.1 `<CallerCode>`, used by both cards: language, "Send a code", masked number and its warning, code field, "Check the code", "Send a new code", the refusals in words. ⛔ Raw codes on screen.
  - [x] 4.2 `HelplineAppeal.tsx`: the table above. A line built from `Record<reason, key>`, so a new reason fails to compile.
  - [x] 4.3 `<HelplinePrefileCheck>` in the console shell between the relationship field and the File button, only while nothing is filed: date, "Check our records", the date that was checked, the lines.
  - [x] 4.4 Everything told, typed or sent belongs to ONE claim or member and disappears on a change of member, a new search, an unconfirmed read-back or a changed date. A late answer for the previous member ⛔ appears (`memberRef` in `HelplineAppeal` shows how). A correct code moves focus to the line to read out.
  - [x] 4.5 Staff sentences, PROPOSED: *"Read to the caller"* · *"To tell the reason, send a code to the person who made the request."* · *"Sent to the number ending {last4}. Do not read this number out."* · *"No code can be sent for this request. Read the short line."* · *"That code is not right, or it is no longer valid."* · *"Codes cannot be sent just now. Read the short line."* (before filing, both say *"Read only the line above."* in place of *"Read the short line."*) · *"The code could not be sent. Try again."* · *"Checked for a death on {date}."* · *"No reason is given for this kind of refusal."* · *"Ask for the date of death, then check our records before you file."* · *"There is nothing to read out. You can file now."*
- [x] **Task 5 — The app** (AC4, AC5)
  - [x] 5.1 `deriveAppealView`: a new `reasonKey`, set only when `appeal_status === 'open'`, a stage line shows, and `refusal_reason` is not null.
  - [x] 5.2 `AppealStatusCard`: the reason above the stage line, its own `testID`.
  - [x] 5.3 `AppealStatusSection` announces only the stage line after a press, as now. The reason also shows at once, because the confirmed write keeps `refusal_reason` from the last read.
  - [x] 5.4 Correct the comment on `isWonAppealStillUnderReview` (*"asked of the Panel"*): ruled, `-698` Q4 A.
- [x] **Task 6 — Records**
  - [x] 6.1 `deferred-work.md`: `6.39b-DL13a`, `6.39c-D3` and the 6.39 Task 8 item (the reason during an appeal) closed AT LANDING; a new item on row `6-22e` for DL16, and a line on that row in `sprint-status.yaml` and `epics.md`.
  - [x] 6.2 Roster, dated lines only, ⛔ a new row: Row 59 (`6.39c-D3`) and Row 60 (`-535` item 9) at landing. Row 60 stays open until templates 31 and 32 are approved and set, because until then only the short line can be read. Row 82 (e): what PQ2 leaves open. PQ1's and PQ3's answers, if they differ from A, are one condition each.
  - [x] 6.3 `docs/runbooks/personal-data-breach-response.md`, the working list: MSG91 also receives a nominee's or claimant's number with this code. Changelog row as 6.42's.
- [x] **Task 7 — Proof** (all ACs): the list below. The full `ci:local` once, after the code review.

### Review Findings

Code review 2026-12-30, **chunk 1 of 2** (server: `apps/api`, `packages/{domain,contracts,channels}`, `apps/jobs` tests; `c329403c9..5c77d4886`). Three read-only layers, none failed. No test was run. Chunk 2 (admin page, app, words) is not reviewed yet.

- [x] [Review][Patch] (medium) Limit `prefile-check` to 5 per member in 15 minutes: it has no throttle and returns `needs_checking` per date, so a caller who gets the operator to try several dates can work out which problem it is and roughly from when, with no code (`-698` Q3 D: the general line "does not say what the problem is"). Decided by BigDev 2026-12-30 (review decision, option 1); the cost accepted: an operator who needs more tries waits, filing is never blocked; a few dates still reveal something. The page needs a 429 sentence for the check (today it would say "Try again"), and the re-check after a stale answer uses the same allowance [apps/api/src/modules/claims/claims.helpline.routes.ts; apps/admin/src/modules/helpline-claims/HelplinePrefileCheck.tsx:66]
- [x] [Review][Patch] (medium) No test fails if the death's shared hold is removed from send or verify: the one race leg commits its correction before the hold is taken [apps/api/tests/integration/claims/helpline-caller-code.spec.ts:209]
- [x] [Review][Patch] (medium) The two before-filing code routes have no 403, other-Pariwar 404 or throttle test [apps/api/tests/integration/claims/helpline-caller-code.spec.ts:404]
- [x] [Review][Patch] (medium) Before filing, a member whose older nominee version was corrected after a later declaration has the code sent to the corrected older person, not to the `member_nominees` number the app's own code uses (narrow: needs a claim later closed, e.g. found alive). Read `who` from the newest rank-1 version first, then the number from `member_nominees` [packages/domain/src/claim/claimant-recipient.ts:99]
- [x] [Review][Patch] (low) The code's throttle keys carry no Pariwar, so a staff member of one Pariwar who knows another's claim or member id can use up its five sends or tries (the requests themselves answer 404) [apps/api/src/modules/auth/member/otp-rate-limit.ts:161]
- [x] [Review][Patch] (low) AC10's keyed code tag is asserted by no test; the same leg also lists the before-filing audit lines twice [apps/api/tests/integration/claims/helpline-caller-code.spec.ts:440]
- [x] [Review][Defer] (low) A code check or send holds the request's connection and takes more from the pool; about ten at once could stall until timeout. The app's handover send has the same shape [apps/api/src/modules/claims/helpline-caller-code.ts:94] — deferred, pre-existing
- [x] [Review][Defer] (low) A resend that fails has already ended the earlier code (e.g. Hindi sent, then English with its template id unset): `requestOtp` invalidates before delivery [apps/api/src/modules/auth/member/member-otp.service.ts:53] — deferred, pre-existing
- [x] [Review][Defer] (low) Two sends at the same moment can leave two live codes; the older text is then refused and counts a try [apps/api/src/modules/auth/member/member-otp.service.ts:53] — deferred, pre-existing

**Chunk 2 of 2** (admin page, app, words: `apps/{admin,mobile}`, `packages/i18n`). Three read-only layers, none failed. No test was run. The ruled words match `-698` in both languages.

- [x] [Review][Decision] (low) Approved as built, BigDev 2026-12-30 (`-731`). Staff words that neither `-726` item 18 nor `-727` lists: "Before you file", "Date of death", "Sending…", "Checking…", "Hindi", "English"; and three the fixes added: "Too many checks for this member. Wait 15 minutes, then try again.", "This request has changed." (shortened after the adversarial review, below), "A new code was sent. Only the new one works." [apps/admin/src/modules/helpline-claims/i18n-en.ts:210]
- [x] [Review][Patch] (medium) A late "nothing to tell" answer for an earlier date re-checks that date and replaces the new date's result: `onStale` is not guarded by `run.current` (Task 4.4) [apps/admin/src/modules/helpline-claims/HelplinePrefileCheck.tsx:128]
- [x] [Review][Patch] (medium) A screen reader may hear nothing: the check's result and "Sent to…" are status regions inserted already filled, the general line is in no live region, a second send changes no words, and a stale answer removes the code box with no words (checklist 13(d)) [apps/admin/src/modules/helpline-claims/CallerCode.tsx:112, HelplinePrefileCheck.tsx:104]
- [x] [Review][Patch] (low) After a resend that fails with 503, "Sent to the number ending…" and the code box stay, though the earlier code has ended [apps/admin/src/modules/helpline-claims/CallerCode.tsx:81]
- [x] [Review][Patch] (low) Pressing "Check our records" again for the same date removes the lines being read out; another text is then needed [apps/admin/src/modules/helpline-claims/HelplinePrefileCheck.tsx:56]
- [x] [Review][Patch] (low) Code checked, appeal filed, list refresh fails: the whole refused line ("you can ask us again") stays beside "The appeal was filed" [apps/admin/src/modules/helpline-claims/RefusalLines.tsx:43]
- [x] [Review][Patch] (low) Test gaps: no send is held across a member change; the AC8 leg never un-ticks the read-back; nothing fails if `networkMode: 'always'` or `gcTime: 0` is removed [apps/admin/tests/helpline-caller-code.test.tsx; apps/admin/src/api/hooks.ts:3167]

**Fixes applied 2026-12-30** (BigDev: option 1, apply them all). Then a fourth read-only reviewer read the fix diff alone and found four more, all fixed:

- [x] [Review][Patch] (medium) A resend that failed could say "A new code was sent" (now said only after a send that did replace a code)
- [x] [Review][Patch] (medium) The new "not counted in the logins' budget" leg read a row every spec file writes, so it would fail at random on a full run (now watches this app's writes)
- [x] [Review][Patch] (low) "This request has changed" vanished with the claim's row when the claim left the list (now said on the card)
- [x] [Review][Patch] (low) A filed refusal on suspicion kept "can be appealed until" when the list could not be read again

**Proof.** Admin 59 of 59; on the test server the helpline code spec (37 legs) passed, and domain `claimant-recipient`, `prefile-outlook` and `answer-notice` 73 of 73; types and lint for domain, API and admin, and the wording check, green. Each fix was broken once on purpose and its test failed: admin 13 of 13, API 8 of 8, domain 1 of 1. ⛔ Run yet: the full `ci:local`. ⛔ Tried with a screen reader.

**Seen in a browser after the fixes, 2026-12-30** (this Mac; throwaway database; seeded API with the real routes; headless): the build session's checks plus one for each admin fix that can be shown in a browser. Chromium 37 of 37. WebKit 36 of 37: the one miss is Safari's own rule (a button clicked with the mouse takes ⛔ focus); by keyboard the focus stays. ⛔ Shown in the browser: the late answer for an earlier date (the component test covers it). ⛔ Run: the app (no fix touched it).
- Noticed: when the claim leaves the list, the sentence then approved ("…Read the lines shown now.") stood above "This member has no refused claim.". Fixed by the shorter sentence, below.

**Adversarial review of the fixes, 2026-12-30** (at BigDev's ask; one read-only layer that did ⛔ read the story or the decision log). BigDev: *"yes"* to these five.

- [x] [Review][Patch] (medium) Before filing, `prefile-check/verify` answered by the date whatever six digits were sent, so it told whether there was a problem past the check's limit (by the API, ⛔ from the page). The code is now checked first
- [x] [Review][Patch] (medium) "Check our records" again on a general-line-only result spent a check, and the sixth removed the line. ⛔ Asked again while a line is on screen
- [x] [Review][Patch] (low) Filed with the list unread, the row still said "Can be appealed."
- [x] [Review][Patch] (low) "Read the lines shown now" could show before the re-read, or with no lines; shortened (`-731`)
- [x] [Review][Patch] (low) The limit legs could straddle two 15-minute windows; the clock is held still
- [x] [Review][Defer] (low) `6.41-CR-W4`: two nominee corrections in one rare order leave the old number on `member_nominees` [packages/domain/src/claim/nominee-correction-persist.ts:335] — deferred, pre-existing

Not taken: the code box stays after a network error (whether the old code is dead is unknown); the limit's audit line names no operator; "This request has changed." stays until the member changes; a failed resend speaks "Sent to…" again. `prefile-check/code` still answers by the date (five per window; each hit texts the nominee and is logged).

After these: admin 61 of 61; the helpline code spec 38 of 38; types, lint and the wording check green; the three code fixes each broken once, their tests failed. ⛔ Seen in a browser after these five.

**The full run, 2026-12-30** (test server, `pnpm ci:local`): 44 of 45 jobs green; `integration-tests` failed in 16 API files, mostly `429`. Cause: the helpline spec's codes count on the `__global__` counter that every spec file shares (1,000 a window; 1,081 in one), and its five-minute leg opened a later window, which another file's give-back then paid into. The spec now gives back what it counts (68 → 3 when run alone). The whole API suite run again on a fresh database: 369 files passed, 1 skipped; 5,193 tests; the counter's highest window 557. The other packages had passed in the full run. ⛔ Run again: the whole `ci:local` (GitHub's `ci.yml` on the PR is the gate).

## Tests

- **Domain, live database.** `claimant-recipient`: nominee, corrected nominee (head of the chain), non-nominee, no record, both successor rules, found, not cleared, cleared. 6.42's `answer-notice.spec.ts` passes ⛔ edited.
- `prefile-outlook`: each problem alone; two at once (order); the day before, on and after each edge; a lapse with an allowed exception, and with a refused one; Submit-joiner; unreadable wait and lapse; each of DL10's five cases, with a control that differs only in that fact (the fifth: an ordinary refusal of a member whose record shows a lapse ⇒ nothing; the same member with no claim ⇒ the general line).
- `readStandingMembershipRefusal` at each appeal stage, for each reason; ⛔ after a reversal.
- **API, live database, over HTTP.** Real refusals through the real writers, one per told reason, plus `other`, R9 and suspicion. Send → verify → the line. Wrong code five times; expired (move the clock); a second send kills the first; claimant changed, corrected and found between send and verify; another claim of the same death; the app's code here and this code in the app (AC9); no row in `member_step_up_elevations`; another Pariwar ⇒ 404; an operator without `claim.file` ⇒ 403; both throttles; template unset ⇒ 503 `not_available` and a gateway fault ⇒ 503 `send_failed` (inject a delivery that throws each class: off production the stub never fails). A nominee re-declared between send and verify (`latest`, a new version) ⇒ `{ verified: false }`. ⛔ Date, code or number in captured logs and audit lines.
- **Uniform before the code:** the list response and the `code` response for a membership refusal and an `other` refusal are equal but for ids and dates.
- **Admin page:** every row of the table, with the real `t()` in both languages; switch member while a send and a verify are in flight; no name on record; the checked date shown, and gone when the date is changed; filing works after a wrong code. Keep the assertions of `suspicion-refusal-helpline-appeal.test.tsx`.
- **App:** `appeal-status-section-render.test.ts` has *"an open appeal shows the stage line and ⛔ refusal line"*: this story reverses it. Change that leg to the ruled behaviour, and keep a `refusal_reason: null` leg for the old one. The three `reason_*` keys against their parents, both languages.
- **Sending seam:** `member-step-up-delivery-wiring.test.ts`: production starts with templates 31 and 32 unset; a fault on 31 is logged under its own key.
- **Turn each guard off once and see its test fail,** at least: the `<who>` comparison, the separate key, the suspicion check, the found / not-cleared arm, the hold's second read, each DL10 case, the lapse exception, the page's reset on a member change. Say "proven red" only for those actually broken.
- **Seen working:** the admin page in Chromium and WebKit with the seeded API (the code is in the API log off production); the app's card on the emulator in Hindi, font 1.0 and 2.0, during a review.
- Run: `env -u DATABASE_URL` before any unscoped run; check the machine's load first and run one heavy suite at a time. `pnpm microcopy:test`, `turbo` lint and typecheck, and the OpenAPI determinism check before the PR (contracts change).

## Dev Notes

### Do not
- give the operator the reason, the problem or "this one has a reason" before a correct code;
- reuse `claim_handover`, `handover:` or `requireMemberStepUp` for these codes;
- add a table, a migration, a feature flag, a permission key or a staff step-up;
- reword an approved line, or swap "claim" for "request for support" in the old ones (row `6-44`);
- fill the claim's date of death from the operator's field, or add Q3's words to the app.

### Traps
1. `verifyOtp` burns a code whose `action_context` does not match. That is right here: it was minted for someone else.
2. A wrong code must answer **200** `{ verified: false }`. The OTP writes run on `deps.pool`, outside the scope transaction, so the try is counted either way; ⛔ move them into the scope transaction.
3. `withHandoverHold` without `inTransaction: true` on the scope client can leave the lock on a pooled connection (its own header).
4. ⛔ Call KMS or the gateway inside the hold: every filing and finding for that death waits on it.
5. `closed` claims and claims closed for no response are ⛔ "refused, with a reason": `not_appealable` stays as today.
6. The four wire reasons give three first sentences (both lapse lines start the same).
7. `t()` throws on a missing parameter: `{member}` needs a real name. ⛔ `NAME_FALLBACK` ("the member") inside a Hindi sentence.
8. The wording gate reads the admin code too: "receipt", "report" and "invoice" fail in copy, test ids and comments.
9. A comment holding two asterisks followed by a slash closes a block comment.
10. A POST body is used for the date, ⛔ a query string: URLs are logged.
11. ⛔ Tell the operator, in any words, WHY nothing is to be read before filing: *"this death has a refused request"* is already on the appeal card, but *"our records show a problem, and it is held back"* would undo DL10.

### Files

| Change | Files |
|---|---|
| New | `packages/domain/src/claim/{claimant-recipient,prefile-outlook}.ts` · `packages/contracts/src/claims/helpline-caller-code.ts` · `apps/api/src/modules/claims/helpline-caller-code.ts` · `apps/admin/src/modules/helpline-claims/{CallerCode,HelplinePrefileCheck}.tsx` · tests |
| Domain | `claim/{answer-notice,membership-check-read,lapse-exception-read (comment),icp (export),index}.ts` |
| API | `modules/claims/{claims.appeal.handlers,claims.helpline.handlers,claims.helpline.routes}.ts` · `modules/auth/shared/{step-up-delivery,sms-step-up-delivery}.ts` · `modules/auth/member/{member-otp.service,otp-rate-limit}.ts` · `deps.ts` · `audit/audit-sink.ts` |
| Admin | `helpline-claims/{HelplineAppeal,HelplineClaimPage,HelplineConsoleShell}.tsx` · `helpline-claims/i18n-en.ts` · `api/{client,hooks}.ts` |
| App | `lib/appeal-status.ts` · `components/claim/AppealStatusCard.tsx` |
| Shared, docs | `packages/contracts/src/claims/appeal.ts` + barrel · `packages/channels/src/otp-sms-template.ts` · `packages/i18n/locales/{en,hi}/claim.json` · the DLT sheet · roster · `deferred-work.md` · `epics.md` · the breach runbook |

**Current behaviour of the files changed, and what must keep working**
- `HelplineAppeal.tsx`: per-claim filing state that survives filing a second claim, the held button until the list catches up, and the reset on a member change. Add beside it, ⛔ inside its state.
- `HelplineClaimPage.tsx`: `resetDownstreamState` runs on EVERY change of member or search; a change of caller is held while a filing is in flight. New state joins that reset.
- `claims.appeal.handlers.ts` `getMemberStatus`: ownership check first; `can_initiate` judged by the write's own guard. Only `refusal_reason` changes, and only during a review.
- `answer-notice.ts` `recheck`: the ORDER of its answers decides what an `attempting` row ends as (6.42 AC4 to AC6). Keep it.
- `sms-step-up-delivery.ts` and `deps.ts`: every login depends on them. A login or step-up payload behaves exactly as before.

**Shared files (other open branches, read 2026-12-29)**
- **6.39d:** `member/lapse-at-death.ts` (a new optional last argument), `claim/{lapse-exception-read,fee-bank-date-read,index}.ts`, `claims.membership-check.handlers.ts`, `audit-sink.ts`, `contracts/src/claims/index.ts`, admin `api/{client,hooks}.ts`.
- **7.21:** `audit-sink.ts`, admin `api/{client,hooks}.ts`. **13.6a:** admin `api/{client,hooks}.ts`, `emit-openapi.ts`, `openapi/v1.yaml`.
- All three also change `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml`, `epics.md` and the roster.

**Not built, on purpose:** a claimant with no contact record or a changed number still hears only the short line (`-698`'s accepted cost).

No library is added or upgraded, so no version research was needed.

### Go-live items for BigDev

| # | What | Suggested |
|---|---|---|
| 1 | Until templates 31 and 32 are approved and their ids set, no code goes out: every caller hears only the short line, and before filing only the general line | A dated line on Row 60, ⛔ a new row |
| 2 | Counsel's answer on the PAN / Aadhaar digits (Task 0.5) | ⛔ A condition for this story; one for the second check on row `6-22e` |
| 3 | PQ1 and PQ3 are answered, and the code follows the answers | A dated line on Row 60 |
| 4 | PQ2: approved and closed requests have no helpline words | Settle before the 6.42 text is switched on (Row 82 (e)) |

### Previous work to read first
`6-42-family-is-told-the-outcome-of-its-appeal.md` (who the claimant is; its code review: a found person slipped through the first build); `6-24a` / `6-40` (the appeal card on both sides); `6-22c` (the hold on the code, and why);
`6-39c` (the lapse rules). Memory of those reviews: a guard copied without its leg is the commonest finding.

### Project Structure Notes
Rules and reads live in `packages/domain/src/claim/`; decrypting, codes and texts in `apps/api`; staff copy in the module's `i18n-en.ts`; what is read to a family in `claim.json`. No conflict with the unified structure.

### References
- `.decision-log.md`: `-698`, `-664`, `-592` items 7 and 8, `-593`, `-596`, `-649`, `-669`, `-672`, `-699`, `-712`, `-716`, `-717`, `-719` (6.39d's branch), `-535` item 9, `-260` G3
- `_bmad-output/planning-artifacts/epics.md` § Story 6.41; the routing note named above
- Roster Rows 30, 59, 60, 82; `docs/launch-gate-inventory/dlt-template-requests-6-19.md`
- Code: named in F1 to F16

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-30

### Debug Log References

**Seen working, 2026-12-30 (seeded API with the real routes and real encrypted numbers; the code read from the captured delivery)**
- **Admin page, headless Chromium and WebKit:** 24 checks in each. The short line before any code; the Hindi and the English text; a wrong code; the reason in both languages with the focus on it; the appeal filed and the first sentence kept above the review line; a reload forgets it; a missing template and
  a dead gateway in words; a refusal on suspicion, a final no; before filing: nothing, the general line, the nominee's code and the line with the name; the read-back taken back; no date and no code in any URL. Chromium 24 of 24, WebKit 23 of 24: the one miss is Safari's own rule (a button pressed with the
  mouse takes ⛔ focus); pressed by keyboard the focus stays (checked). The API log held ⛔ date of death and ⛔ number.
- **App, Android emulator `Pixel_9`, Hindi:** during a review the reason stands above the review line at font 1.0 and 2.0, whole; a refusal with ⛔ told reason shows the review line only. The clipped Hindi HEADINGS at 2.0 are the known `11b.5c-DEV-D1`, ⛔ this card. TalkBack ⛔ run (non-blocking, `-568`).
- ⛔ Seen: a real SMS (templates 31 and 32 are ⛔ registered), a production build.

**Regression, 2026-12-30 (Linux test server, at `d08d7d4d7`):** domain live `claim`, `member`, `nominee` 2,421 of 2,421; API live `claims`, `member-auth`, `memorial`, `withdrawal` 1,204 of 1,204; jobs live (claim texts and reminders) 434 of 434; unit suites 38 of 38 tasks; lint, types, build, every static gate and the OpenAPI determinism check green.
After it only `apps/api/src/deps.ts` and its test changed (the `NOT_FOUND` fix): its two suites 60 of 60, types and lint green. ⛔ Run: the live suites of the other areas and the full `ci:local` (once, after the code review).

**Guards turned off once each, in a copy on the test server: 46 tried, 45 made their own test fail** (domain 18 of 18, API 15 of 15, admin 12 of 13). The `NOT_FOUND` fix's test was seen red before the fix. The one that survived, the `key` that remounts the check before filing for each member, is a second lock: changing the
member already takes the read-back away, and the box with it. ⚠ The first run of the last five API guards was void (every test red): repeated runs had used up the shared limit of 1,000 codes in 15 minutes. Run again with the counter cleared, each failed for its own reason only (⇒ `deferred-work.md` 6.41-D3).

### Completion Notes List

- 2026-12-29 (create-story): Ultimate context engine analysis completed - comprehensive developer guide created. Written from the code and the rulings; no test run.
- 2026-12-29 (create-story, validate): one inline pass, reading only. 11 findings, 5 of them must-fix; BigDev: *"apply all"*. The six new lines equal `-698` in both languages and pass the wording check. No test suite was run.

- 2026-12-30 (dev-story, Task 0): rebased twice, both commits unchanged. BigDev: *"yes to all, hindi is ok, separate row for PQ2"* ⇒ `2026-12-30-726`; PQ2 is row `6-46`. Panel note (PQ1 to PQ3) and counsel question written, ⛔ sent.
- 2026-12-30 (dev-story, Tasks 1 to 7): BUILT. Story 6.42's `answer-notice.spec.ts` passes ⛔ edited (37 of 37). ⛔ Migration, ⛔ permission key, ⛔ flag, ⛔ library.
- **Found while building, fixed:** in production a template id that was never created is a THROWN `NOT_FOUND`, ⛔ a blank, so until BigDev sets the ids the operator would have been told *"Try again"* for ever, ⛔ *"Codes cannot be sent just now"* (`deps.ts`). And a failed refresh of the refused-claims list took the reason
  off the page while the operator was reading it out; the list now stays, with the error beside it.
- **Where the build differs from the tasks, and why:** (1) FIVE audit types, ⛔ four (Task 3.7): the sink keeps only a hash of the context, so "sent" and "not sent" need a type each for AC11's line to be readable. (2) `POST …/prefile-check` has ⛔ throttle (Task 3.5's chain): it sends nothing and checks no code, and an operator corrects a mistyped
  date there; its two sibling routes are throttled. (3) `prefile-check/verify` too answers 409 `helpline_code.nothing_to_tell` when there is nothing left to tell (a request filed or refused since). (4) The refusal lines are their own component, `RefusalLines.tsx`, ⛔ inside `HelplineAppeal`'s state. (5) The nominee before filing is
  `readPrefileNominee`, beside the claimant's function: one read for the number and `who` (F15).
- ⚠ **Seven staff wordings are ⛔ in `-726` item 18 and wait for BigDev:** *"To say what it is, send a code to the nominee."* · *"The code has six digits."* · *"Too many codes or tries for this request. Wait 15 minutes, then try again."* · *"That could not be checked just now. Try again."* · *"The date of death is after today. Check it with the caller."* · the labels *"Language of the text"*
  and *"Code the caller reads out"*.
- **Owed:** the code review, then ONE full `ci:local`; the landing; the Panel's answers (PQ1, PQ3); templates 31 and 32.
- 2026-12-30 (after the build): the seven wordings above are APPROVED as built (`2026-12-30-727`; ⛔ code change). The Panel note (PQ1 to PQ3) is SENT by BigDev, ⛔ ruled. The counsel question is ⛔ recorded as sent. Checked again on `248d7ee6f`: 208 unit tests of this story, the API's types, lint of the API folders it touches and the wording gate, all green.
- 2026-12-30 (after the build): the Panel RULED PQ1 A, PQ2 A, PQ3 A (`2026-12-30-728`, DR + KB). PQ1 A and PQ3 A are what is built: ⛔ change in behaviour, three code comments now cite the ruling. PQ2 A goes to row `6-46`. The counsel question is SENT by BigDev the same day, ⛔ answered; it is ⛔ a condition for this story. Still owed: the code review, then ONE full `ci:local`; the landing; templates 31 and 32.
- 2026-12-30 (code review): two chunks, then the fix diff; see *Review Findings*. Completion note (2) above (`prefile-check` without a throttle) is superseded: it now allows 5 checks per member in 15 minutes, counted apart from the budget the logins share (BigDev, review decision, option 1).
- **Landed (2026-12-30):** PR #443 LANDED on main by fast-forward, `c329403c9..5dbc27719`, 24 commits; PR run `52700038087` 53/53 on attempt 2 (attempt 1: two mobile tests of other stories); main's run `52703665127` 53/53 on attempt 2 (attempt 1: three jobs, each a random failure in another story's test, `6.41-CR-W5`). Earlier lines here that say "not pushed", "not landed" or `review` are what was true then. ⚠ Not live: templates 31 and 32 are ⛔ registered (roster Row 60).

### File List

**New**
- `apps/admin/src/modules/helpline-claims/CallerCode.tsx`
- `apps/admin/src/modules/helpline-claims/HelplinePrefileCheck.tsx`
- `apps/admin/src/modules/helpline-claims/RefusalLines.tsx`
- `apps/admin/tests/helpline-caller-code.test.tsx`
- `apps/api/src/modules/claims/claims.helpline-caller-code.handlers.ts`
- `apps/api/src/modules/claims/helpline-caller-code.ts`
- `apps/api/src/modules/claims/told-refusal-reason.ts`
- `apps/api/tests/integration/claims/helpline-caller-code.spec.ts`
- `apps/api/tests/unit/helpline-caller-code.test.ts`
- `packages/contracts/src/claims/helpline-caller-code.ts`
- `packages/domain/src/claim/claimant-recipient.ts`
- `packages/domain/src/claim/prefile-outlook.ts`
- `packages/domain/tests/integration/claim/claimant-recipient.spec.ts`
- `packages/domain/tests/integration/claim/prefile-outlook.spec.ts`
- `packages/i18n/tests/helpline-refusal-copy.test.ts`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-30-6-41-who-hears-the-answer-on-the-helpline.md`
- `_bmad-output/planning-artifacts/counsel-question-2026-12-30-6-41-checking-a-caller.md`

**Changed**
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/helpline-claims/HelplineAppeal.tsx`
- `apps/admin/src/modules/helpline-claims/HelplineClaimPage.tsx`
- `apps/admin/src/modules/helpline-claims/HelplineConsoleShell.tsx`
- `apps/admin/src/modules/helpline-claims/i18n-en.ts`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/deps.ts`
- `apps/api/src/modules/auth/member/member-otp.service.ts`
- `apps/api/src/modules/auth/member/otp-rate-limit.ts`
- `apps/api/src/modules/auth/shared/sms-step-up-delivery.ts`
- `apps/api/src/modules/auth/shared/step-up-delivery.ts`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/src/modules/claims/claims.helpline.routes.ts`
- `apps/api/tests/unit/member-step-up-delivery-wiring.test.ts`
- `apps/api/tests/unit/sms-step-up-delivery.test.ts`
- `apps/jobs/tests/dlt-template-sheet.test.ts`
- `apps/jobs/tests/sms-segment-cost.test.ts`
- `apps/mobile/components/claim/AppealStatusCard.tsx`
- `apps/mobile/lib/appeal-status.ts`
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts`
- `apps/mobile/tests/unit/appeal-status.test.ts`
- `docs/launch-gate-inventory/dlt-template-requests-6-19.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/personal-data-breach-response.md`
- `friction-budget.md`
- `packages/channels/src/otp-sms-template.ts`
- `packages/channels/tests/otp-sms-template.test.ts`
- `packages/contracts/src/claims/appeal.ts`
- `packages/contracts/src/claims/index.ts`
- `packages/domain/src/claim/answer-notice.ts`
- `packages/domain/src/claim/icp.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/lapse-exception-read.ts`
- `packages/domain/src/claim/membership-check-read.ts`
- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/hi/claim.json`
- `.decision-log.md` · `_bmad-output/implementation-artifacts/sprint-status.yaml` · this file

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-30 | 3.0 | DONE: PR #443 landed on main by fast-forward (`5dbc27719`). |
| 2026-12-30 | 2.3 | Code review (two chunks and the fix diff): 21 fixes applied (the last five after an adversarial review), 4 deferred (`6.41-CR-W1` to `W4`); the check before filing is limited to 5 per member in 15 minutes; the limit and nine staff sentences recorded as `-731`; the full run found the helpline spec using up the shared code budget, fixed, and the API suite then green. Status stays `review` until it lands |
| 2026-12-30 | 2.2 | The Panel ruled PQ1 A, PQ2 A, PQ3 A (`-728`): the build stands as it is; three comments cite the ruling. Status stays `review` |
| 2026-12-30 | 2.1 | Records only: the seven staff wordings approved as built (`-727`); the Panel note sent, ⛔ ruled. Status stays `review` |
| 2026-12-30 | 2.0 | BUILT, Tasks 1 to 7; `in-progress` → `review`. Seen in two browsers and on the emulator. Differences from the tasks, and seven staff wordings that wait for BigDev, are in the completion notes. ⛔ Pushed; the full `ci:local` follows the code review |
| 2026-12-30 | 1.2 | Dev-story started: `ready-for-dev` → `in-progress`. DL1–DL16, the text and the staff sentences approved (`-726`); PQ2 moved to row `6-46`; the Panel note and the counsel question written |
| 2026-12-29 | 1.1 | Validated, 11 points applied. Nothing is read before filing when the death already has a refused request (DL10; PQ3 for the Panel); the code is tied to the newest nominee version; two 503 codes; the sixteen-row sheet test; DL9 says when the officer can answer otherwise; row `6-45` in PQ1; numbers; shared files; build after 6.39d. Status unchanged |
| 2026-12-29 | 1.0 | Created: `backlog` → `ready-for-dev`. DL1–DL16 proposed; PQ1 and PQ2 are the Panel's and do not block |
