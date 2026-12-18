# Trustee Panel routing note — Story 14.7 code review: three corrections to what you signed on 2026-12-17

> **Written by the Story 14.7 code review, NOT sent.** This note is "shown to the Panel" only once BigDev sends it
> ([[feedback_shown_to_panel_means_sent]]). NON-BLOCKING: it gates no build and no merge. It follows the earlier note
> `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md` (ruled `-604`), which is left exactly as it was.
> Review finding ids D1, D2, D3 are the story file's `### Review Findings` entries of the same names.
> **2026-12-17 — SENT** to the Panel by BigDev (*"note sent"*). ⚠ The channel, the time, and whether the text sent equals this file at `a63271a2` (its only committed version) are NOT recorded — the same gap Item 1 of this note is about. NOT ruled: Items 1–3 stay OPEN until the Panel answers. Every line below is kept unedited as the question as put.
> **2026-12-17 — a plainer version of these same three questions was written** (`trustee-panel-routing-note-2026-12-17-14-7-review-corrections-plain.md`, simple words and examples; BigDev: the Panel found this note hard to follow). WRITTEN, NOT sent. This note's body is kept as sent.
> **2026-12-18 — RULED** (`-606`): *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"* — see the ✅ block below. Which version the trustees read is ⛔ recorded.
> **2026-12-18 — the owed re-send was SENT and RULED** ([`2026-12-18-607`](../../.decision-log.md#decision-2026-12-18-607), *"Q1 A, Q2 A, Q3 A"*): ADR-0048–0051 `ratified` again; the withdrawal document (Annex 1) signed — ADR-0048 (a) item 3 withdrawn; a replacement of the website-protection company (Cloudflare) still needs the lawyer's view and the Panel's ruling. Nothing owed by this note remains.

## §0 — THE GATE: is this the Panel's decision at all?

**Applied before writing.** Three review findings were asked for. Stripped of citations:

- **D2** — "Did the words that reached you say what we meant?" That is about what the Trust told its own trustees before
  they signed. It is the Panel's to confirm; we cannot confirm it for you.
- **D3** — "Signing the register also adds four lines to two documents you signed earlier. Were you told?" That is a
  change to ratified documents. The Panel's.
- **D1** — "May we add dated correction lines to four documents you signed?" **This one is MIXED, so it is split.**
  What the corrections say (stale draft wording, a wrong count of logging statements) is ENGINEERING — we write it and
  it changes nothing a person sees or is owed. We ask only the other half — **permission to touch documents you signed**,
  even additively — because they are your signed documents.

Not asked here, and why: **any change to what the register decides** (nothing in it is reopened); **the go-live
checklist wording** (the two engineering questions about it — what the "logs ready" step must cover, and whether switching
on the website protection is a go-live step — are being decided by BigDev, not put to you).

---

> ## ⏳ AWAITING PANEL RULING
>
> **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into
> `.decision-log.md` as a new decision id. Everything below is then kept **unedited** as the question
> **as it was put** ([[feedback_supersede_never_reinterpret]]).
>
> ## ✅ RULED 2026-12-18 — Decision [`2026-12-18-606`](../../.decision-log.md#decision-2026-12-18-606) (Trustee-ratified, relayed by BigDev)
>
> **Verbatim as relayed:** *"by DR and KB"* / *"Q1 B,  Q2 B , keep 1,3,4 , we don't need lawyer for engineering work. Q3 A"* — Dhiraj Rahul (DR) + Kalpana Bharti (KB).
> ⚠ Which of the two versions of this note the trustees read is ⛔ recorded; both ask the same three items in the same order, with the same letters and the same numbering of the four lines.
>
> - **Item / Question 1 — B** (*"It does not stand: the protection was not clear to you"*). `-604` item 1 is superseded; ADR-0048–0051 go back for review (`under-trustee-review`); the go-live step that depends on them waits until two trustees sign again; they are RE-SENT in plain words (owed — a new note). Row 12 stays closed.
> - **Item / Question 2 — B, *"keep 1,3,4"*.** Lines 1, 3, 4 kept; **line 2 rejected** (*"replacing that supplier later needs the lawyer's review and your ruling"* — ADR-0048 (a) item 3), reason given: *"we don't need lawyer for engineering work"*. The short withdrawal document for two trustees to sign is owed and travels with the re-send. ⚠ ADR-0048 shared rule (iii) — which still names edge traffic — is ⛔ read as narrowed; that question goes in the re-send.
> - **Item / Question 3 — A.** Dated correction lines added at the bottom of ADR-0048, ADR-0049, ADR-0050 and ADR-0051 (every earlier word kept).
>
> The ⏳ block above and everything below are kept unedited, as the question was put.

---

# The question

**In one sentence:** The earlier note you answered "A, A" to has since been read by three independent reviewers; they
found that one sentence in it can be read backwards, that it did not tell you signing the register also adds lines to two
documents you signed before, and that the four documents you signed still contain a few sentences from when they were
drafts. Please (1) say whether your earlier "A" still stands, (2) say whether you accept the added lines to the two older
documents, and (3) say whether we may add dated correction lines to the four new documents.

**Why it cannot be decided without you:** only you know what you understood when you answered, and only you can sign off a
change to a document you signed.

## The one fact that decides it

**We do not have a record of the exact words that reached you.** The note was sent on 2026-12-17, but the channel, the
time and the wording as it left are not written down. The note on file contains one sentence — in the table for
Item 1, option A — that reads "Later, ⛔ supplier who would receive members' data can be chosen without coming back to you
with the lawyer's view". The stop-sign is an engineers' shorthand that means "no". Read without knowing that, the sentence
says the opposite of what we meant. **What we meant:** *no future supplier that would receive members' data can be chosen
without coming back to you first, with the lawyer's view.* That is the one protection the whole of Item 1 rests on.

---

# What you are choosing between

**Item 1 — your earlier "A" on the four documents (and going live with choices open)**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | Confirm: your "A" stands, now that you have read the protection in plain words above | Nothing | A second, short answer from you; if the words you first read were already plain, it adds nothing |
| **B** | It does not stand: the protection was not clear to you | Nothing today | The four documents go back to review, the go-live step that depends on them waits, and we re-send in plain words |

**Our reading:** **A** — **because** nothing a member sees or is owed changes either way, the protection is written into the documents themselves, and A costs you one line. If you think the sentence may have misled you, **B** is the right answer and we would rather have it.

**Item 2 — the four lines added to two older documents (the website-protection document ADR-0010 and the feature-switching document ADR-0036)**

Signing the register (ADR-0048) also added these, by pointing at them — no word of either old document was edited:

1. For website protection: *chosen* is not the same as *switched on* — the supplier is chosen and signed, but the protection has been written and **not yet switched on** (the work to switch it on is tracked elsewhere).
2. For website protection: replacing that supplier later needs the lawyer's review and your ruling, as it did the first time.
3. For feature switching: replacing that tool later follows the same two-trustee rule as the new documents, **in addition** to the demonstrations ADR-0036 already asks for.
4. A wrong reference in the website-protection document ("Item 6") is to be read as "Item 10". The old text is not changed.

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | Accept the four lines as they stand | Nothing | None beyond your acknowledgement |
| **B** | Accept some, reject the rest | Nothing | We withdraw those lines by a short new document you would sign |
| **C** | Reject all four: the two older documents are read as they were | Nothing | A short new document you would sign withdrawing the register's two sections about them; the register stays otherwise |

**Our reading:** **A** — **because** each line only restates what the older documents or the law already require, and the
register's own title and opening paragraph say it amends them. **Cost of A, honestly:** you signed it on the
register's text; the earlier note's question did not draw your attention to it, so your "A" was given without being asked.

**Item 3 — correction lines on the four documents (ADR-0048, 0049, 0050, 0051)**

They still say things true only when they were drafts (for example *"Nothing in this file is trustee-ratified"*, a table
that shows the documents as *drafted*, and *"go-live waits on the Panel ratifying this"*). A box at the top of each already
explains this. One number is also wrong: the document on system monitoring says there are "about 135" raw logging
statements in the background-jobs program and "about 75" in the web service; counted again today it is about 234 and about
85. **No decision rests on that number.**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | Allow dated correction lines at the bottom of each of the four documents; every word you signed stays | Nothing | Four signed documents are touched, additively; a reader sees the corrections after the original sentences |
| **B** | Leave them as they are; the box at the top is enough | Nothing | Anyone reading the register's table sees "drafted" on documents you ratified; the logging count stays wrong in signed text |
| **C** | Replace them with new documents that you sign again | Nothing | The heaviest option: two trustees sign four documents again for sentences that decide nothing |

**Our reading:** **A** — **because** it is the smallest change that makes the table tell the truth, and it is the same kind of change (header, box, change-log) you already approved when you signed.

---

# What is at stake right now

- **Live today:** nothing. The app is not live; these are documents and records.
- **Blocked:** nothing in building or merging. The only thing that waits on your answer to Item 1 is the go-live step that depends on those four documents, **and only if you choose B**.
- **If nothing is decided:** your earlier signatures stand as recorded; the record keeps saying we cannot prove which words reached you; the table keeps saying "drafted".

---

# How much to trust this note

- **Earlier versions of this question:** none sent. The earlier note (ruled `-604`) is the one these findings correct; it is left untouched.
- **Corrected in this note:** the logging count. The review's three readers gave two different counts (214 and 234 for the background-jobs program) because they counted differently; we re-ran it ourselves (E4 command 8) and use that, and say "about". We first wrote "ADR-0049 to ADR-0051 carry the same sentence" from a reviewer's summary; checking showed only ADR-0048 says "nothing is trustee-ratified" — the other three carry a milder draft-era box, which the same fix covers.
- **Still uncertain:** (1) **what you actually read** — this is the point of Item 1, and if BigDev already knows the words went out in plain form, Item 1 reduces to a confirmation; (2) whether adding correction lines to a signed document needs a fresh signature — the ADR rules we hold (README lifecycle) do not forbid it and the earlier ratification touched only the header, box and change-log, but we have not seen it done before, so we ask; (3) the reviewers' judgement that items 2–4 in Item 2 are "restating" — you should weigh the register's wording yourselves, which is why option C exists.

---

# In plain English

On 2026-12-17 you signed four documents about what any future technology supplier must prove. A code review
afterwards found three things.

First, one sentence in our note to you, in the table that explained your choices, uses a stop-sign shorthand that means
"no". Read plainly, it says the opposite of what we meant — and it is the sentence about the one protection that matters:
no future supplier that would receive members' data is chosen without coming back to you first, with the lawyer's view.
We cannot prove which wording reached you. We ask you to read the protection as stated above and tell us whether your "A"
stands.

Second, signing the register also added four short lines to two documents you had signed earlier (website protection and
feature switching). The register says so in its title, but our note did not draw your attention to it. We ask whether you
accept them.

Third, the four documents still contain a few sentences from when they were drafts, and one wrong count of logging
statements. We suggest adding dated correction lines at the bottom of each, leaving everything you signed as it is.

We suggest: Item 1 A, Item 2 A, Item 3 A. If this section and the evidence below ever disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, not for the meeting

## E1 — What is already ratified, verbatim

> **Decision `2026-12-17-604`** — Q1 A, Q2 A; ADR-0048 / 0049 / 0050 / 0051 `ratified`; *"The ADR text signed is byte-identical to the version sent (the `git diff` above)"* (its "How much to trust this entry"); the same entry's Status: *"NOT recorded: … whether the text sent equals the file at `b1cf758d`"*. Item 1 (this note) turns on the first sentence being a claim about the committed file, not about what was sent.
>
> **ADR-0048**, header banner: *"The by-reference amendments of ADR-0010 and ADR-0036 (the (a) and (c) subsections) and the shared rules are now in force"*; body: *"⚠ `drafted`, ⛔ ratified. Nothing in this file is trustee-ratified."* and a register table whose status column reads *"ADR-0048 `drafted`"* on every row.
>
> **Decision `2026-06-21-057`** — ADR-0010 ratified; **`2026-08-01-070`** (with `-069`) — ADR-0036 ratified.

## E2 — What is NOT ratified

- No ruling records what text reached the Panel on the earlier note.
- No ruling decides whether additive correction lines to a ratified ADR need re-signing; the ADR README (lifecycle) is silent.
- Nothing here changes what the register decides, and no supplier is chosen or implied.

## E3 — What the files actually do

- The earlier note's option-A cell is at line 76 of `trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md`. The note's `grep -n amend` returns only the history of ADR-0036 (line 145), nothing about the register amending 0010 / 0036 — an inference, labelled: the note did not draw attention to it; the ADR's title does.
- The sentence "The ADR text signed is byte-identical to the version sent" rests on a `git diff` between two COMMITTED states of the file; it cannot show what was sent.
- The ADR-0010 / ADR-0036 files are byte-identical to `819a757a` (command 5 returns zero lines).
- ADR-0050's counts are not reproducible (command 8: 234 and 85 raw `console.*` call sites in non-test `.ts`/`.tsx` under `apps/jobs/src` and `apps/api/src`; reviewers got 214 / 62 by a different filter). They are a description of today's state, not a rule.

## E4 — Commands to re-verify every claim

Run 2026-12-17 on the branch tip `dc761c4d` before writing; every command that returns EMPTY is marked as a finding.

```
1  grep -c '^### Decision .*-60[34]' .decision-log.md                                         # 2  (-603 and -604 exist)
2  grep -n 'Later, ⛔ supplier' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md   # line 76
3  grep -c 'Nothing in this file is trustee-ratified' docs/adr/ADR-0048*.md docs/adr/ADR-0049*.md docs/adr/ADR-0050*.md docs/adr/ADR-0051*.md   # 1,0,0,0 — only ADR-0048 (see "Corrected in this note")
4  grep -n -i 'amend' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-17-14-7-capability-bar-adrs.md   # line 145 only — a FINDING: no mention that the register amends 0010 / 0036
5  git diff --stat 819a757a HEAD -- docs/adr/ADR-0010-* docs/adr/ADR-0026-* docs/adr/ADR-0036-*   # EMPTY — expected (no word edited)
6  grep -n 'byte-identical to the version sent' .decision-log.md                               # the -604 claim
7  grep -n 'Item 6' docs/adr/ADR-0010*.md                                                      # lines 16-17, 83: the citation to correct
8  git ls-files apps/jobs/src | grep -vE '\.test\.|/tests?/|__tests__' | grep -E '\.tsx?$' | xargs grep -o 'console\.[a-z]*' | wc -l   # 234 ; same for apps/api/src # 85
9  grep -n 'about 135' docs/adr/ADR-0050*.md                                                   # line 48
10 grep -c 'drafted' docs/adr/ADR-0048*.md                                                     # 9
```

---

<!-- AFTER THE PANEL RULES
1. Transcribe into the ⏳ block at the top AND into `.decision-log.md` as a new decision id.
2. Keep every section below it UNEDITED.
3. Record what the ruling does NOT cover (it does not choose a supplier; it does not change what the register decides).
4. Discharge D1 / D2 / D3 wherever carried (story `### Review Findings`, roster Row 72) and mark DISCHARGED, never delete.
5. If Item 3 = A, the correction rows need a commit of their own (an ADR touch) — it needs a ROW or a story task.
-->
