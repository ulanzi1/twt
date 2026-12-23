---
baseline_commit: 7253fb236
---
# Story 3.19b: The Home fee cards are hidden while a death report stands

Status: ready-for-dev

<!-- v1.0 — created 2026-12-23 by bmad-create-story in worktree `.claude/worktrees/3-19b-home-fee-cards-death-report`, branch
`story/3-19b-home-fee-cards-hidden-while-a-death-report-stands`, baseline `7253fb236` (= `origin/main`, fetched 2026-12-23; the 3.19a
LANDED records commit). The row was MINTED by Decision `2026-12-23-620`'s dated line (BigDev: *"New row, minted now (Recommended)"*);
there is ⛔ `epics.md` entry for it (none is owed — the row is decision-minted, like `3-19a`). Task 0 OPEN (DL1–DL4, BigDev's).
⛔ Validated yet. v1.1 2026-12-23: Task 0 ANSWERED — DL1–DL4 all A (BigDev); Decision `2026-12-23-621` committed ALONE
(`91ce3aa3`); `3.19b-D1` written in `deferred-work.md`. ⛔ Validated yet.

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
  to pay until the finding. … Also needs new work before go-live."*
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

**Policy meaning (AI-10-1):** this story CHANGES the predicate that decides whether three money cards — and with them the app's only
"Pay the fee" buttons — are shown. It changes ⛔ who is covered, who is asked to contribute or who a family is paid for; but it bites on a
benefit indirectly: where the fee is required, a living member wrongly reported dead has no in-app warning or button to pay, so they
can lapse and be uncovered until they pay (the cost the Panel accepted). In the member's terms (`-620`'s own sentence, carried
unchanged): *"While a claim says you have died, the app does not ask you for the membership fee or warn you about renewal; it does
again once a District Admin finds you alive and innocent — and what you owe does not change."* Checked against the Niyamavali (by
`-620`, re-read here — ⛔ new reading): §2.3 (*"Membership renews annually on payment of the renewal Vyawastha Shulk"*) — consistent; the
Niyamavali says nothing about what the app shows ([[feedback_niyamavali_rulebook_not_spec]]); a death report discharges no duty (`-589`
item 6). ⚠ DL3's failure-mode choice (below) adds one more way the cards are hidden (the signal read fails) — named there as a
departure in a failure mode, ⛔ a new rule.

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

Headers: `Cache-Control: private, no-store` (set in the handler, as `member-home/handlers.ts` `PRIVATE_NO_STORE`). The answer is ⛔
logged at any level. The route is session-guarded ⇒ the login-wall walk covers it and it is ⛔ allow-listed (add a leg like
`login-wall.spec.ts:370`'s). The api-client gains `memberAuth.vyawasthaShulkHomeCards(signal?)` beside `vyawasthaShulkStatus`
(`packages/api-client/src/index.ts:646`), parsing with the contract.

**AC2 — The route's header says what `false` means.** The route + handler header: *"`feeCards: false` ⇔ a death report stands
(`-620`); ⛔ add a reason for `false` without a ruling — it would hide fee cards from a member the Panel did not name."* (DL2's cost,
written where the next editor will read it.)

**AC3 — The phone's gate (DL3 A).** A new hook `useFeeCardsGate()` in `apps/mobile/components/fee/` (+ `fee-cards-cache.ts`, a file
of its own so `lib/session-context.tsx` imports no hook — the `home-sections-cache.ts` pattern): key
`['fee-cards', 'v1', pariwarId, memberId]` (OUTSIDE every `['member', …]` prefix a payment invalidation touches), options
`{ gcTime: 0, staleTime: 0, meta: { persist: false } }`; `enabled` only with both session ids; re-read on mount, `useFocusEffect`
and `AppState` `'active'` with `refetch({ cancelRefetch: false })`; retry ONE while nothing is shown, ⛔ on `ApiError` 4xx, ⛔ on a read
timeout (`withReadTimeout` / `KnownPeopleReadTimeout`, as `useOfferSection.ts`). It returns ONE boolean, `feeCardsShown`, true ONLY when
the query's `status === 'success'` AND `data.feeCards === true` (⛔ `data?.feeCards` alone — TanStack keeps old data through a failed
re-read, the 12.4 TR13 trap). A pure `feeCardsShownFrom({ status, data })` is exported for the legs.

**AC4 — Card 1 (`JoiningFeeHomeCard`).** The `fee_later` arm shows only when `feeCardsShown` (in addition to today's
`lockInEntered ∧ ¬paid`). The `finish_joining` arm is UNCHANGED — it is ⛔ a fee card and ⛔ named by `-620` (hiding it would be a
narrowing; and it needs `nextStep != null`, null past the joining states, while the claim door admits from `lock-in`). Change the pure
decider's signature by adding a third parameter (`joiningFeeCardFor(status, nextStep, feeCardsShown)`), ⛔ a wrapper at the call site, so
the outcome legs cover it.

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

**AC7 — Account change.** `clearFeeCardsCache(queryClient)` (`removeQueries({ queryKey: ['fee-cards'] })`) runs at ALL FOUR clear-run
sites of `lib/session-context.tsx`, placed directly AFTER `clearHomeSectionsCache(queryClient)` — a position ⛔ existing source regex
spans (`fee-status-cache-clear.test.ts:181` ends at `clearMemberValidityCache`; `appeal-status-section-render.test.ts:588` at
`clearMemberAppealStatusCache`; `offer-shelf-sources.test.ts:65` checks `toContain` only) — re-run all three after the edit.

**AC8 — Nothing else on Home moves.** `app/(tabs)/index.tsx` is ⛔ edited (the order pin `joining-fee-home-card.test.ts:559` and the
source-pin comment trap — [[project_source_pin_first_occurrence_comment_trap]]). `LockInClockWidget`, `OfferSection`, the membership
status screen, both payment screens and every route other than the new one are untouched (DL4 A). ⛔ New member words: no `common.json`
key is added or changed.

**AC9 — Records (at landing — ⛔ before).** `deferred-work.md` `3.14a-D1` **Closed by** Story 3.19b at landing (its own line: *"Closed
by" row `3-19b` at its landing, ⛔ before*); the new `3.19b-D1` (DL4 A) written at Task 0's answer; roster **Row 46 leg (g)** a dated
line: BUILD half ✅ MET on `main` (PR, range, CI runs) — re-derive the row's other legs live and state whether (g) was the last open one
(⛔ claim "Row 46 MET" unless every leg is); `-620` ⛔ edited (its item 5 already says what MET means). Row 66 leg (f) (Home's device
pass — 3.19a asked it at landing) — **ask BigDev** whether this Home change re-opens it, ⛔ pre-decide. ⛔ "done" before landing;
merged ≠ live ([[project_not_in_production_merge_is_not_golive]]).

## Tasks / Subtasks

- [x] **Task 0 (governance FIRST)** — ✅ DONE 2026-12-23: DL1–DL4 answered A; Decision `2026-12-23-621` committed ALONE (`91ce3aa3`);
  `3.19b-D1` written (`deferred-work.md`, its own records commit with this v1.1); story → v1.1. ⛔ Code before the entry is in the tree.
- [ ] **Task 1 — contract + client (AC1)**
  - [ ] 1.1 `packages/contracts/src/payments/vyawastha-shulk.ts`: `VyawasthaShulkHomeCardsResponse = z.object({ feeCards: z.boolean() }).strict()` + its type; header comment carries AC2's sentence and the frozen-key rule (*"a new key is a NEW endpoint"* — the `home-sections.ts:10-12` wording).
  - [ ] 1.2 `packages/contracts/tests/payments-vyawastha-shulk.test.ts`: key set EXACTLY `['feeCards']`; an extra key REFUSED; a non-boolean REFUSED.
  - [ ] 1.3 `packages/api-client/src/index.ts`: `vyawasthaShulkHomeCards(signal?)` on the member client (mirror `vyawasthaShulkStatus`, `:646`, and how `memberHomeSections` threads its `signal`); a client test like `packages/api-client/tests/member-home-sections-client.test.ts` (path, parse, extra key refused).
- [ ] **Task 2 — the route (AC1, AC2)**
  - [ ] 2.1 `apps/api/src/modules/vyawastha-shulk/routes.ts`: register after `/status` (`:71`) with `schema.response[200]`, `preHandler: [memberSession]`, `config: { rateLimit: read }` built exactly as `member-home/routes.ts:68` (import `perMemberKey`, `RouteRateLimit` from `../../plugins/rate-limit/index.js`).
  - [ ] 2.2 `handlers.ts`: `homeCards(request, reply)` — `memberCtx` → `openScopeTx` → `claimDomain.isDeathReportStanding` → `closeScopeTx(scopeTx, ok)` (the `status` handler's try/finally shape, `:431-467`); `reply.header('cache-control', 'private, no-store')`. ⛔ `request.log` line carrying the answer.
  - [ ] 2.3 ⚠ Check `apps/api/tests/unit/` for a fence over the fee module's route/handler list or its imports (none found at baseline for `isDeathReportStanding` — re-grep) and the OpenAPI generation (the `swagger` plugin collects routes; `/status` has an entry — follow it).
- [ ] **Task 3 — the gate (AC3, AC7)**: `apps/mobile/components/fee/fee-cards-cache.ts` (`feeCardsKey`, `FEE_CARDS_CACHE_OPTIONS`, `clearFeeCardsCache`), `apps/mobile/components/fee/useFeeCardsGate.ts` (model: `components/offer-shelf/useOfferSection.ts` — copy its retry / re-read / focus / AppState mechanics, ⛔ import from it; its header explains each choice — carry the reasons, cite `-620`); `lib/session-context.tsx` four clear sites.
- [ ] **Task 4 — the cards (AC4, AC5, AC6)**: `JoiningFeeHomeCard.tsx` (`joiningFeeCardFor` third param; header: card 1 hidden while a death report stands, `-620`); `RenewalStatusWidget.tsx` (`renewalCardFor` third param; header line 23 rewritten). Both call `useFeeCardsGate()` (TanStack dedupes the two observers onto one key).
- [ ] **Task 5 — tests**: see Testing. Run `pnpm --filter @twt/contracts test`, `pnpm --filter @twt/api-client test`, `pnpm --filter @twt/api test` (unit + the new/edited integration specs on a live DB — [[index_ci_and_db_tests]]), `pnpm --filter @twt/api typecheck` (4 GB heap already set), `pnpm --filter @twt/mobile test`, `pnpm --filter @twt/mobile typecheck`, lint on touched files, and the root gates `pnpm microcopy:test` + `pnpm microcopy:check` ([[project_ci_root_gates_and_ubuntu_runner]]) — no copy changes, but run them.
- [ ] **Task 6 — device pass** (run it yourself — [[feedback_run_emulator_pass_without_asking]]; TalkBack non-blocking — [[feedback_talkback_pass_non_blocking]]): emulator `Pixel_9`, a dev client from THIS worktree, Metro + API from this worktree (prove cwd with `lsof`), a throwaway `postgres:16.16-alpine` (3.19a's device re-pass recipe — its Review Findings; seed script untracked and DELETED after). Legs: (a) a fee-optional lock-in unpaid member → card 1 shows; seed a claim naming them → return to Home (focus) → card 1 GONE; seed a `member_found_innocent` finding → foreground → card 1 BACK. (b) a fee-optional paid-past-P member → card 3 shows; claim → gone. (c) a fee-required paid-past-P member → card 2 shows; claim → gone. (d) kill and cold-start the app while a report stands → ⛔ card flashes (the gate is never persisted). (e) one bite: the API from a detached worktree at the baseline → the card stays after the claim (RED), then GREEN on this branch. Screenshots in the scratchpad; say "not durable".
- [ ] **Task 7 — records (AC9)** at review / landing, each records commit alone: `3.14a-D1` Closed by; Row 46 (g) dated line; the Row 66 (f) question to BigDev; ledger entry.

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
- **A suspended member** — unaffected (`-584` Q3 A).
- **A member whose claim is refused / withdrawn / closed with no investigation, or found guilty** — cards stay hidden for good (the
  predicate; `-590`'s accepted cost, now reaching the cards). ⛔ Re-decided here.
- **A member in another Pariwar named by a claim** — cannot happen across tenants (the predicate binds `c.pariwar_id`).

### Traps (inherited — each has bitten this codebase)

1. **Existing card tests go RED on this change** (footgun #90 (b)): `apps/mobile/tests/unit/renewal-status-widget.test.ts` (mock at
   `:34`) and `joining-fee-home-card.test.ts` (mock at `:45`) mock `../../lib/member-api`'s `memberAuth` — with no
   `vyawasthaShulkHomeCards` stub, the gate never succeeds and EVERY "card shows" leg fails. Add the stub (default
   `{ feeCards: true }`) to both mocks FIRST; then the existing legs must pass UNEDITED. `offer-section-render.test.ts` and
   `offer-shelf-sources.test.ts` mount / read Home too — re-run them. The pure-decider tables (`renewal-status-widget.test.ts:246`,
   `joining-fee-home-card.test.ts` decider legs) gain the third argument — every existing row passes `true`.
2. **`useFocusEffect` mocks differ**: `renewal-status-widget.test.ts:47` stubs it as a no-op; `joining-fee-home-card.test.ts:63-68`
   runs the effect — the gate's re-read legs belong in the file that runs it (or a new file with its own mock).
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

### Testing

- **API integration** — a new `apps/api/tests/integration/vyawastha-shulk/home-cards.spec.ts` (live DB): one leg per AC1 table row
  (seed claims with `member-home-sections.spec.ts`'s `claimOf(p, m, 'open'|'settled')` helper `:101-130` — reuse by import or copy into
  a shared fixture; findings via the domain writer the 6.22 specs use, ⛔ raw INSERT if a writer exists); `cache-control` header; the
  429 after `readRateMax` (the `home-sections` rate-limit leg `:185` shape); a log-capture leg that no line carries `feeCards`
  (`unit/member-home-sections-log.test.ts` shape). A mutated leg: replace the call with `false` and see the "claim stands" row go RED —
  say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).
- **Login wall** — `apps/api/tests/integration/login-wall.spec.ts`: a leg like `:370` (in the walk, member-guarded, ⛔ allow-listed).
- **Contracts / client** — Task 1.2, 1.3.
- **Mobile** — a new `apps/mobile/tests/unit/fee-cards-gate.test.ts`: `feeCardsShownFrom` for success-true / success-false / pending /
  error / error-after-success-true; the hook's retry rule (one retry on a 5xx while nothing shown; ⛔ on 4xx; ⛔ on timeout); re-read on
  focus and on `AppState` `'active'`; ⛔ persisted (the provider's dehydrate leaves it out — `gcTime: 0`, as the `SessionProvider` leg in
  `fee-status-cache-clear.test.ts` proves for its keys); `clearFeeCardsCache` removes only `['fee-cards']`. Extend
  `renewal-status-widget.test.ts` and `joining-fee-home-card.test.ts` with AC6's rows (rendered, through the real `QueryClient` and the
  mocked transport: `{ feeCards: false }` ⇒ ⛔ testID `fee_request-card` / the renewal card / `fee_later` card; `finish_joining` still
  shows with `{ feeCards: false }`). Extend `fee-status-cache-clear.test.ts` with a `clearFeeCardsCache` count pin (= 4) and an adjacency
  regex `clearHomeSectionsCache\(queryClient\)\s*\n\s*clearFeeCardsCache\(queryClient\)` (= 4).

### Project structure

`packages/contracts`, `packages/api-client`, `apps/api` (fee module), `apps/mobile` (fee + renewal components, session context).
⛔ `packages/domain` edit, ⛔ migration, ⛔ flag (a flag is a capability-bar entry — footgun #80), ⛔ i18n, ⛔ `packages/ui`, ⛔ admin.
Commit on this story branch only ([[feedback_commit_on_story_branch]]); check the branch before every commit
([[feedback_concurrent_review_agents_mutate_tree]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]);
land by fast-forward ([[feedback_land_prs_by_fast_forward]]).

### Parallel work (checked 2026-12-23)

One other worktree: `.claude/worktrees/6-22d-fraud-register-member-ban` (`story/6-22d-fraud-register-refer-impose-lift-and-member-ban`),
at `7253fb236`, clean, ⛔ commits, ⛔ story file yet. ⚠ 6.22d is the fraud register — the producer of the `member_found_innocent` finding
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
⚠ The friction-budget gate (AC-4) went RED on 3.19a's first `ci:local` until a disposition was written in `friction-budget.md` — this
story removes cards (no step / field / tap added) — write a disposition line if the gate asks ([[project_friction_budget_baseline_ratchet]]).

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

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created (v1.0, 2026-12-23). Task 0 OPEN.

### File List

### Change Log

- 2026-12-23 — v1.0 created (bmad-create-story), baseline `7253fb236`.
- 2026-12-23 — v1.1: Task 0 answered (DL1–DL4 A, `-621` `91ce3aa3`); `3.19b-D1` written.
