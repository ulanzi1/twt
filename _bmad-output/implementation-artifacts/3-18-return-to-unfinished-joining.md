# Story 3.18: A Person Who Left Joining Part-Way Can Get Back to the Step They Stopped At

Status: ready-for-dev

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

- [ ] **0** — Preflight.
  - [ ] 0.1 `git fetch origin`; rebase this branch onto `origin/main` (created at `00ed4c26`; 52 commits behind at `449ddfad`). Re-run
    `git diff --stat 00ed4c26 origin/main` over the Dev Notes' files; re-trace any that moved.
  - [ ] 0.2 Order with Story 13.3f (`-579` (a)): check whether 13.3f has landed. If it has, this story is SECOND ⇒ add the live-DB
    lockstep legs pinning this rule's step reads (`tc`, `workplace`, `nominees`, `medical`, "joined") to 13.3f's SQL step fragments over
    the same fixtures. If it has not, 13.3f's Task 0.4 owns them — record that in this story's completion notes.
  - [ ] 0.3 Row → in-progress. (DL1–DL6 ✅ confirmed by BigDev 2026-12-11 — see the Decisions section; ⛔ ask again unless a DL changes.)
- [ ] **1** — Domain `getJoiningNextStep(db, pariwarId, memberId, now)` in `packages/domain/src/member/joining-next-step.ts`, exported from
  `member/index.ts`. Reads: `getMemberStateAt` (the not-joined check), ONE call to `evaluateLockInGate` (⛔ re-calling its four readers —
  the lockstep is by construction), `getMemberPostingLatest`, and `readMemberAttributionForMember`
  (`packages/domain/src/payment/attribution-write.ts`; `payment/` imports nothing from `member/` — no cycle). Live-DB test (AC1).
- [ ] **2** — Contracts schema (`.strict()`) + `member-home` route + handler (`now = deps.clock()`) + OpenAPI (`packages/contracts/scripts/
  emit-openapi.ts`) + api-client method (`packages/api-client/src/index.ts`, beside `vyawasthaShulkStatus`) + route tests (AC2).
- [ ] **3** — Mobile (AC3–AC5, AC7):
  - [ ] 3.1 A `useJoiningNextStepQuery` (key + `clearJoiningNextStepCache`, the `useVyawasthaShulkStatusQuery` shape); add the key to
    `invalidateJoiningReads` and the clear to the four session paths (DL6).
  - [ ] 3.2 Card (b) reads `nextStep` (⛔ the lock-in clock read, ⛔ `feeOptional`); `FINISH_JOINING_HREF` becomes a per-step literal map.
  - [ ] 3.3 Tests REWRITTEN (they pin exactly what this story reverses — ⛔ "unchanged"):
    `joining-fee-home-card.test.ts` card (b) block (*"fee optional + pending-fee ⇒ the card, opening the payment step"*, the *"⇒ never"*
    legs for fee-required / `pending-kyc`, the failed-read leg → the new read); `invalidate-joining-reads.test.ts` (asserts exactly TWO
    invalidations — `toHaveBeenCalledTimes(2)`, `{ fee, lock }` — becomes three); `fee-status-cache-clear.test.ts` (its line-148 source pin
    "each of the four `clearIdentityCheckNoticeCache` is followed by both new clears" — extend to the third clear, and a cache leg per path).
    Card (a)'s legs and the lock-in widget's legs stay unchanged.
- [ ] **4** — Copy EN + HI (AC6) exactly as DL4 (BigDev's Hindi read ✅ recorded 2026-12-11 — any change to the strings needs a new
  read); update `fee-optional-copy-resolves.test.ts` rows for the three changed `finish_joining.*` keys (it pins the old EN/HI strings).
- [ ] **5** — Device pass (AC8); records: deferred-work dated lines closing 3.15 D1 (pre-Submit half), 3.17 F7, 3.17 W10; a dated line on
  3.17 W12 (DL2 now gives a paid-but-unjoined person a way back to `payment`; see Dev Notes); epics dated line.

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

## Change Log

- v1.0 (2026-12-10) — created (BigDev: "write it as small story"). F1–F4 traced at `00ed4c26`; DL1–DL5 the author's, to confirm at Task 0.
- v1.1 (2026-12-11) — validated (`bmad-create-story validate 3.18`; BigDev: "all"). `-579` T2 / consequence (a) cited and the Story 13.3f
  lockstep added (Task 0.2); "not joined" = `pending-kyc` / `pending-fee` (a receipt is ⛔ joined — AC1 corrected); DL6 (the new read
  refreshed on joining and cleared on account change; AC7); the tests that pin the old card rule, the two-read refresh, the session
  clears and the old copy named as rewritten; the rule calls `evaluateLockInGate` once; route in `member-home`; the attribution reader,
  api-client and OpenAPI sites named; 3.17 W12 and the `pending-fee`-without-terms path recorded; Task 0 rebases onto `origin/main`.
- v1.2 (2026-12-11) — BigDev confirmed DL1–DL6 as written (Home card; ask the helper question again; DL3 / DL5 / DL6) and approved
  DL4's Hindi as drafted (AC6's Hindi read recorded). No decision changed.
