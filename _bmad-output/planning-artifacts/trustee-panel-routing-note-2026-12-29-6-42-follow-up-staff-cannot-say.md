# Trustee Panel — a follow-up: the text you told us to hold may never be sent

> **Status: RULED — relayed by BigDev 2026-12-29, Decision `2026-12-29-717` (Trustee-ratified, DR + KB): B.** Earlier status lines follow, unedited.
>
> **Status: SENT by BigDev, recorded 2026-12-29** (*"note sent"*; channel and time not recorded), as committed at `f83128b3c`. **⛔ NOT RULED yet.** The question, options and suggestion are frozen from here. Sent before the commit was made; the file was not changed between. The evidence was run at writing and when the sending was recorded: all as stated. The original status follows, unedited.
>
> **Status: WRITTEN 2026-12-29; ⛔ NOT sent, ⛔ NOT ruled.** A follow-up to the note you ruled today (`2026-12-29-716`), on its second answer only. The other two answers stand. The words of no text change.
> ⭐ **Nothing is live.** The system is not in production.
> **Before it is sent:** the commands in E4 are run again; an unexpected result is a finding. E4 was run at writing.

**§0 gate (applied before writing):** whether a person is ever told, under an answer you have just given. **Split out and ⛔ asked (ours):** how the waiting text is stored and checked. **Stripped of every reference, the question reads:** *"we said we would text them once staff have decided; staff cannot decide. What now?"*

---

> ## ✅ PANEL RULED — relayed 2026-12-29, Decision `2026-12-29-717` (Trustee-ratified, DR + KB)
>
> Verbatim: *"by DR and KB / Q1 B"*
>
> Our suggestion, as put. It is a separate piece of work (row `6-45`); until it lands the text waits.
>
> Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** you told us to hold the text until staff have said whether the person who asked is the person found; **on a refused request our system does not let staff say, so what should happen to that text?**

**Why it cannot be decided without you:** you chose to wait believing the text would come later. Our note said *"days or weeks later"*. That was wrong for a refused request.

**How to answer:** one letter.

## The one fact that decides it

Staff can record *"is this the same person?"* only while **some** request for that death is still being decided. A refused request that nobody has asked us to look at again, with no other request for that death, is not. So their answer cannot be recorded, and the text goes on waiting.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Leave it as it is.** The text goes only if the family asks us to look again, or another request for the same death is open. | An honest person who never asks again never gets the text. They can call, or look in the app. | You chose to wait so that they would hear. Often they will not. And **reviews are switched off everywhere today**, so asking again is not yet possible. |
| **B** | **Let staff record their answer on a refused request too.** | Staff say who the person is; an honest one then gets the text. | A separate piece of work. Staff get something to decide on a request that is otherwise finished. What they decide counts on every request for that death, including one made later, as you decided on 25 December. |
| **C** | **After a set time, send it anyway.** | An honest person hears, late. | If they are in fact the person found, we have texted them. That goes against your answer today: *"if they are, never"*. |

**Our reading:** **B** — **because** it is the only option that lets your answer work as you meant it: the honest person hears, and the other never does.

---

# Told, not asked

Please object if any of this is not what you meant.

1. **Some nominee entries nobody is ever asked about**, for example one the member declared again after the person found was named. For these the text waits under A and under B.
2. **Until you answer, A is what is built:** the text waits.
3. **An ordinary refusal has no last date for asking us to look again**, so under A the text can still go months later, once reviews are switched on.

---

# What is at stake right now

- **Live today:** nothing.
- **Blocked:** nothing. The work goes on as A.
- **If nothing is decided:** A. The text waits.

---

# How much to trust this note

- **Earlier versions of this question:** the note ruled today asked the second question without this fact. Its *"the text may come days or weeks after the answer"* was wrong for a refused request with no other request.
- **Corrected in this note:** nothing.
- **Still uncertain:** how often a request is refused while a finding stands. It needs a finding, a refusal and a nominee not yet cleared, together; we expect it to be rare.

---

# In plain English

You asked us to wait before texting someone we have not cleared. We built that, and then found that for a refused request our staff have no way to clear them. So the text would wait for good. We suggest letting staff record their decision on a refused request as well. Until you answer, the text waits.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is ratified, verbatim

> `2026-12-29-716` Q2 B: *"Wait. Nothing is sent until staff have said. If they are not the person found, the text goes then; if they are, never."* Cost accepted: *"The text may come days or weeks after the answer."*

## E2 — What is NOT ratified

That the *"same person?"* answer is refused once no request for the death is open is a build rule of Story 6.22c, not a ruling. `-716` records that it does not cover this case.

## E3 — What the code does

- `nomineeActStateRefusal` (`nominee-lock.ts`) refuses an investigation act with `claim_not_open` when every claim of the death is `denied`, `closed`, `approved` or `settled`; an appeal stage counts as open. `answerNomineePerson` asks it.
- A test of Story 6.42 drives this: on a refused claim the answer is refused with `claim_not_open`, and after an appeal is opened the same answer is taken and the text is sent (`answer-notice.spec.ts`, the `-716` leg).
- An ordinary refusal can be appealed with no time limit; a refusal on suspicion within 90 days (`-291`). Appeals are switched off until `legal_review_status` is cleared.

## E4 — Commands to re-verify

```
git grep -n "NOMINEE_ACT_CLOSED_STATES = " -- packages/domain/src/claim/nominee-lock.ts
# ['denied', 'closed', 'approved', 'settled']
git grep -n "all.some(isOpenClaim) ? null : 'claim_not_open'" -- packages/domain/src/claim/nominee-lock.ts
git grep -n "assertActsOpen(act, ownClaimOf(act, inv))" -- packages/domain/src/claim/nominee-investigation-persist.ts
# several acts, answerNomineePerson among them
git grep -n "NO elapsed-time gate" -- packages/domain/src/claim/appeal-persist.ts
env DATABASE_URL=<a test database> npx vitest run tests/integration/claim/answer-notice.spec.ts -t "Q2 B"   # in packages/domain
```
