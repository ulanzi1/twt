# `@twt/bank-parsers`

Reads a bank statement from **any bank in India** (`2026-12-26-666`): Excel old and new, CSV, text, or a PDF whose text can be read; locked or not.
Story 7.19 replaced the five parsers of Story 9.2 with it.

```
src/
  read-file.ts            readStatementFile: the ONE entry point
  kind.ts                 what kind of file it is, from its bytes
  open-file.ts            opens it in a limited thread
  open-file.worker.mjs    that thread: plain JavaScript that imports only the libraries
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
   the drive's days that names UPI, IMPS, NEFT or RTGS must show one.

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
  after the channel word (`2026-12-27-686`).
- **PDF text that wraps** belongs to one side for the whole file. A text that repeats its line's own reference number shows which; else the ends of the
  pages (`pdf-rows.ts`). Signs that disagree: not proved. ⛔ A page's end is not enough by itself (a footer, a page break): every wrapped number must also
  stand clearly nearer its own payment than the other one, or the file is not read (`2026-12-27-686`); equally near is taken only when the ends of
  three or more pages show the side, each with its own number (`-687`). ⛔ Nearness only refuses. "The nearest line" and
  "the side on which no number is missing" both put one member's number on another member's amount.
- **The thread's limits:** 10 seconds, 256 MB, two at once in a process. V8 does not count byte arrays, so the parent asks for the memory itself
  (`Worker.getHeapStatistics`: Node 22.16 or later; without it nothing is read).
- **What comes back is read on the SERVER's thread:** 2 seconds, and nothing that takes more than about the size of the file. ⛔ No pattern with two repeats side by
  side over a whole cell, no question asked of every word for every word, no `Math.max(...many)`. `tests/work.test.ts` holds the worst cases.
- **The worker stays a plain `.mjs`.** A `.ts` worker that imports another file starts neither under `tsx` nor under vitest. `build` copies it to `dist/src/`.
- Money is integer paise; `amount` is never below zero (the direction is `entry_type`).

## Libraries (pinned exactly; ADR-0033)

`pdfjs-dist` · `@e965/xlsx` (SheetJS 0.20.3: npm's own `xlsx` stops at 0.18.5, with two known holes) · `officecrypto-tool` · `csv-parse`.

## Tests

⛔ Synthetic data only: no real statement, nor a line of one, in this repository. A new shape goes into `tests/support/files.ts`; a new rule needs one file
that breaks that rule and no other.
