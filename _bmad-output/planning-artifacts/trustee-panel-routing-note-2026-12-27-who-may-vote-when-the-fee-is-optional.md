# Trustee Panel — may a member vote in a poll if they joined without paying the joining fee?

> **Status: SENT to the Panel by BigDev, 2026-12-27** (*"note sent"*; channel and time not recorded), as committed at `af5426517`. **⛔ NOT RULED yet.** The question, options and suggestion are frozen from here. One question. It corrects a mistake in our poll note, which you answered on 27 December (S1 to S5, all A). Your other answers stand.
> ⭐ **Nothing is live.** The system is not in production.
> **Checked:** every command in E4 was run on 2026-12-27 on the code at `488072619`, and each result is as stated.

**§0 gate (applied before writing):** the Panel's. It decides which members have a say.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into
> `.decision-log.md` as a new decision id. ⭐ Everything below is then kept **unedited** as the question
> **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** you agreed that every member who has *"joined and paid the joining fee"* may vote; **may a member also vote if they joined while the fee was optional, and did not pay it?**

**Why it cannot be decided without you:** your answer, read word for word, says no. The reason given beside it says yes.

## The one fact that decides it

**In November you ruled that the joining fee is optional until you decide otherwise, and that a person who presses Submit without paying is a member.** After the waiting period they are asked to give to drives like every other member. Our poll note forgot this. It said *"paid the joining fee"*, and beside it, *"everyone who will be asked to give has a say"*. For a member who joined without paying, those two cannot both be true.

*Example.* A new Pariwar has 200 members. 170 joined without paying the fee and 30 paid it. Read word for word, only 30 people may vote on an amount that all 200 will be asked to give.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Every member who has joined, whether they paid the fee or not.** Where the fee is required, nobody has joined until they pay, so nothing changes there. | Everyone who will be asked to give has a say. | Someone can join free, vote, and never give to a drive. |
| **B** | **Only members who have paid the fee,** as the words say. | Only people who have already given the Trust something vote. | While the fee is optional, most members may have no say in what they are asked to give, and a few may answer for everyone. |

**Our reading:** **A** — because the vote is about what members will be asked to give, and these members will be asked too.

---

# What is at stake right now

- **Live today:** nothing.
- **Blocked:** building the polls. Nothing else waits.
- **If nothing is decided:** the polls are not built, because we will not choose between the two readings for you.

---

# How much to trust this note

- **Earlier versions of this question:** S4 in the poll note (P3 in its first version). Both said *"paid the joining fee"*.
- **Corrected in this note:** that mistake. It was ours, not yours.
- **Still uncertain:** the numbers in the example are invented. We do not know how many members will pay an optional fee.

---

# In plain English

We asked you who may vote and wrote it carelessly. Today people can join without paying a fee, and they will be asked to give like everyone else. We suggest that they can vote too.

*If this section and the evidence below ever disagree, the evidence is the record.*

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-11-27-515`** (Trustee-ratified) — **item 1 (Q1 B):** *"**Both optional until you decide otherwise.** *"A person who presses Submit without paying is a member after the same 15-day wait from that day; …"*"* What changes for a person: *"Anyone can join and stay without paying."*
>
> **`2026-12-27-674`** (Trustee-ratified) — **item 4 (S4 A):** *"**Every member who has joined and paid the joining fee,** including those still in their waiting period."* What changes for a person: *"Everyone who will be asked to give has a say."*

**What each answer would change.** A widens S4 A for a member who joined free, by name. B confirms its words and narrows the sentence beside them.

## E2 — What is NOT ratified

How the optional fee is built (`2026-11-28-524`, author-commit). Who may vote in a poll was first put in the poll note.

## E3 — What the code actually does (read at `488072619`, not run)

- The switch is `joining_fee_required`, off by default. Off means the fee is optional.
- While it is off, a member joins with `member.joining_submitted` and enters the waiting period (`lock-in`) without a payment. While it is on, only the payment does that.
- When the waiting period ends, a member whose identity is verified becomes `active` whether or not they paid (`packages/domain/src/member/lock-in-expiry.ts`), and every active member is assigned to a drive each month.

## E4 — Commands to re-verify every claim

```
# E1 — each prints 1
for d in 2026-11-27-515 2026-12-27-674; do grep -c "^### Decision $d:" .decision-log.md; done
# E1 — the quote: prints at least 1
grep -cF 'A person who presses Submit without paying is a member after the same 15-day wait from that day' .decision-log.md
# E2 — prints 1
grep -c '^1. ⭐ \*\*The fee is optional from the start, in every Pariwar.\*\*' .decision-log.md
# E3 — the switch is off by default: prints 1
grep -A1 -E '^  joining_fee_required: \{' packages/domain/src/feature-flags/registry.ts | grep -c "state: 'off'"
# E3 — joining without paying has its own event: prints at least 1
grep -c "member.joining_submitted" packages/domain/src/member/events.ts
```
