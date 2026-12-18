# The four documents again, in plain words — and one question about the lawyer (2026-12-18)

> **Written, NOT sent.** Owed by Decision `2026-12-18-606` item 1 (the Panel's *"Q1 B"*: the four documents go back for review and are
> re-sent in plain words), item 2 (the short document withdrawing line 2) and item 2's open question (which suppliers need the lawyer).
> This note is "shown to the Panel" only once BigDev sends it ([[feedback_shown_to_panel_means_sent]]). It gates no build and no merge —
> only the go-live checklist item for these documents (roster Row 72).
> Written for the Panel: no engineers' symbols are used above the EVIDENCE line. Review finding ids, decision ids and file names appear
> only in brackets, for the record.
> **2026-12-18 — SENT** to the Panel by BigDev (*"note sent"*). ⚠ The channel, the time, whether the four ADR files went with it, and whether the text sent equals this file at `a4dc8efd` (its only committed version) are NOT recorded. NOT ruled: Questions 1–3 stay OPEN until the Panel answers. Every line below is kept unedited as the question as put.
> **2026-12-18 — RULED** (`-607`): *"Q1 A, Q2 A, Q3 A"* — see the ✅ block below.
> **2026-12-18 — read with (code review round 2; the body below is kept as sent):** (1) *"three need no lawyer at any point … the system logs (built by us)"* is true of OUR OWN logger. The register's rule (iii) names *"logs"* among the data an outside company may receive: a log or monitoring service that would receive members' personal data needs the lawyer's review and your ruling. Whether logs with personal details already removed count, and how the hosting platform's own log store is classed, are open (`14.7-CR1-W4`). (2) The data-law sentence in Question 1: the DPDP Act 2023, section 8(2), requires a valid contract with a company that processes members' data; the Act does not itself require a lawyer. The lawyer comes from your own rulings: `-034` item 5 makes a replacement of the website-protection company a lawyer-co-signed document, and `-057` item 1 re-opens the lawyer's review of the data flow for a new company receiving it — which Question 1 A kept (`-607` Status records this correction). (3) EVIDENCE E4's *"line 30738"* is stale — find `-034` by its id, not by its line. (4) *"no engineers' symbols"* was checked for the stop sign only; the hourglass / tick block headings are symbols too.

## §0 — Is this the Panel's to decide?

Yes, all three questions.
- **Question 1** asks whether a rule you signed in June 2026 (Decisions `2026-06-05-034` item 5 and `2026-06-21-057`) still holds for the
  website-protection company. Only the Panel can change a rule the Panel ratified.
- **Question 2** is the signature itself. A document of this kind binds only when two trustees sign it (`docs/adr/README.md`). Going live
  with some suppliers still unchosen needs two trustees' acknowledgement (`docs/launch-gate-inventory/closure-criteria-rubric.md`).
- **Question 3** is the short document you asked for on 2026-12-18 (`-606` item 2).

**Not asked here** (BigDev's, already decided and recorded in `-603` and `-605`): the technical detail inside each rule, which suppliers
could meet it, and the go-live building work.

---

> ## ⏳ AWAITING PANEL RULING
>
> **Nothing is recorded here yet.** When you answer, it is written into this block **and** into `.decision-log.md` as a new decision.
> Everything below is then kept unedited, as the question was put.
>
> ## ✅ RULED 2026-12-18 — Decision [`2026-12-18-607`](../../.decision-log.md#decision-2026-12-18-607) (Trustee-ratified, relayed by BigDev)
>
> **Verbatim as relayed:** *"by DR and KB"* / *"Q1 A, Q2 A, Q3 A"* — Dhiraj Rahul (DR) + Kalpana Bharti (KB). All three as suggested.
>
> - **Question 1 — A.** A replacement of the website-protection company (Cloudflare) still needs the lawyer's view and your ruling; Decisions `-034` item 5 and `-057` stand.
> - **Question 2 — A.** ADR-0048, ADR-0049, ADR-0050 and ADR-0051 are `ratified` again as they stood at `f7ea6abf`; v1 may go live with the open choices tracked to their deadlines. Go-live still waits for the logs (Row 72 (g)) and for website protection to be switched on ((h)).
> - **Question 3 — A.** Annex 1, Question-1-A wording, is signed: ADR-0048 (a) item 3 is withdrawn (transcribed verbatim in `-607`).
> - ⚠ Not recorded: the channel, the time, whether the four ADR files went with the note, and anything said in BigDev's own conversation with the Panel.
>
> The ⏳ block above and everything below are kept unedited, as the question was put.

---

# The question

**In one sentence:** Should a future replacement of the website-protection company need the lawyer's view, as your June 2026 rulings say;
and will you sign the four documents again, now explained in plain words, together with the short document that removes the line you
rejected?

**Why it cannot be decided without you:** the documents only count once two trustees sign them, and the lawyer rule in Question 1 is
one you made yourselves in June 2026.

## The one thing to know first

**Nothing changes for any member in any of the three questions, and no supplier is being chosen.** These documents only say what
any future supplier must prove before we use it.

**You were right that engineering work does not need the lawyer, and the documents already say so.** Of the five areas below, three
need no lawyer at any point: the feature-switching tool (built by us), the long-list component (it never receives member data), and the
system logs (built by us). The lawyer is needed only when an **outside company would receive members' personal data**.

---

# The four documents, in plain words

You are signing **four documents** (ADR-0048, ADR-0049, ADR-0050, ADR-0051), as they stand today, **plus** the short document in
**Annex 1**. Each document has a dated **Corrections** section at the bottom, added because you answered Q3 A on 2026-12-18. The
summaries below say what the documents commit us to. The technical detail inside each rule is BigDev's work. If that detail ever
changes, it comes back to you as a new document; nobody edits the one you signed.

## The one rule that covers all five areas

A future supplier can only be chosen in **a new document** that:
1. **shows it works with our real system**, not just the supplier's promises;
2. is **signed by two trustees**;
3. if the supplier would **receive members' personal data**, also has **the lawyer's review** of how that data flows and **your ruling**
   on it. *(This is the sentence our first note got wrong. It means: **no** company that would receive members' data can be chosen
   without coming back to you first, with the lawyer's view.)* Members' identity numbers, names and mobile numbers never go to a
   monitoring company in any case;
4. adds to the older documents instead of changing their words.

## The five areas

| Area | What exists today | When a choice must be made | Does an outside company get members' data? |
|---|---|---|---|
| **1. Website protection** (blocks attacks and bots) | **Cloudflare**, chosen and signed by you in June 2026 after the lawyer said it was *"acceptable as designed"*. The setup is written but **not yet switched on**; switching it on is a step before go-live. | Only if a legal problem, a trust or cost problem, or your own judgment says to replace it. | **Yes.** Every request from the members' app and website passes through it, and it reads that traffic in order to check for attacks. |
| **2. Identity checks** (DigiLocker) | DigiLocker is in use. A second provider can be added later without rebuilding the app. | When a second provider is really needed. There is also a review by **30 June 2027**. | **Yes.** An identity provider handles members' identity details. |
| **3. Feature switching** (turning features on for some Pariwars only) | Our own tool, built and signed by you in August 2026. | Only if one of the reasons you named in August comes up. | **No.** It is our own tool. |
| **4. System monitoring** (finding errors) | **Logs** (the system's own record of what happened) are **built by us before go-live**. They must never contain a member's name, mobile number or identity number. **Tracing and crash reporting** are not chosen yet. | Logs: before go-live. Tracing and crash reporting: after the first problem the logs cannot explain, or by **30 June 2027**, whichever comes first. | **Yes**, for any outside monitoring company. Personal details are removed **on the member's phone** before a crash record leaves it, and members can be told what is sent. |
| **5. Long on-screen lists** (smooth scrolling) | On phones: decided and built. On the website: not chosen yet. | The first time an admin or public web page has to show more than 200 rows at once. | **No.** It is a piece of code inside our own pages. |

**What each area must prove, in short:**
- **Identity checks:** a new provider can be added without changing the rest of the app. Its results are checked for forgery before
  being trusted. It adds no new kind of personal data to what we keep. If it fails, a member can still finish manually while the manual
  route is open. We can always tell which provider checked which member.
- **System monitoring:** logs are tidy and traceable, with personal details removed automatically. Any outside company processes data in
  India or in a way Indian data law allows, keeps it no longer than our own rules, and lets us take our data away. Its cost has a limit.
- **Long lists:** smooth on an entry-level Android phone, usable with a screen reader, and within the app's size budget.

## The older documents: lines kept and the line removed

On 2026-12-18 you kept three of the four lines the register adds to the two older documents:
- **Kept, line 1:** website protection is *chosen* but not yet *switched on*.
- **Kept, line 3:** replacing the feature-switching tool also needs two trustees' signature.
- **Kept, line 4:** a wrong reference ("Item 6") in the website-protection document is read as "Item 10".
- **Removed, line 2** (*"replacing that supplier later needs the lawyer's review and your ruling"*). **Annex 1** removes it. What
  removing it does in practice depends on **Question 1**.

## Going live with some choices still open

If you sign, the app may go live while these remain open, each with the deadline in the table: a second identity provider, the tracing
and crash-reporting companies, and the web list component. Go-live still waits on three things: **your signature**, **the logs being
built**, and **website protection being switched on**.

---

# What you are choosing between

## Question 1 — Should replacing the website-protection company need the lawyer's view?

**What we did not tell you before.** Line 2, which you removed, was not a new rule. It repeated two rulings you made in June 2026:
- On **5 June 2026** you ruled that engineering documents do **not** need the lawyer. You also listed the few documents that **do**,
  and *"the Cloudflare replacement"* is one of them (`-034` item 5).
- On **21 June 2026**, when you signed Cloudflare, the lawyer's clearance was recorded as covering Cloudflare *as designed*, and any
  *"new sub-processor"* reopens the lawyer's review (`-057`).

The register's general rule (point 3 above) says the same thing, because the website-protection company receives members' traffic.
**So removing line 2 on its own does not take the lawyer out.** If you want the lawyer out for this company, the rule and your two June
rulings have to change too. That is your decision, which is why we ask instead of reading it into your answer.

**Example.** The website-protection company is like a **security guard at the front gate who opens and reads every envelope** that comes
in, to check it is not dangerous. Changing the furniture inside the office (engineering work) needs no lawyer. Hiring a new company to
open every member's envelope is different, because Indian data law lets us hand members' data to another company **only under a proper
contract** (DPDP Act 2023, section 8(2)), and the lawyer is how we check that contract.

| | Your answer | What happens | Cost |
|---|---|---|---|
| **A** | **Keep the lawyer for this company.** Your June rulings stand. Annex 1 removes line 2 as you asked, which is only a repetition. | A future replacement of the website-protection company needs the lawyer's view and your ruling, the same as Cloudflare did. | A lawyer's fee and some weeks if the company is ever replaced. That is rare: only for a legal, trust or cost problem, or your own decision. |
| **B** | **No lawyer for this company.** Two trustees' signature and proof that it works are enough. | Annex 1 also says the lawyer rule does **not** apply to replacing the website-protection company, and that this changes the matching parts of your 5 June and 21 June rulings. | A company that reads every member's traffic could be chosen without anyone checking its contract or where it keeps the data. If that goes wrong, the Trust answers for it under data law. Nothing changes for members today. |
| **C** | **Decide each time.** | No standing rule for this company. If it is ever replaced, the note asking you to choose the new company will also ask whether to get the lawyer's view. | One extra question at that time. Until then, nothing protects against forgetting to ask. |

**Our suggestion: A.** This is the one supplier that sees everything members send, and Cloudflare itself was cleared by the lawyer
before you signed it. **A** costs nothing until a replacement is actually needed. If you prefer **B** or **C**, they are valid answers
and do not delay go-live.

## Question 2 — Will you sign the four documents again?

| | Your answer | What happens | Cost |
|---|---|---|---|
| **A** | **Sign all four** as they stand (with their Corrections sections and Annex 1, worded as Question 1 decides), and accept going live with the open choices listed above, each tracked to its deadline. | The documents bind again. The go-live checklist item for them is met, apart from the building work. | None beyond your signature. Go-live still waits for the logs and for website protection to be switched on. |
| **B** | **Sign some, send the rest back** with what you want changed. | We change the returned ones and send them again. | Go-live waits until they are signed. |
| **C** | **Do not accept going live with open choices.** Every supplier must be chosen first. | Tracing, crash reporting and the web list component must be chosen before launch. | Three choices forced early with no present need. Crash reporting would send members' phone data to an outside company, so it would need the lawyer and your ruling before launch. |

**Our suggestion: A.** Nothing about members changes now, every open choice has a deadline, and the rule that protects members' data is
written in.

## Question 3 — Will you sign Annex 1, the short document removing line 2?

| | Your answer | What happens | Cost |
|---|---|---|---|
| **A** | **Sign Annex 1** in the version that matches your answer to Question 1. | Line 2 is removed from the register's additions to the website-protection document. | None. |
| **B** | **Not as written.** Tell us what to change. | We rewrite it and send it again. | One more round. |

**Our suggestion: A.**

---

# Annex 1 — the short document removing line 2 (for two trustees to sign)

> **Withdrawal of one line of the AR-69 register (ADR-0048), section (a), item 3**
>
> On 2026-12-18 the Trustee Panel rejected the line of ADR-0048, section (a), item 3, which says that a successor to the
> website-protection company falls under the register's shared rule (iii): the lawyer's review and a Panel ruling
> (Decision `2026-12-18-606` item 2). That line is withdrawn. Every other word of ADR-0048 stands as signed, including
> section (a), items 1, 2 and 4, and section (c).
>
> **If Question 1 is A — add:** *The lawyer's review for a replacement of the website-protection company remains required by
> Decisions `2026-06-05-034` item 5 and `2026-06-21-057`, and by the register's shared rule (iii), which are unchanged.*
>
> **If Question 1 is B — add instead:** *The register's shared rule (iii) does not apply to a replacement of the
> website-protection company. That replacement needs a new document that shows it works with the real system and is signed by
> two trustees. This supersedes, for that company only, the entry "the Cloudflare replacement" in Decision `2026-06-05-034`
> item 5 and the sentence of Decision `2026-06-21-057` that a new sub-processor at the edge reopens the lawyer's review. Both
> decisions are otherwise unchanged and are not edited.*
>
> **If Question 1 is C — add instead:** *Whether the lawyer's review is needed for a replacement of the website-protection
> company is decided by the Panel when that replacement is proposed. The register's shared rule (iii), the entry "the
> Cloudflare replacement" in Decision `2026-06-05-034` item 5, and the sentence of Decision `2026-06-21-057` about a new
> sub-processor are superseded to that extent only.*
>
> Signed: ______________________ (Trustee)  ______________________ (Trustee)  Date: __________

---

# What is at stake right now

- **Live today:** nothing. The app is not live, and these documents change no code and nothing a member sees.
- **Blocked:** no building and no merging. Only the go-live checklist item for these documents waits.
- **If nothing is decided:** the four documents stay under your review, the app cannot go live, and building continues.

---

# How much to trust this note

- **Earlier versions:** the first note (sent 2026-12-17) used an engineers' stop-sign that could make its key sentence read backwards,
  and you told us it was not clear. The corrections note (sent 2026-12-17, with a plainer version written the same day) described
  line 2 as needing the lawyer *"as it did the first time"*. **It did not say that line 2 repeated your own June rulings `-034` and
  `-057`.** We found that only while writing this note, so it is told to you here in Question 1.
- **What we are sure of:** the June rulings say what Question 1 quotes; we read them in the decision log today. The table above matches
  the four documents.
- **What we are not sure of:** (1) whether "engineering work" in your answer was meant to cover the website-protection company. Question
  1 asks rather than guesses. (2) What Question 1 says about DPDP Act section 8(2) is our reading of the Act, not the lawyer's. The lawyer
  has not been asked about this note.
- If this note and the four documents ever disagree, the documents are what you sign, so tell us and we will fix whichever is wrong
  before you sign.

---

# In a few words

- **Question 1:** You ruled in June that replacing Cloudflare needs the lawyer. Removing line 2 does not undo that. Keep it (A), drop it
  for this company (B), or decide each time (C)?
- **Question 2:** Sign the four documents again, now explained in plain words, and go live with the open choices tracked?
- **Question 3:** Sign the short document removing line 2?

**How to answer:** three letters are enough, for example *"Q1 A, Q2 A, Q3 A"*, with the names of the two trustees.

---
---

# EVIDENCE — for the record, not for the meeting

Run 2026-12-18 on `story/14-7-ar-69-adr-backlog-ratification-five-capability-bars` at `f7ea6abf`.

## E1 — The June rulings Question 1 quotes (verbatim, `.decision-log.md`)

- `-034` (*"Status: Trustee-ratified 2026-06-05"*, *"Ratifying trustees: Dhiraj Rahul, Kalpana Bharti"*), item 5: *"This Decision
  establishes that custodial-mechanism + mirror-destination ADRs are NOT legal instruments requiring counsel return. Counsel return per
  Story 0.13 remains required for: … ADR-NNNN-threat-model-actor-inventory + ADR-NNNN-Cloudflare-pivot + … (Story 0.5 ADR slot
  population × 5 — counsel-co-signed)"*.
- `-057` item 1: *"Adv. Mohit Agrawal returned "Cloudflare acceptable as designed" … the clearance is scoped to the edge design as
  recorded in ADR-0010; a material change to the edge data-flow (a new sub-processor, a newly-proxied PII surface) re-opens the review."*
- ADR-0048 shared rule (iii): *"where the vendor RECEIVES personal data (crash reports, traces, logs, a KYC provider, edge traffic),
  additionally carries counsel's review of the data flow (the ADR-0010 / `-057` precedent) and a Panel ruling on the disclosure"*.
- ADR-0048 (a) item 3 (line 2, rejected by `-606`): *"Trustee attestation for a successor vendor. The shared rule below. Edge
  processing touches members' traffic, so clause (iii) … applies to any successor, as it did to Cloudflare (`-057`)."*

## E2 — "it reads that traffic"

`infra/cloudflare/zone.tf`: *"The `proxied = true` flag on the A/AAAA/CNAME records is what routes public traffic"* through the edge,
with `ssl = "strict"`. A proxied record means the connection ends at Cloudflare, which inspects it and opens a new one to our server.
`infra/cloudflare/variables.tf`: *"backend reachable only through the edge"*.

## E3 — The table

Summarised from each document's Decision section and ADR-0048's register table (deadlines: register column "Decision deadline").
`30 June 2027` is the `kyc_provider_selection` flag's dead-by date (ADR-0049) and ADR-0050's tracing / crash deadline. The 200-row figure
is the admin member-search server clamp (deferred-work `CR-4.7-D11`).

## E4 — Commands

- `grep -n '^### Decision 2026-06-05-034' .decision-log.md` → line 30738; its item 5 is quoted in E1.
- `grep -n 'material change' .decision-log.md` within `-057`.
- `grep -n 'proxied' infra/cloudflare/zone.tf`.
- `grep -nE '^\*\*Status:\*\*|^> \*\*Status:\*\*' docs/adr/ADR-004[89]-*.md docs/adr/ADR-005[01]-*.md` → `under-trustee-review` on all four.
- `grep -c '⛔' <this file, above the EVIDENCE line>` → 0.
