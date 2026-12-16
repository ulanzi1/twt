# Trustee Panel routing note — 2026-12-15 — when collections are paced in a disaster, which waiting family goes first?

> **Status: WRITTEN 2026-12-15 (`4c2bc93d`); SENT — BigDev, 2026-12-15, verbatim: *"note sent"* (singular; read as the set of five, committed together — ⛔ a per-note record; the channel and the exact time ⛔ recorded). RULED 2026-12-16 — PQ1 B, Decision `-595`** (see the block below). The text below is the text as committed; its "⛔ NOT YET SENT" was true when written. Raised by our Story 14.1 (decision `2026-12-15-594`) — the SECOND of five
> notes (may families be held at all; **this one**; what they are told; a longest hold; who declares). Each can be answered alone; this one
> matters only if the answer to the first allows a hold. ⛔ Member uses the system yet; nothing is live. ⛔ Nothing is blocked: the first
> real disaster window waits on all five answers (our launch roster, Row 68).

## §0 — the gate

**It is the Panel's:** the ORDER in which held families get their collection — that decides which family the Trust makes wait, and
for how long. **Split out and ⛔ asked — ours (decision `-594`):** the order is one small, named piece of the build, so whatever you
choose replaces it in one place; claims are still locked and checked in the system's own internal order (a safety matter, ⛔ a
fairness one). **Stripped of every reference:** *"if only five collections may open this month and twelve families are waiting, which
five go first?"*

---

> ## ✅ RULED 2026-12-16 — PQ1 B (Decision [`2026-12-16-595`](../../.decision-log.md#decision-2026-12-16-595))
>
> **By DR and KB (Dhiraj Rahul, Kalpana Bharti), relayed by BigDev — verbatim as relayed: *"family-order / option B"* (in the relay *"by DR and KB / family-order / option B / family-told / none is ok / longest-hold / option A / may families be held / option B / who declares / option B"*).**
> - **B — first filed, first served** — the day the family's claim was filed (what Story 14.1 builds, an INTERIM). **A**, **C** and **D** are ⛔ built.
>
> **What the ruling does ⛔ cover:** the same-day rulebook rule stays ⛔ applied. **What it supersedes:** nothing — it RATIFIES the interim. The build already equals B (`orderClaimsForDisasterBudget`, `disasterPriorityOrderBy`); the word "INTERIM" on them is owed an annotation, ⛔ a behaviour change.
>
> ⭐ Everything below is kept **unedited** as the question **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** when the trustees cap how many families' collections open each month, in what order are the waiting families
served?

**Why it cannot be decided without you:** whichever order is chosen, some family waits longer than another. That is fairness between
families, which is yours.

## The one fact that decides it

**Your rulebook's only ordering rule covers deaths on the SAME day, and nothing in the system applies it today.** Most disasters — a
flood, an epidemic — spread deaths over many days, so that rule cannot order most of the families a hold would affect.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Earliest death first**; deaths on the same day ordered by the rulebook's contribution-record rule | The family whose member died first goes first | "Record" needs a defined measure nobody has set; the date of death is stored encrypted and would be read at every commit |
| **B** | **First filed, first served** — the day the family's claim was filed (what Story 14.1 builds, an INTERIM) | The family that filed first goes first | The same-day rule is ⛔ applied; a family that filed late (grief, paperwork) waits longer; a claim filed EARLIER but approved AFTER a hold began goes ahead of families already waiting — "first filed", ⛔ "first held" |
| **C** | **The order the trustees approved the claims** | The family approved first goes first | A family's place depends on how fast staff worked on their claim |
| **D** | **The trustees choose each month** | The trustees pick which families go | Discretion invites the appearance of favour; more screens; a family can be passed over month after month |

**Our reading:** **B** — **because** it needs no decryption and no new measure, and neither staff speed nor anyone's discretion decides
a family's place; the product plan also rejected ranking members by their circumstances, for "equal treatment". ⚠ It is built as an
INTERIM so the system can run; any other answer replaces it in one place.

---

# What is at stake right now

- **Live today:** nothing — no member uses the system, and no window can be declared in production.
- **Blocked:** nothing is built or merged on your answer; only the FIRST real disaster window waits on it.
- **If nothing is decided:** no window is declared; nothing waits; the order never applies.
- **Every note from this story also states:** successive windows can extend a hold with no built-in end; a held claim can still be
  looked at again (a trustee vote, a correction, or the closure of a death already paid) for as long as it is held; the cap trades
  time for amount; and "two different accounts" is what the system proves when two people sign — ⛔ two different people.

---

# How much to trust this note

- **Earlier versions of this question:** the story's first draft treated "first filed" as a build choice. A review found the rulebook's
  same-day ordering rule and that families' order is a fairness question — so it is put to you, and B stays an interim.
- **Corrected in this note:** nothing since writing.
- **Still uncertain:** whether "record" in the same-day rule means years of membership, payments made, or something else — only you or
  the rulebook's authors can say; option A needs it defined.

---

# In plain English

If only so many collections may open each month, someone has to decide who goes first. The rulebook has an ordering rule, but only for
members who died on the same day — most disasters are spread over weeks. We have built "first filed, first served" for now, because it
is simple, needs nothing secret to be opened, and nobody's speed or choice decides a family's turn. Its weakness: a family that was
slow to file waits longer. Please choose the order; we will put it in.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> ⛔ No ruling covers the order of held claims, or any order among approved claims at commit.

## E2 — What is NOT ratified

- **Niyamavali** (DRAFT rulebook, paraphrased): §5.4 R9(A) — for deaths on one date, an ordering rule keyed to each member's
  contribution record. It is SEEDED in the system only as a reason to send a claim to a trustee vote (clause `niy.special-death.r9-a`,
  outcome "route to R9 voting"), and even that cannot fire: its input fact is defined only inside the rules engine (`special-death.ts`) and the seed — ⛔ production code produces it.
  The PRIORITY half is ⛔ built anywhere.
- **PRD addendum RA-14** (spec prose): rejected *"SC-7 rare-context member prioritization"* — *"Equal treatment"* / *"Fairness."*
- **PRD FR-43**: multiple deaths on the same date go to the trustee voting workflow — a claim sent to a trustee vote is ⛔ committable,
  so it sits OUTSIDE any cap until the vote ends.
- Decision `-594` item 3 (author-commit): option B as an INTERIM, one pure function, swapped in one place.

## E3 — What the code actually does

- Today the commit takes approved claims in the order of their internal random id (`.orderBy(claims.claimCaseId)`) — chosen for lock
  order, ⛔ fairness. With no cap, order does not decide who waits; with a cap it would.
- As Story 14.1 builds it (decision `-594`; ⛔ merged when this note was written): under an active window, candidates are chosen by `orderClaimsForDisasterBudget` (earliest `claims.created_at`
  — the filing instant — then the internal id), and still locked and checked in internal-id order.
- The date of death is stored encrypted (`claim_death_certificate_reviews.accepted_date_ciphertext`); the reading machine leaves it
  empty in v1, so the accepted date comes from a staff review.

## E4 — Commands to re-verify every claim

```
grep -n "niy.special-death.r9-a" packages/domain/seed/niyamavali-v1-clauses.sql
grep -rln "multiple_deaths_same_date" packages apps | grep -v node_modules
grep -n "RA-14" _bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/addendum.md
grep -n "orderBy(claims.claimCaseId)" packages/domain/src/claim/state-trustee-decision-persist.ts
grep -n '^### Decision .*-594' .decision-log.md
```
