---
baseline_commit: 2cbb938de
---

# Story 6.22f: A flagged claim waits at every approval until a District Admin records a finding or confirms the death is real; a family whose claim is closed because the member is alive is texted once; a new claim for a member found innocent is held at filing

Status: done

<!-- v1.1 — VALIDATED 2026-12-25 (`bmad-create-story validate 6.22f`): rebased onto `origin/main` `2cbb938de` (13.6 landed; ⛔ file this
story reads in `claim/`, `modules/claims/`, `contracts/src/claims/`, the jobs sweep, claim-verification or mobile changed), 21 findings
applied (Change Log). Numbers and line facts below were re-read at `2cbb938de`.
v1.0 — created 2026-12-25 by `bmad-create-story 6.22f` in worktree `.claude/worktrees/6-22f-fraud-flag-wait`, branch
`story/6-22f-fraud-flag-wait-found-alive-text-and-refile-hold`, cut from `origin/main` `2abf09699` (`git fetch origin` 2026-12-24;
peer sessions were live in the main checkout, so it was ⛔ switched — [[feedback_shared_tree_branch_switch]]). ⚠ The branch's upstream
is whatever `git worktree add -b … origin/main` set — check `git rev-parse --abbrev-ref @{u}` before the first push and push with an
explicit refspec ([[project_story_branch_upstream_is_main]]). Traced at `2abf09699` by two read-only verifiers (the approval gate and
the flag substrate; the close, the texts and the re-file path), every load-bearing claim re-read by hand. Re-locate every code claim
by FUNCTION, not by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST): the BEHAVIOUR is the Panel's and is RULED — `-477` Q7 A (a flagged claim waits at both
approvals), Q8 (a) A (one text), Q8 (c) B (a hold at filing), as amended by `-480` F1 A (the District Admin may close a flag as "the death
is real", ⛔ a third outcome) and F6 A (the staff label). WHERE it is built, the records, the keys and the copy keys are the AUTHOR's
(DL0–DL9 — BigDev, all A, `2026-12-25-635`). FOUR edges decided who is paid, how many people a ruled step needs, or what a family is told: PQ1–PQ4, RULED by the Panel
(`2026-12-25-637`): A · A widened · (a) A, (b) A · B. The ruling added DL10 and DL11 — ANSWERED (`2026-12-25-638`). PQ5,
the one-time re-open, RULED B (`2026-12-25-639`) — DL12, AC15, Task 8. ⛔ Panel question is open.
⛔ TL line carries a choice ([[feedback_told_line_must_not_carry_panel_choice]]).

GLYPH REGISTER: `⛔` negates the word it precedes · `⭐` emphasis / action · `⚠` a hazard. ⛔ `file:NNN` cites into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` — cite those by decision id / row key / phrase. Bare `DLn` / `PQn` /
`Gn` mean THIS story's; another story's is written `6.22 DL9`, `6.24b RB12`.

NUMBERS: this file claims none. Decision id, migration number, ledger letter are each "the next free one" at the commit that takes it,
READ LIVE across every branch AND every worktree (`git worktree list`; `git show <branch>:<file>`; `git ls-tree <branch>
packages/domain/migrations/` — [[feedback_story_validate_footguns]] #88 (a), #93). Snapshot at validation (2026-12-25): newest decision
`-633` (worktree `3-20-designation`, unpushed) ⇒ `-634`; newest migration `0248` (same worktree) ⇒ `0249`; ledger letters run to
`2026-12-25e` (same worktree); `PERMISSION_CATALOG_VERSION = 77` on `main` — this story mints ONE key (DL10); roster top row 76 — this story
adds ⛔ row (Row 47 already gates it).

LETTERS: **G** = found facts (G1–G16) · **N** = invariants (N1–N9) · **DL** = build decisions (DL0–DL9, ANSWERED all A — `2026-12-25-635`) ·
**PQ** = Panel questions (PQ1–PQ5, all RULED) · **TR** = traps · **AC1–AC15**. -->

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 6.22 built the fraud investigation's first half: a helpline operator FLAGS a death
> claim, a District Admin confirms the member alive and finds them innocent or guilty, and the false claim is closed. It deliberately
> built three things the Trustees had not yet ruled: the flag gates nothing, nobody is told when a claim closes because the member is
> alive, and the same filer can file again at once. The Trustees ruled all three (`-477`, `-480`): **a flagged claim cannot be
> approved** until the District Admin records a finding **or closes the flag as "the death is real"** (a new staff step, ⛔ a third
> outcome); **the filer is texted once** — *"Your claim for [member] has been closed. Please call the helpline."*; and **a new claim for a
> member found innocent is held at filing** until a District Admin lets it through. This story builds those three, and rewords one
> staff sentence that a guilty finding made incomplete. It is the build that roster Row 47 (b) and (c) wait for.

**What already ships and this story REUSES — rebuild none of it:**

- The flag and finding: `claim_fraud_investigation_steps` (`0197` / `0198`), `flagClaimForFraudInvestigation` and `recordFraudFinding`
  (`packages/domain/src/claim/fraud-investigation-persist.ts`), the routes in `apps/api/src/modules/claims/claims.fraud-investigation.
  {routes,handlers}.ts`, the console panel `FraudInvestigationPanel.tsx`, the helpline form `HelplineFraudFlag.tsx`, the work-list
  `FraudInvestigationsRoute.tsx`, the keys `claim.flag_fraud` (pariwar) and `claim.record_fraud_finding` (district; `district_admin` +
  `super_admin`), the step-up context `fraud_finding`.
- The approval gate `assertClaimApprovable` (`claim/nominee-name-check.ts`) — called by SIX approval writers; a conjunct added in its
  OUTER body reaches all six and the `-251` waived approve BY CONSTRUCTION (the 6.26a / 6.39 precedent). ⚠ A SEVENTH approval,
  `resolveEscalation`, calls ⛔ gate (G1). The commit re-check
  `recheckCommitCandidate` (`claim/commit-recheck.ts`, `COMMIT_RECHECK_SKIPS`).
- The F1 preconditions as ONE definition each: `DeathCertificateStatus` = `accepted` (`claim/death-certificate-approval.ts`) and
  `groundInspectionApprovalState(…).complete` (`claim/ground-inspection-approval.ts`) — ⛔ a second copy of either.
- The filer text: Story 6.24b's once-ever outbox `claim_suspicion_notices` (`0151` / `0155`), `claim/suspicion-notice.ts`
  (`selectDueSuspicionNotices`, `beginSuspicionNotice`, `finaliseSuspicionNotice`, the filer resolver `readRefusedFilerRecipient`), the
  sweep `apps/jobs/src/scheduler/claim-suspicion-notices.ts`, the send core `claim-dlt-sms-send.ts`, and the ALREADY-REGISTERED message
  `closed_notice` (`suspicion-notice-sms-templates.ts`; DLT sheet rows 9 / 10) — the `-291` Q2 B text the Panel ruled "the same one".
- The hold: Story 6.19c's re-file guard `assertRefileAllowed` / `readRefileGuard` / `readRefileRequiresConfirmation`
  (`claim/refile-guard.ts`), its confirmation table `claim_refile_confirmations` (`0133`), the writer `recordRefileConfirmation`, the
  route `claims.refile-confirmation.{routes,handlers}.ts` (key `claim.confirm_refile`, per-request dimension), the 409
  `claim.refile_requires_confirmation`, the HELPLINE card `RefileConfirmationCard.tsx` (⛔ District Admin surface exists — G14), the mobile state `apps/mobile/lib/refile-helpline-copy.ts`.

## Story

As a family whose relative's death claim has been flagged, a member who was wrongly reported dead, and the helpline operator and
District Admin who look into such a report,
I want a flagged claim to wait at every approval until a District Admin has either recorded a finding or confirmed the death is real,
the person who filed a claim closed because the member is alive to be texted once, and a new claim for a member found innocent to be
held until a District Admin lets it through,
so that a living member's false claim can never be approved while it is being looked into, a real family's flagged claim does not wait
for ever, an honest filer learns what happened, and the same person cannot lock a released member again at once.

## The rulings this story builds on (quote, never paraphrase)

| Ruling | Verbatim (as relayed / as put) | Type ⇒ use here |
|---|---|---|
| `2026-11-21-477` Q7 A | *"Wait at both approvals until a finding."* — *"A flagged claim cannot be approved until the District Admin records a finding."* Cost accepted: *"A flag on a death that **did** happen never gets a finding … so the claim waits for ever — unless you add a 'flag closed: the death is real' step, which you would need to confirm is not a third outcome."* | Trustee-ratified ⇒ AC1–AC3 |
| `2026-11-21-480` F1 A (AMENDS Q7 A) | *"The District Admin closes the flag: 'the death is real', with a note, once the certificate is accepted and the ground inspection is done. The investigation ends **without** a finding — no one is found innocent or guilty."* Cost accepted: *"One more staff step. A District Admin who closes a flag wrongly lets a false claim through (the approvals still see the flag's history)."* NOT covered: *"whether the District Admin who closes the flag must differ from the person who flagged"*. | Trustee-ratified ⇒ AC4–AC6; PQ2 |
| `2026-11-21-477` Q8 (a) A | *"the same one text, 'Your claim for [member] has been closed. Please call the helpline.'"* Cost: *"It warns a filer who may be the fraudster, before any ban."* *"the person a text would reach is the **filer**"*. NOT covered: *"any language but English, and the DLT outcome"*. | Trustee-ratified ⇒ AC7–AC8 |
| `2026-11-21-477` Q8 (c) B | *"a new claim for a member found innocent is held at filing until a District Admin lets it through"* Cost: *"When that member later really dies, the family's claim waits at filing until a District Admin acts."* NOT covered: *"which District Admin, and how fast"*. | Trustee-ratified ⇒ AC9–AC11; PQ3 |
| `2026-11-21-480` F6 A | *"Closed — the member was found alive"* confirmed. | Trustee-ratified ⇒ already built (G13); AC12 keeps it true |
| `2026-11-21-477` Q1 B | A guilty member stays locked. NOT covered (then): the 6.38 helpdesk sentence *"only a finding that the member is alive lifts it"* (a guilty finding is one too, and lifts nothing). | Trustee-ratified ⇒ AC13 |
| `2026-11-21-479` (author-commit) | Row `6-22f` builds (i) Q7 A, (ii) Q8 (a) A — *"a new DLT template … and Hindi words BigDev approves word for word (the `-474` precedent)"*, (iii) Q8 (c) B, (iv) Row 47 (a)'s remaining halves (the helpdesk sentence; `-438`'s `-147` cl. 3 re-read) and (c)'s staff label. | Author-commit ⇒ scope; DL5 amends (ii)'s "new template" by name |
| `2026-11-01-438` Consequence 1 (author-commit) | *"the flag must not go live while a flagged claim can be paid"* — carried VERBATIM by Row 47 (b): *"A Q7 ruling under which a flagged claim stays payable … is a SUPERSEDING Decision of this Consequence, recorded as one, ⛔ a re-reading of it"*. | ⇒ PQ1 (G11) |
| `2026-10-07-291` Q2 B; `2026-10-08-295` | The `-291` text, and 6.24b's registry adds the per-Pariwar helpline number to `closed_notice` (*"supplies the number the Panel told the family to call"*). | Trustee-ratified + author ⇒ DL5 |
| `2026-09-27-254` | A claim closed for no response *"may be filed again ONLY through a person — the District Admin or the helpline CONFIRMS, with a note"* (the shape the hold reuses). | Trustee-ratified ⇒ DL6 |

**⛔ SUPERSEDED / NOT a source:** `-477`'s Q7 A Policy sentence (*"…until a District Admin has checked and recorded what they found."*) is
REPLACED by `-480`'s (below). The 6.22 code comments that say the flag *"gates NOTHING"* describe 6.22's built side (Q7 C) and are WRONG
after this story (TR6).

## 📜 Policy meaning (AI-10-1)

This story introduces TWO predicates that gate a family's benefit, and CHANGES one (the approval gate gains a conjunct). Each sentence is
`-477` / `-480`'s draft, re-checked against what is built here and re-written where the build is more precise.

1. **The flag's wait (Q7 A as amended by F1 A)** — `-480`'s sentence, kept: *"If the helpline has raised a doubt that the member has
   really died, your claim cannot be approved until a District Admin has either recorded what they found or confirmed that the death is
   real."* ⚠ Built scope, stated so it is not over-read: it holds the claim at all seven approval acts (the escalation resolution included) AND at the cycle commit that turns a
   final vote into `approved` (DL1). It does ⛔ stop a claim that was ALREADY approved before it was flagged (PQ1 A, `-637`).
   Added by `-637`: ***"If the only District Admin raised the doubt, a Pariwar Admin or the Super Admin can confirm it. A doubt raised after
   your claim is approved does not stop contributions."*** And for the member: ***"If you are alive and a claim about you was wrongly
   confirmed as a real death, a different District Admin can still look into it and release your record."***
   Added by `-639`: ***"If the death was confirmed but a different District Admin later has reason to think the member is alive, they may open
   the doubt again, once, before the claim is approved. The claim then waits until they record what they found or the death is confirmed a
   second time."***
2. **The hold at filing (Q8 (c) B)** — `-477`'s draft *"If the member was found alive after an earlier claim, a new claim for them waits
   until a District Admin lets it through."* RE-WRITTEN to the build (DL6 A; PQ3 (a) A, `-637`): ***"If an investigation found the member alive
   and innocent after an earlier claim, a new claim for them cannot be filed until a District Admin has let it through; until then the
   family is asked to call the helpline, and once it is let through the claim is filed again."*** (A member with ONLY guilty findings is ⛔ held — the ruling names innocence; a guilty member's later report
   meets the intake door only through a ban, row `6-22d`'s DL8.)
3. **The text (Q8 (a) A)** gates no benefit — no predicate.

**Checked against the Niyamavali** (`docs/legal/niyamavali.md`, git-ignored, main checkout, sha256 `f9174635…`, 2026-12-25): SILENT on a
flag before approval, on closing a flag as a real death, on texting a filer, and on re-filing after a found-alive close; §8.5 grounds 2–3
(identity, financial fraud) are consistent. The ruling is the instrument, ⛔ the rulebook ([[feedback_niyamavali_rulebook_not_spec]]).
The dev re-reads it at Task 0.1 and records the sha.

## ⭐ The invariants

- **N1 — ONE "open flag" definition.** A claim's flag is OPEN iff it has a `flagged` step, ⛔ found step, and either ⛔ `death_confirmed` step
  or a `reopened` step with ⛔ `death_reconfirmed` step (`-639`). ONE SQL fragment / pure function in a LEAF module; the gate, the commit re-check, the work-list, the console
  "why it waits" and every status reader derive from it. ⛔ `step !== 'flagged'` as "found" anywhere (G6).
- **N2 — The close is ⛔ a finding.** `death_confirmed` writes ⛔ `claim_nominee_findings` row, ⛔ `finding_id`, ⛔ `alive_confirmation`,
  ⛔ `claim.closed`, ⛔ release, ⛔ freeze change; it is NEVER counted by `readClosedMemberAliveBulk`, `pool/public-read.ts`
  `ALIVE_FINDING_STEPS`, the In Memoriam / Sahyog predicates, the fraud-register readers, or the staff label (`-238` cl. 4 *"⛔ No third
  outcome"*).
- **N3 — One FINDING per investigation; a close may be followed by one** (PQ4 B, `-637`). At most one of `found_innocent` / `found_guilty`,
  ever, and at most one each of `death_confirmed`, `reopened`, `death_reconfirmed`, in that order; a finding may FOLLOW a close, a close may ⛔ follow a finding. Enforced in the writers and by the
  two indexes `0197` already has (`one_step_per_claim_uq`, `one_finding_per_claim_uq`) — ⛔ new index. A finding wins wherever both exist.
- **N4 — ONE assert, TWO call points:** in `assertClaimApprovable`'s OUTER body (both steps — six writers and the `-251` waived approve
  inherit it) and in `resolveEscalation` on `outcome: 'approved'` only (G1). A denial / refusal never waits on it, at any site.
- **N5 — The text goes ONLY on a claim closed BY its own fraud finding** (`claim.closed` with trigger in `CLAIM_CLOSED_FRAUD_TRIGGERS`,
  innocent or guilty) — ⛔ a found step on an already-closed claim, ⛔ a claim closed `held_by` a claim later found alive (`-318` Q3 A: ⛔
  text for that close), ⛔ an `approved` / `settled` claim the finding did not close. Once per claim, ever.
- **N6 — The hold writes nothing and locks nothing.** A held filing is refused BEFORE the mint (no claim, no attempt, no `claim.intake_initiated`; the route's own
  `_failed` audit line is still written; so
  ⛔ account freeze and ⛔ death lock on the released member — the point of the ruling: the filer cannot re-lock them).
- **N7 — Only a District Admin lets a held claim through** (the ruling's actor): the found-alive arm refuses a `via: 'helpline'`
  confirmation (6.19c's arm keeps both), and a Super Admin gets the shipped 403 `role_not_recordable`.
- **N9 — The reason a filing is held is STAFF-ONLY** (PQ3 (b) A, `-637`): the member route's 409 carries a neutral value, never
  `member_found_alive`, in code, details or message (the `translateClaimIntakeRefused` rule: a reason the screen hides but the wire
  carries is a disclosure).
- **N8 — The two leaf-import rules hold.** The new gate module imports only schema / db / ids / `errors.ts` / other leaves — ⛔
  `claim/events.ts`, `nominee-name-check.ts`, `nominee-lock.ts`, `fraud-investigation-persist.ts` (transitively; the
  `approval-warnings.test.ts` scan); ⛔ new file spells `'member_found_innocent'` (6.22 TR2's fence — key on the STEP table).

## Found facts (traced at `2abf09699`; the cited code is unchanged at `2cbb938de`)

- **G1 — The gate.** `assertClaimApprovable` runs, in order: certificate accepted → nominee / name check → ground inspection → membership
  check → (final only) suspicion-appeal wait, one-final-approval-per-death → late-warning wait LAST. Doc: called inside the caller's tx,
  AFTER the claim row lock. Six writers: P1 `adjudicateClaim` (`verifier-decision-persist.ts`, `step: 'district_admin'`), P3
  `voteOnFrozenClaim` (`state-trustee-decision-persist.ts`, final), P4 `finalizeR9Outcome` (`r9-voting-persist.ts`, final), and three in
  `correction-closure.ts` — `decideEscalatedClosure` (full and `waived_251`) and `approveNoCorrectionNeeded` (final).
  ⚠ **A seventh approval is UNGATED:** `resolveEscalation` (`state-trustee-decision-persist.ts`, action `resolve_escalation`) with
  `approved` emits `claim.verifier_approved` in place of the District Admin's P1 approval and calls ⛔ `assertClaimApprovable` — on
  purpose, because the claim's accounts may ⛔ be collected yet (`-226` cl. 7). That reason does ⛔ apply to an open flag.
- **G2 — The race is already serialised.** `flagClaimForFraudInvestigation` locks the claim row `FOR UPDATE` (`lockClaimRow`) and takes ⛔
  advisory key; every approval writer takes its advisory key, then the same row lock. A flag committed first is SEEN by the approval; an
  approval committed first means the flag lands on an approved claim (PQ1). `resolveEscalation` takes the trustee key and the claim row first too; `commitCycleFreeze` locks
  each claim row before its re-check, in both the ordinary and the disaster-window path. ⛔ New lock is needed for the gate.
- **G3 — The commit gap.** `recheckCommitCandidate` re-checks R9 routing, correction, suspicion appeal, ground inspection, membership and
  payment — ⛔ the fraud steps. A claim flagged at `state_trustee_approved` (after the final vote) is committed to `approved`.
- **G4 — The step table.** `0197`: `CHECK (step IN ('flagged','found_innocent','found_guilty'))`; a NULL-safe coherence CHECK (flagged ⇒
  `finding_id` and `alive_confirmation` NULL; found ⇒ both NOT NULL); `one_step_per_claim_uq (claim_case_id, step)` (one flag per claim,
  ever); `one_finding_per_claim_uq … WHERE step IN ('found_innocent','found_guilty')`; the append-only guard names COLUMNS (⛔ step values)
  — a new value needs ⛔ guard change (re-check at Task 1.1). `0198`'s generated `finding_kind` is NULL for any other step, so the composite FK leaves a new step
  unconstrained. TS: `FRAUD_INVESTIGATION_STEPS` tuple; `listFraudInvestigationSteps`' order map is a `Record<FraudInvestigationStep,
  number>` (a compile error on widening — good). Hand-written migrations (⛔ `db:generate`; the snapshot froze at 0020).
- **G5 — Today the flag gates nothing, on purpose and pinned.** `fraud-investigation-persist.ts` header and the flag writer's doc,
  `events.ts`' `ClaimFraudFlaggedPayloadSchema` doc, `packages/events/src/registry.ts`' `claim.fraud_flagged` description; and
  `packages/domain/tests/integration/claim/fraud-investigation.spec.ts` *"⭐ PQ7 (built C) — a FLAGGED claim with ⛔ finding still passes
  BOTH approval gates (a ruling of A or B flips this)"* and its HTTP twin in `apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts` *"⭐ a FLAGGED
  claim with ⛔ finding is still approved by the District Admin AND passes the final vote (a ruling of A or B flips this)"* — BOTH FLIP
  here. Also in comments: `claim/state.ts` (the flag's case).
- **G6 — "Not flagged ⇒ found" readers.** `claim/read.ts` `FraudInvestigationStatus = 'none' | 'flagged' | 'found'` and
  `listClaimsNamingMemberForFraudFlag`' mapping; `claims.fraud-investigation.handlers.ts` (`steps.some((s) => s.step !== 'flagged')` →
  `can_record_finding`); `FraudInvestigationPanel.tsx` (same test). The work-list `listOpenFraudInvestigations`' SQL (`step='flagged' AND
  NOT EXISTS (… found …)`) is the nearest "open" predicate. Each would call a `death_confirmed` close "found". Other step readers that must
  stay found-only: `one-payment-per-death.ts` `readClosedMemberAliveBulk`, `pool/public-read.ts` `ALIVE_FINDING_STEPS`,
  `fraud-register/read.ts`, `fraud-register/persist.ts`.
- **G7 — The F1 preconditions exist as single definitions.** `DeathCertificateStatus` (`missing | awaiting_review | accepted |
  rejected`, one read `DeathCertificateSnapshot`) and `groundInspectionApprovalState` (pure, over `readGroundInspectionApprovalFacts` —
  complete ⇔ VISITED ∧ ORIGINAL_SEEN — an inherited visit
  counts, but the claim needs its own original-certificate check). Reads: `deathCertificateStatus(await readDeathCertificateSnapshot(…))`.
  Both are writable only in `CLAIM_REVIEW_WINDOW_STATES` (inspections also at `state_trustee_approved` while R9-routed), while a flag is
  allowed in ANY state ⇒ a claim flagged when `denied` / `closed` without them can ⛔ be closed as "the death is real" (⛔ approval
  deadlock: such a claim is not awaiting approval; a reversed denial re-enters the window).
- **G8 — Wait-error shape.** `MembershipCheckRequiredError` / `GroundInspectionRequiredError` (`errors.ts`, `name` + `claimCaseId` +
  `reason`) → 409 `<prefix>.<x>_required` with `{ reason }`, mapped in FOUR handlers or it is a 500:
  `claims.verification-decision.handlers.ts`, `claims.cycle-freeze.handlers.ts`, `claims.r9-voting.handlers.ts`,
  `claims.correction-closure.handlers.ts` (also serves the escalation). One message module per wait
  (`ground-inspection-required-message.ts`, an exhaustive `Record<reason, string>`). Console: P1's `canApprove` AND-chain and
  `approveBlockedReason` ternary in `VerifierConsoleRoute.tsx` (data from the verifier-console packet,
  `packages/contracts/src/claims/verifier-console.ts`, assembled in `claims.verifier-console.handlers.ts`); final surfaces show the 409
  (`CycleFreezePage.tsx`, `R9CasePanel.tsx` match `endsWith('.<x>_required')`; wording helpers `nominee-errors.ts`).
- **G9 — Who can close.** `claim.record_fraud_finding` is held by `district_admin` and `super_admin` (pinned `roles.test.ts`); the finding
  route is `[adminSession, scope, resolveDistrict, canFind, findingStepUp]`. The flag key `claim.flag_fraud` is seeded on the helpline
  operator only (6.22 DL4). ONE PERSON CAN HOLD BOTH KEYS: a `super_admin`, and anyone granted both roles (`-438` item 3; the routes spec
  drives `['helpline_operator','district_admin']`). `-478` Q4 B also lets a District Admin raise a post-death fraud (row `6-22e`, ⛔ built).
  The finding refuses `finder_is_flagger`. ⚠ A flag is allowed on a member with ⛔ posted district, but the finding (and DL3's close, same
  key and district) is then 403 for BOTH roles, and the open work-list drops the row — so its wait cannot be ended until the member has a
  posting (⛔ new deadlock: the District Admin's own approval is refused there already).
- **G10 — The found-alive close.** `recordFraudFinding` (one tx: intake key → `takeClaimClosureKeys` → row lock) → `closeClaimOnFraudFinding`
  (`suspicion-refusal-persist.ts`) → `claim.closed` with trigger `fraud_finding_innocent` / `fraud_finding_guilty`
  (`CLAIM_CLOSED_FRAUD_TRIGGERS`, `events.ts`), whose comment says *"⛔ Never texted (the built side of the Panel's Q8 (a))"* — it changes
  here. An `approved` / `settled` claim is `committed`, ⛔ closed. ⛔ closures row is written (a fraud close is the `closed` STATE only).
- **G11 — A claim approved, then flagged, is still paid.** The flag may be raised in any state (6.22); Q7 A gates APPROVAL; nothing gates
  payment or settlement on a flag; an innocent finding on an `approved` claim does not close it (row `6-22c`). `-477` recorded *"under A a
  flagged claim is ⛔ payable, so that Consequence stands"* — ⚠ true only for a claim flagged BEFORE approval. ⇒ PQ1.
- **G12 — The text substrate.** `claim_suspicion_notices`: `SUSPICION_NOTICE_PURPOSES = ['suspicion_refusal','closed_after_appeal',
  'refusal_appeal_notice']` + mirror CHECK; the detail CHECKs are TWO (`detail`, `first_detail` — `0155`); once-ever UNIQUE `(pariwar_id, claim_case_id, purpose)`; outcomes 0138's eight; `detail`
  closed grammar `SUSPICION_NOTICE_DETAIL_PATTERN`. Selector `selectDueSuspicionNotices` (cross-tenant BYPASSRLS read); the
  `closed_after_appeal` arm = `current_state='closed' AND closedByAppealSql` (`claim.closed` with `payload->>'trigger' =
  'suspicion_appeal_allowed'`) — the template for a fraud-trigger arm. Sweep daily 10:00 IST; `MESSAGE_OF` maps purpose → message; `LOCALES_OF` purpose → locales (`closed_after_appeal` = `['hi']` only);
  ⚠ `SUSPICION_NOTICE_SWEEP_PURPOSES` is a hand list with `satisfies readonly Purpose[]` — a purpose left out COMPILES and is never sent;
  ⚠ the selector and `recheck` fall through to the appeal-notice arm for an unknown purpose; ⚠ `readClosingEvent` returns null without a
  `held_by` ⇒ ⛔ reusable here;
  config-gap hold (a gap never uses up the slot — 6.24b RB12); the child decrypts the KYC name, `resolveMemberFacingDeceasedName` (mode,
  `-181`), `smsMemberName` (60-code-point rule, two 30-char boxes), then `sendClaimDltSms` (correlation kind `sn`). Filer:
  `readRefusedFilerRecipient` — a non-nominee claimant's `claim_contacts` mobile, a nominee-claimant's chain-head nominee mobile; locale
  `contactLocale`; ⛔ contact ⇒ `no_target`. `closed_notice` registered text: en *"Your claim for {#var#}{#var#} has been closed. Please
  call the helpline {#var#}."*, hi *"{#var#}{#var#} के लिए आपका दावा बंद कर दिया गया है। कृपया हेल्पलाइन {#var#} पर कॉल करें।"* (header: the
  Hindi is agent-authored, ⛔ reviewed — Row 23); config `sms.dlt.template_id.suspicion_notice.closed_notice.<locale>`; i18n
  `packages/i18n/locales/{en,hi}/claim.json` `suspicion_sms.closed_notice` (byte-for-byte lockstep test
  `apps/jobs/tests/suspicion-notice-sms-templates.test.ts`; the sheet count test `dlt-template-sheet.test.ts` — sixteen rows from these
  registries).
- **G13 — The staff label is built.** `closedMemberAlive: 'Closed — the member was found alive'` (`apps/admin/src/modules/claim-verification/
  i18n-en.ts`), `closedClaimStateLabel`, the `closed_member_alive` contract bit from `readClosedMemberAliveBulk`, rendered on four helpline
  / refusal surfaces. F6 A confirms it — ⛔ change.
- **G14 — The re-file guard.** `assertRefileAllowed` keys ONLY on the death's most recent terminal claim having a `closed`
  `claim_correction_closures` row; the file says a `closed`-STATE claim with ⛔ closures row *"re-files freely"*. Both mint paths call it
  under the intake lock (`tryConverge`'s no-candidate branch; `overrideIntakeAttempt`) and the mint CONSUMES the confirmation in the same
  tx. `claim_refile_confirmations`: `closure_id` NOT NULL FK; `via IN ('district_admin','helpline')`; one OPEN confirmation per closed
  claim (partial unique on `consumed_at IS NULL`); Tier-1 note. Key `claim.confirm_refile` (district for a District Admin, pariwar for the
  helpline). The mobile routing bit `readRefileRequiresConfirmation` → `refile-helpline-copy.ts`, whose copy states the NO-RESPONSE reason
  (wrong for a found-alive hold). ⚠ **The card is the HELPLINE's only:** `RefileConfirmationCard` mounts in `HelplineClaimPage.tsx`
  after that page's own intake is refused; intake needs `claim.file`, which the District Admin's bundle lacks ⇒ ⛔ District Admin screen,
  work-list or notice for a held filing exists. ⚠ **One OPEN confirmation per closed claim** (`one_open_per_claim_uq`), and one claim CAN
  carry both a `closed` closures row and a `found_innocent` step (closed for no response ⇒ `denied`, flaggable, closable by a finding).
  ⚠ **The guard returns ONE id or null** and both mints consume one. ⚠ **`readRefileRequiresConfirmation` is mostly unreachable for this
  arm:** the app tests `claim_closed` FIRST (→ the shipped `closed-helpline` screen), and `MemberDeathCertificateStatusResponse` is
  `.strict()` and client-parsed (a new field breaks installed apps). ⚠ **RED:** `fraud-investigation-concurrency.spec.ts` *"AC6 (c) — a
  SECOND INTAKE racing an uncommitted finding waits, then MINTS…"* — the finding is INNOCENT and holds the intake key, so the waiting
  intake reads the committed step and is now REFUSED. ⚠ **`member/anonymize.ts` does ⛔ touch this table** (`0133`: *"No RTBF path reaches
  it"*; `twt_app` may update only the two consumption columns).
- **G15 — Intake attempts cannot hold a filing.** `intake_attempts` carries member, channel, claimant actor and status
  (`pending | converged | overridden_separate`, a pgEnum) — ⛔ the claimant contact (written after the mint by `writeClaimContact`). A
  "parked attempt minted later" would mint a claim with ⛔ contact. ⇒ DL6.
- **G16 — The helpdesk sentence.** `apps/admin/src/modules/helpdesk/i18n-en.ts` `helpdesk.dataRights.erasureRefused.deathReported`:
  *"… This stays so even if the claim is closed or refused; only a finding that the member is alive lifts it, and then the usual erasure
  rules apply."* — a guilty finding is also "alive" and lifts nothing (`death-report.ts` releases on innocence only). English only; pinned
  verbatim by `apps/admin/tests/helpdesk-responder-console.test.tsx` and `apps/admin/tests/helpdesk-detail-page-erasure.test.tsx`.

## Build decisions — ANSWERED 2026-12-25, ALL A (`2026-12-25-635`; option B is kept as the rejected alternative)

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL0 — Scope** | One story or split? | **A** — ONE story: the wait (+ escalation, + commit), the close, the approvers' view of the flag, the text, the hold, the helpdesk sentence, the `-147` re-read. **B** — split the text (needs only BigDev's Hindi) into `6-22g`. | PQ1–PQ4 built to the sides each names; a different ruling re-opens code (one test per PQ, named for it). |
| **DL1 — Where the wait lives** | Gate shape | **A** — a NEW leaf `claim/fraud-flag-approval.ts`: `FRAUD_FLAG_OPEN_SQL` fragment + `readFraudFlagApprovalState` + `assertNoOpenFraudFlagForApproval` → `FraudFlagOpenError` (`reason: 'flag_open'`); called in `assertClaimApprovable`'s OUTER body right AFTER the membership check, BOTH steps; in `resolveEscalation` for `approved`, right after `assertActorMayApprove` and before any write (its 409 through `translateCycleFreezeError`); AND a new `COMMIT_RECHECK_SKIPS` value `fraud_flag_open` in `recheckCommitCandidate` (a claim flagged after the final vote is ⛔ committed to `approved` — it stays `state_trustee_approved` until the flag ends, then the next commit takes it). 409 code `<prefix>.fraud_flag_closure_required` in all FOUR mappers, one message module. **B** — the six gate callers only: ⛔ escalation, ⛔ commit re-check. | A holds a claim whose vote is done (the commit is where it BECOMES `approved` — inside "cannot be approved"), and stops an escalated claim one step earlier than the final vote would. B lets a flagged claim take its FIRST approval through an escalation (the ruling says "wait at BOTH approvals") and lets a claim flagged between the vote and the commit be approved — a hole in the ruled words. |
| **DL2 — The close's record** | How F1 A is stored | **A** — a new step value `death_confirmed` on `claim_fraud_investigation_steps` (migration: re-add the step CHECK and the coherence CHECK with a third arm `step='death_confirmed' AND finding_id IS NULL AND alive_confirmation IS NULL`; ⛔ new index — N3); a Tier-1 note (`note_ciphertext`, existing field class); a new annotation event `claim.fraud_flag_closed` (payload: step id, actor, ⛔ note); audits `admin_claim.fraud_flag_closed` / `_rejected`; contracts' `FraudInvestigationStepKind` + status `'closed'`. **B** — a separate table. | One more value every step reader must place (G6 — N1, N2). B duplicates the RLS, guard, erasure and the one-per-claim rule. |
| **DL3 — Who closes, and the checks** | F1 A's actor and preconditions | **A** — the finding's key `claim.record_fraud_finding` — ⚠ AMENDED by `-637` Q2: the close gets its OWN key, DL10 — on a new route `POST …/claims/:claimCaseId/fraud-investigation/close` with `resolveDistrict`, the close key and a NEW step-up context `fraud_flag_close`; the writer `closeFraudFlagAsDeathConfirmed` (row lock only, like the flag — G2; replay by step id + actor) refuses: `not_flagged`, `already_found`, `already_closed`, `missing_note`, `certificate_not_accepted` (status ≠ `accepted`, from the ONE read), `inspection_not_complete` (⛔ `groundInspectionApprovalState(…).complete`), and per PQ2 A `closer_is_flagger`. It is allowed in ANY claim state when those hold, and changes ⛔ claim state (AC4's table). Step-up contexts are free strings: export ONE constant, used by the route and `StepUpPanel`, pinned in the contracts test. `recordFraudFinding` does ⛔ refuse after a close (DL11). **B** — reuse the `fraud_finding` step-up context. | A new step-up context (`packages/contracts`) and its pins. B lets one step-up code authorise either act within its window. |
| **DL4 — The approvers see the flag's history** (⚠ the closed line was RE-WORDED and approved, `-638`: *"Flagged by the helpline on {date}; {name} confirmed the death is real on {date}."* — the closer is ⛔ always a District Admin) (F1 A's cost line: *"the approvals still see the flag's history"*) | Where | **A** — ONE contract object `fraud_flag` = `{ available: false }` (the read failed ⇒ Approve DISABLED, "could not be loaded" — ⛔ shown as "not flagged") or `{ available: true, status: 'none' \| 'flagged' \| 'closed_death_confirmed' \| 'found', flagged_at, closed_at, closed_by_display }` (`flagged_at` null on `none`; the two `closed_*` null unless `closed_death_confirmed`; ⛔ notes, ⛔ flagger name; `found` occurs on an `approved` claim and wins over an earlier close; the packet spells it camelCase, `fraudFlag`) from ONE bulk read under a SAVEPOINT, on: the verifier-console packet (P1 — the panel already mounts there; the Approve button disabled with the reason, `canApprove` / `approveBlockedReason` chains), the cycle-freeze pending cards, the R9 case panel and the two closure surfaces; a one-line history *"Flagged by the helpline on {date}; a District Admin confirmed the death is real on {date}."* and, while open, *"Waiting — a District Admin must record a finding or confirm the death is real."* **B** — P1 only, and tell the Panel the final approvers do not see it. | Five surfaces × one line, one read (`VERIFIER_CONSOLE_MAX_READS` 36 → 37). B makes F1's accepted cost line untrue for six of seven approval sites ([[feedback_story_validate_footguns]] #45) — that would need a Panel line. |
| **DL5 — The text** | Q8 (a) A's channel | **A** — 6.24b's outbox: a fourth purpose `closed_member_alive` (purpose CHECK and BOTH `0155` detail CHECKs re-added; the recheck vocabulary gains its reason), selector arm `current_state='closed' AND` a `claim.closed` event with trigger IN `CLAIM_CLOSED_FRAUD_TRIGGERS` (ONE fragment beside `closedByAppealSql`; explicit arms and a `never` check in the selector and `recheck`); sent in the filer's `contactLocale` (`LOCALES_OF` = `['hi','en']`); recipient `readRefusedFilerRecipient` (the filer — G12); message = the REGISTERED `closed_notice` (⛔ new DLT template, ⛔ new sheet row, ⛔ new config key — the same template id); the Hindi is the registered line, put to BigDev word for word at Task 0. ⇒ amends `-479` item 1 (ii)'s *"a new DLT template"* by name in the Task 0.4 entry (the Panel ruled *"the same one text"*; 6.22's PQ8 (a) A option said *"its DLT template reused"*). **B** — a new template with exactly the ruled words (⛔ number: *"Please call the helpline."* — the `appeal_notice` precedent), two new DLT rows 27 / 28, a new message. | A's text carries the helpline NUMBER, as every `closed_notice` does (`-295` — *"supplies the number the Panel told the family to call"*). B needs a DLT registration and Hindi review for a text the Panel called "the same". |
| **DL6 — The hold** | Q8 (c) B's mechanism | **A** — widen 6.19c's re-file guard with a FOUND-ALIVE arm, to the rules H1–H8 below this table. **B** — store the filing (a new intake-attempt status `held`) and mint it on release. | A refuses the filing (⛔ claim, ⛔ lock — N6): ⛔ one is notified, the family calls, the helpline passes the claim id to the District Admin, and the claim is filed AGAIN after the release — PQ3 (a) asks the Panel. B mints a claim with ⛔ contact (G15) and needs a release queue, a new enum value and an override-like mint. |
| **DL7 — What the family meets while held** | Copy (WHETHER they are told why is PQ3) | **A** — built to PQ3's suggestion: the app's re-file state gains a found-alive variant with ⛔ reason — title *"This claim cannot be filed yet"* (the shipped title *"This claim was closed"* is wrong here), body *"A District Admin must check this claim before it can be filed. Please call the helpline."* + the Hindi *"यह दावा अभी दर्ज नहीं किया जा सकता"* / *"यह दावा दर्ज होने से पहले ज़िला प्रशासक को इसकी जाँच करनी होगी। कृपया हेल्पलाइन पर कॉल करें।"* (all approved word for word, `-635`); the helpline operator's card (staff, author's) *"A District Admin must let this claim through before it can be filed — the member was found alive after an earlier claim. Give them this claim id: {id}."* — text only, ⛔ form; the District Admin's release form (H6) *"The member was found alive on this claim. A new claim for them cannot be filed until you let it through."*, button *"Let one new claim through"*. **B** — reuse the 6.19c copy as is. | New copy keys ×2 locales (mobile real-`t()` leg — [[feedback_stub_must_call_not_transcribe]]). B tells the family a false reason (*"no response"*). |
| **DL8 — The helpdesk sentence** (Row 47 (a)) | New words (staff copy — author's) | **A** — *"… This stays so even if the claim is closed or refused; only a finding that the member is alive and innocent lifts it, and then the usual erasure rules apply."* (approved, `-635`); the two pinning tests updated. **B** — keep it and record "incomplete" on Row 47 (a). | One staff line. |
| **DL9 — `-147` cl. 3 re-read** (Row 47 (a)) | Record | **A** — record in the Task 0.4 entry: Q1 B (ratified) keeps `-438`'s result (a guilty member stays excluded; the `-146` sentence stays true); `death_confirmed` adds ⛔ freeze source or end (⛔ `claim.closed`); the hold adds ⛔ source (N6 — no claim is minted); the text touches neither ⇒ ⛔ change to the predicate or the sentence, ⛔ policy question. Each fact backed by an AC leg (AC6, AC10). | — |
| **DL10 — The Pariwar Admin's close** (`-637` Q2) — ANSWERED A, `-638` | When, and with what key | **A** — ONE new key `claim.close_fraud_flag` (district dimension; `district_admin`, `pariwar_admin`, + `super_admin`; ONE catalog bump). The writer, inside its transaction, lets a `pariwar_admin` close ONLY when the flagger is an active District Admin covering the claim's district AND ⛔ other active District Admin covers it (`role_grants` ⋈ active users); else 409 `district_admin_available`. ⛔ Finding key for the Pariwar Admin. The work-list shows them those rows only; `viewer.can_close_flag` follows the same rule. **B** — the Pariwar Admin may close any flag they did ⛔ raise. | A is the Panel's words exactly; a district with ⛔ District Admin still waits for the Super Admin (⛔ covered by `-637`). B is simpler and WIDER than the ruling ⇒ back to the Panel. |
| **DL11 — The finding after a close** (`-637` Q4) — ANSWERED, `-638`: A; and B, ruled by `-639`, is DL12 | Shape | **A** — the existing finding route, key, proof of life and step-up; allowed on a flag closed as `death_confirmed`; refuses the flagger (`finder_is_flagger`) and the closer (`finder_is_closer`, new). Everything a finding does follows (release or guilty lock, the claim closed if closable, the one text). The flag is ⛔ re-opened, so approvals do ⛔ wait meanwhile. `viewer.can_record_finding` is true after a close for anyone else with the key. **B** — A, plus an optional one-time RE-OPEN that makes the claim wait again (Task 8). | A alone: a claim can be approved while the second District Admin is still checking, and under PQ1 A nothing then stops the money. B can make a real family wait twice ⇒ PQ5. |
| **DL12 — The one-time re-open** (`-639`; build shape by the author of record under `-638` item 3) | Shape | Steps `reopened` and `death_reconfirmed` in the SAME migration as `death_confirmed` (Task 1.1), each once per claim by the existing `one_step_per_claim_uq`; each a Tier-1 note, ⛔ finding. `reopenFraudFlag` (claim row lock): the finding's key, district-checked, a reason, its own step-up `fraud_flag_reopen`; refuses `not_closed_as_real`, `already_reopened`, `already_found`, `reopener_is_closer`, `claim_not_awaiting_approval` (`approved`, `settled`, `denied`, `closed`; `state_trustee_approved` is still awaiting the commit ⇒ allowed), `missing_note`. The SECOND close is DL3's writer and preconditions again, writing `death_reconfirmed`; it refuses the flagger and the re-opener (`closer_is_reopener`), and applies DL10 to whoever is barred (the only District Admin raised OR re-opened it). A finding may follow at any point, ⛔ by the flagger or by anyone who closed; the RE-OPENER may record it. Event `claim.fraud_flag_reopened`; the second close re-uses `claim.fraud_flag_closed`. `fraud_flag` gains `reopened_at`; `viewer` gains `can_reopen`. | Two more step values for every reader — all through N1's one definition. ⛔ Family message (⛔ asked). |

### DL6 A — the hold's rules (one copy; every AC and Task points here)

- **H1 — When.** The member has a COMMITTED `found_innocent` step on any claim in the Pariwar. The key claim **F** = the claim of the
  LATEST such step (`acted_at`, then `step_id`), whatever F's claim state (an `approved` / `settled` F is ⛔ in state `closed` and still
  counts). EVERY new claim is held, one release per mint. Keyed per Pariwar, as every death lock is.
- **H2 — Where.** `assertRefileAllowed`, so both mint paths, under the intake key and AFTER the claim door. It returns the LIST of
  confirmation ids to consume (possibly empty), and each mint consumes all of them in its own transaction.
- **H3 — The record.** `claim_refile_confirmations` gains `found_step_id` (FK to the step); `closure_id` becomes nullable; CHECK *exactly
  one of the two*; `one_open_per_claim_uq` is REPLACED by two partial uniques — one open row per claim per arm.
- **H4 — Which arm a write records.** The writer decides, ⛔ the request, in this order: the claim IS F ⇒ the found arm (`via: 'helpline'`
  ⇒ `district_admin_only`); else it has a `closed` closures row ⇒ 6.19c's arm unchanged, EVEN IF it also has a found step; else it has a
  `found_innocent` step ⇒ `not_most_recent`; else `not_closed`. (Refusing every non-F found claim would lock a family out for good: the
  death's latest closed-for-no-response claim can be an OLDER found claim.)
- **H5 — Both arms on ONE claim:** an open FOUND-arm release satisfies both (a District Admin satisfies `-254` too); an earlier open
  helpline confirmation ⛔ satisfies the found arm, ⛔ blocks its release, and is consumed with it. 6.19c's arm accepts an open row of
  EITHER arm on its claim, including a release recorded while that claim was F. On DIFFERENT claims both are needed; the
  409 names the found arm's claim first.
- **H6 — The District Admin's surface.** A release form (note required) in `FraudInvestigationPanel` on F, from the strict response's new
  `viewer.can_release_hold` (the claim is F AND H7 resolves `via` to `district_admin`; false for a Super Admin)
  and `refile_hold: { open_confirmation } | null`, posting to the existing confirmation route. Reached by the
  claim id the helpline passes on.
- **H7 — Role.** On the found arm `resolveRefileScope` resolves the DISTRICT target even for a Pariwar-wide grant, and `via` is
  `district_admin` if ANY of the actor's `district_admin` grants covers it — else a person holding both roles resolves to `helpline`.
- **H8 — The wire.** The 409 code is unchanged; the 6.19c arm's `details` stay `{ closed_claim_case_id }`; the found arm adds `reason` —
  `'member_found_alive'` on the staff routes (helpline intake, override), `'district_admin_check'` on the member route (N9) — and its
  own message (the shipped one says the family did not respond).

## Panel questions — ONE non-blocking note (`trustee-panel-routing-note-2026-12-25-6-22f-flagged-claims-wait-and-hold.md`, RULED — `2026-12-25-637`; its Q1–Q4 are PQ1–PQ4; the entries below are the questions as drafted)

⭐ **RULED:** PQ1 **A** · PQ2 **A**, and where the only District Admin raised the doubt the Pariwar Admin or the Super Admin closes (DL10) ·
PQ3 (a) **A**, (b) **A** · PQ4 **B** (DL11). ⛔ covered: a district with no District Admin; a finding by the Pariwar Admin.

Each was a gap the ruled words leave; each has a BUILT side that holds go-live (roster Row 47 (b) / (c)), ⛔ build or merge.

- **PQ1 — A claim flagged AFTER it was approved: is it still paid?** (Members pay the family DIRECTLY once the drive opens; the Trust holds ⛔ money. The note also asks whether a drive ALREADY OPEN pauses.) ⭐ THE ONE FACT: Q7 A makes a flagged claim wait at APPROVAL; a flag can
  be raised on a claim already approved (6.22: *"any state"*), and nothing then stops its payment — and an innocent finding cannot close an
  approved claim (row `6-22c`). `-477` recorded *"under A a flagged claim is ⛔ payable"*, which holds only for a flag raised BEFORE
  approval; `-438` Consequence 1 (*"the flag must not go live while a flagged claim can be paid"*) is then unmet for the rest. Options:
  **A** nothing more (as built) — cost: a living member's false claim, approved before anyone flagged it, can be paid during the
  investigation; Row 47 (b) needs a superseding decision of Consequence 1. **B** payment waits too while a flag is open on an approved
  claim (a new hold before money moves — a separate build, row `6-22c`'s territory) — cost: a real family flagged after approval waits for
  the District Admin; a second build. *Built: A. Suggest: B.*
- **PQ2 — May the person who closed a flag as "the death is real" be the person who flagged it?** (`-480`'s own NOT covered.) ⭐ THE ONE
  FACT: one person can hold both jobs — a Super Admin, or someone given both the helpline and the District Admin role; and the Panel has
  also let a District Admin raise a fraud after a real death (`-478` Q4 B, ⛔ built). The finding already refuses its flagger (`-238` cl. 3's two people). Options: **A** ⛔ — the closer must differ from the flagger, as for a finding (built) — cost: whoever
  flagged must leave the close to someone else; a district with ONE District Admin who also flagged waits for a Super Admin. **B** anyone with the key — cost: one person could both raise and dismiss a
  doubt about a death. *Built: A. Suggest: A.*
- **PQ3 — How the hold meets a family.** Two parts.
  **(a) Is the filing refused, or kept waiting?** You ruled that the new claim *"is held at filing until a District Admin lets it through"*.
  ⭐ THE ONE FACT: as built nothing is stored — the family is asked to call the helpline, the helpline passes it to the District Admin, and
  after the release the family files AGAIN. Options: **A** refused, then filed again (built) — cost: nobody is notified; a family that does
  not call waits for ever, and files twice; a wrong filer who files first uses up the release. **B** the filing is kept and goes in by
  itself when the District Admin lets it through, who sees it on a list — cost: a second build, and the family's contact details must be
  taken at the held filing. *Built: A. Suggest: A* — because the family must speak to a person either way.
  **(b) Are they told why?** ⭐ THE ONE FACT: the filer may be the person who lied. Options: **A** no reason: *"A District Admin must check
  this claim before it can be filed. Please call the helpline."* (built) — cost: an honest family learns why only by calling. **B** say
  why: *"… because the member was found alive after an earlier claim."* — cost: tells a possible fraudster the hold's reason. *Built: A.
  Suggest: A.* (The Hindi of the built line: approved by BigDev 2026-12-25 — [[user_bigdev_reads_hindi_member_copy]].)
- **PQ4 — A flag closed as "the death is real" by mistake: can it be put right?** ⭐ THE ONE FACT: if the member is in fact alive, that claim
  can ⛔ be flagged again and ⛔ finding can be recorded on it, and only an innocent finding on EVERY claim naming them unlocks a member —
  so the living member stays locked for ever. The cost the Panel accepted (`-480` F1 A) named only that *"a false claim"* gets through.
  Options: **A** nothing more (as built) — cost: that member has no way back. **B** a District Admin (⛔ the one who closed it) may still
  record a finding after such a close — cost: a family told nothing is wrong can later have its claim closed; a small second build;
  and it would change your answer of 21 November (F1 A), under which the investigation ends when the flag is closed.
  *Built: A. Suggest: B.* Holds go-live of the close (roster Row 47 (b)). (Build note: a ruling of B amends `-480` F1 A by name and
  replaces N3's one-end index.)

- **PQ5 — May a flag closed as "the death is real" be opened again, once, so the claim waits?** RULED **B** (`2026-12-25-639`), with the six
  rules of its own note (`trustee-panel-routing-note-2026-12-25-6-22f-follow-up-reopen-a-closed-doubt.md`). Built by DL12, AC15, Task 8.

## Acceptance Criteria

1. **The wait, at all seven approval acts (Q7 A / F1 A).** With an OPEN flag (N1) on a claim, each of the six gate callers AND `resolveEscalation` refuses an `approved`
   outcome with 409 `<prefix>.fraud_flag_closure_required` `{ reason: 'flag_open' }` (mapped in all four handlers — ⛔ 500), at both
   `district_admin` and `final` steps and on the `-251` waived approve; a DENIAL / refusal at each site is ⛔ gated. The 6.22 PQ7 tests — the
   domain leg AND its HTTP twin (G5) — are FLIPPED to assert the refusal at both steps, and RENAMED *"PQ7 (ruled A)"*. An escalation
   refused by the flag writes nothing (the escalated row stays live). Order: after the membership check, before the
   final-only conjuncts (an existing earlier refusal keeps its code — a claim missing a certificate AND flagged answers the certificate
   first; one order leg).
   - *Appended 2026-12-25 (code review round 2, CR2-D1; the words — `2026-12-25-635`, dated line, its lines 58–60):* the 409's
     details are no longer always `{ reason: 'flag_open' }`. Where the district's only District Admin raised the doubt or opened it
     again (DL10's rule) the reason is `flag_open_no_district_admin`, and after a re-open the details also carry `reopened_at`. The
     message is one of four approved sentences, by those two facts. The claim still WAITS in every case; nothing else of AC1 changed.
2. **The wait ends.** After `death_confirmed` the claim passes the conjunct and approves through every other conjunct unchanged (one
   leg at P1, one at a final site). After `found_innocent` / `found_guilty` the flag is ⛔ open (a pure-function leg — such a claim is
   closed by its finding, so it never reaches approval). A claim with ⛔ flag is unaffected (existing approval specs pass UNEDITED).
3. **The commit (DL1 A).** A claim flagged at `state_trustee_approved` is skipped by the commit with `fraud_flag_open` (and by
   the pending preview — which runs only while a disaster window is active, so its leg seeds one); after the close it commits. A race leg: a flag and an approval of one claim, concurrently — whichever commits first,
   the other sees it (G2); ⛔ an approved claim with a flag recorded before the approval's read.
4. **The close (F1 A).** `POST …/fraud-investigation/close` (District Admin of the member's district, step-up `fraud_flag_close`, a note)
   on a flagged claim whose certificate is `accepted` and whose ground inspection is complete writes ONE `death_confirmed` step (note
   Tier-1), the `claim.fraud_flag_closed` annotation and the audit, in one tx; the claim's state is unchanged. Each refusal of DL3 is a typed
   409 (`missing_note` 400) with ⛔ write and a `_rejected` audit; `closer_is_flagger` is driven by ONE person holding both roles; the certificate and inspection refusals read the ONE definitions (G7 — a
   source pin that the module imports them, ⛔ re-implements). A member with ⛔ posted district: 403 for the District Admin AND the Super
   Admin (one leg — G9, `6.22f-D4`). Idempotent replay by step id + actor.
   - *Appended 2026-12-25 (code review):* *"and the audit, in one tx"* is ⛔ what was built. The step and the `claim.fraud_flag_closed`
     event are in one transaction; the audit line is emitted AFTER the commit, best-effort, as 6.22's flag and finding do.
   By claim state — the close is allowed in EVERY state when the preconditions hold, and changes none:

   | Claim state | Close | Leg |
   |---|---|---|
   | before the review window | refused until the certificate is accepted and the inspection complete | one |
   | the review window | allowed when both hold | one |
   | `state_trustee_approved` / `approved` / `settled` | allowed while both STILL hold (an inherited visit can vanish after the vote — `commit-recheck.ts`); else refused (`6.22f-D2`) | `approved` |
   | `denied` / `closed` | allowed if both were recorded; else refused, and the row stays on the work-list (`6.22f-D2`) | `denied`, both ways |
5. **A finding after a close (N3, DL11; PQ4 B).** On a flag closed as `death_confirmed`, a District Admin who is neither flagger nor closer
   records innocent or guilty with the usual proof, and everything a finding does follows (innocent ⇒ the member is released once every
   other claim naming them is found innocent; the claim closed if closable; one text). The closer → 409 `finder_is_closer`; the flagger →
   `finder_is_flagger`; each ⛔ write. A close after a finding → `already_found`; a second close → `already_closed`. Concurrent close + finding,
   both orders: finding first ⇒ the close is refused; close first ⇒ the finding (another actor) is recorded. Readers then show `found`.
   **5a. The Pariwar Admin's close (DL10; PQ2).** Allowed when the only active District Admin covering the district raised the flag; 409
   `district_admin_available` when another covers it or the flagger is a helpline operator; 403 on the FINDING route always. Super Admin:
   allowed whenever they did ⛔ flag.
6. **The close is ⛔ a finding (N2).** After `death_confirmed`: ⛔ `claim_nominee_findings` row; `isDeathReportStanding` unchanged; the
   account overlay unchanged; `readClosedMemberAliveBulk` ⛔ counts it (the staff label stays off); `/sahyog`, Sahyog Vivran and In
   Memoriam still list the drive (`ALIVE_FINDING_STEPS` unchanged); the fraud-register reads ignore it. Every G6 reader shows `closed`
   (⛔ `found`, until DL11's finding); the work-list drops the claim; the helpline status (`helpline.fraud.status.closed`, new —
   a missing key renders raw) reads *"Closed — the death was confirmed"* (staff copy, approved — `-635`).
7. **The text (Q8 (a) A).** A claim closed by its own fraud finding (innocent OR guilty) gets ONE `claim_suspicion_notices` row, purpose
   `closed_member_alive`, sent to the filer (`readRefusedFilerRecipient`) with the registered `closed_notice` text in the filer's locale;
   ⛔ a second (the UNIQUE); ⛔ row for: a found step on an already-closed claim, a claim closed `held_by` a found-alive claim, an
   `approved` / `settled` claim a finding did not close, a `death_confirmed` close (N5 — one leg each). A config gap holds the row (RB12),
   ⛔ uses it up. An erased / unresolvable name → `no_target` (existing); so does a claim closed
   before its contact was recorded (⛔ alarm — stated, accepted). The sweep is driven end to end for the new purpose (⛔ only the selector —
   the hand list in G12 fails silently), and an unknown purpose is a compile error in the selector and `recheck`.
8. **The text's words.** The en string sent is byte-identical to the Panel's line plus the helpline number (`closed_notice`); the lockstep
   test and the sixteen-row sheet test pass UNEDITED (⛔ new template — DL5 A). The comments that say a fraud close is *"⛔ Never texted"*
   (`events.ts`, the registry description) are rewritten.
9. **The hold (Q8 (c) B) — rules H1–H8.** For a member with a committed `found_innocent` step, a new intake is refused 409
   `claim.refile_requires_confirmation` and writes ⛔ claim, ⛔ attempt, ⛔ event (N6 — assert the member's overlay and `isDeathReportStanding`
   stay released), at BOTH mint paths. The override leg needs a non-`closed` against-claim, e.g. an `approved` found one (a `closed` one is refused
   earlier by `IntakeOverrideAgainstClosedClaimError`) and a member who passes the door; its attempt stays `pending`. After a release on F
   ONE mint passes and consumes it; the NEXT is held again. A convergence onto a standing claim is ⛔ held. A member with ONLY guilty findings is ⛔ held. The
   6.19c arm keeps its behaviour, code and exact `details`. Both arms: on ONE claim a single release passes, also with an older open helpline
   confirmation present (H5); on two claims both are needed — incl. F = the later-found claim while an OLDER found claim is the
   latest closed-for-no-response one: its helpline confirmation is still recordable, and the family can file (H4). The race, both orders: finding first ⇒ the waiting intake is REFUSED (the
   flipped 6.22 leg); intake first ⇒ it mints, and the finding still releases only its own claim. Wire: the member route's body contains
   ⛔ `member_found_alive` anywhere (N9); the staff routes' does.
10. **Only a District Admin lets it through (N7, H4, H6, H7).** The release is done from the District Admin's panel (H6) and by a person
    holding BOTH roles; a helpline-only operator gets 409 `refile_confirmation.district_admin_only`, a Super Admin 403
    `role_not_recordable`, each with ⛔ write; a claim neither closed-for-no-response nor found innocent → `not_closed`; an older found claim with ⛔ `closed` closures row
    → `not_most_recent`. The DB refuses a row with both or neither key. **Erasure:** a found-innocent member who later leaves and is erased
    has every such note replaced by the sentinel (an RTBF leg as `twt_app`, so a missing GRANT fails it).
11. **What the family and staff see while held (DL7, PQ3 built).** The app shows the held variant (own title and body, ⛔ reason) in both
    locales through the real `t()`, reached ONLY from the wizard's 409 `details.reason` — ⛔ change to the certificate-status GET (G14); a
    phone still holding the closed claim keeps the shipped "please call the helpline" screen, and its family files through the helpline.
    The helpline card is text with the claim id and ⛔ form; the District Admin's panel has the release form (H6). `pnpm microcopy:check` and `pnpm i18n:check` pass (admin copy
    avoids the bare word "report" — 6.22 TR16).
12. **The staff label stays true.** *"Closed — the member was found alive"* appears exactly where it does today; ⛔ on a `death_confirmed`
    claim (AC6).
13. **The helpdesk sentence (DL8).** The line reads as approved; both pinning tests updated; ⛔ other helpdesk line changes.
14. **Gates and pins.** `approval-warnings.test.ts`' transitive leaf scan includes the new module (N8); a source pin that
    `assertClaimApprovable` calls it once; `resolveEscalation` calls the assert (source pin); the contracts lockstep (`FraudInvestigationStepKind`), the error-code set test, the audit-type
    list, the event count (`dpdpa-consent-events.test.ts` 41 → 43: closed, re-opened) and the frozen vocabulary (a `STORY_6_22F_CLAIM_EVENTS`
    literal in `nominee-name-check-events.test.ts`), `VERIFIER_CONSOLE_MAX_READS` 36 → 37 at its four pins, the permission catalog (77 → 78, one key — READ LIVE; `permissions.test.ts`), the two no-decision fences (TR12) and the RLS regression spec (the three new CHECK arms, an unknown
    step still refused) updated; the "gates nothing" doc lines (G5) rewritten. `pnpm typecheck` (every package — tests included,
    [[feedback_typecheck_after_writing_tests]]), `turbo lint`, `turbo test`, `pnpm microcopy:test` and `ci:local` green before the PR
    ([[feedback_run_turbo_lint_and_test_before_pr]]).
15. **The one-time re-open (DL12; PQ5 B).** On a claim awaiting approval whose flag was closed as real, a District Admin who did ⛔ close it
    re-opens it with a reason: the claim then waits at all seven acts and the commit (AC1's shape — one leg at P1, one at a final site, one
    at the commit) and returns to the work-list; every G6 reader shows it open. The closer → 409 `reopener_is_closer`; a second re-open →
    `already_reopened`, also after the second close; an approved, settled, denied or closed claim → `claim_not_awaiting_approval`; each ⛔ write
    with a `_rejected` audit. The ORIGINAL flagger, holding the District Admin role, may re-open. It ends by a finding (the re-opener may record it)
    or by a second close, which needs the certificate and inspection again, refuses the flagger and the re-opener, and lets the Pariwar Admin act only
    where the only District Admin raised or re-opened it. After the second close the claim approves, and a direct finding is still possible. Races on
    the claim row, both orders: re-open vs approval (approval first ⇒ `claim_not_awaiting_approval` or, before the commit, the commit holds it);
    re-open vs finding (finding first ⇒ `already_found`).

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST, no code** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 Preflight: `git fetch origin`; `2cbb938de` is an ancestor of HEAD; `git diff --name-only 2cbb938de origin/main -- apps packages
        scripts` and `git log 2cbb938de..origin/main -- .decision-log.md _bmad-output docs/launch-gate-inventory` read (re-trace any G
        whose file moved, by FUNCTION); grep `.decision-log.md` entries NEWER than `-480` for `Q7`, `Q8`, `F1`, `fraud flag`, `re-fil`
        ([[feedback_check_later_rulings_before_calling_unruled]]); re-read every NUMBER live across branches AND worktrees;
        `ListAgents` + `git branch --show-current` before EVERY commit. Re-read the Niyamavali (record the sha).
  - [x] 0.2 BigDev answers DL0–DL9 (verbatim) and approves, word for word: DL7's family title and body (en + the Hindi drafted here), AC6's helpline status, the
        `closed_notice` Hindi as registered (G12 — DL5 A), DL4's two staff lines, DL7's staff lines and button, and DL8's sentence. AMEND this
        story to the answers (every DL, AC, Task and Policy sentence that states a proposed option).
  - [x] 0.3 The Panel note (PQ1–PQ4) WRITTEN from `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md` (by path —
        §0 first, THE ONE FACT, options with an honest cost on every option, evidence LAST); status WRITTEN, ⛔ sent; committed ALONE. The
        SENT line is BigDev's act ([[feedback_shown_to_panel_means_sent]]). When ruled: a Trustee-ratified entry, the note's ruling block,
        then amend this story before the code that depends on it lands. — WRITTEN 2026-12-25 (`87e459443`); RULED 2026-12-25 (`-637`).
  - [x] 0.4 Decision (author-commit, next free id READ LIVE): DL0–DL9 as answered; DL5's amendment of `-479` item 1 (ii) BY NAME (*"a
        new DLT template"* → the registered `closed_notice`, the same template); DL9's `-147` cl. 3 result; the approved words; ⛔ key minted.
        Stage in the scratchpad; anchor the insert on `^### Decision` ([[project_decision_log_writes_user_inserted]]); verify additive-only;
        committed ALONE.
  - [x] 0.5 Records, each dated: roster Row 47 — (a) "helpdesk sentence + `-147` re-read: BUILDING by `6-22f`", (b) "BUILDING; PQ1 open —
        Consequence 1 unmet for a claim flagged after approval until ruled; PQ2, PQ4 open for the close", (c) "BUILDING (text + hold); PQ3
        open"; Row 22 — the found-alive close is a FOURTH use of these texts, outside its counsel question and privacy-policy purpose until
        added; Row 23 — the `closed_notice` Hindi review now covers this use too; DLT sheet rows 9 / 10 — the use column gains "and a claim
        closed by a fraud finding (`-477` Q8 (a) A)" (⛔ text or id change); `deferred-work.md` —
        the 6.22 Q7 and Q8 items "BUILDING by 6.22f", and a NEW item `6.22f-D1` *"a flag closed as 'the death is real' can never be raised
        again on that claim (one flag per claim, 0197) — a later doubt has no route"* — and a living member so closed stays locked — (owner the Panel; trigger PQ4's ruling); `6.22f-D2` *"a flag on a denied, closed, approved or settled claim
        without an accepted certificate and a complete inspection cannot be closed as real unless a reversal re-opens the window; it stays on
        the work-list"* (owner BigDev;
        trigger the first such row); `6.22f-D3` *"any earlier fraud close would be texted on the first configured sweep — the selector has ⛔ start
        date"* (safe while Row 47 bars production steps; trigger Row 47's closure); `6.22f-D4` *"a flag on a member with no posted district can be neither found nor closed, and is not on the
        work-list"* (owner BigDev; trigger the first such flag); the `epics.md` entry for Story 6.22f (the 6.22d precedent — placement deliberate, Epic 6 retrospective `done`, ⛔
        "correct" it).
- [x] **Task 1 — The step and the close (DL2, DL3, DL10, DL11; AC4–AC6)** ⚠ `death_confirmed` is ALSO an unrelated ground-inspection answer key
      (`claims.ground-inspection.routes.ts`): scope every grep and pin to the fraud-step type.
  - [x] 1.1 Migration (next free number, READ LIVE; hand-written; journal entry — [[project_sibling_migration_when_order_shared_db]] if a
        sibling lands first): re-add `…_step_check` and `…_coherence_check` with `death_confirmed`, `reopened` and `death_reconfirmed` (DL12). ⛔ New index (N3). ⛔ edit 0197.
  - [x] 1.2 TS schema tuple, `listFraudInvestigationSteps` order map, RLS regression spec cases.
  - [x] 1.3 `closeFraudFlagAsDeathConfirmed` in `fraud-investigation-persist.ts` (DL3's and DL10's refusals; row lock only; replay); `finder_is_closer`
        in `recordFraudFinding` (DL11 — its order map and every reader let a finding win over a close); the new key and catalog bump (DL10); error reasons in `errors.ts`; the event (payload schema, `CLAIM_EVENT_TYPES`, schema map, registry, an
        explicit identity case in `state.ts`).
  - [x] 1.4 The ONE open-flag leaf `claim/fraud-flag-approval.ts` (N1) and every G6 reader moved onto it (status `none | flagged |
        found | closed`).
  - [x] 1.5 Route + handler + step-up context + audit types + contracts (request/response, error codes) + `translateFraudRefusal`. The strict
        `FraudInvestigationResponse.viewer` gains `can_close_flag` (DL10's rule, the flag is open, ⛔ the flagger — independent of the next field, so the
        disabled button still shows its reason) and `close_blocked: 'certificate_not_accepted' | 'inspection_not_complete' |
        null`, judged on the server. Add the new audit types to the hand list in `audit-log-sink.test.ts` (it does ⛔ go red).
  - [x] 1.6 Admin: `FraudInvestigationPanel.tsx` — a "Confirm the death is real" action for whoever DL10 allows, shown only while the flag is
        open; after a close the finding form stays available to another holder (DL11); disabled with the reason from `viewer.close_blocked` (⛔ the console's `certificateAccepted`, which also requires a
        non-stale determination — F1 asks only for `accepted`); step-up via
        the shared `StepUpPanel.tsx`; the helpline status line; the work-list. Re-word the staff lines that name a finding as the
        only end (`helpline-claims/i18n-en.ts` "then confirms the member is alive…", `claim-verification/i18n-en.ts` "Open one to record the
        finding", `workList.empty`, `youFlagged`); every new code needs words in the CLOSE form, and `fraud-investigation.test.tsx` *"EVERY code
        the contract lists has words in the finding form"* gets an explicit close-only list. Component tests (each refusal mapped to copy, focus rules as
        6.22's panel).
- [x] **Task 2 — The wait (DL1, DL4; AC1–AC3)**
  - [x] 2.1 `assertNoOpenFraudFlagForApproval` in `assertClaimApprovable` (N4 position) and in `resolveEscalation` (`approved` only; correct the
        "⛔ No approval gate runs here" comment and the gate's own doc-block); `FraudFlagOpenError`; the four mappers; one
        message module; the `COMMIT_RECHECK_SKIPS` value and its re-check arm.
  - [x] 2.2 Flip and rename BOTH 6.22 PQ7 tests; one leg per site (copy `membership-check-approval.spec.ts`' six-site shape) + the
        escalation + the waived
        approve + the order leg + the commit leg + the race leg.
  - [x] 2.3 DL4: the bulk `fraud_flag` read; contract field on the packet and in `cycle-freeze.ts`, `r9-voting.ts`, `correction-closure.ts` (both closure
        shapes; the second is assembled in `claims.correction-escalation.handlers.ts`); fixtures of each gain the field;
        P1's `canApprove` / `approveBlockedReason`; the history line on `PendingCaseCard.tsx`, `R9CasePanel.tsx`,
        `EscalationPanel.tsx`, `PariwarClosureStrip.tsx`; the new 409's words in `nominee-errors.ts` with an `endsWith` arm in
        `CycleFreezePage.tsx` and `R9CasePanel.tsx` and the `verifier_decision.*` arm in `VerifierConsoleRoute.tsx` (⛔ arm ⇒ the raw code shows);
        an `available: false` leg per surface; tests per surface (a negative leg first
        waits for the data — [[feedback_story_validate_footguns]] #91 (a)).
- [x] **Task 3 — The text (DL5; AC7–AC8)**
  - [x] 3.1 Migration: the purpose CHECK and both detail CHECKs; schema tuple; the detail grammar.
  - [x] 3.2 The selector arm (ONE fragment), the locked re-check in `beginSuspicionNotice`, `MESSAGE_OF` → `closed_notice`,
        `LOCALES_OF`, `SUSPICION_NOTICE_SWEEP_PURPOSES`; explicit arms + `never`; its own closing-event read (⛔ `readClosingEvent`).
  - [x] 3.3 Rewrite the *"⛔ Never texted"* comments (G10, G12) and widen `$comment.suspicion_sms` / `$comment.closed` (en, hi) to name this use. Legs per N5 shape, the config-gap hold, once-ever, the guilty arm.
- [x] **Task 4 — The hold (DL6, DL7; AC9–AC11)**
  - [x] 4.1 Migration (H3): `found_step_id`, nullable `closure_id`, the one-of CHECK, the two partial uniques, `GRANT UPDATE
        (note_ciphertext)` to `twt_app`; schema. `member/anonymize.ts`: ONE statement keyed on `deceased_member_id`, outside the has-claims
        block; pins — `rtbf-anonymize.test.ts` 39 → 40, 35 → 36 and the distinct-table set 36 → 37 (add the table to the expected list), `claim-correction-closure-policy-regression.spec.ts`' frozen list (drop
        `note_ciphertext`, add `found_step_id`).
  - [x] 4.2 `refile-guard.ts`: H1, H2 (the list), H4, H5; key on the STEP table (N8); `icp.ts` — both mints consume the list. ⛔ Change to
        `readRefileRequiresConfirmation`'s 6.19c answer (G14); rewrite the file header's "re-files freely".
  - [x] 4.3 API: H7 in `resolveRefileScope` / the handler; H8 at the three mint handlers (a `revealRefusalReason`-style option, true on staff
        routes only); `district_admin_only`; `viewer.can_release_hold` + `refile_hold`; contracts.
  - [x] 4.4 Admin: the release form in `FraudInvestigationPanel.tsx` (confirm that a District Admin can open F by id when it is `closed`); the
        helpline card by reason, text only on this arm. Mobile: the wizard's 409 branch in `relationship.tsx` reads `details.reason` and opens
        `refile-helpline` with a variant param (confirm the mobile `ApiError` exposes `details`; `refile-copy-resolves.test.ts` pins the literal
        route call); keys in `packages/i18n` en + hi (approved words only); the real-`t()` leg.
  - [x] 4.5 Legs per AC9–AC11, incl. the N6 "nothing locked" assertions and the 6.19c specs unchanged.
- [x] **Task 5 — The helpdesk sentence (DL8; AC13)** — the line and its two tests.
- [x] **Task 8 — The one-time re-open (DL12; AC15)** — runs after Task 2 and before Task 6
  - [x] 8.1 `reopenFraudFlag` and the second close; the event, registry, `state.ts` case; error reasons.
  - [x] 8.2 Route `POST …/fraud-investigation/reopen`, the step-up context, audits, contracts (`reopened_at`, `can_reopen`), `translateFraudRefusal`.
  - [x] 8.3 Admin: the re-open action and the re-opened lines in `FraudInvestigationPanel.tsx`, the approvers' line, the helpline status — the seven
        approved lines below, word for word. Add `reopenFraudFlag` to the two no-decision fences (TR12).
  - [x] 8.4 Legs per AC15.

  **The re-open's words (approved, `2026-12-25-638` dated line):**
  1. Button: *"Open this doubt again"*
  2. Beside it: *"The death was confirmed on {date}. If you now have reason to think the member is alive, you can open the doubt again, once. The claim will wait until it is settled."*
  3. Approvers, waiting: *"Waiting — the doubt was opened again on {date}. A District Admin must record a finding, or the death must be confirmed again."*
  4. Approvers, confirmed again: *"Flagged by the helpline on {date}; opened again on {date}; {name} confirmed the death is real on {date}."*
  5. Helpline status: *"Doubt opened again — waiting for a District Admin"*
  6. The closer tries: *"You confirmed this death, so someone else must open the doubt again."*
  7. Already re-opened once: *"This doubt has already been opened again once. If the member is alive, a District Admin can still record a finding."*
- [x] **Task 6 — Verify (AC14)** — typecheck all packages; `turbo lint` + `turbo test`; `pnpm microcopy:check`, `pnpm i18n:check`,
      `pnpm microcopy:test`; `ci:local`. A real-browser pass of the close and the console wait, OR recorded UN-ATTESTED
      ([[feedback_record_unattested_no_backfill]]; [[project_agent_chrome_cannot_reach_localhost]]). Say "proven RED" only for legs actually
      mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
- [x] **Task 7 — Landing records** — Row 47 dated lines (each leg BUILT, ⛔ MET until the PQs are ruled and the Hindi approved); the
      `deferred-work.md` 6.22 Q7 / Q8 items "Closed by 6.22f" for what is built, `6.22f-D1` "Closed by 6.22f" (DL11, DL12)
      ([[feedback_closure_language_precision]]); the ledger.

### Review Findings

Code review 2026-12-25, `b340da8be...cfc8d8a7f`: one pass over the production code (5,004 diff lines), three layers. Each finding was
checked by reading the code; ⛔ none was reproduced by running. 0 decisions, 10 patches (2 medium, 8 low), 0 deferrals, 8 dismissed.

- [x] [Review][Patch] (medium; blind+edge) A Pariwar Admin's in-row panel disappears once their close succeeds: the close refreshes the work-list, the closed flag leaves it, and the panel with "Recorded: the death is real" and its focus goes too (AC13 (d)). Keep the done line at list level, outside the rows [apps/admin/src/routes/FraudInvestigationsRoute.tsx:143] — FIXED
- [x] [Review][Patch] (medium; blind+auditor) A Pariwar Admin can read the investigation of ANY claim in the Pariwar (who flagged, when, claim state; notes withheld), ⛔ only the DL10 rows: the read admits the close key and checks ⛔ row. Apply `readPariwarAdminMayClose` to a viewer without the finding or console key. ⚠ The AC5a route leg reads the case after a second District Admin appears and will need changing [apps/api/src/modules/claims/claims.fraud-investigation.handlers.ts:411] — FIXED
- [x] [Review][Patch] (low; blind+edge) After a lost response on the close, re-open or release, the screen says "This could not be recorded just now" although the refreshed panel shows it was recorded (6.22 R2-3's rule). Close / re-open: drop the line once the act is no longer offered (the "check" action and its help stay). Release: drop the generic line while a release is waiting. ⛔ New words [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:147; RefileHoldRelease.tsx:82] — FIXED
- [x] [Review][Patch] (low; edge) A failed background refresh of the work-list replaces the rows with the load error, unmounting an open in-row panel with its typed note. Show the error in place of the rows only when there is ⛔ data [apps/admin/src/routes/FraudInvestigationsRoute.tsx:106] — FIXED
- [x] [Review][Patch] (low; blind) The close form says "The claim stops waiting and goes on to approval." on a denied, closed, approved or settled claim, where that is false (AC4 allows the close in every state). On those states show only the first approved sentence [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:228] — FIXED
  - *Appended 2026-12-25:* *"the first approved sentence"* was wrong — neither sentence had been approved when the patch was made. BigDev read both afterwards and approved them (`2026-12-25-635`, dated line).
- [x] [Review][Patch] (low; auditor) AC15's "cannot re-open" legs are built from `FRAUD_FLAG_NOT_REOPENABLE_STATES` itself, so removing a state removes its leg and stays green. Write the four states literally [packages/domain/tests/integration/claim/fraud-flag-close.spec.ts:417] — FIXED
- [x] [Review][Patch] (low; auditor) AC6 / DL9: ⛔ leg shows that `/sahyog`, Sahyog Vivran and In Memoriam still list a drive after `death_confirmed`, or that the fraud-register reads ignore it (true by construction: `ALIVE_FINDING_STEPS` is unchanged) — FIXED
- [x] [Review][Patch] (low; auditor) AC1: ⛔ leg shows the Super Admin's escalation `refuse` / `close` going through on a flagged claim; the flag legs at that site drive only `approve` [packages/domain/tests/integration/claim/fraud-flag-approval.spec.ts] — FIXED
- [x] [Review][Patch] (low; auditor) AC4: ⛔ cross-district 403 leg for the close or the re-open (the RB1 leg covers the finding and the read) [apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts] — FIXED
- [x] [Review][Patch] (low; auditor; record only) AC4 says the step, event "and the audit, in one tx": the step and event are, the audit is written after commit and best-effort (6.22's pattern). Add a dated line to AC4 [apps/api/src/modules/claims/claims.fraud-investigation.handlers.ts:225] — FIXED

*Patches applied 2026-12-25 (uncommitted), all 10. Without a database: typecheck and lint (admin, API, domain); unit suites admin 3,136,
API 1,717, domain 4,915; `microcopy:check`, `microcopy:test`, `i18n:check`, the human-actor and access-wrapper gates. The 9 new or
changed admin legs were run against the unfixed admin code: all 9 failed there. With a database (a fresh `postgres:16.16-alpine`,
BigDev's "yes" for the migrate; removed after): the four spec files with the new legs 82 (domain) + 47 (API) passed; the old read
handler failed the two DL10 legs; adding `death_confirmed` to `ALIVE_FINDING_STEPS` failed the public-surfaces leg (both restored).
⛔ No mutant run for the AC1, AC4, AC15 or register legs.*

*`ci:local` on a second fresh database: ⛔ GREEN — `test (unit)` and `integration-tests` FAILED, every other job passed (`a11y-axe`
included). `test (unit)`: 105 mobile legs in 4 files, at load ~34 on 8 cores; the 4 files run alone 279 / 279; turbo then cut off the
admin, API, domain and jobs unit tasks. `integration-tests`: domain 670 of 671 files, one leg (`joining-next-step.spec.ts`,
"read-only": it counts `events_log` across the whole database and saw 5 more); alone 28 / 28; a parallel file committing events is
the likely cause, ⛔ proven. The cut-off packages were then run serially on a third fresh database, all passed: events, jobs 2,671,
API 4,619 (2 skipped), niyamavali-engine, validity-service, channels, public (queue had passed in the `ci:local` run). ⛔ Not run: a
browser pass of the changed screens.*

*A consequence of the DL10 read patch: a Pariwar Admin who closed a claim can no longer read it once the district has a second active
District Admin.*

*Appended 2026-12-25:* that sentence is too narrow. A Pariwar Admin can read a claim only while the district has exactly ONE active
District Admin and that person raised or re-opened the doubt; losing that District Admin (disabled, removed, replaced) ends the read
too. No screen lists a closed claim for a Pariwar Admin, before or after the patch.

*Browser pass of the changed screens, 2026-12-25 (made-up data; Chrome on the Mac; sign-in by a cookie helper; a fresh throwaway
database, removed after). Seen: a Pariwar Admin's close in a row ⇒ the row goes, the done line stays and holds the focus; a lost reply
on the close ⇒ the row stays with its check and ⛔ "could not be recorded", the check says it was already recorded; a failed list
refresh ⇒ rows and a half-typed note kept, the error above them; a refused claim's close form ⇒ the first sentence only; the read of a
closed claim 200, then 403 (⛔ names) once a second District Admin exists; a District Admin's lost reply on the release ⇒ "has been let
through" alone, ONE release row. Lost replies and the failed read were FAULTS INJECTED by replacing `window.fetch`. ⚠ FOUND AND FIXED:
a held row moved to the BOTTOM of the list after a lost reply — it now keeps its place (one new admin leg, red on the unfixed route;
admin suite 3,137). ⛔ Not shown: the re-open form's lost reply, the approval and helpline screens, a screen reader, a production build.
`ci:local` was NOT re-run after this fix.*

*Appended 2026-12-25 — the LOOK-BACK (BigDev: "I think Pariwar Admin should be able to look back at their own confirmation";
`2026-12-25-638`, dated line). The DL10 read also admits a claim on which the Pariwar Admin recorded "the death is real", and the
flagged-claims page lists those under "Deaths you confirmed" (the work-list's new `confirmed_by_you`; `listDeathsConfirmedBy`; only for
a viewer who cannot open the claim's console; the newest 50). This replaces the consequence noted above: a District Admin change no
longer ends their read of a claim they confirmed. They see later steps too (a re-open, a finding); notes stay withheld. Run: typecheck,
lint, contracts 2,082, admin 3,139, API and domain unit suites, the copy, PII-scrape, OpenAPI, human-actor and access-wrapper gates; on
a fresh database the API route spec 48 / 48 (the look-back leg red with the wider read removed) and the domain fraud specs 133; seen in
Chrome (made-up data): the section, the two steps of a confirmed claim in a district with a second District Admin, and a claim moving
into the section when confirmed from its row. ⛔ `ci:local` not re-run. ⚠ The two new screen lines ("Deaths you confirmed", "you
confirmed on") are the author's, ⛔ approved yet.*
  *Appended 2026-12-25:* both APPROVED by BigDev (*"fine"* — `2026-12-25-638`, dated line).

#### Code review round 2 — 2026-12-25, the whole branch `b340da8be...f5f27cb5c`

Chunked A (`packages/domain`, `packages/events`, `scripts`; 4,318 diff lines), B (`apps/api`, `packages/contracts`, `apps/jobs`; 2,673),
C (`apps/admin`, `apps/mobile`, `packages/i18n`, `friction-budget.md`; 2,926); three layers on each, run in parallel, all read-only.
Five of the nine reviewers were cut off by a usage limit and resumed; all nine reported. Each finding below was checked by reading the
code at `f5f27cb5c`; none was reproduced by running, and no test, build or database command was run in this review.
1 decision (BigDev's, not the Panel's — staff words), 16 patches (4 medium, 12 low), 6 deferred (`6.22f-CR2-W1`..`W6`), 48 dismissed.
No high finding.

- [x] [Review][Decision] CR2-D1 (low; blind+auditor) The approvers' line "Waiting — a District Admin must record a finding or confirm the death is real." (`-635` line 4, also the 409's message) is shown in two cases where it is not true. (a) A claim flagged AFTER approval or settlement: the verifier console mounts the line on every claim and `fraudFlagBlockedReason` reads only the flag, so an approved claim reads "Waiting" though `-637` Q1 A lets nothing wait there. (b) The DL10 case: the district's only District Admin raised the doubt, so no District Admin can record the finding or confirm the death — the Pariwar Admin or the Super Admin must. Both need words that are not approved yet, so they are not a patch [apps/admin/src/modules/claim-verification/FraudFlagLine.tsx:16; apps/api/src/modules/claims/fraud-flag-closure-required-message.ts:13] — RESOLVED: the three lines APPROVED (`2026-12-25-635`, dated line, its lines 58–60) and BUILT (the round-3 block below)
- [x] [Review][Patch] CR2-P1 (medium; edge+auditor; checklist family 3 REAL GAP) A Pariwar Admin can read an investigation they can no longer close: the read admits a close-key-only viewer on `readPariwarAdminMayClose`, which has no "the flag is open" term (the work-list has it). Where the district's only District Admin raised the doubt and someone else ended it, the Pariwar Admin still gets every step's actor, date, finding kind and proof (notes withheld). Admit on an OPEN flag and `readPariwarAdminMayClose`; the look-back arm covers their own confirmations. One route leg [apps/api/src/modules/claims/claims.fraud-investigation.handlers.ts:423] — APPLIED; its live-database legs ⛔ run yet
- [x] [Review][Patch] CR2-P2 (low; auditor) The close tells a Pariwar Admin the investigation status of ANY claim in the Pariwar: `not_flagged` / `already_found` / `already_closed` are refused before the DL10 rule. Each probe needs the step-up and is audited. For `closingAs: 'pariwar_admin'` apply the DL10 rule before the status refusals. One leg [packages/domain/src/claim/fraud-investigation-persist.ts:590] — APPLIED; its live-database legs ⛔ run yet
- [x] [Review][Patch] CR2-P3 (medium; edge) A close refused IN WORDS inside a Pariwar Admin's row (`district_admin_available`, `already_closed`, `already_found`) is not held: the refresh drops the row, and the refusal, the row and the focus go with it; nothing says why. A successful background refresh drops a row with a half-typed note the same way. Hold a row while its panel shows a refusal or is open [apps/admin/src/routes/FraudInvestigationsRoute.tsx:101] — FIXED
- [x] [Review][Patch] CR2-P4 (medium; edge) The release form's note allows 2,000 characters; the route's body caps it at 1,000 (`CORRECTION_CLOSURE_NOTE_MAX_CHARS`). A longer note answers 400 and the screen says "This could not be recorded just now. Reload the page…", for ever. Use the contract's cap [apps/admin/src/modules/claim-verification/RefileHoldRelease.tsx:68] — FIXED
- [x] [Review][Patch] CR2-P5 (medium; edge) After the certificate is accepted on the same console page, the close form still says "The death certificate must be accepted first." with its button disabled: the certificate review refreshes the packet, the declaration and the history, not the investigation read, and a disabled button can start no refresh. Refresh the investigation read there too [apps/admin/src/api/hooks.ts:2876] — FIXED
- [x] [Review][Patch] CR2-P6 (low; edge+blind) Hiding the investigation panel unmounts the close and re-open forms (the finding form keeps its state in the panel): a write in flight loses its done line, a step-up hold is dropped, a lost response loses its "check" and its step id, and the parent's busy flag stays set, so a work-list row stays held and then goes without a word. Disable the disclosure while a step is busy, and clear the busy flag on unmount [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:198] — FIXED
- [x] [Review][Patch] CR2-P7 (low; blind+edge) A 4xx with no words of its own and not a 403 (400, 401, 429, an unknown 409) is treated as a lost response: "check" is offered, the note is locked and so are the other acts on the claim, though nothing was written. Treat a 4xx as not recorded: the existing generic line, the form left editable, no "check" [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:25] — FIXED
- [x] [Review][Patch] CR2-P8 (low; auditor+edge) The original flagger who re-opens the doubt (AC15 allows it) is shown "…You can still record a finding." beside "You flagged this claim, so someone else must record the finding…", with no finding form: the server answers `can_record_finding: false` for the flagger. Show the second sentence only when `can_record_finding` is true. A part of an approved line (`-635` line 13) shown alone — for BigDev to read [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:242] — FIXED
- [x] [Review][Patch] CR2-P9 (low; blind+auditor) "Recorded: the death is real. The claim no longer waits." is said after a close on a refused, closed, approved or settled claim (round 1's patch fixed the form's intro only). On those states say the first sentence only. A part of an approved line shown alone — for BigDev to read [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:85] — FIXED
- [x] [Review][Patch] CR2-P10 (low; auditor; checklist family 13 (d) REAL GAP) After a lost response, once the refresh shows the step recorded, the false "could not be recorded" alert is removed without a word and what is left (the check's help; the release's "has been let through") is in no live region and takes no focus: a screen-reader user's last announcement stays the false one. Give both lines `role="status"` [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:155; RefileHoldRelease.tsx:52] — FIXED
- [x] [Review][Patch] CR2-P11 (low; auditor+edge+blind; family 13 (d)) The panel keeps its done lines as bare strings, so a second identical result (a second release from the same panel; a second close after a re-open) changes no state: no focus move, no announcement. Keep them as objects, as the work-list does [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:124] — FIXED
- [x] [Review][Patch] CR2-P12 (low; edge+blind) Two 403s read wrongly: an in-row panel whose read is refused says "could not be loaded just now" (the row is stale; the refusal words exist), and after a refresh answers 403 the open-by-id box stays beside "Only a District Admin or a Pariwar Admin can see this list." [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:209; apps/admin/src/routes/FraudInvestigationsRoute.tsx:122] — FIXED
- [x] [Review][Patch] CR2-P13 (low; auditor) A Pariwar Admin with several rows gets identically named disclosure buttons ("Show the investigation — Investigation — is the member alive?"). Name each as the Open button is named (state and filed date, existing words) [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:193] — FIXED
- [x] [Review][Patch] CR2-P14 (low; blind) The helpline's "cannot be filed yet" card is cleared only when a claim goes through: after the District Admin's release, a resubmit that fails for another reason leaves "A District Admin must let this claim through" beside the new error. Clear the found-alive card when a new attempt starts [apps/admin/src/modules/helpline-claims/HelplineClaimPage.tsx:220] — FIXED
- [x] [Review][Patch] CR2-P15 (low; all three auditors; records and comments only) (i) Q8 (a) A and Q8 (c) B are cited as `2026-11-21-478` at 15 code sites; `-478` is Story 6.22b's note and has no Q8 — they are `-477`'s. Two sites are the headers of migrations `0250` and `0251`, which cannot be corrected after landing. (ii) The registry's descriptions of `claim.fraud_flag_closed` and `claim.fraud_flag_reopened` leave out that the Super Admin may do either anywhere. (iii) The comment above `approver` credits "Waiting —" to `-638` (it is `-635` line 4); a JSDoc sits above the wrong constant in the panel. (iv) The Dev Agent Record says the closure queue shows the flag on every row; on screen only the "no correction needed" item does [packages/domain/migrations/0250_closed-member-alive-notice.sql:2; 0251_refile-hold-found-alive.sql:2; packages/events/src/registry.ts:306] — FIXED
- [x] [Review][Patch] CR2-P16 (low; tests only) Legs that are missing, or cannot fail: (i) AC15's second close needing the certificate and the inspection again — no leg, and a title says there is one [packages/domain/tests/integration/claim/fraud-flag-close.spec.ts:421]; (ii) the gate's cross-Pariwar leg runs as `twt_app`, so row-level security hides the rows and the gate's own `pariwar_id` term is unproven — run it as the hold's is [fraud-flag-approval.spec.ts:342] (family 3); (iii) no leg records a finding AFTER a "death is real" close and then finds the one text due; (iv) over HTTP: a Super Admin's close, `already_closed`, and `admin.display_name_missing` on the close and the re-open; a title names a second close its body lacks [apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts:951]; (v) a denial leg asserts the absence of a role key no response carries, not the flagger's name [same file:1026]; (vi) the helpline's `closed` and `reopened` statuses are proven by key lookup, not rendered; (vii) the release's "every refusal has words" leg iterates the copy map itself; (viii) the mobile held screen is proven by source text only — moving the held branch below the plain return leaves it green; (ix) the admin's `NOT_AWAITING_APPROVAL_STATES` copies the domain's list with no lockstep leg; (x) titles: "an edited note goes out under the same step" edits no note [apps/admin/tests/fraud-flag-close-and-reopen.test.tsx:234], and four titles say the read ceiling is 36 while asserting 37 — APPLIED; the domain and API legs among them ⛔ run yet
- [x] [Review][Defer] CR2-W1 (low; blind+edge) "Deaths you confirmed" gives no sign that a confirmation was later opened again or ended by a finding (opening the row shows it), and it is cut at 50 with no "more" (200 at most; rows also on the work-list are removed after the cut) [packages/domain/src/claim/read.ts:365] — deferred: needs new staff words and contract fields
- [x] [Review][Defer] CR2-W2 (low; edge) Two findings for ONE member on two claims that overlap in time: `acted_at` is the transaction's start, so the hold can key on the finding recorded first (H1 says the latest) [packages/domain/src/claim/refile-guard.ts:146] — deferred: needs two overlapping findings; the step's clock is 6.22's
- [x] [Review][Defer] CR2-W3 (low; auditor) The second staff mint path (the convergence override) shows the held line with no claim id to pass on; only the helpline's own intake mounts the card [apps/admin/src/modules/helpline-claims/ConvergenceDecisionStrip.tsx:308] — deferred: the file is unchanged, AC11 names only the helpline card
- [x] [Review][Defer] CR2-W4 (low; blind) `6.22f-D2`'s rows (a flag that can be neither closed nor found) sit at the head of an oldest-first work-list with no next page: a page of them hides every newer flag [packages/domain/src/claim/read.ts:246] — deferred: a dated line on `6.22f-D2`
- [x] [Review][Defer] CR2-W5 (low; edge) A queued text job whose purpose the running worker does not know throws before any row is written and uses up its retries (an old worker during a deploy); the next sweep selects the claim again [apps/jobs/src/scheduler/claim-suspicion-notices.ts:143] — deferred, pre-existing
- [x] [Review][Defer] CR2-W6 (low; blind+edge) The database does not tie a release's `found_step_id` to a `found_innocent` step of the same claim (a plain foreign key; the policy spec inserts a `flagged` step there and it is accepted); the one writer always passes the right step [packages/domain/migrations/0251_refile-hold-found-alive.sql:17] — deferred: needs a composite key on the steps table, as `0198` did for the finding

*Applied 2026-12-25 (BigDev: "Apply every patch"; uncommitted), all 16. CR2-D1 — BigDev: "Draft new lines": the words are to be drafted
and shown to BigDev before anything is built; CR2-D1 stays OPEN until then.*

*What ran, with no database: typecheck and lint 40 / 40 tasks (domain, API, admin, jobs, events, contracts, i18n, mobile); unit suites —
admin 3,169, contracts 2,082, domain 4,915, API 1,717, jobs 1,770, events 47, mobile 3,887 of 3,888 (the one failure is
`field-worker-screens-render.test.ts`, a file this branch does not touch: 55 / 55 alone); `microcopy:check`, `microcopy:test` 453,
`i18n:check`, `pii:check`, the human-actor gate and its tests, the access-wrapper gate. The admin's new and changed legs were run
against the UNPATCHED admin source: 23 failed there (every CR2-P3..P14 leg, and the lockstep leg); the two CR2-P3 legs were also run
against a mutant of the one rule (`keepRow`), both failed — the first draft of the half-typed-note leg had SURVIVED that mutant and was
rewritten. The mobile order pin failed on a mutant that moves the held branch below the plain one. ⛔ Proven red: the helpline status
legs and the release's written-out codes (they add coverage; the code under them did not change).*

*⛔ Not run — every live-database leg, new and old: domain `fraud-flag-close.spec.ts` (the status-oracle leg, its other side, the
second close's blockers), `fraud-flag-approval.spec.ts` (the superuser read), `suspicion-notice.spec.ts` (a finding after a close);
API `fraud-investigation-routes.spec.ts` (CR2-P1's leg with the Super Admin's close and `already_closed`; the display-name leg; the
denial leg's named flagger). They need a migrated database, and this session had ⛔ go-ahead from BigDev for `db:migrate`. ⇒ CR2-P1 and CR2-P2 are
CODE CHANGES whose legs have not been seen to pass, or to fail on the old code. `ci:local` ⛔ run. ⛔ No browser pass of the changed
screens.*

*⚠ One run went where it should not have: the first unit run inherited the shell's `DATABASE_URL` (127.0.0.1:5432), so the domain and
events packages ran their live legs against that database, which is ⛔ migrated for this branch; they failed there (ground inspection,
the memorial tables, four events legs) and prove nothing either way. Whether that run left rows in that database was ⛔ checked.*

*CR2-P8 and CR2-P9 each show the FIRST sentence of an approved line alone (`youReopenedNoFinding`, `close.doneNotAwaiting`); CR2-P10
re-uses the check's help as what is announced. ⛔ Read by BigDev yet.*

*Status `done` → `in-progress`: CR2-D1 is open, and two server patches are unproven.*
  *Appended 2026-12-25:* both closed since — CR2-D1 approved and built, and CR2-P1 and CR2-P2 run: their legs fail on the old server
  code (the CR2-P2 leg answers `not_flagged`; the CR2-P1 leg gets a 200 carrying the investigation, the flagger's name in it) and pass on
  the patched code, on a fresh `postgres:16.16-alpine` (BigDev: "yes, run the live legs on a fresh container"). CR2-P14 was WITHDRAWN in
  round 3 (CR3-P11).

*Checklist verdicts (AI-6-5), families the branch touches:* 1, 2, 4, 5, 6, 7, 8, 9, 11, 12 — covered by test or by construction, each
named in the auditors' reports; 3 — REAL GAP CR2-P1 (CR2-P2 and CR2-P16 (ii) beside it); 10 — covered, with the titles and the ruling id
in CR2-P15 and CR2-P16; 13 (a), (c) — covered by construction; 13 (b) — not touched; 13 (d) — REAL GAP CR2-P10 and CR2-P11. A spoken
state on a device or with a screen reader is not constructible here and stays disclosed as not seen.

*Among the 48 dismissed, the ones raised by more than one layer:* the text's selector has no start date — already `6.22f-D3`; the four
"cannot re-open" states leave the appeal states re-openable — `-639` names that as its build reading; the first closer may confirm the
death again after a re-open — AC15 bars only the flagger and the re-opener; the step-up is not tied to one claim — 6.22's design; a
missing English template id for `closed_notice` — the sweep holds the row with an alarm (RB12 leg).

#### Code review round 3 — 2026-12-25, the round-2 fix set and CR2-D1's build (the working tree against `f5f27cb5c`, 2,515 code diff lines)

One chunk, three layers in parallel, all read-only; all three reported. Each finding below was checked by reading the code; the
server-side ones were then run. 0 decisions, 12 patches (1 medium, 11 low), 6 deferred (`6.22f-CR3-W1`..`W6`), 14 dismissed. No high
finding.

- [x] [Review][Patch] CR3-P1 (medium; edge) A regression in CR2-P7: after a LOST response the "check" re-sends the step, and if THAT request is answered 429, 401 or 400 the form said "could not be recorded", dropped the check and never said what happened — though the first send may have been written. Once a send's outcome is unknown, a later untyped 4xx keeps the check [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:33] — FIXED
- [x] [Review][Patch] CR3-P2 (low; blind+edge) CR2-P9's done line was chosen from the claim state the PAGE had read, ⛔ the state the write answered with: a claim refused meanwhile was told "The claim no longer waits." It follows the response's `claim_state` [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:97] — FIXED
- [x] [Review][Patch] CR3-P3 (low; blind) After CR2-P1 a Pariwar Admin whose panel is open when someone else ends the doubt gets 403 on every refresh, shown as "could not be refreshed just now". A 403 with the steps still on screen says they can no longer act there (the existing line) [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:232] — FIXED
- [x] [Review][Patch] CR3-P4 (low; blind+edge+auditor) The wait's four sentences were printed by the server for the two closure surfaces and by the browser for the other three, each with its own date; this machine's Node prints September as "Sept". All five surfaces word the 409 in the browser now (`closureErrorText`), the API's message stays the same sentence for any other reader. A new API leg that matched the month with a three-letter pattern would have failed every September — it builds the day with the formatter. The three hosts that pass the 409 on had no leg that failed without the pass — each has one [apps/admin/src/modules/correction-closure/errors.ts:19; apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts:348] — FIXED
- [x] [Review][Patch] CR3-P5 (low; edge) CR2-D1 gave the approval gate a second read on its refusal path, with ⛔ guard: a failed second read turned "the claim waits" (409) into a 500. The flag is already known to be open, so a failed second read is still the typed wait, in its first words [packages/domain/src/claim/fraud-flag-approval.ts:103] — FIXED
- [x] [Review][Patch] CR3-P6 (low; auditor; checklist family 3 REAL GAP) The approvers' history read became raw SQL over four tables and had no cross-Pariwar leg that row-level security does not mask (CR2-P16 (ii) fixed that for the gate's read only). The superuser leg reads it too [packages/domain/tests/integration/claim/fraud-flag-approval.spec.ts:342] — FIXED
- [x] [Review][Patch] CR3-P7 (low; edge+auditor; family 13 (d)) CR2-P3 keeps a row the server no longer lists while its panel is open; hiding the panel removed the row together with the button that held the focus, which fell to the body. The focus moves to the page's heading first [apps/admin/src/routes/FraudInvestigationsRoute.tsx:103] — FIXED
- [x] [Review][Patch] CR3-P8 (low; edge) CR2-P5 refreshed the open panel only when the certificate review SUCCEEDED; a review that someone else's review beat (a stale code) changes the certificate's standing too [apps/admin/src/api/hooks.ts:2889] — FIXED
- [x] [Review][Patch] CR3-P9 (low; all three) CR2-P13's row names used state and filing time only; the flagged time is added (two rows can still collide — `6.22f-CR3-W6`) [apps/admin/src/routes/FraudInvestigationsRoute.tsx:198] — FIXED
- [x] [Review][Patch] CR3-P10 (low; blind+auditor; tests only) The release's refusal legs all used 409 (the route answers 403 and 404 for two of them); CR2-P4's leg compared a constant with itself (it now parses a note at the cap and one past it through the route's own schema); CR2-P6's unmount half had no leg; the CR2-P8 leg sat under a heading that says its words are approved (it says they are ⛔ read yet) [apps/admin/tests/refile-hold.test.tsx; apps/admin/tests/fraud-flag-close-and-reopen.test.tsx] — FIXED
- [x] [Review][Patch] CR3-P11 (low; auditor+blind) CR2-P14 WITHDRAWN. Clearing the helpline's found-alive card when a new attempt starts lost the claim id whenever that attempt failed for a reason that says nothing about the hold (a step-up, a 5xx). The card stays until a claim goes through, as before round 2; CR2-P14's own case (a stale card after the release) is accepted [apps/admin/src/modules/helpline-claims/HelplineClaimPage.tsx:216] — FIXED (reverted)
- [x] [Review][Patch] CR3-P12 (low; auditor; records) The story did not describe the tree: CR2-D1 open while built; AC1's 409 details and DL4's contract without their dated lines; CR2-P15 (iv) marked fixed with ⛔ correction written; a route leg's comment that claimed more than CR2-P2 does; the flag line's header still saying "⛔ who flagged" over lines that say the district's only District Admin raised the doubt — FIXED (dated lines on AC1 and the Dev Agent Record; the comments)
- [x] [Review][Defer] CR3-W1 (low; all three) A Pariwar Admin's close still answers `already_closed` / `already_found` on a claim that was theirs and that someone else ended, though their read of it is 403 [packages/domain/src/claim/fraud-investigation-persist.ts:593] — deferred: a choice (the uniform answer's words would be untrue there)
- [x] [Review][Defer] CR3-W2 (low; edge+blind+auditor) A district with ⛔ active District Admin still reads "a District Admin must…"; and where the only Super Admin re-opened, line 60 names a Super Admin who cannot confirm [packages/domain/src/claim/fraud-flag-approval.ts:234] — deferred: a dated line on `6.22f-D5`; needs words
- [x] [Review][Defer] CR3-W3 (low; blind+auditor) The panel cannot be hidden while a step is unresolved, and does not say why [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx:211] — deferred: needs words
- [x] [Review][Defer] CR3-W4 (low; auditor) The helpline's two "waiting for a District Admin" status lines are unchanged in the DL10 case [apps/admin/src/modules/helpline-claims/i18n-en.ts:216] — deferred: needs words
- [x] [Review][Defer] CR3-W5 (low; blind) After a lost response a screen reader hears the check's help text, ⛔ that the step is recorded [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx:160] — deferred: a line was offered to BigDev, ⛔ answered
- [x] [Review][Defer] CR3-W6 (low; all three) Two rows sharing state, filing minute and flagging minute share a disclosure name [apps/admin/src/routes/FraudInvestigationsRoute.tsx:198] — deferred: needs volume

*CR2-D1 — RESOLVED and BUILT (BigDev: "Draft new lines", then "approved"; the third line re-put and re-approved as corrected — the
draft first approved was untrue in two of its three cases; `2026-12-25-635`, dated line, its lines 58–60).* The approvers' flag
history carries what an open flag waits on (`waits_on`: a District Admin · the Pariwar Admin or the Super Admin, by DL10's own rule ·
nothing, on a claim that is ⛔ awaiting approval); the approval gate's 409 carries the same distinction (`flag_open_no_district_admin`)
and, after a re-open, when the doubt was opened again; the three lines are on the five approval surfaces, and the earlier lines stay
for every other claim. The history read is ONE statement still. `FRAUD_FLAG_NOT_REOPENABLE_STATES` moved to the leaf module (one list
for the re-open's refusal and the approvers' line).

*Checklist verdicts (AI-6-5), round 3:* 2 — covered by construction (the gate's second read is on the refusal path only, under the
claim row lock; a failed read is still the typed wait — `fraud-flag-gate-refusal.test.ts`); 3 — covered by test for the read, the close
on claims never theirs, and now the history read across Pariwars (CR3-P6); the residual is `6.22f-CR3-W1`; 6 — `waits_on` tells an
approver that the district's only District Admin raised or re-opened the doubt: approved as worded, names ⛔ person; 10 — REAL GAP
found (the records lagged the tree), closed by CR3-P12; 13 (d) — CR3-P7; speech is not constructible here.

*Among the 14 dismissed:* a 409 saying "Waiting — a District Admin…" on a claim whose line says nothing waits — unreachable (each
approval writer's state guard runs before the gate); an unknown 409 from an idempotency layer — these routes have none (replay is by
step id); the inspection's blocked reason has no refresh — it is completed on another surface, and the panel reads again when opened;
the migration headers edited after numbering — the runner skips by the journal's `when`, and only throwaway databases had applied them.

*What ran on the final tree, 2026-12-25 (rounds 2 and 3 and CR2-D1 together). With no database (`env -u DATABASE_URL`): typecheck and
lint, the whole repository, 42 / 42 tasks; unit suites — admin 3,187, contracts 2,082, API 1,720, domain 4,918, jobs 1,770, events 47,
mobile 3,888; `microcopy:check`, `microcopy:test`, `i18n:check`, `pii:check`, the human-actor gate and its tests, the access-wrapper
gate, OpenAPI determinism. On a fresh `postgres:16.16-alpine`, migrated (251 journal entries; BigDev: "yes, run the live legs on a
fresh container"; the container removed after): the WHOLE domain suite, serial — 672 files, 10,495 passed, 1 skipped; the whole jobs
suite — 2,671; the API's `tests/integration/claims`, serial — 839 of 840 in 51 files. The one failure: `ground-inspection-discrepancy.spec.ts`
("the re-read's neutral 404…"), `canceling statement due to lock timeout` — a file this branch does not touch; alone on another fresh
container it passed 21 / 21 twice; the cause is ⛔ proven. Mutants, each one fix removed: 15 on the admin screens and 7 on the server
(the server ones against the live database) — all 22 caught by the leg meant for them.*

*⛔ Not run: the rest of the API's live suite (everything outside `tests/integration/claims`; a full serial run was stopped part-way,
before CR2-D1 changed the code it was testing), `ci:local`, a browser pass of the screens these two rounds changed, a screen reader,
a device. An earlier unit run in this session was stopped by the machine for low memory and was re-run package by package (the
numbers above).*

*⛔ Read by BigDev yet: the two part-lines of CR2-P8 and CR2-P9, and what CR2-P10 announces (`6.22f-CR3-W5`).*
  *Appended 2026-12-25, after the landing:* both part-lines READ and APPROVED, and lines 59 and 60 CONFIRMED as worded (BigDev:
  *"part-lines are fine, lines 59 and 60 are fine"* — `2026-12-25-635`, dated line, its lines 61–62). What CR2-P10 announces
  (`6.22f-CR3-W5`) is ⛔ answered still. ⚠ One comment is now stale and ⛔ corrected (a source file, so it rides the next change to
  it): `apps/admin/tests/fraud-flag-close-and-reopen.test.tsx`, above the CR2-P8 leg, still says "⛔ read by BigDev in this place yet".

*Status `in-progress` → `review`: every decision and patch of rounds 2 and 3 is closed; landing is Task-level work still owed.*

*LANDED on `main`, 2026-12-25 (BigDev: "land it when ci is green and pull main, push the records"): PR #416 MERGED 2026-12-25T14:24:16Z by fast-forward, `b340da8be..d98c0d29d`, 43 commits, SHAs unchanged; GitHub CI 44 / 44 on the PR head `d98c0d29d` (run 51794421421) and 44 / 44 on the push to `main` (run 51799236891). Landed with
`scripts/land.sh 416` after its dry run passed every check. The separate `code-escrow-mirror` workflow failed on this push as on the
push before it (`MIRROR_DESTINATION_URL is unset` — Story 0.3 Task 8), ⛔ this story's. The main checkout was pulled to `d98c0d29d`.
Status `review` → `done`. Merged is ⛔ live: Roster Rows 22, 23 and 47 stay open, and the lines above marked "⛔ run", "⛔ read by
BigDev yet" and "⛔ seen" stand as written.*

*Browser pass of the screens rounds 2 and 3 changed, 2026-12-25, after the landing (BigDev: "ok tie up the loose ends"). Chrome on the
Mac; made-up data; sign-in by a cookie helper; a seeded API on a fresh throwaway `postgres:16.16-alpine` (migrated; removed after);
the tree at `42efd302d`. Real clicks unless said. SEEN:*
- *The Pariwar Admin's flagged-claims page: four rows, four DIFFERENT disclosure names (state, filing time, flagged time); ⛔ open-by-id box.*
- *A close REFUSED in words (a second District Admin was added to the district after the page loaded): the row STAYS with "A District
  Admin for this district can act on this claim, so they must confirm the death." and the typed note; above the steps "You can no
  longer act on this claim here. Reload the page." (the panel's refresh answered 403). Hiding the panel ⇒ the row goes and the focus
  is on the page's heading (`document.activeElement` = the `h1`).*
- *A close from a row ⇒ the row goes, "Recorded: the death is real. The claim no longer waits." holds the focus, and the claim is
  listed under "Deaths you confirmed".*
- *A LOST reply (FAULT INJECTED — `window.fetch` replaced: the first close was sent and its answer dropped, the second answered a made-up
  429, the third let through): the row stays with its "check", ⛔ "could not be recorded", the status region carries the check's help,
  the row's disclosure is disabled while the other rows' are not; the check answered 429 ⇒ the check is STILL there, ⛔ "could not be
  recorded"; the check again ⇒ "…It had already been recorded, so nothing new was written." with the focus, the row gone, two claims
  under "Deaths you confirmed". In the database: ONE `death_confirmed` step on that claim.*
- *The verifier console, the three CR2-D1 lines word for word: line 59 (a District Admin who is the district's only one and flagged the
  claim) with the warning colours and "1. Approve" disabled, the line as its reason; line 60 with its date ("…opened again on 25 Dec
  2026. This district’s only District Admin cannot confirm the death…"); line 58 on an `approved` claim flagged afterwards, WITHOUT the
  warning colours.*
- *The release form: its note field is capped at 1,000; released ⇒ "Recorded: one new claim can now be filed for this member." holds the
  focus, "One new claim has been let through. It has not been filed yet." replaces the form; ONE found-arm row in the database.*

*⛔ Not shown: the raced 409 on a screen (Approve was already disabled by the line), the four other approval surfaces (cycle-freeze, R9,
the two closure surfaces), the certificate accepted on the same page (CR2-P5 / CR3-P8), a claim refused between the page's read and the
close (CR3-P2), a second release from one panel (CR2-P11), the helpline's card (CR3-P11), a screen reader, a production build, the
mobile screen. The step-up panel did not appear (the seeded step-up was still in force).*

#### Follow-up after the landing — five deferred review items, 2026-12-25 (branch `story/6-22f-deferred-follow-ups`, from `main` at `323162870`)

BigDev, to the five drafts: *"all five are fine, build them and open pr"* — eight staff lines, recorded and committed ALONE first
(`2026-12-25-635`, dated line, its lines 63–70; `d2d63c4e8`). Built in `58b5f1949`:

- [x] `6.22f-CR3-W5` — after a lost response, once the refreshed steps show the step, the live region says *"This step is now recorded."* (the check's help stays beside it as plain text) [apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx]
- [x] `6.22f-CR3-W3` — while a close or re-open is unresolved, the disabled "Hide" is described by *"Finish the step below before hiding this."* [apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx]
- [x] `6.22f-CR3-W2` — a district with ⛔ active District Admin: `waits_on: 'super_admin'` (a fourth value), the wait reason `flag_open_super_admin_only`, and lines 65–66 on the five approval surfaces and the 409. ⛔ For a member with ⛔ posted district (`6.22f-D4` — nobody can act there; the first line, as before) [packages/domain/src/claim/fraud-flag-approval.ts]
- [x] `6.22f-CR3-W4` — the helpline's list carries `waits_on` (the approvers' own read, under its savepoint: a failed read is `null`), and its status reads lines 67–68 where the district's only District Admin raised the doubt or opened it again [apps/admin/src/modules/helpline-claims/HelplineFraudFlag.tsx]
- [x] `6.22f-CR2-W1` — "Deaths you confirmed": a row says *"opened again on …"* or *"a finding was recorded later"* when the confirmation no longer stands (`since`, `reopened_at`), and a cut list says *"Showing your newest N."* (`confirmed_by_you_has_more`) [packages/domain/src/claim/read.ts; apps/admin/src/routes/FraudInvestigationsRoute.tsx]
- [x] `6.22f-CR3-W1` (no new words) — a Pariwar Admin's close on a claim that WAS theirs and that someone else ended answers `no_longer_yours` (409), closed or found alike, in the existing words *"You can no longer act on this claim here. Reload the page."*; their OWN confirmation keeps its status answers [packages/domain/src/claim/fraud-investigation-persist.ts]
- [x] The stale test comment above the CR2-P8 leg is corrected.

*Three older API legs changed with it, because their test world's district has ⛔ District Admin — the new case: the R9 panel's
flag line and the R9 finalize's 409 now read "only the Super Admin" there (`membership-check-required-routes.spec.ts`), and the
helpline list's exact key set gained `waits_on`.*

*What ran on `58b5f1949`. No database: typecheck and lint, the whole repository, 42 / 42 tasks; unit suites — admin 3,199, contracts
2,082, API 1,720, domain 4,918, jobs 1,770, events 47, mobile 3,888; `microcopy:check`, `microcopy:test`, `i18n:check`, `pii:check`,
the human-actor and access-wrapper gates, OpenAPI determinism. On a fresh `postgres:16.16-alpine`, migrated (removed after): the WHOLE
domain suite, serial — 672 files, 10,499 passed, 1 skipped; the API's `tests/integration/claims`, serial — 51 files, 843 / 843.
Mutants, each one piece removed: 16 (9 admin, 4 domain and 3 API on the live database) — all caught.*

*⛔ Not run: the jobs live suite and the API's live suite outside `tests/integration/claims` (neither's code changed; CI runs them),
`ci:local`, a browser pass of THESE changes, a screen reader, a device. ⛔ No code review of this follow-up.*

*NOT addressed, as each deferred-work line now says: the only Super Admin re-opened (line 60); `6.22f-D6`'s two barred District
Admins; the helpline's line for a district with ⛔ District Admin; paging past the cut "Deaths you confirmed" list.*

*The follow-up LANDED on `main`, 2026-12-25 (BigDev: "land it and pull main, push the records"): PR #417 MERGED 2026-12-25T17:14:57Z by fast-forward, `323162870..321639d7a`, 3 commits, SHAs unchanged; GitHub CI 44 / 44 on the PR head `321639d7a` (run 51816297574) and 44 / 44 on the push to `main` (run 51820307366). Landed with
`scripts/land.sh 417` after its dry run passed every check; the `code-escrow-mirror` workflow failed on this push as on every push
before it (`MIRROR_DESTINATION_URL` unset — Story 0.3 Task 8). The main checkout was pulled to `321639d7a`. Merged is ⛔ live. What
the follow-up's block says was ⛔ run, ⛔ seen and NOT addressed stands as written; it had ⛔ code review. Roster Row 47's last line
says the follow-up was "⛔ landed when this line was written" — true as dated; the roster was ⛔ edited again (a roster edit starts a
full CI run for text).*

## Dev Notes

### Traps

- **TR1 — "Not flagged" is not "found".** Three readers (G6) treat every non-`flagged` step as a finding. Move them onto N1 BEFORE adding
  the value, or a death-confirmed claim shows "A finding is recorded" and the work-list hides it for the wrong reason.
- **TR2 — The staff label and the public pages key on found steps.** ⛔ add `death_confirmed` to `readClosedMemberAliveBulk`, `ALIVE_FINDING_STEPS`
  (11b.6) or the fraud-register reads — the member is DEAD; listing them as alive would hide a real drive and show staff a false label.
- **TR3 — Leaf imports.** The gate module must not reach `events.ts`, `nominee-name-check.ts`, `nominee-lock.ts` or
  `fraud-investigation-persist.ts`, even transitively ([[project_type_only_import_cycle_trap]] — the typecheck is blind; the
  `approval-warnings.test.ts` scan is the guard; add the entry).
- **TR4 — The commit gap is silent.** A claim flagged after its vote looks "approved" in every gate test that drives approval only. The
  commit leg is the only proof (AC3).
- **TR5 — Fixtures replay** (6.22 TR3): seed claims WITH events (`seedLifecycleMember`, `seedClaim`, `claimAt` / `emitClaim`), ⛔
  `forceClaimState` (the replay overwrites it). For F1's preconditions seed a real accepted review and a completed inspection whose
  `compared_certificate_upload_id` is the current upload — a seeded inspection ⛔ comparing it leaves the claim waiting
  (`certificate_check_required`).
- **TR6 — Stale doc text.** 6.22's "gates NOTHING" and "⛔ Never texted" lines (G5, G10) are now false — rewrite each in the same commit
  as the behaviour (a reader trusting them would undo the gate).
- **TR7 — The hold keys on a COMMITTED step.** Read it under the intake lock the mint already holds (the finding writer takes the same
  intake key first — G10), so a finding committing during an intake is either seen or not, never half. The 6.22 concurrency spec's
  "racing intake … MINTS" leg goes RED by design — flip it (AC9), ⛔ weaken the guard to keep it green.
- **TR8 — `closure_id` nullable is a schema loosening.** Every reader of `claim_refile_confirmations.closureId` (grep) must handle NULL;
  6.19c's arm still requires a closure row; the CHECK makes exactly one key non-null.
- **TR9 — RLS masks the tenant predicate** (6.22 TR4, [[feedback_story_validate_footguns]] #83 (b)): run the cross-Pariwar legs of the
  hold and of the text selector as SUPERUSER (`apps/jobs` runs BYPASSRLS).
- **TR10 — Admin microcopy gate** scans comments: ⛔ the bare word "report" in `apps/admin/src/**` (write "claim" / "reported"); run all
  six tone regexes over every new label ([[project_microcopy_gate_scans_admin_code]]; #88 (c)).
- **TR11 — Response schemas are PARSED** (`serializerCompiler`): a new contracts enum value must be in every OUTPUT schema that can carry
  it, or a stored `death_confirmed` 500s the read ([[feedback_story_validate_footguns]] #29 (a)).
- **TR12 — Existing tests that pin what this story flips** (#90 (b)): both 6.22 PQ7 legs; the racing-intake leg (TR7); the pins in AC14 and
  Task 4.1; ⚠ two that stay GREEN while blind — `claim-suspicion-notice-no-decision.test.ts` and `claim-suspicion-staff-email-no-decision.test.ts`
  list every fraud writer by name: add `closeFraudFlagAsDeathConfirmed` with a positive-control plant; the helpdesk string ×2; the 6.19c guard specs
  that assert a `closed`-state claim "re-files freely" (they stay true for a NON-fraud close — re-read each); any `toHaveLength` over
  `SUSPICION_NOTICE_PURPOSES` / `FRAUD_INVESTIGATION_STEPS` / `COMMIT_RECHECK_SKIPS`. Grep `tests/` for each value you change.

### Testing

Domain integration specs beside 6.22's (`packages/domain/tests/integration/claim/`), API route specs
(`apps/api/tests/integration/claims/`), jobs tests (`apps/jobs/tests/`), admin component tests (`apps/admin/tests/`), mobile unit tests.
Each PQ's built side has ONE test named for it (`PQ1 (ruled A) …`, `PQ2 (ruled A) …`, `PQ3 (a) (ruled A) …`, `PQ3 (b) (ruled A) …`, `PQ4 (ruled B) …`).

### What this story does not do

It does not stop payment of a claim already approved when flagged (PQ1 A, `-637`); does not re-open a flag more than once, or after approval; does not tell the family that their claim waits (⛔ asked); does not let a Pariwar
Admin record a finding; does not store or announce a held filing (PQ3 (a) A); does not change who may flag, the finding's proof
of life, the release or the guilty arm; does not add a second flag to a claim; does not text anyone on a `death_confirmed` close, a
convergence close or any non-fraud close; does not register a new DLT template (DL5 A); does not hold a guilty member's later report; does
not build the ban, the identifier set, filer bans or deletion (`6-22d` / `6-22e`); does not touch `isDeathReportStanding`.

### Project Structure Notes

- Domain: `packages/domain/src/claim/{fraud-flag-approval.ts (new), fraud-investigation-persist.ts, nominee-name-check.ts,
  state-trustee-decision-persist.ts, commit-recheck.ts, icp.ts, state.ts, read.ts, errors.ts, events.ts, suspicion-notice.ts, refile-guard.ts, index.ts}`, `schema/
  {claim_fraud_investigation_steps.ts, claim_suspicion_notices.ts, claim_correction_closure.ts}`, `member/anonymize.ts`,
  `packages/events/src/registry.ts`; migrations `packages/domain/migrations/` + `meta/_journal.json`.
- API: `apps/api/src/modules/claims/{claims.fraud-investigation.routes.ts, claims.fraud-investigation.handlers.ts,
  claims.verification-decision.handlers.ts, claims.cycle-freeze.handlers.ts, claims.r9-voting.handlers.ts,
  claims.correction-closure.handlers.ts, claims.correction-escalation.handlers.ts, claims.convergence.handlers.ts, claims.verifier-console.handlers.ts, claims.refile-confirmation.{routes,handlers}.ts, claims.service.ts}`,
  a new `fraud-flag-closure-required-message.ts`; `apps/api/src/audit/audit-sink.ts`.
- Contracts: `packages/contracts/src/claims/{fraud-investigation.ts, verifier-console.ts, …read models of DL4, refile …}`.
- Jobs: `apps/jobs/src/scheduler/claim-suspicion-notices.ts`.
- Admin: `apps/admin/src/modules/claim-verification/{FraudInvestigationPanel.tsx, i18n-en.ts, VerificationDecisionStrip.tsx}`,
  `routes/VerifierConsoleRoute.tsx`, `modules/cycle-freeze/CycleFreezePage.tsx`, `modules/r9-voting/R9CasePanel.tsx`, the closure
  surfaces, `modules/helpline-claims/{HelplineClaimPage.tsx, i18n-en.ts}`, `modules/correction-closure/RefileConfirmationCard.tsx`,
  `routes/FraudInvestigationsRoute.tsx`, `modules/helpdesk/i18n-en.ts`.
- Mobile: `apps/mobile/lib/refile-helpline-copy.ts`, `apps/mobile/app/(claim)/{relationship,refile-helpline}.tsx`; `packages/i18n/locales/{en,hi}/*.json`.
- ⚠ Epic placement: Epic 6 (the 6.22 / 6.22b / 6.22d precedent — `epic-6-retrospective` stays `done`).

### Parallel work (checked 2026-12-25)

Peer worktrees: `11b-6-in-memoriam-roll` (landed), `13-6-field-worker-anti-fraud` (LANDED `2cbb938de`; migrations to `0247`, catalog 77), `3-20-designation`
(migrations to `0248`, decision `-633`). None touches the claim approval gate, the fraud steps, the suspicion outbox or the re-file guard
(grep at Task 0.1 again). 11b.6 added `ALIVE_FINDING_STEPS` and the `/sahyog` conjunct — TR2.

### References

- Decisions: `2026-11-21-477` Q1, Q7, Q8; `-479`; `-480` F1, F6; `2026-11-01-438` (Consequence 1, the `-147` result, items 1, 6, 9);
  `2026-09-21-238` cl. 3–4; `2026-09-27-254`; `2026-10-07-291` Q2 B; `2026-10-08-295`; `2026-10-11-318` Q3 A; `-146`, `-147` cl. 3;
  `-181`; `2026-12-24-623` Q5 A (the lock stays); `-625` / `-627` (11b.6's alive predicates).
- Notes: `trustee-panel-routing-note-2026-11-01-6-22-fraud-register-first-half.md` (Q7, Q8 as put);
  `trustee-panel-routing-note-2026-11-21-fraud-register-follow-ups.md` (F1, F6 as put).
- Stories: `6-22-…` (TR2–TR4, TR16, the panel and routes), `6-22d-…` (format, DL8's door), `6-24b` (the outbox), `6-19c` (the guard),
  `6-26a` / `6-39` (the conjunct precedent), `6-21a` (the certificate status), `6-38` (the helpdesk sentence).
- Roster: Row 47 (a)–(c), Rows 22 and 23. DLT sheet: `docs/launch-gate-inventory/dlt-template-requests-6-19.md` (rows 9 / 10).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), via `bmad-dev-story`.

### Debug Log References

- Rebased 2026-12-25 from `59edbdc04` onto `b340da8be` (3.20 landed; `0248`), 26 commits, by a verified replay (every commit's +/- lines equal per file but the
  erasure pins; 641 decision entries unaltered). Backup: local branch `backup/6-22f-pre-rebase-2026-12-25`. ⚠ Commit messages written before it cite ledger letters
  `25f`, `25l`, `25m`, since relabelled `25t`, `25u`, `25v` (⚠ `25u` / `25v` are also on the unlanded `story/13-7-invite-share-sheet`: whichever lands second relabels). ⚠ For review, diff from `b340da8be` (`git merge-base origin/main HEAD`), ⛔ the frontmatter's
  `baseline_commit` — that now also spans 13.6's and 3.20's commits.
- Found by the gates: the human-actor gate could ⛔ see the either-key read's permission hook. Found by the full run: 0251's foreign key made a bare
  `TRUNCATE` of the steps table fail before its guard (the table stayed protected; the test had stopped proving the guard — now `CASCADE`, naming the guard).
  Found by the browser pass: a Pariwar Admin was offered the open-by-id box, whose console refuses them (`can_open_by_id`).

### Completion Notes List

- 2026-12-25 — Ultimate context engine analysis completed — comprehensive developer guide created (`bmad-create-story 6.22f`, v1.0).
  DL0–DL9 PROPOSED; PQ1–PQ3 to be written at Task 0.3. Nothing built.
- 2026-12-25 — validated (v1.1): two read-only verifiers plus the author's own trace; static reading, ⛔ tests run. BigDev: *"all"* (the 21
  findings). DL0–DL9 stay PROPOSED; PQ1–PQ4 to be written at Task 0.3. Nothing built.
- 2026-12-25 — Task 0.2–0.5 done (v1.2): BigDev *"all A, words approved, note as suggested,"* ⇒ `2026-12-25-635`; the Panel note WRITTEN, ⛔ sent. Task 0.1 (preflight) is re-run at dev-story start.
- 2026-12-25 — the Panel RULED (`-637`); story amended to it (v1.3). DL10, DL11 and DL4's re-worded line put to BigDev.
- 2026-12-25 — answered (`-638`): DL10 A; DL11 A now, B if ruled; the line approved. PQ5's note WRITTEN, ⛔ sent (v1.4).
- 2026-12-25 — PQ5 RULED B (`-639`); DL12, AC15 and Task 8 written (v1.5). The re-open's staff words put to BigDev, and APPROVED the same day (*"words approved"*; v1.6).
- 2026-12-25 — **BUILT (dev-story; Tasks 1–5 and 8).** What was built, and the choices the spec left to the build:
  - **The wait.** ONE definition of a flag's standing (`fraud-flag-approval.ts`, a leaf module — N8), read inside `assertClaimApprovable`, by
    `resolveEscalation` and by the cycle commit. R9 holds only an APPROVING finalize, ⛔ the votes. The closure queue shows the flag on every row
    but blocks only the "no correction needed" approve.
    - *Appended 2026-12-25 (code review round 2, CR2-P15 (iv)):* "shows the flag on every row" is true of the WIRE (every row carries
      `fraud_flag`), ⛔ of the screen: only the "no correction needed" item renders the line.
    - *Appended 2026-12-25 (code review round 2, CR2-D1):* the approvers' contract (DL4) gained a REQUIRED field, `waits_on` — what an
      open flag waits on: `district_admin`, `pariwar_admin_or_super_admin` (DL10's rule holds), `nothing` (the claim is ⛔ awaiting
      approval), or `null` when the flag is ⛔ open. The history read is still ONE statement (raw SQL now); the verifier console's read
      ceiling stays 37. Lines 59 and 60 tell an approver that the district's ONLY District Admin raised the doubt, or cannot confirm
      the death — more than the line said before ("⛔ who flagged"); approved as worded.
  - **The close and the re-open.** `reopen` is allowed at `state_trustee_approved`, the appeal stages and `reversed`; refused at exactly
    `approved`, `settled`, `denied`, `closed`. `closingAs` is `holder` when any grant other than `pariwar_admin` holds the close key at the district.
    A Pariwar Admin closes only where the district has exactly ONE active District Admin and that person raised or re-opened the doubt; two
    District Admins both barred ⇒ the Super Admin (`6.22f-D6`).
  - **The Pariwar Admin's screen.** They lack `claim.verify`, so the investigation read admits EITHER key and the work-list opens the panel in the row
    (`can_open_console: false`); notes stay withheld from them.
  - **The hold.** A mint consumes EVERY open row on each claim that satisfied an arm. The release route carries ⛔ step id: a lost response is ⛔ re-sent —
    the refresh shows whether a release is waiting. ⛔ Step-up on the release (the existing 6.19c route, unchanged). The helpline's held card clears
    once the claim is filed. ⭐ ADDED beyond the task's letter: the work-list opens a claim by the id the helpline passes on — once a finding is
    recorded the claim leaves the list, and the only other way to it was typing the address (Task 4.4 asked that this be confirmed). Offered only to
    a holder of the console's key (`can_open_by_id`).
  - **The gate that caught a real gap.** `claim-adjudication-human-actor` could not see a permission hook on the either-key read (a hand-written
    wrapper). It is now a named factory, `requireAnyPermissionHook`, that always ends in `requirePermissionHook`; the gate credits it by name, still
    refuses a hand-written wrapper (a test), and enrols the two new writes (5 → 7 routes).
  - **Pins moved:** `VERIFIER_CONSOLE_MAX_READS` 36 → 37, the permission catalog 77 → 78, events 41 → 43.
  - ⚠ **Staff lines ⛔ in the approved lists, author-written — for BigDev to read:** `approver.unavailable`, `approver.found`, the close form's words other
    than its button, `youFlagged`, `youReopened`, the work-list and helpline intros as re-worded, the open-by-id box, the release form's words other
    than `intro` / `submit`, `heldHeading`, and the server's 409 messages. Every family-facing word is an approved one.
    - *Appended 2026-12-25:* read by BigDev and APPROVED, 57 lines (*"they're all fine"* — `2026-12-25-635`, dated line).
- 2026-12-25 — **VERIFIED (Task 6), on the rebased tree at `968964e44`, database fresh from `0001` to `0251`.** The jobs of `ci:local` run in PARTS, ⛔ the one command:
  lint and typecheck 42 / 42; every static gate green; unit suites 20 / 20 tasks (admin 3,126, mobile 3,888, contracts 2,082); live-DB suites serially: api
  4,618, jobs 2,671, public 915, channels 468, validity-service 298, niyamavali-engine 144, events 60, queue 13 — all passed; domain 10,475 passed, ONE failed;
  `a11y-axe` passed.
  - ⚠ The one failure is ⛔ this story's: `joining-next-step.spec.ts` (3.18) "read-only" compares counts over the WHOLE database, so a parallel spec's commit
    breaks it. Alone on a quiet database it passes 28 / 28; while another suite was writing it failed once and passed once.
  - Before the rebase two others failed under heavy machine load — a 3.14 lock-in timing bound and a 6.36a CLI timeout; both passed alone, and in this run.
  - ⛔ Mutants were run, so ⛔ leg here is called "proven RED".
- 2026-12-25 — **Browser pass (Task 6; made-up data; sign-in by a cookie helper, step-up by the capturing stub).** In BigDev's Chrome: the work-list; the console wait
  (approve disabled, the reason shown); the close through its step-up (⛔ written before the code); the held filing (409); the closed claim opened by its id; the
  release; ONE claim filed (a second intake joined the same claim). In a scripted Chromium: also the empty-note refusal, the closer refused the re-open, the re-open
  by another District Admin, the second close, the approval after it, and the Pariwar Admin's close in the row. ⛔ Seen: the box hidden from a Pariwar Admin
  (fixed after the pass; tested at three layers), the cycle-freeze / R9 / closure / escalation lines and the helpline's held card in a browser (component tests only),
  the app's *"This claim cannot be filed yet"* screen on a device or emulator, a screen reader, the finding after a close, the text (⛔ sent until its DLT ids exist).


### File List

**Records**

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/6-22f-fraud-flag-wait-found-alive-text-and-refile-hold.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-6-22f-flagged-claims-wait-and-hold.md` (new)
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-25-6-22f-follow-up-reopen-a-closed-doubt.md` (new)
- `docs/launch-gate-inventory/dlt-template-requests-6-19.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `friction-budget.md`

**apps/admin**

- `apps/admin/src/api/client.ts`
- `apps/admin/src/api/hooks.ts`
- `apps/admin/src/modules/claim-verification/FraudFlagLine.tsx` (new)
- `apps/admin/src/modules/claim-verification/FraudFlagStepForm.tsx` (new)
- `apps/admin/src/modules/claim-verification/FraudInvestigationPanel.tsx`
- `apps/admin/src/modules/claim-verification/RefileHoldRelease.tsx` (new)
- `apps/admin/src/modules/claim-verification/i18n-en.ts`
- `apps/admin/src/modules/claim-verification/nominee-errors.ts`
- `apps/admin/src/modules/correction-closure/EscalationPanel.tsx`
- `apps/admin/src/modules/correction-closure/PariwarClosureStrip.tsx`
- `apps/admin/src/modules/correction-closure/RefileConfirmationCard.tsx`
- `apps/admin/src/modules/correction-closure/errors.ts` (code review round 3)
- `apps/admin/src/modules/correction-closure/i18n-en.ts`
- `apps/admin/src/modules/correction-closure/index.ts`
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx`
- `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`
- `apps/admin/src/modules/helpdesk/i18n-en.ts`
- `apps/admin/src/modules/helpline-claims/HelplineClaimPage.tsx`
- `apps/admin/src/modules/helpline-claims/i18n-en.ts`
- `apps/admin/src/modules/r9-voting/R9CasePanel.tsx`
- `apps/admin/src/routes/FraudInvestigationsRoute.tsx`
- `apps/admin/src/routes/VerifierConsoleRoute.tsx`
- `apps/admin/tests/_fraud-flag-codes.ts` (new)
- `apps/admin/tests/correction-closure.test.tsx`
- `apps/admin/tests/cycle-freeze-page.test.tsx`
- `apps/admin/tests/death-certificate-review.test.tsx`
- `apps/admin/tests/escalation-detail-claim-switch.test.tsx`
- `apps/admin/tests/finally-approved-elsewhere.test.tsx`
- `apps/admin/tests/fraud-flag-close-and-reopen.test.tsx` (new)
- `apps/admin/tests/fraud-investigation-surfaces.test.tsx`
- `apps/admin/tests/fraud-investigation.test.tsx`
- `apps/admin/tests/helpdesk-detail-page-erasure.test.tsx`
- `apps/admin/tests/helpdesk-responder-console.test.tsx`
- `apps/admin/tests/later-approval-warnings.test.tsx`
- `apps/admin/tests/membership-check.test.tsx`
- `apps/admin/tests/nominee-declaration-route.test.tsx`
- `apps/admin/tests/pending-case-card-return.test.tsx`
- `apps/admin/tests/r9-case-panel.test.tsx`
- `apps/admin/tests/refile-hold.test.tsx` (new)
- `apps/admin/tests/verifier-console-route-name-check.test.tsx`
- `apps/admin/tests/verifier-console.test.tsx`

**apps/api**

- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/modules/claims/claims.convergence.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-closure.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-escalation.handlers.ts`
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`
- `apps/api/src/modules/claims/claims.fraud-investigation.handlers.ts`
- `apps/api/src/modules/claims/claims.fraud-investigation.routes.ts`
- `apps/api/src/modules/claims/claims.r9-voting.handlers.ts`
- `apps/api/src/modules/claims/claims.refile-confirmation.handlers.ts`
- `apps/api/src/modules/claims/claims.refile-confirmation.routes.ts`
- `apps/api/src/modules/claims/claims.service.ts`
- `apps/api/src/modules/claims/claims.verification-decision.handlers.ts`
- `apps/api/src/modules/claims/claims.verifier-console.handlers.ts`
- `apps/api/src/modules/claims/correction-closure-crypto.ts`
- `apps/api/src/modules/claims/fraud-flag-closure-required-message.ts` (new)
- `apps/api/src/modules/claims/fraud-flag-history.ts` (new)
- `apps/api/src/modules/claims/refile-confirmation-via.ts` (new)
- `apps/api/src/modules/rbac/index.ts`
- `apps/api/src/types.ts`
- `apps/api/tests/integration/claims/fraud-investigation-routes.spec.ts`
- `apps/api/tests/integration/claims/membership-check-required-routes.spec.ts`
- `apps/api/tests/integration/claims/suspicion-refusal-routes.spec.ts`
- `apps/api/tests/integration/claims/verifier-console-ground-inspection.spec.ts`
- `apps/api/tests/integration/claims/verifier-console.spec.ts`
- `apps/api/tests/unit/audit-log-sink.test.ts`
- `apps/api/tests/unit/fraud-investigation-error-codes.test.ts`

**apps/jobs**

- `apps/jobs/src/scheduler/claim-suspicion-notices.ts`
- `apps/jobs/src/scheduler/suspicion-notice-sms-templates.ts`
- `apps/jobs/tests/claim-suspicion-notice-no-decision.test.ts`
- `apps/jobs/tests/claim-suspicion-notices-live.test.ts`
- `apps/jobs/tests/claim-suspicion-staff-email-no-decision.test.ts`

**apps/mobile**

- `apps/mobile/app/(claim)/refile-helpline.tsx`
- `apps/mobile/app/(claim)/relationship.tsx`
- `apps/mobile/lib/refile-helpline-copy.ts`
- `apps/mobile/tests/unit/refile-copy-resolves.test.ts`

**packages/contracts**

- `packages/contracts/src/claims/correction-closure.ts`
- `packages/contracts/src/claims/cycle-freeze.ts`
- `packages/contracts/src/claims/death-certificate.ts`
- `packages/contracts/src/claims/fraud-flag-history.ts` (new)
- `packages/contracts/src/claims/fraud-investigation.ts`
- `packages/contracts/src/claims/index.ts`
- `packages/contracts/src/claims/r9-voting.ts`
- `packages/contracts/src/claims/verifier-console.ts`
- `packages/contracts/tests/approval-warnings-later-approvers.test.ts`
- `packages/contracts/tests/claims-fraud-investigation.test.ts`
- `packages/contracts/tests/claims-verifier-console.test.ts`
- `packages/contracts/tests/nominee-name-check-vocabulary-lockstep.test.ts`

**packages/domain**

- `packages/domain/migrations/0249_fraud-flag-closed-and-reopened.sql` (new)
- `packages/domain/migrations/0250_closed-member-alive-notice.sql` (new)
- `packages/domain/migrations/0251_refile-hold-found-alive.sql` (new)
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/commit-recheck.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/events.ts`
- `packages/domain/src/claim/fraud-flag-approval.ts` (new)
- `packages/domain/src/claim/fraud-investigation-persist.ts`
- `packages/domain/src/claim/icp.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/membership-check-approval.ts`
- `packages/domain/src/claim/nominee-name-check.ts`
- `packages/domain/src/claim/read.ts`
- `packages/domain/src/claim/refile-guard.ts`
- `packages/domain/src/claim/state-trustee-decision-persist.ts`
- `packages/domain/src/claim/state.ts`
- `packages/domain/src/claim/suspicion-notice.ts`
- `packages/domain/src/encryption/field-classes.ts`
- `packages/domain/src/encryption/index.ts`
- `packages/domain/src/member/anonymize.ts`
- `packages/domain/src/rbac/permissions.ts`
- `packages/domain/src/rbac/roles.ts`
- `packages/domain/src/schema/claim_correction_closure.ts`
- `packages/domain/src/schema/claim_fraud_investigation_steps.ts`
- `packages/domain/src/schema/claim_suspicion_notices.ts`
- `packages/domain/tests/claim/approval-warnings.test.ts`
- `packages/domain/tests/claim/dpdpa-consent-events.test.ts`
- `packages/domain/tests/claim/fraud-flag-source-pins.test.ts` (new)
- `packages/domain/tests/claim/fraud-flag-gate-refusal.test.ts` (new — code review round 3)
- `packages/domain/tests/claim/nominee-name-check-events.test.ts`
- `packages/domain/tests/integration/claim/fraud-flag-approval.spec.ts` (new)
- `packages/domain/tests/integration/claim/fraud-flag-close.spec.ts` (new)
- `packages/domain/tests/integration/claim/fraud-investigation-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/fraud-investigation.spec.ts`
- `packages/domain/tests/integration/claim/refile-hold-found-alive.spec.ts` (new)
- `packages/domain/tests/integration/claim/suspicion-notice.spec.ts`
- `packages/domain/tests/integration/claim/suspicion-refusal.spec.ts`
- `packages/domain/tests/integration/disaster-window/subtractive-property.spec.ts`
- `packages/domain/tests/integration/disaster-window/throttle.spec.ts`
- `packages/domain/tests/integration/rls/claim-correction-closure-policy-regression.spec.ts`
- `packages/domain/tests/integration/rls/claim-fraud-investigation-policy-regression.spec.ts`
- `packages/domain/tests/member/rtbf-anonymize.test.ts`
- `packages/domain/tests/rbac/permissions.test.ts`
- `packages/domain/tests/rbac/roles.test.ts`

**packages/events**

- `packages/events/src/registry.ts`

**packages/i18n**

- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/hi/claim.json`

**scripts/claim-adjudication-human-actor-invariant**

- `scripts/claim-adjudication-human-actor-invariant/README.md`
- `scripts/claim-adjudication-human-actor-invariant/check.ts`
- `scripts/claim-adjudication-human-actor-invariant/lib.test.ts`
- `scripts/claim-adjudication-human-actor-invariant/lib.ts`

## Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-25 | Created by `bmad-create-story 6.22f` at `2abf09699` in its own worktree; row `backlog` → `ready-for-dev`. |
| 1.1 | 2026-12-25 | Validated; rebased onto `2cbb938de`; 21 findings applied (BigDev: *"all"*). Critical, all in the hold: a District Admin release form (none existed), both arms on one claim, the racing-intake test flips, confirmation notes scrubbed at erasure ⇒ DL6 restated as rules H1–H8. Added: the escalation approval as a seventh gated act (DL1, N4), N9 (the hold's reason is staff-only), the close by claim state, `available: false` on the approvers' flag line, the text's silent hand list, PQ3 split in two, PQ4 (a wrong "death is real" close), a fresh review of this pass's own diff (11 findings, all applied — H4 / H5 had locked a family out), PQ2's fact corrected, Rows 22 / 23 and the DLT sheet, the unnamed tests and files. |
| 1.2 | 2026-12-25 | Task 0.2–0.5: DL0–DL9 ANSWERED, all A (BigDev: *"all A, words approved, note as suggested,"* — `2026-12-25-635`); the nine lines approved, the Hindi written into DL7; the Panel note WRITTEN, ⛔ sent; roster Rows 22, 23, 47, the DLT sheet, `deferred-work.md` and `epics.md` dated. |
| 1.3 | 2026-12-25 | The Panel's ruling (`2026-12-25-637`): PQ1 A, PQ2 A widened, PQ3 (a) A (b) A, PQ4 B. N3 restated (a finding may follow a close; ⛔ new index), AC5 rewritten, AC5a, DL10, DL11 added (PROPOSED), DL3's "⛔ new key" amended. |
| 1.4 | 2026-12-25 | `2026-12-25-638`: DL10 A, DL11 (direct finding now; the re-open preferred, gated on PQ5), the approvers' closed line approved; PQ5 and Task 8 added. |
| 1.5 | 2026-12-25 | The Panel's ruling on PQ5 (`2026-12-25-639`, B): N1 and N3 extended, DL12, AC15, Task 8, the Policy sentence; events 41 → 43. |
| 1.6 | 2026-12-25 | The re-open's seven staff lines approved (BigDev: *"words approved"*) and written into Task 8. |
| 2.0 | 2026-12-25 | BUILT via `bmad-dev-story`: Tasks 1–8. Migrations `0249`–`0251`, catalog 77 → 78, events 41 → 43. Rebased onto `b340da8be`. Browser pass run; its one finding fixed. Status `in-progress` → `review`. |
| 2.1 | 2026-12-25 | Code review (`b340da8be...cfc8d8a7f`, production code): 10 patches, 8 dismissed; all applied; the live-DB legs run and passing. Status `review` → `done` (REVIEW complete, ⛔ landed). `ci:local` ⛔ green (Review Findings). |
| 2.2 | 2026-12-25 | The author-written staff lines read and approved by BigDev (`2026-12-25-635`, dated line); two comments that called them unapproved or approved early are corrected. |
| 2.3 | 2026-12-25 | Browser pass of the review's screen changes; one fault in the review's own patch found (a held row jumped to the bottom) and fixed. |
| 2.4 | 2026-12-25 | A Pariwar Admin can look back at a death they confirmed (`2026-12-25-638`, dated line): the wider read and "Deaths you confirmed". |
| 2.5 | 2026-12-25 | Code review round 2, the whole branch (`b340da8be...f5f27cb5c`, three chunks, three layers each): 1 decision (CR2-D1, BigDev's — new staff words; OPEN), 16 patches applied, 6 deferred (`6.22f-CR2-W1`..`W6`), 48 dismissed. The live-database legs ⛔ run. Status `done` → `in-progress`. |
| 2.6 | 2026-12-25 | CR2-D1 approved and BUILT (what an open flag waits on: `waits_on`, a second wait reason, three new approver lines — `2026-12-25-635`, dated line). Code review round 3 on the round-2 fix set and that build: 12 patches applied (one a regression in CR2-P7; CR2-P14 withdrawn), 6 deferred (`6.22f-CR3-W1`..`W6`), 14 dismissed. The live-database legs run on a fresh container. Status `in-progress` → `review`. |
| 2.7 | 2026-12-25 | LANDED on `main` by fast-forward — PR #416, `b340da8be..d98c0d29d`; CI 44 / 44 on the PR run and on the push to `main`. Status `review` → `done`. Deferred-work and Roster Row 47 dated. |
| 2.8 | 2026-12-25 | After the landing: the two part-lines (CR2-P8, CR2-P9) approved and lines 59, 60 confirmed by BigDev (`2026-12-25-635`, dated line). Records only; nothing built changes. |
| 2.9 | 2026-12-25 | After the landing: a browser pass of the screens review rounds 2 and 3 changed (made-up data; one fault injected) — recorded under Review Findings with what was not shown. Records only. |
| 2.10 | 2026-12-25 | A follow-up on its own branch (`story/6-22f-deferred-follow-ups`): eight more approved staff lines for five deferred review items, and one answer for a Pariwar Admin's close on a doubt someone else ended (`6.22f-CR3-W1`..`W5`, `CR2-W1`). Roster Row 47 dated (the browser pass; the follow-up). ⛔ Landed when written. |
| 2.11 | 2026-12-25 | The follow-up LANDED on `main` by fast-forward — PR #417, `323162870..321639d7a`; CI 44 / 44 on the PR run and on the push to `main`. Deferred-work dated. Records only. |
