---
baseline_commit: 96b062b47
---
# Story 3.19a: The "Membership fee" card for a member who has paid, while the fee is optional

Status: done

<!-- v1.0 — created 2026-12-20 by bmad-create-story in worktree `.claude/worktrees/3-19a-fee-card-paid-member`, branch
`story/3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional`, baseline `e47e1242a` (= `origin/main`, fetched
2026-12-19). v1.1 2026-12-20: Task 0 ANSWERED — DL1–DL4 all A (BigDev), recorded as Decision `2026-12-20-619` (committed ALONE
`2d7a8619`); the DL4 Panel note WRITTEN (`d8081d5d`), ⛔ sent. v1.2 2026-12-23: VALIDATED (`bmad-create-story validate 3.19a`,
three read-only verifiers + hand spot-checks) against `origin/main` `2a741df14` (47 commits past the baseline; the baseline `e47e1242a` is an
ancestor of `origin/main` and is this branch's merge-base — `2a741df14` is ⛔ in HEAD until Task 0.2's rebase). Code claims re-derived at
`2a741df14`: no file this story depends on changed in a way it relies on (3.14b changed `renewal-scheduler.ts` — a removed-member
reminder guard, after the fee-optional return — and a validity-service comment). Governance:
3.14b and 11b.5c LANDED, `-613`…`-618` on main. BigDev's answers: switch failure "Record + trigger", the note "Send before landing",
"Apply all". `-619` dated lines `a668fc61`; the note corrected `3bf72907` (both ALONE). ⚠ The branch must be REBASED onto main before
dev (47 behind; the ledger letter `2026-12-20d` collides with main's — relabel at rebase, [[project_rebase_ledger_conflict_separator]]).
v1.3 2026-12-23: the review of v1.2's own patch (a fresh read-only reviewer): DL4's Row 66 premise was FALSE (`P` never reads the
member's state) — BigDev: *"Row 46 instead (Recommended)"*; the hold is Row 46 leg (g). `-619` dated line `4fead4c0`, the note
`4c805da6` (both ALONE).

Glyph register: `⛔` NEGATES the words after it ("⛔ API change" = no API change) · `⭐` = action / emphasis · `⚠` = hazard. -->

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

- **`-586` item 2**, verbatim — *"**Who sees it.** A member who HAS paid and whose membership year has passed — "year" as `-585` item 1 counts it (the later of the lock-in start and the identity-verified date; ⛔ the payment date) — in a Pariwar where the fee is OPTIONAL. A member in their first year sees nothing yet. A member who joined WITHOUT paying keeps the existing "Membership fee" card (*"You joined without paying the membership fee. You can pay it at any time."*) — unchanged. Where the fee is REQUIRED nothing changes: they still see the renewal card with the ruled words (`-584` Q2 (d1))."* ⚠ **Narrowed IN PART, BY NAME, by `-588`** (Q4 A, next bullets: a member who paid ahead sees the card only when the year they paid for ends) — read this quote with it. The pay-button note's 2026-12-13 line records that its "membership year (`-585`)" was the author's reading; the Panel's own words on the year are `-588` Q1 A (the year starts the day a member has joined and their identity is confirmed) and Q4 A.
- **`2026-12-13-588` item 4 (Trustee-ratified, Q4 A)** — *"When the year they have paid for ends."* — a member who paid ahead is not asked again until the year they paid for runs out.
- **`-588` item 5 (the session's reading, ⛔ a ruling)** — *"a member who has paid but has no year yet (identity not confirmed — `P` null) is not shown it."* This story carries that as **DL5, the author's reading** (⛔ a Panel question): with no year, none has ended — a MATCH of `-588` Q1 A + Q4 A applied as written ([[feedback_panel_gate_read_ratified_verbatim]]; footgun #89 (a)). The predicate itself (`now ≥ P`) is DL1.
- **`-586` "Not decided here"**, verbatim — *"a member graced or lapsed while the fee was required, then made optional (`3-17a`; 3.17 W2 + W24); any push, reminder or message about this card (⛔ none — the card only); the words of staff (admin) copy; the date the year starts (`-585` …)"*. ⚠ The first cohort sees this card anyway (it meets item 2's words) — as the pay-button note's E2 says *"option A would show them the card too"*; what else they see is row `3-17a`'s (see AC6).
- **`-585` item 4 (author-commit)** — while the fee is optional, every card about it ASKS and never warns: ⛔ "lapsed", ⛔ "grace", ⛔ "renew so your family…".

**Policy meaning (AI-10-1):** ⛔ this story introduces or changes **no predicate that gates a member's access to a benefit** — who is covered, who may be asked to contribute and who a family is paid for are untouched. What it adds decides only **who is asked for money, in words, on Home**. In the member's terms: *"Once the year you paid for has ended, and while your Pariwar's fee is optional, the app shows a card inviting you to pay the fee again, whenever you wish; nothing ends if you don't."* Checked against the Niyamavali: §2.3 (*"Membership renews annually on payment of the renewal Vyawastha Shulk"*) — consistent; the Niyamavali has no fee-optional mode and never blocks ([[feedback_niyamavali_rulebook_not_spec]]). ⚠ "Nothing ends" holds only while the fee stays optional (row `3-17a`). ⚠ One failure mode reaches a fee-REQUIRED member (switch unreadable — `-619` dated line 2026-12-23 item 2): recorded, ⛔ a benefit predicate (paying never changes cover; the state is untouched — `3.19-D2`).

## Task 0 — build decisions (✅ ANSWERED 2026-12-20 — every one A, as recommended; Decision `2026-12-20-619`; dated lines 2026-12-23)

> BigDev, verbatim: DL1 *"Renewal widget (Recommended)"*, DL2 *"Existing fee screen (Recommended)"*, DL3 *"Fix here (Recommended)"*,
> DL4 *"Build as ruled + note (Recommended)"*. 2026-12-23 (validate): *"Record + trigger (Recommended)"* (DL1's cost), *"Send before
> landing (Recommended)"* (DL4). The table below is kept as the questions were put; the 2026-12-23 answers are in the rows' last column.

Every one is the **author's** (template §0: how it is built, which screen, which words outside the ruled ones) except DL4, which only decides **how the Panel question is carried**. Recommended first.

| DL | Question | Options (recommended first) | Cost of the recommendation |
|---|---|---|---|
| **DL1** | Where the card lives, and how "the year has ended" is known | **(A)** The fee-optional branch of `RenewalStatusWidget` — it already reads both queries; today it returns `null` while `feeOptional` (the gate whose header says *"⛔ change this gate outside that row"*). "Ended" = the server's own figure: `paid_through !== null ∧ days_until_lapse ≤ 91` (⇔ `now ≥ P`, server clock; `paid_through` non-null ⇒ paid and has a year). ⛔ API change. · (B) A third arm of `joiningFeeCardFor` using `status.validThrough` + the PHONE's clock. · (C) A new server boolean on `GET /vyawastha-shulk/status` (a `.strict()` contract field — fixtures break, [[project_contracts_tests_outside_tsc]]). | A thrown fee-switch read answers `feeOptional: true` (`handlers.ts` status; the flag's degraded path is "optional", `fallbackDefault: false`) — so until the fee read is next fetched (stale after 1 h, but ⛔ refetched on focus or reconnect; the cache persists 7 d — a remount, an invalidation or a restart refetches it) a paid member past P in a fee-REQUIRED Pariwar sees the request card **instead of** the renewal card, ⛔ the status screen's "Days remaining until lapse" (AC6), and if in grace / lapsed can pay through the joining route, which moves P but ⛔ the state (`3.19-D2`). ⭐ 2026-12-23: **named as a departure from `-586` item 2 in a failure mode, and from `-590` item 1's premise** (*"(the renewal card still shows in the app)"*); unreachable while every Pariwar is fee-optional; recorded on `3.14-R2c-W1` at landing, trigger *"before the first Pariwar is made fee-required"* (`-619` dated line item 2). |
| **DL2** | Where "Pay the fee" goes | **(A)** `/(fee)/joining-fee` (`JOINING_FEE_HREF`) — "same button as today"; the server's joining confirm accepts any non-terminal state, stores the receipt, emits ⛔ event past lock-in, and the fold moves P to the end of the current year (every receipt counts — there is ⛔ kind column; both intents charge `vyawasthaShulkAmountInr`; a second payment is allowed — the only unique keys are the idempotent `tr` and `(pariwar_id, utr)`). The screen gets paid-member words: intro = the ruled body; a new confirm hint for every member on this screen (today's `payment.confirm_hint` says *"…and complete signup"* — untrue for BOTH paid and unpaid callers: every member who reaches it has already joined); its success path also refreshes `['member','renewal-status']` and `['member','validity']`. · (B) `/(renewal)/payment` — every line is renewal (*"Your membership is due for renewal"*), `renewConfirm` refuses all but `active` / `active-in-grace` / `lapsed-unpaid` (409 `not_renewable`), and it never refreshes the fee status. · (C) a new screen over `FeePaymentBody`. | The UPI payment note for this later payment still reads `signup-shulk-{id}` (`handlers.ts` intent) — the member's UPI app shows "signup" for a renewal-like payment; recorded as a new deferred item, ⛔ fixed here. The joining confirm does ⛔ map a duplicate-UTR error (the renewal confirm does) ⇒ the member sees `payment.error_generic` — pre-existing, recorded in the same item. |
| **DL3** | `deferred-work.md` **3.19-D3** fires here (trigger: *"row `3-19a`…"*): a fee-optional payer past P still reads "Valid through <past date>", *"Your contribution is paid for the current cycle."* and *"Days remaining until lapse."* on the membership status screen | **(A)** Fix it here, client only: while the fee is optional ⛔ `vsDaysUntilLapse` ever; once the paid year has ended (same rule as DL1) ⛔ "Valid through" and ⛔ `vsPaidThrough`. ⛔ New words. The validity payload stays fee-switch-blind (`governance_boundary.yaml` forbids a flag override in `packages/validity-service`). · (B) Leave D3 OPEN, trigger re-set to "go-live of the lock-in expiry (Row 66)". | Widens the story by one screen + the presenter's input. Past P the status screen shows an **empty titled "Vyawastha Shulk" section** (`visible: true`, `detailKeys: []` — the same shape 3.19 AC10 ships for a payer with no year); the Home card is where the ask lives. ⚠ The lines are author copy (no ruling quotes them — grepped), and `-585` item 4 already forbids "lapse" while optional ⇒ author's, ⛔ a narrowing of Panel text. |
| **DL4** | `deferred-work.md` **3.14a-D1** fires here (trigger: *"… before row `3-19a` lands … whichever is first"*; *"a Panel question when raised"*): this card — like the never-paid card and the renewal card — will show on the phone of a member whose death report stands (the family holds that phone). *"Hiding any card narrows a Panel-ruled audience … ⇒ a Panel question"* | **(A)** Build the audience **as ruled** (the card shows); write ONE Panel note from the template covering all three Home fee cards (suggested answer: hide them while a death report stands — the precedent is Story 12.4's partner-offers section, absent on that phone, `-542`); a new leg on a roster row holds go-live until it is ruled and built — ⭐ 2026-12-23 (patch review): **Row 46 leg (g)** (`members-claims-go-live` — no death report can stand before the first production death claim), ⛔ Row 66 (the v1.1 choice: its premise *"members reach `active` and so past their paid year"* was false — `P` never reads the state). ⭐ 2026-12-23: the note must be **SENT before this row lands** (the trigger); the Panel's **answer** is ⛔ needed to land ([[project_not_in_production_merge_is_not_golive]]). · (B) Hold this story's landing until the Panel rules. · (C) Hide the card on such a phone now — ⛔ an author narrowing of `-586`, the class footgun #89 (a) forbids. | A ruling to hide needs a member-readable "death report stands" signal the Home cards can use (none exists: `home-sections` answers `{ offers }` only, uniform by design, QE1 B) ⇒ a follow-up row. ⚠ Card 1 (never-paid) shows from the LOCK-IN (`lockInEntered ∧ !paid`; the claim door admits `lock-in`); cards 2 / 3 a year after the anchor whatever the state — so ⛔ card waits for the lock-in cron; Row 46 holds all three (`-619` dated line 2026-12-23, patch review, item 1). |

**Done:** Decision `2026-12-20-619` (author-commit, DL1–DL4 answered; DL5 the session's reading) committed ALONE `2d7a8619`, its 2026-12-23 dated lines ALONE `a668fc61` ([[feedback_governance_commits_precede_implementation]]). The DL4 Panel note `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-20-3-19a-home-fee-cards-after-a-death-report.md` committed ALONE `d8081d5d`, corrected before sending ALONE `3bf72907` and `4c805da6`; the Row 46 move `-619` dated line ALONE `4fead4c0` — **WRITTEN, ⛔ SENT**. It proposes ⛔ new member words; it QUOTES two existing member lines, whose Hindi it now carries (E3) — BigDev sees that Hindi before sending ([[user_bigdev_reads_hindi_member_copy]]).

## Acceptance Criteria

**AC1 — Who sees the card (the outcome table).** On Home, in `RenewalStatusWidget`'s slot (DL1 A), with the fee read SUCCEEDED and renewal-status data present:

| Fee | `paid_through` | `days_until_lapse` | Shows |
|---|---|---|---|
| optional | non-null | ≤ 91 (now ≥ P) | **the new card** |
| optional | non-null | > 91 (first year, or paid ahead — `-588` Q4 A) | nothing |
| optional | null (never paid, OR paid with no year — DL5) | — | nothing from this widget (the never-paid member keeps `fee_later` from `JoiningFeeHomeCard`) |
| required | (any) | (any) | **unchanged** — the renewal card exactly as today |

Fail-soft, ⭐ stated exactly as the code is (⛔ "as today" without qualification): the FEE read gates on `isSuccess` (loading, refetching-after-error or failed ⇒ nothing); the RENEWAL read gates on `data` present — a failed refetch keeps the last good `data` (TanStack), and both arms keep that behaviour (⛔ add `renewal.isSuccess` — it would change the fee-required arm's gating, which AC5 freezes). ⛔ Phone clock anywhere in the decision. The mutual exclusion with `JoiningFeeHomeCard` holds by construction: `paid_through` non-null ⇒ `paid: true` ⇒ ⛔ `fee_later`; `finish_joining` needs `nextStep != null`, null past the joining states.

**AC2 — The words.** Title, body, button render EXACTLY the ruled en / hi strings above through the real `t()` (new keys `fee_request.card_title`, `fee_request.card_body`, `fee_request.card_cta`, plus `fee_request.card_cta_hint` = the same value as `fee_later.card_cta_hint` — en *"Opens the payment screen for the membership fee."*, hi *"सदस्यता शुल्क की भुगतान स्क्रीन खोलता है।"*, author words). Own keys, ⛔ shared with `fee_later.*` — the ruled card must not change if `fee_later` words change. ⛔ "lapse", "grace", "renew", "cover", "optional", "eligib" in any of them, en or hi: define NEW constants in the new test (the `fee-optional-copy-resolves.test.ts` ones are file-local and cover only `optional|eligib|cover` — ⛔ import from a `.test.ts`): EN `/lapse|grace|renew|cover|optional|eligib/i`; HI that file's `PROMISE_HI` words plus `समाप्त|छूट|नवीनीकरण`; each with a bite control (a string that SHOULD match does). ⛔ Live region (a request, not status — the `fee_later` card's shape, `JoiningFeeHomeCard.tsx`: header role on the title, `accessible={true}` on the button, `height={48}`, testIDs `fee_request-card` / `fee_request-card-cta`).

**AC3 — The button (DL2 A).** Pushes `JOINING_FEE_HREF` (`/(fee)/joining-fee`). On that screen:
- (a) a member whose fee status says `paid: true` reads the ruled body as the intro; `paid: false` reads `fee_later.card_body` (unchanged); status not yet known OR failed ⇒ empty intro (`FeePaymentBody`'s R10 rule). Read the status with `useVyawasthaShulkStatusQuery`'s existing words-picking option (`refetchOnMount: 'always'`, decide on `isFetchedAfterMount && !isFetching` — its own doc-block), ⛔ a stale persisted `paid`;
- (b) the Confirm button's spoken hint no longer says "complete signup" on this screen, for EVERY member (paid and unpaid — both have joined): a new key, author words, en + hi shown to BigDev; the signup wizard keeps `payment.confirm_hint` — via a new optional `FeePaymentBody` prop `confirmHint`, default `t('payment.confirm_hint')` (today hard-coded at the Confirm button). ⚠ The vocabulary gate scans `common.json` values AND key names line by line — ⛔ "receipt", "report", "invoice" in the new hint;
- (c) on success the member returns Home and the card is GONE without a restart: add `renewalStatusKey` AND the status screen's `['member','validity']` (export a `memberValidityKey` from `components/member-status/useMemberValidityQuery.ts`) to `invalidateJoiningReads`, keeping its bounded wait (`JOINING_READS_WAIT_MS`).

**AC4 — One member's card never shows to another.** `['member','renewal-status']` is now an input to a card and is persisted (the whole client persists, 7 d, `components/Provider.tsx`; the dehydrate filter skips only `gcTime 0`): add `clearRenewalStatusCache` (`removeQueries`, like `clearVyawasthaShulkStatusCache`) at **every** site in `lib/session-context.tsx` that runs the clear run (four today), ⭐ placed AFTER `clearLockInStatusCache(queryClient)` so the run stays adjacent. ⚠ `apps/mobile/tests/unit/fee-status-cache-clear.test.ts` turns RED on this change unless edited — see Testing.

**AC5 — Nothing else on Home moves.** `<RenewalStatusWidget />` stays mounted exactly once after `<JoiningFeeHomeCard />` (the source-order legs in `joining-fee-home-card.test.ts` and `offer-shelf-sources.test.ts` stay green unedited). The fee-required branch's words, figures, route and gating are byte-for-byte unchanged (its existing legs stay green unedited). ⚠ The fee-OPTIONAL leg of `renewal-status-widget.test.ts` (*"⭐ fee OPTIONAL ⇒ ⛔ card at all, even with a lapsed horizon"* — `paid: true`, `days_until_lapse: 0`) is REWRITTEN by this story: those inputs now show the new card (AC1 row 1); its file header's "(c2) ⛔ card while the Pariwar's fee is OPTIONAL" becomes history.

**AC6 — Status screen (DL3 A, `-619` item 3).** While the fee status read SUCCEEDED with `feeOptional: true`: ⛔ `vsDaysUntilLapse`; and when `paidThrough !== null ∧ daysUntilLapse ≤ 91` (the validity payload's `daysUntilLapse` is the SAME figure as renewal-status's — both `getVyawasthaShulkStatus` → `daysUntilGraceEnds`, server clock): ⛔ `vsPaidThrough` and the presenter sets `validityWindow.validThrough = null` (so `(membership)/index.tsx`'s "Valid through" row, which renders from `vm.validityWindow.validThrough`, disappears — ⛔ a condition in `index.tsx`). Fee status loading or failed ⇒ today's lines (`feeOptional` undefined). Fee required ⇒ unchanged. ⚠ A server-side switch failure answers `feeOptional: true` (a SUCCESS) ⇒ in a fee-required Pariwar the screen drops "Days remaining until lapse" until the fee read is next fetched — DL1's recorded cost. The input is `PresenterOptions.feeOptional?: boolean` (⛔ a fee-switch read inside `packages/ui`); `packages/validity-service` untouched. ⛔ Changed here (row `3-17a`'s ground, `-586` "Not decided here"): for a member graced while the fee was required and then made optional, `vsInGrace` (*"You are in the renewal grace window."*) and the headline *"Expired — you can renew"* stay — the fee-optional tick never moves them out of grace.

_2026-12-25, Story 3.17a code review round 2 (CR2-D2, BigDev: A): a FAILED re-read keeps the last good `feeOptional`; before, it dropped it and the fee-required lines came back. Home now re-reads on every return to the foreground, so such a failure is ordinary._

**AC7 — Records.** `deferred-work.md`: `3.14-R2c-D1` **Closed by** this story at landing (its own text: *"**Closed by** row `3-19a` at landing"*); `3.19-D3` **Closed by** this story at landing (DL3 A); `3.14-R2c-W1` a dated line at landing (DL1's cost, `-619` dated line item 2); `3.14a-D1` — ✅ put to the Panel and RULED (dated lines written 2026-12-23, `-620`); it stays OPEN and is "Closed by" row `3-19b` at ITS landing — ⛔ by this story; `3.14b-D2` a dated line at landing (its 2026-12-20 line named this card as an in-app read a removed member keeps — now built); new items: the `signup-shulk` UPI note + the unmapped duplicate-UTR error (DL2), `(renewal)/payment.tsx`'s Confirm hint, which also says "…complete signup" (⛔ fixed here), and a fee-required paid member still in `lock-in` past P shown the renewal card whose route refuses `lock-in` (`-619` dated line 2026-12-23, patch review, item 3; trigger before the first Pariwar is made fee-required). Roster: **Row 46 leg (g)** added; Row 66 dated lines on legs **(j)** and **(f)** (Task 8); Row 67 (*"owned by other rows"*, names `3-19a` and `3.19-D3`) a dated line at landing. ⛔ "done" before landing; merged ≠ live.

## Tasks / Subtasks

- [x] **Task 0 (governance FIRST)** — DL1–DL4 answered A; Decision `-619` committed ALONE (`2d7a8619`); the Panel note committed ALONE (`d8081d5d`), ⛔ sent; story → v1.1. 2026-12-23: `-619` dated lines ALONE (`a668fc61`, `4fead4c0`); note corrected ALONE (`3bf72907`, `4c805da6`); story → v1.2, v1.3.
  - [x] 0.1 ✅ **DONE 2026-12-23** — SENT by BigDev (*"note sent"*; SENT line `fd164cf9`, E4 re-run on `d71a6ff1`), `3.14a-D1` dated lines written; then **RULED option A** (*"by DR and KB"* / *"option A"* — Decision `2026-12-23-620`, Trustee-ratified, `0a7ce4c8`; ruling block `77f9fe71`): the three Home fee cards hidden while a death report stands. The build is row **`3-19b-home-fee-cards-hidden-while-a-death-report-stands`** (BigDev: *"New row, minted now (Recommended)"*; `-620` dated line `2928783e`) — ⛔ this story: build card 3 for the `-586` audience exactly as AC1 says, with ⛔ death-report check. As ordered: ⭐ **BEFORE LANDING** (`3.14a-D1`'s trigger; `-619` dated line item 3): BigDev reads the note (with the Hindi of its two quoted lines, E3) and SENDS it. Then a dated SENT line at its top (what was sent, when — ⛔ more than BigDev says, [[feedback_shown_to_panel_means_sent]]) and a dated line on `deferred-work.md` `3.14a-D1`: *"put to the Panel <date>"*, plus the correction that card 1 is reachable from the lock-in (⛔ only once `active`) — the item stays OPEN. If the note is unsent at landing time, ⛔ land.
- [x] **Task 0.2 — rebase** — ✅ DONE 2026-12-23 onto `origin/main` `2a741df14` (SHA map in the Completion Notes; ledger `2026-12-20d` ⇒ `2026-12-20k`; ledger `2026-12-23d`). As ordered (47 behind at v1.2): conflicts only in the newest-first ledgers / log; relabel this branch's `2026-12-20d` ledger line to a letter free on every ref; re-check `-619`'s number on every ref ([[project_rebase_ledger_conflict_separator]], footgun #88 (a)).
- [x] **Task 1 — words (AC2, AC3 b)**: add `fee_request.*` to `packages/i18n/locales/en/common.json` and `hi/common.json` (ruled strings byte-exact — build any non-ASCII char check from the file, ⛔ an escaped literal, [[project_unicode_escapes_written_raw]]); the confirm-hint key. Run the six `microcopy.yaml` tone regexes AND the vocabulary list over every new label and key name (footgun #88 c).
- [x] **Task 2 — the card (AC1, AC2, AC5)**: in `apps/mobile/components/renewal/RenewalStatusWidget.tsx` replace the `feeOptional ⇒ null` early return with the fee-optional branch; extract a pure `renewalCardFor(feeStatus, renewal)` → `'renewal' | 'fee_request' | null` for the outcome-table legs (renewal gated on `data` as today — AC1); rewrite the header comment (the 3.14 paragraph says *"Until then a paid member sees nothing here"* — make it history, cite `-586` / `-588` Q4 A / DL1). In `useRenewalStatusQuery.ts`: export `renewalStatusKey`; fix its header's false "re-fetch on screen focus" (`refetchOnWindowFocus: false`, Trap 7). Optional: `(renewal)/payment.tsx` invalidates the literal `['member','renewal-status']` — may use the constant.
- [x] **Task 3 — the button's screen (AC3)**: `app/(fee)/joining-fee.tsx` (intro by `paid`; new confirm hint; fix its header — it says the screen is reached only by a `paid: false` member and that it invalidates "the fee status and the lock-in status"), `components/fee/FeePaymentBody.tsx` (optional `confirmHint` prop), `components/fee/invalidate-joining-reads.ts` (+ `renewalStatusKey`, + `memberValidityKey`; its header "three reads" → five), `components/member-status/useMemberValidityQuery.ts` (export `memberValidityKey`; the hook uses it instead of its inline `['member','validity']`).
- [x] **Task 4 — account change (AC4)**: `clearRenewalStatusCache` in `useRenewalStatusQuery.ts`; call it after `clearLockInStatusCache` at every clear-run site in `lib/session-context.tsx`.
- [x] **Task 5 — status screen (AC6)**: `packages/ui/src/member-status/presenter.ts` — `PresenterOptions.feeOptional?: boolean` (undefined ⇒ today's output, so admin — `variant: 'admin'`, never passes it — is unaffected); `vyawasthaShulkSection` and `validityWindow.validThrough` per AC6; document the null in `view-model.ts` `ValidityWindow`. `app/(membership)/index.tsx` passes `feeStatus.isSuccess ? feeStatus.data.feeOptional : undefined` from `useVyawasthaShulkStatusQuery` — extract that as a tiny pure helper so it has a leg (⛔ mobile test renders that screen today).
- [x] **Task 6 — tests**: see Testing. Run `pnpm --filter @twt/mobile test`, `pnpm --filter @twt/mobile typecheck`, `pnpm --filter @twt/ui test`, `pnpm --filter @twt/ui typecheck`, `pnpm --filter @twt/admin test` (shared presenter), `pnpm --filter @twt/i18n test`, `pnpm turbo run i18n:check-parity`, and the ROOT gates `pnpm microcopy:test` AND `pnpm microcopy:check` (outside turbo — `microcopy:test` runs tone only; vocabulary runs only in `microcopy:check` — [[project_ci_root_gates_and_ubuntu_runner]]).
- [x] **Task 7 — device pass**: emulator, fee-optional Pariwar, a seeded paid member past P → card → pay → Home without the card AND the status screen showing the new P; a member in their first paid year → no card; a fee-required member past P → renewal card unchanged. Run it yourself ([[feedback_run_emulator_pass_without_asking]]); TalkBack leg non-blocking ([[feedback_talkback_pass_non_blocking]]). Recipe: Story 3.19's emulator pass (dedicated `postgres:16.16-alpine`, a temporary seed script deleted after). The pass is the evidence for Row 66 (f) — whether this Home change re-opens (f) is **BigDev's call at landing** (owner of (f) — Row 66's owner line; the 2026-12-20 line: *"read at ITS landing"*) — ask, ⛔ pre-decide.
- [x] **Task 8 — records (AC7)** at review / landing, each records commit alone: `3.14-R2c-D1` and `3.19-D3` **Closed by** Story 3.19a at landing; `3.14-R2c-W1` and `3.14b-D2` dated lines; the two new deferred items; roster **Row 46 leg (g)** (`-619` item 4 as moved by its 2026-12-23 patch-review line): *"`deferred-work.md` `3.14a-D1` ruled by the Panel, and its answer built"* — written with its RULING half ✅ MET (`-620`) and its BUILD half ⏳ OPEN (row `3-19b`) — re-derive the letter live on every ref, and record the count (*"ALL SIX"* ⇒ *"ALL SEVEN"*) as a dated line, ⛔ an edit of the criteria; on Row 66 a dated line on leg **(j)** (this card is the in-app read it covers); leg **(f)** as BigDev answers (Task 7); Row 67 a dated line.

### Review Findings

Code review round 1 — 2026-12-23, `96b062b47..ff9b93a52`, full mode. Three layers completed (Blind Hunter,
Edge Case Hunter, Acceptance Auditor); no failed layers. Triage: **0 decision-needed, 1 patch, 1 defer,
1 dismissed** (the joining route's unchanged grace/lapse state is already explicitly carried by `3.19-D2` / `3-17a`).

- [x] [Review][Patch] **3.19a-CR1-P1 (medium) — the post-payment validity refresh can retain the old paid-through date for an hour** [`apps/mobile/components/fee/invalidate-joining-reads.ts:35`]. Violates AC3 (c) / Task 7's status-screen outcome. Open membership status, then pay the request card and reopen status within the server cache's 60-second lifetime: the new mobile invalidation calls `GET /member/validity`, but that route uses `getValidityCached` (`apps/api/src/modules/member-validity/handlers.ts:135`). The joining confirm stores a receipt and emits no member event past lock-in (`enter-lock-in.ts:98`); the server cache key depends on the member-event watermark + cohort epoch (`packages/domain/src/validity-cache/store.ts:83`), and receipt writes do not invalidate that cache. The old P can therefore return successfully and inherit the mobile client's 1-hour freshness, with focus/reconnect refetch disabled. Home's uncached renewal read removes the card, while the status screen still suppresses the date using the old P. The cache omission predates this story, but the newly promised post-payment status refresh is incomplete; none of `3.19-D2`, `3.19-D3`, or `3.19a-D1` accepts this failure. Ensure receipt-only payment makes the server validity result fresh before the client caches its response, and add a regression with a warm pre-payment server cache. Engineering remediation; no Panel question.
- [x] [Review][Defer] **3.19a-CR1-W1 (medium) — the status section container's accessibility label has no accessibility element** [`apps/mobile/app/(membership)/index.tsx:95`] — deferred, pre-existing (identical at baseline line 90). Family 13 (a), REAL GAP: the `YStack` carrying `accessibilityLabel={t('memberStatus.whatApplies')}` lacks explicit `accessible={true}`, so its group label is not reliably announced. The new card itself has explicit accessible elements and a real handler. Owner: BigDev / the next membership-status accessibility change. Trigger: that screen's next accessibility pass or before the member app's first production release. Preserve access to child content when choosing the grouping fix.

Verification for this review: targeted mobile tests **8 files / 198 tests**, shared UI **17 files / 325 tests**,
microcopy **15 files / 446 tests**, mobile + UI typechecks and `microcopy:check` all passed. The latter required
an approved run outside the sandbox because tsx's local IPC socket was blocked. Existing tests mock the API
transport; these green results do not prove server-cache freshness. A separate temporary repro also passed:
`pnpm exec vitest run --config /private/tmp/twt-3-19a-cache-repro/vitest.config.mjs` (1 test), using the REAL
`getValidityCached` and REAL `QueryClient` with persistence/key-resolution/fresh-computation seams mocked.
P changed from `2026-12-20` to `2027-12-20` in the simulated receipt fold, but the post-invalidation response
and the client read after another 61 seconds still held `2026-12-20` (server outcomes miss, hit; one fresh
computation). This demonstrates the two-cache failure; receipt insertion / trigger absence are source-traced,
not live-DB-proven. No emulator or live database pass was run in this review. Invariant families: 10 closure
honesty covered by the stated limitations; 11 introduces no benefit
gate; 12 covered by the four executed account-clear paths; 13 covered for the new card, with the pre-existing
REAL GAP above. Implementation is unchanged; Task 8's landing-only records remain open.

**Patch resolution — 2026-12-23 (BigDev: "1", apply every patch).** `3.19a-CR1-P1` FIXED: the existing
member-fact hash now includes the count of immutable fee receipts visible at transaction `now()`, with the
same millisecond bound as the membership fold. Its four-part key shape is unchanged; zero receipts retains
the legacy hash. A receipt-only payment selects a new key, and an old computation writing late cannot make
its prior key current again. This widens the original client-only implementation scope to the server cache
substrate to satisfy AC3 (c); no member words, eligibility rule, API contract or migration changes.

Live verification on a disposable `postgres:16.16-alpine` at port 5494: validity-service cache suite **12/12**,
domain cache substrate **9/9**. The new regression warms the REAL server cache, inserts a receipt WITHOUT a
member event, proves a miss and newer P, then writes the old payload late and proves the next hit still has
the new P. Future-dated receipts and another Pariwar/member leave the target key unchanged. The regression
was run with the receipt-count key input removed: **RED** (`hit` instead of `miss`); restored: **GREEN**.
Domain and validity-service typechecks and lint on both code/test files passed. An initial static import of
the shared seed fixture failed the validity-service rootDir check; changed to a typed runtime-only fixture
import and rechecked clean. No emulator re-pass or full `ci:local` in this patch pass. The prior review's
mock-only limitation above describes the initial review; this resolution adds live-DB evidence.

The patch item is complete. `3.19a-CR1-W1` remains deferred. Story and sprint row stay **review**, honoring
AC7 / Task 8's explicit no-done-before-landing constraint; landing records and the Row 66 (f) call remain open.

#### Code review round 2 — 2026-12-23, FULL BRANCH (BigDev: "full")

Scope: the working tree against `origin/main` `2a741df14`, code paths only (24 files, +832 / −71, 1,518 diff lines) — the 21
committed commits PLUS the uncommitted round-1 patch (`store.ts`, `validity-cache.spec.ts`). Full mode. Three layers completed
(Blind Hunter, Edge Case Hunter, Acceptance Auditor); no failed layers. Raw findings 32 (Blind 25, Edge 5, Auditor 2) → **0
decision-needed, 1 patch, 3 defer, 23 distinct dismissed.** The Panel-routing gate: nothing here is about what the Trust discloses
or owes — every item is an engineering call. The Auditor found **no AC violation and no REAL GAP**; the round-1 cache patch was
re-read by two layers and **not re-opened** (the receipt bound is the fold's own `msGrainBound`; the key's receipt set is a superset
of the fold's, so the worst case is an extra miss, never a stale hit; `receiptCount` 0 keeps the legacy hash; the only other caller of
`computeMemberStateHash` is the domain spec's two-argument legs, which seed no receipts; `vyawastha_shulk_receipts_pariwar_member_idx`
backs the new `count`).

- [x] [Review][Patch] **3.19a-CR2-P1 (low) — the Dev Notes "Project structure" line still says ⛔ domain, but round 1's patch edits `packages/domain`** [`3-19a-….md:187`] — **APPLIED 2026-12-23 (BigDev: "1"): the dated note is now on that line.** Documentation drift only; the widening is disclosed in the round-1 "Patch resolution" and the File List. Add a one-line dated note on that line naming the exception (`packages/domain/src/validity-cache/store.ts`, `3.19a-CR1-P1`, BigDev "1"), so a later reader of the constraint is not told the opposite of the diff. Records only; no code.
- [x] [Review][Defer] **3.19a-CR2-W1 (low-medium) — a fee-REQUIRED renewal payment does not refresh the status screen's validity read** [`apps/mobile/app/(renewal)/payment.tsx:76`] — deferred, pre-existing. `onConfirm` invalidates only `renewalStatusKey`; `['member','validity']` keeps its 1 h `staleTime` with focus/reconnect refetch off, so after paying, the status screen can show the pre-payment "Valid through" / "Days remaining until lapse" for up to an hour. Round 1's server-key fix does not help — the client never re-asks. The route never invalidated it (3.19a's AC3 (c) is the JOINING route only, and Task 2 names this file's edit as the key constant only). Guard: invalidate `memberValidityKey` beside `renewalStatusKey` (the same one-line shape `invalidateJoiningReads` now has). Trigger: with the fee-required lock-in renewal-route item (new in v1.3), before the first Pariwar is made fee-required.
- [x] [Review][Defer] **3.19a-CR2-W2 (low) — the request card can outlive a payment past the bounded wait, so a second tap can open the joining-fee screen again** [`apps/mobile/components/fee/invalidate-joining-reads.ts:36-40`, `RenewalStatusWidget.tsx`] — deferred, by the spec's own bound. AC3 (c) says "keeping its bounded wait (`JOINING_READS_WAIT_MS`)"; on a slow link `router.replace` runs at 2 s before the renewal-status refetch lands, and Home shows the card from the old `days_until_lapse ≤ 91` until it does. A tap in that window reaches a screen whose intro already reads the paid-member words, and a second payment is folded as a prepayment (`-588` Q2 A) — the member must pay it deliberately. (Not traced here whether the `fee_later` card had the same window before this story — it is the same wait and the same refetch.) Guard if wanted: a local "just paid" flag, or an optimistic `setQueryData` on `renewalStatusKey` before navigating. Owner BigDev; trigger: the first slow-link report, or with the Row 66 (f) re-read at landing.
- [x] [Review][Defer] **3.19a-CR2-W3 (low) — a hydrated persisted `feeOptional` is trusted as "succeeded" with no freshness check** [`apps/mobile/components/renewal/RenewalStatusWidget.tsx` fee gate; `apps/mobile/components/member-status/fee-optional-for-status.ts`] — deferred. The Home widget's `isSuccess` gate is the frozen pre-existing one (AC5, 3.14); the status screen's use is new (AC6), and `feeOptionalForStatus`'s header ("ONLY once that read SUCCEEDED") overstates it for a restored 7-day entry (`isSuccess` is true for hydrated data; the 1 h `staleTime` means the refetch is still pending on mount). Effect only if the Pariwar switch flipped between the cache write and the next mount: a paid member past P sees the request card instead of the renewal card (or the status screen drops / keeps "Days remaining") until the refetch lands — Dev Notes Trap 8's own family ("harmless — a request"). Guard: `isFetchedAfterMount && !isFetching`, as `joining-fee.tsx` does. Trigger: row `3-17a` (the first switch flip) — reword the header comment then at the latest.

Dismissed (23 distinct, recorded so a later round does not re-find them): the status screen's unknown-fee-read output ("today's lines" — AC6 verbatim, `-619` DL3 A, BigDev's own choice; found by Blind and Edge); the grace warning kept while the fee is optional (AC6 "⛔ Changed here … `vsInGrace` … stay"; row `3-17a`'s ground); the joining-fee intro blanking while the post-payment refetch runs (the gate is AC3 (a)'s own `isSuccess ∧ isFetchedAfterMount ∧ ¬isFetching`; cosmetic, ≤ 2 s, form disabled; found by Blind, Edge and Auditor); the duplicated `91` (DL1 names the figure in both homes, `packages/ui` may import only `@twt/contracts`, and both sides carry boundary legs at 91 / 92); the cache key's extra `count` (indexed on `(pariwar_id, member_id)`; a miss is cheap, a stale hit is not); the `now()` comment (imprecise wording, benign — a receipt landing between key and compute makes the NEXT read resolve a different key); other `computeMemberStateHash` callers (none); the runtime seed import (declared in its own comment, and the file's DB legs need a database anyway); the persisted-copy-after-sign-out concern (the real `SessionProvider` leg asserts the key gone from the dehydrated copy; the same pattern as `clearVyawasthaShulkStatusCache`); `fee_later.card_title` on the screen (the two titles are the same words in en and hi); the planning-note read in `fee-request-copy-resolves.test.ts` (AC2 requires the byte-for-byte leg); `validThrough: null` meaning two things (DL3's own shape; `everPaid` distinguishes); the empty titled section at `ok`; the `fee_later` / `fee_request` exclusivity (a server invariant the spec states); source-pin and regex brittleness in the tests (the repo's pin style, with bite controls); the review id in a code comment; the exported route helper, the heavy constant import, the redundant narrowing guard, the `''` intro prop, the prefix-match invalidation.

Verification for this round: **none run** — the three layers read the diff and the code; no test, typecheck, emulator or database was started. Round 1's evidence (live cache suites, RED/GREEN) is unchanged and not re-run.

**Device re-pass of `3.19a-CR1-P1` — 2026-12-23 (BigDev: "ok, do it"; run by a forked session, its report CHECKED before recording: the
worktree `git status` empty at `79b69855c`, no container, no listener on 3000 / 8081 / 5495, only the main and this worktree left, and the
leg-1 and bite-3 screenshots viewed).** Android `Pixel_9`, Hindi, a dev client from this worktree's `app-debug.apk` (built 2026-12-23
18:03; the emulator held a 2026-12-08 build, replaced); Metro from this worktree's `apps/mobile` (served bundle carried
`memberValidityKey`, `fee_request`, `clearMemberValidityCache`); the API from this worktree's `apps/api` (cwd proved with `lsof`) on a throwaway
`postgres:16.16-alpine` :5495 (202 tables, REMOVED after); members signed up through the real OTP / signup routes, an untracked seed
(DELETED) put each at L = V = 2024-12-20, receipts 2024-12-20 and 2025-12-19 ⇒ P = 2026-12-20; fee OPTIONAL. The sequence is the one round
1 said the first pass could not catch: warm the status screen, pay from the request card, reopen status INSIDE the server cache's 60 s.
(1) **Patched API (`79b69855c`), member 9000000002 — PASS.** Warm `GET /member/validity` 19:47:02, Confirm 200 at 19:47:12, reopen read
19:47:16 (14 s after the warm read). Home before: the "Membership fee" card; warm status: an EMPTY titled "व्यवस्था शुल्क" section, no
"इस तिथि तक मान्य", no lapse line. After pay: the card GONE; status *"इस तिथि तक मान्य 12/20/2027"* (the NEW P) and *"आपका अंशदान वर्तमान
चक्र के लिए भुगतान किया गया है।"*. (2) **Bite check — the API from a DETACHED worktree at the pre-patch `ff9b93a52` (its `store.ts` has 0
`receiptCount` hits; cwd proved), fresh member 9000000003, the identical script — RED.** Warm 19:49:26, Confirm 200 19:49:36, reopen
19:49:40: the card gone from Home, but the status screen STILL showed the empty "व्यवस्था शुल्क" section with no "इस तिथि तक मान्य" line —
the old-P payload. So the leg is RED without the patch and GREEN with it, ON A DEVICE (the extra worktree removed and pruned).
Server timings (16.5 ms reopen vs 81.5 ms warm pre-patch; 37.0 vs 77.5 ms patched) do NOT discriminate hit from miss — both reopens were
faster than their warm reads — so the proof is the on-screen content only. NOT RUN: the "first paid year ⇒ no card" and "fee-required ⇒ renewal
card unchanged" legs (not what the patch touches; both passed on `2ca8857b`, Task 7), TalkBack (non-blocking, `-568`). Seen, not investigated:
the status screen draws two stacked headers, "(membership)" over "index" (in every screenshot; this story's diff does not touch a
`Stack.Screen` there — believed pre-existing, ⛔ checked against a baseline); some `GET …/status` calls answered 401 right after `pm clear`,
before sign-in (stale requests, not part of the pass); a 12-digit numeric UTR is required (a letters-and-digits UTR gets a 400).
Screenshots: `/private/tmp/claude-501/-Users-dev-Developer-projects-TWT/de5bc779-4b9e-4005-9c07-fd67933d4241/scratchpad/shots/`
(`leg1-0…3`, `bite-0…3`) — a scratchpad, not durable. No `ci:local` yet.

## Dev Notes

### What exists (read before editing — current state, change, keep)

- **`apps/mobile/components/renewal/RenewalStatusWidget.tsx`** — reads `useRenewalStatusQuery` (`GET /member/vyawastha-shulk/renewal-status` → `paid_through` = P, `days_until_lapse`, `in_renewal_grace`, `grace_remaining_days`; ⛔ state-gated — any member session) and `useVyawasthaShulkStatusQuery` (`GET /member/vyawastha-shulk/status` → `paid`, `validThrough` (= P, absent if none), `lockInEntered`, `outstanding`, `feeOptional`). Today: `!feeStatus.isSuccess || feeOptional ⇒ null`; then `!data` ⇒ null; `paid_through === null || days_until_lapse === null || > 91 ⇒ null`; else the renewal card → `/(renewal)/payment`. **Change:** the `feeOptional` arm. **Keep:** the fee-required arm exactly.
- **Why `≤ 91` means `now ≥ P`:** `days_until_lapse = max(0, ceil((P + 91 d − now) / 1 d))` (`packages/domain/src/member/renewal-read.ts`, `GRACE_END_OFFSET_DAYS = 91`, `daysUntil`) — 91 at `now = P`, 92 just before; after `P + 91 d` it clamps to 0 and stays ≤ 91 (in a fee-optional Pariwar nobody lapses — the tick returns at `if (!feeRequired) return 'done'`, `renewal-scheduler.ts`), so the card stays until they pay. After a payment past P the fold sets P to the end of the CURRENT membership year (`membership-year.ts` — a payment pays the year it falls in, else the next unpaid; every receipt counts) ⇒ `> 91` ⇒ the card goes.
- **`apps/mobile/components/fee/JoiningFeeHomeCard.tsx`** — `fee_later` (`lockInEntered ∧ !paid` — the lock-in included) / `finish_joining`. ⛔ Edit — mutually exclusive with the new card (AC1). Its card shape is the model for the new one.
- **`apps/mobile/app/(fee)/joining-fee.tsx`** — `FeePaymentBody intro={t('fee_later.card_body')}`; `onPaid` → `invalidateJoiningReads` → `router.replace('/(tabs)')`. Server: `POST …/intent` (note `signup-shulk-{id}`, amount `vyawasthaShulkAmountInr`), `POST …/confirm` — refuses only `withdrawn` / `anonymized` (409 `member_terminal`); stores the receipt; `enterLockIn` returns early past lock-in with `lockInEntered: true`, ⛔ event. A withdrawn / anonymized member cannot sign in at all (`member-auth.handlers.ts`, 403).
- **Who reaches the card beyond the obvious** (trace, footgun #87): a **removed** member who still signs in sees it — the story's reading of `2026-12-19-618` Q3 A (Trustee-ratified, on `main` since 3.14b landed), ruled before this card existed: *"The news feed, the survey list and the fee cards inside the app stay as they are until the sign-in switch is turned on."* (the card's audience itself is `-586` item 2; `3.14b-D2` / Row 66 (j) name this card). A **suspended** member — unchanged (`-584` Q3 A; `-618`). A member **reported dead** — DL4; ⭐ RULED 2026-12-23 (`-620`, option A): the card is to be HIDDEN while a death report stands, but that is built by row `3-19b`, ⛔ here — this story ships the card for the `-586` audience and Row 46 (g) holds members' death claims until `3-19b` lands. A member graced / lapsed while the fee was required and then made optional (`active-in-grace` / `lapsed-unpaid`) — sees the card; paying through the joining route moves P but not the state (`3.19-D2`) — row `3-17a`'s ground, ⛔ here. ⚠ `3.19-D2`'s own text says "while optional nobody is graced or lapsed" — true of NEW grace only; this cohort is already there.
- **`packages/ui/src/member-status/presenter.ts`** — `PresenterOptions { variant }` (add `feeOptional?`); `vyawasthaShulkSection`: `!everPaid ⇒ vsNeverPaid`; `everPaid ∧ paidThrough null ⇒ []` (3.19 AC10); else `vsPaidThrough` (+ `vsDaysUntilLapse` whenever `daysUntilLapse !== null`); `vsInGrace` while in grace. `validityWindow.validThrough = payload.vyawasthaShulkStatus.paidThrough` (the source of the "Valid through" row in `app/(membership)/index.tsx`). `packages/ui` may depend only on `@twt/contracts` (`package-boundary.test.ts`) — a boolean input needs no import. ⛔ Fee switch anywhere in `packages/validity-service`. The status screen's data: `useMemberValidityQuery` (`['member','validity']`, 1 h stale, persisted) → `GET /member/validity`.
- **Stale comments the dev will meet:** `(tabs)/index.tsx` says the widget "for everyone else … self-suppresses" — untrue after this story, but Trap 3 forbids touching Home's file ⇒ record it in the Completion Notes, ⛔ edit.

### Traps (inherited — each has bitten this codebase)

1. **Tamagui test mock drops props** — `renewal-status-widget.test.ts`'s mock forwards ⛔ `testID`, `accessible`, `accessibilityHint`, `accessibilityRole` on Button / Text: extend it before asserting AC2's shape (the 3.17 R14/R57 pattern, [[index_mobile_traps]]).
2. **Stub must call, not transcribe** — every new key has a leg through the REAL `t()` in both locales, value ≠ key, hi ≠ en ([[feedback_stub_must_call_not_transcribe]]).
3. **Source-order pins**: a comment quoting `<RenewalStatusWidget />` in `(tabs)/index.tsx` breaks the "exactly once" legs ([[project_source_pin_first_occurrence_comment_trap]]). ⛔ Touch Home's file.
4. **Markdown in JSDoc**: `**cl.3**`-style text contains `*/`-adjacent `**/` ([[project_markdown_emphasis_closes_jsdoc]]). Prettier not enforced — hand-format.
5. **vitest `-t` is a regex** — a parenthesis in a test name filters everything out with rc 0 ([[project_vitest_t_filter_regex_false_green]]).
6. **Microcopy gate**: `common.json` (en + hi) is in `copy_globs` — "receipt" / "report" / "invoice" fail in its values AND key names. ⛔ `components/renewal/`, `components/fee/`, `app/(fee)/`, `app/(membership)/`, `packages/ui` or tests are scanned ([[project_microcopy_gate_scans_admin_code]]).
7. **Focus refetch** (footgun #72 a): the mobile client sets `refetchOnWindowFocus: false` — ⛔ write "refetches on focus"; this story relies on AC3 (c)'s invalidation, not focus.
8. **TanStack**: a stale `isSuccess` from the persisted cache can decide a card before the refetch lands ([[index_tanstack_traps]]); AC4 removes the cross-account half; within one account a stale "past P" shows the card until the refetch (harmless — a request).

### Testing

- `apps/mobile/tests/unit/renewal-status-widget.test.ts` — EXTEND (jsdom; mocks `memberAuth.vyawasthaShulkStatus` + `vyawasthaShulkRenewalStatus`; real `QueryClient`, `retry: false`): one leg per AC1 row (the table IS the test list, footgun #89 (b)); the en + hi words; the button pushes `JOINING_FEE_HREF`; ⛔ live region; the a11y shape (mock extended — Trap 1). ⭐ REWRITE the fee-optional leg (AC5) and the file header; the fee-required legs untouched and green.
- Pure legs for `renewalCardFor` — every row of AC1 plus fee loading / fee error / renewal data absent.
- A new `fee-request-copy-resolves.test.ts` (the `fee-optional-copy-resolves.test.ts` shape): the four keys + the confirm hint resolve to the ruled / author words; the negative-word legs in BOTH languages with the AC2 constants and their bite controls.
- `joining-fee-home-card.test.ts` — extend: paid member on `JoiningFeeScreen` reads the ruled body; unpaid reads `fee_later.card_body`; status failed ⇒ empty intro; the Confirm hint ⛔ "signup" (en) / ⛔ "साइनअप" (hi) for paid AND unpaid; paying hides the NEW card (assert `renewalStatusKey` was invalidated, ⛔ only that the mock was called).
- ⭐ `apps/mobile/tests/unit/invalidate-joining-reads.test.ts` — EDIT: `toHaveBeenCalledTimes(3)` → 5; add `toHaveBeenCalledWith({ queryKey: renewalStatusKey })` and `({ queryKey: memberValidityKey })`; its header and `mountHome`'s "Home's three reads".
- ⭐ `apps/mobile/tests/unit/fee-status-cache-clear.test.ts` — EDIT: its `CONTROL_KEY` is `['member','renewal-status']` (*"the control key survives"*) — move the control to another member key that is NOT cleared, and assert renewal-status IS cleared (and absent from the persisted copy); widen the adjacency regex to end `…clearLockInStatusCache\(queryClient\)\s*\n\s*clearRenewalStatusCache\(queryClient\)` with `toHaveLength(4)`, plus a count pin for `clearRenewalStatusCache` (= 4).
- `packages/ui/tests/member-status/presenter.test.ts` (the `vsSection` legs) — `feeOptional: true` × {before P, past P} (sections AND `validityWindow.validThrough`), `false`, `undefined` (= today's output); an admin-variant leg unchanged. A leg for the `index.tsx` wiring helper (success / loading / error).
- A mutated leg: flip `≤ 91` to `< 91` and see the `now = P` row go RED; say "proven RED" only for legs actually mutated ([[feedback_say_proven_red_only_for_legs_actually_mutated]]).

### Project structure

Mobile, `packages/ui` (AC6) and `packages/i18n` (words). ⛔ API, ⛔ contracts, ⛔ domain, ⛔ migration, ⛔ flag (**2026-12-23, code review round 2 — one exception to "⛔ domain":** round 1's patch `3.19a-CR1-P1` (BigDev "1") edits `packages/domain/src/validity-cache/store.ts` — the receipt count joins the existing member-fact cache key, no schema, migration, contract or API change; named in the round-1 "Patch resolution" and the File List) (a new flag would be a capability-bar entry — footgun #80). Commit on this story branch only ([[feedback_commit_on_story_branch]]); check the branch before every commit ([[feedback_concurrent_review_agents_mutate_tree]]); first push with an explicit refspec ([[project_story_branch_upstream_is_main]]).

### Parallel work (re-checked 2026-12-23)

`story/3-14b-…` and `story/11b-5c-…` have both LANDED on `main` (no local branches remain) — their edits to `deferred-work.md`, `sprint-status.yaml`, `.decision-log.md` and roster Row 66 arrive at this branch's rebase (Task 0.2), ⛔ as a peer conflict. ⛔ Code overlap: they touched ⛔ file this story edits.

### References

- `.decision-log.md` — `2026-12-12-584` Q2 (c2), (d1), Q3 A; `-585` items 1–4; `-586` items 1–5 + "Not decided here"; `-587` items 3, 5; `-588` Q1 A, Q4 A, item 5; `-589` items 3, 6; `-590` item 1 (its accepted cost); `-542`; `-618` Q3 A; `-619` + its 2026-12-23 dated lines; `-620` (the Panel's option A) + its dated line.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-12-3-14-pay-button-for-paid-members.md` (option A, words, ruling block, E2, the 2026-12-13 Q4 line).
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-20-3-19a-home-fee-cards-after-a-death-report.md` (DL4; ⛔ sent).
- `_bmad-output/implementation-artifacts/deferred-work.md` — `3.14-R2c-D1`, `3.14-R2c-W1`, `3.19-D2`, `3.19-D3`, `3.14a-D1`, `3.14b-D2`.
- Stories `3-14-lock-in-expiry-producer.md` (R2c-P1, the widget gate), `3-17-joining-and-renewal-fee-optional-switch.md` (DL6, R3, R12, R14, R57), `3-19-membership-year-anchored-on-joining-and-verification.md` (AC10, AC11, emulator leg 2, the Traps list).
- `docs/launch-gate-inventory/inventory-roster.md` — Row 46 (`members-claims-go-live`, the new (g)); Row 66 (f), (j); Row 67 ("owned by other rows").

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.19a`, 2026-12-23; the emulator pass (Task 7) by a forked session.

### Debug Log References

- **Gates (2026-12-23, on `2ca8857b`, the worktree's own `pnpm install --frozen-lockfile --prefer-offline`):** `@twt/mobile` test
  178 files / 3718 tests (179 / 3727 with `fee-request-copy-resolves`) · `@twt/mobile` typecheck clean · `@twt/ui` test 17 / 325 ·
  `@twt/ui` typecheck clean · `@twt/admin` test 2911 passed · `@twt/i18n` test 17 / 138 · `pnpm turbo run i18n:check-parity` passed
  (1 task) · ROOT `pnpm microcopy:test` 15 / 446 · ROOT `pnpm microcopy:check` *"no vocabulary / tone / numeral / magic-number-color
  violations"* · `@twt/mobile` lint and `@twt/ui` lint rc 0.
- **Mutants (each run, seen RED, restored, re-run green) — "proven RED" only for these:** M1 `> 91` ⇒ `>= 91` (the `≤ 91` rule made
  strict): 4 RED — both now = P rows (request card, renewal card), widget + pure. M2 the fee-optional arm returns `null` (the old
  gate): 9 RED. M3 the joining-fee screen back to `fee_later.card_body` always and ⛔ `confirmHint`: 8 RED (intro legs (a) and every
  hint leg (b)). M4 `renewalStatusKey` dropped from `invalidateJoiningReads`: 1 RED (AC3 (c), the card gone after paying). M5 one
  `clearRenewalStatusCache` site removed: 2 RED (the signOut leg, the source pin). M6 `vsDaysUntilLapse` kept while optional: 3 RED.
  M7 `validityWindow.validThrough` never nulled: 2 RED. ⛔ Mutated: the `memberValidityKey` invalidation (pinned only by the
  first leg of `invalidate-joining-reads.test.ts`), `feeOptionalForStatus` (pure legs + a source pin).
- **Task 7 — emulator pass (2026-12-23, on `2ca8857b`; run by a forked session — interrupted once when the parent session ended and
  resumed; its report CHECKED before recording: the worktree's `git status`, the containers, the listeners, and the leg 1 Home /
  status / Home-after-pay / status-after-pay and leg 3 Home screenshots viewed).** Android `Pixel_9`; a dev client built from this
  worktree (`expo prebuild` + `run:android --no-bundler`); Metro from this worktree's `apps/mobile` (cwd checked); API :3000 on a
  throwaway `postgres:16.16-alpine` `twt-3-19a-dev` :5493, 240 migrations, REMOVED after; Hindi. Three members signed up through the
  real routes (`otp/request` → devCode → `otp/verify` → `signup/create`); an untracked seed spec (DELETED) drove the real intent /
  confirm, the staff identity confirmation, back-dated each whole history, and ran the real lock-in tick and renewal tick with a
  per-leg fee-switch stub (fee required = a `joining_fee_required` row at `full`).
  (1) **Fee OPTIONAL, paid, past P** — L = V = 2024-12-20, two receipts ⇒ P = 2026-12-20, `days_until_lapse` 88. Home: *"सदस्यता
  शुल्क"* / *"आपका शुल्क ट्रस्ट के रोज़मर्रा के कामकाज में मदद करता है। आप इसे जब चाहें दे सकते हैं।"* / *"शुल्क का भुगतान करें"*
  (`fee_request-card-cta`), ⛔ renewal card; status: an EMPTY titled "व्यवस्था शुल्क" section, ⛔ "इस तिथि तक मान्य", ⛔ the
  days-remaining line. The button opened the joining-fee screen with the ruled body as intro; a typed UTR + Confirm → 200; back on
  Home the card was GONE without a restart; status: *"इस तिथि तक मान्य 12/20/2027"* (the NEW P) and the paid-through line, ⛔ the
  days-remaining line. PASS.
  (2) **Fee OPTIONAL, first paid year** — L 2026-11-23, P 2027-11-23, `days_until_lapse` 426. Home ⛔ card; status *"इस तिथि तक मान्य
  11/23/2027"*, ⛔ *"समाप्ति तक शेष दिन।"*. PASS.
  (3) **Fee REQUIRED, paid, past P** (`active-in-grace`) — L 2025-12-20, P 2026-12-20, `days_until_lapse` 88. Home: *"सदस्यता
  नवीनीकरण"* / *"नवीनीकरण के लिए आपके पास 88 दिन की छूट अवधि है।"* / *"सदस्यता इस तिथि तक मान्य 20 दिसंबर 2026"* / *"सदस्यता
  नवीनीकरण करें"*, ⛔ request card; status *"समाप्त — आप नवीनीकरण कर सकते हैं"*, *"इस तिथि तक मान्य 12/20/2026"*, the grace line
  and *"समाप्ति तक शेष दिन।"* — unchanged. PASS.
  **Not run:** the Confirm hint on the device (uiautomator does not expose `accessibilityHint` — unit legs only); TalkBack
  (non-blocking, `-568`); a real UPI app (*"UPI से भुगतान करें"* shows the payment-error line on the emulator; the UTR was typed).
  **Seen, ⛔ caused here:** ⚠ **the status screen's validity read is NOT cleared on sign-out** (`['member','validity']`, 1 h stale,
  persisted — `lib/session-context.tsx` clears no such key): signing in as M2 after M1 showed M1's status screen, and M3 after M2
  showed M2's — another member's data (screenshots `leg2-status-STALE-from-M1.png`, `leg3-status-STALE-from-M2.png`); the legs' status
  results above are from fresh sessions after `pm clear`. Recorded as `deferred-work.md` `3.19a-D1`. Also: US-style dates on the status
  screen (pre-existing); the dev header bars "(membership)" / "index"; `/status` `outstanding: ['kyc']` for these typed-in members; Expo
  version-drift warnings; an early API start read the shell's `DATABASE_URL` (:5432) and stopped at boot on a missing table
  ([[project_prepush_hook_inherits_5432]]) — nothing written there as far as seen. Arrival state: AVD not running, TalkBack off, font
  1.0 — left as found (the app stays installed, data cleared). Screenshots (scratch, ⛔ committed): `/private/tmp/claude-501/-Users-dev-Developer-projects-TWT/59990056-1ec3-4580-9b45-54e3eaee12b2/scratchpad/emu/`
  `leg{1-home,1-status,1-pay-screen,1-home-after-pay,1-status-after-pay,2-home,2-status,3-home,3-status}.png` and the two `-STALE-` ones.

### Completion Notes List

- 2026-12-23 — **`3.19a-D1` FIXED on this branch, and the Hindi approved** (BigDev, verbatim: *"fix 3.19a-D1 on this branch, Hindi
  is fine"*). Code `d07415f9`: `clearMemberValidityCache` (`useMemberValidityQuery.ts`, `removeQueries` on `['member','validity']`)
  called directly after `clearRenewalStatusCache` at all four clear-run sites of `lib/session-context.tsx`;
  `fee-status-cache-clear.test.ts` seeds the validity read and asserts it gone from the cache AND the persisted copy on every path,
  its run regex and a count pin (= 4) widened; the 6.40 adjacency pin in `appeal-status-section-render.test.ts` widened by the one
  line. Mutant (the first site's clear removed): 2 RED (the terminated-during-refresh leg, the source pin), restored. Mobile 179 files /
  3727 tests, typecheck and lint clean. ⛔ Re-run on the emulator — the legs drive the REAL `SessionProvider` and the app's REAL query
  client per path. The Hindi of `joining_fee.confirm_hint` (*"सदस्यता शुल्क के अपने भुगतान की पुष्टि करने के लिए टैप करें।"*) is
  BigDev-approved. Ledger `2026-12-23g`.
- 2026-12-23 — **Task 7 PASS, all three legs; row → `review`.** The pass is the evidence for Row 66 (f): whether this Home change
  re-opens (f) is BigDev's call AT LANDING (⛔ pre-decided). Task 8 stays OPEN — its landing-time records (listed in the BUILT note
  below) wait for landing; Row 46 leg (g) is done (`8301cab4`). New pre-existing finding: `3.19a-D1` (the validity read survives an
  account change) — ⛔ fixed here (no task maps it); BigDev to decide whether it rides on this branch or its own row. Ledger `2026-12-23f`.
- 2026-12-20 — story created (v1.0): ultimate context engine analysis completed — comprehensive developer guide created. Task 0 OPEN.
- 2026-12-23 — **BUILT (Tasks 1–6), code `2ca8857b`** (`bmad-dev-story 3.19a`; baseline `96b062b4`; row → `in-progress`). What was
  ACTUALLY built:
  - **Words (Task 1).** `fee_request.card_title` / `card_body` / `card_cta` — copied programmatically from the pay-button routing
    note's table (`-586` item 1, as put), en + hi, and pinned against that table byte for byte by a leg; `fee_request.card_cta_hint`
    = `fee_later.card_cta_hint`'s value under its own key. ⭐ **New author words (AC3 (b)) — for BigDev to read, Hindi included:**
    `joining_fee.confirm_hint` — en *"Tap to confirm your payment of the membership fee."*, hi *"सदस्यता शुल्क के अपने भुगतान की
    पुष्टि करने के लिए टैप करें।"* Key name `joining_fee.*` (the screen's route). Tone + vocabulary: `microcopy:check` clean.
  - **The card (Task 2).** `renewalCardFor(fee, renewal)` (exported, pure) IS the AC1 table: fee read not SUCCEEDED ⇒ null; renewal
    `data` absent / `paid_through` null / `days_until_lapse` null or > 91 ⇒ null; else `fee_request` while optional, `renewal` while
    required — the fee-required arm's gating, words, figures and route unchanged (its two legs green unedited). The request card has
    the `fee_later` card's shape (header title, `accessible` 48-high button, hint, testIDs `fee_request-card` / `-cta`), ⛔ live region,
    and pushes `JOINING_FEE_HREF` (imported from `JoiningFeeHomeCard`, ⛔ edited). `useRenewalStatusQuery.ts`: `renewalStatusKey`,
    `clearRenewalStatusCache`, the header's false "re-fetch on screen focus" replaced (the client sets BOTH `refetchOnWindowFocus` and
    `refetchOnReconnect` false — `lib/query-client.ts`); `(renewal)/payment.tsx` uses the constant (the optional item).
  - **The button's screen (Task 3).** `joining-fee.tsx`: intro from a FRESH `paid` (`refetchOnMount: 'always'`, decided on
    `isSuccess && isFetchedAfterMount && !isFetching`; a pure `joiningFeeIntroKey`); the new hint through a new optional
    `FeePaymentBody` prop `confirmHint` (default `payment.confirm_hint` — the wizard unchanged); header rewritten.
    `invalidateJoiningReads` refreshes five reads (+ `renewalStatusKey`, + `memberValidityKey`, now exported by
    `useMemberValidityQuery.ts`). ⚠ The signup wizard also calls it — the two extra invalidations only mark reads stale there.
  - **Account change (Task 4).** `clearRenewalStatusCache(queryClient)` directly after `clearLockInStatusCache(queryClient)` at all
    four sites. ⚠ **A pin the story did not name:** `tests/unit/appeal-status-section-render.test.ts` (Story 6.40) required
    `clearMemberAppealStatusCache` to follow `clearLockInStatusCache` directly — AC4's placement broke it; the pin was WIDENED by the
    one line (same count, 4), ⛔ loosened otherwise. `fee-status-cache-clear.test.ts`: the control moved to `['member','life-events']`
    (cleared by no path), renewal-status asserted gone from the cache AND the persisted copy, the run regex widened, a count pin (= 4).
  - **Status screen (Task 5).** `PresenterOptions.feeOptional?`; `undefined` and `false` ⇒ today's view-model (deep-equal legs);
    `true` ⇒ ⛔ `vsDaysUntilLapse`; and past P (`paidThrough` ∧ `daysUntilLapse ≤ 91`) ⛔ `vsPaidThrough` and
    `validityWindow.validThrough` null; `vsInGrace` kept (row `3-17a`'s ground); the section's `data` still carries the payload's
    figures (⛔ rendered as a line). `app/(membership)/index.tsx` passes `feeOptionalForStatus(feeStatus)`
    (`components/member-status/fee-optional-for-status.ts`, pure legs + a source pin).
  - **Not edited, recorded (Dev Notes "stale comments"):** `app/(tabs)/index.tsx` still says the renewal widget "self-suppresses" for
    everyone else — no longer true while the fee is optional; ⛔ touched (Trap 3, the source-order pins).
  - **Landing-time records still owed (Task 8, `-619`: "a new deferred item at the story's landing"):** `3.14-R2c-D1` and `3.19-D3`
    Closed by; `3.14-R2c-W1` and `3.14b-D2` dated lines; NEW items — (i) the `signup-shulk-{id}` UPI note on a later payment through
    the joining route + the joining confirm's unmapped duplicate-UTR error (DL2's cost); (ii) `(renewal)/payment.tsx`'s Confirm hint
    `payment.confirm_hint` (*"…complete signup"*, `:172`) — ⛔ fixed here; (iii) a fee-REQUIRED paid member still in `lock-in` past P
    shown the renewal card whose route refuses `lock-in` (`-619` dated line 2026-12-23, patch review, item 3; trigger before the first
    Pariwar is made fee-required); Row 66 (j) and (f) dated lines; Row 67 dated line. **Done now:** Row 46 leg (g) (`8301cab4`, ALONE).
- 2026-12-23 — **The note SENT and RULED** (BigDev: *"note sent"*, then *"by DR and KB"* / *"option A"*): SENT line `fd164cf9` (channel, time and the text as sent not recorded; E4 re-run on `d71a6ff1`, all as expected); Decision `2026-12-23-620` (Trustee-ratified, ALONE `0a7ce4c8`); the ruling block (ALONE `77f9fe71`); the build home, BigDev *"New row, minted now (Recommended)"* — `-620` dated line (ALONE `2928783e`) and row `3-19b-home-fee-cards-hidden-while-a-death-report-stands` minted `backlog`; `3.14a-D1` dated lines (put to the Panel, the card-1 correction, RULED — stays OPEN until `3-19b` lands). Task 0.1 done. Ledger `2026-12-23e`.
- 2026-12-23 — **REBASED** onto `origin/main` `2a741df14` (BigDev: *"rebase the branch onto main"*; backup `backup/3-19a-pre-rebase-2026-12-23`). 10 commits; conflicts only in `sprint-status.yaml` (a ledger prepend — branch line on top) and `.decision-log.md` (`-619` placed above main's `-618`; the result verified equal to main's file plus the `-619` entry exactly as committed, byte for byte). For every file, the sorted `-U0` changed-line set vs `origin/main` equals the set vs the old base `e47e1242a`. Ledger `2026-12-20d` relabelled `2026-12-20k` (main's 3.14b line held it; `2026-12-20c`, `2026-12-23b`, `-23c` were free). `-619` still free on every ref. **SHA map** (old ⇒ new; records written before the rebase cite the old SHAs and stay as written): `188be4ca` ⇒ `a94d6959` (story created) · `2d7a8619` ⇒ `9f9bc6fa` (`-619`) · `d8081d5d` ⇒ `543ac764` (the note) · `c981deed` ⇒ `e943a1d4` (Task 0 records) · `a668fc61` ⇒ `ab088347` (`-619` dated lines) · `3bf72907` ⇒ `8eea94d5` (note corrected) · `c199a4aa` ⇒ `f08c3b35` (v1.2) · `4fead4c0` ⇒ `424f3876` (`-619` Row 46 line) · `4c805da6` ⇒ `0502580c` (note, Row 46) · `d313e3d7` ⇒ `30b6204a` (v1.3). The baseline for "what this story changed" is now `git merge-base origin/main HEAD` = `2a741df14`.
- 2026-12-23 — validated (v1.2): three read-only verifiers (mobile + API code; governance on `origin/main` `2a741df14`; presenter / i18n / gates) + hand spot-checks of every finding applied. ⛔ Critical defects; 0 claims of the server path false. Applied: the three existing tests this story turns RED (`fee-status-cache-clear`, `invalidate-joining-reads`, `renewal-status-widget`'s fee-optional leg) named with their edits; DL1's cost widened to the payment and named as a departure (BigDev); the note SENT before landing (BigDev) and corrected; stale 3.14b / `-618` sites; Row 66 (k), (j), (f); `-586` item 2 quoted whole; AC6 homed in the presenter, the status screen refreshed after paying, `vsInGrace` named out of scope; the gate commands; AC2's constants; AC1's fail-soft stated as the code is.

- **Landing — 2026-12-23 (Task 8).** LANDED on `main` by fast-forward (PR #410, `2a741df14..36b872922`, fast-forward, 25 commits, SHAs unchanged, `scripts/land.sh 410`; `ci.yml` on the PR tip run `51362444524`, 44/44 on exactly `36b87292`; `main`'s own run for the landed tip (`51370423760`): success, 44/44 on exactly `36b87292`). Row `review` -> `done`. Records written at landing, one commit: `deferred-work.md` — `3.14-R2c-D1`, `3.19-D3` and `3.19a-D1` **Closed by** this story; dated lines on `3.14-R2c-W1` (DL1's cost as built: in a fee-required Pariwar a thrown switch read shows a paid member the REQUEST card and drops the status line until the fee read is next fetched) and `3.14b-D2` (the card is built; `3-19b` hides on a death report, not a removal, so it does not meet Row 66 (j)); NEW `3.19a-D2` (the later payment's UPI note `signup-shulk-…` and the unmapped duplicate-UTR error on the joining confirm), `3.19a-D3` (`(renewal)/payment.tsx`'s Confirm hint still says "…and complete signup"), `3.19a-D4` (a fee-required paid member in `lock-in` past `P` is shown the renewal card whose route refuses `lock-in`; trigger before the first Pariwar is made fee-required). `3.14a-D1` stays OPEN — Closed by row `3-19b` at ITS landing. Roster: **Row 66 (f) NOT re-opened — BigDev's call ("2, (f) stands as read at 3.14")**, Row 66 OPEN on (e), (i), (j); a dated line on (j); Row 46 (g) UNCHANGED (ruling ✅ MET, build ⏳ OPEN, row `3-19b`); Row 67 a dated line, no leg change. NOT run / not done: a full 44-job `ci:local` AFTER the friction-budget disposition (the first run was 43/44 on `a5bd622ff`; that one gate was re-run alone and passed); the first-year and fee-required device legs after the round-1 patch; TalkBack (non-blocking, `-568`); `epics.md` (AC7 names no dated line there). ⛔ merged ≠ live.

### File List

- `packages/domain/src/validity-cache/store.ts` (modified — `3.19a-CR1-P1`, receipt watermark)
- `packages/validity-service/tests/integration/validity-cache.spec.ts` (modified — warm-cache payment regression)
- `apps/mobile/components/renewal/RenewalStatusWidget.tsx` (modified)
- `apps/mobile/components/renewal/useRenewalStatusQuery.ts` (modified)
- `apps/mobile/app/(renewal)/payment.tsx` (modified — the key constant)
- `apps/mobile/app/(fee)/joining-fee.tsx` (modified)
- `apps/mobile/components/fee/FeePaymentBody.tsx` (modified)
- `apps/mobile/components/fee/invalidate-joining-reads.ts` (modified)
- `apps/mobile/components/member-status/useMemberValidityQuery.ts` (modified — `memberValidityKey`; `clearMemberValidityCache`, `3.19a-D1`)
- `apps/mobile/components/member-status/fee-optional-for-status.ts` (new)
- `apps/mobile/app/(membership)/index.tsx` (modified)
- `apps/mobile/lib/session-context.tsx` (modified — the renewal-status and validity clears)
- `apps/mobile/tests/unit/renewal-status-widget.test.ts` (modified)
- `apps/mobile/tests/unit/joining-fee-home-card.test.ts` (modified)
- `apps/mobile/tests/unit/invalidate-joining-reads.test.ts` (modified)
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts` (modified)
- `apps/mobile/tests/unit/appeal-status-section-render.test.ts` (modified — the 6.40 adjacency pin widened)
- `apps/mobile/tests/unit/fee-request-copy-resolves.test.ts` (new)
- `apps/mobile/tests/unit/fee-optional-for-status.test.ts` (new)
- `packages/i18n/locales/en/common.json`, `packages/i18n/locales/hi/common.json` (modified — five keys each)
- `packages/ui/src/member-status/presenter.ts`, `packages/ui/src/member-status/view-model.ts` (modified)
- `packages/ui/tests/member-status/presenter.test.ts` (modified)
- `docs/launch-gate-inventory/inventory-roster.md` (Row 46 leg (g) dated line)
- `_bmad-output/implementation-artifacts/3-19a-membership-fee-card-for-a-paid-member-while-the-fee-is-optional.md`,
  `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md` (records)

### Change Log

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-20 | Created by `bmad-create-story` (baseline `e47e1242a`). DL1–DL4 open; DL5 recorded as the author's reading. |
| 1.1 | 2026-12-20 | Task 0 answered (DL1–DL4 A) → Decision `-619` (`2d7a8619`); DL4's Panel note written (`d8081d5d`), ⛔ sent; AC6 / Task 5 unconditional; Task 0.1 (on SENT) and Task 8's Row 66 leg added. |
| 1.2 | 2026-12-23 | Validated against `origin/main` `2a741df14` (see Completion Notes). BigDev: "Record + trigger", "Send before landing", "Apply all". `-619` dated lines (`a668fc61`) and the note's correction (`3bf72907`), each ALONE. Task 0.1 now before landing; Task 0.2 (rebase) added; AC1–AC7, Tasks 1–8, Traps 1 / 6, Testing and Parallel work updated. The v1.1 row stays as written. |
| 1.3 | 2026-12-23 | Review of v1.2's own patch (fresh read-only reviewer): 1 HIGH — DL4's gate premise false (`P` is state-blind) ⇒ BigDev *"Row 46 instead (Recommended)"*: Row 46 leg (g), ⛔ Row 66 (k) (`-619` dated line `4fead4c0`, note `4c805da6`, each ALONE); 4 MEDIUM — the header's ancestor claim, "1 h" is ⛔ a bound, `-588`'s narrowing of `-586` item 2 restored beside the quote, the note's unrecorded hold; LOW — Task 3's missing file, the (f) owner date, a paraphrase in quotes, plain negations in the note's Panel text. The v1.2 row stays as written. |
| 1.4 | 2026-12-23 | Rebased onto `origin/main` `2a741df14` (Task 0.2 done; SHA map and checks in the Completion Notes; ledger `2026-12-20d` ⇒ `2026-12-20k`, `2026-12-23d`). No AC, Task body or DL changed. |
| 1.5 | 2026-12-23 | The note SENT and RULED option A (`-620`); the hide built by a new row `3-19b` (minted), ⛔ here; Task 0.1 done; AC7, Task 8 (Row 46 (g) ruling half met), Dev Notes and References updated. No AC changes what this story builds. |
| 1.6 | 2026-12-23 | `bmad-dev-story`: Tasks 1–7 done (code `2ca8857b`; Row 46 (g) `8301cab4`); the emulator pass PASS; Status → **review**; Task 8's landing-time records still OPEN; `3.19a-D1` recorded. |
| 1.7 | 2026-12-23 | `3.19a-D1` fixed on this branch (BigDev: *"fix 3.19a-D1 on this branch, Hindi is fine"*; code `d07415f9`); the Confirm hint's Hindi approved. Row stays `review`. |

| 1.8 | 2026-12-23 | Code review round 1: 0 decisions, 1 medium patch fixed (receipt-only payments advance the server validity cache key), 1 medium pre-existing accessibility deferral, 1 dismissed as explicitly carried. Live cache suites 21/21, regression RED without fix / GREEN restored; typechecks + lint clean. Task 8 remains open; Status review. |
| 1.9 | 2026-12-23 | Code review round 2 (full branch, working tree vs `origin/main` `2a741df14`): 0 decisions, 1 low patch applied (the "Project structure" line names the `packages/domain` exception of `3.19a-CR1-P1`), 3 low deferrals (`3.19a-CR2-W1`..`W3`), 23 dismissed; no AC violation, no REAL GAP. Row stays `review` (AC7 / Task 8). Records only; nothing run. |
| 1.10 | 2026-12-23 | Device re-pass of `3.19a-CR1-P1` (fork-run, checked): warm status → pay → reopen inside the server cache's 60 s — PASS on the patched API (status shows the new P 12/20/2027), RED on the pre-patch `ff9b93a52` (old-P payload). Not run: the first-year and fee-required legs, TalkBack. No `ci:local` yet. Row stays `review`. Records only. |
| 1.11 | 2026-12-23 | LANDED on `main` (PR #410, fast-forward, `ci.yml` 44/44 on the tip); Task 8 records written; Row 66 (f) not re-opened (BigDev); Status `done`. Records only. |
