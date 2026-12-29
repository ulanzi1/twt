---
baseline_commit: 3dc7b5ffe
---
# Story 6.42: A Family Is Told That There Is an Answer on Its Request

Status: done

<!-- v1.0 - 2026-12-29 by bmad-create-story; v1.1 - 2026-12-29 validated (bmad-create-story validate). Worktree `.claude/worktrees/6-42-answer-text`, branch
`story/6-42-family-is-told-the-outcome-of-its-appeal` (its upstream is origin/main: push with an explicit refspec), on `main` = `3dc7b5ffe`.
Read from the code; NO tests were run. DL1-DL15 are PROPOSED (not committed). Two questions (PQ1, PQ2) are the Panel's and do not block the build.

BUILD ORDER: after Story 13.9 lands (built, in review, on `story/13-9-field-worker-assisted-registration-draft`). The two share many files, and 13.9 adds a delivery-report kind of its own (`rd`).

NUMBERS (read 2026-12-29 over every local branch and worktree - RE-READ before every commit; the later lander renumbers):
  - Decisions: highest on any branch `-710` (13.9) => next free `-711`.
  - Migrations: `main` ends at `0263`; `0264` is on the 7.21 branch, `0265` on 13.9's. This story needs ONE: `0266`, with a `_journal.json` `when` later than both.
  - DLT template sheet: `main` ends at 26; 13.9 holds 27 and 28. This story adds two: `29` and `30`.
  - Ledger: this file's creation is `2026-12-29k`, its validation `2026-12-29l` (`29b` to `29j` are on other branches).

The row is older than its key: `-699` Q2 A and `-701` added the text for the FIRST decision to the text for the appeal.
Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item / row key, never by line number.
Line numbers into code rot too: re-locate by function name. -->

## Story

As **a family that asked the Trust for support**,
I want **a text when there is an answer on my request**,
so that **I do not have to keep opening the app, and I hear even if I asked by phone.**

**In short.** Today no message goes out when a request is approved, refused, or looked at again. This story sends one fixed text, the same words every time, to the
claimant on the request: when it is approved, when it is refused, and when a review of a refusal is answered. It says that there is an answer, not what it is.

**Why it matters now.** By `2026-12-27-680` item 3 appeals are not switched on in any Pariwar until this row is `done`.

⛔ **Not changed by this story:** who decides anything, any claim state or event, what the app shows, any existing text, and what staff see.

## The rulings this story works under

| Source | What it says | Status |
|---|---|---|
| `2026-12-28-699` Q1 A | *"**One text that says there is an answer,** not what it is. The same words for a yes and a no."* | Trustee-ratified |
| `-699` Q2 A | *"**The text of Q1 A, to every family,** each time a request is approved or refused."* Cost accepted: *"An approved family also gets a text that does not say so, and may worry until it looks."* | Trustee-ratified |
| `-699`, the words | en: *"There is an answer on the request for support for {member}. Please open the app or call the helpline {helpline}."* hi: *"{member} के लिए किए गए सहायता के अनुरोध पर हमारा उत्तर आ गया है। कृपया ऐप खोलें या हेल्पलाइन {helpline} पर कॉल करें।"* | Trustee-ratified, both languages |
| `-699`, told in the note and not changed (⛔ a ratification) | *"only the person who made the request gets the text, at the number they gave, if they agreed to be contacted; a refusal on suspicion and a closed request keep their own texts"* (*"closed request"* there is the bank-detail correction closure, note item 5, ⛔ every `claim.closed`) | told |
| The note's "Told, not asked" items 2, 3, 4, 5 | No text for the steps in between. A review that succeeds is not yet an approval: the family gets the text again at the final vote. A lapsed membership checked again, nothing decided: no text. A review of a refusal on suspicion gets this text | told |
| `2026-12-28-701` | This row builds BOTH texts (first decision and review). Written before `6-41` | author-commit |
| `2026-10-07-293` item 1 B | The precedent for the number: *"at the mobile they gave on the claim, or, if they filed as a nominee, the mobile on that nominee entry"* (our reading of who, under that entry: the refused claim's filer) | Trustee-ratified / reading |
| `2026-10-11-318` Q3 A | *"No text when a claim is closed this way"* (closed because the death is being paid on another claim) | Trustee-ratified |
| `2026-10-17-349` | No claim text goes live in production while its DLT template is unapproved. Words the Panel ruled, if DLT rejects them, go back to the Panel BEFORE anything is sent | author-commit |

Note file: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-27-6-42-6-43-answer-and-review.md`.

## Policy meaning (AI-10-1)

This story introduces and changes **no** predicate that gates a member's access to a benefit. The conditions it adds decide only whether a message is sent.
In the family's words: *"I am told when there is an answer on my request. The text does not say what the answer is."* Not checked against the Niyamavali: there is no
benefit condition to check.

## What is true today (read on `3dc7b5ffe`; ⛔ run)

**The decisions**
- **F1** Every change of a claim's state goes through `projectClaimState` (`packages/domain/src/claim/project.ts`), which appends an `events_log` event in the deciding transaction (`stream_id` is the claim case id, `event_version` the position). A database trigger (`0051`) refuses other state writes. ⇒ every answer leaves an event.
- **F2** There are many writers: the District Admin's decision, a trustee's resolution of an escalation, the final vote, the R9 panel, three correction-closure paths, three appeal stages, and the trustee's lapse decision. `claim.r9_outcome` is the only event for an R9 answer (no `*_denied` or `*_approved` event).
- **F3** `claim.verifier_approved` is in between. The final approval is `state_trustee_approved` (the vote, R9, or a correction path). `claim.approved` is the later cycle commit.
- **F4** An approval can be taken back before the commit: a later event carries `from_state: 'state_trustee_approved'`, `to_state: 'verifier_approved'` (`appendStepBackToDeath`, `nominee-vote-undo.ts`). A claim can also be closed after it (`claim.closed`). The R9 panel may be asked about an already approved claim, and its approval then changes nothing (`payload.from_state` is `state_trustee_approved`).
- **F5** `decideLapseException` with `check_again` (possible only while the appeal is open) calls `applyAppealStage1Outcome` with `reversed`. It emits the SAME `claim.appeal_stage1_reviewed` event as a real win. What tells them apart: the event just before it in the claim's stream is `claim.lapse_exception_decided` with `decision: 'check_again'` and `from_state: 'appeal_stage_1'`.
- **F6** A successful review also emits `claim.reversed` in the same transaction. It is an annotation: counting it would send two texts.
- **F7** A refusal on suspicion is the District Admin's live `denied` decision row with reason `post_death_nominee_change` (`suspicion-refusal.ts`). That row stays live after a won appeal, and staff can revise its reason later (`reviseDecision`), which leaves the old event looking like an ordinary refusal. `standingSuspicionRefusalSql` stops being true once the appeal is won or the claim is closed ⇒ it ⛔ cannot be used to classify a past refusal.
- **F8** A correction CLOSURE also emits `claim.state_trustee_denied`, with trigger `correction_closure_approved` or `correction_closure_super_admin` (`writeClosureChain`). The ordinary correction refusal carries `correction_super_admin_refusal`.

**The family**
- **F9** The only number source is `claim_contacts`. A non-nominee claimant has their own mobile; a nominee claimant has none there (the number is on the member's declaration). Filing writes no contact record and a refusal needs none, so some refused claims have none. Every approval path needs one with a live agreement.
- **F10** `readRefusedFilerRecipient` (`suspicion-notice.ts`) resolves "the claimant's number and language" both ways; it has no refusal or state precondition and does no decrypt. It does **not** check the agreement, nor either of the two successor rules in `readCorrectionRecipients` (`correction-chase.ts`).
- **F11** The app's claim card shows a refusal and a review. It shows **nothing that says "approved"** (after a won appeal and a final approval it still says the claim is being taken forward again): the five-step status line the Panel ruled (`-596` Q2 C, roster Row 69) is not built. A helpline operator does see a claim's state label.

**The sending**
- **F12** The closest analog is the suspicion notices: a daily 10:00 IST sweep (`apps/jobs/src/scheduler/claim-suspicion-notices.ts`), one child job per notice, a claiming transaction under the claim-row lock, then decrypt and send through `sendClaimDltSms` (`claim-dlt-sms-send.ts`). A config gap holds; no NEW row is written and stalled rows are parked; it is sent once fixed. The gap check includes the MSG91 template pre-flight (`smsPreflightGap`).
- **F13** Its table is once-ever per `(claim, purpose)`. A claim can get several answers (refused, reviewed, approved) ⇒ it cannot carry this text.
- **F14** The DLT text has two name boxes of 30 and a helpline slot (`sms-member-boxes.ts`, `sms-member-name.ts`); a test pins the files that may call `smsMemberName`.

## Which events are answers (the one definition; AC1, AC2)

| Event in the claim's stream | Counts as | ⛔ Not when |
|---|---|---|
| `claim.verifier_denied` | refusal | the claim's live `denied` verifier-decision row has reason `POST_DEATH_NOMINEE_CHANGE_REASON_CODE` (DL14) |
| `claim.state_trustee_denied` | refusal | `payload.trigger` is `correction_closure_approved` or `correction_closure_super_admin` |
| `claim.state_trustee_approved` | approval | |
| `claim.r9_outcome` | approval or refusal, by `payload.outcome` | an approval with `payload.from_state = 'state_trustee_approved'` (DL15) |
| `claim.appeal_stage1_reviewed`, `…stage2…`, `…stage3…` | review answered, when `payload.decision` is `reversed` or `upheld` | `decision` is `advance`; a lapse `check_again` (F5) |

**Never an answer:** `claim.verifier_approved`, `claim.approved`, `claim.verifier_decision_revised`, `claim.reversed`, `claim.denied_no_appeal`, `claim.closed`, `claim.lapse_exception_decided`.

## Build decisions: PROPOSED (BigDev to approve at Task 0; all are the author's)

| # | Decision | Why, and what it costs |
|---|---|---|
| DL1 | A daily sweep reads answers from `events_log`. **No decision writer is edited.** Due = (a candidate event with no FINISHED row) OR (an `attempting` row exists) | Every writer already leaves an event (F1). The other way is a row written by each of about ten writers: one missed path is a family never told. An `attempting` row must always come back, or a crashed send is never retried. Cost: the sweep reads all past decision events each day |
| DL2 | The table above is the only definition of an answer, one SQL fragment used by the sweep AND the locked re-check. The fragment yields **candidates**: every event the table counts, **suspicion refusals included, carrying a `suspicion` flag** | Two copies drift. A fragment that filtered suspicion refusals out could never record DL14's row |
| DL3 | **One text per answer event, ever.** Two answers between two sweeps send two identical texts (except DL5's overtaken approval) | Follows *"each time"* literally. Collapsing them would narrow the ruling |
| DL4 | An approval is the **final vote** (vote, R9, correction approve), not the commit | The note told the Panel the text goes *"when it is approved or refused there"* (the final vote). Cost: an approval can still be taken back after the family was texted |
| DL5 | **Only an approval is judged again at send time**, under the claim lock. It is `skipped_superseded` if the claim is not in `FINALLY_APPROVED_CLAIM_STATES` (a closed claim is not), or a later event of the claim is another answer or takes the approval back (F4). **A refusal or a review answer is always sent, even if the claim has been closed since** | `-699` Q2 A: *"each time a request is approved or refused"*, and *"there is an answer"* stays true. A withdrawn approval is no answer; approve, take back, approve again sends one text if no sweep ran in between. Cost: a family may read the text and find the claim closed; a claim closed on a fraud or found-alive finding may then get that text as well. See PQ1 |
| DL6 | **The number:** the claimant of THIS claim, by `readRefusedFilerRecipient` (own mobile, or the head of the nominee entry's correction chain), **plus BOTH successor rules** of `readCorrectionRecipients` (Task 3.3) | `-293` item 1 B's ratified words for the same person. Without the first rule, a person ruled out of payment is texted while the successor is not yet recorded. Once a successor is recorded, the text goes to them, though they did not file: **this departs from the note's told line, see PQ2**. ⛔ The chase's `payee === 'nobody'` arm: a refused claim may have no determination and its claimant still asked. No contact record ⇒ no text (recorded) |
| DL7 | **The agreement** must be `live` AND cover the claimant now on file (`agreementClaimantGeneration === claimantGeneration`) | *"if they agreed to be contacted"*: a claimant swapped by the helpline without a tick never agreed (`-369` decision 1 counts that as missing). Stricter than the correction and certificate texts, which read `live` only. Cost: such a claim gets no text, **and so does one where the helpline re-picked the SAME person after a nominee correction without ticking again**: the claim is still approved, and staff see nothing about the gap |
| DL8 | Daily **10:00 IST**, like the other claim texts | Cost: up to a day after the decision. An approval taken back the same day sends nothing |
| DL9 | A **new table** `claim_answer_notices`, one row per `(pariwar, claim, answer event version)` | Widening the suspicion table would change the `ON CONFLICT` target of four ratified once-ever texts |
| DL10 | No date floor and no backfill rule. A config gap holds; when set, every answer still due is sent | Nothing is in production, and `-349` bars a claim flow in production before its template is approved. Cost: a test or staging database sends its old answers at once |
| DL11 | The appeal switch `legal_review_status` is ⛔ not read | It gates appeal decisions; first-decision texts do not depend on it, and no review is answered while it is closed |
| DL12 | The "deceased member's name for a text" steps move out of the suspicion child into one helper both use | A second copy drifts (name mode, erased sentinel, two boxes). Cost: touches a tested file. Its behaviour tests keep their assertions; two file lists must take the helper (Task 5.1) |
| DL13 | A new delivery-report kind `an` (free on every branch on 2026-12-29) | A send row needs its own `CRQID` kind; `sn` looks up only the suspicion table |
| DL14 | A suspicion refusal gets ONE finished row (`skipped_superseded`, `skipped:suspicion_refusal`) the first time the sweep sees it, **written by the sweep itself, before any config check, with no child job** (so a config hold does not stop it) | This is the one exclusion staff can change later (F7): without the row, a months-old refusal is texted after a revision. Cost: a refusal first recorded as suspicion by mistake, and corrected after that sweep, never gets this text |
| DL15 | The R9 panel approving an already approved claim is not a new answer (our reading of *"each time a request is approved"*) | Nothing changes for the family. Cost: none of an extra text |

## PQ1 — the Panel's (does ⛔ block the build)

**§0:** what a family is told, where two ratified rulings touch ⇒ the Panel's by the template's gate. ⛔ No note file is written yet.

**The question:** *a family asks us to look again at a refused request and we agree, but the death is already being paid on another request, so theirs is closed in the same moment: do we text them that there is an answer?*

**The one fact that decides it:** `-699` Q1 A says one text when a review is answered; `-318` Q3 A says no text when a request is closed this way. Here one act is both.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | No text | The app says the request is closed, when they look | A family that asked by phone hears nothing unless it calls |
| **B** | The `-699` text, which does not say yes or no (built, by DL5) | They look or call, and are told it is closed | A second family's claim on a death being paid gets a text at the moment the Panel chose, for closure, to send none |

**Our suggestion: B** — they asked, and the words do not alarm. B is `-699` as written, so it is built; if the Panel says A, a review answer whose claim was closed by the same act is skipped (one condition).

**Evidence:** `closeClaimIfDeathPaid` is called after a reversal in `appeal-persist.ts` (`applyAppealStage1Outcome`, stage 3) and `appeal-panel-persist.ts`. Read, ⛔ run. `-318` Q3 as put: `trustee-panel-routing-note-2026-10-10-6-28-one-payment-per-death.md`, section Q3.

## PQ2 — the Panel's (does ⛔ block the build)

**§0:** who is told ⇒ the Panel's.

**The question:** *when a trustee has agreed to pay a successor, who did not make the request, do we send the successor the text?*

**The one fact that decides it:** the note told the Panel *"only the person who made the request gets the text"*; by then the person we pay may be someone else.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | The recorded successor gets it (built, DL6) | The person to be paid hears there is an answer | Goes past the told line |
| **B** | No text once a successor is recorded | Nobody is texted on that claim | The person to be paid must call or be called |

**Our suggestion: A.** The person who first asked is ⛔ texted under either. B is one condition. BigDev may choose B as the interim at Task 0.2.

## Acceptance Criteria

1. **Answers.** Each event counted in the table above, written by the REAL writer, gets exactly one notice row, and one text when a number and agreement exist. Every writer path of F2 that gives an answer is covered (neither correction closure gives one).
2. **Not answers.** No text for: a District Admin approval; the cycle commit; a stage advance; a lapse `check_again`; a suspicion refusal; either correction closure; a decision revision; `claim.reversed`; an R9 approval of an already approved claim. No row either, except the one skip row of a suspicion refusal (DL14), which stays silent after a later revision. A review of a suspicion refusal DOES send.
3. **Once per answer.** A second sweep, a retried job and a replayed request send nothing more. A claim refused, then reversed, then approved gets three texts. A claim approved, taken back and approved again before the sweep gets one. A crash after the gateway accepts may send twice (the recorded at-least-once of 6.19b); `attempt_count` shows it.
4. **Approval no longer standing (DL5).** A fresh approval that is closed, taken back or overtaken finishes `skipped_superseded` with no send. A refusal or review answer is sent even if the claim is closed. An `attempting` row is always taken up again; one that now fails the re-check finishes `error` / `exhausted:recheck_<reason>` with a "may have sent" alarm, ⛔ never `skipped_superseded` or `no_target`.
5. **Who (DL6).** Only the claimant on the contact record (for a succession payment, the recorded successor). ⛔ Never the other nominees, the declared nominee who did not file, a former claimant while a successor is authorised, the District Admin or the dead member's account number. No contact record, no sendable number or an unauthorised claimant ⇒ a fresh row finishes `no_target` with its reason, one alarm, ⛔ no text.
6. **Agreement (DL7).** Revoked, missing or not covering the claimant ⇒ a fresh row finishes `no_target:agreement_not_live`, ⛔ no decrypt of a number, ⛔ no text.
7. **Words.** The rendered English and Hindi equal `-699`'s, byte for byte, apart from the two placeholders (`{member}` is sent as the two boxes `{member1}{member2}`); the registered text on the DLT sheet equals the same. The same words for an approval, a refusal and a review. ⛔ No amount, date, reason, outcome or claim number.
8. **Name.** The Pariwar's mode-resolved name, whole up to 60 across the two boxes, else the shortened form; still too long ⇒ the core refuses and alarms; erased or unresolvable ⇒ `no_target`.
9. **Language.** The claim contact record's `contact_locale`.
10. **Holds.** Gateway, either locale's template id, the MSG91 pre-flight of either locale's template, the Pariwar's helpline, or any Secret Manager fault ⇒ no send enqueued, no new row (DL14's skip row excepted), in-flight rows parked, one alarm; sent once fixed. ⛔ Never a fixture `accepted`.
11. **The record.** One row: what is known (⛔ never `delivered`), a keyed hash of the number, ⛔ no name and ⛔ no number anywhere (row, job data, log, alarm). RLS per Pariwar; no DELETE; a finished row cannot be changed. Delivery reports resolve kind `an`, and every other kind (13.9's `rd` included) still resolves.
12. **Nothing else moves.** No claim state, event, decision row or existing text is written or changed. The suspicion notice tests' and `sms-member-name`'s assertions are unchanged; only their file lists gain the new helper.

## Tasks / Subtasks

- [x] **Task 0 — Before any code** (all ACs)
  - [x] 0.1 `git fetch origin`; check 13.9 is on `main` (or rebase onto it); re-check the NUMBERS in this file's header; check `ListAgents` and the other worktrees.
  - [x] 0.2 Put DL1–DL15 to BigDev with their costs, PQ1 and PQ2 (both the Panel's; BigDev says when they go, and the build does not wait). Put the go-live items at the end of Dev Notes to BigDev in the same message.
  - [x] 0.3 Record the answers as an author-commit in `.decision-log.md`, committed ALONE, before records and code.
- [x] **Task 1 — Words and templates** (AC7)
  - [x] 1.1 `packages/i18n/locales/{en,hi}/claim.json`: `answer_sms.notice` with `{member1}{member2}` and `{helpline}`, plus `$comment.answer_sms` (the ruling; must match the DLT content byte for byte). Append only.
  - [x] 1.2 A new sibling registry `apps/jobs/src/scheduler/claim-answer-sms-templates.ts` (copy `suspicion-notice-sms-templates.ts`'s shape): config keys `sms.dlt.template_id.claim_answer_notice.{hi,en}`, registered text with `{#var#}`, slots `[...MEMBER_BOX_SLOTS, HELPLINE]` (`HELPLINE` is local to the analog: declare it, `cbn`, ≤ 14), render through `t()`.
  - [x] 1.3 Add the file to `REGISTRY_FILES` (`scripts/dlt-typed-variables/lib.ts`), or CI fails; `git add` it before running the gate.
  - [x] 1.4 `docs/launch-gate-inventory/dlt-template-requests-6-19.md`, templates 29 (hi) and 30 (en): the main-table row (message, locale, story, config key, variable types, MSG91 `##name##` form); the registered text; the justification for three variables; the MSG91 SMS type, **Unicode for both** (a name value may be Devanagari, as for 14, 23, 24); the segment cost; a Record row. In *"If DLT rejects a template"* add **29 and 30, English AND Hindi: the Panel's (`-699`), back to the Panel before the id is set**, and except them from the *"every Hindi text is the author's"* row.
  - [x] 1.5 Test like `suspicion-notice-sms-templates.test.ts`: real `t()`, the DLT shape check, the sheet row (MSG91 form, `needsUnicode`), and the `-699` sentences as literals.
- [x] **Task 2 — Table** (AC3, AC11)
  - [x] 2.1 `packages/domain/src/schema/claim_answer_notices.ts` + export; hand-written migration `0266` (re-check) + `meta/_journal.json`. ⛔ Never `pnpm db:generate`.
  - [x] 2.2 Model it on `0151` **plus** `0155` (composite FK `(pariwar_id, claim_case_id)`; the eight outcomes; `attempting` / parked CHECKs; `detail` grammar and length; `aging_since`, `parked_at`; column-narrowed grants, the INSERT grant naming `answer_event_version`; the BEFORE UPDATE trigger; ENABLE + FORCE RLS). Add `answer_event_version bigint NOT NULL`; UNIQUE `(pariwar_id, claim_case_id, answer_event_version)`.
  - [x] 2.3 RLS policy file + export (pattern `claim-suspicion-notice-rls.ts`), and a policy-regression spec.
- [x] **Task 3 — Domain** (AC1–AC6, AC9)
  - [x] 3.1 `packages/domain/src/claim/answer-notice.ts`, exported from `claim/index.ts`: ONE answer predicate (the table); a keyset selector over `claims` joined to `events_log` by `(pariwar_id, stream_id)` — the cursor is the PAIR `(claim_case_id, event_version)`, or a claim's second answer is skipped at a page edge — due as DL1 (⛔ a plain anti-join: exclude only FINISHED rows, and always return `attempting` ones, as `selectDueSuspicionNotices` does); each row carries the `suspicion` flag; `recordSuspicionSkip` (claim lock, re-check, insert DL14's row); cross-tenant on the BYPASSRLS pool with its DELIBERATE block and a test-only `allow` list; `begin`, `finalise`, `noteTransient`, `listStalled`, `parkHeld`, `expireExhausted` (mirror `suspicion-notice.ts`; the hold scope is the Pariwar).
  - [x] 3.2 `begin`: claim row `FOR UPDATE` with `lock_timeout`; then in this order: DL14 (a suspicion refusal: a fresh row finishes `skipped:suspicion_refusal`, an `attempting` one `error` / `exhausted:recheck_not_an_answer`); re-check the event is still a candidate; DL5 (approvals only); contact record present; DL7; DL6's successor rules; then the row. A fresh row that fails finishes as AC4–AC6 say (a fresh event that is no longer a candidate writes no row); an `attempting` row that fails finishes `error` / `exhausted:recheck_<reason>`. ⛔ No KMS, ⛔ no decrypt inside; ⛔ never catch a DB error inside.
  - [x] 3.3 Recipient: call `readRefusedFilerRecipient`; read agreement by `readClaimContactAgreementState` (by id, ⛔ by subject) and the two generation columns from `readClaimContact`. **Always** read `getEffectiveNomineeDeclaration` and apply both rules of `readCorrectionRecipients`, **including when `claimantSuccessionClaimId` is null** (rule (a) is exactly that case): (a) `payeeOfDeclaration(status) === 'authorised_person'` and the record's `claimantSuccessionClaimId` differs from the declaration's `successionClaimId` ⇒ no text; (b) no `claimantNomineeVersionId`, `claimantSuccessionClaimId` set and different ⇒ no text. ⛔ Its `'nobody'` arm (DL6).
  - [x] 3.4 A `detail` builder for this table: reuse `suspicionNoticeDetail`'s send classification and `sanitizeSmsGatewayCode`, and the analog's name / decrypt / hash / config values. Own values: `skipped:{claim_closed,approval_withdrawn,suspicion_refusal}`; `no_target:{no_contact_record,agreement_not_live,claimant_not_authorised,no_sendable_number}`; `exhausted:{attempting_three_days,recheck_{claim_closed,approval_withdrawn,not_an_answer,no_contact_record,agreement_not_live,claimant_not_authorised}}`. Keep the CHECK and the pattern in lockstep, as `SUSPICION_NOTICE_DETAIL_PATTERN` is.
  - [x] 3.5 No new `audit.writeAuditEntry` here (the access-wrapper gate; the row is the record).
- [x] **Task 4 — Delivery-report kind `an`** (AC11)
  - [x] 4.1 `sms-delivery/correlation.ts` (list AND regex); `schema/sms_send_deliveries.ts` and its CHECK; the inbox `CRQID` CHECK, both in this story's migration and in `schema/sms_delivery_report_inbox.ts`; `reports.ts` (`LOOKUP`, and the hand list in `countSilentSmsSends`); `apps/jobs/src/sms-delivery-silence.ts`; `CLAIM_SEND_ROW_KINDS` in `claim-dlt-sms-send.ts`. **Write both CHECK lists from the newest replacement on any branch** (13.9's `0265` adds `rd`), ⛔ from `0202`.
  - [x] 4.2 Their tests: `correlation.test.ts`, the `sms-send-deliveries` and `sms-delivery-report-inbox` policy specs, and in the delivery correlator live test the per-kind map AND the silent-count object and alarm string.
- [x] **Task 5 — Jobs** (AC1, AC3, AC8, AC10)
  - [x] 5.1 DL12: extract the name steps of `runSuspicionNoticeChild` (mode, KYC decrypt, erased sentinel, `resolveMemberFacingDeceasedName`, `smsMemberName`, the two boxes) into `claim-sms-deceased-name.ts`. In `CALLERS` (`apps/jobs/tests/sms-member-name.test.ts`) it replaces `claim-suspicion-notices.ts`; add it to `NOTICE_MODULES` (`apps/jobs/tests/claim-suspicion-notice-no-decision.test.ts`), or it leaves that fence. The mode is read in its own transaction, before the claiming one.
  - [x] 5.2 `claim-answer-notices.ts`: sweep and child, following `claim-suspicion-notices.ts` step for step (config check FIRST, `smsPreflightGap` included, park, give-up after 3 IST days of un-held time, one child per answer, payload `{ claimCaseId, answerEventVersion }` only, `preflightFailOpen: false`, `correlation: { kind: 'an' }`). **One departure from the analog:** for a due row with the `suspicion` flag and no `attempting` row, the sweep calls `recordSuspicionSkip` in its own scoped transaction BEFORE `gapOf`, and enqueues no child (a held child returns before `begin`, so it could not write it).
  - [x] 5.3 `QUEUE_NAMES` (`packages/queue`), register in `boot.ts` beside the suspicion workers with `claimCorrectionDeps`, cron `0 10 * * *`, tz `CLAIM_CORRECTION_TZ`, the sweep's expiry set on both `createQueue` and `schedule`.
- [x] **Task 6 — Records** (go-live)
  - [x] 6.1 A roster row (next free number at commit): both templates approved and ids set, the helpline set per Pariwar (`-349`), plus BigDev's answers to the go-live items.
  - [x] 6.2 Add the "nothing to scrub" note in `member/anonymize.ts` beside `claim_suspicion_notices`'s; `deferred-work.md` for anything left; a dated note on `epics.md` Story 6.42.
  - [x] 6.3 At landing (written on the branch, true on `main` when it lands): a dated line in `docs/appeal-procedural-fairness/README.md` §3 that condition 5 is met in code, and that the text still needs its templates.
  - [x] 6.4 `docs/runbooks/personal-data-breach-response.md`, "Where encrypted fields are decrypted", the **Jobs** list: add the new job and the name helper. Changelog row as 2026-11-22's (appendix working list only, ⚠ BigDev to confirm no re-sign).
- [x] **Task 7 — Proof** (all ACs) — the list under Tests. The full `ci:local` run comes once, after the code review.

### Review Findings

`bmad-code-review` 2026-12-29 at `0c511f99c`, against `origin/main` `aac556bb4`. **Chunk 1 of 2: the domain layer** (`packages/domain`, `packages/queue`; `-714` excluded). Three
read-only layers (Blind, Edge Case, Acceptance). No test was run; every finding comes from reading the code. Severity is the triage's. Chunk 2 (the job, the words and templates,
the `-714` helpline page) is owed.

**Decision needed**

- [x] [Review][Decision] A nominee who filed and is found to have taken part, or is not yet told apart from the person found, still gets the answer text (medium) — **RESOLVED 2026-12-29,
  BigDev: *"1"*** (`2026-12-29-715`): asked of the Panel (`trustee-panel-routing-note-2026-12-29-6-42-a-nominee-found-to-have-taken-part.md`, WRITTEN, ⛔ sent, ⛔ ruled); until it rules
  the answer text is not sent to them (the patch below). As found: the re-check's two successor rules act only once a successor is involved and DL6 drops the chase's `nobody` arm,
  so `withheldNomineeRoots` is never asked; refusing a claim and answering a review are not held up by a finding. The older appeal text (`-293`) is unchanged and asked in the note.
  ⭐ **RULED the same day, `2026-12-29-716` (DR + KB): Q1 A, Q2 B, Q3 A** — found: never; ⛔ yet cleared: the answer WAITS (⛔ row; a claimed row parked); the older text unchanged. ⚠ Open: on a refused request
  with no appeal and no other request staff cannot say, so the wait has ⛔ end (`deferred-work.md`); the Panel was ⛔ told.

**Patch**

- [x] [Review][Patch] Do not send the answer text to a nominee claimant under a live finding unless their entry is one cleared on this claim (`2026-12-29-715`, interim until the Panel rules; medium), with its legs: found, not yet told apart, re-declared, corrected, and the cleared controls. The review of the fix found the first build (withhold only what `withheldNomineeRoots` lists) let a re-declared entry, or a claim with no determination, through [`packages/domain/src/claim/answer-notice.ts` `recheck`]
- [x] [Review][Patch] The give-up's send-lease guard has no leg: no row has an old `aging_since` and a fresh `claimed_at` (checklist family 2, medium) [`packages/domain/src/claim/answer-notice.ts` `expireExhaustedAnswerNotices`; `packages/domain/tests/integration/claim/answer-notice.spec.ts`]
- [x] [Review][Patch] The Pariwar filter on park and give-up has no leg with a held and an un-held Pariwar together (checklist family 3, AC10, medium) [same two files]
- [x] [Review][Patch] No leg drives an `attempting` row to `exhausted:recheck_approval_withdrawn` or `exhausted:recheck_claimant_not_authorised` (AC4, low) [`answer-notice.spec.ts`]
- [x] [Review][Patch] The take-back arm of `overtaken` is redundant by construction (the state check or a later answer always catches the same case), so no leg can fail without it; say so, and correct the Completion Notes' *"DL5's four arms … each seen red"* if it was counted (low) [`answer-notice.ts` `readAnswerFacts`]
- [x] [Review][Patch] The successor-recorded leg proves the successor path for an approval only, and `expect(one).not.toBe(two)` compares two fresh random ids and cannot fail (low) [`answer-notice.spec.ts`, rule (a) leg]

**Carried to chunk 2:** answers held by a config gap count toward the sweep's 20,000 bound (the same shape as the suspicion sweep).

**Dismissed (10):** no date floor (DL10); a suspicion reason revised before the first sweep or onto a later event (DL14, trap 5; a claim has one `claim.verifier_denied`); a permanent
`no_target` (AC5, AC6, go-live item 3); the daily full read (DL1's cost); `recordSuspicionSkip` on an `attempting` row (the sweep sends those to the child); R9 from `approved` /
`settled` (not routable); duplicate claim ids in the park / give-up result (wording counts notices); the test helper's page size (equals the cap); an approval texted after a route
to R9 (DL4); no text for a refusal between a trustee's yes and the successor being recorded (told in the `-712` note).

**Chunk 2 of 2 (2026-12-29):** the job, the words and templates, the `-714` helpline page. Three read-only layers, against the same `0c511f99c`. No test was run.

**Decision needed (chunk 2)**

- [x] [Review][Decision] The helpline page's line about an earlier claimant's agreement gave no way to act in two cases (medium) — **RESOLVED 2026-12-29, BigDev: *"1, apply"***: the line adds
  *"If an answer was given and no text went out, it may not be sent later, so please call the claimant."* (every state), and the ask-again sentence is *"Read the agreement aloud to the claimant now on file. Tick the box only if
  they are the one on the call."* The first sentence was changed the same day, BigDev *"yes"*: as first approved it was untrue of an answer not yet processed or held, which a new tick DOES let out. As found: an answer already recorded as not sent is ⛔ sent after a new tick, and a claim the helpline cannot write offered no next step.

**Patch (chunk 2)**

- [x] [Review][Patch] Answers held by a config gap count toward the sweep's 20,000 bound, so one Pariwar's held answers can cut off other Pariwars' every day (low) [`apps/jobs/src/scheduler/claim-answer-notices.ts` sweep step 4]
- [x] [Review][Patch] The sweep's choice of which Pariwars the give-up covers has no job leg: a row already old enough, in a held Pariwar, beside an un-held one (checklist family 3, AC10, medium) [`apps/jobs/tests/claim-answer-notices-live.test.ts`]
- [x] [Review][Patch] The HELD alarm says *"not configured"* for a Secret Manager fault too and names no cause (low) [`claim-answer-notices.ts` step 5]
- [x] [Review][Patch] Job legs missing (low): a template-id Secret Manager fault; a pre-flight that fails the English template only; an `attempting` row whose reason became suspicion goes to the child; a second page [`claim-answer-notices-live.test.ts`]
- [x] [Review][Patch] Job legs missing (low): a transient number decrypt; the *"may have sent"* wording on a re-claimed `no_target`; the 10:00 IST schedule and boot registration [same file]
- [x] [Review][Patch] Records (low): roster Row 82's accepted list omits the `-715` interim and its unsent note; the DLT sheet says *"no new row is written"* while unset, but DL14's skip row is (AC10) [`docs/launch-gate-inventory/inventory-roster.md`, `dlt-template-requests-6-19.md`]

**Deferred (chunk 2)**

- [x] [Review][Defer] A child that throws a non-transient error before claiming writes no row and raises no alarm, and is re-enqueued daily [`claim-answer-notices.ts` child handler] — deferred, pre-existing (the suspicion child has the same shape)
- [x] [Review][Defer] A gateway that accepts but answers late is retried, so one family can get the same text many times before the give-up [`claim-dlt-sms-send.ts`] — deferred, pre-existing (the send core of every claim text)
- [x] [Review][Defer] A config value removed between the child's check and the send ends the answer `error` for good [`claim-dlt-sms-send.ts`] — deferred, pre-existing (a narrow race in the send core)
- [x] [Review][Defer] The helpline page does not know that `-715` will withhold the text, and shows the agreement as on file or asks for a tick — deferred until the Panel rules on the note

**Dismissed (chunk 2, 6):** a helpline number longer than the slot (the send core exempts the helpline from the length rule); a transient config fault held until the next day (as built in the
analog); a database error on the name read (still retried); a whitespace-only name (unchanged behaviour, moved); old held answers all sent when the hold lifts (DL10); the tick box on the page
when the state is `other_claimant` (rendered independently of the agreement state).

**After the patches (2026-12-29).** The fix was reviewed three times by a second reader before commit. Round 1: the first `-715` build let a re-declared entry, or a claim with ⛔ determination,
through; the rule (a) leg no longer guarded rule (a); an unused variable; ⛔ a corrected-entry leg. Round 2: a tuple type that fails `tsc`; a helpline sentence that was untrue of a held answer
(changed, BigDev *"yes"*); a roster line read too widely. Round 3 (the `-716` wait): *"`parked_at` is set once"* had ⛔ leg (added); two items recorded in `deferred-work.md`.

- **RULED `2026-12-29-717` (DR + KB, B):** staff can record whether a person is the one found on a refused request too — ⛔ built here; owed by row `6-45`. Until it lands the text waits.
- **Story status stayed `review`** until it landed (Task 6.3 and the full `ci:local` run were then owed; both done). **`done` since the landing, 2026-12-29** (the Change Log).


## Tests

- **Domain, live database, through the REAL writers** (6.16a's lesson: legs that only append events hid a real fault). One leg per path of F2, each asserting what the selector returns. Then the exclusions of AC2, each with a control that differs only in the excluded fact (a suspicion refusal vs an ordinary one; a closure vs a super-admin refusal; `check_again` vs `allowed`; `advance` vs `reversed`; an R9 approval of an approved claim vs of an unapproved one).
- A suspicion refusal that is later reversed: the OLD refusal event still does not send; the review answer does. A suspicion refusal revised to another reason AFTER the first sweep: still nothing. A suspicion refusal swept while config is HELD gets its skip row, and no child job.
- Re-check legs: approval taken back before the child; approve, take back, approve again (one text); approved claim closed before the child; **refused claim closed before the child (SENT)**; review won and closed as death-paid in one act (SENT, PQ1's B); an `attempting` row whose answer, agreement or claimant changed (`error`, alarm).
- A crashed `attempting` row is selected again, including when its event is no longer an answer.
- Recipient legs: non-nominee; nominee with a corrected entry (head of chain); no record; revoked; claimant swapped without a tick; **successor authorised but not yet recorded (the old claimant gets nothing)**; successor recorded (they get it); successor taken back; two claims of one death each reach only their own claimant.
- **Jobs:** held then released, for each cause including the pre-flight; park and give-up; retry keeps one row; over-long name; erased name; no number in any payload, log or alarm (assert on captured output); `hi` and `en`.
- A source test that the new jobs, helper and domain files write no claim decision, event or state (pattern `claim-suspicion-notice-no-decision.test.ts`).
- RLS policy regression; the finished-row trigger; the UNIQUE; the `detail` CHECK against the pattern string.
- **Turn each guard off once and see its test fail,** at least: each exclusion, DL5's state and overtaken arms, DL14's row, the agreement check, the generation check, each successor rule, the `attempting`-row selection, the held-config check, the UNIQUE. Say "proven red" only for those actually broken.
- Run: `env -u DATABASE_URL` before any unscoped run; live tests on `:5433`; check the machine's load first and run one heavy suite at a time. Sweeps in tests use the `allow` list (global sweeps race across spec files). Full `ci:local` once, after all review chunks. Also `pnpm microcopy:test` and `turbo` lint and typecheck before the PR.

## Dev Notes

### Do not
- edit any decision writer, `state.ts`, an event schema, or an existing SMS key or template;
- add a text for a step in between, for a commit, or for a closure itself;
- use `standingSuspicionRefusalSql` or `current_state` to decide what a past event WAS (F7);
- send through `dispatch()` or the alert ladder; the WhatsApp copy and the undelivered ladder follow only the correction and certificate chases, and are ⛔ extended;
- add a staff screen, an app change, a feature flag or a new package.

### Traps
1. `claim.reversed` sits next to the review event. Counting it doubles the text.
2. `claim.appeal_stage1_reviewed` with `reversed` is not always a win (F5). Match the event just before it in the stream (the two are written in one transaction).
3. An R9 answer has only `claim.r9_outcome`; a filter on `*_approved` / `*_denied` misses it.
4. A refusal through escalation resolution is a trustee's act and writes no `denied` verifier row; it is an ordinary refusal here, as it is for the suspicion texts.
5. A revision that moves a refusal OFF the suspicion reason BEFORE the first sweep makes it an ordinary refusal: one extra neutral text may go. After the first sweep DL14's row stands. A revision ONTO it after this text went changes nothing already sent.
6. KMS under the claim-row lock stalls every writer of that claim: decrypt only after the claiming commit.
7. `t()` ignores an extra parameter and throws on a missing one; the core's `values` check catches a mismatch.
8. The jobs pool has two connections: ⛔ no audit write or second client inside a scope transaction.
9. 13.9 edits the same CHECKs, lists and files (kind `rd`, `CALLERS`, the sheet, `boot.ts`, the queue names). Merge its entries; ⛔ replace them.

### Files

| Change | Files |
|---|---|
| New | `packages/domain/src/claim/answer-notice.ts` · `schema/claim_answer_notices.ts` · `policies/claim-answer-notice-rls.ts` · one migration · `apps/jobs/src/scheduler/{claim-answer-notices,claim-answer-sms-templates,claim-sms-deceased-name}.ts` · tests |
| Domain | `claim/index.ts` · `claim/suspicion-notice.ts` (exports only, if any) · `schema/index.ts` · `policies/index.ts` · `schema/{sms_send_deliveries,sms_delivery_report_inbox}.ts` · `sms-delivery/{correlation,reports}.ts` · `member/anonymize.ts` (comment) |
| Jobs, queue | `boot.ts` · `sms-delivery-silence.ts` · `scheduler/{claim-suspicion-notices,claim-dlt-sms-send}.ts` · `tests/{sms-member-name,claim-suspicion-notice-no-decision,sms-delivery-correlator-live}.test.ts` · `packages/queue/src/index.ts` |
| Copy, gates, docs | `packages/i18n/locales/{en,hi}/claim.json` · `scripts/dlt-typed-variables/lib.ts` · the DLT sheet · the roster · `deferred-work.md` · appeal README · the breach runbook |

**Current behaviour of the files changed, and what must keep working:** `claim-suspicion-notices.ts` sends four once-ever texts; only its name block moves out (5.1). `claim-dlt-sms-send.ts` classifies every gateway and config result; only its list of kinds grows. `correlation.ts` and the two CHECKs define which `CRQID`s a delivery report may name; every existing kind stays.

**No library is added or upgraded,** so no version research was needed (pg-boss, Drizzle and Vitest used as in the analog).

### Config
`sms.dlt.template_id.claim_answer_notice.{hi,en}` and `sms.claim_correction.helpline_number.<pariwarId>` (existing), Secret Manager with an env fallback (`resolveSmsDltConfig`). Nothing is provisioned by this story. Known recorded risk in `deferred-work.md`: dotted secret names are unverified against Secret Manager.

### Go-live items for BigDev (found walking the family's journey; none is built here)

| # | What | Suggested |
|---|---|---|
| 1 | An APPROVED family that opens the app, as the text asks, sees nothing that says so; after a won appeal it still reads that the claim is being taken forward again (F11, Row 69 not built). It learns by calling | One line on the new roster row: ⛔ switch this text on before Row 69 lands, or accept that approved families call |
| 2 | The app opens a claim only on the phone that filed it (`-593`); a family that filed by phone can only call | No change; already ruled |
| 3 | A refused claim with no contact record, or a claimant who never agreed, is never texted; a number or agreement added LATER does not send that answer again | Accept; ruled *"if they agreed"* |
| 4 | Counsel has not yet approved the agreement to be contacted (the note's "Still uncertain" 3) | Keep with counsel's existing items |
| 5 | The text says to call the helpline. What the operator then says is row `6-41`'s (ruled `-698`, not built; roster Rows 59, 60) | ⛔ switch this text on before `6-41` lands, or accept today's answers. One line on the new roster row |
| 6 | DL7: a claim whose claimant was re-picked by the helpline without a tick is approved and never texted, with no staff signal | Accept, and tell helpline staff to tick again when they re-pick |

### Previous work to read first
`6-24b-filing-code-and-texts-to-the-nominee-in-place-at-the-death.md` (the machine copied: RB2–RB5, RB12 and its traps); decision `2026-10-10-302` (held config, parking, the `detail` grammar); `6-37e` (the two name boxes); `6-16a` (the appeal writers); 13.9's story (a delivery-report kind added end to end).

### Project Structure Notes
Claim texts live in `apps/jobs/src/scheduler/` with a sibling template registry per family of texts; their row, selector and claiming transaction live in `packages/domain/src/claim/`. No conflict with the unified structure.

### References
- `.decision-log.md`: `-699`, `-701`, `-680` items 3 and 5, `-293`, `-318`, `-349`, `-369`, `-302`
- `_bmad-output/planning-artifacts/epics.md` § Story 6.42; the routing note named above
- `docs/appeal-procedural-fairness/README.md` §3; roster Rows 30, 59, 60, 69
- Code: `packages/domain/src/claim/{project,state,suspicion-notice,suspicion-refusal,appeal-persist,appeal-panel-persist,lapse-exception-persist,correction-closure,claim-contact-check,correction-chase,correction-crypto,nominee-effective,nominee-vote-undo,r9-voting-persist,one-payment-per-death}.ts`; `apps/jobs/src/scheduler/{claim-suspicion-notices,claim-dlt-sms-send,suspicion-notice-sms-templates,sms-member-name,sms-member-boxes}.ts`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`)

### Debug Log References

- 2026-12-29, live database (PostgreSQL 16.16, own container): domain 716 files, 11,236 passed, 1 skipped; jobs 126 files, 2,813 passed. Without a database: API 1,827 passed (its live specs skipped, ⛔ run here); every other package green. Lint and typecheck 42 of 42; 28 root gates' checks green (25 with their own tests; the three field-worker ones, the check only) and six turbo gates. ⛔ Run: `expo-config`, the two determinism replays, the API's live specs, the browser jobs (all in the full run after the review).

### Completion Notes List

- 2026-12-29 (create-story): story written from the code and the rulings; no test run.
- 2026-12-29 (validate): checked against the code, the rulings and the other branches; no test run.
- 2026-12-29 (dev, Task 0): stacked on 13.9's tip `46cbe454b` (PR #437 open). BigDev's answers are `2026-12-29-711` (DL1–DL15 as proposed, DL7's gap to `deferred-work.md`, PQ2's A and PQ1's B as the interim, the text waits for Row 69 and row `6-41`). The Panel note is `trustee-panel-routing-note-2026-12-29-6-42-who-gets-the-answer-text.md`, SENT from `ec22c0ba1`.
- 2026-12-29 (dev): the Panel RULED that note the same day, `2026-12-29-712` (Trustee-ratified, DR + KB): PQ1 = **B**, PQ2 = **A**. Both are what DL5 and DL6 build; no question is open.
- 2026-12-29 (dev, Tasks 1–7): **built.** One SQL expression (`answerKindSql`, `packages/domain/src/claim/answer-notice.ts`) says what an answer is; the selector, the locked re-check and "a later answer" all read it. No decision writer was edited. Table `claim_answer_notices` (migration `0266`), delivery kind `an`, templates 29 and 30 on the DLT sheet, the 10:00 IST sweep and its child, the shared name helper `claim-sms-deceased-name.ts`.
- Choices made while building, inside the DLs: (1) every `no_target` alarms once, the agreement one included (AC6 names no alarm; a contact record always has an agreement, so it is rare and it is the only trace of DL7's gap); (2) `configSet`, `helplineGap` and `sampleIds` are exported from `claim-suspicion-notices.ts` and used by both jobs, ⛔ copied; (3) the answer text's modules joined the existing no-decision fence instead of a second copy of it; (4) the give-up uses the suspicion notices' cutoff and lease constants.
- Guards: 27 switched off one at a time in isolated copies with their own databases, each seen red, with green controls: every exclusion, DL5's four arms, both agreement checks, each successor rule, the `attempting` selection, the pair cursor, the lease, DL14's check and its order before the config, both holds, the pre-flight, both locales, the held give-up, the UNIQUE. Two survived the first pass (the lease; DL5's state arm) and got a test each.
- Rebased onto `main` `aac556bb4` after 13.9 landed: the code is byte-identical to the tree that was tested. The note was sent from `ec22c0ba1`, which is `0d234bd69` since the rebase (same content).
- 2026-12-29, after the build (`2026-12-29-714`): **6.42-D1 closed.** The helpline's page read only whether the agreement was withdrawn, so it showed an earlier claimant's as on file. A fourth state, `other_claimant` (domain, contract, page), says it was given by an earlier claimant and asks for a new tick where the page can record one. `missing` (the approval check) does not read it. This is the one staff-screen change; the story's *"⛔ add a staff screen"* and *"what staff see"* lines are amended by that decision.
- 2026-12-29 (code review): **corrects the guards line above** — DL5's take-back arm, switched off alone, fails ⛔ leg (37 of 37 passed): the state check or a later answer always catches the same case. The other
  guards added by the review were each seen red: the found-person arm, the wait, the parking, `parked_at` set once, the give-up's lease and Pariwar filter, the sweep's bound, the give-up's held / un-held choice.
- 2026-12-29 (code review): `-715`, `-716`, `-717`. Targeted runs green: typecheck (domain, jobs, admin), the answer-notice, claim-contact and policy specs, the three job spec files, the helpline page test, lint,
  the wording gate. ⛔ The full `ci:local` run is still owed.
- 2026-12-29, **the local gate on `f00ad2b11`** (fresh PostgreSQL 16.16), ⛔ one clean pass: `ci:local` 43 jobs passed, 2 failed, each then run by hand and green. `test (unit)` at `--concurrency=4`: two
  `bank-parsers` time limits under load, turbo stopped at 26 of 34 tasks; again at `--concurrency=2 --continue`: 39 of 39. `integration-tests`: domain 716 files and the small packages passed; `jobs` 124 of
  126 files, two tests in `pool-lifecycle-live` (a timestamp comparison) and `wa-opt-in-lasting-yes` (a timeout), neither file touched by this branch; both files alone 25 of 25. `api` was ⛔ reached by that
  run; alone: 362 files, 5,036 passed, 2 skipped.
- **Not done here (as written at the build):** Task 6.3 (the appeal README's dated line) is owed at landing; the full `ci:local` run comes once, after the code review; nothing is pushed. Both are done since (above). The text stays held until roster Row 82 closes.

### File List

- changed (`-714`): `packages/domain/src/claim/claim-contact-persist.ts` · `packages/contracts/src/claims/contact.ts` · `apps/admin/src/modules/helpline-claims/{HelplineClaimContact.tsx,i18n-en.ts}` · tests `packages/domain/tests/integration/claim/claim-contact.spec.ts`, `apps/admin/tests/helpline-claim-contact.test.tsx`, `apps/api/tests/integration/claims/claim-contact.spec.ts`
- changed: `_bmad-output/implementation-artifacts/deferred-work.md`
- changed: `_bmad-output/planning-artifacts/epics.md`
- changed: `apps/jobs/src/boot.ts`
- new: `apps/jobs/src/scheduler/claim-answer-notices.ts`
- new: `apps/jobs/src/scheduler/claim-answer-sms-templates.ts`
- changed: `apps/jobs/src/scheduler/claim-dlt-sms-send.ts`
- new: `apps/jobs/src/scheduler/claim-sms-deceased-name.ts`
- changed: `apps/jobs/src/scheduler/claim-suspicion-notices.ts`
- changed: `apps/jobs/src/sms-delivery-silence.ts`
- new: `apps/jobs/tests/claim-answer-notices-live.test.ts`
- new: `apps/jobs/tests/claim-answer-sms-templates.test.ts`
- changed: `apps/jobs/tests/claim-correction-send.test.ts`
- changed: `apps/jobs/tests/claim-suspicion-notice-no-decision.test.ts`
- changed: `apps/jobs/tests/sms-delivery-correlator-live.test.ts`
- changed: `apps/jobs/tests/sms-delivery-correlator.test.ts`
- changed: `apps/jobs/tests/sms-member-name.test.ts`
- changed: `apps/jobs/tests/sms-segment-cost.test.ts`
- changed: `docs/launch-gate-inventory/dlt-template-requests-6-19.md`
- changed: `docs/launch-gate-inventory/inventory-roster.md`
- changed: `docs/runbooks/personal-data-breach-response.md`
- changed: `packages/channels/tests/sms.test.ts`
- new: `packages/domain/migrations/0266_claim-answer-notices.sql`
- changed: `packages/domain/migrations/meta/_journal.json`
- new: `packages/domain/src/claim/answer-notice.ts`
- changed: `packages/domain/src/claim/index.ts`
- changed: `packages/domain/src/member/anonymize.ts`
- new: `packages/domain/src/policies/claim-answer-notice-rls.ts`
- changed: `packages/domain/src/policies/index.ts`
- new: `packages/domain/src/schema/claim_answer_notices.ts`
- changed: `packages/domain/src/schema/index.ts`
- changed: `packages/domain/src/schema/sms_delivery_report_inbox.ts`
- changed: `packages/domain/src/schema/sms_send_deliveries.ts`
- changed: `packages/domain/src/sms-delivery/correlation.ts`
- changed: `packages/domain/src/sms-delivery/reports.ts`
- new: `packages/domain/tests/integration/claim/answer-notice.spec.ts`
- new: `packages/domain/tests/integration/rls/claim-answer-notice-policy-regression.spec.ts`
- changed: `packages/domain/tests/integration/rls/sms-delivery-report-inbox-policy-regression.spec.ts`
- changed: `packages/domain/tests/integration/rls/sms-send-deliveries-policy-regression.spec.ts`
- changed: `packages/domain/tests/sms-delivery/correlation.test.ts`
- changed: `packages/i18n/locales/en/claim.json`
- changed: `packages/i18n/locales/hi/claim.json`
- changed: `packages/queue/src/index.ts`
- changed: `scripts/dlt-typed-variables/lib.ts`
- changed: `.decision-log.md` (`-711`, `-712`)
- new: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-29-6-42-who-gets-the-answer-text.md`
- new (review): `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-29-6-42-a-nominee-found-to-have-taken-part.md` · `…-6-42-follow-up-staff-cannot-say.md`; `.decision-log.md` (`-715`, `-716`, `-717`)
- changed: `_bmad-output/implementation-artifacts/sprint-status.yaml`
- new: this file

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-29 | 1.0 | Created: `backlog` → `ready-for-dev`. DL1–DL13 proposed; PQ1 open |
| 2026-12-29 | 1.1 | Validated, BigDev *"all"*. Both successor rules (DL6); only approvals judged again, refusals and review answers sent even if closed (DL5, was: any closed claim skipped; PQ1's built option now B); `attempting` rows always re-selected, with `recheck` details; pre-flight hold; DL14 (one skip row for a suspicion refusal) and DL15 (R9 re-approval) added; DL7's cost; numbers (templates 29/30, migration 0266, ledger 29k/29l) and build after 13.9; DLT sheet, fences, runbook, go-live items 5 and 6; wording. The edits were re-read by a second reader: DL14's row is now written by the sweep before any config check (as first written it would never have been saved); PQ2 (the successor) added |
| 2026-12-29 | 2.0 | Built: `in-progress` → `review`. `-711` (DL1–DL15 as proposed), `-712` (the Panel: PQ1 B, PQ2 A). Task 6.3 owed at landing |
| 2026-12-29 | 2.1 | `-714`: the helpline is told when the agreement is an earlier claimant's (6.42-D1 closed). Stays `review` |
| 2026-12-29 | 2.2 | Code review (two chunks): `-715`, then the Panel's `-716` (found: no text; ⛔ yet cleared: waits) and `-717` (row `6-45`); the sweep's bound, the HELD alarm, the helpline page's words, missing legs. Stays `review` |
| 2026-12-29 | 2.3 | LANDED on `main` by fast-forward (PR #438, `aac556bb4..f05139941`): `review` → `done`. PR run `52505196785` 53/53 on attempt 1; `main`'s run `52507740531` 53/53 on attempt 2 (attempt 1: one `@twt/bank-parsers` time-limit test, `open-file`, "an end after the lock was open says so"; a package this story does not touch, green on the same SHA in the PR run). Every *"not pushed"* line above is as written then. The text stays off until roster Row 82 closes |
