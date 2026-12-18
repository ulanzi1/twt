# Does keeping the system's logs with Google need the lawyer? (2026-12-18)

> **Written, NOT sent.** Owed by Decision `2026-12-18-609` item 13 (BigDev's answer to Story 14.7a's question DL11: *"A: Write the W4
> note"*). It asks the open item `14.7-CR1-W4` (owners: the lawyer and the Panel). This note is "shown to the Panel" only once BigDev
> sends it ([[feedback_shown_to_panel_means_sent]]). It gates no build and no merge — only switching the log store ON in production,
> and so the go-live checklist item for logs (roster Row 72 (g)).
> Written for the Panel: no engineers' symbols are used above the EVIDENCE line. Decision ids and file names appear only in brackets,
> for the record.
>
> **2026-12-18 — SENT** to the Panel by BigDev (*"note sent"*). ⚠ The channel, the time, and whether the text sent equals this file at `4aa5743f` (its only committed version) are NOT recorded. NOT ruled: the question (A / B / C) stays OPEN until the Panel answers; the log store's switch-on in production waits on it. Every line below is kept unedited as the question was put.

## §0 — Is this the Panel's to decide?

**Yes.** It is about **who receives information about members** — a disclosure question — and about how a rule you signed applies:
the rule that an outside company receiving members' personal data needs the lawyer's review and your ruling (ADR-0048 rule (iii),
signed again on 2026-12-18, `-607`). Whether Google's own log store counts as such a company is open on our list, with you and the
lawyer named as its owners (`14.7-CR1-W4`).

**Not asked here** (BigDev's, already decided and recorded in `-609`): how the logs are built; that names, mobile numbers and identity
numbers are removed from every log line by the system itself; that the logs are kept 30 days; that the servers run on a Google machine
in Mumbai. Those are engineering choices and change nothing a member sees or is owed.

---

> ## ✅ PANEL RULING — 2026-12-18 (Decision `2026-12-18-610`, Trustee-ratified)
>
> **Option A**, as suggested — relayed by BigDev: *"by DR and KB"* / *"option A"* (Dhiraj Rahul, Kalpana Bharti).
> *"No lawyer needed for this. Google's log store is part of the cloud service the Trust already uses for every member record; the
> June rule is for a NEW outside company. The logs are switched on when the system goes live."*
> It rests on the facts as put: Mumbai, 30 days, no names, mobile numbers or Aadhaar on a line — a change to any of them comes back to
> you. Any OTHER company receiving logs, crash reports or traces still needs the lawyer and your ruling (ADR-0048 rule (iii)).
> Not asked here and still open: whether the Trust's Google account has accepted Google's data-processing terms (checked by BigDev
> before the logs are switched on). Everything below is kept unedited, as the question was put.

---

# The question

**In one sentence:** The system will keep a 30-day diary of what its servers did — "someone opened page X at 10:42, it took 0.3
seconds, it failed with error Y" — in Google's log store in Mumbai; does that count as an outside company receiving members' data, so
that the lawyer must look at it and you must rule before it is switched on?

**Why it cannot be decided without you:** in June 2026 you made it a rule that a company receiving members' personal data needs the
lawyer's review and your ruling. On 2026-12-18 we told you that "the system logs (built by us)" need no lawyer at any point. That is
true of the program that WRITES the logs. It is **not** settled for the place they are KEPT, which is Google's — and that note did not
say so. We are correcting that here, and asking.

## The one thing to know first

**Google is already the company the system is built to keep every member record with, in Mumbai** — the database, the stored
documents and the keys that lock the sensitive parts. The logs would add **nothing a member would recognise as personal**: no names, no
mobile numbers, no Aadhaar, no addresses — the system removes those itself before a line is written. What a log line DOES carry:
internal record numbers (for example the number of a member's record, which only our database can turn into a person), the web address
asked for, and the **internet address (IP) of the phone or computer** that asked. Those last three can point to a person when joined with
our database, so in law they may still count as personal data.

---

# What you are choosing between

| | Option | What changes for a person | Cost |
|---|---|---|---|
| **A** | **No lawyer needed for this.** Google's log store is part of the cloud service the Trust already uses for every member record; the June rule is for a NEW outside company. The logs are switched on when the system goes live. | Nothing. Members' data goes to no company it was not already going to. | No lawyer looks at the log data in particular. If the lawyer later says IP addresses in logs needed their own review, we would be correcting after the fact. |
| **B** | **The lawyer reviews it first, then you rule.** The lawyer looks at what the logs carry and where they are kept; you rule on their advice. The log store is switched on only after that. | Nothing until then. Members' data is handled exactly as the lawyer and you decide. | Go-live waits for the lawyer's time and your next ruling — the logs item cannot be met before. Engineers cannot see production problems from logs until then, so go-live without logs is not offered. |
| **C** | **Switch on now; the lawyer reviews within a set time.** The logs are switched on at go-live; the lawyer reviews within, say, 60 days; anything they ask to change is changed. | Same as A until the lawyer answers; then whatever they require. | Data flows to the log store before the review — the order your June rule is written to prevent; we must hold the date. |

**Our reading:** **A** — **because** the log store belongs to the same company, in the same city, as every record the system keeps, and
the logs carry far less about a member than that company already stores for us. Your June rule was about bringing in a NEW company.
We say plainly that this is a reading, and the lawyer may see it differently because of IP addresses; if you have any doubt, **C** keeps
go-live on time and still gets the lawyer's view.

---

# What is at stake right now

- **Live today:** nothing. The system is not in production; no log is kept anywhere outside a developer's own computer.
- **Blocked:** no building work. Only *switching on* the log store in production waits for this answer — and with it the go-live
  checklist item for logs (Row 72 (g)).
- **If nothing is decided:** go-live waits, because the logs item cannot be met.

---

# How much to trust this note

- **Earlier versions of this question:** none was put to you. But the 2026-12-18 note told you the system logs need no lawyer *"at any
  point"*, and you ruled on that note the same day. That sentence was too wide: it is true of the program that writes the logs, not of
  where they are kept. We noticed after you had ruled and added a correction line to our own copy of that note — **you have not seen that
  line; this note is the first time we tell you.** When Story 14.7a was first written it treated the answer as ours to give; checking it
  before any code, we found it was not.
- **Corrected in this note:** while writing it we first said that correction line had been sent with the earlier note. It had not — it
  was added after you ruled. The same wrong statement was in our own decision record (`-609`) and story; all three are corrected.
- **Still uncertain:** (1) whether the Trust's Google Cloud account has accepted Google's data-processing terms — the contract the Data
  Protection Act requires with a company that processes members' data (section 8(2)); nothing in our records says so either way, and it
  matters under every option; (2) whether IP addresses and internal record numbers count as members' personal data — that is the
  lawyer's field; (3) Google offering log storage in Mumbai is from Google's documentation, to be checked again when it is set up — if it
  is not offered, "kept in India" fails and this note comes back to you.

---

# In a few words

The program that writes our logs is ours. The place the logs are kept would be Google's, the same company and the same city that
already hold everything else the system stores. The logs carry record numbers, web addresses and IP addresses, not names or phone
numbers. We suggest no lawyer is needed for this (A); if you would rather have the lawyer's view, switching on now and reviewing within
60 days (C) keeps go-live on time. Waiting for the lawyer first (B) delays go-live.

---
---

# EVIDENCE — for the record, not for the meeting

## E1 — What is already ratified, verbatim

> ADR-0048, "The rules shared by all five", rule 1 (ratified again `2026-12-18-607`): *"A selection is a NEW ADR that: … **(iii)** where
> the vendor RECEIVES personal data (crash reports, traces, logs, a KYC provider, edge traffic), additionally carries counsel's review of
> the data flow (the ADR-0010 / `-057` precedent) and a Panel ruling on the disclosure — and ⛔ Tier-1 PII reaches an observability vendor
> in any case"*.

> ADR-0048 register row (d) Observability, column "attestation": *"the shared rule below — every observability vendor RECEIVES data ⇒
> clause (iii) applies"*; selection: **open**.

> ADR-0050 contract 1.5 (ratified again `-607`): *"Lines land in the platform's log sink with a per-class retention (§5.6 "per-log-class
> retention policy committed per data class")."*

> Decision `2026-12-18-607` item 1, the ⇒ line under the ruling: *"the note recorded that three of the five areas (feature switching, the
> list component, the logs) need no lawyer at any point because no outside company receives members' data"*.

## E2 — What is NOT ratified

- Whether "the platform's log sink" (ADR-0050 1.5) is a "vendor" under rule (iii) / row (d). `deferred-work.md` `14.7-CR1-W4`:
  *"rule (iii)'s "RECEIVES personal data" has no threshold; the platform log sink (Cloud Logging) and contract 4's "last N user actions"
  are unclassified; Tier-3 and pseudonymous ids undecided. Owner: counsel + the Trustee Panel. Re-trigger: the first proposed vendor that
  receives logs, crash reports or flag context."* `-609` item 13 treats that re-trigger as fired.
- The re-send note's read-with line (`trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md`, header): *"is true of OUR OWN
  logger. … Whether logs with personal details already removed count, and how the hosting platform's own log store is classed, are open
  (`14.7-CR1-W4`)."* ⚠ Added at `a0f1349b` — AFTER the note was sent (`0290acb2`) and ruled (`-607`, `93b5f6cd`): the Panel has ⛔ seen it
  (`-609` dated correction, `57c46857`). The Panel saw the body: *"three need no lawyer at any point: … and the system logs (built by us)"*.
- Retention: the only log limit on record is roster Row 62 (c) — *"a member id with a module id must not outlive 90 days in any log"*;
  30 days is `-609` item 9 (author-commit).

## E3 — What the code actually does (and will do)

- Today: `apps/api` writes Fastify's default logger to standard output with ⛔ redaction; `apps/jobs` writes raw `console.*`; ⛔ log store is
  configured (`infra/gcp/` has ⛔ `google_logging_*`); ⛔ deploy has run (`deploy-staging.yml` / `deploy-prod.yml` never run).
- After Story 14.7a (as decided in `-609`): one logger censors every listed key (Tier 1 + Tier 2 + credentials) at any depth and a
  driver error's message / detail / parameters; lines KEEP internal ids, `req.url` and `req.remoteAddress` (`-609` item 5); lines are
  shipped by Google's Ops Agent from a Compute Engine VM in `asia-south1` to per-class log buckets with `location = asia-south1`,
  30 days (`-609` items 1, 8, 9) — AUTHORED; the apply waits on this ruling.
- Inference, labelled: "Google is already the company the system is built to keep every member record with" — from `infra/gcp/`
  (Cloud SQL, Cloud Storage audit mirror, Cloud KMS, all `var.region` default `asia-south1`); production is ⛔ applied yet.

## E4 — Commands to re-verify every claim

```
grep -n '^### Decision .*-607' .decision-log.md
grep -n '^### Decision .*-609' .decision-log.md
grep -n 'where the vendor RECEIVES personal data' docs/adr/ADR-0048-ar-69-capability-bar-register.md
grep -n 'every observability vendor RECEIVES data' docs/adr/ADR-0048-ar-69-capability-bar-register.md
grep -n "platform's log sink" docs/adr/ADR-0050-observability-capability-bar.md
grep -n '14.7-CR1-W4' _bmad-output/implementation-artifacts/deferred-work.md
grep -n 'OUR OWN logger' _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md
git log -S'OUR OWN logger' --format='%h %s' -- _bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-18-14-7-resend-four-documents.md   # a0f1349b, after 0290acb2 (SENT)
grep -n 'must not outlive 90 days' docs/launch-gate-inventory/inventory-roster.md
grep -rn 'google_logging_' infra/gcp/            # expected EMPTY today
grep -n 'default *= "asia-south1"' infra/gcp/variables.tf
gh run list --workflow deploy-prod.yml --limit 5  # expected EMPTY
```
