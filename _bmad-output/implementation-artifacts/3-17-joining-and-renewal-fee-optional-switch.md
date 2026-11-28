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
RULED — `2026-11-27-515` Q1 B, Q2 A, Q3 A and `2026-11-27-522` F4 A, F5 B. The switch's MECHANISM is the author's by the Panel's own
words (`-515`: "The switch's mechanism (per Pariwar, default "fee required") stays the author's"); so are the screens' words, the
event, the table change, the staff words and the order of the build (DL1–DL13 — BigDev at Task 0.2). Three items are put to BigDev at
Task 0.2 with a §0 reading each, because each COULD be the Panel's (O1 the capability-bar attestation, O3 the scope of F4 A's
"everyone", O4 who may turn the switch on); none blocks the build — each is built on the reading stated, and if BigDev routes one, the
note is written from the template, alone, and the build waits only for that item's leg.

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS: ⛔ claimed by this file. Read at the pin: migration journal top `0219_claim-fee-bank-dates` (so `0220` is the next IF still free);
decision log newest `-523`; `MEMBER_EVENT_TYPES` 25 entries; `FLAG_DEFAULTS` 6 keys and `governance_boundary.yaml` `count: 6`. Task 0.1
re-reads every one across EVERY ref and worktree (`git for-each-ref refs/heads refs/remotes` + each `.claude/worktrees/*`) immediately
before use, and again before each commit ([[feedback_story_validate_footguns]] #70 (f)).

PRIVATE TEXT: the Niyamavali lives in the git-ignored `docs/legal/` copy. This tracked file cites its sections BY NUMBER and states them
in its own words — ⛔ paste ([[project_legal_corpus_private_repo_split]], footgun #67 (h)).
-->

# Story 3.17: The Joining and Renewal Fee Can Be Made Optional — a Per-Pariwar Switch, Built Off

Status: ready-for-dev

> ⭐ **The Panel no longer gates the build** (`-515` Consequence 1). The epics heading's "Stays Off Until the Panel Rules" is history: the
> Panel RULED on 2026-11-27 (`-515` Q1 B, Q2 A, Q3 A; `-522` F4 A, F5 B). The switch still **ships OFF**. Turning it ON in a Pariwar is a
> separate act that waits on this build and on counsel's fee-free footing question (`-522` Consequence 1; deferred-work's counsel item
> (4)) — the Board's rulebook change may FOLLOW (F5 B).

## Story

As a teacher who might be put off by a fee,
I want to be able to join and stay a member of my Pariwar without paying the ₹110, for as long as the Trust keeps the fee optional,
so that cost does not keep me — or my family's help — out.

## The rulings and records this story builds on

| Source | Type | What it binds here |
|---|---|---|
| `2026-11-27-515` Q1 B | Trustee-ratified | *"Both optional until you decide otherwise."* — *"A person who presses Submit without paying is a member after the same 15-day wait from that day; paying stays possible at any time; nobody loses their membership for not renewing."* |
| `2026-11-27-515` Q2 A | Trustee-ratified | *"The day they pressed Submit, judged like the fee date"* — *"⛔ drive if they submitted on or after the day of death"*; accepted cost: a member who submitted in the morning and died that evening gets no drive. |
| `2026-11-27-515` Q3 A | Trustee-ratified | If the fee is later made required, a free member gets *"the same 3-month grace a renewing member gets"*; *"if they do not, their membership lapses as a renewal would"*. ⚠ Unreachable today (Consequence 2) — see F12 / DL7. |
| `2026-11-27-515` Supersedes | Trustee-ratified | `-424` Q1 (b), `-430` Q1, `-473` Q1 are superseded *"for any time the fee is optional (the switch ON in a Pariwar), and only then"*; while OFF they stand unedited; *"⛔ backfill — a claim decided under them stays decided."* |
| `2026-11-27-515` (mechanism) | Trustee-ratified text | *"The switch's mechanism (per Pariwar, default "fee required") stays the author's."* |
| `2026-11-27-515` told lines 1–4 | ⛔ ratified (⛔ objected) | (1) switch built and off; (2) a member can always pay voluntarily; (3) someone who never pressed Submit is still not a member — the door refuses them as today; (4) the rulebook needs the Board's amendment. Information, not a ruling ([[feedback_told_line_must_not_carry_panel_choice]]). |
| `2026-11-27-522` F4 A | Trustee-ratified | *"While the fee is optional, everyone is judged by the day of Submit"* — *"paying, or paying late, never changes it"*; cost: *"A payment made after the death is kept as a gift, not a reason to help."* It rules `-515` R4 — whose question was about *"a member who paid voluntarily but late"* (scope: O3). |
| `2026-11-27-522` F5 B | Trustee-ratified | *"The fee may be made optional now;"* *"the Board's change follows."* |
| `2026-11-27-522` Consequence 1 | author's | Switch ON waits on *"the switch being built (with F4 A in its rule) and on counsel's fee-free footing question."* |
| `2026-11-21-473` Q3 B | Trustee-ratified | A family refused because the fee came after the death is told *"the person was not a member of the Trust when they died"* — the one general reason. Reused unchanged for a Submit-day refusal (DL8). |
| `2026-11-21-482` item 5 | author-commit | Built meanwhile: a per-Pariwar switch whose default is "fee required" — exactly today's behaviour. |
| `2026-11-27-510` Consequence 3 | author-commit | This row and 6.39a touch the same table and guard; *"whichever lands second rebuilds the guard from the other's function body"* — 6.39a landed, so **3.17 starts from `0219`'s body**. |
| `2026-11-21-476` | author-commit | The deny-guard staff line is the author's words (DL11 amends it by a new author-commit). |
| Niyamavali §2.1 (c), §2.2, §2.3 | rulebook, ⛔ ratified ([[feedback_niyamavali_rulebook_not_spec]]) | §2.1 (c) makes paying the fee a condition of membership; §2.2 makes first-time signup pay-upfront and counts the joining lock-in from fee payment; §2.3 renews on payment with a grace after the due date. All three CONFLICT with the switch ON — accepted by `-522` F5 B (the Board follows). ⚠ `-482`, `-515` and both notes cite "§2.2" for renewal; renewal is §2.3 (a citation slip, observed only). |
| `deferred-work.md` | records | Two items trigger on this row: the bank-date writer's error-vocabulary drift ("Trigger: row `3-17` (it changes `fee_receipt_id`)") and "`no_fee_receipt` does ⛔ reload the list" — DL10. The counsel item (4) gates switch ON (DL12). |

## 📜 Policy meaning (AI-10-1)

This story **INTRODUCES and CHANGES** predicates that gate a member's access to a benefit: (i) membership itself — `pending-fee → lock-in`
without a payment, which makes the person pass the claim door, `is_valid` / `is_assignable` and every reader keyed on `lock-in`; (ii) the
fee half of Story 6.39's membership check — for a member who joined while the fee was optional, the date compared with the death becomes
the day they pressed Submit; (iii) renewal — no grace, so no lapse, while the switch is on.

**In the member's words:** *"While your Pariwar has made the ₹110 fee optional, pressing Submit makes you a member even if you never pay,
and your family can be helped once your lock-in has passed — unless you died on or before the day you pressed Submit. Paying later, or
never paying, does not change that. While the fee is optional, you do not lose your membership for not renewing."*

⚠ Two things are deliberately NOT in that sentence, because this story builds no mechanism for them ([[feedback_story_validate_footguns]]
#65 (c)): the "same 15-day wait" is said as *"your lock-in"*, because the length comes from the Pariwar's lock-in clause, which the dev
seed carries at 30 days (O2); and `-515` Q3 A's *"you will be told and have three months to pay"* — no producer exists to make it true
(F12, DL7).

**Checked against the Niyamavali:** CONFLICT — §2.1 (c) (fee a condition of membership), §2.2 (pay-upfront; lock-in counted from fee
payment) and §2.3 (renewal on payment, then grace) all contradict the switch ON. The conflict is the Panel's accepted cost (`-522` F5 B:
*"For a time the Trust runs against its own written rulebook"*). With the switch OFF nothing changes and nothing conflicts.

## ⭐ THE INVARIANTS

- **I1 — OFF is today, exactly.** With the switch OFF (or never set) in a Pariwar, every request, job tick, event and stored row is what
  `891f5529` produces. The only test edits allowed are the kinds named in AC 13.
- **I2 — Claim, validity, pool and contribution code never read the switch.** `governance_boundary.yaml` bars flag reads under
  `packages/domain/src/claim`, `packages/validity-service/src`, `packages/domain/src/pool`, `packages/domain/src/contribution` (*"A flag
  must never condition claim lifecycle or disbursement routing"*). They follow a RECORDED FACT: which event took the member out of
  `pending-fee` (DL2, DL8).
- **I3 — One joining transition per member.** Exactly one event leaves `pending-fee`: either `member.vyawastha_shulk_paid`
  (`from_state = 'pending-fee'`, today) or the new `member.joining_submitted`. A reader that finds two fails closed.
- **I4 — Judged once, by how they joined.** A member whose joining event is `member.joining_submitted` is judged by the IST day of that
  event, whatever they pay later and whatever the switch says later. A member who joined by payment is judged by today's fee rule
  (recorded or bank date) — our reading of F4 A's scope (O3).
- **I5 — The same lock-in.** Submit enters lock-in through the same mechanics as payment: the four non-fee gate conditions
  (`evaluateLockInGate`: KYC done / `pending-fee`, a nominee, a medical disclosure, `tc_acceptance`), the same `niy.lock-in.policy`
  resolution and 503 when unprovisioned, the same `member.lock_in_entered` payload and `setLockInDaysAtJoin`. Every reader of the
  lock-in clock treats a submitter exactly as a payer.
- **I6 — Paying stays possible at any time,** and a payment after Submit changes no claim outcome (F4 A).
- **I7 — No backfill.** Checks already stored stay as stored (the table is append-only); members who joined by payment are never re-judged.
- **I8 — Fail toward today, except where today would take membership away.** An unevaluable or errored switch read at signup counts as
  OFF (fee required) or refuses retryably (DL3); at renewal it SKIPS the grace step for that member this tick (DL7) — a grace delayed by
  a day harms no one; a wrong grace could cost a membership the Panel said nobody loses.
- **I9 — The day of Submit** is the IST calendar day (`istDateOf`) of the joining event's `occurred_at`; the same day as the death counts
  as AFTER (`same_day` is already in `MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES`).

## Found facts (traced at `891f5529`, 2026-11-28)

- **F1 — The flag registry.** `packages/domain/src/feature-flags/registry.ts` `FLAG_DEFAULTS` (6 keys; every default `state: 'off'`,
  `fallbackDefault`, `owner`, `deadBy`, `description` ≤ 512 chars). Precedence: per-Pariwar version row ≻ global row ≻ code default
  (`flagVersionInForce`; table `feature_flag_versions`, nullable `pariwar_id`). A new flag needs **no migration**. Flip ladder
  `off → canary → rollout → full` (`LEGAL_FLAG_STATE_TRANSITIONS`); `canary` / `rollout` with an empty cohort serve nobody; the admin page
  (`apps/admin/src/modules/feature-flags/FeatureFlagsPage.tsx`) carries the cohort forward and lists a new key automatically. Flip route
  `POST /api/v1/p/:pariwarId/feature-flags/:flagKey/versions`, key `feature_flag.flip` held by `pariwar_admin` (super_admin derives it),
  rationale mandatory, audited `feature_flag.version_created`.
- **F2 — The capability bar.** `governance_boundary.yaml` (`count: 6`, kinds `member_flow | provider_selection | channel_routing`). Its
  admission workflow requires, in ONE change: a Trustee attestation in `.decision-log.md`, an `allow` entry `{kind, artifact, rationale,
  adr}`, the `count` bump, and the `FLAG_DEFAULTS` key; the gate (`scripts/governance-boundary/check.ts`, CI job `governance-boundary`)
  asserts registry ≡ allowlist both ways. Artifact names containing a FROZEN marker (`member_lifecycle`, `validity`, `consent`, …) are
  rejected by `capability-bar.ts`. Precedents for a coverage-changing flag: `restoration_discipline_imposition` (enablement
  Trustee-Panel-exclusive through a decision-log entry, `-089`) and `termination_access_block` (`-097` / `-098`).
- **F3 — Server-side flag read pattern.** `apps/api/src/modules/auth/member/termination-block-seam.ts` (`resolveFlagAudited(db, KEY,
  pariwarId, { pariwarId, memberState }, now, callerDefault, { onAccess })`, try/catch, degrades). Jobs/domain pattern under a SAVEPOINT:
  `apps/jobs/src/restoration-discipline.ts`. There is no generic member-facing flag endpoint — a step's status response carries a boolean
  (`KycStatus.manualFallbackEnabled`, read by `apps/mobile/app/(signup)/kyc.tsx`).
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
  and `member.lock_in_entered`, then `setLockInDaysAtJoin`; audits after commit. `projectMemberState` (`packages/domain/src/member/project.ts`)
  appends at `max(event_version) + 1` — a concurrent second append on the same stream collides on the stream version (verify the unique
  index at Task 0.1; [[project_domain_limit_clamp_and_savepoint_retry]] — 23505 inside a tx needs a SAVEPOINT).
- **F6 — There is no "Submit" today.** The mobile wizard (`apps/mobile/lib/wizard-steps.ts`: `tc, assisted, kyc, workplace, nominees,
  medical, whatsapp, payment`) ends on `apps/mobile/app/(signup)/payment.tsx`, whose Confirm IS the final act; no `submitted_at` exists
  anywhere. The confirm contract is `.strict()` (3.15 DL6 removed the Reference Code box). **No mobile test covers `(signup)/payment.tsx`.**
- **F7 — A payment after lock-in is already accepted** by the confirm (receipt stored, no event — `LOCK_IN_OR_PAST`), and `intent` has no
  state check. ⛔ member screen reaches the payment step after lock-in today (the wizard routes home on `lockInEntered`).
- **F8 — Lock-in length.** From the Niyamavali clause `niy.lock-in.policy`, per Pariwar (`packages/domain/src/member/lock-in.ts`). The dev
  seed (`packages/domain/seed/niyamavali-v1-clauses.sql`, Story 3.6b block) carries `"lock_in_days":30,"provisional":true`; PRD FR-1 says
  "v1: 30 days"; Niyamavali §2.2 says 15; the Panel was told and ruled "the same 15-day wait". Pre-existing; not this story's to change (O2).
- **F9 — The claim door already admits a submitted member.** `packages/domain/src/claim/intake-door.ts` `lifecycleRefusal`: `pending-fee →
  not_paid`, `lock-in → null` (open). Once Submit moves the member to `lock-in`, the door admits them with no code change; `pending-fee`
  then means "never finished joining" under the switch — which is told line 3, as the Panel was told. Staff words that say "never paid"
  go stale (DL11): `apps/admin/src/modules/helpline-claims/i18n-en.ts` (the `not_paid` entry), `apps/admin/src/modules/identity-checks/i18n-en.ts`
  (`'pending-fee': 'Fee not paid yet'`).
- **F10 — Story 6.39's fee half.** `readJoiningFeeReceipt` (`packages/domain/src/claim/membership-check-read.ts`) finds the ONE
  `member.vyawastha_shulk_paid` event with `from_state = 'pending-fee'`, then the receipt by its UTR; `null` ⇒ preview `fee_receipt_found:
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
  and `claim-membership-check-policy-regression.spec.ts` (owner-level guard per column).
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
  as at payment today); renewal-status nulls (`renewal-read.ts`) and the admin "never paid" warning (`packages/ui/src/member-status/presenter.ts`
  — true for a non-payer, kept); `lock_in.rationale` (*"Your one-time membership fee is held during the lock-in period…"* — false for a
  non-payer, DL6); the data export's `payment_receipts.json` (empty — true). Each is correct for "a member", which is what Q1 B makes them.
- **F14 — Field-worker pay is not built** (rows `13-4`, `13-5` backlog); `-515` Q4 / `-522` F1–F3 belong there, not here. 3.17 must only
  make "the day of Submit" READABLE for them: the `member.joining_submitted` event's `occurred_at` (or, for a payer under OFF, the joining
  `vyawastha_shulk_paid` event's) — DL2.
- **F15 — Gates and counts this story trips.** `governance-boundary` (count 6 → 7); the two event-count pins (25 → 26);
  `packages/events/tests/module-registry-coverage.test.ts`; `member-state-invariant`; the contracts lockstep test; the two policy-regression
  specs; OpenAPI determinism (`openapi/v1.yaml` emitted by `packages/contracts/scripts/emit-openapi.ts`); i18n parity
  (`packages/i18n/scripts/check-parity.ts`); the microcopy gate (whole words "receipt" / "report" / "invoice" fail in copy, test ids and
  comments — [[project_microcopy_gate_scans_admin_code]]); the source fence in `apps/api`'s unit suite after any event or rule edit
  ([[project_source_fence_lives_in_api_unit_suite]]).

## Build decisions — PROPOSED (BigDev answers at Task 0.2; each states the recommendation first)

**DL1 — The switch.** Key `joining_fee_optional` (no frozen marker; `member_flow`). `FLAG_DEFAULTS` entry: `state: 'off'`,
`fallbackDefault: false` (= fee required), owner BigDev (Solo Builder), `deadBy` the date BigDev names (recommended 2027-12-31 — the
Panel said "until you decide otherwise"; a dead-by date only forces a review). `allow` entry rationale (≤ the gate's limits) states: what
it toggles (the joining Submit without payment, the payer's joining event type, renewal grace), why admitting is safe (default off; every
degraded path lands on today), and **two enablement rules in the rationale**, as the restoration flag does: (a) it is turned ON in a
Pariwar only through a formal `.decision-log.md` entry recording counsel's answer to the fee-free footing question (`-522` C1); (b) it is
**not turned OFF** in a Pariwar where any member joined by Submit while `-515` Q3 A's grace has no mechanism (F12) — doing so leaves free
members with no route to the grace the Panel granted. `adr`: `2026-11-27-515` (Q1 B; mechanism the author's) + `2026-11-27-522` (F5 B) +
this story's author-commit (Task 0.4). *Alternative:* enforce (a)/(b) in code (a flip-route refusal for this key) — rejected: the flip
route is generic and shared; the precedents enforce by rationale + process.
- **O1 (for BigDev — could be the Panel's): the capability-bar attestation.** F2's workflow says the admission carries a "Trustee
  attestation". *Reading A (recommended):* `-515` Q1 B is it — the Panel ruled the fee optional and, in the same entry, assigned the
  switch's mechanism to the author; the author-commit at Task 0.4 records that reading by name (cf. `-098`, which authorised an entry by
  a confirming entry). *Reading B:* a one-question note asks the Panel to attest the admission (template; non-blocking for the build;
  blocking for landing the registry entry). Cost of A: if the Panel later says the attestation was never given, the entry was admitted
  on a reading. Cost of B: Panel attention on a mechanism they delegated.
- **O4 (for BigDev — could be the Panel's): who may turn it on.** Today any `pariwar_admin` holds `feature_flag.flip`. *Recommended:* as
  DL1 (a) — process, recorded by a decision entry that BigDev writes; the Panel already allowed it (F5 B: "may be made optional now").
  *Alternative:* make enablement Trustee-Panel-exclusive in the rationale, like the restoration flag (cost: a Panel act per Pariwar).

**DL2 — The joining event: ONE new event for EVERY member who joins while the switch is ON.** `member.joining_submitted`, payload
`{ from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }` (mirror the shape
`projectMemberState` writes for `vyawastha_shulk_paid`, minus `utr` / `amount_inr`; ⛔ payment fields — the receipts table is the truth
of payment, footgun #65 (b)). Reducer arm `pending-fee → lock-in` + a `transitions` row; both registries; count pins 25 → 26. Emitted:
(i) by the new Submit route (DL3) — "Continue without paying"; and (ii) **by the confirm, for a `pending-fee` member, when the switch is
ON** — a payer's Confirm is their Submit, so it emits `member.joining_submitted` (followed by `member.lock_in_entered`) INSTEAD of the
joining `member.vyawastha_shulk_paid`. OFF: the confirm emits exactly today's events. A switch read ERROR inside the confirm counts as
OFF (I8 — the payment is kept and the member joins by today's event, judged by the fee date). ⇒ "joined while the fee was optional" is a fact on
the stream (I2, I4), and every such member — paid or not — is judged by Submit (F4 A).
*Alternative X:* the payer keeps today's `vyawastha_shulk_paid` under ON — cost: a payer who joined while ON is judged by the fee date,
against F4 A's "everyone". *Alternative Y:* under ON the confirm only stores the receipt and every member then presses Submit — cost: two
acts for a payer, a new `submitRequired` state on the confirm, more UI.

**DL3 — The Submit route.** `POST /api/v1/member/vyawastha-shulk/submit` (member-session-gated, in the module that owns lock-in entry).
Body: an empty strict object (`z.object({}).strict()`; ⚠ the client must SEND `{}` — [[project_fastify_empty_json_body_400]]). Response:
the confirm's shape `{ lockInEntered, lockInDaysAtJoin?, outstanding }` (a new contract type, not the confirm's, so the confirm's stays
untouched). Flow in ONE scope-tx: state read; terminal → 409 `vyawastha_shulk.member_terminal`; `LOCK_IN_OR_PAST` → 200 `lockInEntered:
true`, nothing emitted (idempotent); switch read for the member's Pariwar (DL1; `source: 'default'` or `enabled: false` → 409
`vyawastha_shulk.fee_required`; a read ERROR → 503 `vyawastha_shulk.fee_switch_unavailable`, retryable); gate → `outstanding`; policy →
503 `lock_in.policy_unavailable`; then `member.joining_submitted` + `member.lock_in_entered` + `setLockInDaysAtJoin`. ⭐ Extract ONE
`enterLockIn(tx, { joiningEvent })` used by the confirm's tx-2 and by Submit, so the two can never drift (I5); OFF-mode confirm output is
byte-identical (I1). A concurrent Submit + Confirm: the stream-version collision (F5) is caught in a SAVEPOINT and answered by re-reading
the state (`LOCK_IN_OR_PAST` → `lockInEntered: true`), never a 500. Audit `member_vyawastha_shulk.submitted` (no UTR). Status: `GET
/vyawastha-shulk/status` gains `feeOptional: boolean` (the switch for this member's Pariwar, read-error → `false`) and `joiningFeePaid:
boolean` (any receipt of this member).

**DL4 — Lock-in length: the SAME clause as a payer** (`resolveLockInPolicy`), because the ruling's operative word is "the same … wait".
No new clause, no hard-coded 15.
- **O2 (for BigDev — a fact to act on, not code):** the dev seed and PRD FR-1 say 30 days; the Niyamavali and the Panel's ruled text say 15.
  Production's value is a provisioning act on `niy.lock-in.policy`. If production is provisioned at 30, the Panel's "15-day wait" is
  untrue for payers and submitters alike. Recommended: a deferred-work item owned by BigDev (provisioning), trigger "before the first
  production Pariwar is provisioned".

**DL5 — The payment step under ON** (`apps/mobile/app/(signup)/payment.tsx`). It reads `feeOptional` from `GET /vyawastha-shulk/status`
(a read failure ⇒ today's screen). When `true`: the intro line becomes `payment.intro_optional`; below today's Pay / UTR / Confirm block, a
secondary button `payment.skip_cta` ("Continue without paying") calls Submit; `lockInEntered` → `router.replace('/(tabs)')` as the
confirm does; `outstanding` → today's outstanding view; 409 `fee_required` → `payment.skip_unavailable` and the button hidden; 503s →
today's retry lines. When `false`: today's screen exactly. Draft words (BigDev reviews the Hindi before merge —
[[user_bigdev_reads_hindi_member_copy]]):

| key | en | hi |
|---|---|---|
| `payment.intro_optional` | For now, paying the ₹110 membership fee is optional. You can pay now, or continue without paying and pay later from Home. | अभी ₹110 सदस्यता शुल्क देना वैकल्पिक है। आप अभी भुगतान कर सकते हैं, या बिना भुगतान के आगे बढ़कर बाद में होम से भुगतान कर सकते हैं। |
| `payment.skip_cta` | Continue without paying | बिना भुगतान के आगे बढ़ें |
| `payment.skip_hint` | Finishes joining without paying the fee. You can still pay later. | शुल्क दिए बिना जुड़ना पूरा करता है। आप बाद में भी भुगतान कर सकते हैं। |
| `payment.skip_unavailable` | Paying the membership fee is required again. Please pay to finish joining. | सदस्यता शुल्क देना फिर से आवश्यक है। जुड़ना पूरा करने के लिए कृपया भुगतान करें। |

**DL6 — Paying later is a real path** (Q1 B's ratified *"paying stays possible at any time"*; F7: today no screen reaches it). A Home card
shown to a member in `LOCK_IN_OR_PAST` with `joiningFeePaid: false`, opening a payment screen OUTSIDE the signup wizard (new route, e.g.
`apps/mobile/app/(fee)/pay.tsx`, reusing the payment body extracted from `(signup)/payment.tsx` into one component — no wizard chrome, no
"Continue without paying"). The server path is today's confirm for `LOCK_IN_OR_PAST` (receipt stored, no event — and by DL2 the
confirm's ON branch applies only to `pending-fee`). The card's words never say "optional", because they must stay true if the switch is
later turned off. The lock-in widget shows `lock_in.rationale_unpaid` instead of `lock_in.rationale` for a member with no receipt.

| key | en | hi |
|---|---|---|
| `fee_later.card_title` | Membership fee | सदस्यता शुल्क |
| `fee_later.card_body` | You joined without paying the ₹110 membership fee. You can pay it at any time. | आप ₹110 सदस्यता शुल्क दिए बिना जुड़े हैं। आप इसे कभी भी दे सकते हैं। |
| `fee_later.card_cta` | Pay the fee | शुल्क का भुगतान करें |
| `fee_later.card_cta_hint` | Opens the payment screen for the membership fee. | सदस्यता शुल्क की भुगतान स्क्रीन खोलता है। |
| `lock_in.rationale_unpaid` | Your membership starts with a lock-in period. You'll be eligible for claim cover once the lock-in ends. | आपकी सदस्यता एक लॉक-इन अवधि से शुरू होती है। लॉक-इन अवधि समाप्त होने पर आप दावा कवरेज के पात्र हो जाएँगे। |

*Alternative:* defer the card to a follow-up row and add a roster leg that switch ON waits on it — cost: the ruled promise is false
until then.

**DL7 — Renewal while ON.** In `runRenewalLifecycleTick`, per candidate, inside its existing Pariwar scope, read the switch (the jobs
SAVEPOINT pattern, F3). ON ⇒ emit neither `member.grace_entered` nor `grace_expired`, and send no renewal reminder (the reminders speak of
a grace that will not come); the `valid_through_reached` marker stays (a fact, not a consequence). A read ERROR ⇒ skip that candidate's
grace, expiry and reminders this tick, log, continue (I8). `source: 'default'` / OFF ⇒ today. Built and tested on SEEDED streams — it is
unreachable in production (F12). ⚠ Q3 A (fee re-required ⇒ grace for free members) is NOT built: a free member has no receipt, so no
candidate; DL12 records it with an owner and DL1 (b) keeps the switch from being turned off meanwhile.

**DL8 — The claim's fee half, by the recorded fact (I2, I4).** Replace the read at the preview and the record with `readJoiningAct(db,
pariwarId, memberId)` → `{ kind: 'paid', receipt } | { kind: 'submitted', eventId, occurredAt } | null` (both event types, `from_state =
'pending-fee'`; two such events → fail closed). `paid` ⇒ today's path unchanged (recorded / bank, 6.39a). `submitted` ⇒ the fee half
compares `istDateOf(occurredAt)` with the death date through `compareFeeCalendarDateWithDeathDate` and stores `fee_receipt_id = NULL`,
`fee_date_source = 'submitted'`, `joining_submitted_event_id = eventId`, the same `fee_outcome` vocabulary; the gate, its blocking set and
the deny reason `fee_paid_after_death` are unchanged; the family's words stay `-473` Q3 B's general reason (true here: the person was not a
member when they died). The persist re-asserts the joining act under its existing lock (the receipt re-assert's twin). The preview gains
`fee_judged_by: 'fee_date' | 'submit_date'` and `submitted_on` (nullable) — a contracts change to a `.strict()` response, so its fixtures
move (AC 13 (iii)); the admin control enables recording for `submit_date` and shows "Judged by the day of Submit: {date}". The 6.39a
bank-date path never applies to a `submitted` check (DL10).
- **O3 (for BigDev — could be the Panel's): the scope of F4 A's "everyone".** *Our reading (built):* F4 A ruled `-515` R4, whose question
  was *"whether a member who paid voluntarily but late is judged by Submit or by the fee date"* — members who joined while the fee was
  optional. So: a member who joined by Submit is judged by Submit forever (also after the switch is turned off — consistent with Q3 A
  keeping them a member); a member who joined by payment before the switch was turned on keeps today's fee rule (no backfill, I7). *The
  other reading:* "everyone" includes members who joined by payment, judged by the day their joining completed. Where the two differ: a
  pre-switch payer whose fee date is before the death but whose joining completed on or after the death day (they paid, the gate was
  outstanding, someone finished it after the death) — our reading helps that family (today's rule), the other refuses. Recommended: keep
  our reading and record it in the author-commit; route only if BigDev reads "everyone" more widely.

**DL9 — Migration `0220` (number re-checked at Task 0.1),** hand-written (never `db:generate`), header with rulings / story / DLs and a
"Hand-supplements" list, `--> statement-breakpoint` separators, the journal entry by hand ([[project_live_db_test_gotchas]] — never regen
an applied migration):
1. `ALTER COLUMN fee_receipt_id DROP NOT NULL` (the FK stays; MATCH SIMPLE skips NULL).
2. `ADD COLUMN joining_submitted_event_id uuid` (nullable; ⛔ FK to `events_log` — the stream is append-only and an FK couples every
   check insert and erasure to it; the persist re-asserts it under the lock instead — Task 0.1 confirms no erasure path deletes
   `events_log` rows that a check could name).
3. DROP + re-ADD `claim_membership_checks_fee_date_source_check` as `IN ('recorded','bank','submitted')`.
4. ADD `…_fee_submitted_coherence_check`: `(fee_date_source = 'submitted') = (fee_receipt_id IS NULL)` AND
   `(fee_date_source = 'submitted') = (joining_submitted_event_id IS NOT NULL)` AND `(fee_date_source <> 'submitted' OR fee_bank_date_id IS
   NULL)`. Every existing row (`recorded` / `bank`, receipt present, new column NULL) satisfies it; a defaulted `'recorded'` row with no
   receipt is REFUSED — which closes 6.39a's G14 (a) (the DEFAULT would be false for a submitted check).
5. `CREATE OR REPLACE FUNCTION claim_membership_checks_reject_mutation()` copied from **`0219`'s body** with ONE line added for
   `joining_submitted_event_id` (TR13 / `-510` C3); the GRANT is unchanged (the new column is not updatable).
`MEMBERSHIP_CHECK_FEE_DATE_SOURCES` gains `'submitted'` (domain + contracts mirror); Drizzle `feeReceiptId` loses `.notNull()`; the new
column is declared.

**DL10 — 6.39a's finance surfaces.** A `submitted` check never enters the finance officer's list (filter on `fee_date_source`), and the
bank-date writer refuses one with the EXISTING `no_fee_receipt` (its approved line is about the joining fee — true: there is none to look
up). Deferred item "`no_fee_receipt` does ⛔ reload the list" — its trigger fires: add `no_fee_receipt` to `FEE_BANK_DATE_RELOAD_CODES`
(one entry + its leg). Deferred item "the writer's error vocabulary has drifted" — its trigger fires: record the disposition "seen at
3.17; reuse kept; ⛔ reason minted" with a dated line ([[feedback_closure_language_precision]]). *Alternative:* mint a reason
`not_judged_by_fee` — cost: a contracts + domain + admin-copy lockstep for a path the list never shows.

**DL11 — Staff words** (the author's — `-476`, `-474`), English admin copy, each true with the switch OFF and ON:
- helpline `not_paid` entry → *"never finished joining (did not pay the joining fee or press Submit)"*;
- identity-check label `'pending-fee'` → *"Not finished joining"*;
- membership-check console, for `submit_date` → *"Judged by the day of Submit: {date}"*, with the outcome lines unchanged;
- the deny-guard line (`feePaidAfterDeathNotShown`) → *"This reason can be used only when the membership check found the fee was not paid
  before the date of death, or — for a member judged by the day of Submit — that Submit was on or after the date of death."* (an
  author-commit amends `-476`'s line by name, Task 0.4).
⛔ Member-, family- or nominee-facing words change except DL5 / DL6's new keys.

**DL12 — Records and the roster** (governance FIRST — [[feedback_governance_commits_precede_implementation]]): the author-commit (Task 0.4);
dated lines on PRD FR-1 / FR-1A, architecture §1.14's state table (`pending-fee` also exits on `member.joining_submitted` while the switch
is on), the epics 3.17 block (Panel ruled; F4 A widens "for a member with no receipt" to every member who joined by Submit);
deferred-work: DL10's two dispositions, NEW items for O2 (owner BigDev) and for Q3 A's missing mechanism (a free member cannot be graced
— owner: a new row or `3-14`, BigDev's; trigger: before the switch is turned off anywhere it was on), and a dated line on the counsel
item (4) that this row is built; the roster gains a row "Row `3-17` switch ON in a Pariwar" with legs: (a) counsel's footing answer
recorded; (b) the enabling decision entry; (c) the device pass (AC 12); (d) O2 settled for that Pariwar. ⛔ Status value of any other row
changes.

**DL13 — Proof.** Live-DB specs for every ON path on a FRESH container ([[project_known_livedb_test_failures]]); OFF-mode legs re-run
unchanged; mobile unit tests for the payment step (none exist — F6) and the Home card; an Android emulator pass (switch ON via a seeded
per-Pariwar flag version; TalkBack on for the two new buttons; TTS-off capture) — or recorded un-attested in BigDev's words
([[feedback_record_unattested_no_backfill]]).

## Acceptance Criteria

1. **The switch exists and is off.** `joining_fee_optional` is in `FLAG_DEFAULTS` with `state: 'off'`, `fallbackDefault: false`, an owner
   and a dead-by date; `governance_boundary.yaml` has its `allow` entry (kind `member_flow`, the rationale of DL1 including both enablement
   rules, `adr` citing `-515`, `-522` and the author-commit) and `count: 7`; the `governance-boundary` gate, `registry.test.ts` and
   `capability-bar.test.ts` pass; the admin flags page lists it.
2. **OFF is today.** With no version row (or an `off` / `rolled_back` one) for the Pariwar: the confirm emits `member.vyawastha_shulk_paid`
   + `member.lock_in_entered` exactly as at `891f5529`; Submit answers 409 `vyawastha_shulk.fee_required` and writes nothing; the payment
   step shows today's screen; the renewal tick emits today's events; the membership check judges by the fee date. Every pre-existing test
   of these paths passes with only the edits AC 13 allows.
3. **Submit without paying (ON).** For a `pending-fee` member whose four other gate conditions hold, Submit emits `member.joining_submitted`
   then `member.lock_in_entered` (the same `lock_in_days_at_join` and `lock_in_policy_version` a payer would get), sets
   `members.lock_in_days_at_join`, projects `lock-in`, audits `member_vyawastha_shulk.submitted`, and stores no receipt. An unmet
   condition returns `outstanding` and the member stays `pending-fee`; an unprovisioned clause returns 503 `lock_in.policy_unavailable`;
   a terminal member 409; a member already in lock-in or past 200 with nothing emitted; a switch read error 503
   `vyawastha_shulk.fee_switch_unavailable`; no session 401; a body with any key 400.
4. **A payer's Confirm under ON** for a `pending-fee` member emits `member.joining_submitted` (not the joining `vyawastha_shulk_paid`)
   then `member.lock_in_entered`, and stores the receipt as today; if the switch read errors, it emits today's events. A Confirm from
   `LOCK_IN_OR_PAST` stores the receipt and emits nothing, ON or OFF.
5. **One joining event.** A concurrent Submit and Confirm (and two concurrent Submits) for one member leave exactly ONE event out of
   `pending-fee` and no 500; a raw-seeded stream with two such events makes `readJoiningAct` fail closed (the check cannot be recorded).
6. **The event is a first-class member event:** reducer arm + `transitions` row; `MEMBER_EVENT_TYPES` and `packages/events` registry (26);
   payload schema strict; `state.test.ts` totality, `door-input-fence`, `module-registry-coverage`, `replay-state` and the
   `member-state-invariant` gate pass.
7. **The claim's fee half by Submit.** For a deceased member whose joining event is `member.joining_submitted`: the preview reports
   `fee_judged_by: 'submit_date'`, `submitted_on`, and the outcome; Submit's IST day before the death day ⇒ `before_death` (no block);
   the same day ⇒ `same_day` (blocks); later ⇒ `after_death` (blocks). Recording stores `fee_receipt_id` NULL, `fee_date_source
   'submitted'`, `joining_submitted_event_id`. A receipt paid after Submit — before or after the death — changes none of it (F4 A). The
   switch's state at the time of the check changes none of it (I4). For a member who joined by payment, every 6.39 / 6.39a leg passes
   unchanged.
8. **The table.** Migration `0220` applies on a fresh container and on the current schema; the new CHECKs refuse (each by a direct INSERT
   leg): a `submitted` row with a receipt, a `submitted` row without an event id, a `recorded` / `bank` row without a receipt, a
   `submitted` row with a bank-date id; the catalog pin finds `joining_submitted_event_id` in the guard and the guard still names every
   `0219` column (a leg that drops one line from the function goes RED); the CHECK-vocabulary leg equals the TS constant both ways.
9. **Finance surfaces.** A `submitted` check is absent from the finance officer's list; the bank-date writer refuses it `no_fee_receipt`;
   `no_fee_receipt` reloads the list (deferred item closed by a dated line).
10. **Renewal (seeded streams).** With the switch ON for the Pariwar: an `active` candidate past `valid_through` gets the marker but no
    `grace_entered` and no reminder; an `active-in-grace` candidate past +91 days gets no `grace_expired`. A switch read error skips that
    candidate and the next candidate is processed. OFF: today's events. A Pariwar ON does not change a candidate of another Pariwar.
11. **Member surfaces.** Payment step: ON shows `payment.intro_optional` and "Continue without paying"; pressing it enters the app home on
    `lockInEntered`, shows today's outstanding list on `outstanding`, and `payment.skip_unavailable` on 409; a status read failure shows
    today's screen. Home: a member in lock-in-or-past with no receipt sees the fee card, which opens the payment screen outside the wizard;
    paying there stores a receipt and the card disappears. The lock-in widget shows `lock_in.rationale_unpaid` to a member with no
    receipt. Every new key exists in en and hi (parity gate), BigDev's Hindi review recorded, and no new copy contains a word the
    microcopy gate fails.
12. **Device pass** on the Android emulator (switch ON by a seeded per-Pariwar version): the payment step's two paths, the Home card and
    the out-of-wizard payment screen; TalkBack reads each new button's label and hint; switch OFF shows today's screen. Recorded per
    screen; or recorded un-attested in BigDev's words.
13. **Allowed edits to existing tests — exactly these kinds:** (i) the two event-count pins 25 → 26; (ii) the flag count / allowlist
    fixtures that enumerate keys; (iii) contracts and admin fixtures of the `.strict()` responses that gain fields (status `feeOptional`,
    `joiningFeePaid`; preview `fee_judged_by`, `submitted_on`); (iv) tests pinning the three staff strings DL11 changes; (v) the
    fee-date-source vocabulary legs (two values → three). Any other edit is a finding.
14. **Governance before code:** the author-commit (DL answers, O1–O4 dispositions, `-476`'s line amended) is committed ALONE before any
    code commit; the records of DL12 land on this branch; the Policy-meaning note above is amended to BigDev's answers if they differ.
15. **Verification:** `ci:local` green on a fresh container (every job), OpenAPI re-emitted and deterministic, the `apps/api` unit suite
    (source fence) run after the event and rule edits.

## Tasks / Subtasks

- [ ] **Task 0 — Preflight and governance (AC 14)**
  - [ ] 0.1 `git fetch origin`; `git worktree list`; `git for-each-ref refs/heads refs/remotes` and each `.claude/worktrees/*`: re-read
        NUMBERS (next migration, next decision id, event count, flag count, ledger letter) and every branch touching
        `vyawastha-shulk/`, `claim_membership_checks`, `renewal-scheduler`, `payment.tsx`, `feature-flags/registry.ts` (rows `3-16`,
        `3-14`, `13-9`, `13-5`, `13-4` especially). If `origin/main` moved, rebase and re-derive F1–F15 by function; record what moved.
        Confirm: the stream-version unique index (F5); no erasure path deletes `events_log` rows (DL9 (2)); `assemble.ts` does not export
        member events by a closed type list ([[project_data_export_sections_strict_parsed]]).
  - [ ] 0.2 Put DL1–DL13 and O1–O4 to BigDev (one message, recommendation first, each with its alternative and cost); record the answers
        verbatim under Debug Log References.
  - [ ] 0.3 Amend this story to the answers — every site that states a changed decision, its old name and its old wording grepped across
        the whole file ([[feedback_story_validate_footguns]] #71 (a)); the Policy-meaning sentence, the ACs and these Tasks included.
  - [ ] 0.4 Write the author-commit decision entry (answers; O1's reading or the routed note; O3's reading; `-476`'s line amended by name;
        the capability-bar admission if O1 = A) and commit it ALONE ([[feedback_governance_commits_precede_implementation]]).
  - [ ] 0.5 If BigDev routes O1, O3 or O4: write ONE note from the template, alone, §0 first; the build continues; only that item's leg waits.
- [ ] **Task 1 — The switch (AC 1)**: `FLAG_DEFAULTS` entry; `governance_boundary.yaml` entry + `count: 7` in the SAME commit; registry
      and capability-bar tests; gate run.
- [ ] **Task 2 — The event (AC 6)**: payload schema + `MEMBER_EVENT_TYPES` + `MEMBER_EVENT_PAYLOAD_SCHEMAS`; `packages/events` registry;
      reducer arm + `transitions` row; count pins; `apps/api/src/audit/audit-sink.ts` if it maps member event types; run
      `member-state-invariant`, `door-input-fence`, `state.test.ts`, the `apps/api` unit suite.
- [ ] **Task 3 — The API (AC 2–5)**
  - [ ] 3.1 Extract `enterLockIn` from the confirm's tx-2 with no behaviour change; prove OFF-mode output identical (the existing confirm
        specs, unedited).
  - [ ] 3.2 The switch seam (copy `termination-block-seam.ts`'s shape) and the confirm's ON branch for `pending-fee` (DL2 (ii)).
  - [ ] 3.3 The Submit route, contract, api-client method (sends `{}`), the SAVEPOINT collision handling, audit (DL3).
  - [ ] 3.4 `GET /status` gains `feeOptional` and `joiningFeePaid`; re-emit OpenAPI.
  - [ ] 3.5 Live-DB specs: AC 2 (OFF), AC 3 (every arm), AC 4, AC 5 (race via two connections, and a raw two-event seed).
- [ ] **Task 4 — The table (AC 8)**: migration `0220` per DL9 (guard from `0219`'s body — diff the two function bodies and show only one
      added line); journal entry; Drizzle schema + constant + contracts mirror; extend both policy-regression specs (new CHECK legs, the
      catalog pin, a drop-one-line mutation run RED then reverted).
- [ ] **Task 5 — The claim's fee half (AC 7, 9)**
  - [ ] 5.1 `readJoiningAct` in `membership-check-read.ts` (both types; two ⇒ fail closed); keep `readJoiningFeeReceipt` for the `paid` arm.
  - [ ] 5.2 Preview + record + persist (re-assert under the lock) for `submitted`; contracts preview fields; admin control + DL11 console
        words.
  - [ ] 5.3 Finance list filter; writer refusal; `FEE_BANK_DATE_RELOAD_CODES`; the two deferred-item dated lines.
  - [ ] 5.4 Specs: before / same / after; a payment after Submit (before and after the death) changes nothing; switch turned off before
        the check changes nothing; every 6.39 / 6.39a spec unchanged.
- [ ] **Task 6 — Renewal (AC 10)**: the per-candidate switch read in `runRenewalLifecycleTick` (SAVEPOINT pattern; error ⇒ skip);
      seeded-stream tests in `apps/jobs/tests/member-renewal-lifecycle.test.ts` and the domain suite, including two Pariwars.
- [ ] **Task 7 — Mobile (AC 11)**: payment step ON branch; extracted payment body; `(fee)` route + Home card; lock-in rationale variant;
      en + hi keys (BigDev's Hindi review recorded); unit tests for the payment step's ON / OFF / 409 / outstanding / status-failure arms
      and the card's show / hide (locale-distinct mock `t`, footgun #71 (d)).
- [ ] **Task 8 — Staff words (DL11)**: the three admin strings + the deny-guard line; their tests (AC 13 (iv)).
- [ ] **Task 9 — Records (DL12)**: PRD, architecture, epics dated lines; deferred-work items and dispositions; the roster row; sprint-status
      row comment + one ledger entry at completion.
- [ ] **Task 10 — Verification (AC 12, 15)**: `ci:local` on a fresh container; OpenAPI determinism; the device pass; File List and
      Completion Notes; flip the row to `review`.

## Dev Notes

### Traps

- **TR1 — The claim root cannot read the flag.** Any `import` of `feature-flags` under `packages/domain/src/claim` fails
  `governance-boundary`. If the fee half "needs the switch", the design is wrong — it needs the joining event (I2).
- **TR2 — The guard starts from `0219`, not `0212`.** Copying `0212`'s body silently drops `fee_date_source` and `fee_bank_date_id` from
  the guard with every test green except the catalog pin. Diff the bodies.
- **TR3 — The source DEFAULT is `'recorded'`.** A writer that forgets to set `'submitted'` writes a lie; DL9 (4) makes the DB refuse it —
  keep a leg that proves the refusal.
- **TR4 — `vyawastha_shulk_paid` is ALSO the renewal event** (`kind: 'renewal'`, grace/lapsed → active). The ON branch of DL2 replaces
  only the `pending-fee` arm; the renewal confirm and its `RENEWABLE_STATES` are untouched.
- **TR5 — Empty JSON body.** Fastify answers 400 to an empty body with `content-type: application/json`; the client sends `{}`, and the
  400 leg in AC 3 is for a body WITH a key.
- **TR6 — 23505 inside a transaction.** Without a SAVEPOINT the stream-version collision aborts the whole tx; catch it in a SAVEPOINT and
  re-read.
- **TR7 — Two "lock-in" readers disagree on length** only if the policy is resolved twice; resolve once in `enterLockIn` and pass the
  snapshot.
- **TR8 — The flag cohort.** `canary` / `rollout` with an empty cohort serve nobody; the per-Pariwar ON is a Pariwar-scoped version at
  `full`. The specs seed that row directly; the roster row (DL12) states the flip recipe.
- **TR9 — Contracts tests run outside `tsc`** ([[project_contracts_tests_outside_tsc]]): a new required response field breaks fixtures at
  runtime only — run the contracts suite.
- **TR10 — IST.** `istDateOf` on the event's `occurred_at`; never compare `Date` objects across the IST midnight; for DB-time ties use SQL
  ([[project_db_clock_ordering_tests_tie]], [[project_ist_vs_utc_test_date_window]]).
- **TR11 — The microcopy gate** scans admin code, test ids and comments: avoid "receipt" in new admin copy and test ids (use "payment").
- **TR12 — Mobile.** Tamagui `Button` text on one line ([[project_tamagui_button_text_one_line]]); announce through `apps/mobile/lib/announce.ts`
  only (lint fence); `useT()` fresh closure defeats memo ([[project_uset_fresh_closure_memo_trap]]).

### What this story does NOT do

- Turn the switch on anywhere; the Board's rulebook amendment; counsel's questions.
- `-515` Q3 A's grace for free members when the fee is re-required (F12 — recorded, owned elsewhere, DL12).
- The lock-in expiry producer (row `3-14`); field-worker pay, the 30-day rule, the F3 report (rows `13-5`, `13-4`); the assisted draft
  (row `13-9`, which reads this row's switch: *"pays (or, if Story 3.17's switch is on, continues without paying)"*).
- Change the fee amount (global env `VYAWASTHA_SHULK_AMOUNT_INR`), the claim door's code, the family's words, or any rule while OFF.

### Previous story intelligence

- **6.39a** (landed; `-510`, `-511`): planned this row's table change (G14, TR13) — the one-way CHECK, the constant, the guard rebuild.
  Its review rounds found: "no log line" legs need a captured `logStream` with a positive control; drizzle's query error carries
  parameters into the 500 log (keep values out of params where it matters); grep the OLD meaning after any decision change.
- **6.39** (landed): the fee half reads only the stored outcome at the gate (keep it so); `same_day` counts as after (`-473` Q1).
- **3.15** (landed): `payment.tsx`'s Reference Code box was removed (DL6) and the confirm contract is `.strict()`; the assisted step's
  attribution window closes when the member leaves `pending-fee` — Submit closes it too.
- **3.8** (landed): the renewal scheduler and its seeded-stream tests are the pattern for Task 6.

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
- Decisions: `-482` item 5, `-515`, `-522`, `-473`, `-474`, `-476`, `-510`, `-511`, `-424`, `-430`; capability-bar precedents `-069`,
  `-070`, `-088`, `-089`, `-097`, `-098`.
- PRD: FR-1, FR-1A, FR-84; Architecture §1.14 (member lifecycle states).
- Stories: `6-39-…md`, `6-39a-…md` (G14, TR13, DL1), `3-15-…md`.
- Code: as cited in F1–F15.

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created (create-story 2026-11-28, at `891f5529`).

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-28 | v1.0 | Created (`bmad-create-story 3.17`, own worktree off `origin/main` `891f5529`): rulings `-515` / `-522` as the specification; DL1–DL13 and O1–O4 proposed for Task 0.2; Policy meaning written; ⛔ code. |
