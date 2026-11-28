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

Status: review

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
  - The fixture for a Submit at a chosen instant RAW-inserts the joining event (the stream is append-only and the projector stamps the DB
    clock — the joining-receipt spec's G3 posture); `members.state` is ⛔ read by the check.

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

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-28 | v1.0 | Created (`bmad-create-story 3.17`, own worktree off `origin/main` `891f5529`): rulings `-515` / `-522` as the specification; DL1–DL13 and O1–O4 proposed for Task 0.2; Policy meaning written; ⛔ code. |
| 2026-11-28 | v1.1 | Validated (`bmad-create-story validate 3.17`, BigDev: "all"; three fresh-context verifiers, top findings spot-checked at the pin; 33 applied; then a fix-diff review of the patch — 21 of the pass's own defects fixed, among them AC 13's missing `fee-bank-dates.test.tsx`, the finish-joining card keyed on `state === 'pending-fee'`, three more console lines, and no eligibility promise in the new lock-in key). Serialise the joining act (advisory lock + unbounded re-read — the stream-version collision is not a guard, F5 / TR6); lowest-version joining event, fail closed only on one of each type; flag API as built (`FlagDecision`, ⛔ `source`), read outside the scope tx (TR14), `{ pariwarId }` context, the global tier (DL1 (c)), cache TTL (TR13). R4 quoted in full — O3 now a NARROWING routed; new O5 (after switch-off) and O6 (family words); O1 in the `-069` shape; O4 ON and OFF the Panel's; O2 the Panel's; F16 (the claim side does not check the lock-in) and the Policy-meaning sentence reworded; the §0 split, ⛔ "the Panel's own words". DL11 widened to every false staff line (console, label, gate maps, API) and the decisions that approved them; the skip button in the payment step's early-return views; `(fee)/joining-fee.tsx`; the finish-joining card; the widget's status query; ⛔ `joiningFeePaid` / `fee_judged_by`; DL7 injected from `apps/jobs`; AC 13 completed. ⛔ Code, ⛔ decision entry. |
| 2026-11-28 | v1.2 | BigDev's design correction (Debug Log): the fee OPTIONAL FROM THE START — the switch renamed `joining_fee_required` (off = optional; every flag defaults off), its enablement rules turned round (requiring the fee again is the Panel's act), the payer's Confirm a Submit by default with fee-required specs seeding the switch (AC 13 (vii)), read errors as recommended (`/status` → optional; Submit → 503; Confirm → today's event; renewal → skip), no grace or reminders unless required, the finish-joining card by default, go-live not waiting on counsel (`-522` C1 superseded for it; `-482` item 5's default superseded); TR15; title, banner, I1, I8, DL1–DL8, DL12, DL13, ACs 1–4, 10–14 and Tasks amended. ⛔ Code, ⛔ decision entry. |
| 2026-11-28 | v1.3 | Task 0.2–0.5 done: BigDev's "all as recommended" recorded (Debug Log); author-commit `2026-11-28-524` committed ALONE (`004f4ddf`); the Panel note `trustee-panel-routing-note-2026-11-28-optional-fee-switch-open-points.md` committed alone, ⛔ sent; `deadBy` 2027-12-31. ⛔ Code. |
| 2026-11-28 | v1.4 | The Panel RULED the note (`2026-11-28-525`, DR + KB): P4 the Super Admin (the Panel's own answer), P1 A, P2 A, P3 A, P5 A (15 days), P6 A (attested) — O1–O6 discharged, I4 and AC 7 as ruled, the Policy-meaning sentence amended (P2 A). BigDev "1 A, 2 A, 3 A, 4 A": `FlagDefault.flipAuthority` + a Super Admin-only preHandler on the flip route (AC 1's legs, Task 1); the grace warning in the flag's description; the dev seed left at 30 (a deferred item); R1–R3 built. Roster legs (b), (e), (f) MET; (d) every real Pariwar at 15 days. ⛔ Code. |
| 2026-11-28 | v1.8 | The guard's drop-one-line mutation RUN (BigDev: option 1 — a `psql` permission rule): 4 legs RED on the mutant, 51 / 51 green on the real guard; AC 8 fully met. |
| 2026-11-28 | v1.7 | The branch history re-written (BigDev): the peer's routing note now committed ALONE; hashes re-pointed (Debug Log). The joining-wait note RULED (`-527`: Q1 A, Q2 A, Q3 A, Part B fine) — recorded; ⛔ scope change here. |
| 2026-11-28 | v1.6 | The device pass RUN on the emulator (Debug Log): every AC 12 screen and TalkBack seen; one finding fixed (`0dbbbeff` — the step invalidates Home's reads before going home); Task 10 done → `review`. |
| 2026-11-28 | v1.5 | Dev (`bmad-dev-story 3.17`): `-526` committed alone; Tasks 0–9 built and tested; `ci:local` on a fresh container 40/41 then friction-budget green after its disposition; ⏳ open: the device pass (AC 12) and the drop-one-line guard mutation — Status stays `in-progress`. |
