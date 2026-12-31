# ADR-0033: Bank-statement intake pipeline — 5-bank CSV-first parser allowlist

> **Status:** ratified
> **Date:** 2026-08-01 (date entered current status)
> **Author:** BigDev (Solo Builder), at Story 9.2 closure
> **Ratifying trustees:** Dhiraj Rahul (Trustee 1) + Kalpana Bharti (Trustee 2) — Trustee Panel session 2026-08-01; logged in `.decision-log.md` Decision 2026-08-01-071
> **Supersedes:** —
> **Superseded by:** —

## Context

FR-29 + AR-41 commit a nominee-pushed daily bank-statement intake feeding the
reconciliation matcher. Architecture §3.6 commits the *transport property* (a per-bank
parser allowlist, 50 golden files/bank, a normalized schema) and §5.3 commits the
*parser-sandbox property* (isolated env, resource limits, failure isolation). The
threat-model (architecture L1316) treats bank-statement intake as an untrusted surface
(compromised/forged/crafted-malicious statement) mitigated by an allowlist + golden files +
source verification + manual triage.

Per [[feedback_architecture_vs_adr_boundary]], this ADR records the *controls* that realize
those properties. Story 9.2 is a `[PRIMITIVE]`: it builds the pure parse engine, not the
upload transport (Decision D1) — so this ADR must be precise about what 9.2 authored vs
what is a documented seam for Story 9.3 ([[feedback_closure_language_precision]]).

## Decision

**v1 ships a closed 5-bank CSV-first parser allowlist** (architecture §3.6 Option C):
SBI, PNB, Bank of Baroda, Bank of India, and one named Bihar cooperative
(`Bihar State Cooperative Bank`), all under `pariwar = bihar`.

- **Library:** `csv-parse` (pinned exact `5.6.0`, no `^` range) — production-grade, actively
  maintained, streaming-capable. Pinned so the replay-critical parser cannot float against
  an ad-hoc version (matching the repo-wide pinning convention).
- **Layout (architecture wins over epics):** parsers at
  `packages/bank-parsers/<pariwar>/<bank>/parse.ts` with **golden files co-located** under
  each bank's `golden/`; runtime dispatch at `packages/bank-parsers/src/registry.ts`
  (RE6-6) keyed on `(pariwar, bank_code)`. epics.md §9.2's `packages/parsers/fixtures/…`
  path is a drafting variance; the authoritative architecture layout (L4402-4410) is used
  and this variance is recorded here (same class as the i18n `locales/` variance in
  ADR-0018).
- **Pariwar dimension = the pariwar SLUG (`bihar`), not the provisioned UUID.** The runtime
  tenant `pariwar_id` resolves to the slug at the Story 9.3 transport boundary, so the pure
  parser + registry are not coupled to a per-environment UUID. A future Rail-Parivar adds a
  `rail` slug + its own per-bank parsers.
- **Governance:** `bank-allowlist.yaml` (repo-root, mirrors `benefit-mechanism.yaml`)
  enumerates the exactly-5 permitted pairs. A **package-local** conformance test (Decision
  D5) asserts `registry ⊆ allowlist`, exactly-5, with revert-sanity teeth — **not** a
  repo-global CI gate (a single-consumer registry doesn't warrant one;
  [[feedback_mechanization_split_commitment]]). An unlisted bank is rejected with a typed,
  helpdesk-routed `UnsupportedBankError` — never a silent drop, never a crash (AC1).
- **50 golden files/bank (250 total):** a semantic coverage MATRIX (not padding —
  [[feedback_gate_scope_semantic_coverage]]) over standard credits, transfers, reversals,
  charges, multi-day batches, encoding variants (UTF-8 / UTF-8-BOM / latin1),
  partial/malformed rows, formula-injection, amount formats, duplicate rows. A format
  change ⇒ bump `parser_version` ⇒ `golden:regen` ⇒ review the diff ⇒ CI re-greens; CI
  fails on undregenerated drift (AC4). Golden data is **synthetic** — no real member PII.
- **Parser-sandbox posture (architecture §5.3):** the parser is written so the sandbox is
  *possible* — pure (no I/O/clock/randomness), resource-bounded (row/size/cell caps,
  reject-absurd-early), failure-isolated (bad row → skip-with-record; bad input → typed
  error). 9.2 does not build the isolated Cloud Run service; it writes the code that can be
  dropped into one.

### Baseline-format assumption (recorded per [[feedback_record_unattested_no_backfill]])

No real sample statements existed for any of the 5 banks at authoring time. Each bank's
native CSV columns are modeled on a **generic Indian bank e-statement export** (date,
narration, ref/UTR, withdrawal/deposit or amount+Dr/Cr, balance). This is a **documented
assumption**, not attested against real files — Story 9.3's real-file testing MUST
reconcile the actual bank exports against this baseline and regenerate golden files as
needed.

**Story 9.3 status of the assumption — STILL UN-ATTESTED, carried forward (not backfilled).**
Decision D7 put real-file reconciliation in 9.3's scope, but **no real per-bank export was
obtainable in this build cycle** (the TWT-Bihar launch cohort has not yet supplied member
statements; procuring genuine SBI/PNB/BoB/BoI/Bihar-cooperative exports needs a real account
holder per bank). Per [[feedback_record_unattested_no_backfill]], the assumption is recorded
as **still un-attested** rather than reconstructed to fake a validation: the 9.2 golden files
were NOT regenerated (regenerating them against the same synthetic assumption would only launder
the assumption as attestation). The gate is explicit — **the first real statement upload per bank
(the 9.3 fallback path stores every unparseable upload, so a real export that the assumed parser
mis-reads lands in the staff-transcription queue with its raw blob) is the attestation trigger**:
when a real export arrives, diff it against the assumed columns, regenerate the affected golden
files, and flip this note. This does NOT decay silently — it is carried as an OPEN RISK with a
named trigger, not a closed item.

**2026-12-26 — THE TRIGGER FIRED for SBI (Story 7.14; author-commit `2026-12-26-663`).** Real files arrived from six banks; only SBI is one of the five. The assumption is
**wrong for SBI**: its file is Excel, not CSV, and has no "Value Date" column, so `sbi@1` would misread it saved as CSV. It is no longer possible for such a file to count as
read (`readStatement`, ADR-0035's addendum of the same day). The SBI parser and its golden files are NOT regenerated: row `7-19-read-a-statement-from-any-bank` replaces reading
by position. PNB, Bank of Baroda, Bank of India and the cooperative bank stay **un-attested**. The five-bank list above stands until the Panel rules on the note of 2026-12-26.

**2026-12-26 — THE FIVE-BANK LIST IS SUPERSEDED (Trustee-ratified, DR + KB, [Decision `2026-12-26-666`](../../.decision-log.md#decision-2026-12-26-666)).** A family may send a statement from any bank in India. A file is accepted
only when its running balance proves it was read correctly; otherwise staff read it. The closed allowlist, the rejection of other banks and the trustee-attested admission of each new
bank, as written in this ADR, no longer stand. The rest of the ADR does. The code still has the five parsers and `bank-allowlist.yaml` until row `7-19` replaces them.

## Alternatives considered

- **PDF + OCR path in v1.** Deferred (Decision D2, not rejected) — all 5 v1 banks are
  CSV-only. PDF/OCR is Phase-2, triggered by the first non-CSV bank; it carries its own
  pacing property (own worker pool / own latency budget) so its variable, higher latency
  never blocks the CSV fast path. Documented as a forward commitment; no code in 9.2.
- **A repo-global allowlist CI gate (like `scripts/benefit-mechanism/`).** Rejected for v1
  (Decision D5) — a single-consumer registry is reliably caught by a package-local test;
  a repo-global gate would over-gate ([[project_access_wrapper_gate_pending_scope]]).
  Escalate on a second consumer or real drift risk.
- **Open parser (best-effort any-bank).** Rejected — the threat-model requires a closed
  allowlist; an unknown bank is a triage event, not a silent parse attempt.

## Consequences

- **Operational** — Adding a bank is a trustee-attested 5-part change (ADR-0032 enum +
  parser + 50 golden + allowlist bump + `.decision-log.md` attestation). `golden:regen` is
  the format-change runbook.
- **Security** — Closed allowlist + golden regression + verbatim `raw_row` (no
  interpretation) + typed rejection. AR-45 external-call resilience binds the **9.3
  storage-fetch / future-OCR seam**, NOT this pure parser (Decision D3) — building retry
  machinery around pure code would be theatre. The seam is documented in the bank-parsers
  README + here for 9.3 to wire.
- **Performance** — Pure, streaming-capable, O(rows), resource-capped.
- **Failure modes accepted** — A bank outside the allowlist is rejected + helpdesk-routed
  (a real bank the org onboards needs the admission workflow). The baseline-format
  assumption may not match a real export until 9.3 reconciles it.
- **Migration / pivot path** — PDF/OCR arrives as a new parser variant + its own pacing;
  a repo-global gate is the D5 escalation if a second consumer appears.

## References

- [Source: architecture.md §3.6, L2224-2271] — intake transport, csv-parse, per-bank layout, 50 golden files, OCR pacing
- [Source: architecture.md §5.3, L3026-3033] — parser sandbox (isolation / resource limits / failure isolation)
- [Source: architecture.md §threat-model, L1316] — compromised bank-statement intake mitigations
- [Source: architecture.md §file-structure, L4402-4410] — canonical `bank-parsers/` layout + RE6-6 registry
- [Source: epics.md, Story 9.2, L3168-3185] — owning Story + the five ACs
- [Source: bank-allowlist.yaml] — the shipped governance registry
- [Source: packages/bank-parsers/README.md] — the admission workflow + AR-45 seam
- [Source: docs/knowledge-transfer/adr-index.md, row 130] — the live index row for this ADR
- Memory: [[feedback_gate_scope_semantic_coverage]], [[feedback_mechanization_split_commitment]], [[feedback_closure_language_precision]]
- **Note on "reversals" in the golden-file matrix (above):** these are bank-recorded reversal
  transactions in test data (a bank-side reversed transfer appearing on a statement) — input-data
  coverage, not a TWT system action. See ADR-0035's "Governance principles › Recovery, not automatic
  reversal" section for how this ADR family uses "reversal" when it DOES refer to a TWT-side action.

## Addendum (Story 7.19, 2026-12-27) — one reader for any bank, by headings, that proves itself

Built under `2026-12-26-663`, `-666`, `2026-12-27-678` and [`2026-12-27-681`](../../.decision-log.md#decision-2026-12-27-681) (author-commit). It replaces the five parsers, `bank-allowlist.yaml` and the "50 golden files
per bank" regime described above; those sections stay as history.

- **By headings, never by position.** `packages/bank-parsers` finds the heading row and gives each column its role. No bank is named in its code. A new bank needs no change.
- **One exception to "by headings"** ([`2026-12-27-684`](../../.decision-log.md#decision-2026-12-27-684)): SBI's PDF draws its headings as shapes. Where only "Balance" is text, the balance steps say which
  column is money in. Five conditions must hold, or the file goes to a person.
- **Four kinds of file:** Excel (`.xlsx`, `.xls`), CSV, text, and a PDF whose text can be read. The kind comes from the bytes. A picture, a scan or a PDF whose letters decode to
  nonsense is refused and not stored.
- **A file is used only when it proves its reading,** twice: every balance follows from the one before it; and every electronic deposit inside the drive's days shows its payment
  number. The arithmetic alone cannot see a lost number. A file that opens and does not prove itself is stored and goes to a person.
- **Opened in a thread of its own** (`open-file.worker.mjs`): 10 seconds, 256 MB, at most two at once in a process, no environment, no output into our log. V8's own limit does not
  count byte arrays, so the parent asks for the thread's memory every 50 ms. This is the parser sandbox of architecture §5.3 as built; the thread shares the process.
- **Libraries, pinned exactly:** `pdfjs-dist` 6.5.438, `@e965/xlsx` 0.20.3 (a re-publication of SheetJS, compared with the maker's own archive: identical except the README and
  `package.json`; npm's `xlsx` stops at 0.18.5, which has two known holes), `officecrypto-tool` 0.0.19, `csv-parse` 5.6.0.
- **Tests:** made-up files in the real banks' shapes; one file per rule that breaks that rule and no other. The real samples were read locally, counts only, and are not in the repository.

### Dated note (2026-12-27, the code review of Story 7.19)

- **Two numbers, or two signs, that disagree are never settled by order.** Two different payment numbers of one rank, a page end against a reference, a `Cr` against a `Dr`, a printed
  balance that is none of the file's: the file (or, outside the drive's days, the number) is not used.
- **What the thread hands back is read on the server's own thread** (architecture §5.3 is met for the libraries, not for our own code). So it is bounded: 5,000 words a page, 200,000 a file,
  2 million cells, 20 million letters, and 2 seconds; then `limits`, and a person reads the file. Row `7-23` looks at the sandbox again.
- **A limit before a locked file is open stores nothing** and calls no password wrong; the family is asked to try again.
- **Node 22.16 or later** (one version everywhere, `.nvmrc`): the memory of the thread can be asked for only since then. On an older one the reader refuses to work.
- **Files accepted before.** An upload that one of the five old parsers accepted and the matcher had not read yet (`parserVersion` `sbi@1` and the like) is read by today's reader, which decides. If it proves
  itself it is used. If not, it is recorded as a file that could not be read, like any other: staff see it and may set it aside, and the family can send the file again. ⛔ The old parsers
  are not kept for it: they proved nothing (`2026-12-26-666`). Nothing is in production, so this can meet only development data.

### Dated note (2026-12-27, the second code review of Story 7.19; [`2026-12-27-686`](../../.decision-log.md#decision-2026-12-27-686), author-commit)

- **A PDF's side is never chosen by a page's end alone.** A footer or a page break can put a number there. Every wrapped number must also stand clearly nearer its payment than the other one, and without a reference column
  at least one must have been placed that way. Nearness only refuses. Where the lines are evenly spaced and the distances are equal, the ends of three or more pages must show the side instead, each with its own number ([`-687`](../../.decision-log.md#decision-2026-12-27-687)).
- **A reference column does not overrule a different number right after the channel word.** The line has no number.
- **Nothing that looks like a payment is left outside the table:** not above the headings, not on a sheet or HTML table without headings.
- **The file is read with no database transaction open.** The upload runs short transactions of its own; the event is filed after the reading, so its day is never earlier than the day the file was read against.
- **A fault of our own on a file is that file's answer** (`not_proved`), never an error that the matcher would retry for ever. A locked file the limits ended before it opened has not failed.

### Dated note (2026-12-27, the third review of Story 7.19; [`2026-12-27-689`](../../.decision-log.md#decision-2026-12-27-689), author-commit)

- **A wrapped payment number is never guessed.** The note above about page ends and nearness no longer holds. Only a text that repeats the number of its line's own reference column shows on which side a file's wrapped text
  stands; without it, a PDF with a number off its line goes to staff. Three reviews each found a way for the other signs to put a number on another payment.
- **And each wrapped number must be that payment's own** (dated lines): a proven side is not enough, since one coincidence can "prove" the wrong one. A narrower form was tried and withdrawn.
- **Cost, on the real samples:** the Axis, Canara, HDFC, ICICI and Indian Bank PDFs go to staff; their CSV and Excel files are read as before. The PDF with headings drawn as shapes keeps its own rule (`-684`).

### Dated note (2026-12-29, Story 7.24; [`2026-12-29-713`](../../.decision-log.md#decision-2026-12-29-713), author-commit)

- **The 16-character number of NEFT is saved and matched** (`table@2`). Before, the reader saw it and dropped it. It has at least eight digits and one letter, and is not a masked card number.
- **Only where the payment says NEFT.** Banks print ids of the same form beside UPI payments and on money out. Inside the drive's days, a deposit whose only number is such a word on a line that does not say NEFT sends the
  file to staff, with a channel word or without one; so does a NEFT number that stands off its payment's line. Before, both passed and nobody was told.
- **One saved form everywhere:** capitals, and `0000` + 12 digits as the 12. The matcher compares letter for letter.
- **Files stored before keep their lines:** the matcher reads a stored file once. No real drive exists yet.

### Dated note (2026-12-30, Story 7.28; [`2026-12-30-739`](../../.decision-log.md#decision-2026-12-30-739), author-commit)

- **The check of a list that staff add has one more doubt, `number_other_side`:** many payment numbers may stand on a neighbour's payment, because the list was made with the wrong side of the wrapped text. The list
  then waits for a second person. The reader is unchanged (`table@2`), and the sign chooses a side for nobody (`-689` stands).
- **It is a second line of defence, not a proof.** On the real samples it doubted no right list, and it did doubt the three whole lists made with the wrong side. In shorter files it often sees nothing: of Axis runs of 40 payments it
  missed 55 of 96, of 80 payments 15 of 56; of ICICI runs of 10 payments 76 of 362, and none from 40 on. A bank that names the channel only in the wrapped text passes mostly unseen. The table: `packages/bank-parsers/README.md`.

### Dated note (2026-12-31, Story 7.27; [`2026-12-30-743`](../../.decision-log.md#decision-2026-12-30-743), author-commit)

- **Our own work on an open file no longer stands in one piece on the server's thread, with 2 seconds by the clock.** It runs in turns of about 15 ms, one file at a time, and has 20 seconds that begin when the file is
  open. This holds for the family's upload, the matcher and the check of a list. What is read, and how, does not change (`table@2`). The thread's limits stay: 10 seconds, 256 MB.
- **Two files at once now means: until our work on them is done,** not only until they are open. An open file is large.
- **A check of a list that runs out of time saves nothing and says so.** The sender may check it again or send it to a second person, who counts first, blind (`not_finished`). A file that is damaged or too large is
  answered as before.
- **A thread of its own for our code was not taken:** a `.ts` worker that imports another file starts neither under `tsx` nor under vitest, so it needs a bundling step. Row `7-23` looks at the sandbox again.

### Dated note (2026-12-31, Story 7.18; [`2026-12-31-745`](../../.decision-log.md#decision-2026-12-31-745), author-commit)

- **A file says which days it covers.** The reader takes the period that the bank prints ABOVE the headings, widened by the first and last line; where none is printed, the lines alone. Measured on the real samples: by the
  last line alone, three of the four files that print a period would "stop early" by 2 to 7 days.
- **A period is believed only as far as the file bears it out.** Not when a line stands more than one day outside it (one written month first would cover months that the file does not show), not a last day after the day
  the file was added, not one of more than 366 days, and none when the head prints two. ⛔ Never from a payment line: "interest from … to …" stands there.
- **The head travels beside the rows,** never in them: a line's id is made from its row's number. `READER_VERSION` stays.
- **The days are written once:** on the upload's event, with the account, for a file that the system reads; on the transcribed event for a file that staff list. The matcher neither writes nor compares them: it does not read a file again once its lines are saved.
- **Which account a file is from, a person says.** Not found in the file: some files print no number, and the samples have theirs removed, so it could not be proved. A wrong pick is taken back by a fourth reason for
  withdrawing; the same payment under both accounts shows one by itself (ADR-0035).
- **Two more forms were added the same day** (`-745`, fifth dated line), from two sample PDFs: "Statement of … (D to D)", and a date with the month's name first. The second is read in the head only: payment lines are read as before.
- **Known limit.** A file that prints its days in yet another form counts by its first and last line, which only ever asks for more.

## Ratification (2026-08-01)

Ratified by ≥2 trustees (Dhiraj Rahul + Kalpana Bharti) at the 2026-08-01 Trustee Panel session,
as part of the ADR-0032/0033/0034/0035 batch; logged in `.decision-log.md` Decision
`2026-08-01-071`. Consent sheet:
`docs/knowledge-transfer/adr-ratification-consent-sheet-2026-08-01-bank-statement-batch.md`.

**Ratified with its baseline-format-assumption risk explicitly carried, not resolved.** The
5-bank CSV-first parser allowlist ships as designed; the panel affirmed the pipeline's honest
fallback (an unparseable real file routes to staff transcription, never a silent mis-parse) as
sufficient to ship behind an unverified assumption — this ratification does NOT assert the
assumption has been checked against any real bank export. The named re-trigger stands: the first
real statement upload per bank, at which point the assumption is diffed against reality and golden
files regenerated if needed. No amendments to this ADR's own content beyond the cross-reference
note above.

---

## Changelog

| Date | Status flip | Author | Notes |
|---|---|---|---|
| 2026-12-31 | Dated note | BigDev (Solo Builder) | A file says which days it covers, by the period printed above its headings and its lines; a person says which account it is from (Story 7.18). Decision `2026-12-31-745`. |
| 2026-12-31 | Dated note | BigDev (Solo Builder) | Our own work on an open file runs in short turns, with 20 seconds of its own; a check of a list that runs out of time saves nothing (Story 7.27). Decision `2026-12-30-743`. |
| 2026-12-30 | Dated note | BigDev (Solo Builder) | A list made with the wrong side of the wrapped text may raise a doubt; how often it does not is written down (Story 7.28). Decision `2026-12-30-739`. |
| 2026-12-29 | Dated note | BigDev (Solo Builder) | The 16-character NEFT number is saved, only where the payment says NEFT (Story 7.24). Decision `2026-12-29-713`. |
| 2026-12-27 | Dated note | BigDev (Solo Builder) | A wrapped payment number is never guessed: only the reference column shows a side. Decision `2026-12-27-689`. |
| 2026-12-27 | Dated note | BigDev (Solo Builder) | The second code review of Story 7.19: a page's end alone never chooses a PDF's side; read outside the database transaction. Decision `2026-12-27-686`. |
| 2026-12-27 | Dated note | BigDev (Solo Builder) | What the code review of Story 7.19 changed: disagreement is never settled by order; bounds on our own reading; Node 22.16; files accepted before. |
| 2026-12-27 | Addendum (Story 7.19) | BigDev (Solo Builder) | One reader for any bank replaces the five parsers, the allow-list and the golden files. Decisions `2026-12-27-681`, `-682`, `-684`. |
| 2026-12-26 | Superseded in part | Dhiraj Rahul + Kalpana Bharti (relayed by BigDev) | The five-bank list and the per-bank approval: any bank in India. Decision `2026-12-26-666`. |
| 2026-12-26 | Dated note | BigDev (Solo Builder) | Real files arrived; the SBI format assumption is wrong; the other four stay un-attested. Decision `2026-12-26-663`. |
| 2026-08-01 | drafted → ratified | Dhiraj Rahul + Kalpana Bharti | Ratified at the 2026-08-01 Trustee Panel session as part of the ADR-0032/0033/0034/0035 batch, alongside ADR-0036 ratified earlier the same day, with the baseline-format-assumption risk explicitly carried forward, not resolved. `.decision-log.md` Decision `2026-08-01-071`; consent sheet `adr-ratification-consent-sheet-2026-08-01-bank-statement-batch.md`. |
| 2026-08-01 | Pre-ratification revision | BigDev (Solo Builder) | Added the cross-reference note distinguishing bank-recorded "reversal" line items from the TWT-side ledger-correction meaning of "reversal" defined in ADR-0035, requested ahead of presentation. |
| 2026-07-26 | (initial draft) | BigDev (Solo Builder) | Authored under Story 9.2 (5-bank CSV-first allowlist + 50-golden-file regime + parser sandbox) |
| 2026-07-26 | drafted (transport seams WIRED by Story 9.3) | BigDev (Claude) | Story 9.3 wired the AR-45 external-call resilience at the storage/scanner boundary (the `ResilientCall` retry-with-backoff-3× + per-attempt timeout + circuit-breaker around `BankStatementStorage.put` + `StatementScanner.scan`; a storage/scanner outage → dignified 503, never 500, audit-logged) and the virus-scan quarantine step (the injectable `StatementScanner` seam — no-op/allow-all v1, no real ClamAV vendor yet, the 6.5 `OcrProvider` "no boundary gate until a real vendor" posture; scan runs BEFORE store+parse, an unclean verdict rejects + audit-logs + never stores). The CSV-first / PDF-OCR-deferred posture is UNCHANGED — a non-CSV upload routes to the human "padh lenge" fallback, not an OCR engine (Decision D1). **Baseline-format assumption remains UN-ATTESTED (Decision D7) — carried forward with a named trigger, not backfilled** (see the Baseline-format-assumption section). |
