---
baseline_commit: 560369a7
---

<!--
⭐⭐ RE-DERIVED 2026-10-13 (v3.0 — `bmad-create-story 6.27b`, on branch `story/6-27b` from `main` `560369a7`, the tip after 6.27a's
five review passes landed). v1.0–v2.5 were the BACKLOG cut of 2026-10-10 (pinned `fa2687ce`, before ANY 6.27a code existed); every
`file:NNN` in the v3.0 text was AS OF `560369a7` and re-read by two read-only checkers (the approver hosts + routes; the gates + pins) and
the author. ⛔ No PM, ruling or AC intent of the cut moved. What re-deriving against 6.27a's SHIPPED build found is section "FOUND
against 6.27a's build" (BF1–BF16; they decide ⛔ nothing); the three calls it raises for BigDev are BD1–BD3 (Task 0).
⚠ Before Task 1: `git diff --name-only 560369a7..HEAD -- packages apps scripts infra` — re-read any cited file in that list.

⭐⭐ VALIDATED 2026-10-13 (v3.1 — `bmad-create-story validate 6.27b`, four read-only fresh-context verifiers against v3.0 `3f22193a`;
code baseline still `560369a7`, ⛔ no code moved). Found BF17–BF22 and two calls BigDev answered in session, committed ALONE as
`2026-10-13-327` (`f65fe069`): BD2 (B) is SUPERSEDED (`-326` in part) — the call-back number is WITHHELD from PM24's panel and the question is ROUTED to the Panel
(note written, ⛔ not yet sent); and NEW **BD4** — an actor the neighbours' section is hidden from cannot APPROVE the claim at any step
(unconditional). ⚠ v3.0's BD2 (B) text is KEPT below, marked superseded — ⛔ never deleted.

⭐⭐ v3.2 (2026-10-13) — THE PANEL RULED: `2026-10-13-328` (`c1900b89`, Trustee-ratified, DR + KB) supersedes `-327` decision 1 (the
withhold). The call-back question becomes *"May the Admin phone you about this?"* (the District Admin and the Pariwar Admin); the number is
SHOWN on a *"Yes"* to the District Admin, the district's verifiers and the Pariwar Admin, and to the Super Admin on ANY answer; every
showing audited. 6.27b builds it (BigDev: *"Fold into 6.27b"*) — AC6 / AC11, Tasks 3.1 (a), 3.3, 3.4, 3.7 and NEW Task 3c. BD4 is
untouched. ⚠ The v3.1 withhold text is KEPT where it records history, marked superseded.

⭐⭐ v3.3 (2026-10-13) — ERRATUM `2026-10-13-329` (`4251d8ca`, author-commit; a fresh-context re-validate of v3.2): `-328` had recorded Q1 C WITHOUT its
condition. In full: the Pariwar Admin sees the number ONLY for a neighbour who answered *"Yes"* to the NEW words; a *"Yes"* to the old
words stays with today's set (the District Admin, the district's verifiers, the Super Admin). The new words ship as questionnaire
`peer_mesh.v3` (BigDev: *"Mint questionnaire v3"*; v2 becomes historical, like v1) and `-328` R1 is withdrawn. The Super Admin sees the
number for every TEXTED neighbour, whatever the answer (BigDev's reading — ⛔ not Panel words; *"Texted neighbours only"*). Task 3c is
rewritten as the v3 mint; Task 3.1 (a), 3.7 and AC11 follow.

STATUS: `ready-for-dev` — 6.27a (row `6-27-peer-mesh-sending-replies-and-date-of-death`) is `done` and MERGED (the 6.21b / 6.23b / 6.24b /
6.26b precedent); 6.27a's shared Task 0.4 author-commit is `2026-10-10-311`. ✅ Task 0 is DONE: BD1–BD3 answered by BigDev and committed
ALONE as `2026-10-13-326` (`7867314b`); v3.1's BD2 supersession + BD4 committed ALONE as `2026-10-13-327` (`f65fe069`); the Panel's
ruling `2026-10-13-328` (`c1900b89`) committed ALONE, and its erratum `2026-10-13-329` committed ALONE (`4251d8ca`) — 6.27b may be built from the next commit
after `-329` ([[feedback_governance_commits_precede_implementation]]).
⚠ The FOUR appended record lines (Task 0.2's three from `-326` — row 6-36's sprint comment, two deferred-work items — and BF22's one) land WITH the code (Task 5). Runs in PARALLEL with 6.27d;
6.27c (sending) waits for BOTH.

⭐ THE RECORD is 6.27a's file: its rulings table, invariants, FOUND facts F1–F41 and the ONE decision block PM1–PM25. This file BUILDS the
PMs tagged **[b]**: **PM9**, **PM10**, **PM24**, PM25 (c)'s kinds half, and PM13's per-answer warning FLAGS. Where a summary below and
6.27a's text disagree, 6.27a's text is the record — EXCEPT where a BF below shows that the shipped 6.27a code moved a premise (each BF says
which PM sentence it qualifies; ⛔ none is re-read silently — [[feedback_supersede_never_reinterpret]]).

GLYPH REGISTER, ADDRESSING RULE: as 6.27a — `⛔` sits ONLY on a negation word · `⭐` = key fact / action · `⚠` = hazard. ⛔ No `file:NNN`
into `.decision-log.md`, `deferred-work.md` or `sprint-status.yaml` (newest-first files — cite entry id + clause, item heading, row key).
LETTERS: `PM` / `F` = 6.27a's; **`BF`** = FOUND against 6.27a's build (this file); **`BD`** = this story's build decisions for BigDev (Task
0); `S` / `U` / `V` = 6.27a's review findings. `BF` / `BD` are used by ⛔ no earlier story (grepped `_bmad-output/` and `.decision-log.md`
2026-10-13).
-->

# Story 6.27b: A Neighbour's "Has Not Died" or Differing Date Is a Warning — Every Approver Gives a Reason, a Late One Waits for the District Admin, and Every Approver Sees the Answers `[SURFACE]`

Status: done

> ⭐⭐ **WHAT THIS STORY IS.** 6.27a lets the five neighbours answer and lets the District Admin see the answers. This story makes two of
> those answers **ask something of an approver**, under the ONE rule 6.23a built (`-264` FQ12): a neighbour saying the member **has not
> died**, and a neighbour's date **two or more calendar days** from the accepted certificate's (`-263` FQ10 A, `-262` FQ8 E). Approving
> while one shows needs a chosen reason and a written note — from the District Admin and from every later approver (`-277` Q2 C); one that
> appears after the District Admin approved makes the final approval **wait** for the District Admin (`-303` Q2 A; for a claim the special
> panel has after the month's vote, the special panel's approval — `-324` A) and lists the claim in their correction queue. And — because
> a later approver must write a reason about answers they can SEE — every approver at the claim's current step reads the neighbours'
> answers for that claim (PM24). ⭐ **A neighbour's answer never refuses a claim.**

> ⭐ **What already ships and 6.27b READS or EXTENDS — rebuild ⛔ none of it:**
> · **The warnings machinery** — `packages/domain/src/claim/approval-warnings.ts`: `APPROVAL_WARNING_KINDS` (`:111-117`, six kinds), the
>   ONE rule, the WAIT (`assertLateWarningsCovered`, `:907-917`, the LAST conjunct of `assertClaimApprovable`), the two readers
>   (`readClaimApprovalWarnings` `:434`, `readClaimApprovalWarningsBulk` `:575` → `readClaimApprovalWarningsSlice` `:587`), ONE pure
>   derivation (`deriveClaimApprovalWarnings` `:746-820`), the 6.26b pattern to copy (`deathFactColumnsSql()` `:379-425`,
>   `deriveDeathFactWarningKeys` `:253-283`). ⭐ Two KINDS are added — ⛔ never a rule, ⛔ never an edit to the assertion (NW1).
> · **The correction queue** — `packages/domain/src/claim/correction-queue-read.ts`: the hoisted `lateArm` (`:161-194`, FOUR sources),
>   `qualifyingRows` (`:332-419`), `readLateWarningArm` under a SAVEPOINT (`:421-441`).
> · **6.27a's substrate** — tables `claim_peer_mesh_replies` / `claim_peer_mesh_reply_answers` (migrations 0156–0158); the actor-aware
>   assembler `assemblePeerSection` (`apps/api/src/modules/claims/peer-answers-assembler.ts:70-207`); the hide predicate
>   `isPeerSectionHiddenFromActor` (`packages/domain/src/claim/peer-mesh-reply.ts:622-634`); the console's answers read
>   `readPeerAnswersForClaim` (`peer-mesh-reply.ts:539-596`); the questionnaire vocabulary `PEER_MESH_WARNING_QUESTION_KEYS` /
>   `HAS_DIED_CODES` (`packages/domain/src/questionnaires/keys.ts:23`, `:47`); the answer window (`claim/answer-window.ts`).
> · **The console's stitch precedent** — 6.26b's `stitchDeathFactFlags` (`apps/api/src/modules/claims/claims.verifier-console.handlers.ts:637`,
>   after `readApprovalWarningsSection` `:546-610`): flags computed from the warnings read AFTER both sections exist, `null` on a failed
>   read — ⛔ never a new read.
> · **The four later-approver hosts** of `LaterApprovalWarnings` (BF7) and the shared summary `toApprovalWarningsSummary`
>   (`apps/api/src/modules/claims/later-approval-warnings.ts:121`).

## Story

As **the District Admin, and every approver after me** (in v1 a Pariwar Admin acting as Trustee-Lite at the final vote, an R9 vote, the
escalation or the no-correction approval, and the Super Admin) —
I want **to be warned when a neighbour says the member has not died or gives a date more than a day from the certificate's, and to see the
neighbours' answers for the claim I am approving**,
so that **⛔ no claim a neighbour disputes is approved without a named person's chosen reason and written note — while ⛔ no family is ever
refused because of a neighbour's answer.**

## The rulings this part builds (from 6.27a's table)

`-263` FQ10 A · `-262` FQ8 E · `-264` FQ12 · `-277` Q2 C / Q3 B · **`-303` Q2 A** (the late wait — its Consequence 1: *"`-279` A6 /
Consequence 2 is DISCHARGED for row `6-27`"*; the queue listing itself is `-279` A4, which `-303` cites) · **`-310` CF2** (Trustee-ratified —
who sees the answers: *"whoever approves the claim at a later step — in practice the Pariwar Admin at the final vote or an R9 vote, or the
Super Admin — for that claim at that step only; the inspector ⛔ nothing before completing their own record …"*; PM24's and PM25 (c)'s
ratified basis) · **`-324` A** (for a claim the special panel has after the month's vote, *"the final approval"* is the special panel's — R9
finalize waits) · `-261` C3 (⛔ never inherited) · `-282` GI7 / `-281` Q1 B (precedents) · `-305` §1 (c) (the real later approvers) ·
`-308` (each answer's source — see BD1) · `-325` S1 A (`-308`'s 6.27a half handed to row 6-36; *"6.27b PM24's share of `-308` is
unchanged"*) · `-326` (BD1–BD3, author-commit) · **`-327`** (author-commit — BD2 (B) superseded, `-326` in part: number WITHHELD + routed, incl. the console's existing showing; BD4) ·
**`-328`** (Trustee-ratified — the question's new words; who may see the number; supersedes `-327` decision 1) · **`-329`** (author-commit
erratum — Q1 C in full, questionnaire v3, R1 withdrawn; the Super Admin on any answer for a TEXTED neighbour — BigDev's reading, ⛔ not
Panel words).

## 📜 Policy meaning (AI-10-1)

⭐ **This story ADDS two conjuncts to an existing benefit-gating predicate (P1, P2) and one on the APPROVER (P3, BD4)** (the approval-warning rule) — conjuncts on the FORM an approval
must take (a reason + a note) or a WAIT, ⛔ never a conjunct of the approval GATE (6.27a Invariant 1, Trap 3). Build them EXACTLY as 6.27a
words them:
- **P1 (`peer_says_not_died`):** *"If one of the members the Trust asked about a death answers that the member has not died, anyone
  approving the family's claim must choose a reason and write a note; and if that answer arrives after the District Admin approved, the
  claim waits until the District Admin has done so — a neighbour's answer never refuses the claim."* — `-263` FQ10 A + `-264` FQ12 + `-303`
  Q2 A (+ `-324` A for the special panel): ✅ consistent.
- **P2 (`peer_death_date_differs`):** *"If one of the members the Trust asked gives a date of death two or more days away from the date on
  the certificate the Trust accepted, anyone approving the family's claim must choose a reason and write a note, with the same wait —
  never a refusal."* — `-262` FQ8 E + FQ12: consistent; ⚠ *"two or more days"* is OUR reading of *"more than a day"* (disclosed to the
  Panel in the first routing note's "ours" list).
- ⭐ **The blind-first filter (PM25 (c)) and the approvers' view (PM24) add ⛔ no predicate:** the filter changes only what ONE actor's
  console strip, warnings summary and queue row SHOW; the gate, the wait and the ONE rule still read every key (Task 4.4 proves it). PM24
  is a read.
- **P3 (BD4, `-327` decision 2) — ⭐ this one IS a new conjunct on WHO may approve** (an actor precondition, ⛔ never a claim precondition,
  and it reads ⛔ no neighbour answer — so ⛔ not a breach of 6.27a Invariant 1): *"Someone who has been given a ground visit on a family's
  claim cannot approve that claim until they have done their own full visit or the visit has been given to someone else; anyone else
  entitled to approve still can, and a neighbour's answer still never refuses the family."* — implements `-310` CF2's *"the inspector
  ⛔ nothing before completing their own record"* on the approval path; Niyamavali §6.2 consistent, ⛔ no clause on an inspector's
  independence. ⚠ Cost: a claim whose only eligible approver at a step is that inspector waits until the visit is done or reassigned.
- **Niyamavali check:** §6.2 (*"The Trust verifies the qualifying event …"*) — consistent; ⛔ no clause mentions neighbours or the peer
  mesh (6.27a, grepped 2026-10-10); the Niyamavali is ⛔ not ratified ([[feedback_niyamavali_rulebook_not_spec]]).

## The decisions this part builds (6.27a is the record; `2026-10-10-311` committed them)

- **PM9** — the kinds `peer_says_not_died:<answer_id>` and `peer_death_date_differs:<answer_id>` (keyed by the LIVE answer row — a
  changed answer is a NEW key), APPENDED at the END of `APPROVAL_WARNING_KINDS` (after 6.28's `other_claim_for_death` — six → eight; ⛔ not
  in `NOMINEE_VERSION_WARNING_KINDS`); derived OUTSIDE the `postDeath` block; ONE SQL fragment `peerReplyColumnsSql()` in BOTH readers
  selecting codes and `text` indexes ONLY; ONE exported pure helper; they ENTER the wait; the pin test's generic message gains the
  discharge. ⚠ RECORDED: ANY current neighbour key makes the District Admin's approval unrevisable (F20).
- **PM10** — the correction queue's FIFTH source (6.28 OP5 took the fourth): ONE hoisted disjunct in `lateArm`, `pariwar_id`-joined, live
  warning-question rows, `saved_at > v.decided_at` — ⛔ no window term, ⛔ no change to the scan states.
- **PM24** — `GET /api/v1/p/:pariwarId/admin/claims/:claimCaseId/peer-answers` through 6.27a's `assemblePeerSection`, the step
  disjunction, audited, the panel on the four hosts (Task 3). Ratified basis `-310` CF2 (*"for that claim at that step only"*); ⭐ the
  call-back number SHOWN per `-328` read with `-329` (the Pariwar Admin on a *"Yes"* to v3's words only; the Super Admin for a TEXTED
  neighbour, whatever the answer) — `-327` decision 1's withhold is superseded.
- **PM13's per-answer warning flags** — on the console and on PM24's panel, from the WARNINGS read (the same keys the rule uses — ⛔ never a
  second computation); a failed read ⇒ `null` (*"could not be checked just now"*), ⛔ never `false` (6.27a Invariant 8).
- **PM25 (c), the kinds half** — for an actor the section is hidden from (an UN-completed assignment and ⛔ no completed FULL visit). 6.27a's
  words, verbatim: *"**[b]** and 6.27b filters the two peer kinds out of that actor's **warnings summary** and correction-queue row
  (approval is impossible before completion anyway — GI1)"* ⇒ the console decision strip, the four later-approver hosts' summary (and the
  R9 panel's per-vote cover flag — Task 4.3; BF21 — a later approver CAN be a hidden inspector), and the queue row. ⚠ FOUND: the quote's
  premise is FALSE — another inspector's completed visit satisfies the inspection gate (BF19) — and BD4 is what makes it true.
- **BD4** (`-327` decision 2) — that same hidden actor cannot APPROVE the claim at any step (BF19; Task 4b).

## ⭐ FOUND against 6.27a's build (BF1–BF16; verified at `560369a7`; they decide ⛔ nothing — each says what it feeds)

**The kinds (PM9):**
- **BF1 — the kinds pin and its message.** `approval-warnings.test.ts:56-71` (`toEqual` at `:63-70`, six kinds); the GENERIC message
  `:60-62` already carries 6.28's discharge (*"Story 6.28 OP5 — `2026-10-11-318` Q1 A … and `-319` (`-279` A6 discharged) — for
  `other_claim_for_death`"*); `NOMINEE_VERSION_WARNING_KINDS` head pin `:73-76`. Contracts mirror
  `packages/contracts/src/claims/verification-decision.ts:121-138` (`APPROVAL_WARNING_KINDS` `:130-136`, the enum `:137`); lockstep
  `packages/contracts/tests/claims-verifier-decision.test.ts:225-227` ⇒ Task 1.1.
- **BF2 — the vocabulary already exists in a TRUE leaf.** `questionnaires/keys.ts` has ⛔ no imports; `PEER_MESH_WARNING_QUESTION_KEYS =
  ['has_died', 'death_date']` (`:23` — *"Read by 6.27b's SQL"*), `HAS_DIED_CODES` (`:47`, incl. `'not_died'`), `DATE_UNKNOWN_CODE` (`:51`).
  `approval-warnings.ts` may import `../questionnaires/keys.js` (⛔ never `questionnaires/index.js` — the barrel evaluates the registry and
  validator; `keys.js` is the leaf). The NW1 transitive scan (`approval-warnings.test.ts:340-384`; entries `:360-372`, SIX since 6.27a added
  `questionnaires/index.ts`; forbidden `:357` = `claim/events.ts`, `claim/nominee-name-check.ts`, `claim/nominee-lock.ts`) stays green;
  the header's safe-leaves list (`approval-warnings.ts:46-50`) gains `questionnaires/keys.ts` ⇒ Task 1.2.
- **BF3 — ⛔ no fence today says a fragment selects no `value_ciphertext`.** The decrypt fence's 6.23a test
  (`packages/domain/tests/claim/nominee-name-no-comparison-fence.test.ts:358-368`) forbids substrings in `approval-warnings.ts` /
  `approval-warnings-persist.ts` (`decrypt`, `nameCiphertext`, `mobileCiphertext`, `getMemberNominees`, `certificate_date_ciphertext`,
  `accepted_date_ciphertext`); `FENCED_FILES` is pinned `toBe(50)` (`:187`). ⇒ AC2's "fence assertion" = `'value_ciphertext'` (and `'valueCiphertext'`) added to
  that deny-list (`:364`) (⛔ no new file in `FENCED_FILES` — `approval-warnings.ts` is already fenced) ⇒ Task 1.6.
- **BF4 — the answers table, as built.** Live = `superseded_at IS NULL`; `value_codes text[]` (has_died: ONE plaintext code; death_date:
  `['unknown']` for *"I don't know the date"*, else NULL); `death_date_window_indexes text[]` (exactly 3 or NULL); indexes
  `claim_peer_mesh_reply_answers_claim_idx (pariwar_id, claim_case_id)` and `…_live_reply_idx (pariwar_id, reply_id) WHERE superseded_at IS
  NULL` (0156 `:187-188`). ⭐ The fragment filters by `(pariwar_id, claim_case_id)` ⇒ the CLAIM index should serve both readers and the
  queue's disjunct. ⚠ FOUND, ⛔ not a supersession: 0156 `:186` and 6.27a review S6 name `…_live_reply_idx` as *"load-bearing for 6.27b's
  bulk warning readers"* (S6 asserted that BOTH indexes exist). Task 1.7's `EXPLAIN` decides; if the claim index serves, record in the
  Debug Log that the live-reply index's stated 6.27b purpose is unserved (⛔ never drop it). An edit stamps the old row superseded and inserts a NEW `answer_id` (PM7 (b)) ⇒ PM9's "a changed answer is a NEW key".
  A dependant answer whose condition stops holding (`has_died` → `not_sure`) is SUPERSEDED with ⛔ no live successor ⇒ its key vanishes.
- **BF5 — erasure NULLs the indexes.** 6.27a PM17 scrubs `death_date_window_indexes = NULL` on the DECEASED's erasure ⇒ a date key
  VANISHES on erasure; `value_codes` survive ⇒ a `peer_says_not_died` key SURVIVES. RECORDED, ⛔ not changed (an erased member's claim is
  closed or held elsewhere; the queue's exact check simply sees fewer keys).

**The console (PM13 flags, PM25 (c)):**
- **BF6 — the answer view carries ⛔ no `answer_id` and ⛔ no flag.** `PeerMeshAnswerView` (`packages/contracts/src/claims/verifier-console.ts:195-211`,
  `.strict()`): `questionKey`, `question`, `value`, `savedVia`, `savedAt`, `changeCount`. The assembler HAS the id (`PeerConsoleAnswerRow.answerId`,
  `peer-mesh-reply.ts:516`) and drops it (`peer-answers-assembler.ts:159-166`). Response schemas are PARSED by the serializer
  ([[feedback_story_validate_footguns]] #29) ⇒ a new REQUIRED field must be filled on EVERY path ⇒ Task 3b.
- **BF7 — the four hosts and their feeds** (all render `LaterApprovalWarnings` + `FinallyApprovedElsewhereBanner`):

  | Host | `LaterApprovalWarnings` | ids in scope | Feed (admin client → handler) |
  |---|---|---|---|
  | `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx` | `:321` (prefix `cf-${id}` `:111`) | `pariwarId` `:44`, `case_.claim_case_id` | `getCycleFreezePending` (`apps/admin/src/api/client.ts:2017`) → `getPending` (`claims.cycle-freeze.handlers.ts:324`, bulk `:343`) |
  | `apps/admin/src/modules/correction-closure/EscalationPanel.tsx` | `:321` in `DecisionForm` (only on *approve*) | `pariwarId`, `detail.closure.claim_case_id` | `getEscalatedClosure` (`client.ts:1740`) → `getEscalation` (`claims.correction-escalation.handlers.ts:132`, read `:180`) |
  | `apps/admin/src/modules/correction-closure/PariwarClosureStrip.tsx` | `:263` in `NoCorrectionStrip` | `pariwarId`, `item.claim_case_id` | `getClosureQueue` (`client.ts:1619`) → `getClosureQueue` (`claims.correction-closure.handlers.ts:477`, bulk `:492`) |
  | `apps/admin/src/modules/r9-voting/R9CasePanel.tsx` | `:463` (`surface="r9"`, guard `:461`, itself inside `{!finalized && (` `:415` and the `onPanel` branch `:419`) | props `pariwarId`, `claimCaseId` (`:85-88`) | `getR9Panel` (`client.ts:2068`) → `getPanel` (`claims.r9-voting.handlers.ts:303`, read `:329`) |

  ⭐ `PendingCaseCard` is one card of a list of up to 1,500 claims (3 buckets × `PENDING_SCAN_CAP = 500`, defined
  `packages/domain/src/claim/cycle-freeze-read.ts:47`; the 3-bucket note `approval-warnings.ts:551-557`) ⇒ PM24's panel must ⛔ not fetch per
  card on render (1,500 GETs, 1,500 audit lines, up to 1,500 × 5 KYC decrypts) ⇒ the panel is a collapsed disclosure that fetches only
  when opened (Task 3.5). ⭐ The SHIPPED precedent for exactly this is `NomineeNameCheckDisclosure.tsx`, already mounted on
  `PendingCaseCard` and on `R9CasePanel` (`:186`), over `useNomineeNameCheck(pariwarId, claimCaseId, enabled = true)`
  (`apps/admin/src/api/hooks.ts:727` — `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, because a focus re-fetch writes audit
  lines for *"reads nobody performed"*) and `useForgetNomineeNameCheck` (`:745`, `removeQueries` on close, so 1,500 cards ⛔ never keep
  decrypted PII in the QueryClient).
- **BF8 — `PeerMeshView` is private.** `function PeerMeshView` at `apps/admin/src/modules/claim-verification/SignalsPanel.tsx:208` is ⛔ not
  exported. PM24's panel must render the SAME view (so the console and the four hosts can ⛔ never drift, and so row 6-36's source line —
  BD1 — lands on both) ⇒ extract it to `PeerMeshView.tsx`, exported from `claim-verification/index.ts` (Task 3.5).
- **BF9 — the console's warnings section and the hide.** `readApprovalWarningsSection` (`claims.verifier-console.handlers.ts:546`) is run
  LAST (`:386`, ⛔ no SAVEPOINT); the peer section runs earlier through `assemblePeerMesh` (`:816-858`), which returns `undefined` when
  `assemblePeerSection` says `hidden` — INCLUDING when the hide check itself FAILED (fail CLOSED; review V11's accepted trade-off). ⭐ So
  the warnings section already KNOWS the actor's hide state with ⛔ no new read (`peerMesh === undefined`). `VERIFIER_CONSOLE_MAX_READS = 26`
  (`:218`) is ⛔ not moved by this story (⛔ no new console read — the flags are stitched).
  ⚠ AMENDED (code review round 2, S18 / V6): `VERIFIER_CONSOLE_MAX_READS` is now **27** — ONE counted read decides which recent
  precedents' notes are withheld (the reader may be hidden on THAT precedent's claim, which the console's own hide flag cannot know); the
  prior comments reuse the existing flag (⛔ a read). The ledger paragraph at the constant explains it.
- **BF10 — the strip's fields that could leak a hidden kind.** The section (`:575-592`) carries `kinds`, `uncoveredSinceApproval`,
  `reviseBlocked` (from `w.kinds.length > 0`), `viewerCanRecordLateReason` and `lateKeysUncoveredForViewer` — EVERY one is computed from
  `w.keys` / `w.kinds` ⇒ PM25 (c)'s filter must run on `w` BEFORE the other four, ⛔ not only on `kinds` (a count of 1 with ⛔ no kind line
  would itself say "a neighbour said something"); ⭐ `reviseBlocked` stays on the UNFILTERED `w` (BF19 (b); ⚠ AMENDED review round 2 D2 A: masked to `null` for a hidden reader) and the hidden actor's strip
  shows BD4's neutral block instead ⇒ Task 4.1.

**The queue (PM10, PM25 (c)):**
- **BF11 — the queue's consumer and its contract.** `listClaimsUnderCorrection` (`correction-queue-read.ts:288`) is called ONCE, by
  `getClaimsUnderCorrection` (`apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts:439`, call `:465`) for `GET
  /api/v1/p/:pariwarId/admin/claims/under-correction` (`claims.nominee-name-check.routes.ts:184`), gated by `claim.view_nominee_name_check`
  at district scope + per-row `isVisible` (handlers `:451-457`); wire fields `late_warning_awaiting_reason` / `late_warning_uncovered_count`
  (handlers `:587-588`); the contract's refinement (`packages/contracts/src/claims/nominee-name-check.ts:430`) requires awaiting ⇔ (count
  `null` or `> 0`) ⇒ the filtered count must keep that equivalence. UI: `apps/admin/src/routes/CorrectionQueueRoute.tsx:205-248` (⛔ no
  change — the row's meaning is the same).
- **BF12 — the stale comments PM10 amends.** The `lateArm` comment (`correction-queue-read.ts:142-160`) lists FOUR sources but its lead line (`:144`) still says *"THREE sources now"*; the
  `lateWarningAwaitingReason` doc-block (`:84-93`, *"THREE sources"* at `:90`) too; the module header (`:13-17`) still says the third reason is a
  *"nominee-change warning key"*. All three are AMENDED (⛔ never deleted) to FIVE sources / *"a current warning key"*.
- **BF13 — a certificate re-review keeps a date key's SUBJECT.** PM9 keys by `answer_id`, ⛔ not by review ⇒ a key covered at approval
  stays covered when a re-review moves the accepted date to ANOTHER differing date (the 6.26b GI6 / `-288` K4 precedent); a re-review that
  moves it from EQUAL to differing RAISES a new (late) key — the queue lists it through arm (1) only once a NEW determination is decided
  (`nd.decided_at > v.decided_at`); until then `assertClaimApprovable` refuses the final approval on the out-of-date determination anyway
  (`-279` A3; `approval-warnings.ts:25-32`). ⇒ AC5's leg (d) re-reviews AND re-determines (the 6.26b `rereviewAndRedetermine` helper,
  `packages/domain/tests/integration/claim/approval-warnings-death-facts.spec.ts:123`).

**PM24 (the approvers' read):**
- **BF14 — the keys, re-verified.** `cycle.freeze` and `claim.r9_vote` are `pariwar_admin`'s (`packages/domain/src/rbac/roles.ts:386,395`);
  `claim.decide_escalated_closure` and `claim.review_escalated_closure` are `super_admin` ONLY (`packages/domain/src/rbac/permissions.ts:739-741`);
  `super_admin` holds every key. The escalation DETAIL route is gated by `claim.review_escalated_closure`, the DECISION by
  `claim.decide_escalated_closure` (`claims.correction-escalation.routes.ts:60-61,86-89,113-116`); the no-correction approval by
  `cycle.freeze` (`claims.correction-closure.routes.ts:86,185-188`). ⇒ PM24's first hook `cycle.freeze` (pariwar) admits exactly
  `pariwar_admin` and `super_admin` — every v1 later approver (a `global` super_admin grant passes a pariwar check, `rbac/check.ts:172`).
  The real APIs: the hook is `requirePermissionHook(deps, 'cycle.freeze', { dimension: 'pariwar' })`; an in-handler check is
  `rbac.hasPermission(request.scopeGrants, key, { dimension: 'pariwar', value, pariwarId })` (`rbac/check.ts:150`; the console's `:326` is the
  model).
- **BF15 — "an open CORRECTION escalation" has ONE definition.** `readEscalatedClosureDetail` (`packages/domain/src/claim/correction-closure-read.ts:242`)
  returns non-null only for a closure in `CLOSURE_HELD_STATES = ['escalated', 'under_review']`
  (`packages/domain/src/schema/claim_correction_closure.ts:39`) joined to a live return decision — a CLOSURE state, ⛔ not
  `claims.current_state`. "A live R9 routing" = `hasLiveRoutedRow` (`packages/domain/src/claim/r9-routing.ts:48`). ⇒ PM24's arms reuse both
  (⛔ never a copied state list). ⭐ The CHEAP form of the closure predicate is `claim.isCorrectionClaimHeld(db, pariwarId, claimCaseId)`
  (`correction-closure.ts:239` — one statement, same definition, already used at `claims.correction-closure.handlers.ts:588`);
  `readEscalatedClosureDetail` runs ~7 statements and can rethrow ⇒ ⛔ never use it as a predicate. The three votable states already
  exist: `TRUSTEE_VOTABLE_STATES = ['verifier_approved', 'reversed', 'state_trustee_freeze']`
  (`state-trustee-decision-persist.ts:98`, via `claim/index.ts`) — the no-correction approval's own predicate (`correction-closure.ts:485`).
- **BF16 — the call-back number is consented to ONE named person.** The ruled question reads *"May the District Admin phone you about
  this?"* (`packages/i18n/locales/en/claim.json:209`; `-304` Q6 A's list). `assemblePeerSection` DECRYPTS and SHOWS the number on a "yes"
  (`peer-answers-assembler.ts:171-194`) and calls `onCallbackMobileShown` ⇒ reusing it UNCHANGED for PM24 would show a neighbour's mobile to
  a Pariwar Admin or the Super Admin — wider than the words the neighbour agreed to ⇒ **BD2** (v3.0: answered (B) — shown; ⭐ v3.1:
  SUPERSEDED by `-327` decision 1 — WITHHELD, and the question routed to the Panel; ⭐ v3.2: RULED by `-328` — SHOWN; see BD2).

**Found at the v3.1 validate (BF17–BF22; verified at `560369a7`):**
- **BF17 — PM24's first arm misses the Pariwar Admin's cycle-freeze ESCALATION RESOLUTION.** 6.27a PM24 says *"the cycle-freeze escalation
  RESOLUTION is `cycle.freeze`'s — the first arm"*, but that step runs in `TRUSTEE_ESCALATION_RESOLVABLE_STATES = ['verification_in_progress',
  'verifier_review']` (`state-trustee-decision-persist.ts:139`) on a claim whose live verifier decision is `escalated`
  (`cycle-freeze-read.ts:150-161`; `PendingCaseCard.tsx:6`, the `escalated` bucket) — neither is one of the three votable states ⇒ a GET
  404s exactly where the Pariwar Admin must give a warning reason. ⇒ a FOURTH disjunct (Task 3.2): state ∈
  `TRUSTEE_ESCALATION_RESOLVABLE_STATES` AND `getLiveDecision(…)` (`verifier-decision-persist.ts:292`) has `outcome === 'escalated'` AND
  `cycle.freeze`. FOUND from PM24's own text, ⛔ not a re-reading.
- **BF18 — a live R9 routing survives a verifier DENIAL.** `adjudicateClaim` (`verifier-decision-persist.ts:344`) has ⛔ no routing guard;
  only finalize (`r9-voting-persist.ts:726`) and the closure core (`suspicion-refusal-persist.ts:425`) supersede a routing ⇒ a
  `verifier_review` claim routed to R9 and then denied keeps a live routing through every appeal stage. v3.0's *"in ANY state"* would
  serve the answers on a refused claim ⇒ the R9 arm is: a live routing AND state ∈ `R9_OUTCOME_FROM_STATES` (`claim/state.ts:78-85`, the
  routable states incl. `state_trustee_approved`).
- **BF19 — the display filter conflicts with the approval writers ⇒ BD4.** The writers snapshot EVERY current key
  (`verifier-decision-persist.ts:433-435`, `:483-490` → `insertClaimWarningApprovalRecord({ keys: warningKeys })`; late reason
  `approval-warnings-persist.ts:134`, `keys: warnings.keys`). A District Admin can hold a `scheduled` inspection on a claim while another
  inspector's completed full visit satisfies the approval gate (`ground-inspection-approval.ts:62-75`) ⇒ a HIDDEN District Admin could
  approve: (a) with only a peer key, the strip shows ⛔ no picker (`VerificationDecisionStrip.tsx:198-199`) and the 409's `details.kinds`
  (`later-approval-warnings.ts:41-60`) NAMES the hidden kind; (b) a filtered `reviseBlocked` of `null` offers a Revise the server refuses
  (`warning_approval_final`, `verifier-decision-persist.ts:668-674`) — the console code itself forbids that (`claims.verifier-console.handlers.ts:604-607`);
  (c) with any other kind showing, their reason covers the hidden peer key FOR GOOD. ⇒ `-327` decision 2 (BD4).
- **BF20 — `assemblePeerSection` returns the INTERNAL `PeerSection`, ⛔ not the wire section.** Its result is `{kind:'hidden'} |
  {kind:'no_selection'} | {kind:'present', …}`, and it catches ONLY the hide check (selection / pings / answers reads throw). The wire
  mapping (`distinctResponderCount`, `pingedMemberIds`, `responses`, `verifierAnnotations`, `outcome`, `windowExpiresAt`) and the `catch →
  { status: 'unavailable' }` live ONLY in the console's `assemblePeerMesh` (`claims.verifier-console.handlers.ts:816-858`, mapping
  `:832-857`), whose context is `VerifierConsoleContext` ⇒ Task 3.1 extracts them into ONE shared exported function (⛔ never a second copy).
- **BF21 — any actor can be a scheduled inspector.** `inspectorActorId: z.string().min(1)` (`claims.ground-inspection.routes.ts:70`), stored
  as supplied ⇒ a Pariwar Admin or the Super Admin CAN be hidden. v3.0's Task 4.3 premise (*"their actors are … ⛔ never inspectors in
  v1"*) is unproven ⇒ the four hosts' summary IS filtered for a hidden actor (PM25 (c) verbatim) and BD4 applies at every approving step.
- **BF22 — a deferred item's trigger fires here.** `deferred-work.md`, item *"An ERASED (sentinel) neighbour answer reads 'could not be
  shown just now' on the console"* — *"⭐ Trigger: that reachability proven, or 6.27b PM24 reusing the section."* PM24 reuses it ⇒ the
  panel inherits the same `unavailable` reading for an erased answer. ⇒ Task 5 appends to that item: *"6.27b PM24 now reuses the section;
  the erased-answer reading is inherited unchanged on the later-approver panel — reachability still unproven; ⭐ Trigger: that
  reachability proven"* (re-deferred, ⛔ never closed).

## ⚖️ Build decisions BD1–BD4 (BD1–BD3 ✅ ANSWERED by BigDev 2026-10-13 at `bmad-create-story 6.27b`, COMMITTED ALONE as `2026-10-13-326` (`7867314b`); BD2 (B) superseded and BD4 ✅ ANSWERED at the validate, COMMITTED ALONE as `2026-10-13-327` (`f65fe069`); BD2 then RULED by the Panel, `-328` / `-329` — Task 0)

§0 gate (template `trustee-panel-routing-note-TEMPLATE.md`), AS RECORDED AT v3.0 — ⚠ its BD2 half was WRONG and is corrected by `-327` (BD2's
Panel half is routed; see BD2); kept as written: all three are the AUTHOR's — BD1 is *which story builds* a line already
decided (`-308`); BD2 is which STAFF see a number staff already see (the District Admin, the district's verifiers and the Super Admin
see it on the console today — BF16); BD3 is what a staff count means. ⛔ None changes what a member, a family or a nominee sees or is owed.
⚠ BD2 as answered rests on BigDev's reading of the member's SIGNUP consent (below) — recorded as an author reading, ⛔ never as counsel's
basis ([[feedback_record_unattested_no_backfill]]).

- **BD1 — `-308`'s 6.27b share: each answer's SOURCE ("chosen from the workplace" / "named by the member") on PM24's panel.** The source
  cannot exist until row `6-36-peer-mesh-school-wise-selection` stores it (`-325` S1 A — *"⛔ No nullable column now"*); 6.27b lands BEFORE
  6-36 (only 6.27c waits for 6-36). ⚠ Left as written, 6.27b owes a line it cannot build and 6-36's sprint comment says *"6.27b PM24 shows
  it too"* — a circular deferral ([[feedback_circular_deferral_between_sibling_stories]]).
  - ✅ **ANSWERED (A)** — BigDev: *"Hand off to 6-36"*. **(A) — recommended:** HAND OFF structurally — 6.27b renders PM24's panel through the SAME extracted `PeerMeshView` (BF8) and the SAME
    `PeerMeshPingView` wire type, so the source line row 6-36 adds to them appears on the console AND on all four hosts by construction;
    row 6-36 owns the line, its wire field and a test on BOTH surfaces; 6.27b builds ⛔ no source line. Cost: 6-36's row gains one more
    surface to test; until 6-36, ⛔ no surface shows a source (as today).
  - (B) 6.27b waits for row 6-36. Cost: the warnings, the wait and the approvers' view — the safety pieces 6.27c is ordered after — wait
    for a school-selection story that has ⛔ no story file yet.
  - (C) a nullable source column now. Cost: refused by `-325` S1 A in so many words.
- **BD2 — the call-back number on PM24's panel (BF16).** ⭐⭐ **v3.2: RULED by the Panel — `2026-10-13-328` (Trustee-ratified, DR + KB):**
  *"Q1 - C , May the Admin phone you about this? This will include District Admin and Pariwar Admin. Superadmin has all the rights, no
  explicit permission is required. Q2 - the District Admin, the district's verifiers, the Pariwar Admin and the Super Admin"* ⇒ PM24's
  panel SHOWS the number to the Pariwar Admin on a *"Yes"* and to the Super Admin on ANY answer (BigDev's confirmed reading), each showing
  audited; the console shows it to the Super Admin on any answer too; the question's words change (Task 3c). ⚠ v3.3: READ WITH `-329` — the
  Pariwar Admin only on a *"Yes"* to the NEW words (questionnaire v3), the Super Admin only for a TEXTED neighbour. The v3.1 and v3.0 text
  below is KEPT as the record. ⭐⭐ **v3.1: SUPERSEDED by `2026-10-13-327` decision 1 (`-326` superseded in part) — the number is
  WITHHELD on PM24's panel (option (A)'s mechanism below), and the question is ROUTED to the Panel**
  (`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-10-13-6-27b-callback-number-for-later-approvers.md` — written,
  ⛔ not yet sent). The note also asks (its Q2) whether the console's EXISTING showing — to the District Admin, the district's verifiers and
  the Super Admin (6.27a PM13, an author call) — is right; ⚠ 6.27b does ⛔ not change the console (`'show'`), and `-327` records that
  showing as ⛔ not addressed here. BigDev, at the validate: *"Withhold + route (Recommended)"*. Why: the §0 classification below was wrong — BD2 is *"what
  the Trust DISCLOSES about a person, or to whom"* and *"a LEGAL or consent BASIS"*; it WIDENS `-304` Q6 A (*"May the District Admin phone
  you about this?"*, put with the cost *"The phone permission is a new consent from the neighbour"*); `-310` CF2 gives later approvers the
  ANSWERS, ⛔ not the number; and option (B)'s own cost line said it *"would then have to route"*. The gap is WIDENED in `-327` by the
  draft policy's *"necessary … only for the purpose stated at collection"* and the draft terms' *"in-app surface — that is the channel of
  record"* (R10(B)). ⚠ The v3.0 text is KEPT below as the record of what was answered then, ⛔ never deleted:
  - (v3.0) ✅ **ANSWERED (B), on BigDev's basis** — BigDev, in session: *"When member
  signup to TWT, he cosented TWT to make a call, send SMS, WhatsApp, etc,. And Pariwar Admin, super admin, district admin being part of TWT
  are eligible to make a call without requiring further permission."* (asked after being shown who sees the number today: the District
  Admin and the district's verifiers through `claim.verify`, the Super Admin through every key; ⛔ not the Pariwar Admin). ⇒ PM24's panel
  SHOWS the number on the SAME condition as the console — ONLY when the neighbour answered *"Yes"* to `callback_consent` (⛔ never widened
  to a *"No"* or an unanswered question — that would be a further call) — and audits each showing. ⚠ RECORDED, ⛔ not resolved: the only
  signup-consent text found is the DRAFT privacy policy's *"Contact — Phone, email — Official communications, alerts, support — Consent;
  contract performance"* row (legal corpus, outside this repo — [[project_legal_corpus_private_repo_split]]; the draft still carries
  `[[…]]` placeholders); whether *"official communications"* covers a staff call to a NEIGHBOUR about ANOTHER member's death claim is ⛔ not
  confirmed by counsel ([[project_dpdpa_counsel_engaged_but_unrecorded]]). ⛔ No go-live row is added by this story; Row 27 (a)'s counsel
  question (telling five members of a death) is the nearest open item and is ⛔ not widened here.
  - (A) WITHHELD (⛔ not taken at v3.0; ⭐ TAKEN at v3.1 by `-327` decision 1; ⭐ superseded by `-328` read with `-329` — ⛔ never build). PM24's read passes `callbackMobile: 'withhold'` to the assembler (a new REQUIRED option): ⛔ no
    mobile ciphertext is decrypted, ⛔ no `onCallbackMobileShown` fires, and `callbackMobile` is `{ status: 'none' }`. The later approver
    still SEES the neighbour's *"Yes"* answer to *"May the District Admin phone you about this?"* — the console (District Admin) is
    unchanged. Cost: a Pariwar Admin who wants to phone a neighbour asks the District Admin.
  - **(B) — TAKEN at v3.0, ⭐ SUPERSEDED by `-327` decision 1:** shown, audited as on the console. Cost (as put): discloses a neighbour's number to people the neighbour did ⛔ not agree to be phoned by —
    arguably a counsel / Panel question (a disclosure beyond the ruled words), which this story would then have to route.
- **BD3 — "changed N times" (6.27a review S10, deferred to 6.27b PM24).** `changeCount = versions − 1` counts EVERY earlier row of the
  question — including one SUPERSEDED as a dependant (a date removed when `has_died` became *"not sure"*) and a re-entry of the same value
  (`peer-mesh-reply.ts:548-562`).
  - ✅ **ANSWERED (A)** — BigDev: *"Keep and record"*. **(A) — recommended:** KEEP the count and the words as built; RECORD the meaning — *"every earlier saved version of this answer,
    including one removed when an earlier answer changed"* — in the assembler's doc-block and the deferred-work item S10 (closed as
    "decided, ⛔ not changed"). Cost: a removal-and-re-entry reads as a change.
  - (B) count only edits of the SAME question by the neighbour. Cost: ⛔ no column today tells a dependant supersede from an edit ⇒ a
    migration on a table whose trigger 6.27a hardened over five review passes, for a staff hint.
- **BD4 — an actor the neighbours' section is hidden from, at an approving step (BF19, BF21).** ✅ **ANSWERED — UNCONDITIONAL**, committed
  as `2026-10-13-327` decision 2. BigDev, at the validate: first *"Refuse until visit (Recommended)"*; then, shown that a refusal raised
  only while a peer key is current itself tells the hidden actor a neighbour's answer warns: *"Unconditional (Recommended)"*. §0: the
  author's (which actor's approval the code accepts while `-310` CF2's blind-first rule applies to that actor; ⛔ nothing a member,
  family or nominee is owed changes; a recorded DELAY).
  - **Hidden** = 6.27a's ONE predicate `isPeerSectionHiddenFromActor` (a `scheduled` assignment AND ⛔ no completed FULL visit). It ends when
    the actor completes a full visit, or when ⛔ none of their assignments is `scheduled` any more (completed — by them or by a supervisor's
    D6 override —, `superseded`, `photo_refused`, `evidence_unavailable`); a `certificate_check` completion does ⛔ not end it while another
    of their assignments is still `scheduled`. ⚠ Only a District Admin, a Block Admin or the Super Admin can complete or reschedule a visit
    (`claim.conduct_ground_inspection`, `roles.ts:492`, `:577`; every inspection route requires it) ⇒ a Pariwar Admin assigned as inspector
    depends on one of them.
  - **Refused while hidden — every APPROVING act, whatever the neighbours said:** the District Admin's approval (`adjudicateClaim`,
    outcome `approved`) and its revise (`reviseDecision`); a District Admin late reason (`recordLateWarningReason`); the final-vote approve
    (`voteOnFrozenClaim`); the cycle-freeze escalation resolution's approve (`resolveEscalation`); an R9 approve vote (`castR9Vote`) and an
    R9 finalize whose computed outcome is approve (`finalizeR9Outcome`); the Super Admin's G1 approve (`decideEscalatedClosure`); the
    no-correction approval (`approveNoCorrectionNeeded`). ⛔ **Never refused:** a denial or its revise, a refusal, a return, an escalation, an
    R9 deny vote, an R9 finalize that computes "denied", an appeal reversal (`appeal-persist.ts`, `appeal-panel-persist.ts` — pro-claim,
    ⛔ not gated by the ONE rule; the final vote after `reversed` is), any non-approving act.
  - Approvals made BEFORE the actor became hidden STAND (a District Admin approval, an R9 approve vote cast before they were scheduled) —
    recorded, ⛔ not changed: they saw everything when they acted, and any later key forces a revise or a late reason, which BD4 blocks.
  - **ONE neutral refusal**, checked BEFORE `assertClaimApprovable` and before any warnings read ⇒ ⛔ no refusal a hidden actor receives
    ever carries `details.kinds`. Words:
    *"A ground visit on this claim is assigned to you and is not finished. It must be completed, or given to someone else, before you
    can approve."* — ⛔ no kind, ⛔ no key.
  - (not taken) refuse ONLY while a peer key is current. Cost: the refusal itself discloses that a neighbour's answer warns.
  - (not taken) a kind-free hint on the strip. Cost: the reason still covers a key its author never saw, and the hint partly leaks.
  - (not taken) accept and record (a)–(c). Cost: a blind reason permanently covers a neighbour's warning.

## Acceptance Criteria

1. **AC1 — governance first.** ⛔ No 6.27b code before Task 0's author-commits are COMMITTED ALONE — ✅ `2026-10-13-326` (`7867314b`,
   BD1–BD3) and ✅ `2026-10-13-327` (`f65fe069`; BD2 (B) superseded, BD4; with the BD2 routing note) and ✅ `2026-10-13-328` (`c1900b89`,
   Trustee-ratified — the Panel's ruling on that note) and ✅ `2026-10-13-329` (`4251d8ca`, author-commit erratum — Q1 C in full, v3);
   6.27a `done` ✅.
2. **AC2 — the two kinds** (PM9): `peer_says_not_died:<answer_id>` for every LIVE `has_died` answer whose code is `not_died` (submitted or
   not; ⛔ no certificate needed); `peer_death_date_differs:<answer_id>` exactly when the live `death_date` answer has its three window
   indexes AND the claim has a current accepted review WITH an `accepted_date_index` AND that index is ⛔ none of the three — a ±1-day
   difference across a month / year / leap-day boundary is ⛔ not a warning, ±2 is; *"I don't know the date"* (`['unknown']`, ⛔ no indexes)
   ⇒ ⛔ no key; ⛔ no accepted certificate, or a pre-6.26b review (⛔ no index) ⇒ ⛔ no key; ⛔ never a key from another claim's answers (a
   refile — `-261` C3); an edited answer yields a NEW key; a superseded answer yields ⛔ none; the single and bulk readers agree (parity, incl.
   past one 500-id slice); the fragment selects ⛔ no `value_ciphertext` (BF3 fence). Both kinds are in the domain list, the contracts
   mirror (lockstep) and `kindLine` (⛔ no date in the words).
3. **AC3 — the one rule reaches every approver** — with a neighbour key showing, an un-reasoned approval is refused
   (`ApprovalWarningReasonRequiredError`) at the District Admin, the final vote, the escalation resolution, R9 vote and finalize (approve
   votes whose own rows miss the key are SHORT at finalize), the Super Admin's G1 decision and the no-correction approval — exactly as for
   6.26b's kinds; a REFUSAL, a return or an escalation is ⛔ never gated by a peer key; fixtures raise ⛔ no neighbour key by default.
4. **AC4 — a late neighbour answer waits for the District Admin** (`-303` Q2 A; `-324` A): an answer saved after the District Admin's
   approval makes the final vote, the no-correction approval, the Super Admin's G1 approval AND R9 finalize on an R9-routed
   `state_trustee_approved` claim refuse with `LateWarningReasonRequiredError` until the District Admin records a late reason (for R9
   finalize: then each approve-voter whose own vote row misses the late key revises with a reason — else 409
   `approve_votes_need_warning_reason`, `r9-voting-persist.ts:687-700`); ANY current neighbour key makes the District Admin's approval
   unrevisable (F20 — recorded and tested, ⛔ not changed). ⚠ The cycle-freeze escalation resolution has ⛔ no late leg: it runs on an
   `escalated` decision with ⛔ no District Admin approval, so `uncoveredKeys`' first line (`approval-warnings.ts:835`, `if
   (!warnings.coverage.districtAdminApproved) return [];`) makes the wait vacuous there — it stays in AC3's ONE-rule list only.
5. **AC5 — the queue lists it** (PM10), in SEPARATE COMMITTED transactions ([[project_db_clock_ordering_tests_tie]]): (a) an answer saved
   BEFORE the approval ⇒ ⛔ not a candidate (asserted on the FAULT path, with a control candidate proving the fault fired — never a count);
   (b) an answer saved AFTER the approval ⇒ listed, `lateWarningAwaitingReason: true`; (c) an EDIT after the approval of an answer covered
   at approval ⇒ listed; (c′) a `not_died` answer saved AFTER the approval, then edited to `died` ⇒ ⛔ NOT listed on the normal path; (d) a
   certificate re-review that moves the accepted date from equal to differing, then a re-determination ⇒ listed via arm (1) (BF13), on a
   claim built WITHOUT the default inspection (`claim({ inspection: 'skip' })` + an inspection whose family date equals the NEW accepted
   date — the 6.26b K4 shape; else the default visit raises its own late `inspection_death_date_differs` key and (d) passes with the peer
   kind deleted), asserting the exact uncovered count AND that `w.keys` holds `peer_death_date_differs:<id>`; (e) leg (b) on an R9-routed
   `state_trustee_approved` claim ⇒ listed, and (e′) the same with the routing row superseded ⇒ ⛔ not listed. Red-checks per Task 2.4.
6. **AC6 — every approver sees the answers** (PM24; `-310` CF2): the role × step matrix — a Pariwar Admin at `verifier_approved` /
   `reversed` / `state_trustee_freeze` (`cycle.freeze`); a Pariwar Admin at the cycle-freeze escalation resolution — `verification_in_progress`
   / `verifier_review` with a live `escalated` verifier decision (`cycle.freeze`, BF17); an R9 voter on a claim with a live R9 routing in an
   `R9_OUTCOME_FROM_STATES` state, incl. `state_trustee_approved` (`claim.r9_vote`, BF18); the Super Admin on a claim held for an escalated
   correction closure (`isCorrectionClaimHeld`; `claim.review_escalated_closure`, the key the escalation DETAIL read uses) — get the
   answers; a District Admin / verifier (⛔ no `cycle.freeze`) ⇒ 403 at the hook; every other state ⇒ 404 (incl. `verification_in_progress` /
   `verifier_review` with ⛔ no routing and ⛔ no live `escalated` decision, `state_trustee_approved` with ⛔ no live routing, a DENIED claim
   that still carries a live routing (BF18), every closed / refused / appeal state, an unknown claim, another Pariwar's claim); the read is
   audited once (⛔ no answer, ⛔ no name, ⛔ no number in the line); ⭐ the call-back number per `-328` / `-329`: shown to a Pariwar Admin ONLY on a
   *"Yes"* to v3's words (`callbackMobile: { status: 'shown' }`, `callbackBasis: 'consented'`; a v2 *"Yes"*, *"No"* or unanswered ⇒
   `{ status: 'none' }`, ⛔ no decrypt), and to the Super Admin for every TEXTED neighbour whatever the answer (a never-texted ping ⇒
   `none` for everyone); each number shown emits ONE `admin_claim.peer_callback_mobile_shown` line (⛔ never the number in it), and ⛔ no such line when
   the section fails; the panel renders on the four hosts as a disclosure that fetches only when opened, and a 404 renders *"Nothing to show at this
   step"* — ⛔ never the transient-fault words.
7. **AC7 — the blind-first rule holds in the warnings** (PM25 (c)): an actor holding an un-completed assignment with ⛔ no completed FULL
   visit sees ⛔ neither peer kind on the console's decision strip — ⛔ nor in its counts, `viewerCanRecordLateReason` or
   `lateKeysUncoveredForViewer` (BF10) — ⛔ nor in the `toApprovalWarningsSummary` of any of the four later-approver hosts, ⛔ nor in the R9
   panel's per-vote `covers_current_warnings` (BF21) — ⛔ nor in their correction-queue row (a row late ONLY by a peer key is ⛔ not listed
   for them); EVERY control that offers a BD4-refused act shows the neutral block instead — the console's Approve, its Revise of an
   APPROVAL and its late-reason panel (`viewerCanRecordLateReason` forced `false`), and each host's approve control (a per-claim
   `ownVisitPending` on the host DTOs) — so ⛔ no control is offered that the server then refuses (`reviseBlocked` is ⛔ never computed from
   the filtered keys — BF19 (b); ⚠ **AMENDED 2026-10-13, code review round 2 D2 A (BigDev):** for a HIDDEN reader (`ownVisitPending`)
   `reviseBlocked` is `null` — BD4 already refuses their revise-of-approval and the neutral block replaces the control, so BF19 (b)'s reason
   does ⛔ not reach them, and the unfiltered value told them a hidden key exists; for every other reader it stays unfiltered); a `certificate_check` completion does ⛔ not lift it while another of their assignments is `scheduled`; once they complete a FULL visit, all appear; a DIFFERENT District Admin sees
   them throughout; the GATE still sees every key.
   ⚠ **AMENDED 2026-10-13, code review round 2 D1 A (BigDev):** for a HIDDEN reader, an approval NOTE whose approval record covers a
   neighbour key (`claim_warning_approvals.keys` holds a `peer_says_not_died` / `peer_death_date_differs` key) is WITHHELD — the
   cycle-freeze card's verifier rationale, each R9 vote's rationale and the console's prior comments — because the ONE rule makes that note
   describe the neighbour's answer (-310 CF2: *"the inspector ⛔ nothing before completing their own record"*). A note covering ⛔ neighbour
   key is unchanged; every other reader sees every note.
   ⚠ **SUPERSEDED 2026-10-14 — D1 → B (BigDev), the paragraph above kept as decided:** A leaks through the ABSENCE — an R9 vote's rationale
   is always present (AC3), so a withheld note appears ONLY where a neighbour key was covered and itself tells the hidden reader a neighbour
   contradicted the claim. ⇒ For a HIDDEN reader, EVERY prior approval note on that claim is withheld (cycle-freeze card, R9 panel votes,
   R9 votes-by-trustee transcript, console prior comments, console recent precedents — the last per that precedent's own claim), whatever
   its record covers, so the screen is the same whether or not a neighbour answered. Cost: a hidden reader also loses non-neighbour notes
   until their own visit is completed or reassigned. Every other reader sees every note.
   ⚠ **EXTENDED 2026-10-14 — V1 → A (BigDev; code review round 2, patch-diff pass), the paragraph above kept as decided:** for a
   HIDDEN reader EVERY prior staff NOTE on that claim is withheld — approval, denial, escalation, R9 deny vote and the return note — on every
   surface that decrypts one for them, because a District Admin who acts on a contradicting neighbour must escalate and SAY WHY (P1), so a
   non-approval note is a realistic channel for the answer. Uniform for the hidden reader ⇒ ⛔ absence signal. Cost: a hidden reader sees ⛔
   earlier note at all until their own visit is completed or reassigned. Every other reader sees every note.
   ⚠ **FURTHER EXTENDED 2026-10-14 — X1 → A (BigDev):** "every staff note" includes the free-text notes on the claim's other
   records — the visit notes written by the scheduler / a rescheduler / an override author, death-certificate review notes, nominee
   determination and correction notes — withheld from a hidden reader unless they wrote the note themselves (the inspector's OWN findings
   stay visible to them). Operational fields (location, family contact, dates, outcomes) are ⛔ notes and stay visible.
   ⚠ **2026-10-14 — Y1 → A / Y2 (BigDev):** the visit note and photo caption carry their author (Y8), so the inspector's own stay
   visible as the line above says. The visit BRIEFING written by the scheduler and a Super Admin's DIRECTION addressed to the hidden
   reader stay withheld (Y2 A in the code); showing them to their addressee (Y2 B) widens -310 CF2 and is put to the Panel (routing note
   2026-10-14, ⛔ sent) — ⛔ built until it rules.
   ⭐ **2026-11-27 — RULED: C** (`2026-11-27-521`, Trustee-ratified, DR + KB — the note's table C, ⛔ Y2's (C)): the visit briefing from
   the person who scheduled it, and a Super Admin's direction addressed to the hidden reader, are SHOWN to that reader, and the writing
   box warns *"The person you are sending has not seen the neighbours' answers. Do not repeat them here."* Supersedes `-310` CF2 in part
   for these two instructions only; every other note above stays withheld. ⚠ ⛔ Built — the code keeps A; a build is owed (`-521`
   Consequence 1). The lines above are kept as decided.
   ⭐ **2026-11-29 — BUILT by Story 6.27e (code `006b10e3` on branch `story/6-27e-visitor-reads-own-instructions`, in review — ⛔ on `main` yet; decision `2026-11-29-530`), 2026-11-29:** the row's inspector reads the briefing of their own scheduled visit (a note written AS the briefing — migration 0221); a direction's text is readable by its directee (inbox, echoes, and on the escalation detail to the directee only); the ratified warning always shows under the schedule box, the scheduler's new update-briefing box and the direction box. The lines above are kept as written.
8. **AC8 — the per-answer flags** (PM13's flags): on the console AND on PM24's panel, every live `has_died` / `death_date` answer carries
   `warningFlag` — `true` ⇔ its key is current, `false` ⇔ the warnings read saw it and it carries ⛔ no key; `null` (*"could not be checked
   just now"*) when the warnings read FAILED or did ⛔ not see that answer (it was saved between the two reads); every other question's
   answer is `false` (it can ⛔ never warn — CF3 (b)); ⛔ never `false` for an unknown — a test FORCES the read to fail.
9. **AC9 — gates and records:** the new route file classified in `COVERAGE_SET` with `expectedMethods: ['get']` and registered in
   `apps/api/src/modules/claims/index.ts`; the TWO new `AuthAuditEventType` members (`admin_claim.peer_answers_read`,
   `admin_claim.peer_callback_mobile_shown`); the import-discipline scan green with `questionnaires/keys.ts` as a safe leaf; `kindLine` words with ⛔ no
   date (`apps/admin/tests/verifier-console.test.tsx:422-436`); contracts mirror + lockstep + contracts vitest; microcopy scan;
   `pnpm ci:local` green (with `:5433`).
10. **AC10 — a hidden actor cannot approve** (BD4, `-327` decision 2): for each approving act listed in BD4, an actor the section is hidden
    from is refused with the ONE neutral 409 — WITH and WITHOUT a peer key current (the unconditional leg proves ⛔ no disclosure), and ⛔ no
    `details.kinds` on the response; ⛔ no approval record, late-reason row, vote row or event is written; the same actor's denial (and its
    revise) / refusal / return / escalation / R9 deny vote / an R9 finalize that computes "denied" succeeds; the refusal lifts on a completed
    FULL visit and on the assignment leaving `scheduled` (`superseded`); a `certificate_check` completion does ⛔ not lift it while another of
    the actor's assignments stays `scheduled` (seed both — 6.27a's `peer-mesh-reply.spec.ts:464` shape).

11. **AC11 — questionnaire v3 and the Super Admin** (`-328` read with `-329`): a NEW reply pins `peer_mesh.v3`, which asks *"May the Admin
    phone you about this?"* (en) / *"क्या एडमिन इस बारे में आपको फ़ोन कर सकते हैं?"* (hi — our translation, `-328` R2; ✅ confirmed by BigDev) under a NEW copy key;
    its `callback_consent` cites `2026-10-13-328` and the validator accepts it; v2 is historical — a reply started on v2 keeps v2 and its
    old words, and v2's *"Yes"* never shows the number to a Pariwar Admin; on the console the District Admin and a verifier see it on a
    *"Yes"* of either version (unchanged), and the Super Admin for every TEXTED neighbour whatever the answer (BigDev's reading, ⛔ not Panel
    words); a never-texted ping shows ⛔ no number to anyone; each showing audited with its `basis`; the admin label reads *"May be phoned
    on"* for `consented` and *"Mobile"* for `super_admin` (⛔ never "may be phoned" beside a *"No"*).

## Tasks / Subtasks

- [x] **Task 0 — governance and re-pin (AC1).**
  - [x] 0.0 `git fetch origin` ([[feedback_git_fetch_before_remote_reasoning]]); `git diff --name-only 560369a7..HEAD -- packages apps
    scripts infra` — re-read every cited file in that list; if 6.27d merged first, rebase and re-read `correction-queue-read.ts`,
    `approval-warnings.ts`, `peer-answers-assembler.ts` and the console handler (6.27d touches the inspection's completion, ⛔ not the warnings —
    but confirm). Work on `story/6-27b` ONLY ([[feedback_commit_on_story_branch]]); check the branch before every commit
    ([[feedback_concurrent_review_agents_mutate_tree]]).
  - [x] 0.1 BigDev answers BD1–BD3 (in session) — ✅ 2026-10-13: BD1 A, BD2 B (on the signup-consent reading, recorded above), BD3 A.
  - [x] 0.2 ✅ `2026-10-13-326`, committed ALONE (`7867314b`, 2026-10-13). ONE author-commit to `.decision-log.md` (next free id; stage in the scratchpad, then insert — [[project_decision_log_writes_user_inserted]]):
    BD1–BD3 as answered (BD2 with BigDev's words and the RECORDED gap verbatim); for BD1 (A) it AMENDS `-308`'s Consequences / `-325` S1 A's *"6.27b PM24's share … unchanged"* IN PART by
    supersession (⛔ never edited — [[feedback_supersede_never_reinterpret]]); for BD3 it closes 6.27a review S10. Commit ALONE, before any
    code. Then, in the SAME later code commit's records, THREE appended lines, each verbatim from `-326`'s Consequences and ⛔ never a
    rewrite: (1) row 6-36's sprint comment and (2) the deferred-work item *"`-308`'s 6.27a share … HANDED OFF to row 6-36"* each gain
    *"6-36 also renders the source on 6.27b's later-approver panel (the shared `PeerMeshView`); a test on both surfaces."* (`-326`
    Consequence 1); (3) the deferred-work item *"'Changed N times' counts dependant removals and same-value re-entries"* (6.27a review S10)
    gains *"decided — kept as built (`-326` BD3 A)"* (`-326` Consequence 2).
  - [x] 0.3 ✅ `2026-10-13-327`, committed ALONE with its routing note (`f65fe069`, 2026-10-13)
    (`_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-10-13-6-27b-callback-number-for-later-approvers.md`): BD2 superseded
    in part (WITHHELD + routed), BD4 (unconditional). ⚠ The note is WRITTEN, ⛔ not SENT ([[feedback_shown_to_panel_means_sent]]) — sending it
    is BigDev's. ⭐ v3.2: SENT and RULED (`-328`) — the withhold is superseded.
  - [x] 0.4 ✅ `2026-10-13-328` (Trustee-ratified), committed ALONE with the note's ruling block (`c1900b89`, 2026-10-13).
  - [x] 0.5 ✅ `2026-10-13-329` (author-commit erratum), committed ALONE with the note's pointer line (`4251d8ca`, 2026-10-13).
- [x] **Task 1 — the kinds (AC2, AC3, AC4; PM9).** `packages/domain/src/claim/approval-warnings.ts`
  - [x] 1.1 Append `'peer_says_not_died'`, `'peer_death_date_differs'` to `APPROVAL_WARNING_KINDS` (`:111-117`, at the END); export
    `PEER_WARNING_KINDS = ['peer_says_not_died', 'peer_death_date_differs'] as const`; the doc-block above the list gains the 6.27b line
    (`-303` Q2 A, its Consequence 1 discharging `-279` A6; `-324` A for the special panel). The pin (`approval-warnings.test.ts:63-70`) gets the
    eight kinds; its GENERIC message (`:60-62`) KEEPS 6.28's sentence and ADDS *"Story 6.27b — `2026-10-10-303` Q2 A (its Consequence 1) for
    `peer_says_not_died` / `peer_death_date_differs`"*. Contracts mirror (`verification-decision.ts:130-136`) + its lockstep; then
    `pnpm --filter @twt/contracts test` ([[project_contracts_tests_outside_tsc]]).
  - [x] 1.2 Import `PEER_MESH_WARNING_QUESTION_KEYS` and the `HasDiedCode` type from `../questionnaires/keys.js` (BF2 — ⛔ never the barrel);
    add `questionnaires/keys.ts` to the safe-leaves comment (`:46-50` — ⚠ already stale: it omits `one-payment-per-death.ts`, imported
    at `:93`; add both).
  - [x] 1.3 `peerReplyColumnsSql()` — ONE fragment, beside `deathFactColumnsSql()`, aliasing the outer claim `c` (both readers already do):
    ```sql
    (SELECT json_agg(json_build_object('id', pa.answer_id, 'key', pa.question_key,
                                       'codes', pa.value_codes, 'window', pa.death_date_window_indexes)
                     ORDER BY pa.answer_id)
       FROM claim_peer_mesh_reply_answers pa
      WHERE pa.pariwar_id = c.pariwar_id
        AND pa.claim_case_id = c.claim_case_id
        AND pa.superseded_at IS NULL
        AND pa.question_key IN (<PEER_MESH_WARNING_QUESTION_KEYS, as bound params>)) AS peer_answers
    ```
    ⛔ never `value_ciphertext`, ⛔ nor any other column; raw SQL with explicit aliases ([[project_epic6_drizzle_correlated_subquery_bug]]); the
    own-claim filter IS the `-261` C3 rule (a refile's answers live on the refile's claim id). Selected by `readClaimApprovalWarnings`
    (after `deathFactColumnsSql()`, `:504`) AND `readClaimApprovalWarningsSlice` (`:612`). `RawWarningsRow` (`:334-367`) gains
    `peer_answers: { id: string; key: string; codes: string[] | null; window: string[] | null }[] | null`.
  - [x] 1.4 The pure helper — exported, the `deriveDeathFactWarningKeys` pattern:
    `derivePeerReplyWarningKeys({ answers, currentAcceptedDateIndex })` → `{ keys, kinds, flags: ReadonlyMap<answerId (lower-case), boolean> }`.
    `has_died`: key ⇔ `codes` equals `['not_died']` (typed `'not_died' satisfies HasDiedCode`). `death_date`: key ⇔ `window` is 3 indexes
    AND `currentAcceptedDateIndex !== null` AND `!window.includes(currentAcceptedDateIndex)`. `flags` has ONE entry per selected answer
    (`true` ⇔ it produced a key). Keys via `approvalWarningKey` (it lower-cases the subject). Called by `deriveClaimApprovalWarnings` OUTSIDE
    the `postDeath` block, after the death facts (`:771-785`), with `currentAcceptedDateIndex = currentReview !== null ?
    row.current_accepted_date_index : null` (the SAME `cur` the death facts use — ⛔ never a second certificate read). `ClaimApprovalWarnings`
    gains `peerAnswerFlags: ReadonlyMap<string, boolean>` (doc: ⛔ never a key, ⛔ never a date; the console's stitch reads it — the
    `inspectionComparisons` precedent, `:318-323`).
  - [x] 1.5 `withoutPeerWarnings(w)` — exported, pure: `{ ...w, keys: w.keys minus the two peer prefixes, kinds: w.kinds minus
    PEER_WARNING_KINDS }` (coverage ⛔ not touched — `uncoveredKeys` / `lateWarningKeys` / `lateKeysUncoveredFor` /
    `lateWarningNothingUncoveredFor` all iterate `w.keys`, `:830-972`). For DISPLAY only (Task 4) — ⛔ never called by the assertion, the
    wait or any writer. Source-scan leg, an ALLOWLIST (⛔ never "no file but its definition" — Task 4.2's `qualifyingRows` must call it):
    `withoutPeerWarnings` appears under `packages/domain/src/claim/` ONLY in `approval-warnings.ts` (its definition) and
    `correction-queue-read.ts` (the display read), and inside `approval-warnings.ts` ⛔ never within the bodies of
    `assertLateWarningsCovered`, `checkLaterApprovalWarningReason` or `insertClaimWarningApprovalRecord`; and in ⛔ no `*-persist.ts`.
    (`claim/index.ts` re-exports by `export *`, so it does ⛔ not trip the scan.)
  - [x] 1.6 Fence (BF3): `'value_ciphertext'` AND `'valueCiphertext'` (a Drizzle-built fragment evades the snake_case string) join the
    deny-list array at `nominee-name-no-comparison-fence.test.ts:364`; `FENCED_FILES` stays `toBe(50)`. Add a teeth line: the same scan of
    `peer-mesh-reply.ts` DOES find `value_ciphertext` (it has 3). ⚠ `stripComments` (`:173-175`) strips only `/* */` blocks and full-line
    `//` ⇒ write the *"⛔ never `value_ciphertext`"* warning as a JSDoc above `peerReplyColumnsSql()` ONLY — ⛔ never as an SQL `--` comment
    inside the `sql` template or a trailing `//`, which turn the fence red. ⚠ Both `approval-warnings.ts` and `correction-queue-read.ts` are
    in `FENCED_FILES` (`:42`, `:108`), whose `FORBIDDEN_PATTERNS` include `toLowerCase\(\)\s*===` (`:164`) ⇒ the helper, the flags map and
    the queue filter use `Map`/`Set` `.get` / `.has(id.toLowerCase())`, ⛔ never `x.toLowerCase() === y`.
  - [x] 1.7 ⚠ The bulk reader runs in the cycle-freeze page path (≤ 1,500 ids in 500-id slices): `EXPLAIN` one slice on `:5432` with seeded
    answers — the fragment must use `claim_peer_mesh_reply_answers_claim_idx` (BF4); record the plan's node in the Debug Log.
  - [x] 1.8 Tests — unit (`approval-warnings.test.ts`): a table over `derivePeerReplyWarningKeys` — `not_died` / `died` / `not_sure` /
    `did_not_know`; a date equal, −1, +1, −2, +2 (window indexes built by a TEST index fn — ⛔ never real dates compared); `['unknown']`; ⛔ no
    current review; a pre-6.26b review (`null` index); two answers ⇒ two keys; flags. `withoutPeerWarnings` (keys, kinds, every other kind
    kept). Live (`packages/domain/tests/integration/claim/approval-warnings-peer-reply.spec.ts`, NEW): the parity of the two readers over
    every leg (the `expectParity` shape, `approval-warnings-death-facts.spec.ts:184-191`, incl. `peerAnswerFlags`) and once past 500 ids;
    a ±1 across `2024-02-29`/`2024-03-01`, `2025-12-31`/`2026-01-01`, a month end; an edit ⇒ the old key gone, a NEW key; a dependant
    supersede (`has_died` → `not_sure`) ⇒ the date key gone; a refile's claim carries ⛔ no key from its source claim's answers (two claims,
    same deceased, answers on the first only); the BF13 re-review leg. ⚠ **Index trap:** the domain fixture's certificate index is
    `fixtureDeathDateIndex(date)` (`packages/domain/tests/integration/_helpers.ts:1042`) — the neighbour's window MUST be built with the
    SAME function, over the SHIPPED window helper — `deathDateWindow(D).map(fixtureDeathDateIndex)`
    (`packages/domain/src/questionnaires/answers.ts:38-40`, the helper production maps through `deathDateBlindIndex` at
    `apps/api/src/modules/claims/peer-request-core.ts:258-261`) — ⛔ never a re-derived `[−1, 0, +1]` offset list ([[feedback_stub_must_call_not_transcribe]]); 6.27a's `prep` helper uses `idx:${d}`
    (`peer-mesh-reply.spec.ts:110-121`), which compares `differs` against EVERY certificate.
- [x] **Task 1b — the rule at every approver (AC3, AC4).** ⛔ No writer changes (F16 — the wait has ⛔ no per-kind filter). Live API legs in
  `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts` (the 6.26b block `:915-1010` is the model: a per-kind loop at
  the District Admin, then the late legs), one `peer_says_not_died` and one `peer_death_date_differs` world each: the District Admin refused
  without a reason, accepted with one; the cycle-freeze vote (`:363`, `:407`), escalation resolution (`:479` — ONE-rule leg only, ⛔ no late
  leg: AC4), R9 vote / finalize (`:613`, `:663` — a vote whose own row misses a late peer key is SHORT), D27 no-correction approval
  (`:748`), Super Admin G1 (`:806`); the LATE leg for each of the final vote, no-correction approval, G1 and R9 finalize
  (`LateWarningReasonRequiredError`, then a District Admin late reason, then the approval passes — for R9 finalize, ⭐ then each
  approve-voter revises with a reason, else `….approve_votes_need_warning_reason`); R9 finalize on an R9-routed
  `state_trustee_approved` claim (`-324` A); F20 (a revise refused while a peer key is current — `warning_approval_final`); a refusal and an
  escalation with a peer key showing ⇒ ⛔ not gated. Seed answers through the REAL member PUT route (the `put` helper,
  `peer-answers-console.spec.ts:92-101`, and its `seedClaimWithPings` `:50-90` with the `seedNeighbour` helper `:33-48` — LIFT them into
  a shared `apps/api/tests/integration/_peer-reply-fixture.ts`, ⛔ never copy them). ⚠ `seedClaimWithPings` MINTS its own claim (events
  from `null` to `verification_in_progress`); the every-approver worlds are that spec's own claims, already at later states ⇒ SPLIT it so
  an `attachPings(claimCaseId, …)` half adds the selection and texted pings to an EXISTING claim, and the console spec keeps calling the
  composed form so the real index helper (`deathDateBlindIndex`,
  `ground-inspection-crypto.ts:63`) builds BOTH sides. ⚠ The certificate's accepted date and the neighbour's date must be built by the SAME
  index helper with the SAME Pariwar key.
- [x] **Task 2 — the queue (AC5; PM10).** `packages/domain/src/claim/correction-queue-read.ts`
  - [x] 2.1 ONE hoisted disjunct inside `lateArm`'s `OR` list (`:161-194`), after `otherOpenClaimForDeathExistsSql`:
    `OR EXISTS (SELECT 1 FROM claim_peer_mesh_reply_answers pa WHERE pa.pariwar_id = v.pariwar_id AND pa.claim_case_id = v.claim_case_id
    AND pa.question_key IN (<the domain list>) AND pa.superseded_at IS NULL AND pa.saved_at > v.decided_at)` — used by the column AND the
    WHERE through `lateArm` (⛔ never two copies); ⛔ no window term (6.27a PM8 / PM10 — the scan states + the R9 arm already equal the
    window, and answers exist only in-window); ⛔ no change to the scan states. ⚠ `saved_at` is `clock_timestamp()` (PM7 (a)) and the save
    takes the CLAIM lock first (6.27a Invariant 9) ⇒ a save racing an approval commits AFTER it with `saved_at > v.decided_at` (Trap 13).
  - [x] 2.2 Comments amended, ⛔ never deleted (BF12): the `lateArm` list gains *"(5) ⭐ Story 6.27b PM10 (`-303` Q2 A) — a LIVE answer to
    a warning question saved after the approval: a `peer_*` key can APPEAR (a new or edited answer) with ⛔ no other row moving; ⛔ no time
    term beyond it — `qualifyingRows`' exact check drops a covered or non-warning answer (*'died'*, *'unknown'*, an equal date). The
    listing is `-279` A4's."*; the
    `lateWarningAwaitingReason` doc-block's *"THREE sources"* → FIVE (listing them); the header's third reason → *"a CURRENT warning key"*.
  - [x] 2.3 NEW own-committing spec `packages/domain/tests/integration/claim/correction-queue-late-peer-reply.spec.ts` — the
    `correction-queue-late-inspection.spec.ts` construction (`onOwnTx(pid, fn, asSuperuser)` `:125-142` — the superuser path is its third
    argument, used at `:259`, `:287`; `freshPariwar()` `:118`; the `afterAll` replica-mode cleanup `:90-116` by PARIWAR; `finalVoteWaits`
    `:197`): AC5's legs (a)–(e′), each step its OWN committed transaction. The save goes through `savePeerAnswer` (domain,
    `peer-mesh-reply.ts:359`), which takes raw `prepared.dateWindowIndexes` (`:289`, `:451`) — so the Task 1.8 index fixture works — but
    ALSO needs: a selection and a TEXTED ping (`visible()` `:177-179` requires `sendOutcome === 'accepted'` and a matching `memberId`; insert
    them as superuser), `decryptedLive` holding every live ciphertext row of the reply (else `PeerRequestStaleError`, `:368-370` — leg (c)'s
    edit needs it) and `todayIst`. ⭐ The own-committing precedent that already does all of it is
    `packages/domain/tests/integration/claim/peer-mesh-reply-concurrency.spec.ts` (`seedRequest` `:126`, `asSuperuser` `:74`) — LIFT it
    into a shared domain fixture (`peer-mesh-reply.spec.ts`'s `requestAt` / `prep` / `decryptedLiveOf` `:64-133` are module-local, and
    `prep` builds `idx:${date}` — the index trap). `rereviewAndRedetermine` (`approval-warnings-death-facts.spec.ts:123`) is module-local and
    ⛔ not exported — lift it beside them, or compose its three exported `_helpers` calls. ⛔ Never inside one `setupLiveDb`
    BEGIN/ROLLBACK envelope (there every `now()` ties — [[project_db_clock_ordering_tests_tie]]).
  - [x] 2.4 Red-checks (revert the line, watch it fail, restore — record each in the Debug Log): (b) red when the disjunct is deleted; (a)
    red when the comparator is reversed (`<`); (e) red when the WHOLE R9 OR-arm (`correction-queue-read.ts:252`) is deleted, and (e′) red
    when `liveRoutedToR9Exists()` is dropped from it (deleting that conjunct only WIDENS the arm, so a positive leg cannot see it — the 6.26b
    RD26 lesson, `correction-queue-late-inspection.spec.ts:250,280-286`); (c′) red when the FRAGMENT's `superseded_at IS NULL` is dropped
    (the old uncovered `not_died` key returns); (d) red when the date arm of `derivePeerReplyWarningKeys` is deleted. ⚠ The queue
    disjunct's own `superseded_at IS NULL` is ⛔ not observable (any warning row superseded after approval implies a live successor saved
    after it) — RECORDED as an unobservable narrowing term, ⛔ no red-check. ⚠ A leg that survives its red-check is hollow.
- [x] **Task 3 — the approvers' read (AC6, AC11; PM24, BD1, the call-back number per `-328`).**
  - [x] 3.1 Assembler (`peer-answers-assembler.ts`) — two changes, ⛔ no other behaviour change:
    (a) ⭐ `-328` read with `-329` (supersedes v3.1's `'show' | 'withhold'`): a NEW REQUIRED context option `callbackViewer:
    'district' | 'pariwar_admin' | 'super_admin'`, and ONE rule per ping, in this order:
    1. the ping was ⛔ never texted (`sendOutcome !== 'accepted'` — the `visible()` test, `peer-mesh-reply.ts:177-179`) ⇒ `{ status:
       'none' }`, ⛔ no decrypt, for EVERY viewer (`-329` decision 4);
    2. `'super_admin'` ⇒ shown whatever the `callback_consent` answer, or none; basis `consented` when the neighbour answered *"Yes"*
       (of either version), else `super_admin`;
    3. `'district'` (the console's District Admin / verifier) ⇒ shown ONLY on a *"Yes"* — today's branch exactly (`:171-191`) — whatever
       the reply's version; basis `consented`;
    4. `'pariwar_admin'` ⇒ shown ONLY on a *"Yes"* to a question whose `callbackAudience` is `'admin'` (Task 3c.3 — v3's words), read
       from the REPLY's version; a v2 *"Yes"* ⇒ `{ status: 'none' }`, ⛔ no decrypt (`-329` decision 1 — *"stay with today's set"*).
    The erased-sentinel → `none`, normalise-fail → `unavailable` and "contact present, ⛔ no mobile" → `unavailable` arms apply to every
    shown case. Each caller derives `callbackViewer` from `rbac.matchingGrantRole(grants, key, resource, ctx)`
    (`packages/domain/src/rbac/matching-grant.ts:20-25` — pass the SAME `ctx` resolver the gate used; the
    `claims.cycle-freeze.handlers.ts:494` pattern): the console — its `claim.verify` district key ⇒ `super_admin` or `district`; PM24 — the
    admitting arm's key ⇒ `super_admin` or `pariwar_admin`. ⚠ RECORDED: `matchingGrantRole` prefers a SCOPED grant over a global one, so a
    Super Admin who also holds a district or pariwar grant is read as that role — accepted. ⭐ The console CHANGES for the Super Admin only, in
    every REACHABLE state (a reply needs an `accepted` ping; a seeded untexted ping is the one exception — Task 3.7) (`-328` decision 4,
    `-329` decision 4). Each `onCallbackMobileShown(pingId, basis)` call carries the basis for the audit context.
    Required, ⛔ never defaulted. The wire: `PeerMeshPingView` gains REQUIRED `callbackBasis: z.enum(['consented','super_admin']).nullable()`
    (`null` unless `shown`) — the fixtures that build a whole ping view gain it (BF6's class; `.strict()`, `verifier-console.ts:225`):
    `apps/admin/tests/verifier-console.test.tsx:114`, `:116`, `packages/contracts/tests/claims-verifier-console.test.ts:112` (API specs assert
    `callbackMobile` by field — `peer-answers-console.spec.ts:170,175,239`); its doc-comment
    (`verifier-console.ts:222`, *"⛔ asked / "no" ⇒ `none`; "yes" ⇒ …"*) is rewritten to the four rules.
    (b) BF20: the wire mapping and the `catch → { status: 'unavailable' }` of the console's `assemblePeerMesh`
    (`claims.verifier-console.handlers.ts:832-857`) move into ONE exported function beside the assembler that TAKES THE ASSEMBLER CALL (a
    thunk — the throw happens inside `assemblePeerSection`'s selection / pings / answers reads, before any section exists), e.g.
    `assemblePeerMeshSection(() => assemblePeerSection(…), { claimCaseId, log })`; the mapping needs only the section,
    `claim.distinctPeerMeshResponderCount`, a log and the claim id — ⛔ never `VerifierConsoleContext`. `assemblePeerMesh` calls it, with
    ⛔ no console behaviour change, and so does PM24's handler. ⛔ Never a second copy of the transcript mapping.
    Doc-block: the header's *"the console route emits the audit lines"* gains *"and 6.27b's approvers' read (PM24) — each with its OWN event;
    the call-back number per `-328` read with `-329`: ⛔ never for a never-texted ping; on a *"Yes"* for the District Admin's side; on a
    *"Yes"* to an `'admin'`-audience question for the Pariwar Admin; any answer for the Super Admin"*; BD3's recorded meaning of "changed N times" beside `changeCount` (`:165`).
  - [x] 3.2 Domain predicate for the step disjunction — ⛔ no new state list. The handler reads the claim's `current_state` and
    `deceasedMemberId` (`claim.getClaimCase`, `packages/domain/src/claim/read.ts:73`), then admits on ANY of FOUR arms (each with
    `rbac.hasPermission(request.scopeGrants, key, { dimension: 'pariwar', value: pariwarId, pariwarId })` — BF14):
    1. state ∈ `claim.TRUSTEE_VOTABLE_STATES` AND `cycle.freeze` — the final vote and the no-correction approval;
    2. state ∈ `claim.TRUSTEE_ESCALATION_RESOLVABLE_STATES` AND `claim.getLiveDecision(…)?.outcome === 'escalated'` AND `cycle.freeze` — the
       cycle-freeze escalation resolution (BF17);
    3. `hasLiveRoutedRow(…)` AND state ∈ `claim.R9_OUTCOME_FROM_STATES` AND `claim.r9_vote` — an R9 vote / finalize (BF18);
    4. `claim.isCorrectionClaimHeld(…)` AND `claim.review_escalated_closure` (the escalation DETAIL read's key — BF14; both escalation keys
       are `super_admin`-only, so v1 is unaffected) — the Super Admin's G1 step.
    Evaluate them in that order and stop at the first that admits (arms 3–4 cost one statement each); a THROW in any arm is a 500, ⛔ never a
    404. Else **404** (one answer for "⛔ not at a later step", "unknown", "another Pariwar"). The admitting arm is the audit context's
    `step` (`final_vote` | `escalation_resolution` | `r9_vote` | `super_admin_approval`). ⚠ RECORDED (PM24, `-310` CF2 *"for that claim at
    that step only"* — read per STATE, a match for every v1 actor since each holds all keys past the first hook ⇒ the disjunction reduces
    to STATE gating): a Pariwar Admin may read in `state_trustee_freeze` while the Super Admin's G1 step is open — accepted.
  - [x] 3.3 Route file `apps/api/src/modules/claims/claims.peer-answers.routes.ts` + `claims.peer-answers.handlers.ts`: `GET
    /api/v1/p/:pariwarId/admin/claims/:claimCaseId/peer-answers`, chain `[requireAdminSession, scopeResolutionHook,
    requirePermissionHook(deps, 'cycle.freeze', { dimension: 'pariwar' })]` (the cycle-freeze route's hook shape,
    `claims.cycle-freeze.routes.ts:44,63`); register it in `apps/api/src/modules/claims/index.ts` beside `registerVerifierConsoleRoutes` (`:47`).
    The handler reads in `request.scopeTx` (the console's shape; its client is `request.scopeTx.client` for `underSavepoint`) — ⛔ never
    its own `openScopeTx` (`getPending` / `getPanel` do open one; PM24 follows the console, the surface it shares a section with). It calls `assemblePeerSection(enc, { db, pariwarId, claimCaseId, actorId, callbackViewer: <'super_admin' if matchingGrantRole(grants,
    <the admitting arm's key>, resource, { resolver }) === 'super_admin', else 'pariwar_admin'>, onCallbackMobileShown: (pingId, basis) => shown.push({ pingId, basis }), run: (label, read) => underSavepoint(client, `peer_answers_${label}`, read) }, () => {}, memberName)`
    (signature `peer-answers-assembler.ts:70-75`: `(enc, ctx, bump, memberName)`; `run` REQUIRED — 6.27a U11: a bare read leaves an aborted
    tx), then Task 3.1 (b)'s mapping. `memberName`: `kyc.getMemberKycProfile(tx, pariwarId, deceasedMemberId)`
    (`packages/domain/src/kyc/profile-read.ts:24`) → `decryptKycField(nameCiphertext, pariwarId, deps.encryption)` (`../kyc/kyc-crypto.js`)
    under a local try/catch → `null` (the shape of the console's `safeDecrypt`, `claims.verifier-console.handlers.ts:255` — module-private
    and typed on `VerifierConsoleContext`, so ⛔ not reusable as is), falling back to the literal `'the member'` — the console's own path
    (`claims.verifier-console.handlers.ts:294-297`, `:347`) minus its document read; ONE KMS decrypt, ⛔ not audited (as on the console). ⚠ ⛔
    Never `resolvePeerRequestMemberName` (`peer-request-core.ts:78`) — a different, mode-resolved name. Then the warnings read under its
    OWN `underSavepoint` (failure ⇒ every flag `null`) and the Task 3b stitch. Response (contract
    `packages/contracts/src/claims/peer-answers.ts`, NEW, re-exported from `claims/index.ts`): `ClaimPeerAnswersResponse = z.object({
    peerMesh: PeerMeshSection.optional() }).strict()` — ABSENT when the assembler says `hidden` (PM25 (c) — ⛔ never a variant; the 6.27a
    contract precedent), `{ status: 'empty' }` for ⛔ no selection, `present` otherwise, `{ status: 'unavailable' }` when the section throws.
    OpenAPI: the route's `schema.response` IS the registration (swagger reads it at runtime; the console and cycle-freeze routes are ⛔ not
    in `openapi/v1.yaml`); a single-object GET — `apps/api/tests/integration/forced-pagination.spec.ts` exempts it by shape (`isCollectionResponse`, `:56-62`).
  - [x] 3.4 Audit: TWO new `AuthAuditEventType` members — `'admin_claim.peer_answers_read'` (`apps/api/src/audit/audit-sink.ts:15-643`, with
    a doc comment) and `'admin_claim.peer_callback_mobile_shown'` (`-328` Consequence 1; supersedes `-327` Consequence 1, `-329` decision 5 (c)). The read event is emitted through `emitAuthAudit(deps, request, type, fields)` (`apps/api/src/modules/auth/shared/audit.ts:14`) once per successful read (incl.
    `hidden` / `empty`); resource locator `claim:<id>`, LOWER-CASED (an upper-case locator is discarded); context = the admitting `step`
    (Task 3.2), the section status and counts (pings, answers) — ⛔ never a name, an answer, a code, a date or a number. ⚠ `context` is only
    SHA-256 HASHED (`apps/api/src/modules/auth/shared/audit.ts:25-31` — `audit_log_entries` has ⛔ no context column) ⇒ assert context keys on the in-memory sink
    only, and the persisted row's locator through the production sink. ⛔ Never a direct `writeAuditEntry` (access-wrapper invariant (3),
    F40). A 404 is ⛔ not audited as a read. ⭐ The showing event: ONCE PER number shown, emitted only AFTER the response is built (6.27a
    review S17 — ⛔ never a line for a number the response then failed to deliver; the console's
    `admin_verifier_console.peer_callback_mobile_shown` precedent, `claims.verifier-console.handlers.ts:1212-1218`), locator
    `claim:<id>:ping:<id>` LOWER-CASED (6.27a review R11 — the ping is durable only in the locator), context `{ basis: 'consented' |
    'super_admin', step }` — ⛔ never the number. The console's existing event gains the same `basis` in its context.
  - [x] 3.5 Admin: extract `PeerMeshView` (`SignalsPanel.tsx:208`) AND the private `NonPresent` (defined `:126-133`, used `:382`; the console's `empty` /
    `unavailable` words, `i18n-en.ts:39-40`) to `apps/admin/src/modules/claim-verification/PeerMeshView.tsx`, exported from
    `claim-verification/index.ts`; `SignalsPanel` imports them (⛔ no behaviour change — its tests stay green unchanged). NEW
    `NeighboursAnswersPanel.tsx` (same module), on the `NomineeNameCheckDisclosure.tsx` model (BF7): a collapsed disclosure *"Neighbours'
    answers"* (button with `aria-expanded`) over a `useClaimPeerAnswers(pariwarId, claimCaseId, enabled = true)` hook in `hooks.ts` (the
    `useNomineeNameCheck` positional shape, `:727`) with `refetchOnWindowFocus: false` and `refetchOnReconnect: false` (⛔ never an audited
    read nobody performed), and a `useForgetClaimPeerAnswers` (`:745`'s shape) that removes the query on CLOSE (⛔ no decrypted names kept in
    the QueryClient across 1,500 cards). ⚠ **AS BUILT after code review (rounds 1–2), this sentence kept as specified:** the hook is
    `useClaimPeerAnswers(pariwarId, claimCaseId, readId)` mounted ONLY inside an open disclosure — each opening has its own key (`useId`),
    `gcTime: 0`, the request is abort-signalled, and `useForgetClaimPeerAnswers(…, readId)` removes it on close, unmount AND scope change
    (R2); a broad invalidation skips it (`isNotAnAuditedOnDemandRead`, S2). The panel takes a REQUIRED `approvalWarnings` from its host
    and renders nothing while `own_visit_pending` (R3; S4 — a failed host warnings read no longer hides it); a persistent `role="status"`
    region announces the result (`neighboursPanel.ready` added; R6); a 404 reads "Nothing to show" only for `claim.peer_answers_not_found`
    (S10). ⇒ ⛔ no request before the first open; each open is ONE fresh, audited read (the precedent's
    reading — ⛔ never a cached second look). Renders `PeerMeshView` for `present`, `NonPresent` for `empty` / `unavailable` and a failed
    request, *"Nothing to show at this step"* for a 404 (AC6 — ⛔ never the transient-fault words), and ⛔ NOTHING — the disclosure itself
    removed — when `peerMesh` is absent (hidden). Mounted on the four hosts (BF7) OUTSIDE every approve-only or warnings-only branch,
    keyed by claim id (the 6.23b `EscalationDetail` keying lesson): `PendingCaseCard` beside `NomineeNameCheckDisclosure`, but ⛔ not on the
    `voted_pending_commit` bucket (its un-routed claims always 404; its R9-routed ones — `cycle-freeze-read.ts:190` filters on state only —
    are read on `R9CasePanel` instead); `R9CasePanel` beside its
    `NomineeNameCheckDisclosure` (`:186`), ⛔ never inside `:415` / `:419` / `:461`; `EscalationPanel` and `PariwarClosureStrip` outside
    their approve-only branches (the approver reads before choosing). English only (F22). ⛔ No fetch on render; ⛔ no fetch per card. ⭐ `-329`: the extracted `PeerMeshView` labels a shown number by
    `callbackBasis` — `consented` ⇒ *"May be phoned on"* (`i18n-en.ts:129`, unchanged), `super_admin` ⇒ a NEW *"Mobile"* line (⛔ never
    "may be phoned" beside a neighbour's *"No"*); the console and the panel share it.
  - [x] 3.6 Human-actor invariant: `COVERAGE_SET` entry (`scripts/claim-adjudication-human-actor-invariant/check.ts:46-246`, shape `:31-44`)
    `{ file: 'apps/api/src/modules/claims/claims.peer-answers.routes.ts', pathSubstrings: ['peer-answers'], owner: 'Story 6.27b',
    expectedMethods: ['get'] }` (an unclassified route file fails the gate — enrolment satisfies it).
  - [x] 3.7 Tests — API (`apps/api/tests/integration/claims/peer-answers-approvers.spec.ts`, NEW): AC6's matrix — each of the FOUR arms
    allowed (incl. the escalated `verifier_review` claim through arm 2, and a live-routed `verifier_review` claim through arm 3); the 403;
    every 404 state incl. a DENIED claim with a live routing (BF18) and `state_trustee_approved` with ⛔ no live routing; the audit line's
    context keys (in-memory sink) and the persisted locator (production sink), ⛔ no content (`JSON.stringify` of the line contains ⛔
    neither the neighbour's name, the date, nor the mobile); ⭐ `-328` / `-329` — a neighbour who answered *"yes"* on v3 ⇒ `{ status: 'shown' }`,
    `callbackBasis: 'consented'` for a Pariwar Admin AND ONE `admin_claim.peer_callback_mobile_shown` line (persisted locator
    `claim:<id>:ping:<id>`, basis `consented`, ⛔ never the number); a *"yes"* on v2 ⇒ `{ status: 'none' }` for the Pariwar Admin, ⛔ no decrypt
    (an encryption spy), ⛔ no line — but shown to the District Admin on the console; *"no"* / unanswered / ⛔ no reply ⇒ `none` and ⛔ no line
    for a Pariwar Admin, but `shown` with basis `super_admin` for the Super Admin (one leg each: *"no"*, unanswered, no reply); a
    never-texted ping (`not_sent` / `no_target`) ⇒ `none` for the Super Admin too; a failed section ⇒ ⛔ no line; the CONSOLE: the District
    Admin and a verifier unchanged (*"Yes"* only, either version), the Super Admin shown on *"No"* / unanswered / no reply (basis
    `super_admin`) and ⛔ not for a never-texted ping; ⚠ RED BY DESIGN: `verifier-console.spec.ts:291` (*"callback disclosure
    names actor, claim and ping in the persisted audit row (review R11)"*) seeds UNTEXTED pings (`seedPeerMeshSelection`, the insert at
    `:180` — `send_outcome` NULL) and raw-inserts a *"yes"* (`:301-302`) ⇒ under rule 1 its event never fires. Amend the FIXTURE to a
    texted ping — `UPDATE claim_peer_mesh_pings SET send_outcome = 'accepted', attempt_count = 1, send_updated_at = clock_timestamp()`
    (the `peer-answers-console.spec.ts:87` form; the CHECK `(send_outcome IS NULL) = (attempt_count = 0)` needs `attempt_count`) — ⛔ never
    by exempting `'district'` from rule 1; admin legs: the *"May be phoned on"* vs *"Mobile"* label by `callbackBasis`; the hidden actor ⇒ `peerMesh` ABSENT and audited;
    a broken answer ciphertext ⇒ that answer `unavailable`, the rest shown; the warnings read forced to fail ⇒ flags `null`. Admin
    (`apps/admin/tests/neighbours-answers-panel.test.tsx`, NEW): ⛔ no request before open; ONE request per open; ⛔ no request on window
    focus; the query removed on close; the four hosts mount it (one leg each) and `PendingCaseCard`'s voted bucket does ⛔ not; the hidden
    case renders nothing; the 404 line; the `NonPresent` lines. Contracts: the response schema (strict; absent `peerMesh` valid).
- [x] **Task 3c — the new words ship as questionnaire v3 (AC11; `-328` decision 2 read with `-329` decisions 1–3).**
  - [x] 3c.1 Copy, under a NEW copy key (⛔ never an in-place edit of v2's words — `-329` decision 3): add
    `peer_request_questions.callback_consent.question_admin` (name it so; any clear name) to `packages/i18n/locales/en/claim.json` —
    *"May the Admin phone you about this?"* — and `hi/claim.json` — *"क्या एडमिन इस बारे में आपको फ़ोन कर सकते हैं?"* (v2's line with
    *"ज़िला"* removed — `-328` R2, OUR translation: this is the consent text a Hindi-reading neighbour sees, `apps/mobile/lib/peer-request.ts:52`;
    ✅ CONFIRMED by BigDev 2026-10-13: *"Hindi is fine"* — an author confirmation, ⛔ not Panel-ratified). v2's `callback_consent.question` key and words stay EXACTLY as they are.
  - [x] 3c.2 The version: `PEER_MESH_QUESTIONNAIRE_V3` in `packages/domain/src/questionnaires/peer-mesh.ts` — v2's pages with ONE change,
    the `callback_consent` question's `copyKey` → the new key and `approvedBy: [R304, R328]` (a `R328 = '2026-10-13-328'` const beside `R304`,
    `:30`); `versionId: 'peer_mesh.v3'`, `version: 3`, `scope: { kind: 'all' }`, `status: 'live'`; every other question keeps v2's
    provenance and `counselBasis` (so 6.27c AC2b's health hold applies to v3 unchanged). v2 → `status` historical, exactly as v1 (`:5-7`
    — registered, readable, ⛔ never live, ⛔ never returned by `resolveLiveVersion`); register v3 in `QUESTIONNAIRE_REGISTRY`
    (`registry.ts:15`); the header (`:1-12`) gains a v3 line. Add `'2026-10-13-328'` to `PANEL_RATIFIED_QUESTIONNAIRE_DECISIONS` (`keys.ts:60`;
    `:57` permits a version *"from a Panel decision id"*; else `validator.ts:55-56` refuses it). FOUND: the seven-key rule keys on
    `def.version >= 2` (`validator.ts:153`), ⛔ never on `status`, and ⛔ no validator rule reads `status` ⇒ a historical v2 and a live v3
    pass as they are. v3's version-level `approvedBy` = `[FQ8E, FQ10, R304, R328]`. REWRITE (⛔ never just append to) the header's v2 line
    `:8` (*"LIVE for every Pariwar"*) and the `:73` doc comment (*"LIVE (all Pariwars)"*); `keys.ts:57`'s *"⛔ no v3 before row 6-33 except
    from a Panel decision id"* is now spent — amend it to name v3 (`-328`) and keep the rule for v4. ⚠ RECORDED: a reply pins whatever is
    LIVE at its first save (`pinnedVersionFor(null)`); a client that loaded before a version flip shows the old words but pins the new —
    unreachable at 6.27b's deploy (no production reply exists — only 6.27c writes `send_outcome`), accepted for later flips.
  - [x] 3c.3 The audience: the `callback_consent` question definition gains a REQUIRED-on-`callback_consent` property naming who its words
    ask about — e.g. `callbackAudience: 'district_admin'` (v2) | `'admin'` (v3) (`packages/domain/src/questionnaires/types.ts`; the validator
    requires it on that key and refuses it elsewhere). The assembler reads it from the REPLY's version (`questionnaire_version_id`,
    `claim_peer_mesh_replies.ts:40`) — ⛔ never a list of version ids — and Task 3.1 (a) uses it.
  - [x] 3c.4 RED BY DESIGN: ~60 test references to `PEER_MESH_QUESTIONNAIRE_V2` / `'peer_mesh.v2'` (`git grep -n "PEER_MESH_QUESTIONNAIRE_V2\|peer_mesh.v2" -- '*tests*'`).
    BEFORE the change, list every one that asserts the LIVE version or a new reply's version (exactly 60 references; those that assert the LIVE or a new reply's version:
    `questionnaires.test.ts:78` (the registry's exact ids), `:82` (`resolveLiveVersion(…)).toBe(V2)`), `:105-106`, `peer-mesh-reply.spec.ts:178`
    (*"the FIRST has_died save pins v2"*), `peer-request-member.spec.ts:149`); each is amended by NAMING v3 (6.26b RD19's shape) — ⛔ never
    loosened; a test that reads v2 as a historical version keeps v2. ⚠ TRAP: `:102-106`'s fixtures are `{ ...PEER_MESH_QUESTIONNAIRE_V2,
    versionId: 'peer_mesh.v3', … }` (`own` at `:102`) — once v2 is historical every spread inherits `status: 'historical'`, so `:104` and
    `:105` return `null` and `:106` stops throwing "more than one live" ⇒ rebuild them from V3 with a non-colliding id that still
    satisfies `versionId === <kind>.v<version>` (`validator.ts:121`) if the fixture is ever validated. `peer-mesh-reply.spec.ts:59/:111`
    (`SERVED = servedDefinition(V2)`) stays green only because v3 has the same keys ⇒ name V3.
  - [x] 3c.5 Sweep: `git grep -n "District Admin phone you\|ज़िला एडमिन इस बारे में आपको"` — after the change it still hits v2's locale
    keys (KEPT, historical) and RECORDS (never edited); any hit in code, tests or UX docs that describes the LIVE question is updated.
  - [x] 3c.6 Tests: a NEW reply pins `peer_mesh.v3` and the member questionnaire GET returns the new words (en + hi —
    `peer-request-member.spec.ts`'s shape); a reply STARTED on v2 keeps v2 and its old words; the console's question words
    (`enWords(q.copyKey, …)`, `peer-answers-assembler.ts:161`) follow each reply's own version; the validator accepts v3 and refuses an
    `approvedBy` id outside the list; microcopy scan clean.
- [x] **Task 3b — the per-answer flags (AC8; PM13's flags).**
  - [x] 3b.1 Contract: `PeerMeshAnswerView` (`verifier-console.ts:195-211`) gains REQUIRED `warningFlag: z.boolean().nullable()` with a
    doc-comment (*"`true` — this answer carries a current warning; `false` — checked, ⛔ none (and always for a question that can ⛔ never
    warn); `null` — could ⛔ not be checked just now (the warnings read failed, or the answer is newer than it)"*). Every contracts / admin /
    API fixture that builds the view gains the field (BF6 — parsed responses): `packages/contracts/tests/claims-verifier-console.test.ts:109`
    (a strict parse — RED without it), `apps/admin/tests/verifier-console.test.tsx:110-111` (two answers);
    `apps/api/tests/integration/claims/peer-answers-console.spec.ts:173-174` uses `toMatchObject` (safe), but `:119` calls
    `assemblePeerMesh` directly — where the stitch runs decides whether that leg sees the field (state it in the leg).
  - [x] 3b.2 Assembler: the internal answer view keeps `answerId` (an UNSTITCHED type — the 6.26b `UnstitchedGroundInspectionItem` pattern,
    `claims.verifier-console.handlers.ts:617-626`); `answerId` is ⛔ never on the wire.
  - [x] 3b.3 `stitchPeerAnswerFlags(section, read: { peerAnswerFlags: ReadonlyMap<string, boolean> | null })` — exported, pure, beside
    `stitchDeathFactFlags`: for each answer — question key ∉ `PEER_MESH_WARNING_QUESTION_KEYS` ⇒ `false`; `read.peerAnswerFlags === null`
    (failed read) ⇒ `null`; the id in the map ⇒ its value; ⛔ not in the map ⇒ `null` (BF9's two READ COMMITTED statements). Called by the
    console after the warnings read (`:386-392` neighbourhood — ⛔ no new read; `readApprovalWarningsSection` returns `peerAnswerFlags` like
    it returns `inspectionComparisons`) and by PM24's handler (Task 3.3).
  - [x] 3b.4 Admin: `PeerMeshView` renders, per answer, *"⚠ Says the member has not died"* (`has_died`, `true`), *"⚠ More than a day from
    the date on the accepted certificate"* (`death_date`, `true`), *"Warning could not be checked just now"* (`null`), nothing for `false`;
    words in `i18n-en.ts`'s `peerMesh` block (`:93-130`) — ⛔ no date in any (extend the `verifier-console.test.tsx:422-436` no-date leg to
    them); microcopy scan clean.
  - [x] 3b.5 Tests: the stitch as a pure table (all four branches × both questions × a non-warning question); console API leg — a
    `not_died` answer ⇒ `true`, `died` ⇒ `false`, the warnings read forced to fail (the 6.26b fault seam,
    `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts:54-55` ALREADY wraps both the single and the bulk reader
    — a file-local `vi.mock`, so the console leg lives in that spec) ⇒ `null`; admin render legs.
- [x] **Task 4 — the blind-first filter (AC7; PM25 (c)).**
  - [x] 4.1 Console: thread `{ peerHidden }` through the exported `assembleApprovalWarnings(ctx, claimCaseId, claimState, reads, opts)`
    (`claims.verifier-console.handlers.ts:527-534` — tests call it directly, `verifier-console.spec.ts:1188`, `:1268`; default `{ peerHidden:
    false }` — ⚠ AMENDED (review S13): REQUIRED, ⛔ default) into `readApprovalWarningsSection` — `peerHidden = peerMesh === undefined` (BF9: `assemblePeerMesh` returns `undefined` ONLY for
    `hidden`, built at `:347` before the warnings read at `:386`; ⛔ no new read). When true: `kinds`, `uncoveredSinceApproval`,
    `viewerCanRecordLateReason` and `lateKeysUncoveredForViewer` are computed from `claim.withoutPeerWarnings(w)` (BF10); ⭐ `reviseBlocked`
    is ⛔ NEVER computed from the filtered `w` (BF19 (b); the code's own rule, `:604-607`) — ⚠ AMENDED (review round 2 D2 A): when
    `peerHidden`, `reviseBlocked` is `null` (masked, ⛔ recomputed from the filtered `w`). ⭐ BD4: the section gains a REQUIRED
    `ownVisitPending: boolean` (= `peerHidden`; contract `verifier-console.ts` + `verifier-console-shape.spec.ts:544-546`'s exact key-set
    pin AMENDED by naming the key — ⛔ never loosened), on BOTH the available and the failed-read (`:594-612`) paths. When `true`: `viewerCanRecordLateReason` is forced `false` (the
    `LateWarningReasonPanel` mounts on it, `VerifierConsoleRoute.tsx:673`, and BD4 refuses the late reason); `VerificationDecisionStrip`
    disables Approve, and Revise of an APPROVAL only (`revisionOutcome === 'approved'`, the `:120` rule — a denial's revise is ⛔ never
    refused), with BD4's neutral words (⛔ no kind, ⛔ no count), and keeps Deny / Escalate enabled (the strip's outcomes are `approved |
    denied | escalated`). `peerAnswerFlags` stays OFF the section (that pin). ⚠ RECORDED (the V11 trade-off it follows): `assemblePeerMesh`
    also returns `undefined` when the HIDE CHECK FAILED ⇒ on that transient fault a non-hidden District Admin's strip shows the neutral
    block and omits a peer kind; the server (Task 4b's guard and the ONE rule) is the authority and the next read is right — ⛔ never an
    un-reasoned approval. The same trade-off on PM24's panel: a failed hide check makes `peerMesh` absent, so the disclosure vanishes for a
    non-hidden approver with ⛔ no "could not be shown" words — RECORDED, ⛔ not changed (the fail-closed rule wins).
  - [x] 4.2 Queue: `ListClaimsUnderCorrectionOptions` gains `hidePeerKindsForActor?: string`, threaded from `listClaimsUnderCorrection`
    (`:314`) into `qualifyingRows(db, pariwarId, candidates, onLateWarningsUnavailable)` (`:332-337`) and `readLateWarningArm(db, pariwarId,
    claimCaseIds)` (`:421`), which take ⛔ no options today. Inside `readLateWarningArm`'s SAVEPOINT (a failure takes the existing fault path:
    ⛔ no kind revealed, ⛔ nothing dropped), ONE statement returns the claim ids whose peer section is hidden from that actor, returned
    BESIDE the warnings map — built from the SAME predicate as `isPeerSectionHiddenFromActor`: refactor its raw-SQL `EXISTS … AND NOT
    EXISTS` body (`peer-mesh-reply.ts:622-634`) into an exported fragment `peerSectionHiddenFromActorSql(pariwarRef: SQL, claimRef: SQL,
    actorId: string)` used by BOTH (⛔ never a copy; ⛔ no import cycle — `peer-mesh-reply.ts` does ⛔ not reach `correction-queue-read.ts`).
    `qualifyingRows` applies `withoutPeerWarnings` to those claims' `w` before `uncoveredKeys` — so a row late ONLY by a peer key yields
    count 0 / awaiting `false` and is DROPPED for that actor (BF11's refinement holds; ⛔ never emitted with count 0). ⚠ RECORDED: on the
    FAULT path a candidate raised only by the peer arm is still kept as *"may wait"* (`null` count) — ⛔ no kind is named. The handler
    (`claims.nominee-name-check.handlers.ts:465`) passes `hidePeerKindsForActor: <session actor id>`.
  - [x] 4.3 The four later-approver surfaces ARE filtered (PM25 (c) verbatim: *"that actor's warnings summary"*; BF21 — a Pariwar Admin or
    the Super Admin can be a scheduled inspector): each host handler (`getPending` / `getEscalation` / `getClosureQueue` / `getPanel`, BF7)
    resolves the actor's hidden claim ids with the Task 4.2 fragment — ONE set-based statement per page, ⛔ never per card, INSIDE the
    host's existing warnings SAVEPOINT (a failure falls back to `UNAVAILABLE_APPROVAL_WARNINGS`: ⛔ no kind revealed) — and for those claims
    only: applies `withoutPeerWarnings` before `toApprovalWarningsSummary` (`later-approval-warnings.ts:121`); in `getPanel`
    (`claims.r9-voting.handlers.ts:329-341`, `:378`) computes `short` and `coversCurrentWarnings` from the FILTERED keys (display only —
    finalize's binding check `r9-voting-persist.ts:692-704` is unchanged); and sets a per-claim `ownVisitPending: true` on the host DTO, so
    the host's approve control shows BD4's neutral block (AC7). The other three hosts derive nothing else from `w` (cycle-freeze `:353-356`,
    closure `:502-505`, escalation `:188-190`). PM24's panel is hidden by the assembler itself.
  - [x] 4.4 Tests: domain unit — Task 1.5's allowlist scan; live — an inspector with a `scheduled` assignment: console strip `kinds` /
    counts / `viewerCanRecordLateReason` / `lateKeysUncoveredForViewer` carry ⛔ no peer trace and `ownVisitPending: true`, while another
    District Admin's read of the SAME claim shows them and `ownVisitPending: false`; `reviseBlocked` UNCHANGED by the filter (an approved
    claim with only a peer key ⇒ still `warning_approval_final`) ⚠ AMENDED (review round 2 D2 A): ⇒ `null` for the HIDDEN inspector,
    still `warning_approval_final` for the other District Admin; a `certificate_check`-only completion ⇒ still hidden; a completed FULL
    visit ⇒ shown; the queue row (late only by a peer key) absent for the inspector, present for another DA; EACH of the four hosts' summary
    for a Pariwar Admin (or the Super Admin, for the escalation) who is the scheduled inspector — filtered, `ownVisitPending: true` —
    another's not; the R9 panel's per-vote `covers_current_warnings` unfiltered-vs-filtered; admin legs (`apps/admin/tests/verifier-console.test.tsx`
    and one per host): Approve and Revise-of-approval disabled with the neutral words (⛔ no kind, ⛔ no count), Deny / Escalate enabled, the
    late-reason panel absent; the GATE still reads every key (another DA's approval over
    the key is refused without a reason).
- [x] **Task 4b — a hidden actor cannot approve (AC10; BD4, `-327` decision 2).**
  - [x] 4b.1 Domain: ONE guard `assertActorMayApprove(db, pariwarId, claimCaseId, actorId)` (e.g. in `peer-mesh-reply.ts` beside the
    predicate, or a new leaf `claim/approver-own-visit.ts`) that throws a typed `OwnGroundVisitPendingError` when
    `isPeerSectionHiddenFromActor(…)` is true. ⛔ Never a conjunct of `assertClaimApprovable`'s warning rule, the wait or the coverage; it
    reads ⛔ no neighbour answer.
  - [x] 4b.2 Call it FIRST — before `assertClaimApprovable` and before any warnings read (several writers run the gate first:
    `voteOnFrozenClaim` `:585`→`:606`, `decideEscalatedClosure` `:1347`/`:1359`→`:1368`, `approveNoCorrectionNeeded` `:1558`→`:1566`, and its
    wait's `LateWarningReasonRequiredError` carries `details.kinds`, `later-approval-warnings.ts:36-41`), on the APPROVE outcome only — in
    `finalizeR9Outcome` right after `computeR9Outcome` (`r9-voting-persist.ts:654`), inside `if (outcome === 'approved')`, before the gate
    (`:668`) — in each approving writer: `adjudicateClaim` and
    `reviseDecision` (`verifier-decision-persist.ts:344`, `:580`), `recordLateWarningReason` (`approval-warnings-persist.ts:76`),
    `voteOnFrozenClaim` and `resolveEscalation` (`state-trustee-decision-persist.ts:513`, `:1076`), `castR9Vote` (approve votes) and
    `finalizeR9Outcome` (`r9-voting-persist.ts:504`, `:611`), `decideEscalatedClosure` (`correction-closure.ts:1259`, approve) and
    `approveNoCorrectionNeeded` (`:1525`). ⛔ Never on a denial / refusal / return / escalation / R9 deny vote / a finalize that computes "denied" / an appeal reversal. This supersedes v3.0
    Trap 1's *"⛔ never edit … a writer"* IN PART, for this guard only (`-327`).
  - [x] 4b.3 API: map `OwnGroundVisitPendingError` to ONE 409 code `<prefix>.own_ground_visit_pending` with BD4's neutral words and ⛔ no
    `details` — in `translateLaterApprovalWarningError` (`later-approval-warnings.ts:41-60`, so every later-approver route shares it) AND in
    every route that maps `ApprovalWarningReasonRequiredError` itself (`git grep -n ApprovalWarningReasonRequiredError apps/api/src` — the
    verifier decision route, `claims.verification-decision.handlers.ts:341`, is the only other). The admin client words for the code in each host's error map (English, F22).
  - [x] 4b.4 Red-by-design sweep BEFORE the change: `git grep -n "inspectorActorId\|inspector_actor_id" -- '*tests*'` and list every spec
    whose APPROVING actor also holds a `scheduled` inspection on that claim; each goes red by design and is amended by NAMING the new
    refusal (6.26b RD19's shape) — ⛔ never by weakening the guard.
  - [x] 4b.5 Tests (AC10): for EACH approving act — the hidden actor refused with the neutral code, WITH and WITHOUT a peer key current,
    ⛔ no `details`, ⛔ no row or event written; their denial (and its revise) / return / escalation / R9 deny vote / a "denied"
    finalize succeeds; the refusal lifts on a completed FULL visit and on `superseded`; a `certificate_check` completion does ⛔ not lift it
    while another of their assignments stays `scheduled`; one admin leg per host renders the error code's neutral words. Red-check: remove the guard from ONE
    writer ⇒ that writer's leg goes red.
- [x] **Task 5 — gates and close (AC9).** `pnpm --filter @twt/contracts test`; the human-actor invariant; `access-wrapper-invariants`;
  forced pagination; microcopy; friction budget (admin-only ⇒ ⛔ not member-facing — confirm `MEMBER_FACING_PREFIXES` excludes `apps/admin/`);
  `grep -rn '\*\*/' ` over every edited doc-block ([[project_markdown_emphasis_closes_jsdoc]]); `pnpm ci:local` with `DATABASE_URL` on
  `:5433` ([[project_ci_local_double_run_pollution]]); a red that is a known flake per [[project_known_livedb_test_failures]] is re-run and
  RECORDED, ⛔ never hidden. Records: this file's Dev Agent Record, File List, Change Log; `sprint-status.yaml` row flip + ONE ledger
  entry ([[project_sprint_status_safe_prepend]]); the THREE Task 0.2 appended lines (`-326` Consequences 1–2, verbatim); the BF22 appended
  line on the erased-sentinel item (re-deferred, ⛔ never closed). ⛔ No `file:NNN` into `.decision-log.md` / `deferred-work.md` /
  `sprint-status.yaml` in any record you write (cite id + clause, item heading, row key).

### Review Findings

2026-10-13 — `bmad-code-review 6.27b`, full review of `560369a7..e0ef6bbd` (87 code/test files, +4,260 / −417 lines). Three independent layers completed: Blind Hunter, Edge Case Hunter and Acceptance Auditor. After deduplication: **0 decision-needed, 6 patch (2 HIGH, 4 MEDIUM), 0 defer, 1 dismissed**. These are engineering fixes within the recorded rules; no Panel question is raised. Findings remain open; application code has not been patched. Story/sprint status remains `review` pending the user's patch-handling choice.

- [x] [Review][Patch] **R1 — HIGH: serialize the R9 approve-vote guard with visit assignment** [packages/domain/src/claim/r9-voting-persist.ts:526] — Sources: edge + auditor. **AC10 / BD4; invariant family 2.** `castR9Vote` holds the R9 advisory lock only; `assertActorMayApprove` reads the assignment without taking the claim-row lock that `scheduleGroundInspection` and rescheduling use. A second connection can assign the voter a full visit and commit after that read but before the warnings check. The now-hidden voter then receives `ApprovalWarningReasonRequiredError` naming `peer_says_not_died`, rather than BD4's neutral refusal; supplying a reason can also pass the stale actor guard. **Reproduced live with two connections and the real scheduling/voting writers:** pause after the visibility SELECT, commit the assignment, resume the vote; the warning error names the peer kind and a subsequent visibility read confirms the voter is hidden. Preserve the established R9 → claim lock order and serialize approve votes with assignment writes before checking BD4. The existing best-effort warning-read exception does not cover this new actor/privacy guard.
- [x] [Review][Patch] **R2 — HIGH: forget the disclosure on unmount and prevent a cached second look** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:35] — Source: blind, verified by the primary reviewer. **Task 3.5's fresh audited read / PII-retention constraint; invariant family 6.** Only clicking Close calls `removeQueries`; navigating away with the panel open retains decrypted names, answers and mobile numbers in the shared QueryClient. On remount, opening the same claim renders that old transcript during the new request because cached data makes `isLoading` false. If the actor has since become an inspector or the claim has left an approving step, the old protected data is displayed before the hidden/404 response. **Reproduced with the real component and hooks:** unmount retains the full response; reopen with a deferred hidden response displays the previous name and mobile. Clear/cancel on unmount and scope changes, and render only the response of the current explicit opening.
- [x] [Review][Patch] **R3 — MEDIUM: hide the disclosure before its first fetch for a known pending inspector** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:39] — Sources: blind + edge. **PM25(c) / Task 3.5's no-title/no-hint constraint; invariant family 6.** The four hosts already receive `approval_warnings.own_visit_pending`, but mount the panel without passing that information. Until the user opens it and the server returns `{}`, a hidden inspector sees “Neighbours' answers” and its loading hint. Use the host's actor-visibility state to suppress both the toggle and the fetch while hidden; preserve on-demand fetching for eligible readers.
- [x] [Review][Patch] **R4 — MEDIUM: restore access after a hidden reader finishes or transfers the visit** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:39] — Source: blind, verified by the primary reviewer. **AC6 / AC7's visibility-after-completion behavior.** A hidden response makes the component return `null` while retaining `open=true` and the same enabled query. There is no toggle to reopen, no peer-query invalidation from a host refresh, and focus/reconnect refetches are deliberately disabled. A completed/reassigned visit therefore leaves the disclosure absent on a refreshed host until the component remounts. **Reproduced with the real component and hooks:** return `{}`, update the server response to present and rerender the parent; the toggle remains absent and no second request occurs. Respond to the host's visibility transition by resetting the hidden result/open state so the newly eligible reader can explicitly open it; do not introduce background audited reads.
- [x] [Review][Patch] **R5 — MEDIUM: use neutral mobile wording when a Super Admin's number cannot be shown** [apps/admin/src/modules/claim-verification/PeerMeshView.tsx:79] — Sources: blind + auditor. **AC11's prohibition on “May be phoned” beside a “No.”** The neutral “Mobile” label is selected only for a successfully shown number with `callbackBasis='super_admin'`. A texted neighbour's No/unanswered response permits the Super Admin's read, but a failed decrypt, invalid normalization or missing mobile produces `callbackMobile.status='unavailable'` and `callbackBasis=null`. The shared view then displays “May be phoned on: Could not be shown just now,” implying consent beside No on both surfaces. **Reproduced in the real shared view.** Use neutral “Mobile” wording for unavailable numbers; retain the wire contract's null basis for numbers that were not shown.
- [x] [Review][Patch] **R6 — MEDIUM: announce the disclosure's asynchronous result states** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:59] — Source: auditor. **Invariant family 13(d), REAL GAP.** Loading, 404 (“Nothing to show at this step”), failed-request and non-present responses are inserted into ordinary paragraphs/divs without a live region or focus management. `aria-expanded` announces opening, not the later result while focus stays on the button. Provide persistent announcement semantics for these AC-ratified states. Existing tests assert visible text only.

**Dismissed (1):** the Blind Hunter's proposal to filter/mask `reviseBlocked` was rejected because BF19(b), AC7 and Task 4.1/4.4 expressly retain its unfiltered semantics, with the UI's neutral own-visit block taking precedence. This pass does not reopen that recorded choice.

**Verification:** 416 focused existing tests passed: domain unit/fence/questionnaire 107; contracts 68; admin 152; live domain readers/queue 19; API approver/guard/read/stitch 70. Four additional isolated reproduction probes passed by asserting the current defects (three admin probes and one two-connection R9 probe); these are evidence of defects, not regression coverage closing them. The probes/configs and logs are under `/private/tmp/twt-6-27b-{panel,r9}-review.*`; no temporary tests were added to the repository. The focused live tests used the local `:5433` test database after localhost sandbox permission. This review did not rerun the full `ci:local`; the development record above retains its shared-database failures and scratch-database evidence.

**Static checks:** `pnpm claim-adjudication-human-actor:check` and `pnpm microcopy:check` passed (tsx's local IPC socket required sandbox permission). `git diff --check` passed for the review record.

**Touched invariant families:** 1 covered by existing AC10 approving/non-approving writer tests; 2 REAL GAP R1; 3 covered by the role/step and cross-Pariwar read tests plus composed admin-session/permission hooks; 6 REAL GAP R2/R3/R5, otherwise covered by version-aware consent tests and explicit wire mapping; 7 covered by committed queue legs (a)–(e′), exact counts and host filtering tests; 8 covered by once-per-read/show audit tests and existing mutation/event transactions; 9 covered by construction (no new undocumented bypass; accepted coarse step gating recorded); 10 covered by explicit index-purpose correction and erased-answer re-deferral (production erasure reachability remains unproven, not claimed covered); 11 covered by the story's P1–P3 policy meanings and warning-only/actor-guard construction; 12 covered by scoped claim resolution and existing resource/state checks; 13 REAL GAP R6. Untouched families omitted.

#### Round 2 — 2026-10-13 (`bmad-code-review 6.27b`, option 3: the R1–R6 fix diff, then the whole story again)

Scope: (1) the UNCOMMITTED fix diff over `e0ef6bbd` (12 code/test files, +368 / −52); (2) `560369a7` → working tree, split server (packages/domain, apps/api, packages/contracts, packages/i18n, scripts — 5,502 diff lines) and admin (apps/admin — 1,569 diff lines). Nine parallel read-only layers (Blind Hunter, Edge Case Hunter, Acceptance Auditor × fix diff / server / admin). After dedupe: **2 decision-needed (resolved → S18, S19), 19 patch (1 HIGH, 6 MEDIUM, 12 LOW), 1 defer, 22 dismissed.**

**Status of R1–R6 (above):** all six have fixes IN THE WORKING TREE, ⛔ uncommitted — the "Findings remain open; application code has not been patched" line above is stale as of this round and is kept unedited as the round-1 record. Round 2 verdicts: R2, R3, R5, R6 CLOSED (each with a test that goes red on revert); R4 CLOSED for the host-observed transition only (S3); R1's BEHAVIOUR is CLOSED — run live on `:5433`, both new legs passed every assertion up to the row-count query (the vote waited on the scheduling connection, then `OwnGroundVisitPendingError` with ⛔ `kinds`) — but its test is RED (S1). The other eight BD4 writers already lock the claim row before the guard (three layers checked each call site); the lock order has ⛔ cycle.

**Panel gate (§0):** ⛔ no Panel question. -310 CF2 reads verbatim *"the inspector ⛔ nothing before completing their own record"* — both leak-shaped items (D1, D2) are already answered by that ratified sentence (the code WIDENS it); what is left is the author's remedy/scope choice.

**Decisions resolved 2026-10-13 (BigDev): D1 → A, D2 → A** — both are author choices inside -310 CF2's ratified text (⛔ Panel); AC7 / Task 4.1 / 4.4 / BF10 carry dated AMENDED annotations (the original sentences kept). They become patches S18 and S19. ⚠ **2026-10-14: D1 re-decided → B (BigDev)** after the reviewer found, while applying S18, that A leaks through the missing note itself (an R9 vote's note is always present per AC3) — the reviewer's own recommendation of A was wrong; AC7's D1 paragraph carries the SUPERSEDED line.

- [x] [Review][Decision] **D1 — RESOLVED → A (S18) — MEDIUM: a warning NOTE written over a neighbour kind is shown decrypted to an actor the neighbours' section is hidden from** — Source: server edge. The ONE rule makes the approver's rationale the required note covering `peer_says_not_died` / `peer_death_date_differs`, so it paraphrases the neighbour's answer. `kinds`, counts and the section are filtered for a hidden reader, but the decrypted rationale is not: cycle-freeze `verifier_rationale` (`claims.cycle-freeze.handlers.ts` `mapCase`), each R9 vote's `rationale` (`claims.r9-voting.handlers.ts`), and the console's prior comments (`assemblePriorComments`). Reachable: any actor can be a scheduled inspector (BF21). Introduced by this story (PM9 is what makes a neighbour kind demand a note). Options: (A) for a hidden reader, withhold only notes whose approval record covers a peer key (precise; one join to `claim_warning_approvals.keys`); (B) withhold every prior approval note from a hidden reader (simpler; also hides non-neighbour reasoning); (C) defer to a new row with the widening recorded. Recommended A.
- [x] [Review][Decision] **D2 — RESOLVED → A (S19) — LOW: `reviseBlocked` tells a hidden reader, on the wire, that a hidden key exists** — Sources: server blind + server auditor (round 1 dismissed it on UI grounds; the wire angle was not addressed). Approved claim, only a neighbour key, no record ⇒ the hidden reader's console JSON carries `kinds: []`, `uncoveredSinceApproval: 0` and `reviseBlocked: 'warning_approval_final'`. BF19 (b)'s reason (never offer a revise the server refuses) does ⛔ not apply to a HIDDEN reader: BD4 already refuses their revise-of-approval and the UI shows the neutral block. Options: (A) mask `reviseBlocked` to `null` when `ownVisitPending` (amend AC7 / Task 4.1's sentence and the console test that pins the unfiltered value); (B) keep it and record the one-bit widening as accepted. Recommended A. Re-opens a recorded story choice, so it is yours, ⛔ the reviewer's.
- [x] [Review][Patch] **S1 — HIGH: the R1 two-connection spec queries a table that does not exist** [packages/domain/tests/integration/claim/r9-voting-concurrency.spec.ts:342] — `claim_warning_approval_records` → the table is `claim_warning_approvals`. Both legs fail live (`relation … does not exist`); the regression test for R1 is red.
- [x] [Review][Patch] **S2 — MEDIUM: an unfiltered `qc.invalidateQueries()` re-reads an open neighbours' panel with ⛔ click** [apps/admin/src/modules/cycle-freeze/FinallyApprovedElsewhereBanner.tsx:36] — Sources: fix edge + admin edge + fix blind. Closing a paid-death claim (any card, all four hosts) refetches every ACTIVE query, including an open per-opening peer-answers read ⇒ a second `peer_answers_read` + `peer_callback_mobile_shown` lines for a read nobody made (Trap 12 / BF7; family 8). Same for an open `NomineeNameCheckDisclosure`. Scope the invalidate with a predicate that skips `claim-peer-answers` (and the name-check key).
- [x] [Review][Patch] **S3 — MEDIUM: the panel's reset keys on the summary's object identity** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:51] — Sources: all three fix layers + admin edge + admin auditor. (a) TanStack structural sharing keeps a deep-equal refetch's reference, so the "recovers … even if it missed the intervening assignment" path never fires in production; its test passes only through `{ ...VISIBLE }` and the comment overclaims. (b) Any summary change (a kind appears, a vote changes `waiting_for_district_admin`) closes an OPEN panel silently and re-opening costs another audited read. Reset on the `available` / `own_visit_pending` VALUES; drop or reword the overclaiming test + comment; record the residual (a missed assignment recovers on remount) as fail-closed.
- [x] [Review][Patch] **S4 — MEDIUM: a failed host warnings read removes the panel for every approver** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:38] — Sources: fix auditor + admin auditor + fix blind. `!approvalWarnings.available` returns null — Task 3.5 mounts the panel *"OUTSIDE every approve-only or warnings-only branch"* and the trade-off is unrecorded; PM24's route does its own fail-closed hide, so the client gate adds ⛔ privacy. Gate on `own_visit_pending === true` (keep `null` — that is exactly a `closure_request`).
- [x] [Review][Patch] **S5 — MEDIUM: AC10's never-refused list and "nothing written" are only partly tested** [apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts] — Sources: server auditor + server blind. Missing never-refused legs: revise of a DENIAL, a refusal at a later step (final vote `denied`, G1 refuse/close), a return. "Nothing written" is uneven (escalation resolution, D27, R9 approve/finalize unchecked at HTTP level; `events_log` never checked). Also: `toEqual(withKey ? [] : [])` is a tautology; "the GATE still reads every key" never uses the hidden actor.
- [x] [Review][Patch] **S6 — MEDIUM: Task 4.4 / 4b.5's per-host admin legs are absent** [apps/admin/tests/own-visit-pending.test.tsx] — Source: admin auditor. ⛔ host (`PendingCaseCard`, `R9CasePanel`, `EscalationDetail`, `NoCorrectionStrip`) is rendered with `own_visit_pending: true`; the console leg passes `canApprove={false}` itself. Red-check that stays green: delete `|| warnings.own_visit_pending` from R9's `approveVoteUnavailable` or the route's `canApprove` conjunct. The two closure "per host" 409 legs call `laterApprovalWarningErrorMessage`, but the hosts render through `closureErrorText`.
- [x] [Review][Patch] **S7 — LOW: `castR9Vote` keeps the session it read BEFORE waiting on the claim lock** [packages/domain/src/claim/r9-voting-persist.ts:526] — Source: server edge. A self-mode `closeClaimIfDeathPaid` holds the row WITHOUT the R9 key and supersedes the live session; the waiting approve vote then writes against the stale session. Pre-existing race, made certain by R1's wait. Re-read the live session (and its outcome) after `lockClaim`.
- [x] [Review][Patch] **S8 — LOW: a number-shown audit line can precede a mapping failure** [apps/api/src/modules/claims/claims.peer-answers.handlers.ts; claims.verifier-console.handlers.ts] — Source: server auditor. `onCallbackMobileShown` fires inside `assemblePeerSection`; the wire mapping and its `catch → unavailable` run after ⇒ AC6's "⛔ no such line when the section fails" depends on the mapping never throwing. Emit the `shown` lines only when the final section is `present`.
- [x] [Review][Patch] **S9 — LOW: the call-back label falls back to the CONSENT words; the contract does ⛔ pair basis with status** [apps/admin/src/modules/claim-verification/PeerMeshView.tsx:79; packages/contracts/src/claims/verifier-console.ts `PeerMeshPingView`] — Sources: admin blind + admin edge + server blind. `shown` + `null` basis is unreachable today (the producer sets the basis), but the UI fails OPEN onto "May be phoned on". Key the consent label on `callbackBasis === 'consented'`; add a superRefine (`shown` ⇔ non-null basis).
- [x] [Review][Patch] **S10 — LOW: "Nothing to show at this step" is chosen on HTTP 404 alone** [apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx:111] — Source: admin edge. A proxy / version-skew 404 reads as the settled answer. Key on the route's error code.
- [x] [Review][Patch] **S11 — LOW (family 13): focus, paused state and a pre-filled status region** [NeighboursAnswersPanel.tsx; R9CasePanel.tsx] — Sources: fix edge/blind, admin auditor/edge. (a) A server-hidden result or a host flip removes the FOCUSED toggle ⇒ focus falls to `<body>` (PM25 (c) forbids words, ⛔ a neutral focus target); (b) an offline (`paused`) read clears "Loading…" and renders a blank body; (c) R9's approve-vote own-visit block mounts already holding its text (⛔ announced) while the Approve radio stays enabled with ⛔ `aria-describedby`.
- [x] [Review][Patch] **S12 — LOW: an empty spacing wrapper for a hidden R9 voter who picks Deny** [apps/admin/src/modules/r9-voting/R9CasePanel.tsx:475] — Sources: admin blind + admin edge. Guard `own_visit_pending && voteChoice === 'approve'`.
- [x] [Review][Patch] **S13 — LOW: `assembleApprovalWarnings` defaults to NOT hidden** [apps/api/src/modules/claims/claims.verifier-console.handlers.ts:549] — Source: server edge. The one fail-open default on the hide path (`callbackViewer` / `toApprovalWarningsSummary`'s opts are required). Make `peerHidden` required.
- [x] [Review][Patch] **S14 — LOW: BD4 / PM25 (c) match the inspector id as exact text** [packages/domain/src/claim/approver-own-visit.ts:32] — Source: server edge. `inspectorActorId` is a free `z.string().min(1)` stored as supplied; a case/whitespace variant never matches ⇒ the assigned person is ⛔ hidden and CAN approve (fails OPEN). Normalise on write (route) or compare normalised.
- [x] [Review][Patch] **S15 — LOW: PM24's audit can name the wrong step** [apps/api/src/modules/claims/claims.peer-answers.handlers.ts:83] — Source: server edge. In `verifier_approved` / `state_trustee_freeze` with a LIVE R9 routing, arm 1 (final vote) wins although the approving step is R9 ⇒ `step: 'final_vote'` and the `cycle.freeze` key. Arm 1 should exclude a live routing.
- [x] [Review][Patch] **S16 — LOW: a test that cannot fail; a dev-only double read undocumented** [apps/admin/tests/neighbours-answers-panel.test.tsx:208; apps/admin/src/api/hooks.ts] — Sources: fix blind/edge/auditor. "an opening cannot reuse another opening's cached transcript" stays green with R2 reverted (no `useId` equals `'another-opening'`). Under `<StrictMode>` (`main.tsx`) each opening makes TWO audited reads in development (the consumed `signal` + simulated unmount) — production unaffected; say so in the hook's doc.
- [x] [Review][Patch] **S17 — LOW (family 10): the record trails the code** — Sources: fix auditor + admin auditor + server auditor. Task 3.5's hook signature (`enabled = true`), "removes the query on CLOSE", Traps 11–12 and the Completion Notes describe the pre-R2 build; `r9-voting-persist.ts`'s CONCURRENCY header and `castR9Vote`'s doc-block omit the approve vote's claim lock; the new `approvalWarnings` prop and `ready` key are unrecorded; AC9's `pnpm ci:local` (with `:5433`) is owed again over the R1–R6 + round-2 patches.
- [x] [Review][Patch] **S18 — MEDIUM (from D1 B — re-decided 2026-10-14; the A text below is the original action item): withhold EVERY prior approval note from a hidden reader** (was: withhold a neighbour-covering approval note from a hidden reader) [apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts `mapCase`; claims.r9-voting.handlers.ts; claims.verifier-console.handlers.ts `assemblePriorComments`] — per AC7's D1 amendment; tests: a hidden reader gets ⛔ note on each of the three surfaces when the record covers a peer key, gets it when it covers only other kinds, and a non-hidden reader gets every note.
- [x] [Review][Patch] **S19 — LOW (from D2 A): mask `reviseBlocked` to `null` for a hidden reader** [apps/api/src/modules/claims/claims.verifier-console.handlers.ts `readApprovalWarningsSection`] — per AC7 / Task 4.1's D2 amendment; amend the console test that pins `warning_approval_final` for the hidden inspector (another District Admin still sees it).
- [x] [Review][Defer] **The correction queue's fifth arm catches only answers saved AFTER the approval, ⛔ a certificate re-review that moves the accepted date** [packages/domain/src/claim/correction-queue-read.ts] — deferred, reachability unproven: a late `peer_death_date_differs` key can also appear when the accepted certificate date moves with ⛔ answer saved; test (d) lists it only through arm (1)'s re-determination. Real only if a certificate re-review can be ACCEPTED without a fresh determination.

**Dismissed (22):** lock-order inversion in `castR9Vote` (the R9 key is taken first; finalize serializes on it); `useId` under SSR (client-only SPA); the R1 test proving "some" lock (it is red on revert either way); 1,500 polite live regions (empty regions announce nothing); the client not re-filtering kinds (the server filters; defence-in-depth only); R9 / cycle-freeze offering the read to a non-panel viewer (6.27a PM24's accepted coarse step gating); the hidden actor's revise-of-approval block (AC7 as written); a console comment's "no behaviour change"; copy nits; fixture spacing; constant-only assertions; "⛔ ever on render" doc lines (the ⛔ glyph convention); `not_available_yet` (⛔ a `PeerMeshSection` status); the eight other writers' locks (all lock before the guard); an approval made before the actor became hidden STANDS (recorded, Policy meaning); the Super Admin's number on "No" (-328 / -329 decision 4, ratified); a Pariwar Admin's read at R9 (CF2 by state, accepted in 6.27a); a failed hide check showing the neutral block (V11's accepted fail-closed trade-off); `ownVisitPending` shape asymmetry (fail-closed by design); names decrypted with a count-only audit (the spec's audit shape); `hidePeerKindsForActor` opt-in (one consumer — [[feedback_no_premature_package]] posture); `warningFlag: false` for a death date with ⛔ accepted certificate to compare against (⛔ warning key CAN exist, so "checked, none" is the warnings system's own answer — the contract's `null` is for a FAILED or STALE check).

**Verification this round:** live `:5433`: `r9-voting-concurrency.spec.ts` — 4 passed, 2 failed (S1; every assertion before the row-count query passed). Layers ran: admin 143 + 192 + 141 + 21 tests across overlapping files (all green); admin `tsc` / `eslint` (touched files) clean; domain `tsc` clean; `pnpm microcopy:check` passed; `apps/api` `peer-answers-stitch.test.ts` 8/8. ⛔ `ci:local` not run (S17).

**Touched invariant families (round 2):** 1 covered by construction (nine writers guard the approve branch under the claim lock) — test gap S5; 2 covered by test once S1 is fixed (R1 legs), residual S7; 3 covered by test (403 / cross-Pariwar 404 / `COVERAGE_SET`), per-host UI legs missing S6; 6 REAL GAP D1, D2, S2; 8 REAL GAP S2, S8; 9 minor S13; 10 REAL GAP S17; 11 covered (P1–P3), its strength rests on S14; 12 covered (scoped claim id) — the inspector id is newly load-bearing (S14); 13 REAL GAP S11. Untouched families omitted.

#### Round 2 — patches applied, then their diff reviewed (2026-10-14)

**Applied:** S1–S19 (S18 as D1 **B**), uncommitted on `story/6-27b`, by two scoped agents (server: domain/api/contracts; admin: `apps/admin`). The ticks on R1–R6 and S1–S19 above mean APPLIED and verified as below; S11 and S17 are PARTIAL (V3, V5). **The patch diff was reviewed adversarially before commit** ([[feedback_review_the_fix_diff_before_commit]]): `round2.diff` = working tree vs (HEAD `e0ef6bbd` + the round-1 fixes), 28 files, +1,092 / −142; Blind Hunter + Edge Case Hunter + Acceptance Auditor. Every new test was traced or run red-on-revert (admin 24 reverts all red; server S1/S7/S8/S14/S15/S18/S19 red on revert). ⛔ no HIGH; the S18 hidden view is IDENTICAL with or without a neighbour's answer on all five surfaces (withheld before any decrypt; no sentinel, count or order difference); no missed approval-note surface (every decrypt site in `apps/api/src` checked).

**Decision resolved 2026-10-14 (BigDev): V1 → A** — AC7's D1 paragraph carries an EXTENDED line; V2–V5 to be applied.

- [x] [Review][Decision] **V1 — RESOLVED → A (V6) — MEDIUM: a NON-approval note can still carry a neighbour's answer to a hidden reader** — Source: patch auditor. D1 B withholds approval notes only. A hidden reader still sees, decrypted: escalation and denial notes (console prior comments; the cycle-freeze `escalated` bucket), R9 DENY-vote notes, and the Pariwar Admin's return note (console, correction queue). Because a neighbour's answer never refuses the claim (P1), a District Admin who wants to act on a contradicting neighbour is pushed to ESCALATE AND SAY WHY ⇒ an escalation note is a realistic channel for the answer's content. -310 CF2 verbatim: *"the inspector ⛔ nothing before completing their own record"* — the build WIDENS it for these notes; the ratified sentence answers who may see, so the remedy is the author's (⛔ Panel). Options: (A) withhold EVERY prior staff note on the claim (approval, denial, escalation, deny vote, return) from a hidden reader — uniform, so ⛔ absence signal; (B) record the widening as accepted; (C) defer to a row.
- [x] [Review][Patch] **V2 — LOW: "is the assigned inspector" has two meanings after S14** [packages/domain/src/claim/approver-own-visit.ts:35; ground-inspection-persist.ts:304, :438; claims.ground-inspection.handlers.ts:208] — Sources: patch edge + auditor + blind. The hide/BD4 compare `lower(btrim(…))`, but `authorizeInspector` and `resolveInspectorOverride` compare exact text ⇒ a variant-stored inspector is hidden and refused yet cannot complete their own visit without a supervisor override (fails closed, traps the person). `btrim` also trims spaces only. Normalise ON WRITE (route: trim; one shared normaliser) and compare the same way everywhere.
- [x] [Review][Patch] **V3 — LOW (family 13(d)): S11 (c) partial — the R9 own-visit region is filled at FIRST mount** [apps/admin/src/modules/r9-voting/R9CasePanel.tsx:316] — Sources: patch edge + auditor + blind. Approve is the default choice ⇒ the `role="status"` region and its words appear in one commit (⛔ announced) on first load. Fill it after mount.
- [x] [Review][Patch] **V4 — LOW: S18 / S19's fail-closed branches are untested** [claims.cycle-freeze.handlers.ts:855; claims.r9-voting.handlers.ts:967, :1021; claims.verifier-console.handlers.ts:1218] — Sources: patch edge + auditor. Deleting any `=== null ||` / `!== false` fail-closed conjunct stays green ⇒ a note would be decrypted for a hidden reader whenever the own-visit read throws. Add fault-seam legs (and the hidden reader's failed-read `reviseBlocked: null`).
**RECORDED — the implementers' choices in round 2 (V5; each acceptable within the spec, listed so ⛔ one is silent):**
1. A FAILED hide read withholds notes for EVERY reader on that surface (all cards, all votes, all precedents, the whole queue / detail) — the V11 fail-closed rule extended; AC7's "every other reader sees every note" holds only on the success path. Each fault branch is tested (V4).
2. ONE shared helper `apps/api/src/modules/claims/hidden-reader-notes.ts` (`readClaimsHiddenFromReader` → `null` on failure; `notesWithheldOn`). A withheld note is ⛔ decrypted: `null` where the field is nullable, `''` where it is not (R9 vote rationales — the contract's "always present per AC3" is amended in its doc comment; the closure queue `note`, a direction's `text`, the name-check return note). A hidden reader loses their OWN earlier notes too (uniform). The `queue_note_read` / `rationale_read` audit lines are skipped for a withheld note (⛔ read happened).
3. V6's reach beyond the four named kinds: the correction queue `return_note`, the closure queue `note`, the escalation detail (request / decision / review / mark notes, direction text and response), the `-239` refusals list rationale and the appeal panel votes — every route a hidden reader reaches that decrypts a staff note about that claim. The appeal panel change is covered by construction only (⛔ stage-2 fixture in this pass).
4. LEFT VISIBLE on purpose (evidence / working records, ⛔ decision notes): ground-inspection records (written by the inspector while hidden — blind by construction); death-certificate review, nominee determination and nominee correction notes (documents the hidden District Admin may need for those steps — a possible but less natural channel, ⛔ widened silently); family contact / address data; a direction in the directee's OWN inbox and its echo (the mechanism needs it); report / export artifacts.
5. `closureErrorText` maps `closure.own_ground_visit_pending` to the client's neutral words (Task 4b.3 — round 1 had missed the closure hosts).
6. R9: the own-visit words live in a persistent `role="status"` region (`OwnVisitStatus`, mounted empty, filled after mount — V3), never for an Approve the elsewhere banner has disabled; `showPicker` is off for a hidden voter; S12's wrapper condition is `kinds.length > 0 || !available`.
7. S3's residual: a server-hidden result recovers on remount or a host-observed hidden→visible flip (fail-closed), ⛔ on a deep-equal refetch.
8. The S9 `superRefine` turns a mis-paired ping (`shown` ⇔ basis) into a whole-response parse failure, ⛔ a per-ping fallback — the producer never pairs them wrongly.
9. S15: a reader holding `cycle.freeze` but ⛔ `claim.r9_vote` gets 404 on a routed votable claim (every v1 Pariwar Admin holds both).
10. On a warnings-read FAULT in cycle-freeze / R9 the unavailable summary carries `own_visit_pending: false` (its superRefine forbids the flag on an unavailable block) ⇒ a hidden reader may see the toggle and spend one audited read that returns hidden — ⛔ answer leaks.
11. V2: ONE normaliser (`normalizeActorId` — ASCII-whitespace trim + lower-case; `normalizedActorIdSql`) applied ON WRITE (schedule / reschedule; the route's `z.string().trim()`) and in every comparison (hide/BD4 SQL, `authorizeInspector`, the replay check, `resolveInspectorOverride`). The route's audit line logs the trimmed body value, ⛔ the lower-cased stored one.
12. Dev only: under `<StrictMode>` one opening of the neighbours' panel issues two audited reads (documented on the hook).

**⚠ CORRECTIONS to the RECORDED list above (2026-10-14, Y7 — the items above are kept as written):**
- **Item 1** — superseded in part: the appeal panel, the direction inbox / echo and the X6 kinds gained fault legs in later passes (X3, Y6); the claim "each fault branch is tested" holds from this round on.
- **Item 2** — superseded: a withheld note is ⛔ longer `null` / `''` / a readable `''`. It is the explicit `{ state: 'withheld', reason: 'own_visit' | 'check_failed' }` variant on the note unions (`StaffNoteDto`, `ReadableNote`, `ReadableErasableNote`) or a REQUIRED `…_withheld` / `…Withheld` sibling on a plain-string field (text `''` / `null` when set; a contract `superRefine` ties the two — Y5), rendered by ONE admin `<WithheldNote>` with neutral words: `own_visit` ⇒ *"Not shown while a ground visit on this claim is assigned to you."* (*"…on that claim…"* on cross-claim lists — Y4); `check_failed` ⇒ the console's *"Could not be shown just now"*. For a hidden reader EVERY entry on a surface carries it, note or not (Y3 — presence is ⛔ a signal).
- **Item 4** — superseded by X1 A / Y1 A / Y2: the death-certificate review, nominee determination and correction notes are withheld from a hidden reader unless they wrote them; visit notes and photo captions carry their author (Y8) and show only to it; the scheduler's briefing and a Super Admin's direction stay withheld from a hidden addressee (Y2 A; B is with the Panel). Still visible: operational fields (location, family contact, dates, verdicts, outcomes), a family's `member_app` raise note (⛔ staff), report / export artifacts.
- **Added:** (13) the console takes the hide cause from the peer section (`PeerSection.hidden.cause`) — ⛔ new read; `VERIFIER_CONSOLE_MAX_READS` stays 27. (14) Each new hide read is ONE statement under its own SAVEPOINT, run only when a note-bearing row exists. (15) The escalation detail's hide read runs FIRST; its failure ⇒ warnings unavailable and every note `check_failed`. (16) A NULL author ⇒ withheld. (17) The revise-of-denial form never pre-fills from a withheld note (an empty rationale is omitted and the domain carries the prior one forward). (18) The escalation detail withholds even the reader's own notes, while the inbox / X6 kinds exempt the author — kept, recorded. (19) **`name_difference_note` is OUT of X6:** its staff author is a helpline operator, who under -310 CF2 sees only the caller's own answers, so it cannot carry another neighbour's answer. (20) V2's replay now matches a case / space variant instead of 409; zod `.trim()` strips Unicode whitespace, the domain / SQL normaliser ASCII only (negligible for UUIDs).

- [x] [Review][Patch] **V5 — LOW (family 10): S17 remainder — record the implementers' choices** — Source: patch auditor. BF9 still says `VERIFIER_CONSOLE_MAX_READS = 26` / "⛔ no new console read" (now 27: one counted read for the precedents' hide); Task 4.1 still says `peerHidden` defaults `false` (S13 made it required); and RECORDED lines are owed for: (1) a FAILED own-visit read withholds notes for EVERY reader on that surface (all cards / approve votes / approved precedents; console prior comments follow V11's fail-closed hide) — AC7 B's "every other reader sees every note" is untrue on the fault path; (2) `verifierOutcome` added to `CycleFreezePendingCase`; (3) `closureErrorText` maps `closure.own_ground_visit_pending` to the client's words (Task 4b.3); (4) R9's own-visit words in a persistent status region, `showPicker` off for a hidden voter; (5) S12's stricter wrapper condition; (6) a withheld R9 note is `''` and a hidden reader loses their OWN earlier notes too; (7) S3's residual (a server-hidden result recovers on remount or a host-observed hidden→visible flip); (8) the S9 `superRefine` turns a mis-paired ping into a whole-response failure, ⛔ a per-ping fallback; (9) S15 — a `cycle.freeze`-only reader of a routed votable claim now gets 404 (every v1 Pariwar Admin holds both keys); (10) on a warnings-read FAULT in cycle-freeze / R9 the unavailable summary drops a KNOWN `own_visit_pending` (its superRefine forbids the flag on an unavailable block) ⇒ the toggle shows and one click spends an audited read that returns hidden — ⛔ answer leaks.
- [x] [Review][Patch] **V6 — MEDIUM (from V1 A): withhold EVERY prior staff note on the claim from a hidden reader** [cycle-freeze card; R9 panel + votes-by-trustee; console prior comments + precedents; correction queue / closure / escalation hosts wherever a note is decrypted for them] — per AC7's EXTENDED line; tests per surface: a hidden reader gets ⛔ approval, denial, escalation, deny-vote or return note; a non-hidden reader gets every note.
- [x] [Review][Defer] **A DENY vote can still be written into a session being superseded** [packages/domain/src/claim/r9-voting-persist.ts:521] — deferred, pre-existing: S7's claim lock + session re-read cover APPROVE votes only (by design — BD4 is approve-only); a self-mode `closeClaimIfDeathPaid` that supersedes the session without the R9 key does ⛔ block a concurrent deny insert ⇒ a live deny vote under a superseded session (shown live in votes-by-trustee). The S7 comment's "never writes against a superseded session" holds for approve votes only.

**Dismissed (7):** the console's prior-comment hide keyed on `peerMesh === undefined` (BF9 — `assemblePeerMesh` returns `undefined` ONLY for hidden, incl. a failed hide check; the same flag as `ownVisitPending`); the S2 predicate being opt-in (⛔ other broad invalidation exists in `apps/admin/src`); positive `=== 'approved'` polarity (the outcome and the ciphertext come from the same live decision row — ⛔ NULL outcome with a note); `isPending` forever on a disabled query (the query is ⛔ ever disabled — mounted only when open); R9 own-visit words shown twice (`showPicker` off for a hidden voter — ⛔ duplicate); `signals_summary` (built from intake channels + claim state only, `cycle-freeze-read.ts:89`); the R1 spec "never ran green" (it now runs green live, S1).

**Verification:** `pnpm ci:local` (`:5433`): every gate ✓ except `test (unit)` — ONE failure, `packages/domain/tests/db.test.ts` "builds a pool with defaults" timed out at 5 s under full-suite load (3/3 green run alone) — and `integration-tests` — the 7 known `reconciliation/review-queue-read.spec.ts` failures (the shared-`PARIWAR_A` residual already in this story's Debug Log; domain otherwise 355/356 files, 5,081 tests green). That job stopped at domain, so `apps/api` integration was run on its own: **107/107 files, 1,282/1,282 tests green**. Admin 1,100/1,100, contracts 1,349/1,349, mobile 811/811 within `ci:local`. Per-agent focused runs: domain 180/180, api live 194/194 after D1 B.

**Touched invariant families (patch diff):** 2 covered by test (S1, S7; deny residual deferred); 3 covered by test (S6 legs, S15); 6 covered by construction + test for D1 B / D2 A — REAL GAP V1 (non-approval notes), fail-closed branches untested V4; 8 covered by test (S2, S8, S15); 9 covered (S13); 10 REAL GAP V5; 11 strengthened by S14, split meaning V2; 13 (a)(b) covered, (c) PARTIAL V3.

#### Round 2 — V2/V3/V4/V6 applied, then their diff reviewed (2026-10-14)

Reviewed: the working tree vs the round-1-fixed state (39 files, +1,510 / −195) PLUS the untracked new file `apps/api/src/modules/claims/hidden-reader-notes.ts` (⚠ `git diff` omits untracked files — the Blind Hunter could ⛔ see it; the primary reviewer and the other two layers read it from disk: own SAVEPOINT, `null` on failure, ⛔ read for ⛔ claim, lower-cased keys). Verdicts: **V2 CLOSED** (one normaliser on write + every compare; session actor ids are a pg `uuid`, always lower-case), **V3 CLOSED** (`OwnVisitStatus` mounts empty, MutationObserver leg red on revert), **V4 CLOSED for the cited sites** (real `SELECT 1/0` fault seams on the request's handle), **V6 PARTIAL** (X1). The touched-families and Verification lines of the previous block predate V2–V6 and are superseded by this block.

**Decision resolved 2026-10-14 (BigDev): X1 → A** — AC7 carries a FURTHER-EXTENDED line; becomes patch X6. X2–X5 applied with it.

- [x] [Review][Decision] **X1 — RESOLVED → A (X6) — MEDIUM: RECORDED item 4's "left visible" list NARROWS V1 A, and its reason for visit records is wrong** — Sources: patch edge + auditor. Item 4 says ground-inspection records are "written by the inspector while hidden — blind by construction" — FALSE for the visit's free-text `notes`: `scheduleGroundInspection` / `rescheduleGroundInspection` store the SCHEDULER's note (a District Admin who can see the neighbours' answers), and an override holder can write findings notes on the inspector's still-`scheduled` row; both are decrypted for the hidden inspector (`claims.ground-inspection.handlers.ts:908`, the console's inspection section `claims.verifier-console.handlers.ts:1110`). A District Admin who orders a visit BECAUSE a neighbour contradicted the claim would naturally write why there — the most realistic remaining channel. The death-certificate review note (District-Admin-authored, about the death DATE — the subject of `peer_death_date_differs`) is the next. AC7's EXTENDED line says *"EVERY prior staff NOTE on that claim"*; item 4 narrows it without your ruling. -310 CF2: *"the inspector ⛔ nothing before completing their own record"* — closing the channel matches CF2 (yours); knowingly ACCEPTING it would widen a ratified rule (⇒ the Panel). Options: (A) withhold from a hidden reader every staff-authored free-text note on the claim that they did not write themselves — incl. the scheduler's / override author's visit notes and the certificate-review, nominee determination and correction notes — leaving operational fields (location, family contact, dates, outcomes) visible; (B) withhold the visit notes only, and take the certificate / determination / correction exemption to the Panel as a proposed narrowing; (C) take item 4 as it stands to the Panel.
- [x] [Review][Patch] **X6 — MEDIUM (from X1 A): withhold from a hidden reader every free-text staff note on the claim they did not write themselves** — the scheduler's / reschedule / override author's visit notes (the inspector's OWN findings notes stay visible to them), death-certificate review notes, nominee determination and correction notes; operational fields (location, family contact, dates, outcomes) stay visible; RECORDED item 4 corrected. Tests per kind: hidden ⇒ withheld, own note ⇒ visible, non-hidden ⇒ visible, fault ⇒ withheld.
- [x] [Review][Patch] **X2 — MEDIUM: a withheld note collapses into "no note"** [nominee-name-check / correction-closure / correction-escalation / r9-voting / cycle-freeze contracts + admin renderers] — Sources: patch blind + auditor. Three representations (`null`, `''`, `{state:'readable', value:''}`) for the same withheld note, and the UI renders each as an empty note — "the Pariwar Admin gave no reason" — contrary to 6.18's *"⛔ never a silent empty string, which would read as 'they gave no reason'"* and 6.13's R9 rationale *"never blank-collapsed"*; on the FAULT path this reaches EVERY reader. Fix: ONE explicit withheld representation (e.g. a `withheld` state on `StaffNoteDto` / `ReadableName` and a matching variant for the R9 / cycle-freeze fields) rendered with neutral words — uniform per surface, so it carries ⛔ per-note signal (a hidden reader already sees BD4's neutral block); a FAULT renders the existing could-not-be-shown words. The revise-of-denial form must ⛔ pre-fill from a withheld note (`VerifierConsoleRoute.tsx:250-258` opens empty today).
- [x] [Review][Patch] **X3 — LOW: V6 legs that assert too little** [apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts] — Sources: patch auditor + blind + edge. Escalation detail: `request_note`, `pariwar_decision_note`, mark `note` and direction `response` are ⛔ asserted on the hidden or the fault path (reverting their withholding stays green); its `approval_warnings` fallback on a failed hide read is ⛔ asserted; the cycle-freeze DENIAL / reversed bucket is ⛔ seeded; the appeal panel has ⛔ leg (RECORDED item 1's "each fault branch is tested" overclaims).
- [x] [Review][Patch] **X4 — LOW: two R2 panel tests race the passive cleanup** [apps/admin/tests/neighbours-answers-panel.test.tsx — "HIDDEN from this reader … ⇒ NOTHING", "R2 — unmount forgets…"] — Source: patch auditor. `forget` runs in a passive `useEffect` cleanup; the synchronous `expect(peerQueries()).toHaveLength(0)` fails under CPU load (green ×4 alone). Wrap in `waitFor`.
- [ ] [Review][Patch] **X5 — LOW (family 10): the record** — Source: patch auditor. The File List omits round 2's new / changed files (`hidden-reader-notes.ts` NEW, the appeal / nominee-declaration / ground-inspection handlers + routes, `ground-inspection-persist.ts`, `FinallyApprovedElsewhereBanner.tsx`, `correction-closure/errors.ts`, six contracts files); RECORDED item 1 overclaims (the appeal fault branch is untested), item 2 should say "a readable `''`"; unrecorded: V2's replay widening (a case/space variant replay now matches instead of 409) and the trim-set asymmetry (zod `.trim()` strips Unicode whitespace, the SQL / domain normaliser ASCII only — negligible for UUIDs).

**Dismissed (8):** the console's prior-comment hide keyed on `peerMesh === undefined` (BF9 — undefined ONLY for hidden, incl. a failed hide check); other surfaces' note-read audit lines (⛔ such line exists on them; the two skipped ones follow their own "ATTEMPTED to decrypt" rule); `null` in a non-nullable escalation field (`tsc` clean; the fields are nullable); R9 own-visit words twice (`showPicker` off for a hidden voter); "every comparison" of the inspector id (repo-wide grep: ⛔ other); S15's routing read 500-ing an arm-1 read (a throw is a 500 by the route's rule); the S2 predicate opt-in (⛔ other broad invalidation); the escalation detail's deletable `hidden === null ? null :` guard (the TypeError is caught inside the savepoint ⇒ still unavailable — harmless).

**Verification (this round):** `pnpm ci:local` (`:5433`): every gate ✓ except `test (unit)` — 4 timeouts in `apps/admin/tests/helpline-claim-page.test.tsx` (⛔ touched by 6.27b; 45/45 with the panel tests when run alone) — and `integration-tests` — the known `cross-pariwar-leak` load timeout (2) and the 7 shared-`PARIWAR_A` `review-queue-read` failures (both in this story's Debug Log; domain otherwise 354/356 files green). Agents' focused live runs after V2/V4/V6: domain 247/247, api 327/327; admin 1,101/1,101 after V3. `apps/api` integration run on its own after V2–V6 (`ci:local` stops at domain): **107/107 files, 1,287/1,287 tests green**.

**Touched invariant families (this round):** 2 clean (V2 replay); 3 covered by test (V2 legs) — REAL GAP X1; 4 covered by construction (the event carries the normalised id); 6 covered by test for the five kinds — REAL GAP X1, X2; 8 covered by construction; 10 REAL GAP X5; 11 covered (V2 removes the split meaning); 13 covered by test (V3).

#### Round 2 — X2/X3/X4/X6 applied, then their diff reviewed (2026-10-14)

Reviewed: the working tree vs the round-1-fixed state, 76 tracked files (+2,608 / −269) PLUS the five untracked new files (`hidden-reader-notes.ts`, contracts `withheld-note.ts` + test, admin `WithheldNote.tsx` + test) appended to the review diff this time. Verdicts: **X2 PARTIAL + one REGRESSION** (Y3), **X3 CLOSED** (all six escalation notes on hidden + fault paths, the reversed/denial card, an appeal leg on a real seam), **X4 CLOSED** (`expectForgotten` waits AND asserts the exact `removeQueries` — stronger than asked, because `gcTime: 0` alone would keep a plain wait green), **X6 PARTIAL** (Y1, Y2). ⛔ consumer outside `apps/admin` / `apps/api` parses the changed DTOs (`packages/api-client`, `apps/mobile`, `apps/jobs`, `apps/public` grepped).

**Decisions resolved 2026-10-14 (BigDev): Y1 → A** (author columns — becomes patch Y8); **Y2 → B put to the Panel, A kept in the code until it rules** — B widens -310 CF2, so it is the Panel's; routing note `trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md` (WRITTEN, ⛔ sent), committed before this round's code. Y3–Y7 applied.

- [x] [Review][Decision] **Y1 — RESOLVED → A (Y8) — MEDIUM: the inspector's OWN visit notes and photo captions are withheld from them — the build contradicts X1 A's words** — Sources: patch auditor + edge + blind. AC7 FURTHER EXTENDED says *"the inspector's OWN findings stay visible to them"*; the build withholds visit `notes` and captions from a hidden reader WHOEVER wrote them, because ⛔ author is recorded: `notes_ciphertext` is ONE column the scheduler writes and `recordGroundInspectionFindings` overwrites with ⛔ author and ⛔ event; photos have ⛔ uploader column (`events_log` cannot recover it). Practical harm is LOW and fails closed: the admin GroundInspectionPage never shows `notes` and has ⛔ findings caller; completing/refusing the visit ends the hide; what is lost is the inspector's own caption words (the `alt` reads "… — Not shown while a ground visit…"), API-only draft findings on the console, and a self-scheduled District Admin's own scheduler note. Options: (A) add `notes_author_actor_id` + photo `uploaded_by_actor_id` (a NEW migration; every notes writer sets it; legacy NULL stays withheld) so own notes show; (B) accept the narrowing — a dated AMENDED line under AC7's FURTHER EXTENDED (visit notes and captions are withheld from a hidden reader whoever wrote them, until the visit is completed or refused).
- [x] [Review][Decision] **Y2 — RESOLVED: A in the code, B routed to the Panel (note written, ⛔ sent) — LOW–MEDIUM: the people who must ACT are shown only "Not shown…" for their instructions** — Sources: patch blind + edge + auditor. A Super Admin's DIRECTION in a hidden District Admin's own inbox (they must still respond — the new correction-closure leg answers "my answer" to text it was shown as withheld), and the SCHEDULER's visit briefing on the hidden inspector's own visit. Directions are ⛔ in X1 A's enumerated list (the build pulled them in through "every staff note"); RECORDED item 4 had kept them visible because "the mechanism needs it". -310 CF2 is silent on directions and grants the inspector "⛔ nothing before completing their own record". Options: (A) keep both withheld and record the operational cost (the Super Admin re-directs someone else; the inspector works from location + family contact); (B) show an instruction to the person it is ADDRESSED to — the direction text to its directee, the scheduler's briefing to the inspector (accepting that whoever writes the instruction could relay a neighbour's answer — which widens CF2 ⇒ the Panel); (C) keep both withheld AND refuse a response to a direction its directee cannot read (one neutral 409, as BD4) until their visit is completed or reassigned.
  - ⭐ 2026-11-27 (`2026-11-27-521`, Trustee-ratified, DR + KB): the Panel RULED **C as put in the note** — B plus a warning on the
    writing box — ⛔ this item's (C). ⚠ The code still builds A; a build is owed. This item is kept as resolved.
  - ⭐ 2026-11-29 — BUILT by Story 6.27e (code `006b10e3` on branch `story/6-27e-visitor-reads-own-instructions`, in review — ⛔ on `main` yet; decision `2026-11-29-530`), 2026-11-29. This item is kept as resolved.
- [x] [Review][Patch] **Y8 — MEDIUM (from Y1 A): record who wrote a visit note and who captioned a photo** — a NEW migration adds nullable `claim_ground_inspections.notes_author_actor_id` and `claim_ground_inspection_photos.uploaded_by_actor_id` (⛔ editing an applied migration); every notes writer sets the author (schedule / reschedule = the scheduler; findings / complete / refusal = the acting actor, the override holder when used), every photo upload sets the uploader, through the shared actor-id normaliser; a hidden reader sees a visit note / caption they wrote themselves; legacy NULL stays withheld. Tests: own note + own caption visible to the hidden inspector, another's withheld, legacy NULL withheld, fault ⇒ withheld.
- [x] [Review][Patch] **Y3 — MEDIUM (REGRESSION): the withheld marker appears only where a note EXISTS — presence is a per-note signal again** [apps/api/src/modules/claims/claims.verifier-console.handlers.ts ~1228 (prior comments), ~1264 (precedents), ~1116 / ~1135 (inspection notes, captions); claims.ground-inspection.handlers.ts ~904 / ~924; claims.correction-escalation.handlers.ts `orWithheld`; return notes; refusal rationales] — Sources: all three layers. An approval note is optional unless the reason is `other` or warnings applied (`VerificationDecisionStrip.tsx:209-210`), so "Not shown…" on a non-`other` approval tells the hidden reader warnings were current — the D1 A leak by presence. Before X2 both rendered empty. The cycle-freeze card already does it right (flag on every card of a hidden claim). Fix: when the reason is non-null set the flag on EVERY entry whatever the ciphertext; a leg where a no-note and a noted approval render the SAME for the hidden reader; fix `withheld-note.test.tsx` row 4, which pins the leak.
- [x] [Review][Patch] **Y4 — LOW: "on this claim" is false on cross-claim lists** [i18n-en.ts `noteWithheld.own_visit`; console precedents; R9 votes-by-trustee] — Sources: blind + auditor. A precedent / transcript row from ANOTHER claim tells a reader with ⛔ visit on the claim on screen "…on this claim…". Cross-claim surfaces need their own words ("…on that claim…").
- [x] [Review][Patch] **Y5 — LOW: hardening** — Source: blind. (a) ⛔ contract refine ties text and flag — add a `superRefine` (flag set ⇒ text `''` / `null`) on every Pattern-B DTO, as S9 did for `callbackBasis`; (b) `directionDto`'s `withheld` defaults to not-withheld (fail OPEN — the S13 class): make it required; (c) the admin client's GI schema takes `captionWithheld` / `notesWithheld` as `.optional()` while the contract requires them: make them required.
- [x] [Review][Patch] **Y6 — LOW: tests** — Sources: all three. Legs for: the family `member_app` raise note ⛔ withheld; the direction TEXT's own-author branch; the direction inbox / echo FAULT path; UI legs for a withheld correction raise / step note, direction response and escalation mark note; replace the contract test that checks a key's presence (⛔ that it is required) and the vacuous `not.toBe('—')` after `toHaveTextContent(words)`.
- [x] [Review][Patch] **Y7 — LOW (family 10): the record (absorbs X5)** — RECORDED items 1 (fault legs), 2 (representation — now the `withheld` variant / sibling), 4 (X6 reversed it) are stale; record the round's choices (the X2 shape and words; the revise prefill skip; the console's hide cause from `PeerSection.hidden.cause`, MAX_READS 27; the escalation detail's hide read first; one SAVEPOINT per new hide read; a NULL author ⇒ withheld; the escalation detail withholds the reader's own notes while the inbox exempts the author; operational fields kept); record `name_difference_note` as OUT of X6 with its reason (a helpline operator author sees only the caller's own answers, CF2); update the File List (83 paths: 78 tracked vs `e0ef6bbd` + 5 new).
- [x] [Review][Defer] **An UNREADABLE staff note renders as "—" on three surfaces** [apps/admin/src/modules/correction-closure/{DirectionInbox.tsx `Text`, EscalationPanel.tsx `Note`, PariwarClosureStrip.tsx `NoteText`}] — deferred, pre-existing (6.19c): a decrypt fault reads as "they wrote nothing" — the 6.18 rule's class; ⛔ introduced here.

**Dismissed (4):** the appeal panel's `rationale_withheld` unrendered (the admin app has ⛔ appeal vote renderer — wire-only); GroundInspectionPage ignoring `notesWithheld` (the page never renders `notes`); other free-text notes "probably" not withheld (the edge hunter's exhaustive decrypt grep found only `name_difference_note` — Y7); the V6 / X6 own-note asymmetry (recorded — Y7).

**Verification:** `pnpm ci:local` (`:5433`): every gate ✓ incl. `test (unit)`; `integration-tests` ✗ ONLY on the 7 known shared-`PARIWAR_A` `review-queue-read` failures. Agents: admin 1,120/1,120 (`tsc` 47 → 0 errors), contracts 1,352/1,352, api live + unit 791/791 (+1 skipped); every new leg red on revert. `apps/api` integration on its own: **107/107 files, 1,291/1,291 tests green**.

**Touched invariant families (this round):** 3 covered (`isSameActorId` legs incl. a case variant); 6 REAL GAP Y3 — X6's kinds covered by test; 8 covered (⛔ read line for a withheld note); 10 REAL GAP Y1 (unrecorded narrowing), Y7; 11 ⛔ predicate change; 13 covered (static plain text; the words in `alt`).

#### Round 2 — Y3–Y8 applied; final pre-commit review (2026-10-14) — CLOSED

Applied: **Y8** — migration `0159_ground-inspection-note-authors.sql` (NEW, additive: nullable `claim_ground_inspections.notes_author_actor_id` and `claim_ground_inspection_photos.uploaded_by_actor_id`, each with a non-blank CHECK; ⛔ backfill; applied to `:5433` and `:5432`; a policy-regression block asserts both), every notes writer and the photo insert record the normalised author, a hidden reader sees a visit note / caption only if they are its recorded author (the scheduler's briefing stays withheld from the inspector — Y2 A), a NULL author is withheld; **Y3** — a hidden reader's withheld flag on EVERY entry, note or not; **Y4** — *"…on that claim…"* on precedents and votes-by-trustee; **Y5** — `refineWithheldPair` on every Pattern-B DTO, `directionDto`'s `withheld` required, the admin GI schema flags required; **Y6** — the missing legs; **Y7** — the RECORDED corrections, `name_difference_note` excluded with its reason, the File List. Every new leg red on revert.

**Final pre-commit review** (combined Edge Case Hunter + Acceptance Auditor over the whole round-2 diff incl. the untracked files): **clean — ⛔ blocker, high or medium.** Two LOW record items fixed before commit (the contract doc comments on `captionWithheld` / `notesWithheld` still said "⛔ author recorded"; these Y-ticks). LOW observation kept, ⛔ fixed: 0159's CHECKs refuse only a blank author — ⛔ normalised form and ⛔ tie to a non-null note; harmless (every reader compares through `isSameActorId`).

**Verification:** `pnpm ci:local` (`:5433`): every gate ✓ incl. `test (unit)`, schema-diff, db-check, pii-scrape, contracts-determinism, i18n-parity; `integration-tests` ✗ ONLY on the 7 known shared-`PARIWAR_A` `review-queue-read` failures (this story's Debug Log). `apps/api` integration on its own: **107/107 files, 1,291/1,291 green**. Agents: admin 1,125/1,125, contracts 1,354/1,354, api live + unit 784/784 (+1 skipped), domain 129/129.

**Outstanding, ⛔ blocking:** the Panel routing note `trustee-panel-routing-note-2026-10-14-6-27b-instructions-to-the-assigned-inspector.md` (WRITTEN, ⛔ sent — Y2 B; the code keeps option A); the deferrals in `deferred-work.md` (queue arm 5 certificate moves; a deny vote into a superseding session; UNREADABLE notes as "—" on three closure surfaces).
⭐ 2026-11-27 (`2026-11-27-521`, Trustee-ratified, DR + KB): that note was SENT (with the 26 November sitting's agenda) and RULED — C (the
note's table C). ⚠ The code keeps option A until the owed build lands; where it is built is BigDev's. The line above is kept as written.
⭐ 2026-11-29 — BUILT by Story 6.27e (code `006b10e3` on branch `story/6-27e-visitor-reads-own-instructions`, in review — ⛔ on `main` yet; decision `2026-11-29-530`), 2026-11-29. The lines above are kept as written.

**Touched invariant families (final):** 2 covered by test (R1/S7 legs; deny residual deferred); 3 covered by test (S6, V2, X6 author legs); 4 covered by construction; 5 covered by test (0159 policy block); 6 covered by test (D1 B + V1 A + X1 A + Y1 A / Y3 per surface, fault legs); 8 covered by test (S2, S8, ⛔ read line for a withheld note); 9 covered (S13, Y5 (b) — ⛔ fail-open defaults on the hide path); 10 covered (this record; Y2 B and the deferrals named); 11 covered (V2 one normaliser); 13 covered by test (R6, S11, V3, plain-text withheld words).

## Dev Notes

### ⚠ Traps (6.27a's list applies — Traps 3, 4, 5, 6, 7, 12, 13, 14, 15, 16, 18; these are 6.27b's own)

1. **⛔ No conjunct in the gate; ⛔ never edit the assertion or a writer** (6.27a Traps 3 / 4) — EXCEPT the ONE BD4 guard call (Task 4b,
   `-327`), which reads ⛔ no neighbour answer. The two kinds reach every approver BY CONSTRUCTION — the ONE rule and the wait iterate
   `w.keys` (F16). If a test seems to need any OTHER writer change, the fixture is wrong.
2. **Both readers or neither** (6.27a Trap 6) — `peerReplyColumnsSql()` in BOTH statements; the parity test (Task 1.8) is the guard.
3. **The index fixture trap** (Task 1.8) — a neighbour window built with a different index function than the certificate's compares
   `differs` against everything and every leg passes for the wrong reason. Assert one EQUAL-date leg yields ⛔ no key FIRST.
4. **⛔ Never inherit a neighbour key** (`-261` C3) — the fragment's `claim_case_id` filter is the whole rule; ⛔ never join through the
   deceased or the selection.
5. **`withoutPeerWarnings` is a DISPLAY filter** — ⛔ never on the assertion, the wait, `checkLaterApprovalWarningReason`,
   `insertClaimWarningApprovalRecord` or R9's coverage — and ⛔ never on `reviseBlocked`. A filtered key still has to be covered by
   SOMEONE's reason, and BD4 guarantees that someone is ⛔ never the actor it was hidden from.
6. **The panel must ⛔ not fetch per card** (BF7) — 1,500 cards ⇒ 1,500 decrypting, audited reads.
7. **The call-back number follows `-328` read with `-329` EXACTLY** — ⛔ never for a never-texted ping; the District Admin and the
   district's verifiers on a *"Yes"* of either version; the Pariwar Admin on a *"Yes"* to v3's words ONLY (a v2 *"Yes"* stays with today's
   set — Q1 C in full); the Super Admin on any answer, only on a `super_admin` MATCH (⛔ never "holds every key" by guessing;
   `matchingGrantRole`). `callbackViewer` is REQUIRED, ⛔ never defaulted; every showing audited with ITS OWN event. ⚠ v3.1's withhold
   (`-327` decision 1) and v3.2's in-place word edit (`-328` Consequence 1 / R1 — `-329` decision 5 (d)) are superseded — ⛔ never build
   either. ⚠ Fail CLOSED: rule 4 when the reply's version does ⛔ not resolve (`getQuestionnaireVersion` ⇒ `null`) ⇒ `none`; any
   `matchingGrantRole` result other than `super_admin` takes the restrictive rule for that surface.
8. **Ordering tests in SEPARATE COMMITTED transactions** ([[project_db_clock_ordering_tests_tie]]); `saved_at` is `clock_timestamp()`.
9. **Contracts tests are outside tsc** — a new REQUIRED field (`warningFlag`) breaks fixtures silently; run vitest
   ([[project_contracts_tests_outside_tsc]]).
10. **Prettier is ⛔ not enforced** — hand-format ([[project_prettier_not_enforced]]); **Markdown emphasis closes a JSDoc** — grep `\*\*/`.
11. **`useT()` / memo** — the admin console is plain English constants (`i18n-en.ts`), ⛔ not `useT` — but the new hook's `enabled` flag must be
    state, ⛔ never a fresh closure, so the query does ⛔ not refire. ⚠ (As built — review R2: there is ⛔ `enabled` flag; the query
    mounts only inside the open disclosure, keyed per opening.)
12. **TanStack**: the disclosure's query is read-only; ⛔ no `reset()` in `onSettled` ([[project_tanstack_onsettled_before_success]]);
    `refetchOnWindowFocus` / `refetchOnReconnect` are `false` and the query is removed on close (BF7 — each open is ONE audited read).
    ⚠ (As built — review R2 / S2 / S16: also removed on unmount and scope change, ⛔ retained after `gcTime: 0`, skipped by a broad
    invalidation; under `<StrictMode>` in DEVELOPMENT one opening issues two audited reads — production unaffected.)
13. **The fence reads code, ⛔ not comments-in-SQL** (Task 1.6) — a `value_ciphertext` warning inside the `sql` template or after code on
    the same line turns the fence red; JSDoc only. And ⛔ never `x.toLowerCase() === y` in a fenced file — `Map`/`Set` on a lower-cased id.
14. **BD4's refusal is checked BEFORE `assertClaimApprovable` and any warnings read** — otherwise a hidden actor's 409 carries `details.kinds` and names the hidden kind
    (BF19 (a)). It is unconditional: ⛔ never `if (peerKeyCurrent)` — that branch IS the leak.
15. **PM24's arms are FOUR** (Task 3.2) — the escalation resolution runs in `verification_in_progress` / `verifier_review` (BF17), and a
    live routing outlives a denial (BF18). A matrix that only tests the three votable states is green while the Pariwar Admin 404s.

### Reuse map (⛔ never reinvent)

| Need | Reuse |
|---|---|
| a kind's threading | 6.28's commit `7c6986e5` (11 files: domain list + readers + queue disjunct + contracts + `i18n-en.ts` + console specs) and 6.26b's `bdb01014` |
| the pure derivation | `deriveDeathFactWarningKeys` (`approval-warnings.ts:253`) |
| the stitch | `stitchDeathFactFlags` (console handler) |
| the own-committing queue spec | `correction-queue-late-inspection.spec.ts` |
| the per-approver live legs | `approval-warnings-every-approver.spec.ts:915-1010` |
| answers in API tests | `peer-answers-console.spec.ts:33-101` (lift into a shared fixture, split — Task 1b) |
| the step's R9 / escalation reads | `hasLiveRoutedRow`, `isCorrectionClaimHeld` (⛔ never `readEscalatedClosureDetail` as a predicate) |
| the SAVEPOINT wrapper | `underSavepoint` (`apps/api/src/modules/claims/later-approval-warnings.ts:161`) |
| the section | `assemblePeerSection` + the extracted wire mapping (Task 3.1 (b)) + `PeerMeshView` / `NonPresent` |
| the on-demand audited disclosure | `NomineeNameCheckDisclosure.tsx` + `useNomineeNameCheck` / `useForgetNomineeNameCheck` (`hooks.ts:727`, `:745`) |
| PM24's step predicates | `TRUSTEE_VOTABLE_STATES`, `TRUSTEE_ESCALATION_RESOLVABLE_STATES` + `getLiveDecision`, `R9_OUTCOME_FROM_STATES` + `hasLiveRoutedRow`, `isCorrectionClaimHeld` |
| the neighbour's date window | `deathDateWindow` (`questionnaires/answers.ts:38`) `.map(fixtureDeathDateIndex)` |
| own-committing answer saves | `peer-mesh-reply-concurrency.spec.ts` (`seedRequest` `:126`, `asSuperuser` `:74`) — lift into a shared domain fixture |
| the hide predicate | `isPeerSectionHiddenFromActor` → the shared `peerSectionHiddenFromActorSql` fragment (Task 4.2) — used by the queue, the four hosts and BD4's guard |

### Testing standards

Vitest everywhere; live DB specs on `:5432` AND `:5433` ([[project_live_db_test_gotchas]] — never regen an applied migration; this story
has ⛔ no migration). Each load-bearing test red-checked (revert → red → restore), recorded in the Debug Log. ⛔ Never loosen a pinned list
to `toContain` without its count. Domain specs that move a fixture's keys are RED BY DESIGN and amended by NAMING the new key — none is
expected (⛔ no default fixture writes a WARNING answer — grep `savePeerAnswer` / `/peer-requests/` / `INSERT INTO claim_peer_mesh_reply_answers`
in `packages/domain/tests` and `apps/*/tests` before and after; today only the 6.27a peer specs do, plus a raw `callback_consent` insert at
`verifier-console.spec.ts:302` (⛔ no key) and the RLS policy spec); BD4's guard has its OWN red-by-design sweep (Task 4b.4); but exact `toEqual` assertions on `PeerMeshAnswerView` objects
(`peer-answers-console.spec.ts:174` uses `toMatchObject` — fine) and on `approvalWarnings.kinds` in `verifier-console.spec.ts` /
`verifier-console-shape.spec.ts` (6.28 touched both) must be re-read.

### Project structure notes

- UPDATE (`-328` / `-329`): `packages/i18n/locales/{en,hi}/claim.json` (one NEW key each), `packages/domain/src/questionnaires/keys.ts`
  (the ratified-decision list), `peer-mesh.ts` (v3; v2 historical), `registry.ts`, `types.ts` + `validator.ts` (`callbackAudience`),
  `verifier-console.ts` (`callbackBasis`), `SignalsPanel.tsx` / `PeerMeshView.tsx` + `i18n-en.ts` (the basis label).
- NEW: `apps/api/src/modules/claims/claims.peer-answers.routes.ts`, `claims.peer-answers.handlers.ts`;
  `packages/contracts/src/claims/peer-answers.ts`; `apps/admin/src/modules/claim-verification/PeerMeshView.tsx`,
  `NeighboursAnswersPanel.tsx`; specs named in the Tasks; `apps/api/tests/integration/_peer-reply-fixture.ts`.
- UPDATE: `approval-warnings.ts`, `correction-queue-read.ts`, `peer-mesh-reply.ts` (the hide fragment + BD4's guard), `peer-answers-assembler.ts`
  (the `callbackViewer` option + the extracted mapping), `claims.verifier-console.handlers.ts`, `claims.nominee-name-check.handlers.ts`, the
  four host handlers (`claims.cycle-freeze` / `claims.correction-escalation` / `claims.correction-closure` / `claims.r9-voting`),
  `later-approval-warnings.ts` (the BD4 409), `apps/api/src/modules/claims/index.ts` (route registration), `audit-sink.ts`,
  `verification-decision.ts`, `verifier-console.ts`, the contracts index, the nine approving writers (BD4's guard call only — Task 4b.2),
  `SignalsPanel.tsx`, `VerificationDecisionStrip.tsx`, `i18n-en.ts`, `client.ts`, `hooks.ts`, the four hosts, the human-actor invariant,
  the fence test, the kinds pin test (its `it` title `:57` and generic message), the contracts kinds doc line (`verification-decision.ts:128`),
  `verifier-console-shape.spec.ts` (the key-set pin, naming `ownVisitPending`).
- ⛔ No migration. ⛔ No new permission key. ⛔ No mobile change. ⛔ No change to `recordPeerMeshResponse`, `savePeerAnswer` or the
  assertion; the ONLY writer change is BD4's guard call.

### Previous story intelligence

- **6.27a** (`done`, five review passes): the assembler was made actor-aware and its `run` + disclosure callback REQUIRED precisely for
  this reuse (S13, U11); the hide fails CLOSED (S14) and that trade-off is accepted (V11); "changed N times" was deferred here (S10 ⇒ BD3);
  `-308`'s source line handed to row 6-36 (S1 ⇒ BD1). Its review cycle found most defects in UI state and in the review's own fixes —
  run [[feedback_review_the_fix_diff_before_commit]] after any "apply all".
- **6.28** (`done`): the most recent kind threading (OP5, `7c6986e5`) — its fixtures that seeded several claims of one death had to answer
  the new key; check whether any fixture seeds answers before blaming the derivation.
- **6.26b** (`done`): the exact pattern for a kind, the stitch, the own-committing queue legs and their red-checks; its RD19 "red by
  design" list is the shape for any spec this story turns red.
- **6.23b** (`done`): the wait, the queue's fault path (`null` count, ⛔ never `0`) and the bulk reader's slicing.

### Git intelligence

`560369a7` (6.27a third–fifth review fixes), `7eaf50c4` (second pass), `7e2ce0d8` (`-325`), `618566d3` (first pass), `3f9e7c42` (6.27a dev
complete). Conventions: `story(6.27b …)` / `governance(6.27b): <id> — …` subjects; governance commits ALONE; land by fast-forward
([[feedback_land_prs_by_fast_forward]]).

### Latest tech information

⛔ No new library. Fastify + zod-openapi (response schemas PARSED — a required field must be on every path), Drizzle raw `sql` for the
fragments, TanStack Query in the admin (an `enabled` query for the disclosure), Vitest. ⛔ No version change.

### References

6.27a's file (PM9, PM10, PM13, PM24, PM25; F13–F22, F33, F40; Invariants 1, 2, 3, 7, 8, 9; Traps); `.decision-log.md` entries
`2026-10-10-303` (Q2 A), `-304` (Q6 A), `-305` (§1 (c)), `-308`, `-310` (CF2), `-311`, `-324`, `-325`, **`-326`** (BD1–BD3), **`-327`** (BD2
superseded in part, BD4), **`-328`** (Trustee-ratified — the number and the question's words), **`-329`** (its erratum — Q1 C in full, v3); the routing note `trustee-panel-routing-note-2026-10-13-6-27b-callback-number-for-later-approvers.md`;
`deferred-work.md` items *"`-308`'s 6.27a share … HANDED OFF to row 6-36"*, *"'Changed N times' counts dependant removals and same-value
re-entries"* and *"An ERASED (sentinel) neighbour answer reads 'could not be shown just now' on the console"*; `sprint-status.yaml` row
`6-36-peer-mesh-school-wise-selection` comment.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (1M context) — `bmad-dev-story 6.27b`, 2026-10-13.

### Debug Log References

- Task 0.0: `git fetch origin`; origin/main = 560369a7; `git diff --name-only 560369a7..HEAD -- packages apps scripts infra` empty ⇒ no cited file moved; 6.27d not merged.
- Task 1.6 red-check: adding `pa.value_ciphertext` to `peerReplyColumnsSql()` ⇒ fence red ("approval-warnings.ts reached for 'value_ciphertext'"); restored ⇒ green.
- Task 1.8 red-check: bulk reader's `peerReplyColumnsSql()` replaced by `NULL::json` ⇒ parity legs red (see count); restored ⇒ 13/13 green.
- Task 1.7 EXPLAIN (:5432, 114 answer rows / 38,910 claims): at that size the planner seq-scans the tiny answers table; with `enable_seqscan = off` the fragment's SubPlan is `Index Scan using claim_peer_mesh_reply_answers_claim_idx` — Index Cond `(pariwar_id = c.pariwar_id) AND (claim_case_id = c.claim_case_id)`, Filter `superseded_at IS NULL AND question_key = ANY(...)`. ⇒ the CLAIM index serves both readers (and the queue's disjunct, Task 2). RECORDED (BF4, ⛔ not a supersession): `claim_peer_mesh_reply_answers_live_reply_idx`'s stated purpose in 0156 and 6.27a review S6 — "load-bearing for 6.27b's bulk warning readers" — is UNSERVED by 6.27b; ⛔ not dropped (it still serves the writer's per-reply live read).
- Task 1b FOUND (⛔ a code change): at G1 (`decideEscalatedClosure`) a reason-LESS approve on a claim with a LATE key reports `closure.late_warning_reason_required` (the wait), ⛔ `warning_reason_required` — the gate runs before the reason check there. The G1 ONE-rule leg therefore uses an answer the District Admin's approval covered; the late leg is separate. (Same order matters for BD4 — the guard goes before both.)
- Task 1b: the R9 clause is seeded once per Pariwar (`clause_versions_pariwar_clause_version_uq`) ⇒ each R9 world in the 6.27b block uses a FRESH Pariwar.
- Task 2.4 red-checks (`correction-queue-late-peer-reply.spec.ts`, :5433; each mutation reverted after): (b) the fifth disjunct disabled ⇒ 5 red (a, b, c, c′, e); (a) `saved_at < v.decided_at` ⇒ 4 red incl. (a); (e) the whole `state_trustee_approved` R9 OR-arm replaced by `false` ⇒ (e) red; (e′) `liveRoutedToR9Exists()` dropped from that arm ⇒ (e)/(e′) red (listed after the routing is superseded); (c′) the FRAGMENT's `pa.superseded_at IS NULL` dropped ⇒ (c′) red; (d) the date arm of `derivePeerReplyWarningKeys` nulled ⇒ (b), (c), (d) red. Restored ⇒ 6/6 green. RECORDED (unobservable, ⛔ no red-check): the queue disjunct's own `pa.superseded_at IS NULL` — any warning row superseded after the approval implies a live successor saved after it.
- Task 3c.4/3c.5: `git grep -n "PEER_MESH_QUESTIONNAIRE_V2\|peer_mesh.v2" -- '*tests*'` = 60 refs before the change. Live/new-reply assertions amended by NAMING v3: `questionnaires.test.ts` registry ids + `resolveLiveVersion` (and the `:102-106` spread fixtures rebuilt from V3 as `peer_mesh.v4`), `peer-mesh-reply.spec.ts` SERVED + 'the FIRST has_died save pins v3', `peer-request-member.spec.ts` the detail's versionId. Every other ref reads v2 as a valid/historical definition or raw data — kept. Old-words sweep: only v2's locale keys (kept), records, and history comments.
- Task 3.7 red-checks (`peer-answers-approvers.spec.ts`): `callbackBasisFor` rule (4) made to ignore the audience ⇒ the v2-"Yes" leg red; rule (1) disabled ⇒ the PM24 "No / unanswered / no reply / never-texted" leg and the CONSOLE leg red. Restored ⇒ 19/19 green. Task 3.3 FOUND: the 404 bodies carry a per-request `request_id` ⇒ the 'ONE 404' leg compares `code` + `message`.
- Task 3b.3 placement: `stitchPeerAnswerFlags` (and the BF20 mapping `assemblePeerMeshSection`, plus the pure `callbackBasisFor`) live in `peer-answers-assembler.ts` BESIDE the assembler, ⛔ beside `stitchDeathFactFlags` in the console handler — so PM24's handler imports them from the shared module instead of from the console's handler file. Same purity, same "⛔ a second computation".
- Task 3.5: `useClaimPeerAnswers` sets `retry: false` (⛔ the `useNomineeNameCheck` default) — each automatic retry would be another AUDITED read nobody asked for; a failure shows the `unavailable` words and the approver re-opens. Admin test pins ONE request on a 5xx.
- Task 3.7 fixture shapes: arm 2 uses a raw `escalated` `claim_verifier_decisions` row; arm 4 a raw `correction_return` decision + `staff_case` closure `escalated` on a `verifier_review` claim (the only way to see arm 4 ALONE — at a votable state arm 1 admits the Super Admin first). Claims are driven through the projector (raw lifecycle events).
- Task 4b.4 sweep (BEFORE the guard): `git grep -n "inspectorActorId\|inspector_actor_id" -- '*tests*'` = 22 files; of those that ALSO approve (`ground-inspection-approval.spec.ts`, `correction-queue-late-inspection.spec.ts`) the approving actor (DA / PA / the R9 panel) is ⛔ the inspector (`INSPECTOR` or a random id) ⇒ ⛔ spec expected red by design; the full suite run after the guard confirms.
- Full domain suite (:5433): 5078 passed, 7 failed — ALL in `reconciliation/review-queue-read.spec.ts` (Story 9.8/9.11), also red in isolation AND on :5432. Root cause: the spec seeds under the FIXED `PARIWAR_A` and `listOpenReconciliationCases` reads `.limit(500)`; :5432 / :5433 already hold 531 / 504 committed LIVE alerts under `PARIWAR_A` (the [[project_known_livedb_test_failures]] #9/#10 accumulation class). ⛔ caused by 6.27b (⛔ file of this story is reached by `reconciliation/`); RECORDED, ⛔ hidden; the remedy (recreate `twt-test-pg`) is a shared-DB action left to BigDev.
- Task 4b.5 red-check: the BD4 guard removed from `voteOnFrozenClaim` ⇒ the AC10 'final vote …' leg red in BOTH variants (201 instead of 409); restored ⇒ green.
- Task 5 — `pnpm ci:local` (DATABASE_URL :5433): 34/36 jobs green; `lint` red on ONE unused import (`PeerMeshSection` in the console handler, left by the BF20 extraction) — fixed, `turbo run lint` for api/admin/domain/contracts 18/18 green. `integration-tests` red in `@twt/domain` only: 7 × `reconciliation/review-queue-read.spec.ts` (the fixed-`PARIWAR_A` accumulation above) + 1 × `multi-tenant/cross-pariwar-leak.spec.ts` "runAsCrossTenant" 5000 ms timeout (19/19 in isolation — the known under-load timeout class). turbo stopped there ⇒ the rest re-run with `--continue`: events / jobs / queue / niyamavali-engine / validity-service / channels all green; `@twt/api` 1706 passed + 1 red-by-design — `verifier-console.spec.ts` "a FAILED warnings read fails CLOSED" pins the failed-read section with an exact `toEqual` ⇒ amended by NAMING `ownVisitPending: false` (⛔ loosened); 26/26 green.
- Innocence (non-destructive, [[project_ci_local_double_run_pollution]]): a SCRATCH database `twt_scratch_627b` on :5433, freshly migrated — the two red domain specs 29/29 green, then the WHOLE domain suite single-pass 5085/5085 green (1 skipped); scratch DB dropped. The shared `twt-test-pg` was ⛔ recreated (BigDev's call).

### Completion Notes List

- 2026-10-10 — cut from Story 6.27 v2.0 (`-305`). ⛔ No code.
- 2026-10-13 — v3.0: re-derived against 6.27a's shipped build (`560369a7`) by `bmad-create-story 6.27b` — BF1–BF16 found; BD1–BD3 put to BigDev and ANSWERED in session (BD1 A, BD2 B on his signup-consent reading — recorded with its gap, BD3 A);
  status `backlog` → `ready-for-dev`. Task 0.2 done: `2026-10-13-326` committed alone (`7867314b`). Ultimate context engine analysis completed — comprehensive developer
  guide created.
- 2026-10-13 — v3.1: `bmad-create-story validate 6.27b` — four read-only fresh-context verifiers (domain cites, API/admin cites,
  governance, adversarial design), then two fresh-context re-validators against the pass's OWN output (4 HIGH, all in this pass's text —
  the note silent on the console's existing showing, refused acts still offered on the late-reason panel / hosts / R9 vote flags, and
  `-327` claimed committed before it was — fixed before the governance commit). BF17–BF22 found; BigDev answered BD2 (withhold + route) and BD4 (unconditional) in session, committed
  ALONE as `2026-10-13-327` (`f65fe069`) with the BD2 routing note (written, ⛔ not sent). ⛔ No code.

- 2026-10-13 — v3.2: the Panel RULED the routed question — `2026-10-13-328` (`c1900b89`, Trustee-ratified, DR + KB); BigDev confirmed the
  Super Admin reading (*"Shown on any answer"*) and the home (*"Fold into 6.27b"*). AC11 + Task 3c added; the withhold reversed to `-328`'s
  showing. ⚠ The Hindi words are our translation (`-328` R2). ⛔ No code.

- 2026-10-13 — v3.3: a fresh-context re-validate of v3.2 found `-328` had recorded Q1 C without its condition (1 HIGH, 4 MEDIUM, 7 LOW —
  all in this pass's own text). Erratum `2026-10-13-329` (author-commit); BigDev answered *"Mint questionnaire v3"* and *"Texted neighbours
  only"*. Task 3c rewritten as the v3 mint; `callbackViewer` + `callbackBasis`; the basis label. ⛔ No code.

- ⚠ v2 can ⛔ never get a production reply: only 6.27c writes `send_outcome`, and no send exists before v3 is live at 6.27b's deploy — so
  the *"v2 Yes"* arm is reachable only by a seeded row (recorded, ⛔ not a defect — footgun 30(b)). Forward line for 6.27c (`-329` Consequence 4): its AC2b's *"once v2's basis is
  recorded"* means the LIVE version's — v3's.

- 2026-10-13 — BigDev confirmed the Hindi call-back words (*"Hindi is fine"* — an author confirmation of `-328` R2, ⛔ not Panel-ratified).
  Sibling 6.27c annotated with v3's consequences (header, AC2b, AC7). ⛔ No code.

- 2026-10-13 — ⭐ DEV COMPLETE (`bmad-dev-story 6.27b`, branch `story/6-27b`, baseline `560369a7`; ⛔ no code had moved since it). Tasks 0–5 done; status `in-progress` → `review`.
  - **PM9 (AC2–AC4):** `peer_says_not_died` / `peer_death_date_differs` appended to `APPROVAL_WARNING_KINDS` (+ `PEER_WARNING_KINDS`; contracts mirror + lockstep; `kindLine` words, ⛔ no date); ONE fragment `peerReplyColumnsSql()` in BOTH readers (codes + window indexes ONLY — the decrypt fence now denies `value_ciphertext` / `valueCiphertext`, with a teeth line); ONE pure `derivePeerReplyWarningKeys` (+ `peerAnswerFlags`); `withoutPeerWarnings` (a DISPLAY filter, allowlist source scan). ⛔ No writer changed for the kinds — they reach every approver and the wait by construction (Task 1b: 16 HTTP legs, both kinds × DA / final vote / escalation resolution / R9 vote + short finalize / `-324` A R9 finalize on `state_trustee_approved` / D27 / G1 / F20).
  - **PM10 (AC5):** the queue's FIFTH `lateArm` disjunct (live warning-question answer, `saved_at > v.decided_at`, ⛔ window term); three stale comments amended. Own-committing spec, legs (a)–(e′), every red-check recorded above.
  - **PM24 (AC6, AC11):** `GET …/admin/claims/:claimCaseId/peer-answers` (`cycle.freeze` hook; four arms — final vote, escalation resolution (BF17), R9 on a live routing in `R9_OUTCOME_FROM_STATES` (BF18), the Super Admin on a held closure; ONE 404 otherwise); `admin_claim.peer_answers_read` + `admin_claim.peer_callback_mobile_shown` (after the response is built; lower-cased locators). The assembler takes a REQUIRED `callbackViewer` (four ordered rules, `-328` read with `-329`) and reports the `basis`; `PeerMeshPingView.callbackBasis`; the console's event carries `basis`; BF20's wire mapping extracted (`assemblePeerMeshSection`), ⛔ a second copy. Admin: `PeerMeshView` / `NonPresent` extracted; `<NeighboursAnswersPanel>` (on demand, ⛔ focus refetch, ⛔ retry, forgotten on close, hidden ⇒ nothing, 404 ⇒ "Nothing to show at this step") mounted on the four hosts (⛔ the voted bucket); "May be phoned on" vs "Mobile". ⚠ (Superseded in part by code review rounds 1–2 — see "### Review Findings": forgotten also on unmount / scope change; hidden for a pending inspector BEFORE any fetch; "May be phoned on" ONLY for a shown number with basis `consented`.)
  - **Questionnaire v3 (AC11, Task 3c):** `peer_mesh.v3` live (v2 historical), the new copy key `…callback_consent.question_admin` (en + hi — BigDev-confirmed Hindi), `callbackAudience` (`district_admin` v2 / `admin` v3; validator: required on `callback_consent`, refused elsewhere), `2026-10-13-328` added to the ratified list. 60 v2 test refs swept; the live-version pins named v3; the `:102-106` spread trap rebuilt from V3.
  - **PM13's flags (AC8):** `PeerMeshAnswerView.warningFlag` (`true` / `false` / `null`), stitched from the warnings read (`stitchPeerAnswerFlags`, ⛔ a second computation) on the console AND the panel; a forced warnings-read failure ⇒ `null`.
  - **PM25 (c) (AC7):** the console strip (filtered `kinds` / counts / late-reason offer; `reviseBlocked` UNFILTERED; REQUIRED `ownVisitPending`), the queue (`hidePeerKindsForActor`, inside the late-arm SAVEPOINT), the four hosts (REQUIRED `own_visit_pending` on `ApprovalWarningsSummary`; R9 `short` / `covers_current_warnings` from the filtered keys); ONE shared hide fragment `peerSectionHiddenFromActorSql` in the NEW leaf `claim/approver-own-visit.ts`.
  - **BD4 (AC10):** `assertActorMayApprove` called FIRST in the nine approving writers (approve outcome only) ⇒ ONE neutral 409 `<prefix>.own_ground_visit_pending`, ⛔ `details`, ⛔ row; WITH and WITHOUT a neighbour key; denials / escalations / R9 deny votes / a "denied" finalize untouched; lifts on a completed FULL visit and on `superseded`, ⛔ on a `certificate_check`. Admin: the strip's neutral block (Approve and Revise-of-approval), every host via `approvalBlockedReason`, the 409 words mapped.
  - **Records (Task 5):** the THREE `-326` Consequence lines appended verbatim (row 6-36's sprint comment; the deferred-work `-308` hand-off item; the S10 item "decided — kept as built"); BF22's re-deferral line on the erased-sentinel item.
  - **Recorded, ⛔ changed:** G1 runs the wait before the reason check; the live-reply index's stated 6.27b purpose is unserved (the claim index serves both readers); `stitchPeerAnswerFlags` lives beside the assembler (shared by PM24); the two pre-existing shared-DB domain reds (Debug Log) — innocence shown on a scratch DB.

### File List

NEW — `apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx`, `apps/admin/src/modules/claim-verification/PeerMeshView.tsx`, `apps/admin/tests/neighbours-answers-panel.test.tsx`, `apps/admin/tests/own-visit-pending.test.tsx`, `apps/api/src/modules/claims/claims.peer-answers.handlers.ts`, `apps/api/src/modules/claims/claims.peer-answers.routes.ts`, `apps/api/tests/integration/_peer-reply-fixture.ts`, `apps/api/tests/integration/claims/peer-answers-approvers.spec.ts`, `apps/api/tests/unit/peer-answers-stitch.test.ts`, `packages/contracts/src/claims/peer-answers.ts`, `packages/contracts/tests/claims-peer-answers.test.ts`, `packages/domain/src/claim/approver-own-visit.ts`, `packages/domain/tests/integration/claim/_peer-reply-fixtures.ts`, `packages/domain/tests/integration/claim/approval-warnings-peer-reply.spec.ts`, `packages/domain/tests/integration/claim/correction-queue-late-peer-reply.spec.ts`

MODIFIED — source: `apps/admin/src/api/client.ts`, `apps/admin/src/api/hooks.ts`, `apps/admin/src/modules/claim-verification/{LaterApprovalWarnings.tsx, SignalsPanel.tsx, VerificationDecisionStrip.tsx, i18n-en.ts, index.ts, nominee-errors.ts}`, `apps/admin/src/modules/correction-closure/{EscalationPanel.tsx, PariwarClosureStrip.tsx}`, `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`, `apps/admin/src/modules/r9-voting/R9CasePanel.tsx`, `apps/admin/src/routes/VerifierConsoleRoute.tsx`, `apps/api/src/audit/audit-sink.ts`, `apps/api/src/modules/claims/{claims.correction-closure.handlers.ts, claims.correction-escalation.handlers.ts, claims.cycle-freeze.handlers.ts, claims.nominee-name-check.handlers.ts, claims.r9-voting.handlers.ts, claims.verifier-console.handlers.ts, index.ts, later-approval-warnings.ts, peer-answers-assembler.ts}`, `packages/contracts/src/claims/{index.ts, verification-decision.ts, verifier-console.ts}`, `packages/domain/src/claim/{approval-warnings-persist.ts, approval-warnings.ts, correction-closure.ts, correction-queue-read.ts, errors.ts, index.ts, peer-mesh-reply.ts, r9-voting-persist.ts, state-trustee-decision-persist.ts, verifier-decision-persist.ts}`, `packages/domain/src/questionnaires/{keys.ts, peer-mesh.ts, registry.ts, types.ts, validator.ts}`, `packages/i18n/locales/{en,hi}/claim.json`, `scripts/claim-adjudication-human-actor-invariant/check.ts`

MODIFIED — tests: `apps/admin/tests/{correction-closure, cycle-freeze-page, death-certificate-review, escalation-detail-claim-switch, finally-approved-elsewhere, later-approval-warnings, nominee-declaration-route, pending-case-card-return, r9-case-panel, verifier-console-route-name-check, verifier-console}.test.tsx`, `apps/api/tests/integration/_nominee-name-check-fixture.ts`, `apps/api/tests/integration/claims/{approval-warnings-every-approver, one-payment-per-death-routes, peer-answers-console, peer-request-member, suspicion-refusal-routes, verifier-console-ground-inspection, verifier-console-shape, verifier-console}.spec.ts`, `packages/contracts/tests/{approval-warnings-later-approvers, claims-verifier-console, nominee-name-check-vocabulary-lockstep}.test.ts`, `packages/domain/tests/claim/{approval-warnings, nominee-name-no-comparison-fence}.test.ts`, `packages/domain/tests/integration/claim/{peer-mesh-reply-concurrency, peer-mesh-reply}.spec.ts`, `packages/domain/tests/questionnaires/questionnaires.test.ts`

MODIFIED — records: `_bmad-output/implementation-artifacts/6-27b-peer-mesh-warnings-wait-and-approvers-view.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`

CODE REVIEW rounds 1–2 (2026-10-13 / 2026-10-14; every path changed or added AFTER the dev-complete commit `e0ef6bbd` — the lists above are the dev build):

- NEW — `apps/admin/src/modules/claim-verification/WithheldNote.tsx`, `apps/admin/tests/withheld-note.test.tsx`, `apps/api/src/modules/claims/hidden-reader-notes.ts`, `packages/contracts/src/claims/withheld-note.ts`, `packages/contracts/tests/withheld-note.test.ts`, `packages/domain/migrations/0159_ground-inspection-note-authors.sql`
- MODIFIED — `apps/admin/src/api/client.ts`, `apps/admin/src/api/hooks.ts`, `apps/admin/src/modules/claim-verification/AuditTrailEntry.tsx`, `apps/admin/src/modules/claim-verification/DeathCertificateReviewControl.tsx`, `apps/admin/src/modules/claim-verification/NeighboursAnswersPanel.tsx`, `apps/admin/src/modules/claim-verification/NomineeDeclarationPanel.tsx`, `apps/admin/src/modules/claim-verification/NomineeNameCheckPanel.tsx`, `apps/admin/src/modules/claim-verification/PeerMeshView.tsx`, `apps/admin/src/modules/claim-verification/SignalsPanel.tsx`, `apps/admin/src/modules/claim-verification/i18n-en.ts`, `apps/admin/src/modules/claim-verification/index.ts`, `apps/admin/src/modules/correction-closure/DirectionInbox.tsx`, `apps/admin/src/modules/correction-closure/EscalationPanel.tsx`, `apps/admin/src/modules/correction-closure/PariwarClosureStrip.tsx`, `apps/admin/src/modules/correction-closure/errors.ts`, `apps/admin/src/modules/cycle-freeze/FinallyApprovedElsewhereBanner.tsx`, `apps/admin/src/modules/cycle-freeze/PendingCaseCard.tsx`, `apps/admin/src/modules/ground-inspection/GroundInspectionPage.tsx`, `apps/admin/src/modules/r9-voting/R9CasePanel.tsx`, `apps/admin/src/modules/r9-voting/R9VotingPage.tsx`, `apps/admin/src/routes/CorrectionQueueRoute.tsx`, `apps/admin/src/routes/NomineeRefusalsRoute.tsx`, `apps/admin/src/routes/VerifierConsoleRoute.tsx`, `apps/admin/tests/correction-closure.test.tsx`, `apps/admin/tests/correction-queue.test.tsx`, `apps/admin/tests/cycle-freeze-page.test.tsx`, `apps/admin/tests/death-certificate-review.test.tsx`, `apps/admin/tests/finally-approved-elsewhere.test.tsx`, `apps/admin/tests/ground-inspection-page.test.tsx`, `apps/admin/tests/later-approval-warnings.test.tsx`, `apps/admin/tests/neighbours-answers-panel.test.tsx`, `apps/admin/tests/nominee-declaration-panel.test.tsx`, `apps/admin/tests/nominee-name-check-panel.test.tsx`, `apps/admin/tests/pending-case-card-return.test.tsx`, `apps/admin/tests/verifier-console-route-name-check.test.tsx`, `apps/admin/tests/verifier-console.test.tsx`, `apps/api/src/modules/claims/claims.appeal.handlers.ts`, `apps/api/src/modules/claims/claims.correction-closure.handlers.ts`, `apps/api/src/modules/claims/claims.correction-escalation.handlers.ts`, `apps/api/src/modules/claims/claims.cycle-freeze.handlers.ts`, `apps/api/src/modules/claims/claims.death-certificate.handlers.ts`, `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts`, `apps/api/src/modules/claims/claims.ground-inspection.routes.ts`, `apps/api/src/modules/claims/claims.nominee-declaration.handlers.ts`, `apps/api/src/modules/claims/claims.nominee-name-check.handlers.ts`, `apps/api/src/modules/claims/claims.peer-answers.handlers.ts`, `apps/api/src/modules/claims/claims.r9-voting.handlers.ts`, `apps/api/src/modules/claims/claims.verifier-console.handlers.ts`, `apps/api/src/modules/claims/peer-answers-assembler.ts`, `apps/api/tests/integration/claims/appeal.spec.ts`, `apps/api/tests/integration/claims/approval-warnings-every-approver.spec.ts`, `apps/api/tests/integration/claims/correction-closure.spec.ts`, `apps/api/tests/integration/claims/ground-inspection.spec.ts`, `apps/api/tests/integration/claims/nominee-declaration.spec.ts`, `apps/api/tests/integration/claims/peer-answers-approvers.spec.ts`, `apps/api/tests/integration/claims/suspicion-refusal-routes.spec.ts`, `apps/api/tests/integration/claims/verifier-console-ground-inspection.spec.ts`, `apps/api/tests/integration/claims/verifier-console.spec.ts`, `apps/api/tests/unit/verifier-console-death-fact-stitch.test.ts`, `packages/contracts/src/claims/appeal.ts`, `packages/contracts/src/claims/correction-closure.ts`, `packages/contracts/src/claims/cycle-freeze.ts`, `packages/contracts/src/claims/death-certificate.ts`, `packages/contracts/src/claims/index.ts`, `packages/contracts/src/claims/nominee-declaration.ts`, `packages/contracts/src/claims/nominee-name-check.ts`, `packages/contracts/src/claims/r9-voting.ts`, `packages/contracts/src/claims/verifier-console.ts`, `packages/contracts/tests/approval-warnings-later-approvers.test.ts`, `packages/contracts/tests/claims-peer-answers.test.ts`, `packages/contracts/tests/claims-verifier-console.test.ts`, `packages/contracts/tests/nominee-name-check-vocabulary-lockstep.test.ts`, `packages/domain/migrations/meta/_journal.json`, `packages/domain/src/claim/approver-own-visit.ts`, `packages/domain/src/claim/ground-inspection-persist.ts`, `packages/domain/src/claim/r9-voting-persist.ts`, `packages/domain/src/schema/claim_ground_inspection_photos.ts`, `packages/domain/src/schema/claim_ground_inspections.ts`, `packages/domain/tests/integration/claim/ground-inspection.spec.ts`, `packages/domain/tests/integration/claim/r9-voting-concurrency.spec.ts`, `packages/domain/tests/integration/rls/claim-ground-inspection-death-facts-policy-regression.spec.ts`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-27 | 4.2 | **The Panel RULED the Y2 note — C** (`2026-11-27-521`, Trustee-ratified, DR + KB; relayed by BigDev: *"by DR and KB / agenda"* · *"8. Q C"*; sent with the 26 November sitting's agenda, channel and time ⛔ recorded): the briefing and a direction addressed to the hidden reader are shown to them, with the writing-box warning as put; supersedes `-310` CF2 in part for those two only. ⚠ ⛔ Built — the code keeps A; a build is owed (place: BigDev's). Dated lines under AC7, Y2 and "Outstanding". Row stays `done`. |
| 2026-10-14 | 4.1 | ⭐ CODE REVIEW CLOSED (`bmad-code-review 6.27b`, rounds 1–2): R1–R6 and S1–S19, V2–V6, X2–X6, Y3–Y8 applied and each re-reviewed before commit. Decisions (BigDev, author-commits inside -310 CF2): D1 → B (re-decided from A after A leaked through the missing note) + V1 A + X1 A + Y1 A — for a reader whose own ground visit on the claim is pending, every staff free-text note on that claim is withheld unless they wrote it, shown as an explicit `withheld` state (`own_visit` / `check_failed`), never a blank; D2 A — `reviseBlocked` null for that reader; Y2 — the scheduler's briefing and a Super Admin's direction stay withheld (A), showing them (B) routed to the Panel (note written, ⛔ sent). Migration 0159 (visit-note author, photo uploader). Status → done. |
| 2026-10-13 | 4.0 | ⭐ DEV COMPLETE (`bmad-dev-story 6.27b`): PM9 (two neighbour kinds, both readers, the wait), PM10 (the queue's fifth source), PM24 (the approvers' read on four hosts + the call-back rules of `-328` / `-329`), questionnaire `peer_mesh.v3`, PM13's per-answer flags, PM25 (c)'s display filter and BD4's guard at nine approving writers; the `-326` / BF22 record lines appended. Status `ready-for-dev` → `in-progress` → `review`. |
| 2026-10-13 | 3.5 | BigDev confirmed the Hindi words (Task 3c.1, AC11 — author confirmation, ⛔ not Panel-ratified); sibling 6.27c annotated (v3 is the live questionnaire its link opens; AC2b's *"v2's basis"* = the live version's; AC7 — a send writes exactly `'accepted'`). |
| 2026-10-13 | 3.4 | Round-4 fresh-context re-validate: ⛔ no BLOCKER / HIGH. Fixed 2 MEDIUM (the R11 console spec seeds an untexted ping ⇒ red by design under rule 1 — amend the fixture, ⛔ never the rule; AC1 now names `-329`) and 5 LOW (`verifier-console.ts:225`; the `:102-106` spread trap; BD2 (A)'s record label; the v2-population note; ledger `2026-10-13f` paraphrased `2026-10-13e` in quote marks — corrected in `2026-10-13g`). |
| 2026-10-13 | 3.3 | ⭐ ERRATUM `2026-10-13-329` (author-commit) after a fresh-context re-validate of v3.2: `-328` recorded Q1 C WITHOUT its condition ⇒ the Pariwar Admin sees the number only for a *"Yes"* to the NEW words, a v2 *"Yes"* stays with today's set; the new words ship as questionnaire `peer_mesh.v3` (v2 historical; a NEW copy key — ⛔ never an in-place edit) with a `callbackAudience` property; `-328` R1 withdrawn; the Super Admin sees the number for TEXTED neighbours only, whatever the answer (BigDev's reading, ⛔ not Panel words); `callbackMobile: 'on_yes' \| 'always'` → `callbackViewer` with four ordered rules; `callbackBasis` on the wire and a basis-aware admin label; `matchingGrantRole`'s real signature; Task 3c rewritten (v3 mint, red-by-design sweep of ~60 v2 test refs); STATUS / BD heading / Task 0.3–0.5 / Task 3.4 / Trap 7 made current. ⚠ v3.2's row says *"(BigDev's reading confirmed)"* — that is BigDev's reading of *"no explicit permission is required"*, ⛔ not Panel words (`-329` decision 4). A second re-validate (before commit) fixed: Task 3.3's stale option; `-329` decision 5 (d) (the four `-328` Consequence 1 bullets) and its Status / labels; the note's ruling block pointer; the v3 test traps (`questionnaires.test.ts:105-106`); 6.27c's forward line; fail-closed edges; the fixture list. |
| 2026-10-13 | 3.2 | ⭐ The Panel RULED (`2026-10-13-328`, `c1900b89`, Trustee-ratified): the question becomes *"May the Admin phone you about this?"*; the number is shown on a *"Yes"* to the District Admin, the district's verifiers and the Pariwar Admin, and to the Super Admin on any answer (BigDev's reading confirmed); built here (BigDev: fold into 6.27b). `-327` decision 1's withhold superseded: `callbackMobile: 'on_yes' \| 'always'` (`'always'` only on a `super_admin` match — the console changes for the Super Admin only); `admin_claim.peer_callback_mobile_shown` reinstated (locator `claim:<id>:ping:<id>`, context `basis`); NEW AC11 + Task 3c (the en / hi words, `PANEL_RATIFIED_QUESTIONNAIRE_DECISIONS` + `approvedBy`, the sweep). BD4 untouched. |
| 2026-10-13 | 3.1 | ⭐ VALIDATED (four fresh-context verifiers, ⛔ no code moved since `560369a7`). Governance: BD2 (B) SUPERSEDED by `-327` (`f65fe069`; `-326` in part) — the call-back number WITHHELD on PM24's panel (a required `callbackMobile: 'withhold'` assembler option; ⛔ no showing event) and the consent question ROUTED to the Panel (note written, ⛔ not sent) — v3.0's §0 line for BD2 marked wrong, ⛔ not deleted; NEW BD4 (unconditional: a hidden actor cannot approve at any of nine approving writers; ONE neutral 409 checked before the warnings read) + AC10 + Task 4b + Policy meaning P3. Found: BF17 (PM24's fourth arm — the cycle-freeze escalation resolution), BF18 (a routing outlives a denial ⇒ the R9 arm needs `R9_OUTCOME_FROM_STATES`), BF19 (display filter vs the writers' all-keys snapshot), BF20 (the assembler returns the internal section ⇒ extract the console's wire mapping), BF21 (any actor can be an inspector ⇒ PM25 (c) quoted verbatim; the four hosts' summary filtered), BF22 (the erased-sentinel deferred item's trigger fires — re-deferred). Fixed: Task 1.5's source scan was red on Task 4.2's own call ⇒ an allowlist; AC4 drops the unreachable escalation-resolution late leg and adds the R9 voters' revise; AC5 (d) rebuilt without the default inspection, (c′)/(e′) added, red-checks (c)/(e) that could never go red replaced and one term recorded unobservable; `reviseBlocked` ⛔ never from filtered keys; `ownVisitPending` on the console section; the disclosure on the `NomineeNameCheckDisclosure` model (no focus refetch, forget on close, `NonPresent` words, a 404 line, R9 mount outside its three gates, ⛔ not on the voted bucket); the shipped constants / `isCorrectionClaimHeld` / real `hasPermission` + `requirePermissionHook(deps, …)` signatures; `memberName`'s read named; `request.scopeTx`; route registration; the audit locator lower-cased and context hashed; Task 0.2's THREE appended lines verbatim from `-326`; `-310` CF2 and `-279` A4 cited; the fence (JSDoc only, `valueCiphertext`, a teeth line, the `toLowerCase() ===` pattern); `deathDateWindow` for the index fixture; `savePeerAnswer`'s prerequisites and the concurrency-spec precedent; the fixture split; the `warningFlag` fixtures named; cite drift (`:364`, `:340-384`, `:142-160`, `:165`, `:85-88`, `PENDING_SCAN_CAP`'s home, forced-pagination's path, the console's `:326`). |
| 2026-10-13 | 3.0 | ⭐ RE-DERIVED for dev against `main` `560369a7` (6.27a `done`, merged): every code cite re-read; FOUND BF1–BF16 (the vocabulary leaf, ⛔ no ciphertext fence yet, the claim index, erasure's effect on a date key, the view carries ⛔ no `answer_id`, the four hosts and the 1,500-card page, `PeerMeshView` private, the strip's five leaking fields, the queue's consumer and refinement, the stale comments, a re-review keeps a key's subject, the keys re-verified, ONE escalation definition, the call-back consent names the District Admin); BD1–BD3 ANSWERED by BigDev in session — BD1 A (`-308`'s source line handed off to row 6-36 through the shared view), BD2 B (the call-back number SHOWN on PM24's panel on a *"Yes"*, audited — on BigDev's signup-consent reading, recorded with its gap), BD3 A ("changed N times" kept and recorded) — committed as `2026-10-13-326` (`7867314b`); Task 0 (governance first); ACs sharpened (AC4 names `-324` A; AC5 legs (a)–(e); AC6's 403 vs 404; AC7's five fields; AC8's `null` for an answer newer than the read); Tasks 1–5 expanded with file:line, red-checks and the index-fixture trap; Policy meaning; Dev Notes. ⛔ No PM, ruling or AC intent moved. Status `backlog` → `ready-for-dev`. |
| 2026-10-10 | 2.5 | Round 6: Task 2's queue disjunct needs ⛔ no window term (its scan states + R9 arm already equal the window) — the v2.4 wording withdrawn. |
| 2026-10-10 | 2.4 | Round 5: Task 2's queue disjunct reads the answer window through 6.27a's `answerWindowSql` (PM8's reader list includes it). |
| 2026-10-10 | 2.3 | Round 4: change-log row only (6.27a's set-based `answerWindowSql` is what 6.27b's queue reads for the window). |
| 2026-10-10 | 2.2 | Round-3 validate: no change to this part's scope; the shared record (6.27a v2.2) scopes the seven-key rule to `peer_mesh` from v2, extracts the answer window, and records `has_died` as neighbour-only in `COMPARABLE_QUESTION_KEYS`. |
| 2026-10-10 | 2.1 | Round-2 validate: PM13's per-answer warning flags (and their `null` failure leg) are OWNED here — AC8 + Task 3b (they were handed to b by 6.27a but had ⛔ no AC / Task); *"no FULL visit"* for the blind-first filter; ANY current key makes the District Admin's approval unrevisable (F20); PM24's audit via `emitAuthAudit`, the escalation named, the state-gating coarseness recorded; ACs renumbered (AC9 = gates). |
| 2026-10-10 | 1.0 | Cut from Story 6.27 v2.0 (`2026-10-10-305` §2 item 1): PM9, PM10, PM24, PM25 (c)'s kinds half. |
