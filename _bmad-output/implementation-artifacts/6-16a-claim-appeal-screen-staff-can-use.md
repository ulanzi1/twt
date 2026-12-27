---
baseline_commit: 89b0e0fbd
---
# Story 6.16a: Staff Can Open and Decide a Family's Appeal in the Admin App

Status: done

<!-- v1.0 - 2026-12-27 by bmad-create-story, in worktree `.claude/worktrees/6-16a-claim-appeal-screen`, branch
`story/6-16a-claim-appeal-screen-staff-can-use` (no upstream: push with an explicit refspec), on `origin/main` `d2744a477`.
v1.1 - 2026-12-27, validated by a second pass: 15 findings, all applied (BigDev: "all").
Read from the code; no tests were run. v1.2 - 2026-12-27: DL1-DL18, the staff words and the left-open list ANSWERED by BigDev, all as suggested (`2026-12-27-680`). v1.3 - DL19 added the same day (its dated line).
v1.4 - REBASED onto `origin/main` `89b0e0fbd` (2026-12-27; Story 11b.24 landed). The facts below were traced on `d2744a477`; 11b.24 changed none of the code they rest on
(checked by file name, not re-traced). Taken since: decisions `-681` to `-683` and ledger letters `27ac` to `27ag` (7.19) => next decision >= `-684`. Migrations still end at `0260`.

NUMBERS (read 2026-12-27 over `main` and every local worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: `-672` on `main`, `-675` (11b.24), `-676` (7.17) => `-677` to `-679` were then taken there too; this story holds `-680`; next >= `-681`.
  - Migrations: `main` ends at `0260`. This story needs NONE.
  - Permission catalog: 80 on `main`. This story adds NO key and no bump.
  - Claim event types: none added. Audit event types: one added (`admin_appeal.case_read`).
  - Ledger: this file's creation is `2026-12-27l`, its validation `2026-12-27n` (`k` and `m` are used on other branches).

Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key, never by line number.
Line numbers into code rot too: re-locate by function name. -->

## Story

As **a District Admin or a Pariwar Admin**,
I want **to find an appeal that waits for me, open it, see why the claim was refused, and decide my step in the admin app**,
so that **a family that asks us to look at its claim again gets an answer.**

**In short.** Story 6.16 built the three steps of an appeal on the server, and a screen that no page of the admin app ever opened. This story gives the screen an
address and a menu link, a list of the open appeals, the reasons for the refusal, the step-up code two of the acts need, and a panel chosen by name. It also makes one
existing rule hold everywhere: when a claim is refused for good, the dead member's account is let go.

**Why it matters now.** Appeals are switched off in every Pariwar until counsel clears them. By `2026-12-26-662` this row is `done` before that switch is set anywhere.

⛔ **Not changed by this story: who decides each step, how many people sit on a panel, how votes are counted, and what the family reads.**

## The rulings this story works under

| Source | What it says | Status |
|---|---|---|
| `2026-12-26-662` | The scope: *"an address and a menu link; the waiting appeals as a list that opens the case …; ⛔ the appeals only a trustee decides, `-656` item 4; the step-up code for the two acts that need it; panel members chosen by name; the whole journey seen in a browser."* Ready before `legal_review_status` is `cleared` in any Pariwar | author-commit |
| `-662`, dated line | *"a claim refused AGAIN after a won appeal, by the final vote or the District Admin, lets the dead member's account go, as every other last refusal does … An existing rule applied where it was missed, ⛔ a new one."* | author-commit |
| `2026-12-26-656` item 4 | An appeal about a lapsed membership: *"One trustee, for all of it"* | Trustee-ratified |
| `-656` item 11 | *"Every approved claim looks the same, however it was approved. The page says nothing about a refusal, an appeal, a panel or an exception."* | Trustee-ratified |
| `2026-12-26-654` item 3 (S13) | *"This person's membership had lapsed before the death. Only a trustee can decide this appeal."* | author-commit, word for word |
| Story 6.16 D-B, D-C, D-D | At least 2 people on a panel; steps 1 and 2 reverse or pass on, only step 3 may uphold; the step 1 reviewer took no part in the refusal | ratified by BigDev 2026-07-15 |
| `docs/appeal-procedural-fairness/README.md` §4 item 1 | Whether steps 2 and 3 also exclude somebody who took part is **counsel's open question** | open |

## Policy meaning (AI-10-1)

This story introduces and changes **no** predicate that gates a member's access to a benefit. DL9 ends the hold on a dead member's account after a last refusal; that is an
existing rule reaching two writers it missed, and no benefit depends on it. Stated so that the absence is not read as an unasked question. Not checked against the Niyamavali: there is no sentence to check.

## What is true today (traced on `d2744a477`)

**The screen**
- **F1** `AppealPage` (`apps/admin/src/modules/claim-appeal/`) is imported by no route.
- **F2** Closing the panel vote and deciding step 3 are behind `requireStepUp` (`appeal_stage2_finalize`, `appeal_stage3_decide`). The page has no step-up panel, so both can only fail. The two context strings are private constants of `claims.appeal.routes.ts`.
- **F3** The page shows the claim's raw state and forms. It shows **nothing about the case**: not the person's name, not who refused the claim, when, or why, and not what an earlier step decided.
  A District Admin can open the claim's check page (`claim.verify`). **A Pariwar Admin cannot** (that role does not hold `claim.verify`), so the people who decide steps 2 and 3 have nothing to decide on.
- **F4** The page never draws the panel's names or the votes, though the API returns both (`session.panel`, `votes`).
- **F5** Three faults in the forms, each a real refusal or a wrong record:
  (a) pick "Reverse", pick a disposition, change to "Do not reverse", submit: the disposition is still sent and the contract answers 400. The same at step 3, and when closing a vote whose tally changed;
  (b) "Reverse the denial" is **already selected** when the form opens;
  (c) one text box serves the vote, the closing note and the cancel note, so a member's private vote note can be saved as the panel's closing note. The form's state also survives a change of claim or step.
- **F6** A reviewer learns that they are barred only **after** they press Submit (`appeal.reviewer_conflict`). ⚠ The rule (`isOriginalDecider`) bars everybody who ever decided or voted on the claim, **whatever they decided**: a District Admin
  who approved it before the final vote refused it, one who escalated it, an R9 member who voted yes. In this story **"took part"** always means that, ⛔ "refused". Since a District Admin normally decides every claim first, a district with ONE District Admin can almost never do step 1.
- **F7** Everybody sees every form: a Pariwar Admin sees the step 1 form (they lack `claim.appeal_review`), and somebody not on the panel sees the vote form.
- **F8** The page's words say a reversal *"republishes the claim to Sahyog Vivran"* and call the disposition *"public"*. Since `-656` item 11 both are false.
- **F9** Cancelling a panel asks for a written reason, which `postStage2Cancel` never reads or stores. Its "reason code" is free text (64 characters) that goes into the audit line, which is never erased.

**The server**
- **F10** `GET …/claims/:claimCaseId/appeal` tries three permission hooks in turn (`requireAnyAppealAccess`). Each miss writes an `authz.denied` audit line, so **every** time a District Admin opens an appeal, two false "denied" lines are written. `requireAnyPermissionHook` (6.22f) was built to avoid this, but takes one scope for all keys.
- **F11** `listOpenAppealCasesForPariwar` reads the whole Pariwar, carries no district, stops at 50 (cap 200) without saying there are more, and leaves out the appeals a trustee decides.
- **F12** The Trustee worklist's appeal rows link to the claim's check page (`crossLinkKind: 'claim_verify'`), which **refuses every Pariwar Admin**. Its deadlines use the default days, not the Pariwar's `pariwar_appeal_config`, so the two pages could disagree.
- **F13** Step 1 is checked at the dead member's posting district. With no posting on record the check fails for everybody, a Super Admin too (`isResourceLocatorResolved`).

**The dead member's account (`6.39c-D5`)**
- **F14** `claim.denied_no_appeal` is written by a step 3 uphold, a trustee's final no on a lapse, and the two correction chains (`writeClosureChain`, `writeRefusalChain`). It is **not** written by `voteOnFrozenClaim` (the final vote) or `finalizeR9Outcome` (the R9 panel).
- **F15** ⭐ **A District Admin cannot refuse a claim after a won appeal.** `verifier_denied` moves a claim only from `verifier_review`, and no event leads from `reversed` back there (`state.ts`); `adjudicateClaim` and `resolveEscalation` refuse every other state. So `-662`'s *"or the District Admin"* names a path that does not exist.
- **F16** ⭐ **The R9 panel can, and `-662` does not name it.** A claim refused by the District Admin or the final vote, won on appeal, sent to R9 (`routeToR9` accepts `reversed`) and refused there ends `denied` with its appeal spent, and the account stays held.

- **F17** ⭐ **A trustee's appeal stops being marked as one the moment it is decided.** `trusteeDecidesAppeal` answers only while the claim is at step 1. The trustee's answer is also written as an ordinary step 1 row in `claim_appeal_decisions` (their name, `reversed` or `upheld`; the reasons are a fixed sentence, so the trustee's own words do not
  leak). The lasting mark is the event `claim.lapse_exception_decided` with `from_state = 'appeal_stage_1'`; the same event from another state is a decision AFTER an ordinary appeal and hides nothing.
- **F18** **"Late" has two meanings.** The Trustee worklist turns red when N days have passed; `computeStageSlaStatus` says late when MORE than N whole days have, a day later.
- **F19** A panel member's note is hidden until the reader has voted. Somebody who is not on the panel never votes, so the person making the final decision can never read them, even after the panel vote is closed.
- **F20** ⭐ **A claim can be stuck for good (`6.39c-D6`).** Refused by R9, won on appeal, sent to R9 again: the finished R9 session is still live, so no new one can be opened, and a claim marked for R9 cannot be voted on (`ClaimAlreadyRoutedError`). It needs a won appeal, so it becomes possible when appeals are switched on. Two rows block it, not one: the finished session (the queue leaves the claim out and `openR9VotingSession` refuses) and the live `r9_outcome` decision row (a second outcome would break the one-live-row-per-phase index). `undoFinalApproval` (`nominee-vote-undo.ts`, 6.22c) retires both for its own case.
- **F21** The same dead end exists with no appeal: R9 APPROVES a claim and somebody presses "Route to R9" on it before the cycle is committed. Fixed by DL19.

## Build decisions: APPROVED (BigDev, 2026-12-27, `2026-12-27-680`)

Each is the author's to make (§0 of the Panel template: no change to who decides, who is paid, or what a family is told). None goes to the Trustee Panel. The recommended side is written; the cost is of the recommended side.

- **DL1 - the address.** `/p/$pariwarId/claim-appeals`, with `?claim=<id>` opening one case. A link "Claim appeals" is shown to everybody inside a Pariwar; the server's 403 is the gate and the page says who can open it (the lapse page's pattern; a Pariwar grant is not in `nationalGrants`).
  *Cost:* staff who cannot use the page see its link, as with a dozen others.
- **DL2 - one list, two parts.** "Waiting for you" and "Waiting for somebody else". A row is listed exactly when that person may open the case (the same three keys, at the same scopes, as the case read): a District Admin sees their own districts, a Pariwar Admin all of them. Longest wait in the current step first. Appeals only a trustee decides are left out.
  *Cost:* a District Admin also sees their district's appeals at steps 2 and 3, where they can do nothing. They could already read those through the API.
- **DL3 - the server says what the person may do.** The case answers `next_step` and a `viewer` block; the page repeats no rule. One pure function decides it for the list and the case.
  *Cost:* none beyond the contract change; the page and the API ship together.
- **DL4 - ⭐ the case shows why the claim was refused.** The dead member's name; who refused, when, the reason and their note (for an R9 refusal, the count and each "no" note); and each earlier step of the appeal with its note. This is what 6.16's contract already said the case page is for (*"read the full rationale via the per-claim case view"*) and never built.
  Shown only when an appeal was made, and not on an appeal a trustee decides or decided (DL15). Every opening is recorded. Notes are withheld from a reader whose own ground visit on the claim is pending, as on every other page.
  *Cost:* a District Admin who reviews now reads the note of the Pariwar Admin or R9 members who refused. That is new for them. Without it (the other side) steps 2 and 3 are decided blind.
- **DL5 - step-up** through the shared `StepUpPanel`. The two context strings move to `@twt/contracts`.
- **DL6 - ⭐ the panel is chosen by name,** from the people who may sit on it (active, with a display name). Next to a name the page says S15 where that is so, and **stops nobody**: whether they may sit is counsel's question. The same line is shown to a person who is about to make the final decision.
  *Cost:* it shows a fact counsel has not ruled on. Without it, the person choosing cannot know.
- **DL7 - "decisions by one person" is chosen by name too,** from those who have decided a step here, and is shown only to those who may use it (`claim.appeal_vote`).
  A trustee's answer on a lapse is left out of both the names and the decisions (DL15).
  *Cost:* one more small read. The other side, leaving the typed id, keeps the fault `-662` names.
- **DL8 - cancelling a panel** asks for one of three reasons (`wrong_members`, `member_cannot_act`, `other`) and no longer asks for a text the server throws away.
  *Cost:* "other" explains nothing. Keeping the text would need a column and an erasure rule.
- **DL9 - ⭐ the account is let go after a last refusal by the final vote AND by the R9 panel.** One small helper, used by both and by `writeRefusalChain`. Nothing is added for the District Admin (F15). The decision entry says so and corrects `-662`'s sentence by a dated line.
  *Cost:* none known. No claim in production is in this state: no appeal can have been won.
- **DL10 - the forms.** Nothing selected in advance; one note per act; the disposition is sent only with a reversal; the form is keyed by claim, step, panel and the reader's own saved vote. A panel member who has voted may change their vote until the vote is closed, as the server allows: the page says what they voted (S31) and asks for new reasons.
- **DL11 - the staff words** S1-S35 below, English only. S13 of 6.39c and the paragraph about help outside the Trust (counsel's wording, README §4 item 2) stay word for word.
- **DL12 - the Trustee worklist** links an appeal to this page and counts its days from the Pariwar's own settings.
- **DL13 - while appeals are switched off** the page opens, lists and shows the case, says so in words, and offers no form.
- **DL14 - ⭐ README §3 gains the full list of what must be true before `cleared`,** not only this row: admin step-up codes are really delivered (deferral **R4**: today every environment only logs them, so in production **nobody could close a vote or make a final decision**); at least two people who can sit on a panel; **a second person who can review step 1 in each district** (another District Admin there, or a Super Admin with a grant in that Pariwar: F6); and the family is told the outcome (row `6-42`). `6.39c-D6` is fixed by this story (DL18).
  *Cost:* the switch waits for R4 and for row `6-42` as well. Today only roster Row 59 (h) names R4, and that row is about the fee, not about switching appeals on.
- **DL15 - an appeal a trustee decided stays theirs.** After the decision this page shows S33 and nothing else about it, as it shows S13 before. The case carries `trustee_decided`, read from the event of F17.
  *Cost:* a District Admin or Pariwar Admin sees that a trustee decided, but not who or what. The trustees' own page shows both.
- **DL16 - ⭐ the panel's notes are shown once the vote is closed,** to everybody who may open the case. Until then the rule stays: hidden until you have voted (S32). The own-visit rule (AC6) still wins.
  *Cost:* the District Admin of that district can read them too. The other side: the person making the final decision sees only the closing note.
- **DL17 - one rule for "late":** when N days have passed since the step began, on the list, the case, the names-and-decisions list and the Trustee worklist. One pure function.
  *Cost:* an "SLA breach" mark on the existing decisions list can appear up to a day earlier than today.
- **DL18 - a claim R9 refused can go to R9 again after a won appeal (`6.39c-D6`).** The old refusal is retired as `retireVoteAfterReversal` retires the final vote's: when a `reversed` claim is voted on, closed by a correction chain, or sent to R9. ⛔ At the reversal itself, ⛔ in any other state, ⛔ for an R9 approval (DL19).
  *Cost:* one more rule in the final vote and in the referral. Nothing is deleted: the old session, its votes and its row stay as history, and still count for "took part".
- **DL19 - a claim R9 has approved cannot be sent to R9 again (F21).** The server refuses while a live `r9_outcome` row says `approved`, and the card offers no "Route to R9". A finding against a nominee still sends the claim back to the panel: `undoFinalApproval` retires that row and writes its own referral, not through `routeToR9`.
  *Cost:* a Pariwar Admin cannot ask R9 to think again after it approves; today that only strands the claim. A claim the FINAL VOTE approved can still be sent to R9, as today.

### Staff words: APPROVED word for word (`-680` item 6; English, staff only; there is no S13 here, because S13 is 6.39c's approved sentence)

| # | Where | Words |
|---|---|---|
| S1 | menu, heading | Claim appeals |
| S2 | intro | A family can ask, once, for a refused claim to be looked at again. An appeal has up to three steps: a District Admin's review, a panel vote, and a final decision. |
| S3 | no access | You cannot open claim appeals here. District Admins see the appeals of their own district. Pariwar Admins see all of them. |
| S4 | switched off | Appeals cannot be decided in this Pariwar yet, because the legal review is not finished. Families can still ask. |
| S5 | list 1 / empty | Waiting for you / No appeal is waiting for you. |
| S6 | list 2 / empty | Waiting for somebody else / No other appeal is open. |
| S7 | step: review | A District Admin has to review it. |
| S8 | step: open panel | A panel has to be chosen. |
| S9 | step: vote | The panel is voting: {cast} of {size} have voted. |
| S10 | step: close vote | The panel vote can be closed: {cast} of {size} have voted. |
| S11 | step: final | The final decision has to be made. |
| S12 | wait / late | In this step since {date}. / Late: this step started on {date}, and we aim for {m} days. |
| S14 | took part (step 1) | You already decided or voted on this claim, so you cannot review this appeal. Another District Admin of this district, or a Super Admin, has to. |
| S15 | took part (mark) | already decided or voted on this claim |
| S16 | no district | No district is on record for this member, so nobody can review this appeal. Tell the Super Admin. |
| S17 | opening is recorded | Opening an appeal is recorded. |
| S18 | refusal | Refused by {name} on {date} / Refused by a special-case panel on {date}: {approve} voted to approve the claim, {deny} voted to refuse it |
| S19 | step 1 choices | Reverse the refusal / Do not reverse: pass it to the panel |
| S20 | step 1 note | If you do not reverse, the appeal is not over. It goes to a panel. |
| S21 | disposition | Why the refusal is reversed (kept in our records, not shown to the public) |
| S22 | note label | Your reasons (needed, up to 500 characters; seen only by staff who handle this appeal) |
| S23 | choose panel | Choose at least two people. The panel cannot be changed after it is opened, only cancelled. |
| S24 | too few | Fewer than two people in this Pariwar can sit on a panel, and it needs two. Ask the Super Admin to add another Pariwar Admin. |
| S25 | vote choices | Reverse the refusal / Let the refusal stand |
| S26 | close the vote | The refusal is reversed only if more than half of the whole panel votes to reverse. Otherwise the appeal goes to the final decision. |
| S27 | not yet voted, on closing | Not voted yet: {names}. If you close now, each of them counts as not reversing. |
| S28 | final choices | Reverse the refusal / The refusal stands (this is the last step) |
| S29 | outcomes | The panel is chosen. Its members can vote now. / Your vote is saved. / The refusal is reversed. The claim goes back to the final vote. / Passed on: the appeal goes to the panel. / The panel did not reverse it: the appeal goes to the final decision. / The refusal stands. This was the last step. / The panel is cancelled. A new one has to be chosen. / The refusal is reversed, but another claim for this death is already approved for payment, so this claim is closed. |
| S30 | unsure | We could not tell whether this was saved. The appeal is shown again below as it stands now: check it before you press again. |
| S31 | changing a vote | You voted: {choice}. You can change your vote until the vote is closed. Your new vote and reasons take the place of the old ones. |
| S32 | panel notes hidden | The members' reasons are hidden until the vote is closed. A panel member sees them after voting. |
| S33 | a trustee decided | A trustee decided this appeal. |
| S34 | no display name | Your account has no display name. Please ask the Super Admin to add one. (the Bank statements page's words) |
| S35 | R9 already approved (Cycle freeze page) | The R9 panel has already approved this claim, so it cannot be sent to R9 again. |

A count of 1 takes the singular ("1 day"). A date in S12 is a day, without the time.

Every server code of `translateAppealError` gets a plain sentence in the same table; a raw code is never shown; `admin.display_name_missing` (every appeal read and act refuses such an account) is S34. Dates are Indian time (`when()` of `LapseCase.tsx`).

## Acceptance Criteria

1. **The page has an address and a link.** Inside a Pariwar the menu shows "Claim appeals"; it opens `/p/<id>/claim-appeals`. A signed-out person goes to sign-in. A 403 shows S3, not an outage. `?claim=` accepts a UUID or nothing.
2. **The list is each person's own.** Given open appeals in two districts and at all three steps: a District Admin sees exactly those of their district(s); a Pariwar Admin sees all; somebody with none of the three keys gets 403; an appeal of another Pariwar is never listed. An appeal only a trustee decides is in nobody's list.
3. **"Waiting for you" is true.** An appeal is there exactly when the person can do its next act now: step 1 and they hold the review key there and took no part; step 2 with no panel and they hold the vote key; a vote and they are on the panel and have not voted; a vote that can be closed and they are on the panel; step 3 and they hold the final key. Everything else they may open is in the other part. The two parts never share a row.
4. **Nothing is lost past a page.** Both parts page by cursor, longest wait first. Rows a person may not see never use up their page, and a page that is not the last says so. The list names nobody, gives no reason, and writes no audit line.
5. **The case says why.** With an appeal on the claim, the page shows the name, the refusal (who, when, reason in words, note) and every earlier step with its note, for each way a claim is refused: by the District Admin, on an escalation, by the final vote, by R9, by the Super Admin. With no appeal: none of it (`facts` is `null`) and the page says no appeal was made. On an appeal a trustee decides: S13 and no facts. On one a trustee decided, whatever the answer and whatever became of the claim since: S33, `trustee_decided`, no facts, no name. A trustee's decision made AFTER an ordinary appeal hides nothing. One `admin_appeal.case_read` line each time the case is read, with ids and codes only; `no-store`. It is read when somebody
   opens it and again after an act that changed it or may have (Task 7.5), ⛔ on focus, on reconnect, on a request for a code, on a retry, or as a side effect of another page's save.
6. **Withheld means withheld.** A reader whose own ground visit on the claim is pending, or whose check failed, sees `WithheldNote` in place of every note of AC5. No withheld note is decrypted. Another panel member's note is hidden until you have voted or the vote is closed (DL16), and the page says so (S32), ⛔ a blank.
7. **Only the right form.** The page shows a form only where `viewer` allows it. A District Admin who took part sees S14 before typing anything. Somebody not on the panel sees its names and who has voted, and no vote form. A member who has voted sees S31 and may vote again until the vote is closed.
8. **The forms send what is on screen.** Nothing is selected when a form opens. Changing "Reverse" to the other choice after picking a disposition sends no disposition. The vote note, the closing note and the choice of cancel reason are separate. Opening another claim, a step moving on, or a saved vote, starts an empty form.
9. **The code is asked for, and works.** Closing the vote and deciding step 3 answer 403 `auth.step_up_required`, open the shared step-up panel naming what waits, and after a right code send exactly the act that was held. Editing the form drops the held act. Every other act needs no code.
10. **The panel is chosen by name.** The picker lists active, named holders of the vote key in this Pariwar and nobody of another Pariwar, marks those who took part (S15) without stopping them, and needs two. With fewer than two it shows S24 and no button. No id is typed anywhere on the page except to open a claim by its number.
11. **After an act** the outcome is said (S29) in a region that was already on the page, focus lands on the heading or the notice and never on the page body, and both lists, the case and the Trustee worklist are read again. A `closed` claim after a reversal gets its own sentence. When the answer is lost, S30 is shown with the case as it now stands.
12. **Switched off.** While `legal_review_status` is not `cleared`, S4 is shown on the list and the case, and there is no form. The server still answers 503 to every decision.
13. **No false denial lines.** Opening a case or the list with any one of the three keys writes no `authz.denied` line. With none, exactly one.
14. **The account is let go.** Through the real writers: a claim refused, won on appeal, then refused by (a) the final vote, (b) the R9 panel, gains one `claim.denied_no_appeal` naming the dead member, in the same transaction, and `getMemberAccountOverlay` no longer says frozen. A first refusal writes none, by either. If another claim of the same death is still open, the account stays held. A finalised R9 session replayed writes no second event.
15. **The Trustee worklist** opens this page on the right claim, uses the Pariwar's own days, and says "late" at the same moment as this page's list and case: one second before N days none does, one second after all do.
16. **The whole journey, seen in a browser,** on a throwaway database with the switch set to `cleared`: a District Admin finds and passes on an appeal; a Pariwar Admin chooses a panel by name; two members vote; one closes the vote with a code; a third step is decided with a code, once each way; the refuser sees S14; a cancelled panel is chosen again. Keyboard only for one full pass.
17. **The record.** README §3 has DL14's list; `6.39c-D5`, `6.39c-D6` and `6.39c-D7` are closed with a dated line; what this story leaves open has an owner (below).
18. **R9 can decide again (DL18).** Through the real writers: a claim R9 refused, won on appeal and sent to R9 again is on the R9 queue, a new panel opens, and it can be decided both ways: a second refusal lets the account go (AC14), an approval goes on to the cycle commit. The page shows the SECOND refusal as the one that stands. The same claim can instead be decided by the final vote, and a later finding against a nominee does not send it to R9 for the old refusal's sake. An R9 refusal under an open appeal is untouched: the case still shows it.
19. **R9's approval is not referred again (DL19).** After R9 approves, sending the claim to R9 is refused (409 `cycle_freeze.r9_already_approved`, S35), nothing is written, the card has no "Route to R9", and the claim is still committed with the cycle. A claim approved by the final vote only can still be sent. After a finding against a nominee the claim is back with the panel and can be decided, as today.

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 (2026-12-27, v1.4; ⚠ again if `main` moves before the first code commit) `git fetch`; re-read NUMBERS; check that `11b-24` and `7-17` (both touch the admin app and the ledger) have not landed; rebase if they have.
  - [x] 0.2 (2026-12-27, all as suggested) Put DL1-DL17, the staff words and the "Left open" list to BigDev in one message, each with its cost. DL4, DL6, DL9, DL14 and DL16 by name.
  - [x] 0.3 (`2026-12-27-680`) Commit the decision entry ALONE, before any code: the answers, F15 and F16, and a dated line on `-662` (its *"or the District Admin"* names no path; R9 is added).
- [x] **Task 1 - The account is let go (AC14; DL9)**
  - [x] 1.1 New leaf `packages/domain/src/claim/last-refusal.ts`: `emitDeniedNoAppealIfAppealSpent(client, db, base, trigger)`. It reads `claim_appeals` for the claim and, when there is a row, projects `claim.denied_no_appeal` with `deceased_member_id`. Import only `project`, the schemas and types: `correction-closure.ts` imports `state-trustee-decision-persist.ts`, so a helper in either would close a cycle.
  - [x] 1.2 Call it in `voteOnFrozenClaim` after the decision row (outcome `denied`) and in `finalizeR9Outcome` after its row (outcome `denied`). Replace the inline copy in `writeRefusalChain`. Keep the returned `eventVersion` the refusal's own.
  - [x] 1.3 Both writers' results gain `deniedNoAppeal`; put it as `denied_no_appeal` in the two audit contexts, as `claims.correction-escalation.handlers.ts` does.
  - [x] 1.4 (AC18; DL18) Widen `retireVoteAfterReversal`: on a `reversed` claim it also retires a live FINISHED R9 session whose outcome is `denied`, its votes (`supersedeR9VotingSession`) and the live `r9_outcome` row. Its three callers then need nothing; `routeToR9` calls the R9 half after its guards and before its row. No new lock: every writer that touches a finished
    session holds the claim row, as these do (say so where the helper's comment asks for the `r9:` key). The import of `r9-voting-persist.ts` closes no cycle today (checked by a script); if typecheck or a run says otherwise, move the helper to a leaf.
  - [x] 1.5 (AC19; DL19) `routeToR9`: under the claim lock, before any write, refuse a live `phase = 'r9_outcome'`, `outcome = 'approved'` row with its own typed error; map it in `claims.cycle-freeze.handlers.ts` and give it S35 in `CycleFreezePage`'s `DECISION_REFUSAL_COPY`. `getCycleFreezePending` reads the same rows for the page in one query (the `routedClaimIds` shape);
    the case gains `r9_approved` (contract, handler, `PendingCaseCard`: no referral button).
- [x] **Task 2 - One answer to "whose turn is it" (AC3, AC7; DL3)**
  - [x] 2.1 New pure module `packages/domain/src/claim/appeal-work.ts`: `appealWork({ claimState, trusteeDecides, session, votes, viewer })` returning `nextStep` (`review | open_panel | vote | close_vote | final_decision | trustee | null`) and `forViewer`, `hasVoted`, `mayVote`, `mayClose`, `mayCancel`. `mayVote` stays true for a member who has voted, until the vote is closed; `forViewer` does not. Unit-test the whole table.
  - [x] 2.2 `mayCancel` mirrors `cancelAppealPanel`: on the panel and, once a vote is cast, also holding `claim.appeal_final`.
  - [x] 2.3 One pure `appealStageLateAt(stageEnteredAt, days)` (DL17), used by `computeStageSlaStatus`, its batch twin, the list and `normalizeAppealSignals`' deadline; late means that instant has passed. `AppealSlaStatus` gains the day the step began (S12).
- [x] **Task 3 - The list (AC2-AC4, AC13; DL2)**
  - [x] 3.1 `listAppealCasesForStaff(db, pariwarId, { part, limit, after, viewerActorId, isVisible, viewerKeys })` in `appeal-read.ts`: keyset on `(claim_appeals.updated_at, appeal_id)` with the exact timestamp text (the `LapseListCursor` pattern: a JS `Date` drops microseconds), the district by `latestPostingDistrictSql`, the live panel's size / votes / "am I on it" / "have I voted", and "did I take part". Scan in batches; filter by visibility and part BEFORE the page limit (`listOpenFraudInvestigations` is the model). `isVisible` is required.
  - [x] 3.2 Share the "a trustee decides it" exclusion with `listOpenAppealCasesForPariwar`; do not write it twice.
  - [x] 3.3 "Took part" must equal `isOriginalDecider` (step 1's own rule). Pin the two against each other in one test, for a verifier, a final voter, an R9 voter, and a superseded decision of each.
  - [x] 3.4 `GET …/admin/claims/appeal/cases?part=for_you|others&limit&cursor`, `no-store`, with `appeal_flow_live`. A malformed cursor is a 400: move the lapse handler's cursor code to a shared file and use it in both.
- [x] **Task 4 - The gate (AC13)**
  - [x] 4.1 Let `requireAnyPermissionHook` take scope options per key (review at the claim's district, vote and final at the Pariwar). Its existing callers do not change.
  - [x] 4.2 Replace `requireAnyAppealAccess` with it on the case read. A Pariwar Admin must still open a case whose member has no posting (F13).
  - [x] 4.3 The list has no single district. For the review key, `resolveQueueScopeStash('claim.appeal_review')` picks the caller's own district among grants whose role carries that key; it takes ONE key and stashes ONE scope, so the vote and final keys are asked at the Pariwar through 4.1's options, ⛔ through the stash.
- [x] **Task 5 - The case (AC5-AC7, AC12; DL3, DL4, DL13)**
  - [x] 5.1 Domain read `readRefusalUnderAppeal`: which refusal stands, by the SAME walk as `readStandingRefusal` (share its `fr_denial` fragment; do not write a second), returning the row's office, name, time, reason code and stored note, and for R9 the count and each live "no" vote. After a won appeal and a second refusal it must return the second one. On a claim whose appeal was won and that is not refused, no refusal stands: `refusal` is `null` and the page shows the appeal's steps only.
  - [x] 5.2 Extend `AdminAppealCaseResponse`: `next_step`, `appeal_flow_live`, `viewer`, `trustee_decided`, `facts` (name, refusal, earlier decisions) or `null`. A name is a `ReadableErasable`. Each note is a value plus its `…_withheld` partner, tied with `refineWithheldPair`.
  - [x] 5.3 Decrypt with each table's own class: `decryptVerifierRationale`, `decryptTrusteeRationale`, the R9 vote class, the appeal decision class. Read `readClaimsHiddenFromReader` once, before any decrypt.
  - [x] 5.4 `trustee_decided` from the event of F17, and then no facts. In `getCase`, a vote's note is decrypted when the reader has voted OR the session has an outcome (DL16); correct the comment in the handler and on `AppealPanelVoteView`.
  - [x] 5.5 New audit type `admin_appeal.case_read`: claim id, step, part. No name, note or reason text.
- [x] **Task 6 - Names (AC10; DL6, DL7, DL8)**
  - [x] 6.1 `GET …/claims/:claimCaseId/appeal/stage2/eligible` (`claim.appeal_vote`): copy the shape of `resolveEligibleFixedAmountAttestors`; the verdict is `hasPermission`, never the role name. Return `actor_id`, `display`, `took_part`, `is_you`.
  - [x] 6.2 `GET …/admin/claims/appeal/reviewers` (`claim.appeal_vote`): the people in `claim_appeal_decisions` with their latest saved name. Leave out the step 1 row of an appeal a trustee decided (F17), here and in `getAppealDecisionsByReviewer`: one shared fragment.
  - [x] 6.3 Cancel's contract: `reason_code` becomes the three-value enum and `rationale` is removed. Update the 6.16 API tests that send one.
  - [x] 6.4 Step-up contexts exported from `packages/contracts/src/claims/appeal.ts` and used by the routes and the page.
- [x] **Task 7 - The page (AC1, AC7-AC12; DL1, DL5, DL10, DL11)**
  - [x] 7.1 `routes/ClaimAppealsRoute.tsx`, the route in `router.tsx` with `validateSearch`, the link in `RootLayout.tsx` after "nav-lapse-exceptions".
  - [x] 7.2 Rebuild `AppealPage` on `LapseExceptionsPage` / `LapseCase` (list, open case, focus return, always-mounted status). Split `AppealStageControls` into one form per act. Keep them prop-driven.
  - [x] 7.3 `StepUpPanel` with `useHoldGenerations`; import it from `workplaces` as the lapse page does.
  - [x] 7.4 Reason words. The District Admin's codes: `verifierReasonCodeLabel` (it falls back to the raw code). Two of the final vote's codes have words only in `correction-closure/i18n-en.ts` (`standing_not_met`, `documents_insufficient`): use those, do not write them twice. `concealment_upheld` has **none** today: use the District Admin's twin, `concealment_flag_uphold` ("Concealment flag reviewed — upheld"). `r9_panel_denied` is S18.
  - [x] 7.5 The hooks refresh the case, both lists and the Trustee worklist by `useDecideLapseException`'s rule: on a success, a 409, a 404, a 5xx or a dropped request; ⛔ on a request for a code, a 400, a 403 or `admin.display_name_missing` (today's hooks refresh on every error). `useAppealCase` takes `useLapseCase`'s options (no focus or
    reconnect refetch, no retry, `gcTime: 0`), and `appealCaseKey` joins `AUDITED_ON_DEMAND_READ_PREFIXES`.
  - [x] 7.6 Remove every sentence that says an appeal is published.
- [x] **Task 8 - The Trustee worklist (AC15; DL12)**
  - [x] 8.1 Add `claim_appeal` to `TRUSTEE_CROSS_LINK_KINDS` (contracts) and its domain twin, use it for appeal rows, and add the target to `crossLinks.ts`.
  - [x] 8.2 Pass the Pariwar's days (`getAppealConfig`) as `appealSlaDays`; `normalizeTrusteeSignals` already takes them.
- [x] **Task 9 - Gates.** `claim-adjudication-human-actor`, the 6.16 entry: `pathSubstrings` become `admin/claims/:claimCaseId/appeal`, `appeal/cases`, `appeal/reviewers`, `appeal/decisions-by-reviewer`; `expectedMethods` 5 `get` and 7 `post`. The first one covers the case read (it now decrypts names and notes), `stage2/eligible` and the operator's
  filing route, which has the full chain: correct the comment that says it is left out. ⛔ A bare `/appeal`: it would match the member's routes. `COVERAGE_FLOOR` does not change (same file). Run `pnpm microcopy:check` and `microcopy:test`: "receipt", "report" and "invoice" fail in admin copy, test ids and comments.
- [x] **Task 10 - Tests** (below), then turbo lint, typecheck and test, then the browser pass (AC16).
- [x] **Task 11 - Records (AC17).** `deferred-work.md`: `6.39c-D5`, `-D6`, `-D7` and `6.16a-D6` closed. (Done 2026-12-27 with `-680`: README §3's list, rows `6-42` and `6-43`, the deferred items `6.16a-D1` to `-D6`, the pointer on roster Row 59.) README §3: this story's own condition met; epics; ledger; the row.

### Review Findings

Chunk 1 of 3 (2026-12-27): the server writes that change outcomes (commit `587b00248`; DL9, DL18, DL19). Blind Hunter, Edge Case Hunter and Acceptance Auditor all ran. No decision needed; nothing for the Trustee Panel. Chunks 2 (read side) and 3 (admin app) are not yet reviewed.

- [x] [Review][Patch] The `6.39c-D6` closure line says the reversal retires the old R9 refusal; DL18 and the code say the opposite (it is retired at the next vote, correction chain or referral to R9) [`_bmad-output/implementation-artifacts/deferred-work.md`, item `6.39c-D6`]
- [x] [Review][Patch] No test fails if the "live rows only" filter is dropped from either "R9 has approved" read. Add the leg: R9 approves, a finding takes it back, the panel refuses, the appeal is won, "Route to R9" succeeds [`packages/domain/src/claim/state-trustee-decision-persist.ts` `hasLiveR9Approval`; `cycle-freeze-read.ts` `r9ApprovedRows`]
- [x] [Review][Patch] A comment in `routeToR9` says `voteOnFrozenClaim` retires the final vote's old row. A routed claim cannot be voted on, so on this path the row stays live beside R9's result (no reader is affected) [`packages/domain/src/claim/state-trustee-decision-persist.ts` `routeToR9`]
- [x] [Review][Patch] Four comments define `deniedNoAppeal` as "did this call let the account go". It means the release event was written; the account stays held while another claim for the same death is open [`r9-voting-persist.ts`, `state-trustee-decision-persist.ts`, `claims.cycle-freeze.handlers.ts`, `claims.r9-voting.handlers.ts`]
- [x] [Review][Patch] `supersedeR9VotingSession`'s "re-examine when a second caller is added" is stale: there are three [`packages/domain/src/claim/r9-voting-persist.ts`]
- [x] [Review][Defer] The D5, D6 and F21 fixes act on new writes only: a claim already stuck stays stuck, with no backfill [`packages/domain/src/claim/last-refusal.ts`] — deferred, pre-existing

All five fixed 2026-12-27. `last-refusal.spec.ts` and `nominee-finding-approval.spec.ts` 38 of 38 on the story's own database; the new leg (in the second file) failed with the live-row filter removed from each of the two reads in turn. Typecheck of `domain` and `api` and lint of the changed files pass. ⛔ The full gate has not run: once, after chunk 3.

Chunk 2 of 3 (2026-12-27): the server read side (lists, case, people by name, gate, contracts, API and domain tests). All three layers ran; no way across a district or Pariwar boundary was found. Nothing for the Trustee Panel. Chunk 3 (admin app) is not yet reviewed.

- [x] [Review][Decision] How each panel member voted, and the counts, are sent to a reader who has not voted; only the page hides the choices. AC6 and DL16 speak of notes only [`claims.appeal.handlers.ts` `getCase`; `AppealCase.tsx` `Panel`] — **LEFT AS IS** (BigDev, 2026-12-27: *"1"*): the server holds back reasons only; hiding the choices is the page's courtesy, not a guard. Holding them back would stop a member who has not voted from closing the vote. The page's comment, which gives AC6 for the choices, is corrected with the patches.
- [x] [Review][Patch] A refusal by a caller with none of the three keys is audited under the Pariwar vote key; a District Admin of another district should be logged under the review key and the district, as before [`claims.appeal.routes.ts` `requireAnyAppealAccess`, `requireAppealList`]
- [x] [Review][Patch] A claim closed while its appeal was open shows no refusal, though the appeal was never won (AC5); the contract comment says `null` means it was won [`appeal-read.ts` `readRefusalUnderAppeal`]
- [x] [Review][Patch] The panel picker answers for any claim in the Pariwar, so who took part can be read on a claim with no step 2; answer only at step 2, and `no-store` on it and on the reviewer list [`claims.appeal.handlers.ts` `getEligiblePanel`, `getReviewers`]
- [x] [Review][Patch] A claim whose step ends between two pages can be listed twice, with a duplicate key [`AppealPage.tsx` `AppealList`]
- [x] [Review][Patch] Test gap: what the case offers. No leg fails if "switched off" is dropped from five of the six `may_*`; `may_close_vote`, `may_cancel_panel` and `own_vote_id` are never asserted over HTTP; the switched-off leg skips closing the vote and step 3 [`appeal-screen.spec.ts`]
- [x] [Review][Patch] Test gap: "late" on the decisions-by-person list (`sla_breached`, DL17) has no test [`appeal-list.spec.ts`]
- [x] [Review][Patch] Test gap: no leg fails if a "live rows only" filter is dropped from the list's panel and vote joins, or from the District Admin's refusal [`appeal-read.ts`; `appeal-list.spec.ts`]
- [x] [Review][Defer] The list reads every open appeal of the Pariwar on each request and filters in the server [`appeal-read.ts` `listAppealCasesForStaff`] — deferred, not a fault at today's volume

All seven fixed 2026-12-27. `appeal-list.spec.ts` 12 of 12, `appeal-screen.spec.ts` with `appeal.spec.ts` 41 of 41 (the story's own database), `appeal-page.test.tsx` 44 of 44. Thirteen guards were broken one at a time and each broken version failed its test: the five `may_*` under switched-off, the audit key order, the picker's step, the closed-claim branch, the panel and vote joins, the District Admin's superseded refusal (read in table order: with indexes on, the newest row is met first either way), the old "late" rule and the page's de-duplication. Typecheck and lint of `domain`, `contracts`, `api` and `admin`, the microcopy and human-actor gates pass. ⛔ The full gate has not run: once, after chunk 3.

Chunk 3 of 3 (2026-12-27): the admin app. All three layers ran. S1 to S35 are on the page word for word. No decision needed; nothing for the Trustee Panel.

- [x] [Review][Patch] Closing the case, or opening another, while an act is being sent loses its outcome: no success, no refusal, no S30, the final decision included [`AppealCase.tsx` `CaseActs`; `AppealPage.tsx`]
- [x] [Review][Patch] Offline, an act is held silently and sent when the connection returns, and the case shown meanwhile looks current with live forms [`hooks.ts` `useAppealAct`; `AppealCase.tsx` `stale`]
- [x] [Review][Patch] A success notice stays up beside a later failure or over another claim, and the same outcome twice is not announced (AC11; family 13 (d)) [`AppealPage.tsx`]
- [x] [Review][Patch] A 403 on the case (another district's appeal, by number or link) says "You do not have permission to do this", not S3 (AC1) [`AppealCase.tsx`]
- [x] [Review][Patch] Decisions by one person: "Try again" does nothing; the results stay under a newly chosen name; with a step chosen, the empty sentence says the person decided nothing at all [`AppealAuditLookup.tsx`]
- [x] [Review][Patch] The panel picker can send a ticked person who has since left the list [`AppealForms.tsx` `OpenPanelForm`]
- [x] [Review][Patch] `appeal.not_on_panel` and `appeal.panel_cancel_unauthorized` mean the page is old but do not read the case again (Task 7.5 excludes every 403) [`hooks.ts` `useAppealAct`]
- [x] [Review][Patch] A rate limit (429) reads "Check your answers and try again" [`words.ts` `appealErrorWords`]
- [x] [Review][Patch] The reason code `other` shows as the dropdown label "Other (specify)" [`words.ts` `refusalReasonWords`]
- [x] [Review][Patch] S24 (too few people) replaces the loading line without being announced [`AppealForms.tsx`]
- [x] [Review][Patch] "Reload the appeal" can be pressed again while it loads, and each press is an audited read [`AppealCase.tsx`]
- [x] [Review][Patch] Test legs that cannot fail: "as the later page has it" (added in chunk 2), the reconnect, the retry and the kept copy of the audited read, and "a region that was already there" [`appeal-page.test.tsx`]
- [x] [Review][Defer] Decisions by one person shows the newest 50 with no word that there are more [`appeal-read.ts`] — deferred, pre-existing
- [x] [Review][Defer] A vote, a close and a cancel name no panel: one cancelled and chosen again meanwhile takes the act [`contracts/src/claims/appeal.ts`] — deferred, pre-existing

All twelve fixed 2026-12-27 (BigDev: *"1"*, which also approves the two new staff sentences: "This person has decided nothing at that step here in the last 180 days." and "Too many requests just now. Wait a minute and try again."). `appeal-page.test.tsx` 56 of 56; 22 fixes and corrected checks broken one at a time, each broken version failed its test. ⚠ Patch 1 locks Close and the other appeals while an act is sending; the browser's Back button and the menu can still leave before the answer arrives.

**The full gate, after all three chunks** (`ci:local`, a fresh throwaway database): 43 of 44 jobs passed, integration tests and `a11y-axe` among them. `contracts-determinism` FAILED: `openapi/v1.yaml` had not been regenerated when Task 8.1 added the `claim_appeal` link kind. Regenerated (one line); that job then passed. ⛔ The whole gate was not run again after that line. ⚠ The browser walkthrough of Task 10 was made BEFORE the review's changes to the page and has not been repeated.

**The browser walkthrough, repeated after the review** (2026-12-27; BigDev: *"do it"*; headless Chromium on the story's 5466 database, appeals switched on; a throwaway launcher and script, both removed): two whole journeys on two claims, one with a mouse (the refusal stands) and one with the KEYBOARD ONLY, by Tab (reversed at step 3). In each: the refuser sees S14; a District Admin passes the appeal on; a panel is chosen by name, cancelled and chosen again; two votes; the vote closed with a code; the final decision with a code. Also seen: the Trustee worklist's button opens the claim; another district's District Admin gets S3; Close and the number box are locked while step 1 is being sent; a vote made offline is said to be unsure, never reaches the server, and the forms wait; decisions by one person drop the last person's results and name an empty step; switched off shows S4 and no form. 21 checks, all passed; one `authz.denied` line (the other district's, under the review key); no name or note in an audit line.
⚠ Found by it and FIXED: offline, S30 said the appeal "is shown again below as it stands now" over the old copy, with nothing saying so. While the reload waits for a connection the page now shows its own "could not be reloaded" sentence (test leg added; it fails without the change).

## Tests

- **Domain, live database.** AC14 through the real writers (6.39c's rule: legs that only append events hid a real fault): refuse, appeal, reverse, refuse again, once by the final vote and once by R9. The R9 leg needs a current membership check (`assertMembershipCheckedBeforeRefusal`): `lapse-exception.spec.ts` has the fixture. AC18 the same way, starting from an R9 refusal; its controls: an R9 refusal still under appeal keeps its session, and a claim never refused by R9 is routed as today. AC19: the existing legs "R9-APPROVED: routed again to the panel" and "voted, THEN routed, THEN R9-approved" (`nominee-finding-approval.spec.ts`) pass UNEDITED; a rendered card with and without `r9_approved`. Controls: a first refusal; a second open claim; a replay.
- **Domain, list.** Two districts, three steps, more hidden rows than one page, equal timestamps, a lapse appeal, another Pariwar's appeal, a member with no posting.
- **Late.** One second before and after N days, through the list, the case and the worklist, with the Pariwar's own days.
- **API.** An appeal a trustee allowed, refused and sent back: S33's flag, no facts, and in neither of DL7's reads; an ordinary appeal with a later lapse decision still shows its steps. The panel's notes: before voting, after voting, and after closing for somebody not on the panel; a pending visit still withholds them. Each role against each route; AC13 by counting `authz.denied` lines; AC5 for five kinds of refusal; AC6 with a pending visit and with a failed check, asserting the decrypt was not called; a step-up for one act does not open the other.
- **Admin.** A 403 for a code, a 400 and a broad invalidation read the case no second time. Every form through a rendered page with the client mocked, not the bare component: 6.16's component tests stayed green for five months while the page was unreachable. One test renders the real router at `/p/<id>/claim-appeals`. F5 (a), (b), (c) each get a test that fails on today's code.
- **Turn each guard off once and see the test fail,** at least: the event call in each writer, the "appeal spent" test, visibility before the limit, the trustee exclusion, took-part, the withheld check, the disposition rule, the form key, the trustee-decided rule, the closed-vote rule, each half of the R9 retirement (the session, the row), the R9-approved refusal. Say "proven red" only for those actually broken.
- Existing files to update: `appeal-controls.test.tsx`, `appeal-page.test.tsx`, `trustee-lite.test.tsx`, `signals.test.ts`, `trustee-lite.spec.ts`, `appeal.spec.ts` (API and domain), `suspicion-refusal-helpline-appeal.test.tsx`; and `packages/contracts/tests/claims-suspicion-refusal.test.ts`, whose sample case read lacks the new required fields (contracts tests are outside `tsc`, so it fails only when run).
- `env -u DATABASE_URL` before any unscoped test run. Check the machine's load first; one heavy run at a time.

## Dev Notes

**Do not**
- change `state.ts`, an event schema, `computeAppealOutcome`, a permission key, a role, or any guard in `appeal-persist.ts` / `appeal-panel-persist.ts`;
- stop, warn off or reorder anybody at steps 2 and 3 because they took part (counsel's);
- change a word the family reads, or add an event or notice to the family;
- write `pariwar_appeal_config` from production code;
- add a migration. If one seems needed, stop and ask.

**Traps**
- `claim_appeals.updated_at` is the moment the CURRENT step began (`OpenAppealCase.stageEnteredAt`). It moves, so a row can move between pages: a cursor by position would skip rows, a keyset does not.
- After a panel vote closes without reversing, the same person may at once be offered the final decision. The form must be a new, empty one (AC8), and S30 matters most here.
- `holdsAppealFinal` and `assertPanelAuthorized` read `role_grants` under the Pariwar's row-level security; the picker must run in the same scope transaction. A Super Admin counts only with a grant row in this Pariwar.
- An error in a read inside a scope transaction aborts all of it: wrap decision-support reads in `underSavepoint`, as `getHelplineAppealClaims` does.
- The appeal routes are not in the OpenAPI file (nor were 6.16's). Leave that as it is; the new list still takes a bounded `limit`.
- `AdminAppealCaseResponse` is `.strict()`: a fixture missing a new field fails at run time, and contracts tests are outside `tsc`.

**Files**

| Change | Files |
|---|---|
| New | `packages/domain/src/claim/{last-refusal,appeal-work}.ts` · `apps/admin/src/routes/ClaimAppealsRoute.tsx` · the split forms in `apps/admin/src/modules/claim-appeal/` · tests |
| Domain | `claim/{appeal-read,appeal-eligibility,membership-check-read,state-trustee-decision-persist,r9-voting-persist,correction-closure,cycle-freeze-read,index}.ts` · `trustee-lite/{signals,types}.ts` |
| Contracts | `claims/{appeal,cycle-freeze,index}.ts` · `trustee-lite/dto.ts` |
| API | `modules/claims/claims.appeal.{handlers,routes}.ts` · `modules/claims/{claims.cycle-freeze,claims.r9-voting,claims.lapse-exception}.handlers.ts` · `modules/rbac/index.ts` · `modules/trustee-lite/handlers.ts` · `audit/audit-sink.ts` |
| Admin | `router.tsx` · `routes/RootLayout.tsx` · `api/{client,hooks}.ts` · `modules/claim-appeal/*` · `modules/trustee-lite/crossLinks.ts` · `modules/cycle-freeze/{CycleFreezePage,PendingCaseCard}.tsx` |
| Gate, docs | `scripts/claim-adjudication-human-actor-invariant/check.ts` · `docs/appeal-procedural-fairness/README.md` · the roster · `deferred-work.md` |

**Must keep working:** the family's own appeal routes and the helpline's filing; the trustees' lapse page, which shares `applyAppealStage1Outcome` and the switch; a reversal closing the other claims of a death (`heldClaimsAuditContext`); the finalize replay.

**No library is added or upgraded,** so no version research was needed: React, TanStack Router and Query, Fastify, Zod and Drizzle are used exactly as in 6.39c.

### Left open: the rest of the journey, as one list for BigDev

Found by walking an appeal from the family's request to its answer. None is built here, except where it says so. Answered by BigDev 2026-12-27 (`-680`).

| # | What | Answer |
|---|---|---|
| 1 | Admin step-up codes are only logged, never delivered (R4) | A condition for `cleared` (DL14) |
| 2 | Nothing tells staff that an appeal has arrived | Later: `6.16a-D1` |
| 3 | Nobody messages the family with the outcome; one that asked through the helpline may never see it | Row `6-42`, before `cleared` |
| 4 | The family cannot say why it appeals, or send a new paper. A reviewer can choose "New evidence presented" with nothing presented | Row `6-43`; its date is BigDev's |
| 5 | A Pariwar Admin deciding steps 2 and 3 cannot open the claim's papers | Later: `6.16a-D2` |
| 6 | A district with one District Admin can almost never do step 1 (F6) | A condition for `cleared` (DL14) |
| 7 | No production code can set `cleared` | `6.16a-D3`, with counsel's answer |
| 8 | The R9 panel is still chosen by typed ids | Later: `6.16a-D4` |
| 9 | A claim R9 APPROVED and sent to R9 again is stuck for good (F21) | Built here: DL19 |
| 10 | If every member of a panel loses their access, nobody can vote, close or cancel | Later: `6.16a-D5` |

### References

- `.decision-log.md` `-680`; `-662` (with its dated lines), `-656` items 4, 11, 14, `-654` item 3, `-655`, `-665`
- `deferred-work.md` `6.39c-D4`, `-D5`, `-D6`, `-D7`, `6.39c-CR-W1`; the item "ADMIN step-up OTP-over-SMS" (deferral R4); in code, `adminStepUpDelivery` in `apps/api/src/deps.ts`
- `docs/appeal-procedural-fairness/README.md` §1, §3, §4; roster Row 59 (h)
- `epics.md` Stories 6.16 and 6.16a; PRD FR-43A (its public-display bullet fell away with `-656` item 11)
- Models: `apps/admin/src/modules/lapse-exceptions/`, `apps/admin/src/modules/workplaces/StepUpPanel.tsx`, `apps/admin/src/modules/pool-fixed-amount/FixedAmountPage.tsx`, `packages/domain/src/pool/fixed-amount-panel.ts`, `packages/domain/src/claim/read.ts` (`listOpenFraudInvestigations`), `apps/api/src/modules/claims/hidden-reader-notes.ts`
- Story 6.16 (its Review Findings) and Story 6.39c (tasks 4 and 5, and `6.39c-D1` to `-D8`)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), Claude Code, `bmad-dev-story`, 2026-12-27.

### Debug Log References

- Database: a container of this story's own on port 5466 (`twt-616a-pg`), used for nothing else. The development database (5432) was not used.
- Guards broken once, each seen to fail a test: 9 in Task 1, 12 in the lists and reads, 9 in the API, 17 on the page. On the page three first passed unnoticed (the form key by step, the case keyed by claim, S30); two tests were made stronger, and the S30 rule, which was written in two places, is now one.
- The first closing run failed on one type error in `appeal-list.spec.ts` (a test extended after the last typecheck); fixed, and everything run again.
- Closing runs on `d598c5ed1`, all green: `turbo typecheck lint test build` 85 of 85 jobs; every database suite of domain (437 files, 5971 tests) and of the API (215 files, 3133 tests) on port 5466, none skipped. Twelve root gates, `microcopy` and `claim-adjudication-human-actor` among them, are green on it too.

### Completion Notes List

- 2026-12-27 - Ultimate context engine analysis completed - comprehensive developer guide created.
- 2026-12-27 - Validated against the code by a second pass (no tests run); 15 findings, all applied.
- 2026-12-27 - BUILT, Tasks 1 to 11. No migration, no new permission key, no new dependency.
- The browser pass (AC16), headless Chromium on the 5466 database, appeals switched on: two whole journeys, one with a mouse (the refusal stands) and one with the KEYBOARD ONLY (reversed at step 3). In each: the refuser sees S14; a District Admin passes the appeal on; a panel is chosen by name, cancelled and chosen again; two votes; the vote closed with a code; the final decision with a code. The Trustee worklist's button opens the right claim. 71 checks, all passed; no `authz.denied` line, and no name or note in an audit line. The launcher was deleted.
- Choices made while building:
  - "Waiting for you" does not change when appeals are switched off; what a person MAY do does (every `may_*` is false).
  - `viewer.barred_from_review` is true only for somebody who holds the review key and took part.
  - `viewer.display` lets S15 stand beside the final decision, with the name.
  - Added while building the page: `viewer.own_vote_id` (a vote changed to the SAME choice must still start an empty form, AC8) and `may_read_decisions` on the list (asking for the deciders' names without the key would write a denial line, AC13).
  - When an R9-approved claim waits for the commit, its reason and rationale boxes go together with "Route to R9" (DL19).
  - A note that cannot be decrypted shows the sentinel the other pages show.
  - A code with no words of its own reads "Another reason", never the code.
- Seen and left alone: the amber box has no colour, because the admin theme has no `status-warn` colours (`6.22c-D2`, older).
- BigDev read the eight main refusal sentences and approved them (*"fine"*, 2026-12-27; the dated line on `2026-12-27-680`). The page's other own sentences and labels, marked "OWN" in `apps/admin/src/modules/claim-appeal/i18n-en.ts`, were pointed to, not listed one by one; no change was asked for. S1 to S35 are word for word as approved.

### File List

- `.decision-log.md` (changed)
- `_bmad-output/implementation-artifacts/6-16a-claim-appeal-screen-staff-can-use.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md` (changed)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (changed)
- `_bmad-output/planning-artifacts/epics.md` (changed)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-6-41-helpline-words-for-a-refused-claim.md` (changed)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-6-42-6-43-answer-and-review.md` (new)
- `apps/admin/src/api/client.ts` (changed)
- `apps/admin/src/api/hooks.ts` (changed)
- `apps/admin/src/modules/claim-appeal/AppealAuditLookup.tsx` (changed)
- `apps/admin/src/modules/claim-appeal/AppealCase.tsx` (new)
- `apps/admin/src/modules/claim-appeal/AppealForms.tsx` (new)
- `apps/admin/src/modules/claim-appeal/AppealPage.tsx` (changed)
- `apps/admin/src/modules/claim-appeal/AppealStageControls.tsx` (deleted)
- `apps/admin/src/modules/claim-appeal/i18n-en.ts` (changed)
- `apps/admin/src/modules/claim-appeal/index.ts` (changed)
- `apps/admin/src/modules/claim-appeal/words.ts` (new)
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx` (changed)
- `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx` (changed)
- `apps/admin/src/modules/trustee-lite/crossLinks.ts` (changed)
- `apps/admin/src/router.tsx` (changed)
- `apps/admin/src/routes/ClaimAppealsRoute.tsx` (new)
- `apps/admin/src/routes/RootLayout.tsx` (changed)
- `apps/admin/tests/appeal-controls.test.tsx` (deleted)
- `apps/admin/tests/appeal-page.test.tsx` (changed)
- `apps/admin/tests/cycle-freeze-page.test.tsx` (changed)
- `apps/admin/tests/finally-approved-elsewhere.test.tsx` (changed)
- `apps/admin/tests/later-approval-warnings.test.tsx` (changed)
- `apps/admin/tests/pending-case-card-return.test.tsx` (changed)
- `apps/admin/tests/suspicion-refusal-helpline-appeal.test.tsx` (changed)
- `apps/admin/tests/trustee-lite.test.tsx` (changed)
- `apps/api/src/audit/audit-sink.ts` (changed)
- `apps/api/src/modules/claims/claims.appeal.handlers.ts` (changed)
- `apps/api/src/modules/claims/claims.appeal.routes.ts` (changed)
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts` (changed)
- `apps/api/src/modules/claims/claims.lapse-exception.handlers.ts` (changed)
- `apps/api/src/modules/claims/claims.r9-voting.handlers.ts` (changed)
- `apps/api/src/modules/claims/list-cursor.ts` (new)
- `apps/api/src/modules/rbac/index.ts` (changed)
- `apps/api/src/modules/trustee-lite/handlers.ts` (changed)
- `apps/api/tests/integration/claims/appeal-screen.spec.ts` (new)
- `openapi/v1.yaml` (changed)
- `docs/appeal-procedural-fairness/README.md` (changed)
- `docs/launch-gate-inventory/inventory-roster.md` (changed)
- `packages/contracts/src/claims/appeal.ts` (changed)
- `packages/contracts/src/claims/cycle-freeze.ts` (changed)
- `packages/contracts/src/trustee-lite/dto.ts` (changed)
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts` (changed)
- `packages/contracts/tests/claims-appeal.test.ts` (changed)
- `packages/contracts/tests/claims-suspicion-refusal.test.ts` (changed)
- `packages/contracts/tests/nominee-name-check-vocabulary-lockstep.test.ts` (changed)
- `packages/domain/src/claim/appeal-eligibility.ts` (changed)
- `packages/domain/src/claim/appeal-read.ts` (changed)
- `packages/domain/src/claim/appeal-work.ts` (new)
- `packages/domain/src/claim/correction-closure.ts` (changed)
- `packages/domain/src/claim/cycle-freeze-read.ts` (changed)
- `packages/domain/src/claim/index.ts` (changed)
- `packages/domain/src/claim/last-refusal.ts` (new)
- `packages/domain/src/claim/membership-check-read.ts` (changed)
- `packages/domain/src/claim/r9-voting-persist.ts` (changed)
- `packages/domain/src/claim/state-trustee-decision-persist.ts` (changed)
- `packages/domain/src/trustee-lite/signals.ts` (changed)
- `packages/domain/src/trustee-lite/types.ts` (changed)
- `packages/domain/tests/claim/appeal-work.test.ts` (new)
- `packages/domain/tests/integration/claim/appeal-list.spec.ts` (new)
- `packages/domain/tests/integration/claim/last-refusal.spec.ts` (new)
- `packages/domain/tests/integration/claim/nominee-finding-approval.spec.ts` (changed)
- `packages/domain/tests/trustee-lite/signals.test.ts` (changed)
- `scripts/claim-adjudication-human-actor-invariant/check.ts` (changed)

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-27 | v1.0 | Created by `bmad-create-story 6.16a`. DL1-DL14 and the staff words proposed, not answered. Not validated. |
| 2026-12-27 | v1.1 | Validated: 15 findings, all applied (BigDev: "all"). F6 corrected (the bar covers everybody who decided or voted, not only who refused); F17-F20 and DL15-DL17 added; DL14 gains a second reviewer per district and `6.39c-D6`; S12, S14, S15, S18, S20, S24, S27, S29 reworded, S31-S34 new; AC5-AC7, AC14, AC15, AC17 and their tasks. DL1-DL17 still await BigDev at Task 0.2. |
| 2026-12-27 | v1.2 | BigDev answered everything as suggested (`2026-12-27-680`). `6.39c-D6` moved into this story (DL18, AC18, Task 1.4); rows `6-42` and `6-43` minted; F21 found while tracing it and left open. |
| 2026-12-27 | v1.3 | F21 is fixed here (BigDev: "yes"; dated line on `-680`): DL19, AC19, Task 1.5. S35 approved the same day. `origin/main` moved to `325fe5afd` (Story 7.17's records): Task 0.1 rebases. |
| 2026-12-27 | v1.4 | REBASED onto `89b0e0fbd`; conflicts in the three records files only; `baseline_commit` re-pinned. Task 0.1 done. Commit map: `1725b36d8` -> `51dcf6ba9`, `fff8a2bcf` -> `2943a7bd3`, `cd975d4b5` -> `109f93fff`, `79a0d9672` -> `893c884fd`, `4d60fb903` -> `1ef3bc740`, `b60b05fea` -> `9ff085820`, `5702902f5` -> `e46e7bf3d`, `301ac497a` -> `d7de4d70f`, `9a4f5ecd2` -> `ee30bf85c`, `60a7119c9` -> `aa2f79e42`, `85b9cc8ce` -> `6d85f5622`, `688769311` -> `a4515c758`, `4f1fdf8de` -> `bc09c7b50`. |
| 2026-12-27 | v1.5 | BUILT by `bmad-dev-story`: Tasks 1 to 11, AC1 to AC19; row -> `review`. Not pushed. |
| 2026-12-27 | v1.6 | Code review (`bmad-code-review`, three chunks, three layers each): 1 decision (votes stay as they are), 24 patches applied, 4 deferred (`6.16a-CR-W1..W4`), 31 dismissed. Full gate: 43 of 44, the stale `openapi/v1.yaml` regenerated. Row stays `review`; `done` on landing. |
| 2026-12-27 | v1.7 | Browser walkthrough repeated after the code review, 21 of 21; the offline message it found wrong is fixed. |
| 2026-12-27 | v1.8 | LANDED on `main` by fast-forward: PR #430, `89b0e0fbd..0a93a8b29`, 34 commits, SHAs unchanged (`scripts/land.sh 430`). PR run `52107947446` 52/52 on the tip; `main`'s run `52109577145` 52/52 on attempt 1. Before it, run `52104523031` on `56e63cf5b` was red twice on one Story 3.14 timing test, fixed in the tip commit. Row -> `done`. |
