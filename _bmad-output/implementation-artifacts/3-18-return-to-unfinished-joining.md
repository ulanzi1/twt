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
   - **Lockstep with the gate** (⚠ narrowed 2026-12-11: the form as written at creation — "`outstanding` is empty ⇔ `nextStep ∈ {workplace,
     payment}`" — is FALSE; recorded in the Debug Log and review round 2 P3): for every not-joined fixture, `outstanding` empty ⇒ `nextStep ∈
     {workplace, payment}`, and `nextStep === 'payment'` ⇒ `outstanding` empty. The ⇐ does NOT hold for `workplace`: it precedes `nominees` in
     DL2's order, so a member with no posting and nominees/health missing gets `workplace` with the gate UNMET. The sweep asserts this form;
     no DL changed. Story 13.3f reads THIS form.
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
  ⚠ *Superseded in round 2:* the row and story are `review` (the `done` was ahead of the landing), and a device re-pass of the R1 build WAS run
  ("Emulator re-pass" under round 2).

### Review Findings — round 2 (2026-12-11, HEAD `3ff29c8e`, diff `origin/main...HEAD`)

Round 2 over the WHOLE story diff (records + code, 30 files), three layers in parallel (Blind Hunter, Edge Case Hunter, Acceptance
Auditor), none failed. The tip commit `3ff29c8e` (the R1/R2 patches) is the first diff no independent reviewer had seen. Triage after
reading the code at each location: **1 decision-needed, 4 patch, 2 defer (R3's resolution added two more deferred-work entries: 4 in all), 15 dismissed (numbered below)**. No high; no AC outright violated; no
Panel question (§0 gate: every item is an engineering/record call — nothing changes what a person is told or owed). Touched checklist
families: 1, 3, 6, 8 covered (test / construction); 10 → P1, P2, P3; 11 → the §0 sentence's "where you stopped" is the accepted DL2 costs
(helper "No" re-asked; `whatsapp` not resumed; no card when the read fails) — dismissed; 12, 13 covered; 2, 4, 5, 7, 9 not touched.

- [x] [Review][Decision][MEDIUM][R3] ✅ RESOLVED 2026-12-11 FOR EFFECTS (2) AND (3) — BigDev chose **A** (accept; (2) and (3) deferred with triggers). Effect (1), the card blink, is carried as **R3a** below — ACCEPTED later the same day. What R1's "refetch on every Home focus and foreground" costs — decide whether to accept, soften, or bound it.
  Three linked effects, all from the same design: (1) **Card blink.** `JoiningFeeHomeCard.tsx:57` hides the card while
  `fetchStatus !== 'idle'` (R1's guard against offering a stale destination), and `useJoiningNextStepQuery` refetches on every focus, so a
  not-joined member's card disappears and returns on each return to Home / foreground (Home content below shifts; a screen-reader focus
  on the CTA is dropped). A joined member is unaffected (card is `null` before and after). Never seen on a device AT DECISION TIME (the round-2 re-pass has since seen it — R3a) — the device pass
  PREDATED R1, and the focus behaviour is tested only against the test file's own `useFocusEffect` mock. (2) **Two requests per focus
  when a cached answer exists.** ⚠ *Re-scoped in round 3 (T4): the re-pass saw TWO requests (27 ms apart) only on a FOCUSED Home mount with a cached answer, after joining; ONE on a plain refocus, tab switch, foreground, cold start and back-out. The mechanism below is inferred.* The mount fetch starts, then `refetch()` (default `cancelRefetch: true`) cancels and re-issues it; the
  cancelled request is abandoned, not aborted, so the server runs the read twice (~7 queries each: event replay, the gate's four reads,
  attribution, posting). `invalidateJoiningReads` plus the focus effect can double up again on return from joining. (3) **No rate limit.**
  DL3 (BigDev-confirmed) said "⛔ rate limit, as `identity-check-notice`"; R1 then multiplied the call volume. The sibling 12.4 route
  has a per-member `read` limiter. Options — **A (recommended): accept, record (2)+(3) as deferred with triggers, and run the emulator
  re-pass first (P2) to see whether (1) is visible; B:** keep the card visible but inert while refreshing / reserve its height (changes R1's
  guard — needs its five real-query tests re-proven); **C:** add the 12.4 `read` limiter (re-opens DL3's "no rate limit"; a 429 would hide
  the card under DL5, so the limit must clear focus-flipping). `cancelRefetch: false` is NOT a free fix — it would let a pre-wizard
  in-flight read land after the member's later progress, which is exactly R1's "superseded read" leg. Engineering/UX call — BigDev's, ⛔ the
  Panel's. [`apps/mobile/components/fee/useJoiningNextStepQuery.ts:21-30`, `apps/mobile/components/fee/JoiningFeeHomeCard.tsx:57`,
  `apps/api/src/modules/member-home/routes.ts:51-61`] (blind + edge + auditor)
  - **Resolution (A):** R1's behaviour stays as built. (2) the double request and (3) the missing limiter are recorded in
    `deferred-work.md` ("Deferred from: code review of story 3-18 … round 2"), each with a trigger; reason: the refetch-on-focus IS R1's
    guard and `cancelRefetch: false` would reopen its superseded-read case, and the cost is bounded to one member's own read. (1) the
    blink is NOT closed — it is whatever the P2 emulator re-pass shows; if it is visible, reopen as option B.
    ⚠ **Re-pass evidence (below): the card IS visibly absent during a refresh** (a held request; the first second after a foreground
    resume), with the content below shifted ~340 px — not caught at local latency on a plain back. Whether that is acceptable or
    option B is owed is BigDev's call on that evidence; R3's effect (1) is therefore STILL OPEN — NOT closed by option A alone — and is carried as R3a below (since ACCEPTED, 2026-12-11).
- [x] [Review][Decision][MEDIUM][R3a] ✅ ACCEPTED 2026-12-11 (BigDev: "accepted") — recorded as a deferral with triggers in `deferred-work.md`; option B ⛔ built. The card is visibly absent while the next-step read refreshes — accept it, or build option B? Evidence (the round-2 emulator
  re-pass, Pixel_9 — see "Emulator re-pass" below): with the API held (≈ 1–3 s) the card was absent and everything below sat 341 px higher (the
  "हाँ…" row at y ≈ 592 without the card, ≈ 933 with it); the first capture after a foreground resume showed no card, the second had it back; on a plain
  back from the wizard and a tab away-and-back no absence was caught — which does ⛔ rule out a blink of up to a few hundred ms (the captures cannot
  resolve it). A joined member never sees it (the card is `null` before and after). Options: **Accept** — a known, bounded cost; nothing wrong is
  offered (the hide IS R1's guard against a stale destination); record it; **B** — keep the card visible-but-inert during a refresh, or reserve its
  height (changes R1's guard; its five real-query tests must be re-proven; a tap at the old button position during a hold was ⛔ tested). Engineering/UX
  — BigDev's call, ⛔ the Panel's (§0 gate: nothing changes what a person is told or owed). Carried from R3 effect (1). [`apps/mobile/components/fee/JoiningFeeHomeCard.tsx:57`,
  `apps/mobile/components/fee/useJoiningNextStepQuery.ts:21-30`]
  - **Resolution (accept):** R1's behaviour stays as built. Reason: a layout cost, not a correctness or disclosure one (nothing wrong is ever offered; only a
    member who has not joined sees it); B would reopen R1's guard, its five real-query tests and another emulator pass on a story meant to be small, and
    13.3f lands second. Costs accepted knowingly: a layout jump of ≈ 341 px while the read is in flight (up to the 15 s timeout on a slow link); a possible mis-tap
    during it (⛔ tested); a screen-reader focus on the button dropped on each refresh (TalkBack ⛔ run, `-568`); a blink under a few hundred ms ⛔ ruled out.
    Triggers to revisit: the first member / field-worker report of Home "jumping"; the 11b.8 accessibility audit; any change to R1's guard. The shape if built:
    "B-lite" — with a cached non-null answer keep the card in place with its button disabled until the fresh answer arrives, then update it in place (new
    tests: disabled while fetching, enabled after, destination changes in place; one more emulator pass).
    *⭐ **2026-12-19 — Story 11b.8 (`-615`, DL8): RETURNED** — accepted by BigDev (R3a); ⛔ an 11b surface, ⛔ re-opened — its dated line in `deferred-work.md` and the register in `_bmad-output/research/epic-11b-validation-gates.md` §7.*
- [x] [Review][Patch][MEDIUM][P1] Row and story say `done` ahead of landing, and the ledger line has no letter. The 13.4 precedent on this
  very tree is "row stays review (done only after the fast-forward)" (ledger `2026-12-11b`, `ddb1d4b1`); this story's own text says the
  patches "have not landed"; and the three deferred-work lines this branch adds say "row `3-18` review, ⛔ landed" — now false. Set the story
  `Status` and `3-18-return-to-unfinished-joining` back to `review` (done at the fast-forward), give the top ledger entry its letter (next
  free on EVERY ref — check `13.3f` and `main`; neighbours are `…g/f/e`), and fix Change Log v1.4's "Status → done". [`3-18-return-to-unfinished-joining.md:7`,
  `sprint-status.yaml:1` and the row at `:22081`] (blind + auditor)
- [x] [Review][Patch][MEDIUM][P2] Closure evidence for AC3 / AC4 / AC8 and "Every AC met" is PRE-R1 and unannotated. R1 changed the card's visible
  behaviour (staleTime 0, refetch on focus/foreground, hidden while fetching/errored/before an answer) after the Pixel_9 pass and after
  `ci:local`; Completion Notes still read "Every AC met … (the device pass)". Also name the card-(a) harness change (the shared
  `beforeEach`/`afterEach` of `joining-fee-home-card.test.ts` now uses production query defaults, `onlineManager` reset, `client.clear()`,
  mmkv/AppState mocks) — "card (a)'s legs unchanged" is true of the legs, not the harness. Annotate both, then run the small emulator re-pass
  (BigDev: run it without asking) — stop at `assisted`, finish identity, return to Home; stop after nominees → back; watch the card hide/return
  and tap through — and record what is seen or not run. [story Completion Notes; Review Findings "Final validation" paragraph] (auditor + blind)
- [x] [Review][Patch][LOW][P3] AC1 still states the false biconditional "`outstanding` empty ⇔ `nextStep ∈ {workplace, payment}`"; only the Debug Log
  narrows it. Story 13.3f lands second and reads the AC. Add a dated note on the AC itself: ⇒ holds; ⇐ holds only for `payment`
  (`workplace` precedes `nominees`), as the sweep asserts. No DL changes. [`3-18-return-to-unfinished-joining.md:112-114`] (blind + auditor)
- [x] [Review][Patch][LOW][P4] Stale comment contradicts DL1: Home still says "while the fee is optional, 'Finish joining' (back to the payment step)" —
  the card is now for any not-joined member and opens the first outstanding step. Comment only. [`apps/mobile/app/(tabs)/index.tsx:100-101`] (auditor)
- [x] [Review][Defer] Clock source: the route passes `deps.clock()` to `getMemberStateAt` / `consentExists`, which compare against DB-stamped
  `occurred_at` / `granted_at`; with host/DB skew a just-recorded step can read as missing for a moment. Same exposure as the existing
  `lockInStatus` read and the spec's "now = deps.clock()". [`apps/api/src/modules/member-home/handlers.ts:180`] — deferred, pre-existing (edge + auditor)
- [x] [Review][Defer] The wire enum is `.strict()`: a NEW step added server-side makes an installed app's parse throw and the card hide (the contract
  comment concedes it). Same pattern as the other strict member contracts; trigger: the first time a step is added to `JOINING_NEXT_STEPS`.
  [`packages/contracts/src/members/joining-next-step.ts`] — deferred, pre-existing (blind)

#### Emulator re-pass of the R1 build — 2026-12-11 (P2; a fork of this session; Pixel_9, Android 15; UI in Hindi; TalkBack ⛔ run, non-blocking `-568`)

Own throwaway Postgres `twt-3-18-pass2` (:5486, migrated, clause seed applied), API :3000, Metro :8081 `-c`; the dev client installed on Pixel_9
was REUSED (`apps/mobile/package.json` untouched since `cb8274b1` — no native dependency changed). The served bundle carried R1 (`isFetchedAfterMount`
×2, `joining/next-step` ×4, `FINISH_JOINING_HREFS` ×4). Member A signed up through the real OTP routes and signed in through the app; server-side
progress (terms, helper code, `kyc` event, posting, nominees, health) came from a throwaway seed script — the `kyc`, `nominees` and health screens
were ⛔ walked through their own UI, only reached as destinations. The pass ran against HEAD `3ff29c8e` plus the comment-only `(tabs)/index.tsx` edit. Container, API, Metro, `adb reverse`, the seed file removed afterwards (re-checked in round 3).

- **L1 — the destination follows progress Home never saw (R1's core): seen.** Home card → tap → Step 3 of 8 (`kyc`). While A sat there the server
  was advanced to identity done + a posting; back → Home card → **Step 5 of 8, "Add your nominees"** (not `kyc`, not `assisted`). One next-step
  request per return (no tap timestamps exist in the logs; the read was answered in 68 ms).
- **L2 — the blink: seen in two cases, ⛔ caught in the common one.** API held (`kill -STOP`; the STOP time is not logged — ≈ 1–3 s from the screenshots' file times): the card was ABSENT (`l2_hold_1`, `_2`) and the
  content below sat 341 px higher (the "हाँ…" row at y ≈ 592 without the card, ≈ 933 with it) until `-CONT`, then the card was back (`l2_hold_3`). After a foreground resume (HOME, reopen) the first screencap showed Home with NO card
  and the same shift; by the second capture it was back (`l2_fg_2`, `_3`, `_4` are byte-identical). A plain back from the wizard, and a tab away and back: no
  blink caught at local latency (server 8–70 ms) — but each set of four captures carries ONE file-time second (≤ ≈ 330 ms apart at best), so a blink of up to a few hundred ms is
  ⛔ ruled out. `l1_back_2`, a mid-slide frame, already shows the card (from cache). Positional only: the card's
  button sat at y ≈ 557 and, during the hold, the "हाँ, मैं परिवार से हूँ" row sat at y ≈ 592 — a tap at the old button position was ⛔ tested.
- **L3 — cold restart with a cached answer: partly.** Force-stop with `nominees` INFERRED cached (the pre-stop screenshot shows a card; the persisted answer was not observed), nominees seeded, cold relaunch landed on the `(claim)` entry
  (the known 3.15d Task 7 (b) behaviour), back to Home → card → Step 6 of 8 (health, `medical`); no stale `nominees` offered. ⛔ exercised: a persisted
  cached answer on a Home that mounts FOCUSED (Home sat unfocused under `(claim)`) — covered only by the real-query hydrate test.
- **L4 — joined: seen.** Card → Step 8 of 8 → "Continue without paying" (the real submit): `joining_submitted`, `lock_in_entered`; Home showed the lock-in
  widget ("30 days remaining") and "Membership fee", ⛔ "Finish joining".
- **L5 — request counts (all 200 after sign-in; three earlier reads, before sign-in, were 401):** one next-step request per Home return from the wizard, per tab away-and-back, per foreground, per return
  after the held request, per cold start, per back-out of `(claim)`. After the submit and Home's remount: **three within ≈ 0.5 s** (the first taken to be the invalidation — inferred — then
  two 27 ms apart on the focused mount) — the Edge hunter's "two requests when Home mounts focused with cached data" is OBSERVED there (the cancel-and-reissue mechanism is inferred, not visible server-side), and is ⛔ seen on
  a plain refocus, a tab switch or a foreground.
- Nothing seen contradicts R1's claims. **Not run:** TalkBack; an offline / paused read; the `(claim)` cold-start landing (documented, not investigated).

Dismissed (15, numbered, with reasons): (1) `workplace` "can loop" (the step is REQUIRED and never blocks — every member can answer; `workplace.tsx` header);
(2) assisted/kyc "undeclared coupling" (the gate pushes `kyc` exactly when state ≠ `pending-fee`, and the rule only runs for `pending-kyc`/`pending-fee`);
(3) domain tenant test pinning `'tc'` under Pariwar B (the primitive is session-fed; the handler passes session ids); (4) sweep magic numbers and the
seeded-events oracle; (5) the `existsSync` href leg being the only typed-route check in a tree with no `.expo/types` (disclosed in the Debug Log);
(6) the `nextStep == null` arm in the card's href (unreachable for `finish_joining`; types only); (7) lockfile `@vitest/mocker` re-point (pnpm
re-resolution beside the `ajv` dev dependency; harmless); (8) cosmetic naming (`expectBothGone`, header comment length, semicolon style);
(9) device-pass screenshots in the session scratchpad and the `ci:local` red run (both disclosed with their limits); (10) non-atomic double state
read (both reads use the SAME `now`; only a transaction that began before `now` and committed between two statements differs — ms window, self-heals
on the next focus); (11) the helper "No" cohort re-asked at `assisted` (DL2's accepted, BigDev-confirmed cost); (12) the §0 sentence / `whatsapp` /
failed-read wording (the same decisions); (13) AC4/AC5 forward and code-record legs resting on untouched wizard screens and the one writer (no wizard
file is in the diff); (14) DL5's timeout leg having no test; (15) `active*` / `lapsed-unpaid` → `null` having no fixture (positive-set rule, by construction).

### Review Findings — round 3 (2026-12-11, DELTA ONLY: round 2's uncommitted edits vs `HEAD` `3ff29c8e`; BigDev chose scope A)

Scope A by BigDev: the 4-file delta (story, `deferred-work.md`, `sprint-status.yaml`, one comment in `(tabs)/index.tsx`; 206 lines). Layers run:
Blind Hunter (records-focused) and Acceptance Auditor (which re-read the re-pass's raw artefacts — `api.log`, screenshots, bundle — against the
record). The Edge Case Hunter was ⛔ run BY CHOICE (the code delta is one comment) — not a failed layer. The code is byte-identical to round 2.
Triage after reading the records and the artefacts: **0 new decisions, 8 patches (T1–T8), 0 new defers, 6 dismissed.** All eight are record
precision: nothing in the code or the behaviour is wrong. Family 10 (closure honesty) is the one touched family: **a small REAL GAP → T1–T3.**
R3's effect (1) was still BigDev's open call (carried, ⛔ new) — ACCEPTED afterwards (R3a).

- [x] [Review][Patch][MEDIUM][T1] R3 reads "RESOLVED … ✅" with a ticked box while its own body says effect (1) — the card blink — is STILL OPEN, and the
  re-pass has since shown it; Change Log v1.5 still says "the card blink left to the P2 emulator re-pass" (no outcome). Re-label R3 "RESOLVED for
  effects (2) and (3)", add a separate UNCHECKED `[Review][Decision][MEDIUM][R3a]` for effect (1) carrying the re-pass evidence and the two
  options (accept / B), and bring v1.5 up to date. [story `Review Findings — round 2`, R3; Change Log v1.5] (blind + auditor)
- [x] [Review][Patch][MEDIUM][T2] The re-pass record states several things stronger than its artefacts support. (a) "captures ≥ 400 ms apart" — the four
  captures of each of `l1_back`, `l2_tab`, `l2_fg` carry ONE file-time second (≈ 330 ms apart at most, if the time is capture time), so a blink of
  tens to a few hundred ms is ⛔ ruled out; (b) "by the fourth capture it was back" — `l2_fg_2`, `_3`, `_4` are byte-identical and `_2` already shows the card
  (first capture: absent); (c) "fired 228 ms after the back tap" — no tap timestamps exist in the logs: say "one request per return; answered in 68 ms";
  (d) "API held ≈ 2.8 s" — the STOP time is not logged; screenshots `l2_hold_1`/`_2` show no card, `_3` shows it: "≈ 1–3 s"; (e) "force-stop with `nominees`
  cached" — the persisted answer was inferred (the pre-stop screenshot shows a card), not observed; (f) "all 200" — after sign-in; three earlier
  requests before sign-in were 401; (g) "CONFIRMED" — the two requests 27 ms apart are OBSERVED; the cancel-and-reissue mechanism and the first
  being "the invalidation" are inferred; (h) the ≈ 340 px: 341 px from the screenshots (the "हाँ…" row at y ≈ 592 without the card, ≈ 933 with it) — say
  so, not only "y 557 / 592"; (i) `l1_back_2`, a mid-slide frame, already shows the card (from cache) — one line; (j) say the pass ran against HEAD
  `3ff29c8e` + the comment-only `index.tsx` edit. [story, "Emulator re-pass" block] (auditor + blind)
- [x] [Review][Patch][MEDIUM][T3] A stale "done" is left in round 1's section: "No new device pass or full `ci:local` run … Both review gaps are closed; story and
  sprint row marked `done` under the code-review workflow" (the "Final validation" paragraph). P2 named that paragraph for annotation; only the
  Completion Notes got one. Add a supersession pointer there (status is `review`; a device re-pass was run in round 2). Also the annotation's
  "`ci:local` runs 1 and 2" → "`ci:local` run 1 (41/42) and the unit-job re-run (37/37)" (run 2 was the unit job only, the story's own wording).
  [story lines ~216-217 and the Completion Notes annotation] (blind + auditor)
- [x] [Review][Patch][LOW-MEDIUM][T4] The deferred-work entry "two requests per focus" is wider than what was seen: ONE request on a plain refocus, tab switch,
  foreground, cold start and back-out; TWO (27 ms apart, both 200) only on a FOCUSED Home mount with a cached answer (after joining). Re-scope the title and
  body (also R3's effect (2) in the story); define "R1", "DL3", "DL5", "option A" in the entry for a reader of that file alone; remove the stray blank line
  inside the list. [`deferred-work.md` round-2 block; story R3 (2)] (blind + auditor)
- [x] [Review][Patch][LOW-MEDIUM][T5] The relabelled `2026-12-11h` ledger line still says "row 3-18 review -> done … no new deferral … No new device pass"; add a "superseded
  by 2026-12-11i" marker. In `i`: say "2 defers + R3's 2 accepted deferrals", and that h/i were checked free over every local and remote ref.
  [`sprint-status.yaml:1-2`] (blind + auditor)
- [x] [Review][Patch][LOW][T6] AC1 keeps the false "⇔" as its first statement with the narrowing underneath; state the TRUE form first ("⇒ holds; `payment` ⇒ empty;
  `workplace` can occur with the gate unmet") and keep the original wording as "as written at creation". [story AC1] (blind + auditor)
- [x] [Review][Patch][LOW][T7] Counts do not reconcile on the page: "2 defers" vs 4 new deferred-work bullets (R3 (2)+(3) add two); "15 dismissed" with no numbered list; the
  checklist verdict skips families 2, 4, 5, 7, 9 without saying "not touched". Number the 15, state the 2+2, name the untouched families. [story round 2]
  (blind)
- [x] [Review][Patch][LOW][T8] The new Home comment omits that the card is also hidden while the read refreshes (R1; the blink) — one clause. [`apps/mobile/app/(tabs)/index.tsx:100-103`] (blind + auditor)

**Applied 2026-12-11 (BigDev: "1", apply every patch)** — T1–T8 are records plus one comment; no code or test behaviour changed. R3a was the one OPEN item; BigDev ACCEPTED it afterwards (see R3a).

Dismissed (6): P1's cited line numbers being pre-edit (a finding's text, not a pointer anyone follows); the round-2 dismissals resting on design reasoning (each
carries its reason; nothing new was reproduced either way); the cleanup / "no native dependency changed" claims "unverifiable from the record" (the Auditor
verified them: container, ports, seed file, `adb reverse` gone; `apps/mobile/package.json` last touched before `cb8274b1`; the bundle carries R1); L4's step
number not mapped to a next-step value (Step 8 of 8 is `payment` by the wizard's order, shown on the screen); "Same exposure as `lockInStatus`" unsupported
(the Edge hunter read that handler in round 2); "records and one comment only" vs the deferred-work edit (a deferral log is a record).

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
- ⚠ **Annotated 2026-12-11 (code review round 2, P2) — the evidence above is of the PRE-R1 build (`a5d0960a` / `09d08715`).** The device pass
  (Task 5), `ci:local` run 1 (41/42), the unit-job re-run (37/37) and the card tests of the build all ran BEFORE review patch R1 (`3ff29c8e`), which then changed the
  card's visible behaviour: `staleTime: 0`, a refetch on every Home focus and foreground, and the card hidden while the read is fetching,
  errored, or before this observer has an answer. "AC3 / AC4 / AC8 met" therefore stands for the build, and for R1's code only as the
  review round 1 and round 2 records state (unit/real-query tests, full mobile 170 files / 3500 tests, no `ci:local`, no device pass until
  the round-2 re-pass recorded under Review Findings). R1's focus behaviour is tested against the test file's own `useFocusEffect` mock.
  Also, "card (a)'s legs unchanged" is true of the LEGS only: R1 changed the shared `beforeEach`/`afterEach` of
  `joining-fee-home-card.test.ts` (production query defaults, `onlineManager` reset, `client.clear()`, mmkv and `AppState` mocks).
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
- `friction-budget.md` (the Story 3.18 disposition — added at PR #389 after the `friction-budget` gate's AC-4 failed; no row)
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
  ⚠ Superseded by v1.5: the `done` was written AHEAD of landing; the row returns to `review` (done only at the fast-forward).
- v1.5 (2026-12-11) — code review round 2 (`3ff29c8e`, whole story diff, three layers): 1 decision (R3 — BigDev chose A: R1's refetch-on-focus
  accepted; the double request and the missing limiter deferred; the card blink was left to the P2 emulator re-pass, which SAW it — carried as R3a, OPEN, BigDev's call), 4 patches (P1–P4), 2 defers,
  15 dismissed. Status and row 3-18 → `review` (v1.4's `done` was ahead of the landing; the 13.4 precedent is done only after the
  fast-forward); AC1's biconditional narrowed in place (P3); closure evidence for AC3/AC4/AC8 annotated as pre-R1 (P2). No DL changed.
- v1.6 (2026-12-11) — code review round 3 (DELTA ONLY, BigDev's scope A: Blind Hunter + Acceptance Auditor; Edge Case Hunter not run by choice): 8 record patches
  (T1–T8) applied — R3 relabelled resolved for effects (2)/(3) with the blink carried as R3a (OPEN, BigDev's call); the re-pass record corrected where it
  was stronger than its artefacts (capture spacing, 'fourth capture', tap/hold timings, inferred vs observed, 401s before sign-in); round 1's stale `done`
  paragraph superseded; the double-request deferral re-scoped; AC1 states the true form first; counts reconciled; the Home comment names the refresh hide.
  Status stays `review`. No decision changed.
- v1.7 (2026-12-11) — R3a (the card blink) ACCEPTED by BigDev ("accepted"): R1's behaviour stays; recorded as a deferral with triggers (`deferred-work.md`); option B ⛔ built.
  Every decision and patch of rounds 2 and 3 is resolved; Status stays `review` (done only at the fast-forward, P1). No decision (DL) changed.
- v1.8 (2026-12-11) — PR #389: `ci.yml`'s `friction-budget` gate (AC-4) FAILED — the story touched member-facing files and `friction-budget.md` was not changed. The
  build's `ci:local` run passed it VACUOUSLY (the check diffs COMMITTED history; the work was uncommitted then — `project_friction_budget_baseline_ratchet`). Added a
  "Story 3.18 disposition" block (no new row; friction removed; the helper question can be asked again; the card's refresh-hide declared as an accepted cost).
  No decision (DL) changed.
- v1.9 (2026-12-11) — LANDED on `main` by fast-forward: PR #389, `449ddfad..2f4bb0f6`, 9 commits, `scripts/land.sh 389`. `ci.yml` on the PR tip 42/42 (run 48756220707); `main`'s own
  run for `2f4bb0f6` 42/42 on attempt 1 (run 48761167691). Advisory at landing: `main`'s newest finished run before it (449ddfad) was red on ONE test in a file this story does not
  touch (`wa-signup-step-render` AC8, an announce-timing assertion; its code predecessor `ddb1d4b1` was green 42/42). Status and row 3-18 → `done` (v1.5's rule: done only at the
  fast-forward). Not run before landing: `ci:local` after the R1/R2 patches (`ci.yml` was the gate), TalkBack, an offline read. The earlier "have not landed" sentences in the review
  sections are as written at the time. 13.3f (lands second) is unblocked.
