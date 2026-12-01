---
baseline_commit: 49c79179
---

<!--
PINNED (authoring): `49c79179` = `origin/main` (`git fetch origin` 2026-12-01, at authoring — Story 6.27f landed, Story 3.17 landed
`done`). Authored in its OWN worktree `/Users/dev/Developer/projects/TWT/.claude/worktrees/6-39b-joining-wait-at-claim-time`, branch
`story/6-39b-joining-wait-at-claim-time` (upstream UNSET — push with an explicit refspec, [[project_story_branch_upstream_is_main]]). The
main checkout was ⛔ switched ([[feedback_shared_tree_branch_switch]]). Every `apps/` / `packages/` claim below was traced at `49c79179`
on 2026-12-01 by three read-only research passes, then RE-VERIFIED by three fresh-context validators (v1.1 — DB / domain; API / contracts /
admin / mobile / tests; governance + policy). Re-locate by FUNCTION, ⛔ by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): THAT a death
within the joining wait opens no drive, WHICH day the wait ends on, and THAT the family is told the reason in new words are the Panel's and
are RULED — `2026-11-28-527` Q1 A, Q2 A, Q3 A. WHERE it is built is ruled by the author — `-528` (this row). HOW the check stores, reads and
gates, the deny code and the staff words are the AUTHOR's (DL — BigDev at Task 0.2; `-528` item 1: *"Its build decisions (the deny
reason's code and staff words, the gate reason, the family words) are PROPOSED at its create-story"*). The family's EXACT WORDS are the
Panel's by `-527` Q3 A (*"brought to you before they are used"*) — Q1 of ONE note at Task 0.5. Two edges change WHOSE FAMILY IS HELPED and
are therefore the Panel's, asked WITHOUT blocking the build, each built on a stated side and each recorded as a go-live consequence (a
Panel answer of B re-opens Row 60 (a)): PQ1 — for a member who PAID, the wait starts on the day the fee half already judges (the recorded
payment day, or the earlier bank day where the finance officer recorded one) — built A; PQ2 — the wait's LENGTH is the member's own,
fixed when they joined — built A.

GLYPH REGISTER: `⛔` negates the word it precedes; `⭐` emphasis / action; `⚠` a hazard. ⛔ No `file:NNN` into `.decision-log.md`,
`deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the decision id, the item's phrase or the row key.
⛔ Niyamavali text is quoted anywhere in this file — sections are cited by number and paraphrased in our own words (the repo is public;
[[project_legal_corpus_private_repo_split]], footgun #67 (h)).

NUMBERS: ⛔ claimed by this file. "Anywhere" means EVERY branch and worktree (`git for-each-ref refs/heads refs/remotes` + each
`.claude/worktrees/*` dirty tree), ⛔ `main` alone. Read 2026-12-01 at `49c79179` across every ref and worktree (and re-read by the v1.1
validators): decision top **`-534`** (⇒ next `-535`); migration top **`0223_member-identity-documents`** (journal idx 223, idx 140 absent
⇒ next `0224`, then `0225`, `0226`); `PERMISSION_CATALOG_VERSION = 67` (this story mints ⛔ key ⇒ unchanged); `CLAIM_EVENT_TYPES` **41**
(⛔ new event ⇒ unchanged); `EVENT_TYPE_REGISTRY` 117; roster highest **Row 61** (this story mints ⛔ row — it builds Row 60); ledger
newest `2026-11-30f` (⇒ `2026-12-01a` = this file's creation line, `2026-12-01b` its validation line). Branches holding unlanded commits:
`story/11a.4-phone-email-obfuscation`, `story/11b-18-drive-target-write-authority-retired` — ⛔ one holds a number above these. Every number
is "the next free one" at the commit that takes it — READ LIVE then, across branches. A migration's drizzle `when` must be later than every
sibling's ([[project_sibling_migration_when_order_shared_db]]).

LETTERS: **G** = found facts (G1–G17); **DL** = build decisions (DL1–DL15 — PROPOSED, BigDev at Task 0.2); **Q1–Q3** = the Panel note
(Q1 = W1, the family's words — blocks GO-LIVE, ⛔ build; Q2 = PQ1, Q3 = PQ2 — non-blocking, built A) + **TL** = lines the note TELLS the
Panel (TL1–TL5); **TR** = traps (TR1–TR18); **AC1–AC14**. **V-** = the v1.1 validation findings (Change Log).
-->

# Story 6.39b: Before Any Drive Opens, Staff Check That the Member Had Completed the Joining Wait Before the Death

Status: done

> **WHAT THIS STORY IS, IN ONE PARAGRAPH.** Story 6.39's membership check compares the date of death on the accepted certificate with the
> day the member JOINED (the day the joining fee was paid — the bank's date where the finance officer recorded an earlier one, 6.39a — or,
> while the fee is optional, the day they pressed Submit, 3.17) and holds the drive for good when the person died on or before that day.
> It does ⛔ look at the **joining wait**. The Panel ruled it must (`2026-11-28-527`): Q1 A — *"the wait applies to claims … the system
> compares the date of death with the end of the person's wait, staff record it, and no drive opens"*, ⛔ accident exception; Q2 A —
> *"Covered for a death from 16 March"* (joined 1 March, a 15-day wait); Q3 A — the family is told the reason in **new words**, brought to
> the Panel in English and Hindi **before they are used**. This story adds that WAIT half to the SAME check: the server computes, from the
> same joining day and the member's own wait length, whether the death fell within the wait; the District Admin records the check as today;
> a check that finds the death within the wait holds the claim for good (a new wait reason); a new deny reason lets the first approver or
> the final voter refuse it; the family's appeal card gets a new line, built on DRAFT words that block go-live — ⛔ the build — until the
> Panel approves them. ⛔ Change to the claim door, the validity payload, the fee half's rule, the 6.39a finance-officer page or writer, or
> any lifecycle state.
>
> ⭐ *2026-12-01, code review round 2 (R9): the family's-line clause above is SUPERSEDED by `2026-12-01-536` Q1 B (v1.4) — the line shipped is the
> Panel's words WITHOUT the number, ⛔ a DRAFT (see N9, AC8, AC9, DL9, DL11 and their annotations). The paragraph is kept as written.*

**What already ships and this story REUSES — rebuild none of it:**
- Story 6.39's membership check, whole: `claim_membership_checks` (one LIVE row per claim, a re-check supersedes), the handler that
  computes the outcome (`apps/api/src/modules/claims/claims.membership-check.handlers.ts` — `getPreview` / `postCheck`), the writer
  `recordMembershipCheck` (`packages/domain/src/claim/membership-check-persist.ts` — claim-row lock, re-asserts, `expectedLiveCheckId`),
  the ONE gate definition `resolveMembershipCheckApprovalState` (the LEAF `packages/domain/src/claim/membership-check-approval.ts`, used by
  `assertClaimApprovable`'s six sites, the cycle-freeze commit skip, the deny-reason guard, the console packet and the family's
  `identity_check_waiting`), the console control `MembershipCheckControl.tsx` (G1–G4).
- `readJoiningAct` (`packages/domain/src/claim/membership-check-read.ts`, Story 3.17) — the ONE reader of "how this member joined" (G5).
  This story WIDENS it (DL3) — ⛔ a second joining reader.
- `chooseFeeDate` (`claim/fee-bank-date-read.ts`, 6.39a) and `feeDateOf` / `compareFeeCalendarDateWithDeathDate`
  (`claim/fee-death-date.ts`) — the ONE "joining day" and the ONE fee rule. The wait starts on the day those already produce (DL2).
- `addCalendarDays` / `istDateOf` (`packages/domain/src/cycle-calendar/holiday-resolver.ts`, import-free) — calendar arithmetic on
  `YYYY-MM-DD` strings (G9).
- The member's join-time wait length: `member.lock_in_entered`'s `lock_in_days_at_join` (+ `lock_in_policy_version`), emitted ONLY by
  `enterLockIn` for BOTH a payer and a Submit-joiner, immediately after the joining event, in the same transaction (G6, G7).
- The 6.39 / 6.39a / 3.17 migration shape: `0220_claim-membership-check-submitted.sql` is the template — it drops and re-adds a CHECK,
  adds a coherence CHECK and REPLACES `claim_membership_checks_reject_mutation()` from the previous body (G11).
- The two deny vocabularies' add-a-value migrations `0210` / `0211` (`ALTER TYPE … ADD VALUE IF NOT EXISTS`, ONE per file) and every twin
  of the `fee_paid_after_death` plumbing (G12) — copied, ⛔ generalised beyond DL9.
- The family's refusal line path: `isFeePaidAfterDeathRefusalStanding` → `refusal_reason` → `apps/mobile/lib/appeal-status.ts` →
  `AppealStatusCard` (G13) — generalised, ⛔ duplicated (DL9).

## Story

As **a family whose member died, the District Admin who checks the claim, and the approvers who decide it**,
I want **the membership check to compare the date of death with the end of the member's joining wait — the day they joined plus their own
wait — and to hold the claim for good when the person died within it**,
so that **a death within the wait opens no drive, as the rulebook and the Panel say, while every death from the first day after the wait
is checked exactly as today — and the family, once the Panel approves the words, is told the true reason**.

## The rulings and records this story builds on

| Source | Key (verbatim, abridged) | Status |
|---|---|---|
| `2026-11-28-527` Q1 A | **No — the wait applies to claims**, *"as the rulebook says: the system compares the date of death with the end of the person's wait, staff record it, and no drive opens"*. Cost as put, accepted: *"Hard on a family whose member dies suddenly — in an accident too — in the first days. It must be built before going live (it is not built today)."* ⇒ ⛔ accident exception. | Trustee-ratified (DR + KB) |
| `-527` Q2 A | **Covered for a death from 16 March** (Submit on 1 March, a 15-day wait) — *"15 full days after the day of joining"*. — *"A death on 15 March or before is within the wait."* Cost as put: *"One day later than B for every member."* (The entry's own annotation, ⛔ words as put: the day of death counts as after, as `-473` Q1 for the fee and `-515` Q2 A for Submit.) What the Panel was TOLD in that note's example: a person who *"presses Submit (or pays) on 1 March"*. | Trustee-ratified |
| `-527` Q3 A | **New words naming the reason** — *"that the person had not yet completed the 15-day waiting period when they died (our suggestion; the exact words, in English and Hindi, brought to you before they are used)"*. — *"The family is told the truth of why."* Q3 B was ⛔ chosen; its cost as put: *"It is not true here: during the wait the person **was** a member."* | Trustee-ratified — Q1 (W1) |
| `-527` "does NOT cover" (our reading, ⛔ ratified) | *"Where and how the check is built"*; *"The family's exact words … ⛔ approved yet"*; **"The day of joining"**: *"our reading — the IST day of the member's joining event (`member.joining_submitted`, or the joining `member.vyawastha_shulk_paid` — Story 3.17's `readJoiningAct`), the same day a claim's membership check already reads; and the length is the Pariwar's lock-in clause (15 days, `-525` P5 A), ⛔ a hard-coded 15"*; the validity payload's `is_valid` in `lock-in` ⛔ ruled; *"Whether a family is told before filing that the claim will be refused (the helpline's words) — ours to draft, the note said, once Q3 is answered."* | the author's earlier reading — DL2, DL4, DL13 (a); ⛔ a ruling |
| `2026-11-28-528` | Row `6-39b`: *"add a 'wait' half to the existing membership check (death date vs. joining day + the Pariwar's clause), block the drive, a deny reason, the family words and their Panel note"*; *"Its build decisions (the deny reason's code and staff words, the gate reason, the family words) are PROPOSED at its create-story; the family words go to the Panel before use"*; Order: *"before go-live (roster Row 60); after row `3-17` lands"*. | author-commit (BigDev) |
| `2026-11-27-515` Q1 B + "What this ratifies" | As put: *"A person who presses Submit without paying is a member after the same 15-day wait from that day"*; the entry: *"the 15-day lock-in from final submission — is now the Panel's (Q1 B as put)"*. | Trustee-ratified — DL2 (Submit) |
| `2026-11-27-522` F4 A | *"While the fee is optional, everyone is judged by the day of Submit"* — *"paying, or paying late, never changes it"*. | Trustee-ratified — DL2 (Submit) |
| `2026-11-28-525` P5 A, P1 A, P3 A | P5 A as put: **15 days** — *"A family is helped once the person has been a member for 15 days."* (The entry's consequence, ⛔ words as put: real Pariwars' clauses are to be provisioned at 15 — still OPEN, roster Row 59 (d).) P1 A — scoped to *"a member who paid while the fee was required, if it is later made optional again"*: they are *"judged by the date the fee was paid (the bank's date where it is earlier)"* — *"A member is always judged by the rule in force when they joined."* — ruled for the FEE rule, ⛔ the wait's length. P3 A: a Submit-day refusal hears *"the person was not a member of the Trust when they died"*. | Trustee-ratified — DL2, DL4 (by analogy only), N5 |
| `2026-11-21-473` Q1 B, Q3 B; `-474` items 4–5 | Q1 B: the same day counts as after. Q3 B: the general family line for a fee refusal. `-474` item 4: *"The member read carries ONE closed value"* (`refusal_reason: 'not_a_member_when_died' \| null`); item 5: the identity-wait family line *"⛔ Shown for `not_checked`, `stale` or `fee_after_death`"*. | ratified (Q1 B, Q3 B); author-commit (`-474`) — AMENDED by name at Task 0.4 (DL9, DL6) |
| roster Row 60 `joining-wait-claim-check` | (a) the claim side compares the date of death with the end of the wait, no drive opens, staff record it, *"the row on `main`"*; (b) the family's words EN + HI, the Hindi reviewed by BigDev, approved by the Panel BEFORE use; (c) the staff and member surfaces seen on a real device / browser. Dated line: the length *"read from the clause and never a fixed 15"*; and, separately: *"whether that length is the clause as it stood at the member's joining … or as it stands at the claim."* — *"That is left for row `6-39b`'s create-story, and for BigDev to confirm."* | open — this row builds (a), carries (b), (c) |
| Story 3.17 Policy meaning, dated R54 line | *"can be helped unless you died on or before the day you pressed Submit"* over-promises until the wait is built — row `6-39b`, roster Row 60. `-527` Consequence 3: the 3.17 sentence omits the lock-in *"until the check is built"*. | what this story ends — a dated line at landing (Task 9) |
| `deferred-work.md` | CR-4.6-D7 + 10.23 "Escalation 4" dated line (abridged): the joining half ruled for CLAIMS by `-527` Q1 A; whether the validity payload's `is_valid` should then be `false` — *"Still OPEN for the validity read."* Also: 3.17 F16 (*"The claim side does not check the lock-in clock — for anyone"*), 3.17 review W8 (**Trigger:** row `6-39b`), the dev seed's 30-day lock-in item, the 6.19c appeal-card item. | dispositions at Task 0.6 / Task 9 |
| Niyamavali §1.3, §2.1, §2.2, §3.3 | Paraphrased, ⛔ quoted: §2.2 sets a 15-day joining lock-in counted from the fee payment; §3.3 keeps a member in lock-in a member and affects only their eligibility to claim; §1.3 names lock-ins on joining, on rejoining and after a discipline event. A rulebook, ⛔ ratified ([[feedback_niyamavali_rulebook_not_spec]]). | Policy-meaning check only |

## 📜 Policy meaning (AI-10-1)

**This story ADDS a conjunct to the predicate that gates a family's access to a benefit — the drive.** Today a claim may go ahead when the
person joined before the day of death (and the identity is settled); after this story it may go ahead only when, in addition, the death
fell AFTER the member's joining wait.

*In the member's terms (ONE sentence):* **"Your family can be helped only if you die after your joining wait is over — the wait is counted
in whole days from the day you joined (the day you pressed Submit, or the day your joining fee was paid), and with a 15-day wait a member
who joined on 1 March is covered for a death from 16 March; a death on 15 March or earlier — even in an accident — opens no drive for your
family."**

⚠ The parts of that sentence that are the Panel's are RULED (`-527` Q1 A, Q2 A; `-515` Q1 B for Submit). Two of its words are PROPOSED
readings, built and asked ([[feedback_story_validate_footguns]] #67 (f)): *"the day your joining fee was paid"* includes the bank's date
where the finance officer recorded an earlier one (DL2 / Q2 = PQ1); *"your joining wait"* is the length fixed for you when you joined (DL4 /
Q3 = PQ2). What the sentence deliberately does ⛔ promise: that the family is TOLD the reason — the words are drafts until the Panel
approves them, they appear only once a person refuses the claim, and the screen that would show them is reachable by ⛔ family today (G13);
nor that anyone warns a family BEFORE they file (the door stays open in the wait — DL13 (a)).

**Checked against the Niyamavali** (the git-ignored copy in the main checkout, `/Users/dev/Developer/projects/TWT/docs/legal/niyamavali.md`,
2026-12-01 — read by ABSOLUTE path, [[feedback_worktree_session_never_cd_to_main_checkout]]; paraphrased, ⛔ quoted) — result:
**CONSISTENT**, one known conflict inherited and unchanged:
- §2.2's 15-day joining lock-in suspending beneficiary eligibility and §3.3 (only the eligibility to claim is affected) — CONSISTENT: the
  claim is refused; the member's state is ⛔ touched.
- ⛔ accident exception in the rulebook — CONSISTENT with Q1 A.
- §2.2 counts the lock-in from the fee payment — CONSISTENT for a payer (DL2 uses the day the fee was paid, the bank's day where earlier).
  For a member who joined free by pressing Submit there is ⛔ fee payment to count from — the CONFLICT Story 3.17 recorded and the Panel
  accepted (`-522` F5 B: *"For a time the Trust runs against its own written rulebook"*); this story counts from Submit, as `-515` Q1 B and
  `-527` Q2 A's example do. ⛔ New conflict.
- §1.3 also names lock-ins on REJOINING and after discipline events — `-527` rules only the JOINING wait; this story builds only it. ⛔
  rejoin emitter exists today (only `enterLockIn` writes `member.lock_in_entered`, from `pending-fee`); whether a rejoiner's new joining
  event would restart this wait is ⛔ traced — an inference left to the row that builds rejoining.
- How the days are counted (whether the wait ends on the 15th or the 16th day) — the rulebook is SILENT; `-527` Q2 A rules it.

## ⭐ THE INVARIANTS

**N1 — One joining day, one rule per half.** The wait starts on EXACTLY the day the fee half compares: `chooseFeeDate(...).feeDate` for a
payer (the recorded day, or the bank's when the check considers an earlier live bank date), `feeDateOf(occurredAt)` for a Submit-joiner. ⛔
A second definition of "the day of joining" anywhere. The wait rule is ONE pure function (DL5): covered iff `deathDate >=
addCalendarDays(joinDay, lengthDays)`; within the wait otherwise. ⛔ Instant (millisecond) arithmetic, ⛔ server-local dates.

**N2 — The length is read, ⛔ written.** The wait's length is the member's own `lock_in_days_at_join` from the `member.lock_in_entered`
event that followed the joining event (DL3, DL4). ⛔ The literal `15` (or `30`) in any production path of this story; ⛔ the `members`
read-cache column as the source; ⛔ the clause registry at claim time (PQ2 built A).

**N3 — The server computes; staff record.** The District Admin's request carries ⛔ date, ⛔ length and ⛔ outcome (6.39 N3). The preview
SHOWS the wait's last day and the outcome; the POST recomputes them; the writer re-asserts the INPUTS under the claim-row lock. ⛔ Staff
override.

**N4 — Fail closed.** A joining act with ⛔ readable `member.lock_in_entered` after it refuses the POST (409 — DL7; the preview shows it,
⛔ 409); a live check recorded before this story (its wait outcome NULL), or carrying any value but the two known ones, does ⛔ pass the gate
— it waits on a re-check (DL6). ⛔ Default that passes.

**N5 — The fee half answers first.** When the person died on or before the joining day, the gate answers `fee_after_death` (the family's
words are `-525` P3 A's), ⛔ a wait reason — though the wait half also finds it within the wait (the two halves share the joining day, N1:
a blocking fee means joinDay ≥ deathDate, so joinDay + L > deathDate). Made STRUCTURAL by a CHECK (DL1) and kept by the gate's order (DL6)
for NULL-wait rows too. The console's wait note shows only when the wait — ⛔ the fee — is what holds the claim (`wait_blocks_approval`,
DL7). TL4 tells the Panel; its basis is Q3 B's own rejected reason (a member during the wait WAS a member; a person who died on or before
the joining day was ⛔).

**N6 — ⛔ Beyond the claim.** ⛔ Change to the claim door (`intake-door.ts` stays open in `lock-in`), the validity payload (`VALID_STATES`,
CR-4.6-D7 stays open), any member lifecycle state or event, the member-home widget, the 6.39a finance-officer page and writer, or the fee
rule (`MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES` unchanged — pinned by value, AC13).

**N7 — Waiting, ⛔ denying** (6.39 N5). ⛔ Path in this story denies, closes or approves a claim; a person denies, with the new reason, only
while the gate shows it (DL8). ⚠ So the family hears nothing until a person refuses the claim — until then it simply waits (TL1, Q1's
cost).

**N8 — ⛔ Tier-1 out of events, logs and audits** (6.39 N7). ⛔ Date (death, joining, wait end) in any event payload, log line or audit
context — ids, outcome codes and the wait LENGTH only (a clause value, ⛔ personal) (DL7, DL12).

**N9 — Words before use.** The family's line ships as a DRAFT (`$comment.refused_within_wait`: "NOT YET PANEL-APPROVED — go-live gate Row
60 (b)"), behind ⛔ flag (`governance_boundary.yaml` bars flags under `claim/`); it blocks GO-LIVE, ⛔ the build or the merge (the 3.13a
shape — G15).
⭐ **2026-12-01 — code review R1: SUPERSEDED in part by `2026-12-01-536` Q1 B (v1.4).** The line shipped is the Panel's words WITHOUT the number (EN +
HI byte-equal to `-536` item 1), ⛔ a DRAFT; `$comment.refused_within_wait` no longer says NOT YET PANEL-APPROVED, and roster Row 60 (b) is recorded MET
(`c4bc0910`: BigDev read the full Hindi sentence). The card is still on no screen (row `6-40`, TR10). The paragraph above is kept as the question put.

## Found facts (traced at `49c79179`, 2026-12-01; re-verified by the v1.1 validators)

- **G1 — The table.** `claim_membership_checks` (`0212`; `0219` 6.39a; `0220` 3.17): outcome columns are `text` + CHECK (⛔ pg enums):
  `fee_outcome IN ('before_death','same_day','after_death')`, `identity_outcome`, `identity_reason`, `superseded_reason IN ('re_checked')`,
  `fee_date_source IN ('recorded','bank','submitted')`; coherence CHECKs for identity, supersession, `'bank'` ⇒ a bank-date id, `'submitted'`
  ⇒ ⛔ receipt + an event id + ⛔ bank date. One live row per claim (partial unique index
  `claim_membership_checks_one_live_per_claim_uq`). Append-only: `claim_membership_checks_reject_mutation()`, current body in `0220` (its own
  comment: *"A later story that adds a column REPLACES this SAME function starting from THIS body"*; `0221`–`0223` do ⛔ touch the table).
  Grants: table-level `SELECT, INSERT` (covers new columns) + `GRANT UPDATE ("superseded_at","superseded_reason","note_ciphertext")` only.
  The ONLY erasure UPDATE is `member/anonymize.ts`, writing `note_ciphertext` only; the data export's claim section is empty. The row stores
  ⛔ dates — the outcome plus the ids it was computed from. Drizzle mirror `packages/domain/src/schema/claim_membership_checks.ts`
  (`MEMBERSHIP_CHECK_FEE_OUTCOMES`, `…_FEE_DATE_SOURCES`); contracts mirror `packages/contracts/src/claims/membership-check.ts`, pinned by
  `packages/contracts/tests/claims-membership-check.test.ts`.
- **G2 — The handler computes.** `getPreview` and `postCheck` (`claims.membership-check.handlers.ts`): `readDeathDate` (decrypts the
  CURRENT accepted review's date; `unreadable` / `anonymized` ⇒ 409 `certificate_date_unreadable` on BOTH, the GET's audited
  `admin_claim.membership_check_rejected` `on:'read'`); `readJoiningAct` — a missing act is a POST-only 409 `no_fee_receipt`; the GET answers
  200 with `fee_receipt_found:false`, `fee_outcome:null` (still with `live_check` and `gate`) and the control shows `noFeeReceipt`; for a
  payer `chooseFeeDate(act.receipt.paidAt, bankDate).feeDate`, for Submit `feeDateOf(act.occurredAt)`; then
  `compareFeeCalendarDateWithDeathDate`. `MembershipCheckPreviewResponse` and `MembershipCheckLiveCheck` are `.strict()` (the preview with a
  `.superRefine`, R37) and parsed as the route's response schema; `MembershipCheckWriteResponse` is `.strict()`. POST body
  (`MembershipCheckRequest`): `expected_live_review_id`, `expected_live_check_id`, `expected_fee_bank_date_id`, `identity_outcome`,
  `identity_reason?`, `note?` — ⛔ date, ⛔ outcome. Route-level refusals in `REFUSAL_MESSAGES` (`Record<RefusalReason,string>` derived from
  `MembershipCheckRefusedError`'s union — exhaustive). Audit types: `admin_claim.membership_check_read`, `_rejected`,
  `admin_claim.membership_checked` — the success context and the preview body are pinned `toEqual` in
  `apps/api/tests/integration/claims/membership-check.spec.ts` (AC9 there), and so is the `claim.membership_checked` payload. Permission
  `claim.check_membership` (`district_admin`, derived `super_admin`), district dimension, ⛔ step-up. The file is in the no-comparison fence
  (TR18).
- **G3 — The writer re-asserts.** `recordMembershipCheck` under the claim-row `FOR UPDATE` lock: window, the accepted review (`stale`), the
  joining act (re-read with `readJoiningAct`, compared by `receiptId` / `joiningSubmittedEventId` only; changed ⇒ `stale`, ⛔ act ⇒
  `no_fee_receipt`), identity, the live check (`check_changed`), the bank date (`bank_date_changed`), the same-person rule (`same_person`);
  then supersede + insert + `claim.membership_checked`. It does ⛔ recompute the outcome — it stores what the handler passed.
- **G4 — The gate.** `resolveMembershipCheckApprovalState` (the leaf; imports only drizzle, `Db`, id types, schema tables, `errors.ts`,
  `death-certificate-approval.ts` — pinned by the NW1 import scan in `approval-warnings.test.ts`): ⛔ live check ⇒ `not_checked`; review
  moved ⇒ `stale`; identity now required but `not_required` recorded ⇒ `stale`; considered bank date ≠ live ⇒ `bank_date_recorded`; blocking
  fee outcome ⇒ `fee_after_death`; identity `not_confirmed` ⇒ `identity_not_confirmed`; else passed. Facts from `readMembershipCheckFacts`
  (three counted reads; adding the live-check row's new column keeps it three; `VERIFIER_CONSOLE_MAX_READS` 36). `MEMBERSHIP_CHECK_WAIT_REASONS`
  (`claim/errors.ts`, PRECEDENCE order) + contracts mirror. Consumers: `assertClaimApprovable` (six sites: `verifier-decision-persist.ts`,
  `state-trustee-decision-persist.ts`, `r9-voting-persist.ts`, `correction-closure.ts` ×3), the cycle-freeze commit skip (any `!passed`),
  the console section, the preview, the family's `identity_check_waiting` (`claims.death-certificate-member.handlers.ts`: `!gate.passed &&
  gate.reason === 'identity_not_confirmed'`). Four API translators (verification-decision, cycle-freeze, r9-voting, correction-closure) map
  `MembershipCheckRequiredError` to 409 `<prefix>.membership_check_required` `{reason}` with words from
  `apps/api/src/modules/claims/membership-check-required-message.ts` — `Record<MembershipCheckWaitReason, string>` (a new reason will ⛔
  compile without words); its header: the R9 and closure surfaces carry ⛔ instruction. `stale`'s words name the CERTIFICATE (*"The
  certificate changed since the membership check — check again."*) — which is why 6.39a minted `bank_date_recorded` rather than reuse it.
- **G5 — `readJoiningAct`.** `selectDistinctOn([eventType], { eventId, eventType, occurredAt })` over `events_log` (`streamId = memberId`,
  `pariwarId`, type IN `['member.vyawastha_shulk_paid','member.joining_submitted']`, `payload->>'from_state' = 'pending-fee'`), lowest
  version per type, `.limit(2)` (R24 — keep the bound); ⛔ rows ⇒ `null`; both types ⇒ `null` (fail closed); Submit ⇒ `{ kind:'submitted',
  eventId, occurredAt }`; paid ⇒ `readJoiningFeeReceipt` ⇒ `{ kind:'paid', receipt }` — ⚠ the paid arm returns ⛔ the joining event's id,
  and ⛔ arm returns its `eventVersion` (it is ⛔ selected today). Three production callers: the handler's GET and POST, and the writer's
  re-assert. Test: `packages/domain/tests/integration/claim/membership-check-joining-act.spec.ts`.
- **G6 — The wait length already exists, per member.** `member.lock_in_entered` (`packages/domain/src/member/events.ts`,
  `LockInEnteredPayloadSchema`, `.strict()`): `lock_in_days_at_join: z.number().int().positive()`, `lock_in_policy_version: string` (the
  `clause_version_id`) — its doc: the *"AUTHORITATIVE historical record of the snapshot"*. ONE emitter: `enterLockIn`
  (`apps/api/src/modules/vyawastha-shulk/enter-lock-in.ts`), which appends it immediately after the joining event, under an advisory lock and
  the same SAVEPOINT, for BOTH a payer's Confirm and Submit; then `setLockInDaysAtJoin` (the `members.lock_in_days_at_join` read-cache).
  Renewal's `vyawastha_shulk_paid` is never `from_state 'pending-fee'`; ⛔ rejoin emitter. Its `from_state` / `to_state` are both
  `'lock-in'` — it cannot be filtered by `from_state='pending-fee'`; pair it to the joining event by version (DL3). `events_log`'s
  `events_log_stream_id_event_version_uq` is `(stream_id, event_version)` — global across Pariwars. Existing reader `getLockInClock`
  (`member/read.ts`) takes the LATEST event, ⛔ `pariwar_id` predicate — ⛔ reused (DL3).
- **G7 — The clause.** `niy.lock-in.policy` (`LOCK_IN_POLICY_CLAUSE_ID`, `member/lock-in.ts`), payload `{ lock_in_days }` (`provisional`,
  `rule_code` tolerated). `resolveLockInPolicy(db, pariwarId)` — only caller `enterLockIn` (unprovisioned ⇒ 503
  `lock_in.policy_unavailable`). `clause_versions` are versioned; `resolveByClauseId(…, asOf)` reads a past version, but ⛔ guard stops a
  back-dated amendment, so an "as of" answer can change later. The DEV seed (`packages/domain/seed/niyamavali-v1-clauses.sql`) holds
  `"lock_in_days":30,"provisional":true` (`-526` item 3 — seven test files assume 30). Real Pariwars WILL be provisioned at 15 before go-live
  (`-525`'s consequence; roster Row 59 (d) — OPEN): ratified ≠ built.
- **G8 — ⛔ wait logic exists anywhere on the claim side.** `git grep -n -E 'lock_in|lockIn|LockIn|LOCK_IN|lock-in|[Jj]oining
  wait|joining_wait|waiting period'` over `packages/domain/src/claim`, `apps/api/src/modules/claims`, `packages/contracts/src/claims` and
  the three admin modules returns only `intake-door.ts`'s `case 'lock-in': … return null` (the door is open — `-423` Q3) and comments. ⛔
  `member.lock_in_expired` producer exists (row `3-14` `backlog`): every joined member stays `lock-in`, so the wait can ⛔ be read from the
  state (roster Row 60 notes).
- **G9 — Date helpers.** `holiday-resolver.ts` (imports nothing): `istDateOf(instant)`, `isRealCalendarDate`, `addCalendarDays(date,
  days)` (UTC-anchored on a `YYYY-MM-DD`; throws on a malformed date or a non-integer, but ACCEPTS 0 and negatives — DL5 must refuse those
  itself), `istMidnightAt`. `fee-death-date.ts` (imports only `holiday-resolver`): `compareFeeCalendarDateWithDeathDate` (string compare),
  `feeDateOf`. Its unit test `fee-death-date.test.ts` is the model (IST boundaries 18:29:59Z / 18:30:00Z, leap year, year turn, malformed
  throws). ⛔ Source fence scans `fee-death-date.ts`.
- **G10 — The 6.39a finance-officer power, AS BUILT.** `recordFeeBankDate` (`fee-bank-date-persist.ts`) refuses `not_held` only when the
  live check's fee does ⛔ block AND ⛔ live bank-date record exists — so a CORRECTION is accepted whenever a live record exists, whatever the
  fee outcome; `listClaimsHeldOnFee` (`fee-bank-date-read.ts`) has a **recorded** section listing a claim with a live record whose fee half
  now passes (*"listed only so a wrong date can be corrected"*). ⇒ A claim held first on its fee, given a bank date (the fee half then
  passes) and now held ONLY by the wait stays listed, and the finance officer may record another bank date (joining day … today); after a
  re-check that date moves the wait's start (DL2). ⇒ What a bank date CANNOT reach: a payer whose payment was recorded late but BEFORE the
  death (never held on the fee, ⛔ live record). This story changes ⛔ of it (N6); Q2 (PQ1) discloses it.
- **G11 — The migration template.** `0220_claim-membership-check-submitted.sql`: DROP + re-ADD the source CHECK, a coherence CHECK,
  `CREATE OR REPLACE FUNCTION claim_membership_checks_reject_mutation()` from `0219`'s body with the new columns among the immutable ones.
  The migrator runs every pending file in ONE transaction (`0222`'s header).
- **G12 — The deny vocabularies and every `fee_paid_after_death` twin.** P1: pgEnum `verifier_reason_code` / `VERIFIER_REASON_CODES`
  (`claim/verifier-decision.ts`) + `REASON_CODE_OUTCOME_COMPAT` (`fee_paid_after_death: ['denied']`) + contracts
  `claims/verification-decision.ts`. Final vote: pgEnum `state_trustee_reason_code` / `STATE_TRUSTEE_REASON_CODES`
  (`claim/state-trustee-decision.ts`) + `TRUSTEE_REASON_CODE_OUTCOME_COMPAT` + contracts `claims/cycle-freeze.ts`. `0210` / `0211`: `ALTER
  TYPE "…" ADD VALUE IF NOT EXISTS 'fee_paid_after_death';` ONE per file. ⚠ `isSuperAdminRefusalReasonCode`
  (`claim/correction-closure.ts`) works by EXCLUSION — `code !== 'r9_panel_denied' && code !== 'concealment_upheld' && code !==
  'fee_paid_after_death' && isTrusteeReasonCodeValidForOutcome('denied', code)` — so a NEW deny-only trustee code becomes a Super Admin
  closure refusal automatically, and `packages/contracts/tests/correction-closure-lockstep.test.ts` (vs
  `SuperAdminRefusalReasonCode = z.enum(['standing_not_met','documents_insufficient','other'])`) turns RED. The guard
  `assertFeePaidAfterDeathShown` (`membership-check-approval.ts`) accepts the reason only while the gate answers exactly `fee_after_death`
  — called from `adjudicateClaim`, `reviseDecision`, `voteOnFrozenClaim`; `resolveEscalation` refuses the reason; its error
  `FeePaidAfterDeathNotShownError` (`claim/errors.ts`) is mapped in TWO API translators (`claims.verification-decision.handlers.ts`,
  `claims.cycle-freeze.handlers.ts` — an unmapped domain error is a 500); message `FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE`
  (`membership-check-required-message.ts`); contracts `FEE_PAID_AFTER_DEATH_NOT_SHOWN_CODE_SUFFIX` (`membership-check.ts`, pinned in
  `claims-membership-check.test.ts`); admin `feePaidAfterDeathNotShownMessage()` (`claim-verification/nominee-errors.ts`), an exact-code arm
  in `VerifierConsoleRoute.tsx` and an `endsWith` arm in `CycleFreezePage.tsx`. Staff label: ONE map, `verifierConsoleEn.reasonCodes`
  (`claim-verification/i18n-en.ts` — `fee_paid_after_death: 'Fee paid, or Submit pressed, after the death'`); the verifier dropdown indexes
  it by `VerifierReasonCode` (compile-caught — inference); the cycle-freeze page's `trusteeReasonCodeLabel` (`PendingCaseCard.tsx`) returns
  `code === 'fee_paid_after_death' ? reasonCodes.fee_paid_after_death : code` — a new code shows RAW; its deny filter names the fee code.
- **G13 — How a family is told.** ONE place: the member app's appeal card. `isFeePaidAfterDeathRefusalStanding`
  (`membership-check-read.ts`, one SQL statement, boolean) — `true` only when the claim is `denied` by `claim.verifier_denied` with a live
  `claim_verifier_decisions` row (`outcome='denied'`, `reason_code='fee_paid_after_death'`), or by `claim.state_trustee_denied` with a live
  `claim_state_trustee_decisions` row (`phase='frozen_vote'`, same reason); appeal-upheld reviews skipped. Its ONE production caller:
  `claims.appeal.handlers.ts` (`getMemberStatus`) → `refusal_reason: standing ? 'not_a_member_when_died' : null` → contract
  `packages/contracts/src/claims/appeal.ts` `refusal_reason: z.enum(['not_a_member_when_died']).nullable()` (*"⛔ The reason CODE never
  leaves the server"*) → `apps/mobile/lib/appeal-status.ts` (`MemberAppealStatus` mirror; `AppealView.eligibleKey`) →
  `AppealStatusCard.tsx` renders `t(view.eligibleKey)` with ⛔ params. Keys `appeal.eligible`, `appeal.refused_not_member` in
  `packages/i18n/locales/{en,hi}/claim.json`; interpolation is `{name}` (single braces); `packages/i18n/src/resolver.ts` `interpolate`
  THROWS `missing interpolation param` when a param is absent. Comment keys are `"$comment.<topic>"`, present in BOTH files (parity). ⚠⚠
  `git grep AppealStatusCard apps/mobile` returns ONLY the component file (⛔ screen mounts it, ⛔ test of it), and the member appeal routes
  404 for every production claim (`claimant_actor_id = null`) — `deferred-work.md` 6.19c item *"The member appeal routes 404 for every
  production claim, and `AppealStatusCard` is mounted on ⛔ no screen"* (trigger: *"the story that mounts the appeal card or settles the
  claimant identity"* — ⛔ row holds it). ⛔ Text message, helpline line or status page carries a refusal's reason after filing: `git grep -n
  "fee_paid_after_death\|refused_not_member" apps/admin/src/modules/helpline-claims apps/jobs/src packages/channels/src` → empty; the five
  DLT claim categories are dark (`contentTemplate: null`). The appeal is allowed once with ⛔ time limit for every reason but
  `post_death_nominee_change` (`claim/appeal-eligibility.ts`; the card shows `appeal.no_deadline`). The microcopy gate scans `claim.json`
  (both) and `appeal-status.ts`, ⛔ `AppealStatusCard.tsx`. Mobile tests are excluded from `tsc` (`tests/**`).
- **G14 — Test fixtures and the dates they carry.** Raw writers of `claim_membership_checks` (find them all with `git grep -n -E "INSERT INTO
  claim_membership_checks|insert\((schema\.)?claimMembershipChecks"`): `packages/domain/tests/integration/_helpers.ts` `seedMembershipCheck`
  / `seedPassedMembershipCheck` (+ `ensurePassedMembershipCheck`, called LAST by `seedNomineeNameCheck` — the ~46-file blast radius);
  `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts` `rawCheck` (drizzle); `apps/api/tests/integration/_nominee-name-check-fixture.ts`
  (the API twin — it REUSES a live check when review, fee and identity match); `apps/api/tests/integration/claims/_fee-bank-date-world.ts`
  `seedCheck` (raw, default `after_death`); `membership-check-bank-date-routes.spec.ts` `nameRecord` (an `INSERT … SELECT` copying the live
  check column by column); `membership-check-concurrency.spec.ts` (raw holder row); the two RLS policy-regression specs. ⛔ claim spec seeds a
  `member.lock_in_entered` (`grep -rn lock_in_entered packages/domain/tests/integration/claim apps/api/tests/integration/claims` → empty).
  Dates: `_fee-bank-date-world.ts` `DEATH = '2026-05-01'`, `JOINED_AT = '2026-01-01T06:00:00.000Z'`, `PAID.before_death =
  '2026-04-30T06:00:00.000Z'` (ONE day before the death); `WorldOpts` takes only `fee` keyed into `PAID` (default `'after_death'`); the 6.39
  spec's `FEE_DATE.before_death = '2026-04-30'`; the 6.39a bank-date legs use `'2026-04-30'`; the 3.17 Submit spec's Submit `before_death`
  is `2026-04-20T06:00Z` (11 days before). ⇒ every "passing" fee leg on `main` dies WITHIN any wait of 2+ days. Hard-coded lists that a new
  reason or code must extend: `packages/contracts/tests/claims-membership-check.test.ts` (wait reasons, the `*_NOT_SHOWN_CODE_SUFFIX`, the
  "ONE closed value" `refusal_reason` leg), `claims-verifier-console.test.ts`, `claims-verifier-decision.test.ts`,
  `packages/domain/tests/claim/membership-check-bank-date-gate.test.ts` (pure gate tests — `liveCheck` objects with ⛔ wait field),
  `apps/admin/tests/membership-check.test.tsx` (surface loop, refusal loop), `apps/admin/tests/cycle-freeze-page.test.tsx`,
  `apps/mobile/tests/unit/appeal-status.test.ts` (`toEqual` on the whole view), `panel-473-family-copy-resolves.test.ts`. The rename of
  `isFeePaidAfterDeathRefusalStanding` changes ~17 boolean assertions in `membership-check-approval.spec.ts` and
  `fee-bank-date-check.spec.ts`.
- **G15 — How words the Panel has ⛔ approved have shipped.** Two shapes: 6.39 built the "as today" option and added words after the
  ruling; 3.13a built on PROPOSED words and blocked only go-live (*"built on the PROPOSED words until approved; it blocks GO-LIVE (roster
  Row 57 (b)), ⛔ the build or the merge"*). `"$comment.*"` markers *"NOT YET HUMAN-REVIEWED — go-live gate Row N"* exist in `claim.json`.
  Word-for-word tables through the real `t()`: `apps/mobile/tests/unit/panel-473-family-copy-resolves.test.ts` (also bans the code, "fee",
  digits, "शुल्क"). ⛔ Copy registry with `approved_by`; ⛔ flag (barred under `claim/`).
- **G16 — The staff words.** Admin copy is English only (`claim-verification/i18n-en.ts`, block `membershipCheck`); its reason maps
  `approveBlocked`, `finalVoteGate`, `r9Gate` are `Record<string,string>` — a missing reason SILENTLY falls back to `not_checked`'s words.
  Pins in `apps/admin/tests/membership-check.test.tsx`: `finalVoteGate` and `r9Gate` `toEqual`; `approveBlocked` only `toMatchObject`
  (because of its `unavailable` key) — a missing key there is ⛔ caught. Per-surface pattern: `approveBlocked.fee_after_death` ends with
  *"— deny it with the reason "…""*; `finalVoteGate.fee_after_death` with *"— refuse it in the final vote with the reason "…""*; `r9Gate`
  and the API message carry ⛔ instruction. Lines marked DL12 (6.39) were approved word for word. The API's own staff words:
  `REFUSAL_MESSAGES` (handler) and `membership-check-required-message.ts`. The sibling refusal `no_fee_receipt` says *"Please tell the
  Super Admin."* `MembershipCheckControl.tsx` shows `feeAfterDeathNote` whenever `preview.fee_blocks_approval`. A GET
  `membership_check.*` 409 routes through the `refused` map (`membershipCheckLoadErrorMessage`).
- **G17 — The member-home widget's cover date.** `apps/api/src/modules/member-home/handlers.ts`: `unlockDate = new Date(clock.enteredAt);
  unlockDate.setDate(unlockDate.getDate() + clock.lockInDaysAtJoin)` — `enteredAt` is the `lock_in_entered` instant (the same instant as
  Submit; for a payer no earlier than the receipt or bank day). For a Submit-joiner its IST day equals DL5's first covered day; for a payer
  whose receipt / bank day is EARLIER than the lock-in event (a first Confirm that failed the gate keeps its receipt; a bank date is earlier
  again) the widget's date is LATER by days, ⛔ earlier — conservative (traced at v1.1; it assumes a server clock in UTC or IST, where
  `setDate` adds whole 24 h days). ⛔ Changed here (N6, DL13 (c)).

## Build decisions — PROPOSED (BigDev answers at Task 0.2; each "Not chosen" option is the alternative put)

- **DL1 — Where the wait outcome is stored.** THREE new nullable columns on `claim_membership_checks` (migration `0224`, hand-written from
  `0220`): `joining_wait_outcome text CHECK (joining_wait_outcome IN ('wait_completed','within_wait'))`, `joining_wait_days smallint CHECK
  (joining_wait_days > 0)`, `lock_in_entered_event_id uuid` (⛔ FK — events_log ids, the `joining_submitted_event_id` precedent); an
  all-or-nothing coherence CHECK (all three NULL, or all three NOT NULL); and the N5 CHECK `NOT (fee_outcome IN ('after_death','same_day')
  AND joining_wait_outcome = 'wait_completed')`. The guard function REPLACED from `0220`'s body (copied WHOLE) with the three columns
  immutable. ⛔ GRANT UPDATE on them. NULL = a check recorded before this story (DL6). Drizzle schema + `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES`
  LOCKSTEP with the CHECK and the contract. Names carry `joining_` because `MEMBERSHIP_CHECK_WAIT_REASONS` already uses "wait" for "the
  approval waits" (V-A16). *Not chosen:* (b) NOT NULL with a DEFAULT `'wait_completed'` — a default that PASSES is fail-open (N4); (c) one
  combined `fee_outcome` value — the two halves have different family words and the 6.39a page keys on the fee value (G10).
- **DL2 — The day a payer's wait starts (Q2 = PQ1).** The SAME day the fee half compares (N1): payer ⇒ `chooseFeeDate(receipt.paidAt,
  bankDate).feeDate` (the recorded day, or the earlier bank day the check considers); Submit ⇒ `feeDateOf(occurredAt)`. Against the
  RATIFIED text and what the Panel was TOLD: for a Submit-joiner a MATCH (`-515` Q1 B *"the same 15-day wait from that day"*; `-522` F4 A;
  `-527` Q2 A's *"Submit on 1 March"*); for a payer CONSISTENT with the example's *"presses Submit (or pays) on 1 March"* and with §2.2's
  count from the fee payment (paraphrased). Against the author's earlier, ⛔ ratified reading in `-527`'s "does NOT cover": consistent with
  *"the same day a claim's membership check already reads"*; it departs from *"the IST day of the member's joining event"* where the
  receipt's or the bank's day is EARLIER than the joining event — in member terms the wait then ends EARLIER, so MORE families are covered.
  ⚠ Cost: a bank date reaches the wait only where 6.39a already lets the finance officer record one (G10) — a payer whose payment was
  recorded late but BEFORE the death, never held on the fee, cannot use the earlier bank day. *Not chosen:* (b) the joining EVENT's IST
  day for every member — two "joining days" in one check, against N1, and fewer families covered; (c) widen the 6.39a page and writer to
  within-wait holds — a change to a landed staff power; it is Q2's B and needs its own row.
- **DL3 — How the length is found.** WIDEN `readJoiningAct` so BOTH arms return the joining event's `eventId` and `eventVersion` (ADD
  `eventVersion` to the `selectDistinctOn` selection; the paid arm returns the event's id beside the receipt; the bound `.limit(2)` kept); a
  NEW `readJoiningWaitLength(db, pariwarId, memberId, joiningEventVersion)` in `membership-check-read.ts`: the FIRST `member.lock_in_entered`
  on the member's stream (explicit `pariwar_id` predicate) with `event_version > joiningEventVersion` (ORDER BY version ASC LIMIT 1), its
  payload parsed with `LockInEnteredPayloadSchema` (⛔ `->>` text casts — footgun #2) ⇒ `{ lockInEnteredEventId, lengthDays }`; ⛔ event or
  a malformed payload ⇒ `null` (N4). ⛔ `getLockInClock` (latest event, ⛔ Pariwar predicate — G6). *Not chosen:* (b) a second joining
  reader — two readers of one fact drift; (c) the event at `joiningEventVersion + 1` exactly — true for every stream `enterLockIn` wrote,
  but a raw or future stream with an event between them would fail closed for no reason.
- **DL4 — Which length (Q3 = PQ2).** The member's own length fixed when they joined: `lock_in_days_at_join` on that event — the event's
  own doc calls it the authoritative record; the 3.6b design: an amendment *"does not retroactively change a member's join-time value"*; the
  member-home widget already shows each member a cover date from it; and BY ANALOGY to `-525` P1 A (*"A member is always judged by the rule
  in force when they joined"* — ruled for the FEE rule, ⛔ for the wait's length: our reading, asked as Q3). ⚠ Cost: if the Panel later
  shortens the clause, members who joined before keep the longer wait (and the reverse). *Not chosen:* (b) the clause as it stands at the
  claim (`resolveLockInPolicy`) — one amendment changes the cover of every member at once, and members were shown a different date; (c)
  the clause as it stood on the joining day (`resolveByClauseId(…, asOf)`) — a back-dated amendment can change the answer later (G7).
- **DL5 — The rule.** A NEW leaf `packages/domain/src/claim/joining-wait.ts` (imports only `holiday-resolver`): `firstCoveredDay(joinDay,
  lengthDays)` = `addCalendarDays(joinDay, lengthDays)`; `lastDayOfJoiningWait(...)` = `addCalendarDays(joinDay, lengthDays - 1)`;
  `compareDeathWithJoiningWait(joinDay, lengthDays, deathDate): 'wait_completed' | 'within_wait'` — `deathDate >= firstCoveredDay(...)`
  ⇒ `wait_completed`. Throws on a malformed date, and on a length that is not a positive integer (it checks — `addCalendarDays` accepts 0
  and negatives, G9). `-527` Q2 A's example is its first test. Kept OUT of `fee-death-date.ts` (one rule per file).
- **DL6 — The gate reasons.** A NEW wait reason `within_joining_wait`, and a NEW `wait_not_checked` for a live check whose
  `joining_wait_outcome` is NULL or anything but the two known values (fail closed — `undefined` too). Precedence: `not_checked`, `stale`,
  `bank_date_recorded`, `fee_after_death`, `wait_not_checked`, `within_joining_wait`, `identity_not_confirmed` — a check that already
  blocks on the fee answers `fee_after_death` whatever its wait column (N5 holds for NULL rows, and the landed fee-deny path keeps working on
  rows recorded before this story); a within-wait claim answers `within_joining_wait` whatever the identity, so it can be refused without
  first confirming who died. ⚠ What a family is told changes (TL5): the identity-wait line (`-473` Q4 B, shown by `-474` item 5 for the
  reasons it lists) is ⛔ shown under `within_joining_wait` — a MATCH to item 5's exclusion of `fee_after_death` (*"before this claim can go
  ahead"* would be untrue: it cannot go ahead) — nor under `wait_not_checked` (only checks recorded before this story; ⛔ in production).
  `-535` amends `-474` item 5's list by name. *Not chosen:* (b) NULL ⇒ `stale` — its words name the certificate (G4); (c) NULL ⇒ passes —
  fail-open (N4); (d) `wait_not_checked` before `fee_after_death` — every NULL-wait fee refusal (all landed fixtures) would be refused the
  fee reason (V-D2).
- **DL7 — The check: preview, POST, writer, audit.**
  - *Preview (GET)* gains, all `.nullable()`: `joining_wait_found` (boolean — false when an act exists but ⛔ readable length; the console
    then shows DL10 item 6's words), `joining_wait_days` (int), `joining_wait_last_day` (`YYYY-MM-DD`), `joining_wait_outcome`, and
    `wait_blocks_approval` (boolean, server-computed = `joining_wait_outcome === 'within_wait' && !fee_blocks_approval` — the gate's N5
    order). All null when the act is null (⛔ length read then) or the date of death is unreadable (as today, a 409). ⛔ 409 on the GET for a
    missing length (V-D4). `superRefine` rules: outcome set ⇒ days and last day set; `wait_blocks_approval` ⇒ outcome `within_wait`.
    `live_check` gains `joining_wait_outcome` (nullable — checks recorded before this story). Dates in the preview only, as 6.39 shows
    `date_of_death` (staff-only).
  - *POST* refuses, after the act is read and before `bank_date_changed`: ⛔ readable length ⇒ 409 `membership_check.joining_wait_unreadable`
    (in `MembershipCheckRefusedError`'s reasons, `REFUSAL_MESSAGES`, the admin `refused` map; audited `_rejected`). The request body gains ⛔
    field (N3). `MembershipCheckWriteResponse` gains `joining_wait_outcome` beside the fee outcome it returns.
  - *Writer* re-reads the length under the lock: ⛔ readable ⇒ `joining_wait_unreadable`; a different `lockInEnteredEventId` or length ⇒
    `stale` — a DEFENCE leg: `enterLockIn` writes both events in one transaction, so this is unreachable in production and `stale`'s
    certificate words are acknowledged untrue for it (V-A21).
  - *Audit* (N8): `admin_claim.membership_check_read` and `admin_claim.membership_checked` contexts gain `joining_wait_outcome`,
    `joining_wait_days` and `lock_in_entered_event_id`; ⛔ dates. The two `toEqual` pins (preview body, success context) are expected edits.
- **DL8 — The deny reason.** A NEW code `died_within_joining_wait` in BOTH vocabularies (migrations `0225` P1 and `0226` final vote, each
  `ALTER TYPE … ADD VALUE IF NOT EXISTS`, ALONE — ⛔ SQL in the same migrator run may NAME the value, TR7), domain lists, contracts
  mirrors, compat `['denied']`. ⚠ EXCLUDED from Super Admin closure refusals: `isSuperAdminRefusalReasonCode` gains `code !==
  'died_within_joining_wait'` (as the fee code — V-A1). A guard `assertWithinJoiningWaitShown` (the twin of `assertFeePaidAfterDeathShown`,
  same three call sites) accepts it only while the gate answers exactly `within_joining_wait`; its error `WithinJoiningWaitNotShownError` ⇒
  409 `<prefix>.died_within_joining_wait_not_shown`, mapped in the SAME two translators; `resolveEscalation` refuses it as it refuses the fee
  code. Every twin named (G12): `DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_MESSAGE`, `DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_CODE_SUFFIX`,
  `t.membershipCheck.diedWithinJoiningWaitNotShown` + a `nominee-errors.ts` function, the `VerifierConsoleRoute.tsx` and `CycleFreezePage.tsx`
  arms. ⛔ Step-up (as the fee code). *Not chosen:* (b) reuse `fee_paid_after_death` — the family would hear "not a member", which `-527` Q3
  B's rejection says is untrue here; (c) an automatic denial — N7.
- **DL9 — What reaches the family.** GENERALISE `isFeePaidAfterDeathRefusalStanding` into ONE read `readStandingMembershipRefusal(...)` ⇒
  `{ reason: 'fee_paid_after_death' | 'died_within_joining_wait', waitLengthDays: number | null } | null` from the SAME SQL statement
  (joining the claim's live membership check row for `joining_wait_days`) — ⛔ a second read or walk; the old name removed (grep empty). The
  contract `refusal_reason` gains `'not_through_joining_wait'` (the member-told value — minted under `-527` Q3 A and `-528` item 1, ⛔ `-210`
  cl.2, which delegates tracking enums only) and a new `joining_wait_days: z.number().int().positive().nullable()` with a `superRefine`
  (non-null iff `refusal_reason === 'not_through_joining_wait'`); the field doc updated (it says "the ONE reason"). `-535` AMENDS `-474`
  item 4 by name (*"The member read carries ONE closed value"*). `appeal-status.ts`: `AppealView` gains `eligibleParams: { days: number } |
  null`; the new value maps to `appeal.refused_within_wait` with `{ days }`; `AppealStatusCard.tsx` renders `t(view.eligibleKey,
  view.eligibleParams ?? undefined)` — else the resolver THROWS once the card is mounted (G13, V-A2). *Not chosen:* (b) the words WITHOUT
  the number (W1-B) — always true, ⛔ param, but not the Panel's own *"15-day waiting period"*; built only if the Panel picks it (a one-key
  swap that also drops `joining_wait_days`).
  ⭐ **2026-12-01 — code review R1: SUPERSEDED in part by `2026-12-01-536` Q1 B (v1.4) — "Not chosen (b)" above IS the built option.** The read returns
  `{ reason }` ONLY: ⛔ `waitLengthDays`, ⛔ `joining_wait_days` on the member read, ⛔ the `superRefine`, ⛔ `eligibleParams`, and
  `AppealStatusCard.tsx` is UNCHANGED (still `t(view.eligibleKey)`). One SQL read, the rename and the new closed `refusal_reason` value stand.
- **DL10 — The staff words (English, admin only — BigDev approves each VERBATIM at Task 0.2).**
  1. Wait reason `within_joining_wait`, per surface (G16's pattern): (1a) console `approveBlocked`: *"The membership check found the member
     died within the joining wait. No drive can open for this claim — deny it with the reason "Died within the joining wait"."*; (1b)
     `finalVoteGate`: *"… No drive can open for this claim — refuse it in the final vote with the reason "Died within the joining wait"."*;
     (1c) `r9Gate`, the closure surfaces and the API message: *"The membership check found the member died within the joining wait. No drive
     can open for this claim."*
  2. Wait reason `wait_not_checked` (all surfaces): *"This membership check was recorded before the joining wait was checked — check again."*
  3. Console outcome lines: `wait_completed` — *"Joining wait: over before the death (the wait was {days} days; its last day was
     {lastDay})."*; `within_wait` — *"Joining wait: the member died within it (the wait was {days} days; its last day was {lastDay})."*
  4. Console note, shown ONLY when `wait_blocks_approval`: *"The system compares the two dates. You cannot change the result. Record the
     check; the claim then cannot be approved, and the first approver or the final voter can refuse it with the reason "Died within the
     joining wait"."*
  5. Deny label (the ONE `reasonCodes` map; `trusteeReasonCodeLabel` widened): *"Died within the joining wait"*.
  6. Refusal / unreadable line `joining_wait_unreadable` (POST refusal and the preview's `joining_wait_found:false`): *"The member's joining
     wait could not be read. Please tell the Super Admin."* (the `no_fee_receipt` sibling's ending — V-A15).
  7. Guard refusal `died_within_joining_wait_not_shown`: *"This reason can be used only while the membership check shows the member died
     within the joining wait."*
  Each line is BigDev's to approve; ⛔ invent others at build time — any further line goes back to BigDev (the 6.39a Task 0.2 shape).
- **DL11 — The family's DRAFT words (Q1 = W1 — the Panel's at Task 0.5; BigDev reads the Hindi at Task 0.3).** Key
  `appeal.refused_within_wait`:
  - EN (W1-A, recommended): *"This claim was not approved: the person had not yet completed the {days}-day waiting period after joining
    when they died. If you believe that was a mistake, you can ask us to look at it again."*
  - HI (W1-A, DRAFT — ⛔ reviewed), two candidates for BigDev's read: (i) *"यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय उन्होंने सदस्य बनने के बाद की {days} दिन की प्रतीक्षा अवधि पूरी नहीं की थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।"*
    (ii — the validator's suggestion: intransitive, carries "yet", does not make the deceased the one who failed) *"यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय तक सदस्य बनने के बाद की उनकी {days} दिन की प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।"*
  - W1-B (without the number) EN: *"This claim was not approved: the person had not yet completed the waiting period after joining when
    they died. …"* — HI likewise without *"{days} दिन की"*.
  Both JSON files carry `"$comment.refused_within_wait"`: *"NOT YET PANEL-APPROVED — `-527` Q3 A; go-live gate Row 60 (b). Hindi: DRAFT
  until BigDev's read."* (updated at Task 0.3). The second sentence is `appeal.refused_not_member`'s own, byte for byte in both languages
  (`-474` item 4's join). ⚠ Wording note for the Panel (TL): the member-home widget calls it "Membership lock-in" / "सदस्यता लॉक-इन अवधि"
  (`common.json` `lock_in.title`), while `members.json` says "Waiting period" / "प्रतीक्षा अवधि" — the draft follows the latter.
  ⭐ **2026-12-01 — code review R1: SUPERSEDED by `2026-12-01-536` Q1 B (v1.4).** W1-B is the shipped option: the EN and HI words WITHOUT the number
  (byte-equal to `-536` item 1), no `{days}` slot; `$comment.refused_within_wait` was updated at `15703aae` (the `-536` build: the NOT-YET-PANEL-APPROVED text removed) and
  again at `c4bc0910` (BigDev's read of the full sentence). The W1-A text and the `{days}` Hindi
  candidates above are the question as put, kept unedited.
- **DL12 — The event.** `ClaimMembershipCheckedPayloadSchema` gains `joining_wait_outcome` (`MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES`) —
  OPTIONAL (absent on events written before this story; the schema is `.strict()` and replays old rows). ⛔ The length, ⛔ dates (N8). ⛔ New
  event type (`CLAIM_EVENT_TYPES` stays 41); the `'claim.membership_checked'` description in `packages/events/src/registry.ts` (it lists the
  fields) updated.
- **DL13 — What this story does ⛔ build — each with a disposition (Task 0.6).** (a) The helpline / door words before filing — `-527`'s
  *"ours to draft … once Q3 is answered"*: that trigger has FIRED (Q3 ruled 2026-11-28); new trigger: **before go-live** — a Row 60 dated
  line names it, and `-535` names the commitment (TL3 says we will bring them); the door stays open in `lock-in` (N6). (b) Mounting the
  appeal card / settling the claimant identity — the 6.19c item; ⛔ row holds it, so Row 60 (c)'s MEMBER half has ⛔ discharge path:
  BigDev is asked at Task 0.2 whether to place a row (a dated line on the 6.19c item either way). (c) The member-home widget's cover date —
  conservative, never earlier (G17): a dated line on the 3.17 W8 item, ⛔ a go-live leg. (d) Q2's B (a bank date for a payer never held on
  the fee). (e) The dev seed's 30 days — a dated line on the EXISTING "dev seed's lock-in is 30 days" item, ⛔ a new item.
- **DL14 — Roster and go-live.** ⛔ New row: Row 60 IS this story's gate. (a): Task 8 writes at most *"(a) built on the branch, ⛔ met"*;
  *"(a) MET"* is written ONLY at landing, with the landed SHA (Task 9) — its criterion says *"the row on `main`"*. (a) is built on Q2 A /
  Q3 A (PQ1, PQ2) and W1-A: a Panel answer of B on any of them RE-OPENS (a) (a dated line + `-535`). (b) stays OPEN until the Panel approves
  W1 (and BigDev reads the Hindi). (c): the STAFF half seen by this story's browser pass is a dated line *"staff surfaces seen; (c) stays
  OPEN"*; the MEMBER half stays OPEN on DL13 (b). ⛔ Leg marked met ahead of its evidence ([[feedback_record_unattested_no_backfill]]).
- **DL15 — Landing records.** At landing (Task 9): the Row 60 (a) MET line; a dated line under Story 3.17's Policy meaning (*"the wait is
  now built — row `6-39b` landed `<SHA>`"*, the 3.17 sentence ⛔ rewritten — `-527` Consequence 3); 3.17 F16 *"Closed by"* row `6-39b`
  (the claim half; the validity half stays CR-4.6-D7).

## The Panel note (ONE note at Task 0.5 — Q1 blocks GO-LIVE; Q2, Q3 non-blocking, built A; each B re-opens Row 60 (a))

- **Q1 = W1 — the family's words** (`-527` Q3 A asked for them): A — with the person's own number of days (DL11 W1-A, our suggestion); B
  — without a number (W1-B). *What changes for a person, for both:* the family sees the words only once a staff member refuses the claim —
  until then the claim simply waits; they may then ask once for a review, with no time limit; a review can change the result only if a
  date was wrong (the date of death on the certificate, or the day of joining) — a review that agrees with the family that the rule is
  hard cannot open a drive. Cost A: the number shown is the member's own wait — it will be 15 once each real Pariwar is set up, which is
  still to be done before go-live (roster Row 59 (d)); a family may compare it with what they were told at joining. Cost B: less precise
  than the words the Panel paraphrased.
- **Q2 = PQ1 — the day a payer's wait starts:** A — the same day the fee is judged by: the day the payment was recorded, or the earlier day
  the Trust's bank statement shows where the finance officer recorded one (built — DL2); B — also let the finance officer record the bank's
  day for a payer never held on the fee (a payment recorded late but before the death), so that their wait can end earlier (a new row).
  *Disclosed:* the finance officer can ALREADY correct a bank day on a claim that was first held on its fee and is now held only by the
  wait (G10), and after a re-check that day moves the wait. Cost A: a family whose payment was recorded a few days late, but before the
  death, cannot show the earlier bank day to shorten the wait; cost B: the finance officer's power widens to a second kind of claim.
- **Q3 = PQ2 — which length counts:** A — the wait fixed for the member when they joined (built — DL4); B — the Pariwar's rule as it
  stands when the claim is checked. Cost A: a later change to the rule does not reach members who already joined; cost B: one change moves
  every member's cover at once, and members were shown a date that can stop being true.
- **THE ONE FACT (Q1):** the screen that shows a refusal's reason exists in the code, but no family can reach it yet — a family cannot yet
  open their own claim in the app.
- **Told (⛔ asked — [[feedback_told_line_must_not_carry_panel_choice]] re-checked at v1.1: none decides who is helped, told, paid or
  appeals):** TL1 — the check is built and blocks the drive; staff record it. TL2 — the family's line is on a screen no family can reach yet
  (THE ONE FACT); it goes live with that screen. TL3 — nothing yet warns a family BEFORE they file; we will bring the helpline's words before
  go-live. TL4 — a death on or before the joining day still hears *"the person was not a member of the Trust when they died"* (`-525` P3 A) —
  its basis is Q3 B's rejected cost (*"during the wait the person **was** a member"*): a person who died on or before the day of joining was
  ⛔ yet a member. TL5 — a claim held by the wait no longer shows the family *"We need to confirm a few details…"*, as for a late fee (the
  claim cannot go ahead whatever the details). TL6 — wording: the app's home screen calls the wait "Membership lock-in", the draft says
  "waiting period" (DL11).

## Acceptance Criteria

1. **AC1 — The record.** Migration `0224` (hand-written, `0220` the template, guard body copied WHOLE): the three columns, their CHECKs, the
   all-or-nothing coherence CHECK and the N5 CHECK; the guard REPLACED with the three columns immutable (live-DB legs: an UPDATE of each new
   column raises; a superseding UPDATE still succeeds; an anonymize of a member with a checked claim still succeeds); ⛔ new GRANT. A row
   with an outcome but ⛔ length, and a row `fee_outcome 'after_death'` + `'wait_completed'`, are each rejected (live-DB legs). Drizzle
   schema + `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES` LOCKSTEP with the CHECK and the contract (the contracts lockstep test extended).
2. **AC2 — The rule (DL5).** `joining-wait.ts` unit tests: `-527` Q2 A's example as its FIRST named test (join `2026-03-01`, 15 ⇒
   `2026-03-15` within, `2026-03-16` completed); death before the joining day ⇒ within; month end (`2026-01-20` + 15 ⇒ last day
   `2026-02-03`, covered from `2026-02-04`); leap day (`2028-02-20` + 15 ⇒ covered from `2028-03-06`); year turn; length 1 (only the joining
   day is within); length 30; a malformed date, 0, −1, 1.5 ⇒ throws. The file imports only `holiday-resolver` (an import pin).
3. **AC3 — The reads (DL3).** `readJoiningAct` returns `eventId` + `eventVersion` on BOTH arms (its spec extended; callers' types only; the
   writer's act comparison unchanged). `readJoiningWaitLength` domain live-DB legs (raw-seeded streams via the DOMAIN helper — TR1): the
   length on the first `lock_in_entered` after the joining event; ⛔ `lock_in_entered` ⇒ `null`; a malformed payload ⇒ `null`; a
   `lock_in_entered` in ANOTHER Pariwar's row for the same stream id (at a DISTINCT `event_version` — the unique key is `(stream_id,
   event_version)`) ⇒ ignored; two after the joining event ⇒ the first. REAL-PATH legs in an `apps/api` integration spec modelled on
   `vyawastha-shulk/fee-optional.spec.ts` (its `seedLockInClause` + the four gate facts): a payer's Confirm and a Submit through the real
   routes ⇒ the length the clause held at joining; a later amendment of the clause ⇒ the length unchanged (Q3 built A).
4. **AC4 — The check computes and stores the wait (DL2, DL7).** `getPreview` and `postCheck` compute `joining_wait_outcome` from the N1
   joining day + DL4 length + the accepted date of death; the preview returns DL7's fields; the POST stores the three columns; the request
   body is UNCHANGED. API legs, each through the real routes, on a world with `paidAt?` / `lockInDays?` options (TR2): (i) a payer, death on
   the last day of the wait ⇒ `within_wait`, `wait_blocks_approval: true`; (ii) the next day ⇒ `wait_completed`; (iii) a Submit-joiner, the
   same two legs; (iv) a payer with a considered bank date earlier than the recorded date ⇒ the wait counted from the BANK day (a leg where
   the recorded day says within and the bank day says completed); (v) ⛔ `lock_in_entered` ⇒ the GET answers 200 with `joining_wait_found:
   false` and null wait fields, the POST 409 `joining_wait_unreadable`, ⛔ row written, audited `_rejected`; (vi) the IST boundary — a
   joining instant at `18:30:00Z` the day before counts as the next IST day; (vii) a death on the joining day ⇒ `fee_blocks_approval: true`,
   `joining_wait_outcome: 'within_wait'`, `wait_blocks_approval: false`. The preview-body and success-context `toEqual` pins updated with the
   DL7 fields (⛔ dates in the audit context).
5. **AC5 — The writer re-asserts (DL7).** Between the handler's read and the writer's re-read under the lock — a direct-writer leg passing a
   mismatching `lockInEnteredEventId` / length ⇒ `stale`; a stream with ⛔ readable length at the writer ⇒ `joining_wait_unreadable`; ⛔ row
   written either way. ⛔ Recompute of the outcome by the writer is introduced (G3).
6. **AC6 — The gate (DL6).** `MEMBERSHIP_CHECK_WAIT_REASONS` = DL6's seven in order (domain + contracts, lockstep test); legs:
   `within_wait` ⇒ `within_joining_wait` at ALL six approval sites (one `it.each`), the cycle-freeze commit skips it; NULL wait ⇒
   `wait_not_checked`; an unknown string ⇒ `wait_not_checked` (pure gate test, `membership-check-bank-date-gate.test.ts` extended); NULL wait
   + blocking fee ⇒ `fee_after_death`; a death on the joining day ⇒ `fee_after_death` (N5); within the wait AND identity `not_confirmed` ⇒
   `within_joining_wait`; `wait_completed` + everything else passing ⇒ passes. The family's `identity_check_waiting` is `false` under
   `within_joining_wait` and under `wait_not_checked` (two legs — TL5). The leaf's NW1 import scan stays green AND a runtime import of the
   leaf succeeds ([[project_type_only_import_cycle_trap]]). `readMembershipCheckFacts` stays three reads (`VERIFIER_CONSOLE_MAX_READS`
   unchanged at 36).
7. **AC7 — The deny reason (DL8).** Migrations `0225` / `0226` add `died_within_joining_wait` to each enum, ALONE; domain, contracts and
   compat maps updated (`claims-verifier-decision.test.ts` and the other pinned lists extended); P1 deny and final-vote deny with the reason
   SUCCEED while the gate answers `within_joining_wait`, and are REFUSED (409 `<prefix>.died_within_joining_wait_not_shown`) when it
   answers anything else that can coexist (`not_checked`, `wait_not_checked`, `fee_after_death`, passed); `reviseDecision` likewise;
   `resolveEscalation` refuses it; a Super Admin closure refusal with the code is refused (`refusal_reason_invalid`) and
   `correction-closure-lockstep.test.ts` stays green UNCHANGED; `fee_paid_after_death` is REFUSED while the gate answers
   `within_joining_wait` (the existing guard, a new leg).
8. **AC8 — The family's read (DL9).** `readStandingMembershipRefusal` replaces `isFeePaidAfterDeathRefusalStanding` at its caller (`git
   grep isFeePaidAfterDeathRefusalStanding` → empty); the appeal status read returns `refusal_reason: 'not_through_joining_wait'` +
   `joining_wait_days: <int>` for a standing within-wait refusal (P1 and final-vote legs), `'not_a_member_when_died'` + `null` for the fee
   refusal (existing legs' meaning UNCHANGED), `null` + `null` otherwise, and `null` once an appeal upholds-and-reverses (the existing skip).
   The contract parses it (`.strict()` output + the `superRefine`; `claims-membership-check.test.ts`'s "ONE closed value" leg rewritten,
   its name too).
   ⭐ **As built (2026-12-01, code review R1; `-536` Q1 B, v1.4):** `refusal_reason: 'not_through_joining_wait'` and ⛔ `joining_wait_days` — the member
   read carries NO number and ⛔ the `superRefine`; the other values, the rename and the grep-empty check stand. Read against `-536`, AC8 is MET; read
   as written above it is not — the written text is kept as the question put.
9. **AC9 — The family's words (DL11).** `appeal.refused_within_wait` + `"$comment.refused_within_wait"` in `en/claim.json` and
   `hi/claim.json` with the W1 text as answered at Task 0.2 / 0.3; `appeal-status.ts` maps `not_through_joining_wait` to it with
   `eligibleParams: { days }`; `AppealStatusCard.tsx` passes `view.eligibleParams`; a word-for-word table test through the REAL `t()` in
   BOTH locales ([[feedback_stub_must_call_not_transcribe]]) modelled on `panel-473-family-copy-resolves.test.ts` that resolves the key WITH
   THE VIEW'S OWN params (built by `appeal-status.ts` from a status carrying `joining_wait_days: 15`) and equals the approved sentence
   exactly, carries ⛔ `{days}` unfilled, ⛔ reason code, ⛔ "fee" / "शुल्क"; `pnpm i18n:check` and `pnpm microcopy:check` green.
   ⭐ **As built (2026-12-01, code review R1; `-536` Q1 B, v1.4):** the words WITHOUT the number — `appeal-status.ts` maps the value to
   `appeal.refused_within_wait` with ⛔ `eligibleParams`; `AppealStatusCard.tsx` is ⛔ changed (still `t(view.eligibleKey)`); the word-for-word test
   (`joining-wait-family-copy-resolves.test.ts`) resolves the key with no params, EN + HI equal to `-536` item 1, and carries ⛔ a digit, ⛔ a slot,
   ⛔ the reason code, ⛔ "fee" / "शुल्क". Read against `-536`, AC9 is MET; the written text is kept as the question put.
10. **AC10 — The staff surfaces (DL10).** The console control shows DL10 item 3's two lines from the preview and item 4's note ONLY when
    `wait_blocks_approval` (a component leg: a joining-day death shows the fee note and ⛔ the wait note); `joining_wait_found: false` shows
    item 6; the three admin reason maps carry `within_joining_wait` (per-surface variants 1a–1c) and `wait_not_checked`, each pinned —
    `approveBlocked`'s new pin `toEqual` INCLUDING `unavailable`; the deny label in the ONE `reasonCodes` map AND `trusteeReasonCodeLabel`
    widened (a test that the cycle-freeze page shows the label, ⛔ the raw code); the cycle-freeze page's deny filter shows the new code where
    it shows `fee_paid_after_death`; the guard words through `nominee-errors.ts` in both the console and the cycle-freeze page (tests beside
    the fee twins in `membership-check.test.tsx` and `cycle-freeze-page.test.tsx`); a REAL-BROWSER pass of the console (both outcomes) and a
    deny on each surface — or recorded UN-ATTESTED ([[feedback_record_unattested_no_backfill]]).
11. **AC11 — The event and the fences (DL12, N8).** `claim.membership_checked` carries `joining_wait_outcome` on new events; an OLD-shaped
    payload (without it) still parses (a replay leg); the planted-value test uses a server built with `buildServer(deps, { logStream })`
    (test servers otherwise run `logger: false` — footgun #73 (b)): a planted date of death, joining day and last day of the wait appear in
    ⛔ event payload, captured log line or audit context, with a positive control planted.
12. **AC12 — Existing suites stay meaningful (TR1–TR3).** Every 6.39 / 6.39a / 3.17 spec that records a REAL check gains a seeded
    `member.lock_in_entered` (the DOMAIN helper and its API twin — TR1) and is RE-DATED so its "passing" legs place the death AFTER the wait
    (⛔ by shortening the clause or the length to 1 day — that would hide the half); every raw writer in G14 writes the three columns —
    `seedMembershipCheck` (both twins) and `_fee-bank-date-world.ts` `seedCheck` take a `waitOutcome` option whose default comes from the fee
    outcome (blocking ⇒ `'within_wait'`, else `'wait_completed'`), part of the API twin's reuse match; `nameRecord` copies the three
    columns; the 3.17 Submit spec's `before_death` leg keeps its meaning (Submit ≥ L days before the death) AND gains a within-wait twin. ⛔
    Existing assertion deleted to go green — each changed expectation (incl. the ~17 boolean → code assertions of the rename, the `toEqual`
    pins of AC4, the appeal-status view pin) listed in the Completion Notes with its reason.
13. **AC13 — ⛔ Beyond the claim (N6).** `git diff --stat 49c79179 -- packages/domain/src/claim/intake-door.ts
    packages/validity-service/src/payload.ts packages/domain/src/member/state.ts packages/domain/src/claim/fee-bank-date-read.ts
    packages/domain/src/claim/fee-bank-date-persist.ts apps/api/src/modules/member-home` is empty (recorded in the Completion Notes); and a
    unit pin `expect(MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES).toEqual(['after_death','same_day'])` (the file itself is edited).
14. **AC14 — Close.** `ci:local` on a FRESH container on the story's own DB, every job green (or each red named with its known-failure id —
    [[project_known_livedb_test_failures]]); `pnpm --filter @twt/api build` green; the source fence run
    ([[project_source_fence_lives_in_api_unit_suite]]); the no-comparison fence green (TR18).

## Tasks / Subtasks

- [x] **Task 0 — Governance FIRST, ⛔ code** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; confirm `49c79179` is an ancestor of HEAD — if `origin/main` moved, REBASE (backup branch; a ledger
        conflict at most — branch lines on top); `git diff --name-only 49c79179 origin/main -- apps packages scripts` — re-derive G1–G17 if
        any path this story names moved; `git log 49c79179..origin/main -- .decision-log.md _bmad-output docs/launch-gate-inventory` — read
        any new entry; re-read the NUMBERS block across EVERY branch and worktree; re-grep every name in TR13 (EMPTY). `ListAgents` + the
        branch before every commit ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.2 Put DL1–DL15 to BigDev — DL10's lines VERBATIM (each approvable alone, 1a–1c separately), DL2 and its cost (Q2), DL4 (Q3), DL6's
        two reasons, their order and TL5's consequence, DL8's code and its closure exclusion, DL9's member value and new field, DL11's W1-A
        vs W1-B, DL13 (b) — **whether to place a row for mounting the appeal card / the claimant identity** (Row 60 (c)'s member half has
        ⛔ discharge path without one). Record the answers in the Debug Log, then AMEND N1–N9, the ACs and these Tasks to the answers as given
        — a PROPOSED default left standing in an AC gets built ([[feedback_spec_edits_must_propagate_to_tasks]]).
  - [x] 0.3 BigDev reads DL11's Hindi (both candidates) in session, English beside it ([[user_bigdev_reads_hindi_member_copy]]); record the
        read (or edits) verbatim; the `$comment` says "Hindi: read by BigDev <date>" only AFTER that — ⛔ "Panel-approved".
  - [x] 0.4 Decision entry (AUTHOR-COMMIT, the next free number across branches — `-535` at authoring; READ LIVE): DL1–DL15 as answered;
        builds `-527` under `-528`; declares DL2 against the RATIFIED text (`-515` Q1 B, `-522` F4 A, `-527` Q2 A as put and the example
        the Panel was told — a MATCH for Submit, CONSISTENT for a payer) and as consistent with / departing from the author's earlier, ⛔
        ratified reading in `-527`'s "does NOT cover" (⛔ "MATCH" or "NARROWING" against it), in member terms (more families covered); DL4
        as our reading, by analogy to `-525` P1 A (ruled for the fee rule only); DL9's member value minted under `-527` Q3 A (⛔ `-210`
        cl.2); **AMENDS `-474` item 4** (the member read gains `'not_through_joining_wait'` and `joining_wait_days`) **and item 5** (the
        identity-wait line ⛔ shown for `within_joining_wait` or `wait_not_checked`) BY NAME; names Q1–Q3 open and the go-live consequence (a
        B re-opens Row 60 (a)); names the helpline words' commitment (before go-live — DL13 (a)); the staff words approved; ⛔ supersedes a
        ratified entry. Committed ALONE, first ([[project_decision_log_writes_user_inserted]] — stage, try, verify; ask once on a refusal).
  - [x] 0.5 ONE routing note from the template (by path, ⛔ copied):
        `_bmad-output/planning-artifacts/trustee-panel-routing-note-<date>-joining-wait-family-words.md` — Q1–Q3 and TL1–TL6 as in *"The
        Panel note"* above; plain-English question first, THE ONE FACT, options with an honest cost on each (Q1's "what changes" carries the
        refuse-then-told, the one review with no time limit, and what a review can change), evidence LAST — ⛔ Niyamavali text pasted; E4
        commands run. Status WRITTEN, ⛔ sent (BigDev sends). Committed alone. Blocks GO-LIVE only.
  - [x] 0.6 Records: roster Row 60 — a dated line (the row is in build; (a)–(c) as DL14; Q1–Q3 built A, a B re-opens (a); the helpline
        words owed before go-live; (c)'s member half has ⛔ row unless Task 0.2 placed one; ⛔ leg moves); `deferred-work.md` — a section
        *"Story 6.39b Task 0.6"* with DL13 (a)–(d) each with its trigger and Q1–Q3 open (trigger: the ruling); dated lines (⛔ new items)
        under: the 6.19c appeal-card item (a second set of words now waits on it), CR-4.6-D7 / 10.23 Escalation 4 (the CLAIM half in build
        by this row; the validity half untouched), 3.17 W8 (re-triggered with DL13 (c)'s reason), and the dev-seed 30-day item (DL13 (e)).
        Find every item first: `grep -n "6-39b\|F16\|CR-4.6-D7\|lock-in is 30\|AppealStatusCard" _bmad-output/implementation-artifacts/deferred-work.md`
        (paste the command and its hits in the Debug Log — footgun #60 (a)). The row-`6-39b` dated comment in `sprint-status.yaml`; ledger
        line + row `ready-for-dev → in-progress` ([[project_sprint_status_safe_prepend]] — verify `yaml.safe_load` and the row count).
- [x] **Task 1 — The record (AC1)**
  - [x] 1.1 Migration `0224` (hand-written; the guard REPLACE from `0220`'s body, copied whole, in the same file); drizzle schema columns +
        `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES`; contracts mirror + lockstep test. ⛔ Regenerate an applied migration
        ([[project_live_db_test_gotchas]]).
  - [x] 1.2 Live-DB legs (AC1).
- [x] **Task 2 — The rule and the reads (AC2, AC3)**
  - [x] 2.1 `claim/joining-wait.ts` + unit tests (Q2 A's example first) + the import pin.
  - [x] 2.2 `readJoiningAct` widened (`eventVersion` added to the selection; both arms); `readJoiningWaitLength`; TWO test helpers that
        append a `member.lock_in_entered` after a seeded joining event — the DOMAIN one in `packages/domain/tests/integration/_helpers.ts`
        and the API twin beside the worlds — via `memberDomain.projectMemberState(client, { eventType: 'member.lock_in_entered', payload: {
        from_state:'lock-in', to_state:'lock-in', trigger:'lock_in_entered', actor:'member', lock_in_days_at_join: L,
        lock_in_policy_version: <fixture> } })` (it appends at head+1, so it works after both projector-built and raw-inserted joining
        events) — ⛔ `enterLockIn` for the dated worlds (it appends its own joining event at the DB clock and needs a provisioned clause and
        the four gate facts); domain live-DB legs; the REAL-PATH legs in `apps/api` (AC3).
- [x] **Task 3 — The check (AC4, AC5)**
  - [x] 3.1 Handler: GET + POST compute the wait (DL2 day, DL4 length); DL7's preview fields + `superRefine`; `live_check`;
        `joining_wait_unreadable` (POST refusal in the stated order; GET flag) in `MembershipCheckRefusedError`, `REFUSAL_MESSAGES`, the admin
        `refused` map; the write response; the audit contexts.
  - [x] 3.2 Writer: the three columns; the length re-read under the lock.
  - [x] 3.3 The event field (DL12) + the registry description + the replay leg.
  - [x] 3.4 Tests: AC4 (i)–(vii), AC5 — with `paidAt?` / `lockInDays?` added to `WorldOpts`.
- [x] **Task 4 — The gate and the deny (AC6, AC7)**
  - [x] 4.1 The leaf: `wait_not_checked` + `within_joining_wait` in DL6's order (fail closed on any other value); `MEMBERSHIP_CHECK_WAIT_REASONS`
        + contracts mirror; the API words (1c, 2); NW1 scan + runtime import; the pure gate tests.
  - [x] 4.2 Migrations `0225`, `0226` (ALONE each); domain lists, compat maps, contracts; `isSuperAdminRefusalReasonCode`'s exclusion;
        `assertWithinJoiningWaitShown` at the three call sites + `WithinJoiningWaitNotShownError` + its arm in the two translators + message +
        code suffix; `resolveEscalation`'s refusal.
  - [x] 4.3 Tests: AC6, AC7; then the WHOLE 6.39 / 6.39a / 3.17 membership-check, approval-path and correction-closure suites (TR1).
- [x] **Task 5 — The family's read and words (AC8, AC9)** — `readStandingMembershipRefusal` (one SQL; rename the caller; the ~17 test
      assertions); the appeal handler + contract (`refusal_reason` + `joining_wait_days` + `superRefine`); `appeal-status.ts`
      (`eligibleParams`); `AppealStatusCard.tsx`; the two JSON keys + `$comment` keys; the word-for-word test; `appeal-status.test.ts`.
      ⭐ *2026-12-01, code review R1:* ticked against the BUILT scope — per `-536` Q1 B the read returns the reason only: ⛔ `joining_wait_days`, ⛔ the
      `superRefine`, ⛔ `eligibleParams`, ⛔ an `AppealStatusCard.tsx` change (see AC8, AC9, DL9, DL11 above).
- [x] **Task 6 — The staff surfaces (AC10)** — the console lines + note (on `wait_blocks_approval`) + the unreadable line; the three reason
      maps (per-surface); `reasonCodes` + `trusteeReasonCodeLabel`; the cycle-freeze filter; the guard words in `nominee-errors.ts`,
      `VerifierConsoleRoute.tsx`, `CycleFreezePage.tsx`; component tests; the browser pass (or un-attested).
- [x] **Task 7 — Fixtures and existing suites (AC12)** — every raw writer in G14; the worlds' `lock_in_entered`; re-date the passing legs;
      the Submit spec's within-wait twin; the changed-expectation list.
- [x] **Task 8 — Close (AC11, AC13, AC14)** — the planted-value fence (captured log stream); the N6 diff-stat + the value pin; `ci:local` on
      a FRESH container; the API build; the source fence; the no-comparison fence; roster Row 60 dated lines — *"(a) built on the branch, ⛔
      met"* and, if the browser pass ran, *"(c) staff surfaces seen; (c) stays OPEN"* (only with evidence); `deferred-work.md` dispositions
      (re-run Task 0.6's grep; each item named, *"Not addressed"* items with a reason); Completion Notes, File List, Change Log; Status →
      review.
- [x] **Task 9 — At landing (⛔ before)** — DL15: Row 60 *"(a) MET"* with the landed SHA; the dated line under Story 3.17's Policy meaning;
      3.17 F16 *"Closed by"* row `6-39b` (claim half). [[feedback_closure_language_precision]].
      ⭐ *2026-12-01, LANDED (`1aa4c4ae`, PR #364, fast-forward `49c79179..1aa4c4ae`):* done — Row 60 "(a) MET" with the SHA (`inventory-roster.md`); the dated line
      under Story 3.17's Policy meaning; 3.17 F16 "Closed by" (`deferred-work.md`, the claim half; the validity half stays CR-4.6-D7); `6.39b-D2` closed on
      `main`; `6.39b-W3` partly answered; the new `6.39b-LW1`; ledger `2026-12-01o`.

### Review Findings

2026-12-01 — `bmad-code-review 6.39b on worktree`, reviewed HEAD `084d2a75`; diff = `49c79179...084d2a75`, CODE ONLY (68 files, +2610 / −175;
the eight records files — this story, the decision log, deferred-work, sprint-status, epics, the routing note, the roster, the friction budget — were
left out at BigDev's choice: *"proceed with code-only diff"*). Three independent read-only layers in parallel (Blind Hunter on the diff alone; Edge
Case Hunter and Acceptance Auditor with the worktree), then every finding read against the code at its location. The tree was re-checked after the
layers finished: clean, HEAD unchanged. **0 decision-needed, 5 patch, 3 defer, 17 dismissed. No HIGH finding survived triage; R1 is the one MEDIUM
(tolerable: the RECORD contradicts the ratified `-536`; the code is right and byte-equal to `-535` item 2 and `-536` item 1).** **No Panel question**
(§0 gate: nothing any member, family or staff member is shown, told, owed or allowed changes — every approved word was checked equal by the
Auditor; the rest is engineering and records). Findings were recorded before any action was chosen. Two checks of mine beyond the layers:
migrations `0224`–`0226` are free on every local ref (`git for-each-ref` over heads and remotes), and `git status` was clean after the layers.

- [x] [Review][Patch] **R1 (MEDIUM) — the story still orders option A after `-536` Q1 B, and its Completion Notes / File List name changes the tree does
  not contain.** AC8 (`joining_wait_days` + the `superRefine`), AC9 (`eligibleParams: { days }`, `{days}` unfilled, a not-yet-approved `$comment`),
  DL9, DL11, N9 and the ticked Task 5 still prescribe the number; only the Dev Record and Change Log v1.4 say `-536` removed it, so read literally
  AC8 / AC9 are NOT MET (against `-536` they are MET — the Auditor and I both read the code). The Completion Notes list `appeal-status.test.ts`
  gaining `eligibleParams: null` (`grep -c eligibleParams` there = 0) and `panel-473-family-copy-resolves.test.ts` gaining a `joining_wait_days:
  null` fixture, and the File List names `AppealStatusCard.tsx` and `panel-473-family-copy-resolves.test.ts` — `git diff --stat 49c79179` is
  empty for both. Fix: a dated supersession ANNOTATION at each of those items pointing at `-536` (annotate, ⛔ rewrite —
  [[feedback_supersede_never_reinterpret]]), and a dated strike on the two false Completion-Notes entries and the two File-List names, each with
  its reason. Checklist family 10 (closure honesty); [[feedback_spec_edits_must_propagate_to_tasks]]. [this file: AC8, AC9, DL9, DL11, N9, Task 5,
  Completion Notes List, File List]
- [x] [Review][Patch] **R2 (LOW) — three comments / a title that `-536` and the Row 60 (b) read made false.** (a) `joining-wait-family-copy-resolves.test.ts`
  header: *"no render harness exists"* is false — `git ls-files apps/mobile/tests/unit | grep render` lists the 6.36c harness (`announcement-channels-render`,
  `banner-host-render`, …); the sentence was inherited from `panel-473-family-copy-resolves.test.ts`. Say what is true: this test does not render
  the card, and `AppealStatusCard.tsx` calling `t(view.eligibleKey)` is read from source, ⛔ run. (b) The same header says *"BigDev's read of the full
  sentence is owed: Row 60 (b)"* — read and MET at `c4bc0910`. (c) Its `describe` title *"the family is told why"* is the claim TR10 forbids while
  the card is on no screen — name the KEY resolving instead. (d) `membership-check-approval.spec.ts` AC8 `describe` comment: *"with the length on the
  claim's live check"* — false since v1.4. [apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts:2-7,33;
  packages/domain/tests/integration/claim/membership-check-approval.spec.ts:573]
- [x] [Review][Patch] **R3 (LOW) — dead test setup that carries a false comment.** `readStandingMembershipRefusal` reads `events_log`,
  `claim_verifier_decisions` and `claim_state_trustee_decisions` — ⛔ `claim_membership_checks` — so `appeal.spec.ts`'s new
  `if (reasonCode === 'died_within_joining_wait')` branch (an accepted certificate + a seeded `within_wait` check, commented *"its 15-day length is
  what the family is told"*) seeds a row nothing reads, and the sentence is false after Q1 B. Remove the branch and, if nothing else uses them, the
  two imports. Likewise `membership-check.spec.ts` adds `PAID.within_wait`, `FEE_DATE.within_wait` and `WAIT_LAST_DAY.within_wait` and a comment
  naming a *"within-wait twin"* — no leg passes `fee: 'within_wait'` (the four `within_wait` hits in that file are `joining_wait_outcome` strings), and
  `fee_blocks_approval: fee !== 'before_death'` would be WRONG for that key; the real twins are in `membership-check-joining-wait.spec.ts`,
  `membership-check-submitted.spec.ts` and `fee-bank-date-check.spec.ts`. Remove the three keys; point the comment at those. Re-run both specs on a
  live DB after the edit. [apps/api/tests/integration/claims/appeal.spec.ts:217-225, :48;
  apps/api/tests/integration/claims/membership-check.spec.ts:36-48]
- [x] [Review][Patch] **R4 (LOW) — orphaned JSDoc.** The `DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_MESSAGE` block was inserted between
  `FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE`'s `/** … fee_paid_after_death_not_shown */` and the constant it documents, so the fee constant has no doc
  and a `/**` block, a `//` comment and a second `/**` stack above the new one. Move each doc onto its own constant. Comment-only.
  [apps/api/src/modules/claims/membership-check-required-message.ts:33-41]
- [x] [Review][Patch] **R5 (LOW) — the console packet test enumerates only the five pre-6.39b gate reasons.** G14 names the hard-coded lists a new
  wait reason must extend; the `membershipCheckGate.reason` cast (line 173) and the `for (const reason of [...])` parse loop (line 245) still carry the
  original five, so no test shows the verifier-console packet accepting `wait_not_checked` or `within_joining_wait`. The contract is right BY
  CONSTRUCTION (`MembershipCheckGateStatus.reason` is `MembershipCheckWaitReason.nullable()`), so this is a coverage gap, not a defect. Add both
  reasons to the cast and the loop. [packages/contracts/tests/claims-verifier-console.test.ts:173,245]
- [x] [Review][Defer] **W1 (LOW) — an ESCALATED card told to "refuse it in the final vote" with a reason the card does not offer.** `CycleFreezePage`
  words the `membership_check_required` error with the `final_vote` map whatever the card's bucket, and `PendingCaseCard` hides `fee_paid_after_death` /
  `died_within_joining_wait` outside `ready_to_freeze` (`resolveEscalation` refuses them). The 6.39 / 3.17 fee reason has the identical behaviour; the
  new line copies it and the seven staff lines are BigDev-approved verbatim (`-535` item 2). Fixing it changes approved words — BigDev's call.
  [apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx:73-78; PendingCaseCard.tsx:139-141] — deferred, pre-existing (`6.39b-W1`).
- [x] [Review][Defer] **W2 (LOW, UNPROVEN) — `readStandingMembershipRefusal` could report an earlier vote's reason after a non-vote trustee denial.** It
  picks the latest denying event type, then any LIVE `frozen_vote` row with a denied outcome and either reason. A reversed claim denied again through a
  closure-chain refusal would leave the old live `frozen_vote` row in place. Neither layer nor I could construct the path (the one-live-row-per-phase
  index makes any new vote supersede; the closure chain's phase differs); the 6.39 boolean read had the same shape. [packages/domain/src/claim/
  membership-check-read.ts:296-341] — deferred, pre-existing shape (`6.39b-W2`).
- [x] [Review][Defer] **W3 (LOW) — AC14 PARTIAL: no single all-green `ci:local` on the post-`-536` tip.** After `15703aae` (the `-536` build) only targeted
  suites ran (mobile, contracts, two domain specs, the API appeal spec, i18n, microcopy, `tsc` ×5); the `@twt/api` build, the source fence and the
  no-comparison fence were last recorded at `e0b65415`. The Completion Notes word this honestly (*"stated, not claimed"*). Owed at landing, Task 9 —
  ⛔ pre-existing, a to-do. [this file: Task 9; AC14] — deferred to landing (`6.39b-W3`).
  ⭐ *2026-12-01, LANDED:* partly answered — `ci.yml` green at the tip (PR run 41 / 41; `main`'s run 41 / 41 on attempt 2); ⛔ `ci:local` on a fresh container at
  the landing tip is still unrun, so W3 stays open for that alone.

**Dismissed (17), each read in code** — the reasoning, so a later pass does not re-raise them:
(1) *Pre-0224 checks have no way out / no backfill* (Blind MED, Edge #1): the spec states `wait_not_checked` is for checks recorded before this story
and **not in production** (DL6, the gate text); the re-check works in the review window, and a `state_trustee_approved` claim holding a pre-0224 check
exists only on a database that already holds claims — none in production ([[project_not_in_production_merge_is_not_golive]]). (2) *Length not validated,
`smallint` overflow* (Blind MED, Edge #3): the only emitter, `enter-lock-in.ts`, writes `members.lock_in_days_at_join` (`smallint`) in the SAME
transaction, so an out-of-range event never exists; reaching it needs a raw-written event. (3) *Four hand-copied deny-only lists, one fails open*
(Blind MED): the closure exclusion IS pinned — `correction-closure-lockstep.test.ts:43` filters the domain predicate against the contract's three-value
list, so deleting `code !== 'died_within_joining_wait'` turns it RED, and `membership-check-approval.spec.ts:974` asserts it directly; the fee reason
set the shape. (4) *The wait counts from the fee-judged day, not the lock-in day* (Blind MED): RULED — `-536` Q2 A, *"a payer's wait starts on the day
the fee is judged by"*. (5) *`stale` ships words known untrue for it*: documented, and unreachable in production (one transaction writes both events).
(6) *`REFUSED_AT` weekday / holiday dependence*: the two specs use calendar-day arithmetic only (grep for weekday / holiday / `getUTCDay`: empty); a BigDev
request (6.39b-D2). (7) *`fee-bank-date-concurrency` fixture mishandles `same_day`*: its `feeOutcome` parameter is typed `'before_death' | 'after_death'`.
(8) *Magic `15` and three copies of one English sentence*: test fixtures / pinned copies. (9) *`MembershipCheckJoiningWaitOutcome | string | null`*:
typed wide on purpose, documented. (10) *The console shows a wait line beside the fee note when the fee already blocks*: the line is DL10 item 3,
approved verbatim; only the NOTE is conditional (TR11), and N5 makes the fee outcome answer first. (11) *`$comment` keys in the locale bundles*: the
established pattern — 16 `$comment` lines in `en/claim.json` alone, plus 14 other namespaces. (12) *Journal `when` ahead of the clock*: 0224–0226 continue the
siblings' +60 000 ms steps from `0219` (the repo's convention, [[project_sibling_migration_when_order_shared_db]]). (13) *New `claim` → `member`
runtime import*: `intake-door.ts` and `nominee-correction-persist.ts` already import `../member/*` at runtime, and `member/events.ts` and its direct
imports (`moderation/events`, `restoration-discipline/events`, `audit-shape`, the identity-validations schema) import nothing from `claim` — read two levels
down, ⛔ the full transitive closure. (14) *Revise route / API-schema docs unmapped*: `WithinJoiningWaitNotShownError` is mapped beside its fee twin in both handler files; the
claims schemas are not in `emit-openapi.ts` (Auditor). (15) *Fee-rule boundary coverage moved out of the main spec*: TR2's re-date; the day-before
boundary stays pinned in `membership-check-bank-date-gate.test.ts` and the 6.39a twin. (16) *AC7 has no route-level closure-refusal leg* (Auditor F6): by
construction as in (3), the fee-code precedent. (17) *Out-of-AC fixture change* (Auditor F9, INFO): authorised, 6.39b-D2.

**Patch round (2026-12-01; BigDev: "1" — apply every patch).** R1–R5 applied. Each is an annotation, a comment, a test fixture or a doc order — ⛔ behaviour.
Files: this story (R1); `apps/api/src/modules/claims/membership-check-required-message.ts` (R4 — the fee constant back under its own doc, the 6.39b
constant after it: against `main` that file is now a pure addition); `apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts` (R2);
`packages/domain/tests/integration/claim/membership-check-approval.spec.ts` (R2, one comment); `apps/api/tests/integration/claims/appeal.spec.ts` (R3 — the
dead seed branch and its import); `apps/api/tests/integration/claims/membership-check.spec.ts` (R3 — the three dead `within_wait` keys; `PAID`, `FEE_DATE` and
`WAIT_LAST_DAY` are only INDEXED by the fee literals the legs pass, ⛔ iterated, so no leg was lost); `packages/contracts/tests/claims-verifier-console.test.ts` (R5).
**Checked:** `claims-verifier-console` 20/20 (the loop now parses the two wait reasons); mobile family-copy 4/4; ESLint (each package's own cwd) clean on the SIX
code files (three API, one contracts, one mobile, one domain — "five" in the first draft of this note was a miscount, fixed in round 2, R10); `@twt/api` `tsc --noEmit` exit 0; `appeal.spec.ts` + `membership-check.spec.ts` LIVE on `twt-6-39b-pg` (`:5447`, postgres:16.16, migrated through
`0226`; the shell's `:5432` `DATABASE_URL` untouched) — 40/40, ⛔ skipped. **⛔ NOT run:** the domain spec (one comment edited; ESLint only), a full `ci:local`
(`6.39b-W3`), mobile `tsc` (its tests are outside it). ⚠ The patch diff was READ by the reviewer, ⛔ re-run through the three layers
([[feedback_review_the_fix_diff_before_commit]]) — it changes no behaviour, but that is the reviewer's claim; run the layers on `git diff HEAD` before the
commit if it should be checked. **Uncommitted.** Row `review → done` = REVIEW COMPLETE, ⛔ landed: Task 9 and `6.39b-W3` are owed at landing.

### Review Findings — round 2 (the patch diff)

2026-12-01 — `bmad-code-review` re-run on the PATCH diff (BigDev: "2" → "proceed as described"): `git diff HEAD` over the six code / test files (146 lines,
+28 −25) for all three layers, plus the 227-line story-file diff for the Acceptance Auditor to fact-check the R1 annotations; HEAD `084d2a75`, uncommitted. Same three
read-only layers (Blind Hunter on the diff alone; Edge Case Hunter and Acceptance Auditor with the worktree), every finding read against the code. Tree re-checked
after: the same nine modified files, nothing untracked. **0 decision-needed, 5 patch, 0 defer, 7 dismissed. No HIGH finding.** **No Panel question** (§0 gate: nothing
a member, family or staff member sees or is owed changes). **⚠ The round found a regression the first patch round introduced (R6) — the "no behaviour change" claim of
the Patch round note held for the code, ⛔ for the strength of a test.** Findings recorded before any action was chosen.

- [x] [Review][Patch] **R6 (MEDIUM) — R3 over-removed: the seeded check in `appeal.spec.ts` was a PLANT, ⛔ dead setup.** Round 1 called the `died_within_joining_wait`
  seed dead because `readStandingMembershipRefusal` never reads `claim_membership_checks` — true, and exactly why it mattered: the same test asserts
  `not.toHaveProperty('joining_wait_days')` and `JSON.stringify(body)` `.not.toMatch(/died_within_joining_wait|within_joining_wait|within_wait/)`, and with NO check
  on file those assertions cannot fail if the family read ever starts to copy a field from the claim's live check. A planted `within_wait` check with a 15-day length
  makes them bite (the planted-value-fence shape of AC11). Only the COMMENT was false (*"its 15-day length is what the family is told"*, a Q1 A statement). Fix: RESTORE the
  accepted certificate + the `within_wait` check and the import, and replace the comment with the true one — a PLANT the family read must ignore. Re-run `appeal.spec.ts` live.
  Found by Blind Hunter (MED) and Edge Case Hunter (LOW, unproven reachability); confirmed by reading the assertions.
  [apps/api/tests/integration/claims/appeal.spec.ts:216-217 (the comment I left), :404-415 (the assertions), :47-48 (the import)]
- [x] [Review][Patch] **R7 (LOW) — the `it` title still says "as the card calls it".** R2 renamed the `describe` because this test never renders the card; the per-locale `it` title
  keeps a claim about how the card calls `t()`, which is read from source (`AppealStatusCard.tsx`), ⛔ run. Reword it to what is asserted: the view's key resolves, with no
  params, to the approved sentence exactly. [apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts:36]
- [x] [Review][Patch] **R8 (LOW) — R3's new comment in `membership-check.spec.ts` overstates: "within-wait twins are NOT in this spec".** They ARE: the `same_day` and `after_death` preview
  legs assert `joining_wait_outcome: 'within_wait'` (the death is on or before the joining day, so the wait is also "within" — and the FEE answers first, N5). What is NOT here is the
  one combination the deleted `within_wait` key stood for: paid BEFORE the death, death AFTER the joining day but inside the wait. Say that, and name where it lives
  (`membership-check-joining-wait.spec.ts` AC4 (i), `membership-check-submitted.spec.ts`, `fee-bank-date-check.spec.ts` — all three checked by the Auditor).
  [apps/api/tests/integration/claims/membership-check.spec.ts:37-40]
- [x] [Review][Patch] **R9 (LOW) — R1's list was incomplete: six more option-A statements are still un-annotated.** The same class as R1, outside the items it named: the summary paragraph's
  *"built on DRAFT words that block go-live"* (story line ~57); TR12 (*"`{days}` and key loops"* — moot, no slot); Completion Notes — *"The family's line — `{days}` is filled from
  `joining_wait_days`"*, the AC8 bullet (*"`not_through_joining_wait` + `joining_wait_days`"*), the AC9 bullet (*"DRAFT words (byte-equal to `-535`) … `$comment` NOT YET
  PANEL-APPROVED … with the VIEW's params"*), and the AC12 line (*`toEqual({ reason: 'fee_paid_after_death', waitLengthDays: null })`*). `git grep waitLengthDays -- apps packages` is empty;
  `grep joining_wait_days apps/mobile` is empty. The "The Panel RULED" bullet already supersedes them, which softens it. Fix: the same dated supersession annotation, appended, ⛔ rewritten.
  Found by the Acceptance Auditor (F1); each line confirmed by `grep`. [this file: the summary paragraph, TR12, Completion Notes List]
- [x] [Review][Patch] **R10 (LOW) — four small inaccuracies in the patch round's own records.** (a) The File List omits `packages/contracts/tests/claims-verifier-console.test.ts` (R5) — the
  Patch round note names it, the list does not. (b) The DL11 annotation says `$comment.refused_within_wait` *"was updated at `c4bc0910`"*: the words were changed at `15703aae` (the
  `-536` build — the NOT-YET-PANEL-APPROVED text removed) AND the `$comment` was touched again at `c4bc0910` (BigDev's read) — name both. (c) The Patch round note and the sprint-status
  ledger say *"ESLint clean on the five code files"*: I linted SIX (three API, one contracts, one mobile, one domain) — fix the count in both. (d) The ledger says annotations went on
  *"the Dev Record"*; the list I annotated is the Project Structure Notes' *"Updated (mobile / i18n)"* — fix the label. Found by the Acceptance Auditor (F2–F5); each confirmed.
  [this file: File List, DL11 annotation, Patch round note; sprint-status.yaml: the `2026-12-01j` ledger line]

**Dismissed (7), each read in code:** (1) *Coverage "moved out" of `membership-check.spec.ts` on an unverifiable comment* (Blind MED): the deleted `within_wait` key was NEVER used — nothing
moved, nothing was lost — and the Auditor confirmed the three named twins exist (`membership-check-joining-wait.spec.ts` AC4 (i); `membership-check-submitted.spec.ts` L211-214;
`fee-bank-date-check.spec.ts` L143); R8 fixes the comment. (2) *A human-approval record in a test comment* (Blind LOW): this repo's tests carry decision ids and roster rows routinely, and
the header already did (*"owed: Row 60 (b)"*). (3) *The `⛔` glyph reads as a prohibition* (Blind LOW): the story's own GLYPH REGISTER defines it (`⛔` negates the word it precedes);
the `it` name with `⛔ a length` is text that was already in the diff. (4) *The console test's reason list is hand-copied from the schema* (Blind LOW): the pre-existing idiom, and Edge Case
Hunter proved both new values are REAL members of `MEMBERSHIP_CHECK_WAIT_REASONS` and agree with the domain tuple; R5's stated gap is closed. (5) *The approval-spec change is a comment and
pins nothing* (Blind LOW): the leg asserts `toEqual({ reason: 'died_within_joining_wait' })` — the comment is true. (6) *"Struck" has no strikethrough markup* (Auditor INFO-1): a label; the
original text is intact as the line prefix and each carries its reason. (7) *Status `done` while Task 9 is open and AC14 PARTIAL* (Auditor INFO-2): disclosed in the Patch round note,
Change Log v1.6, the ledger and `6.39b-W3`. (Also confirmed, not findings: the moved fee constant is byte-identical; the reorder has no TDZ or importer risk; the old `describe` title is
selected by nothing.)

**Patch round 2 (2026-12-01; BigDev: "1" — apply every patch).** R6–R10 applied. R6 RESTORES the planted check in `appeal.spec.ts`: the seed block and its import are byte-identical to `HEAD`, so that file's diff against `HEAD` is the corrected COMMENT alone. R7–R8 reword one test title and one comment; R9–R10 are records only (six option-A statements annotated, the File List, the DL11 attribution, the ESLint count, the ledger's list name). **Checked:** mobile family-copy 4/4; ESLint clean on the three touched test files; `@twt/api` `tsc --noEmit` exit 0; `appeal.spec.ts` + `membership-check.spec.ts` LIVE on `twt-6-39b-pg` (`:5447`) 40/40, ⛔ skipped. ⚠ R6's control holds BY CONSTRUCTION (a planted value for the two assertions to catch) — ⛔ mutation-proven: no mutant of the appeal handler was run. ⛔ NOT re-run through the three layers a third time: R6 restores lines already in `HEAD`, R7–R8 are a title and a comment, R9–R10 are the reviewer's own records. **Uncommitted.** Row stays `done` = REVIEW COMPLETE, ⛔ landed (Task 9 and `6.39b-W3` at landing).

## Dev Notes

### Traps

- **TR1 — Every real check now needs a `lock_in_entered`.** ⛔ claim spec seeds one (G14). Without it every POST in 6.39 / 6.39a / 3.17
  specs answers 409 `joining_wait_unreadable`. Seed it through the two helpers (Task 2.2), paired to the joining event — ⛔ per-spec raw
  INSERTs with guessed versions; ⛔ a domain spec importing `enterLockIn` (it lives in `apps/api`).
- **TR2 — The dates in existing specs fall INSIDE the wait.** Every "passing" fee leg on `main` puts the joining (paid / bank / Submit) day
  ONE to eleven days before `DEATH` (G14). Under this story those become `within_wait`. Re-date so the PASSING legs are ≥ the seeded length
  before the death, add `paidAt?` / `lockInDays?` to `WorldOpts`, and keep a within-wait twin — ⛔ shorten the clause or the length to 1
  day to make them green ([[feedback_gate_scope_semantic_coverage]]).
- **TR3 — The raw writers' NULL.** A raw insert without the three columns ⇒ NULL ⇒ `wait_not_checked` ⇒ every approval in ~46 files waits.
  Fix EVERY writer in G14 (both greps — raw SQL AND drizzle `insert(schema.claimMembershipChecks)`), `nameRecord`'s `INSERT … SELECT`
  (copy the three columns), and the API twin's reuse match. The RLS policy-regression specs may stay all-NULL.
- **TR4 — The dev seed is 30, real Pariwars 15 (to be set)** (G7). Tests read the length from whatever `lock_in_entered` they seed; ⛔
  assume 15 or 30 in an assertion without seeding it. ⛔ Change the seed (`-526` item 3).
- **TR5 — `addCalendarDays` is calendar arithmetic on `YYYY-MM-DD`.** Convert the joining INSTANT to its IST day FIRST (`istDateOf` /
  `feeDateOf`), then add days. ⛔ `Date#setDate`, ⛔ adding `ms` (the widget's way — G17).
- **TR6 — The leaf stays a leaf.** `membership-check-approval.ts` may import nothing new: the gate reads `joining_wait_outcome` from the
  live-check row it already reads (add the column to `readMembershipCheckFacts`' raw SELECT); ⛔ import `joining-wait.ts` into it (the
  rule runs in the handler). Run the NW1 scan AND a runtime import.
- **TR7 — `ALTER TYPE … ADD VALUE` in the migrator's single transaction.** ⛔ SQL in `0224`–`0226` (or any migration in the same run) may
  NAME `died_within_joining_wait` (55P04 — footgun #75 (b)). Seeds and tests that use it run after the migrator commits.
- **TR8 — The widget is not the rule.** G17: the member-home widget's date is the same or LATER than DL5's first covered day — ⛔ change it
  (N6), ⛔ cite it as evidence of the rule.
- **TR9 — The admin maps fall back silently** (G16). A missing entry shows *"Membership check needed"*; `approveBlocked` is pinned only
  `toMatchObject` — make the new pins `toEqual` (with `unavailable`), and extend the surface and refusal loops.
- **TR10 — The family line is unreachable.** ⛔ Claim in any record that a family "is told" — the card is on no screen and the routes 404
  (G13). The word-for-word test proves the KEY resolves with the view's params, ⛔ that a family sees it. Row 60 (c)'s member half stays
  OPEN.
- **TR11 — N5 precedence is load-bearing.** A death on or before the joining day is ALSO within the wait; `fee_after_death` must answer
  first (DL6), and the console's wait note must key on `wait_blocks_approval`, ⛔ on `joining_wait_outcome` — else staff are sent to a
  reason the server refuses.
- **TR12 — `{days}` and key loops.** A test that loops over every `claim.json` key calling `t()` without params now THROWS on
  `appeal.refused_within_wait` (footgun #27; `interpolate` throws) — give the loop the param or exclude by exact name, ⛔ by pattern.
  ⭐ *2026-12-01, code review round 2 (R9): MOOT after `-536` Q1 B — the shipped `appeal.refused_within_wait` carries ⛔ a `{days}` slot (the word-for-word test
  asserts no `{` or `}`), so a no-params loop does not throw on it. The trap is kept as written.*
- **TR13 — Grep the new names before minting** (footgun #63 (b)): `died_within_joining_wait`, `within_joining_wait`, `wait_not_checked`,
  `not_through_joining_wait`, `joining_wait_unreadable`, `joining_wait_outcome`, `joining_wait_days`, `joining_wait_found`,
  `wait_blocks_approval`, `lock_in_entered_event_id`, `readStandingMembershipRefusal`, `readJoiningWaitLength`,
  `WithinJoiningWaitNotShownError`, `appeal.refused_within_wait` — each EMPTY at Task 1 (all empty at `49c79179`).
- **TR14 — The guard function must be REPLACED, ⛔ appended.** Copy `0220`'s body whole and add the three columns; a missing column is
  silently mutable ([[project_append_only_guard_names_erasure_columns]]).
- **TR15 — Clock ties in live-DB legs.** Seed the joining and lock-in events with explicit `occurred_at` and versions; compare days in SQL
  or as strings, ⛔ JS `Date` ms ([[project_db_clock_ordering_tests_tie]]).
- **TR16 — `vitest -t` with parentheses** matches nothing ⇒ "all skipped", rc 0 ([[project_vitest_t_filter_regex_false_green]]) — escape,
  and require "1 failed" on every RED-first run.
- **TR17 — The closure exclusion list.** `isSuperAdminRefusalReasonCode` admits any new deny-only trustee code by default (G12) — the
  lockstep test turning red is the SIGNAL to add the exclusion, ⛔ to widen the contract.
- **TR18 — The no-comparison fence.** `nominee-name-no-comparison-fence.test.ts` (`FENCED_FILES`, 65) covers
  `claims.membership-check.handlers.ts`, `contracts/claims/membership-check.ts` and the console control: in those files ⛔
  `x.toLowerCase() ===` and ⛔ `localeCompare` (compare days with the DL5 function or plain string `<` / `>=` as `fee-death-date.ts` does).

### What this story does ⛔ do

⛔ The door, the helpline, the validity payload, the lifecycle (no `lock_in_expired`), the member-home widget, the 6.39a page and writer,
the fee rule, the dev seed, a new permission key, a new event type, a new roster row, a feature flag, any text message.

### Previous story intelligence (6.39a — landed; 3.17 — landed; 6.27f the last commit)

- 6.39a minted a wait reason rather than reuse `stale` because `stale`'s words name the certificate — DL6 follows it.
- 6.39a's reviews found the admin maps' silent fallback and the read budget pins; four fix-diff rounds were spent on the form vs a reload —
  this story adds ⛔ form.
- 3.17 widened the check with a second joining kind and replaced the guard (`0220`); its R24 fixed `readJoiningAct`'s bound
  (`selectDistinctOn` + `.limit(2)`) — keep that bound when widening (DL3). 3.17's handler added `joining_submitted_event_id` to the audit
  context only for Submit, to keep 6.39's `toEqual` pin — this story changes the pin deliberately (DL7) and lists it.
- Both stories proved RED-first per named leg and restored observable mutants byte for byte; `ci:local` on a fresh container.

### Git intelligence

The last five commits on `main` are Story 6.27f's records and landing (ground-inspection URL binding) — ⛔ path this story touches. 3.17
landed earlier (`0220`, `enter-lock-in.ts`, `readJoiningAct`); 6.39a (`0219`, `fee-bank-date-*`). Branches `story/11a.4-…` and
`story/11b-18-…` hold unlanded commits; ⛔ one touches the membership check.

### Latest technical information

⛔ New library. Postgres `ALTER TYPE … ADD VALUE` may run inside a transaction (PG ≥ 12) but the value is unusable until commit (TR7). CI
runs `postgres:16.16` vs local 16.14 ([[project_pg1616_leakproof_cast_index_qual]]) — ⛔ new index or RLS policy here. ⛔ Claims schema is
registered in `emit-openapi.ts` — `openapi/v1.yaml` and its determinism gate are unaffected.

### Project Structure Notes

- New: `packages/domain/src/claim/joining-wait.ts` (+ test), `packages/domain/migrations/0224_claim-membership-check-joining-wait.sql`,
  `0225_verifier-reason-died-within-joining-wait.sql`, `0226_state-trustee-reason-died-within-joining-wait.sql` (names indicative; numbers
  READ LIVE), an `apps/api` real-path spec for AC3, the Task 0.5 note.
- Updated (domain): `schema/claim_membership_checks.ts`, `claim/membership-check-read.ts`, `membership-check-persist.ts`,
  `membership-check-approval.ts`, `errors.ts`, `events.ts` (claim), `verifier-decision.ts`, `state-trustee-decision.ts`,
  `correction-closure.ts`, `verifier-decision-persist.ts`, `state-trustee-decision-persist.ts` (the guard call sites);
  `packages/events/src/registry.ts`.
- Updated (contracts): `packages/contracts/src/claims/{membership-check,verification-decision,cycle-freeze,appeal}.ts`.
- Updated (API): `apps/api/src/modules/claims/{claims.membership-check.handlers,membership-check-required-message,claims.appeal.handlers,claims.verification-decision.handlers,claims.cycle-freeze.handlers}.ts`.
- Updated (admin): `apps/admin/src/modules/claim-verification/{MembershipCheckControl.tsx,i18n-en.ts,nominee-errors.ts}`,
  `routes/VerifierConsoleRoute.tsx`, `cycle-freeze/{PendingCaseCard.tsx,CycleFreezePage.tsx}`.
- Updated (mobile / i18n): `apps/mobile/lib/appeal-status.ts`, `apps/mobile/components/claim/AppealStatusCard.tsx`,
  `packages/i18n/locales/{en,hi}/claim.json`.
  ⭐ *2026-12-01, code review R1:* `AppealStatusCard.tsx` is ⛔ in this list's truth — `git diff --stat 49c79179` is empty for it; the `-536` build left the
  card as `t(view.eligibleKey)`. Listed here before v1.4; struck, not removed.
- Updated (tests): the G14 writers and lists, the 6.39 / 6.39a / 3.17 specs.

### References

`.decision-log.md` `2026-11-28-527`, `-528`, `-525` (P1, P3, P5), `-526` item 3, `-515` Q1 B, `-522` F4 A / F5 B, `-473` (Q1 B, Q3 B),
`-474` items 4–6 · roster Rows 59 (d), 60 · `deferred-work.md` CR-4.6-D7, 10.23 Escalation 4, 3.17 F16 / W8, the dev-seed 30-day item, the
6.19c appeal-card item · Story files 6.39, 6.39a, 3.17 (I5, DL4, F16, R54) ·
`trustee-panel-routing-note-2026-11-28-joining-wait-at-claim-time.md` (RULED) · the template · Niyamavali §1.3, §2.1, §2.2, §3.3 (private
copy, paraphrased).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 6.39b on worktree`, 2026-12-01.

### Debug Log References

- **v1.1 validation (2026-12-01, `bmad-create-story` validate; BigDev: "once story is ready run validate and apply findings")** — three
  fresh-context read-only validators. Governance: 2 critical (V-G1 Niyamavali text quoted in a public repo; V-G2 TL1 carried the told/appeal
  choice), 12 should-fix, 8 low. DB / domain: 5 should-fix (V-D1 G10 wrong — the 6.39a correction path exists; V-D2 `wait_not_checked`
  precedence broke the landed fee-deny path; V-D3 raw writers under-listed; V-D4 a GET 409 contradicted the preview; V-D5 audit contexts),
  9 low. API / surfaces: 1 critical (V-A1 the new trustee code auto-admitted as a Super Admin closure refusal), 12 should-fix (V-A2 `{days}`
  would throw in the card; V-A3–A13), 10 low. ALL applied — see the Change Log.

- **Task 0.1 (2026-12-01)** — `git fetch origin`: `origin/main` = `49c79179`, an ancestor of HEAD (⛔ rebase); `git diff --name-only
  49c79179 origin/main -- apps packages scripts` empty. NUMBERS re-read across every ref and worktree: decision top `-534` (⇒ `-535`),
  migration top `0223` (⇒ `0224`). TR13's fourteen names: `git grep` over `apps packages scripts` EMPTY. `ListAgents`: no other session.
- **Task 0.2 (2026-12-01) — BigDev's answers, in the session's question dialog (option labels verbatim):** DL1–DL9 + DL12–DL15 —
  **"Approve all as proposed (Recommended)"**; DL10 — **"Approve all 7 verbatim (Recommended)"** (1a, 1b, 1c, 2, 3, 4, 5, 6, 7 as written in
  DL10); DL11 — **"W1-A + Hindi (ii) (Recommended)"**; DL13 (b) — **"Yes — add a backlog row (Recommended)"**. Every answer is the PROPOSED
  default, so N1–N9, the ACs and the Tasks stand as written; the one decision that was open — DL13 (b) — is now a row,
  `6-40-family-appeal-card-and-claimant-identity` (`backlog`), which gives Row 60 (c)'s member half a discharge path.
- **Task 0.3 (2026-12-01)** — BigDev read both Hindi candidates (English beside them, in the option previews) and chose **(ii)**, unedited:
  *"यह दावा स्वीकृत नहीं हुआ, क्योंकि मृत्यु के समय तक सदस्य बनने के बाद की उनकी {days} दिन की प्रतीक्षा अवधि पूरी नहीं हुई थी। यदि आपको लगता है कि यह भूल थी, तो आप हमसे इसे फिर से देखने के लिए कह सकते हैं।"*
  The `$comment` may say "Hindi: read by BigDev 2026-12-01" — ⛔ "Panel-approved".
- **Task 0.4** — `2026-12-01-535` committed ALONE (`da15ae5f`), inserted above the newest `^### Decision` heading.
- **Task 0.5** — `trustee-panel-routing-note-2026-12-01-joining-wait-family-words.md` committed alone (`f2f01030`); WRITTEN, ⛔ sent. E4 run:
  the `lock_in|lockIn|…` grep at `49c79179` also hits `ClaimantBlockInput` (it spells "lockIn") — the note's E3 / E4 say so.
- **Task 0.6** — `grep -n "6-39b\|F16\|CR-4.6-D7\|lock-in is 30\|AppealStatusCard" _bmad-output/implementation-artifacts/deferred-work.md`
  (before the edits) hit: 3721 (the suspicion-refusal item naming the unmounted card — ⛔ touched), 3763 (the `ConvergenceDecisionStrip.tsx` item — its
  "RF16" matches `F16`; unrelated, ⛔ touched), 4269 (the 6.19c appeal-card item — dated line), 7877 (10.23 Escalation 4 — dated line), 10255
  (CR-4.6-D7 — dated line), 15493 (the dev seed's 30 days — dated line), 15512 (3.17 F16 — dated line), 15561 (3.17 W8 — dated line). New
  section *"Story 6.39b Task 0.6"* at the top (DL13 (a)–(d) and Q1–Q3, each with a trigger). Roster Row 60: one dated line (⛔ leg moves).
  `sprint-status.yaml`: row `6-39b` `ready-for-dev → in-progress`, row `6-40-…` added `backlog`, ledger `2026-12-01c`; `yaml.safe_load`
  OK, rows 331 → 332. `epics.md`: a 6.39b dated note and the Story 6.40 stub.

- **Tasks 1–7 (2026-12-01) — the build, on the story's own container `twt-6-39b-pg` (postgres:16.16-alpine, :5447, DB `twt_dev`).**
  Every new leg was run RED first (against HEAD's file, a stub, or a migration not yet applied) and then GREEN; observable
  mutants were applied and restored byte for byte (each restore checked with `git diff --stat`):
  - Task 1 — the 0224 legs RED (4 failed) before `db:migrate`, 55 / 55 after; the guard mutant (drop `joining_wait_days`) ⇒ 3 legs
    RED (incl. both whole-list catalog pins in `claim-fee-bank-date-policy-regression.spec.ts`), restored 55 / 55.
  - Task 2 — `joining-wait.test.ts` RED (module absent), 11 / 11; the boundary mutant (`>=` → `>`) ⇒ 6 RED. `readJoiningWaitLength`
    against HEAD's reader + a null stub ⇒ 8 RED; the `pariwar_id`-predicate mutant and the skip-the-schema-parse mutant ⇒ 1 RED each.
  - Task 3 — the AC4 spec against HEAD's handler ⇒ 8 / 8 RED; the N1 mutant (count the POST's wait from the RECORDED day, ⛔ the
    considered bank day) ⇒ leg (iv) RED; the writer's length re-assert dropped ⇒ the AC5 `stale` leg RED.
  - Task 4 — the gate mutants: ⛔ fail-closed line ⇒ 2 RED; the wait BEFORE the fee ⇒ the N5 leg RED; the P1 guard call removed ⇒
    the AC7 P1 leg RED.
  - Task 6 — `trusteeReasonCodeLabel` reverted ⇒ the cycle-freeze label leg RED; the wait note keyed on the OUTCOME (⛔
    `wait_blocks_approval`) ⇒ the TR11 leg RED.
  - Task 8 — the read audit line given `joining_wait_last_day` ⇒ the AC11 fence RED (`audits carry 2026-04-24`).
- **Deviation (stated, ⛔ hidden) — the DOMAIN lock-in helper.** Task 2.2 named `memberDomain.projectMemberState` for BOTH helpers.
  The API twin (`apps/api/tests/integration/_joining-wait-fixture.ts`) uses it. The DOMAIN helper (`seedLockInEntered`) appends the
  event RAW at the stream's head + 1 (computed, ⛔ guessed — TR1's concern), its payload parsed by `LockInEnteredPayloadSchema`:
  the domain specs seed joining events raw at version 3 with ⛔ earlier events, which ⛔ replay through the projector, and the
  projector would also rewrite `members.state`. Same pairing (`event_version` > the joining event's), same strict payload.
- **A within-wait claim's form stays offered** (DL10 item 4: *"Record the check; the claim then cannot be approved"*); an UNREADABLE
  wait (`joining_wait_found: false`) hides the form (the POST would refuse it — the `no_fee_receipt` precedent).
- **The family's line** — `{days}` is filled from `joining_wait_days`; a wait refusal whose live check names ⛔ length (only a raw
  fixture can: the 0224 coherence CHECK) tells ⛔ reason, ⛔ a line with `{days}` unfilled (the API and `appeal-status.ts` both).
  ⭐ *2026-12-01, code review round 2 (R9): SUPERSEDED by `-536` Q1 B (v1.4) — ⛔ `{days}`, ⛔ `joining_wait_days` on the member read; see the Panel-ruled bullet below.*
- **⚠ A red NOT caused by this story — a TIME BOMB that fired today.** `packages/domain/tests/integration/claim/suspicion-staff-email.spec.ts`
  › "AC2 — WHEN (RE1): the refusal STANDS" — 2 legs fail with `AppealTimeLimitPassedError … could be appealed until 2026-11-30`: the
  spec's `REFUSED_AT` is fixed at `2026-09-01T06:00Z`, the suspicion refusal's appeal limit is 90 days (until 30 November), and today
  is 1 December. This story touches ⛔ appeal code (`git diff --stat 49c79179 -- packages/domain/src/claim/appeal*.ts` is empty) — an
  inference from the dates, ⛔ a run on `main` (the fixed date proves it fails there too from today). ⛔ Fixed here (⛔ mapped to a
  task); recorded in `deferred-work.md` (6.39b section) with its trigger.
- **6.39b-D2 FIXED (2026-12-01, after dev complete; BigDev: *"fix the 6.25 time bomb too"*)** — outside this story's ACs, at
  BigDev's request: `REFUSED_AT` in `packages/domain/tests/integration/claim/suspicion-staff-email.spec.ts` and
  `apps/jobs/tests/claim-suspicion-staff-emails-live.test.ts` is 40 days before today (06:00Z), ⛔ `2026-09-01`. RED before (the
  `ci:local` run above: 2 + 1 legs), GREEN after: 33 / 33 and 24 / 24. Test files only — ⛔ production code.
- **The Panel RULED (2026-12-01; BigDev: *"by DR and KB / Q1 B, Q2 A, Q3 A"*)** — `2026-12-01-536` (Trustee-ratified), committed
  alone (`6570be94`). Q2 A and Q3 A: as built — nothing changed. Q1 B: the family's line WITHOUT the number — the one-key swap DL9
  named: `appeal.refused_within_wait` (EN + HI, byte-equal to `-536`) carries ⛔ `{days}`; the member read's `joining_wait_days`
  and its `superRefine`, `appeal-status.ts`'s `eligibleParams` and the card's params REMOVED (the card is back to its baseline
  text); `readStandingMembershipRefusal` returns `{ reason }` only (the length subquery dropped). Tests rewritten to the approved
  words (the word-for-word test, the contract leg, the API and domain AC8 legs). Green: mobile 2,860, contracts 1,893, the two domain
  specs 56, the API appeal spec 11, i18n parity, microcopy, tsc ×5. ⚠ The full Hindi sentence for B was ⛔ shown in full — BigDev's
  read of it is owed (Row 60 (b)).
- **2026-12-01 — the Hindi B sentence READ by BigDev** (shown in full in session; BigDev: *"Hindi is fine, complete the browser
  check"*): the `$comment` in both `claim.json` files says so; roster Row 60 (b) MET (a dated line).
- **Browser pass (AC10's last item) — first recorded UN-ATTESTED; then RUN 2026-12-01** (BigDev: *"complete the browser check"*):
  the installed Chrome on this Mac (Claude in Chrome, `isLocal: true`), admin Vite on `localhost:3001` → the API on `:3000`
  (a throwaway, uncommitted launcher spec on the story container `twt-6-39b-pg`; sessions minted through the REAL passkey routes and set by
  a cookie helper — ⛔ passkey in the browser), ONE Pariwar with four seeded claims, the date of death tomorrow (2026-12-02):
  (1) WITHIN the wait (joined 2026-11-26, 15 days) — the console showed *"Joining wait: the member died within it (the wait was 15 days;
  its last day was 2026-12-10)."* and the approved note word for word, ⛔ the fee note; the District Admin RECORDED the check; the gate
  line became DL10 1a word for word and Approve stayed disabled; a deny with "Fee paid, or Submit pressed, after the death" was REFUSED
  in its approved words; the deny with "Died within the joining wait" (offered in its words) went through — the DB: `denied`,
  `died_within_joining_wait`. (2) WAIT OVER (joined 2026-10-22) — *"Joining wait: over before the death (the wait was 15 days; its last
  day was 2026-11-05)."*, ⛔ note; recorded ⇒ "The membership check has passed.", Approve enabled. (3) UNREADABLE (⛔ lock-in event) —
  the `role="alert"` line DL10 item 6 word for word, ⛔ wait line, ⛔ form. (4) The FINAL VOTE (cycle-freeze page, the Pariwar Admin):
  a P1-approved claim whose live check (raw) found the death within the wait — Approve answered DL10 1b word for word; the reason list
  showed "Died within the joining wait" (⛔ the raw code); the deny with it went through — the DB: `denied`, `frozen_vote`,
  `died_within_joining_wait`. The API's captured log (134 lines, 11 of them the membership-check route) and the three claims' events
  carry ⛔ planted date. ⛔ Faults injected. **Not shown:** the R9 panel's and the closure surfaces' words (component + API legs only),
  a production build, the browser console (⛔ captured), the member app.
  One new LOW finding: 6.39b-BP-W1 (the console's "Recorded check" line omits the wait half — `deferred-work.md`). Launcher spec,
  helper, Vite and the probe stopped and removed; ⛔ committed.

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created (create-story, 2026-12-01, v1.0; validated v1.1).
- **Dev complete (2026-12-01, `bmad-dev-story 6.39b on worktree`).** Governance first: `-535` (`da15ae5f`, alone), the Panel note
  (`f2f01030`, WRITTEN, ⛔ sent), the records (`53cc9b82`); then the code — Task 1 `dc83f76e`, Task 2 `a9359d39`, Task 3 `0c1b222d`,
  Task 4 `d05ad61e`, Task 5 `cec69eb4`, Task 6 `c6624679`, Task 8 tests `e0b65415`.
  - **AC1** `0224` (three nullable columns, outcome / length / all-or-nothing / N5 CHECKs, the guard REPLACED whole from `0220`);
    drizzle + contracts tuple in lockstep; live-DB legs incl. each new column frozen for `twt_app` (42501) and the owner (23000).
  - **AC2** `claim/joining-wait.ts` — `-527` Q2 A's example first; month end, leap year, year turn, length 1 / 30; ⛔ 0, −1, 1.5;
    the leaf import pin.
  - **AC3** `readJoiningAct` returns the joining event's id + version on both arms; `readJoiningWaitLength` (first `lock_in_entered`
    after it, `pariwar_id` predicate, strict parse); real-path legs through Confirm (fee required) and Submit, and a clause amendment
    that leaves the member's length unchanged (Q3 built A).
  - **AC4** (i)–(vii) through the real routes (`membership-check-joining-wait.spec.ts`; (iii) in the 3.17 Submit spec); **AC5**
    the writer's re-read under the lock (`stale`, `joining_wait_unreadable`, the shape incl. N5); ⛔ recompute in the writer.
  - **AC6** two wait reasons in DL6's order; all SIX approval sites wait on `within_joining_wait` and `wait_not_checked`; the
    commit skips both; pure gate legs (NULL / unknown / `undefined` ⇒ `wait_not_checked`; N5 for NULL rows); the family's
    `identity_check_waiting` false under both (TL5) with a control; NW1 scan + a runtime import; `VERIFIER_CONSOLE_MAX_READS` 36
    unchanged.
  - **AC7** `died_within_joining_wait` (`0225`, `0226`, alone); accepted only while the gate shows the wait (P1, revise, final vote);
    refused otherwise and by `resolveEscalation`; excluded from Super Admin closure refusals (`correction-closure-lockstep.test.ts`
    green UNCHANGED); `fee_paid_after_death` refused while the gate shows the wait.
  - **AC8** `readStandingMembershipRefusal` (one statement; the old name greps empty); the member read's `not_through_joining_wait` +
    `joining_wait_days` (P1 and final-vote domain legs, an API leg; fee legs' meaning unchanged; `null` after an upheld-and-reversed
    appeal — the existing leg).
    ⭐ *2026-12-01, code review round 2 (R9): SUPERSEDED in part by `-536` Q1 B (v1.4) — the member read carries ⛔ `joining_wait_days`; the legs assert the reason only.*
  - **AC9** the EN + HI DRAFT words (byte-equal to `-535`), `$comment` "NOT YET PANEL-APPROVED"; the word-for-word test through the
    real `t()` with the VIEW's params; i18n parity + microcopy green.
    ⭐ *2026-12-01, code review round 2 (R9): SUPERSEDED by `-536` Q1 B (v1.4) — the words are the Panel's APPROVED ones, ⛔ DRAFT; `$comment` no longer says NOT YET
    PANEL-APPROVED; ⛔ view params (the test resolves the key with none).*
  - **AC10** the console's lines, note (on `wait_blocks_approval`), unreadable alert; the three maps (1a–1c, 2), `approveBlocked`
    now `toEqual` with `unavailable`; the label + filter; the guard words on both surfaces. Browser pass UN-ATTESTED (6.39b-D1).
  - **AC11** the event field + replay leg; the planted-value fence on a captured log stream (death, joining day, last day — ⛔ in
    events, logs, audits; positive controls). **AC13** the N6 diff-stat EMPTY:
    `git diff --stat 49c79179 -- packages/domain/src/claim/intake-door.ts packages/validity-service/src/payload.ts packages/domain/src/member/state.ts packages/domain/src/claim/fee-bank-date-read.ts packages/domain/src/claim/fee-bank-date-persist.ts apps/api/src/modules/member-home`
    → no output; the blocking fee outcomes pinned by value.
- **AC14 — `ci:local` on a FRESH container (2026-12-01).** `twt-6-39b-pg` recreated (`docker rm -f` → `postgres:16.16-alpine`, 226
  migrations, 0 rows in `clause_versions`), then `DATABASE_URL=…:5447 pnpm ci:local` at `e0b65415`: **39 / 41 jobs green** — lint,
  typecheck, build (incl. `@twt/api`'s), the unit suites (domain 4,485, contracts 1,893, admin 2,656, mobile 2,864, api 1,256, jobs
  1,563), the microcopy, i18n-parity, governance-boundary and every invariant gate, determinism-replay. Two reds, each named:
  - `friction-budget` — the story touched member-facing mobile files with ⛔ disposition. FIXED: the 6.39b disposition (⛔ new row)
    committed `friction-budget.md`; `pnpm friction:check` then **passed**.
  - `integration-tests` — domain 9,257 passed / **2 failed**, both `suspicion-staff-email.spec.ts` (6.39b-D2 — the time bomb, ⛔ this
    story's). The domain red stopped turbo, so the other eight packages were RE-RUN on the same container with `--continue`
    (`--concurrency=1`): api **3,688 passed**, events 53, queue 4, niyamavali-engine 144, validity-service 284, channels 468, public
    826 — all green; jobs 2,426 passed / **1 failed**, `claim-suspicion-staff-emails-live.test.ts` — the SAME time bomb (6.39b-D2).
  ⇒ every red is named and is ⛔ this story's; ⛔ ONE green run of all 41 jobs exists (stated, ⛔ claimed). The no-comparison fence
  and the source fence ran inside the `@twt/api` unit suite (green).
  ⭐ *2026-12-01, at landing:* ⛔ one green run of all 41 jobs existed here — one exists now, on `ci.yml` (not `ci:local`): the PR run `46628732261` 41 / 41 at
  `1aa4c4ae`, and `main`'s run `46634826980` 41 / 41 on its second attempt (`6.39b-LW1`). `ci:local` on a fresh container at the landing tip is still unrun
  (`6.39b-W3`).
- **AC12 — every CHANGED expectation, with its reason** (⛔ assertion deleted):
  - `apps/api/…/claims/membership-check.spec.ts` — `PAID.before_death` re-dated 30 April → 1 April (TR2: the death must fall after
    the 15-day wait); the preview `toEqual` gains the five DL7 fields; the read line's `toMatchObject` gains the wait code + length
    and a "⛔ last day" check; the AC9 event `toEqual` gains `joining_wait_outcome` (DL12); the success-context `toEqual` gains
    `joining_wait_outcome`, `joining_wait_days`, `lock_in_entered_event_id` (DL7 — the deliberate pin change).
  - `…/claims/membership-check-submitted.spec.ts` — `SUBMIT.before_death` 20 April → 1 April (TR2), its `submitted_on` and "⛔ the
    day of Submit in the line" literal with it; +3 within-wait / boundary twins (AC4 (iii)).
  - `…/claims/fee-bank-date-check.spec.ts` — the "bank date the day before the death ⇒ the gate passes" leg re-dated to 10 April
    (TR2), its 30 April boundary kept as a NEW within-wait twin (gate `within_joining_wait`); the AC7 leg's bank date 30 April →
    10 April (its re-check must reach the IDENTITY wait).
  - `…/claims/_fee-bank-date-world.ts`, `…/claims/membership-check-bank-date-routes.spec.ts`, `…/_nominee-name-check-fixture.ts` —
    the raw check writers write the three columns (default from the fee outcome; part of the twin's reuse match) (TR3).
  - `packages/domain/tests/integration/_helpers.ts` `seedMembershipCheck` — `waitOutcome` (default from the fee outcome) (TR3).
  - `…/claim/membership-check-joining-act.spec.ts` — the three `toEqual` gain `eventVersion: 3` (DL3).
  - `…/claim/membership-check-approval.spec.ts` + `…/claim/fee-bank-date-check.spec.ts` — the 15 rename assertions: `toBe(true)` →
    `toEqual({ reason: 'fee_paid_after_death', waitLengthDays: null })`, `toBe(false)` → `toBeNull()` (DL9); a pure-resolver
    `liveCheck` literal gains `joiningWaitOutcome: 'wait_completed'`; the describe title renamed.
    ⭐ *2026-12-01, code review round 2 (R9): the `waitLengthDays: null` half is SUPERSEDED by `-536` Q1 B (v1.4) — `readStandingMembershipRefusal` returns `{ reason }` only
    (`git grep waitLengthDays -- apps packages` is empty); the `toBe(true)`/`toBe(false)` → `toEqual` / `toBeNull` rename stands.*
  - The five direct-writer specs (`fee-bank-date-check`, `fee-bank-date-concurrency`, `membership-check-approval`,
    `membership-check-concurrency`, `membership-check-joining-token`) — each world seeds the lock-in event; each writer call passes the
    member's REAL `joiningWait` (TR1); the concurrency raw holder row and `rawCheck` write the three columns.
  - `packages/domain/tests/claim/membership-check-bank-date-gate.test.ts` — the precedence pin gains the two reasons; the `facts`
    builder defaults `joiningWaitOutcome: 'wait_completed'`.
  - `packages/domain/tests/claim/verifier-decision.test.ts`, `packages/contracts/tests/claims-verifier-decision.test.ts` — the
    reason-code lists gain `died_within_joining_wait` (DL8).
  - `packages/contracts/tests/claims-membership-check.test.ts` — the precedence pin, the preview fixtures (the DL7 fields) and the
    "ONE closed value" leg REWRITTEN and RENAMED (two values + `joining_wait_days`, `-535` amends `-474` item 4).
    ⭐ *2026-12-01, code review R1:* after `-536` Q1 B the member read carries ⛔ `joining_wait_days` — the leg's `joining_wait_days` half is superseded
    (the contract test now pins a status carrying `joining_wait_days` as REFUSED); the two-values half stands.
  - `apps/mobile/tests/unit/appeal-status.test.ts` — the whole-view `toEqual` gains `eligibleParams: null`; the fixture
    `joining_wait_days: null`. `panel-473-family-copy-resolves.test.ts` — the status fixture gains `joining_wait_days: null`.
    ⭐ *2026-12-01, code review R1 — BOTH entries struck:* `appeal-status.test.ts` gains ONE mapping leg (`REFUSED_WITHIN_WAIT_KEY`, `-536` Q1 B) and
    ⛔ `eligibleParams` (`grep -c eligibleParams` there = 0); `panel-473-family-copy-resolves.test.ts` is ⛔ changed (`git diff --stat 49c79179` empty).
    Both were written for option A at Task 5 (`cec69eb4`) and removed with it by the `-536` build (`15703aae`, v1.4).
  - `apps/admin/tests/membership-check.test.tsx` — the preview fixture re-dated (`fee_paid_on` 30 April → 1 April; the one
    "paid on" assertion with it) and given the DL7 fields; three `live_check` fixtures gain `joining_wait_outcome`; `finalVoteGate` /
    `r9Gate` `toEqual` gain the two reasons; `approveBlocked` moved from `toMatchObject` to `toEqual` (TR9). `fee-bank-dates.test.tsx`
    — the preview fixture gains the DL7 fields.

### File List

- `apps/jobs/tests/claim-suspicion-staff-emails-live.test.ts` (6.39b-D2 fix)
- `packages/domain/tests/integration/claim/suspicion-staff-email.spec.ts` (6.39b-D2 fix)
- `friction-budget.md`
- `.decision-log.md`
- `_bmad-output/implementation-artifacts/6-39b-joining-wait-at-claim-time.md`
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-01-joining-wait-family-words.md`
- `apps/admin/src/modules/claim-verification/MembershipCheckControl.tsx`
- `apps/admin/src/modules/claim-verification/i18n-en.ts`
- `apps/admin/src/modules/claim-verification/nominee-errors.ts`
- `apps/admin/src/modules/cycle-freeze/CycleFreezePage.tsx`
- `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`
- `apps/admin/src/routes/VerifierConsoleRoute.tsx`
- `apps/admin/tests/cycle-freeze-page.test.tsx`
- `apps/admin/tests/fee-bank-dates.test.tsx`
- `apps/admin/tests/membership-check.test.tsx`
- `apps/api/src/modules/claims/claims.appeal.handlers.ts`
- `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`
- `apps/api/src/modules/claims/claims.membership-check.handlers.ts`
- `apps/api/src/modules/claims/claims.verification-decision.handlers.ts`
- `apps/api/src/modules/claims/membership-check-required-message.ts`
- `apps/api/tests/integration/_joining-wait-fixture.ts`
- `apps/api/tests/integration/_nominee-name-check-fixture.ts`
- `apps/api/tests/integration/claims/_fee-bank-date-world.ts`
- `apps/api/tests/integration/claims/appeal.spec.ts`
- `apps/api/tests/integration/claims/fee-bank-date-check.spec.ts`
- `apps/api/tests/integration/claims/joining-wait-length-real-path.spec.ts`
- `apps/api/tests/integration/claims/membership-check-bank-date-routes.spec.ts`
- `apps/api/tests/integration/claims/membership-check-joining-wait.spec.ts`
- `apps/api/tests/integration/claims/membership-check-required-routes.spec.ts`
- `apps/api/tests/integration/claims/membership-check-submitted.spec.ts`
- `apps/api/tests/integration/claims/membership-check.spec.ts`
- `apps/mobile/components/claim/AppealStatusCard.tsx` — ⭐ *struck 2026-12-01 (code review R1): ⛔ changed — `git diff --stat 49c79179` is empty*
- `apps/mobile/lib/appeal-status.ts`
- `apps/mobile/tests/unit/appeal-status.test.ts`
- `apps/mobile/tests/unit/joining-wait-family-copy-resolves.test.ts`
- `apps/mobile/tests/unit/panel-473-family-copy-resolves.test.ts` — ⭐ *struck 2026-12-01 (code review R1): ⛔ changed — `git diff --stat 49c79179` is empty*
- `docs/launch-gate-inventory/inventory-roster.md`
- `packages/contracts/src/claims/appeal.ts`
- `packages/contracts/src/claims/cycle-freeze.ts`
- `packages/contracts/src/claims/membership-check.ts`
- `packages/contracts/src/claims/verification-decision.ts`
- `packages/contracts/tests/claims-membership-check.test.ts`
- `packages/contracts/tests/claims-verifier-console.test.ts` — ⭐ *added 2026-12-01 (code review R5, round 2 R10): the two wait reasons in the packet's gate-reason cast and parse loop*
- `packages/contracts/tests/claims-verifier-decision.test.ts`
- `packages/domain/migrations/0224_claim-membership-check-joining-wait.sql`
- `packages/domain/migrations/0225_verifier-reason-died-within-joining-wait.sql`
- `packages/domain/migrations/0226_state-trustee-reason-died-within-joining-wait.sql`
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/claim/correction-closure.ts`
- `packages/domain/src/claim/errors.ts`
- `packages/domain/src/claim/events.ts`
- `packages/domain/src/claim/index.ts`
- `packages/domain/src/claim/joining-wait.ts`
- `packages/domain/src/claim/membership-check-approval.ts`
- `packages/domain/src/claim/membership-check-persist.ts`
- `packages/domain/src/claim/membership-check-read.ts`
- `packages/domain/src/claim/state-trustee-decision-persist.ts`
- `packages/domain/src/claim/state-trustee-decision.ts`
- `packages/domain/src/claim/verifier-decision-persist.ts`
- `packages/domain/src/claim/verifier-decision.ts`
- `packages/domain/src/schema/claim_membership_checks.ts`
- `packages/domain/tests/claim/joining-wait.test.ts`
- `packages/domain/tests/claim/membership-check-bank-date-gate.test.ts`
- `packages/domain/tests/claim/membership-checked-event.test.ts`
- `packages/domain/tests/claim/verifier-decision.test.ts`
- `packages/domain/tests/integration/_helpers.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-check.spec.ts`
- `packages/domain/tests/integration/claim/fee-bank-date-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-approval.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-concurrency.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-joining-act.spec.ts`
- `packages/domain/tests/integration/claim/membership-check-joining-token.spec.ts`
- `packages/domain/tests/integration/rls/claim-membership-check-policy-regression.spec.ts`
- `packages/events/src/registry.ts`
- `packages/i18n/locales/en/claim.json`
- `packages/i18n/locales/hi/claim.json`

## Change Log

- 2026-12-01 — v1.0: created by `bmad-create-story 6.39b` at `49c79179` (three read-only research passes); DL1–DL14 PROPOSED; W1 / PQ1 /
  PQ2 for one note at Task 0.5; row `backlog → ready-for-dev` (ledger `2026-12-01a`).
- 2026-12-01 — v1.8: LANDED — PR #364 fast-forwarded to `main` (`49c79179..1aa4c4ae`, 21 commits, SHAs unchanged); `ci.yml` 41 / 41 on the PR tip and on `main` (attempt 2;
  attempt 1's `test` job timed out once in `db.test.ts`, `6.39b-LW1`); Task 9 done — Row 60 (a) MET, the 3.17 Policy-meaning line, 3.17 F16 "Closed by" (claim half); AC14 / W3
  annotated (`ci:local` at the landing tip still unrun); `6.39b-D2` closed on `main`; records only (ledger `2026-12-01o`).
- 2026-12-01 — v1.7: code review round 2 on the PATCH diff (three layers; 0 decisions, 5 patches APPLIED R6–R10, 0 deferred, 7 dismissed): R6 restores the planted check in
  `appeal.spec.ts` that round 1's R3 wrongly removed (a regression of test strength, ⛔ behaviour); R7–R8 a title and a comment; R9–R10 records only (ledger `2026-12-01k`).
- 2026-12-01 — v1.6: code review (`bmad-code-review 6.39b on worktree`, code-only diff `49c79179...084d2a75`, 68 files): 0 decisions, 5 patches APPLIED
  (R1 the story's lag behind `-536` annotated; R2–R5 comments, dead test setup, an orphaned JSDoc, the console packet test), 3 deferred (6.39b-W1–W3), 17
  dismissed; no behaviour change; row `review → done` (review complete, ⛔ landed) (ledger `2026-12-01j`).
- 2026-12-01 — v1.5: Row 60 (b) MET (BigDev read the Hindi B sentence); the REAL-BROWSER pass ran — the staff half of Row 60 (c)
  seen (the console's three wait states, the deny on both surfaces); 6.39b-D1 closed; one LOW finding, 6.39b-BP-W1 (ledger
  `2026-12-01g`, `2026-12-01h`).
- 2026-12-01 — v1.4: the Panel ruled `-536` (Q1 B, Q2 A, Q3 A); the family's line rebuilt as option B (⛔ the number; the member
  read's `joining_wait_days` removed); records (the note's RULED block, Row 60, deferred-work, friction-budget; ledger `2026-12-01f`).
- 2026-12-01 — v1.3: the pre-existing 6.25 time bomb (6.39b-D2) fixed on this branch at BigDev's request — two test files, `REFUSED_AT`
  relative to today (ledger `2026-12-01e`).
- 2026-12-01 — v1.2: dev complete (`bmad-dev-story 6.39b on worktree`; ledger `2026-12-01c` start, `2026-12-01d` done). Task 0:
  `-535` (alone), the Panel note (WRITTEN, ⛔ sent), the records, new row `6-40` (backlog). Tasks 1–8: migrations `0224`–`0226`, the
  rule, the reads, the check, the gate, the deny code, the family's read and DRAFT words, the staff surfaces, the fences. `ci:local`
  39 / 41 + the re-run (every red = the pre-existing 6.25 time bomb, 6.39b-D2); browser pass UN-ATTESTED (6.39b-D1). Status →
  review.
- 2026-12-01 — v1.1: validated (ledger `2026-12-01b`) — every finding applied. Governance: Niyamavali paraphrased, ⛔ quoted (V-G1); TL1
  trimmed, the refuse-then-told / one review / what a review can change moved into Q1's "what changes" (V-G2, V-G14); TL5 (the identity-wait
  line under the wait — a MATCH to `-474` item 5) and `-535` amending `-474` items 4 and 5 by name (V-G3, V-G4); DL4 by analogy only (V-G5);
  DL2 compared with ratified text and what the Panel was told, in member terms (V-G6, V-G7 — `-515` Q1 B, `-522` F4 A cited); Q1–Q3's B
  re-opens Row 60 (a) (V-G8); Row 60 (a) MET only at landing — Task 9 (V-G9); every deferred item given a disposition (V-G10); "15" as to
  be set, Row 59 (d) (V-G11); THE ONE FACT restated and a row for the appeal card asked at 0.2 (V-G12); the helpline words before go-live
  (V-G13); quotation fixes, TL4's basis, §1.3, the second Hindi candidate, TL6, the 3.17 landing line, G13 by grep, G17 traced (V-G15–G21).
  DB / domain: G10 corrected and disclosed in Q2 (V-D1); DL6's order with `wait_not_checked` after `fee_after_death`, fixtures defaulting
  from the fee outcome, the N5 CHECK (V-D2); all raw writers (V-D3); the GET answers 200 with nulls (V-D4); audit contexts (V-D5); fail
  closed on unknown values (V-D6); two helpers, AC3's real-path legs in `apps/api`, distinct versions (V-D7); AC5, AC13, DL5, widget,
  identity line, log stream, the rename's assertions (V-D8–D14). API / surfaces: the closure exclusion (V-A1); `eligibleParams` + the card
  (V-A2); nullable preview fields + `superRefine` (V-A3); per-surface staff words (V-A4); `wait_blocks_approval` (V-A5); the not-shown twins
  named (V-A6); ONE label map + `trusteeReasonCodeLabel` (V-A7); the `toMatchObject` pin (V-A8); audit (V-A9); identity line (V-A10); the
  refusal read returns the length from one SQL (V-A11); dates one day before the death, `WorldOpts`, the `projectMemberState` helper
  (V-A12); greps and reuse match (V-A13); G13 no tests (V-A14); "Please tell the Super Admin" (V-A15); `joining_` names (V-A16); the rest
  (V-A17–A23).
