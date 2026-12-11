---
baseline_commit: 0776ddce1834726cb105c1edefd03350c01bd610
---

# Story 13.3f: The Field Worker Sees a Joining Checklist for Each Person — and No Longer Sees Their Contributions

Status: done

> Created 2026-12-10 (BigDev: "yes, create it"). Builds two Trustee rulings of the same day on the worker's own app (row `13-3b`'s
> surfaces): [`2026-12-10-579`](../../.decision-log.md#decision-2026-12-10-579) (the checklist, Q1–Q4 A) and
> [`2026-12-10-578`](../../.decision-log.md#decision-2026-12-10-578) Q2 C (the first contribution removed from the worker's app).
> Both decisions are on `main` since 2026-12-11 (Story 13.4 LANDED by fast-forward, PR #388, `cc985fbb..ddb1d4b1`): `-578` `c6181a0e`,
> `-579` `ca80707e`, its correction line `a39a002b` (`-576` `2d4ce3f8` and `-577` `31b01e3e` landed with them). The SHAs this story
> cited before (`05f12252` / `29e7e375` / `d1b55bc3`) were that branch's SHAs before the second rebase and no longer exist on any
> branch — they survive only on `backup/13-4-pre-rebase-2026-12-11` (and the older `b24f942c` / `a31a5df9` / `400b5712` on
> `backup/13-4-pre-rebase-2026-12-10`).
> This branch was REBASED onto `origin/main` `34f18d46` on 2026-12-11 (Story 3.18's landing records; Story 13.4 and Story 3.18 both
> LANDED) — backup `backup/13-3f-pre-rebase-2026-12-11`. **This story lands SECOND against both** — every lockstep leg below is its own.

## Story

As a field worker helping a teacher finish joining,
I want to see, for each person who used my code, which joining steps are done and which is not,
so that I go and help with the step they are stuck on — and gently ask for the joining fee while there is time.

## What the Panel ruled (verbatim words in the decision entries — ⛔ re-read here)

- **`-579` Q1 A — the checklist.** Per person, a green tick when done, an empty circle when not, in this order, with these words
  (EN / HI as ratified — BigDev read the Hindi 2026-12-10):

  | # | Step | Key words (EN) | Key words (HI) |
  |---|---|---|---|
  | 1 | Terms | Terms accepted: yes / not yet | शर्तें स्वीकार कीं: हाँ / अभी नहीं |
  | 2 | Identity | see `-579` Q3 below | see below |
  | 3 | Workplace | Workplace given: yes / not yet | कार्यस्थल बताया: हाँ / अभी नहीं |
  | 4 | Nominees | Nominees given: yes / not yet | नॉमिनी बताए: हाँ / अभी नहीं |
  | 5 | Health form | Health form filled (they fill it themselves): yes / not yet | स्वास्थ्य फ़ॉर्म भरा (व्यक्ति स्वयं भरते हैं): हाँ / अभी नहीं |
  | 6 | Submit | Joined {date} / Has not finished joining (existing keys) | existing keys |
  | 7 | Fee | see `-579` Q4 below | see below |

  ⛔ shown, ever: who the nominees are, any health answer, any document, the phone number, the ID number (`-579` item 1; `-516`
  consequence 2).
- **`-579` Q3 A — identity:** *"Identity checked: yes"* / *"Identity checked: not yet"* (the person has not done it) — both the EXISTING
  keys `people.identity_yes` / `people.identity_not_yet` (HI `पहचान की जाँच: हो गई` / `पहचान की जाँच: अभी नहीं`, ruled by `-555`) — /
  *"Identity checked: waiting for the Trust's check"* (*"पहचान की जाँच: ट्रस्ट की जाँच बाकी है"*) / *"Identity checked: new photos needed"*
  (*"पहचान की जाँच: नई फ़ोटो भेजनी हैं"*).
- **`-579` Q4 A — the fee countdown:** *"Fee: not paid — {n} days left"* (*"सदस्यता शुल्क: भुगतान नहीं हुआ — {n} दिन बाकी"*); while the fee is
  optional *"Fee: not paid (optional) — {n} days left"*; after the 30 days *"Fee: not paid"* as today. Days from the Submit day, day 30
  counting (`-522` F1 A); before Submit ⛔ countdown.
  - ⚠ The OPTIONAL variant is ruled in ENGLISH only. Its Hindi is COMPOSED from `-555`'s ruled `सदस्यता शुल्क: भुगतान नहीं हुआ (वैकल्पिक)`
    and `-579`'s `— {n} दिन बाकी`: *"सदस्यता शुल्क: भुगतान नहीं हुआ (वैकल्पिक) — {n} दिन बाकी"* — ⛔ ruled verbatim; **BigDev READ it
    2026-12-11 (Task 0.2): "Hindi is ok"** — with its singular *"सदस्यता शुल्क: भुगतान नहीं हुआ (वैकल्पिक) — 1 दिन बाकी"*. It is the variant
    that actually shows (DL4).
- **`-580` (option C, 2026-12-11) — a fourth identity line:** *"Identity checked: the Trust could not confirm it yet"* (*"पहचान की जाँच:
  ट्रस्ट अभी पुष्टि नहीं कर सका"*) — for a person whose ID the Trust's staff checked and could not confirm (the details did not match, the
  photo did not match, no ID was shown, the person could not be reached, or their Aadhaar photo showed the whole number and was deleted),
  who is still on the Trust's list of identity checks. ⛔ the reason, ever. Widens `-579` Q3 A by name; *"not yet"* keeps its ruled meaning
  (*"the person has not done it"*). **Not covered by `-580`:** unreadable photos while the photos route is closed — **BigDev's reading
  (2026-12-11, "Same C line, told"):** the same line (the deciding fact holds for them exactly — still on the list; their own app shows the
  same `identity_check.notice.how` text); TOLD in the next field-worker Panel note (Task 5).
- **`-579` Q2 A** re-confirms `-556`: the name from code entry for four calendar months (⛔ change — as built).
- **`-578` Q2 C — the first contribution leaves the worker's app:** the line *"First contribution: made / not yet"* and the home count
  *"First contribution made"* are REMOVED. The officers' list (Story 13.4) KEEPS it — ⛔ touch 13.4's read (`attribution-code/brought-in.ts`;
  its TEST file is edited, AC2).
- **The erased person's nameless line** (`-564` Q1 B): `-579` item 1 leaves it ⛔ ruled — *"the build shows that line's steps after
  Submit only (Submit, identity, fee), the narrowest reading, until BigDev decides otherwise."* **BigDev DECIDED (validation, 2026-12-11,
  dialog answer "Full Q3/Q4 forms"):** the erased line shows Submit, identity and fee only (steps 1, 3, 4, 5 ⛔ shown), but identity in
  `-579` Q3's four values and the fee WITH Q4's countdown — the same forms as every other line. This widens `-564` Q1 B's erased line
  (whose member words, in its Policy meaning, were *"whether your identity was checked, your fee paid"*) under `-579` item 1's own delegation; it is TOLD to the Panel in
  Task 0.5's note.

- **[`-581`](../../.decision-log.md#decision-2026-12-11-581) C — a person the Trust has removed (reopened v1.13; Panel: *"by DR and KB / option C"*).** One extra line on that person's entry — *"Membership: no
  longer a member"* / *"सदस्यता: अब सदस्य नहीं हैं"* (BigDev read the Hindi: *"yes, hindi is fine"*) — ⛔ the reason, who or when, and NO days-left countdown
  (the fee line falls to its plain existing wording). **Narrows `-579` Q4 A by name, for a removed person only.** Not covered: reinstatement,
  removed-then-erased (the author's readings, DL8, BigDev confirmed), the identity word (unchanged), earnings (Story 13.5), whether a removed person
  can still pay. Told T1 (the closed photos-route case, `-580`): no objection recorded — silence, ⛔ approval.

## §0 — whose decisions

- **The Panel's (ruled):** every word and fact above. ⛔ add a step, a state, or a word beyond the singular/plural inflection of a ruled
  template.
- **BigDev's / the author's (DL below):** how each tick is computed from the records; the order of work. A DL that would show the worker a
  NEW fact, or a ruled word in a meaning the Panel was not told, is ⛔ the author's — STOP and ask.
- **The Panel's — RULED (PQ1, asked at BigDev's "Panel question now"):** which identity word a person sees whose typed-in identity the
  Trust checked and recorded `not_confirmed` for a reason other than unreadable photos — `-580` option C, the fourth line (above). The
  closed-photos-route case is BigDev's reading of `-580`, to be TOLD (above).
- **Policy meaning (AI-10-1):** ⛔ predicate on a member's access to a benefit is introduced or changed. This story changes a DISCLOSURE to a
  paid recruiter, exactly as `-579` / `-578` rule it: the worker sees which joining steps the person has done, whether the Trust could not confirm
  their identity (never why — `-580`), and how many days are left for the fee; the worker no longer sees whether the person has paid a contribution. `feeDaysLeft` is display only — ⛔ read by any member
  gate or by pay (a worker's pay is 13.4's `standing`, which Story 13.5 reuses; `-578` / `-522` F4 A put no deadline on the member).
  Checked against the Niyamavali: not applicable — no member predicate.
  **Reopened v1.13 (`-581`):** the disclosure now also includes that the Trust has removed the person (never why, who or when). Still no member predicate —
  `removed` is read by no member gate and no pay logic. *In the member's terms (`-581`):* **"If the Trust removes you from membership, the field worker
  whose code you used sees that you are no longer a member — never why."**

## Decisions (DL) — the author's, for BigDev to confirm at Task 0.2

- **DL1 — one meaning per step, shared with Story 3.18 and the lock-in gate (`-579` consequence (a)).** Terms, workplace, nominees, health
  and Submit read the SAME records as 3.18's next-step rule (`packages/domain/src/member/joining-next-step.ts`) and the gate
  (`member/lock-in-gate.ts` `evaluateLockInGate`):
  - terms = a valid `tc_acceptance` consent (`consentExists`: same Pariwar, `subject_id` = member id, granted ≤ now < revoked);
  - workplace = ANY `member_postings` row (`getMemberPostingLatest` ≠ null — no filter);
  - nominees = ANY `member_nominees` row (`getMemberNominees().length > 0`);
  - health = ANY `member_medical_disclosures` row (`getLatestMedicalDisclosure` ≠ null);
  - Submit = `j.joined_on IS NOT NULL` from `stepsFromSql`'s joining lateral (the same predicate as `hasJoinedSql`);
  - fee = 13.3b's fee step (`feeOf`, from the recorded joining event — ⛔ the fee switch).
  - **Identity is NOT shared with 3.18 — by design** (3.18 DL2: *"⛔ unify them"*). There it means "past the identity step" (state ≠
    `pending-kyc`); here it means "has the Trust CHECKED it" (DL3's five values). ⛔ identity in the 3.18 lockstep.
  - The page computes terms / workplace / nominees / health in SQL as `EXISTS (SELECT 1 …)` fragments built by NEW exported builders in
    `member-attribution/read.ts` (`termsAcceptedSql`, `workplaceGivenSql`, `nomineesGivenSql`, `healthFormFilledSql`) — 25 lines a page,
    ⛔ per-line DB accessor calls — each LOCKSTEP-pinned to its accessor (Task 0.4 (a)). ⛔ column of those tables is selected —
    existence only. All four tables are tenant-scoped (`pariwar_id`), FORCE RLS with tenant-only policies and SELECT granted to `twt_app`
    (migrations 0017 / 0025 / 0026 / 0031) — the worker's read runs in the scope transaction as `twt_app`, so the EXISTS sees the rows.
- **DL2 — after Submit, steps 1, 4, 5 show done.** The only emitter of a first joining event is `enterLockIn`, which runs
  `evaluateLockInGate` (terms, nominees, health) under an advisory lock (`enter-lock-in.ts`); no migration, job or script writes that
  event. So after Submit the tick shows ✓ WITHOUT re-reading — a later change (a nominee replaced, a consent revoked) must ⛔ untick a joined
  person (that would tell the worker about a later life event). Workplace (⛔ in the gate) is read from its record before AND after Submit.
- **DL3 — identity's five values (`-579` Q3 A's three + "yes" + `-580`'s), ONE place in the domain, in THIS order (first match wins):**
  1. ⛔ KYC row → `not_yet`;
  2. `isKycIdentityVerified` → `checked`;
  3. `identityDocumentResendIneligibility(facts) === null` → `new_photos_needed` (Story 3.16a's rule, CALLED — ⛔ copied);
  4. the same rule `=== 'awaiting_review'` (new photos sent after "could not be read") → `waiting_for_check`;
  5. a live `member_identity_validations` row with `outcome = 'not_confirmed'` — for any reason other than `documents_unreadable`, or
     `documents_unreadable` where the resend rule returns `route_closed` — AND `identityValidationIneligibility(facts) === null` (still on
     the Trust's list: lock-in / pending-valid, not verified, not terminated — `-580`'s given fact) → `could_not_confirm` (`-580`; the
     closed-route case is BigDev's reading). A live `not_confirmed` row for someone NOT on the list (terminated, erased, any other state)
     falls through to step 7 → `not_yet`;
  6. `identityValidationIneligibility(facts) === null` OR (state `pending-fee` AND `identityValidationIneligibility({ ...facts, state:
     'lock-in' }) === null`) → `waiting_for_check` (in the staff check's queue, or will enter it at Submit — the same rule evaluated as at
     Submit, so a TERMINATED person at `pending-fee` is excluded: the rule checks state before `terminated`, and termination has no state
     gate). The rule checks strength first, so ⛔ separate `isKycStrengthStaffCheckable` conjunct;
  7. else → `not_yet`.
  - **`routeClosed`** (the resend rule's step 7): the seam is API-only (`apps/api/src/modules/kyc/manual-fallback-seam.ts`
    `isManualFallbackEnabled`, per Pariwar and member state). The domain read takes an optional `resolveRouteClosed(state)`; the API
    passes one, resolved once per distinct member state on the page, inside the scope transaction. **No resolver ⇒ CLOSED** (fail closed,
    as `readMemberIdentityCheckNotice` does) — otherwise step 3 shows "new photos needed" to someone the app will refuse.
  - **Death report — uniform withholding:** the facts are built with `deathReported: false` for this surface, so a reported death never
    changes the worker's identity word (the staff queue's own death exclusion is ⛔ copied here; step 5's list condition is
    `identityValidationIneligibility`, which has no death condition). Recorded as the author's reading. Cost,
    accepted and TOLD (Task 0.5): a worker may see "new photos needed" or "waiting for the Trust's check" for a person whose death has been
    reported and who will never send photos or be checked in life (or "the Trust could not confirm it yet") — the price of not revealing
    the report.
  - **Facts:** one extra drizzle set statement (`bindScopedDb(client)`) over the page's ≤ 25 member ids, in the staff queue's shape
    (`listIdentityCheckQueuePage`): cached `members.state`, the latest moderation event, the KYC profile (`source`, strength,
    `trustee_verified`), the live validation row (`outcome`, `not_confirmed_reason`), and `currentSetSentAfterLiveDecision`. The pure
    rules are then called per line in TS — pure calls, ⛔ DB accessors (the DL1 ban is on DB reads). ⛔ read `noStandingDeathReportSql` /
    `isDeathReportStanding` in `read.ts` at all (the uniformity above).
  - The erased line (`members.state = 'anonymized'`) runs the same order; in practice it yields `checked` or `not_yet` (step 5 needs the
    person on the Trust's list). The fixture asserts
    what the order yields.
  - The domain exports the five values as `ATTRIBUTED_IDENTITY_STEPS` (DL7 lockstep).
- **DL4 — the countdown.** `feeDaysLeft = LEAST(FEE_WINDOW_DAYS, (joined_on + FEE_WINDOW_DAYS) − TODAY_IST_SQL)` (DB clock, `read.ts`'s
  exported `TODAY_IST_SQL` — the transaction-start date; the `LEAST` absorbs a joining event committed past IST midnight after the read's
  transaction began, which would otherwise give 31 and a strict-response 500)
  — sent ONLY when joined ∧ fee ≠ `paid` ∧ n ≥ 0; `null` otherwise. D+29 → 1, D+30 → 0, D+31 → `null` (matches `-522` F1 A "day 30
  counting" and 13.4's `standing`: `can_no_longer_meet` iff `today > joined_on + 30`).
  - The wording variant follows the line's fee step: `not_paid_optional` ⇒ the `(optional)` words. ⚠ Under 13.3b I4 every joined line
    with no receipt is `not_paid_optional` (a `vyawastha_shulk_paid` join needs a committed receipt), so the plain *"Fee: not paid — {n}
    days left"* is unreachable today. Its key is still added (ruled words; it becomes reachable if the fee step changes). ⛔ read the
    switch.
  - `n` past the window (`null`) ⇒ the line's EXISTING fee key, unchanged (`people.fee_not_paid` / `people.fee_not_paid_optional`).
  - **`FEE_WINDOW_DAYS` moves to `member-attribution/read.ts` (exported)**; `attribution-code/brought-in.ts` imports it AND RE-EXPORTS it
    (`export { FEE_WINDOW_DAYS } from '../member-attribution/read.js'`) instead of declaring it, so `attribution-code/index.ts` (:42) and
    `packages/domain/tests/attribution-code/exports.test.ts` (:41) stay unchanged — its SQL text unchanged. ⛔ `member-attribution` importing from `attribution-code` (the reach fence
    `apps/api/tests/unit/attribution-code-reach-fence.test.ts`, and a module cycle). A builder `feeDaysLeftSql(j)` sits beside it.
- **DL5 — the edge words: ⛔ new word.** `n = 1` ⇒ EN *"Fee: not paid — 1 day left"* (the singular inflection — its own `_one_day_left`
  key; there is no plural engine: the caller picks the key, as `nominee-link-find.tsx` does) / HI *"… — 1 दिन बाकी"* (same form). `n = 0`
  ⇒ the ruled template: *"Fee: not paid — 0 days left"* / *"… — 0 दिन बाकी"*. The same for the `(optional)` variants. ("last day" is
  NOT built — it would be a new worker word.)
- **DL6 — home counts.** *"First contribution made"* is removed; the other three counts stay (⛔ new count).
- **DL7 — the wire.** `FieldWorkerSelfPersonLine` (`.strict()`) becomes: `attributionId`, `name`, `joinedOn`, `termsAccepted`,
  `identity` (`'checked' | 'not_yet' | 'waiting_for_check' | 'new_photos_needed' | 'could_not_confirm'`), `workplaceGiven`, `nomineesGiven`,
  `healthFormFilled`, `fee`, `feeDaysLeft` (`z.number().int().min(0).max(30).nullable()`) — ⛔ `firstContribution`, ⛔ `identityChecked`
  (replaced by `identity`). For the erased nameless line, steps 1, 3, 4, 5 are `null`; `identity` and `feeDaysLeft` as for any line
  (BigDev's choice above). `FieldWorkerSelfCounts` loses `firstContribution`.
  - Contracts cannot import the domain: the five identity values are re-declared as `FIELD_WORKER_SELF_IDENTITY_STEPS` (exported via
    `field-workers/index.ts`) and a lockstep unit test in `apps/api/tests/unit/` (the `joining-next-step-lockstep.test.ts` pattern: same
    list, same order, every domain value parses) pins them. A domain value the strict response refuses is a 500
    (`serializerCompiler` parses responses).
  - `/me` passes the domain counts straight through today (`apps/api/src/modules/field-worker-self/index.ts`) — map
    `{ usedCode, identityChecked, feePaid }` field by field.
  - The worker's phone is not live (flag `field_worker_people_list` default off; the API answers 404 / `counts: null` while off), and only
    `api-client` + mobile read these routes (admin and 13.4 use their own snake_case contracts), so the API and the app change together;
    ⛔ a compatibility shim.
- **DL8 — a removed person (`-581` option C; REOPENED 2026-12-11, v1.13; the author's readings, ⛔ the Panel's words, for BigDev to confirm at Task 6.0).**
  *"Removed"* = the member's LATEST moderation action is `terminate` — the SAME record `identityValidationIneligibility` and the identity facts
  statement already read (`moderationStatusOf` in `identity-step.ts`); ⛔ a second reading of the stream. A reinstatement is a later action, so it
  ENDS the line (author's reading; `-581` does not cover it). `suspended`, `withdrawn` (unreachable while lock-in never ends) and a reported death
  (made uniform, T3) are ⛔ "removed".
  - **Domain:** `AttributedLine` gains `removed: boolean`. `readAttributedIdentitySteps` returns, per member, `{ identity, removed }` (one
    statement, as before — ⛔ a second query). `feeDaysLeft` is `null` for a removed line (the fee line falls to its plain EXISTING wording —
    `people.fee_not_paid` / `people.fee_not_paid_optional`, ⛔ a new fee word; BigDev's reading of "no days-left").
  - **The erased nameless line is ⛔ marked:** `removed` is `false` on it whatever the overlay says, and its countdown is unchanged (it shows
    Submit, identity and fee in the same words as every other line — T1 of `-580`; a removed-then-erased person is NOT covered by `-581`; the
    narrowest reading). Recorded for BigDev.
  - **Wire (DL7 amended):** `FieldWorkerSelfPersonLine` gains `removed: z.boolean()` — ELEVEN fields, `.strict()`; the API maps it by hand.
  - **Mobile:** one more line at the END of the row, *"Membership: no longer a member"* / *"सदस्यता: अब सदस्य नहीं हैं"* (key `people.removed`, one
    whole key per line, no icon — it is not a step), shown only when `removed`; the row's accessibility label ends with it. ⛔ the reason, who, when.
  - **Offline copy:** the saved copy carries `removed` (a 13.3f-era copy without it fails the strict `lineOf` and is cleared, as a 13.3b copy was).

## Acceptance Criteria

1. **Domain (DL1–DL4).** `member-attribution/read.ts` returns the new line shape; a live-DB test (`read.spec.ts`) seeds one person per
   state — code only; terms; typed-in identity awaiting check; typed-in at `pending-fee` before Submit; DigiLocker identity; photos asked
   again (route open); photos asked again (route CLOSED → `could_not_confirm`); new photos sent (`awaiting_review`); `not_confirmed` for each other
   reason (five fixtures → `could_not_confirm`); `not_confirmed`, then TERMINATED → `not_yet`; workplace; nominees; health; Submit; fee paid on D+30; fee unpaid at D+29 / D+30 / D+31 (`joining_submitted` joins, the
   joining event back-dated by `istEarly` / `istLate` — module-local helpers, copy `brought-in.spec.ts:36-38`); erased after Submit,
   unpaid, inside the 30 days (countdown shown); `pending-fee`, typed-in, TERMINATED → `not_yet`; a death report standing on the "photos
   asked again (route open)" person — still `new_photos_needed` (a `deathReported: true` mutant turns it to `waiting_for_check`: RED); the same
   person read with NO resolver → `could_not_confirm` (fail closed; DL3 step 5) — and asserts every field. A table-driven unit test walks DL3's order. DL2: a joined fixture seeded
   WITHOUT `tc` / nominee / medical rows still shows ✓ (a re-read mutant turns it RED). The existing `IDENTITY_CHECKED_SQL` ⇔
   `isKycIdentityVerified` leg stays. The rewritten legs of `read.spec.ts` are named: the exact key set (~:228), the step legs (~:216-221,
   ~:320-324), the I9 counts lockstep (~:379-402); the EXPLAIN leg (~:421) is unaffected.
2. **13.4 (LANDED) — its read unchanged, its I6 legs amended.** The snapshot-pinned builders (`packages/domain/tests/member-attribution/
   sql-builders.test.ts` — `hasJoinedSql`, `erasedSql`, `lineFilterSql`, `stepsFromSql`, `receiptExistsSql`, `contributionExistsSql`, …)
   keep their text: snapshot unchanged and green; the new EXISTS fragments are NEW builders beside them — ⛔ added inside `stepsFromSql`.
   ⛔ removal of `contributionExistsSql` (`brought-in.ts` uses it). The now-unused local `CONTRIBUTION_EXISTS_SQL` in `read.ts` is deleted
   (lint `no-unused-vars`). `brought-in.ts` changes ONLY by DL4's import + re-export of `FEE_WINDOW_DAYS`. 13.4's suites stay green EXCEPT the two I6
   legs of `packages/domain/tests/integration/attribution-code/brought-in.spec.ts`, amended in the SAME commit as DL6 (Task 0.4 (d)) —
   they break on typecheck (`tsconfig` includes `tests/**`) and at runtime otherwise.
3. **Withheld columns.** `packages/domain/tests/member-attribution/withheld-columns.test.ts` stays green AND is extended in the same change:
   its `WITHHELD` list today names `nominee_name_ciphertext` / `answers_ciphertext`, which exist nowhere — add the real Tier-1 and step
   columns (`address_ciphertext`, `relationship`, `split_pct`, `disclosed_conditions_ciphertext`, `additional_context_ciphertext`,
   `condition_count`, `consent_payload`, `consent_artifact_ref`, `district`, `workplace_id`, `note_ciphertext`) and ban the nominee
   alias's name column by alias (e.g. `n\.name_ciphertext` — a bare `name_ciphertext` is used legitimately by `k.`). Keep the mutant
   leg's `SELECT l.attribution_id,` anchor. Its pinned file list (`['cursor.ts','index.ts','read.ts']`) is amended with a reason only if a
   new file is added. ⛔ `paid_at`. AND (v1.2's select-list guarantee, kept): a unit test pins each new builder's text to begin
   `EXISTS (SELECT 1 FROM <table> ` and, by a source count, the four step tables appear nowhere else in `read.ts`; every `name_ciphertext`
   in `read.ts` is `k.name_ciphertext` or the row field; planted-mutant legs for `relationship`, `disclosed_conditions_ciphertext` and
   `mn.name_ciphertext` turn it RED (an alias ban alone is bypassed by another alias). The money-word scan `packages/i18n/tests/field-worker-app-money-scan.test.ts` stays green (⛔ a key
   named `…payment…`).
4. **API + contracts (DL7).** `GET /api/v1/field-worker/me/members` returns the new strict line; `GET /api/v1/field-worker/me` counts lose
   `firstContribution` (mapped field by field). Contracts tests assert the exact key sets; **every negative leg starts from a VALID
   new-shape line and changes ONE thing**: `{...line, firstContribution: false}` refused; `{...line, identityChecked: true}` refused;
   `identity: 'verified'` refused; `feeDaysLeft` `31`, `-1`, `1.5` refused; the four step booleans accept `null` (a 13.3b-shaped body
   failing proves nothing). OpenAPI: edit the hand-written `registerPath` summaries / descriptions in
   `packages/contracts/scripts/emit-openapi.ts` (~:6455 "four counts", ~:6476 "three steps", ~:6481 "identity checked, the fee step,
   first contribution") FIRST, then `pnpm contracts:emit-openapi`; the yaml is committed and CI checks it byte for byte
   (`contracts:check-openapi-determinism`); a new inline enum renumbers later anchors — review the diff with anchors resolved. The audit
   lines of 13.3b are unchanged — the line's content is not in the audit payload (hash + locator use attribution ids and released names
   only).
5. **Mobile.** `people.tsx` renders the seven-step checklist in order 1–7 with ✓ / ○ (`CheckCircle` / `Circle` from
   `@tamagui/lucide-icons-2`, `$green11` / `$gray11` — as today). **The join line MOVES into the checklist as step 6** (✓ "Joined {date}" /
   ○ "Has not finished joining"; testID `field-worker-person-<i>-joined` kept) — ⛔ shown twice, ⛔ left at the top. The identity line per
   DL3; the countdown per DL4 / DL5; ⛔ first-contribution line. The erased nameless line renders identity, Submit, fee in that order.
   `personRowLabel` speaks the name (if sent), then every shown step's words in order — one labelled unit (13.3b F-TB1). Home
   (`index.tsx`) shows three counts. **The offline copy** `apps/mobile/lib/field-worker-people-snapshot.ts` `lineOf` copies the new line
   field by field (`termsAccepted` / `workplaceGiven` / `nomineesGiven` / `healthFormFilled` boolean|null; `identity` ∈ the five values;
   `feeDaysLeft` integer 0–30|null) and drops `identityChecked` / `firstContribution`; **the reader adjusts the countdown**:
   `feeDaysLeft − d`, where `d` = 0 when `todayInIst(now) === todayInIst(writtenAt)`, else 1 (`todayInIst` returns a `'YYYY-MM-DD'`
   string; the 24 h TTL and the negative-age guard bound `d`); below 0 ⇒ `null` (the line's EXISTING fee key, DL4) — beside the I11 name
   rule. Residual, recorded beside I11: a stamp past the server's IST midnight shows one day more until the phone's next midnight. Unit
   legs: same day; next day; a copy written on D+30 read on D+31. A copy saved by the 13.3b build reads as malformed and is cleared
   (accepted — the phone is not live). `apps/mobile/lib/field-worker-snapshot.ts` (`FieldWorkerHomeCounts`, `COUNT_KEYS`) loses the
   fourth count.
6. **Copy gates.** Keys (EN + HI, `packages/i18n/locales/{en,hi}/field_worker_app.json`), one whole key per value (the existing pattern):
   - add: `people.terms_yes` / `people.terms_not_yet`, `people.workplace_yes` / `people.workplace_not_yet`, `people.nominees_yes` /
     `people.nominees_not_yet`, `people.health_form_yes` / `people.health_form_not_yet`, `people.identity_waiting_for_check`, `people.identity_could_not_confirm` (`-580`),
     `people.identity_new_photos_needed`, `people.fee_not_paid_days_left`, `people.fee_not_paid_optional_days_left`,
     `people.fee_not_paid_one_day_left`, `people.fee_not_paid_optional_one_day_left`;
   - keep: `people.identity_yes`, `people.identity_not_yet`, `people.fee_not_paid`, `people.fee_not_paid_optional`, the join keys;
   - remove: `people.first_contribution_made`, `people.first_contribution_not_yet`, `home.counts_first_contribution`.
   A leg in `packages/i18n/tests/catalog-registration.test.ts` pins every new value by CODE POINT against this story's ruled words (the
   table, the Q3 / Q4 bullets, `-580`'s line, DL5's inflections; फ़ is U+092B U+093C, the dash U+2014; `{n}` single-brace — `resolver.ts`), and asserts
   the three removed keys are absent from BOTH catalogs (the parity gate only walks English keys). The `(optional)` Hindi is pinned as
   BigDev read it (Task 0.2, "Hindi is ok"). The microcopy gate scans COMMENTS too in `people.tsx`, `index.tsx` and `field-worker-people-snapshot.ts`
   (`microcopy.yaml`) — ⛔ "receipt" / "report" / "invoice" there, even when describing `receiptExistsSql`.
7. **Device pass (emulator, run without asking).** One worker, people in each state; screenshots; TalkBack leg non-blocking (`-568`).
   ⛔ committed seeder exists (`packages/domain/seed/dev/` holds only a README): seed through a throwaway launcher spec reusing the new
   live-DB seeders (13.3b's F26 pattern, removed afterwards). The D+29 / D+30 / D+31 people are made by back-dating
   `events_log.occurred_at` by SQL — ⛔ the emulator clock (the countdown runs on the DB clock). Include an offline next-IST-day leg for
   the countdown (AC5).
8. **Flag text (BigDev at validation 2026-12-11: "Text edit + re-pin").** The attested `field_worker_people_list` entry describes the old
   disclosure. Amend BY NAME, in one commit: `governance_boundary.yaml`'s rationale (three steps / four counts → the joining checklist of
   `-579` Q1 A, the identity line of Q3 A and `-580`, the fee's days left of Q4 A, ⛔ first contribution (`-578` Q2 C); three counts) and its `adr:`
   (+ `2026-12-10-578`, `2026-12-10-579`, `2026-12-11-580`); `packages/domain/src/feature-flags/registry.ts`'s description (≤ 512 characters — measure it)
   and its header comment ("four counts"); keep the sentence 'a global version is a governance violation' (pinned at
   `capability-bar.test.ts:414`). Re-pin BOTH hashes in `capability-bar.test.ts` (`EXPECTED_BAR_HASH`,
   `EXPECTED_FLAG_DEFAULTS_HASH`) with a dated `⚖ UPDATED by Story 13.3f` comment and the prior hash. A text change; the flag's behaviour
   and its attestation are unchanged.
9. **A removed person (DL8; `-581` C, DR + KB).** (a) Domain: a live-DB leg seeds a joined, unpaid person inside the 30 days under a TERMINATED
   overlay → `removed: true`, `feeDaysLeft: null`, `fee: not_paid_optional`, identity as the rule says; the same person with a later
   REINSTATE action → `removed: false` and the countdown again; an ERASED person under a terminated overlay → `removed: false`, countdown as for any
   erased line; a SUSPENDED person → `removed: false`; the identity word of a removed person is unchanged (`not_yet`). The exact key set gains
   `removed`. (b) Contracts / API: the eleven-field strict line; the lockstep test's domain-key list gains `removed`. (c) Mobile: the line renders
   only when `removed`, EN and HI, at the end of the row, no icon; the row label ends with it; the countdown absent for that row; a
   non-removed row is byte-for-byte as before; the saved copy round-trips `removed`; a copy without it is cleared. (d) Copy: `people.removed` EN
   *"Membership: no longer a member"*, HI *"सदस्यता: अब सदस्य नहीं हैं"* pinned by CODE POINT (BigDev read it: *"yes, hindi is fine"*); the microcopy gate
   passes. (e) Flag text: the attested `field_worker_people_list` rationale, `adr:` (+ `2026-12-11-581`) and registry description (≤ 512 characters)
   state the removed-person line; both capability-bar hashes re-pinned again, a second dated `⚖` comment with the prior hashes (Task 6.0 —
   BigDev confirms: the AC8 "Text edit + re-pin" class). (f) Mutants: dropping `removed` from the countdown rule → (a) RED; reading
   `suspend` as removed → (a) RED; marking the erased line → (a) RED; the row line shown for `removed: false` → (c) RED.

## Tasks

- [x] **0 — governance and checks**
  - [x] 0.1 (2026-12-11, at validation) `-578` / `-579` brought to this branch by REBASE onto `origin/main` `34f18d46` (⛔ a cherry-pick):
    `c6181a0e` (`-578`), `ca80707e` (`-579`), `a39a002b` (correction line) — ancestors of HEAD (`git merge-base --is-ancestor`); the
    branch's diff vs `origin/main` touches only its three records files, so every `.decision-log.md` entry is byte-identical to `main`'s.
    One conflict, the newest-first ledger in `sprint-status.yaml` (branch line on top, then main's 31); per-file sorted `-U0` changed
    lines identical before and after; YAML parses (340 rows). Backup `backup/13-3f-pre-rebase-2026-12-11`. ⛔ decision newer than `-579`
    on any ref at the rebase. Re-run `git fetch origin` and the decision / migration floors at dev start.
  - [x] 0.2 BigDev confirms DL1–DL7 as written at v1.3 (incl. DL3's order, the death-report uniformity, DL5's "0 days left") and READS the
    composed `(optional)` Hindi (Q4 bullet; DL5's `(optional)` singular). Amend the story to the recorded answers. Row → in-progress.
    **DONE 2026-12-11 (one dialog), BigDev's answers verbatim:** DL1–DL7 "Confirm as written" (DL3's seven-step order shown to BigDev in
    plain words); the death report "Never changes" (DL3's uniformity, its cost told at Task 0.5); the edge words "'1 day left' / '0 days
    left'" (DL5 as written — ⛔ "last day"); the composed Hindi "Hindi is ok" (`(वैकल्पिक) — {n} दिन बाकी` and `— 1 दिन बाकी`). No DL
    changed, so ⛔ amendment needed. The row stays `ready-for-dev` until `bmad-dev-story` starts (the 3.18 precedent, `cb8274b1`).
  - [x] 0.3 Re-read 3.13's `identityValidationIneligibility`, the staff queue's predicate (`listIdentityCheckQueuePage`) and 3.16a's rule at
    the dev-start tip; if DL3's order no longer states `waiting_for_check` from them without a new rule, STOP.
  - [x] 0.4 **Lockstep legs — this story lands SECOND against 13.4 and 3.18** (both LANDED; `joining-next-step.ts`'s header says 13.3f pins
    to it):
    - (a) **fragment ⇔ accessor** (live DB, same fixtures, including a revoked `tc`, another consent type and another Pariwar's rows):
      terms ⇔ `consentExists(db, p, m, 'tc_acceptance')` called WITHOUT `validAt` (DB `now()`, like the SQL); workplace ⇔
      `getMemberPostingLatest` ≠ null; nominees ⇔ `getMemberNominees().length > 0`; health ⇔ `getLatestMedicalDisclosure` ≠ null.
    - (b) **3.18** — over 3.18's not-joined walk + edge fixtures (`joining-next-step.spec.ts`), each given a `member_attribution` row and a
      cached `members.state` matching its stream (⚠ 3.18's `seedFixture` writes `pending-kyc` for every stream and a code row only when
      `code: true`): `termsAccepted` ⇔ `tc` ∉ the gate's `outstanding`; the same for `nominees` and `medical`; `workplaceGiven` ⇔ posting ≠
      null; `nextStep === 'payment'` ⇒ terms ∧ workplace ∧ nominees ∧ health; over every fixture that has a line on the page:
      `getJoiningNextStep === null` ⇔ (`joinedOn !== null` ∨ state ∈ {`withdrawn`, `anonymized`}) — 3.18's own lockstep form
      (`joining-next-step.spec.ts` ~:226; its `withdrawn` fixture joined AND is terminal); the `anonymized-before-submit` fixture has no
      line (I1) and is asserted absent. The step legs are 3.18 AC1's NARROWED form (⇐ holds only for `payment` — `workplace` precedes `nominees`). ⛔
      identity (DL1).
    - (c) **13.4's window** — for joined lines with no receipt, 13.4's `standing <> 'can_no_longer_meet'` ⇔ this story's `feeDaysLeft !==
      null`, at D+29 / D+30 / D+31 (`istEarly` / `istLate` instants; the code allocated before capture — 13.4 I2 — or the line drops
      into `codeNotMatched`).
    - (d) **13.4's I6 repair** (`brought-in.spec.ts`, the two `AC6 / I6 — LOCKSTEP` `it`s): `pick13_3b` and the `home` literal lose
      `firstContribution`; the 13.3b-family fields `countAttributedForCode` still returns (`usedCode`, `identityChecked`, `feePaid`) stay
      pinned field by field; `BroughtInCounts.firstContribution` / `joinedFirstContribution` are re-pinned to a direct `count(*) FILTER
      (WHERE ${contributionExistsSql('l', '$1')})` over the same lines. ⛔ drop the leg; ⛔ re-add the field to the worker's counts; ⛔
      change `brought-in.ts` beyond DL4's import + re-export. (`countAttributedForCode` is 13.3b's, in `member-attribution/read.ts`; 13.4's src
      never calls it.)
    - (e) **identity enum** domain ⇔ contracts (DL7).
  - [x] 0.5 **Panel note — to WRITE (not yet written); ⛔ sent until BigDev sends it** (from `trustee-panel-routing-note-TEMPLATE.md`; apply its §0 gate
    first): **PQ1** the identity word for a `not_confirmed`-for-another-reason person (§0; options with an honest cost each — `not_yet`
    (built; shows least, but the ruled gloss is "the person has not done it") / `waiting_for_check` (says the case is open; the Trust has
    already said no) / a fifth word (a new word)). **Told:** the erased line uses Q3's identity words and Q4's countdown (BigDev under
    `-579` item 1; erasure ends the check, so in practice it shows "yes" or "not yet"); DL5's singular "Fee: not paid — 1 day left" and
    the ruled template at 0 ("0 days left"), ⛔ a new word; DL3's death-report uniformity, with its cost. Non-blocking
    — the build proceeds on `not_yet`.
    **WRITTEN 2026-12-11, ⛔ SENT:** `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-11-13-3f-identity-not-confirmed.md`
    — one question (A "not yet" as built / B "waiting for the Trust's check" / C a fourth line "Identity checked: the Trust could not confirm
    it yet", ⛔ the reason — our reading C; the decisive fact: the person stays on the Trust's check list and their own app asks them to
    show an original photo ID to staff), told T1 the erased line, T2 the edge words, T3 the death report with its cost, T4 the composed
    optional-fee Hindi. E4 run at writing: every command returned results. BigDev READ option C's Hindi
    (*"पहचान की जाँच: ट्रस्ट अभी पुष्टि नहीं कर सका"*) 2026-12-11: "Hindi is fine". **SENT 2026-12-11** (BigDev: "sent"; channel, time and the identity of the sent text
    ⛔ recorded; E4 ⛔ run before the send, re-run at recording on `24af16c4`: all results). ⏳ Awaiting the ruling (next decision id ≥ `-580`).
  - [x] 0.6 Roster Row 64: a dated line recording `-579` (its consequence (c)) — leg (a) as ruled; leg (b) unchanged as a leg but its
    subject now includes the checklist facts (`-579` T4: counsel's question covers the checklist; the private corpus is ⛔ pasted here).
    It records a ruling, so it is written at Task 0, ⛔ at Task 5.
- [x] **1 — domain** (AC1–AC3): new builders + `FEE_WINDOW_DAYS` move; DL3's facts statement and order; `AttributedLine` / `AttributedCounts`;
  the lockstep legs of Task 0.4 (a)–(d).
- [x] **2 — contracts + API + OpenAPI + flag text** (AC4, AC8; Task 0.4 (e)).
- [x] **3 — mobile** (AC5, AC6).
- [x] **4 — device pass** (AC7).
- [x] **5 — records:** (the TELL is carried as `deferred-work.md` 13.3f-KD1 — OWED until a field-worker note goes out; the other four written) the next field-worker Panel note TELLS `-580`'s closed-photos-route reading (BigDev, "Same C line, told") — ⛔
  a question; roster Row 64 line for the BUILD (the list's content changed; its go-live legs unchanged); deferred-work (13.3b-CR-O2
  closed if the erased fixture drives a real `anonymizeMember`); epics dated line; 13.3b story pointer.


- [x] **6 — a removed person (`-581` C; reopened v1.13; AC9, DL8)** (BUILT 2026-12-11; ⛔ reviewed; device pass RUN 2026-12-11 — v1.14; TalkBack not run, non-blocking `-568`)
  - [x] 6.0 BigDev confirmed DL8's four readings as written (2026-12-11, "Confirm all four": reinstatement ends the line; the erased line is
    unmarked and keeps its countdown; suspended / withdrawn / deceased are not removed; the plain fee wording; the line at the END of the row, no
    icon). ⚠ The SECOND flag-text edit + re-pin was ⛔ separately asked: it is the same class as AC8's ("Text edit + re-pin", at validation) and
    was made on that footing — BigDev's confirmation of it was OWED at review and is now GIVEN (2026-12-11, after round 4: *"close the remaining open item"* — the session's reading: confirmed as written; recorded in the dated `⚖` comments). ⛔ If BigDev meant otherwise, the edit reverts by restoring the prior text and the prior hashes (both are kept in those comments).
  - [x] 6.1 domain: `removed` + the `feeDaysLeft` rule; `readAttributedIdentitySteps` returns `{ identity, removed }` (one statement, as before);
    `read.spec.ts` — the eleven-field key set; five new rows (removed unpaid / terminated-then-restored / suspended / paid-and-removed /
    erased-from-terminated); the two old TERMINATED rows now `removed: true`; `seedPerson` gains `suspended` and `restoredAfter`.
  - [x] 6.2 contracts (`removed: z.boolean()`, eleven fields) + API (mapped by hand) + OpenAPI (regenerated: +7 / −1, ⛔ anchor renumbering) + the
    lockstep list + the flag text (rationale, `adr:` + `2026-12-11-581`, description 509 ≤ 512) and BOTH hashes re-pinned (a second dated `⚖`
    comment each, prior hashes kept). API: a live leg (a removed person over the wire; no reason, who or when anywhere in the body).
  - [x] 6.3 mobile: the row line (`people.removed`, no icon, at the END), the row label, `lineOf` requires `removed` (a pre-DL8 copy is cleared);
    i18n EN + HI, the Hindi pinned by code point; the microcopy gate passes.
  - [x] 6.4 mutants (each restored, `cmp` clean): the countdown ignoring `removed` → RED; `suspended` read as removed → RED; the erased line
    marked → RED; the row line shown for `removed: false` → RED (4 mobile legs); the label omitting the line → RED. Suites: domain live
    `read.spec.ts` 17/17, `brought-in.spec` + `joining-next-step.spec` 35/35, domain feature-flags + member-attribution units 160/160; contracts
    110 files / 2,009; i18n 138; api-client 4; API lockstep 4 and the live `field-worker-people.spec.ts` 19/19 (story container `:5486`);
    mobile 170 files / 3,524 — all PASS; eslint clean and `tsc --noEmit` clean in domain, contracts, api-client, API, mobile.
    **Device pass RUN afterwards (v1.14):** Pixel_9, Hindi and English once, a fork on the story container `:5486` (⛔ `:5432`), its own API and Metro from
    this worktree, the 2026-12-08 dev client (no Gradle build; the served bundle carried `people.removed`, the `-removed` testID and the `typeof r.removed`
    guard), a worker signed in through the real OTP. **Seen (Hindi):** the removed person — `पहचान की जाँच: अभी नहीं`, `सदस्यता शुल्क: भुगतान नहीं हुआ
    (वैकल्पिक)` WITHOUT days, then the last line `सदस्यता: अब सदस्य नहीं हैं`, no icon; a not-removed person beside — `…(वैकल्पिक) — 25 दिन बाकी`, no
    removed line; a terminated-then-restored person and a suspended person — no removed line, `25 दिन बाकी`; an erased person under a terminated overlay
    — nameless, three lines (identity, Submit, fee with `25 दिन बाकी`), never marked; the API stopped and the app relaunched — the saved copy
    still showed the removed line and the countdown. English once: "Membership: no longer a member", "Fee: not paid (optional)" (no days),
    "Identity checked: not yet". A `uiautomator` dump (TalkBack off): the removed row's `content-desc` ends with the removed line; the `-removed` node is a
    childless `TextView` (no icon child). Screenshots / dump (scratchpad, may be cleared): `/private/tmp/claude-501/-Users-dev-Developer-projects-TWT/87ee4426-c5fa-4c8a-9437-7fe2ef9419e7/scratchpad/devpass/04-people-1.png` (removed + not removed),
    `05-people-2.png`, `06-people-3.png` (restored, suspended, erased), `09-offline-people.png`, `13-people-en.png`, `ui-removed.xml`. A harness detail, not a
    defect: the seed hashes the worker login with the TEST pepper, so the first sign-in landed in the member signup wizard until the API was started with
    `ARGON2_PEPPER` set on the command line. **NOT RUN: TalkBack (non-blocking, `-568`).** Cleanup confirmed by the fork: API, Metro and the emulator stopped,
    `adb reverse` cleared, the launcher spec and the copied `.env` files and prebuilt `android/` removed, no rows left in the pass's Pariwar (one
    chained audit line for the list reads is append-only and stays), the tree clean at `e78d1c77`.
  - [x] 6.5 records: this story (v1.13), ledger, `deferred-work.md` CR2-D3, roster Row 64, the epics line.
### Review Findings

Code review 2026-12-11 — full review of `0776ddce1834726cb105c1edefd03350c01bd610..ade645a7`
(44 files, +2,314 / −631), Blind Hunter + Edge Case Hunter + Acceptance Auditor; all three layers completed.
0 decision-needed, 3 patch, 0 defer, 0 dismissed; duplicate countdown findings merged. BigDev chose **1 — apply every patch**;
all three are addressed below (2026-12-11), committed at BigDev's "commit" on the story branch; not landed.

- [x] [Review][Patch] **13.3f-CR-P1 (MEDIUM) — Loaded fee countdowns do not age across IST midnight.**
  [`apps/mobile/app/(field-worker)/field-worker/people.tsx:73`] `feeWords` renders the original `line.feeDaysLeft`; the midnight and
  foreground listeners only re-render, and retained query pages bypass the snapshot reader's countdown adjustment (`:217`, `:223`).
  Shared query defaults disable focus/reconnect refetching. A successfully fetched list left mounted, or resumed after midnight,
  still says "1 day left" instead of "0 days left", and keeps "0 days left" after the window ends. Violates Q4 / DL4's days-left
  meaning. Retain a fetch-day stamp per page and age displayed countdowns at render (including foreground return and unavailable
  connectivity); preserve the server answer, pagination and existing offline-copy rules. Add regressions for 1 → 0 and 0 → plain
  words. Two throwaway React render repros using the existing harness both FAILED with precisely these stale strings; removed
  after verification. This is display only: no member gate or worker earning calculation changes.
  **Fixed:** each successful query page now keeps its own arrival stamp, and its rendered countdown subtracts elapsed IST calendar
  days (including several days asleep; a backwards clock never increases the server answer). The cache retains the original values;
  page 1's saved copy uses that same arrival stamp. Three permanent render regressions were RED before the patch and GREEN after:
  English/Hindi midnight 1 → 0 and 0 → plain words (including row labels), plus separate page-fetch days / offline next-page failure /
  several-day foreground return / unchanged original answers and snapshot. On Pixel_9 the same mounted list returned from the
  background at next-day 00:05 IST: D+29's 1 → 0, D+30's 0 → plain words, in text and row labels, with no refetch or sign-in.
- [x] [Review][Patch] **13.3f-CR-P2 (MEDIUM) — AC7's device pass omits the closed photos-route cohort.**
  [`_bmad-output/implementation-artifacts/13-3f-field-worker-joining-checklist.md:244`] AC7 requires people in each state; the Dev
  Agent Record explicitly says the closed-route word was not exercised because no cutover version was seeded (original `:391`;
  also `deferred-work.md` 13.3f-KD3). Seed that cohort through the actual `kyc_manual_fallback` seam, verify the checklist's
  `could_not_confirm` line on the device, and record evidence. Until then, Task 4 / AC7 must be recorded as partially verified.
  Domain/unit coverage exists and passes; no resulting runtime defect is established. TalkBack remains explicitly non-blocking.
  **Verified on device:** Pixel_9, installed debug client and Metro from this patched worktree, Hindi, 2026-12-11. A throwaway launcher
  reused the live API spec's seeders on `:5486`, seeded a Pariwar-scoped `kyc_manual_fallback` CANARY matching `member_state = lock-in`,
  and two unreadable-photo people: `lock-in` → `could_not_confirm`, `pending-valid` → `new_photos_needed`. The real API asserted both
  values; the worker signed in through the real OTP routes, and the screen showed both ruled lines with ○, with the same words in
  each row's accessibility label. No reason was disclosed. This completes the omitted AC7 leg; KD3's English-on-device and TalkBack
  limitations remain. Screenshot: `/private/tmp/twt-13-3f-review-closed-route.png`; hierarchy: `/private/tmp/twt-13-3f-review-ui.xml`.
  The P1 next-day check has its own screenshot/hierarchy (`twt-13-3f-review-next-day.png` / `.xml` in `/private/tmp`). Automatic time
  was restored to its original `1`; the launcher cleaned up its fixtures, its temporary spec was removed, and the test API, Metro
  and emulator started by this review were stopped.
- [x] [Review][Patch] **13.3f-CR-P3 (LOW) — Correct AC1's two expectations left behind by the DL3 amendment.**
  [`_bmad-output/implementation-artifacts/13-3f-field-worker-joining-checklist.md:185`] For the unreadable-photos fixture, no resolver
  must yield `could_not_confirm` (closed route), and the described `deathReported: true` mutant yields `waiting_for_check`, not
  `not_yet` in either case. Code and tests correctly implement DL3; correct the AC text and discharge 13.3f-KD2 with a dated note.
  No code change or Panel decision is needed.
  **Fixed:** AC1 now says `could_not_confirm` for no resolver and `waiting_for_check` for the described mutant; KD2 discharged by a
  dated note (its original wording retained).

Verification in this review: **334 existing targeted tests PASS** — domain member-attribution / capability bar 89; mobile people
render / people snapshot / home snapshot / screens render 134; contracts self 37; API enum-lockstep / people-counts 22; live DB
domain attribution read / officers' brought-in / joining-next-step 52 (story container `:5486`, after the sandbox denied the first
connection attempt, re-run with approval). The two added countdown repros FAIL as described above. Full `ci:local`, a new device
pass and TalkBack were not run in this review; the build's earlier full-gate reds remain as recorded, not superseded by these
targeted passes.

Touched load-bearing families: **1 covered-by-test** (`attributedIdentityStep` precedence/state table); **3 covered-by-test and
construction** (cross-Pariwar/actor refusals, explicit tenant predicates); **6 REAL GAP P1** for retained query pages, with the
remaining explicit field picks / DL2 / withheld-column mutants / offline-copy aging covered by tests; **7 covered-by-test** (I9
page/count lockstep and both officers' I6 legs); **10 REAL GAP P2**, with KD1's owed TELL and the other limitations honestly retained;
**13 covered-by-test and construction** (bilingual row-label/erased-row/state-announcement legs; explicit accessible row using the
same ordered words). Untouched families skipped. No Panel-routing note is needed: these are engineering/verification corrections.

**Patch validation:** all **3,519 mobile tests in 170 files PASS** (including the three new regressions); mobile typecheck and
changed-file ESLint PASS; microcopy gate PASS (its first invocation was blocked by the sandbox's IPC restriction, then passed with
approval). The one temporary live API launcher test and its cleanup PASS. The domain/contracts/API suites above were not repeated
after these mobile-only code changes. Full `ci:local` was not re-run; its build-time reds remain disclosed above. Families 6 and 10's
review gaps are now **covered-by-test / verified-on-device**, respectively; no open review finding remains. KD1's future Panel TELL,
the remaining device limitations and 13.3b-CR-O2 remain open. Story/sprint status stays `review` until landing, following the repository's
recorded closure convention (e.g. sprint-status's 12.6 and 11b.1 corrections of premature review-time `done`); no landing is claimed.

### Review Findings — round 2 (2026-12-11)

Second full review of `0776ddce1834726cb105c1edefd03350c01bd610..7d8a9046` (code + tests, 36 files, +1,748 / −224; `openapi/v1.yaml`
read with anchors resolved — the renumbering is cosmetic), Blind Hunter + Edge Case Hunter + Acceptance Auditor (with the AI-6-5
checklist); all three layers completed. **0 decision-needed, 4 patch, 3 defer, 12 dismissed.** Round 1's three patches are
not re-raised. BigDev chose **1 — apply every patch**; all four are addressed below (2026-12-11), uncommitted at the time of writing. The Auditor found **no AC violation** and the ratified EN/HI wording (`-579`, `-580`, the composed optional-fee
Hindi) matches the shipped catalogs byte for byte. No Panel note is needed: every item is an engineering/test call, except
CR2-D3, which is carried as an addition to the owed TELL (KD1), not as a question.

- [x] [Review][Patch] **13.3f-CR2-P1 (MEDIUM) — The closed photos-route word is not pinned through the real API seam.**
  [`apps/api/tests/integration/field-worker-people.spec.ts:119-121,~300-328`; `apps/api/src/modules/field-worker-self/people.ts:115-121`]
  `resolveRouteClosed` inverts the seam (`!(await isManualFallbackEnabled(...))`) — the seam's own header calls the inversion "the
  whole point". The committed API leg runs only the OPEN route (no `kyc_manual_fallback` version seeded), so a mutant
  `resolveRouteClosed: async () => false` (or a dropped `!`) survives every committed test; the only closed-route evidence through the
  API is round 1's throwaway device launcher (CR-P2), which is not committed. The OPEN leg also depends silently on
  `KYC_MANUAL_FALLBACK_ENABLED` defaulting on. Add a leg seeding a Pariwar-scoped `kyc_manual_fallback` CANARY matching
  `member_state = lock-in` (the spec already seeds `feature_flag_versions` for `field_worker_people_list` — copy that shape): the
  unreadable-photos person at `lock-in` → `could_not_confirm`, at `pending-valid` → `new_photos_needed`; pin the config default
  explicitly for the OPEN leg. Prove each RED by mutating the inversion. No runtime defect established. (blind + auditor)
  **Fixed:** `freshPariwar({ route })` seeds a persisted `kyc_manual_fallback` version — `open` = an `off` version (a persisted version, ⛔ the
  config default, decides), `closed` = a `canary` version whose one clause is `member_state eq lock-in`. The AC4 leg now runs `route: 'open'`;
  the new leg `13.3f CR2-P1` reads an unreadable-photos person at `lock-in` → `could_not_confirm` and one at `pending-valid` (same Pariwar,
  outside the clause) → `new_photos_needed`, and asserts the reason string is nowhere in the body. Mutants on `people.ts` (each restored,
  `cmp` clean): dropped `!` → AC4 + CR2-P1 RED; resolver always open → CR2-P1 RED; resolver always closed → AC4 + CR2-P1 RED. 18/18 GREEN
  on the story container `:5486` (⛔ the shell's `DATABASE_URL` is `:5432`; overridden on the command line).
- [x] [Review][Patch] **13.3f-CR2-P2 (LOW) — The `LEAST(30, …)` cap of the countdown has no live-DB leg.**
  [`packages/domain/tests/member-attribution/sql-builders.test.ts`; `packages/domain/src/member-attribution/read.ts` `feeDaysLeftSql`]
  Only the SQL text is pinned; every live fixture lands n ≤ 30 through the plain subtraction, so a mutant that drops `LEAST` survives,
  and the case it guards (a joining event stamped past the DB's IST day ⇒ 31 ⇒ the strict response's 500) is untested. Seed one
  line whose `joined_on` is ahead of the DB's IST day and assert `feeDaysLeft === 30` (never 31). (auditor)
  **Fixed:** a new row in `read.spec.ts`'s AC1 table — "unpaid, the Submit stamped a day AHEAD of the DB day" (`istEarly(today + 1)`) →
  `feeDaysLeft: 30`. Mutant: `LEAST` dropped from `feeDaysLeftSql` → the AC1 leg RED (restored, `cmp` clean). Spec 17/17 GREEN on `:5486`.
- [x] [Review][Patch] **13.3f-CR2-P3 (LOW) — The Terms lockstep fixtures omit the time bounds.**
  [`packages/domain/tests/integration/member-attribution/read.spec.ts`, the Task 0.4 (a) lockstep leg]
  Fixtures cover valid, revoked-in-the-past, another consent type and another Pariwar, but not a future `granted_at` or a future
  `revoked_at` (`granted ≤ now < revoked`). Add both, compared accessor ⇔ SQL. (auditor)
  **Fixed:** `Person.tc` gains `granted_in_future` (granted a day ahead of the DB clock; no revocation) and `revoked_in_future` (granted
  in the past, revoked a day ahead); both are fixtures of the lockstep leg, and its control becomes `terms: 3` (valid, revoked-later,
  the combined person). Mutants on `termsAcceptedSql` (each restored, `cmp` clean): the `granted_at <= now()` bound dropped → RED; the
  `now() < revoked_at` bound reduced to `revoked_at IS NULL` → RED. (The finding named the unit file; the leg lives in the domain spec.)
- [x] [Review][Patch] **13.3f-CR2-P4 (LOW) — Three stale comments.**
  [`packages/api-client/src/index.ts:1291`] "the four counts" (three since 13.3f; Dev Notes list it, File List omits it);
  [`apps/mobile/app/(field-worker)/field-worker/index.tsx:11`] "the FOUR COUNTS"; [`packages/domain/tests/integration/member-attribution/read.spec.ts:~692`]
  "AC1's text says → not_yet here" — AC1 was corrected by CR-P3 and now agrees with the code. Text only. (auditor + triage grep)
  **Fixed:** the three comments now say three counts (four until 13.3f) and that AC1 agrees with the code. Comment edits only.
- [x] [Review][Defer] **13.3f-CR2-D1 — The flag lookup runs in the worker's scope transaction with no SAVEPOINT, and its `onAccess` observer is not wired.**
  [`apps/api/src/modules/field-worker-self/people.ts:115-121`] — deferred, pre-existing: the SAME call shape is the established seam use at
  `member-home/handlers.ts:156` (3.13a's notice), which also passes only `onError`. A database error inside the flag read would leave the
  transaction aborted (25P02) despite the seam's catch; here the effect is a 500 on the people page (the app falls back to its saved copy),
  nothing is written. Fix belongs to the seam (a SAVEPOINT inside `isManualFallbackEnabled`), for all call sites at once.
- [x] [Review][Defer] **13.3f-CR2-D2 — The page's arrival stamp is taken AFTER the response, so a request straddling IST midnight shows one day more.**
  [`apps/mobile/app/(field-worker)/field-worker/people.tsx:185`] — deferred, pre-existing design: 13.3b's I11 stamp (names ride it too) and
  the "arrival-day residual" already recorded beside I11; CR-P1 extended it to the countdown. Taking the stamp before the request is sent
  errs the safe way (fewer days, never more) but moves I11's recorded design; do it for names and countdown together.
- [x] [Review][Defer] **13.3f-CR2-D3 — The countdown (DL4) is state-blind, and the identity word changes for a TERMINATED person; neither was TOLD.**
  [`packages/domain/src/member-attribution/read.ts` `feeDaysLeft`; `identity-step.ts` steps 5–7] — deferred: DL1–DL7 were confirmed as written
  (Task 0.2) and `-580`'s own given fact reads "not terminated". Cost, unadvised: a worker may see "not paid — N days left" for a
  terminated/withdrawn person, and "waiting for the Trust's check" turning into "not yet" after a termination (death is made uniform and
  TOLD at T3; termination is not). Carry it to the next field-worker Panel note beside KD1 as a TELL; no code change unless BigDev wants the
  countdown hidden for removed people (a DL4 change).
  **RECLASSIFIED 2026-12-11:** on re-running the Panel gate this is a QUESTION, ⛔ a TELL (hiding or showing a word changes what the worker can
  learn about a removed person). Written as PQ1 (options A as built / B / C; our reading C — BigDev 2026-12-11, the wording "Membership: no longer a member") in `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-11-13-3f-removed-person-and-closed-route.md` — WRITTEN, ⛔ SENT. KD1 rides in the same
  note as T1. No code change either way unless the Panel rules B or C.
  **RULED 2026-12-11 — [Decision 2026-12-11-581](../../.decision-log.md#decision-2026-12-11-581) (option C, DR + KB):** the line *"Membership: no longer a member"* and no days-left for a removed person. ⛔ BUILT:
  this story's code does not do it (A as built). It needs a ROW — see the Change Log's v1.12. KD1 (T1) is CLOSED as told, silence ⛔ approval.

Dismissed (12, not written as items): a rejected resolver promise cached for the page (the seam catches everything; a throw ⇒ 500 is the
read convention); `documents_unreadable` + a resend answer other than `route_closed`/`awaiting_review` reading `waiting_for_check`
(DL3 step 5 as written; reaching it needs a staff-checkable strength change after an unreadable-photos decision — not shown reachable);
`not_paid` with a paid-event joining row but no receipt (receipt and event share a tx — not constructible); a missing/invalid
`fetchedAt` giving NaN (only this screen's `queryFn` writes the key, and it is not in the persisted dehydrate set); `fetchedAt` defeating
structural sharing / refreshing the snapshot (a refetch IS fresh data); the `/me` + people wire change versus installed clients (the
people list is default-off per Pariwar and the worker app is not live; recorded in the story); the governance bar re-pin (BigDev:
"Text edit + re-pin"; ordering `-580` → build verified); loose assertions (`asked ≤ 4`, table-name counts, hand-typed key lists — each
named mutant checked by reading and killed elsewhere); after-Submit ✓ for terms/nominees/health (DL2, both emitters call
`evaluateLockInGate`); Task 5 `[x]` with KD1 OWED (the task line itself says so — honest closure); the raw `client.query` variance
(disclosed in the Completion Notes; every predicate names `pariwar_id`); the extra exported `FIELD_WORKER_SELF_FEE_WINDOW_DAYS`
(disclosed, lockstep-tested).

Load-bearing families touched (Auditor, spot-checked): **2** covered-by-construction (`LEAST`; leg owed = CR2-P2); **3** covered-by-test +
construction (explicit `pariwar_id` on every new statement; cross-Pariwar legs); **6** covered-by-test (exact key sets, hand-mapped wire,
withheld-column mutants); **7** covered-by-test (I9 count lockstep); **10** honest (KD1/KD3/13.3b-CR-O2 disclosed; CR2-D3 added);
**11** covered-by-construction (no member predicate; display only); **12** covered-by-construction (read-only); **13** covered-by-test +
construction. Families 1, 4, 5, 8, 9 untouched. Nothing was run by the three review layers. **Patch validation (after the four patches):** `read.spec.ts` 17/17 and
`field-worker-people.spec.ts` 18/18 GREEN live on the story container `:5486`; eslint clean on the four touched code files; the six mutants
above each went RED and were restored byte for byte. Not run: the rest of the domain/API/mobile suites, `ci:local`, a device pass,
TalkBack. The patches touch tests and comments only — no production line changed. Status stays `review` until the fast-forward
(the repository's closure convention, as after round 1); no landing is claimed.

### Review Findings — round 3 (2026-12-11), a FOCUSED re-review of round 2's patches

Re-review of `git diff HEAD` (4 files, +66 / −11: the two spec files and two comments) plus the round 2 records, BigDev chose **1 — focused**;
Blind Hunter + Edge Case Hunter + Acceptance Auditor, all three completed. The full 3,314-line diff was NOT re-read; round 2's defers
(CR2-D1..D3) and dismissals stand — nothing in the patches changed their basis. **0 decision-needed, 4 patch, 0 defer, 2 dismissed.**
The Auditor confirmed each of CR2-P1..P4 does what its Fixed note says (the persisted `off` version decides through the seam's
`override` source, not the config default; the `canary` clause matches only `lock-in`; `terms: 3`; no production line changed).

- [x] [Review][Patch] **13.3f-CR3-P1 (LOW) — A fourth stale "four counts" comment: CR2-P4's sweep missed it.**
  [`packages/domain/src/index.ts:376`] "the worker's people page and the four counts on their home" — three since 13.3f. (CR2-P4's
  grep output was cut at 20 lines; the one it listed first was not the only one.) The `0233` migration's "four counts" is the
  13.3b-era record of what that migration was written for — left as written. (blind)
- [x] [Review][Patch] **13.3f-CR3-P2 (LOW) — The mobile home comment is now ambiguous.**
  [`apps/mobile/app/(field-worker)/field-worker/index.tsx:11-13`] Line 11 says "the THREE COUNTS … the line … and 'See the people'";
  line 13 says "none of the three" — which since CR2-P4 reads as the three counts, ⛔ not counts + the line + the entry. Say "none of
  those" / "none of that". Text only. (blind)
- [x] [Review][Patch] **13.3f-CR3-P3 (LOW) — The terms fixtures' comment overstates their coverage.**
  [`packages/domain/tests/integration/member-attribution/read.spec.ts:143`] "a day either side of the DB clock": both new fixtures sit a
  day AHEAD (`granted_in_future`, `revoked_in_future`); the past side is the older fixed-date `revoked` fixture. The two bounds ARE
  covered — only the wording is off. Reword; no new fixture. (blind)
- [x] [Review][Patch] **13.3f-CR3-P4 (LOW) — Records: the File List and the validation count.**
  [`_bmad-output/implementation-artifacts/13-3f-field-worker-joining-checklist.md` File List, "Patch validation"] The File List omits
  `packages/api-client/src/index.ts` (CR2-P4 edited it; its own finding text says the List omits it) and will omit
  `packages/domain/src/index.ts` after CR3-P1; "eslint clean on the six touched files" counts two markdown records — four were code.
  Add the files; say "four code files". (auditor)
- **Fixed (CR3-P1..P4, BigDev: "1 — apply every patch"):** `packages/domain/src/index.ts:376` now says "the counts on their home — four,
  three since 13.3f"; the mobile home comment's line 13 says "none of those"; the terms-fixture comment says both fixtures sit a day AHEAD
  of the DB clock and that the past side of each bound is the fixed-date `revoked` fixture; the File List gains
  `packages/api-client/src/index.ts` and `packages/domain/src/index.ts`, and the round 2 validation paragraph now says "four touched
  code files". Comments and records only — no code line, no test logic. A repo-wide grep for "four counts" now returns only the `0233`
  migration's 13.3b-era comment (left as written). eslint re-run on the three changed code files: clean.

Dismissed (2, not written as items): the seeded `kyc_manual_fallback` version's `effective_from = now() - interval '1 minute'` failing
only if the Postgres clock leads Node by > 60 s — the same margin the existing `field_worker_people_list` seed uses, which would fail
FIRST (a 404 on every leg), so the skew cannot hide behind this seed; and the `outside` fixture's joining event saying `to_state:
lock-in` while `members.state` is `pending-valid` — the page reader reads the cached state (what the test pins), and a switch to a replay
would FAIL it loudly, ⛔ never pass it vacuously.

Nothing was run by the three review layers; CR2's mutant and live-DB results are the story's own, not re-run here. Status stays `review`.

### Review Findings — round 4 (2026-12-11), a FOCUSED review of the v1.13 build (`-581` C: the removed-person line)

Review of `git diff 54a818e8..HEAD` (21 files, +189 / −29; `openapi/v1.yaml` +7 / −1) plus the `-581` records and the v1.14 device-pass
claims; BigDev chose **1 — re-run code review**; Blind Hunter + Edge Case Hunter + Acceptance Auditor, all three completed. The Auditor
RECOMPUTED both capability-bar hashes (equal to the pins), re-measured the flag description (509 ≤ 512), compared the Hindi by script with
the decision log (byte-identical) and found **no AC violation, no unbuilt "not covered" item, no high or medium finding**. Round 1–3's items
and CR2-D1..D3 are not re-raised. **0 decision-needed, 7 patch, 1 defer, 4 dismissed** (all LOW; text, tests and records only).

- [x] [Review][Patch] **13.3f-CR4-P1 (LOW) — Two comments now say the opposite of the code, and the tests they sit in do not assert it.**
  [`apps/api/tests/integration/field-worker-people.spec.ts:701`; `packages/domain/tests/integration/member-attribution/read.spec.ts:469-471`]
  "the seeded `member.moderation.terminated` event is read by nothing in this route" — the route now reads it to set `removed`. The terminated
  person in each test (`Tara Kumari Devi`, `terminatedOnly`) is `removed: true` but asserted only by `toMatchObject({ name })`. Reword both
  comments (a terminated overlay still hides no NAME and no LINE — it sets `removed`), and add `removed: true` to those two assertions. (blind + auditor)
- [x] [Review][Patch] **13.3f-CR4-P2 (LOW) — Six comments still say "ten fields"; the line has eleven.**
  [`apps/mobile/lib/field-worker-people-snapshot.ts:19`; `apps/mobile/tests/unit/field-worker-people-snapshot.test.ts:4`;
  `packages/contracts/tests/field-worker-self.test.ts:4`; `apps/api/tests/integration/field-worker-people.spec.ts:8`;
  `packages/api-client/tests/field-worker-people-client.test.ts:3`; `packages/domain/tests/member-attribution/withheld-columns.test.ts:93`] Text only. (auditor + triage grep)
- [x] [Review][Patch] **13.3f-CR4-P3 (LOW) — The "ONE 30-day window" lockstep is now conditional on "not removed", and says so nowhere.**
  [`packages/domain/tests/integration/attribution-code/brought-in.spec.ts:412`] For a removed person the worker's `feeDaysLeft` is `null` while 13.4's
  officer standing can still say `can_still_meet` — deliberate (`-581`: the worker's line only; the officers' list is not covered). The leg seeds no
  removed person. Qualify the comment ("for a person who is not removed; `-581` ends the countdown on the worker's line only"); no new fixture. (blind + edge)
- [x] [Review][Patch] **13.3f-CR4-P4 (LOW) — `identity-step.ts`'s header and doc block describe only the identity word; the function now also answers `removed`.**
  [`packages/domain/src/member-attribution/identity-step.ts` header and `readAttributedIdentitySteps`] Add the sentence (DL8: the member's latest
  moderation action is `terminate`, read from the SAME statement). Comment only. (blind)
- [x] [Review][Patch] **13.3f-CR4-P5 (LOW) — The offline copy's header records the stale-erasure cost but not the stale-removal cost.**
  [`apps/mobile/lib/field-worker-people-snapshot.ts` header] The copy keeps `removed` for its whole 24 hours: a person restored after the copy was
  written still reads "no longer a member" offline, and a person removed afterwards still shows a countdown. Inherent to an offline copy (names
  are the only thing it ages); record it beside the `-564` erasure line. Comment only. (edge)
- [x] [Review][Patch] **13.3f-CR4-P6 (LOW) — Two code comments say BigDev's confirmation of the second flag-text edit "is asked at Task 6.0".**
  [`packages/domain/tests/feature-flags/capability-bar.test.ts:235,321`] The story (Task 6.0) is the honest one: it was ⛔ asked, and is owed at this
  review. Reword both to "confirmation OWED at review". Comment only. (auditor)
- [x] [Review][Patch] **13.3f-CR4-P7 (LOW) — Records: the story's front matter was not carried to v1.13; the ledger says "x6" mutants (five are recorded); CR2-D3 ends on the stale line.**
  (a) the story's "What the Panel ruled" has no `-581` block, its "Policy meaning (AI-10-1)" paragraph lacks the member-terms sentence (*"If the Trust removes
  you from membership, the field worker whose code you used sees that you are no longer a member — never why."*), and its Completion Notes still say
  "strict ten-field line" / "description (486 ≤ 512)" with no Task 6 entry; (b) ledger `2026-12-11y` "Mutants x6" → five (Task 6.4 lists five);
  (c) `deferred-work.md` CR2-D3: the older "RULED … ⛔ the BUILD is not done" line is last — mark it superseded by the BUILT line. (auditor)
- [x] [Review][Defer] **13.3f-CR4-D1 — The home counts and 13.4's officer standing still include / ignore a removed person.**
  [`packages/domain/src/member-attribution/read.ts` `countAttributedForCode`; `attribution-code/brought-in.ts` `standingSql`] — deferred: `-581` rules the
  worker's LINE only (the counts are aggregates, no person is named, the officers' list was not asked). A removed person who is identity-checked or paid
  still counts toward "identity checked" / "fee paid" / "used your code". Whether a removed person counts for earnings is Story 13.5's. Trigger: the 13.5
  design, or a Panel note on the officers' list.

Dismissed (4, not written as items): `removed ⇒ feeDaysLeft null` not enforced by the contract or the offline copy's validator (a refine would turn a
domain slip into a 500 on the whole page; the domain legs pin it); the "latest moderation event, not the fold" reading for an illegal stream such as
terminated-then-suspended (the write path rejects it before any append; the same `moderationStatusOf` already decides the identity word); the removed
line starting flush left under rows whose text is indented (DL8 says "no icon", BigDev chose it from the dialog and the device pass showed it; alignment is
unspecified and cosmetic — say if you want it indented); the per-page statement's duplicate ids (harmless — a Map keyed by member id).

- **Fixed (CR4-P1..P7, BigDev: "1 — apply every patch"):** the two stale "read by nothing in this route" comments are reworded and the terminated person's `removed: true`
  (and the erased-from-terminated person's `removed: false`) is now asserted in the API and domain specs; "ten fields" → eleven in six places; the brought-in lockstep comment says
  it is for a person who is not removed; `identity-step.ts`'s header says it also answers `removed`; the offline copy's header records the 24 h staleness of `removed`; the two
  `capability-bar.test.ts` comments say the confirmation is OWED at review; this story gains the `-581` block, the member-terms sentence and a Task 6 Completion/Debug note; the
  ledger says five mutants; `deferred-work.md` CR2-D3's older line is marked superseded. Comments, two assertions and records only — no production line.

Nothing was run by the three review layers (the Auditor ran one read-only hash script). The build's own results are Task 6.4 / v1.14. Status stays `review`.

## Dev Notes

- Read first: `packages/domain/src/member-attribution/read.ts` (the exported builders, `TODAY_IST_SQL`, `feeOf`, the name window,
  `AttributedLine`, `AttributedCounts`, `countAttributedForCode`); `packages/domain/src/attribution-code/brought-in.ts` (`FEE_WINDOW_DAYS`,
  `standingSql`); `packages/domain/src/member/joining-next-step.ts` + its spec; `packages/domain/src/member/lock-in-gate.ts`;
  `packages/domain/src/member/identity-validation.ts` (`identityValidationIneligibility`, `identityDocumentResendIneligibility`,
  `listIdentityCheckQueuePage`, `readMemberIdentityCheckNotice` — the fail-closed resolver precedent);
  `packages/domain/src/kyc/identity-verified.ts`; `apps/api/src/modules/kyc/manual-fallback-seam.ts`;
  `packages/contracts/src/field-workers/self.ts`; `apps/api/src/modules/field-worker-self/` (`people.ts`, `index.ts`, `people-counts.ts`);
  `apps/mobile/app/(field-worker)/field-worker/people.tsx` (`stepsOf`, `personRowLabel`, `PersonRow`) and `index.tsx` (the counts);
  `apps/mobile/lib/field-worker-people-snapshot.ts`, `field-worker-snapshot.ts`, `field-worker-api.ts`;
  `packages/i18n/locales/{en,hi}/field_worker_app.json`.
- **Tests that pin today's shape — rewrite by name:** `packages/contracts/tests/field-worker-self.test.ts`;
  `packages/api-client/tests/field-worker-people-client.test.ts` (the client parses with the strict contract);
  `apps/api/tests/integration/field-worker-people.spec.ts` (its `seedPerson` gains consent / posting / nominee / medical / KYC-resend
  options); `apps/api/tests/unit/field-worker-people-counts.test.ts`; `apps/mobile/tests/unit/field-worker-people-render.test.ts` (incl.
  the F-TB1 label leg and its `['identity','fee','first-contribution']` loop); `apps/mobile/tests/unit/field-worker-screens-render.test.ts`
  ("the four counts"); `apps/mobile/tests/unit/field-worker-people-snapshot.test.ts`; `apps/mobile/tests/unit/field-worker-snapshot.test.ts`
  (⚠ its `['a missing count', { usedCode: 1, identityChecked: 0, feePaid: 0 }]` leg becomes a VALID object — omit `feePaid` instead);
  `packages/i18n/tests/catalog-registration.test.ts` (pins `people.first_contribution_*` by code point); domain `read.spec.ts`,
  `withheld-columns.test.ts`, `brought-in.spec.ts`. Comments saying "four counts" / "three steps": `index.ts`, `people-counts.ts`,
  `field-worker-api.ts`.
- Tables: `consent_records`, `member_postings`, `member_nominees`, `member_medical_disclosures` — existence only; `member_nominees` and
  `member_medical_disclosures` hold Tier-1 ciphertext — ⛔ select it.
- The flag `field_worker_people_list` stays OFF by default; its go-live legs (Row 64 (b) counsel, (d)) are unchanged; only its TEXT is
  amended (AC8).
- ⛔ The officers' page (13.4) — it keeps the first contribution (`-578` Q2 C); `brought-in.ts` gains only the `FEE_WINDOW_DAYS` import + re-export.
- 3.18 has nothing to reuse on the phone: its mobile pieces run on the member session, and its only i18n keys are the four
  `finish_joining.*` strings — ⛔ duplicate step words exist.
- Optional (Task 5): AC1's erased fixture may drive a real `anonymizeMember` to close `deferred-work.md` 13.3b-CR-O2.
- Optional: a contracts `.superRefine` — steps 1, 3, 4, 5 all `null` or none; `feeDaysLeft` `null` unless joined and unpaid — with a leg
  each.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 13.3f`, 2026-12-11, in the story's worktree.

### Debug Log

- **Dev start:** `git fetch origin` — `origin/main` still `34f18d46`; the branch on top of it. Decision floor `-580` (newest on every ref);
  migration floor `0236` (this story adds none). Own PostgreSQL 16.16 container on :5486 (⛔ :5432 / :5433), migrated, 236 rows.
- **Task 0.3:** re-read `identityValidationIneligibility`, `identityDocumentResendIneligibility` (3.16a's eight-step order) and
  `listIdentityCheckQueuePage` at the dev-start tip — DL3's order states `waiting_for_check` / `new_photos_needed` / `could_not_confirm`
  from them with no new rule. Not stopped.
- **AC1's text is behind DL3 in two phrases (recorded, `deferred-work.md` 13.3f-KD2):** "the same person read with NO resolver →
  `not_yet`" — DL3 step 5 (v1.7) sends a closed route, and no resolver is closed, to `could_not_confirm`; built and asserted that way. "a
  `deathReported: true` mutant turns it to `not_yet`" — it turns it to `waiting_for_check`; the leg is RED either way.
- **Mutants run against the new legs (each restored byte for byte, `cmp`):** DL2 re-read; `deathReported: true`; the read's no-resolver
  default flipped to OPEN; DL3 step 5 without the closed-route arm; the countdown without its `n ≥ 0` guard; `feeDaysLeftSql` without its
  NULL guard (`LEAST` ignores NULL ⇒ 30 before Submit); no `pending-fee` clause; the terms fragment ignoring revocation (RED in the
  domain AC1 leg, lockstep (a) AND the 3.18 lockstep); the API route without the seam (RED in the wire leg). All RED. One planted
  mutant SURVIVED and was replaced: flipping the pure rule's `?? true` alone — the read always resolves the switch before calling it, so
  the fail-closed point that matters is the read's no-resolver branch (that mutant is RED); the pure default is pinned by the unit table.
- **OpenAPI:** the yaml diff is 845 lines (anchors renumbered); with anchors resolved the change is exactly the counts, the line's ten
  fields and the two routes' text.
- **Device pass (Task 4, Pixel_9, Hindi, 2026-12-11 17:45–17:50 IST):** the installed dev client reused (no native dependency changed since
  it was built, 2026-12-08); Metro from the worktree, the served bundle checked for the new keys. A throwaway launcher spec (removed)
  seeded one worker and ten people on :5486 (joining events back-dated BY SQL — ⛔ the emulator clock) and served the API; the worker
  signed in through the real OTP routes. Seen: the home's three counts (10 / 1 / 1, ⛔ a first-contribution count); every line in order
  1–7 with ✓ / ○ — the four record steps before Submit, "waiting for the Trust's check" (typed-in, pending-fee and joined),
  "new photos needed" (route open), "the Trust could not confirm it yet", "new photos sent" read as waiting, DigiLocker "हो गई", fee paid;
  the countdown 28 / 25 / 20 days, D+29 "1 दिन बाकी", D+30 "0 दिन बाकी", D+31 the plain "(वैकल्पिक)" words; the erased line with
  identity, Submit and fee only; a code-only person with every step ○. Offline (the API frozen with SIGSTOP ⇒ the 15 s call timeout):
  cold start the same day — the saved home with three counts; the phone clock moved to 00:05 IST the next day (`cmd alarm set-time`,
  auto time off, restored after) — the people copy without names, 20 → 19 days, D+29's 1 → 0, D+30's 0 → the plain words. ⛔ Run:
  TalkBack (non-blocking, `-568`), English on the phone, the closed-route word (no cutover version seeded). Screenshots in the session
  scratchpad only (not committed).
- **`ci:local` (the build `8136e876` + uncommitted records, `DATABASE_URL` → a FRESH :5486 container re-created after the device pass):
  40 / 42 — RED.** `integration-tests` green. (1) `test (unit)` red: 18 mobile tests (17 in `offer-section-render.test.ts` — untouched by
  this story — and one `field-worker-screens-render.test.ts` leg that could not find the district) plus 2 admin tests (untouched), under
  the gate's full parallel load; re-run ALONE: `apps/mobile` 170 files / 3516 tests green, `apps/admin` 119 / 2795 green. A red run
  followed by green re-runs — ⛔ one green run; the cause (load) is the 3.18 precedent, not proven. (2) `friction-budget` red: AC-4 —
  member-facing files touched, `friction-budget.md` unchanged; a "Story 13.3f disposition" block was added (no new row) and the gate
  diffs COMMITTED history, so it is re-run after the records commit (result in the ledger entry).
- **Suites run with the database (:5486) before the gate:** domain `read.spec.ts` 17, `brought-in.spec.ts` 10, `joining-next-step.spec.ts`
  25; API `field-worker-people.spec.ts` 17 (run, not skipped); unit: domain `tests/member-attribution` 65, `tests/feature-flags` 95,
  contracts `field-worker-self` 37, API lockstep + counts 22, api-client 4, i18n 137, mobile 3516. Typecheck clean (domain, API with its
  4 GB script, mobile); lint clean on every touched file; microcopy gate green.

- **Task 6 (v1.13) — Debug Log.** `npx pnpm` tried to install a pnpm into the npx cache (harmless; the workspace's own `pnpm` is on PATH) — typechecks were then run with
  `node ../../node_modules/typescript/bin/tsc --noEmit` per package. The first `read.spec.ts` run after adding `removed` failed in two places, as intended: the
  AC1 table's two TERMINATED rows and the AC5 full-line assertion expected `removed: false`. A partial records commit (a script aborted at an assertion, the commit
  chain went through anyway) was caught at once and amended before anything was pushed.

### Completion Notes

- **Domain (AC1–AC3):** `member-attribution/read.ts` — four NEW existence-only builders (`termsAcceptedSql`, `workplaceGivenSql`,
  `nomineesGivenSql`, `healthFormFilledSql`) beside the snapshot-pinned ones (snapshot unchanged, green), `FEE_WINDOW_DAYS` declared here
  and `feeDaysLeftSql` (NULL before Submit, capped at 30); DL2 ✓ after Submit without a re-read; the erased line's four steps `null`;
  the counts lose the first contribution. NEW `member-attribution/identity-step.ts` — DL3's five words, ONE pure rule calling 3.16a's
  and 3.13's rules, the death report withheld uniformly, the photos route asked once per state and fail-closed; ONE facts statement per
  page (raw `client.query` in the scope transaction like the rest of `read.ts` — a recorded variance from DL3's "drizzle set statement").
  `brought-in.ts` changes only by the import + re-export. Lockstep legs (a)–(d) of Task 0.4 built (fragment ⇔ accessor; 3.18's rule and
  gate in its narrowed form; 13.4's window; 13.4's two I6 legs re-pinned to a direct count). `withheld-columns.test.ts` extended (the real
  columns, the alias ban, the `name_ciphertext` pin, the death predicates; its file list amended for `identity-step.ts` with the reason).
- **Contracts / API / OpenAPI (AC4, Task 0.4 (e)):** the strict ten-field line and three counts; `FIELD_WORKER_SELF_IDENTITY_STEPS` and
  `FIELD_WORKER_SELF_FEE_WINDOW_DAYS` (a named constant for the `.max(30)`, lockstep-tested with the domain — beyond the story's letter,
  used by the phone's copy validator); `/me` maps the counts field by field; `/me/members` maps the line by hand and passes the 3.16a seam
  as `resolveRouteClosed`. Every negative contracts leg starts from a valid new line. The optional `.superRefine` was NOT built.
- **Mobile (AC5, AC6):** the seven steps in order with the join line as step 6 (its testID kept, shown once), the five words, the
  countdown (DL5: the "1 day" key; 0 the ruled template; past the window the plain words), the erased line's three steps, one labelled
  unit per row; three home counts; the offline copy copies the ten fields (a 13.3b copy is cleared) and counts the day down after the
  copy's IST day. 15 keys added EN + HI (pinned by code point — the pins were generated from the catalog AFTER each value was checked
  against the decision log's ruled words and the story's composed Hindi), 3 removed (absent in both catalogs). Microcopy gate green.
- **Flag text (AC8):** rationale, `adr:` (+ `-578`, `-579`, `-580`), description (486 ≤ 512 characters) and header comment amended by
  name; both hashes re-pinned with dated comments and the prior hashes.
- **Records (Tasks 0.6, 5):** roster Row 64 — the ruling line (Task 0.6) and the build line; `deferred-work.md` — 13.3f-KD1 (the TELL,
  owed), KD2 (AC1 text), KD3 (not run on a device), KD4 (installed clients), 13.3b-CR-O2 still open; `epics.md` dated line; the 13.3b
  story pointer.

- **Task 6 (v1.13, `-581` C; DL8, AC9):** the strict line is now ELEVEN fields (`removed: z.boolean()`), the counts unchanged (three). `removed` rides the SAME
  identity-facts statement (`readAttributedIdentitySteps` returns `{ identity, removed }`); `feeDaysLeft` is `null` for a removed line; the erased line is never
  marked. The attested flag text was amended a SECOND time (description 509 ≤ 512; `adr:` + `-581`) and both hashes re-pinned — BigDev's confirmation given 2026-12-11 (*"close the remaining open item"*; the session's reading: confirmed).
  Mutants and suites: Task 6.4; device pass: v1.14.

### File List

- `packages/domain/src/member-attribution/identity-step.ts` (new)
- `packages/domain/src/member-attribution/read.ts`
- `packages/domain/src/member-attribution/index.ts`
- `packages/domain/src/attribution-code/brought-in.ts`
- `packages/domain/src/feature-flags/registry.ts`
- `governance_boundary.yaml`
- `packages/contracts/src/field-workers/self.ts`
- `packages/contracts/src/field-workers/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `openapi/v1.yaml`
- `apps/api/src/modules/field-worker-self/people.ts`
- `apps/api/src/modules/field-worker-self/index.ts`
- `apps/api/src/modules/field-worker-self/people-counts.ts`
- `apps/mobile/app/(field-worker)/field-worker/people.tsx`
- `apps/mobile/app/(field-worker)/field-worker/index.tsx`
- `apps/mobile/lib/field-worker-people-snapshot.ts`
- `apps/mobile/lib/field-worker-snapshot.ts`
- `apps/mobile/lib/field-worker-api.ts`
- `packages/i18n/locales/en/field_worker_app.json`
- `packages/i18n/locales/hi/field_worker_app.json`
- `packages/domain/tests/member-attribution/identity-step.test.ts` (new)
- `packages/domain/tests/member-attribution/sql-builders.test.ts`
- `packages/domain/tests/member-attribution/withheld-columns.test.ts`
- `packages/domain/tests/integration/member-attribution/read.spec.ts`
- `packages/domain/tests/integration/attribution-code/brought-in.spec.ts`
- `packages/domain/tests/integration/member/joining-next-step.spec.ts`
- `packages/domain/tests/feature-flags/capability-bar.test.ts`
- `packages/contracts/tests/field-worker-self.test.ts`
- `packages/api-client/tests/field-worker-people-client.test.ts`
- `packages/api-client/src/index.ts` (review CR2-P4: one comment, "three counts")
- `packages/domain/tests/feature-flags/capability-bar.test.ts` (the two hashes — a second dated re-pin, Task 6)
- `packages/i18n/locales/en/field_worker_app.json`, `packages/i18n/locales/hi/field_worker_app.json` (Task 6: `people.removed`)
- `packages/i18n/tests/catalog-registration.test.ts` (Task 6: `people.removed` by code point)
- `packages/api-client/tests/field-worker-people-client.test.ts`, `packages/contracts/tests/field-worker-self.test.ts`, `apps/api/tests/unit/field-worker-checklist-lockstep.test.ts`, `apps/mobile/tests/unit/field-worker-people-render.test.ts`, `apps/mobile/tests/unit/field-worker-people-snapshot.test.ts`, `apps/api/tests/integration/field-worker-people.spec.ts`, `packages/domain/tests/integration/member-attribution/read.spec.ts` (Task 6: `removed`)
- `packages/domain/src/index.ts` (review CR3-P1: one comment, "three since 13.3f")
- `apps/api/tests/unit/field-worker-checklist-lockstep.test.ts` (new)
- `apps/api/tests/unit/field-worker-people-counts.test.ts`
- `apps/api/tests/integration/field-worker-people.spec.ts`
- `apps/mobile/tests/unit/field-worker-people-render.test.ts`
- `apps/mobile/tests/unit/field-worker-people-snapshot.test.ts`
- `apps/mobile/tests/unit/field-worker-snapshot.test.ts`
- `apps/mobile/tests/unit/field-worker-screens-render.test.ts`
- `packages/i18n/tests/catalog-registration.test.ts`
- `docs/launch-gate-inventory/inventory-roster.md` (records)
- `_bmad-output/implementation-artifacts/deferred-work.md` (records)
- `_bmad-output/implementation-artifacts/13-3b-field-worker-people-who-joined.md` (records — pointer)
- `_bmad-output/planning-artifacts/epics.md` (records)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (records)
- `_bmad-output/implementation-artifacts/13-3f-field-worker-joining-checklist.md` (this file)

## Change Log

- v1.17 (2026-12-11) — LANDED on `main` by fast-forward: PR #390, `34f18d46..eeecc568`, 22 commits, SHAs unchanged, `scripts/land.sh 390`. `ci.yml` on the PR tip: attempt 1 RED on one test in a file this story does not touch (`wa-signup-step-render` AC8, the iOS announce-timing assertion — the same one the 3.18 landing recorded; 3 of 3 green locally), attempt 2 of the same run, same tip, 42/42 (run 48815340531); `main`'s own run for `eeecc568` 42/42 on attempt 1 (run 48826316331). `code-escrow-mirror` red on the push, as on every push to `main`. Status and row 13-3f → `done` (done only at the fast-forward). Not run before landing: `ci:local`, TalkBack (non-blocking, `-568`); `ci.yml` was the gate. Still OPEN, not this
  story's: CR4-D1 (the counts and 13.4's officer standing include a removed person; Story 13.5's), CR2-D1 / CR2-D2 (deferred, low), 13.3b-CR-O2. The worker's list stays behind `field_worker_people_list` (default off); roster Row 64's go-live legs are untouched. The earlier "not landed" sentences in this file are as written at the time.
- v1.16 (2026-12-11) — the ONE remaining open item CLOSED: BigDev, asked to confirm or revert the second flag-text edit and its two re-pinned hashes (Task 6.0), said *"close the
  remaining open item"* — recorded in his words; the session reads it as CONFIRMED as written. No text, hash or code changed; the two `capability-bar.test.ts` comments and Task 6.0 / the
  Completion Notes now say "given". Still open and NOT this item: CR4-D1 (deferred, Story 13.5's), TalkBack (non-blocking, `-568`), `ci:local` / `ci.yml` on the new tip (nothing pushed). Row stays `review`.
- v1.15 (2026-12-11) — a FOCUSED review of the v1.13 build (BigDev: "1 — re-run code review", then "1 — apply every patch"): 7 patch, all LOW (stale comments and two
  assertions, "ten fields", the 13.4 lockstep comment, the identity-step header, the offline copy's header, the flag-edit confirmation wording, records), 1 defer (CR4-D1: the
  counts and the officers' standing include a removed person; `-581` rules the line only), 4 dismissed. Comments, assertions and records only. Row stays `review`; the second flag-text
  edit's confirmation by BigDev is still OWED. Nothing pushed.
- v1.14 (2026-12-11) — the device pass of v1.13's removed-person line RUN (BigDev: "1" — run it): every leg held (Hindi: removed, not removed, restored,
  suspended, erased-under-terminated, the offline copy; English once; the `uiautomator` dump). TalkBack not run (non-blocking, `-568`). Records only;
  no code changed. Row stays `review`; PR #390 not updated (nothing pushed).
- v1.13 (2026-12-11) — REOPENED and BUILT: Decision [`-581`](../../.decision-log.md#decision-2026-12-11-581) (option C, DR + KB) — DL8, AC9, Task 6. BigDev (2026-12-11): "Reopen 13.3f" and confirmed DL8's four
  readings ("Confirm all four"). A removed person (the member's latest moderation action is `terminate`) carries `removed: true` (an eleventh wire
  field), no days left, and the row's last line "Membership: no longer a member" / "सदस्यता: अब सदस्य नहीं हैं" (no icon; never the reason). The erased
  nameless line is never marked; a reinstatement ends the line; suspended is not removed. Flag text amended a second time and both hashes re-pinned
  (BigDev to confirm at review). Tests and mutants as Task 6.4. **Not run: the device pass of the removed row, TalkBack.** Status `review`; no
  landing claimed; PR #390 not updated (nothing pushed).
- v1.12 (2026-12-11) — the Panel RULED PQ1 of the second note: [Decision 2026-12-11-581](../../.decision-log.md#decision-2026-12-11-581) (option C, *"by DR and KB / option C"*) — a removed person's line says
  *"Membership: no longer a member"* (*"सदस्यता: अब सदस्य नहीं हैं"*), ⛔ the reason, no days-left; narrows `-579` Q4 A for a removed person only; T1
  (KD1) told. **No AC, DL or code changed here:** the build is OWED and its placement (reopen this story vs a new row) is BigDev's. Until it is built the
  code is A. Row stays `review`. Records only.
- v1.11 (2026-12-11) — a FOCUSED re-review of v1.10's patches (BigDev: "1 — focused"; the delta + records, three layers): 4 patch, all LOW,
  all applied at BigDev's "1" (CR3-P1 a fourth stale "four counts" comment, CR3-P2 the mobile home comment's "none of the three",
  CR3-P3 the terms-fixture comment's "either side", CR3-P4 the File List and the validation count); 2 dismissed; no defer. Comments and
  records only. Row stays `review`.
- v1.10 (2026-12-11) — second code review over `0776ddce..7d8a9046`, three layers completed; 4 patch (all applied at BigDev's choice **1**:
  CR2-P1 the closed photos-route word pinned through the real seam, CR2-P2 the `LEAST(30)` cap's live leg, CR2-P3 the terms time-bound
  fixtures, CR2-P4 three stale comments), 3 defer (`deferred-work.md` CR2-D1..D3), 12 dismissed. Tests and comments only; no DL, AC or
  production line changed. Row stays `review`.
- v1.9 (2026-12-11) — code review over `0776ddce..ade645a7`, three layers completed; 3 patch items, all applied at BigDev's choice **1**.
  P1: retained live pages age their fee countdowns per fetch day, three regressions RED → GREEN and a next-day device pass. P2:
  the closed photos-route cohort verified on Pixel_9 through the real canary seam and worker OTP. P3: AC1's two stale expectations
  corrected, KD2 discharged. Mobile 3,519/3,519; typecheck/lint/microcopy green. No full-gate re-run; previous build reds and KD1's
  TELL retained. Committed at BigDev's "commit"; Status stays `review` (not landed).
- v1.0 (2026-12-10) — created (BigDev: "yes, create it") from `-579` (Q1–Q4 A) and `-578` Q2 C; DL1–DL7 the author's, to confirm at
  Task 0.
- v1.1 (2026-12-10) — the 13.4 branch was REBASED onto `ad83cdd8`: the decision SHAs to cherry-pick at Task 0.1 are now `05f12252`
  (`-578`), `29e7e375` (`-579`), `d1b55bc3` (correction line) — the old ones only on `backup/13-4-pre-rebase-2026-12-10`; Task 0.4
  gains the 13.4 coupling (the 30-day window lockstep; `firstContribution` leaving `countAttributedForCode`), matching 13.4 v1.13.
  Row stays ready-for-dev.
- v1.2 (2026-12-11) — Story 13.4 LANDED on `main` (PR #388, `cc985fbb..ddb1d4b1`): the decision SHAs are now `c6181a0e` (`-578`), `ca80707e` (`-579`), `a39a002b` (correction line) — ON `main`, so Task 0.1 becomes a rebase onto `origin/main`, ⛔ a cherry-pick; the v1.1 SHAs (`05f12252` / `29e7e375` / `d1b55bc3`) are retired (only on `backup/13-4-pre-rebase-2026-12-11`). This story is now the second to land, so the lockstep legs of Task 0.4 are its own. Row stays ready-for-dev. Records only.
- v1.3 (2026-12-11) — REBASED onto `origin/main` `34f18d46` (13.4 and 3.18 landed; Task 0.1 done) and VALIDATED (`bmad-create-story
  validate 13.3f`; three fresh read-only verifiers — governance, domain/DB, contracts/API/mobile — each top finding spot-checked in the
  repo; BigDev: "All"). BigDev's dialog answers: the erased line "Full Q3/Q4 forms"; the not-confirmed-for-another-reason identity "Panel
  question now" (PQ1, Task 0.5); the flag text "Text edit + re-pin" (AC8). Changes: 13.4's landed I6 legs repaired by this story (AC2,
  Task 0.4 (d)); DL3 a total order, `routeClosed` fail-closed, death-report uniformity, one facts statement; the offline copy and its
  next-day countdown (AC5); the flag text and both hashes (AC8); the join line as step 6; DL1 identity excluded from the 3.18 lockstep and
  the concrete legs (Task 0.4); DL4 the optional variant, `null` past the window, `FEE_WINDOW_DAYS` moved to `read.ts`; DL5 no new word;
  new builders beside the snapshot-pinned ones; the withheld-columns list corrected; the tests to rewrite named; the key table and
  code-point pins; OpenAPI's hand-written text; the device-pass seeding; Row 64 at Task 0.6; the composed `(optional)` Hindi for BigDev's
  read. A fresh review of this pass's own diff found 2 HIGH / 4 MEDIUM / 10 LOW (the 3.18 joined leg over its `withdrawn` fixture; the
  `FEE_WINDOW_DAYS` re-export; terminated at `pending-fee`; the death-report cost; vacuous legs; the dropped select-list leg; et al.) — all
  applied before commit. Row stays ready-for-dev. Records only.
- v1.4 (2026-12-11) — Task 0.2 DONE: BigDev confirmed DL1–DL7 as written ("Confirm as written"), the death report "Never changes",
  the edge words "'1 day left' / '0 days left'", and read the composed `(optional)` Hindi ("Hindi is ok"); no DL changed. Row stays
  ready-for-dev. Records only.
- v1.5 (2026-12-11) — Task 0.5: the PQ1 Panel note WRITTEN, ⛔ SENT (our reading C, a fourth line ⛔ the reason; T1–T4 told); BigDev read
  option C's Hindi ("Hindi is fine"); owed: E4 on the sending tip. Row stays ready-for-dev. Records only.
- v1.6 (2026-12-11) — Task 0.5: the PQ1 note SENT (BigDev: "sent"); awaiting the ruling. Row stays ready-for-dev. Records only.
- v1.8 (2026-12-11) — BUILT by `bmad-dev-story 13.3f` (build `8136e876`): Tasks 0.3, 0.4, 0.6 and 1–5 done (Dev Agent Record, File List);
  the TELL of `-580`'s closed-route reading carried as `deferred-work.md` 13.3f-KD1 (owed); AC1's two stale phrases recorded as 13.3f-KD2
  (the code follows DL3); device pass on Pixel_9; `ci:local` 40/42 with the two reds dispositioned (unit load reds green alone; the
  friction-budget block added). Row `in-progress` → `review`. No decision (DL) changed.
- v1.7 (2026-12-11) — the Panel RULED PQ1: `-580` option C (*"by DR and KB / option C"*), committed alone (`594f1bb9`) — a fifth
  identity value `could_not_confirm` ("Identity checked: the Trust could not confirm it yet", ⛔ the reason) for a person still on the
  Trust's list (DL3 step 5, DL7, AC1, AC5, AC6, AC8); the closed-photos-route case BigDev's reading ("Same C line, told"), told at
  Task 5. Row stays ready-for-dev. Records only.
