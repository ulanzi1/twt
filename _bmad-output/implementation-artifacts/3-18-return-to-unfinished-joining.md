# Story 3.18: A Person Who Left Joining Part-Way Can Get Back to the Step They Stopped At

Status: ready-for-dev

> Created 2026-12-10 from BigDev's request ("write it as small story") during the 13.4 session, after the trace below. Small: one read
> route, one Home card generalised, copy. ⛔ any change to what a step records, to the lock-in gate, to Submit, or to what the Trust
> discloses or owes.

## Story

As a teacher who started joining and stopped before pressing Submit,
I want the app to take me back to the step I stopped at when I open it again,
so that I (or the field worker helping me) can finish joining instead of being stuck on Home with no way in.

## Why — what is broken today (traced 2026-12-10 at `origin/main` `00ed4c26`)

- **F1 — a returning person lands on Home and nothing leads back into joining.** `apps/mobile/app/(auth)/otp.tsx` sends a FIRST sign-up to
  `/(signup)/tc`, but every later sign-in of an existing member to `/(tabs)`. The wizard (`apps/mobile/lib/wizard-steps.ts`:
  `tc → assisted → kyc → workplace → nominees → medical → whatsapp → payment`) has no other entry.
- **F2 — the only way back is partial.** `apps/mobile/components/fee/JoiningFeeHomeCard.tsx` card (b) "Finish joining" shows ONLY when the
  fee is optional AND the member is `pending-fee` (identity done), and opens the LAST step (`/(signup)/payment`). So:
  - a person who stopped **before identity** (`pending-kyc`: on terms, "someone helped me", or identity) has NO way back;
  - where the fee is **required** (`joining_fee_required` ON), nobody has a way back (3.17 F7, owner BigDev);
  - a person sent to the last step with an EARLIER step missing (nominees, health, terms) hits the outstanding list, whose "Go back" returns
    to Home — the same card — a circle (3.17 review D1 → W10, "trigger: the first member report").
- **F3 — the helper's code can be lost.** A person who quits after `tc` can never reach `assisted` again, so a field worker who helped them
  can never be recorded (3.15 dev-story D1, deferred-work "D1 — ⛔ route back into the signup wizard for a returning member", ⛔ owner).
- **F4 — nothing clears an unfinished sign-up.** The member row exists from the OTP (`signupCreate`); it stays `pending-kyc` /
  `pending-fee` indefinitely. (Recorded, ⛔ changed here.)

This matters for field workers: their job is to help a person finish joining (BigDev 2026-12-10), and today a person who stops early cannot
be helped to finish on the same number.

## §0 — whose decisions

- **BigDev's / the author's (navigation, ⛔ disclosure, ⛔ money):** where a returning person is taken; the card's words; resuming at
  `assisted` (DL2) — it asks the same optional question the first pass asks, before Submit, through 3.15's ONE writer.
- **⛔ touched — the Panel's:** what a step records; the lock-in gate (`evaluateLockInGate`'s four conditions); the fee switch; who counts
  for a field worker (`-515` / `-522` / `-577`, and the pending correction note); what the field worker's app shows (`-555`) — the
  worker-side view of "where the person is stuck" is a SEPARATE Panel question (see 13.4's session, 2026-12-10), ⛔ this story.
- **Policy meaning (AI-10-1):** adds no predicate on a member's access to a benefit and changes none; no member state, event, receipt,
  consent or `member_attribution` rule changes. *In the member's terms:* **"If you stop part-way through joining, the app takes you back
  to where you stopped."**

## Decisions (DL) — the author's, for BigDev to confirm at dev start

- **DL1 — a Home card, ⛔ a forced redirect.** Card (b) is generalised: shown to ANY member who has not joined (⛔ first joining event),
  whatever the fee switch, and opens the FIRST outstanding step. ⛔ `otp.tsx` redirect: the root also serves the death-report (`(claim)`)
  entry and a person may sign in for another reason. Card (a) "Membership fee" unchanged.
- **DL2 — the next step (server-computed, ONE rule).** For a member with no first joining event, the first of:
  1. `tc` — ⛔ valid `tc_acceptance` consent (`consentExists`, the gate's own read);
  2. `assisted` — state `pending-kyc` AND ⛔ `member_attribution` row for the member (so the helper's question is asked again only before
     identity, the place it sits — closes F3 for that case; a person who answered "No" is asked once more on return, an accepted cost:
     "No" records nothing);
  3. `kyc` — state `pending-kyc`;
  4. `workplace` — ⛔ `member_postings` row (`getMemberPostingLatest` null);
  5. `nominees` — ⛔ nominee (`getMemberNominees` empty);
  6. `medical` — ⛔ disclosure (`getLatestMedicalDisclosure` null);
  7. else `payment`.
  A member who has joined ⇒ `null`. `whatsapp` is ⛔ resumed (optional, asked on the first pass; the WhatsApp settings screen stays the
  way to it). From the resumed step the wizard runs forward in its normal order; each screen's existing "advance" is unchanged.
- **DL3 — one read route.** `GET /api/v1/member/joining/next-step` → `{ nextStep: 'tc' | 'assisted' | 'kyc' | 'workplace' | 'nominees'
  | 'medical' | 'payment' | null }` (contracts `.strict()`, camelCase like `VyawasthaShulkStatusResponse`). Member session; scope tx;
  read-only — ⛔ audit line (the member reading their own progress, like `/vyawastha-shulk/status`). The domain function lives beside
  `evaluateLockInGate` (`packages/domain/src/member/`) and REUSES its reads — ⛔ a second definition of "nominees done" etc.
- **DL4 — the card's words change** (they promise "the last step"). Drafts — ⚠ BigDev reads the Hindi before landing:
  - `finish_joining.card_body`: EN "You have not finished joining yet. Continue from where you stopped." — HI "आपने अभी जुड़ना पूरा नहीं किया
    है। जहाँ रुके थे, वहीं से आगे बढ़ें।"
  - `finish_joining.card_cta`: EN "Continue joining" — HI "जुड़ना जारी रखें"
  - `finish_joining.card_cta_hint`: EN "Opens the step where you stopped." — HI "वह चरण खोलता है जहाँ आप रुके थे।"
  - `payment.go_back_hint` unchanged in words; from a Home entry the card now leads to the missing step, so it becomes true (closes W10).
- **DL5 — fail-soft.** The read loading, failing or timing out ⇒ NO card (Home untouched), as card (b) today.

## Acceptance Criteria

1. **The rule (DL2).** A domain live-DB test walks a member through every case: no consent → `tc`; consent, `pending-kyc`, no code →
   `assisted`; with a code → `kyc`; `pending-fee`, no posting → `workplace`; then `nominees`, `medical`, `payment`; after Submit (joining
   event) → `null`; after a joining PAYMENT → `null`. Each "done" fact is read through the SAME function the lock-in gate uses (a lockstep
   assertion: the gate's `outstanding` is empty ⇔ next step ∈ {`workplace`, `payment`} with workplace done ⇒ `payment`).
2. **The route (DL3).** 200 with the strict body; 401 without a member session; an admin session refused; ⛔ write of any kind (a test
   counts `events_log`, `audit_log`, consents before/after). OpenAPI entry added.
3. **The card (DL1, DL5).** Shown when `nextStep` ≠ `null`, for `pending-kyc` and `pending-fee`, with the fee switch ON and OFF; opens
   `/(signup)/<nextStep>`; ⛔ shown when `null`, loading or failed. Card (a) behaves exactly as today (its existing tests unchanged). At most
   one card shows (a person who has not joined never sees card (a)).
4. **Forward from a resumed step.** Resuming at `nominees` continues to `medical`, `whatsapp`, `payment`, and Submit enters lock-in exactly as
   a first pass does (existing payment tests unchanged).
5. **The helper's code (F3).** Resuming at `assisted` records a code through 3.15's ONE writer (`member-attribution-one-writer.test.ts`
   unchanged and green); a code already recorded ⇒ resume skips to `kyc`.
6. **Copy (DL4).** EN + HI keys changed; microcopy gate green; BigDev's read of the Hindi recorded before landing.
7. **Device pass (emulator, run without asking).** On a Pixel emulator: stop at `assisted`, sign out, sign in → card → `assisted`;
   stop after nominees → card → `medical`; fee switch ON, stop at payment → card → `payment`. TalkBack leg non-blocking (`-568`).

## Tasks

- [ ] **0** — Row → in-progress; BigDev confirms DL1–DL5 (or changes them).
- [ ] **1** — Domain `getJoiningNextStep(db, pariwarId, memberId)` + live-DB test (AC1).
- [ ] **2** — Contracts schema + API route + OpenAPI + route tests (AC2).
- [ ] **3** — Mobile: generalise `JoiningFeeHomeCard` card (b) to the read; route per step; tests (AC3–AC5).
- [ ] **4** — Copy EN + HI (AC6); BigDev's Hindi read.
- [ ] **5** — Device pass (AC7); records: deferred-work dated lines closing 3.15 D1 (pre-Submit half), 3.17 F7, 3.17 W10; epics dated
  line.

## Dev Notes

- Files to read first: `apps/mobile/app/(auth)/otp.tsx`; `apps/mobile/lib/wizard-steps.ts`; `apps/mobile/components/fee/JoiningFeeHomeCard.tsx`
  (`pickJoiningCard`); `apps/mobile/app/(tabs)/index.tsx` (the card's mount); `packages/domain/src/member/lock-in-gate.ts`
  (`evaluateLockInGate` — reuse its reads); `packages/domain/src/member/posting.ts` (`getMemberPostingLatest`); 3.15's
  `assisted.tsx` (its status read fast-passes a recorded code); `apps/api/src/modules/vyawastha-shulk/` (`/status` — the route shape to copy).
- Typed routes: each step's href is an inline literal (`wizard-steps.ts` note) — map `nextStep` to a literal `Href` per value, ⛔ a template string.
- ⛔ `'/'` for Home navigation (it resolves to `(claim)/index`); use `/(tabs)`.
- Out of scope, recorded: clearing unfinished sign-ups (F4 — a retention question); the worker seeing where a person is stuck (Panel);
  a cold start mid-wizard landing on the `(claim)` entry (3.15d Task 7 (b)) — the card now gives a way back from Home.

## Change Log

- v1.0 (2026-12-10) — created (BigDev: "write it as small story"). F1–F4 traced at `00ed4c26`; DL1–DL5 the author's, to confirm at Task 0.
