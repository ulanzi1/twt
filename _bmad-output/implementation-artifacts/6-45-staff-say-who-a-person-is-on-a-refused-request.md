---
baseline_commit: 951b769e8
---
# Story 6.45: Staff Can Say Who a Person Is on a Refused Request Too

Status: done

<!-- v1.0 - 2026-12-31 by bmad-create-story. Worktree `.claude/worktrees/6-45-refused-request-answer`, branch `story/6-45-staff-say-who-a-person-is-on-a-refused-request`
(its upstream is origin/main: push with an explicit refspec), on `main` = `951b769e8` since the rebase of 2026-12-31 (written on `4de35a6e2`). v1.1 - 2026-12-31: validated; Tasks 1 to 3 and the DL3 guard were tried in a throwaway copy on a live database (domain only; the api, admin and jobs suites were not run). v1.2 - 2026-12-31: a second validation, reading only. v1.3 - 2026-12-31: DL1-DL8 and S1-S5 APPROVED by BigDev (`2026-12-31-748`). v1.7 - 2026-12-31: PQ2 (b), ruled B, is built HERE (BigDev: "yes"); DL9, tried on a live database, APPROVED (`2026-12-31-751`).
PQ1 and PQ2 are the Panel's, in one note, RULED 2026-12-31 (`2026-12-31-750`): Q1 B, Q2 (a) A, Q2 (b) B. DL3 (b) has ended with it; DL9 takes its place.

NUMBERS (read 2026-12-31 over every local branch and worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: this story's are `2026-12-31-748`, `-750`, `-751` (`-745` to `-747` are on the 7.18 branch, `-749` on another).
  - Migrations, permission keys, event types, DLT templates, flags: none needed.
  - Ledger: this file's creation is `2026-12-31f`, v1.1 is `2026-12-31ai` (it was `h`, which `main` now has), v1.2 is `2026-12-31m`, v1.3 is `2026-12-31z` (the letters between are on other branches or `main`).

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key,
never by line number. Line numbers into code rot too: re-locate by function name. -->

## Story

As **an honest nominee whose request was refused while staff were looking into a fraud**,
I want **staff to be able to say that I am not the person they found**,
so that **I am told that there is an answer on my request.**

**In short.** When a nominee is found to have taken part in a fraud, a District Admin may have to say whether another entry on the declaration is the same person. Until they do, a claimant on such an entry gets
no answer text (Story 6.42) and no code from the helpline (Stories 6.41 and 6.43). Today the system refuses that answer once every request for the death is finished, so the wait can last for ever.
This story does three things: staff can answer on a refused request too; the request appears on their work-list; and a person already told apart by every finding counts as cleared, also on a request whose nominees were never settled.

⛔ **Not changed:** who may answer, what an answer means, any claim state, any other act of the investigation, the words of any text, and what a family sees.

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-29-717` B | *"Let staff record their answer on a refused request too. Staff say who the person is; an honest one then gets the text."* Cost: *"A separate piece of work. Staff get something to decide on a request that is otherwise finished. What they decide counts on every request for that death, including one made later, as you decided on 25 December."* | Trustee-ratified |
| `-717`, *Not covered* | *"**A nominee entry nobody is ever asked about** …: its text goes on waiting."* · *"**A request closed or paid.** The question was put about a refused request. A claim whose payment is committed stays shut (`-649` Q5 A)."* | recorded there |
| ⭐ `2026-12-29-716` Q1 A, Q2 B | Found: *"No text."* Not yet said: *"Wait. Nothing is sent until staff have said. If they are not the person found, the text goes then; if they are, never."* | Trustee-ratified |
| ⭐ `2026-12-25-649` Q1 (b) A | *"A District Admin who did not raise the doubt (the Super Admin where there is none)"* says whether another entry names the same person. *"If it is the same person, they have the same right to object as in Q3."* | Trustee-ratified |
| `-649` Q3 (a) A, (b) A | One review, 15 days from *"the day they are told, or the day of the third failed call"*. *"The helpline calls each of them."* | Trustee-ratified |
| `-649` Q5 A, Q7 A | After approval *"nothing changes in the system"*. A finding counts *"on every claim for that death in the Pariwar"* | Trustee-ratified |
| `2026-12-30-728` Q1 A | A claimant found to have taken part, or not yet cleared, gets no code from the helpline | Trustee-ratified |
| `2026-12-30-737` Q4 A | The operator writes a family's words only for *"the person who made the request, after a code to their phone"*. Cost: a person *"our staff have not cleared after a fraud check, cannot tell us by phone"* | Trustee-ratified |
| `2026-12-29-715`, dated line | Cleared = *"their entry is one standing on that claim and neither named nor unanswered"*; cost: *"an honest nominee on a claim with no determination gets no text while a finding stands"* | author-commit; **DL5 widens it** |

Note file: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-29-6-42-follow-up-staff-cannot-say.md`.

## Policy meaning (AI-10-1)

No predicate on a benefit is added, and no answer gets a new effect. But the story widens **when** an answer that already has one may be given, so the sentence is written out. In the person's words:
*"Staff can decide, also after my request was refused, whether I am the person they found to have taken part in a fraud. If I am, I am paid nothing on any request for that death, a later one too, and I may ask once for a review. If I am not, nothing is held against me."*
Niyamavali: `-649` checked it on 2026-12-25 and found it silent on this. ⛔ Not read again for this story.

DL9 changes when an approval already given goes on counting. In the relative's words: *"Once my payment is approved, nothing staff say later about somebody else's refused request takes that approval away."* It keeps `-649` Q5 A; Niyamavali ⛔ read again.

## What is true today (read on `4de35a6e2`; none of these files changed up to `951b769e8`; F13 and F14 also tried on a live database)

**The answer**
- **F1** `answerNomineePerson` (`nominee-investigation-persist.ts`) checks in this order: locks, investigation found, the raiser is refused (`answerer_is_raiser`), replay, `assertActsOpen`, a live finding, then `nothing_to_answer` unless the person stands **on the claim the caller is looking at** and is unanswered for this finding.
- **F2** `assertActsOpen` asks `nomineeActStateRefusal(own, all)` (`nominee-lock.ts`). `own` is the claim **the doubt was raised on**, ⛔ always the one looked at. It answers `claim_committed` when `own` is `approved` / `settled`, else `claim_not_open` when every claim of the death is `denied`, `closed`, `approved` or `settled`. An appeal stage counts as open.
- **F3** The same function guards five other callers: the finding, "told", "not reached", the review decision, and `recordNomineeDisqualificationFinding`. `recordNomineeReviewAsked` reads it too, but refuses only on `claim_committed`.
- **F4** A `same_person` answer appends `claim.nominee_same_person_recorded` through `appendStepBackToDeath`. The reducer (`state.ts`) moves only `state_trustee_approved`; from `denied` it is an annotation. It also ends the handover code if that person holds it (`closingHandoverOn`). Nothing in the table or its triggers (`0254`) looks at a claim's state.
- **F5** Such a case is reachable: a finding, then a new determination that leaves an unanswered entry standing (`person_unconfirmed`), then the refusal. A refusal never waits for a finding. The `-716` leg of `answer-notice.spec.ts` builds it.

**Who is cleared**
- **F6** `readClaimantOnFile` (`claimant-recipient.ts`) is the one definition, with three users: the answer text, the helpline's code before the reason is read out (`helpline_reason`), and its code before a family's own words are saved with a review (`helpline_words`, Story 6.43). While a live finding stands, a nominee claimant is `claimant_not_authorised` if a finding names them, and `wait` unless their root is in `declaration.standing` and not withheld.
- **F7** `standing` is empty when the claim has no determination (`failClosed('undetermined')`), and none can be recorded on a refused claim. So the nominee who stood beside the person found, or was answered "a different person", waits on such a claim for ever, with nothing to answer.
- **F8** `reachOf` (`nominee-effective.ts`) already computes, for each finding, the roots about which no question is left (`settled`): the person found, the one beside them, and everybody answered about. It is not exposed.

**What staff see**
- **F9** `listNomineeWork` (`nominee-investigation-read.ts`) lists only deaths with an open claim, and for those only the open claims. A refused claim is on nobody's list, also when another claim of the death is open.
- **F10** `NomineeFindingPanel` already shows the answer form on a refused claim: the server's `can_answer` and `to_tell_apart` do not look at the state. Pressing it gives *"This claim is not open, so this cannot be recorded."* The console opens for a refused claim (no state filter found in its handler; the browser pass confirms it).
- **F11** Two of the panel's lines are untrue on a refused claim: *"Nobody is paid until they do."* and *"Recorded. This person can be paid."*
- **F11a** After "a different person" the same block reads *"Receives the whole amount."* or *"Receives the share the member declared."* (`standing.whole`, `standing.declaredShare`), also on a refused claim.
- **F11b** The refusal `claim_committed` reads *"This claim's drive has already been opened, so this can no longer be recorded here."* On a refused claim that is untrue: it is another claim's drive.
- **F11c** The banner (`nominee-wait`) stays on a refused claim. After "the same person" it reads *"Waiting — the nominee has not been told yet."*, and nobody can tell them while no claim is open (PQ1).
- **F12** The daily sweep asks again by itself: `beginAnswerNotice` answers `waiting` and leaves the answer due. Nothing in `apps/jobs` has to change.

**What else an answer reaches**
- ⭐ **F13** Every answer adds its step id to the declaration token of **every** claim of the death (`a=` in `resolveEffectiveNomineeDeclaration`). An authorisation to pay a person who proved succession counts only on the token it was given on. So an answer on refused claim A turns approved claim B from `succession` to `empty`: B's authorised person is no longer the claimant on file, and B's approval text, if not yet sent, ends `no_target:claimant_not_authorised` for good. It is so today when a third claim is open; this story would open it with every claim finished. Both were ended by DL9 in the trial of 2026-12-31 (the second reproduced, the first by the same condition).
- **F14** The app's filing code (`resolveClaimNomineeRecipient`) goes to nobody while anybody standing on the refused claim is not told apart. Once **everybody** there has been answered about and one can be paid, it goes to them (`survivor`).

> **RULED 2026-12-31 (`2026-12-31-750`, DR + KB), after DL1 to DL8 were approved.** PQ1: no call until a new request is made, as built. PQ2 (a): the paid claim stays shut, so DL3 stands. PQ2 (b): staff MAY answer, and the payment is not touched: DL3's second half has ended and is gone from this file, and **DL9** builds the ruling.

## Build decisions: DL1 to DL8 APPROVED (`2026-12-31-748`, BigDev, author-commit; DL3's second half ended by `-750`); DL9 APPROVED (`2026-12-31-751`)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | **Only the "same person?" answer opens on a refused claim.** The finding, the calls, the review decision and a new doubt keep today's rule | `-717` is about this answer and nothing else |
| DL2 | **"Refused" = the claim the District Admin is looking at is `denied`.** With no open claim of the death, a `closed`, `approved` or `settled` one still answers `claim_not_open` | The ruling's *Not covered*. The claim looked at is the one whose declaration is asked (F1), so it is the one that must be refused |
| DL3 | **`claim_committed` stays as it is:** if the doubt was raised on a claim that is now `approved` / `settled`, no answer is taken, also from a refused claim of the same death | `-717`'s *Not covered*: *"stays shut"*, and `-750` Q2 (a) A. Cost: that refused claimant's text never goes |
| DL4 | One new function beside `nomineeActStateRefusal`, called by `answerNomineePerson` alone. ⛔ A changed `NOMINEE_ACT_CLOSED_STATES`, ⛔ a flag on `assertActsOpen` | Changing the shared list would open five other acts in silence (F3) |
| DL5 | **Cleared = every live finding has settled this root, and none names it**, whether or not the person stands on this claim. **Widens the dated line on `-715`, by name** | It keeps `-716` as ruled ("until staff have said"). It reaches all three users of F6, the code before a family's words too (`-737` Q4 A). A re-declared entry, and one nobody has answered about, still wait. For somebody standing on the claim the result is the same as today |
| DL6 | **The work-list shows a refused claim only when a claimant is waiting for the answer** (`readClaimantOnFile` says `wait`), as the existing kind `identify`. The answer can be *recorded* for any unanswered person on a refused claim | Otherwise every refused claim with an old question stays on the list. Cost: such a question is seen only by opening the claim, and until it is answered the app sends that death's filing code to nobody (F14); the family files through the helpline. The list also asks where no text is waiting (it went before the finding, or the refusal was on suspicion, which has its own texts): there the answer decides only the helpline's codes |
| DL7 | The refused claims are read by **their own statement with their own cap**, ⛔ by widening the existing query | That query takes the 500 oldest deaths. Refused claims never leave the database, so in one query they would in time push out deaths whose claims still wait to be paid. For the same reason the new statement itself leaves out a claim with nothing left to answer |
| DL8 | Five staff sentences for a refused claim (S1 to S5). On the District Admin's page of a refused claim the banner is not shown for `nominee_review_period`; the helpline's and the trustee's pages keep it | F11 to F11c |
| DL9 | **On a claim that is `approved` / `settled`, the yes to a person who proved succession keeps counting where the claim's contact record names that person** (`claim_contacts.claimant_succession_claim_id`), whatever its declaration token is now. Before payment nothing changes: any change to the declaration still ends the yes | It builds `-750` Q2 (b) B: *"the payment is not touched"*. No claim is finally approved on a yes unless the contact record names that person (`evaluateClaimContact`), and the record cannot be written after approval, so it says who is paid. ⛔ "Any live yes on a paid claim": a yes that had lapsed before a nominee was paid would count again. ⛔ Freezing the paid claim's whole declaration: a person found AFTER approval would again get the text and the filing code (`-716` Q1 A, `-649` Q3 (c) A). Cost: one more condition in the read about 28 files use. It also ends the same loss while a third claim is open (F13) |

### The staff words (English, as the rest of that page; APPROVED as written, `2026-12-31-748`)

| # | Where | Words |
|---|---|---|
| S1 | in place of `standing.tellApart` when the claim is refused | *"Staff must still say whether this is the person found to have taken part. This claim stays refused either way."* |
| S2 | in place of `answer.done.different_person` when the claim is refused | *"Recorded: a different person. This claim stays refused."* |
| S3 | above the answer form, when the claim is refused (the form's `intro`) | *"Your answer counts on every claim for this death, also a later one."* |
| S4 | in place of `standing.whole` and `standing.declaredShare`, when the claim is refused | *"This claim is refused, so nobody is paid on it."* |
| S5 | in place of `refusal.claim_committed` on the answer form, when the claim is refused | *"The payment for this death was already approved on another claim, so this can no longer be recorded."* |

`answer.done.same_person` (*"Recorded. This entry receives nothing either."*) is true on a refused claim and stays. ⛔ Promise in S2 that a text goes out: that also depends on the agreement and the templates.

## Two questions for the Panel (RULED 2026-12-31, `2026-12-31-750`: Q1 B, Q2 (a) A, Q2 (b) B; kept as put)

Both are the Panel's by the §0 gate, because each is about whether a person is told something. They are Q1, Q2 (a) and Q2 (b) of `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-31-6-45-after-every-request-is-finished.md` (SENT by BigDev 2026-12-31, ⛔ ruled). Its suggestion: call the person (Q1 A), and let staff answer in both cases of Q2 (B). A ruling that way is a separate piece of work, ⛔ built here.

- **PQ1 — a person named on a finished request: does the helpline call them then?** `-649` Q3 (b) says the helpline calls each person found. The code (Story 6.22c) makes no call about a refused claim: "told" is refused until a claim for the death is open. ⚠ That limit is a build rule of 6.22c which the Panel was not told; `-649` Q3 (b) says *"each of them"*. That is already so for the person first found; this story adds people named after everything is finished.
  **Built meanwhile: as today.** Nothing is lost: the 15 days start only when they are told, and a claim opened later waits for that at every approval. Cost: until then they do not hear that staff decided against them.
- **PQ2 — an honest claimant's request was refused, and the death is being paid on another request: may staff still answer?** Two cases, ⛔ put as one:
  - **(a) The doubt was raised on the request that is now paid.** `-717` did not cover it and leaves a paid claim shut.
  - **(b) The doubt was raised on a refused request, and the other request pays a person who proved succession.** `-717` B as worded says yes; `-649` Q5 A says nothing changes after approval, and today the answer would end that person's approval.

  **Built meanwhile: no** in both (DL3), so that text waits. If (b) is ruled yes, the paid claim's authorisation must first be made to survive the answer.

## Acceptance Criteria

**AC1 — The answer on a refused claim.** Given a live finding, a refused claim on which somebody stands who is not yet told apart, and no open claim for the death, when a District Admin who did not raise the doubt answers, then the answer is recorded.
- *"A different person"*: the next run of the daily sweep sends the waiting text (`beginAnswerNotice` ⇒ `begun`), and the helpline's code goes to them (`readClaimantOnFile` ⇒ `claimant`), before the reason and before their own words.
- *"The same person"*: no text ever goes (`no_target:claimant_not_authorised`), and no code.

**AC2 — Nothing else opens.** With every claim of the death finished:
- on a refused claim, the finding, "told", "not reached" and the review decision still answer `claim_not_open`, and a new doubt `claim_not_in_window`;
- the same answer looked at from a `closed` claim is `claim_not_open`, and from an `approved` or `settled` one it is refused as today;
- where the doubt's own claim is `approved` or `settled`, the answer is `claim_committed` from any claim;
- where the doubt was raised on a refused claim and another claim of the death is `approved` or `settled`, the answer is taken, whoever that claim pays. Where it pays an authorised person, it stays as it was approved, after either answer: its state, `succession` with the same `successionClaimId`, the claimant on file, and its approval text still goes. No event is written on it.
- a yes that had lapsed before the claim was approved for a nominee stays lapsed when that nominee is found later (`empty`, ⛔ `succession`); before payment, any change to the declaration still ends a yes (6.22c DL8).

**AC3 — Who, and in what order.** Unchanged: `claim.record_nominee_finding` at the claim's district, the step-up, a note, never the person who raised the doubt. The raiser is refused before anything about the claim's state is said. A repeat of the same step id replays.

**AC4 — "The same person" on a refused claim changes no decision.** The claim stays `denied`; one `claim.nominee_same_person_recorded` is on the doubt's own claim, with `from_state` = `to_state`; no decision row is superseded; the person's review reads `not_told`. When a claim for the death is open again, its approval waits for them (`nominee_review_period`).

**AC5 — Cleared without a determination.** On a refused claim with no determination, while a finding stands:
- a claimant who stood beside the person found, or was answered "a different person" on another claim, is `claimant`: the text goes. The same holds on a claim whose determination does not leave that person's entry standing;
- a claimant whom a finding names is `claimant_not_authorised`;
- a claimant on an entry declared again after the finding, or one that any one live finding has not settled, is `wait`.

**AC6 — The work-list.** A refused claim appears as `identify` for the District Admins of its district (and the Super Admin) while a claimant waits for that answer, also when another claim of the death is open. It is listed on the refused claim where the person stands and can be answered about, which may be **another** claim than the claimant's own, with no contact record.
It is ⛔ listed when: the claimant is cleared, found, or not a nominee; nobody can be asked (`nothing_to_answer`); or the answer would be `claim_committed`. It goes when the answer is given. The raiser sees it marked "not yours". Its `since` is the date of the newest finding of the death, as for an open claim. The items of open claims, their order among themselves and the cap of their query do not change; refused ones stand among them by date, and the API still cuts the page (200, oldest first) after the viewer's filter.

**AC7 — The words.** On a refused claim the panel shows S1 to S5, for all three readers of the panel, and never says there that somebody receives an amount or that this claim's drive was opened. On the District Admin's page of a refused claim the banner is not shown for `nominee_review_period`; its other lines stay; on every other claim, and for "the same person", the words are the ones of today.

**AC8 — What must not move.** The new field is in no token: with no new answer recorded, every declaration's token is the one of before, and a name check on file stays current. (An answer moves the token of every claim of the death, as it does today: F13.) `withheldNomineeRoots` and its other callers behave as before. No migration, contract field, permission key, event type or family sentence is added.

## Tasks / Subtasks

- [x] **Task 0 — Decisions first** (governance, committed alone, before code)
  - [x] 0.1 BigDev approved DL1 to DL8 and S1 to S5 as written; recorded as the author-commit `2026-12-31-748`, committed alone. It names the dated line on `-715` that DL5 widens, and says that DL3 (b) narrows `-717` B until the Panel answers PQ2 (b).
  - [x] 0.2 PQ1 and PQ2: RULED (`2026-12-31-750`), the entry committed alone. Q2 (b) B is built in this story (BigDev, 2026-12-31). DL9 approved: `2026-12-31-751`, committed alone. ⛔ A second note (BigDev).
  - [x] 0.3 Rebased onto `main` = `951b769e8` on 2026-12-31: 49 commits, none in this story's files. ⛔ Tests run after it: only records are on the branch. `git fetch` again before the first code commit.
    Commit ids: `0986e7834` is now `b2a910d74`, `046f2b653` is now `ba90f8d3a`, `f5e165481` is now `4708110a0`, `0e7853ac1` is now `9345f41b1`, `fe8087212` is now `dfe59f412`, `6a04074d9` is now `cb0f530d1`, `f08368dd8` is now `8b507b454`, `663e20f2c` is now `6b1eb40f9`, `5fdf29aec` is now `ee9f3ad52`, `a897cc249` is now `33f7b9a4c`, `d9fb0c112` is now `3ac34994c`. The entries `-748` and `-750` and the Panel note name the old ids; the branch `backup/6-45-pre-rebase-2026-12-31` keeps them.
- [x] **Task 1 — The answer** (AC1 to AC4)
  - [x] 1.1 `nominee-lock.ts`: add `nomineePersonAnswerStateRefusal(own, lookedAt, all)`: the result of `nomineeActStateRefusal(own, all)`, except that `claim_not_open` becomes `null` when `lookedAt.currentState === 'denied'`. Leave `nomineeActStateRefusal` and `NOMINEE_ACT_CLOSED_STATES` untouched.
  - [x] 1.2 `answerNomineePerson`: use it in place of `assertActsOpen`, at the same point in the order, with `act.claim` as `lookedAt`.
  - [x] 1.2a DL9, in `nominee-effective.ts`. `readRaw`: the `authorisation` JSON gets `paid_to_them`: `c.current_state IN ('approved', 'settled') AND EXISTS (a claim_contacts row of this claim and Pariwar whose claimant_succession_claim_id = sc.succession_claim_id)`. `resolveEffectiveNomineeDeclaration`: `authorisation.paidToThem?: boolean`; the yes counts when its token is the current one **or** `paidToThem`. ⛔ Touch the token, `emptiedBy`, or the branches before it: with somebody standing the claim is still not `succession`. Correct the comments that say a yes counts only on its token (`nominee-effective.ts`, `schema/claim_succession.ts`; ⛔ the applied migration).
  - [x] 1.3 Correct the comments that say otherwise: the file header, `nomineeActStateRefusal`, and `claim_not_open` in `errors.ts`.
- [x] **Task 2 — Cleared** (AC5, AC8)
  - [x] 2.1 `nominee-effective.ts`: expose `clearedRootVersionIds` on `EffectiveNomineeDeclaration`: the roots in the `settled` set of EVERY live finding, less `foundRootVersionIds`; `[]` when no finding is live. Compute it in `base`, so every status carries it. ⛔ Put it in a token.
  - [x] 2.2 `claimant-recipient.ts`: `cleared` becomes that list. Keep the order (found first, then cleared, else `wait`) and rewrite the comment above it.
  - [x] 2.3 Update the header line of `answer-notice.ts` about "not yet cleared". No logic changes there.
- [x] **Task 3 — The work-list** (AC6)
  - [x] 3.1 In `nominee-investigation-read.ts`, a second read called by `listNomineeWork`. Candidates in one statement: `denied` claims of this Pariwar whose contact record names a nominee version, with that version's root (`nomineeVersionRootSql`) and the district (`latestPostingDistrictSql`), **and for whose death some finding has left that root unanswered**: a `found_took_part` step whose finding's `beside_root_version_id` is another root (`IS DISTINCT FROM`), with no `found_took_part` / `version_same_person` / `version_different_person` step for that root in its investigation, and no `review_set_aside` of the person found. So a claim leaves the statement when it is answered. A cap of its own; a full cap sets `truncated`. The statement only narrows: `readClaimantOnFile` decides.
  - [x] 3.2 For each candidate for which `readClaimantOnFile` says `wait`: read **every** claim of that death (⛔ only the candidates) and their declarations (`getEffectiveNomineeDeclarationBulk`). If the root is unanswered on an open claim whose status is `person_unconfirmed`, stop: it is listed already. Else take a `denied` claim where the root is in `standing` with `unansweredFindingIds`, the claimant's own first, and add one `identify` item for each such finding, with `investigation`, `rootVersionId` and `since` = the newest finding's date (`foundAt` in `listNomineeWork`). Skip an investigation whose own claim is `approved` / `settled`. The same item for two candidates is added once.
  - [x] 3.3 Merge into the same sorted list. Correct the comments that say every item is an open claim (`NomineeWorkItem.claimCaseId`, `listNomineeWork`). The API handler and the contract need no change: check `notYours` and the district filter by test.
- [x] **Task 4 — The words** (AC7)
  - [x] 4.1 `i18n-en.ts`: S1 to S5 as new keys. `NomineeFindingPanel.tsx` (`Standing`) picks them by `data.claim_state === 'denied'`. S5: the answer form gets `refusals={{ ...t.refusal, claim_committed: <S5> }}` there; ⛔ change `refusal.claim_committed` itself, which other forms and claims use.
  - [x] 4.2 `OpenPanel`: do not show `nominee-wait` when `audience === 'console'`, the claim is `denied` and `data.wait.reason` is `nominee_review_period`.
- [x] **Task 5 — Tests** (the table below)
- [x] **Task 6 — Records and gates**
  - [x] 6.1 Dated lines: roster Row 82 (after the `-717` line; ⛔ a new criterion), the two 6.42 items in `deferred-work.md` that name this row, `epics.md` Story 6.45, the ledger and the row.
  - [x] 6.2 Typecheck, lint and tests of `domain`, `api` and `admin`; `pnpm microcopy:test`; a browser look at a refused claim's console page and the work-list (`project_admin_browser_pass_launcher`), WebKit too.
  - [x] 6.3 `ci:local` once, after the code review. ⭐ Answered by GitHub CI on the exact tip (PR run `52952830145` 53/53; `main` run `52959628086` 53/53), the gate under ADR-0047: BigDev asked why a local run was needed once CI was green. A server `ci:local` started beside it had ⛔ finished when this was written; nothing waited on it.

### Review Findings

Code review 2026-12-31 (`bmad-code-review 6.45`), range `740a3ead4..46c2afe49` without `_bmad-output/` and `.decision-log.md`: Blind Hunter, Edge Case Hunter, Acceptance Auditor. Read only; no test run. 1 decision (resolved to a patch), 5 other patches, 2 deferred, 11 dismissed. The invariant families (1 to 17) showed no gap beyond the cap (family 7). Family 14: a patch made here is read by somebody other than its author, named here.

- [x] [Review][Patch] DL9's premise does not hold on one path: a claim can be approved for a relative its contact record does not name (medium) — Claim B is `state_trustee_approved` for S1. A change to the declaration (a "different person" answer, which does not step B back) ends S1's yes. A trustee agrees to S2, or records and agrees to the same human again. The cycle commit re-checks neither the contact record nor the authorisation (`recheckCommitCandidate`, `commit-recheck.ts:137-144`), so B becomes `approved` on S2 while the record names S1. `paid_to_them` is then false, and a later answer on a refused claim ends S2's yes on a paid claim, against AC2 and `-750` Q2 (b). The record cannot be written after approval. The commit gap is from 6.22c; `-751` item 2 ("No claim is finally approved on a yes unless that record names them") rests on it. Found by reading, not reproduced. **Decided 2026-12-31 (BigDev, option 1):** hold it at the drive opening. `recheckCommitCandidate` skips and keeps a claim whose contact record does not name the agreed relative, as `nominee_declaration_changed`, with a test. The same comparison holds a claim whose record still names a relative while a nominee is paid. ⛔ No path through the writers to that case was found (no determination after the final vote; the approval waits for every review), so it is a backstop, tested with a hand-written row; the reason first given here, that a set-aside does not step a claim back, was wrong (dated line on `-754`). Cost, accepted: the claim waits until the helpline records the right person, and no page was found that says why it was held.
- [x] [Review][Patch] A claimant found under one finding stays a candidate through another finding that has not settled them, so is never listed and holds a place in the refused cap; the statement's comment says the opposite (low) [`packages/domain/src/claim/nominee-investigation-read.ts:117`]
- [x] [Review][Patch] No test reaches the `settled` half of DL9: narrowing the condition to `approved` passes everything (low) [`packages/domain/src/claim/nominee-effective.ts:505`]
- [x] [Review][Patch] Two ordering rules of the refused list have no test that would fail: `since` is the newest finding, and the claimant's own claim is taken first (low) [`packages/domain/src/claim/nominee-investigation-read.ts:182`]
- [x] [Review][Patch] The list also calls `nomineePersonAnswerStateRefusal`; DL4 (`-748` item 4) says "called by this answer alone". Task 3.2's own wording (skip where the doubt's claim is `approved` / `settled`) gives the same result (low) [`packages/domain/src/claim/nominee-investigation-read.ts:190`]
- [x] [Review][Patch] The DL7 cap test runs `ALTER TABLE … DISABLE TRIGGER`, which locks the table for the other test files; the repo's way is `SET LOCAL session_replication_role = 'replica'` (low) [`packages/domain/tests/integration/claim/nominee-work-refused.spec.ts:232`]
- [x] [Review][Defer] Other refused claims that can never be listed also stay candidates (the doubt's own claim being paid, the entry standing on no claim, a claimant displaced by an authorised person), each read again on every work-list request; 500 of them in one Pariwar would hide newer ones (low) [`packages/domain/src/claim/nominee-investigation-read.ts:125`] — deferred: a doubt about a nominee is rare
- [x] [Review][Defer] "The same person", answered from a refused claim, also changes how a claim already approved for NOMINEES reads (that entry drops and the other takes rank 1); DL9 keeps a relative's yes only. As AC2 ("whoever that claim pays") and `-649` Q7 A have it (low) [`packages/domain/src/claim/nominee-lock.ts:312`] — deferred, pre-existing (6.22c: the same with any claim of the death open)

**Applied 2026-12-31** (decision `2026-12-31-754`, committed alone before the code). All six patches. The first case of the DL9 gap was built through the real writers: without the new check the claim is committed.
- **Read by somebody other than the author (family 14):** a separate reviewer agent read the fix diff, read only. No bugs; two test gaps and one stale comment, all three fixed. ⚠ The two legs and the comment made for them after that read, and the rewritten mirror-case test, were ⛔ read by anybody else.
- **On `twt-test`, on the final code:** domain 11,737 (1 skipped), api 5,310 (2 skipped), jobs 2,904, all green, with build, typecheck and lint for the three.
- **Proven red,** each with that fix switched off, the control green: the commit check, and its mirror arm; the statement's found-claimant part, its "same person" half and both halves of its release list; the `settled` half of DL9; `since` taking the oldest; the first refused claim taken instead of the claimant's own.


**Rebased 2026-12-31 onto `main` = `6c196196e`** (two records-only commits of the Epic 12 retrospective; only ledger hunks conflicted, `main`'s kept under this branch's). Every commit kept its changed lines; `.decision-log.md`, `apps`, `packages` and `docs` are byte-equal to before. The ids written above, in the records and in the decision entries are the old ones; `backup/6-45-pre-rebase2-2026-12-31` keeps them.
`b2a910d74` is now `4b53ef104`, `ba90f8d3a` `6ecfae94c`, `4708110a0` `8f4448fa4`, `9345f41b1` `e854baf20`, `dfe59f412` `c960a5363`, `cb0f530d1` `6717d2569`, `8b507b454` `f4b57a7ae`, `6b1eb40f9` `be6fc6a25`, `ee9f3ad52` `2ed3fee40`, `33f7b9a4c` `d46fa498e`, `3ac34994c` `04c865518`, `171f725d1` `ab3b418c7`, `35baadd95` `6da4a14a9`, `46c2afe49` `b57b8e264`, `0b4a2e0cf` `df79ac3bd`, `7f94075f5` `316969881`, `53a0124d8` `042e30276`, `e29c45dcb` `fa7807e35`.

## Tests

| Where | Legs |
|---|---|
| `packages/domain/tests/claim/nominee-effective.test.ts` | `clearedRootVersionIds`: beside; answered different; added by "same person" and then set aside; ⛔ the person found; ⛔ a root only one of two live findings has settled; a settled root the determination discards; the same on an `undetermined` claim; `[]` with no finding and after the finding is set aside. The pinned pre-6.22c token leg stays green, unedited |
| `packages/domain/tests/integration/claim/nominee-investigation.spec.ts` | AC1 both answers with every claim refused; AC2 each other act, and the answer from a `closed` claim; own claim approved ⇒ `claim_committed`; another claim committed for nominees ⇒ taken (for an authorised person: the next spec); F14: with two people to tell apart, the filing code goes to nobody after the first answer and to the survivor after the second; AC3 the raiser on a refused claim ⇒ `answerer_is_raiser`, a replay after it; AC4 state, event, decision rows, review state, and the wait once an appeal is open |
| `packages/domain/tests/integration/claim/answer-notice.spec.ts` | The `-716` leg that pins *"The recorded limit"* (`claim_not_open` for `different_person` on the refused claim) is **turned round**: both answers are now taken there, with no appeal, then `begun` / `no_target`. ⛔ Delete the appeal half. The re-declared-entry leg stays as it is and must stay green |
| `packages/domain/tests/integration/claim/claimant-recipient.spec.ts` | AC5: a second claim with no determination, claimant beside the person found ⇒ `claimant` (today `wait`); the same where the determination discards their entry; the other cases |
| `packages/domain/tests/integration/claim/succession.spec.ts` | DL9 / AC2: B paid to an authorised person, both answers from the refused claim ⇒ taken, B unchanged (declaration, `readClaimantOnFile`, `getAuthorisedSuccessor`, `beginAnswerNotice` ⇒ `begun`); the same with a third claim open; the lapsed yes on a claim paid to a nominee found later ⇒ `empty`; before payment an answer still ends the yes |
| `packages/domain/tests/claim/nominee-effective.test.ts` | DL9: `paidToThem` with an old token ⇒ `succession`; with somebody standing ⇒ ⛔; absent or `false` ⇒ as before |
| `succession.spec.ts` or a new spec | AC6: listed; gone after the answer; each "⛔ listed" case; refused claim beside an open one; two refused claims with one waiting person ⇒ one item; the claimant's own claim has no determination and the entry stands on another refused claim with no contact record ⇒ listed on that other claim; an answered claim is no longer a candidate of the statement (read the statement itself, ⛔ only the list); another Pariwar's claim is not seen |
| `apps/api/tests/integration/claims/nominee-investigation-routes.spec.ts` | Over HTTP: the answer on a refused claim ⇒ 201; the work-list for the District Admin, one of another district, and the raiser |
| `apps/admin/tests/nominee-finding.test.tsx` | S1 to S5 on `denied`, with no "Receives …" line after "a different person"; a 409 `claim_committed` there reads S5; the banner: gone for `nominee_review_period` on the console of a `denied` claim, kept for `nominee_person_unconfirmed`, on the helpline's page, and on an open claim; the old words (also of the 409) on `verifier_review`; "the same person" unchanged |

**Prove each guard red** by switching it off in a scratch copy, and record only the ones really tried: the `denied` condition; the function used by one more act; `every` changed to `some` in the cleared rule; found less cleared; the `wait` condition of the list; the `claim_committed` skip; the separate cap; the two halves of `paid_to_them` (the state, the contact record); the `denied` and the `console` condition of the banner; the "left unanswered" part of the statement; "every claim of the death" narrowed to the candidates.

## Dev Notes

### Do not
- ⛔ Compute whether two entries are the same person, or pre-select an answer. `nominee-name-no-comparison-fence.test.ts` guards it (`-649` Q1 (b): a person says so).
- ⛔ Let a determination be recorded on a refused claim. DL5 is the answer to F7.
- ⛔ Send, or queue, a text from the answer. The sweep finds it (F12).
- ⛔ Change what the panel shows the helpline about a refused claim (PQ1).

### Traps
- `own` and the claim looked at differ when the doubt was raised on another claim. A test with one claim proves neither DL2 nor DL3.
- The `closed` leg of AC2 needs a claim closed by its real writer; ⛔ `forceClaimState`.
- For the DL9 leg: raise the doubt on claim A, which is refused later; determine claim B before the entry is declared again, so that only the person found stands there; claim A, determined again after it, has the unanswered entry. Then record, authorise, vote and commit B through the real writers (`succession.spec.ts` has the steps). ⚠ Declare again BEFORE the yes: a new version moves the token too.
- For the lapsed-yes leg the paid claim's contact record must name the nominee, or the condition is not tested.
- `seedClaimContact` makes the rank-1 entry the claimant. For AC5's "beside" case find rank **2**.
- `nominee-investigation-read.ts` will import `claimant-recipient.ts`, which reaches `suspicion-notice.ts` and `nominee-handover.ts`. `nominee-effective.ts` and `nominee-finding-approval.ts` must ⛔ import either (the cycle rule in their headers; `approval-warnings.test.ts` scans it).
- A new required field on `EffectiveNomineeDeclaration` breaks any hand-built literal: run the typecheck of every package, tests included.
- The three `NOT IN ('denied', 'closed', 'approved', 'settled')` lists in `listNomineeWork` are the open arm. Leave them.
- Shell `DATABASE_URL` points at a shared database: `env -u DATABASE_URL`, or a database of your own, for every test run. Check the machine's load first.

### Files
- changed: `packages/domain/src/claim/{nominee-lock,nominee-investigation-persist,nominee-effective,claimant-recipient,nominee-investigation-read}.ts`; comments in `errors.ts`, `answer-notice.ts`; `index.ts` if the new function is exported
- changed: `apps/admin/src/modules/nominee-finding/{i18n-en.ts,NomineeFindingPanel.tsx}`
- changed: the test files in the table
- ⛔ expected to change: `apps/api/src`, `apps/jobs/src`, `packages/contracts/src`, any migration

### Known, and left
- On a claim that is `closed` with nothing open, the panel still offers the answer form and the server refuses it. It was so before; the refusal has its words.
- A wrong "same person" answer cannot be taken back by staff: one answer for each person and finding (`0254`). The way back is the person's review.
- Where the paid claim has no contact record any more, DL9 does not hold and the yes ends as today.
- Where DL3 refuses, the refused claim still shows S1 and the form; pressing it gives S5. The work-list does not send anybody there.
- If a review later clears that person, the text for the old answer does not go: its row is finished (`-716` Q1 A's accepted cost).

### Previous work to read first
- Story 6.42, its code review (`-715`, `-716`, `-717`) and the `-716` tests; Story 6.41 (`claimant-recipient.ts`); Story 6.22c DL3, DL16, AC9, AC15 and its Review Findings. Story 6.43 (landed, with a second review) changes none of these files' logic, but its `appealWordsPurpose` (`helpline-caller-code.ts`) is the third user of `readClaimantOnFile`.
- Row `6-46` (helpline words for an approved or closed request) will also call `readClaimantOnFile`: DL5 changes who it reaches.

### Project Structure Notes
Rules live in `packages/domain/src/claim/` and are transport-free; the API translates refusals; the admin page only shows what the server says. This story follows that and adds no file, except perhaps one spec. No library is added or upgraded, so no version research was needed.

### References
- `.decision-log.md`: `2026-12-31-748`, `-750`, `-751` (this story), `-717`, `-716`, `-715` (dated line), `-649`, `-648` DL16, `-728`, `-737` Q4 A, `-726` item 1
- `_bmad-output/planning-artifacts/epics.md` § Story 6.45; `deferred-work.md`, the review of Story 6.42; roster Row 82
- The Panel note named above (its E3 describes the code this story changes)

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`bmad-dev-story`, 2026-12-31)

### Debug Log References

- 2026-12-31: seven red legs on the first run and one API leg on the second were all fixtures (a closure that ends `denied`, a missing warning reason, an address not topped up, one transaction's single `now()`, a name check that asks about the person found). ⛔ Product fault among them.
- The first run of the admin mutants was worthless: the copy step had left out the test runner, so all eight were "red". A control was added; the results below are from the run in which the control passed.

### Completion Notes List

- 2026-12-31 (create-story): Ultimate context engine analysis completed - comprehensive developer guide created. Written from the code and the rulings; no test run.
- 2026-12-31 (validate): Tasks 1.1, 1.2, 2 and 3 tried in a throwaway copy: domain typecheck clean; of 209 tests in seven affected files one failed, the `-716` leg this story turns round. The guard of 1.2a was then added to that copy: its probe passed, and `nominee-investigation.spec.ts` and `succession.spec.ts` stayed green (49).
- 2026-12-31 (DL9 trial): Tasks 1.1, 1.2 and 1.2a in a throwaway copy on twt-test, live database, removed since. Without 1.2a both answers ended B's authorisation; with it both left B as approved and its text went. The lapsed-yes leg passed, and failed with the contact condition taken out. Domain typecheck clean; 68 files, 1375 tests: one failed, the `-716` leg this story turns round. The api, admin and jobs suites were not run.
- 2026-12-31 (second validate): read against the code, the rulings and the open branches; no test run.
- 2026-12-31 (dev-story, BUILT): Tasks 1 to 5, 6.1 and 6.2. The branch sits on `origin/main` = `740a3ead4` (Story 14.8's code, none of it in this story's files); `main` has since taken one records-only commit. ⛔ Migration, contract field, permission key, event type or family sentence; `apps/api/src`, `apps/jobs/src` and `packages/contracts/src` are unchanged.
  - **The answer:** `nomineePersonAnswerStateRefusal` (`nominee-lock.ts`), used by `answerNomineePerson` and by the work-list, so the list never sends anybody to an answer the writer refuses for the claim's state.
  - **DL9:** `paid_to_them` in `readRaw`, `paidToThem` in the resolver. The token still moves with an answer; the yes no longer hangs on it once the claim is paid to that person.
  - **Cleared:** `clearedRootVersionIds`, by death, in no token. The pinned token leg is green, unedited.
  - **The work-list:** `readRefusedClaimantCandidates` (the statement) and a loop that decides with `readClaimantOnFile`. One person is listed ONCE for a death, also with two refused claims of their own. `listNomineeWork` takes optional caps, for the tests only.
- **Tests, all on twt-test:** domain 11,729, api 5,310, jobs 2,904, admin 4,179, contracts 2,186, all green (three skipped, by their own conditions); typecheck, lint, `microcopy:check`, `microcopy:test`, `i18n:check` green. After the full run only comments and two unused test imports changed; the touched specs, the domain typecheck and lint ran again.
- **Proven red, each in a scratch copy:** the `denied` condition; `claim_committed` let through; the function used by one more act; `every` to `some`; found less cleared; the list's `wait` condition (it SURVIVED at first: a leg was added, a claimant displaced by an authorised person); the list's `claim_committed` skip; the separate cap; both halves of `paid_to_them`, and all of it; the statement's "left unanswered", "beside" and "set aside" parts; every claim narrowed to the candidates; "listed already"; one item for one person; cleared only where they stand. Admin: the three conditions of the banner; S2, S3, S4, S5; "refused" taken as always true.
- **Browser, Chromium and WebKit** (real API, seeded database): the refused claim on the list, its console, the step-up, both answers, the words, the focus, the list empty after. With everybody told apart the server says `nominee_review_period` and the page shows no banner. ⛔ Seen in a browser: S5, and the raiser's view (tests only).
- **Noticed, as DL6 accepted:** after the claimant is answered about, the second entry on that claim can still be unanswered. The claim leaves the list, and its page goes on saying that a District Admin must say who that person is.
- Open: 6.3, `ci:local` once, after the code review.
- 2026-12-31 (code review): see Review Findings. The work-list no longer calls `nomineePersonAnswerStateRefusal` (the answer alone does, as DL4 says); the commit re-check is new (`-754`).

### File List

- `packages/domain/src/claim/nominee-lock.ts`, `nominee-investigation-persist.ts`, `nominee-effective.ts`, `claimant-recipient.ts`, `nominee-investigation-read.ts`
- `packages/domain/src/claim/commit-recheck.ts` (code review, `-754`)
- `packages/domain/src/claim/answer-notice.ts`, `errors.ts`, `succession-persist.ts`, `packages/domain/src/schema/claim_succession.ts` (comments only)
- `apps/admin/src/modules/nominee-finding/i18n-en.ts`, `NomineeFindingPanel.tsx`
- `packages/domain/tests/claim/nominee-effective.test.ts`
- `packages/domain/tests/integration/claim/_nominee-finding-fixtures.ts`, `nominee-investigation.spec.ts`, `answer-notice.spec.ts`, `claimant-recipient.spec.ts`, `succession.spec.ts`, `nominee-work-refused.spec.ts` (new)
- `apps/api/tests/integration/claims/_nominee-finding-world.ts`, `nominee-investigation-routes.spec.ts`
- `apps/admin/tests/nominee-finding.test.tsx`
- Records: this file, `sprint-status.yaml`, `deferred-work.md`, `epics.md`, `docs/launch-gate-inventory/inventory-roster.md`

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-31 | 1.0 | Created (`bmad-create-story 6.45`) |
| 2026-12-31 | 1.1 | Validated, nine findings applied: an answer no longer ends an approved payment to an authorised person (DL3, F13, AC2); the list finds the claim where the person stands and drops answered ones (AC6, Task 3); S4; DL6's cost (the filing code); AC5 and AC8 worded exactly |
| 2026-12-31 | 1.2 | Validated a second time, seven findings applied: DL3 (b) said to narrow `-717` B, PQ2 split; S5 and the banner (F11b, F11c, DL8, AC7, Task 4); the third user of `readClaimantOnFile` (F6, DL5); DL6's cost; `since` and "listed already" exact (AC6, Task 3); Task 0.3 orders the rebase |
| 2026-12-31 | 1.3 | DL1 to DL8 and S1 to S5 approved by BigDev as written (`2026-12-31-748`); Task 0.1 done. Open in Task 0: 0.2 (PQ1, PQ2) and 0.3 (rebase) |
| 2026-12-31 | 1.4 | The Panel note for PQ1 and PQ2 written, ⛔ sent; PQ1 says that the no-call limit was ours and not told |
| 2026-12-31 | 1.5 | The Panel note is SENT (BigDev), ⛔ ruled |
| 2026-12-31 | 1.6 | The Panel ruled (`2026-12-31-750`): Q1 B, Q2 (a) A, Q2 (b) B. DL3 (b) has ended; where Q2 (b) B is built is open |
| 2026-12-31 | 1.7 | PQ2 (b) built here: DL9 proposed in place of DL3's second half (AC2, Tasks 1.2a and 3.2, the tests), after a trial on a live database |
| 2026-12-31 | 1.8 | DL9 approved (`2026-12-31-751`), no second note to the Panel. Task 0 is open only at 0.3, the rebase |
| 2026-12-31 | 1.9 | Rebased onto `main` = `951b769e8`; the ledger letter of v1.1 relabelled; Task 0 done |
| 2026-12-31 | 2.0 | Built (`bmad-dev-story 6.45`); status `review`. Open: the code review, then `ci:local` once |
| 2026-12-31 | 2.1 | Code review (`bmad-code-review 6.45`): six patches applied, `-754`; two deferred. Open: 6.3, then landing |
| 2026-12-31 | 2.2 | **LANDED** on `main`: PR #456, 6c196196e..7be651e61, 19 commits, scripts/land.sh 456; PR run 52952830145 53/53; main's run 52959628086 53/53 on attempt 1. Story and row `done` |
