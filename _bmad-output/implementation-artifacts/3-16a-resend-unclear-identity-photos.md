---
baseline_commit: cd8cfe71
---

<!--
PINNED (authoring): `cd8cfe71` = `origin/main` (`git fetch origin` 2026-12-02, at authoring — "fix(domain): order the
shepherd-assign spec's event read by event_version"). Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/3-16a-resend-unclear-photos`, branch `story/3-16a-resend-unclear-identity-photos`
(created off `origin/main` by `git worktree add -b`; its upstream is `origin/main` — push the FIRST time with an explicit refspec,
[[project_story_branch_upstream_is_main]]). The main checkout was NOT switched ([[feedback_shared_tree_branch_switch]]): at authoring
`ListAgents` showed one other session (busy, in the main checkout); no branch named `*3-16a*` existed on any ref.
Every `apps/` / `packages/` claim below was traced at `cd8cfe71` on 2026-12-02 by two read-only research passes (Story 3.16's code as
built; the governance trail) and the load-bearing ones re-read by hand: the one-submitted index and the set guard in `0223`, the member
`gate()` and `submit` in `kyc-documents/handlers.ts`, `readSubmittedIdentityDocumentSet`, `routeStateProblem` and the death lock in
`recordIdentityValidation`, the admin's `isPhotosChanged`, the destroy act's body and reach, the notice card, the locale lines,
`markIdentityDocumentsForMemberExit`, and decisions `-531` / `-532` in full. Re-locate by FUNCTION, not by line number — line numbers rot.
VALIDATED v1.1 (2026-12-02): the pin is an ancestor of HEAD and `origin/main` was still `cd8cfe71` (⛔ code moved); three read-only
verifiers (code claims, governance, design) re-traced every F / DL / AC claim at the pin; each critical finding was re-read in the repo
before it was applied (see the Change Log).

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`):
- THAT a person whose photos were unreadable may send them again, once or more, a meeting staying open, is the Panel's and is RULED
  (`2026-11-29-531` Q1 (b) B). WHERE it is built is BigDev's and is answered (row `3-16a`, `-532` item 12).
- ⭐ FIVE questions this story meets are the Panel's and are NOT ruled — each is what a member is TOLD, what the Trust HOLDS, or
  who may use a ratified route:
  - PQ1 — the new "how" line for "the photos could not be read", the words on its new button, and the re-send's Submit label.
    `-531` Q1 (b) B's own cost, as put and accepted: *"The "how" line changes and comes back to you."* Promised; roster Row 61 (a)
    holds it.
  - PQ2 — what the Home card says while new photos wait for staff. Today the card would go on saying "could not be read" after the
    person has sent new photos (F9). Whatever it says (or stops saying) is a change to what a member is told.
  - PQ3 — whether a person is told when staff delete an EARLIER set's Aadhaar photo while a check is still awaited. The 3.16 note told
    the Panel *"When the person is awaiting a check, they are told through Q1 (a)'s second line. Outside a check, nothing tells them
    today."*, and `-531` Q1 (c) A rules only *"outside a check"*. Telling a re-sending member nothing NARROWS what the Panel was told
    ⇒ the Panel's (who is told is never a told line — [[feedback_told_line_must_not_carry_panel_choice]]).
  - PQ4 — photos taken for a re-send but never sent, by a person who has ALREADY JOINED: deleted after 30 days (the sweep as built)?
    `-531` Q2 (the question: *"someone who never finishes joining"*) A covers those and *"Unused photos of someone who joined another
    way"*, ⛔ this group; `-502`
    item 3 keeps a member's copies *"While the person is a member"*. What the Trust holds is the Panel's (`-531`'s own §0).
  - PQ5 — whether the re-send closes where the Trust makes DigiLocker compulsory for a group (the fallback switch). `-531` Q1 (b) B
    gave the re-send with ⛔ cohort exception; the switch over the photos route itself is the AUTHOR's (`-532` item 6: *"the
    documents flow inside `kyc.tsx` behind the same fallback seam"*), and the 3.16 note never told the Panel of it. Closing a ruled
    route for a group NARROWS it ⇒ the Panel's (the template's §0: a ratified clause *"narrowed"*).
  All five go in ONE note (Task 0.5). The template's §0 test was applied to each: stripped of citations, each is "what do we tell a
  teacher about their own identity photos, how long do we keep them, or who may send them again" — the Panel's.
- ⭐⭐ RULED 2026-12-02 — `2026-12-02-547` (Trustee-ratified, DR + KB): Q1 A, Q2 B, Q3 A, Q4 A, Q5 A — all our suggestions. The
  options below are kept as they were put.
- ⭐ Everything else here is the BUILD's (stored copies, the schema, the staff screens, the routes, the camera reuse). Staff-only words
  are the author's (`-534`'s §0 and `-529`'s precedent). THREE build choices are put to BigDev at Task 0.2 (O1, O2, O5; O3 became PQ5,
  O4 became PQ3). O1 (B) would MOVE a further question to the Panel; that is said beside it.

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS — ⛔ claimed by this file. Read at the pin across EVERY ref (`git for-each-ref refs/heads refs/remotes`) on 2026-12-02: the
decision log's newest is `-545` (so `-546` is next IF still free); the migration journal's top is `0227` (so `0228`); the ledger's newest
letter is `2026-12-02p` (this story's own create commit — so `q` next); the roster's highest row is 63 (this story adds ⛔ row — Row 61 (a) and (i) already hold it);
`PERMISSION_CATALOG_VERSION` / `SEED_PERMISSION_KEYS` unchanged (this story adds ⛔ permission key). At validate v1.1 (2026-12-02) `origin/main` had moved to `998e0cb4`: two
test-only commits (announcement-channel specs) touching ⛔ path this story cites and ⛔ migration. Task 0.1 re-reads every one across
every ref AND every worktree (`.claude/worktrees/*`) immediately before use, and again before each commit
([[feedback_story_validate_footguns]] #70 (f)).
-->

# Story 3.16a: A Person Whose ID Photos Were Too Unclear to Check Can Send Them Again

Status: done

## Story

As a member whose identity photos staff could not read,
I want to take and send new photos from my phone, as often as I need to, while a meeting with staff stays open to me,
so that I can finish the identity check without a meeting.

## The rulings and records this story builds on

| Id / record | Type | What it settles for this story |
|---|---|---|
| `2026-11-29-531` Q1 (b) B | ⭐⭐ Trustee-ratified (DR + KB) | *"The person may send the photos again (our suggestion), once or more; a meeting stays open as well."* — cost as put, accepted: *"New work to build; an impostor whose forged card was too blurry gets another try (they learn only that it was unclear, which they already knew). The "how" line changes and comes back to you."* ⇒ PQ1. |
| `-531` Q1 (a) | ⭐⭐ Trustee-ratified | The reason line *"Reason: the photos you sent could not be read clearly."* / *"कारण: आपकी भेजी गई फ़ोटो साफ़ पढ़ी नहीं जा सकीं।"* — approved; ⛔ changed here. |
| `-531` Q1 (c) A | ⭐⭐ Trustee-ratified | Heading: *"⛔ MESSAGE WHEN STAFF DELETE AN AADHAAR PHOTO OUTSIDE A CHECK"*. The note told the Panel *"When the person is awaiting a check, they are told through Q1 (a)'s second line. Outside a check, nothing tells them today."* A re-sending member is still awaiting a check ⇒ deleting an EARLIER set's Aadhaar while they wait is ⛔ covered by A ⇒ PQ3. |
| `-531` Q2 A, Q3 A, Q4 A, Q5 A | ⭐⭐ Trustee-ratified | Q2 (the question: the photos of *"someone who never finishes joining"*) A: 30 days, and *"Unused photos of someone who joined another way"* (⛔ a joined member's never-sent re-send draft ⇒ PQ4); Q3 A a terminated member's photos kept as for a member; Q4 A the Aadhaar exception after a death report; Q5 A the download lists every photo. |
| `2026-11-25-502` item 2 (Follow-up Q1 E), item 3 (Q4 B) as superseded in part by `-531`, item 4 (Q2 C) | ⭐⭐ Trustee-ratified | E (uploaded photos, a meeting as fallback); copies kept *"While the person is a member"* (`-531` supersedes item 3 in part: the Aadhaar after a death report) — the authority for keeping an earlier set (O1 (A)); Q2 C *"the member is also told the reason staff recorded"* — PQ2 A and B each stop showing that reason. |
| `2026-11-26-508` items 1, 2, 3 | ⭐⭐ Trustee-ratified | Item 1 (Q1 A): *"Both ways: "Staff may phone you to arrange it, or you can ask for help here." …"*; item 2 (Q2 (ii)): a "how" line PER REASON, *"the photo and no-ID reasons keep the line in (i)"*; item 3: the words approved, by reading. ⇒ PQ1's draft keeps item 1's tail for this photo reason. |
| `2026-12-02-547` Q1 A, Q2 B, Q3 A, Q4 A, Q5 A | ⭐⭐ Trustee-ratified (DR + KB) | THIS story's note, ruled: the new how line, its button and the send label approved as written (PQ1); the card while new photos wait says *"We have your new photos. Staff will check them."* (PQ2); an OLDER set's Aadhaar deleted during a check ⇒ told nothing (PQ3); never-sent re-send photos deleted after 30 days (PQ4); the re-send closed under the DigiLocker-only switch (PQ5). Consequence 1: `-532` item 9 AMENDED by name through `-546` item 7 (d) A. |
| `-508` Consequence 1 | The author's consequence inside the Trustee-ratified `-508` (*"Consequences (the author's, ⛔ ratified)"*) | *"a later change to any approved line is a new Panel question."* — the author's; the RATIFIED basis for PQ1 is `-531` Q1 (b) B's cost line above. |
| `2026-11-29-532` items 2, 9, 11, 12 | Author-commit | The values' authority (each on its own, ⛔ `-210` cl.2); DL8a staff reach; DL10 "the member is told"; ⭐ item 12 mints THIS row: *"a second submitted set, uploads by a member already joined, a fresh review"*. |
| `2026-11-30-534` item 1 (b) | Author-commit | The staff line `uploads.reviewPhotosChanged` — *"The photos changed while you were reading, so nothing was saved. The page now shows what is still held."* — approved verbatim; DL6 reuses it, ⛔ a new word. |
| `deferred-work.md` 3.16-W5 | Carried | *"a re-send after a destroy or an unreadable photo is not constructible. … which must supersede or replace the submitted set. Owner: row 3-16a. Trigger: that row's create-story."* — ⭐ FIRED by this file; to be "Closed by" the commit that meets AC 2 / AC 5 (the "destroy" half: "not addressed" — no ruling covers a re-send after a deletion; widening it is the Panel's — see "What this story does NOT do"). |
| `deferred-work.md` 3.16-DL11a | Carried | Owner row `3-16a`; *"open until `3-16a` is built"*. |
| Roster Row 61 (a), (i) | Go-live | (a) *"the new "how" line for "the photos could not be read" … approved by the Panel in English and Hindi"*; (i) *"row `3-16a-resend-unclear-identity-photos` on `main`"*. |
| `epics.md` Story 3.16a (stub) | Brief | *"⛔ Re-send after any other reason"*; *"the earlier set kept or deleted as Story 3.16's retention says"*; *"approved by the Panel BEFORE it is used"*. |

## 📜 Policy meaning (AI-10-1)

⭐ **This story INTRODUCES a predicate that gates a member's access to a route to identity confirmation** (DL3's
`identityDocumentResendIneligibility`), and confirmation decides whether the family's claim waits for an identity check after a death
(Story 6.39's identity half reads `trustee_verified`). It does ⛔ change who counts as confirmed, ⛔ the N1a map, ⛔ 3.13's "awaiting a
check" rule, ⛔ 6.39's reading.

**In the member's words (ONE sentence):** *"If staff could not read the photos you sent, you can take new photos and send them from
your phone — as many times as you need, one set at a time while staff check the last one — or show an original photo ID to staff
instead; if staff could not confirm you for any other reason, sending new photos is not offered and showing your ID to staff is the
way."*

**Checked against the Niyamavali:** §2.1 (b) makes identity verification (KYC) a condition of membership and names ⛔ method — ⛔ conflict
(read 2026-12-02 in the main checkout's git-ignored copy; section number cited only — [[project_legal_corpus_private_repo_split]]).
⚠ The Niyamavali is a rulebook, ⛔ a ratified spec ([[feedback_niyamavali_rulebook_not_spec]]); the check is recorded, ⛔ a blocker.

**Deliberately NOT in that sentence (each is the build's, another row's, or an open Panel question):** a suspended member may re-send exactly as they may be
checked (3.13's rule admits `suspended`, ⛔ `terminated` — DL3 reuses it, ⛔ a copy); the Trust's DigiLocker-only switch, when ON for a
cohort, closes the re-send as it closes the photos route (PQ5 A — ruled, `-547` item 5); a person still joining (`pending-kyc`) uses
Story 3.16's flow, ⛔ this one.

⚠ **If BigDev's answers at Task 0.2 change any of O1, O2 or O5, Task 0.3 re-writes this sentence to match BEFORE the author-commit**
([[feedback_story_validate_footguns]] #67 (e)). ⚠ The sentence assumed PQ1 A or B (a button exists); the Panel ruled A (`-547`) ⇒ it stands as written.

## ⭐ THE INVARIANTS

- **I1 — one CURRENT submitted set per member.** At most one submitted set with `superseded_at IS NULL` per member, by a unique index;
  an earlier set is marked superseded in the SAME transaction that stamps the new one, supersede FIRST (a non-deferrable index).
- **I2 — the re-send never touches the member's lifecycle or typed identity.** ⛔ `member.kyc_manual_fallback`, ⛔ any member event, ⛔
  `upsertMemberKycProfile`; `verification_strength` stays `documents_uploaded`, `trustee_verified` stays `false`, name and date of
  birth stay as typed at joining.
- **I3 — ONE rule for "may re-send".** One pure function in `packages/domain/src/member/identity-validation.ts` (beside 3.13's rule —
  ⛔ in `kyc/`, which `identity-validation.ts` already imports: a runtime import cycle), called by every member route, by the notice
  read, by the staff queue's signal and by the staff detail — ⛔ a second copy anywhere. It calls 3.13's `identityValidationIneligibility` (⛔ re-implements
  it).
- **I4 — a staff decision lands only on the photos staff saw.** The documents-review act names the set it reviewed; a different current
  set refuses with the existing "photos changed" answer.
- **I5 — the signup path is byte-for-byte unchanged in behaviour** for a `pending-kyc` person, and every refusal a non-`pending-kyc`
  person got before still comes back with the SAME code (`kyc.not_pending`) unless DL3 admits them.
- **I6 — the intake lock FIRST** (`claim.lockAndReadDeathReport`, the same advisory lock 3.13's writer takes at its step (1)) on every
  re-send write, THEN the unbounded re-read of every fact DL3 needs ([[feedback_story_validate_footguns]] #74 (a)).
- **I7 — no member word before the Panel's.** The PQ1 / PQ2 lines enter the locale files only after the ruling, as ruled, both
  languages; the PQ3 / PQ4 / PQ5 behaviours are built as ruled; until all five are ruled the story cannot move to `review`. ALL FIVE
  RULED 2026-12-02 (`-547`).

## Found facts (traced at `cd8cfe71`, 2026-12-02)

- **F1 — the index that makes W5.** `packages/domain/migrations/0223_member-identity-documents.sql`:
  `member_identity_document_sets_one_submitted_per_member_uq … ("member_id") WHERE submitted_at IS NOT NULL` (beside
  `…_one_open_per_member_uq … WHERE submitted_at IS NULL`). The table has `set_id, pariwar_id, member_id, created_at, submitted_at` —
  ⛔ status column, ⛔ link to a validation. Grants: `SELECT, INSERT` and `UPDATE ("submitted_at")` only. The guard
  `member_identity_document_sets_reject_mutation()` freezes the four identity columns, makes the submit one-way (*"a submitted set is
  never re-stamped or re-opened"*), refuses DELETE except by cascade and TRUNCATE. Its header states the assumption this story breaks:
  *"Only a submit moves the person out of `pending-kyc`, so a second submitted set cannot arise today."*
- **F2 — the member gate.** `apps/api/src/modules/kyc-documents/handlers.ts`, `gate()`: the manual-fallback seam
  (`isManualFallbackEnabled`, inverted polarity, takes `memberState` as a cohort dimension) → 409 `kyc.manual_fallback_disabled`; then
  `state !== 'pending-kyc'` → 409 `kyc.not_pending`; then a DigiLocker profile → 409 `kyc.digilocker_profile_exists`. Consent, upload
  and submit run `lockIntake` (= `claim.lockAndReadDeathReport`, 409 `kyc_documents.not_available` on a death report) then `gate()`;
  upload ALSO runs an unlocked pre-check `gate()` first. ⚠ `status` calls `gate()` with ⛔ intake lock, so it has never answered the
  death code. `gate()` reads the lifecycle state only (⛔ overlays). The seam is `apps/api/src/modules/kyc/manual-fallback-seam.ts`
  (`isManualFallbackEnabled(deps, tx, { pariwarId, memberState, … })`) — it needs `AppDeps`, so ⛔ `packages/domain` code can call it.
  None of the four routes is in `openapi/v1.yaml`: each is a Fastify route schema in `kyc-documents/routes.ts` with
  `preHandler: [memberSession]`; consent, upload and submit also carry `config: { rateLimit: memberWrite }` (status has the member
  session only). The CODES map: `incomplete: 'kyc_documents.incomplete'`
  (⛔ `kyc.incomplete`), thrown as `ConflictError('Send all three photos first', CODES.incomplete, { missing })`.
- **F3 — the signup submit.** Same file, `submit`: `submitIdentityDocumentSet` (stamps `submitted_at = clock_timestamp()` where it is
  null), then `upsertMemberKycProfile` with the body's NEW name and date of birth (its ON CONFLICT overwrites every column —
  `packages/domain/src/kyc/profile-write.ts`), then projects `member.kyc_manual_fallback` `pending-kyc → pending-fee` (hard-coded).
  A second submitted set raises 23505 inside `submitIdentityDocumentSet`'s UPDATE; ⛔ mapping catches it (only the state gate keeps it
  unreachable today).
- **F4 — "the" submitted set is read unordered.** `packages/domain/src/kyc/identity-documents.ts`, `readSubmittedIdentityDocumentSet`:
  `WHERE submitted_at IS NOT NULL … .limit(1)` with ⛔ ORDER BY. FOUR callers (`git grep -n "readSubmittedIdentityDocumentSet(" --
  apps packages ':!*tests*'`): `routeStateProblem` (3.13's writer, `identity-validation.ts`), and in
  `apps/api/src/modules/identity-checks/handlers.ts` the staff detail (`getDetail`), the signed photo link (`getDocumentLink` by
  `documentId`, searching that one set) and the destroy act (`postAadhaarDestroy`). With two submitted sets each would pick one
  arbitrarily. RAW-SQL readers of submitted sets (⛔ callers): `routeStateProblem`'s `destroy` EXISTS, the queue's `documents_held`
  EXISTS (`listIdentityCheckQueuePage`), the sweep's `signup_not_finished` selection and `sweepMarkIdentityDocumentSet`'s facts.
- **F5 — after "could not be read" the member is still awaited and the old set still reviewable.** `recordIdentityValidation`
  (`identity-validation.ts`): (1) the death lock FIRST; (3a) `routeStateProblem` — for `uploaded_documents`, strength
  `documents_uploaded` AND the submitted set holds every kind; (4) supersede the live row (`re_checked`) and insert; only `confirmed`
  flips `trusteeVerified`. "Awaited" = `identityValidationIneligibility(facts) === null`: a KYC row; a staff-checkable strength; ⛔
  verified; state in `IDENTITY_VALIDATION_ELIGIBLE_STATES` (`['lock-in','pending-valid']`); ⛔ `terminated` (an overlay; `suspended`
  is a moderation overlay 3.13 does ⛔ refuse). `documents_unreadable` is in `IDENTITY_VALIDATION_UPLOAD_REVIEW_REASONS` (domain) /
  `IDENTITY_CHECK_UPLOAD_REVIEW_REASONS` (contracts) with `details_do_not_match` and `photo_does_not_match`; the `0223`-rebuilt CHECK
  ties it to `evidence_kind = 'uploaded_documents'`. Both stamps are `clock_timestamp()` (code review R3-P13). The writer takes the
  intake lock FIRST, before `routeStateProblem` reads the set ⇒ a staff save and a re-send serialise.
  `RecordIdentityValidationInput` carries ⛔ set id; `postDocumentsReview` builds the act from `outcome` / `not_confirmed_reason` /
  `note` only.
- **F6 — the "photos changed" refusal cannot see a NEW set.** `IdentityCheckDocumentsReviewRequest` (`packages/contracts/src/members/
  identity-check.ts`) is `{ outcome, not_confirmed_reason?, note? }` — ⛔ set id. The admin's `isPhotosChanged`
  (`apps/admin/src/modules/identity-checks/hooks.ts`) matches ANY `400 identity_validation.invalid_shape` — raised when the submitted
  set no longer holds every kind, and also by the handler's `routeShapeProblem`, an empty actor display name and "this member did not
  send photos". ⇒ once a member can send a NEW complete set, a staff decision made while looking at the OLD photos would land on the
  new ones (I4). `packages/domain/tests/member/identity-validation-shape-messages.test.ts` scans `identity-validation.ts`'s code
  strings for the no-entry glyph (U+26D4).
- **F7 — the destroy act names no photo.** `IdentityCheckAadhaarDestroyRequest = { note }`; `postAadhaarDestroy` destroys the held
  Aadhaar copy of "the" submitted set (F4), applies DL8a's `identityDocumentAccessIneligibility`, writes 3.13's record (`route:
  'destroy'`, reason `aadhaar_number_visible`) only while the member is awaited and no death report stands; else ⛔ record (`-531` Q1 (c)
  A). `routeStateProblem`'s `destroy` branch is an EXISTS over every submitted set — it already tolerates more than one. DL8a's rule
  refuses only `anonymized`, or a non-Aadhaar copy under a death report ⇒ an earlier set's Aadhaar stays destroyable after the member
  is confirmed (⛔ backstop gap). The idempotency key is `identity_validation.aadhaar_destroy:${p}:${member}:${actor}:${key}` —
  ⛔ document id.
- **F8 — the staff queue has no "new photos" signal.** `listIdentityCheckQueuePage` (`identity-validation.ts`): listed when state is
  eligible, strength staff-checkable, `trustee_verified = false`, ⛔ terminated, ⛔ standing death report; `documents_held` (any submitted
  set holds a copy, superseded sets included once they exist) drives `route: 'documents' | 'typed'`; `attempt_count` counts every
  validation row.
- **F9 — the card would keep saying "could not be read" after a re-send.** `readMemberIdentityCheckNotice` (`identity-validation.ts`)
  returns `{ reason }` while the live row is `not_confirmed`, the member is awaited and no death report stands; served at `GET
  /api/v1/member/identity-check-notice` (`apps/api/src/modules/member-home/`); contract
  `MemberIdentityCheckNoticeResponse = { notice: MemberIdentityCheckNotice.nullable() }.strict()`
  (`packages/contracts/src/members/identity-check-notice.ts`). The card `apps/mobile/components/identity-check/IdentityCheckNoticeCard.tsx`
  is ONE button (3.13a DL10) that opens `/(helpdesk)/new` with `kyc-trouble`; its label is `title. reason how action`. The hook
  (`apps/mobile/components/identity-check/useIdentityCheckNoticeQuery.ts`; `identityCheckNoticeReason` returns the reason only)
  re-reads on focus and foreground with `gcTime: 0` / `staleTime: 0`. The api-client (`packages/api-client/src/index.ts`) parses the
  notice with the `.strict()` schema. `apps/api/src/modules/member-home/handlers.ts` maps the field by hand:
  `{ notice: notice === null ? null : { reason: notice.reason } }`; the contract's header says the wire carries the closed reason code
  ONLY. The read's live-row select names `outcome` + `not_confirmed_reason` only (its doc comment says so).
- **F10 — the reason → "how" map.** `apps/mobile/components/identity-check/identity-check-notice-keys.ts`:
  `IDENTITY_CHECK_HOW_KEY_BY_REASON` maps `documents_unreadable` → `identity_check.notice.how` (the meeting line), with the comment
  *"'Could not be read' changes with row `3-16a` … its new how-line goes back to the Panel first."*; pinned LITERALLY by
  `apps/mobile/tests/unit/identity-check-notice-copy.test.ts`. Words: `packages/i18n/locales/{en,hi}/common.json`, the
  `identity_check.notice.*` block (title, six reason lines, `how`, `how_not_reached`, `how_details`, `ask_help`).
- **F11 — the photos flow is reachable only while joining, and treats `kyc.not_pending` as "done".** `apps/mobile/app/(signup)/kyc.tsx`
  hosts `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx` (steps: `loading → consent → pan_card → aadhaar_masked
  (gated) → selfie → details → review`; props `onUseTypedRoute`, `onSubmitted`). On a `kyc.not_pending` answer to the status read,
  consent, upload or submit the flow calls `onSubmitted()` (*"they are already past every step"*). ⛔ route from Home or a tab reaches it.
  Captures live in `Paths.cache/identity-documents/`, deleted after upload / retake / unmount, and swept at start-up
  (`sweepIdentityDocumentCaches`, called from `apps/mobile/app/_layout.tsx`). Sites a "skip the details step" must touch:
  `nextStep` returns `'details'` after the last capture AND on resume; the hardware Back on the review does `setStep('details')`; the
  review (`DetailsAndReview.tsx`) renders the typed name and date rows and labels Submit `kyc.manual_submit` (*"Submit my details"*);
  its `submit()` catches ANY throw from `onSubmit` and shows `kyc_documents.upload_failed` with a retry, except what the flow's
  `onSubmit` handles first: `kyc.not_pending` (⇒ `onSubmitted`), `kyc_documents.consent_required` (⇒ consent) and
  `kyc_documents.incomplete` (⇒ capture). `CaptureStep.tsx` passes up only `kyc_documents.consent_required` and
  `kyc.not_pending`; every other code (incl. the death code and `kyc.manual_fallback_disabled`) shows the retry line; an upload timeout
  retries the same photo under the same key. The typed-route link `kyc_documents.consent_alternative_link` shows on FIVE surfaces:
  consent, the camera-denied screen, two capture refusals, and the review's failure; `ConsentStep`'s `onUseTypedRoute` prop and
  `IdentityDocumentsFlowProps.onUseTypedRoute` are REQUIRED; the consent screen also shows `kyc_documents.consent_alternative`
  (*"You can type your details instead …"* — false for a joined member). The Back lock is hardware-only (`BackHandler`); the signup
  host hides the header (`(signup)/_layout.tsx`: `headerShown: false`). The flow's `api` prop is a `Pick` of
  `kycDocumentsStatus | kycDocumentsConsent | kycDocumentUpload | kycDocumentsSubmit`.
- **F12 — consent is reused.** `consent` reuses an open `identity_document_storage` consent of the CURRENT version (⛔ new row); every
  upload re-checks it.
- **F13 — retention as built.** The sweep (`apps/jobs/src/identity-document-sweep.ts` → `identity-documents.ts`):
  `draft_abandoned` = an UNSUBMITTED set whose newest copy is over 30 days old, in ANY member state (`-532` item 8's *"any unsubmitted
  draft in any state"* — author text, written when no joined member could have a draft) ⇒ an abandoned re-send draft of a JOINED
  member is deleted after 30 days. `-531` Q2 A did not name this group; the Panel RULED it (PQ4 A, `-547` item 4): deleted after 30 days, as built. The sweep
  marks the copies and leaves the open set row; the next upload reuses it (`readOpenIdentityDocumentSetId`). `signup_not_finished` = a
  submitted set of a `pending-fee` person over 30 days (⇒ never a joined member's). `markIdentityDocumentsForMemberExit` marks EVERY
  held copy of the member (any set) on withdrawal / erasure; ⛔ erasure path UPDATEs the sets table.
- **F14 — the download lists every copy.** `packages/domain/src/data-export/assemble.ts` (the identity-documents section): `{ kind,
  capturedAt, status, destroyedReason }` per copy, oldest first, ⛔ set grouping — an earlier set's photos are listed as `held`.
- **F15 — 6.39 never reads the sets or the validations.** `packages/domain/src/claim/membership-check-approval.ts`
  (`membershipCheckKycRoute`, `isIdentityCheckRequired`, `readDeceasedKycStanding`) reads `verification_strength` and `trustee_verified`
  only ⇒ unaffected (I2 keeps both).
- **F16 — fences, gates and pins this story meets.**
  - `apps/api/tests/unit/identity-documents-fence.test.ts`: pins every caller of the mark functions; `SETS_WRITE` allows writes to the
    sets table ONLY in `packages/domain/src/kyc/identity-documents.ts`; `STORAGE_REACHERS` lists `kyc-documents/handlers.ts`.
  - `packages/domain/tests/kyc/identity-documents-migration-text.test.ts`: `0222`'s enum values one appearance each.
  - `packages/domain/tests/integration/rls/member-identity-documents-policy-regression.spec.ts`: pins the sets table's UPDATE columns
    `['submitted_at']`, the 23505 constraint name `member_identity_document_sets_one_submitted_per_member_uq`, and the guard's RAISE
    messages by regex (*"member_identity_document_sets is append-only — only the submit stamp may change"*, *"… submit is
    one-way"*, *"… a set is never deleted"* — each with an em dash).
  - `apps/mobile/tests/unit/identity-documents-import-fence.test.ts`: seeds `components/identity-documents`, `modules/aadhaar-gate`
    and `app/(signup)/kyc.tsx`.
  - `apps/mobile/tests/unit/identity-check-notice-copy.test.ts`: the map pinned literally, and `identity_check.notice.*` EXACTLY the
    approved key set. `apps/mobile/tests/unit/identity-check-notice-card.test.ts` builds `{ notice: { reason } }` (⛔ `resend`); the
    card reads `q.data` without a parse.
  - 16 exact-equality notice assertions: 12 in `packages/domain/tests/integration/member/identity-check-notice.spec.ts`, 4 in
    `apps/api/tests/integration/member-home/identity-check-notice.spec.ts`; one more in
    `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`
    (`toEqual({ notice: { reason: 'aadhaar_number_visible' } })`); the member-home spec's privacy leg pins the body's keys
    `['notice', 'reason']`; `packages/contracts/tests/members-identity-check-notice.test.ts` parses `{ notice: { reason } }`, and its
    N3 extra-key leg and unknown-reason leg would, once `resend` is required, fail for the MISSING field instead of their own reason.
  - `apps/api/tests/unit/intake-readback-wired.test.ts` pins exactly two `readAfterAmbiguousCommit(` calls in
    `kyc-documents/handlers.ts`. `packages/api-client/tests/kyc-documents-client.test.ts` pins the KYC document paths.
  - The friction-budget gate (`scripts/friction-budget/`, `MEMBER_FACING_PREFIXES = ['apps/mobile/', 'apps/public/']`): any committed
    `apps/mobile/` change needs a `friction-budget.md` row or a disposition, or `ci:local` / `ci.yml` goes red (12.4's 40/41).
- **F20 — the mobile root layout.** `apps/mobile/app/_layout.tsx` registers 15 of 19 groups with
  `<Stack.Screen name="(x)" options={{ headerShown: false }}>`; an unregistered group with its own header shows two headers.
  `dismissTo('/(tabs)')` has a precedent in `(offers)/_layout.tsx`; Home's card re-reads on `useFocusEffect` when Home regains focus.
- **F17 — RBAC.** The review, detail, photo link and destroy routes need `member.validate_identity` (`pariwar_admin`,
  `district_admin`); the queue `member.reveal_mobile_for_identity_check` (also `verifier`, `helpline_operator`). Member routes use the
  member session only.
- **F18 — audit.** `apps/api/src/audit/audit-sink.ts` holds `member_kyc.document_consent_recorded` (compensating chain),
  `member_kyc.document_uploaded` and `member_kyc.documents_submitted` (best effort after COMMIT), and the
  `admin_identity_check.*` family.
- **F19 — migrations.** `packages/domain/migrations/`, journal top `0227`; drizzle snapshots stop at `0020` (`0222`'s header) — a
  migration is HAND-WRITTEN with a hand-added journal entry, ⛔ `drizzle-kit generate`. The migrator applies every pending file in ONE
  transaction ([[feedback_story_validate_footguns]] #75 (b)).

## Build decisions — PROPOSED 2026-12-02 (create-story); answered by BigDev at Task 0.2 and recorded in the author-commit (`-546`); the PQs RULED (`-547`)

- **DL1 — the schema (migration `0228`, hand-written; ⛔ new enum value).**
  (a) `ALTER TABLE member_identity_document_sets ADD COLUMN superseded_at timestamptz NULL` and a CHECK
  `superseded_at IS NULL OR submitted_at IS NOT NULL` (only a submitted set is superseded).
  (b) `DROP INDEX member_identity_document_sets_one_submitted_per_member_uq`; `CREATE UNIQUE INDEX
  member_identity_document_sets_one_current_submitted_per_member_uq ON member_identity_document_sets (member_id) WHERE submitted_at IS
  NOT NULL AND superseded_at IS NULL` (I1).
  ⚠ 2026-12-03: built as `member_identity_document_sets_one_current_per_member_uq` (63-character limit) — see AC 2's dated line.
  (c) `GRANT UPDATE (superseded_at)` to the app role — the same role and form as `0223`'s `submitted_at` grant.
  (d) `CREATE OR REPLACE FUNCTION member_identity_document_sets_reject_mutation()` — EVERY existing rule kept, and every existing
  RAISE message kept BYTE FOR BYTE (the regression spec pins them by regex, F16; each holds an em dash — write the real character,
  ⛔ an escape, and check the added lines, [[project_unicode_escapes_written_raw]]), plus ONE new rule with its OWN new message:
  `superseded_at` may go `NULL → a value` once, only when `submitted_at IS NOT NULL` on both OLD and NEW, and never changes after
  ([[project_append_only_guard_names_erasure_columns]] — a new column needs the FUNCTION replaced, ⛔ just a grant). ⚠ The guard is a
  BEFORE UPDATE trigger, so on an UPDATE it fires BEFORE (a)'s CHECK: an UPDATE superseding an open set is refused by the guard
  (23000, its message); (a)'s CHECK is reachable only through an INSERT (`twt_app` holds INSERT; ⛔ trigger runs on INSERT).
  (e) The drizzle table in `packages/domain/src/schema/member_identity_documents.ts` gains the column and the renamed index.
- **DL2 — "the current set" and "the earlier sets".** All three functions live in `packages/domain/src/kyc/identity-documents.ts`
  (the `SETS_WRITE` fence allows sets-table writes ONLY there, F16).
  (a) `readSubmittedIdentityDocumentSet` gains `superseded_at IS NULL` (its name keeps its meaning: "the set under check").
  (b) NEW `readEarlierIdentityDocumentSets(db, pariwarId, memberId)` — superseded sets, `ORDER BY submitted_at DESC, set_id`, with
  their copies.
  (c) NEW `supersedeAndSubmitIdentityDocumentSet(db, …)`, in this ORDER: read the open draft and check it holds every kind FIRST
  (returns `{ ok: false, missing }` exactly as `submitIdentityDocumentSet` does — before anything is written); refuse `no_current_set`
  if there is no current submitted set (a re-send always follows one); THEN mark the current set `superseded_at = clock_timestamp()`;
  THEN stamp the open draft.
  (d) Per caller (F4): `routeStateProblem` and `getDetail`'s documents read the CURRENT set only; `getDocumentLink` and
  `postAadhaarDestroy` search the current AND the earlier sets (DL7). Raw SQL: the `destroy` EXISTS gains the current-set conjunct
  (DL7 (d), PQ3 A ruled); the queue's `documents_held` stays over EVERY submitted set (an earlier set's held copies are still photos
  the member sent, so the row stays on the documents route); the sweep's two selections need ⛔ change.
- **DL3 — ONE rule for "may re-send" (I3).** `identityDocumentResendIneligibility(facts): null | reason` — pure, in
  `packages/domain/src/member/identity-validation.ts`, beside 3.13's `identityValidationIneligibility`, which it CALLS on the 3.13 facts
  it is given (⛔ copied; ⛔ passed in pre-computed — AC 4's pin is on this call). Facts: the member's lifecycle state and the
  `terminated` overlay (as `recordIdentityValidation` assembles them for 3.13's rule); the KYC profile (strength, DigiLocker, verified);
  the live validation row (`outcome`, `not_confirmed_reason`, `decided_at`); the current set's `submitted_at`; whether a death report
  stands; and `routeClosed: boolean | undefined` — the fallback seam's answer, resolved by the API (F2: the seam needs `AppDeps`) and
  PASSED IN; `undefined` where the caller has none (the queue, which needs only `awaiting_review`). The checks run in THIS ORDER, the
  first that applies wins ([[feedback_story_validate_footguns]] #75 (a)):
  1. `pending-kyc` ⇒ `not_joined`. 2. a standing death report ⇒ `death_reported`. 3. a DigiLocker profile, or strength ≠
  `documents_uploaded` ⇒ `not_documents_route` (BEFORE 3.13's rule, so a DigiLocker member always gets this reason). 4. 3.13's rule
  non-null ⇒ `already_verified` when its reason is the verified one, else `not_awaited`. 5. ⛔ live row, or the live row is not
  `not_confirmed` ⇒ `not_awaited` (a `confirmed` row reaches here only in a pure unit leg — in the database step 4 answers first);
  `not_confirmed` with any reason other than `documents_unreadable` ⇒ `other_reason`. 6. the current set was submitted AFTER the live row was decided ⇒ `awaiting_review`.
  7. `routeClosed === true` ⇒ `route_closed`. 8. else `null`.
  ⭐ Step 6 precedes step 7 on purpose: the switch closes what may be SENT NEXT, ⛔ photos already held — a member who re-sent before
  the switch turned on keeps the "sent" card and staff keep the "New photos to check" signal. The populations:

  | Population | Result |
  |---|---|
  | `pending-kyc` (still joining) | `not_joined` — Story 3.16's flow, ⛔ this one |
  | `pending-fee` (photos sent, joining not finished — ⛔ checked yet) | `not_awaited` (3.13's rule: `state_not_eligible`) |
  | `lock-in` / `pending-valid`, live row `not_confirmed` + `documents_unreadable`, no newer set | ⭐ **`null` — may re-send** |
  | the same, `suspended` | ⭐ `null` (3.13 checks a suspended member) |
  | the same, but the current set was submitted AFTER the live row was decided | `awaiting_review` (one set at a time) — whatever the seam says |
  | live row `not_confirmed` with ANY other reason (incl. `aadhaar_number_visible`, `member_not_reached`, `no_document_shown`) | `other_reason` |
  | no live row (never reviewed) | `not_awaited` (step 5) |
  | verified (incl. a `confirmed` live row — the writer sets both in one transaction) | `already_verified` (step 4) |
  | `terminated`, `active`, any later state | `not_awaited` |
  | a standing death report | `death_reported` (read under the intake lock on writes) |
  | a DigiLocker profile, or strength ≠ `documents_uploaded` | `not_documents_route` |
  | the seam says the photos route is closed for the cohort, ⛔ new photos waiting | `route_closed` (PQ5 A) |
  | the seam answer not supplied (`undefined`) | as if open — only the queue passes none, and it reads only `awaiting_review` |

  "AFTER" is compared IN SQL or on the two `clock_timestamp()` values as read, strictly (`>`) — ⛔ a JS `Date` re-stamp
  ([[project_db_clock_ordering_tests_tie]]).
  ⚠ 2026-12-03 (code review P9): step 3 ALSO answers a member with NO KYC profile at all (`facts.kyc === null` ⇒ `not_documents_route`),
  BEFORE 3.13's `no_kyc` could at step 4 — as built, and pinned by a unit leg (`rule({ kyc: null })`). No wire effect (both reasons are
  409 `kyc.not_pending` on the routes and `resend: null` in the notice) and unreachable for a `lock-in` member, who always has a profile:
  the code stands, this line is the spec catching up.
- **DL4 — the member routes.** `gate()` keeps its order and returns a MODE: (1) the fallback seam closed ⇒ 409
  `kyc.manual_fallback_disabled` FOR EVERYONE, first, exactly as today (so DL3's `route_closed` is never reached through the gate — it
  matters to the notice); (2) `pending-kyc` ⇒ the DigiLocker check as today, then `'signup'`; (3) else DL3 (given `routeClosed: false`,
  and the facts it needs — `gate()` gains the reads of the `terminated` overlay, the live validation row and the current set, the
  same way `recordIdentityValidation` assembles 3.13's facts) `null` ⇒ `'resend'`; (4) else the SAME 409 `kyc.not_pending` as today
  (I5 — a `pending-fee` person who already submitted still gets exactly what 3.16's flow reads as "done"). Consent, status and upload
  accept both modes (the same handlers; upload's unlocked pre-check and its locked check both use the mode). `gate()` reads whether a
  death report stands (an unlocked read; under the lock, the value `lockIntake` already read) and passes it to DL3. Codes for a death
  report on a NON-`pending-kyc` person: consent, submit and resend ⇒ `kyc_documents.not_available` (`lockIntake` throws before
  `gate()`), as today; status AND upload ⇒ `kyc.not_pending` (status takes ⛔ lock; upload's unlocked pre-check `gate()` refuses
  before its lock — F2; DL3's `death_reported` folds into step (4)). A `pending-kyc` person's codes are unchanged (I5). The signup
  `submit` REFUSES `'resend'` mode with `kyc.not_pending` (it would overwrite the typed identity and project a lifecycle event — I2).
  ⭐ NEW `POST /api/v1/member/kyc/documents/resend`: intake lock → `gate()` must be `'resend'` (mode `'signup'` — a `pending-kyc`
  person — ⇒ 409 `kyc.not_pending`; they use Story 3.16's submit) → `supersedeAndSubmitIdentityDocumentSet` (an incomplete draft ⇒ 409 `kyc_documents.incomplete` with `details.missing`,
  the same `ConflictError` as submit) → COMMIT → best-effort audit `member_kyc.documents_resent` (NEW action in `audit-sink.ts`,
  `context: { source: 'documents' }`, ⛔ PII) → `200` with the documents status. ⛔ `upsertMemberKycProfile`, ⛔ `projectMemberState`
  (I2). A 23505 on the new index (cannot arise under the lock — belt) maps to 409 `kyc.not_pending`. Registered like the other four:
  a Fastify route schema `{ body: <empty .strict()>, response: { 200: … } }` in `kyc-documents/routes.ts`, `config: { rateLimit:
  memberWrite }`, `preHandler: [memberSession]` — ⛔ `openapi/v1.yaml` / `emit-openapi.ts` entry (none of the four has one). ⛔
  `Idempotency-Key` (submit has none; a replayed resend is refused `kyc.not_pending` by DL3 step 6). ⛔ ambiguous-COMMIT read-back (⛔
  object store is written) ⇒ `intake-readback-wired.test.ts`'s pin of two stays as is. The api-client gains `kycDocumentsResend`
  beside `kycDocumentsSubmit`.
- **DL5 / O2 — the typed name and date are NOT re-asked.** The re-send skips the flow's `details` step; the profile is untouched (I2).
  The reason is unreadable PHOTOS, and staff compare the photos with what was typed at joining; correcting a typed detail is
  `3.13a-G1`'s gap, ⛔ this row's.
- **DL6 — the staff decision binds to the set (I4).** `IdentityCheckDocumentsReviewRequest` gains a REQUIRED `set_id` (uuid); the
  detail response gains `documents_set_id` and `documents_sent_at` (the current set). In the domain, `RecordIdentityValidationInput`
  becomes discriminated on `route`: `{ route: 'uploaded_documents'; reviewedSetId: string; … }` — REQUIRED by type there, absent on
  `in_person` and `destroy` (so an omitted id cannot silently skip the check). `postDocumentsReview` maps `body.set_id →
  reviewedSetId` into the act `recordAct` passes on. `routeStateProblem` (`uploaded_documents` branch, under the intake lock the writer
  already takes first, F5) refuses with the SAME shape refusal (`invalid_shape`, why: *"the photos to review changed"* — ⛔ glyph in the
  string, F6's scan) when `reviewedSetId` is not the current set ⇒ the admin's existing `isPhotosChanged` → the existing approved line
  `uploads.reviewPhotosChanged` + `refresh()`. ⛔ new staff word.
  The idempotency key's scope is unchanged (a replay of a stored answer returns it — the house envelope's order: caller check → claim
  → stored result, [[feedback_story_validate_footguns]] #76 (a)).
- **DL7 / O1 / PQ3 — the earlier sets: KEPT (O1 (A)), reachable by staff, never "under check".**
  (a) An earlier set's photos stay HELD as for a member (`-502` item 3, as superseded in part by `-531`) — ⛔ destroyed at the
  re-send.
  (b) The staff detail lists them under a heading (O5) with the same view link per photo; `getDocumentLink` searches the current AND
  the earlier sets (DL8a's reach rule unchanged, applied to the copy found).
  (c) `IdentityCheckAadhaarDestroyRequest` gains a REQUIRED `document_id`; the act destroys THAT copy if it is a held
  `aadhaar_masked` copy of a submitted set (current or earlier) admitted by DL8a's rule; else 409 `not_eligible` (the existing "already
  gone" line). The idempotency key stays as built (⛔ `document_id` in it): a replay of a stored answer under the same key returns that
  answer even with a different `document_id` — the house envelope's behaviour, intended; a leg pins it.
  (d) ⭐ RULED: PQ3 **A** (`-547` item 3) — build the A branch; B is kept below as the option was put. A destroyed CURRENT-set copy writes 3.13's record (`route: 'destroy'`) as
  today. For an EARLIER set's copy, while the member is awaited:
  - PQ3 **A (our suggestion)** — ⛔ record, the member told nothing: `postAadhaarDestroy` calls `recordIdentityValidation` ONLY when
    the destroyed copy belongs to the CURRENT set (and, as today, the member is awaited and no death report stands); `routeStateProblem`'s
    `destroy` branch ALSO gains `AND s.superseded_at IS NULL` (a belt). ⚠ The conjunct ALONE is wrong: today the handler records
    whenever the member is awaited, so the EXISTS would refuse, `invalid_shape` would roll the transaction back, and the photo would
    NOT be deleted. Cost: unlike what the Panel was told for a person awaiting a check.
  - PQ3 **B** — the record as today (⛔ handler condition, ⛔ conjunct). Cost: the record supersedes the "could not be read" row with
    Q1 (a)'s second reason line, ENDS the re-send offer (DL3 step 5 ⇒ `other_reason`), tells the person about a photo they already
    replaced, and staff lose "New photos to check" on photos already sent.
  The author-commit NAMES `-532` item 9 (*"3.13's record is written only while a check is awaited"*) and AMENDS it only if PQ3 is A
  (the entry states both branches; under B item 9 holds unchanged). PQ3 A ruled ⇒ AMENDED (`-547` Consequence 1).
  (e) The admin's destroy button sends the `document_id` of the tile it sits on. The reused tile's confirm text follows what the act
  will do: today `IdentityCheckDetailPage` passes `recordWillBeWritten={awaiting}`, which shows `destroyConfirmRecord` (*"… The member
  is told their identity could not be confirmed."*). An EARLIER-set tile passes `recordWillBeWritten={false}` (PQ3 A, ruled) ⇒
  the existing `uploads.destroyConfirm`. ⛔ new staff word.
- **DL8 / O5 — the staff signal.** The queue row gains `new_photos: boolean` = DL3's `awaiting_review` (a current set submitted after
  the live "could not be read" row), computed by the SAME function over the page's facts with `routeClosed: undefined` (step 6
  precedes the seam — ⛔ seam read per row); the page's query gains the live row's `not_confirmed_reason` (it already selects
  `v.outcome AS latest_outcome` and `v.decided_at AS latest_decided_at`) and the current set's `submitted_at` as columns (bounded: one
  query for the page, ⛔ per-row read, [[project_domain_limit_clamp_and_savepoint_retry]]). The staff detail response ALSO gains
  `new_photos`, computed by DL3 in `getDetail` from the same facts. The admin shows a label on such a row and on the detail. ⚠ Accepted limit: if staff record a different reason after the re-send (e.g.
  `member_not_reached` / `no_document_shown` in person), the new set is held and reviewable but `new_photos` is false — DL3 step 5
  answers `other_reason` first. Staff words (O5), drafted: **"New photos to check"** (queue + detail) and **"Earlier photos"** (the
  detail heading for superseded sets) and, under it, **"Sent before the photos above. Kept as the person's other ID photos are."**
  ⚠ 2026-12-03 (code review P9): the field is `new_set_to_check` on both responses — see AC 9's dated line.
- **DL9 — the notice read.** `MemberIdentityCheckNotice` gains a REQUIRED `resend: 'available' | 'sent' | null` — `available` when
  DL3 is `null`; `sent` when DL3 is `awaiting_review`; `null` otherwise (every other reason; route closed). Computed in
  `readMemberIdentityCheckNotice` by DL3's function (I3), with `routeClosed` resolved by the member-home handler through the seam (one
  lookup per read) and passed in; the read's live-row select gains `decided_at` and it reads the current set's `submitted_at` (⛔ on
  the wire; its doc comment updated). `member-home/handlers.ts`'s hand mapping gains `resend`; the contract's header ("the closed
  reason code ONLY") is updated to name `resend`. Required ⇒ the fixtures change: the 16 exact-equality notice assertions, the
  contracts test, the card fixture (F16). ⚠ The contract is `.strict()` and the api-client parses it: ⛔ installed app exists (3.16's
  DL10 finding; `3.13a-G3`'s trigger is "the first production release") ⇒ ⛔ compatibility shim — re-check at Task 0.1 that no
  production release has happened since (by procedure: `apps/mobile/eas.json` has a `production` profile; the repo holds ⛔ release
  record — ask BigDev).
- **DL10 — the card.** Unchanged, byte for byte, for every case except `documents_unreadable` with `resend !== null`:
  (a) `available`: a container (⛔ one big button) holding the title, the reason line, the NEW how line (PQ1) and TWO buttons —
  **[send new photos]** (PQ1's words) → the re-send route, and the existing **"Ask for help"** → the same help form. The text is read
  ONCE by TalkBack (a labelled, `accessible` text group, then the two buttons — 3.13a's Family 13 (a) note applies); ⛔ live region.
  (b) `sent` (PQ2 B, ruled `-547` item 2): the title, ONE line in place of the reason and the how line —
  `identity_check.notice.photos_sent` — and the existing "Ask for help" button; ⛔ reason line, ⛔ meeting line.
  (c) `null` with `documents_unreadable` (e.g. the route closed): today's card — the meeting how line `identity_check.notice.how`.
  The how-line choice becomes `(reason, resend)` → key: the existing map stays the default; ONE exported override
  `IDENTITY_CHECK_HOW_KEY_WHEN_RESEND = { available: …, sent: … }` beside it (⛔ a second map of reasons). A MISSING `resend`
  (`undefined` — the card reads `q.data` without a parse) is treated exactly as `null`, so the existing per-reason one-button legs
  stay meaningful; the hook returns `resend` beside the reason.
- **DL11 — the mobile route.** NEW group `apps/mobile/app/(identity)/` with `_layout.tsx` and `send-photos.tsx` (URL `/send-photos`;
  ⛔ existing route resolves it), hosting `IdentityDocumentsFlow` with a NEW prop `mode: 'signup' | 'resend'` (default `'signup'` ⇒
  `kyc.tsx` untouched in behaviour). The group is registered in `apps/mobile/app/_layout.tsx` with `headerShown: false` like `(fee)` /
  `(helpdesk)` (F20), and its own Stack hides the header too (`screenOptions={{ headerShown: false }}`, as `(signup)`), so ⛔ header
  back arrow exists; the swipe-back gesture is disabled (`gestureEnabled: false`); the flow's hardware-Back lock is the only Back, as in
  signup. If a header is ever wanted, a `beforeRemove` listener on a ref guards it — ⛔ `usePreventRemove`
  ([[project_use_prevent_remove_fabric_pop_crash]]). In `'resend'` mode, at EVERY site F11 lists:
  (a) Consent: as built (the server reuses an open consent, F12; after a consent version bump the screen shows) — but WITHOUT the
  alternative block: ⛔ `kyc_documents.consent_alternative`, ⛔ `kyc_documents.consent_alternative_link`.
  (b) Captures: all three as built (a set is complete or it is not reviewable); photo-level refusals stay in the flow as built
  (`kyc_documents.unsupported_type`, `too_large`, `empty`, `unreadable`, `field_not_allowed` ⇒ retake; `consent_required` ⇒ consent);
  an upload TIMEOUT keeps 3.16's same-key retry of the same photo.
  (c) The typed-route link is absent on all FIVE surfaces: `onUseTypedRoute` becomes OPTIONAL on `IdentityDocumentsFlowProps` and
  `ConsentStep` (it is already optional on `CaptureStep` and the review, which already render the link only when it is given), and is
  omitted in resend mode. A
  member who denies the camera sees the camera-denied screen without the link; hardware Back there (⛔ request out) pops the screen
  back to Home, which sits under the group.
  (d) ⛔ details step anywhere: `nextStep` returns `'review'` (⛔ `'details'`) after the last capture AND on resume; hardware Back on the
  review does nothing while a request is out and otherwise returns to the last capture (⛔ `setStep('details')`); the review hides the
  typed name and date rows; its Submit label is PQ1's re-send Submit words (⛔ `kyc.manual_submit`, "Submit my details" — no details
  are sent).
  (e) The review's Submit calls `api.kycDocumentsResend` (the flow's `api` `Pick` gains it). The flow's resend `onSubmit` handles the
  answer ITSELF, before anything reaches the review's catch-all: `kyc_documents.incomplete` ⇒ back to capture as built; success, and
  the "leave" refusals — `kyc.not_pending`, `kyc_documents.not_available` (death), `kyc.manual_fallback_disabled`,
  `kyc.digilocker_profile_exists` — ⇒ `router.dismissTo('/(tabs)')` (⛔ `'/'`, [[project_expo_router_slash_resolves_to_claim_index]]);
  the card's focus re-read tells the truth; ⛔ new error word; ⛔ `onSubmitted` reused for a refusal (Trap 4). The same "leave" codes
  from status, consent or upload in resend mode also leave Home (⛔ the retry line).
  (f) A Submit TIMEOUT is an UNKNOWN outcome ([[feedback_timeout_is_unknown_outcome_not_failure]]): Back and Submit stay locked until
  the request is answered or times out; on a timeout the flow leaves Home the same way (the card then says `sent` or `available`).
  Screenshots are blocked on the camera and preview screens as built (Story 3.16's own O4). The capture cache rules are unchanged.
- **DL12 — the words.** NEW keys only after the ruling (I7): `identity_check.notice.how_resend`, `identity_check.notice.send_photos`,
  `kyc_documents.resend_submit` (the re-send Submit label) and PQ2 B's key `identity_check.notice.photos_sent`, in `en` and
  `hi`. ⛔ existing approved line edited. The notice-copy test's EXACT approved key set gains the ruled `identity_check.notice.*` keys
  in both locales (F16). The microcopy gate ([[project_microcopy_gate_scans_admin_code]]) and the new keys' `t()` legs
  ([[feedback_stub_must_call_not_transcribe]]). The O5 staff words go in the admin's `i18n-en` (author's, ⛔ Panel).
- **DL13 — out of scope, each with an owner** — see "What this story does NOT do".
- **DL14 — go-live.** Roster Row 61 (a) (PQ1 ruled and built) and (i) (this row on `main`) — ⛔ new row. ⛔ build or merge waits on
  go-live ([[project_not_in_production_merge_is_not_golive]]); the MERGE waits on I7.

## Open items for BigDev — Task 0.2 (each with a recommendation)

- **O1 — the earlier, unreadable photos.** **(A, recommended)** keep them as for a member (Story 3.16's ruled retention; staff can
  still open them and delete an Aadhaar photo that shows the whole number) — cost: the Trust holds photos that proved useless, up to
  three per re-send, for years. **(B)** delete them when the new set is sent — cost: a NEW destruction reason the member's download
  shows (`-531` Q5 A), and it departs from "kept while you are a member" (`-502` item 3) ⇒ a THIRD Panel question in the note, and
  the build waits on it.
- **O2 — the typed name and date on a re-send.** **(A, recommended)** not asked again (DL5) — cost: a person who typed a detail wrong
  still cannot fix it here (`3.13a-G1`, unchanged). **(B)** asked again — cost: a re-send could overwrite the identity staff already
  compared, and changes what is checked (closer to the Panel's ground).
- **O3 — moved to PQ5.** Whether the DigiLocker-only switch closes the re-send narrows a ratified route for a group ⇒ the Panel's
  (§0 in the header); ⛔ BigDev's option. RULED PQ5 A (`-547` item 5): the re-send closes under the switch, as DL3 / DL4 build it.
- **O4 — moved to PQ3.** Whether a person awaiting a check is told when an EARLIER set's Aadhaar photo is deleted is the Panel's (see
  §0 in the header); ⛔ BigDev's option.
- **O5 — the staff words** (DL8): approve as drafted / change.

## Panel questions (ONE note at Task 0.5) — words DRAFTED, ⛔ approved; BigDev reads the Hindi first ([[user_bigdev_reads_hindi_member_copy]])

> ⭐⭐ **RULED 2026-12-02 — `2026-12-02-547` (Trustee-ratified, DR + KB): Q1 A, Q2 B, Q3 A, Q4 A, Q5 A — all our suggestions.** The
> words below are APPROVED as written (BigDev read the Hindi first); every option is kept as it was put.

- **PQ1 — the new "how" line for "could not be read", its button, and the re-send Submit label** (`-531` Q1 (b) B: *"comes back to
  you"*). The draft keeps `-508` item 1's ruled tail for this photo reason (`-508` item 2: *"the photo and no-ID reasons keep the line
  in (i)"*) — the tail is the approved `identity_check.notice.how`'s last sentence, byte for byte in both languages.
  - How (en, draft): *"To finish this, take new photos of your PAN card, your Aadhaar (showing only its last four digits) and your face,
    and send them here. Or show an original government photo ID (for example your Aadhaar card, PAN card or voter ID card) to the
    Trust's staff, in person or on a video call. Staff may phone you to arrange it, or you can ask for help here."*
  - How (hi, draft): *"इसे पूरा करने के लिए, अपने पैन कार्ड, अपने आधार (जिसमें केवल आख़िरी चार अंक दिखें) और अपने चेहरे की नई फ़ोटो
    लेकर यहाँ भेजें। या अपना कोई मूल सरकारी फ़ोटो पहचान पत्र (जैसे आधार कार्ड, पैन कार्ड या वोटर आईडी कार्ड) ट्रस्ट के कर्मचारियों को
    आमने-सामने या वीडियो कॉल पर दिखाएँ। कर्मचारी समय तय करने के लिए आपको फ़ोन कर सकते हैं, या आप यहाँ मदद माँग सकते हैं।"*
  - Card button (en / hi, draft): *"Send new photos"* / *"नई फ़ोटो भेजें"*.
  - Re-send Submit label on the review screen (en / hi, draft): *"Send these photos"* / *"ये फ़ोटो भेजें"* (signup's "Submit my
    details" is false here — no details are sent).
  - Options for the note: **A** approve as written; **B** approve with changes (the Panel's words); **C** keep today's meeting line
    and build no button — cost: `-531` Q1 (b) B is built but no member is told of it.
- **PQ2 — what the card says while new photos wait for staff.** Evidence: `-502` item 4 (Q2 C) ruled *"the member is also told the
  reason staff recorded"*; `-508` item 6 (shown for information): *"the message shows the reason only"*; `-531` Q1 (b) B: *"a meeting
  stays open as well"*.
  - **A** — the card disappears until staff decide — cost: the re-send flow has ⛔ "sent" screen (it returns straight to Home), so the
    person presses Send and lands on a Home with nothing, for days, and may think the problem is gone or the photos lost; it stops
    showing the reason the Panel ruled the member is told and the meeting line.
  - **B (our suggestion)** — the card stays with one line in place of the reason and the how line: *"We have your new photos. Staff will
    check them."* / *"हमें आपकी नई फ़ोटो मिल गई हैं। कर्मचारी उन्हें जाँचेंगे।"* and the "Ask for help" button — cost: one more line to
    approve; it names no time (staff have no deadline — ⛔ promise one); it stops showing the recorded reason (already acted on) and the
    meeting line (the "Ask for help" button still reaches a person).
  - **C** — the card stays as it is ("could not be read" + the how line) — cost: it tells the person something that is no longer the
    position, and invites a second set the app will refuse (one set at a time).
- **PQ3 — deleting an EARLIER set's Aadhaar photo while the person still awaits a check** (DL7 (d)). What the Panel was told: *"When
  the person is awaiting a check, they are told through Q1 (a)'s second line. Outside a check, nothing tells them today."*; `-531` Q1
  (c) A rules *"outside a check"* only.
  - **A (our suggestion)** — told nothing: the photo is one the person already replaced — cost: unlike what you were told for a person
    awaiting a check; the person never learns an old photo was deleted (it shows in their data download as deleted, `-531` Q5 A).
  - **B** — told, as for the photos under check: Q1 (a)'s second reason line — cost: the line replaces "could not be read", the offer
    to send new photos ENDS (that reason is not one the re-send answers), and it tells the person about a photo they already replaced.
- **PQ4 — photos taken for a re-send but never sent, by a person who has already joined.** `-531` Q2 (asked about *"someone who never
  finishes joining"*) A set 30 days for them and for *"Unused photos of someone who joined another way"*; `-502` item 3 keeps a member's photos *"While the person is a
  member"*.
  - **A (our suggestion; what is built)** — deleted 30 days after the last photo was taken, as for an unfinished joining — cost: a
    person who comes back after a month starts the photos again.
  - **B** — kept while the person is a member, as their other photos are — cost: the Trust holds photos the person never sent, for
    years; the deletion job needs changing.
- **PQ5 — sending new photos where the Trust makes DigiLocker compulsory for a group.** `-531` Q1 (b) B gave the re-send with no
  exception; the switch over the photos route is ours (`-532` item 6) and was not in the 3.16 note.
  - **A (our suggestion)** — not offered there either, as the photos route is not; a meeting stays open; photos already sent are still
    checked (DL3 step 6 precedes step 7) — cost: in such a group a person with unreadable photos has only a meeting. ⚠ The switch's
    group can be set by membership stage, so a switch aimed only at people still joining leaves the re-send open for members unless
    the group names them.
  - **B** — offered regardless of the switch — cost: a DigiLocker-only group still receives uploaded photos from members; two rules
    for one route.
- **Told lines (TOLD, ⛔ asked):** T1 — one set at a time: the ruled trigger is staff finding the photos too unclear, so a new set can
  be sent after each such finding, as often as it happens, but not while staff have not yet looked at the last one. T2 — the earlier
  photos are kept as for a member (O1 (A)) and listed in the person's data download. T4 — a re-send is offered only for "could not be
  read" (as ruled); the name and date typed when joining are not asked again (O2 (A)). (T3 became PQ3; the draft T5 became PQ5.)

## Acceptance Criteria

1. **Governance first.** Before ANY code: BigDev's O1, O2, O5 answers recorded verbatim; the author-commit (`-546` if free)
   committed ALONE, carrying DL1–DL14 as answered, the Policy-meaning sentence as amended, the O5 staff words, naming `-532` item 9
   (amended only if PQ3 is A, both branches stated — DL7 (d)) and the wider trigger of `-534` item 1 (b)'s line (DL6 — staff-only, no
   new words); the routing note written from the template (PQ1–PQ5, T1, T2, T4), its Hindi shown to BigDev first, then committed
   alone. If O1 (B) is chosen, the note carries that question too and the story re-plans the affected ACs before code.
2. **Schema (DL1).** Migration `0228` (hand-written, journal entry hand-added) makes a second submitted set constructible while at most
   one CURRENT one exists. Live-DB legs: two current submitted sets for one member → 23505 naming
   `member_identity_document_sets_one_current_submitted_per_member_uq`; a superseded + a current → allowed; an UPDATE setting
   `superseded_at` on an OPEN set → refused by the guard (23000, the new rule's message); an INSERT of an open set with `superseded_at`
   set → 23514 naming the CHECK; re-stamping or clearing `superseded_at` → refused by the guard. Every pre-existing leg of
   `member-identity-documents-policy-regression.spec.ts` passes with exactly TWO expected edits: the column-grant leg expects
   `['submitted_at', 'superseded_at']`, and the second-submitted leg names the new index; the guard-message regexes pass UNCHANGED
   (the messages are kept byte for byte). The migration names no `0222` enum value (the migration-text test stays green).
   ⚠ 2026-12-03 (code review P9): the BUILT index name is `member_identity_document_sets_one_current_per_member_uq` (55 characters) — the
   65-character name above is past Postgres's 63 and would be stored truncated. Found on the first migrate; recorded in the Debug Log
   (2026-12-03). The 23505 leg names the built one; `-546` item 1 (a committed decision) is ⛔ edited — this line is the correction.
3. **Reads (DL2).** `readSubmittedIdentityDocumentSet` returns the current set only; `readEarlierIdentityDocumentSets` returns the
   superseded sets newest first. A leg seeds an earlier and a current set (separate transactions, [[project_db_clock_ordering_tests_tie]])
   and shows, per caller: `routeStateProblem` and `getDetail`'s documents use the CURRENT set; `getDocumentLink` opens a photo of
   either set; `postAadhaarDestroy` finds a copy in either set; the queue's `documents_held` stays true when only the earlier set holds
   copies. `supersedeAndSubmitIdentityDocumentSet` on an incomplete draft returns `missing` and leaves the current set NOT superseded.
4. **One rule (DL3).** `identityDocumentResendIneligibility` exists ONCE, in `member/identity-validation.ts`, is pure, and every row of
   DL3's table is a unit leg (each population, its exact reason, under DL3's order), plus a leg that `awaiting_review` comes back the
   same with `routeClosed` true, false and `undefined`. A source pin shows the member gate, the resend route, the notice read, the
   queue signal and the staff detail all call it and that it calls `identityValidationIneligibility` (no copy of 3.13's rule).
5. **Member routes (DL4).** (a) A `pending-kyc` person: consent, status, upload, submit behave exactly as before (the 3.16 API specs
   pass with no assertion changed). (b) A resend-eligible member: consent (reused, no new row), status, upload work; the signup submit
   answers 409 `kyc.not_pending`; `POST …/kyc/documents/resend` with all three photos held → 200, the earlier set superseded and the new
   one current in ONE transaction, no member event appended (count `events_log` rows for the member before/after), the KYC profile row
   byte-identical before/after (name and date ciphertexts, strength, `trusteeVerified`). (c) Missing a photo → 409
   `kyc_documents.incomplete` with `details.missing`, and the current set NOT superseded. (d) A second resend while the first awaits
   review → 409 `kyc.not_pending`. (e) Each DL3 population other than `null`, `not_joined`, `route_closed` and `death_reported` → 409
   `kyc.not_pending` on consent, status, upload and resend; a `pending-kyc` person on resend → 409 `kyc.not_pending`; a standing death
   report on a joined member → `kyc_documents.not_available` on consent and resend (under the intake lock, as today) and
   `kyc.not_pending` on status and upload (status takes no lock; upload's unlocked pre-check refuses first — DL4); the seam closed →
   `kyc.manual_fallback_disabled` for every state, as today (DL4 (1)). (f) Two concurrent resend submits → one 200, one 409, never a 500 (the intake lock). (g) The resend route is a Fastify
   schema route with the `memberWrite` rate limit and the member session (no OpenAPI entry); `intake-readback-wired.test.ts` stays at
   two.
6. **Identity untouched (I2).** A leg asserts the member's lifecycle state, `verification_strength`, `trusteeVerified` and the typed
   name/date are unchanged by a re-send; 6.39's `readDeceasedKycStanding` answers the same before and after.
7. **The staff decision binds to the set (DL6).** The review request requires `set_id`; `RecordIdentityValidationInput` requires
   `reviewedSetId` for `route: 'uploaded_documents'` (a typecheck-level fact; the `in_person` and `destroy` paths pass none and their
   specs are unchanged). A save naming the earlier set after a re-send → 400 `identity_validation.invalid_shape`, no row written; the
   admin shows `uploads.reviewPhotosChanged` and re-reads (component leg). A save naming the current set → 201 as today. A replay of a
   stored answer returns it unchanged. The shape-messages glyph test stays green.
8. **Earlier photos (DL7).** The detail lists the earlier sets' held photos under the O5 heading; each opens through the signed link
   (audited as today); the destroy act deletes the `document_id` named, for current or earlier Aadhaar photos, under DL8a's rule,
   including after the member is confirmed; a destroyed CURRENT copy writes the record as today; a destroyed EARLIER copy while the
   member awaits a check writes NO 3.13 record and leaves the notice and re-send state unchanged (PQ3 A, ruled); the photo IS deleted (a leg asserts the copy's status, so
   a rolled-back transaction cannot pass). A component leg: an earlier-set tile's confirm shows `uploads.destroyConfirm`; a
   current-set tile as today. A replay under a stored key with a different
   `document_id` returns the stored answer. Every refusal keeps its existing code and staff line.
9. **The staff signal (DL8).** The queue row and the detail carry `new_photos`, true exactly when DL3 says `awaiting_review`; the label
   shows; the queue stays one bounded query (no per-row read).
   ⚠ 2026-12-03 (code review P9): the BUILT wire field is `new_set_to_check` on the queue row AND the detail, ⛔ `new_photos` — 3.13's
   DL11 PII guard (a wire key matching `/photo/`) refused the draft name; Debug Log 2026-12-03. Wherever this story (DL8, AC 9, Tasks)
   says `new_photos`, read `new_set_to_check`; `-546` item 8 (a committed decision) is ⛔ edited — this line is the correction.
10. **The notice (DL9).** The notice carries a required `resend: 'available' | 'sent' | null` per DL9; a leg per value, and a leg
    that a member who re-sent before the seam closed still gets `sent`; every other reason's response is unchanged apart from
    `resend: null`. The expected fixture edits are exactly: the 16 exact-equality assertions (F16) and
    `identity-documents-review.spec.ts`'s notice assertion gain `resend`; the member-home key-set leg becomes
    `['notice', 'reason', 'resend']`; in the contracts test the two-reason parse leg adds `resend: null`, and the N3 extra-key leg and
    the unknown-reason leg add `resend: null` to their base object so each still fails for ITS OWN reason (shown red against a
    mutant); each edit is named in the Completion Notes.
11. **The card (DL10).** For `documents_unreadable` + `available`: the text, the PQ1 how line and two buttons; "Send new photos" opens
    `/(identity)/send-photos`; "Ask for help" opens the help form as today. For `sent`: the title, the PQ2 B line and "Ask for help" only (no reason line, no how line). Every other case renders
    exactly as before, and a notice with NO `resend` field renders as `null`. The 3.13a card tests pass unchanged except: the map pin
    gains `IDENTITY_CHECK_HOW_KEY_WHEN_RESEND`, and the card fixture gains `resend` where a new leg needs it.
12. **The mobile flow (DL11).** `IdentityDocumentsFlow mode="resend"`: no details step after the last capture, on resume, or on Back
    from the review; the review shows no name/date rows and the PQ1 Submit label; the resend route on Submit; the typed-route link and
    the consent alternative block absent on all five surfaces (F11); photo-level refusals stay in the flow; success, the "leave"
    refusals (DL11 (e)) from any step, and a Submit timeout each leave with `router.dismissTo('/(tabs)')`; Back/Submit locked while a
    request is out; the `(identity)` group shows no header and no swipe-back (a layout leg). `mode="signup"` (and `kyc.tsx`) unchanged —
    its tests pass with no assertion changed. A source pin forbids `'/'` as a target in the new group.
13. **Words (DL12, I7).** The PQ1/PQ2 keys exist in `en` and `hi` with the RULED words byte for byte (a test reads them from the locale
    files against the ruling's text), each called through `t()`; the notice-copy test's exact key set gains the new
    `identity_check.notice.*` keys and nothing else; no existing `identity_check.notice.*` value changed (diff of the block).
14. **Retention and download.** The sweep, the exit marks and the download need no change (PQ4 A, ruled): a live-DB leg shows an abandoned
    re-send draft of a joined member swept as `draft_abandoned` after 30 days; a joined member's earlier set is NOT swept; the download lists the earlier set's photos as `held`;
    withdrawal / erasure marks every set's copies.
15. **Fences.** `identity-documents-fence.test.ts` stays green: `SETS_WRITE` still lists only `kyc/identity-documents.ts` (where
    `supersedeAndSubmitIdentityDocumentSet` lives); the mark-function list is unchanged (the new function stamps sets and marks no
    copy); `STORAGE_REACHERS` unchanged. `identity-documents-import-fence.test.ts` gains `app/(identity)/send-photos.tsx` as a seed. The
    microcopy gate passes; no new permission key.
16. **Accessibility and device pass (Android, Hindi).** On the emulator: a member whose live row is "could not be read" sees the card
    with two buttons, sends three new photos through the gate, lands on Home with the PQ2 card; a staff save on the OLD photos in the
    admin is refused with the changed line; a second card state after staff record "could not be read" again offers the re-send again.
    TalkBack reads the card's text once and each button by its label. Recorded per screen ([[feedback_run_emulator_pass_without_asking]]).
17. **Gates.** Typecheck, eslint, unit and live-DB suites green; the friction-budget declaration for the new and changed
    `apps/mobile/` files (a `friction-budget.md` row or a recorded disposition) committed BEFORE `ci:local`; `ci:local` on a FRESH
    container; the PR's GitHub `ci.yml` run is the proof (ADR-0047). Every new behavioural test is shown RED against a mutant before it
    is trusted.
18. **Records.** `deferred-work.md` 3.16-W5 and 3.16-DL11a get "Closed by" lines naming the commit (W5's "destroy" half recorded as
    "not addressed" and why); `3.13a-G3` a dated line (the new `resend` field meets the same strict-contract hazard); Row 61 (a) a dated
    line (PQ1 ruled and built; PQ2–PQ4 ride on I7 and (i), named); Row 61 (i) a dated line; Row 61 (f) a dated line "re-run OWED" for
    the changed admin screens (3.16's R50 rule), then the re-run's line; the `epics.md` stub a dated line; the sprint-status row and
    ledger.

## Tasks / Subtasks

- [x] **Task 0 — governance FIRST (AC: 1)** ([[feedback_governance_commits_precede_implementation]])
  - [x] 0.1 `git fetch origin`; re-read every number in the header across every ref AND worktree (decision, migration, ledger letter,
        roster); confirm with BigDev no production mobile release (DL9); rebase onto `origin/main` if it moved and re-check F1–F20 by
        FUNCTION.
  - [x] 0.2 Put O1, O2 and O5 to BigDev (question dialogs, recommendation first; O3 is PQ5 and O4 is PQ3 now); record the answers
        verbatim in the Debug Log.
  - [x] 0.3 Amend DLs, ACs, the Policy-meaning sentence and the told lines to the answers; grep the OLD wording of any changed
        decision across the whole file ([[feedback_story_validate_footguns]] #71 (a)).
  - [x] 0.4 Write the author-commit (`-546` if free) — DL1–DL14 as answered, O5's staff words verbatim, Policy meaning; "Supersedes
        no ratified text", and NAMES `-532` item 9 (the destroy record's scope, DL7 (d) — amended only if PQ3 is A; the entry states
        both branches) and widens WHEN `-534` item 1 (b)'s line fires (staff-only, no new words) — commit it
        ALONE, before any record it governs.
  - [x] 0.5 Show BigDev the Hindi of PQ1 (how line, button, Submit label), PQ2, PQ3, PQ4 and PQ5; then write
        `trustee-panel-routing-note-2026-12-0X-3-16a-resend-unclear-photos.md` from the template (PQ1–PQ5 each: question, the one
        deciding fact, options with honest costs, at-stake, trust, plain English; told lines T1, T2, T4; EVIDENCE with E4 commands
        RUN and non-empty); commit it alone; BigDev sends it ("Shown to Panel" = sent, [[feedback_shown_to_panel_means_sent]]).
  - [x] 0.6 Records (additive, dated): Row 61 (a) dated line (the note sent; PQ2–PQ4 named as riding on I7 and (i));
        `deferred-work.md` 3.16-W5 "trigger fired — owned by row 3-16a, story file …"; the `epics.md` 3.16a stub a dated line naming
        the story file.
  - [x] 0.7 When the Panel rules: a Trustee-ratified entry committed alone; the note's ruling block filled; any change to PQ1/PQ2 words
        carried into DL12 / AC 13 before Task 6; PQ3's answer into DL7 (d) / (e) / AC 8 before Task 2.3 / 3.3 / 4.2, PQ4's into F13 /
        AC 14 before Task 2.5, PQ5's into DL3 / DL4 before Task 3.2
        (grep the old wording across the file, #71 (a)); PQ1 C ⇒ the Policy-meaning sentence re-written.
- [x] **Task 1 — schema (AC: 2)**
  - [x] 1.1 `0228` per DL1 (hand-written; journal entry added by hand; never `drizzle-kit generate`; the replaced guard keeps every
        existing RAISE message byte for byte — scan the added lines for escapes); the drizzle table
        (`packages/domain/src/schema/member_identity_documents.ts`) gains the column and the renamed index.
  - [x] 1.2 Live-DB legs of AC 2 (raw SQL for the guard legs; the CHECK leg by INSERT; never `ALTER` a shared table in a test —
        [[project_test_only_ddl_use_pg_temp_clone]]); the regression spec's two expected edits (AC 2), nothing else.
- [x] **Task 2 — domain (AC: 3, 4, 6, 14)**
  - [x] 2.1 In `kyc/identity-documents.ts`: DL2's read filter, `readEarlierIdentityDocumentSets`, `supersedeAndSubmitIdentityDocumentSet`
        (completeness check, then supersede, then stamp).
  - [x] 2.2 In `member/identity-validation.ts`: DL3's `identityDocumentResendIneligibility` (order as DL3) + one unit leg per table row
        and the `routeClosed` legs; export through the package index.
  - [x] 2.3 `RecordIdentityValidationInput` discriminated with `reviewedSetId` (DL6); `routeStateProblem`: the set check (DL6) and the
        `destroy` branch's current-set conjunct (DL7 (d), PQ3 A); the destroy HANDLER's current-set condition is Task 3.3.
  - [x] 2.4 `readMemberIdentityCheckNotice` (takes `routeClosed`; selects `decided_at`; doc comment updated) + the queue page read
        (`decided_at` and the current `submitted_at` as columns; `routeClosed: undefined`) compute DL3 (bounded; one query for the page).
  - [x] 2.5 AC 14's retention legs (PQ4 A).
- [x] **Task 3 — contracts + API (AC: 3, 5, 6, 7, 8, 9, 10)**
  - [x] 3.1 Contracts: `set_id` (review, required), `document_id` (destroy, required), detail `documents_set_id` / `documents_sent_at` /
        earlier sets, detail `new_photos`, queue `new_photos`, notice `resend` (and its header comment); contract tests updated by name
        ([[project_contracts_tests_outside_tsc]] — new required fields break fixtures; grep every fixture).
  - [x] 3.2 `gate()` → mode (DL4, with the facts DL3 needs), the signup submit's refusal of `'resend'`, the NEW resend route (Fastify
        schema, `memberWrite`, member session — no OpenAPI) + audit action; `packages/api-client` gains `kycDocumentsResend` and its
        path in `kyc-documents-client.test.ts`.
  - [x] 3.3 The review (`body.set_id → reviewedSetId`), link and destroy handlers per DL6 / DL7 (PQ3 A: record only for a
        CURRENT-set copy); the notice handler resolves the seam
        and maps `resend` by hand (`member-home/handlers.ts`); the queue handler per DL8.
  - [x] 3.4 API integration legs of AC 3 (per caller), 5 (a)–(g), 6 (identity untouched), 7, 8, 9, 10; 3.16's specs pass unchanged except the fixtures the new required
        fields force (each named in the Completion Notes).
- [x] **Task 4 — admin (AC: 7, 8, 9)**
  - [x] 4.1 Send `set_id` on the review save; send the tile's `document_id` on destroy.
  - [x] 4.2 The "Earlier photos" section (O5 words) reusing the photo tile (its `recordWillBeWritten` per DL7 (e)); the "New photos to check" label on the queue row and detail.
  - [x] 4.3 Component legs; Row 61 (f) dated line "re-run OWED" when the admin screens change, then a real-browser pass of the
        changed screens and its dated line (AC 18).
- [x] **Task 5 — mobile, words-free parts (AC: 11, 12, 15)**
  - [x] 5.1 `IdentityDocumentsFlow` `mode` prop and every DL11 site: `nextStep`, the review's Back, the review's rows and Submit
        label, `onUseTypedRoute` optional on the flow, `ConsentStep`, `CaptureStep` and the review, the consent alternative block, the
        resend `onSubmit` and the "leave" codes at every step; the `api` `Pick` gains `kycDocumentsResend`.
  - [x] 5.2 The `(identity)` group: `_layout.tsx` (header hidden, swipe-back off), `send-photos.tsx`; registered with
        `headerShown: false` in `apps/mobile/app/_layout.tsx`; the import fence gains the new seed.
  - [x] 5.3 The card's `documents_unreadable` + `resend` branches (DL10; a missing `resend` = `null`), the hook returns `resend`, and
        the override constant; the map pin test gains it.
  - [x] 5.4 Unit legs (flow in both modes incl. resume and Back; card per state; the layout's header/gesture; `'/'` forbidden in the
        new group).
- [x] **Task 6 — the ruled words (AC: 13) — ONLY after Task 0.7**
  - [x] 6.1 The new keys in `en` and `hi`, as ruled; the notice-copy test's exact key set; the locale-vs-ruling leg; the microcopy
        gate.
- [ ] **Task 7 — device pass + gates (AC: 16, 17)**
  - [x] 7.1 The Android pass in Hindi (TalkBack on and off), per screen; record what was NOT reached and why.
  - [x] 7.2 The friction-budget declaration for the `apps/mobile/` changes (a `friction-budget.md` row or a disposition), committed.
  - [x] 7.3 `ci:local` on a fresh container; the PR's `ci.yml`. — the LOCAL half run (40 / 41 at `fd24a933`, the one red known flake
        #13, green alone); the PR's `ci.yml` run `47079190112`: 41 / 41 at the tip `522e3998` (PR #370); and on `main` after the landing,
        run `47084007477`: 41 / 41 on attempt 3 (see the Completion Notes — "Landed"). Moved to `review` with this open by BigDev's
        choice (2026-12-03: *"1"* — "move to review now"); closed at the landing, ⛔ re-run locally on the final tip.
- [x] **Task 8 — records (AC: 18)** — W5 / DL11a "Closed by", `3.13a-G3` dated line, Row 61 (a) / (i) / (f) dated lines, the stub,
  the row and the ledger.

### Review Findings

2026-12-03 — `bmad-code-review 3.16a` on the story worktree, branch diff `main...HEAD` (`main` = `215b4f2b`), reviewed HEAD `8bd495dc`;
CODE-ONLY diff (51 files, +2,670 / −202, 4,394 unified lines — the 8 records files excluded; the Auditor read them on demand). One
pass, NOT chunked (BigDev: "Y" — the invariants cross layers), three independent read-only layers launched in parallel (Blind Hunter,
Edge Case Hunter, Acceptance Auditor with the AI-6-5 checklist lens): none failed. 34 raw findings (Blind: 5 medium + 14 low; Edge: 6;
Auditor: 4 medium + 5 low) → 29 distinct after merging duplicates → **1 decision-needed (D1 — answered the same day: the TalkBack leg was run, see its entry), 9 patch, 3 defer, 16 dismissed. No high.** The tree was clean and on the story
branch before and after the layers. Severity is the triage's, not a layer's. **Verified by reading source or grepping at triage
(stated per item): D1, P1–P9, W1–W3, and the dismissals of the card refresh, the audit, the idempotency key, the queue facts and the
`readSubmittedIdentityDocumentSet` callers. Layer-reported, not re-read: the rest of the dismissals — the earlier-set shared line,
the unbounded earlier-set read (reasoned, not measured), the guard / CHECK / schema, `RESEND_LEAVE_CODES`, the sleeps, `locked`, the two
Edge races.** ⛔ None of these
is the Panel's — each is a test, an engineering choice or a staff-only screen — so no routing note was written.

- [x] [Review][Decision] **D1 — AC 16's TalkBack leg was never reached on a device (checklist family 13 (d), disclosed).** ⭐ RESOLVED
  2026-12-03 — BigDev chose (A), *"1"*: the leg RAN on the Pixel_9 AVD and is recorded in the Completion Notes below (the card's text is
  ONE focus stop and each button is read by its label, in both card states; the TEXT is read from TalkBack's log with TTS off — ⛔ heard
  aloud, ⛔ a physical phone). What follows is the finding as it was raised. AC 16 says "TalkBack reads
  the card's text once and each button by its label". The Completion Notes (Task 7.1) record: *"NOT reached: TalkBack's speech, an Aadhaar
  capture through the gate, a physical phone"*; only the accessibility TREE was read (one text group, two labelled buttons) and jsdom pins
  `accessible` as a prop. Task 7.1 is ticked because its text says "record what was NOT reached" — and it did. Severity: medium (the
  family is un-mechanized by ruling, so a missed check leaves no trace). It is BigDev's call, not the Panel's: (A) run the TalkBack leg
  on the Pixel_9 AVD now by the recipe in memory (TAB / D-pad focus + TTS off — 3.17) and record it, closing AC 16 before the PR; (B)
  carry it to the PR as it stands, AC 16 staying open and named so in the PR body. Recommend A — the AVD is already set up and
  BigDev's standing rule is to run the emulator pass rather than ask. Cost of A: one session on the AVD; cost of B: AC 16 lands "partly met".
  The Aadhaar capture through the real gate and a physical phone stay un-reachable on the AVD either way (black camera).
  [`apps/mobile/components/identity-check/IdentityCheckNoticeCard.tsx`; Completion Notes ~l.924]
- [x] [Review][Patch] **P1 — the Home notice read lost its early return: every member's Home focus now runs the full facts read (medium; blind + edge).**
  On `main`, `readMemberIdentityCheckNotice` read the ONE indexed live-validation row and returned `null` before touching the member's
  event stream. It now calls `isDeathReportStanding` and `readIdentityDocumentResendFacts` first — a full `getCurrentMemberState` replay, the
  moderation-overlay fold, a KYC select, then the live row — and only then tests `live === null`. The card renders for everyone and re-reads
  on every Home focus and every foreground (`useFocusEffect` + `AppState`, `staleTime: 0`), so nearly every member now pays two stream
  replays and three queries per read instead of one. The unknown-KYC-strength throw also now fires for a member with no live row (it
  fired only after a live `not_confirmed` row before; unreachable while the enum holds). Fix: read the live row first and return `null`
  when it is absent or not `not_confirmed`, THEN assemble the rest — keeping `identityDocumentResendIneligibility` the one rule. A leg
  that counts statements (or a source pin on the order) for a member with no live row.
  [`packages/domain/src/member/identity-validation.ts`:930-955, :188-250]
- [x] [Review][Patch] **P2 — an open "Delete the Aadhaar photo" form keeps its note and now points at a NEW photo when the current set changes under it (medium; edge).**
  `DestroyAadhaar` is mounted with no `key`; its `open` / `note` state survives a re-read that swaps the current set's Aadhaar from `a1` to
  `b1` (the page re-reads on its own actions — an earlier-tile destroy, a route-A save, Retry — and never on focus, so this needs a member
  re-send and one such re-read while the form is open). Submit then sends `{ document_id: b1, note: <text written about a1> }`: the server
  finds `b1` in the CURRENT set, destroys it, writes a live `not_confirmed` / `aadhaar_number_visible` record, tells the member and closes
  their re-send (`other_reason`) — for a photo staff never looked at. Irreversible if hit; rare to hit. Fix: `key={aadhaar.document_id}`
  on the mount (a new photo is a fresh form) + a leg that re-renders with a new `document_id` and shows the form closed and the note empty.
  [`apps/admin/src/modules/identity-checks/UploadedDocuments.tsx`:171-181]
- [x] [Review][Patch] **P3 — `aadhaarGone` is a bare boolean that outlives a change of current set (medium; edge + blind).**
  The story fixed this exact class for `photosChanged` (now `photosChangedOn`, by set id) and for earlier sets (`earlierGone`, by document
  id) but left the CURRENT Aadhaar's flag bare. `onAlreadyGone` / `onDestroyFailed` set it for good; after a re-send the re-read shows the
  NEW set with its Aadhaar tile filtered out and "Check the uploaded photos" hidden, under "photos partly gone" / "already deleted" —
  false for the new set — until a reload. Reachable with a stale second tab (its 409 "already gone" lands after the member re-sent). Fix:
  hold `aadhaarGoneOn: string | null` (the set id) and compare with `d.documents_set_id`, exactly as `photosChangedOn`; a leg that
  re-reads a NEW set after the flag was set and shows its tile and form.
  [`apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx`:91, :233, :241, :308-311]
- [x] [Review][Patch] **P4 — checklist families 3 / 12 (a): the two NEW client-supplied ids and the new route have no negative legs (medium; auditor).**
  The code is right by construction (`postAadhaarDestroy` searches only this member's current + earlier sets; `routeStateProblem` compares
  `set_id` to this member's current set; every read carries `member_id`). But no leg names ANOTHER member's real Aadhaar `document_id` for
  the destroy or ANOTHER member's / Pariwar's current `set_id` for the review — the destroy legs use the same member's PAN and a random uuid;
  the one existing cross-member leg (`:300`) is the link route. And `POST …/kyc/documents/resend` is denied only for "no token ⇒ 401": no
  staff / admin / system-actor token (`memberWrite` + `memberSession`). Add the legs: destroy with another member's held Aadhaar (409,
  nothing destroyed, the other member's copy intact) and one across Pariwars; review with another member's `set_id` (refused, nothing
  written); resend with a non-member token (refused, no set superseded). Each shown RED against a mutant (a lookup by `document_id` alone).
  [`apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`:970-976;
  `apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts`:292]
- [x] [Review][Patch] **P5 — AC 3's `documents_held` leg is missing (medium; auditor).** AC 3: "the queue's `documents_held` stays true when only the
  earlier set holds copies". The EXISTS at `identity-validation.ts`:675-678 is right (it spans every submitted set), but no test seeds an
  earlier set holding copies with the current set swept or destroyed and asserts the queue route stays `'documents'`; the one route leg
  (`:749-763`) is 3.16's, one set. Someone narrowing that EXISTS to the current set "for consistency" flips such a member to `'typed'`
  in the staff queue and nothing fails. Add the leg (and show it RED against that narrowing).
  [`apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`:749-763; `packages/domain/src/member/identity-validation.ts`:675-678]
- [x] [Review][Patch] **P6 — no leg pins `set_id` / `document_id` REQUIRED on the wire, and the test helper masks an omission (low; auditor + blind).**
  `withSeededIds` (`identity-documents-review.spec.ts`:206-217) injects the seeded id into every review post that lacks one, so no leg can
  post without it; no contract test omits them (`members-identity-check.test.ts` has no `set_id` / `document_id` at all). Loosening either
  to optional is caught by TypeScript only; an old admin client's post would stop getting a clean 400. Add contract legs (omitted ⇒
  rejected) and one raw-`inject` API leg that bypasses the helper.
  [`packages/contracts/tests/members-identity-check.test.ts`; `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`:209-217]
- [x] [Review][Patch] **P7 — the API half of AC 4's source pin is whole-file and sits in the wrong package (low; auditor + blind).** The
  only domain test that reads `apps/` source by relative path; `toContain('identityDocumentResendIneligibility(')` on the WHOLE
  `kyc-documents/handlers.ts` is satisfied by a comment, and does not pin that the `gate` or the `resend` route calls it. Source fences
  live in `apps/api` (the domain suite never runs them). Move that assertion to an `apps/api` unit test and pin it to the `gate` function
  body (and the `resend` handler), leaving the domain test the three domain call sites.
  [`packages/domain/tests/member/identity-document-resend-ineligibility.test.ts`:118-121]
- [x] [Review][Patch] **P8 — AC 17's "shown RED against a mutant" is not recorded for the mobile flow and card legs (low; auditor).** The Completion
  Notes list mutants for DL3, the domain spec, the API resend spec, the staff and admin legs, and "the mobile pins (swipe-back, `'/'`, a
  ruled word)". The resend-mode flow legs (`identity-documents-flow-render.test.ts`) and the card `available` / `sent` legs
  (`identity-check-notice-card.test.ts`) are not named. Run a mutant against each (e.g. the card offers the button when `resend` is
  `null`; the flow keeps the typed-route button in resend mode) and record it, or say they were not done.
  [Completion Notes ~l.894-898]
- [x] [Review][Patch] **P9 — the story's own AC / DL text and `-546` still name two identifiers the build changed; and DL3 step 3's `kyc === null` answer differs (low; auditor).**
  The index is `…_one_current_per_member_uq` (63-character limit; the migration header says so) but AC 2 (l.561), DL1 (b) (l.290) and `-546`
  item 1 (`.decision-log.md`:80) still name `…_one_current_submitted_per_member_uq`; the queue's wire field is `new_set_to_check`
  (the 3.13 PII guard) but AC 9 (l.603), DL8 and `-546` item 8 still say `new_photos`. Both ARE recorded — in the Debug Log (l.870-875)
  — but a reader of the AC cannot satisfy it literally. Add a dated line under AC 2 / AC 9 / DL1 / DL8 pointing at the Debug Log; ⛔ do
  not edit `-546` (a committed decision). Also `identityDocumentResendIneligibility` returns `not_documents_route` for `facts.kyc === null`
  where DL3's table would give `not_awaited` via `no_kyc`: no wire effect (both map to 409 `kyc.not_pending` / `resend: null`; unreachable
  for a lock-in member) — either align the code with DL3 or write the difference into DL3.
  [`_bmad-output/implementation-artifacts/3-16a-resend-unclear-identity-photos.md`:290, :561, :603; `packages/domain/src/member/identity-validation.ts`:176-182]
- [x] [Review][Defer] **W1 — a stale "current" tile's destroy, after the member re-sent, deletes the photo but the confirm line said "the member is told" (low; edge).**
  `recordWillBeWritten` is `awaiting`; once the member re-sent, that photo is in an EARLIER set and the server writes no record (`record_written:
  false`) — which is what PQ3 A rules ("told nothing" for an older Aadhaar). The page ignores `record_written` and just re-reads. Only staff's
  belief is wrong; the page is never auto-refreshed (3.16's "no longer awaiting" mismatch has the same shape). A fix is a new staff word
  (BigDev's to approve). — deferred, pre-existing in shape [`apps/admin/src/modules/identity-checks/UploadedDocuments.tsx`:313-315;
  `IdentityCheckDetailPage.tsx`:297-313; `apps/api/src/modules/identity-checks/handlers.ts`:656-684]
- [x] [Review][Defer] **W2 — the re-send flow has no visible exit on a platform without a hardware Back (low; blind).** `(identity)/_layout.tsx` sets
  `headerShown: false, gestureEnabled: false` and resend mode drops the typed-route button, so the only way out of the consent screen is the
  hardware Back (`BackHandler`) — the SAME pattern as the signup photos flow (`gestureEnabled: false` at the root layout), written down
  there as Trap 14. Matters only if the app ships on iOS. — deferred, pre-existing pattern [`apps/mobile/app/(identity)/_layout.tsx`:11-13;
  `apps/mobile/components/identity-documents/ConsentStep.tsx`:103-112]
- [x] [Review][Defer] **W3 — staff cannot tell the earlier photo sets apart; `sent_at` / `documents_sent_at` ship on the wire and nothing reads them (low; blind).**
  After two or more re-sends staff see unlabelled blocks of three tiles under one "Earlier photos" heading. No AC or DL asks for a date; a
  date label is a staff word (BigDev's to approve). — deferred, not in the spec [`apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx`:312-353;
  `packages/contracts/src/members/identity-check.ts`:204]

**Dismissed as noise (16), each with its reason:** the Home card "may not refresh after a send" (blind — `staleTime: 0` + `useFocusEffect` +
`AppState`, and the Android pass saw Send turn into the "sent" card); the resend audit is best-effort and carries no set ids (DL4 specifies
exactly that, ⛔ PII); "same Idempotency-Key, another `document_id` returns the stored answer" (the admin's `attemptKey` derives the key from
the body, `document_id` included; "the server replays the first result for a key" is the platform's convention, Story 12.2 RP18); optional
mode callbacks with no-op defaults (two hosts, both pass them); an earlier-set destroy sharing the page's "record not written" line (an
audit-unavailable failure is exactly that line's meaning); `readSubmittedIdentityDocumentSet` "changed meaning" (all three API callers and the
domain caller are inside this diff and enumerated by AC 3); `readEarlierIdentityDocumentSets` unbounded (each further set needs a staff
"could not read" decision between sends); the guard / CHECK / drizzle-schema mismatch (needs a stray `UPDATE` by the app role — theoretical);
`RESEND_LEAVE_CODES` listing a code the server cannot emit in resend mode, and a `pending-kyc` deep link into `send-photos` (the card is never
offered to them); two sleeps in tests; `⛔` as a mixed marker; queue facts hard-coded beside the SQL (the WHERE excludes verified, terminated
and death-reported members — read); `locked` a caller-asserted boolean; `getDetail`'s two reads at different statement times (loses only the
"New photos" label on a race; decisions stay bound to the set id); `onPhotosChanged` recording the latest render's set id (edge: unproven);
and the Auditor's AC 5 (e) populations partly driven over HTTP (covered by the pure DL3 unit legs and 3.13a's notice legs).

**Checklist verdicts (Auditor):** 1 covered-by-test · 2 covered-by-test + construction · **3 REAL GAP (tests) → P4** · 4, 7 not touched · 5 covered-by-test
(`member-identity-document-sets-supersede.spec.ts`) · 6, 8, 9 covered · 10 covered, with the AC 16 / 17 openness disclosed · 11 covered · **12 (a) REAL
GAP (tests) → P4** · **13 (d) REAL GAP (disclosed) → D1**. The member-facing words: all 8 strings byte-equal to `-547` (the Auditor's `python3 -I` check).

**Patches APPLIED 2026-12-03 (BigDev: *"1"* — apply every patch)** — uncommitted on the story branch. Each new test was shown RED against a
mutant, the file restored byte for byte and the tree re-checked after; ⛔ the mobile SOURCE changed (the TalkBack evidence above stands).
- **P1** — `readLiveValidationFact` extracted; the notice reads the live row FIRST and returns `null` before the facts; the facts reader
  takes the pre-read row (`opts.live`). Leg: `identity-check-notice.spec.ts` — a member with no live row costs ONE statement, with the
  control that a live `not_confirmed` runs the stream, KYC and death reads. Mutant: an extra read ahead of the early return ⇒ RED
  (*"expected length 1 but got 2"*).
- **P2** — `key={aadhaar.document_id}` on `DestroyAadhaar`. Leg: a re-send swaps the current Aadhaar under an OPEN form (another act's
  re-read) ⇒ the form is closed and its note empty, one request sent. Mutant: no `key` ⇒ that leg RED, nothing else.
- **P3** — one id-keyed "known gone" set for the current AND the earlier sets (the bare `aadhaarGone` flag and `earlierGone` are gone);
  the destroy hook now tells the page WHICH photo the act named, from the mutation's own variables (exact even when a re-read lands
  first). Legs: "already deleted" for the old photo then a re-send ⇒ the NEW set's tile and form are shown; the control — the same
  answer for a still-current photo hides tile and form at once (R54). Mutant: a bare, id-less flag ⇒ the new leg RED, and an existing
  earlier-photo leg with it.
- **P4** — three API legs: a destroy and a review that name ANOTHER member's Aadhaar / current set — the same Pariwar, BOTH WAYS ROUND, and
  another Pariwar — are 409 / 400 and change nothing; the resend route refuses a sign-up continuation, a Pariwar-select token and a
  garbage bearer (401, nothing superseded). ⚠ The first version (one direction) SURVIVED the mutant "the current-set read forgets the
  member" — a predicate-less `LIMIT 1` returns ONE set of the Pariwar — so both directions are driven. Now: the review leg is RED on that
  mutant in every run (3 of 3); the destroy leg was RED in 1 of 3 runs on that mutant alone (it depends on row order — `destroyIdentityDocuments`
  filters by member itself, a second belt) and RED in every run (2 of 2) once the WRITER's member predicate is dropped too, so it is a
  backstop, ⛔ the first line. The resend leg is RED with the session guard removed.
- **P5** — queue leg: "documents" while only an EARLIER set holds copies, "typed" once none is held. Mutant: `documents_held` narrowed to the
  current set ⇒ RED.
- **P6** — two contract legs (`set_id`, `document_id` required) and one RAW-`inject` API leg (no helper). Mutant: both optional ⇒ RED (both
  contract legs; the API leg).
- **P7** — the API half of the AC 4 pin moved to `apps/api/tests/unit/identity-document-resend-rule-fence.test.ts`: `gate`'s body calls the
  rule exactly once and re-derives nothing; `resend` reaches it through the gate in order (lock → gate → mode check → new set); a positive
  control for the body slicer. The domain test no longer reads `apps/`. Mutant: the call replaced by a COMMENT ⇒ the new pin RED while the old
  whole-file `toContain` stayed green.
- **P8** — mutants run: **card** — the button offered in `sent`, every reason honouring `resend`, the button opening the help form, `sent`
  reading the `available` line, the text group not explicitly `accessible`: all five RED by the intended legs. **flow** — a re-send going
  to the details step, a re-send leaving only on `kyc.not_pending`, a successful send not leaving, a timeout as a retry, an incomplete
  draft as the generic retry line: all RED. ⚠ **One SURVIVED: "a re-send keeps the typed-in link"** — the tests' re-send host never passed
  `onUseTypedRoute` (the real host does not either), so `&& !resend` was never exercised; two legs added (a host that passes it, on the
  consent and the camera-denied screens) ⇒ now RED.
- **P9** — dated correction lines under AC 2, AC 9, DL1 (b), DL8 and DL3 (the built index name, `new_set_to_check`, step 3 and a missing
  profile); `-546` is ⛔ edited.
- **Verification** (the story's own container, `127.0.0.1:5434`): ESLint clean on every changed file; `tsc --noEmit` 0 in domain, contracts, api
  and admin; admin 2,675 / 2,675; contracts 1,921 / 1,921; API unit + the identity-checks, kyc and member-home integration specs 1,411
  (104 files); domain identity + member 576 (41 files); mobile identity 239 (13 files). ⛔ NOT run: the full `ci:local`, the PR's `ci.yml`
  (Task 7.3 stays open).

**Round 2 — 2026-12-03 (BigDev: *"2"*, re-run)** — the round-1 PATCH delta only (uncommitted working tree vs the reviewed HEAD `8bd495dc`, code only,
12 files, 737 diff lines), three fresh read-only layers in parallel (Blind Hunter, Edge Case Hunter, Acceptance Auditor with the AI-6-5 lens and the
Applied block handed over as CLAIMS to check): none failed. 24 raw findings (Blind 16, Edge 2, Auditor 6) → 18 distinct → **0 decision-needed, 5 patch,
0 defer, 13 dismissed. No high.** The Edge Case Hunter traced the P1 refactor for members with a live row and found nothing; the Auditor found no
regression of AC 3 / 7 / 8 / 9 / 10 / 16, I1 – I7 or 3.13a's N1 – N4, and P1, P2, P5 – P9 delivered. Verified by reading source at triage: the unkeyed
`UploadReviewForm` (its `reason` / `note` / `keyRef` are local state, mounted without a `key`, and `send` uses the `setId` prop at click time) and the
guard's `typ` branch against `memberCtx` (a wrong-typed token with no `pariwar_id` is 401 by `memberCtx` whatever its type).
- [x] [Review][Patch] **R2-P1 — `UploadReviewForm` is not keyed by set: the P2 class, left open on the sibling form (medium; edge + auditor).** A re-send
  that makes another set current under a form already holding a typed reason and note kept the text; "could not confirm" then recorded it, with the
  member told its reason, against photos staff never opened. Fix: `key={d.documents_set_id}`. Legs: the text is gone after the swap; the control — a
  re-read of the SAME set keeps it. Mutant: no `key` ⇒ the swap leg RED (the control stays green).
  [`apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx`:389-402]
- [x] [Review][Patch] **R2-P2 — the resend route's wrong-token leg could not fail on the check it names (medium, test-weak; auditor + blind).** The
  wrong-typed tokens carried no `pariwar_id`, so `memberCtx` refused them whatever the guard did — deleting the guard's `typ` check left every negative
  leg green (the round-1 note "RED with the session guard removed" was true only through the 200 control). Rewritten: a sign-up continuation and a
  Pariwar-select token that carry THIS member and Pariwar, a tampered access token (the precedent's `memorial/actor-denial.spec.ts`) and a garbage
  bearer are each 401 `auth.session_required`, nothing superseded. Mutant: the `typ` check removed ⇒ that leg RED. ⛔ A staff cookie-session leg: the
  shared guard reads a bearer only and `memorial/actor-denial.spec.ts` + `login-wall.spec.ts` pin it. [`apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts`]
- [x] [Review][Patch] **R2-P3 — checklist 12 (b): `sentAfter`'s member predicate had no cross-member leg (low; auditor).** If `s.member_id` were dropped,
  a neighbour's later-submitted current set would flip THIS member to `awaiting_review` — the card "sent", the re-send route 409, the staff signal wrong.
  Leg: a neighbour re-sends AFTER this member's live decision ⇒ the facts, the notice (`available`), the queue and the detail all say ⛔ new photos.
  Mutants: the facts' `sentAfter` forgetting the member ⇒ RED; the queue's twin `sent_after` forgetting it ⇒ RED.
  [`packages/domain/tests/integration/member/identity-document-resend.spec.ts`; `identity-validation.ts`]
- [x] [Review][Patch] **R2-P4 — P3's "exact even when a re-read lands first" was not exercised (low; auditor).** Both P3 legs had the old photo still current
  when the 409 landed. Leg: the current tile's destroy is in flight, an earlier tile's act re-reads the page to the NEW set, then the 409 for the OLD photo
  lands ⇒ the NEW set's Aadhaar tile and form stay. Mutant: the hook marking "the current Aadhaar at answer time" (from the query cache) ⇒ that leg RED.
- [x] [Review][Patch] **R2-P5 — hygiene (low / nit; blind + auditor).** The two mobile P8 legs' `expect(out).not.toHaveBeenCalled()` (nothing is pressed) is
  gone — the `queryByTestId(…).toBeNull()` pairs are the discriminators and the signup-mode legs are their positive controls; the P3 control now asserts
  the stale page is still shown (the PAN tile); the notice's JSDoc names `readLiveValidationFact`; the P1 count leg also pins a `confirmed` member (most
  members after a check) to ONE statement. Mutant: a read before the outcome check ⇒ RED.
- **Round-2 verification** (the story's container): ESLint clean, `tsc` 0 (domain, api, admin); admin 2,678 / 2,678; API unit + identity-checks / kyc /
  member-home 1,411 (104 files); domain identity + member 577 (41 files); mobile identity 239 (13 files). ⛔ the full `ci:local`, the PR's `ci.yml`.
- ⚠ Process: these five were applied on BigDev's round-1 choice (*"apply every patch"*) ⛔ asked again — the workflow's HALT before patches was skipped.
  Uncommitted; BigDev may have any of them reverted.

**Round 2 dismissed (13):** the fence's "calls the rule" pin accepting a call whose result is discarded, its body slicers reaching a neighbour or matching `gate(`
inside another word, its `//`-without-space stripping and its describe-time parse (Blind 1 – 4: the gate's BEHAVIOUR is proved by the AC 5 integration legs —
the round-1 "gate admits all" mutant was RED — so the source pin is a belt; the stripper follows the repo's other fences); a 409 `not_eligible` marking a photo
gone for the life of the page though a re-read may list it held (Blind 5 / 6: the R54 "leave at once" design, unchanged by P3 — every `not_eligible` path
means "not held" or an access refusal, either way staff cannot act on it); the form closing under `key` with no word (Blind 7: by design, P2); the notice
reading the raw row and no longer hitting the unknown-KYC-strength throw for a member with none (Blind 8: traced by the Edge Case Hunter — an incidental
fail-loud, no behaviour for a member WITH a live row changed); `DestroyListeners` accepting zero-argument callbacks (Blind 9: the page is the one consumer);
P2's test passing for another reason (Blind 12: the no-`key` mutant is RED); the P6 raw destroy leg asserting 400 without a code (Blind 13: the
optional-fields mutant is RED); shallow malformed-uuid cases (Blind 16); a destroy repeated from the earlier tile after the remount (Edge 2: it needs a
re-send, a re-read and a deliberate second press and ends in a 409 and a misleading "already deleted" line — no data harm; the earlier tile mounts a NEW
instance with or without the `key`); the P4 destroy leg as a backstop (Auditor 5: disclosed in round 1).

## Dev Notes

### Traps

1. **Supersede BEFORE stamp.** The new unique index is not deferrable: stamping the draft while the old set is still current is a
   23505 inside your own transaction.
2. **⛔ a new enum value.** DL1 adds a column and an index; if anything tempts you to a `superseded` destruction reason or a set
   status enum, stop — 55P04 in the one-transaction migrator, and a download-visible value needs its own authority.
3. **The guard is REPLACED, not added to.** Today's function checks only the four identity columns and a submitted set's
   `submitted_at`; it does not know `superseded_at`, so on its own it would let the column be cleared or re-stamped. Two things are
   needed and neither alone is enough: the GRANT (today the app role may UPDATE `submitted_at` only — without
   `GRANT UPDATE (superseded_at)` the supersede is a permission error) and the RULE in a `CREATE OR REPLACE FUNCTION` that restates every
   existing rule plus DL1 (d), each existing RAISE message byte for byte (the regression spec's regexes, F16). ⛔ a second trigger.
   Test both directions (allowed once on a submitted set; refused otherwise). The guard fires BEFORE the CHECK on an UPDATE — the
   CHECK's own leg is an INSERT.
4. **The signup flow's "not_pending ⇒ done".** In `'resend'` mode that reading is WRONG (it would show "sent" for a refused re-send).
   DL11 routes the "leave" refusals Home from the flow's own `onSubmit` (the review's catch-all would otherwise show a retry); do not
   reuse `onSubmitted` for a refusal.
5. **`readSubmittedIdentityDocumentSet` has FOUR callers** (F4), plus raw-SQL readers (the destroy EXISTS, `documents_held`, the
   sweep). Read each after the change; per DL2 (d), the link and destroy routes search earlier sets too, the review and the detail's
   current documents do not.
6. **Clock ties.** `awaiting_review` compares two `clock_timestamp()` stamps. Seed the validation and the re-sent set in SEPARATE
   transactions; compare in SQL ([[project_db_clock_ordering_tests_tie]]); read `today` from the DB ([[project_ist_vs_utc_test_date_window]]).
7. **Contracts tests are outside `tsc`.** New REQUIRED fields (`set_id`, `document_id`) break fixtures silently until the suite runs
   ([[project_contracts_tests_outside_tsc]]).
8. **Idempotent route order.** If the resend route takes an `Idempotency-Key`, keep the house order (caller check → claim → stored
   result) and add the leg "recorded, then made ineligible, then replayed → the refusal" ([[feedback_story_validate_footguns]] #76 (a)).
9. **expo-router.** `'/'` resolves to `(claim)/index`; leave by `'/(tabs)'`. A new group with an `index` would add a twelfth — name
   the screen `send-photos`. Typed routes in a worktree: [[project_mobile_typed_routes_worktree]].
10. **TalkBack.** The card stops being one big button for this case: the text must still be read once (the 3.13a Family 13 (a) note),
    and the buttons each by label; prove it on the device, ⛔ in jsdom ([[project_jsdom_disabled_button_keeps_focus]];
    [[project_tamagui_disabled_a11y_state_stale]]).
11. **Metro misses edits / stale APK** on the device pass ([[project_avd_camera_stills_black_and_metro_watcher]],
    [[project_installed_debug_apk_cannot_reach_metro]]) — the AVD camera gives black stills, so the Aadhaar gate refuses on the AVD;
    3.16's device pass recorded how it reached the gate — reuse it.
12. **vitest `-t` with parentheses** matches nothing and passes ([[project_vitest_t_filter_regex_false_green]]).
13. **Import cycle.** `member/identity-validation.ts` imports `kyc/identity-documents.ts`; put DL3 in `identity-validation.ts`, never
    the other way — a runtime ESM cycle typecheck cannot see ([[project_type_only_import_cycle_trap]]).
14. **The header back arrow.** The flow's Back lock is hardware-only; a visible header or the swipe gesture pops the screen mid-Submit.
    DL11 hides both; if a header is ever added, guard it with `beforeRemove` on a ref, never `usePreventRemove`.
15. **Friction budget.** Any committed `apps/mobile/` change without a `friction-budget.md` row or disposition turns `ci:local` red
    (12.4 went 40/41 on exactly this) — Task 7.2 before 7.3.
16. **The seam lives in `apps/api`.** `packages/domain` cannot call `isManualFallbackEnabled`; the API resolves it and passes
    `routeClosed` in (DL3). ⛔ seam read per queue row.

### What this story does NOT do

- **A re-send after ANY other reason** — incl. `aadhaar_number_visible` (W5's "destroy" half). `-531` Q1 (b) B rules the re-send for
  "could not be read" only; widening it is a Panel question. W5's destroy half is recorded as "not addressed", with this reason, in
  its "Closed by" line — ⛔ silently dropped.
- **Correcting a typed name or date** (`3.13a-G1`, unchanged).
- **The field worker's capture** (row `13-9`), **the at-death and fraud readers of the copies** (3.16-DL11c), **consent withdrawal
  alone** (3.16-DL11d), **a PDF / gallery pick** (3.16-DL11e).
- **Any change to who counts as confirmed**, the N1a map, 3.13's awaited rule, or 6.39.
- **A message when staff delete an earlier photo** — PQ3 A (ruled, `-547`): no message.

### Previous story intelligence (3.16, 3.13a)

- 3.16 built every piece reused here; its code review found the W5 23505 and the unordered read is the same shape. Its R18 (actor +
  `destroyed_at >= now()` in the destroy EXISTS) and R3-P13 (`clock_timestamp()` stamps) are why DL3 compares stamps safely.
- 3.16's `-534` approved `uploads.reviewPhotosChanged` exactly for "the held photos changed under the reader" — DL6 widens WHEN it
  fires, ⛔ its words.
- 3.13a's card is ONE button by design (DL10 there); DL10 here changes that ONLY for one state and says why (two actions).
- Footguns that bit 3.16 / 3.13a and apply here: #70 (b) (a "just do it again" against a uniqueness rule — this story's whole cause);
  #72 (a) (focus re-read — the card's hook already has it); #72 (b) (a "how" line per reason must be reachable — PQ1's line is reachable
  only while `resend` is `available`, which is why DL10 (c) keeps the meeting line otherwise); #75 (a) (enumerate populations — DL3's
  table).

### Git intelligence

Recent `main`: 12.3 / 12.4 landed (offers, grief context); `cd8cfe71` and its siblings are test-order fixes. ⛔ commit since 3.16
landed touched `kyc-documents/`, `identity-checks/`, `identity-documents.ts`, `identity-validation.ts` or `0223` (check again at 0.1:
`git log --oneline <pin>..origin/main -- apps/api/src/modules/kyc-documents apps/api/src/modules/identity-checks packages/domain/src/kyc packages/domain/src/member/identity-validation.ts apps/mobile/components/identity-documents apps/mobile/components/identity-check`).

### Latest technical information

⛔ new library. `expo-camera`, `expo-screen-capture`, expo-router, TanStack Query v5, Tamagui 2.1.0, drizzle, zod — the versions 3.16
and 3.13a built on, unchanged at the pin. The relevant behaviours are in the memory notes cited in the Traps.

### Project Structure Notes

- Domain: `packages/domain/src/kyc/identity-documents.ts` (reads, supersede-and-submit — the only file allowed to write the sets
  table), `packages/domain/src/member/identity-validation.ts` (DL3 beside 3.13's rule; writer, notice, queue),
  `packages/domain/src/schema/member_identity_documents.ts`, `packages/domain/migrations/0228_*.sql` + the journal.
- Contracts: `packages/contracts/src/kyc/identity-documents.ts`, `packages/contracts/src/members/identity-check.ts`,
  `packages/contracts/src/members/identity-check-notice.ts`.
- API client: `packages/api-client/src/index.ts` (`kycDocumentsResend`; the notice parse) + `packages/api-client/tests/kyc-documents-client.test.ts`.
- API: `apps/api/src/modules/kyc-documents/{routes,handlers}.ts`, `apps/api/src/modules/identity-checks/{routes,handlers}.ts`,
  `apps/api/src/modules/member-home/handlers.ts`, `apps/api/src/audit/audit-sink.ts` (the seam: `apps/api/src/modules/kyc/manual-fallback-seam.ts`, read only).
- Admin: `apps/admin/src/modules/identity-checks/{IdentityCheckDetailPage,IdentityChecksPage,UploadedDocuments,hooks,i18n-en}.ts(x)`.
- Mobile: `apps/mobile/app/(identity)/{_layout,send-photos}.tsx` (NEW), `apps/mobile/app/_layout.tsx` (register the group),
  `apps/mobile/components/identity-documents/{IdentityDocumentsFlow,ConsentStep,CaptureStep,DetailsAndReview}.tsx`,
  `apps/mobile/components/identity-check/{IdentityCheckNoticeCard.tsx,identity-check-notice-keys.ts,useIdentityCheckNoticeQuery.ts}`.
- Tests named by the ACs: F16's list. `friction-budget.md` (Task 7.2).
- Words: `packages/i18n/locales/{en,hi}/common.json` (Task 6 only).

### References

- `.decision-log.md` — `2026-11-29-531` (Q1 (a), Q1 (b) B, Q1 (c) A, Q2–Q5), `2026-11-29-532` (items 2, 9, 11, 12), `2026-11-30-534`
  item 1 (b), `2026-11-26-508` (item 2, Consequence 1), `2026-11-25-502` (items 2, 3).
- `_bmad-output/implementation-artifacts/3-16-document-upload-identity-when-digilocker-unavailable.md` — DL7, DL8, DL8a, DL10, DL11 (a),
  DL12a, AC 6, W5, R50.
- `_bmad-output/implementation-artifacts/3-13a-member-told-when-identity-not-confirmed.md` — DL3, DL10, N1.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-29-3-16-uploaded-identity-documents.md` — Q1 (b), the RULED block.
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`.
- `docs/launch-gate-inventory/inventory-roster.md` — Row 61 `identity-documents-live`.
- `_bmad-output/implementation-artifacts/deferred-work.md` — 3.16-W5, 3.16-DL11a, 3.13a-G1, 3.13a-G3.
- `_bmad-output/planning-artifacts/epics.md` — Story 3.16a.

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (`claude-opus-5-5`), `bmad-dev-story 3.16a` (2026-12-03), in the worktree `.claude/worktrees/3-16a-resend-unclear-photos`.

### Debug Log References

- 2026-12-02 — Task 0.2 answers (BigDev, question dialog, verbatim):
  - O1 — *"Keep them (Recommended)"* ⇒ O1 (A): the earlier set is kept as for a member (DL7 (a)).
  - O2 — *"Not asked again (Recommended)"* ⇒ O2 (A): the re-send asks no name or date (DL5).
  - O5 — *"Approve as drafted (Recommended)"* ⇒ the three staff lines verbatim: "New photos to check"; "Earlier photos"; "Sent before
    the photos above. Kept as the person's other ID photos are."
  - Task 0.1 / DL9 — *"No release yet"* ⇒ ⛔ installed production app; `resend` is built required, ⛔ compatibility shim.
  - Every answer matches the PROPOSED text ⇒ Task 0.3 amends ⛔ DL, AC, the Policy-meaning sentence or a told line; O1 (B) was ⛔
    chosen ⇒ ⛔ sixth Panel question.
- 2026-12-02 — Task 0.3: ⛔ amendment (every answer matched). Task 0.4: author-commit `2026-12-02-546` committed ALONE (`b364b197`).
- 2026-12-02 — Task 0.5: BigDev read the Hindi (PQ1 how line, button, Submit label; PQ2 B; PQ3 B's existing line) — *"Hindi is fine"*;
  the note `trustee-panel-routing-note-2026-12-02-3-16a-resend-unclear-photos.md` (Q1–Q5 = PQ1–PQ5; told lines T1, T2, T4) committed
  ALONE (`b6596777`); E4 run at writing, every command returned results; two errors it caught were fixed before the commit (a
  dropped glyph in the `-531` heading quote; a claim that the switch is off). BigDev: *"sent"* (channel and time ⛔ recorded).
- 2026-12-02 — Task 0.6: dated lines — the note's status (SENT), roster Row 61 (a), `deferred-work.md` 3.16-W5 (trigger fired), the
  `epics.md` 3.16a stub. Task 0.7 waits on the ruling.
- 2026-12-02 — Task 0.7: the Panel ruled (BigDev relayed: *"by DR and KB / Q1 A, Q2 B, Q3 A, Q4 A, Q5 A"*) ⇒ Trustee-ratified
  `2026-12-02-547` committed ALONE (`774d437c`); its two option transcriptions were byte-checked against the note (two dropped
  "(our suggestion)" fixed before the commit). Carried into the story: DL7 (d) / (e), DL10 (b), DL12, F13, O3, AC 8 / 11 / 14, Tasks
  2.3 / 2.5 / 3.3, the Policy meaning (stands — PQ1 A); the note's ruling block filled; Row 61 (a) dated line. Task 6 may proceed.
- 2026-12-03 — Task 0.1 (dev-story): `git fetch origin`; the branch REBASED onto `origin/main` `215b4f2b` (8 commits, clean; one commit
  behind before — an i18n test fix touching ⛔ path this story cites). `git log cd8cfe71..origin/main` over every path in "Git
  intelligence" ⇒ empty (⛔ code moved). Numbers re-read across every ref AND worktree: migration journal top `0227` ⇒ `0228` free;
  ⛔ `0228`–`0239` on any ref or worktree. DL9's "no production release" stands on BigDev's 2026-12-02 answer (Debug Log above).
  Task 0.3: ⛔ amendment (every Task 0.2 answer matched — recorded 2026-12-02).
- 2026-12-03 — the live DB: the auto-mode classifier refused `docker run` + `db:migrate`; BigDev (question dialog): *"Allow docker +
  db:migrate (Recommended)"* ⇒ the story's OWN container `twt-test-pg-316a` (postgres:16.16-alpine, `127.0.0.1:5434`, DB `twt_dev`),
  migrated fresh (228 migrations).
- 2026-12-03 — ⚠ FOUND on the first migrate: DL1 (b)'s index name `member_identity_document_sets_one_current_submitted_per_member_uq`
  is 65 characters; Postgres stores 63 and TRUNCATED it silently (`…_per_member_`). Renamed
  `member_identity_document_sets_one_current_per_member_uq` (55) in the migration (applied only to the throwaway container, which was
  then RECREATED and migrated again — ⛔ an in-place edit of a shared DB), the drizzle table, the regression spec's edit and the new
  spec. The CHECK name (62) fits. DL1 / AC 2 keep their draft wording (the story's DLs are not edited here); this line is the record.
- 2026-12-03 — the queue's wire field is `new_set_to_check`, ⛔ DL8's `new_photos`: 3.13's DL11 guard
  (`packages/contracts/tests/members-identity-check.test.ts`, "a queue row has ⛔ name, ⛔ mobile") refuses ANY queue key matching
  `/photo/`; renaming the field keeps that PII guard intact (⛔ a weakened regex). The detail uses the same name. The domain field
  stays `newPhotos`.
- 2026-12-03 — DL3's "AFTER" is a SQL boolean (`currentSetSentAfterLiveDecision`), ⛔ two `Date`s passed in: every reader computes
  `s.submitted_at > v.decided_at` IN SQL ([[project_db_clock_ordering_tests_tie]] — a `Date` truncates to the millisecond). The
  notice's live-row read stays a drizzle select (`outcome`, `not_confirmed_reason` + the boolean) so 3.13a's N3 allow-list scanner
  still reads it — a first raw-SQL version slipped past the scanner (0 columns seen) and was caught red by that leg.
- 2026-12-03 — the notice takes `resolveRouteClosed` (a function), ⛔ a value: the seam is asked ONLY when DL3's steps 1–6 have not
  answered (a leg proves it is ⛔ asked for another reason or for photos already sent); omitted ⇒ treated as CLOSED (fail closed).

### Completion Notes List

- Story created 2026-12-02 by `bmad-create-story 3.16a` (two read-only research passes + hand re-reads at `cd8cfe71`). Ultimate
  context engine analysis completed - comprehensive developer guide created.
- 2026-12-03 — BUILT (`bmad-dev-story 3.16a`), on the story branch, ⛔ landed: `fb562d91` schema + domain, `9872a32a` contracts + API +
  api-client, `ec9c8e20` admin, `07080be4` mobile + the ruled words + the friction-budget row, `cd5618a6` the admin fix the browser pass
  found. Every DL built as answered; the deviations, each in the Debug Log: the index name (63-character limit), the wire field
  `new_set_to_check` (3.13's PII-name guard), "sent after" as a SQL boolean, the notice's `resolveRouteClosed` function.
- Proof, each new behavioural leg shown RED against a mutant before it was trusted: DL3 (order mutants); the domain live-DB spec (the
  destroy conjunct, the set binding, the current-set filter); the API resend spec (gate admits all, submit accepts resend, the unlocked
  death read, no intake lock); the staff legs (record for an earlier copy, link current-only, the queue signal, the review ignoring
  `set_id`); the admin (earlier tile's confirm, the destroy's `document_id`, the re-send refusal's form); the mobile pins (swipe-back,
  `'/'`, a ruled word).
- Suites on the story's own fresh container: domain 9394 / 9396 (the one red — a glyph in a SQL comment of `identity-validation.ts`,
  caught by 3.16's scan — fixed and re-run green), API 3777 / 3779 (2 skipped), jobs 2428 / 2429 (the one red is known failure #17, the
  audit chain's genesis row on a FRESH database — 11 / 11 alone on a second fresh DB). Unit: contracts 1919, admin 2670, mobile 3093
  (one consent-pin leg red until the source kept its pinned `CONSENT_LINE_KEYS.map((k) => … t(k))` shape — no test edited), i18n 130,
  api-client 60, API unit 1249. Repo typecheck 20 / 20; lint, microcopy and friction-budget gates green.
- The named fixture edits (AC 10 / AC 7 / AC 8): the 12 domain notice assertions and the 4 member-home ones gain `resend: null`; the
  member-home key set becomes `['notice', 'reason', 'resend']`; the review spec's notice assertion; the contracts test's three legs
  (each with `resend: null` in its base so it fails for ITS OWN reason) plus a new `resend` leg; the AC12 table's review / destroy
  bodies (the schema runs before the session check); the review spec's `post` helper fills the seeded `set_id` / `document_id` (no
  3.16 assertion changed); 3.13 / 3.16 domain specs' fixture TYPES (`RecordOtherRouteIdentityValidationInput`; the routes spec passes
  `reviewedSetId`); admin fixtures gain the new required detail fields and the review / destroy bodies their ids.
- `ci:local` (Task 7.3, local half) on a SECOND fresh container (`127.0.0.1:5435`, the audit-chain file run first — #17): 39 / 41 at
  `07080be4` — `integration-tests` GREEN (every package); `typecheck` (the API's tsc ran out of heap) and `test (unit)` (bank-parsers:
  `ENOSPC`, the disk at 99 %) RED from machine state while a browser launcher, Vite and the emulator ran beside it. Re-run alone after
  freeing memory and disk (BigDev approved pruning unused Docker images): `turbo run typecheck` 20 / 20, `turbo run test` (unit, no
  DATABASE_URL) 37 / 37. A red run followed by a green re-run is NOT one green run — the PR's `ci.yml` is the proof (ADR-0047), owed.
- Task 4.3: the admin real-browser pass RAN on the dev build (roster Row 61 (f) dated lines) — it found one defect, fixed in
  `cd5618a6`. The agent's browser was first a Windows Chrome that cannot reach the Mac's localhost; BigDev: *"open chrome in Mac"*.
- 2026-12-03 — `ci:local` on the TIP (`fd24a933`, a FRESH container `127.0.0.1:5435`, the audit-chain file first — #17 — then a quiet
  machine): **40 / 41**. Every static job and gate GREEN (lint, typecheck, build, unit, the 30+ gates); `integration-tests` RED on ONE
  leg — `apps/api/tests/integration/claims/cycle-freeze.spec.ts:871` (Story 6.19b AC16), *"canceling statement due to lock timeout"* on
  the test's own DDL: known intermittent failure #13 (seen 2026-10-11 on a docs-only push); the file alone on the same DB right after:
  27 / 27; this branch changes ⛔ claims file. Integration otherwise: domain 9395 / 9396, API 3776 / 3778, jobs 2429 / 2429. A red run
  plus a green re-run of the file is ⛔ one green run. BigDev chose (*"1"*) to move to `review` now, the PR's `ci.yml` (ADR-0047) being
  the merge gate — owed.
- Task 7.1 (BigDev: *"do the device pass"*): the Android pass RAN on the Pixel_9 AVD in Hindi — every AC 16 screen (roster Row 61 (e)
  dated line): the card with two buttons → consent without the alternative → PAN → (Aadhaar seeded: the AVD camera is black) → resume
  at the selfie → review without name/date and with "ये फ़ोटो भेजें" (Back → the selfie) → Send → the "sent" card → staff "could not be
  read" again → the offer again; the a11y tree checked (one text group + two labelled buttons). NOT reached: TalkBack's speech, an
  Aadhaar capture through the gate, a physical phone. The first try failed on sign-in — the app strips a leading `91` from a 10-digit
  number (pre-existing; `deferred-work.md` 3.16a-DP1), not the emulator. AC 16's staff leg is the admin browser pass below.
- Task 7.1, the TalkBack leg (code review D1; BigDev: *"1"* — run it now): RAN on the Pixel_9 AVD (Android 15, Hindi) with TalkBack ON and
  Google TTS DISABLED, so TalkBack logs the text it would speak (read from logcat `text:`). Staged on a FRESH throwaway Postgres (:5436), the
  API and Metro from this worktree at `8bd495dc` and a dev client built from this branch; the member signed up through the REAL OTP +
  `signup/create` routes and signed in to the app by OTP, then SEEDED to `lock-in` with three submitted photos and a staff "could not be
  read" (the notice route answered `{"reason":"documents_unreadable","resend":"available"}` before the pass). **Card, `available`:** the whole
  text is ONE focus stop — *"आपकी पहचान की पुष्टि अभी नहीं हो सकी. कारण: आपकी भेजी गई फ़ोटो साफ़ पढ़ी नहीं जा सकीं। … या आप यहाँ मदद माँग
  सकते हैं।"* (title + reason + the how line, one utterance) — then *"नई फ़ोटो भेजें. Button"*, then *"मदद माँगें. Button"*. **Card, `sent`**
  (the member's re-send seeded as `…/resend` leaves it — one superseded set, one current; ⛔ walked through the app): *"आपकी पहचान की पुष्टि
  अभी नहीं हो सकी. हमें आपकी नई फ़ोटो मिल गई हैं। कर्मचारी उन्हें जाँचेंगे।"* as ONE stop, then *"मदद माँगें. Button"* — ⛔ "नई फ़ोटो भेजें" in
  the order. Nothing further was spoken in the 3 s after any stop (no live-region re-read, DL10 (a)). TalkBack queues TWO speak items per
  focus stop, 4 ms apart, the second flushing the first; every element on the screen does it (the "सदस्यता शुल्क" heading too), so it is
  TalkBack's own pattern, ⛔ the card reading twice — but that is read from the log, ⛔ heard. **Not reached:** speech heard aloud (TTS off),
  the consent / camera / review screens under TalkBack, the second `available` state after staff record "could not be read" AGAIN (v1.5
  walked it with the tree), English, a camera capture through the Aadhaar gate (the AVD), a physical phone. The AVD was restored to its
  arrival state (TalkBack off, Google TTS enabled, font scale 1.0); the throwaway container, the dev-client build and the seed spec were
  removed, and the tree held only this review's records.
- Task 4.3, re-run on a PRODUCTION build (BigDev: *"do the browser pass"*): `vite build` + `vite preview` at `79f212cd`, the Mac's
  Chrome — every leg green and checked in the DB, plus an earlier Aadhaar deleted after the member was confirmed (⛔ record). Roster
  Row 61 (f) dated line. The launcher was deleted after.
- **Landed 2026-12-03** (BigDev: *"land it"*; `scripts/land.sh 370`, every check passed first): PR #370 fast-forwarded to `main`, `215b4f2b..522e3998`, 21 commits,
  SHAs unchanged; merge commit `522e3998`. `ci.yml` on the PR tip `522e3998`, run `47079190112`: 41 / 41; and on `main`, run `47084007477`: 41 / 41 on attempt 3 — attempt 1 was 40 / 41 (`test` red: `apps/admin/tests/field-worker-register-page.test.tsx`, *"a 201 shows the returned field_worker_id … the heading takes focus"*, a focus assertion in a file this landing did not touch and that passed on the PR run) and attempt 2 was 40 / 41 (`test` red: `apps/mobile/tests/unit/wa-signup-step-render.test.ts`, AC8, an announcement spy called 0 times instead of 1, a file this landing did not touch and that passed on the PR run); each re-run only the failed job, `integration-tests` green on attempt 1.
  Roster Row 61 **(i) MET** by the landing; **(a)** — its "reflected" half is now met (the build is on `main`) — waits only on BigDev's call on the consent
  screen's 30-day sentence, ⛔ marked MET; **(e)** stays ⏳ OPEN (a physical phone, the gallery check, speech heard aloud). ⛔ Not go-live (merge ≠ go-live).
  Two unrelated flaky tests on `main` are ⛔ fixed here (`deferred-work.md` 3.16a-CF1).

### File List

- `packages/domain/migrations/0228_identity-document-sets-superseded.sql` (new), `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/schema/member_identity_documents.ts`, `packages/domain/src/kyc/identity-documents.ts`,
  `packages/domain/src/member/identity-validation.ts`
- `packages/domain/tests/member/identity-document-resend-ineligibility.test.ts` (new),
  `packages/domain/tests/integration/rls/member-identity-document-sets-supersede.spec.ts` (new),
  `packages/domain/tests/integration/member/identity-document-resend.spec.ts` (new),
  `packages/domain/tests/integration/rls/member-identity-documents-policy-regression.spec.ts`,
  `packages/domain/tests/integration/member/{identity-check-notice,identity-validation-routes,identity-validation}.spec.ts`
- `packages/contracts/src/kyc/identity-documents.ts`, `packages/contracts/src/members/identity-check.ts`,
  `packages/contracts/src/members/identity-check-notice.ts`, `packages/contracts/tests/members-identity-check-notice.test.ts`
- `packages/api-client/src/index.ts`, `packages/api-client/tests/kyc-documents-client.test.ts`
- `apps/api/src/audit/audit-sink.ts`, `apps/api/src/modules/kyc-documents/{handlers,routes}.ts`,
  `apps/api/src/modules/identity-checks/handlers.ts`, `apps/api/src/modules/member-home/handlers.ts`
- `apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts` (new),
  `apps/api/tests/integration/identity-checks/{identity-checks,identity-documents-review}.spec.ts`,
  `apps/api/tests/integration/member-home/identity-check-notice.spec.ts`
- `apps/admin/src/modules/identity-checks/{IdentityCheckDetailPage,IdentityChecksPage,UploadedDocuments}.tsx`,
  `apps/admin/src/modules/identity-checks/i18n-en.ts`,
  `apps/admin/tests/{identity-documents-review,identity-checks,identity-checks-reason-hint}.test.tsx`
- `apps/mobile/app/(identity)/_layout.tsx` (new), `apps/mobile/app/(identity)/send-photos.tsx` (new), `apps/mobile/app/_layout.tsx`
- `apps/mobile/components/identity-check/{IdentityCheckNoticeCard.tsx,identity-check-notice-keys.ts,useIdentityCheckNoticeQuery.ts}`
- `apps/mobile/components/identity-documents/{IdentityDocumentsFlow,ConsentStep,CaptureStep,DetailsAndReview}.tsx`
- `apps/mobile/tests/unit/identity-resend-route.test.ts` (new),
  `apps/mobile/tests/unit/{identity-check-notice-card,identity-check-notice-copy,identity-documents-flow-render,identity-documents-import-fence}.test.ts`
- `packages/i18n/locales/{en,hi}/common.json`, `friction-budget.md`
- Code review patches (2026-12-03): `packages/domain/src/member/identity-validation.ts`, `apps/admin/src/modules/identity-checks/{hooks.ts,UploadedDocuments.tsx,IdentityCheckDetailPage.tsx}`;
  tests: `packages/domain/tests/integration/member/identity-check-notice.spec.ts`, `packages/domain/tests/member/identity-document-resend-ineligibility.test.ts`,
  `apps/admin/tests/identity-documents-review.test.tsx`, `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`,
  `apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts`, `apps/api/tests/unit/identity-document-resend-rule-fence.test.ts` (new),
  `packages/contracts/tests/members-identity-check.test.ts`, `apps/mobile/tests/unit/identity-documents-flow-render.test.ts`
  Round 2: also `packages/domain/tests/integration/member/identity-document-resend.spec.ts` and `apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx` (the review form's `key`).
- Records: this file, `_bmad-output/implementation-artifacts/sprint-status.yaml`, `_bmad-output/implementation-artifacts/deferred-work.md`,
  `docs/launch-gate-inventory/inventory-roster.md`, `_bmad-output/planning-artifacts/epics.md`

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-02 | Created (`bmad-create-story 3.16a`): backlog → ready-for-dev. DL1–DL14 PROPOSED; O1–O5 for BigDev at Task 0.2; PQ1 / PQ2 drafted for ONE Panel note (Task 0.5); 3.16-W5's trigger fired. ⛔ code. |
| v1.2 | 2026-12-02 | Task 0 complete: O1 A / O2 A / O5 / no release (BigDev); `-546` (`b364b197`); the note (`b6596777`) SENT; the Panel RULED `-547` (`774d437c`): Q1 A, Q2 B, Q3 A, Q4 A, Q5 A — carried into DL7 (d) / (e), DL10 (b), DL12, F13, O3, AC 8 / 11 / 14, Tasks 2.3 / 2.5 / 3.3; the B branches kept only as the options put. ⛔ code. |
| v1.9 | 2026-12-03 | **LANDED** — PR #370 fast-forwarded to `main` (`215b4f2b..522e3998`, 21 commits, SHAs unchanged); `ci.yml` 41 / 41 on the PR tip (run `47079190112`) and on `main` (run `47084007477`, attempt 3 — attempts 1 and 2 each hit an unrelated flake, re-run failed job only); Task 7.3 done; **→ done**; roster Row 61 (i) MET, (a) waits only on BigDev's 30-day-sentence call, (e) open; deferred-work "Closed by" lines landed, 3.16a-CF1 added. Records only. |
| v1.8 | 2026-12-03 | **Code review round 2** (the round-1 patch delta; three layers): 5 patch, ALL APPLIED (R2-P1 the review form keyed by set, R2-P2 the resend wrong-token leg that could not fail, R2-P3 `sentAfter`'s member predicate, R2-P4 P3's re-read-lands-first leg, R2-P5 hygiene; six mutants RED), 0 decision-needed, 0 defer, 13 dismissed. Uncommitted. ⏳ Owed: the PR's `ci.yml` (Task 7.3). |
| v1.7 | 2026-12-03 | **Code review** (`bmad-code-review 3.16a`; three layers, one pass, code-only diff `main...HEAD`): 1 decision-needed (D1 — the TalkBack leg, RAN on the AVD: the card is ONE focus stop, each button by its label, both states; text read from TalkBack's log, ⛔ heard aloud), 9 patch — ALL APPLIED (P1 the notice read's early return, P2 / P3 the admin page's stale destroy form and bare flag, P4 – P6 the missing negative / queue / required-field legs, P7 the source pin's package and body, P8 mutant proof — one SURVIVED and was killed, P9 the spec's renamed identifiers), 3 defer (`deferred-work.md` 3.16a-RW1 – RW3), 16 dismissed. Roster Row 61 (e) dated line. Uncommitted. ⏳ Owed: the PR's `ci.yml` (Task 7.3). |
| v1.6 | 2026-12-03 | → **review** (BigDev: *"1"*): `ci:local` 40 / 41 at `fd24a933` (the one red known flake #13, green alone); Tasks 0–8 done but 7.3's `ci.yml` half, owed at the PR. Records only. |
| v1.5 | 2026-12-03 | Task 7.1 — the Android pass RAN (emulator, Hindi; Row 61 (e) dated line; TalkBack speech, the gate capture and a physical phone not reached); a pre-existing sign-in defect found and escalated (3.16a-DP1). ⏳ Owed: the PR's `ci.yml` (Task 7.3). Records only. |
| v1.4 | 2026-12-03 | Task 4.3's browser pass re-run on a PRODUCTION build (Row 61 (f) dated line); every leg green. ⏳ Still owed: Task 7.1 (Android) and the PR's `ci.yml`. Records only. |
| v1.3 | 2026-12-03 | BUILT on the story branch (`bmad-dev-story 3.16a`): Tasks 0–6 and 7.2 done; Task 4.3's browser pass RAN (one defect found and fixed, `cd5618a6`); records (W5 / DL11a "Closed by" the branch commits, 3.13a-G3, Row 61 (a) / (i) / (f), the epics stub). ⏳ Owed: Task 7.1 (Android — the emulator starved: disk 99 % full, `ci:local` running), Task 7.3 (`ci:local` re-run of two machine-state reds; the PR's `ci.yml`). Status stays `in-progress`. |
| v1.1 | 2026-12-02 | Validated (`bmad-create-story validate 3.16a`; three read-only verifiers — code claims, governance, design — each critical spot-checked in the repo; BigDev: "all"). Governance: T3 / O4 → **PQ3** (the note told the Panel a person awaiting a check IS told; telling a re-sending member nothing narrows it); the 30-day sweep of a joined member's never-sent re-send draft → **PQ4** (`-531` Q2 A does not name the group; F13 relabelled "our reading"); PQ1 draft restores `-508` item 1's ruled tail ("Staff may phone you …") and gains the re-send Submit label; PQ2's options corrected (no "sent" screen exists; A and B stop showing the `-502` Q2 C reason and the meeting line); O3 → **PQ5** (the switch narrows a ratified route for a group; `-532` item 6 is the author's); `-508` row split (Consequence 1 is the author's); the author-commit names `-532` item 9 and `-534` item 1 (b); O5's line "Kept as the person's other ID photos are."; O1 (A) cited to `-502` item 3. Code: AC 2 names the regression spec's two expected edits and keeps the guard messages byte for byte, the CHECK leg by INSERT; `kyc.incomplete` → `kyc_documents.incomplete`; DL3 ordered (photos already sent before the switch), placed in `member/identity-validation.ts` (import cycle), the seam passed in by the API; DL4 corrected (no OpenAPI, status takes no lock, per-route codes); DL6 `reviewedSetId`; DL2 order and per-caller reach; DL9 required `resend` + named fixture edits; DL11 rewritten per site (details step, Back, review rows, Submit label, five typed-route surfaces, the alternative block, "leave" codes, header and swipe-back hidden, root-layout registration); F2, F4 (four callers), F5, F6, F7, F11, F13, F16 (fences, pins, friction budget), F20 corrected or added; Traps 13–16; AC 17 / Task 7.2 friction budget; AC 18 / Task 8 add `3.13a-G3` and Row 61 (f). Then a fresh-context review of this patch found 20 more (2 HIGH, both this pass's own): PQ3 A's conjunct ALONE would have rolled back the deletion (the destroy handler records whenever the member is awaited — DL7 (d) now conditions the handler); upload's unlocked pre-check makes a death report answer `kyc.not_pending` there (DL4 / AC 5 (e)); AC 5 (e) excludes `not_joined` / `route_closed`, resend in `'signup'` mode named; AC 10 names two more broken assertions and keeps the contracts legs failing for their own reason; DL7 (e) the earlier tile's confirm text; detail `new_photos`; the queue's existing columns; DL3 table split; Task tags; F2 / F11 / DL11 (c) precision; header numbers; `-508` Consequence 1's type; Q2's quote attribution. ⛔ code. |
