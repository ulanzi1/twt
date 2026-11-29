---
baseline_commit: f6011d6b
---

<!--
PINNED (authoring): `f6011d6b` = `origin/main` (`git fetch origin` 2026-11-29, at authoring — "story(6.27e): v1.5 - code review
round 2 COMPLETE"; the newest governance entry on it is Decision `2026-11-29-530`). Authored in its OWN worktree
`/Users/dev/Developer/projects/TWT/.claude/worktrees/3-16-document-upload`, branch
`story/3-16-document-upload-identity-when-digilocker-unavailable` (created off `origin/main`; upstream is `origin/main` by
`git worktree add -b` — push the FIRST time with an explicit refspec, [[project_story_branch_upstream_is_main]]). The main checkout
was not switched ([[feedback_shared_tree_branch_switch]]): at authoring `ListAgents` showed no other session; no other worktree
existed; no branch named `*3-16*` existed on any ref.
Every `apps/` / `packages/` claim below was traced at `f6011d6b` on 2026-11-29 by three read-only research passes (server storage +
KYC, Story 3.13's substrate, mobile signup + camera), and the load-bearing ones re-read by hand (the N1a map's `satisfies`, the
evidence-kind CHECK in `0218`, `encryptTier1`'s byte signature, ADR-0034's ratification scope, the GCS adapters' lack of any
byte encryption, `consent_type`'s pgEnum, the reducer's `kyc_manual_fallback` arm, decisions `-482` / `-502` / `-503` / `-516` in
full). Re-locate by FUNCTION, not by line number — line numbers rot.

§0 GATE (the routing template's, applied FIRST — `_bmad-output/planning-artifacts/trustee-panel-routing-note-TEMPLATE.md`): THAT an
uploaded PAN + masked Aadhaar + selfie is acceptable proof (E, with A as the fallback) and THAT the copies are kept while the person
is a member (Q4 B) are the Panel's and are RULED (`2026-11-25-502` items 2 and 3). The follow-up note's own §0 SPLIT OUT and gave to
us: *"how the copies are stored and protected, the camera screens, and the technical check that an Aadhaar copy shows only its last
four digits"* — restated by the ruling block's "⛔ NOT covered … (ours, row `3-16`)". Inside that split: the store, the encryption,
the reads, the screens, the spike, the staff review's mechanics. ⭐ FOUR questions this story meets are NOT inside the split and are
NOT ruled — each is the Panel's by the template's own tests (what the Trust holds about a person; what a member is told; two ratified
texts in tension with the law) and is put in ONE note at Task 0.5, built on the narrow side meanwhile: PQ1 (member words for two new
"could not confirm" reasons — `-502` Q2 C's cost line: words *"which you would approve"*; `3.13a-G3`); PQ2 (the copies of a person
who never finishes joining — Q4 B covers *"while the person is a member"* only); PQ3 (the copies of a TERMINATED member — "leave"
is not ruled to include an ending the Trust imposes and which can be undone on appeal); PQ4 (an unmasked Aadhaar found AFTER a death
is reported — `-423` Q1 (a) A *"never erased"* against the follow-up's accepted cost *"must be destroyed at once"* and Aadhaar Act
s.8A(4)(b)). Seven build choices are BigDev's (O1–O7, Task 0.2).

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS: ⛔ claimed by this file. Read at the pin across EVERY ref and worktree: migration journal top `0221` (so `0222` is next IF
still free); decision log newest `-530` (so `-531`); roster highest `Row 60` (so `Row 61`); `PERMISSION_CATALOG_VERSION = 67`,
`SEED_PERMISSION_KEYS` length 99 (this story adds ⛔ key — DL9). Task 0.1 re-reads every one across every ref and worktree
(`git for-each-ref refs/heads refs/remotes` + each `.claude/worktrees/*`) immediately before use, and again before each commit
([[feedback_story_validate_footguns]] #70 (f)).

PRIVATE TEXT: the Niyamavali, the privacy policy and the Aadhaar Act PDFs live in the git-ignored `docs/legal/` copy. This tracked
file cites them BY SECTION and states them in its own words — ⛔ paste ([[project_legal_corpus_private_repo_split]], footgun #67 (h)).
The two statutory phrases quoted below are already quoted, with the same words, in the ratified records `-482` and the follow-up
note (tracked) — ⛔ new text.

TEST IMAGES: ⛔ a real PAN card, Aadhaar card, e-Aadhaar or face of a real person is ever committed, attached to a PR, pasted into a
session, or uploaded to any service. Spike and test images are SYNTHETIC (generated specimens with invented names and numbers, and
generated or consenting-volunteer faces kept OUTSIDE the repo). A fixture in the repo is a tiny synthetic JPEG built in the test.
-->

# Story 3.16: Upload a PAN, a Masked Aadhaar and a Selfie When DigiLocker Is Unavailable — and Staff Check Them

Status: ready-for-dev

> ⭐ **The Panel no longer gates the build.** `2026-11-25-502` RULED the route (follow-up Q1 E, with A as the fallback) and the
> holding (Q4 B). ⚠ Go-live waits on a new roster row (Row 61, Task 0.4): the Panel's answers to PQ1–PQ4, counsel's question (2) of the
> registration counsel list (a guaranteed masked copy; storage consent under the 2021 regulations' reg 16A(3)), the KYC-document
> portion of ADR-0034 signed off, the privacy policy amended, and the device and browser passes. ⛔ Member exists — the code is not in
> production ([[project_not_in_production_merge_is_not_golive]]).

## Story

As a teacher who cannot use DigiLocker when I join,
I want to photograph my PAN card, my Aadhaar showing only its last four digits, and my face inside the app,
so that the Trust's staff can confirm who I am without a meeting — and my family's claim does not wait for an identity check after I die.

And, as a District Admin or Pariwar Admin,
I want to see those three photos beside what the person typed, record "confirmed" or "could not confirm", and destroy at once an
Aadhaar photo that shows the whole number,
so that the check is done the same day and the Trust never keeps a full Aadhaar number.

## The rulings and records this story builds on

| Source | Type | What it binds here |
|---|---|---|
| `2026-11-25-502` item 2 (follow-up Q1 E) | Trustee-ratified | *"Uploaded documents and a selfie. The person photographs their PAN card and an Aadhaar showing only the last four digits, and takes a selfie, all in the app. A District Admin (members in their district) or the Pariwar Admin (any member) checks that the name and date of birth match across both documents and what the person entered, and that the selfie matches the photos. ⛔ meeting. If anything does not match, staff record "could not confirm" and may ask for a meeting (option A)."* Accepted cost: a borrowed or forged card and a selfie of a photo pass more easily; the Trust holds copies; *an Aadhaar photo still showing all twelve digits must be destroyed at once*; a member without a PAN card cannot use E. Read with item 1 (BigDev's clarification): *A and E BOTH stand — E for a person who uploaded documents (row `3-16`), with A as its fallback; A for a member who typed their details in.* |
| `2026-11-25-502` item 3 (Q4 B) | Trustee-ratified | *"While the person is a member, deleted when they leave or ask for their data to be erased — except that once a death is reported, nothing is erased (your ruling of 30 October)."* Accepted cost: *"The Trust holds ID copies for many members for years; the longer they are kept, the more a breach exposes."* |
| `2026-11-25-502` item 4 (Q2 C) | Trustee-ratified | The member staff could not confirm is told, with the reason staff recorded — built by row `3-13a` over a CLOSED reason list; B's cost *"New words for members, in Hindi and English, which you would approve"* ⇒ a new reason's words are the Panel's (PQ1). |
| `2026-11-25-502` Policy meaning | Trustee-ratified entry | The member sentence this story builds the second half of: *"… or by sending photos of your PAN card, your masked Aadhaar and a selfie. Once staff confirm you, your family's claim will not wait for an identity check after you die. If staff cannot confirm you, the app tells you, and tells you why."* |
| Follow-up note §0 and ruling block | the note (ruled) | Ours, split out and ⛔ asked: *"how the copies are stored and protected, the camera screens, and the technical check that an Aadhaar copy shows only its last four digits"*. Its "Still uncertain": if the app cannot reliably hide the first eight digits, *"only UIDAI's own "masked Aadhaar" download would be accepted"*. |
| `2026-11-25-503` item 3 | author-commit | 3-16 builds capture, the store, Q4 B's retention AND the staff review of uploads; that review writes Story 3.13's record with a new evidence kind `uploaded_documents` (minted here — `-210` cl.2) and classifies this story's new strength in 3.13's N1a map. |
| `2026-11-25-503` item 1 | author-commit | The reveal key `member.reveal_mobile_for_identity_check` (District Admin, Pariwar Admin, verifier, helpline operator) reads the QUEUE and the number; the identity DETAIL and the record are `member.validate_identity` (District Admin, Pariwar Admin) — so verifiers and helpline operators never see the copies (DL9). |
| `2026-11-21-482` items 1–3 | author-commit | Upload, ⛔ typing, when DigiLocker is unavailable; *"The Trust ⛔ stores a full Aadhaar number"* (s.8A(4)(b): *"collect, use, or store an Aadhaar number … for any purpose"*); every consent the person's own tick; a field worker later captures the same documents in a draft (row `13-9`, *"Story 3.16's rules; ⛔ gallery copy"*). ⚠ Item 1's *"The typed-in route is replaced"* is read against `-502` item 1's *"A for a member who typed their details in"* — O1. |
| `2026-11-27-516` Q1 C, Q2 A, told line (3) | Trustee-ratified | Row `13-9` reuses this story's capture: *"photos are taken inside the app, ⛔ copy in the worker's phone, an Aadhaar photo shows only its last four digits"* (told, ⛔ ratified); an unsubmitted DRAFT and its photos are deleted after 30 days (Q2 A — drafts only; PQ2 asks whether the same holds for a self-signup). |
| `2026-10-30-423` Q1 (a) A | Trustee-ratified | Once a member's death is reported their personal data is never erased — enforced by `resolveRtbfLegality` / `lockAndReadDeathReport`; every deletion this story adds re-checks it at execution (DL7). PQ4 is the one place it meets the Aadhaar Act. |
| `2026-10-31-424` Q1 (a) C | Trustee-ratified | A claim for a member *"never verified since"* is identity-checked first, by staff, at death — a member confirmed under E is no longer "never verified" (`-502` Supersedes). |
| `2026-11-26-508`, `-509` | Trustee-ratified; author-commit | The 3.13a card, its four reason lines and three how-lines, *"the words as written"*; the reason enum is CLOSED and the app parses it strictly. |
| `2026-09-08-210` cl.2 | author-commit (delegated) | Enum values may be minted without the Panel ([[project_enum_mint_authority_delegated]]) — the new strength, evidence kind, reasons, consent type and destruction reasons. ⚠ A new REASON's member WORDS are still the Panel's (PQ1). |
| ADR-0034 (`docs/adr/ADR-0034-object-storage-tier-policy.md`) | ADR, ratified for bank statements ONLY | Its ratification: *"The KYC-document … portions … remain unauthored and unratified … they stay owned by their own future stories."* ⇒ this story AUTHORS the KYC-document portion (Task 0.6); its two-trustee sign-off is a go-live leg (Row 61 (c)). |
| Niyamavali §2.1 (b) | rulebook, ⛔ ratified ([[feedback_niyamavali_rulebook_not_spec]]) | Identity verification (KYC) is one of the conditions of becoming a member; the section names ⛔ method. ⇒ consistent (Policy meaning). |
| Privacy policy (identity row; retention table) | private corpus, ⛔ ratified | Its identity row names DigiLocker and a manual route as the sources, and its retention table leaves the KYC horizon to counsel — it says nothing about keeping copies of ID documents (own words; ⛔ quoted). Must change before go-live (Row 61 (d)); ⛔ edited here (private repo). |
| `deferred-work.md` | records | Items that trigger on this row: PQ1's follow-up (*"DL7 keeps A's vocabulary and gains E's … (row `3-16` builds the uploads)"*); the follow-up's *"Q4 B's retention goes to row `3-16`"*; the counsel list (*"Trigger: before rows `3-16`, `3-17` (switch ON) or `13-9` go live"*); `3.13a-G3` (*"Owner: row `3-16`. Trigger: 3-16's create-story"*). Each gets a dated line (Task 8.4). |
| Roster Row 57 (a), (e) | roster | (a) stays OPEN *"until 3-16 ships E"*; (e) stays OPEN *"until 3-16 does it"* (classify the strength in N1a). Dated lines at Task 8.3. |

## 📜 Policy meaning (AI-10-1)

This story **CHANGES** a predicate that gates a member's access to a benefit: **who can be confirmed in life by staff** — the N1a map
`KYC_STRENGTH_STAFF_CHECKABLE` gains the new strength `documents_uploaded` = checkable (DL2). A member confirmed in life is
`trustee_verified`, and Story 6.39 then SKIPS its identity half when that member's family claims (`isIdentityCheckRequired`,
unchanged). It also adds an arm to 6.39's leaf copy `membershipCheckKycRoute` (a staff LABEL only — `isIdentityCheckRequired` is
unchanged: an unconfirmed `documents_uploaded` member is checked at death exactly like an unconfirmed typed-in member).
`isKycIdentityVerified` is NOT changed (`aadhaar_kyc` or `trustee_verified`).

**In the member's words:** *"If you cannot use DigiLocker when you join, you photograph your PAN card, your Aadhaar showing only its
last four digits, and your face, in the app. Staff then check them. Once staff confirm you, your family's claim will not wait for an
identity check after you die. If staff cannot confirm you, the app tells you why, and you can show an original photo ID to staff in
person or on a video call instead. The Trust keeps the photos while you are a member and deletes them if you withdraw or ask for your
data to be erased — but not once your death has been reported."*

⚠ Deliberately NOT in that sentence ([[feedback_story_validate_footguns]] #65 (c), #72 (b)):
- *"you can send the photos again"* — ⛔ route re-uploads after a "could not confirm" (DL11; the ruled fallback is a meeting, A). The
  how-line every reason uses names A, which IS built (3.13).
- *"the app tells you why"* is TRUE for the four existing reasons (`-508`'s words); for the two NEW reasons (DL10) it is true only
  once the Panel approves their words (PQ1) — until then the words are drafts behind the go-live leg Row 61 (a). Nothing is in
  production, so ⛔ member hears a draft.
- *"once your lock-in ends you become fully active"* — row `3-14` (⛔ built) produces `lock_in_expired`; until then a confirmation
  changes only the at-death half (Row 57 (d), unchanged).
- What happens to the photos of someone who never finishes joining, or of a terminated member — ⛔ ruled (PQ2, PQ3).

**Checked against the Niyamavali:** §2.1 (b) makes identity verification a condition of membership and names ⛔ method — this story
adds a method; ⛔ conflict found. (`-502` recorded the same check for the ruling: consistent with §2.1 (b).) ⚠ The privacy policy
(⛔ the Niyamavali) does not yet say the Trust keeps ID copies — a go-live leg, not a conflict with a rule.

## ⭐ THE INVARIANTS

- **I1 — A full Aadhaar number never leaves the phone, by design; and if one ever arrives, staff can destroy it at once.** The app's
  Aadhaar gate is FAIL-CLOSED: it accepts a photo only on POSITIVE evidence that the first eight digits are hidden (DL4). The server
  never reads text out of an image (⛔ server OCR — "collect" in s.8A(4)(b)). The staff destroy act (DL8) is the backstop.
- **I2 — No copy is left on the phone.** Capture is inside the app (DL3 — ⛔ the system camera app, which on some phones writes its
  own copy to the gallery); the captured file lives in the app's cache, is deleted after a successful upload, on retake and when the
  flow is left; ⛔ `MediaLibrary` / gallery write anywhere; screenshots are blocked on the capture and preview screens (O4).
- **I3 — ⛔ PAN number, Aadhaar digits or OCR text is ever stored, sent or logged.** The on-device OCR result is used in memory to
  decide and to blank, then dropped. ⛔ request carries it. The fraud register's PAN half waits on counsel (`-480` F2 A) — this story
  must not create a PAN field by the back door.
- **I4 — The bytes are encrypted before they reach the bucket** (O2, recommended): Tier-1 envelope (`encryptTier1`, a new field class)
  over the JPEG bytes; the object key is Tier-1 too. Reads go through the API, which decrypts, writes an awaited audit line FIRST, and
  answers with `Cache-Control: no-store`.
- **I5 — Storage consent before the first byte.** The upload route refuses unless an open `identity_document_storage` consent of the
  current version exists for the member (reg 16A(3), read by the session — ⛔ counsel's). The consent screen names the alternative
  (s.8A(3)(c) — the person may instead type their details and show an original ID to staff).
- **I6 — Only the two ruled checkers see the copies** — `member.validate_identity` (District Admin for their posting district,
  Pariwar Admin for any; Super Admin derived). Verifiers and helpline operators keep the reveal and the queue, ⛔ the detail, ⛔ the
  copies. Every view of every image is ONE awaited audit line; ⛔ bulk download; ⛔ thumbnail cache.
- **I7 — Every deletion re-checks the death lock at execution, under the lock** (`acquireErasureLocks` order; the `rtbf-legality`
  header: *any deferred or scheduled erasure must decide legality at execution time, after taking the locks*). A standing death report
  ⇒ the copy is KEPT, whatever triggered the deletion (`-423`), except as PQ4's answer will say (built meanwhile: kept).
- **I8 — 3.13's record keeps ⛔ copy and ⛔ reference** (3.13 N5 as amended by `-503` R1): a review writes `evidence_kind =
  'uploaded_documents'` into `member_identity_validations`; which upload set was reviewed is recorded on THIS story's side.
- **I9 — One live submission per member, serialised.** Upload, replace, submit and destroy take the member's advisory lock before
  their state read ([[feedback_story_validate_footguns]] #74 (a)); a submit can never pair a PAN from one attempt with an Aadhaar from
  another.
- **I10 — DigiLocker and the typed-in route are unchanged.** Every test of today's DigiLocker path and of `POST /member/kyc/manual`
  stays green unchanged (O1 keeps the typed-in route behind an explicit choice).

## Found facts (traced at `f6011d6b`, 2026-11-29)

**Server — KYC today**
- **F1 — The manual route.** `apps/api/src/modules/kyc/kyc.routes.ts`: `POST /api/v1/member/kyc/{initiate,confirm,manual}`,
  `GET …/kyc/status`, `GET …/kyc/profile-summary`, public `POST /api/v1/kyc/callback`. The manual handler (`kyc.handlers.ts`, the
  `manual` handler): scope tx → state read → `isManualFallbackEnabled` (409 `kyc.manual_fallback_disabled`) → state `pending-kyc`
  (409 `kyc.not_pending`) → refuse if a DigiLocker profile exists (409 `kyc.digilocker_profile_exists`) → encrypt name / dob / photo
  → `kyc.upsertMemberKycProfile` with `verificationStrength: 'self_declared'`, `source: 'manual'`, `trusteeVerified: false` →
  `projectMemberState` `member.kyc_manual_fallback` (`pending-kyc → pending-fee`, payload `{…auditShape, reason}` with `reason:
  'manual_fallback'`) → audit `member_kyc.manual` → `buildStatus`.
- **F2 — The fallback switch is INVERTED.** `manual-fallback-seam.ts` `KYC_MANUAL_FALLBACK_FLAG = 'kyc_manual_fallback'`: flag
  ENABLED ⇒ DigiLocker mandatory, manual HIDDEN; no version in force ⇒ `config.digilocker.manualFallbackEnabled`
  (`KYC_MANUAL_FALLBACK_ENABLED`, default true). The registry entry has `deadBy: '2026-12-31'`.
- **F3 — The manual contract** (`packages/contracts/src/kyc/signup.ts`, `KycManualSubmitRequest`, `.strict()`): `name:
  EnglishScriptName`, `dob` 1..40, optional `photo` data-URI ≤ 7,000,000 chars. ⚠ The server's global JSON `bodyLimit` is 1,048,576
  (`server.ts`), so a real photo here would be refused — moot: the app never sends one (F17). `MemberKycState =
  ['none','digilocker_verified','manual_pending']`.
- **F4 — `member_kyc_profiles`** (`packages/domain/src/schema/member_kyc_profiles.ts`): PK `member_id`; `name_ciphertext`,
  `dob_ciphertext` (Tier-1, not null); `photo_ciphertext` (Tier-1, nullable — a data-URI, *"no object/blob store in the stack"*);
  `aadhaar_masked_id` (Tier-3, DigiLocker's); `verification_strength` pgEnum `member_kyc_verification_strength` =
  `['aadhaar_kyc','self_declared','unverified']`; `source` pgEnum `['digilocker','manual']`; `trustee_verified` (only writer of `true`:
  `markKycTrusteeVerified`). Both enums were created in `0024` and have NEVER been altered. Mirrors: `contracts/src/kyc/profile.ts`
  `KycVerificationStrength` and the literal inside `KycProfileSummaryResponse` (`signup.ts`); `contracts/tests/kyc.test.ts`
  *"declares exactly the three values"*.

**Server — Story 3.13's substrate (the record this story writes)**
- **F5 — `member_identity_validations`** (`0218`, hand-authored — *"DO NOT REGENERATE"*): text CHECKs, ⛔ pgEnums.
  `evidence_kind` CHECK = `('photo_id_in_person','photo_id_video_call')`; the schema comment: *"Row `3-16` mints `uploaded_documents`
  … ⛔ here (nothing would write it)"*. `…_outcome_coherence_check`: `confirmed` ⇒ evidence AND document, ⛔ reason; `not_confirmed`
  ⇒ reason AND note; a mismatch reason (`IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT`) ⇒ evidence and document; `no_document_shown` ⇒
  evidence, ⛔ document; `member_not_reached` ⇒ neither. Append-only guard `member_identity_validations_reject_mutation()`; one live
  row per member (partial unique); supersession one-way; column UPDATE grant only on `superseded_at`, `superseded_reason`,
  `note_ciphertext`.
- **F6 — Lockstep pins that must move with the new values:** `contracts/src/members/identity-check.ts` (the mirror enums);
  `contracts/tests/members-identity-check.test.ts` — *"DL7 — ⛔ `uploaded_documents` in THIS story (row 3-16 mints it)"* asserts it is
  ABSENT, and a parse leg expects `evidence_kind: 'uploaded_documents'` to FAIL; `domain/tests/integration/rls/member-identity-validation-policy-regression.spec.ts`
  expects the DB CHECK to refuse `uploaded_documents`; `contracts/tests/members-identity-check-notice.test.ts` — *"an unknown reason
  (a future 3-16 code) is refused (`3.13a-G3`)"* using `'documents_unreadable'`; `domain/tests/kyc/identity-verified.test.ts` asserts
  `KYC_STAFF_CHECKABLE_STRENGTHS` equals `['self_declared']` and uses the placeholder `'document_checked'`. ⭐ Each is an EXPECTED
  edit (AC 15), ⛔ a regression.
- **F7 — The N1a map** (`packages/domain/src/kyc/identity-verified.ts`): `KYC_STRENGTH_STAFF_CHECKABLE = { aadhaar_kyc: false,
  self_declared: true, unverified: false } as const satisfies Record<MemberKycVerificationStrength, boolean>` — a new strength is a
  TS2741 until classified. Read by `markKycTrusteeVerified` (`inArray(…KYC_STAFF_CHECKABLE_STRENGTHS)`), the queue SQL
  (`sqlList(KYC_STAFF_CHECKABLE_STRENGTHS)`) and `identityValidationIneligibility`.
- **F8 — "Verified"** = `isKycIdentityVerified`: `verificationStrength === 'aadhaar_kyc' || trusteeVerified` — ⛔ reads N1a.
  6.39's LEAF copy `claim/membership-check-approval.ts`: `membershipCheckKycRoute` (`aadhaar_kyc` → `digilocker`; `trusteeVerified` →
  `trustee_verified`; `self_declared` → `typed_in_unchecked`; ELSE → `unverified`) and `isIdentityCheckRequired` (route ∉
  {digilocker, trustee_verified}); the lockstep test runs the enum × both flags × null, so a new strength joins it automatically. ⚠ An
  unconfirmed `documents_uploaded` member would fall to `unverified` — a staff LABEL that would be FALSE (DL2 (c)).
- **F9 — DL4 "awaiting a check"** (`identityValidationIneligibility`): no KYC row → strength not checkable → already verified → state
  ∉ `['lock-in','pending-valid']` → moderation `terminated`. Used by the writer, the reveal, the detail and the 3.13a notice; the
  queue SQL mirrors it and also excludes a standing death report.
- **F10 — The writer** `recordIdentityValidation` (`member/identity-validation.ts`): shape check (TS mirror of the coherence CHECK) →
  DEATH LOCK FIRST (`lockAndReadDeathReport`: `pg_advisory_xact_lock(intakeAdvisoryLockKey(pariwarId, memberId))`, then
  `isDeathReportStanding`) → eligibility → supersede + insert (`clock_timestamp()`) → on `confirmed` `markKycTrusteeVerified` → marker
  `member.identity_validation_recorded` → `member.kyc_completed` only from `pending-valid`. Refusal reasons `not_found | invalid_shape
  | not_eligible | death_reported`.
- **F11 — The admin API** (`apps/api/src/modules/identity-checks/`): queue `GET /api/v1/p/:pariwarId/admin/members/identity-checks`
  (reveal key); detail `GET …/admin/members/:memberId/identity-check` (`member.validate_identity`, awaited disclosure audit
  `admin_identity_check.identity_check_read`, 503 `identity_validation.audit_unavailable` on a failed write); record `POST
  …/identity-check` (Idempotency-Key; audit after COMMIT); reveal `POST …/identity-check/mobile`. `auditDisclosure` awaits
  `audit.writeAuditEntry` BEFORE returning data. The detail decrypts the typed-in identity only while awaited and throws 503
  `identity_unreadable` when a field cannot be read (⛔ degrades to null). Route chain `[requireAdminSession, scopeResolutionHook,
  resolveIdentityCheckScope(key, mode), gate(key)]`; ⛔ CI gate scans the module — the per-route chain tests are the guard.
- **F12 — The admin UI** (`apps/admin/src/modules/identity-checks/`): the detail derives its option lists from the i18n keys
  (`EVIDENCE = Object.keys(t.form.evidenceKinds)`, likewise documents and reasons) ⇒ ⚠ adding `uploaded_documents` to
  `form.evidenceKinds` would put it into the IN-PERSON confirm form's select; the history line formats `{how}` from the same map. The
  photo is `<img src={d.identity.photo}>` (a data-URI). `i18n-en.ts`'s header lists which strings were approved word for word, and
  when; `detail.lead` names only route A (*"Check them against an original photo ID, shown to you in person or on a video call. Do not
  copy or keep the document or its number."*).
- **F13 — The 3.13a member notice** (`GET /api/v1/member/identity-check-notice`; contract `members/identity-check-notice.ts` reuses
  the CLOSED reason enum, `.strict()`, and says a new reason *"would make an installed app's parse THROW and the card hide"*). The app
  card's two maps (`identity-check-notice-keys.ts`) are `satisfies Record<IdentityCheckNotConfirmedReason, string>`; every how-line
  names route A. The card's only action opens the help form preselected `kyc-trouble`.

**Server — storage, encryption, consent, audit**
- **F14 — Six per-purpose storage ports** (`packages/platform-adapters/src/*-storage/`: claim-document, bank-statement,
  self-verify-screenshot, helpdesk-attachment, memorial-photo, snapshot), each with gcs / in-memory / local-fs (snapshot: no
  local-fs). Interfaces live in `@twt/contracts` (e.g. `MemorialPhotoStorage`: `put`, `signedReadUrl`, `delete` (required),
  `getBytes` → `null` on 404). Rule: ONE port per purpose (*"a NEW port instance, the 6.5 PATTERN"*). Wiring in `apps/api/src/deps.ts`
  by env var (`MEMORIAL_PHOTO_BUCKET` etc. ⇒ GCS, else local-fs); `apps/jobs/src/boot.ts` wires its own. ⛔ Terraform bucket exists for
  any of them (memorial is *"env-only"*).
- **F15 — ⚠ Nothing encrypts stored file BYTES.** The GCS adapters `save` plain bytes; ⛔ CMEK / `kmsKeyName` anywhere; object keys are
  plain `text` columns. "Tier-1 object store" appears only in comments; ADR-0034's *"stored encrypted at rest under the Story 1.5
  envelope-encryption model"* is a policy statement the adapters do not implement. `encryptTier1(plaintext: Uint8Array, context,
  kms, kekRef)` takes BYTES (`packages/domain/src/encryption/envelope.ts`); `serializeEnvelope` → `enc:v1:<base64-json>`.
- **F16 — Uploads are multipart to the API, never a signed upload URL.** `@fastify/multipart` global `limits: { files: 1, fileSize:
  CLAIM_DOCUMENT_MAX_BYTES + 64 KiB, fields: 8 }`; routes override per request (`request.parts({ limits })`, memorial). Memorial's
  Send: magic-byte type check + `stripMemorialPhotoMetadata` (`apps/api/src/modules/memorial/photo-metadata.ts`, total, ⛔ throws)
  BEFORE `put`, Idempotency-Key, and a best-effort delete of its own `put` on rollback. Multipart routes are documented by hand
  (⛔ `.openapi()`, `consumes: ['multipart/form-data']`). Every cap is 10 MiB (bank statements 5 MiB). Tests fake storage through
  `apps/api/tests/integration/_setup.ts`'s in-memory adapters and override hooks.
- **F17 — Erasure.** `anonymizeMember` (`member/anonymize.ts`) blanks KYC name / dob to the encrypted sentinel and NULLs photo and
  `aadhaar_masked_id`; it RETURNS memorial photo keys and the caller deletes them after commit, best-effort
  (`deleteMemorialPhotosAfterErasure`). Exactly two callers (`rtbf/handlers.ts`, `member-data-rights/handlers.ts`), pinned by
  `apps/api/tests/unit/erasure-and-death-report-fence.test.ts`. Death certificates are deliberately never erased (`-243`).
  `resolveRtbfLegality` returns `death_reported` first; `acquireErasureLocks` takes the intake key then the RTBF key.
- **F18 — Withdrawal** (`POST /api/v1/member/withdrawal`) is legal only from `active` / `active-in-grace` / `lapsed-unpaid`, refuses
  under a death report (`lockAndReadDeathReport`), and DELETES NOTHING — erasure is a separate step from `withdrawn`.
- **F19 — ⛔ job deletes anything from object storage** (`apps/jobs/src`); retention exists only as row purges (device tokens, SMS
  delivery prune, lead hand-off fields, the data-export TTL vacuum).
- **F20 — Data export** (`data-export/assemble.ts`): eight files; the KYC photo is NEVER exported (`photoPresent` only); sections are
  `.strict()` contracts validated by `SECTION_SCHEMAS` in `apps/jobs/src/data-export.ts` (a new key needs both,
  [[project_data_export_sections_strict_parsed]]). The 3.13 validation history (incl. `evidence_kind`) is exported, its contract field
  typed `IdentityCheckEvidenceKind.nullable()` ⇒ the new evidence kind flows into the export contract automatically.
- **F21 — Consent** (`packages/domain/src/schema/consent_records.ts`): pgEnum `consent_type` (`tc_acceptance`, … `whatsapp_opt_in`,
  `telegram_opt_in`, …) extended before by `ALTER TYPE … ADD VALUE` (the 5.4 / 0058 precedent); writer `recordConsent` /
  `revokeConsent` (`packages/domain/src/consent/write.ts`); exported in `consent_records.json`.
- **F22 — Audit.** Request-path `emitAuthAudit` (context stored only as a SHA-256 hash; `resourceLocator` `/^[a-z0-9][a-z0-9:_.-]{0,127}$/`);
  the CLOSED action union `AuthAuditEventType` (`apps/api/src/audit/audit-sink.ts`); `auditDisclosure` is the awaited shape.
- **F23 — Field classes** (`packages/domain/src/encryption/field-classes.ts`): `member_kyc`, `memorial`, … — a new class is one
  constant + its README row.
- **F24 — The member lifecycle.** `pending-kyc` (the stream's first state, `member.signup_initiated`) → `kyc_manual_fallback` /
  `kyc_completed` → `pending-fee` → `vyawastha_shulk_paid` / `joining_submitted` (3.17) → `lock-in`. So the uploads happen while the
  person is NOT yet a member (`-516`'s and 3.17's *"only Submit makes them a member"*). `withdrawn` from the post-active states;
  `anonymized` (RTBF) from any; termination is an OVERLAY (⛔ a state) and can be undone on appeal (13.1f / Epic 10).

**Mobile**
- **F25 — Platform.** Expo SDK 55 (`expo ~55.0.28`), RN 0.83.6, React 19.2, New Architecture ON (`expo-build-properties`), CNG
  (⛔ `android/` / `ios/` checked in), EAS `development` profile with a dev client. `app.config.ts` + the pinned fixture
  `tests/fixtures/app-config-prototype.json` (`scripts/check-app-config.mjs`, `tests/unit/app-config.test.ts`) ⇒ a new config plugin
  changes the fixture.
- **F26 — ⛔ camera module, ⛔ OCR, ⛔ image editing.** Installed: `expo-image-picker`, `expo-document-picker`, `expo-file-system`
  (new `File` / `Paths` API), `expo-sharing`. NOT installed anywhere: `expo-camera`, `react-native-vision-camera`,
  `expo-image-manipulator`, `expo-media-library`, `expo-screen-capture`, any ML Kit / text-recognition package, Skia. ⛔ native camera
  or photo-library usage text is configured (the only native permission string is `contactsPermissionText()` — the model to follow).
- **F27 — The KYC step is ONE route with an internal state machine**: `apps/mobile/app/(signup)/kyc.tsx`, `type Step = 'choose' |
  'digilocker' | 'confirm' | 'manual' | 'done'`. `WIZARD_STEPS = ['tc','assisted','kyc','workplace','nominees','medical','whatsapp',
  'payment']` (`lib/wizard-steps.ts`); `(signup)/_layout.tsx` derives "Step N of M" from the TRAILING SEGMENT ⇒ ⚠ a new route
  segment that is not in `WIZARD_STEPS` breaks the progress line (DL5 keeps the flow inside `kyc.tsx`). kyc.tsx reads
  `memberAuth.kycStatus()` for `manualFallbackEnabled` on mount (a failed read keeps `true`); a DigiLocker failure calls
  `offerManualFallback()`. The manual step calls `memberAuth.kycManualSubmit({ name, dob })` (JSON). ⚠ The optional photo was NEVER
  built (*"The Aadhaar-photo CAPTURE control is deferred (needs an image picker dep)"*; the key `kyc.manual_photo` exists, unused).
  kyc.tsx's `<H2>` has ⛔ `accessibilityRole="header"`.
- **F28 — Uploads from the app** all use multipart `callMultipart` (`packages/api-client/src/index.ts`): RN `{ uri, name, type }`
  descriptor, bearer auth, `idempotency-key` header, errors → `ApiError(status, code, message, details)`; ⛔ progress events. The death
  certificate uses `ImagePicker.launchCameraAsync({ quality: 0.8 })` — the SYSTEM camera; ⛔ code deletes camera cache files afterwards.
  Memorial copies the pick into `Paths.document` and deletes it with `file.delete()` — the only local-file lifecycle in the app.
- **F29 — Mobile conventions.** i18n `packages/i18n/locales/{en,hi}/common.json` (flat keys; `kyc.*`; an unknown key THROWS; default
  locale `hi`); `useT` from `@twt/i18n/react`; parity `pnpm --filter @twt/i18n i18n:check-parity`; microcopy gate `microcopy.yaml`
  (forbidden: passbook, receipt, invoice, report; customer, donor, user in member copy) — `kyc.tsx` is in `code_globs` by name, so a
  NEW file must be added by name; `announce()` (`lib/announce.ts`, the only caller of `announceForAccessibility*`, ESLint-enforced);
  error lines `Text accessibilityRole="alert"` sent once per SET (3.15a/c/d); `noTextWrap` + own `Text` in a Tamagui `Button`; ⛔
  `disabled` on an `Input`; refs for double-tap guards; ⛔ `t` in effect deps. Tests: vitest, `tests/unit/**/*.test.ts`, jsdom per
  file, hand-written mocks, a REAL `<LocaleProvider>`; the signup harness `kyc-manual-render.test.ts` and `assisted-step-render.test.ts`.
- **F30 — The 3.13a home card** (`components/identity-check/IdentityCheckNoticeCard.tsx`) sits above `<LockInClockWidget />`; the
  query re-reads on focus and foreground; ⛔ route back to KYC from the card.

**Outside the code (web, 2026-11-29)**
- **F31 — Masked Aadhaar.** UIDAI: a masked Aadhaar replaces the first 8 digits with "xxxx-xxxx" and shows only the last 4; it is
  chosen at download (myAadhaar / mAadhaar, OTP to the registered mobile). The CURRENT secure QR carries the last 4 digits (plus
  name, DOB, gender, address, photo, signed by UIDAI); ⚠ a secondary source says the OLDER QR on Aadhaar letters / e-Aadhaar carried
  the FULL number — UIDAI's own page says only "demographic information". ⇒ the QR must be blanked whatever it holds (DL4). The e-Aadhaar
  PDF may also show the 16-digit VID. Sources: uidai.gov.in "What is Masked Aadhaar?", uidai.gov.in "Secure QR Code Reader",
  medium.com/karana "What UIDAI doesn't tell you about offline use of Aadhaar".
- **F32 — On-device OCR on Expo needs a dev build** (⛔ Expo Go): candidates `@react-native-ml-kit/text-recognition` (ML Kit, image
  file in, MIT; ⚠ New-Architecture support to be CONFIRMED in the spike) and Infinite Red's `react-native-mlkit` text recognition (an
  Expo module). Drawing the blanking needs an image library (Skia or an Expo image-manipulation module that can draw — `expo-image-manipulator`
  crops, rotates and resizes but ⚠ does not draw rectangles). All candidates are the spike's to choose (Task 1).
- **F33 — A same-phone masked e-Aadhaar cannot be photographed by that phone.** A person who downloads the masked e-Aadhaar PDF on the
  phone they are joining with must photograph a PRINT or another device's screen. ⛔ PDF / gallery pick is offered (DL3) — a usability
  cost stated in the spike's branch (b) and in O1.

## Build decisions — PROPOSED 2026-11-29 (create-story); answered by BigDev at Task 0.2 and recorded in the author-commit `-531`

<!-- Every DL below is the author's (§0 split) unless it says "PQ". Each carries its recommendation; BigDev answers O1–O7 at Task 0.2. -->

**DL1 — Where it lives.** ONE new storage port `identity-document-storage` (gcs / in-memory / local-fs, the memorial shape: `put`,
`getBytes` → `null` on 404, `delete` REQUIRED; ⛔ `signedReadUrl` — DL6), its interface in `@twt/contracts`
(`packages/contracts/src/kyc/identity-document-storage.ts`), wired by env `IDENTITY_DOCUMENT_BUCKET` in `apps/api/src/deps.ts` and
`apps/jobs/src/boot.ts`. Domain: `packages/domain/src/kyc/identity-documents.ts` (writes, reads, destruction, the sweep's selection),
schema `packages/domain/src/schema/member_identity_documents.ts`. API: a new module `apps/api/src/modules/kyc-documents/` (member
routes) and additions to `apps/api/src/modules/identity-checks/` (staff routes). Jobs: `apps/jobs/src/identity-document-sweep.ts`.
⛔ reuse of another purpose's port (F14's rule). ⛔ new package ([[feedback_no_premature_package]]) — but the metadata stripper now has
a SECOND consumer, so `stripMemorialPhotoMetadata` is extracted to a shared module in `apps/api/src/lib/` (JPEG half reused; its tests
move with it; memorial's behaviour byte-for-byte unchanged).

**DL2 — The new values (minted under `-210` cl.2).**
(a) `member_kyc_verification_strength` gains **`documents_uploaded`** — the strength of an identity the person TYPED (name, DOB)
and backed with uploaded PAN + masked Aadhaar + selfie. `source` stays `manual` (⛔ new source — the person still typed the two fields).
(b) N1a: `documents_uploaded: true` (staff-checkable). This is the predicate change the Policy meaning names.
(c) 6.39's leaf `membershipCheckKycRoute` gains `documents_uploaded` → a NEW route **`documents_unchecked`** (⛔ `unverified`, which
would be a false label; ⛔ `typed_in_unchecked`, which would hide that copies exist); `isIdentityCheckRequired` is UNCHANGED (still
required unless digilocker / trustee_verified). Its staff label on the claim console is ONE new staff line (DL12 (g)) — `-501`'s *"⛔
change to 6.39's gate except one staff label"* pattern. ⚠ The claim console does NOT show the copies (DL11 (c)).
(d) `member_identity_validations.evidence_kind` gains **`uploaded_documents`**; `document_kind` is NULL for it (the documents are
fixed by the route — PAN + masked Aadhaar); the coherence CHECK is rebuilt (AC 8).
(e) `not_confirmed_reason` gains **`documents_unreadable`** (a photo too blurred, cropped or dark to check) and
**`aadhaar_number_visible`** (written ONLY by the destroy act, DL8). Coherence for `uploaded_documents`: `details_do_not_match`,
`photo_does_not_match`, `documents_unreadable`, `aadhaar_number_visible` allowed; `no_document_shown` and `member_not_reached` refused
with this evidence kind (they describe route A / ⛔ contact). The NEW reasons are refused with A's two evidence kinds.
(f) `consent_type` gains **`identity_document_storage`**.
(g) Destruction reasons (this story's table): `replaced_before_submit`, `aadhaar_number_visible`, `member_withdrew`, `erased`,
`signup_not_finished` (PQ2's built-meanwhile), and ⛔ others.
⚠ Every pgEnum addition is `ALTER TYPE … ADD VALUE` in `0222`; ⚠ PostgreSQL refuses to USE a value added by `ADD VALUE` in the SAME
transaction ("unsafe use of new value") — if the migrator wraps a file in one transaction, the CHECK / default / seed that names the
new value must go in a SECOND migration (`0223`) or avoid naming it (Trap 2).

**DL3 — Capture (O3).** **Recommended: `expo-camera`'s in-app `CameraView`** for all three photos — PAN (back camera), Aadhaar FRONT
side (back camera), selfie (FRONT camera) — with `takePictureAsync({ exif: false, quality: ≈0.8 })` into the app cache. ⛔ system camera
app (`launchCameraAsync`): some Android camera apps also write their own copy to the gallery, which I2 forbids and the app cannot
undo. ⛔ gallery or file pick for any of the three (⛔ a pre-existing copy; ⛔ a photo of a photo from the gallery). The captured file is
deleted after a 2xx upload, on retake, on leaving the flow (blur / unmount) and on app start (a sweep of the flow's own cache folder —
a killed app leaves nothing). A native camera usage string is added through `expo-camera`'s config plugin, built like
`contactsPermissionText()` (English, the Trust name from `EXPO_PUBLIC_TRUST_NAME`); the app-config fixture is updated (AC 15). A denied
permission shows a line and an "Open settings" button (`Linking.openSettings()`), ⛔ a dead end.
**Alternative (not recommended):** `expo-image-picker.launchCameraAsync` (already installed) — cheaper, but I2 cannot be promised.

**DL4 — The Aadhaar gate and the masking spike (Task 1).** The gate runs ON THE PHONE on the captured still, BEFORE upload, with
on-device OCR (F32) and barcode detection:
(a) **Positive evidence is required** to accept: EITHER the UIDAI masked pattern (`xxxx xxxx dddd` / `XXXX-XXXX-dddd`, any separator,
case-insensitive x) is found, OR the app has blanked the first eight digits itself (branch (a) below) and a SECOND OCR pass over the
blanked image finds exactly four visible digits in that group. In EVERY case: ⛔ run of 12 digits (with or without separators) may
remain anywhere in the image (a 16-digit VID is also blanked); every QR / barcode region is blanked to opaque. Nothing found ⇒ refused
("We could not read this photo. Retake it in good light, flat, with the whole card in the frame.") — ⛔ upload. Fail-closed: an OCR
error is a refusal, ⛔ a pass.
(b) **The spike decides between two branches**, by a criterion fixed NOW so the result cannot be argued after the fact:
  - **Branch (a) — the app blanks a full card.** Shipped ONLY IF, on the spike's synthetic set (≥ 40 stills: printed letter,
    e-Aadhaar print, PVC card, the masked download; flat / tilted ≤ 20° / curved; bright / dim / glare; two devices including the
    Pixel_9 AVD with file input and one physical Android phone if BigDev has one), (i) the gate passes ZERO images on which a full
    12-digit number or an unblanked QR is still legible, AND (ii) a correctly blanked result is produced for ≥ 80 % of the full-card
    stills. The person is shown the BLANKED preview and must confirm it before upload.
  - **Branch (b) — only the UIDAI masked Aadhaar.** If (i) or (ii) fails: the app does not blank; it accepts only a still on which the
    masked pattern is found (and still blanks the QR and any 12-/16-digit run). The screen tells the person how to get the masked
    Aadhaar from UIDAI and that they must photograph a printout or another screen (F33). ⚠ Cost: more people fall back to O1's typed
    route + a meeting.
  - **If even (i) cannot be met in branch (b)** — the gate itself passes a legible full number — STOP and tell BigDev before any
    capture code is written: the upload route's premise (I1) fails and the destroy act alone is not an acceptable control.
(c) The spike's result (branch, the measured numbers, the library choices and their New-Architecture status, the APK size change) is
recorded in the Debug Log and as a dated line on Row 61 (e), and BigDev confirms the branch before Task 4 (Task 1.6).
(d) The PAN and the selfie get ⛔ OCR and ⛔ gate (⛔ number is read off a PAN — I3); the PAN photo is checked only for being a usable
image (non-empty, decodable).

**DL5 — The member flow (inside `kyc.tsx`).** `Step` gains `'documents'`; the flow is a component tree under
`apps/mobile/components/identity-documents/` rendered by `kyc.tsx` (⛔ new route segment — F27's progress line; the 13-9 worker app
will reuse the components). Order: (1) **consent** — what is kept, why, for how long (Q4 B in plain words), who sees it (the District
Admin / Pariwar Admin), that a full Aadhaar number is never kept, and the alternative (type your details and show an original ID to
staff) — ONE unticked box + Continue (⛔ pre-ticked, `-482` item 2); (2) **PAN** capture → preview → Use / Retake → upload; (3)
**Aadhaar** capture → gate → (branch (a): blanked preview) → Use / Retake → upload; (4) **selfie** → preview → Use / Retake → upload;
(5) **your name and date of birth** (the existing manual fields and checks — `EnglishScriptName`, `lib/kyc-manual-name.ts`);
(6) **review** — the three ticks (⛔ images from the server; the local previews are gone after upload), the typed name and date, and
Submit. Each upload is its own request (the global `files: 1`), so a dropped connection loses one photo, ⛔ three. Resume: on mount the
flow reads `GET …/kyc/documents` and skips the kinds already held. Entry points: the existing "manual" choice on `choose` (O1), and
`offerManualFallback()` after a DigiLocker failure. When `manualFallbackEnabled` is false the documents flow is hidden exactly as the
manual step is today (the same seam, F2).

**DL6 — Storage and reads (O2).** **Recommended:** the JPEG (metadata stripped server-side, DL1) is envelope-encrypted with
`encryptTier1` under a NEW field class `member_identity_document` (context `{ pariwarId, fieldClass }`) and the SERIALISED envelope is
the stored object; the object key `pariwar/{p}/identity-documents/{memberId}/{documentId}` (opaque, minted by the server, ⛔ to the
client) is stored Tier-1 (`storage_object_key_ciphertext`). Staff read each image through the API (DL9): decrypt in memory, ONE
awaited audit line FIRST, then the bytes with `Content-Type: image/jpeg`, `Cache-Control: no-store`, `Content-Disposition: inline`,
`X-Content-Type-Options: nosniff`; ⛔ GCS signed URL exists for this purpose (a URL that outlives a destroy is the hazard DL8 removes;
the epic's *"short-lived signed reads"* is met by the admin's short-lived session + per-view authorisation, a deviation recorded in the
author-commit by name). Caps: 10 MiB per image after stripping (the house cap); JPEG only by magic bytes (the camera's output).
**Alternative (not recommended):** plain bytes in the bucket (relying on Google's default at-rest encryption) + 300 s GCS signed URLs,
as every other port does today — cheaper, but the bucket then holds readable ID copies and a destroyed copy stays readable through an
already-issued URL until it expires.

**DL7 — Retention (Q4 B) and the sweep.** A row is HELD until one of:
(a) **replaced before submit** — a second upload of the same kind in the open draft destroys the earlier one in the same transaction
(the person's own retake; ⛔ a member's held copy yet);
(b) **the member withdraws** — the withdrawal handler marks every held copy `member_withdrew` IN its own transaction (it already holds
the death lock — F18);
(c) **the member's data is erased** — `anonymizeMember` marks every held copy `erased` and RETURNS their object keys, exactly as it
returns memorial photo keys; both callers delete them after commit (F17's pattern; the fence test is extended, ⛔ widened);
(d) **the destroy act** (DL8);
(e) **PQ2 — a signup never finished:** built meanwhile (O7, recommended) — the sweep marks `signup_not_finished` every held copy of a
person still in `pending-kyc` / `pending-fee` whose NEWEST copy is older than 30 days (`-516` Q2 A's figure for drafts, applied to a
self-signup by OUR reading, PUT to the Panel). A person who later finishes joining has `documents_uploaded` with no copies — the staff
detail says so and the A form is the route (DL9 (d)).
(f) **PQ3 — termination:** built meanwhile — KEPT (⛔ deletion on termination; it can be undone on appeal). (g) **PQ4 — unmasked copy
after a death report:** built meanwhile — KEPT (the destroy act is refused under a death report, as every 3.13 act is; `-423` stands).
**Mechanics:** "destroyed" is a row transition (`destroyed_at`, `destroyed_reason`, `destroyed_by_actor_id`) inside the deciding
transaction; deleting the OBJECT happens after commit (synchronously in the request where there is one) and the row records
`object_deleted_at`, then NULLs `storage_object_key_ciphertext`. The sweep job (`identity-document-sweep`, a 15-minute cadence) (i)
retries every destroyed row whose object is not yet deleted — backoff sized in TIME, ⛔ a flat attempt count, and a row that always
fails is reported, ⛔ allowed to block the rows behind it ([[feedback_story_validate_footguns]] #68 (a)–(b)); (ii) applies (e). Every
mark re-checks the death lock under `acquireErasureLocks` (I7) — under a standing report the mark is refused and the copy stays
held; an already-marked row whose object is not deleted when a report arrives is still deleted (the decision was taken before the
report). The jobs pool is BYPASSRLS ⇒ every sweep query names `pariwar_id` explicitly ([[feedback_story_validate_footguns]] #62 (b)).
The upload handler (replace), the withdrawal, the two erasure callers, the destroy act and the sweep are the ONLY callers of the mark functions (a source fence, AC 13).

**DL8 — The destroy act.** `POST /api/v1/p/:pariwarId/admin/members/:memberId/identity-check/aadhaar-destroy` (key
`member.validate_identity`, Idempotency-Key, body `{ note }` — the note required, Tier-1 like 3.13's). In ONE transaction, in 3.13's
order: death lock FIRST (refused 409 `death_reported` — PQ4 built meanwhile) → DL4 eligibility (awaited) → the live Aadhaar copy marked
`aadhaar_number_visible` with the actor → 3.13's writer records `not_confirmed` / `uploaded_documents` / `aadhaar_number_visible`
(supersede + insert + marker event, exactly as a manual record). After COMMIT the object is deleted at once; a failure leaves it to
the sweep (DL7 (i)) and the response says `object_deleted: false` (the staff line says it will be deleted within minutes — DL12).
Audit `admin_identity_check.identity_document_destroyed` (actor, member, document id, reason — ⛔ the note, ⛔ the bytes), written
awaited after commit ⇒ on a failed audit write the act still stands (it is a destruction) and a 503 tells staff to reload.

**DL9 — The staff review (extends 3.13).** (a) The detail response gains `documents: { document_id, kind, captured_at }[] | null` —
non-null only while awaited (DL4 of 3.13), the strength is `documents_uploaded`, and every held copy of the SUBMITTED set reads; ⛔
bytes inline. (b) `GET …/identity-check/documents/:documentId` — DL6's read: the same chain and key as the detail, the same awaited /
⛔ death-report conditions, the document must belong to the member's submitted set and be held (else 404 `identity_validation.not_found`);
the audit line `admin_identity_check.identity_document_viewed` (actor, member, document id, kind) is awaited and persisted BEFORE a byte
is sent, 503 on a failed write (the `auditDisclosure` shape). (c) The admin page fetches each image with the session cookie into a
`blob:` URL, revokes it on unmount and on route change, and never `<img src=>`s the API URL (⛔ browser cache). (d) For a
`documents_uploaded` member the page shows the three images beside the typed name and date, a lead line written for E (DL12 (a)), a
NEW "Check the uploaded photos" form (Confirm | Could not confirm with the four upload reasons) and the destroy act; the existing A
form stays available below it (the ruled fallback). If the copies are gone (DL7 (e)), the page says so and shows only the A form. ⚠
F12: the A form's option lists must NOT gain `uploaded_documents` or the two new reasons — split the maps (AC 9). (e) Queue: unchanged
columns; the entry gains a plain `route: 'documents' | 'typed'` field so staff can see which members have photos waiting (⛔ name).
⛔ new permission key (catalog stays 67 / 99).

**DL10 — The member is told (Q2 C, 3.13a).** The two new reasons join the CLOSED contract enum and the app's two `satisfies` maps;
reason lines `identity_check.notice.reason.documents_unreadable` and `…aadhaar_number_visible` are DRAFTED in Hindi and English (shown
to BigDev in Hindi first — [[user_bigdev_reads_hindi_member_copy]]); both use the existing how-line `identity_check.notice.how` (route
A — built). PQ1 asks the Panel to approve the two lines. **`3.13a-G3`'s "older installed app"**: ⛔ installed app exists (nothing is in
production), and the app and the API ship together at go-live ⇒ ⛔ compatibility shim; the dated line says so and names the trigger
(the first production release — any later new reason needs a tolerant parse first).

**DL11 — Out of scope (each with an owner).** (a) **Re-upload after "could not confirm"** — ⛔ built; the ruled fallback is a meeting
(A). A `deferred-work.md` item, owner BigDev. (b) **The field worker's capture** — row `13-9` (reuses DL3–DL5's components). (c)
**Showing the copies to the at-death identity check** (6.39's console) — `-502` Q4 B's description says the documents are *"there if
… the after-death check need them"*, but a claim-console reader is a new surface and a new reader set ⇒ a `deferred-work.md` item,
owner row `6-39`'s next story; ⛔ built. (d) **Withdrawing the storage consent alone** — ⛔ route (DPDP s.6(4)); erasure (RTBF) and
withdrawal delete the copies. A counsel-list line. (e) **A PDF / gallery pick of the masked e-Aadhaar** (F33). (f) **Automatic face
match, liveness, PAN validation against any registry** — ⛔ (the ruled check is a person looking). (g) **The typed-in route's unused
`photo` field** — left as is (I10).

**DL12 — Words (O6 — approved word for word at Task 0.2, recorded in `-531`).** Member (Hindi + English, BigDev's; the consent text
also counsel's before go-live — Row 61 (b)): the consent screen; the three capture screens' guidance; the gate's refusals (a, b);
the branch (b) "how to get a masked Aadhaar" line; the permission-denied line; the review screen; the two new reason lines (PQ1 — the
Panel's). Staff (English, BigDev's): (a) the E lead *"Check that the name and date of birth on the PAN card and the Aadhaar match
what the member typed, and that the selfie matches the photos on both cards. If anything does not match, record "could not confirm";
staff may then arrange a meeting."*; (b) the form title *"Check the uploaded photos"*; (c) the two new reason labels; (d) the destroy
button *"Destroy this Aadhaar photo — it shows the whole number"* and its confirm line *"The photo is deleted at once and cannot be
recovered. The member is told their identity could not be confirmed."*; (e) *"The uploaded photos were deleted. Use the form below."*;
(f) *"Deleted. The stored copy will be removed within a few minutes."* (when `object_deleted: false`); (g) 6.39's console label for
`documents_unchecked` *"Photos uploaded, not yet checked"*; (h) the queue's route cell *"Photos"* / *"Typed in"*. ⛔ microcopy-gate word.

**DL13 — Go-live (Row 61, `identity-documents-live`).** Legs: (a) PQ1–PQ4 ruled and reflected; (b) counsel's question (2) (masked-copy
guarantee + reg 16A(3) storage consent) answered, OR recorded un-answered by BigDev's explicit call; (c) ADR-0034's KYC-document
portion signed off by two trustees; (d) the privacy policy amended (private repo) and the consent text reviewed; (e) the spike result
recorded (DL4 (c)) and the Android device pass run on the final build (camera, gate, TalkBack, ⛔ gallery copy proven with `adb shell
ls` of the DCIM / Pictures folders and `content query --uri content://media/external/images/media` before and after); (f) the admin
real-browser pass (detail with images, both forms, destroy, the death-lock banner); (g) the bucket provisioned (env-only, uniform
access, ⛔ public access, a lifecycle rule ⛔ set — deletion is the app's) and its name recorded. It blocks ⛔ build and ⛔ merge.

## Open items for BigDev — Task 0.2 (each with a recommendation)

| | Question | Recommended | Why / cost |
|---|---|---|---|
| **O1** | A person without a PAN card or without an Aadhaar card — can they still join? | **Keep the typed-in route behind an explicit choice** (*"I don't have a PAN card or Aadhaar card"*) on the documents flow's first screen and on `choose`; those members are checked by A (built). | `-502` item 1 keeps A *"for a member who typed their details in"*, and E's accepted cost is *"a member without a PAN card cannot use E"* — refusing them would exclude members, a change of what the Trust owes (the Panel's). `-482` item 1's *"typed-in route is replaced"* is the author's and is narrowed BY NAME in `-531`. Cost: an impostor can pick "no PAN" — they then face A, the stronger check. |
| **O2** | How are the copies protected? | **Envelope-encrypt the bytes + API-streamed, audited, no-store reads** (DL6). | The first ID copies the Trust holds; a destroy is then final. Cost: more code than the house pattern; ADR-0034's KYC portion states it (Task 0.6). |
| **O3** | Which camera? | **In-app `expo-camera`** (DL3). | Only an in-app camera can promise "⛔ copy in the gallery". Cost: a new native dependency and a rebuild of the dev client. |
| **O4** | Block screenshots on the capture and preview screens? | **Yes** — `expo-screen-capture` (`usePreventScreenCapture`) on those screens only. | A screenshot lands in the gallery. Cost: one more native dependency; a person cannot keep their own screenshot (they hold the originals anyway). |
| **O5** | Is anything about the copies in the member's data export? | **The list only** — kind, the date taken, held / destroyed and the reason; ⛔ image (the export carries ⛔ file bytes today, F20). | The export is a ZIP that ends up on a phone or a computer — an ID copy there is exactly what I2 avoids. Cost: the person cannot download their own copies (they hold the originals). |
| **O6** | The words (DL12). | **Approve as drafted** (member words after you read the Hindi). | — |
| **O7** | PQ2's built-meanwhile: delete the copies of someone who never finishes joining after 30 days? | **Yes** (DL7 (e)) — the narrow side, and the Panel's own figure for drafts. | Cost: someone who returns on day 31 and finishes is checked by A. Deleting is irreversible — but nothing is in production. |

## Acceptance Criteria

1. **The spike decides the Aadhaar gate before any capture code.** Task 1 runs on synthetic stills only and records: the OCR and
   drawing libraries chosen and whether each supports the New Architecture on SDK 55; the measured numbers for criteria (i) and (ii)
   of DL4 (b); the branch; the release APK size change. BigDev confirms the branch (Task 1.6) before Task 4 starts. If criterion (i)
   fails even for branch (b), work stops and BigDev is told; no capture code is written.

2. **Consent first.** The documents flow opens on a consent screen whose box starts unticked; Continue is disabled until it is ticked.
   Continue records an `identity_document_storage` consent (current text version) through `recordConsent` via `POST
   /api/v1/member/kyc/documents/consent` (idempotent: an open consent of the same version is reused). Every upload is refused 409
   `kyc_documents.consent_required` without an open consent of the current version. The screen names what is kept, for how long,
   who sees it, that a full Aadhaar number is never kept, and the alternative (O1).

3. **Capture, in the app, with no gallery copy.** PAN and Aadhaar use the back camera, the selfie the front camera, all through the
   in-app camera (DL3, as answered at O3). No code path in the flow reads from or writes to the photo library, the media store or the
   file picker. The captured file is in the app's cache and is deleted after a successful upload, on retake, when the flow is left, and
   by a start-up sweep of the flow's cache folder (unit-proved with the `expo-file-system` fake; device-proved at Row 61 (e)). A
   denied camera permission shows a line and an "Open settings" button. Screenshots are blocked on the capture and preview screens
   (if O4 is yes).

4. **The Aadhaar gate is fail-closed (DL4).** A still is accepted only on positive evidence that the first eight digits are hidden
   (the masked pattern, or — branch (a) only — the app's own blanking re-read by a second OCR pass); every QR / barcode region and every
   12- or 16-digit run is blanked before upload; an OCR or detection error refuses. The person sees exactly the image that will be
   uploaded and presses "Use this photo" to send it. Unit legs run the decision function over OCR results (fixtures of recognised
   text blocks with boxes — not images): masked pattern → pass; full number only → refuse (branch (b)) / blank-then-verify (branch (a));
   full number left after blanking → refuse; no text → refuse; OCR throws → refuse; a 16-digit VID → blanked; a QR box → blanked.
   Each is red on its mutant (the pass made unconditional; the second pass skipped; the QR blank removed).

5. **No identifier text leaves the phone or is stored.** The upload request carries only the image and its `kind`; the OCR result is
   not in any request, log line, analytics event or persisted state (a test asserts the `callMultipart` form fields equal `['file',
   'kind']`). The server never runs OCR or barcode detection. No column named for, or holding, a PAN number or Aadhaar digits is added.

6. **The member routes.** All under `requireMemberSession`, behind the same fallback seam as the manual route (`isManualFallbackEnabled`
   — 409 `kyc.manual_fallback_disabled` when off), all refusing unless the member is `pending-kyc` and has no DigiLocker profile (the
   manual route's codes reused):
   (a) `POST /api/v1/member/kyc/documents?kind=pan_card|aadhaar_masked|selfie` — multipart, one file, Idempotency-Key required;
   magic-byte JPEG only (415 `kyc_documents.unsupported_type`), ≤ 10 MiB after stripping (413 `kyc_documents.too_large`), empty →
   400; metadata stripped (DL1's shared stripper), envelope-encrypted (DL6, as answered at O2), `put`, then in ONE transaction under
   the member's advisory lock: the earlier held copy of the same kind in the open draft marked `replaced_before_submit` and the new row
   inserted; on a failed transaction the new object is deleted (compensation); a replaced object is deleted after commit (sweep backup).
   201 `{ document_id, kind }`; a replay returns the first response.
   (b) `GET /api/v1/member/kyc/documents` → `{ held: ('pan_card'|'aadhaar_masked'|'selfie')[], consent_current: boolean }` — no ids
   beyond the kinds, no bytes, no URL.
   (c) `POST /api/v1/member/kyc/documents/submit` `{ name, dob }` (the manual route's field schemas) — under the member's advisory lock,
   with an UNBOUNDED state re-read: requires exactly one held copy of each kind in the open draft (409 `kyc_documents.incomplete`, with
   the missing kinds); upserts the KYC profile (`documents_uploaded`, `source: 'manual'`, `trusteeVerified: false`, photo NULL); marks the
   draft set submitted; appends `member.kyc_manual_fallback` (`pending-kyc → pending-fee`, `reason: 'documents_uploaded'` — the
   payload's existing free-text `reason`, not a new event type); audit `member_kyc.documents_submitted`; returns `KycStatusResponse`
   (state `manual_pending`). Two concurrent submits produce exactly one event (a live-DB race leg, red with the lock removed).
   After submit, uploads are refused 409 `kyc.not_pending` (the person is `pending-fee`).

7. **The store.** Migration `0222` (and `0223` if Trap 2 bites) hand-authored: `member_identity_document_sets` (set id, pariwar, member
   FK, `submitted_at` nullable, at most ONE open (unsubmitted) set and at most one submitted set per member — partial unique indexes)
   and `member_identity_documents` (document id, pariwar, member FK, set FK, `kind` CHECK, `storage_object_key_ciphertext` Tier-1
   nullable, `byte_size`, `captured_at` = `clock_timestamp()`, `destroyed_at`, `destroyed_reason` CHECK (DL2 (g)),
   `destroyed_by_actor_id`, `object_deleted_at`; one HELD copy per (set, kind) — partial unique); RLS enabled + forced with tenant
   select / insert / update policies; GRANT SELECT, INSERT and column UPDATE on the destruction columns, `object_deleted_at` and the
   key column only; an append-only guard function refusing UPDATE of every other column, DELETE (except FK cascade depth > 1) and
   TRUNCATE; a coherence CHECK (destroyed ⇔ reason; object deleted ⇒ destroyed and key NULL); one-way destruction (a trigger: once
   `destroyed_at` is set it is never cleared). Live-DB legs: every guard refuses, each with a passing control beside it.

8. **3.13's record gains E.** `uploaded_documents` and the two reasons in the TS tuples, the contracts mirror, the DB CHECKs (the
   evidence-kind CHECK and the coherence CHECK rebuilt as DL2 (d)–(e)), and `identityValidationShapeProblem`. A live-DB leg per
   coherence arm (allowed and refused). The three pins in F6 are flipped to assert the NEW values present (expected edits, AC 15).

9. **The staff review (DL9).** The detail carries `documents` exactly as DL9 (a); the image route behaves as DL9 (b) — 404 for a
   destroyed copy, a draft copy, another member's copy, another Pariwar's copy; 409 under a death report (the death lock first); the
   audit row is persisted before the first byte (a leg makes the audit write fail and asserts no byte is sent and a 503); `Cache-Control:
   no-store`. The admin page renders the three images through `blob:` URLs revoked on unmount (jsdom leg on `URL.revokeObjectURL`),
   the E form and the A form; the A form's evidence / reason options are EXACTLY 3.13's (a test pins both lists); the E form offers
   exactly the four upload reasons. A verifier and a helpline operator are refused the detail and the image route (403) and still
   reach the queue and the reveal (per-route chain tests). The queue carries `route`.

10. **The destroy act (DL8).** Refused 409 under a death report and when not awaited; on success the Aadhaar row is destroyed, 3.13's
    record is `not_confirmed` / `aadhaar_number_visible` with the note, the marker event is appended, the object is deleted after
    commit and `object_deleted_at` set; a storage failure leaves `object_deleted: false` and the sweep deletes it on its next run
    (a jobs leg). Idempotent on the key. The 3.13a notice then returns `aadhaar_number_visible`.

11. **Retention (DL7).** Live-DB legs: withdrawal marks every held copy `member_withdrew` in its transaction; `anonymizeMember` marks
    them `erased` and returns their keys, and both callers delete the objects after commit; under a standing death report a withdrawal
    and an erasure are already refused (unchanged) AND the sweep's `signup_not_finished` mark is refused for that member (a leg seeds a
    claim and proves the copy stays held); the sweep marks a 31-day-old copy of a `pending-fee` person and leaves a 29-day-old one; it
    never marks a member in `lock-in` or later; a destroyed row whose object delete keeps failing does not stop the next row (two-row
    leg); every sweep query names `pariwar_id`. Termination changes nothing (PQ3 built meanwhile — a leg).

12. **The member is told (DL10).** The notice contract and the app maps carry the two new reasons; both reason keys resolve in `hi` and
    `en` through a real `t()`; the card shows `identity_check.notice.how` for both. The words are drafts until PQ1 is ruled (Row 61 (a)).

13. **Fences.** (a) The erasure fence still allows `anonymizeMember(` only in its two callers. (b) A new source fence (in the
    `apps/api` unit suite, [[project_source_fence_lives_in_api_unit_suite]]) allows writes of the destruction columns only in the domain
    module `kyc/identity-documents.ts`, and that module's mark functions are called only from the withdrawal handler, the two erasure
    callers, the destroy handler, the upload handler (replace) and the sweep. (c) The new storage port is imported only by the
    kyc-documents module, the identity-checks module, the erasure callers and the sweep. (d) No file in `apps/mobile` imports
    `expo-media-library` or calls `launchImageLibraryAsync` / `launchCameraAsync` / `getDocumentAsync` inside
    `components/identity-documents/`. Each fence is run over the tree at the pin and is green on day one (footgun #70 (a)), and red on
    a planted violation.

14. **Export (O5).** `profile.json`'s KYC section gains `identity_documents: { kind, captured_at, status: 'held'|'destroyed',
    destroyed_reason }[]` (contract + `SECTION_SCHEMAS`, [[project_data_export_sections_strict_parsed]]) — no bytes, no keys; a jobs leg.

15. **Regressions.** Every existing test stays green unchanged EXCEPT these named edits: the F6 pins flipped to the new values; the
    `kyc.test.ts` "exactly the three values" count → four; the app-config fixture gaining the camera (and screen-capture) plugin; the
    erasure fence's expected list if a new caller signature is needed (never a new caller). The DigiLocker path, `POST /member/kyc/manual`,
    3.13's A form and 3.13a's four reasons behave exactly as at `f6011d6b` (I10).

16. **Accessibility (mobile).** Each step's heading is `accessibilityRole="header"` and spoken on arrival once; the gate's refusal is
    an `accessibilityRole="alert"` line sent once per time it is set; the camera's shutter, Use and Retake are labelled buttons ≥ 48 dp;
    a long Hindi label never clips (`noTextWrap` + own `Text`); the review screen's Submit announces its busy state. Unit legs with a
    real `LocaleProvider` in both languages; the device pass with TalkBack (Row 61 (e)).

17. **Gates.** `pnpm typecheck`, `lint`, the domain / api / jobs / contracts / mobile / admin unit suites, the live-DB suites on the
    story's OWN container (`twt_dev`), i18n parity, microcopy (every new file added to `code_globs` by name), the friction-budget gate
    (new `apps/mobile` files counted — footgun #64 (f)) and `ci:local` 41 / 41 on the final tree.

## Tasks / Subtasks

- [ ] **Task 0 — Governance first** ([[feedback_governance_commits_precede_implementation]]; nothing below Task 1 before 0.3–0.6 are committed)
  - [ ] 0.1 `git fetch origin`; re-read every number in the NUMBERS block across every ref and worktree; re-read `-502`, `-503`,
        `-516` and this file's Found facts F5–F13 at the new tip (a 3.13-area change since `f6011d6b` invalidates a DL — stop and say so).
  - [ ] 0.2 Put O1–O7 to BigDev (one question dialog, recommendations first). Show BigDev the Hindi drafts of the member words (DL12)
        BEFORE asking O6. Record the answers verbatim in the Debug Log. Then amend every site that states a proposed answer (DLs, ACs,
        Policy meaning, the Panel note) to the answers — grep each O's OLD wording across the whole file (footgun #71 (a)).
  - [ ] 0.3 Write decision `-531` (AUTHOR-COMMIT) from BigDev's answers: DL1–DL13 as answered; `-482` item 1 narrowed BY NAME (O1);
        the epic's *"short-lived signed reads"* replaced by DL6's streamed reads BY NAME (O2); "Supersedes no ratified text"; the
        Policy-meaning note. Commit it ALONE before any record it governs ([[project_decision_log_writes_user_inserted]] — anchor the
        insert on `^### Decision`; if the write is refused, ask once).
  - [ ] 0.4 Append roster Row 61 `identity-documents-live` (DL13's legs a–g, decision-authored `-531`), the next free row at that moment.
  - [ ] 0.5 Write ONE Panel routing note from the TEMPLATE (`trustee-panel-routing-note-YYYY-MM-DD-3-16-uploaded-identity-documents.md`):
        PQ1 (the two reason lines — Hindi and English shown), PQ2 (a person who never finishes joining — options incl. 30 days,
        "until they finish or ask", "at once when they leave the signup"), PQ3 (terminated — at the ending / when the ending is final /
        kept with the fraud record), PQ4 (an unmasked Aadhaar after a death report — destroy at once (the law) / keep (`-423`)); each with
        an honest cost on every option, our reading, and what is built meanwhile; told lines ONLY for what is built and why (never a choice —
        [[feedback_told_line_must_not_carry_panel_choice]]): the copies are encrypted; verifiers and helpline operators never see them;
        a replaced photo is deleted at once; there is no re-upload (a meeting instead). Commit it; do not send it — BigDev sends
        ([[feedback_shown_to_panel_means_sent]]).
  - [ ] 0.6 Author ADR-0034's KYC-document portion as an AMENDMENT section (status `drafted`; no edit of the ratified bank-statement
        text): the port, O2's encryption, the reads, Q4 B's retention, DL7's mechanics, the bucket's settings; check the live GCS project
        state before writing any provider claim ([[feedback_verify_before_committing_governance_claims]]) — no bucket exists today; say so.
  - [ ] 0.7 Sprint-status: row `ready-for-dev → in-progress` with a dated comment line.

- [ ] **Task 1 — The masking spike (DL4)** (AC 1)
  - [ ] 1.1 Build a synthetic still set OUTSIDE the repo (TEST IMAGES rule). Never a real document or face.
  - [ ] 1.2 Add candidate OCR + barcode + drawing libraries on a throwaway branch of the worktree; prebuild; confirm each loads on the
        New Architecture (SDK 55, RN 0.83.6) on the Pixel_9 AVD ([[project_mobile_android_emulator_setup]]).
  - [ ] 1.3 Implement the decision function (pure TS over recognised text blocks + boxes) and the blanker; run the set; measure (i) and (ii).
  - [ ] 1.4 Measure the release APK size change.
  - [ ] 1.5 Record everything in the Debug Log and a dated line on Row 61 (e).
  - [ ] 1.6 Ask BigDev to confirm the branch (or STOP per DL4 (b)). Keep the decision function and its fixtures; drop the throwaway libraries
        not chosen.

- [ ] **Task 2 — Schema and values** (AC 7, 8)
  - [ ] 2.1 `0222` (+ `0223` if needed — Trap 2): the pgEnum values (DL2 (a), (f)); the two tables, guards, RLS, grants; the rebuilt
        `member_identity_validations` CHECKs (copy 0218's statement order; never `db:generate`; journal entries by hand).
  - [ ] 2.2 Drizzle schemas; the new field class `member_identity_document` (+ README row); TS tuples and contracts mirrors; N1a
        `documents_uploaded: true`; `membershipCheckKycRoute` arm `documents_unchecked`; `identityValidationShapeProblem`.
  - [ ] 2.3 Flip the F6 pins; live-DB legs for every CHECK / guard / grant with controls; the lockstep tests.

- [ ] **Task 3 — The store and the member routes** (AC 2, 5, 6)
  - [ ] 3.1 The port in contracts + three adapters + their unit tests; wiring in `deps.ts`, `context.ts`, `apps/jobs/src/boot.ts`;
        the in-memory fake in `apps/api/tests/integration/_setup.ts`.
  - [ ] 3.2 Extract the metadata stripper (DL1); memorial's tests unchanged and green.
  - [ ] 3.3 Domain `kyc/identity-documents.ts`: open-or-create the draft set, insert + replace, read held kinds, submit, the mark
        functions (each re-checking the death lock under `acquireErasureLocks` — I7), the sweep selection.
  - [ ] 3.4 The `kyc-documents` module: consent, upload, status, submit; audit types added to `AuthAuditEventType`; the API-client
        functions (`callMultipart` for the upload).
  - [ ] 3.5 Live-DB and API legs for AC 2, 5, 6 (incl. the submit race, red with the lock removed).

- [ ] **Task 4 — The mobile flow** (AC 2, 3, 4, 16) — after Task 1.6
  - [ ] 4.1 Dependencies per Tasks 1.6 / O3 / O4 via `npx expo install`; config plugins and the camera usage string; update the
        app-config fixture; rebuild the dev client.
  - [ ] 4.2 `components/identity-documents/`: consent, capture (+ permission + settings), Aadhaar gate (the spike's decision function +
        the chosen branch), preview, name + date (reuse the manual fields and `lib/kyc-manual-name.ts`), review + submit, resume; the
        cache lifecycle helper (+ start-up sweep).
  - [ ] 4.3 `kyc.tsx`: the `'documents'` step, entry from `choose` and from `offerManualFallback()`; O1's "I don't have …" choice leads
        to the existing manual step; the heading gains `accessibilityRole="header"`.
  - [ ] 4.4 Member words (en + hi) as approved; microcopy `code_globs` entries for each new file; parity; copy-resolution test.
  - [ ] 4.5 Unit tests: the gate's decision legs (AC 4), the flow's render legs (consent unticked, each step, refusal lines once, resume,
        cache deletion, the form fields of the upload), the a11y legs.

- [ ] **Task 5 — The staff review and the destroy act** (AC 9, 10)
  - [ ] 5.1 Detail `documents`; the image route (awaited audit first; no-store); the destroy route; audit types.
  - [ ] 5.2 3.13's writer accepts the E record; the destroy act calls it inside its own transaction (not a second writer).
  - [ ] 5.3 Admin: the image component (`blob:` + revoke), the E form, the destroy control with its confirm, the copies-gone line, the
        split option maps (A form pinned to 3.13's lists), the queue's route cell; staff words as approved (`i18n-en.ts` header updated
        with the approval date and `-531`).
  - [ ] 5.4 6.39's console label for `documents_unchecked` (one staff line).
  - [ ] 5.5 API + admin tests incl. the per-route chain tests for verifier / helpline operator (403 on detail and image, 200 on queue).

- [ ] **Task 6 — Retention and the sweep** (AC 11, 14)
  - [ ] 6.1 Withdrawal marks; `anonymizeMember` marks + returns keys; both callers delete after commit.
  - [ ] 6.2 `apps/jobs/src/identity-document-sweep.ts` + its schedule; time-based backoff; per-row isolation; explicit `pariwar_id`.
  - [ ] 6.3 The export's `identity_documents` list (contract + `SECTION_SCHEMAS`).
  - [ ] 6.4 Live-DB + jobs legs (AC 11, 14).

- [ ] **Task 7 — Member notice (DL10)** (AC 12): contract enum, the app's two maps, the two reason keys (en + hi), tests.

- [ ] **Task 8 — Fences, gates and records** (AC 13, 15, 17)
  - [ ] 8.1 The four fences of AC 13, each red on a planted violation.
  - [ ] 8.2 All gates of AC 17 on the story's own container; `ci:local` 41 / 41 ([[project_live_db_test_gotchas]],
        [[project_known_livedb_test_failures]] — re-run the whole job on any domain red).
  - [ ] 8.3 Roster Row 57: dated lines — (a) "E BUILT on the story branch (not landed)", (e) "the strength classified in N1a". No leg
        is marked MET by this story (Row 57's legs are the Panel's / BigDev's).
  - [ ] 8.4 `deferred-work.md`: dated lines on the four items named in the sources table; NEW items for DL11 (a), (c), (d), (e).
  - [ ] 8.5 Device pass on the Android emulator (run it, don't ask — [[feedback_run_emulator_pass_without_asking]]): the whole flow in
        Hindi and English, the gate on synthetic stills fed through the AVD camera, TalkBack, the no-gallery-copy proof of DL13 (e); record
        per screen and state the emulator's limits. The admin browser pass ([[project_admin_browser_pass_launcher]]). Both recorded as
        dated lines on Row 61 (e), (f).
  - [ ] 8.6 Story status → `review`; sprint-status row + ledger line.

## Dev Notes

### Traps

1. **The fallback switch is inverted** (F2): `kyc_manual_fallback` ENABLED hides the manual route. The documents flow uses the SAME seam
   — ⛔ a second flag.
2. **`ALTER TYPE … ADD VALUE` and its first use cannot share a transaction.** Check how `packages/domain` runs migrations (per file in a
   transaction?) BEFORE writing `0222`; if so, split into `0222` (the values) and `0223` (everything naming them). ⚠ Also: the CHECK
   rebuild on `member_identity_validations` must DROP and ADD the constraints by their exact names (`0218`), ⛔ regenerate.
3. **The admin option lists are derived from i18n keys** (F12). Adding the new evidence kind or reasons to `form.evidenceKinds` /
   `reasons` silently adds them to the A form. Split the maps; pin both lists.
4. **The append-only guard names the columns it lets change** ([[project_append_only_guard_names_erasure_columns]]): the new table's
   guard must list exactly the destruction columns, `object_deleted_at` and the key column; a later scrub column ⇒ REPLACE the function.
5. **The jobs pool is BYPASSRLS** — RLS hides nothing in the sweep; name `pariwar_id` in SQL; [[project_jobs_pool_two_connection_starvation]]
   — a tx + audit needs two connections: give the sweep its own pool or write audit outside the tx.
6. **Death lock order.** Death lock FIRST, then eligibility, in every new writer (3.13's order). Erasure-side marks use
   `acquireErasureLocks` (intake key, then RTBF key) — ⛔ invent a third order (deadlock).
7. **`projectMemberState` takes no lock** and reads unlocked (footgun #74 (a)) — the submit's advisory lock + an UNBOUNDED state re-read
   is what prevents two `kyc_manual_fallback` events; a unique index will not.
8. **Clock ties** ([[project_db_clock_ordering_tests_tie]]): `captured_at` / `destroyed_at` use `clock_timestamp()`; compare times in
   SQL in tests; the 29 / 31-day legs read `now()` from the DB ([[project_ist_vs_utc_test_date_window]]).
9. **`DATABASE_URL` in the shell is `:5432`** ([[project_prepush_hook_inherits_5432]]) — use the story's own container.
10. **A post-savepoint assertion is vacuous** ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]) — assert the refusal reason
    AND a control.
11. **The 3.13 detail is decrypt-or-503** (F11) — keep that: an unreadable copy is a 503 on its own image route, ⛔ a silent gap.
12. **Markdown closes JSDoc** ([[project_markdown_emphasis_closes_jsdoc]]); **Unicode escapes land raw** ([[project_unicode_escapes_written_raw]]) —
    the masked-pattern regex's `x` / `X` / dash variants are plain ASCII; a Devanagari test string is built with `String.fromCharCode`.
13. **Mobile:** `useT()` returns a fresh closure — ⛔ `t` in effect deps ([[project_uset_fresh_closure_memo_trap]]); typed routes in a
    worktree ([[project_mobile_typed_routes_worktree]]); restart Metro with `-c` after adding native modules; a stale dev client cannot
    load a new native module — rebuild ([[project_installed_debug_apk_cannot_reach_metro]]).
14. **TalkBack drops an identical announcement** ([[project_talkback_drops_identical_announcement]]) — use `announce()`; a retake's
    refusal repeated with the same words must still be spoken.
15. **Prettier is not enforced** ([[project_prettier_not_enforced]]) — hand-format; ⛔ `--write`.
16. **A comment quoting a pinned call retargets a first-occurrence pin** ([[project_source_pin_first_occurrence_comment_trap]]) — the
    new fences pin exactly-once where it matters.
17. **The microcopy gate scans admin code too** ([[project_microcopy_gate_scans_admin_code]]) — "report" in a test id or comment fails.
18. **Review agents mutate the tree** ([[feedback_concurrent_review_agents_mutate_tree]]) — check the branch before every commit;
    commit on the story branch only ([[feedback_commit_on_story_branch]]).

### What this story does NOT do

Re-upload after "could not confirm"; the field worker's capture (13-9); show the copies on the claim console (6.39); a consent-withdrawal
route; a PDF or gallery pick; face matching, liveness or registry checks; any PAN or Aadhaar number field; any change to DigiLocker, the
typed-in route, 3.13's A route or 3.13a's four reasons; the lock-in expiry producer (3-14); send the Panel note or the ADR.

### Previous story intelligence

- **3.13** (done): the substrate this story writes; its per-route chain tests are the only guard on the module (⛔ CI gate); its review
  rounds found a native-`disabled` focus drop (fixed with `aria-disabled` + a ref guard) and an audit-before-data requirement — keep both
  shapes; ⛔ undo exists for a check (DL10 of 3.13).
- **3.13a** (done): the closed reason enum and the strict parse (`3.13a-G3`); the card's maps are `satisfies`; device pass recipe
  (TTS off, Tab focus, `uiautomator` for enabled state).
- **3.17** (done): footgun #74 — serialise the member before the state read; `payment.tsx` early returns hide anything "below"; flag
  reads inside a scope tx abort it on error.
- **3.15 / 3.15a–d** (done): the signup harness tests, `announce()` and alert-once patterns, the Hindi wrapping rule for buttons.
- **Memorial (11a / 12.x)**: the closest upload precedent — strip, Idempotency-Key, compensating delete, returned keys at erasure.

### Git intelligence

`origin/main` at `f6011d6b`: the last five commits are Story 6.27e (ground-visit briefings) — ⛔ overlap with the KYC, identity-check,
storage or signup code. 3.13 (`member_identity_validations`, `0218`) and 3.13a landed 2026-11-26; 3.17 (`0220`) on 2026-11-29.

### Latest technical information

See F31–F33. Expo SDK 55's `expo-camera` (`CameraView`, `takePictureAsync({ exif: false })`) and `expo-screen-capture`
(`usePreventScreenCapture`) are installed with `npx expo install` so their versions match the SDK. ML Kit text recognition runs fully on
device (no network) — confirm in the spike that the chosen package does not download a model at run time on first use, or bundle it.

### Project Structure Notes

New: `packages/domain/migrations/0222_*.sql` (+ `0223`), `packages/domain/src/schema/member_identity_document{s,_sets}.ts`,
`packages/domain/src/kyc/identity-documents.ts`, `packages/contracts/src/kyc/identity-document-storage.ts` and DTOs,
`packages/platform-adapters/src/identity-document-storage/{gcs,in-memory,local-fs}.ts`, `apps/api/src/modules/kyc-documents/`,
`apps/api/src/lib/photo-metadata.ts` (extracted), `apps/jobs/src/identity-document-sweep.ts`, `apps/mobile/components/identity-documents/`,
the Panel note, ADR-0034's amendment section. Updated: `member_kyc_profiles.ts`, `member_identity_validations.ts`, `kyc/identity-verified.ts`,
`claim/membership-check-approval.ts`, `member/identity-validation.ts`, `member/anonymize.ts`, the withdrawal handler, both erasure callers,
`consent_records.ts`, `encryption/field-classes.ts`, `data-export/assemble.ts` + contract, `audit-sink.ts`, the identity-checks module
(API + admin), `kyc.tsx`, the api-client, `app.config.ts` + fixture, i18n, `microcopy.yaml`, `deps.ts`, `context.ts`, `apps/jobs/src/boot.ts`.

### References

`-502` items 1–4 and Policy meaning; `-503` items 1, 3; `-482` items 1–3; `-516` Q1 C, Q2 A, told line (3); `-423` Q1 (a) A; `-424` Q1
(a) C; `-508`; `-509`; `-210` cl.2; the follow-up note `trustee-panel-routing-note-2026-11-21-3-13-follow-up-uploaded-documents.md`;
`sprint-change-proposal-2026-11-21-registration.md` §2.4, §4.2; `epics.md` Story 3.16; `3-13-trustee-validation-of-manually-entered-identity.md`
(N1a, N5, DL4, DL7, F12); `3-13a-member-told-when-identity-not-confirmed.md`; `3-17-joining-and-renewal-fee-optional-switch.md` (I3,
footgun #74); `docs/adr/ADR-0034-object-storage-tier-policy.md` (ratification scope); roster Row 57; `deferred-work.md` (PQ1 follow-up,
the follow-up Q1 E / Q4 item, the registration counsel list, `3.13a-G3`).

## Dev Agent Record

### Agent Model Used

### Debug Log References

### Completion Notes List

- 2026-11-29 — create-story: ultimate context engine analysis completed — comprehensive developer guide created (three read-only research
  passes + hand re-reads; O1–O7 and PQ1–PQ4 open; ⛔ code).

### File List

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-29 | v1.0 | Created (`bmad-create-story 3.16`, own worktree off `f6011d6b`): DL1–DL13 proposed; O1–O7 for BigDev at Task 0.2; PQ1–PQ4 for ONE Panel note at Task 0.5; the masking spike first (Task 1); go-live Row 61. ⛔ code. |
