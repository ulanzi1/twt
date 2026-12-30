---
baseline_commit: c329403c9
---

# Story 7.22: Polls on the Trust's choices, approved by a trustee, with results members can see `[GOVERNANCE / SURFACE]`

Status: done

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.22 at c329403c9 (= origin/main, fetched), worktree .claude/worktrees/7-22-polls,
branch story/7-22-polls-approved-by-a-trustee-with-results-members-see. Its upstream is origin/main: push the first time with an explicit refspec.
No node_modules yet: run `pnpm install` in the worktree first.
v1.1 (2026-12-30) - DL1 changed by BigDev: *"can we just build single choice and multiple choice? Exclude write an answer for now."* 
v1.3 (2026-12-30) - DL1 to DL10 ANSWERED by BigDev ("yes to all ten"): Decision 2026-12-30-730, committed alone. The Hindi was shown after that answer.
v1.6 (2026-12-30) - VALIDATED: 15 findings, 6 of them must-fix, all applied (BigDev: "A for 2, apply all"); third dated line on -730, committed alone.
Checked by reading the code at c329403c9, plus three small trials on a throwaway PostgreSQL 18.3 (removed). No repository test was run.

NUMBERS (read 2026-12-30 on every local and fetched branch and in every worktree; read again at Task 0 and on any rebase):
decision ids: 2026-12-30-730 used, next free -731 (-729 is row 7-16's) | migration: ONE, 0272, `when` later than 1798287240000 | PERMISSION_CATALOG_VERSION 85 -> 86, keys 125 -> 126 |
one new key `survey.approve` (DL9) | new flag, ADR, roster row: none. The later lander renumbers.

TRIED while writing this: a draft of the migration on a throwaway PostgreSQL 18.3 (removed; CI is 16.16). See "What was tried".
No repository code was changed. Row 7-16 (its dev-story began 2026-12-30) plans no migration. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As a **member**,
I want to be asked about the choices the Trust faces, with what each would mean, and to see what others chose,
so that the trustees decide knowing what members think.

## What is wrong today (Story 10.15's polls)

1. **No trustee sees a poll.** One Pariwar Admin writes it, and any *other* holder of `survey.manage` publishes it.
2. **Anyone signed in can vote**, also a person who has not joined yet: `recordResponse` never reads the member's state.
3. **Members who are still waiting are not invited.** Notices go to `active` and `active-in-grace` only, so a new Pariwar's first poll would reach nobody.
4. **Members never see a result,** and nowhere can a decision be recorded. A poll disappears from the app when it ends.
5. **One person can end an open poll, or make it longer.** Once members see results, that person could stop it when the result suits them.
6. **The notice goes out at publishing,** also when the poll opens days later; the member then finds nothing.
7. **The console has no link to the polls page.** It opens only by typing its address.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-27-674`** (Trustee-ratified):
  - **S1 A:** *"**Any general choice the Trust faces** … **Never about a particular member, family or claim.**"*
  - **S2 A:** *"**One trustee, for every poll.** They read the question, the choices and what each choice would mean, and approve it or send it back."*
  - **S3 A:** *"**Two trustees, for anything that was put to a poll.** They may choose something else than most members did."*
  - **S5 A:** *"**After voting: the share of each choice and the number of votes so far. After you decide: your decision, and one short sentence of reason if it is not what most members chose.**"*
  - **Item 6:** the Pariwar Admin writes the poll; the trustees *"can also decide **without** a poll"*.
- **`-674` item 7**, told, no objection relayed, **not ratified**: usually up to four choices, each with one line saying what it would mean · the trustee is reminded to check that each choice can really be done and that nobody can be
  recognised · one vote, not changeable · a poll changes nothing by itself · no screen shows how a member voted. The note also said that the poll tells members it asks for their view and that the trustees decide;
  since BigDev's changes of M1, M6 and M7 (2026-12-30) the poll says only the first, and no line in the app says that the trustees decide.
- **`2026-12-27-675`** (Trustee-ratified), in place of S4's fee clause: *"**Every member who has joined, whether they paid the fee or not.**"* S4's *"including those still in their waiting period"* stands.
- **`2026-12-12-584`** Q3 A, **`2026-12-13-590`**, **`2026-12-19-618`** Q3 A: a removed member and one reported dead get no push; a suspended member is unchanged; what a removed member can open **in the app** stays as it is until the sign-in switch is on.
- **10.15's LBD-1 stands:** a poll decides nothing. `-674` answers its Escalation 2: the decision is the two trustees', not the poll's. The `survey-advisory-invariant` gate stays.

### How we read them, so nobody has to guess

1. **"Joined"** = `lock-in`, `pending-valid`, `active`, `active-in-grace`, `lapsed-unpaid`. Not `pending-kyc` or `pending-fee` (not joined yet); not `withdrawn` or `anonymized` (have left). `-675` says joining starts at `lock-in`.
2. **No poll for one state only.** 10.15 can aim a poll at the members of one state. S4 says *every* member who has joined, so that choice goes. Bringing it back needs the Panel.
3. **A suspended member may vote.** So may a removed member who can still sign in: `-618` leaves the app as it is until the switch. `-618` called a removed member's answer a new question only for a poll *"whose result decides something"*; this one decides nothing. Add a line to `3.14b-D2`; do not add a check.
4. **A member reported dead is not invited, and nothing stops a vote from their phone.** The report may be wrong.
5. **"What most members chose" is the choice with the most votes.** In a tie, each of the tied choices counts as that. With no votes, no reason is needed. Where members may choose several, it is
   the choice ticked by the most members, and a decision that includes it needs no reason.
6. **A member is not shown their own choice again.** *"No screen shows how a member voted"* includes their own: phones are shared.
7. **Very few votes can show how somebody voted** (two votes: each knows the other's). S5 A promises the result from the first vote, so nothing is hidden. The console text says so to the trustee who approves.

**One question goes back to the Panel, about words only** (`trustee-panel-routing-note-2026-12-30-7-22-who-the-app-says-decided.md`, sent 2026-12-30, not ruled; it blocks nothing): S3 A's row, as ratified, says *"Members know that the trustees themselves answered them."* With M1, M6 and M7 no line tells them so. This was put to BigDev, who chose
*"Our decision"* (`-730`, third dated line). Build the words as they stand until it is ruled (options A and C would change M7a and M7b, C also M1); ⛔ do not add "trustees" to a member line, and do not write anywhere that members are told.

## Decisions for BigDev - ANSWERED 2026-12-30 (`2026-12-30-730`): DL1 as BigDev changed it, DL2 to DL10 all A

| # | Question | A (recommended) | B |
|---|---|---|---|
| DL1 | What does one poll ask? | **One question. Each poll is single choice (pick one) or multiple choice (pick one or more); the form asks this first. No written answers for now.** So each poll has one result and one decision. *Cost:* two linked matters need two polls, or choices that combine both. In a "choose several" poll the shares add up to more than 100%, and the app says why (M13). | Several questions in one poll. *Cost:* a decision and a reason for each question, and more for the trustee to approve. |
| DL2 | May an open poll be changed, or ended early? | **Nothing can be changed, and the end date stays. One trustee can stop it, only for a mistake,** for example when somebody can be recognised in it. It then leaves the app, its votes do not count and no decision follows; those who voted are told it was stopped. **This is possible until its decision is approved, also after voting has ended** (BigDev, validation). *Cost:* a trustee who stops it after the end has seen the final result; a poll with few votes cannot be made longer. A trustee could stop a poll whose result they dislike; the record names them. | As today: a Pariwar Admin ends or extends it. *Cost:* that person can pick the moment when the result suits them. |
| DL3 | What does a member see who did **not** vote, once the poll is over? | **The decision, and the reason if there is one; not the shares.** This is what S5 A says: the result comes *"after voting"*. *Cost:* they may read "not the choice with the most votes" without seeing the numbers. | Show them the shares too. *Cost:* one short question to the Panel first, because they decide what members are told. It can be added later. |
| DL4 | How do the trustees learn that something waits for them? | **A line at the top of every console page,** as for the amount (7.21 DL3): a poll to approve, a poll that has ended, a decision to approve. *Cost:* a trustee who does not sign in must be called. Members wait as long as the trustees do; nothing expires. | The line **and** an email. *Cost:* a new sending job, its own row. |
| DL5 | Which messages go to members? | **One, when the poll opens,** to everyone who may vote (without the exceptions the Panel ruled). The decision is shown in the app only. *Cost:* a member who does not open the app again does not learn the decision. | A second message when the trustees have decided. *Cost:* more messages to every member, and new words for it. |
| DL6 | How do the trustees write their decision? | **They pick from the choices (one, or in a "choose several" poll one or more), or write something else in one sentence** (English and Hindi). The system asks for the reason exactly when the choice with the most votes is not among theirs. Once the second trustee has approved, it is final. *Cost:* a spelling mistake in an approved sentence stays. | Always free text. *Cost:* the system cannot tell when a reason is owed. |
| DL7 | After a poll about **how many drives open**, does the system hold the Pariwar Admin to the trustees' number? | **No. The decision is shown to members and staff; the Pariwar Admin carries it out** when approving the month's claims. *Cost:* nothing stops them from approving more or fewer than the trustees decided. | A limit on that page, set by the decision. *Cost:* a new monthly number, its own screen and its own row. |
| DL8 | The words below (staff: English; members: English and Hindi) | As written | BigDev's changes |
| DL9 | The permission | **A new key, `survey.approve`, held by `trustee_panel` only.** It opens the page. Who may act is the `trustee_panel` grant at that Pariwar, so a Super Admin is refused, as for the amount. `survey.manage` stays with `pariwar_admin`. | Give `survey.manage` to trustees. *Cost:* they could then write polls and approve each other's; the Panel was told that the Pariwar Admin writes them. |
| DL10 | A member's own vote in their **data download** | **Add it here:** the day, the question and the choice. It is missing today, and a vote is data about the member. *Cost:* one more section in the download. | Record it as open work. *Cost:* the download stays incomplete after the first real poll. |

### Words for members (DL8) - namespace `polls`

| # | Where | English | Hindi |
|---|---|---|---|
| M1 | On the list, on each poll and at the way in (`advisory_notice`, replaced) | *"This poll asks for your view."* | *"यह मतसंग्रह आपकी राय जानने के लिए है।"* |
| M2 | Before voting (`one_answer_notice`, replaced) | *"You can vote once. Your vote cannot be changed afterwards. No screen shows how a particular member voted."* | *"आप एक बार मत दे सकते हैं। उसके बाद उसे बदला नहीं जा सकता। किस सदस्य ने क्या चुना, यह किसी स्क्रीन पर नहीं दिखता।"* |
| M3 | Button; after it (`submit`, `submitted`, replaced) | *"Send my vote"* · *"Thank you. Your vote is recorded."* | *"मेरा मत भेजें"* · *"धन्यवाद। आपका मत दर्ज हो गया है।"* |
| M4 | Number of votes: while open · after the end | *"Votes so far: {count}"* · *"Votes: {count}"* | *"अब तक मत: {count}"* · *"कुल मत: {count}"* |
| M5 | One choice of the result, also for a screen reader | *"{choice}: {percent}%"* | *"{choice}: {percent}%"* |
| M6 | Ended, not decided | *"Voting has ended. The decision will be published soon."* | *"मतदान समाप्त हो गया है। निर्णय जल्द ही प्रकाशित किया जाएगा।"* |
| M7a | Heading of the decision, when all of it has the most votes | *"Our decision: the choice with the most votes"* | *"हमारा निर्णय: सबसे अधिक मत पाने वाला विकल्प"* |
| M7b | The same, in every other case: it differs (a reason is owed) · nobody voted · a multiple-choice decision that holds the choice with the most votes **and** others | *"Our decision"* | *"हमारा निर्णय"* |
| M8 | Heading of the reason | *"This is not the choice with the most votes. The reason:"* | *"यह सबसे अधिक मत पाने वाला विकल्प नहीं है। कारण:"* |
| M9 | Decided, for someone who did not vote | *"You did not vote in this poll."* | *"आपने इस मतसंग्रह में मत नहीं दिया।"* |
| M10 | Stopped (DL2): title · line | *"A poll that was stopped"* · *"We found a mistake in this poll, so it has been stopped. Its votes do not count."* | *"रोका गया मतसंग्रह"* · *"हमें इस मतसंग्रह में एक गलती मिली, इसलिए इसे रोक दिया गया है। इसके मत गिने नहीं जाएँगे।"* |
| M11 | List: voted · ended · decided | *"You have voted"* · *"Voting has ended"* · *"Decided"* | *"आपने मत दे दिया है"* · *"मतदान समाप्त"* · *"निर्णय हो चुका है"* |
| M12 | The vote is saved, but the result cannot be loaded | *"Your vote is recorded. The result could not be loaded. Try again."* | *"आपका मत दर्ज है। परिणाम लोड नहीं हो सका। पुनः प्रयास करें।"* |
| M13 | Under the result of a "choose several" poll | *"Members could choose more than one, so the shares can add up to more than 100%."* | *"सदस्य एक से अधिक विकल्प चुन सकते थे, इसलिए कुल प्रतिशत 100 से अधिक हो सकता है।"* |
| M14 | Older lines, now "vote" (`already_answered` · `closed_now` · `submit_error`) | *"You have already voted in this poll."* · *"You can no longer vote in this poll."* · *"Could not send your vote. Please try again."* | *"आप इस मतसंग्रह में पहले ही मत दे चुके हैं।"* · *"इस मतसंग्रह में अब मत नहीं दिया जा सकता।"* · *"आपका मत नहीं भेजा जा सका। कृपया पुनः प्रयास करें।"* |
| M15 | List, an open poll not voted in (`open_survey`) · its date, shown only while it is open (`closes_on`) | *"Vote"* · *"Vote until"* | *"मत दें"* · *"मतदान की अंतिम तिथि"* |
| M16 | Nothing chosen (`unanswered_question`) | *"Please make a choice first."* | *"कृपया पहले कोई विकल्प चुनें।"* |
| M17 | The poll answers 404 (new key) | *"This poll cannot be opened."* | *"यह मतसंग्रह नहीं खोला जा सकता।"* |
| M18 | Above the result, when an answer was lost and the member then chose something else (`not_counted`; added at code review, `-730` sixth dated line) | *"Your vote had already been recorded, so this later choice was not counted. A vote cannot be changed."* | *"आपका मत पहले ही दर्ज हो चुका था, इसलिए बाद वाली पसंद नहीं गिनी गई। मत बदला नहीं जा सकता।"* |

The list and loading texts, `choose_one` and `choose_any` stay. `write_answer` and `view_answered` are no longer used. ⚠ `list_error` says *"Pull down to try again"*: only the list can be pulled down, so the screen of one poll *(Since the code review the screen of one poll can be pulled down too, when it could not be read.)*
shows the `retry` button beside it.

### Words for staff (DL8) - `modules/surveys/i18n-en.ts`

| # | Where | Words |
|---|---|---|
| S1 | Page title, menu link · text under it · notice | *"Polls"* · *"Ask members about a choice the Trust faces. A trustee must approve every poll before members see it."* · *"A poll asks for members' views. It decides nothing. After it ends two trustees decide, and members see their decision."* |
| S2 | First question of the form · hints | *"Type of poll"*: *"Single choice: a member picks one"* / *"Multiple choice: a member can pick one or more"* · *"Never about a particular member, family or claim."* · *"Usually up to four choices."* |
| S3 | Field under each choice | *"What it would mean for members and for families, in one line (English)"* · *"… (Hindi)"* |
| S4 | The writer's buttons | *"Send for approval"* · *"Take back to edit"* · *"Discard draft"* |
| S5 | While it waits | *"Waiting for a trustee to approve it. To change it, take it back first."* |
| S6 | State names | *"Draft"*, *"Waiting for a trustee"*, *"Approved, opens later"*, *"Open"*, *"Ended, not decided"*, *"Decided"*, *"Stopped"*, *"Discarded"* |
| S7 | Trustee, before approving | *"Check two things: each choice is something the Trust can really do, and nobody can be recognised in it. When only a few members vote, some may guess how others voted."* |
| S8 | Approving | *"Approve this poll"* · second press: *"Approve? Every member who has joined can vote from {from} until {until}. Nothing can be changed afterwards."* · *"Yes, approve"* · *"Go back"* · when the start date has passed: *"… can vote from now until {until}. …"* |
| S9 | Sending back | *"Send it back"* · field: *"What should change? (the writer reads it)"* · then, on the draft: *"Sent back by {name}: {note}"* |
| S10 | Stopping | *"Stop this poll because of a mistake"* · field: *"What was the mistake? (staff only)"* · second press: *"Stop it for good? It leaves the app, its votes do not count, and no decision follows."* · *"Yes, stop it"* · refused: *"A decision is waiting. Withdraw it first."* · *"This poll has been decided. It can no longer be stopped."* |
| S11 | Deciding | *"The trustees' decision"* · *"Members will read it. It changes nothing by itself: a contribution amount, for example, is still set on its own page."* · *"One of the choices"* / *"Something else"* · *"Your decision in one sentence (English)"*, *"(Hindi)"* · *"Send to a second trustee"* |
| S12 | The reason, only when it is owed | *"This is not the choice with the most votes. Say why in one sentence; every member can read it, so name nobody (English)"* · *"(Hindi)"* |
| S13 | A decision that waits | *"Waiting for a second trustee. Entered by {name} on {date}."* · *"Approve this decision"* · second press: *"Approve? Members see it at once, and it cannot be changed."* · *"Yes, approve"* · *"Withdraw it"* · for the one who entered it: *"Another trustee must approve this. You cannot approve what you entered yourself."* |
| S14 | Decided | *"Entered by {name}, approved by {name}, {date}"* |
| S15 | A reader who is not a trustee there | *"Only a trustee of this Pariwar can approve a poll, stop it, or decide after it."* |
| S16 | Refusals | Out of date: *"This poll has changed since you opened it. Look at it again."* · Own poll: *"A trustee who did not write this poll must approve it."* · End date passed: *"The end date has passed. Send it back so that the writer can set a new one."* · Not ended: *"This poll has not ended yet."* · One already waiting or approved: *"There is already a decision on this poll."* · The first trustee has left: *"The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again."* · Reason owed: *"Say why, in English and in Hindi: this is not the choice with the most votes."* · Reason not owed: *"No reason is needed for this decision. Look at the result again."* · The **writer** sends after the end date: *"The end date has passed. Set a new one before you send it."* |
| S17 | Lines on every page | *"{Pariwar}: a poll is waiting for a trustee's approval."* · *"{Pariwar}: a poll has ended. Two trustees must decide."* · *"{Pariwar}: a decision on a poll is waiting for your approval."* · link: *"Open the polls page"* · read failed: *"We could not check the polls. Reload the page."* · its label for a screen reader: *"Polls"* |
| S18 | The page for staff with neither key (403) | *"Only the Pariwar Admin and the trustees of this Pariwar can open this page."* |
| S19 | The page's older lines | `new` *"New poll"* · `filter.all` *"All polls"* · `list.empty` *"No polls yet. Write the first one."* · `list.error` *"Could not load the polls. Try refreshing the page."* · `questions.heading` *"Question"* · `option.add` *"Add a choice"* · `option.remove` *"Remove this choice"* · `option.text`, `textHi` *"Choice (English)"*, *"Choice (Hindi)"* · `action.create` *"Save draft"* · `action.backToList` *"Back to polls"* · `results.noResponses` *"Nobody has voted yet."* · `results.answeredCount` *"votes"* · `results.aggregateNote` *"These are counts of votes. No screen shows how a particular member voted."* |
| S20 | Hints | `bilingual` *"Everything members read must be in English and in Hindi before you can send the poll."* · `author` *"A trustee who did not write this poll must approve it."* · `frozen` *"This poll is approved. Nothing in it can be changed, not even its dates."* · `terminal` *"This poll was stopped or discarded. It cannot be opened again. To ask again, write a new one."* · `responseThreshold` *"This only shows how many took part. The poll opens and ends the same way whether or not this number is reached."* · `oneResponse` *"Each member votes once. A vote cannot be changed."* · field *"Votes hoped for (optional)"*, its error *"Votes hoped for must be a whole number of 1 or more, or left blank."* |
| S21 | `derive.ts` | Filter: S6's names, and *"Ended"* for `expired`, *"Stopped or discarded"* for `closed` · `thresholdLabel`: *"{n} votes. No number was hoped for."* · *"{n} votes: the {t} hoped for have been reached. This only shows how many took part."* · *"{n} of the {t} votes hoped for. This only shows how many took part."* · guidance: `frozen_field` as `hint.frozen` · `window_invalid` *"The end must be after the start."* · `invalid_state` as S16's out of date · `bilingual_required` *"Fill in the title and the description in English and in Hindi first."* · `questionnaire_invalid` *"The question and every choice need text in English and in Hindi, and every choice a line saying what it would mean. A poll has 2 to 10 choices."* · `tone_review.required` as S16's own poll |

Lines about a state audience, several questions and *"Close survey"* go with their controls. The lines about written answers stay, for old polls. Then `git grep -niw survey` over the two files: no line a person reads may still say it.

## Policy meaning (AI-10-1)

This story adds no predicate that gates a member's access to a **benefit**: support, cover and what a member is asked to give do not change. It does add one that says who may vote. In a member's terms: **"If I have joined, I can vote, whether I paid
the fee or not. I see what others chose, and two trustees decide and tell me why if they choose differently."** That is `-674`'s and `-675`'s own sentence; both checked it against the draft Niyamavali, which says nothing about asking members.

## Acceptance Criteria

1. **What a poll holds.** Its type, asked first when a poll is created: single choice (a member picks one) or multiple choice (a member picks one or more). One question, and 2 to 10 choices, each with a line saying what it would mean, all in English and Hindi. It also has a title and a description, as today. A draft can be saved without its title, description, question or the lines saying what a choice would mean; a question or choice that has been started has its text in both languages. It cannot be sent for approval until it is complete and its end date is ahead.
   A poll with a written answer, or with more than one question, cannot be created. *(DL1)*
2. **Nobody sees a poll that no trustee approved.** The writer sends it; from then on nobody can change it, only take it back. A trustee of that Pariwar who did not write it approves it, or sends it back with a note. **"Wrote" means created it or changed any of its content, at any time:** any Pariwar Admin can edit another's draft. A Pariwar Admin, a Super Admin, a
   trustee of another Pariwar and the writer are refused, by the server **and** by the database.
3. **What was approved is what the trustee read.** If the poll was taken back, changed and sent again in the meantime, the approval is refused (S16, out of date) and the page shows the new text.
4. **It opens at the approval, or at its start date if that is later.** The notice goes out when it opens, not before, to everyone in AC 5 except members with a standing death report and removed members (as today).
5. **Every member who has joined may vote, once.** All five states of reading 1 can see and vote; the other four cannot: the list is empty and the vote answers 404. A second vote is refused. A vote is counted if it arrives before the end by the database's clock.
6. **After voting, the result.** The voter sees the number of votes and each choice's share in whole percent, their own vote counted. One member is one vote, however many choices they ticked; a share is the
   part of the **voters** who ticked that choice. Where several may be chosen, M13 stands under it. Before voting, a member sees no number at all: not on the screen, and not in the answer from the server.
7. **Nobody sees who chose what.** No screen, answer, log line or audit line joins a member to a choice, the member's own screen included. The one exception is that member's own data download (AC 14).
8. **After approval nothing changes (DL2 A).** Not the words, the choices or the dates. Only a trustee can stop an approved poll, with a reason, until its decision is approved, also after voting has ended. While a decision waits, it must be withdrawn first. It then disappears for members, except that those who voted read M10, without the poll's words. No
   decision can follow. Discarding a draft stays the writer's.
9. **Two trustees decide.** After the end, one trustee enters the decision and a different one approves it; until then members read M6 and any trustee can withdraw it. Same refusals as AC 2, by the server and the database, except that a trustee who wrote the poll may enter or approve its decision (`-730`, fifth dated line). Nothing can be entered before the end.
10. **The reason.** It is asked for, in both languages, exactly when the choice with the most votes is not in the decision (reading 5), and refused when it is not owed. The server works this out from the votes; the page does not send it.
11. **Then members see it (DL3 A).** Every member who has joined, also one who did not vote or joined later, sees the decision and the reason. The shares are shown only to those who voted. Names of trustees are not shown to members.
    The heading is M7a when every decided option is one with the most votes, otherwise M7b. M8 and the reason stand under it exactly when a reason is owed. The server says which; the app does not work it out.
12. **A poll changes nothing by itself.** No other table, page or job reads a poll, its votes or its decision. An amount can still be set, and claims approved, with no poll.
13. **The lines on every page (DL4 A).** Each trustee of the Pariwar sees S17: the first until a trustee acts on the poll, the second until a decision is entered, the third if somebody else entered it. The first is not shown to a trustee who wrote that poll. Nobody else sees them, a Super Admin included. A wrong or withdrawn state never shows.
14. **The member's data download** lists each vote of that member: day, question, choice or choices. For a stopped poll: the day and "stopped", without its words or the choice, as M10. *(DL10 A)*
15. **Two at once, or one twice.** Two approvals, an approval and a taking back, a stop and a decision, two decisions: exactly one of each pair succeeds and the other gets a plain refusal, never a 500. A vote and a stop: a vote that came first is kept but does not count; one that came second is refused. If the answer to a vote is lost, pressing again ends on the result, not on an error, and there is one vote. If they had changed their choice before pressing again, the first vote stands and M18 says so.
16. **A refusal shows what is there now.** Every refusal that means the page is out of date loads it again, and its words stay on the screen.
17. **Audit.** Sending, taking back, sending back, approving, stopping, and entering, approving and withdrawing a decision each have their own line. No line holds the poll's words, a note, a reason or a choice.
18. **The console leads there.** Inside a Pariwar the top menu has a link to the polls page. A trustee without `survey.manage` can open it and sees no form for writing.

## Tasks / Subtasks

- [x] **Task 0: before code**
  - [x] 0.1 DL1 to DL10 answered and recorded as `2026-12-30-730`, committed alone. If BigDev changes any Hindi, put a dated line there and change the table here. It amends 10.15's LBD-5 (the end date), LBD-7 (state) and AC 4 to 8 by name.
  - [x] 0.2 `git fetch`; read the NUMBERS again; `pnpm install`. If 6.41 has landed, rebase first: it also changes `client.ts`, `hooks.ts`, `audit-sink.ts` and `deps.ts`.
- [x] **Task 1: the database (AC 2, 3, 6, 8, 9)** - one hand-written migration with its `_journal.json` entry; no `db:generate`; `0109` is not edited
  - [x] 1.1 `surveys`: the columns under "The tables", and `UNIQUE (survey_id, pariwar_id)`: the foreign key of 1.3 cannot be created without it (tried). Fill `writer_actor_ids` with the creator on existing rows. ⛔ No new value in the `survey_status` enum: a poll that waits is a `draft` with `submitted_at` set.
  - [x] 1.2 `survey_responses.option_ids uuid[]` (nullable: older rows), and an index on `(pariwar_id, survey_id) INCLUDE (option_ids)`. The existing `survey_responses_pariwar_survey_idx` covers the same two columns: drop it.
  - [x] 1.3 `survey_decisions`: columns, CHECKs, a composite foreign key to `surveys`, the partial unique index (one decision that is not withdrawn), row security as in `0269`, column-level `UPDATE`.
  - [x] 1.4 Two guard triggers, for `twt_app` as in `0240` and `0269`. Reuse `pariwar_disaster_holds_role(actor, pariwar, role)`; do not write another. What they hold is under "What the database refuses".
  - [x] 1.5 `GRANT SELECT` on the three tables to `twt_service`: today it has none on the first two (checked), and both the lines (Task 4.6) and the data download run on it.
  - [x] 1.6 Schema files, policy file, both barrels, branded `SurveyDecisionId`. A policy-regression spec for the new table: 7.21's review asked for one (its R3), and none exists for the two poll tables either.
- [x] **Task 2: the domain (AC 1 to 11)** in `packages/domain/src/surveys/`
  - [x] 2.1 **One constant, `SURVEY_VOTER_STATES`** (reading 1), in place of `SURVEY_DISPATCH_MEMBER_STATES`. The list, one poll, the vote and the notice all use it. In the notice it is still followed by `noStandingDeathReportSql` and `notRemovedSql`.
  - [x] 2.2 Option gains `meaning` and `meaning_hi` (1 to 200 characters), optional in the type, required to send. `validateQuestionnaire`: `single_choice` and `multi_choice`, `free_text` refused; at most one question on a draft; exactly one, with both `meaning` fields on every choice, to send. ⚠ Today the page sends a blank title as `''` and the contract (`min(1)`) refuses it, so a half-written draft cannot be saved: the page sends `null` for a blank title or description, and leaves out a blank question or `meaning`. ⛔ Do not touch `aggregateResponses` or the reading of older types.
  - [x] 2.3 `assertAudienceAuthorable`: only `members-all`. `SURVEY_TARGETABLE_AUDIENCE_SCOPES` in the domain **and** its contracts mirror become `['members-all']`.
  - [x] 2.4 `publish` goes. In its place `sendForApproval`, `takeBack`, `approve`, `sendBack`, `stop`; `close` discards drafts only. `updateSurvey` takes the actor (today it does not) and adds them to `writer_actor_ids`; it refuses a poll that waits and any approved one: the extension of `valid_until` and `SurveyWindowInvalidError.shortening` go.
  - [x] 2.5 `approve` keeps the tone gate (`evaluateToneReviewGate`): the trustee's approval **is** the non-author sign-off. Do not add a second reviewer. ⚠ That gate knows the creator only: also refuse anyone in `writer_actor_ids`. It takes the `submission` number the page showed (AC 3). If `valid_from` has passed it becomes the instant of approval.
  - [x] 2.6 New file `decisions.ts`: enter, approve, withdraw, and the read. Copy the shape of `pool/fixed-amount-proposals.ts` **without** its 7 days, versions, kinds and step-up. Refuse by grant with `holdsPariwarRole(…, 'trustee_panel')` from `rbac-grants/holds-pariwar-role.js`.
  - [x] 2.7 `leadingOptionIds(counts)`: pure, all choices that share the highest count above zero. A reason is owed when that list is not empty and none of the decided options is in it ("something else" never is). The same function gives the heading, `most_votes` or `plain` (AC 11), sent to members as one field of the decision.
  - [x] 2.8 `recordResponse`: read the poll **`FOR SHARE`**, then the member's state, then **`readClockAfterLock`** (`pool/fixed-amount.ts`) for the window, then insert with `option_ids`, sorted, so that the same ticks make the same group. Approving, stopping and entering a decision take the poll **`FOR UPDATE`**. Without this pair a vote can land after a decision was entered. ⛔ Not `now()` (the start of the transaction): tried, a vote that had waited was stored after the decision. ⛔ Not `clock_timestamp()` inside the `FOR SHARE` statement: it is read before the lock is granted (tried). Every other act reads the clock the same way, never `deps.clock()`.
  - [x] 2.9 `countVotes(pariwar, survey)`: one query, no answers fetched: `GROUP BY option_ids` first, then `unnest` the groups. The sum of the groups is the number of **votes**; the sum per option is how many ticked it. ⛔ Not the sum of ticks as the number of votes. ⛔ Do not use `getSurveyAggregate` for members: it loads every answer row. A choice with no votes still shows 0%. Round as `optionSharePct` does, so that staff and members read the same share.
  - [x] 2.10 `deriveSurveyDisplayState` gains `waiting`; the contracts copy and the sync guard change with it, and so does `ListQuery` in `routes.ts`, which has its own list of the five states and would refuse the filter. "Decided" is not a display state: it comes from the decision, read for the whole page of the list in one query.
  - [x] 2.11 **A poll published before this story has no trustee behind it** (`approved_by_display` is NULL). Members do not see it and the lines do not name it; staff still can. Only test databases hold any.
- [x] **Task 3: the permission (AC 2, 18)** - `survey.approve`, `dimension: 'pariwar'`, `trustee_panel` only. Catalog 85 → 86, keys 125 → 126, both pinned in `permissions.test.ts`. Rewrite the notes on `SURVEY_MANAGE` that say a poll is published by a second admin, or that no second key is needed.
- [x] **Task 4: the API (AC 2, 3, 5 to 11, 13, 15 to 17)** in `apps/api/src/modules/surveys/`
  - [x] 4.1 The routes under "Routes". `POST …/publish` is gone (404).
  - [x] 4.2 Reads: `requireAnyPermissionHook(['survey.manage', 'survey.approve'])`, so that a trustee leaves no denial line. The response says `can_write` and `can_act`; `can_act` is the grant, not the key.
  - [x] 4.3 Every new refusal gets a code and S16's words. Map the triggers' `23000` errors to the same ones (`fromTrigger` in `pool-fixed-amount/handlers.ts` is the shape). A race must never be a 500. A vote on an ended or stopped poll stays a 409 (M14); on a **discarded draft** it becomes a 404, because today's 409 tells a member that it existed.
  - [x] 4.4 ⚠ **The vote records its replay before the COMMIT** (`deferred-work.md`, "the survey submit still records its replay BEFORE the commit"; this story is its trigger). Commit first, then record, as `updatePosting` in `life-events/handlers.ts`. Close that item for this handler. If only the recording fails, keep the key: the app finds the vote by itself (Task 8.3).
  - [x] 4.5 ⚠ **The notice.** **COMMIT the approval first** (`closeScopeTx(request.scopeTx, true)`; the hook's second close does nothing), then write the audit lines, then enqueue with `startAfter` = `valid_from`. Today the job is sent before the COMMIT, and a worker that is faster reads "not published" and tells nobody, for good. pg-boss 12.19.1 keeps a delayed job from its start, so a far date is safe (read).
  - [x] 4.6 `GET /api/v1/admin/surveys/waiting`: session only, on `deps.serviceDb`, over the Pariwars where the person has a `trustee_panel` grant. Copy `getMissing` / `listFixedAmountProposalsWaitingFor`, with its note on why this cross-Pariwar read is deliberate.
  - [x] 4.7 The name stored with each act comes from `getDisplayName`; a missing one refuses the act.
- [x] **Task 5: the job (AC 4, 5)** in `apps/jobs/src/scheduler/survey-publish.ts`: also a no-op when the poll has ended. No other change; it still writes nothing to `surveys`.
- [x] **Task 6: contracts and the client** in `packages/contracts/src/surveys/`, all `.strict()`; these routes **are** in `emit-openapi.ts`, so update it, regenerate `openapi/v1.yaml`, and add the one-poll read to `createMemberSurveyClient`. Its header says members see no tally: rewrite it.
- [x] **Task 7: the console (AC 1 to 3, 8 to 10, 13, 16, 18)** in `apps/admin/src/modules/surveys/`
  - [x] 7.1 Put approving, stopping and the decision in files of their own; `SurveysPage.tsx` is 430 lines. The waiting poll is shown to the trustee as the member will see it, in both languages.
  - [x] 7.2 The editor asks **"Type of poll" first** (S2; BigDev, 2026-12-30), with neither preselected; the rest of the form appears once one is picked. The type belongs to the poll and can be changed while it is a draft, keeping the choices already typed. One question; the state and "add question" controls go; S3 under each choice. The trustee sees the type before approving. The "Responses hoped for" field stays as it is.
  - [x] 7.3 Deciding: radio buttons for "choose one", check boxes for "choose several". The reason fields appear when no picked option is in the server's list of leading choices. The server decides again.
  - [x] 7.4 Refusals reload the page and keep their words **and what was typed**; a trustee who opened the page before the end can hold old counts, so "reason owed" and "reason not owed" load the result again; focus does not fall to the page body, also in Safari (7.21 paid for this twice: `WaitingChange.tsx`, `shared.tsx`). Buttons are closed while saving.
  - [x] 7.5 `PollsWaitingBanner`, mounted in `RootLayout` beside the other two, with their rules: read only with a live session, `role="status"` always present, its cache dropped at logout, read again after every act with `void`.
  - [x] 7.6 The menu link, inside a Pariwar, not gated on the client (the "Trustee worklist" precedent).
- [x] **Task 8: the app (AC 5 to 8, 11, 15)** in `apps/mobile/app/(polls)/`, `components/polls/`
  - [x] 8.1 The screen of one poll reads that poll from its own route, instead of searching the loaded pages of the list. After a vote it loads again and shows the result.
  - [x] 8.2 The states under "What a member sees". Both kinds are already drawn (`choose_one`, `choose_any`); only the written answer goes. Every choice shows its `meaning` line, before voting and in the result. A bar may be added; the number is always written.
  - [x] 8.3 After **any** 409 on a vote, load the poll. If it says this member voted, show the result, whatever the code was: `already_responded`, `idempotency_in_progress` (the recording failed) and `invalid_state` (the poll ended before the second press; the window is checked first) can all follow a vote that was saved. Otherwise M14 (AC 15).
  - [x] 8.4 `PollsEntry`: the number counts open polls not voted in, and no number is shown when there are none. Today it falls back to the total, which would now grow for ever.
  - [x] 8.5 Logic goes in `copy.ts`; empty and loading states stay outside the `FlatList`; after voting, M3 and the number of votes are announced once.
- [x] **Task 9: the data download (AC 14, DL10)**: a section `pollVotes` in `assemble.ts` and in the contract, oldest first, India's date. Stopped polls as AC 14 says. Its own function, naming the Pariwar in the filter (the export login is not separated by row security); see `readMemberReachChecks`.
- [x] **Task 10: tests** (see "Building the tests"), then lint, typecheck, `turbo test`, the root gates (`survey-advisory`, `microcopy`, `domain-invariants`, `access-wrapper`, `disaster-mode`) and one full `ci:local` at the end.
  - [x] 10.1 `scripts/survey-advisory-invariant/check.ts`: add every new file outside the listed folders (the migration, `schema/survey_decisions.ts`, the policy file, `RootLayout.tsx`). README: a dated line, *Escalation 2 was answered by `2026-12-27-674`; a poll still decides nothing.*
- [x] **Task 11: two passes.** Browser (Chromium and WebKit), three signed-in people: the Pariwar Admin writes and sends → a trustee sends it back → sent again → approved → later ended → one trustee enters something else than the most votes, with a reason → the other approves. Emulator, in Hindi, font size 1.0 and 2.0: vote, result, ended, decided, not voted, stopped.
- [x] **Task 12: records**
  - [x] 12.1 PRD FR-58: a dated line. `epics.md` 7.22 and 10.15. The sprint row and the ledger.
  - [x] 12.2 `deferred-work.md`: Task 4.4's item; `3.14b-D2` (reading 3); the 10.15 items about `PublishSurveyRequest` and the missing "load more" for written answers (both stop mattering without written answers). New: written answers are left out **for now** (BigDev), so their unused code stays, as does the code for several questions; the notice is in English only (known since 10.5).
  - [x] 12.3 `docs/runbooks/multi-pariwar-provisioning.md`, where 7.21 asks for two `trustee_panel` accounts: polls need them too.

### Review Findings

Code review 2026-12-30 of `5dbc27719..d4edbe0ae`, in four chunks: A domain and migration · B API, job, wire · C console · D app and words.

**Chunk A** (Blind Hunter, Edge Case Hunter, Acceptance Auditor; all three returned):

- [x] [Review][Decision] May a trustee who wrote the poll also enter or approve its decision? — **Yes** (BigDev, 2026-12-30). Code and trigger unchanged; AC 9 corrected; `-730`, fifth dated line.
- [x] [Review][Patch] MEDIUM: steady voting keeps a trustee's act waiting: a voter arriving later takes the poll `FOR SHARE` ahead of a waiting `FOR UPDATE` (tried on a throwaway PostgreSQL 18.3) [packages/domain/src/surveys/write.ts:458]
- [x] [Review][Patch] MEDIUM: two database refusals have no test that can fail: a writer sending a poll back, and a decision inserted already approved or withdrawn [packages/domain/tests/integration/surveys/poll-trustees.spec.ts:211]
- [x] [Review][Patch] LOW: saving a draft with nothing changed makes the person a writer, so a trustee who is also a Pariwar Admin can no longer approve it [packages/domain/src/surveys/write.ts `updateSurvey`]
- [x] [Review][Patch] LOW: the database does not hold the send and discard instants to its own clock, though the migration says the instants of acts are its own [packages/domain/migrations/0272_polls-approved-by-a-trustee.sql:214]
- [x] [Review][Patch] LOW: tests that can pass without testing what they name: "two decisions" passes without the lock (the unique index answers); two timing legs do not assert their precondition; `approveSql` is never run by a trustee though a comment says it passes [packages/domain/tests/integration/surveys/poll-concurrency.spec.ts, poll-trustees.spec.ts]
- [x] [Review][Patch] LOW: stale or broken comments [packages/domain/src/surveys/content-hash.ts:12; surveys/audience.ts:126; rbac/permissions.ts:482] (the "never exported" notes in `schema/surveys.ts` stay: written answers still are not)

*Fixed, each new test seen to fail without its fix:* the queue (`queueAtPoll`, shared for a vote, alone for an act, the key names the Pariwar) · a save that changes nothing returns the draft as it was · the send and discard instants in 0272 · the two missing database legs, `approveSql` by a trustee, and the two timing preconditions. A second agent read the fix diff: nothing blocking; its one point taken (the Pariwar in the key). Poll suites 164 of 164 on a fresh PostgreSQL 16.16; typecheck and lint of `@twt/domain` clean; the full run is owed after chunk D.

*Known, left:* a vote that hangs while a trustee waits now holds up the votes behind it · no test depends on the row locks any more, the queue stands in front of them · a save that changes nothing still writes a `survey.updated` audit line.

Dismissed (11): five need a poll written before 0272, and the app is not in production; a repeated tick is refused by `validateAnswers`; votes and a racing stop written by direct SQL have no app path; the count on each view is the story's measured choice; refusal wording nits; the 0272 backfill follows earlier migrations.

**Chunk B** (Blind Hunter, Edge Case Hunter, Acceptance Auditor; all three returned):

- [x] [Review][Decision] A lost answer, then a changed choice: is the member told that the FIRST choice stands? — **Yes** (BigDev, 2026-12-30): M18, both languages as approved (`-730` sixth dated line). Compared only for the key the vote was cast with, so nobody can guess how a member voted (seventh dated line): `survey_responses.attempt_hash` in 0272, `survey.other_vote_recorded`.
- [x] [Review][Patch] MEDIUM: a poll stopped while the notice is going out is still pushed to the rest, with its words [apps/jobs/src/scheduler/survey-publish.ts:197]
- [x] [Review][Patch] MEDIUM: nothing tests that the notice is delayed to the opening; dropping `startAfter` leaves every test green [apps/api/src/modules/surveys/queue.ts:48]
- [x] [Review][Patch] MEDIUM: nothing tests the mapping of 0272's refusals; a race could become a 500 unseen [apps/api/src/modules/surveys/refusals.ts]
- [x] [Review][Patch] LOW: the vote's `Idempotency-Key` on the server has no poll id, so one key on two polls answers the second with the first's result and records nothing [apps/api/src/modules/surveys/member-handlers.ts:193]
- [x] [Review][Patch] LOW: a written text sent with a tick is stored and readable by the writer, against "no written answers" [packages/domain/src/surveys/validate.ts]
- [x] [Review][Patch] LOW: the "waiting" and "draft" filters are applied after paging, so the page can say "No polls yet" while one is on the next [apps/api/src/modules/surveys/handlers.ts `list`]
- [x] [Review][Patch] LOW: API tests claim more than they assert (order of COMMIT, line and notice; "one and the same body"; which 409), the story's "vote's log lines hold no option id" test is missing, and the denial-line check has no positive control [apps/api/tests/integration/surveys/surveys.spec.ts]
- [x] [Review][Patch] LOW: stale words: the `singletonKey` comment says it dedups and the queue is `standard`; the OpenAPI text for creating a poll still says "at publish" [packages/queue/src/index.ts:338; packages/contracts/scripts/emit-openapi.ts]
- [x] [Review][Defer] The notice, and on an unknown COMMIT the audit lines, can be lost for good: nothing re-sends [apps/api/src/modules/surveys/handlers.ts:232,388] — deferred, pre-existing
- [x] [Review][Defer] A job that dies part-way never reaches the members it had already claimed [apps/jobs/src/scheduler/survey-publish.ts:197] — deferred, pre-existing
- [x] [Review][Defer] A `response_threshold` above the database's integer gives a 500 [packages/contracts/src/surveys/dto.ts:162] — deferred, pre-existing

*Fixed, each new test seen to fail without its fix:* the notice job asks the poll again before each send · tests for `startAfter` and for every message of 0272's triggers · the poll in the submission key · a written text beside ticks refused (`text_on_choice_question`) · `waiting`/`draft` chosen before paging · the API tests (the denial-line check asked a table that never holds those lines: it could not fail) · the two stale descriptions · M18. A second agent read the fix diff twice: its four points taken, and its follow-up's one (read the stored replay BEFORE comparing; that order has no test). Domain 252, API 51, jobs 25, mobile 57, admin 103 on a fresh PostgreSQL 16.16; typecheck, lint and the root gates clean; the full run is owed after chunk D. ⚠ 0272 changed: a database that already ran it must be recreated.

Checked and clear: the member answers pick their fields one by one, so no staff id, note or stopped poll's words reach a member; another poll's decision cannot be acted on through this poll's address.

Dismissed (11): three need a poll written before 0272; the result with one voter is the story's reading 7; the member list is filtered in SQL, so its offset is right; the waiting lines are capped at 500; the console words both writer refusals alike; refusal order and wording nits; a changed member list shape with no released app to break.

Carried into later chunks: the console line can ask for an approval that only a withdrawal can answer (C).

**Chunk C** (Blind Hunter, Edge Case Hunter, Acceptance Auditor; all three returned). Every staff string matches the story and `-730`.

- [x] [Review][Defer] Two writers on one draft: Save, Send and Discard take no version, so one can overwrite the other or send words they never saw [apps/admin/src/modules/surveys/DraftForm.tsx:44] — deferred (BigDev, 2026-12-30): needs two admins at the same moment, and a trustee reads everything before approving
- [x] [Review][Patch] MEDIUM: a test uses a fixed date and the real clock, and fails from 1 February 2027 [apps/admin/tests/surveys-page.test.tsx:273]
- [x] [Review][Patch] MEDIUM: a saved draft with no question reopens with every field and Save hidden until a type is picked again [apps/admin/src/modules/surveys/SurveyEditor.tsx:72; derive.ts:142]
- [x] [Review][Patch] MEDIUM: after a save whose re-read fails, the old text returns to the form, and Send sends words that are not on screen [apps/admin/src/modules/surveys/DraftForm.tsx:44]
- [x] [Review][Patch] LOW: a failed re-read of the open poll is never said; the old state and buttons stay [apps/admin/src/modules/surveys/SurveysPage.tsx:106]
- [x] [Review][Patch] LOW: a decision can be sent with the reason it owes left blank [apps/admin/src/modules/surveys/PollDecision.tsx:60]
- [x] [Review][Patch] LOW: Approve is offered after the end date has passed, asking "from now until" a past time [apps/admin/src/modules/surveys/PollApproval.tsx:17]
- [x] [Review][Patch] LOW: "No polls yet. Write the first one." is shown under a filter or on a later page [apps/admin/src/modules/surveys/SurveysPage.tsx:80]
- [x] [Review][Patch] LOW: a discarded draft shows a Results section [apps/admin/src/modules/surveys/PollPanel.tsx:41]
- [x] [Review][Patch] LOW: family 13(d): a decision entered or withdrawn is not announced, and focus falls after Save [apps/admin/src/modules/surveys/PollPanel.tsx:46]
- [x] [Review][Patch] LOW: a draft with no title has an empty heading and is named "New poll" [apps/admin/src/modules/surveys/PollPanel.tsx:71]
- [x] [Review][Patch] LOW: tests: the reload codes are checked against their own list; a "closed while saving" check proves nothing; no test of the act URLs [apps/admin/tests/]
- [x] [Review][Defer] Typed text is lost without warning on leaving, or when another person moves the poll on (Task 7.4 asks that it be kept) [apps/admin/src/modules/surveys/PollPanel.tsx:84] — deferred: rare, needs a design
- [x] [Review][Defer] "Discard draft" acts on one press [apps/admin/src/modules/surveys/DraftForm.tsx:86] — deferred, pre-existing
- [x] [Review][Defer] A lost answer on create invites a second draft [apps/admin/src/api/hooks.ts] — deferred, pre-existing
- [x] [Review][Defer] Cached admin lists survive sign-out for the next person on the tab [apps/admin/src/routes/RootLayout.tsx:77] — deferred, pre-existing, console-wide
- [x] [Review][Defer] The form takes the browser's time zone; the preview and the question show India time [apps/admin/src/modules/surveys/derive.ts:131] — deferred, pre-existing

*Fixed:* all eleven (of the speech one: an entered decision and the focus after Save; ⛔ a withdrawal is still not spoken); each fix but the dated test seen to fail its test when undone (12 ways). A second agent read the fix diff: the date fix had planted an EARLIER one (the "from now" test would have failed from 2 January 2027) · a draft with no type now asks for "Type of poll", not for text that is there · an untitled poll is headed by its state line. Poll tests of the console (118) and the app (51) also pass with the clock set to January 2028. *Left:* the waiting sentence is on the page twice (once for a screen reader); no test that focus stays put when the person has left the panel.

Dismissed (10): a send is meant to be dropped when the writer leaves mid-save; older drafts exist only in test data; a number box's handling of half-typed text; no id maker on plain HTTP, which the console is not served on; the line for a decision whose first trustee has left stays, or nobody would be told to withdraw it; kept buttons after a role is lost are refused by the server; the banner is as fresh as the other banners; no loading state; the same form error twice; the stopped line is two stored values with no sentence to approve.

**Chunk D** (Blind Hunter, Edge Case Hunter, Acceptance Auditor; all three returned). M1 to M18 match the table and `-730`, character for character, in both languages.

- [x] [Review][Patch] MEDIUM: the list and the Panchayat count do not learn what the poll screen found: after Back a stopped poll still shows its old title, a voted one still says "Vote" [apps/mobile/components/polls/usePollQueries.ts:81]
- [x] [Review][Patch] MEDIUM: family 13(d): M12, M14, M16, M17 and the load error are not spoken [apps/mobile/app/(polls)/[surveyId].tsx:134,221,226]
- [x] [Review][Patch] LOW: after a lost answer the form turns into the result with nothing spoken [apps/mobile/app/(polls)/[surveyId].tsx:100]
- [x] [Review][Patch] LOW: the poll's load error says "Pull down to try again" and the screen cannot be pulled [apps/mobile/app/(polls)/[surveyId].tsx:135]
- [x] [Review][Patch] LOW: after the vote is taken the screen says only "Loading…" until the re-read ends [apps/mobile/app/(polls)/[surveyId].tsx:132]
- [x] [Review][Patch] LOW: what was ticked stays in the mutation cache after sign-out [apps/mobile/components/polls/usePollQueries.ts:66]
- [x] [Review][Patch] LOW: a test is named for a 404 it does not try, and that a 404 is not retried is not asserted [apps/mobile/tests/unit/polls-screens-render.test.ts]
- [x] [Review][Defer] A vote request that stalls has no time limit: "Sending…" stays [apps/mobile/lib/poll-api.ts] — deferred, pre-existing
- [x] [Review][Defer] The Panchayat way in reads only when it is drawn, not on return to the app [apps/mobile/components/polls/PollsEntry.tsx:24] — deferred, pre-existing

*Fixed:* all seven, each seen to fail its test when undone; 61 app tests, typecheck and lint clean. Seen afterwards on the emulator (Debug Log).

**All patches, adversarially** (two agents, one on the diff alone, one with the code, tests and records; asked for by BigDev): no High or Medium fault in the code. Taken: two comments reported fixed that were not (`packages/queue`, `context.ts`) and four that M18 had made untrue · the pull control stays while the poll is read again · one log line. Not taken: keeping M18 after a failed re-read, which would have said "not counted" over a press back to the stored choice.

*Known, left:* a withdrawn decision is not announced (no approved sentence; only an entered one is) · a filtered or later page with nothing on it shows no words · a missing poll type is reported with the label "Type of poll" · Approve is hidden by the trustee's own clock, so a clock running ahead hides it near the end · a press made while the first is still being stored can end on the result with no M18.

Dismissed (11): no offline or reconnect reload is wired in this app, so the paused states cannot occur; M18 is for the press that cast the vote (seventh dated line); after a failed re-read the form is offered with true words and the next press settles it; after the end a non-voter reads M17 because the server answers 404; "Vote until" on a voted open poll is M15 as approved; more than 50 polls; several questions cannot be made; account changes unmount the screen; the older app's stored list, with no released app; dates were seen on the emulator; screen state across members.

**Rebased** onto main `106c281e8` (7.16 landed, row 13-10 added) after the review, before the full run: 30 commits replayed, subjects in order; no migration, permission or decision number clashed. SHAs written above this line are from before it: the old tip is `a9e2d62c1`, on the local branch `backup/7-22-pre-rebase-2026-12-30`.

## Dev Notes

### The tables

**`surveys`, new columns**

| Column | Use |
|---|---|
| `submission` integer, default 0 | One more each time it is sent. The approval names the number it saw. ⛔ Do not compare `updated_at` instead: PostgreSQL keeps microseconds, `Date` milliseconds, and 10.15 lost every publish to that once |
| `submitted_at`, `submitted_by_actor_id` | Set while it waits; cleared by taking back and sending back |
| `returned_at`, `returned_by_actor_id`, `returned_by_display`, `returned_note` | The last time it was sent back; cleared when it is sent again. Note 1 to 500 |
| `approved_by_display` | The trustee's name. Their id stays in `tone_signoff_reviewed_by` |
| `writer_actor_ids` uuid[], not empty | Everyone who created the poll or changed its content. It only grows. Whoever sends it or takes it back is not a writer for that |
| `closed_by_actor_id`, `closed_by_display`, `closed_note` | Who stopped it, and why (staff only). Empty for a discarded draft |

**`survey_decisions`**: `decision_id`, `pariwar_id`, `survey_id`, `option_ids uuid[]` (at least one) **or** `other_text` + `other_text_hi` (1 to 300), `reason` + `reason_hi` (both or none, 1 to 300), and three groups of actor, display name and instant: entered, approved, withdrawn.

`approved` and `stopped` map onto what exists: `published` is an approved poll; `closed` with `published_at` set was stopped; `closed` without it was a discarded draft.

### What the database refuses (for `twt_app`)

- A poll born anything but a plain draft. Any change to a `closed` one.
- `published`, unless it was waiting **and** `tone_signoff_reviewed_by` holds `trustee_panel` there and is not in `writer_actor_ids`. That list always holds the creator and never loses a name.
- Any other change to a poll that waits or is approved: compare `to_jsonb(NEW)` and `to_jsonb(OLD)` without the columns that act may move. An approved one may only become `closed`, by a trustee there, and only while it has no decision that is not withdrawn.
- A decision on a poll that is not `published` or has not ended; one entered, approved or withdrawn by somebody without the grant; one approved by the person who entered it, or after that person lost the grant; any change to one that is approved or withdrawn.
- ⛔ Not in the database: that a "choose one" poll is decided with one option, that the options belong to the poll, and whether a reason is owed. The domain checks the first two against the questionnaire.
  On the reason: it needs the votes, and the domain works it out under the lock.

### Routes

Staff, under `/api/v1/p/:pariwarId/surveys`:

| Route | Who |
|---|---|
| `GET /`, `GET /:id`, `GET /:id/aggregate` | either key |
| `POST /`, `PATCH /:id`, `POST /:id/send`, `/:id/take-back`, `/:id/close` (a draft) | `survey.manage` |
| `POST /:id/approve` (`{ submission }`), `/:id/send-back` (`{ submission, note }`), `/:id/stop` (`{ note }`) | `survey.approve`, then the grant |
| `POST /:id/decisions`, `/:id/decisions/:decisionId/approve`, `/:id/decisions/:decisionId/withdraw` | the same |
| `GET …/questions/:questionId/free-text` | `survey.manage`, unchanged |

No `Idempotency-Key` on the staff acts: each can happen once by its own state, so a second press after a lost answer is refused, and the page that loads again shows who did it. 7.21 needed keys because a repeated amount is a second amount.

Members, under `/api/v1/p/:pariwarId/member/surveys`: `GET /` (no results in it), `GET /:id` (new: the poll, and the result and decision when due), `POST /:id/responses` (unchanged but for Task 4.4). No permission key; another Pariwar is a 404.

### What a member sees

| The poll is | A member who voted | A member who did not |
|---|---|---|
| draft, waiting, approved but not open yet, published before this story | nothing | nothing |
| open | the result so far (M4, M5) | the question, the choices, M1, M2, the button |
| ended, not decided | the result, M6 | nothing (S5 A gives them nothing until the decision) |
| decided | the result, the heading (M7a or b) and the decision, the reason (M8) if any | M9, the heading and the decision, the reason (M8) if any |
| stopped | M10 only: no title, question, choices or numbers | nothing |

"Nothing" is an absent row in the list and a 404 on the poll. Put this table in **one** function used by the list and by the single poll. The list puts open polls first, then the newest; the last sort column stays `survey_id`, or pages repeat rows.

Send `votes` and `share_pct` per choice; not the counts, S5 A names shares and the total.

### Current state of each file, and what must survive

| File | Today | Keep |
|---|---|---|
| `surveys/write.ts` | Draft, edit, publish by another admin, extend, close, vote | One vote per member by the primary key; an insert that refuses, never an upsert; the 404 for a draft |
| `surveys/read.ts` | Admin list, member list, notice audience, aggregate, written answers | No accessor returns a `member_id` with an answer; every dynamic `.limit()` through `clampLimit`; both exceptions of the notice; the literal `"members"."…"` qualifiers |
| `surveys/member-handlers.ts` | List and vote | Bot check, then key, then database; own scoped transaction; a replay is a 201, a second vote a 409 |
| `survey-publish.ts` | Reads one poll, tells each member once | One claim per member before sending; it writes no poll row |
| `SurveysPage.tsx` | List, editor, results | The cached open poll; the `generation` guard against late answers; results not read for a draft |
| `(polls)/[surveyId].tsx` | Finds the poll in the list, collects answers | One key per mount, not per tap; the confirmation stays on screen |
| `PanchayatNoticeboard.tsx`, `PollsEntry.tsx` | The only way in | Its place and order. The two open items on it (hairline, silent failure) are not this story's |

### What was tried

A draft of Task 1 was applied after `0271` on a throwaway PostgreSQL 18.3, and 19 statements were run as `twt_app`: 14 refusals and 5 successes, each as "What the database refuses" says and for its own reason. Among them: an approval of a poll never
sent, by the Pariwar Admin who wrote it, by a Super Admin, and with other words; an extension; a stop by a Pariwar Admin; a decision before the end; one approved by its own author, and by a Super Admin.
Not tried: another Pariwar's trustee, sending back, taking back, a trustee's stop. The probe had no `*_display` checks and gave `twt_app` `SELECT` on `role_grants` itself. The draft had one option per vote and per decision, from before DL1 changed: the list columns were tried only in the count below. It is **not** in the repository; write the migration from this story and probe it on 16.16.

**The count.** Measured on PostgreSQL 18.3 with 400,000 votes on one poll, a mix of one to three ticks, no parallel workers: **about 80 ms** for the query of Task 2.9. (With a single option per vote and a plain column it was about 20 ms.) Reading every answer, as `getSurveyAggregate` must, took about 195 ms in the database alone, before Node folds them. So no counter table and no cache.
24 connections voting at once with `FOR SHARE` on one poll had no failures. A vote against a waiting decision was **not** tried (AC 15 asks for it).

### What becomes of the tests that exist

About 3,300 lines cover 10.15. Work through them leg by leg; do not delete a file whole.

| Tests | What to do |
|---|---|
| Every fixture that publishes (API, domain, jobs) | One helper that seeds a trustee, sends and approves. Where the subject is something else, insert as the owner: the trigger binds `twt_app` only. ⛔ Never widen the trigger to get these green |
| The window in `packages/domain/tests/integration/surveys/surveys.spec.ts` (1 to 8 August 2026, with `now` passed in) | It has ended by the database's clock, so every vote there would be refused: make the dates relative, and set "just before the end" and "at the end" as the owner |
| "publish by a NON-author", "BY the author" (API, domain, admin) | Rewrite: a trustee approves; a second Pariwar Admin is refused |
| "EXTENDING `valid_until`", "SHORTENING" (API, domain, contracts, admin) | Replace with: neither is possible |
| The `state` legs: notice audience, contracts, "requires audience_scope_value" | The pure predicate's legs stay. The write path now refuses `state`; the legs of 3.14a and 3.14b on the state path need the owner's insert |
| "members-all reaches every active member" | All five states reached, the other four not. `SURVEY_DISPATCH_MEMBER_STATES` is also in the jobs fixtures |
| Written answers, several questions (domain, API, admin, mobile `polls-copy`) | Reading stays covered, on rows inserted as the owner. Writing: one leg each that it is refused |
| "Choose several" (`multi_choice`) legs | Keep |
| "the member DTO withholds …" (contracts) | Keep every absence, and add the counts |
| "NEVER mutates the survey row", the claim and redelivery legs (jobs) | Keep |

### Building the tests

| AC | Must be proven |
|---|---|
| 2, 9 | Over HTTP **and** by direct SQL as `twt_app`: Pariwar Admin, Super Admin, a trustee of another Pariwar, the writer (who is also a trustee), **a trustee who only edited somebody else's draft**, the same trustee twice, a first trustee whose grant is gone. Control: a proper trustee passes |
| 3 | Sent, read by the trustee, taken back, changed, sent again; the old approval is refused, and the poll still waits |
| 4 | Approved three days early: no job runs before the start. Approved after its start date: it opens at the approval |
| 5 | All nine states, for the list, the poll, the vote and the notice, from **one** table in the test. One millisecond before the end, and at the end |
| 6 | "Choose several": three voters, five ticks: 3 votes, and shares of 3, not of 5. The raw JSON of a member who has not voted holds no `votes`, `share_pct` or count at any depth |
| 7 | The vote's log lines and audit rows hold no option id |
| 8 | A trustee stops it: gone from the list, the poll a 404 for one who did not vote, M10 without the title for one who did; a decision is refused. The same after the end; refused while a decision waits and once one is approved |
| 10 | One leader, a tie, no votes, "something else"; two options decided with and without the leader among them; two options on a "choose one" poll (refused); for each: reason given and not given, and which of M7a and M7b is shown |
| 11 | Voted, did not vote, joined after the end |
| 13 | A Super Admin sees none; the person who entered the decision does not see the third line; `has_table_privilege('twt_service', …, 'SELECT')` for the three tables, because a development login hides a missing grant |
| 14 | The download run as `twt_service`; two Pariwars |
| 15 | Two real connections for each pair. A vote held open while a decision is entered: the decision waits, and its leading choice includes that vote. A vote whose transaction began before the end and reached the poll after a decision was entered: refused. The COMMIT of a vote fails: the retry does not answer 201 |

- A test that expects a refusal must assert **which** one.
- Call a test "proven" only if you broke the code it guards and saw it fail.
- Any run without `env -u DATABASE_URL` writes to the database on :5432. Check the machine's load first; other sessions may be testing.
- The word banned by the `survey-advisory-invariant` gate may stand in comments only. So may *"the poll decides"*, *"poll was approved"* and the others in `BANNED_COPY_PHRASES`: S and M were written to avoid them.

### Not in this story

- Any effect of a decision: on the amount (row `7-21` keeps its two trustees and its page) or on the month's drives (DL7).
- A list or search of old polls for the public website. An email to trustees. A Hindi notice.
- Written answers (BigDev: "for now"). Before they come back: an answer can name a person after the trustee approved the poll, and it has no share and no "most members". Removing their code, or that for several questions (12.2). Changing "Responses hoped for".
- Hiding a result while there are few votes.
- Showing members the counts. Two choices can both read 33% while one has a few more votes, so M8 can look odd; S5 A names shares and the total only.
- Erasure: `anonymizeMember` does not touch votes, as today, so a result does not move when a member is erased.

### References

- `epics.md` Story 7.22 · `.decision-log.md` `2026-12-26-671`, `2026-12-27-673`, `-674`, `-675`, `2026-12-12-584`, `2026-12-13-590`, `2026-12-19-618`, `2026-12-29-707`
- `trustee-panel-routing-note-2026-12-30-7-22-who-the-app-says-decided.md` · `trustee-panel-routing-note-2026-12-26-contribution-amount-member-poll.md` · `trustee-panel-routing-note-2026-12-27-who-may-vote-when-the-fee-is-optional.md`
- `10-15-survey-poll.md` (LBD-1 to LBD-8) · `7-21-two-trustees-decide-the-contribution-amount.md` (its review findings above all)
- The pattern to copy: `0269_two-trustees-fixed-amount.sql`, `packages/domain/src/pool/fixed-amount-proposals.ts`, `apps/api/src/modules/pool-fixed-amount/`, `apps/admin/src/modules/pool-fixed-amount/`
- Code: `packages/domain/src/surveys/`, `packages/domain/src/schema/surveys.ts`, `apps/api/src/modules/surveys/`, `apps/jobs/src/scheduler/survey-publish.ts`, `apps/admin/src/modules/surveys/`, `apps/mobile/app/(polls)/`, `packages/domain/src/data-export/assemble.ts`
- `_bmad/custom/load-bearing-invariant-checklist.md` families 1, 2, 3, 5, 8, 9, 13

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), Claude Code.

### Debug Log References

- Database: this story's own container (`twt-722`, PostgreSQL 16.16, port 5447); `db:migrate` ran only there and on the test server's own container.
- **Guards broken on purpose** (each one, its test seen to fail, the code put back): 9 in the acts and decisions, 9 in what a member sees, 2 locks and the clock, 6 in the API, 4 in the console, 6 in the app; and with `surveys_guard` or
  `survey_decisions_guard` switched off, 4 and 3 tests fail. Tests not on that list were not tried this way.
- **Browser pass** (2026-12-30, Chromium and WebKit, three signed-in people, a seeded API): written and sent, sent back with a note, changed and sent again, approved, ended, *Three* entered against most votes with a reason, the first
  trustee has no button to approve it, the second approved it. No page error; no sideways scroll at 360 pixels.
- **Emulator pass** (Pixel_9, Hindi, font 1.0 and 2.0): the list, voting, the result after voting, ended, decided with a reason, decided and not voted, stopped, multiple choice (that one at 1.0 only). ⛔ Not run: TalkBack. ⛔ Not seen on the
  device: the way in on the Panchayat tab (`PollsEntry`), the two failure states (M12, M14), "not available" (M17), and the app in English; those have tests that draw them.
- **Emulator pass after the code review** (2026-12-30, at `728333b5a`; Pixel_9, Hindi, the installed dev client, JS from this branch; a local API over the throwaway database with a small proxy to lose, delay or fail one reply). Seen:
  **M18** at font 1.0 and 2.0 (the reply to the first vote dropped after the server stored it, then the other choice: `409 survey.other_vote_recorded`, the line above the result, spoken once, the FIRST choice stored) · **M16** (send with nothing chosen) ·
  *"Could not send your vote"* · the vote recorded while the poll is read again (M3 over "Loading…") · a stopped poll opened from the list: **M17**, spoken once, and the list read again at once and no longer showing it · a failed read: the words spoken, and **pulling down** loaded the poll (and the words and buttons at 2.0).
  "Spoken" is the app's announcement event (`uiautomator events`), ⛔ not heard: TalkBack not run (non-blocking, `-568`). M16 and the failed-send line speak through a live region, which this cannot show. ⚠ Seen, not from the review: the phone bar's arrow on one poll leaves the polls altogether (to the Panchayat tab), while the screen's own "Back" goes to the list.
- **Full `ci:local` after the code review, 45 of 45 jobs** on the test server at `3841b010f` (2026-12-30): domain 11,589 passed, API 5,239, jobs 2,839, mobile 4,306, admin 4,044. ⚠ An earlier run of the same day failed on `@twt/logger`: the new column `attempt_hash` was not on the censor list (the review's
  package-by-package runs never ran that package); fixed. A check of every package that does not stop at the first failure then had one failure, a 7.16 console test (`deferred-work.md`), which passed in the full run. After that run the branch was replayed onto main `6fbbd973d` (13.10: five mobile test files, the friction budget, the ledger); the mobile suite passed again there.
- **Rebased** onto main `5dbc27719` (6.41) after the build: the code merged without a conflict; three record files needed small repairs, and both sides were compared line by line. ⚠ `baseline_commit` stays `c329403c9`, as the workflow asks: for this story's own
  changes compare with `5dbc27719`. The Panel note's commit is now `4a7b8e14d` (it was `233001862`), its text the same.
- **Full `ci:local`, 45 of 45 jobs, twice** on the test server: before the rebase (`dc3c6f158`) and after it (`23b6497dc`, 07:37 to 08:30 UTC): domain 11,556 passed, API 5,199, jobs 2,832, and the admin and app suites. Since then only records changed.

### Completion Notes List

- Story context created 2026-12-30 (`bmad-create-story 7.22`). No code. DL1 to DL10 and the words are not answered.
- 2026-12-30: DL1 changed by BigDev: "choose one" and "choose several", no written answers for now.
- 2026-12-30: DL1 to DL10 answered (`2026-12-30-730`).
- 2026-12-30: validated in a second session; see v1.6 in the change log.
- 2026-12-30, dev-story: all Tasks built. Migration 0272, permission catalog 86. Nothing pushed.
- **Found by the two passes and fixed, each with a test that fails without it:** (1) a second poll opened while one is on the phone's screen kept the first one's *"your vote is recorded"*, its ticks and its submission key; each poll now has its
  own screen. (2) In Safari the focus stayed on the part around the pressed button; `useFocusWhenGone` now moves it (7.21's page uses the same hook). Without a test of their own: (3) the phone's bar showed *"(polls)"*; (4) the console drew the
  choices under *"Something else"*.
- **For BigDev: one staff sentence is not among S1 to S21**, `survey.refused.noConnection`, shown when the answer to a press is lost: *"We could not reach the server, so we do not know whether this was saved. Look at the poll again before you
  try once more."* (`7.22-D4`). **Approved as built the same day** (`-730`, fourth dated line).
- **Changed beyond the letter of the Tasks:** the staff list's next page is counted before the filter, so that a poll waiting behind a page of others can be reached. The app keeps no poll in its stored cache and separates members, because its
  default keeps an answer for an hour and on the disk for 7 days, and phones are shared (AC 6, 8). `microcopy.yaml` has one exception for S10's *"its votes do not count"* (the rule is about money given outside the app). The friction budget's
  poll row is amended: one question instead of a questionnaire.
- The regenerated `openapi/v1.yaml` has a large diff because its anchors were numbered again.

### File List

**New**

- `_bmad-output/implementation-artifacts/7-22-polls-approved-by-a-trustee-with-results-members-see.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-30-7-22-who-the-app-says-decided.md`
- `apps/admin/src/hooks/use-focus-when-gone.ts`
- `apps/admin/src/modules/surveys/DraftForm.tsx`
- `apps/admin/src/modules/surveys/PollApproval.tsx`
- `apps/admin/src/modules/surveys/PollDecision.tsx`
- `apps/admin/src/modules/surveys/PollPanel.tsx`
- `apps/admin/src/modules/surveys/PollPreview.tsx`
- `apps/admin/src/modules/surveys/PollStop.tsx`
- `apps/admin/src/modules/surveys/PollsWaitingBanner.tsx`
- `apps/admin/src/modules/surveys/shared.tsx`
- `apps/admin/tests/polls-waiting-banner.test.tsx`
- `apps/api/src/modules/surveys/refusals.ts`
- `apps/mobile/components/polls/PollResult.tsx`
- `apps/mobile/components/polls/polls-cache.ts`
- `apps/mobile/tests/unit/polls-screens-render.test.ts`
- `packages/domain/migrations/0272_polls-approved-by-a-trustee.sql`
- `packages/domain/src/policies/survey-decisions-rls.ts`
- `packages/domain/src/schema/survey_decisions.ts`
- `packages/domain/src/surveys/decisions.ts`
- `packages/domain/src/surveys/votes.ts`
- `packages/domain/tests/integration/data-export/member-poll-votes.spec.ts`
- `packages/domain/tests/integration/rls/survey-decisions-policy-regression.spec.ts`
- `packages/domain/tests/integration/surveys/_world.ts`
- `packages/domain/tests/integration/surveys/poll-concurrency.spec.ts`
- `packages/domain/tests/integration/surveys/poll-members.spec.ts`
- `packages/domain/tests/integration/surveys/poll-trustees.spec.ts`
- `packages/domain/tests/surveys/votes.test.ts`

**Changed**

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/pool-fixed-amount/shared.tsx`
- `apps/admin/src/modules/surveys/SurveyEditor.tsx`
- `apps/admin/src/modules/surveys/SurveyResults.tsx`
- `apps/admin/src/modules/surveys/SurveysPage.tsx`
- `apps/admin/src/modules/surveys/derive.ts`
- `apps/admin/src/modules/surveys/i18n-en.ts`
- `apps/admin/src/routes/RootLayout.tsx`
- `apps/admin/src/routes/SurveysRoute.tsx`
- `apps/admin/tests/surveys-derive.test.ts`
- `apps/admin/tests/surveys-page.test.tsx`
- `apps/api/src/context.ts`
- `apps/api/src/deps.ts`
- `apps/api/src/middleware/error-mapping/index.ts`
- `apps/api/src/modules/surveys/handlers.ts`
- `apps/api/src/modules/surveys/index.ts`
- `apps/api/src/modules/surveys/member-handlers.ts`
- `apps/api/src/modules/surveys/member-routes.ts`
- `apps/api/src/modules/surveys/queue.ts`
- `apps/api/src/modules/surveys/routes.ts`
- `apps/api/tests/integration/surveys/surveys.spec.ts`
- `apps/jobs/src/scheduler/survey-publish.ts`
- `apps/jobs/tests/data-export.test.ts`
- `apps/jobs/tests/survey-publish.test.ts`
- `apps/mobile/app/(polls)/[surveyId].tsx`
- `apps/mobile/app/(polls)/_layout.tsx`
- `apps/mobile/app/(polls)/index.tsx`
- `apps/mobile/components/polls/PollsEntry.tsx`
- `apps/mobile/components/polls/copy.ts`
- `apps/mobile/components/polls/usePollQueries.ts`
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts`
- `apps/mobile/tests/unit/polls-copy.test.ts`
- `docs/runbooks/multi-pariwar-provisioning.md`
- `friction-budget.md`
- `microcopy.yaml`
- `openapi/v1.yaml`
- `packages/api-client/src/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/data-export/data-export.ts`
- `packages/contracts/src/surveys/display-state.ts`
- `packages/contracts/src/surveys/dto.ts`
- `packages/contracts/src/surveys/enums.ts`
- `packages/contracts/src/surveys/index.ts`
- `packages/contracts/tests/surveys.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/data-export/assemble.ts`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/index.ts`
- `packages/domain/src/member-geo/index.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/src/schema/surveys.ts`
- `packages/domain/src/surveys/audience.ts`
- `packages/domain/src/surveys/errors.ts`
- `packages/domain/src/surveys/index.ts`
- `packages/domain/src/surveys/limits.ts`
- `packages/domain/src/surveys/read.ts`
- `packages/domain/src/surveys/status.ts`
- `packages/domain/src/surveys/types.ts`
- `packages/domain/src/surveys/validate.ts`
- `packages/domain/src/surveys/write.ts`
- `packages/domain/tests/integration/surveys/surveys.spec.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`
- `packages/domain/tests/surveys/aggregate.test.ts`
- `packages/domain/tests/surveys/audience.test.ts`
- `packages/domain/tests/surveys/status.test.ts`
- `packages/domain/tests/surveys/validate.test.ts`
- `packages/i18n/locales/en/polls.json`
- `packages/i18n/locales/hi/polls.json`
- `packages/queue/src/index.ts`
- `scripts/survey-advisory-invariant/README.md`
- `scripts/survey-advisory-invariant/check.ts`

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-30 | 1.0 | Created. DL1 to DL10 and the words proposed, not answered. Not validated. |
| 2026-12-30 | 1.1 | DL1 changed by BigDev: "choose one" and "choose several"; written answers left out for now. The vote column, the count (measured again), the reason rule, M13 and the tests follow. |
| 2026-12-30 | 1.2 | BigDev: each poll is single choice or multiple choice, and "Type of poll" is the first question when one is created (AC 1, S2, Task 7.2). |
| 2026-12-30 | 1.3 | DL1 to DL10 answered (`2026-12-30-730`). Not validated. |
| 2026-12-30 | 1.4 | BigDev's wording for M1, M6 and M10 (dated line on `-730`). M7 is under discussion and unchanged. |
| 2026-12-30 | 1.5 | M7 becomes three headings, M7b only when the decision differs from the most votes; M14: three older lines say "vote" (BigDev; second dated line on `-730`). |
| 2026-12-30 | 1.6 | **Validated: 15 findings, 6 must-fix, all applied** (BigDev; third dated line on `-730`). Headings are now *"Our decision …"* · a poll can be stopped until its decision is approved · a trustee who edited a draft cannot approve it · the clock is read after the lock (tried) · what an unfinished draft may lack · missing and outdated words (M15 to M17, S18 to S21). Smaller: the notice after the COMMIT, a lost answer to a vote, AC 15's pairs, the state filter, a unique constraint for the foreign key, polls published before this story, a vote on a discarded draft, the writer's own line, stopped polls in the download. The count was measured again: about 95 ms for 400,000 votes on one poll. |
| 2026-12-30 | 1.7 | A Panel note is written, not sent: does the app say that the trustees decided? It blocks nothing. |
| 2026-12-30 | 1.8 | The Panel note was sent by BigDev; not ruled yet. |
| 2026-12-30 | 2.0 | **Built, in review.** Tasks 0 to 12. Rebased onto main `5dbc27719`; full run 45 of 45. Browser and emulator passes done; two faults found by them fixed with tests. Not pushed. |
| 2026-12-30 | 2.1 | The staff sentence added during the build is approved as built (BigDev; fourth dated line on `-730`). |
| 2026-12-30 | 2.2 | **Code review done** (`bmad-code-review`, four chunks and an adversarial review of all the fixes). 32 fixes and M18; `-730` fifth to seventh dated lines; full `ci:local` 45 of 45; emulator pass. |
| 2026-12-30 | 3.0 | PR #446 LANDED on main by fast-forward, `6fbbd973d..98db8d1e4`, 34 commits, `scripts/land.sh 446`; PR run `52752798147` 53/53 on attempt 1; `main`'s run `52755722809` 53/53 on attempt 2 (attempt 1: `test (rest)`, the `platform-adapters` GCS `getBytes` test hit its 5 s limit; 7.22 changes no file of that package). `code-escrow-mirror` red as on every push (unset secret). Row done. Not live: nothing is deployed. Earlier lines that say "not pushed" are from before. |
