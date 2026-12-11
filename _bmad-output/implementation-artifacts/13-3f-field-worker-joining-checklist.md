# Story 13.3f: The Field Worker Sees a Joining Checklist for Each Person — and No Longer Sees Their Contributions

Status: ready-for-dev

> Created 2026-12-10 (BigDev: "yes, create it"). Builds two Trustee rulings of the same day on the worker's own app (row `13-3b`'s
> surfaces): [`2026-12-10-579`](../../.decision-log.md#decision-2026-12-10-579) (the checklist, Q1–Q4 A) and
> [`2026-12-10-578`](../../.decision-log.md#decision-2026-12-10-578) Q2 C (the first contribution removed from the worker's app).
> ⚠ Both decisions are on `main` since 2026-12-11 (Story 13.4 LANDED by fast-forward, PR #388, `cc985fbb..ddb1d4b1`): `-578` `c6181a0e`,
> `-579` `ca80707e`, its correction line `a39a002b` (`-576` `2d4ce3f8` and `-577` `31b01e3e` landed with them). The SHAs this story
> cited before (`05f12252` / `29e7e375` / `d1b55bc3`) were that branch's SHAs before the second rebase and no longer exist on any
> branch — they survive only on `backup/13-4-pre-rebase-2026-12-11` (and the older `b24f942c` / `a31a5df9` / `400b5712` on
> `backup/13-4-pre-rebase-2026-12-10`). This branch is still BEHIND `main` — Task 0.1.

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

  ⛔ shown, ever: who the nominees are, any health answer, any document, the phone, the ID number (`-579` item 1; `-516` consequence 2).
- **`-579` Q3 A — identity:** *"Identity checked: yes"* / *"Identity checked: not yet"* (the person has not done it) / *"Identity checked:
  waiting for the Trust's check"* (*"पहचान की जाँच: ट्रस्ट की जाँच बाकी है"*) / *"Identity checked: new photos needed"* (*"पहचान की
  जाँच: नई फ़ोटो भेजनी हैं"*).
- **`-579` Q4 A — the fee countdown:** *"Fee: not paid — {n} days left"* (*"सदस्यता शुल्क: भुगतान नहीं हुआ — {n} दिन बाकी"*); while the fee is
  optional *"Fee: not paid (optional) — {n} days left"*; after the 30 days *"Fee: not paid"* as today. Days from the Submit day, day 30
  counting (`-522` F1 A); before Submit ⛔ countdown.
- **`-579` Q2 A** re-confirms `-556`: the name from code entry for four calendar months (⛔ change — as built).
- **`-578` Q2 C — the first contribution leaves the worker's app:** the line *"First contribution: made / not yet"* and the home count
  *"First contribution made"* are REMOVED. The officers' list (Story 13.4) KEEPS it — ⛔ touch 13.4's read.
- **The erased person's nameless line** (`-564` Q1 B): `-579` leaves it ⛔ ruled; the build shows that line's steps AFTER Submit only —
  Submit (date), identity, fee — the narrowest reading, until BigDev decides otherwise (`-579` item 1).

## §0 — whose decisions

- **The Panel's (ruled):** every word and fact above. ⛔ add a step, a state or a word.
- **BigDev's / the author's (DL below):** how each tick is computed from the records; edge wording the ruling did not give (DL5); the
  order of work. A DL that would show the worker a NEW fact is ⛔ the author's — STOP and ask.
- **Policy meaning (AI-10-1):** ⛔ predicate on a member's access to a benefit; a DISCLOSURE to a paid recruiter, exactly as `-579` /
  `-578` rule it (their member words).

## Decisions (DL) — the author's, for BigDev to confirm at Task 0

- **DL1 — one meaning per step, shared with Story 3.18.** Each tick reads the SAME record as 3.18's next-step rule and the lock-in gate:
  terms = a valid `tc_acceptance` consent (`consentExists`); identity = `isKycIdentityVerified` (13.3b's `IDENTITY_CHECKED_SQL`);
  workplace = a `member_postings` row; nominees = a `member_nominees` row; health = a `member_medical_disclosures` row; Submit = the first
  joining event (13.3b's `HAS_JOINED_SQL`); fee = 13.3b's fee step. The page computes them in SQL as `EXISTS (SELECT 1 …)` fragments in
  `member-attribution/read.ts` (25 lines a page — ⛔ per-line accessor calls), each LOCKSTEP-pinned to its accessor by a live-DB test
  (the `IDENTITY_CHECKED_SQL` ↔ `isKycIdentityVerified` precedent). ⛔ column of those tables is selected — existence only.
- **DL2 — after Submit, steps 1, 4, 5 show done.** The lock-in gate required terms, nominees and the health form AT Submit; afterwards
  the tick shows ✓ without re-reading (a newer terms version, or a nominee change, must ⛔ untick a joined person — that would tell the
  worker about a later life event). Workplace (⛔ in the gate) is read from its record before AND after Submit.
- **DL3 — identity's four values** (computed in the domain, ONE place):
  - `checked` — `isKycIdentityVerified`;
  - `new_photos_needed` — Story 3.16a's `identityDocumentResendIneligibility(facts) === null` (the person may send the photos again) —
    CALLED, ⛔ copied;
  - `waiting_for_check` — a KYC row exists, not verified, and the person is in the staff check's queue or will enter it on Submit
    (Task 0.3 reads 3.13's `identityValidationIneligibility` and the queue's own predicate, and STOPs if "waiting" cannot be stated
    from them without a new rule);
  - `not_yet` — everything else (no KYC row; or ⚠ a typed-in identity "not confirmed" for a reason other than unreadable photos — the
    ruling has no word for it, and `not_yet` shows the worker the least; recorded here as the author's mapping, ⛔ a new word).
- **DL4 — the countdown.** `n = (joined_on + 30) − today_IST` on the DB clock, shown while fee ≠ `paid` and `n ≥ 0`; `n < 0` ⇒ *"Fee: not
  paid"* (as today). The API sends `feeDaysLeft: number | null`; the phone formats it.
- **DL5 — two edge words the ruling did not give** (⚠ new worker words — BigDev reads the Hindi; they say nothing new): `n = 1` ⇒ EN
  *"Fee: not paid — 1 day left"* (HI unchanged form *"… — 1 दिन बाकी"*); `n = 0` ⇒ EN *"Fee: not paid — last day"* / HI *"सदस्यता शुल्क:
  भुगतान नहीं हुआ — आज आख़िरी दिन"* (and the `(optional)` variants). If BigDev prefers, `n = 0` shows *"0 days left"* and no new word.
- **DL6 — home counts.** *"First contribution made"* is removed; the other three counts stay (⛔ new count).
- **DL7 — the wire.** `FieldWorkerSelfPersonLine` (`.strict()`) becomes: `attributionId`, `name`, `joinedOn`, `termsAccepted`,
  `identity` (`'checked' | 'not_yet' | 'waiting_for_check' | 'new_photos_needed'`), `workplaceGiven`, `nomineesGiven`,
  `healthFormFilled`, `fee`, `feeDaysLeft` — ⛔ `firstContribution`, ⛔ `identityChecked` (replaced by `identity`). For the erased nameless
  line, steps 1, 3, 4, 5 are `null` (⛔ shown — the narrowest reading). `FieldWorkerSelfCounts` loses `firstContribution`. The worker's
  phone is not live (flag `field_worker_people_list` default off), so the API and the app change together; ⛔ a compatibility shim.

## Acceptance Criteria

1. **Domain (DL1–DL4).** `member-attribution/read.ts` returns the new line shape; a live-DB test seeds one person per state — code only;
   terms; typed-in identity awaiting check; DigiLocker identity; photos asked again; workplace; nominees; health; Submit; fee paid on
   D+30; fee unpaid at D+29 / D+30 / D+31; erased after Submit — and asserts every field. LOCKSTEP legs pin each `EXISTS` fragment to its
   accessor (consent, postings, nominees, medical) over the same fixtures. A leg asserts ⛔ column of `member_nominees` /
   `member_medical_disclosures` / `consent_records` / `member_postings` appears in the statement's select list (existence only).
2. **Unchanged for 13.4.** The 13.3b step fragments Story 13.4 reuses (`CONTRIBUTION_EXISTS_SQL`, `RECEIPT_EXISTS_SQL` and the others —
   module-private at `ad83cdd8`; 13.4's Task 2.1 turns them into exported builders) keep their SQL text unchanged; 13.4's tests (if landed) stay green. ⛔ removal of the contribution fragment — the officers' list keeps it.
3. **Withheld columns.** `withheld-columns.test.ts` stays green (⛔ `paid_at`, ⛔ a new file in `member-attribution/` unless its pinned
   file list is amended in the same change with a reason); the F14b money-word scan stays green.
4. **API + contracts (DL7).** `GET /api/v1/field-worker/me/members` returns the new strict line; `GET /api/v1/field-worker/me` counts
   lose `firstContribution`; OpenAPI regenerated; contracts tests assert the exact key sets; the audit lines of 13.3b unchanged.
5. **Mobile.** `people.tsx` renders the seven-step checklist in order with ✓ / ○ (existing icons, existing colour tokens) and the
   ruled words; the identity line per DL3; the countdown per DL4 / DL5; ⛔ first-contribution line; the nameless erased line shows Submit,
   identity, fee only. `personRowLabel` speaks the name, the join line and every step's words in screen order (one labelled unit — 13.3b
   F-TB1). Home (`index.tsx`) shows three counts. Copy EN + HI from the ruling; the removed keys deleted from both locale files.
6. **Copy gates.** i18n parity green; the new keys are the ruled words exactly (a test compares them to this story's table) plus DL5's.
7. **Device pass (emulator, run without asking).** One worker, people in each state; screenshots; TalkBack leg non-blocking (`-568`).

## Tasks

- [ ] **0 — governance and checks**
  - [ ] 0.1 Bring `-578` / `-579` to this branch: they are ON `main` now (Story 13.4 landed 2026-12-11) — `-578` `c6181a0e`, `-579`
    `ca80707e`, its correction line `a39a002b`, in that order (`-576` `2d4ce3f8` and `-577` `31b01e3e` are in the same range). Bring
    this branch up to `origin/main` by REBASE (⛔ a cherry-pick: the commits are already on `main`, and a second copy would duplicate
    the entries); re-check the SHAs with `git log origin/main --grep='^decision(2026-12-10-57[89])'` first. The `.decision-log.md`
    and ledger hunks conflict as prepends — resolve entry-first and check the `---` between entries
    ([[project_rebase_ledger_conflict_separator]]); each entry must stay byte-identical to `main`'s — ⛔ code before they are here
    ([[feedback_governance_commits_precede_implementation]]). Also on `main` now, for Task 0.4: 13.4's `countAttributedForCode` /
    standing predicate and its lockstep tests — this story is the SECOND to land, so the lockstep legs are this story's.
  - [ ] 0.2 BigDev confirms DL1–DL7 (and DL5's words or the "0 days left" alternative); row → in-progress.
  - [ ] 0.3 Read 3.13's `identityValidationIneligibility`, the staff queue's predicate and 3.16a's rule; state DL3's `waiting_for_check`
    precisely, or STOP.
  - [ ] 0.4 Order: after Story 13.4's Task 2.1 (it refactors the same `read.ts` fragments) — rebase on it if it lands first; Story 3.18's
    next-step rule uses the same records (DL1) — whichever lands second pins its reads to the other's in a lockstep leg. The same
    rule with Story 13.4 (its v1.13 I1 / I6 record the other half): whichever of 13.3f / 13.4 lands SECOND adds (a) a live-DB lockstep
    leg — for every joined person with no fee, 13.4's `standing <> 'can_no_longer_meet'` ⇔ this story's `feeDaysLeft ≥ 0`, at D+29 /
    D+30 / D+31 — and (b) if 13.3f lands first, 13.4 pins its first-contribution counts to the shared contribution fragment, because
    `countAttributedForCode` no longer returns `firstContribution` (DL6) — ⛔ re-add it to the worker's counts.
- [ ] **1 — domain** (AC1–AC3).
- [ ] **2 — contracts + API + OpenAPI** (AC4).
- [ ] **3 — mobile** (AC5, AC6).
- [ ] **4 — device pass** (AC7).
- [ ] **5 — records:** roster Row 64 dated line (the list's content changed; its go-live legs unchanged); deferred-work; epics dated
  line; 13.3b story pointer.

## Dev Notes

- Read first: `packages/domain/src/member-attribution/read.ts` (the fragments, the name window, `AttributedLine`, `AttributedCounts`);
  `packages/contracts/src/field-workers/self.ts` (`FieldWorkerSelfPersonLine`, `FieldWorkerSelfCounts`); the API's field-worker self
  routes (13.3b); `apps/mobile/app/(field-worker)/field-worker/people.tsx` (`stepsOf`, `personRowLabel`, `PersonRow`) and `index.tsx`
  (the counts, ~line 194); `packages/i18n/locales/{en,hi}/field_worker_app.json`; `packages/domain/src/member/lock-in-gate.ts`;
  `packages/domain/src/member/identity-validation.ts` (`identityDocumentResendIneligibility`); `packages/domain/src/kyc/identity-verified.ts`.
- Tables: `consent_records`, `member_postings`, `member_nominees`, `member_medical_disclosures` — existence only; `member_nominees` holds
  Tier-1 ciphertext — ⛔ select it.
- The flag `field_worker_people_list` stays as it is (default off); its go-live legs (Row 64 (b) counsel, (d)) are unchanged.
- ⛔ The officers' page (13.4) — it keeps the first contribution (`-578` Q2 C).

## Change Log

- v1.0 (2026-12-10) — created (BigDev: "yes, create it") from `-579` (Q1–Q4 A) and `-578` Q2 C; DL1–DL7 the author's, to confirm at
  Task 0.
- v1.2 (2026-12-11) — Story 13.4 LANDED on `main` (PR #388, `cc985fbb..ddb1d4b1`): the decision SHAs are now `c6181a0e` (`-578`), `ca80707e` (`-579`), `a39a002b` (correction line) — ON `main`, so Task 0.1 becomes a rebase onto `origin/main`, ⛔ a cherry-pick; the v1.1 SHAs (`05f12252` / `29e7e375` / `d1b55bc3`) are retired (only on `backup/13-4-pre-rebase-2026-12-11`). This story is now the second to land, so the lockstep legs of Task 0.4 are its own. Row stays ready-for-dev. Records only.
- v1.1 (2026-12-10) — the 13.4 branch was REBASED onto `ad83cdd8`: the decision SHAs to cherry-pick at Task 0.1 are now `05f12252`
  (`-578`), `29e7e375` (`-579`), `d1b55bc3` (correction line) — the old ones only on `backup/13-4-pre-rebase-2026-12-10`; Task 0.4
  gains the 13.4 coupling (the 30-day window lockstep; `firstContribution` leaving `countAttributedForCode`), matching 13.4 v1.13.
  Row stays ready-for-dev.
