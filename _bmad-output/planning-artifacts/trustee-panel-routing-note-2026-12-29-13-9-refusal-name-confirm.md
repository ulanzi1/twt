# Trustee Panel — after "This wasn't me": the officer sees the person's name. Also their mobile number, and for how long? (two short confirms)

> **Status: RULED — relayed by BigDev 2026-12-29, Decision `2026-12-29-710` (Trustee-ratified, DR + KB): Q1 A, Q2 A.** Earlier status lines follow, unedited.
>
> **Status: SENT 2026-12-29** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this file as committed at `d8b2f3a7d` (E4 re-run after the send, all as
> stated). ⛔ Ruled yet; frozen from here. This status line was added AFTER the send — it was never shown to the Panel.
>
> **Status (as written): WRITTEN 2026-12-29, ⛔ NOT SENT** (BigDev sends). It follows your answer to question 7 of the note on field workers' registrations (decision `2026-12-29-709`).
> **It does not hold up the building.** Turning the feature on for real people waits for it. ⭐ **Nothing is live.**

**§0 gate (applied before writing):** what the Trust tells an officer about a person, and how long it keeps that. **Split out and decided by us:** where the officer sees it, and that each showing is
recorded.

---

> ## ✅ PANEL RULED — relayed 2026-12-29, Decision `2026-12-29-710` (Trustee-ratified, DR + KB)
>
> *"by DR and KB / Q1 A, Q2 A"*. ⭐ Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** you ruled that when someone presses **"This wasn't me"**, the officer is told the person's name too; may the officer also see their **mobile number**, and is it right that
both disappear after 30 days?

**Why it cannot be decided without you:** both are about a person who refused, and may never join.

## The one fact that decides each

- **Q1 — the mobile number:** the name we hold is the one the **worker typed**. If the worker mistyped the number, the name belongs to someone else, and only the number leads to the person who refused.
- **Q2 — how long:** the text we send says *"Deleted in 30 days if not finished"*.

---

# What you are choosing between

## Q1 — What does the officer see about the person?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The name the worker typed, and the mobile number.** The officer opens them with a press, and each showing is recorded. | The officer can call and ask what happened. | Someone who said no may get a call from the Trust. An officer sees the number of a person who never joined. |
| **B** | **The name only**, exactly as you ruled. | Nobody calls them. | The officer cannot ask what happened, and with a mistyped number the name is not even theirs. |

**Our reading:** **A** — **because** a name alone does not let the officer find out whether the worker did something wrong. *Built this way until you answer; not live.*

## Q2 — How long does the officer see them?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Until 30 days after the worker started the registration.** Then the name and number are deleted; the worker and the day stay. | It ends when our text said it would. | An officer who looks late sees no name. If the person refuses on day 29, the officer has one day. |
| **B** | **As long as the notice is kept.** | Their name stays with the Trust with no end date. | We would be keeping details about someone who refused, after telling them 30 days. |

**Our reading:** **A** — **because** it keeps our word to the person. *Built this way until you answer.*

---

# What is at stake right now

- **Live today:** nothing.
- **If nothing is decided:** the feature stays switched off.

**For your information — no answer needed (say if you disagree):**
- Before they confirm, the person is told that the officer will see the name the worker typed and their mobile number, and until which day.
- The email to the officer names no one, as today. It only says there is something to look at.
- If the worker had already stopped the registration, the name is gone, and the officer sees only the number.
- **A cost of your answer to question 8 that our note did not spell out:** if the worker mistyped the number, and its owner presses Continue, sends some screens and only then refuses, those screens are
  about **someone else**, and they stay under that number with no end date. We think it will be rare. Tell us if you want those screens deleted.

---

# How much to trust this note

- **Earlier version of this question:** question 7 of the 26 December note (version 2). It offered to tell the officer nothing about the person; you added the name.
- **Still uncertain:** how often numbers are mistyped, or this button is pressed: nothing is live and there is no data. Whether the law lets the Trust keep a refusing person's name and number for these days
  is with counsel.

---

# In plain English

We suggest that the officer sees the name the worker typed and the mobile number (1), and that both are deleted 30 days after the registration was started (2). If this section and the evidence below
disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-29-709` (Trustee-ratified), as relayed:** *"Q7 A + tells the person name"*. **Q8 — A:** *"**Their sign-in stays** (their number, and, after Continue, any screen they had already sent on)"*.
>
> **`2026-11-27-522` (Trustee-ratified), D2 A:** *"a **"This wasn't me"** button deletes it at once and tells the District Admin, for information"*.

## E2 — What is NOT ratified

- The mobile number, and any period. BigDev chose both on 2026-12-29 (*"Officer sees name and mobile"*; *"Until the draft's day 30"*), recorded in `-709` as theirs, ⛔ the Panel's.

## E3 — What the code does

- Nothing of this is built. A notice to an officer today holds ⛔ name and ⛔ number, and its email has one variable, the link (ADR-0045).

## E4 — Commands to re-verify every claim

```
grep -cE "^### Decision 2026-12-29-709:" .decision-log.md      # 1
grep -c "Q7 A + tells the person name" .decision-log.md      # at least 1
grep -c "deletes it at once and tells the District Admin" .decision-log.md      # at least 1
grep -nE "ciphertext|mobile" packages/domain/src/schema/field_worker_notices.ts      # one comment line only, which says it holds neither
grep -n "ONLY variable" docs/adr/ADR-0045-field-worker-move-notice-email.md      # the link
```
