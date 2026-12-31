# Trustee Panel — a follow-up: may the family see its whole account number, not only the last four digits?

> **Status: RULED — relayed by BigDev 2026-12-31, Decision `2026-12-31-747` (Trustee-ratified, DR + KB): A.** Earlier status lines follow, unedited.
>
> **Status: SENT to the Panel by BigDev, relayed 2026-12-31** (*"note sent"*). **Not ruled yet.** The file stands as committed at `16f44e2a1`; the channel, the time and whether the text sent was that file are not recorded. The question,
> options and suggestion are frozen from here. The original status follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-31; READY TO SEND, not sent.** A follow-up to the note you ruled today (`2026-12-31-746`). One question, about one phrase. Your answers on Q1 and Q2 stand.
> ⭐ **Nothing is live.** The system is not in production, and this page is not built yet.
> **Checked:** every command in E4 was run on 2026-12-31 on the code and records at `d1c266c93`, and each result is as stated.

**§0 gate (applied before writing):** the Panel's, because it changes words you have just ruled. **Not asked (ours):** how the number is stored and protected.

---

> ## ✅ PANEL RULED — relayed 2026-12-31, Decision `2026-12-31-747` (Trustee-ratified, DR + KB)
>
> Verbatim: *"by DR and KB / option A"* — our suggestion, as put.
>
> Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** on the page where a family sends its bank statement, **may each account be named by its whole number instead of its last four digits?**

**Why it cannot be decided without you:** the words you approved today say *"account ending 4321"*.

## The one fact that decides it

**It is the family's own account, and members who pay already see both whole numbers in the app.** Hiding the number from the family itself protects nobody.

---

# What you are choosing between

| | Option | What the family reads | Cost |
|---|---|---|---|
| **A** | **The whole number** (BigDev's wish, and our suggestion). | *"State Bank of India, account 12345674321"* / *"State Bank of India, खाता संख्या 12345674321"* | Whoever holds the family's phone while this page is open can read both numbers. |
| **B** | **The last four digits,** as you approved. | *"State Bank of India, account ending 4321"* / *"State Bank of India, खाते के अंतिम अंक 4321"* | A family may not know its account by four digits, and may send the statement of the wrong one. |

**Our reading:** **A**, **because** the family can compare the number with the one on its statement, and pick the right account.

---

# What is at stake right now

- **Live today:** nothing.
- **Blocked:** nothing. The page is built with A meanwhile; changing it back is small. No real family sees it before you have answered.
- **If nothing is decided:** your words of today stand, and the page goes back to B before the first real drive.

---

# How much to trust this note

- **Earlier versions of this question:** today's note told you, for information, that the family's page shows the last four digits. That was our own caution, not something we had found to be needed.
- **Corrected in this note:** nothing.
- **Still uncertain:** no family has seen either form.

---

# In plain English

We first planned to show a family only the last four digits of its own account. There is no good reason to hide it from them: it is their account, and members already see it when they pay. The whole number helps the family send the right statement. We suggest showing it.

*If this section and the evidence below ever disagree, the evidence is the record.*

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **`2026-12-31-746`** (Trustee-ratified, DR + KB), item 1: *"The four texts of A, in both languages, are in force as they stand in the note."*
>
> **`2026-09-04-190`** (Trustee-ratified), cl. 3: *"A LOGGED-IN MEMBER SEES THE COMPLETE BANKING INFORMATION."*

**What each answer would change.** A changes one phrase in the texts of `-746` item 1: *"account ending {digits}"* / *"खाते के अंतिम अंक {digits}"*. B changes nothing.

## E2 — What is NOT ratified

- That the family's page shows the last four digits: told for information in today's note, point 3. BigDev's change: `2026-12-31-745`, third dated line (author-commit).

## E3 — What the code actually does (read, not run)

- The payment screen and the drive's page show the whole number. In Hindi they call it *"खाता संख्या"*.
- The family's statement page shows no number today.

## E4 — Commands to re-verify every claim

```
# E1 — each prints 1
grep -c 'The four texts of A, in both languages, are in force as they stand in the note' .decision-log.md
grep -c 'A LOGGED-IN MEMBER SEES THE COMPLETE BANKING INFORMATION' .decision-log.md
# E2 — prints 1
grep -c 'Third dated line, 2026-12-31 (author-commit, BigDev): THE FAMILY SEES ITS WHOLE ACCOUNT NUMBER TOO' .decision-log.md
# E3 — each prints 1; the last prints 0
grep -c 'value={selectedAccount.accountNumber}' "apps/mobile/app/(contribution)/pay.tsx"
grep -c 'value={account.accountNumber}' apps/mobile/components/drive-detail/MemberDriveDetail.tsx
grep -c '"label.account_number": "खाता संख्या"' packages/i18n/locales/hi/member-drive-detail.json
grep -c 'accountNumber' apps/mobile/components/nominee-console/BankStatementUpload.tsx
```
