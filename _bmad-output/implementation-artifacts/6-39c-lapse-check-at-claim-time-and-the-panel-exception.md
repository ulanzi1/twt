---
baseline_commit: 6d443ca4a
---
# Story 6.39c: Before Any Drive Opens, Staff Check That the Membership Had Not Lapsed at the Death — and One Trustee May Make an Exception

Status: ready-for-dev

<!-- v1.0 — 2026-12-26 by bmad-create-story, in worktree `.claude/worktrees/6-39c-lapse-check`, branch
`story/6-39c-lapse-check-at-claim-time-and-the-panel-exception` (no upstream: push with an explicit refspec), on `origin/main` `6d443ca4a`.
Read from the code; no tests were run. Not validated by a second pass.

NUMBERS (read 2026-12-26 over `main` and the local worktrees — RE-READ before every commit; the later lander renumbers):
  · Decisions: `-651` (6.22c), `-652` (7.12), `-653` (13.7a) are taken on branches => next >= `-654`.
  · Migrations: `main` ends at `0252`; 6.22c holds `0253`–`0256` => next >= `0257`. The journal `when` must be later than every sibling's.
  · Permission catalog: `main` 78 / 114 keys; 6.22c takes 79 / 119. This story adds ONE key and one bump.
  · `CLAIM_EVENT_TYPES`: 43 on `main`; this story adds one.
  · Roster: no new row (it builds Row 59 leg (h)). Ledger: this file's creation is `2026-12-26p`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by
id / item / row key, never by line number. Line numbers into code rot too: re-locate by function. -->

## Story

As **a family whose member died, the officer who checks the claim, and a trustee**,
I want **the membership check to say whether the membership had lapsed on the day the person died, and a genuine case to reach one trustee**,
so that **every lapsed member is treated the same, and a family with a real reason can still be helped.**

**In short.** The membership check (6.39, 6.39a, 6.39b) has three halves: the joining day, the joining wait, the identity. This story adds a fourth: the lapse.
The server works it out from the member's recorded events, as they stood on the day of death. A lapsed member's claim is held, and staff refuse it with a new
reason. When the family appeals that refusal, **one trustee** decides, from their own account, within the Panel's five limits. An allowed exception lets the claim
pass the lapse half at every approval and at the monthly commit; every other check stays.

**Why it matters now.** Nobody can lapse until a Pariwar's fee is made required. This row holds the FIRST such flip in any Pariwar (roster Row 59 leg (h)).

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| `2026-12-25-644` F1 A | *"**Yes — none is helped, except by your own exception** (Q6: only the Panel, within the five limits), which is then open to all of them."* And, for every option: *"a member who dies during the 90 days is still covered, and paying before the death restores the member."* | Trustee-ratified |
| `-644` F3 A | *"**Yes — one trustee is enough,** to allow it or to refuse it. The trustee writes the reasons; the app records who decided, when and why, and the other trustees can see it."* Cost accepted: *"One person's judgement can open a collection that every member is asked to pay into, or can end a family's hope."* | Trustee-ratified |
| `2026-12-25-642` item 7 (Q6 B), the five limits | (1) *"The rule stays … The app never promises an exception."* (2) *"Only the Panel decides, on the family's appeal, with written reasons. No single officer can do it. (A refusal can be appealed only once.)"* (3) *"The reason must be one the member could not control, with proof — for example a stay in hospital, a payment that failed, or a warning the Trust never sent. Forgetting, or not wanting to pay, does not count."* (4) *"The member died within 90 days of the lapse."* (5) *"Paying the missed ₹110 after the death changes nothing."* | Trustee-ratified; limit 2 is read with F3: one trustee is the Panel for this |
| `-642` Q1 (a), (b) | 90 days *"from the night the app starts them"* | Trustee-ratified: the RECORDED lapse decides, not a date worked out from the payment |
| `2026-12-25-643` | Fee made optional again: a member reported dead or removed *"stay[s] as they are"* | Trustee-ratified |
| `-645` item 2 | What this row builds: (a) the check, (b) the exception, (c) the words, *"to the Panel first"* | author-commit |
| `2026-11-21-473` Q1 B; `2026-11-28-527` Q2 A | The day of death: what happens ON that day counts as after the death | Trustee-ratified, for the fee and the wait; ⛔ for a lapse (Q1 below) |
| `2026-12-16-597` item 5 | DR and KB each get their own Trustee Panel account | Trustee-ratified |

**Not covered by any ruling (`-644`, "Not covered"):** the family's words; a trustee related to the family, or who took part in the refusal; no trustee able to act; a
death on the day of the lapse. They are the Panel note below.

## Policy meaning (AI-10-1)

This story ADDS a condition to what gates a family's access to a benefit, the drive. In the member's terms:

> **"If your membership has lapsed because the fee was not paid, and you die before you pay it, your family is not helped — unless you died within 90 days of the lapse
> and a trustee, on your family's appeal, finds that something you could not control stopped you from paying. If you die during your 90 days to pay, or after you have paid, your
> family is helped as usual."**

**Checked against the Niyamavali (a rulebook, not ratified) on 2026-12-26.** AGREES with §2.3 (non-renewal within the grace ends good standing) and §5.3 (the Panel's
discretion). CONFLICTS with §2.5 (a 12-month rejoin lock after a lapse), as already recorded on `-589`, `-641` and `-644`; nothing here changes that. The sentence
extends the one BigDev confirmed in `-645` item 1; BigDev confirms it at Task 0.2.

## What is true today (traced on `6d443ca4a`)

- **F1 — nothing checks a lapse.** The claim door is open to `lapsed-unpaid` (`claim/intake-door.ts` `lifecycleRefusal`), and the gate
  (`claim/membership-check-approval.ts` `resolveMembershipCheckApprovalState`) reads the fee, wait and identity halves only.
- **F2 — a lapse is an event, `member.grace_expired`,** written by the nightly job at 03:00 IST (`apps/jobs/src/member-renewal-lifecycle.ts`). If the job is late, the lapse is late too.
- **F3 — the job goes on after a death.** A dead member runs through grace and lapse like anyone (`-589`), so **the member's state today proves nothing**. Only the state on the day of death does.
- **F4 — a payment can be stored without its event.** The nightly job repairs it later (`-647`; `classifyRenewalCandidate` answers `restore`). A member who paid before dying can
  therefore look lapsed in the events. *"Paying before the death restores the member"* ⇒ the receipts must be read too.
- **F5 — events before the day of death never change.** `occurred_at` and `paid_at` are server times. So for one date of death the lapse answer is fixed, and the certificate review the
  check already names is enough to tell a stale check.
- **F6 — the ordinary appeal can use up the family's only chance.** One appeal per claim, ever (`claim_appeals_one_per_claim_uq`). Stage 1 is a District Admin, Stage 2 a panel of
  `claim.appeal_vote` holders, Stage 3 a Pariwar Admin; no trustee is in it. If any of them "reverses" a lapse refusal, the claim goes back, the gate still says lapsed, the final vote
  refuses it again, and there is no second appeal. If Stage 3 upholds it, no trustee ever saw it.
- **F7 — an upheld appeal does not stop a new claim** for the same death (`claim/refile-guard.ts` header: *"its family re-files freely"*). Without a rule, a family refused by one trustee could file
  again and ask another.
- **F8 — the appeal has no text field** (`InitiateAppealRequest` is `{}`), and nobody can attach a paper to it.
- **F9 — `trustee_panel` holds no claim key today.** Its precedents are the fraud ban (6.22d: key admits, `holdsPariwarRole` decides) and, on 6.22c's branch, the succession payment.
- **F10 — renewal reminders go nowhere yet** (Row 59 leg (g)). So the app cannot show a trustee whether a warning was sent.
- **F11 — a won appeal is PUBLIC.** The drive page shows "Reversed by appeal" with the stage, the date and one of three fixed reasons, read from `claim.reversed`. An allowed exception would show there too (Q5).
- **F12 — the appeal decision row's rationale is not erased** with the dead member's data (`member/anonymize.ts` names no `claim_appeal_*` table), and it is capped at 500 characters.
- **F13 — the appeal adjudication is behind a legal gate** (`assertAppealFlowLive`, 503 `appeal.pending_legal_review` until the Pariwar is cleared).

## The Panel note — ONE note, written at Task 0.3 (BigDev sends)

From `trustee-panel-routing-note-TEMPLATE.md`. §0 gate: each item decides whose family is helped, who decides, or what a family is told. **W1, W2 and Q5 block go-live. Q1–Q4 do not block the build:**
each is built on the side marked *built*. Every one must be answered before the first fee-required flip in any Pariwar (roster Row 59 (h)); an answer the other way is a change to this story's code first.

| | Question | A | B | Our suggestion |
|---|---|---|---|---|
| **Q1 (a)** | The person died on the very day the membership lapsed. | **Helped.** The certificate has no time, so nobody can show the membership lapsed before the death. *Cost: the lapse is recorded at 3 in the morning, so most such deaths came after it.* **Built.** | Not helped. *Cost: a family is refused over hours.* | A |
| **Q1 (b)** | The person paid on the very day they died. | Counts as paid in time. *Cost: a relative could pay from the phone hours after the death.* | **Counts as after the death,** as you ruled for the joining fee. *Cost: a family is refused although the member paid that morning; the exception can still help.* **Built.** | B |
| **Q2** | Who looks at an appeal against a lapse refusal? | **One trustee, for all of it:** allow an exception, refuse, or say "the dates look wrong, check again". *Cost: every such appeal needs a trustee, simple mistakes too.* **Built.** | The usual reviewers first, a trustee only for an exception. *Cost: slower, and the family's one appeal can be spent before a trustee sees it.* | A |
| **Q3 (a)** | The family already used its one appeal on a different refusal, and then the lapse is found. | **A trustee still looks at it once.** *Cost: that family gets a second look; others get one.* **Built.** | No. *Cost: they never had a chance to give their reason.* | A |
| **Q3 (b)** | After a trustee says no, the family files a new claim for the same death. | **The first answer stands.** *Cost: new proof cannot change it.* **Built.** | Another trustee may decide again. *Cost: families keep asking until someone says yes.* | A |
| **Q4 (a)** | A trustee is related to the family, or had a part in the refusal. | **Another trustee decides.** The form asks them to confirm they are not related. *Cost: the app cannot check it.* **Built.** | They may decide. *Cost: it may look unfair.* | A |
| **Q4 (b)** | No trustee can act. | **The claim waits** until one can, or a new trustee is added. *Cost: it may wait long.* **Built.** | The Super Admin decides. *Cost: it goes against "only the Panel decides".* | A |
| **Q5** | The public page of a drive opened by an exception. Today any won appeal shows there. | **Show it like any other won appeal:** "reversed by appeal", the date, a general reason; never the lapse or the trustee. *Cost: people may ask why.* **Built.** | Show nothing. *Cost: the public is not told that a refusal was changed.* | A |
| **W1** | The words a refused family reads. | The lapse, and that they may ask again if it was a mistake. *Cost: a family with a real reason is not told that a reason can matter.* | The same, plus that they may ask if something outside the member's control stopped the payment. *Cost: more families ask, and some will hope in vain.* | B |
| **W2** | A family wins its appeal, and the claim is then refused again. Today the app would still say *"Good news — the earlier decision was overturned…"*. | **Show the words you already use after a final no:** *"After a full review, the earlier decision stands…"*. *Cost: it does not say what changed.* **Built.** | New words. *Cost: they come back to you.* | A |

**W1 drafts** (key `appeal.refused_lapsed`; ⛔ used before the Panel approves; BigDev reads the Hindi first):

| | English | Hindi |
|---|---|---|
| A | This claim was not approved: the person's membership had lapsed before they died. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| B | This claim was not approved: the person's membership had lapsed before they died. If you believe that was a mistake, or if something they could not control stopped them from paying, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, या वे किसी ऐसे कारण से शुल्क नहीं दे सके जो उनके वश में नहीं था, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**Told, not asked:** a death on the 90th day after the lapse is within your limit; the app works out the lapse and the 90 days, and a trustee cannot change them; the family's reason and
proof are collected by phone or in person, and the trustee writes down what they saw; the trustee sees the member's name, the date of death and the date of the lapse.

## Build decisions — PROPOSED (BigDev answers at Task 0.2)

- **DL1 — the rule.** Take the member's state at **00:00 IST on the day of death**: replay the events with `occurred_at` strictly before it. If that state is `lapsed-unpaid` and no payment
  before that moment had already restored them (F4), the membership had lapsed. This is one line for both same-day questions: whatever happened ON the day of death counts as after it
  (Q1 (a) A, (b) B). ⛔ `members.state`; ⛔ the state at filing; ⛔ a lapse date computed from the paid-through date (`-642` Q1: the days run from the night the app starts them).
- **DL2 — three outcomes, no dates stored.** `lapse_outcome`: `not_lapsed` · `lapsed_within_90_days` · `lapsed_over_90_days`. The 90 days (limit 4) are counted from the IST day of the `member.grace_expired` that
  caused the lapse, day 90 included. The row also names that event (`grace_expired_event_id`). Recording limit 4 on the check means a corrected certificate date re-judges it by itself.
- **DL3 — where the reader lives.** NEW `packages/domain/src/member/lapse-at-death.ts`. ⛔ Import `renewal-scheduler.ts` from the claim module: it imports `claim/death-report-lock.ts`, so that closes a runtime cycle the
  typecheck cannot see. Move the "a payment is newer than their latest grace start" SQL (`paidSinceGraceSql`) and the one-line test "this payment outranks the lapse" into `member/renewal-grace.ts`, and make the
  scheduler use them from there. One definition, two readers.
- **DL4 — the gate.** Two new wait reasons after `within_joining_wait`, before `identity_not_confirmed`: `lapse_not_checked` (NULL or an unknown value: fail closed) and `lapsed_before_death`. An allowed
  exception is honoured only with `lapsed_within_90_days` and only for the SAME `grace_expired_event_id`.
- **DL5 — the exception is per DEATH.** The gate looks for an allowed exception by Pariwar + deceased member + lapse event, so it also serves a later claim for that death. A refusal also stands for the death (Q3 (b) A).
- **DL6 — one deny reason, `lapsed_before_death`,** in both vocabularies (the District Admin's and the final vote's), accepted only while the gate answers exactly that. Refused by `resolveEscalation` and by Super Admin closure
  refusals, like its two siblings.
- **DL7 — the ordinary ladder is closed to a lapse refusal** (Q2 A). `reviewAppealStage1` answers 409 `appeal.trustee_decides`. The claim stays in `appeal_stage_1` until a trustee acts. The family's status line there (*"A reviewer
  is taking a fresh look at your claim."*) stays true and unchanged.
- **DL8 — the trustee's three outcomes on an open appeal:**

  | Outcome | Claim | Appeal | Exception row |
  |---|---|---|---|
  | `allowed` | → `reversed` | `reversed` | yes |
  | `refused` | → `denied`, final (`claim.denied_no_appeal`) | `upheld_final` | yes |
  | `check_again` (the dates look wrong) | → `reversed` | `reversed` | no |

  A reversal must carry one of the three public reasons (F11): `allowed` uses `reconsideration_on_merits`, `check_again` uses `procedural_correction`. The trustee does not choose it.
  They reuse `claim.appeal_stage1_reviewed` with `reversed` / `upheld`: the reducer already takes `upheld` at stage 1. The *"stage 1 never upholds"* rule is a writer's rule (6.16 D-C), relaxed here for this one writer.
- **DL9 — a second way in, after the appeal is spent.** When the claim is `reversed` or `state_trustee_freeze`, its appeal is `reversed`, the gate answers `lapsed_before_death` and no decision exists for the death, a trustee may record `allowed` or
  `refused` with no change of state. It serves Q3 (a), and it is what makes `check_again` safe: if the new check still finds a lapse, the family has not lost its chance. Until that decision
  exists, the final vote may not use `lapsed_before_death` (409 `cycle_freeze.lapse_exception_undecided`).
- **DL10 — who may decide.** Key `claim.decide_lapse_exception` (`trustee_panel` only) + step-up. The key only admits: the domain requires a `trustee_panel` grant AT this Pariwar (`holdsPariwarRole`), so a Super Admin is refused. Also
  refused: anyone in `getOriginalDeciderActorIds`, the person who recorded the live membership check, and the person who filed the appeal.
- **DL11 — proof is described, not uploaded.** `allowed` needs a reason code, written reasons, and a written note of the proof seen. (b) upload the papers — larger, and nothing collects them today (F8). Recommended: described.
- **DL11a — where the words are kept.** Only in the new table, which is erased with the member. The appeal decision row's required rationale gets a fixed sentence, *"See the trustee's decision on the exception."* (F12).
- **DL12 — reason codes for `allowed`:** `hospital_stay` · `payment_failed` · `warning_not_sent` · `other_beyond_control`.
- **DL13 — the console's validity panel** (`3.14a-D2`) is worked out for today and can mislead. Add one line under it saying so and pointing to the membership check. ⛔ Recompute it for the day of death: that would open the
  certificate's date on every console load.
- **DL14 — no taking back** an allowed exception. Nobody ruled it; recorded as a deferred item.
- **DL15 — staff words**, English only, for BigDev to approve word for word:

  | | Where | Words |
  |---|---|---|
  | S1 | Console, approve blocked | The membership check found the membership had lapsed before the death. No drive can open for this claim — deny it with the reason "Membership lapsed before the death". |
  | S2 | Final vote | …the same, ending: refuse it in the final vote with the reason "Membership lapsed before the death". |
  | S3 | R9, closure, API | The membership check found the membership had lapsed before the death. No drive can open for this claim. |
  | S4 | All, old check | This membership check was recorded before lapses were checked — check again. |
  | S5 | Check, result | Membership: not lapsed on the day of death. / Membership: lapsed on {date}, {days} days before the death. |
  | S6 | Check, note | The system works this out from the member's record. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Membership lapsed before the death". |
  | S7 | Deny reason | Membership lapsed before the death |
  | S8 | Reason guard | This reason can be used only while the membership check shows the membership had lapsed before the death. |
  | S9 | Final vote, undecided | This family has already used its appeal. A trustee must first decide whether to make an exception. |
  | S10 | Check, unreadable | The member's record of fees and lapses could not be read. Please tell the Super Admin. |
  | S11 | Check, exception | A trustee allowed an exception on {date}. The lapse no longer stops this claim. |
  | S12 | Under the validity panel | This shows the member's standing today, not on the day of death. For a claim, see the membership check. |
  | S13 | Appeals page | This claim was refused because the membership had lapsed. Only a trustee can decide this appeal. |

  The trustee page's own labels are drafted with it and listed for approval before the browser pass.

## Acceptance Criteria

**AC1 — the lapse is judged on the day of death.** `readLapseAtDeath` answers `not_lapsed`, `lapsed` (the event id, its IST day, whether within 90 days) or `unreadable`, by DL1. In particular:
- died in the 90 days, and the job lapsed them after the death → `not_lapsed` (F3);
- lapsed, then paid on an earlier day than the death → `not_lapsed`, also when the payment's event is missing (F4);
- lapsed, paid on the day of death or later → `lapsed`;
- the fee made optional again before the death → `not_lapsed`; after it → `lapsed`;
- the job ran late and the death came before the recorded lapse → `not_lapsed`;
- lapsed twice → the later lapse decides;
- state `withdrawn` or `anonymized` at that moment → `unreadable` (the door refuses them; the `switch` is exhaustive with a `never` arm).

**AC2 — the check records it.** The preview shows the result, the day of the lapse and the days between. The POST computes it on the server and stores `lapse_outcome` + `grace_expired_event_id`. The request gains no field. `unreadable` → 409
`membership_check.lapse_unreadable`. No date reaches the check row, an event, a log or an audit line.

**AC3 — the gate holds it, everywhere.** Order: `not_checked` → `stale` → `bank_date_recorded` → `fee_after_death` → `wait_not_checked` → `within_joining_wait` → `lapse_not_checked` → `lapsed_before_death` → `identity_not_confirmed`. It goes into the ONE resolver, so
all six approval sites, the `-251` arm, R9, closure and the monthly commit follow without edits of their own. The facts stay THREE counted reads.

**AC4 — staff can end it.** `lapsed_before_death` is offered on the District Admin's denial and the final vote only, and accepted only while the gate answers exactly that (DL6). ⛔ Changed: any other denial, which stays ungated.

**AC5 — only a trustee decides the appeal.** On an appeal whose standing refusal is `lapsed_before_death`, Stage 1 review is refused (DL7) and the appeals page shows S13 instead of its controls. An appeal of any other refusal works as today.

**AC6 — the trustee's decision** (DL8, DL10). In one transaction: the row, the `claim.lapse_exception_decided` event, the appeal's transition, its decision row and its anchor. `allowed` is refused when the check says `lapsed_over_90_days` (`over_90_days`), when a refusal already stands for
the death (`refused_before`), and when the live check changed since the page was read (`check_changed`). A repeat of the same request answers with the first result. A trustee who may not act gets `not_trustee` or `had_a_part`. The confirmation
"I am not related to this family" is required.

**AC7 — an allowed exception passes the lapse half and nothing else.** With it, the claim still needs the certificate, the fee and wait halves, the identity, and every other approval check. It passes the final vote AND the monthly commit. If the certificate is reviewed again, the new
check decides afresh whether the 90 days still hold.

**AC8 — a spent appeal does not lock the family out** (DL9). A claim refused for another reason, reversed on appeal, and then found lapsed appears on the trustee's list; the final vote cannot refuse it for the lapse until a trustee has decided. The same holds after `check_again`.

**AC9 — the family's card.** `refusal_reason` gains `membership_had_lapsed`, shown as `appeal.refused_lapsed` in place of the plain line. The reason code never leaves the server. And a claim refused AGAIN after a won appeal no longer reads *"Good news…"*: when `claim_state` is `denied` and the appeal is
`reversed`, the card shows the existing `appeal.upheld_final` words with the existing outside-remedy line (W2).

**AC10 — every trustee can see every decision.** A page lists the cases waiting for a decision, and those decided: who, when, which outcome, the reasons and the proof note. It is paged. Opening a case is audited (ids and codes only). A trustee opens it from the navigation; a non-holder gets the 403 words.

**AC11 — erasure.** The deceased's erasure overwrites the exception's reasons and proof note with the sentinel; the decision, its date and who made it stay.

**AC12 — nothing else moves.** The claim door stays open for a lapsed member (without it there is no appeal). Unchanged: the validity payload, who is assigned to a pool, any member state or event, the nightly job's behaviour, the fee and wait rules, the 6.39a page.

## Tasks / Subtasks

- [ ] **Task 0 — decisions first (before any code)**
  - [ ] 0.1 `git fetch origin`; if 6.22c has landed, rebase first (it changes most of the files below). `pnpm install`. Re-read every number in the header.
  - [ ] 0.2 BigDev answers DL1–DL15, the staff words S1–S13, the Policy-meaning sentence, and reads the W1 Hindi. Record as one author-commit, committed ALONE.
  - [ ] 0.3 Write the Panel note from the template (W1, W2, Q1–Q5, the "told" lines). Run its E4 commands. Commit it; BigDev sends.
  - [ ] 0.4 Dated lines: roster Row 59 (h), `deferred-work.md` `3.17a-D1` and `3.14a-D2` ("in progress", ⛔ "closed").
- [ ] **Task 1 — the lapse reader (AC1; DL1–DL3)**
  - [ ] 1.1 `member/renewal-grace.ts`: receive `paidSinceGraceSql` from `renewal-scheduler.ts` with an optional upper bound on `paid_at`, and a pure `paymentOutranksLapse({ paidThrough, at, paidSinceGrace })`. The scheduler imports both; its behaviour and tests are unchanged.
  - [ ] 1.2 NEW `member/lapse-at-death.ts`: `readLapseAtDeath(db, pariwarId, memberId, deathDate)`. Bound = `istMidnightAt(deathDate)`. One read of the member's events with `lt(occurredAt, bound)` and the explicit `pariwar_id`, ordered by `event_version`, folded with `replayMemberState`. ⛔ `getMemberStateAt`:
        its bound is inclusive. The lapse event is the last `member.grace_expired` in that set. For the year use `getMembershipYear(…, at)` with `at` 1 ms before the bound (its own bound is inclusive to the millisecond).
  - [ ] 1.3 The 90 days: `deathDate <= addCalendarDays(lapsedOn, 90)`, both `YYYY-MM-DD`.
- [ ] **Task 2 — the check (AC2)**
  - [ ] 2.1 Migration: two nullable columns on `claim_membership_checks` — `lapse_outcome` (CHECK: the three values) and `grace_expired_event_id` (no FK to `events_log`, the `lock_in_entered_event_id` precedent) — and a coherence CHECK: the event is set exactly when the outcome is one of the two lapsed values.
        ⛔ DEFAULT. REPLACE `claim_membership_checks_reject_mutation()` starting from **0224's body**, plus two lines. Re-check that no later migration replaced it.
  - [ ] 2.2 Schema tuple, contracts mirror and the lockstep test. Preview fields: `lapse_outcome`, `lapsed_on`, `days_from_lapse_to_death`, `lapse_blocks_approval`, `lapse_exception_allowed_on` (nullable), each with its `superRefine` rule.
  - [ ] 2.3 Handler: compute in `getPreview` and `postCheck` beside the wait. Writer: take the outcome and the event id, and re-assert under the lock that the event is a `member.grace_expired` on this member's stream (F5: nothing else can have changed).
  - [ ] 2.4 `claim.membership_checked` gains an OPTIONAL `lapse_outcome` (old events must still replay). Audit lines gain the outcome and the event id.
- [ ] **Task 3 — the gate and the refusal (AC3, AC4)**
  - [ ] 3.1 `errors.ts` `MEMBERSHIP_CHECK_WAIT_REASONS` + the contracts mirror, in AC3's order.
  - [ ] 3.2 `membership-check-approval.ts`: the outcome joins the live-check row, and the allowed exception joins the SAME statement as a scalar subquery with its own alias, every column qualified. ⛔ A fourth read. ⛔ An import beyond the file's allowed list: it must stay a leaf (the transitive import scan in `approval-warnings.test.ts`).
  - [ ] 3.3 Two one-line migrations, `ALTER TYPE … ADD VALUE IF NOT EXISTS 'lapsed_before_death'`, one per enum. ⛔ Use the value in any SQL of the same run.
  - [ ] 3.4 Every twin of `died_within_joining_wait`. Find them with `git grep -nE "died_within_joining_wait|DIED_WITHIN_JOINING_WAIT|within_joining_wait|WithinJoiningWait"` and give each one an answer: tuples and compat maps in both vocabularies, their contracts mirrors, `verifier-decision-persist.ts` (adjudicate AND revise),
        `voteOnFrozenClaim`, `resolveEscalation`, `isSuperAdminRefusalReasonCode` (it ADMITS a new code by default), the two API translators, `membership-check-required-message.ts`, `nominee-errors.ts`, `PendingCaseCard.tsx` (both places), `CycleFreezePage.tsx`, `VerifierConsoleRoute.tsx`.
  - [ ] 3.5 The final vote's extra guard (DL9): an appeal row exists and no decision exists for the death → `LapseExceptionUndecidedError`.
- [ ] **Task 4 — the exception (AC5–AC8, AC11)**
  - [ ] 4.1 Migration + schema + RLS: `claim_lapse_exceptions` — id, claim, Pariwar, deceased member, `membership_check_id`, `grace_expired_event_id`, `decision` (`allowed` | `refused`), `reason_code` (set exactly when `allowed`), `reasons_ciphertext` NOT NULL, `proof_ciphertext` (set exactly when `allowed`), `not_related_confirmed` (CHECK true), who, display name, when.
        UNIQUE per claim. Append-only guard, delete and truncate refused, column UPDATE granted on the two ciphertexts only. New branded id and field class.
  - [ ] 4.2 The 44th claim event, `claim.lapse_exception_decided`: an identity annotation (ids, decision, reason code). Appended BEFORE the appeal transition, at the state the claim is in. Registry entry and the pinned counts.
  - [ ] 4.3 `readStandingMembershipRefusal` answers only for a `denied` claim. Widen the ONE statement so a caller may ask while the claim is in an appeal stage, and add the third reason. ⛔ A second copy of the "which denial stands" walk.
  - [ ] 4.4 `appeal-persist.ts`: split the shared tail of `reviewAppealStage1` (locks, transition, hook, anchor, decision row, the two closure calls) into a core both writers call. Stage 1 gains the DL7 refusal, read under the claim-row lock.
  - [ ] 4.5 NEW `claim/lapse-exception-persist.ts` `decideLapseException`. Lock order, the reversal's: `acquireSuspicionReversalLockForClaim` (takes the death's intake key) → the appeal lock → the claim row. Take the first for EVERY outcome, since one decision per death depends on it. Then authority, then the replay, then the claim's facts.
  - [ ] 4.6 Key, role bundle, catalog bump, step-up constant `LAPSE_EXCEPTION_STEP_UP_CONTEXT` in contracts, audit types (`…_read`, `…_decided`, `…_rejected`).
  - [ ] 4.7 Routes in a new file: `GET …/admin/claims/lapse-exceptions` (paged, both lists), `GET` and `POST …/admin/claims/:claimCaseId/lapse-exception`. The POST carries the step-up and calls `assertAppealFlowLive` (F13). Enrol the file in `scripts/claim-adjudication-human-actor-invariant/check.ts`. Share `readDeathDate` with the check's handler: ⛔ a second place that opens the date.
  - [ ] 4.8 The two `apps/jobs/tests/claim-suspicion-*-no-decision.test.ts` fences list every decision writer and table: add `decideLapseException` and `claim_lapse_exceptions`. `member/anonymize.ts` + its pinned counts; the breach runbook's table list; the data-export question answered in writing (does any export list claim tables?).
- [ ] **Task 5 — staff and family screens (AC2, AC5, AC9, AC10; DL13, DL15)**
  - [ ] 5.1 `MembershipCheckControl.tsx` and `i18n-en.ts`: S1–S6, S10, S11 in all THREE gate maps. They are `Record<string, string>`, so the compiler will not catch a missing one; the `toEqual` pins do.
  - [ ] 5.2 `AppealPage` / `AppealStageControls`: the case read gains `trustee_decides`; S13 replaces the Stage 1 controls.
  - [ ] 5.3 NEW `apps/admin/src/modules/lapse-exceptions/` + route + navigation link. Model: `FraudRegisterPage` (ids minted when the form opens, the step-up hold dropped on any edit, focus returned, refusals as sentences).
  - [ ] 5.4 `SignalsPanel.tsx`: S12.
  - [ ] 5.5 Mobile: `lib/appeal-status.ts` and its strict contract mirror, the card, both locale files with a `$comment` naming the draft status until the Panel answers W1.
- [ ] **Task 6 — tests** (below), then mutate every leg you call "proven RED".
- [ ] **Task 7 — verify.** `env -u DATABASE_URL pnpm turbo run lint typecheck test`; the root gates outside turbo (`pnpm microcopy:check`, `microcopy:test`, `friction:check`, `friction:test`); the live-DB legs on a throwaway `postgres:16.16-alpine`; the OpenAPI emit; then the admin browser pass and the emulator pass on the card, in Hindi too. Record
      what was and was not seen.
- [ ] **Task 8 — records.** Architecture §1.14: a dated line that a lapse is judged on the day of DEATH, and the "at filing time" text yields for it (existing text kept). PRD FR-1A and `epics.md` dated lines. `deferred-work.md`: close `3.17a-D1` and `3.14a-D2` at landing only; add the items below. Roster Row 59 (h):
      what is met and what still waits. Friction-budget disposition. Ledger and row.

**New deferred items to write:** (1) an allowed exception cannot be taken back (DL14); (2) proof is described, not stored (DL11); (3) the finance officer's bank date covers the JOINING fee only, so a renewal paid before the death but entered after it goes to a trustee as `payment_failed`; (4) the helpline does not warn a
family before filing that the membership had lapsed; (5) the appeal decision rows' rationale is not covered by erasure (F12; older than this story); (6) a claim denied again after a won appeal emits no `claim.denied_no_appeal`, so the dead member's account stays locked (older than this story — verify first).

## Tests

| Where | Legs |
|---|---|
| NEW `packages/domain/tests/integration/member/lapse-at-death.spec.ts` (live DB) | Every bullet of AC1. The edges: an event at 23:59:59 IST the day before and at 00:00 IST on the day; a payment at both. Day 90 and day 91. Another Pariwar's member. Build the events through the real job (`runRenewalLifecycleTick`) for at least one leg |
| `packages/domain/tests/…/renewal-*` | Unchanged and green after 1.1: the proof the move changed nothing |
| `membership-check-approval.spec.ts`, `membership-check-bank-date-gate.test.ts` | The order in AC3, each neighbour pair. NULL and an unknown value fail closed. An exception with: within 90 → passes; over 90 → held; another lapse event → held; another claim of the same death → passes; a `refused` row → held |
| NEW domain spec for `decideLapseException` (live DB) | The three outcomes; the second way in; each refusal in AC6; replay; a Super Admin; the check's recorder; two trustees at once → one row; a decision racing a new claim for the death |
| API: `membership-check*.spec.ts`, `appeal.spec.ts`, `cycle-freeze.spec.ts` | Preview and POST; Stage 1 → 409 for a lapse refusal, 201 for another; the final vote's undecided guard; one end-to-end leg: check → deny → appeal → trustee allows → freeze → vote → **commit** → `approved` |
| Admin | The three gate maps; the control's result lines; the trustee page (hold, edit, cancel, refusals); S13 |
| Public page | A drive opened by an exception shows the reversal and the general reason, and nothing about a lapse |
| Mobile | The new line; the *"Good news"* fix; a real-`t()` leg in both languages |
| RLS + RTBF | The new table, like `claim-fee-bank-date-policy-regression.spec.ts` |

**Fixtures that insert a membership check by hand and will now be held as `lapse_not_checked`:** `packages/domain/tests/integration/_helpers.ts`, `apps/api/tests/integration/_nominee-name-check-fixture.ts`, `apps/api/tests/integration/claims/_fee-bank-date-world.ts`, `membership-check-bank-date-routes.spec.ts`, `membership-check-joining-wait.spec.ts`.
Update the first three before anything else, or every approval suite goes red.

**Mutants that must go RED:** `lt` → `lte` on the event bound; the receipts ignored; `members.state` used; the 90-day compare off by one; the exception's lapse-event match dropped; its within-90 condition dropped; the Stage 1 refusal dropped; the undecided guard dropped; `holdsPariwarRole` dropped; the per-death refusal dropped.

## Dev Notes

- **Order of work.** Tasks 1–3 stand alone (they are 6.39b's shape) and can be reviewed before Task 4. They must land together: a lapse refusal with no trustee route is F6.
- **Read whole before editing:** `membership-check-{approval,read,persist}.ts`, `appeal-persist.ts`, `appeal-eligibility.ts`, `renewal-grace.ts`, `renewal-scheduler.ts` (`classifyRenewalCandidate`, `paidSinceGraceSql`), `claims.membership-check.handlers.ts`, `claims.appeal.handlers.ts`, `fraud-register/persist.ts` (actor separation, replay).
- **No date in the domain's claim files.** The claim module's fence (`nominee-name-no-comparison-fence.test.ts`) forbids opening the certificate's date there. The API handler opens it and calls the member module's reader with the day; the claim writer receives an outcome and an id.
- **⛔ Read the fee switch** anywhere in this story. The claim root is barred from it (`governance_boundary.yaml`), and the events already say what happened.
- **A claim past the final vote with an old check is stranded at the commit** (`commit-recheck.ts` says so for every half). No claim exists in production, so nothing is stranded; do not add a path for it.
- **Migration traps:** hand-written, never `db:generate`; a new scrubbed column means REPLACE the guard function, not only a GRANT; a test never `ALTER`s a shared table.
- **An assertion after a savepoint rollback proves nothing:** assert the refusal's reason, and keep a control leg that succeeds.
- **`had_a_part`** compares ids with the lower-casing helper (`isSameActorId`).
- **Trustee accounts are a go-live step** (`scripts/provision-admin.ts`), not code. Admin step-up delivery in production is still a stub (roster Row 47); the trustee's act depends on it.
- **From 6.39b:** its review caught a planted check removed by mistake, and the family's line was swapped after the Panel answered. Keep W1 a one-key swap.
- **From 3.17a:** the job repairs lost payments from the receipts even after the paid-through date (`-647`). That is why DL3 shares its test and does not write a new one.
- **Other open branches:** 6.22c changes `errors.ts`, `events.ts`, `commit-recheck.ts`, `state-trustee-decision-persist.ts`, `state.ts`, `roles.ts`, `permissions.ts`, `anonymize.ts`, `PendingCaseCard.tsx`, `i18n-en.ts` and `openapi/v1.yaml`. Best started after it lands. 7.12, 13.7a and 13.9 touch none of those source files.
- **No library is added or upgraded**, so no version research was done.

### Files

- **New:** `member/lapse-at-death.ts`; `claim/lapse-exception-persist.ts` and its read; `schema/claim_lapse_exceptions.ts` and its policy; four migrations (check columns, two enum values, the table); `contracts/src/claims/lapse-exception.ts`; `api/…/claims/claims.lapse-exception.{routes,handlers}.ts`; `admin/src/modules/lapse-exceptions/`; their tests.
- **Changed:** those named in the tasks.

### References

- `.decision-log.md`: `2026-12-25-641` … `-647`, `2026-12-16-597`, `2026-12-13-589`, `2026-12-01-535` / `-536`, `2026-11-28-527` / `-528`, `2026-11-21-473` / `-474`
- `epics.md` Story 6.39c · architecture §1.14 · PRD FR-1A · roster Row 59 (g), (h) · `deferred-work.md` `3.17a-D1`, `3.14a-D2`
- Stories 6.39, 6.39a, 6.39b, 6.40, 3.17a, 6.22d

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-26 | v1.0 | Created by `bmad-create-story 6.39c`. DL1–DL15 and S1–S13 proposed; one Panel note planned (W1, W2, Q1–Q5). Not validated by a second pass. |
