---
baseline_commit: 891f5529
---

<!--
PINNED (authoring): `891f5529` = `origin/main` (`git fetch origin` 2026-11-28, at authoring — "chore(bmad): update BMad core and bmm
6.9.0 -> 6.10.0"; the newest governance entry on it is Decision `2026-11-27-523`). Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/3-17-fee-optional-switch`, branch
`story/3-17-joining-and-renewal-fee-optional-switch` (upstream UNSET — push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was not switched ([[feedback_shared_tree_branch_switch]]): at authoring two
peer sessions were idle (twt-70, twt-ac); no other worktree existed; no branch named `*3-17*` existed on any ref.
Every `apps/` / `packages/` claim below was traced at `891f5529` on 2026-11-28 by three read-only research passes, and the load-bearing
ones re-read by hand (the claim door, the joining-receipt reader, 0219's guard and source CHECK, the lock-in seed clause, the confirm
handler's tx-2, decisions `-515` / `-522` in full). Re-locate by FUNCTION, not by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): THAT the fee
may be optional, WHO is a member without paying, HOW a non-payer's claim is judged and WHAT happens on non-renewal are the Panel's and are
RULED — `2026-11-27-515` Q1 B, Q2 A, Q3 A and `2026-11-27-522` F4 A, F5 B (which also ratified `-515`'s reading R4). The switch's
MECHANISM is the author's by the registration note's §0 split (ours: the switch itself, the payment screen's words, and how the system
records a member who joined without paying — ⛔ objected, ⛔ ratified), restated by the recorder in `-515`'s "What this ratifies that
was the author's" paragraph — ⛔ the Panel's own words. Inside that split: the event, the table change, the screens' words and the order
of the build. OUTSIDE it, the author's calls this story makes and records by name in the author-commit: the Home cards' words (DL6), no
renewal reminders while the fee is optional (DL7 — the Panel was never told), the staff words (DL11). Six items were put to BigDev at Task 0.2 (O1–O6) and to the Panel
in one note; the Panel RULED all six on 2026-11-28 (`2026-11-28-525`): P6 A (O1 — the switch attested), P5 A (O2 — 15 days), P1 A
(O3), P4 — the Panel's OWN answer, the Super Admin (O4), P2 A (O5), P3 A (O6). BigDev's build choices on the ruling (Debug Log): "1 A,
2 A, 3 A, 4 A" — the Super Admin-only rule enforced in code, the grace warning in the flag's description, the dev seed left at 30,
P4's readings R1–R3 built.

SHIPPED STATE (BigDev, 2026-11-28 — Debug Log): the fee is OPTIONAL FROM THE START in every Pariwar. Because every flag must default
to `off` (F1), the switch is named for the NON-default: `joining_fee_required` — off (no version row) = optional; on in a Pariwar = the
fee required there, today's behaviour. Turning it on is the Panel's "decide otherwise", which the Panel gave to the Super Admin (`-525` P4; DL1 (a)).

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS: ⛔ claimed by this file. Read at the pin: migration journal top `0219_claim-fee-bank-dates` (so `0220` is the next IF still free);
decision log newest `-523` at the pin — `-524` is now this story's author-commit; `MEMBER_EVENT_TYPES` 25 entries; `FLAG_DEFAULTS` 6 keys and `governance_boundary.yaml` `count: 6`. Task 0.1
re-reads every one across EVERY ref and worktree (`git for-each-ref refs/heads refs/remotes` + each `.claude/worktrees/*`) immediately
before use, and again before each commit ([[feedback_story_validate_footguns]] #70 (f)).

PRIVATE TEXT: the Niyamavali lives in the git-ignored `docs/legal/` copy. This tracked file cites its sections BY NUMBER and states them
in its own words — ⛔ paste ([[project_legal_corpus_private_repo_split]], footgun #67 (h)).
-->

# Story 3.17: The Joining and Renewal Fee Is Optional From the Start — With a Per-Pariwar Switch to Require It Again

Status: done

> ⭐ **The Panel no longer gates the build** (`-515` Consequence 1). The epics heading's "Stays Off Until the Panel Rules" is history: the
> Panel RULED on 2026-11-27 (`-515` Q1 B, Q2 A, Q3 A; `-522` F4 A, F5 B). ⭐ The fee **ships OPTIONAL** in every Pariwar (BigDev,
> 2026-11-28): the switch `joining_fee_required` ships off, and turning it on in a Pariwar — the fee required there again — is the
> Super Admin's act (`-525` P4). Go-live does ⛔ wait on counsel's fee-free footing question (BigDev: "2 B" — `-522` Consequence 1 superseded for this,
> counsel recorded as un-answered); the Board's rulebook change may FOLLOW (F5 B). ⛔ Member exists — the code is not in production.

## Story

As a teacher who might be put off by a fee,
I want to be able to join and stay a member of my Pariwar without paying the ₹110, for as long as the Trust keeps the fee optional,
so that cost does not keep me — or my family's help — out.

## The rulings and records this story builds on

| Source | Type | What it binds here |
|---|---|---|
| `2026-11-27-515` Q1 B | Trustee-ratified | *"Both optional until you decide otherwise."* — *"A person who presses Submit without paying is a member after the same 15-day wait from that day; paying stays possible at any time; nobody loses their membership for not renewing."* |
| `2026-11-27-515` Q2 A | Trustee-ratified | *"The day they pressed Submit, judged like the fee date"* — *"⛔ drive if they submitted on or after the day of death (your 21 November rule for the fee, applied to submission)"*; accepted cost: a member who submitted in the morning and died that evening gets no drive. |
| `2026-11-27-515` Q3 A | Trustee-ratified | If the fee is later made required, a free member gets *"the same 3-month grace a renewing member gets"*; *"if they do not, their membership lapses as a renewal would"*. ⚠ Unreachable today (Consequence 2) — see F12 / DL7. |
| `2026-11-27-515` Supersedes | Trustee-ratified | `-424` Q1 (b), `-430` Q1, `-473` Q1 are superseded *"for any time the fee is optional (the switch ON in a Pariwar), and only then"* — ⚠ the ratified "switch ON" means the fee optional, which is now `joining_fee_required` OFF, the default (TR15); while the fee is required they stand unedited; *"⛔ backfill — a claim decided under them stays decided."* |
| `2026-11-27-515` (mechanism) | the recorder's line in a Trustee-ratified entry ("What this ratifies that was the author's") | *"The switch's mechanism (per Pariwar, default "fee required") stays the author's."* Its basis is the registration note's §0 split (⛔ objected, ⛔ ratified). "Per Pariwar" was never put to the Panel — Q1 B is in Trust-wide words (O4). |
| `2026-11-27-515` Q1 B, what changes for a person | Trustee-ratified (as put) | *"Their family is helped like any other once the 15 days have passed."* — see F16 (the claim side does not check the lock-in) and O2 (the clause's length). |
| `2026-11-27-515` told lines 1–4 | ⛔ ratified (⛔ objected) | (1) *"the switch is built and stays off until the Panel rules"* — untrue when sent (the row was `backlog`); the author-commit carries a dated correction line; (2) a member can always pay voluntarily; (3) someone who never pressed Submit is still not a member — the door refuses them as today; (4) the rulebook needs the Board's amendment. Information, not a ruling ([[feedback_told_line_must_not_carry_panel_choice]]). |
| `2026-11-27-515` R4, ratified by `-522` | Trustee-ratified (`-522`: *"`-515`'s readings R1, R2 and R4 … are now the Panel's"*) | **"under an optional fee the Submit date governs EVERY member's claim, paid or not"**; its second sentence names the open case, *"whether a member who paid voluntarily but late is judged by Submit or by the fee date"*. The heading's scope is "EVERY member" — O3. |
| `2026-11-27-522` F4 A | Trustee-ratified | *"While the fee is optional, everyone is judged by the day of Submit"* — *"paying, or paying late, never changes it"*; cost: *"A payment made after the death is kept as a gift, not a reason to help."* It rules `-515` R4. Bounded by *"While the fee is optional"* (O5). |
| `2026-11-27-522` F5 B | Trustee-ratified | *"The fee may be made optional now;"* *"the Board's change follows."* |
| `2026-11-28-524` | author-commit | Story 3.17's build decisions, all as recommended: the fee optional from the start; the switch `joining_fee_required`; a payer's Confirm is their Submit; go-live not waiting on counsel; the staff words; supersedes `-482` item 5's default and `-522` Consequence 1 for go-live. |
| `2026-11-28-525` | Trustee-ratified (DR + KB) | The note RULED: P4 *"superadmin"* (the Panel's own answer — the Super Admin makes the fee required again; R1–R3 readings ⛔ ratified), P1 A, P2 A, P3 A, P5 A (15 days), P6 A (attested). |
| `2026-11-27-522` Consequence 1 | author's | Switch ON waits on *"the switch being built (with F4 A in its rule) and on counsel's fee-free footing question."* ⚠ SUPERSEDED for go-live by the author-commit (BigDev 2026-11-28, "2 B"): the fee is optional from the start and go-live does not wait on counsel; counsel's question stays open and is recorded un-answered. |
| `2026-11-21-473` Q3 B | Trustee-ratified | A family refused because the fee came after the death is told *"the person was not a member of the Trust when they died"* — the one general reason. Where else it is shown is ⛔ ruled, and `-474` builds *"EACH LINE SHOWN ONLY IN THE CASE THE PANEL RULED"* — so a Submit-day refusal is a new case (O6). |
| `2026-11-21-482` item 5 | author-commit | Built meanwhile: a per-Pariwar switch whose default is "fee required" — exactly today's behaviour. ⚠ The DEFAULT is SUPERSEDED by name in the author-commit (BigDev 2026-11-28): the default is the fee optional. |
| `2026-11-27-510` Consequence 3 | author-commit | This row and 6.39a touch the same table and guard; *"whichever lands second rebuilds the guard from the other's function body"* — 6.39a landed, so **3.17 starts from `0219`'s body**. |
| `2026-11-21-472` DL12, `-474` item 3, `-476`, `-510`, `-512`, `-513` | author-commits | The membership-check staff words, each approved word for word: the console's lines and notes, the three gate maps and the API's `MEMBERSHIP_CHECK_REQUIRED_MESSAGES`, the deny-reason label and the deny-guard line. DL11 amends the ones that become false, each by name, in the author-commit. |
| `2026-08-01-069`, `2026-08-07-089`, `2026-08-10-097` Q6 | author-commit; Trustee-ratified ×2 | Capability-bar precedents: `-069` admitted four flags as author-committed, its status line *"Solo-builder-author-committed; ≥2-trustee ratification pending (recorded un-attested, carried as risk — no backfill)"* until `-070` ratified it (O1); `-089` made enabling ONE flag (Story 10.23's imposition flag) the Trustee Panel's alone, *"acting through a formal `.decision-log.md` entry"*; `-097` Q6 makes a flip *"a single auditable act"* gated on a named condition (O4). |
| Niyamavali §2.1 (c), §2.2, §2.3 | rulebook, ⛔ ratified ([[feedback_niyamavali_rulebook_not_spec]]) | §2.1 (c) makes paying the fee a condition of membership; §2.2 makes first-time signup pay-upfront and counts the joining lock-in from fee payment; §2.3 renews on payment with a grace after the due date. All three CONFLICT with the fee optional (the shipped default) — accepted by `-522` F5 B (the Board follows). ⚠ `-515` and both notes cite "§2.2" for renewal; renewal is §2.3 (a citation slip, observed only; `-482` cites §2.1 (c) and §2.2 correctly, for the fee as a condition). |
| `deferred-work.md` | records | Three items trigger on this row: the bank-date writer's error-vocabulary drift ("Trigger: row `3-17` (it changes `fee_receipt_id`)") and "`no_fee_receipt` does ⛔ reload the list" — DL10; the item on the Niyamavali making the fee a condition of membership (trigger: the Panel's ruling — fired by `-522` F5 B; a dated line, DL12). The counsel item (4) is no longer a go-live condition (BigDev "2 B"); it gets a dated line (DL12). |

## 📜 Policy meaning (AI-10-1)

This story **INTRODUCES and CHANGES** predicates that gate a member's access to a benefit: (i) membership itself — `pending-fee → lock-in`
without a payment, which makes the person pass the claim door, `is_valid` / `is_assignable` and every reader keyed on `lock-in`; (ii) the
fee half of Story 6.39's membership check — for a member who joined while the fee was optional, the date compared with the death becomes
the day they pressed Submit; (iii) renewal — no grace, so no lapse, while the fee is optional. The fee is optional by default (the
switch `joining_fee_required` off).

**In the member's words:** *"While the ₹110 fee is optional in your Pariwar, pressing Submit makes you a member even if you never pay.
Your family can be helped unless you died on or before the day you pressed Submit — and that stays true even if the Trust later makes
the fee required again; your lock-in works as it does for a member who paid. Paying later, or never paying, does not change that. While
the fee is optional, you do not lose your membership for not renewing."*

⚠ Two things are deliberately NOT in that sentence ([[feedback_story_validate_footguns]] #65 (c)):
- *"once your lock-in has passed"* / *"once the 15 days have passed"* — the claim side does not check the lock-in clock for anyone (F16),
  so the promise would have nothing built behind it (the length is ruled 15 days — `-525` P5 A — and is the Pariwar's clause).
- `-515` Q3 A's *"you will be told and have three months to pay"* — no producer exists to make it true (F12, DL7).

Amended 2026-11-28 to the Panel's ruling (`2026-11-28-525`): P2 A makes "stays true even if the fee is made required again" the
Panel's; P3 A rules the family's words (`-473` Q3 B's general reason) for a Submit-day refusal.

⚠ Dated 2026-11-29 (code review R54) — the sentence above states what THIS story BUILDS, and it is no longer the whole ratified
policy: `2026-11-28-527` Q1 A (Trustee-ratified) rules that a death in the first 15 days after joining is ⛔ not helped (the wait
applies to claims, ⛔ no accident exception; Q2 A — covered from the 16th day), so *"can be helped unless you died on or before the day
you pressed Submit"* over-promises until that wait is built. ⛔ Not built here — row `6-39b-joining-wait-at-claim-time` (`-528`), roster
Row 60; it must be built before go-live. Ratified ≠ built; the sentence is kept as written ([[feedback_supersede_never_reinterpret]]).

⚠ Dated 2026-12-01 (Story 6.39b LANDED): the wait is now enforced on the claim side. Row `6-39b-joining-wait-at-claim-time` is on `main` at `1aa4c4ae`
(PR #364): a death within the member's joining wait opens no drive — enforced where staff record the membership check, ⛔ at the claim door (a claim in
`lock-in` is still admitted) — and a member who joined by pressing Submit is in the wait like a payer, counted from the day of Submit. So the
over-promise the paragraph above warned of is closed on the claim side. ⛔ Go-live is still gated: roster Row 60 (c)'s member half (row `6-40`) and the
helpline's words (`-535` item 9). Both paragraphs above are kept as written ([[feedback_supersede_never_reinterpret]]).

**Checked against the Niyamavali:** CONFLICT — §2.1 (c) (fee a condition of membership), §2.2 (pay-upfront; lock-in counted from fee
payment) and §2.3 (renewal on payment, then grace) all contradict the fee optional — the shipped default, so the conflict holds from
go-live. It is the Panel's accepted cost (`-522` F5 B: *"For a time the Trust runs against its own written rulebook"*). In a Pariwar
where the fee is made required, nothing changes from today and nothing conflicts.

## ⭐ THE INVARIANTS

- **I1 — Fee required is today, exactly.** In a Pariwar where `joining_fee_required` is on (a Pariwar-scoped version at `full`), every
  event, job tick, stored row and screen a member settles on is what `891f5529` produces — except the additions named here: the payment step's and the lock-in widget's `/status` read
  (DL5, DL6 (c)), `/status`'s `feeOptional` field (DL3), the confirm's advisory lock (DL3), and DL11's staff words. The only test edits
  allowed are the kinds named in AC 13. The DEFAULT (no version row, or `off` / `rolled_back`) is the fee optional.
- **I2 — Claim, validity, pool and contribution code never read the switch.** `governance_boundary.yaml` bars flag reads under
  `packages/domain/src/claim`, `packages/validity-service/src`, `packages/domain/src/pool`, `packages/domain/src/contribution` (*"A flag
  must never condition claim lifecycle or disbursement routing"*). They follow a RECORDED FACT: which event took the member out of
  `pending-fee` (DL2, DL8).
- **I3 — One joining transition per member.** Exactly one event leaves `pending-fee`: either `member.vyawastha_shulk_paid`
  (`from_state = 'pending-fee'`, today) or the new `member.joining_submitted`. It is PREVENTED by serialising the member before the
  state read (DL3), never merely detected. A reader takes the lowest-`event_version` joining event (today's `readJoiningFeeReceipt`
  rule, kept — F10); it fails closed only when one of EACH type exists.
- **I4 — Judged once, by how they joined (`-525` P1 A, P2 A).** A member whose joining event is `member.joining_submitted` is judged
  by the IST day of that event, whatever they pay later — and still after the fee is made required again (P2 A). A member who joined by
  payment is judged by the fee rule (recorded or bank date) — also if the fee is later made optional again (P1 A). The claim code reads
  only the recorded joining event (I2).
- **I5 — The same lock-in.** Submit enters lock-in through the same mechanics as payment: the four non-fee gate conditions
  (`evaluateLockInGate`: KYC done / `pending-fee`, a nominee, a medical disclosure, `tc_acceptance`), the same `niy.lock-in.policy`
  resolution and 503 when unprovisioned, the same `member.lock_in_entered` payload and `setLockInDaysAtJoin`. Every reader of the
  lock-in clock treats a submitter exactly as a payer.
- **I6 — Paying stays possible at any time,** and a payment after Submit changes no claim outcome (F4 A).
- **I7 — No backfill.** Checks already stored stay as stored (the table is append-only); members who joined by payment are never re-judged.
- **I8 — An errored switch read never guesses against the member.** At Submit it refuses retryably (503, DL3); at a payer's Confirm it
  counts as fee REQUIRED — today's event, judged by the fee date, never less generous (DL2); at `/status` it counts as the shipped
  default, optional — the server re-checks at Submit (DL3); at renewal it SKIPS the grace step for that Pariwar this tick (DL7) — a grace delayed
  by a day harms no one; a wrong grace could cost a membership the Panel said nobody loses. A switch read never runs bare inside a scope
  transaction (TR14): a SQL error there aborts the whole transaction.
- **I9 — The day of Submit** is the IST calendar day (`istDateOf`) of the joining event's `occurred_at`; the same day as the death counts
  as AFTER (`same_day` is already in `MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES`).

## Found facts (traced at `891f5529`, 2026-11-28)

- **F1 — The flag registry.** `packages/domain/src/feature-flags/registry.ts` `FLAG_DEFAULTS` (6 keys; every default `state: 'off'`,
  `fallbackDefault`, `owner`, `deadBy`, `description` ≤ 512 chars). Precedence: per-Pariwar version row ≻ global row ≻ code default
  (`flagVersionInForce`; table `feature_flag_versions`, nullable `pariwar_id`). A new flag needs **no migration**. Flip ladder
  `off → canary → rollout → full` (`LEGAL_FLAG_STATE_TRANSITIONS`); `canary` / `rollout` with an empty cohort serve nobody; the admin page
  (`apps/admin/src/modules/feature-flags/FeatureFlagsPage.tsx`) carries the cohort forward and lists a new key automatically. Flip route
  `POST /api/v1/p/:pariwarId/feature-flags/:flagKey/versions`, key `feature_flag.flip` held by `pariwar_admin` (super_admin derives it),
  rationale mandatory, audited `feature_flag.version_created`. ⚠ There is ALSO a global tier: `GLOBAL_BASE = '/api/v1/global/feature-flags'`
  (`apps/api/src/modules/feature-flags/routes.ts`, `requireGlobalPermission`) — a global version at `full` turns a flag ON in every
  Pariwar with no override of its own (DL1 (c)). Cohort dimensions are `pariwar_id`, `member_state`, `district`, `block`, `role`,
  `cohort_tag` — ⛔ member id; `full` serves everyone whatever the cohort. `FLAG_CACHE_TTL_MS = 5_000`, an in-process cache keyed on
  `flag::pariwar::<1-second bucket of the read time>`; `clearFlagCache()` empties it (TR13).
- **F2 — The capability bar.** `governance_boundary.yaml` (`count: 6`, kinds `member_flow | provider_selection | channel_routing`). Its
  admission workflow requires, in ONE change: a Trustee attestation in `.decision-log.md`, an `allow` entry `{kind, artifact, rationale,
  adr}`, the `count` bump, and the `FLAG_DEFAULTS` key; the gate (`scripts/governance-boundary/check.ts`, CI job `governance-boundary`)
  asserts registry ≡ allowlist both ways. Artifact names containing a FROZEN marker (`member_lifecycle`, `validity`, `consent`, …) are
  rejected by `capability-bar.ts`. Precedents for a coverage-changing flag: `restoration_discipline_imposition` (enablement
  Trustee-Panel-exclusive through a decision-log entry, `-089`) and `termination_access_block` (`-097` / `-098`).
- **F3 — Server-side flag read pattern.** `apps/api/src/modules/auth/member/termination-block-seam.ts` (`resolveFlagAudited(db, KEY,
  pariwarId, context, now, callerDefault, { onAccess })`, try/catch, degrades) reads on `deps.serviceDb`, OUTSIDE any transaction.
  `resolveFlagAudited` (`feature-flags/cache.ts`) returns a `FlagDecision` `{ enabled, flagKey, flagVersion, matchedClauseIndex, reason }`
  — ⛔ `source` field (`source` is only an argument to the `onAccess` observer). For a REGISTERED key `flagVersionInForce` always resolves
  (tier 3, the code default ⇒ `enabled: false, reason: 'state_off'`), so `callerDefault` is effectively never used; a lookup failure
  THROWS after `onAccess` fires with `reason: 'lookup_error'`. Jobs pattern: `apps/jobs/src/restoration-discipline.ts` — reads under
  `SAVEPOINT restoration_discipline_flag` because a SQL failure leaves Postgres at `25P02` even when JS catches it; resolves ONCE per run
  with context `{ pariwarId }` only (*"per-member re-evaluation is not required and must not be added"*). There is no generic
  member-facing flag endpoint — a step's status response carries a boolean (`KycStatus.manualFallbackEnabled`, read by
  `apps/mobile/app/(signup)/kyc.tsx`).
- **F4 — Lifecycle.** `MEMBER_LIFECYCLE_STATES` (`packages/domain/src/schema/members.ts`): `pending-kyc, pending-fee, pending-valid,
  lock-in, active, active-in-grace, lapsed-unpaid, withdrawn, anonymized`. Reducer `packages/domain/src/member/state.ts`:
  `member.vyawastha_shulk_paid` takes `pending-fee → lock-in` and grace/lapsed → `active`; documentation `transitions` table in the same
  file. Events `packages/domain/src/member/events.ts` (`MEMBER_EVENT_TYPES` 25, `MEMBER_EVENT_PAYLOAD_SCHEMAS`), mirrored in
  `packages/events/src/registry.ts`. No DB enum restricts `event_type`. Count pins: `packages/domain/tests/member/life-events-markers.test.ts`
  (`toHaveLength(25)`) and its twin in `personal-event-assertion.test.ts`. `door-input-fence.test.ts` iterates event types × states.
  The `member-state-invariant` CI gate (`scripts/member-state-invariant/`) keeps `members.state` projector-only.
- **F5 — Where `pending-fee → lock-in` happens today.** Only in the self-attested confirm, `apps/api/src/modules/vyawastha-shulk/handlers.ts`
  (`confirm`). ⛔ webhook. tx-1 inserts the receipt and commits; tx-2 reads the state (`getMemberStateAt`), refuses terminal states 409,
  returns `lockInEntered: true` without re-emitting for `LOCK_IN_OR_PAST`, else runs `evaluateLockInGate` (outstanding → stays
  `pending-fee`), `resolveLockInPolicy` (503 `lock_in.policy_unavailable`), then `projectMemberState` for `member.vyawastha_shulk_paid`
  and `member.lock_in_entered`, then `setLockInDaysAtJoin`; `emitAuthAudit` runs inside the `try`, BEFORE `closeScopeTx` (the COMMIT,
  in `finally`). `projectMemberState` (`packages/domain/src/member/project.ts`; takes the `pg.PoolClient`, `scopeTx2.client`, while the
  gate and policy reads take the Drizzle `tx`) takes ⛔ lock: it reads the WHOLE stream (unbounded) and appends at last
  `event_version + 1`. The confirm's state read, `getMemberStateAt(tx, memberId, now)`, is bounded by `lte(occurredAt, now)` with
  `now = deps.clock()` taken BEFORE tx-1. ⚠ So a second joining act that COMMITS during the first's tx-1 or gate reads is invisible to
  the state read but visible to the append: the gate passes, the projector appends at the new head, and ⛔ 23505 fires — two joining
  events and two `lock_in_entered` (and `getLockInClock`, ordered by `desc(eventVersion)`, restarts the clock). The unique index
  `events_log_stream_id_event_version_uq` (`0001`; mapped to `MemberStreamConcurrencyError`, `packages/domain/src/member/errors.ts`)
  catches only two appends that are uncommitted at once. ⛔ `FOR UPDATE` anywhere on the path. Precedent for serialising:
  `pg_advisory_xact_lock(hashtext(…))` in `packages/domain/src/member/known-people-campaigns.ts`; the unbounded read is
  `getCurrentMemberState` (`member/read.ts`).
- **F6 — There is no "Submit" today.** The mobile wizard (`apps/mobile/lib/wizard-steps.ts`: `tc, assisted, kyc, workplace, nominees,
  medical, whatsapp, payment`) ends on `apps/mobile/app/(signup)/payment.tsx`, whose Confirm IS the final act; no `submitted_at` exists
  anywhere. The confirm contract is `.strict()` (3.15 DL6 removed the Reference Code box). The screen reads ONLY the intent
  (`memberAuth.vyawasthaShulkIntent()` in a `useEffect`, ⛔ TanStack), never `/status`; it returns EARLY in two views — `if (loadFailed)`
  (an intent 503, e.g. no VPA configured: only "Retry") and `if (!intent)` (a spinner) — so anything placed "below the Pay block" never
  renders in them. No RENDER test covers it, but two SOURCE pins read it: `apps/mobile/tests/unit/wa-signup-step-render.test.ts`
  (asserts the source contains `type LockInGateStep = 'kyc' | 'nominees' | 'medical' | 'tc'`) and
  `apps/mobile/tests/unit/assisted-step-render.test.ts` (asserts ⛔ `referenceCode` — vacuous once the confirm call moves to a component).
- **F7 — A payment after lock-in is already accepted** by the confirm (receipt stored, no event — `LOCK_IN_OR_PAST`), and `intent` has no
  state check. ⛔ member screen reaches the payment step after lock-in today (the wizard routes home on `lockInEntered`). The out-of-wizard
  precedent is `apps/mobile/app/(renewal)/payment.tsx` — a COPY of the signup payment body, reached only by paid, due members, with its
  own group `_layout.tsx` and a root `Stack.Screen`. ⚠ The reverse gap, pre-existing for payers too: a `pending-fee` member who leaves the
  wizard can never get back to it — `(auth)/otp.tsx` sends a `full_session` login to `router.replace('/(tabs)')`, ⛔ Home component
  handles a `pending-*` state, and nothing links to `/(signup)/payment` except `whatsapp.tsx` (DL6 (b)).
- **F8 — Lock-in length.** From the Niyamavali clause `niy.lock-in.policy`, per Pariwar (`packages/domain/src/member/lock-in.ts`). The dev
  seed (`packages/domain/seed/niyamavali-v1-clauses.sql`, Story 3.6b block) carries `"lock_in_days":30,"provisional":true`; PRD FR-1 says
  "v1: 30 days"; Niyamavali §2.2 says 15; the Panel was told and ruled "the same 15-day wait". Pre-existing; not this story's to change (O2).
- **F9 — The claim door already admits a submitted member.** `packages/domain/src/claim/intake-door.ts` `lifecycleRefusal`: `pending-fee →
  not_paid`, `lock-in → null` (open). Once Submit moves the member to `lock-in`, the door admits them with no code change; `pending-fee`
  then means "never finished joining" under the switch — which is told line 3, as the Panel was told. Staff words that say "never paid"
  go stale (DL11): `apps/admin/src/modules/helpline-claims/i18n-en.ts` (the `not_paid` entry), `apps/admin/src/modules/identity-checks/i18n-en.ts`
  (`'pending-fee': 'Fee not paid yet'`).
- **F10 — Story 6.39's fee half.** `readJoiningFeeReceipt` (`packages/domain/src/claim/membership-check-read.ts`) finds the
  `member.vyawastha_shulk_paid` event with `from_state = 'pending-fee'` — `.orderBy(asc(eventVersion)).limit(1)`, deliberately (its comment:
  deterministic *"if a raw write ever added a second"*) — then the receipt by its UTR; `null` ⇒ preview `fee_receipt_found:
  false` and the record refused 409 `membership_check.no_fee_receipt` (handler `apps/api/src/modules/claims/claims.membership-check.handlers.ts`
  and `packages/domain/src/claim/membership-check-persist.ts`); the admin control (`apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx`)
  disables recording without a receipt. The comparator `compareFeeCalendarDateWithDeathDate` (`packages/domain/src/claim/fee-death-date.ts`,
  import-free) gives `before_death | same_day | after_death`; `chooseFeeDate` (`fee-bank-date-read.ts`) takes the earlier of the recorded
  and live bank date. The gate (`membership-check-approval.ts`) reads only the STORED outcome: `MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES =
  ['after_death','same_day']`, reason `fee_paid_after_death`. A voluntary payment after lock-in emits no event, so this reader never names
  it — already consistent with F4 A.
- **F11 — The table.** `claim_membership_checks` (`0212`): `fee_receipt_id uuid NOT NULL` (FK → receipts, cascade); `0219` added
  `fee_date_source text DEFAULT 'recorded' NOT NULL` with CHECK `IN ('recorded','bank')`, `fee_bank_date_id` (composite FK), the ONE-WAY
  coherence CHECK `fee_date_source <> 'bank' OR fee_bank_date_id IS NOT NULL` (written so 3.17 needs no rewrite of it), and REPLACED the
  guard `claim_membership_checks_reject_mutation()` naming every frozen column. Its header: *"row `3-17-…` will `CREATE OR REPLACE` this
  SAME function — whichever story lands SECOND must start from the other's body"*. Domain constant `MEMBERSHIP_CHECK_FEE_DATE_SOURCES`
  (`packages/domain/src/schema/claim_membership_checks.ts`; Drizzle `feeReceiptId … .notNull()`) and its contracts mirror
  (`packages/contracts/src/claims/membership-check.ts`, lockstep test `packages/contracts/tests/claims-membership-check.test.ts`). Live-DB
  pins: `packages/domain/tests/integration/rls/claim-fee-bank-date-policy-regression.spec.ts` (the CATALOG pin: every column but the three
  granted ones appears as `NEW.col IS DISTINCT FROM OLD.col` in `pg_get_functiondef`; CHECK vocabularies equal the TS constants both ways)
  and `claim-membership-check-policy-regression.spec.ts` (owner-level guard per column). The finance officer's list (`readSection`,
  `packages/domain/src/claim/fee-bank-date-read.ts`) already `.innerJoin`s `vyawastha_shulk_receipts` on `fee_receipt_id`, so a
  NULL-receipt check drops out of it silently; the bank-date writer (`fee-bank-date-persist.ts`) refuses `no_fee_receipt` (wire code
  `fee_bank_date.no_fee_receipt`) BEFORE its `(liveCheck.feeReceiptId as string).toLowerCase()`. Types that carry the column:
  `RecordMembershipCheckInput.feeReceiptId: string`, `RecordMembershipCheckResult.feeReceiptId`, the `admin_claim.membership_checked`
  audit context's `fee_receipt_id`, the finance list's `feeDateSource: MembershipCheckFeeDateSource`.
- **F12 — Renewal / grace is unreachable, and receipt-keyed.** `packages/domain/src/member/renewal-scheduler.ts`: `selectRenewalCandidates`
  scans **receipts only** (latest `valid_through` per member); `runRenewalLifecycleTick` per candidate inside `withPariwarScope` emits the
  `valid_through_reached` marker, `member.grace_entered` (`active` only), `grace_expired` after +91 days (`GRACE_END_OFFSET_DAYS = 91` —
  already `-515` Q3 A's "3-month grace"), and reminders. Job wrapper `apps/jobs/src/member-renewal-lifecycle.ts`. ⛔ producer of
  `member.lock_in_expired` exists (row `3-14-lock-in-expiry-producer`, backlog; [[project_lock_in_never_ends_no_active_members]]), so
  `active`, grace and lapse are unreachable in production; tests seed streams. A member with ⛔ receipt is never a candidate — so if the
  fee is re-required, ⛔ code today could grace a free member (Q3 A is unbuildable on this scan).
- **F13 — Readers that shift with no code change** once a non-payer is `lock-in`: validity `VALID_STATES` (`packages/validity-service/src/payload.ts`
  — is_valid / is_assignable, so the donor roster); the identity-check queue; directory / marketplace / news audiences; the public
  "waiting-period" status; the nominee pre-lock-in edit window and the attribution / WhatsApp opt-in signup windows (they close at Submit,
  as at payment today); renewal-status nulls (`renewal-read.ts`) and the "never paid" warning (`packages/ui/src/member-status/presenter.ts`
  — it drives the admin view AND the member's own `(membership)/index.tsx`, which renders "No Vyawastha Shulk payment on record." — true
  for a non-payer, kept); `lock_in.rationale` (*"Your one-time membership fee is held during the lock-in period…"* — false for a
  non-payer, DL6); the data export's `payment_receipts.json` (empty — true; its `eventType` is `z.string()`, ⛔ a closed list). Each is
  correct for "a member", which is what Q1 B makes them. The tenure anchor is `signup_initiated`, untouched.
  ⚠ Words that become FALSE only once row `3-14` makes `active` reachable (a deferred item, DL12): `RenewalStatusWidget` shows *"Your
  membership has lapsed. Renew to restore your cover."* when `!in_renewal_grace && days_until_lapse === 0`, and `daysUntilGraceEnds` is
  computed regardless of state (`renewal-read.ts`) while DL7 keeps the member `active` — payers too, while the fee is optional; `withdrawal.ack_body`
  (*"Your ₹110 Vyawastha Shulk will not be refunded"*) and `withdrawal.confirm_body` (*"the ₹110 is forfeited"*) are false for a
  non-payer (`WITHDRAWABLE_STATES` = active / grace / lapsed); the presenter's `everPaid = paidThrough !== null` would label a submitter
  who reached `active` and then became invalid "never onboarded" (`'pending-onboarding'`).
- **F14 — Field-worker pay is not built** (rows `13-4`, `13-5` backlog); `-515` Q4 / `-522` F1–F3 belong there, not here. 3.17 must only
  make "the day of Submit" READABLE for them: the `member.joining_submitted` event's `occurred_at` (or, for a payer where the fee is required, the joining
  `vyawastha_shulk_paid` event's) — DL2.
- **F15 — Gates and counts this story trips.** `governance-boundary` (count 6 → 7); the two event-count pins (25 → 26);
  `packages/events/tests/module-registry-coverage.test.ts`; `member-state-invariant`; the contracts lockstep test; the two policy-regression
  specs; OpenAPI determinism (`openapi/v1.yaml` emitted by `packages/contracts/scripts/emit-openapi.ts`); i18n parity
  (`packages/i18n/scripts/check-parity.ts`); the microcopy gate (whole words "receipt" / "report" / "invoice" fail in copy, test ids and
  comments — [[project_microcopy_gate_scans_admin_code]]); the source fence in `apps/api`'s unit suite after any event or rule edit
  ([[project_source_fence_lives_in_api_unit_suite]]). Registrations by hand: the audit-action union in `apps/api/src/audit/audit-sink.ts`
  (next to `'member_vyawastha_shulk.paid'` — a missing entry is a compile error) and each OpenAPI path (`registry.registerPath` in
  `packages/contracts/scripts/emit-openapi.ts`). ⛔ route-table, rate-limit or member-route allowlist registry exists for these routes.
  i18n: flat keys, ⛔ key-count pin; the parity gate (`check-parity.ts` + `locales/classification.json`) and the microcopy gate only.
- **F16 — The claim side does not check the lock-in clock — for anyone.** `intake-door.ts` `lifecycleRefusal` returns `null` (open) for
  `lock-in`, and its header keeps *"members in their first days after joining"* untouched (`-423` Q3); `VALID_STATES` contains
  `'lock-in'`; `-510` records §2.2's 15-day joining lock-in as relevant and ⛔ built. So the Panel's *"once the 15 days have passed"*
  (Q1 B, what changes for a person) and Q2 B as put (*"the 15-day wait is the only protection"*) describe a protection
  the code does not enforce, for payers and submitters alike. Pre-existing; ⛔ this story's to build — recorded as an observation and
  told to the Panel in the Task 0.5 note ([[feedback_gap_analysis_observational]]). Whether staff act on the validity payload in the
  verifier console is unverified.

## Build decisions — ANSWERED 2026-11-28 (BigDev: "all as recommended", after the design correction — Debug Log; recorded as author-commit `2026-11-28-524`). O1–O6 RULED by the Panel 2026-11-28 (`2026-11-28-525`); BigDev's choices on the ruling: "1 A, 2 A, 3 A, 4 A" (Debug Log).

**DL1 — The switch (BigDev 2026-11-28: "1 A").** Key `joining_fee_required` (no frozen marker; `member_flow`), named for the
NON-default because every flag defaults to `off` (F1; `registry.test.ts` *"EVERY default is `off` — a flag's arrival must never itself
change behaviour"*). `FLAG_DEFAULTS` entry: `state: 'off'`, `fallbackDefault: false` (= the fee optional — the shipped state), owner BigDev
(Solo Builder), `deadBy` 2027-12-31 (BigDev — a dead-by date only forces a review). `allow` entry rationale
(≤ the gate's limits) states: what it toggles (ON in a Pariwar: the fee required there — today's joining, the payer's joining event as
today, renewal grace and reminders as today), why admitting is safe (its default is the Panel's ruled state, Q1 B + F5 B; ⛔ member exists
at admission), and **three enablement rules**: (a) it is turned ON in a Pariwar — the fee required again — and (b) OFF again — optional again —
only by the **Super Admin** (`-525` P4, the Panel's own answer; readings ⛔ ratified, built per BigDev "4 A": R1 both directions,
R2 one Pariwar, several or all, R3 the audited flip with its mandatory written reason is the record — ⛔ a decision entry each time),
⭐ ENFORCED IN CODE (BigDev "1 A"): `FlagDefault` gains an optional `flipAuthority: 'super_admin'`, set only on this key; the
per-Pariwar flip route (`POST /api/v1/p/:pariwarId/feature-flags/:flagKey/versions`, `writeChain` in
`apps/api/src/modules/feature-flags/routes.ts`) gains ONE preHandler after `canFlip` that, when `FLAG_DEFAULTS[flagKey]?.flipAuthority
=== 'super_admin'`, runs the global-grant check `requireGlobalPermission` runs (`loadGlobalActorGrants` + `feature_flag.flip` at the
global dimension — the routes header: *"The GLOBAL FLIP stays `requireGlobalPermission` — `super_admin` ONLY"*) and refuses anyone else
403 `feature_flag.super_admin_only`, writing nothing; every other key's flip is unchanged. The grace warning goes in the flag's
`description`, which the flags page shows (`FeatureFlagsPage.tsx`, `{f.description}`) (BigDev "2 A"): *"On = the joining fee is
required in this Pariwar. Until a grace counted from that moment is built, a member whose renewal grace would have ended while the fee
was optional is graced and lapsed on two days in a row."* (with the rest of the description ≤ 512 characters);
(c) it is ON only through a Pariwar-scoped version at `full` — a GLOBAL version in any state but `off` / `rolled_back` is a governance
violation (F1). `adr`: `2026-11-27-515` (Q1 B) + `2026-11-27-522` (F5 B) + `2026-11-28-524` + `2026-11-28-525` (P4, P6 — the admission attested). ⚠ TR15: `enabled:
true` means the fee is REQUIRED. *Alternatives (BigDev chose A):* B — keep `joining_fee_optional` and default it to on (breaks the
default-off rule and its test); C — no switch (making the fee required again
needs a release). *Alternative (enforcement, BigDev chose code):* rationale + process only — cost: a Pariwar Admin could still flip it, against
`-525` P4. Rule (c) stays rationale + process (the global flip is already `super_admin`-only).
- **O1 — RULED `-525` P6 A: attested.** The capability-bar admission (author-committed un-attested-pending by `-524` item 1, the
  `-069` shape) is attested, as `-070` attested `-069`.
- **O4 — RULED `-525` P4, the Panel's OWN answer: the Super Admin** (⛔ A or B as put). DL1 (a) / (b) as above. The fee optional from
  the first day (`-524` item 1) was told to the Panel (the note's item 6) and ⛔ objected — ⛔ a ratification. Readings R1–R3 are told
  to the Panel in its next note (DL12).

**DL2 — The joining event: ONE new event for EVERY member who joins while the fee is optional — the default (BigDev 2026-11-28: "3 A").** `member.joining_submitted`, payload
`{ from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }` (mirror the shape
`projectMemberState` writes for `vyawastha_shulk_paid`, minus `utr` / `amount_inr`; ⛔ payment fields — the receipts table is the truth
of payment, footgun #65 (b)). Reducer arm `pending-fee → lock-in` + a `transitions` row; both registries; count pins 25 → 26. Emitted:
(i) by the new Submit route (DL3) — "Continue without paying"; and (ii) **by the confirm, for a `pending-fee` member, unless the fee is
required in their Pariwar** — a payer's Confirm is their Submit, so it emits `member.joining_submitted` (followed by `member.lock_in_entered`) INSTEAD of the
joining `member.vyawastha_shulk_paid`. Fee required (switch on): the confirm emits exactly today's events. A switch read ERROR at the
confirm counts as fee REQUIRED (I8 — the payment is kept and the member joins by today's event, judged by the fee date). ⚠ That fallback is PERMANENT for that member
(the event decides, I4): a payer whose read errored while the fee was optional is judged by the fee date for good, against F4 A's "everyone". It is never
less generous (the fee date is on or before the joining day), and the author-commit records it. The read runs per DL3 (on
`deps.serviceDb`, before the scope transactions — TR14). ⇒ "joined while the fee was optional" is a fact on the stream (I2, I4), and every such
member — paid or not — is judged by Submit (F4 A).
⚠ Because the fee is optional by DEFAULT, every existing spec that joins a member through the confirm, or exercises renewal grace, now
meets the optional path: each seeds `joining_fee_required` on for its Pariwar so it keeps testing today's path, its assertions unchanged
(AC 13 (vii)).
*Alternative X:* the payer keeps today's `vyawastha_shulk_paid` while optional — cost: a payer who joined while optional is judged by the fee date,
against F4 A's "everyone". *Alternative Y:* while optional the confirm only stores the receipt and every member then presses Submit — cost: two
acts for a payer, a new `submitRequired` state on the confirm, more UI.

**DL3 — The Submit route.** `POST /api/v1/member/vyawastha-shulk/submit` (member-session-gated, in the module that owns lock-in entry).
Body: an empty strict object (`z.object({}).strict()`; ⚠ Fastify answers 400 to an empty JSON body — [[project_fastify_empty_json_body_400]]
— but the api-client's `call()` already sends `JSON.stringify(body ?? {})` on every non-GET, so a method shaped like
`vyawasthaShulkIntent` (`call(path, schema, undefined, true)`) suffices). Response: the confirm's shape `{ lockInEntered,
lockInDaysAtJoin?, outstanding }` (a new contract type, not the confirm's, so the confirm's stays untouched).
- **The switch read** (F3): `resolveFlagAudited(deps.serviceDb, 'joining_fee_required', pariwarId, { pariwarId }, …)` — context
  `{ pariwarId }` ONLY (with `memberState` in it, a `member_state` clause could answer Submit (`pending-fee`) and renewal (`active`)
  differently) — read BEFORE `openScopeTx`, never bare inside a scope transaction (TR14). `decision.enabled === true` (the fee required
  in this Pariwar) → 409 `vyawastha_shulk.fee_required`; a THROWN read → 503 `vyawastha_shulk.fee_switch_unavailable`, retryable.
- **Flow in ONE scope-tx:** serialise the member FIRST — `SELECT pg_advisory_xact_lock(hashtext('member_joining:' || memberId))` (the
  `known-people-campaigns.ts` precedent); then the UNBOUNDED state read (`getCurrentMemberState`, ⛔ `getMemberStateAt(…, now)` — F5);
  terminal → 409 `vyawastha_shulk.member_terminal`; `LOCK_IN_OR_PAST` → 200 `lockInEntered: true`, nothing emitted (idempotent);
  fee required → 409 as above; gate → `outstanding`; policy → 503 `lock_in.policy_unavailable`; then `member.joining_submitted` +
  `member.lock_in_entered` + `setLockInDaysAtJoin`. The audit `member_vyawastha_shulk.submitted` (no UTR) fires AFTER
  `closeScopeTx(…, true)` returns (F5: the confirm's fires before its COMMIT — Submit's must not).
- ⭐ **ONE `enterLockIn({ tx, client }, { joiningEvent })`** (the Drizzle `tx` for the gate and policy reads, the `pg.PoolClient` for
  `projectMemberState` — F5), used by the confirm's tx-2 and by Submit, so the two can never drift (I5). It takes the advisory lock and
  does the unbounded re-read itself, emitting only if the state is still `pending-fee`; the confirm's tx-2 gains the lock too — the
  only fee-required change, invisible in output (I1: the fee-required confirm output is byte-identical). The `paid` variant carries
  `receiptView.utr` (the stored UTR, `-475`). The SAVEPOINT + `MemberStreamConcurrencyError` catch stays as a BACKSTOP only, answered
  by re-reading the state (`LOCK_IN_OR_PAST` → `lockInEntered: true`), never a 500.
- **Status:** `GET /vyawastha-shulk/status` gains ONE field, `feeOptional: boolean` (`!decision.enabled` for this member's Pariwar, read
  as above; a thrown read → `true`, the shipped default — Submit re-checks; BigDev "4 as recommended"). It already carries `paid` (*"`paid` reflects whether a receipt exists"*, set `latest !== null`) —
  DL6 keys on that; ⛔ a second "paid" field.
- **Registrations** (F15): `'member_vyawastha_shulk.submitted'` in the audit-action union; `registry.registerPath` for `/submit` in
  `emit-openapi.ts`, then re-emit.

**DL4 — Lock-in length: the SAME clause as a payer** (`resolveLockInPolicy`), because the ruling's operative word is "the same … wait".
No new clause, no hard-coded 15.
- **O2 — RULED `-525` P5 A: 15 days.** Every real Pariwar's `niy.lock-in.policy` is provisioned at 15 days (a go-live leg, DL12 (d));
  DL4 still builds ⛔ length. The dev seed keeps `"lock_in_days":30,"provisional":true` (BigDev "3 A" — seven test files assume
  30; a deferred item); PRD FR-1 (*"v1: 30 days"*) and FR-8 (*"v1 launches at **30-day** general-death lock-in"*) and the epics /
  sprint-status "(15 days)" get dated lines saying the Panel ruled 15.

**DL5 — The payment step while the fee is optional — the default** (`apps/mobile/app/(signup)/payment.tsx`). It gains a read of `feeOptional` from
`GET /vyawastha-shulk/status` (`memberAuth.vyawasthaShulkStatus()` — it exists, with ⛔ mobile consumer today; the screen reads only the
intent — F6), INDEPENDENT of the intent (a status read failure ⇒ the shipped default: the button shows, and Submit's 409 hides it if the
fee is in fact required — BigDev "4 as recommended"). When `true`: the intro line becomes
`payment.intro_optional`; below today's Pay / UTR / Confirm block, a secondary button `payment.skip_cta` ("Continue without paying")
calls Submit — ⭐ and the button and its hint ALSO render in the `loadFailed` view and in the `!intent` view (F6's two early returns), so
a payment outage never stops a member who needs no payment; `lockInEntered` → `router.replace('/(tabs)')` as the confirm does;
`outstanding` → today's outstanding view; 409 `fee_required` → `payment.skip_unavailable` and the button hidden; 503s → today's retry
lines. When `false`: today's screen exactly. Keep `type LockInGateStep` in `payment.tsx` (a source pin reads it — F6). The amount stays
server-authoritative (`` `₹${intent.amountInr}` ``; the screen's header: *"server-authoritative — NOT i18n"*), so the new copy names no
amount. "Home" is not a label in the app (the tab is `'My Pool'`); existing copy says "the home screen" / "होम स्क्रीन" (`waSignup.request_failed`).
Draft words (BigDev reviews the Hindi before merge — [[user_bigdev_reads_hindi_member_copy]]); all pass the microcopy gate's
`checkTone` / `checkVocabulary`:

| key | en | hi |
|---|---|---|
| `payment.intro_optional` | For now, paying the membership fee is optional. You can pay now, or continue without paying and pay later from the home screen. | फ़िलहाल सदस्यता शुल्क देना वैकल्पिक है। आप अभी भुगतान कर सकते हैं, या बिना भुगतान किए आगे बढ़कर बाद में होम स्क्रीन से भुगतान कर सकते हैं। |
| `payment.skip_cta` | Continue without paying | बिना भुगतान के आगे बढ़ें |
| `payment.skip_hint` | Finishes joining without paying the fee. You can still pay later. | शुल्क दिए बिना जुड़ने की प्रक्रिया पूरी करता है। आप बाद में भी भुगतान कर सकते हैं। |
| `payment.skip_unavailable` | Paying the membership fee is required again. Please pay to finish joining. | सदस्यता शुल्क देना फिर से आवश्यक है। जुड़ना पूरा करने के लिए कृपया भुगतान करें। |

**DL6 — Two Home cards** (the author's words, outside the note's §0 split — recorded in the author-commit).

**(a) Paying later is a real path** (Q1 B's ratified *"paying stays possible at any time"*; F7: today no screen reaches it). A Home card
shown to a member in `LOCK_IN_OR_PAST` whose status says `paid: false`, opening a payment screen OUTSIDE the signup wizard: a NEW group
`apps/mobile/app/(fee)/joining-fee.tsx` (⛔ `(fee)/pay.tsx` — route groups are not part of the URL, so it would be `/pay`, which
`(contribution)/pay.tsx` already is), with its own `(fee)/_layout.tsx` returning `<Stack />` and a root
`<Stack.Screen name="(fee)" options={{ headerShown: false }} />`, exactly like `(renewal)` (F7). The root guard (`RootLayoutNav`) checks
only `segments[0] === '(auth)'`, so the group is not bounced. The screen reuses the payment body extracted from `(signup)/payment.tsx`
into one component — no wizard chrome, no "Continue without paying" (`(renewal)/payment.tsx` COPIED the body; this story extracts it so
the two cannot drift, and extends the `assisted-step-render` `referenceCode` pin to the component — AC 13 (vi)). On success it
invalidates the status query and `['member','lock-in-status']` (the `(renewal)/payment.tsx` precedent invalidates
`['member','renewal-status']`). The server path is today's confirm for `LOCK_IN_OR_PAST` (receipt stored, no event — by DL2 the
confirm's optional branch applies only to `pending-fee`). The card's words never say "optional", because they must stay true if the fee
is later made required. Mount it directly after `<LockInClockWidget />` and before `<RenewalStatusWidget />` in `(tabs)/index.tsx` — three
source pins fix its neighbours elsewhere (`identity-check-notice-copy.test.ts`, `announcement-channels-source-pins.test.ts`,
`memorial-source-pins.test.ts`); ⛔ pin covers that spot.

**(b) Finishing joining is reachable while the fee is optional — the default (BigDev 2026-11-28: "6 yes")** (F7's reverse gap): a Home card shown ONLY when the status says `feeOptional: true` and
the lock-in status (`MemberLockInStatusResponse` `{ state, lockIn }`) says `state === 'pending-fee'` (⛔ `pending-kyc`, which has steps
before the payment step), linking to `/(signup)/payment` (Task 0.1 confirms that route opens standalone from Home and its back button
lands on Home). If other gate steps are outstanding, the payment step shows today's outstanding list — so the card's words promise only
"the last step", ⛔ "continue without paying". ⛔ Shown where the fee is required — the gap is pre-existing there, and fixing it would change today
(I1): a deferred item records it (DL12). Mounted in the same spot as (a) (the two never show together).

**(c) The lock-in widget** shows `lock_in.rationale_unpaid` instead of `lock_in.rationale` only when the status says `paid: false`. The
widget (`LockInClockWidget`) reads only `useLockInClockQuery`, so it gains the status query; while that query is loading or has failed
it shows today's `lock_in.rationale` (I1 — a payer's screen never changes; the cost: a non-payer whose status read fails sees today's
fee sentence). `rationale_unpaid` carries ⛔ eligibility sentence: `lock_in.rationale`'s *"You'll be eligible for claim cover once the
lock-in ends."* is pre-existing and kept there, but a NEW key does not repeat a promise the claim side does not enforce (F16).

| key | en | hi |
|---|---|---|
| `fee_later.card_title` | Membership fee | सदस्यता शुल्क |
| `fee_later.card_body` | You joined without paying the membership fee. You can pay it at any time. | आप सदस्यता शुल्क दिए बिना जुड़े हैं। आप इसे कभी भी दे सकते हैं। |
| `fee_later.card_cta` | Pay the fee | शुल्क का भुगतान करें |
| `fee_later.card_cta_hint` | Opens the payment screen for the membership fee. | सदस्यता शुल्क की भुगतान स्क्रीन खोलता है। |
| `finish_joining.card_title` | Finish joining | जुड़ना पूरा करें |
| `finish_joining.card_body` | You have not finished joining yet. Open the last step to finish. | आपने अभी जुड़ना पूरा नहीं किया है। जुड़ना पूरा करने के लिए अंतिम चरण खोलें। |
| `finish_joining.card_cta` | Open the last step | अंतिम चरण खोलें |
| `finish_joining.card_cta_hint` | Opens the last step of joining. | जुड़ने का अंतिम चरण खोलता है। |
| `lock_in.rationale_unpaid` | Your membership starts with a lock-in period. | आपकी सदस्यता एक लॉक-इन अवधि से शुरू होती है। |

*Alternative:* defer card (a) to a follow-up row and add a roster leg that go-live waits on it — cost: the ruled promise is false
until then.

**DL7 — Renewal while the fee is optional — the default (BigDev 2026-11-28: "5 yes").** `runRenewalLifecycleTick` (`packages/domain/src/member/renewal-scheduler.ts`) gains an INJECTED
`isFeeRequired(tx, client, pariwarId)` supplied by the job wrapper `apps/jobs/src/member-renewal-lifecycle.ts`, which reads the switch
with context `{ pariwarId }` under a named SAVEPOINT (the restoration-discipline pattern, F3) and memoises it per Pariwar per tick
(⛔ a per-member read — the precedent forbids it). `packages/domain/src/member` is not a barred root, but this keeps `feature-flags`
out of the domain package (it would be the first domain-internal importer). Fee optional (`enabled: false`, the default) ⇒ emit neither `member.grace_entered` nor
`grace_expired`, and send no renewal reminder (the reminders speak of a grace that will not come — an author's call the Panel was never
told: recorded in the author-commit and told in the Task 0.5 note); the `valid_through_reached` marker stays (a fact, not a
consequence). A read ERROR ⇒ skip that Pariwar's candidates' grace, expiry and reminders this tick, log, continue (I8). `enabled:
true` (the fee required) ⇒ today. Built and tested on SEEDED streams — it is unreachable in production (F12). ⚠ Not built, recorded (DL12): Q3 A (fee
re-required ⇒ grace for free members — a free member has no receipt, so is never a candidate), and the required-again compression (grace
counts from `valid_through`, so any member — payer, or a submitter who paid voluntarily and so has a `valid_through` — whose
`valid_through + 91` passed while the fee was optional is graced on the first tick after it is made required and lapsed on the next,
against Q3 A's *"the same 3-month grace"*). Requiring it is the Super Admin's act (`-525` P4), warned by the flag's description (DL1).

**DL8 — The claim's fee half, by the recorded fact (I2, I4).** Replace the read at the preview and the record with `readJoiningAct(db,
pariwarId, memberId)` → `{ kind: 'paid', receipt } | { kind: 'submitted', eventId, occurredAt } | null` — the LOWEST-`event_version`
event of either type with `from_state = 'pending-fee'` (today's `asc(eventVersion).limit(1)` rule, kept — F10, so two fee-required
`vyawastha_shulk_paid` events still resolve as today, I1); it fails closed ONLY when a `joining_submitted` and a `vyawastha_shulk_paid`
joining event both exist. `paid` ⇒ today's path unchanged (recorded / bank, 6.39a). `submitted` ⇒ the fee half compares
`istDateOf(occurredAt)` with the death date through `compareFeeCalendarDateWithDeathDate` and stores `fee_receipt_id = NULL`,
`fee_date_source = 'submitted'`, `joining_submitted_event_id = eventId`, the same `fee_outcome` vocabulary; the gate, its blocking set
and the reason CODE `fee_paid_after_death` are unchanged (its staff label and lines move — DL11); the family's words are O6's. The
persist re-asserts the joining act under its existing lock (the receipt re-assert's twin). The preview already carries
`fee_date_source` (which gains `'submitted'`, DL9) — ⛔ a second "judged by" field; it gains only `submitted_on` (nullable) — a
contracts change to a `.strict()` response, so its fixtures move (AC 13 (iii)); the admin control enables recording when
`fee_date_source === 'submitted'` and shows DL11's console words. The 6.39a bank-date path never applies to a `submitted` check (DL10).
- **O3 — RULED `-525` P1 A.** A member who joined by PAYMENT while the fee was required keeps the fee rule they joined under, also if
  the fee is later made optional again — the narrowing of R4's *"EVERY member"* is the Panel's own. The wide reading and its recorded
  "fee optional from / to" fact are ⛔ built.
- **O5 — RULED `-525` P2 A.** A Submit-joiner stays judged by the day of Submit once the fee is made required again — the build
  (the recorded fact; the claim code cannot read the switch — I2).
- **O6 — RULED `-525` P3 A.** The family hears `-473` Q3 B's general reason, *"the person was not a member of the Trust when they
  died"* — ⛔ new family words.

**DL9 — Migration `0220` (number re-checked at Task 0.1),** hand-written (never `db:generate`), header with rulings / story / DLs and a
"Hand-supplements" list, `--> statement-breakpoint` separators, the journal entry by hand ([[project_live_db_test_gotchas]] — never regen
an applied migration):
1. `ALTER COLUMN fee_receipt_id DROP NOT NULL` (the FK stays; MATCH SIMPLE skips NULL).
2. `ADD COLUMN joining_submitted_event_id uuid` (nullable; ⛔ FK to `events_log` — the stream is append-only and an FK couples every
   check insert and erasure to it; the persist re-asserts it under the lock instead; traced at the pin: no erasure path deletes or
   updates `events_log` rows).
3. DROP + re-ADD `claim_membership_checks_fee_date_source_check` as `IN ('recorded','bank','submitted')`.
4. ADD `…_fee_submitted_coherence_check`: `(fee_date_source = 'submitted') = (fee_receipt_id IS NULL)` AND
   `(fee_date_source = 'submitted') = (joining_submitted_event_id IS NOT NULL)` AND `(fee_date_source <> 'submitted' OR fee_bank_date_id IS
   NULL)`. Every existing row (`recorded` / `bank`, receipt present, new column NULL) satisfies it; a defaulted `'recorded'` row with no
   receipt is REFUSED — which closes 6.39a's G14 (a) (the DEFAULT would be false for a submitted check).
5. `CREATE OR REPLACE FUNCTION claim_membership_checks_reject_mutation()` copied from **`0219`'s body** with ONE line added for
   `joining_submitted_event_id` (TR2; 6.39a's TR13 / `-510` C3); the GRANT is unchanged (the new column is not updatable).
`MEMBERSHIP_CHECK_FEE_DATE_SOURCES` gains `'submitted'` (domain + contracts mirror); Drizzle `feeReceiptId` loses `.notNull()`; the new
column is declared.

**DL10 — 6.39a's finance surfaces.** A `submitted` check never enters the finance officer's list — the list's `.innerJoin` on
`fee_receipt_id` already drops it (F11); ⛔ a new filter: AC 9's leg PROVES the absence, and a comment at the join names it as
load-bearing. The bank-date writer refuses one with the EXISTING `no_fee_receipt` (its approved line is about the joining fee — true:
there is none to look up), before its `feeReceiptId` cast (F11). Deferred item "`no_fee_receipt` does ⛔ reload the list" — its trigger
fires: add `'fee_bank_date.no_fee_receipt'` (the set holds wire codes) to `FEE_BANK_DATE_RELOAD_CODES` (`apps/admin/src/api/hooks.ts`;
one entry + its leg — ⛔ test pins the set today). Deferred item "the writer's error vocabulary has drifted" — its trigger fires: record the disposition "seen at
3.17; reuse kept; ⛔ reason minted" with a dated line ([[feedback_closure_language_precision]]). *Alternative:* mint a reason
`not_judged_by_fee` — cost: a contracts + domain + admin-copy lockstep for a path the list never shows.

**DL11 — Staff words** (the author's — each approved word for word by `-472` DL12, `-474` item 3, `-476`, `-505` item 4 (the identity
label), `-510`, `-512`, `-513`, or Story 6.38's copy under `-423` / `-424` (the helpline line); the author-commit amends each one it
changes BY NAME, Task 0.4), English admin copy, each true whether the fee is optional or required:
1. **Helpline** `helpline.intake.refused.not_paid` (`apps/admin/src/modules/helpline-claims/i18n-en.ts`), the whole entry → *"This
   person gave their details but never finished joining. A claim cannot be filed. Read back to the caller the member ID or mobile
   number you searched with, to check it."* (⛔ "pay or press Submit": a payer with steps outstanding also stays `pending-fee`, and no
   button in the app is labelled "Submit".)
2. **Identity-check label** `'pending-fee'` (`apps/admin/src/modules/identity-checks/i18n-en.ts`, today *"Fee not paid yet"*) →
   *"Identity checked, joining not finished"* — distinct from `'pending-kyc'`'s *"Has not finished joining"*.
3. **The membership-check console** (`apps/admin/src/modules/claim-verification/i18n-en.ts`, `membershipCheck`;
   `MembershipCheckControl.tsx`), for a check with `fee_date_source = 'submitted'` (preview or stored):
   - `feeHeading` ("Joining fee and date of death") → a new `submitHeading`: *"Joining and date of death"*;
   - `feePaidOn` ("Joining fee paid on") → a new `submitPressedOn`: *"Submit pressed on"*;
   - the `feeOutcome` lines → new `submitOutcome` lines: *"Submit before the death"* / *"Submit on the day of death"* / *"Submit after
     the death"*;
   - `noFeeReceipt` (shown today whenever `!preview.fee_receipt_found`) is NOT shown, and neither after-death note (`feeAfterDeathNote`,
     `feeAfterDeathNoteRecorded` — the latter sends staff to a finance officer whose list never shows these checks, DL10); instead a
     blocking outcome shows *"No drive can open for this claim. Record the check, then deny the claim with the reason "{label}"."*
     (⛔ finance-officer step), `{label}` being item 4's;
   - the `intro` (all checks) → *"Before any drive opens, check that the member joined (paid the joining fee, or pressed Submit) before
     the date of death — and, if nobody has checked the identity the member typed in, that the person who died is the member. If you
     cannot confirm it yet, the claim waits. It is not refused."*;
   - `needsCertificate` and `refused.certificate_not_accepted` (all checks; today *"… compares its date of death with the joining
     fee."*) → *"Accept the death certificate first. The membership check compares its date of death with the day the member joined."*
4. **The deny-reason label** `fee_paid_after_death` (`claim-verification/i18n-en.ts`: *"Fee paid after the death"*, which `-476` kept)
   → *"Fee paid, or Submit pressed, after the death"*; every console line that QUOTES the label moves with it (the gate lines below
   and the notes above). The reason CODE is unchanged.
5. **The gate lines** — admin `approveBlocked` / `finalVoteGate` / `r9Gate` `.fee_after_death` and the API's
   `MEMBERSHIP_CHECK_REQUIRED_MESSAGES.fee_after_death` (`apps/api/src/modules/claims/membership-check-required-message.ts`; closure
   surfaces show it as written): the opening sentence *"The joining fee was not paid before the date of death on the certificate."*
   → *"The membership check found the member had not joined (paid the joining fee, or pressed Submit) before the date of death on the
   certificate."*; the rest of each line unchanged except the quoted label (item 4).
6. **The deny-guard line** — admin `feePaidAfterDeathNotShown`, the API's `FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE` and the domain
   error's detail (all three, per `-476`) → *"This reason can be used only when the membership check found the fee was not paid before
   the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death."*
⛔ Member-, family- or nominee-facing words change except DL5 / DL6's new keys.

*Amendment, 2026-11-28 / 29 (code review of Story 3.17 — decisions D2 and D3; BigDev: "go ahead with your picks", then "Identity step done,
joining not finished"; DL11's items above and `-524` item 9 are left as written):* BigDev amended DL11's two staff labels BY NAME — BOTH now
read **"Identity step done, joining not finished"**. (1) The identity-check `pending-fee` label of item 2
(`apps/admin/src/modules/identity-checks/i18n-en.ts`) — *"Identity checked, joining not finished"* — because a typed-in, never-checked
member (`member.kyc_manual_fallback`) can reach `pending-fee`, so the old label asserted an identity check that may not exist; "step done"
says the signup step is over, not that anyone verified the identity. (2) The marketplace offer-eligibility status `pending-fee`
(`apps/admin/src/modules/marketplace/i18n-en.ts`) — *"Waiting for the joining fee"*, never on DL11's list and false while the fee is
optional. (An interim pick, "Joining not finished", collided with `pending-kyc`'s "Has not finished joining" — DL11 item 2 requires them
distinct — and was replaced under D3; a test now holds the state labels distinct.) `-524` item 9's wording of the identity-check label is
superseded for those two labels by this annotation (the decision entry is not edited; whether the change wants a new author-commit entry
is BigDev's call — OPEN). *(2026-11-29, later: ANSWERED — BigDev directed it and it is recorded as [`-529`](../../.decision-log.md#decision-2026-11-29-529), committed alone at `56969c33` — AFTER the code (`a99cd834`), so AC 14's "governance before code" order was not kept for this amendment; the entry says so.)* Staff-only words: no member-, family- or nominee-facing word changes. AC 13 (iv)'s named list of pinning tests is
read as extended with `apps/admin/tests/marketplace-derive.test.ts` — an extension BigDev's picks imply (it pins the marketplace label and
moved only because the label did; `identity-checks.test.tsx` was already named), recorded here, not a separate ruling. The code and its
pins moved in the code-review patches (R41, D3); this paragraph is the record of the amendment, not the proof that the code carries it.

**DL12 — Records and the roster** (governance FIRST — [[feedback_governance_commits_precede_implementation]]): the author-commit (Task 0.4);
dated lines on PRD FR-1 / FR-1A / FR-8 (15 days, `-525` P5 A), architecture §1.14's state table (`pending-fee` also exits on `member.joining_submitted` while the fee
is optional — the default), the epics 3.17 block (its heading's "Built Off" / "Stays Off" → optional from the start) and the epics 13.9
block (*"if Story 3.17's switch is on, continues without paying"* → "while the fee is optional" — the switch's meaning is now inverted), and the sprint-status row comment (Panel ruled; F4 A widens "for a member with no receipt" to every member
who joined by Submit; "(15 days)" → the length is the Pariwar's clause, O2); deferred-work:
- DL10's two dispositions; a dated line on the Niyamavali-condition item (its trigger fired by `-522` F5 B — the Board follows); a dated
  line on the counsel item (4): this row is built, and go-live does NOT wait on counsel's answer (BigDev 2026-11-28, "2 B") — the
  question stays open, recorded un-answered;
- NEW: the dev seed's 30 days vs the ruled 15 (`-525` P5 A; owner BigDev; trigger the next change to the lock-in seed — BigDev
  "3 A"); P4's readings R1–R3 told to the Panel in its next note (owner BigDev); grace when the fee is made required — Q3 A's missing
  mechanism for free members AND the one-tick compression for every member with a `valid_through` (DL7; owner a new row or `3-14`,
  BigDev's; trigger before the Super Admin makes the fee required in a Pariwar); the member words that turn false once `3-14` lands (F13: the renewal
  widget's lapsed line, the two withdrawal lines, the presenter's "never onboarded"; trigger row `3-14`); the pre-existing gap, where the fee is
  required, that a `pending-fee` member who leaves the wizard cannot return (F7; owner BigDev); F16 (the claim side does not check the lock-in; an
  observation told in the Task 0.5 note, item 4 — its own Panel question owed, owner BigDev).

The roster gains a row "Row `3-17` go-live with the fee optional" with the recipe to make the fee required in a Pariwar on the
Super Admin's act (a Pariwar-scoped `joining_fee_required` version at `full`; ⛔ a global version — DL1 (c)) and legs: (a) counsel's
footing answer — ⛔ a condition (BigDev "2 B"), its status recorded un-answered at go-live; (b) MET by `-525` P4 (the Super Admin);
(c) the device pass (AC 12); (d) every real Pariwar's lock-in clause provisioned at 15 days (`-525` P5 A); (e) MET by `-525` (P1 A,
P2 A, P3 A — each the built reading); (f) MET by `-525` P6 A (attested). ⛔ Status value of any other row changes.

**DL13 — Proof.** Live-DB specs for every optional (default) path and the fee-required path on a FRESH container
([[project_known_livedb_test_failures]]); fee-required legs re-run with their assertions unchanged (AC 13 (vii)); the race legs (AC 5) use two connections and a deterministic barrier that holds the second transaction between its state
read and its append — firing two requests at once proves nothing; flag specs seed the version row BEFORE the first read in that
process (TR13); mobile unit tests for the payment step (⛔ render test exists — F6) and the Home cards, with a locale-distinct mock `t`
AND one leg per new key resolving the real `t()` in both locales (the `*-copy-resolves.test.ts` pattern —
[[feedback_stub_must_call_not_transcribe]]); an Android emulator pass (the default, and the fee required via a seeded per-Pariwar flag version; TalkBack on
for the new buttons; TTS-off capture) — or recorded un-attested in BigDev's words ([[feedback_record_unattested_no_backfill]]).

## Acceptance Criteria

1. **The switch exists, off by default — the fee optional.** `joining_fee_required` is in `FLAG_DEFAULTS` with `state: 'off'`, `fallbackDefault: false`, an owner
   and a dead-by date; `governance_boundary.yaml` has its `allow` entry (kind `member_flow`, the rationale of DL1 including all three
   enablement rules, `adr` citing `-515`, `-522` and the author-commit) and `count: 7`; the `governance-boundary` gate, `registry.test.ts`
   and `capability-bar.test.ts` pass; the admin flags page lists it with its description (the grace warning); the admission is attested (`-525` P6 A). A Pariwar
   Admin's flip of this key is refused 403 `feature_flag.super_admin_only` and writes no version; a Super Admin's succeeds; a Pariwar
   Admin's flip of any other key is unchanged (each a route leg).
2. **Fee required is today.** With a Pariwar-scoped `joining_fee_required` version at `full` for the Pariwar: the confirm emits `member.vyawastha_shulk_paid`
   + `member.lock_in_entered` exactly as at `891f5529`; Submit answers 409 `vyawastha_shulk.fee_required` and writes nothing; the payment
   step shows today's screen; the renewal tick emits today's events; the membership check judges by the fee date. Every pre-existing test
   of these paths passes with only the edits AC 13 allows.
3. **Submit without paying (the default — no version row, or an `off` / `rolled_back` one).** For a `pending-fee` member whose four other gate conditions hold, Submit emits `member.joining_submitted`
   then `member.lock_in_entered` (the same `lock_in_days_at_join` and `lock_in_policy_version` a payer would get), sets
   `members.lock_in_days_at_join`, projects `lock-in`, audits `member_vyawastha_shulk.submitted`, and stores no receipt. An unmet
   condition returns `outstanding` and the member stays `pending-fee`; an unprovisioned clause returns 503 `lock_in.policy_unavailable`;
   a terminal member 409; a member already in lock-in or past 200 with nothing emitted; a switch read that throws 503
   `vyawastha_shulk.fee_switch_unavailable` (and nothing written); no session 401; a body with any key 400. The audit row is written
   only after the commit (a leg that fails the commit finds no audit row). `GET /status` carries `feeOptional` (`true` by default and
   on a thrown read; `false` where the fee is required).
4. **A payer's Confirm while the fee is optional** for a `pending-fee` member emits `member.joining_submitted` (not the joining `vyawastha_shulk_paid`)
   then `member.lock_in_entered`, and stores the receipt as today; if the switch read errors, it emits today's events. A Confirm from
   `LOCK_IN_OR_PAST` stores the receipt and emits nothing, fee optional or required.
5. **One joining event.** A Submit and a Confirm (and two Submits, and two fee-required Confirms) for one member, the second held by a
   barrier between its state read and its append while the first commits, leave exactly ONE event out of `pending-fee`, ONE
   `member.lock_in_entered`, and no 500. A raw-seeded stream with a `joining_submitted` AND a joining `vyawastha_shulk_paid` makes
   `readJoiningAct` fail closed (the check cannot be recorded); a raw-seeded stream with two joining `vyawastha_shulk_paid` events
   resolves to the lower version, as today.
6. **The event is a first-class member event:** reducer arm + `transitions` row; `MEMBER_EVENT_TYPES` and `packages/events` registry (26);
   payload schema strict; `state.test.ts` totality, `door-input-fence`, `module-registry-coverage`, `replay-state` and the
   `member-state-invariant` gate pass.
7. **The claim's fee half by Submit.** For a deceased member whose joining event is `member.joining_submitted`: the preview reports
   `fee_date_source: 'submitted'`, `submitted_on`, and the outcome; Submit's IST day before the death day ⇒ `before_death` (no block);
   the same day ⇒ `same_day` (blocks); later ⇒ `after_death` (blocks). Recording stores `fee_receipt_id` NULL, `fee_date_source
   'submitted'`, `joining_submitted_event_id`. A receipt paid after Submit — before or after the death — changes none of it (F4 A). The
   console shows DL11 item 3's words for it and none of the fee-date notes. As ruled (`-525` P1 A, P2 A): the switch's state at the
   time of the check changes none of it, and a member who joined by payment is judged by the fee date — every 6.39 / 6.39a leg passes
   unchanged.
8. **The table.** Migration `0220` applies on a fresh container and on the current schema; the new CHECKs refuse (each by a direct INSERT
   leg): a `submitted` row with a receipt, a `submitted` row without an event id, a `recorded` / `bank` row without a receipt, a
   `submitted` row with a bank-date id; the catalog pin finds `joining_submitted_event_id` in the guard and the guard still names every
   `0219` column (a leg that drops one line from the function goes RED); the CHECK-vocabulary leg equals the TS constant both ways.
9. **Finance surfaces.** A `submitted` check is absent from the finance officer's list (a leg proves it through the existing join);
   the bank-date writer refuses it `fee_bank_date.no_fee_receipt`; that code reloads the list (deferred item closed by a dated line).
10. **Renewal (seeded streams).** With the fee optional in the Pariwar (the default): an `active` candidate past `valid_through` gets the marker but no
    `grace_entered` and no reminder; an `active-in-grace` candidate past +91 days gets no `grace_expired`. A switch read error skips that
    Pariwar's candidates and the next Pariwar's are processed. The switch is read once per Pariwar per tick. Fee required: today's events. A
    Pariwar where the fee is required does not change a candidate of another Pariwar.
11. **Member surfaces.** Payment step, fee optional (the default): shows `payment.intro_optional` and "Continue without paying"; pressing it enters the app home on
    `lockInEntered`, shows today's outstanding list on `outstanding`, and `payment.skip_unavailable` on 409; with an intent 503 (the
    `loadFailed` view) and while the intent is loading, the button still shows and works; a status read failure shows the button too (Submit's 409 hides it where the fee is required);
    where the fee is required, today's screen exactly.
    Home: a member in lock-in-or-past with `paid: false` sees the fee card, mounted after the lock-in widget, which opens
    `(fee)/joining-fee` outside the wizard; paying there stores a receipt, and the card disappears and the widget's line changes without
    a restart. With `feeOptional: true`, a member not yet in lock-in sees the finish-joining card, which opens the payment step; where
    the fee is required, it never shows. The lock-in widget shows `lock_in.rationale_unpaid` when the status says `paid: false`, and today's
    `lock_in.rationale` otherwise, including while its status read is loading or has failed. Every new key exists in en and hi (parity gate) and resolves through the real `t()` in both, BigDev's Hindi review
    recorded, and no new copy contains a word the microcopy gate fails.
    *Annotation, 2026-11-29 (code review of Story 3.17, R2 / R10 / R40; BigDev approved the new Hindi words "as they stand"; the criterion
    above is left as written):* "where the fee is required, today's screen exactly" holds for what the member can DO — the same Pay /
    UTR / Confirm, no Skip — and no longer word for word. Six member-visible differences, each recorded: (1) the intro line is EMPTY — and "Continue without paying" is NOT SHOWN, in any of the three views (AC 11's "while the intent is loading, the button still shows" holds once the status is read) — until
    `GET /status` has been read (R10: showing `payment.intro` first and swapping to `payment.intro_optional` was worse; with no request timeout,
    W15, a hung status read leaves the intro blank — the Pay / UTR / Confirm block still works); (2) `payment.go_back_hint` is reworded
    (R40) and is shared with the fee-required Confirm's outstanding list; (3) the SKIP path has its own two retry lines (R2:
    `payment.skip_error_generic`, `payment.skip_policy_unavailable`) — DL5's "503s → today's retry lines" is superseded for Skip, because
    today's lines say "Your payment is saved" / "couldn't complete your payment", false for a member who paid nothing. The payer's Confirm
    keeps today's lines; (4) going home after a join waits up to ~2 s for Home's two refetches (R6, `invalidateJoiningReads`) where the baseline replaced Home at once — about 30 ms on a good link (the refetches settle first), the cap only on a slow one; (5) Confirm's busy state is a labelled spinner with `accessibilityState.busy` (TalkBack says "busy"); (6) the load-failed and loading views now sit in the same ScrollView as the ready view, under a full-screen themed wrapper (R7). DL5's "When `false`: today's screen exactly" (line ~378) is read the same way.
12. **Device pass** on the Android emulator (the default, and the fee required by a seeded per-Pariwar version): the payment step's two
    paths, both Home cards and the out-of-wizard payment screen; TalkBack reads each new button's label and hint; the fee required shows
    today's screen. Recorded per
    screen; or recorded un-attested in BigDev's words.
13. **Allowed edits to existing tests — exactly these kinds:** (i) the two event-count pins 25 → 26; (ii) the flag count / allowlist
    fixtures that enumerate keys; (iii) contracts and admin fixtures of the `.strict()` responses that gain fields (status `feeOptional`;
    preview `submitted_on`); (iv) tests pinning the staff strings DL11 changes — `apps/admin/tests/helpline-claim-page.test.tsx`,
    `identity-checks.test.tsx`, `membership-check.test.tsx` (including its DL12 object), `later-approval-warnings.test.tsx`,
    `cycle-freeze-page.test.tsx` (hard-codes the gate line and the reason option's name), `fee-bank-dates.test.tsx` (the two
    after-death notes, which quote the label), and
    `apps/api/tests/integration/claims/membership-check-required-routes.spec.ts`; (v) the fee-date-source vocabulary legs (two values →
    three), and fixtures typed on the shapes that widen — `RecordMembershipCheckInput` / `RecordMembershipCheckResult.feeReceiptId`
    (nullable), the `admin_claim.membership_checked` audit context's `fee_receipt_id`, the finance list's `feeDateSource`; (vi) the two
    mobile source pins on `payment.tsx` (F6) — `assisted-step-render.test.ts`'s `referenceCode` pin EXTENDED to the extracted component
    (not weakened), and `wa-signup-step-render.test.ts` only if `LockInGateStep` moves (DL5 keeps it); (vii) existing specs and tests
    that join a member through the confirm, or exercise renewal grace or reminders, seed a Pariwar-scoped `joining_fee_required` version
    at `full` (or its in-memory equivalent) so they keep testing the fee-required path, their assertions unchanged (BigDev 2026-11-28,
    "3 A"; Task 0.1 lists them). Any other edit is a finding.
14. **Governance before code:** the author-commit (DL answers; O1–O6 dispositions; DL11's lines amended by name against `-472` DL12,
    `-474` item 3, `-476`, `-505` item 4, `-510`, `-512`, `-513` and Story 6.38's helpline line; the author's calls outside the §0 split named — DL6, DL7's reminders, DL11; DL2's
    permanent fallback; a dated correction line on told line 1; `-482` item 5's default superseded by name; `-522` Consequence 1
    superseded for go-live, counsel recorded un-answered) is committed ALONE before any code commit; the Task 0.5 note is
    written and committed alone; the records of DL12 land on this branch; the Policy-meaning note above is amended to BigDev's answers
    if they differ.
15. **Verification:** `ci:local` green on a fresh container (every job), OpenAPI re-emitted and deterministic, the `apps/api` unit suite
    (source fence) run after the event and rule edits.

## Tasks / Subtasks

- [x] **Task 0 — Preflight and governance (AC 14)**
  - [x] 0.1 `git fetch origin`; `git worktree list`; `git for-each-ref refs/heads refs/remotes` and each `.claude/worktrees/*`: re-read
        NUMBERS (next migration, next decision id, event count, flag count, ledger letter) and every branch touching
        `vyawastha-shulk/`, `claim_membership_checks`, `renewal-scheduler`, `payment.tsx`, `feature-flags/registry.ts` (rows `3-16`,
        `3-14`, `13-9`, `13-5`, `13-4` especially). If `origin/main` moved, rebase and re-derive F1–F16 by function; record what moved.
        Confirm: what the reducer does on replay with a SECOND joining event (I3); that `/(signup)/payment` opens standalone from Home
        and its back button lands on Home (DL6 (b)); that `loadGlobalActorGrants` is importable from the feature-flags routes (DL1);
        that no global version row exists for any flag that would cover the new key (DL1
        (c)). (Already traced at the pin: the stream-version unique index exists and catches only concurrently-uncommitted appends —
        F5; no erasure path deletes or updates `events_log` rows — DL9 (2) holds; the data export's `eventType` is `z.string()` —
        [[project_data_export_sections_strict_parsed]] does not bite.) List every spec and test that joins a member through the
        confirm or exercises renewal grace or reminders — each gets AC 13 (vii)'s seed; the list goes in the Debug Log.
  - [x] 0.2 Put DL1–DL13 and O1–O6 to BigDev (one message, recommendation first, each with its alternative and cost); record the answers
        verbatim under Debug Log References.
  - [x] 0.3 Amend this story to the answers — every site that states a changed decision, its old name and its old wording grepped across
        the whole file ([[feedback_story_validate_footguns]] #71 (a)); the Policy-meaning sentence, the ACs and these Tasks included.
  - [x] 0.4 Write the author-commit decision entry and commit it ALONE ([[feedback_governance_commits_precede_implementation]]): the
        answers; O1's reading (if A, the admission recorded un-attested-pending, the `-069` shape); O2's disposition (the Panel's, told
        in the note; the deferred item); O3–O6's built readings, each marked PROPOSED pending the note; DL11's lines amended by name
        (`-472` DL12, `-474` item 3, `-476`, `-505` item 4, `-510`, `-512`, `-513`, Story 6.38's helpline line); the
        author's calls outside the §0 split named (DL6, DL7's reminders, DL11); DL2's permanent read-error fallback; a dated correction
        line on told line 1; `-482` item 5's default ("fee required") superseded by name — the fee optional from the start; `-522`
        Consequence 1 superseded for go-live (counsel's question open, recorded un-answered).
  - [x] 0.5 Write ONE note from the template, alone, §0 first, carrying the Panel's items as BigDev answered them — on the recommended
        readings: O3 (R4's "EVERY" vs the built reading, each with its cost), O5, O6, O2 (the conflict), O4 (the fee optional from the start — information,
        object-if-you-disagree; making it required again, and optional again, are the Panel's; per Pariwar) and O1 (under Reading A after the fact; under B before Task 1 lands); as information: DL7's reminders stop while the fee is optional, F16
        (the claim side does not check the lock-in), and that go-live does not wait on counsel. Commit it alone, NOT sent ([[feedback_shown_to_panel_means_sent]]). The build
        continues; go-live waits on its ruling (roster leg (e)).
- [x] **Task 1 — The switch (AC 1)**: `FLAG_DEFAULTS` entry (its description with the grace warning); `governance_boundary.yaml`
      entry + `count: 7` in the SAME commit; registry and capability-bar tests; gate run; `FlagDefault.flipAuthority` and the flip
      route's Super Admin-only preHandler with its three route legs (DL1 (a) / (b)).
- [x] **Task 2 — The event (AC 6)**: payload schema + `MEMBER_EVENT_TYPES` + `MEMBER_EVENT_PAYLOAD_SCHEMAS`; `packages/events` registry;
      reducer arm + `transitions` row; count pins; run `member-state-invariant`, `door-input-fence`, `state.test.ts`, the `apps/api`
      unit suite.
- [x] **Task 3 — The API (AC 2–5)**
  - [x] 3.1 Extract `enterLockIn({ tx, client }, { joiningEvent })` from the confirm's tx-2, with the advisory lock and the unbounded
        re-read inside it (DL3); prove the fee-required output identical (the existing confirm specs, with only AC 13 (vii)'s seed).
  - [x] 3.2 The switch seam (copy `termination-block-seam.ts`'s shape: `deps.serviceDb`, context `{ pariwarId }`, read BEFORE the scope
        transaction — TR14) and the confirm's optional branch for `pending-fee` (DL2 (ii)).
  - [x] 3.3 The Submit route, contract, api-client method (shaped like `vyawasthaShulkIntent`), the SAVEPOINT backstop, the audit after
        `closeScopeTx` (DL3); `'member_vyawastha_shulk.submitted'` in the audit-action union (`apps/api/src/audit/audit-sink.ts`);
        `registry.registerPath` for `/submit` in `emit-openapi.ts`.
  - [x] 3.4 `GET /status` gains `feeOptional` only; re-emit OpenAPI.
  - [x] 3.5 Live-DB specs: AC 2 (fee required), AC 3 (every arm), AC 4, AC 5 (two connections and a barrier; the raw seeds of both shapes).
- [x] **Task 4 — The table (AC 8)**: migration `0220` per DL9 (guard from `0219`'s body — diff the two function bodies and show only one
      added line); journal entry; Drizzle schema + constant + contracts mirror; extend both policy-regression specs (new CHECK legs, the
      catalog pin, a drop-one-line mutation run RED then reverted).
- [x] **Task 5 — The claim's fee half (AC 7, 9)**
  - [x] 5.1 `readJoiningAct` in `membership-check-read.ts` (both types; the lowest version wins; one of EACH ⇒ fail closed); keep
        `readJoiningFeeReceipt` for the `paid` arm.
  - [x] 5.2 Preview + record + persist (re-assert under the lock) for `submitted`; the nullable `feeReceiptId` types and the audit
        context (F11); contracts preview `submitted_on`; admin control enables on `fee_date_source === 'submitted'`.
  - [x] 5.3 The finance-list absence leg (the existing join) and a comment at the join; writer refusal; `'fee_bank_date.no_fee_receipt'`
        in `FEE_BANK_DATE_RELOAD_CODES`; the two deferred-item dated lines.
  - [x] 5.4 Specs: before / same / after; a payment after Submit (before and after the death) changes nothing; the fee made required
        before the check changes nothing (built behaviour pending O5); every 6.39 / 6.39a spec unchanged.
- [x] **Task 6 — Renewal (AC 10)**: the injected `isFeeRequired` in `runRenewalLifecycleTick`, supplied by `apps/jobs` (SAVEPOINT; once
      per Pariwar per tick; error ⇒ skip that Pariwar); seeded-stream tests in `apps/jobs/tests/member-renewal-lifecycle.test.ts` and the
      domain suite, including two Pariwars.
- [x] **Task 7 — Mobile (AC 11)**: payment step optional branch (status read; the skip button in all three views); extracted payment body
      (`LockInGateStep` stays in `payment.tsx`); the `(fee)` group (`joining-fee.tsx`, `_layout.tsx`, root `Stack.Screen`); both Home
      cards at the named spot; the lock-in widget's status query and rationale variant; invalidation on payment; en + hi keys (BigDev's
      Hindi review recorded); unit tests for the payment step's optional / required / 409 / outstanding / status-failure / intent-503 arms and each
      card's show / hide (locale-distinct mock `t`, footgun #71 (d)) plus a real-`t()` leg per new key in both locales.
- [x] **Task 8 — Staff words (DL11)**: the six items — helpline, identity-check label, console (submitted variant + intro), deny-reason
      label and every line quoting it, the gate lines (admin ×3 + API), the deny-guard line (admin + API + domain detail); their tests
      (AC 13 (iv)).
- [x] **Task 9 — Records (DL12)**: PRD, architecture, epics dated lines; deferred-work items and dispositions; the roster row; sprint-status
      row comment + one ledger entry at completion.
- [x] **Task 10 — Verification (AC 12, 15)**: `ci:local` on a fresh container; OpenAPI determinism; the device pass; File List and
      Completion Notes; flip the row to `review`.

### Review Findings

**2026-11-28 — full code review (`bmad-code-review`, BigDev: "chunk all 5 in parallel"), baseline `891f5529` (= `main`), HEAD `3ff898a1`**
(`story/3-17-joining-and-renewal-fee-optional-switch`, its own worktree). The code diff — 78 files, about 5,740 lines — was cut into FIVE chunks
(A `packages/domain` + `governance_boundary.yaml` + `friction-budget.md` + the roster; B `packages/events` / `contracts` / `i18n` / `api-client`; C
`apps/api` + `openapi`; D `apps/jobs` + `apps/admin`; E `apps/mobile`) and each chunk went to all three layers at once — 15 read-only reviewers in ONE
parallel launch: Blind Hunter (the chunk diff only), Edge Case Hunter (the diff + the repo), Acceptance Auditor (the diff + this story v1.8 + the decision
log + the AI-6-5 checklist). **No layer failed or came back empty.** 192 raw findings (108 Blind, 44 Edge, 40 Auditor) → **103 distinct issues**
after de-duplication; severity below is MINE (the layers' own ratings were discarded). **2 decision-needed, 39 patch, 9 defer, 53 dismissed** — then D1 and D2 were RESOLVED by BigDev (below), which leaves **0 decision-needed, 41 patch, 10 defer, 53 dismissed** — and, from the patch pass, one more deferral (W11, found by the records agent while applying R8), so **11 defer** — and, after rounds 2–4 and the device re-pass, **52 patch (R1–R52) and 23 defer (W1–W23)**. No HIGH
survived: nothing found is intolerable, and no layer found an acceptance-criterion violation in the code itself — what was found is wrong words on
one screen, a missing mutual exclusion in the UI, two unscoped cache keys, an operator recipe that overstates what a staged flip does, and a large
body of proof that cannot fail. §0 (the Panel-routing gate, applied FIRST): **nothing goes to the trustees.** D1 and D2 are BigDev's own (a screen's
navigation; staff-only labels BigDev approved by name) — neither changes what the Trust discloses about a person or owes one. One item to WATCH for the
Panel later: W2 (what a member already in grace becomes when the fee is optional again) is a "what the Trust owes a member" question — unreachable
today, recorded for when row `3-14` lands. `-527`'s joining wait is ratified and NOT built (roster Row 60 / row `6-39b`) — disclosed, tracked, not a
finding. This review changed no production code, test or migration; it edited this section and `deferred-work.md` only. Not committed. *(SUPERSEDED the same day: BigDev then chose "apply every patch", so the patches R1–R52 changed code, tests, translations and records — below.)*

**How much to trust this.** Line numbers are those the layers cited at HEAD `3ff898a1` — re-locate by function (this story's own rule). I READ THE CODE
MYSELF for these claims, and they held: R1 / R10 / R11 / R12 / R13 (the whole of `payment.tsx` and `FeePaymentBody.tsx`), R2 (the strings, both locales),
R3 (`session-context.tsx` — four paths, none clears the new key), R6 (the `await Promise.all`), R7 (three views, one ScrollView), R5 / R18 (the scheduler's
reader call before any state check, the COMMIT-of-an-aborted-tx path) and R17 (`onError` runs before `memo.set`; `ROLLBACK TO` sits outside any guard),
R4 / R9 / R20 (greps: no test renders `submitted`, none passes a mismatching token to `recordMembershipCheck`, none calls the cron wrapper), R8 (the
recipe text, the evaluator's `contextValuesFor`, the seam's `{ pariwarId }`). The rest I took from the layers' own traces — the Edge Case Hunters and
Auditors read the real files and said so — and marked by what they are: test-strength findings are "this assertion cannot fail", which the layer
established by reading the test, not by running a mutant. Nothing was RUN: every layer was read-only, as agreed. **Claims I checked and found FALSE
(dismissed):** `0220`'s `CREATE OR REPLACE FUNCTION` does NOT drop attributes — `0219`'s header is the same two lines (no `SECURITY DEFINER`, no
`search_path`); the failed-COMMIT double close in `submit` is safe — `closeScopeTx` is idempotent (`apps/api/src/types.ts:39`: "a second close is a no-op");
`emitAuthAudit` is a synchronous sink call, so "an audit that throws after COMMIT" does not exist; `dead_by` is stored but never enforced at read time,
so the fixtures' `2027-12-31` is not a time bomb; the global flip route having no per-key rule is DL1 (c)'s own words — *"Rule (c) stays rationale +
process (the global flip is already `super_admin`-only)"* — a recorded choice, not an oversight; no non-test code is keyed on
`member.vyawastha_shulk_paid` except the emitters, so "consumers silently skip a payer" has no consumer to skip; `/submit`'s validate-before-auth order
and its 409 for a missing member are `/confirm`'s own. **One process note:** one Edge Case Hunter ran `git fetch origin` once (the read-only rule said
not to); it only updates remote-tracking refs — after all 15 finished the tree was clean, the branch unmoved, `main` and `origin/main` both `891f5529`.

**AI-6-5 checklist families the diff touches** (the Auditors' verdicts, with my adjustments): 1 state-machine totality — covered-by-test
(`state.test.ts` "Story 3.17 — member.joining_submitted", three legs). 2 concurrency / idempotency — covered-by-test server-side (three barrier legs
on `pg_locks`, the lock-removed mutant RED); **client side NOT covered: R1**; the `MemberStreamConcurrencyError` backstop has no leg (R31). 3 tenant and
actor — covered (the Super Admin-only flip has its legs; Submit takes no client ids). 4 event payload — covered-by-construction; the strict schema is
unpinned (R22). 5 DB-level backstops — covered-by-test (six new legs, the catalog pin, the vocabulary leg); one leg changes three columns (R23). 6
projection — covered-by-construction. 8 audit-after-mutation — covered; the leg that proves "after COMMIT" can pass for the wrong reason (R28); one write
audit omits the event id (R33). 9 deliberate-vs-oversight — covered (the no-FK-to-`events_log` choice and the load-bearing inner join are documented).
10 closure honesty — **gaps: R38, R39** (records that lag the device pass; a "MET" with no leg). 11 policy meaning — the Policy-meaning sentence is
stated; **the skip-path error words are false (R2)**; D2's staff labels; `-527`'s joining wait is disclosed-and-unbuilt. 12 cross-member ownership —
covered for the API; **REAL GAP on the client: R3** (an unscoped, persisted, never-cleared key). 13 semantic accessibility — **(a) literal gap: R14**
(the skip CTA carries `accessibilityLabel` with no explicit `accessible={true}`; the device pass heard it anyway); (d) the new outcome states are
announced by construction only, no test and no TalkBack observation (R15).

- [x] [Review][Decision] **D1 — RESOLVED 2026-11-28 (BigDev: "go ahead with your picks" → option 1, keep the card, fix the hint, record it) → patch R40 + defer W10. "Finish joining" can send a member round in a circle** (medium) — the Home card (any `pending-fee` member while the fee is optional) pushes `/(signup)/payment`. If Submit or Confirm answers `outstanding` — nominees, medical, T&C: steps BEFORE the payment step — the list's only action is "Go back", which `router.back()`s to Home, where the same card is the only way in; `payment.go_back_hint` says "return to the previous screen … then come back here", which is false from a Home entry, and nothing on Home leads into the wizard (T&C has no Home route at all). Deferred-work's F7 entry covers only the fee-REQUIRED case. Three layers found it independently. Options: (1) show the card only to a member whose four earlier steps are done (the card needs the gate read); (2) make "Go back" open the missing step itself (a route per step — none exists for T&C); (3) keep it, reword the hint, record it (trigger: the first member report). §0: BigDev's own call — a screen's navigation, no change to what the Trust discloses or owes. [apps/mobile/components/fee/JoiningFeeHomeCard.tsx:21; apps/mobile/components/fee/FeePaymentBody.tsx:59-83]
- [x] [Review][Decision] **D2 — RESOLVED 2026-11-28 (BigDev: "go ahead with your picks" → option 2, reword both to "Joining not finished") → patch R41. Two staff labels that read false for a member whose identity was typed in** (low) — `'Identity checked, joining not finished'` (the `pending-fee` label; BigDev-approved verbatim in `-524` item 9): `pending-fee` is also reached by `member.kyc_manual_fallback` — a typed-in identity nobody has checked, and DL4 makes `pending-fee` ineligible for a check — so the detail page can show it beside "Not checked yet". And `'Waiting for the joining fee'` (the marketplace offer-eligibility status) was never on DL11's list and is false while the fee is optional. Options: (1) keep both and record; (2) reword both to "Joining not finished" (drops the identity claim; one pin each); (3) reword only the identity label. The console's "Submit pressed" jargon (approved verbatim, while the helpline line avoids "Submit") is NOT proposed for change. §0: staff-only words, the author's by DL11 — BigDev's. [apps/admin/src/modules/identity-checks/i18n-en.ts:79; apps/admin/src/modules/marketplace/i18n-en.ts:102; apps/admin/tests/marketplace-derive.test.ts:81]

- [x] [Review][Patch] **R1 (medium) — Skip, Pay and Confirm are not mutually exclusive, and Skip with a typed UTR silently drops it.** `skipBusy` guards only Skip, `busy` only Confirm, Pay has no guard; both flows call `goHomeJoined()` → `router.replace` twice; a member who has paid and typed the UTR, then taps the adjacent same-height Skip, joins "without paying", the attestation is discarded and Home invites them to pay AGAIN. Fix: lift `busy` so each flow disables the other and Pay, plus a `useRef` double-tap guard; with a UTR typed, do not let Skip discard it (recommended: disable Skip while the UTR field is non-empty — the member has paid, Confirm is their way). [apps/mobile/app/(signup)/payment.tsx:78-100,111; apps/mobile/components/fee/FeePaymentBody.tsx:125-169,259]
- [x] [Review][Patch] **R2 (medium) — The skip path tells a member who paid nothing "Your payment is saved" or "We couldn't complete your payment".** `onSkip` maps `lock_in.policy_unavailable` → `payment.policy_unavailable` ("…Your payment is saved — please try again shortly.") and everything else, including 503 `vyawastha_shulk.fee_switch_unavailable` (no branch at all), → `payment.error_generic`; DL5's "503s → today's retry lines" produced it. Fix: two new skip-specific keys EN + HI and map both codes to them. ⚠ new member words — BigDev reads the Hindi before it lands. Drafts: EN "We couldn't finish joining just now. Please try again in a moment." and "We couldn't finish setting up your membership just now. Please try again shortly."; HI "हम अभी जुड़ने की प्रक्रिया पूरी नहीं कर सके। कृपया थोड़ी देर में पुनः प्रयास करें।" and "हम अभी आपकी सदस्यता पूरी तरह सेट नहीं कर सके। कृपया थोड़ी देर में पुनः प्रयास करें।" (the existing line minus "आपका भुगतान सुरक्षित है"). [apps/mobile/app/(signup)/payment.tsx:94-97; packages/i18n/locales/en/common.json:181,185; packages/i18n/locales/hi/common.json:181,185]
- [x] [Review][Patch] **R3 (medium) — The new fee-status query key (and the older `lock-in-status`) is member data, persisted for 7 days, and cleared by none of the four sign-in / sign-out / refresh-rejected / terminated paths.** On a shared phone the next member sees the previous member's "you joined without paying" card and unpaid lock-in line until a refetch lands (`staleTime` 1 h, `refetchOnReconnect` off). The identity-check card beside it has its own clear in all four paths. Fix: a `clear…Cache` for both keys beside `clearIdentityCheckNoticeCache` in all four. Family 12. [apps/mobile/components/fee/useVyawasthaShulkStatusQuery.ts:12; apps/mobile/components/lock-in/useLockInClockQuery.ts; apps/mobile/lib/session-context.tsx:119,140,160,185]
- [x] [Review][Patch] **R4 (medium) — The admin console's `submitted` branch has no test, and its new words are pinned by nothing.** No test renders `fee_date_source: 'submitted'`; dropping `|| submitted` from `recordable` (the only way staff clear the gate for a non-payer), showing the "tell the Super Admin" no-receipt alert for them, or reading the live-check outcome from the wrong word map all stay green; "Joining and date of death", "Submit pressed on", `submitOutcome`, `submitAfterDeathNote` and the reworded `intro` / `needsCertificate` / `certificate_not_accepted` lines have no verbatim pin (every neighbouring approved line does); the two `Record<string,string>` outcome maps can drift in keys unseen. AC 7's console clause is unproven. Fix: legs for the submitted preview (form shown, no alert, Submit words, live-check words, after-death note) + verbatim pins + key-set equality. [apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx:113-122,184-241; apps/admin/src/modules/claim-verification/i18n-en.ts; apps/admin/tests/membership-check.test.tsx]
- [x] [Review][Patch] **R5 (medium) — The renewal reader's SAVEPOINT recovery is proven by nothing.** Both new error legs throw a plain JS `Error` before any SQL runs, so Postgres is never put in 25P02; deleting `SAVEPOINT` / `ROLLBACK TO` / `RELEASE` leaves every test green. With a real SQL error and no savepoint, the domain's `catch … return` lets `withPariwarScope` COMMIT an aborted transaction — which is a ROLLBACK — so the Day-0 `valid_through_reached` marker the comment says "stays either way" is lost while `result.validThroughReached` was already counted. The domain relies on every injected reader being savepoint-safe (documented, not enforced). Fix: a leg whose `resolve` runs failing SQL (e.g. `SELECT 1/0`) through the tx, asserting the marker is committed and the next Pariwar is processed; delete the savepoint → RED. (Optional: open the SAVEPOINT in the domain, around the reader call.) [packages/domain/src/member/renewal-scheduler.ts:203-211; apps/jobs/src/member-renewal-lifecycle.ts:64-71; apps/jobs/tests/member-renewal-fee-optional.test.ts:97-116; packages/domain/tests/integration/member/renewal-fee-switch.spec.ts]
- [x] [Review][Patch] **R6 (medium) — Navigation home now waits for two refetches.** `goHomeJoined` awaits `invalidateQueries` ×2 before `router.replace`; with Home mounted beneath (the "Finish joining" and "Pay the fee" entries) they resolve only when Home's active queries have refetched (`retry: 1`, no fetch timeout) — after the server has recorded the join, a slow link holds the member on a disabled spinner, on the fee-required path too (AC 2 "today exactly", not on I1's exception list). Only two keys are invalidated; other state-dependent Home reads stay stale. Fix: navigate first (invalidation marks stale synchronously and refetches active observers) or bound the wait; set the status data from the known result; refresh the other state-dependent Home reads. [apps/mobile/app/(signup)/payment.tsx:46-52; apps/mobile/app/(fee)/joining-fee.tsx:23-29; apps/mobile/components/fee/FeePaymentBody.tsx:153]
- [x] [Review][Patch] **R7 (medium) — The skip footer sits in the two non-scrolling views, which the device pass never saw.** The load-failed and loading views are a bare centred `YStack`; they now also carry the skip button, its hint, an alert and the outstanding list with "Go back" — at Hindi or a large font the content clips at both ends, and the button DL5 promises "is never hidden by a payment outage" can be unreachable. The footer also remounts when the view switches (focus reset). Only the ready view has a ScrollView. Fix: one ScrollView with centring `contentContainerStyle` for all three; add the device observation. [apps/mobile/components/fee/FeePaymentBody.tsx:178-207]
- [x] [Review][Patch] **R8 (medium) — The operator's recipe for the switch overstates what a staged flip does.** Roster Row 59 says "a staged state needs a cohort clause and serves only that cohort", but the seam supplies `{ pariwarId }` only: a clause on district / block / role / member_state / cohort_tag NEVER matches (the flip answers 200, the inventory shows `canary`, the fee stays optional — the safe direction), and a `pariwar_id` clause serves the whole Pariwar (≈ `full`, against rule (c)'s "ON only at full"). `flip-authority.spec.ts` posts a `district in [patna]` canary and expects 200. Fix: correct the recipe by a dated line ("for this key only a `pariwar_id` clause can match; climb to `full`") and the flag's description; optionally reject non-`pariwar_id` clauses for this key. Rule (c) enforced in code was declined in DL1 — NOT reopened. [docs/launch-gate-inventory/inventory-roster.md:1391; packages/domain/src/feature-flags/registry.ts:315-328; apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts:36-43; apps/api/tests/integration/feature-flags/flip-authority.spec.ts]
- [x] [Review][Patch] **R9 (low) — The persist's "how the member joined" re-assert has no test.** `joiningSubmittedEventId` appears only in direct-insert policy specs; nothing calls `recordMembershipCheck` with a mismatching, missing or cross-kind receipt/event token; deleting the two `refuse('stale', …)` lines leaves the suite green (the receipt twin IS tested, `membership-check-approval.spec.ts:862`). Spec-named proof (Task 5.2, checklist 2 / 12a); practical risk small — the stored value comes from the re-read. [packages/domain/src/claim/membership-check-persist.ts:246-258]
- [x] [Review][Patch] **R10 (low) — The payment step's intro flips after load, and an unreadable status offers a button that cannot work.** While `feeSwitch` is `loading` the REQUIRED intro shows with no skip, then swaps (not announced); an unreadable status shows the optional intro and a skip whose Submit answers 503; the status contract's JSDoc says Submit "answers 409" for an unreadable switch — it answers 503. (R2's new words soften the second.) Fix: a neutral intro until known + announce the swap; correct the JSDoc. [apps/mobile/app/(signup)/payment.tsx:54,76,137; packages/contracts/src/payments/vyawastha-shulk.ts (status schema doc)]
- [x] [Review][Patch] **R11 (low) — WITHDRAWN by the fix-diff review (reverted): hiding Skip from a member who has already paid took away their ONLY way on (their same UTR hits an unmapped unique violation on Confirm — W12); Skip stays.** Was: a member who has already paid (receipt stored, a step outstanding) and returns to the step is offered "Continue without paying" and the optional intro. The screen reads only `feeOptional`, never `paid`. Fix: no skip and the plain intro when `status.paid`. [apps/mobile/app/(signup)/payment.tsx:65-76]
- [x] [Review][Patch] **R12 (low) — Submit's 409 `fee_required` does not invalidate Home's fee-status**, so Home's cached `feeOptional: true` (1 h fresh, 7 d persisted) keeps showing "Finish joining" where the fee is now required — which the story says never happens. Fix: invalidate `vyawasthaShulkStatusKey` on that branch. [apps/mobile/app/(signup)/payment.tsx:90-93]
- [x] [Review][Patch] **R13 (low) — Confirm's and Skip's outcome lists and errors never clear each other**: two identical "Go back" lists with the same `testID`, two live regions announcing at once, a stale `skipError` surviving a good retry. [apps/mobile/app/(signup)/payment.tsx:78-82; apps/mobile/components/fee/FeePaymentBody.tsx:141-145]
- [x] [Review][Patch] **R14 (low) — Accessibility polish, family 13 (a):** the skip CTA carries `accessibilityLabel` with no explicit `accessible={true}` (the card's CTA has it); `payment.skip_hint` is both the button's `accessibilityHint` and the visible text under it (TalkBack reads it twice); the `(fee)` screen has a native header AND a body `H2` both "Membership fee"; the busy spinner has no label or `busy` state. [apps/mobile/app/(signup)/payment.tsx:109-123; apps/mobile/app/(fee)/joining-fee.tsx]
- [x] [Review][Patch] **R15 (low) — Mobile test strength.** The "fee REQUIRED: today's screen exactly" leg passes through microtask timing (the loading view already shows the required intro with no skip); the "invalidates BEFORE going home" leg pins neither the order nor a refetch (no observers); no leg for double-press or concurrent Confirm + Skip; the tamagui mocks drop `accessible`, `accessibilityLiveRegion` and role=alert, so family 13 (d) is pinned by nothing. [apps/mobile/tests/unit/fee-optional-payment-step.test.ts]
- [x] [Review][Patch] **R16 (low) — The "no eligibility promise" negative leg runs on English only**; a Hindi edit saying "वैकल्पिक" or promising cover passes. [apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts]
- [x] [Review][Patch] **R17 (low) — A throwing `onError` (an injectable alarm sink), or a failing `ROLLBACK TO`, escapes before `memo.set`**, so the Pariwar is re-read, re-savepointed and re-alarmed per member — the "once per Pariwar" invariant breaks on exactly the failure path. Fix: set `hit` and `memo.set` first, then call `onError` inside its own try/catch. [apps/jobs/src/member-renewal-lifecycle.ts:68-75]
- [x] [Review][Patch] **R18 (low) — The reader runs for candidates that can never be graced or reminded** (`lock-in` payers past their receipt horizon, `lapsed-unpaid`, `withdrawn`, `anonymized`), so a flag-store outage alarms "grace, expiry and reminders skipped" for Pariwars where nothing would have happened, and logs one line per such candidate; and the alarm says "this tick" although reminders fire only on the exact day, so a skipped +30 / +89 reminder is lost, not delayed. Fix: check the state first, call the reader only for `active` / `active-in-grace`; reword the alarm. [packages/domain/src/member/renewal-scheduler.ts:203-211; apps/jobs/src/member-renewal-lifecycle.ts (the alarm text)]
- [x] [Review][Patch] **R19 (low) — The domain renewal spec's readers act on other suites' members.** Test 2's reader answers `true` for every Pariwar but one, test 1's `false`; the tick scans all tenants, so committed `active` members seeded by a concurrent or earlier suite get graced (or suppressed) — a cross-suite flake. Fix: answer `true` only for the test's own Pariwar and throw / `false` for foreign ones. [packages/domain/tests/integration/member/renewal-fee-switch.spec.ts:73-77]
- [x] [Review][Patch] **R20 (low) — No test calls the cron wrapper `runMemberRenewalLifecycleTick`.** Both jobs files hand-compose the domain tick with their own reader; the wrapper's `onError` → alarm wiring and the reader it builds are executed by nothing (a dropped argument is a type error — `isFeeRequired` is required — but `isFeeRequired: async () => true`, or a dropped alarm, passes everything). The test headers say "the production reader". Fix: one leg with a fake `boss`. [apps/jobs/src/member-renewal-lifecycle.ts:104-117; apps/jobs/tests/member-renewal-fee-optional.test.ts; apps/jobs/tests/member-renewal-lifecycle.test.ts]
- [x] [Review][Patch] **R21 (low) — Jobs test strength.** The in-grace member's "no reminder" assertion is vacuous (+92 is not an offset); the error leg seeds only `active` members, so "expiry skipped" is untested; the memoised-error path (a second candidate in the broken Pariwar) is untested; the optional path runs one tick, so a per-day re-emitted Day-0 marker would pass `toContain`. [apps/jobs/tests/member-renewal-fee-optional.test.ts]
- [x] [Review][Patch] **R22 (low) — Nothing pins `JoiningSubmittedPayloadSchema` as strict or payment-field-free, and nothing pins that the `packages/events` registry carries the new entry** (`module-registry-coverage` covers `module.*` only, though AC 6 and F15 cite it); a mutant dropping `.strict()` or adding `utr` passes. [packages/domain/src/member/events.ts:83-90; packages/events/src/registry.ts:125-130]
- [x] [Review][Patch] **R23 (low) — The `0220` owner-UPDATE guard leg changes three columns at once**, so it cannot isolate the one it names (the 2026-11-27 lesson in `0219`'s spec: one column per leg); the catalog pin names 5 of the guard's 16 compared columns. Fix: single-column legs. [packages/domain/tests/integration/rls/claim-fee-bank-date-policy-regression.spec.ts:615]
- [x] [Review][Patch] **R24 (low) — `readJoiningAct`'s `.limit(16)` defeats its own fail-closed rule on a dirty stream** (16 or more joining events of one type before the other hide the mix); two `joining_submitted` events are untested. [packages/domain/src/claim/membership-check-read.ts]
- [x] [Review][Patch] **R25 (low) — HALF WITHDRAWN by the fix-diff review: the writer's internal detail text is reworded (kept); the ADMIN bank-date line's reword was REVERTED to the Panel-approved words (the finance list's inner join hides submitted checks, so staff reach `no_fee_receipt` only on a data fault, which the old line described exactly; the new line's "joined without paying" was false for a payer who confirmed under the optional switch, and the edit was outside AC 13). Was: staff-facing refusal text is wrong for several `null` outcomes of `readJoiningAct`:** "the member's joining receipt cannot be identified" also covers "one joining event of each type" and "none"; and `fee_bank_date.no_fee_receipt` still reads as a data fault ("tell the Super Admin") for a member who simply joined without paying. [packages/domain/src/claim/membership-check-persist.ts:243; apps/admin/src/modules/claim-verification/i18n-en.ts]
- [x] [Review][Patch] **R26 (low) — `RecordMembershipCheckInput` lets a caller pass `feeReceiptId: null` without `joiningSubmittedEventId`** ("set iff null" is a comment), which for a submitted member is a permanent `stale` — staff loop forever. Fix: a discriminated union `{ kind: 'paid', receiptId } | { kind: 'submitted', eventId }`. [packages/domain/src/claim/membership-check-persist.ts (RecordMembershipCheckInput)]
- [x] [Review][Patch] **R27 (low) — The `no_fee_receipt` reload leg passes on any refetch** (a mutation-settle or focus refetch also bumps the call count); no negative control that a non-reload code does not refetch. [apps/admin/tests/fee-bank-dates.test.tsx:1079]
- [x] [Review][Patch] **R28 (low) — The "audit only AFTER the COMMIT" leg can pass for the wrong reason:** it asserts `r.ok === false` and zero audits; if the planted temp-table DDL failed earlier (no TEMP privilege) a mutant that audits before COMMIT would also emit nothing. Assert the 23503 at COMMIT and the `.failure` audit; record the mutation. [apps/api/tests/integration/vyawastha-shulk/fee-optional.spec.ts:408]
- [x] [Review][Patch] **R29 (low) — The AC 4 "optional or required" leg seeds the required switch AFTER that Pariwar's first flag read** (Submit reads first; the 5 s cache can serve `optional` to the Confirm), and both resolutions emit nothing from lock-in-or-past — the required leg cannot go red. Seed before the first read or `clearFlagCache`. [apps/api/tests/integration/vyawastha-shulk/fee-optional.spec.ts:536]
- [x] [Review][Patch] **R30 (low) — The AC 9 absence leg has no positive control** (a list empty for scope reasons passes), and the same load-bearing inner join is pinned elsewhere only by a comment. [apps/api/tests/integration/claims/membership-check-submitted.spec.ts:224; packages/domain/src/claim/fee-bank-date-read.ts:165-175]
- [x] [Review][Patch] **R31 (low) — Two guards in Submit have no leg:** the terminal-before-`fee_required` order in the required branch (a withdrawn member in a fee-required Pariwar), and the `MemberStreamConcurrencyError` backstop in `enterLockIn` (reachable by an unrelated stream writer; drop the rollback or the re-read and nothing fails). [apps/api/src/modules/vyawastha-shulk/handlers.ts:363-376; apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts:164-173]
- [x] [Review][Patch] **R32 (low) — The flag seam passes no `onAccess` observer**, though Task 3.2 says "copy `termination-block-seam.ts`'s shape" and the other seams leave a per-read trace (AC5c); the seam header does not say it is deliberate. [apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts:36-43]
- [x] [Review][Patch] **R33 (low) — The `admin_claim.membership_checked` WRITE audit omits `joining_submitted_event_id`** that the read audit carries (its comment says "in the read line"). [apps/api/src/modules/claims/claims.membership-check.handlers.ts:398-413]
- [x] [Review][Patch] **R34 (low) — `fee_receipt_found: false` / `fee_paid_on: null` is documented as "no receipt", but a payer who confirmed under the optional switch HAS a receipt** (the check judges by Submit and ignores it); a consumer other than the admin console that keys on the field would call a paid member unrecordable. Fix: correct the comments (or name the field for what it means). [apps/api/src/modules/claims/claims.membership-check.handlers.ts:191-209; packages/contracts/src/claims/membership-check.ts:189-193]
- [x] [Review][Patch] **R35 (low) — OpenAPI gaps:** the per-Pariwar flip's 403 `feature_flag.super_admin_only` and Submit's 409 `member.stream_concurrency_conflict` are undocumented; Submit's 409 lumps a missing member, a terminal state and "fee required", and does not say the 200-for-lock-in answer takes precedence over `fee_required`. [openapi/v1.yaml; packages/contracts/scripts/emit-openapi.ts]
- [x] [Review][Patch] **R36 (low) — Stale documentation:** the api-client `vyawasthaShulkConfirm` JSDoc, an `emit-openapi.ts` comment and `vyawastha-shulk.ts`'s Confirm doc still say Confirm always emits `member.vyawastha_shulk_paid` (the OpenAPI text beside them was updated); the registry's `member.lock_in_entered` says "via fee payment"; `claims.membership-check.handlers.ts:78` still says "compares its date of death with the joining fee". [packages/api-client/src/index.ts:550-554; packages/contracts/scripts/emit-openapi.ts:2858; packages/contracts/src/payments/vyawastha-shulk.ts:85-89; packages/events/src/registry.ts:65-69; apps/api/src/modules/claims/claims.membership-check.handlers.ts:78]
- [x] [Review][Patch] **R37 (low) — The new contracts have no contract-level leg and no cross-field rule:** nothing parses a `submitted` preview, the empty-`.strict()` Submit request, or the required `feeOptional`; the preview schema accepts `submitted` with `submitted_on: null`, or with `fee_receipt_found: true`; the Submit response permits `lockInEntered: true` with a non-empty `outstanding`, and types `outstanding` with the receipt step Submit never evaluates. Fix: `superRefine` + legs (contracts tests run outside `tsc`, TR9). [packages/contracts/src/claims/membership-check.ts:164-193; packages/contracts/src/payments/vyawastha-shulk.ts; packages/contracts/tests/claims-membership-check.test.ts]
- [x] [Review][Patch] **R38 (low) — Records lag the device pass (dated amendment lines — never rewrite):** `friction-budget.md`'s 3.17 block says the surfaces are "⛔ demonstrated on a device yet" though the pass ran at 21:11 and found the defect fixed in `0dbbbeff`; roster Row 59 `current_status` still lists (c) open beside its own dated "(c) MET" line; Row 60 `current_status` says the row is "⛔ chosen" beside the `-528` line that chose `6-39b`; Row 60 criterion (a) is garbled ("the length the Pariwar's lock-in clause)") in a row whose criteria "are never edited"; this story's Completion Notes say `fee-optional-payment-step (9)`, the file has 10 legs. [friction-budget.md:3227; docs/launch-gate-inventory/inventory-roster.md:1386,1421]
- [x] [Review][Patch] **R39 (low) — Roster Row 59 leg (e) says P3 A is "MET … the built reading", but no leg denies a claim with a `submitted` live check and asserts the family card or the guard** (`membership-check-submitted.spec.ts` stops at the gate, `fee_after_death`). By code the reading holds (the predicate keys on the reason and the stored outcome, not the source) — the "MET" rests on the ruling, not a leg. Either add the leg or amend the dated line to "ruled; not yet proven by a leg" ([[feedback_closure_language_precision]]). [docs/launch-gate-inventory/inventory-roster.md (Row 59 (e)); packages/domain/src/claim/membership-check-read.ts (isFeePaidAfterDeathRefusalStanding)]
- [x] [Review][Patch] **R40 (medium; from D1) — Make the "Go back" hint true from either entry.** `payment.go_back_hint` says "Return to the previous screen to complete the missing step, then come back here to confirm" — false when the screen was opened from Home's card (no previous signup screen) and wrong on the skip path (nothing to "confirm"). Fix: new wording that claims neither a route nor a "confirm", EN + HI. ⚠ new member words — BigDev reads the Hindi before it lands. Drafts: EN "Go back and complete the missing step, then return here to finish joining."; HI "वापस जाकर छूटा हुआ चरण पूरा करें, फिर जुड़ने की प्रक्रिया पूरी करने के लिए यहाँ लौटें।" This removes the false claims; it does NOT make the missing step reachable from Home — that is the recorded gap W10. [packages/i18n/locales/en/common.json:187; packages/i18n/locales/hi/common.json:187; apps/mobile/components/fee/FeePaymentBody.tsx:74-82; pins in apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts if the key is pinned]
- [x] [Review][Patch] **R41 (low; from D2; final wording by D3) — Reword both staff labels — first to "Joining not finished", then, after D3, to "Identity step done, joining not finished".** `stateLabels['pending-fee']` ("Identity checked, joining not finished" — approved verbatim in `-524` item 9; BigDev now amends it by name) drops the identity claim a typed-in, never-checked member makes false; the marketplace status "Waiting for the joining fee" (never on DL11's list) is false while the fee is optional. One pin each moves with the word. Record the amendment as a dated line on DL11 / `-524` item 9's story entry — a supersede by annotation, never a rewrite. [apps/admin/src/modules/identity-checks/i18n-en.ts:79; apps/admin/src/modules/marketplace/i18n-en.ts:102; apps/admin/tests/marketplace-derive.test.ts:81; the identity-check label's pin in apps/admin/tests]

- [x] [Review][Defer] **W1 — Submit and Confirm do not consult the death or moderation overlay** — the gate is lifecycle state only (`pending-fee`, plus the four conditions); a moderation-terminated member (session valid while `termination_access_block` is off) joins free in one tap. Shared with Confirm — [apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts:90-112] — deferred, pre-existing
- [x] [Review][Defer] **W2 — A member already `active-in-grace` when the switch goes required → optional stays there** (the scheduler's `if (!feeRequired) return` precedes the grace-expiry arm and the reminders), and optional-Pariwar members past `valid_through` are re-scanned every tick for ever. Unreachable until row `3-14` lets a member reach `active`; what such a member BECOMES is a "what the Trust owes a member" question for the Panel when 3-14 lands — [packages/domain/src/member/renewal-scheduler.ts:212] — deferred, not reachable today
- [x] [Review][Defer] **W3 — A Super Admin with no `role_grants` row visible in a Pariwar is refused 404 by the scope hook before the flip authority runs** (`flip-authority.spec.ts` seeds the grant with `pariwar_id = p`, which masks it). Pre-existing scope resolution; verify how Super Admin grants are provisioned (roster Row 59 (d)) — [apps/api/src/middleware/scope-resolution/index.ts:55-70] — deferred, pre-existing
- [x] [Review][Defer] **W4 — A refused flip's `authz.denied` line carries `pariwarId: null` and no flag key** (the shared `requireGlobalPermission`), so P's trail cannot show who tried to change the fee switch in P — [apps/api/src/modules/rbac/index.ts:245-272] — deferred, pre-existing
- [x] [Review][Defer] **W5 — Card (a) ("Pay the fee") is permanent and cannot be dismissed**, though the repo has home-card dismissal helpers; a standing prompt for a member the Panel ruled need not pay — a design question for BigDev — [apps/mobile/components/fee/JoiningFeeHomeCard.tsx] — deferred, design
- [x] [Review][Defer] **W6 — `router.replace('/(tabs)')` from a screen pushed over Home can leave two Homes** (hardware Back lands on the second) — the `(renewal)` payment screen has the same shape — [apps/mobile/app/(fee)/joining-fee.tsx:28; apps/mobile/app/(signup)/payment.tsx:51] — deferred, pre-existing shape
- [x] [Review][Defer] **W7 — The payment ScrollView has no `keyboardShouldPersistTaps`**, so the first tap on Confirm or Skip with the UTR field focused may only dismiss the keyboard — carried over from the old screen — [apps/mobile/components/fee/FeePaymentBody.tsx:211] — deferred, pre-existing
- [x] [Review][Defer] **W8 — The lock-in widget shows the PAYER's line ("Your one-time membership fee is held … eligible for claim cover once the lock-in ends") to an unpaid member while the status read is loading, failed or offline** — the I1 trade-off; the words need revisiting anyway when `-527`'s joining wait (row `6-39b`) lands — [apps/mobile/components/lock-in/LockInClockWidget.tsx:55-59,115] — deferred, recorded trade-off
- [x] [Review][Defer] **W9 — Exact-day renewal reminders are never retried after a missed or failed tick** (offsets +30 / +60 / +75 / +89 fire only when `floor(daysSince) === offset`) — inherent to the cadence, and `active` members cannot exist until row `3-14`; R18 rewords the alarm — [packages/domain/src/member/renewal-scheduler.ts:249-266] — deferred, pre-existing design
- [x] [Review][Defer] **W10 (from D1) — A member who left the signup early cannot reach the missing earlier steps (nominees, medical, T&C) from Home's "Finish joining" card** — the card opens the payment step; "Go back" returns to Home; nothing on Home leads into the wizard (T&C has no Home route). The existing item "a `pending-fee` member who leaves the wizard cannot get back" (F7) covers the fee-REQUIRED case only; this is its optional-fee face, and the same root cause (no wizard re-entry). R40 stops the hint lying; the way back is the recorded gap — [apps/mobile/components/fee/JoiningFeeHomeCard.tsx:21; apps/mobile/components/fee/FeePaymentBody.tsx:59-83] — deferred, BigDev's call at D1 (option 1)
- [x] [Review][Defer] **W11 (found applying R8) — The flags page labels an empty cohort "Everyone (no cohort narrowing)" even on a staged flag**, while the evaluator serves NOBODY for an empty cohort on `canary` / `rollout` (`cohort_empty`) — an operator reading the page could think a staged `joining_fee_required` already requires the fee for everyone. The page has no cohort editor, so for this flag the console can only climb `off → canary → rollout → full`, and the staged steps are inert there (consistent with R8's corrected recipe). Pre-existing page behaviour for every flag; this story makes it matter for the most consequential one — [apps/admin/src/modules/feature-flags/FeatureFlagsPage.tsx:104-108; packages/domain/src/feature-flags/evaluate.ts:164-178] — deferred, pre-existing

**Patch pass and the fix-diff review (2026-11-28, same day).** BigDev chose "apply every patch": five agents applied R1–R41 on disjoint files (A mobile, B renewal / jobs, C admin, D API / contracts / claims domain, E records); I read the production diff myself, typechecked nine packages and ran every suite that needs no database (all green; 11 test files timed out when seven suites ran at once and passed alone — 381 + 54 tests). Then, per the standing rule, ONE pass of the three layers ran on the patch diff (4,493 lines + 85 of records; 42 raw findings from 3 layers: 22 Blind, 8 Edge, 12 Auditor). What it found, and what became of it:
- **R11 WITHDRAWN (Edge Case Hunter, HIGH, confirmed by me in `handlers.ts:168-196` and the receipts' `utr_uq`).** My own patch made a paid-but-not-joined member's only exit disappear; reverted (code + test), recorded as W12.
- **R25's admin half WITHDRAWN (Acceptance Auditor + Blind + Edge, three layers).** The premise I accepted at triage — that staff meet the "no receipt" refusal for a member who simply joined without paying — was never checked for reachability; the list hides those rows. Restored byte-for-byte to the Panel-approved line (`git diff` empty for that file; its pin back; R27's new legs kept). A second reader's note stands: `apps/api/src/modules/claims/claims.fee-bank-date.handlers.ts` and the claim-verification lines keep the old words too, so nothing diverges.
- **Added and done:** R42 (a positive control that the lock-in and lapsed seeds ARE scan candidates), R43 (the Hindi "no eligibility promise" legs now cover ऐच्छिक / योग्य / हकदार / सुरक्षा; checked against every covered string), R44 (two stale comments: "behaves exactly as before" and `errors.ts`'s "joining receipt"). AC 15 re-checked by me: `contracts:check-openapi-determinism` passes and `openapi/v1.yaml` still shows exactly the four intended hunks.
- **Recorded, not coded:** the device pass predates the patches — roster Row 59 and the friction budget now say so and that a re-pass is OWED (F4) *(superseded 2026-11-29: the re-pass ran — Debug Log; what it did not see is on roster Row 59 (c))*; W12–W17 (above); the DL11 amendment's file list gains `apps/admin/tests/marketplace-derive.test.ts` (AC 13 (iv) names its files; this one moved only because DL11's label did).
- **Dismissed by the fix-diff review (after reading the code):** "a `superRefine` rule can turn a committed join into a client error" (Edge Case Hunter traced every producer: unreachable; the Auditor re-traced every `enterLockIn` return path); "`rows.length > 1` relies on a hidden WHERE" (the WHERE is `inArray(eventType, JOINING_EVENT_TYPES)`); "OpenAPI documents a 403 with no code" (the flip authority is in `HEAD`); "guard legs pass because the mock button is disabled" (the author mutated each ref guard and each went red); the debug-level trace (it is the precedent's own shape); the 50 ms sleep, the message-text coupling and the stray-writer rejection in tests that cannot run without a database.
- **RESOLVED — D3 (below):** R41's two interim labels were near-synonyms of `pending-kyc`'s, which DL11 item 2 forbade; I recommended R41 and BigDev picked it before the collision was visible. BigDev then chose "Identity step done, joining not finished" (my recommendation) for both screens.
- **BigDev's Hindi read — APPROVED 2026-11-28** ("Approved as they stand"): R2's two keys and R40's hint, EN + HI, exactly as in the tree. **STILL OPEN:** whether R41 / D3 (and the DL11 amendment) want a new author-commit entry in the decision log, since `-524` item 9 approved the old labels by name — BigDev's governance call; nothing was written to `.decision-log.md`. *(2026-11-29, later: ANSWERED — recorded as [`-529`](../../.decision-log.md#decision-2026-11-29-529) at `56969c33`.)*

- [x] [Review][Decision] **D3 — RESOLVED 2026-11-28 (BigDev, option 2 as recommended): both labels become "Identity step done, joining not finished"; applied to both screens and their three pins, plus a test that the state labels are distinct (read from the shipped map; proven red by making `pending-fee` equal `pending-kyc`'s). The two new labels collide with `pending-kyc`'s** (low-medium) — after R41 the identity-check detail shows `pending-kyc` "Has not finished joining" and `pending-fee` "Joining not finished" — two states, near-identical words; DL11 item 2 required the `pending-fee` label to be distinct from `pending-kyc`'s; in the marketplace picker "Waiting for KYC" now sits beside "Joining not finished". Options: (1) keep (the collision is the cost of dropping "Identity checked"); (2) "Identity step done, joining not finished" — true for a DigiLocker member and a typed-in one, distinct from `pending-kyc`'s; (3) "KYC done, joining not finished" — staff already say "KYC" (the picker's "Waiting for KYC"), but "done" can read as verified for a typed-in identity. Recommended: (2). §0: staff-only words — BigDev's. [apps/admin/src/modules/identity-checks/i18n-en.ts:79; apps/admin/src/modules/marketplace/i18n-en.ts:102; pins in apps/admin/tests/identity-checks.test.tsx and marketplace-derive.test.ts]
- [x] [Review][Patch] **R42 (low; fix-diff review) — The R18 leg's "never asked" assertions had no positive control that the lock-in and lapsed members are scan candidates.** Added: `selectRenewalCandidates` must list both Pariwars. WRITTEN-NOT-RUN (needs a database). [packages/domain/tests/integration/member/renewal-fee-switch.spec.ts]
- [x] [Review][Patch] **R43 (low; fix-diff review) — The Hindi "no eligibility promise" leg checked one synonym each.** Widened to ऐच्छिक / योग्य / हकदार / सुरक्षा besides the three it had; none occurs in any covered string; the added alternatives are shown to bite. [apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts]
- [x] [Review][Patch] **R44 (low; fix-diff review) — Two stale comments:** `FeePaymentBody`'s "`(fee)/joining-fee` … behaves exactly as before" (the screen shares the restructured ScrollView, the double-tap guard, the busy spinner and the bounded wait, none seen on a device) and `errors.ts`'s "the member's joining receipt cannot be identified". [apps/mobile/components/fee/FeePaymentBody.tsx:18-24; packages/domain/src/claim/errors.ts:679]
- [x] [Review][Patch] **R45 (medium; round 2) — Skip stayed OFF after a failed Confirm, behind a UTR that stays in the field.** R1 turns Skip off while a UTR is typed ("the member has paid, Confirm is their way on"); R11's withdrawal rests on the opposite fact for a returning payer (their same UTR hits the unmapped one-UTR-per-Pariwar constraint, W12) — so that member typed the UTR, Confirm failed with the generic line, the UTR stayed, Skip stayed dead, no words said why. Three layers found it independently. Fix: the body reports `utrPending` = a UTR is typed AND no error is showing; a failed Confirm brings Skip back, typing again clears the error and turns it off again. New leg red under the old behaviour (mutated, restored). [apps/mobile/components/fee/FeePaymentBody.tsx (ConfirmState, the reporting effect); apps/mobile/app/(signup)/payment.tsx; apps/mobile/tests/unit/fee-optional-payment-step.test.ts]
- [x] [Review][Patch] **R46 (low; round 2) — The reader contract was in a comment about the wrapper only:** `FeeRequiredReader`'s JSDoc now says a reader that runs SQL MUST recover its own failure with a SAVEPOINT, or the COMMIT of an aborted transaction loses the Day-0 marker. [packages/domain/src/member/renewal-scheduler.ts]
- [x] [Review][Patch] **R47 (low; round 2) — The `no_fee_receipt` refusal detail named two of its three causes:** now "no joining record, both kinds recorded, or a paid joining event with no matching receipt" (persist + handler); a third test variant (`orphan`: the paid event with no receipt row) pins it; the bank-date writer's "joined without a payment" detail (false for a payer who confirmed while the fee was optional — R34's class) now says the check judges by the day of Submit. [packages/domain/src/claim/membership-check-persist.ts; apps/api/src/modules/claims/claims.membership-check.handlers.ts; packages/domain/src/claim/fee-bank-date-persist.ts; packages/domain/tests/integration/claim/membership-check-joining-token.spec.ts]
- [x] [Review][Patch] **R48 (low; round 2) — The copy test's "bite" controls re-typed their own regexes,** so narrowing the real pattern kept them green. One constant per pattern now serves the guard AND its control (a control per Hindi alternative, and on SHIPPED strings: `skip_cta`, `skip_hint`, `intro_optional`); the finish-joining "without paying" pattern is widened to the repo's own Hindi phrasings ("दिए बिना", "किए बिना"). Proven red by narrowing the constant (restored byte-identical). [apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts]
- [x] [Review][Patch] **R49 (low; round 2) — The per-read trace logged `enabled: false` for a FAILED lookup,** while the payer's Confirm treats that failure as the fee REQUIRED. A `lookup_error` line now carries no `enabled` (it is the caller's default, not a decision); unit leg added. [apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts; apps/api/tests/unit/joining-fee-seam.test.ts]
- [x] [Review][Patch] **R50 (medium; round 3) — R45's first fix re-created the dead end it closed.** Skip returned after a failed Confirm because "an error is showing"; but the caller's action starting clears that banner (R13), Pay clears it, and a Pay failure sets one. So a Skip that then FAILED left a disabled Skip beside "try again"; Pay re-locked Skip; a no-UPI-app Pay failure wrongly enabled it. Two layers found the first independently. Fix: a dedicated `confirmFailed` flag (set in Confirm's catch; cleared by typing or a new Confirm; untouched by the reset token, by Pay and by a Pay failure); two legs, red under the faithful old logic. [apps/mobile/components/fee/FeePaymentBody.tsx; apps/mobile/tests/unit/fee-optional-payment-step.test.ts]
- [x] [Review][Patch] **R51 (low; round 3) — Texts and comments.** The bank-date writer's detail no longer says "no payment" (it says the check judges by the day of Submit, not by a receipt); the failed-lookup log line says "flag lookup FAILED", not "resolved" (+ a unit assertion); the `FeeRequiredReader` JSDoc says the scheduler does NOT (could, W19) open the savepoint; `readJoiningAct`'s third cause reads "a paid joining event whose receipt cannot be matched" (no receipt row, or no UTR on the event) in the persist / handler detail, the spec pin, `errors.ts` and the contracts field doc; the payment screen's header states R1 as R45 / R50 narrowed it; `onConfirmStateChange` must be a stable callback (said so); "can never be clipped" → "stays reachable by scrolling". [packages/domain/src/claim/fee-bank-date-persist.ts; apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts; packages/domain/src/member/renewal-scheduler.ts; packages/domain/src/claim/membership-check-persist.ts; apps/api/src/modules/claims/claims.membership-check.handlers.ts; packages/domain/src/claim/errors.ts; packages/contracts/src/claims/membership-check.ts; apps/mobile/app/(signup)/payment.tsx; apps/mobile/components/fee/FeePaymentBody.tsx]
- [x] [Review][Patch] **R52 (medium; round 4) — A Confirm that FAILED after the member EDITED the UTR it was attempting brought Skip back beside a value Confirm never tried,** with the old failure's banner shown next to the new value (type A, tap Confirm on a slow link, fix a typo → B, A's request fails). One mis-tap on Skip would have dropped the corrected UTR. Fix: the body mirrors the field's latest value in a ref and `onConfirm` remembers which UTR it attempted; a failure counts only if the field STILL holds it (otherwise Skip stays off and no stale banner is shown; B failing in turn brings Skip back). New leg red with the guard removed. [apps/mobile/components/fee/FeePaymentBody.tsx; apps/mobile/tests/unit/fee-optional-payment-step.test.ts]
- [x] [Review][Defer] **W12–W17 (fix-diff review)** — an unmapped one-UTR-per-Pariwar violation on the signup Confirm (W12); the stale Home after the bounded wait and R6's unfinished halves (W13); Skip disabled with no stated reason while a UTR is typed (W14); no request timeout in the api-client (W15); R14's duplicate header + H2 and the older buttons' missing `accessible` (W16); R8's flag description and its golden hash (W17) — all in `deferred-work.md`, each with an owner and a trigger — deferred, pre-existing or recorded remainders of a patch
- [x] [Review][Defer] **W18–W23 (rounds 2–4 and the device re-pass)** — the new jobs live tests share an all-tenant renewal scan in a shared database (a flake class the older renewal tests already have; the domain spec got neutral readers, the jobs wrapper reads real flags) and the stray-writer test helper can leave an unhandled rejection (W18); R10's "announce the swap" was not done (no new live regions, by design), a terminal / missing member who presses Skip is told "try again in a moment" (the shape Confirm has), and an ASYNC alarm sink that rejects is unhandled — R17 isolates synchronous throws only; the scheduler could open the SAVEPOINT itself; "Continue without paying" and Home's "you joined without paying" card are untrue for a member who has ALREADY PAID; and Skip stays enabled after Pay with the UTR still empty (W19 (a)–(f)); other persisted member-scoped query keys (`active-contribution`, `renewal-status`) survive the session clears (W20); the outstanding list's live region is silent on TalkBack and "Go back" ellipsizes at Hindi 1.5 (W21; likely pre-existing — Story 3.6b's component — but unproven) — the Skip → Home delay of about 4–13 s seen in a long emulator session, not reproduced and unattributed (W22), and Pay's missing double-tap guard and its staying live during the post-join wait on the Confirm path (W23) — all in `deferred-work.md` with owners and triggers — deferred, pre-existing or recorded remainders

**Live-database verification (2026-11-28 → 29, BigDev: "1, 2 and then 3" — step 1).** *(This ran on the tree as it stood BEFORE R45–R51 — so before R47's `orphan` leg and the detail texts it pins; the closing run on the FINAL tree is recorded in the paragraph headed "Closing verification on the FINAL tree" below.)* A throwaway `postgres:16.16-alpine` (CI's version) on `:5444`, migrated to `0220` (220 migrations; `claim_membership_checks.joining_submitted_event_id` present); BigDev's `:5432` and the `:5433` container were never touched (every command named its own `DATABASE_URL`). The tests the patches wrote that needed a database were RUN:
- **Domain** (`membership-check-joining-token`, `-joining-act`, `renewal-fee-switch`, the two policy-regression specs, `membership-check-approval`, `fee-bank-date-check`): 110 tests, 109 green and ONE red that was the TEST's fault, not the product's — R25's leg looped two `world()` seeds in one transaction, and `world()` sheds to `twt_app` (`enterAppScope`), so the second seed ran under row-level security (42501). Split into one test per variant (`it.each`); 4/4 green, assertions unchanged. (The first run was the first time anything ran: the agents had no database.)
- **Jobs** (`member-renewal-fee-optional`, `-cron-wrapper-live`, `-lifecycle`, `-fee-reader`): 17 green — R5's real-SQL-failure leg (`SELECT 1/0` through the candidate's tx; the Day-0 marker COMMITTED, the broken Pariwar skipped, the healthy one processed), R17, R20's wrapper (three Pariwars, one alarm, one publish), R21.
- **API** (`fee-optional`, `membership-check-submitted`, `membership-check`, `vyawastha-shulk`, `flip-authority`, `membership-check-required-routes`): 82 green, none skipped — R28–R33 included.
- **Mutation proofs, each RED then restored byte-for-byte (`cmp`)**: R5 (delete `ROLLBACK TO SAVEPOINT` → the live leg + 3 no-DB legs red); R18 (delete the state gate → the R18 leg red); R9 (delete both `stale` re-asserts → both mismatch legs red); R30 (`innerJoin` → `leftJoin` on the finance list → AC 9 red); R28 (emit the `submitted` audit before the COMMIT → 4 legs red, the R28 leg among them); R24 (the old `.limit(16)` + `Set` → the twenty-events leg red). Also R42 and the D3 distinctness test (prior section).
- **`ci:local` on that container: PASSED — 41 jobs green**, including `integration-tests` (domain 570 files / 9,096 tests, jobs 2,417, api 3,530 + 1 pre-existing skip, events 53, validity-service 284, channels 468, niyamavali-engine 144, queue 4). The container was stopped afterwards (`--rm`).
- So the earlier "WRITTEN, NOT RUN" notes on R5, R9, R18/R42, R20, R21, R23, R24 and R28–R31 are DISCHARGED by this run. **Still not run:** nothing on a device — that is step 2 (the re-pass). *(Superseded 2026-11-29: the re-pass ran — the Debug Log and the paragraphs below.)*

**Adversarial round 2, the device re-pass and the timing A/B (2026-11-29).** BigDev: *"run adversarial review on patches applied once done"* — so, after the live-database run and `ci:local`, ONE more pass of the three layers ran on the whole patch diff (4,529 lines, 49 files; 37 raw findings: 22 Blind, 7 Edge, 8 Auditor). What it found: **one real defect, R45** (three layers independently — a failed Confirm left Skip dead; my own R1 meeting my own R11 withdrawal; W14's deferral was WRONG about it and is now narrowed to the typing case), and fixes R46–R49; record corrections (AC 11 now carries a dated annotation naming the member-visible differences from "today's screen exactly" — three when written, SIX after round 3; the DL11 amendment says its final label once; this section's counts); deferrals W18–W21. Dismissed after reading the code: the `superRefine` producers again (every `getPreview` and `enterLockIn` path traced by two layers), the debug-level trace, the hint hidden from TalkBack (the device pass heard it once), the same-tick Confirm / Skip window (the server serialises both, and either order leaves a member who joined by Submit with a receipt — a payer's normal shape), the large-font padding (seen at Hindi 1.5 BEFORE the wrapper existed — not after it), the IST-midnight flake in a reminder leg, the "after the death" note for a same-day Submit (approved words), the scheduler gate (traced equivalent for every state), the alarm text (the cron is daily). The device re-pass (Debug Log) failed none of its eleven items (round 3 restates the tally); its one unexplained observation — a wait of about 4–13 s after Skip in a long session — was A/B-tested on a cold-booted emulator, which found NO patched-vs-`HEAD` difference and did not reproduce it: UNATTRIBUTED (W22). *(This sentence first said "not the patch"; round 3 corrected it.)* A third review (Blind / Edge / Auditor) then ran on R45–R49 and the records — the next paragraph.

**Adversarial round 3 (2026-11-29).** Three layers on the eleven files changed since round 2 and on the records. **Blind and Edge independently found a REAL defect in my own R45: R13's outcome reset clears Confirm's error banner, and R45 had used "an error is showing" as its signal that Confirm failed — so after a failed Confirm, Skip came back, the member tapped it, the reset cleared the banner, Skip went off again, and if that Skip then failed the screen said "try again" beside a disabled Skip (R50).** Edge added two side-effects of the same shortcut: Pay clears the banner and re-locked Skip; a Pay failure (no UPI app) set an error and wrongly enabled it. Fix: a dedicated `confirmFailed` flag, set in Confirm's catch and cleared only by typing or a new Confirm; two new legs, each proven RED under the faithful old logic (my first mutation was invalid — it left out the effect's dependency list — and showed all green until redone). The round-3 Auditor checked my records against their evidence and found they ran AHEAD of it in places — now corrected (R51 and the records): the device re-pass and the A/B ran on a tree WITHOUT R45 / R50 and, for items 1–11, without the layout wrapper; "ci:local 41/41" predated R45–R51; "the 4–10 s was not the patch" claimed more than a cold-boot A/B can show (now: no patched-vs-`HEAD` difference, symptom not reproduced, unattributed — W22); the "10 PASS, 1 with a limit" tally miscounted (round 4 then found my "7 + 4" fix wrong too: it left out limits that items 2, 4 and 8 state themselves — now: none failed, items 5–7 outright, the other eight each with a limit stated in its line); "working in each view" overstated the loading view (the button was not pressed there); AC 11's annotation omitted three differences (now six); the friction amendment under-counted; stale texts at triage and a stale "two causes" in three places. Smaller fixes (R51): the bank-date writer's detail no longer says "no payment", the failed-lookup log line no longer says "resolved", the `FeeRequiredReader` comment no longer says the scheduler "cannot" open a savepoint (it could — W19), and `readJoiningAct`'s third cause now reads "whose receipt cannot be matched" (a paid event with no UTR, or no receipt row). Dismissed after reading the code: the debug-level trace (the sibling seams' own shape), the `fee_receipt_found: false` audit value for a payer (R34 — a comment, by decision), jsdom-disabled-button legs (the `disabled` attribute is the contract; the ref guards are proven), the substring-based copy guards, the log key that varies by joining kind (typed `string | null`), the layout side effects (the three views were seen at Hindi 1.5 only BEFORE the wrapper; after it, in three English screenshots).

**Adversarial round 4 (2026-11-29), and where the loop stops.** Two narrow reviewers: an Edge Case Hunter that built the full Skip / Pay / Confirm state table (utr × Confirm × Pay × Skip × status × `locked` × intent) and a records Auditor. The table found the machine sound except **one real defect, R52** (above) and two LOW items — Pay has no same-tick double-tap guard and stays live during the post-join wait on the Confirm path (W23; the first partly Story 3.6b's). The records Auditor found no code defect and ten record-precision problems, all fixed in this pass: the round-2 paragraph still asserted three claims round 3 overturned (now carrying dated notes); the roster's status suffix said "four things not observed" while the line lists seven (now seven — the Hindi `skip_policy_unavailable` line was added); the "7 PASS + 4" tally left out limits items 2, 4 and 8 state themselves; "seen on a device" was claimed for large-font layout that was seen only before the wrapper; the slow-join figures were last-frame lower bounds (the waits were about 4–13 s, not 4–10 s); "Skip is hidden until the status is read" was in none of AC 11, its annotation or the friction budget; W21 was called "pre-existing" flatly; W19's (d)–(f) and W13's trigger firing were only in `deferred-work.md`; two labels still said R1–R49 / "round 2". **The honest shape of this loop:** rounds 2, 3 and 4 each found ONE real defect in the same ~40-line Skip / Confirm state machine, and each was a consequence of the previous round's fix (R11 → R45 → R50 → R52). R52 has had no independent review beyond its own mutation proof; the machine has now been enumerated once, exhaustively, by a layer that found nothing else — the next look worth having is on a DEVICE (roster Row 59 (c), OWED), not another reading. *(2026-11-29, later: that device look RAN for R45 / R50 / R52 — Debug Log and v1.10; the wrapper at Hindi and at a large font scale is still OWED.)* *(Later still, 2026-11-29: that wrapper look RAN too — Debug Log and v1.11.)*

**Closing verification on the FINAL tree (2026-11-29) — one red run, then one green.** The tree gated is `HEAD 3ff898a1` plus the patches R1–R52, then still uncommitted in the working tree (55 changed files: 45 modified, 10 new — committed afterwards in the code commit `a99cd834`, which precedes the records commit carrying this paragraph); nothing was edited between the start of the gate and its end. **The first closing `ci:local` FAILED** (`test (unit)` and `integration-tests`): in the unit job one mobile file did not load (`Timeout calling "resolveId"`, the other 2,668 mobile tests passed) and admin reported timeouts; in the integration job the domain suite ran 5,791 s (a green run takes about 2–3 min) and 42 tests in 32 files failed — 31 of them "Test timed out", four with `23505` on `clause_versions`; the jobs suite also reported failures whose text I did not read. Three of the failing domain files are ones this story edited (`fee-bank-date-check`, `membership-check-approval`, `claim-fee-bank-date-policy-regression`); run ALONE, those and `membership-check-joining-token` passed (4 files, 84 tests, 7.6 s). **Cause: not proven.** The candidate the facts support: that container was seven hours old and had been through a `ci:local` I stopped mid-test (`TaskStop`), so it held that run's committed fixtures — the `23505`s fit it; machine load is the other candidate (this green run's own workers reached a load of 41, so load alone does not separate them). **The second run, on a FRESH `postgres:16.16-alpine` (`:5444`, 220 migrations, 0 rows in `clause_versions`), PASSED — `ci:local PASSED — 41 job(s) green`:** domain 570 files / 9,097 tests + 1 skip (the integration pass, 136 s), jobs 101 files / 2,417, api 259 files / 3,531 + 1 skip, mobile 133 files / 2,678, admin 116 files / 2,565. A green re-run after a red run is not the same evidence as one green run; the red is attributed to the container's state on the grounds above, not demonstrated. The container was stopped afterwards. This gate ran AFTER R52 and all the record corrections of round 4; the only edits since are this paragraph, the sprint-status ledger line and the v1.9 row, which state its result.

**Dismissed (53) — not listed one by one:** duplicates folded into the findings above are NOT counted here; these are the distinct issues dropped as false, decided, or noise — the refuted claims named above (attributes, double close, throwing audit, `dead_by`, rule (c), paid-event consumers, route shape); version-skew on the new required `feeOptional` / `submitted_on` (no shipped client calls `/status`; not in production); copy vagueness and the "Submit" jargon in words BigDev approved by name; the no-FK on `joining_submitted_event_id` (a documented DELIBERATE, the composite FK is for the bank path); "two readers disagree on a stream holding both events" (raw-seeded streams only); "go-live is gated by docs only" (merge ≠ go-live; roster Row 60 / row `6-39b`); the `/status` extra flag read; advisory lock without a `lock_timeout` (precedent); the test seam on `AppDeps` (precedent); exported mutable `Set`s; fixture clean-up and the shared flag-key constant; a flip landing between Submit's read and its append (a one-second window the cache already allows); an unconfigured flag silently meaning "optional" (that IS the ratified default); the "joined" wording and the long after-death sentence in approved staff words; story ids in OpenAPI descriptions; the dead `lockIn.data` branch and the duplicate `LockInGateStep` type (AC 13 pins it in `payment.tsx` on purpose); the card appearing without an announcement; the fixed-height buttons (the device pass saw one-line wrapping in both languages); the `(signup)` native header (already in deferred-work); a flip made mid-tick not seen until the next one (the memo is the spec's own rule).

**Round 5 (2026-11-29, `bmad-code-review`, BigDev: "3.17 on worktree" → "Chunk: server first") — the SERVER half only, at `HEAD 21d555da`
vs `891f5529`** (domain incl. `0220`, `apps/api`, contracts / api-client / events / i18n / openapi, `apps/jobs`, `governance_boundary.yaml`;
60 files, +4427 / −190). Three fresh-context layers (Blind Hunter, Edge Case Hunter, Acceptance Auditor with the load-bearing checklist);
each finding read in code before rating. ⛔ The mobile + admin half (pass 2) has ⛔ not been run. ⭐ No code defect survived: AC 1–10 and
AC 13 met on the server, invariants I1–I9 hold, checklist families 1–9 and 12 covered; both survivors are RECORD precision.

- [x] [Review][Patch] **R53 (medium; round 5, Acceptance Auditor; checklist family 10) — the capability-bar rationale says P4's readings R1–R3 are "NOT ratified", but `2026-11-28-527` ratified them** ("Part B is fine" — the readings `-525` recorded ⛔ ratified are now the Panel's). The text was written at `6d3530c9`, before `-527` (`3b011b14`), and never amended; its `adr:` line stops at `-526`; the words are pinned by the golden hash in `capability-bar.test.ts`, so the shipped artifact records a false ratification status. Fix: amend the clause to name `-527` (Part B) and add `2026-11-28-527` to `adr:`, re-pin the hash in the same commit [governance_boundary.yaml — the `joining_fee_required` entry, rule (b)] — ⭐ APPLIED 2026-11-29 (BigDev: "1"): the clause now reads "P4's readings R1-R3, built per -526 item 4; ratified by 2026-11-28-527 Part B, \"Part B is fine\" — amended 2026-11-29, code review R53"; `adr:` gains `2026-11-28-527 (Part B)`; `EXPECTED_BAR_HASH` re-pinned `923636c6…` → `4237543d…` with a dated comment (rationale text only — no rule, count, root or behaviour changed); `capability-bar.test.ts` 23/23, `governance-boundary:check` passed, `governance-boundary:test` 30/30
- [x] [Review][Patch] **R54 (low; round 5, Acceptance Auditor; checklist family 11) — the Policy-meaning sentence carries no pointer to `-527` Q1 A.** *"Your family can be helped unless you died on or before the day you pressed Submit"* matches what is BUILT (the 15-day wait at claim time is not built — row `6-39b`, roster Row 60), but it now contradicts ratified policy (a death in the first 15 days is not helped) and nothing beside it says so; the disclosure lives only in the round-1 family table above. Fix: a dated line under the sentence (ratified ≠ built; never rewrite the sentence) [this file — § Policy meaning (AI-10-1)] — ⭐ APPLIED 2026-11-29 (BigDev: "1"): a dated ⚠ line under the Panel-ruling amendment names `-527` Q1 A / Q2 A, row `6-39b` (`-528`) and roster Row 60; the sentence kept as written
- [x] [Review][Defer] **W24 (low; round 5, Edge Case Hunter) — W2 names `active-in-grace` only; a `lapsed-unpaid` member when the fee goes optional again also stays lapsed** (the scheduler's `if (!feeRequired) return` precedes every transition; Submit answers `lockInEntered: true` because `lapsed-unpaid` is in `LOCK_IN_OR_PAST`, changing nothing; the only way out is a paid `renewConfirm`). Same reachability as W2 — ⛔ unreachable until row `3-14` lets a member reach `active` — and the same Panel question when it lands: what such a member BECOMES [packages/domain/src/member/renewal-scheduler.ts — the `!feeRequired` early return; apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts `LOCK_IN_OR_PAST`] — deferred, not reachable today

**Round 5 dismissed (20), each read in code:** a global `joining_fee_required` version not refused in code (DL1 (c)'s own words — *"Rule (c) stays rationale + process (the global flip is already `super_admin`-only)"*; the same authority P4 names); the flip-authority hook returning on an unregistered key (the only `writeChain` write route is `/:flagKey/versions`, and its handler refuses an unregistered key with a 404 before any write); a flip landing inside the flag cache's window (≤ ~1 s with a real clock — TR13; dismissed in round 1); the stream-concurrency backstop answering `lockInEntered: true` without a marker (only a raw writer outside `enterLockIn` reaches it, and `enterLockIn` is the only producer); Submit's audit after the COMMIT "not best-effort" (`emitAuthAudit` is synchronous and returns void, the Confirm's own pattern); a payer judged by the Confirm day while optional (`-515` Q2 A / `-524`: a payer's Confirm is their Submit); a voluntary payer lapsable where a Submit-only joiner is not (deferred-work "Grace when the fee is made required" (i)–(ii)); a stream holding both joining kinds blocking the check (R24 / R47, fail-closed by design, no producer writes both); `fee_receipt_found`'s meaning (R34); the response `.superRefine`s failing after COMMIT (`evaluateLockInGate` returns `satisfied` exactly when `outstanding` is empty, and no consumer `.extend`s either schema); staged states meaning nothing for this flag (R8 / W11); `/status` defaulting to optional on a read error while Confirm defaults to required (I8 — each reader's stated rule); different connections for the flag read in the API and jobs (RLS lets the scoped jobs tx read its own and the global rows; the cache key carries the Pariwar); the dead-tx Day-0 marker (W19); test seeds writing version `2` (`DEFAULT_FLAG_VERSION` is 1); the Confirm-while-optional path writing no `submitted` audit line (the spec asks it of Submit only; audit context is hashed, `events_log` is the record); Submit answering 409 `fee_required` before the gate's `outstanding` (DL3's own order: terminal → lock-in-or-past → fee required → gate); and three small points (the fee-required state pre-read outside the lock writes nothing; `hashtext` collisions only serialise; `closeScopeTx` is a no-op the second time).

**Round 5, pass 2 (2026-11-29, BigDev: "2 then 1") — the CLIENT half, at `HEAD e392bb94` vs `891f5529`** (`apps/mobile`, `apps/admin`,
`packages/i18n`; 33 files, +2444 / −242). The same three layers; Edge Case Hunter and Acceptance Auditor read R1–R54 / W1–W24 first. AC 7
(console), AC 9 (client), AC 12 and AC 13's client edits met; AC 11 partly (R55, R57); every DL5 / DL6 / DL11 word matches its approved
text in en and hi.

- [x] [Review][Decision] **D4 — RESOLVED 2026-11-29 (BigDev: "1" → option 1, fix now) → patch R58. (medium; Acceptance Auditor; checklist family 13 (d)) — the outstanding list after "Continue without paying" is not spoken on TalkBack, and W21 defers it as "likely pre-existing".** The device re-pass heard the skip-error alert but not the list's `accessibilityLiveRegion="polite"` (two tries); the only leg pins the prop (`data-live`), which family 13 (d) rules is not delivery. The component is Story 3.6b's, but the Skip → outstanding STATE is this story's and AC 11 makes it reachable; W21's "pre-existing" reasoning (never tried on the Confirm path or the original build) does not cover it. Options: (1) fix now — announce the list once through `apps/mobile/lib/announce.ts` (TR12) when the Skip result sets it, a leg on the `announce` call, and an emulator check (`uiautomator events` / TTS-off recipe); (2) keep W21 as deferred (owner BigDev, trigger 11b.8 or the next change to `OutstandingSteps`) and record that the new state ships unannounced [apps/mobile/components/fee/FeePaymentBody.tsx `OutstandingSteps`; apps/mobile/app/(signup)/payment.tsx `setSkipOutstanding`]
- [x] [Review][Patch] **R58 (medium; from D4) — announce the outstanding list once when the Skip result sets it**, through `apps/mobile/lib/announce.ts` (TR12), with a leg on the `announce` call (red without the fix) and an emulator check that TalkBack speaks it; W21's Skip-path half is then closed by this patch (its "Go back" ellipsis half stays deferred) [apps/mobile/app/(signup)/payment.tsx `onSkip`; apps/mobile/components/fee/FeePaymentBody.tsx `OutstandingSteps`] — ⭐ APPLIED 2026-11-29 (BigDev: "1"): `onSkip` announces `payment.outstanding_intro` + the steps (comma-joined) once through `announce()`; `OutstandingSteps` gains `announced` (no live region when the caller announces; the Confirm path keeps its polite region); a leg in en + hi on the exact sentence, once, with no `data-live`, plus a negative control (a failed Skip announces nothing) — red on each of two mutants (the call removed; `announced` dropped); the emulator check RUN (Debug Log): one `TYPE_ANNOUNCEMENT`, and TalkBack spoke it once
- [x] [Review][Patch] **R55 (low; Edge Case Hunter + Acceptance Auditor + Blind Hunter) — the payment step's own `/status` read never reaches Home's cache, so "Finish joining" stays on Home where the fee is now required** (AC 11: "where the fee is required, it never shows"). The step calls `memberAuth.vyawasthaShulkStatus()` directly; only Submit's 409 invalidates the key (R12), and that branch is unreachable once the read says required (no Skip is drawn). Home's copy is 1 h fresh, 7 d persisted, no focus refetch. Fix: write the status the step reads into `vyawasthaShulkStatusKey` (`setQueryData`, under the effect's `active` guard) [apps/mobile/app/(signup)/payment.tsx — the status effect] — ⭐ APPLIED 2026-11-29: the status effect writes its answer to `vyawasthaShulkStatusKey` under `active`; two legs (a now-required answer replaces Home's stale optional copy — red without the line; a failed read writes nothing)
- [x] [Review][Patch] **R56 (low; Acceptance Auditor; family 10) — `FeePaymentBody`'s header (R44) says the `(fee)` screen's restructured body was not seen on a device; re-pass item 7 saw most of it** (the shared body, a UTR + Confirm → one receipt, Home within 1 s). Fix: name only what stays unobserved there — the same-tick guard and the busy spinner [apps/mobile/components/fee/FeePaymentBody.tsx header] — ⭐ APPLIED 2026-11-29: the header names what re-pass item 7 saw on `(fee)` and what it did not (its load-failed / loading views, the same-tick guard, the busy spinner)
- [x] [Review][Patch] **R57 (low; Acceptance Auditor; AC 11, family 13 (a)) — two AC 11 points rest on construction only:** (i) nothing pins `<JoiningFeeHomeCard />` between `<LockInClockWidget />` and `<RenewalStatusWidget />` on Home; (ii) the card test's tamagui `Button` mock drops `accessible`, so removing the CTA's `accessible={true}` stays green. Fix: a source-order pin on `(tabs)/index.tsx`, and forward `accessible` in the mock with a leg on it [apps/mobile/app/(tabs)/index.tsx; apps/mobile/tests/unit/joining-fee-home-card.test.ts] — ⭐ APPLIED 2026-11-29: the Button mock forwards `accessible`, both card CTAs assert `data-accessible="true"` (2 red without `accessible={true}`); a source pin that Home mounts each of the three tags exactly once, the card directly after the lock-in widget and before the renewal widget (red on a moved card and on an entry inserted between)
- [x] [Review][Defer] **W25 (low; Blind Hunter) — an unpaid member's lock-in widget still reads "Cover begins on" / "कवरेज प्रारंभ होने की तिथि"** (`lock_in.unlock_date_label`): only `lock_in.rationale` is swapped, and the copy test's `CARD_KEYS` (the no-promise guard) leaves the label out. The key is Panel-approved member wording already OPEN as deferred-work 3.13a-G2 (routed to row `3-14`: reword both keys in both languages, words to the Panel) — 3.17 adds the unpaid reader to that item, not a new wording [apps/mobile/components/lock-in/LockInClockWidget.tsx:111] — deferred, Panel-approved words owned by 3-14
- [x] [Review][Defer] **W26 (low; Edge Case Hunter; unproven — needs a lost response or a 500 after tx-1 commits) — a failed Confirm on `(fee)/joining-fee` invalidates nothing**, so Home keeps `paid: false` (card (a) and the unpaid widget line) for up to 1 h after the receipt may be stored, and a re-tap mounts a fresh intent whose same-UTR Confirm hits W12's unmapped violation — a second ₹110 is likely. W12's trigger ("first Pariwar made fee-required") does not cover this entry point, which exists while the fee is optional [apps/mobile/components/fee/FeePaymentBody.tsx — the Confirm catch; apps/mobile/app/(fee)/joining-fee.tsx] — deferred, unproven; homed with W12
- [x] [Review][Defer] **W27 (low; Edge Case Hunter) — a Skip or Confirm that resolves after the member pressed Back still runs `router.replace('/(tabs)')`** from whatever screen they are on (no mounted check; Back is not blocked while busy). The Confirm path had the same shape before this story; the join itself is real, only the navigation is wrong [apps/mobile/app/(signup)/payment.tsx `goHomeJoined`; apps/mobile/app/(fee)/joining-fee.tsx `onPaid`] — deferred, pre-existing shape

**Round 5 pass 2 dismissed (16), each read in code or the records:** Confirm then Skip in one frame (the server serialises both under the joining lock; whichever wins, the other answers lock-in-or-past — a stored receipt with a Submit join is a consistent outcome; Pay's same-tick gap is W23); Skip after paying without a UTR (W19 (e)); "Finish joining" looping back to Home (D1 / W10); `lockInEntered: false` with an empty `outstanding` (the R37 `superRefine` refuses that response); a Confirm failing after the UTR was edited showing no error (R52, by design); the payer's widget line while the status loads (W8); "optional" shown on an unreadable status, and "required again" (R10 / W19 (a); the fee is optional from the start everywhere, so "again" is true); two Homes on the stack (W6); card (a) for a withdrawn or removed member (withdrawal signs out; terminal members fail `LOCK_IN_OR_PAST`); a `submitted` preview with no Submit day (the R37 `superRefine` refuses it — the console shows its load error); a recorded check's outcome words following the current source (a joined member's source never changes — the joining event decides); "pressed Submit" in staff words, and "after the death" covering the same day (BigDev-approved DL11 / `-529` words; same-day was already in the pre-3.17 meaning); the copy test's self-literal checks (the `t()` assertions above them pin the values); the 50 ms negative control (R27's, a timing-bounded control); disabled Skip giving no reason (W12–W17).

## Dev Notes

### Traps

- **TR1 — The claim root cannot read the flag.** Any `import` of `feature-flags` under `packages/domain/src/claim` fails
  `governance-boundary`. If the fee half "needs the switch", the design is wrong — it needs the joining event (I2).
- **TR2 — The guard starts from `0219`, not `0212`.** Copying `0212`'s body silently drops `fee_date_source` and `fee_bank_date_id` from
  the guard with every test green except the catalog pin. Diff the bodies.
- **TR3 — The source DEFAULT is `'recorded'`.** A writer that forgets to set `'submitted'` writes a lie; DL9 (4) makes the DB refuse it —
  keep a leg that proves the refusal.
- **TR4 — `vyawastha_shulk_paid` is ALSO the renewal event** (`kind: 'renewal'`, grace/lapsed → active). The optional branch of DL2 replaces
  only the `pending-fee` arm; the renewal confirm and its `RENEWABLE_STATES` are untouched.
- **TR5 — Empty JSON body.** Fastify answers 400 to an empty body with `content-type: application/json`; the api-client's `call()`
  already sends `{}` on every non-GET, and the 400 leg in AC 3 is for a body WITH a key.
- **TR6 — The collision is not the guard.** The stream-version unique index fires only when two appends are uncommitted at once; a
  joining act that commits first is invisible to `getMemberStateAt(…, now)` and the second append lands at the new head with no 23505
  (F5). Serialise with the advisory lock and re-read with `getCurrentMemberState` BEFORE the gate. The SAVEPOINT catch of a 23505
  (without one the error aborts the whole tx — [[project_domain_limit_clamp_and_savepoint_retry]]) is a backstop only.
- **TR7 — Two "lock-in" readers disagree on length** only if the policy is resolved twice; resolve once in `enterLockIn` and pass the
  snapshot.
- **TR8 — The flag cohort.** `canary` / `rollout` with an empty cohort serve nobody; the per-Pariwar fee-required setting is a Pariwar-scoped version at
  `full`. The specs seed that row directly; the roster row (DL12) states the flip recipe.
- **TR9 — Contracts tests run outside `tsc`** ([[project_contracts_tests_outside_tsc]]): a new required response field breaks fixtures at
  runtime only — run the contracts suite.
- **TR10 — IST.** `istDateOf` on the event's `occurred_at`; never compare `Date` objects across the IST midnight; for DB-time ties use SQL
  ([[project_db_clock_ordering_tests_tie]], [[project_ist_vs_utc_test_date_window]]).
- **TR11 — The microcopy gate** scans admin code, test ids and comments: avoid "receipt" in new admin copy and test ids (use "payment").
- **TR12 — Mobile.** Tamagui `Button` text on one line ([[project_tamagui_button_text_one_line]]); announce through `apps/mobile/lib/announce.ts`
  only (lint fence); `useT()` fresh closure defeats memo ([[project_uset_fresh_closure_memo_trap]]); a route group is not part of the
  URL — check every new screen's path against the existing ones (`app-link-route-map.test.ts`'s header).
- **TR13 — The flag cache.** `FLAG_CACHE_TTL_MS = 5_000`, in-process, keyed on `flag::pariwar::<1-second bucket>`: with a real clock a
  read is at most ~1 s stale, but under a FIXED test clock every read shares one bucket and sees the first value for 5 s. Seed the
  version row before the first read, or call `clearFlagCache()` after a flip.
- **TR14 — A flag read in a scope transaction.** A SQL failure leaves Postgres at `25P02` even when JS catches it, so a "read error ⇒
  required" inside tx-2 or the Submit tx becomes a 500. Read on `deps.serviceDb` before the transaction (the API), or under a named
  SAVEPOINT (the job).
- **TR15 — The switch is named for the NON-default.** `joining_fee_required`: `enabled: true` means the fee is REQUIRED; the default
  (`enabled: false`) is optional. Name every local `feeRequired`; `feeOptional` exists only as `!feeRequired` at the status boundary.
  One inverted read sends every member down the wrong path with every gate green — give each reader a leg in both states.

### What this story does NOT do

- Change the dev seed's lock-in length (30, provisional — BigDev "3 A"); provisioning real Pariwars at 15 days is a go-live leg.
- Make the fee required anywhere; the Board's rulebook amendment; counsel's questions (go-live does not wait on them — BigDev "2 B").
- `-515` Q3 A's grace for free members when the fee is re-required, or a grace measured from the moment it is made required (F12, DL7 — recorded,
  owned elsewhere, DL12).
- A recorded "fee optional from / to" fact per Pariwar (needed only if the Panel rules O3 wide — a follow-up row).
- A lock-in check on the claim side (F16 — pre-existing for payers; an observation, told to the Panel).
- The gap, where the fee is required, that a `pending-fee` member who leaves the wizard cannot return (F7 — recorded; fixing it changes today).
- The lock-in expiry producer (row `3-14`); field-worker pay, the 30-day rule, the F3 report (rows `13-5`, `13-4`); the assisted draft
  (row `13-9`, which reads this row's switch: *"pays (or, if Story 3.17's switch is on, continues without paying)"* — read now as "while
  the fee is optional", i.e. `joining_fee_required` off; DL12's dated line).
- Change the fee amount (global env `VYAWASTHA_SHULK_AMOUNT_INR`), the claim door's code, the family's words, or any rule where the fee is required.

### Previous story intelligence

- **6.39a** (landed; `-510`, `-511`): planned this row's table change (G14, TR13) — the one-way CHECK, the constant, the guard rebuild.
  Its review rounds found: "no log line" legs need a captured `logStream` with a positive control; drizzle's query error carries
  parameters into the 500 log (keep values out of params where it matters); grep the OLD meaning after any decision change.
- **6.39** (landed): the fee half reads only the stored outcome at the gate (keep it so); `same_day` counts as after (`-473` Q1).
- **3.15** (landed): `payment.tsx`'s Reference Code box was removed (DL6) and the confirm contract is `.strict()`; the assisted step's
  attribution window closes when the member leaves `pending-fee` — Submit closes it too.
- **3.8** (landed): the renewal scheduler and its seeded-stream tests are the pattern for Task 6; its `(renewal)/payment.tsx` is the
  out-of-wizard payment precedent (a copy of the signup body; its own group layout; invalidates `['member','renewal-status']`).
- **10.8 / 10.23** (landed; `-069`, `-070`, `-089`): the capability-bar admission shape (author-committed, un-attested-pending until
  ratified) and Panel-only enablement of 10.23's imposition flag — O1, O4.

### Git intelligence

`891f5529` (BMad 6.9.0 → 6.10.0, tooling only); `cebf532d` / `c4057c41` (`-523`: rows 6-27e, 13-4, 13-9 notes); `2a8794c1` / `14c50434`
(`-522` and its records — this story's F4 A / F5 B). The last code on the paths this story touches is 6.39a's (`0219`, the bank-date
writer and list).

### Latest technical information

No library is added or upgraded. Use the repo's pinned Drizzle, Fastify, Zod, Expo Router and TanStack Query versions and their existing
patterns; ⛔ `npx skills update` or BMad v7 ([[feedback_stay_on_bmad_v6]] — note the repo now carries BMad 6.10.0 by BigDev's own commit).

### Project Structure Notes

- Migrations: `packages/domain/migrations/NNNN_kebab.sql` + `meta/_journal.json`; snapshots frozen at `0020`.
- Member flag seams live in `apps/api/src/modules/<module>/…-seam.ts`; jobs read flags under a SAVEPOINT.
- Mobile routes are Expo Router groups under `apps/mobile/app/`; copy in `packages/i18n/locales/{en,hi}/common.json` (flat keys).
- ⚠ Variance: the Submit route lives in the `vyawastha-shulk` module though it is not a payment — because that module owns lock-in entry
  (one `enterLockIn`). If BigDev prefers a `joining` module, the helper moves to `packages/domain/src/member` and both modules call it.

### References

- Epics: `_bmad-output/planning-artifacts/epics.md` — Story 3.17 block; Architectural Freeze Boundaries (row 2: event-derived lifecycle —
  this story adds an event, it does not change the property).
- Sprint change proposal: `_bmad-output/planning-artifacts/sprint-change-proposal-2026-11-21-registration.md` (the 3.17 section).
- Panel notes: `trustee-panel-routing-note-2026-11-21-registration-fee-optional.md` (RULED), `trustee-panel-routing-note-2026-11-27-sitting-follow-ups.md`
  (F4, F5), `trustee-panel-routing-note-2026-10-31-6-39-fee-date-and-family-told.md` (`-473`).
- Decisions: `-482` item 5, `-515` (incl. R4), `-522`, `-473`, `-472` DL12, `-474`, `-476`, `-510`, `-511`, `-512`, `-513`, `-424`,
  `-430`; capability-bar precedents `-069`, `-070`, `-088`, `-089`, `-097`, `-098`.
- PRD (`_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`): FR-1, FR-1A, FR-8 (lock-in trustee-adjustable), FR-84;
  Architecture §1.14 (member lifecycle states).
- Stories: `6-39-…md`, `6-39a-…md` (G14, TR13, DL1), `3-15-…md`.
- Code: as cited in F1–F16.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.17 on worktree`, 2026-11-28.

### Debug Log References

- 2026-11-28, BigDev (design correction, before Task 0.2's full answers): *"Setting per pariwar will be shipped on, that is fee will be
  optional from start."* / *"if we have to make several design change let me know, I will decide"* / on the seven design changes put:
  *"1 A, 2 B"* and *"3 A, 4 as recommended, 5 yes, 6 yes, 7 yes"* — 1 A the switch named `joining_fee_required`, off = optional;
  2 B go-live does not wait on counsel; 3 A a payer's Confirm is their Submit while optional, fee-required specs seed the switch on;
  4 the read-error behaviours as recommended; 5 no grace or reminders unless the fee is required; 6 the finish-joining card by default;
  7 the Panel note reworded. DL1–DL13 and O1–O6 otherwise still await Task 0.2.
- 2026-11-28, BigDev, to the nine remaining Task 0.2 questions (the review date 2027-12-31; DL3 A — the `vyawasthaShulk` module; DL4
  the Pariwar's clause; DL6 A — card (a) built now; the DL5 / DL6 member words approved, Hindi reviewed before merge; DL11's six staff
  changes approved; DL10 A — reuse `no_fee_receipt`; O1 A — admitted un-attested-pending; P1 / P2 / P3 / P5 built on A pending the
  Panel): *"all as recommended"*. Recorded as author-commit `2026-11-28-524`, committed ALONE (`004f4ddf`).
- 2026-11-28, BigDev: *"note sent, Hindi is fine"* — the Task 0.5 note SENT (a dated SENT line, `7a7e61b2`; channel, time and exact
  text not recorded; awaiting ruling); the Hindi of DL5 / DL6's member keys REVIEWED and approved as drafted (AC 11's Hindi review).
- 2026-11-28, the Panel's ruling relayed by BigDev: *"by DR and KB / P4 - superadmin, P2 A, P1 A, P3 A, P5 A, P6 A"* — recorded as
  Trustee-ratified `2026-11-28-525` (`8c884733`), the note's RULED block `8be093f8`. BigDev's build choices on it: *"1 A, 2 A, 3 A, 4 A"*
  — 1 A the Super Admin-only rule enforced in code; 2 A the grace warning in the flag's description; 3 A the dev seed left at 30;
  4 A P4's readings R1–R3 built, told to the Panel next.
- 2026-11-28, Task 0.1 (dev start): `git fetch origin` — `origin/main` still `891f5529` (no rebase; F1–F16 stand). Numbers: migration
  journal top `0219` (so `0220` is free); decision log newest `-525` → `-526` taken by the author-commit below; `MEMBER_EVENT_TYPES` 25;
  `FLAG_DEFAULTS` 6, `count: 6`; ledger letters `28a`–`28i` used (`28b`, `28d` on `story/6-27e-…`) → `28j`. Every ref with commits since
  2026-11-20 not on `origin/main` checked: only this branch and `story/6-27e-…` (which touches none of the story's paths). Confirmed:
  (I3) the reducer's `pending-fee` arms are the only joining arms, so a SECOND joining event on replay (from `lock-in`) is identity;
  (DL1) `loadGlobalActorGrants` is exported from `apps/api/src/modules/rbac/index.ts`, importable by the feature-flags routes; (DL1 (c))
  no seed or migration writes a `feature_flag_versions` row, so no global version exists to cover the new key; (DL6 (b)) the `(signup)`
  layout is a bare `Stack` whose only chrome is the progress header — pushed from Home, `/(signup)/payment` opens as the group's only
  screen and back pops the group (by code reading; the device pass confirms). AC 13 (vii) list: `apps/api/tests/integration/vyawastha-shulk/vyawastha-shulk.spec.ts`
  (joins through the confirm) and `apps/jobs/tests/member-renewal-lifecycle.test.ts` (the renewal tick). Others that name `grace_entered` /
  the confirm (`renewal.spec.ts` — the RENEWAL confirm, untouched by DL2; `state.test.ts`, `withdrawal.test.ts`, the moderation tests,
  `intake-door.spec.ts`, `identity-validation.spec.ts`, `validity-cache.spec.ts`, the nominee specs, `_death-report-fixture.ts`) seed
  streams directly and never meet the switch.
- 2026-11-28, the joining-wait note RULED (relayed by BigDev: *"the Panel ruling is here by DR and KB / for the joining wait at claim
  time routing / Q1 A, Q2 A, Q3 A / Part B is fine."*) — recorded as Trustee-ratified `2026-11-28-527` (`3b011b14`): a death within the
  joining wait is ⛔ helped (the build owed before go-live — roster Row 60, its row BigDev's); covered from the 16th day; new family
  words to the Panel first; Part B fine — `-525` P4's readings R1–R3 (built here) are the Panel's. This story's scope is ⛔ changed: F16
  is now a ruled, owed build elsewhere; the Policy-meaning sentence still omits "once your lock-in has passed" until it is built.
- 2026-11-28, governance before code: `-525` Consequence 1 left the enforcement to BigDev; his *"1 A, 2 A, 3 A, 4 A"* recorded as
  author-commit `2026-11-28-526`, committed ALONE (`bd108690`).

- 2026-11-28, the build (Tasks 1–9), observations recorded as they happened:
  - **Mutation runs (each RED, then restored):** the advisory lock removed + the bounded state read restored ⇒ all three AC 5 race legs
    RED with *"expected 2 to be 1"* (two joining events — TR6 reproduced exactly); the switch polarity inverted in the seam ⇒ 16 of 42
    `vyawastha-shulk` legs RED; the per-Pariwar flip preHandler removed ⇒ the Pariwar Admin leg RED; the payment step offering the button
    where the fee is required ⇒ the required leg RED. The unchanged renewal test, before its fee-required seed, went RED too (⛔ grace
    without the reader) — the default path working.
  - ⚠ **NOT run — the drop-one-line guard mutation against the live DB** (Task 4 / AC 8): the auto-mode permission classifier refused
    the DDL twice — a mutant `CREATE OR REPLACE FUNCTION` on the throwaway container, and the same inside `BEGIN … ROLLBACK`. Not worked
    around. What stands instead: the catalog pin reads the LIVE function and names every column by construction (green, the new column
    included), and the `0219 → 0220` function bodies diff to exactly one added line. A deferred item records it; BigDev asked.
    - ✅ **2026-11-28 — RUN** (BigDev: *"let's go with option 1"* — a project-local permission rule for `psql` against a throwaway
      container on :5443, added to the main checkout's git-ignored `.claude/settings.local.json`, the settings this session loads).
      Fresh `postgres:16-alpine`, migrated to `0220`. (1) The pin's own check as SQL inside `BEGIN … ROLLBACK`: the real guard → no
      column missing; the guard with the `0220` line dropped → `joining_submitted_event_id` missing; after the rollback → none. (2) The
      mutant COMMITTED on the throwaway DB, both policy-regression specs run: **4 RED** — the catalog pin (*"claim_membership_checks_reject_mutation
      is missing joining_submitted_event_id"*), the by-name pin, and both owner-UPDATE legs (the UPDATE went through, ⛔ refusal); 47
      green. (3) `0220`'s real function re-applied: **51 / 51 green**. Container stopped. AC 8's mutation leg is MET.
  - ⚠ **One domain run hit the shell's `DATABASE_URL` (`:5432`, BigDev's local dev DB)**, ⛔ the test container: `pnpm vitest run` in
    `packages/domain` inherited it (1653 red — that DB lacks `0220`). Integration specs that own-commit will have left test rows there;
    nothing was dropped or altered. Every other run named its URL explicitly (`:5441`, then `:5442`) or unset it.
  - ⚠ **A peer session wrote into this worktree:** the routing note `trustee-panel-routing-note-2026-11-28-joining-wait-at-claim-time.md`
    appeared untracked at ~18:30 and this session's `git add -A` swept it into `fa4c15c1` (the "dev started" commit); the peer then
    committed its revision `eeec6947`. The note is therefore ⛔ "committed alone". History ⛔ rewritten (another session commits to this
    branch); raised with BigDev. Later commits staged by explicit path.
    - **2026-11-28 — RE-WRITTEN (BigDev: *"yes rewrite the fa4c15c1"*):** the branch was rebuilt from `bd108690` — the "dev started"
      commit WITHOUT the note (`a858454e`, was `fa4c15c1`), then the note ALONE at the peer's final text with the peer's own message
      (`62e1c15e`, was `eeec6947`), then the later commits cherry-picked; the final tree is byte-identical to the old head (`git diff`
      empty). Backup branch `backup/3-17-pre-rewrite-2026-11-28` (old head `d28a1ed4`). Old → new: `ec963a82`→`6d3530c9`,
      `0f3b4366`→`d0ac0316`, `9cc389b4`→`6966b68c`, `a612731a`→`feb6a93b`, `a376b37c`→`697373e7`, `ed0b9d78`→`ae70e137`,
      `f5635130`→`058a3e58`, `a3d88386`→`68209dcb`, `38fe835f`→`6dea8b70`, `1da5dd5a`→`2920121e`, `a88f14d6`→`0dbbbeff`,
      `d28a1ed4`→`abd75709`. Cited hashes re-pointed. Unpushed — nobody else held the old commits.
  - **`ci:local` (Task 10 / AC 15)** on a FRESH throwaway container (`postgres:16-alpine`, :5442, DB `twt_dev`, migrated to `0220`):
    40 of 41 jobs green, `integration-tests` included; `friction-budget` RED on AC-4 (member-facing files touched, ledger not) → the
    Story 3.17 disposition added (`friction-budget.md`, docs only), `pnpm friction:check` then green. OpenAPI re-emitted and
    `contracts-determinism` green; the `apps/api` unit suite (source fence) green after the event and rule edits.
  - **The device pass (AC 12; roster Row 59 (c)) — RUN 2026-11-28** (BigDev: *"run on emulator and record it in memory, no need to ask
    for emulator pass"*), Android emulator `Pixel_9`, a fresh dev-client build of this branch (`expo prebuild` + `run:android
    --no-bundler`), Metro serving this tree (a code-only marker proved in the served bundle), the API on a throwaway `postgres:16-alpine`
    container (:5442). Members made through the REAL OTP + signup routes, then seeded to `pending-fee` with the four gate facts and the
    Pariwar's 30-day clause. Per screen:
    - **Home, fee optional, `pending-fee` (member A):** the "Finish joining" card — title, body, "Open the last step"; ⛔ lock-in widget.
      Opens the payment step (back arrow present). ⚠ Opened from Home the step shows a native header titled **"(signup)"** (the group
      name) above "Step 8 of 8" — observed, deferred-work.
    - **The payment step, optional:** `payment.intro_optional`, today's Pay / UTR / Confirm block, then "Continue without paying" and its
      hint — each on one line. Pressed: `member.joining_submitted` + `member.lock_in_entered`, `lock-in`, 30 days, ⛔ receipt (read in the
      DB).
    - ⭐ **FINDING, FIXED (`0dbbbeff`):** back on Home the "Finish joining" card was STILL shown, even after a relaunch — the card opened
      the step from Home, so Home's fee-status and lock-in reads were cached (and persisted to MMKV, `staleTime` 1 h), and the step went
      home without invalidating them. Fixed: both the Submit and the Confirm paths invalidate both keys first (a leg per path, red
      without it). Re-run with a fresh member (C) on the fixed bundle: straight after Submit, Home showed the lock-in widget with
      `lock_in.rationale_unpaid` and the "Membership fee" card directly after it; "Finish joining" gone.
    - **`(fee)/joining-fee` (member C):** header "Membership fee", intro "You joined without paying…", the shared body, ⛔ wizard chrome,
      ⛔ "Continue without paying". A UTR + Confirm: one receipt, ⛔ new event (lock-in-or-past); back on Home the card was gone and the
      widget showed today's `lock_in.rationale` — ⛔ restart.
    - **TalkBack (Google TTS disabled, speech read from TalkBack's log; focus moved with TAB / D-pad):** "Finish joining. Heading" ·
      "Open the last step. Button. Opens the last step of joining." · "Continue without paying. Button. Finishes joining without paying
      the fee. You can still pay later." · "Membership fee. Heading" · "Pay the fee. Button. Opens the payment screen for the membership
      fee." — each new button speaks its label and hint.
    - **Hindi (member A, language switched in the app):** the widget's `lock_in.rationale_unpaid` and the card's title, body and button
      each render in Devanagari on one line.
    - **The fee REQUIRED** (a Pariwar-scoped `joining_fee_required` at `full` seeded while member B's step was open): pressing "Continue
      without paying" showed `payment.skip_unavailable` in red, the button gone and today's intro back; ⛔ written (B `pending-fee`, two
      events). A fresh login: Home shows ⛔ "Finish joining" card.
    - ⚠ Observed, pre-existing: the deep link `twtp05://payment` opens the RENEWAL payment screen (two route files share `/payment`).
    - Teardown: TalkBack off, Google TTS re-enabled, the temporary seed script deleted (never committed), `android/` removed, the
      container stopped.
  - **The device RE-PASS on the PATCHED build — RUN 2026-11-29** (BigDev's standing instruction: run it yourself; the first pass predates the
    code-review patches). Android emulator `Pixel_9`; a fresh dev-client build of the patched working tree (Gradle 1m13s, warm); Metro serving
    it — the served bundle held `invalidateJoiningReads` (9), `skip_error_generic` (4), `payment-scroll`, `clearVyawasthaShulkStatusCache`,
    `outcomeResetToken` and the new strings; the API on a throwaway `postgres:16.16-alpine` (:5445), behind a scratchpad pass-through proxy
    that could HOLD or FAIL one request kind while the rest stayed live (`kill -STOP` freezes the status and the intent read together, and the
    api-client has no timeout, W15). Members through the REAL OTP + `signup/create`, seeded to `pending-fee` with the four gate facts and a
    30-day clause. Eleven items: **none failed** — items 5, 6 and 7 passed outright; each of the other eight carries a limit stated in its own line (items 1, 2, 3, 4, 8, 9, 10, 11). ⚠ Built from the working tree as it stood BEFORE R45 / R50 (a failed Confirm bringing Skip back) and BEFORE the full-screen layout wrapper: items 1–11 exercised NEITHER; the wrapper was seen afterwards in three English, font-scale-1.0 screenshots (the A/B below), and R45 / R50 on no device. Per item:
    - **1 — the ready view, fee optional** (opened from Home's "Finish joining" card; the wizard was not reachable by adb): the intro shows
      only AFTER the status is read (R10 — with the status held there is no intro and no Skip; released, both appear); Pay, UTR, Confirm,
      "Continue without paying" + hint; every BUTTON on one line in English and Hindi (the hint is a paragraph and wraps to two). Skip (Hindi):
      `member.joining_submitted` v3 + `member.lock_in_entered` v4, `lock-in`, 30 days, 0 receipts; Home within 1 s with the lock-in widget and
      the "Membership fee" card, ⛔ "Finish joining".
    - **2 — the two views never seen before:** (a) LOAD-FAILED (the real API's 503 `vyawastha_shulk.unconfigured`): title, "Payment isn't
      available right now…", Try again, Continue without paying + hint — English, Hindi, Hindi at font scale 1.5, and with an outstanding
      list: the whole footer on screen — no CONTROL clipped (the "Go back" LABEL is cut with an ellipsis at Hindi 1.5, finding D) — and Skip WORKS from there. (b) LOADING (the proxy held only the intent): spinner + Skip +
      hint PRESENT and reachable at each size (a screenshot each — the button was not PRESSED in this view); font 1.3 / 1.5; the READY view at Hindi 1.5 with an outstanding list scrolls and "Go back" is reachable at the end.
    - **3 — exclusion (R1):** one typed UTR character → Skip disabled (a tap sent no request); cleared → enabled. Submit held 13.8 s → Skip
      busy, Pay and Confirm disabled, a second tap sent no second request; two taps in one adb command → exactly ONE Submit. ⚠ LIMIT: adb
      taps are ≥100 ms apart, so this proves the busy/disabled guard; the SAME-TICK ref guard is proven by the unit leg only.
    - **4 — the skip-path words (R2):** a network reset, a synthesized 503 `fee_switch_unavailable` and a synthesized 503
      `lock_in.policy_unavailable` → the NEW skip lines (Hindi: the generic line only — the Hindi `skip_policy_unavailable` line was NOT seen on a device); never "Your payment is saved" / "payment".
    - **5 — outstanding list + the "Go back" hint (R40, R13):** the list and the button; TalkBack read the new hint, English and Hindi, as
      drafted; "Go back" lands on Home with the SAME "Finish joining" card (W10, reproduced).
    - **6 — a member who has paid keeps Skip (R11 withdrawn):** the optional intro unacknowledged, Skip joins them, receipts stay 1.
    - **7 — the `(fee)` screen:** header + H2 "Membership fee" (W16), intro, the shared body, no Skip; a UTR + Confirm → one receipt, no new
      event; Home within 1 s, the card gone, the widget on the payer's line.
    - **8 — TalkBack** (TTS off, speech read from logcat): "Continue without paying. Button. Finishes joining without paying the fee. You
      can still pay later." spoken ONCE — the visible hint text is NOT a separate focus stop; the skip error "… Alert" announced once; Skip in
      flight speaks "…, busy". ⚠ Those two lines were read from logcat during the pass; the raw capture was not kept (screenshots only). The outstanding list's live region was NOT heard (finding C).
    - **9 — the session clear (R3):** the `signOut` path has NO UI control except withdrawal ("Leave TWT"), so the REFRESH-REJECTED path (one of
      R3's four) was driven (a shortened token expiry and a 401 on refresh through the proxy). The persisted query cache (MMKV
      `twt-p0-5`, read by `run-as`; a positive control first) held A's `lock-in-status` and `vyawastha-shulk-status` before, and NEITHER
      key in any snapshot after the clear; B's Home before its own data showed no widget and no card, after it B's own "Finish joining".
    - **10 — the fee required:** a Pariwar-scoped `joining_fee_required` at `full` seeded while the step was open → Skip answered 409, the
      red `payment.skip_unavailable`, the button gone, today's intro back, nothing written; Home shows no "Finish joining" card (R12), nor
      after a fresh login. NOT-CONSTRUCTIBLE: opening the step fresh in the required world (the card is hidden; `twtp05://payment` opens the
      renewal screen).
    - **11 — the bounded wait (R6):** with Home's refetches held 27.8 s after Submit's 200, the step still showed the spinner at +2 s and Home
      was showing at +3 s with the STALE "Finish joining" card; after the release it corrected itself within 3 s (W13, as recorded).
    - **Findings of the pass:** (A) after a successful Skip the app stayed on the spinner for about 4–13 s from Submit to Home in four members of the long session (about 4 s, 6 s, 13.0 s and 10.2 s — the notes' 10.3 s and 7.8 s are the LAST frames still on the spinner) — UNATTRIBUTED, see the A/B below;
      (B) the short views floated as a lighter panel inside a darker screen and the ready view ended in a darker band — FIXED (a full-screen
      wrapper in the theme background), re-seen below; (C) the outstanding list's polite live region spoke nothing on TalkBack after the Skip
      result while the alert did, and (D) "Go back" ellipsizes at Hindi 1.5 (a fixed-height one-line button) — both LIKELY pre-existing (the component is 3.6b's) but UNPROVEN: C was seen on the Skip path only, and neither the Confirm path nor the original build was tried — W21; (E) the
      persisted cache still holds `active-contribution` and `renewal-status` after the clear — W20; (F) no sign-out control. Method traps
      added to the memory notes.
  - **The A/B timing on a COLD-BOOTED emulator (2026-11-29)** — the same dev client served from the PATCHED tree (:8081) and from a detached
    ORIGINAL `HEAD` worktree (:8082), interleaved, a fresh member and a real login per trial, a plain API (no proxy), host-clock-aligned
    screen hashing: Submit-200 → Home **patched 2.46 s mean (2.31–2.70), original 2.38 s mean (2.30–2.47)**, n = 5 each, pair differences +73,
    +129, +356, +3, −159 ms — no consistent sign. Both trees show the same ~1.1 s frozen-spinner stretch after the status GETs finish (≈30 ms,
    so the 2 s cap never governed); both rose equally to ≈3.4 s under host CPU stress. Device memory stayed in one envelope (MemAvailable
    479–577 MB over the 15 trials; 766 MB at boot). **The A/B found NO patched-vs-`HEAD` difference on a cold boot and did NOT reproduce the 4–13 s** — which four members showed in the first pass's LONG session (about 4 s, 6 s, 13.0 s and 10.2 s, Submit to Home, on a degrading emulator): a cold-boot, `pm clear`-per-trial run cannot test a long-session effect, and the comparator `HEAD` already awaited the invalidations (the pre-story baseline `891f5529` replaced Home at once), so what the run shows is that the BOUND did not make it worse. The cause stays UNATTRIBUTED (a loaded Mac and a quickboot restore were the untested candidates) — W22. The patched tree's three views were also read edge to edge: ONE uniform background colour in loading,
    load-failed and ready (the old darker band is gone) — in English at font scale 1.0 only.
  - The fixture for a Submit at a chosen instant RAW-inserts the joining event (the stream is append-only and the projector stamps the DB
    clock — the joining-receipt spec's G3 posture); `members.state` is ⛔ read by the check.

  - **The device pass for R45 / R50 / R52 — RUN 2026-11-29** (BigDev: *"run the emulator pass for R45, R50 and R52"*; the first re-pass above predates all three). Build under test: `HEAD 18209ef2` (code `a99cd834`), tree clean; Metro served the live tree and the served bundle was checked before any tap — `confirmFailed` (3), `utrPending` (3), the R52 guard `utrRef.current.trim() === attempted` (1, with `attempted` defined and sent), `payment-scroll` (2). Android emulator `Pixel_9`, cold-booted (`-no-snapshot`), the dev client left by the first pass (JS-only changes since, so no Gradle build), English, font scale 1.0, TalkBack off; the API on a throwaway `postgres:16.16-alpine` (:5445, 220 migrations) on :3100 behind the scratchpad pass-through proxy on :3000 that can HOLD or RESET one request kind; four members through the REAL OTP + `signup/create`, seeded to `pending-fee` with nominee, medical and T&C facts and a 30-day lock-in clause; the fee optional (the shipped default); the payment step opened from Home's "Finish joining" card. Skip's and Confirm's state was read from the accessibility tree (`enabled`), not from a screenshot — see finding H.
    - **R45 (member 1):** a UTR typed → Skip `enabled=N` (R1). Confirm, its request reset by the proxy → the red line "We couldn't complete your payment just now. Please try again." and Skip `enabled=Y`.
    - **R50 (a) (member 1), from that state:** Skip with `submit` reset → Confirm's line is cleared (R13) and Skip's own "We couldn't finish joining just now. Please try again in a moment." shows, with Skip still `enabled=Y` and the UTR still typed. The rules lifted → Skip again → the server's 200 (172 ms), member `lock-in`, 0 receipts; Home shows "30 days remaining", "Cover begins on 29 December 2026" and the fee card "You joined without paying" — ⛔ "Finish joining" (a dump taken before Home's refetch landed showed the STALE card, W13).
    - **R50 (b) (member 2):** a UTR typed → Skip `enabled=N`; "Pay via UPI" (no UPI app on the emulator → `payment.error_generic` on screen) → Skip STILL `enabled=N` with the error showing.
    - **R52 (member 2):** UTR A typed; Confirm HELD by the proxy 41.6 s → Confirm "busy", Skip `enabled=N`, the field editable (cursor in it); edited to B while held; the held request reset → Confirm `enabled=Y`, the field B, Skip `enabled=N`, and ZERO failure-text matches in the tree; Confirm on B, reset in turn → the red line and Skip `enabled=Y`.
    - **Server truth:** all four members `lock-in` after their Skips.
    - **Not observed:** the wrapper at Hindi and at a large font scale (the OWED look narrows to this); TalkBack on these states; the wizard path; the fee-required world; the Hindi `skip_policy_unavailable`; the same-tick guards (adb taps are ≥100 ms apart). The "red under the old logic" proofs for R45 / R50 / R52 stay the unit mutation proofs — the old build was not re-run on a device.
    - **Findings:** (G) ONE Skip → Home wait of about 65 s in four Skips: on member 1's retry `submit` answered 200 in 172 ms (04:36:28.974 UTC) but Home's refetches came at 04:37:34, and the app's UI thread skipped about 1,150 frames in that minute (`Choreographer`) against 3–5 events a minute before — the first app process after the emulator's cold boot. NOT reproduced: the three later Skips took 52, 48 and 40 ms from the response to Home's refetches, one of them the exact same sequence (a UTR, a failed Confirm, a failed Skip, the retry). Two causes I proposed were TESTED and are NOT supported: my own `uiautomator dump` (it started at +6 s when Skip was already busy, and the jank began at the tap) and a retry straight after a failed Skip. UNATTRIBUTED — a dated note on W22. (H) a DISABLED Skip looks exactly like an enabled one: its fill is `(217, 217, 217)` in all five screenshots compared pixel by pixel, enabled and disabled alike, and Confirm's `(20, 20, 20)` is the same in both of its states — only `accessibilityState` differs, so a member who types a UTR and taps Skip sees a live-looking button that does nothing, with no line saying why; app-wide (these buttons are not dimmed when disabled), not this story's patch — a dated note on W14.
    - **Teardown:** the container stopped, the API / proxy / Metro stopped, the emulator killed, the temporary seed file (`apps/api/seed-r52-untracked.ts`) deleted — never committed; no `android/` created; `git status` empty.

  - **The OWED wrapper look at Hindi and a large font scale — RUN 2026-11-29** (BigDev: *"run it now"*). Same build as the R45 / R50 / R52 pass: `HEAD ca1e047a`, code `a99cd834` unchanged since; the served bundle again 21,291,111 bytes with `confirmFailed` (3), `utrPending` (3), the R52 guard (1) and `payment-scroll` (2). Same stack (throwaway `postgres:16.16-alpine` :5445, 220 migrations; API :3100 behind the proxy :3000; Metro :8081) and a cold-booted `Pixel_9`; TalkBack off. The app language was switched to Hindi at font scale 1.0 (the login and language screens' tap coordinates only hold there), THEN `font_scale` 1.5 (the activity restarts), and the card and buttons were tapped by resource id from the accessibility tree. Members: `9840000001` (every gate fact) and `9840000002` (no nominee), through the real OTP + `signup/create`.
    - **Ready view (member 1):** heading, a four-line intro, "UPI से भुगतान करें", the UTR field, "भुगतान की पुष्टि करें" and Skip each on one line; the screen scrolls (about 214 px) and at the end the Skip hint (two lines) is fully on screen; Skip `enabled=Y`.
    - **Load-failed view** (the proxy answering the intent with a synthesised 503 `vyawastha_shulk.unconfigured`): the title, "भुगतान अभी उपलब्ध नहीं है…", "पुनः प्रयास करें", Skip and its two-line hint, all on screen.
    - **Loading view** (the intent request held): a spinner, Skip `enabled=Y` and its hint, all on screen. **Skip was PRESSED from this view** (the first pass never pressed it from loading): `submit` 200 in 99 ms, Home's refetches 42 ms later, the member `lock-in` with 0 receipts, Home showing the lock-in widget ("30 दिन शेष") and the fee card — ⛔ "Finish joining".
    - **Outstanding-steps list (member 2, no nominee):** Skip → `submit` 200 in 46 ms, the member STAYS `pending-fee`; the list reads "आपकी सदस्यता शुरू होने से पहले कुछ पिछले चरण अभी पूरे होने बाकी हैं: • नामिती घोषणा"; the "Go back" button is fully on screen and reachable at the end of the scroll with room below it. Its visible label is cut with an ellipsis ("…वाप…"; the accessibility text is the full "इस चरण को ठीक करने के लिए वापस जाएँ") — finding D / W21 again, unchanged by the wrapper.
    - **The background, measured:** the page colour is `(247, 247, 247)` at six heights from the top to the bottom edge in all five screenshots — no darker band, no floating panel.
    - **Not observed:** font scale 1.3 (not repeated; 1.5 is the larger); the same four views in English at 1.5; TalkBack on these views; the wizard; the fee-required world; the Hindi `skip_policy_unavailable` line; the same-tick guards. Seen in passing and NOT this story's: the "Sahyog Drives" tab label is cut with an ellipsis at Hindi 1.5.
    - **Teardown:** font scale restored to 1.0, the container / API / proxy / Metro stopped, the emulator killed, the temporary seed file deleted — never committed; no `android/`; `git status` empty.
  - **The device check for R58 (round 5, from D4) — RUN 2026-11-29** (BigDev: "1" on the patches; R58 names an emulator check). Build under test: the round-5 patch in the working tree on `HEAD e392bb94`; Metro served the live tree and the served bundle (21,293,256 bytes) was checked before any tap — the `announce` call with `payment.outstanding_intro` (1), `announced: true` (1), the R55 `queryClient.setQueryData(…vyawasthaShulkStatusKey, status)` (1). Android emulator `Pixel_9`, cold-booted (`-no-snapshot`), the installed dev client (JS-only changes), English, font scale 1.0; the API on :3000 against a throwaway `postgres:16.16-alpine` (:5445, freshly migrated); one member through the REAL OTP + `signup/create`, seeded `pending-kyc → pending-fee` (`member.kyc_manual_fallback`) with ⛔ nominee, medical or T&C facts — so Skip answers 200 with three outstanding steps; the fee optional (the default); the step opened from Home's "Finish joining" card.
    - **Leg 1, TalkBack OFF (`uiautomator events`):** Skip pressed → the list on screen ("A few earlier steps still need to be completed before your membership can start:" · Nominee declaration · Medical disclosure · Terms & Conditions acceptance) and EXACTLY ONE `TYPE_ANNOUNCEMENT`, text *"A few earlier steps still need to be completed before your membership can start: Nominee declaration, Medical disclosure, Terms & Conditions acceptance"* — the app sends it, once.
    - **Leg 2, TalkBack ON, Google TTS disabled (speech read from TalkBack's log):** enabling TalkBack left the step on screen this time (focus on Back); Skip pressed again → ONE speech line at 12:15:44.615, the same sentence with one trailing U+00A0 (`announce()`'s repeat marker — the second announcement in the session, so TalkBack did ⛔ drop it as identical); ⛔ a second reading of the list (the list carries no live region now). ⇒ **the Skip-path list is HEARD** — the re-pass's finding C (silent) is closed for this path.
    - **Server truth:** two `submit` requests; the member stays `pending-fee`; its stream `member.signup_initiated`, `member.kyc_manual_fallback` — Skip with outstanding steps writes nothing.
    - **Not observed:** Hindi on the device (the Hindi sentence is pinned by the unit leg through the real `t()`); speech ON with a listener; the Confirm path's list (unchanged — Story 3.6b's polite region, W21's remaining half); R55 on the device (a now-required fee needs a Super Admin flip — the unit leg, red without the fix, is its proof); R57 is source / unit only.
    - **Teardown:** TalkBack off (`enabled_accessibility_services` null, `accessibility_enabled` 0), Google TTS re-enabled and the default engine, font scale 1.0; the container, API and Metro stopped, the emulator killed, the temporary seed file (`apps/api/seed-r58-untracked.ts`) deleted — never committed; no `android/`.

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created (create-story 2026-11-28, at `891f5529`).
- **Built (Tasks 0–9):** `-526` committed alone first (BigDev's "1 A, 2 A, 3 A, 4 A"). The switch `joining_fee_required` (off = the
  fee optional) with its capability-bar entry (`count: 7`, attested `-525` P6 A) and a Super Admin-only per-Pariwar flip (`flipAuthority`
  + a preHandler, 403 `feature_flag.super_admin_only`). The event `member.joining_submitted` (26 types). ONE `enterLockIn` for the
  Confirm and Submit — an advisory lock + an unbounded re-read serialise the joining act; Submit's route, contract, client method, audit
  after the COMMIT; `/status` `feeOptional`; the payer's Confirm joins by Submit while optional, by today's event where required or when
  the switch is unreadable. Migration `0220` (the guard from `0219`'s body + one line). `readJoiningAct` and the claim's fee half by the
  day of Submit (IST), ⛔ receipt, ⛔ bank date; the finance list drops such a check, the writer refuses it, `no_fee_receipt` reloads.
  Renewal: ⛔ grace / expiry / reminder while optional, a read error skips that Pariwar, read once per Pariwar per tick. Mobile: the
  payment body extracted and shared, the optional step (the button in all three views), `(fee)/joining-fee`, the two home cards, the
  widget's line, 13 keys en + hi. DL11's staff words. DL12's records and roster Row 59.
- **Tests added:** `flip-authority.spec.ts` (3), `fee-optional.spec.ts` (16), `membership-check-submitted.spec.ts` (6),
  `membership-check-joining-act.spec.ts` (5), the two policy-regression specs (+7), `renewal-fee-switch.spec.ts` (2),
  `member-renewal-fee-optional.test.ts` (4), reducer legs (3), capability-bar legs (2), the admin reload leg (1), mobile
  `fee-optional-payment-step` (9), `joining-fee-home-card` (11), `fee-optional-copy-resolves` (14). Existing tests edited only by AC 13's
  kinds: (i) the two count pins; (ii) the two golden hashes re-pinned; (iii) `submitted_on` in three preview fixtures; (iv) the DL11
  strings in the seven named files; (v) none needed beyond the vocabulary widening (the tuples are read from the constants); (vi) the
  `referenceCode` pin extended to the body; (vii) `vyawastha-shulk.spec.ts` and `member-renewal-lifecycle.test.ts` seed the fee required.
- **Correction, 2026-11-28 (code review of Story 3.17, BigDev's apply-all; the "Tests added" bullet above is left as written):** its
  `fee-optional-payment-step` (9) is the count before the device-pass fix `0dbbbeff` (that file, as of `0dbbbeff^`, has 9 `it(` legs); the
  fix added a 10th — the leg "device-pass finding — joining (Submit OR Confirm) invalidates Home's fee-status and lock-in reads BEFORE going
  home" — so at HEAD `3ff898a1` the file has 10 legs, not 9. `joining-fee-home-card` (11) stands: the file has 10 `it(` sites, one of them
  a two-row loop ("the fee REQUIRED ⇒ never", "pending-kyc … ⇒ never"), i.e. 11 test cases. `fee-optional-copy-resolves` (14) stands: 13 key
  legs plus 1 negative leg. Counted from the committed files (`git show HEAD:…`); the other counts on that bullet were not re-counted here.

### File List

- `_bmad-output/implementation-artifacts/3-17-joining-and-renewal-fee-optional-switch.md` (modified)
- `_bmad-output/implementation-artifacts/deferred-work.md` (modified)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modified)
- `_bmad-output/planning-artifacts/architecture.md` (modified)
- `_bmad-output/planning-artifacts/epics.md` (modified)
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` (modified)
- `apps/admin/src/api/hooks.ts` (modified)
- `apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx` (modified)
- `apps/admin/src/modules/claim-verification/i18n-en.ts` (modified)
- `apps/admin/src/modules/helpline-claims/i18n-en.ts` (modified)
- `apps/admin/src/modules/identity-checks/i18n-en.ts` (modified)
- `apps/admin/tests/cycle-freeze-page.test.tsx` (modified)
- `apps/admin/tests/fee-bank-dates.test.tsx` (modified)
- `apps/admin/tests/helpline-claim-page.test.tsx` (modified)
- `apps/admin/tests/identity-checks.test.tsx` (modified)
- `apps/admin/tests/later-approval-warnings.test.tsx` (modified)
- `apps/admin/tests/membership-check.test.tsx` (modified)
- `apps/api/src/audit/audit-sink.ts` (modified)
- `apps/api/src/context.ts` (modified)
- `apps/api/src/modules/claims/claims.membership-check.handlers.ts` (modified)
- `apps/api/src/modules/claims/membership-check-required-message.ts` (modified)
- `apps/api/src/modules/feature-flags/routes.ts` (modified)
- `apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts` (new)
- `apps/api/src/modules/vyawastha-shulk/handlers.ts` (modified)
- `apps/api/src/modules/vyawastha-shulk/joining-fee-seam.ts` (new)
- `apps/api/src/modules/vyawastha-shulk/routes.ts` (modified)
- `apps/api/tests/integration/_joining-fee-flag.ts` (new)
- `apps/api/tests/integration/_setup.ts` (modified)
- `apps/api/tests/integration/claims/membership-check-required-routes.spec.ts` (modified)
- `apps/api/tests/integration/claims/membership-check-submitted.spec.ts` (new)
- `apps/api/tests/integration/claims/membership-check.spec.ts` (modified)
- `apps/api/tests/integration/feature-flags/flip-authority.spec.ts` (new)
- `apps/api/tests/integration/vyawastha-shulk/fee-optional.spec.ts` (new)
- `apps/api/tests/integration/vyawastha-shulk/vyawastha-shulk.spec.ts` (modified)
- `apps/jobs/src/member-renewal-lifecycle.ts` (modified)
- `apps/jobs/tests/member-renewal-fee-optional.test.ts` (new)
- `apps/jobs/tests/member-renewal-lifecycle.test.ts` (modified)
- `apps/mobile/app/(fee)/_layout.tsx` (new)
- `apps/mobile/app/(fee)/joining-fee.tsx` (new)
- `apps/mobile/app/(signup)/payment.tsx` (modified)
- `apps/mobile/app/(tabs)/index.tsx` (modified)
- `apps/mobile/app/_layout.tsx` (modified)
- `apps/mobile/components/fee/FeePaymentBody.tsx` (new)
- `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` (new)
- `apps/mobile/components/fee/useVyawasthaShulkStatusQuery.ts` (new)
- `apps/mobile/components/lock-in/LockInClockWidget.tsx` (modified)
- `apps/mobile/components/lock-in/useLockInClockQuery.ts` (modified)
- `apps/mobile/tests/unit/assisted-step-render.test.ts` (modified)
- `apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts` (new)
- `apps/mobile/tests/unit/fee-optional-payment-step.test.ts` (new)
- `apps/mobile/tests/unit/joining-fee-home-card.test.ts` (new)
- `docs/launch-gate-inventory/inventory-roster.md` (modified)
- `friction-budget.md` (modified)
- `governance_boundary.yaml` (modified)
- `openapi/v1.yaml` (modified)
- `packages/api-client/src/index.ts` (modified)
- `packages/contracts/scripts/emit-openapi.ts` (modified)
- `packages/contracts/src/claims/fee-bank-date.ts` (modified)
- `packages/contracts/src/claims/membership-check.ts` (modified)
- `packages/contracts/src/payments/vyawastha-shulk.ts` (modified)
- `packages/contracts/tests/claims-membership-check.test.ts` (modified)
- `packages/domain/migrations/0220_claim-membership-check-submitted.sql` (new)
- `packages/domain/migrations/meta/_journal.json` (modified)
- `packages/domain/src/claim/errors.ts` (modified)
- `packages/domain/src/claim/fee-bank-date-persist.ts` (modified)
- `packages/domain/src/claim/fee-bank-date-read.ts` (modified)
- `packages/domain/src/claim/membership-check-persist.ts` (modified)
- `packages/domain/src/claim/membership-check-read.ts` (modified)
- `packages/domain/src/feature-flags/registry.ts` (modified)
- `packages/domain/src/member/events.ts` (modified)
- `packages/domain/src/member/renewal-scheduler.ts` (modified)
- `packages/domain/src/member/state.ts` (modified)
- `packages/domain/src/schema/claim_membership_checks.ts` (modified)
- `packages/domain/tests/feature-flags/capability-bar.test.ts` (modified)
- `packages/domain/tests/integration/claim/membership-check-joining-act.spec.ts` (new)
- `packages/domain/tests/integration/member/renewal-fee-switch.spec.ts` (new)
- `packages/domain/tests/integration/rls/claim-fee-bank-date-policy-regression.spec.ts` (modified)
- `packages/domain/tests/integration/rls/claim-membership-check-policy-regression.spec.ts` (modified)
- `packages/domain/tests/member/life-events-markers.test.ts` (modified)
- `packages/domain/tests/member/personal-event-assertion.test.ts` (modified)
- `packages/domain/tests/member/state.test.ts` (modified)
- `packages/events/src/registry.ts` (modified)
- `packages/i18n/locales/en/common.json` (modified)
- `packages/i18n/locales/hi/common.json` (modified)

(Records outside the build: `.decision-log.md` gained `-526`. ⚠ `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-28-joining-wait-at-claim-time.md` is a PEER session's file — ⛔ this story's; swept into the old `fa4c15c1`, now committed ALONE (`62e1c15e`) after the history rewrite; see the Debug Log.)

**Added by the code review (2026-11-28 / 29) — the patches R1–R52 and the records they touched** (files not listed above):

- `apps/admin/src/modules/marketplace/i18n-en.ts` (modified)
- `apps/admin/tests/marketplace-derive.test.ts` (modified)
- `apps/api/tests/unit/joining-fee-seam.test.ts` (new)
- `apps/jobs/tests/member-renewal-cron-wrapper-live.test.ts` (new)
- `apps/jobs/tests/member-renewal-fee-reader.test.ts` (new)
- `apps/mobile/components/fee/invalidate-joining-reads.ts` (new)
- `apps/mobile/lib/session-context.tsx` (modified)
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts` (new)
- `apps/mobile/tests/unit/invalidate-joining-reads.test.ts` (new)
- `packages/contracts/tests/payments-vyawastha-shulk.test.ts` (new)
- `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts` (modified)
- `packages/domain/tests/integration/claim/membership-check-approval.spec.ts` (modified)
- `packages/domain/tests/integration/claim/membership-check-joining-token.spec.ts` (new)
- `packages/domain/tests/member/joining-submitted-payload.test.ts` (new)
- `packages/events/tests/member-registry-coverage.test.ts` (new)

The patches also edited files already listed above (e.g. `apps/mobile/app/(signup)/payment.tsx`, `apps/mobile/components/fee/FeePaymentBody.tsx`, `packages/domain/src/claim/membership-check-persist.ts`) — see the Review Findings for what and why.

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-28 | v1.0 | Created (`bmad-create-story 3.17`, own worktree off `origin/main` `891f5529`): rulings `-515` / `-522` as the specification; DL1–DL13 and O1–O4 proposed for Task 0.2; Policy meaning written; ⛔ code. |
| 2026-11-28 | v1.1 | Validated (`bmad-create-story validate 3.17`, BigDev: "all"; three fresh-context verifiers, top findings spot-checked at the pin; 33 applied; then a fix-diff review of the patch — 21 of the pass's own defects fixed, among them AC 13's missing `fee-bank-dates.test.tsx`, the finish-joining card keyed on `state === 'pending-fee'`, three more console lines, and no eligibility promise in the new lock-in key). Serialise the joining act (advisory lock + unbounded re-read — the stream-version collision is not a guard, F5 / TR6); lowest-version joining event, fail closed only on one of each type; flag API as built (`FlagDecision`, ⛔ `source`), read outside the scope tx (TR14), `{ pariwarId }` context, the global tier (DL1 (c)), cache TTL (TR13). R4 quoted in full — O3 now a NARROWING routed; new O5 (after switch-off) and O6 (family words); O1 in the `-069` shape; O4 ON and OFF the Panel's; O2 the Panel's; F16 (the claim side does not check the lock-in) and the Policy-meaning sentence reworded; the §0 split, ⛔ "the Panel's own words". DL11 widened to every false staff line (console, label, gate maps, API) and the decisions that approved them; the skip button in the payment step's early-return views; `(fee)/joining-fee.tsx`; the finish-joining card; the widget's status query; ⛔ `joiningFeePaid` / `fee_judged_by`; DL7 injected from `apps/jobs`; AC 13 completed. ⛔ Code, ⛔ decision entry. |
| 2026-11-28 | v1.2 | BigDev's design correction (Debug Log): the fee OPTIONAL FROM THE START — the switch renamed `joining_fee_required` (off = optional; every flag defaults off), its enablement rules turned round (requiring the fee again is the Panel's act), the payer's Confirm a Submit by default with fee-required specs seeding the switch (AC 13 (vii)), read errors as recommended (`/status` → optional; Submit → 503; Confirm → today's event; renewal → skip), no grace or reminders unless required, the finish-joining card by default, go-live not waiting on counsel (`-522` C1 superseded for it; `-482` item 5's default superseded); TR15; title, banner, I1, I8, DL1–DL8, DL12, DL13, ACs 1–4, 10–14 and Tasks amended. ⛔ Code, ⛔ decision entry. |
| 2026-11-28 | v1.3 | Task 0.2–0.5 done: BigDev's "all as recommended" recorded (Debug Log); author-commit `2026-11-28-524` committed ALONE (`004f4ddf`); the Panel note `trustee-panel-routing-note-2026-11-28-optional-fee-switch-open-points.md` committed alone, ⛔ sent; `deadBy` 2027-12-31. ⛔ Code. |
| 2026-11-28 | v1.4 | The Panel RULED the note (`2026-11-28-525`, DR + KB): P4 the Super Admin (the Panel's own answer), P1 A, P2 A, P3 A, P5 A (15 days), P6 A (attested) — O1–O6 discharged, I4 and AC 7 as ruled, the Policy-meaning sentence amended (P2 A). BigDev "1 A, 2 A, 3 A, 4 A": `FlagDefault.flipAuthority` + a Super Admin-only preHandler on the flip route (AC 1's legs, Task 1); the grace warning in the flag's description; the dev seed left at 30 (a deferred item); R1–R3 built. Roster legs (b), (e), (f) MET; (d) every real Pariwar at 15 days. ⛔ Code. |
| 2026-11-29 | v1.9 | Code review (`bmad-code-review`; BigDev: "chunk all 5 in parallel", "apply every patch", "run adversarial review on patches applied once done"): 15 read-only reviewers on five chunks → 192 raw findings → 103 distinct; D1–D3 resolved by BigDev; patches R1–R52 applied (two WITHDRAWN by the fix-diff review: R11, R25's admin half); FOUR adversarial rounds on the patch diff — rounds 2, 3 and 4 each found one real defect in the same Skip / Confirm state machine (R45, R50, R52), each a consequence of the previous fix; the live-database legs RUN on a throwaway `postgres:16.16-alpine` (mutation proofs for R5 / R9 / R18 / R24 / R28 / R30; R50 and R52 proven red under the old logic); the closing `ci:local` on the final tree: 41 / 41 on its SECOND run (the first, on a container polluted by a run I stopped mid-test, failed 2 jobs on timeouts — cause unproven); the device pass RE-RUN (11 items, none failed) on a build that PREDATES R45 / R50 / R52 and the layout wrapper — those are on no device (OWED, roster Row 59 (c)); the 4–13 s Skip → Home wait seen in a long session was A/B-tested and NOT reproduced — unattributed (W22); 23 deferrals (W1–W23); AC 11 and DL11 annotated. Status review → in-progress → **done**. Open: the device look above; whether R41 / D3 want a decision-log entry (BigDev's). |
| 2026-11-29 | v1.10 | Device pass for R45 / R50 / R52 RUN on the emulator (BigDev: "run the emulator pass for R45, R50 and R52"), on `HEAD 18209ef2`'s JS with the served bundle checked first: a failed Confirm brings Skip back (R45); a failed Skip after it, and a failed Pay with a UTR typed, leave Skip enabled / off as designed (R50); a UTR edited while Confirm is in flight, then Confirm failing, keeps Skip off with no stale failure line, and a failing new UTR brings it back (R52). Debug Log entry; roster Row 59 (c), W14 and W22 dated notes; the wrapper at Hindi / a large font scale stays OWED. Two new facts, neither a patch defect: one 65 s Skip → Home wait seen once in four Skips, not reproduced, unattributed (W22); disabled buttons look enabled app-wide (W14). Status unchanged: **done**. |
| 2026-11-29 | v1.11 | The OWED wrapper look RUN on the emulator (BigDev: "run it now"): the payment step's four views at Hindi, font scale 1.5 — ready (scrolls; the Skip hint fully reachable), load-failed (503 on the intent), loading (intent held; Skip PRESSED from here: joined, `lock-in`, 0 receipts) and the outstanding-steps list (no nominee: stays `pending-fee`; "Go back" reachable) — nothing clipped but the known "Go back" label ellipsis (W21, unchanged); the page colour measured `(247, 247, 247)` top to bottom in all five screenshots. Supersedes v1.10's "the wrapper at Hindi / a large font scale stays OWED". Records only; no code. Status unchanged: **done**. |
| 2026-11-29 | v1.12 | The staff-label amendment (R41 / D3) gets its own decision entry (BigDev: "staff-label wording (R41/D3) gets own .decision-log.md entry"): [`-529`](../../.decision-log.md#decision-2026-11-29-529) — an author-commit, committed ALONE at `56969c33`: the `pending-fee` staff label reads "Identity step done, joining not finished" on the identity-check detail and the marketplace status picker; supersedes `-524` item 9's identity-check line (the author's) — no Trustee-ratified text; the marketplace wording "Waiting for the joining fee" is in no entry of the log, so nothing is superseded for it. Recorded AFTER the code (`a99cd834`) — AC 14's order was not kept for this amendment, and the entry says so. Answers the OPEN in the DL11 amendment and in the Review Findings (dated pointers). Records only; no code. Status unchanged: **done**. |
| 2026-11-29 | v1.13 | Code review round 5 (`bmad-code-review`, BigDev: "3.17 on worktree" → "Chunk: server first" → "1"), the SERVER half at `HEAD 21d555da`: three fresh-context layers, 23 distinct findings read in code — ⛔ no code defect; 2 record patches APPLIED (R53 — `governance_boundary.yaml` said P4's readings R1–R3 were "NOT ratified" though `-527` Part B ratified them: clause and `adr:` amended, `EXPECTED_BAR_HASH` re-pinned; R54 — a dated line under the Policy-meaning sentence naming `-527` Q1 A and row `6-39b`), 1 deferred (W24 — a `lapsed-unpaid` member when the fee goes optional again, W2's other half; in `deferred-work.md`), 20 dismissed. ⏳ The mobile + admin half (pass 2) NOT yet reviewed. Status unchanged: **done**. |
| 2026-11-29 | v1.14 | Code review round 5, pass 2 (BigDev: "2 then 1", "1", "1"), the CLIENT half: 1 decision (D4 → option 1, fix now), 4 patches APPLIED — R58 (Skip's outstanding list spoken once through `announce()`; the emulator check RUN: one announcement, TalkBack spoke it once), R55 (the step's status read written to Home's cache), R56 (a stale header comment), R57 (two AC 11 proof gaps pinned) — every new leg red on its mutant; 3 deferred (W25 → 3.13a-G2, W26 with W12, W27); 16 dismissed. Mobile 133 files / 2,682 tests, typecheck, eslint, microcopy green. Status unchanged: **done**. |
| 2026-11-28 | v1.8 | The guard's drop-one-line mutation RUN (BigDev: option 1 — a `psql` permission rule): 4 legs RED on the mutant, 51 / 51 green on the real guard; AC 8 fully met. |
| 2026-11-28 | v1.7 | The branch history re-written (BigDev): the peer's routing note now committed ALONE; hashes re-pointed (Debug Log). The joining-wait note RULED (`-527`: Q1 A, Q2 A, Q3 A, Part B fine) — recorded; ⛔ scope change here. |
| 2026-11-28 | v1.6 | The device pass RUN on the emulator (Debug Log): every AC 12 screen and TalkBack seen; one finding fixed (`0dbbbeff` — the step invalidates Home's reads before going home); Task 10 done → `review`. |
| 2026-11-28 | v1.5 | Dev (`bmad-dev-story 3.17`): `-526` committed alone; Tasks 0–9 built and tested; `ci:local` on a fresh container 40/41 then friction-budget green after its disposition; ⏳ open: the device pass (AC 12) and the drop-one-line guard mutation — Status stays `in-progress`. |
