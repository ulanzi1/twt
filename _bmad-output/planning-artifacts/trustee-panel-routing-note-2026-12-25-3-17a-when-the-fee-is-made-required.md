# Trustee Panel — when a Pariwar's fee is made required: who gets 90 days, from when, and what happens to a family

> **Status: SENT 2026-12-25** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this file as committed at `2536f55d5` (six questions, Q6 included). E4 re-run after the send, every result as stated. ⛔ Ruled yet. This status line was added AFTER the send — it was never shown to the Panel.
>
> **Status (as written): WRITTEN 2026-12-25, ⛔ NOT SENT** (BigDev sends). Written for Story 3.17a under decision `2026-12-25-641` (author-commit) item 11 and its dated line — six questions.
> **The parts of the story each question decides are ⛔ built before you answer it;** the rest may be built meanwhile.
> ⭐ **Nothing is live.** The system is not in production; the fee is optional in every Pariwar.
> **Before it is sent:** the commands in E4 are run on the tip it is sent from; an unexpected result is a finding. E4 was run at writing (2026-12-25).
> **New words for members** are in Question 4. BigDev has read the Hindi (2026-12-25: *"Hindi is fine"*).

**§0 gate (applied before writing):** each question is the Panel's — what the Trust OWES a member or a family (Q1, Q2, Q3, Q5, Q6), and ratified words that must be narrowed or that pull apart (Q1 (b), Q4, Q5).
**Split out and ⛔ asked (ours, decided in `-641`):** where the end date is stored, how the nightly job finds people, how a payment restores a member, which screen a button opens.

---

> ## ✅ RULED 2026-12-25 — Q1 (a) A, Q1 (b) A, Q2 A, Q3 A, Q4 A, Q5 B, Q6 B (`-642`, Trustee-ratified, DR + KB)
>
> Relayed by BigDev: *"by DR and KB / Q1 (a) A, Q1(b) A, Q2 A, Q3 A, Q4 A, Q5 B, Q6 B"*. Recorded as decision [`2026-12-25-642`](../../.decision-log.md#decision-2026-12-25-642), committed alone `e491b9771`. Every answer is our reading EXCEPT **Q5 B**: the family of a member who joined free, never paid and lapsed is still helped.
> ⚠ **⛔ answered:** Q2's second table (a member reported dead, or removed). ⚠ **⛔ pointed out in this note:** a member who joined free, later paid ONCE and then lapsed is worse off under Q5 B's words than one who never paid. Both go back to the Panel, with the new last sentence of the lapsed card.
>
> ✅ **2026-12-25, later the same day — Q2's second table: A** (relayed: *"by DR and KB / Q2 A A"*), decision [`2026-12-25-643`](../../.decision-log.md#decision-2026-12-25-643), committed alone `47381af3c`. Only the other two points above still go back.
>
> ⚠ **2026-12-25, later still — Q5 B is SUPERSEDED** by the follow-up note's F1 A (decision [`2026-12-25-644`](../../.decision-log.md#decision-2026-12-25-644)): no lapsed member's family is helped, except by the Panel's exception (Q6 B), which is open to every lapsed member; one trustee may decide it (F3 A).
>
> The "awaiting" block just below is kept as written. Everything below is kept **unedited** as the question **as it was put**.

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into
> `.decision-log.md` as a new decision id. ⭐ Everything below is then kept **unedited** as the question
> **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** You ruled that if the fee is made required, a member who joined free gets the same 3 months to pay as a renewing member, and lapses if they do not; **to build that we need six answers: from which day the time counts (Q1), what happens if the fee is made optional again (Q2),
what a first payment buys (Q3), the words the member reads (Q4), whether the family of a free member who lapsed is helped (Q5), and whether the Panel may ever make an exception for a lapsed member (Q6).**

**Why it cannot be decided without you:** each answer decides whether, and from which day, a member can lose their membership — and so whether their family can be helped.

## The one fact that decides it

**A renewing member knows their date a year ahead. A free member has no such date: on the day the fee becomes required, nobody has told them anything yet.** So "three months" has to start somewhere, and wherever it starts, some members are treated differently from others.

In the app "three months" is **90 days**, for everyone, as it is today for a renewal.

---

# What you are choosing between

All six matter only once a Super Admin makes the fee required in a Pariwar.

### Q1 — From which day do the 90 days count?

Two groups; one answer each. Your ruled words, *"the same 3-month grace a renewing member gets"*, can be read either way: a renewing member's time follows their yearly date (B), while our own note beside your ruling said *"you will be told and have three months to pay"* (A).

**(a) A member who joined free**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **90 days from the night the app starts them** — the first nightly run after the fee becomes required, or after the member finishes the joining wait and identity check. | Everyone who has not paid gets the same 90 days. | Someone who joined free last month must pay within 90 days. |
| **B** | **They keep the rest of their current membership year first, then get 90 days.** | Someone who joined last month has almost a year before anything is asked. | Some must pay up to a year later than a neighbour; "required" is not required for them until then. Part of the design has to be reworked. |

**Our reading:** **A** — one rule everyone can understand, and "required" means required. B is the closer match to a renewing member's grace.

**(b) A member who paid once, and whose 90 days start late** — because their year ended while the fee was optional, or the nightly run was down, or their joining wait outlasted their year. (One answer: the app cannot tell these apart.)

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **A full 90 days from the night the app starts them.** | Nobody is warned and lapsed within a day or two. | Narrows what you confirmed on 13 December (the time counts from the yearly date) for these members. After a breakdown some get a few extra days. |
| **B** | **Keep the rule: it counts from the yearly date.** | A member who is on time sees no difference. | Someone whose date passed more than 90 days ago is warned one night and lapsed the next. Others lose the days the app did not tell them. |

**Our reading:** **A.** A member who is on time keeps exactly today's dates under both.

### Q2 — The fee is made optional again. What happens to members in their 90 days, or already lapsed?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Both become ordinary active members again the next night.** | Nobody stays lapsed over a fee nobody requires. | Someone who did not pay is treated like someone who did. |
| **B** | **Members in their 90 days return; lapsed members must still pay.** | A lapse stays a lapse until paid. | A former member's family is not helped, while a stranger who joins free the same day is a member after the 15-day wait. |
| **C** | **Nothing changes for either.** | The app goes on showing the 90 days or the lapse. | As B, for both groups. It sits against your ruling *"nobody loses their membership for not renewing"*. If the fee is required again later, those in their 90 days can lapse at once. Part of the design has to be reworked. |

**Our reading:** **A** — it matches what you ruled for the time the fee is optional.

**And if the member is reported dead, or has been removed?** (Only if A or B.)

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **They stay as they are.** Everyone else returns, a suspended member included. | A death report or a removal freezes nothing and undoes nothing. | A living member wrongly reported dead waits for the finding; if the fee is required again before it, their old 90 days still count and they can lapse at once. |
| **B** | **They return too.** | Everyone is treated alike. | Someone who died while lapsed then shows as "active" on the staff's claim screen, which shows today's status. And a removed member's lapse, which you let run on 19 December, is undone. |

**Our reading:** **A.**

### Q3 — A free member's first payment, close to their yearly date: what does it buy?

*Example:* joined 1 March; the fee becomes required on 1 February; they pay on 10 February. On 13 December you ruled that a payment **after a lapse** buys *"the rest of the year they are in"*. This member never lapsed, so that ruling does not reach them.

| | Option | What changes for a person (the example) | Cost |
|---|---|---|---|
| **A** | **The rest of the year they are in.** *(As built today.)* | Paid up to 1 March. The next fee is due then, with 90 days to pay it. | ₹110 buys 19 days. A neighbour who waits three weeks, still inside their 90 days, gets a whole year for the same ₹110. |
| **B** | **The rest of this year AND the next.** | Paid up to 1 March of the following year (about 1 year and 19 days). | A special case for a first payment. Someone who pays just after their date gets nearly two years for one fee. Part of the design has to be reworked. |

**Our reading:** **A** — one rule for every payment, the same as your December answer. The cost is real for the few whose date is near.

### Q4 — The words the member reads

On 12 December you ruled that a member who joined without paying keeps the "Membership fee" card *"unchanged"*. It says *"You can pay it at any time"* — no longer true once their 90 days are running. **We ask you to let the new card below take its place** for a free member who is in the 90 days or has lapsed.

| Where | English | Hindi |
|---|---|---|
| Card title | Membership fee | सदस्यता शुल्क |
| Card, during the 90 days | The membership fee is now required. You have {count} days to pay it and keep your membership. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता बनाए रखने के लिए इसे {count} दिन के भीतर दें। |
| Card, on the last day | The membership fee is now required. Pay it today to keep your membership. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता बनाए रखने के लिए इसे आज ही दें। |
| Card, after a lapse *(its last sentence follows Q5)* | Your membership has lapsed because the membership fee was not paid. Pay it so your family can again receive your colleagues' support. | सदस्यता शुल्क न देने के कारण आपकी सदस्यता समाप्त हो गई है। शुल्क दें, ताकि आपके परिवार को फिर से साथियों का सहयोग मिल सके। |
| Button *(today's words)* | Pay the fee | शुल्क का भुगतान करें |
| Payment screen, during the 90 days | The membership fee is now required. Pay it below to keep your membership. | अब सदस्यता शुल्क देना ज़रूरी है। अपनी सदस्यता बनाए रखने के लिए इसे नीचे दें। |
| Payment screen, after a lapse | Pay the membership fee below to restore your membership. | अपनी सदस्यता फिर से चालू करने के लिए नीचे सदस्यता शुल्क दें। |
| If a payment reference is used twice | This payment reference has already been used. Check the UTR in your UPI app and enter it again. | यह भुगतान संदर्भ पहले इस्तेमाल हो चुका है। अपने UPI ऐप में UTR देखें और फिर से लिखें। |

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The new card and these words**, and three lines members already read stay as they are: on the status screen *"You are in the renewal grace window."* and *"Expired — you can renew"*, and on Home *"You can pay it at any time."* for a free member in a fee-required Pariwar **whose 90 days have not started yet**. | The member is told the number of days, and where to pay. | The status screen says "renewal" and "renew" to someone who never paid. "At any time" is shown for a short while to someone who will soon have 90 days. |
| **B** | **The new card and these words, and we write new words for those three lines too.** | Every line fits a first payment. | More new words; they come back to you with their Hindi. |

**Our reading:** **A.** You may also change any line above.

### Q5 — A member who joined free, did not pay in the 90 days, lapsed, and then died: is the family helped?

Two of your rulings point different ways. On 27 November you accepted, for free members asked to pay, that some will lapse and that a lapsed member's family is not helped. On 28 November you ruled that a member let in free *"stays covered exactly as when they joined"* — answering how their family's claim is judged *"meanwhile, or later"* —
and accepted that *"refused if the fee was never paid"* does not apply to them *"even while the fee is required again"*. **Neither says what happens after a lapse.**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Not helped,** if the member died after the lapse and before paying. | A free member and a paying member who lapse are treated alike. | A family is refused over ₹110. It narrows your 28 November answer. |
| **B** | **Helped,** judged only by the day the member pressed Submit. | A free member's family never loses the help. | The lapse then means nothing for a free member's family, while the family of a member who once paid and lapsed is not helped. The card after a lapse (Q4) needs new words for a free member; they come back to you with their Hindi. |

**Our reading:** **A** — your 28 November answer was about how *joining* is judged; a lapse is a later, separate fact. **This is the question we are least sure of.** Under both options a member who dies *during* the 90 days is still covered. **Both options need new work before any Pariwar requires the fee:** today the app does not refuse a claim because of a lapse, for any member — under A the check covers everyone who lapsed, under B only those who once paid.

### Q6 — May the family of a lapsed member ever be helped, in a genuine case?

Some members will lapse for a reason they could not control — they were in hospital, their payment failed, the Trust never warned them. Today there is no way to help such a family. This question is about **an exception**, not the rule:

- **If you choose A in Q5,** no lapsed member's family is helped as a rule, whether the member joined free or once paid. Q6 is then the only way a genuine case can be helped, for both.
- **If you choose B in Q5,** a free member's family is helped anyway. Q6 then matters only for a member who once paid and lapsed.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Never.** | The same answer for every lapsed member. | A genuine case is refused over ₹110, and nobody can put it right. |
| **B** | **Only by the Panel, within five limits** (below). | A family with a real reason can ask, and you decide. | You must judge hard cases and treat them alike. It needs new work in the app before it can be used. |
| **C** | **Whenever the Panel thinks it right, no limits.** | You are free to help anyone. | The hardest to keep fair, and the likeliest to encourage people not to pay. It needs the same new work. |

**The five limits in B — so that nobody gains by lapsing on purpose:**

1. **The rule stays as you decide it in Q5.** The app never promises an exception.
2. **Only the Panel decides,** on the family's appeal, with written reasons. No single officer can do it. (A refusal can be appealed only once.)
3. **The reason must be one the member could not control, with proof** — for example a stay in hospital, a payment that failed, or a warning the Trust never sent. Forgetting, or not wanting to pay, does not count.
4. **The member died within 90 days of the lapse.** Someone who stays lapsed for years cannot use it. *(90 days is our suggestion; you may choose another number.)*
5. **Paying the missed ₹110 after the death changes nothing.** Otherwise a member could skip the fee and leave the family to pay it only if they die.

**Our reading:** **B** — it leaves room for a genuine case, and a member who lapses on purpose can count on nothing. If you choose B or C, the words the family reads come back to you with their Hindi.

---

# For your information — say if you disagree

- **T1.** The app does not yet send reminder messages; it only prepares them. The fee will **not** be made required in any Pariwar until members really receive them, one at the start of the 90 days included.
- **T2.** A member **reported dead** gets no reminder and sees no fee card, the new one included (your 13 and 23 December answers). A **removed** member gets no reminder but still sees the card while they can sign in (your 19 December answer). For both, the 90 days still run.
- **T3.** Paying from either payment screen restores a lapsed member. If the app fails to do it at once, the nightly run does.

---

# What is at stake right now

- **Live today:** nothing. The system is not in production and no Pariwar requires the fee.
- **Blocked:** the parts of Story 3.17a these answers decide. No Pariwar can make the fee required until they are built.
- **If nothing is decided:** the fee stays optional everywhere, as you ruled. Nobody lapses.

---

# How much to trust this note

- **Earlier versions of this question:** none sent to you. Our first draft had four questions; it did not ask Q5 or Q6 (Q6 was added on 25 December, at BigDev's suggestion), and it put the "neighbour" cost in Q3 on the wrong option.
- **Corrected in this note:** the first draft told you a removed member sees no fee card. That was wrong (your 19 December answer keeps it). An earlier version of Q5 said only option A needs a new claim check; both do. It also said "three full months"; the app counts 90 days.
- **Still uncertain:** (1) that the two rulings in Q5 pull apart is **our** reading; (2) nothing in the app refuses a claim because of a lapse today, for any member, so either answer to Q5 means new work before the first Pariwar requires the fee; (3) we have no figures for how many members would be affected; (4) the rulebook speaks of a 12-month wait after a lapse before
  rejoining (§2.5) — we read your 13 December answer (a payment restores the member) as standing in its place, and do not ask about it here; (5) for Q6: on 28 November you were offered an exception for accidents in the 15-day joining wait and chose the option without one — so A here would be consistent with that, and we suggest B knowing it; the 90 days in Q6 is our number, with no figures behind it.

---

# In plain English

When a Pariwar starts to require the fee, members who joined free must be told and given time. We suggest: everyone who has not paid gets 90 days from the night the app starts them (Q1); if the fee becomes optional again, everyone is simply a member again, except someone reported dead or removed, who stays as they are (Q2); a payment covers the membership year the person is in, as for everyone else (Q3); and the
card on their phone says plainly how many days are left and where to pay (Q4). The hardest question is Q5: if a free member does not pay, lapses, and then dies, is the family helped? We suggest no, the same as for a member who once paid and lapsed — but two of your own answers can be read differently, so we ask rather than assume (Q5). And because a good member can lapse for a reason beyond their control, we ask whether you want to keep a narrow way to help such a family, decided only by you (Q6); we suggest yes, with limits that make lapsing on purpose pointless.

*If this section and the evidence below ever disagree, the evidence is the record.*

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified (or recorded), verbatim

> **`-515`** (`2026-11-27-515`, Trustee-ratified) — clause 1, **Q1 B**: *"… paying stays possible at any time; nobody loses their membership for not renewing."* Clause 3, **Q3 A**, as put: *"They are given the same 3-month grace a renewing member gets"* to pay; *"if they do not, their membership lapses as a renewal would"* — *"A free member is told, has three months,
> and can keep their membership by paying."* — cost: *"Some will lapse — and a lapsed member's family is ⛔ helped."* Its Policy meaning (the session's words, ⛔ an option as put): *"If the Trust later makes the fee required, you will be told and have three months to pay to keep your membership."*
>
> **`-525`** (`2026-11-28-525`, Trustee-ratified) — clause 2, **P2 A**: *"Still by the day they pressed Submit"*, *"as while the fee was optional"* — *"A member you let join free stays covered exactly as when they joined."* — cost: *"Your rule "refused if the fee was never paid" does not apply to them, even while the fee is required again."* **P4** (the Panel's own answer): the
> Super Admin may make the fee required again.
>
> **`-585`** (`2026-12-12-585`, author-commit) — item 3: *"Grace (+1 … +90 days), lapse and the reminders (+30 / +60 / +75 / +89) count from the anniversary and exist ONLY where the Pariwar's fee is required"*. **Confirmed by the Panel:** `-588` item 1 (*"`-585` items 1–3 (the anchor, the cycle) are now confirmed by the Panel"*).
>
> **`-586`** (`2026-12-12-586`, Trustee-ratified) — item 2: *"A member who joined WITHOUT paying keeps the existing "Membership fee" card … — unchanged."*
>
> **`-588`** (`2026-12-13-588`, Trustee-ratified) — **Q2 A**: *"Each payment buys the next year not yet paid."* **Q3 A**: *"The rest of the year they are in."* "Not decided here": *"grace for a free member when a Pariwar's fee is made required (row `3-17a`)"*.
>
> **`-590`** (Trustee-ratified; no reminders while a death report stands) · **`-618`** (`2026-12-19-618`, Trustee-ratified) — **Q1 A**: *"Stop the renewal reminders only. The membership year, grace and lapse carry on as for anyone."* **Q3 A**: *"Only the pushes stop. The news feed, the survey list and the fee cards inside the app stay as they are until the sign-in switch is
> turned on."* · **`-620`** (`2026-12-23-620`, Trustee-ratified) — **option A**: *"Hide all three from the day a claim for the member's death is filed; show them again only when a District Admin finds the member alive and innocent."* The new card is a fourth; that the same rule reaches it is our reading (T2).

> **`-527`** (`2026-11-28-527`, Trustee-ratified) — **Q1 A**: the joining wait applies to claims; the accident exception (option B of that question) was ⛔ chosen. **`-511`** (`2026-11-27-511`, Trustee-ratified) — cost of Q1 B, accepted: *"a claim can be appealed only once"*.
>
> **The Niyamavali** (`docs/legal/niyamavali.md`, private; a rulebook, ⛔ ratified) — §5.3 (R5(D)): *"The Core Team / Trustee Panel retains **full discretion** over eligibility and disbursement. **No member has a legal claim to any sum; the commitment is purely ethical.**"* Part 9: a three-stage appeal, the last being *"Trustee discretion"*.
> §3.1 R7(G), on missed CONTRIBUTIONS (⛔ the fee): *"Personal events do not excuse a missed contribution"*.

## E2 — What is NOT ratified

- Any exception for a member who lapsed (Q6): no entry of the log covers one.

- The day a free member's grace starts (Q1 (a)); any start other than the anniversary for a payer (Q1 (b)).
- What happens to a graced or lapsed member when the fee is made optional again (Q2): told, ⛔ asked, on 12 December (`-584` T3); 3.17 W2 and W24 in `deferred-work.md`.
- What a payment by a member who never lapsed buys inside a grace (Q3): *"a payment in grace pays the membership year it falls in"* is the author's (`-587` item 3).
- The effect of a lapse on a claim for a free member (Q5). The rulebook's R7(C) (*"long gap → new-registration treatment"*) is unruled and nothing builds it.
- `-641` (author-commit) decides only how the answers are built.

## E3 — What the code actually does (read at `b340da8be`)

- **The fee is optional by default:** `packages/domain/src/feature-flags/registry.ts`, `joining_fee_required`, `state: 'off'`.
- **A free member is never graced today:** `classifyRenewalCandidate` answers `never-paid` and the tick skips them (`packages/domain/src/member/renewal-scheduler.ts`).
- **Warned one night, lapsed the next:** grace is entered at `now ≥ P + 1 day` and expires at `now ≥ P + 91 days`, one step per nightly run (same file).
- **Back to optional:** the tick returns before any transition when the fee is not required (same file) — a graced or lapsed member stays as they are.
- **No claim check on a lapse:** `lifecycleRefusal` (`packages/domain/src/claim/intake-door.ts`) answers "open" for a lapsed member, and nothing else under `packages/domain/src/claim` names the lapsed state. The PRD (⛔ a ruling) says a lapsed member is *"not eligible to claim"*.
- **An appeal alone could not help (Q6):** every approval needs a current, passing membership check (`assertMembershipCheckedForApproval`, called by the approval helper in `packages/domain/src/claim/nominee-name-check.ts`), and the monthly commit re-checks it (`commit-recheck.ts`). A lapse check built the same way (our assumption) would still block a claim whose appeal was allowed.
- **Reminders are prepared, not delivered:** the queue ends in a no-op worker (`apps/jobs/src/member-renewal-lifecycle.ts`).
- **The staff claim screen shows today's status:** `assembleValidity` in `apps/api/src/modules/claims/claims.verifier-console.handlers.ts` (`3.14a-D2`).
- **Q3's arithmetic:** 10 February to 1 March is 19 days in a common year (20 in a leap year).

## E4 — Commands to re-verify every claim

```
# E1 — each prints 1
for d in 2026-11-27-515 2026-11-28-525 2026-12-12-585 2026-12-12-586 2026-12-13-588 2026-12-19-618 2026-12-23-620 2026-12-25-641; do grep -c "^### Decision $d:" .decision-log.md; done
# E1 — each prints at least 1
grep -cF 'They are given the same 3-month grace a renewing member gets' .decision-log.md
grep -cF 'A member you let join free stays covered exactly as when they joined.' .decision-log.md
grep -cF 'count from the anniversary and exist ONLY where the Pariwar' .decision-log.md
grep -cF 'the fee cards inside the app stay as they are until the sign-in switch is turned on' .decision-log.md
# E1 — the 28 November question's words
grep -cF 'meanwhile, or later' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-28-optional-fee-switch-open-points.md
# E3 — state: 'off'
grep -A1 "joining_fee_required: {" packages/domain/src/feature-flags/registry.ts
# E3 — the never-paid skip, the two dates, the early return
grep -nE "return 'never-paid'|addUtcDays\(paidThrough, (1|GRACE_END_OFFSET_DAYS)\)|if \(!feeRequired\) return" packages/domain/src/member/renewal-scheduler.ts
# E3 — ONE file: intake-door.ts
grep -rlE "lapsed-unpaid|grace_expired" packages/domain/src/claim
# E1 — each prints 1; then E3 — the approval helper and the monthly re-check both read the membership check
for d in 2026-11-28-527 2026-11-27-511; do grep -c "^### Decision $d:" .decision-log.md; done
grep -n "await assertMembershipCheckedForApproval" packages/domain/src/claim/nominee-name-check.ts
grep -n "await membershipCheckApprovalState" packages/domain/src/claim/commit-recheck.ts
# E3 — the no-op reminder worker
grep -n "no-op sink" apps/jobs/src/member-renewal-lifecycle.ts
# E3 — the console computes at "now"
grep -n "assembleValidity" apps/api/src/modules/claims/claims.verifier-console.handlers.ts
```
