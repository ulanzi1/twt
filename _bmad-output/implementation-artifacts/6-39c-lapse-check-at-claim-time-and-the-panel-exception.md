---
baseline_commit: 6d443ca4a
---
# Story 6.39c: Before Any Drive Opens, Staff Check That the Membership Had Not Lapsed at the Death — and One Trustee May Make an Exception

Status: done

<!-- v1.0 — 2026-12-26 by bmad-create-story, in worktree `.claude/worktrees/6-39c-lapse-check`, branch
`story/6-39c-lapse-check-at-claim-time-and-the-panel-exception` (no upstream: push with an explicit refspec), on `origin/main` `6d443ca4a`.
Read from the code; no tests were run.
v1.1 — 2026-12-26, validated by `bmad-create-story validate 6.39c` (four read-only verifiers; BigDev: "all", with D1 A, D2 A, D3 A, D4 A — see the Change Log).

NUMBERS (read 2026-12-26 over `main` and the local worktrees — RE-READ before every commit; the later lander renumbers):
  · Decisions: `-651` (6.22c), `-652` (7.12), `-653` (13.7a) are taken on branches => next >= `-654`.
  · Migrations: `main` ends at `0252`; 6.22c holds `0253`–`0256` => next >= `0257`. The journal `when` must be later than every sibling's.
  · Permission catalog: `main` 78 / 114 keys; 6.22c takes 79 / 119. This story adds ONE key and one bump on whichever is landed.
  · `CLAIM_EVENT_TYPES`: 43 on `main`, 46 on 6.22c; this story adds one (the 44th or the 47th).
  · Erasure pins (statements / tables / columns list): `main` 42 / 39 / 38; 6.22c 44 / 41 / 40. This story adds one table.
  · Roster: no new row (it builds Row 59 leg (h)). Ledger: this file's creation is `2026-12-26p`; the validation is `2026-12-26q`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by
id / item / row key, never by line number. Line numbers into code rot too: re-locate by function. -->

## Story

As **a family whose member died, the officer who checks the claim, and a trustee**,
I want **the membership check to say whether the membership had lapsed on the day the person died, and a genuine case to reach one trustee**,
so that **every lapsed member is treated the same, and a family with a real reason can still be helped.**

**In short.** The membership check (6.39, 6.39a, 6.39b) has three halves: the joining day, the joining wait, the identity. This story adds a fourth: the lapse.
The server works it out from the member's recorded events, as they stood on the day of death. A lapsed member's claim is held, and staff refuse it with a new
reason. When the family appeals that refusal, **one trustee** asks the family for their reason and decides, from their own account, within the Panel's five limits. An allowed exception lets the claim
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
| ⭐ `2026-12-26-656` | The Panel's answers to this story's note: Q1 A · B · A; Q2 A; Q3 A · A · A · A; Q4 A · A; Q5 A; Q6 A; W1 B; **W2 A**. Each is transcribed there as put; read it before Task 1 | Trustee-ratified (DR + KB) |
| `-645` item 2 | What this row builds: (a) the check, (b) the exception, (c) the words, *"to the Panel first"* | author-commit |
| `2026-11-21-473` Q1 B; `2026-11-28-527` Q2 A | The day of death: what happens ON that day counts as after the death | Trustee-ratified, for the fee and the wait; ⛔ for a lapse (Q1 below) |
| `2026-12-16-597` item 5 | DR and KB each get their own Trustee Panel account | Trustee-ratified |

**Was not covered by `-644`; now ruled by `-656`:** the family's words; a trustee related to the family, or who took part in the refusal; no trustee able to act; a
death on the day of the lapse.

## Policy meaning (AI-10-1)

This story ADDS a condition to what gates a family's access to a benefit, the drive. In the member's terms:

> **"If your membership has lapsed because the fee was not paid, and you die before you pay it, your family is not helped — unless you died within 90 days of the lapse
> and a trustee, on your family's appeal, finds that something you could not control stopped you from paying. If you die during your 90 days to pay, or after you have paid, your
> family is helped as usual."**

**Checked against the Niyamavali (a rulebook, not ratified) on 2026-12-26.** AGREES with §2.3 (non-renewal within the grace ends good standing) and §5.3 (the Panel's
discretion). CONFLICTS with §2.5 (a 12-month rejoin lock after a lapse), as already recorded on `-589`, `-641` and `-644`; nothing here changes that. The sentence
extends the one BigDev confirmed in `-645` item 1; CONFIRMED by BigDev in `-654` item 4.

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
- **F9 — `trustee_panel` holds no claim key on `main`.** 6.22c gives it two (the nominee review and the succession payment). The precedent for the act is the fraud ban (6.22d: key admits, `holdsPariwarRole` decides).
- **F10 — renewal reminders go nowhere yet** (Row 59 leg (g)). So the app cannot show a trustee whether a warning was sent.
- **F11 — a won appeal is PUBLIC, for every claim** (author-commits only; the Panel was never asked, `-655`). The drive page shows "Reversed by appeal" with the stage, the date and one of three fixed reasons, read from `claim.reversed`. An allowed exception would show there too (Q5).
- **F12 — a dead member's data is normally NOT erased.** Once a claim is filed for the death, erasure is refused for good (`member/rtbf-legality.ts`, `death_reported`), unless the report is closed as false. So whatever the trustee writes is kept with the claim.
  The appeal decision row's rationale is capped at 500 characters, and no erasure covers it even then (`member/anonymize.ts` names no `claim_appeal_*` table).
- **F13 — the appeal adjudication is behind a legal gate** (`assertAppealFlowLive`, 503 `appeal.pending_legal_review` until the Pariwar is cleared). FILING an appeal is not gated, and no production code writes `cleared` (`pariwar_appeal_config`): before the
  clearance a family can spend its one appeal and nobody can answer it. A go-live condition (Task 0.4).
- **F14 — a claim refused at the FINAL VOTE can never be voted on again, even after a won appeal** (an older bug; confirmed in code). `voteOnFrozenClaim` inserts a `frozen_vote` row, one live row per claim and phase is allowed
  (`claim_state_trustee_decisions_one_live_per_phase_uq`), and nothing retires the old one after a reversal ⇒ 409 `cycle_freeze.decision_conflict`. `insertDecisionRow` in `correction-closure.ts` has the same collision. A test comment admits it
  (`approval-warnings-every-approver.spec.ts`, "fact 3", which drives the denial with events only). This story sends refused claims back to that vote, so it must fix it (Task 3.6).
- **F15 — an R9 refusal always carries `r9_panel_denied`** (`finalizeR9Outcome`), a refused escalation and a Super Admin's closure refusal cannot carry a membership reason, and any denial may say `other` (the final vote, an escalation and the Super Admin may also say `standing_not_met`, the general "not in good standing"). A lapsed claim refused by one of these would go to the
  ordinary ladder, and no trustee would see it. (After an R9 refusal is reversed the claim is votable: finalising retires the routing row.)
- **F16 — no District Admin list shows a `reversed` claim** unless it waits for a correction or a late warning (`correction-queue-read.ts`; it does scan `reversed`).
- **F17 — the claimant's name and mobile are stored** (`claim_contacts`: their own block, or the nominee version they are), and there is an audited way to show a number: `claims.contact-call.handlers.ts` `readNumber` (fresh step-up, `no-store`, one audit line). ⚠ It refuses a NOMINEE until counsel answers (roster Row 34, open; `nominee_calls_not_cleared`), and a claimant is often a nominee.
- **F18 — the family's card is mounted** (6.40), for a claim filed in the app on that phone. A family that filed by the helpline, or uses another phone, does not see it (`-593` Q1 A).

## The Panel note — RULED 2026-12-26 (`-656`)

**Every side marked *built* is the Panel's answer, except two: W2 is A (the existing words, ⛔ the new drafts), and Q6 is A (the finance officer's bank date for a renewal), which is ⛔ built in this story: it is row `6-39d` (`-657`), before the first fee-required flip. The tables below are kept as the question was put.**

**Written: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-6-39c-lapse-check-and-exception.md`. That file is what the Panel is asked; the tables here are the working copy, shorter in places. If they differ, the note decides.**

From `trustee-panel-routing-note-TEMPLATE.md`. §0 gate: each item decides whose family is helped, who decides, or what a family is told. **W1, W2 and Q5 block go-live. Q1–Q4 and Q6 do not block the build:**
each is built on the side marked *built* (Q6 likewise). Every one must be answered before the first fee-required flip in any Pariwar (roster Row 59 (h)); an answer the other way is a change to this story's code first.

| | Question | A | B | Our suggestion |
|---|---|---|---|---|
| **Q1 (a)** | The person died on the very day the membership lapsed. | **Helped.** The certificate has no time, so nobody can show the membership lapsed before the death. *Cost: the lapse is recorded at 3 in the morning, so most such deaths came after it.* **Built.** | Not helped. *Cost: a family is refused over hours.* | A |
| **Q1 (b)** | The person paid on the very day they died. | Counts as paid in time. *Cost: a relative could pay from the phone hours after the death.* | **Counts as after the death,** as you ruled for the joining fee. *Cost: a family is refused although the member paid that morning; the exception can still help.* **Built.** | B |
| **Q1 (c)** | The Trust makes the fee optional again. The app brings lapsed members back the next night (your 25 December answer). The person died before that night's work, or on the day of it. | **Not helped,** as your words say "the next night"; the exception can still help. *Cost: a family is refused over a fee nobody asks for any more. If the nightly work fails, the wait is longer.* **Built.** | Helped from the day the fee was made optional. *Cost: more work first; the app does not look that day up today.* | A |
| **Q2** | Who looks at an appeal against a lapse refusal? | **One trustee, for all of it:** allow an exception, refuse, or say "the dates look wrong, check again". *Cost: every such appeal needs a trustee, simple mistakes too.* **Built.** | The usual reviewers first, a trustee only for an exception. *Cost: slower, and the family's one appeal can be spent before a trustee sees it.* | A |
| **Q3 (a)** | The family already used its one appeal on a different refusal, and then the lapse is found. | **A trustee still looks at it once,** after asking the family. *Cost: it goes beyond your limit 2 ("on the family's appeal", "only once"): that family gets a second look, others get one, and it did not ask for this one.* **Built.** | No: your limit says the family's appeal, once. *Cost: they never had a chance to give their reason.* | A |
| **Q3 (b)** | After a trustee says no, the family files a new claim for the same death and the same lapse. | **The first answer stands.** *Cost: new proof cannot change it.* **Built.** | Another trustee may decide again. *Cost: families keep asking until someone says yes.* | A |
| **Q3 (c)** | After a trustee says yes, another relative files a new claim for the same death. | **The yes counts for that claim too:** it was about why the member did not pay. Every other check is done again. *Cost: no trustee looks at the new claimant.* **Built.** | A trustee decides again. *Cost: two answers for one death.* | A |
| **Q3 (d)** | The date of death is corrected after a trustee decided, and now a DIFFERENT lapse counts. | **A trustee decides again,** for that lapse. *Cost: one death can have two answers.* **Built.** | The first answer stands. *Cost: it was given about a different lapse.* | A |
| **Q4 (a)** | A trustee is related to the family, or had a part in the refusal. | **Another trustee decides.** The form asks them to confirm they are not related and had no part. *Cost: the app compares accounts, not people: it cannot see a relative, or one person with two accounts.* **Built.** | They may decide. *Cost: it may look unfair.* | A |
| **Q4 (b)** | No trustee can act. | **The claim waits** until one can, or a new trustee is added. *Cost: it may wait long.* **Built.** | The Super Admin decides. *Cost: it goes against "only the Panel decides".* | A |
| **Q5** | May the public see HOW a claim was approved? (Every claim, ⛔ only a lapse; three options in the note.) | **No: every approved claim looks the same** (`-655`). *Cost: the public and the paying members are not told that a refusal was changed.* **Built.** | Only "Approved after an appeal". *Cost: the family is still marked out.* (C, as today: the stage, date and reason.) | A |
| **Q6** | The member paid the renewal BEFORE they died, but it was entered in the app after the death. You said *"paying before the death restores the member"*; for the joining fee you let the finance officer confirm the bank's date. | **The same for a renewal:** the finance officer confirms the bank's date, and the member counts as paid. *Cost: new work, which must be ready before the fee is first made required.* | A trustee decides, as "a payment that failed". *Cost: it goes against those words for a payment entered late: one person's judgement on something the bank can prove, and no help at all after 90 days.* **Built.** | A |
| **W1** | The words a refused family reads. | The lapse, and that they may ask again if it was a mistake. *Cost: a family with a real reason is not told that a reason can matter.* | The same for a death more than 90 days after the lapse. Within the 90 days it adds: if something outside the member's control stopped the payment. *Cost: your limit 1 says the app never promises an exception. This promises none, but more families ask, and some will hope in vain.* | B |
| **W2** | A family wins its appeal, and the claim is then refused again. Today the app would still say *"Good news — the earlier decision was overturned…"*. | The words you already use after a final no: *"After a full review, the earlier decision stands…"*. *Cost: not true here: the earlier decision was changed, and the claim was then refused again.* | **New words,** with the reason when it is the lapse. *Cost: the family reads a reason it can no longer appeal.* **Built (draft).** | B |

**W1 — APPROVED by the Panel, word for word** (`-656` item 13, answer B). The key and the server's value depend on the check: over 90 days → line 1; within 90 days → line 2.

| | English | Hindi |
|---|---|---|
| 1 · `appeal.refused_lapsed` | This claim was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. If you believe that was a mistake, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |
| 2 · `appeal.refused_lapsed_within_90` | This claim was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. If you believe that was a mistake, or if something they could not control stopped them from paying, you can ask us to look at it again. | यह दावा स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। यदि आपको लगता है कि यह भूल थी, या वे किसी ऐसे कारण से शुल्क नहीं दे सके जो उनके वश में नहीं था, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं। |

**W2 — ⛔ USED: the Panel chose the existing words** (`-656` item 14: `appeal.upheld_final` with the outside-remedy line). Kept for the record:

| | English | Hindi |
|---|---|---|
| `appeal.refused_again` | We looked at this claim again after your appeal, and it was not approved. We're sorry this isn't the outcome you hoped for. | आपकी अपील के बाद हमने इस दावे को फिर से देखा, और यह स्वीकृत नहीं हुआ। हमें खेद है कि यह वह परिणाम नहीं है जिसकी आपने आशा की थी। |
| `appeal.refused_again_lapsed` | We looked at this claim again after your appeal, and it was not approved: the person's membership had lapsed before they died, because the membership fee was not paid. We're sorry this isn't the outcome you hoped for. | आपकी अपील के बाद हमने इस दावे को फिर से देखा, और यह स्वीकृत नहीं हुआ, क्योंकि सदस्यता शुल्क न देने के कारण मृत्यु से पहले उनकी सदस्यता समाप्त हो चुकी थी। हमें खेद है कि यह वह परिणाम नहीं है जिसकी आपने आशा की थी। |

**Told, not asked:**
- A death on the 90th day after the lapse is within your limit. The app works out the lapse and the 90 days, and a trustee cannot change them.
- The trustee contacts the family, asks for their reason and proof by phone or in person, and writes down what they saw. Nothing is uploaded. Before any final answer the trustee must confirm that the family was asked, or could not be reached.
- The trustee sees the member's name, the date of death, the date of the lapse, and the claimant's name and phone number. Each showing is recorded. A claimant who is also a nominee cannot be phoned until our lawyer answers the question already with them; until then the trustee asks in person, by letter or through the helpline.
- After 90 days a trustee cannot allow an exception. If such a family has already used its appeal, the claim is refused in the final vote without a trustee.
- If the special-case panel refuses a claim whose membership had lapsed, or the refusal gives only a general reason ("other", "not in good standing"), the family's appeal goes to a trustee too.
- What the trustee writes is kept with the claim. It is not erased, except when the death report was false.
- The W1 and W2 words are read only on a phone that filed the claim in the app. A family that filed through the helpline hears from staff; those words are separate work.

## Build decisions — DECIDED by `2026-12-26-654` (author-commit, BigDev: *"all good"*)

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
- **DL5 — ONE key for "a decision exists": Pariwar + deceased member + lapse event.** The gate, the undecided guard, the trustee's list, `refused_before` and `allowed_before` all use it, ⛔ "the death" and ⛔ "the claim". So a decision serves a later claim for the same
  death and lapse (Q3 (b), (c)), and a corrected date that points at another lapse asks again (Q3 (d)). A decision made on a claim whose death report was later closed as false (a `member_found_innocent` finding on that claim) counts for nothing. `check_again` is never "a decision", and neither is a `refused` made on a check that said `lapsed_over_90_days` (join `membership_check_id`; that row never changes): no trustee weighed a reason there, so a corrected date that brings the death within 90 days
  of the same lapse is still decided once.
- **DL6 — one deny reason, `lapsed_before_death`,** in both vocabularies (the District Admin's and the final vote's), accepted only while the gate answers exactly that. Refused by `resolveEscalation` and by Super Admin closure
  refusals, like its two siblings. **And the two general reasons, `other` and `standing_not_met` (the second exists in the trustee vocabulary only), are refused while the gate answers exactly that,** on the District Admin's denial (first and revised), the final vote and an escalation's denial (S14, S15), so nobody hides a lapse behind them. ⛔ On the Super Admin's
  closure refusal, which has no other way out: DL7 (b) and DL9a cover it. A District Admin may not revise a reason ONTO the lapse once the claim has an appeal (S18), nor OFF it while the gate still answers it (S14).
- **DL7 — the ordinary ladder is closed to a lapse refusal** (Q2 A). A trustee decides the appeal when **(a)** the standing refusal's reason is `lapsed_before_death`, or **(b)** the gate answers `lapsed_before_death` now and the standing refusal is the R9 panel's or says `other` or `standing_not_met` (F15). Any other refusal
  is judged on its own reason by the ordinary ladder; if it is reversed, DL9 brings the lapse to a trustee. `reviewAppealStage1` answers 409 `appeal.trustee_decides`. The claim stays in `appeal_stage_1` until a trustee acts. The family's status line there (*"A reviewer
  is taking a fresh look at your claim."*) stays true and unchanged.
- **DL8 — the trustee's three outcomes on an open appeal.** Every one is a ROW with written reasons:

  | Outcome | Claim | Appeal | Allowed when the live check says |
  |---|---|---|---|
  | `allowed` | → `reversed` (or `closed`, when the death was already paid: `closeClaimIfDeathPaid`) | `reversed` | `lapsed_within_90_days` |
  | `refused` | → `denied`, final (`claim.denied_no_appeal`) | `upheld_final` | either lapsed value (within 90 days: no allowance exists, DL5) |
  | `check_again` (the dates look wrong) | → `reversed` | `reversed` | either lapsed value |

  A reversal must carry one of the three fixed reasons (F11; kept in the record, no longer shown to the public, AC13): `allowed` uses `reconsideration_on_merits`, `check_again` uses `procedural_correction`. The trustee does not choose it.
  They reuse `claim.appeal_stage1_reviewed` with `reversed` / `upheld`: the reducer already takes `upheld` at stage 1. The *"stage 1 never upholds"* rule is a writer's rule (6.16 D-C), relaxed here for this one writer.
- **DL8a — after `check_again` the claim waits for a NEW check.** While the live check is the one the trustee sent back, the claim is on the District Admin's correction queue (S16) and not on the trustee's list, and the final vote may not use `lapsed_before_death` (S17). A new check, even with the same result, ends the wait.
- **DL9 — a second way in, after the appeal is spent.** When the claim is `reversed`, its appeal is `reversed`, the gate answers `lapsed_before_death`, the live check says `lapsed_within_90_days`, DL8a's wait is over and no decision exists (DL5), a trustee may record `allowed` or
  `refused` with no change of state. It serves Q3 (a), and it is what makes `check_again` safe: if the new check still finds a lapse, the family has not lost its chance. Until that decision
  exists, the final vote may not use `lapsed_before_death` (409 `cycle_freeze.lapse_exception_undecided`). **Over 90 days this does not apply:** no exception is possible, so the final vote refuses without a trustee.
- **DL9a — with a spent appeal, nobody ends the claim for a lapse ahead of the trustee.** The same undecided rule holds back an R9 panel's "no" at `finalizeR9Outcome` and a Super Admin's closure refusal that gives a general reason, on a `reversed` claim, within 90 days, while no decision exists (S9). The claim
  ⚠ 2026-12-26 (`-665`, code review): the R9 "no" and a general refusal also wait for the membership check wherever one can be recorded; a sent-back check holds them whatever it said.
  stays `reversed`, so DL9 is open; after the trustee's answer both may go ahead. Another specific reason is never held.
- **DL10 — who may decide.** Key `claim.decide_lapse_exception` (`trustee_panel` only) + step-up. The key only admits: the domain requires a `trustee_panel` grant AT this Pariwar (`holdsPariwarRole`), so a Super Admin is refused. Also
  refused: anyone in `getOriginalDeciderActorIds` (compare with `isSameActorId`: `isOriginalDecider` is a raw `Set.has`), the person who recorded the live membership check, and the person who filed the appeal. This compares ACCOUNTS; the confirmation covers the person.
- **DL10a — the trustee asks the family.** The case page shows the claimant's name; the mobile is shown by its own act, as `readNumber` does it (step-up, `no-store`, one audit line). When the claimant is a nominee and Row 34 is not cleared, or no contact is recorded, there is no number, and the page says so: the trustee asks in person, by letter or through
  the helpline. `allowed` and `refused` need `family_contact`: `asked` (any way) or `could_not_reach`, with a word in the reasons on how. `could_not_reach` cannot go with `allowed`, and is refused when the trustee had no number to try: a family is never refused unheard because WE had no number. `check_again` needs neither.
- **DL11 — proof is described, not uploaded.** `allowed` needs a reason code, written reasons, and a written note of the proof seen. (b) upload the papers — larger, and nothing collects them today (F8). Recommended: described.
- **DL11a — where the words are kept.** Only in the new table, the reason CODE too: `hospital_stay` is a fact about a named person's health, and the event log and the audit log are never scrubbed. They are kept with the claim (F12). The appeal decision row's required rationale gets a fixed sentence,
  *"See the trustee's decision on the lapse."*, for all three outcomes.
- **DL12 — reason codes for `allowed`:** `hospital_stay` · `payment_failed` · `warning_not_sent` · `other_beyond_control`. A fifth value, `erased`, is written by erasure only (AC11).
- **DL13 — the console's validity panel** (`3.14a-D2`) is worked out for today and can mislead. Add one line under it saying so and pointing to the membership check. ⛔ Recompute it for the day of death: that would open the
  certificate's date on every console load.
- **DL14 — no taking back** an allowed exception. Nobody ruled it; recorded as a deferred item.
- **DL15 — staff words**, English only, approved word for word (`-654` item 3):

  | | Where | Words |
  |---|---|---|
  | S1 | Console, approve blocked | The membership check found the membership had lapsed before the death. No drive can open for this claim — deny it with the reason "Membership lapsed before the death". |
  | S2 | Final vote | …the same, ending: refuse it in the final vote with the reason "Membership lapsed before the death". |
  | S3 | R9, closure, API | The membership check found the membership had lapsed before the death. No drive can open for this claim. |
  | S4 | All, old check | This membership check was recorded before lapses were checked — check again. |
  | S5 | Check, result | Membership: not lapsed on the day of death. / Membership: lapsed on {date}, {days} days before the death. / (one day) Membership: lapsed on {date}, the day before the death. |
  | S6 | Check, note | The system works this out from the member's record. You cannot change the result. Record the check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Membership lapsed before the death". |
  | S7 | Deny reason | Membership lapsed before the death |
  | S8 | Reason guard | This reason can be used only while the membership check shows the membership had lapsed before the death. |
  | S9 | Final vote, undecided (within 90 days only) | This family has already used its appeal. A trustee must first decide whether to make an exception. |
  | S10 | Check, unreadable | The member's record of fees and lapses could not be read. Please tell the Super Admin. |
  | S11 | Check, exception | A trustee allowed an exception on {date}. The lapse no longer stops this claim. |
  | S12 | Under the validity panel | This shows the member's standing today, not on the day of death. For a claim, see the membership check. |
  | S13 | Appeals page | This person's membership had lapsed before the death. Only a trustee can decide this appeal. |
  | S14 | A general reason refused | The membership check shows the membership had lapsed before the death. Use the reason "Membership lapsed before the death". |
  | S15 | A general reason refused, escalation | The membership check shows the membership had lapsed before the death. Approve the escalation, then refuse the claim in the final vote with the reason "Membership lapsed before the death". |
  | S16 | District Admin's correction queue | A trustee asked for a new membership check: the dates may be wrong. Open the claim and record the check again. |
  | S17 | Final vote, after `check_again` | A trustee asked for a new membership check. The District Admin must record it first. |
  | S18 | Reason revised after an appeal | The reason cannot be changed to this one after an appeal. |

  The trustee page's own labels are drafted with it and listed for approval before the browser pass.

## Acceptance Criteria

**AC1 — the lapse is judged on the day of death.** `readLapseAtDeath` answers `not_lapsed`, `lapsed` (the event id, its IST day, whether within 90 days) or `unreadable`, by DL1. In particular:
- died in the 90 days, and the job lapsed them after the death → `not_lapsed` (F3);
- lapsed, then paid on an earlier day than the death → `not_lapsed`, also when the payment's event is missing (F4);
- lapsed, paid on the day of death or later → `lapsed`;
- the fee made optional again: `not_lapsed` only when the job's `member.fee_requirement_lifted` was recorded before the day of death; recorded that day or later, or never (the run failed, the member was removed, a death report stood) → `lapsed` (Q1 (c); ⛔ the switch);
- a later grace or restore written AFTER the death (F3) changes nothing: the same question asked before and after it gives the same answer;
- the job ran late and the death came before the recorded lapse → `not_lapsed`;
- lapsed twice → the later lapse decides;
- `pending-kyc`, `pending-fee`, `pending-valid`, `lock-in`, `active`, `active-in-grace`, and no event before that moment (they joined on the day of death or later) → `not_lapsed`: the fee and wait halves judge those, and a 409 here would block their refusal;
- state `withdrawn` or `anonymized` at that moment → `unreadable` (the door refuses them; the `switch` is exhaustive with a `never` arm).

**AC2 — the check records it.** The preview shows the result, the day of the lapse and the days between. The POST computes it on the server and stores `lapse_outcome` + `grace_expired_event_id`. The request gains no field. `unreadable` → the GET stays 200 with `lapse_found: false` (S10, not recordable) and the POST answers 409
`membership_check.lapse_unreadable`. No date reaches the check row, an event, a log or an audit line.

**AC3 — the gate holds it, everywhere.** Order: `not_checked` → `stale` → `bank_date_recorded` → `fee_after_death` → `wait_not_checked` → `within_joining_wait` → `lapse_not_checked` → `lapsed_before_death` → `identity_not_confirmed`. It goes into the ONE resolver, so
all six approval sites, the `-251` arm, R9, closure and the monthly commit follow without edits of their own. The facts stay THREE counted reads.

**AC4 — staff can end it.** `lapsed_before_death` is offered on the District Admin's denial and the final vote only, and accepted only while the gate answers exactly that (DL6). While it answers that, `other` and `standing_not_met` are refused at the District Admin's denial, the final vote and the escalation's denial (DL6). ⛔ Changed: every other reason stays ungated. The Super Admin's closure refusal takes the general reasons as today, except that with a spent appeal it waits for the trustee (DL9a).
⚠ 2026-12-26 (`-665`, code review): "every other reason stays ungated" no longer covers the R9 panel's "no", nor `other` / `standing_not_met` while the check is missing or out of date.

**AC5 — only a trustee decides the appeal.** On an appeal DL7 gives to a trustee, Stage 1 review is refused and the appeals page shows S13 instead of its controls. The Pariwar Admin's Trustee-Lite list of open appeals leaves it out. An appeal of any other refusal works as today.

**AC6 — the trustee's decision** (DL8–DL10a). In one transaction: the row, the `claim.lapse_exception_decided` event, the appeal's transition, its decision row and its anchor. Refusals: `over_90_days` (`allowed` on `lapsed_over_90_days`), `refused_before` (`allowed` after a refusal, DL5),
`allowed_before` (`refused` after an allowance, DL5, while the live check says within 90 days), `check_changed` (the live check changed since the page was read), `family_not_asked` (`family_contact` missing, or `could_not_reach` with `allowed` or with no number to try), `not_trustee`, `had_a_part`. A repeat of the same request answers with the first result, `check_again` included.
The confirmation "I am not related to this family, and I had no part in this refusal" is required. A later claim refused for the same lapse after a `refused` ends with `refused` (or `check_again`); after an `allowed`, with `allowed` (or `check_again`), unless its own certificate puts the death over 90 days after the lapse: then `refused`.

**AC7 — an allowed exception passes the lapse half and nothing else.** With it, the claim still needs the certificate, the fee and wait halves, the identity, and every other approval check. It passes the final vote AND the monthly commit, **also when the first refusal was a final-vote refusal** (F14; Task 3.6). If the certificate is reviewed again, the new
check decides afresh whether the 90 days still hold.

**AC8 — a spent appeal does not lock the family out** (DL8a, DL9). A claim refused for another reason, reversed on appeal, and then found lapsed within 90 days appears on the trustee's list; the final vote cannot refuse it for the lapse until a trustee has decided. The same holds after `check_again`, once the new
check is recorded; until then it is on the District Admin's correction queue. The R9 panel's "no" and the Super Admin's general refusal wait in the same way (DL9a). Over 90 days the final vote refuses it at once.

**AC9 — the family's card.** `refusal_reason` gains two closed values, `membership_had_lapsed` (over 90 days) and `membership_had_lapsed_within_90`, shown as `appeal.refused_lapsed` and `appeal.refused_lapsed_within_90` in place of the plain line. They are sent for a standing `lapsed_before_death` refusal only; an R9 refusal or a general
reason keeps the plain line. The reason code never leaves the server. And a claim refused AGAIN after a won appeal no longer reads *"Good news…"*: when `claim_state` is `denied`, the appeal is `reversed`, `closed_no_response` is false and `appeal_status` is not `closed`, the card shows the existing `appeal.upheld_final` words with the existing outside-remedy line
(`-656` item 14, for any refusal). ⛔ New words: the Panel accepted that these do not say why. A claim closed for no response shows neither the *"Good news"* line nor the outside-remedy line (`-273` §9), and a claim whose `claim_state` is `closed` (the death was already paid, DL8) does not show *"Good news"* either.

**AC10 — every trustee can see every decision.** A page lists the cases waiting for a decision, and those decided: who, when, which outcome, the reasons and the proof note. It is paged. The list shows no reasons and no contact; opening a case shows them and writes one audit line (ids and the outcome only, ⛔ the reason code). A trustee opens it from the navigation; a non-holder gets the 403 words.

**AC11 — erasure.** If the member's data is ever erased (today: only after their death report was closed as false, F12), the reasons and the proof note are overwritten with the sentinel and the reason code, when set, becomes `erased` (a value no trustee can choose; ⛔ another real reason, which would be a false record); the decision, its date and who made it stay. Otherwise they are kept with the claim.

**AC12 — nothing else moves.** The claim door stays open for a lapsed member (without it there is no appeal). Unchanged: the validity payload, who is assigned to a pool, any member state or event, the nightly job's behaviour, the fee and wait rules, the 6.39a page.

**AC13 — an approved claim looks the same whatever way it was approved** (Q5 A, `-655`). The public page of a drive, its API answer and its HTML carry nothing about a refusal, an appeal, its stage, date or reason, a panel or an exception, for EVERY claim. Two drives that differ only in a won appeal give the same public answer. The members' app stays as it is (it shows none). The records do not change:
the appeal rows and `claim.reversed` with its stage and reason stay.

## Tasks / Subtasks

- [x] **Task 0 — decisions first (before any code)**
  - [x] 0.1 `git fetch origin`; if 6.22c has landed, rebase first (it changes most of the files below). `pnpm install`. Re-read every number in the header.
  - [x] 0.2 (DONE 2026-12-26: `2026-12-26-654`, `2b99f8789`) BigDev answers DL1–DL15, the staff words S1–S18, the Policy-meaning sentence, and reads the W1 and W2 Hindi. Record as one author-commit, committed ALONE.
  - [x] 0.3 (WRITTEN, SENT and RULED 2026-12-26, `2026-12-26-656`, `2f7e1fc3e`: `trustee-panel-routing-note-2026-12-26-6-39c-lapse-check-and-exception.md`; E4 run, every result as stated) Write the Panel note from the template (W1, W2, Q1–Q6, the "told" lines). Run its E4 commands. Commit it; BigDev sends.
  - [x] 0.4 (DONE 2026-12-26: `2026-12-26-657`, row `6-39d` minted, Row 59 legs (h) and (i)) Roster Row 59 (h): add what must be true before the first flip — the Pariwar's appeal flow `cleared` (F13), admin step-up codes delivered (Row 47), calls to a nominee cleared (Row 34: many claimants are nominees), a trustee with their own Trustee Panel account, the Panel's answers. Dated lines: `deferred-work.md` `3.17a-D1` and `3.14a-D2` ("in progress", ⛔ "closed").
- [x] **Task 1 — the lapse reader (AC1; DL1–DL3)**
  - [x] 1.1 `member/renewal-grace.ts`: receive `paidSinceGraceSql` from `renewal-scheduler.ts` with ONE optional upper bound, applied strictly (`<`) to BOTH `r2.paid_at` and the grace subquery's `eg.occurred_at` (else a grace written after the death changes the answer), and a pure
        `paymentOutranksLapse({ paidThrough, at, paidSinceGrace })`. The scheduler imports both; its behaviour and tests are unchanged.
  - [x] 1.2 NEW `member/lapse-at-death.ts`: `readLapseAtDeath(client, pariwarId, memberId, deathDate)` — the `pg.PoolClient` (`scopeTx.client`), because `paidSinceGraceSql` is a string with `$n` placeholders; `bindScopedDb(client)` for the Drizzle reads. Bound = `istMidnightAt(deathDate)`. One read of the member's events with
        `lt(occurredAt, bound)` and the explicit `pariwar_id`, ordered by `event_version`, folded with `replayMemberState`. ⛔ `getMemberStateAt`: its bound is inclusive. The lapse event is the last `member.grace_expired` in that set. For the year use `getMembershipYear(…, at)` with `at` 1 ms before the bound (its own bound is
        inclusive to the millisecond).
  - [x] 1.3 The 90 days: `deathDate <= addCalendarDays(lapsedOn, 90)`, both `YYYY-MM-DD`.
- [x] **Task 2 — the check (AC2)**
  - [x] 2.1 Migration: two nullable columns on `claim_membership_checks` — `lapse_outcome` (CHECK: the three values) and `grace_expired_event_id` (no FK to `events_log`, the `lock_in_entered_event_id` precedent) — and a coherence CHECK that a NULL outcome cannot slip through: `(grace_expired_event_id IS NOT NULL) = COALESCE(lapse_outcome IN ('lapsed_within_90_days','lapsed_over_90_days'), false)`.
        ⛔ DEFAULT. REPLACE `claim_membership_checks_reject_mutation()` starting from **0224's body**, plus two lines. Re-check that no later migration replaced it.
  - [x] 2.2 Schema tuple, contracts mirror and the lockstep test. Preview fields: `lapse_found` (`null` = no readable date of death yet, `false` = unreadable, `true`; the `joining_wait_found` shape, and part of `recordable`), `lapse_outcome`, `lapsed_on`, `days_from_lapse_to_death`, `lapse_blocks_approval` (lapsed, AND neither the fee nor the wait already blocks, AND no honoured
        exception), `lapse_exception_allowed_on` (nullable), each with its `superRefine` rule. `lapse_outcome` (nullable) also on `MembershipCheckLiveCheck` and `MembershipCheckWriteResponse`: both are `.strict()`.
  - [x] 2.3 Handler: compute in `getPreview` and `postCheck` beside the wait. Writer: take the outcome and the event id, and re-assert under the lock that the event is a `member.grace_expired` on this member's stream (F5: nothing else can have changed); a failure is `stale`. `assertMembershipCheckShape` gains the outcome ⇔ event rule. `lapse_unreadable` joins `MembershipCheckRefusedError`'s reasons, the API's `REFUSAL_MESSAGES`, and the admin's `refused` map (by hand).
  - [x] 2.4 `claim.membership_checked` gains an OPTIONAL `lapse_outcome` (old events must still replay). Audit lines gain the outcome and the event id.
- [x] **Task 3 — the gate and the refusal (AC3, AC4)**
  - [x] 3.1 `errors.ts` `MEMBERSHIP_CHECK_WAIT_REASONS` + the contracts mirror, in AC3's order.
  - [x] 3.2 `membership-check-approval.ts`: the outcome joins the live-check row, and the allowed exception joins the SAME statement as an `EXISTS (…)` with its own alias, every column qualified (Pariwar, deceased member, `grace_expired_event_id` = the check's, `decision = 'allowed'`, not on a claim released as found alive). For the last, export a fragment from `death-report.ts` (its private `standingReportWhereFor` works on alias `c`: join `claims c` on the exception's `claim_case_id`). The transitive scan allows that import; add it to the header rule of `membership-check-approval.ts`. ⛔ The literal `'member_found_innocent'` in a new
        file: `erasure-and-death-report-fence.test.ts` pins its list.
        ⛔ A scalar subquery: two claims of one death may both hold an `allowed` row, and it would throw at every approval. ⛔ A fourth read. ⛔ An import beyond the file's allowed list: it must stay a leaf (the transitive import scan in `approval-warnings.test.ts`).
  - [x] 3.3 Two one-line migrations, `ALTER TYPE … ADD VALUE IF NOT EXISTS 'lapsed_before_death'`, one per enum. ⛔ Use the value in any SQL of the same run.
  - [x] 3.4 Every twin of `died_within_joining_wait`. Find them with `git grep -nE "died_within_joining_wait|DIED_WITHIN_JOINING_WAIT|within_joining_wait|WithinJoiningWait"` and give each one an answer: tuples and compat maps in both vocabularies, their contracts mirrors, `verifier-decision-persist.ts` (adjudicate AND revise),
        `voteOnFrozenClaim`, `resolveEscalation`, `isSuperAdminRefusalReasonCode` (it ADMITS a new code by default), the two API translators, `membership-check-required-message.ts`, `nominee-errors.ts`, `PendingCaseCard.tsx` (both places), `CycleFreezePage.tsx`, `VerifierConsoleRoute.tsx`, the `refusal_reason` ternary in `claims.appeal.handlers.ts` (an unknown reason silently becomes `null`), its enum in `contracts/src/claims/appeal.ts`, both `IN` lists in `membership-check-read.ts`. The guard: `assertLapsedBeforeDeathShown` →
        `LapsedBeforeDeathNotShownError` → `<prefix>.lapsed_before_death_not_shown`.
  - [x] 3.5 The final vote's extra guards, for the reason `lapsed_before_death` only: the live check is the one a trustee sent back (DL8a) → `LapseRecheckPendingError` (`cycle_freeze.lapse_recheck_pending`); an appeal row exists, the check says within 90 days and no decision exists by DL5's key → `LapseExceptionUndecidedError`. The second one also at `finalizeR9Outcome` (denied) and the Super Admin's refusal (DL9a). Both mapped in
        `claims.cycle-freeze.handlers.ts`, the R9 and the closure handlers (an unmapped domain error is a 500) and in `CycleFreezePage.tsx`.
  - [x] 3.6 ⭐ F14: one helper that retires the claim's live `frozen_vote` row, **whatever its outcome**, when the claim row read under the lock says `reversed`: a conditional UPDATE in the same transaction before the new row, called by `voteOnFrozenClaim` AND `insertDecisionRow`'s chains (`correction-closure.ts`). ⛔ At the reversal: the appeal still
        reads that row. (An `approved` row is live too when R9 refused a claim after the vote; 6.22c's `nominee-vote-undo.ts` does not reach it.) It fixes every refusal, not only a lapse.
  - [x] 3.7 DL6's rule for the two general reasons at its four sites, and the two revise rules (onto: S18; off: S14) in `reviseDecision`.
- [x] **Task 4 — the exception (AC5–AC8, AC11)**
  - [x] 4.1 Migration + schema + RLS: `claim_lapse_exceptions` — id, claim, Pariwar, deceased member, `membership_check_id`, `grace_expired_event_id`, `decision` (`allowed` | `refused` | `check_again`), `reason_code` (set exactly when `allowed`), `exception_reasons_ciphertext` NOT NULL, `exception_proof_ciphertext` (set exactly when `allowed`),
        `family_contact` (`asked` | `could_not_reach`; NULL exactly for `check_again`; `asked` for `allowed`), `not_involved_confirmed` (CHECK true), who, display name, when. Write each CHECK so a NULL cannot pass it (2.1's shape).
        Partial UNIQUE (claim, `grace_expired_event_id`) WHERE the decision is `allowed` or `refused`; UNIQUE (`membership_check_id`) WHERE it is `check_again`. Append-only guard, delete and truncate refused, column UPDATE granted on the two ciphertexts and `reason_code` only; the guard function lets `reason_code` change only from a non-NULL value to `erased`, the proof only when it is not NULL, and compares every other column with `IS DISTINCT FROM`.
        The POST carries the id the page minted, stored as the primary key: the same id, actor and decision → the first result; the same id otherwise → 409.
        The plain tenant SELECT policy and `GRANT SELECT` to `twt_app` (as `0212`): the gate reads it on every approval path. New branded id and field class. Add both ciphertext stems to `packages/logger/src/censor-keys.ts`.
  - [x] 4.2 The new claim event `claim.lapse_exception_decided`: an identity annotation (ids and the decision, ⛔ the reason code). Appended BEFORE the appeal transition, at the state the claim is in. Registry entry and the pinned counts.
  - [x] 4.3 `readStandingMembershipRefusal` answers only for a `denied` claim. Widen the ONE statement so a caller may ask while the claim is in an appeal stage, add the third reason, and let it say when the standing refusal is the R9 panel's (`claim.r9_outcome`) or carries `other` or `standing_not_met` — for DL7 (b) only; the family card must still get `null` for those. ⛔ A second copy of the
        "which denial stands" walk. One function answers "does a trustee decide this appeal?", used by Stage 1, the case read, Trustee-Lite and the trustee's list.
  - [x] 4.4 `appeal-persist.ts`: split the shared tail of `reviewAppealStage1` (locks, transition, hook, anchor, decision row, the two closure calls) into a core both writers call. Stage 1 has no uphold branch: take it from `decideAppealStage3` (`upheld_final` + `claim.denied_no_appeal` with `deceased_member_id`), or the dead member's account stays locked. Stage 1 gains the DL7 refusal, read under the claim-row lock.
  - [x] 4.5 NEW `claim/lapse-exception-persist.ts` `decideLapseException`. Lock order, the reversal's: `acquireSuspicionReversalLockForClaim` (takes the death's intake key) → the appeal lock → the claim row. Take the first for EVERY outcome, since DL5's one decision per lapse depends on it. Then authority, then the replay, then the claim's facts.
  - [x] 4.6 Key, role bundle, catalog bump, step-up constant `LAPSE_EXCEPTION_STEP_UP_CONTEXT` in contracts, audit types (`…_read`, `…_contact_read`, `…_decided`, `…_rejected`).
  - [x] 4.7 Routes in a new file: `GET …/admin/claims/lapse-exceptions` (paged, both lists), `GET` and `POST …/admin/claims/:claimCaseId/lapse-exception`. The case `GET` decrypts the claimant's NAME only (`decryptClaimContactField` for their own block, `decryptNomineeField` for a nominee version). A third act shows the mobile (`resolveCorrectionMobile`, both sources) behind step-up, `no-store`, an audit line and `config.claimNomineeCallsCleared`; ⛔ the address, ⛔ a nominee who is not the claimant. The POST carries the step-up and calls `assertAppealFlowLive` (F13). Enrol the file in `scripts/claim-adjudication-human-actor-invariant/check.ts`. Share `readDeathDate` with the check's handler: ⛔ a second place that opens the date.
  - [x] 4.8 The two `apps/jobs/tests/claim-suspicion-*-no-decision.test.ts` fences list every decision writer and table: add `decideLapseException` and `claim_lapse_exceptions`. `member/anonymize.ts` + its pinned counts; the breach runbook's table list; the data export needs nothing (`assemble.ts` reads no claim table); check that its `events_log` read does not carry the new event to the member's file, and write down the answer.
  - [x] 4.9 The District Admin's correction queue: a FOURTH reason, `lapse_recheck` (DL8a), in `candidateBatch` AND `qualifyingRows`, the contract, and the queue page (S16). Its arm is ONE SQL fragment used by the column and the WHERE, as `lateArm` is: state `reversed` and a `check_again` row whose `membership_check_id` is the claim's unsuperseded check.
        `CorrectionQueueRoute.tsx`: a row with neither a return nor a `does_not_match` shows no `CorrectionChasePanel` and no `ClosureColumn`, whichever of the other two reasons listed it.
- [x] **Task 5 — staff and family screens (AC2, AC5, AC9, AC10; DL13, DL15)**
  - [x] 5.1 `MembershipCheckControl.tsx` and `i18n-en.ts`. S1 in `approveBlocked`, S2 in `finalVoteGate`, S3 in `r9Gate` and the API's `membership-check-required-message.ts`, S4 in all of them. The three admin maps are `Record<string, string>`, so the compiler will not catch a missing one; the `toEqual` pins do. S5, S6, S11: the control's body, from the preview.
        S10: the body and `refused.lapse_unreadable`. S7: `reasonCodes`. S8, S14, S15, S18: `nominee-errors.ts` and both pages' mappers. S9, S17: `CycleFreezePage.tsx`. S16: 4.9.
  - [x] 5.2 `AppealPage` / `AppealStageControls`: the case read gains `trustee_decides`; S13 replaces the Stage 1 controls. Trustee-Lite's open-appeal list (`trustee-lite/handlers.ts`, `listOpenAppealCasesForPariwar`) leaves these out.
  - [x] 5.3 NEW `apps/admin/src/modules/lapse-exceptions/` + route + navigation link. Model: `FraudRegisterPage` (ids minted when the form opens, the step-up hold dropped on any edit, focus returned, refusals as sentences).
  - [x] 5.4 `SignalsPanel.tsx`: S12.
  - [x] 5.5 Mobile: `lib/appeal-status.ts` and its strict contract mirror, the card, both locale files (the TWO W1 keys, word for word) with a `$comment` citing `-656` item 13. ⛔ No new key for W2.
  - [x] 5.6 AC13, its own commit, for every claim: remove `appealReversal` from the public contract (`public-pages/sahyog-vivran.ts`), the read (`readAppealReversal` and its call in `pool/sahyog-vivran-read.ts`), the public handler (the DTO and its audit line), the page's client guard, model, labels and block (`apps/public`), the three `appeal_*` fields in
        `public-vs-private-matrix.yaml` and `surface-fields.ts`, and the `appeal.*`, `label.appeal_*` and `disposition.*` keys in both `sahyog-vivran.json` files. Take every hit of `git grep -nE "appealReversal|appeal_reversal|appeal_disposition"`; ⛔ the claim module's own `disposition_category`. Put a dated line on the header comments that call `claim.reversed` a "publish hook".
        Ruled: `-656` item 11.
- [x] **Task 6 — tests** (below), then mutate every leg you call "proven RED".
- [x] **Task 7 — verify.** `env -u DATABASE_URL pnpm turbo run lint typecheck test`; the root gates outside turbo (`pnpm microcopy:check`, `microcopy:test`, `friction:check`, `friction:test`); the live-DB legs on a throwaway `postgres:16.16-alpine`; the OpenAPI emit; then the admin browser pass and the emulator pass on the card, in Hindi too. Record
      what was and was not seen.
- [x] **Task 8 — records.** Architecture §1.14: a dated line that a lapse is judged on the day of DEATH, and the "at filing time" text yields for it (existing text kept). Dated lines in PRD FR-1A and FR-43A (its three-stage appeal: a lapse refusal goes to one trustee; its public display: removed by `-656` item 11), the draft rulebook's §6.5 (a private file, ⛔ in git: BigDev's copy), `docs/appeal-procedural-fairness/README.md` (counsel's pack) and `epics.md`. `deferred-work.md`: close `3.17a-D1` and `3.14a-D2` at landing only; add the items below. Story 11b.17's F3 (is the appeal shown to members?): answered by `-656` item 11 (dated line written 2026-12-26); mark it closed at landing. Roster Row 59 (h):
      what is met and what still waits. Friction-budget disposition. Ledger and row.

**New deferred items to write:** (1) an allowed exception cannot be taken back (DL14); (2) proof is described, not stored (DL11); (3) the finance officer's bank date covers the JOINING fee only (⛔ a deferral any more: `-656` item 12 rules that the bank's date counts for a renewal too ⇒ row `6-39d` (`-657`), Row 59 leg (i)); (4) the helpline has no words for a lapse, before filing or after a refusal (join `6.39b-DL13a`, widened by `-592` item 8, owed before go-live); (5) the appeal decision rows' rationale is not
covered by erasure, even after a false death report (F12; older than this story); (6) a claim denied again after a won appeal emits no `claim.denied_no_appeal`, so the dead member's account stays locked (older than this story; confirmed for the final vote and the District Admin's denial; `writeRefusalChain` shows the fix); (7) a claim reversed after an R9 refusal cannot be sent to R9 again: the finished session stays live (older than this story).

### Review Findings

_`bmad-code-review 6.39c`, 2026-12-26, **chunk 1 of 3** (domain, migrations, claim contracts; `7afcfc473...6a8bc2c6d`). Three read-only layers. Traced from code; no tests were run. Chunk 2 (API, admin, mobile) and chunk 3 (the public page, AC13) are still to review._

- [x] [Review][Patch] (high) From the decision below (BigDev, 2026-12-26: option 1) — refuse `other` / `standing_not_met` (District Admin first and revised, final vote, escalation) and an R9 "no" until the claim has a current membership check, wherever one can be recorded: certificate accepted, claim in the check's states (⛔ an R9 "no" from `state_trustee_approved`), member's record readable. The Super Admin's closure refusal is unchanged [`membership-check-approval.ts` → `assertGeneralReasonHidesNoLapse`; `r9-voting-persist.ts` → `finalizeR9Outcome`]
- [x] [Review][Decision] RESOLVED, option 1 (the patch above). (high) With no current membership check, a lapsed claim refused behind `other`, `standing_not_met` or by R9 never reaches a trustee — `assertGeneralReasonHidesNoLapse` and `trusteeDecidesAppeal` (b) act only while the gate answers exactly `lapsed_before_death`, and `not_checked`, `stale`, `bank_date_recorded`, `wait_not_checked` and `lapse_not_checked` are answered first. A District Admin's denial and an R9 "no" need no check. No check can be recorded in `denied` or in appeal, so the ordinary reviewers take the appeal. The code follows DL6 / DL7 as written, but `-656`'s note told the Panel that such an appeal goes to a trustee.
- [x] [Review][Patch] (medium) The R9 "no" and the Super Admin's general refusal do not wait after `check_again` (AC8, DL9a): a sent-back check that said over 90 days lets them end the claim with the appeal spent; one that said within 90 holds them with S9 ("a trustee must first decide") while the trustee has nothing to act on [`packages/domain/src/claim/lapse-exception-read.ts` → `assertLapseDecidedBeforeRefusal`]
- [x] [Review][Patch] (medium) A stale check lifts the trustee-first hold on a `reversed` claim with a spent appeal: after a certificate re-review or a new bank date, the R9 "no", the closure's general refusal and a final-vote `other` go through before any trustee looks. Hold them until a current check is recorded [`lapse-exception-read.ts` → `isLapseUndecidedAfterAppeal`]
- [x] [Review][Patch] (medium) The erasure leg "another member's row is not touched" cannot fail: the other member is in another Pariwar, so RLS hides the row and removing the member filter from the UPDATE stays green [`packages/domain/tests/integration/claim/lapse-exception-people.spec.ts`]
- [x] [Review][Patch] (low) Migration `0257`'s two CHECKs and two new guard lines have no direct test [`packages/domain/tests/integration/rls/claim-membership-check-policy-regression.spec.ts`]
- [x] [Review][Patch] (low) A replayed `exception_id` with a different reason code, family contact or check id answers success and keeps the first values; answer `id_conflict` [`lapse-exception-persist.ts` → `decideLapseException`]
- [x] [Review][Patch] (low) No test drives the writer's lapse-event check (another member's or a non-`grace_expired` event) or the outcome-and-event shape rule [`membership-check-persist.ts` → `recordMembershipCheck`]
- [x] [Review][Patch] (low) The Trustee-Lite "page of one" leg passes about one run in three even without the read-on loop (equal `updated_at`, random `appeal_id`) [`packages/domain/tests/integration/claim/lapse-exception.spec.ts`]
- [x] [Review][Patch] (low) The lapse reader is never tested with a member who never paid, or in `pending-valid` (AC1) [`packages/domain/tests/integration/member/lapse-at-death.spec.ts`]
- [x] [Review][Patch] (low) The AC7 leg's title says an unconfirmed identity still waits; its body never sets one [`lapse-exception.spec.ts`]

Dismissed (9): `check_again` using the one appeal (ruled, `-656` Q2 A, DL8); three that need the live check to change during a denial or an appeal (not reachable: no check, certificate review or bank date can be recorded there); the reasons column being writable by the app role (the house erasure idiom); request-body keys not censored (bodies are not logged); no number to try (ruled, DL10a); older app builds and the new enum values (the app imports the type only); claims past the final vote with a pre-`0257` check (nothing is deployed).

**Patched 2026-12-26, then the patches were reviewed by the same three layers before the commit.** That round changed four things:
- an admin test pins the list of refusal messages and had not been given the new one;
- the two waits added to DL9a (a sent-back check, a stale check) held even where no check can be recorded, so a claim R9 had routed, with its certificate rejected, could be neither approved nor refused. They now hold only where one can be (a second dated line on `-665`);
- a second hold added at the final vote did nothing that `-665` does not already do, and was removed;
- the "page of one" and lapse-guard test titles and comments were made exact.

A revision of a denial's reason is made only on a `denied` claim, so `-665` cannot hold it (the first dated line). Still open: `deferred-work.md` `6.39c-CR-W1..W3`. **The new staff words are approved** (BigDev, 2026-12-26: *"words are fine"*): *"The District Admin must record the membership check before this refusal. It shows whether the membership had lapsed before the death."*

_**Chunk 2 of 3** (API, admin, mobile, wording; 2026-12-26, at `404c0372d`). Three read-only layers. Traced from code; no tests were run. Chunk 3 (the public page, AC13) is still to review._

- [x] [Review][Patch] (high) From decision 1 (BigDev: option 1; `2026-12-26-669`) — a sent-back claim shows the review line, ⛔ "Good news", until it is approved; the question is the `6-41` note's Q4 [server field on the appeal status; `apps/mobile/lib/appeal-status.ts`]
- [x] [Review][Patch] (low) From decision 2 (BigDev: yes; `-669`) — the withheld-nominee line ends with the approved "Ask them another way…" sentence [`lapse-exceptions/i18n-en.ts`]
- [x] [Review][Decision] RESOLVED, option 1. (high) After a trustee sends the check back, the family's card says *"Good news — the earlier decision was overturned and your claim is being taken forward again."* `check_again` sets the appeal `reversed` (DL8), so `deriveAppealView` shows the reversed line, although nothing has been decided and the appeal is spent [`apps/mobile/lib/appeal-status.ts`]
- [x] [Review][Decision] RESOLVED, yes. (low) The withheld-nominee line ends *"Do not call them."*; the other three say *"Ask them another way: in person, by letter or through the helpline."*, and the approved table gives that ending to all four [`apps/admin/src/modules/lapse-exceptions/i18n-en.ts` → `number.none`]
- [x] [Review][Patch] (medium) A refused or unknown-outcome decision loses its sentence when the case reloads: `actError` lives in the form keyed by check id and outcomes, so `check_changed`, `not_waiting` and the rest wipe their own message (the test mocks an identical reload) [`LapseCase.tsx` → `CaseActs`]
- [x] [Review][Patch] (medium) Nothing tests that opening a case writes its audit line (AC10); deleting the `emitAuthAudit` call stays green [`apps/api/tests/integration/claims/lapse-exception-routes.spec.ts`]
- [x] [Review][Patch] (medium) Much of the guard wiring is untested (R9 and closure done at the error mappers only, ⛔ over HTTP): the R9 and closure handlers and the escalation's S15 flag over HTTP; the messages on the cycle-freeze page, the R9 panel and `PendingCaseCard`'s option filter
- [x] [Review][Patch] (low) "I tried and could not reach them" is offered when there is no number, and the server then refuses it [`LapseCase.tsx`]
- [x] [Review][Patch] (low) The success notice says the claim goes back to approval or to the District Admin when the decision closed it (the death was already paid); needs a sentence, BigDev's to approve [`LapseCase.tsx` → `send`]
- [x] [Review][Patch] (low) A case that 404s on reload stays on screen as "may be old", with a Reload that cannot work [`LapseCase.tsx`]
- [x] [Review][Patch] (low) A failed reload of either list is silent, so a decided case stays under "Waiting" [`LapseExceptionsPage.tsx`]
- [x] [Review][Patch] (low) Focus falls to the page body on "Close the case" after a decision [`LapseExceptionsPage.tsx`]
- [x] [Review][Patch] (low) The revealed number is not announced and focus is lost (checklist family 13d) [`LapseCase.tsx`]
- [x] [Review][Patch] (low) A hand-made cursor with 30 February passes the check and gives a 500 [`claims.lapse-exception.handlers.ts` → `decodeCursor`]
- [x] [Review][Patch] (low) A failed number read is swallowed with no log line, and the trustee is told they did not ask the family [`claims.lapse-exception.handlers.ts` → `decide`]
- [x] [Review][Patch] (low) S12 (the console's validity line) and the appeals page's `trusteeDecides` wiring have no test
- [x] [Review][Patch] (low) Weak legs: cross-Pariwar accepts any status from 403; the refusal-sentence test loops over its own table; the Trustee-Lite HTTP leg checks no status; no real `next_cursor` is sent back; no test presses Cancel on the step-up
- [x] [Review][Defer] (low) A trustee can record a final answer while the date of death or the lapse date reads "not on record" [`claims.lapse-exception.handlers.ts` → `getCase`] — deferred, `6.39c-CR-W4`: whether to block it is a choice (a damaged record would then block the case for good)

Dismissed (7): the "suspicion appeal" log line on a lapse exception (cannot fire: it needs a suspicion refusal, which no trustee decides); the "already recorded" notice not naming the decision; a step-up code for a stored number that cannot be read; older app builds and the new enum values (type import only); the closure screen (it shows the server's words); the within-90 line after an earlier refusal (the Panel's W1 words); "0 days before the death" (not reachable by DL1).

**Patched 2026-12-26, then the patches were reviewed by the same three layers before the commit** (nothing above medium). That round added: a test that the review line holds until the claim is approved; a dropped "could not reach" choice when its radio goes; focus on a case that is gone; the list's own "Reload the list" button; the cursor's offset limit; two comments and three tests made exact. Left as they are: the R9 and closure wiring is tested at their error mappers, not over HTTP; a number that can never be read answers "try again" (the trustee asks another way and records "asked"); between the final vote and the monthly commit a sent-back claim shows "Good news" (the vote is the approval).
**Three new staff phrases, approved by BigDev 2026-12-27** (`-672`): *"The decision is recorded. The claim is closed, because this death was already paid."* · *"This list could not be reloaded, so what is shown may be old."* · *"Reload the list"*.

_**Chunk 3 of 3** (the public page, AC13; 2026-12-26, at `ac1505a3c`). Three read-only layers. Traced from code; no tests were run. No path was found that still shows the public how a claim was approved._

- [x] [Review][Patch] (medium) Records still say a reversal is public: `epics.md` FR-43A, Story 6.16 and Story 11b.3 carry no dated line (Task 8), and the appeal README §4 item 3 still asks counsel to ratify the public wording
- [x] [Review][Patch] (medium) The Trap 19 leg can no longer fail: it counts one audit action that nothing writes, so a per-request audit line on the anonymous photo route would pass [`apps/api/tests/integration/public-pages/sahyog-vivran-memorial-photo.spec.ts`]
- [x] [Review][Patch] (low) The a11y "no appeal field" check cannot fail: its fixture sends no appeal data [`apps/public/tests/a11y/routes.ts`]
- [x] [Review][Patch] (low) "Two drives that differ only in a won appeal" never checks that the appeal was seeded [`apps/api/tests/integration/public-pages/sahyog-vivran.spec.ts`]
- [x] [Review][Patch] (low) The capital-id leg ends in a query that cannot return a row [same spec]
- [x] [Review][Patch] (low) The financial-truth gate still allows `claim.reversed`, a read that no longer exists [`scripts/sahyog-vivran-financial-truth/lib.ts`]
- [x] [Review][Patch] (low) Stale and broken comments, though Task 5.6 is ticked: the read's header and docstring, two handler comments, the member drive-detail contract, the pool index, and the "publish hook" comments in the event registry, claim module and claim routes
- [x] [Review][Patch] (low) No client-level test that the public app accepts an older API's extra `appealReversal` key [`apps/public/tests/sahyog-vivran-client.test.ts`]

Dismissed (5): an old public app against the new API cannot load a drive page (nothing is deployed; **when it is, deploy `apps/public` first**); pages cached just before the change keep the block for up to 5 minutes; the `⛔` glyph carrying a negation (repo convention); no HTML-to-HTML comparison (the contract and page model hold no field to render); the blanked close instant in the two-drive comparison (the two drives close at different instants).

**Patched 2026-12-26, then the patches were reviewed by the same three layers before the commit.** That round found one break in the patches themselves: the extra key put into the accessibility fixture is refused by the test server's strict schema, so the browser check would have failed. The key and the check it supported are both gone (the render test covers an older API's extra key). It also added: the second appeal paper's dated line, the gate's planted `claim.reversed` leg, and comments that still called the tag public or named a removed function. Not seen by the Trap 19 leg: a write not awaited before the response, and a KMS decrypt line.

_**All the patches together** (2026-12-26): the same three layers over every fix since `6a8bc2c6d`, after the full checks passed. Nothing high; no dead end found._

⚠ **Correction to the two dismissals above about older app builds.** They say the app imports the type only. ⛔ True of the app's own files; the API client it calls does `schema.parse` on a `.strict()` schema, so a build older than the API loses the **whole appeal card**, for every claim (`being_reviewed_again`, and the two new `refusal_reason` values). Nothing is deployed. Recorded as `6.39c-CR-W5`.

- [x] [Review][Patch] (low) The 404 focus test passed without the fix
- [x] [Review][Patch] (low) Records: `-665` (a dated line), AC4 and DL9a annotated, the appeal papers, the `6-41` note's Q4 and "Told"
- [x] [Review][Decision] RESOLVED, yes (BigDev, 2026-12-27; `-672`). (medium) A lapse found after a family already WON its appeal, never sent back (AC8, DL9): the card said "Good news" while a trustee decided
- [x] [Review][Patch] (medium) From that decision: the review line while a lapse stands against a won-appeal claim short of the final vote [`lapse-exception-read.ts` → `isWonAppealStillUnderReview`]


## Tests

| Where | Legs |
|---|---|
| NEW `packages/domain/tests/integration/member/lapse-at-death.spec.ts` (live DB) | Every bullet of AC1. The edges: an event at 23:59:59 IST the day before and at 00:00 IST on the day; a payment at both. Day 90 and day 91. Another Pariwar's member. A restore and a new grace written after the death: the answer does not move. One leg through the real job (`runRenewalLifecycleTick`): its `occurred_at` is the database's now, so its day of death must be tomorrow or later; the other legs back-date events as `test-utils/membership-year-seed.ts` does |
| `packages/domain/tests/…/renewal-*` | Unchanged and green after 1.1: the proof the move changed nothing |
| `membership-check-approval.spec.ts`, `membership-check-bank-date-gate.test.ts` | The order in AC3, each neighbour pair. NULL and an unknown value fail closed. An exception with: within 90 → passes; over 90 → held; another lapse event → held; another claim of the same death → passes; TWO `allowed` rows of the death → passes, no error; a `refused` or `check_again` row → held; an `allowed` row on a claim released as found alive → held |
| NEW domain spec for `decideLapseException` (live DB) | The three outcomes; the second way in (and not over 90 days, and not while DL8a waits); a corrected date that points at another lapse → decided again; refused at over 90 → a new claim, a corrected date, the same lapse within 90 → a trustee decides; each refusal in AC6; replay; a Super Admin; the check's recorder; two trustees at once → one row; a decision racing a new claim for the death |
| API: `membership-check*.spec.ts`, `appeal.spec.ts`, `cycle-freeze.spec.ts` | Preview and POST; Stage 1 → 409 for a lapse refusal, 201 for another; the final vote's undecided guard; end-to-end legs through the REAL writers, ⛔ events only: check → deny → appeal → trustee allows → freeze → vote → **commit** → `approved`, once with the District Admin's denial and once with the FINAL VOTE's (F14); `check_again` → queue → new check → trustee → vote; an R9 refusal of a lapsed claim → trustee; `other` and `standing_not_met` refused at their sites; both revise rules; with a spent appeal, an R9 "no" and a Super Admin refusal wait for the trustee (DL9a); vote approve → R9 deny → reversed → vote |
| Admin | The three gate maps; the control's result lines; the trustee page (hold, edit, cancel, refusals); S13 |
| Public page | AC13: the public answer and HTML of a drive whose claim won an appeal equal those of one that did not; the contract refuses an `appealReversal` key. Existing suites change on purpose: `sahyog-vivran*` in `apps/public/tests`, `apps/api/tests/integration/public-pages`, `packages/contracts/tests`, `packages/domain/tests/pool`; `scrape-test`, `family-memorial-render`, the a11y routes, `scripts/microcopy/sahyog-vivran.test.ts` |
| Mobile | Both W1 lines; a claim refused again after a won appeal (for the lapse, and for another reason) shows `appeal.upheld_final` and the outside-remedy line, ⛔ "Good news"; a claim closed for no response shows none of them; a real-`t()` leg in both languages |
| RLS + RTBF | The new table, like `claim-fee-bank-date-policy-regression.spec.ts` |

**Fixtures that insert a membership check by hand and will now be held as `lapse_not_checked`:** `packages/domain/tests/integration/_helpers.ts`, `apps/api/tests/integration/_nominee-name-check-fixture.ts`, `apps/api/tests/integration/claims/_fee-bank-date-world.ts`, `membership-check-bank-date-routes.spec.ts`,
`packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts` (`rawCheck`). Update the first three before anything else, or every approval suite goes red.

**Existing tests this story turns red (change them on purpose, ⛔ loosen them):**
- Exact shapes and lists: `apps/api/tests/integration/claims/membership-check.spec.ts` (the preview, event and audit `toEqual`s); `packages/contracts/tests/` `claims-membership-check.test.ts`, `claims-verifier-decision.test.ts`; `packages/domain/tests/claim/` `verifier-decision.test.ts`, `dpdpa-consent-events.test.ts` (the event count);
  `apps/admin/tests/` `membership-check.test.tsx`, `fee-bank-dates.test.tsx`.
- Callers of `recordMembershipCheck` (a new required input): `fee-bank-date-check`, `fee-bank-date-concurrency`, `membership-check-approval`, `membership-check-concurrency`, `membership-check-joining-token`. `membership-checked-event.test.ts` gains an old-payload leg.
- `packages/contracts/tests/correction-closure-lockstep.test.ts` if the closure exclusion is missed; `packages/logger/tests/censor-derivation.test.ts` if 4.1's stems are; `rtbf-anonymize.test.ts` (counts).

**Mutants that must go RED:** `lt` → `lte` on the event bound; the receipts ignored; `members.state` used; the 90-day compare off by one; the exception's lapse-event match dropped; its within-90 condition dropped; the Stage 1 refusal dropped; the undecided guard dropped; `holdsPariwarRole` dropped; the per-lapse refusal dropped; the bound dropped from the grace subquery; Task 3.6's supersession dropped; DL7 (b) dropped; DL8a's wait dropped; DL9a dropped; the over-90 rule of DL5 dropped; the found-alive exclusion dropped.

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
- **Other open branches:** 6.22c changes `errors.ts`, `events.ts`, `commit-recheck.ts`, `state-trustee-decision-persist.ts`, `state.ts`, `roles.ts`, `permissions.ts`, `anonymize.ts`, `field-classes.ts`, `ids/index.ts`, `events/registry.ts`, `censor-keys.ts`, `audit-sink.ts`, the verification-decision and cycle-freeze handlers,
  `PendingCaseCard.tsx`, `VerifierConsoleRoute.tsx`, `CycleFreezePage.tsx`, `nominee-errors.ts`, `router.tsx`, `RootLayout.tsx`, `client.ts`, `hooks.ts`, `i18n-en.ts`, `openapi/v1.yaml`, both `claim-suspicion-*` fences, the comparison fence, the breach runbook and `rtbf-anonymize.test.ts`. **Start after it lands.**
  7.12 changes a few lines of `sahyog-vivran-read.ts` and `[driveToken].astro`, which Task 5.6 edits: rebase over it if it lands first. 13.7a and 13.9 touch none of the named source files.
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

Claude Opus 5.6 (`claude-opus-5-6`), `bmad-dev-story 6.39c`, 2026-12-26.

### Debug Log References

- **Rebased** onto `origin/main` `305baea30` (6.22c and 7.12 landed) before any code: eleven record commits, content equal. SHAs, old → new: `1bccf19d1`→`14b873afa`, `9fdbcb806`→`67408ecb2`, `2b99f8789`→`335235b86`, `2b1cca5f5`→`8004a3a90`, `b94e349f2`→`88740bb2b`, `0adac0a0d`→`d6b21298a`,
  `cabbf78fd`→`ad01fcafa`, `2f7e1fc3e`→`97fedb334`, `b4d71722d`→`11111d306`, `c7f83ce4a`→`b8fbb3077`, `d3619edc6`→`986309d1b`. Local backup: `backup/6-39c-pre-rebase-2026-12-26`.
- **Rebased again (2026-12-26, evening)** onto `origin/main` `7afcfc473` (Story 11b.23 landed): 27 commits; conflicts in three record files only, both sides kept; every line of both sides found again in all 172 files; decision ids unchanged and free of doubles. SHAs, old → new:
  `14b873afa`→`73870ffea`, `67408ecb2`→`2c6df7d99`, `335235b86`→`c2e8f52cd`, `8004a3a90`→`6c2dc2d4f`, `88740bb2b`→`c718d7759`, `d6b21298a`→`2c4b58a5c`, `ad01fcafa`→`7999fb9a0`,
  `97fedb334`→`a69a4b69d`, `11111d306`→`0b6a5d81f`, `b8fbb3077`→`08acdec71`, `986309d1b`→`faecac4c8`, `a4740353b`→`962d057de`, `bfdb07c4e`→`2a1e7984a`, `ac90e2eb2`→`c6dc9944d`,
  `877c890c1`→`ac27b3254`, `01b8aa106`→`2ea7b595b`, `361cc188c`→`dc071d36e`, `ff97224e4`→`b6e03ea02`, `c8dcf01b9`→`9e509c9ab`, `9fdd619b1`→`909d184fd`, `f865b7bac`→`46039bd96`,
  `aa046510f`→`4a7b92a3f`, `b9afdb7ad`→`793a73a59`, `aab0081f9`→`8f46c45e5`, `764c7d2a1`→`3a92c6e92`, `6a9c07c58`→`754486d50`, `a095f6cef`→`712fb93dc`.
  Backup: `backup/6-39c-pre-rebase-2026-12-26b`. The merged code needed one test changed: 11b.23's capitals leg read the Pariwar id off the audit line about a won appeal, which AC13 removes; it now asks that the whole answer be the same for both spellings.
- **Rebased for landing (2026-12-27)** onto `origin/main` `488072619` (Story 7.14 landed): 48 commits; conflicts in the ledgers only; each commit's added and removed lines equal before and after; every decision entry byte-identical. The review's chunk base `6a8bc2c6d` is now `a4ef0cf8a`. SHAs since the last map, old → new: `f74e4169f`→`c9522f531`, `8cb15dfa9`→`3fff51a70`, `e85d69d07`→`b851d43cd`, `980b8d97d`→`0f5a37530`, `6a8bc2c6d`→`a4ef0cf8a`, `36a58ffd2`→`e339b2fdc`, `75013c896`→`743f76a9b`, `1bd248557`→`e9d89ca5c`, `404c0372d`→`45b57f364`, `7f2360cda`→`b88adff2d`, `e1c0c44e3`→`420c16f9b`, `c686af952`→`895b7b516`, `c3596b44b`→`f736aea50`, `93d1c48f0`→`7a81d0107`, `ac1505a3c`→`71b0a2c31`, `94ae05ef6`→`77bf9e264`, `2da632789`→`b5f6f711b`, `d0d75c302`→`c9d50d991`, `f9ad09214`→`8f6443bbd`, `d7a93f0fb`→`59493e661`, `c315de577`→`d62d07c5c`. Backup: `backup/6-39c-pre-land-2026-12-27`.
- **Databases:** throwaway `postgres:16.16-alpine` only (`twt-6-39c-pg`, :5474), migrations `0257`–`0260` applied to it. BigDev's own database was not used.
- **Mutants (proven RED, one at a time, file restored after each): 56.** Task 1 (13): the bound, the receipts, the 90 days and the rest of the story's list for the reader. The gate and the guards (20): the lapse-event match, the within-90 condition, DL5's over-90 rule, the found-alive exclusion, the Stage 1 refusal, the undecided guard, DL8a's wait (the final vote
  and the trustee's list), DL9a (R9 and closure), `holdsPariwarRole`, the per-lapse refusal, `allowed_before`, the writer's 90 days, F14 (the vote), DL7 (b), the general-reason guards, the case-blind actor compare, Trustee-Lite's list. The API and the screens (20): the go-live gate, the office check, "any claim id opens a case", the reason code in the audit line,
  could-not-reach without a number, the number's standing check and `no-store`, the 90-day label, the unreadable record, the family's line, the queue field; the held act, a refusal's body, the number's own step-up, the stale re-read, the S6 key, the S10 form, the queue's chase actions; "Good news" after a second refusal and on a closed claim. Races (3): F14 on the
  closure, the death's key, the lock order. ⛔ Other legs are called "proven RED".
- **Suites on the final code (2026-12-26):** `env -u DATABASE_URL pnpm turbo run lint typecheck test` 81 / 81 tasks. On the throwaway Postgres 16.16: API 4,733 passed; jobs 2,723 passed; domain 10,882 passed and 1 failed: `announcement-activity-read.spec.ts`, ⛔ touched here. It reads the two newest cycles of a fixed Pariwar, and suites run earlier on the same
  database had left newer ones. It passes on a fresh database (`twt-6-39c-ci-pg`, :5475, migrated from zero through `0260`), which is what CI uses. Every root `*:check` gate, `microcopy:test` and the four invariant suites run by hand: green; the friction gate is green once this record commit names the surface. The OpenAPI file did not change. ⛔ Run: `ci:local`, CI.
- **What the first full runs found, all fixed:** two unclamped page sizes and a hook the human-actor gate could not read; three lint errors; the pins this story moves (the check's shapes, the deny reasons, the erasure counts, the public floor's example); the date-of-death fence, which now follows the shared helper `claim-death-date.ts` and names its only callers.
- **Admin browser pass (2026-12-26, headless Chromium, ⛔ BigDev's Chrome: its extension was not connected; the real API on the throwaway database, made-up claims).** Seen: the check's lapse line and note (S5, S6); Approve blocked with S1; "Other" refused with S15; the new reason (S7) denies the claim; S12; the trustees' page for a District Admin (refused, in words) and for a
  trustee: both lists, a case within 90 days and one over (two choices only), a missing answer named, the step-up code, "allowed" and "sent back"; the claimant's number behind its own code, and the sentence when calls to a nominee are not cleared; S11; the claim back on the final voter's page after the exception; S16 on the correction queue; S2 on Approve and S17 on Deny at the
  final vote; 420 px wide without sideways scrolling. The audit lines held ids and codes only.
  ⛔ Seen in the browser: S3, S9, S10, S13 (`6.39c-D7`), S14, S18, the R9 and closure pages, a trustee who had a part. Those rest on tests.
- **Emulator pass (2026-12-26, Pixel_9, Android debug build of this branch).** Seen: the line within 90 days (Hindi, equal to the approved text) and the review filed from the phone; the line over 90 days (Hindi, also at 2x font); a claim refused again after a won appeal (English): the final-no words with the outside-remedy line, ⛔ "Good news".
  ⛔ Seen: the two new lines in English and the final-no in Hindi (existing keys and unit tests cover them); TalkBack (non-blocking, `-568`); iOS.
- **Cleaned up:** the launcher spec, the Android build folder, the `.env` copy, the servers and the emulator.

### Completion Notes List

**Built.** The membership check reads whether the membership had lapsed at the start of the day of death, records it, and holds the claim at every approval and at the monthly commit. Staff end such a claim with "Membership lapsed before the death". The family's appeal goes to one trustee, on a new page: allow an exception (within 90 days), refuse for good, or send the check
back. The family's card has the Panel's two lines. The public page no longer says how any claim was approved (AC13, its own commit).

**Choices made while building — for BigDev to know:**
1. **DL9's second way in reaches one more state.** Story 6.22c, landed after the story was written, can take a claim whose appeal is spent back from the final vote to `verifier_approved`. Such a claim would have been held with nobody able to decide it. So a trustee may decide it in `reversed`, `verifier_approved` or `state_trustee_freeze`, and the DL9a hold covers the same three.
2. **`lapse_recheck` is the FIFTH reason on the District Admin's list,** not the fourth (6.22c added one). A row with neither a return nor a recorded mismatch shows no chase and no closure actions, whichever reason listed it; so 6.22c's fresh-name-check row loses those buttons too, as Task 4.9 says.
3. **Reading asks for the office too, not only deciding.** A Super Admin gets 403 on the trustees' list and cases. A claim no trustee was ever asked about answers 404, so the page is no way to read a member's dates by claim id.
4. **The claimant's number has its own step-up code,** apart from the decision's. "Could not reach" is refused when there was no usable number to try: the page then says to ask in person, by letter or through the helpline.
5. **An earlier "yes" on another claim of the same lapse** blocks a refusal within 90 days (`allowed_before`): the claim already passes this half.
6. **S14 is one sentence in two forms:** an escalation's denial tells the officer to approve the escalation and refuse at the final vote, because the reason cannot be used there.
7. **The data export needs nothing** (Task 4.8): it reads the member's own events, and `claim.lapse_exception_decided` is on the claim's.
8. **The OpenAPI file did not change:** none of these contracts is published in it.

**✅ APPROVED by BigDev 2026-12-26, with one change (a dated line on `2026-12-26-654`) — the trustee page's own words** (`apps/admin/src/modules/lapse-exceptions/i18n-en.ts`; DL15: listed for BigDev). English, staff only. The main ones:

| Where | Words |
|---|---|
| Navigation, heading | "Lapsed memberships" · "Claims refused because the membership had lapsed" |
| Introduction | "One trustee decides each case and writes the reasons. An exception is possible only when the member died within 90 days of the lapse, and only for a reason the member could not control. Every trustee can see every decision." |
| Lists | "Waiting for a decision" · "Decided" · "The family has appealed." · "The family has already used its appeal. The claim waits for your decision." |
| Outcomes | "Allow an exception — the lapse no longer stops this claim" · "Refuse — the claim stays refused, and this is final" (after a spent appeal: "Refuse — the final vote can then refuse the claim") · "Send the membership check back — the dates may be wrong" |
| Why the member could not pay | "The member was in hospital" · "The member tried to pay and the payment failed" · "The Trust did not send the warning" · "Another reason the member could not control" |
| Questions | "Write your reasons" · "What proof did you see?" (hint: which papers, from whom, what they say; no phone number, no address) · "Did you ask the family?" "Yes, I asked them" / "I tried and could not reach them" |
| Confirmation | "I am not related to this family, and I had no part in this refusal." |
| Had a part | "You had a part in this claim: you decided it, recorded its membership check or filed its appeal. Another trustee must decide." |
| No number | "… Ask them another way: in person, by letter or through the helpline." (four openings, one per cause) |

**Task 8, one part is BigDev's:** the draft rulebook's §6.5 is a private file outside git; ⛔ edited here. `3.17a-D1`, `3.14a-D2` and 11b.17's F3 close at the landing, ⛔ now.

**Go-live, unchanged:** roster Row 59 leg (h) stays open (the appeal flow cleared by counsel, admin step-up codes delivered, a trustee's own account, calls to a nominee, Row 34). Nothing here turns a fee on.

### File List

**New:**
- `apps/admin/src/modules/lapse-exceptions/LapseCase.tsx`
- `apps/admin/src/modules/lapse-exceptions/LapseExceptionsPage.tsx`
- `apps/admin/src/modules/lapse-exceptions/i18n-en.ts`
- `apps/admin/src/modules/lapse-exceptions/index.ts`
- `apps/admin/tests/lapse-exceptions.test.tsx`
- `apps/api/src/modules/claims/appeal-flow-live.ts`
- `apps/api/src/modules/claims/claim-death-date.ts`
- `apps/api/src/modules/claims/claims.lapse-exception.handlers.ts`
- `apps/api/src/modules/claims/claims.lapse-exception.routes.ts`
- `apps/api/src/modules/claims/lapse-exception-crypto.ts`
- `apps/api/tests/integration/claims/lapse-exception-routes.spec.ts`
- `apps/api/tests/unit/lapse-guard-messages.test.ts`
- `packages/contracts/src/claims/lapse-exception.ts`
- `packages/contracts/tests/claims-lapse-exception.test.ts`
- `packages/domain/migrations/0257_claim-membership-check-lapse.sql`
- `packages/domain/migrations/0258_lapsed-before-death-reason.sql`
- `packages/domain/migrations/0259_lapsed-before-death-trustee-reason.sql`
- `packages/domain/migrations/0260_claim-lapse-exceptions.sql`
- `packages/domain/src/claim/lapse-claimant-read.ts`
- `packages/domain/src/claim/lapse-exception-persist.ts`
- `packages/domain/src/claim/lapse-exception-read.ts`
- `packages/domain/src/member/lapse-at-death.ts`
- `packages/domain/src/policies/claim-lapse-exception-rls.ts`
- `packages/domain/src/schema/claim_lapse_exceptions.ts`
- `packages/domain/tests/claim/lapse-case-outcomes.test.ts`
- `packages/domain/tests/integration/claim/lapse-exception-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/lapse-exception-people.spec.ts`
- `packages/domain/tests/integration/claim/lapse-exception.spec.ts`
- `packages/domain/tests/integration/member/lapse-at-death.spec.ts`
- `packages/domain/tests/integration/rls/claim-lapse-exception-policy-regression.spec.ts`

**Changed:**
- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/claim-appeal/AppealPage.tsx`
- `apps/admin/src/modules/claim-appeal/AppealStageControls.tsx`
- `apps/admin/src/modules/claim-appeal/i18n-en.ts`
- `apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx`
- `apps/admin/src/modules/claim-verification/SignalsPanel.tsx`
- `apps/admin/src/modules/claim-verification/i18n-en.ts`
- `apps/admin/src/modules/claim-verification/nominee-errors.ts`
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx`
- `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`
- `apps/admin/src/modules/r9-voting/R9CasePanel.tsx`
- `apps/admin/src/router.tsx`
- `apps/admin/src/routes/CorrectionQueueRoute.tsx`
- `apps/admin/src/routes/RootLayout.tsx`
- `apps/admin/src/routes/VerifierConsoleRoute.tsx`
- `apps/admin/tests/appeal-controls.test.tsx`
- `apps/admin/tests/correction-chase-forms.test.tsx`
- `apps/admin/tests/correction-closure.test.tsx`
- `apps/admin/tests/correction-queue.test.tsx`
- `apps/admin/tests/fee-bank-dates.test.tsx`
- `apps/admin/tests/membership-check.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/context.ts`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-closure.handlers.ts`
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`
- `apps/api/src/modules/claims/claims.membership-check.handlers.ts`
- `apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts`
- `apps/api/src/modules/claims/claims.r9-voting.handlers.ts`
- `apps/api/src/modules/claims/claims.verification-decision.handlers.ts`
- `apps/api/src/modules/claims/index.ts`
- `apps/api/src/modules/claims/membership-check-required-message.ts`
- `apps/api/src/modules/public-pages/handlers.ts`
- `apps/api/src/modules/public-pages/routes.ts`
- `apps/api/tests/integration/_nominee-name-check-fixture.ts`
- `apps/api/tests/integration/claims/_fee-bank-date-world.ts`
- `apps/api/tests/integration/claims/membership-check-bank-date-routes.spec.ts`
- `apps/api/tests/integration/claims/membership-check.spec.ts`
- `apps/api/tests/integration/public-pages/sahyog-vivran-memorial-photo.spec.ts`
- `apps/api/tests/integration/public-pages/sahyog-vivran.spec.ts`
- `apps/jobs/tests/claim-suspicion-notice-no-decision.test.ts`
- `apps/jobs/tests/claim-suspicion-staff-email-no-decision.test.ts`
- `apps/mobile/components/claim/AppealStatusCard.tsx`
- `apps/mobile/lib/appeal-status.ts`
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts`
- `apps/mobile/tests/unit/appeal-status.test.ts`
- `apps/public/src/lib/sahyog-vivran-render.ts`
- `apps/public/src/lib/sahyog-vivran.server.ts`
- `apps/public/src/lib/surface-fields.ts`
- `apps/public/src/pages/sahyog-vivran/[driveToken].astro`
- `apps/public/tests/a11y/routes.ts`
- `apps/public/tests/integration/public-pages/family-memorial-render.spec.ts`
- `apps/public/tests/integration/public-pages/scrape-test.spec.ts`
- `apps/public/tests/member-drive-detail-field-floor.test.ts`
- `apps/public/tests/sahyog-serves.test.ts`
- `apps/public/tests/sahyog-vivran-client.test.ts`
- `apps/public/tests/sahyog-vivran-copy.test.ts`
- `apps/public/tests/sahyog-vivran-render.test.ts`
- `docs/runbooks/personal-data-breach-response.md`
- `packages/contracts/public-pages/public-vs-private-matrix.yaml`
- `packages/contracts/src/claims/appeal.ts`
- `packages/contracts/src/claims/cycle-freeze.ts`
- `packages/contracts/src/claims/index.ts`
- `packages/contracts/src/claims/membership-check.ts`
- `packages/contracts/src/claims/nominee-name-check.ts`
- `packages/contracts/src/claims/verification-decision.ts`
- `packages/contracts/src/contributions/member-drive-detail.ts`
- `packages/contracts/src/public-pages/sahyog-vivran.ts`
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts`
- `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/contracts/tests/claims-suspicion-refusal.test.ts`
- `packages/contracts/tests/claims-verifier-decision.test.ts`
- `packages/contracts/tests/public-pages-sahyog-vivran.test.ts`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/appeal-persist.ts`
- `packages/domain/src/claim/appeal-read.ts`
- `packages/domain/src/claim/appeal.ts`
- `packages/domain/src/claim/correction-closure.ts`
- `packages/domain/src/claim/correction-queue-read.ts`
- `packages/domain/src/claim/death-report.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/events.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/membership-check-approval.ts`
- `packages/domain/src/claim/membership-check-persist.ts`
- `packages/domain/src/claim/membership-check-read.ts`
- `packages/domain/src/claim/r9-voting-persist.ts`
- `packages/domain/src/claim/state-trustee-decision-persist.ts`
- `packages/domain/src/claim/state-trustee-decision.ts`
- `packages/domain/src/claim/state.ts`
- `packages/domain/src/claim/verifier-decision-persist.ts`
- `packages/domain/src/claim/verifier-decision.ts`
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/member/anonymize.ts`
- `packages/domain/src/member/index.ts`
- `packages/domain/src/member/renewal-grace.ts`
- `packages/domain/src/member/renewal-scheduler.ts`
- `packages/domain/src/policies/index.ts`
- `packages/domain/src/pool/index.ts`
- `packages/domain/src/pool/sahyog-vivran-read.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/claim_membership_checks.ts`
- `packages/domain/src/schema/index.ts`
- `packages/domain/tests/claim/dpdpa-consent-events.test.ts`
- `packages/domain/tests/claim/membership-check-bank-date-gate.test.ts`
- `packages/domain/tests/claim/membership-checked-event.test.ts`
- `packages/domain/tests/claim/nominee-name-check-events.test.ts`
- `packages/domain/tests/claim/nominee-name-no-comparison-fence.test.ts`
- `packages/domain/tests/claim/verifier-decision.test.ts`
- `packages/domain/tests/integration/_helpers.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-approval.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-joining-token.spec.ts`
- `packages/domain/tests/integration/rls/claim-fee-bank-date-policy-regression.spec.ts`
- `packages/domain/tests/integration/rls/claim-membership-check-policy-regression.spec.ts`
- `packages/domain/tests/member/rtbf-anonymize.test.ts`
- `packages/domain/tests/pool/sahyog-vivran-read.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/events/src/registry.ts`
- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/en/sahyog-vivran.json`
- `packages/i18n/locales/hi/claim.json`
- `packages/i18n/locales/hi/sahyog-vivran.json`
- `packages/logger/src/censor-keys.ts`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`

**Records:** this story file, `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/planning-artifacts/architecture.md`, `_bmad-output/planning-artifacts/epics.md`, `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`, `docs/appeal-procedural-fairness/README.md`, `docs/launch-gate-inventory/inventory-roster.md`, `friction-budget.md`.

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-27 | v2.9 | **LANDED on `main`** (PR #427, `488072619..80d48f44c`, fast-forward, 49 commits, SHAs unchanged, `scripts/land.sh 427`; `ci.yml` on the PR tip run `51994712547`, 52/52; `main`'s own run for the landed tip run `51996405605`, 52/52 on its first attempt (`code-escrow-mirror` red as on earlier landings: its secret is unset)). Row `done`. Merged is not live: no Pariwar's fee is required. `3.14a-D2` and 11b.17's F3 closed; `3.17a-D1` stays open for `6-39d`. The draft rulebook's §6.5 is still BigDev's. |
| 2026-12-27 | v2.8 | BigDev: a lapse standing after a won appeal reads as "being looked at" too; the three staff phrases approved (`2026-12-27-672`). Review complete; row stays `review` until it lands. |
| 2026-12-26 | v2.7 | Code review, chunk 3 of 3 (the public page): eight patches. All three chunks reviewed. |
| 2026-12-26 | v2.6 | Code review, chunk 2 of 3 (API, admin, mobile): fifteen patches, two decisions (`2026-12-26-669`). Chunk 3 not reviewed; row stays `review`. |
| 2026-12-26 | v2.5 | Code review, chunk 1 of 3 (domain): ten patches, one decision (`2026-12-26-665`). Chunks 2 and 3 not reviewed; row stays `review`. |
| 2026-12-26 | v2.4 | `6.39c-D3` is owned by the new row `6-41` (`2026-12-26-664`, committed alone); its Panel note is written, ⛔ sent. ⛔ Code. |
| 2026-12-26 | v2.3 | REBASED onto `7afcfc473` (11b.23); one of its tests follows AC13. `6.39c-D5` joins row `6-16a` (a dated line on `-662`). Row stays `review`. |
| 2026-12-26 | v2.2 | `6.39c-D7` is owned by the new row `6-16a` (`2026-12-26-662`, committed alone). ⛔ Code. |
| 2026-12-26 | v2.1 | BigDev approved the trustee page's words with one change ("Ask them another way: …"); changed in the code, seen by tests only. `6.39c-D7` made exact. |
| 2026-12-26 | v2.0 | BUILT (`bmad-dev-story 6.39c`), row `review`. Rebased onto `305baea30` first. Migrations `0257`–`0260`; key `claim.decide_lapse_exception` (catalog 80); AC13 in its own commit. 56 mutants RED. Browser pass (headless Chromium) and emulator pass (Hindi and English) done. Two older faults found and deferred (`6.39c-D7`, `-D8`). The trustee page's own words wait for BigDev. ⛔ Reviewed, ⛔ pushed. |
| 2026-12-26 | v1.6 | Task 0.4 done: row `6-39d` minted for Q6 A (`2026-12-26-657`, committed alone); roster Row 59 leg (h) made exact, leg (i) added; `3.17a-D1` and `3.14a-D2` marked in progress. |
| 2026-12-26 | v1.5 | THE PANEL RULED (`2026-12-26-656`, DR + KB, committed alone): all as suggested except W2, which is A, the existing words. AC9, Tasks 5.5 and 5.6 and the tests follow; the two W2 drafts are not used. Q6 A needs its own row (BigDev's). ⛔ Open Panel question left. |
| 2026-12-26 | v1.4 | The Panel note SENT (BigDev: *"note sent"*; channel and time not recorded). ⛔ Ruled yet. |
| 2026-12-26 | v1.3 | BigDev: an approved claim must look the same whatever way it was approved (`2026-12-26-655`, committed alone). Q5 rewritten for every claim, in the note (still ⛔ sent) and here; AC13 and Task 5.6 added: the appeal leaves the public page. Not reviewed by a second reader. |
| 2026-12-26 | v1.2 | Task 0.2 done: DL1–DL15, S1–S18 and the Policy sentence decided as proposed (`2026-12-26-654`, committed alone). Task 0.3: the Panel note written, not sent. Task 0.4 still open. |
| 2026-12-26 | v1.1 | Validated (`bmad-create-story validate 6.39c`; four read-only verifiers; BigDev: *"all"*). Six critical findings fixed: a final-vote refusal could never be voted on again (F14, Task 3.6); `check_again` left no record and nobody was told (DL8, DL8a, 4.9); a lapsed claim refused by R9 or as `other` never reached a trustee (DL6, DL7); one key for "a decision exists" (DL5); nobody asked the family (DL10a); W1 B was untrue after 90 days (AC9). BigDev's choices: D1 A (R9 and `other` go to the trustee), D2 A (over 90 days with a spent appeal: no trustee needed), D3 A (the trustee asks the family), D4 A (a renewal paid before the death goes to the Panel, Q6). Q1 (c), Q3 (c), Q3 (d), Q6, S14–S18 and the W2 words are new. The rewrite was then reviewed once by a fresh reader: 3 high, 6 medium, 5 low, all of them fixed here (the general reason `standing_not_met`; a forced "no" over 90 days; a nominee's phone number, Row 34; DL9a). That last pass was not itself reviewed. |
| 2026-12-26 | v1.0 | Created by `bmad-create-story 6.39c`. DL1–DL15 and S1–S13 proposed; one Panel note planned (W1, W2, Q1–Q5). |
