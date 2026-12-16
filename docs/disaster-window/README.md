# Disaster window

> **TWT's institutional safeguards persist under operational stress; disaster mode adjusts pacing and framing, never the
> foundations.**

Story 14.1 (PRD FR-98; Decision `2026-12-15-594`, author-commit). This page is the philosophy, the rules in plain words, and
the runbook. Member-facing framing during a window (FR-98's second consequence) is Story 14.2's.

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
4. **Two different accounts.** A window is active only after one account proposes and a DIFFERENT account confirms, each with
   step-up. The database refuses a second signature by the same account. ⚠ It proves two ACCOUNTS — ⛔ two people (one person
   can hold two accounts).
5. **Read at the instant.** Every commit takes the Pariwar's disaster lock first (confirm and end take it too), then reads ONE
   database instant and uses it for the window, the IST month and the commit's own time. The commit record says which window
   paced it, its budget before, and which claims it held — replay and audit never re-derive that from "now".
6. **No engineer switch.** ⛔ env var, ⛔ feature flag, ⛔ config file, ⛔ job, ⛔ CLI can activate, change or end a window — only
   the two-account route (activate) or a holder of `disaster.declare` (end). (`docs/backup-engineer/scope-of-work.md` row 13:
   *"engineer-side activation is forbidden"*.) ⚠ `super_admin` derives every key, so two Super Admin accounts CAN activate a
   window through the route — recorded, ⛔ hidden.
7. **No money.** A window carries no amount; nothing on its path reads or writes the fixed amount, contributions, pool-bound
   payments, reconciliation or disbursement.
8. **Every act audited the same way.** Propose, confirm, withdraw and end each write a chain line
   (`pariwar.disaster_window.*`, via `withCompensatingAudit`; a refused act writes none). A paced commit writes the same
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

## Runbook

**Declare** (`/p/<pariwar>/disaster-window` in the admin app; link visible to holders of `disaster.declare`):

1. Account A proposes: what happened (a short name), the most claims committed per month (1–500), for how many months (1–12),
   when it starts (now, or up to 30 days ahead), and why. It is NOT active yet.
2. Account B — a DIFFERENT account — confirms within 7 days. The window is then in force (or scheduled, if it starts later). A
   window still running is ended at the new start ("superseded"), so only one applies at any instant.
3. A proposal can be withdrawn before it is confirmed. A proposal older than 7 days cannot be confirmed; propose again.
4. Changing the cap or extending = a NEW window, two accounts again.

**While it is in force:** every admin page shows a banner naming the Pariwar, the cap and the end date. The cycle-freeze page
shows the pacing: the cap, how many were committed this month, how many are left, and — as a preview — how many approved claims
the next commit would hold back. After a commit it says how many it held.

**End early:** one holder of `disaster.declare` ends it, with a reason. ⚠ **This is the build, ⛔ the ruling:** the Trustee Panel ruled (2026-12-16, Decision `-595`, PQ4 B) that ending takes TWO
accounts and that a window rests on a recorded Panel decision — NOT built yet (roster Row 70), so until it is, one holder ends. The next commit takes every committable claim again.

**Expiry:** a window stops applying at its end date by itself (it is read as time); its record is closed at the next confirm or
end on that Pariwar.

⚠ **Before the first real declaration** — roster Row 68 (`disaster-window-first-declaration`): the Panel's answers to PQ0–PQ4
(and any change they need, built); the Panel has read this page; admin step-up deliverable in production (deferral R4 — today it
is not, so no window can be declared in production); and PQ4 B built (roster Row 70 — the Pariwar Admin holders, the recorded-decision check and the two-account end), since until then only `super_admin` can declare.

## What a window does NOT do

- ⛔ change the fixed per-Pool amount (FR-98: *"not raised reactively"*; the ratified emergency route `-124` is untouched);
- ⛔ change member-facing messages or their cadence — Story 14.2;
- ⛔ pause any job — the architecture's "Class C" pausing is NOT built: Class C includes audit integrity, and pausing it would
  breach the must-not-suspend rule;
- ⛔ tell a held family anything new — what a family is told is the Panel's ruling of 2026-12-16 (Decision `-596`: a five-step line for every family, *Document needed*, the words *request for support*) and
  is NOT built (roster Row 69); today a family is told nothing about approval or commit. A held family reads step 3 like any approved family not yet opened — there is no "held" state;
- ⛔ approve, refuse, re-route or reorder a claim's own process; ⛔ change R9 voting or the Niyamavali.

## The Trustee Panel's answers (2026-12-16 — Decisions `-595`, `-596`; relayed by BigDev, DR + KB)

| | Question | The Panel's answer | In the build | Note |
|---|---|---|---|---|
| **PQ0** | May approved families be held to later months at all? (FR-98 asks for it; RA-16 calls throttling claims "morally problematic") | **B** — a capped hold | As built | `trustee-panel-routing-note-2026-12-15-14-1-may-families-be-held.md` |
| **PQ1** | In what order are held families served? | **B** — first filed, first served | As built (`orderClaimsForDisasterBudget`) | `…-14-1-held-family-order.md` |
| **PQ2** | What is a held family told, and by whom? | *"none is ok"* — recorded as relayed, ⛔ read; answered in effect by `-596` (Q2 C, Q3 B) | NOT built — roster Row 69; a family is told nothing new today | `…-14-1-held-family-told.md` |
| **PQ3** | Is there a longest hold? | **A** — no limit | As built | `…-14-1-longest-hold.md` |
| **PQ4** | Who declares, who ends? | **B** — the Panel decides and records it; two Pariwar Admins carry it out; ending also takes two | NOT built — roster Row 70; today `super_admin` accounts only, two to declare, ONE to end | `…-14-1-who-declares.md` |

## Where it is enforced

- **Database:** cap 1–500, one pending and one active window per Pariwar, two-account signatures, the commit's three record
  columns locked after insert (migration `0239`).
- **Live-DB property spec** (`packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts`) — EXECUTES the
  commit for caps 1..5 and no window against a candidate failing each check, and asserts the window only subtracts, held claims
  are untouched and no money or event row changes.
- **CI gate** `scripts/disaster-mode-invariant/` — SCANS the source: the module is used only where allowed, never under the
  audit / consent / contribution / reconciliation / RBAC / validity / middleware / scripts roots or a workflow `if:`, reads no
  env / config / flag switch, imports no money module. Its README states what it cannot see.

## Cross-links

- `docs/degradation-policy/surface-inventory.md` — "Disaster-window surfaces".
- `docs/knowledge-transfer/on-call-playbook.md` — the claim-burst escalation trigger.
- `docs/backup-engineer/scope-of-work.md` — row 13.
