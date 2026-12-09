# Trustee Panel routing note — bringing a field worker back on a new number: an undo after a mistake, what the worker is sent, who may do it, and the credit while they wait

> **Status: SENT and RULED 2026-12-09 — [Decision 2026-12-09-573](../../.decision-log.md#decision-2026-12-09-573)** (Trustee-ratified, DR + KB;
> relayed by BigDev). The SENT line below is kept.
> **Status: SENT 2026-12-09** (BigDev: *"Sent, not recorded"*). Not recorded: the channel and the send time. The text sent is this file as
> committed at `3f54264b`. The original status line follows.
> **Status (as written): WRITTEN 2026-12-09, ⛔ SENT.** A follow-up to your ruling of 9 December on the appeal of a field worker whose mobile
> number now belongs to a member ([Decision 2026-12-09-571](../../.decision-log.md#decision-2026-12-09-571), Q2), written for row `13-3e`
> (which builds that ruling) — ⛔ yet built. BigDev's build decisions for it are
> [Decision 2026-12-09-572](../../.decision-log.md#decision-2026-12-09-572). Each part is built on the suggestion marked *(as built)*.
> ⭐ **None of the four questions holds anything back**: the field workers' go-live waits only for row `13-3e` to be built (launch roster Row 64,
> leg (g)), not for these answers.
> **Before it is sent, two things are owed:**
> (1) BigDev reads the note. ⛔ No new Hindi is asked: no line a member or worker reads is proposed here.
> ✅ (1) discharged 2026-12-09 — BigDev: *"note read"* (no change asked).
> (2) The commands in E4 are run on the tip the note is sent from; an empty result is a finding.
> E4 was run at writing (2026-12-09, on `9a08af84` + the working tree): all thirteen commands returned results, and every quotation in E1
> was found verbatim in `.decision-log.md` (once each). ⛔ This replaces the run on the sending tip.

## §0 — the gate

**It is the Panel's:**
- **Q1** changes WHO may undo an ending (you ruled on 7 November: *"The Pariwar Admin may undo"*), and it would narrow your 7 December rule
  that while a number belongs to a member *"an ending … cannot be undone"*. Your 9 December ruling gave a new number *"in case of appeal"* only.
- **Q2** is what a worker is TOLD or SENT. You ruled on 17 November that the officer tells the worker, and did not take a text message; a
  restore on a new number is a case that ruling did not see.
- **Q3** is WHO may act. You ruled *"Pariwar Admin will be able to edit the number"*; a super admin holds every other field-worker
  permission by derivation (you confirmed that for four of them on 17 November). As built, a super admin is refused here.
- **Q4** is WHO IS PAID. You ruled on 17 November that teachers who join with a wrongly ended worker's code are *"Held, and credited if the
  ending is undone"*. An appeal allowed but a worker not brought back is a new outcome that ruling did not see.

**Ours, ⛔ asked — told below (T1):** what happens to the worker's sign-in when their number changes.

**Ours, ⛔ told (engineering, nothing a person sees or is owed changes):** how the allowed appeal and the new number are stored; the lock
that stops a new number racing a person's joining; the audit line when an officer is refused; the new number typed twice so a slip cannot
send it to a stranger.

**Stripped of every reference, the questions read:**
- *"if a Pariwar Admin ends a worker by mistake and the worker's number then becomes a member's, can the mistake be put right with a new
  number — and by whom?"*
- *"when a worker is brought back on a new number, do we text them their code, or does the officer tell them?"*
- *"may a super admin give a worker a new number, or only the Pariwar Admin?"*
- *"while an allowed appeal waits for a new number, are the teachers who joined with the worker's code credited?"*

They are questions about people, ⛔ about code.

---

> ## ✅ RULED 2026-12-09 — Decision `2026-12-09-573` (Trustee-ratified, DR + KB)
>
> As relayed by BigDev: *"by DR and KB / Q1 A, Q2 A, Q3 B, Q A"* — the fourth answer read as **Q4** on BigDev's confirmation (*"Yes, Q4 A"*).
>
> - **Q1 — A** (⛔ our suggestion, which was B): the undo stays refused; the worker appeals, and an allowed appeal brings them back on a new number.
> - **Q2 — A** (our suggestion — a match): nothing is sent; the officer tells the worker.
> - **Q3 — B** (⛔ our suggestion, which was A): a super admin may also enter the new number — widens your 9 December words "Pariwar Admin".
> - **Q4 — A** (our suggestion — a match): teachers who joined with the code are credited from the day the appeal is allowed — extends your
>   17 November credit ruling to an appeal allowed while the worker is not brought back. Nothing is built for it yet (the credit work).
> - **T1** drew no objection (silence, ⛔ approval of the words).
>
> ⚠ ⛔ NOT covered (see the decision): what the credit work pays and how; whether a worker is told of the credit.
> Everything below is **unedited** — the questions **as they were put** ([[feedback_supersede_never_reinterpret]]).

---

# The questions

**In one sentence:** four things your 9 December ruling — an appeal on a member's number is recorded as allowed, and the Pariwar Admin
brings the worker back by entering a new number — left open:
- whether a MISTAKEN ending (no appeal) can be put right the same way, and by whom;
- whether the worker is texted their code on the new number;
- whether a super admin may also enter the new number;
- whether teachers who joined with the worker's code are credited while the worker waits for a new number.

**Why it cannot be decided without you:** the first changes who undoes an ending; the second is what a worker is sent; the third is who may
act; the fourth is who is paid.

## The one fact that decides Q1

**Today, once a worker's number belongs to a member, the only way back on their own record is an appeal that is allowed — and each ending
allows ONE appeal.** You accepted on 17 November that *"a worker refused once is restored only if a Pariwar Admin later finds the ending was
a mistake"*; but on 7 December you ruled that while the number belongs to a member the ending *"cannot be undone"*. So a worker whose one
appeal was refused, and whose number now belongs to a member, has no way back on their own record at all — only a new registration (a new
record, a new code). A worker whose ending was a plain mistake must still go through a hearing.

---

# Q1 — a mistaken ending, when the worker's number now belongs to a member

Your 9 December ruling covers an APPEAL. This is the other way an ending is put right: the officer admits a mistake and undoes it (you ruled
on 7 November that the Pariwar Admin may undo any mistaken ending; who hears an appeal: the Pariwar Admin, or you, when a Pariwar Admin ended
the worker).

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The undo stays refused.** The worker appeals; an allowed appeal brings them back on a new number, as you ruled on 9 December. *(As built.)* | A mistake the officer admits is put right only through a hearing — for a Pariwar Admin's own ending, a hearing by you. | A worker whose one appeal was already refused, and whose number now belongs to a member, has no way back on their record (above). After an appeal the Pariwar Admin hears and allows (a District Admin's ending), the same Pariwar Admin also enters the new number — no second pair of eyes. |
| **B** | **A Super Admin may undo a Pariwar Admin's mistaken ending by entering a new number on the same record** (BigDev's suggestion). | A Pariwar Admin's own mistake is put right without a hearing, by an officer above the Pariwar. | It changes who undoes (your 7 November ruling says the Pariwar Admin). A Super Admin is outside the Pariwar's own line. It covers only an ending a Pariwar Admin made: a District Admin's mistaken ending on a member's number still goes through an appeal. Your 17 November rule stands: once YOU have refused an appeal, only a new decision of yours restores the worker. A later piece of work. |
| **C** | **The Pariwar Admin may undo with a new number**, as for an appeal. | Any mistaken ending is put right by the Pariwar Admin, without a hearing. | The officer who made the mistake (for their own ending) also chooses the new number — no second pair of eyes. Your 17 November rule after your own refusal stands. A later piece of work. |

**Our reading: B** — **because** it puts right a Pariwar Admin's own mistake without a hearing, and puts a second officer — above the Pariwar —
between the mistake and the new number. ⚠ A is what is built until you answer; B and C each need a later piece of work.

---

# Q2 — what the worker is sent when they are brought back on a new number

You ruled on 17 November that the officer who recorded the appeal tells the worker its outcome, reminded on screen *"Tell the worker."* — and
did not take a text message. A worker is texted their code once in their life, when they are first approved.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Nothing is sent.** The officer's screen reminds them: *"Tell the worker."* An active worker signs in with the new number and sees their code in the app. A worker brought back before their first approval gets that one approval text, on the new number. *(As built.)* | The worker hears from the officer, as for every appeal. | It rests on the officer; nothing records that the worker was told. |
| **B** | **A text with their code is sent to the new number** when it is saved. | The worker hears directly, on the new phone. | A second text in a worker's life (the "once ever" rule changes — a later piece of work). The text goes to a number no one has yet proven belongs to the worker: the code sent at sign-in is the first proof. |

**Our reading: A** — **because** it is how every other appeal outcome reaches the worker, as you ruled. ⚠ B tells the worker more reliably.

---

# Q3 — may a super admin also enter the new number? (a confirm)

You ruled *"Pariwar Admin will be able to edit the number"*. A super admin holds every other field-worker permission by derivation — you
confirmed that for the four undo and appeal permissions on 17 November (*"a super admin holds all four by derivation and never acts as the
Panel"*).

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The Pariwar Admin only;** a super admin is refused. *(As built — your words, as BigDev read them.)* | Only the Pariwar's own officer gives a worker a new number. | A super admin, who can do every other field-worker act, cannot do this one. |
| **B** | **A super admin too**, as for the four undo and appeal permissions. | A super admin can also bring the worker back. | It widens your words "Pariwar Admin". |

**Our reading: A** — **because** it is what you said. ⚠ It does not decide Q1: a Super Admin UNDOING a mistake (Q1 B) is a different act.

---

# Q4 — credit while an allowed appeal waits for a new number

You ruled on 17 November that teachers who join with a wrongly ended worker's code are *"Held, and credited if the ending is undone — by
mistake or on appeal"* — *"The worker loses nothing for an officer's mistake."* Now an appeal can be allowed (the ending found wrong) while the
worker stays ended until the Pariwar Admin gives them a new number — which may be never, if they have no second number. Nothing credits anyone
yet: the work that holds and pays these credits is still to be built.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Credited from the day the appeal is allowed.** | The worker is credited once the ending is found wrong, whether or not they come back. | Credits may be paid to a worker who never returns to work. |
| **B** | **Credited only once the new number is saved** (the word "undone"). | The worker is credited when they come back. | A worker with no second number never gets them — narrower than "the worker loses nothing". |

**Our reading: A** — **because** the appeal found the ending wrong, and "the worker loses nothing for an officer's mistake" should not depend on
whether they own a second phone number. ⚠ Nothing is built either way until the credit work is.

---

# Told — for information, ⛔ choices (object if you disagree)

- **T1 — the sign-in follows the new number.** From the moment the new number is saved, the worker's number for the worker app is the new
  one; the old number no longer opens it (it takes its member to the member app, as before). Every phone the worker was signed in on is signed
  out the next time the app is used, and they sign in again with the new number.

---

# What is at stake right now

- **Live today:** nothing. No field worker signs in to production, and none is registered while members can join.
- **Blocked:** nothing. The field workers' go-live waits only for row `13-3e` to be built (launch roster Row 64, leg (g)) — not for these
  answers. Each question is built as marked until you answer.
- **If nothing is decided:** a mistaken ending on a member's number goes through an appeal (Q1 A); no text is sent (Q2 A); only the Pariwar
  Admin enters a new number (Q3 A); the credit question waits for the credit work, which must ask it again (Q4).

---

# How much to trust this note

- **Earlier versions of these questions:**
  - Q1 was raised when you ruled on 9 December: the ruling says *"in case of appeal"*, and BigDev answered at once that a Super Admin might
    undo the Pariwar Admin's mistake — to be asked here, carrying his answer. That is B.
  - The first draft of the work behind this note (9 December) recommended A for Q1, against BigDev's recorded answer, and said a super admin
    could not be refused this permission. Both were wrong and were corrected before this note was written (`-572`).
  - The first draft also said, without asking you, that the credit simply waits for the new number. That is a "who is paid" choice, so it is
    asked (Q4).
- **Corrected in this note:** nothing after writing.
- **Still uncertain:**
  - How often a worker has no second number (Q4's cost) — no figures.
  - B and C in Q1, and B in Q2, are not designed; their exact screens would come back to you.

---

# In plain English

On 9 December you ruled that when an ended field worker's appeal is right but their mobile number now belongs to a member, the appeal is
recorded as allowed and the Pariwar Admin brings them back by entering a new number. That is being built. Four things are left:

1. **Q1 — a plain mistake, with no appeal.** Today it cannot be undone once the number belongs to a member; the worker must appeal, and a
   worker whose one appeal was refused has no way back on their record. We suggest a Super Admin may undo a Pariwar Admin's own mistake by
   entering a new number (BigDev's suggestion).
2. **Q2 — what the worker is sent.** We suggest nothing: the officer tells them, as for every appeal.
3. **Q3 — a super admin.** We suggest only the Pariwar Admin, as you said.
4. **Q4 — credit while the worker waits.** We suggest the teachers who joined with the worker's code are credited from the day the appeal is
   allowed, because the worker "loses nothing for an officer's mistake".

Nothing is live, and nothing waits for these answers. If this summary and the evidence below disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-09-571` item 2 (Q2), as relayed:** *"Q2 The appeal is recorded as allowed, worker need a new number to be brought back. Pariwar
> Admin will be able to edit the number in case of appeal and number is being allocated to member."* As recorded: *"an appeal on a worker whose
> number now belongs to a member is RECORDED AS ALLOWED; the worker needs a NEW number to be brought back; **the Pariwar Admin may edit the
> worker's number** — only when the appeal is allowed and the number belongs to a member."* **Not covered:** *"an UNDO (a Pariwar Admin
> reversing their own mistaken ending) when the number now belongs to a member — the ruling says "in case of appeal"; BigDev's suggestion, to
> be ASKED in the next note (non-blocking): a Super Admin may undo the Pariwar Admin's mistaken ending by entering a new number on the same
> record — which changes WHO undoes (`2026-11-07-454` Q1 A: "The Pariwar Admin may undo"), so it is the Panel's; until ruled, the undo stays
> refused. Also not covered: whether the worker is told of the new number or sent their code on it (13.1b's code SMS)…"*

> **`2026-12-07-559` (iv), as ruled:** *"While a number belongs to a member, an ending of a worker on that number cannot be undone, nor an
> allowed appeal restore them; they come back only by a new registration on a different number."* — the second half superseded for an allowed
> appeal by `-571`; the first half stands.

> **`2026-11-07-454` Q1 A:** *"The Pariwar Admin may undo any ending made by mistake, restoring the worker as they were, with the same code …
> A worker who says an ending was unfair may appeal: the Pariwar Admin hears it — or, if a Pariwar Admin ended them, the Trustee Panel."*

> **`2026-11-17-465`:** **Q1 B** *"Held, and credited if the ending is undone — by mistake or on appeal."* — *"The worker loses nothing for an
> officer's mistake."* — *"Nothing is built by Story 13.1f — the credit recorder (Stories 13.8 / 13.5) builds the hold; until it does, nothing
> credits anyone."* **Q2 A** *"No time limit; one appeal per ending"* — cost accepted: *"a worker refused once is restored only if a Pariwar Admin
> later finds the ending was a mistake"*. **Q3 A** *"the officer who recorded the appeal tells them its outcome … The screen reminds them: "Tell
> the worker.""* — options B (nothing required) and C (a text message) NOT taken. **Q5 A** *"a super admin holds all four by derivation and never
> acts as the Panel"*. **Q6 B** *"once you have refused, only a new decision of yours restores the worker."*

## E2 — What is NOT ratified

- An undo of a mistaken ending on a member's number, and by whom ⇒ Q1. Built as A (the undo refused — `-571` "until ruled").
- A text to the worker on the new number ⇒ Q2. Built as A (none).
- A super admin entering the new number ⇒ Q3. Built as A (refused) — BigDev's reading of "Pariwar Admin", recorded in `-571` and `-572`.
- Credit while an allowed appeal waits for a number ⇒ Q4. Nothing built (no credit work exists).
- The sign-in moving to the new number and the old phones signed out (T1) — BigDev's, under `-571` "Not covered" (*"what happens to the old
  number's sign-in entry (the author's, row `13-3e`)"*), recorded in `-572`.

## E3 — What the code actually does (at `origin/main` `5af5d54d`; row `13-3e` ⛔ built)

- **An undo on a member's number is refused:** `apps/api/src/modules/field-worker/undo-handlers.ts` calls `assertStoredNumberNotAMembers`
  (`member-number-check.ts`) before the undo ⇒ 409 `field_worker.number_belongs_to_member`.
- **An allowed appeal on a member's number is refused today (the interim row `13-3e` replaces):**
  `apps/api/src/modules/field-worker/ending-appeal-handlers.ts` — the comment *"THE INTERIM under `-571` … row 13-3e builds it"*.
- **One appeal per ending:** the same file refuses a new appeal when a `refused` one on this ending reaches `FIELD_WORKER_APPEALS_PER_ENDING`
  (= 1, `packages/domain/src/field-worker/ending-appeal-events.ts`).
- **A super admin holds every key:** `packages/domain/src/rbac/roles.ts` — `permissions: PERMISSION_CATALOG.keys` for `super_admin`; the appeal
  module already refuses a super admin's (global) grant for the Panel's key (`assertNotGlobalPanel`, `ending-appeal-handlers.ts`). INFERENCE:
  the same check builds Q3 A.
- **One code text per worker, ever:** `packages/domain/migrations/0202_*` — the send table is unique per worker; it is queued only at approval.
- **The credit hold is not built:** no code reads an undone ending for credit (`-465` Q1 B "Nothing is built").

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision 2026-12-09-571\|^### Decision 2026-12-09-572\|^### Decision 2026-12-07-559\|^### Decision 2026-11-07-454\|^### Decision 2026-11-17-465' .decision-log.md
grep -c -F 'Pariwar Admin will be able to edit the number in case of appeal' .decision-log.md
grep -c -F 'a worker refused once is restored only if a Pariwar Admin later finds the ending was a mistake' .decision-log.md
grep -c -F 'once you have refused, only a new decision of yours restores the worker' .decision-log.md
grep -c -F 'a super admin holds all four by derivation' .decision-log.md
grep -c -F 'Held, and credited if the ending is undone' .decision-log.md
grep -n 'assertStoredNumberNotAMembers' apps/api/src/modules/field-worker/undo-handlers.ts apps/api/src/modules/field-worker/ending-appeal-handlers.ts
grep -n 'THE INTERIM' apps/api/src/modules/field-worker/ending-appeal-handlers.ts
grep -n 'FIELD_WORKER_APPEALS_PER_ENDING = 1' packages/domain/src/field-worker/ending-appeal-events.ts
grep -n 'permissions: PERMISSION_CATALOG.keys' packages/domain/src/rbac/roles.ts
grep -n 'function assertNotGlobalPanel' apps/api/src/modules/field-worker/ending-appeal-handlers.ts
grep -ln 'UNIQUE' packages/domain/migrations/0202_*.sql
grep -n "13-3e-field-worker-number-change-after-allowed-appeal. landed" docs/launch-gate-inventory/inventory-roster.md
```
