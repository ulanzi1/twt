# Trustee Panel — when the person a field worker cannot reach has left the Trust (one question)

> **Status: WRITTEN 2026-12-29, ⛔ NOT SENT** (BigDev sends). Written by the code review of Story 13.6a, under decision `2026-12-29-725` (author-commit).
> **It blocks no build.** The cautious answer (A) is built. Using the list with real people waits for your answer.
> **Nothing is live.** The system is not in production.

**§0 gate (applied before writing):** the question is the Panel's: who sees the phone number of a person who has left the Trust.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ Nothing is recorded here yet.

---

# The question

**In one sentence:** when a field worker has said they cannot reach a person, and that person has since left the Trust, may an officer still see them on the list and see their phone number?

**Why it cannot be decided without you:** it is whether the Trust uses a former member's phone number.

## The one fact that decides it

On 29 December you allowed the officer to see a person's full number, *"only while the worker's question is open"*. Neither our note nor your answer said anything about a person who leaves the Trust while it is open. The Trust still holds their number after they leave.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **They leave the officers' list.** No officer sees them there or sees their number. This is what we have built for now. | A person who left is not called because a worker lost touch. | The worker's question is never answered. The worker is not told why, and their screen does not change. It still counts toward the worker's 25 open ones, until the person's name leaves the worker's list or the worker takes it back. |
| **B** | **Nothing changes when they leave.** The officer may see the number and record an answer, as for a member. | A person who left may get a call from the Trust. | The Trust uses a former member's number for a purpose they were never told of. |
| **C** | **They stay on the list, without the number.** The officer can close the line. | Their number is not shown. | An officer still sees the name of a person who left, and has no way to reach them. A little more to build. |

**Our reading:** **A** — because the officer looks in order to help the Trust's own member, and a person who has left is no longer one.

---

# What is at stake right now

- **Live today:** nothing. The system is not in production.
- **Blocked:** nothing in the build.
- **If nothing is decided:** A stays: the person is left off the officers' list.

---

# How much to trust this note

- **Earlier versions of this question:** none. Our note of 29 December (five questions) did not raise it; a code review found it afterwards.
- **Corrected in this note:** option A's cost left out that the line still counts toward the worker's 25; added the same day, before sending.
- **Still uncertain:** how often this will happen: nothing is live. This question is only about the *"cannot be reached"* list. The worker's own list and the officers' *"Members brought in"* page also show the name of a person who has left, for the same time as before (read from the code, not tried); we have changed neither and ask nothing about them here.

---

# In plain English

A field worker says they cannot reach someone they brought in. Before an officer looks, that person leaves the Trust. We have taken them off the officers' list, so no one sees their number or calls them. We suggest you keep it that way (**A**). If this section and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-29-722` item 2 (Q2 A), as put:** *"**The officer may see the full number,** one press at a time, each showing recorded, only while the worker's question is open. The same way as for the identity check."*

## E2 — What is NOT ratified

- Any use of a withdrawn member's name or number on this list. `-722` widens `-522` F3 A for the list of people a worker cannot reach and names no one who has left.

## E3 — What the code does

- One rule decides the list, its count, the answer and the number (`listedSql`, `packages/domain/src/field-worker/reach-check.ts`). It leaves off a person who is erased, removed, reported dead and, since `-725`, withdrawn.
- Withdrawal does not erase the mobile number: only an erasure request does (`anonymizeMember`; the withdrawal module does not call it).
- The check itself is kept, and the person's data download still shows it.

## E4 — Commands to re-verify every claim

```
grep -c "only while the worker's question is open" .decision-log.md                  # at least 1
grep -c "NOT IN ('anonymized', 'withdrawn')" packages/domain/src/field-worker/reach-check.ts  # 1
grep -c "anonymizeMember" apps/api/src/modules/withdrawal/handlers.ts               # 0
grep -c "member.withdrawal_completed" apps/api/src/modules/withdrawal/handlers.ts   # at least 1
```
