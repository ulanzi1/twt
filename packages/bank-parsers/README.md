# `@twt/bank-parsers`

Reads a bank statement from **any bank in India** (`2026-12-26-666`): Excel old and new, CSV, text, or a PDF whose text can be read; locked or not.
Story 7.19 replaced the five parsers of Story 9.2 with it.

```
src/
  read-file.ts            readStatementFile: the ONE entry point for reading
  check-list.ts           checkListAgainstFile: does a person's list agree with a file that proved nothing by itself
  opening-password.ts     which kept password opens a locked file
  kind.ts                 what kind of file it is, from its bytes
  open-file.ts            opens it in a limited thread
  open-file.worker.mjs    that thread: plain JavaScript that imports only the libraries
  turns.ts                our own work on the open file, in short turns on the server's thread
  pdf-rows.ts             placed words of a PDF → rows of cells
  pdf-without-headings.ts the same for a PDF whose headings are drawn as shapes (SBI)
  columns.ts              which column is which, by its heading
  prove.ts                the proof, and one canonical row per payment
  payment-number.ts       which payment number a line carries
  cells.ts, words.ts      one cell; the payer and the kind of line
tests/support/files.ts    made-up files in the real banks' shapes
```

## The answer

| `outcome` | Meaning | What the caller does |
|---|---|---|
| `read` | It proved its reading | Uses `entries` |
| `not_proved` | A real file, but the reading is not certain (`reason`) | Stores it; a person reads it |
| `refused` | A picture, a scan, nonsense text, or another kind of file | Stores nothing |
| `locked` | No password given opens it | Stores nothing; the family is asked |
| `not_opened` | Locked, and a limit ended the try before a password opened it | Stores nothing; ⛔ calls no password wrong; "try again" |

It throws `StatementReaderBusyError` when no thread came free, so nothing is known about the file; and a plain error on a Node that is too old (below).

## Two proofs

1. **The arithmetic.** Each balance follows from the one before it, in one direction through the whole file; EVERY printed opening and closing balance
   agrees; no line with an amount was skipped (a totals row must hold each column's own sum, and another table must show headings of its own for its amounts);
   the dates make sense, and the chain runs the way they do. ⛔ Nothing that looks like a payment is left outside the table: not above the headings, not on
   a sheet or a second HTML table without headings.
2. **The payment numbers.** The balance cannot see a lost number: one real PDF held at all 134 steps with none found in 47 deposits. So a deposit inside
   the drive's days that names UPI, IMPS, NEFT or RTGS must show one, and one whose only number is a 16-character word must say NEFT.

A shortcut in the reader must be tried against BOTH. A wrong number is worse than none: it can confirm the wrong member.

## Rules that must hold

- **Same inputs, same answer.** The upload and the matcher call `readStatementFile` with the same bank name, the same day (the upload's own) and the same
  drive days. ⛔ No clock, no locale in here. A line's id is made from its cells, so the cells must be the same at both readings.
- **A change to how a line is read needs a new `READER_VERSION`.**
- **A payment number stands whole on one line,** or right after its channel word. Two numbers printed one below the other are never joined into one.
- **⛔ Never an error text that quotes a cell.** Reason codes only. A library's own message stays in the thread.
- **Headings, never positions.** ⛔ No bank by name anywhere in here. One exception (`2026-12-27-684`): a PDF whose headings cannot be read, where the arithmetic names
  the two amount columns. `pdf-without-headings.ts` lists what must hold.
- **Two different numbers of one rank are no number.** ⛔ Never "the first one". And the reference column does not overrule a different number right
  after the channel word (`2026-12-27-686`). On a NEFT line it does not overrule another 16-character number anywhere in the text either, unless its own
  number stands right after the channel word: the column's may be the bank's own id. On a UPI or IMPS line (the first of UPI, IMPS and NEFT on the line
  says which), a 16-character word never hides a 12-digit number.
- **Sixteen characters are a payment number only where the payment says NEFT** (Story 7.24, `2026-12-29-713` DL3): at least eight digits, at least one letter, no
  `XXXX` (a masked card number). The WHOLE line is asked, because the channel may stand in a column of its own; for text that wraps, the payment's line with it.
  Banks print ids of the same form beside UPI payments and on money out: counted there, files that read well would stop reading. Where nothing says NEFT the
  number is `unsure`: never saved, the line is still a `credit`, and inside the drive's days the file goes to a person, with a channel word or without one.
- **The days a file covers** (`days.ts`; Story 7.18, `2026-12-31-745` DL2): the period printed above the headings, widened by the first and last line; `printed` says which. A row says it with "period", "from … to" or "statement … to"; a month's name may stand first (`December 1, 2026`),
  which `parseDate` does not know. ⛔ Only the head is asked: payment lines hold
  date ranges too. A period that a line contradicts by more than a day is not believed, nor a last day after `addedOn`. The head comes BESIDE the rows where the rows start at the headings: put into them, every line's id would change.
- **One saved form:** `savedPaymentNumber` in `@twt/domain` (12 digits, HDFC's `0000` taken off; 16 as printed; 22 in capitals). The matcher compares letter for letter.
- **PDF text that wraps is never guessed** (`2026-12-27-689`). The whole file has one side, and only a text that repeats the number of its line's own
  reference column shows it (`pdf-rows.ts`). Without that, a file with a number off its line goes to a person. And each wrapped number must be the one in the
  SAME payment's reference column: one coincidence can "prove" the wrong side. ⛔ "The nearest line", "the side on which no number is missing", where a page
  ends and how lines are spaced each put one member's number on another member's amount.
- **The thread's limits:** 10 seconds, 256 MB, two files at once in a process. A file keeps its place until our own work on it is done (`withStatement`), because an open file is large. V8 does not count byte arrays, so the parent asks for the memory itself
  (`Worker.getHeapStatistics`: Node 22.16 or later; without it nothing is read).
- **What comes back is read on the SERVER's thread, in short turns** (`turns.ts`; Story 7.27, `2026-12-30-743`): after about 15 ms the server does its other work first, and all files in
  hand share ONE turn at a time. The work has 20 seconds of its own, by the clock, from the end of the opening. ⭐ **New code: a loop over rows, words or lines is a generator's `for` and
  yields** (`yield` in the loop, `yield*` before a call); ⛔ a callback (`map`, `forEach`) cannot. A `yield*` left out in an `if` is always true, and the types do not see it.
- **Nothing that takes more than about the size of the file.** ⛔ No pattern with two repeats side by side over a whole cell, no question asked of every word for every word, no
  `Math.max(...many)`. `tests/work.test.ts` holds the worst cases, by the processor's time.
- **`outOfTime` is said by the check of a list alone, and only when the TIME ended it** (the thread's or our own): the same list may finish later. ⛔ Not for a file that is damaged or too
  large, nor for a fault of ours: those never finish.
- **The worker stays a plain `.mjs`.** A `.ts` worker that imports another file starts neither under `tsx` nor under vitest. `build` copies it to `dist/src/`.
- Money is integer paise; `amount` is never below zero (the direction is `entry_type`).

## The check of a list (Story 7.17)

For a file that `readStatementFile` could not prove, a program on an office computer makes a list of date, amount and payment number, and
`checkListAgainstFile` compares it with the bank's own file.

- **The arithmetic is the same** (`proveTable`), so dates and amounts are the file's: a list that differs is refused (`disagrees`), with no way round.
- **On a number the file only confirms:** it is printed on the payment's line, or between the payment before and the payment after (in a CSV or Excel
  file too: a row with no date and no money, up to a blank row). What is not sure is a `doubt`, for a second person.
- **What a deposit may take:** the number right after `UPI`, `IMPS`, `NEFT` or `RTGS` on its line (`2026-12-28-693`); else the numbers on its own
  line; only a deposit that prints none may take one next to it. A list number that is printed there but may not be taken is `number_differs`.
- **Paired off, never "the first that fits":** every member pays the same amount, so one day may hold hundreds of equal deposits.
- **A 16-character id on a line that does not say NEFT binds nothing** (`hasOwn` asks the whole line), so a correct list for such a file raises no doubt. A list may
  still name it: a person has said whose number it is, and `unsure` counts as "the line shows a number".
- **⛔ "Next to it" never assigns.** `keepNear` keeps the text around a payment for this check only. `readStatementFile` must not use it to read more
  files (`2026-12-27-689`); `tests/unchanged.test.ts` pins its answers.
- **⛔ `number_left_out` never says which number, nor that a member entered it.**

### What it costs the server (Story 7.27; measured 2026-12-31 on an 8-core Mac, made-up files)

- **The longest step without a `yield`,** on the largest files tried (99,000 rows; 200,000 words; 300 pages): about 50 ms at most, garbage collection apart. ⚠ Not a
  bound for every file: a step is counted in rows and lines, ⛔ in characters, so very long cells make longer ones (300 rows of 64,000 characters: 0.6 s).
  Before, single steps took up to 1.7 s, and 5,000 list lines whose numbers are not in the file 0.4 s.
- **Review follow-ups, 2026-12-31:** the text next to a payment, which may be a file's whole foot, is scanned in parts; workbook discovery pauses within wide rows
  and on other sheets; the deadline is checked before each step and before a final result is taken (`review-boundaries.test.ts`).
- **At most 8 narration and 8 reference columns are read** (`TEXT_COLUMNS`), and `withNear` pauses between them. Without both, a 215 KB file with thousands of
  "Narration" headings held the server 186 s and took 3.3 GB; with them, 24 ms and under 400 MB (the test server).
- **A side's text over 32 KB** (a file's head or foot) is asked by `paymentsWithoutNumber` line by line only. There it does not see a number that only the whole
  rule finds: one broken over three lines or more, a mobile's shape in its place (after a channel word, or in a reference column), a 16-character word with no NEFT. With a long foot under its last payment
  (a 4.7 MB CSV) the longest step went from 410 ms to 46 ms.
- **A payment's line with very many cells** is asked about NEFT once, ⛔ once for each cell.
- **No place is held while a locked file's passwords are fetched**: it takes a place twice, by one deadline.
- **What the thread hands back is unpacked in one step** before our first turn: no longer hold than 6 ms was seen, for 10.7 MB of CSV and for a PDF of 3.6 MB.
- **Four of the largest files sent together** (10.7 MB of CSV each): 690 MB more memory when only the opening held a place, 576 MB since the work holds it too (the heap: 975 and 556 MB).

### A list made with the wrong side (Story 7.28, `2026-12-30-739`)

Some banks print a payment's text, its number with it, above the payment's line; others below it. A list made with the wrong side gives nearly every such payment its neighbour's
number, and a neighbour's number does stand "next to it". So there is one more doubt, `number_other_side`, about the whole list (`line: null`):

1. The list is paired off twice, as if every text of the file stood above its payment, and as if below. The side with more pairs is the side the list took. As many on both: no doubt.
   Payments of one day and one amount are one group: a neighbour's number inside it does no harm, and is no sign.
2. `paymentsWithoutNumber` counts, for each side, the payments of the whole file (money out too) that name UPI, IMPS, NEFT or RTGS and show no number. More on the list's side than on
   the other: the doubt. ⛔ No threshold and no percentage.
3. Two conditions, without which a RIGHT list is doubted and its wrong twin passes: **a bank's own charge is not counted** (money out that says CHARGE or CHRG, or CHG or CHGS where no letter stands before it, none after it, or a channel word is glued before it, as in `NEFTCHG` or `CHGSINCLGST`,
   or, as a word, FEE, FEES, GST, CGST, SGST, IGST, UTGST, TAX, COMM, COMMN or COMMISSION: such a line names a channel and never has a number. A word that starts
   `RECH` or `DISCH`, and a name such as SACHGUPTA, are no charge), and **the first and the last payment count only when their own line names the channel** (outside them stands the file's head, or its legend).

**⚠ A second line of defence, ⛔ a proof.** On BigDev's samples no right list was doubted, neither whole nor in any run of 10, 20, 40, 80 or 120 payments cut from them, and the three whole lists of the wrong
side were. But of the runs whose wrong-side list puts a number on a day and amount that does not have it, this many showed nothing:

| Payments in the run | 10 | 20 | 40 | 80 | 120 |
|---|---|---|---|---|---|
| Axis (text above) | 80 of 110 | 76 of 116 | 55 of 96 | 15 of 56 | 0 of 16 |
| ICICI (below) | 76 of 362 | 7 of 397 | 0 of 392 | 0 of 352 | 0 of 312 |
| Canara (below) | 1 of 10 | 1 of 20 | 0 of 22 | 0 of 22 | 0 of 22 |

**Why Axis is weak:** the sign lives in payments that name the channel on their OWN line and whose number stands off it. Of Axis's payments without a number on their line few do, of ICICI's nearly all.
A bank that prints the channel only in the text that wraps passes mostly unseen.

- **⛔ The sign never chooses a side,** for the reader or for a person (`2026-12-27-689`). The answer, the log and the audit line say no number, no count and no side.
- **One payment is enough to raise it** (`-739`, third dated line). So a right list can wait for a second person: where a deposit's own line names no channel, one other line that names one and
  shows no number (a cashback, a reversal, money in from somebody called Upinder) does it. And ONE number taken from a neighbour can raise it, in a file laid out so that this is the only difference.
  Usually a few numbers from the other side change nothing, and numbers that are only lost are no doubt of this kind (DL1, DL2).
- A change to this rule is tried on the made-up lines of `tests/check-list.test.ts` too: the samples hold no one-line charge.

## Libraries (pinned exactly; ADR-0033)

`pdfjs-dist` · `@e965/xlsx` (SheetJS 0.20.3: npm's own `xlsx` stops at 0.18.5, with two known holes) · `officecrypto-tool` · `csv-parse`.

## Tests

⛔ Synthetic data only: no real statement, nor a line of one, in this repository. A new shape goes into `tests/support/files.ts`; a new rule needs one file
that breaks that rule and no other.
