# Trustee Panel — after a poll, does the app tell members that the trustees decided?

> **Status: SENT to the Panel by BigDev, 2026-12-30** (*"note sent"*; channel and time not recorded), as committed at `233001862`. **Not ruled yet.** The question, options and suggestion are frozen from here. One question, about words only. Your answers of 27 December on polls (S1 to S5) stand.
> ⭐ **Nothing is live.** The system is not in production, and the new polls are not built yet.
> **Checked:** every command in E4 was run on 2026-12-30 on the code and records at `0ef380708`, and each result is as stated.

**§0 gate (applied before writing):** the Panel's. It changes what members are told, against a sentence in an option you approved. **Not asked (ours):** every other word on the poll pages.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.**

---

# The question

**In one sentence:** when members read the decision after a poll, **should the app say that the trustees made it, or is *"Our decision"* enough?**

**Why it cannot be decided without you:** you approved an option that said members would know it was you. The words we now plan do not tell them.

## The one fact that decides it

**On 27 December you chose that two trustees decide after every poll. Beside that option, our note said: *"Members know that the trustees themselves answered them."*** The words now planned never mention the trustees. Two trustees still decide. Only what members read is different.

*What a member would read, with the words now planned:*

| When | Words |
|---|---|
| Before voting | *"This poll asks for your view."* |
| When voting has ended | *"Voting has ended. The decision will be published soon."* |
| When you have decided | *"Our decision: the choice with the most votes"*, or only *"Our decision"* |
| If you chose differently | *"This is not the choice with the most votes. The reason: …"* |

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Name the trustees on the decision:** *"The trustees' decision"* / *"ट्रस्टियों का निर्णय"*. | They read who decided when they read the decision. Your names are not shown. | Before voting, they are not told that the trustees will decide. If the decision is unpopular, members know whom to ask. |
| **B** | **"Our decision"** / *"हमारा निर्णय"*, and no mention of the trustees. | They read the decision as the Trust's own. | They are not told who decided. Some may think the staff did, or that the votes alone did. It is less than the sentence you approved. |
| **C** | **Name the trustees on the decision, as in A, and also before voting:** *"This poll asks for your view. The trustees decide."* / *"यह मतसंग्रह आपकी राय जानने के लिए है। निर्णय ट्रस्टी करते हैं।"* | They know from the start that the poll does not decide by itself. | One more line to read. Some may feel their vote matters less, and not vote. |

**Our reading:** BigDev proposes **B**. **A** is closest to the sentence you approved. If you have no strong view, choose **A**, because then nothing you approved changes.

---

# What is at stake right now

- **Live today:** nothing. No member has seen these words.
- **Blocked:** nothing. The polls will be built with the words of **B**; changing them later is a small change. Please answer before the first real poll.
- **If nothing is decided:** members would read *"Our decision"*, and the sentence you approved would not be true.

---

# How much to trust this note

- **Earlier versions of this question:** none. Our poll note of 26 December did not ask it. It told you, below the questions, that the poll says *"that the trustees decide"*. That line has been taken out since.
- **Corrected in this note:** nothing.
- **Still uncertain:** we do not know how members will understand *"Our"*. No member has been asked.

---

# In plain English

You agreed that two trustees decide after every poll, and that members would know it. We then made the words shorter, and the trustees dropped out of them. Nothing changes in who decides. Please tell us whether members should read that it was you. If you are not sure, we suggest saying it.

*If this section and the evidence below ever disagree, the evidence is the record.*

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-27-674`** (Trustee-ratified) — **item 3 (S3 A):** *"**Two trustees, for anything that was put to a poll.** They may choose something else than most members did."* What changes for a person, as put: *"Members know that the trustees themselves answered them."*
>
> **`2026-12-27-674`** — **item 5 (S5 A):** *"After you decide: your decision, and one short sentence of reason if it is not what most members chose."*

**What each answer would change.** A and C keep item 3 whole. B narrows, by name, its "what changes for a person" sentence; that two trustees decide stands. No answer touches item 5.

## E2 — What is NOT ratified

- That the poll itself says *"that the trustees decide"*: told in the poll note under *"This is how we would build it (no ruling needed …)"*. Not in item 7's list of what was told.
- The words of B: `2026-12-30-730` (author-commit, BigDev), its three dated lines.
- That trustees' names are not shown to members: a build choice of Story 7.22 (AC 11).

## E3 — What the code actually does (read, not run)

- Story 7.22 is not built. Its words are in the story file, M1, M6, M7a, M7b and M8.
- The polls that exist today (Story 10.15) show members no result and no decision. They say *"A poll does not decide anything on its own"* (`packages/i18n/locales/en/polls.json`). M1 replaces that line.

## E4 — Commands to re-verify every claim

```
# E1 — each prints 1
grep -c "^### Decision 2026-12-27-674:" .decision-log.md
grep -c 'What changes for a person, as put: \*"Members know that the trustees themselves answered them."' .decision-log.md
# E1 — the same sentence in the note as sent: prints 1
grep -c 'Members know that the trustees themselves answered them.' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-contribution-amount-member-poll.md
# E2 — the line below the questions: prints 1
grep -c 'The poll says that it asks for their view and that the trustees decide.' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-26-contribution-amount-member-poll.md
# E2 / E3 — the words now planned, M1, M6, M7a, M7b, M8: prints 5; how many of them say "trustee": prints 0
F=_bmad-output/implementation-artifacts/7-22-polls-approved-by-a-trustee-with-results-members-see.md
grep -cE '^\| M(1|6|7a|7b|8) \|' $F
grep -E '^\| M(1|6|7a|7b|8) \|' $F | grep -ciE 'trustee|ट्रस्टी'
# E3 — today's line: prints 1
grep -c 'A poll does not decide anything on its own' packages/i18n/locales/en/polls.json
```
