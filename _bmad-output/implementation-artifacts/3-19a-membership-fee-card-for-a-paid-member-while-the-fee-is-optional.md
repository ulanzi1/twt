# Story 3.19a: The "Membership fee" card for a member who has paid, while the fee is optional

Status: ready-for-dev

<!-- v1.0 — created 2026-12-20 by bmad-create-story in worktree `.claude/worktrees/3-19a-fee-card-paid-member`, branch
`story/3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional`, baseline `e47e1242a` (= `origin/main`, fetched
2026-12-19). v1.1 2026-12-20: Task 0 ANSWERED — DL1–DL4 all A (BigDev), recorded as Decision `2026-12-20-619` (committed ALONE
`2d7a8619`); the DL4 Panel note WRITTEN (`d8081d5d`), ⛔ sent. ⛔ Validated yet — run `bmad-create-story validate` in a FRESH context
before `dev-story` ([[feedback_story_validate_footguns]]). -->

## Story

As a **member who has paid the membership fee before, in a Pariwar where the fee is optional, whose paid-for year has ended**,
I want **a calm "Membership fee" card on Home with a "Pay the fee" button**,
so that **I can pay again whenever I wish — the Trust asks, and never warns.**

## The rule (ratified — quote, never paraphrase)

- **`2026-12-12-586` item 1 (Trustee-ratified, DR + KB, option A)** — *"Show a "Membership fee" card to a member who has paid and whose year has passed, while the fee is optional. … No "lapsed", no "grace", no "cover". Same button as today ("Pay the fee")."* The words, as put:

  | | English | Hindi |
  |---|---|---|
  | Title | Membership fee | सदस्यता शुल्क |
  | Body | Your fee helps the Trust with its day-to-day work. You can pay it whenever you wish. | आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं। |
  | Button | Pay the fee | शुल्क का भुगतान करें |

- **`-586` item 2** — who: a member who HAS paid and whose membership year has passed, in a Pariwar where the fee is OPTIONAL. A member in their first year sees nothing yet. A never-paid member keeps the existing "Membership fee" card (`fee_later.*`, unchanged). Where the fee is REQUIRED nothing changes (the renewal card, `-584` Q2 (d1)).
- **`2026-12-13-588` item 4 (Trustee-ratified, Q4 A)** — *"When the year they have paid for ends."* — a member who paid ahead is not asked again until the year they paid for runs out. Narrows `-586` item 2 in part, by name.
- **`-588` item 5 (the session's reading, ⛔ a ruling)** — the predicate `everPaid ∧ now ≥ P` in a fee-optional Pariwar, and *"a member who has paid but has no year yet (identity not confirmed — `P` null) is not shown it."* This story carries both as **the author's reading** (DL5 below), ⛔ a Panel question: `-586` item 2 needs a year that *"has passed"*; with no year there is none to pass, so the ratified text, applied as written, shows nothing ([[feedback_panel_gate_read_ratified_verbatim]]; footgun #89 (a) — this is ⛔ a narrowing).
- **`-586` "Not decided here"** — ⛔ any push, reminder or message about this card (the card only); ⛔ staff copy.
- **`-585` item 4 (author-commit)** — while the fee is optional, every card about it ASKS and never warns: ⛔ "lapsed", ⛔ "grace", ⛔ "renew so your family…".

**Policy meaning (AI-10-1):** ⛔ this story introduces or changes **no predicate that gates a member's access to a benefit** — who is covered, who may be asked to contribute and who a family is paid for are untouched. What it adds decides only **who is asked for money, in words, on Home**. In the member's terms: *"Once the year you paid for has ended, and while your Pariwar's fee is optional, the app shows a card inviting you to pay the fee again, whenever you wish; nothing ends if you don't."* Checked against the Niyamavali: §2.3 (*"Membership renews annually on payment of the renewal Vyawastha Shulk"*) — consistent; the Niyamavali has no fee-optional mode and never blocks ([[feedback_niyamavali_rulebook_not_spec]]). ⚠ "Nothing ends" holds only while the fee stays optional (row `3-17a`).

## Task 0 — build decisions (✅ ANSWERED 2026-12-20 — every one A, as recommended; Decision `2026-12-20-619`)

> BigDev, verbatim: DL1 *"Renewal widget (Recommended)"*, DL2 *"Existing fee screen (Recommended)"*, DL3 *"Fix here (Recommended)"*,
> DL4 *"Build as ruled + note (Recommended)"*. The table below is kept as the questions were put.

Every one is the **author's** (template §0: how it is built, which screen, which words outside the ruled ones) except DL4, which only decides **how the Panel question is carried**. Recommended first.

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL1** | Where the card lives, and how "the year has ended" is known | **(A)** The fee-optional branch of `RenewalStatusWidget` — it already reads both queries; today it returns `null` while `feeOptional` (the gate whose header says *"⛔ change this gate outside that row"*). "Ended" = the server's own figure: `paid_through !== null ∧ days_until_lapse ≤ 91` (⇔ `now ≥ P`, server clock; `paid_through` non-null ⇒ paid and has a year). ⛔ API change. · (B) A third arm of `joiningFeeCardFor` using `status.validThrough` + the PHONE's clock. · (C) A new server boolean on `GET /vyawastha-shulk/status` (a `.strict()` contract field — fixtures break, [[project_contracts_tests_outside_tsc]]). | A thrown fee-switch read answers `feeOptional: true` (`handlers.ts` status, the shipped default) — so for up to the cache's freshness a paid member past P in a fee-REQUIRED Pariwar sees the request card instead of the renewal card (the mirror of 3.14's recorded "renewal card hidden for up to an hour"). |
| **DL2** | Where "Pay the fee" goes | **(A)** `/(fee)/joining-fee` (`JOINING_FEE_HREF`) — "same button as today"; the server's joining confirm accepts any non-terminal state, stores the receipt, emits ⛔ event past lock-in, and the fold moves P to the end of the current year. The screen gets paid-member words: intro = the ruled body; a new confirm hint for a member who already joined (today's `payment.confirm_hint` says *"…and complete signup"* — untrue for BOTH callers of this screen); its success path also refreshes `['member','renewal-status']`. · (B) `/(renewal)/payment` — every line is renewal (*"Your membership is due for renewal"*), `renewConfirm` refuses `lock-in` / `pending-valid` (409 `not_renewable`), and it never refreshes the fee status. · (C) a new screen over `FeePaymentBody`. | The UPI payment note for this later payment still reads `signup-shulk-{id}` (`handlers.ts` intent) — the member's UPI app shows "signup" for a renewal-like payment; recorded as a new deferred item, ⛔ fixed here. |
| **DL3** | `deferred-work.md` **3.19-D3** fires here (trigger: *"row `3-19a`…"*): a fee-optional payer past P still reads "Valid through <past date>", *"Your contribution is paid for the current cycle."* and *"Days remaining until lapse."* on the membership status screen | **(A)** Fix it here, client only: while the fee is optional ⛔ `vsDaysUntilLapse` ever; once the paid year has ended (same rule as DL1) ⛔ "Valid through" and ⛔ `vsPaidThrough`. ⛔ New words. The validity payload stays fee-switch-blind (`governance_boundary.yaml` forbids a flag read in `packages/validity-service`). · (B) Leave D3 OPEN, trigger re-set to "go-live of the lock-in expiry (Row 66)". | Widens the story by one screen + the presenter's input; the status screen then says nothing about the fee for that member (the Home card is where the ask lives). ⚠ The lines are author copy (no ruling quotes them — grepped), and `-585` item 4 already forbids "lapse" while optional ⇒ author's, ⛔ a narrowing of Panel text. |
| **DL4** | `deferred-work.md` **3.14a-D1** fires here (trigger: *"before row `3-19a` lands"*): this card — like the never-paid card and the renewal card — will show on the phone of a member whose death report stands (the family holds that phone). *"Hiding any card narrows a Panel-ruled audience … ⇒ a Panel question"* | **(A)** Build the audience **as ruled** (the card shows); write ONE Panel note from the template covering all three Home fee cards (suggested answer: hide them while a death report stands — the precedent is Story 12.4's partner-offers section, absent on that phone, `-542`); Hindi to BigDev first ([[user_bigdev_reads_hindi_member_copy]]); "sent" only when BigDev sends it; non-blocking for landing (⛔ member exists — [[project_not_in_production_merge_is_not_golive]]); a new leg on roster Row 66 (the lock-in expiry go-live — the first day any member reaches `active` and past P) holds go-live until it is ruled and built. · (B) Hold this story's landing until the Panel rules. · (C) Hide the card on such a phone now — ⛔ an author narrowing of `-586`, the class footgun #89 (a) forbids. | A ruling to hide needs a member-readable "death report stands" signal the Home cards can use (none exists: `home-sections` answers `{ offers }` only, uniform by design, QE1 B) ⇒ a follow-up row. |

**Done:** Decision `2026-12-20-619` (author-commit, DL1–DL5) committed ALONE `2d7a8619` ([[feedback_governance_commits_precede_implementation]]); DL5 recorded, ⛔ asked. The DL4 Panel note `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-20-3-19a-home-fee-cards-after-a-death-report.md` committed ALONE `d8081d5d` — **WRITTEN, ⛔ SENT** (it proposes ⛔ new member words, so there is no Hindi to review; BigDev sends it). Its answer is ⛔ needed to land; it gates Row 66 (Task 8).

## Acceptance Criteria

**AC1 — Who sees the card (the outcome table).** On Home, in `RenewalStatusWidget`'s slot (DL1 A), with both reads succeeded:

| Fee | `paid_through` | `days_until_lapse` | Shows |
|---|---|---|---|
| optional | non-null | ≤ 91 (now ≥ P) | **the new card** |
| optional | non-null | > 91 (first year, or paid ahead — `-588` Q4 A) | nothing |
| optional | null (never paid, OR paid with no year — DL5) | — | nothing from this widget (the never-paid member keeps `fee_later` from `JoiningFeeHomeCard`) |
| required | (any) | (any) | **unchanged** — the renewal card exactly as today |

Fail-soft: either read loading, refetching-after-error or failed ⇒ nothing (as today). ⛔ Phone clock anywhere in the decision.

**AC2 — The words.** Title, body, button render EXACTLY the ruled en / hi strings above through the real `t()` (new keys `fee_request.card_title`, `fee_request.card_body`, `fee_request.card_cta`, plus `fee_request.card_cta_hint` = the same value as `fee_later.card_cta_hint`, author words). Own keys, ⛔ shared with `fee_later.*` — the ruled card must not change if `fee_later` words change. ⛔ "lapse", "grace", "renew", "cover", "optional", "eligib" in any of them, en or hi (reuse the PATTERN constants of `fee-optional-copy-resolves.test.ts`). ⛔ Live region (a request, not status — the `fee_later` card's shape: header role on the title, `accessible={true}` on the button, height 48, a `testID` `fee_request-card` / `fee_request-card-cta`).

**AC3 — The button (DL2 A).** Pushes `JOINING_FEE_HREF` (`/(fee)/joining-fee`). On that screen:
- (a) a member whose fee status says `paid: true` reads the ruled body as the intro; `paid: false` reads `fee_later.card_body` (unchanged); status not yet known ⇒ empty intro (`FeePaymentBody`'s R10 rule);
- (b) the Confirm button's spoken hint no longer says "complete signup" on this screen (a new key, author words, en + hi shown to BigDev; the signup wizard keeps `payment.confirm_hint`) — via a new optional `FeePaymentBody` prop, default unchanged;
- (c) on success the member returns Home and the card is GONE without a restart: `['member','renewal-status']` is refreshed with the fee status (add its key to `invalidateJoiningReads`, keeping its bounded wait).

**AC4 — One member's card never shows to another.** `['member','renewal-status']` is now an input to a card and is persisted (the whole client persists, 7 d, `lib/query-client.ts` / `components/Provider.tsx`): add `clearRenewalStatusCache` beside `clearVyawasthaShulkStatusCache` at **every** site that clears it in `lib/session-context.tsx` (four today — count them; a leg pins the count equal).

**AC5 — Nothing else on Home moves.** `<RenewalStatusWidget />` stays mounted exactly once after `<JoiningFeeHomeCard />` (the existing source-order legs in `joining-fee-home-card.test.ts` and `offer-shelf-sources.test.ts` stay green unedited). The fee-required branch's words, figures and route are byte-for-byte unchanged (its existing legs stay green unedited).

**AC6 — Status screen (DL3 A, `-619` item 3).** On `(membership)/index.tsx`, while the fee status says `feeOptional: true`: ⛔ `memberStatus.detail.vsDaysUntilLapse`; and when `paidThrough !== null ∧ daysUntilLapse ≤ 91`: ⛔ the "Valid through" row and ⛔ `vsPaidThrough`. Fee status unknown or failed ⇒ today's lines (fail-safe toward the existing screen). Fee required ⇒ unchanged. The presenter takes the switch as an explicit input (⛔ read inside `packages/ui`); `packages/validity-service` untouched.

**AC7 — Records.** `deferred-work.md`: `3.14-R2c-D1` **Closed by** this story at landing; `3.19-D3` Closed (DL3 A) or re-triggered (DL3 B); `3.14a-D1` stays OPEN with "put to the Panel <date>" (DL4 A) — ⛔ "closed"; new item for the `signup-shulk` UPI note (DL2). Roster Row 66 / 67 dated lines as DL4 decides. ⛔ "done" before landing; merged ≠ live.

## Tasks / Subtasks

- [x] **Task 0 (governance FIRST)** — DL1–DL4 answered A; Decision `-619` committed ALONE (`2d7a8619`); the Panel note committed ALONE (`d8081d5d`), ⛔ sent; story → v1.1.
  - [ ] 0.1 When BigDev SENDS the note: a dated SENT line at its top (what was sent, when — ⛔ more than BigDev says, [[feedback_shown_to_panel_means_sent]]) and a dated line on `deferred-work.md` `3.14a-D1` *"put to the Panel <date>"* — the item stays OPEN.
- [ ] **Task 1 — words (AC2)**: add `fee_request.*` to `packages/i18n/locales/en/common.json` and `hi/common.json` (ruled strings byte-exact — build any non-ASCII char check from the file, ⛔ an escaped literal, [[project_unicode_escapes_written_raw]]); the confirm-hint key (AC3 b). Run the six `microcopy.yaml` tone regexes over every new label (footgun #88).
- [ ] **Task 2 — the card (AC1, AC2, AC5)**: in `apps/mobile/components/renewal/RenewalStatusWidget.tsx` replace the `feeOptional ⇒ null` early return with the fee-optional branch; extract a pure `renewalCardFor(feeStatus, renewal)` → `'renewal' | 'fee_request' | null` for the outcome-table legs; rewrite the header comment (the 3.14 paragraph says *"Until then a paid member sees nothing here"* — make it history, cite `-586` / `-588` Q4 A / DL1). Export `renewalStatusKey` from `useRenewalStatusQuery.ts`.
- [ ] **Task 3 — the button's screen (AC3)**: `app/(fee)/joining-fee.tsx` (intro by `paid`; new confirm hint), `components/fee/FeePaymentBody.tsx` (optional `confirmHint` prop, default `payment.confirm_hint`), `components/fee/invalidate-joining-reads.ts` (+ `renewalStatusKey`; update its header: "three reads" → four). Update the joining-fee header comment (it says the screen is reached only by a `paid: false` member).
- [ ] **Task 4 — account change (AC4)**: `clearRenewalStatusCache` in `useRenewalStatusQuery.ts`; call it at every `clearVyawasthaShulkStatusCache` site in `lib/session-context.tsx`.
- [ ] **Task 5 — status screen (AC6)**: `packages/ui/src/member-status/presenter.ts` (+ `view-model.ts`) take `feeOptional?: boolean` (undefined ⇒ today's output); `app/(membership)/index.tsx` passes it from `useVyawasthaShulkStatusQuery`.
- [ ] **Task 6 — tests**: see Testing. Run `pnpm --filter @twt/mobile test`, `pnpm --filter @twt/ui test`, `pnpm --filter @twt/i18n test`, the mobile typecheck, and the ROOT gate `pnpm microcopy:test` (outside turbo — [[project_ci_root_gates_and_ubuntu_runner]]).
- [ ] **Task 7 — device pass**: emulator, fee-optional Pariwar, a seeded paid member past P → card → pay → Home without the card; a member in their first paid year → no card; a fee-required member past P → renewal card unchanged. Run it yourself ([[feedback_run_emulator_pass_without_asking]]); TalkBack leg non-blocking ([[feedback_talkback_pass_non_blocking]]). Recipe: Story 3.19's emulator pass (dedicated `postgres:16.16-alpine`, a temporary seed script deleted after). Roster Row 66 (f) — the Home device pass — is re-opened by a Home change: record this pass there.
- [ ] **Task 8 — records (AC7)** at review / landing, each records commit alone: `3.14-R2c-D1` and `3.19-D3` **Closed by** Story 3.19a at landing; the new `signup-shulk` deferred item; roster **Row 66 — a new leg** (`-619` item 4): *"`3.14a-D1` ruled by the Panel, and its answer built"* (expect a conflict with `story/3-14b-…`, which also edits Row 66); Row 66 (f) re-opened by the Home change and closed by Task 7's pass.

## Dev Notes

### What exists (read before editing — current state, change, keep)

- **`apps/mobile/components/renewal/RenewalStatusWidget.tsx`** — reads `useRenewalStatusQuery` (`GET /member/vyawastha-shulk/renewal-status` → `paid_through` = P, `days_until_lapse`, `in_renewal_grace`, `grace_remaining_days`) and `useVyawasthaShulkStatusQuery` (`GET /member/vyawastha-shulk/status` → `paid`, `validThrough` (= P, absent if none), `lockInEntered`, `outstanding`, `feeOptional`). Today: `!feeStatus.isSuccess || feeOptional ⇒ null`; then `paid_through === null || days_until_lapse === null || > 91 ⇒ null`; else the renewal card → `/(renewal)/payment`. **Change:** the `feeOptional` arm. **Keep:** the fee-required arm exactly.
- **Why `≤ 91` means `now ≥ P`:** `days_until_lapse = max(0, ceil((P + 91 d − now) / 1 d))` (`packages/domain/src/member/renewal-read.ts`, `daysUntil`) — 91 at `now = P`, 92 just before; after `P + 91 d` it clamps to 0 and stays ≤ 91 (in a fee-optional Pariwar nobody lapses — the tick returns at `isFeeRequired`, `renewal-scheduler.ts`), so the card stays until they pay. After a payment past P the fold sets P to the end of the CURRENT membership year (`membership-year.ts` — a payment pays the year it falls in, else the next unpaid) ⇒ `> 91` ⇒ the card goes.
- **`apps/mobile/components/fee/JoiningFeeHomeCard.tsx`** — `fee_later` (lock-in or past ∧ `!paid`) / `finish_joining`. ⛔ Edit — mutually exclusive with the new card by `paid`. Its card shape is the model for the new one.
- **`apps/mobile/app/(fee)/joining-fee.tsx`** — `FeePaymentBody intro={t('fee_later.card_body')}`; `onPaid` → `invalidateJoiningReads` → `router.replace('/(tabs)')`. Server: `POST …/intent` (note `signup-shulk-{id}`), `POST …/confirm` — refuses only `withdrawn` / `anonymized` (409 `member_terminal`); stores the receipt; `enterLockIn` returns early past lock-in with `lockInEntered: true`, ⛔ event. A withdrawn / anonymized member cannot sign in at all (`member-auth.handlers.ts`, 403).
- **Who reaches the card beyond the obvious** (trace, footgun #87): a **removed** member who still signs in sees it — `-618` Q3 A (Trustee-ratified 2026-12-19, ⚠ recorded on the unpushed `story/3-14b-…` branch only): *"the fee cards inside the app stay as they are until the sign-in switch is turned on"*. A **suspended** member — unchanged (`-584` Q3 A). A member **reported dead** — DL4. A member graced / lapsed while the fee was required and then made optional (`lapsed-unpaid`) — sees the card; paying through the joining route moves P but not the state (`3.19-D2`) — row `3-17a`'s ground, ⛔ here.
- **`packages/ui/src/member-status/presenter.ts`** `vyawasthaShulkSection` — `!everPaid ⇒ vsNeverPaid`; `everPaid ∧ paidThrough null ⇒ []` (3.19 AC10); else `vsPaidThrough` (+ `vsDaysUntilLapse` whenever `daysUntilLapse !== null`). The "Valid through" row: `app/(membership)/index.tsx`. ⛔ Fee switch anywhere in `packages/validity-service`.

### Traps (inherited — each has bitten this codebase)

1. **Tamagui test mock drops `accessible`** — assert the prop the mock forwards; the 3.17 R14/R57 pattern ([[index_mobile_traps]]).
2. **Stub must call, not transcribe** — every new key has a leg through the REAL `t()` in both locales, value ≠ key, hi ≠ en ([[feedback_stub_must_call_not_transcribe]]).
3. **Source-order pins**: a comment quoting `<RenewalStatusWidget />` in `(tabs)/index.tsx` breaks the "exactly once" legs ([[project_source_pin_first_occurrence_comment_trap]]). ⛔ Touch Home's file.
4. **Markdown in JSDoc**: `**cl.3**`-style text contains `*/`-adjacent `**/` ([[project_markdown_emphasis_closes_jsdoc]]). Prettier not enforced — hand-format.
5. **vitest `-t` is a regex** — a parenthesis in a test name filters everything out with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
6. **Microcopy gate**: `common.json` is in `copy_globs` — "receipt" / "report" / "invoice" fail in copy AND comments of scanned files ([[project_microcopy_gate_scans_admin_code]]).
7. **Focus refetch** (footgun #72 a): the mobile client sets `refetchOnWindowFocus: false` — ⛔ write "refetches on focus"; this story relies on AC3 (c)'s invalidation, not focus.
8. **TanStack**: a stale `isSuccess` from the persisted cache can decide a card before the refetch lands ([[index_tanstack_traps]]); AC4 removes the cross-account half; within one account a stale "past P" shows the card until the refetch (harmless — a request).

### Testing

- `apps/mobile/tests/unit/renewal-status-widget.test.ts` — EXTEND (jsdom; mocks `memberAuth.vyawasthaShulkStatus` + `vyawasthaShulkRenewalStatus`; real `QueryClient`, `retry: false`): one leg per AC1 row (the table IS the test list, footgun #89 (b)); the en + hi words; the button pushes `JOINING_FEE_HREF`; ⛔ live region; the fee-required legs untouched and green.
- Pure legs for `renewalCardFor` — every row of AC1 plus loading / error.
- `apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts` pattern — a new `fee-request-copy-resolves.test.ts` (or extend): the four keys + the hint resolve to the ruled words; the negative-word legs in BOTH languages with their bite controls.
- `joining-fee-home-card.test.ts` — extend: paid member on `JoiningFeeScreen` reads the ruled body; unpaid reads `fee_later.card_body`; the hint ⛔ "signup"; paying hides the NEW card (renewal-status refetched — assert the query key was invalidated, ⛔ only that the mock was called).
- `session-context` leg: `clearRenewalStatusCache` called at every site `clearVyawasthaShulkStatusCache` is (count equal).
- `packages/ui` presenter legs (AC6) — `feeOptional: true` × {before P, past P}, `false`, `undefined`.
- A mutated leg: flip `≤ 91` to `< 91` and see the `now = P` row go RED; say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### Project structure

Mobile, `packages/ui` (AC6) and `packages/i18n` (words). ⛔ API, ⛔ contracts, ⛔ domain, ⛔ migration, ⛔ flag (a new flag would be a capability-bar entry — footgun #80). Commit on this story branch only ([[feedback_commit_on_story_branch]]); check the branch before every commit ([[feedback_concurrent_review_agents_mutate_tree]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).

### Parallel work (2026-12-20)

`story/3-14b-…` (peer session) edits server / jobs files and `deferred-work.md`, `sprint-status.yaml`, `.decision-log.md`, roster Row 66 — expect ledger / log merge conflicts at rebase ([[project_rebase_ledger_conflict_separator]]); ⛔ code overlap. `story/11b-5c-…` edits the drive screen — ⛔ overlap.

### References

- `.decision-log.md` — `2026-12-12-584` Q2 (c2), (d1); `-585` items 1–4; `-586` items 1–5; `-587` items 3, 5; `-588` items 4, 5; `-542` (offers absent on a death-reported phone); `-618` Q3 A (branch `story/3-14b-…`).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-pay-button-for-paid-members.md` (option A, words, ruling block, the 2026-12-13 Q4 line).
- `_bmad-output/implementation-artifacts/deferred-work.md` — `3.14-R2c-D1`, `3.19-D2`, `3.19-D3`, `3.14a-D1`.
- Stories `3-14-lock-in-expiry-producer.md` (R2c-P1, the widget gate), `3-17-joining-and-renewal-fee-optional-switch.md` (DL6, R3, R12, R14, R57), `3-19-membership-year-anchored-on-joining-and-verification.md` (AC10, AC11, emulator leg 2, the Traps list).
- `docs/launch-gate-inventory/inventory-roster.md` — Row 66 (f), Row 67 ("owned by other rows").

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-12-20 — story created (v1.0): ultimate context engine analysis completed — comprehensive developer guide created. Task 0 OPEN.

### File List

### Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-20 | Created by `bmad-create-story` (baseline `e47e1242a`). DL1–DL4 open; DL5 recorded as the author's reading. |
| 1.1 | 2026-12-20 | Task 0 answered (DL1–DL4 A) → Decision `-619` (`2d7a8619`); DL4's Panel note written (`d8081d5d`), ⛔ sent; AC6 / Task 5 unconditional; Task 0.1 (on SENT) and Task 8's Row 66 leg added. |
