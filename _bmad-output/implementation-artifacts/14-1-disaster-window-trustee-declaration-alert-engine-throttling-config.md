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
· WHO declares and ends is ⛔ a new actor chain: the holders are those of `cycle.freeze`, the act being throttled (`-305` §1 (c)), under
  `-109` cl.8 (the trustee decides, an authorised administrator executes, enforced by a key). Ending early by ONE holder returns the
  Pariwar to the ratified normal path — it lifts a restriction, it imposes none. ⇒ AUTHOR's (DL5, DL6). ⚠ If BigDev reads either as
  the Panel's at Task 0.3, it becomes a PQ — ⛔ a DL.
· FOUND (no ruling needed — the record already says it): FR-98 asks for the window and the throttle; the Niyamavali promises no time
  limit for opening a Pool (§4.1) and no fixed sum (§1.2); the fixed amount changes only on notice or a recorded emergency (§4.2,
  `-124`) — this story touches ⛔ neither.
· The PANEL's (WRITTEN at Task 0.5, ⛔ sent — BigDev sends): PQ1 IN WHAT ORDER held-back families get their collection; PQ2 WHAT a
  held-back family is told; PQ3 whether there is a LONGEST time a family may be held. All three decide what the Trust OWES a family ⇒ ⛔ never a build default dressed as a ruling
  ([[feedback_told_line_must_not_carry_panel_choice]]).

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the decision id, the item's phrase or the row
key. ⛔ Niyamavali text is quoted beyond a phrase — it is cited by section and paraphrased (private corpus, git-ignored copy at
`/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`, read 2026-12-15; DRAFT, ⛔ ratified — [[feedback_niyamavali_rulebook_not_spec]]).

NUMBERS — ⛔ claimed by this file. At the pin, read across every ref and worktree: decision top `2026-12-15-593` (next free `-594`);
migration top `0238_benefit-mechanism-v1-only` (next `0239`); roster highest Row 67 (next 68); `PERMISSION_CATALOG_VERSION` 70 (105
keys); events registry 112 entries; feature flags 8. The story uses placeholders `<DEC>` `<MIG>` `<ROW>` `<CAT>` — READ LIVE at Task 0.1
and again before each commit.

LETTERS: G = found facts (G1–G19); DL = build decisions (DL1–DL11, PROPOSED — BigDev answers at Task 0.2); PQ = Panel questions
(PQ1–PQ3); N = invariants (N1–N9); TR = traps (TR1–TR17); AC1–AC12.
-->

# Story 14.1: Trustees can declare a disaster window that paces how many families' collections open each month — without ever switching off a safeguard

Status: ready-for-dev

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** When many members die at once (a flood, an epidemic, a bus accident), FR-98 says the
> Trust must "never panic": rather than open dozens of collections in one month, the trustees declare a **disaster window** that sets
> **at most N claims a month** to be committed into a cycle; approved claims beyond N stay approved and are committed in a later
> month. The declaration needs **two different trustees** (one proposes, a second confirms — each with step-up), is audited, emits
> `disaster.declared`, and shows as a banner across the admin app. The story's load-bearing promise is the **governance-throttling,
> ⛔ policy-suspension invariant**: the window can only **hold back** an otherwise-committable claim. It can ⛔ approve, ⛔ skip a check,
> ⛔ waive consent, ⛔ silence an audit line, ⛔ touch money or reconciliation, ⛔ switch off a CI gate. A new CI gate plus a live-DB
> property test prove what they cover, and the README states the philosophy.
> ⛔ Member-comms framing (Story 14.2). ⛔ Any change to the fixed per-Pool amount (FR-98: "not raised reactively"; the ratified
> emergency route `-124` is untouched). ⛔ Class C job pausing (architecture job classes — not asked by any AC; recorded, ⛔ built).
> ⛔ New family-facing copy (PQ2). ⛔ Any order for held-back claims presented as ruled (PQ1). ⛔ A maximum hold (PQ3).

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
| PRD addendum RA-16 | rejected SC-10 because *"Forcing a target pool size requires throttling claims, which is morally problematic."* | Spec prose — in TENSION with FR-98; ⛔ ruling reconciles them (E2 of PQ1) |
| PRD addendum RA-14 | rejected *"rare-context member prioritization"* — *"Equal treatment … Fairness."* | Spec prose — bears on PQ1 |
| PRD FR-13 | *"N is determined at freeze and immutable thereafter for that cycle."* | Spec prose — the cap acts BEFORE the freeze; a frozen cycle is ⛔ touched |
| PRD SM-C4 | *"Do not raise the per-pool amount reactively when collection is below target."* | Spec prose — N7 |
| `2026-08-16-123` cl.2–5 | the emergency-amount attestor is *"an actor holding `pool.fixed_amount_emergency` at this Pariwar (key-as-credential)"*; *"submitter-distinctness is NOT part of the ruling"*; the ≥ 2 floor *"is NOT the Deed quorum"* | ⭐ Trustee-ratified — the nearest precedent for "≥ 2 trustees"; DL4 goes STRICTER (two authenticated signers), ⛔ looser |
| `2026-08-16-124` cl.8 | *"the emergency mechanism REMAINS and bypasses the 90-day notice"* | ⭐ Trustee-ratified — this story ⛔ touches the amount, ⛔ blocks this route |
| `2026-08-14-109` cl.8 | *"THE TRUSTEE DECIDES; AN AUTHORISED ADMINISTRATOR EXECUTES … must be enforced by a permission grant and/or a caller precondition, ⛔ never by a routing rule alone."* | ⭐ Trustee-ratified — DL5's key is the mechanism |
| `2026-10-10-305` §1 (c) | the final vote (`cycle.freeze`) and R9 vote are cast by *"Pariwar Admins acting as Trustee-Lite"* | Author-commit (factual) — DL5 holders |
| `2026-09-08-210` cl.2 | ⛔ delegated: *"anything touching `PERMISSION_CATALOG_VERSION`, a role, or a permission key"* | ⭐ Trustee-ratified — the key needs its own entry |
| `2026-09-04-195` cl.2 | a key is *"⛔ not minted inside a build story. Minting moves `PERMISSION_CATALOG_VERSION`, which is a governance act."* — in practice minted by BigDev author-commit (`-228`, `-421`) | Author-commit — Task 0.4 |
| Niyamavali §4.1 / §1.2 / §5.3 / §5.4 R9(A) / §4.2 / §4.5 | Pool opened by the Board or its delegates on a verified event (no time limit stated); no fixed or minimum sum; trustee discretion; **same-date deaths: priority to the higher support/contribution record**; amount changes only on notice or recorded emergency; no shortfall framing | DRAFT rulebook — paraphrased; R9(A) is PQ1's ONE FACT |
| Deed Cl. 10(a) / 19(b) | the Board *"may"* open a Pool; quorum one-half of Trustees or two, whichever is higher | DRAFT deed — DL4 ⛔ claims to be the Deed quorum (as `-123` cl.4–5) |
| `docs/degradation-policy/surface-inventory.md` (Disaster-window surfaces) | *"Cross-link from the disaster-window framework when authored."* | Owed to THIS story — AC10 |
| `docs/backup-engineer/scope-of-work.md` row 13; `docs/knowledge-transfer/on-call-playbook.md` | *"Member-mass-event posture is trustee-declared per Story 14.1; engineer-side activation is forbidden"*; *"trustee-class disaster declaration per Story 14.1"* | Routing notes left FOR this story (footgun #9) — N6, AC10 |

⛔ **No ruling covers** (grepped at the pin — E4 of the PQ notes carries the commands): a cap on claims per cycle or month, any value
of N, the meaning of "queue rollover", the order of held-back claims, how long a family may wait, what a held-back family is told, who
may declare or end a window, or how FR-98 sits beside RA-16.

## 📜 Policy meaning (AI-10-1)

**This story INTRODUCES a predicate that gates WHEN a family receives a benefit** — *"this approved claim is committed into this
month's cycle only while the month's disaster-window budget is not used up"* — a conjunct on the existing commit predicate. It changes
⛔ predicate on WHETHER anyone is eligible or HOW MUCH anyone pays.

What it MEANS to a member, in their terms: *"If many members die in a disaster, the trustees may decide together that only a set
number of families' support collections open each month; every approved family's collection still opens in a later month, unless
their claim is looked at again exactly as it can be today; the order in which waiting families are served is for the Trustee Panel to
set. Nobody's eligibility, and nothing about what members give, changes."*

**⚠ What the sentence deliberately does ⛔ promise:** a maximum wait (⛔ built — trustees choose N and the window's length, and successive
windows can extend a hold; PQ3); the ORDER in which waiting families are served (PQ1); what a waiting family is told (PQ2). **⚠ And a
held claim stays reversible for longer:** `state_trustee_approved` is *"still reversible by R9"* (`claim/one-payment-per-death.ts`
header), and a correction return or the closure of a paid death can still reach it — a hold lengthens that exposure. The PQ notes say so. **⚠ And one effect the
Panel must see** (FR-14 / the 7.4 assignment: each member pays into exactly one pool per cycle, so pool size ≈ members ÷ pools): a
smaller N makes each opened collection **larger** and each held-back family's wait **longer** — the cap trades time for amount; it
does ⛔ lower what any member pays in a month.

**Checked against the Niyamavali** (git-ignored copy, read 2026-12-15): §4.1 (a Pool is opened on a verified event) — CONSISTENT
**by silence only**: it states no time limit, so it neither permits nor forbids a delay (PQ3 is where a limit would be set); §1.2 (no fixed sum promised) — CONSISTENT; §5.3 R5(D) (trustee discretion) — CONSISTENT; §4.2 (amount changes only on
notice or emergency) — ⛔ touched; §4.5 (no shortfall framing) — ⛔ touched (no copy); **§5.4 R9(A) (same-date deaths: priority by
record) — SPEAKS TO ORDER, and a disaster is exactly deaths on the same date ⇒ ⛔ decided here, routed as PQ1.** Result: ⛔ clause
forbids a cap; one clause bears on the order and goes to the Panel.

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
- **N4 — TWO PEOPLE, PROVEN.** A window is active only after two DIFFERENT authenticated actors holding `disaster.declare` at that
  Pariwar have each signed with step-up; distinctness is enforced by the DATABASE, ⛔ only by the handler.
- **N5 — READ AT THE INSTANT.** The commit reads the window as it stood at its own commit instant (inside its tx), and RECORDS which
  window and which claims it held on the commit row — replay and audit never re-derive it from "now".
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
- **N9 — NO WINDOW ⇒ BYTE-IDENTICAL PATH.** With no active window the commit selects, locks, re-checks, orders and commits exactly as
  at the pin (regression-pinned).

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
- **G10** — Degraded mode (5.8) is ONE signer although `docs/degradation-policy/README.md` says *"≥2 trustees acting as a quorum"* — a
  policy-vs-built gap to ⛔ copy.
- **G11** — RBAC: `packages/domain/src/rbac/permissions.ts` `PERMISSION_CATALOG_VERSION = 70`, 105 `SEED_PERMISSION_KEYS`, key regex
  `^[a-z0-9_]+\.[a-z0-9_]+$`; holders in `rbac/roles.ts` (`defaultRoleBundles`; `super_admin` derives every key); pins in
  `packages/domain/tests/rbac/permissions.test.ts` (`toBe(70)`, `toHaveLength(105)`), `tests/rbac/roles.test.ts`,
  `apps/api/tests/unit/rbac-hook-authorizations.test.ts`. ⛔ `disaster.*` key exists.
- **G12** — Events: `packages/events/src/registry.ts` (112 entries, `{type, description, schema}`, schemas imported from
  `@twt/domain/<module>/events.ts`); domain writers insert into `eventsLog` directly (`alert/project.ts`) — the domain must ⛔ import
  `@twt/events`. ⛔ `disaster.*` event exists.
- **G13** — Feature flags (`packages/domain/src/feature-flags/registry.ts`, 8, all off) must be mirrored in `governance_boundary.yaml`,
  whose permitted `kinds` are ONLY `member_flow`, `provider_selection`, `channel_routing` — a new kind *"is itself a bar expansion and
  needs the same attestation"*. ⇒ ⛔ flag kind fits a trustee declaration (DL7), and N6 forbids one anyway.
- **G14** — `governance_boundary.yaml` `prohibited` roots: `domain/src/audit`, `rbac`, `consent`, `packages/validity-service/src`,
  `contribution`, `scripts`, `pool`, `claim`, `apps/api/src/middleware`, `modules/rbac`, `geo-tree` — ⚠ `packages/domain/src/reconciliation`
  is ⛔ a root. That gate is about FLAGS; it does ⛔ cover a declaration read (gate scope = semantics, [[feedback_gate_scope_semantic_coverage]]).
- **G15** — Gates already standing guard over the five areas: audit — governance-boundary (a), `access-wrapper-invariants` invariant 3
  (`withCompensatingAudit` on claim/channel surfaces); consent — governance-boundary (b), `partner-boundary-invariant`; validity —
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

## Build decisions — PROPOSED (BigDev answers at Task 0.2; ⭐ = recommended)

- **DL1 — The throttle sits in the commit, and a held claim stays approved (⭐ Recommended).** `commitCycleFreeze` reads the active
  window and stops committing once the month's budget is reached; held claims are untouched (N3). **Basis (§0):** G2–G4 — the commit is
  the only spawn point and already "rolls over" what it does not take. *Not chosen:* (b) a new `held_by_disaster_window` claim state —
  touches the claim reducer, the `claim-state-invariant` gate and every reader, for no gain; (c) throttling at pool spawn or alert open —
  `claim.approved` is already emitted by then, so the family's record would say "committed" for a claim with no pool.
- **DL2 — The monthly budget (⭐ Recommended).** Per Pariwar, per IST month (`deriveFreezeMonth`): `remaining = monthly_claim_cap −
  Σ cardinality(committed_claim_ids)` over this Pariwar's commits in the same IST month whose `committed_at ≥ max(activated_at,
  effective_from)` of the window **or of any window it superseded in an unbroken chain** — ⭐ a superseding window INHERITS the month's
  usage (cap 2, two committed, superseded to cap 3 ⇒ one more this month, ⛔ three). Pinned by a leg. Taken under `pg_advisory_xact_lock(hashtext('disaster.commit:' || pariwarId))` (own namespace) **only on the window path**.
  The commit row gains three NULLABLE columns: `disaster_window_id`, `disaster_budget_before` (int), `held_claim_ids` (uuid[]). **Basis:**
  G1, G5; a declaration never penalises commits made before it existed. *Not chosen:* (b) count the whole month including pre-window
  commits — a window declared on the 20th could open with a zero budget; (c) a rolling 30-day window — a second definition of "month".
- **DL3 — Two-phase commit on the window path (⭐ Recommended).** Phase 1: SELECT candidates in the **priority order** (DL3/PQ1),
  ≤ 500; acquire per-claim locks and run every re-check in **UUID order** (unchanged lock discipline, TR4), collecting the candidate
  set WITHOUT emitting. Phase 2: walk that set in priority order; **immediately before each commit, re-run `readPaymentCommittedClaim`**
  (G19) — a claim that fails it is skipped and kept and uses ⛔ budget; commit (emit `claim.approved`, write the decision row) until
  `remaining` is used; record the rest of the passing claims in `held_claim_ids`. The priority order is ONE pure, pinned function `orderClaimsForDisasterBudget` —
  built to PQ1's ⭐ option B (earliest filed first: `claims.created_at`, tie `claim_case_id`) **as an interim, ⛔ a ruling**, swapped
  in one place if the Panel rules otherwise. **Basis:** N1, N9, G6. *Not chosen:* (b) apply the cap inside today's loop in UUID order —
  "which family waits" would be decided by a random id; (c) lock in priority order — re-opens deadlock analysis across the 6 lock sites.
- **DL4 — Propose + confirm by a DIFFERENT person (⭐ Recommended).** `pariwar_disaster_window_signatures(window_id, signer_actor_id,
  signer_display, role ∈ {proposer, confirmer}, signed_at)` with UNIQUE `(window_id, signer_actor_id)` and UNIQUE `(window_id, role)`;
  the window activates in the confirm tx when the second distinct signature lands. Both actions are step-up-gated. The ≥ 2 floor is
  recorded as ⛔ the Deed quorum (`-123` cl.4–5). **Basis:** G9, N4. ⚠ **Cost:** admin step-up is ⛔ deliverable in production today
  (`apps/api/src/deps.ts`: `adminStepUpDelivery: createLogStepUpDelivery({ revealForDev: !isProd })` — the roster's R4 deferral), so
  ⛔ window can be proposed, confirmed or ended in production until R4 is discharged — and the same is already true of the cycle-freeze
  commit this story throttles. Row `<ROW>` carries it (DL7). *Not chosen:* (b) the 7.5 shape (submitter lists a co-attestor) —
  capability, ⛔ assent (G9); (c) a quorum of the whole Pariwar's admins — a Panel matter and unbuildable without a roster of trustees.
- **DL5 — One key, `disaster.declare` (⭐ Recommended).** Covers propose, confirm, withdraw (pending) and end (active); dimension
  `pariwar`; holders `pariwar_admin` (Trustee-Lite, as `cycle.freeze`) + `super_admin` (derived). Catalog 70 → `<CAT>`, 105 → 106 keys.
  Minted by the Task 0.4 author-commit entry (instrument: `-210` cl.2 ⛔ delegated, so its own entry; precedent `-228`, `-421`; ⚠ `-195`
  cl.2 is about ONE specific key — cite it as an analogy, ⛔ as the rule). ⚠ **Cost:** `super_admin` derives the key, so two super-admin
  accounts can activate a window (N6's residual). *Not chosen:* (b)
  separate `disaster.declare` / `disaster.end` keys — no holder would differ; (c) `state_trustee` — holds no `pariwar` key (`-305`).
- **DL6 — The window's shape (⭐ Recommended).** Fields: `disaster_label` (free text 3–120, trimmed — ⛔ code branches on it, so ⛔ enum
  vocabulary to rule), `effective_from` (≥ now − 5 min, ≤ now + 30 days), `expected_duration_months` (1–12) ⇒ `expires_at =
  effective_from + months` (IST), `monthly_claim_cap` (1–500, N2, G7), `reason` (10–2000). Range rules are checked in the HANDLER
  (a registered domain error ⇒ 4xx), ⛔ only in the Zod body — a Zod failure is a 400 raised before the permission/step-up hooks
  (footgun #67 (g)); the DB CHECKs are the backstop. ⭐ At most ONE PENDING and ONE ACTIVE window per Pariwar — **two** partial UNIQUEs
  (pending: `activated_at IS NULL AND withdrawn_at IS NULL AND ended_at IS NULL`; active: `activated_at IS NOT NULL AND ended_at IS
  NULL`), so a replacement can be proposed while a window is active. Changing N or extending = a NEW window, two signers; the confirm tx
  ENDS the previous active window (`end_reason='superseded'`) BEFORE it sets `activated_at` on the new one. Ending early = ONE holder +
  reason (lifting a restriction is never a suspension). A pending proposal unconfirmed after 7 days can no longer be confirmed; the next
  propose closes it in its own tx (`withdrawn_at`, `withdraw_reason='proposal_stale'`), and the proposer or any holder may withdraw it
  earlier. Expiry is computed from time (as degraded mode) — ⛔ job, ⛔ event at expiry (TR8). ⚠ The 12-month bound and the 7-day
  staleness are SAFETY bounds that force a fresh two-signer act; they ⛔ promise a family anything — a maximum HOLD is PQ3. *Not chosen:* (b) open-ended windows — a forgotten window would hold
  families indefinitely; (c) a closed `disaster_type` enum — a vocabulary nobody has ruled.
- **DL7 — How "merged" stays "⛔ live" (⭐ Recommended: (a)).** (a) Grant `pariwar_admin` now; roster Row `<ROW>` gates the FIRST real
  declaration on PQ1, PQ2 and PQ3 being ruled, the README runbook read by the Panel, and admin step-up deliverable in production (R4
  discharged — DL4's cost) — merge ≠ go-live ([[project_not_in_production_merge_is_not_golive]]).
  ⚠ Cost: the guard is a roster row, ⛔ a mechanism. (b) Grant ONLY the derived `super_admin` until the rulings; a later author-commit
  adds `pariwar_admin`. Cost: a second catalog/role change and its test churn. ⛔ (c) a feature flag — G13 (no permitted kind) and N6.
- **DL8 — Events and audit (⭐ Recommended).** Domain events on stream `window_id`: `disaster.declared` (on activation — payload
  `window_id`, `pariwar_id`, `disaster_label`, `effective_from`, `expires_at`, `monthly_claim_cap`, both signers' ids, `supersedes`) and
  `disaster.ended` (`end_reason ∈ {ended_early, superseded}`, `ended_by`). Proposals and withdrawals are audit-only. Chain lines via
  `withCompensatingAudit`: `pariwar.disaster_window.proposed|confirmed|withdrawn|ended`. The commit keeps `admin_cycle_freeze.committed`
  unchanged in kind (its context is hashed — N8); the readable record is the commit row. ⭐ `CycleFreezeCommitResponse` gains
  `held_count` and `disaster_window_id` (nullable) so the trustee who presses Commit is TOLD how many were held. *Not chosen:* (b) a `cycle.throttled` event — the commit row already holds it.
- **DL9 — The CI gate (⭐ Recommended).** New `scripts/disaster-mode-invariant/` (README / lib / lib.test / check) + `ci-wiring.test.ts`
  (14.5 shape) — legs in AC8. Plus the live-DB property spec (AC7). *Not chosen:* (b) extend `governance-boundary` — it is a FLAG gate;
  bolting a declaration onto it blurs both (G14, [[feedback_gate_scope_semantic_coverage]]).
- **DL10 — Admin surfaces (⭐ Recommended).** (i) Page `/p/:pariwarId/disaster-window` (propose form, pending card with Confirm for a
  different signer / Withdraw, active card with End, history list). (ii) A CHROME banner in `RootLayout` for every Pariwar in the
  actor's scope with an active window (`GET /api/v1/admin/disaster-windows/active`, actor-scoped). (iii) The cycle-freeze pending view
  shows the throttle: cap, committed this month, remaining, and WHICH approved claims the next commit would hold. *Not chosen:* (b)
  banner on the cycle-freeze page only — the AC says "admin chrome".
- **DL11 — Docs (⭐ Recommended).** `docs/disaster-window/README.md`: the philosophy (AC's last line, verbatim intent), the N's in plain
  words, the runbook (declare, confirm, end, what the cycle-freeze page shows), what is ⛔ changed; cross-link from
  `docs/degradation-policy/surface-inventory.md` (owed), `on-call-playbook.md`, `scope-of-work.md` row 13.

## Panel questions (NON-BLOCKING for the build and the merge; they gate roster Row `<ROW>` — the first real declaration)

Written at Task 0.5 from the template, one note each (three notes), committed alone, status WRITTEN, ⛔ sent (BigDev sends). Clause ids, commands and
code go in each note's EVIDENCE section, ⛔ in the question.

- **PQ1 — When the trustees cap how many families' collections open each month, which waiting family goes first?**
  THE ONE FACT: your own rulebook already has a rule for deaths on the same day — priority to the member with the higher support /
  contribution record (R9(A)) — and a disaster is exactly that; but the PRD rejected ranking members by circumstance for "equal treatment".
  A — earliest death first; same-day deaths by R9(A)'s record. *Cost:* needs a defined "record" measure, and the death date is
  encrypted — read at every commit. B ⭐ — first filed, first served (the day the family's claim was filed). *Cost:* R9(A) is ⛔ applied;
  a family that filed late (grief, paperwork) waits longer. C — the order the trustees approved claims. *Cost:* a family's place depends
  on how fast staff worked. D — the trustees pick each month. *Cost:* discretion invites the appearance of favour; more screens.
  ⚠ B's further cost: a claim filed EARLIER but approved AFTER a hold goes ahead of the held families — "first filed", ⛔ "first held".
- **PQ2 — What is a family whose approved claim is being held to a later month told, and by whom?**
  THE ONE FACT: Task 0.1 traces what the family's app and any SMS show TODAY for an approved claim that is not yet committed; the note
  leads with it (⛔ written before it is traced). Options are drafted from that fact (e.g. A — nothing new: they see what they see today;
  B ⭐ — a plain message that their claim is approved and will open in turn, without a date; C — the expected month). 14.1 builds ⛔
  family copy whatever the answer; the ruling becomes a row for 14.2 or a follow-up.
- **PQ3 — Is there a longest time a family may be held before their collection must open?**
  THE ONE FACT: nothing in the rulebook, the deed or any ruling limits how long the Trust may take to open a collection; the trustees set
  the monthly number and the window's length, and a new window can follow the last — so a hold has ⛔ built-in end. A — no limit; the
  trustees judge each window (*Cost:* a family can wait many months with nothing to point to). B ⭐ — a stated longest hold (e.g. a number
  of months), after which a held claim is committed regardless of the cap (*Cost:* in a large disaster the cap is overridden and the
  pacing the window exists for is lost for those families). C — a longest hold that, when reached, needs a fresh Panel decision rather
  than automatic commit (*Cost:* one more act at the worst time). 14.1 builds ⛔ limit; a ruling for B or C becomes its own row.
- **Every PQ note also states** (template "What is at stake"): successive windows can extend a hold indefinitely; a held claim stays
  reversible (R9, correction, paid-death closure) for as long as it is held; and the time-for-amount trade in the Policy meaning note.

## Acceptance Criteria

1. **AC1 — The declaration record (DL4, DL6, N2, N4).** Migration `<MIG>` creates `pariwar_disaster_windows` (`window_id` uuid PK,
   `pariwar_id`, `disaster_label`, `effective_from`, `expires_at`, `monthly_claim_cap` CHECK 1..500, `reason`, `proposed_at`,
   `activated_at` NULL, `withdrawn_at` NULL, `ended_at` NULL, `ended_by_actor_id` NULL, `end_reason` NULL CHECK in
   (`ended_early`,`superseded`), `superseded_by_window_id` NULL, `created_at`) with RLS on `pariwar_id` (copy the `0050` degraded-mode
   policy), the TWO partial UNIQUEs of DL6 (one pending, one active per Pariwar; expiry at read time — TR8), `withdraw_reason` NULL
   CHECK in (`withdrawn`,`proposal_stale`), and `pariwar_disaster_window_signatures` (UNIQUE `(window_id, signer_actor_id)`, UNIQUE `(window_id, role)`, FK to the window,
   `signer_display` NOT NULL — the R5 snapshot, fail closed on a missing name). The domain module `packages/domain/src/disaster-window/`
   exports `proposeDisasterWindow`, `confirmDisasterWindow`, `withdrawDisasterWindow`, `endDisasterWindow`,
   `getActiveDisasterWindow(db, pariwarId, at)` (active ⇔ `activated_at ≤ at`, `effective_from ≤ at < expires_at`, not ended/withdrawn
   before `at`). Legs proven RED: a second signature by the SAME actor (23505 on the unique — SAVEPOINT, assert SQLSTATE + constraint
   name — [[project_domain_limit_clamp_and_savepoint_retry]]); cap 0 and 501 (23514); a confirm on a stale (> 7 days) proposal; a second PENDING per Pariwar (23505); a supersede — propose
   while active, confirm ⇒ old `ended_at` + `superseded`, new active, ⛔ two active at any instant (proven RED by swapping the confirm tx's
   order); a stale pending closed by the next propose. `getActiveDisasterWindow` binds `pariwar_id` EXPLICITLY in its WHERE (⛔ relying
   on RLS — jobs run BYPASSRLS, footgun #83 (b); 14.2's dispatcher will call it from `apps/jobs`).
2. **AC2 — Routes, RBAC, step-up (DL5).** `apps/api/src/modules/disaster-window/` (degraded-mode shape): `POST
   /api/v1/p/:pariwarId/admin/disaster-windows` (propose), `POST …/:windowId/confirm`, `POST …/:windowId/withdraw`, `POST
   …/:windowId/end`, `GET …/disaster-windows` (history), `GET /api/v1/admin/disaster-windows/active` (actor-scoped, every Pariwar the
   actor holds `disaster.declare` or `cycle.freeze` in). Chain `[adminSession, scope, requirePermissionHook(deps, 'disaster.declare',
   { dimension: 'pariwar' }), requireStepUp(deps, 'disaster_window_declare')]` on propose/confirm/end/withdraw. The actor-scoped active
   read returns `[]` (⛔ 403) for an admin holding neither key anywhere — it is fetched on EVERY admin page — and filters to each Pariwar
   the actor holds; re-examine `requireGlobalOrAnyPariwarPermission` (`apps/api/src/modules/rbac/index.ts`) before using it, as its own
   comment asks, ⛔ widen it silently. Cross-Pariwar ids ⇒ 404 ⛔ 403. Distinct-signer refusal is a
   registered domain error ⇒ 409 (an unregistered error becomes a 500). Catalog `<CAT>`, 106 keys, holder pins updated; the
   new module added to `access-wrapper-invariants` invariant-3 roots (TR12); OpenAPI entry in
   `emit-openapi.ts`; contracts `packages/contracts/src/disaster-window/` (`.strict()`, snake_case).
3. **AC3 — Events and audit (DL8, N8).** `disaster.declared` / `disaster.ended` schemas in `packages/domain/src/disaster-window/events.ts`,
   registered in `packages/events/src/registry.ts` (count 112 → 114) with a registry-coverage test; emitted in the same tx as the state
   change. Four chain actions written via `withCompensatingAudit`, whose INTENT line commits first on its own pool: a failed write
   leaves ⛔ window row and exactly the intent line plus its `${action}_rolled_back` line (`audit/compensating.ts`) — assert that pair.
4. **AC4 — The throttle at the commit (DL1–DL3, N3, N5).** On the window path `commitCycleFreeze` takes the Pariwar advisory lock, reads
   `getActiveDisasterWindow(…, committedAt)` inside the tx, computes `remaining`, runs DL3's two phases (Phase 2 re-runs the payment re-check before each commit — G19, TR2), and writes `disaster_window_id`,
   `disaster_budget_before`, `held_claim_ids` on the commit row. If `remaining = 0` and claims are committable, the commit returns a
   typed `DisasterBudgetExhausted` outcome (⛔ an empty `cycle_freeze_commits` row, ⛔ a pool spawn with N = 0 — G7) and writes an audit
   line. Held claims are unchanged; the next commit in the next IST month takes the committable claims in priority order — held or new
   (under interim option B a claim filed earlier but approved later goes first — PQ1's cost). Live-DB legs:
   cap 2 with 5 committable ⇒ 2 committed, 3 held, recorded; a second commit the same month ⇒ exhausted; a supersede to cap 3
   mid-month ⇒ exactly ONE more that month (DL2 inheritance); a legacy two-voted pair of ONE death in one windowed run ⇒ exactly one
   committed, the other skipped and ⛔ counted (proven RED by removing the Phase-2 re-check — G19); the next month ⇒ next 2 in
   order; window ended mid-month ⇒ all remaining committed; **two concurrent commits** on two connections ⇒ total committed ≤ cap
   (proven RED with the advisory lock removed — TR3).
5. **AC5 — No window, no change (N9).** With no active window, a fixture of mixed candidates yields the identical committed set, order
   of emitted `claim.approved` events, decision rows and commit row (new columns NULL) as the pinned algorithm — a regression spec run
   against both paths.
6. **AC6 — The cycle-freeze view shows the throttle (DL10 iii).** The pending GET response gains `disaster_throttle: null | {window_id,
   monthly_claim_cap, committed_this_month, remaining, would_hold_claim_ids}` (contracts + OpenAPI + admin render). ⚠ `would_hold` is a
   preview computed without locks — labelled as such; the commit is the authority — and it EXCLUDES claims the commit would skip
   (`routedToR9`, `underCorrection` and the other re-check failures the voted bucket in `cycle-freeze-read.ts` still lists), or it names
   skipped families as "held". ⚠ The response schema is `.strict()` — grep and update every exact-shape pending-response spec (name them
   in the Debug Log).
7. **AC7 — The subtractive property, live (N1, N2, N7).** A live-DB spec seeds candidates that each fail ONE re-check (state change, R9,
   correction, suspicion appeal, ground inspection, membership check, paid death) plus committable ones; for caps 1..k and with no
   window it asserts: committed(window) ⊆ committed(none); every failing candidate is skipped under every cap; each committed claim has
   exactly one `claim.approved` and one `phase='commit'` row; ⛔ held claim changed state, emitted, or got a decision row; ⛔ row in any
   money table changed (`pools.fixed_amount`, pool-bound payments, reconciliation) across the run; ⛔ `events_log` row UPDATEd or
   DELETEd (epic must-not-suspend (b), Story 1.3) and migration `<MIG>` touches ⛔ `events_log` or its triggers. The property is stated
   over ≤ 500 candidates (N1, TR5) and says so. Each assertion proven RED by a
   mutant (e.g. commit held claims; skip the membership re-check when a window is active).
8. **AC8 — The CI gate (DL9, N6, N7; the epic's prohibited (a)–(e)).** `scripts/disaster-mode-invariant/` fails if: **(i) reach** —
   any file outside an explicit allowlist (`packages/domain/src/disaster-window/**`, the domain barrel `packages/domain/src/index.ts`,
   `claim/state-trustee-decision-persist.ts`, `claim/cycle-freeze-read.ts`, `packages/contracts/src/disaster-window/**` and the contracts
   barrel, `packages/contracts/scripts/emit-openapi.ts`, `apps/api/src/modules/disaster-window/**`, `apps/api/src/server.ts`, the
   cycle-freeze pending handler, `packages/events/src/registry.ts`, `apps/admin/src/modules/disaster-window/**`, `apps/admin/src/router.tsx`,
   `apps/admin/src/routes/RootLayout.tsx`, tests) imports from `disaster-window` — the README names 14.2's `apps/jobs` dispatcher as the
   expected extension, added BY 14.2 with its own review (footgun #25); **(ii) prohibited roots** — a `disaster`-module import or a `disaster_window` / `disasterWindow`
   identifier appears under `packages/domain/src/{audit,consent,contribution,reconciliation,rbac,wa-opt-in,telegram-opt-in,
   terms-and-conditions,validity-cache}`, `packages/validity-service/src`, `apps/api/src/modules/{wa-opt-in,telegram-opt-in,terms,
   member-validity}`, `apps/api/src/middleware`, `scripts/` (other than this gate) or `.github/workflows/` (no `if:` may name it); **(iii) no switch** — ⛔
   `process.env` / feature-flag read / config import inside `disaster-window/**` (N6); **(iv) no money** — ⛔ import of pool amount,
   contribution, pool-bound-payment or reconciliation modules inside `disaster-window/**` (N7). `lib.test.ts` plants a positive control
   per leg and every leg is proven RED; `ci-wiring.test.ts` pins the job (STEP block, ⛔ `if:` / `continue-on-error`, scripts in
   `package.json` and `ci-local.sh`). ⚠ Wording: the README and the closure say what the gate SCANS and what the AC7 spec EXECUTES —
   ⛔ "cannot be disabled" (14.4 CR-14.4-2).
9. **AC9 — Admin surfaces (DL10).** Page + router + client/hooks per the degraded-mode pattern; nav link in `TopBar` UNGATED inside a
   Pariwar context (the session carries only `nationalGrants` — `RootLayout.tsx`: a Pariwar grant is ⛔ in it, so a grant check would
   show the link to `super_admin` alone; the server's 403 is the gate); the confirm button hidden for the proposer (server refuses
   anyway); a chrome banner component (`role="status"` — polite; assertive `role="alert"` is for degraded infrastructure, and a declared
   window is not an emergency of the UI)
   mounted once in `RootLayout`, listing Pariwar, cap, and expiry; copy passes `microcopy.yaml` (⛔ "receipt"/"report"/"invoice" in copy,
   test ids or comments — [[project_microcopy_gate_scans_admin_code]]); Vitest + Testing Library legs for propose → pending → confirm
   (different user) → active banner → end.
10. **AC10 — The philosophy and runbook (DL11).** `docs/disaster-window/README.md` exists with: *"TWT's institutional safeguards persist
    under operational stress; disaster mode adjusts pacing and framing, never the foundations"*; N1–N9 in plain words; the runbook; what
    the window does ⛔ do (amount, comms — 14.2, Class C jobs, family copy — PQ2); the three cross-links are added.
11. **AC11 — Governance records (Task 0).** Decision `<DEC>` (author-commit: DL1–DL11 as answered, the key minted, Policy meaning
    sentence, supersedes ⛔ ratified text) committed ALONE first; PQ1, PQ2 and PQ3 notes WRITTEN, ⛔ sent; roster Row `<ROW>` (first
    real declaration waits on PQ1, PQ2, PQ3, the README read by the Panel, and R4 — admin step-up deliverable in production); ledger line + row flip.
12. **AC12 — Green on a fresh database.** `ci:local` on a FRESH container (⛔ :5432 — [[project_prepush_hook_inherits_5432]]) all jobs
    green, the new gate included; mutants recorded in the Debug Log (`scripts/run_code_mutants.py` shape).

## Tasks / Subtasks

- [ ] **Task 0 — Governance FIRST, ⛔ code** ([[feedback_governance_commits_precede_implementation]])
  - [ ] 0.1 `git fetch origin`; confirm `8edd47c2` is an ancestor of HEAD — if `origin/main` moved, rebase (backup branch first);
        `git diff --name-only 8edd47c2 origin/main -- apps packages scripts docs` — re-derive G1–G19 for any path named here; read every
        new decision (`git log 8edd47c2..origin/main -- .decision-log.md`) ([[feedback_check_later_rulings_before_calling_unruled]]). READ
        LIVE `<DEC>` `<MIG>` `<ROW>` `<CAT>` across every ref and worktree. **Trace for PQ2:** what the family's app, the claim-status
        endpoint and any SMS show for a claim in `state_trustee_approved` that is not yet committed — paste the paths and copy keys.
        `ListAgents` + `git branch --show-current` before every commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [ ] 0.2 ⭐ **STOP — HUMAN.** Put DL1–DL11 to BigDev (each answerable alone). Record the answers VERBATIM in the Debug Log, then AMEND
        the N's, ACs and these Tasks to the answers as given — a PROPOSED default left standing in an AC gets built
        ([[feedback_spec_edits_must_propagate_to_tasks]]). ⛔ Infer or "take as recommended" an answer BigDev did not give. Re-rank any DL
        a later finding changes ([[feedback_re_rank_options_after_validate_findings]]).
  - [ ] 0.3 Re-run the §0 gate on anything new from 0.1/0.2 — a mixed question is two questions.
  - [ ] 0.4 Decision `<DEC>` — AUTHOR-COMMIT, next free number READ LIVE: DL1–DL11 as answered; `disaster.declare` minted (catalog
        `<CAT>`) citing `-210` cl.2 as the instrument (`-195` cl.2 as an analogy only); the Policy meaning sentence; supersedes ⛔ ratified text; PQ1–PQ3 named as open.
        Stage in the scratchpad, insert above the newest `^### Decision ` (anchor on a line start — the preamble quotes the heading),
        verify additive-only, commit ALONE ([[project_decision_log_writes_user_inserted]] — stage, try, verify; ask once on a refusal).
  - [ ] 0.5 PQ1, PQ2 and PQ3 — three routing notes from the template (`trustee-panel-routing-note-2026-12-NN-14-1-held-family-order.md`,
        `…-14-1-held-family-told.md`, `…-14-1-longest-hold.md`), plain question → ONE FACT → options with costs → recommendation → stakes → trust → plain English →
        EVIDENCE (E4 commands RUN before commit). Show BigDev the Hindi gloss of any member-facing sentence first
        ([[user_bigdev_reads_hindi_member_copy]]). Committed alone, WRITTEN, ⛔ sent.
  - [ ] 0.6 Records: `grep -n -i "disaster\|14\.1\|14-1\|throttl" _bmad-output/implementation-artifacts/deferred-work.md` (paste the
        command and its hits — footgun #60 (a)); roster Row `<ROW>` (DL7); ledger line + row `ready-for-dev → in-progress`
        ([[project_sprint_status_safe_prepend]] — read first, size guard, `yaml.safe_load`, row count).
- [ ] **Task 1 — Schema + domain (AC1)**
  - [ ] 1.1 Migration `<MIG>` (both tables, RLS, CHECKs, partial uniques; the three NULLABLE `cycle_freeze_commits` columns — TR6); journal
        entry; Drizzle schema files under `packages/domain/src/schema/`.
  - [ ] 1.2 `packages/domain/src/disaster-window/` — `persist.ts` (propose/confirm/withdraw/end under
        `pg_advisory_xact_lock(hashtext('disaster.window:' || pariwarId))`), `active.ts` (`getActiveDisasterWindow`), `events.ts`, `errors.ts`
        (registered), `index.ts`; supersede on activation in the confirm tx.
  - [ ] 1.3 Unit + live-DB tests incl. the RED legs; RLS/FK/partial-unique policy-regression spec (6.14 shape).
- [ ] **Task 2 — Permission key (AC2)** — append `disaster.declare` with its header paragraph to `permissions.ts`; bump
      `PERMISSION_CATALOG_VERSION`; holders in `roles.ts` per DL5/DL7; update the three pin tests.
- [ ] **Task 3 — Events + audit (AC3)** — registry entries + coverage test; chain actions; tx-atomicity legs.
- [ ] **Task 4 — The throttle (AC4, AC5)**
  - [ ] 4.1 `orderClaimsForDisasterBudget` (pure, pinned vector test, doc-comment naming PQ1 as OPEN and the interim choice).
  - [ ] 4.2 Window path in `commitCycleFreeze` (DL2 lock + DL3 two phases, Phase-2 payment re-check — G19); the no-window path
        textually untouched where possible; `one-payment-per-death.spec.ts` stays green unedited.
  - [ ] 4.3 `DisasterBudgetExhausted` outcome → handler maps to a 409 with a plain reason; ⛔ trigger fired, ⛔ commit row; a retry with
        the same `commit_id` after the month turns is a normal commit (idempotency is on the ROW, and none was written). `CycleFreezeCommitResponse`
        gains `held_count` / `disaster_window_id` (DL8).
  - [ ] 4.4 AC4 live legs incl. the two-connection race; AC5 regression spec.
- [ ] **Task 5 — Cycle-freeze preview (AC6)** — `cycle-freeze-read.ts` + contracts + OpenAPI + admin render.
- [ ] **Task 6 — Subtractive property spec (AC7)** with mutants.
- [ ] **Task 7 — CI gate (AC8)** — `scripts/disaster-mode-invariant/`, root scripts, `ci.yml` job, `ci-local.sh`, `ci-wiring.test.ts`;
      every leg's positive control and mutant.
- [ ] **Task 8 — API module (AC2)** — routes/handlers/composition registered in `server.ts`; route tests (404 cross-Pariwar, step-up,
      distinct signer 409, stale 409, withdraw/end); the new module is OUTSIDE `claim-adjudication-human-actor-invariant` (explicit
      per-file list — TR11) and is ADDED to `access-wrapper-invariants` invariant-3 roots with a `lib.test` pin (TR12).
- [ ] **Task 9 — Admin (AC9)** — page, route, client/hooks, TopBar link, chrome banner, tests, microcopy.
- [ ] **Task 10 — Docs (AC10)** — README + three cross-links.
- [ ] **Task 11 — Close (AC12)** — `ci:local` on a fresh container; mutants recorded; story Status `review`; ledger line; File List.

### Review Findings

_(none yet)_

## Dev Notes

### Traps

- **TR1 — The cap goes AFTER every re-check, never before.** Counting budget at the SELECT `.limit()` lets a claim that fails a re-check
  consume a place — and tempts a "fast path" that skips re-checks. Phase 1 re-checks ALL; Phase 2 caps.
- **TR2 — Phase 1 must emit NOTHING — and that silently disables the in-run payment rule.** `claim.approved` and the decision row are
  Phase 2 only (a held claim with an emitted event is a family told "committed" with no pool). But the one-payment-per-death skip works
  only because earlier commits in the run are already written (G19): with nothing written in Phase 1, BOTH claims of one death pass. ⇒
  Phase 2 re-runs `readPaymentCommittedClaim` immediately before each commit; a failure is skip-and-keep and costs ⛔ budget.
- **TR3 — The month's count needs the Pariwar lock.** Without it, two concurrent commits both read `remaining = 2` and commit 4. Prove the
  race RED with the lock removed ([[project_row_lock_waiters_need_recursive_blocking_walk]] — scope the race leg to its holder).
- **TR4 — Lock order stays UUID.** Select in priority order, then sort the selected ids by UUID before `acquireTrusteeLock`; commit in
  priority order after. Changing lock order re-opens deadlock analysis across 6 call sites (G6).
- **TR5 — ≤ 500 candidates are selected IN PRIORITY ORDER on the window path** — selecting by UUID then sorting would serve the
  "earliest" of a random 500.
- **TR6 — `cycle_freeze_commits` columns are NULLABLE and the no-window path writes NULL.** Traced: the table has ⛔ trigger — RLS plus
  `GRANT SELECT, INSERT, UPDATE` to `twt_app` (migration `0062`). ⚠ So `held_claim_ids` is UPDATE-able by the app role — ⛔ describe it
  as immutable; if immutability is wanted, that is a new guard (DL decision at 0.2, ⛔ a silent add).
- **TR7 — Time.** `effective_from` / `expires_at` are instants; "month" is IST via `deriveFreezeMonth`; tests read `today` from the DB
  ([[project_ist_vs_utc_test_date_window]]); a test that ties clock ticks needs explicit timestamps ([[index_ci_and_db_tests]]).
- **TR8 — The partial unique cannot see expiry** (`now()` is not immutable). A live-but-expired window must not block a new proposal:
  propose closes an expired window (`ended_at = expires_at`, `end_reason` NULL ⇒ add `'expired'` to the CHECK, or treat expiry purely at
  read time and exclude expired rows by setting `ended_at` lazily in the propose tx — decide in 1.2 and record it).
- **TR9 — RLS.** Copy degraded mode's policy; the actor-scoped `GET /admin/disaster-windows/active` reads across Pariwars — do it per
  Pariwar inside each scope tx, ⛔ by bypassing RLS.
- **TR10 — Domain ⛔ contracts.** The domain can never call a contracts helper ([[project_contracts_domain_bundle_boundary]]); constants
  shared by both (cap bounds) live in the domain and the contract imports them, or are duplicated with a lockstep test (14.5 shape).
- **TR11 — The adjudication gate.** Traced: `claim-adjudication-human-actor-invariant/check.ts` scans an explicit per-file list ⇒ the new
  module is OUTSIDE it. The throttle's change to `commitCycleFreeze` is covered by AC7, ⛔ by that gate. ⛔ Silently widen its floor.
- **TR12 — `access-wrapper-invariants`** scans explicit roots (`CHANNEL_ROOTS` — degraded mode is there — and `CLAIM_ROOTS`); the new module
  would be ⛔ scanned unless ADDED. Add `apps/api/src/modules/disaster-window` and `packages/domain/src/disaster-window` to the invariant-3
  roots with a `lib.test` pin.
- **TR17 — The commit's in-run state.** Anything added to the commit loop that reads "what was committed this run" must read the TX (as
  `readPaymentCommittedClaim` does), ⛔ an in-memory list built in Phase 1.
- **TR13 — A comment quoting a pinned call retargets a first-occurrence pin** — the wiring pin reads the job's STEP block
  ([[project_source_pin_first_occurrence_comment_trap]]).
- **TR14 — Markdown `**…**` inside a JSDoc can close it** (`**/`) ([[project_markdown_emphasis_closes_jsdoc]]).
- **TR15 — `vitest -t` is a regex** — a name with `(a)` matches nothing and exits 0 ([[project_vitest_t_filter_regex_false_green]]).
- **TR16 — Say "proven RED" only for legs actually mutated** ([[feedback_say_proven_red_only_for_legs_actually_mutated]]); a
  post-SAVEPOINT assertion is vacuous unless it asserts the reason and a control ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]).

### What this story does ⛔ do

- ⛔ member-comms copy or cadence (14.2); ⛔ family-facing copy (PQ2); ⛔ change to `fixed_amount` or the `-124` emergency route;
  ⛔ Class C job pausing; ⛔ new claim state or event; ⛔ automatic or scheduled commit; ⛔ feature flag; ⛔ ordering presented as ruled;
  ⛔ maximum-hold rule (PQ3); ⛔ change to R9 voting or the Niyamavali.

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
- Updated: `claim/state-trustee-decision-persist.ts` (`commitCycleFreeze`), `claim/cycle-freeze-read.ts`,
  `schema/cycle_freeze_commits.ts`, `contracts/src/claims/cycle-freeze.ts`, `claims.cycle-freeze.handlers.ts`, `rbac/permissions.ts`,
  `rbac/roles.ts`, `events/src/registry.ts`, `apps/api/src/server.ts`, `emit-openapi.ts`, `apps/admin/src/router.tsx`, `api/client.ts`,
  `api/hooks.ts`, `routes/RootLayout.tsx`, root `package.json`, `.github/workflows/ci.yml`, `scripts/ci-local.sh`, the three docs.
- Variance from the epic: the epic says "State Trustee" / "≥ 2 trustee signatures similar to 6.14" — built as Pariwar Admins (Trustee-Lite)
  holding `disaster.declare`, two DB-distinct signers (`-305`; [[project_trustee_lite_votes_not_state_trustee]]). The epic's
  `expected_duration` / `throttling_config` / `declared_by_actor` / `panel_attestation` map to `expected_duration_months` /
  `monthly_claim_cap` / the signature rows.

### References

- `_bmad-output/planning-artifacts/epics.md` — Epic 14 intro, Story 14.1, Story 14.2 (consumer), AR-66.
- PRD `prds/prd-TWT-2026-05-22/prd.md` FR-98, FR-13, FR-15, SM-C4, step-up OTP list; `addendum.md` RA-14, RA-16.
- `architecture.md` cross-cutting #19, job classes, §2.2 step-up.
- `.decision-log.md` `2026-08-16-123`, `2026-08-16-124`, `2026-08-14-109`, `2026-10-10-305`, `2026-09-08-210`, `2026-09-04-195`,
  `2026-09-20-228`, `2026-10-30-421`.
- Stories `14-3-…`, `14-4-…`, `14-5-…`, `6-13-…`, `6-14-…`, `5-8-…`, `7-3-…`, `8-1-…` (implementation-artifacts).
- `docs/degradation-policy/surface-inventory.md`, `docs/backup-engineer/scope-of-work.md` row 13,
  `docs/knowledge-transfer/on-call-playbook.md`, `governance_boundary.yaml`.
- Niyamavali §1.2, §4.1, §4.2, §4.5, §5.3, §5.4 (private corpus).

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-15 | Story created (`bmad-create-story 14.1`), `ready-for-dev`, pinned `8edd47c2`. Three read-only research passes (governance, code, prior stories). FOUND: ⛔ ruling covers a monthly cap, its order or the held family's notice; the commit is the only spawn point and already rolls unselected claims over in UUID order. DL1–DL11 PROPOSED for BigDev at Task 0.2; PQ1 (order) and PQ2 (what a held family is told) to be WRITTEN at Task 0.5, non-blocking, gating roster Row `<ROW>`. |
| 1.1 | 2026-12-15 | One fresh-context checklist validation (checklist + footgun list + code re-trace): 2 critical, 13 should-fix, 10 low — ALL applied. CRITICAL: (C1) DL3's emit-free Phase 1 disabled the in-run one-payment-per-death skip — Phase 2 now re-runs `readPaymentCommittedClaim` before each commit (G19, TR2, AC4 leg); (C2) one "live" partial UNIQUE made supersession impossible and let a stale proposal block forever — two partial UNIQUEs (pending / active), end-before-activate, stale closed by the next propose (DL6, AC1). Should-fix: admin step-up undeliverable in production (R4) added to DL4's cost and Row `<ROW>`; AC3 audit pair matches `withCompensatingAudit`; held set readable only on the commit row (N8) and the commit response tells the trustee `held_count`; AC4 "held first" corrected for option B (cost on PQ1); budget inherited across supersession from `max(activated_at, effective_from)` (DL2); N1 restated against the committable set (> 500 caveat); AC8 reach allowlist completed (barrels, server, OpenAPI, admin) with 14.2's `apps/jobs` as the named extension and explicit `pariwar_id` binding; TR11/TR12 traced and settled; AC9 TopBar link ungated in Pariwar context, banner `role="status"`, active read returns `[]`; must-not-suspend (b) and (d) legs added (events_log, opt-in/terms/validity roots); PQ3 (longest hold) added and §0 reason written for who declares/ends; Policy meaning sentence narrowed (re-review, order for the Panel); Task 0.2 glyph fixed. Low: hook name `requirePermissionHook`, TR6 traced (no trigger; UPDATE grant), G3/G6 corrected, `-210` cited as the instrument, 14.3 not a schema twin, DL6 range checks in the handler, `.strict()` pending specs, `would_hold` excludes skips, §4.1 consistent by silence, super_admin residual stated. |
