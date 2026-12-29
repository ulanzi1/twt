---
baseline_commit: d13a64aab
---
# Story 6.39d: A Renewal Paid Before the Death but Entered After It Is Judged by the Bank's Date

Status: done

<!-- v1.0 — 2026-12-29 by bmad-create-story, in worktree `.claude/worktrees/6-39d-bank-date-for-a-renewal`, branch
`story/6-39d-bank-date-for-a-renewal-entered-after-the-death` (it tracks origin/main: push with an explicit refspec), on `origin/main` `3dc7b5ffe`.
Read from the code; no test suite was run. One small script was run (F4).
v1.1 — VALIDATED 2026-12-29 against `origin/main` `f0a37611a` (rebased the same day onto `d13a64aab`, after row `7-24` landed: identical changes, one ledger conflict). 12 findings, all applied (BigDev, "yes"). ⛔ Test suite run.

NUMBERS (re-read at v1.1, 2026-12-29, over every local and remote branch and worktree — RE-READ before every commit; the later lander renumbers):
  · Decisions: this story's are `-718` and `-719` (on this branch) => next >= `2026-12-29-720`.
  · Migrations: `main` ends at `0266` (`0264` is held by the open branch of row `7-21`) => next >= `0267`. The journal `when` must be later than 0266's (1798286940000) and than 7-21's, if that lands first.
  · Permission catalog: 82 / 120 keys on `main`; 7-21's branch also says 82, so re-read after it lands. DL7 A adds ONE key and one bump.
  · `CLAIM_EVENT_TYPES`: 47, unchanged. Erasure pins: unchanged. Roster: no new row (it builds Row 59 leg (i)).
  · Ledger: `z` is row 6-41's, on its branch. This file's creation is `2026-12-29b`; its validation `2026-12-29aa`.

Glyph: `⛔` NEGATES the words after it (repo convention). Cite `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` and the roster by id / item /
row key, never by line number. Re-locate code by function. -->

## Story

As **a family whose member paid the yearly fee in time, and the Trust's finance officer**,
I want **the date the money reached the Trust's bank to count, even when the payment was entered in the app only after the death**,
so that **nobody who paid in time is treated as lapsed.**

**In short.** Story 6.39c holds a claim when the membership had lapsed before the death. It reads the date a payment was ENTERED. A member who paid by bank in March and whose
family typed the payment number in May, after the death, still looks lapsed. Story 6.39a solved the same problem for the joining fee: the finance officer finds the payment on the Trust's
bank statement and records the date the money arrived. This story lets that same act work for a renewal, and makes the lapse check use it.

**Why it matters now.** Nobody can lapse until a Pariwar's fee is made required. This row holds the FIRST such flip in any Pariwar (roster Row 59 leg (i)).

## The rulings (quote them, do not paraphrase)

| Source | Words as put | Status |
|---|---|---|
| ⭐ `2026-12-26-656` item 12 (Q6 A) | *"**The same as for the joining fee:** the finance officer confirms the bank's date, and the member counts as paid."* Changes for a person: *"A family is helped when the bank shows the member paid in time."* | Trustee-ratified |
| `-656` item 2 (Q1 (b) B) | A payment on the day of death *"counts as paid after the death."* | Trustee-ratified |
| `-656` item 6 (Q3 (b) A) | A new claim after a trustee's no, same death and same lapse: *"**The first answer stands.**"* ⚠ Cost, accepted: *"New proof cannot change it."* | Trustee-ratified; **NARROWED by `-719` item 1**: the bank's date counts even after a no, when it covers the day of death |
| ⭐ `2026-12-29-719` | Q1 A *"The bank's date counts."* Q2 A *"Count from when the paid time ran out"*. Q3 A *"One late payment can count for a claim."* | Trustee-ratified; DL2, DL3, AC1, AC7 |
| `2026-11-27-511` (the joining fee) | Q1 B: also once an appeal sends the claim back. Q2 A: *"Only a statement line carrying the same reference counts"*. Q3 A: the day of death counts as after. Q4 A: *"One finance officer's record is enough"* | Trustee-ratified for the joining fee. That they come with "the same as" is OUR reading (`-656`, "Not covered"); DL1 |
| `2026-12-25-644` F1 A | *"paying before the death restores the member"*; *"a member who dies during the 90 days is still covered"* | Trustee-ratified |
| `2026-12-13-588` Q2 A, Q3 A | What a payment buys: the next year not yet paid; after a lapse, the rest of the year it falls in | Trustee-ratified; one function, `foldPaidThrough` |
| `2026-12-25-642` item 7 (5) | *"Paying the missed ₹110 after the death changes nothing."* | Trustee-ratified |
| `2026-12-23-620` option A | The three fee cards leave Home from the day a claim is filed | Trustee-ratified; **so after filing the app has no way to enter a payment (F2)** |
| `2026-12-26-657` | This row, before the first fee-required flip | author-commit |

## Policy meaning (AI-10-1)

This story CHANGES a condition that gates a family's access to a benefit, the drive. It lets more families through; it refuses nobody new. In the member's terms:

> **"If you paid your yearly fee before the day you died, but it was entered in the app only on that day or later, the Trust's finance officer can look at the Trust's own bank
> statement. If it shows your payment, under the same payment number, arrived on a day before you died, you count as paid for the year it pays for and the three months after it,
> and your family is helped as usual, however long ago the app had recorded a lapse. If that time had already run out before you died, the 90 days in which a trustee may make an exception are counted from when it ran out,
> not from the earlier lapse the app recorded."**

**Checked against the Niyamavali (a rulebook, not ratified) on 2026-12-29, from its clauses as recorded on `-654`:** AGREES with §2.3 (renewal on payment). The conflict with §2.5 (a 12-month rejoin lock) is the one already recorded on `-589`, `-641`
and `-644`; nothing here changes it. BigDev confirms the sentence at Task 0.2.

## What is true today (traced on `3dc7b5ffe`)

- **F1 — nothing server-side stops a renewal after a death.** `renewConfirm` and the joining Confirm (`apps/api/src/modules/vyawastha-shulk/handlers.ts`) accept one from the member's own session, store a payment row stamped NOW, and return the member to `active`.
- **F2 — but once a claim is filed, the app shows no button for it** (`-620`; `useFeeCardsGate`). No staff screen can enter a payment either. So a family that files first, or files by the helpline, and only then learns of the lapse, **cannot enter the payment at all**. Without a way in, `-656` item 12
  helps only families that typed the number BEFORE filing. DL7.
- **F3 — a lapse tells us which payments are the late ones, without the date of death.** If the check says lapsed, no payment lies between the lapse and the day of death (one would have restored the member, `paymentOutranksLapse`). So every payment row
  with `paid_at` later than the `member.grace_expired` the check names was entered on the day of death or after. The finance officer's path never needs the date of death (6.39a N2 holds).
- **F4 — 6.39c's one-line test is WRONG for a back-dated payment.** `paymentOutranksLapse` answers "paid since the grace began, or paid through a date still ahead". It is right for the nightly job, which runs every night; asked once about a past date it fails both ways. Run on
  the real `foldPaidThrough`, anniversary 10 January, first year ending 10 January 2025:

  | Money arrived | Died | That test says | Right answer |
  |---|---|---|---|
  | 5 Jan 2025 (before the year ended) | 20 Feb 2026, in the NEXT grace | lapsed | **covered** (`-644`: the 90 days are covered) |
  | 1 Feb 2025 | 1 Jul 2026, 17 months later | covered | **lapsed** (it paid to 10 Jan 2026, and the three months ended on 11 April), but only **80 days** after 12 April 2026: a trustee may still look at it (DL2) |

  So DL2 uses the year the payment buys, plus its grace.
- **F5 — a Submit-joiner's check may not carry a bank record.** Migration `0220`'s CHECK forbids `fee_bank_date_id` when `fee_date_source = 'submitted'`. While the fee is optional EVERYONE joins that way (3.17), so they are the members who will lapse after a flip. The CHECK must change.
- **F6 — a bank record that names another payment holds the claim for good.** `considerableFeeBankDate` ignores a record that does not name the joining payment; the check then stores NULL, and the gate answers `bank_date_recorded` for ever. A renewal's record put in the same table without DL4 would strand every claim it was meant to help.
- **F7 — the finance officer's list INNER JOINs the check's joining payment** ("LOAD-BEARING", `fee-bank-date-read.ts`), so a Submit-joiner can never appear on it.
- **F8 — the wait line names the joining fee** (`bank_date_recorded`: *"The finance officer recorded the bank's date for the joining fee — check again."*). Untrue for a renewal. It stands in four places (three admin maps, one API file).
- **F9 — a member who paid is not always `lapsed-unpaid` today:** entering the payment returned them to `active`. The check does not care (it reads the state on the day of death), but the staff validity panel shows them as valid.
- **F10 — the trustee's `check_again` already reaches this case, over 90 days too** (DL8 of 6.39c: "either lapsed value"). The claim goes to `reversed`, inside the review window, so the finance officer can act. ⚠ But the District Admin's queue line says only *"the dates may be wrong"*, and any new
  check ends the wait: recorded before the finance officer has looked, it says lapsed again, and in that second round a trustee can no longer send it back.
- **F11 — a payment number is 12 digits, or 16 (NEFT) or 22 letters and digits.** Row `7-24` LANDED (PR #439, `d13a64aab`): ONE schema, `PaymentNumber` (`contracts/src/payments/payment-number.ts`), gives back the saved form (capitals; `0000` + 12 digits becomes the 12). The finance officer's bank date already uses it
  (`contracts/src/claims/fee-bank-date.ts`). This story uses it too, ⛔ a pattern of its own. Rows saved before 7-24 may hold small letters.
- **F12 — admin step-up codes are not delivered in production** (deferral R4). The finance officer's act needs one. Row 59 leg (h) already holds the flip on it.

## Build decisions — ANSWERED (`2026-12-29-718`, BigDev: "all A, words ok, sentence ok")

- **DL1 — "the same as for the joining fee" means `-511`'s four edges.** The same payment number only; a bank date ON the day of death counts as after; one finance officer's record is enough; it works again once an appeal, or a trustee's "check again", sends the claim back. *A MATCH with `-656` item 12, so no new Panel question; it is a "told" line in the note.*
- **DL2 — the rule: the payment buys what it would have bought.** In `readLapseAtDeath`, after the recorded answer is `lapsed`, and only for a bank date BEFORE the day of death: fold the member's payments as of the day of death PLUS this one, placed at the last millisecond of the bank's IST day. Let P be
  the paid-through date. **Not lapsed iff the death is on or before the day after P + 91 days** (`effectiveGraceEnd` with no recorded end; the job runs at 3 in the morning, so it normally writes the lapse the day after the grace ends, and a death on the day of the lapse is helped, `-656` item 1; for a year that ends between midnight and 3 this gives one day more than the job would). No membership year yet (P is null: identity never confirmed) ⇒ not lapsed iff the money arrived after
  the latest `member.grace_entered` before the death. ⛔ `paymentOutranksLapse` here (F4). ⛔ Change it for its two existing users.
  - *Last millisecond, not the first:* on an anniversary day the first instant would buy the year just ending. The later one never gives the member less.
  - ⭐ *When the payment does not reach the day of death* (BigDev, 2026-12-29: option A), the member is lapsed, but **the 90 days count from the LATER of the recorded lapse and the day after P + 91 days** (the day the app would have recorded, had the payment been entered in time). So `lapsedOn`, the days and
    `within90Days` move together; the KEY stays the recorded `member.grace_expired` (⛔ a second key: one trustee decision per lapse). *Why:* "the member counts as paid" (`-656` item 12); judged from the old lapse, a family whose member died 80 days after the paid time ran out would be told no exception is possible.
    A `refused` made on a check that said "over 90 days" does not count (`countedLapseDecisionsSql`, as built), so a trustee can then look once. A bank date ON the day of death or later moves nothing. *Our reading of the Panel's limit 4 ("within 90 days of the lapse"): RULED so, `-719` item 2.*
  - *One payment per claim.* A member who paid TWO years ahead, neither entered, and needs both to reach the day of death stays lapsed. Rare, but it departs from `-588` Q2 A (*"paid up two years ahead; never a lost payment"*): RULED so, `-719` item 3; deferred item `6.39d-D1` (Task 9).
- **DL3 — one table, two kinds.** `claim_fee_bank_dates` gains `payment_kind` (`joining` | `renewal`, existing rows `joining`) and `grace_expired_event_id` (set exactly for a renewal: the lapse it answers). One live record per claim stays: for one date of death a claim can need only one of the two (a joining
  fee entered after the death means they were never a member long enough to lapse). ⛔ A second table: the gate would need a second token and a fourth read.
- **DL4 — the check always carries the live record's id.** Whether or not the record changes the answer, so the gate's token matches (F6). The joining half USES it only when it names the joining payment, as today; the lapse half only when its kind is `renewal`. A `joining` record naming another payment stays ignored (a raw write; fail closed, unchanged).
- **DL5 — the check says which date the lapse half rests on.** New nullable `lapse_date_source` (`recorded` | `bank`). `bank` = the bank's date lifted the lapse OR moved its day (DL2) ⇒ an outcome and a record id; a record that changes nothing ⇒ `recorded`. NULL = a check from before this story; it needs no re-check.
- **DL6 — which payments the finance officer may match.** All the deceased's payment rows entered after the lapse (F3), so a family's second try with the right number works. The typed number must equal one of them (6.39a's `isSameStatementReference`). ⛔ The date of death on this path.
- **DL7 — how a payment gets in after the claim is filed.** ⭐ **A (recommended): staff write down the number the family gives.** The District Admin on the membership check, or the trustee on their case page, while the lapse holds the claim. It creates an ordinary payment row and the ordinary member event, exactly as the app does. It proves
  nothing by itself: the finance officer must still find that number on the statement, and may not be the same person. *Cost: one new permission key, one small form in two places.* **B: nothing new.** Only a payment entered in the app before filing can be confirmed. *Cost: a family that files first, or by phone, gets nothing from the
  Panel's answer, though the member paid.* B narrows `-656` item 12, so choosing it is the Panel's; A is only how the words reach the app, so it is yours.
- **DL8 — nobody is made to look at the bank first,** as for the joining fee (6.39a told line 4). The District Admin and the trustee read a line saying a fee was entered after the lapse and who can check it (T6, T9). *Cost: a claim can still be refused before the finance officer looks; the family then uses its appeal. A hard stop would let any made-up number block a claim.*
- **DL9 — who.** `claim.record_fee_bank_date` as today (finance officer, fresh step-up). NEW key `claim.enter_renewal_reference` for the District Admin and the trustee panel; ⛔ the finance officer. No step-up: alone it changes no claim. The person who entered the number may not record its bank date (`same_person`; it matters only for a Super Admin or someone with two roles).
  *Whose rules apply is decided by the claim's state, on the server:* **in the review window** the key at the deceased's district is enough (entering a number decides nothing); **while the family's appeal waits for a trustee** (`appeal_stage_1`, way `appeal`) the actor must also hold the office, have had no part
  (`lapseCaseViewerStanding` = `may_decide`) and the appeal flow must be live, so a District Admin is refused there. In any other state: `not_held`.
- **DL10 — staff words**, English only, APPROVED word for word (`-718` item 4):

  | | Where | Words |
  |---|---|---|
  | T1 | Finance page, menu and empty list | Fee bank dates · No claim is held on a fee. |
  | T2 | Finance page, heading | Fees to check against the bank statement |
  | T3 | Finance page, new section | **Yearly fees entered after the membership had lapsed** — These claims are held because the app shows the membership had lapsed before the death. A yearly fee was entered later. If the Trust's bank statement shows the money arrived earlier than it was entered, record the date it arrived. |
  | T4 | All four gate lines (F8) | The finance officer recorded the bank's date for a fee — check again. |
  | T5 | Check, the bank's date decides | Membership: not lapsed on the day of death. The app recorded a lapse on {lapsed}, but the Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}). |
  | T5a | Check, it does not help | The Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}). The lapse still stands: the money came on or after the day of death. |
  | T5b | Check and trustee page, the paid time ran out before the death | The Trust's bank statement shows the yearly fee arrived on {date} (recorded by {name}). The year it paid for, and the three months after it, ended before the death. The 90 days for an exception are counted from {lapsed}. |
  | T6 | Check, a fee was entered, no bank date yet, and no recorded check says lapsed | A yearly fee was entered on {date}, after the lapse. Record this check. Then ask the finance officer to look for it on the Trust's bank statement before anyone refuses the claim. |
  | T6a | The same, when the recorded check already says lapsed (a second round) | A yearly fee was entered on {date}, after the lapse. Ask the finance officer to look for it on the Trust's bank statement first. Record this check again only after they have looked. |
  | T7 | Check and trustee page, the form | If the family says the yearly fee was paid before the death, enter the payment reference they give. · Payment reference from the family · Save the reference |
  | T8 | After saving, claim in the review window | Saved. The finance officer can now look for it on the Trust's bank statement. |
  | T8a | After saving, the family's appeal still waits | Saved. Now send the membership check back, so that the finance officer can look for it on the Trust's bank statement. |
  | T9 | Trustee page, the family's appeal waits (way `appeal`) | A yearly fee was entered on {date}, after the lapse. If the family says it was paid before the death, send the membership check back. The finance officer can then look for it on the Trust's bank statement. |
  | T9a | Trustee page, the appeal is already used (way `after_appeal`: the check cannot be sent back) | A yearly fee was entered on {date}, after the lapse. If the family says it was paid before the death, ask the finance officer to look for it on the Trust's bank statement before you decide. |
  | T10 | The form's refusals | This payment reference is already on record for another member. Check it with the family. · This claim is no longer held on a lapse. Reload the page. · This payment reference was already entered for this member on {date}, before the lapse, so it is already counted. Check the reference with the family. · This form was already used for another reference. Reload the page and enter it again. · A payment reference is 12 digits, or 16 or 22 letters and digits. |
  | T11 | Finance, refusals | This claim is not held on a fee. · You entered this payment reference, so another person must record the bank's date. |
  | T12 | District Admin's queue, added to the "check again" line when a fee was entered | A yearly fee was entered after the lapse. Ask the finance officer to look for it on the Trust's bank statement before you record the check. |

  *When each line shows.* T5a or T5b is chosen by the bank date against the day of death (on it or later ⇒ T5a; before it ⇒ T5b), ⛔ by `lapse_date_source`: a payment that ran out before the recorded lapse is `recorded` and still T5b. T6 / T6a only while the server's `lapse_blocks_approval` is true and no renewal bank date is recorded; they REPLACE today's note `lapseNote` ("… can refuse it with the reason …"), which comes back once a bank date was considered (6.39a's rule for the joining fee). T6a and T12 say the same thing on purpose: **Changed by `2026-12-29-720` (review, 2026-12-29):** T6 / T6a, T9 / T9a and T12 show while a yearly fee entered after the lapse has not been looked at — no live yearly-fee record answers that lapse and was made after it — also when a bank date is already recorded. ⛔ *"and no renewal bank date is recorded"*. The *"no bank date yet"* in the T6 row reads the same way.
  in the second round a check recorded too early cannot be sent back again (F10).

- **DL11 — ⛔ in this story:** family-facing words; the public page; any write to `members.state` of its own (the ordinary payment event returns the member to `active`, as the app's does, F9); the back-prove (`vyawastha-shulk-back-prove.ts` never reads a staff record, `-601`); correcting a wrong number already on record (`deferred-work.md`, the corrected-UTR item: a second entry now covers a renewal, not a joining fee); anything about 16-character numbers (built by row `7-24`).

## The three Panel questions — RULED: A, A, A (`2026-12-29-719`)

**RULED 2026-12-29 (`2026-12-29-719`, Trustee-ratified, DR + KB): PQ1 A, PQ2 A, PQ3 A**, all as suggested and as built; ⛔ Task changes. `-656` item 6 and `-588` item 2 are narrowed by name. The questions below are kept as they were put; the B sides are ⛔ built. ⚠ A trustee's "no" still counts where the bank's payment does not reach the day of death.
**The note:** `trustee-panel-routing-note-2026-12-29-6-39d-a-yearly-fee-entered-after-the-death.md` (sent from `3aef00222`). Row 59 leg (i) still holds the first fee-required flip until this story lands with the code reflecting the three answers.

**PQ1 — A trustee said no. Later the bank's statement shows the member had paid before the death.** (The family files again for the same death, or the same claim is still open.)

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The bank's date counts.** The trustee was asked why the member did not pay; the bank shows they did. | A family whose member paid in time is helped, even after a no. | On 26 December you said a trustee's answer stands and *"new proof cannot change it"*. This is one exception, and it rests on one finance officer's record. |
| **B** | **The first answer stands.** | One death, one lapse, one answer, always. | A family is refused although the member paid in time, against your words *"the member counts as paid"*. |

**Our reading: A. Built: A** (no code: once the check says not lapsed, the gate asks for no trustee decision). B would need a guard first.

**PQ2 — From which day do the 90 days for an exception run, when the bank shows a payment whose paid time ran out before the death?** **A** (our reading, built): the later of the recorded lapse and the day after the paid time ran out (DL2). **B:** the recorded lapse only.

**PQ3 — May two late payments count for one claim?** **A** (our suggestion, built): one. Cost: a payment is lost for a member who paid two years ahead, against `-588` Q2 A. **B:** every late payment the bank shows. If ruled B: DL3's one live record per claim, the gate's one token (DL4) and the finance page all change: stop and re-plan Tasks 2 to 4 before going on.

**Told, not asked:** DL1's four edges; staff may write down the number the family gives, and a different person checks it against the statement; nobody is made to look at the bank before refusing.

## Acceptance Criteria

**AC1 — the bank's date can lift a lapse.** With a live `renewal` record whose date is before the day of death, `readLapseAtDeath` answers by DL2. In particular:
- paid in the grace, or after the lapse, or before the year ended; died inside the year it buys → not lapsed;
- the two rows of F4's table; the last covered day → not lapsed, the next day → lapsed;
- the paid time ran out before the death → lapsed, `lapsedOn` = the later of the recorded lapse and the day after P + 91 days, the days and the 90-day answer counted from it, the same `graceExpiredEventId`. Two worked cases: F4's second row (12 April 2026, 80 days, within 90); joined free with the year from 10 January 2025, recorded lapse
  31 January 2026, money on 5 January 2026, died 5 May 2026 → 12 April 2026, 23 days (⛔ 94, over 90);
- a bank date ON the day of death, or later → lapsed, the recorded lapse and its days unchanged;
- a member who joined without paying and never paid before → the same rule, from their anniversary;
- no membership year yet → by the grace rule of DL2;
- a member lapsed for years → not lapsed if the payment covers the death: ⛔ any 90-day limit;
- called without a record → exactly today's answer, for every case in `lapse-at-death.spec.ts`.

**AC2 — the finance officer sees and records it.** The page gains T3's section: claims in the review window whose live check says lapsed, with no allowed exception, and at least one payment entered after that lapse. Each row: district, the date entered, the amount, the last four of the number, and the last four of any earlier such entries.
⛔ A name, the date of death, the lapse date, or the outcome. The claim appears whether the member joined by paying or by Submit. A claim with no such payment is not listed. The record is accepted when the typed number equals one of those payments; every other bound of 6.39a holds (not in the future, not before the member joined, a reason, a note, a fresh step-up, both tokens).
A recorded one moves to the "already recorded" section once its check passes, and can be corrected there, for a Submit-joiner too.

**AC3 — the claim then waits, and the new check uses it.** After the record the gate answers `bank_date_recorded` (T4) and `lapsed_before_death` is refused as a reason. The District Admin's next check shows T5, T5a or T5b, stores `lapse_outcome`, `lapse_date_source` and the record's id, and the gate goes on to the next half. The person who recorded the date cannot record that check (today's rule, now for both kinds). When the bank's date moved the lapse to within 90 days, the trustee's list and page show the claim by the existing rules, with the same day and number of days as the check.

**AC4 — nothing strands.** For every live record, of either kind, a new check clears `bank_date_recorded`, whatever its answer, including after the certificate is corrected so that the lapse no longer applies.

**AC5 — staff can enter the number the family gives** (DL7 A). Allowed while the live check says lapsed with no allowed exception, in the review window or while the appeal waits for a trustee. It stores one payment row and one member event together, or neither. The same request again (same `request_id`, claim and number) answers with the first result; the same `request_id` with another claim or number is refused (`id_conflict`), ⛔ "saved". Who may do it: DL9, by the claim's state.
A number already on record for this member: entered AFTER the lapse (DL6's list) → "saved", without a second row; entered BEFORE it → refused with its date (`already_counted`), because the finance officer could never find it on the list. For another member, T10. It changes no claim, check, appeal or gate answer.

**AC6 — the whole way round works.** Through the real routes: lapsed check → denied → appeal → trustee enters the number and sends the check back → finance officer records the date → new check, not lapsed → freeze → final vote → monthly commit → `approved`. Once with a death within 90 days, once over 90 days, once for a Submit-joiner.

**AC7 — PQ1's side.** A counted `refused` for the lapse does not hold a claim whose current check says not lapsed by the bank's date, on a new claim and on the same one. An `allowed` one is not needed and does no harm.

**AC8 — nothing else moves.** The joining-fee path gives the same answers as before on every existing test. ⛔ Date, payment number or note in a CLAIM event, a log line, an audit line (last four only) or an error. The one place the number is written, beside the payment row, is the member event of Task 5.2, whose schema requires it, exactly as the app writes it today. Unchanged: the claim door, the nightly job, the family's words, the validity payload, the back-prove.

## Tasks / Subtasks

- [x] **Task 0 — decisions first (before any code)**
  - [x] 0.1 (Row `7-24` landed and the branch was rebased onto `d13a64aab`, 2026-12-29.) At dev start: `git fetch origin`; rebase; `pnpm install`; re-read every number in the header.
  - [x] 0.2 (DONE 2026-12-29: `2026-12-29-718`, committed alone.) BigDev answers DL1–DL11, approves T1–T12 and the five lettered lines (T5b, T6a, T8a, T9a new at v1.1, T5a shorter) word for word, and confirms the Policy sentence (longer at v1.1). One author-commit, committed ALONE.
  - [x] 0.3 (WRITTEN `3aef00222` and SENT by BigDev, 2026-12-29, recorded `00215382a`; RULED the same day, `-719`) Write the Panel note from `trustee-panel-routing-note-TEMPLATE.md` (PQ1 and the told lines, the 90 days of DL2 among them; evidence last). Commit; BigDev sends. If DL7 is answered B, add it as a second question.
  - [x] 0.4 (DONE 2026-12-29.) Dated line on roster Row 59 leg (i): it also waits for PQ1, PQ2 and PQ3 ruled and reflected in code, ⛔ F11 (row `7-24` has landed).
- [x] **Task 1 — the rule (AC1; DL2)**
  - [x] 1.1 `member/lapse-at-death.ts`: an optional last argument `bankPayment: { receiptId, bankCreditDate } | null`. Both kinds of `LapseAtDeath` gain an optional `bank: { recordedLapsedOn }`, set exactly when the bank's date lifted the lapse or moved its day. Use `readMembershipYearInputs(…, bound − 1 ms)` + `deriveMembershipYear`: ⛔ a second fold, ⛔ a second reader. Drop a row with the same id before adding (defence).
        The latest grace start comes from the events already read. Amend the header's *"⛔ A lapse date worked out from the paid-through date"*: still true without a bank record; with one, DL2's later day. Rewrite the header's *"the answer for one date of death never changes"*: it now holds for one date of death AND one bank record; the check carries both tokens.
  - [x] 1.2 A pure `bankPaymentCoversDeath({ paidThrough, paidAt, latestGraceEnteredAt, deathDate })` in `member/renewal-grace.ts`, beside `effectiveGraceEnd`, with a unit table (F4's rows, the last day and the next, the null year), and the day a lapse moves to (DL2). Leave `paymentOutranksLapse` and `paidSinceGraceSql` alone.
- [x] **Task 2 — storage (DL3–DL5)**
  - [x] 2.1 One migration, by hand, ⛔ `db:generate`. On `claim_fee_bank_dates`: `payment_kind text NOT NULL DEFAULT 'joining'` with its CHECK; `grace_expired_event_id uuid` (no FK to `events_log`, the `0257` precedent); CHECK `(payment_kind = 'renewal') = (grace_expired_event_id IS NOT NULL)`; REPLACE `claim_fee_bank_dates_reject_mutation()` from **`0219`'s body** plus two lines.
        On `claim_membership_checks`: `lapse_date_source text` with its CHECK; CHECK that `'bank'` needs a `lapse_outcome` and a record id, written so a NULL cannot pass it (`COALESCE(…, false)`); REPLACE `claim_membership_checks_reject_mutation()` from **`0257`'s body** plus one line; DROP and re-ADD `claim_membership_checks_fee_submitted_coherence_check` with its third
        part as `fee_date_source <> 'submitted' OR fee_bank_date_id IS NULL OR lapse_date_source IS NOT NULL` (F5). Re-check that no later migration replaced either function.
  - [x] 2.2 Schema tuples, contracts mirrors, lockstep tests.
- [x] **Task 3 — the finance officer (AC2; DL6, DL9)**
  - [x] 3.1 `fee-bank-date-read.ts`: `readPaymentsEnteredAfterLapse(db, pariwarId, memberId, graceExpiredEventId)` — the event looked up on THIS member's stream, rows with `paid_at` later, newest first, clamped. The one definition of DL6; the writer, the list, the preview, the trustee's page and the queue line all use it (or its SQL fragment).
  - [x] 3.2 A third list section `held_renewals`, capped on its own, from the live check's `lapse_outcome` and `lapseDecisionExistsSql(…, 'allowed')` (⛔ a second definition of an allowed exception). ⛔ Reuse `readSection`'s INNER JOIN on the check's payment (F7). The `recorded` section must join the RECORD's own payment, and count a claim as passing only when neither its fee nor its lapse blocks. Keep the "one claim, one row" rule across all three.
  - [x] 3.3 `recordFeeBankDate`: step (3) picks the kind — the fee blocks ⇒ joining; else the lapse holds ⇒ renewal; else a live record ⇒ its own kind and, for a renewal, ITS `grace_expired_event_id` (the check names no lapse once it passes). Step (4) reads the candidates for that kind (a renewal with none: `reference_mismatch`). The Submit refusal (`no_fee_receipt`) stays for the joining kind only. Compare numbers in TypeScript, ⛔ as a query parameter (TR5). ⚠ `nominee-name-no-comparison-fence.test.ts` pins the text `isSameStatementReference(input.statementReference, receipt.utr)` and exactly two uses of `statementReference` in this file: keep one compare call, and change the pin on purpose if its text must change.
  - [x] 3.4 New refusal `same_person`: the actor of the member event that carries the matched payment (read the member's payment events and compare in TypeScript; `isSameActorId`). Add it to the domain tuple, the contracts mirror, `REFUSAL_MESSAGES` and the page's `refused` map (by hand: a `Record<string, string>`).
  - [x] 3.5 Audit context gains `payment_kind` and `grace_expired_event_id`. The event payload is unchanged; correct its registry description ("a fee", not "the joining fee").
- [x] **Task 4 — the membership check (AC3, AC4; DL4, DL5)**
  - [x] 4.1 Replace `considerableFeeBankDate` with one pure function that returns `{ token, joining, renewal }` (DL4). Both handlers and the writer use it. `chooseFeeDate` gets `joining` only.
  - [x] 4.2 Handler: pass `renewal` to `readLapseAtDeath` in `getPreview` and `postCheck`. ⚠ `postCheck` reads the lapse BEFORE the bank record today: swap them. The token check must run for a Submit-joiner too (it is skipped when there is no joining payment).
  - [x] 4.3 Writer: (5c) and (5d) for either kind, also when `receipt === null`; store `lapse_date_source`; shape rule `bank` ⇒ `not_lapsed` and a record. ⛔ A date reaches the claim module.
  - [x] 4.4 Preview fields: `lapse_date_source`, `renewal_bank_date` (the shape of `fee_bank_date`), `renewal_entered_on`; `lapse_recorded_on` (T5's {lapsed}: the lapse the app recorded, set exactly when `lapse_date_source` is `bank`). When the lapse moved, `lapsed_on` and the days carry the MOVED day. ⛔ Reuse `lapsed_on` for `lapse_recorded_on`: the contract's `superRefine` says only a lapse names that day. Each new field gets its own `superRefine` rule. `VerifierConsoleRoute` sends `(fee_bank_date ?? renewal_bank_date)?.record_id`; the control's `fingerprint` uses the same value.
  - [x] 4.5 The trustee's case (`getCase`, `claims.lapse-exception.handlers.ts`) is the THIRD caller of `readLapseAtDeath`: pass it the live renewal record, but only when the live check names that record (`readLapseLiveCheck` gains `fee_bank_date_id`), so the page never shows another day than its check. Its response gains `renewal_bank_date` for T5b. *Changed at review (2026-12-29): the page reads the record the check NAMES, superseded or not (`getFeeBankDateRecord`), or a later correction changed what the page said the check used.*
  - [x] 4.6 The gate itself needs no new reason, no new read and no edit. Prove it by test; if you find yourself editing `resolveMembershipCheckApprovalState`, stop and re-read DL4.
- [x] **Task 5 — entering the number (AC5; DL7 A)**
  - [x] 5.1 `POST …/admin/claims/:claimCaseId/renewal-reference` `{ request_id, payment_reference, expected_live_check_id }` in a new route file: admin session → scope → the deceased's district → `claim.enter_renewal_reference`. Enrol it in `scripts/claim-adjudication-human-actor-invariant/check.ts` and raise its `COVERAGE_FLOOR` 24 → 25 (re-read). `payment_reference` uses `PaymentNumber` (row `7-24`), ⛔ a pattern of its own.
  - [x] 5.2 One transaction: `lockAndReadDeathReport` FIRST (the intake key, as both payment writers do), then the claim row `FOR UPDATE`, DL9's office rule, the replay (AC5), the other guards, this member's own rows compared with `isSameStatementReference` (an old row may hold small letters; the UNIQUE compares exactly), then `insertVyawasthaShulkReceipt` (`tr = claim-renewal-<request_id>`, the amount from config, `paymentMethod: 'entered_by_staff'`; ⛔ supply `paid_at`) and `projectMemberState` (`member.vyawastha_shulk_paid`, kind `renewal`, actor word `trustee`, the staff member's id) in one SAVEPOINT, released after the append.
        A 23505 on the number is T10's "another member"; every other database error is re-thrown without its parameters (the `FeeBankDateWriteError` pattern), or the number reaches the 500 log (AC8).
        ⛔ Skip the event: the nightly run would repair the member and raise a false alarm (`restoredPaid`). Accept `active`, `active-in-grace`, `lapsed-unpaid` only.
  - [x] 5.3 `back-prove-input-writers-fence.test.ts`: add the third call site to `PINNED_CALLS`, with the reason. Key, bundles, catalog bump, audit types (`…renewal_reference_entered` / `_rejected`; last four only).
  - [x] 5.4 The form (one component) on the membership check and on the trustee's case. It makes a NEW `request_id` whenever the number is edited, and keeps it for a plain retry. The trustee's case response gains `renewal_entered_on`; a trustee who had a part, or whose appeal flow is not live, gets no form.
- [x] **Task 6 — words and screens** T1–T12, T5a, T5b, T6a, T8a, T9a. T11 stands in TWO places, the API's `REFUSAL_MESSAGES` and the admin's `fee-bank-dates/i18n-en.ts`; the lapse on the trustee page needs T5b too. T4 in all four places (three maps in `claim-verification/i18n-en.ts`, `membership-check-required-message.ts`); a miss is not a compile error, the `toEqual` pins catch it. T12 from the queue read, as its own flag.
- [x] **Task 7 — tests** (below), then mutate every leg you call "proven RED".
- [x] **Task 8 — verify.** `env -u DATABASE_URL pnpm turbo run lint typecheck test`; `pnpm microcopy:check`, `microcopy:test`, `friction:check`, `friction:test`; the live-DB suites on a throwaway `postgres:16.16-alpine`; the admin browser pass of AC6's steps. Check `uptime` first; one heavy run at a time. Record what was and was not seen.
- [x] **Task 9 — records.** Dated lines in architecture §1.14, `epics.md`, the breach runbook only if a table list changes (none expected). `deferred-work.md`: NEW `6.39d-D1` (two late payments, only one can be confirmed); `3.17a-D1` closes at LANDING, ⛔ before; the corrected-UTR item gets a dated line. Row 59 leg (i). Ledger and row.

### Review Findings

**Chunk 1 of 3** (the rule, storage, the membership check, the trustee's case) — `bmad-code-review` 2026-12-29, `d13a64aab..56e4b658a`; three layers, read-only. Fixed 2026-12-29: build, typecheck and lint 57/57; unit 38 (domain), 291 (contracts claims), 106 (admin); live 141 (API, 10 files), 206 (domain, 15 files). The new legs were not mutation-checked; the full suites run after chunk 3. 1 decision (resolved to a patch), 3 other patches, 0 deferred, 8 dismissed.

- [x] [Review][Patch] **A second number entered after a bank date is recorded is not flagged** (medium) — RULED by BigDev 2026-12-29, review option 1: show the approved lines again (T6/T6a, T12; no new words) whenever a yearly fee was entered after the live renewal record was made, or that record answers an earlier lapse. Changes DL10's *"only while … no renewal bank date is recorded"*. Today the queue line is off once ANY live renewal record exists (`renewalAwaitsBankDateSql`) and the check shows the old note; recorded too early, the check cannot be sent back a second time (F10) [packages/domain/src/claim/fee-bank-date-read.ts:138; apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx:311]
- [x] [Review][Patch] The trustee's case page reads only the LIVE bank record: once the finance officer corrects the date, the page drops the record its check used and can show the app's recorded lapse day, and over 90 days, beside "lapsed within 90 days". Read the record the check NAMES, superseded or not; add the leg (none opens the page in that state) [apps/api/src/modules/claims/claims.lapse-exception.handlers.ts:161]
- [x] [Review][Patch] The AC8 leak test does not look for the bank date or the lapse day in log lines (low) [apps/api/tests/integration/claims/fee-bank-date-renewal.spec.ts:240]
- [x] [Review][Patch] No leg for AC7's second sentence, "an `allowed` one is not needed and does no harm" (low; holds by construction) [apps/api/tests/integration/claims/renewal-bank-date-journey.spec.ts]

The fix diff was reviewed by the three layers before commit: one journey assertion could not pass, two unit legs did not isolate their condition, and comments and story lines still stated the old rule — all corrected. One gap is left, recorded as `6.39d-D4`.

Carried into chunk 2 and checked there: the held-renewal row (first patch below); a record in no list section (true only after the death date moves across a later lapse; no wrong answer came of it, dismissed).

**Chunk 2 of 3** (the finance officer's list and record, staff entering the reference, permissions) — `bmad-code-review` 2026-12-29; three layers, read-only, on `56e4b658a` plus chunk 1's fixes. 0 decisions, 5 patches, 0 deferred, 10 dismissed. Fixed 2026-12-29 and checked on a Linux test server: typecheck and lint 38/38; spec files passed: contracts 21, domain 2, admin 4, live API 10, live domain 15.

- [x] [Review][Patch] **The finance list puts one payment's reference beside another payment's bank date** (medium) — a held-renewal row shows the NEWEST entry, with "Bank date recorded: …" of whatever payment the live record names; and the line after saving says "reference ending" the newest, also when the officer typed an earlier one. A second number can read as already confirmed. Name the record's own last four beside its date, and the typed one in the saved line; no new words [packages/domain/src/claim/fee-bank-date-read.ts:455; apps/admin/src/modules/fee-bank-dates/FeeBankDatesPage.tsx:350]
- [x] [Review][Patch] The replay check for ANOTHER member is never tested: the leg's "another member of the same Pariwar" is in another Pariwar (low) [apps/api/tests/integration/claims/renewal-reference.spec.ts:95]
- [x] [Review][Patch] "Two presses at once" sends a request already saved, so it races two replays, not two first writes (low) [apps/api/tests/integration/claims/renewal-reference.spec.ts:244]
- [x] [Review][Patch] No leg shows the yearly-fee section is limited to the review window (AC2, low) [apps/api/tests/integration/claims/fee-bank-date-renewal.spec.ts]
- [x] [Review][Patch] Three loose assertions (low): the cross-Pariwar leg also passes on a 500; a title says who ENTERED may not check, and tests who RECORDED; a raw insert has no row-count control [renewal-reference.spec.ts:176; fee-bank-date-renewal.spec.ts:147, :79]

**Chunk 3 of 3** (the admin screens, the staff words, the end-to-end spec) — `bmad-code-review` 2026-12-29; three layers, read-only, on `eef58c2ee`. The staff words T1–T12, T5a, T5b, T6a, T8a, T9a match DL10 character for character. 1 decision (resolved to a patch), 6 other patches, 1 deferred, 10 dismissed. Fixed 2026-12-29, checked on the Linux test server: typecheck and lint 38/38; microcopy gate; admin 178 (4 files); the end-to-end spec 8/8.

- [x] [Review][Patch] **Two borrowed sentences on the payment-reference form name a different act** (low) — a lost race says "The claim changed while the check was being recorded…", and a 403 says "You do not have permission to record the membership check on this claim.", also on the trustee's page. Neither says the reference was not saved. RULED by BigDev 2026-12-29 (`2026-12-29-724`): two sentences of the form's own [apps/admin/src/modules/renewal-reference/i18n-en.ts:24]
- [x] [Review][Patch] Offline, "Save the reference" is held with no words and sent later, even after the person has left; the house rule is `networkMode: 'always'` (medium) [apps/admin/src/api/hooks.ts:3354]
- [x] [Review][Patch] "Saved…" stays after the form has gone and takes the focus again: after the trustee sends the check back, "Saved. Now send the membership check back…" still orders it (medium-low) [apps/admin/src/modules/renewal-reference/RenewalReferenceForm.tsx:55]
- [x] [Review][Patch] The finance page's REFUSAL line still names the newest entry, not the reference typed (medium-low) [apps/admin/src/modules/fee-bank-dates/FeeBankDatesPage.tsx:199]
- [x] [Review][Patch] The typed reference stays in the mutation cache after the outcome (low; `gcTime: 0` alone does not remove it while the form is mounted) [RenewalReferenceForm.tsx]
- [x] [Review][Patch] The field is marked invalid for failures that are not about the number, and the error is not tied to it (low, family 13) [RenewalReferenceForm.tsx:103]
- [x] [Review][Patch] Test gaps (low): the yearly section's freeze during a write; where focus lands; the renewal record in the check's fingerprint; the stale line's reference; the other reload codes and reads; the e2e accepts any `cycle_freeze.*` refusal
- [x] [Review][Defer] The form's sentence is lost when the page under it goes (the console's re-read fails, or the trustee's case answers 404); entering the number again answers "saved", so nothing is lost but the message — deferred, `6.39d-D5`

## Tests

| Where | Legs |
|---|---|
| `renewal-grace` unit table | DL2's function: F4's rows, last covered day / next day, a leap-day anniversary, null year |
| `packages/domain/tests/integration/member/lapse-at-death.spec.ts` | AC1. Every existing leg unchanged, called without a record. Edges: money on the day before the death, on the day, on the grace day itself, on the anniversary; two late payments, only one confirmed; the lapse moved, to within and to over 90 days |
| `fee-bank-date*` (domain, API) | AC2: the three sections; a Submit-joiner; an allowed exception hides it; no payment ⇒ not listed; the older of two numbers matches; another member's number does not; a correction after the check passed; `same_person`; the wire and a captured log stream hold no date of death, lapse date or full number (`buildServer(deps, { logStream })` with a positive control) |
| `membership-check*` (domain, API) | AC3, AC4: a record of each kind × payer / Submit-joiner × helps / does not help; the certificate corrected after a renewal record (earlier, later, no lapse) ⇒ a new check clears the wait |
| NEW `renewal-reference.spec.ts` (API) | AC5: replay; the same `request_id` with another number; this member's number entered after the lapse and before it; the same number in small letters; another member's; a District Admin while the appeal waits; a trustee with a part; each state; the finance officer 403; another Pariwar; a failing append leaves NO payment row; a race with the nightly job and with a claim intake |
| NEW end-to-end spec | AC6 three times and AC7, through the real routes, ⛔ by inserting events. A fourth: the bank's date moves the lapse from over to within 90 days, the trustee allows the exception, → `approved` |
| RLS / guards | Both guard functions refuse a change to each new column, as the OWNER; every CHECK with a NULL |
| Admin | T1–T12 and the five lettered lines, each in its own state AND absent in the other (T6 / T6a, T8 / T8a, T9 / T9a); the trustee page shows the check's own day; an edited number sends a new `request_id`; the form's lost answer, refused answer and double press; focus after each |

**Existing tests this story turns red (change on purpose, ⛔ loosen):** the words pinned in `apps/admin/tests/fee-bank-dates.test.tsx`, `membership-check.test.tsx` and `membership-check-bank-date-routes.spec.ts`; exact preview / audit shapes in `membership-check.spec.ts`; `fee-bank-date-choice.test.ts` (4.1's function); the contracts lockstep tests;
`permissions.test.ts` and `roles.test.ts`; the writer fence (5.3); `nominee-name-no-comparison-fence.test.ts` (3.3); `claims-lapse-exception.test.ts`.

**Mutants that must go RED:** `<` → `<=` on the bank date against the day of death; first instant instead of last; `+ 1` day dropped; `paymentOutranksLapse` used instead of DL2; the token stored only when the date helps (F6); the Submit-joiner's token check skipped; the lapse-event match dropped from the candidates; the candidates widened to every payment;
the allowed-exception exclusion dropped; `same_person` dropped; the event append dropped; the intake key taken second; the 90 days counted from the recorded lapse; the trustee page called without the record; `already_counted` answered as "saved"; the replay answered without comparing the number.

## Dev Notes

- **Read whole before editing:** `lapse-at-death.ts`, `renewal-grace.ts`, `membership-year.ts` (its header), `fee-bank-date-{read,persist}.ts`, `membership-check-{read,persist,approval}.ts`, `lapse-exception-read.ts`, `claims.membership-check.handlers.ts`, `claims.lapse-exception.handlers.ts`, `vyawastha-shulk/handlers.ts` (`renewConfirm`, `restoreByPayment`), `FeeBankDatesPage.tsx`, `MembershipCheckControl.tsx`.
- **What must keep working:** the gate's order and its THREE counted reads; the finance page's rules on step-up, stale tokens, focus and lost answers (they came from four review rounds: extend the page, ⛔ rewrite it); the trustees' one decision per lapse; `-665`'s holds (`bank_date_recorded` is already in `NO_CURRENT_CHECK_ANSWERS`, so an R9 "no" and a general reason already wait for the new check).
- **Runtime cycles:** `lapse-at-death.ts` may not import the claim module or `renewal-scheduler.ts`. The bank payment comes in as plain data. `membership-check-approval.ts` stays a leaf.
- **The fences:** no ciphertext on the finance path and no date of death in the claim module (`nominee-name-no-comparison-fence.test.ts` lists files by name: add the new route file if it matches). The claim root may not read the fee switch.
- **The back-prove:** `readMembershipYearInputs` is unchanged, so `BACK_PROVE_RULE_VERSION` does not move. If you change the fold or that reader, it must.
- **Field-worker pay** counts a fee within 30 days of joining (`-578`). A lapse needs 90 days, so a staff-entered renewal can never create pay.
- **Migration traps:** a new column is unguarded until its function is REPLACED; start from the NEWEST body. A test never `ALTER`s a shared table.
- **Admin copy:** the words "receipt", "report" and "invoice" fail the microcopy gate in `apps/admin/src/**`, comments and test ids too. Hence "payment reference" and "fee was entered".
- **After writing tests, run the package `tsc`:** vitest does not typecheck.
- **An assertion after a savepoint rollback proves nothing:** assert the refusal's reason and keep a control that succeeds.
- **Other open branches (2026-12-29):** 7-21 holds migration `0264` and touches the catalog. 13.9, 6.42 and 7-24 have landed; 13.9 and 6.42: they changed the catalog, `audit-sink.ts` and the admin `client.ts`, none of this story's rules. 13.6a: none of these files. Row `6-41` will read the same check; no conflict yet.
- **No library is added or upgraded**, so no version research was done.

### Files

- **New:** one migration; `claims.renewal-reference.{routes,handlers}.ts`; `contracts/src/claims/renewal-reference.ts`; one admin form component; the specs above.
- **Changed:** those named in the tasks.

### References

- `.decision-log.md`: `2026-12-29-719`, `-718`; `2026-12-26-654`, `-656`, `-657`, `-665`, `-669`; `2026-12-27-672`; `2026-12-25-641` … `-647`; `2026-12-23-620`; `2026-12-13-588`; `2026-11-27-510`, `-511`, `-512`, `-513`
- `trustee-panel-routing-note-2026-12-26-6-39c-lapse-check-and-exception.md` Q3 (b), Q6 · `epics.md` Story 6.39d · architecture §1.14 · roster Rows 58, 59 (h), (i) · `deferred-work.md` `3.17a-D1`, the corrected-UTR item
- Stories 6.39a, 6.39b, 6.39c, 3.17, 3.17a, 3.19, 3.19b, 14.6

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), 2026-12-29.

### Debug Log References

- **Unit, lint, typecheck:** `turbo run lint typecheck test db:check contracts:check-openapi-determinism`: 81 of 83 tasks green. The two red ones pass alone: `@twt/contracts` (a fixture without the new queue field, fixed) and `@twt/bank-parsers` (its time limit under load; nothing of it was changed).
- **Root gates:** 39 run, all green (`microcopy`, `friction`, `domain-invariants`, `access-wrapper`, `governance-boundary`, the human-actor gate with the floor at 25, and the others).
- **Live suites** on a throwaway `postgres:16.16-alpine`, one package at a time: api 5079, jobs 2821, public 906, channels 468, validity-service 299, niyamavali-engine 144, events 60, queue 13, all passed. Domain 11,288 of 11,294 passed (1 skipped) with 5 failures under a load of about 27: four time limits and one that followed from them. The four files pass alone (109 of 109).
- **Mutants:** the story's 16 and 13 more (29 in all: 21 server, 8 admin), each seen RED. One survived at first (the "check now passes" section did not exclude a claim still held on a lapse); a test was added and it is caught.
- **Browser pass** (headless, a seeded real API, two engines): AC6's steps for a death within 90 days in Chromium, 22 of 22, to `approved`; the claim whose lapse the bank moves from over to within 90 days in WebKit, 22 of 22, to the trustee's page offering an exception. In it the refusal, the appeal, the final vote and the monthly commit were
  made through the API, ⛔ on screen. ⛔ Seen: a production build, a real bank statement, a real step-up message, T5a, T8, T9a and T10's server refusals (each has a component test). The log sweep of that pass proved nothing (its control was absent) and is ⛔ counted; the specs' log legs have a control.

### Completion Notes List

- **The rule (Task 1).** `readLapseAtDeath` takes one bank-dated payment. `paymentOutranksLapse` is untouched, and every leg of `lapse-at-death.spec.ts` without a record is unchanged.
- **Task 4.3's shape rule was out of date.** It says `bank` ⇒ `not_lapsed`; DL5, AC1 and Task 4.4 (all from v1.1) say `bank` also when the date only MOVED the lapse. Built to DL5: `bank` needs an outcome and a yearly fee's record.
- **Two lines of DL4 and AC4 differ for one raw case.** A `joining` record that names another payment is still ignored, fail closed, as DL4 says and as before; no route can write one. Every record a route can write is always named by the check.
- **"No allowed exception" is the gate's own test:** an allowed exception counts only while the death is within 90 days, so a claim whose corrected date makes it over 90 is listed again and can be helped.
- **The entry is a domain writer** (`renewal-reference-persist.ts`) with a thin handler, as `nominee-correction-persist.ts` is; the writers' fence pins it there.
- **Refusals beyond T10** reuse sentences already on the two pages; no new staff words were written.
- **The page's joining-fee introduction and "No claim is held on a fee"** are hidden when only yearly fees are held: both would be untrue.
- **T9 and T9a** show only to a trustee who is offered the act they name.
- **T12** goes once the bank date is recorded. *Changed by `-720` (review): it goes once a recorded bank date has looked at the newest fee entered.*
- **For BigDev:** `6.39d-D2` (the gate line still says "deny it" beside "ask the finance officer first"; both approved). `6.39d-D1` and `-D3` are also in `deferred-work.md`.
- No Panel question arose. No library was added. ⛔ Pushed, ⛔ a PR.

### File List

- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx`
- `apps/admin/src/modules/claim-verification/i18n-en.ts`
- `apps/admin/src/modules/fee-bank-dates/FeeBankDatesPage.tsx`
- `apps/admin/src/modules/fee-bank-dates/i18n-en.ts`
- `apps/admin/src/modules/lapse-exceptions/LapseCase.tsx`
- `apps/admin/src/modules/lapse-exceptions/i18n-en.ts`
- `apps/admin/src/modules/renewal-reference/RenewalReferenceForm.tsx` (new)
- `apps/admin/src/modules/renewal-reference/i18n-en.ts` (new)
- `apps/admin/src/modules/renewal-reference/index.ts` (new)
- `apps/admin/src/routes/CorrectionQueueRoute.tsx`
- `apps/admin/src/routes/FeeBankDatesRoute.tsx`
- `apps/admin/src/routes/VerifierConsoleRoute.tsx`
- `apps/admin/tests/correction-chase-forms.test.tsx`
- `apps/admin/tests/correction-closure.test.tsx`
- `apps/admin/tests/correction-queue.test.tsx`
- `apps/admin/tests/fee-bank-dates.test.tsx`
- `apps/admin/tests/lapse-exceptions.test.tsx`
- `apps/admin/tests/membership-check.test.tsx`
- `apps/admin/tests/renewal-reference-form.test.tsx` (new)
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/claims/claims.fee-bank-date.handlers.ts`
- `apps/api/src/modules/claims/claims.lapse-exception.handlers.ts`
- `apps/api/src/modules/claims/claims.membership-check.handlers.ts`
- `apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts`
- `apps/api/src/modules/claims/claims.renewal-reference.handlers.ts` (new)
- `apps/api/src/modules/claims/claims.renewal-reference.routes.ts` (new)
- `apps/api/src/modules/claims/considered-bank-date-view.ts` (new)
- `apps/api/src/modules/claims/index.ts`
- `apps/api/src/modules/claims/membership-check-required-message.ts`
- `apps/api/tests/integration/_nominee-name-check-fixture.ts`
- `apps/api/tests/integration/claims/_lapsed-fee-world.ts` (new)
- `apps/api/tests/integration/claims/_nominee-finding-world.ts`
- `apps/api/tests/integration/claims/fee-bank-date-renewal.spec.ts` (new)
- `apps/api/tests/integration/claims/fee-bank-date.spec.ts`
- `apps/api/tests/integration/claims/membership-check-bank-date-routes.spec.ts`
- `apps/api/tests/integration/claims/membership-check.spec.ts`
- `apps/api/tests/integration/claims/renewal-bank-date-journey.spec.ts` (new)
- `apps/api/tests/integration/claims/renewal-reference.spec.ts` (new)
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts`
- `packages/contracts/src/claims/fee-bank-date.ts`
- `packages/contracts/src/claims/index.ts`
- `packages/contracts/src/claims/lapse-exception.ts`
- `packages/contracts/src/claims/membership-check.ts`
- `packages/contracts/src/claims/nominee-name-check.ts`
- `packages/contracts/src/claims/renewal-reference.ts` (new)
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts`
- `packages/contracts/tests/claims-fee-bank-date.test.ts`
- `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/contracts/tests/claims-renewal-reference.test.ts` (new)
- `packages/domain/migrations/0267_claim-renewal-bank-date.sql` (new)
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/correction-queue-read.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/fee-bank-date-persist.ts`
- `packages/domain/src/claim/fee-bank-date-read.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/lapse-exception-read.ts`
- `packages/domain/src/claim/membership-check-persist.ts`
- `packages/domain/src/claim/renewal-reference-persist.ts` (new)
- `packages/domain/src/member/lapse-at-death.ts`
- `packages/domain/src/member/renewal-grace.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/claim_fee_bank_dates.ts`
- `packages/domain/src/schema/claim_membership_checks.ts`
- `packages/domain/tests/claim/fee-bank-date-choice.test.ts`
- `packages/domain/tests/claim/lapse-case-outcomes.test.ts`
- `packages/domain/tests/integration/_helpers.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts`
- `packages/domain/tests/integration/claim/payments-after-lapse.spec.ts` (new)
- `packages/domain/tests/integration/member/lapse-at-death.spec.ts`
- `packages/domain/tests/integration/rls/claim-fee-bank-date-policy-regression.spec.ts`
- `packages/domain/tests/member/renewal-grace.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`
- `packages/events/src/registry.ts`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`
- `_bmad-output/planning-artifacts/architecture.md`, `_bmad-output/planning-artifacts/epics.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `docs/launch-gate-inventory/inventory-roster.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this file

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-30 | v2.3 | LANDED on `main` (PR #441, `a3fd2406a..08611f378`, fast-forward, 26 commits, `scripts/land.sh 441`): `review` -> `done`. `ci.yml` on the PR tip run `52593085317`, 53/53 on attempt 2; `main`'s own run `52597816992`, 53/53 on attempt 3; every failed job was a flaky test in code this story does not touch. Row 59 (i) met; `3.17a-D1` closed. Commit ids cited above are from before the rebase: `56e4b658a` → `dd78678f7`, `fe3fa532e` → `cbd021b30`, `eef58c2ee` → `b0c2d3555`, `a3d03b303` → `b4f538ea6`, `434101823` → `68d4da62e`. Every "not pushed" line above is as written then. |
| 2026-12-30 | v2.2 | **Rebased onto `a3fd2406a`** after row `7-21` landed. Migration `0267` → **`0270`** (journal `when` 1798287180000); permission catalog → **84 / 121**. Read every `0267` and `83 / 121` above as these. No other change to the 25 commits. |
| 2026-12-29 | v2.1 | **Code review done** (`bmad-code-review`, three chunks, fixes reviewed before commit). 16 fixes applied; `-720` (the "a fee was entered" lines) and `-724` (two form sentences), both BigDev; new deferred items `6.39d-D4`, `-D5`. Full `pnpm ci:local` on a Linux test server at `a3d03b303`: 45 of 45 jobs green (51 min 48 s). The new test legs were not mutation-checked. Stays `review` until landed. Not pushed. |
| 2026-12-29 | v2.0 | **BUILT** by `bmad-dev-story`: `in-progress` → `review`. Every task done; migration `0267`; catalog 83 / 121. 29 mutants caught; browser pass 44 of 44 in two engines; unit, gates and live suites green, five domain time-limit failures under load passed alone. ⛔ Pushed. |
| 2026-12-29 | v1.3 | THE PANEL RULED: A, A, A (`-719`), as suggested and as built. No Panel question is open; Task 0 is done but for the rebase at dev start. |
| 2026-12-29 | v1.2a | The Panel note SENT by BigDev (*"note sent"*), Q3 with its suggestion A; not ruled. Task 0.3 done. |
| 2026-12-29 | v1.2 | Task 0.2 done: DL1–DL11, the words and the Policy sentence as proposed (`-718`). The Panel note is written, not sent, with THREE questions: the 90 days (PQ2) and one payment per claim (PQ3) were told lines and decide whose family is helped. PQ3's option A departs from `-588` Q2 A, found while checking the note. Task 0.4 done. |
| 2026-12-29 | v1.1a | Rebased onto `d13a64aab` after row `7-24` landed; F11, Tasks 0.1 and 0.4 and the branch note say so. Nothing else changed. |
| 2026-12-29 | v1.1 | **Validated** by `bmad-create-story validate 6.39d`: 12 findings, all applied (BigDev, "yes"; option A for the 90 days). T8, T9 and T6 were untrue or at odds in some states (T5b, T6a, T8a, T9a added); a number entered before the lapse, or a reused request, no longer answers "saved"; DL2's 90 days count from the later lapse; AC8 allows the number in the member event; build after row `7-24`; who may enter a number, by state; the fence and the floor named; one payment per claim said; T11 in two places; numbers re-read. DL1–DL11 and the words still wait for Task 0.2. |
| 2026-12-29 | v1.0 | Created by `bmad-create-story 6.39d`. DL1–DL11 and T1–T12 proposed; one Panel question (PQ1). Ultimate context engine analysis completed - comprehensive developer guide created. ⛔ Validated yet. |
