# Trustee Panel routing note — 2026-12-15 — is there a longest time a family may be held before their collection must open?

> **Status: WRITTEN 2026-12-15 (`4c2bc93d`); SENT — BigDev, 2026-12-15, verbatim: *"note sent"* (singular; read as the set of five, committed together — ⛔ a per-note record; the channel and the exact time ⛔ recorded). RULED 2026-12-16 — PQ3 A, Decision `-595`** (see the block below). The text below is the text as committed; its "⛔ NOT YET SENT" was true when written. Raised by our Story 14.1 (decision `2026-12-15-594`) — the FOURTH of five
> notes (may families be held at all; the order; what they are told; **this one**; who declares). Each can be answered alone; this one
> matters only if a hold is allowed. ⛔ Member uses the system yet; nothing is live. ⛔ Nothing is blocked: the first real disaster window
> waits on all five answers (our launch roster, Row 68). Story 14.1 builds ⛔ limit.

## §0 — the gate

**It is the Panel's:** a promise to a family — "your collection will open by …" — is what the Trust owes them. **Split out and ⛔
asked — ours:** a window lasts at most 12 months and a proposal goes stale after 7 days; those are SAFETY limits that force a fresh
two-account act, and they promise a family ⛔ thing (a new window can follow the last). **Stripped of every reference:** *"how long can
a family be kept waiting?"*

---

> ## ✅ RULED 2026-12-16 — PQ3 A (Decision [`2026-12-16-595`](../../.decision-log.md#decision-2026-12-16-595))
>
> **By DR and KB (Dhiraj Rahul, Kalpana Bharti), relayed by BigDev — verbatim as relayed: *"longest-hold / option A"* (in the relay *"by DR and KB / family-order / option B / family-told / none is ok / longest-hold / option A / may families be held / option B / who declares / option B"*).**
> - **A — no limit; the trustees judge each window.** **B** (a stated longest hold) and **C** (a longest hold that needs a fresh Panel decision) are ⛔ built.
>
> **What the ruling does ⛔ cover:** it is ⛔ a promise to a family of a date. **What it supersedes:** nothing. Story 14.1 is A as built (a window lasts at most 12 months — a safety limit, ⛔ a promise — and a new window can follow the last).
>
> ⭐ Everything below is kept **unedited** as the question **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** is there a longest time an approved family may be held before their collection must open?

**Why it cannot be decided without you:** a limit is a promise to families, and it can collide with the pacing the hold exists for.
Weighing those is yours.

## The one fact that decides it

**Nothing in the rulebook, the deed or any ruling limits how long the Trust may take to open a collection, and a new window can follow
the last** — so, as Story 14.1 builds it, a hold has ⛔ built-in end.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **No limit** — the trustees judge each window | A family's wait depends on each window the trustees declare | A family can wait many months with nothing to point to |
| **B** | **A stated longest hold** (for example a number of months), after which a held claim's collection opens regardless of the cap | A family has a date to point to | In a large disaster the cap is overridden for those families and the pacing is lost for them |
| **C** | **A longest hold that, when reached, needs a fresh Panel decision** rather than opening automatically | The trustees look again at each family that reaches it | One more act, at the worst time; a family may still wait while you meet |

**Our reading:** **B** — **because** a family then has a date to point to, and keeping the promise needs no further act. If you choose
B or C, please also say the length; building it is a separate piece of work with its own row.

---

# What is at stake right now

- **Live today:** nothing — no member uses the system, and no window can be declared in production.
- **Blocked:** nothing is built or merged on your answer; only the FIRST real disaster window waits on it.
- **If nothing is decided:** no window is declared; nobody is held.
- **Every note from this story also states:** successive windows can extend a hold with no built-in end; a held claim can still be
  looked at again (a trustee vote, a correction, or the closure of a death already paid) for as long as it is held — a longer hold is a
  longer time in which that can happen; the cap trades time for amount; and "two different accounts" is what the system proves when
  two people sign — ⛔ two different people.

---

# How much to trust this note

- **Earlier versions of this question:** the story's first draft had ⛔ such question; a review noticed that the 12-month window limit
  could be read as a promise to families, which it is not — so the question is put here.
- **Corrected in this note:** nothing since writing.
- **Still uncertain:** what length would be humane yet still let a hold work in a large disaster — we have no model of it.

---

# In plain English

As Story 14.1 builds it, a family could wait as long as the trustees keep declaring windows. Nothing in the rules says how long is too long. We
suggest a stated longest wait, after which a family's collection opens whatever the cap — so every family has a date. It costs some of
the pacing in a very large disaster. Please decide whether there should be a limit, and if so, how long.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> ⛔ No ruling sets a time by which a collection must open.

## E2 — What is NOT ratified

- **Niyamavali** (DRAFT, paraphrased): §4.1 — a Pool is opened on a verified event; ⛔ time limit stated.
- **Trust Deed** (DRAFT) Cl. 10(a): the Board *"may"* open a Pool — ⛔ deadline.
- Decision `-594` item 6 (author-commit): 12-month window and 7-day proposal limits are SAFETY bounds; *"they promise a family nothing
  (a maximum hold is PQ3)"*.

## E3 — What the code actually does

- As Story 14.1 builds it (decision `-594`; ⛔ merged when this note was written): a window has `expected_duration_months` 1–12; a successor window can be declared (two accounts) to follow
  it, and inherits the month's usage only when it supersedes a running window. A held claim stays `state_trustee_approved`, with ⛔ age
  limit anywhere.
- A held claim stays reversible: a trustee vote (R9), a correction return, and the closure of a death already paid can all still reach
  a claim in that state.

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision .*-594' .decision-log.md
grep -n "still reversible by R9" packages/domain/src/claim/one-payment-per-death.ts
```
