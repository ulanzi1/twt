# Trustee Panel routing note — a joining checklist in the field worker's app, so the worker can see where a person is stuck

> **Status: SENT and RULED 2026-12-10** — SENT on BigDev's *"checklist note sent"*; RULED by `-579` (Q1 A, Q2 A, Q3 A, Q4 A — the block
> below §0). Not recorded: the channel, the send time, and whether the text sent equals this file at `24c25aae`. E4 was ⛔ re-run on the
> sending tip before the send; it was re-run at recording (2026-12-10, `400b5712`): every command returned results. ⚠ **The note as sent
> contains an error** — see the ruling block. The original status line follows.
> **Status (as written): WRITTEN 2026-12-10, ⛔ SENT.** Written at BigDev's request (*"write the note. I think show the checklist which get green tick as
> member progress"*), for the field worker's own app (row `13-3b`, built, switched off in production).
> ⭐ **Nothing is live.** The worker's list of people is switched off (`field_worker_people_list`); no field worker works in production.
> **Before it is sent, two things are owed:**
> (1) **BigDev reads the Hindi** in the table under Q1, Q3 and Q4 (new worker-facing words). ✅ **DONE 2026-12-10** — BigDev: *"Hindi is ok"*
> (all seven new lines as written, unchanged).
> (2) The commands in E4 are run on the tip the note is sent from; an empty result is a finding.
> E4 was run at writing (2026-12-10, on `3b3f6933` + this file): every command returned results; every quotation in E1 was found
> verbatim in `.decision-log.md`. ⛔ This replaces the run on the sending tip.

## §0 — the gate

**It is the Panel's:** every question here is what the Trust SHOWS a paid recruiter about a person. On 6 December you ruled exactly what
the worker's app shows — the person's name and join date for four months, and three steps: *"identity checked · joining fee paid · first
contribution made"* ([`-555`](../../.decision-log.md#decision-2026-12-06-555)). Each question below would add to it.

**Ours, ⛔ asked:** how the list is drawn (ticks, order, colours), and the person's own "Continue joining" button (told, T2).

**Stripped of every reference, the questions read:**
- *"may a field worker see a tick for each joining step a person has done, so they know where the person is stuck?"*
- *"may they see the person's name before the person presses Submit?"*
- *"may they see why an identity check is not yet done?"* and *"how many of the 30 days are left to pay the fee?"*

They are questions about people, ⛔ about code.

---

> ## ✅ RULED 2026-12-10 — [Decision 2026-12-10-579](../../.decision-log.md#decision-2026-12-10-579) (Trustee-ratified)
>
> **Relayed by BigDev, verbatim:** *"by DR and KB / Q1 A, Q2 A, Q3 A , Q4 A"* (Dhiraj Rahul, Kalpana Bharti).
> - **Q1 — A:** the checklist of joining steps, ticking green as the person goes (whether each step is done only — never its contents).
> - **Q2 — A:** the name from the day the code is entered, for four calendar months, as built.
> - **Q3 — A:** which kind of "not yet" an identity check is (not done / waiting for the Trust's check / new photos needed).
> - **Q4 — A:** the days left of the 30 to pay the joining fee.
> - The first contribution is ⛔ on the checklist (T1 — the correction note's Q2 was ruled C by `-578`: removed from the worker's app).
>
> ⚠ **ERROR IN THE NOTE AS SENT (found 2026-12-10, after the ruling):** Q2 says *"You did not rule on a person who has used the code
> but not yet pressed Submit … switched off until you confirm"*, and E2 lists the name before Submit as not ratified. **Both are
> wrong:** the Panel ruled it on 7 December ([`-556`](../../.decision-log.md#decision-2026-12-07-556) Q1 A — the same rule as Q2 A).
> The answer A re-confirms `-556`; nothing conflicts. The text below is kept as sent.
> ⭐ Everything below is kept **unedited** as the questions **as they were put** ([[feedback_supersede_never_reinterpret]]).

---

# The questions

**In one sentence:** a field worker's job is to help a person finish joining, but today's list shows only three steps — so a worker cannot
tell whether a person is stuck on their ID, their nominees, their health form or the last button; we ask to show a checklist that ticks
green as the person goes.

**Why it cannot be decided without you:** you ruled on 6 December what the worker sees; this shows more.

## The one fact that decides it

**Today, "Identity checked: not yet" means three different things**, and only one needs the worker: the person never reached the ID step;
they sent their ID and are waiting for the Trust's check; or the Trust found their photos too unclear and asked for new ones. And before
the person presses Submit the worker sees only *"Has not finished joining"* — not which of the seven joining screens they stopped on.
A worker can help with most of them (their ID photos, their workplace, their nominees, the last button), but the health form only the
person fills — you ruled that on 27 November ([`-516`](../../.decision-log.md#decision-2026-11-27-516) Q1 C).

---

# Q1 — show a checklist of the joining steps

The checklist, for each person who used the worker's code (a green tick when done, an empty circle when not):

| # | Step | English | Hindi (⚠ BigDev to read) |
|---|---|---|---|
| 1 | Accepted the terms | *"Terms accepted: yes / not yet"* | *"शर्तें स्वीकार कीं: हाँ / अभी नहीं"* |
| 2 | Identity | *"Identity checked: yes / not yet"* (as today — see Q3) | *"पहचान की जाँच: हो गई / अभी नहीं"* (as today) |
| 3 | Workplace | *"Workplace given: yes / not yet"* | *"कार्यस्थल बताया: हाँ / अभी नहीं"* |
| 4 | Nominees | *"Nominees given: yes / not yet"* | *"नॉमिनी बताए: हाँ / अभी नहीं"* |
| 5 | Health form | *"Health form filled (they fill it themselves): yes / not yet"* | *"स्वास्थ्य फ़ॉर्म भरा (व्यक्ति स्वयं भरते हैं): हाँ / अभी नहीं"* |
| 6 | Pressed Submit | *"Joined {date}"* / *"Has not finished joining"* (as today) | *"जुड़ने की तिथि: {date}"* / *"जुड़ना अभी पूरा नहीं हुआ"* (as today) |
| 7 | Joining fee | *"Fee: paid / not paid"* (as today — see Q4) | as today |

The first contribution's line follows your answer to the correction note sent today (T1). Never shown, as now: who the nominees are, any
health answer, any document, the phone number, the ID number.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The checklist above.** *(Our suggestion — BigDev's.)* | The worker sees, for each person, which joining steps are done, and goes to help with the one that is not. | The worker learns MORE than you allowed on 6 December: whether the person has accepted the terms, named nominees and filled the health form (⛔ who or what). On 27 November you ruled that a worker's app shows no health question; this shows only whether the form is filled. |
| **B** | **One line only: "Next step: …"** — the first step not done, e.g. *"Next step: nominees"*. | The worker sees where the person is stuck, but not the other steps. | Fewer facts shown, but the worker cannot see at a glance how far the person has got. |
| **C** | **As now** — the three steps. | Unchanged. | The worker cannot tell where a person is stuck, so cannot help them finish. |

**Our reading: A** — **because** the worker's role is to help the person finish joining, and the checklist shows only *whether* each step
is done, never its contents. ⚠ B shows less if you prefer the least.

---

# Q2 — the person's name before they press Submit

On 6 December you ruled that the worker sees the name for four months after the person joins (presses Submit). You did not rule on a
person who has used the code but not yet pressed Submit. We built it to show the name from the day the code was entered, for four
calendar months — **switched off** until you confirm.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Show the name from the day the code is entered**, for four calendar months, as built. *(Our suggestion.)* | The worker knows whom to call about an unfinished joining. | A recruiter sees the name of someone who has not finished joining and has not yet been told, in our privacy policy, that the worker sees it (counsel is still to be asked — T4). |
| **B** | **No name until Submit.** | Before Submit the checklist shows a line with no name. | The checklist is of little use before Submit — which is exactly when the worker can help. |

**Our reading: A** — **because** without the name, Q1's checklist cannot be acted on before Submit.

---

# Q3 — why an identity check is not yet done

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Say which "not yet" it is:** *"Identity checked: not yet"* (the person has not done it) — *"Identity checked: waiting for the Trust's check"* (*"पहचान की जाँच: ट्रस्ट की जाँच बाकी है"*) — *"Identity checked: new photos needed"* (*"पहचान की जाँच: नई फ़ोटो भेजनी हैं"*). *(Our suggestion.)* | The worker helps only when help is needed — to do the step, or to send new photos. | The worker learns that the Trust found a person's photos unclear (⛔ the photos themselves). |
| **B** | **As now:** *"yes / not yet"*. | Unchanged. | The worker may visit a person who is only waiting for the Trust. |

**Our reading: A.**

---

# Q4 — the days left to pay the joining fee

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Count down the 30 days:** *"Fee: not paid — 12 days left"* (*"सदस्यता शुल्क: भुगतान नहीं हुआ — 12 दिन बाकी"*; while the fee is optional, *"Fee: not paid (optional) — 12 days left"*); after the 30 days, *"Fee: not paid"* as today. *(Our suggestion.)* | The worker knows how long is left to ask the person, gently, to pay — the reason the 30 days exist. | ⛔ new fact: the join date and the fee are already shown. A worker may press harder as the days run out. |
| **B** | **As now.** | Unchanged. | The worker counts the days themselves. |

**Our reading: A** — **because** BigDev states the 30 days are there to motivate the worker to finish the joining and ask for the fee.

---

# Told — ⛔ asked

- **T1 — the first contribution.** Whether the list keeps *"First contribution: made / not yet"* is Q2 of the correction note sent today
  (*"a field worker's pay should not depend on the member's contributions"*). This note does not ask it again; the checklist follows that
  answer.
- **T2 — the person's own app.** We are building a *"Continue joining"* button on the person's Home screen that opens the step they stopped
  at, so a worker can say *"open the app and tap Continue joining"*. That is building, ⛔ a choice.
- **T3 — the officers' list** (the Pariwar's "members brought in" page) is ⛔ changed by this note.
- **T4 — counsel.** The question for counsel written today (⛔ sent) asks how members are told that a worker sees their name and progress;
  if you answer A to Q1–Q3, the progress they are told about is the checklist.

---

# What is at stake right now

- **Live today:** nothing. The worker's list is switched off; no field worker works in production.
- **Blocked:** ⛔ nothing else. The checklist is a later piece of work; the person's "Continue joining" button (T2) goes ahead.
- **If nothing is decided:** the list stays as you ruled on 6 December, and the name before Submit stays switched off.

---

# How much to trust this note

- **Earlier versions of this question:** 27 November (`-516` Q3 A): *"once submitted, the worker sees only how far the person has got
  (identity checked, fee paid, first contribution)"*. 6 December (`-555` Q1): name and join date for four months, and the three steps;
  the name before Submit recorded as ⛔ covered.
- **Corrected in this note:** nothing after writing.
- **Still uncertain:** the Hindi wording (BigDev reads it before sending).

---

# In plain English

A field worker's job is to help a person finish joining. Today their app shows only three things — identity, fee, first contribution — so
they cannot tell whether a person is stuck on their ID, their nominees, their health form or the last button.

We suggest:
1. **Q1:** a checklist of the joining steps, each ticking green when done — never showing what the person wrote.
2. **Q2:** show the person's name from the day they enter the worker's code, so the worker knows whom to help.
3. **Q3:** say whether an unfinished identity check is waiting on the person, on the Trust, or on new photos.
4. **Q4:** show how many of the 30 days are left to pay the joining fee.

Nothing is live. If this summary and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-06-555` Q1, A as put:** *"identity checked · joining fee paid · first contribution made."* — ruled with the name and the
> join date for four calendar months. Its member words: *"It never shows your phone number, your ID, your documents, your nominee or your
> health answers."* Its "Not covered": *"the name of a person who has not pressed Submit"*.

> **`2026-11-27-516` Q3 A:** *"once submitted, the worker sees only how far the person has got (identity checked, fee paid, first
> contribution) — never the documents or answers again"*. Consequence 2: *"a worker's app shows ⛔ health question"*. Q1 C: *"which the
> person always gives themselves on their own phone"* (the health answers).

## E2 — What is NOT ratified

- That the worker's role is to help the person finish joining, ending at approval — BigDev's statement of the Trust's practice
  (2026-12-10).
- That the 30 days exist to motivate the worker — BigDev, 2026-12-10.
- The name before Submit — built from BigDev's reading of `-555`, switched off (roster Row 64 (a)).

## E3 — What the code actually does (at `origin/main` `00ed4c26`)

- **Every step on the checklist is already recorded** — nothing new is collected: the terms (a `tc_acceptance` consent), identity (the KYC
  record: DigiLocker, or a staff check), workplace (`member_postings`), nominees, the health form (a disclosure record), Submit (the first
  joining event), the fee (a receipt). The lock-in gate reads four of them (`packages/domain/src/member/lock-in-gate.ts`).
- **The worker's list shows three steps** (`apps/mobile/app/(field-worker)/field-worker/people.tsx`, `stepsOf`), switched off
  (`field_worker_people_list`, default off).
- **The name before Submit** starts from the code-entry day (`packages/domain/src/member-attribution/read.ts`, the name window).
- **"New photos needed"** exists: staff can ask a person to send their ID photos again (Story 3.16a; `supersedeAndSubmitIdentityDocumentSet`
  in `packages/domain/src/kyc/identity-documents.ts`).

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-12-06-555\|^### Decision 2026-11-27-516' .decision-log.md
grep -c -F 'identity checked · joining fee paid · first contribution made' .decision-log.md
grep -c -F 'It never shows your phone number, your ID, your documents, your nominee or your health answers.' .decision-log.md
grep -c -F 'the name of a person who has not pressed Submit' .decision-log.md
grep -c -F 'once submitted, the worker sees only how far the person has got' .decision-log.md
grep -c -F 'which the person always gives themselves on their own phone' .decision-log.md
grep -c -F "a worker's app shows ⛔ health question" .decision-log.md
grep -n 'function stepsOf' 'apps/mobile/app/(field-worker)/field-worker/people.tsx'
grep -n 'field_worker_people_list' packages/domain/src/feature-flags/registry.ts
grep -n 'consentExists\|getMemberNominees\|getLatestMedicalDisclosure' packages/domain/src/member/lock-in-gate.ts
grep -n 'export async function getMemberPostingLatest' packages/domain/src/member/posting.ts
grep -n 'export async function supersedeAndSubmitIdentityDocumentSet' packages/domain/src/kyc/identity-documents.ts
grep -n 'code-entry day' packages/domain/src/member-attribution/read.ts
```
