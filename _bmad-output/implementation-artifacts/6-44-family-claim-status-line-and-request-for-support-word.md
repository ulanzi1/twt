---
baseline_commit: 4087f6d9c
---
# Story 6.44: A Family Sees Where Its Request Stands, in the Word "Request for Support" `[SURFACE]`

Status: done

<!-- v1.11 - 2027-01-01: LANDED, done. v1.10: code review, its fixes built (`2027-01-01-786`). v1.9: checked against `main` `4087f6d9c` and rebased onto it; the helpline's line for a closed collection added (`2027-01-01-785`, Task 9). v1.8: built.
v1.7 - 2026-12-31, the Panel RULED, all A (`-770`); the words APPROVED (`-769`). DL1-DL14 APPROVED (`-768`; dated line: the read moves to `…/status`). v1.1 validated (reading, and text checks by script); v1.0 by bmad-create-story 6.44, the same day. Worktree `.claude/worktrees/6-44-family-status-line`, branch `story/6-44-family-claim-status-line-and-request-for-support-word` (no upstream set: push with an explicit refspec),
on `origin/main` = `976855e96`. Read from the code and the rulings; NO test was run.

Three files belong together: this story; the words, `_bmad-output/planning-artifacts/6-44-words-for-bigdev-2026-12-31.md` ("the words file"); the Panel note,
`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-6-44-the-word-the-refusal-lines-and-the-closed-collection.md`.

NUMBERS (read 2026-12-31 over every worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions (read 2027-01-01): highest anywhere `-787`; this story holds `-768` to `-770` and `-785` to `-787` => next free `-788`.
  - Migration, permission key, flag, event type, DLT template, roster row: NONE needed.
  - Ledger: this file's creation is `2026-12-31cs`, its validation `2026-12-31cz`, the approval `2026-12-31dc`, the rename `2026-12-31dd`, the payment check `2026-12-31de`, the words `2026-12-31dr` (was `df`, which 6.46 landed with), the ruling `2026-12-31dg`, the counsel question `2026-12-31dh`, the build `2027-01-01c`, the rebase `2027-01-01aw`, the code review `2027-01-01ax`, its follow-ups `2027-01-01ay`, the landing `2027-01-01az`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key, never by line number.
Line numbers into code rot too: re-locate by function name. -->

## Story

As **a family that asked for support**,
I want **to see in the app which step my request is at and whether a document is missing**,
so that **I know where I stand, also when it is approved, without having to call.**

**In short.** Two things. **(1)** The page a family opens for its request gets one line on top: *Step 3 of 5: Approved*, and the sentence the Panel ruled for it. **(2)** Everywhere a family reads or hears *"claim"* / *"दावा"*, it reads *"request for support"* / *"सहायता का अनुरोध"*, or *"request"*; long texts among them become shorter.

**Done when:** a family that filed in the app sees a true line at every step, from filing to completed; and a check in CI fails when a family's text says "claim" and nobody gave a reason.

**(3)** ⭐ Since `2027-01-01-785`: when the collection has closed, the helpline can say the same as the app, after the code of Story 6.46.

⛔ **Not changed:** who decides anything, any claim state or event, who can open the page, any push or text message on a change of step, and what a refused family reads but for the words.

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-16-596` item 2 (Q2 C) | *"A five-step line for every family, filing to completed (below), plus a 'Document needed' status when a document is missing."* The seven lines are in the words file, Part 0 | Trustee-ratified |
| `-596` item 2 | *Document needed* is *"shown instead of step 1 or 2 while the death certificate is missing, or a replacement was asked for, and the family can upload now"*, *"followed by the notice the app already shows"* | Trustee-ratified |
| `-596` item 2 | ⛔ shown: *"a date or countdown; who is checking; how many have voted; how much has been collected or what the target is; the reason a request was closed. Every internal reason a request waits … reads as step 2 and is never named."* | Trustee-ratified |
| `-596` item 2 | *"A request that was not approved keeps the screen it has today (the reason, and the way to ask for a review) — unchanged."* | Trustee-ratified |
| ⭐ `-596` item 3 (Q3 B) | *"'Request for support' / 'सहायता का अनुरोध' (as drafted above)."* | Trustee-ratified |
| `-596` item 4 | Leave to change the word, *"the word only"*, in `-536` item 1's sentence. The swap everywhere else is *"the session's reading, for the record — ⛔ a new ruling"* | Trustee-ratified for that sentence only; the others the Panel had approved: `-770` |
| ⭐ `2026-12-31-770` Q1 A, Q2 A, Q3 A | *"Change the word in all eight."* · *"The shorter lines, with the new word."* · *"A new line:"* the closed collection's | Trustee-ratified |
| `-596` item 5, item 7 | The server works out the step; the app never sees a state name. It shows *"⛔ only to the people who can already open the claim screen"* | the session's reading; `-593` item 1 |
| `2026-12-31-767` Q2 A (Story 6.46, landed) | After the code the helpline reads *"The lines of the app"* for a won review (`appeal.reversed`) and an open collection. Cost accepted: *"The first line still says "claim"; it changes together with the app's other lines."* ⇒ in `appeal.reversed` only the word changes. ⛔ Covered: the time after the close (now `-770` Q3 A) | Trustee-ratified |
| `2027-01-01-785` | The helpline tells the closed collection's line too: after the code, to the person who made the request. ⛔ After every payment was checked: still nothing there | author-commit |
| `2026-12-31-755` item 3 | This story also shortens these texts and takes them off the list of long texts | author-commit |

## Policy meaning (AI-10-1)

No predicate that gates a member's or a family's access to a benefit is introduced or changed. In the family's words: *"The app tells me which of five steps my request is at, and when it needs a document from me. It gives no date and does not say why I wait."* ⛔ Checked against the Niyamavali: there is no benefit condition to check.

**A matching pattern is added** (the check for the word, DL12): AI-11a-4 asks for two tests, one that it catches what it must and one that it lets through what it must. Task 5.3 names both.

## What is true today (read on `976855e96`; ⛔ run)

- **F1** The page is `apps/mobile/app/(claim)/shepherd.tsx`, opened from Home. It has the contact card, the certificate notice and the appeal card. **An approved family sees nothing that says so.** Only a phone on which the family filed in the app has the way in (`getFiledClaimCaseId`).
- **F2** ⭐ **The state alone does ⛔ say which line is true.** The claim stays `approved` from the cycle commit on, for ever: no production code emits `claim.settled` (row `7-15`, backlog). The collection has its own states (`pools.current_state`: `spawned → live → closed → settled`).
  So `approved` can mean: not opened yet, open, closed and being checked, or checked. The proposal of 16 December mapped `approved` to *Collection open* and `settled` to *Completed*; built that way, a family would read *"is open"* for ever.
- **F3** ⭐ **No line of `-596` fits the time after the close** (day 15) until every payment is checked; `-770` Q3 A adds one. How long that takes is not known: nothing is live. Story 6.46 found the same for the phone and left it to this story (its DL5); `-767` names it as not covered.
- **F4** `pool.settled` means that every entered payment is confirmed or rejected against a statement (`2026-09-04-192` cl. 1: ⛔ "paid out"; the Trust pays nobody). Row 7-15 will emit `claim.settled` at that same moment. So a `settled` pool is the *Completed* of `-596`, but for one case: ⭐ **a pool also settles when ⛔ payment was confirmed** (nobody entered a number, or all were rejected: `readPoolSettlement` asks only that nothing is open). *"The support has been paid"* is then untrue.
- **F5** ⭐ After a won review the app goes on saying *"Good news … is being taken forward again"*, also once the request is approved (`deriveAppealView.showReversed` rules out only `denied` and `closed`).
- **F6** ⭐ **The page would contradict itself.** A family that has just filed has no contact person yet, and the card says *"There's nothing you need to do."* (`shepherd.not_assigned`), under *"We need a document from you to go on."* The words file drops that sentence. ⭐ Its other half, *"once we begin verifying"*, contradicts step 2: `claim-shepherd-assign` is a job that runs AFTER the claim enters `verification_in_progress`, and fails when no District Admin can be reached. A claim closed before the checking never gets a contact person at all.
- **F7** A closed request already shows *"This claim has been closed. Please call the helpline."* through the certificate notice (`closed.body`). With the ruled *Closed* line it would say it twice.
- **F8** A request closed because the corrected bank details never came is `denied` with a closure row (`closed_no_response`). Its page shows a helpline button and ⛔ a word.
- **F9** ⭐ **A request can stay `approved` although the member was found alive** (6.46 F11: `recordFraudFinding` closes only a closable claim; row `6-22g`). `NO_LATER_ALIVE_FINDING` (`packages/domain/src/pool/public-read.ts`) is the rule that fits every state.
- **F10** The word: 65 texts in `claim.json`, 11 in `common.json`, 2 in `helpdesk.json`, 1 in `field_worker_app.json`. 4 of the 79 are ⛔ a family's or belong to a versioned consent and stay (words file, Part 6). Two texts change without saying "claim": the page's title, and *"Your request has been sent"* after a nominee correction, because "your request" now means another thing.
- **F11** Some of these words stand in a second place: 12 registered SMS texts (templates 1 to 12) and 4 WhatsApp bodies in `apps/jobs`, the DLT sheet, the stored consent text in `apps/api`, the versioned agreement in `packages/domain`, and six English lines on the helpline page. **The DLT sheet is NOT STARTED**, so no registration is lost.
- **F12** ⭐ **The vocabulary register cannot hold this word.** `checkVocabulary` matches whole raw lines with `\b…\b`. In JavaScript `\b` knows ASCII letters only: `/\bदावा\b/` never matches (tried), so the Hindi half would be green for ever. And it reads the `$comment` lines, 8 of which say "claim".

## Which line stands when (the one definition; AC1 to AC6)

On the server, first row that applies. "Pool" is the claim's collection.

| Request | `request_step` | The family reads |
|---|---|---|
| `closed`; or `denied` with `closed_no_response` | `closed` | the *Closed* line, no step number |
| `denied`, `appeal_stage_1/2/3` | `null` | the page of today |
| `intake_pending`, `intake_converged`, `documents_pending` | `received` | Step 1 of 5 |
| `verification_in_progress`, `verifier_review`, `verifier_approved`, `state_trustee_freeze`, `reversed` | `being_checked` | Step 2 of 5 |
| ⭐ any state below, the member found alive (F9) | `null` | no line |
| `state_trustee_approved`; or `approved` with ⛔ pool or a `spawned` one | `approved` | Step 3 of 5 |
| `approved`, pool `live` | `collection_open` | Step 4 of 5 |
| `approved`, pool `closed` | `collection_closed` | *Step 4 of 5: Collection closed* (`-770` Q3 A) |
| `approved` with a `settled` pool, or the claim `settled`; at least one confirmed payment | `completed` | Step 5 of 5 |
| ⭐ the same, ⛔ payment confirmed (F4) | `null` | no line |

On the phone, on top of that: step 1 or 2, and the certificate notice the page already has says `missing` or `replacement_requested` with `uploadAllowed` ⇒ *"We need a document from you to go on."* **instead of** the step, and the notice with its button right under it.

The database does ⛔ prevent two pools for one claim: `live` wins, then `closed`, then `settled`, then `spawned` (⛔ "Completed" while another one is still being checked). With two settled pools, a confirmed payment in either is enough.

## Build decisions: APPROVED by BigDev, all as proposed (`2026-12-31-768`; all are the author's)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | **The line and the words land together,** as separate commits | One reading for you, one for counsel. Cost: a large change to review; a doubt about one word holds the line too |
| DL2 | **The step comes with the answer the page already asks for** as a new field `request_step`, ⛔ a second route. ⭐ That read moves from `GET …/member/claims/:id/appeal` to `GET …/member/claims/:id/status` (`-768`, dated line); `POST …/appeal`, `…/appeal/words` and `…/appeal/papers` stay | The good news and the step come from one read, so they cannot contradict each other, and the page makes no fourth request. Cost: one commit of renaming; the answer still carries `claim_state`, as today, because the appeal card chooses by it |
| DL3 | **The table above,** worked out by one pure function over all 16 states | F2. Cost: one more read (the pool, and found alive) when the request is approved |
| DL4 | **"Completed" does ⛔ wait for row 7-15:** it reads the settled pool, and needs at least one confirmed payment | F4. Cost: a family that got no confirmed payment at all sees no step at the end, and will call |
| DL5 | ~~After the close: no line until the Panel answers PQ3~~ **DISCHARGED** by `-770` Q3 A: the new line, as part of step 4 | Cost, as the Panel accepted it: one more line to keep true, without a date |
| DL6 | **"Document needed" is put together on the phone,** from the notice the page has | After an upload the phone already knows it is on its way and hides the button; the server does not know yet, and would ask again. Cost: the rule for one line lives on the phone |
| DL7 | **When the last reading failed, the line goes** (as the certificate notice does), and steps 1 and 2 wait until the certificate was read | An old *"We are checking"* could stand over a refusal; *"You do not need to do anything"* could stand over a missing document. Cost: offline a family sees no step |
| DL8 | **"Good news" stands only at step 2** | F5. From *Approved* on the step says more. Cost: the word "review" is gone from the page then; the appeal card stays, with its helpline button only |
| DL9 | **A closed request says so once:** the ruled line and one helpline button. The certificate notice's sentence is left out there. A closure for no response shows the same line. ⭐ On a closed or completed request the contact card is left out when nobody was ever named | F6, F7, F8. Cost: that family learns the reason only by calling, as the ruled line says |
| DL10 | **Found alive: no step from "Approved" on** | F9. Cost: a page without a line for a living member, until row 6-22g settles the request |
| DL11 | **The word changes also in the member's own pages** (nominees, leaving, helpdesk), in the field worker's twin of one of them, and in what staff READ ALOUD or tell a caller: from `claim.json`, the five certificate lines and `helpline.intake.refused.tellCaller`. ⛔ Other staff words | A member reads those before a death, the family after it. Cost: staff pages say "claim" while staff say "request" on the phone. The Hindi scripts for the calls about fraud (`nominee-finding/i18n-en.ts`, approved word for word) keep "दावा" until row `6-50` (`-768` item 16) |
| DL12 | **A check of its own in the wording gate** (`i18n:check-parity`), with a list of exceptions and their reasons, ⛔ an entry in `microcopy.yaml` as roster Row 69 (c) says | F12. It also runs on a push that changes only texts. Cost: Row 69 (c) needs a dated line. The rule for people goes into the tone guide |
| DL13 | **The contact agreement gets a version 3;** versions 1 and 2 stay. The data consent's stored text changes with the app's | A saved agreement must always show the words that were agreed to. Cost: counsel reads one more version |
| DL14 | **The build waits for ⛔ answer of the Panel or counsel.** Unanswered at landing: those texts keep "claim", listed as exceptions, and move to a new row `6-44a`. ⭐ The Panel has answered (`-770`), and counsel's answer holds go-live, ⛔ the landing: so ⛔ text keeps "claim" for this reason and the row is not needed | As 2.8 did (its DL4). `-536`'s sentence gets the new word anyway: its leave is given. Cost: two words in the app until then |

**The words, APPROVED** (`2026-12-31-769`): the words file, Parts 0 (labels), 1 and 2, letter for letter. Parts 3 to 5 are RULED, as proposed there (`-770`). ⇒ the whole file may be built.

## The Panel's answers (one note, sent and RULED 2026-12-31)

All three **A** (`2026-12-31-770`, Trustee-ratified, DR + KB). Each is built as below.

- **PQ1 — A:** the word changes in all eight messages the Panel had approved or chosen (words file, Part 3). `closed.title` and `helpline.certificate.line.closed` go with 1h.
- **PQ2 — A:** the five lines about a refusal are shorter and say "request" (Part 4). The three `reason_*` lines change with them.
- **PQ3 — A:** a new line for a closed collection, *Step 4 of 5: Collection closed* (Part 5).

## Acceptance Criteria

**The line**

1. **Every state has its answer.** `request_step` is the table's for all 16 states; a 17th state does ⛔ compile until it has one, and a test over `CLAIM_LIFECYCLE_STATES` fails too.
2. **The ruled words.** Each step shows its sentence byte for byte in English and Hindi, under *"Step 3 of 5: Approved"* / *"5 में से चरण 3: स्वीकृत"*. The step is text, ⛔ colour or a picture alone. Latin digits in both languages.
3. **Document needed.** At step 1 or 2 with a certificate missing or turned back and an upload allowed, the family reads the headline ⛔ the step, and the existing notice and button directly below. After the upload the step is back at once, also before the server has read the file. At any other step it never shows.
4. **Never an untrue line.** *"The next step is to open its collection"* is ⛔ shown once the pool is `live`; *"is open"* ⛔ once it is `closed`; *"We are checking the payments"* only while it is `closed`; *"has been paid"* ⛔ before it is `settled`, and ⛔ when no payment was confirmed; none of these three once the member was found alive; *"Good news"* only at step 2; the contact card never says that the checking has yet to begin; and ⛔ line at all when the last reading failed.
5. **A refused family's page stays as it is:** no line, the same cards in the same order. Only words differ.
6. **A closed request says it once,** with one helpline button, for all closures (F7, F8), and ⛔ promise of a contact person when nobody was named.
7. **Nothing more gets out.** The answer carries the step and ⛔ why a request waits: a correction, a review by nine trustees, an open doubt, a check of the death and an ordinary wait give the same step, and, for claims in the same `claim_state`, the same whole answer but for `claim_case_id`. The line shows to ⛔ more people than today: another member's claim answers 404 as before.
8. **It is up to date:** read again when the page gets the focus and when the app comes back to the front.
9. **Usable.** With TalkBack the step and its sentence are read in order, before the certificate notice; at font size 2.0 nothing is cut, in Hindi and English.

**The helpline** (`2027-01-01-785`)

15. **The phone says what the app says while a collection is being checked.** An `approved` request whose collection is `closed`, the member ⛔ found alive: after the claimant's code the operator's card shows `status_line.collection_closed`, in both languages. Before the code, and to any other caller, the short line, as for every other answer. Once the pool is `settled`: nothing, as before. With two pools for one claim, the phone and the app choose by ONE rule.

**The word**

10. **No text of a family says "claim" / "दावा"** in a member-facing namespace, but for the listed exceptions, each with a reason.
11. **Only approved words are built,** letter for letter, in both languages: Parts 0 to 2 as BigDev approved them, Parts 3 to 5 as the Panel ruled them.
12. **Short.** Every changed text has at most 30 English words, but `appeal.refused_lapsed_within_90`, whose line in `long-texts.json` says why (two grounds, `-770` Q2 A), and the other lines of this story leave that list.
13. **What stands in two places changes in both:** the registered SMS texts, the DLT sheet with its MSG91 column, the WhatsApp bodies, the stored consent, the agreement. An agreement saved under version 1 or 2 still resolves to its own words and still allows, or does ⛔ allow, WhatsApp as before.
14. **The check bites both ways** (AI-11a-4): it fails for "claim", "Claims", "claimant", "दावा", "दावे", "दावों", "दावेदार" in a member-facing text without an exception, and for an exception that is empty, gone or no longer needed; it passes "reclaim", "दावत", "पैदावार", a `$comment` and a staff namespace.

## Tasks / Subtasks

- [x] **Task 0 — Before any code** (all ACs)
  - [x] 0.1 `git fetch origin`; rebase; re-read the NUMBERS; `ListAgents` and the other worktrees (Dev Notes, *Shared files*). ⭐ Has 6.46 landed? Then its keys, its pool read and its found-alive read exist: use them, ⛔ a second copy. Its note is RULED (`-767`), so it may land first.
  - [x] 0.2a DL1–DL14 with their costs and the questions at the end of this story: answered 2026-12-31 (`-768`).
  - [x] 0.2b The words file: BigDev approved it 2026-12-31, both languages (`-769`).
  - [x] 0.3 BigDev sent the Panel note, 2026-12-31. Its E4 was run again the same day.
  - [x] 0.4 Recorded, each committed alone: DL1–DL14 and the two questions (`-768`), the words (`-769`, which names the five author-commits whose words change).
  - [x] 0.5 The counsel question is WRITTEN from the approved words: `counsel-question-2026-12-31-6-44-what-a-family-reads-about-its-request.md`, ⛔ sent (BigDev sends). It holds go-live, ⛔ the landing.
- [x] **Task 1 — The step on the server** (AC1, AC4, AC7)
  - [x] 1.1 `packages/domain/src/claim/request-step.ts`: `REQUEST_STEPS`; the pure `requestStep({ claimState, poolState, hasConfirmedPayment, foundAlive, closedNoResponse })`, its states in a `Record<ClaimLifecycleState, …>` or a `switch` that ends in `never`; `readRequestStep(db, pariwarId, claimRow, closedNoResponse)`.
  - [x] 1.2 The pool and the found-alive rule are read only for `state_trustee_approved`, `approved` and `settled`. Read `pools` by `claim_case_id` AND `pariwar_id`, all rows, and pick by the order under the table. `NO_LATER_ALIVE_FINDING` names the bare `"claims"`: select from `claims` UNALIASED. Import it from `../pool/public-read.js`: that file reaches ⛔ `claim/index.ts`, so ⛔ cycle (traced).
    - ⭐ **The confirmed payment: "is there one?", ⛔ a count.** A new `poolHasLiveConfirmation(db, { pariwarId, poolIds })` in `packages/domain/src/contribution/read.ts` (⛔ cycle either: traced), asked only for `settled` pools. It answers true at the FIRST `contribution.confirmed` of the pool that no `reconciliation.confirmation-reversed` names (`LIMIT 1`). Compare the generated columns `contribution_pool_id` and `contribution_reversed_event_id` (migration `0185`, both indexed), ⛔ `payload ->> …`: under RLS a JSON comparison never becomes an index condition. Copy the shape and the two `OFFSET 0` fences of `listActedMemberIdsForPool`'s bounded read; the reason stands in its comments.
    - ⛔ `CONFIRMED_CONTRIBUTION_COUNT`: it compares `payload ->> 'poolId'` and counts everything, so each opening of a completed request could read all events of the Pariwar.
  - [x] 1.3 Tests, pure: every row; all 16 states × each pool state and none × a confirmed payment or not × found alive or not. Live database: a `spawned`, `live`, `closed`, `settled` pool; a settled one with ⛔ payment, with only a rejected one, with one confirmed and then reversed, with one reversed and confirmed again, and with one reversed beside one that stands; ⭐ the answer equals "`listConfirmedContributorsForPool` is not empty" in each of these; an `EXPLAIN` as `twt_app` that names both `0185` indexes (the pattern: `contribution-suppression-index-policy-regression.spec.ts`); no pool; two pools in each pair; a finding on the claim, on another claim of the member, and one OLDER than the claim (⇒ the ordinary step).
- [x] **Task 2 — The answer** (AC1, AC7)
  - [x] 2.0 ⭐ **The rename, FIRST and in a commit of its own, ⛔ behaviour changed** (before 1.1 is easiest). `GET …/member/claims/:id/appeal` → `…/status`; `MemberAppealStatusResponse` → `MemberClaimStatusResponse`; `getAppealStatus` → `getClaimStatus` (`packages/api-client`); `useMemberAppealStatusQuery` → `useMemberClaimStatusQuery` and `memberAppealStatusKey` → `memberClaimStatusKey`, with their two files, their query key text, `lib/session-context.tsx` (which clears it on a change of account) and their two lines in `microcopy.yaml`. ⛔ The old address stays; ⛔ the POST, `/words` or `/papers` move; `AppealStatusCard`, `AppealStatusSection`, `appeal-status.ts` keep their names (they are the appeal card). The header comments that name the address change too; `friction-budget.md` gets ⛔ edit of its old entries.
    - ⚠ **A 404 can now lie.** A test that still reads the old address gets 404 because the route is gone, and *"another member's claim ⇒ 404"* stays green for the wrong reason. Move every GET (`_lapsed-fee-world.ts`, `appeal.spec.ts`, `appeal-family-routes.spec.ts`, `correction-closure.spec.ts`, `lapse-exception-routes.spec.ts`; two of them build ONE address for GET and POST), and let each 404 leg also check the code `claim.not_found`.
  - [x] 2.1 `request_step: RequestStep.nullable()` in `MemberClaimStatusResponse` (`packages/contracts/src/claims/appeal.ts`), required. A lockstep test pins the enum to the domain's tuple. (The member claim routes are ⛔ in `openapi/v1.yaml`: nothing to regenerate.)
  - [x] 2.2 `getMemberStatus` (`claims.appeal.handlers.ts`) reads it in the SAME transaction, after the ownership check.
  - [x] 2.3 Every fixture of that response gets the field; the contracts tests are ⛔ typechecked, so grep `being_reviewed_again`.
  - [x] 2.4 Over HTTP: the step at filing, in review, after the vote, after the commit, with the pool opened, closed and settled; a won review; both closures; ⭐ three claims in the SAME `claim_state`, one that waits for a correction, one with an open doubt and one that simply waits: the whole answer is equal but for `claim_case_id`; 404 for another member's claim.
- [x] **Task 3 — The page** (AC2 to AC6, AC8, AC9)
  - [x] 3.1 `apps/mobile/lib/request-status.ts`, pure: from the answer, whether its last read succeeded, and the certificate hook's state ⇒ `{ kind: 'none' } | { kind: 'document_needed' } | { kind: 'step', step, … } | { kind: 'closed' }`. "The certificate was read" is `freshRead != null` (`undefined` counts as unread), ⛔ `phase === 'ready'`: the phase goes back to `loading` on every focus and the line would blink.
  - [x] 3.2 `components/claim/RequestStatusLine.tsx`: `useMemberClaimStatusQuery` (the same key, so one request), the step as a heading, the sentence under it. The keys come from a `Record<RequestStep, …>`.
  - [x] 3.3 `shepherd.tsx`, from top to bottom: title, the line, the certificate notice, the contact card, the appeal card. The notice moves up so that it follows the headline; for a refused claim it renders nothing, so AC5 holds.
  - [x] 3.4 `closed`: the line and `<CallHelplineCTA label={t('closed.call')}>`; ⛔ the certificate notice while the line shows (if the step could not be read, the notice stays as today); ⛔ the button when the appeal card is there, which has its own. ⭐ `ShepherdContactCard` gets `hideWhenUnassigned`, set when the line shows `closed` or `completed`: with `not_assigned` it then renders nothing. *(Dated 2027-01-01, code review: now `unassigned` and `helplineButton`, decided by `requestPageView`.)* Every other state of the card stays.
  - [x] 3.5 `deriveAppealView`: `showReversed` only when `request_step === 'being_checked'`. The write after an ask (`setQueryData`) spreads the old answer: `null` stays `null`, which is right.
  - [x] 3.6 Tests with the real `t()` in both languages, in the pattern of `appeal-status-section-render.test.ts`: every step; step 2 and a closed request with nobody named, and with somebody; document needed before and after the upload marker; a failed re-read takes the line off and ⛔ the appeal card; each closure; a won review at step 2 and at step 3; a refused family's page compared with today's order. ⚠ Two files mock `use-death-certificate-status` with `{ notice: null, refetch }` and ⛔ `freshRead` (`appeal-status-section-render`, `appeal-family-section-render`): in the new tests the mock must carry `freshRead` as `null` and as a read, or DL7's rule is never tried.
  - [x] 3.7 The new files into `scope.code_globs` of `microcopy.yaml`.
- [x] **Task 4 — The words** (AC2, AC10 to AC13)
  - [x] 4.1 Both locale files, from the words file, Parts 0 to 5. ⛔ No own improvements. `status_line.approved` and `status_line.collection_open` may exist already (6.46).
  - [x] 4.2 A test beside `helpline-refusal-copy.test.ts` that reads the seven lines out of `-596` and the closed collection's out of `-770`, ⛔ typed a second time; and one that the three `reason_*` lines are still the first sentence of their parents (it exists: it must stay green). ⭐ The new test reads `.decision-log.md`, so it must also run on a change of texts only: add it to the `pii-scrape` job's vitest line in `.github/workflows/ci.yml`, and to its check in `scripts/ci-wiring/ci-wiring.test.ts`. That line holds `statement-refusal-copy` only: add `helpline-refusal-copy` too, which was forgotten.
  - [x] 4.3 The places that repeat the words (F11): `claim-correction-sms-templates.ts`, `suspicion-notice-sms-templates.ts` (`registeredText`), `claim-contact-wa-templates.ts`, templates 1 to 12 of `dlt-template-requests-6-19.md` (text and MSG91 column; its shape shares change: run the real `checkDltTemplateShape`), `dpdpa-consent-copy.ts` (⛔ its three retired texts), the six lines of `helpline-claims/i18n-en.ts` (a to f of the words file; ⛔ the operator's own five `helpline.intake.refused.*` reasons). The sheet's section *The cost per message* counts characters and parts for templates 1 to 12: count again. Known: the closure notice in Hindi goes from 4 parts to 3; the English appeal date (12) with the longest names from 1 to 2.
  - [x] 4.4 `claim-contact-agreement-copy.ts`: add `2026-12-31.v3-pending-story-0.13` (`namesWhatsapp: true`; `hiReviewed: true`: BigDev's reading counts as the review, `-768` item 15; the sentence must be the one quoted there, letter for letter; the `$comment.contact_agreement` marker goes in the same commit). ⛔ Touch v1 or v2.
  - [x] 4.5 The tests that pin old words (list in Dev Notes): replace the words, ⛔ loosen the test. The `$comment` lines that name a decision for a text gain the new id.
  - [x] 4.6 `long-texts.json`: lines leave with their texts (AC12).
- [x] **Task 5 — The check** (AC10, AC14)
  - [x] 5.1 `checkFamilyWord({ en, hi, classification, exceptions })` in `packages/i18n/scripts/lib.ts`, beside `checkLength` and shaped like it. English `/\bclaim/i`; Hindi `/(?<![\p{L}\p{M}])दाव(ा|े|ों)/u` (⛔ `\b`, F12; without the part in front, "पैदावार" is caught). Keys starting with `$` and admin-facing namespaces are ⛔ read.
  - [x] 5.2 `packages/i18n/claim-word-exceptions.json`: Part 6 of the words file, ⛔ more. Run it from `check-parity.ts`, printed with the others before the exit; add the file to that task's `inputs` in `turbo.json`, or a cached pass hides a change.
  - [x] 5.3 Tests in both directions (AC14), and one over the real files.
  - [x] 5.4 The rule for people: one bullet in `docs/tone-guide.md` §1, and the "Automated floor" row of §5.
- [x] **Task 6 — The Panel's answers:** recorded (`-770`); they are built in Tasks 1, 3 and 4. ⛔ Row `6-44a` is needed.
- [x] **Task 7 — Records**
  - [x] 7.1 Roster, dated lines only: Row 69 (c), with DL12's departure; (a) and (b) as they stand; Row 82 (d); Row 36 (the agreement has a v3; leg (a) is met by `-768` item 15 once it lands, (b) stays open); Rows 20 and 21 (the Hindi of the reminders changed and was read by BigDev on 2026-12-31, `-769`).
  - [x] 7.2 `deferred-work.md`: `14.1-P-2` closed by name; 6.46's item on the time after the close; the call scripts that keep "दावा" (row `6-50`).
  - [x] 7.3 `docs/disaster-window/README.md`: its two sentences that say a family is told nothing new. One row in the ad-hoc table of `docs/tone-review-checklist.md`.
- [x] **Task 8 — Proof.** ⛔ On the Mac: every test runs on the server `twt-test`.
  - [x] 8.1 Turn each guard off once and see its test fail, at least: the pool read, the pool order, the confirmed payment, found alive, the failed-read rule, the certificate marker, the good-news rule, each half of the word check. Say "proven red" only for those actually broken.
  - [x] 8.2 Emulator, Hindi and English, font 1.0 and 2.0: each step, document needed before and after an upload, closed, refused, a won review; step 2 with nobody named; the changed button and header title; the nominee pages. TalkBack does ⛔ hold the landing (`-568`).
  - [x] 8.3 `turbo` lint and typecheck, `pnpm microcopy:test`, the wording gate; then a green CI run on the pull request. ⇒ PR #470, run 53133388744, 57/57 on the exact tip `dcb82abd5`.

- [x] **Task 9 — The helpline's line for a closed collection** (AC15; `2027-01-01-785`; added 2027-01-01 on 6.46's landed code)
  - [x] 9.1 `collection_closed` after `collection_open` in `HELPLINE_ANSWERS` and `helplineAnswerOf` (`packages/domain/src/claim/helpline-answer.ts`), in `HelplineToldAnswer` (`packages/contracts`, pinned to the domain's tuple) and in the card's `LINE` (`HelplineAnswer.tsx`).
  - [x] 9.2 One rule for which pool speaks for a claim: `poolStateOfClaim` in `request-step.ts`, used by both. ⛔ A second copy (Task 0.1).
  - [x] 9.3 Tests: the table row by row; the phone and the app name the same step until the pool is `settled`; a real `closed` pool, alone and beside a settled and a spawned one; over HTTP ⛔ before the code and after it; the card's line in both languages.
- [x] **Task 10 — The rebase onto `main` `4087f6d9c`** (2027-01-01): in the Dev Agent Record.

### Review Findings

Code review 2027-01-01 (`bmad-code-review 6.44`; `origin/main` `4087f6d9c` to `94935d076`): six read-only reviewers in two parts (the line; the words); ⛔ test was run. Nothing of high severity. The built words equal the words file in both languages, compared by script.

**Decisions needed**
- [x] [Review][Decision] **CR-D1 — the two letters staff post to a family still say "claim"** — `certificate-reminders/i18n-en.ts` (`letter.mustSay`) and `correction-closure/i18n-en.ts` (`letters.mustSay`) dictate what a letter must say. The SMS for the same event says "request for support". Neither the words file, DL11 nor the deferred list names them. New words need BigDev's approval. ⇒ **A** (`2027-01-01-786` item 1): built.
- [x] [Review][Decision] **CR-D2 — may the certificate hook change?** — the story says ⛔ (Dev Notes, "What the changed files do today"). But steps 1 and 2 now wait for its read, which has ⛔ timeout: a hanging call means ⛔ line. And after an upload the headline "We need a document" stays until the next read lands; AC3 says "at once". [`apps/mobile/lib/use-death-certificate-status.ts`] ⇒ **A** (`-786` item 2): built; an answer that comes after the 15 seconds still lands.
- [x] [Review][Decision] **CR-D3 — the emulator pass (Task 8.2, AC9) is ticked but ⛔ complete** — by its own log, at font 2.0 Hindi lacks steps 1, 2, 4 and 5, English lacks steps 1, 3, 4 (open), 5, closed and refused; the page's short buttons (back to home, Call, WhatsApp) keep the fixed height that was changed elsewhere. ⇒ **A** (`-786` item 3): the missing steps were looked at, see *The fixes of the code review*. Nothing was cut; the short buttons stay as they are.

**Patches**
- [x] [Review][Patch] CR-P1 (medium) A closed request can show two helpline buttons: the contact card brings its own when it could not load, or when the named person has no phone or WhatsApp (AC6, DL9) [`apps/mobile/app/(claim)/shepherd.tsx`, `apps/mobile/components/claim/ShepherdContactCard.tsx`]
- [x] [Review][Patch] CR-P2 (medium) On a closed or completed request "Their name will appear here" flashes on opening and returns while the status re-read fails, because `isOver` is read from the line and ⛔ from the last good answer (AC6, DL9) [`apps/mobile/app/(claim)/shepherd.tsx`]
- [x] [Review][Patch] CR-P3 (medium) "You do not need to do anything" can stand over "This request has been closed" for up to about 31 seconds, when the certificate read lands before a slow status re-read [`apps/mobile/lib/request-status.ts`]
- [x] [Review][Patch] CR-P4 (medium) A line that changes while the page is open is ⛔ announced to a screen reader (checklist family 13 (d)) [`apps/mobile/components/claim/RequestStatusLine.tsx`]
- [x] [Review][Patch] CR-P5 (low) A version 3 agreement with ⛔ recorded language, or an unknown one, now counts as a basis for WhatsApp; the comment and the file header say it fails closed. Today's only writer always records the language [`packages/domain/src/claim/claim-contact-whatsapp-basis.ts`]
- [x] [Review][Patch] CR-P6 (low) The word check tests each language only for its own script: "claim" in a Hindi text and "क्लेम" pass. Its message and the tone guide also say more than it checks: it reads the locale files only [`packages/i18n/scripts/lib.ts`, `packages/i18n/scripts/check-parity.ts`]
- [x] [Review][Patch] CR-P7 (low) The new tone-guide bullet splits the "Short notices" list: two of its rules now hang under the word rule [`docs/tone-guide.md` §1]
- [x] [Review][Patch] CR-P8 (medium) The English WhatsApp certificate template now ends in its variable; the file's header says ⛔ body does, and Meta may refuse it. Correct the comment and put the question into roster Row 36 (the words stay) [`apps/jobs/src/scheduler/claim-contact-wa-templates.ts`]
- [x] [Review][Patch] CR-P9 (low) The DLT sheet still says the Hindi of templates 1 to 6 is not reviewed [`docs/launch-gate-inventory/dlt-template-requests-6-19.md`]
- [x] [Review][Patch] CR-P10 (low) The Hindi half of the "F6" test can hardly fail: its pattern is tied to the end of the page's text, where the home button stands [`apps/mobile/tests/unit/request-status-render.test.ts`]
- [x] [Review][Patch] CR-P11 (low) The leg named "over a v2 agreement" seeds version 3, so an ignored tick over a real version 2 is ⛔ tested [`packages/domain/tests/integration/claim/claim-contact.spec.ts`]
- [x] [Review][Patch] CR-P12 (low) The leg named "rejected only" never writes a rejected payment (Task 1.3) [`packages/domain/tests/integration/claim/request-step.spec.ts`]
- [x] [Review][Patch] CR-P13 (low) AC7 names five reasons for waiting, the test compares three: a review by nine trustees and a check of the death are missing [`apps/api/tests/integration/claims/request-step.spec.ts`]
- [x] [Review][Patch] CR-P14 (low) Helpline tests: one title says a closed collection is ⛔ on the list (since Task 9 it is; the leg forces `settled`), and "found alive" is ⛔ tried with a `closed` pool [`apps/api/tests/integration/claims/helpline-answer.spec.ts`, `packages/domain/tests/integration/claim/helpline-answer.spec.ts`]
- [x] [Review][Patch] CR-P15 (low) The five changed certificate lines of the helpline page are pinned by ⛔ test [`apps/admin/src/modules/helpline-claims/i18n-en.ts`]
- [x] [Review][Patch] CR-P16 (low) Two comments made untrue: the agreement's Hindi "is ⛔ yet reviewed" and the family's line quoted with "claim" [`apps/jobs/src/boot.ts`, `apps/api/src/modules/claims/claims.nominee-bank.handlers.ts`]
- [x] [Review][Patch] CR-P17 (low) Records: Row 20 and `$comment.correction_chase` say both SMS texts got shorter (the reminder got longer: 181 to 184, Hindi 171 to 177); Row 60 (b) has ⛔ line for the changed Hindi sentence; the File List lacks five files; the i18n README does ⛔ name the word check; the tone review row counts 15 new lines, 13 since the rebase

**Deferred** (`deferred-work.md`, `6.44-D9` to `D15`)
- [x] [Review][Defer] `6.44-D9` The consent about hiding an illness still says "claim" / "दावा"; so does an unused alert text [`packages/domain/seed/niyamavali-v1-clauses.sql`, `packages/channels/src/render.ts`] — deferred, pre-existing
- [x] [Review][Defer] `6.44-D10` The contact card is read once, while the line above it is read again [`apps/mobile/components/claim/ShepherdContactCard.tsx`] — deferred, pre-existing
- [x] [Review][Defer] `6.44-D11` A `settled` claim reads "complete" also while a second collection is open [`packages/domain/src/claim/request-step.ts`] — deferred, ⛔ reachable before row 7-15
- [x] [Review][Defer] `6.44-D12` A request that ended with ⛔ line, nobody ever named, still promises a name [`apps/mobile/app/(claim)/shepherd.tsx`] — deferred, beside `6.44-D3`
- [x] [Review][Defer] `6.44-D13` Three lines of the Panel read awkwardly — deferred, a change is the Panel's
- [x] [Review][Defer] `6.44-D14` A local `turbo` test run does ⛔ notice a change of the decision log [`turbo.json`] — deferred, pre-existing; CI is ⛔ affected
- [x] [Review][Defer] `6.44-D15` Rare moments on the page when a reading is slow or comes at a bad time (found while the fixes were read) — deferred

## Dev Notes

### Do not
- add a table, a migration, a flag, a permission key, a push or a text message on a change of step (⛔ asked of the Panel);
- show a date, a count, an amount, a reason for waiting, or who is checking;
- read *Document needed* from the state `documents_pending`: it means the document has ARRIVED (`-596` item 5);
- emit `claim.settled`, or read it as the only sign of completion;
- translate a second time what the words file has, or swap the word in `$comment`s, keys, code, API error codes, staff pages or the rulebook seed.

### Traps
1. **Two readings, one page.** The step and the certificate come from two requests. Until the certificate was read, steps 1 and 2 show nothing (DL7); the other steps do ⛔ wait for it.
2. TanStack keeps the old data after a failed re-read and sets `status: 'error'`. The appeal card shows it on purpose; the line must ⛔ (`isSuccess`, ⛔ `data !== undefined`). Until the query's one retry has failed too, the status still reads `success`: that is accepted.
3. `useMemberClaimStatusQuery` will have two users on the page. Both re-read on focus with `cancelRefetch: false`, so one request goes out; keep it so, and pin it with a call count.
4. A request can go BACK from step 3 to 2 (`claim.nominee_disqualified` and its two siblings) and from 2 to refused. ⛔ "Never goes back" logic, ⛔ a remembered highest step.
5. A request approved by the vote and then sent to the nine trustees keeps `state_trustee_approved` and reads *Approved*. That is the ruled reading (⛔ named); 6.42's text counts it the same way.
6. `status_line.collection_closed` is a seventh value of the tuple, ⛔ a sixth step: the title line says 4 of 5 for it and for `collection_open`.
7. A label that is a sentence in Hindi: a Tamagui button cuts its text to one line on Android. `shepherd.entry` is longer now: `height="auto"`, `noTextWrap` and its own `<Text>`, as `AppealStatusCard` does. The header title `screenBar.claim` too: look at it at 2.0.
8. The SMS words must equal the sheet, the registry and `t()` byte for byte; the lockstep tests say so in three files. `{helpline}` is ⛔ the last word of the new closure text, on purpose.
9. "Request" / "अनुरोध" has older meanings: a helpdesk question, a correction, a review of a member's standing. Those texts stay as they are, but for the one the words file names (text 77).
10. A comment holding two asterisks followed by a slash closes a block comment. The microcopy gate reads comments and test ids of the files in its scope.

### Files

| Change | Files |
|---|---|
| New | `packages/domain/src/claim/request-step.ts` · `apps/mobile/lib/request-status.ts` · `apps/mobile/components/claim/RequestStatusLine.tsx` · `packages/i18n/claim-word-exceptions.json` · tests |
| Changed, code | `packages/domain/src/claim/index.ts` · `packages/domain/src/contribution/read.ts` · `packages/contracts/src/claims/appeal.ts` · `packages/api-client/src/index.ts` · `apps/api/src/modules/claims/{claims.appeal.handlers,claims.appeal.routes}.ts` · `apps/mobile/components/claim/{AppealStatusSection.tsx,useMemberAppealStatusQuery.ts,member-appeal-status-cache.ts}` (the last two renamed) · `apps/mobile/lib/session-context.tsx` · `apps/mobile/app/(claim)/shepherd.tsx` · `apps/mobile/lib/appeal-status.ts` · `apps/mobile/components/claim/{ClaimPointOfContactEntry,ShepherdContactCard}.tsx` · `.github/workflows/ci.yml` · `scripts/ci-wiring/ci-wiring.test.ts` · `packages/i18n/scripts/{lib,check-parity}.ts` · `turbo.json` · `microcopy.yaml` |
| Changed, words | `packages/i18n/locales/{en,hi}/{claim,common,helpdesk,field_worker_app}.json` · `packages/i18n/long-texts.json` · the places of Task 4.3 and 4.4 |

**Tests that hold old words** (searched for the Hindi word and the commonest English phrases; run the suites for the rest): `apps/mobile/tests/unit/{appeal-status-section-render,claim-contact,claim-member-name,closed-copy-resolves,joining-wait-family-copy-resolves,panel-473-family-copy-resolves,refile-copy-resolves,top-bar-titles-render}.test.ts` · `apps/jobs/tests/{claim-correction-sms-templates,suspicion-notice-sms-templates,claim-contact-ladder-whatsapp,claim-correction-reminders-live,claim-certificate-reminders-live,claim-suspicion-notices-live}.test.ts` · `apps/api/tests/unit/{dpdpa-consent-copy,claim-contact-copy}.test.ts` · `apps/api/tests/integration/claims/{claim-contact,dpdpa-consent}.spec.ts` · `apps/admin/tests/{helpline-claim-contact,helpline-bank-details,helpline-claim-page}.test.tsx` · `packages/channels/tests/{dlt-variables,sms-preflight,providers}.test.ts`.
⛔ To change: `claim-answer-sms-templates`, `claim-suspicion-staff-emails-live`, `staff-email-client`, `nominee-finding`, `medical-disclose`, `questionnaires.test.ts` (the neighbours' note).

**What the changed files do today, and must go on doing**
- `claims.appeal.handlers.ts` `getMemberStatus`: one scope transaction; the ownership check is FIRST (404, no oracle); who may ask is the write's own guard. Add one read, ⛔ touch the rest.
- `shepherd.tsx`: `KeyboardAvoidingView` counts from the measured top of the screen, the scroll view keeps taps while the keyboard is up (6.43's text box), `openingRef` lets one press open one upload page. Moving the notice must leave all three alone.
- `appeal-status.ts`: a refusal's first line, the review line of a won review still being looked at (`being_reviewed_again`), a claim refused AGAIN after a won review (⛔ "Good news"), closures without an offer to appeal. Only `showReversed` narrows.
- `use-death-certificate-status.ts`, `death-certificate-view.ts`: the upload marker, 24 hours, the server wins when it has moved on. Read them; ⛔ change them. ⭐ *Dated 2027-01-01:* the first was changed after all, by `-786` item 2.

**Shared files** ⭐ *Dated 2027-01-01:* 6.46, 7.25, 13.9a and 5.15 have all LANDED; this story is the later lander and is rebased over them. What follows is as written before. **(Open branches, read 2026-12-31):** ⭐ **6.46** (its note RULED, `-767`; ⛔ built) adds two of the same keys and needs the same pool and found-alive reads; it also reads `appeal.reversed` on the phone. Best order: 6.46 first; either works. If this story lands first, add a dated line to 6.46's story: its DL5 can be answered now: the Panel was told that the helpline follows this answer (`-770`, *Our readings*). **7.25** (in review) changes the home page and `top-bar-titles-render.test.ts`. **13.9a** changes `common.json` and `field_worker_app.json`; **5.15** changes `common.json`. After every rebase run the new check: a text another story added may say "claim". Every open branch changes the records.

No library is added or upgraded, so no version research was needed. There is no `project-context.md` in this repository.

### Go-live items for BigDev

| # | What | Suggested |
|---|---|---|
| 1 | Counsel has read the lines and the word, both languages; BigDev has read the Hindi | Row 69 (a), (b): they exist |
| 2 | ✅ The Panel's answers: given (`-770`) | Row 69, a dated line at landing |
| 3 | The DLT sheet is sent only with the new words of templates 1 to 12 | A line on the sheet itself |

### Previous work to read first
`6-40…`: how the appeal card came onto this page, and its findings on stale readings. `6-43…`: the page's keyboard and focus traps. `2-8…`: how the length check was built and tested both ways, and that "Hindi is fine" was asked for with all texts in view. `6-46…` (in its worktree): the same table for the phone.
The commonest finding in those reviews: a guard copied without its test, and a comment or reason that says something untrue.

### Project Structure Notes
The rule and its read live in `packages/domain/src/claim/`; the phone's part is pure logic in `apps/mobile/lib/` with a thin component; words in `packages/i18n/locales`. One departure from a record: DL12 against roster Row 69 (c).

### References
- `.decision-log.md`: `-596`, `-593`, `-592`, `-714`, `-755`, `-536`, `-656`, `-698`, `-728`, `-192`, `-652`, `-625`, `-637`, `-318`, `-767`
- `_bmad-output/planning-artifacts/epics.md` § Story 6.44; `proposal-2026-12-16-family-claim-status-tracker.md` (⚠ its map predates F2); roster Rows 36, 69, 82
- Code: named in F1 to F12

## Questions for BigDev

1. DL1 to DL14: **approved** (`2026-12-31-768`). The words file, Parts 0 to 2: **approved** (`2026-12-31-769`).
2. Does BigDev's reading of the Hindi of the agreement's version 3 count as the review of roster Row 36 (a)? **Yes** (`-768` item 15).
3. Should the call scripts about fraud say "अनुरोध" too? **Yes, in a row of their own**, `6-50` (`-768` item 16).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 6.44`, 2026-12-31.

### Debug Log References

- **Where things ran.** Every test on the server `twt-test` (own folder, container `twt-6-44-pg`, six copies of the migrated database, so parts run side by side). The emulator pass on the Mac's `Pixel_9`, with the real API (seeded by a throwaway spec, ⛔ committed) and Metro on the server.
- **Proven red** (each guard broken once in its own copy of the package; 17 of 17 turned their own legs red): the pool read · the pool order · the confirmed payment · the reversal of a payment · found alive · the pool's own Pariwar filter · the failed-read rule · the certificate not yet read · document needed · "an upload is allowed" · the good-news rule · the closed request said twice · nobody named · two helpline buttons · the English half of the word check · its Hindi half (written with `\b`, as F12 warns) · what may stand before the Hindi word.
- **The query plan** of the payment check, as `twt_app` on PostgreSQL 16.16: both indexes of migration `0185`, the reversal's reference as a key. The first fixture proved nothing (its pool held every event of the table, so any index would do); it is now one pool of forty, and sequential scans are ⛔ switched off.
- **Two specs named "version 2" but seeded the CURRENT agreement**, so version 3 turned them red: they now pin version 2 by its id and have a leg for version 3.
- **A 404 for the wrong reason, met twice while renaming** (`appeal-family-routes.spec.ts`: three POSTs with an empty path, and one second call): the check of `claim.not_found` caught what the status alone would not.

- **Full regression, on the server.** *2026-12-31, commit `4e1bb02da`:* build, lint and typecheck (42 of 42 tasks), the 39 other gates of `ci-local.sh`, `apps/api` 5,363, `packages/domain` 11,898, `apps/public` 905, `packages/channels` 474. `apps/mobile` 4,511, again after the last change to it. *2027-01-01, commit `9ece29104`, the final code:* `apps/api`, `packages/domain`, `apps/public`, `apps/admin` 4,216, `packages/contracts` 2,187 and the small packages again. Reds, each looked into:
  - *Mine, fixed:* `claim-correction-send.test.ts` still expected "Claim" (`9ece29104`).
  - *⛔ Mine:* four live tests of `apps/jobs` since the new year (`6.44-D8`). With the fix branch's test files over this story's code they pass.
  - *Load:* three time-outs (`upload-core.spec.ts` two, `import-workplaces.spec.ts` one); both files pass alone, 28 and 14.
  - *My split of the suite:* `integrity-check.test.ts` red in one of three parts on a fresh database; it passes alone and in the whole suite.
- **Emulator pass (Task 8.2), `Pixel_9`, 2026-12-31**, the page opened by its link and from Home; after each change of state the app went to the back and to the front, and the page had read again each time (AC8).
  - *Hindi, 1.0:* steps 1, 2, 3, 4 (open), 4 (closed), 5; settled with ⛔ confirmed payment (⛔ line); closed; refused; a won review at step 2 ("Good news") and at step 3 (⛔ "Good news"); step 2 with nobody named; document needed, then a REAL upload of a PDF with the nominee's code ⇒ step 2 back at once, while the server had ⛔ read the file yet.
  - *Hindi, 2.0:* step 3, closed, refused, document needed, the Home button, the header title, the locked nominee page. *English, 1.0:* steps 1 to 5 but "closed collection", closed, refused, a won review at step 3. *English, 2.0:* step 2 with a won review, collection closed, document needed.
  - *Found and fixed there (AC9):* the helpline sentence under the upload button was cut to one line (Hindi, already at 1.0); the vowel signs of the page's headings were cut at 2.0; the upload button pressed its words against its edge at 2.0. Looked at again after each fix.
  - *Staged:* the states were set in the database; the Home button was pointed at the seeded request on the server's copy only (⛔ committed). The nominee pages were looked at in Hindi at 2.0 only. **TalkBack: not run (non-blocking, `-568`);** that the step and its sentence come before the notice is asserted in the render test by their order in the page, ⛔ heard.

### Completion Notes List

- 2026-12-31 (create-story): Ultimate context engine analysis completed - comprehensive developer guide created. Written from the code and the rulings; nothing was run.
- **Built, 2026-12-31.** (1) The status read moved to `GET …/status`, a commit of its own. (2) `request_step`, worked out on the server. (3) The line on the family's page. (4) 92 texts: 15 new, 77 changed, carried from the words file by a script, ⛔ typed; the script first compared every "Today" with the locale files (⛔ difference). (5) The check for the word in the wording gate.
- **Beyond the letter of the tasks, and why:**
  - `CallHelplineCTA` (shared): its low-emphasis form now wraps. AC9 asks that nothing on the page is cut, and the certificate notice's helpline sentence was cut in Hindi at the NORMAL letter size (older than this story). It is used on about 35 surfaces; its prominent form is untouched.
  - The page's headings got a taller `lineHeight` (Hindi vowel signs were cut at 2.0).
  - The CI check of the texts-only line now finds every test in `packages/i18n/tests` that reads the decision log, so the next one cannot be forgotten as 6.41's was.
- **For BigDev, ⛔ blocking:**
  - ⚠ Template 11, the HINDI text with the last date to appeal, costs 3 parts, today 2, with an ordinary name. The Panel's note named only the English one, with a very long name (`6.44-D4`).
  - ⚠ From the landing on, a claimant who agrees in Hindi (version 3) may be written to on WhatsApp once that is switched on (`-768` item 15; roster Row 36 (h) still holds it).
  - `6.44-D5`, `6.44-D6`: two sentences seen on the emulator that fit badly together; words, so ⛔ changed.
- **Task 8.3 is open on purpose:** its last part is a green CI run on the pull request, and there is ⛔ pull request yet (it comes after the code review). Lint, typecheck, `microcopy:test` and the wording gate are green on the server. ⭐ *2027-01-01:* the fix of the new-year tests IS on `main` (`8104dce19`), so `6.44-D8` no longer holds the pull request.
- **6.46** landed first (PR #463). One copy of the two keys is kept, and one pool order (Task 9.2).

### The rebase onto `main` `4087f6d9c` (2027-01-01)

Checked first, by reading, against the 206 commits `main` had gained; then rebased, ⛔ pushed. Backup: branch `backup/6-44-pre-rebase-2027-01-01`. Every commit keeps its changed lines; only `a23c201c4` was resolved by hand:
- **Both `claim.json`:** `status_line.approved` and `.collection_open` existed on both sides with the same words: one copy of each. ⚠ No gate catches a key that stands twice; looked for by script.
- **The texts-only CI line** names FIVE tests now: `statement-page-copy` (7.25) and `helpline-answer-copy` (6.46, forgotten on `main`) joined. This story's own check in `ci-wiring.test.ts` finds a forgotten one.
- **Looked at, ⛔ change needed:** no text `main` added or changed says "claim" / "दावा" to a family; nothing still uses the old names or the old address; a file the safety scan (7.23) refuses is never marked as sent, so *Document needed* stays true.
- **Tested on the server, in parts side by side, each database part on its own freshly migrated database:** build, lint and typecheck of every package; `packages/i18n` 246, the wording gate, `microcopy:test`, `ci-wiring` 31, `packages/contracts` 2,197; `packages/domain` the claim tests, unit and live, 3,019; `apps/api` unit 1,954 and the claim routes 1,033; `apps/admin` 4,270; `apps/mobile` 4,985; `apps/jobs` 2,970; the friction check against `main`. ⛔ Run: the other live suites of `packages/domain` and `apps/api`, `apps/public`, `packages/channels`; the pull request's CI runs them.
  - Red once: 6.46's *"by a paid one; still after THAT one's collection has closed"* expected ⛔ line for the paying request; it has one now (`-785`), and the test says so. The four specs of the rule, lint and typecheck of `packages/domain` were run again after that change.
  - `restoration-discipline-production-path-live` runs only on a database named `twt_dev`; run there, green.
  - Proven red, each alone in its own copy: the line given also once the pool is settled · ⛔ line for a closed pool · the pool order (red in the app's spec AND the phone's).
- Where a record written before this cites a commit of this story, read it through this table:

| Before | After | What |
|---|---|---|
| `8de90c5bd` | `a5cc3f141` | note(6.44): Panel routing note WRITTEN, not sent |
| `6881548c1` | `6a73e1bd2` | story(6.44): created and validated, v1.1, row ready-for-dev; the words |
| `25a8bce68` | `4a886a64d` | records(6.44): the validation's ledger letter cy -> cz (6.46 took cy); |
| `b3278eb20` | `42210b4e3` | decision(-768): Story 6.44's DL1 to DL14 as proposed; BigDev's reading |
| `8facbdb98` | `007b1ef5f` | records(6.44): DL1 to DL14 approved (-768), story v1.2; new row 6-50 f |
| `70f34ef9b` | `2a81358a0` | decision(-768): dated line |
| `61542b4c8` | `0c0f7f991` | records(6.44): story v1.3 |
| `0fac2dc1f` | `16ccbbbbb` | records(6.44): story v1.4 |
| `aeb6a974b` | `26488b23a` | note(6.44): the Panel note is SENT (BigDev), three questions, not rule |
| `8323c9d66` | `8554d7cc5` | decision(-769): Story 6.44's words approved in both languages, Parts 0 |
| `88837513c` | `b9d7edf05` | records(6.44): the words approved (-769), the Panel note sent; story v |
| `2606fb955` | `8278657a5` | decision(-770): Trustee-ratified |
| `f8bc7ea56` | `cca800b15` | note(6.44): the ruling block filled (-770: Q1 A, Q2 A, Q3 A); the ques |
| `51e0eb81a` | `2b1062638` | records(6.44): the Panel's ruling carried into the story, all A (-770) |
| `b3ac2bb6f` | `7d730ff21` | records(6.44): the question for counsel WRITTEN, not sent |
| `76cd4f086` | `53633d6f0` | records(6.44): dev-story started |
| `be882ae49` | `caa2bb8f7` | refactor(6.44): the family's status read moves from GET .../appeal to  |
| `eb7b8ab95` | `c6f729169` | feat(6.44): the server works out which of the five steps a request is  |
| `062e5c4fb` | `fde1d467b` | feat(6.44): "request for support" for "claim" in 77 texts, both langua |
| `402f2571e` | `2656deb81` | feat(6.44): the wording gate fails a member-facing text that says "cla |
| `a23c201c4` | `9780fb60c` | feat(6.44): a family's request page starts with the step it is at, or  |
| `97b268fb3` | `eadee2973` | fix(6.44): nothing on the family's request page is cut |
| `4e1bb02da` | `05f58374c` | records(6.44): roster Rows 20, 21, 23, 36, 69, 82; 14.1-P-2 built; 6.4 |
| `7a5fb2a77` | `8a522a53b` | fix(6.44): the certificate notice's upload button keeps its words whol |
| `9ece29104` | `906609145` | test(6.44): the correction reminder's own test expects the new first w |
| `ed6d4aa8e` | `48f1d9bfb` | records(6.44): built |
| `c04a43fc0` | `0fce510c5` | decision(-785): Story 6.44 also builds the helpline's line for a close |

### The fixes of the code review (2027-01-01)

- **Built:** CR-D1 to D3 and CR-P1 to P17. ⭐ Who stands on the page, and who brings the helpline button, is now decided in ONE pure function, `requestPageView` (`apps/mobile/lib/request-status.ts`): on a closed request exactly one button, whichever reading is in, late or failed (a test walks all 92 combinations).
- **Who read the fixes** (family 14; all agents, ⛔ a person):
  - Three read the first version. CR-P1, P2 and P4 were half done; one state left a finished request's page empty. The page was then reworked.
  - A fourth, new to it, read the rework: one medium finding, built (the race of CR-P3, for a refusal), and low ones.
  - A fifth, new to it, read the final code: six low findings. ⛔ Behaviour was changed after that reading: one comment and one test title corrected, two tests added, one deferred entry reworded, the two leftovers put into `6.44-D15`. Those last edits and these records were read by ⛔ other than their author.
- **Found by an older test, ⛔ by a reader:** the rework first mounted the appeal card only once the answer was in, which sent a second status request on each opening. It is always mounted again, and a test counts the requests.
- **Proven red,** each alone in its own copy: 21 broken guards, each turned its own tests red. 9 of them were of the first version, parts of which were then reworked; the rework's own were broken again.
- **Tested on the server,** in parts side by side, each database part on its own fresh database: `apps/admin` 4,277; `apps/api` the claim routes 1,034 and unit 1,954; `packages/domain` the claim tests 3,020; `packages/contracts` 2,197; `packages/i18n` 253; `apps/jobs` 2,971; `microcopy:test` 453; `ci-wiring` 31; the wording gate; lint and typecheck. `apps/mobile` 5,011 on the final behaviour; after the two added tests only the four files of this page (118), lint and typecheck. ⛔ Run: the other live suites of `packages/domain` and `apps/api`, `apps/public`, `packages/channels`; the pull request's CI runs them.
- **The emulator pass (CR-D3),** `Pixel_9`, the real API on the server; the states were set in the database. *Hindi, 2.0:* steps 1, 2, 4 (open), 4 (closed), 5, a won review at step 2. *English, 2.0:* steps 1, 3, 4 (open), 5, closed, refused. *English, 1.0:* collection closed, step 2 with nobody named, document needed, then a REAL upload of a PDF with the nominee's code ⇒ step 2 back, and announced once. A closed request whose named contact has ⛔ number: one button; with the API frozen, 36 seconds later the line was gone and one button was left. Nothing was cut.
  - ⛔ Seen: that the step comes back BEFORE the server answers (the API was to be frozen right after the upload; the freeze did ⛔ happen): proven by a test only. The nominee pages in English. TalkBack was ⛔ run (`-568`); the announcement was read from the system's events.

### File List

**New**
- `_bmad-output/implementation-artifacts/6-44-family-claim-status-line-and-request-for-support-word.md`
- `apps/api/tests/integration/claims/request-step.spec.ts`
- `apps/api/tests/unit/request-step-lockstep.test.ts`
- `apps/mobile/components/claim/RequestStatusLine.tsx`
- `apps/mobile/components/claim/member-claim-status-cache.ts`
- `apps/mobile/lib/request-status.ts`
- `apps/mobile/tests/unit/request-status-render.test.ts`
- `apps/mobile/tests/unit/request-status.test.ts`
- `packages/domain/src/claim/request-step.ts`
- `packages/domain/tests/claim/request-step.test.ts`
- `packages/domain/tests/integration/claim/request-step.spec.ts`
- `packages/i18n/claim-word-exceptions.json`
- `packages/i18n/tests/family-word.test.ts`
- `packages/i18n/tests/status-line-copy.test.ts`

**Renamed**
- `apps/mobile/components/claim/member-appeal-status-cache.ts (removed: renamed)`
- `apps/mobile/components/claim/useMemberAppealStatusQuery.ts → apps/mobile/components/claim/useMemberClaimStatusQuery.ts`

**Changed**
- `.github/workflows/ci.yml`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `apps/admin/src/modules/helpline-claims/i18n-en.ts`
- `apps/admin/tests/helpline-claim-contact.test.tsx`
- `apps/admin/tests/helpline-claim-page.test.tsx`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/src/modules/claims/claims.appeal.routes.ts`
- `apps/api/src/modules/claims/dpdpa-consent-copy.ts`
- `apps/api/tests/integration/claims/_lapsed-fee-world.ts`
- `apps/api/tests/integration/claims/appeal-family-routes.spec.ts`
- `apps/api/tests/integration/claims/appeal.spec.ts`
- `apps/api/tests/integration/claims/claim-contact.spec.ts`
- `apps/api/tests/integration/claims/correction-closure.spec.ts`
- `apps/api/tests/integration/claims/dpdpa-consent.spec.ts`
- `apps/api/tests/integration/claims/lapse-exception-routes.spec.ts`
- `apps/api/tests/unit/claim-contact-copy.test.ts`
- `apps/jobs/src/scheduler/claim-contact-wa-templates.ts`
- `apps/jobs/src/scheduler/claim-correction-sms-templates.ts`
- `apps/jobs/src/scheduler/suspicion-notice-sms-templates.ts`
- `apps/jobs/tests/claim-certificate-reminders-live.test.ts`
- `apps/jobs/tests/claim-contact-ladder-whatsapp-live.test.ts`
- `apps/jobs/tests/claim-contact-ladder-whatsapp.test.ts`
- `apps/jobs/tests/claim-correction-reminders-live.test.ts`
- `apps/jobs/tests/claim-correction-sms-templates.test.ts`
- `apps/jobs/tests/claim-suspicion-notices-live.test.ts`
- `apps/jobs/tests/suspicion-notice-sms-templates.test.ts`
- `apps/mobile/app/(claim)/shepherd.tsx`
- `apps/mobile/components/claim/AppealStatusSection.tsx`
- `apps/mobile/components/claim/ClaimPointOfContactEntry.tsx`
- `apps/mobile/components/claim/ShepherdContactCard.tsx`
- `apps/mobile/components/common/CallHelplineCTA.tsx`
- `apps/mobile/lib/appeal-status.ts`
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/tests/unit/appeal-family-section-render.test.ts`
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts`
- `apps/mobile/tests/unit/appeal-status.test.ts`
- `apps/mobile/tests/unit/claim-contact.test.ts`
- `apps/mobile/tests/unit/claim-member-name.test.ts`
- `apps/mobile/tests/unit/closed-copy-resolves.test.ts`
- `apps/mobile/tests/unit/death-report-copy-resolves.test.ts`
- `apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts`
- `apps/mobile/tests/unit/panel-473-family-copy-resolves.test.ts`
- `apps/mobile/tests/unit/refile-copy-resolves.test.ts`
- `apps/mobile/tests/unit/top-bar-titles-render.test.ts`
- `docs/disaster-window/README.md`
- `docs/launch-gate-inventory/dlt-template-requests-6-19.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/tone-guide.md`
- `docs/tone-review-checklist.md`
- `friction-budget.md`
- `microcopy.yaml`
- `packages/api-client/src/index.ts`
- `packages/contracts/src/claims/appeal.ts`
- `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/domain/src/claim/claim-contact-agreement-copy.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/contribution/read.ts`
- `packages/domain/tests/claim/claim-contact-whatsapp-basis.test.ts`
- `packages/domain/tests/integration/claim/claim-contact.spec.ts`
- `packages/domain/tests/integration/claim/contact-ladder-whatsapp.spec.ts`
- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/en/field_worker_app.json`
- `packages/i18n/locales/en/helpdesk.json`
- `packages/i18n/locales/hi/claim.json`
- `packages/i18n/locales/hi/common.json`
- `packages/i18n/locales/hi/field_worker_app.json`
- `packages/i18n/locales/hi/helpdesk.json`
- `packages/i18n/long-texts.json`
- `packages/i18n/scripts/check-parity.ts`
- `packages/i18n/scripts/lib.ts`
- `scripts/ci-wiring/ci-wiring.test.ts`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`
- `turbo.json`
- `apps/jobs/tests/claim-correction-send.test.ts`
- `apps/mobile/components/claim/DeathCertificateNotice.tsx`
- Records, left out of this list until the code review: `.decision-log.md` · `_bmad-output/planning-artifacts/epics.md` · and, new, the words file, the Panel note and the counsel question (`_bmad-output/planning-artifacts/`)
- The code review, changed: `apps/admin/src/modules/certificate-reminders/i18n-en.ts` · `apps/admin/src/modules/correction-closure/i18n-en.ts` · `apps/admin/tests/certificate-reminders.test.tsx` · `apps/admin/tests/correction-closure.test.tsx` · `apps/api/src/modules/claims/claims.nominee-bank.handlers.ts` · `apps/jobs/src/boot.ts` · `apps/jobs/tests/claim-contact-wa-templates.test.ts` · `apps/mobile/lib/use-death-certificate-status.ts` · `packages/contracts/src/claims/nominee-bank.ts` · `packages/domain/src/claim/claim-contact-whatsapp-basis.ts` · `packages/i18n/README.md`; new: `apps/admin/tests/helpline-certificate-lines.test.ts` · `apps/mobile/tests/unit/use-death-certificate-status.test.ts`
- Task 9: `packages/domain/src/claim/helpline-answer.ts` · `packages/contracts/src/claims/helpline-answer.ts` · `apps/admin/src/modules/helpline-claims/HelplineAnswer.tsx` · `packages/domain/tests/claim/helpline-answer.test.ts` · `packages/domain/tests/integration/claim/helpline-answer.spec.ts` · `apps/api/tests/integration/claims/helpline-answer.spec.ts` · `apps/admin/tests/helpline-answer.test.tsx`

## Change Log

| Date | Version | What |
|---|---|---|
| 2027-01-01 | 1.11 | LANDED on `main` by fast-forward (PR #470, 34 commits, `4087f6d9c..dcb82abd5`); the PR's run 53133388744 and `main`'s run 53135156277, both 57/57. `review` → `done`. ⛔ Go-live: roster Row 69 (a) counsel and (b) BigDev's reading of the Hindi. What follows: row `6-52` (`2027-01-01-787`) |
| 2027-01-01 | 1.10 | Code review (`bmad-code-review 6.44`): 3 decisions, all A (`2027-01-01-786`), and 17 fixes, built; `6.44-D9` to `D15` deferred. The page's rules stand in one function. The missing emulator looks done. Stays `review`: the pull request and its CI run are to come |
| 2027-01-01 | 1.9 | Validated again, as built, against `main` `4087f6d9c`, and rebased onto it. The helpline's line for a closed collection, which this story and 6.46 had each left to the other, is built here (`2027-01-01-785`; AC15, Task 9). `6.44-D1`, `6.44-D8` and `6.46-D1` discharged or narrowed. Stays `review` |
| 2027-01-01 | 1.8 | Built (`bmad-dev-story 6.44`): `in-progress` → `review`. Tasks 0 to 7, 8.1 and 8.2 done; 8.3 waits for the pull request. `6.44-D1` to `D8` in `deferred-work.md` |
| 2026-12-31 | 1.7 | The counsel question written (Task 0.5), ⛔ sent. Of Task 0 only 0.1 is left |
| 2026-12-31 | 1.6 | The Panel ruled all three A (`2026-12-31-770`): the word in eight more messages, shorter refusal lines, the line for a closed collection as part of step 4. DL5 discharged, Task 6 done, row `6-44a` not needed |
| 2026-12-31 | 1.5 | The words approved in both languages (`2026-12-31-769`); the Panel note sent, ⛔ ruled. Of Task 0 are left: 0.1 (rebase, numbers) and 0.5 (the counsel question) |
| 2026-12-31 | 1.4 | "Is there a confirmed payment?" is asked through the indexes of migration `0185` and stops at the first, in place of a count over the events (Tasks 1.2, 1.3). DL6 and DL12 looked at again and kept |
| 2026-12-31 | 1.3 | The family's status read moves from `GET …/appeal` to `GET …/status`, a commit of its own (Task 2.0; `-768`, dated line). The order to regenerate `openapi/v1.yaml` is gone: the route is not in it |
| 2026-12-31 | 1.2 | DL1–DL14 approved as proposed; the agreement's version 3 is built as reviewed; the fraud call scripts get row `6-50` (`2026-12-31-768`). The words file is ⛔ approved yet |
| 2026-12-31 | 1.1 | Validated. PQ1 has eight messages: two texts ratified by `-637` and one quoted in `-318` stood in BigDev's list. "Completed" needs a confirmed payment (F4, DL4). The contact card no longer contradicts step 2 or a closed request (F6, DL9). A sixth helpline line. `-767` taken in. The test of equal answers made possible; the certificate mock; the new test runs on a change of texts only; two texts whose "request" was ambiguous; the Hindi pattern; costs, test files and open branches completed |
| 2026-12-31 | 1.0 | Created: `backlog` → `ready-for-dev`. DL1–DL14 and the words proposed; PQ1 to PQ3 are the Panel's, in one note, ⛔ sent; none blocks the build |
