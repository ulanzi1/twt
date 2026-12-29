---
baseline_commit: 3dc7b5ffe
---

# Story 7.24: Accept a 16-character payment number `[CORRECTIVE]`

Status: done

<!--
v1.0 (2026-12-29) - CREATED by bmad-create-story 7.24 at 3dc7b5ffe (= origin/main, fetched), worktree .claude/worktrees/7-24-16-character-number,
branch story/7-24-accept-a-16-character-payment-number. The branch tracks origin/main: push the first time with an explicit refspec. `pnpm install` is done there.
v1.1 (2026-12-29) - VALIDATED by bmad-create-story validate 7.24. Ten points applied. DL3 is stricter than in v1.0.
v1.2 (2026-12-29) - DL1 to DL6 ANSWERED by BigDev, all A, the Hindi included: `2026-12-29-713`, committed alone. Ready to build.

NUMBERS, seen 2026-12-29 over main and the local branches. Re-take each one immediately before writing it:
  decision id: next free 2026-12-29-714 (this story took -713; 6.42's branch holds up to -712) | migration: NONE | permission key: NONE | feature flag: NONE | ADR: none new (0033 gets
  an addendum) | roster row: none new (Row 81 (j) gets a dated line at landing)

"Measured" = the repo's own reader run on BigDev's real samples by a scratch script, counts and masked shapes only. "Tried" = a scratch script, or (v1.1) Task 2
built in a scratch copy of `packages/bank-parsers`, with that package's tests run on it. No repo code was written. Line numbers drift: re-read the FUNCTION they name.
-->

## Story

As a **member who paid by NEFT**,
I want to enter the 16-character number my bank gave me,
so that my payment can be matched like anyone else's.

## What is wrong today

1. **The number is refused.** FR-28 allows 12 digits or 22 characters. Three patterns copy it: the contribution's, the membership fee's (also used for the fee's
   bank date), and the one on the events.
2. **The statement reader sees the number and drops it.** The line is saved with no number, so the matcher can never use it.
3. **A trustee's confirmation loses it too.** `postConfirm` tests the line's number against the old pattern. A list from Story 7.17 can already hold a 16-character
   number; it is thrown away there, and the member's own typing is recorded instead.
4. ⚠ *Found while writing this story:* **a member whose family gave no UPI ID never sees a box for the number.** The code calls that the
   ordinary case, and it is the one in which people pay by bank transfer. There `pay.tsx` says *"You can still transfer using the account details above"* and then shows no box and no amount. The server sends neither the
   amount nor the reference (`tr`) that the box needs. Fixing 1 to 3 alone would change nothing for them.

## What was found (facts to build on)

| # | Fact | How known |
|---|---|---|
| F1 | Five files could be read line by line (Axis, HDFC, ICICI, SBI, Canara; not the PDFs, the locked files or Indian Bank's). **32 deposits carry a 16-character number (Canara 20, ICICI 6, SBI 6): exactly one each, and every one of those lines says NEFT**; 4 of ICICI's say RTGS as well. No deposit without the word NEFT has one | Measured |
| F2 | **They come in three shapes, not the two of `-677`:** nine digits, two letters, five digits (18); five letters, eleven digits (13); four letters, twelve digits (1). ⛔ So the shape cannot be a list of known ones | Measured |
| F3 | **A masked card number fits today's `NEFT_NUMBER`:** `123456XXXXXX1234` has ten digits and a letter. HDFC prints 27 of them and Axis 1, all on money out, none on a NEFT line. Money out also carries other 16-character bank ids in the reference column (12 in HDFC's file) | Measured; tried |
| F4 | HDFC prints a 12-digit number as **16 digits, `0000` first**. A member at HDFC who copies it from their own statement is refused today | `payment-number.ts`; 7.19 F6 |
| F5 | The matcher, "one deposit, one member", the duplicate signal and the fee's UNIQUE `(pariwar_id, utr)` all compare **letter for letter**. Only the fee's bank date ignores case. Banks print capitals; a phone keyboard may not | `matcher.ts`; `matcher-reads.ts`; `write.ts`; migration 0029; `isSameStatementReference` |
| F6 | `isSame()` calls two DIFFERENT 16-character numbers the same, because neither was ever saved. Once they are saved that is a fault | `payment-number.ts` |
| F7 | `hasNeftAround()` lets a file pass when a NEFT number stands NEXT TO its payment, "because it is never saved". Once numbers are used, such a member would look unpaid and nobody would be told | `payment-number.ts`; `prove.ts` |
| F8 | A line's saved id contains `READER_VERSION`. The matcher reads a stored file **once**: saved or finished statements are skipped. So a new version saves no line twice, and files saved before this story keep their empty numbers. No real drive exists | `matcher-worker.ts`, Phase 2 |
| F9 | The API hands a handler the PARSED body (`fastify-type-provider-zod` 4.0.2 returns `result.data`), so a change made by the schema reaches the database | Read |
| F10 | `z.string().trim().regex(…).transform(…)` works inside a `.strict()` object and still prints its pattern in `openapi/v1.yaml` (zod 3.25.76, zod-to-openapi 7.3.4) | Tried |
| F11 | On the two fee screens a wrong number goes to the server and comes back as *"We couldn't complete your payment just now. Please try again."* | `FeePaymentBody.tsx`; `(renewal)/payment.tsx` |
| F12 | ⛔ **Counting a 16-character word everywhere breaks files that read today.** A PDF with its UPI numbers on their own lines and a bank's 16-character id wrapped below them: read today, `ambiguous` then. A CORRECT staff list for a file with such an id under a heading nobody knows: no doubts today, `number_differs` on every deposit then. Counted only where the payment says NEFT, both stay as they are | Tried |
| F13 | A deposit with a 16-character word and NO channel word reads today, without a number and without a word to anybody. Sending it to staff changes none of Axis, HDFC, ICICI, SBI or Canara | Tried; measured |
| F14 | On `pay.tsx` a failed load of the payment details shows the spinner for ever: `intentLoading \|\| intent === null` is asked before `intentLoadFailed`, and `intent` is always `null` then. *Try again* is never shown | Read |

RBI's FAQ gives the 22 characters of RTGS. No RBI text for NEFT's 16 was found, only bank and payment sites, so F1 and F2 are the evidence.

## Rulings this story relies on (quoted; do not re-open)

- **`2026-12-27-677`** (author-commit, BigDev): *"add a new row to accept 16 characters everywhere: the donation screen, the joining fee, the CSV reader and staff
  typing."* It amends FR-28. It asked this story for the reader's rule, for capitals, and for the member's line in both languages.
- **`2026-12-27-686`**: a reference column does not overrule a DIFFERENT number right after the channel word. **`2026-12-27-689`**: wrapped PDF text is never guessed.
- **`2026-12-27-682`** (7.19's DL10): money in with a payment number is a `credit`, whatever words stand beside it.
- **`2026-09-10-212`** cl.2 (Trustee-ratified): the family's UPI ID stands on the payment screen. `pay.tsx` gives the reason: so that a member can pay from another app or
  phone. ⚠ That reason is the code's comment, not the Panel's words. Such a member also finds no box until they press the UPI button here (DL4).

**The Panel gate, applied:** no question. Which numbers are accepted, and a line that describes a number, change nothing about what the Trust owes, discloses or may
do with data. `-677` item 1 left this check to this story. BigDev has read and approved the Hindi (DL5, `-713`).

## Decisions - ANSWERED 2026-12-29, all A (`2026-12-29-713`; do not re-open)

| # | Question | A (chosen) | B (not chosen) |
|---|---|---|---|
| DL1 | What counts as a 16-character number? | Letters and digits, **at least eight digits and at least one letter**, and not a masked card number (`XXXX` inside). The same rule for members, staff and the reader. *Cost:* a bank that prints 16 digits and no letter would be refused. None was seen. | Any 16 letters or digits. *Cost:* a member can paste a full card number, and we would store it. |
| DL2 | Small letters, and HDFC's four zeros? | The server saves every number in **one form**: capitals, spaces at the ends removed, `0000` + 12 digits saved as the 12. *Cost:* a member may later see their number in capitals, not as typed. | Saved as typed. *Cost:* a payment typed in small letters is never matched. |
| DL3 | When does the reader take a 16-character word for a payment number? | **Only on a line that says NEFT.** A deposit in the drive's days whose only number is such a word, on a line that does NOT say NEFT, sends the file to staff: whether it names UPI, IMPS, RTGS or no channel at all (F13). So does a NEFT deposit whose number stands off its own line (F7). Today all of these pass and nobody is told. *Cost:* a few more files may go to staff, also for an interest or cash line with such an id. None of the unlocked samples that read today does; the locked ones are Task 9. | On any line. *Cost:* a bank's own id could be saved as somebody's payment number. |
| DL4 | The missing box (point 4 above): in this story? | **Yes.** Once an account is chosen, the amount and the number box are always on the page, with or without a UPI ID, and without pressing the UPI button first. *Cost:* the story grows by one server field pair and one screen change; a member sees the box before they have paid. | A new row. *Cost:* until it is built, a member who can only pay by bank transfer has nowhere to put the number, so criterion (j) of Row 81 is not truly met. |
| DL5 | The words W1 to W5 below | As written | BigDev's changes |
| DL6 | A wrong number on the fee screens (F11) | The app says so **before** sending, with W2. *Cost:* one more line in two languages. | Leave the general line. *Cost:* the member is told to try again and fails again. |

### Words (DL5)

| # | Where | English | Hindi |
|---|---|---|---|
| W1 | `contribution` `upi_intent.utr_invalid` (changed) | *"That doesn't look like a UTR. It is usually 12 numbers, or 16 or 22 letters and numbers."* | *"यह UTR जैसा नहीं लगता। यह आमतौर पर 12 अंक, या 16 या 22 अक्षर और अंक होता है।"* |
| W2 | `common` `payment.utr_invalid` (new; both fee screens) | the same as W1 | the same as W1 |
| W3 | `contribution` `upi_intent.utr_prompt_transfer` (new; above the box when there is no UPI ID) | *"After you transfer the money, enter the payment number (UTR) from your bank here."* | *"पैसे भेजने के बाद, अपने बैंक से मिला भुगतान नंबर (UTR) यहाँ लिखें।"* |
| W4 | Admin, `feeBankDatesEn.prompts.referenceShape` (changed; staff copy fixed by `-510`, so it needs this decision) | *"A payment reference is 12 digits, or 16 or 22 letters and digits."* | English only |
| W5 | `contribution` `upi_intent.utr_aria_transfer` (new; what a screen reader says for the box when there is no UPI ID) | *"Payment number from your bank, also called UTR"* | *"आपके बैंक से मिला भुगतान नंबर, जिसे UTR भी कहते हैं"* |

## Policy meaning (AI-10-1)

Two conditions change. Neither decides who may have a benefit; both decide whether a payment can be recognised.

- **Wider:** *"I can enter the number my bank gave me, whichever way I paid, and see where to enter it."*
- **Narrower, for a file and not a person (DL3):** *"If the bank's file does not show my payment's number clearly, a person looks at the file; I am not called unpaid."*

Checked against the Niyamavali on 2026-12-29 (search for UTR, NEFT, RTGS, reference and transaction number, संदर्भ): it says nothing about a payment number's form. No conflict.

## Acceptance Criteria

**AC1 - One rule, one saved form (DL1, DL2).**
**Given** a payment number from a member or from staff
**When** the server takes it
**Then** spaces at the ends are removed, letters become capitals, and `0000` + 12 digits become the last 12
**And** it is accepted when it is 12 digits, 16 characters under DL1, or 22 letters and digits
**And** refused otherwise: any other length, only zeros, 16 digits without a letter (but for `0000…`), a masked card number.

**AC2 - The contribution (`POST …/contribution/attest`).** A 16-character number is accepted, whatever its case, and the event holds the saved form. Every other wrong
length still shows W1 on the screen and keeps Confirm off.

**AC3 - The fee: joining, later payment and renewal.** The same numbers are accepted on both fee screens, and the receipt holds the saved form. The same number in other
letters is the SAME number: the one-number-per-Pariwar rule catches it. A wrong one shows W2 before anything is sent. ⛔ After that line, *Continue without paying* works
again, as it does today after a failed Confirm.

**AC4 - The fee's bank date (finance officer).** The same numbers are accepted, `0000…` included, and compared with the receipt as today. A wrong one shows W4.

**AC5 - The number box is there for everyone who can pay (DL4).**
**Given** a member has chosen an account of a family with no UPI ID
**When** the page opens
**Then** it shows the amount, the account details, W3, the box and Confirm, and Confirm records the number exactly as the UPI way does
**And** where the family has a UPI ID, the box is on the page before the UPI button is pressed
**And** with no drive or no account there is no box, as today
**And** when the payment details fail to load, the page says so and shows *Try again*, not a spinner for ever (F14)
**And** when the account's details cannot be shown, the page does not say *"use the account details above"*; the box stays, for a member who has already paid.

**AC6 - The reader (DL3).**
**Given** a deposit whose line says NEFT and carries one 16-character number
**When** the statement is read
**Then** the line is saved with that number, as a `credit`
**And** a 16-character word on a line that does not say NEFT is never saved as a payment number
**And** two different numbers of one rank, or a reference column that differs from the number right after the channel word, still give none (`-686`), **16-character numbers
now included** (F6)
**And** inside the drive's days, a deposit that names UPI, IMPS, NEFT or RTGS and gives no usable number sends the file to staff (F7 included)
**And** so does a deposit that names no channel and whose only number is a 16-character word (F13).

**AC7 - The PDF's side, and the check of a list.** Where the reader asks "is there a number in this text" (`holdsPaymentNumber`, `numbersIn`), a 16-character number counts
**when the text, or the line of the payment it stands beside, says NEFT**, and not otherwise (F12). A file or a staff list that is accepted today, with a bank's own 16-character
id beside UPI payments, is still accepted, with the same numbers and no new doubt. ⛔ The rule of `-689` does not change.
**Exception (code review 2026-12-29; BigDev chose to accept it):** a PDF whose UPI numbers stand on their own lines with such an id wrapped below each, and a NEFT
payment beside one of those ids, is not read (`not_proved ambiguous`) and goes to staff, who type its list. Before, it was read, with no number for the NEFT
payment. Nothing shows whose a wrapped word is, and `-689` does not let the reader guess. Inside the cost of DL3 (`-713`). No unlocked sample stops reading.

**AC8 - From the member to Verified.** A member types their NEFT number in small letters, the family's CSV shows it in capitals, and the matcher confirms them. A trustee who
confirms a case on a line with a 16-character number records the LINE's number, without `utrFromMember`, so nobody else can be confirmed on that deposit.

**AC9 - What was saved before stays valid.** Events and receipts with 12 digits, or 22 characters in either case, still pass their schemas. No migration.

**AC10 - `READER_VERSION` is `table@2`.** Files that hold no 16-character word give the same dates, amounts and numbers as before.

## Tasks / Subtasks

- [x] **Task 0 - Before code**
  - [x] 0.1 `git fetch origin` and **rebase: `main` HAS moved** (13.9's commits are on it: `openapi/v1.yaml`, `common.json`, `(signup)/payment.tsx`, `contracts/src/index.ts` and
        `fee-optional-payment-step.test.ts` changed). 6.42's branch is built on 13.9 and not on `main` yet. Read those files again after the rebase.
  - [x] 0.2 DL1 to DL6 answered by BigDev, all A, and recorded as `2026-12-29-713`, committed alone, before any code.
- [x] **Task 1 - The rule (AC1, AC9)**
  - [x] 1.1 `packages/domain/src/contribution/payment-number.ts` (new, pure, exported from `contribution/index.ts`): `NEFT_NUMBER` with the card-mask exclusion, moved here
        from `@twt/bank-parsers`; `savedPaymentNumber`, moved too. ⚠ `bank-parsers/src/payment-number.ts` still exports it: the API and an admin test (by path) take it from there. Tried: `/^(?=(?:.*\d){8})(?=.*[A-Z])(?!.*X{4})[A-Z0-9]{16}$/`.
  - [x] 1.2 `savedPaymentNumber` returns capitals for 22 characters. A 16-character word must be in capitals already, because this function also reads a FILE's words. A
        PERSON's text goes through `.trim().toUpperCase()` first: `statement-lists.handlers.ts` `postList`.
  - [x] 1.3 `CONTRIBUTION_UTR_REGEX` gets the 16-character arm; the 22 arm keeps `[A-Za-z0-9]` (AC9). Correct the three messages and the comment above it.
  - [x] 1.4 `packages/contracts/src/payments/payment-number.ts` (new): ONE schema, `trim`, then a pattern that takes both cases and `0000…`, then the transform to the saved form
        (F10). `ContributionUtr`, `VyawasthaShulkConfirmRequest.utr` and `FeeBankDateRequest.statement_reference` all use it. ⛔ No `@twt/domain` import: this file is in the
        mobile bundle. ⚠ `FeeBankDateRequest`'s message must stay static (it never quotes the value).
        ⛔ Then DELETE `VYAWASTHA_SHULK_UTR_RE` and `STATEMENT_REFERENCE_RE`: `FeeBankDatesPage.tsx` tests the second one, and left alone it would go on refusing 16 characters.
  - [x] 1.5 The admin list reader's `paymentNumberOf` calls the contracts function instead of its own copy. Its LOCKSTEP test expects small letters to be refused; that changes.
  - [x] 1.6 Lockstep: for a table of texts, contracts' answer for `text` equals domain's for `text.trim().toUpperCase()`. ⛔ Not for the raw text: domain refuses small letters on
        purpose (1.2), so that test could only pass by making the FILE reader accept them. 1.5's admin test the same way. The two tests that compare regex objects today (`contributions.test.ts`,
        `claims-fee-bank-date.test.ts`) must be rewritten to compare ANSWERS; they cannot look inside a transform.
- [x] **Task 2 - The reader (AC6, AC7, AC10)** in `packages/bank-parsers/src/payment-number.ts`
  - [x] 2.1 A 16-character candidate carries its number. `findPaymentNumber` turns it into `found` when the line says NEFT, whatever else it says (F1: a line may name RTGS too). Otherwise the line keeps a kind of its own
        (rename `neft` to `unsure`; it no longer means that): no number, still `credit`, and inside the drive's days `readTable` refuses the file for it as it does for `two`,
        channel word or not.
  - [x] 2.2 "The line says NEFT" is asked of ALL its cells, as `readTable` does with `own`: a bank may print the channel in a column of its own. Give the text to
        `findPaymentNumber`; its three callers are `readTable`, `readAsOne` in `pdf-rows.ts` and `depositOf` in `check-list.ts`.
  - [x] 2.3 `isSame` compares the numbers themselves. Keep the existing rules for a 12-digit number beside a 16-character word on a UPI or IMPS line (`two`).
  - [x] 2.4 Remove `hasNeftAround` and its use in `prove.ts`.
  - [x] 2.5 `numbersIn` and `holdsPaymentNumber` take a second text, by default the text itself, and count a 16-character number only when that one says NEFT (AC7). Give it: in
        `pdf-rows.ts` the whole payment line with its wrapped lines (`numbersBeside`, also for `onItsLine` and the joined text), the payment's line (`ownNumbers`), and that line with the
        lines over the page; in `check-list.ts` all the cells of the line (`hasOwn`). The other callers keep the default. In `pdf-rows.ts` a 16-character reference that stands whole on the payment's line is `whole` too.
  - [x] 2.6 A 22-character number is saved in capitals. `READER_VERSION = 'table@2'`. Pins of `table@1`: `read-file.test.ts`, `unchanged.test.ts`, `upload-core.spec.ts`,
        `reconciliation-match.test.ts`, `statement-wrong-drive-live.test.ts`, `bank-statement-upload-view.test.ts`.
  - [x] 2.7 `unchanged.test.ts`: the hashes contain the version, so all move. ⛔ Do not simply accept the new ones: first show that with the version and id left out nothing moved.
  - [x] 2.8 `packages/bank-parsers/README.md`: the rules above.
- [x] **Task 3 - The trustee's confirmation (AC8).** `postConfirm` needs no new code once 1.3 is in; prove it, and that the 409 for a second member holds.
- [x] **Task 4 - The box (AC5)**
  - [x] 4.1 `ContributionIntentUnavailable` gets optional `tr` and `amountInr`; the handler sends both for `vpa_not_collected` (also after a failed decrypt) and for no other reason.
        ⛔ No `superRefine`: it breaks the discriminated union. Hold the rule with a test. ⚠ `payment-contribution.test.ts` compares the whole answer (`toEqual`) in three places:
        they get the two fields.
  - [x] 4.2 `pay.tsx`: the amount, the box, the error lines and Confirm become ONE block used by both branches. `onConfirm` takes `tr` from either answer. ⚠ It has two more
        `available` tests: the guard at its top, and the one retry after a stale `tr`; both must accept the second kind.
  - [x] 4.3 The UPI branch loses the condition `launched || noApp || launchError` around the box. The failure coach and its own conditions stay as they are.
  - [x] 4.4 Ask `intentLoadFailed` BEFORE `intentLoading || intent === null` (F14). ⚠ Keep that second text as it is: `pay-screen-disclosure-render.test.ts` looks for it.
  - [x] 4.5 With no UPI ID: the large red *Get help* button goes, because the shared block has a small one and Confirm must be the one main button; the box is spoken as W5 and
        Confirm by its visible words (`confirm_cta`), not *"Save your UPI reference number"*. `manual_transfer_hint` is not shown when `selectedAccountAllFieldsUnavailable`.
  - [x] 4.6 Correct the stale flow comment at the top of `pay.tsx` (`deferred-work.md` lists it) and close that item.
- [x] **Task 5 - The fee screens and staff words (AC3, AC4)**
  - [x] 5.1 `FeePaymentBody.tsx` and `(renewal)/payment.tsx`: check the shape before sending; W2. ⚠ In `FeePaymentBody` also `setConfirmFailed(true)`: otherwise *Continue without
        paying* stays off and the member is stuck.
  - [x] 5.2 W1, W2, W3 and W5 in both languages; W4 in the admin file and its test. `FeeBankDatesPage` checks with the shared schema.
- [x] **Task 6 - Tests** (see Testing). **Task 7 - Regenerate** `openapi/v1.yaml`; compare it with anchors resolved.
- [x] **Task 8 - Walk it.** Emulator, by yourself, in Hindi and English: a family without a UPI ID, one with, both fee screens. Admin bank-date page in Chromium and WebKit.
      TalkBack does not block.
- [x] **Task 9 - The real samples again.** Counts only, before and after, all 16 files. Expected, and seen in the scratch copy: SBI 6 and Canara 20 deposits gain a number,
      and ICICI's 6 in every month of its file but the two that hold its odd line; no file that reads today stops reading. The four locked originals need BigDev to type the passwords into hidden boxes. ⚠ The locked SBI PDF
      read with deposits that name a channel and had no usable number: it is the one most likely to change.
- [x] **Task 10 - Records.** FR-28 in `prds/prd-TWT-2026-05-22/prd.md`, `epics.md` (its line and Story 7.24) and `ux-design-specification.md` (its *UTR self-attest* step also says that
      the box is the only thing on the screen after the UPI app: DL4 changes that); ADR-0033 addendum; `staff-bank-statement-list.md` if a word
      changes; `deferred-work.md`; the ledger. Row 81 (j) gets its MET line only at landing.
- [x] **Task 11 - Full checks** (green 2026-12-29), then a PR (⏳ not opened: BigDev, "do not open PR"; nothing is pushed. Opened and landed later the same day: PR #439): `pnpm turbo run lint test typecheck`, `pnpm microcopy:check`, `pnpm microcopy:test`, `ci:local` on :5433.

### Review Findings

Rebased onto `main` `f0a37611a` afterwards, all 16 commits with identical changes: the reviewed `642003de7` is now `43d77567a`, the review's fix `04cd2c1ae` is `03257d206`, its records `86d7e6ee2` are `54b5c805b`.
Code review 2026-12-29 of `642003de7` against `aac556bb4` (Blind Hunter, Edge Case Hunter, Acceptance Auditor). Triaged: 0 decision-needed, 5 patch, 2 defer, 10 dismissed.
The first three were reproduced on made-up lines and files, old reader beside new. All five patches were applied, then the fix diff was reviewed by the same three
layers before any commit: the two PDF fixes were wrong and were taken out again, so one finding is now a decision and one stays as it is.

- [x] [Review][Decision] HIGH (AC7), ACCEPTED (BigDev, 2026-12-29: the file goes to staff; AC7 carries the exception): one NEFT payment makes a UPI PDF with a bank's own 16-character ids unreadable. UPI numbers on their own lines, such an id wrapped below each, plus one NEFT payment: `table@1` reads it, `table@2` answers `not_proved ambiguous`; without the NEFT payment it reads. It fails safe (a person looks). The fix tried (skip such an id beside a payment that shows its own number) also skipped the member's number when the bank's id stood on the NEFT line and the number wrapped below, and the BANK'S id was saved: nothing says whose a wrapped word is (`-689`). [packages/bank-parsers/src/pdf-rows.ts:393]
- [x] [Review][Patch] MEDIUM: a bank's own 16-character id in the reference column was saved as the payment number. FIXED: a column number that nothing right after the channel word confirms, beside a DIFFERENT 16-character word in the text of a NEFT line (each line by itself, and joined), is `two` (the 12-digit column of the completion note too); on a UPI or IMPS line (the first of UPI, IMPS and NEFT, in the narration or on the whole line) a 16-character word never hides a 12-digit number. [packages/bank-parsers/src/payment-number.ts]
- [x] [Review][Patch] LOW, NOT FIXED: a PDF whose number stands whole on its line, with "NEFT" only on a wrapped line, is refused (`table@1` read it with no number). The fix (count the word from the wrapped line) let a bank's id in the reference column "prove" the side and be saved. It fails safe. [packages/bank-parsers/src/pdf-rows.ts:410]
- [x] [Review][Patch] LOW: two doors had no test for the new forms. ADDED: small letters in a staff list (red without `.toUpperCase()`); the admin page sends a 16-character, a small-letter and a `0000…` reference. [apps/api/tests/integration/reconciliation/statement-lists.spec.ts] [apps/admin/tests/fee-bank-dates.test.tsx]
- [x] [Review][Patch] LOW (Task 10, DL4): the UX specification's "Return — the UTR paste" still said the screen after the UPI app is a single text field. FIXED. [_bmad-output/planning-artifacts/ux-design-specification.md:981]
- [x] [Review][Defer] The pay screen says "use the account details above" and shows no box when the intent answers `account_not_found` or `accounts_not_collected` [apps/mobile/app/(contribution)/pay.tsx:561] — deferred, pre-existing
- [x] [Review][Defer] The one retry after a stale reference does not load the account details again, so a number can be recorded against a new drive while the old family's account is on screen [apps/mobile/app/(contribution)/pay.tsx:311] — deferred, pre-existing on the UPI path; a family with no UPI ID now reaches it too

Left as they are after the fix review (each goes to a person, never a wrong number): a NEFT line with a bank's own id in its text now goes to staff even when the
reference column is right; so does one whose narration holds a 22-character number broken after its sixteenth character, or a name starting "Upi" BEFORE the word
NEFT beside a 12-digit account number.

## Dev Notes

### Traps

1. ⛔ **Widening the patterns is not the story.** Without Task 2 nothing matches; without Task 4 most NEFT payers have no box.
2. ⛔ **Two saved forms.** If one door skips the transform (the fee, the bank date, a list, the reader's 22 characters), a payment is lost without an error. AC1 is one schema for
   that reason.
3. ⛔ **"A number is there" and "the number is saved" were the same question for NEFT; now they are not.** `hasNeftAround`, `isSame` and `kind !== 'none'` each rested on it.
4. **`typeOf` treats any kind but `none` as `credit`.** Keep that for `unsure`, or a note with "fee" in it becomes a `charge`.
5. **The check of a list** (`check-list.ts`) already accepts 16 characters and only confirms what a person says. ⛔ Do not tighten it with DL3. `unsure` still means that the line shows a
   number (`hasOwn`), as `neft` does today.
6. **An attestation is written once.** A second number from the same member changes nothing (`attestContributionUtr` is idempotent on `tr`). Not this story's.
7. **Admin code may not contain some words**, comments included (`microcopy.yaml`): run the gate early.
8. **`apps/mobile` CAN mount a screen in tests** (jsdom, with `tamagui`, `react-native` and the API mocked): `fee-optional-payment-step.test.ts` mounts the joining step,
   `fee-due-card.test.ts` the renewal screen. The older `pay-screen-*` tests only read the source; a text search cannot show that the box works. `pay-screen-disclosure-render.test.ts` holds an ORDER that Task 4 must keep: the
   suspension notice before the account details, and before anything the member can act on.
9. The jobs worker and the API must be deployed together: both read the same file, and a different reader version gives a different answer.

### Files

| File | Change |
|---|---|
| `packages/domain/src/contribution/payment-number.ts` | NEW: the rule |
| `packages/domain/src/contribution/events.ts`, `index.ts` | the third arm; the export |
| `packages/contracts/src/payments/payment-number.ts` | NEW: the one schema |
| `packages/contracts/src/contributions/upi-intent.ts`, `payments/vyawastha-shulk.ts`, `claims/fee-bank-date.ts` | use it; `tr` and `amountInr` when there is no UPI ID |
| `packages/bank-parsers/src/payment-number.ts`, `prove.ts`, `pdf-rows.ts`, `check-list.ts`, `index.ts`, `README.md` | Task 2 |
| `apps/api/src/modules/payment/handlers.ts`, `reconciliation/statement-lists.handlers.ts` | 4.1; 1.2 |
| `apps/mobile/app/(contribution)/pay.tsx`, `app/(renewal)/payment.tsx`, `components/fee/FeePaymentBody.tsx` | Tasks 4 and 5 |
| `apps/admin/src/modules/bank-statements/list-reader.ts`, `fee-bank-dates/*` | 1.5; 5.2 |
| `apps/mobile/tests/unit/pay-screen-number-box.test.ts` | NEW: the pay screen, mounted |
| `packages/i18n/locales/{en,hi}/{common,contribution}.json`, `openapi/v1.yaml` | words; generated |

**Read, not changed:** `matcher.ts`, `matcher-reads.ts`, `matcher-write.ts` (exact comparison is right once both sides are in one form), `matcher-worker.ts`,
`reconciliation-review/handlers.ts`, `vyawastha-shulk/handlers.ts` (it uses the parsed body).

### Must keep working

12-digit and 22-character numbers on every door · HDFC's `0000…` in a file · every refusal in `payment-number.test.ts` except the ones this story names · the coach,
the stale-`tr` retry, and the change to the other account, which clears the box · a fee payment typed twice is still a re-confirm for its owner.

### Testing

Made-up data only; ⛔ no line of a real statement. New file shapes go into `packages/bank-parsers/tests/support/files.ts`.

- **Rule:** the three shapes of F2; small letters; `0000…`; 16 digits; zeros; both card masks of F3; 15 and 17 characters; 22 in both cases; an old event with 22 small letters.
- **Reader:** NEFT with one number, in the narration, in the reference column, and with the channel in a column of its own; two different ones (`two`); a UPI line with only a
  16-character word (file to staff); a line with no channel and only such a word (to staff in the drive's days; outside them no number, `credit`); a NEFT number off its line in a PDF (to staff:
  *"a NEFT number that wraps"* in `pdf.test.ts` says the opposite today and changes). Both files of F12, read and list. ⭐ In the scratch copy the only other tests that changed were the
  five in `payment-number.test.ts` that expect `neft`, and the version pins. Any other red one is a fault of the change: *"a payment whose text runs over the page break"* must stay
  green as it is.
- **End to end, live database** (`statement-end-to-end.spec.ts`): AC8, small letters against capitals, up to Verified. The trustee's confirm and its 409 beside
  `review-decision-guards.spec.ts`. The fee's duplicate in another case.
- **Handler** (`payment-contribution.test.ts`): `tr` and amount for `vpa_not_collected` only; a number confirmed with that `tr`.
- **Mobile, MOUNTED** (trap 8): the pay screen with and without a UPI ID, no launch needed, and what Confirm sends; the stale-`tr` retry whose fresh answer has no UPI ID; a failed load
  shows *Try again*, and pressing it loads; the details that cannot be shown. Both fee screens: W2, and no request sent; *Continue without paying* free again after it.
- **Mutations, each run and each RED:** the mask exclusion removed; capitals removed from the contract; `0000` not stripped; the NEFT condition removed from
  `findPaymentNumber`, and from `numbersIn`; `unsure` let through without a channel word; `isSame` back to kinds;
  `hasNeftAround` back; the 16 arm removed from `CONTRIBUTION_UTR_REGEX`; `tr` not sent; `setConfirmFailed` removed; the two load tests
  of 4.4 swapped back.
- Check the machine's load first; one heavy run at a time. `@twt/bank-parsers` has time limits that fail under load: run it alone before calling a red one real.
  Type `env -u DATABASE_URL` for unit runs.

### From the stories before

- **7.19:** a running balance cannot show a wrong payment NUMBER; only the same days in two formats did (SBI's Excel beside its PDF). Compare that pair again in Task 9.
- **7.17:** its list already saves 16-character numbers, so point 3 of "What is wrong today" is live on `main`.
- **7.20:** the review found that the first fix of a finding was itself wrong. Have the fixes read by someone who did not write them.

### Not in this story

A member who paid on the last day and has no number yet (row `7-13`) · a second look at a number already entered · RTGS numbers of other lengths · a family's statement page (`7-25`) ·
the program that makes lists (`7-26`), which must follow DL1.

### References

[Source: `.decision-log.md` `-713`, `-677`, `-682`, `-686`, `-689`, `-212`] · [Source: `epics.md` Story 7.24, FR-28] · [Source: `prd.md` FR-28] · [Source: `7-19-read-a-statement-from-any-bank.md`
AC6, F6, Dev Agent Record] · [Source: `7-17-…md` F11, AC3] · [Source: `inventory-roster.md` Row 81 (j)] · RBI, RTGS FAQ: https://www.rbi.org.in/scripts/FS_FAQs.aspx?Id=65

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (claude-opus-5-6)

### Debug Log References

- Rebased onto `main` `46cbe454b` (13.9 landed) before any code: four commits, the same changes line by line, ledger and decision-log conflicts only. ⚠ `baseline_commit` stays `3dc7b5ffe`
  as created; the diff to review is `git diff origin/main...HEAD` (rebased a second time, onto `aac556bb4`, before the full checks).
- 2.7: the content hashes (id and version left out) were pinned on the OLD code first. After the change none of them moved; every full hash did, by the version alone.
- 24 mutants, each run, each RED: the story's list, and besides it the channel column not asked, a mobile after NEFT, 22 as printed, the box only after a launch, the hint beside hidden details, `tr` sent for every reason.
- **Emulator, 2026-12-29 (Pixel_9, dev build from this worktree, seeded API):** a family without a UPI ID in Hindi (amount, account details, W3, the box and Confirm as the page opens; `1234567890123456` ⇒ W1 and Confirm
  off; `sbin526010123456` ⇒ the yellow pill, and `SBIN526010123456` on the event); a family with one in English (the box before the UPI button; the coach only after it was pressed); the joining-fee and the renewal screens in
  both languages (W2; a small-letter number saved in capitals). Not shown: TalkBack, large fonts, the signup step, a real UPI app. With the keyboard open, W1 stands behind it until it is closed, as before this story.
- **The real samples, counts only (12 of 16 files; the old reader of `46cbe454b` beside the new one, every month as the drive's days):** SBI `.xlsx` 6, Canara `.CSV` 20 and ICICI `.xls` 6 deposits gain a 16-character number; every
  other date, amount, number and text is the same; no month and no file changed its answer (ICICI's two months with the odd line are not read, before and after).
  **The four locked originals** (BigDev typed the passwords into hidden boxes; nothing kept): the SBI PDF of twelve months 19 of 48 deposits, the locked SBI Excel 6 and the PDF of the same days 6; everything else the same, every month still
  read. ⭐ That Excel and that PDF give the same date, amount and number on every deposit. HDFC's PDF goes to staff, before and after.
- **Admin bank-date page, 2026-12-29, Chromium and WebKit (dev build, seeded API), 18 of 18:** three wrong numbers ⇒ W4 and nothing sent; a small-letter 16-character number and `0000` + 12 digits ⇒ recorded.
- `openapi/v1.yaml`: one pattern changed (`VyawasthaShulkConfirmRequest.utr`), checked with anchors resolved; the emission is deterministic.

- **Full checks, 2026-12-29, on the rebased branch, live database of its own (:5444):** lint and typecheck 21 of 21 packages; unit tests all packages; live database suites all nine packages (domain 11,203, API 5,042, jobs 2,771);
  accessibility scan; microcopy and friction gates; the other static gates. The first run was cut off when the Mac's session ended and had three reds: two unused names in a test (fixed), the friction disposition (written), and one
  time limit in `work.test.ts` under load (green alone and in the full run after it, no change). After that run only a test and two record files changed, so its green static gates were not run again.

### Completion Notes List

- **The rule** lives in `packages/domain/src/contribution/payment-number.ts`; contracts says it again for a person's text (one schema, four doors), and a table test holds the two together.
- **The pattern of DL1** is written so that it cannot run long on a long text (`(?:[A-Z]*\d){8}` after a length check); it accepts the same words.
- ⚠ **22 letters without any digit are now refused at the members' doors too.** The domain already refused them for lists and files, and the two must answer alike. No bank prints such a number.
- **`inReferences` asks the line as well:** a 16-character reference counts as whole on its line only where the line says NEFT. Otherwise a bank's longer id, cut at 16 by a narrow column, would send a file to staff that reads today (AC7).
- **On a NEFT line, a mobile number right after the channel word beside a 16-character number gives none** (the rule that 12-digit numbers already had).
- For the code review: a NEFT line whose reference column holds a 12-digit number and whose text holds a 16-character one, not right after the channel word, takes the reference column's, as before this story. No sample has such a line.

### File List

- `.decision-log.md`
- NEW `_bmad-output/implementation-artifacts/7-24-accept-a-16-character-payment-number.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`
- `_bmad-output/planning-artifacts/ux-design-specification.md`
- `apps/admin/src/modules/bank-statements/list-reader.ts`
- `apps/admin/src/modules/fee-bank-dates/FeeBankDatesPage.tsx`
- `apps/admin/src/modules/fee-bank-dates/i18n-en.ts`
- `apps/admin/tests/fee-bank-dates.test.tsx`
- `apps/admin/tests/statement-list-reader.test.ts`
- `apps/api/src/modules/payment/handlers.ts`
- `apps/api/src/modules/reconciliation/statement-lists.handlers.ts`
- `apps/api/tests/integration/claims/fee-bank-date.spec.ts`
- `apps/api/tests/integration/reconciliation/review-decision-guards.spec.ts`
- `apps/api/tests/integration/reconciliation/statement-end-to-end.spec.ts`
- `apps/api/tests/integration/reconciliation/statement-lists.spec.ts`
- `apps/api/tests/integration/reconciliation/upload-core.spec.ts`
- `apps/api/tests/integration/vyawastha-shulk/confirm-restores.spec.ts`
- `apps/api/tests/unit/payment-contribution.test.ts`
- `apps/jobs/tests/reconciliation-match.test.ts`
- `apps/jobs/tests/statement-wrong-drive-live.test.ts`
- `apps/mobile/app/(contribution)/pay.tsx`
- `apps/mobile/app/(renewal)/payment.tsx`
- `apps/mobile/components/fee/FeePaymentBody.tsx`
- `apps/mobile/tests/unit/bank-statement-upload-view.test.ts`
- `apps/mobile/tests/unit/fee-due-card.test.ts`
- `apps/mobile/tests/unit/fee-optional-payment-step.test.ts`
- NEW `apps/mobile/tests/unit/pay-screen-number-box.test.ts`
- `docs/adr/ADR-0033-bank-statement-intake-pipeline.md`
- `friction-budget.md`
- `openapi/v1.yaml`
- `packages/bank-parsers/README.md`
- `packages/bank-parsers/src/check-list.ts`
- `packages/bank-parsers/src/payment-number.ts`
- `packages/bank-parsers/src/pdf-rows.ts`
- `packages/bank-parsers/src/prove.ts`
- `packages/bank-parsers/tests/check-list.test.ts`
- `packages/bank-parsers/tests/payment-number.test.ts`
- `packages/bank-parsers/tests/pdf.test.ts`
- `packages/bank-parsers/tests/read-file.test.ts`
- `packages/bank-parsers/tests/unchanged.test.ts`
- `packages/contracts/src/claims/fee-bank-date.ts`
- `packages/contracts/src/contributions/upi-intent.ts`
- `packages/contracts/src/payments/index.ts`
- NEW `packages/contracts/src/payments/payment-number.ts`
- `packages/contracts/src/payments/vyawastha-shulk.ts`
- `packages/contracts/src/reconciliation/parse-result.ts`
- `packages/contracts/tests/claims-fee-bank-date.test.ts`
- `packages/contracts/tests/contributions.test.ts`
- NEW `packages/contracts/tests/payment-number.test.ts`
- `packages/domain/src/contribution/events.ts`
- `packages/domain/src/contribution/index.ts`
- NEW `packages/domain/src/contribution/payment-number.ts`
- `packages/domain/src/schema/bank_statement_entries.ts`
- NEW `packages/domain/tests/contribution/payment-number.test.ts`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/en/contribution.json`
- `packages/i18n/locales/hi/common.json`
- `packages/i18n/locales/hi/contribution.json`

## Change Log

| Date | Version | What |
|---|---|---|
| 2026-12-29 | 1.0 | Created. DL1 to DL6 proposed, not answered. Not validated. |
| 2026-12-29 | 1.1 | Validated; ten points applied. A 16-character word counts only beside NEFT (AC7, F12). DL3 stricter: no channel word also goes to staff (F13). The endless spinner on the pay screen (F14). Mobile tests are mounted. The old patterns are deleted. DL1 to DL6 still proposed, not answered. |
| 2026-12-29 | 1.2 | DL1 to DL6 answered, all A, W1 to W5 as written (`2026-12-29-713`). |
| 2026-12-29 | 2.0 | Built: Tasks 0 to 11. One rule and one saved form; the reader `table@2`; the number box for everyone who can pay; the fee screens say what is wrong. Emulator, browsers, all 16 real samples and the full checks done. Status review; no PR opened. |
| 2026-12-29 | 2.1 | Code review: a bank's id is no longer saved on a NEFT or UPI line; two doors got tests; one UX paragraph. AC7 has one accepted exception (a PDF goes to staff). Two PDF fixes tried and taken out. Status stays review until landed. |
| 2026-12-29 | 2.2 | LANDED on `main` by fast-forward (PR #439, `f0a37611a..0d429b347`, `scripts/land.sh 439`): `review` -> `done`. PR run `52512538213` 53/53 on attempt 1; `main`'s run `52515320535` 53/53 on attempt 1. Every "not pushed" line above is as written then. Row 81 (j) met. |
