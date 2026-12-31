---
baseline_commit: 106c281e8
---
# Story 6.43: A Family Can Say Why It Asks for a Review, and Send a Paper

Status: done

<!-- v1.0 - 2026-12-30 by bmad-create-story. Worktree `.claude/worktrees/6-43-family-says-why`, branch `story/6-43-family-says-why-it-appeals-and-can-send-a-paper`
(its upstream is origin/main: push with an explicit refspec), on `main` = `106c281e8` (7.16 and row 13-10 have landed). Read from the code; NO tests were run. DL1-DL23 are APPROVED (`2026-12-30-734`, `-735`).
v1.1 - 2026-12-30 by bmad-create-story validate: one pass, reading only.
v1.2 - 2026-12-30: BigDev changed DL6, DL10, DL16 and DL18. 
v1.3 - 2026-12-30: everything approved, the Hindi read (`-734`); the Panel note WRITTEN, ⛔ sent; the staff email is row `6-47`. Task 0.2 to 0.4 are done.
v1.4 - 2026-12-30: DL22 added (`-735`): whoever decides anew sees the earlier refusal and what the review decided. 
v1.5 - 2026-12-30: DL22 widened: the next voter also reads a Panel member's written reasons and proof note; S28 approved (`-735`, dated line).
v1.6 - 2026-12-30: DL23, the pages say whether an inspector has visited (`-735`, dated line 2); Q6 added to the Panel note.
v1.7 - 2026-12-30: the Panel's ruling is in (`-737`, read with `-738`): a Super Admin may take a paper, an Aadhaar number is darkened, the lapse trustee reads. ⛔ Panel question open. The visit is row `6-49`.

NUMBERS (read 2026-12-30 over every local branch and worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: `-734`, `-735`, `-737` and `-738` are this story's. `main` ends at `-733`; 7.22 holds `-730`, 13.9a `-732`.
  - Migrations: `main` ends at `0271`; `0272` is on the 7.22 branch. This story needs ONE: `0273`, with a `_journal.json` `when` later than 0272's.
  - Permission keys: none added. DLT templates: none.
  - Ledger: this file's creation is `2026-12-30ae`, its validation `2026-12-30af`, BigDev's changes `2026-12-30aj`, the approval and the note `2026-12-30ak`, DL22 `2026-12-30am`, `2026-12-30an`, DL23 `2026-12-30ao`, the note sent `2026-12-30aq`, the ruling `2026-12-30ar`, built into the story `2026-12-30as`, the last words approved `2026-12-30at`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key,
never by line number. Line numbers into code rot too: re-locate by function name. -->

## Story

As **a family that asks for a refused request to be looked at again**,
I want **to say why, and to send a paper that may help**,
so that **the people who look again have something new to look at.**

**In short.** While its review is open, a family may write a few words or send a paper in the app, tell the helpline, who writes it down once the person who made the request has read back a code, or give the paper itself to a District Admin.
None of it is required. Only the people who decide the review, and those who vote on the request after it, can open it. Those later voters also see, for the first time, why the claim was refused and what the review decided.

**The question this story had to settle first** (`-699`, *Not covered*): who takes a paper when the District Admin is the one who refused? **Answer: a District Admin of the same district who did ⛔ refuse
it.** One who approved it, or decided nothing, may take the paper. That fits both answers of the Panel, so it does ⛔ go back to them. Where every District Admin of the district refused, the Super Admin who does the review may take it (`-737` Q2 B).

⛔ **Not changed:** who decides each step, how votes are counted, how a review is asked for (one press, no words needed), any claim state or event, any approved line.

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-28-699` item 3 (Q3 A) | *"**Yes, if it wants to,** in its own words, in the app or told to the helpline, who writes it down. Leaving it empty changes nothing."* | Trustee-ratified |
| ⭐ `-699` item 4 (Q4 A) | *"**Yes:** a photo or a file in the app, or the paper itself to the District Admin."* Cost: *"… We must keep them safely, and settle with our lawyer for how long."* | Trustee-ratified |
| ⭐ `-699` item 5 (Q5 A) | *"**Only the people who decide the review,** and those who vote on the request after it."* Cost: *"The person who first refused does not see what was said about the refusal."* | Trustee-ratified |
| `-699`, told and not changed (⛔ a ratification) | *"the family may add to its words or papers until its review is finished"* | told |
| `-699`, *Not covered* | *"The helpline operator who writes down what the family says hears it. Q3 A allows that; Q5 A gives the operator ⛔ later reading of it."* | recorded there |
| ⭐ `2026-12-30-737` Q1 A · Q2 B · Q4 A · Q5 A | The first refuser does ⛔ read it, also when they decide or vote · *"**Also the Super Admin who does that review.**"* · *"**Only the person who made the request, after a code to their phone.** Once we hold one, the operator also asks for their full PAN or the last 4 digits of Aadhaar."* · the Panel member who looks at a lapse after a spent review: *"**Yes,** unless you refused the request yourself."* | Trustee-ratified |
| ⭐ `-737` Q3 B, amended | *"A paper showing full Aadhaar will have first 8 digits darkened and then accepted. No additional work for family."* | Trustee-ratified |
| `-737` Q6 with `-738` items 1, 2 | The reviewers may send an inspector before a final no: row `6-49`, ⛔ this story | Trustee-ratified; its meaning as BigDev answered |
| `2026-12-26-656` item 4 | An appeal about a lapsed membership: *"One trustee, for all of it"*. The note (E1) counts that trustee as one of *"the people who decide the review"* | Trustee-ratified / note |
| `2026-12-27-680` item 5 | This row; its date is BigDev's; ⛔ a condition for switching appeals on | author-commit |
| `docs/appeal-procedural-fairness/README.md` §3 condition 4, §4 item 1 | Each district needs a second person for step 1. Whether steps 2 and 3 also exclude somebody who took part is counsel's open question | open |

Note file: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-6-42-6-43-answer-and-review.md`.

### The words

**Ruled, byte for byte** (new keys in `packages/i18n/locales/{en,hi}/claim.json`):

| Key | English | Hindi |
|---|---|---|
| `appeal.tell_why` | If you wish, tell us why you think this was a mistake. You do not have to. | यदि आप चाहें, तो हमें बताएँ कि आपको ऐसा क्यों लगता है कि यह भूल थी। यह बताना ज़रूरी नहीं है। |
| `appeal.send_paper` | If you have a paper that may help, you can send it here. Please do not send an Aadhaar card. | यदि आपके पास कोई ऐसा कागज़ है जिससे मदद मिल सकती है, तो आप उसे यहाँ भेज सकते हैं। कृपया आधार कार्ड न भेजें। |

**Ours, APPROVED** (`-734` item 13; labels and outcomes that promise nothing; the Hindi read by BigDev):

| Key | English | Hindi |
|---|---|---|
| `appeal.words_send` | Send | भेजें |
| `appeal.words_limit` | Up to {max} characters. | अधिकतम {max} अक्षर। |
| `appeal.words_received` | We have received what you wrote. | आपने जो लिखा है, वह हमें मिल गया है। |
| `appeal.paper_received` | We have received the paper. | कागज़ हमें मिल गया है। |
| `appeal.last_sent` | You last sent something on {date}. | आपने पिछली बार {date} को कुछ भेजा था। |
| `appeal.add_failed` | This did not go through. Please try again, or call us. | यह नहीं भेजा जा सका। कृपया फिर से कोशिश करें, या हमें कॉल करें। |
| `appeal.paper_not_readable` | We could not open this file. Please send a photo or a PDF. | हम यह फ़ाइल नहीं खोल सके। कृपया फ़ोटो या PDF भेजें। |
| `appeal.paper_too_large` | This file is too large. Please send a smaller one. | यह फ़ाइल बहुत बड़ी है। कृपया छोटी फ़ाइल भेजें। |
| `appeal.add_full` | We cannot take more here. If there is more to tell us, please call us. | यहाँ इससे अधिक नहीं भेजा जा सकता। यदि कुछ और बताना हो, तो कृपया हमें कॉल करें। |

Reused as they are: `document.pick_photo`, `document.pick_file`, `document.uploading`, `document.permission_needed`.

## Policy meaning (AI-10-1)

This story introduces and changes **no** predicate that gates a member's or a family's access to a benefit. A review is asked for, decided and voted on under the same rules as today, whether or not anything was sent.
One new refusal (DL12) can only delay a **final no** until the family's words have been opened; it never delays a yes.
In the family's words: *"If I ask for a review I may say why and send a paper, but I do not have to, and only the people who decide will read it."* ⛔ Checked against the Niyamavali: there is no benefit condition to check.

## What is true today (read on `b527b6ad2`; 7.16, landed since, changes none of it; ⛔ run)

**The review**
- **F1** `initiateAppeal` takes no words: `InitiateAppealRequest = z.object({}).strict()`. The family's route needs only the session on the dead member's account; the helpline's needs `claim.file`. Asking is ⛔ blocked while appeals are switched off.
- **F2** `claim_appeals` has one row per claim, ever. A review is finished when `status` leaves `open`: `reversed`, `upheld_final`, or `closed` (`endLiveProcesses`). Moving from step to step changes only `current_stage`.
- **F3** Step 1 is `claim.appeal_review` at the dead member's district (District Admins). Steps 2 and 3 are `claim.appeal_vote` / `claim.appeal_final` at the Pariwar (Pariwar Admins). A lapse is `claim.decide_lapse_exception` plus a `trustee_panel` grant. A Super Admin holds every key.

**Who could read**
- **F4** ⭐ **A permission key cannot carry Q5 A.** `GET …/admin/claims/:id/appeal` opens for anybody with ONE of the three appeal keys, at any step, also after the end, and also for somebody who refused the claim. "Took part" stops a person from **deciding** step 1; it stops nobody from **reading**.
- **F5** ⭐ **The person who first refused can decide and vote again.** A Pariwar Admin who refused at the final vote may sit on the step 2 panel, make the step 3 decision, and vote again after a won review: `voteOnFrozenClaim` and the R9 writers never compare the voter with an earlier decider. So Q5's rule and its cost line meet in one person; the Panel settled it (`-737` Q1 A: they do ⛔ read).
- **F6** `isOriginalDecider` is wider than "refused": it also counts people who approved, routed or returned the claim, and after a won review it counts the NEW voter too. Used as a reading rule it would lock a voter out after voting; used to choose who takes a paper in, it would bar the District Admin who APPROVED the claim, whom Q4 A allows. A district usually has one District Admin, who has already decided the claim (appeal README §3 condition 4).
- **F6a** A changed R9 vote leaves its first version behind: `castR9Vote` supersedes the old row and names it in `supersedes_vote_id`. A "deny" row can belong to somebody who in the end voted yes.
- **F7** After a won review the claim is `reversed` and is decided on two pages that never mention the review: Cycle freeze (`voteOnFrozenClaim`, `cycle.freeze`) and R9 (`castR9Vote`, `claim.r9_vote`, panel members). An approval can be undone later (`undoFinalApproval`), which puts the claim back to a vote as `verifier_approved`.
- **F8** The District Admin's claim page and its documents are open to `claim.verify`: every District Admin and verifier of the district, the refuser included. ⇒ ⛔ Put anything of this story there.

**Papers**
- **F9** `claim_documents` cannot hold them: one row per type, a new upload replaces the old, and it needs OCR facts. **The model is `claim_succession_proofs`** (6.22c, migration `0256`; `postPaper` / `getPaper` in `claims.succession.handlers.ts`): append-only, one row per file, the storage key encrypted, a client-made id so a retry is safe, one 120-second link per opening, each opening recorded.
- **F10** Claim uploads trust the file type the phone states, and keep a photo's hidden location. `stripPhotoMetadata` (`apps/api/src/lib/photo-metadata.ts`) checks the real bytes and strips them, for JPEG and PNG. Nothing checks a PDF.
- **F11** No page lets a District Admin take in a family's paper. Several District Admins can hold one district; `resolveShepherdCandidates` lists them, but only those with a phone number.
- **F12** The Aadhaar Act bars the Trust from storing an Aadhaar number (s. 8A(4)(b); our reading). Story 3.16 has a "destroy this photo" act for that; claim papers have none.
- **F13** Erasure (`anonymizeMember`) never runs on a death that has a claim. So papers and words are kept with ⛔ end until counsel says for how long, as roster Row 80 (d) already records for succession papers.
- **F14** The app's document upload asks for a code sent to the nominee (`claim_handover`). Asking for a review does not.
- **F15** ⭐ **The app opens a claim only on a phone where an app filing created or joined it** (`2026-12-15-593` Q1 A; `getFiledClaimCaseId`). *"Other helpline-filed claims remain reachable by phone only."* `claims.intake_channels` holds `member_app` exactly when an app filing created or joined the claim.
- **F16** The appeal lists show claim numbers and no names. An appeal a trustee decides is on ⛔ list a District Admin sees, and its page shows them ⛔ name; it opens by claim number only.
- **F17** Some closures hold the claim row and ⛔ the appeal key (`closeClaimIfDeathPaid` in self-mode).
- **F18** 6.41's code (`helpline-caller-code.ts`): sent to the claimant on file (`readClaimantOnFile`), valid 5 minutes, one use, five sends and five tries in 15 minutes. Its text names no purpose (*"the code for your call with our helpline"*), so it serves here unchanged. It goes to nobody where there is no claimant on file, no usable number, or a claimant found to have taken part or ⛔ yet cleared. Its route for a reason also refuses every refusal on suspicion, whose reviews are asked for ONLY through the helpline. DLT templates 31 and 32 are ⛔ registered yet (roster Row 60).
- **F19** The Trust holds ⛔ claimant's PAN or Aadhaar digits. They come with row `6-22e`, which counsel gates; the question about checking a caller with them was sent on 2026-12-30 and is not answered (`-698`; `deferred-work.md` `6.41-D1`).
- **F20** ⚠ **After a won review the refusal cannot be read.** `readRefusalUnderAppeal` answers `null` once the claim is ⛔ refused any more, and it reads LIVE rows only, while the next vote (`retireVoteAfterReversal`) and `undoFinalApproval` supersede them. The review's own steps (`listAppealDecisions`) can still be read.
- **F21** `pariwar_admin` holds `cycle.freeze`, `claim.r9_vote` and the two later appeal keys, so a later voter can already open the appeal page, by claim number; nothing sends them there. `trustee_panel` holds ⛔ appeal key. An appeal a trustee decided shows S33 and nothing else (6.16a DL15).
- **F22** A claim can be refused with ⛔ visit: every approval waits for a complete one, *"a refusal still never waits for it"* (`2026-10-06-285`, Trustee-ratified). A visit cannot be written while a review is open (`CLAIM_REVIEW_WINDOW_STATES`), and the appeal page says nothing about one. "Visited" is defined once, inside `groundInspectionApprovalState`: a completed own visit that is ⛔ a `certificate_check`, or one inherited from a refused claim.

## Who may read (the one definition; AC4 to AC7)

One pure function in the domain answers for every page. The reader may open the family's words and papers **now** when a row holds:

| Where the claim is | Who |
|---|---|
| Review open, step 1, not a trustee's | holds `claim.appeal_review` at the member's district AND took no part (`isOriginalDecider` is false): the people who can do step 1 |
| Review open, step 2 | a member of the live panel who holds `claim.appeal_vote` |
| Review open, step 3 | holds `claim.appeal_final` |
| Review open, a trustee decides it (`trusteeDecidesAppeal`) | a trustee who may decide it (`lapseCaseViewerStanding` answers `may_decide`). ⛔ The three rows above |
| Review won (`status = 'reversed'`), claim waiting for the final vote (`TRUSTEE_VOTABLE_STATES`, ⛔ routed to R9) | holds `cycle.freeze` |
| Review won, a live R9 session with no result | a member of that session's panel |
| Review won, a trustee looks at a lapse (`readLapseCase` answers `way: 'after_appeal'`) | a trustee who may decide it (`lapseCaseViewerStanding` answers `may_decide`), beside the voters of the two rows above |

**And in every row:** the person did not refuse this claim before the review was asked for (`refusedBefore`; `-737` Q1 A), and, while the review is open, appeals are switched on in the Pariwar.
**Otherwise nobody reads:** not before, not after the last answer, not the helpline, not a verifier, not a District Admin who only took the paper in.

`refusedBefore(claim, actor)`: before `claim_appeals.created_at`, that person
- wrote a `claim_verifier_decisions` or `claim_state_trustee_decisions` row with `outcome = 'denied'` (any phase, superseded or not); or
- sat in an R9 session that ended `denied` (`finalized_at` before the review; superseded or not) and their LAST vote in it was `deny`: a vote whose id ⛔ other row names in `supersedes_vote_id` (F6a). A cancelled session refused nothing.

Compare ids with `isSameActorId`. The same function answers who may take a paper in (DL7).

**A reader whose own ground visit on the claim is pending** still reads what the family sent (DL21): `hidden-reader-notes.ts` withholds STAFF notes, and these are the family's own words.

## Build decisions: APPROVED (`2026-12-30-734`; all are the author's)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | ⭐ **Asking stays one press. The two boxes appear after it,** on the same card, for as long as the review is open | One place for "say why", "send a paper" and "add more later"; a problem with the words can never stop the request. Cost: a family learns only after pressing that it may explain; one that leaves at once sees the boxes on its next visit. A family whose claim the app does not open (F15) has the helpline and the District Admin only |
| DL2 | **Two new tables,** `claim_appeal_statements` and `claim_appeal_papers`, copied from `claim_succession_proofs`. Nothing is edited or replaced; more is added beside it | F9. Cost: a family cannot take back or correct what it sent, only add |
| DL3 | **Up to 2,000 characters a time; 10 texts and 10 papers from the app, and 10 each from staff, per review.** JPEG, PNG or PDF, up to 10 MB | Room for a story, and a stop against flooding. Cost: someone may hit it; the line sends them to the helpline, whose count is separate |
| DL4 | ⛔ **No code (OTP) in the app** for either | The request itself needs none (F14), and nothing sent here changes a decision by itself. Cost: whoever holds the member's phone can write. The page therefore says "from the app", ⛔ "from the claimant" |
| DL5 | **The app never shows the words or papers back,** only that something was sent and when | A shared family phone. Cost: they cannot check what they wrote |
| DL6 | ⭐ **The helpline writes it down only for the person who made the request, after a code to their phone** (F18), asked for at the end, when the words have been read back. **Once row `6-22e` holds a number, the operator also asks for the full PAN or the last 4 digits of Aadhaar,** the check of `-698` item 1. ⛔ An empty box for it today (F19). The operator can never open the words again | BigDev, 2026-12-30. A stranger cannot add words. Cost: a family whose number has changed, or whose claimant is not on file or not cleared, cannot tell us by phone, though it can still ASK for the review by phone. Nothing works here until the two texts are registered. The second check comes later, with `6-22e`. Narrower than `-699` Q3 A's words, and ratified: `-737` Q4 A |
| DL7 | ⭐ **A paper is taken in by a District Admin of the member's district who did ⛔ refuse the claim** (`refusedBefore` is false), at any step while the review is open. One who approved it may. **Where the district has a District Admin and every one of them refused, a Super Admin with a grant in the Pariwar who took no part in the claim (`isOriginalDecider` is false: they are who does step 1) may take it instead,** ⛔ on a lapse appeal, which a Panel member reviews. A district with ⛔ District Admin at all was ⛔ put to the Panel: S16. Whoever takes it photographs or scans it on the appeal page and gives the paper back | Q4 A and Q5 A together, and `-737` Q2 B. Cost: that person has seen the paper even if they never decide the review; Q4 A allows that, and they cannot open it later |
| DL8 | **The helpline, a barred District Admin and a Super Admin are shown the names** of those who can take it. The app is offered as a way only for a claim the app can open (F15) | The family must know where to go. ⛔ Names of who refused |
| DL9 | **One read, one rule, used by four pages** (Claim appeals, Lapse exceptions, Cycle freeze, R9). It opens only when pressed, and each opening is recorded | Four copies would drift. Cost: one more press |
| DL10 | ⭐ **Whoever may open the appeal but not read the words is told whether something was sent, and when** (S24 or S7, under S4). **Whoever refused the claim always sees the same sentence (S5),** sent or not | BigDev, 2026-12-30: staff should not be left guessing. Only the refuser must not learn that the family wrote about them. Cost: a colleague can still tell them |
| DL11 | **Reading ends with the last answer** | "Only the people who decide". Cost: if a decision is questioned later, in court for example, no page shows the words; an engineer must |
| DL12 | ⭐ **A final no is refused while the family has sent something the decider has not opened** (409 `appeal.family_unread`): step 3 "the refusal stands", and a trustee's "refused" on a lapse, on the open appeal and after a spent one. ⛔ For a yes, ⛔ for somebody who may not read | The family's only review must not end with its paper unread, including one that arrived a minute ago. "Opened" means the list, and each paper in it by its own link. Cost: one press for the list and one for each paper, and the server takes the page's word for which were opened. The final vote and R9 after a won review have ⛔ such a guard |
| DL13 | **Photos: check the real bytes and strip location** (`stripPhotoMetadata`). **PDF: must begin with `%PDF-`** | F10. Cost: a photo may show sideways, because the "which way up" mark goes too |
| DL14 | ⭐ **A full Aadhaar number on a paper is darkened, and the paper stays.** The first reader who opens it draws a box over the first 8 digits; the SERVER blacks those pixels out in a new copy, stores it, and deletes the original. The last 4 stay readable. The family is told nothing and does nothing. A PDF becomes pictures of its pages, so no text is left under the box | `-737` Q3, `-738` item 3. Cost: that person sees the number once and does it by hand; a wrong box hides something else for good, so the name and date stand under the paper; until somebody opens it, we hold the full number (counsel's question) |
| DL15 | **No virus scan,** as for every other claim paper today | Staff open files through a link, in a browser. Cost: known and shared with all claim uploads |
| DL16 | **The Panel member who looks at a lapse after a spent appeal (`way: 'after_appeal'`) sees what the family sent earlier,** unless they refused the claim | `-737` Q5 A. Cost accepted: one more person reads private words |
| DL17 | **Kept until counsel says how long.** Erasure covers both tables, as for succession papers. ⛔ In the member's data download (claims are not in it today) | F13 |
| DL18 | ⭐ **Staff are told: a mark, *"The family sent something on {date}"*,** on the appeal lists, the trustees' list, the final-vote card, the R9 case and the opened page. ⛔ For whoever refused the claim | BigDev, 2026-12-30. Cost: it is seen only by somebody who opens the page. **An email** needs its own table and job, and a new appeal sends none today either (`6.16a-D1`): row `6-47`, for both. ⛔ An email here |
| DL19 | ⭐ **Before a paper is taken in, the page shows the dead member's name,** and the helpline passes the claim number on | F16: a District Admin could otherwise add a paper to another family's claim. The name is shown on a trustee's appeal too, where 6.16a shows none; that District Admin already sees it on the claim's own page. Cost: one more recorded reading. A family that walks in without a number needs a call to the helpline first. A paper added to the wrong claim can ⛔ be taken back by staff; an engineer must |
| DL20 | **The boxes go when a trustee sends the membership check back,** though the app then still says a reviewer is looking (`being_reviewed_again`) | The review itself is finished then, and the claim waits for a new check. Cost: that family is told somebody is looking, and can add nothing; it can only call |
| DL21 | **A reader with a pending ground visit of their own reads what the family sent** | The rule that hides staff notes from them is about neighbours' answers. Cost: they may read the family's side before their visit, where they would hear it anyway |
| DL22 | ⭐ **Whoever decides anew sees both sides:** the earlier refusal (who, when, why, the note) and each step the review decided. The final-vote card and the R9 case say so and lead to the appeal page; the lapse page shows the refusal. For a review a Panel member decided, the next voter sees the refusal and the whole answer: what, by whom, when, the reason chosen, the written reasons, the note of the proof seen, and whether the family was asked | BigDev, 2026-12-30 (`-735`): *"new reviewers should be able to listen both party"*. Then: *"we need everything including staff note"*. Cost: the earlier "no" may influence the vote; a Panel member's reasons can hold private things, and more staff read them |
| DL23 | ⭐ **The appeal page and the lapse page say whether an inspector has visited, and when** (S29, S30) | BigDev, 2026-12-30 (`-735`). A final no can come with ⛔ visit (F22), and nobody deciding would know. Cost: small. Sending one before a final no is row `6-49` (`-737` Q6) |

### Staff sentences, APPROVED word for word (`-734` item 13; English)

| # | Where | Words |
|---|---|---|
| S1 | heading | What the family told us |
| S2 | before opening | The family may write to us or send papers during its review. Opening this is recorded. |
| S3 | button | Open what the family sent |
| S4 | may not read (every reason but S5, S6); S24 or S7 stands under it | What a family sends with its review is open only to the people who decide the review, and to those who vote on the request after it. |
| S5 | refused before (at every step, always the same) | You refused this claim before, so you cannot open what the family may have sent with its review. |
| S6 | switched off | This cannot be opened until appeals are switched on in this Pariwar. |
| S7 | nothing | The family has not sent anything. |
| S8 | an entry | Written in the app on {date} / Told by phone and written down by {name} on {date} |
| S9 | a paper | Sent from the app on {date} / Taken in by {name} on {date} |
| S10 | link | Open this paper / The link works for two minutes. |
| S11 | darkening (approved, `-738`) | This paper shows a full Aadhaar number / Draw a box over the first 8 digits. Leave the last 4. / Darken it for good? The first copy is deleted and cannot be brought back. / An Aadhaar number on this paper was darkened by {name} on {date}. |
| S12 | the original not yet deleted (approved, `-738`) | The first copy could not be deleted yet. Press again. |
| S13 | DL12 | The family has sent something you have not opened. Open it, and each paper in it, before you give a final no. |
| S14 | taking a paper in (the Aadhaar sentence approved, `-738`) | Take in a paper from the family / Take a photo or choose a file, then give the paper back. If it shows an Aadhaar number, cover the first 8 digits first. You cannot open it here afterwards unless you decide this review. |
| S15 | barred from taking it | You refused this claim before, so you cannot take this paper. It can be given to: {names}. |
| S16 | nobody can | No District Admin of this district can take this paper. **Then, app can open the claim:** The family can send it in the app, on the phone where the request was made. **Else:** This request was not made in the app, so the family cannot send it there either. |
| S17 | helpline | Read this to the caller, write down what they say, and read it back to them before you save. You cannot open it again. |
| S18 | helpline, papers | **App can open the claim:** A paper can be sent in the app, on the phone where the request was made, or given to: {names}. **Else:** A paper can be given to: {names}. **Both:** Ask the caller not to send an Aadhaar card. Pass this claim number to the District Admin: {number}. |
| S19 | saved | Saved. / The paper is saved. |
| S20 | unsure | We could not tell whether this was saved. Press again: it is never saved twice. |
| S21 | review ended | This review is finished, so nothing can be added. |
| S22 | a Super Admin | Only a District Admin of this member's district can take this paper. It can be given to: {names}. |
| S23 | before taking it in | Member who died: {name}. Check with the family that this is the right person. |
| S24 | the mark, and under S4 | The family sent something on {date}. |
| S25 | helpline, before writing | Only the person who made the request can tell us by phone. Before you start, check that they have their phone with them: you will send it a code at the end. |
| S26 | helpline, no code can be sent | No code can be sent for this request, so nothing can be written down by phone. **Then, app can open the claim:** The family can write in the app, on the phone where the request was made. **Else:** This request was not made in the app, so the family cannot write there either. |
| S27 | helpline, wrong code | That code is not right. Nothing was saved, and the words are still here. |
| S28 | final-vote card, R9 case (approved, `-735`) | This claim was refused before, and a review changed that. / See the refusal and the review |
| S29 | appeal page, lapse page | An inspector visited on {date}. |
| S30 | the same, ⛔ visit | No inspector has visited. |

{names} carries each person's office: "A. Kumar (District Admin)", or "R. Singh (Super Admin)" where DL7 names one. S16 only when there is neither. In S16 and S18, "District Admin" as the one who takes it reads "they" where a Super Admin is named.
S15 and S22 with nobody to name: their first sentence, then S16. ⛔ S22 for a Super Admin who may take it.

## Questions for the Panel: ALL RULED (`2026-12-30-737`, read with `-738`)

| | The question | The answer | Where it is built |
|---|---|---|---|
| Q1 | The first refuser later decides or votes: do they read it? | A, no | `refusedBefore`, AC5 |
| Q2 | The district's only District Admin refused: who takes a paper? | B, also the Super Admin who does the review | DL7, AC8 |
| Q3 | A paper shows a full Aadhaar number | B, amended: darken the first 8 digits, keep the paper, say nothing to the family | DL14, AC10 |
| Q4 | Whose words does the helpline write down? | A, the person who made the request, after a code | DL6, AC3 |
| Q5 | A trustee looks at a lapse after a spent review: do they see it? | A, yes | DL16, the access table |
| Q6 | A visit before a final no? | The reviewers decide at a first meeting; after a visit they meet again | Row `6-49`, ⛔ here |

The note: `trustee-panel-routing-note-2026-12-30-6-43-what-a-family-says-and-sends.md`. ⛔ Panel question is open for this story.

## Acceptance Criteria

1. **The app, review open.** The card shows `appeal.tell_why` with a text box and `appeal.send_paper` with the two pickers, below the stage line, at all three steps, whoever asked for the review (app or helpline). ⛔ Before a review is asked for, ⛔ once it is finished, ⛔ on a claim that only `being_reviewed_again` keeps at the stage line (DL20). Leaving both empty changes nothing.
2. **Sending.** One press sends one text or one paper. While it runs the button is disabled with `accessibilityState`. On success: the received line, spoken once, and an empty box. On failure: `add_failed` (or the exact paper line), and **the text stays in the box**. The same press repeated after a lost answer is saved once (the same client-made id). ~~A press that ran out of time is an unknown outcome: the card is read again first, and a later `last_sent_at` than before the press counts as received.~~ **Replaced by the code review (BigDev, 2026-12-30):** a press whose answer never came sends the SAME id (and file) once more; only the server's own answer says received; with none the second time, `add_failed` and the text stays. The card's date is the last one READ and words and papers share it, so it said "received" of words that never came. A review that ended meanwhile (409 `appeal.review_finished`): the card is read again and shows the outcome.
3. **The helpline.** On a claim `under_appeal` the operator sees S25, S17 with `appeal.tell_why` in both languages, a box, and S18 or S16. ⛔ `appeal.send_paper` on this page: it says "send it here", which is true in the app only. S16 and S18 offer the app only when `intake_channels` holds `member_app`. Saving needs the code: the page sends it to the claimant on file, and the words and the code go in one request. A wrong code saves nothing and keeps the words (S27). A claimant found to have taken part or not cleared, none on file, or no number: S26, and the server saves nothing. A refusal on suspicion works like any other. The same save repeated after a lost answer gives the first result without a new code. After saving, the text is gone from the page. ⛔ No response to `claim.file` ever carries a text, a paper, or how many there are.
4. **Who can open it.** Exactly the table above, on all four pages, by the server. For each row: the person who may, one who holds the same key and may not, and a Super Admin (who follows the same table).
5. **The first refuser.** Somebody who refused at the district, on an escalation, at the final vote or in R9 gets S5 at every step, at the final vote and in R9, also after their own new vote. ⛔ A refuser: a person who approved, routed or returned the claim; an R9 member who changed a no to a yes; one who voted no in a session that was cancelled or ended in a yes.
6. **Nothing leaks to the refuser.** For somebody who refused the claim, every answer (the family read, the case, both appeal lists, the trustees' list, the pending list, the R9 case) is byte-for-byte the same with nothing, one text, or ten papers sent: `family_sent_at` is `null`. Everybody else who may open those pages gets the date of the latest one, ⛔ a count, a word or a paper. The app and the helpline get ⛔ mark.
7. **After the last answer** (`upheld_final`, `closed`, or a won review once the claim has been voted on or closed) nobody can open it. An approval that is undone opens it again for the voters.
8. **Taking a paper in.** A District Admin of the member's district who did not refuse the claim can, at steps 1, 2 and 3 and on a lapse appeal, also one who approved it. The form shows the member's name first (S23). One who refused sees S15 with the others' names and is refused by the server (409 `appeal.paper_receiver_refused`). Where the district has a District Admin and every one refused, a Super Admin with a grant here and no part in the claim can take it, ⛔ on a lapse appeal. Any other Super Admin sees S22 (403 `appeal.not_a_paper_receiver`). A Pariwar Admin is shown ⛔ form, and opening an appeal writes ⛔ `authz.denied` line for them. Nobody to name ⇒ S16. No district on record ⇒ S16. An inactive or nameless account is ⛔ listed.
9. **Papers.** Each opens by its own 120-second link, asked for one at a time, each recorded. A file whose bytes are not what it says, an empty one, or one over 10 MB is refused before anything is stored. A stored JPEG or PNG has no location in it. ⛔ The file's own name is kept or logged.
10. **Darkening.** A reader opens the page's own picture of the paper, draws one box or more (also by keyboard: arrow keys move it, Shift with them sizes it), sees the result, and confirms. The stored file then has those pixels black, for a JPEG, a PNG and every page of a PDF, and ⛔ text, layer or metadata of the original; the original is deleted after the commit, and a failed deletion can be tried again (S12). The paper opens as before for every reader, with S11's last line under it. ⛔ The family is told, ⛔ the paper is taken out, ⛔ the count changes. Two readers at once: one wins, the other sees the darkened copy. It can be done again on the darkened copy (a number that was missed), once the last original is gone. An old link dies with its original.
11. **A final no waits (DL12).** With a text or a paper unopened, or one that arrived after the reader last opened the list: step 3 "the refusal stands" and a trustee's "refused" answer 409 `appeal.family_unread`, nothing is written, S13 is shown and what the person typed stays. A yes goes through. With nothing sent, or for somebody who may not read, it goes through.
12. **Asking for a review is as before:** same route, same empty body, one press.
13. **Nothing private escapes.** ⛔ The words, a storage key or a file name in a log, an audit context in the clear, a URL, an error or an event. Every opening, adding, taking in, darkening and refusal has its own audit type.
14. **Words.** The two ruled keys equal `-699` byte for byte in both languages.
15. **Erasure.** `anonymizeMember` replaces every text and storage key, and the files are deleted after the commit.

16. **Both sides (DL22).** After a won review the final-vote card and the R9 case show S28, and its link opens the appeal page in a new tab, so nothing typed on the vote is lost. There, for each way a claim is refused (the District Admin, an escalation, the final vote, R9, the Super Admin), the page shows the refusal THE REVIEW WAS ABOUT with its reason and note, and the review's steps: before the next vote, after it, and after an undone approval. A claim refused again shows the newest refusal, as today. A review a Panel member decided: S33, the refusal, and the whole answer (DL22), and only for somebody who may vote on the claim now; anybody else sees S33 alone. The lapse page shows the refusal to the Panel member who may decide. A reader with a pending ground visit sees ⛔ note. ⛔ Any of it on a claim that never had a review.

17. **The visit (DL23).** On every appeal that shows its refusal, and on the lapse page, S29 with the date of the newest completed visit, or S30. A certificate check alone, a visit only arranged, refused or replaced, is ⛔ a visit. A visit inherited from a refused claim counts, with its own date. ⛔ A finding, a name or an address. If it cannot be read, the page says neither, and the rest of the case still opens.

## Tasks / Subtasks

- [x] **Task 0 — Before any code** (all ACs)
  - [x] 0.1 `git fetch origin`; rebase; re-check the NUMBERS; `ListAgents` and the other worktrees. Files shared with open branches: Dev Notes.
  - [x] 0.2 Put to BigDev in one message: DL1–DL21 with their costs (DL1, DL7, DL11, DL12, DL14, DL19, DL20 by name), the nine family labels in both languages, S1–S27, PQ1–PQ5. Answered 2026-12-30; DL6, DL10, DL16, DL18 changed.
  - [x] 0.3 (`2026-12-30-734`) Record the answers as an author-commit in `.decision-log.md`, committed ALONE, before records and code. It says how the District Admin question of `-699` is settled (DL7).
  - [x] 0.4 (RULED 2026-12-30, `-737`) Write one Panel note for PQ1–PQ5 from `trustee-panel-routing-note-TEMPLATE.md`. BigDev reads the Hindi and sends it. The build does not wait.
  - [x] 0.5 Write the counsel question (`counsel-question-<date>-6-43-what-a-family-sends.md`): how long the words and papers may be kept and who deletes them; whether the family needs a notice when it writes about other people; whether we may hold a paper with a full Aadhaar number until a person darkens it (DL14), and for how long; whether a copy with the last 4 digits may be kept. Read the 6.22c counsel question first and refer to it, ⛔ ask twice.
- [x] **Task 1 — Storage** (AC9, AC10, AC15; DL2, DL3)
  - [x] 1.1 Migration `0273_claim-appeal-family.sql`, by hand from `0256`'s proofs table (⛔ `db:generate`), with its `_journal.json` entry.
    - `claim_appeal_statements`: `statement_id` PK (client-made), `appeal_id` FK → `claim_appeals` cascade, `claim_case_id`, `pariwar_id`, `deceased_member_id`, `family_words_ciphertext`, `channel` (`member_app` | `helpline`), `recorded_by_actor_id`, `recorded_by_display` (NULL exactly for the app), `recorded_at` (`clock_timestamp()`).
    - `claim_appeal_papers`: `paper_id` PK (client-made), the same five keys, `object_key_ciphertext`, `content_type` (three values), `size_bytes` > 0, `channel` (`member_app` | `staff`), `uploaded_by_actor_id`, `uploaded_by_display` (NULL exactly for the app), `uploaded_at`; and `darkened_at`, `darkened_by_actor_id`, `darkened_by_display`, `original_key_ciphertext` (the file still to delete), `original_deleted_at`: the first three all or none, the last two only with them.
    - Grants: SELECT, INSERT; UPDATE only on the ciphertext columns, `content_type`, `size_bytes` and the five darkening columns. ENABLE + FORCE RLS, three policies. Guards: a row is never deleted, and edited only by a darkening (the key, type and size move together with a new `darkened_at`, and only when ⛔ original is still waiting to be deleted); the scrub may replace a ciphertext; TRUNCATE refused.
  - [x] 1.2 `schema/claim_appeal_family.ts`, `policies/claim-appeal-family-rls.ts`, two branded ids, one field class `CLAIM_APPEAL_FAMILY_FIELD_CLASS` in `encryption/field-classes.ts`, and the three barrels. `CENSOR_KEYS` gains `familywords` (`objectkey` is there).
  - [x] 1.3 `anonymizeMember`: both tables, by `deceased_member_id`; return the paper keys still stored (an original waiting to be deleted too), and delete those objects after commit in both callers. Rename `deleteSuccessionPapersAfterErasure` to take the field class, ⛔ copy it. Move the two pinned counts in `rtbf-anonymize.test.ts`.
- [x] **Task 2 — Rules** (AC4 to AC8, AC11)
  - [x] 2.1 `packages/domain/src/claim/appeal-family.ts`: pure `familyAccess(facts)` ⇒ `readable` | `refused_before` | `switched_off` | `not_a_reader` | `no_appeal`, in the table's order. Unit-test the whole table. Order of the "no" answers: `no_appeal`, `refused_before`, `not_a_reader`, `switched_off`: a refuser gets S5 at every step, S6 only somebody who would otherwise read. The trustee's row after a spent appeal asks ⛔ the switch: the review is over.
  - [x] 2.2 `readFamilyAccessFacts(db, …)`: the state, the anchor, the live appeal panel, the live R9 session, `trusteeDecidesAppeal`, `getOriginalDeciderActorIds`, `lapseCaseViewerStanding`, and `refusedBefore`. Reuse `appealWork` for the step 1 to 3 rows (its `mayReview`, `onPanel`, `mayDecideFinal`); ⛔ a second copy of whose turn it is.
  - [x] 2.3 `addAppealStatement`, `addAppealPaper` (and 2.5's darkening): the appeal's advisory lock (`appealAdvisoryLockKey`), then the claim row (`lockClaimCase`, `claim/read.ts`), then the anchor, the order of every appeal writer (F17); refuse unless `open` (`AppealReviewFinishedError`); count per channel; insert. The same id with the same claim and channel ⇒ the first result, `replayed`; the same id elsewhere ⇒ `id_conflict`. Answer a replay BEFORE the "finished" and "full" checks. ⛔ KMS or storage under the lock.
  - [x] 2.4 `listPaperReceivers(db, pariwarId, claim)`: active, named `district_admin` grants at the member's latest posting district, without those for whom `refusedBefore` is true. ⛔ `resolveShepherdCandidates`' phone filter; ⛔ `isOriginalDecider`. It is also the check inside `addAppealPaper` for the `staff` channel, under the lock, so the list and the act cannot disagree. When it is empty BECAUSE every District Admin there refused, and the appeal is ⛔ a trustee's: the active, named Super Admins with a grant row in the Pariwar and no part in the claim (`tookPartInClaimSql`), as `resolveEligibleAppealPanel` finds them. Two refusals: one who refused the claim, and one who is ⛔ on the list.
  - [x] 2.4a `familySentAt(db, …)`: the latest `recorded_at` / `uploaded_at`, `null` for a refuser. For the lists, one set-based SQL fragment with `refusedBefore`'s SQL twin; pin the two against each other, as `appeal-list.spec.ts` does for "took part".
  - [x] 2.5 `darkenAppealPaper` (swaps the key, keeps the old one as `original_key_ciphertext`; refused with `paper_changed` unless the key the caller read is still the row's) and `recordAppealPaperOriginalDeleted`.
  - [x] 2.6 `familyUnread(sent, seen)`, pure: `seen` is `{ statements, openedPaperIds } | null`. Unread when the number of texts differs, or a paper is not among the opened ids. `decideAppealStage3` (`upheld`) and `decideLapseException` (`refused`, both ways) take `familySeen` and, **under their existing locks**, ask it when the actor's access is `readable`; else ⛔ checked. Run it after the replay check in the lapse writer.
  - [x] 2.7 `readRefusalReviewed(db, pariwarId, claimCaseId)` beside `readRefusalUnderAppeal` (AC16; F20): the same walk (`standingDenialEventSql`, given an upper bound) up to `claim_appeals.denial_event_version`, and the row it wrote, superseded or not: the newest `denied` one of that phase decided before `claim_appeals.created_at`; for R9, the session that ended `denied` and each member's last vote. ⛔ Change what `readRefusalUnderAppeal` answers for a claim that is refused now. The page asks the old one first, and this one when it answers `null` and a review exists.
  - [x] 2.8 `readLastVisit(db, …)` ⇒ `{ visited, at }`. Take "visited" out of `groundInspectionApprovalState` into one exported pure function that both use, and add `completed_at` (own, or the inherited source's) to its one read; ⛔ a second definition. ⚠ Read that file's import rules first.
- [x] **Task 3 — API** (AC2 to AC13)
  - [x] 3.1 Contracts in `packages/contracts/src/claims/appeal-family.ts`, `.strict()`; limits exported from there. `MemberAppealStatusResponse` gains `family`: `null` unless the review is open, else `{ may_send_words, may_send_paper, last_sent_at }`. `last_sent_at` counts only what came from the app. The stage 3 and lapse decision requests gain an OPTIONAL `family_seen: { statements, opened_paper_ids }` (at most 20 ids); absent reads as "opened nothing", so today's requests and tests stand. `AdminAppealCaseResponse.viewer` gains `may_see_paper_form`: holds `claim.appeal_review` at the district, and the review is open.
  - [x] 3.2 Routes, in `claims.appeal.routes.ts` with plain string paths:
    - `POST /api/v1/member/claims/:claimCaseId/appeal/words` `{ statement_id, text }` · `POST …/appeal/papers?paper_id=` (multipart): `memberSession`; the claim's dead member is the session member, else 404; the existing per-member limit: `keyGenerator: perMemberKey`, `max: writeRateMax`, and `hook: 'preHandler'` (without it the key falls back to the address), as `claims.peer-request.member.routes.ts`.
    - `POST …/admin/claims/:claimCaseId/appeal/family/words/code` `{ locale }` and `POST …/appeal/family/words` `{ statement_id, text, code }` ⇒ 200 `{ verified: false }` or 201: `claim.file`, with 6.41's throttle.
      A third purpose beside 6.41's two, `appealWordsPurpose` (key `helpline-words:<claim>`, context `helpline_words`, `readClaimantOnFile`), so a code for a reason saves ⛔ words and the reverse. ⛔ Go through 6.41's `refusedClaim` (it bars refusals on suspicion): ask only that the review is open.
      Order: encrypt → replay read → "open" and "full" → verify the code → insert, the last two in the REQUEST's own scope transaction (Trap 12).
    - `GET …/appeal/family/receivers`: `claim.file` or `claim.appeal_review` at the district; `{ names, you: 'can' | 'refused' | 'not_on_the_list', can_send_in_app, member_name }`. `member_name` only for a holder of the review key, else `null`. `no-store`, one audit line.
    - `POST …/appeal/family/papers?paper_id=` (multipart): `claim.appeal_review` at the district.
    - `GET …/appeal/family`: any of `claim.appeal_review` (district), `claim.appeal_vote`, `claim.appeal_final`, `cycle.freeze`, `claim.r9_vote`, `claim.decide_lapse_exception`, through `requireAnyPermissionHook`; then `familyAccess`. Anything but `readable` ⇒ 200 with that word, empty lists and `family_sent_at` (`null` for a refuser).
    - `GET …/appeal/family/papers/:paperId` (one link) · `GET …/papers/:paperId/pages/:page` (one page as a picture, `no-store`, at most 10 pages) · `POST …/papers/:paperId/darken` `{ boxes: [{ page, x, y, w, h }] }` in fractions of the page: the same gate and rule; not `readable` ⇒ 403 `appeal.family_not_reader`.
  - [x] 3.3 Handlers in `claims.appeal-family.handlers.ts`, after `postPaper` / `getPaper`: check the file, seal the key, `put`, insert in its own transaction, and delete the object only where no row can exist. Object key: `pariwar/{p}/claim/{c}/appeal/{paper_id}/{randomUUID()}`. Decrypt with `toReadable`. `no-store` on every read.
  - [x] 3.4 One shared `readClaimPaperFile(request, refused)` for the file checks (type, size, empty, real bytes, strip), so the member's and the District Admin's uploads are one path. A photo `stripPhotoMetadata` refuses ⇒ 415 `appeal.paper_not_readable`.
  - [x] 3.5 Audit types (closed list in `audit-sink.ts`, and `audit-log-sink.test.ts`): `member_claim.appeal_words_added`, `member_claim.appeal_paper_added`, `helpline_claim.appeal_words_added` (the code itself uses 6.41's `helpline_claim.caller_code_*`), `admin_appeal.family_paper_taken_in`, `admin_appeal.paper_receivers_read`, `admin_appeal.family_read`, `admin_appeal.family_paper_read`, `admin_appeal.family_paper_darkened`, `member_claim.appeal_family_rejected`, `admin_appeal.family_rejected`. Locator `claim:<id>` (over 128 characters it is dropped in silence).
  - [x] 3.6 `claim-adjudication-human-actor-invariant/check.ts`: the new admin routes match the 6.16 entry's first substring; raise its `expectedMethods` by 4 `get` and 4 `post`.
  - [x] 3.8 `caseFacts` uses 2.7, and `AppealCaseFacts` and `LapseExceptionCaseResponse` gain `inspector_visit: { visited, at } | null` (`null`: could not be read), under a savepoint. For a review a trustee decided, `getCase` gives a reader who may vote now (the access table's last two rows, ⛔ its refuser rule) the refusal and `trustee_answer` (the `decisions` entry of `LapseExceptionCaseResponse`, reused whole: decision, reason code, reasons, proof, family contact, name, date) from `claim_lapse_exceptions`, decrypted with `decryptLapseExceptionText`; every note, the reasons and the proof included, goes through `readClaimsHiddenFromReader`. `LapseExceptionCaseResponse` gains `refusal`, the same shape, with the same withholding, for `may_decide` only. The existing `case_read` audit lines cover both.
  - [x] 3.9 `appeal-paper-darken.ts` (AC10). A photo: `sharp` paints the boxes, re-encodes, writes ⛔ metadata. ⚠ `sharp` cannot read a PDF. A PDF: `pdfjs-dist` with `@napi-rs/canvas` draws each page (tried 2026-12-30 on a small page: it works; both are already in the lockfile through `packages/bank-parsers`, so `apps/api` lists them, ⛔ a new library), the boxes are painted, and the pages become a new PDF that holds only JPEG pictures. Limits on pages, pixels and time, off the event loop, as the file comes from outside. Draw, `put` the new object, swap the row in its own transaction, delete the original after the commit; delete the NEW object if the swap was refused.
- [x] **Task 4 — The app** (AC1, AC2, AC12)
  - [x] 4.1 `AppealFamilySection.tsx`, drawn by `AppealStatusSection` between the stage line and the helpline button, only where `family` is not null.
  - [x] 4.2 Take the picker half out of `use-death-certificate-upload.ts` into `use-paper-picker.ts` (camera, file, permission, a picker that throws) and use it in both; the certificate screens behave as before.
  - [x] 4.3 Two mutations with their own keys, `networkMode: 'always'`, `gcTime: 0`, `meta.persist: false`, `withTimeout`: `CALL_TIMEOUT_MS` for words, but its own 120 seconds for a paper (15 seconds is too short for 10 MB on a slow phone). After a timeout, AC2's re-read first. The id is made when the text or file is first sent and kept until it is confirmed; changing the text makes a new one. ⛔ Write the text or a file path to disk.
  - [x] 4.4 The nine keys and the two ruled ones, both languages, with a `$comment.` naming `-699`. Count characters, ⛔ bytes, on both sides.
  - [x] 4.5 `friction-budget.md`: two optional boxes, no forced step.
- [x] **Task 5 — The staff pages** (AC3, AC4, AC6, AC8 to AC11)
  - [x] 5.1 `apps/admin/src/modules/appeal-family/`: `FamilyWords` (S1–S10, S13, S24), `DarkenNumber` (S11, S12), `FamilySentMark` (S24), `TakeInPaper` (S14–S16, S19–S23), its own `i18n-en.ts`.
  - [x] 5.2 Mount `FamilyWords` in `AppealCase`, in `LapseCase` (both ways), in `PendingCaseCard` (Cycle freeze) and `R9CasePanel`. On the last two, only where the server says the claim's review was won: one boolean `after_won_appeal` on each case. ⛔ On the District Admin's claim page.
  - [x] 5.3 Mount `TakeInPaper` in `AppealCase` only where `viewer.may_see_paper_form` is true, also where S13 of 6.39c is shown (a trustee's appeal), because a District Admin can take a paper there too. It is one button; the receivers read (name, S15, S16, S22) runs on its press, ⛔ when the case opens.
  - [x] 5.2a `FamilySentMark` on both appeal lists, the trustees' waiting list, `PendingCaseCard` and `R9CasePanel`, from the `family_sent_at` each answer gains.
  - [x] 5.4 The read is audited: only on a press, ⛔ on focus, reconnect, retry or another page's save; `gcTime: 0`; add its key, and the receivers read's, to `AUDITED_ON_DEMAND_READ_PREFIXES`. Opened words stay on screen when the case refreshes, and go when the claim, the step or the reader's own act changes.
  - [x] 5.5 The final form and the trustee's form send `family_seen`: the number of texts shown, and the papers whose link came back (or that answered "can no longer be opened", so a broken file cannot block a decision for good). On 409 `appeal.family_unread` show S13, keep the form, and point to S3.
  - [x] 5.6 The helpline: the `appeal.tell_why` line (through `familyLine`, as `RefusalLines` does) and a box under a claim that is `under_appeal`, in its own component beside `RefusalLines`, ⛔ inside `HelplineAppeal`'s filing state. It empties on a change of member; a late answer for the last member never appears. The code goes through 6.41's `<CallerCode>`, whose `purpose` gains a third value; its `verify` sends the words with the code. S25 first; S26 when no code can be sent.
  - [x] 5.7 S28 with its link (`/p/…/claim-appeals?claim=…`, a new tab) on `PendingCaseCard` and `R9CasePanel`, where `after_won_appeal` is true. The refusal block of `AppealCase` (`Facts`) becomes its own component, used by `LapseCase` too, and `CaseDecisions` of `LapseCase` its own, used by `AppealCase`; ⛔ a copy of either.
- [x] **Task 6 — Records**
  - [x] 6.1 `docs/appeal-procedural-fairness/README.md`: §1 gains what a family may send, who takes a paper in (any District Admin of the district who did not refuse), who reads it and the refuser rule; §4 gains the counsel question. ⛔ A new condition in §3.
  - [x] 6.2 Roster: one dated line on Row 80 (d) (the retention answer also covers these), ⛔ a new row. Row `6-22e` and `6.41-D1` gain a dated line: the PAN / Aadhaar check also guards the helpline's words here (DL6). The breach runbook's "Claims and deaths" list gains both tables. `epics.md`, `deferred-work.md`, ledger, the row.
- [x] **Task 7 — Proof** (all ACs): below. The full `ci:local` once, after the code review.

### Review Findings

_Code review, chunk 1 of 4 (migration, access rules, domain, contracts and their tests), 2026-12-30, on `a2d3e3efd`. Three read-only layers; no tests run. Chunks 2 (API), 3 (staff pages) and 4 (app, wording) are ⛔ reviewed yet._

- [x] [Review][Decision] A paper nobody opened before the reading ended can never be darkened (medium) — a yes never waits (DL12), and a closure can end a review too. After the last answer `familyAccess` answers nobody, so no one can open the paper or darken it, and a full Aadhaar number on it is kept with no end. DL14 accepted *"until somebody opens it"*. The counsel question (3a, SENT) asks about *"until somebody opens it"* and, under question 1, says nobody can open after the last answer; it does ⛔ join the two. **Decided (BigDev 2026-12-30):** *"edit the same file, I will resend to counsel"*: question 3 of the counsel question revised (two facts and part (c)); the code is unchanged; to be resent, ⛔ recorded as resent.
- [x] [Review][Patch] A first copy whose deletion failed can become impossible to delete (medium) — the only retry is an empty `boxes` through `readerOf`, so it needs somebody who may still read; nothing sweeps `original_key_ciphertext`. After the review ends the copy with the full number stays. Fix: a jobs sweep on the `identity-document-sweep` precedent (Story 3.16) [apps/api/src/modules/claims/claims.appeal-family.handlers.ts `postDarken`; apps/jobs/src]
- [x] [Review][Patch] The database lets a darkening lose the key of the file it replaced (low) — the guard only asks that `original_key_ciphertext` is not null; require it to equal `OLD.object_key_ciphertext`, and fix the policy spec's `dark(1)` fixture, which passes a different value today [packages/domain/migrations/0273_claim-appeal-family.sql `claim_appeal_papers_guard`]
- [x] [Review][Patch] No test for *"when the refusal was written, where that is later than the review"* (low) — replacing the `GREATEST` with `created_at` would leave the tests green [packages/domain/src/claim/appeal-family-sent.ts `reviewAskedAtSql`]
- [x] [Review][Patch] No index serves the reads by claim (low) — `listAppealFamily` filters on `(pariwar_id, claim_case_id)`; the tables index `appeal_id` and `(pariwar_id, deceased_member_id)` only [packages/domain/migrations/0273_claim-appeal-family.sql; packages/domain/src/schema/claim_appeal_family.ts]
- [x] [Review][Patch] Three differences from the story's text are not in the build record (low, record only) — (1) Task 2.6 asks DL12 when the actor's access is `readable`; the code exempts refusers only, which the routes' own gates make the same today; (2) Task 2.3 gives darkening the appeal key and the claim row; it takes neither, the row's compare-and-swap settles two readers; (3) Task 3.8 puts `inspector_visit` on `AppealCaseFacts`; it is on `AdminAppealCaseResponse` [this file, Completion Notes]

_Chunk 2 of 4 (the API layer), with the uncommitted chunk 1 fixes, 2026-12-30. Three read-only layers. Chunks 3 and 4 are ⛔ reviewed yet._

- [x] [Review][Patch] Darkening a damaged file can blank or cut a page, then delete the only original (high; rare) — reproduced on the drawing thread: an unreadable picture inside a PDF comes back `drawn`, as a blank page, with a warning nobody hears. A half-read JPEG also passes under `failOn: 'error'`. Fix: a darkening refuses (`paper_not_drawable`) on ANY warning or error from either library; the preview stays as it is [apps/api/src/modules/claims/paper-pages.ts, paper-pages.worker.mjs]
- [x] [Review][Patch] A passing failure counts as "opened" for a final no (medium; AC11) — a key or text that cannot be decrypted just now answers "can no longer be opened" / `unreadable`, and the page counts both; a failed storage read says the same. Fix: 503 where it may succeed later; 409 / `unreadable` only for a malformed or erased value [claims.appeal-family.handlers.ts `keyOf`, `bytesOf`, `getFamily`]
- [x] [Review][Patch] A staff upload and a darkening hold the request's connection while asking the pool for a second (low) — ten at once would wait on each other until the timeout [claims.appeal-family.handlers.ts `postStaffPaper`, `postDarken`]
- [x] [Review][Patch] A phone photo picked as a file, or taken in by staff, can show sideways (low) — the hidden data is stripped, the orientation tag with it, and the picture is not turned first [apps/api/src/modules/claims/claim-paper-file.ts]
- [x] [Review][Patch] The helpline texts a code when its ten texts are already used (low) — the family reads it out, then the save says full [claims.appeal-family.handlers.ts `postWordsCode`]
- [x] [Review][Patch] Server trouble is reported as a bad file, and a drawing thread that fails to start keeps its slot (low) — a timeout or a thread that cannot start says "cannot be shown as a picture"; two failed starts leave every PDF "busy" until restart [apps/api/src/modules/claims/paper-pages.ts `drawPdf`]
- [x] [Review][Patch] Some refusals leave no audit line (low; AC13) — a paper not found, unavailable or not drawable; the code and receivers reads on a finished review. And Task 3.5's `audit-log-sink.test.ts` list lacks the ten new types [claims.appeal-family.handlers.ts; apps/api/tests/unit/audit-log-sink.test.ts]
- [x] [Review][Patch] Two tests the story names are missing over HTTP (low) — AC6 on the trustees' waiting list; the helpline code with a claimant found or not cleared [apps/api/tests/integration/claims/appeal-family-routes.spec.ts]
- [x] [Review][Patch] Fix diff: the retry job fails for ever on an erased paper (low) — erasure replaces the waiting key with its marker; every run throws and reports, though the erasure deletes the file itself [apps/jobs/src/appeal-paper-original-sweep.ts `deleteOne`]
- [x] [Review][Patch] Fix diff: the retry job can do nothing in silence (low) — no alarm where the jobs login cannot read across Pariwars, no boot line in production without the bucket, and no go-live row in the story [apps/jobs/src/appeal-paper-original-sweep.ts, boot.ts; this file, Go-live items]
- [x] [Review][Patch] Record: the File List and Change Log lack the review's changes (low) [this file]
- [x] [Review][Defer] A failed read of the marks hides "the review was won" from a voter [apps/api/src/modules/claims/appeal-refusal-view.ts `readFamilyMarksView`] — deferred: needs a new staff sentence and a contract change for a case not seen; 6.43-D4

_Chunk 3 of 4 (the staff pages), with the uncommitted chunk 2 fixes, 2026-12-30. Three read-only layers. Chunk 4 (the app, the wording) is ⛔ reviewed yet._
_Measured before rating the stricter darkening: 27 ordinary PDFs (a Chrome print in Hindi, system prints, missing fonts) darken; only two with a repaired structure were refused. A photo with junk before its picture data is refused at UPLOAD, so the strict photo decode meets damaged picture data only._

- [x] [Review][Decision] What a refused darkening says (low) — after the chunk 2 fix a paper the preview SHOWS can be refused, and the approved sentence says it *"cannot be shown as a picture here, so it cannot be darkened"* [apps/admin/src/modules/appeal-family/i18n-en.ts `darken.notDrawable`] **Decided (BigDev 2026-12-30): keep the approved sentence** (option 2; cost accepted: it can show while the paper is on screen). No change.
- [x] [Review][Patch] Fix diff: a key-service failure with no status code still counts as "opened" (medium; AC11, DL12) — `isOutage` asks for a numeric code; the codebase's own rule (`withKmsOutageClassification`) treats every non-3 failure as an outage. Use it [apps/api/src/modules/claims/claims.appeal-family.handlers.ts]
- [x] [Review][Patch] {names} carries no office (medium; DL8, `-737` Q2) — *"A. Kumar (District Admin)"* / *"R. Singh (Super Admin)"* [TakeInPaper.tsx; AppealWordsByPhone.tsx]
- [x] [Review][Patch] S15 and S22 with nobody to name drop their first sentence (medium) — the story: the first sentence, then S16; a refuser is not told they refused. A test pins the wrong output [TakeInPaper.tsx `Who`; appeal-family.test.tsx]
- [x] [Review][Patch] S18 says "District Admin" where a Super Admin is named (medium) — the story's rule: it reads "they" (in that sentence, *"to them"*) [appeal-family/i18n-en.ts `phone.papers`]
- [x] [Review][Patch] A final "no" held for a code is re-sent with the OLD record of what was opened (medium) — open the words while waiting for the code, verify, and it answers "you have not opened", the code spent [claim-appeal/AppealCase.tsx `CaseActs`; lapse-exceptions/LapseCase.tsx `send`]
- [x] [Review][Patch] Several status lines may not be announced (medium; family 13d) — `empty:hidden` takes a live region out of the tree while empty; "who can take it" mounts already filled, after a press, with no focus [DarkenNumber.tsx; TakeInPaper.tsx; AppealWordsByPhone.tsx]
- [x] [Review][Patch] Boxes on other pages are unseen at "Darken it for good?" (medium) — irreversible, and page buttons are off while asking [DarkenNumber.tsx]
- [x] [Review][Patch] Words typed while a save is in flight are erased under "Saved." (low) [AppealWordsByPhone.tsx]
- [x] [Review][Patch] Closing either box during a send loses the outcome and the retry id (low) — the same paper or words can then be saved twice [TakeInPaper.tsx; AppealWordsByPhone.tsx]
- [x] [Review][Patch] The darkening panel's loose ends (low) — after "somebody else darkened it" the list stays stale with a dead link; "this is the new picture" with no picture; a page arriving after "Stop" is kept; no focus after "the first copy could not be deleted" [DarkenNumber.tsx; FamilyWords.tsx]
- [x] [Review][Patch] A missing display name reads as a failed code check, and that sentence sits outside `i18n-en.ts` (low) [AppealWordsByPhone.tsx; appeal-family/words.ts]
- [x] [Review][Patch] The S4–S7 test cannot fail on a listed paper (low) — every mock there has `papers: []` [apps/admin/tests/appeal-family.test.tsx]
- [x] [Review][Patch] Fix diff: a photo can still be stored sideways, silently (low) — the turn uses `sharp`'s default `failOn: 'warning'`, and a turned copy over the limit is dropped without a second try [claim-paper-file.ts `turnedUpright`]
- [x] [Review][Patch] Fix diff: "busy" and "cannot be shown" are still crossed (low) — a PDF that times out ALONE says "other papers are being drawn" for ever; a photo that only timed out says the file cannot be shown [paper-pages.ts]
- [x] [Review][Patch] Fix diff: a file that is really gone now says "try again" on the preview and darkening (low) [claims.appeal-family.handlers.ts `bytesOf`]
- [x] [Review][Patch] Fix diff: the staff upload reads the display name before giving back its connection, and the family list's 503 leaves no audit line (low; AC13) [claims.appeal-family.handlers.ts `postStaffPaper`, `getFamily`]
- [x] [Review][Patch] Record and header (low) — `6.43-D1` does not say a repaired or complained-about file cannot be darkened; the sweep's cross-Pariwar read has no `DELIBERATE` note with a re-examination trigger (family 9) [deferred-work.md; appeal-paper-original-sweep.ts]

_Chunk 4 of 4 (the app, the wording), with the uncommitted chunk 3 fixes, 2026-12-30. Three read-only layers. All 11 new app sentences match the story, English and Hindi._

- [x] [Review][Decision] The app can say "received" for something that never arrived, and clear what was typed (high) — AC2 as written: a later `last_sent_at` than before the press counts as received. But "before" is the card's last READ, and the date is shared by words and papers: after a failed re-read, or while an earlier abandoned upload commits late, the next unsent words are answered *"We have received what you wrote"* and erased [apps/mobile/components/claim/AppealFamilySection.tsx `press`] **Decided (BigDev 2026-12-30, *"1"*, to the two questions as put): send it once more automatically** — the same id and file; "received" only on the server's own answer. AC2 carries the change.
- [x] [Review][Patch] Fix diff: turning a page after somebody else darkened the paper keeps the old boxes and sends the new picture's time (low) [DarkenNumber.tsx `show`]
- [x] [Review][Patch] Fix diff: the list is re-read without a press when a darkening finds the paper changed, so a new text can count as "opened" (low; AC11); and "original waiting" leaves a live link [DarkenNumber.tsx; FamilyWords.tsx `onStale`]
- [x] [Review][Patch] Fix diff: a PDF that ran out of time under load is called a bad file when the other drawing has just ended (low) [paper-pages.ts `drawPdf`]
- [x] [Review][Patch] A camera photo over 50 million pixels answers "we could not open this file" (medium) — say it is too large [apps/api/src/modules/claims/claim-paper-file.ts]
- [x] [Review][Patch] A chosen file over 10 MB is uploaded anyway, and can end as "please try again" (low) [AppealFamilySection.tsx `onPick`]
- [x] [Review][Patch] "We cannot take more here" sits under the paper buttons when only the words box is full (low) — it should stand in the full box's place [AppealFamilySection.tsx]
- [x] [Review][Patch] Typing in the middle of a full box silently deletes its end (low) [AppealFamilySection.tsx `onChangeText`]
- [x] [Review][Patch] "Uploading…", a box becoming full, and a review that ended meanwhile are not spoken (low; family 13d) [AppealFamilySection.tsx]
- [x] [Review][Patch] A fast double tap can open two pickers and report a failure (low) [AppealFamilySection.tsx `onPick`]
- [x] [Review][Patch] The privacy test's second assertion cannot fail (low) — a mutation that never pauses is never written to disk anyway [apps/mobile/tests/unit/appeal-family-section-render.test.ts]
- [x] [Review][Patch] Record (low) — the missing-display-name sentence is filed under words marked APPROVED that do not include it; a comment in `turnedUpright` overstates what darkening catches [appeal-family/i18n-en.ts; claim-paper-file.ts]
- [x] [Review][Defer] The picker's copy of a chosen paper stays in the app's cache [apps/mobile/lib/use-paper-picker.ts] — deferred: the certificate screens do the same; 6.43-D5

_An independent reader on the chunk 4 fixes, then on the fixes from that reading: 5 low points fixed (a gateway's 408/502/503/504 is sent once more like a lost answer; "full" queued so it does not cut off "received"; a page turn drops a link to a replaced file; "full" is asked twice against the second send; the camera size check added and then REMOVED, Android's `fileSize` being the original's). Left: the "shared the server" timeout rule has no test that fails without it (timing); a second paper upload runs beside an abandoned first one (the cost of "send once more")._

_Emulator pass after the review (Pixel_9, Hindi; a proxy that takes one answer from the server and never gives it to the phone; 425 MB free on the device): words sent once, the answer lost, sent again after 15 s, one row, "received", the box cleared only then; 2,100 letters typed leave 2,000; the "cannot take more" line stands in the words box's place, whole at font 2.0. **One real fault, which no test had:** a paper's SECOND send never left the phone — Android had emptied the app's cache (seen in its log), the picked copy with it. Fixed with 7.19's `held-file.ts` (the bytes wait in memory); seen again with the copy deleted by hand mid-send: sent from memory, answered with the first result, one row, no copy left. ⛔ The camera, ⛔ TalkBack, ⛔ iOS._

_The full run after the review (Task 7), `twt-test`, a fresh database: `ci:local` 44 of 45 jobs, the integration tests and `a11y-axe` among them. The one red, `domain-invariants` (the retry job's read had an uncapped page size), is fixed. Changed after the run started, and run again there: that gate and its tests, the three 6.43 domain specs (28), the retry job's spec (6), and the app's tests, lint and typecheck (4,311)._

_Second code review, 2026-12-31, after landing: only the two late fixes (the app's second send of a paper; the retry job's capped read) and their files. Three read-only layers; no tests run. 0 to decide, 9 to patch, 0 deferred, 11 dismissed._

- [x] [Review][Patch] Two different files can share one id (medium) — Android reports a size of `null`, the code asks for `undefined`: after a press whose answer never came, another file of the same name reuses the id, and the server answers "received" for a file it never saved [apps/mobile/components/claim/AppealFamilySection.tsx:157]
- [x] [Review][Patch] A proxy's 520, 522 or 524 is read as the server's own "no", so there is no second send (low). Whether the API host is behind Cloudflare is not confirmed [apps/mobile/components/claim/AppealFamilySection.tsx:50]
- [x] [Review][Patch] The words box counts an emoji as two letters, the server as one (low; Task 4.4, DL3) — removing `maxLength` alone would bring back the cut-off end of a full box [apps/mobile/components/claim/AppealFamilySection.tsx:214]
- [x] [Review][Patch] The written-back copy's size is not checked (low; not seen) — Android's `write` is one channel write with no length check, so a nearly full phone could send a cut file; the bank statement upload shares it [apps/mobile/lib/held-file.ts:33]
- [x] [Review][Patch] Past 500 rows that never leave the queue (erased, or always failing) the retry job never reaches newer ones, and says nothing (low) — log when the run cap is reached [apps/jobs/src/appeal-paper-original-sweep.ts:104]
- [x] [Review][Patch] Go-live item 4 does not say the jobs bucket must be the API's own (low) — with another bucket the delete "succeeds" by finding nothing, and the key of the file with the full number is lost [this file, Go-live items]
- [x] [Review][Patch] "⛔ written to disk" is no longer true of a paper (low) — `fileToSend` writes a copy to the app's cache, which stays if the app is killed mid-send; correct the header and add it to `6.43-D5` [apps/mobile/components/claim/AppealFamilySection.tsx:11]
- [x] [Review][Patch] No test fails if the "paper box is full" line or its announcement is removed, or if the written-back copy is kept after a failed send (low) [apps/mobile/tests/unit/appeal-family-section-render.test.ts]
- [x] [Review][Patch] No test covers the retry job's second page or its run cap (low) [apps/jobs/tests/appeal-paper-original-sweep-live.test.ts]

_All nine patched, 2026-12-31. A reader who had not written the fixes then found one fault in the emoji fix: in a full box, replacing a selected emoji with two letters cut the last character. Fixed (over the limit, only what was added at the END is cut; any other change is refused), with four small points (the test's leftovers of a killed run, two comments, one type). The same reader read that change: left as it is, one rare case — a paste far too long over a selection that holds an emoji does nothing and says nothing. Run on `twt-test`: the new tests failed on the old code (6 app, 1 jobs) and pass with the fixes; the guards behind the tests that already passed were broken one by one and each was caught; lint and typecheck (32 tasks), the app's tests (197 files), the retry job's spec and `domain-invariants` green on the final code; the jobs package's full tests (127 files) green before the reader's fixes, which touch only the sweep's spec and one comment there. ⛔ Not seen on a device or the emulator: the words box's limit with emoji and where the cursor lands after a refusal._

## Tests

- **Domain, pure:** the whole access table, each "no" word, and each row's near miss. `familyUnread`: list opened and a paper not; a paper added since; a darkened one still counts as opened.
- **Domain, live database, through the real writers** (⛔ legs that only append events): refuse at the district, on an escalation, at the final vote, in R9; ask for a review; at each step read as each person of AC4 and AC5; win it; read as the voter and as an R9 member; vote; read again (AC7); undo the approval; read again. An R9 member who changed a no to a yes before the refusal reads; a no in a cancelled session does not bar. The District Admin who approved a claim refused at the final vote takes a paper in; the one who refused cannot. A lapse appeal: the trustee reads, a District Admin does not; after a spent appeal the trustee reads too, and one who refused does ⛔ (DL16). A Super Admin takes a paper in where the only District Admin refused; ⛔ where a District Admin can, ⛔ where the district has none, ⛔ after taking part, ⛔ without a grant row here, ⛔ on a lapse appeal.
- **Races:** adding against the last decision, both ways round; adding against a closure that holds only the claim row; two adds at the limit; a paper that arrives between opening and a final no (AC11). Take each lock in the test's own second connection, ⛔ sleep.
- **Both sides (AC16), live, through the real writers:** each of the five ways to refuse → review → won → read → vote → read → undo → read; refused again; an R9 vote changed before the refusal; a review a trustee allowed and one sent back, as the next voter, as another Pariwar Admin once the vote is over, and as a District Admin: the reasons and the proof note only for the next voter. A pending ground visit hides the notes. 6.16a's own tests for a claim refused now pass unedited.
- **The visit (AC17):** none; one arranged; a certificate check alone; a full one; two; one inherited; a read that fails. The approval gate's own tests pass unedited.
- **RLS and guards:** as `claim-nominee-investigation-succession-policy-regression.spec.ts`, as the application role: another Pariwar; every column that must not change; a second darkening while an original waits; DELETE; TRUNCATE.
- **API, live, over HTTP:** AC6 by comparing whole bodies with nothing and with ten sent, for a refuser, and the mark's date for everybody else; the helpline's words with a right, a wrong, a spent and another purpose's code, no claimant, a claimant found or not cleared, a refusal on suspicion, and a save repeated; each role against each route; replay after a lost answer, also when the review ended or the limit was reached meanwhile; a PDF renamed `.jpg`; a JPEG with a location (stored bytes checked); storage that fails before, and a commit that fails after, the `put`; darkening a JPEG, a PNG and a two-page PDF whose digits are real text (read the stored file back: the pixels are black, the text is gone, the last 4 stay), with a delete that fails, then again, and by two readers at once; ⛔ the words or the key in captured logs and audit lines. `authz.denied`: one line for somebody with none of the keys, none for a holder. Receivers: a claim filed by phone only, one the app joined, a Super Admin, a district with one District Admin who refused. The member limit counts per account, ⛔ per address.
- **App:** the boxes at each step and ⛔ before, after, or when only being reviewed again; the text stays after a failure; one announcement; a second press; an offline press; an upload that runs out of time and was saved, and one that was not; Hindi at font 1.0 and 2.0 on the emulator. The certificate screens' tests pass unedited.
- **Admin:** all four pages through rendered pages with the client mocked; S4, S5, S6 and S7; a late answer after a change of claim; the final no refused and then given; keyboard and focus. Seen in Chromium and WebKit, one whole journey: a family sends words and a paper, a District Admin takes in another, the refuser sees S5, the panel reads, the final no waits, the voter reads after a win.
- **Turn each guard off once and see its test fail,** at least: each row of the table, `refusedBefore`, "before the review was asked for", the changed R9 vote, the switch, the receiver check, the open check, the limits, the replay order, DL12 on each of its two acts, the byte check, the strip. Say "proven red" only for those actually broken.
- Run: `env -u DATABASE_URL` before any unscoped run; check the machine's load first; one heavy suite at a time. `turbo` lint, typecheck and test, `pnpm microcopy:check` and `microcopy:test`, and the OpenAPI determinism check before the PR.

## Dev Notes

### Do not
- put words in `InitiateAppealRequest`, an event payload, `claim_appeals` or `claim_documents`;
- use a permission key alone, or `isOriginalDecider`, as the reading rule after step 1, or `isOriginalDecider` to choose who takes a paper in (F4, F6);
- let a visit be arranged during a review: row `6-49`;
- tell the family about a darkened number, or darken by covering a file that keeps its text or its original;
- treat a member's IDENTITY photo this way: there a full number still means the photo is destroyed (`-502`, row `3-16`);
- bar anybody from deciding steps 2 or 3, or from voting: that is counsel's question. `-737` Q1 is about reading only;
- say or hint, to a person who REFUSED the claim, that something was sent;
- put a PAN or Aadhaar box on the helpline page (DL6: it comes with `6-22e`);
- add a permission key, a feature flag, an event type, a text message or a library (3.9 names two that are already in the lockfile).

### Traps
1. A District Admin of ANOTHER district has the key but not at this district: `request.decisionDistrict` (`resolveAppealDistrict`) must run before the gate. The Pariwar keys must still open a case with no district on record.
2. `requireAnyPermissionHook` logs a refusal under the FIRST key: keep the review key first, as `requireAnyAppealAccess` does.
3. While appeals are switched off `viewer.may_*` are all false, but `appealWork`'s own answers are not. Use the second, then the switch.
4. `retireVoteAfterReversal` and `undoFinalApproval` supersede rows: `refusedBefore` reads superseded rows too, and goes by the date, so a voter's new "no" after the review does not count. A changed R9 vote is the exception: only the last one counts (F6a).
5. `claims.updated` and `claim_appeals.updated_at` move; use `claim_appeals.created_at` for "before the review".
6. An insert that fails in a transaction aborts it: put the replay read before the insert, and a savepoint around the insert.
7. A multipart route reads its body in the handler. Check the session, the claim, "still open" and (staff) the receiver before reading the file, and again under the lock.
8. The wording gate reads admin code, test ids and comments: "receipt", "report" and "invoice" fail. That is why the act is "take in", ⛔ "receipt".
9. `accessibilityState` on a Tamagui button, and `height="auto"` with `noTextWrap`, as `AppealStatusCard` does.
10. `AdminAppealCaseResponse`, `MemberAppealStatusResponse` and the pending and R9 cases are `.strict()`: every fixture needs the new field, and contracts tests are outside `tsc`.
11. A comment holding two asterisks followed by a slash closes a block comment.
12. 6.41's code check holds a shared key on the death until the REQUEST's transaction ends. An insert on a second connection would then wait for the claim row while a filing or a finding waits for that key, and neither ends. Same transaction, in the order: that key, the appeal key, the claim row.

### Files

| Change | Files |
|---|---|
| New | `packages/domain/migrations/0273_claim-appeal-family.sql` · `packages/domain/src/schema/claim_appeal_family.ts` · `…/policies/claim-appeal-family-rls.ts` · `…/claim/appeal-family.ts` · `packages/contracts/src/claims/appeal-family.ts` · `apps/api/src/modules/claims/claims.appeal-family.handlers.ts` · `apps/admin/src/modules/appeal-family/*` · `apps/mobile/components/claim/AppealFamilySection.tsx` · `apps/mobile/lib/use-paper-picker.ts` · tests |
| Domain | `claim/{appeal-persist,lapse-exception-persist,index}.ts` · `member/anonymize.ts` · `encryption/{field-classes,index}.ts` · `ids/index.ts` · barrels |
| API | `claims.appeal.{routes,handlers}.ts` · `helpline-caller-code.ts` · `claims.lapse-exception.handlers.ts` · `claims.cycle-freeze.handlers.ts` · `claims.r9-voting.handlers.ts` · `succession-paper-erasure.ts` · `rtbf/handlers.ts` · `member-data-rights/handlers.ts` · `audit/audit-sink.ts` |
| Contracts, client | `claims/{appeal,lapse-exception,cycle-freeze,r9-voting,index}.ts` · `packages/api-client/src/index.ts` · `packages/i18n/locales/{en,hi}/claim.json` · `packages/logger/src/censor-keys.ts` |
| Admin | `api/{client,hooks}.ts` · `claim-appeal/{AppealCase,AppealForms,words}` · `lapse-exceptions/LapseCase.tsx` · `cycle-freeze/PendingCaseCard.tsx` · `r9-voting/R9CasePanel.tsx` · `helpline-claims/{HelplineAppeal,CallerCode}.tsx` · `claim-appeal/AppealPage.tsx` · `lapse-exceptions/LapseExceptionsPage.tsx` |
| App | `components/claim/{AppealStatusCard,AppealStatusSection}.tsx` · `lib/{claim-api,use-death-certificate-upload}.ts` |
| Gate, docs | `scripts/claim-adjudication-human-actor-invariant/check.ts` · the appeal README · the roster · the breach runbook · `friction-budget.md` |

**Current behaviour of the files changed, and what must keep working**
- `appeal-persist.ts` `decideAppealStage3`: the reversal's extra locks come first, then the appeal key, then the claim row. DL12's check goes after the state check and writes nothing.
- `lapse-exception-persist.ts` `decideLapseException`: seven ordered steps, named in its header. DL12's check belongs to step (5), on `refused` only, both ways.
- `AppealStatusSection.tsx`: one request per press, re-read after any failure, one announcement. The new section keeps its own state and must survive the card's re-reads: a refetch must not empty a half-written text.
- `AppealCase.tsx`: forms are keyed by claim, step, panel and own vote. The opened words live beside them, ⛔ inside the key, or voting would close them.
- `use-death-certificate-upload.ts`: the in-flight marker and the outcomes stay in it; only the pickers move.

**Shared files (open branches, read 2026-12-30)**
- **7.22:** admin `api/{client,hooks}.ts`, `openapi/v1.yaml`, `packages/api-client/src/index.ts`, `_journal.json`, `ids/`, `policies/` and `schema/index.ts`. It holds migration `0272`.
- **7.16 has landed** (admin `api/{client,hooks}.ts`, `audit-sink.ts`): read those three on the new `main`. **13.9a:** none of these today (records only so far).
- Row `6-44` (the word "request for support") and `6-46` will touch `claim.json` and the helpline page.

No library is added or upgraded, so no version research was needed.

### Go-live items for BigDev

| # | What | Suggested |
|---|---|---|
| 1 | Counsel's answer on how long words and papers are kept, and who deletes them | The dated line on Row 80 (d); before the first family sends one in production |
| 2 | Row `6-49` (a visit before a final no) is `done` before reviews are switched on (`-738` item 4) | Appeal README §3, condition 7 |
| 2a | DLT templates 31 and 32 registered; until then the helpline can write nothing down | Already on roster Row 60 |
| 3 | Real file storage for claim papers must exist in production | Already needed by death certificates; ⛔ a new item |
| 4 | The **jobs** service needs `CLAIM_DOCUMENT_BUCKET`, naming the SAME bucket as the API's (with another one a delete "succeeds" by finding nothing, and the key of the file with the full number is lost), the right to delete in it, and a login that reads across Pariwars (roster Row 26), or the retry of a darkened paper's first copy deletes nothing (it says so in the log) | With item 3's set-up (code review) |

### Previous work to read first
`6-16a-…` (the appeal page, its four review lessons: what is offered, stale forms, audited reads, lost answers); `6-39c-…` (the trustee's page); `6-22c-…` task 5 (papers); `6-40-…` (the card and its mutation); `6-41-…` (the helpline card's reset rules).
The commonest review finding in all five: a guard copied without its test.

### Project Structure Notes
Rules and reads live in `packages/domain/src/claim/`; decrypting and files in `apps/api`; staff copy in the module's `i18n-en.ts`; what a family reads in `claim.json`. No conflict with the unified structure.

### References
- `.decision-log.md`: `-699`, `-680` item 5, `-656` items 4 and 11, `-662`, `-592`, `-593` (what the app opens), `-649`, `-698` item 1 and `-726` (the code), `-728` Q1
- `_bmad-output/planning-artifacts/epics.md` § Story 6.43; the routing note named above; PRD FR-43A
- `docs/appeal-procedural-fairness/README.md`; roster Rows 59 (h), 80 (d), 82; `docs/runbooks/personal-data-breach-response.md`
- `_bmad-output/planning-artifacts/counsel-question-2026-12-25-6-22c-proof-of-succession.md`
- Code: named in F1 to F19, and in the access table

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story`, 2026-12-30.

### Debug Log References

- **Turned off one at a time, and seen red: 107 guards** — domain 43 (every row of the access table and each near miss, the refuser rule with its R9 and "before the review" halves, the locks, limits, replay order, receivers, DL12 on both acts, both sides, the visit), API 22 (byte checks, the strip, the storage wrapper, the code's purpose, the reader gate, darkening), staff pages 27, app 15.
  Nine survived the first time: seven tests were added or strengthened, one line was redundant and went, one needed a race test (two identical uploads at the same moment).
  ⛔ Turned off: the RLS policies and the guard triggers (they have their own policy-regression spec), the audit types, `rateLimit` settings, the drawing thread's limits.
- **A real leak found by a test:** the storage library's own error text, which can hold a file's address, reached the log. Every storage call now goes through one wrapper (503 `appeal.paper_storage_unavailable`).
- **Seen in Chromium and WebKit, 32 checks each, one whole journey** (seeded through the real routes): a family sends words and a paper; the refuser sees S5 and S15; a District Admin reads and takes in another; the helpline writes down words after a wrong and a right code; the panel reads; the final no waits, twice; a number is darkened by mouse and by keyboard, and the old link is dead; a yes goes through; the voter reads on the final-vote card and follows S28. ⛔ Seen in a browser: the lapse page, the R9 page (rendered tests only), a two-page PDF.
- **Seen on the Android emulator, Hindi, font 1.0 and 2.0:** asked for a review, sent words (first press, keyboard open) and a photo from the file picker, and a press whose answer never came (server frozen past the time limit): saved once, and said so. It found three faults jsdom could not: the keyboard covered the text box, small lines lost the tops of Hindi vowel signs at font 2.0, and a disabled button looked live. All fixed and seen again. ⛔ TalkBack, ⛔ the camera, ⛔ iOS.

### Completion Notes List

- 2026-12-30 (create-story): Ultimate context engine analysis completed - comprehensive developer guide created. Written from the code and the rulings; no test run.
- 2026-12-30 (create-story validate): 14 points, all applied (BigDev: "all"). One pass, reading only; no test run; no second reader.
- 2026-12-30 (dev-story), what was built: two tables (migration `0273`), one access rule used by four pages, the member's and the staff's routes, the server's own drawing and darkening of papers, the app's two boxes, the staff pages, the helpline's box.
- **Where the build differs from the text of this story, for the reviewer and BigDev:**
  1. `refusedBefore` leaves out the row of a person who only CLOSED an R9 vote. Task 2.2's text says any phase; AC5 says such a person is no refuser (they may have voted yes), and AC5 was followed.
  2. "Before the review" is the later of `claim_appeals.created_at` and the moment of the refusal the review was opened on, so two transactions that cross cannot turn a refuser into a reader.
  3. The rule is one SQL definition, ⛔ an SQL twin beside a JavaScript one: nothing to keep equal.
  4. A darkening names the picture its boxes were drawn on (`darkened_at`); an empty list of boxes only tries the deletion again (S12).
  5. `viewer.may_see_paper_form` stays true while appeals are switched off: a family may bring a paper then, as it may ask.
  6. The helpline's box opens by a press, because naming who takes a paper is a recorded read (5.4). AC3 reads as if it stood open.
  7. File names: the darkening is `paper-pages.ts` with `paper-pages.worker.mjs` (Task 3.9 calls it `appeal-paper-darken.ts`); the domain part is three files.
  8. `pdfjs-dist` and `@napi-rs/canvas`, already in the lockfile for `packages/bank-parsers`, are listed in `apps/api/package.json` too. The API's `build` script copies the worker file.
  9. DL12 is asked of everyone but a person who refused the claim before (Task 2.6 says: when the actor's access is `readable`). The deciding routes' own gates (their key, appeals switched on) make the two the same today.
  10. Darkening takes ⛔ the appeal's key and ⛔ the claim row (Task 2.3 gives it both): the row's compare-and-swap settles two readers, and it stays possible after a won review, while the voters read.
  11. `inspector_visit` is on `AdminAppealCaseResponse`, beside `trustee_answer` (Task 3.8 says `AppealCaseFacts`).
  12. S18, where a Super Admin is named, ends *"Pass this claim number to them"*: the story's rule says "they", and the sentence needs "them" (code review).
- **Added by the code review:** a jobs sweep, every 15 minutes (`apps/jobs/src/appeal-paper-original-sweep.ts`), retries the delete of a darkened paper's first file with ⛔ reader rule; the page's own retry needs somebody who may still read. ⚠ **Go-live:** the jobs service needs `CLAIM_DOCUMENT_BUCKET` and the right to delete in it; without the name, in production, it deletes nothing and reports each file after a day.
- **The staff words written during the build** (42, English; `appeal-family/i18n-en.ts`, marked ⭐ OWN): APPROVED by BigDev 2026-12-30 with two changes (dated line on `-734`). ⛔ A word a family reads was added.
- **Left open:** `deferred-work.md` 6.43-D1 to D3. Go-live: roster Row 80 (d), dated line; the appeal README §3 and §4 item 4.
- **Tests, the whole of every package, on `twt-test` against fresh databases (container `twt-6-43-pg`):** domain 11,529 passed, 1 skipped (731 files); API 5,231 passed, 2 skipped (373 files); staff pages 3,999; app 4,300; bank-parsers 334; the root gates 1,145; every other package green; jobs 2,836 (126 files; `restoration-discipline-production-path-live` runs only on a database named `twt_dev`, and passed there). Lint and typecheck: 22 packages. `microcopy`, `friction:check`, OpenAPI determinism, the human-actor gate and the builds of the API and the staff pages: green.
  ⚠ The first run, with the machine at twice its capacity (another session's run beside it), had 7 red tests in 3 packages; run again without that load all three were green. Two were in the app's `field-worker-screens-render` and `registration-draft-render` (row `13-10`), one in `bank-parsers` (its time limit), and four in THIS story's `appeal-family.test.tsx`, which waited a fixed 8 ms: it now waits for turns of the event loop, and passed 8 of 8 runs with every core busy.
  The last domain leg added (a won review that goes to R9) ran on the Mac only.
- The full `ci:local` runs once, after the code review (Task 7). ⛔ Pushed; ⛔ a PR.

### File List

**New (43):**
- `_bmad-output/implementation-artifacts/6-43-family-says-why-it-appeals-and-can-send-a-paper.md`
- `_bmad-output/planning-artifacts/counsel-question-2026-12-30-6-43-what-a-family-sends.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-30-6-43-what-a-family-says-and-sends.md`
- `apps/admin/src/modules/appeal-family/DarkenNumber.tsx`
- `apps/admin/src/modules/appeal-family/FamilySentMark.tsx`
- `apps/admin/src/modules/appeal-family/FamilyWords.tsx`
- `apps/admin/src/modules/appeal-family/TakeInPaper.tsx`
- `apps/admin/src/modules/appeal-family/i18n-en.ts`
- `apps/admin/src/modules/appeal-family/index.ts`
- `apps/admin/src/modules/appeal-family/words.ts`
- `apps/admin/src/modules/claim-appeal/RefusalBlock.tsx`
- `apps/admin/src/modules/helpline-claims/AppealWordsByPhone.tsx`
- `apps/admin/src/modules/lapse-exceptions/CaseDecisions.tsx`
- `apps/admin/src/modules/lapse-exceptions/when.ts`
- `apps/admin/tests/appeal-family.test.tsx`
- `apps/api/src/modules/claims/appeal-refusal-view.ts`
- `apps/api/src/modules/claims/claim-paper-file.ts`
- `apps/api/src/modules/claims/claims.appeal-family.handlers.ts`
- `apps/api/src/modules/claims/paper-pages.ts`
- `apps/api/src/modules/claims/paper-pages.worker.mjs`
- `apps/api/tests/integration/claims/appeal-family-routes.spec.ts`
- `apps/api/tests/unit/paper-pages.test.ts`
- `apps/jobs/src/appeal-paper-original-sweep.ts`
- `apps/jobs/tests/appeal-paper-original-sweep-live.test.ts`
- `apps/mobile/components/claim/AppealFamilySection.tsx`
- `apps/mobile/lib/use-paper-picker.ts`
- `apps/mobile/tests/unit/appeal-family-section-render.test.ts`
- `packages/contracts/src/claims/appeal-family.ts`
- `packages/contracts/src/claims/appeal-refusal.ts`
- `packages/contracts/src/claims/helpline-code-locale.ts`
- `packages/contracts/tests/claims-appeal-family.test.ts`
- `packages/domain/migrations/0273_claim-appeal-family.sql`
- `packages/domain/src/claim/appeal-family-persist.ts`
- `packages/domain/src/claim/appeal-family-sent.ts`
- `packages/domain/src/claim/appeal-family.ts`
- `packages/domain/src/claim/lapse-exception-standing.ts`
- `packages/domain/src/policies/claim-appeal-family-rls.ts`
- `packages/domain/src/schema/claim_appeal_family.ts`
- `packages/domain/tests/claim/appeal-family.test.ts`
- `packages/domain/tests/integration/claim/appeal-family-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/appeal-family.spec.ts`
- `packages/domain/tests/integration/rls/claim-appeal-family-policy-regression.spec.ts`
- `packages/i18n/tests/appeal-family-copy.test.ts`

**Changed (84):**
- `.decision-log.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/claim-appeal/AppealCase.tsx`
- `apps/admin/src/modules/claim-appeal/AppealPage.tsx`
- `apps/admin/src/modules/claim-appeal/words.ts`
- `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`
- `apps/admin/src/modules/helpline-claims/CallerCode.tsx`
- `apps/admin/src/modules/helpline-claims/HelplineAppeal.tsx`
- `apps/admin/src/modules/lapse-exceptions/LapseCase.tsx`
- `apps/admin/src/modules/lapse-exceptions/LapseExceptionsPage.tsx`
- `apps/admin/src/modules/r9-voting/R9CasePanel.tsx`
- `apps/admin/tests/appeal-page.test.tsx`
- `apps/admin/tests/cycle-freeze-page.test.tsx`
- `apps/admin/tests/finally-approved-elsewhere.test.tsx`
- `apps/admin/tests/lapse-exceptions.test.tsx`
- `apps/admin/tests/later-approval-warnings.test.tsx`
- `apps/admin/tests/pending-case-card-return.test.tsx`
- `apps/admin/tests/r9-case-panel.test.tsx`
- `apps/api/package.json`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/src/modules/claims/claims.appeal.routes.ts`
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`
- `apps/api/src/modules/claims/claims.helpline-caller-code.handlers.ts`
- `apps/api/src/modules/claims/claims.lapse-exception.handlers.ts`
- `apps/api/src/modules/claims/claims.r9-voting.handlers.ts`
- `apps/api/src/modules/claims/helpline-caller-code.ts`
- `apps/api/src/modules/claims/nominee-finding-crypto.ts`
- `apps/api/src/modules/member-data-rights/handlers.ts`
- `apps/api/src/modules/rtbf/handlers.ts`
- `apps/api/tests/integration/claims/appeal-screen.spec.ts`
- `apps/api/tests/unit/audit-log-sink.test.ts`
- `apps/api/tests/integration/claims/succession-routes.spec.ts`
- `apps/jobs/src/boot.ts`
- `apps/mobile/app/(claim)/shepherd.tsx`
- `apps/mobile/components/claim/AppealStatusCard.tsx`
- `apps/mobile/components/claim/AppealStatusSection.tsx`
- `apps/mobile/lib/held-file.ts`
- `apps/mobile/tests/unit/bank-statement-upload-render.test.ts`
- `apps/mobile/lib/use-death-certificate-upload.ts`
- `apps/mobile/lib/with-timeout.ts`
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts`
- `docs/appeal-procedural-fairness/README.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/personal-data-breach-response.md`
- `friction-budget.md`
- `packages/api-client/src/index.ts`
- `packages/contracts/src/claims/appeal.ts`
- `packages/contracts/src/claims/cycle-freeze.ts`
- `packages/contracts/src/claims/helpline-caller-code.ts`
- `packages/contracts/src/claims/index.ts`
- `packages/contracts/src/claims/lapse-exception.ts`
- `packages/contracts/src/claims/r9-voting.ts`
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts`
- `packages/contracts/tests/claims-lapse-exception.test.ts`
- `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/contracts/tests/claims-suspicion-refusal.test.ts`
- `packages/contracts/tests/nominee-name-check-vocabulary-lockstep.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/appeal-persist.ts`
- `packages/domain/src/claim/appeal-read.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/ground-inspection-approval.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/lapse-exception-persist.ts`
- `packages/domain/src/claim/membership-check-read.ts`
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/member/anonymize.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/tests/integration/member/workplace.spec.ts`
- `packages/domain/tests/member/rtbf-anonymize.test.ts`
- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/hi/claim.json`
- `packages/logger/src/censor-keys.ts`
- `packages/queue/src/index.ts`
- `pnpm-lock.yaml`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`

**Renamed (1):**
- `apps/api/src/modules/claims/succession-paper-erasure.ts` → `apps/api/src/modules/claims/claim-paper-erasure.ts`

### Rebased onto `main` (2026-12-30): old and new commit ids

The branch was rebased from `106c281e8` onto `a5c28288e` after the review, before the pull request. Records written before that cite the OLD ids; they are not edited. The old commits stay on the local branch `backup/6-43-pre-rebase-2026-12-30`.

| Cited as | Now | Commit |
|---|---|---|
| `2edbf2a2e` | `b440d346e` | note(6.43): Q6 added before any send - no inspector has visited and the review may |
| `f2687b47a` | `74e2541af` | records(6-48): new row, those who decide a claim can open its papers; epics stub, app |
| `a4e2ebd66` | `783dae9f1` | records(6.43): dev-story started, ready-for-dev -> in-progress; the counsel question |
| `a2d3e3efd` | `8eeee273c` | records(6.43): the counsel question is SENT (BigDev), not answered; story stays revie |
| `8495a3666` | `2f9635ca4` | fix(6.43): code review - four chunks and the emulator pass |
| `2a33ccc62` | `87fac72de` | records(6.43): code review done - four chunks, the emulator pass, ci:local 44 of 45 a |

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-30 | 1.0 | Created: `backlog` → `ready-for-dev`. DL1–DL18, nine family labels and S1–S21 proposed; PQ1–PQ3 are the Panel's and do not block |
| 2026-12-30 | 1.1 | Validated, 14 points applied; stays `ready-for-dev`. A District Admin who approved the claim may take a paper in; the app is offered only for a claim it can open; a changed R9 vote is no refusal; a final no waits for every paper; the member's name before a paper is taken in; the helpline reads one ruled line, not two; claim row locked; longer upload time. DL19–DL21, S22, S23 new; PQ2 reworded; on `main` `ba93288ce` |
| 2026-12-30 | 1.2 | BigDev's changes. DL6: the helpline writes only for the person who made the request, after a code, and with PAN / Aadhaar once `6-22e` holds one. DL10: only the refuser is kept from knowing that something was sent. DL16: the lapse trustee should see it, asked as PQ5, closed until answered. DL18: a mark on the staff pages; an email is open. PQ4, PQ5, S24–S27 new |
| 2026-12-30 | 1.3 | DL1–DL21, S1–S27 and the family's labels APPROVED (`-734`), the Hindi read; the Panel note WRITTEN, ⛔ sent; the staff email is row `6-47`; on `main` `106c281e8`. Task 0.1 and 0.5 (the counsel question) are still to do |
| 2026-12-30 | 1.4 | DL22, AC16, S28 (`-735`): whoever decides anew sees the earlier refusal and what the review decided. After a won review the refusal could not be read at all (F20), so it needs its own read |
| 2026-12-30 | 1.5 | DL22 widened by BigDev: the next voter also sees a Panel member's written reasons, the proof note and whether the family was asked. The pending ground visit rule stays (`-310` CF2, Trustee-ratified). S28 approved |
| 2026-12-30 | 1.6 | DL23, AC17, S29, S30: the appeal and lapse pages say whether an inspector has visited (`-735`, dated line 2). Q6 added to the Panel note (⛔ sent): a visit before a final no |
| 2026-12-30 | 1.6 | The Panel note SENT (BigDev), ⛔ ruled yet. Nothing in the story changes |
| 2026-12-30 | 1.7 | The Panel's ruling (`-737`, `-738`) is in: a Super Admin may take a paper where every District Admin refused; a full Aadhaar number is darkened and the paper stays (DL14, AC10, Task 3.9); the lapse trustee reads after a spent review; the visit is row `6-49`. S11, S12 and one sentence of S14 are reworded, ⛔ yet approved |
| 2026-12-30 | 1.7 | S11, S12 and S14's Aadhaar sentence approved (`-738`, dated line). Every word and decision is approved; Task 0.1 and 0.5 are left before code |
| 2026-12-30 | 2.0 | Built (`bmad-dev-story`): Tasks 1 to 7, `in-progress` → `review`. Eight places where the build differs from the text are in the Completion Notes. ⛔ Pushed. Next: `bmad-code-review`, with another model |
| 2026-12-30 | 2.1 | The 42 staff words written during the build APPROVED by BigDev, with two changes (`-734`, dated line); both made. Stays `review` |
| 2026-12-30 | 2.1 | The counsel question (Task 0.5) SENT by BigDev, ⛔ answered. Nothing in the story changes; it holds the first family's text or paper in production (roster Row 80 (d)), ⛔ the merge |
| 2026-12-30 | 2.2 | Code review, chunks 1 and 2 of 4: 16 fixes (a darkening refuses on any complaint from the drawing libraries; a jobs sweep retries a first copy's delete; an outage never reads as "can no longer be opened"), the counsel question's question 3 extended (to be resent), 6.43-D4 deferred. Chunks 3 and 4 not reviewed. Stays `review` |
| 2026-12-30 | 2.3 | Code review, chunk 3 of 4 (the staff pages): 17 fixes (names with their office, the first sentence where there is nobody to name, "to them" for a Super Admin, a final "no" held for a code carries what was opened by then, every box and its page at the question, a key-service failure with no code is an outage). The refused darkening keeps its approved sentence (BigDev). Chunk 4 not reviewed. Stays `review` |
| 2026-12-30 | 2.4 | Code review, chunk 4 of 4 (the app): AC2 changed by BigDev (a lost answer is sent once more, ⛔ guessed from the card's date) and 11 fixes; 6.43-D5 deferred. All four chunks reviewed; the fixes of chunk 4 not yet read by another, the emulator pass and the full run not yet done. Stays `review` |
| 2026-12-30 | 2.5 | Code review DONE: the chunk 4 fixes read by another (and the fixes of that reading), the emulator pass (one fault found and fixed: a paper's second send), the full run. Every finding fixed, decided or deferred (6.43-D4, D5). Stays `review` until it lands; next is the rebase onto `main` |
| 2026-12-30 | 2.6 | Rebased onto `main` for the pull request (the id table above). Conflicts: the decision log, the friction budget, `deferred-work.md`, the migration journal and `ids/index.ts`, each two sides adding their own entry; both kept |
| 2026-12-31 | 3.0 | PR #450 LANDED on main by fast-forward, `a5c28288e..316dc4e7f`, 42 commits, `scripts/land.sh 450`; PR run `52814055081` 53/53 on attempt 1; `main`'s run `52816805397` 53/53 on attempt 1. `code-escrow-mirror` red as on every push (unset secret). Row done. ⚠ Not live: nothing is deployed; the go-live items stand |
| 2026-12-31 | 3.1 | Second code review, after landing, of the two late fixes and their files: nine findings (one medium: Android's unknown file size let two files share an id), all patched, and a reader's fault in one patch fixed before the commit. Stays `done` |
| 2026-12-31 | 3.2 | PR #451 LANDED on main by fast-forward, `4de35a6e2..de1b221ae`, 2 commits, `scripts/land.sh 451`; PR run `52911556341` 53/53; `main`'s run `52913637377` 53/53, both on attempt 1. The run before, on `077f13b0f`, was red: no friction declaration (added), and one mobile test this change does not touch (`known-people-screen-render`, *the SAME words twice are spoken twice*), green on the next run |
