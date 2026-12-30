---
baseline_commit: 44d781383
---

# Story 7.28: The Check Warns When Payment Numbers May Stand on the Wrong Payments `[CORRECTIVE]`

Status: done

**Decided:** the warning, its own row, and its two sentences (`2026-12-30-739` items 5 and 7, and its first dated line); DL1 to DL3 as proposed (its second dated line); the validation's nine changes (BigDev: "all", 2026-12-30). Nothing is open. No question for the Panel.

<!--
v1.0 (2026-12-30) - CREATED by bmad-create-story 7.28, split from Story 7.26 (its AC7 and Task 1). Branch story/7-28-check-warns-when-numbers-may-stand-on-the-wrong-payments, in the
worktree .claude/worktrees/7-26-statement-list-program, on top of the 7.26 records (they land with it). No upstream: push the first time with an explicit refspec.
v1.2 (2026-12-30) - VALIDATED: the rule was built again in a second scratch copy, on made-up files that hold lines the samples lack. origin/main is three records-only commits further (106c281e8).
NUMBERS, seen 2026-12-30: decision id next free -740 | migration, permission key, flag, event type, ADR: NONE | READER_VERSION must NOT change. Re-take before writing one.
"Tried" = built in a scratch copy of packages/bank-parsers and run there; "Measured" = that copy on BigDev's real samples, counts only. No repo code was written.
-->

## Story

As a **member of the Trust's staff**,
I want the system to warn when the numbers of a list may all stand on a neighbour's payment,
so that a member who paid is not shown as unpaid because a list was made with the wrong side.

## Why this story exists

Some banks print a payment's text, its number with it, ABOVE the payment's line (Axis); others BELOW it (Canara, ICICI). Whoever makes a list and takes the wrong side gives nearly every such payment its neighbour's
number. `checkListAgainstFile` (Story 7.17) asks only whether a number is printed *on or next to* its payment, and a neighbour's is: it answers `agrees`, no doubt, and the list is used the same day with no second person
(`2026-12-28-692` Q2 A). Lists are made by hand until the Windows app of Story 7.26 exists, so this is built first.

## What was found

| # | Fact | How known |
|---|---|---|
| F1 | On the samples, lists made with the wrong side: Axis 30 wrong numbers and 14 lost, of 47 deposits (39 have a number); ICICI 96 and 16, of 133 (130); **Canara 1 and 19, of 67 (58).** No doubt today but ICICI's four `number_twice`, which the right list has too | Measured |
| F2 | **The sign:** how many payments of the file (money out too) name UPI, IMPS, NEFT or RTGS and get no number, when all texts are taken from one side. Right side 0, 0, 0; wrong side 4, 19, 53 (Axis, Canara, ICICI; counted as AC1 says) | Measured |
| F3 | ⛔ **7.26's rule (a), "numbers were taken from both sides", is dropped.** Built, it raised the warning on RIGHT lists (the SBI-like PDF without headings, whose texts stand on both sides) and turned 5 existing tests red. It would also say "many" when one number is wrong | Tried |
| F4 | ⛔ **"On which side does this deposit's number stand?", asked of today's pairing, has no answer:** with equal amounts on one day, `pairOff` may give a deposit its neighbour's line though the list is right. So the pairing is made anew for each side (AC1) | Read, tried |
| F5 | **The rule of AC1:** no false warning in the three right lists, nor in any run of 10 to 120 payments cut from them; the whole wrong-side lists 3 of 3. With it all 334 tests of the package pass, none edited. ⚠ The samples lack the lines of F10 | Tried, measured |
| F6 | ⚠ **It is a second line of defence, ⛔ a proof.** Wrong side unseen, of the cuts that hold a wrong number: Axis 39 of 56 cuts of 10 payments, 53 of 96 of 40, 14 of 56 of 80, 0 of 16 of 120. ICICI 1 of 50 of 10, none from 20 on. Canara none. **Why Axis is weak:** the sign lives in payments that name the channel on their OWN line, and of its 131 payments without a number there only 14 do (ICICI 345 of 382). A bank that prints the channel in the wrapped text only passes mostly unseen | Measured |
| F7 | Payments of one day and one amount: a neighbour's number inside such a group is no harm, both members are confirmed either way (an existing test says so), and there is no warning | Tried |
| F8 | ⛔ **The second person would not see it.** `getList` hands on a doubt only with its line (`d.line === i`) or as `left_out_near`; this one has no line | Read |
| F9 | Time, 5,000 payments, our own work: 0.13 to 0.18 s before, 0.14 to 0.26 s after, of the 2 s it may take | Tried |
| F10 | ⛔ **Two ordinary lines made a RIGHT list warn, and its wrong-side twin pass,** when the channel stands in the wrapped text only: a bank's charge on one line (`NEFT CHARGES`: it names a channel, and has a number only on the WRONG side, the neighbour's), and a closing legend (`NEFT - National Electronic Funds Transfer`) under a last cash line. Hence the two conditions of AC1 item 3. With them: no false warning in any made-up file, and F6's counts are the same | Tried, measured |
| F11 | ⛔ **An open list leaves a button that does nothing:** `CheckList.tsx` draws "Show all … lines" for every `waits_for` but `not_proved`; with the list forced open (DL3) a press changes nothing | Read |
| F12 | `AddList.tsx` shows the first 200 findings (`SHOWN`), and this one, without a line, is sorted last: on a long list it could be cut off | Read |

## Build decisions: ANSWERED 2026-12-30, all as proposed (`-739`, dated line; all are the author's)

| DL | Question | Decided, and its cost | Other option |
|---|---|---|---|
| **DL1** | Also warn when a FEW numbers come from the other side? | **A: no** (F3). Cost: one neighbour's number in a list that is right otherwise is still seen only when a member entered the lost one, as today | **B:** yes. Cost: right lists of some banks always wait for a second person, and new words are needed |
| **DL2** | A list that only LOST its numbers (Canara, F1)? | **A: no new warning.** The page already says how many deposits have a number. Cost: those members look unpaid until a trustee decides, or until their own entered number raises `number_left_out` | **B:** a warning of its own. Cost: new words, and a second rule to measure |
| **DL3** | What does the second person see? | **A: the sentence first, and the whole list open,** because no line is marked. Cost: a long page | **B:** the sentence, and the list folded. Cost: one more press |

**Gate (template section 0): the author's.** One more case of what `-692` Q2 A already asks for: a second person *"when the system has a doubt"*.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. The check that lets a list through without a second person gets one more condition. For a member who paid: *"If the payment numbers in a list
may stand on the wrong payments, a person looks before the list is used."* Not checked against the Niyamavali.

## Acceptance Criteria

**AC1 - The rule.** In `compare` (`check-list.ts`), after dates and amounts agree:
1. For each deposit, what it may take from ONE side: its own numbers, and, only if today's `reach` is `printed` (its own line binds nothing), the numbers in its own text joined with ALL the text on that side, in printed order. A deposit whose line binds it takes the same on both sides.
2. The lines and the deposits are paired off twice, once for each side, by the same `pairOff`. The side with MORE pairs is the list's side. As many on both: no warning.
3. `paymentsWithoutNumber(side)` counts the payments of the whole file (every proved line, money out too, inside the days or not) whose own line shows no number (`findPaymentNumber` … `none`), which name a channel on their line or in the text of that side, and which find `none` there too. `two` and `unsure` are numbers shown. Two conditions (F10):
   - **A bank's charge is not counted:** money OUT whose own line says `CHARGE`, `CHRG` or `CHG` (also glued: `NEFTCHG`), or, as a word, `FEE`, `FEES`, `GST`, `COMM` or `COMMISSION`. ⛔ Money out only: a member's remark may say "fee".
   - **The first and the last payment of the file** count only when their OWN line names the channel: the text outside them may be the file's head or its legend.
4. The list's side leaves MORE such payments than the other: **one doubt `number_other_side`, `line: null`, `date` that of the list's first line** (the field is required; no word shows it).
- Nothing is asked when no deposit's two sides differ. `inTime` is called in both new loops.
- ⛔ The other doubts, their order and the pairing that makes them do not change. The new code is the last of the list.

**AC2 - What the reader does stays.** `readStatementFile` gives the same answer for every file: `unchanged.test.ts` passes unedited, `READER_VERSION` stays `table@2`. The two sides are made only under `keepNear`. The text called `near` stays letter for letter what it is. ⛔ The sign never CHOOSES a side for anybody (`2026-12-27-689`).

**AC3 - The sender.** `SendStatementListResponse` `doubts` carries `{ code: 'number_other_side', line: null, date }`. The page shows the approved sentence, without a row, **before every other finding** (F12; in `AddList.tsx`, ⛔ not by changing the order of AC1). The two ways on are today's: correct the list, or "Send it to a second person"; then it waits with `waits_for: 'numbers'`.

**AC4 - The second person (F8).** `TranscriptionResponse` gets `numbers_other_side: z.boolean().optional()`: `true` or `false` for whoever may check, **absent** for everybody else, as `left_out_near`. `CheckList.tsx` shows the sentence first, above the days and the marked lines, and the whole list is open (DL3). **The button "Show all … lines" / "Hide the other lines" is then not drawn** (F11). ⛔ The sentence is never drawn beside a line.

**AC5 - Nothing is given away.** ⛔ The answer, the log and the audit line say no number, no count and no side, nor that a member entered one.

**AC6 - The papers.** The runbook's table of answers (`staff-bank-statement-list.md`) gets the approved row, and its part for the second person one line: look on which side a payment's text stands; if the list took the other, send it back with *A line is wrong*. `packages/bank-parsers/README.md` gets the rule with its two conditions, and F6 with the reason why a bank like Axis is weak. ADR-0033 a short addendum: ⛔ "the check sees a wrong side"; F6's numbers instead.

### Words: APPROVED 2026-12-30 (`-739` item 7), use exactly

| Where | Text |
|---|---|
| The doubt, for the sender and the second person | Many payment numbers may stand on the wrong payment. Check in the bank's file whether the text of a payment stands above its line or below it. |
| The runbook's table | If the text stands on the other side, make the list again and choose that side. If the list is right, send it to a second person. |

(The admin site writes `’` in its texts: "the bank’s file".)

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; rebase if main has code; has `7-27` started? ⛔ Not at the same time. Full `pnpm install` in this worktree.
  - [x] 0.2 DL1 to DL3: the second dated line of `-739`, committed alone.
- [x] **Task 1 - The rule** (AC1, AC2)
  - [x] 1.1 The made-up files of "Tests", those of F10 too, and the failing test: a wrong-side list, nothing entered, `agrees` with no doubt today.
  - [x] 1.2 `withNear` also hands on the text of each side; its second argument says how many of the text columns are narration (a PDF has one; a table has `narration.length`). `nearInTable` passes it.
  - [x] 1.3 The code in `TRANSCRIPTION_DOUBTS` (domain) and `LIST_DOUBTS` (contracts); the rule in `check-list.ts`; `paymentsWithoutNumber` exported from its file for Story 7.26 (its AC5), ⛔ from the package's index until then. Its two conditions of F10 are part of it, ⛔ not of its caller.
- [x] **Task 2 - The two who read it** (AC3, AC4, AC5): the contract's field and its two comments (`line` is `null` for `number_left_out` **and** `number_other_side`), `getList`, `CheckList.tsx` (the sentence, the open list, no button), `AddList.tsx` (this sentence first), the sentence in `i18n-en.ts`. ⛔ Nothing in `openapi/v1.yaml`: it holds none of these routes.
- [x] **Task 3 - Real samples,** counts only, with the repo's code: F1 and F5 again.
- [x] **Task 4 - Papers** (AC6), then review; lint, typecheck and tests of all packages, `microcopy`; the full gate once, after the review. **Done:** review 2026-12-30; the full run was GitHub's, on the PR and on `main`; `ci:local` not run. ⚠ The two admin pages were not looked at in a browser.

### Review Findings

Code review 2026-12-30 (bmad-code-review: Blind Hunter, Edge Case Hunter, Acceptance Auditor) of `ba93288ce..dff9b6795`, `apps/`, `packages/` and `docs/`. "Run" = reproduced on made-up files.

- [x] [Review][Decision] Is ONE payment enough to raise the warning? (medium) `number_other_side` fires on a difference of one. So (a) where a deposit's own line names no channel, one other line that names one and has no number (a UPI cashback, `REV NEFT CHG`, a cheque deposit by "Upinder") makes a RIGHT list warn and the wrong-side list pass; (b) ONE number taken from a neighbour raises "Many payment numbers may stand…", against DL1 ("a few numbers: no") and the README's sentence about it. Both run. **Answered 2026-12-30, BigDev: "1", keep one.** Cost accepted: some right lists wait for a second person, and "Many" is sometimes said of one number. The README is corrected (the patch below).
- [x] [Review][Patch] (low) The README says a few numbers from the other side are no doubt of this kind: one payment can raise it, from one wrong number or one other line naming a channel (from the answer above) [packages/bank-parsers/README.md:117]
- [x] [Review][Patch] (high) A number that touches a digit on the line before or after is counted as "no number": the RIGHT list warns and the wrong-side list passes with no doubt [packages/bank-parsers/src/check-list.ts:151]. `paymentsWithoutNumber` asks `findPaymentNumber`, which joins the lines; the pairing asks `numbersAround`, which reads them apart too. Run: PDF text above (dated line `9876543210@ybl` or `0123 SBIN MEMBER`), text below (`BY UPI CR BR 0123`), a CSV; 1 such line in 20 is enough. The fix changes what is counted: F2 and F6 are to be measured again.
- [x] [Review][Patch] (medium) Tax and commission lines are not taken for a bank's charge: `SGST ON NEFT TXN`, `IMPS COMMN`, `NEFT SVC TAX` make a right list warn where the deposit's own line names no channel; `CGST` and `IGST` follow from the pattern (not run) [packages/bank-parsers/src/check-list.ts:131]. Widens AC1's list of words.
- [x] [Review][Patch] (low) `CHARGE` and `CHG` match inside words: a `RECHARGE` paid out is left out as a bank's charge and the sign is lost (run); `DISCHARGE` or a name holding "chg" too [packages/bank-parsers/src/check-list.ts:131]
- [x] [Review][Patch] (low) The test "a file whose numbers all stand on their lines is not asked" cannot fail: its payment without a number is not bound by its line, so the file IS asked; with the gate made "always ask" all 80 tests of the file pass (run) [packages/bank-parsers/tests/check-list.test.ts:379]
- [x] [Review][Patch] (low) The FIRST payment's half of AC1's second condition is untested: with `i === 0` taken out all 80 tests pass (run) [packages/bank-parsers/src/check-list.ts:149]
- [x] [Review][Patch] (low) The API test never sees `number_other_side` alone, which "Tests" asks for: the numbers it uses are ones members entered [apps/api/tests/integration/reconciliation/statement-lists.spec.ts]
- [x] [Review][Patch] (low) The papers say more than is so: the README's "any run of 10 to 120 payments" was measured at 10, 20, 40, 80 and 120 only, and its list of charge words is short of `CHRG`, `FEES`, `COMMISSION`; the runbook's "no line is marked" is wrong when other doubts stand beside it [packages/bank-parsers/README.md:101, docs/runbooks/staff-bank-statement-list.md:64]
- [x] [Review][Defer] "UPINDER" is read as the channel word UPI [packages/bank-parsers/src/payment-number.ts:40] — deferred, pre-existing

**Applied 2026-12-30, all eight.** RED first: 9 new tests failed before the first fix, then each guarded line was broken and a test failed (the gate of "not asked" cannot be seen from outside: with the same sets on both sides there is no warning either way, so the test now says "has no doubt"). AC1's list of charge words is WIDENED by the patches (`CGST`, `SGST`, `IGST`, `UTGST`, `TAX`, `COMMN`; no `RECH…`, `DISCH…` or `CHG` inside a name); the README holds the list in force.

**A fresh read of the fixes found 5 more (2026-12-30), all fixed:** (high) the first fix counted the side with the pairing's loose reading, where any 22 letters and digits are a number, so a 22-character word on every dated line silenced the warning: the side is now read line by line, and in twos, by the strict rule (`showsOnALine`); (low to medium) the new `CHG` rule missed `CHGSINCLGST`, `CHGES`, `SIGNATURECHG`; (low) one assertion could no longer fail; (low) the README's sentence; (low) F6 to be measured again. **Measured again, counts only, after the last fix: the same as before the review** (sign 0 / 4, 0 / 19, 0 / 53; no false warning; 3 of 3 whole wrong-side lists; the runs unseen unchanged).

**Its read of the second fix found one more (high), fixed:** `showsOnALine` asked "NEFT?" of the whole side once for every line of it, so a file with 20,000 rows under its last payment took 6.7 s and ended as `limits` (0.1 s before the review). It asks once now; `work.test.ts` holds the file (RED first). Also two README sentences on `CHG` and `RECHARGE` made exact. `bank-parsers`: 375 tests pass.


## Tests

⛔ Made-up data only. **`check-list.test.ts`'s own `MANY` cannot show the sign:** its withdrawals have numbers too. This shape was tried and does (30 payments over 28 days):

```ts
// Every seventh payment has no number and names no channel; the deposits name UPI on their own line, and their number stands off it.
const text = (i: number) => (i % 7 === 3 ? 'ATM WDL PATNA' : `BY UPI CR|${upi(i)}/MEMBER`); // -100 and 500 rupees
const BELOW = { perPage: 28, wrap: (t: string) => ({ lines: t.split('|'), on: 0 }) };
const ABOVE = { perPage: 28, wrap: (t: string) => { const [own, off] = t.split('|'); return off ? { lines: [off, own!], on: 1 } : { lines: [t], on: 0 }; } };
```

- **`bank-parsers`** (tried in the scratch copies with these answers, but for the file whose numbers all stand on their lines, and 5,000 payments of this shape): text above and text below: the right list `[]`, the wrong side `['number_other_side']`; all on one day: `[]` for both (F7); the right list in the opposite order; a CSV with the number on the row under its payment; the SBI-like PDF (`pdfWithoutHeadings`, `gap: 9`) with the right list `[]` (F3); a right list for a file with one text on the other side `[]`; a wrong-side list with one line corrected still warns (with `number_twice` for that number: it stands on two lines); a file whose numbers all stand on their lines is not asked. **The lines of F10, each with the right list (`[]`) and the wrong one,** text above and below, 30 payments, once with the channel on the own line (wrong side: warns) and once in the wrapped text only (`BY TRANSFER|UPI/<number>/MEMBER`; wrong side: often `[]`, F6, ⛔ no test may ask for a warning there): one and three one-line charges in the middle (`NEFT CHARGES`, `IMPS CHG`, `NEFTCHG 01`); a charge as the last payment (text below) or the first (text above); a cash line there, with a legend that names UPI, IMPS and NEFT as the file's `footer`. 5,000 payments of this shape, wrong side, in `work.test.ts`: it answers, not `limits`.
- **Contracts:** the lockstep of the codes (`reconciliation.test.ts`) and the new field, absent and present.
- **API** (`statement-lists.spec.ts`): sent: `doubts` with `line: null`, nothing saved; sent on: `waiting`, `numbers`; the second person gets `numbers_other_side: true`, the sender's own view has no such property; a list with another doubt: `false`. ⚠ `unread()`'s two deposits have one day and one amount, so its file can never show it (F7). **Give it a file of two deposits on two DIFFERENT days,** text below, the channel on the own line: the reader does not read it, the right list gets `[]`, and the list with `null` and the first deposit's number gets `number_other_side` alone (tried); with both numbers entered by members `number_left_out` comes too.
- **Admin** (`statement-file.test.tsx`): the sender's sentence without a row, first among several findings, and still shown when there are more than 200; the second person's page with this doubt alone: sentence first, list open, no `check-all` button; with marked lines too: sentence, marked lines, whole list; `numbers_other_side: false`: the list folded and the button there, as today.
- **Prove red:** the rule taken out; "more" turned into "not fewer"; the count without money out; charges counted; the outer text of the first and last payment counted; the field left out of `getList`; the button left on the page. Say "proved red" only for those that were run so.

## Dev Notes

### The tried code, in outline (scratch copy; types shortened)

```ts
// pdf-rows.ts, withNear: before[at - 1] is the text above, before[at] the text below (after `at += 1`)
const side = (of) => { const t = by(of); return { narration: t.slice(0, narrations).filter((x) => x !== '').join(' '), references: t.slice(narrations) }; };
return { ...item.row, near, sides: { above: side([...before[at - 1]!, item]), below: side([item, ...before[at]!]) } };

// check-list.ts, depositOf: `free` = no number after a channel word, and the line binds nothing
const on = (s) => (free ? new Set([...own, ...numbersAround([sides[s].narration, ...sides[s].references].join('\n \n'))]) : reach);
```
```ts
// paymentsWithoutNumber: `all` is what the payment's own line says, `text` that and the text of the side
const CHARGE = /CHARGE|CHRG|CHG|(?<![A-Za-z])(?:FEES?|GST|COMM(?:ISSION)?)(?![A-Za-z])/i;
const atEnd = i === 0 || i === proved.length - 1;
if (!saysChannel(atEnd ? all : text) || (line.change < 0 && CHARGE.test(all))) return;
```
`pairOff` gets the name of the set to use (`reach`, `above`, `below`) as its last argument, `reach` unless given.

### Do not
- show, log or audit which side, or how many (AC5); add a threshold or a percentage: every number in F6 was measured without one;
- touch `pdfRows` without `keepNear`, the pairing of today's doubts, or the two seconds (`proofMs`: row `7-27`);
- build anything of Story 7.26.

### Files

| File | Today | Change |
|---|---|---|
| `packages/bank-parsers/src/cells.ts` | `TableRow`: cells, `near` | the text of each side, only under `keepNear` |
| `…/pdf-rows.ts` | `withNear` joins the text between two payments; used by the PDF with headings, the PDF without, and tables | also each side; `near` unchanged |
| `…/read-file.ts` | `nearInTable` | passes the number of narration columns |
| `…/check-list.ts` | dates and amounts, then pairing, then five doubts | AC1 |
| `packages/domain/src/schema/statement_transcriptions.ts` | five codes; `doubts` is `jsonb`, no list of codes in the database | the sixth; no migration |
| `packages/contracts/src/reconciliation/statement-transcription.ts` | `LIST_DOUBTS`, `TranscriptionResponse` (strict) | the code, the field |
| `apps/api/src/modules/reconciliation/statement-lists.handlers.ts` | `getList`; `doubtsForSender` passes every code but `number_left_out` as it is | the field; the sender's view needs nothing |
| `apps/admin/src/modules/bank-statements/{CheckList.tsx,i18n-en.ts}` | `isOpen` is true for `not_proved` or for who may not check; the words are a `Record` of every code | the sentence, `isOpen`, and no `check-all` button when the list is always open |
| `…/AddList.tsx` | draws a doubt without a line; the first 200 findings (`SHOWN`) | this doubt first |
| the runbook, the README, ADR-0033 | | AC6 |

### Traps
1. Compare a list with a twin file by date, amount AND balance, ⛔ by position (7.26, Trap 1).
2. `work.test.ts` and `open-file.test.ts` fail on a busy machine: check the load, run the package alone.
3. The wording gate reads admin code, test ids and comments ("report", "receipt", "invoice" fail). Two asterisks and a slash close a block comment.
4. `LIST_DOUBTS`' order is the order of telling; the sort puts `line: null` last. The two pages put this one first by themselves.
5. ⛔ "No false warning on the samples" proves little: they hold no one-line charge (F10). A change to the rule is tried on the made-up lines too.

**Other rows:** `7-27` changes the same function: after this one. `7-26` takes `paymentsWithoutNumber`.

**Libraries:** none new, none changed.

### References
`2026-12-30-739` · `2026-12-28-692`, `-693` · `2026-12-27-689`, `-690` · Story 7.26 (AC7, F3 to F6) · Story 7.17 (AC4, AC5) · `packages/bank-parsers/README.md` · `docs/runbooks/staff-bank-statement-list.md`

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`)

### Debug Log References

- Base: 3e1967479. `origin/main` (19bb1ae3d) is three commits ahead, records only: not rebased. `7-27` has not started.
- **Red first:** the parser tests (17 failed, `[]` where the warning belongs), the contract's (1) and the page's (3), before their code. The API test was written before its code but first run after it.
- **Proved red by a change to the code, then put back:** the rule taken out; "more" turned into "not fewer"; money out not counted; charges counted; the outer text of the first and last payment counted; the two sides swapped; a charge on money IN left out too; `FEE`, `GST`, `COMM` anywhere in a word; the payment's own number not asked; the side without the payment's own text; the field left out of `getList`; the button left on the page. Three of these first survived and got a test of their own (money out, a charge on money in, the last two together).
- **Real samples, the repo's code, counts only (Task 3).** Sign, right side against wrong side: Axis 0 / 4, Canara 0 / 19, ICICI 0 / 53, as F2. Right lists: no false warning, whole or in ANY run of 10, 20, 40, 80 or 120 payments. Whole wrong-side lists: 3 of 3 doubted. Against an Excel or CSV twin (by date, amount and balance): Axis 25 wrong, 14 lost; ICICI 93 and 16; Canara 1 and 19 (F1 says 30, 96 and 1: it was counted in another way).
- ⚠ **F6 is too good for short files.** Counted over every possible run, of those whose wrong-side list puts a number on a day and amount that does not have it, unseen: Axis 80 of 110 (10 payments), 76 of 116 (20), 55 of 96 (40), 15 of 56 (80), 0 of 16 (120); ICICI 76 of 362 (10), 7 of 397 (20), then none; Canara 1 of 10, 1 of 20, then none. F6 has ICICI 1 of 50 and Canara none. In every unseen run the sign is equal on both sides: the limit of the sign, not a fault of the rule. The README and ADR-0033 carry THESE numbers.

- **Tests, on the Mac:** `bank-parsers` 363 (the 334 before, unedited, and 29 new), run alone; every other package's suite green (38 of 38 tasks); lint and typecheck of all packages (42 of 42); `microcopy`, friction budget, OpenAPI unchanged. On a fresh database of its own: the API's three `statement-lists` specs (37) and the domain's four specs about lists (84). The other live-database specs were NOT run: they come with the full gate, after the review.

### Completion Notes List

- 2026-12-30, BUILT. The check pairs a list off twice, once for each side, and compares how many payments name a channel without a number (AC1). `near`, today's doubts and their pairing are unchanged; `unchanged.test.ts` unedited, `READER_VERSION` still `table@2` (AC2).
- The sender reads the sentence first, without a row, also past 200 findings (AC3). The second person reads it first, with the whole list open and no "Show all" button; the sender's own view has no such field (AC4). The answer and the audit lines say no number, count or side (AC5).
- **Differs from "Tests":** the API test uses two AMOUNTS on one day, not two days: a drive in that harness has one day, today. The check groups by day and amount, so it is the same case.
- The sides are compared as sets only by being the same object (a deposit bound by its own line): with equal sets both sides give as many pairs, and there is no warning either way.
- **Task 4 stays open:** the papers, lint, typecheck, `microcopy` and the tests are done; the code review and, after it, the one full gate are not. The pages were not looked at in a browser.

- 2026-12-30: ultimate context engine analysis completed - comprehensive developer guide created. The rule was built in a scratch copy of `packages/bank-parsers`: 334 tests pass unedited; real samples, counts only. API, contracts and admin parts: read, not tried.

### File List

- `packages/bank-parsers/src/cells.ts`, `pdf-rows.ts`, `pdf-without-headings.ts`, `read-file.ts`, `check-list.ts`
- `packages/bank-parsers/tests/check-list.test.ts`, `work.test.ts`
- `packages/bank-parsers/README.md`
- `packages/domain/src/schema/statement_transcriptions.ts`
- `packages/contracts/src/reconciliation/statement-transcription.ts`
- `packages/contracts/tests/reconciliation.test.ts`
- `apps/api/src/modules/reconciliation/statement-lists.handlers.ts`
- `apps/api/tests/integration/reconciliation/statement-lists.spec.ts`
- `apps/admin/src/modules/bank-statements/CheckList.tsx`, `AddList.tsx`, `i18n-en.ts`
- `apps/admin/tests/statement-file.test.tsx`
- `docs/runbooks/staff-bank-statement-list.md`
- `docs/adr/ADR-0033-bank-statement-intake-pipeline.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`, this file

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-12-30 | 1.0 | Created from Story 7.26's AC7 and Task 1. Its rule (a) dropped after a trial (F3); the side is found by pairing twice (F4). DL1 to DL3 proposed. Not validated |
| 2026-12-30 | 1.1 | DL1 to DL3 answered, all as proposed |
| 2026-12-30 | 1.2 | Validated; 3 must-fix and 6 smaller applied (BigDev: "all"). A bank's charge and the text outside the first and last payment no longer make a right list warn (F10); no dead button (F11); the sender reads the sentence first (F12); nothing in `openapi/v1.yaml`; F1's counts corrected; the API test's file named. API, contracts and admin parts: read, not tried |
| 2026-12-30 | 2.0 | Built via bmad-dev-story: AC1 to AC6. The numbers of F6 counted again over every run, and worse for short files (Debug Log) |
| 2026-12-30 | 2.1 | Code review: 1 decision (BigDev: keep one payment, `-739` third dated line), 8 patches and a fresh read of them (5 more), all applied; 1 deferred |
| 2026-12-30 | 3.0 | PR #447 LANDED on main by fast-forward, `12af9ef24..3a96f643b`, 14 commits, `scripts/land.sh 447`; PR run `52771130355` 53/53 on attempt 1; `main`'s run `52774445370` 53/53 on attempt 1. `code-escrow-mirror` red as on every push (unset secret). Row done. ⚠ Not live: nothing is deployed |
