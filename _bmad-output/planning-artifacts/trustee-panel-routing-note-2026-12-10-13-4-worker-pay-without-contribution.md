# Trustee Panel routing note — a correction: a field worker's pay should not depend on the member's contributions

> **Status: SENT and RULED 2026-12-10** (`-578`: Q1 A, Q2 C — the block below §0). SENT on BigDev's *"note sent"*. Not recorded: the channel, the send time, and whether the text sent is identical to this
> file as committed at `6412fb7e` (its only version). Owed item (1) — BigDev's read — is not separately recorded; item (2) — E4 on the sending
> tip — was not re-run: the run at writing was on the same decision log and code (`6412fb7e` added only records files). The original status
> line follows.
> **Status (as written): WRITTEN 2026-12-10, ⛔ SENT.** A correction, written for row `13-4` (the officers' "members brought in" page) after your ruling of
> 10 December ([Decision 2026-12-10-577](../../.decision-log.md#decision-2026-12-10-577)). BigDev pointed out the same day that a field
> worker's job ends when the member is approved: the member's contributions have nothing to do with the worker. The condition you have ruled
> on twice came from **our** reading of an old plan, not from you — this note asks you to take it out.
> ⭐ **Nothing has been paid, and nothing is live.** No field worker works in production, the worker's list in their app is switched off, and
> paying workers is not built.
> **Before it is sent, two things are owed:**
> (1) BigDev reads the note. ⛔ No new Hindi is asked: the only worker-facing change proposed REMOVES a line (Q2).
> (2) The commands in E4 are run on the tip the note is sent from; an empty result is a finding.
> E4 was run at writing (2026-12-10, on `b7ce46c1` + the working tree): every command returned results except the one marked EXPECT EMPTY,
> which was empty as expected; every quotation in E1 was found verbatim in `.decision-log.md`. ⛔ This replaces the run on the sending tip.

## §0 — the gate

**It is the Panel's:**
- **Q1** is WHO IS PAID, and it would replace two of your own rulings: on 27 November you ruled *"All three still needed — the identity check,
  the fee within 30 days, and the first contribution"*, and on 10 December you ruled when that first contribution must come.
- **Q2** is what the Trust SHOWS a worker and its officers about a member. You ruled on 6 December that the worker's app shows three steps —
  *"identity checked · joining fee paid · first contribution made"* — and on 27 November that the officers' list shows *"whether their
  identity check and first contribution are done"*.

**Ours, ⛔ asked:** nothing else. If you agree, the page and the worker's app are changed to match; that is building, not a choice.

**Stripped of every reference, the questions read:**
- *"should a field worker be paid once the member is approved and paid the joining fee within 30 days — without waiting for the member's
  first contribution?"*
- *"if so, should the worker's app and the officers' list stop showing the member's first contribution?"*

They are questions about people, ⛔ about code.

---

> ## ✅ RULED 2026-12-10 — [Decision 2026-12-10-578](../../.decision-log.md#decision-2026-12-10-578) (Trustee-ratified)
>
> **Relayed by BigDev, verbatim:** *"by DR and KB / Q1 A, Q2 C"* (Dhiraj Rahul, Kalpana Bharti).
> - **Q1 — A** (our suggestion): a member counts toward a field worker's earnings once their identity is confirmed and they paid the
>   joining fee within 30 days of pressing Submit; contributions play no part. Supersedes `-522` F2 A's third condition and `-577` Q1 B
>   by name. (The system counts; the Trust pays — BigDev's wording, recorded in `-578`.)
> - **Q2 — C** (⛔ our suggestion, which was A): the first contribution is removed from the worker's app and kept on the officers' list.
> ⭐ Everything below is kept **unedited** as the questions **as they were put** ([[feedback_supersede_never_reinterpret]]).

---

# The questions

**In one sentence:** we added the member's first contribution to a field worker's pay by mistake, and ask you to remove it — and to stop
showing it to workers and officers.

**Why it cannot be decided without you:** both are your rulings; only you can replace them.

## The one fact that decides it

**The contribution condition did not come from you.** On 27 November your own words for paying a worker named only the joining fee:
*"For system, build such that field worker will get paid only if member has paid the joining fee within 30 days of joining."* We then read
a line from the old product plan — copied from TSCT — *"first valid contribution in next monthly cycle"* as still applying, and put that
reading to you as our suggestion. You accepted it (27 November) and ruled its timing (10 December). But a field worker's role ends when the
member is approved: they help the person sign up, confirm their identity and pay the joining fee — nothing after that.

---

# Q1 — the worker's pay: remove the first contribution

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Pay on approval and the fee alone.** A worker is paid by the system for a member once the member's identity is confirmed (membership approved) and the member paid the joining fee within 30 days of pressing Submit. The member's contributions play no part. A worker whose member did not pay on time is your own decision, as you ruled on 27 November. *(Our suggestion — BigDev's correction.)* | A worker's pay no longer waits for the member's first monthly cycle, and never depends on what the member does after joining. | A worker is paid for a member who later never contributes. It replaces part of your 27 November ruling and your 10 December ruling. |
| **B** | **Keep the first contribution, as ruled on 10 December:** it must come in the monthly cycle after the one the member joined in. | A worker waits a month or more after the member joins; a member who misses their first cycle never earns the worker anything from the system. | The worker is paid, or not, for something they have no part in after the member is approved. A later piece of work to build the cycle rule. |

**Our reading: A** — **because** the worker's job ends when the member is approved, your own words named only the fee, and the contribution
condition entered from our reading of an old plan line.

---

# Q2 — what the worker's app and the officers' list show (only if Q1 is A)

Today the worker's app (switched off in production) shows each person's three steps: *"Identity checked: yes / not yet"*, the fee line, and
*"First contribution: made / not yet"* (*"पहला योगदान: हो गया / अभी नहीं"*), with a count of first contributions on its home screen. The
officers' list you ruled on 27 November shows *"whether their identity check and first contribution are done"*.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Remove it from both.** The worker sees two steps — identity checked, fee paid; the officers' list shows the identity check and the fee. *(Our suggestion.)* | Neither the worker nor the officers see a member's contributions on these screens. | When you judge a worker whose member did not pay on time, the list no longer tells you whether that member contributes. |
| **B** | **Keep it on both, as information only.** | Unchanged. | A worker may think a contribution affects their pay when it does not; the worker sees a fact about the member that is not their concern. |
| **C** | **Remove it from the worker's app; keep it on the officers' list.** | The worker sees two steps; the officers still see it. | Officers see a fact unrelated to the worker's pay. |

**Our reading: A** — **because** if contributions have nothing to do with the worker, neither the worker nor the list made for paying
workers needs them. ⚠ C keeps a little more for your case-by-case decisions.

---

# What is at stake right now

- **Live today:** nothing. No field worker works in production; the worker's list is switched off; nothing pays workers.
- **Blocked:** the officers' page (row `13-4`) waits for Q1 before its counting is built — BigDev's choice, so that it is not built to a rule
  we expect to remove. Paying workers (row `13-5`) is not started. The worker's app is not live, so nothing a worker sees today changes.
- **If nothing is decided:** your 10 December ruling stands, and the page would be built to it — a contribution in the cycle after joining.

---

# How much to trust this note

- **Earlier versions of this question:**
  - 21 November (the registration-fee note): our suggestion for Q4 already listed *"the identity check and the first contribution"* as
    conditions. You did not take it, and your own answer named only the fee.
  - 27 November: our reading R2 (*"the identity check and the first contribution still apply as specified"*) was put to you as F2, and you
    accepted it.
  - 10 December: we asked only WHEN the first contribution must come (Q1), assuming the condition was right. You answered B. BigDev pointed
    out the mistake the same day.
- **Corrected in this note:** nothing after writing.
- **Still uncertain:** nothing about the facts. Whether a worker should ever be paid for a member who never contributes is exactly what Q1
  asks.

---

# In plain English

A field worker helps a teacher sign up, confirm their identity and pay the joining fee. When the membership is approved, the worker's job is
done. On 27 November you said the worker is paid if the member paid the joining fee within 30 days, and that anything else is your own
decision. We added "and the member's first contribution" from an old plan, you accepted it, and on 10 December you even ruled when it must
come. That was our mistake.

We suggest:
1. **Q1:** pay the worker once the member is approved and paid the joining fee within 30 days — no contribution condition.
2. **Q2:** stop showing the member's first contribution in the worker's app and on the officers' list.

Nothing has been paid and nothing is live. If this summary and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-11-27-515` Q4, the Panel's own words as relayed:** *"Field worker will be paid if member has paid the joining fee, that is for sure,
> but whether they will be paid for bringing member who didn't pay joining fee is out of subject for this system and that will be decided
> later by us, depending on morale of individual field worker. Therefore, we need report that must mention details of member brought in so
> that they can be paid if required. For system, build such that field worker will get paid only if member has paid the joining fee within
> 30 days of joining."* — the note's option A (our suggestion), *"⛔ fee needed — the identity check and the first contribution are
> enough"*, NOT taken.

> **`2026-11-27-515` R2** (our reading, recorded in `-515` as ⛔ ratified; ratified the same day by `-522` F2 A, below): *"Our reading: the identity check and the first
> contribution still apply as specified."*

> **`2026-11-27-522` F2 A** (it ratifies `-515` R2): **All three still needed** — *"the identity check, the fee within 30 days, and the first
> contribution"*. — *"A worker is paid only for a checked, paying, contributing member."*

> **`2026-12-10-577` Q1 B:** *"after they joined in"* — the member's first contribution must come in the monthly cycle after the one they
> joined in; a member who first contributes later never counts for the worker.

> **`2026-12-06-555` Q1** (the worker's app): *"identity checked · joining fee paid · first contribution made"*; the words *"First
> contribution: made / not yet"* — *"पहला योगदान: हो गया / अभी नहीं"* — accepted as put. Kept for an erased person by `2026-12-08-564` Q1 B:
> *"The day they joined and the three steps stay, with no name."*

> **`2026-11-27-522` F3 A** (the officers' list): *"whether their identity check and first contribution are done"*.

## E2 — What is NOT ratified

- That the worker's role ends at approval — BigDev's statement of the Trust's practice (2026-12-10), the premise of Q1 A.
- How "membership approved" maps in the system: the identity check passes (a DigiLocker match, or a trustee's check) — the same "identity
  checked" step the app already shows. ⛔ a new condition.

## E3 — What the code actually does (at `origin/main` `00ed4c26`)

- **The worker's app shows the first contribution:** `apps/mobile/app/(field-worker)/field-worker/people.tsx` (the keys
  `people.first_contribution_made` / `people.first_contribution_not_yet`) and the home count `home.counts_first_contribution`; the step is
  read from the member contribution ledger (`packages/domain/src/member-attribution/read.ts`).
- **The worker's list is switched off:** the flag `field_worker_people_list`, default off (`packages/domain/src/feature-flags/registry.ts`).
- **Nothing pays a worker, and the 30-day fee test is not built:** no code compares a fee payment with the Submit day.
- **The officers' page is not built** (row `13-4`).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-11-27-515\|^### Decision 2026-11-27-522\|^### Decision 2026-12-10-577\|^### Decision 2026-12-06-555\|^### Decision 2026-12-08-564' .decision-log.md
grep -c -F 'For system, build such that field worker will get paid only if member has paid the joining fee within 30 days of joining.' .decision-log.md
grep -c -F 'the identity check and the first contribution are enough' .decision-log.md
grep -c -F 'Our reading: the identity check and the first contribution still apply as specified' .decision-log.md
grep -c -F 'A worker is paid only for a checked, paying, contributing member.' .decision-log.md
grep -c -F 'identity checked · joining fee paid · first contribution made' .decision-log.md
grep -c -F 'The day they joined and the three steps stay, with no name' .decision-log.md
grep -c -F 'whether their identity check and first contribution are done' .decision-log.md
grep -n 'first_contribution_made\|first_contribution_not_yet' 'apps/mobile/app/(field-worker)/field-worker/people.tsx'
grep -n 'counts_first_contribution' 'apps/mobile/app/(field-worker)/field-worker/index.tsx'
grep -n 'field_worker_people_list' packages/domain/src/feature-flags/registry.ts
grep -n 'member_contribution_ledger' packages/domain/src/member-attribution/read.ts
# EXPECT EMPTY (the 30-day fee test is not built; nothing pays a worker):
grep -rn 'paid_at' packages/domain/src/member-attribution packages/domain/src/attribution-code
```
