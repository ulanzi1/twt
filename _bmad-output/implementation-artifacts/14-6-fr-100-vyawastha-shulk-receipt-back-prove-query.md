---
baseline_commit: b734f382
---

<!--
PINNED: `b734f382` = `origin/main` (`git fetch origin` 2026-12-17, at authoring — Story 14.2 had just landed, records commit `b734f382`).
Authored in its OWN worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/14-6-back-prove`, branch
`story/14-6-vyawastha-shulk-receipt-back-prove-query` (cut from `origin/main`; upstream UNSET — push with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was ⛔ switched ([[feedback_commit_on_story_branch]],
[[feedback_shared_tree_branch_switch]]); peer worktrees were live (`14-5a-flip-owner-comments`, `3-14b-…`). Every claim below was traced at
`b734f382` on 2026-12-17 by read-only commands — by FUNCTION, ⛔ by line number: re-locate by name.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): on its MERITS,
every open decision below (DL1–DL9) is the AUTHOR's — PROVIDED the result stays NEUTRAL. The story builds a READ that returns FACTS about the
past; it changes ⛔ what a member is told, ⛔ what the Trust owes anyone, ⛔ who is paid, appeals or is shown a card. The questions that LOOK like
the Panel's — "does a day in the three months' grace count", "does a fee paid on the day of the accident count", "does a self-attested payment
count before the bank confirms it" — belong to the ACCIDENT-ASSISTANCE design (PRD §4.15 / FR-100: *"FR-100 carries only the forward-compat hooks
… reserved for v2/v3 design"*). ⚠ A field NAMED `paid` that is false on a grace day would decide the first of them by implementation just as
surely as one that is true — so the result's field is `inPaidYear` (DL3), the member sentence states what the records show and says the three
questions are ⛔ decided, and Task 0.5's Panel trigger is symmetric. ⛔ No Panel note is written.
⚠ ONE Panel-adjacent item is recorded, ⛔ addressed: PRD OQ-17 (receipt retention under RTBF; owner Trustee Panel + Legal counsel + DPO) stays
OPEN — this story pins what the BUILT anonymization leaves behind (AC6), as a tripwire an OQ-17 ruling may change.

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard.

NUMBERS (claimed by this file — "the next free AT THE COMMIT THAT TAKES IT"): decision `-601` (newest on every ref is `-600`; this story mints
ONE author-commit entry, Task 0.3); ledger letter: the next free `2026-12-17` letter at that commit (the creation line holds `j`); NO migration
(high-water `0240`); NO roster row (Task 0.6 says why); NO error code, OpenAPI entry or contract (DL5 = A); ONE deferred item `14.6-D-1` (the
three questions v2 owes) and a DATED LINE on the existing 3.13 DL10 undo item (⛔ a new `14.6-W1`). Re-check every one at the commit that takes
it ([[feedback_git_fetch_before_remote_reasoning]]).
-->

# Story 14.6: FR-100 Vyawastha Shulk Receipt Back-Prove Query — Replay-Derived Historical Proof Invariant `[PRIMITIVE]`

Status: done

## Story

As a future Durghatana Sahayata (v2) consumer needing accident-date eligibility evaluation,
I want a Vyawastha Shulk back-prove query that answers — for any settled past instant — whether that instant fell inside a membership year the
member's payments had paid for, from append-only records alone, with a proof I can re-check byte for byte,
so that a future-benefit decision is deterministic, audit-verifiable, and never subject to a later annotation of the past.

## 📜 Policy meaning (AI-10-1)

**This story introduces a predicate that a future benefit will gate on** — `inPaidYear` ("did this past moment fall inside a membership year
the member's payments had paid for"), the anchor of PRD §4.15 / FR-100. Nothing gates on it in v1 (no consumer exists; DL5 = A keeps it dark),
but the sentence is written NOW, because the code's definition is what a v2 reader will inherit.

**In the member's terms (proposed — BigDev confirms at Task 0.2, DL3):** *"For a moment in the past, the Trust's records can show whether that
moment fell inside a membership year your payments had paid for. A membership year starts on the day you had both joined and had your identity
confirmed; a payment made before that day counts from that day; a payment made after that moment is not counted. Whether a day in the three
months' grace, a payment made on the very day of an accident, or a payment the bank has not yet confirmed counts towards any benefit is NOT
decided here. Under the same rules, the same question about the same moment always gets the same answer."*

**Checked against the Niyamavali — read 2026-12-17 (the private corpus `docs/legal/niyamavali.md` in the main checkout, absent from worktrees BY
DESIGN — [[project_legal_corpus_private_repo_split]]; cited by section, ⛔ quoted): AGREES, with one gap.** §2.1 (the conditions of becoming a
member include identity verification and payment of the Vyawastha Shulk) agrees with "a year starts once you had joined and been confirmed".
§2.3 (annual renewal; a three-month grace after the renewal due date; a member leaves good standing only by failing to renew before that grace
runs out) means a grace day is a day the member is STILL in good standing — and PRD FR-1A agrees (*"a 3-month grace after expiry during which `is_active`
is preserved"*; *"If a member dies during `active_in_grace`, the claim is **eligible**"*). ⇒ `inPaidYear` is false on a grace day, so it is
⛔ a measure of "in good standing" or of "paid" in the §2.3 / FR-1A sense; the sentence says so by leaving grace undecided. (The v1.0 sentence — "grace
does not count", called "conservative" — DISAGREED with §2.3 and FR-1A and is withdrawn.) §8.4 (termination ends membership, not history; the
Trust preserves the historical record of financial transactions) supports a back-prove that survives a member's exit. ⚠ **THE GAP:** the
Niyamavali has ⛔ clause about an accident benefit (a search for Durghatana / accident finds only §5.1's death-cause example), so what counts for
THAT benefit is un-ruled — which is why the result is neutral. The Niyamavali is a rulebook, not ratified — it never blocks
([[feedback_niyamavali_rulebook_not_spec]]).

> **⭐ Code-review amendments (CR1, 2026-12-17) — the two paragraphs above are kept AS CONFIRMED at Task 0.2; these correct what they over-state.** Records only; ⛔ no behaviour changes, ⛔ no Panel note (nothing is disclosed or owed).
>
> **(a) The sentence over-claims one thing.** *"A payment the bank has not yet confirmed … is NOT decided here"* is true of BENEFITS, but `inPaidYear` itself already counts such a payment: the reader counts every receipt with `paid_at ≤ target`, and `paid_at` is the instant the member attested the UTR (`paymentInstantBasis: 'recorded_at_attestation'`) — so does a receipt stamped exactly AT the target. The member-facing reading is therefore: *"a payment is counted from the moment it was recorded; whether that is enough for any benefit is not decided here"*. The module header now says so; the sentence above stands as the one BigDev confirmed, and this note is its correction if it is ever shown to a member (Hindi: BigDev reads it first, [[user_bigdev_reads_hindi_member_copy]]).
>
> **(b) "AGREES" is firmer than the text.** Read §2.3 as *consistent with*, not *agrees*: the text says non-renewal within the grace "moves the member out of good standing per Part 3", which is ambiguous about the grace days themselves, and it does ⛔ not say a member leaves good standing "only" by failing to renew. The check also cites §2.1 for identity only; §2.1(c) (payment of the Vyawastha Shulk is a condition of admission) and §2.2 (a first signup is payment-upfront, no grace) bear on "a year starts at join + confirm" and on F10 ("Continue without paying", disclosed). The neutral result is robust to either reading of §2.3, and the Niyamavali blocks nothing.

## The sources this story builds on

- **PRD FR-1 + FR-100** (`_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`; FR-1: *"sufficient to back-prove, for any past date,
  whether a member was Vyawastha Shulk-paid"*) — the requirement. The FR-1 line carries a dated pointer (2026-12-13, `-587` item 4): *"was this
  member Vyawastha Shulk-paid on day D?" is answered by the membership-year fold as of D … ⛔ by one receipt's `valid_through`* (elided: the
  fold's definition over receipts with `paid_at ≤ D` and the `-585` anniversary grid).
- **PRD FR-1A** — grace preserves `is_active`; death in grace is eligible (the §2.3 reading above). **PRD OQ-17 / OQ-18** — retention under
  RTBF; the Durghatana posture. Both OPEN (no decision closes either).
- **Architecture §1.13 Hook 3** — "retain `paid_at`, `valid_through`, `amount`, `utr`, `payment_method` indefinitely … reconstruct, for any past
  date". It requires RETAINING `valid_through`, never reading it.
- **AR-67 / Story 3.6b** — the receipt table, `twt_app` GRANT SELECT + INSERT only. **Story 3.8 / 3.19** — the as-of renewal status and THE
  membership-year fold (`member/membership-year.ts`): anchor by `-585` (author-commit), built per `-587` (author-commit), Panel-confirmed by
  `-588` Q1 (`-585` items 1–3) and Q2–Q3 (the fold, `FOLD_RULE = '2026-12-13-588 Q2 A + Q3 A'`).
- **Story 1.3** — `events_log` and its append-only guard (the epic's named foundation); **Story 3.1** — the member stream, `getMemberStateAt`, the
  replay discipline (order by `event_version`; `occurred_at` is only the upper BOUND).
- **Test design:** `_bmad-output/test-artifacts/test-design-qa.md` P1-065 (*"FR-100 Vyawastha Shulk receipt back-prove query | Integration |
  DATA-3, FR-100 | Story 14.6"*) and DATA-3 (*"Vyawastha receipt RTBF collision (OQ-17) | 4 | Back-prove query CI gate (Story 14.6)"*); the
  wording *"Replay-derived historical eligibility query returns correct paid status for any past date in the corpus"* is from
  `_bmad-output/test-artifacts/test-design/TWT-handoff.md`.

## ⭐ THE INVARIANTS

1. **ONE fold, ONE per-member reader.** "In a paid year at D" is `deriveMembershipYear` / `foldPaidThrough` over inputs read by ONE per-member
   reader, `readMembershipYearInputs` (DL6) — ⛔ a second fold, ⛔ a second per-member reader. The renewal tick's batch scan
   (`selectRenewalCandidates`, `renewal-scheduler.ts`) is an EXISTING, deliberate second reader of the same three inputs (cross-tenant candidate
   discovery, Story 3.19) feeding the same `deriveMembershipYear`; the back-prove ⛔ uses it and this story ⛔ changes it.
2. **The past is not annotatable.** ⛔ no table, column, flag or admin path is an INPUT that can change what the query answers for a settled
   instant (the epic's (a)–(d), as DL1 reads them); each prohibition is a PIN with a leg that fails if it is crossed (AC3).
3. **Same question, same bytes — for a fixed `ruleVersion`, for a settled target.** The same `(member, targetAt)` returns a byte-identical result
   and digest on every call (AC4), for any target at or before the settle line (DL4). ⛔ nothing time-of-read, ⛔ nothing tick-dependent, ⛔ an
   order without a total tie-break goes into the answer. ⚠ A RATIFIED change to the fold (e.g. a future R7(C) ruling — `-588` "Not decided here")
   re-answers the past under a NEW `ruleVersion`; that is a stated limit on epic clause (c), recorded in `-601` (⛔ silent).
4. **A question that cannot be answered is refused, ⛔ answered "no".** An unknown member, a member of another Pariwar, a target that is not yet
   settled history: typed refusals (AC5). A wrong "no" is the one error a benefit decision cannot recover from.
5. **Facts, ⛔ eligibility.** The result says what the records show. It never says "paid" or "eligible", never decides grace, same-day or
   self-attestation (DL3). v2 rules on those, against these facts (`14.6-D-1`).
6. **Dark.** No route, contract, OpenAPI entry, admin screen or member surface (DL5). Merge is not go-live; there is nothing to go live.

## Found facts (traced 2026-12-17 at `b734f382`)

**F1 — The epic's event names do not exist, and most payments write no payment event.** The AC says the query replays `vyawastha_shulk.paid` and
`vyawastha_shulk.renewed`. The registry holds ONE payment event, `member.vyawastha_shulk_paid` (`packages/events/src/registry.ts`), and
`member/events.ts` says the vocabulary *"has no separate `vyawastha_shulk_renewed`"*; a renewal is that event with `kind: 'renewal'`
(`apps/api/src/modules/vyawastha-shulk/handlers.ts` `renewConfirm`). Further: (i) **a joining confirm from `lock-in` onward stores a receipt and
appends NOTHING** (`membership-year.ts` header; `claim/membership-check-read.ts` header: *"adds a receipt with ⛔ event"*); (ii) **with the
Pariwar's fee OPTIONAL (the default), a payer's joining Confirm appends `member.joining_submitted` — ⛔ `vyawastha_shulk_paid` — plus a receipt**
(`handlers.ts` confirm: `joiningEvent = feeRequired ? { kind: 'paid', … } : { kind: 'submitted' }`; the registry text for
`member.joining_submitted`: *"by 'Continue without paying', or by a payer's Confirm. NO payment fields"*); (iii) "Continue without paying" is the
one joining with ⛔ receipt. ⇒ **a replay of payment events cannot answer the question — the receipts table is the payment record, and the only
one.**

**F2 — The answer already exists, as-of, and is built.** `getMembershipYear(db, pariwarId, memberId, at: Date | null)` (`member/membership-year.ts`,
Story 3.19) reads (i) the member's `member.lock_in_entered` rows with `occurred_at ≤ at` (by `stream_id`, RLS-scoped — ⛔ explicit `pariwar_id`
predicate; `stream_id` is globally unique), (ii) `member_kyc_profiles.identity_verified_at`, kept only if `≤ at` (compared in TypeScript), (iii)
`vyawastha_shulk_receipts` with `paid_at ≤ at` ordered `(paid_at, receipt_id)` (explicit `pariwar_id` predicate on (ii) and (iii)), and folds
them with `deriveMembershipYear`: anchor `A = max(L, V)` (`deriveMembershipAnchor`, L = the lowest-`event_version` row), paid-through `P`
(`foldPaidThrough`). `deriveMembershipYear`, `deriveMembershipAnchor`, `foldPaidThrough` and `FOLD_RULE` are already exported.
`getVyawasthaShulkStatus` (`member/renewal-read.ts`) already says *"AC5: the future claim evaluator reads what was true at time-of-death; every
input is bounded by `at`"*. Callers of `getMembershipYear`: `renewal-read.ts`, the renewal tick (`at = null`), and
`apps/api/src/modules/vyawastha-shulk/handlers.ts` (as of the app-clock `now`). ⇒ **this story does not invent a reconstruction; it NAMES,
PROVES, FENCES and makes CHECKABLE what 3.19 built.** Say so plainly in the records — a reader of the epic text would expect a replay engine.

**F3 — `valid_through` is ⛔ read by this primitive.** `-587` item 4 (DL4 A) keeps a receipt's `valid_through` as written and bars every
renewal / status / validity path from reading it; it does ⛔ name a back-prove — `-601` extends the bar to it BY NAME (DL1). It is also computed
from the APP clock in the handler (`receipt-write.ts`: *"paid_at + 1 year (the handler computes it from the clock)"*) while `paid_at` is the DB
default — two clocks on one row. The existing AST fence `apps/api/tests/unit/receipt-valid-through-fence.test.ts` fails a `src` file that READS a
receipt's `validThrough` (naming the table alone is ⛔ a hit — `membership-year.ts` names it); the back-prove module must ⛔ import
`vyawasthaShulkReceipts`, and AC3 (d)(1) is what enforces that.

**F4 — What is, and is not, append-only (the three inputs).**
- (i) `events_log`: BEFORE UPDATE, BEFORE DELETE and TRUNCATE guard triggers (migration `0001`); grants SELECT + INSERT to `twt_app` AND
  `twt_service` (migration `0002`). No production writer supplies `occurred_at` (only test seeds back-date it, under `session_replication_role =
  'replica'`).
- (ii) `vyawasthaShulkReceipts`: GRANT SELECT + INSERT to `twt_app` ONLY (migration `0027`); ⛔ guard trigger — the owner / a superuser can UPDATE
  (the seed's `shiftMemberHistory` does `UPDATE … SET paid_at`). `paid_at` defaults to `now()` and `insertVyawasthaShulkReceipt` never sets it,
  BUT an explicit `paid_at` on INSERT is honoured (the seed does it; a future bank-time import would). Production writers: `insertVyawasthaShulkReceipt`
  (two call sites in `vyawastha-shulk/handlers.ts`); ⛔ production UPDATE / DELETE; ⛔ refund / reversal path. `packages/domain/src/test-utils/membership-year-seed.ts`
  INSERTs and UPDATEs receipts from inside `src/` (test-only; already allow-listed by the valid-through fence). Columns (10): `receipt_id,
  member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through, created_at`.
- (iii) `member_kyc_profiles.identity_verified_at` (V): ⚠ **NOT append-only.** The `0237` trigger: on INSERT an explicit value is honoured, else
  `now()`; on UPDATE write-once while verified (`COALESCE(OLD, NEW, now())`); set to `NULL` if the profile stops being verified; a CHECK ties it
  to that. `0024` grants `twt_app` SELECT / INSERT / UPDATE / DELETE on the table (a delete + re-insert would reset V; ⛔ production deleter
  found). **Production code CAN lower a profile:** `upsertMemberKycProfile` (`kyc/profile-write.ts`) is `INSERT … ON CONFLICT (member_id) DO UPDATE
  SET verificationStrength, trusteeVerified …` unconditionally, and three production calls pass `trusteeVerified: false` — `kyc.handlers.ts`
  (the DigiLocker callback, always `aadhaar_kyc` ⇒ V kept; and `manual`, `self_declared`, guarded by `pending-kyc` and
  `kyc.digilocker_profile_exists`) and `kyc-documents/handlers.ts` `submit` (`documents_uploaded`, guarded by `mode === 'signup'` /
  `pending-kyc`). ⇒ an un-verify is reachable ONLY before lock-in; the anchor needs L (lock-in, after `pending-kyc`), so for every D with
  `L ≤ D` the clear happened before D, and for `D < L` the anchor is null regardless of V — **no settled past answer moves.** What protects V is
  those handler GUARDS (⛔ an absence of writers), so DL8 pins the guards. `-587` Cost (2): *"If an undo of a wrong staff confirmation is ever
  built (3.13 DL10), it clears the date and its history is lost"* — the future un-verify AFTER lock-in is the real hazard.

**F5 — RTBF (Story 3.12) leaves the inputs alone.** `anonymizeMember` (`member/anonymize.ts`) overwrites `name_ciphertext`, `dob_ciphertext`,
`photo_ciphertext`, `aadhaar_masked_id` on the KYC profile — ⛔ `verification_strength`, ⛔ `trustee_verified`, ⛔ V; it never touches receipts;
the `members` row is RETAINED at `state = anonymized` (so `memberExists` stays true; 3.12 AC2: *"payment receipts … are retained"*), and the
stream gains only a `member.rtbf_anonymized` row. ⚠ **BUILT posture, ⛔ a ratified one:** PRD OQ-17 is OPEN (owner Trustee Panel + Legal counsel
+ DPO). No production code deletes a `members` row (the receipt FK's `ON DELETE CASCADE` is dormant).

**F6 — "Before `now()`" is NOT settled history: the commit-visibility race.** All three inputs are stamped with the WRITING TRANSACTION's start
time (`paid_at` and `occurred_at` default `now()`; the `0237` trigger uses `now()`, ⛔ `clock_timestamp()`), but a row becomes visible only at
COMMIT. A receipt transaction that starts at t0, a back-prove for target t0 + 200 ms read at t0 + 500 ms, the commit at t0 + 700 ms ⇒ a row with
`paid_at = t0 < target` appears AFTER the answer was given, and the same `(member, target)` changes. Reachable today: the joining Confirm, the
renewal Confirm and the identity check take the claim-intake advisory key, which the renewal tick holds across its reads and
append (each statement capped at 30 s, `RENEWAL_DEFAULT_STATEMENT_TIMEOUT_MS`; its `lock_timeout` caps only its own WAIT; the confirm sets ⛔
`lock_timeout`) — a waiting confirm commits seconds after its own `now()`. ⛔ database bound exists on transaction length
(⛔ `idle_in_transaction_session_timeout` set anywhere; PG 16 has ⛔ `transaction_timeout`). ⇒ a target is answered only at or before a SETTLE
LINE `date_trunc('milliseconds', now()) − H` (DL4); the residual — a writer transaction open longer than H — is recorded, ⛔ hidden. (The
repo has met the clock-domain cousin: `getCurrentMemberStates`' header on an app clock lagging the DB clock putting a `member.rtbf_anonymized`
event outside the window.)

**F7 — A caller with the wrong scope sees an EMPTY past.** A member id from another Pariwar, or a mistyped one, reads as no events / no profile /
no receipts — folded to `paidThrough: null, everPaid: false`: *indistinguishable from "never paid"*. `memberExists(db, pariwarId, memberId)`
(`member/read.ts`, Story 3.5) carries an EXPLICIT `pariwar_id` predicate, so it refuses another Pariwar's member even on a BYPASSRLS / superuser
connection. ⇒ the wrapper MUST probe first (invariant 4).

**F8 — Tick-dependence and fee-dependence: why the result carries ⛔ lifecycle state and ⛔ grace.** `getVyawasthaShulkStatus` takes grace from
the REPLAYED state (`active-in-grace`), which exists only because the renewal job appended `member.grace_entered` at the TICK's `occurred_at`
(job liveness; roster Row 67: the job is not deployed). And grace exists ONLY where the Pariwar's fee is required (`-585` item 3, confirmed by
`-588` Q1) — a per-Pariwar setting that changes over time (row `3-17a`) and is ⛔ an input here. ⇒ the result carries `paidThrough` and ⛔
grace date (DL3). `GRACE_END_OFFSET_DAYS = 91` is module-private TWICE (`renewal-read.ts` and `renewal-scheduler.ts`) — ⛔ touched unless DL3 = B.

**F9 — The payment instant is the member's, not the bank's.** `paid_at` is the server instant the member attested the UTR (`claim/fee-death-date.ts`;
its "PQ1 (b), open with the Panel" comment is STALE — `-473` Q2 B ruled that staff may use the bank's date for a DEATH claim, recorded with a reason
and audited, built in 6.39a under `-510` / `-511`; `chooseFeeDate` in `claim/fee-bank-date-read.ts` uses it only when STRICTLY earlier). The UTR is
*"NOT matcher-verified"* (`schema/vyawastha_shulk_receipts.ts`). `claim_fee_bank_dates` is a staff-recorded, correctable record — Panel-ratified
for death claims, and exactly the shape the epic's (b) describes; the back-prove ⛔ reads it and says so (`paymentInstantBasis:
'recorded_at_attestation'`). Bank time for an accident benefit is OPEN for v2 (`14.6-D-1`). The death-claim same-day ruling (`-473` Q1 B: a fee
recorded on the day of death counts as after it, `compareFeeCalendarDateWithDeathDate`) is ⛔ inherited.

**F10 — A member who never paid is a member with no receipt.** "Continue without paying" (Story 3.17, `-515` / `-524`) finishes joining with no
receipt; such a member answers `inPaidYear: false, reason: 'no_payment_by_target'` at every instant — correct as a fact, and a consequence for v2:
in a Pariwar where the fee is optional, "Vyawastha Shulk-paid" (FR-100) is a fact about SOME members. ⛔ papered over.

**F11 — Domain boundaries and helpers.** The domain package cannot import `@twt/events` (turbo cycle) or any contracts helper
([[project_contracts_domain_bundle_boundary]]). `addMembershipYears` / `addUtcDays` live in `membership-year.ts`; the calendar helper is
lockstep-pinned (`packages/validity-service/tests/membership-year-lockstep.test.ts`) — ⛔ a third copy. The ONE canonical-JSON serializer is
`canonicalJsonStringify` (`packages/domain/src/canonical-json.ts`, *"A SINGLE canonicalizer for every hash producer"*; it THROWS on a `Date` —
convert to ISO strings first); the 4.6 precedent hashes its output with `createHash('sha256')` (`validity-service/src/hash.ts`). Domain reads take
the CALLER's `Db` (the scoped transaction handle from `withPariwarScope` / `openScopeTx`); `db.transaction()` on that handle COMMITS the caller's
transaction and drops its `SET LOCAL app.pariwar_id` (documented in `attribution-code/allocate.ts`, `contribution/write.ts` and four others); on a
pool it gets an UNSCOPED connection (FORCE RLS ⇒ zero rows under `twt_app`; CI's superuser passes — footgun #56(a)).

**F12 — Precision.** `now()` and the stored timestamps carry MICROseconds; node-pg hands them back as JS `Date`s truncated to MILLIseconds. Today
`getMembershipYear` bounds L and receipts in SQL at µs (`lte`) and V in TypeScript at ms — two grains in one read — and a proof's ISO strings
drop the µs. ⇒ DL9 fixes one grain.

**F13 — No gate stops a dead export.** No `knip` / unused-export tooling; the FR-100 non-add scan (`fr-100-non-add.yaml`) matches `payout_destination*`,
`/payout-destinations`, `PayoutDestination` only. ⇒ the **"dark" guarantee needs its own pin** (AC7). `wasVyawasthaShulkPaidOn`, `proofDigest`
and "back-prove" have zero hits in code today.

## Build decisions — ANSWERED 2026-12-17: every ⭐ option, H = 24 hours (BigDev: *"all recommended"*; recorded in [`-601`](../../.decision-log.md#decision-2026-12-17-601))

**DL1 — What "replay-derived" means, given F1, and what `-601` supersedes.**
- ⭐ **(A) Read the append-only records the fold already reads, through the one fold; supersede the unmeetable wording by a dated author-commit
  decision.** `-601` names EVERY falling sentence of the epic's Story 14.6 (text unedited, `epics.md` annotated):
  - AC1's *"`wasVyawasthaShulkPaidOn(member_id, target_date) → { paid: boolean, receipt_refs[], valid_through, proof_provenance }`"* → the DL2 /
    DL3 / DL7 shape (`targetAt`; `inPaidYear`; `receiptRefs`; `paidThrough` for `valid_through`; `proof` + `proofDigest` for `proof_provenance`);
  - *"computed by replaying the member's `vyawastha_shulk.paid` + `vyawastha_shulk.renewed` events through `target_date`; current state column
    is not the source — event log is"* → the three append-only records through the one fold (the "current state column is not the source" half
    STANDS: ⛔ `members.state` is read);
  - *"the back-prove query reads events and reduces; replay is byte-deterministic"* → reads append-only records and folds; deterministic per
    invariant 3;
  - (d) *"eligibility computations that draw from anything other than event-replay-derived state"* → "from anything other than the append-only
    records named in AC3 (d), through the one fold";
  - (a) / (b) are READ as *"no such record is an INPUT to this primitive"* — they cannot forbid a record the Panel ratified (`claim_fee_bank_dates`,
    `-473` Q2 B) and the name regex of AC3 (a) is a tripwire, ⛔ a full check;
  - (c) holds per invariant 3, with its two stated limits (a fixed `ruleVersion`; a target at or before the settle line).
  `-601` also extends `-587` item 4's `valid_through` bar to the back-prove BY NAME.
  **Evidence that this is the author's to supersede** (applied per the template's §0 to the supersession itself): the epic text came from sprint
  change proposal 2026-05-27 ("pre-approved by BigDev"), the load-bearing clause is marked *"per user direction"*, and ⛔ decision ratifies Story
  14.6 (re-grep `.decision-log.md` at Task 0.1); precedents `-467` (14.3: epic / PRD text annotated, "Supersedes — no ratified text") and `-585`
  (PRD FR-1A anchor superseded by author-commit after a grep found no Panel ruling) ([[feedback_supersede_never_reinterpret]]).
  Cost: the epic's strictest clause is knowingly not met; V stays, fenced by DL8.
- (B) Make payments events: emit `member.vyawastha_shulk_paid` for every receipt so a replay is pure. Cost: changes the lifecycle's transition
  table and three producers, collides with 3.6b's "a receipt is a stand-alone durable fact", and the new events would feed the state machine.
- (C) Leave the epic wording and call it "satisfied". ⛔ Rejected — a false closure ([[feedback_closure_language_precision]]).

**DL2 — What the caller passes.**
- ⭐ **(A) An instant (`targetAt: Date`, millisecond grid).** The caller owns turning "the day of the accident" into an instant, and thereby decides
  same-day (F9). The epic's `target_date` becomes `targetAt`; the function keeps the epic's NAME `wasVyawasthaShulkPaidOn`.
- (B) An Indian calendar date converted inside. Cost: the story would choose a day boundary and so rule on same-day — invariant 5 forbids it; and
  IST-vs-UTC has already burned this repo ([[project_ist_vs_utc_test_date_window]]).

**DL3 — What the result says.**
- ⭐ **(A) A NEUTRAL field `inPaidYear` = `P(D)` exists AND `D < P(D)`**, where `P(D)` is the fold over inputs bounded by `D` (A(D) ≤ D always,
  since L and V are both bounded by D). Beside it, as FACTS: `everPaid` (any receipt ≤ D), `anchor` (A), `paidThrough` (P), `receiptRefs[]`, and
  a `reason` from this TOTAL table (exactly one row per input; precedence top to bottom):

  | everPaid(D) | A(D) | D vs P(D) | `reason` | `inPaidYear` |
  |---|---|---|---|---|
  | false | any | — | `no_payment_by_target` | false |
  | true | null | — | `payment_without_anchor` (paid, not yet both joined and confirmed by D) | false |
  | true | set | D < P | `in_paid_year` | true |
  | true | set | D ≥ P | `after_paid_year` (grace NOT judged) | false |

  (A set anchor with ≥ 1 payment always yields a non-null P — `foldPaidThrough`; a unit leg asserts it, and the code throws if violated.)
  ⛔ grace date in the result (F8): v2 adds `GRACE_END_OFFSET_DAYS` itself, IF it holds the "fee required at D" fact. The field is ⛔ named `paid`:
  a grace day is `inPaidYear: false`, which PRD FR-1A would still call active.
- (B) As (A) plus `graceWouldEndAt = P + 91 d`, documented as date arithmetic, ⛔ a record that grace applied (grace exists only where the fee was
  required at D, which is ⛔ an input). Cost: a v2 reader may treat it as the grace fact; Task 1.1 must then home `GRACE_END_OFFSET_DAYS` once in
  `membership-year.ts` and re-import it in BOTH `renewal-read.ts` and `renewal-scheduler.ts` (export from one module only — the member barrel
  star-exports all three; TS2308).
- (C) A field `paid` with grace counted, or ⛔ counted. Cost: decides FR-1A / §2.3's question for an accident benefit by implementation —
  that would need a Panel note (Task 0.5).

**DL4 — Refusals and the settle line (F6, F7).**
- ⭐ **(A) A typed result (`outcome: 'proved' | 'refused'`), never a thrown string and never `inPaidYear: false`:** `member_not_found` (the probe
  fails — F7); `target_not_settled` (`targetAt > date_trunc('milliseconds', now()) − H`, compared IN SQL on the caller's connection — ⛔ the app
  clock); `target_invalid` (not a `Date`, or not finite). A refusal carries ⛔ partial proof.
- **DL4′ — H, the settle margin:** ⭐ **(A) H = 24 hours** — an accident date is days old by the time anyone asks; every current writer is
  request-scoped (seconds). Residual, RECORDED in `-601`: a writer transaction open longer than H can still change a settled answer, and nothing
  in PG 16 bounds it. (B) H = a few minutes (above `lock_timeout` / `statement_timeout`). Cost: a long idle-in-transaction writer is unbounded, so
  the residual window is far wider relative to H. (C) H = 0 (`target < now()`). ⛔ Rejected — the F6 race breaks clause (c) today.
- (B for DL4) Answer `false` for all three. ⛔ fail-open for the one question that can deny a benefit.

**DL5 — Surface.**
- ⭐ **(A) Domain function + types only, exported from `@twt/domain`'s member barrel.** No route, contract, OpenAPI, admin read or permission;
  AC7 pins it.
- (B) A read-only admin route. Cost: a permission, an OpenAPI entry, a contract and a UI with no caller ([[feedback_no_premature_package]]).

**DL6 — One per-member reader (F2, F11).**
- ⭐ **(A) Extract `getMembershipYear`'s three reads into an exported `readMembershipYearInputs(db, pariwarId, memberId, at: Date | null)`**
  returning `{ lockInRows: LockInEnteredRef[], identityVerifiedAt, payments: MembershipPayment[] }`, where `LockInEnteredRef extends
  LockInEnteredRow { readonly eventId: string }` is a NEW type (`LockInEnteredRow` itself is ⛔ changed — `selectRenewalCandidates` and the 3.19
  unit tests build it as `{ occurredAt, eventVersion }`); `MembershipPayment` already carries `receiptId`. `getMembershipYear` becomes
  `deriveMembershipYear(await readMembershipYearInputs(…))`; the `at = null` form is preserved. A NEW exported pure
  `selectFirstLockIn<R extends LockInEnteredRow>(rows): R | null` (the lowest `eventVersion`) is called by BOTH `deriveMembershipAnchor` and
  `deriveBackProof`, so the proof never re-implements the selection — `deriveMembershipAnchor`'s RETURN shape is ⛔ changed (the 3.19 unit
  tests `toEqual` it exactly, and `deriveMembershipYear` spreads it into `MembershipYear`). The module-private `comparePayments` is exported
  (as is) so `deriveBackProof` orders `receiptRefs` with the SAME comparator — ⛔ a second one.
- (B) A second per-member reader in the new module. ⛔ Rejected — the day it drifts, "in a paid year at D" has two answers.

**DL7 — What the proof carries.**
- ⭐ **(A) The proof object + a digest.** `proof = { foldRule: FOLD_RULE, ruleVersion: 1, paymentInstantBasis: 'recorded_at_attestation',
  settleMarginHours: H, inputs: { lockInEvent: { eventId, eventVersion, occurredAt } | null, identityVerifiedAt, receipts: [{ receiptId, paidAt }]
  ordered (paidAt, receiptId) } }`; `proofDigest = createHash('sha256').update(canonicalJsonStringify(body)).digest('hex')` over `body = { targetAt,
  inPaidYear, reason, everPaid, anchor, paidThrough, receiptRefs, proof }` with every `Date` as an ISO-8601 UTC millisecond string — ⛔ a second
  canonicalizer, ⛔ any field that varies with the read (no read time, no connection id, no lifecycle state). A v2 consumer stores the digest and
  can re-derive and compare. Cost: the digest is a contract — any change to `FOLD_RULE`, the input set or H bumps `ruleVersion`.
- (B) Facts only, no digest. Cost: the consumer re-implements the comparison.

**DL8 — Fencing the inputs (F4).**
- ⭐ **(A) Pins, no migration:**
  - (i) a live leg: for `twt_app` AND `twt_service`, `has_table_privilege(…, 'UPDATE')` / `'DELETE'` and `has_any_column_privilege(…, 'UPDATE')`
    are FALSE on `vyawasthaShulkReceipts` and `events_log` (column-level grants are this repo's erasure pattern —
    [[project_append_only_guard_names_erasure_columns]]); recorded: the production LOGIN roles' direct grants are not visible from migrations, and
    the owner / superuser can still UPDATE receipts (⛔ guard trigger);
  - (ii) an AST source fence in the `apps/api` unit suite, modelled on `receipt-valid-through-fence.test.ts` (per-file / per-symbol allow-list
    that fails when an entry goes stale): ⛔ production file supplies `paidAt`, `occurredAt` or `identityVerifiedAt` on an insert / update;
    the receipt writers are exactly `insertVyawasthaShulkReceipt` and its two `handlers.ts` call sites; the callers of `upsertMemberKycProfile`
    are exactly the three of F4 (iii), and of `markKycTrusteeVerified` exactly one (`packages/domain/src/member/identity-validation.ts`) —
    named at the pin; ⛔ production `delete` of `member_kyc_profiles`;
    `src/test-utils/**` exempt BY NAME. The expected hits are WRITTEN INTO the test at the pin (run the scan first);
  - (iii) the `pending-kyc` GUARDS on `manual` and documents `submit` (what actually protects V): cite the existing `apps/api` tests that refuse
    each for a member past `pending-kyc` / with a DigiLocker profile, by file and test name — add a leg only where none exists;
  - (iv) write-once V: CITE `packages/domain/tests/integration/member/identity-verified-at.spec.ts` leg (b) — ⛔ duplicate it;
  - (v) a DATED LINE on the existing `deferred-work.md` item *"⛔ undo of a wrong identity confirmation (Story 3.13 DL10)"*: the undo would ALSO
    change the back-prove for every settled instant after the confirmation (`-587` Cost (2)); owner unchanged (NONE YET; BigDev assigns);
    trigger already MET (its 2026-12-12 Story 3.14 line). ⛔ a new `14.6-W1`.
- (B) A migration making V unclearable (e.g. a separate `identity_unverified_at`). Cost: reopens `-587` DL1 (C') for a path that does not exist.
- (C) Read V from `member.kyc_completed` events. ⛔ Rejected by `-587` DL1: the DigiLocker callback landing after the typed-in route leaves a
  verified profile with no such event.

**DL9 — One comparison grain (F12).**
- ⭐ **(A) Milliseconds, index-friendly:** `readMembershipYearInputs` bounds every input as `col < $at + interval '1 millisecond'` (equal to
  "≤ at at ms grain" for a ms-grid `at`), V likewise in SQL or by `truncMs(V) ≤ at` — ONE grain for L, V and receipts; the settle line is
  `date_trunc('milliseconds', now()) − H`. This changes `getMembershipYear` only for an L or receipt row stamped after `at` but within the same
  millisecond (e.g. `at` + 0.5 ms): today EXCLUDED (`lte` at µs), now INCLUDED — as V already is (node-pg truncates to ms, then `≤ at` in
  TypeScript). Recorded in AC9 with its own leg; the 3.19 specs (millisecond instants) pass unchanged.
- (B) Keep µs in SQL and ms for V. Cost: a re-derivation from the proof (ms ISO strings) can disagree with the read at sub-ms; the boundary leg
  cannot be built.

## Acceptance Criteria

**AC1 — The query and its result (epic AC1 as DL1 maps it).**
- **Given** a handle inside the caller's Pariwar-scoped transaction (`withPariwarScope` / `openScopeTx` — the function opens ⛔ transaction of
  its own, F11), a member id and a settled `targetAt`
- **When** `wasVyawasthaShulkPaidOn(db, pariwarId, memberId, targetAt)` runs
- **Then** it returns `{ outcome: 'proved', inPaidYear, reason, everPaid, anchor, paidThrough, receiptRefs[], proof, proofDigest }` (DL3, DL7),
  computed by `readMembershipYearInputs` + `deriveMembershipYear` over inputs bounded by `targetAt` (DL9 grain); ⛔ `members.state` or any
  "current" column is read; ⛔ a receipt's `valid_through` is read; ⛔ grace is judged.
- **And** with the margin in place, snapshot consistency across its statements does not matter: every row stamped at or before a settled target
  committed (barring the DL4′ residual) before any statement ran — so ⛔ "one snapshot" is claimed or needed.

**AC2 — One fold, one reader (invariant 1).**
- **Given** DL6 = A **Then** the 3.19 unit tests (`packages/domain/tests/member/membership-year.test.ts`, `renewal-read.test.ts`) and live specs
  (`packages/domain/tests/integration/member/renewal-membership-year.spec.ts` incl. its AC7 (d) leg for `at = null`,
  `identity-verified-at.spec.ts`) pass UNCHANGED, and `typecheck` stays green (no 3.19 literal changes — `LockInEnteredRow` untouched).
- **And** a LIVE leg against an INDEPENDENT oracle: every corpus `(member, target)` carries a HAND-COMPUTED expected `paidThrough` / `reason`
  in the spec's table, and `wasVyawasthaShulkPaidOn` must equal it. (Comparing with `getMembershipYear` is near-tautological after DL6 — the same
  reader and fold — and proves only that target and scope pass through; keep it as a cheap extra leg, ⛔ the proof of correctness.)

**AC3 — The four prohibitions are pins, not intentions (epic (a)–(d) as DL1 reads them).**
- (a) **Tripwire — no retroactive annotation table:** a test over `information_schema` fails if a table or column name matches
  `/(vyawastha|shulk|receipt|membership_year|paid_through).*(override|annotation|adjust|correction|waiver)|(override|annotation|waiver).*(vyawastha|shulk|receipt)/i`
  (zero hits today across `migrations/*.sql` and the schema); it must POSITIVELY match a seeded fixture name so it cannot pass vacuously
  ([[feedback_stub_must_call_not_transcribe]]). It is a tripwire: it does ⛔ match `claim_fee_bank_dates` — (d) is the real protection.
- (b) **No admin-mutable flag on a past receipt:** the receipts table's column set is pinned to the 10 columns of F4 (ii); DL8 (i) and (ii).
- (c) **No path where the same `(member, settled target)` varies** — AC4.
- (d) **Allowed inputs, exactly:** (1) an import allow-list for the new module (`./membership-year.js`, `./read.js`, `../canonical-json.js`,
  `node:crypto`, `drizzle-orm` (`sql` only — the settle-line read), `../ids/index.js` and the `Db` type (type-only) — nothing else; ⛔ any
  `schema/*` import); (2) a LIVE leg that wraps the `pg` client, records the SQL text of
  every statement `wasVyawasthaShulkPaidOn` issues, and asserts the tables touched ⊆ {`members`, `events_log`, `member_kyc_profiles`,
  `vyawastha_shulk_receipts`} with `events_log` filtered to `member.lock_in_entered` — ⛔ `claim_fee_bank_dates`, `claim_membership_checks`,
  `member_withdrawals`, any `*_overrides`, or `members.state`; (3) a negative control: the same assertion FAILS on a fixture query naming
  `claim_fee_bank_dates`. ⚠ A file scan of the new module alone is vacuous (it names no table); any source scan strips comments first
  ([[project_source_pin_first_occurrence_comment_trap]]).

**AC4 — Determinism (epic's 100-replay test; invariant 3; F4, F6).**
- **Corpus** (seeded through `seedMembershipYearMember`, extended only where named): no payment ("Continue without paying" — `payments: []`) ·
  paid-unconfirmed (`identityVerifiedAt: null`) · confirmed-then-paid · prepaid ×2 · paid-in-grace · paid-after-lapse · a payer's Confirm with the
  fee OPTIONAL (`joining_submitted` + receipt, F1 (ii)) · anonymized (AC6) · two receipts on the SAME instant with EXPLICIT `receipt_id`s inserted
  in REVERSE id order (extend the seed or a raw INSERT) · TWO `member.lock_in_entered` rows with a tied `occurred_at` (raw INSERT under
  `session_replication_role = 'replica'`) · a receipt with a microsecond-bearing `paid_at` (DL9); and for each, targets: before join, at each
  boundary ±1 ms, mid-year, in grace, after lapse — all at or before the settle line (shift history with `shiftMemberHistory`, ⛔ the machine
  clock — [[project_ist_vs_utc_test_date_window]]).
- **Pure 100×:** `deriveBackProof(inputs, t)` + its digest, 100 runs per `(member, target)` (the 4.6 `determinism.test.ts` precedent), byte-
  identical. **Live:** each `(member, target)` ≥ 3 sequential calls; for a subset, 100 calls via `Promise.all` over a dedicated pool of ≤ 8
  connections, each in its own scoped transaction (⛔ 100 connections — the test DB's `max_connections` is 100 and `ci:local` runs ~20
  packages at once). Byte-identical result and digest. **Any variance fails the build.**
- **And** after APPENDING a later payment / later lock-in / later profile update, every settled answer before the appended row's instant is
  byte-identical; physical insert order changes nothing; tied receipts order by `receipt_id` in `receiptRefs` and leave `inPaidYear` /
  `paidThrough` unchanged under any permutation (both count — 3.19's G_2 leg).
- **And the race leg (DL4′):** connection 1 opens a transaction, inserts a receipt (`paid_at` = its `now()` = t0) and HOLDS. (i) CONTROL — the
  race is real: on connection 2, `readMembershipYearInputs` + `deriveBackProof` for target t0 + ε (bypassing only the settle check — ⛔ a test
  seam in the public function, which keeps H fixed so the digest stays a contract) answer before connection 1 commits and DIFFER after it
  commits. (ii) FENCE: `wasVyawasthaShulkPaidOn` for the same target REFUSES `target_not_settled` before and after the commit. Both halves are
  required; (i) alone proves the hazard, (ii) alone is trivial.
- ⚠ **Mutants — say which were applied, and ⛔ "proven RED" for any that were not**
  ([[feedback_say_proven_red_only_for_legs_actually_mutated]]): (1) `Date.now()` in the proof → the digest leg; (2) tie-break dropped — remove
  BOTH the SQL `ORDER BY … receipt_id` AND the `comparePayments` tie (either one alone stays green: heap order and the other sort hide it) → the
  reverse-id tied-receipt leg; (3) receipts bounded by `created_at` instead of `paid_at` — EQUIVALENT on production-written rows (`created_at =
  paid_at`, one transaction), so seed `paid_at ≤ target < created_at` and assert the EXPECTED value (⛔ self-consistency only); (4) margin
  removed → the race leg.

**AC5 — Refusals (invariant 4; F6, F7).**
- `member_not_found`: (1) a never-existing uuid; (2) a REAL member of ANOTHER Pariwar, `pariwarId` argument = this Pariwar — run under the
  `twt_app` scope AND as superuser, so the explicit `pariwar_id` predicate (⛔ RLS alone) is what is proven; (3) right `pariwarId` argument but
  `app.pariwar_id` set to another Pariwar, under the `twt_app` role (RLS refuses; record that a superuser would answer). None returns
  `inPaidYear: false`.
- `target_not_settled`: read `s = date_trunc('milliseconds', now()) − H` in the same transaction; `targetAt = s` proves, `s + 1 ms` refuses.
- ⭐ **CR1 amendment (code review 14.6, round 2 — `12f26ea7`; the text above is kept as written):** a FINITE `Date` outside years 0001–9999 is refused
  BEFORE any SQL — year ≥ 10000 ⇒ `target_not_settled` (the future), year < 0001 ⇒ `target_invalid` — because `toISOString()` gives the expanded
  `±YYYYYY-…` form there and `::timestamptz` rejects it (`22009` / `22007` / `22008`), a thrown error that aborts the caller's transaction. DL4's
  "`target_invalid` = not a finite `Date`" is therefore WIDER in code than in `-601` item 5. ⛔ The settle margin, the fold and the result are unchanged.
  The ONE reader (`readMembershipYearInputs`) refuses the same instants with a `RangeError`.
- `target_invalid`: `NaN` date, non-`Date`, `±Infinity`. ⛔ A refusal carries a partial proof.
- `deriveBackProof` THROWS (a programming error, ⛔ a refusal) on any input stamped after `targetAt` — the bound lives once, in the reader.

**AC6 — RTBF and OQ-17 (F5).**
- **Given** a member with a verified identity, receipts and a lock-in, answered at several settled targets **When** the member is anonymized by the
  domain path (`anonymizeMember` + `projectMemberState(withdrawn → anonymized)` with the fake KMS — follow
  `packages/domain/tests/integration/member/rtbf-anonymize.spec.ts` for the `anonymizeMember` + projection CALLS only — that spec runs in a
  BEGIN / ROLLBACK envelope, while the seed and `shiftMemberHistory` COMMIT on a pool, so this leg commits, and projects the member to
  `withdrawn` first (the seed's states exclude it); the legality check lives in the API) **Then** every earlier answer and digest
  is byte-identical, and a settled target AFTER the anonymization is also answered (`memberExists` stays true; shift history to settle it).
  The test name and the story say **"pins what is BUILT — a tripwire an OQ-17 ruling may change"**; PRD OQ-17 gets a dated pointer: still OPEN,
  ⛔ addressed by this story.

**AC7 — Dark (invariant 6; F13).**
- An AST unit test in the `apps/api` source-pin suite (modelled on `receipt-valid-through-fence.test.ts`) fails if any file under `apps/*/src`,
  `packages/contracts`, or `openapi/v1.yaml` names `wasVyawasthaShulkPaidOn`, `proofDigest` or the back-prove module (zero hits today); a second
  pin that the function IS exported from the domain member barrel. The FR-100 non-add scan stays green.

**AC8 — The records say what was built (closure language).**
- `epics.md`: a dated annotation under Story 14.6 (text unedited) listing DL1's mappings and **"no replay engine was built because none was
  needed (3.19's fold)"**. PRD: dated pointers on FR-100's "reconstructable" line, OQ-17 (still OPEN, ⛔ addressed) and OQ-18 (the three v2
  questions → `14.6-D-1`). Architecture Hook 3: a dated pointer (retained; ⛔ read by the back-prove).
- The closure sentence: *"Closed by Story 14.6: the back-prove query, its proof and its pins. Not met — superseded by `-601`: the event replay
  of clause (d) and AC1's event names, `valid_through` field and `target_date`. Not addressed: OQ-17 (Panel + Legal counsel + DPO); OQ-18.
  Deferred: `14.6-D-1` (grace, same-day, self-attestation / bank time — the accident-assistance design's); the 3.13 DL10 undo (dated line)."*

**AC9 — Nothing 3.19 or 3.8 did changes, except the one named grain change.**
- The renewal-status wire payload, the renewal tick (`at = null`), the validity payload, `apps/api/src/modules/vyawastha-shulk/handlers.ts`'s
  call and every existing spec are unchanged. The ONE deliberate change is DL9's grain (an L or receipt row stamped after `at` but within the
  same millisecond, e.g. `at` + 0.5 ms, is now INCLUDED, as V already is) — its own leg. `pnpm lint`, `typecheck`, the domain unit suite and `ci:local` (live-DB legs included) are green on the tip
  ([[index_ci_and_db_tests]]).

## Tasks / Subtasks

- [x] **Task 0 — Preflight (records only; ⛔ code before 0.3)** (AC: 8)
  - [x] 0.1 Re-read live: `git fetch origin`; `origin/main` tip; newest decision (`-600` at authoring ⇒ `-601`); re-grep that ⛔ decision ratifies
    Story 14.6 (DL1's evidence); migration high-water (`0240`; none needed); roster newest row (71); the next free ledger letter;
    `git branch --show-current` before every commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 BigDev answers DL1–DL9 and DL4′ (H) (one question round; the ⭐ options as put). Record verbatim here and in `-601`. Re-rank after
    any validate finding that adds a runtime check ([[feedback_re_rank_options_after_validate_findings]]).
  - [x] 0.3 Commit decision `-601` ALONE, FIRST ([[feedback_governance_commits_precede_implementation]]): author-commit — DL1–DL9 + H; the
    supersession list of DL1 with its evidence; the extension of `-587` item 4's bar to the back-prove by name; invariant 3's two limits (fixed
    `ruleVersion`; the settle line, and the residual beyond H); "Not decided here": grace, same-day, self-attestation / bank time, OQ-17, OQ-18,
    any `v1_only` flip owner. "Supersedes": the epic's Story 14.6 sentences listed in DL1 — ⛔ any ratified clause.
  - [x] 0.4 Niyamavali read — done 2026-12-17 at validation, against the NEUTRAL sentence; result in the Policy-meaning note. Re-attest at 0.2 if DL3 or the
    sentence changes ([[feedback_record_unattested_no_backfill]] — ⛔ carry a result over a new sentence).
  - [ ] 0.4b ⚠ **UN-ATTESTED (code review 14.6 round 2):** `-602` CORRECTS the member sentence (a payment counts from the instant it was recorded, a
    bank-unconfirmed one included). The Niyamavali read of 0.4 was made against the OLD sentence and is ⛔ carried over the new one — the corrected
    sentence has ⛔ been re-read against the Niyamavali, and BigDev has ⛔ read it (nor its Hindi). The primitive is dark and the Niyamavali blocks
    nothing; this is owed BEFORE the primitive stops being dark (`14.6-D-1`'s consumer).
  - [x] 0.5 Panel note: ⛔ written while the result stays neutral (§0). It WOULD be written — from the template, one question, THE ONE FACT first,
    Hindi shown to BigDev first ([[user_bigdev_reads_hindi_member_copy]]) — if BigDev wants the result to say whether a grace day counts (EITHER
    way — DL3 (C)), to rule same-day or self-attestation, or to close OQ-17.
  - [x] 0.6 Dispositions: roster — no new row (nothing deployed, nothing gates; Rows 67 / 71 untouched); `deferred-work.md` — NEW `14.6-D-1`
    (the three v2 questions; owner UNASSIGNED, trigger: the accident-assistance design starts) and the DATED LINE on the 3.13 DL10 undo item
    (DL8 (v)); epics / PRD / architecture annotations (AC8); `14.5-N1` unchanged (this story gives the `v1_only` flip no owner either).
- [x] **Task 1 — One reader, one grain (DL6, DL9)** (AC: 2, 9)
  - [x] 1.1 `membership-year.ts`: add `LockInEnteredRef`, `MembershipYearInputs`, exported `readMembershipYearInputs(db, pariwarId, memberId, at)`
    (selects `event_id` too; DL9 grain on all three bounds; the events read keeps RLS + `stream_id` — `memberExists` supplies the explicit
    tenant check upstream); `getMembershipYear` = the composition; export `selectFirstLockIn` (used by `deriveMembershipAnchor`) and
    `comparePayments`. ⛔ change `LockInEnteredRow`, `deriveMembershipAnchor`'s return shape, `selectRenewalCandidates` or `renewal-read.ts`. Add to the header: *"whoever changes the fold bumps the back-prove's
    `ruleVersion`"*. (Only if DL3 = B: home `GRACE_END_OFFSET_DAYS` here and re-import it in `renewal-read.ts` AND `renewal-scheduler.ts`.)
  - [x] 1.2 Run the 3.19 unit + live specs and `typecheck` unchanged (AC2) BEFORE adding anything; add the DL9 grain leg.
- [x] **Task 2 — The primitive (DL2, DL3, DL4, DL7)** (AC: 1, 4, 5)
  - [x] 2.1 New `packages/domain/src/member/vyawastha-shulk-back-prove.ts`: pure `deriveBackProof(inputs, targetAt)` (throws on an input after
    `targetAt`; the DL3 reason table; `receiptRefs`; `proof`), pure `digestProof` (`canonicalJsonStringify` + `node:crypto` sha256, Dates as ISO
    ms strings), and `wasVyawasthaShulkPaidOn(db, pariwarId, memberId, targetAt)`: validate `targetAt` → ONE SQL read of the settle line on `db`
    → `memberExists` → `readMembershipYearInputs` → `deriveBackProof`. ⛔ `db.transaction()`, ⛔ lifecycle state, ⛔ `valid_through`, ⛔ bank
    dates, ⛔ `Date.now()` / `new Date()` without an argument, ⛔ a `schema/*` import.
  - [x] 2.2 Export from `member/index.ts` (check for a TS2308 ambiguous re-export). Types: `BackProveResult` (discriminated union),
    `BackProveReason`, `BackProveRefusal`, `BACK_PROVE_SETTLE_MARGIN_HOURS` (= H).
  - [x] 2.3 Use `addMembershipYears` / `addUtcDays` from `membership-year.ts` — ⛔ a third calendar helper.
- [x] **Task 3 — Unit tests (pure)** (AC: 1, 4, 5) — `packages/domain/tests/member/vyawastha-shulk-back-prove.test.ts`: every row of the DL3
  table (a `satisfies Record<BackProveReason, …>` map so a new reason fails to compile); anchor + payment ⇒ non-null P; boundary ±1 ms;
  target before anchor; input-after-target throws; tied receipts under permutation; the 100× determinism run; digest stability (3 shuffles ⇒
  same digest) and sensitivity (each field flips it); ⛔ `valid_through` in the proof.
- [x] **Task 4 — Live-DB spec** (AC: 2, 3d, 4, 5, 6) — `packages/domain/tests/integration/member/vyawastha-shulk-back-prove.spec.ts`,
  `describe.skipIf(!hasDatabase)`
  - [x] 4.1 The corpus × target sweep; the ≤ 8-connection concurrent subset; later-append and physical-order invariance; the race leg (AC4).
  - [x] 4.2 The AC2 equivalence leg; the AC3 (d) SQL-capture leg + negative control.
  - [x] 4.3 Refusals — the three `member_not_found` shapes (twt_app and superuser as AC5 says); the settle boundary; invalid targets (AC5).
  - [x] 4.4 RTBF leg (AC6). ⚠ Each leg calls the REAL function — ⛔ a stub that re-states the rule.
  - [x] 4.5 Run on a dedicated container ([[index_ci_and_db_tests]]); read instants from the DB, ⛔ the machine clock.
- [x] **Task 5 — The pins** (AC: 3, 7)
  - [x] 5.1 `apps/api` AST fences (AC7; DL8 (ii)) — run each scan at the pin FIRST and write the expected hits in; the fence lives in `apps/api`,
    the domain suite never runs it ([[project_source_fence_lives_in_api_unit_suite]]).
  - [x] 5.2 Domain: the import allow-list (AC3 d), the schema tripwire with its positive control (AC3 a), the column pin (AC3 b), the live grant
    leg (DL8 (i)); cite the guard tests and the write-once leg (DL8 (iii), (iv)).
  - [x] 5.3 ⚠ Mutation pass: the four AC4 mutants + each pin's protected thing — mutate, watch it go red, revert, `diff` clean; record which.
- [x] **Task 6 — Records** (AC: 8) — epics / PRD (FR-100, OQ-17, OQ-18) / architecture annotations; `deferred-work.md` `14.6-D-1` + the 3.13
  DL10 dated line; ledger (the next free letter); story Change Log.
- [x] **Task 7 — Gates** (AC: 9) — ⚠ **dated to `eb86012b`; re-gated at the PR tip by GitHub's `ci.yml` (ADR-0047 cl.1 — the PR run at the EXACT tip, `scripts/land.sh`), ⛔ by `ci:local` (advisory since ADR-0047) — see the landing records.** — `pnpm lint`, `pnpm typecheck`, domain + api unit suites, `ci:local` on the tip with the live-DB job; ⛔ claim
  green from a partial run.

### Review Findings

> `bmad-code-review` 14.6 — 2026-12-17, branch diff `main...83c1cf2c` (code `eb86012b`, records `83c1cf2c`), `review_mode: full`. Three layers (Blind Hunter 22, Edge Case Hunter 7, Acceptance Auditor 5 = 34 raw; overlaps merged). Severities re-rated AFTER reading the code, not taken from the layers. The §0 Panel gate was applied to every candidate: ⛔ none is `decision_needed` — each is the reviewer's own call (no change to what a person is told or owed). The mutation/CI numbers in the Dev Agent Record were NOT re-run by this review.

- [x] [Review][Patch] (medium) A finite `Date` outside years 0001–9999 throws a raw Postgres error out of the caller's scoped transaction instead of a typed refusal — `target.toISOString()` yields `+275760-…` / `-000002-…`, and `::timestamptz` rejects it (the auditor ran the casts on the live container: `+275760-09-13`, `+010000-01-01`, `-005000-01-01`, `0000-01-01` all fail). The throw aborts the caller's tx (25P02). Guard BEFORE the SQL: a year ≥ 10000 is `target_not_settled` (it is in the future), a year < 0001 is `target_invalid`; add both to the AC5 refusal legs (they cover only NaN, ±Infinity, string, number, null). Same hazard in `msGrainBound` (reader called directly). [packages/domain/src/member/vyawastha-shulk-back-prove.ts:204] (blind+edge+auditor)
- [x] [Review][Patch] (medium) The writers fence claims "no production code back-dates an input" but cannot see: a non-literal payload (`const row = { occurredAt }; …values(row)`, `.set(patch)`, a spread of an identifier — `literalKeys` returns `[]`), a computed key (`{ ['paidAt']: d }`), schema-qualified / quoted-schema SQL (`UPDATE public.events_log …`, `INSERT INTO "public"."events_log"`) and `TRUNCATE`. The header discloses only the aliased-import / interpolated-table / table-in-variable blind spots. No production site has these shapes today (grep: none). Treat a non-literal `.values/.set` argument on the three tables as UNANALYSED and require it to be pinned (or fail), widen `SQL_WRITE` to an optional schema prefix and `truncate`, handle computed keys, and add the undisclosed blind spots to the header with positive controls. [apps/api/tests/unit/back-prove-input-writers-fence.test.ts:100,119] (blind+edge)
- [x] [Review][Patch] (low) Two comments assert more than the code or the tests back. (a) The pin comment says every `upsertMemberKycProfile` caller "is guarded to pending-kyc (DL8 (iii))": `manual` checks `state !== 'pending-kyc'`, `kyc-documents#submit` has its `mode` guard, but `callback` has NO member-state check (only the transaction's `pending` status, set at `initiate`) and no leg pins it. (b) `getMembershipYear`'s JSDoc says "V is write-once", which the fence header itself contradicts (the upsert can lower a profile and clear V before lock-in). Reword both to what is true; the reachability question for (a) is deferred (14.6-CR1-W2). [apps/api/tests/unit/back-prove-input-writers-fence.test.ts:185; packages/domain/src/member/membership-year.ts:231] (blind+edge)
- [x] [Review][Patch] (low) The dark fence scans only `<pkg>/src`: `apps/mobile` has no `src/` (its code is `app/`, `components/`, `lib/`), so a mobile read of a `proofDigest` field passes. The name list is camelCase function names only — no snake_case wire spelling (`proof_digest`, `in_paid_year`, `receipt_refs`; the repo's payloads and OpenAPI are snake_case), and the OpenAPI comment strip (`/(^|\s)#.*$/`) removes everything after any ` #` including inside a description. Add `apps/mobile/{app,components,lib}` to the walk (+ a "the scan covers it" control, as for contracts), the snake_case spellings, and strip only whole-line YAML comments. (`apps/mobile` has no `@twt/domain` dependency, so this is a wire-field blind spot, not an import path.) [apps/api/tests/unit/back-prove-dark-fence.test.ts:19-21,29,67] (blind+edge+auditor)
- [x] [Review][Patch] (low) The member sentence and header say a payment "the bank has not yet confirmed" is NOT decided here, but the reader counts every receipt with `paid_at ≤ target` and `paid_at` is the UTR ATTESTATION instant — so `inPaidYear: true` already counts an unconfirmed payment (and a receipt stamped exactly at the target). It is disclosed by `paymentInstantBasis: 'recorded_at_attestation'`, `receiptRefs` and `14.6-D-1`, but the sentence over-claims. Reword the header and the member sentence to "a payment is counted from the instant it was recorded; whether that is enough for any benefit is not decided" — wording only, ⛔ no behaviour change, no Panel note (nothing is disclosed or owed). [packages/domain/src/member/vyawastha-shulk-back-prove.ts:9-12; story §In the member's terms] (blind+auditor)
- [x] [Review][Patch] (low) AC4 says every corpus member is asked: before join, each boundary ±1 ms, mid-year, in grace, after lapse. `CORPUS` omits: before-join for "paid in grace", "paid after a lapse", the optional-fee payer, "confirmed then paid" and the tied lock-in members; the ±1 ms boundary of the optional-fee payer's first payment; a grace target for several members. The hand oracle is independent and the boundaries that exist are real — this is a coverage shortfall against the AC text, not a vacuous test. Add the missing targets. [packages/domain/tests/integration/member/vyawastha-shulk-back-prove.spec.ts:59] (auditor)
- [x] [Review][Patch] (low) The Niyamavali check is stated more firmly than the text supports: the story reads §2.3 as "a member leaves good standing ONLY by failing to renew before that grace runs out" (the text: "non-renewal within grace moves the member out of good standing per Part 3"), cites §2.1 for identity only (omits §2.1(c) — payment as an admission condition — and §2.2, first signup mandatory-upfront), and heads the check "AGREES". Soften to "consistent with" and name §2.1(c)/§2.2. The neutral sentence is robust to either reading; the Niyamavali is NOT ratified and blocks nothing. Records only. [story §In the member's terms] (auditor)
- [x] [Review][Defer] (low-medium) `readMembershipYearInputs`' `events_log` read filters `stream_id` + `event_type` with NO explicit `pariwar_id` predicate (the profile and receipt reads have one); a caller on a BYPASSRLS connection that skips `memberExists` gets another Pariwar's lock-in rows with V and payments empty. Pre-existing in 3.19's `getMembershipYear` — the back-prove is protected by its `memberExists` probe and tested on a superuser connection; what 14.6 changed is that the reader is now a public export. Deferred, pre-existing: 14.6-CR1-W1. [packages/domain/src/member/membership-year.ts:195-205]
- [x] [Review][Defer] (low, reachability UNPROVEN) `kyc.handlers.ts#callback` completes a still-`pending` KYC transaction with no member-state check; after a manual fallback and lock-in, a late callback could call `upsertMemberKycProfile` — which clears V if the provider reports a non-verified strength. Not traced to a provider that can return one. Pre-existing code (unchanged by 14.6); deferred, pre-existing: 14.6-CR1-W2. [apps/api/src/modules/kyc/kyc.handlers.ts:257]
- [x] [Review][Defer] (policy, recorded) After erasure (`anonymizeMember`) the back-prove still answers for the member: receipts, ids, `eventId` and V remain; there is no refusal reason for an erased member. Already pinned by the RTBF leg as "a tripwire an OQ-17 ruling may change" and dark; deferred, pre-existing and recorded: 14.6-CR1-W3. [packages/domain/tests/integration/member/vyawastha-shulk-back-prove.spec.ts]

Dismissed (16, noise or by design — not written as items): the digest carries no member id (the answer, not the identity, is what it binds; every non-empty past is bound by receipt/event ids, and the empty past is the same fact for everyone); `settleMarginHours` / `paymentInstantBasis` inside the digest (DL7 — "the inputs and the rules"; the version bump is the recorded remedy); DL9's ms-grain bound moving existing `at`-bounded callers by sub-millisecond (decided in `-601`, tested; the two non-null callers pass a JS `now`); non-monotonic first-lock-in under skew (3.19's selection, pre-existing); the five reads not one snapshot (the 24 h margin and its residual are recorded in `-601`); integration-test order and un-cleaned seed data; brittle `captured.length === 5` and `=== 24` counts (the pin IS the point); the table parser's weaker shapes; tests restating the rule; the widened public surface (DL6, by design); the `@twt/domain/src/test-utils` deep import; duplicated `listSources`; unverified `typescript` devDependency (it resolves); `member_not_found` on an unscoped handle (by design, tested); digest round-trip hardening and no mechanical link between the fold and `BACK_PROVE_RULE_VERSION` (documented, covered by the live oracle); type-name coverage in the dark fence (a result can only be obtained by calling the function, which is fenced).

#### Review Findings — round 2 (the review of the CR1 patch delta, `83c1cf2c..22bc044a`)

> `bmad-code-review 14.6` round 2 — 2026-12-17, delta `83c1cf2c..22bc044a` (code `6842d6a4`, records `22bc044a`), `review_mode: full`. Blind 16, Edge 13 (no ReDoS; the guard's edges and ordering CONFIRMED), Auditor 7 ranked + records section = ~36 raw. The Auditor confirmed all 7 round-1 patches present and none violating an AC / DL1–DL9; the findings below are what the patches left or introduced. §0 applied again: ⛔ no `decision_needed`. Verified by me before rating: `events_log.pariwar_id` IS `NOT NULL` (`events_log.ts:93`); both KYC providers hard-code `verificationStrength: 'aadhaar_kyc'` (`fixture.ts:34`, `digilocker/mapper.ts:94`); the story's DL8 numbering is (iii) = the pending-kyc guards, (iv) = write-once V (lines 327, 498); `openapi/v1.yaml` has ZERO `#` lines; no `inPaidYear` / `receiptRefs` / `BackProve*` / `BACK_PROVE_*` identifier outside the module.

- [x] [Review][Patch] (medium-low) The round-1 range-guard entry named TWO places ("same hazard in `msGrainBound` (reader called directly)"); the patch fixed only `wasVyawasthaShulkPaidOn`, and no record says the other half was skipped. `readMembershipYearInputs(db, …, new Date(-8.64e15))` still throws a raw `22007`/`22008` from `::timestamptz` and aborts the caller's transaction; `new Date(8.64e15)` throws `22009`. Reachable only with a hostile `at` today (callers pass `now`), so: guard `msGrainBound` / the reader with a `RangeError` BEFORE the SQL (a programming error — no tx abort), share ONE pair of bounds with the back-prove, add a leg. [packages/domain/src/member/membership-year.ts:178] (edge+auditor)
- [x] [Review][Patch] (low-medium) The widened SQL matcher still has holes its header does not list, and one false-positive: `DELETE FROM ONLY t` (the alternative is `delete\s+from` with no `ONLY`); a multi-table `TRUNCATE other, events_log` / `TRUNCATE a, b RESTART IDENTITY` (only the first name after the verb is seen); no trailing word boundary, so `INSERT INTO member_kyc_profiles_history` / `events_log_archive` records as the FENCED table and breaks the scan for a harmless future table; and a builder held in a variable (`const q = db.update(memberKycProfiles); q.set({ identityVerifiedAt })` — `chainRoot` returns null, neither `stamps` nor `unanalysed` records it). Fix the first three in the matcher (+ controls), and add to the header's "Still NOT seen": a builder in a variable, `TRUNCATE … CASCADE` / an FK `ON DELETE CASCADE` from `members`, `INSERT INTO ONLY`. [apps/api/tests/unit/back-prove-input-writers-fence.test.ts:SQL_WRITE, header] (edge+blind)
- [x] [Review][Patch] (medium) The UNANALYSED pin is by SITE, not by content, so the new tripwire can go stale unseen: `uniq()` over `file#symbol#verb:table` collapses a SECOND non-literal payload inside the same function (a second `.values(otherRow)` in `upsertMemberKycProfile` keeps test (5) green), and the pinned `const values = {…}` can gain `identityVerifiedAt` (or a spread) with nothing failing — "read by hand at the pin" is not mechanical. Give each unanalysed id a per-symbol ordinal, and add a leg that reads that `const` with the AST and asserts its keys are exactly the ten named columns, ⛔ no stamp. [apps/api/tests/unit/back-prove-input-writers-fence.test.ts:scanRepo, PINNED_UNANALYSED] (blind+edge+auditor)
- [x] [Review][Patch] (low) `analysable` / `literalKeys` do not unwrap `as T`, `satisfies T`, `x!`, `<T>x`, so `.values({ paidAt: x } as NewRow)` is reported UNANALYSED (a false positive that pushes people to add blind pins — and once pinned the stamp is never read). The `onConflictDoUpdate` branch is also stricter than `analysable` (any spread ⇒ unreadable even a spread of a literal) and matches `set` by `getText() === 'set'` (a quoted `'set'` is missed). Unwrap the wrappers in both helpers, accept a string-literal `set` key, make the two rules agree, and add controls. [apps/api/tests/unit/back-prove-input-writers-fence.test.ts:analysable, literalKeys, scanSource] (blind+edge)
- [x] [Review][Patch] (low-medium) The dark fence's whole-line YAML comment strip hides a hit inside a block scalar (`description: |` then `  # proofDigest …` — the `#` line is CONTENT), and `openapi/v1.yaml` has no `#` line at all today, so the strip buys nothing and costs a false negative. Stop stripping: ANY mention of the primitive in the OpenAPI document is a hit (fail closed); the "comment is not a hit" control becomes "a comment naming it IS a hit", and the docblock says why. [apps/api/tests/unit/back-prove-dark-fence.test.ts:openapiNamesBackProve] (blind+edge)
- [x] [Review][Patch] (low) The dark fence's coverage is still narrower than its claim. Names: only snake_case wire fields were added — `inPaidYear`, `receiptRefs`, the types (`BackProveResult`, `BackProveProved`, `BackProveRefusal`, `BackProveBody`, `BackProof`) and the constants (`BACK_PROVE_RULE_VERSION`, `BACK_PROVE_SETTLE_MARGIN_HOURS`, `BACK_PROVE_PAYMENT_INSTANT_BASIS`) are not (round 1 DISMISSED the types; two independent reviewers re-raise it and the cost is one line — REVERSED; zero hits outside the module, verified). Roots: `apps/mobile/modules/**` (a native module with TypeScript) and any future `apps/mobile/src` are not walked. Walk: `statSync` on every entry throws on a dangling symlink / loop (in BOTH new fences). Add the names, `modules` + `src` to the mobile roots, and `lstatSync` + skip symlinks. [apps/api/tests/unit/back-prove-dark-fence.test.ts:NAMES, listSources; back-prove-input-writers-fence.test.ts:listSources] (blind+edge+auditor)
- [x] [Review][Patch] (low) Comments and records state errors the patch introduced or left: (a) "the SQL would THROW (25P02)" in the module and in the live leg — 25P02 is the FOLLOW-ON `in_failed_sql_transaction`; the real codes are `22009` (year ≥ 10000), `22007` / `22008` (negative years / year 0000), and the Change Log's "real PG `22009`" covers only the first class; the header also says Postgres "cannot read it" when it is the `±YYYYYY` ISO string form `toISOString()` produces (Postgres itself reaches 4713 BC–294276 AD); (b) the `getMembershipYear` JSDoc says the callers "are guarded and PINNED … `callback`'s guard is unproven" — `callback` has NO member-state guard; (c) the `PINNED_CALLS` comment cites `kyc-documents#submit`'s guard as "DL8 (iv)" — it is DL8 (iii); (d) AC5 / DL4's refusal text still lists `target_invalid` as non-finite / non-Date only, and the Dev Agent Record counts (unit 28 / live 28 / api 26) are v1.4 facts with no CR1 delta; (e) the dark-fence header says mobile's code is `app/`, `components/`, `lib/` (it also has `modules/`). [packages/domain/src/member/vyawastha-shulk-back-prove.ts; membership-year.ts; vyawastha-shulk-back-prove.spec.ts; the story AC5 / DL4 / Dev Agent Record; back-prove-dark-fence.test.ts] (blind+auditor)
- [x] [Review][Patch] (low-medium) `14.6-CR1-W1` was deferred on a condition the repo already answers: `events_log.pariwar_id` is `NOT NULL`, and the "re-examine when a second consumer exists" trigger is met (`getMembershipYear` and the back-prove both read it). The fix is now unambiguous and one line — add `eq(eventsLog.pariwarId, pariwarId)` to the lock-in read (checklist families 3 and 12(b)) — plus a live leg (a superuser, the WRONG `pariwarId`, a real member's id ⇒ `lockInRows: []`) proven RED by removing the predicate; W1 then reads "Closed by" the patch commit. ⚠ This turns a round-1 DEFER into a PATCH. [packages/domain/src/member/membership-year.ts:195-205] (auditor+edge)
- [x] [Review][Patch] (low) Records that contradict or lag: `14.6-CR1-W2` says a late `callback` lowering V is "UNPROVEN, needs a provider returning a non-verified strength" while F4 (iii) already traces the callback as "always `aadhaar_kyc` ⇒ V kept" and both providers hard-code it — reword W2 to "unreachable today BY CONSTRUCTION (both providers return `aadhaar_kyc`); only the provider interface permits a weaker strength; re-trigger: a third provider, or a mapper change"; W1–W3 need an Owner and a Re-trigger like the neighbouring `14.1a-CR3-W1`; `-601` still quotes the over-claiming member sentence with no dated pointer to the CR1 amendment (a decision-log entry is NEW and author-committed — never an edit of `-601`, [[feedback_supersede_never_reinterpret]]; the corrected "member-facing reading" is UN-ATTESTED until BigDev reads the Hindi — say so in Task 0.4's line); Task 7 / AC9's `ci:local` is dated to `eb86012b` and the tip has moved — add the re-gate as an OWED line before landing. [story; deferred-work.md; .decision-log.md] (auditor)

**Round 2 — applied `12f26ea7` (code) + `956a4d64` (`-602`, ahead of the code) + the records commit that carries this line.** Proven RED by mutation: the reader's range guard (unit + live), the `pariwar_id` predicate (live), the ordinal, the wrapper unwrap, the pinned const's CONTENT (adding `identityVerifiedAt` to `profile-write.ts`'s `values`), the TRUNCATE list, the mobile `modules` root, the YAML comment strip — 8 mutants, all red. ⛔ Not mutated: the quoted-`'set'` / spread-of-literal control, `DELETE FROM ONLY`, the trailing word boundary, the `lstat` symlink skip (their positive controls assert, none was removed to see red). Verified: `apps/api` unit 121 files / 1513 passed; domain `tests/member` 532; live `tests/integration/member` on `twt-14-6-pg` 458 of 459 — `joining-next-step` red ONLY in the parallel run (a global event count; green alone, 25/25); `kyc-signup`, `lock-in-expiry-reachability`, `vyawastha-shulk/renewal` (api live) 28/28 and three `apps/jobs` renewal specs 11/11 green; `tsc` and `eslint` clean.

Dismissed in round 2 (10, noise, by design or already answered — not written as items): "generic" new names may collide (`grep` finds zero hits outside the module, and the fence passes at the widened scan — the pin IS re-stamped by that run); cross-realm `Date` (`instanceof`, unchanged by the patch); the settled-answer non-determinism hole when a profile is lowered and re-verified (F4 / `-601`'s recorded design, now W2); the live "transaction stays usable" `SELECT 1` being weak and `CORPUS[3]` by index (the proof is the RED mutation, 4 unit + 1 live); the added corpus rows share one offset and do not probe the grace END (grace is deliberately ⛔ judged); the refusal mapping at year 0001 being "arbitrary" (the Postgres bound is the `toISOString` form, and it is documented in the header once (a) above is fixed); `'p' as unknown as PariwarId` in the guard unit leg; no mobile positive control (the detector is path-independent); the fences read only `src/**/*.{ts,tsx}` (the round-1 design, same as `receipt-valid-through-fence`); a trailing-YAML-comment control (moot once comments are not stripped).

## Dev Notes

### Traps

1. **The epic's words are not the code's.** `vyawastha_shulk.paid` / `.renewed` / `valid_through` / `target_date` / `paid` are in the epic and
   nowhere in this design (F1, F3, DL3). Do ⛔ create them to match the text.
2. **"Before `now()`" is not history** (F6). Only targets at or before the settle line are answered.
3. **Do not open a transaction** (F11): `db.transaction()` on the caller's handle commits it; on a pool it is unscoped and RLS returns nothing
   (green in CI as superuser, broken in production).
4. **Do not put the read time, the state, a grace date or an order without a total tie-break in the proof** (F6, F8). The digest leg is the
   tripwire.
5. **Empty is not "unpaid"** (F7). The probe goes first; assert the wrong-Pariwar case against a REAL member, as superuser too.
6. **`LockInEnteredRow` is built by hand in `selectRenewalCandidates` and the 3.19 tests** — adding a required field to it breaks `typecheck`.
   Use the new `LockInEnteredRef`. Likewise ⛔ widen `deriveMembershipAnchor`'s return (the 3.19 tests `toEqual` it) — use `selectFirstLockIn`.
7. **One canonicalizer** (`canonicalJsonStringify`) — it throws on a `Date`.
8. **`membership-year-seed.ts` back-dates under `session_replication_role = 'replica'`** — test-only; ⛔ copy it into production code.
9. **A comment quoting a forbidden name retargets / fails a source pin** — strip comments; carry the negative control.
10. **Do not "improve" 3.19 while extracting the reader** beyond DL9's named grain change; the `at = null` form keeps its exact semantics.

### What this story does ⛔ do

⛔ build a replay engine or any event — ⛔ a route, contract, OpenAPI entry, permission, screen or flag — ⛔ read `claim_fee_bank_dates` or any
staff-recorded record — ⛔ decide grace, same-day or self-attestation — ⛔ address PRD OQ-17 or OQ-18 — ⛔ add a migration — ⛔ change
`selectRenewalCandidates` — ⛔ give the `v1_only` flip an owner (`14.5-N1`, unchanged) — ⛔ turn the epic's "(d)" into "satisfied".

### Sibling boundary

- **14.4 / 14.5** verified the other two FR-100 hooks and added runtime fences; this is Hook 3, and its fences are READ-side pins. ⛔ Edit their gates.
- **3.19 (+ rows `3-17a`, `3-19a`)** own the fold's meaning and its Panel rulings (`-588`). A change to what a payment buys is a change to
  `foldPaidThrough` and its unit table only — the back-prove follows it, and whoever changes the fold bumps `ruleVersion` (Task 1.1 header line).
- **A future accident-assistance story** is the first consumer and owns `14.6-D-1`: grace (and the "fee required at D" fact), same-day, a bank-time
  record (if any, APPEND-ONLY and its own decision). **OQ-17** stays with the Trustee Panel + Legal counsel + DPO.

### Project Structure Notes

- `packages/domain/src/member/membership-year.ts` (UPDATE — Task 1) · `member/vyawastha-shulk-back-prove.ts` (NEW) · `member/index.ts`
  (UPDATE — barrel). `renewal-read.ts` / `renewal-scheduler.ts` UPDATE only if DL3 = B.
- Tests: `packages/domain/tests/member/vyawastha-shulk-back-prove.test.ts` (NEW), `packages/domain/tests/integration/member/vyawastha-shulk-back-prove.spec.ts`
  (NEW), `apps/api/tests/unit/` AST fence(s) (NEW). Extend `packages/domain/src/test-utils/membership-year-seed.ts` only for explicit
  `receipt_id`s / a second lock-in row if a raw INSERT in the spec is not simpler.
- Records: `epics.md`, `prds/prd-TWT-2026-05-22/prd.md`, `architecture.md`, `deferred-work.md`, `sprint-status.yaml`, `.decision-log.md`.

### References

- `_bmad-output/planning-artifacts/epics.md` — Story 14.6; Epic 14 header. `prds/prd-TWT-2026-05-22/prd.md` — FR-1, FR-1A, FR-100 (§4.15), OQ-17,
  OQ-18. `architecture.md` — §1.13 Hook 3.
- `.decision-log.md` — `-585` (items 1, 3), `-587` (item 4; Cost 2; DL1 (C')), `-588` Q1–Q3 (and "Not decided here": R7(C)); `-473` Q1 B and Q2 B;
  `-510` / `-511`; `-467` and `-585` (supersession precedents); `-591` (14.5, context).
- `packages/domain/src/member/membership-year.ts`, `renewal-read.ts`, `renewal-scheduler.ts`, `read.ts`, `anonymize.ts`; `kyc/profile-write.ts`;
  `canonical-json.ts`; `schema/vyawastha_shulk_receipts.ts`; `migrations/0001`, `0002`, `0024`, `0027`, `0237`; `claim/fee-death-date.ts`,
  `claim/fee-bank-date-read.ts`, `claim/membership-check-read.ts`; `apps/api/src/modules/kyc/kyc.handlers.ts`, `kyc-documents/handlers.ts`,
  `vyawastha-shulk/handlers.ts`; `apps/api/tests/unit/receipt-valid-through-fence.test.ts`; `packages/validity-service/tests/determinism.test.ts`,
  `src/hash.ts`.
- `_bmad-output/implementation-artifacts/3-19-membership-year-anchored-on-joining-and-verification.md`; `3-12-rtbf-soft-delete-anonymization.md`;
  `4-6-fr-12a-member-validity-service.md` (the 100-replay precedent); `14-4-…`, `14-5-…` (sibling closure shape).
- `_bmad-output/test-artifacts/test-design-qa.md` (P1-065, DATA-3); `test-design/TWT-handoff.md`.

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5 (`claude-sonnet-5-5`) — story authoring, 2026-12-17. Claude Opus 5.5 (`claude-opus-5-5`) — validation, 2026-12-17;
`bmad-dev-story 14.6` (Tasks 0.5–7), 2026-12-17.

### Debug Log References

- 2026-12-17 — `bmad-create-story validate 14.6` (BigDev: "all"): three fresh-context verifiers (code claims; governance; premise / reachability),
  top findings spot-checked in the repo (Niyamavali §2.3 and PRD FR-1A on grace; `-585` item 3; the duplicate `GRACE_END_OFFSET_DAYS`; the
  scheduler's hand-built `LockInEnteredRow`; `canonicalJsonStringify`; `trusteeVerified: false` in two `apps/api` handlers; the `0237` trigger's
  `now()`). 6 critical / 23 should-fix / ~20 low — ALL applied in v1.1. DL4′ (H) and DL9 are NEW; DL3 re-ranked to a neutral `inPaidYear` with
  ⛔ grace date; DL8 re-keyed to named allow-lists and the guards; `14.6-W1` withdrawn for a dated line on the 3.13 DL10 item.
- 2026-12-17 — one fresh-context re-validate of v1.1: 2 high / 7 medium / 5 low, all the rewrite's own, ALL applied (v1.2): DL9's grain change
  is an INCLUSION (AC9 had it backwards); `selectFirstLockIn` instead of widening `deriveMembershipAnchor`'s return; `comparePayments` exported;
  the import allow-list completed; F3's fence description, F6's lock reason, DL8's caller lists and the undo item's trigger corrected; AC2 gets
  an independent hand-computed oracle; AC6's transaction envelope; one inverted ⛔.
- 2026-12-17 — Task 0.1: `git fetch origin` — `origin/main` unmoved at `b734f382`; the newest decision on every ref `-600` ⇒ `-601`; `.decision-log.md`
  grepped: ⛔ decision ratifies Story 14.6 (DL1's evidence holds). Migration high-water `0240` and roster top Row 71 as read across every ref at
  validation, on the same unmoved `origin/main`.
- 2026-12-17 — Task 0.2: the session presented DL1–DL9 and DL4′ (H) in chat, each with its ⭐ option first and a cost on every option. **BigDev's
  answer, verbatim: *"all recommended"*** ⇒ DL1 A, DL2 A, DL3 A (neutral `inPaidYear`, ⛔ grace date), DL4 A, DL4′ A (**H = 24 hours**), DL5 A,
  DL6 A, DL7 A, DL8 A, DL9 A. DL3 is unchanged, so the Task 0.4 Niyamavali result stands as written (⛔ re-attest needed). Task 0.5: ⛔ Panel note
  (the result stays neutral).
- 2026-12-17 — Task 0.3: decision `-601` (AUTHOR-COMMIT) committed ALONE as `9c95e6ce`, over `1375fb4f`.
- 2026-12-17 — `bmad-dev-story 14.6` on the story worktree, `origin/main` re-fetched — unmoved at `b734f382`. A dedicated container
  `twt-14-6-pg` (`postgres:16.16-alpine`, :5506, database `twt_dev`), 240 migrations. Row `14-6-…` ready-for-dev → in-progress.
- Task 1.2 BEFORE adding anything: the 3.19 unit + live specs (`membership-year.test.ts`, `renewal-read.test.ts`,
  `renewal-membership-year.spec.ts`, `identity-verified-at.spec.ts` + the other renewal/membership specs, 7 files) 74/74 and `typecheck`
  green after the extraction — UNCHANGED (baseline before it: the same files 59/59 of the 4 named).
- DL9's premise MEASURED, ⛔ assumed: node-pg turns a µs `timestamptz` into a JS `Date` by TRUNCATION — 285,715 instants at 7 µs steps
  over 2 s, 0 mismatches against `date_trunc('milliseconds', …)` — so `col < at + 1 ms` in SQL ≡ `truncMs(col) ≤ at`, the grain V was
  already compared at in TypeScript; V's comparison is kept in TypeScript (same grain), the L and receipt bounds moved to SQL `lt(…, at + 1 ms)`.
- Task 5.1 — the writers scan was BLIND on its first run: `@twt/events`' `appendEvent` writes `.insert(schema.eventsLog)` (a property
  access, ⛔ a bare identifier) — found by cross-checking the scan against a grep; the scanner now takes `schema.X` and keys spread inside
  `.values({ ...(c ? { occurredAt } : {}) })`, and a leg asserts `appendEvent` IS seen. At the pin (scan run FIRST, then written in): 0
  stamps; receipt / profile writes exactly `insertVyawasthaShulkReceipt`, `upsertMemberKycProfile`, `markKycTrusteeVerified`,
  `anonymizeMember` (⛔ V — 0 stamps); calls exactly `confirm` + `renewConfirm` (receipt), `callback` + `manual` + `submit` (upsert),
  `recordIdentityValidation` (mark); events_log only INSERTED, 24 sites. The dark scan: 0 hits outside the module and the barrel.
- Task 5.2 — the live grants and columns PROBED before the pins: `twt_app` / `twt_service` have ⛔ UPDATE / DELETE / TRUNCATE / column
  UPDATE on `vyawastha_shulk_receipts` and `events_log` (`twt_service` has nothing at all on receipts); the receipts table's 10 columns as
  F4 (ii); the AC3 (a) regex: 0 tables / columns; no trigger on `vyawastha_shulk_receipts` (the owner / a superuser can UPDATE — recorded).
- DL8 (iii) — the guards CITED: documents `submit` — `apps/api/tests/integration/kyc/kyc-documents.spec.ts` "⭐ AC 6 — a member who is not
  `pending-kyc` is refused 409 `kyc.not_pending` on every route" (exact code, `submit` included) and "⭐ AC 6 — a DigiLocker profile already
  held refuses 409 `kyc.digilocker_profile_exists`". The manual route — the existing `kyc-signup.spec.ts` "rejects the KYC step for a member
  who is not pending-kyc (409)" asserts only `toContain('kyc')`, which `kyc.manual_fallback_disabled` (it takes precedence) also satisfies ⇒
  ONE leg ADDED there: "Story 14.6 DL8 (iii): a member past lock-in with a verified profile is refused 409 kyc.not_pending, and V is
  unchanged". DL8 (iv) — CITED, ⛔ duplicated: `packages/domain/tests/integration/member/identity-verified-at.spec.ts` "(b) a second
  verifying write leaves the value UNCHANGED (write-once)".
- Task 4.1 — the race leg TIGHTENED before the mutation pass: as first written (target t0 + 200 ms) the target could still be in the
  reader's FUTURE, so a margin-removed mutant (H = 0) might be refused for the wrong reason and survive; now target = t0 + 1 ms and the leg
  waits on the DB clock until `now() > target`.
- Task 5.3 — the MUTATION PASS (script; each file restored byte-identical, `git status` / `git diff` compared before and after — unchanged).
  APPLIED and RED: M1 `Date.now()` in the proof (unit 100× + golden; live 3× sequential); M2 BOTH tie-breaks dropped (unit permutation; live
  reverse-id leg); M3 receipts bounded by `created_at` (live oracle — seeded `paid_at ≤ target < created_at`); M4 H = 0 in SQL (live race fence
  + settle boundary); M5 `memberExists` probe removed (the three `member_not_found` legs + the SQL-capture count); M6 the grain back to µs
  (DL9 legs); M7 a consumer naming `proofDigest` in `apps/api/src` (dark fence); M8 the receipt writer supplying `paidAt` (writers fence);
  M9 a `schema/*` import in the module (import allow-list); M10 a `claim_fee_bank_dates` read (SQL capture); M11 the manual route's
  pending-kyc guard removed (BOTH kyc-signup legs — the new one by its exact code); M12 `D ≤ P` for `in_paid_year` (unit boundary; live
  oracle). APPLIED and SURVIVED, by design: M2a the SQL `ORDER BY … receipt_id` dropped ALONE — `comparePayments` re-sorts (the story's own
  prediction; M2 kills the pair). ⛔ APPLIED — so ⛔ "proven RED": the grant leg, the column pin and the schema tripwire (each would need
  DDL; the tripwire carries its own positive control instead), the RTBF leg, the later-append leg, the 100-concurrent leg, the
  `deriveBackProof` input-after-target throws (asserted directly in unit), the anchor + payment ⇒ non-null P throw (unreachable — fast-check
  property instead).

- 2026-12-17 — Task 7: `pnpm ci:local` with the live-DB job on a FRESH `twt-14-6-pg` (recreated, 240 migrations) at code `eb86012b`:
  **43/43 green on attempt 1** (lint, typecheck, build, unit, every gate, `integration-tests` — in which the live spec ran 28/28 and
  `kyc-signup.spec.ts` 8/8, ⛔ skipped). Records (Task 6) committed after it, records only.

### Completion Notes List

- Ultimate context engine analysis completed — comprehensive developer guide created. Validated (v1.1) and re-validated (v1.2); DL1–DL9 + H answered (all ⭐, H = 24 h) and recorded in `-601`. Next: Task 0.6 dispositions are recorded at Task 6; Task 1.
- **Built (code `eb86012b`):** `readMembershipYearInputs` — THE one per-member reader (3.19's three reads, extracted; `event_id` added via the
  new `LockInEnteredRef`; `LockInEnteredRow`, `deriveMembershipAnchor`'s return, `selectRenewalCandidates` and `renewal-read.ts` UNCHANGED);
  `getMembershipYear` = reader + `deriveMembershipYear`; `selectFirstLockIn` (used by `deriveMembershipAnchor` and the proof) and
  `comparePayments` exported; ONE millisecond grain (DL9). `vyawastha-shulk-back-prove.ts`: `wasVyawasthaShulkPaidOn` (validate → the
  settle line IN SQL → `memberExists` → the reader → `deriveBackProof`), the pure `deriveBackProof` (DL3's total reason table; throws on an
  input after the target) and `digestBackProof` (sha256 of `canonicalJsonStringify`), `BACK_PROVE_SETTLE_MARGIN_HOURS = 24`,
  `BACK_PROVE_RULE_VERSION = 1`, `BACK_PROVE_PAYMENT_INSTANT_BASIS`; result types `BackProveResult` (proved | refused), `BackProveReason`,
  `BackProveRefusal`, `BackProof`, `BackProveBody`. Every instant in the answer is an ISO-8601 UTC ms string, so the answer IS what is hashed
  and a consumer re-derives it with `digestBackProof(result)`. A header line in `membership-year.ts`: whoever changes the fold bumps
  `BACK_PROVE_RULE_VERSION`.
- **Tests:** unit 28 (`tests/member/vyawastha-shulk-back-prove.test.ts` — the DL3 table under `satisfies Record<BackProveReason, …>`, a
  fast-check property (300 runs), the P boundary ±1 ms, the anchor cases, the three input-after-target throws, 100× per target, tied receipts
  under all 6 permutations, input-order stability, digest sensitivity over 14 fields, a GOLDEN digest `4f287991…` (the contract), ⛔
  `valid_through` / grace / state in the answer, the AC3 (d)(1) import allow-list + 7 negative controls); live 28
  (`tests/integration/member/vyawastha-shulk-back-prove.spec.ts` — an 11-member corpus incl. tied receipts in reverse id order, two tied
  lock-ins, µs-stamped rows, × 3–8 targets each against HAND-WRITTEN ISO literals, plus the `getMembershipYear` pass-through; 100 concurrent
  over a pool of 8; later-append invariance; the race; the refusals as twt_app and superuser; RTBF; SQL capture + negative control; AC3 (a)
  tripwire + positive control; AC3 (b) columns; DL8 (i) grants); `apps/api` 26 (`back-prove-dark-fence.test.ts` 11,
  `back-prove-input-writers-fence.test.ts` 15, each with detector controls); `kyc-signup.spec.ts` +1 leg.
- **AC status:** AC1–AC7 and AC9 built and tested (AC9's grain change has its own leg, and the 3.19 specs pass unchanged); AC8's records
  written (epics / PRD FR-100, OQ-17, OQ-18 / architecture Hook 3 / `deferred-work.md` `14.6-D-1` + the 3.13 DL10 dated line). ⛔ Panel note
  (Task 0.5 — the result stays neutral). No migration, route, contract, OpenAPI entry, permission, flag or member copy. Roster: no new row;
  Rows 67 / 71 untouched; `14.5-N1` unchanged.
- **Closure sentence (AC8):** *"Closed by Story 14.6: the back-prove query, its proof and its pins. Not met — superseded by `-601`: the event
  replay of clause (d) and AC1's event names, `valid_through` field and `target_date`. Not addressed: OQ-17 (Panel + Legal counsel + DPO);
  OQ-18. Deferred: `14.6-D-1` (grace, same-day, self-attestation / bank time — the accident-assistance design's); the 3.13 DL10 undo (dated
  line)."* Merge is not go-live; there is nothing to go live (dark).

- **Code review CR1 deltas (v1.5 → v1.6; the counts above are the v1.4 build's):** domain unit 28 → 34; live `vyawastha-shulk-back-prove.spec.ts` 28 → 30 (`CR1` range legs + `14.6-CR1-W1`; 11 corpus targets added); `apps/api` writers fence 15 → 22 and dark fence 11 → 19. New in the code: `MIN_READABLE_INSTANT_MS` / `MAX_READABLE_INSTANT_MS` + a `RangeError` guard in the reader, `eq(eventsLog.pariwarId, pariwarId)` on the lock-in read; the writers fence's unanalysed-payload class with ordinals + a content check of `profile-write.ts`'s `const values`; the dark fence's wider names / roots.

### File List

- `packages/domain/src/member/membership-year.ts` (modified — the one reader, `selectFirstLockIn`, `comparePayments` exported, DL9 grain)
- `packages/domain/src/member/vyawastha-shulk-back-prove.ts` (new)
- `packages/domain/src/member/index.ts` (modified — barrel export)
- `packages/domain/tests/member/vyawastha-shulk-back-prove.test.ts` (new)
- `packages/domain/tests/integration/member/vyawastha-shulk-back-prove.spec.ts` (new)
- `apps/api/tests/unit/back-prove-dark-fence.test.ts` (new)
- `apps/api/tests/unit/back-prove-input-writers-fence.test.ts` (new)
- `apps/api/tests/integration/kyc/kyc-signup.spec.ts` (modified — one DL8 (iii) leg)
- `_bmad-output/planning-artifacts/epics.md` (annotation under Story 14.6)
- `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md` (dated pointers: FR-100 "reconstructable", OQ-17, OQ-18)
- `_bmad-output/planning-artifacts/architecture.md` (dated pointer under §1.13 Hook 3)
- `_bmad-output/implementation-artifacts/deferred-work.md` (new section + `14.6-D-1`; dated line on the 3.13 DL10 undo item)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (row 14-6 status; ledger line)
- `_bmad-output/implementation-artifacts/14-6-fr-100-vyawastha-shulk-receipt-back-prove-query.md` (this file)

## Change Log

- **v1.0 — 2026-12-17** — created by `bmad-create-story 14.6` on `story/14-6-vyawastha-shulk-receipt-back-prove-query`. Key finding: the epic's
  replay engine, event names and `valid_through` field do not match the built substrate; 3.19's membership-year fold is already the as-of answer
  — the story names, proves and fences it (F1–F2, DL1, DL6).
- **v1.1 — 2026-12-17** — validated (three verifiers; all findings applied). The Niyamavali / FR-1A grace reading corrected (a grace day is still
  good standing) and the result made neutral (`inPaidYear`, ⛔ grace date, symmetric Panel trigger); the commit-visibility race found and fenced
  by a settle margin H (DL4′); ⛔ own transaction (the caller's scoped handle); one millisecond grain (DL9); `LockInEnteredRef` instead of
  changing `LockInEnteredRow`; the one canonicalizer; F4 corrected (production calls DO lower a profile, before lock-in only); DL8's pins re-keyed;
  AC3 (d) made non-vacuous (import allow-list + live SQL capture); AC4's concurrency, corpus and mutants made buildable; DL1's supersession list
  completed with its evidence; closure sentence, OQ-17 owner and sources corrected; Niyamavali cited by section, ⛔ quoted.
- **v1.2 — 2026-12-17** — re-validated once (fresh context); 14 findings in the v1.1 rewrite, all applied (see Debug Log).
- **v1.3 — 2026-12-17** — Task 0: BigDev answered DL1–DL9 + H *"all recommended"* (H = 24 h); decision `-601` committed alone (`9c95e6ce`); Tasks 0.1–0.3 ticked.
- **v1.4 — 2026-12-17** — `bmad-dev-story 14.6`: built (code `eb86012b`) — the one reader + DL9 grain in `membership-year.ts`, the back-prove module, unit 28 / live 28 / `apps/api` fences 26 / one `kyc-signup` leg; mutation pass (12 mutants red, M2a survived by design); records (epics / PRD / architecture annotations, `14.6-D-1`, the 3.13 DL10 dated line); `ci:local` 43/43 on attempt 1. Status → review.
- **v1.5 — 2026-12-17** — `bmad-code-review 14.6` (code `6842d6a4`): 34 raw findings → 7 patch (all applied), 3 defer (`14.6-CR1-W1..W3`), 16 dismissed, 0 decision. Patches: the range guard (a finite `Date` outside years 0001–9999 is REFUSED before any SQL — proven RED by removing it: 4 unit legs + the live leg, real PG `22009`); the writers fence reads every payload (a non-literal payload is UNANALYSED and pinned — it found `upsertMemberKycProfile`'s `.values(values)`, read by hand and pinned; computed keys; schema-qualified / `ONLY` / `TRUNCATE` SQL); the dark fence scans `apps/mobile/{app,components,lib}` + snake_case spellings + whole-line YAML comments only; the pin comment and `getMembershipYear`'s JSDoc stop over-claiming; the header says `inPaidYear` counts an attested payment; 11 AC4 corpus targets added (all agreed with the hand oracle first time — ⛔ not "proven red"); the Niyamavali / sentence amendments (the confirmed text kept). Verified: `apps/api` unit 121 files / 1508 passed; domain `tests/member` 531 passed; live `tests/integration/member` against `twt-14-6-pg` 457 passed + `joining-next-step` red ONLY in the parallel run (a global event count — green alone, 25/25). ⚠ NOT re-run: `pnpm ci:local`, the 12-mutant pass, the `kyc-signup` api live spec. Row stays `review` — ⛔ not `done` before landing (the row goes `done` at the landing records commit).
- **v1.6 — 2026-12-17** — `bmad-code-review 14.6` ROUND 2 (the review of the CR1 patch delta `83c1cf2c..22bc044a`): ~36 raw → 9 patch (ALL APPLIED: `-602` first `956a4d64`, code `12f26ea7`), 0 new defer (`14.6-CR1-W1` CLOSED by `12f26ea7`, W2 corrected, W1–W3 given an Owner / Re-trigger), 10 dismissed, 0 decision. `-602` (author-commit) corrects `-601`'s proposed member sentence — ⛔ `-601` edited; the corrected sentence is UN-ATTESTED (Task 0.4b, open). AC5 amended in place (a CR1 note under it). Verified and mutated as in the round-2 section above. ⚠ NOT re-run locally: `pnpm ci:local` (advisory since ADR-0047) and the 12-mutant build pass; the gate for landing is GitHub's `ci.yml` at the PR tip.
- **v1.7 — 2026-12-17** — **LANDED on `main` by fast-forward** — PR #402, `b734f382..2598abba`, fast-forward, 10 commits, SHAs unchanged; merged 2026-12-17 11:54:28Z (17:24 IST) by `ulanzi1`; `ci.yml` on the PR tip: run `50040501466`, 43/43 on attempt 1 — the live-DB legs included; `main` run `50046794207` on the landed tip: **attempt 1 RED** (`test` — `packages/platform-adapters` `adapters.test.ts`, the GCS `getBytes` leg, `Test timed out in 5000ms`: the flake recorded since 2026-12-02), **attempt 2 RED** (`test` — `apps/mobile` `tests/unit/field-worker-people-render.test.ts`, the *offline* legs, 2 tests, the loading skeleton still showing where the error line was expected: ⛔ previously recorded), **attempt 3 GREEN 43/43** — each attempt re-ran the failed `test` job only; ⛔ either package is in the diff (`git diff --stat b734f382..2598abba -- packages/platform-adapters apps/mobile` is empty), and both files pass locally on the landed tree (8/8 and 36/36); `code-escrow-mirror` red on that push (run `50046794201`, `MIRROR_DESTINATION_URL is unset`), as on every push to `main`; `scripts/land.sh 402` run by the session on BigDev's instruction (*"apply every patches theb open pr, watch github ci then land it and push the records"*), after a dry run of all five checks. Records only. ⚠ **What landing did NOT close:** Task 0.4 / **0.4b** (the Niyamavali read — un-attested for the `-602` sentence), `14.6-D-1`, `14.6-CR1-W2`, `14.6-CR1-W3`; `pnpm ci:local` was ⛔ re-run after the build tip (`eb86012b`, 43/43) — GitHub's `ci.yml` at the PR tip is what gated this landing (ADR-0047 cl.1). Merge is ⛔ a go-live: the primitive is dark.
