---
baseline_commit: 7253fb236
---
# Story 3.19b: The Home fee cards are hidden while a death report stands

Status: done

<!-- v1.0 — created 2026-12-23 by bmad-create-story in worktree `.claude/worktrees/3-19b-home-fee-cards-death-report`, branch
`story/3-19b-home-fee-cards-hidden-while-a-death-report-stands`, baseline `7253fb236` (= `origin/main`, fetched 2026-12-23; the 3.19a
LANDED records commit). The row was MINTED by Decision `2026-12-23-620`'s dated line (BigDev: *"New row, minted now (Recommended)"*);
there is ⛔ `epics.md` entry for it (none is owed — the row is decision-minted, like `3-19a`). Task 0 OPEN (DL1–DL4, BigDev's).
⛔ Validated yet. v1.1 2026-12-23: Task 0 ANSWERED — DL1–DL4 all A (BigDev); Decision `2026-12-23-621` committed ALONE
(`91ce3aa3`); `3.19b-D1` written in `deferred-work.md`. ⛔ Validated yet. v1.2 2026-12-23: VALIDATED (`bmad-create-story validate
3.19b`, three read-only verifiers + hand spot-checks against `caf57aea3`, then a review of the pass's own patch; BigDev: OpenAPI *"Add
entry"*, DL3 record *"New 3.19b-D2"*, in-flight re-read *"Show; name it"*, *"All"*) — the answers recorded in `-621`'s dated line
(`f63d6370`, ALONE).

Glyph register: `⛔` NEGATES the words after it ("⛔ API change" = no API change) · `⭐` = action / emphasis · `⚠` = hazard. -->

## Story

As a **family member holding the phone of a member whose death has been reported** (and, the cost the Panel accepted, as a **living
member wrongly reported dead**),
I want **the app's Home screen to stop showing the three cards that ask for the membership fee from the day a claim for the member's
death is filed, until a District Admin finds the member alive and innocent**,
so that **a grieving family is never asked for the fee, or told the membership "has lapsed", on the phone of a member who died.**

## The rule (ratified — quote, never paraphrase)

- **`2026-12-23-620` item 1 (Trustee-ratified, DR + KB, option A)** — the question as put: *"When a claim is filed saying a member has
  died, should the member's app stop showing the three cards that ask for the membership fee — the same days the Trust's news, surveys
  and renewal reminders already stop?"* **A as put:** *"Hide all three from the day a claim for the member's death is filed; show them
  again only when a District Admin finds the member alive and innocent."* *"(The same days as your 13 December ruling for news, surveys
  and reminders.)"* ⚠ **Cost as put, accepted:** *"A **living** member wrongly reported dead, where the fee is required, loses the in-app
  renewal card too (the reminders already stop) — they get no warning in the app before they lapse, and the app offers them no button
  to pay until the finding. … Also needs new work before go-live."* (The "…" is the `-590` premise sentence — *"the renewal card
  still shows in the app"* — that option A takes away; see item 3.)
- **`-620` item 2 — the three cards, as the note named them:** **(1)** the never-paid "Membership fee" card (`JoiningFeeHomeCard`,
  `fee_later`); **(2)** the renewal card where the fee is required (`RenewalStatusWidget`); **(3)** the paid-member "Membership fee"
  card while the fee is optional (row `3-19a`, `-586` item 1).
- **`-620` item 3 — narrows, in part, by name:** `-586` item 2, `-584` Q2 (d1), `-588` Q4 A — *"each now holds EXCEPT while a death
  report stands against the member"*. `-590` item 1's cost rested on *"(the renewal card still shows in the app)"* — under this ruling
  it does not; `-590` itself is ⛔ edited.
- **`-620` item 4 (the session's reading, ⛔ a ruling)** — *"From the day a claim … is filed … until a District Admin finds the member
  alive and innocent"* is the claim module's ONE predicate (`packages/domain/src/claim/death-report.ts` — a claim in the same Pariwar
  naming the member, ANY claim state, released only by a `member_found_innocent` finding), the same reading `-590` item 2 records for
  news, surveys and reminders. ⇒ a refused, withdrawn, closed or settled claim keeps the cards hidden; a GUILTY finding does ⛔ release
  (the PQ1 swap point in that file's header — follow the file, ⛔ re-decide it).
- **`-620` dated line (2026-12-23)** — *"a member-readable "a death report stands" signal (an API + contract change — `home-sections`'
  key set stays frozen, `-542`) and the three cards hidden on it, as ruled."*
- **`-620` item 5 — the gate:** roster Row 46 (`members-claims-go-live`) leg (g) — *"`deferred-work.md` `3.14a-D1` ruled by the Panel,
  and its answer built"* — RULING half ✅ MET (`-620`), BUILD half ⏳ OPEN until THIS row lands on `main`.
- **`-620` "Not decided here"** — *"whether the helpline can take a fee payment for a living member wrongly reported (the note's "still
  uncertain" (2)); any words for the family (none proposed — the cards are simply absent)."* ⇒ ⛔ new member words in this story.
  (Its omitted first clause — *"which row builds item 4 (row `3-19a` or a new row — BigDev's)"* — is answered by the dated line:
  this row.)

**Policy meaning (AI-10-1):** this story CHANGES the predicate that decides whether three money cards — and with them the app's only
"Pay the fee" buttons — are shown. It changes ⛔ who is covered, who is asked to contribute or who a family is paid for; but it bites on a
benefit indirectly: where the fee is required, a living member wrongly reported dead has no in-app warning or button to pay, so they
can lapse and be uncovered until they pay (the cost the Panel accepted). In the member's terms (`-620`'s own sentence, carried
unchanged): *"While a claim says you have died, the app does not ask you for the membership fee or warn you about renewal; it does
again once a District Admin finds you alive and innocent — and what you owe does not change."* Checked against the Niyamavali (by
`-620`, re-read here — ⛔ new reading): §2.3 (*"Membership renews annually on payment of the renewal Vyawastha Shulk"*) — consistent; the
Niyamavali says nothing about what the app shows ([[feedback_niyamavali_rulebook_not_spec]]); a death report discharges no duty (`-589`
item 6). `-621` adds, for DL3: *"…and if the app cannot check, it does not show those cards until it can."* ⚠ That failure-mode
choice adds one more way the cards are hidden (the signal read fails, times out or is still loading) — for ANY member, reported or
not — named in DL3 as a departure in a failure mode, ⛔ a new rule, and recorded at landing as `3.19b-D2` (AC9).

## Task 0 — build decisions (✅ ANSWERED 2026-12-23 — every one A, as recommended; Decision `2026-12-23-621`)

> BigDev, verbatim (picked): DL1 *"New fee route (Recommended)"*, DL2 *"feeCards (Recommended)"*, DL3 *"Hide (Recommended)"*,
> DL4 *"Record as 3.19b-D1 (Recommended)"*. The table below is kept as the questions were put.

Every DL is the **author's** (template §0: how it is built — which route, which field name, what a failed read does, how an
observation is carried). ⛔ One changes who sees a card as ruled; DL3 names a failure-mode departure; DL4 decides only how a
NOT-ruled observation is carried (hiding any other surface here would be a narrowing — footgun #89 (a)).

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL1** | Where the member-readable signal lives | **(A)** A NEW route in the fee module: `GET /api/v1/member/vyawastha-shulk/home-cards` → `200 { feeCards: boolean }` (a new `.strict()` contract), handler calls `claimDomain.isDeathReportStanding(scopeTx.tx, pariwarId, memberId)` inside `openScopeTx` — ⛔ a copy of the SQL. The fee module already imports `claim as claimDomain` (`handlers.ts:42`, its confirm paths take the intake lock at `:160`, `:568`). · (B) A new route in `apps/api/src/modules/member-home/` (beside `home-sections`) — ⚠ `apps/api/tests/unit/modules-shelf.test.ts:90-119` pins that module's file list and FORBIDS `isDeathReportStanding`, `readMemberStandingP2toP5`, `deceased_member_id` in it (12.4's offers fence) ⇒ editing a fence another story owns. · (C) A new field on `GET /vyawastha-shulk/status` (all three cards already read it) — the repo's rule is *"a new key on an existing `.strict()` member response breaks every installed app that parses it"* (`packages/contracts/src/members/identity-check-notice.ts:13`; the `-542` QE10 rule); every status fixture changes ([[project_contracts_tests_outside_tsc]]); and the joining-fee screen, the status screen and the lock-in widget would all carry a death fact they do not need. | One more request on Home per mount / focus / foreground. A fourth route in the fee module (rate-limited, `no-store` — AC2). |
| **DL2** | The wire field's name | **(A)** `feeCards: boolean` — named for what it controls; `false` EXACTLY when a death report stands (today the only reason). The phone does not learn WHY, and a member payload carries ⛔ the word "death". · (B) `deathReportStands: boolean` — the literal words of `-620`'s dated line. | The name does not say why. A later server reason for `false` would change what members see — that would need its own ruling, and the route's header says so. Recorded as the author's reading of *"a 'death report stands' signal"* (same fact, ⛔ a narrowing). ⚠ The signal is still observable by the phone's holder (a paid-past-P member whose card vanishes) — exactly as the ruling intends; and the member's own session already learns it from four 409 codes (`withdrawal.death_reported`, `life_events.death_reported`, `medical.death_reported`, `rtbf.death_reported`). |
| **DL3** | What the phone does when the signal is unknown (loading, error, timeout, 4xx, schema failure, stale) | **(A)** **Fail-closed, fresh-only** — the 12.4 gate's shape (`useOfferSection`): a card may show only on a `feeCards: true` from a read that succeeded in THIS process; ⛔ persisted (`gcTime: 0`, `staleTime: 0`, `meta: { persist: false }`); re-read on mount, screen focus (`useFocusEffect`) and app foreground (`AppState` `'active'`); ONE retry while nothing is shown, ⛔ on a 4xx or timeout. · (B) Persisted like the fee reads (7 d) and fail-OPEN (show the cards when the signal is unknown). | ⚠ **A departure in a failure mode, named:** a fee-REQUIRED member with no death report whose signal read fails sees ⛔ renewal card until a read succeeds — `-584` Q2 (d1) / `-586` item 2 *"nothing changes"* do not hold in that failure (footgun #90 (c)). Today a failed FEE-STATUS read already hides cards 2 and 3 (fail-soft, `RenewalStatusWidget.tsx:92`) — this adds a second read whose failure does the same, and extends it to card 1 (today card 1 shows from stale `status.data` with ⛔ `isSuccess` check, `JoiningFeeHomeCard.tsx:57`). On every Home mount the fee cards appear only after one round trip. (B) would show "Your membership has lapsed. Renew so your family…" to a family on a cold start or a failed read — the exact outcome `-620` A forbids. |
| **DL4** | Fee words elsewhere on that phone that the ruling did NOT name (an observation, ⛔ in scope): the membership status screen's *"Expired — you can renew"* headline, *"You are in the renewal grace window."* and *"Days remaining until lapse"* (`packages/ui/src/member-status/presenter.ts`, 3.19a AC6), the lock-in widget's `lock_in.rationale` (*"…your family can receive your colleagues' support."*), and the two pay screens still reachable by deep link (`/(fee)/joining-fee`, `/(renewal)/payment` — ⛔ Home card links to them any more, so ⛔ "button") | **(A)** Build the three cards exactly as ruled; record the rest as ONE new deferred item `3.19b-D1` (owner BigDev; *"hiding any of these narrows a ruled audience ⇒ a Panel question when raised"*; trigger: before members' death claims go live — Row 46) — ⛔ a gate this story adds. · (B) Write a Panel note now and add a leg on Row 46. · (C) Hide them here — ⛔ the class footgun #89 (a) forbids (an author narrowing). | The status screen keeps lapse / grace lines a family can open (one tap from Home); the ruling's words cover cards only, and `-620` E2 said nothing else on that phone is ruled. Whether that is raised is BigDev's call (observe + escalate — [[feedback_gap_analysis_observational]]). |

**Read the table with these corrections (the table stays as put; these do not change any answer):**
- DL1 (C): the *"a new key on an existing `.strict()` member response breaks every installed app"* sentence is the repo's comment
  (`identity-check-notice.ts:13-14`), the same rule `-542` QE10 sets for `home-sections` — ⛔ `-542`'s own words (`-621` item 1
  attributes it correctly).
- DL3: the departure reaches further than card 2. A failed / loading / 4xx / timed-out read also hides **card 3** (fee optional, paid,
  past P — `-586` item 2, `-588` Q4 A) and **card 1** (`fee_later`) for a member with no report — and cards 1 and 3 are reachable in
  fee-optional Pariwars, the default today. Recorded at landing as `3.19b-D2` (AC9), and on `-621` by its 2026-12-23 dated line
  item 2 (`f63d6370`, before code).
- DL4: the pay screens lose their Home links only while a report stands, once this row lands (the cell's *"⛔ Home card links to
  them any more"* is the target state, ⛔ today's).
- DL4: the note's E2 (evidence, written before the ruling) found no Home card ruled; `-620` rules the three cards only — that, ⛔ E2,
  is why nothing else on the phone is in scope.

**When answered:** ONE author-commit decision entry `2026-12-23-621` (or the next free number — re-grep every local and remote ref,
footgun #88 (a)) recording DL1–DL4 verbatim, committed ALONE before any code ([[feedback_governance_commits_precede_implementation]];
stage the draft in the scratchpad, try the insert, ask once on a refusal — [[project_decision_log_writes_user_inserted]]); then story
→ v1.1. ⚠ If any answer is not (A), re-read every AC, Task and test below for sentences that describe the other option (footgun #86 (a)).

## Acceptance Criteria

**AC1 — The signal (DL1 A, DL2 A).** `GET /api/v1/member/vyawastha-shulk/home-cards`, member session (`requireMemberSession`), returns
`200 { feeCards: boolean }` validated by a new `.strict()` contract `VyawasthaShulkHomeCardsResponse` in
`packages/contracts/src/payments/vyawastha-shulk.ts` (exported through the package index like its siblings). `feeCards` is
`!(await claimDomain.isDeathReportStanding(scopeTx.tx, pariwarId, memberId))` — the ONE predicate, by call; ⛔ a copy of its SQL
(`apps/api/tests/unit/erasure-and-death-report-fence.test.ts` N1 must stay green UNEDITED); ⛔ `lockAndReadDeathReport` (a read takes ⛔
intake lock). The per-outcome table (footgun #89 (b) — each row traced to the guard that answers it):

| Caller / world | Answer | Answered by |
|---|---|---|
| no / invalid session | 401 | `requireMemberSession` preHandler (before the rate limit's preHandler hook) |
| over the per-member read limit | 429 | the route's `rateLimit` (`hook: 'preHandler'`, `perMemberKey`, `deps.config.readRateMax` / 1 min — the `home-sections` shape, `member-home/routes.ts:68`) |
| no claim names the member | `200 { feeCards: true }` | handler |
| a claim names the member, ANY state (`intake_pending`, `denied`, `closed`, `settled` …) | `200 { feeCards: false }` | handler |
| …and that claim has a `member_found_innocent` finding (the only claim) | `200 { feeCards: true }` | handler |
| two claims, ONE released by an innocent finding | `200 { feeCards: false }` | handler |
| a GUILTY finding only | `200 { feeCards: false }` | handler (the predicate's PQ1 swap point — ⛔ re-decided) |
| a claim naming the member in ANOTHER Pariwar | `200 { feeCards: true }` | handler (tenant-bound twice: RLS + `c.pariwar_id`) |
| DB / pool failure | 500 (the global handler) | ⛔ a member id beside the answer in any log line |

Headers: `Cache-Control: private, no-store` (set as the handler's FIRST line, as `member-home/handlers.ts:220` with
`PRIVATE_NO_STORE` `:51`). Route `logLevel: 'warn'` (as `-542` QE10 sets for `home-sections`). The answer is ⛔ logged at any level;
the 500 row holds because the global handler (`error-mapping/index.ts:702`) logs `{ err }` through `@twt/logger`'s serializer, which
drops pg messages and params. The route is session-guarded ⇒ the login-wall walk (over the live route table, ⛔ a list to edit) covers
it and it is ⛔ allow-listed (add a leg copying `login-wall.spec.ts:370-384` with the new URL). The api-client gains
`memberAuth.vyawasthaShulkHomeCards(signal?)` beside `vyawasthaShulkStatus` (`packages/api-client/src/index.ts:646`), passing `signal`
as `memberHomeSections` does (`:729`, 8th argument of `call`), parsing with the contract (type alias import as at `:122` / `:166`).
OpenAPI (BigDev 2026-12-23: *"Add entry"* — the fee module's convention; it varies `-542` QE10's *"⛔ OpenAPI entry"* for
`member-home`, by name — `-621` dated line item 1): `VyawasthaShulkHomeCardsResponse` in
`vyawasthaShulkComponents` (`packages/contracts/scripts/emit-openapi.ts:684-700`) and a `registry.registerPath` right after `/status`
(`:3225-3241`) — 200, 401 (`vyawasthaShulkAuth`), 429; then `pnpm contracts:emit-openapi` and commit `openapi/v1.yaml` (CI
`contracts:check-openapi-determinism` is red otherwise).

**AC2 — The route's header says what `false` means.** The route + handler header: *"`feeCards: false` ⇔ a death report stands
(`-620`); ⛔ add a reason for `false` without a ruling — it would hide fee cards from a member the Panel did not name."* (DL2's cost,
written where the next editor will read it.) Also rewrite `routes.ts`'s header (`:3-8`, *"ALL require a member session and NOTHING
more"*) — it is false once this route carries a rate limit.

**AC3 — The phone's gate (DL3 A).** A new hook `useFeeCardsGate()` in `apps/mobile/components/fee/` (+ `fee-cards-cache.ts`, a file
of its own so `lib/session-context.tsx` imports no hook — the `home-sections-cache.ts` pattern): key
`['fee-cards', 'v1', pariwarId, memberId]` (OUTSIDE every `['member', …]` prefix a payment invalidation touches), options
`{ gcTime: 0, staleTime: 0, meta: { persist: false } }` (`gcTime: 0` is what keeps it off the phone — the provider's
`PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery`, `components/peer-request/peer-request-cache.ts:22`, skips `gcTime === 0`;
`meta.persist` is read only for MUTATIONS there and is kept for parity with `HOME_SECTIONS_CACHE_OPTIONS`); `enabled` only with both
session ids (from `useSession()`, as `useOfferSection.ts:70`); re-read on mount, `useFocusEffect`
and `AppState` `'active'` with `refetch({ cancelRefetch: false })`; retry ONE while nothing is shown, ⛔ on `ApiError` 4xx, ⛔ on a read
timeout (`withReadTimeout` / `KnownPeopleReadTimeout`, as `useOfferSection.ts`). It returns ONE boolean, `feeCardsShown`, true ONLY when
the query's `status === 'success'` AND `data.feeCards === true` (⛔ `data?.feeCards` alone — TanStack keeps old data through a failed
re-read, the 12.4 TR13 trap). A pure `feeCardsShownFrom({ status, data })` is exported for the legs. **While a re-read is in flight
after a fresh `true`** (focus / foreground / mount), `status` stays `'success'` ⇒ the cards keep showing for that one round trip (≤ the
15 s read timeout) — BigDev 2026-12-23: *"Show; name it"*. This is the `useOfferSection` model, chosen; ⛔ gate on `fetchStatus` (the
cards would blink off on every focus for every member). Its costs (`-621` dated line item 3 — named, ⛔ a rule): a family that files
the claim in this app and returns to Home can see a card until the re-read answers `false`; and a claim filed elsewhere (helpline,
staff) while Home stays on screen is learned only at the next focus / foreground / mount — until then the cards show (the
`useOfferSection` model, `-542`). Say both in the hook's header.

**AC4 — Card 1 (`JoiningFeeHomeCard`).** The `fee_later` arm shows only when `feeCardsShown` (in addition to today's
`lockInEntered ∧ ¬paid`). The `finish_joining` arm is UNCHANGED — it is ⛔ a fee card and ⛔ named by `-620` (hiding it would be a
narrowing; and it cannot meet a standing report in production: `nextStep` is non-null only in `pending-kyc` / `pending-fee`
(`packages/domain/src/member/joining-next-step.ts:40,:53`), and the claim door refuses exactly those two states before any claim row
is written (`packages/domain/src/claim/intake-door.ts:46-49`) — so AC6's `finish_joining` column is a synthetic guard leg). Change the
pure decider's signature by adding a third parameter (`joiningFeeCardFor(status, nextStep, feeCardsShown)`), ⛔ a wrapper at the call
site. ⚠ No test calls `joiningFeeCardFor` today — ADD its pure table (AC6). Call `useFeeCardsGate()` in the component BEFORE
`useJoiningNextStepQuery()` (Trap 2).

**AC5 — Cards 2 and 3 (`RenewalStatusWidget`).** `renewalCardFor(fee, renewal, feeCardsShown)` returns `null` when `¬feeCardsShown`,
before today's logic; both arms (`'renewal'` and `'fee_request'`) follow. Everything else in both arms — words, figures, routes, the
`isSuccess` fee gate, the `data`-present renewal gate, the 91-day threshold — byte-for-byte unchanged. Rewrite the header's line 23
(*"⚠ Not built here: hiding it while a death report stands (`2026-12-23-620`, row `3-19b`)."*) as built.

**AC6 — The outcome table (the table IS the test list, footgun #89 (b)).** With every other input set to show the card:

| `feeCardsShown` input | Card 1 `fee_later` | Card 1 `finish_joining` | Card 2 (fee required, past P) | Card 3 (fee optional, paid, past P) |
|---|---|---|---|---|
| fresh success `true` | shows | shows | shows | shows |
| fresh success `false` | **hidden** | shows | **hidden** | **hidden** |
| loading (first read) | hidden | shows | hidden | hidden |
| error / timeout / 4xx | hidden | shows | hidden | hidden |
| success `true`, then a FAILED re-read | hidden | shows | hidden | hidden |
| success `false`, then a success `true` (the finding) | shows | shows | shows | shows |
| success `true`, re-read IN FLIGHT (not yet answered) | shows | shows | shows | shows — chosen (AC3, *"Show; name it"*) |
| success `true`, then a success `false` (a claim filed) | **hidden** | shows | **hidden** | **hidden** |

**AC7 — Account change.** `clearFeeCardsCache(queryClient)` (`removeQueries({ queryKey: ['fee-cards'] })`) runs at ALL FOUR clear-run
sites of `lib/session-context.tsx`, placed directly AFTER `clearHomeSectionsCache(queryClient)` — a position ⛔ existing source regex
spans (`fee-status-cache-clear.test.ts:181` ends at `clearMemberValidityCache`; `appeal-status-section-render.test.ts:588` at
`clearMemberAppealStatusCache`; `offer-shelf-sources.test.ts:65` checks `toContain` only) — re-run all three after the edit.

**AC8 — Nothing else on Home moves.** `app/(tabs)/index.tsx` is ⛔ edited (the order pin `joining-fee-home-card.test.ts:559` and the
source-pin comment trap — [[project_source_pin_first_occurrence_comment_trap]]). `LockInClockWidget`, `OfferSection`, the membership
status screen, both payment screens and every route other than the new one are untouched (DL4 A). ⛔ New member words: no `common.json`
key is added or changed.

**AC9 — Records (at landing — ⛔ before).** `deferred-work.md` `3.14a-D1` **Closed by** Story 3.19b at landing (its own line: *"Closed
by" row `3-19b` at its landing, ⛔ before*) AND a dated line under Story 3.14a's LANDED section (`deferred-work.md:17000`, *"Unchanged,
NOT closed — owner named: `3.14a-D1` …"* — the `3.14-N5` line at `:17001` is the precedent); the new `3.19b-D1` (DL4 A) written at Task
0's answer; NEW **`3.19b-D2`** (BigDev 2026-12-23: *"New 3.19b-D2"*; `-621` dated line item 2) — DL3's failure-mode departure AS
BUILT: a failed / 4xx / timed-out `home-cards` read — and the first round trip of every mount — hides card 2 for a fee-required
member with no death report (`-584` Q2 (d1), `-586` item 2 *"nothing changes"*) and cards 1 and 3 for a member with no death report
(fee-optional Pariwars; `-586` item 2, `-588` Q4 A); plus item 3's two in-flight costs; recorded, ⛔ ruled, ⛔ a gate; Status OPEN;
owner BigDev; trigger: before the first Pariwar is made fee-required (card 2), or the first member complaint (helpdesk / support) of
a missing fee card (cards 1 / 3) — the `-619` dated line 2026-12-23 "Story 3.19a validate v1.2" item 2 (*"Record + trigger"*)
precedent; roster **Row 46 leg (g)** a dated
line: BUILD half ✅ MET on `main` (PR, range, CI runs) — re-derive the row's other legs live and state whether (g) was the last open one
(⛔ claim "Row 46 MET" unless every leg is); `-620` ⛔ edited (its item 5 already says what MET means). Row 66 leg (f) (Home's device
pass — 3.19a asked it at landing) — **ask BigDev** whether this Home change re-opens it, ⛔ pre-decide; tell them DL3 changes all
three cards for EVERY member (they now appear only after one round trip, and ⛔ at all after a failed read). The friction-budget AC-4
gate WILL go red on any `apps/mobile/` change (`scripts/friction-budget/lib.ts:453`, `:548-555`) — a *"Story 3.19b disposition"* block
in `friction-budget.md` (three cards hidden while a death report stands; one round trip before they appear; ⛔ step / field / tap
added) lands with the code. ⛔ "done" before landing;
merged ≠ live ([[project_not_in_production_merge_is_not_golive]]).

## Tasks / Subtasks

- [x] **Task 0 (governance FIRST)** — ✅ DONE 2026-12-23: DL1–DL4 answered A; Decision `2026-12-23-621` committed ALONE (`91ce3aa3`);
  `3.19b-D1` written (`deferred-work.md`, its own records commit with this v1.1); story → v1.1. ⛔ Code before the entry is in the tree.
- [x] **Task 1 — contract + client (AC1)**
  - [x] 1.1 `packages/contracts/src/payments/vyawastha-shulk.ts`: `VyawasthaShulkHomeCardsResponse = z.object({ feeCards: z.boolean() }).strict()` + its type; header comment carries AC2's sentence and the frozen-key rule (*"a new key is a NEW endpoint"* — the `home-sections.ts:10-12` wording).
  - [x] 1.2 `packages/contracts/tests/payments-vyawastha-shulk.test.ts` (EXISTS — the 3.17 file; extend it): key set EXACTLY `['feeCards']`; an extra key REFUSED; a non-boolean REFUSED.
  - [x] 1.3 `packages/api-client/src/index.ts`: `vyawasthaShulkHomeCards(signal?)` on the member client (mirror `vyawasthaShulkStatus`, `:646`, and how `memberHomeSections` threads its `signal`, `:729`); a client test like `packages/api-client/tests/member-home-sections-client.test.ts` (path, parse, extra key refused).
  - [x] 1.4 OpenAPI (AC1): component + `registerPath` in `packages/contracts/scripts/emit-openapi.ts`; `pnpm contracts:emit-openapi`; commit `openapi/v1.yaml`. ⛔ Hand-edit `v1.yaml`. An additive emit renumbers its YAML anchors (`&aNN` — hundreds of apparent deletions in the diff): check it by loading old and new with a parser that resolves anchors and diffing the objects ([[project_openapi_yaml_anchor_renumbering]]).
- [x] **Task 2 — the route (AC1, AC2)**
  - [x] 2.1 `apps/api/src/modules/vyawastha-shulk/routes.ts`: register after `/status` (`:71`) with `schema.response[200]`, `logLevel: 'warn'`, `preHandler: [memberSession]` as a FRESH array literal (⛔ a shared const — the rate-limit plugin pushes its preHandler onto the route's array, so a shared one collects every route's limiter; 13.3c, `field-worker/routes.ts:338`), `config: { rateLimit: read }` built exactly as `member-home/routes.ts:68` (import `perMemberKey`, `RouteRateLimit` from `../../plugins/rate-limit/index.js`; `deps` is already the registrar's 2nd argument, `routes.ts:29`).
  - [x] 2.2 `handlers.ts`: `homeCards(request, reply)` (add `import type { FastifyReply }` — `:43` imports only `FastifyRequest`) — `reply.header('cache-control', 'private, no-store')` FIRST, then `memberCtx` → `openScopeTx` → `claimDomain.isDeathReportStanding` → `closeScopeTx(scopeTx, ok)` (the `status` handler's try/finally shape, `:431-467`). ⛔ `request.log` line carrying the answer. ⛔ Write the string `'member_found_innocent'` anywhere in the fee module's code (a comment is safe) — `erasure-and-death-report-fence.test.ts` N1-literal (`:445`) allows it only in five files.
  - [x] 2.3 Re-grep `apps/api/tests/unit/` for any new fence over the fee module (at `caf57aea3`: none pins its route list or imports; N1 / N1-literal / TR1 are not caller allow-lists — a new caller is fine).
- [x] **Task 3 — the gate (AC3, AC7)**: `apps/mobile/components/fee/fee-cards-cache.ts` (`feeCardsKey`, `FEE_CARDS_CACHE_OPTIONS`, `clearFeeCardsCache`), `apps/mobile/components/fee/useFeeCardsGate.ts` (model: `components/offer-shelf/useOfferSection.ts` — copy its retry / re-read / focus / AppState mechanics, ⛔ import from it; its header explains each choice — carry the reasons, cite `-620`); `lib/session-context.tsx` four clear sites.
- [x] **Task 4 — the cards (AC4, AC5, AC6)**: `JoiningFeeHomeCard.tsx` (`joiningFeeCardFor` third param; `useFeeCardsGate()` called BEFORE `useJoiningNextStepQuery()`; header: card 1 hidden while a death report stands, `-620`); `RenewalStatusWidget.tsx` (`renewalCardFor` third param; header line 23 rewritten). Both call `useFeeCardsGate()` (TanStack dedupes the two observers onto one key; both sit on the Home tab, so `gcTime: 0` collects only when both unmount). Keep every new file OUT of `components/offer-shelf/` — the microcopy gate scans that folder and bans the word "report" (`microcopy.yaml:36`, `:416-417`); `components/fee/` and `components/renewal/` are not scanned.
- [x] **Task 5 — tests**: see Testing. Fix the two card-test harnesses FIRST (Traps 1, 2). Run `pnpm --filter @twt/contracts test`, `pnpm contracts:check-openapi-determinism`, `pnpm --filter @twt/api-client test`, `pnpm --filter @twt/api test` (unit + the new/edited integration specs on a live DB — [[index_ci_and_db_tests]]), `pnpm --filter @twt/api typecheck` (4 GB heap already set), `pnpm --filter @twt/mobile test`, `pnpm --filter @twt/mobile typecheck`, lint on touched files, and the root gates `pnpm microcopy:test` + `pnpm microcopy:check` ([[project_ci_root_gates_and_ubuntu_runner]]) — no copy changes, but run them — and the friction-budget gate after writing the `friction-budget.md` disposition (AC9).
- [x] **Task 6 — device pass** (run it yourself — [[feedback_run_emulator_pass_without_asking]]; TalkBack non-blocking — [[feedback_talkback_pass_non_blocking]]): emulator `Pixel_9`, a dev client from THIS worktree, Metro + API from this worktree (prove cwd with `lsof`), a throwaway `postgres:16.16-alpine` (3.19a's device re-pass recipe — its Review Findings; seed script untracked and DELETED after). Legs: (a) a fee-optional lock-in unpaid member → card 1 shows; seed a claim naming them → return to Home (focus) → card 1 GONE; seed a `member_found_innocent` finding → foreground → card 1 BACK. (b) a fee-optional paid-past-P member → card 3 shows; claim → gone. (c) a fee-required paid-past-P member → card 2 shows; claim → gone. (d) kill and cold-start the app while a report stands → ⛔ card flashes (the gate is never persisted). (e) one bite: the API from a detached worktree at the baseline → the card stays after the claim (RED), then GREEN on this branch. Screenshots in the scratchpad; say "not durable". Seeds (3.19a's seed script was deleted — write a new untracked one): a claim via `claim.projectClaimState` (the body's pattern at `apps/api/tests/integration/member-home-sections.spec.ts:104-130`, for the untracked script — the integration spec uses the shared fixture instead, Testing), table `claims` (`deceased_member_id`); the finding by `claim.recordMemberInnocenceFinding` (as `_death-report-fixture.ts` `findInnocent`), or the raw `claim_nominee_findings` INSERT of `packages/domain/tests/integration/member/renewal-death-report.spec.ts:89-95`. (3.19a's recipe: its story `:172-190`, `:266-290`.)
- [x] **Task 7 — records (AC9)** at review / landing, each records commit alone: `3.14a-D1` Closed by + the `:17000` dated line; `3.19b-D2` (DL3's departure as built); Row 46 (g) dated line; the Row 66 (f) question to BigDev; ledger entry (⚠ re-read every branch's ledger letters and decision ids before each records commit — 6.22d is live beside this row; whichever branch lands second relabels any clash, header AND row-block lines, the `2026-12-20k` pattern). ✅ DONE 2026-12-24 at landing (PR #411): `3.14a-D1` Closed by + the Story 3.14a LANDED-section line; `3.19b-D2` written; Row 46 (g) dated line (BUILD half MET; Row 46 stays OPEN, (e) and (f) open); ledger `2026-12-24b`. ⛔ Not a record: the Row 66 (f) question — BigDev's call, put to them after the landing, ⛔ answered.

### Review Findings

Code review round 1 — 2026-12-23, `7253fb236..3e833c358` (baseline = `origin/main`), full mode. Three layers completed (Blind Hunter and
Edge Case Hunter on the 19-file code diff; Acceptance Auditor on the full branch diff + this story + `-620` / `-621` verbatim + the AI-6-5
checklist); no failed layers. Triage: **0 decision-needed, 1 patch, 1 defer, 20 dismissed.** No AC violation; no checklist REAL GAP.
Nothing was run in this round (the layers read; no suite was re-run).

- [x] [Review][Patch] **3.19b-CR1-P1 (medium) — nothing pins that the HOOK's own query is `gcTime: 0` / `staleTime: 0`, so a mutant that drops the `...FEE_CARDS_CACHE_OPTIONS` spread survives every test and the "pinned by M4" claim is overstated** [`apps/mobile/tests/unit/fee-cards-gate.test.ts:234`, `apps/mobile/components/fee/useFeeCardsGate.ts:62`]. Violates AC3 / `-621` DL3 ("never persisted, re-read on mount"). The only persistence leg checks the exported constant with `toEqual`, then builds its OWN query by hand with that constant and dehydrates it; no leg reads `options.gcTime` / `options.staleTime` off a query the hook created, and none hydrates a persisted `{ feeCards: true }` and mounts the gate (where, with the spread gone, the cards would show at once on a hydrated `true` while the re-read is in flight). Mutant M4 (Dev Record) mutated the constant, not the hook's use of it. Fix (test-only, unambiguous): after rendering the hook, assert `client.getQueryCache().find({ queryKey: feeCardsKey(p, m) })!.options.gcTime === 0` and `staleTime === 0`; add one leg that hydrates `{ feeCards: true }` under the key and asserts no card shows until the read answers (or that the persisted-style entry is not in `dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS)` taken from the CLIENT the hook rendered into); re-mutate (drop the spread) and prove the new leg RED; correct the Dev Record's M4 line. Sources: blind (`gcTime` as the single guard) + auditor F1.
- [x] [Review][Defer] **3.19b-CR1-W1 (low) — the Niyamavali clause number for *"Membership renews annually on payment of the renewal Vyawastha Shulk"* is `§2.3` in `-620` / `-621` / this story and `§2.2` in the 2026-11-21 routing note and the sprint-change proposal** [`.decision-log.md` `-620`, `-621`; this story line 64] — deferred, pre-existing (carried from the ratified `-620` text; the legal corpus is private by design, so it cannot be settled here, and ratified text is superseded, never re-read — [[feedback_supersede_never_reinterpret]]). The family-11 verdict is "consistent" either way; only the number may be wrong. Fix the cite at landing (Task 7) once someone with the corpus confirms.

**Applied (round 1, BigDev: "1" — apply every patch):** `3.19b-CR1-P1` — one leg added to `apps/mobile/tests/unit/fee-cards-gate.test.ts` ("the query the HOOK creates is gcTime 0 / staleTime 0 under the app's defaults, and the app's dehydrate filter leaves it out"): it reads `options.gcTime` / `options.staleTime` off the query the hook created, under the app's real defaults (asserted non-zero first, so the override is really tested), and dehydrates the CLIENT the hook rendered into. ⛔ The hook is unchanged. A hydrated-`true` leg was considered and NOT added: with the spread present a hydrated entry would still show during the mount re-read (status `success`), so the protection is the dehydrate filter keeping the entry out, which the new leg pins. **Mutant M14** — the hook's `...FEE_CARDS_CACHE_OPTIONS` spread dropped: the new leg RED (`expected 604800000 to be +0`), and the other 21 legs stayed GREEN (which is the gap this finding named); the hook restored byte-for-byte (`git diff` empty). File: 22/22 GREEN; mobile `tsc` and `eslint` on the file clean. Not run: the wider mobile suite (the diff is one added test).

Dismissed (20), by reason, for the record:
- **Named cost / ratified, not a defect (6):** a joined in-flight read can return a pre-filing `true` until the next focus (`-621` dated line item 3, BigDev *"Show; name it"*; in the hook header; `3.19b-D2`); the two pay screens, the status screen's lapse lines and `lock_in.rationale` are not gated (`-621` DL4, `3.19b-D1`, the server `confirm` already refuses under a standing report); a `denied` / `closed` / `settled` claim keeps the cards hidden until an innocent finding (`-620` item 4 *"any claim state, released only by … innocent"*, the cost accepted as put); the endpoint tells the member a claim exists (`-620` item 4 ratifies *"a member-readable "a death report stands" signal"*); Home-only gating and card (b) `finish_joining` ungated (`-620` item 2 names three cards; (b) is unreachable under a standing report — the claim door refuses pending-KYC / pending-fee at filing); the `§2.3` / `§2.2` point is W1 above.
- **Unreachable or the model's own pattern (6):** a 429 on the per-member `read` limit hides the cards (120 / min per member per route, `READ_RATE_MAX`; joined reads, so a tab-around is one read — the `home-sections` shape, same 4xx fail-closed); a new app against an API without the route (`404` ⇒ hidden — deploy order, API first; DL3's *"a 4xx ⇒ hidden"*, to be said in `3.19b-D2` at landing); a DB scope tx per Home mount / focus (the `home-sections` read does the same; no lock); `VYAWASTHA_SHULK_HOME_CARDS_LOG_LEVEL` exported but unused elsewhere (`HOME_SECTIONS_LOG_LEVEL` is the same shape); the positional `call(...)` argument pile (the file's own idiom); positional boolean on the pure deciders (the third param is REQUIRED — no default-`true` branch, the point of AC4 / AC5).
- **Cosmetic or thin test shape, no behaviour at risk (8):** a garbled `signal ... (auth). ⛔ Records anything.` JSDoc; import order in `api-client`; comments cite decision numbers; the gate imports `KnownPeopleReadTimeout` / `withReadTimeout` from the known-people module (the 12.4 gate's own import; extraction waits for a second consumer — [[feedback_no_premature_package]]); the hook-order comment in `JoiningFeeHomeCard`; the DB-failure test patches `pool.connect` and matches on SQL text (restored in `finally`; the 500 is asserted); the retry test waits on real timers (`waitFor` 4000 ms); the OpenAPI path is hand-registered in `emit-openapi.ts` (the repo's pattern; `contracts:check-openapi-determinism` is the gate); the other-Pariwar leg is labelled SANITY (the RLS-bypassed tenant proof is `packages/domain/tests/integration/claim/death-report.spec.ts`); AC6's timeout row has no RENDERED-card leg (same `status: 'error'` path as the legs that exist); `useFeeCardsGate()` returns `{ feeCardsShown }`, an object, where AC3 says "one boolean" (no behavioural difference).

AI-6-5 families touched (Acceptance Auditor): 2 covered-by-construction (a read, no lock; the claim-filed-during-read race is a named cost); 3 covered-by-test (peer leg, 401 leg, other-Pariwar leg, the login-wall leg; no mutation route); 6 covered-by-construction (`.strict()` one-field body; contract + client tests refuse an extra key); 9 covered (the omitted intake lock and the DL3 departure are documented); 10 covered, with one overstatement — CR1-P1's "pinned by M4"; 11 consistent (see W1 for the cite); 12 covered-by-construction (session member only; no client id); 13 (a)(b)(c) covered-by-construction (no JSX added), (d) nothing owed (the ratified state is an absence, *"no words"*); TalkBack not run, non-blocking (`-568`). Families 1, 4, 5, 7, 8 not touched.

## Dev Notes

### What exists (read before editing — current state, change, keep)

- **`packages/domain/src/claim/death-report.ts`** — `isDeathReportStanding(db, pariwarId, memberId): Promise<boolean>` (`:83-92`, a
  single `SELECT EXISTS` over `standingReportWhere`). ⚠ A LEAF (imports only `drizzle-orm`, `../db.js`, `../ids/index.js` — TR1 in the
  fence test). **Keep:** ⛔ edit this file; ⛔ a new domain export is needed. Callers today include `kyc-documents/handlers.ts:144`
  (member route, same `scopeTx.tx` call shape — copy it).
- **`apps/api/src/modules/vyawastha-shulk/`** — `routes.ts` (`/status` `:71`, `/renewal-status` `:82`, ⛔ rate limit on either),
  `handlers.ts` (`status` `:431-467`: reads the fee switch BEFORE the scope tx, then receipt / state / gate / year inside it; ⛔ cache
  header). **Change:** one route + one handler. **Keep:** every existing route byte-for-byte.
- **`apps/api/src/modules/member-home/`** — `home-sections` (`routes.ts:69-78`, `handlers.ts:219-247`) is the shape to copy for the
  rate limit, `no-store` and the uniform-answer reasoning; ⛔ add anything to this module (fence `modules-shelf.test.ts:90-119`; DL1).
- **`apps/mobile/components/fee/JoiningFeeHomeCard.tsx`** — `joiningFeeCardFor(status, nextStep)` (`:40-47`): `fee_later` when
  `status.lockInEntered && !status.paid`, else `finish_joining` when `nextStep != null`; call site `:57` passes `status.data` with ⛔
  `isSuccess` check (unchanged by this story — the gate is a separate input); `JOINING_FEE_HREF` (`:23`) is imported by the widget.
- **`apps/mobile/components/renewal/RenewalStatusWidget.tsx`** — `renewalCardFor(fee, renewal)` (`:52-66`); call site `:92-95`
  (`feeStatus.isSuccess ? feeStatus.data : undefined`, then `data`); `fee_request` branch `:97-122` (3.19a), renewal branch `:124-183`
  (`renewal.lapsed` = *"Your membership has lapsed. Renew so your family can again receive your colleagues' support."*, live region
  `polite`). Header `:22` (mutual exclusion with `fee_later`), `:23` (the "not built here" line this story replaces).
- **`apps/mobile/components/offer-shelf/useOfferSection.ts`** + **`home-sections-cache.ts`** — the model gate (three states, retry
  rule, re-read on focus + foreground, never persisted, cleared at four sites). This story needs only ONE boolean (no "absent" side
  effect — there is no cache to clear on a definite no), so ⛔ copy the three-state type; copy the mechanics.
- **`apps/mobile/lib/query-client.ts:15-22`** — defaults `staleTime` 1 h, `gcTime` 7 d (MMKV persister), `refetchOnWindowFocus: false`,
  `refetchOnReconnect: false` ⇒ the gate MUST override them (AC3) or a persisted `true` from before a filing shows the cards on a cold
  start for up to an hour (footgun #90 (c): `staleTime` is not a bound when focus refetch is off and the cache persists).
- **`apps/mobile/app/(tabs)/index.tsx`** — `:99` `<LockInClockWidget />`, `:103` `<JoiningFeeHomeCard />`, `:104`
  `<RenewalStatusWidget />`, `:109` `<OfferSection />`; ⛔ Home-level gating — each entry hides itself. ⛔ Edit (AC8).
- **Nothing in the claim flow invalidates Home reads** (`app/(claim)/` has ⛔ `invalidateQueries`): a family that files on this phone
  returns to Home and the gate's FOCUS re-read hides the cards; a claim filed elsewhere (helpline 6.40, staff) is learned at the next
  focus / foreground / mount. ⛔ Add an invalidation to the claim flow (out of scope; the focus re-read is the mechanism, as for offers).

### Who reaches the hide beyond the obvious (trace, footgun #87)

- **A living member wrongly reported** — the ruled cost; also loses card 1 if they never paid (`-620` names card 1 too).
- **A removed member** (`-618` Q3 A keeps their fee cards until the sign-in switch) — unaffected unless a death report ALSO stands.
- **A suspended member** — unaffected unless a death report also stands (the predicate reads only death reports).
- **EVERY member, in a failure mode** — DL3: no card until the first read of this process succeeds; none at all while reads fail
  (`3.19b-D2`).
- **A member whose claim is refused / withdrawn / closed with no investigation, or found guilty** — cards stay hidden for good (the
  predicate; `-590`'s accepted cost, now reaching the cards). ⛔ Re-decided here.
- **A member in another Pariwar named by a claim** — cannot happen across tenants (the predicate binds `c.pariwar_id`).

### Traps (inherited — each has bitten this codebase)

1. **Existing card tests go RED on this change** (footgun #90 (b)) — fix the HARNESS of both files first; then every existing `it`
   body passes UNEDITED, EXCEPT: (i) the `renewalCardFor` `it.each` body (`renewal-status-widget.test.ts:~261`) becomes
   `renewalCardFor(fee, renewal, true)`; (ii) every "nothing shows" leg (e.g. `joining-fee-home-card.test.ts:166-174`, `:231-239`,
   `:241-249`; `renewal-status-widget.test.ts:136-137`, `:189`, the `settled()` legs) first waits for
   `client.getQueryState(feeCardsKey(p, m))?.status === 'success'` — put the wait in the `settled()` helper where one exists, else one
   line per leg. Without it the leg passes VACUOUSLY while the gate is still pending, whatever it claims to test.
   - (a) `apps/mobile/tests/unit/renewal-status-widget.test.ts` (mock `:34`) and `joining-fee-home-card.test.ts` (mock `:45`) mock
     `../../lib/member-api`'s `memberAuth` — add a `vyawasthaShulkHomeCards` stub. In the joining file the `beforeEach` `mockReset`
     loop (`:131`) wipes hoisted `vi.fn`s ⇒ give it `mockResolvedValue({ feeCards: true })` in `beforeEach`, as `mock.next` at `:133`
     (TanStack errors on `undefined` data).
   - (b) The gate calls `useSession()` (throws outside a provider, `lib/session-context.tsx:294-298`) and imports `withReadTimeout` /
     `KnownPeopleReadTimeout` from `components/known-people/useKnownPeopleQueries` (which pulls `lib/known-people-api` → secure-store,
     and `session-context` → `app-language` → `react-native-mmkv`). Neither card test mocks these ⇒ every render throws. Add
     `vi.mock('../../lib/session-context', …)` returning `{ session: { pariwarId, memberId }, isLoading: false }` and
     `vi.mock('../../components/known-people/useKnownPeopleQueries', …)` with a passthrough `withReadTimeout` and a
     `KnownPeopleReadTimeout` class — copy `offer-section-render.test.ts:89-107`. Same for the new `fee-cards-gate.test.ts`.
   - (c) The `renewalCardFor` table (`renewal-status-widget.test.ts:246-262`): its rows are data only; the call is in the one `it.each`
     body — pass `true` there (exception (i); tests are outside `tsc`, so a two-argument call fails at RUNTIME, `undefined` ⇒ `null`),
     and add `false` rows. `joiningFeeCardFor` has ⛔ pure legs today — ADD them.
   - Re-run `offer-section-render.test.ts` (mocks both cards to null, `:185-186` — unaffected) and `offer-shelf-sources.test.ts`.
2. **`useFocusEffect` mocks**: `renewal-status-widget.test.ts:47` stubs it as a no-op and its `AppState` mock drops the handler (`:50`)
   ⇒ that file can ⛔ trigger a re-read (use `client.refetchQueries({ queryKey: ['fee-cards'] })` there, or put re-read legs elsewhere).
   `joining-fee-home-card.test.ts:63-75` runs the effect but holds ONE slot (`mock.focus` / `mock.blur` are overwritten by the last
   effect registered) ⇒ the gate's focus effect would steal the next-step query's slot and the R1 legs `:294`, `:328`, `:349`, `:368`
   go RED. Fix both ways: change the mock to keep a `Set` of effects that `mock.focus` / `mock.blur` iterate, AND call
   `useFeeCardsGate()` before `useJoiningNextStepQuery()` in the component.
3. **TanStack keeps `data` through a failed re-read** — decide on `status === 'success'` (AC3; [[index_tanstack_traps]]).
4. **Tamagui test mock drops props** — irrelevant unless a new a11y assertion is added (none required here).
5. **vitest `-t` is a regex** — a parenthesis in a test name filters everything out with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
6. **Markdown in JSDoc** (`**…**/`) closes the comment ([[project_markdown_emphasis_closes_jsdoc]]); Prettier not enforced — hand-format.
7. **Cross-tenant leg under RLS is vacuous** (footgun #83 (b)): the API runs as `twt_app`, so RLS hides another Pariwar's claim with or
   without the predicate's `c.pariwar_id` binding. The domain spec already pins it with RLS bypassed (`death-report.spec.ts`); the API
   leg is a sanity leg — say so in its name, ⛔ call it a tenant proof.
8. **Type-only import cycle** — import `claim` from `@twt/domain` in the API handler (as today), ⛔ deep-import `death-report.ts`
   ([[project_type_only_import_cycle_trap]]).
9. **Contracts tests run outside tsc** — a new required field elsewhere would break fixtures; this story adds a NEW schema only
   ([[project_contracts_tests_outside_tsc]]).
10. **A shared `preHandler` array collects every route's rate limiter** (Task 2.1); **the `'member_found_innocent'` literal is fenced**
    (Task 2.2).
11. **The gate's `retry` overrides the test clients' `retry: false`** — a plain `Error` / 5xx is retried once after TanStack's ~1 s
    delay, so a `waitFor` (1 s default) on the error row can time out: use `ApiError` 4xx for the 4xx row; fake timers or a longer
    `waitFor` timeout for the 5xx row. A schema failure (ZodError, ⛔ `ApiError`) is retried once — harmless.

### Testing

- **API integration** — a new `apps/api/tests/integration/vyawastha-shulk/home-cards.spec.ts` (live DB): one leg per AC1 table row,
  seeded with the SHARED fixture `apps/api/tests/integration/_death-report-fixture.ts` — `fileClaim(t, p, m)` (`:34`),
  `forceClaimState(t, cid, state)` (`:60`, any state incl. `denied` / `closed`), `findInnocent(t, p, cid)` (`:207`, calls
  `claim.recordMemberInnocenceFinding`), `seedMemberAt` / `seedLifecycleMember`; the GUILTY row via `claim.recordMemberGuiltFinding`
  (`packages/domain/src/claim/nominee-lock.ts:249`) inside the fixture's `inScope` (no helper exists). ⛔ `member-home-sections.spec.ts`'s
  `claimOf` (a closure over that spec's `t` / `member()`, `open` / `settled` only — not importable). Plus: `cache-control` header; the
  429 after `readRateMax` (the `home-sections` rate-limit leg `:185` shape — `createTestApp({ env: { READ_RATE_MAX: '2' } })`,
  `[200, 200, 429]`, a second member still 200); a log-capture leg that no line carries `feeCards`, using the INTEGRATION capture
  (`createTestApp({ logStream })`, `member-home-sections.spec.ts:2-35`) WITH its positive control (Fastify never logs bodies, so
  without a control the leg is vacuous) — ⛔ `unit/member-home-sections-log.test.ts` (it tests home-sections' OWN catch, which this
  handler does not have). A mutated leg: replace the call with `false` and see the "claim stands" row go RED —
  say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
- **Login wall** — `apps/api/tests/integration/login-wall.spec.ts`: a leg like `:370` (in the walk, member-guarded, ⛔ allow-listed).
- **Contracts / client** — Task 1.2, 1.3.
- **Mobile** — a new `apps/mobile/tests/unit/fee-cards-gate.test.ts`: `feeCardsShownFrom` for success-true / success-false / pending /
  error / error-after-success-true; the hook's retry rule (one retry on a 5xx while nothing shown; ⛔ on 4xx; ⛔ on timeout); re-read on
  focus and on `AppState` `'active'`; ⛔ persisted — model on `offer-shelf-sources.test.ts:244-258`
  (`dehydrate(qc, PEER_REQUEST_DEHYDRATE_OPTIONS)` leaves the `['fee-cards', …]` query out; `gcTime: 0` is what does it) — ⛔
  `fee-status-cache-clear.test.ts:91` (plain `dehydrate`, proves removal by the clear, not exclusion); `clearFeeCardsCache` removes only
  `['fee-cards']`. Extend `renewal-status-widget.test.ts` and `joining-fee-home-card.test.ts` with AC6's rows (rendered, through the real
  `QueryClient` and the mocked transport: `{ feeCards: false }` ⇒ ⛔ testID `fee_request-card`, ⛔ `fee_later` card, ⛔ renewal card —
  the renewal arm has NO testID, assert by its text `renewal.title` / `renewal.paid_through_label` and ⛔ add one (AC5);
  `finish_joining` still shows with `{ feeCards: false }`). Re-read rows ("then a failed re-read", "then `true`", in-flight) go in the
  joining file (after Trap 2's fix) or the gate file — with "then `false`" (a claim filed) among them. ADD `joiningFeeCardFor`'s pure
  table. In `fee-cards-gate.test.ts` also: success-`true` then success-`false` ⇒ hidden; and an in-flight leg (a deferred
  `vyawasthaShulkHomeCards` promise after a fresh `true` ⇒ `feeCardsShown` stays `true` until it settles — the chosen behaviour). Extend `fee-status-cache-clear.test.ts` with a `clearFeeCardsCache` count pin (= 4) and an adjacency
  regex `clearHomeSectionsCache\(queryClient\)\s*\n\s*clearFeeCardsCache\(queryClient\)` (= 4).

### Project structure

`packages/contracts`, `packages/api-client`, `apps/api` (fee module), `apps/mobile` (fee + renewal components, session context).
⛔ `packages/domain` edit, ⛔ migration, ⛔ flag (a flag is a capability-bar entry — footgun #80), ⛔ i18n, ⛔ `packages/ui`, ⛔ admin.
Commit on this story branch only ([[feedback_commit_on_story_branch]]); check the branch before every commit
([[feedback_concurrent_review_agents_mutate_tree]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]);
land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### Parallel work (checked 2026-12-23)

One other worktree: `.claude/worktrees/6-22d-fraud-register-member-ban` (`story/6-22d-fraud-register-refer-impose-lift-and-member-ban`),
over `7253fb236`, ONE records commit (`58ac39870`, amended from `7494abc9d`; story v1.0 + `sprint-status.yaml`, ledger `2026-12-23k`),
⛔ code; its N8 leaves `death-report.ts` and the release rule unedited unless its PQ3 is ruled B; it uses `-622` and names `-621` and
ledger letters `i` / `j` as 3.19b's — ⛔ collision when checked (re-check before every records commit, Task 7). ⚠ 6.22d is the fraud register — the producer of the `member_found_innocent` finding
this story's signal turns on. If it changes WHICH finding releases a report (the PQ1 swap point), the change happens in
`death-report.ts` and this route follows it for free (it calls the predicate). Re-check its branch before rebasing / landing
([[feedback_check_story_branches_before_analysis]]).

### Previous story intelligence (3.19a)

- 3.19a built card 3 as the `fee_request` branch of `RenewalStatusWidget` (`-619` DL1 A) — cards 2 and 3 are ONE component and slot.
- Its review found a server cache that outlived a payment (`3.19a-CR1-P1`) — here ⛔ server cache sits on the path (the fee module's
  reads are computed per request; the validity cache is only behind `GET /member/validity`).
- Its device pass recipe (dedicated `postgres:16.16-alpine`, real OTP sign-up, untracked seed deleted after, a bite run from a
  detached worktree at the pre-change commit) is the model for Task 6.
- Its records pattern: each records commit ALONE; "Closed by" only at landing; roster lines dated, ⛔ criteria edited.

### Git intelligence (last commits on `main`)

`7253fb236` / `36b872922` / `a5bd622ff` — 3.19a's landing records, friction-budget disposition, device re-pass (records only);
`79b69855c` — the validity-cache receipt-count patch (`packages/domain/src/validity-cache/store.ts`); `56efd3807` — review records.
⚠ The friction-budget gate (AC-4) went RED on 3.19a's first `ci:local` until a disposition was written in `friction-budget.md` — it
fires on ANY `apps/mobile/` change, so this story writes its disposition WITH the code (AC9) ([[project_friction_budget_baseline_ratchet]]).

### Latest tech

No new library. TanStack Query v5 (`refetch({ cancelRefetch: false })` joins a running read; `refetch` ignores `enabled` — guard it as
`useOfferSection` does), Fastify rate limit via the repo's `plugins/rate-limit` wrapper, Zod `.strict()` — all as already used in the
files named above.

### References

- `.decision-log.md` — `2026-12-23-620` (items 1–6 + dated line); `-619` item 4 + dated lines; `-590` items 1–3; `-589` items 3, 6;
  `-586` items 1–2; `-584` Q2 (d1), Q3 A; `-588` Q4 A; `-542` QE1 B, QE4, QE5, QE10; `-618` Q3 A.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-20-3-19a-home-fee-cards-after-a-death-report.md` (the question
  as put, the ruling block, E3).
- `_bmad-output/implementation-artifacts/deferred-work.md` — `3.14a-D1` (+ its 2026-12-23 lines).
- `docs/launch-gate-inventory/inventory-roster.md` — Row 46 (`members-claims-go-live`) leg (g) and its 2026-12-23 lines; Row 66 (f).
- Stories `3-19a-…md` (DL1, AC1, AC5, Review Findings, device re-pass), `12-4-grief-context-module-shelf-suppression.md` (the gate),
  `3-14a-…md` (the predicate on dispatch).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), bmad-dev-story, 2026-12-23.

### Debug Log References

- Worktree `.claude/worktrees/3-19b-home-fee-cards-death-report`, branch checked before each commit; `origin/main` fetched, 0 behind
  (`7253fb236`). `pnpm install --frozen-lockfile` in the worktree (it had no `node_modules`).
- Contracts: `payments-vyawastha-shulk.test.ts` 13/13; whole package 113 files / 2037 tests; typecheck clean. OpenAPI emit ADDITIVE
  (32 insertions, 0 deletions — no anchor renumbering this time); `contracts:check-openapi-determinism` ✓.
- api-client: new `vyawastha-shulk-home-cards-client.test.ts` 3/3; whole package 14 files / 73 tests; typecheck clean.
- API: `typecheck` (4 GB) clean; unit suite 125 files / 1598 passed / 1 skipped (incl. `erasure-and-death-report-fence` N1 /
  N1-literal UNEDITED, `modules-shelf`). Re-grep of `apps/api/tests/unit/` for fee-module fences (Task 2.3): only
  `back-prove-input-writers-fence` and `receipt-valid-through-fence`, which pin the confirm writers — neither touched.
- Live DB: a throwaway `postgres:16.16-alpine` (`twt-3-19b-pg`, :5491) — its first `pnpm db:migrate` was refused by the session's
  permission classifier; BigDev chose *"Migrate the throwaway (Recommended)"*, then it migrated. On it: `vyawastha-shulk/home-cards.spec.ts`
  14/14 (every AC1 row — the four claim states, innocent, two-claims-one-released, guilty-only, the other-Pariwar SANITY leg, the
  Pariwar-peer leg, 401, 429 at `READ_RATE_MAX=2`, the log leg WITH its positive control, and the 500 leg: a pg driver error whose
  message names the member → 500, ⛔ id in the body or any line, the `57014` code logged) and `login-wall.spec.ts` 7/7; regression:
  the fee module's other live specs (`vyawastha-shulk.spec.ts` 16, `fee-optional.spec.ts` 20, `renewal.spec.ts` 12) and
  `member-home-sections.spec.ts` 4 — 66/66 with the new spec.
- API mutants on that DB (one at a time, reverted; script in the scratchpad) — all 5 RED: A1 `feeCards: true` constant (9 legs —
  every "claim stands" row, the finding row's first read, the peer leg); A2 no `cache-control` (10); A3 no `logLevel` (the log leg);
  A4 no rate limit (the 429 leg); A5 `preHandler: []` (15, incl. the login-wall walk). ⛔ Mutated: the 500 leg's "no id in a log line"
  — it rests on `@twt/logger`'s serializer (driver errors log their fields, ⛔ message), not on this story's code.
- **Task 6 — emulator pass (2026-12-23, on `2bb93e86e`; run by a forked session, its report CHECKED before recording: the worktree's
  `git status` (only this file and `sprint-status.yaml`, the parent's), the worktree list (the detached baseline removed and pruned), no
  listener on 3000 / 8081, and the legA-1 / legA-4 / legE-2 / legE-3 screenshots viewed).** Android `Pixel_9`, Hindi; a dev client built
  from this worktree (`expo prebuild` + `run:android --no-bundler`, `app-debug.apk` 22:40, installed 22:40:22); Metro from this
  worktree's `apps/mobile` and the API from its `apps/api` (cwd proved with `lsof`; the served bundle carried `vyawasthaShulkHomeCards`,
  `feeCardsShownFrom`, `clearFeeCardsCache`); the throwaway `twt-3-19b-pg` :5491 (REMOVED after). Three members signed up through the
  real OTP / signup routes; an untracked seed (DELETED; it refused any DB but :5491) put M1 in lock-in unpaid, and M2 / M3 at a year from
  2024-12-20 with receipts 2024-12-20 and 2025-12-19 (P 2026-12-20, `days_until_lapse` 88); claims by `claim.projectClaimState`, the
  release by `claim.recordMemberInnocenceFinding`; fee required = a `joining_fee_required` row at `full` before leg (c).
  (a) **PASS** — card 1 *"सदस्यता शुल्क / आप सदस्यता शुल्क दिए बिना जुड़े हैं। आप इसे कभी भी दे सकते हैं। / शुल्क का भुगतान करें"*;
  the claim seeded with Home ON SCREEN ⇒ the card stayed until a focus change (the named claim-filed-elsewhere cost, seen); after
  opening the status screen and Back ⇒ GONE; the innocent finding ⇒ still hidden until background → foreground ⇒ BACK.
  (b) **PASS** — card 3 (*"…आप इसे जब चाहें दे सकते हैं।"*) shown; claim + focus ⇒ gone. (c) **PASS** — fee required, card 2
  *"सदस्यता नवीनीकरण / … / सदस्यता इस तिथि तक मान्य 20 दिसंबर 2026 / सदस्यता नवीनीकरण करें"* shown; claim + focus ⇒ gone.
  (d) **PASS, with a limit** — force-stop + cold start with the report standing: no fee card in 57 frames (~0.5 s apart); the relaunch
  opens on the (claim) family prompt with Home mounted beneath, so Home's first visible frame came after the gate answered, and the
  frame rate cannot rule out a sub-frame flash (the never-persisted rule itself is pinned by the dehydrate legs + mutant M4 — ⚠ as
  first written M4 mutated the CONSTANT only, so a hook that dropped the spread survived; corrected by `3.19b-CR1-P1`, mutant M14).
  (e) **BITE — MOVED to the app side** (the story said the API at the baseline; there `/home-cards` does not exist, this branch's app
  would get a 404 and hide every card for everyone — no bite): Metro from a detached worktree at `7253fb236` (0 gate hits in its
  bundle; same native deps ⇒ same dev client) with this branch's API, M3 with a report standing ⇒ card 2 SHOWN (RED); this branch's
  Metro ⇒ GONE (GREEN). Screenshots in the session scratchpad — ⛔ durable.
  **Not run:** TalkBack (non-blocking, `-568`); pressing any card's button; a real UPI app. **Seen, ⛔ caused here:** the status
  screen's two stacked headers (as 3.19a saw); M1's status read "पंजीकरण लंबित" (the seed wrote no `lock_in_entered` for M1 — a
  seed artefact); every cold relaunch of a reported member lands on the (claim) family prompt first.
- Mobile: whole suite 180 files / 3783 tests; typecheck clean; ESLint rc 0 on every touched file in all four packages;
  `pnpm microcopy:test` 446/446, `pnpm microcopy:check` ✓; `pnpm friction:test` 38/38, `pnpm friction:check` ✓ AFTER the commits
  (AC-4 diffs committed history: before them it reported the facet dormant).
- Mutants (one at a time, each reverted byte-for-byte; script in the scratchpad, ⛔ committed) — all 13 RED: M1 `renewalCardFor`
  ignores the gate (16 legs RED); M2 `joiningFeeCardFor` ignores it (9); M3 the gate reads `data?.feeCards` alone (5 — every
  "then a failed re-read" row + the pure row); M4 `gcTime` 7 d IN THE CONSTANT (the constant's `toEqual` leg — ⚠ NOT the hook's use of it; see M14); M5 one clear site dropped (the behavioural
  signIn leg + the adjacency pin); M6 no focus re-read (6); M7 no foreground re-read (3); M8 retry on a 4xx; M9 retry on a
  timeout; M10 retry while `true` held; M11 no retry at all; M12 gated on `fetchStatus` (4 — every in-flight row); M13 the clear
  removes everything. ⛔ Mutated: the hook-order rule (Trap 2) — with the multi-effect mock it no longer decides any leg.
- **Verification at review, on `3aea962f4` (2026-12-23 / 24; PR #411 — after code review round 1, `5808157c2` + `a6d0eb2b9` + `3aea962f4`).**
  (1) Mobile: the whole suite `env -u DATABASE_URL pnpm --filter @twt/mobile test` — 180 files / 3784 tests (3783 + the `3.19b-CR1-P1` leg).
  (2) `pnpm ci:local` — **44 of 44 jobs green, exit 0**, on a FRESH throwaway `postgres:16.16-alpine` (`twt-3-19b-pg`, :5491; 240 migrations,
  0 `clause_versions` rows at the start; `DATABASE_URL` set to it for this run only), run locally BEFORE the push; the log is in the scratchpad
  (⛔ durable). One run — there was no red run and no re-run. The container was stopped after the device pass. ⛔ GitHub's `ci.yml` on PR #411 is
  the merge gate and had only started when this was written.
  (3) **Emulator re-attestation** (a forked session; its report CHECKED before recording: the worktree `git status` empty, no listener on 3000 /
  8081, `git worktree list` showing only main, this worktree and 6.22d, and the screenshots below VIEWED). `Pixel_9`, Hindi; the dev client
  already installed from this worktree (`app-debug.apk` 22:40, built for the first pass); Metro and the API from this worktree, cwd proved with
  `lsof`; the API on :5491 (`ps -E`); the served bundle carried `vyawasthaShulkHomeCards` (2 hits) and `feeCardsShownFrom` (3). ⚠ **The app,
  API and package code is byte-identical to the first pass** (`git diff 2bb93e86e HEAD -- apps/mobile/{components,lib,app} apps/api/src packages`
  empty) — this RE-ATTESTS the Task 6 pass above on the review tip, it does not add coverage of new code. Three members signed up through the
  real OTP / signup routes and were seeded as before (M1 lock-in unpaid; M2 / M3 paid, P 2026-12-20, 88 days to lapse). (a) **PASS** — card 1
  shown; the claim filed with Home on screen ⇒ the card STAYED until a focus change (the named cost, seen); after the status screen and Back ⇒
  GONE; the innocent finding ⇒ still hidden; background → foreground ⇒ BACK. (b) **PASS** — card 3 shown; claim + focus ⇒ gone. (c) **PASS** —
  fee required, card 2 shown; claim + focus ⇒ gone. (d) **PASS, with a limit** — force-stop + cold start with the report standing: 75 frames at
  about one a second, a pixel check found no fee-card button in any (at most 278 px against 106k–122k when a card shows); Home itself never
  appeared in the loop, only the splash or the (claim) family prompt, and after one Back press Home showed no card; the frame rate cannot rule
  out a sub-second flash. (e) **BITE PASS** — Metro from a detached worktree at `7253fb236` (0 gate hits in its bundle): with M3's report
  standing (server `feeCards: false`) the baseline app SHOWED card 2 (RED); Metro back on this branch, member state unchanged ⇒ card GONE (GREEN).
  TalkBack: not run (non-blocking, `-568`). Screenshots (scratchpad, ⛔ durable) `devpass-3-19b-r2/`: **viewed by the parent** — 09 (claim
  filed, card still there), 11 (gone), 13 (back), 23 (baseline keeps the card), 25 (this branch, gone); **not viewed by the parent** — 15–21 (legs
  b, c, d), which rest on the fork's report (it says it looked at each).
  (4) **Seen on the device, ⛔ this story's, ⛔ fixed here — `3.19b-DP1`:** the login screen turned a typed `9100000191` into an invalid 8-digit
  number. READ in the code: `apps/mobile/app/(auth)/login.tsx:35` does `replace(/^(?:91|0)/, '')` on ANY digit string, so a real 10-digit mobile
  that starts `91` loses its first two digits and fails validation. Unchanged by this branch (the file is not in the diff; it dates from 3.2).
  Recorded in `deferred-work.md`. ⛔ Not run: a unit test of `login.tsx`, the server's own normaliser on such a number.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created (v1.0, 2026-12-23). Task 0 OPEN.
- v1.1 (2026-12-23): Task 0 answered — `-621` (`91ce3aa3`).
- v1.2 (2026-12-23): validated; BigDev's three answers in a `-621` dated line (`f63d6370`, ALONE, before code). Next: Task 1.
- v1.3 (2026-12-23, bmad-dev-story): Tasks 1–4 built and committed (`cc6e357b6` code + tests; `2bb93e86e` the friction-budget
  disposition, records only). The route answers `{ feeCards: !isDeathReportStanding }` (by call, no lock); the phone's
  `useFeeCardsGate` is the `useOfferSection` model with ONE boolean; cards 1 (`fee_later` only) and 2 / 3 (both arms) gate on it;
  `finish_joining` unchanged; `app/(tabs)/index.tsx` and every `common.json` untouched (AC8). Both card-test harnesses fixed as
  Traps 1–2 say — every pre-existing `it` body passes unedited except the `renewalCardFor` `it.each` body (`, true`) and the
  `gateSettled()` waits added to the "nothing shows" legs. OPEN: Task 5's live-DB legs (blocked — Debug Log), Task 6 (device
  pass), Task 7 (records at review / landing). Task 5 then CLOSED on the throwaway DB (Debug Log).
- v1.4 (2026-12-23): Task 6 PASS on the emulator (legs a–d; the bite (e) moved to the app side and RED → GREEN) — Debug Log.
  Row and story → **review**. ⚠ Task 7 stays OPEN BY DESIGN: AC9's records (`3.14a-D1` Closed by + the `:17000` line, `3.19b-D2`, Row 46
  (g), the Row 66 (f) question to BigDev) are written AT LANDING, ⛔ before — the 3.19a precedent (its Task 8 open at review). Owed
  before landing: code review, `ci:local` / CI on the PR. ⛔ Pushed. (⚠ stale since 2026-12-24: reviewed, verified, pushed, PR #411 opened and landed — see v1.7.)

### File List

- `packages/contracts/src/payments/vyawastha-shulk.ts` (M) — `VyawasthaShulkHomeCardsResponse`
- `packages/contracts/tests/payments-vyawastha-shulk.test.ts` (M)
- `packages/contracts/scripts/emit-openapi.ts` (M); `openapi/v1.yaml` (M, emitted)
- `packages/api-client/src/index.ts` (M) — `memberAuth.vyawasthaShulkHomeCards`
- `packages/api-client/tests/vyawastha-shulk-home-cards-client.test.ts` (A)
- `apps/api/src/modules/vyawastha-shulk/routes.ts` (M), `handlers.ts` (M)
- `apps/api/tests/integration/vyawastha-shulk/home-cards.spec.ts` (A), `apps/api/tests/integration/login-wall.spec.ts` (M)
- `apps/mobile/components/fee/fee-cards-cache.ts` (A), `useFeeCardsGate.ts` (A), `JoiningFeeHomeCard.tsx` (M)
- `apps/mobile/components/renewal/RenewalStatusWidget.tsx` (M)
- `apps/mobile/lib/session-context.tsx` (M)
- `apps/mobile/tests/unit/fee-cards-gate.test.ts` (A), `joining-fee-home-card.test.ts` (M), `renewal-status-widget.test.ts` (M),
  `fee-status-cache-clear.test.ts` (M)
- `friction-budget.md` (M) — the Story 3.19b disposition
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (M) — row → in-progress → review (ledger `2026-12-23o`)

### Change Log

- 2026-12-23 — v1.0 created (bmad-create-story), baseline `7253fb236`.
- 2026-12-23 — v1.1: Task 0 answered (DL1–DL4 A, `-621` `91ce3aa3`); `3.19b-D1` written.
- 2026-12-23 — v1.2: validated (three read-only verifiers + hand spot-checks at `caf57aea3`). Card-test harness fixes (session /
  known-people mocks, multi-effect `useFocusEffect`, hook order); `joiningFeeCardFor` pure table added; persistence leg model; OpenAPI
  entry (BigDev *"Add entry"*); shared death-report fixture + guilty writer; integration log capture; fresh `preHandler` array; the
  `member_found_innocent` literal fence; friction-budget disposition; `3.19b-D2` at landing (BigDev *"New 3.19b-D2"*); in-flight
  re-read row (BigDev *"Show; name it"*); `3.14a-D1` second closing site; cites corrected. Then a fresh review of the pass's own patch
  (3 HIGH / 5 MEDIUM / 10 LOW, all applied): 6.22d amended (letter `k`, `-622` — ⛔ collision); the `it.each` body and vacuous
  "nothing shows" legs named as harness exceptions; the answers recorded in a `-621` dated line (`f63d6370`) — OpenAPI varies `-542`
  QE10 by name, DL3's departure widened to cards 1 and 3, the claim-filed-elsewhere cost named; `3.19b-D2`'s wording tightened.
- 2026-12-23 — v1.3: dev started (row → in-progress); Tasks 1–4 built (`cc6e357b6`), friction-budget disposition (`2bb93e86e`);
  live-DB legs and the device pass OPEN.
- 2026-12-23 — v1.4: live-DB legs 66/66 + 5 API mutants RED (throwaway :5491); emulator pass PASS (a–e); status → review; Task 7
  (landing records) open by design.
- 2026-12-23 — v1.5: code review round 1 (bmad-code-review): 0 decisions, 1 patch applied (`3.19b-CR1-P1` — the hook-level persistence leg; mutant M14 RED), 1 deferral (`3.19b-CR1-W1`), 20 dismissed; Dev Record's M4 claim corrected; row stays review (Task 7's landing records open).
- 2026-12-24 — v1.6: verification at review recorded (mobile suite 3784; `ci:local` 44/44 on a fresh DB; emulator re-attestation (a)-(e) PASS, TalkBack not run); `3.19b-DP1` recorded (login drops a leading `91`); PR #411 open; row stays review (Task 7 open).
- 2026-12-24 — v1.7: LANDED on `main` (PR #411, `7253fb236..64ee81109`, fast-forward, 14 commits, SHAs unchanged, `scripts/land.sh 411`; `ci.yml` on the PR tip run `51411236632`, 44/44 on exactly `64ee8110` (the earlier run on `3aea962f4`, `51409890127`, was CANCELLED by the records push — `cancel-in-progress` — ⛔ failed); `main`'s own run for the landed tip (`51416673527`): success, 44/44 on exactly `64ee8110`); Task 7's records written (`3.14a-D1` Closed by, `3.19b-D2`, Row 46 (g)); status → done; `code-escrow-mirror` red on the same push for its recorded cause (`MIRROR_DESTINATION_URL` unset, Story 0.3 Task 8) — ⛔ this story's. Merged != live.
