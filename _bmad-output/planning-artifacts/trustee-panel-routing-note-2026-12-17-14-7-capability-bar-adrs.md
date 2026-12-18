# Trustee Panel routing note — 2026-12-17 — Story 14.7: four capability-bar ADRs to sign off (no vendor chosen), and roster Row 12 to close

> ⚠ **Written by Story 14.7, ⛔ sent by it.** This note is "shown to the Panel" only once BigDev sends it
> ([[feedback_shown_to_panel_means_sent]]). NON-BLOCKING: it gates ⛔ build and ⛔ merge — only roster Row 72 leg (f)
> and, through it, go-live.
>
> **2026-12-17 — SENT** to the Panel by BigDev (*"note sent"*). ⚠ The channel, the time, and whether the text sent equals this file at `b1cf758d` (its only committed version) are NOT recorded. Awaiting ruling. Every line below is kept unedited as the question as put.
> **2026-12-17 — RULED** — [`2026-12-17-604`](../../.decision-log.md#decision-2026-12-17-604) (Trustee-ratified, Dhiraj Rahul + Kalpana Bharti, relayed by BigDev): **Q1 A, Q2 A** — ADR-0048–0051 signed off; Row 12 closed. ⚠ The channel and the time of the ruling are NOT recorded. "Awaiting ruling" above is kept as written; the ruling is in the block below.
> **2026-12-18 — later rulings** (code review round 2): Item 1 A (`-604` item 1) was SUPERSEDED by [`2026-12-18-606`](../../.decision-log.md#decision-2026-12-18-606) item 1 — ADR-0048–0051 went back under trustee review — and they were signed again by [`2026-12-18-607`](../../.decision-log.md#decision-2026-12-18-607) (the re-send note `trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md`, Question 2 A); ADR-0048 (a) item 3 is WITHDRAWN (`-607` item 3). Item 2 A (Row 12 closed) stands. The RULED block below is the record of 2026-12-17.

## §0 — THE GATE: is this the Panel's decision at all?

**Applied before writing.** What a capability bar says, which vendors could meet it, when an open choice is due and how
the backlog is tracked are ENGINEERING choices — BigDev decided them and recorded them as an author-commit
(`.decision-log.md` Decision `2026-12-17-603`). They are ⛔ asked here.

What is left is the Panel's, and only as SIGN-OFFS (the ADR sign-off precedent, Decision `2026-11-27-519`):
1. **Ratifying an ADR** needs ≥2 trustees (`docs/adr/README.md`); and accepting that a launch-gate item may be
   dispositioned *"deferred-per-named-criteria"* needs a Decision entry *"with ≥2-trustee acknowledgement + deferral
   rationale"* (`docs/launch-gate-inventory/closure-criteria-rubric.md`).
2. **Closing a launch-gate row** whose own text reserves discharge to the trustees (Row 12).

⛔ Asked here, and why: **choosing any vendor** (none is being chosen); **crash reporting before go-live** (BigDev
decided it is ⛔ on the go-live path — so the disclosure question it would raise is ⛔ owed now); **retiring the KYC
provider-selection flag** from the ratified capability bar (⛔ proposed). Any future vendor that would RECEIVE members'
data comes back to the Panel as its own question — that is what item 1 agrees to.

---

> ## ✅ RULED — 2026-12-17, Trustee-ratified (Dhiraj Rahul + Kalpana Bharti), relayed by BigDev
>
> **Verbatim as relayed:** *"by DR and KB"* / *"Q1 A, Q2 A"* — recorded as [`2026-12-17-604`](../../.decision-log.md#decision-2026-12-17-604), committed ALONE (`8c0f6f1f`).
>
> - **Item 1 — A** (our suggestion): **ADR-0048, ADR-0049, ADR-0050 and ADR-0051** are signed off by two trustees and marked
>   `ratified` with their names — in each ADR's header, in the ADR index and on roster Row 72 (legs (a)–(f) met). v1 may go live with
>   the open supplier choices still open, each tracked to its deadline; option A's cost, as put below, is accepted with it — go-live
>   still waits for the log contract (Row 72 leg (g), `14-7a-observability-log-contract`). ⛔ Supplier chosen.
> - **Item 2 — A** (our suggestion): roster **Row 12** is `closed`.
> - ⚠ The note's two questions are headed "Item 1" and "Item 2"; the relay's "Q1" / "Q2" are read as those two, in order.
> - ⛔ NOT covered: any supplier; building the log contract; crash reporting before go-live; retiring the KYC provider-selection flag;
>   a standing monthly Panel meeting (`-604` "What it does NOT cover").

---

> ## ⏳ AWAITING PANEL RULING
>
> ⛔ **Nothing is recorded here yet.** When the Panel rules, transcribe it into this block **and** into
> `.decision-log.md` as a new decision id. ⭐ Everything below is then kept **unedited** as the question
> **as it was put** ([[feedback_supersede_never_reinterpret]]).
>
> ⭐ **Pointer (2026-12-17, after the ruling):** the ruling is transcribed in the RULED block above this one and in [`-604`](../../.decision-log.md#decision-2026-12-17-604); "Nothing is recorded here yet" was true when the note was written and is kept as written.

---

# The question

**In one sentence:** Will you sign off four short documents that write down what any future technology supplier
must prove before we use it — for website protection, identity checks, switching features on and off, system
monitoring, and long on-screen lists — and agree that the app may go live while some of those suppliers are still
unchosen, each with a deadline; and will you close an old checklist item about the feature-switching tool, which was
settled in August?

**Why it cannot be decided without you:** a document of this kind is only binding when two trustees have signed it, and
the launch checklist only lets an item go live "open, with a deadline" if two trustees acknowledge it.

## The one fact that decides it

**No supplier is being chosen.** You are agreeing what any future choice must prove — and that any supplier that would
receive members' data comes back to you, with the lawyer's view, before it is chosen.

---

# What you are choosing between

**Item 1 — the four documents (ADR-0048, ADR-0049, ADR-0050, ADR-0051) and going live with choices still open**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | Sign off all four as written, and accept that the app may go live with the open choices still open, each tracked to its deadline on the launch checklist | Nothing today. Later, ⛔ supplier who would receive members' data can be chosen without coming back to you with the lawyer's view | The app's go-live then still waits for one piece of building work (structured, privacy-safe system logs), which BigDev has scheduled |
| **B** | Sign off some, and send the rest back with changes | Nothing today | Go-live waits until the returned documents are re-presented and signed |
| **C** | Do not accept going live with open choices — every supplier must be chosen first | Nothing today | Three supplier choices (system tracing, crash reporting, a web list component) are forced before launch with no present need; crash reporting would send members' phone data to an outside company and would need its own legal review and your ruling before launch |

**Our reading:** **A** — **because** nothing about members changes now, every open choice has a named deadline, and the
one protection that matters to members (any supplier receiving their data comes back to you first) is written in.

**Item 2 — close launch-checklist Row 12 (the feature-switching tool)**

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | Close Row 12: the tool was chosen and you ratified it on 2026-08-01, which is the event the row itself names as closing it | Nothing | None — the row stops showing as open |
| **B** | Keep it open | Nothing | The checklist keeps showing a settled matter as open |

**Our reading:** **A** — the row's own words say it closes when you ratify that choice, which you did on 2026-08-01;
it says the close is the trustees' act, so it is asked rather than recorded by us.

---

# What is at stake right now

- **Live today:** nothing. The app is not live; these documents change no code and nothing a member sees.
- **Blocked:** nothing in building or merging. Only the go-live checklist item (Row 72) waits on your answer.
- **If nothing is decided:** the app cannot go live with these five areas marked settled; building continues.

---

# How much to trust this note

- **Earlier versions of this question:** none sent. The story's first draft wanted the register of the five in the
  knowledge-transfer pack you signed as a unit; checking showed that would add to a signed pack and need your re-signing,
  so it became an ordinary document (ADR-0048) instead. Its first draft also counted two of the five as already settled
  at creation; that was wrong, because the deadlines and rules written for them are new and unsigned — so all five
  checklist legs start open.
- **Corrected in this note:** nothing after first writing.
- **Still uncertain:** (1) the plan says the checklist is reviewed monthly, but only one monthly review (2026-07-05) is
  on record — recorded on Row 72, ⛔ fixed by this story; (2) whether Row 12 could have been closed by BigDev alone
  (one earlier row was closed that way, Decision `2026-11-24-500`) — we took the more careful reading and ask you.

---

# In plain English

When the app was planned, five technical areas were left with "choose the supplier later": the company that protects
the website from attacks, how identity checks connect to DigiLocker or any future provider, the tool that switches
features on for some Pariwars and not others, the tools that watch the system for errors, and the component that shows
very long lists smoothly. Two of those were already chosen and signed by you. For the other three, nothing needs
choosing yet.

The four documents write down, for each area, what exists today, how we would switch suppliers, when a choice must be
made, and what any future choice must prove. One rule covers all five: a future supplier is chosen only in a new
document that shows it works with the real system, that two trustees sign, and — if the supplier would receive any
member's personal data — that has the lawyer's review and your ruling first.

One piece of work does have to happen before go-live: the system's own logs must be tidy, traceable and must never
record a member's personal details. That needs no outside supplier and is scheduled.

We suggest you sign off all four documents (Item 1, A) and close Row 12 (Item 2, A). If this section and the evidence
below ever disagree, the evidence is the record.

---
---

# EVIDENCE — for the record, ⛔ not for the meeting

## E1 — What is already ratified, verbatim

> **Decision `2026-06-21-057`** — ADR-0010 (Cloudflare edge / WAF) ratified; counsel *"acceptable as designed"*.

> **Decision `2026-08-01-070`** (with `-069`) — ADR-0036 ratified, amended: *"An in-house implementation is the
> appropriate solution for the current scale and governance requirements of TWT. The decision should be revisited if
> future requirements (e.g. experimentation, multi-region operation, large-scale percentage rollouts, or advanced
> analytics) materially exceed …"*; and the condition that `kyc_provider_selection` (and two others) stay *"declared,
> not production-active"* until a real consumer ships.

> **Decision `2026-07-08-065`** — ADR-0026 (DigiLocker signature policy) ratified. ⛔ It covers the provider abstraction.

> **Decisions `2026-06-05-031` Q15.3 / `2026-07-05-064` R4** — the launch-gate roster's monthly review: *"Monthly
> cadence confirmed; recurring monthly until all rows close-or-defer-with-ADR per AC-1."*

> **Roster Row 12** (its own text): ADR-0036's ratification is *"the event that disposes this row"*; *"discharge is the
> trustees' act, not the author's."*

## E2 — What is NOT ratified

- ADR-0048, ADR-0049, ADR-0050, ADR-0051 — all `drafted` (Decision `-603`, author-commit).
- ⛔ Ruling decides an observability vendor or a web list library; ⛔ ruling covers the KYC provider port as an ADR.
- ⛔ Ruling says the Trustee Panel holds a standing monthly meeting; the meeting format (integrated vs standalone) is an
  open ADR slot (roster README §7 item 4).
- The epic's Story 14.7 sentences superseded by `-603` item 6 are planning text, ⛔ ratified.

## E3 — What the code actually does

- **Edge:** the Turnstile verifier is built and used by the API; the Cloudflare Terraform is written but ⛔ applied (⛔
  state file, ⛔ apply in any workflow).
- **KYC port:** built; DigiLocker is the one real provider; the selection flag is `off` (review date 2027-06-30); ⛔
  second provider is wired, so a flag flip alone would change nothing.
- **Feature flags:** built (Story 10.8), one live consumer.
- **Observability:** ⛔ observability library in any app or package; the API uses its framework's default logger
  without redaction and without the request id bound to each line; the jobs process logs with raw `console`; ⛔ metrics,
  ⛔ tracing, ⛔ crash reporting.
- **Lists:** the phone app uses a list-virtualization component in five places; the web admin uses none, and its member
  search is capped at 200 rows by the server.

## E4 — Commands to re-verify every claim

Run on `story/14-7-ar-69-adr-backlog-ratification-five-capability-bars` at `322e12d5`, 2026-12-17. Result after each.

```
grep -cE '^### Decision 2026-12-17-603' .decision-log.md                       # 1
grep -oE '^### Decision 2026-[0-9-]+-(057|065|069|070|031|064|500|519)\b' .decision-log.md
                                                                               # all 8 ids found, dates as cited
grep -hE '^> \*\*Status:\*\*' docs/adr/ADR-00{10,36,48,49,50,51}-*.md            # ratified, ratified, drafted ×4
git diff --stat 819a757a -- docs/adr/ADR-0010-* docs/adr/ADR-0026-* docs/adr/ADR-0036-*
                                                                               # EMPTY — the ratified ADRs are unedited (the expected result)
grep -c alternateProviderKey apps/api/src/deps.ts                              # 1 — and that one line is the COMMENT saying it is unset
grep -n 'kyc_provider_selection: {' -A8 packages/domain/src/feature-flags/registry.ts | grep -E 'state|deadBy'
                                                                               # state: 'off' · deadBy: '2027-06-30'
git ls-files 'apps/*/package.json' 'packages/*/package.json' | xargs grep -lE '"(@opentelemetry/[^"]+|@sentry/[^"]+|@google-cloud/logging|prom-client|pino)"'
                                                                               # EMPTY — a FINDING: no observability library anywhere
grep -n LOG_LEVEL apps/api/src/server.ts                                       # the one logger setting: level only
git ls-files 'apps/mobile/**/*.tsx' | grep -vE '\.test\.|__tests__' | xargs grep -l '@shopify/flash-list' | wc -l
                                                                               # 5
git ls-files infra/cloudflare | grep -ciE 'tfstate|backend'                    # 0 — a FINDING: Terraform never applied from this repo
grep -rl 'terraform apply' .github                                             # EMPTY — a FINDING: no workflow applies it
ls docs/launch-gate-inventory/meeting-minutes/                                 # 2026-07-05.md only — a FINDING: one monthly review on record
grep -cE '^\| ADR-' docs/knowledge-transfer/adr-index.md                       # 160
grep -nE '^### Row (12|72) ' docs/launch-gate-inventory/inventory-roster.md    # both rows present
```

---

<!-- AFTER THE PANEL RULES: transcribe into the ⏳ block and a new decision id; keep everything above it unedited; mark
Row 72 leg (f) and legs (a)–(e) (each needs its ADR AND ADR-0048 ratified) by dated lines; Row 12 per item 2. A ruling
on item 1 does ⛔ choose a vendor and does ⛔ build the log contract (leg (g), `14-7a-observability-log-contract`). -->
