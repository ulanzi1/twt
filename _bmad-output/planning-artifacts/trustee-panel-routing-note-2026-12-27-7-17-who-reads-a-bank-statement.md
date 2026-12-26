# Trustee Panel routing note — who at the Trust reads a family's bank statement, and who checks?

> **Status: WRITTEN 2026-12-27; not sent.** Written by Story 7.17's create-story. BigDev has not yet read it. "Planned" below means not built.
> No member uses the system yet.

## §0 — the gate

**It is the Panel's:** it decides which staff see a family's whole bank statement, and how many people it takes before a typed line can confirm a payment.
Your ruling of 26 December (`2026-12-26-666`) names it as not covered: *"who at the Trust types in deposits"*.
**Not asked — ours:** the screens, how the file is opened, what is typed, how the check is done.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into `.decision-log.md` as a new decision id. Everything
> below is then kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** when the system cannot read a family's bank statement, which staff may open it and type in its deposits, and which staff check what was typed?

**Why it cannot be decided without you:** the family has already been told that someone from our team will read the file. You have not said who.

## The one fact that decides it

**Whoever types or checks sees the family's whole statement, not only the payments from members; and a line they agree on can confirm a member's payment with nobody
else looking at it.**

---

# What you are choosing between

In every option two different people are needed: one types, another checks. The system refuses the same person for both. Every opening of the file is recorded with
the person's name and the time.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The helpline types. The finance officer or the Pariwar Admin checks** (our suggestion). | The family's file is read by the staff who already speak to them, then checked by the staff who already decide unmatched payments. | The helpline can open every waiting statement, not only the ones a family handed to them. The person who checks the lines may later decide an unmatched payment on the same drive. |
| **B** | **The finance officer types. The Pariwar Admin checks.** | Fewer people see the statement; the helpline never does. | Everything rests on two people. If one is away the family waits, and the app promises an answer in a day or two. The same two people also decide the drive's unmatched payments. |
| **C** | **The District Admin types. The finance officer or the Pariwar Admin checks.** | The file is read by the office nearest the family. | District Admins cannot see any of this work today, so they would be given a new view of families' money. More people see statements overall. |

**Our reading:** **A** — **because** the person who supplies the lines is then never a person who decides payments, and nobody new is given power over money.

---

# What is at stake right now

- **Live today:** nothing. No real drive has run, and nobody can open a stored statement.
- **Blocked:** the screens of this one piece of work. The parts that do not depend on who does it can be built.
- **If nothing is decided:** a family whose file the system cannot read is left with a drive that never reaches "Verified". This must be ready before the first real drive.

---

# How much to trust this note

- **Earlier versions of this question:** none. It was named as open on 26 December, twice (`-660` item 1; `-666`, "Not covered").
- **Corrected in this note, 27 December, before it was sent:** it said that photos and scans would be typed in. BigDev has since decided that they are refused (`2026-12-27-678`). The words the
  family will read then come to you in a separate note.
- **Still uncertain:** how many files will need this. A planned piece of work (row `7-19`) will let the system read most files itself. A bank file
  it cannot prove, for example one with a damaged line, will still need a person.

---

# In plain English

Sometimes a family sends its bank's own file and the computer cannot be sure it read it correctly. The app then tells the family: *"someone from our team will read it for
you within a day or two."* Today nobody can.

We are building a page where one staff member opens the file and types in the deposits, and a second staff member compares each line with the file. Only then do the lines
count.

A bank statement shows everything: salary, shopping, other family matters. So you should say who may see it. We suggest the helpline types and the finance officer or
Pariwar Admin checks. The helpline already speaks to the family and already sees their account number, but it does not decide payments.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> `2026-12-26-666` (Trustee-ratified, DR + KB), option A as put: *"The system accepts a file only when its own arithmetic proves it was read correctly: each balance must
> follow from the one before it. If not, staff read it."*

> ADR-0034, bank-statement portion (ratified 2026-08-01, `2026-08-01-071`): bank statements are *"Tier-1 PII"*, with *"signed-URL access"* and a *"short-lived,
> staff-transcriber read"*.

So staff reading a statement is ratified. Which staff is not.

## E2 — What is NOT ratified

- `2026-12-26-666`, *"Not covered by the ruling: ... who at the Trust types in deposits (row `7-17`)."*
- `2026-12-26-660` item 1 (author-commit): *"one person types and a different person checks it against the file; every opening of a file is logged; who may do either
  (possibly the Panel's)."*
- Story 9.3 (`epics.md`, a plan, ⛔ a ruling) puts the task *"in the District Admin queue"*. It was never built there: the queue needs `reconciliation.review`.

## E3 — What the code actually does (at `488072619`)

- The family reads, in `nominee-console.json`: *"We could not read this file automatically, so someone from our team will read it for you within a day or two."*
- Nothing calls the stored file's read link (`BankStatementStorage.signedReadUrl`).
- `rbac/roles.ts`: `claim.file` is held by `helpline_operator`; `reconciliation.review` by `pariwar_admin` and `finance_officer`. The Super Admin holds both, so "two
  different people" cannot rest on roles alone. `district_admin` holds neither.
- The helpline already collects the family's account numbers (`claim.manage_nominee_bank`).
- The matcher confirms an exact match (number, drive, amount) with no human step (ADR-0035, "Decision-support scope").

## E4 — Commands to re-verify every claim

```
grep -n "Not covered by the ruling" .decision-log.md | head -1
grep -n "upload.fallback.body" packages/i18n/locales/en/nominee-console.json
grep -rn "signedReadUrl" apps/api/src/modules/reconciliation            # one hit, a comment: nothing opens a statement
grep -nE "role: '|  CLAIM_FILE,|  RECONCILIATION_REVIEW|\[RECONCILIATION_REVIEW" packages/domain/src/rbac/roles.ts
```
