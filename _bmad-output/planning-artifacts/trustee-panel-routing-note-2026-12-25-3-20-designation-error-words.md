# Trustee Panel routing note — what a person is told when their designation is not accepted

> **Status: SENT 2026-12-25** (BigDev: *"note sent"*). Not recorded: the channel, the send time, and whether the text sent equals this
> file as committed in `7b1aaf704`. E4 re-run after the send on `7b1aaf704` — 6 commands, all as expected (the last returns nothing);
> ⛔ not run on the text as sent (that text is not known). ⛔ No ruling yet. The original status line follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-25, not yet sent** (BigDev sends). BigDev read the Hindi below and approved it as drafts (2026-12-25: *"Hindi is fine"*). Written for Story 3.20,
> after its second code review (finding CR2-D1; BigDev chose to write a message for each reason).

---

> ## ✅ PANEL RULING — 2026-12-25 ([Decision `2026-12-25-636`](../../.decision-log.md#decision-2026-12-25-636), Trustee-ratified)
>
> **As relayed by BigDev:** *"by DR and KB"* / *"option A"* — Dhiraj Rahul and Kalpana Bharti: **a message for each reason**, in the
> words of the table below.
>
> Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** When what a person types as their designation cannot be accepted, should they be told why, in the words below?

**Why it cannot be decided without you:** you approved the words on this step on 24 December, and these would be new words a person reads
while joining.

## The one fact that decides it

As built, the "Continue" button simply stays greyed out and **nothing says why** — on a step a person must complete to finish joining.

---

# What you are choosing between

A designation is not accepted when it is a single character, longer than 80 characters, has seven or more digits, contains a web or email
address, or has no letters in it. The message would appear when the person leaves the box or presses the keyboard's done key, not while
they are still typing.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **A message for each reason** (the table below). | They are told what to fix. | Four new messages, in two languages. |
| **B** | **Only the message you already approved** — "This designation could not be read. Please write it in letters." | They are told something is wrong. | The advice is wrong for a title that is too long, or one with a number or an address in it. |
| **C** | **As built** — nothing is said. | Nothing. | A person may not know why they cannot go on. |

**The words for A** (the first and last are the ones you have already approved):

| When | हिन्दी | English |
|---|---|---|
| Nothing typed (approved) | कृपया अपना पद लिखें। | Please write your designation. |
| Only one character (new) | कृपया अपना पूरा पद लिखें। | Please write your full designation. |
| Over 80 characters (new) | यह पद बहुत लंबा है। कृपया इसे छोटा करके लिखें। | This designation is too long. Please write a shorter form. |
| Seven or more digits (new) | कृपया लंबी संख्या हटाएँ। केवल अपना पद लिखें। | Please remove the long number. Write only your designation. |
| A web or email address (new) | कृपया वेब पता या ईमेल हटाएँ। केवल अपना पद लिखें। | Please remove the web or email address. Write only your designation. |
| No letters (approved) | यह पद पढ़ा नहीं जा सका। कृपया अक्षरों में लिखें। | This designation could not be read. Please write it in letters. |

**Our reading: A** — **because** a person who is stopped on a required step should be told how to get past it.

---

# What is at stake right now

- **Live today:** nothing. This step is not yet in the released app.
- **Blocked:** only the new messages.
- **If nothing is decided:** the step stays as built (C).

---

# How much to trust this note

- **Earlier versions of this question:** none. The same words for this step were put to you on 24 December without any message per reason,
  and our note then did not say that the button stays greyed with no explanation.
- **Corrected in this note:** nothing since it was written. The two messages marked "approved" were not on the page you were shown on
  24 December; the record counts them as approved with the other drafts.
- **Still uncertain:** the Hindi is a draft (BigDev has read it; yours is the final say). "Long number" is used because seven digits may be a phone number or a staff number. Nobody
  has yet seen these messages on a phone, or heard them with a screen reader.

---

# In plain English

When someone types something we cannot accept as their post, the app currently just will not let them continue. We suggest telling them
what is wrong, in one short line, so they can fix it. There is a different line for each kind of mistake. We recommend this (A).

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> `2026-12-24-633` item 2, Q2 — A: *"**Required, but everyone can answer** — like the school / office step: a retired member writes their
> last post."*
>
> `2026-12-24-633` dated line, Q4 — B: *"**As drafted, without the In Memoriam sentence.**"*

> Same dated line, the entry's reading: *"every other drafted key stands as drafted"*.

The two existing messages (`error_empty`, `error_invalid`) were among the story's drafted keys, so the entry's line covers them. ⚠ The
24 December note's Q4 table showed four rows (title, question, retired hint, purpose line) and ⛔ showed either message. Weigh
"approved" in the table above with that: you may not have seen them.

## E2 — What is NOT ratified

No ruling covers when or whether a refusal is explained on this step, or any per-reason wording.

## E3 — What the code actually does

- `apps/mobile/components/designation/DesignationForm.tsx`: the button is `disabled={busy || !valid}`; the error line is set only by the
  keyboard's submit (and by a server refusal).
- `apps/mobile/lib/designation.ts` `isValidDesignationText`: 2–80 code points; a visible letter; ⛔ control character; ⛔ seven digits;
  ⛔ URL; ⛔ email.

## E4 — Commands to re-verify every claim

```
grep -n "disabled={busy || !valid}" apps/mobile/components/designation/DesignationForm.tsx
grep -n "showError" apps/mobile/components/designation/DesignationForm.tsx
grep -n -A16 "function isValidDesignationText" apps/mobile/lib/designation.ts
grep -n '"error_' packages/i18n/locales/hi/designation.json packages/i18n/locales/en/designation.json
grep -n "^### Decision 2026-12-24-633" .decision-log.md
grep -n -E "error_empty|error_invalid" _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-24-3-20-designation.md
```

The last command is expected to return nothing (E1: the 24 December note showed neither error message).
