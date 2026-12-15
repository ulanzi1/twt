---
baseline_commit: 8edd47c244618f612a7d30270c71700e462c323b
---

<!--
PINNED: `8edd47c2` = `origin/main` (`git fetch origin` 2026-12-15, at authoring — Story 6.40's owed annotations had just landed, PR #398).
Authored in its OWN worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/14-1-disaster-window`, branch
`story/14-1-disaster-window-trustee-declaration-alert-engine-throttling-config` (upstream UNSET — push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was ⛔ switched. `ListAgents` at authoring: no peer session.
Re-locate every code cite by FUNCTION, ⛔ by line number — line numbers rot.

§0 GATE (the routing template `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` applied FIRST):
· The AUTHOR's (BigDev answers at Task 0.2): where the throttle sits, how the monthly budget is counted, the two-signature mechanism,
  the window's shape, the CI gate, the admin surfaces, the event/audit vocabulary — DL1–DL11. Minting `disaster.declare` is a
  governance act but an AUTHOR-COMMIT one (precedent `-228`, `-421`) — ⛔ delegated under `-210` cl.2, so it needs its OWN entry.
· WHO declares and WHO ends is the PANEL's (PQ4): `-109` cl.8, read whole, attaches trustee authority *"to the **decision**, never to
  the **execution**"* — the Panel's authority *"exercised as a decision recorded ahead of the act rather than as a key held at the call
  site"*; the epic says "trustees"; `scope-of-work.md` row 13 says "trustee-declared"; `docs/degradation-policy/README.md` says ⛔
  individual trustee may declare **or lift** degraded posture unilaterally; `-421` put its own re-homing of a named actor to Pariwar
  Admins (Trustee-Lite) to the Panel as a NON-BLOCKING confirm. `-305` §1 (c) is a found fact about who holds `cycle.freeze` — it gives
  ⛔ authority over a NEW act. As built under DL7 ⭐ (b), ONLY `super_admin` accounts hold the key (two declare, one ends) — nobody at a
  Pariwar can until PQ4 is ruled; the two-signer and one-holder-end MECHANICS (DL4, DL6) are interims, ⛔ rulings.
· FOUND (no ruling needed — the record already says it): the Niyamavali states no time limit for opening a Pool (§4.1) and no fixed sum
  (§1.2); the fixed amount changes only on notice or a recorded emergency (§4.2, `-124`) — this story touches ⛔ neither. FR-98 ASKS for
  the window and the throttle; it is spec prose, ⛔ ratified, and RA-16 calls throttling claims "morally problematic" ⇒ whether a family
  may be held at all is PQ0.
· The PANEL's (WRITTEN at Task 0.5, ⛔ sent — BigDev sends): PQ0 WHETHER approved families may be held to later months at all; PQ1 IN
  WHAT ORDER held-back families get their collection; PQ2 WHAT a held-back family is told, and by whom; PQ3 whether there is a LONGEST
  time a family may be held; PQ4 WHO declares and WHO ends a window. All five decide what the Trust OWES a family or who acts for the
  trustees ⇒ ⛔ never a build default dressed as a ruling ([[feedback_told_line_must_not_carry_panel_choice]]).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the decision id, the item's phrase or the row
key. ⛔ Niyamavali text is quoted beyond a phrase — it is cited by section and paraphrased (private corpus, git-ignored copy at
`/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`, read 2026-12-15; DRAFT, ⛔ ratified — [[feedback_niyamavali_rulebook_not_spec]]).

NUMBERS — ⛔ claimed by this file. At the pin, read across every ref and worktree: decision top `2026-12-15-593` (next free `-594`);
migration top `0238_benefit-mechanism-v1-only` (next `0239`); roster highest Row 67 (next 68); `PERMISSION_CATALOG_VERSION` 70 (105
keys); events registry 121 entries (⛔ total-count pin — coverage is pinned per prefix); feature flags 8. The story uses placeholders
`<DEC>` `<MIG>` `<ROW>` `<CAT>` — READ LIVE at Task 0.1 and again before each commit.

LETTERS: G = found facts (G1–G22); DL = build decisions (DL1–DL11, ANSWERED by BigDev 2026-12-15 — all as recommended; verbatim in the Debug Log); PQ = Panel questions
(PQ0–PQ4); N = invariants (N1–N9); TR = traps (TR1–TR19); AC1–AC12.
-->

# Story 14.1: Trustees can declare a disaster window that paces how many families' collections open each month — without ever switching off a safeguard

Status: review

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** When many members die at once (a flood, an epidemic, a bus accident), FR-98 says the
> Trust must "never panic": rather than open dozens of collections in one month, the trustees declare a **disaster window** that sets
> **at most N claims a month** to be committed into a cycle; approved claims beyond N stay approved and are committed in a later
> month. The declaration needs **two different accounts holding `disaster.declare`** (one proposes, a second confirms — each with
> step-up; WHO those accounts must belong to is PQ4), is audited, emits
> `disaster.declared`, and shows as a banner across the admin app. The story's load-bearing promise is the **governance-throttling,
> ⛔ policy-suspension invariant**: the window can only **hold back** an otherwise-committable claim. It can ⛔ approve, ⛔ skip a check,
> ⛔ waive consent, ⛔ silence an audit line, ⛔ touch money or reconciliation, ⛔ switch off a CI gate. A new CI gate plus a live-DB
> property test prove what they cover, and the README states the philosophy.
> ⛔ Member-comms framing (Story 14.2). ⛔ Any change to the fixed per-Pool amount (FR-98: "not raised reactively"; the ratified
> emergency route `-124` is untouched). ⛔ Class C job pausing (architecture job classes: Class C includes audit integrity, so pausing
> it would breach must-not-suspend (a) — recorded, ⛔ built). ⛔ New family-facing copy (PQ2). ⛔ Holding families presented as ruled
> (PQ0). ⛔ Any order for held-back claims presented as ruled (PQ1). ⛔ A maximum hold (PQ3). ⛔ Who declares presented as ruled (PQ4).

**What already ships and this story REUSES — rebuild none of it:**

- **The one spawn point** — `claim.commitCycleFreeze` (`packages/domain/src/claim/state-trustee-decision-persist.ts`), called only by
  `postCommit` in `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`. Every pool and every alert follows from the claims it
  commits (one pool per committed claim, Story 7.3; one alert per cycle, Story 8.1). ⭐ Throttling here **is** throttling the "alert
  engine" — there is no separate engine to configure (G3).
- **The declaration precedent** — Story 5.8 degraded mode: `packages/domain/src/degraded-mode/declarations.ts` (declare under
  `pg_advisory_xact_lock(hashtext(pariwarId))`, active computed from `effective_from` / `expires_at` / `revoked_at`, auto-revoke of
  the previous one), `apps/api/src/modules/degraded-mode/` (routes / handlers / composition, `withCompensatingAudit` lines
  `pariwar.degraded_mode.declared|revoked`), `packages/contracts/src/degraded-mode/`, admin `apps/admin/src/modules/degraded-mode/`
  (`DegradedModePage.tsx`, `DegradedModeBanner.tsx` — `role="alert"`, `aria-live="assertive"`).
- **The read-at-the-freeze-instant precedent** — `resolveCycleOpenTimeCritical` (`packages/domain/src/alert/project.ts`) reads
  `getActiveDegradedMode(db, pariwar, committed_at)` — the declaration as it stood **at the commit instant**, ⛔ "now" (replay).
- **Distinct signers enforced by the DB** — Story 6.14 `claim_r9_votes_one_live_per_voter_uq` (`schema/claim_r9_votes.ts`) and the
  appeal-panel votes (`schema/claim_appeal_panel_votes.ts`).
- **The CI-gate skeleton** — `scripts/<gate>/{README.md,lib.ts,lib.test.ts,check.ts}` + `<x>:test` / `<x>:check` in root
  `package.json` + a `ci.yml` job + `scripts/ci-local.sh`; the wiring pin `scripts/benefit-mechanism/ci-wiring.test.ts` (14.5) and
  `scripts/schema-diff/ci-wiring.test.ts` (14.4); the AST approach of `scripts/governance-boundary/lib.ts` (leg (b)).
- **Step-up** — `requireStepUp(deps, '<context>')` after the permission hook (cycle-freeze commit uses `'cycle_freeze_commit'`);
  architecture §2.2 lists *"disaster-window declaration (FR-98)"* among step-up actions.
- **IST month** — `deriveFreezeMonth(committedAt)` (`packages/domain/src/pool/spawn.ts`) — the one definition of "this month".

## Story

As a Trustee Panel responding to a mass-casualty event,
I want a disaster-window declaration surface and a monthly cap on how many approved claims are committed into a cycle, with the
explicit invariant that a disaster window is governance-throttling and ⛔ policy suspension,
so that the Trust can humanely pace its response without ever silently suspending audit, consent, validity, reconciliation or claim
governance.

## The rulings and records this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| PRD FR-98 | *"When a mass-casualty event hits, claims are stretched over months. Never panic. Per-pool amount is not raised reactively."* / *"A trustee can mark a disaster window; the alert engine throttles claim spawn (e.g., max N claims/month carried; remainder rolled forward)."* | Spec prose — ⛔ ratified |
| epics.md AR-66; architecture cross-cutting #19 | *"queue-rollover semantics; alert-engine throttling config; member-comms framing de-emphasizes urgency"* — "queue rollover" is defined ⛔ anywhere | Spec prose |
| PRD addendum RA-16 | rejected SC-10 because *"Forcing a target pool size requires throttling claims, which is morally problematic."* | Spec prose — in TENSION with FR-98; ⛔ ruling reconciles them ⇒ PQ0 leads with it |
| PRD addendum RA-14 | rejected *"rare-context member prioritization"* — *"Equal treatment … Fairness."* | Spec prose — bears on PQ1 |
| PRD FR-13 | *"N is determined at freeze and immutable thereafter for that cycle."* | Spec prose — the cap acts BEFORE the freeze; a frozen cycle is ⛔ touched |
| PRD SM-C4 | *"Do not raise the per-pool amount reactively when collection is below target."* | Spec prose — N7 |
| `2026-08-16-123` cl.2–5 | the emergency-amount attestor is *"an actor holding `pool.fixed_amount_emergency` at this Pariwar (key-as-credential)"*; *"submitter-distinctness is NOT part of the ruling"*; the ≥ 2 floor *"is NOT the Deed quorum"* | ⭐ Trustee-ratified — the nearest precedent for "≥ 2 trustees"; DL4 goes STRICTER (two authenticated signers), ⛔ looser |
| `2026-08-16-124` cl.8 | *"the emergency mechanism REMAINS and bypasses the 90-day notice"* | ⭐ Trustee-ratified — this story ⛔ touches the amount, ⛔ blocks this route |
| `2026-08-14-109` cl.8 | *"WHERE TRUSTEE AUTHORITY IS REQUIRED FOR SOME OTHER GOVERNANCE REASON: THE TRUSTEE DECIDES; AN AUTHORISED ADMINISTRATOR EXECUTES."* — *"Trustee authority attaches to the **decision**, never to the **execution**"*; the Panel's authority is *"exercised as a decision recorded ahead of the act rather than as a key held at the call site"* ; it continues *"⭐ **This ratifies the shape already shipped**, and generalises it: `pariwar_admin` (Trustee-Lite) executes, and the Panel's authority is exercised as a decision recorded ahead of the act…"*, and the clause requires it be *"enforced by a **permission grant and/or a caller precondition**, ⛔ never by a routing rule alone"* | ⭐ Trustee-ratified, ⚠ with the entry's own ATTESTATION CAVEAT (the consent sheet is not yet countersigned — *"no clause here may be cited as counter-signed until they are"*) — bears on PQ4: holding the key is the EXECUTION, ⛔ the decision |
| `2026-10-10-305` §1 (c) | the final vote (`cycle.freeze`) and R9 vote are cast by *"Pariwar Admins acting as Trustee-Lite"* | Author-commit (factual) — who holds `cycle.freeze` today; ⛔ authority over a new act (PQ4) |
| `2026-09-08-210` cl.2 | ⛔ delegated: *"anything touching `PERMISSION_CATALOG_VERSION`, a role, or a permission key"* | ⭐ Trustee-ratified — shows the key mint is OUTSIDE the enum delegation; it authorises nothing for a key |
| `2026-09-04-195` cl.2 | a key is *"⛔ not minted inside a build story. Minting moves `PERMISSION_CATALOG_VERSION`, which is a governance act"* … — in practice minted by BigDev author-commit (`-228` cl.1, `-421` QE6) | Author-commit — the instrument for Task 0.4 (analogy: `-195` is about one specific key) |
| `docs/degradation-policy/README.md` | *"≥2 trustees acting as a quorum declare degraded posture. No individual trustee may declare or lift degraded posture unilaterally."* | Author-committed framework, written for DEGRADED posture (⛔ disaster windows; its table's "≥2 trustees" is the re-sign column) — the nearest written policy on declaring AND lifting; an analogy for PQ4 |
| Niyamavali §4.1 / §1.2 / §5.3 / §5.4 R9(A) / §4.2 / §4.5 | Pool opened by the Board or its delegates on a verified event (no time limit stated); no fixed or minimum sum; trustee discretion; for deaths on one date, an ordering rule keyed to each member's contribution record; amount changes only on notice or recorded emergency; no shortfall framing | DRAFT rulebook — paraphrased; R9(A) is SEEDED today only as a route to an R9 vote (G20) — PQ1's evidence |
| Deed Cl. 10(a) / 19(b) | the Board *"may"* open a Pool; quorum one-half of Trustees or two, whichever is higher | DRAFT deed — DL4 ⛔ claims to be the Deed quorum (as `-123` cl.4–5) |
| `docs/degradation-policy/surface-inventory.md` (Disaster-window surfaces) | *"Cross-link from the disaster-window framework when authored."* | Owed to THIS story — AC10 |
| `docs/backup-engineer/scope-of-work.md` row 13; `docs/knowledge-transfer/on-call-playbook.md` | *"Member-mass-event posture is trustee-declared per Story 14.1; engineer-side activation is forbidden"*; *"trustee-class disaster declaration per Story 14.1"* | Routing notes left FOR this story (footgun #9) — N6, AC10 |

⛔ **No ruling covers** (grepped at the pin — E4 of the PQ notes carries the commands): whether an approved family may be held at all,
a cap on claims per cycle or month, any value of N, the meaning of "queue rollover", the order of held-back claims, how long a family
may wait, what a held-back family is told, who may declare or end a window, or how FR-98 sits beside RA-16.

## 📜 Policy meaning (AI-10-1)

**This story INTRODUCES a predicate that gates WHEN a family receives a benefit** — *"this approved claim is committed into this
month's cycle only while the month's disaster-window budget is not used up"* — a conjunct on the existing commit predicate. It changes
⛔ predicate on WHETHER anyone is eligible or HOW MUCH any member pays — ⚠ but it DOES change how much each opened collection gathers,
and so what a family RECEIVES (Niyamavali §1.2: the family receives what is actually collected; fewer collections a month ⇒ each one
larger).

What it MEANS to a member, in their terms — **PROPOSED, ⛔ ratified** (it carries PQ0, PQ1, PQ3 and PQ4 as OPEN; Task 0.2/0.5 amend it
to the answers): *"If many members die in a disaster, a set number of families' support collections may be opened each month instead
of all at once — whether that may happen, and who may decide it, is for the Trustee Panel. A family whose collection waits is still
approved; their claim can be looked at again exactly as it can be today; the order in which waiting families are served, and whether
there is a longest wait, are for the Trustee Panel to set. Nobody's eligibility and nothing about what members give changes — but each
collection that opens gathers from more members, so a family whose collection waits may receive a different amount than it would have
without the wait."*

**⚠ What the sentence deliberately does ⛔ promise:** that a waiting family's collection opens by any date — a maximum wait (⛔ built — trustees choose N and the window's length, and successive
windows can extend a hold; PQ3); the ORDER in which waiting families are served (PQ1); what a waiting family is told (PQ2). **⚠ And a
held claim stays reversible for longer:** `state_trustee_approved` is *"still reversible by R9"* (`claim/one-payment-per-death.ts`
header), and a correction return or the closure of a paid death can still reach it — a hold lengthens that exposure. The PQ notes say so. **⚠ And one effect the
Panel must see** (FR-14 / the 7.4 assignment: each member pays into exactly one pool per cycle, so pool size ≈ members ÷ pools): a
smaller N makes each opened collection **larger** and each held-back family's wait **longer** — the cap trades time for amount; it
does ⛔ lower what any member pays in a month.

**Checked against the Niyamavali** (git-ignored copy, read 2026-12-15): §4.1 (a Pool is opened on a verified event) — CONSISTENT
**by silence only**: it states no time limit, so it neither permits nor forbids a delay (PQ3 is where a limit would be set); §1.2 (no fixed sum promised) — CONSISTENT; §5.3 R5(D) (trustee discretion) — CONSISTENT; §4.2 (amount changes only on
notice or emergency) — ⛔ touched; §4.5 (no shortfall framing) — ⛔ touched (no copy); **§5.4 R9(A) (deaths on one date: an
ordering rule keyed to the contribution record) — SPEAKS TO ORDER for the SAME-DATE part of a disaster only (a flood or an epidemic
spreads deaths over many dates), and is built today ONLY as a route to an R9 vote (G20) ⇒ ⛔ decided here, routed as PQ1.** Result:
⛔ clause forbids a cap; one clause bears on the order and goes to the Panel; whether to hold at all is PQ0 (RA-16).

## ⭐ THE INVARIANTS

- **N1 — SUBTRACTIVE ONLY.** For the same database state, every claim a commit takes under an active window is in the COMMITTABLE set
  — every `state_trustee_approved` claim passing every re-check, evaluated as the no-window loop evaluates it (including the in-run
  one-payment-per-death rule, C1 of v1.1). (⚠ ⛔ "⊆ what the no-window commit takes": with > 500 candidates the two paths select
  different 500s — DL3/TR5.) A window can only HOLD a committable claim; it can never ADD one, never skip a re-check (state, R9 routing,
  correction, suspicion appeal, ground inspection, membership check, already-paid death), never change a claim's state.
- **N2 — NEVER ZERO.** `monthly_claim_cap ≥ 1` (DB CHECK). A cap of 0 stops every family — that is suspension, ⛔ throttling
  ("throttled, ⛔ stopped" — 14.2's AC (c)).
- **N3 — HELD CLAIMS STAY WHERE THEY ARE.** A held claim keeps `current_state = 'state_trustee_approved'`; ⛔ new claim state, ⛔ new
  claim event, ⛔ write to the claim. It is committed by a later commit in a later month (or the same month once a window ends).
- **N4 — TWO ACCOUNTS, PROVEN.** A window is active only after two DIFFERENT authenticated accounts holding `disaster.declare` at that
  Pariwar have each signed with step-up; distinctness is enforced by the DATABASE, ⛔ only by the handler. ⚠ The DB proves two account
  ids, ⛔ two humans (one person may hold a `pariwar_admin` and a `super_admin` account) — any text the Panel or a member reads says
  "two different accounts" (footgun #69 (b)).
- **N5 — READ AT THE INSTANT.** The commit ALWAYS takes the Pariwar `disaster.commit:` lock first (confirm and end take it too, so
  activation and a commit can never interleave; they stamp `activated_at` / `ended_at` with `clock_timestamp()` under it), then reads ONE value `at = clock_timestamp()` inside its tx — ⛔ an app clock, ⛔ the
  tx-start `now()` (a confirm that committed while the commit waited on the lock would be invisible to it) — reads the window at `at`,
  derives the IST month bounds from `at`, and WRITES `committed_at = at` explicitly (today the column takes its `defaultNow()`) (TR18). It RECORDS which window and which claims it held on the commit
  row — replay and audit never re-derive it from "now".
- **N6 — NO ENGINEER SWITCH.** ⛔ env var, ⛔ feature flag, ⛔ config file, ⛔ job, ⛔ CLI can activate, change or end a window; only the
  two-signer route (activate) or a `disaster.declare` holder (end) can (`scope-of-work.md` row 13: *"engineer-side activation is
  forbidden"*). ⚠ `super_admin` derives every key, so two super-admin accounts CAN activate a window through the route — if those are
  engineer accounts, that is the residual DL5 records as a cost (⛔ hidden).
- **N7 — NO MONEY.** The declaration carries ⛔ amount, and ⛔ disaster code path reads or writes `fixed_amount`, contributions,
  pool-bound payments, reconciliation or disbursement.
- **N8 — EVERY ACT AUDITED THE SAME.** Propose / confirm / withdraw / end each write a Story 1.10 chain line; a throttled commit writes
  the SAME `admin_cycle_freeze.committed` line it writes today, and every committed claim still gets `claim.approved`. ⚠ The audit
  `context` is HASHED only (`audit-sink.ts`: *"`audit_log_entries` has no context column"*) — the held set is READABLE only from the
  commit row's `held_claim_ids`; ⛔ claim the audit line carries it readably.
- **N9 — NO WINDOW ⇒ OUTCOME-IDENTICAL PATH.** With no active window the commit selects, locks, re-checks, orders and commits exactly
  as at the pin (regression-pinned); the only differences are one extra window read, three NULL columns on the commit row and the
  commit response's two new fields (`held_count: 0`, `disaster_window_id: null`), the pending GET's `disaster_throttle: null` (AC6), the
  always-taken Pariwar lock and `committed_at` written explicitly as `at` (N5 — its value moves by the lock wait only).

## Found facts (traced at `8edd47c2`, 2026-12-15)

- **G1** — A "cycle" is one `cycle_freeze_commits` row (`packages/domain/src/schema/cycle_freeze_commits.ts`: `commit_id`,
  `pariwar_id`, `actor_id`, `actor_display`, `committed_claim_ids uuid[]`, `trigger_delivered`, `committed_at`, `created_at`). There is ⛔
  `cycles` table and ⛔ monthly cycle object; several commits can fall in one IST month (`deriveFreezeMonth`).
- **G2** — `commitCycleFreeze` selects `current_state='state_trustee_approved'` minus the live `routed_to_r9` / `returned_for_correction`
  set, **`.orderBy(claims.claimCaseId)`** (UUID order — chosen for lock order, ⛔ fairness), `.limit(clampLimit(COMMIT_BATCH_CAP=500…))`;
  then per candidate: `acquireTrusteeLock` → re-read → SKIP-AND-KEEP on state change, R9, correction, pending suspicion appeal, incomplete
  ground inspection, failed membership check, already-committed payment for the death → else emit `claim.approved`, write the
  `phase='commit'` decision row, push to `committedClaimIds`; then insert the commit row. The request body is only `{commit_id}` — the
  trustee cannot choose a subset.
- **G3** — "Alert engine": one lifecycle alert per cycle (`packages/domain/src/alert/`, Story 8.1), opened after `cycle.frozen` by
  `apps/jobs/src/scheduler/cycle-open-alert.ts`; notification fan-out `apps/jobs/src/contribution-notify.ts` (8.8); deadline reminders
  `contribution-notify-triggers.ts`; close `close-cycle-alert.ts` (8.14). ⛔ "throttling config" exists anywhere (grep `throttl` hits only
  OTP, Lighthouse, the claim-handover throttles in `claims.routes.ts` and `announcement-channel-post.ts` — none a spawn throttle). ⇒ Spawn is throttled ONLY by what the commit takes.
- **G4** — An un-selected claim today simply stays `state_trustee_approved` and is picked up by the next manual commit — "rollover" already
  happens implicitly, with ⛔ ordering guarantee and ⛔ schedule (nothing but the API calls `commitCycleFreeze`).
- **G5** — ⛔ Pariwar-level lock around a commit today (per-claim advisory locks + `commit_id` idempotency only) ⇒ two concurrent commits
  could both read the same "already committed this month" count (TR3).
- **G6** — `acquireTrusteeLock` has 5 call sites; the SAME advisory key is also taken in `correction-chase.ts` and
  `suspicion-refusal-persist.ts`, and `takeClaimClosureKeys` takes several claims' keys in one tx. The commit loop's UUID order is part of
  that lock discipline — keep it (TR4).
- **G19** — The commit loop's one-payment-per-death skip (`readPaymentCommittedClaim`) has ⛔ in-run set: *"`current_state` is projected
  in THIS transaction, so a claim committed earlier in this run already reads `approved`"* — it is correct ONLY because each commit is
  written before the next candidate is re-checked (pinned by `tests/integration/claim/one-payment-per-death.spec.ts`, *"the legacy
  two-voted pair of ONE death ⇒ the LOWER id is committed IN THIS RUN, the other is then skipped and kept"*). ⇒ TR2.
- **G7** — Pool spawn refuses N outside [1, `MAX_CYCLE_SPAWN_POOLS`=500] (`pool/spawn.ts`, `pool/naming.ts`) — the cap's upper bound.
- **G8** — `claims` carries ⛔ approval timestamp; candidates are `claim_state_trustee_decisions.decided_at` or the `events_log` time of the
  approving event (several paths reach `state_trustee_approved`: `claim/state.ts`, `correction-closure.ts`). `claims.created_at` is the
  filing instant (plaintext). The date of death is Tier-1 ciphertext (`claim_death_certificate_reviews.accepted_date_ciphertext`; OCR is
  empty in v1 — [[project_ocr_v1_always_empty]]) — ordering by it means decrypting at commit (PQ1 option A's cost).
- **G9** — R9 voting enforces one live vote per voter by a partial UNIQUE index; the 7.5/10.13 emergency-amount panel and
  `TrusteeAttestableCorrectionRequest` only LIST attestors — *"ELIGIBILITY IS CAPABILITY, NEVER ASSENT … only the SUBMITTING actor is
  authenticated"* (`pool/fixed-amount-panel.ts` header). ⇒ DL4 copies R9, ⛔ 7.5.
- **G10** — Degraded mode (5.8) is ONE signer although `docs/degradation-policy/README.md` says *"≥2 trustees acting as a quorum declare
  degraded posture. No individual trustee may declare or lift degraded posture unilaterally."* — a policy-vs-built gap to ⛔ copy. The
  LIFT half bears on who may END a window (PQ4); DL6's one-holder end is an interim, ⛔ a reading that "lifting imposes nothing" (ending
  changes the size of every collection opened afterwards).
- **G11** — RBAC: `packages/domain/src/rbac/permissions.ts` `PERMISSION_CATALOG_VERSION = 70`, 105 `SEED_PERMISSION_KEYS`, key regex
  `^[a-z0-9_]+\.[a-z0-9_]+$`; holders in `rbac/roles.ts` (`defaultRoleBundles`; `super_admin` derives every key); pins in
  `packages/domain/tests/rbac/permissions.test.ts` (`toBe(70)`, `toHaveLength(105)`), `tests/rbac/roles.test.ts`,
  `apps/api/tests/unit/rbac-hook-authorizations.test.ts`. ⛔ `disaster.*` key exists.
- **G12** — Events: `packages/events/src/registry.ts` (121 entries at the pin, `{type, description, schema}`; schemas come in as
  NAMESPACES from the `@twt/domain` barrel — `import { alert, claim, … } from '@twt/domain'`; coverage is pinned per prefix, e.g.
  `packages/events/tests/module-registry-coverage.test.ts`, ⛔ by a total count); domain writers insert into `eventsLog` directly
  (`alert/project.ts`) — the domain must ⛔ import `@twt/events`. ⛔ `disaster.*` event exists.
- **G13** — Feature flags (`packages/domain/src/feature-flags/registry.ts`, 8, all off) must be mirrored in `governance_boundary.yaml`,
  whose permitted `kinds` are ONLY `member_flow`, `provider_selection`, `channel_routing` — a new kind *"is itself a bar expansion and
  needs the same attestation"*. ⇒ ⛔ flag kind fits a trustee declaration (DL7), and N6 forbids one anyway.
- **G14** — `governance_boundary.yaml` `prohibited` roots: `domain/src/audit`, `rbac`, `consent`, `packages/validity-service/src`,
  `contribution`, `scripts`, `pool`, `claim`, `apps/api/src/middleware`, `apps/api/src/audit`, `apps/api/src/plugins`, `modules/rbac`,
  `geo-tree` — ⚠ `packages/domain/src/reconciliation`
  is ⛔ a root. That gate is about FLAGS; it does ⛔ cover a declaration read (gate scope = semantics, [[feedback_gate_scope_semantic_coverage]]).
- **G15** — Gates already standing guard over the five areas: audit — governance-boundary (a), `access-wrapper-invariants` invariant 3
  (flags a DIRECT `audit.writeAuditEntry` call under its roots — it does ⛔ require `withCompensatingAudit`, so a green run proves only
  that no direct write exists; AC3's tests prove the wrapper is used); consent — governance-boundary (b), `partner-boundary-invariant`; validity —
  access-wrapper invariant 1, governance-boundary (c); reconciliation — `pool-bound-payment-invariant`, `sahyog-vivran-financial-truth`;
  adjudication — `claim-adjudication-human-actor-invariant` (every `claims.*.routes.ts` classified; coverage floor), `claim-state-invariant`.
- **G16** — Admin chrome = `apps/admin/src/routes/RootLayout.tsx` (`TopBar` + `<main><Outlet/></main>`); ⛔ global banner exists;
  `DegradedModeBanner` is mounted only on its page. `apps/admin/src/modules/banners/` (10.9) is MEMBER-facing — ⛔ reuse.
- **G17** — Audit has two paths: the Story 1.10 chain `audit.withCompensatingAudit` (`packages/domain/src/audit/compensating.ts`, used by
  degraded mode) and `emitAuthAudit` with the closed `AuthAuditEventType` union (`apps/api/src/audit/audit-sink.ts`; cycle-freeze uses it).
- **G18** — Codebase grep for `disaster|throttl|rollover|14\.1|14-1` outside `_bmad-output` (footgun #9): ⛔ code hit; doc hits only —
  `on-call-playbook.md` (*"trustee-class disaster declaration per Story 14.1 (disaster window + alert engine throttling)"*),
  `scope-of-work.md` row 13, `surface-inventory.md` (cross-link owed), `legal-counsel-engagement/review-scope-charter.md` (*"Disaster-
  handling slow-roll copy per FR-98"* — counsel reviews 14.2's COPY, ⛔ this story's mechanism). `deferred-work.md`: ⛔ item routed to
  14.1/14.2 (grep `disaster|14\.1|14-1|throttl|alert engine`, all hits unrelated).
- **G20** — Niyamavali R9(A) is ALREADY seeded, but only as a route to an R9 vote: `packages/domain/seed/niyamavali-v1-clauses.sql`
  clause `niy.special-death.r9-a` (`"on_pass":"route_r9_voting"`), listed in `R9_VOTING_CLAUSE_IDS` (`claim/r9-voting.ts`); PRD FR-43 routes multiple-deaths-same-date to the trustee
  voting workflow. Its input fact `claim.multiple_deaths_same_date` has ⛔ production producer (defined only in
  `packages/niyamavali-engine/src/special-death.ts`). The PRIORITY-by-record half is ⛔ built anywhere. And R9-routed claims are excluded
  from the commit (G2) ⇒ a same-date claim routed to R9 sits OUTSIDE the cap. ⇒ PQ1's evidence.
- **G21** — `apps/api/tests/integration/forced-pagination.spec.ts` fails any GET in the live swagger whose 200 response is an array or
  `{items:[…]}` without a bounded `limit`, unless the path is in its `NON_LIST_GET_ALLOWLIST`. Degraded mode has ⛔ list GET, so the
  "copy degraded mode" instruction gives no precedent for AC2's two list reads.
- **G22** — `openapi/v1.yaml` is COMMITTED and `ci.yml`'s contracts-check re-emits it and requires byte-identical output
  ([[project_openapi_yaml_anchor_renumbering]]). Cycle-freeze routes are ⛔ emitted at all (`emit-openapi.ts` names them only inside an
  aggregate description) ⇒ AC6's pending-response change has ⛔ OpenAPI leg; the new disaster-window routes do.

## Build decisions — ANSWERED (BigDev, 2026-12-15, Task 0.2: every DL as recommended, plus TR6 "lock them" — verbatim in the Debug Log; ⭐ = the option chosen)

- **DL1 — The throttle sits in the commit, and a held claim stays approved (⭐ CHOSEN).** `commitCycleFreeze` reads the active
  window and stops committing once the month's budget is reached; held claims are untouched (N3). **Basis (§0):** G2–G4 — the commit is
  the only spawn point and already "rolls over" what it does not take. *Not chosen:* (b) a new `held_by_disaster_window` claim state —
  touches the claim reducer, the `claim-state-invariant` gate and every reader, for no gain; (c) throttling at pool spawn or alert open —
  `claim.approved` is already emitted by then, so the family's record would say "committed" for a claim with no pool.
- **DL2 — The monthly budget (⭐ CHOSEN).** Per Pariwar, per IST month (`deriveFreezeMonth`'s definition, computed in SQL from the
  tx's `at` — N5, TR18): `remaining = max(0, monthly_claim_cap − Σ cardinality(committed_claim_ids))` over this Pariwar's commits in the
  same IST month whose `committed_at ≥ max(activated_at, effective_from)` of the window **or of any window it SUPERSEDED in an unbroken
  chain** (`end_reason='superseded'` links only — an `expired` or `ended_early` predecessor breaks the chain) — ⭐ a superseding window
  INHERITS the month's usage (cap 2, two committed, superseded to cap 3 ⇒ one more this month, ⛔ three; cap 5 with 4 used, superseded
  to cap 2 ⇒ `remaining = 0`, ⛔ −2). "Exhausted" is `remaining = 0` after the floor. Pinned by legs. Taken under
  `pg_advisory_xact_lock(hashtext('disaster.commit:' || pariwarId))` (own namespace), taken on EVERY commit (one cheap advisory lock on
  the no-window path — N9) and by the confirm / end of a window, in THIS order (TR19): take the lock → RE-READ the `commit_id` row
  (found ⇒ replay, exactly as today) → `at = clock_timestamp()` → read the window at `at` (none ⇒ the unchanged no-window path) →
  count `remaining` → Phase 1. `remaining` is computed BEFORE Phase 1's per-claim locks, or the race leg's mutant is equivalent.
  The commit row gains three NULLABLE columns: `disaster_window_id`, `disaster_budget_before` (int), `held_claim_ids` (uuid[]). **Basis:**
  G1, G5; a declaration never penalises commits made before it existed. *Not chosen:* (b) count the whole month including pre-window
  commits — a window declared on the 20th could open with a zero budget; (c) a rolling 30-day window — a second definition of "month".
- **DL3 — Two-phase commit on the window path (⭐ CHOSEN).** Phase 1: SELECT candidates in the **priority order** (DL3/PQ1),
  ≤ 500; acquire per-claim locks and run every re-check in **UUID order** (unchanged lock discipline, TR4), collecting the candidate
  set WITHOUT emitting. Phase 2: walk that set in priority order; **immediately before each commit, re-run the FULL re-check list**
  (the one shared function of AC6 — Phase 1's unlocked cross-claim reads, e.g. the suspicion-refusal and inherited-visit reads the code
  marks *"READ the other claim with ⛔ no lock"*, go stale across Phase 1), including `readPaymentCommittedClaim` (G19) — a claim that
  fails is skipped and kept and uses ⛔ budget; commit (emit `claim.approved`, write the decision row) until `remaining` is used; then
  run the re-checks (payment included) over the REMAINDER and record only those that still pass in `held_claim_ids` — a claim that
  fails there is a SKIP, ⛔ a hold (cap 1 with a two-voted pair of one death ⇒ `held_claim_ids` empty). The priority order is ONE pure,
  pinned function `orderClaimsForDisasterBudget` — built to PQ1's ⭐ option B (earliest filed first: `claims.created_at`, tie
  `claim_case_id`) **as an interim, ⛔ a ruling**, swapped in one place if the Panel rules otherwise. **Basis:** N1, N9, G6. *Not
  chosen:* (b) apply the cap inside today's loop in UUID order — "which family waits" would be decided by a random id; (c) lock in
  priority order — re-opens deadlock analysis across the 5 `acquireTrusteeLock` sites plus `correction-chase.ts` and
  `suspicion-refusal-persist.ts` (G6).
- **DL4 — Propose + confirm by a DIFFERENT account (⭐ CHOSEN; WHO may hold those accounts is PQ4).** `pariwar_disaster_window_signatures(window_id, signer_actor_id,
  signer_display, role ∈ {proposer, confirmer}, signed_at)` with UNIQUE `(window_id, signer_actor_id)` and UNIQUE `(window_id, role)`;
  the window activates in the confirm tx when the second distinct signature lands. Both actions are step-up-gated. The ≥ 2 floor is
  recorded as ⛔ the Deed quorum (`-123` cl.4–5). **Basis:** G9, N4. ⚠ **Cost:** admin step-up is ⛔ deliverable in production today
  (`apps/api/src/deps.ts`: `adminStepUpDelivery: createLogStepUpDelivery({ revealForDev: !isProd })` — the roster's R4 deferral), so
  ⛔ window can be proposed, confirmed or ended in production until R4 is discharged — and the same is already true of the cycle-freeze
  commit this story throttles. Row `<ROW>` carries it (DL7). *Not chosen:* (b) the 7.5 shape (submitter lists a co-attestor) —
  capability, ⛔ assent (G9); (c) a quorum of the whole Pariwar's admins — a Panel matter and unbuildable without a roster of trustees.
- **DL5 — One key, `disaster.declare` (⭐ CHOSEN).** Covers propose, confirm, withdraw (pending) and end (active); dimension
  `pariwar`; referenced by its key STRING — ⛔ a per-key TS constant (`permissions.ts` has none, and `roles.ts` forbids one for a
  `super_admin`-only key — its comment: ⛔ do not "complete the pair" by adding a const; one may be added only if DL7 (a) grants a role). Holders per DL7 as
  answered — under ⭐ (b) only `super_admin` (derived); under (a) also `pariwar_admin` acting as Trustee-Lite (PQ4 option A) — ⛔ a ruling.
  Catalog 70 → `<CAT>`, 105 → 106 keys. Minted by the Task 0.4 author-commit entry — authority: BigDev author-commit (precedent `-228`
  cl.1, `-421` QE6); `-210` cl.2 is cited ONLY to show a key is outside the enum delegation (it authorises nothing for a key); `-195`
  cl.2 is about ONE specific key — an analogy, ⛔ the rule. ⚠ **Cost:** `super_admin` derives the key, so two super-admin accounts can
  activate a window (N6's residual). *Not chosen:* (b) separate `disaster.declare` / `disaster.end` keys — no holder would differ
  under option A (PQ4 may make them differ; a split is then that ruling's follow-up); (c) `state_trustee` — holds no `pariwar` key
  (`-305`).
- **DL6 — The window's shape (⭐ CHOSEN).** Fields: `disaster_label` (free text 3–120, trimmed — ⛔ code branches on it, so ⛔ enum
  vocabulary to rule), `effective_from` (≥ now − 5 min, ≤ now + 30 days), `expected_duration_months` (1–12) ⇒ `expires_at =
  effective_from + months` (IST), `monthly_claim_cap` (1–500, N2, G7), `reason` (10–2000). Range rules are checked in the HANDLER
  (a domain error translated to 4xx by the module's OWN handler translator — AC2), ⛔ only in the Zod body — a Zod failure is a 400 raised before the permission/step-up hooks
  (footgun #67 (g)); the DB CHECKs are the backstop. ⭐ At most ONE PENDING and ONE ACTIVE window per Pariwar — **two** partial UNIQUEs
  (pending: `activated_at IS NULL AND withdrawn_at IS NULL AND ended_at IS NULL`; active: `activated_at IS NOT NULL AND ended_at IS
  NULL`), so a replacement can be proposed while a window is active. `ended_at` is an INSTANT read as time, exactly as degraded mode
  reads `revoked_at` (`degraded-mode/declarations.ts`: the superseded row gets `revokedAt: input.effectiveFrom`; the active read is
  `revoked_at IS NULL OR revoked_at > at`). Changing N or extending = a NEW window, two signers. The confirm tx, BEFORE it sets
  `activated_at` on the new one, computes the boundary `b = greatest(at, new.effective_from)` and closes EVERY activated row of the
  Pariwar still running at or after `b` (`activated_at IS NOT NULL AND (ended_at IS NULL OR ended_at > b)` — ⛔ only "the" row in the
  active index: a window already scheduled to end later, or activated but not yet started, is caught too): each gets `ended_at =
  least(b, its expires_at)` — `end_reason='superseded'` and `superseded_by_window_id` when `b < expires_at`, else `'expired'` (no
  chain, DL2). So a replacement dated 10 days ahead leaves the old cap in force for those 10 days (⛔ a gap with no cap), and a SECOND
  replacement dated earlier than the first re-closes both (⛔ two windows at any instant). **End on an edge row:** a row already
  scheduled to end (`ended_at > at`) ⇒ 409 (its end is set); an activated row not yet started ⇒ ended now (`ended_early`) — the
  window it was to replace keeps running to its own `ended_at`. **Expiry (answered with DL6):** expiry is read from `expires_at` at read time (as degraded
  mode) — ⛔ job, ⛔ event AT the instant of expiry (TR8). A window past `expires_at` whose `ended_at` is still NULL still occupies the
  ACTIVE partial unique, so the CONFIRM tx (or an END on it) closes it: `ended_at = expires_at`, `end_reason = 'expired'` (⛔
  `ended_early`), and emits `disaster.ended` (`end_reason: 'expired'`) then; an expired window ⛔ chains its usage into the next (DL2).
  ⚠ Event ARRIVAL ⛔ the instant: `disaster.ended` for `expired` arrives at the next confirm/end (possibly months later, or never), and
  for `superseded` arrives at confirm while the old window may run on to `b` — so its payload carries `ended_at`, and consumers (14.2)
  decide "active?" from `getActiveDisasterWindow(at)`, ⛔ from the event stream (README says so). **Ending early =
  ONE holder + reason — PQ4 option A's interim**, ⛔ a reading that lifting "imposes nothing": ending changes the size of every
  collection opened afterwards, and the degraded-mode framework (a different posture) forbids lifting unilaterally (G10). A pending proposal unconfirmed after 7
  days can no longer be confirmed; the next propose closes it in its own tx (`withdrawn_at`, `withdraw_reason='proposal_stale'`), and
  the proposer or any holder may withdraw it earlier. ⚠ The 12-month bound and the 7-day staleness are SAFETY bounds that force a fresh
  two-signer act; they ⛔ promise a family anything — a maximum HOLD is PQ3. *Not chosen:* (b) open-ended windows — a forgotten window
  would hold families indefinitely; (c) a closed `disaster_type` enum (the epic's word) — a vocabulary nobody has ruled, so the field is
  free-text `disaster_label`; (d) ending at confirm time regardless of the new `effective_from` — leaves an uncapped gap.
- **DL7 — How "merged" stays "⛔ live" (⭐ CHOSEN: (b)).** ⭐ (b) Mint the key but add it to ⛔ role bundle — only the derived
  `super_admin` holds it until PQ0–PQ4 are ruled; a later author-commit adds the holders the PQ4 ruling names. Roster Row `<ROW>` still
  gates the FIRST real declaration (PQ0–PQ4 ruled, the README runbook read by the Panel, R4 discharged — DL4's cost). Basis: the only
  MECHANICAL stop under (a) is R4 — the day any story makes admin step-up deliverable in production, a Pariwar Admin could declare a
  window that applies the interim order (PQ1) with no maximum hold (PQ3) and no ruling that families may be held at all (PQ0); `-591`
  ("THE LOCK STANDS UNTIL THEN") is an ANALOGY — in one ruling the Panel kept a mechanical lock until its own signed record; ⛔ a general
  preference. Cost: a second role change, its pin-test churn, and
  `super_admin` remains able to declare (N6's residual — two super-admin accounts). (a) Grant `pariwar_admin` now; Row `<ROW>` gates
  the first declaration. Cost: the guard is a roster row plus R4, ⛔ a mechanism of its own. ⛔ (c) a feature flag — G13 (no permitted
  kind) and N6. Merge ≠ go-live either way ([[project_not_in_production_merge_is_not_golive]]).
- **DL8 — Events and audit (⭐ CHOSEN).** Domain events on stream `window_id`: `disaster.declared` (on activation — payload
  `window_id`, `pariwar_id`, `disaster_label`, `effective_from`, `expires_at`, `monthly_claim_cap`, both signers' ids, `supersedes`) and
  `disaster.ended` (`end_reason ∈ {ended_early, superseded, expired}`, `ended_at`, `ended_by` — NULL for `expired`). Proposals and withdrawals are
  audit-only. Chain lines via `withCompensatingAudit`: `pariwar.disaster_window.proposed|confirmed|withdrawn|ended`; the refusal checks
  (distinct signer, stale proposal, one pending, range rules) run as PRE-CHECKS before the wrapper, or every refused act writes an intent
  line plus its `_rolled_back` line (`audit/compensating.ts` header; footgun #81 (d)). The commit keeps `admin_cycle_freeze.committed`
  unchanged in kind (its context is hashed — N8); the readable record is the commit row. An exhausted budget is a THROWN
  `DisasterBudgetExhaustedError` (exported from the domain `claim` namespace), mapped to 409 in `translateCycleFreezeError`
  (`claims.cycle-freeze.handlers.ts`) — the tx rolls back and the handler's existing catch writes `admin_cycle_freeze.rejected`, already
  in the closed `AuthAuditEventType` union (`apps/api/src/audit/audit-sink.ts`) ⇒ ⛔ union change. ⭐ `CycleFreezeCommitResponse`
  (`.strict()`) gains `held_count` and `disaster_window_id` (nullable); on a replay `held_count` is read from the row's `held_claim_ids`,
  ⛔ recomputed; and `CycleFreezePage.tsx` RENDERS `held_count` and the 409's plain reason, so the trustee who presses Commit is TOLD
  (AC9). *Not chosen:* (b) a `cycle.throttled` event — the commit row already holds it; (c) a RETURNED outcome — it commits the tx and
  needs a new audit-event type no Task adds.
- **DL9 — The CI gate (⭐ CHOSEN).** New `scripts/disaster-mode-invariant/` (README / lib / lib.test / check) + `ci-wiring.test.ts`
  (14.5 shape) — legs in AC8. Plus the live-DB property spec (AC7). *Not chosen:* (b) extend `governance-boundary` — it is a FLAG gate;
  bolting a declaration onto it blurs both (G14, [[feedback_gate_scope_semantic_coverage]]).
- **DL10 — Admin surfaces (⭐ CHOSEN).** (i) Page `/p/:pariwarId/disaster-window` (propose form, pending card with Confirm for a
  different signer / Withdraw, active card with End, history list). (ii) A CHROME banner in `RootLayout` for every Pariwar in the
  actor's scope with an active window (`GET /api/v1/admin/disaster-windows/active`, actor-scoped — enumeration rule in AC2; fetched
  only while a session is live, since `/login` is also a child of `RootLayout`). (iii) The cycle-freeze pending view
  shows the throttle: cap, committed this month, remaining, and WHICH approved claims the next commit would hold. *Not chosen:* (b)
  banner on the cycle-freeze page only — the AC says "admin chrome".
- **DL11 — Docs (⭐ CHOSEN).** `docs/disaster-window/README.md`: the philosophy (AC's last line, verbatim intent), the N's in plain
  words, the runbook (declare, confirm, end, what the cycle-freeze page shows), what is ⛔ changed; cross-link from
  `docs/degradation-policy/surface-inventory.md` (owed), `on-call-playbook.md`, `scope-of-work.md` row 13.

## Panel questions (NON-BLOCKING for the build and the merge; they gate roster Row `<ROW>` — the first real declaration)

Written at Task 0.5 from the template, one note per question (five notes), committed alone, status WRITTEN, ⛔ sent (BigDev sends).
Each follows the template order: plain question → THE ONE FACT (one fact, plain words, ⛔ clause ids) → options, an honest cost on
EVERY option → "Our reading … because …" → stakes → EVIDENCE last (clause ids, commands, code). ⭐ marks the author's PROPOSED reading,
⛔ a ruling.

- **PQ0 — In a disaster, may the trustees hold approved families' collections back to later months at all?**
  THE ONE FACT: holding families back makes them wait longer AND changes what each family receives, because each collection that does
  open gathers from more members. (EVIDENCE: the product plan asks for this throttle in a disaster, and elsewhere rejected an idea
  because throttling claims is "morally problematic".) A — never hold: every approved collection opens as today,
  each smaller in a mass event (*Cost:* many collections at once in the worst month; members asked to give to many pools together). B ⭐
  — a capped hold, as FR-98 asks (*Cost:* families wait; amounts shift; needs PQ1–PQ4 answered). C — a hold only with a stated longest
  wait (B plus PQ3's limit) (*Cost:* the limit can defeat the pacing in a large disaster). Our reading: B, because it is what FR-98
  describes and every safeguard stays on — but it is the Panel's to permit, ⛔ ours.
- **PQ1 — When the trustees cap how many families' collections open each month, which waiting family goes first?**
  THE ONE FACT: your rulebook's only ordering rule covers deaths on the SAME day, and nothing in the system applies it today. (EVIDENCE:
  it is built only as a reason to send a claim to a trustee vote, and even that cannot fire — nothing produces its input; most
  disasters, a flood or an epidemic, spread deaths over many days.) A — earliest death first; same-day deaths ordered by the rulebook's contribution-record rule. *Cost:* "record" needs a defined
  measure, and the death date is stored encrypted — read at every commit. B ⭐ — first filed, first served (the day the family's claim
  was filed). *Cost:* the same-day rule is ⛔ applied; a family that filed late (grief, paperwork) waits longer; and a claim filed
  EARLIER but approved AFTER a hold goes ahead of the held families — "first filed", ⛔ "first held". C — the order the trustees
  approved claims. *Cost:* a family's place depends on how fast staff worked. D — the trustees pick each month. *Cost:* discretion
  invites the appearance of favour; more screens; a family can be passed over month after month. Our reading: B, because it needs no
  decryption and no new measure, and no staff speed or discretion decides a family's place — the product plan rejected ranking members
  by circumstance for "equal treatment" (RA-14, EVIDENCE).
- **PQ2 — What is a family whose approved claim is being held to a later month told, and who tells them?**
  THE ONE FACT: Task 0.1 traces what the family's app, the claim-status endpoint and any SMS show TODAY for an approved claim that is
  not yet committed; the note leads with it — ⛔ written, and ⛔ recommended, before it is traced. Options are drafted from that fact,
  each naming WHO tells: e.g. A — nothing new; they see what they see today (*Cost:* a family may not know why nothing has opened); B —
  the app shows a plain message that the claim is approved and will open in turn, without a date (*Cost:* new copy, counsel review via
  14.2); C — the app shows the expected month (*Cost:* a date that may move); D — the Pariwar Admin calls each held family (*Cost:* staff
  time at the worst moment; no written record unless one is built). No option carries a ⭐ until the fact is traced. 14.1 builds ⛔ family copy
  whatever the answer; the ruling becomes a row for 14.2 or a follow-up.
- **PQ3 — Is there a longest time a family may be held before their collection must open?**
  THE ONE FACT: nothing in the rulebook, the deed or any ruling limits how long the Trust may take to open a collection, and a new
  window can follow the last — so a hold has ⛔ built-in end. A — no limit; the trustees judge each window (*Cost:* a family can wait
  many months with nothing to point to). B ⭐ — a stated longest hold (e.g. a number of months), after which a held claim is committed
  regardless of the cap (*Cost:* in a large disaster the cap is overridden and the pacing the window exists for is lost for those
  families). C — a longest hold that, when reached, needs a fresh Panel decision rather than automatic commit (*Cost:* one more act at
  the worst time). Our reading: B, because a family then has a date to point to and no further act is needed to keep the promise. 14.1
  builds ⛔ limit; a ruling for B or C becomes its own row.
- **PQ4 — Who may declare a disaster window, and who may end one early?**
  THE ONE FACT: your own ruling says trustee authority sits in the DECISION, recorded before the act, ⛔ in whoever holds the button
  (as built, only Super Admin accounts can declare — two of them — and one can end; nobody at a Pariwar can until you rule — EVIDENCE).
  A — two Pariwar Admins (Trustee-Lite) declare; one ends — what a later grant would add (*Cost:* no trustee decision is recorded before
  the act; one person can lift the pacing alone — the Trust's degraded-mode framework, written for a different posture, forbids exactly
  that there). B ⭐ — the Panel decides and records it; two Pariwar Admins then carry it out, and ending also takes two (*Cost:* a Panel
  sitting at the worst time; ending is slower; the recorded decision must be checked by the system before the act, ⛔ only by a roster
  row). C — the Panel decides; one Pariwar Admin executes both (*Cost:* the two-account check is lost). Our reading: B, because it is
  the shape you already ratified for trustee acts (decision recorded first, an administrator executes — EVIDENCE: the
  whole clause, incl. its "permission grant and/or a caller precondition"), and it keeps "two accounts" for both declaring and lifting. A ruling for A, B or C becomes its own row (a role grant; for B also a recorded-decision
  precondition and a two-signer end).
- **Every PQ note also states** (template "What is at stake"): successive windows can extend a hold indefinitely; a held claim stays
  reversible (R9, correction, paid-death closure) for as long as it is held; the time-for-amount trade in the Policy meaning note; and
  that "two different accounts" is what the database proves, ⛔ two different people.

## Acceptance Criteria

1. **AC1 — The declaration record (DL4, DL6, N2, N4).** Migration `<MIG>` creates `pariwar_disaster_windows` (`window_id` uuid PK,
   `pariwar_id`, `disaster_label`, `effective_from`, `expires_at`, `monthly_claim_cap` CHECK 1..500, `reason`, `proposed_at`,
   `activated_at` NULL, `withdrawn_at` NULL, `withdraw_reason` NULL CHECK in (`withdrawn`,`proposal_stale`), `ended_at` NULL (an
   INSTANT, read as time — DL6), `ended_by_actor_id` NULL, `end_reason` NULL CHECK in (`ended_early`,`superseded`,`expired`),
   `superseded_by_window_id` NULL, `created_at`) with RLS on `pariwar_id` (the `0050` degraded-mode POLICY shape), the TWO partial
   UNIQUEs of DL6 (one pending, one active per Pariwar; expiry read at read time — TR8), and `pariwar_disaster_window_signatures`
   (UNIQUE `(window_id, signer_actor_id)`, UNIQUE `(window_id, role)`, FK to the window, `signer_display` NOT NULL — the R5 snapshot,
   fail closed on a missing name). **Grants — ⛔ copy `0050`'s, which include DELETE:** windows `SELECT, INSERT, UPDATE` to `twt_app`;
   signatures `SELECT, INSERT` only (an app-role DELETE would undo N4's "proven by the DB"); `GRANT SELECT` on both to `twt_service`
   now, so 14.2's `apps/jobs` dispatcher (BYPASSRLS service login, `twt_service` grants only — footgun #76 (e)) can read them. The same
   migration adds the three NULLABLE `cycle_freeze_commits` columns and the BEFORE UPDATE guard that freezes them after insert (TR6,
   answered "Lock them" — its two legs live here). The domain
   module `packages/domain/src/disaster-window/` exports `proposeDisasterWindow`, `confirmDisasterWindow`, `withdrawDisasterWindow`,
   `endDisasterWindow`, `getActiveDisasterWindow(db, pariwarId, at)` (active ⇔ `activated_at ≤ at`, `effective_from ≤ at < expires_at`,
   `ended_at IS NULL OR ended_at > at`, not withdrawn). Legs: a second signature by the SAME actor (23505 on the named unique —
   SAVEPOINT, assert SQLSTATE + constraint name — [[project_domain_limit_clamp_and_savepoint_retry]]); cap 0 and 501 (23514); a confirm
   on a stale (> 7 days) proposal (refused); a second PENDING per Pariwar (23505 on the pending index); a supersede — propose while
   active, confirm ⇒ old `ended_at` = `greatest(now, new.effective_from)` + `superseded`, new active; ⭐ with the new `effective_from`
   10 days ahead, `getActiveDisasterWindow` at every probe instant (now, +5 d, the boundary, +11 d) returns EXACTLY ONE window — the old
   before the boundary, the new from it (proven RED by setting the old `ended_at = now()`); TWO successive future-dated supersedes, the
   second dated EARLIER than the first ⇒ exactly one window at every probe (proven RED by closing only the active-index row); an old
   window whose `expires_at` falls before the new `effective_from` ⇒ closed `expired` at its `expires_at`, ⛔ chained; END on a row
   scheduled to end ⇒ 409; a confirm whose order is swapped (activate
   before ending the old) fails with 23505 on the ACTIVE index — that is the index doing its job, so the leg asserts the SQLSTATE and
   constraint name, ⛔ "two active rows"; an expired-but-open active window closed by the next confirm (`end_reason='expired'`,
   `disaster.ended` emitted); a stale pending closed by the next propose. `getActiveDisasterWindow` binds `pariwar_id` EXPLICITLY in its
   WHERE (⛔ relying on RLS — jobs run BYPASSRLS, footgun #83 (b)); its cross-Pariwar leg runs AS SUPERUSER, ⛔ under `twt_app`.
2. **AC2 — Routes, RBAC, step-up (DL5).** `apps/api/src/modules/disaster-window/` (degraded-mode shape): `POST
   /api/v1/p/:pariwarId/admin/disaster-windows` (propose), `POST …/:windowId/confirm`, `POST …/:windowId/withdraw`, `POST
   …/:windowId/end`, `GET …/disaster-windows` (history — bounded `limit` query param, `.limit(clampLimit(…))` in the domain, G21), `GET
   /api/v1/admin/disaster-windows/active` (actor-scoped). Chain `[adminSession, scope, requirePermissionHook(deps, 'disaster.declare',
   { dimension: 'pariwar' }), requireStepUp(deps, 'disaster_window_declare')]` on propose/confirm/end/withdraw (step-up contexts are open
   strings). **The active read:** ⛔ `requireGlobalOrAnyPariwarPermission` (`apps/api/src/modules/rbac/index.ts`) — it takes ONE key,
   throws 403 and writes a denial audit line. Instead the handler loads the actor's grants with `loadGlobalActorGrants` (it already returns every grant row across Pariwars;
   ⛔ `loadActorGrants`, which throws without a scope tx), and
   - a GLOBAL holder of `disaster.declare` or `cycle.freeze` (incl. `super_admin`) gets every Pariwar's active windows;
   - a Pariwar holder gets those Pariwars only;
   - anyone else gets `[]`, with ⛔ denial audit line (it is fetched on EVERY admin page).
   The read is ONE domain query on `deps.serviceDb` (BYPASSRLS — the precedent for a rare cross-tenant read, `apps/api/src/context.ts`;
   it needs AC1's `twt_service` SELECT grant) returning ACTIVE rows only, with the Pariwar set bound EXPLICITLY in its WHERE (`pariwar_id
   = ANY($granted)` for a Pariwar holder; unrestricted only for a global holder) — ⛔ one scope tx per Pariwar (unbounded for a global
   holder). The response is bounded (a `limit` or a reasoned `NON_LIST_GET_ALLOWLIST` entry in `forced-pagination.spec.ts` — G21). Cross-Pariwar ids
   ⇒ 404 ⛔ 403. Refusals (distinct signer, stale proposal, one pending, range rules) are domain errors translated to 4xx/409 by the
   MODULE's own translator (the `translateCycleFreezeError` pattern) — ⛔ registered in `apps/api/src/middleware/error-mapping/`, a root
   AC8 (ii) forbids; every 401/403/404 leg sends a VALID body (Zod 400 runs first — footgun #67 (g)). Catalog `<CAT>`, 106 keys, the
   `toBe` / `toHaveLength` pins in `packages/domain/tests/rbac/permissions.test.ts` updated (`tests/rbac/roles.test.ts` pins only the
   bundle count, and `apps/api/tests/unit/rbac-hook-authorizations.test.ts` reads the version dynamically — re-run both, ⛔ pins); the new roots added to
   `access-wrapper-invariants` (TR12). Contracts `packages/contracts/src/disaster-window/` (`.strict()`, snake_case) + barrel; OpenAPI
   entries in `emit-openapi.ts` and the regenerated, committed `openapi/v1.yaml` (contracts-check requires byte-identical — G22).
3. **AC3 — Events and audit (DL8, N8).** `disaster.declared` / `disaster.ended` schemas in `packages/domain/src/disaster-window/events.ts`,
   exported as a `disasterWindow` namespace from the domain barrel and registered in `packages/events/src/registry.ts` (121 → 123 at the
   pin — read live) with a per-prefix registry-coverage test (`module-registry-coverage.test.ts` shape); emitted in the same tx as the
   state change. Four chain actions written via `withCompensatingAudit`, whose INTENT line commits first on its own pool: a failed write
   leaves ⛔ window row and exactly the intent line plus its `${action}_rolled_back` line (`audit/compensating.ts`) — assert that pair.
   The refusal checks run BEFORE the wrapper (DL8): a refused confirm writes ⛔ chain line — assert it.
4. **AC4 — The throttle at the commit (DL1–DL3, N3, N5).** `commitCycleFreeze` follows DL2's order exactly: the
   Pariwar advisory lock (every commit) → re-read the `commit_id` row (found ⇒ replay) → `at = clock_timestamp()` →
   `getActiveDisasterWindow(…, at)` (N5; none ⇒ the no-window path) → `remaining = max(0, …)` → DL3's two phases (Phase 2
   re-runs the FULL re-check list before each commit and over the remainder before recording a hold — G19, TR2) → write
   `disaster_window_id`, `disaster_budget_before`, `held_claim_ids` on the commit row. If `remaining = 0` and claims are committable,
   the commit THROWS `DisasterBudgetExhaustedError` (DL8): ⛔ `cycle_freeze_commits` row, ⛔ pool spawn, the handler maps it to 409
   with a plain reason and writes the existing `admin_cycle_freeze.rejected` line. (`remaining = 0` with ZERO committable claims behaves
   exactly as today's no-window empty commit.) Held claims are unchanged; the next commit in the next IST month takes the committable
   claims in priority order — held or new (under interim option B a claim filed earlier but approved later goes first — PQ1's cost).
   Live-DB legs:
   - cap 2 with 5 committable ⇒ 2 committed, 3 held, recorded;
   - a second commit the same month ⇒ 409, ⛔ row;
   - a supersede to cap 3 mid-month ⇒ exactly ONE more that month (DL2 inheritance);
   - a supersede to a LOWER cap (5 with 4 used → 2) ⇒ `remaining = 0` ⇒ 409, ⛔ an empty row holding every claim;
   - a legacy two-voted pair of ONE death in one windowed run with cap ≥ 2 ⇒ exactly one committed, the other skipped and ⛔ counted
     (proven RED by removing the Phase-2 payment re-check — G19); with cap 1 ⇒ one committed and `held_claim_ids` EMPTY (proven RED by dropping
     the remainder re-check);
   - the next month ⇒ next 2 in order;
   - window ended mid-month ⇒ all remaining committed;
   - **two concurrent commits** with DIFFERENT `commit_id`s on two connections ⇒ total committed ≤ cap (proven RED with the advisory
     lock removed — TR3; `remaining` computed before Phase 1, TR19, or the mutant is equivalent);
   - **two concurrent commits with the SAME `commit_id`** (a double-click) ⇒ one commit + one replay of it, ⛔ a 409;
   - a confirm that commits while a commit waits on the Pariwar lock ⇒ the commit applies the new window (TR18).
5. **AC5 — No window, no change (N9).** With no active window, a fixture of mixed candidates yields the identical committed set, order
   of emitted `claim.approved` events, decision rows and commit row (new columns NULL) as the pinned algorithm — a regression spec run
   against both paths; `packages/domain/tests/integration/claim/one-payment-per-death.spec.ts` stays green UNEDITED.
6. **AC6 — The cycle-freeze view shows the throttle (DL10 iii).** The pending GET response gains `disaster_throttle: null | {window_id,
   monthly_claim_cap, committed_this_month, remaining, would_hold_claim_ids}` (contracts + admin render; ⛔ OpenAPI leg — cycle-freeze is
   ⛔ emitted, G22). **The preview cannot be built from the voted bucket:** `cycle-freeze-read.ts` computes only `routedToR9` and
   `underCorrection`; `underCorrection` is ⛔ the commit's correction skip (it adds check-sends-back claims with no return row and drops
   resubmitted ones; the commit tests only a live return row); and the voted query has ⛔ `orderBy` and ⛔ `created_at`. ⇒ Extract the
   commit loop's per-claim re-checks into ONE shared, lock-free domain function (in `claim/`); `commitCycleFreeze` calls it under its
   locks, the preview calls it without locks over the voted claims (selecting `created_at`), then applies `orderClaimsForDisasterBudget`
   and the budget. ⚠ `would_hold` is a preview — labelled as such; the commit is the authority. Cost stated in the Debug Log: up to 500
   claims × ~5 reads on a GET, only while a window is active. ⚠ The response schema is `.strict()` — update every exact-shape
   pending-response user: the four admin tests and `packages/contracts/tests/approval-warnings-later-approvers.test.ts` (re-grep; name
   them in the Debug Log).
7. **AC7 — The subtractive property, live (N1, N2, N7).** A live-DB spec seeds candidates that each fail ONE re-check (state change, R9,
   correction, suspicion appeal, ground inspection, membership check, paid death) plus committable ones; for caps 1..k and with no
   window it asserts: committed(window) ⊆ the COMMITTABLE set (N1's form — ⛔ "⊆ committed(none)", which a legacy two-voted pair breaks:
   the no-window path commits the lower UUID, option B the earlier-filed); every failing candidate is skipped under every cap; each
   committed claim has exactly one `claim.approved` and one `phase='commit'` row; ⛔ held claim changed state, emitted, or got a decision
   row; ⛔ row in any money table changed (`pools.fixed_amount`, pool-bound payments, reconciliation) across the run; ⛔ `events_log` row
   UPDATEd or DELETEd (epic must-not-suspend (b), Story 1.3) and migration `<MIG>` touches ⛔ `events_log` or its triggers. The property
   is stated over ≤ 500 candidates (N1, TR5) and says so. Each assertion proven RED by a mutant (e.g. commit held claims; skip the
   membership re-check when a window is active).
8. **AC8 — The CI gate (DL9, N6, N7; the epic's prohibited (a)–(e)).** `scripts/disaster-mode-invariant/` with root scripts
   `disaster-mode:test` / `disaster-mode:check`. The scan is AST-based (the `scripts/governance-boundary/lib.ts` approach), comments
   EXCLUDED. "The module" means any of: a relative import path containing `disaster-window/`; the `disasterWindow` namespace taken
   from `@twt/domain`; a named import from `@twt/contracts` matching `/DisasterWindow/` (the `partner-boundary-invariant` README rule (c)
   shape — every non-domain package reaches the module through a barrel, so a path-only check sees nothing). Fails if:
   - **(i) reach** — a file outside this allowlist uses the module:
     - `packages/domain/src/disaster-window/**`, the domain barrel `packages/domain/src/index.ts`, `packages/domain/src/schema/**`;
     - `claim/state-trustee-decision-persist.ts`, `claim/cycle-freeze-read.ts` and the shared re-check file of AC6;
     - `packages/contracts/src/disaster-window/**`, the contracts barrel, `packages/contracts/src/claims/cycle-freeze.ts`,
       `packages/contracts/scripts/emit-openapi.ts`;
     - `apps/api/src/modules/disaster-window/**`, `apps/api/src/server.ts`,
       `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`;
     - `packages/events/src/registry.ts`;
     - `apps/admin/src/modules/disaster-window/**`, `apps/admin/src/modules/cycle-freeze/**`,
       `apps/admin/src/routes/DisasterWindowRoute.tsx`, `apps/admin/src/router.tsx`, `apps/admin/src/routes/RootLayout.tsx`,
       `apps/admin/src/api/client.ts`, `apps/admin/src/api/hooks.ts`;
     - test files.
     The README names 14.2's `apps/jobs` dispatcher as the expected extension, added BY 14.2 with its own review (footgun #25);
     `lib.test` plants an `apps/jobs` file importing the namespace as a positive control.
   - **(ii) prohibited roots** — a module use, an AST `Identifier`, or a string literal (incl. raw SQL) matching the UNANCHORED
     `/disaster[_-]?window/i` (so `pariwarDisasterWindows` and `pariwar_disaster_windows` are caught) appears under
     `packages/domain/src/{audit,consent,contribution,reconciliation,rbac,wa-opt-in,telegram-opt-in,terms-and-conditions,validity-cache}`,
     `packages/validity-service/src`, `apps/api/src/modules/{wa-opt-in,telegram-opt-in,terms,member-validity}`,
     `apps/api/src/middleware`, or `scripts/` (TypeScript files — the epic's prohibited (e), "a flag must never disable a CI gate",
     `governance_boundary.yaml`'s `scripts` root); and `/disaster/i` in any `if:` line of `.github/workflows/` (a text scan). EXACTLY
     two exemptions, each pinned in `lib.test`: the gate's own `scripts/disaster-mode-invariant/**`, and
     `scripts/access-wrapper-invariants/check.ts` (TR12's roots list names the module PATH as data — ⛔ a use). The script names
     `disaster-mode:test` / `disaster-mode:check` and the `ci-local.sh` shell line do not match, and the job's `if:`-free STEP is
     pinned by `ci-wiring.test.ts`.
   - **(iii) no switch** — inside `packages/domain/src/disaster-window/**` and `apps/api/src/modules/disaster-window/**`: ⛔
     `process.env`, ⛔ `deps.config` / `AppDeps['config']` member access, ⛔ import of the `featureFlags` namespace or a `config.js`
     module (N6).
   - **(iv) no money** — inside `disaster-window/**` and the window path's helpers: ⛔ import from `pool/fixed-amount*`,
     `contribution/**`, `reconciliation/**` or the pool-bound-payment modules. The IST month is computed in SQL from `at` (N5), so the
     window path needs ⛔ import of `pool/spawn.js`; a test pins the SQL month to `deriveFreezeMonth` (TR18). The leg is NOT transitive,
     and the README says so.
   Before writing the gate, RUN each leg's matcher over the tree at the pin and write the expected hits (zero) in the Debug Log (footgun
   #67 (b)). `lib.test.ts` plants a positive control per leg and every leg is proven RED; `ci-wiring.test.ts` pins the job (STEP block,
   ⛔ `if:` / `continue-on-error`, the two script names in `package.json` and `ci-local.sh`). ⚠ Wording: the README and the closure say
   what the gate SCANS and what the AC7 spec EXECUTES — ⛔ "cannot be disabled" (14.4 CR-14.4-2).
9. **AC9 — Admin surfaces (DL10, DL8).** Page + client/hooks per the degraded-mode pattern; the route in `router.tsx` AND the nav
   link in `RootLayout.tsx`'s `TopBar` (a page in the router alone has no way in — footgun #69 (g)). Under DL7 ⭐ (b) the link is GATED
   on `nationalGrants.includes('disaster.declare')`, as `RootLayout.tsx` already gates links for `super_admin`-only keys; under (a) it is
   UNGATED inside a Pariwar context (the session carries only `nationalGrants` — a Pariwar grant is ⛔ in it, so a grant check would hide
   it from every Pariwar holder; the server's 403 is the gate); the confirm button hidden for the proposer (server refuses anyway); a chrome banner component
   (`role="status"` — polite; assertive `role="alert"` is for degraded infrastructure, and a declared window is not an emergency of the
   UI) mounted once in `RootLayout`, listing Pariwar, cap, and expiry, whose query is `enabled` only while a session is live (`/login` is a
   child of `RootLayout`); `CycleFreezePage.tsx` renders `held_count` after a commit and the 409's plain reason when the budget is used
   up, and its typed fixtures in `cycle-freeze-page.test.tsx` gain the new response fields; copy passes `microcopy.yaml` (⛔
   "receipt"/"report"/"invoice" in copy, test ids or comments — [[project_microcopy_gate_scans_admin_code]]); Vitest + Testing Library
   legs for propose → pending → confirm (different user) → active banner → end, banner absent on `/login`, and the held-count and 409
   renders.
10. **AC10 — The philosophy and runbook (DL11).** `docs/disaster-window/README.md` exists with: *"TWT's institutional safeguards persist
    under operational stress; disaster mode adjusts pacing and framing, never the foundations"*; N1–N9 in plain words; the runbook; what
    the window does ⛔ do (amount, comms — 14.2, Class C jobs, family copy — PQ2); the open Panel questions PQ0–PQ4 by name; the three
    cross-links are added.
11. **AC11 — Governance records (Task 0).** Decision `<DEC>` (author-commit: DL1–DL11 as answered, the key minted, the Policy meaning
    sentence as PROPOSED, supersedes ⛔ ratified text, PQ0–PQ4 named as open) committed ALONE first; PQ0–PQ4 notes WRITTEN, ⛔ sent;
    roster Row `<ROW>` (first real declaration waits on PQ0–PQ4 ruled, the README read by the Panel, R4 — admin step-up deliverable in
    production — and, under DL7 (b), the holders the PQ4 ruling names added by author-commit); ledger line + row flip.
12. **AC12 — Green on a fresh database.** `ci:local` on a FRESH container (⛔ :5432 — [[project_prepush_hook_inherits_5432]]) all jobs
    green, the new gate included; mutants recorded in the Debug Log (the shape of
    `_bmad-output/research/fr-100-benefit-mechanism-tag-verification-evidence/scripts/run_code_mutants.py`, 14.5's).

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST, ⛔ code** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; confirm `8edd47c2` is an ancestor of HEAD — if `origin/main` moved, rebase (backup branch first);
        `git diff --name-only 8edd47c2 origin/main -- apps packages scripts docs openapi` — re-derive G1–G22 for any path named here;
        read every new decision (`git log 8edd47c2..origin/main -- .decision-log.md`) ([[feedback_check_later_rulings_before_calling_unruled]]);
        re-check `apps/api/src/deps.ts` `adminStepUpDelivery` (R4 may have been discharged — DL4, DL7). READ LIVE `<DEC>` `<MIG>`
        `<ROW>` `<CAT>` and the events-registry count across every ref and worktree. **Trace for PQ2:** what the family's app, the
        claim-status endpoint and any SMS show for a claim in `state_trustee_approved` that is not yet committed — paste the paths and
        copy keys. `ListAgents` + `git worktree list` + `git branch --show-current` before every commit
        ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 ⭐ **STOP — HUMAN.** DONE 2026-12-15 (answers in the Debug Log; story amended to them, v1.3). Put DL1–DL11 to BigDev (each answerable alone). Record the answers VERBATIM in the Debug Log, then AMEND
        the N's, ACs, the Policy meaning sentence and these Tasks to the answers as given — a PROPOSED default left standing in an AC
        gets built ([[feedback_spec_edits_must_propagate_to_tasks]]). Do not infer an answer, and do not "take as recommended" one
        BigDev did not give. Re-rank any DL a later finding changes ([[feedback_re_rank_options_after_validate_findings]]).
  - [x] 0.3 Re-run the §0 gate on anything new from 0.1/0.2 — a mixed question is two questions.
  - [x] 0.4 Decision `<DEC>` — AUTHOR-COMMIT (BigDev), next free number READ LIVE: DL1–DL11 as answered; `disaster.declare` minted
        (catalog `<CAT>`) on BigDev's author-commit authority (precedent `-228` cl.1, `-421` QE6; `-210` cl.2 cited only to show a key
        is outside the enum delegation; `-195` cl.2 as an analogy only); the Policy meaning sentence as PROPOSED; supersedes ⛔ ratified
        text; PQ0–PQ4 named as open; the interims (option B order; DL7 (b)'s super_admin-only holders; the two-signer / one-holder-end
        mechanics) named as interims.
        Stage in the scratchpad, insert above the newest `^### Decision ` (anchor on a line start — the preamble quotes the heading),
        verify additive-only, commit ALONE ([[project_decision_log_writes_user_inserted]] — stage, try, verify; ask once on a refusal).
  - [x] 0.5 PQ0–PQ4 — five routing notes from the template (`trustee-panel-routing-note-2026-12-NN-14-1-may-families-be-held.md`,
        `…-14-1-held-family-order.md`, `…-14-1-held-family-told.md`, `…-14-1-longest-hold.md`, `…-14-1-who-declares.md`), in the
        template's order (plain question → ONE FACT → options with costs → "Our reading … because …" → stakes → trust → plain English →
        EVIDENCE last, E4 commands RUN before commit). Show BigDev the Hindi gloss of any member-facing sentence first
        ([[user_bigdev_reads_hindi_member_copy]]). Committed alone, WRITTEN, ⛔ sent.
  - [x] 0.6 Records: `grep -n -i "disaster\|14\.1\|14-1\|throttl" _bmad-output/implementation-artifacts/deferred-work.md` (paste the
        command and its hits — footgun #60 (a)); roster Row `<ROW>` (DL7, AC11); ledger line + row `ready-for-dev → in-progress`
        ([[project_sprint_status_safe_prepend]] — read first, size guard, `yaml.safe_load`, row count).
- [x] **Task 1 — Schema + domain (AC1)**
  - [x] 1.1 Migration `<MIG>` (both tables, RLS, CHECKs incl. `end_reason` `expired`, partial uniques, AC1's GRANTS incl. `twt_service`
        SELECT; the three NULLABLE `cycle_freeze_commits` columns and their BEFORE UPDATE guard trigger — TR6); journal entry; Drizzle schema files under
        `packages/domain/src/schema/` + the schema barrel.
  - [x] 1.2 `packages/domain/src/disaster-window/` — `persist.ts` (propose/confirm/withdraw/end under
        `pg_advisory_xact_lock(hashtext('disaster.window:' || pariwarId))`, confirm and end ALSO taking the `disaster.commit:` lock after
        it — N5; supersede closing every running row at `b` and expired-close in the confirm tx — DL6), `active.ts` (`getActiveDisasterWindow`, `ended_at` read as time;
        the actor-scoped active read of AC2), `events.ts`, `errors.ts`, `index.ts`; exported as `disasterWindow` from the domain barrel.
  - [x] 1.3 Unit + live-DB tests incl. AC1's legs (future-dated supersede probes; swapped-order 23505 on the active index; cross-Pariwar
        AS SUPERUSER); RLS/FK/partial-unique/GRANT policy-regression spec (6.14 shape).
- [x] **Task 2 — Permission key (AC2)** — append `disaster.declare` (key string, ⛔ a per-key constant — DL5) with its header paragraph to `permissions.ts`;
      bump `PERMISSION_CATALOG_VERSION`; holders in `roles.ts` per DL7 as answered (⭐ (b): ⛔ role bundle — `super_admin` derives it);
      update the `toBe` / `toHaveLength` pins in `permissions.test.ts` and re-run `roles.test.ts` and `rbac-hook-authorizations.test.ts`.
- [x] **Task 3 — Events + audit (AC3)** — registry entries + per-prefix coverage test; chain actions with pre-checks before the wrapper;
      tx-atomicity legs; refused-confirm-writes-no-line leg.
- [x] **Task 4 — The throttle (AC4, AC5)**
  - [x] 4.1 `orderClaimsForDisasterBudget` (pure, pinned vector test, doc-comment naming PQ1 as OPEN and the interim choice).
  - [x] 4.2 Extract the per-claim re-checks into ONE shared lock-free function (AC6) — the no-window loop calls it with behaviour
        unchanged. Window path in `commitCycleFreeze` in DL2's exact order (lock → `commit_id` re-read → window + `remaining` at `at`)
        and DL3's two phases (full re-check before each commit and over the remainder — G19); the no-window path's outcome unchanged;
        `one-payment-per-death.spec.ts` stays green unedited.
  - [x] 4.3 `DisasterBudgetExhaustedError` (thrown) → `translateCycleFreezeError` maps it to 409 with a plain reason; the existing catch
        writes `admin_cycle_freeze.rejected`; ⛔ trigger fired, ⛔ commit row; a retry with the same `commit_id` after the month turns is
        a normal commit (idempotency is on the ROW, and none was written). `CycleFreezeCommitResponse` (`.strict()`) gains `held_count`
        / `disaster_window_id` (DL8; replay reads `held_count` from the row); update `apps/api/tests/integration/claims/cycle-freeze.spec.ts`'s
        exact-shape commit assertions.
  - [x] 4.4 AC4 live legs incl. the different-id race, the same-id race, the lower-cap supersede and the cap-1 pair; AC5 regression spec.
- [x] **Task 5 — Cycle-freeze preview (AC6)** — `cycle-freeze-read.ts` calls the shared re-check function (selecting `created_at`) +
      `orderClaimsForDisasterBudget`; contracts (`.strict()` pending response) + the exact-shape users; admin render. ⛔ OpenAPI (G22).
- [x] **Task 6 — Subtractive property spec (AC7)** with mutants.
- [x] **Task 7 — CI gate (AC8)** — run each leg's matcher at the pin first (expected hits in the Debug Log); `scripts/disaster-mode-invariant/`,
      root scripts `disaster-mode:test` / `disaster-mode:check`, `ci.yml` job, `ci-local.sh`, `ci-wiring.test.ts`; every leg's positive
      control (incl. the `apps/jobs` one) and mutant.
- [x] **Task 8 — API module (AC2)** — routes/handlers/composition registered in `server.ts`, with the module's own error translator;
      contracts `packages/contracts/src/disaster-window/` + barrel; `emit-openapi.ts` entries, then `pnpm contracts:emit-openapi` and commit the regenerated `openapi/v1.yaml` (compare with anchors resolved —
      [[project_openapi_yaml_anchor_renumbering]]); the history GET's bounded `limit` and the active read's bound / allowlist entry in
      `forced-pagination.spec.ts` (G21); route tests (404 cross-Pariwar, step-up, distinct signer 409, stale 409, withdraw/end, the
      active read for a global holder / a Pariwar holder / neither ⇒ `[]` with ⛔ denial audit line; VALID bodies on 401/403/404 legs);
      the new module is OUTSIDE `claim-adjudication-human-actor-invariant` (explicit per-file list — TR11) and is ADDED to
      `access-wrapper-invariants` as its own roots constant in `check.ts` (TR12).
- [x] **Task 9 — Admin (AC9)** — page, route, client/hooks, TopBar link, chrome banner (session-gated query), `CycleFreezePage.tsx`
      held-count + 409 render and `cycle-freeze-page.test.tsx` fixtures, tests, microcopy.
- [x] **Task 10 — Docs (AC10)** — README + three cross-links.
- [x] **Task 11 — Close (AC12)** — `ci:local` on a fresh container; mutants recorded; story Status `review`; ledger line; File List.

### Review Findings

_(none yet)_

## Dev Notes

### Traps

- **TR1 — The cap goes AFTER every re-check, never before.** Counting budget at the SELECT `.limit()` lets a claim that fails a re-check
  consume a place — and tempts a "fast path" that skips re-checks. Phase 1 re-checks ALL; Phase 2 caps.
- **TR2 — Phase 1 must emit NOTHING — and that silently disables the in-run payment rule.** `claim.approved` and the decision row are
  Phase 2 only (a held claim with an emitted event is a family told "committed" with no pool). But the one-payment-per-death skip works
  only because earlier commits in the run are already written (G19): with nothing written in Phase 1, BOTH claims of one death pass. ⇒
  Phase 2 re-runs the FULL re-check list (`readPaymentCommittedClaim` included) immediately before each commit, and over the remainder
  before recording a hold; a failure is skip-and-keep, costs ⛔ budget and is ⛔ recorded as held (DL3).
- **TR3 — The month's count needs the Pariwar lock.** Without it, two concurrent commits both read `remaining = 2` and commit 4. Prove the
  race RED with the lock removed ([[project_row_lock_waiters_need_recursive_blocking_walk]] — scope the race leg to its holder).
- **TR4 — Lock order stays UUID.** Select in priority order, then sort the selected ids by UUID before `acquireTrusteeLock`; commit in
  priority order after. Changing lock order re-opens deadlock analysis across the 5 `acquireTrusteeLock` sites plus
  `correction-chase.ts` and `suspicion-refusal-persist.ts` (G6).
- **TR5 — ≤ 500 candidates are selected IN PRIORITY ORDER on the window path** — selecting by UUID then sorting would serve the
  "earliest" of a random 500. The SELECT clamps INLINE with `.limit(clampLimit(…))` (the `domain-accessor-invariants` gate; ⛔
  `Math.min`), as does the history list.
- **TR6 — `cycle_freeze_commits` columns are NULLABLE and the no-window path writes NULL.** Traced: the table has ⛔ trigger — RLS plus
  `GRANT SELECT, INSERT, UPDATE` to `twt_app` (migration `0062`) — the UPDATE serves `trigger_delivered`. ANSWERED at Task 0.2 (BigDev:
  "Lock them"): migration `<MIG>` adds a named BEFORE UPDATE guard trigger on `cycle_freeze_commits` that RAISEs (a named error,
  SQLSTATE asserted — footgun #81 (e): a BEFORE UPDATE trigger answers before any CHECK) when `disaster_window_id`,
  `disaster_budget_before` or `held_claim_ids` IS DISTINCT FROM its OLD value; every other column (incl. `trigger_delivered`) stays
  updatable exactly as today. Live legs: an UPDATE of each of the three ⇒ refused (proven RED by dropping the trigger); the post-commit
  `trigger_delivered` update ⇒ still succeeds.
- **TR7 — Time.** `effective_from` / `expires_at` are instants; "month" is IST via `deriveFreezeMonth`; tests read `today` from the DB
  ([[project_ist_vs_utc_test_date_window]]); a test that ties clock ticks needs explicit timestamps ([[index_ci_and_db_tests]]).
- **TR8 — The partial unique cannot see expiry** (`now()` is not immutable). With separate pending and active indexes, an
  expired-but-open ACTIVE window blocks the next CONFIRM (⛔ the propose). Answered with DL6: the confirm tx closes it first —
  `ended_at = expires_at`, `end_reason = 'expired'` (in AC1's CHECK), `disaster.ended` emitted then — and an expired window ⛔ chains
  its usage (DL2). Reads stay time-based, so an unclosed expired row is never treated as active.
- **TR9 — RLS.** Copy degraded mode's POLICY (⛔ its DELETE grant — AC1). The actor-scoped `GET /admin/disaster-windows/active` reads
  across Pariwars: ONE query on `deps.serviceDb` (BYPASSRLS, `twt_service` SELECT) with the Pariwar set bound EXPLICITLY (AC2) — ⛔ one
  scope tx per Pariwar, which is unbounded for a global holder. Every other read and every write stays inside the Pariwar scope tx.
- **TR10 — Domain ⛔ contracts, contracts ⛔ domain.** The domain can never call a contracts helper
  ([[project_contracts_domain_bundle_boundary]]), and ⛔ `packages/contracts/src` file imports `@twt/domain` today — the mobile app
  imports VALUES from the contracts barrel, so a contracts→domain import would pull `pg` into the mobile bundle. Constants shared by
  both (cap bounds, label/reason lengths) are DUPLICATED with a lockstep test (14.5 shape).
- **TR11 — The adjudication gate.** Traced: `claim-adjudication-human-actor-invariant/check.ts` scans an explicit per-file list ⇒ the new
  module is OUTSIDE it. The throttle's change to `commitCycleFreeze` is covered by AC7, ⛔ by that gate. Do not widen its floor.
- **TR12 — `access-wrapper-invariants`** scans explicit roots, declared as constants in `scripts/access-wrapper-invariants/check.ts`
  (⛔ `lib.ts`; `CHANNEL_ROOTS` — degraded mode is there — `CLAIM_ROOTS`, and per-story constants such as `FIELD_WORKER_ROOTS` /
  `DATA_PROTECTION_ROOTS` added to the compensating-audit list only). The new module would be ⛔ scanned unless ADDED: add a
  `DISASTER_WINDOW_ROOTS` constant (`apps/api/src/modules/disaster-window`, `packages/domain/src/disaster-window`) to that list.
  `lib.test` imports `lib.js` and cannot see the roots (none is pinned today) ⇒ ⛔ "a lib.test pin". Invariant 3 flags only a DIRECT
  `audit.writeAuditEntry` (G15); AC3's tests prove `withCompensatingAudit` is used.
- **TR17 — The commit's in-run state.** Anything added to the commit loop that reads "what was committed this run" must read the TX (as
  `readPaymentCommittedClaim` does), ⛔ an in-memory list built in Phase 1.
- **TR18 — One clock.** Today `committed_at` takes the DB default `now()` (`schema/cycle_freeze_commits.ts`, `defaultNow()` — the tx
  START). After the Pariwar lock the commit reads `at = clock_timestamp()` once, uses it for the window read, the IST month bounds and
  the budget count, and writes `committed_at = at` — ⛔ `new Date()`, ⛔ the tx-start `now()` (it predates the lock wait). The month
  bounds are SQL derived from `at`, pinned to `deriveFreezeMonth` by a test. A live leg: a confirm that commits while a commit waits on
  the lock ⇒ the commit sees the window (proven RED by reading `now()`) (footgun #82 (a): every input to a guard shares ONE horizon).
- **TR19 — Count before you lock claims.** `remaining` is computed right after the Pariwar lock and the `commit_id` re-read, BEFORE
  Phase 1. Computed later, Phase 1's per-claim locks alone serialise two concurrent commits over overlapping candidates, and the
  "advisory lock removed" mutant of AC4's race leg becomes EQUIVALENT (it cannot turn RED). With the count taken first, the mutant
  lets the second commit read the stale `remaining`, wait on the first's claim locks, then commit claims the first held ⇒ > cap.
- **TR13 — A comment quoting a pinned call retargets a first-occurrence pin** — the wiring pin reads the job's STEP block
  ([[project_source_pin_first_occurrence_comment_trap]]).
- **TR14 — Markdown `**…**` inside a JSDoc can close it** (`**/`) ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR15 — `vitest -t` is a regex** — a name with `(a)` matches nothing and exits 0 ([[project_vitest_t_filter_regex_false_green]]).
- **TR16 — Say "proven RED" only for legs actually mutated** ([[feedback_say_proven_red_only_for_legs_actually_mutated]]); a
  post-SAVEPOINT assertion is vacuous unless it asserts the reason and a control ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).

### What this story does ⛔ do

- ⛔ member-comms copy or cadence (14.2); ⛔ family-facing copy (PQ2); ⛔ change to `fixed_amount` or the `-124` emergency route;
  ⛔ Class C job pausing; ⛔ new claim state or event; ⛔ automatic or scheduled commit; ⛔ feature flag; ⛔ ordering presented as ruled;
  ⛔ maximum-hold rule (PQ3); ⛔ change to R9 voting or the Niyamavali; ⛔ holding families or who declares presented as ruled (PQ0,
  PQ4); ⛔ R9(A)'s priority-by-record (G20 — unbuilt, and stays so).

### Previous story intelligence

- **14.3** (same epic, landed `5e9171c1`): the governance-first shape — Task 0.2 STOP — HUMAN, the decision committed alone, PQ notes
  WRITTEN ⛔ sent, roster row carrying the go-live legs. ⚠ ⛔ a schema twin: 14.3 copied the GLOBAL `0188` shape; this story is
  PER-PARIWAR and copies degraded mode's `0050` RLS shape and `degraded-mode/declarations.ts`.
- **14.4 / 14.5**: the ci-wiring pin pattern; mutants for every leg (14.5 killed 26/26); a domain constant with a lockstep test; a DB CHECK
  with a named constraint; review rounds narrowed "cannot be disabled" wording twice — write what is SCANNED and EXECUTED; keep evidence
  vocabularies (GitHub CI / ADR-0017 ledger / replay) separate; ⛔ back-fill.
- **6.13 / 6.14**: the commit record as idempotency key and audit anchor, the post-commit trigger seam, step-up on the attesting act;
  the immutable roster and DB-enforced one-vote-per-voter; route tests (cross-Pariwar 404), a two-connection concurrency test, an
  RLS/FK/partial-unique policy-regression spec.

### Git intelligence

`origin/main` = `8edd47c2`; the last 25 commits are Story 6.40's lifecycle and 14.5's tail. Commit prefixes in use: `governance(14.1):`
(decision / routing note, ALONE), `records(14.1):` (story file, ledger, roster), `feat(14.1):`, `test(14.1):`, `fix(14.1):`,
`docs(14.1):`. `story/14-5a-flip-owner-comments` is fully landed (stale worktree). Land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### Latest technical information

⛔ new dependency. Everything here uses libraries already pinned in the repo (Drizzle, Fastify, Zod, pg-boss is ⛔ touched, Vitest,
Testing Library, fast-check is available in `@twt/domain` devDeps if a property generator helps AC7 — ⛔ to source a frozen vector).
Web research was therefore not needed; check `package.json` before adding anything.

### Project Structure Notes

- New: `packages/domain/src/disaster-window/**`, `packages/domain/src/schema/pariwar_disaster_windows.ts` (+ signatures),
  migration `<MIG>`, `packages/contracts/src/disaster-window/**`, `apps/api/src/modules/disaster-window/**`,
  `apps/admin/src/modules/disaster-window/**`, `apps/admin/src/routes/DisasterWindowRoute.tsx`,
  `scripts/disaster-mode-invariant/**`, `docs/disaster-window/README.md`.
- New (also): the shared per-claim re-check file in `packages/domain/src/claim/` (AC6).
- Updated: `claim/state-trustee-decision-persist.ts` (`commitCycleFreeze`), `claim/cycle-freeze-read.ts`,
  `schema/cycle_freeze_commits.ts`, the domain / schema / contracts barrels, the migration journal, `contracts/src/claims/cycle-freeze.ts`,
  `claims.cycle-freeze.handlers.ts`, `rbac/permissions.ts`, `rbac/roles.ts` (only under DL7 (a)), the RBAC pin tests,
  `events/src/registry.ts`, `apps/api/src/server.ts`, `emit-openapi.ts`, `openapi/v1.yaml` (regenerated),
  `apps/api/tests/integration/forced-pagination.spec.ts` (if an allowlist entry is chosen), `scripts/access-wrapper-invariants/check.ts`,
  `apps/admin/src/router.tsx`, `api/client.ts`, `api/hooks.ts`, `routes/RootLayout.tsx`, `modules/cycle-freeze/CycleFreezePage.tsx`
  (+ `apps/admin/tests/cycle-freeze-page.test.tsx`), `apps/api/tests/integration/claims/cycle-freeze.spec.ts`, root `package.json`,
  `.github/workflows/ci.yml`, `scripts/ci-local.sh`, the three docs.
- Variance from the epic (Story 14.1's block says "Trustee Panel", "trustees with `disaster.declare`", "≥ 2 trustee signatures
  required, similar to Story 6.14"): built as two DB-distinct ACCOUNTS holding `disaster.declare`, holders per DL7 — WHO they must be
  is PQ4, ⛔ settled here (`-305` is a found fact about `cycle.freeze`; [[project_trustee_lite_votes_not_state_trustee]]). The epic's
  `expected_duration` / `throttling_config` / `declared_by_actor` / `panel_attestation` map to `expected_duration_months` /
  `monthly_claim_cap` / the signature rows; its `disaster_type` becomes free-text `disaster_label` (DL6 (c) — an enum nobody has ruled).
  *"The alert engine consumes the throttling config"* is READ as "the commit, the only spawn point, reads the window" (G3) — OUR
  reading, recorded as one. Class C job pausing (architecture job classes: *"Class C work is throttled or paused per the trustee-marked
  disaster window"*) is ⛔ built because Class C includes audit integrity — pausing it would breach must-not-suspend (a).

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 14 intro, Story 14.1, Story 14.2 (consumer), AR-66.
- PRD `prds/prd-TWT-2026-05-22/prd.md` FR-98, FR-13, FR-15, SM-C4, step-up OTP list; `addendum.md` RA-14, RA-16.
- `architecture.md` cross-cutting #19, job classes, §2.2 step-up.
- `.decision-log.md` `2026-08-16-123`, `2026-08-16-124`, `2026-08-14-109`, `2026-10-10-305`, `2026-09-08-210`, `2026-09-04-195`,
  `2026-09-20-228`, `2026-10-30-421`, `2026-12-14-591`.
- `packages/domain/seed/niyamavali-v1-clauses.sql` (`niy.special-death.r9-a`), `claim/r9-voting.ts`; PRD FR-43.
- Stories `14-3-…`, `14-4-…`, `14-5-…`, `6-13-…`, `6-14-…`, `5-8-…`, `7-3-…`, `8-1-…` (implementation-artifacts).
- `docs/degradation-policy/README.md` (declare/lift quorum), `docs/degradation-policy/surface-inventory.md`,
  `docs/backup-engineer/scope-of-work.md` row 13,
  `docs/knowledge-transfer/on-call-playbook.md`, `governance_boundary.yaml`.
- Niyamavali §1.2, §4.1, §4.2, §4.5, §5.3, §5.4 (private corpus).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 14.1`, 2026-12-15, in the story's own worktree.

### Debug Log References

**Task 0.2 — BigDev's answers, 2026-12-15, VERBATIM** (put as twelve stand-alone questions; the option label BigDev selected is quoted
exactly):
- DL1 "Story 14.1 DL1: where should the monthly cap act?" → "In the commit (Recommended)"
- DL2 "Story 14.1 DL2: how is the month's budget counted?" → "Since window start (Recommended)"
- DL3 "Story 14.1 DL3: how does a capped commit choose which approved claims go now and which wait?" → "Two phases (Recommended)"
- DL4 "Story 14.1 DL4: how are the two signatures on a declaration proven?" → "Propose + confirm (Recommended)"
- DL5 "Story 14.1 DL5: how many permission keys govern disaster windows?" → "One key (Recommended)"
- DL6 "Story 14.1 DL6: the window's shape — accept the proposed rules?" → "As proposed (Recommended)"
- DL7 "Story 14.1 DL7: who holds the new key until the Panel answers PQ0–PQ4?" → "Super Admin only (Recommended)"
- DL8 "Story 14.1 DL8: events, audit, and what the trustee sees on commit?" → "As proposed (Recommended)"
- DL9 "Story 14.1 DL9: how is 'a disaster window never switches off a safeguard' enforced in CI?" → "New gate + live spec (Recommended)"
- DL10 "Story 14.1 DL10: which admin screens?" → "Page + banner + view (Recommended)"
- DL11 "Story 14.1 DL11: documentation?" → "README + cross-links (Recommended)"
- TR6 "Story 14.1 TR6: … Should those three new columns be locked after insert?" → "Lock them (Recommended)"

Amendments made to the story for these answers (v1.3): DL headers marked CHOSEN; DL6's expiry rule and TR8 marked answered; TR6, AC1
and Task 1.1 gain the BEFORE UPDATE guard. Every other AC already carried the chosen options (they were the ⭐ ones). ⛔ answered by
this: PQ0–PQ4 (the Panel's; the interims — option B order, super_admin-only holders, one-holder end — stay interims). Task 0.1's PQ2
trace and Task 0.3's §0 re-run are still owed before Task 0.4.

**Task 0.1 — read live 2026-12-15** (`git fetch origin`; `origin/main` = `8edd47c2`, unmoved; `8edd47c2` is an ancestor of HEAD; `git diff
--name-only 8edd47c2 origin/main -- apps packages scripts docs openapi` empty ⇒ G1–G22 stand; `git log 8edd47c2..origin/main -- .decision-log.md`
empty ⇒ no new ruling). Placeholders, read across every local / remote-tracking branch and all four worktrees: **`<DEC>` = `2026-12-15-594`**
(top `-593` on main / this branch; `14-5a` -591; `3-14b` -590), **`<MIG>` = `0239`** (top `0238_benefit-mechanism-v1-only` everywhere; `3-14b` at
0237 with a clean tree), **`<ROW>` = 68** (top Row 67 everywhere), **`<CAT>` = 71** (`PERMISSION_CATALOG_VERSION = 70`, 105 keys), events registry
121 entries. `apps/api/src/deps.ts` still `adminStepUpDelivery: createLogStepUpDelivery({ revealForDev: !isProd })` ⇒ R4 open (DL4/DL7 unchanged).
`ListAgents`: no peer session.

**Task 0.1 — PQ2 trace** (what a family sees for a `state_trustee_approved` claim not yet committed): NOTHING about it.
- `apps/mobile/app/(claim)/shepherd.tsx` (the post-filing screen, opened from Home by `components/claim/ClaimPointOfContactEntry.tsx`, which
  renders only when the phone holds a filed-claim pointer) shows `ShepherdContactCard` (point of contact — `GET …/claims/:id/shepherd`),
  `DeathCertificateNotice` (only when a replacement is needed — copy keys under `certificate.*`), `AppealStatusSection` (only for a refused
  claim / an appeal journey / a closure for no response — *"a live claim shows this screen exactly as before"*). Copy keys on the screen:
  `shepherd.screen_title`, `shepherd.entry`, `shepherd.not_assigned`, `shepherd.back_home`.
- `grep -rn state_trustee_approved apps/mobile` ⇒ EMPTY: no mobile file reads the state. The member claim routes
  (`/api/v1/member/claims/:claimCaseId/{appeal,contact,death-certificate,documents,dpdpa-consent,nominee-bank,nominee-corrections,shepherd}`,
  `…/handover-otp`, `…/intake`, `…/member-name`, `…/ifsc/:ifsc`) have ⛔ claim-status route; `MemberAppealStatusResponse` carries appeal fields only.
- SMS / push: ⛔ job consumes `claim.approved` (domain-only hits); `apps/jobs/src/shepherd-notification-hook.ts` is *"a SEAM ONLY"* (sends
  nothing). ⇒ PQ2's ONE FACT: a held family sees what any approved-not-yet-opened family sees today — nothing about it.

**Task 0.3 — §0 re-run:** nothing new from 0.1/0.2 beyond PQ2's fact (it went into the PQ2 note; the note carries ⛔ recommendation, only a
lean, since the fact was traced only now). ⛔ New mixed question.

**Task 0.4:** Decision `2026-12-15-594` staged in the scratchpad, inserted above the newest `^### Decision ` (python, anchor at line start);
`git diff --numstat` = 36 added / 0 removed (additive only); the write was ⛔ refused; committed ALONE `e59dd526`.

**Task 0.5:** five notes `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-{may-families-be-held,held-family-order,
held-family-told,longest-hold,who-declares}.md`, template order; every E4 command RUN before commit (all non-empty except the PQ2 note's
`state_trustee_approved` mobile grep — EXPECTED EMPTY, annotated as the finding). Corrected before commit: every "as built" (code not yet written)
reworded to "as Story 14.1 builds it (⛔ merged when this note was written)" ([[feedback_record_unattested_no_backfill]]); PQ1's "no producer"
wording narrowed to "defined only inside the rules engine and the seed". Hindi gloss: ⛔ member-facing sentence is drafted in any note (PQ2's
options describe copy, ⛔ write it) ⇒ nothing to show BigDev. Committed ALONE `4c2bc93d`; WRITTEN, ⛔ sent.

**Task 0.6:** `grep -n -i "disaster\|14\.1\|14-1\|throttl" _bmad-output/implementation-artifacts/deferred-work.md` ⇒ hits at :1063 (3.15 D3,
Epic 13 anti-fraud throttling), :2288, :3234, :7083 / :7289 / :7291 (`:1814-1821` anchors), :7633 / :7637 (Lighthouse throttling), :7772 (Story
10.6 query throttling), :7927 / :7943 / :7981 (`-109` clause 9 / 5), :9216 (W8 rate limit), :9260, :9484, :9664 / :9666 / :9693 / :9769 / :9791
(`D14-1.x` = Story 1.4 / 1.5 deferral ids) — ALL unrelated; ⛔ item routed to 14.1. Roster Row 68 `disaster-window-first-declaration` appended
(legs (a) PQ0–PQ4 ruled + built, (b) README read by the Panel, (c) R4, (d) PQ4 holders by author-commit). Ledger `2026-12-15m` prepended (size
guard; `yaml.safe_load` 345 rows; row `in-progress`).


**Tasks 1–10 — implementation notes (2026-12-15).** Own throwaway DB `twt-14-1-pg` (:5492, `postgres:16.16-alpine`, migrated
fresh) for every live leg — ⛔ the shared :5432 / :5433 ([[project_sibling_migration_when_order_shared_db]]).
- **Migration `0239`** (hand-authored; journal `when` 1798000140000). Deviations from AC1's column list, each additive and stated:
  `expected_duration_months` stored (DL6 names it; `expires_at` is computed from it in IST); `withdrawn_by_actor_id` and
  `end_note` (DL6's "ONE holder + a reason" needs the reason somewhere readable — the audit context is hashed, N8); a composite
  `UNIQUE (window_id, pariwar_id)` so the signatures' FK and `superseded_by_window_id` stay inside one Pariwar; lifecycle-pair
  CHECKs (withdraw/end pairs, ended ⇒ activated, superseded_by ⇔ `superseded`, ended_early ⇒ holder + note). `twt_service`:
  GRANT SELECT only — a `USING (true)` `twt_service` POLICY was drafted then REMOVED before commit: ⛔ migration has ever written
  one (the production service login bypasses RLS; 0208 / 0227 / 0232 grant only). The TR6 guard raises SQLSTATE 23000 with its
  own name in the message.
- **The commit (Task 4.2).** The no-window loop's eight re-checks moved VERBATIM, in order, into `claim/commit-recheck.ts`
  (`recheckCommitCandidate`); `getLiveReturnRow` moved there unchanged (a shared file importing `state-trustee-decision-persist.ts`
  would be an import cycle — [[project_type_only_import_cycle_trap]]). The 99 pre-existing cycle-freeze / one-payment-per-death
  domain legs (incl. the concurrency specs) and `one-payment-per-death.spec.ts` (UNEDITED) pass on the rewired commit. The window
  path's SQL selects `ORDER BY created_at, claim_case_id` (TR5) and `orderClaimsForDisasterBudget` re-orders the Phase-1 survivors
  — both must move together if PQ1 is ruled otherwise (said in the code).
- **AC6 preview cost (as AC6 asks):** up to 500 claims × ~6 reads (`recheckCommitCandidate`) on the cycle-freeze pending GET,
  ONLY while a window is active (no window ⇒ one window read). The preview mirrors the in-run payment rule with an in-memory set
  of deaths (it commits nothing).
- **AC6's exact-shape users, re-grepped:** `apps/admin/tests/cycle-freeze-page.test.tsx` (PENDING fixture),
  `apps/admin/tests/later-approval-warnings.test.tsx` (8 pending mocks), `packages/contracts/tests/approval-warnings-later-approvers.test.ts`
  (the response parse + a new `disaster_throttle` leg). `correction-closure.test.tsx`, `escalation-detail-claim-switch.test.tsx`
  and `r9-case-panel.test.tsx` carry `reason_options` on OTHER responses — ⛔ touched. API: `cycle-freeze.spec.ts`'s commit
  exact key set + `disaster_throttle: null` legs.
- **AC2:** the active read got a real bounded `limit` query param (max 500) instead of a `NON_LIST_GET_ALLOWLIST` entry —
  `forced-pagination.spec.ts` passes unedited. A super_admin needs a grant ROW in the Pariwar for scope resolution (the API spec
  homes each super_admin per Pariwar, as `approval-warning-reasons.spec.ts` does). The AC3 failed-write leg injects the failure
  through the scope (a scope tx bound to another Pariwar: the reads pass, the INSERT fails RLS) — ⛔ test DDL on a shared table.
- **OpenAPI:** `openapi/v1.yaml` regenerated; compared with anchors resolved ([[project_openapi_yaml_anchor_renumbering]]): 5
  paths and 5 components ADDED, ⛔ existing path or component changed, other top-level keys identical (the 423 deleted text lines
  are anchor renumbering).
- **AC8 at the pin:** every leg's matcher run over `git ls-tree 8edd47c2` (4,300 .ts/.tsx + the workflows) via `scanFile` /
  `scanWorkflowIf` — **0 hits**, as expected; on the branch tip the gate scans 4,321 files, 0 findings.

**Mutants (each run by editing the source, running the named spec, restoring from a scratchpad copy and `diff -q` — every one
RED, every restore verified):**
| # | Mutant | Spec | Result |
|---|---|---|---|
| M1 | supersede closes the old window at `at`, ⛔ `b` | `declarations.spec.ts` | 3 RED (future supersede probes, two successive supersedes, END on a scheduled row) |
| M2 | close only the active-index row (`ended_at IS NULL`) | `declarations.spec.ts` | 1 RED (two successive supersedes, the second earlier) |
| — | drop the TR6 trigger | `declarations.spec.ts` (in-test SAVEPOINT positive control) | the UPDATE succeeds ⇒ the trigger is what refuses |
| M3 | ⛔ Phase-2 re-check before each commit | `throttle.spec.ts` | 1 RED (the legacy pair, cap ≥ 2) |
| M4 | ⛔ re-check over the remainder | `throttle.spec.ts` | 1 RED (the pair, cap 1 ⇒ held EMPTY) |
| M5 | count the whole month (⛔ since window start) | `throttle.spec.ts` | 1 RED (an ended predecessor breaks the chain) |
| M6 | ⛔ supersede inheritance | `throttle.spec.ts` | 2 RED (cap 3 mid-month; lower cap 5→2) |
| M7 | ⛔ Pariwar commit lock | `throttle-concurrency.spec.ts` | 2 RED (different-id race; TR18). ⚠ The SAME-id race stays GREEN — the pre-existing `onConflictDoNothing` replay also covers it; it is ⛔ claimed proven RED |
| M8 | `at` = the tx-start `now()` | `throttle-concurrency.spec.ts` | 1 RED (TR18) |
| M9 | commit the held claims | `subtractive-property.spec.ts` | RED |
| M10 | skip the membership re-check when a window is active | `subtractive-property.spec.ts` | RED |
| M11 | ⛔ confirm pre-check (refusal inside the wrapper) | `apps/api/tests/integration/disaster-window.spec.ts` | RED (a refused confirm wrote a chain line) |
| G1–G5 | each gate matcher returns `[]` (`findModuleUses`, `scanProhibited`, `scanNoSwitch`, `scanNoMoney`, `scanWorkflowIf`) | `lib.test.ts` | 3 / 3 / 2 / 2 / 1 RED |
| G6 | `continue-on-error: true` on the gate's check step | `ci-wiring.test.ts` | RED |
| A1 | banner fetched with ⛔ session | `apps/admin/tests/disaster-window.test.tsx` | RED (`/login` leg) |
| A2 | Confirm shown to the proposer | `apps/admin/tests/disaster-window.test.tsx` | RED |
⛔ Mutated, so ⛔ claimed "proven RED": the AC5 UUID-order assertion, the money-table fingerprint, the `events_log` digest
([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

**Task 11 — `ci:local` on a FRESH container (AC12), TWO runs, both recorded** (`twt-14-1-ci`, `postgres:16.16-alpine` on :5493,
created empty for each run and migrated by the run itself — ⛔ :5432 / :5433; `NODE_ENV=development`):
- **Run 1 at `86a6b458` — RED, 41/43.** (a) `integration-tests`: `subtractive-property.spec.ts` (cap-2 leg) — its `events_log`
  digest covered EVERY row in the database, and ANOTHER spec's own-committed `afterAll` cleanup deleted rows mid-run. A defect of
  THIS story's spec (⛔ the code under test): fixed in `1058ba36` — the money and events fingerprints are scoped to the fixture's
  own Pariwar (all seven money tables carry `pariwar_id`), the digest asserted non-empty, and a CONTROL leg (an UPDATE of one
  fixture event under the replica role) proves it can fail. ⚠ Recorded honestly: the money fingerprints are over the fixture
  Pariwar's rows, which the bare commit leaves EMPTY (pools spawn post-commit in the API) — they catch a row the commit WRITES
  there, ⛔ a change to an existing one. (b) `test (unit)`: `apps/mobile/tests/unit/field-worker-visits-render.test.ts` ("Past
  visits" leg, `Unable to find … visit-…0004`) — ⛔ a mobile file is changed on this branch (`git diff --stat 8edd47c2 HEAD --
  apps/mobile` empty); the file passed 3/3 run alone; it passed in run 2. Cause UNPROVEN — a load-sensitive RTL leg in the
  oversubscribed unit job is the suspicion, ⛔ a finding.
- **Run 2 at `1058ba36` — GREEN, 43/43** (`ci:local PASSED — 43 job(s) green`), the new `disaster-mode-invariant` job included.
  integration-tests: domain 9,950 passed / 1 skipped; api 4,211 / 1 skipped; jobs 2,511; events 59. Unit job: admin 2,811,
  contracts 2,012, mobile 3,610. ⚠ A red run followed by a green run is TWO runs, ⛔ "one green run".
- ⛔ Pushed; GitHub CI ⛔ run. The containers `twt-14-1-pg` (:5492) and `twt-14-1-ci` (:5493) are left running for review.

### Completion Notes List

- Task 0: live numbers (`-594`, `0239`, Row 68, catalog 71, events 121 → 123); PQ2 traced (a family is told NOTHING about approval
  or commit today); Decision `-594` committed ALONE; PQ0–PQ4 notes WRITTEN, ⛔ sent (BigDev sends); roster Row 68; ledger `15m`.
- Task 1: migration `0239` (two tables, RLS, CHECKs, two partial uniques, composite FKs, ⛔ DELETE grant, `twt_service` SELECT; the
  three `cycle_freeze_commits` columns all-or-none and LOCKED after insert); domain `disasterWindow` (propose / confirm / withdraw /
  end, computed-active read binding `pariwar_id`, history, actor-scoped active read, status). 22 live legs.
- Task 2: `disaster.declare` minted (70 → 71, 105 → 106), ⛔ role bundle (DL7 (b)).
- Task 3: `disaster.declared` / `disaster.ended` registered + per-prefix coverage; chain lines `pariwar.disaster_window.*` via
  `withCompensatingAudit` with refusal PRE-CHECKS (API legs: intent + `_rolled_back` pair on a failed write; a refused confirm writes
  ⛔ line).
- Task 4: the throttle in `commitCycleFreeze` exactly in DL2's order; ONE shared lock-free `recheckCommitCandidate`; DL3's two
  phases; `DisasterBudgetExhaustedError` → 409 `cycle_freeze.disaster_budget_used` + the existing `.rejected` line;
  `held_count` / `disaster_window_id` on the commit response (read from the row). 13 live legs + 3 two-connection races.
- Task 5: `getCycleFreezeDisasterThrottle` + `disaster_throttle` on the strict pending response (contracts, API, admin render); ⛔
  OpenAPI (cycle-freeze is ⛔ emitted, G22).
- Task 6: the subtractive property over caps 1..5 and no window with seven self-validated failing fixtures; money tables and
  pre-existing `events_log` rows fingerprinted; migration `0239` touches ⛔ `events_log` (pinned).
- Task 7: `scripts/disaster-mode-invariant/` (four legs + workflow `if:` scan), wired (ci.yml job, root scripts, ci-local.sh) and
  pinned; 0 hits at the pin.
- Task 8: the API module + contracts + OpenAPI + `DISASTER_WINDOW_ROOTS` + bounds lockstep test; 7 E2E legs.
- Task 9: the admin page, route, TopBar link (gated on `nationalGrants`), chrome banner (`role="status"`, session-gated), cycle-freeze
  pacing / held-count / 409 render; 8 + 3 Vitest legs; microcopy gate green; admin suite 2,811/2,811.
- Task 10: `docs/disaster-window/README.md` + the three cross-links.
- Task 11: `ci:local` on a fresh container — run 1 RED (a spec defect of this story, fixed; an unrelated mobile leg), run 2 GREEN 43/43.
- ⚠ NOT done here, by design: ⛔ family-facing copy (PQ2 / 14.2); ⛔ role grant (PQ4); ⛔ a window can be declared in production (R4).

### File List

Every file changed on the branch since the pin `8edd47c2` (paths from the repo root):

- `.decision-log.md` (modified)
- `.github/workflows/ci.yml` (modified)
- `_bmad-output/implementation-artifacts/14-1-disaster-window-trustee-declaration-alert-engine-throttling-config.md` (new)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modified)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-held-family-order.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-held-family-told.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-longest-hold.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-may-families-be-held.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-15-14-1-who-declares.md` (new)
- `apps/admin/src/api/client.ts` (modified)
- `apps/admin/src/api/hooks.ts` (modified)
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx` (modified)
- `apps/admin/src/modules/disaster-window/DisasterWindowBanner.tsx` (new)
- `apps/admin/src/modules/disaster-window/DisasterWindowPage.tsx` (new)
- `apps/admin/src/modules/disaster-window/i18n-en.ts` (new)
- `apps/admin/src/modules/disaster-window/index.ts` (new)
- `apps/admin/src/router.tsx` (modified)
- `apps/admin/src/routes/DisasterWindowRoute.tsx` (new)
- `apps/admin/src/routes/RootLayout.tsx` (modified)
- `apps/admin/tests/cycle-freeze-page.test.tsx` (modified)
- `apps/admin/tests/disaster-window.test.tsx` (new)
- `apps/admin/tests/later-approval-warnings.test.tsx` (modified)
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts` (modified)
- `apps/api/src/modules/disaster-window/handlers.ts` (new)
- `apps/api/src/modules/disaster-window/index.ts` (new)
- `apps/api/src/modules/disaster-window/routes.ts` (new)
- `apps/api/src/server.ts` (modified)
- `apps/api/tests/integration/claims/cycle-freeze.spec.ts` (modified)
- `apps/api/tests/integration/disaster-window.spec.ts` (new)
- `apps/api/tests/unit/disaster-window-bounds-lockstep.test.ts` (new)
- `docs/backup-engineer/scope-of-work.md` (modified)
- `docs/degradation-policy/surface-inventory.md` (modified)
- `docs/disaster-window/README.md` (new)
- `docs/knowledge-transfer/on-call-playbook.md` (modified)
- `docs/launch-gate-inventory/inventory-roster.md` (modified)
- `openapi/v1.yaml` (modified)
- `package.json` (modified)
- `packages/contracts/scripts/emit-openapi.ts` (modified)
- `packages/contracts/src/claims/cycle-freeze.ts` (modified)
- `packages/contracts/src/disaster-window/index.ts` (new)
- `packages/contracts/src/disaster-window/windows.ts` (new)
- `packages/contracts/src/index.ts` (modified)
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts` (modified)
- `packages/domain/migrations/0239_pariwar-disaster-windows.sql` (new)
- `packages/domain/migrations/meta/_journal.json` (modified)
- `packages/domain/src/claim/commit-recheck.ts` (new)
- `packages/domain/src/claim/cycle-freeze-read.ts` (modified)
- `packages/domain/src/claim/index.ts` (modified)
- `packages/domain/src/claim/state-trustee-decision-persist.ts` (modified)
- `packages/domain/src/disaster-window/active.ts` (new)
- `packages/domain/src/disaster-window/budget.ts` (new)
- `packages/domain/src/disaster-window/errors.ts` (new)
- `packages/domain/src/disaster-window/events.ts` (new)
- `packages/domain/src/disaster-window/index.ts` (new)
- `packages/domain/src/disaster-window/persist.ts` (new)
- `packages/domain/src/disaster-window/validate.ts` (new)
- `packages/domain/src/ids/index.ts` (modified)
- `packages/domain/src/index.ts` (modified)
- `packages/domain/src/rbac/permissions.ts` (modified)
- `packages/domain/src/schema/cycle_freeze_commits.ts` (modified)
- `packages/domain/src/schema/index.ts` (modified)
- `packages/domain/src/schema/pariwar_disaster_windows.ts` (new)
- `packages/domain/tests/integration/disaster-window/declarations.spec.ts` (new)
- `packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts` (new)
- `packages/domain/tests/integration/disaster-window/throttle-concurrency.spec.ts` (new)
- `packages/domain/tests/integration/disaster-window/throttle.spec.ts` (new)
- `packages/domain/tests/rbac/permissions.test.ts` (modified)
- `packages/events/src/registry.ts` (modified)
- `packages/events/tests/disaster-window-registry-coverage.test.ts` (new)
- `scripts/access-wrapper-invariants/check.ts` (modified)
- `scripts/ci-local.sh` (modified)
- `scripts/disaster-mode-invariant/README.md` (new)
- `scripts/disaster-mode-invariant/check.ts` (new)
- `scripts/disaster-mode-invariant/ci-wiring.test.ts` (new)
- `scripts/disaster-mode-invariant/lib.test.ts` (new)
- `scripts/disaster-mode-invariant/lib.ts` (new)

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-15 | Story created (`bmad-create-story 14.1`), `ready-for-dev`, pinned `8edd47c2`. Three read-only research passes (governance, code, prior stories). FOUND: ⛔ ruling covers a monthly cap, its order or the held family's notice; the commit is the only spawn point and already rolls unselected claims over in UUID order. DL1–DL11 PROPOSED for BigDev at Task 0.2; PQ1 (order) and PQ2 (what a held family is told) to be WRITTEN at Task 0.5, non-blocking, gating roster Row `<ROW>`. |
| 1.1 | 2026-12-15 | One fresh-context checklist validation (checklist + footgun list + code re-trace): 2 critical, 13 should-fix, 10 low — ALL applied. CRITICAL: (C1) DL3's emit-free Phase 1 disabled the in-run one-payment-per-death skip — Phase 2 now re-runs `readPaymentCommittedClaim` before each commit (G19, TR2, AC4 leg); (C2) one "live" partial UNIQUE made supersession impossible and let a stale proposal block forever — two partial UNIQUEs (pending / active), end-before-activate, stale closed by the next propose (DL6, AC1). Should-fix: admin step-up undeliverable in production (R4) added to DL4's cost and Row `<ROW>`; AC3 audit pair matches `withCompensatingAudit`; held set readable only on the commit row (N8) and the commit response tells the trustee `held_count`; AC4 "held first" corrected for option B (cost on PQ1); budget inherited across supersession from `max(activated_at, effective_from)` (DL2); N1 restated against the committable set (> 500 caveat); AC8 reach allowlist completed (barrels, server, OpenAPI, admin) with 14.2's `apps/jobs` as the named extension and explicit `pariwar_id` binding; TR11/TR12 traced and settled; AC9 TopBar link ungated in Pariwar context, banner `role="status"`, active read returns `[]`; must-not-suspend (b) and (d) legs added (events_log, opt-in/terms/validity roots); PQ3 (longest hold) added and §0 reason written for who declares/ends; Policy meaning sentence narrowed (re-review, order for the Panel); Task 0.2 glyph fixed. Low: hook name `requirePermissionHook`, TR6 traced (no trigger; UPDATE grant), G3/G6 corrected, `-210` cited as the instrument, 14.3 not a schema twin, DL6 range checks in the handler, `.strict()` pending specs, `would_hold` excludes skips, §4.1 consistent by silence, super_admin residual stated. |
| 1.2 | 2026-12-15 | Second validate (`bmad-create-story validate 14.1`): three fresh-context read-only verifiers (code trace; governance + Panel routing; CI gates + internal consistency), top claims spot-checked in the repo before applying; 6 critical / 20 should-fix / 11 low — ALL applied on BigDev's "all". CRITICAL: (1) `-109` cl.8 was half-quoted — read whole it attaches trustee authority to the DECISION, ⛔ the key; who declares / ends is now PQ4 (the build is option A as an interim) and the degradation policy's "no individual trustee may … lift" is quoted (G10); (2) whether a family may be held at all was never put to the Panel (RA-16 vs FR-98) — PQ0 leads; (3) R9(A) is ALREADY seeded as a route to an R9 vote, its priority half unbuilt, and most disasters span many dates — G20, PQ1's ONE FACT and the Niyamavali check rewritten; (4) superseding by a future-dated window left an uncapped gap — `ended_at = greatest(now, new.effective_from)` read as time (degraded mode's `revoked_at` shape); (5) AC6's preview could not be built from the voted bucket — one shared lock-free re-check function; (6) AC8 (i)'s path-keyed reach leg saw nothing through the barrels and was RED on day one — keyed on the `disasterWindow` namespace, allowlist completed. Should-fix: full Phase-2 re-check incl. the held remainder; DL2 lock → `commit_id` re-read → count order and one `at` (TR18, TR19); `remaining` floored at 0; expiry decided (`expired`); a thrown `DisasterBudgetExhaustedError` → 409 + the existing `.rejected` line; errors translated in the module (⛔ middleware); grants (⛔ DELETE on signatures; `twt_service` SELECT for 14.2); the active read on `deps.serviceDb` with explicit Pariwar binding; forced-pagination guard (G21); OpenAPI regen + contracts in Task 8, cycle-freeze ⛔ emitted (G22); TR12/G15 access-wrapper facts; AC7 ⊆ committable; AC8 legs (ii)–(iv) matchers defined, `scripts/` dropped from (ii), IST month in SQL; TR10 duplicate-only; held count rendered on `CycleFreezePage`; Policy meaning PROPOSED with the receive-side effect; `-210` cl.2 cited only as outside the delegation; DL7 re-ranked to (b) (no role bundle until PQ0–PQ4); PQs in template order with reasons, PQ2 un-starred until traced. Low: registry 121 (barrel namespaces), two inverted `⛔` glyphs, AC1's swapped-order leg asserts 23505, paths/counts, pre-checks before the audit wrapper, banner fetch session-gated, N9 outcome-identical, `clampLimit` inline, epic-variance note (no "State Trustee" in 14.1's block; `disaster_type`; Class C includes audit integrity), `-109` attestation caveat, a near-verbatim Niyamavali phrase paraphrased, "different account" ⛔ "different person". Then one fresh-context review of THIS patch: 2 HIGH / 5 MEDIUM / 8 LOW, all the pass's own, all fixed — (H1) DL7 (b) left §0, DL5, PQ4 and Task 0.4 saying Pariwar Admins can declare — now "only Super Admin accounts until PQ4"; (H2) a second, earlier-dated future supersede left two windows active — the confirm now closes EVERY running row at `b`, with an AC1 leg; an old window expiring before the new start is `expired`, ⛔ chained; `disaster.ended` carries `ended_at` and consumers read `getActiveDisasterWindow`, ⛔ the stream; END on edge rows defined; AC8 (ii) keeps `scripts/` (two pinned exemptions) and an unanchored matcher incl. SQL literals; `-109` cl.8's "ratifies the shape … `pariwar_admin` executes" and "permission grant and/or a caller precondition" quoted; `-591` an analogy; the degradation framework is for degraded posture; AC9 link gated on `nationalGrants` under (b); ⛔ per-key constant; `roles.test` ⛔ a catalog pin; `loadGlobalActorGrants` alone; N9 lists the pending field; the seed title removed and each PQ's ONE FACT cut to one; a commit racing an activation closed by an always-taken Pariwar lock and `at = clock_timestamp()` after it, `committed_at` written as `at` (N5, TR18). |
| 1.3 | 2026-12-15 | Task 0.2 answered by BigDev — DL1–DL11 all as recommended (DL7 = (b), super_admin only until PQ0–PQ4 are ruled) and TR6 "Lock them"; answers recorded verbatim in the Debug Log; DL headers marked CHOSEN; a BEFORE UPDATE guard on the three new `cycle_freeze_commits` columns added to TR6 / AC1 / Task 1.1. Task 0.2 ticked; 0.1 (PQ2 trace), 0.3–0.6 still owed. |
| 1.4 | 2026-12-15 | `bmad-dev-story 14.1` — Task 0 DONE: live numbers (`-594`, `0239`, Row 68, catalog 71); PQ2 traced (a family is told nothing today); Decision `-594` committed alone (`e59dd526`); five Panel notes WRITTEN, ⛔ sent (`4c2bc93d`); roster Row 68; ledger `2026-12-15m`; row and Status `in-progress`. |
| 1.5 | 2026-12-15 | `bmad-dev-story 14.1` — Tasks 1–11 DONE (AC1–AC12): migration `0239` + domain `disasterWindow`; `disaster.declare` (catalog 71, ⛔ role bundle); events + chain audit with pre-checks; the throttle in `commitCycleFreeze` (one shared re-check, two phases, inherited budget, 409 when used up); the pending preview; the subtractive property spec; the `disaster-mode-invariant` gate; the API module + OpenAPI; the admin page, banner and cycle-freeze renders; the README + cross-links. Mutants M1–M11, G1–G6, A1–A2 RED (the same-id race leg ⛔ claimed). `ci:local` run 1 RED (spec defect fixed `1058ba36`; an unrelated mobile leg), run 2 GREEN 43/43. Status `review`. |
