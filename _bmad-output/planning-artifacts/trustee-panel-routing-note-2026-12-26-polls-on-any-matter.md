# Trustee Panel — addition to the poll note: may polls be about other matters too, not only the amount?

> **Status: READY TO SEND, 2026-12-26, ⛔ NOT SENT** (BigDev reads it and sends it). It adds to the note *"may members be asked, by a poll, what the contribution amount should be?"* (questions P1 to P4), which is sent and not answered yet. **Please answer both together.**
> ⭐ **Nothing is live.** The system is not in production.
> **Checked:** every command in E4 was run on 2026-12-26 on the code at `488072619`, and each result is as stated. If it is sent on a later day, run them again first.

**§0 gate (applied before writing):** the three questions are the Panel's. They decide what members are asked about, who approves the question, and who decides afterwards. **Split out and ⛔ asked (ours):** how the polls are built.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into
> `.decision-log.md` as a new decision id. ⭐ Everything below is then kept **unedited** as the question
> **as it was put** ([[feedback_supersede_never_reinterpret]]).

---

# The question

**In one sentence:** the last note asked about polls on the contribution amount; **may members also be asked about other choices the Trust faces, with the question written by the Pariwar Admin and approved by a trustee?**

**Why it cannot be decided without you:** it decides which of the Trust's choices members have a say in, and who puts the question to them.

## The one fact that decides it

**These choices are tied together, so a poll on the amount alone can mislead.** One drive opens for each approved claim, and each member gives to one drive a month. If more drives open in a month, the same members are shared among more families, and each family receives less.

*Example, with round figures.* 1,000 members give ₹310 each, and 30 families are waiting.

| Choice | How long the last family waits | What each family receives, if everyone gives |
|---|---|---|
| Keep the pace: 5 drives a month | 6 months | 200 members × ₹310 = ₹62,000 |
| More drives: 10 a month, same amount | 3 months | 100 members × ₹310 = ₹31,000 |
| More drives: 10 a month, at ₹400 | 3 months | 100 members × ₹400 = ₹40,000 |

A member asked only *"should families wait less?"* would say yes. The same member may choose differently after seeing that each family would then receive half.

---

# What you are choosing between

### R1 — What may a poll be about?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Any general choice the Trust faces,** such as the amount, how many drives open in a month, or whether to keep the present pace. **Never about a particular member, family or claim.** | Members are heard on the choices that affect them. | Some of these choices are hard to explain in a few lines. Members who are paying vote on how long other families wait, and those families have little say. |
| **B** | **Only the contribution amount,** as in the last note. | Members are asked one simple thing. | The amount is only half of the choice, so the answer can mislead. |

**Our reading:** **A** — because the choices belong together. The line about particular people matters most: whether one family is helped must never be put to a vote.

### R2 — Which polls must a trustee approve before they open?

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Every poll.** The Pariwar Admin writes it. One trustee reads the question, the choices and what each choice would mean, and approves it or sends it back. | No member is asked anything a trustee has not seen. | More reading for you, even for small polls such as "was the app easy to use?" |
| **B** | **Only polls about a decision.** Simple feedback polls open without a trustee. | Small polls open sooner. | The Pariwar Admin decides which kind it is, so a real decision could be asked about without you seeing it. |

**Our reading:** **A** — because it is one simple rule with no way around it.

### R3 — After a poll, who decides?

For the amount, the last note already proposes two trustees. This is about the other matters. Today, for example, the Pariwar Admin alone decides how many drives open in a month, when approving the claims.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Two trustees, for anything that was put to a poll.** | Members know that the trustees themselves answered them. | You take on some decisions that a Pariwar Admin makes alone today. |
| **B** | **Whoever decides that matter today.** | Decisions can be quicker. | A Pariwar Admin could write the poll and then decide alone what to do with the result. |

**Our reading:** **A** — because the person who wrote the question should not be the only one to act on the answer.

---

# What this changes in the last note

- **P1** (may members be asked?) stays as asked. R1 says about what.
- **P2** (who chooses the four amounts?) is covered by **R2** if you choose A there: a trustee then approves every poll whole, with its choices. If you choose R2 B, a poll about the amount follows your answer to P2.
- **P3** (who may vote) and **P4** (what members see, and your one sentence of reason) would apply to every poll about a decision, not only the amount.

**This is how we would build it** *(no ruling needed; please tell us if it does not suit you)*:

- Usually up to four choices, and each carries one short line saying what it would mean for members and for families.
- The trustee is shown a reminder to check two things: that each choice is something the Trust can really do, and that no particular person can be recognised in the question.
- A poll never changes anything by itself.

---

# What is at stake right now

- **Live today:** nothing.
- **Blocked:** building the polls. The second approval of the amount (the first note) does not wait for this.
- **If nothing is decided:** polls stay as they are: the app can ask members any question, no trustee has to approve it, members see no result, and nothing follows from it.

---

# How much to trust this note

- **Earlier versions of this question:** the last note, sent today, asked only about the amount. That was too narrow, and BigDev widened it the same day.
- **Corrected in this note:** nothing in the last note is wrong. P2 is folded into R2 as explained above.
- **Still uncertain:** (1) the figures in the example are round numbers, and not everyone will give, so real amounts will be lower; (2) some choices members might like cannot be done in the app today, for example each member giving to two drives in a month; (3) we do not know how many members will vote.

---

# In plain English

If we ask members only about the amount, we ask half a question. Opening more drives shortens the wait but gives each family less, unless members give more. So we suggest that polls may be about any general choice, that each choice says plainly what it would mean, that one trustee approves every poll before members see it, and that two trustees decide afterwards. No poll may ever be about one person or one family.

*If this section and the evidence below ever disagree, the evidence is the record.*

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified

No ruling covers what a poll may be about or who approves one. The rulings on the amount are quoted in E1 of the last note and are not touched here. R3 A would add a step to decisions a Pariwar Admin makes under `cycle.freeze`; it applies only when a poll was held.

## E2 — What is NOT ratified

- That a poll only collects views: Story 10.15, LBD-1 and Escalation 2, a build rule.
- How the work is divided: `2026-12-26-671`, author-commit (row `7-22`; `7-21` keeps only the second approval).

## E3 — What the code and the plan say (read at `488072619`, not run)

- **One drive per approved claim, one drive per member:** PRD FR-13 (*"the engine creates one pool per approved claim"*) and FR-14 (*"Every active member is assigned to exactly one pool for the cycle"*); `packages/domain/src/pool/spawn.ts`, `assign.ts`. There is no separate setting for the number of drives: it is the number of claims approved for that month.
- **Who approves the month's claims:** the holder of `cycle.freeze`, which is in one role bundle, `pariwar_admin` (`super_admin` holds every key).
- **Polls today:** any question; up to 20 questions, 2 to 10 choices each; written by a holder of `survey.manage`. Before it opens, someone other than the writer signs off its **tone**. That person need not be a trustee.
- **The example's arithmetic:** 30 families ÷ 5 a month = 6 months, ÷ 10 = 3 months; 1,000 ÷ 5 = 200 members, ÷ 10 = 100.

## E4 — Commands to re-verify every claim

```
# E2 — prints 1
grep -c '^### Decision 2026-12-26-671:' .decision-log.md
# E3 — each prints 1
grep -cF 'the engine creates one pool per approved claim' _bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md
grep -cF 'Every active member is assigned to exactly one pool for the cycle' _bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md
# E3 — one role bundle holds the monthly approval: prints 1
grep -cE '^ +CYCLE_FREEZE,' packages/domain/src/rbac/roles.ts
# E3 — one role bundle writes polls: prints 1
grep -cE '^ +SURVEY_MANAGE,' packages/domain/src/rbac/roles.ts
# E3 — up to 20 questions: prints 1
grep -c 'MAX_QUESTIONS_PER_SURVEY = 20;' packages/domain/src/surveys/limits.ts
```
