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

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`):
- THAT a person whose photos were unreadable may send them again, once or more, a meeting staying open, is the Panel's and is RULED
  (`2026-11-29-531` Q1 (b) B). WHERE it is built is BigDev's and is answered (row `3-16a`, `-532` item 12).
- ⭐ TWO questions this story meets are the Panel's and are NOT ruled — both are what a member is TOLD:
  - PQ1 — the new "how" line for "the photos could not be read", and the words on its new button. `-531` Q1 (b) B's own cost, as put
    and accepted: *"The "how" line changes and comes back to you."* Promised; roster Row 61 (a) holds it.
  - PQ2 — what the Home card says while new photos wait for staff. Today the card would go on saying "could not be read" after the
    person has sent new photos (F9). Whatever it says (or stops saying) is a change to what a member is told.
  Both go in ONE note (Task 0.5). The template's §0 test was applied to each: stripped of citations, each is "what do we tell a teacher
  about their own identity check" — the Panel's.
- ⭐ Everything else here is the BUILD's (stored copies, the schema, the staff screens, the routes, the camera reuse). Staff-only words
  are the author's (`-534`'s §0 and `-529`'s precedent). FIVE build choices are put to BigDev at Task 0.2 (O1–O5). O1 (B) and O4 (B)
  would each MOVE a question to the Panel; that is said beside them.

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS — ⛔ claimed by this file. Read at the pin across EVERY ref (`git for-each-ref refs/heads refs/remotes`) on 2026-12-02: the
decision log's newest is `-545` (so `-546` is next IF still free); the migration journal's top is `0227` (so `0228`); the ledger's newest
letter is `2026-12-02o`; the roster's highest row is 63 (this story adds ⛔ row — Row 61 (a) and (i) already hold it);
`PERMISSION_CATALOG_VERSION` / `SEED_PERMISSION_KEYS` unchanged (this story adds ⛔ permission key). Task 0.1 re-reads every one across
every ref AND every worktree (`.claude/worktrees/*`) immediately before use, and again before each commit
([[feedback_story_validate_footguns]] #70 (f)).
-->

# Story 3.16a: A Person Whose ID Photos Were Too Unclear to Check Can Send Them Again

Status: ready-for-dev

## Story

As a member whose identity photos staff could not read,
I want to take and send new photos from my phone, as often as I need to, while a meeting with staff stays open to me,
so that I can finish the identity check without a meeting.

## The rulings and records this story builds on

| Id / record | Type | What it settles for this story |
|---|---|---|
| `2026-11-29-531` Q1 (b) B | ⭐⭐ Trustee-ratified (DR + KB) | *"The person may send the photos again (our suggestion), once or more; a meeting stays open as well."* — cost as put, accepted: *"New work to build; an impostor whose forged card was too blurry gets another try (they learn only that it was unclear, which they already knew). The "how" line changes and comes back to you."* ⇒ PQ1. |
| `-531` Q1 (a) | ⭐⭐ Trustee-ratified | The reason line *"Reason: the photos you sent could not be read clearly."* / *"कारण: आपकी भेजी गई फ़ोटो साफ़ पढ़ी नहीं जा सकीं।"* — approved; ⛔ changed here. |
| `-531` Q1 (c) A | ⭐⭐ Trustee-ratified | *"Told nothing"* when staff delete an Aadhaar photo outside a check. DL7 / O4 lean on it for an EARLIER set's Aadhaar photo — OUR reading, put to the Panel as told line T3. |
| `-531` Q2 A, Q3 A, Q4 A, Q5 A | ⭐⭐ Trustee-ratified | Retention (30 days for an unused set; kept while a member, a terminated member included); the Aadhaar exception after a death report; the download lists every photo. ⛔ changed here — an earlier set is kept as for a member (O1 (A)). |
| `2026-11-25-502` items 2–3 | ⭐⭐ Trustee-ratified | E (uploaded photos, a meeting as fallback); copies kept while a member. |
| `2026-11-26-508` item 2 + Consequence 1 | ⭐⭐ Trustee-ratified | A "how" line PER REASON; *"a later change to any approved line is a new Panel question."* ⇒ PQ1. |
| `2026-11-29-532` items 2, 9, 11, 12 | Author-commit | The values' authority (each on its own, ⛔ `-210` cl.2); DL8a staff reach; DL10 "the member is told"; ⭐ item 12 mints THIS row: *"a second submitted set, uploads by a member already joined, a fresh review"*. |
| `2026-11-30-534` item 1 (b) | Author-commit | The staff line `uploads.reviewPhotosChanged` — *"The photos changed while you were reading, so nothing was saved. The page now shows what is still held."* — approved verbatim; DL6 reuses it, ⛔ a new word. |
| `deferred-work.md` 3.16-W5 | Carried | *"A re-send after a destroy or an unreadable photo is not constructible … must supersede or replace the submitted set. Owner: row 3-16a. Trigger: that row's create-story."* — ⭐ FIRED by this file; closed by AC 2 / AC 5 (the "destroy" half stays out: `-531` scopes the re-send to "could not be read" — see "What this story does NOT do"). |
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

**Deliberately NOT in that sentence (each is the build's or another row's):** a suspended member may re-send exactly as they may be
checked (3.13's rule admits `suspended`, ⛔ `terminated` — DL3 reuses it, ⛔ a copy); the Trust's DigiLocker-only switch, when ON for a
cohort, closes the re-send as it closes the photos route (O3); a person still joining (`pending-kyc`) uses Story 3.16's flow, ⛔ this one.

⚠ **If BigDev's answers at Task 0.2 change any of O1–O5, Task 0.3 re-writes this sentence to match BEFORE the author-commit**
([[feedback_story_validate_footguns]] #67 (e)).

## ⭐ THE INVARIANTS

- **I1 — one CURRENT submitted set per member.** At most one submitted set with `superseded_at IS NULL` per member, by a unique index;
  an earlier set is marked superseded in the SAME transaction that stamps the new one, supersede FIRST (a non-deferrable index).
- **I2 — the re-send never touches the member's lifecycle or typed identity.** ⛔ `member.kyc_manual_fallback`, ⛔ any member event, ⛔
  `upsertMemberKycProfile`; `verification_strength` stays `documents_uploaded`, `trustee_verified` stays `false`, name and date of
  birth stay as typed at joining.
- **I3 — ONE rule for "may re-send".** One pure function in `packages/domain`, called by every member route, by the notice read and by
  the staff queue's signal — ⛔ a second copy anywhere. It calls 3.13's `identityValidationIneligibility` (⛔ re-implements it).
- **I4 — a staff decision lands only on the photos staff saw.** The documents-review act names the set it reviewed; a different current
  set refuses with the existing "photos changed" answer.
- **I5 — the signup path is byte-for-byte unchanged in behaviour** for a `pending-kyc` person, and every refusal a non-`pending-kyc`
  person got before still comes back with the SAME code (`kyc.not_pending`) unless DL3 admits them.
- **I6 — the intake lock FIRST** (`claim.lockAndReadDeathReport`, the same advisory lock 3.13's writer takes at its step (1)) on every
  re-send write, THEN the unbounded re-read of every fact DL3 needs ([[feedback_story_validate_footguns]] #74 (a)).
- **I7 — no member word before the Panel's.** The PQ1 / PQ2 lines enter the locale files only after the ruling, as ruled, both
  languages; until then the story cannot move to `review`.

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
  `state !== 'pending-kyc'` → 409 `kyc.not_pending`; then a DigiLocker profile → 409 `kyc.digilocker_profile_exists`. Every route
  (consent, status, upload, submit) runs `lockIntake` (= `claim.lockAndReadDeathReport`, 409 death) then `gate()`.
- **F3 — the signup submit.** Same file, `submit`: `submitIdentityDocumentSet` (stamps `submitted_at = clock_timestamp()` where it is
  null), then `upsertMemberKycProfile` with the body's NEW name and date of birth (its ON CONFLICT overwrites every column —
  `packages/domain/src/kyc/profile-write.ts`), then projects `member.kyc_manual_fallback` `pending-kyc → pending-fee` (hard-coded).
  A second submitted set raises 23505 inside `submitIdentityDocumentSet`'s UPDATE; ⛔ mapping catches it (only the state gate keeps it
  unreachable today).
- **F4 — "the" submitted set is read unordered.** `packages/domain/src/kyc/identity-documents.ts`, `readSubmittedIdentityDocumentSet`:
  `WHERE submitted_at IS NOT NULL … .limit(1)` with ⛔ ORDER BY. Callers: `routeStateProblem` (3.13's writer), the staff detail
  (`getDetail`), the signed photo link (`getDocumentLink` by `documentId`, searching that one set) and the destroy act — all in
  `apps/api/src/modules/identity-checks/handlers.ts` and `packages/domain/src/member/identity-validation.ts`. With two submitted sets
  each would pick one arbitrarily.
- **F5 — after "could not be read" the member is still awaited and the old set still reviewable.** `recordIdentityValidation`
  (`identity-validation.ts`): (1) the death lock FIRST; (3a) `routeStateProblem` — for `uploaded_documents`, strength
  `documents_uploaded` AND the submitted set holds every kind; (4) supersede the live row (`re_checked`) and insert; only `confirmed`
  flips `trusteeVerified`. "Awaited" = `identityValidationIneligibility(facts) === null`: a KYC row; a staff-checkable strength; ⛔
  verified; state in `IDENTITY_VALIDATION_ELIGIBLE_STATES` (`['lock-in','pending-valid']`); ⛔ `terminated`. `documents_unreadable` is in
  `UPLOAD_REVIEW_REASONS` with `details_do_not_match` and `photo_does_not_match`; the `0223`-rebuilt CHECK ties it to
  `evidence_kind = 'uploaded_documents'`. Both stamps are `clock_timestamp()` (code review R3-P13).
- **F6 — the "photos changed" refusal cannot see a NEW set.** `IdentityCheckDocumentsReviewRequest` (`packages/contracts/src/members/
  identity-check.ts`) is `{ outcome, not_confirmed_reason?, note? }` — ⛔ set id. The admin's `isPhotosChanged`
  (`apps/admin/src/modules/identity-checks/hooks.ts`) is `400 identity_validation.invalid_shape`, which the writer raises only when the
  submitted set no longer holds every kind. ⇒ once a member can send a NEW complete set, a staff decision made while looking at the
  OLD photos would land on the new ones (I4).
- **F7 — the destroy act names no photo.** `IdentityCheckAadhaarDestroyRequest = { note }`; `postAadhaarDestroy` destroys the held
  Aadhaar copy of "the" submitted set (F4), applies DL8a's `identityDocumentAccessIneligibility`, writes 3.13's record (`route:
  'destroy'`, reason `aadhaar_number_visible`) only while the member is awaited and no death report stands; else ⛔ record (`-531` Q1 (c)
  A). `routeStateProblem`'s `destroy` branch is an EXISTS over every submitted set — it already tolerates more than one.
- **F8 — the staff queue has no "new photos" signal.** `listIdentityCheckQueuePage` (`identity-validation.ts`): listed when state is
  eligible, strength staff-checkable, `trustee_verified = false`, ⛔ terminated, ⛔ standing death report; `documents_held` (any submitted
  set holds a copy) drives `route: 'documents' | 'typed'`; `attempt_count` counts every validation row.
- **F9 — the card would keep saying "could not be read" after a re-send.** `readMemberIdentityCheckNotice` (`identity-validation.ts`)
  returns `{ reason }` while the live row is `not_confirmed`, the member is awaited and no death report stands; served at `GET
  /api/v1/member/identity-check-notice` (`apps/api/src/modules/member-home/`); contract
  `MemberIdentityCheckNoticeResponse = { notice: MemberIdentityCheckNotice.nullable() }.strict()`
  (`packages/contracts/src/members/identity-check-notice.ts`). The card `apps/mobile/components/identity-check/IdentityCheckNoticeCard.tsx`
  is ONE button (3.13a DL10) that opens `/(helpdesk)/new` with `kyc-trouble`; its label is `title. reason how action`. The hook re-reads
  on focus and foreground with `gcTime: 0` / `staleTime: 0`.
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
  (`sweepIdentityDocumentCaches`, called from `apps/mobile/app/_layout.tsx`).
- **F12 — consent is reused.** `consent` reuses an open `identity_document_storage` consent of the CURRENT version (⛔ new row); every
  upload re-checks it.
- **F13 — retention as built already fits.** The sweep (`apps/jobs/src/identity-document-sweep.ts` → `identity-documents.ts`):
  `draft_abandoned` = an UNSUBMITTED set whose newest copy is over 30 days old, in ANY member state (⇒ an abandoned re-send draft is
  deleted on the ruled clock); `signup_not_finished` = a submitted set of a `pending-fee` person over 30 days (⇒ never a joined member's).
  `markIdentityDocumentsForMemberExit` marks EVERY held copy of the member (any set) on withdrawal / erasure.
- **F14 — the download lists every copy.** `packages/domain/src/data-export/assemble.ts` (the identity-documents section): `{ kind,
  capturedAt, status, destroyedReason }` per copy, oldest first, ⛔ set grouping — an earlier set's photos are listed as `held`.
- **F15 — 6.39 never reads the sets or the validations.** `packages/domain/src/claim/membership-check-approval.ts`
  (`membershipCheckKycRoute`, `isIdentityCheckRequired`, `readDeceasedKycStanding`) reads `verification_strength` and `trustee_verified`
  only ⇒ unaffected (I2 keeps both).
- **F16 — fences.** `apps/api/tests/unit/identity-documents-fence.test.ts` pins every caller of the mark functions;
  `packages/domain/tests/kyc/identity-documents-migration-text.test.ts` pins `0222`'s enum values to one appearance each.
- **F17 — RBAC.** The review, detail, photo link and destroy routes need `member.validate_identity` (`pariwar_admin`,
  `district_admin`); the queue `member.reveal_mobile_for_identity_check` (also `verifier`, `helpline_operator`). Member routes use the
  member session only.
- **F18 — audit.** `apps/api/src/audit/audit-sink.ts` holds `member_kyc.document_consent_recorded` (compensating chain),
  `member_kyc.document_uploaded` and `member_kyc.documents_submitted` (best effort after COMMIT), and the
  `admin_identity_check.*` family.
- **F19 — migrations.** `packages/domain/migrations/`, journal top `0227`; drizzle snapshots stop at `0020` (`0222`'s header) — a
  migration is HAND-WRITTEN with a hand-added journal entry, ⛔ `drizzle-kit generate`. The migrator applies every pending file in ONE
  transaction ([[feedback_story_validate_footguns]] #75 (b)).

## Build decisions — PROPOSED 2026-12-02 (create-story); answered by BigDev at Task 0.2 and recorded in the author-commit (`-546` if still free)

- **DL1 — the schema (migration `0228`, hand-written; ⛔ new enum value).**
  (a) `ALTER TABLE member_identity_document_sets ADD COLUMN superseded_at timestamptz NULL` and a CHECK
  `superseded_at IS NULL OR submitted_at IS NOT NULL` (only a submitted set is superseded).
  (b) `DROP INDEX member_identity_document_sets_one_submitted_per_member_uq`; `CREATE UNIQUE INDEX
  member_identity_document_sets_one_current_submitted_per_member_uq ON member_identity_document_sets (member_id) WHERE submitted_at IS
  NOT NULL AND superseded_at IS NULL` (I1).
  (c) `GRANT UPDATE (superseded_at)` to the app role — the same role and form as `0223`'s `submitted_at` grant.
  (d) `CREATE OR REPLACE FUNCTION member_identity_document_sets_reject_mutation()` — EVERY existing rule kept byte-for-byte in meaning,
  plus: `superseded_at` may go `NULL → a value` once, only when `submitted_at IS NOT NULL` on both OLD and NEW, and never changes after
  ([[project_append_only_guard_names_erasure_columns]] — a new column needs the FUNCTION replaced, ⛔ just a grant).
  (e) The drizzle table in `packages/domain/src/schema/member_identity_documents.ts` gains the column and the renamed index.
- **DL2 — "the current set" and "the earlier sets".** `readSubmittedIdentityDocumentSet` gains `superseded_at IS NULL` (its name and
  every current caller keep their meaning: "the set under check"). NEW `readEarlierIdentityDocumentSets(db, pariwarId, memberId)` —
  superseded sets, `ORDER BY submitted_at DESC, set_id`, with their copies. NEW `supersedeAndSubmitIdentityDocumentSet(db, …)` —
  marks the current set `superseded_at = clock_timestamp()` THEN stamps the open draft (refuses `incomplete` exactly as
  `submitIdentityDocumentSet` does; refuses `no_current_set` if there is none to supersede — a re-send always follows a submitted set).
- **DL3 — ONE rule for "may re-send" (I3).** `identityDocumentResendIneligibility(facts): null | reason` — pure, in
  `packages/domain/src/kyc/`, beside `identityDocumentAccessIneligibility`. Facts: the fallback seam's answer; the KYC profile;
  3.13's `identityValidationIneligibility(...)` result (called, ⛔ copied); the live validation row; the current set's `submitted_at`;
  whether a death report stands. Order of refusal and every population ([[feedback_story_validate_footguns]] #75 (a)):

  | Population | Result |
  |---|---|
  | `pending-kyc` (still joining) | `not_joined` — Story 3.16's flow, ⛔ this one |
  | `pending-fee` (photos sent, joining not finished — ⛔ checked yet) | `not_awaited` (3.13's rule: `state_not_eligible`) |
  | `lock-in` / `pending-valid`, live row `not_confirmed` + `documents_unreadable`, no newer set | ⭐ **`null` — may re-send** |
  | the same, `suspended` | ⭐ `null` (3.13 checks a suspended member) |
  | the same, but the current set was submitted AFTER the live row was decided | `awaiting_review` (one set at a time) |
  | live row `not_confirmed` with ANY other reason (incl. `aadhaar_number_visible`) | `other_reason` |
  | no live row, or live row `confirmed` / verified | `not_awaited` / `already_verified` |
  | `terminated`, `active`, any later state | `not_awaited` |
  | a standing death report | `death_reported` (read under the intake lock on writes) |
  | a DigiLocker profile, or strength ≠ `documents_uploaded` | `not_documents_route` |
  | the seam says the photos route is closed for the cohort | `route_closed` (O3) |

  "AFTER" is compared IN SQL or on the two `clock_timestamp()` values as read, strictly (`>`) — ⛔ a JS `Date` re-stamp
  ([[project_db_clock_ordering_tests_tie]]).
- **DL4 — the member routes.** `gate()` keeps its order and returns a MODE: (1) the fallback seam closed ⇒ 409
  `kyc.manual_fallback_disabled` FOR EVERYONE, first, exactly as today (so DL3's `route_closed` is never reached through the gate — it
  matters to the notice and the queue); (2) `pending-kyc` ⇒ the DigiLocker check as today, then `'signup'`; (3) else DL3 `null` ⇒
  `'resend'`; (4) else the SAME 409 `kyc.not_pending` as today (I5 — a `pending-fee` person who already submitted still gets exactly
  what 3.16's flow reads as "done"). Consent, status and upload accept
  both modes (the same handlers). The signup `submit` REFUSES `'resend'` mode with `kyc.not_pending` (it would overwrite the typed
  identity and project a lifecycle event — I2). ⭐ NEW `POST /api/v1/member/kyc/documents/resend` (member session; empty `.strict()`
  body): intake lock → `gate()` must be `'resend'` → `supersedeAndSubmitIdentityDocumentSet` → COMMIT → best-effort audit
  `member_kyc.documents_resent` (NEW action in `audit-sink.ts`, `context: { source: 'documents' }`, ⛔ PII) → `200` with the documents
  status. ⛔ `upsertMemberKycProfile`, ⛔ `projectMemberState` (I2). A 23505 on the new index (cannot arise under the lock — belt) maps
  to 409 `kyc.not_pending`. Registered in OpenAPI the way the other three are.
- **DL5 / O2 — the typed name and date are NOT re-asked.** The re-send skips the flow's `details` step; the profile is untouched (I2).
  The reason is unreadable PHOTOS, and staff compare the photos with what was typed at joining; correcting a typed detail is
  `3.13a-G1`'s gap, ⛔ this row's.
- **DL6 — the staff decision binds to the set (I4).** `IdentityCheckDocumentsReviewRequest` gains a REQUIRED `set_id` (uuid); the
  detail response gains `documents_set_id` and `documents_sent_at` (the current set). `routeStateProblem` (`uploaded_documents` branch)
  refuses with the SAME shape refusal (`invalid_shape`, why: *"the photos to review changed"*) when `set_id` is not the current set ⇒
  the admin's existing `isPhotosChanged` → the existing approved line `uploads.reviewPhotosChanged` + `refresh()`. ⛔ new staff word.
  The idempotency key's scope is unchanged (a replay of a stored answer returns it — the house envelope's order: caller check → claim
  → stored result, [[feedback_story_validate_footguns]] #76 (a)).
- **DL7 / O1 / O4 — the earlier sets: KEPT (O1 (A)), reachable by staff, never "under check".**
  (a) An earlier set's photos stay HELD as for a member (`-502` item 3, `-531` Q3 A) — ⛔ destroyed at the re-send.
  (b) The staff detail lists them under a heading (O5) with the same view link per photo; `getDocumentLink` searches the current AND
  the earlier sets (DL8a's reach rule unchanged, applied to the copy found).
  (c) `IdentityCheckAadhaarDestroyRequest` gains a REQUIRED `document_id`; the act destroys THAT copy if it is a held
  `aadhaar_masked` copy of a submitted set (current or earlier) admitted by DL8a's rule; else 409 `not_eligible` (the existing "already
  gone" line).
  (d) O4 (A): 3.13's record (`route: 'destroy'`) is written ONLY when the destroyed copy is in the CURRENT set (and, as today, the
  member is awaited and no death report stands). An earlier set's Aadhaar destroyed ⇒ ⛔ record, the member told nothing — OUR reading
  of `-531` Q1 (c) A (a deletion outside the check under way), TOLD to the Panel as T3. (Without (d), destroying an old photo would
  supersede a "could not be read" row with "we deleted your Aadhaar", end the re-send, and tell the member about a photo they replaced.)
  `routeStateProblem`'s `destroy` branch gains `AND s.superseded_at IS NULL`.
  (e) The admin's destroy button sends the `document_id` of the tile it sits on.
- **DL8 / O5 — the staff signal.** The queue row gains `new_photos: boolean` = DL3's `awaiting_review` (a current set submitted after
  the live "could not be read" row), computed by the SAME function over the page's facts (bounded: one query for the page,
  [[project_domain_limit_clamp_and_savepoint_retry]]). The admin shows a label on such a row and on the detail. Staff words (O5),
  drafted: **"New photos to check"** (queue + detail) and **"Earlier photos"** (the detail heading for superseded sets) and, under it,
  **"Sent before the photos above. Kept while the person is a member."**
- **DL9 — the notice read.** `MemberIdentityCheckNotice` gains `resend: 'available' | 'sent' | null` — `available` when DL3 is
  `null`; `sent` when DL3 is `awaiting_review`; `null` otherwise (every other reason; route closed). Computed in
  `readMemberIdentityCheckNotice` by DL3's function (I3). ⚠ The contract is `.strict()` and the app parses it: ⛔ installed app exists
  (3.16's DL10 finding; `3.13a-G3`'s trigger is "the first production release") ⇒ ⛔ compatibility shim — re-check at Task 0.1 that
  no production release has happened since.
- **DL10 — the card.** Unchanged, byte for byte, for every case except `documents_unreadable` with `resend !== null`:
  (a) `available`: a container (⛔ one big button) holding the title, the reason line, the NEW how line (PQ1) and TWO buttons —
  **[send new photos]** (PQ1's words) → the re-send route, and the existing **"Ask for help"** → the same help form. The text is read
  ONCE by TalkBack (a labelled, `accessible` text group, then the two buttons — 3.13a's Family 13 (a) note applies); ⛔ live region.
  (b) `sent`: as PQ2 rules (drafted under PQ2).
  (c) `null` with `documents_unreadable` (e.g. the route closed): today's card — the meeting how line `identity_check.notice.how`.
  The how-line choice becomes `(reason, resend)` → key: the existing map stays the default; ONE exported override
  `IDENTITY_CHECK_HOW_KEY_WHEN_RESEND = { available: …, sent: … }` beside it (⛔ a second map of reasons).
- **DL11 — the mobile route.** NEW group `apps/mobile/app/(identity)/` with `_layout.tsx` (Stack, header title from an existing key or
  PQ1's button words) and `send-photos.tsx`, hosting `IdentityDocumentsFlow` with a NEW prop `mode: 'signup' | 'resend'` (default
  `'signup'` ⇒ `kyc.tsx` untouched in behaviour). In `'resend'`: the consent step as built (the server reuses an open consent, F12);
  the three captures as built (all three — a set is complete or it is not reviewable); the `details` step SKIPPED; the review step's
  Submit calls the new resend route; the consent screen's typed-route link is NOT shown (the typed route is a way to JOIN). On success
  and on ANY refusal (`kyc.not_pending`, death, route closed) the flow leaves with `router.dismissTo('/(tabs)')` — ⛔ `'/'`
  ([[project_expo_router_slash_resolves_to_claim_index]]) — and the card's focus re-read tells the truth; ⛔ new error word. A timeout
  is an UNKNOWN outcome ([[feedback_timeout_is_unknown_outcome_not_failure]]): Back and Submit stay locked until answered; on a timeout
  the flow leaves Home the same way (the card says `sent` or `available`). Screenshots are blocked on the camera and preview screens as
  built (3.16's O4). The capture cache rules are unchanged.
- **DL12 — the words.** NEW keys only after the ruling (I7): `identity_check.notice.how_resend`, `identity_check.notice.send_photos`
  and PQ2's key (if B: `identity_check.notice.photos_sent`), in `en` and `hi`. ⛔ existing approved line edited. The microcopy gate
  ([[project_microcopy_gate_scans_admin_code]]) and the new keys' `t()` legs ([[feedback_stub_must_call_not_transcribe]]).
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
- **O3 — the DigiLocker-only switch.** **(A, recommended)** the re-send follows the same switch as the photos route (one rule) — cost:
  in a cohort where the switch is ON, a person with unreadable photos has only a meeting. **(B)** the re-send ignores the switch —
  cost: two rules for one route.
- **O4 — deleting an EARLIER set's Aadhaar photo.** **(A, recommended)** ⛔ record, the member told nothing (DL7 (d); told to the Panel
  as T3) — cost: the member never learns an old photo was deleted (as `-531` Q1 (c) A already accepts for a deletion outside a check).
  **(B)** a record as today — cost: it ends the re-send and tells the member about a photo they already replaced ⇒ the Panel would
  need to be asked.
- **O5 — the staff words** (DL8): approve as drafted / change.

## Panel questions (ONE note at Task 0.5) — words DRAFTED, ⛔ approved; BigDev reads the Hindi first ([[user_bigdev_reads_hindi_member_copy]])

- **PQ1 — the new "how" line for "could not be read", and its button** (`-531` Q1 (b) B: *"comes back to you"*).
  - How (en, draft): *"To finish this, take new photos of your PAN card, your Aadhaar (showing only its last four digits) and your face,
    and send them here. Or show an original government photo ID (for example your Aadhaar card, PAN card or voter ID card) to the
    Trust's staff, in person or on a video call — you can ask for help here to arrange it."*
  - How (hi, draft): *"इसे पूरा करने के लिए, अपने पैन कार्ड, अपने आधार (जिसमें केवल आख़िरी चार अंक दिखें) और अपने चेहरे की नई फ़ोटो
    लेकर यहाँ भेजें। या अपना कोई मूल सरकारी फ़ोटो पहचान पत्र (जैसे आधार कार्ड, पैन कार्ड या वोटर आईडी कार्ड) ट्रस्ट के कर्मचारियों को
    आमने-सामने या वीडियो कॉल पर दिखाएँ — इसे तय करने के लिए आप यहाँ मदद माँग सकते हैं।"*
  - Button (en / hi, draft): *"Send new photos"* / *"नई फ़ोटो भेजें"*.
  - Options for the note: **A** approve as written; **B** approve with changes (the Panel's words); **C** keep today's meeting line
    and build no button — cost: `-531` Q1 (b) B is built but no member is told of it.
- **PQ2 — what the card says while new photos wait for staff.**
  - **A** — the card disappears until staff decide; the "sent" screen of the flow is the last thing the person saw — cost: the person
    sees nothing on Home for days and may think the problem is gone or the photos lost.
  - **B (our suggestion)** — the card stays with one line in place of the reason and the how line: *"We have your new photos. Staff will
    check them."* / *"हमें आपकी नई फ़ोटो मिल गई हैं। कर्मचारी उन्हें जाँचेंगे।"* and the "Ask for help" button — cost: one more line to
    approve; it names no time (staff have no deadline — ⛔ promise one).
  - **C** — the card stays as it is ("could not be read" + the how line) — cost: it tells the person something that is no longer the
    position, and invites a second set the app will refuse (one set at a time).
- **Told lines (TOLD, ⛔ asked):** T1 — one set at a time: a new set cannot be sent while staff have not yet looked at the last one.
  T2 — the earlier photos are kept as for a member (O1 (A)) and listed in the person's data download. T3 — if staff delete an EARLIER
  set's Aadhaar photo because it shows the whole number, the person is told nothing (our reading of `-531` Q1 (c) A). T4 — a re-send
  is offered only for "could not be read" (as ruled); the name and date typed when joining are not asked again (O2 (A)).

## Acceptance Criteria

1. **Governance first.** Before ANY code: BigDev's O1–O5 answers recorded verbatim; the author-commit (`-546` if free) committed
   ALONE, carrying DL1–DL14 as answered, the Policy-meaning sentence as amended, and the O5 staff words; the routing note written from
   the template (PQ1, PQ2, T1–T4), its Hindi shown to BigDev first, then committed alone. If O1 (B) or O4 (B) is chosen, the note
   carries that question too and the story re-plans the affected ACs before code.
2. **Schema (DL1).** Migration `0228` (hand-written, journal entry hand-added) makes a second submitted set constructible while at most
   one CURRENT one exists. Live-DB legs: two current submitted sets for one member → 23505 on the new index; a superseded + a current →
   allowed; superseding an UNSUBMITTED set → refused by the CHECK; re-stamping or clearing `superseded_at` → refused by the guard; every
   pre-existing guard leg in the 3.16 specs still passes unchanged. The migration names no `0222` enum value (the migration-text test
   stays green).
3. **Reads (DL2).** `readSubmittedIdentityDocumentSet` returns the current set only; `readEarlierIdentityDocumentSets` returns the
   superseded sets newest first. A leg seeds an earlier and a current set (separate transactions, [[project_db_clock_ordering_tests_tie]])
   and shows every caller in F4 reads the current one.
4. **One rule (DL3).** `identityDocumentResendIneligibility` exists ONCE, is pure, and every row of DL3's table is a unit leg (each
   population, its exact reason). A source pin shows the member gate, the resend route, the notice read and the queue signal all call
   it and that it calls `identityValidationIneligibility` (no copy of 3.13's rule).
5. **Member routes (DL4).** (a) A `pending-kyc` person: consent, status, upload, submit behave exactly as before (the 3.16 API specs
   pass with no assertion changed). (b) A resend-eligible member: consent (reused, no new row), status, upload work; the signup submit
   answers 409 `kyc.not_pending`; `POST …/kyc/documents/resend` with all three photos held → 200, the earlier set superseded and the new
   one current in ONE transaction, no member event appended (count `events_log` rows for the member before/after), the KYC profile row
   byte-identical before/after (name and date ciphertexts, strength, `trusteeVerified`). (c) Missing a photo → 409 `kyc.incomplete`
   with `missing`. (d) A second resend while the first awaits review → 409 `kyc.not_pending`. (e) Each non-eligible population of DL3
   → 409 `kyc.not_pending` on all four routes (a standing death report → the death code, as today; the seam closed →
   `kyc.manual_fallback_disabled` for every state, as today — DL4 (1)). (f) Two concurrent resend submits → one 200, one 409, never a 500 (the intake lock).
6. **Identity untouched (I2).** A leg asserts the member's lifecycle state, `verification_strength`, `trusteeVerified` and the typed
   name/date are unchanged by a re-send; 6.39's `readDeceasedKycStanding` answers the same before and after.
7. **The staff decision binds to the set (DL6).** The review request requires `set_id`. A save naming the earlier set after a re-send →
   400 `identity_validation.invalid_shape`, no row written; the admin shows `uploads.reviewPhotosChanged` and re-reads (component leg).
   A save naming the current set → 201 as today. A replay of a stored answer returns it unchanged.
8. **Earlier photos (DL7).** The detail lists the earlier sets' held photos under the O5 heading; each opens through the signed link
   (audited as today); the destroy act deletes the `document_id` named, for current or earlier Aadhaar photos, under DL8a's rule; a
   destroyed EARLIER copy writes no 3.13 record (O4 (A)) and leaves the member's notice and re-send state unchanged; a destroyed
   CURRENT copy writes the record as today. Every refusal keeps its existing code and staff line.
9. **The staff signal (DL8).** The queue row and the detail carry `new_photos`, true exactly when DL3 says `awaiting_review`; the label
   shows; the queue stays one bounded query (no per-row read).
10. **The notice (DL9).** The notice carries `resend: 'available' | 'sent' | null` per DL9; a leg per value; every other reason's
    response is unchanged apart from `resend: null`.
11. **The card (DL10).** For `documents_unreadable` + `available`: the text, the PQ1 how line and two buttons; "Send new photos" opens
    `/(identity)/send-photos`; "Ask for help" opens the help form as today. For `sent`: as PQ2 is ruled. Every other case renders
    exactly as before (the 3.13a card tests pass unchanged except the map pin, which gains the override constant, named here).
12. **The mobile flow (DL11).** `IdentityDocumentsFlow mode="resend"`: no details step; the resend route on Submit; the typed-route link
    absent; success, any refusal and a timeout each leave with `router.dismissTo('/(tabs)')`; Back/Submit locked while a request is
    out. `mode="signup"` (and `kyc.tsx`) unchanged — its tests pass with no assertion changed. A source pin forbids `'/'` as a target in
    the new group.
13. **Words (DL12, I7).** The PQ1/PQ2 keys exist in `en` and `hi` with the RULED words byte for byte (a test reads them from the locale
    files against the ruling's text), each called through `t()`; no existing `identity_check.notice.*` value changed (diff of the block).
14. **Retention and download unchanged.** The sweep, the exit marks and the download need no change: a live-DB leg shows an abandoned
    re-send draft swept as `draft_abandoned` after 30 days; a joined member's earlier set is NOT swept; the download lists the earlier
    set's photos as `held`; withdrawal / erasure marks every set's copies.
15. **Fences.** The mark-function fence lists `supersedeAndSubmitIdentityDocumentSet` (if it marks anything; it stamps sets only — state
    which) and stays green; the reach fence and the microcopy gate pass; no new permission key.
16. **Accessibility and device pass (Android, Hindi).** On the emulator: a member whose live row is "could not be read" sees the card
    with two buttons, sends three new photos through the gate, lands on Home with the PQ2 card; a staff save on the OLD photos in the
    admin is refused with the changed line; a second card state after staff record "could not be read" again offers the re-send again.
    TalkBack reads the card's text once and each button by its label. Recorded per screen ([[feedback_run_emulator_pass_without_asking]]).
17. **Gates.** Typecheck, eslint, unit and live-DB suites green; `ci:local` on a FRESH container; the PR's GitHub `ci.yml` run is the
    proof (ADR-0047). Every new behavioural test is shown RED against a mutant before it is trusted.
18. **Records.** `deferred-work.md` 3.16-W5 and 3.16-DL11a get "Closed by" lines naming the commit (W5's "destroy" half recorded as NOT
    built and why); Row 61 (a) and (i) dated lines; the `epics.md` stub a dated line; the sprint-status row and ledger.

## Tasks / Subtasks

- [ ] **Task 0 — governance FIRST (AC: 1)** ([[feedback_governance_commits_precede_implementation]])
  - [ ] 0.1 `git fetch origin`; re-read every number in the header across every ref AND worktree (decision, migration, ledger letter,
        roster); confirm no production mobile release (DL9); rebase onto `origin/main` if it moved and re-check F1–F19 by FUNCTION.
  - [ ] 0.2 Put O1–O5 to BigDev (question dialogs, recommendation first); record the answers verbatim in the Debug Log.
  - [ ] 0.3 Amend DLs, ACs, the Policy-meaning sentence and the told lines to the answers; grep the OLD wording of any changed
        decision across the whole file ([[feedback_story_validate_footguns]] #71 (a)).
  - [ ] 0.4 Write the author-commit (`-546` if free) — DL1–DL14 as answered, O5's staff words verbatim, "Supersedes no ratified text",
        Policy meaning — commit it ALONE, before any record it governs.
  - [ ] 0.5 Show BigDev the Hindi of PQ1/PQ2; then write `trustee-panel-routing-note-2026-12-0X-3-16a-resend-unclear-photos.md` from the
        template (question, the one deciding fact, options with honest costs, at-stake, trust, plain English, EVIDENCE with E4 commands
        RUN and non-empty); commit it alone; BigDev sends it ("Shown to Panel" = sent, [[feedback_shown_to_panel_means_sent]]).
  - [ ] 0.6 Records (additive, dated): Row 61 (a) dated line (the note sent); `deferred-work.md` 3.16-W5 "trigger fired — owned by
        row 3-16a, story file …"; the `epics.md` 3.16a stub a dated line naming the story file.
  - [ ] 0.7 When the Panel rules: a Trustee-ratified entry committed alone; the note's ruling block filled; any change to PQ1/PQ2 words
        carried into DL12 / AC 13 before Task 6.
- [ ] **Task 1 — schema (AC: 2)**
  - [ ] 1.1 `0228` per DL1 (hand-written; journal entry added by hand; never `drizzle-kit generate`); the drizzle table mirrors it.
  - [ ] 1.2 Live-DB legs of AC 2 (raw SQL for the guard legs; never `ALTER` a shared table in a test — [[project_test_only_ddl_use_pg_temp_clone]]).
- [ ] **Task 2 — domain (AC: 3, 4, 6, 14)**
  - [ ] 2.1 DL2's read filter, `readEarlierIdentityDocumentSets`, `supersedeAndSubmitIdentityDocumentSet` (supersede FIRST).
  - [ ] 2.2 DL3's `identityDocumentResendIneligibility` + one unit leg per table row; export through the package index.
  - [ ] 2.3 `routeStateProblem`: the `set_id` check (DL6) and the `destroy` branch's current-set conjunct (DL7 (d)).
  - [ ] 2.4 `readMemberIdentityCheckNotice` + the queue page read compute DL3 (bounded; one query for the page).
  - [ ] 2.5 AC 14's retention legs.
- [ ] **Task 3 — contracts + API (AC: 5, 7, 8, 9, 10)**
  - [ ] 3.1 Contracts: `set_id` (review, required), `document_id` (destroy, required), detail `documents_set_id` / `documents_sent_at` /
        earlier sets, queue `new_photos`, notice `resend`; contract tests updated by name ([[project_contracts_tests_outside_tsc]] —
        new required fields break fixtures; grep every fixture).
  - [ ] 3.2 `gate()` → mode (DL4), the signup submit's refusal of `'resend'`, the NEW resend route + OpenAPI + audit action.
  - [ ] 3.3 The review, link and destroy handlers per DL6 / DL7; the notice and queue handlers per DL8 / DL9.
  - [ ] 3.4 API integration legs of AC 5 (a)–(f), 7, 8, 9, 10; 3.16's specs pass unchanged except the fixtures the new required
        fields force (each named in the Completion Notes).
- [ ] **Task 4 — admin (AC: 7, 8, 9)**
  - [ ] 4.1 Send `set_id` on the review save; send the tile's `document_id` on destroy.
  - [ ] 4.2 The "Earlier photos" section (O5 words) reusing the photo tile; the "New photos to check" label on the queue row and detail.
  - [ ] 4.3 Component legs; a real-browser pass of the changed screens (Row 61 (f) was MET on the old screens — record the re-run).
- [ ] **Task 5 — mobile, words-free parts (AC: 11, 12)**
  - [ ] 5.1 `IdentityDocumentsFlow` `mode` prop (DL11); the `(identity)` group, `_layout.tsx`, `send-photos.tsx`.
  - [ ] 5.2 The card's `documents_unreadable` + `resend` branches (DL10) and the override constant; the map pin test gains it.
  - [ ] 5.3 Unit legs (flow in both modes; card per state; `'/'` forbidden in the new group).
- [ ] **Task 6 — the ruled words (AC: 13) — ONLY after Task 0.7**
  - [ ] 6.1 The new keys in `en` and `hi`, as ruled; the locale-vs-ruling leg; the microcopy gate.
- [ ] **Task 7 — device pass + gates (AC: 16, 17)**
  - [ ] 7.1 The Android pass in Hindi (TalkBack on and off), per screen; record what was NOT reached and why.
  - [ ] 7.2 `ci:local` on a fresh container; the PR's `ci.yml`.
- [ ] **Task 8 — records (AC: 18)** — W5 / DL11a "Closed by", Row 61 dated lines, the stub, the row and the ledger.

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
   existing rule plus DL1 (d). ⛔ a second trigger. Test both directions (allowed once on a submitted set; refused otherwise).
4. **The signup flow's "not_pending ⇒ done".** In `'resend'` mode that reading is WRONG (it would show "sent" for a refused re-send).
   DL11 routes every refusal Home; do not reuse `onSubmitted` for a refusal.
5. **`readSubmittedIdentityDocumentSet` has five callers** (F4 + the destroy EXISTS). Read each after the change; the link route must
   search earlier sets too, the review must not.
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

### What this story does NOT do

- **A re-send after ANY other reason** — incl. `aadhaar_number_visible` (W5's "destroy" half). `-531` Q1 (b) B rules the re-send for
  "could not be read" only; widening it is a Panel question. W5's destroy half is recorded as NOT built, with this reason, in its
  "Closed by" line — ⛔ silently dropped.
- **Correcting a typed name or date** (`3.13a-G1`, unchanged).
- **The field worker's capture** (row `13-9`), **the at-death and fraud readers of the copies** (3.16-DL11c), **consent withdrawal
  alone** (3.16-DL11d), **a PDF / gallery pick** (3.16-DL11e).
- **Any change to who counts as confirmed**, the N1a map, 3.13's awaited rule, or 6.39.
- **A message when staff delete an earlier photo** (O4 (A); `-531` Q1 (c) A).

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

- Domain: `packages/domain/src/kyc/identity-documents.ts` (reads, supersede-and-submit, DL3 beside the access rule),
  `packages/domain/src/member/identity-validation.ts` (writer, notice, queue), `packages/domain/src/schema/member_identity_documents.ts`,
  `packages/domain/migrations/0228_*.sql`.
- Contracts: `packages/contracts/src/kyc/identity-documents.ts`, `packages/contracts/src/members/identity-check.ts`,
  `packages/contracts/src/members/identity-check-notice.ts`.
- API: `apps/api/src/modules/kyc-documents/{routes,handlers}.ts`, `apps/api/src/modules/identity-checks/{routes,handlers}.ts`,
  `apps/api/src/modules/member-home/handlers.ts`, `apps/api/src/audit/audit-sink.ts`.
- Admin: `apps/admin/src/modules/identity-checks/{IdentityCheckDetailPage,IdentityChecksPage,UploadedDocuments,hooks,i18n-en}.ts(x)`.
- Mobile: `apps/mobile/app/(identity)/{_layout,send-photos}.tsx` (NEW), `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx`,
  `apps/mobile/components/identity-check/{IdentityCheckNoticeCard.tsx,identity-check-notice-keys.ts}`.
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

### Debug Log References

### Completion Notes List

- Story created 2026-12-02 by `bmad-create-story 3.16a` (two read-only research passes + hand re-reads at `cd8cfe71`). Ultimate
  context engine analysis completed - comprehensive developer guide created.

### File List

## Change Log

| Version | Date | Change |
|---|---|---|
| v1.0 | 2026-12-02 | Created (`bmad-create-story 3.16a`): backlog → ready-for-dev. DL1–DL14 PROPOSED; O1–O5 for BigDev at Task 0.2; PQ1 / PQ2 drafted for ONE Panel note (Task 0.5); 3.16-W5's trigger fired. ⛔ code. |
