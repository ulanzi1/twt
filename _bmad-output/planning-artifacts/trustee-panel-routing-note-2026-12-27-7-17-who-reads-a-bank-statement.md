# Trustee Panel routing note — a bank statement our system cannot read: who handles it, who checks, and may staff see its password?

> **Status: WRITTEN 2026-12-27, rewritten the same day before sending; not sent.** Written by Story 7.17. BigDev has approved the Hindi of option C; option B's longer opening is new and not yet read. "Planned" below means not built.
> No member uses the system yet.

## §0 — the gate

**It is the Panel's:** it decides which staff see a family's whole bank statement, whether a person must check before a line can confirm a payment, and whether staff may see a password a family gave us.
Your ruling of 26 December (`2026-12-26-666`) names the first as not covered: *"who at the Trust types in deposits"*.
**Not asked — ours:** the screens, the list's format, how the system checks a list, and that no statement is sent to another company.

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into `.decision-log.md` as a new decision id. Everything
> below is then kept **unedited** as the question **as it was put**.

---

# The questions

**Q1, in one sentence:** when the system cannot read a family's bank statement by itself, which staff may open it and prepare the list of payments, and which staff check it when a check is needed?

**Q2, in one sentence:** when the system has checked that list against the bank's own file and found nothing wrong, must a second person still approve it?

**Q3, in one sentence:** when the bank has locked the file, may that member of staff see the password the family gave us, and should the family be told?

**Why they cannot be decided without you:** the family has been told that someone from our team will read the file, and that we keep its password safely. You have not said who reads it, or that staff may see the password.

## The one fact that decides each

**Q1:** whoever prepares or checks the list sees the family's whole statement, not only the payments from members.

**Q2:** the system can prove every date and amount, and that every payment number is printed on or next to its payment. It cannot always tell which of two neighbouring payments a number belongs to.

**Q3:** banks often build this password from the account holder's own details, such as a date of birth or part of a mobile number, and BigDev says they use the same one every time. Someone who sees it could open the family's other statements.

---

# What you are choosing between

In every option: each opening of a file is recorded with the person's name and the time. Staff work on it only on an office computer, with a program that runs there; it is not sent to any other company; and they are told to delete it afterwards.

## Q1 — who prepares, and who checks

When a check is needed, it is always by a different person. The system refuses the same person for both.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **The helpline prepares. The finance officer or the Pariwar Admin checks** (our suggestion). | The family's file is handled by the staff who already speak to them, and checked by the staff who already decide unmatched payments. | The helpline can open every waiting statement, not only the ones a family handed to them. The person who checks may later decide an unmatched payment on the same drive. |
| **B** | **The finance officer prepares. The Pariwar Admin checks.** | Fewer people see the statement; the helpline never does. | Everything rests on two people. If one is away the family waits, and the app promises an answer in a day or two. |
| **C** | **The District Admin prepares. The finance officer or the Pariwar Admin checks.** | The file is handled by the office nearest the family. | District Admins cannot see any of this work today, so they would be given a new view of families' money. More people see statements overall. |

## Q2 — a second person when the system finds nothing wrong

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **No second person when every check passes. One is needed when the system has a doubt, or cannot prove the file** (our suggestion). | Payments are confirmed the same day, with no line-by-line reading. | In a rare case a number could stand on the wrong payment and nobody would look. A member who paid could then be listed as unmatched, and a trustee would decide; or a member who paid the wrong amount could be confirmed. |
| **B** | **Always a second person.** | Two people stand behind every list. | A drive can have thousands of payments. The second person would mostly approve what the system has already checked. The family waits longer. |

## Q3 — the password

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Staff see it. The family is not told.** | The file can be opened and the family is not troubled. | The family reads only "we keep the password safely". It may feel misled if it learns that staff saw it. |
| **B** | **Staff see it, and the family is told in the Claim Terms, in the words below** (our suggestion). | It stands with everything else a family agrees to when it claims. The password screen stays as you approved it. Each time a password is shown is recorded. | Few people read terms closely. And the Claim Terms are still a draft with counsel: the app does not show them yet. Until a family has accepted them, staff would not see its password, and a locked file would wait for a copy without one. |
| **C** | **Staff see it, and the family is told on the screen where it types the password, in the same words.** | The family knows at the moment it types it. It can start as soon as the page is built. | One more sentence on a screen for a grieving family. Some may not want to give the password. |
| **D** | **Staff never see it. The family is asked for a file without a password.** | Nothing changes in what we told the family. | More work for the family, and some banks may not give such a file. HDFC's PDF is locked, and our system cannot read it alone. |

The words for option B, in the Claim Terms:

> If your bank's statement file is locked with a password and our system cannot read the file by itself, a member of our team opens it on an office computer and can see the password you gave us.

> अगर आपके बैंक की स्टेटमेंट फ़ाइल पर पासवर्ड है और हमारा सिस्टम उसे अपने आप न पढ़ पाए, तो हमारी टीम का एक साथी उसे दफ़्तर के कंप्यूटर पर खोलता है और आपका दिया हुआ पासवर्ड देख सकता है।

The words for option C, on the password screen:

> If our system cannot read the file by itself, a member of our team opens it on an office computer and can see this password.

> अगर हमारा सिस्टम फ़ाइल को अपने आप न पढ़ पाए, तो हमारी टीम का एक साथी उसे दफ़्तर के कंप्यूटर पर खोलता है और यह पासवर्ड देख सकता है।

**Our reading:** **Q1 A**, **because** the person who prepares the list is then never a person who decides payments, and nobody new is given power over money. **Q2 A**, **because** a person comparing thousands of lines by eye finds less than the system does, and doubts still go to a person.
**Q3 B**, **because** a family should know who can see what it gives us, and its terms are where it agrees to such things. If you want locked files handled before those terms are ready, **C** does that.

---

# What is at stake right now

- **Live today:** nothing. No real drive has run, and nobody can open a stored statement.
- **Blocked:** the screens of this one piece of work. The parts that do not depend on you can be built.
- **If nothing is decided:** a family whose file the system cannot read is left with a drive that never reaches "Verified". This must be ready before the first real drive.

---

# How much to trust this note

- **Earlier versions of this question:** it was named as open on 26 December, twice (`-660` item 1; `-666`, "Not covered"). None was sent.
- **Corrected in this note, 27 December, before it was sent:** it said that photos and scans would be typed in (they are refused, `2026-12-27-678`); that staff type the payments in; that two people are always needed; and that the system would read most files by itself. Q2 and Q3 are new.
- **How many files will need this:** more than we first thought. Since 27 December the system reads most Excel, CSV and text files we tried, and refuses to guess when a PDF does not show clearly which number belongs to which payment. The PDF samples of Axis, Canara, HDFC, ICICI and Indian Bank all come to staff.
- **What we tested:** on real samples of three banks (Axis, Canara, ICICI), counts only. The system proved every date and amount. The payment number stood on or next to its payment in 198 of 199 cases. **HDFC's locked file was not tested**, and the check itself is not built yet.
- **Still uncertain:** which program will prepare the list. It is planned (row `7-26`), not chosen or built.
- **Changed 27 December, before sending:** our first draft suggested telling the family on the password screen (now C). BigDev suggested the terms (B).
- **Legal advice:** we have not asked counsel whether showing the password to staff needs a separate consent. If you want that first, please say so.

---

# In plain English

Sometimes a family sends its bank's own file and the computer cannot be sure it read it correctly. The app then tells the family: *"someone from our team will read it for you within a day or two."* Today nobody can.

We are building a page where a member of staff downloads the file, uses a program on the office computer to make a list of the payments, and gives that list back to the system. The system then compares the list with the bank's file: every payment must be there, every amount must agree with the balance, and every number must be printed beside its payment.

A bank statement shows everything: salary, shopping, other family matters. So you should say who may see it. We suggest the helpline prepares the list and the finance officer or Pariwar Admin checks it when the system has a doubt. When the system finds nothing wrong, we suggest that nobody else needs to approve it.

Some files are locked. To open one, the member of staff needs the password the family gave us. We suggest allowing it, and telling the family so in the terms it accepts when it claims. Those terms are not in the app yet, so until they are, a locked file would wait.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> `2026-12-26-666` (Trustee-ratified, DR + KB), option A as put: *"The system accepts a file only when its own arithmetic proves it was read correctly: each balance must
> follow from the one before it. If not, staff read it."*

> ADR-0034, bank-statement portion (ratified 2026-08-01, `2026-08-01-071`): bank statements are *"Tier-1 PII"*, with *"signed-URL access"* and a *"short-lived,
> staff-transcriber read"*.

> `2026-12-27-683` (Trustee-ratified, DR + KB), Q2 A, the words on the password screen: *"We keep the password safely so that we do not have to ask you again. We delete it when the payments to your family have been checked. Our staff will never ask you for this password on the phone."*

So staff reading a statement is ratified. Which staff is not, and the note behind `-683` did not say that staff would see the password.

## E2 — What is NOT ratified

- `2026-12-26-666`, *"Not covered by the ruling: ... who at the Trust types in deposits (row `7-17`)."*
- `2026-12-26-660` item 1 (author-commit): *"one person types and a different person checks it against the file; every opening of a file is logged; who may do either
  (possibly the Panel's)."*
- `2026-12-27-690` (author-commit): the list made by a program on an office computer, the system's check, 5,000 lines. Its items 5 and 6 wait for Q2 and Q3.
- `2026-12-27-691` (author-commit): our suggestion for Q3 is B.
- `2026-09-02-177`: the Claim Terms acceptance *"does ⛔ NOT exist"*. The draft is `docs/legal-counsel-engagement/handover/TWT-Claim-Terms-DRAFT-v0.2-for-counsel-review.docx`; it says nothing about statement files or passwords.
- Story 9.3 (`epics.md`, a plan, ⛔ a ruling) puts the task *"in the District Admin queue"*. It was never built there: the queue needs `reconciliation.review`.

## E3 — What the code actually does (at `1637c7a11`)

- The family reads, in `nominee-console.json`: *"We could not read this file automatically, so someone from our team will read it for you within a day or two."*
- Nothing calls the stored file's read link (`BankStatementStorage.signedReadUrl`).
- `statement-passwords.ts`: a password leaves it *"only as the answer to 'open this locked file'"*; ADR-0034's addendum: *"never sent anywhere, logged or audited"*. Q3 A, B or C needs one stated exception.
- `rbac/roles.ts`: `claim.file` is held by `helpline_operator`; `reconciliation.review` by `pariwar_admin` and `finance_officer`. The Super Admin holds both, so "a different person" cannot rest on roles alone. `district_admin` holds neither.
- The matcher confirms an exact match (number, drive, amount) with no human step (ADR-0035, "Decision-support scope").

## E4 — Commands to re-verify every claim

```
grep -n "who at the Trust types in deposits (row" .decision-log.md
grep -n "upload.fallback.body\|upload.password.kept" packages/i18n/locales/en/nominee-console.json
grep -rn "signedReadUrl" apps/api/src/modules/reconciliation            # one hit, a comment: nothing opens a statement
git grep -niE "claim[- _]terms" -- apps packages                          # a comment, and tests of other words: nothing shows or records them
grep -n "a password leaves here only" packages/domain/src/reconciliation/statement-passwords.ts
grep -nE "role: '|  CLAIM_FILE,|  RECONCILIATION_REVIEW|\[RECONCILIATION_REVIEW" packages/domain/src/rbac/roles.ts
```
