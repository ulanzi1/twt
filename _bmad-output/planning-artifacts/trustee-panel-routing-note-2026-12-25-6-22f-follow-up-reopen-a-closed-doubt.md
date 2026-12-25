# Trustee Panel routing note — follow-up: may a doubt closed as "the death is real" be opened again, so the claim waits?

> **Status: SENT and RULED 2026-12-25 — option B, Decision `2026-12-25-639` (Trustee-ratified, DR + KB).** The earlier status lines follow,
> unedited.
>
> **Status (at the send): SENT 2026-12-25** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this file
> as committed in `e4908220f` (unchanged since). E4 was re-run after the send and holds. ⛔ No ruling yet. The original status line
> follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-25; ⛔ sent.** Follows your answer of 25 December to Q4 of the 6.22f note (Decision `2026-12-25-637`). BigDev
> agreed the suggestion below on 2026-12-25. ⛔ Nothing is built and no member uses the system yet. Only the re-open step waits on this
> answer; everything else can be built as you ruled.

## §0 — the gate

**It is the Panel's:** it decides whether a family already told their claim can go on may be made to **wait again**. You ruled that a
finding may follow a mistaken close; you were ⛔ asked whether the claim should also wait. **Split out and ⛔ asked:** how the step is
stored, its screen and the staff wording — BigDev's. **Stripped of every reference:** *"if we said the death is real and now think the
member may be alive, can we stop the claim again while we check?"*

**Already ruled, and kept as ruled:** a different District Admin may record a finding after the close; nothing stops once a claim is
approved; two different people always settle a doubt.

---

> ## ✅ PANEL RULED — relayed 2026-12-25, Decision `2026-12-25-639` (Trustee-ratified, DR + KB)
>
> Verbatim: *"by DR and KB / option B"* — the suggestion, with its six rules as put. The Panel added no words, so the person who first
> raised the doubt may also be the one to open it again, if they are a District Admin.
>
> ⚠ **Not covered:** whether the family is told that their claim waits again.
>
> ⭐ Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** when a doubt was closed as "the death is real" and a different District Admin later has reason to think the member is
alive, may they open it again, once, so that the claim waits until it is settled?

**Why it cannot be decided without you:** it can make a real family wait a second time.

## The one fact that decides it

**Checking that someone is alive takes time, and the claim keeps moving meanwhile.** If it is approved before the check is finished,
members start paying the family directly. As you ruled, nothing stops then, a finding can no longer close the claim, and the Trust
cannot take the money back.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **No re-opening.** The District Admin records a finding once they have proof (already ruled). | A family told their claim can go on is not made to wait again. | A false claim can be approved, and paid, while the check is still going on. |
| **B** | **It may be opened again, once** (our suggestion), under the rules below. | The claim waits again until a finding, or until the death is confirmed a second time. | A real family can be made to wait a second time. Where a district has one District Admin, more of this falls to the Pariwar Admin or the Super Admin. A small extra piece of work. |

**The rules under B:**
1. Once per claim, with a written reason.
2. Not by the person who closed the doubt. The person who opens it again cannot be the one who then closes it.
3. Only before the claim is approved.
4. It ends in one of the same two ways: a finding, or "the death is real" confirmed again. After that it cannot be opened a third time.
5. A District Admin who already has proof may still record the finding straight away.
6. As you ruled for the first close: if the only District Admin is the one who opened it again, the Pariwar Admin or the Super Admin may
   confirm the death.

⚠ Under these rules the person who **first** raised the doubt may also be the one to open it again, if they are a District Admin. If you
would rather it always be someone new, please say so.

**Our reading:** **B** — **because** money sent to a false claim cannot be recovered, while a real family loses only time, and only once.

---

# What is at stake right now

- **Live today:** nothing.
- **Blocked:** only the re-open step. The rest can be built.
- **If nothing is decided:** A applies. It is what you have already ruled.

---

# How much to trust this note

- **Earlier versions of this question:** our note of 25 December asked (Q4) only whether a finding may follow a mistaken close. We did not
  say that the claim keeps moving until that finding is recorded. We should have.
- **Corrected in this note:** we first suggested A to BigDev. BigDev preferred B, and weighing it against your answer to Q1 changed our mind.
- **Still uncertain:** nothing has been run. We cannot say how often a doubt will be closed by mistake; we expect it to be rare.

---

# In plain English

We told a family, "we accept that he has died, your claim can go on." Then another District Admin hears he may be alive. We suggest they
may press pause, once, giving a reason, while they check. If he has died, someone else confirms it and the claim goes on. If he is alive,
the false claim is closed before anyone pays.

**To answer, one word is enough:** *"B"*, or *"A"*.

If this section and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

- **`2026-12-25-637` Q4 B:** *"A District Admin may still record a finding afterwards — not the one who closed it."*
- **`2026-12-25-637` Q1 A:** *"Contributions continue while the District Admin looks into the doubt."* — for a doubt raised after approval.
- **`2026-12-25-637` Q2 A, widened:** *"the family waits for Pariwar Admin or Super Admin"* — where the only District Admin raised the doubt.
- **`2026-11-21-480` F1 A** (amended by `-637`): the District Admin may close a flag as "the death is real".

## E2 — What is NOT ratified

Whether a claim waits again after that close. Rule 6 applies `-637` Q2 to the second close; that case was ⛔ asked. A ruling of B would
widen `-637` Q4 and amend `-480` F1 A further, by name.

## E3 — What the code does today (read at `59edbdc04`; ⛔ tests run)

- ⛔ Close and ⛔ re-open exist; both are Story 6.22f's plan. One flag per claim, ever (`one_step_per_claim_uq`, migration `0197`).
- A finding on an `approved` or `settled` claim stands but does ⛔ close it: `CLAIM_NOT_CLOSABLE_STATES`.
- ⛔ Payout engine: members pay the family directly (Story 9.9).

## E4 — Commands to re-verify every claim

```
grep -c 'A District Admin may still record a finding afterwards — not the one who closed it' .decision-log.md
grep -c 'Contributions continue while the District Admin looks into the doubt' .decision-log.md
grep -c 'the family waits for Pariwar Admin or Super Admin' .decision-log.md
grep -n 'one_step_per_claim_uq' packages/domain/migrations/0197*.sql | cut -c1-120
grep -n 'CLAIM_NOT_CLOSABLE_STATES =' packages/domain/src/claim/state.ts
# must be EMPTY (nothing built):
grep -rn 'closeFraudFlagAsDeathConfirmed\|reopenFraudFlag' packages/domain/src apps/api/src apps/admin/src
```
