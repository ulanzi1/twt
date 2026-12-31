# Disaster window

> **TWT's institutional safeguards persist under operational stress; disaster mode adjusts pacing and framing, never the
> foundations.**

Story 14.1 (PRD FR-98; Decision `2026-12-15-594`, author-commit). This page is the philosophy, the rules in plain words, and
the runbook. Member-facing framing during a window (FR-98's second consequence) is Story 14.2's — see *What members are told
during a window* below.

## What a disaster window is

When many members die at once — a flood, an epidemic, a bus accident — the Trust would otherwise open many support collections
in the same month. FR-98 says: *never panic*. A **disaster window** lets the trustees set **at most N approved claims a month**
to be committed into a cycle. Approved claims beyond N **stay approved** and are left for a later commit.

It acts at ONE place: the cycle-freeze commit (`claim.commitCycleFreeze`), the only point where an approved claim becomes a
collection. Every pool and every member alert follows from what that commit takes, so pacing the commit IS pacing the "alert
engine" — there is no other switch.

## The rules, in plain words (the story's invariants N1–N9)

1. **It only subtracts.** Under a window, every claim a commit takes is one the commit would have been allowed to take anyway —
   every check still runs on it (still approved, not sent to a trustee vote, not under correction, no suspicion appeal to wait
   for, the ground visit complete, the membership check passing, its death not already paid). A window can only HOLD BACK a
   claim; it can never add one, skip a check or change a claim's state.
2. **Never zero.** The cap is at least 1 (the database refuses 0). A cap of 0 would stop every family — that is suspension.
3. **A held claim is untouched.** It stays `state_trustee_approved`: ⛔ new state, ⛔ new event, ⛔ write. A later commit takes it.
4. **Two different accounts, on a recorded Panel decision.** A window is active only after one Pariwar Admin account proposes and
   a DIFFERENT one confirms, each with step-up, on a Trustee Panel decision that is in force (recorded by one trustee account,
   confirmed by another) and covers the window's cap and whole term. The database refuses a second signature by the same account,
   a window with no live decision (for every actor, the owner included), a signer who recorded or confirmed the decision, and an
   early end without a second account. ⚠ It proves two ACCOUNTS — ⛔ two people (one person can hold two accounts).
5. **Read at the instant.** Every commit takes the Pariwar's disaster lock first (confirm and end take it too), then reads ONE
   database instant and uses it for the window, the IST month and the commit's own time. The commit record says which window
   paced it, its budget before, and which claims it held — replay and audit never re-derive that from "now".
6. **No engineer switch.** ⛔ env var, ⛔ feature flag, ⛔ config file, ⛔ job, ⛔ CLI can activate, change or end a window — only
   the two-account routes (activate, end). (`docs/backup-engineer/scope-of-work.md` row 13: *"engineer-side activation is
   forbidden"*.) Story 14.1a closed most of the 14.1 residual: a `super_admin` grant alone signs nothing (only a Pariwar Admin grant
   at the Pariwar does), and no window can be activated without a live Panel decision by the application role or the table owner,
   even through a direct database write — the checks are database triggers that bind both. ⚠ They are ordinary triggers: a role able
   to set `session_replication_role = 'replica'` (a superuser) skips them, as does a change to the schema itself, and the
   `activated_has_decision` check is `NOT VALID` (windows written before 0240 carry no decision). ⚠ What remains — recorded, ⛔ hidden: whoever can write `role_grants` could give accounts the two roles (no admin route creates a
   `pariwar_admin` or `trustee_panel` grant today; the ops script `scripts/provision-admin.ts` provisions accounts).
7. **No money.** A window carries no amount; nothing on its path reads or writes the fixed amount, contributions, pool-bound
   payments, reconciliation or disbursement.
8. **Every act audited the same way.** Propose, confirm, withdraw, and the end's propose / confirm / withdraw each write a chain
   line (`pariwar.disaster_window.*`), and so do a decision's record / confirm / withdraw / revoke (`pariwar.disaster_decision.*`),
   via `withCompensatingAudit` (a refused act writes none). A paced commit writes the same
   `admin_cycle_freeze.committed` line as ever, and every committed claim still gets `claim.approved`. The held set is readable
   on the commit record (the audit line's context is hashed).
9. **No window ⇒ nothing changes.** With no window, the commit selects, checks, orders and commits exactly as before.

## How the monthly budget is counted

Per Pariwar, per IST calendar month: `remaining = max(0, cap − claims committed this month since the window began)`. A window
that **supersedes** a running one inherits the month's count (cap 2 with 2 used, replaced by cap 3 ⇒ one more this month); an
**expired** or **ended** predecessor does not carry over. A declaration never counts commits made before it began.

When the month's budget is used up and approved claims are waiting, the commit is refused (409, *"…the waiting approved claims
stay approved and are left for a later commit"*) — ⛔ empty commit record, ⛔ pool spawn. With nothing waiting, an empty commit
is ordinary.

## Who does what (Story 14.1a — PQ4 B, Decision `-595` item 5; `-597`; the build decisions `-598`)

| Role | May | May NOT |
|---|---|---|
| **Trustee Panel** (`trustee_panel` grant at the Pariwar — key `disaster.record_decision`) | record the Panel's decision; confirm one ANOTHER trustee recorded; withdraw a pending one; revoke a confirmed one | sign a window (propose, confirm, end) — and a trustee who recorded or confirmed a decision may not sign a window resting on it even if they also hold a Pariwar Admin grant |
| **Pariwar Admin** (`pariwar_admin` grant at the Pariwar — key `disaster.declare`) | propose a window on a decision in force; confirm one ANOTHER account proposed; withdraw a pending proposal; propose to end a window, confirm an end ANOTHER account proposed, withdraw an end proposal | record, confirm, withdraw or revoke a Panel decision |
| **Super Admin** (global grant — derives both keys) | read; withdraw a PENDING window proposal (14.1, unchanged) | record a decision, or sign anything — refused with plain words (409), because only a grant of the role at the Pariwar lets an account act |

**Reading.** Either key reads — the Trustee Panel and the Pariwar Admin accounts both see the list of Panel decisions AND the list of
windows (each window's signers' names), so a trustee opening the page is never refused a read it needs.

The system proves two different **accounts**, ⛔ two people. Every act needs a fresh step-up and writes an audit line; a refused act
writes none.

## Runbook

**Open the page** at `/p/<pariwar>/disaster-window` in the admin app (the link shows inside any Pariwar; the server decides who may
do what, and the page says so in plain words).

**Record the Panel's decision** (the Trustee Panel's accounts, under "Trustee Panel decisions"):

1. Trustee A records it: the Panel's own reference (its minute or resolution number), the most families a month a window may open
   (1–500), the dates it holds (at most 30 days and 12 months from the start), and what the Panel decided. It is NOT in force yet.
2. Trustee B — a DIFFERENT trustee account — confirms it within 7 days. It is then in force within its dates. (Any trustee of the
   Pariwar may withdraw a pending one; after 7 days it can no longer be confirmed — record it again.)
3. ONE trustee may revoke it, with a reason. A revocation stops NEW windows resting on it; it never ends a window already in force
   (two Pariwar Admin accounts do that) and never holds a family.

**Declare** (the Pariwar Admins):

1. Account A proposes, picking a Panel decision in force: what happened (a short name), the most claims committed per month (1 …
   the decision's number), for how many months (1–12, ending within the decision's dates), when it starts (now, or up to 30 days
   ahead), and why. It is NOT active yet. One decision carries ONE window.
2. Account B — a DIFFERENT account, and neither trustee who recorded or confirmed the decision — confirms within 7 days, while the
   decision is still in force. The window is then in force (or scheduled, if it starts later). A window still running is ended at
   the new start ("superseded"), so only one applies at any instant.
3. A proposal can be withdrawn before it is confirmed. A proposal older than 7 days cannot be confirmed; propose again.
4. Changing the cap or extending = a NEW window on a NEW Panel decision, two accounts again.

**While it is in force:** every admin page shows a banner naming the Pariwar, the cap and the end date. The cycle-freeze page
shows the pacing: the cap, how many were committed this month, how many are left, and — as a preview — how many approved claims
the next commit would hold back. After a commit it says how many it held.

**End early** — two Pariwar Admin accounts (the Panel's `-597` Q1 A: no new Panel decision is needed to end): account A proposes
to end it, with a reason; account B — a DIFFERENT account — confirms. Until the second account confirms, the window STAYS in force
and keeps pacing (ending is slower — the cost the Panel accepted). Either account (or another Pariwar Admin) may withdraw the
proposal; after 7 days it can no longer be confirmed. The end record names both accounts. The next commit takes every committable
claim again.

**Expiry:** a window stops applying at its end date by itself (it is read as time); its record is closed at the next confirm or
end confirmation on that Pariwar.

⚠ **Before the first real declaration** — roster Row 68 (`disaster-window-first-declaration`): the Panel's answers to PQ0–PQ4
(and any change they need, built); the Panel has read this page; admin step-up deliverable in production (deferral R4 — today it
is not, so no window can be declared in production); PQ4 B built (roster Row 70 — Story 14.1a); and the Trustee Panel's own
accounts provisioned (Row 68 (e) — DR and KB each with an account, a passkey and the step-up sign-in), since only they can record
the decision a window rests on.

## What members are told during a window (Story 14.2 — Decisions `-599`, `-600`)

**What changes — WORDS ONLY.** While a window is in force at a Pariwar, up to four contribution-loop PUSH messages (and the
WhatsApp messages that carry the same words) use gentler words: the cycle-open body (one extra line saying families' pools are
being opened month by month — ONLY in a cycle whose commit held at least one family back, the Panel's PQ2 **A2**), and the day-10,
day-13 and day-14 reminder subjects plus the day-13 date line (no countdown, no *"final day"*, no Hindi *"…अपेक्षित है"*). Day 5
already says *"contribute when you can"* and keeps its words.

⭐ **Today a window changes ⛔ word a member reads** (DL8 C): the system already decides, per message, whether the gentler words
apply (it stamps `disasterFraming` on each send job), but every disaster-mode key still points at the everyday words. The words
land in a follow-up (sprint row `14-2a-disaster-mode-member-words-switch-on`) once roster Row 71 `disaster-window-member-words`
(a)–(d) are met — the Panel's answers (met, `-600`), BigDev's Hindi read (met), counsel, and a non-author tone review. The words
are PROPOSED until then.

**What does ⛔ change.** Who is sent each message, on which day, on which channel, and every fact in it (the pool, the amount, the
closing date, "not recorded yet"); texts (SMS — DLT-registered words only; the day-10 text keeps *"Please contribute."*); the
Trust's channel posts; the My Pool card (its countdown stays); every eligibility rule — a contribution missed in a window counts
exactly as at any other time (Niyamavali R7(G), `-080`). Every reminder is still sent on its day (the Panel's PQ1 **A**), and the
reminders still reach ONLY members who have not yet given or attested.

**Where and when it is decided** (one CI-gated file, `apps/jobs/src/scheduler/disaster-framing.ts`):
- a cycle-open — from the cycle's OWN commit row (`cycle_freeze_commits.disaster_window_id` / `held_claim_ids`, written at the
  commit's one instant and locked after insert) — ⛔ re-derived from "now", so the recovery sweep's re-run frames it the same way;
- a reminder — the window active at that Pariwar at the moment the daily sweep runs, so a window that ends mid-cycle restores the
  everyday words from the next send day;
- a failed read sends the EVERYDAY words and raises an alarm — ⛔ a skipped or delayed message.

**The fixed English frame.** Every deadline reminder is titled *"Deadline reminder"* and ends *"— due {date}"* in English, in and
out of a window (the renderer's frame — the open 8-8 deferral); the gentler words are written to read well inside it. Every member
receives the HINDI push today (the senders ignore a member's chosen language — the LS11 deferred item).

**⛔ Close-of-cycle acknowledgement.** No close-of-cycle message is sent to members (in or out of a window); the epic's *"close-of-
cycle framing acknowledges the disaster context dignifiedly"* is recorded as ⛔ met (a deferred item — DL5 A).

**Runbook — the in-app continuity notice (a step a PERSON takes; the system does ⛔ enforce it).** The Panel answered PQ2 **A2**,
so: when a cycle commit in the window FIRST holds a family back (the cycle-freeze page's commit result says *"The disaster window
held N approved claim(s) back"*), a Pariwar Admin posts a continuity banner through the existing banners lane (Story 10.9 —
tone-reviewed before it publishes), with words that say what the continuity line says — ⛔ the window's free-text label (an admin
wrote it; it may name a place or a cause), ⛔ a count of families, ⛔ a date, ⛔ "claim". Remove the banner when the window ends. ⚠ The
continuity words are PROPOSED until roster Row 71 (c) and (d) are met.

## What a window does NOT do

- ⛔ change the fixed per-Pool amount (FR-98: *"not raised reactively"*; the ratified emergency route `-124` is untouched);
- ⛔ change the CADENCE of member-facing messages, or who receives them — Story 14.2 changes only the WORDS of up to four push
  messages, and under DL8 C ⛔ word until its follow-up (above);
- ⛔ pause any job — the architecture's "Class C" pausing is NOT built: Class C includes audit integrity, and pausing it would
  breach the must-not-suspend rule;
- ⛔ tell a held family anything new — what a family is told is the Panel's ruling of 2026-12-16 (Decision `-596`: a five-step line for every family, *Document needed*, the words *request for support*),
  BUILT by Story 6.44 (2026-12-31; roster Row 69 holds its go-live). A held family reads step 3, *Approved*, like any approved family whose collection has not opened yet — there is no "held" state, and the app does not say that it is held;
- ⛔ approve, refuse, re-route or reorder a claim's own process; ⛔ change R9 voting or the Niyamavali.

## The Trustee Panel's answers (2026-12-16 — Decisions `-595`, `-596`; relayed by BigDev, DR + KB)

| | Question | The Panel's answer | In the build | Note |
|---|---|---|---|---|
| **PQ0** | May approved families be held to later months at all? (FR-98 asks for it; RA-16 calls throttling claims "morally problematic") | **B** — a capped hold | As built | `trustee-panel-routing-note-2026-12-15-14-1-may-families-be-held.md` |
| **PQ1** | In what order are held families served? | **B** — first filed, first served | As built (`orderClaimsForDisasterBudget`) | `…-14-1-held-family-order.md` |
| **PQ2** | What is a held family told, and by whom? | *"none is ok"* — recorded as relayed, ⛔ read; answered in effect by `-596` (Q2 C, Q3 B) | Built by Story 6.44 (2026-12-31): a held family reads *Step 3 of 5: Approved*. Roster Row 69 holds its go-live | `…-14-1-held-family-told.md` |
| **PQ3** | Is there a longest hold? | **A** — no limit | As built | `…-14-1-longest-hold.md` |
| **PQ4** | Who declares, who ends? | **B** — the Panel decides and records it; two Pariwar Admins carry it out; ending also takes two (`-597`: no exception for anyone; ending needs no new Panel decision) | Built by Story 14.1a (`-598`): the recorded decision (two trustee accounts), the Pariwar Admin signers, the two-account end | `…-14-1-who-declares.md`, `…-2026-12-16-14-1a-ending-and-super-admin.md` |

## Where it is enforced

- **Database:** cap 1–500, one pending and one active window per Pariwar, two-account signatures, the commit's three record
  columns locked after insert (migration `0239`); a window rests on a LIVE recorded decision covering its cap and term, checked
  for EVERY actor at insert and activation; one decision, one window; the decision's recorder and confirmer cannot sign; only
  Pariwar Admin accounts sign; an early end needs a confirmed end proposal by two different accounts (migration `0240`).
- **Live-DB property spec** (`packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts`) — EXECUTES the
  commit for caps 1..5 and no window against a candidate failing each check, and asserts the window only subtracts, held claims
  are untouched and no money or event row changes.
- **CI gate** `scripts/disaster-mode-invariant/` — SCANS the source: the module is used only where allowed (in `apps/jobs`, ONE
  file — the framing reads, Story 14.2), never under the
  audit / consent / contribution / reconciliation / RBAC / validity / middleware / scripts roots or a workflow `if:`, reads no
  env / config / flag switch, imports no money module. Its README states what it cannot see.

## Cross-links

- `docs/degradation-policy/surface-inventory.md` — "Disaster-window surfaces".
- `docs/knowledge-transfer/on-call-playbook.md` — the claim-burst escalation trigger.
- `docs/backup-engineer/scope-of-work.md` — row 13.
