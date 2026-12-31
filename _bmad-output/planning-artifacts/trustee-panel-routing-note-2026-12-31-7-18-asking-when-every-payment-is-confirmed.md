# Trustee Panel — may we ask a family for a statement when every payment is already confirmed?

> **Status: RULED — relayed by BigDev 2026-12-31, Decision `2026-12-31-758` (Trustee-ratified, DR + KB): A.** Earlier status lines follow, unedited.
>
> **Status: SENT to the Panel by BigDev, relayed 2026-12-31** (*"note sent"*). **Not ruled yet.** The file stands as committed at `3c04c9675`; the channel, the time and whether the text sent was that file are not recorded. The question, the
> options and the suggestion are frozen from here: a change is a follow-up note. The original status follows, unedited.
>
> **Status (as written): WRITTEN 2026-12-31; NOT SENT.** One question, about what a family is asked. No new words: it uses the words you approved.
> ⭐ **Nothing is live.** No family can open this page yet.

**§0 gate (applied before writing):** the Panel's. It is what the Trust asks of a family in mourning. **Not asked (ours):** how files are read, when the system marks a drive, and the staff's pages.

---

> ## ✅ PANEL RULED — relayed 2026-12-31, Decision `2026-12-31-758` (Trustee-ratified, DR + KB)
>
> Verbatim: *"by DR and KB / option A"*
>
> **A:** ask in the app, and our staff phone.
> **Not covered:** any other new sentence for a family; a family whose bank gives no second statement.
>
> Everything below is kept **unedited** as the question **as it was put**.

---

# The question

**In one sentence:** when every payment that members told us of has been confirmed, but we still need one more bank statement to mark the drive *"Verified"*, **may we ask the family for it?**

**Why it cannot be decided without you:** it asks a family in mourning for more work, although no member's payment depends on it.

## The one fact that decides it

**After a family sends a statement on a closed drive, the app now says *"If we need anything more, you will see it here."* In this case we do need more, and nothing appears.**

A drive is marked "Verified" only after we have read a statement, added after the drive closed, that reaches the last day to pay. If the file the family sent stops before that day, the drive waits. Today we ask for nothing, and our staff are not told to phone.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **Ask in the app, and our staff phone** (our suggestion). | The family reads which account, and from which day, on the page where it sends its statement. | It may have to go to its bank again, when every member's payment is already confirmed. |
| **B** | **Our staff phone; nothing new in the app.** | A person explains what is needed. | The page said that anything more would be shown there, and it is not. More calls for the helpline. |
| **C** | **Do not ask.** | The family is not troubled. | The drive stays closed and is not marked "Verified", unless the family sends a full statement on its own. The page's sentence stays untrue for this family. |

**Our reading: A**, because the page has already told the family where it will see the request.

**The words of A** are yours, unchanged (the bank, the number and the date are examples):

*When the statement that was sent stops too early:*

> The statement for this account does not show all the days we need: State Bank of India, account 12345674321. Please share one from 24 November to today.

> इस खाते के स्टेटमेंट में वे सभी दिन नहीं हैं जो हमें चाहिए: State Bank of India, खाता संख्या 12345674321। कृपया 24 नवंबर से आज तक का स्टेटमेंट साझा कीजिए।

*When no statement has been sent since the drive closed:*

> We also need a statement for this account: State Bank of India, account 12345674321. It should show 24 November to today, even if no money came in.

> हमें इस खाते का स्टेटमेंट भी चाहिए: State Bank of India, खाता संख्या 12345674321। इसमें 24 नवंबर से आज तक के दिन होने चाहिए, चाहे कोई पैसा न आया हो।

In this case a statement of **either** of the family's two accounts is enough. We would name **one** account only: the one whose statement stops short, or the first account when none was sent. The page offers both, so the family can send either. The approved words do not say that either will do.

---

# What is at stake right now

- **Live today:** nothing. No family can open the page until it is linked into the app.
- **Blocked:** this one change. The rest of the story goes on.
- **If nothing is decided:** such a drive stays closed, not "Verified", unless the family sends a full statement on its own.

---

# How much to trust this note

- **Earlier versions of this question:** none. But your ruling `2026-12-31-746` answered a question worded *"when a drive has closed and we still need a statement for one of the family's two accounts"*. Those words can be read to cover this case. The same note also told you, for information, that *"the other statement is asked for only while a payment that a member entered is not confirmed"*, and it was built that way. We ask you rather than read your ruling wider ourselves.
- **Corrected in this note:** nothing.
- **Still uncertain:** how often a family's file stops before the last day. The case was found by reading the code in review; it has not been tried on a running system.

---

# In plain English

A family sends its bank statement after the drive has ended, and the screen says we will show it there if we need anything more. Sometimes the statement stops a few days short. Everyone who told us they paid has been confirmed, so no one is at risk, but we still cannot mark the drive "Verified". Today the screen then stays silent. We suggest asking the family, on that screen and by phone, with the words you already approved.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

`2026-12-31-746` item 1: *"**Q1 — A and C together.** A as put: *"**Ask in the app, in the words below** (our suggestion)."* C as put: *"**Nothing in the app. Our staff phone the family.**"* The Panel takes the asking of A and the phone call of C."*
Item 3: *"**Q2 — A, as put:** *"**Say that we will check it, and where they will see it if we need more**"*"*.
*"Told in the note, and not objected to (⛔ not a ratification): not every family is asked"*.

## E2 — What is NOT ratified

No ruling says whether a family is asked when every entered payment is confirmed. The need for one statement from after the close is the author's (`2026-12-26-652` DL4; `2026-12-31-745` item 1).

## E3 — What the code does

At `08160266d`: an account is asked for only when both accounts are needed (`settlement-read.ts`, `isAsked = bothNeeded && …`); the drive has what it needs, with everyone confirmed, only when a late statement reaches the last day (`drive.everyoneConfirmed && isEndReached`). The staff page shows what is missing, with no *"Phone the family"* line. Inferred from the code; not run.

## E4 — Commands to re-verify

```
grep -n "Q2 — A, as put" .decision-log.md
grep -n "If we need anything more" packages/i18n/locales/en/nominee-console.json
grep -n "const isAsked = bothNeeded" packages/domain/src/reconciliation/settlement-read.ts
grep -n "drive.everyoneConfirmed && isEndReached" packages/domain/src/reconciliation/settlement-read.ts
grep -n "F2 | An account is asked for" _bmad-output/implementation-artifacts/7-18-a-late-statement-for-each-family-account.md
```
