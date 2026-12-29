# Field-worker patterns — the system notices, an officer decides

**Story 13.6 · Decisions `2026-12-24-628` (author-commit), `2026-12-24-630` and `-631` (Trustee Panel) · PRD FR-86 (as annotated)**

> ⛔ **This file describes. It does not govern.** The decisions above govern; where this file and they differ, they win and this file is
> wrong. Where this file and the code differ, read both as evidence and fix the one that is lying.

---

## The one rule

> **A pattern is not a finding. Nothing happens to the worker or to anyone's credit unless an officer acts.**
> — the help line on every pattern screen

The system looks, once an hour, at how each field worker's 6-digit code is being used. When the numbers cross a threshold it **shows an
officer a pattern to check**: the numbers that tripped it, and nothing else. The officer looks and **records what they found**. Any
consequence for the worker is one of the acts that already exist — **Suspend** (`under_review`) or **End** — taken separately, by a named
officer, with the existing undo and appeal behind it.

## What the system notices (and why these two)

| Pattern (internal `kind`) | Screen words | Opened when | Default thresholds (env) |
|---|---|---|---|
| `many_signups` | "Many people used this worker's code in a short time" | the captures of the worker's code in the last *window* reach *count* | 20 in 24 hours — `FW_SIGNAL_MANY_SIGNUPS_COUNT`, `FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS` |
| `few_identity_checked` | "Few of the people who used this worker's code have had their identity checked" | of the people who typed the code between *lookback* and *age* days ago, at least *min* are counted and fewer than *percent* % have their identity checked | ≥ 20 people, 30–90 days ago, < 25 % — `FW_SIGNAL_FEW_CHECKED_MIN`, `FW_SIGNAL_FEW_CHECKED_AGE_DAYS`, `FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS`, `FW_SIGNAL_FEW_CHECKED_PERCENT` |

The cron is `FIELD_WORKER_SIGNAL_SWEEP_CRON` (default `'41 * * * *'`, Asia/Kolkata). The values are read **once** at jobs start-up; a
**bad value stops this one sweep only** (it is unscheduled, one error is logged, every other job runs) — QE14 A, a named departure from the
jobs process's throw-on-bad-cron rule. Each opened pattern **snapshots** the thresholds in force, so a later change rewrites nothing.

Both patterns are built from data officers already see (the 13.3b / 13.4 definitions — one meaning of "used the code", "identity checked"
and "erased before Submit"), counted **per Pariwar** and per worker by the code the worker held when it was typed.

- **Swept workers:** `active`, and `suspended` with reason `under_review` (the code is still accepted and its credit held while they are
  looked at). ⛔ `pending_kyc`, ⛔ another suspension, ⛔ `terminated`.
- **No re-flag loop:** while a pattern of a kind is open for a worker, no second one opens; after it is reviewed, only what happens
  *after* the review counts. A quiet hour writes nothing — not a row, not an audit line.
- **An open pattern stays open** when the worker is later suspended or ended; only an officer's review closes it.

### The cost of `few_identity_checked`, stated

Its denominator is **everyone who typed the code** in the age band — including people who gave up before their identity was checked. A
worker whose prospects often give up looks, by the numbers, like a worker bringing in names that are not real. That is exactly why it is
only a pattern: an officer who knows the area decides.

## What the system never does (the invariants)

| | Never | How it is held |
|---|---|---|
| **I1** | A pattern, or a review of one, acts — ⛔ suspends, ends, slows a code, changes credit, or writes a worker row or event | A source fence (`apps/api/tests/unit/field-worker-signals-fence.test.ts`) fails the sweep, the two signal modules and the signal handlers if they name any export of `field-worker/commands.ts` or write `events_log` / `field_workers`; a live test proves a sweep leaves the worker row and stream byte-identical |
| **I2** | Anything that decides credit, eligibility or attribution reads a pattern | The same fence pins the EXACT list of files that may name the pattern store |
| **I3** | A recommendation — ⛔ a severity, score, risk, rank or suggested action; ⛔ advice in the copy | Contract tests freeze the wire keys against a forbidden-key pattern; the queue is ordered by when a pattern was noticed only; the review form pre-selects no outcome; a copy test walks every pattern string |
| **I4** | A pattern crosses Pariwars | API reads run under row-level security; the sweep (on the jobs login, which bypasses RLS) binds the Pariwar in every statement, and a composite foreign key refuses another Pariwar's worker |
| **I5** | A member is named | A pattern holds integers and instants. An officer who needs the people opens the existing "Members brought in" page, under its own permission and audit |
| **I6** | A finding is edited, re-opened or deleted | A database trigger allows `open → reviewed` once, then freezes the row (the eight-year note removal, row `13-1e`, will replace it to allow that one write) |

## Who decides

| Act | Who | Key |
|---|---|---|
| See the queue, the open count, a worker's patterns | The District Admin of the worker's **current** district (naming that district), the Pariwar Admin | `field_worker.read_signals` |
| Record what was found | The same | `field_worker.review_signal` |
| Suspend or End a worker | Unchanged — the existing acts and holders (`-454` Q7 A) | `field_worker.suspend`, `field_worker.terminate` |

The holders were confirmed by the Trustee Panel (`-630` Q4 A). A District Admin reads the queue **one named district at a time**; the
nav shows the whole-Pariwar open count only to a reader the server lets see it.

**What an officer records:** "There is a reason" (optionally: a school or campus, a crowded area, people sharing a phone, something
else), "Partly explained", or "The concern is confirmed"; and a **required note** (1–500 characters), stored **encrypted**, read back only
inside an audited read. The note is the field-worker module's first free text — a named departure (QE13 A).

## The two ending reasons, and coming back

This story also added two reasons an officer may give for **ending** a worker — **"Conduct"** and **"Fraud confirmed"** (labels approved,
`-630` Q6 A; the officer's own judgement after looking, as for every ending reason). They are endings like any other: undone by a Pariwar
Admin if made by mistake, appealable, and shown — with their date — on the returning-number line in the same Pariwar (`-630` Q1 A, Q3 A).

> **"If you were ended for conduct or for confirmed fraud in any Pariwar, no Pariwar of the Trust can take you on again as a field worker
> unless the Trustee Panel decides it. If your ending was a mistake or your appeal is allowed, you are restored — that is not coming back."**
> — the Panel's rule (`-630` Q2 B, `-631`)

So registering or approving that person's number, in **any** Pariwar, answers *"This person cannot be taken on as a field worker without a
decision of the Trustee Panel."* — with nothing about the reason, the date or the other Pariwar. There is **no override** in the system
yet; it is built if the Panel ever decides to take such a person back (`13.6-D2`). A return on a different number is not caught (row
`13-1h`).

When an officer **suspends** a worker (any reason), the screen reminds them: *"Tell the worker."* (`-630` Q5 (c) D).

## What is not built, and why

| Not built | Why | Where it went |
|---|---|---|
| A same-network (IP) or same-phone (device) pattern | A request's IP is supplied by the caller and proves nothing; IPs are kept only in 30-day platform logs, for operations (`-610`); a device id was collected to bind a phone at sign-in — either use would be a new purpose needing the Panel and counsel | Deferred `13.6-D1` (trigger: a ring the two patterns missed) |
| Slowing ("soft throttling") a code with an open pattern | The people a throttle hits first are the members on a school campus or in a crowded area — the case this protects; and the Panel's `-493` A says the code is accepted like any other | — (the epic's text is annotated, not followed) |
| A cap on one member trying many codes (3.15 D3) | A hit tells the prober only that a code is held, credits a stranger, and closes that account to further tries; each extra account needs its own phone through OTP | Ruled out, recorded on 3.15 D3 |
| A pattern on the joining fee | The fee is optional (3.17); "not paid within 30 days" would flag every worker of a fee-optional Pariwar | — |
| Anything on money a worker earned or will earn after a confirmed finding | The Panel's — carried to Story 13.5 (KD1); 13.5 must not read patterns (I2) | KD1 |
| FR-53's "disable attribution from this worker" | It would act on credit (I1). The Panel ruled it is never built (`-722` Q5 A); the flag beside it, *"Cannot reach this person"*, is built and changes nothing (Story 13.6a) | — |
| A worker being told of an OPEN pattern | It is not a decision about them, is shown only to the officers who already manage them, and changes nothing they are owed (QE8 A); what a worker is told of a recorded finding was ruled (`-630` Q5 (b) A: not told) | — |

## Where it lives

| Part | Path |
|---|---|
| Table, guard, policies | `packages/domain/migrations/0246_field-worker-signals.sql`, `schema/field_worker_signals.ts`, `policies/field-worker-signals-rls.ts` |
| Detection (read-only) | `packages/domain/src/attribution-code/signals.ts` |
| The store (open, list, count, review) and the Pariwar source | `packages/domain/src/field-worker/signals.ts` |
| The hourly sweep | `apps/jobs/src/scheduler/field-worker-signal-sweep.ts` |
| Routes | `apps/api/src/modules/field-worker/signal-handlers.ts` (`GET …/field-workers/signals`, `…/signals/count`, `…/:fieldWorkerId/signals`, `POST …/:fieldWorkerId/signals/:signalId/review`) |
| Screens | `apps/admin/src/modules/field-workers/SignalsPage.tsx`, `WorkerSignals.tsx`, `SignalItem.tsx`, `SignalReviewForm.tsx` |
| The ending reasons and the return refusal | migrations `0244` / `0245`; `field-worker-auth.repo.ts` (`numberBarredByPanelReturnReason`), the register and approval handlers |

## The Panel's questions — state

| Question (the note of 2026-12-24) | Answer |
|---|---|
| Q1 — undo and appeal for conduct / fraud endings | A — as for every ending (`-630`) |
| Q2 — may such a worker come back | **B — only by a decision of the Panel**, in every Pariwar (`-630`, `-631`) |
| Q3 — the reason on the returning-number line | A — shown, as for every ending |
| Q4 — the two keys and their holders | A — confirmed |
| Q5 — who reads a recorded finding, and for how long; is the worker told of it; of a suspension | (a) A — the officers who manage the worker's current district and the Pariwar Admin, **for good**; the officer's note is to be removed 8 years after the worker is ended and the finding itself stays (**the removal is not built** — row `13-1e`, `deferred-work.md` 13.6-KD2; until then the note is kept); (b) A — not told; (c) **D — the officer who suspends tells them, reminded on screen** |
| Q6 — the two ending labels | A — approved |

Go-live is gated by two roster rows, and each row's dated lines say what is met. **Row 76** — the Panel's answers (recorded; the row's
(a) and (b)) and the sweep deployed under the jobs login with its database grants and the thresholds set in production (its (c)); its
`gate_name` holds both the two ending reasons and the patterns. **Row 50** — the terminate act's own legs, and, for `conduct` and
`fraud_confirmed`, Row 76's leg (a) as well. "Story 13.6 has landed" is not a leg of either row.
