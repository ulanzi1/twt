---
baseline_commit: cb8274b14cd2d9caeeab5e33c5599fd45a4f038b
---

# Story 3.18: A Person Who Left Joining Part-Way Can Get Back to the Step They Stopped At

Status: done

> Created 2026-12-10 from BigDev's request ("write it as small story") during the 13.4 session, after the trace below. Small: one read
> route, one Home card generalised, copy. ⛔ any change to what a step records, to the lock-in gate, to Submit, or to what the Trust
> discloses or owes. Validated 2026-12-11 (v1.1) against `main` `449ddfad`: the files the trace names are unchanged since `00ed4c26`.

## Story

As a teacher who started joining and stopped before pressing Submit,
I want the app to take me back to the step I stopped at when I open it again,
so that I (or the field worker helping me) can finish joining instead of being stuck on Home with no way in.

## Why — what is broken today (traced 2026-12-10 at `origin/main` `00ed4c26`; re-checked 2026-12-11 at `449ddfad`)

- **F1 — a returning person lands on Home and nothing leads back into joining.** `apps/mobile/app/(auth)/otp.tsx` sends a FIRST sign-up to
  `/(signup)/tc`, but every later sign-in of an existing member to `/(tabs)` (or a link target). The wizard (`apps/mobile/lib/wizard-steps.ts`:
  `tc → assisted → kyc → workplace → nominees → medical → whatsapp → payment`) has no other entry.
- **F2 — the only way back is partial.** `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` card (b) "Finish joining" shows ONLY when the
  fee is optional AND the member is `pending-fee` (identity done), and opens the LAST step (`/(signup)/payment`). So:
  - a person who stopped **before identity** (`pending-kyc`: on terms, "someone helped me", or identity) has NO way back;
  - where the fee is **required** (`joining_fee_required` ON), nobody has a way back (3.17 F7, owner BigDev);
  - a person sent to the last step with an EARLIER step missing (nominees, health, terms) hits the outstanding list, whose "Go back"
    (`router.back()`) returns to Home — the same card — a circle (3.17 review D1 → W10, "trigger: the first member report").
- **F3 — the helper's code can be lost.** A person who quits after `tc` can never reach `assisted` again, so a field worker who helped them
  can never be recorded (3.15 dev-story D1, deferred-work "D1 — ⛔ route back into the signup wizard for a returning member", ⛔ owner).
- **F4 — nothing clears an unfinished sign-up.** The member row exists from the OTP (`signupCreate`); it stays `pending-kyc` /
  `pending-fee` indefinitely. (Recorded, ⛔ changed here.)

This matters for field workers: their job is to help a person finish joining (BigDev 2026-12-10), and today a person who stops early cannot
be helped to finish on the same number.

## §0 — whose decisions

- **The Panel was TOLD about this story** — [`-579`](../../.decision-log.md) (Trustee-ratified 2026-12-10, the joining-checklist note), told
  line **T2**: *"We are building a "Continue joining" button on the person's Home screen that opens the step they stopped at, so a worker
  can say "open the app and tap Continue joining". That is building, ⛔ a choice."* No objection recorded (silence, ⛔ approval);
  consequence (b): *"Story 3.18 proceeds as told (T2)."* ⇒ the button's words **"Continue joining"** and "opens the step they stopped at"
  are what the Panel was told — changing either changes the told line (STOP and ask BigDev).
- **`-579` consequence (a) binds this story's rule:** the worker's checklist (Story **13.3f**, `ready-for-dev` in its own worktree) must
  compute "which steps are done" with the SAME reads as this story's next-step rule and the lock-in gate — *one meaning per step*. 13.3f's
  DL1 / Task 0.4 carry the other half: *"whichever lands second pins its reads to the other's in a lockstep leg."*
- **BigDev's / the author's (navigation, ⛔ disclosure, ⛔ money):** where a returning person is taken; the card's body and hint words;
  resuming at `assisted` (DL2) — it asks the same optional question the first pass asks, before Submit, through 3.15's ONE writer.
- **⛔ touched — the Panel's:** what a step records; the lock-in gate (`evaluateLockInGate`'s four conditions); the fee switch; who counts
  for a field worker (`-515` / `-522` / `-577` / `-578`); what the field worker's app shows (`-555`, widened by `-579` — Story 13.3f's).
- **Policy meaning (AI-10-1):** adds no predicate on a member's access to a benefit and changes none; no member state, event, receipt,
  consent or `member_attribution` rule changes. *In the member's terms:* **"If you stop part-way through joining, the app takes you back
  to where you stopped."** (Not a Niyamavali question — navigation only; nothing checked against it.)

## Decisions (DL) — the author's; ✅ CONFIRMED by BigDev 2026-12-11

> BigDev's answers (2026-12-11, asked after the v1.1 validate): DL1 *"Home card"*; DL2 *"Ask again"*; DL4 *"Approve as drafted"* (the
> three EN + HI strings below, read in Hindi — AC6's Hindi read is RECORDED); DL3, DL5, DL6 *"Confirm all three"*.

- **DL1 — a Home card, ⛔ a forced redirect.** Card (b) is generalised: shown to ANY member who has not joined (DL2's `null` rule),
  whatever the fee switch, and opens the FIRST outstanding step. ⛔ `otp.tsx` redirect: the root also serves the death-report (`(claim)`)
  entry and a person may sign in for another reason. Card (a) "Membership fee" unchanged. Card (b)'s title "Finish joining" unchanged.
- **DL2 — the next step (server-computed, ONE rule).**
  - **Not joined ⇔ the member's state is `pending-kyc` or `pending-fee`.** Every other state ⇒ `null`: `LOCK_IN_OR_PAST` (joined) and
    the terminal `withdrawn` / `anonymized`. ⚠ A joining-fee RECEIPT is ⛔ "joined": Confirm commits the receipt in its own transaction
    even when the gate is unmet (`vyawastha-shulk/handlers.ts` tx-1 / tx-2), so a person who paid with a step missing is still
    `pending-fee` and gets that step.
  - For a member who has not joined, the first of:
    1. `tc` — ⛔ valid `tc_acceptance` consent (gate `outstanding` contains `tc`);
    2. `assisted` — state `pending-kyc` AND ⛔ `member_attribution` row for the member (so the helper's question is asked again only
       before identity, the place it sits — closes F3 for that case; a person who answered "No" is asked once more on return, an
       accepted cost: "No" records nothing);
    3. `kyc` — state `pending-kyc` (gate `outstanding` contains `kyc`);
    4. `workplace` — ⛔ `member_postings` row (`getMemberPostingLatest` null — any row, no filter);
    5. `nominees` — gate `outstanding` contains `nominees`;
    6. `medical` — gate `outstanding` contains `medical`;
    7. else `payment`.
  - `whatsapp` is ⛔ resumed (optional, asked on the first pass; the WhatsApp settings screen stays the way to it). From the resumed step
    the wizard runs forward in its normal order; each screen's existing "advance" is unchanged.
  - **"Identity" means a different thing here than on the worker's checklist — by design.** Here: has the person got PAST the identity
    step (state ≠ `pending-kyc`; a typed-in or photo identity counts). On 13.3f's checklist: has the Trust CHECKED it
    (`isKycIdentityVerified`, four values). ⛔ unify them: a person whose typed-in identity awaits the Trust's check has nothing left to
    do at the identity step (the Home `IdentityCheckNoticeCard`, 3.13a, is their surface).
- **DL3 — one read route.** `GET /api/v1/member/joining/next-step` → `{ nextStep: 'tc' | 'assisted' | 'kyc' | 'workplace' | 'nominees'
  | 'medical' | 'payment' | null }` (contracts `.strict()`, camelCase like `VyawasthaShulkStatusResponse`). Member session; scope tx;
  read-only — ⛔ audit line (the member reading their own progress, like `/vyawastha-shulk/status`). Lives in
  `apps/api/src/modules/member-home/` beside Home's other card reads (`/lock-in-status`, `/identity-check-notice`) — copy
  `/identity-check-notice`'s route options (`preHandler: [memberSession]`, the module's tag; ⛔ rate limit, as there); session-guarded ⇒
  covered by the Story 1.14 login-wall gate, ⛔ allowlisted. (Neither home read has an OpenAPI entry today; this one gets one, like
  `/vyawastha-shulk/status`.)
- **DL4 — the card's words change** (they promise "the last step"). The CTA is the told line's button (§0). Drafts — ⚠ BigDev reads the
  Hindi before landing:
  - `finish_joining.card_body`: EN "You have not finished joining yet. Continue from where you stopped." — HI "आपने अभी जुड़ना पूरा नहीं किया
    है। जहाँ रुके थे, वहीं से आगे बढ़ें।"
  - `finish_joining.card_cta`: EN "Continue joining" — HI "जुड़ना जारी रखें"
  - `finish_joining.card_cta_hint`: EN "Opens the step where you stopped." — HI "वह चरण खोलता है जहाँ आप रुके थे।"
  - `finish_joining.card_title` unchanged ("Finish joining" / "जुड़ना पूरा करें").
  - `payment.go_back_hint` unchanged in words; from a Home entry the card now leads to the missing step, so it becomes true (closes W10).
- **DL5 — fail-soft.** The read loading, failing or timing out ⇒ NO card (Home untouched), as card (b) today.
- **DL6 — the read is member data on a shared phone.** Its query key is (a) refreshed in `invalidateJoiningReads` (so the card is gone
  when the person lands on Home after joining — the 3.17 device-pass bug, `payment.tsx` `goHomeJoined`), and (b) removed on every
  account change beside `clearVyawasthaShulkStatusCache` in `lib/session-context.tsx`'s four session paths (the app persists queries for
  7 days, unscoped by account — a field worker helping two people on one phone must never show the second the first's step).

## Acceptance Criteria

1. **The rule (DL2).** A domain live-DB test walks a member through every case: no consent → `tc`; consent, `pending-kyc`, no code →
   `assisted`; with a code → `kyc`; `pending-fee`, no posting → `workplace`; then `nominees`, `medical`, `payment`; after Submit
   (`joining_submitted`) → `null`; after a Confirm that joins (`vyawastha_shulk_paid`) → `null`; **a receipt with the gate unmet (medical
   missing) → `medical`, ⛔ `null`**; `withdrawn` / `anonymized` → `null`.
   - **Lockstep with the gate:** for every not-joined fixture, `evaluateLockInGate(...).outstanding` is empty ⇔ `nextStep ∈ {workplace,
     payment}`.
   - **Lockstep with "joined":** for every fixture, `nextStep === null` ⇔ the member has a first joining event (13.3b's definition,
     `member-attribution/read.ts` header: an event in `JOINING_EVENT_TYPES` — `packages/domain/src/claim/membership-check-read.ts` —
     with `payload->>'from_state' = 'pending-fee'`) OR is terminal.
2. **The route (DL3).** 200 with the strict body; 401 without a member session; an admin session refused; ⛔ write of any kind (a test
   counts `events_log`, `audit_log`, consents before/after). OpenAPI entry added.
3. **The card (DL1, DL5).** Shown when `nextStep` ≠ `null`, for `pending-kyc` and `pending-fee`, with the fee switch ON and OFF; opens
   `/(signup)/<nextStep>`; ⛔ shown when `null`, loading or failed. Card (a) behaves exactly as today (its existing tests unchanged). At most
   one card shows (a person who has not joined never sees card (a)).
4. **Forward from a resumed step.** Resuming at `nominees` continues to `medical`, `whatsapp`, `payment`, and Submit enters lock-in exactly as
   a first pass does (existing payment tests unchanged); landing on Home after joining shows ⛔ card (DL6 (a)).
5. **The helper's code (F3).** Resuming at `assisted` records a code through 3.15's ONE writer (`member-attribution-one-writer.test.ts`
   unchanged and green); a code already recorded ⇒ resume skips to `kyc`.
6. **Copy (DL4).** EN + HI keys changed; microcopy gate green; BigDev's read of the Hindi recorded before landing.
7. **Shared phone (DL6 (b)).** Member A with a next step signs out; member B signs in on the same client ⇒ A's next step is ⛔ in the cache
   (the `fee-status-cache-clear.test.ts` legs extended to the new key, all four session paths).
8. **Device pass (emulator, run without asking).** On a Pixel emulator: stop at `assisted`, sign out, sign in → card → `assisted`;
   stop after nominees → card → `medical`; fee switch ON, stop at payment ⛔ having paid → card → `payment`. TalkBack leg non-blocking
   (`-568`).

## Tasks

- [x] **0** — Preflight.
  - [x] 0.1 `git fetch origin`; rebase this branch onto `origin/main` (created at `00ed4c26`; 52 commits behind at `449ddfad`). Re-run
    `git diff --stat 00ed4c26 origin/main` over the Dev Notes' files; re-trace any that moved.
  - [x] 0.2 Order with Story 13.3f (`-579` (a)): check whether 13.3f has landed. If it has, this story is SECOND ⇒ add the live-DB
    lockstep legs pinning this rule's step reads (`tc`, `workplace`, `nominees`, `medical`, "joined") to 13.3f's SQL step fragments over
    the same fixtures. If it has not, 13.3f's Task 0.4 owns them — record that in this story's completion notes.
  - [x] 0.3 Row → in-progress. (DL1–DL6 ✅ confirmed by BigDev 2026-12-11 — see the Decisions section; ⛔ ask again unless a DL changes.)
- [x] **1** — Domain `getJoiningNextStep(db, pariwarId, memberId, now)` in `packages/domain/src/member/joining-next-step.ts`, exported from
  `member/index.ts`. Reads: `getMemberStateAt` (the not-joined check), ONE call to `evaluateLockInGate` (⛔ re-calling its four readers —
  the lockstep is by construction), `getMemberPostingLatest`, and `readMemberAttributionForMember`
  (`packages/domain/src/payment/attribution-write.ts`; `payment/` imports nothing from `member/` — no cycle). Live-DB test (AC1).
- [x] **2** — Contracts schema (`.strict()`) + `member-home` route + handler (`now = deps.clock()`) + OpenAPI (`packages/contracts/scripts/
  emit-openapi.ts`) + api-client method (`packages/api-client/src/index.ts`, beside `vyawasthaShulkStatus`) + route tests (AC2).
- [x] **3** — Mobile (AC3–AC5, AC7):
  - [x] 3.1 A `useJoiningNextStepQuery` (key + `clearJoiningNextStepCache`, the `useVyawasthaShulkStatusQuery` shape); add the key to
    `invalidateJoiningReads` and the clear to the four session paths (DL6).
  - [x] 3.2 Card (b) reads `nextStep` (⛔ the lock-in clock read, ⛔ `feeOptional`); `FINISH_JOINING_HREF` becomes a per-step literal map.
  - [x] 3.3 Tests REWRITTEN (they pin exactly what this story reverses — ⛔ "unchanged"):
    `joining-fee-home-card.test.ts` card (b) block (*"fee optional + pending-fee ⇒ the card, opening the payment step"*, the *"⇒ never"*
    legs for fee-required / `pending-kyc`, the failed-read leg → the new read); `invalidate-joining-reads.test.ts` (asserts exactly TWO
    invalidations — `toHaveBeenCalledTimes(2)`, `{ fee, lock }` — becomes three); `fee-status-cache-clear.test.ts` (its line-148 source pin
    "each of the four `clearIdentityCheckNoticeCache` is followed by both new clears" — extend to the third clear, and a cache leg per path).
    Card (a)'s legs and the lock-in widget's legs stay unchanged.
- [x] **4** — Copy EN + HI (AC6) exactly as DL4 (BigDev's Hindi read ✅ recorded 2026-12-11 — any change to the strings needs a new
  read); update `fee-optional-copy-resolves.test.ts` rows for the three changed `finish_joining.*` keys (it pins the old EN/HI strings).
- [x] **5** — Device pass (AC8); records: deferred-work dated lines closing 3.15 D1 (pre-Submit half), 3.17 F7, 3.17 W10; a dated line on
  3.17 W12 (DL2 now gives a paid-but-unjoined person a way back to `payment`; see Dev Notes); epics dated line.

### Review Findings

Code review 2026-12-11 against `cb8274b1..09d08715`: Blind Hunter, Edge Case Hunter and Acceptance Auditor completed independently;
their duplicate findings merged into **0 decisions, 2 patches, 0 new deferrals, 0 dismissed findings**. At presentation no implementation
had changed. BigDev selected **1 — Apply every patch**; both are applied below (2026-12-11).

- [x] [Review][Patch][HIGH][R1] Refresh the next step after intermediate joining progress and when returning to Home. The hook inherits
  the production client's one-hour freshness and disabled focus/reconnect refresh; intermediate saves never invalidate it. Home can
  cache `assisted`, the person completes identity and stops at workplace, then Home (including after a persisted-cache cold restart)
  still opens `assisted` → `kyc`; identity requests now refuse `kyc.not_pending`, leaving the person unable to resume at workplace.
  Violates AC3 and the story's return-to-the-outstanding-step intent. Refresh on Home focus/foreground and relevant successful saves;
  cover both the Home that stays mounted beneath the wizard and persisted-cache restart with production query defaults.
  [`apps/mobile/components/fee/useJoiningNextStepQuery.ts:22`; defaults `apps/mobile/lib/query-client.ts:15`]
- [x] [Review][Patch][MEDIUM][R2] Make generated OpenAPI admit the required null response. `nextStep` has type `[string, null]` but its
  enum contains only the seven strings, so the normal joined/terminal response `{ nextStep: null }` fails the enum constraint even
  though the runtime Zod contract accepts it. Violates AC2 / DL3. Fix schema generation, regenerate OpenAPI, and validate a step and
  null against the emitted schema. [`openapi/v1.yaml:4320`; source `packages/contracts/src/members/joining-next-step.ts:18`]

Review evidence: the four focused mobile suites passed **61/61**; domain next-step live-DB suite **24/24**; API route live-DB suite
**4/4** plus contracts/domain lockstep **2/2** (story container `:5485`; initial sandbox localhost denials were rerun with approval).
Separate real TanStack QueryObserver + dehydrate/hydrate reproduction: server progressed from `assisted` to `workplace`, while the
mounted observer and restarted client retained `assisted`, `calls=1`, `isStale=false`, `isFetching=false`. Installed Ajv2020 against
the emitted response schema accepted `medical` and rejected null at `#/properties/nextStep/enum`. No fresh device pass or full CI run.

Touched invariant verdicts: **1** state/terminal guards covered by the domain walk and joined lockstep; **3** tenant/actor boundaries
covered by scoped identifiers, cross-Pariwar domain fixture and route refusals; **6** projection covered by construction (only
`{ nextStep }`); **10** closure honesty covered by the disclosed CI/device limitations, second-landing lockstep owner and AC1's
already-recorded contradictory biconditional; **12** cross-member ownership covered by all four session-cache clear tests and
session-derived resource identity (same-member freshness is R1); **13** accessibility covered by explicit accessible CTA, label/hint,
real handler and destination tests. Untouched families skipped. W12 and the pending-fee-without-terms path remain the disclosed
existing limitations; neither is a new finding in this review.

#### Review patches applied — 2026-12-11

- **R1:** the query overrides one-hour freshness with `staleTime: 0`, refreshes on Home focus and on foreground while Home is focused,
  and bounds reads with the existing `CALL_TIMEOUT_MS` helper. A returning Home supersedes an in-flight cached read started before
  more steps were saved; its late answer cannot replace current progress. The card offers a step only after this observer has had an
  answer and while the read is idle and successful: fetching, paused/offline and errored reads hide the cached destination. Refreshing
  at the Home consumption boundary covers intermediate saves without changing any wizard screen or its navigation. Cache key and
  account-change clear moved to `joining-next-step-cache.ts` so session clearing and the pure invalidation helper import no native hook.
  Five real-query regressions use production query defaults: mounted Home after identity, hydrated cold restart, focus/foreground
  listener lifetime, a superseded late response, and an offline paused refresh. The first four were run against the ORIGINAL hook and
  all four failed; the fixed file was restored byte-for-byte. The offline leg was added afterwards and passes with the fixed code.
- **R2:** the generator supplies the runtime nullable enum's complete value set, including null, as OpenAPI metadata. Runtime contracts
  are unchanged; generated YAML changes by exactly one enum value (`null`). The independent Ajv2020 test validates all seven steps,
  null, and four invalid bodies against the published schema, and pins the route's schema reference. It failed on null against the
  original YAML before regeneration, then passed **13/13** after the fix. Ajv is a declared contracts dev dependency; lockfile updated.
- **Final validation:** full mobile suite **170 files / 3500 tests**, full contracts suite **110 files / 1992 tests**, both green with
  `--maxWorkers=4 --minWorkers=1`; mobile and contracts typechecks; lint of every changed code/test file; OpenAPI determinism; diff
  whitespace check. Earlier live-DB evidence remains **24 domain + 4 route tests** (their implementation and runtime contracts did not
  change in these patches). Logs: `/private/tmp/twt-3-18-review-mobile.log`, `/private/tmp/twt-3-18-review-contracts.log`.
  No new device pass or full `ci:local` run. No decision changed; no new deferral. Both review gaps are closed; story and sprint row
  marked `done` under the code-review workflow. These patches are committed together with these records at BigDev's request; they have not landed.

## Dev Notes

- Files to read first: `apps/mobile/app/(auth)/otp.tsx`; `apps/mobile/lib/wizard-steps.ts`; `apps/mobile/components/fee/JoiningFeeHomeCard.tsx`
  (`joiningFeeCardFor`); `apps/mobile/components/fee/invalidate-joining-reads.ts`; `apps/mobile/components/fee/useVyawasthaShulkStatusQuery.ts`
  (`clearVyawasthaShulkStatusCache` — the shape to copy); `apps/mobile/lib/session-context.tsx` (the four clear sites);
  `apps/mobile/app/(tabs)/index.tsx` (the card's mount); `packages/domain/src/member/lock-in-gate.ts` (`evaluateLockInGate`);
  `packages/domain/src/member/posting.ts` (`getMemberPostingLatest`); `apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts`
  (`LOCK_IN_OR_PAST`, `TERMINAL_STATES`); `apps/api/src/modules/member-home/routes.ts` (the module this route joins); 3.15's
  `assisted.tsx` (its status read fast-passes a recorded code); 13.3f's story file (DL1 — the shared step meanings).
- `LOCK_IN_OR_PAST` / `TERMINAL_STATES` live in `apps/api` — the domain rule tests the positive set (`pending-kyc` / `pending-fee`), ⛔ an
  import from `apps/api`.
- Typed routes: each step's href is an inline literal (`wizard-steps.ts` note) — map `nextStep` to a literal `Href` per value, ⛔ a template string.
- ⛔ `'/'` for Home navigation (it resolves to `(claim)/index`); use `/(tabs)`.
- **3.17 W12 still bites where the fee is REQUIRED.** A person who paid while a step was missing, finishes that step and returns is sent
  to `payment` (DL2 — correct) but cannot finish: a new Confirm has a new `tr`, so the same UTR hits the one-UTR-per-Pariwar unique
  constraint the signup confirm does not map, and "Continue without paying" is 409 `fee_required`. Where the fee is optional (the
  default) Skip is their way on. ⛔ fixed here (a payment-path change); the Task 5 W12 line records that this story makes it reachable
  from Home. AC8's "stop at payment" leg stops BEFORE paying for this reason.
- **`tc` for a `pending-fee` member** sends them `tc → assisted → kyc`, and the identity screen refuses (`kyc.not_pending`). It needs a
  `pending-fee` member with no valid terms consent; no member-facing path that revokes `tc_acceptance` was found by grep (2026-12-11).
  If the dev finds one, STOP and record it — ⛔ re-route `tc.tsx`'s advance in this story.
- Out of scope, recorded: clearing unfinished sign-ups (F4 — a retention question); the worker's checklist (Story 13.3f, `-579`);
  a cold start mid-wizard landing on the `(claim)` entry (3.15d Task 7 (b)) — the card now gives a way back from Home.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.18`, 2026-12-11, in the story's own worktree.

### Debug Log

- **Task 0.1 — rebase.** `backup/3-18-pre-rebase-2026-12-11` kept. `origin/main` = `449ddfad`; the three records commits replayed; ONE
  conflict, `sprint-status.yaml`'s top ledger (a pure prepend — resolved branch-then-main by a script that refuses any non-ledger line);
  the ledger letters (`2026-12-10x`, `2026-12-11e`, `2026-12-11f`) are free on every ref (13.3f holds `11d`). Per-file sorted `-U0`
  changed-line sets vs `origin/main` == vs the old base (3 files SAME); YAML parses (339 rows). `git diff --stat 00ed4c26 origin/main`
  over every Dev Notes file: EMPTY — nothing to re-trace. New baseline `cb8274b1`.
- **Task 0.2 — order with 13.3f.** 13.3f has NOT landed (no row on `main`; its branch holds records only, `b522c75e`). ⇒ this story
  lands FIRST and 13.3f's Task 0.4 owns the lockstep legs pinning its SQL step fragments to this rule (recorded here, per the task).
- **Task 1 — the rule.** `getJoiningNextStep` reads `getMemberStateAt` (not joined ⇔ `pending-kyc` / `pending-fee`), then ONE
  `evaluateLockInGate`; `tc` / `kyc` / `nominees` / `medical` come from the gate's `outstanding` list (`assisted` vs `kyc` from the gate's
  `kyc` + `readMemberAttributionForMember`; `workplace` from `getMemberPostingLatest`). Live DB, own container `twt-3-18-pg` (:5485,
  `postgres:16.16-alpine`, fresh, migrated): 24/24. The walk (12 fixtures, AC1's list exactly), 8 edge fixtures, the two lockstep sweeps
  over all 20, tenant scope, read-only (counts of `events_log`, `audit_log_entries`, `consent_records`).
  - ⚠ **AC1's gate lockstep, as written, is false for one walk fixture — asserted in its correct form.** AC1 says "`outstanding` is empty ⇔
    `nextStep ∈ {workplace, payment}`". `workplace` precedes `nominees` in the wizard (DL2 order), so the walk's own 4th fixture (no posting,
    nominees + medical missing) answers `workplace` with the gate UNMET. The sweep asserts: outstanding empty ⇒ `workplace` | `payment`;
    `payment` ⇒ outstanding empty; a gate step returned ⇒ the gate has it outstanding (`assisted` / `kyc` ⇒ `kyc` outstanding). The
    rule follows DL2 unchanged; only the AC's "⇐" is narrowed to `payment`. ⛔ a decision changed.
  - Proven RED by mutation (each leg named was actually mutated): the not-joined check (5 red), the attribution read (1), `workplace`
    after `nominees` (2), the `medical` arm removed (4). File restored byte-for-byte (`cmp`).
- **Task 2 — the route.** `GET /api/v1/member/joining/next-step` in `member-home` (the `identity-check-notice` options; `no-store`),
  contracts `MemberJoiningNextStepResponse` (`.strict()`), api-client `memberJoiningNextStep()`, OpenAPI path + component. `v1.yaml`
  regenerated: parsed with anchors resolved, every old path and schema deep-equal, added exactly the one path and the one schema;
  determinism check green. Route spec 4/4 (401 no session; three members of one Pariwar → `tc` / `assisted` / `null`, key set exactly
  `nextStep`, strict parse, `no-store`; ⛔ write — events / audit / consents in the fresh Pariwar equal before and after; an admin's cookie
  session → 401). A unit lockstep pins the contracts enum to the domain list (same order; `whatsapp` and an extra key refused).
- **Task 3 — mobile.** `useJoiningNextStepQuery` + `clearJoiningNextStepCache`; `invalidateJoiningReads` now refreshes three reads; the
  four session paths clear the new key between the fee-status and lock-in clears. Card (b) reads `nextStep` only (⛔ the lock-in read,
  ⛔ `feeOptional`); a FAILED read hides it even with stale data in the cache (DL5); `FINISH_JOINING_HREFS` is a per-step literal map.
  Tests rewritten as Task 3.3 names; card (a)'s legs and the widget's legs unchanged (only the shared `beforeEach` gives the new mock a
  `null` default). Proven RED by mutation: a wrong href (3 red), ignoring `isError` (1), the 3.17 rule restored (15), the third
  invalidation removed (4), one session path's clear removed (2). Files restored (`cmp`).
  - Typed routes: no `.expo/types` in this worktree, so `tsc` does not check the hrefs; a source leg proves each href's screen file exists
    (and went red on a bad href).
- **Task 4 — copy.** The three `finish_joining.*` keys EN + HI exactly as DL4 (BigDev's Hindi read recorded 2026-12-11); the copy test's
  pinned rows updated; microcopy gate ✓; i18n parity ✓.
- **`ci:local` (story container :5485), run 1: 41/42 — `test (unit)` RED.** Seven legs: six `Test timed out in 5000ms` in files this
  story does not touch (`nominee-marks-mode-render` ×3, admin `field-worker-appeals`, `field-worker-find-page`,
  `ground-inspection-discrepancy`), and ONE in this story's file — card (a)'s FIRST leg (`findByText`'s 1 s wait missed under load; the
  leg itself is unchanged). Host load average ≈ 13–15. Re-run alone: `apps/mobile` whole suite 170 files / 3495 tests ✓; the three admin
  files 37 + 129 ✓. Cause SUSPECTED load, unproven — a red run plus green re-runs is not one green run.

- **Task 5 — device pass (AC8), Pixel_9 (Android 15), 2026-12-11 ≈11:47–12:44 IST**, run by a fork of this session on its own throwaway DB
  (`twt-3-18-pass`, :5486, 236 migrations, removed afterwards); dev client from a fresh prebuild + `run:android --no-bundler`; the served
  Metro bundle proven to carry this story's code (`joining/next-step` ×4, `FINISH_JOINING_HREFS` ×4). Members A–D signed up through the real
  OTP routes, then seeded to their state; `curl` of the route before the pass: A `assisted`, B `medical`, C `payment`, D `payment`.
  - **A** (`pending-kyc`, terms, ⛔ code): Home → card *"Finish joining / You have not finished joining yet. Continue from where you stopped. /
    Continue joining"* (next-step 200 in the API log) → tap → Step 2 of 8 *"Did someone help you register?"*.
  - **Shared phone (DL6 (b)):** A signed out on the phone, B signed in on the same phone → Home showed the card only after B's own next-step
    answered 200; the tap opened B's step (health), ⛔ A's.
  - **B** (`pending-fee`, terms, posting, nominees, ⛔ health) → card → Step 6 of 8 *"Your health disclosure"*. ⚠ That screen first said *"This
    step isn't available right now"* — `ima-list` 503 on a FRESH DB (no IMA-list / concealment clauses); after the dev clause seed
    (`packages/domain/seed/niyamavali-v1-clauses.sql`) was applied to the pass DB, Try again loaded the list. A fixture gap, ⛔ this story's code.
  - **Joined (DL6 (a), AC4)** — D (every step done, switch OFF) → card → Step 8 of 8 with "Continue without paying" → Skip: submit 200, then
    status, lock-in AND next-step re-fetched (the last 0.46 s after submit) → Home shows the lock-in widget and card (a) *"Membership fee"*,
    ⛔ "Finish joining". Events: `joining_submitted` from `pending-fee`, then `lock_in_entered`.
  - **C** — `joining_fee_required` = `full` (v2) for the Pariwar; every step done, ⛔ paid → card → Step 8 of 8 *"Membership fee"* with the
    required-fee intro, "Pay via UPI", "Confirm payment", ⛔ "Continue without paying".
  - **Hindi:** the card in Hindi read *"जुड़ना पूरा करें / आपने अभी जुड़ना पूरा नहीं किया है। जहाँ रुके थे, वहीं से आगे बढ़ें। / जुड़ना जारी रखें"* — DL4,
    unclipped at font 1.0. Screenshots kept in the session scratchpad (`devpass/00`–`15`); I read `01` (A's card) and `14` (C's payment step).
  - **Not run:** TalkBack (non-blocking, `-568`); large font; AC8's leg stops BEFORE paying (W12, Dev Notes). Seen, ⛔ this story's: the
    `(signup)` header (3.17's deferred item); every Home read 401 right after `pm clear` before sign-in (200 after verify).
  - Records: deferred-work dated lines under 3.15 D1, 3.17 F7, 3.17 W10 (each "Closed by row `3-18` at landing") and 3.17 W12 (made
    reachable from Home; still OPEN); epics dated line.

- **Final regression — the `test (unit)` job re-run** (`env -u DATABASE_URL pnpm turbo run test --concurrency=4 --force`, ci:local's own
  command, after the device pass): **37/37 tasks, uncached, 7m30s**. Together with run 1's other 41 jobs green this is ⛔ one green
  `ci:local` run — recorded as two runs; the cause of run 1's seven timeouts is suspected load, unproven.

### Completion Notes List

- 13.3f lands second: its Task 0.4 owns the lockstep legs against this rule (Task 0.2).
- AC1's gate lockstep is asserted in its correct, narrower form (see Debug Log, Task 1) — no DL changed.
- Every AC met: AC1 (domain 24/24), AC2 (route 4/4 + OpenAPI), AC3 / AC4 / AC7 (mobile rewrites + the device pass), AC5 (the rule's
  `assisted` / `kyc` split; 3.15's writer and its one-writer test untouched and green in the unit job), AC6 (copy as DL4; BigDev's Hindi
  read recorded 2026-12-11), AC8 (the device pass; TalkBack not run, non-blocking `-568`).
- Committed on `story/3-18-return-to-unfinished-joining` (BigDev: *"commit"*): the build as `a5d0960a`, these records in the commit after it.

### File List

- `packages/domain/src/member/joining-next-step.ts` (new)
- `packages/domain/src/member/index.ts`
- `packages/domain/tests/integration/member/joining-next-step.spec.ts` (new)
- `packages/contracts/src/members/joining-next-step.ts` (new)
- `packages/contracts/src/members/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `openapi/v1.yaml` (regenerated)
- `packages/api-client/src/index.ts`
- `apps/api/src/modules/member-home/handlers.ts`
- `apps/api/src/modules/member-home/routes.ts`
- `apps/api/tests/integration/member-home/joining-next-step.spec.ts` (new)
- `apps/api/tests/unit/joining-next-step-lockstep.test.ts` (new)
- `apps/mobile/components/fee/useJoiningNextStepQuery.ts` (new)
- `apps/mobile/components/fee/joining-next-step-cache.ts` (new, review R1)
- `apps/mobile/components/fee/JoiningFeeHomeCard.tsx`
- `apps/mobile/components/fee/invalidate-joining-reads.ts`
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/tests/unit/joining-fee-home-card.test.ts`
- `apps/mobile/tests/unit/invalidate-joining-reads.test.ts`
- `apps/mobile/tests/unit/fee-status-cache-clear.test.ts`
- `apps/mobile/tests/unit/fee-optional-copy-resolves.test.ts`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/hi/common.json`
- `packages/contracts/tests/members-joining-next-step.test.ts` (new, review R2)
- `packages/contracts/package.json` (review R2, Ajv dev dependency)
- `pnpm-lock.yaml` (review R2)
- `_bmad-output/implementation-artifacts/3-18-return-to-unfinished-joining.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/planning-artifacts/epics.md`

## Change Log

- v1.0 (2026-12-10) — created (BigDev: "write it as small story"). F1–F4 traced at `00ed4c26`; DL1–DL5 the author's, to confirm at Task 0.
- v1.1 (2026-12-11) — validated (`bmad-create-story validate 3.18`; BigDev: "all"). `-579` T2 / consequence (a) cited and the Story 13.3f
  lockstep added (Task 0.2); "not joined" = `pending-kyc` / `pending-fee` (a receipt is ⛔ joined — AC1 corrected); DL6 (the new read
  refreshed on joining and cleared on account change; AC7); the tests that pin the old card rule, the two-read refresh, the session
  clears and the old copy named as rewritten; the rule calls `evaluateLockInGate` once; route in `member-home`; the attribution reader,
  api-client and OpenAPI sites named; 3.17 W12 and the `pending-fee`-without-terms path recorded; Task 0 rebases onto `origin/main`.
- v1.2 (2026-12-11) — BigDev confirmed DL1–DL6 as written (Home card; ask the helper question again; DL3 / DL5 / DL6) and approved
  DL4's Hindi as drafted (AC6's Hindi read recorded). No decision changed.
- v1.3 (2026-12-11) — built (`bmad-dev-story 3.18`): Tasks 0–5 done; Dev Agent Record, File List; Status → review.
- v1.4 (2026-12-11) — code review: three layers, two merged findings (R1 high, R2 medium); BigDev selected "1" (apply every patch).
  Both fixed with regression coverage; full mobile 3500/3500, contracts 1992/1992, typechecks, changed-file lint and OpenAPI determinism
  green. Review Findings records the negative controls, implementation and limits. Status and sprint row → done; patches committed with these records at BigDev's request.
