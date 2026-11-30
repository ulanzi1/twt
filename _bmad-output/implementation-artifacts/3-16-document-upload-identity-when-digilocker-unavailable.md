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
the reads, the screens, the spike, the staff review's mechanics. ⭐ FIVE questions this story meets are NOT inside the split and are
NOT ruled — each is the Panel's by the template's own tests (what the Trust holds about a person; what a member is told; what the
Trust DISCLOSES about a person; two ratified texts in tension with the law) and is put in ONE note at Task 0.5, built on the narrow
side meanwhile:
- PQ1 — (a) the member words for two new "could not confirm" reasons. `-502` item 4's reserved words (B's cost line, *"which you
  would approve"*) were DISCHARGED by `-508`; PQ1 rests on `-508` Consequence 1 (*"a later change to any approved line is a new Panel
  question"*) and `3.13a-G3` (a new reason's words *"Panel-approved, as `-508` approved the four"*). (b) What a person whose photo
  was UNREADABLE may do — the ruling's meeting fallback covers *"If anything does not match"*; an unreadable photo is not a mismatch,
  so "a meeting only, ⛔ retake" is the member's recourse and is asked, built narrow meanwhile (DL11 (a)). (c) Whether a person
  whose Aadhaar photo staff destroy OUTSIDE an awaited check (a `pending-fee` person, a confirmed or a terminated member — DL8) is
  told, and how; built meanwhile: told nothing (⛔ record, so the 3.13a card does not show).
- PQ2 — the copies of a person who never finishes joining (Q4 B covers *"while the person is a member"* only).
- PQ3 — the copies of a TERMINATED member ("leave" is not ruled to include an ending the Trust imposes and which can be undone on
  appeal), and whether a lapse (`lapsed-unpaid`) is "leaving" — unreachable today (⛔ `lock_in_expired` producer), named so it is
  not read in later.
- PQ4 — an unmasked Aadhaar found AFTER a death is reported. `-502` item 3 (*"once a death is reported, nothing is erased"*) and
  `-423` Q1 (a) A stand against what the Panel was told in the follow-up note as put: an Aadhaar photo that still shows all twelve
  digits *"would be unlawful to keep the moment it arrives, so staff must be able to destroy it at once"* (Aadhaar Act s.8A(4)(b)).
  `-423` itself says whether the law allows the Trust to refuse is counsel's — so PQ4 also goes on the counsel list (Row 61 (b)).
- PQ5 — what the member's data download says about their copies (O5's former question). `-504` §0 and `-508` §0 both treat what a
  member can download about themselves as the Panel's (`-508` Q3); built meanwhile: the list only, ⛔ image.
Seven build choices are BigDev's (O1–O4, O6–O8, Task 0.2).
⭐ **2026-11-29 — PQ1–PQ5 RULED: Decision `2026-11-29-531`** (Trustee-ratified, DR + KB): Q1 (a) approved, Q1 (b) B, Q1 (c) A, Q2 A,
Q3 A, Q4 A, Q5 A. BigDev, after the ruling: the Q1 (b) re-send is a NEW row `3-16a` (*"New row 3-16a (Recommended)"*, added with
`-532`), and Q4's "open" is the Aadhaar photo only (*"Aadhaar photo only (Recommended)"*). The PQ texts above are kept as put.

GLYPH REGISTER: in Notes, `⛔` negates the word it precedes; `⭐` emphasis; `⚠` a hazard. ⭐ The Acceptance Criteria and Tasks use PLAIN
words ("not", "never", "stop") — no glyph there carries a negation ([[feedback_story_validate_footguns]] #67 (a)).
⛔ No `file:NNN` into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or `inventory-roster.md` (growing files): cite the
decision id, the item's phrase or the row key.

NUMBERS: ⛔ claimed by this file. Read at the pin across EVERY ref and worktree: migration journal top `0221` (so `0222` is next IF
still free); decision log newest `-530` at authoring; `-531` was then TAKEN by the Panel's ruling on this story's note (2026-11-29), so the author-commit is `-532`; roster highest `Row 60` (so `Row 61`); `PERMISSION_CATALOG_VERSION = 67`,
`SEED_PERMISSION_KEYS` length 99 (this story adds ⛔ key — DL9). Task 0.1 re-reads every one across every ref and worktree
(`git for-each-ref refs/heads refs/remotes` + each `.claude/worktrees/*`) immediately before use, and again before each commit
([[feedback_story_validate_footguns]] #70 (f)).

PRIVATE TEXT: the Niyamavali, the privacy policy and the Aadhaar Act PDFs live in the git-ignored `docs/legal/` copy. This tracked
file cites them BY SECTION and states them in its own words — ⛔ paste ([[project_legal_corpus_private_repo_split]], footgun #67 (h)).
The one statutory phrase quoted below (s.8A(4)(b)) is already quoted, with the same words, in `-482` (an author-commit) and the
follow-up note (both tracked) — ⛔ new text. Every other statutory point (s.8A(2)(b), s.8A(3)(c), DPDP s.6(1), s.6(4), s.8(7)) is
cited by section and stated in this file's own words.

TEST IMAGES: ⛔ a real PAN card, Aadhaar card, e-Aadhaar or face of a real person is ever committed, attached to a PR, pasted into a
session, or uploaded to any service. Spike and test images are SYNTHETIC (generated specimens with invented names and numbers, and
generated or consenting-volunteer faces kept OUTSIDE the repo). A fixture in the repo is a tiny synthetic JPEG built in the test.
-->

# Story 3.16: Upload a PAN, a Masked Aadhaar and a Selfie When DigiLocker Is Unavailable — and Staff Check Them

Status: review

> ⭐ **The Panel no longer gates the build.** `2026-11-25-502` RULED the route (follow-up Q1 E, with A as the fallback) and the
> holding (Q4 B). ⚠ Go-live waits on a new roster row (Row 61, Task 0.4): the Panel's answers to PQ1–PQ5, counsel's points (DL13 (b) —
> led by question (2) of the registration counsel list: a guaranteed masked copy; storage consent under the 2021 regulations' reg
> 16A(3)), the KYC-document portion of ADR-0034 signed off, the privacy policy amended, the device and browser passes, and member
> words that promise deletion only once row `3-14` makes it reachable. ⛔ Member exists — the code is not in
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
| `2026-11-25-502` item 2 (follow-up Q1 E) | Trustee-ratified | *"Uploaded documents and a selfie. The person photographs their PAN card and an Aadhaar showing only the last four digits, and takes a selfie, all in the app. A District Admin (members in their district) or the Pariwar Admin (any member) checks that the name and date of birth match across both documents and what the person entered, and that the selfie matches the photos. ⛔ meeting. If anything does not match, staff record "could not confirm" and may ask for a meeting (option A)."* Accepted cost: a borrowed or forged card and a selfie of a photo pass more easily; the Trust holds copies; an Aadhaar photo still showing all twelve digits must be destroyed at once (the log's summary; as put to the Panel: *"would be unlawful to keep the moment it arrives, so staff must be able to destroy it at once"*); a member without a PAN card cannot use E. ⚠ Item 2's own *"Read with item 1 (BigDev's clarification, above):"* — *"A and E BOTH stand — E for a person who uploaded documents (row `3-16`), with A as its fallback; A for a member who typed their details in."* — records **BigDev's clarification** (the Author line's question-dialog answer *"Yes, A and E both stand (Recommended)"*), ⛔ the Panel's text. Item 1's OWN ratified words carry the typed-in route: A checks *"against what the member typed in"*, and its cost says *"the typed-in route is open by default"*. |
| `2026-11-25-502` item 3 (Q4 B) | Trustee-ratified | *"While the person is a member, deleted when they leave or ask for their data to be erased — except that once a death is reported, nothing is erased (your ruling of 30 October)."* Accepted cost: *"The Trust holds ID copies for many members for years; the longer they are kept, the more a breach exposes."* |
| `2026-11-25-502` item 4 (Q2 C) | Trustee-ratified | The member staff could not confirm is told, with the reason staff recorded — built by row `3-13a` over a CLOSED reason list. B's cost line (*"New words for members, in Hindi and English, which you would approve"*) was DISCHARGED by `-508` (its Supersedes), ⛔ superseded. A NEW reason's words are the Panel's through `-508` Consequence 1 and `3.13a-G3` (PQ1). |
| `2026-11-25-502` Policy meaning | Trustee-ratified entry | The member sentence this story builds the second half of: *"… or by sending photos of your PAN card, your masked Aadhaar and a selfie. Once staff confirm you, your family's claim will not wait for an identity check after you die. If staff cannot confirm you, the app tells you, and tells you why."* |
| Follow-up note §0 and ruling block | the note (ruled) | Ours, split out and ⛔ asked: *"how the copies are stored and protected, the camera screens, and the technical check that an Aadhaar copy shows only its last four digits"*. Its "Still uncertain": if the app cannot reliably hide the first eight digits, *"only UIDAI's own "masked Aadhaar" download would be accepted"*. What the Panel was TOLD of B (the option ruled for Q4): *"The member's documents are there if staff, the fraud process or the after-death check need them."* — two of those three readers are ⛔ built by this story (DL11 (c)); the Panel is told so (Task 0.5). |
| `2026-11-26-504` | author-commit | Its headline: *"THE TYPED-IN IDENTITY IS SHOWN ONLY WHILE A CHECK IS AWAITED …"* (item 1 — `getDetail` reads the identity only when `awaited`). DL8a shows the uploaded COPIES (a PAN photo shows the name and date of birth) outside that window ⇒ `-532` amends item 1 BY NAME for the copies, the typed name and date staying hidden as today (Task 0.3). Items 2 and 4 amend `-503` item 1 by name: the detail read's awaited disclosure audit, and the generic 409 for a death-claimed member — the shapes F11 describes and DL9 copies. Its §0 treats what a member can download about themselves as the Panel's (PQ5). |
| `2026-11-25-503` item 3 | author-commit | 3-16 builds capture, the store, Q4 B's retention AND the staff review of uploads; that review writes Story 3.13's record with a new evidence kind `uploaded_documents` and classifies this story's new strength in 3.13's N1a map. ⚠ Item 3 says the evidence kind is *"minted by 3-16 — `-210` cl.2"*; it fails `-210`'s condition (b) (it reaches the member's download, F20), so `-532` grounds it on `-502` item 2 / `-503` item 3 itself and corrects that phrase BY NAME (Task 0.3). |
| `2026-11-25-503` item 1 | author-commit | The reveal key `member.reveal_mobile_for_identity_check` (District Admin, Pariwar Admin, verifier, helpline operator) reads the QUEUE and the number; the identity DETAIL and the record are `member.validate_identity` (District Admin, Pariwar Admin) — so verifiers and helpline operators never see the copies (DL9). |
| `2026-11-21-482` items 1–3 | author-commit | Upload, ⛔ typing, when DigiLocker is unavailable; *"The Trust ⛔ stores a full Aadhaar number"* (s.8A(4)(b): *"collect, use, or store an Aadhaar number … for any purpose"*); every consent the person's own tick; a field worker later captures the same documents in a draft (item 3, *"(⛔ phone gallery)"*; `epics.md` Story 13.9: *"Story 3.16's rules; ⛔ gallery copy"*). ⚠ Item 1's *"The typed-in route is replaced"* (an author-commit) is narrowed BY NAME in `-532` (O1), on `-502` item 1's own words (above). The same "replaced" wording is also in PRD FR-2 (amended 2026-11-21), `epics.md` Story 3.16 (*"Replaces the typed-in route"*), the sprint-status `3-16` comment and 3.13's F12 (*"Once it lands, ⛔ NEW `self_declared` row is written"*) — each gets a dated annotation naming `-532` (Task 0.3). |
| `2026-11-27-516` Q1 C, Q2 A, told line (3) | Trustee-ratified | Row `13-9` reuses this story's capture: *"photos are taken inside the app, ⛔ copy in the worker's phone, an Aadhaar photo shows only its last four digits"* (told, ⛔ ratified); an unsubmitted DRAFT and its photos are deleted after 30 days (Q2 A — drafts only; PQ2 asks whether the same holds for a self-signup). |
| `2026-10-30-423` Q1 (a) A | Trustee-ratified | Once a member's death is reported their personal data is never erased — enforced by `resolveRtbfLegality` / `lockAndReadDeathReport`; every deletion this story adds re-checks it at execution (DL7). PQ4 is the one place it meets the Aadhaar Act. |
| `2026-10-31-424` Q1 (a) C | Trustee-ratified | A claim for a member *"never verified since"* is identity-checked first, by staff, at death — a member confirmed under E is no longer "never verified" (`-502` Supersedes). |
| `2026-11-26-508`, `-509` | Trustee-ratified; author-commit | The 3.13a card, its four reason lines and three how-lines, *"the words as written"*; the reason enum is CLOSED and the app parses it strictly. `-508` Consequence 1: *"a later change to any approved line is a new Panel question"*. The card shows only while 3.13's eligibility rule is `null` (3.13a DL2). |
| `2026-09-08-210` cl.2 | Trustee-ratified (a delegation) | BigDev may ADD a value only when all three hold: (a) an enum addition to a tracking vocabulary, (b) ⛔ member-facing behaviour — *"nothing a member sees, is told, owes, or is eligible for"*, (c) ⛔ governance authority; every mint is recorded *"naming this decision as its authority"* ([[project_enum_mint_authority_delegated]]). ⇒ It grounds NONE of this story's values: each reaches a member — the strength and the evidence kind decide who is confirmed and appear in the download, the two reasons are told (PQ1), the consent type is the member's own tick, and the destruction reasons appear in the download (AC 14). Each has its own authority (DL2): the strength and the evidence kind build `-502` item 2 / `-503` item 3; the reasons' values, the consent type and the destruction reasons are the store's and the review's mechanics inside the follow-up's §0 split (`-503` item 3), their member-facing words and appearance the Panel's (PQ1, PQ5). |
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
person or on a video call instead. The Trust keeps the photos while you are a member."*

⚠ Deliberately NOT in that sentence ([[feedback_story_validate_footguns]] #65 (c), #72 (b)):
- *"we delete them if you withdraw or ask for your data to be erased"* — both routes are UNREACHABLE for everyone this flow serves
  today: withdrawal is legal only from `active` / `active-in-grace` / `lapsed-unpaid`, and ⛔ code produces `lock_in_expired` (row
  `3-14`), so ⛔ member is ever `active`; erasure (`resolveRtbfLegality`) is legal only for a `withdrawn` member or a `terminated`
  overlay. The deletion code is built and tested (DL7 (b), (c)) but ⛔ promised in member words until row `3-14` ships — a go-live leg
  (Row 61 (h)), and a told line in the Panel note.
- *"not once your death has been reported"* — ruled by `-531` Q4 A: nothing is erased after a death report EXCEPT an Aadhaar photo
  that shows the whole number, which staff may open and delete; the sentence would mislead without that exception, so it stays out.
- *"you can send the photos again"* — RULED for an unclear photo (`-531` Q1 (b) B), but built by row `3-16a`, ⛔ here; until it ships
  the how-line every reason uses names A, which IS built (3.13). The sentence joins the member's words when `3-16a` ships.
- *"the app tells you why"* is TRUE for the four existing reasons (`-508`'s words); and for the two NEW reasons (DL10) —
  their words APPROVED by `-531` Q1 (a).
- *"once your lock-in ends you become fully active"* — row `3-14` (⛔ built) produces `lock_in_expired`; until then a confirmation
  changes only the at-death half (Row 57 (d), unchanged).
- What happens to the photos of someone who never finishes joining (deleted after 30 days) or of a terminated member (kept) — RULED
  (`-531` Q2 A, Q3 A), but the approved consent words say only "while you are a member"; adding the 30-day sentence is a wording
  question for BigDev before go-live.
- *"staff, the fraud process or the after-death check can see them"* — the Panel was told this of Q4 B; only staff (the two ruled
  checkers) are built here (DL11 (c)).
- *"the app tells you why"* for an UNREADABLE photo pairs with the meeting how-line until row `3-16a` ships the re-send (`-531` Q1 (b) B).
- *"if staff delete a photo that shows your whole Aadhaar number, you are told"* — true only while a check is awaited; outside it
  the person is told nothing (`-531` Q1 (c) A — RULED).

This story ALSO adds a predicate that decides which held copies staff may view or destroy (DL8a, O8) — a staff-act scope, ⛔ a
member benefit: it widens no member's access and narrows none (the copies are the Trust's to protect, not a benefit). It is stated
here so it is not mistaken for 3.13's "awaiting a check" rule, which is unchanged.

**Checked against the Niyamavali:** §2.1 (b) makes identity verification a condition of membership and names ⛔ method — this story
adds a method; ⛔ conflict found. (`-502` recorded the same check for the ruling: consistent with §2.1 (b).) ⚠ The privacy policy
(⛔ the Niyamavali) does not yet say the Trust keeps ID copies — a go-live leg, not a conflict with a rule.

## ⭐ THE INVARIANTS

- **I1 — A full Aadhaar number never leaves the phone, by design; and if one ever arrives, staff can destroy it at once.** The app's
  Aadhaar gate is FAIL-CLOSED: it accepts a photo only on POSITIVE evidence that the first eight digits are hidden (DL4). The server
  never reads text out of an image (⛔ server OCR — "collect" in s.8A(4)(b)). The staff destroy act (DL8) is the backstop — and it
  must be REACHABLE for every held copy in a submitted set, whatever the person's state, except `anonymized` and under a standing
  death report (PQ4): DL8a, ⛔ 3.13's "awaiting a check" rule, which reaches only unconfirmed `lock-in` / `pending-valid` members.
- **I2 — No copy is left on the phone.** Capture is inside the app (DL3 — ⛔ the system camera app, which on some phones writes its
  own copy to the gallery); the captured file lives in the app's cache, is deleted after a successful upload, on retake and when the
  flow is left; ⛔ `MediaLibrary` / gallery write anywhere; screenshots are blocked on the capture and preview screens (O4).
- **I3 — ⛔ PAN number, Aadhaar digits, OCR text or barcode PAYLOAD is ever stored, sent or logged.** The on-device OCR and barcode
  results are used in memory to decide and to blank, then dropped (an older Aadhaar QR may carry the full number; every barcode API
  hands its raw payload to JS — the gate reads only the boxes and never keeps, logs or compares the payload). ⛔ request carries
  them. The fraud register's PAN half waits on counsel (`-480` F2 A) — this story
  must not create a PAN field by the back door.
- **I4 — The photos sit in their OWN private bucket, readable only through short-lived signed links handed out one audited read at
  a time** (O2, as answered 2026-11-29: plain bytes + signed URLs). The JPEG is stored as is (metadata stripped), under the
  provider's default at-rest encryption; the object key is Tier-1. Every read is ONE awaited audit line written BEFORE the link is
  returned; the link lives 300 s. Deleting the object is final: the bucket's soft-delete retention is ZERO and object versioning is
  OFF (DL13 (g)) — otherwise a "destroyed" copy stays recoverable.
- **I5 — Storage consent before the first byte.** The upload route refuses unless an open `identity_document_storage` consent of the
  current version exists for the member (reg 16A(3), read by the session — ⛔ counsel's). The consent screen names the alternative
  (s.8A(3)(c) — the person may instead type their details and show an original ID to staff).
- **I6 — Only the two ruled checkers see the copies** — `member.validate_identity` (District Admin for their posting district,
  Pariwar Admin for any; Super Admin derived). Verifiers and helpline operators keep the reveal and the queue, ⛔ the detail, ⛔ the
  copies. Every signed link handed out is ONE awaited audit line, written before the link (O2's answer — a link re-opened within
  its 300 s is ⛔ audited again; a cost DL6 states); ⛔ bulk download; ⛔ thumbnail cache.
- **I7 — Every deletion re-checks the death lock at execution, under the lock** (`acquireErasureLocks` order; the `rtbf-legality.ts`
  header's rule for any deferred or scheduled erasure: *"legality is decided at EXECUTION, inside the executing transaction, after
  `acquireErasureLocks`"*). A standing death report
  ⇒ the copy is KEPT, whatever triggered the deletion (`-423`), except the destroy act on an Aadhaar photo showing the whole number (`-531` Q4 A) — the one copy that may be deleted after a
  death report; ⛔ other mark runs under one.
- **I8 — 3.13's record keeps ⛔ copy and ⛔ reference** (3.13 N5 as amended by `-503` R1): a review writes `evidence_kind =
  'uploaded_documents'` into `member_identity_validations`; which upload set was reviewed is recorded on THIS story's side.
- **I9 — One live submission per member, serialised.** Upload, replace, submit, destroy and every mark take ONE lock first: the
  member's INTAKE key (`pg_advisory_xact_lock(intakeAdvisoryLockKey(pariwarId, memberId))`, the key `lockAndReadDeathReport` takes —
  re-entrant within a transaction), before any state read ([[feedback_story_validate_footguns]] #74 (a)); a mark that also needs the
  RTBF key takes it SECOND (`acquireErasureLocks`' order). ⛔ third per-member key (two orders deadlock — 40P01). A submit can never
  pair a PAN from one attempt with an Aadhaar from another.
- **I10 — DigiLocker and the typed-in route are unchanged.** Every test of today's DigiLocker path and of `POST /member/kyc/manual`
  stays green unchanged (O1 keeps the typed-in route, its button `kyc.manual_cta`, its words and `offerManualFallback()` exactly as
  they are, open to everyone; the documents flow is a NEW button beside it — DL5). The one change near them: 3.13's A route refuses
  E's values (DL2 (h)).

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
  (`server.ts`), so a real photo here would be refused — moot: the app never sends one (F27). `MemberKycState =
  ['none','digilocker_verified','manual_pending']`.
- **F4 — `member_kyc_profiles`** (`packages/domain/src/schema/member_kyc_profiles.ts`): PK `member_id`; `name_ciphertext`,
  `dob_ciphertext` (Tier-1, not null); `photo_ciphertext` (Tier-1, nullable — a data-URI, *"no object/blob store in the stack"*);
  `aadhaar_masked_id` (Tier-3, DigiLocker's); `verification_strength` pgEnum `member_kyc_verification_strength` =
  `['aadhaar_kyc','self_declared','unverified']`; `source` pgEnum `['digilocker','manual']`; `trustee_verified` (only writer of `true`:
  `markKycTrusteeVerified`). Both enums were created in `0024` and have NEVER been altered. Mirrors: `contracts/src/kyc/profile.ts`
  `KycVerificationStrength` and the literal inside `KycProfileSummaryResponse` (`signup.ts`); `contracts/tests/kyc.test.ts`
  *"declares exactly the three values"*. ⚠ A THIRD mirror: `packages/contracts/src/members/validity.ts`
  `MemberSearchResultItem.verificationStrength: z.enum(['aadhaar_kyc','self_declared','unverified'])` — the admin member-search
  RESPONSE schema (`member-validity` routes), so an unpatched mirror makes search refuse every E member. And the admin
  `apps/admin/src/modules/member-status/MemberStatusPanel.tsx` shows the raw strength to staff (`{identity.verificationStrength ??
  'unverified'}`) — it would print `documents_uploaded` verbatim (a staff label, DL12 (i)).

**Server — Story 3.13's substrate (the record this story writes)**
- **F5 — `member_identity_validations`** (`0218`, hand-authored — *"DO NOT REGENERATE"*): text CHECKs, ⛔ pgEnums.
  `evidence_kind` CHECK = `('photo_id_in_person','photo_id_video_call')`; the schema comment: *"Row `3-16` mints `uploaded_documents`
  … ⛔ here (nothing would write it)"*. The two constraints this story rebuilds are `member_identity_validations_evidence_kind_check`
  and `member_identity_validations_outcome_coherence_check` (⛔ standalone reason CHECK exists — the reason list lives inside the
  coherence CHECK). Rebuilding a CHECK fires none of the guard's triggers. `…_outcome_coherence_check`: `confirmed` ⇒ evidence AND document, ⛔ reason; `not_confirmed`
  ⇒ reason AND note; a mismatch reason (`IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT`) ⇒ evidence and document; `no_document_shown` ⇒
  evidence, ⛔ document; `member_not_reached` ⇒ neither. Append-only guard `member_identity_validations_reject_mutation()`; one live
  row per member (partial unique); supersession one-way; column UPDATE grant only on `superseded_at`, `superseded_reason`,
  `note_ciphertext`.
- **F6 — Lockstep pins that must move with the new values:** `contracts/src/members/identity-check.ts` (the mirror enums);
  `contracts/tests/members-identity-check.test.ts` — *"DL7 — ⛔ `uploaded_documents` in THIS story (row 3-16 mints it)"* asserts it is
  ABSENT, and a parse leg expects `evidence_kind: 'uploaded_documents'` to FAIL; `domain/tests/integration/rls/member-identity-validation-policy-regression.spec.ts`
  expects the DB CHECK to refuse `uploaded_documents`; `contracts/tests/members-identity-check-notice.test.ts` — *"an unknown reason
  (a future 3-16 code) is refused (`3.13a-G3`)"* using `'documents_unreadable'`; `domain/tests/kyc/identity-verified.test.ts` asserts
  `KYC_STAFF_CHECKABLE_STRENGTHS` equals `['self_declared']` and uses the placeholder `'document_checked'`. Five pins in all (the
  notice test's `'documents_unreadable'` is the very value this story mints, so that leg flips to a different unknown value). ⭐ Each is an EXPECTED
  edit (AC 15), ⛔ a regression.
- **F7 — The N1a map** (`packages/domain/src/kyc/identity-verified.ts`): `KYC_STRENGTH_STAFF_CHECKABLE = { aadhaar_kyc: false,
  self_declared: true, unverified: false } as const satisfies Record<MemberKycVerificationStrength, boolean>` — a new strength is a
  TS2741 until classified. Read by `markKycTrusteeVerified` (`inArray(…KYC_STAFF_CHECKABLE_STRENGTHS)`), the queue SQL
  (`sqlList(KYC_STAFF_CHECKABLE_STRENGTHS)`) and `identityValidationIneligibility`.
- **F8 — "Verified"** = `isKycIdentityVerified`: `verificationStrength === 'aadhaar_kyc' || trusteeVerified` — ⛔ reads N1a.
  6.39's LEAF copy `claim/membership-check-approval.ts`: `membershipCheckKycRoute` (`aadhaar_kyc` → `digilocker`; `trusteeVerified` →
  `trustee_verified`; `self_declared` → `typed_in_unchecked`; ELSE → `unverified`) and `isIdentityCheckRequired` (route ∉
  {digilocker, trustee_verified}); the lockstep test runs the enum × both flags × null, so a new strength joins it automatically. ⚠ An
  unconfirmed `documents_uploaded` member would fall to `unverified` — a staff LABEL that would be FALSE (DL2 (c)). The route tuple
  is held TWICE in lockstep: `MEMBERSHIP_CHECK_KYC_ROUTES` in `claim/membership-check-approval.ts` AND in
  `packages/contracts/src/claims/membership-check.ts` (`MembershipCheckKycRoute = z.enum(…)`). Its staff label map is `kycRoute` in
  `apps/admin/src/modules/claim-verification/i18n-en.ts`, typed `Record<string, string>` and rendered by `MembershipCheckControl.tsx`
  as `{t.kycRoute[preview.kyc_route]}` — a route with no label renders BLANK, ⛔ a compile error ([[feedback_story_validate_footguns]]
  #69 (d)). A CONFIRMED E member reads `trustee_verified` ("Typed in at joining, checked by staff") — DL12 (g).
- **F9 — 3.13's DL4, "awaiting a check"** (`identityValidationIneligibility` — ⚠ ⛔ this story's DL4, which is the Aadhaar gate): no KYC row → strength not checkable → already verified → state
  ∉ `IDENTITY_VALIDATION_ELIGIBLE_STATES = ['lock-in','pending-valid']` → moderation `terminated`. Used by the writer, the reveal, the
  detail and the 3.13a notice (the card shows only while it is `null` — 3.13a DL2); the queue SQL (`listIdentityCheckQueuePage`)
  mirrors it and also excludes a standing death report. ⚠ It REFUSES, for this story's copies: (a) a person in `pending-fee` (they
  uploaded and submitted, and have not yet joined); (b) every CONFIRMED member (`already_verified` — the copies Q4 B keeps for years);
  (c) a `terminated` member. So a rule that reuses it for the image read or the destroy act cannot reach most held copies — DL8a.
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
  resolveIdentityCheckScope(key, mode), gate(key)]`; ⛔ CI gate scans the module — the per-route chain tests are the guard. The detail
  reads the death report WITHOUT the lock (*"a read never takes it"*) and answers 200 with `death_reported: true`. ⚠ The record
  route's body `IdentityCheckRecordRequest` (`contracts/src/members/identity-check.ts`) uses the SHARED `IdentityCheckEvidenceKind`
  and `IdentityCheckNotConfirmedReason` enums, and `postRecord` hands it straight to `recordIdentityValidation` — once those enums
  grow, the A route would accept `uploaded_documents` and `aadhaar_number_visible` (DL2 (h)). `recordIdentityValidation` takes the
  caller's `pg.PoolClient` and opens ⛔ transaction of its own (the destroy act can call it inside its own).
- **F12 — The admin UI** (`apps/admin/src/modules/identity-checks/`): the detail derives its option lists from the i18n keys
  (`EVIDENCE = Object.keys(t.form.evidenceKinds)`, likewise documents and reasons) ⇒ ⚠ adding `uploaded_documents` to
  `form.evidenceKinds` would put it into the IN-PERSON confirm form's select; the history line formats `{how}` from the same map —
  `IdentityCheckDetailPage.tsx` `History`: `t.form.evidenceKinds[h.evidence_kind ?? ''] ?? '—'`, and likewise document and reason,
  all three `as Record<string,string>` — so a missing label is a silent "—" (an E confirmation, whose `document_kind` is NULL,
  would read *"Identity confirmed by X on D (—, —)."*; `history.confirmed` was approved word for word, `-505` items 3–4). The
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
  kms, kekRef)` takes BYTES (`packages/domain/src/encryption/envelope.ts`) — AES-GCM over the bytes, KMS wraps only the 32-byte data
  key (⛔ KMS size limit). `serializeEnvelope` → `enc:v1:<base64-json>` base64-encodes the ciphertext INSIDE the JSON and then
  base64-encodes the JSON again ⇒ a 10 MiB image is stored as ≈ 17.8 MiB, with several full copies in memory per request
  (`parseEnvelope` takes a string, so `getBytes`' bytes are decoded back to text first). Moot for the photos under O2's answer (⛔
  envelope over the bytes); it matters only if O2 is ever revisited.
- **F16 — Uploads are multipart to the API, never a signed upload URL.** `@fastify/multipart` global `limits: { files: 1, fileSize:
  CLAIM_DOCUMENT_MAX_BYTES + 64 KiB, fields: 8 }`; routes override per request (`request.parts({ limits })`, memorial). Memorial's
  Send: magic-byte type check + `stripMemorialPhotoMetadata` (`apps/api/src/modules/memorial/photo-metadata.ts`, total, ⛔ throws)
  BEFORE `put`, Idempotency-Key, and a best-effort delete of its own `put` on rollback — ONLY when the transaction certainly did not
  commit (`!committed && !outcomeUnknown`, review Z1 in `memorial/handlers.ts`: a COMMIT that threw with a failed read-back may have
  landed, so the object is KEPT). The identity-checks module's replay store is `idempotency.createKeyedStore(deps.pool)`
  (`identity-checks/handlers.ts`). `stripMemorialPhotoMetadata(bytes, stats?) → StrippedPhoto` never throws, and drops EXIF
  orientation (its own header marks that *"⚠ UNVERIFIED"* — an `expo-camera` still's rotation is a device check). Multipart routes are documented by hand
  (⛔ `.openapi()`, `consumes: ['multipart/form-data']`). Every cap is 10 MiB (bank statements 5 MiB). Tests fake storage through
  `apps/api/tests/integration/_setup.ts`'s in-memory adapters and override hooks.
- **F17 — Erasure.** `anonymizeMember` (`member/anonymize.ts`) blanks KYC name / dob to the encrypted sentinel and NULLs photo and
  `aadhaar_masked_id`; it RETURNS memorial photo keys and the caller deletes them after commit, best-effort
  (`deleteMemorialPhotosAfterErasure`). Exactly two callers (`rtbf/handlers.ts`, `member-data-rights/handlers.ts`), pinned by
  `apps/api/tests/unit/erasure-and-death-report-fence.test.ts`. Death certificates are deliberately never erased (`-243`).
  `resolveRtbfLegality` returns `death_reported` first; then it is legal ONLY for a `withdrawn` member or a `terminated` moderation
  overlay (`member/rtbf-legality.ts`). Both callers run `acquireErasureLocks` (intake key, then RTBF key) and then
  `anonymizeMember(scopeTx.tx, …)` inside the scope transaction. `anonymizeMember(client: Db, …)` takes a drizzle `Db`, ⛔ a
  `pg.PoolClient` — it cannot take the locks itself; a mark inside it RELIES on its callers' locks (DL7 (c)).
- **F18 — Withdrawal** (`POST /api/v1/member/withdrawal`) is legal only from `active` / `active-in-grace` / `lapsed-unpaid`, refuses
  under a death report (`lockAndReadDeathReport`, inside the handler's transaction — `assertWithdrawable`), and DELETES NOTHING —
  erasure is a separate step from `withdrawn`. ⚠ ⛔ code produces `member.lock_in_expired` (only the reducer, the event schema and
  the registry name it), so ⛔ member can be `active` today ([[project_lock_in_never_ends_no_active_members]]): withdrawal, and
  therefore erasure via `withdrawn`, are UNREACHABLE for real members until row `3-14`. A test reaches them only by seeding
  `lock_in_expired` events (the erasure leg instead seeds a `terminated` overlay — F17).
- **F19 — ⛔ job deletes anything from object storage** (`apps/jobs/src`); retention exists only as row purges (device tokens, SMS
  delivery prune, lead hand-off fields, the data-export TTL vacuum).
- **F20 — Data export** (`data-export/assemble.ts`): eight files; the KYC photo is NEVER exported (`photoPresent` only); sections are
  `.strict()` contracts validated by `SECTION_SCHEMAS` in `apps/jobs/src/data-export.ts` (a new key needs both,
  [[project_data_export_sections_strict_parsed]]). The 3.13 validation history (incl. `evidence_kind`) is exported, its contract field
  typed `IdentityCheckEvidenceKind.nullable()` ⇒ the new evidence kind flows into the export contract automatically.
- **F21 — Consent** (`packages/domain/src/schema/consent_records.ts`): pgEnum `consent_type` (`tc_acceptance`, … `whatsapp_opt_in`,
  `telegram_opt_in`, …) extended before by `ALTER TYPE … ADD VALUE` (the 5.4 / 0058 precedent); writer `recordConsent` /
  `revokeConsent` (`packages/domain/src/consent/write.ts`; `recordConsent(db, { pariwarId, subjectId, consentType,
  consentArtifactRef?, grantedViaActor, consentPayload, … })`); exported in `consent_records.json`. Mirror:
  `packages/contracts/src/consent/consent-record.ts` `ConsentTypeSchema` (a `z.enum`, lockstep). ⚠ ⛔ consent "text version"
  mechanism exists: `consentExists` (`consent/read.ts`) checks type and time window only; versions are per-surface registries (e.g.
  `memorial/authorisation-copy.ts`, carried as `consentPayload.copyVersion`) — DL5 names one.
- **F22 — Audit.** Request-path `emitAuthAudit` (context stored only as a SHA-256 hash; `resourceLocator` `/^[a-z0-9][a-z0-9:_.-]{0,127}$/`);
  the CLOSED action union `AuthAuditEventType` (`apps/api/src/audit/audit-sink.ts`); `auditDisclosure` is the awaited shape.
- **F23 — Field classes** (`packages/domain/src/encryption/field-classes.ts`): `member_kyc`, `memorial`, … — a new class is one
  constant (the encryption README has ⛔ per-class rows).
- **F24 — The member lifecycle.** `pending-kyc` (the stream's first state, `member.signup_initiated`) → `kyc_manual_fallback` /
  `kyc_completed` → `pending-fee` → `vyawastha_shulk_paid` / `joining_submitted` (3.17) → `lock-in`. So the uploads happen while the
  person is NOT yet a member (`-516`'s and 3.17's *"only Submit makes them a member"*). `withdrawn` from the post-active states;
  `anonymized` (RTBF) from any; termination is an OVERLAY (⛔ a state) and can be undone on appeal (Epic 10 —
  `packages/domain/src/member/moderation/appeal*.ts`). ⚠ The joining fee is OPTIONAL by default (3.17, `joining_fee_required` off,
  `-524`): a person in `pending-fee` reaches `lock-in` by pressing Submit at the end of the wizard, paid or not — so `pending-fee` is
  the rest of the wizard, plus everyone who walks away mid-signup.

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
  built (*"The Aadhaar-photo CAPTURE control is deferred (needs an image picker dep)"*; the key `kyc.manual_photo` — *"Photo of your
  Aadhaar (optional)"* — exists, unused; it implies an UNMASKED Aadhaar photo ⇒ ⛔ reuse it). kyc.tsx's `<H2>` has ⛔
  `accessibilityRole="header"` (by inference Tamagui's `H2` already sets `role: 'heading'`; the device pass decides). A `step`
  value with no branch FALLS THROUGH to the `choose` view (as `'digilocker'` does today) — a missing `'documents'` branch would
  silently show `choose`. ⚠ What today's words and tests pin: `apps/mobile/tests/unit/kyc-manual-render.test.ts` `toManualForm`
  presses `kyc.manual_cta` and expects the name / date inputs; `offerManualFallback()` does `setStep('manual')` under the banner
  `kyc.fallback_empathy` (*"…you can enter your details manually and we'll verify them"*); several `kyc.error_*` lines say *"You
  can enter your details manually instead."* ⇒ both entries must KEEP reaching the typed-in route (DL5).
- **F28 — Uploads from the app** all use multipart `callMultipart` (`packages/api-client/src/index.ts`): RN `{ uri, name, type }`
  descriptor, bearer auth, errors → `ApiError(status, code, message, details)`; ⛔ progress events. Signature `callMultipart(path,
  schema, form, extraHeaders?)`: the CALLER builds the `FormData`; scalars ride the QUERY string in `path` (`memberUploadBankStatement`
  `?bank_code=`, `memberUploadSelfVerifyScreenshot` `?pool_id=`); ⛔ built-in idempotency header — the caller passes
  `{ 'idempotency-key': … }` in `extraHeaders` (memorial `send`). The test seam is the app-level client mock (`mock.send.mock.calls[0][0]
  as FormData`, `memorial-screens-render.test.ts`). The death certificate uses `ImagePicker.launchCameraAsync({ quality: 0.8 })`
  (`lib/use-death-certificate-upload.ts`) — the SYSTEM camera; ⛔ code deletes camera cache files afterwards. Memorial copies the pick
  into `Paths.document` and deletes it with `file.delete()` (`lib/memorial-draft.ts`) — the only DELETING local-file lifecycle in the
  app (`lib/save-export.ts` / `lib/save-note.ts` write to `Paths.cache` and never delete). ⛔ shared `expo-file-system` fake: per-file
  `vi.mock('expo-file-system')` blocks (`memorial-draft.test.ts`, `memorial-screens-render.test.ts`) with `File{exists,copy,delete}`
  and `Paths.document` only — ⛔ `Paths.cache`, ⛔ `Directory`, ⛔ `.list()`.
- **F29 — Mobile conventions.** i18n `packages/i18n/locales/{en,hi}/common.json` (flat keys; `kyc.*`; an unknown key THROWS; default
  locale `hi`); `useT` from `@twt/i18n/react`; parity `pnpm --filter @twt/i18n i18n:check-parity`; microcopy gate `microcopy.yaml`
  (forbidden: passbook, receipt, invoice, report; customer, donor, user in member copy — `\breport\b` case-insensitive over CODE,
  comments included, so "death report" in a comment of a new mobile OR admin file fails) — `kyc.tsx` is in `code_globs` by name, and
  directory globs also exist (`apps/mobile/components/peer-request/*.tsx`), so the new folder is added as
  `apps/mobile/components/identity-documents/*.tsx` / `*.ts` (a file outside it — a `lib/` helper — by name); `announce()` (`lib/announce.ts`, the only caller of `announceForAccessibility*`, ESLint-enforced);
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
- **F32 — On-device OCR on Expo needs a dev build** (⛔ Expo Go). Candidates, read from the npm tarballs on 2026-11-29 (the spike
  chooses — Task 1):
  - `@react-native-ml-kit/text-recognition` 2.0.0 — a legacy bridge module (⛔ `codegenConfig`; on the New Architecture it runs only
    through the interop layer — by inference); its Android `build.gradle` UNCONDITIONALLY bundles five script models (Latin, Chinese,
    Devanagari, Japanese, Korean) — Google: *"About 4 MB size increase per script per architecture"*, so ≈ 20 MB per ABI; returns
    `frame` / `cornerPoints` per line and element.
  - `@infinitered/react-native-mlkit-text-recognition` 5.0.1 — an Expo module (New Architecture native); Latin only; returns frames;
    needs `@infinitered/react-native-mlkit-core` 3.1.0, which peer-depends on `expo-image` (⛔ an `apps/mobile` dependency today).
  - Both use the BUNDLED model ⇒ ⛔ download at first use (the unbundled Play-services artefact is used by neither).
  - Barcodes: `@react-native-ml-kit/barcode-scanning` 2.0.0 returns `value` + `format` only — ⛔ bounding box, so it cannot drive
    blanking; `expo-camera`'s `Camera.scanFromURLAsync(url, barcodeTypes)` returns `bounds` / `cornerPoints`, but its docs warn the
    code should take up most of the image on Android (weak for a QR that is a small part of a card photo). The spike measures it.
  - Drawing: `expo-image-manipulator` (SDK 55 `~55.0.19`) only crops / flips / resizes / rotates — ⛔ draws. `@shopify/react-native-skia`
    (SDK 55 bundles 2.4.18; its peers match the installed reanimated ~4.2.1 / worklets 0.7.4): offscreen drawing (`Skia.Surface.MakeOffscreen`,
    then `encodeToBytes(ImageFormat.JPEG, q)`) is the realistic route. `react-native-view-shot` captures a RENDERED view — the unblanked
    image would already be on screen ⇒ ⛔ recommended.
- **F33 — A same-phone masked e-Aadhaar cannot be photographed by that phone.** A person who downloads the masked e-Aadhaar PDF on the
  phone they are joining with must photograph a PRINT or another device's screen. ⛔ PDF / gallery pick is offered (DL3) — a usability
  cost stated in the spike's branch (b) and in O1.
- **F34 — `expo-camera` on SDK 55** (`~55.0.21`; `plugin/src/withCamera.ts`, Android `ResolveTakenPicture.kt` at the `sdk-55` tag):
  `takePictureAsync` writes to `<cacheDir>/Camera/<uuid>.jpg` and ⛔ to the gallery (I2's premise holds); `exif` only controls
  returning / embedding EXIF; `quality` defaults to 1; `skipProcessing: true` skips orientation and ignores quality; `shutterSound`
  defaults true; the selfie's mirroring is the `CameraView` `mirror` prop (default false; the option form is deprecated). The config
  plugin's `cameraPermission` sets iOS `NSCameraUsageDescription` ONLY (Android shows the system dialog, ⛔ text);
  `recordAudioAndroid` DEFAULTS true (adds `android.permission.RECORD_AUDIO`); `barcodeScannerEnabled` defaults true.
  `expo-screen-capture` `~55.0.16`: `usePreventScreenCapture(key)` blocks capture while its owner is mounted (Android FLAG_SECURE, by
  inference for the hook), ⛔ permission; `addScreenshotListener` needs `READ_MEDIA_IMAGES` on Android ≤ 13 ⇒ ⛔ used.
- **F35 — The migrator runs every pending file in ONE transaction.** `packages/domain/scripts/migrate.ts` calls drizzle's
  `migrate()`; drizzle-orm 0.45.2 `PgDialect.migrate` wraps all pending migrations in one `session.transaction`. The precedents say
  so: `0214`'s header (*"drizzle's migrator applies every pending file in ONE transaction"*) and `0150` (*"nor any CHECK, index or
  default in a later file of the same run"*). ⇒ on every fresh database (CI, test containers) a value added by `ADD VALUE` cannot be
  NAMED anywhere in the same run (55P04), whichever file names it.
- **F36 — The friction-budget gate** (`scripts/friction-budget/lib.ts`, `evaluateDeclaration`) counts nothing: ANY change under
  `apps/mobile/` needs a NEW or AMENDED row in `friction-budget.md` (payer | protects | event_type) or a `**Story 3.16 disposition
  (…)**` block. This flow adds real friction (a consent screen and three photos).
- **F37 — The admin test environment.** (The blob-URL half is moot under O2's answer — the page renders a signed link, ⛔ a `blob:`
  URL; kept in case O2 is revisited.) jsdom 25.0.1 defines neither `URL.createObjectURL` nor `URL.revokeObjectURL`; vitest 3.2.6's
  jsdom environment (the admin app's resolved version) replaces the global `URL`; `apps/admin/tests/setup.ts` stubs neither. The blob-fetch shape exists:
  `downloadReport` in `apps/admin/src/api/client.ts` (`credentials: 'include'`, `res.blob()`). The 3.13 detail hook reads with
  `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, ⛔ retry, one fetch per mount (`hooks.ts`) — the audited-read shape.
  The mobile signup harness's tamagui mock forwards only `role` for alerts plus `aria-label` / `aria-live`; `H2` becomes a plain div
  and `Button` drops `height` / `noTextWrap` ([[feedback_story_validate_footguns]] #71 (d)).

## Build decisions — PROPOSED 2026-11-29 (create-story); answered by BigDev at Task 0.2 and recorded in the author-commit `-532`

<!-- Every DL below is the author's (§0 split) unless it says "PQ". Each carries its recommendation; BigDev answers O1–O4 and O6–O8 at Task 0.2 (O5 → PQ5). "DL4" in this file is THIS story's Aadhaar gate; 3.13's eligibility rule is always written "3.13's DL4" or "3.13's eligibility rule (F9)". -->

**DL1 — Where it lives.** ONE new storage port `identity-document-storage` (gcs / in-memory / local-fs, the memorial shape: `put`,
`signedReadUrl(key, ttlSeconds)`, `getBytes` → `null` on 404, `delete` REQUIRED — DL6; `put` sets the object's own
`Cache-Control: private, no-store` and `Content-Type: image/jpeg`), its interface in `@twt/contracts`
(`packages/contracts/src/kyc/identity-document-storage.ts`), wired by env `IDENTITY_DOCUMENT_BUCKET` in `apps/api/src/deps.ts` and
`apps/jobs/src/boot.ts`. Domain: `packages/domain/src/kyc/identity-documents.ts` (writes, reads, destruction, the sweep's selection),
schema `packages/domain/src/schema/member_identity_documents.ts`. API: a new module `apps/api/src/modules/kyc-documents/` (member
routes) and additions to `apps/api/src/modules/identity-checks/` (staff routes). Jobs: `apps/jobs/src/identity-document-sweep.ts`.
⛔ reuse of another purpose's port (F14's rule). ⛔ new package ([[feedback_no_premature_package]]) — but the metadata stripper now has
a SECOND consumer, so `stripMemorialPhotoMetadata` is extracted to a shared module `apps/api/src/lib/photo-metadata.ts` — a NEW
directory (`apps/api/src/` holds only `audit`, `middleware`, `modules`, `plugins` today) — JPEG half reused; its tests move with it;
memorial's behaviour byte-for-byte unchanged. It drops EXIF orientation (F16): the app sends an upright still (`skipProcessing:
false` — F34), and the device pass checks the rotation of all three photos.

**DL2 — The new values, each with its own authority** (Task 0.3 records every one in `-532` by name with that authority; `-210`
cl.2 grounds none of them — see the sources table).
(a) `member_kyc_verification_strength` gains **`documents_uploaded`** — the strength of an identity the person TYPED (name, DOB)
and backed with uploaded PAN + masked Aadhaar + selfie. `source` stays `manual` (⛔ new source — the person still typed the two fields).
Authority: `-502` item 2 + `-503` item 3 (3-16 classifies its new strength). Mirrors that move with it: the contracts
`KycVerificationStrength`, the literal inside `KycProfileSummaryResponse`, `MemberSearchResultItem.verificationStrength` (F4).
(b) N1a: `documents_uploaded: true` (staff-checkable). This is the predicate change the Policy meaning names.
(c) 6.39's leaf `membershipCheckKycRoute` gains `documents_uploaded` → a NEW route **`documents_unchecked`** (⛔ `unverified`, which
would be a false label; ⛔ `typed_in_unchecked`, which would hide that copies exist) — added to BOTH `MEMBERSHIP_CHECK_KYC_ROUTES`
tuples (domain and contracts, F8); `isIdentityCheckRequired` is UNCHANGED (still required unless digilocker / trustee_verified). Its
staff label on the claim console is ONE new staff line (DL12 (g)) — the epics 3.13 brief's *"⛔ change to 6.39's gate except one
staff label"* pattern (`-501` DL16: any change to 6.39 except the one label). ⚠ The claim console does NOT show the copies (DL11 (c)).
(d) `member_identity_validations.evidence_kind` gains **`uploaded_documents`**; `document_kind` is NULL for it (the documents are
fixed by the route — PAN + masked Aadhaar). Authority: `-502` item 2 + `-503` item 3. The two CHECKs are DROPPED and ADDED by their
exact names (F5). The coherence CHECK's arms, written out in full:
  - `confirmed` ∧ evidence ∈ {`photo_id_in_person`,`photo_id_video_call`} ⇒ `document_kind` NOT NULL, reason NULL (unchanged);
  - `confirmed` ∧ `uploaded_documents` ⇒ `document_kind` NULL, reason NULL;
  - `not_confirmed` ⇒ reason NOT NULL and note NOT NULL (unchanged), and then by reason:
    - `details_do_not_match` / `photo_does_not_match` ∧ A evidence ⇒ `document_kind` NOT NULL (unchanged);
    - `details_do_not_match` / `photo_does_not_match` ∧ `uploaded_documents` ⇒ `document_kind` NULL;
    - `documents_unreadable` / `aadhaar_number_visible` ⇒ evidence = `uploaded_documents`, `document_kind` NULL;
    - `no_document_shown` ⇒ A evidence, `document_kind` NULL (unchanged; refused with `uploaded_documents`);
    - `member_not_reached` ⇒ evidence NULL, `document_kind` NULL (unchanged).
  `identityValidationShapeProblem` and `IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT` mirror exactly these arms.
(e) `not_confirmed_reason` gains **`documents_unreadable`** (a photo too blurred, cropped or dark to check) and
**`aadhaar_number_visible`** (written ONLY by the destroy act, DL8 — (h)). Authority: the follow-up's §0 split (the staff review's
mechanics) for the VALUES; their member WORDS, and so the values' reaching a member, are PQ1's.
(f) `consent_type` gains **`identity_document_storage`** (pgEnum + the contracts `ConsentTypeSchema`, F21). Authority: the store's
mechanism inside the follow-up's §0 split, `-503` item 3; `-482` item 2 (the person's own tick).
(g) Destruction reasons (this story's table, a TEXT CHECK): `replaced_before_submit`, `draft_abandoned`, `aadhaar_number_visible`,
`member_withdrew`, `erased`, `signup_not_finished` (PQ2's built-meanwhile), and ⛔ others. Authority: the store's mechanics inside
the follow-up's §0 split (`-503` item 3) — ⛔ `-210` cl.2, since they appear in the member's download (AC 14), which fails its
condition (b); that appearance is PQ5's.
(h) **The A route stays A.** 3.13's record route (`POST …/identity-check`, F11) REFUSES `evidence_kind: 'uploaded_documents'` and
`not_confirmed_reason ∈ {documents_unreadable, aadhaar_number_visible}` — the WRITER refuses `invalid_shape`, which the handler
already maps to 400 `identity_validation.invalid_shape` (`identity-checks/handlers.ts`). The refusal lives in the WRITER, ⛔ in
`postRecord`'s pre-transaction `identityValidationShapeProblem` call and ⛔ in a Zod rule (a Zod failure is raised before the hooks —
footgun #67 (g)). The writer gains a REQUIRED `route: 'in_person' | 'uploaded_documents' | 'destroy'` input (⛔ default; 3.13's
`postRecord` passes `'in_person'`): `aadhaar_number_visible` only with `'destroy'` (set only by the destroy act's domain function);
`'in_person'` refuses `uploaded_documents` and both new reasons; `'uploaded_documents'` requires — read inside the transaction, under
the intake lock — strength `documents_uploaded` and a SUBMITTED set that holds every kind; `'destroy'` requires a submitted set whose
Aadhaar copy THIS transaction has just marked `aadhaar_number_visible` (the other copies may already be gone). Else `invalid_shape`.
API legs pin every refusal on the A route.
⚠ Every pgEnum addition (`documents_uploaded`, `identity_document_storage`) is `ALTER TYPE … ADD VALUE`, in its own file `0222` by
convention ONLY — it does not help: the migrator applies every pending file in ONE transaction (F35), so ⛔ SQL anywhere in the run
may NAME either value as a literal (⛔ CHECK, partial index, DEFAULT, seed, or view on `member_kyc_profiles.verification_strength`
or `consent_type`). The `member_identity_validations` CHECKs and the new tables' `kind` / `destroyed_reason` CHECKs are on TEXT
columns and are SAFE in the same run (Trap 2).

**DL3 — Capture (O3).** **Recommended: `expo-camera`'s in-app `CameraView`** for all three photos — PAN (back camera), Aadhaar FRONT
side (back camera), selfie (FRONT camera, `mirror={false}` so staff see it unmirrored) — with `takePictureAsync({ exif: false,
quality: ≈0.8, skipProcessing: false, shutterSound: true })` (F34). ⛔ system camera app (`launchCameraAsync`): some Android camera
apps also write their own copy to the gallery, which I2 forbids and the app cannot undo. ⛔ gallery or file pick for any of the three
(⛔ a pre-existing copy; ⛔ a photo of a photo from the gallery). **The file lifecycle:** `expo-camera` writes to
`Paths.cache/Camera/`; the flow MOVES each capture at once into its own folder `Paths.cache/identity-documents/` (the blanked output
of DL4 is written there too); a file there is deleted after a 2xx upload, on retake, on leaving the flow (blur / unmount); and a
START-UP sweep — run from the root `app/_layout.tsx`, once per process — empties `Paths.cache/identity-documents/` AND
`Paths.cache/Camera/` (a killed app leaves nothing). Previews render with RN `Image` from the local file (⛔ `expo-image`, whose disk
cache would hold a copy). **Config:** `['expo-camera', { cameraPermission: <text>, microphonePermission: false, recordAudioAndroid:
false, barcodeScannerEnabled: <per Task 1.6> }]`, and `android.permission.RECORD_AUDIO` added to `android.blockedPermissions` (the
`WRITE_CONTACTS` precedent in `app.config.ts`). The usage text is iOS-ONLY (Android shows the system dialog, F34) — built like
`contactsPermissionText()` (English, the Trust name from `EXPO_PUBLIC_TRUST_NAME`, which is also iOS-only); the app-config fixture is
updated (AC 15). A denied permission shows a line and an "Open settings" button (`Linking.openSettings()`), ⛔ a dead end.
**Alternative (not recommended):** `expo-image-picker.launchCameraAsync` (already installed) — cheaper, but I2 cannot be promised;
it also contradicts the epic's AC (*"⛔ copy left in the phone's gallery"*) and `-516`'s told line (3) for row `13-9`'s reuse
(*"photos are taken inside the app, ⛔ copy in the worker's phone"*) — choosing it would need both superseded BY NAME.

**DL4 — The Aadhaar gate and the masking spike (Task 1).** The gate runs ON THE PHONE on the captured still, BEFORE upload, with
on-device OCR (F32) and barcode detection:
(a) **Positive evidence is required** to accept: EITHER the UIDAI masked pattern (`xxxx xxxx dddd` / `XXXX-XXXX-dddd`, any separator,
case-insensitive x) is found, OR the app has blanked the first eight digits itself (branch (a) below) and a SECOND OCR pass over the
blanked image finds exactly four visible digits in that group. In EVERY case: ⛔ run of 12 digits (with or without separators) may
remain anywhere in the image (a 16-digit VID is also blanked); every QR / barcode region is blanked to opaque. Nothing found ⇒ refused
("We could not read this photo. Retake it in good light, flat, with the whole card in the frame.") — ⛔ upload. Fail-closed: an OCR
or detection error is a refusal, ⛔ a pass — and ⛔ a caught error that turns into "no text" (which would also refuse, hiding the
difference from the test): the error path is its own refusal reason.
**Whenever ANYTHING was blanked** (a QR, a 12- or 16-digit run, or the first eight digits), in BOTH branches, the SECOND OCR pass runs
over the blanked image and must find ⛔ 12-digit run left and the masked or blanked group intact; ⛔ second pass ⇒ ⛔ upload.
**QR blanking is fail-closed too:** Aadhaar letters, e-Aadhaar prints and PVC cards carry a QR, so for `aadhaar_masked` the gate
requires POSITIVE evidence that at least one QR was detected AND blanked; ⛔ QR detected ⇒ refused ("Retake it with the whole card in
the frame, including the square code."). The barcode PAYLOAD is never read beyond the detector's return value, never kept and never
logged (I3).
**Shape (so every leg can fail):** the gate is a pure orchestrator over INJECTED ports — `ocr(image)`, `detectBarcodes(image)`,
`blank(image, boxes)` — plus a pure `boxesToPixels(boxes, { frame, decoded, rotation, mirrored, padding })` mapping from the OCR /
detector frame to the decoded image's pixels (EXIF rotation 0 / 90 / 180 / 270, mirroring, scale, a padding margin) — the mapping is
where a blanker breaks, so it is tested on its own.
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
(c) The spike's result (branch, the measured numbers, the library choices and their New-Architecture status, the APK size change —
expect ≈ 20 MB per ABI if `@react-native-ml-kit/text-recognition`'s five bundled scripts are chosen, F32 — whether QR detection on a
still finds the card's QR reliably enough for the fail-closed QR rule, or the rule refuses too many good photos) is recorded in the
Debug Log and as a dated line on Row 61 (e), and BigDev confirms the branch before Task 4 (Task 1.6).
(d) The PAN and the selfie get ⛔ OCR and ⛔ gate (⛔ number is read off a PAN — I3); the PAN photo is checked only for being a usable
image (non-empty, decodable).

**DL5 — The member flow (inside `kyc.tsx`).** `Step` gains `'documents'`; the flow is a component tree under
`apps/mobile/components/identity-documents/` rendered by `kyc.tsx` (⛔ new route segment — F27's progress line; the 13-9 worker app
will reuse the components). Order: (1) **consent** — what is kept, why, for how long, who sees it (the District Admin / Pariwar
Admin), that a full Aadhaar number is never kept, and the alternative (type your details and show an original ID to staff — open to
EVERYONE, through a button on this same screen, ⛔ only to a person without the cards: s.8A(3)(c) asks that the alternative be told,
and DPDP s.6(1) asks that consent be free) — ONE unticked box + Continue (⛔ pre-ticked, `-482` item 2). ⚠ The "for how long"
sentence states ONLY what is ruled and reachable: kept while you are a member (Q4 B). What happens if the person never finishes
joining (PQ2), is terminated (PQ3) or leaves (unreachable until row `3-14` — Policy meaning) is ⛔ in it; the whole consent text is a
DRAFT behind Row 61 (a) / (b); Q2 A and Q3 A are now RULED (`-531`), so whether the approved "how long" line gains the 30-day
sentence is a new wording question for BigDev before go-live (Row 61 (a)). The consent is recorded with `consentPayload.copyVersion =
IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION` (a new constant beside the words, the memorial `copyVersion` precedent — F21); "an open
consent of the current version" is one domain read (`hasOpenIdentityDocumentStorageConsent(tx, …, version)`); a new text is a new
version: every upload re-checks it, and a person holding only an older version is asked again. (2) **PAN** capture → preview → Use / Retake → upload; (3)
**Aadhaar** capture → gate → (branch (a): blanked preview) → Use / Retake → upload; (4) **selfie** → preview → Use / Retake → upload;
(5) **your name and date of birth** (the existing manual fields and checks — `EnglishScriptName`, `lib/kyc-manual-name.ts`);
(6) **review** — the three ticks (⛔ images from the server; the local previews are gone after upload), the typed name and date, and
Submit. Each upload is its own request (the global `files: 1`), so a dropped connection loses one photo, ⛔ three. Resume: on mount the
flow reads `GET …/kyc/documents` and skips the kinds already held. **Entry points (O1):** `kyc.manual_cta` KEEPS opening the typed-in
`manual` step, and `offerManualFallback()` KEEPS `setStep('manual')` (F27 — the test `kyc-manual-render.test.ts` and the words
`kyc.fallback_empathy` / `kyc.error_*` stay true). A NEW button `kyc.documents_cta` on `choose`, and on the `manual` step's top, opens
the documents flow (`setStep('documents')`, with an explicit branch — F27's fall-through). The `manual` step and the documents
flow's consent screen each offer the other: *"Send photos instead"* / *"I don't want to send photos, or I don't have a PAN card or
Aadhaar card"* (DL12). When `manualFallbackEnabled` is false the documents flow is hidden exactly as the manual step is today (the
same seam, F2).

**DL6 — Storage and reads (O2 — ANSWERED 2026-11-29: "Plain bytes + signed URLs").** The JPEG (metadata stripped server-side,
DL1) is stored AS IS in the port's own bucket (`IDENTITY_DOCUMENT_BUCKET`), under the provider's default at-rest encryption — the
house pattern, ⛔ `encryptTier1` over the bytes. The object key `pariwar/{p}/identity-documents/{memberId}/{documentId}` (opaque,
minted by the server, ⛔ to the client) is stored Tier-1 (`storage_object_key_ciphertext`, a NEW field class
`member_identity_document`). Staff read each image through the API (DL9 (b)): the route checks the chain, DL8a and the death report,
writes ONE awaited audit line FIRST, and only then returns `{ url, expires_at }` — a GCS V4 signed read URL of **300 s**
(`signedReadUrl(key, 300)`, the memorial precedent) — with `Cache-Control: no-store` on the JSON response; the object's own
metadata says `Cache-Control: private, no-store` so the browser does not keep the image. The epic's *"short-lived signed reads"* is
met as written. Caps: 10 MiB per image after stripping (the house cap); JPEG only by magic bytes (the camera's output). ⚠ **Costs
accepted by this answer** (stated in `-532` and the ADR amendment): the bucket holds READABLE ID copies (anyone with read access to
the bucket or the project can open them, outside the app's audit); a signed URL is a BEARER link — whoever holds it can open the
photo for up to 300 s, and that second opening is not audited; a destroy makes an already-issued link 404 once the object is
deleted, but until a failed delete is retried by the sweep the link still works. ⇒ The bucket's settings carry the control
(DL13 (g)): uniform bucket-level access, ⛔ public access, read granted to the API's service account only, ⛔ object versioning, and
soft-delete retention set to ZERO (GCS keeps deleted objects recoverable by default — verify the live default at Task 0.6).
**The answer not taken:** envelope-encrypt the bytes and stream them through the API (the bucket then holds only ciphertext and a
destroy is final at once; more code).

**DL7 — Retention (Q4 B) and the sweep.** A row is HELD until one of:
(a) **replaced before submit** — a second upload of the same kind in the open draft destroys the earlier one in the same transaction
(the person's own retake; ⛔ a member's held copy yet);
(a2) **a draft abandoned** — the person uploaded one or more copies and then finished joining ANOTHER way (DigiLocker `confirm`, or
the typed-in `manual` step — both unchanged, I10), or simply stopped: the sweep marks `draft_abandoned` every held copy in an
UNSUBMITTED set whose newest copy is older than 30 days, in ANY state (⛔ only `pending-kyc` / `pending-fee`). ⛔ call is added to the
DigiLocker or `manual` handlers (I10 keeps them unchanged); the cost is that an abandoned draft outlives the person's joining by up
to 30 days — the same figure as (e), and part of PQ2. Q4 B covers documents SUBMITTED for the check, ⛔ abandoned drafts;
(b) **the member withdraws** — the withdrawal handler marks every held copy `member_withdrew` IN its own transaction (it already holds
the death lock — F18), and leaves deleting the OBJECTS to the sweep (DL7 (i)) — the withdrawal module never touches the storage
port (AC 13 (c)). ⚠ UNREACHABLE for real members today (⛔ member is `active` until row `3-14`, F18): built and tested by
seeding `lock_in_expired`, ⛔ promised to members (Policy meaning);
(c) **the member's data is erased** — `anonymizeMember` marks every held copy `erased` and RETURNS their object keys, exactly as it
returns memorial photo keys; both callers delete them after commit (F17's pattern; the fence test is extended, ⛔ widened). The mark
inside `anonymizeMember` RELIES on its callers' `acquireErasureLocks` (it takes a drizzle `Db`, F17) — its doc-block says so, and the
erasure fence keeps it callable only from those two callers. Reachable today only for a `terminated` overlay (F17) — the leg seeds
one;
(d) **the destroy act** (DL8);
(e) **A signup never finished — RULED `-531` Q2 A** (= O7) — the sweep marks `signup_not_finished` every held copy in
the SUBMITTED set of a person still in `pending-fee` (submit moves the person out of `pending-kyc`, AC 6 (c)) whose submit is older
than 30 days (`-516` Q2 A's figure for
drafts, applied to a self-signup by OUR reading, PUT to the Panel; an unsubmitted set is (a2)'s). A person who later finishes joining has `documents_uploaded` with no copies — the staff
detail says so and the A form is the route (DL9 (d)).
(f) **Termination — RULED `-531` Q3 A:** KEPT (⛔ deletion on termination; it can be undone on appeal). (g) **Unmasked copy
after a death report — RULED `-531` Q4 A:** the destroy act IS allowed under a standing death report, for the Aadhaar photo (DL8);
every other mark is still refused (`-502` item 3 and `-423` stand for everything else).
**Mechanics:** "destroyed" is a row transition (`destroyed_at`, `destroyed_reason`, `destroyed_by_actor_id`) inside the deciding
transaction; deleting the OBJECT happens after commit (synchronously in the upload, destroy and erasure requests; by the sweep after
a withdrawal and for every retry) and ONE domain function `recordIdentityDocumentObjectDeleted` (in `kyc/identity-documents.ts`)
records `object_deleted_at` and NULLs `storage_object_key_ciphertext` — called only by the upload handler, the destroy handler, the
two erasure callers and the sweep (fenced, AC 13 (b)). The sweep job (`identity-document-sweep`, a 15-minute cadence) (i)
retries every destroyed row whose object is not yet deleted — backoff sized in TIME, ⛔ a flat attempt count, and a row that always
fails is reported, ⛔ allowed to block the rows behind it ([[feedback_story_validate_footguns]] #68 (a)–(b)); (ii) applies (a2) and
(e). Every mark re-checks the death lock at execution under the locks of I9 (intake key first; `acquireErasureLocks` where the RTBF
key is also needed — I7) — under a standing report the mark is refused and the copy stays held. A SWEEP mark also re-reads, AFTER
taking the intake key, the facts its selection was made on — the person's state (unbounded re-read) and the newest held copy's age /
the set's submitted flag — and skips the row if either changed (the selection query runs unlocked; footgun #74 (a)). ⚠ Whether
3.17's Submit (`pending-fee → lock-in`) takes the intake key is NOT traced: Task 3.3 reads it; if it does not, the re-read closes the
race only against a COMMITTED change, and the story says so in the Debug Log; an already-marked row whose object
is not deleted when a report arrives is still deleted (the decision was taken before the report). The jobs pool is BYPASSRLS ⇒ every
sweep query names `pariwar_id` explicitly ([[feedback_story_validate_footguns]] #62 (b)); the sweep gets its OWN pool (Trap 5).
The ONLY callers of the mark functions (a source fence, AC 13 (b)): the upload handler (replace), the withdrawal handler,
`anonymizeMember` (whose own callers are fenced), the destroy act's domain function and the sweep.

**DL8 — The destroy act.** `POST /api/v1/p/:pariwarId/admin/members/:memberId/identity-check/aadhaar-destroy` (key
`member.validate_identity`, Idempotency-Key, body `{ note }` — the note required, Tier-1 like 3.13's; `3.13-R1-N5` applies most of
all here — nothing structurally stops staff typing the very number into the note, so the form's lead says not to, DL12 (d)). In ONE
transaction, in 3.13's order: death lock FIRST (the intake key; a standing death report does NOT refuse this act — `-531` Q4 A; it only means ⛔ 3.13 record, below)
→ **DL8a's
reach rule** (below, ⛔ 3.13's "awaiting a check") → the held Aadhaar copy of the submitted set marked `aadhaar_number_visible` with
the actor → ONLY IF 3.13's eligibility rule (F9) is `null` for the member now: 3.13's writer records `not_confirmed` /
`uploaded_documents` / `aadhaar_number_visible` with `route: 'destroy'` (DL2 (h); supersede + insert + marker event, exactly as a
manual record) — otherwise (a `pending-fee` person, a confirmed member, a terminated member) the copy is destroyed and ⛔ record is
written (the member is not awaiting a check, so nothing is told to them — `-531` Q1 (c) A; the audit line still names
the act). The response says
which (`record_written: boolean`). After COMMIT the object is deleted at once; a failure leaves it to the sweep (DL7 (i)) and the
response says `object_deleted: false` (the staff line says it will be deleted within minutes — DL12).
**DL8a — Which copies staff may view and destroy (O8).** Recommended: a held copy of a SUBMITTED set, of a member in ANY lifecycle
state except `anonymized`, and — under a standing death report — the AADHAAR copy only, for view and destroy (`-531` Q4 A, "open" read narrowly as BigDev
confirmed); a terminated or suspended
member's copies are reachable. SCOPE stays the route chain's (`resolveIdentityCheckScope` → `gate` — District Admin for the posting
district, Pariwar Admin any; a 403), ⛔ the pure function's; by inference a `pending-fee` person has no posting yet (`WIZARD_STEPS`
runs `kyc` before `workplace`), so only the Pariwar Admin reaches them. ONE pure function `identityDocumentAccessIneligibility(facts)` (beside 3.13's, ⛔ a copy of it) used by the image read, the destroy act and the
detail's `documents` list. Why not 3.13's rule (F9): it refuses `pending-fee` people, every confirmed member and terminated members,
so "an Aadhaar photo still showing all twelve digits must be destroyed at once" would be unreachable for most held copies.
**Alternative:** reuse 3.13's rule and record the gap as a cost (most copies could then never be viewed again after a confirmation,
nor destroyed). The detail page itself (3.13's) is unchanged: a member NOT awaiting a check gets the existing "not awaiting" view
PLUS the documents section and the destroy act (DL9 (d)).
Audit `admin_identity_check.identity_document_destroyed` (actor, member, document id, reason — ⛔ the note, ⛔ the bytes), written
awaited after commit ⇒ on a failed audit write the act still stands (it is a destruction) and a 503 tells staff to reload.

**DL9 — The staff review (extends 3.13).** (a) The detail response gains `documents: { document_id, kind, captured_at }[] | null` —
non-null when DL8a's reach rule admits the member and the SUBMITTED set has a held copy (⛔ only while awaited — 3.13's DL4), whatever
the strength's confirmation, and, under a standing death report, listing the AADHAAR copy only (`-531` Q4 A); ⛔ bytes inline; plus
`documents_reviewable: boolean` = 3.13's eligibility rule is `null` AND ⛔ standing death report (3.13's `awaited`) AND the strength
is `documents_uploaded` AND the submitted set holds every kind (the E form shows only then — ⛔ a form that can only fail). (b) `GET …/identity-check/documents/:documentId` — DL6's read: the same chain
and key as the detail; DL8a's reach rule; the document must belong to the member's SUBMITTED set and be held (else 404
`identity_validation.not_found`); the death report is read WITHOUT the lock, as 3.13's detail reads it (F11 — a read never takes it),
and under a standing report the AADHAAR copy is served (`-531` Q4 A; the audit context carries `death_reported: true`) while the PAN
and selfie copies are refused with the generic 409 `identity_validation.not_eligible`, the audit line keeping `death_reported` (the
`-504` item 4 shape the reveal uses — `translateForReveal`); the audit line `admin_identity_check.identity_document_viewed` (actor, member, document id, kind) is awaited and persisted BEFORE
the link is returned, 503 on a failed write (the `auditDisclosure` shape); the response is `{ url, expires_at }` (300 s,
`Cache-Control: no-store`); a key that cannot be decrypted is a 503 on its own route (Trap 11). (c) The admin page asks for each
image's link with the detail hook's audited-read settings — `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, ⛔ retry,
one request per image per mount — so one view is ONE audit line (I6), and renders `<img src={url} referrerPolicy="no-referrer">`;
after `expires_at` a "Show again" button asks for a new link (a new audit line), ⛔ an automatic refresh. (d) **The E form has its OWN route** — `POST
…/identity-check/documents-review` (key `member.validate_identity`, Idempotency-Key through `idempotency.createKeyedStore`, body `{
outcome, not_confirmed_reason?, note? }`; the evidence kind is fixed `uploaded_documents`, `route: 'uploaded_documents'` — DL2 (h);
audit after COMMIT exactly as 3.13's record route — `admin_identity_check.identity_check_recorded` / `…_rejected` in
`audit-sink.ts`, with the evidence kind in the context);
3.13's A route refuses that evidence kind. For a `documents_reviewable` member the page shows the three images beside the typed name
and date, a lead line written for E (DL12 (a)), the NEW "Check the uploaded photos" form (Confirm | Could not confirm with the THREE
staff-choosable upload reasons — `details_do_not_match`, `photo_does_not_match`, `documents_unreadable`; the fourth,
`aadhaar_number_visible`, is the destroy act's alone) and the destroy act; the existing A form stays available below it (the ruled
fallback). For a member NOT awaiting a check whose copies are held (DL8a), 3.13's "not awaiting" view gains the images and the
destroy act only. If the copies are gone (DL7 (e), or the destroy act — DL8), the page says so and shows only the A form. ⚠ F12: the A form's option
lists must NOT gain `uploaded_documents` or the two new reasons — split the maps (AC 9); the HISTORY line uses ONE union label map
over every enum value plus an E template (DL12 (j)) — ⛔ "(—, —)". (e) Queue: unchanged columns; the entry gains a plain `route:
'documents' | 'typed'` field — `'documents'` only when the submitted set still HOLDS copies (⛔ derived from the strength, which
would say "Photos" after DL7 (e) deleted them; ⛔ name). ⛔ new permission key (catalog stays 67 / 99; the unmerged
`story/11b-18-…` will move the catalog when built — re-read at Task 0.1).

**DL10 — The member is told (Q2 C, 3.13a).** The two new reasons join the CLOSED contract enum and the app's two `satisfies` maps;
reason lines `identity_check.notice.reason.documents_unreadable` and `…aadhaar_number_visible` are APPROVED in Hindi and English (`-531` Q1
(a); BigDev read the Hindi first — [[user_bigdev_reads_hindi_member_copy]]); both use the existing how-line `identity_check.notice.how` (route
A — built) through two new entries in the ONE map `IDENTITY_CHECK_HOW_KEY_BY_REASON`. The card shows only while 3.13's eligibility
rule is `null` (3.13a DL2) — so a destroy that writes no record (DL8, a member not awaiting a check) tells the member nothing. PQ1 asks the Panel to approve the two lines. **`3.13a-G3`'s "older installed app"**: ⛔ installed app exists (nothing is in
production), and the app and the API ship together at go-live ⇒ ⛔ compatibility shim; the dated line says so and names the trigger
(the first production release — any later new reason needs a tolerant parse first).

**DL11 — Out of scope (each with an owner).** (a) **Re-upload after "could not confirm"** — ⛔ built HERE. For a MISMATCH the ruled
fallback is a meeting (A); for an UNREADABLE photo `-531` Q1 (b) B RULED that the person may send the photos again (a meeting staying
open) — built by the NEW row `3-16a` (BigDev, 2026-11-29), a go-live leg of Row 61 (i); its new "how" line goes back to the Panel
(Row 61 (a)). Until `3-16a` ships, "could not be read" shows the meeting how-line. (b) **The field worker's capture** — row `13-9`
(reuses DL3–DL5's components). (c) **Showing the copies to the fraud process and to the at-death identity check** (6.39's console) —
what the Panel was told of Q4 B, whole: *"The member's documents are there if staff, the fraud process or the after-death check need
them."* Only staff are built here; a fraud-register reader and a claim-console reader are each a new surface and a new reader set
(and s.8A(2)(b) limits the use of Aadhaar information to the verification it was given for — a counsel point, Row 61 (b)) ⇒ ONE
`deferred-work.md` item naming BOTH readers, owners row `6-39`'s next story and the fraud register's owner; ⛔ built; the Panel is
TOLD that neither can see the copies yet (Task 0.5). (d) **Withdrawing the storage consent alone** — ⛔ route (DPDP s.6(4)); erasure (RTBF) and
withdrawal delete the copies. ⚠ DPDP s.6(4) gives a right to withdraw consent with an ease comparable to giving it — a counsel
point and a go-live leg (Row 61 (b)), ⛔ a counsel-list line only. (e) **A PDF / gallery pick of the masked e-Aadhaar** (F33). (f) **Automatic face
match, liveness, PAN validation against any registry** — ⛔ (the ruled check is a person looking). (g) **The typed-in route's unused
`photo` field** — left as is (I10).

**DL12 — Words (O6 — approved word for word at Task 0.2, recorded in `-532`).** Member (Hindi + English, BigDev's; the consent text
also counsel's before go-live — Row 61 (b)): the consent screen (its retention sentence per DL5 (1)); the new `kyc.documents_cta`
button and the two cross-links (*"Send photos instead"* / *"I don't want to send photos, or I don't have a PAN card or Aadhaar
card"*); the three capture screens' guidance; the gate's refusals (a, b, the QR refusal, the error refusal); the branch (b) "how to
get a masked Aadhaar" line; the permission-denied line; the review screen; the two new reason lines (PQ1 — the Panel's). ⛔ reuse of
`kyc.manual_photo` (F27). ⛔ edit of the existing `kyc.*` lines (F27 — they stay true). Staff (English, BigDev's): (a) the E lead *"Check that the name and date of birth on the PAN card and the Aadhaar match
what the member typed, and that the selfie matches the photos on both cards. If anything does not match, record "could not confirm";
staff may then arrange a meeting."*; (b) the form title *"Check the uploaded photos"*; (c) the two new reason labels; (d) the destroy
button *"Destroy this Aadhaar photo — it shows the whole number"*, its note lead *"Say why in words. Do not type the number."*
(`3.13-R1-N5`), and its confirm line — when a record will be written *"The photo is deleted at once and cannot be recovered. The
member is told their identity could not be confirmed."*, otherwise *"The photo is deleted at once and cannot be recovered."*; (e)
*"The uploaded photos were deleted. Use the form below."*; (f) *"Deleted. The stored copy will be removed within a few minutes."*
(when `object_deleted: false`); (g) 6.39's console label for `documents_unchecked` *"Photos uploaded, not yet checked"* — and
`trustee_verified`'s existing *"Typed in at joining, checked by staff"* stays for a confirmed E member (an E member also typed the
name and date, so it stays true; BigDev confirms it with O6); (h) the queue's route cell *"Photos"* / *"Typed in"*;
(i) `MemberStatusPanel.tsx`'s strength cell (F4) — a label map over every strength (*"DigiLocker"*, *"Typed in"*, *"Typed in, with
photos"*, *"Not verified"*), ⛔ the raw value; (j) the history line for an E record — confirmed *"Identity confirmed by {who} on
{date} (uploaded photos)."*, not confirmed with the reason label — through ONE union label map with a test that every enum value has a
label (F12). ⛔ microcopy-gate word (`\breport\b` in comments too — F29).

**DL12a — The words AS APPROVED (O6, BigDev 2026-11-29: Hindi *"approved with 1 change"*, English and staff *"Approve as
drafted"*, the two staff reason labels *"Mirror member lines"*).** Copy these into `packages/i18n/locales/{en,hi}/common.json` and the
admin `i18n-en.ts` exactly; the key names are the developer's. ⚠ The two member REASON lines (Q1 (a)) and the Q1 (c) message are the
Panel's — BigDev read them (*"Hindi is ok"*), the Panel APPROVED the two reason lines (`-531` Q1 (a)) and did ⛔ take the Q1 (c) message (Q1 (c) A — told nothing, so it is ⛔
built); the reason lines are in the note and `-531` item 1, ⛔ here. The
consent text is also counsel's before go-live (Row 61 (b)). The member words avoid gendered Hindi verb forms.

| Where | English | Hindi |
|---|---|---|
| New button on `choose` (`kyc.documents_cta`) | Send photos of my PAN card and Aadhaar | मेरे पैन कार्ड और आधार की फ़ोटो भेजें |
| Link on the typed-in step | Send photos instead | इसके बजाय फ़ोटो भेजें |
| Link on the consent screen (the alternative) | I don't want to send photos, or I don't have a PAN card or Aadhaar card | मुझे फ़ोटो नहीं भेजनी हैं, या मेरे पास पैन कार्ड या आधार कार्ड नहीं है |
| Consent — title | Before you send photos | फ़ोटो भेजने से पहले |
| Consent — what is kept | The Trust will keep three photos: your PAN card, your Aadhaar card showing only its last four digits, and your face. | ट्रस्ट तीन फ़ोटो रखेगा: आपका पैन कार्ड, आपका आधार कार्ड जिसमें केवल आख़िरी चार अंक दिखें, और आपका चेहरा। |
| Consent — why | Staff use them to confirm who you are, so that after your death your family's claim does not wait for an identity check. | कर्मचारी इनसे आपकी पहचान की पुष्टि करते हैं, ताकि आपकी मृत्यु के बाद आपके परिवार के दावे को पहचान जाँच का इंतज़ार न करना पड़े। |
| Consent — who sees them | Only the District Admin for your district and the Pariwar Admin see them. | इन्हें केवल आपके ज़िले के ज़िला एडमिन और परिवार एडमिन देखते हैं। |
| Consent — how long | They are kept while you are a member. | जब तक आप सदस्य हैं, ये फ़ोटो रखी जाती हैं। |
| Consent — Aadhaar | The Trust never keeps your full Aadhaar number. Before a photo is sent, the app checks that only the last four digits show. | ट्रस्ट आपका पूरा आधार नंबर कभी नहीं रखता। फ़ोटो भेजने से पहले ऐप जाँचता है कि केवल आख़िरी चार अंक दिखें। |
| Consent — the alternative | You do not have to send photos. You can type your details instead and show an original ID to staff, in person or on a video call. | फ़ोटो भेजना ज़रूरी नहीं है। इसके बजाय आप अपना विवरण स्वयं दर्ज कर सकते हैं और कर्मचारियों को आमने-सामने या वीडियो कॉल पर मूल पहचान पत्र दिखा सकते हैं। |
| Consent — tick box | I agree that the Trust may keep these photos for this purpose. | मैं सहमत हूँ कि ट्रस्ट इस काम के लिए ये फ़ोटो रख सकता है। |
| Consent — button | Continue | आगे बढ़ें |
| Camera — PAN | Photograph the front of your PAN card. Lay it flat in good light, with the whole card in the frame. | अपने पैन कार्ड के सामने वाले हिस्से की फ़ोटो लें। उसे अच्छी रोशनी में समतल रखें, और पूरा कार्ड फ़्रेम में हो। |
| Camera — Aadhaar (DL4 branch (a)) | Photograph the front of your Aadhaar card. The app hides the first eight digits before anything is sent. | अपने आधार कार्ड के सामने वाले हिस्से की फ़ोटो लें। कुछ भी भेजने से पहले ऐप पहले आठ अंक छिपा देता है। |
| Camera — Aadhaar (DL4 branch (b)) | Photograph the front of your masked Aadhaar, which shows only the last four digits. Lay it flat in good light, with the whole card in the frame. | अपने मास्क्ड आधार के सामने वाले हिस्से की फ़ोटो लें, जिसमें केवल आख़िरी चार अंक दिखते हैं। उसे अच्छी रोशनी में समतल रखें, और पूरा कार्ड फ़्रेम में हो। |
| Camera — selfie | Take a photo of your face. Look at the camera, in good light, without glasses or a cap. | अपने चेहरे की फ़ोटो लें। अच्छी रोशनी में, बिना चश्मे या टोपी के, कैमरे की ओर देखें। |
| Camera — buttons | Take photo · Use this photo · Retake | फ़ोटो लें · यही फ़ोटो भेजें · फिर से लें |
| Preview (branch (a)) | Check the photo: the first eight digits of your Aadhaar number are hidden. | फ़ोटो जाँच लें: आपके आधार नंबर के पहले आठ अंक छिपे हुए हैं। |
| Camera not allowed · button | The app needs your camera to take these photos. Allow it in your phone's settings. · Open settings | ये फ़ोटो लेने के लिए ऐप को आपके कैमरे की ज़रूरत है। अपने फ़ोन की सेटिंग में इसकी अनुमति दें। · सेटिंग खोलें |
| Refused — could not read | We could not read this photo. Retake it in good light, flat, with the whole card in the frame. | हम यह फ़ोटो पढ़ नहीं सके। अच्छी रोशनी में, कार्ड को समतल रखकर और पूरा कार्ड फ़्रेम में रखकर फिर से फ़ोटो लें। |
| Refused — whole number (branch (b)) | This photo shows more than the last four digits of your Aadhaar number. Use a masked Aadhaar, which shows only the last four digits. | इस फ़ोटो में आपके आधार नंबर के आख़िरी चार अंकों से ज़्यादा दिख रहा है। मास्क्ड आधार का उपयोग करें, जिसमें केवल आख़िरी चार अंक दिखते हैं। |
| Refused — no square code | Retake it with the whole card in the frame, including the square code. | पूरा कार्ड, उसके चौकोर कोड सहित, फ़्रेम में रखकर फिर से फ़ोटो लें। |
| Refused — the check failed | Something went wrong while checking this photo. Please retake it. | इस फ़ोटो की जाँच में कुछ गड़बड़ हुई। कृपया फिर से फ़ोटो लें। |
| How to get a masked Aadhaar (branch (b)) | To get a masked Aadhaar, download it from UIDAI's myAadhaar website or the mAadhaar app and choose "masked Aadhaar". Print it, or open it on another phone or computer, and photograph that. | मास्क्ड आधार पाने के लिए, UIDAI की myAadhaar वेबसाइट या mAadhaar ऐप से उसे डाउनलोड करें और "मास्क्ड आधार" चुनें। उसका प्रिंट निकालें, या उसे किसी दूसरे फ़ोन या कंप्यूटर पर खोलें, और उसकी फ़ोटो लें। |
| Upload failed | The photo could not be sent. Check your connection and try again. | फ़ोटो नहीं भेजी जा सकी। अपना इंटरनेट कनेक्शन जाँचें और फिर से कोशिश करें। |
| Review — title | Check and send | जाँचें और भेजें |
| Review — rows | PAN card: sent · Aadhaar: sent · Your photo: sent | पैन कार्ड: भेजा गया · आधार: भेजा गया · आपकी फ़ोटो: भेजी गई |
| Review — busy | Sending… | भेजा जा रहा है… |
| Review — Submit | reuses `kyc.manual_submit` (Submit my details) | reuses `kyc.manual_submit` (मेरा विवरण जमा करें) |

Staff (English only, approved as drafted): DL12 (a), (b), (d)–(j) exactly as written above; (c) the two new reason labels —
*"The photos could not be read"* and *"The Aadhaar photo showed the whole number"*.

**DL13 — Go-live (Row 61, `identity-documents-live`).** Legs: (a) PQ1–PQ5 RULED (`-531`) and reflected (incl. the consent text's
retention sentence re-worded after Q2 A / Q3 A), and the Panel's approval of the new "how" line for "could not be read" (`-531`
Q1 (b) B — owed); (b) counsel — each answered, OR recorded un-answered by BigDev's explicit call, item by item:
the registration counsel list's question (2) (masked-copy guarantee + reg 16A(3) storage consent) and question (3) (erasing an
abandoned draft, DPDP s.8(7) — DL7 (a2) / (e)); DPDP s.6(4) (withdrawing the storage consent alone — DL11 (d)); Aadhaar Act s.8A(2)(b)
(use only for the verification — the fraud and after-death readers, DL11 (c), staff viewing the copies AFTER the check, DL8a, and
the download, PQ5); whether the on-device OCR's
reading all twelve digits in memory is itself "collect / use" under s.8A(4)(b) (OUR reading: it is not, since nothing is kept or
sent — `-482` marks its s.8A applicability the session's reading too); PQ4's legal half (whether the Trust may keep an unmasked copy
after a death report); and the DPDP right of access behind PQ5; (c) ADR-0034's KYC-document
portion signed off by two trustees; (d) the privacy policy amended (private repo) and the consent text reviewed; (e) the spike result
recorded (DL4 (c)) and the Android device pass run on the final build (camera, gate, TalkBack, ⛔ gallery copy proven with `adb shell
ls` of the DCIM / Pictures folders and `content query --uri content://media/external/images/media` before and after); (f) the admin
real-browser pass (detail with images, both forms, destroy, the death-lock banner); (g) the bucket provisioned (env-only, uniform
access, ⛔ public access, read for the API's service account only, ⛔ object versioning, soft-delete retention ZERO —
O2's answer leaves readable copies in it, so these settings are the control — a lifecycle rule ⛔ set — deletion is the app's) and its name recorded; (i) row `3-16a` (the re-send for an unclear photo, `-531` Q1 (b) B) shipped; (h) the member words promise
deletion on withdrawal or erasure ONLY once row `3-14` makes those routes reachable (Policy meaning) — until then they do not say
it. It blocks ⛔ build and ⛔ merge.

## Open items for BigDev — Task 0.2 (each with a recommendation)

| | Question | Recommended | Why / cost |
|---|---|---|---|
| **O1** | Does the typed-in route stay — and for whom? | **ANSWERED 2026-11-29: "Keep, open to all (Recommended)".** **Keep it, open to EVERYONE, as the named alternative**: `kyc.manual_cta` keeps opening it; the documents flow's consent screen links to it as *"I don't want to send photos, or I don't have a PAN card or Aadhaar card"*; the typed-in step links back with *"Send photos instead"* (DL5). Those members are checked by A (built). | `-502` item 1's own ratified words carry the route (A checks *"against what the member typed in"*; its cost: *"the typed-in route is open by default"*), BigDev's clarification in `-502` keeps A *"for a member who typed their details in"*, and E's accepted cost is *"a member without a PAN card cannot use E"* — refusing them would exclude members (the Panel's). An alternative open only to "I don't have the cards" would make a person who has them but declines storage say something untrue — against s.8A(3)(c) (the alternative is told) and DPDP s.6(1) (consent is free). `-482` item 1's *"typed-in route is replaced"* (the author's) is narrowed BY NAME in `-532`, with every site that repeats it (sources table). Cost: an impostor can pick the typed route — they then face A, the stronger check. |
| **O2** | How are the copies protected? | **ANSWERED 2026-11-29: "Plain bytes + signed URLs"** (recommended was: envelope-encrypt the bytes + API-streamed, audited, no-store reads). | Built as DL6 now states: a private bucket of its own, the provider's at-rest encryption, an audited 300 s signed link per view. Costs accepted: readable copies in the bucket, a bearer link for 300 s, a link that works until a failed delete is retried; the bucket's settings (DL13 (g)) carry the control. ADR-0034's KYC portion states it (Task 0.6). |
| **O3** | Which camera? | **ANSWERED 2026-11-29: "In-app expo-camera (Recommended)".** **In-app `expo-camera`** (DL3). | Only an in-app camera can promise "⛔ copy in the gallery". Cost: a new native dependency and a rebuild of the dev client. |
| **O4** | Block screenshots on the capture and preview screens? | **ANSWERED 2026-11-29: "Yes, those screens only (Recommended)".** **Yes** — `expo-screen-capture` (`usePreventScreenCapture`) on those screens only. | A screenshot lands in the gallery. Cost: one more native dependency; a person cannot keep their own screenshot (they hold the originals anyway). |
| **O5** | ⇒ **moved to the Panel as PQ5** (what the member's data download says about their copies is what the Trust DISCLOSES to a person about themselves — `-504` §0, `-508` §0 / Q3). | Built meanwhile: **the list only** — kind, the date taken, held / destroyed and the reason; ⛔ image (the export carries ⛔ file bytes today, F20). | Asked in the Task 0.5 note with an honest cost on each option: the list only (the person cannot download their own copies — they hold the originals); the images too (a ZIP on a phone or a computer then holds ID copies, which I2 avoids); nothing (under-serves the person's right of access — counsel's half, Row 61 (b)). ⛔ BigDev's to answer. |
| **O6** | The words (DL12). | **ANSWERED 2026-11-29: approved — Hindi with one change, English and staff as drafted (DL12a).** **Approve as drafted** (member words after you read the Hindi), incl. keeping `trustee_verified`'s console label for a confirmed E member (DL12 (g)). | — |
| **O7** | **ANSWERED 2026-11-29: "Switch O7 to 30 days (Recommended)"** (after a first "Keep until Panel rules" — the sent note says 30 days). PQ2's built-meanwhile: delete the copies of someone who never finishes joining after 30 days — and an unsubmitted draft after 30 days in any state (DL7 (a2))? | **Yes** (DL7 (a2), (e)) — the narrow side, and the Panel's own figure for drafts. | Cost: someone who returns on day 31 and finishes is checked by A; an abandoned draft of someone who joined another way outlives the joining by up to 30 days. Deleting is irreversible — but nothing is in production. |
| **O8** | Which held copies may staff view and destroy (DL8a)? | **ANSWERED 2026-11-29: "Any held copy (Recommended)".** **Any held copy of a submitted set, in any state except `anonymized`, in the staff member's scope; the destroy act refused under a standing death report.** The 3.13 record is written only when the member is awaiting a check. | 3.13's "awaiting a check" rule (F9) refuses `pending-fee` people, every confirmed member and terminated members — "destroyed at once" would reach only a narrow window, and the copies Q4 B keeps for years could never be viewed again. Cost: a new access rule beside 3.13's (one pure function, its own legs); staff can view a confirmed member's copies (each view one awaited audit line) — a widening of `-504` item 1 for the copies (amended by name in `-532`) and a use after the check that counsel is asked about (s.8A(2)(b), Row 61 (b)); a District Admin cannot reach a `pending-fee` person who has no posting yet (the scope check fails closed — only the Pariwar Admin can); an UNSUBMITTED draft (even an Aadhaar copy a faulty gate let through) is out of staff reach until the sweep removes it after 30 days. |

## Acceptance Criteria

1. **The spike decides the Aadhaar gate before any capture code.** Task 1 runs on synthetic stills only and records: the OCR and
   drawing libraries chosen and whether each supports the New Architecture on SDK 55; the measured numbers for criteria (i) and (ii)
   of DL4 (b); the branch; the release APK size change. BigDev confirms the branch (Task 1.6) before Task 4 starts. If criterion (i)
   fails even for branch (b), work stops and BigDev is told; no capture code is written.

2. **Consent first.** The documents flow opens on a consent screen whose box starts unticked; Continue is disabled until it is ticked.
   Continue records an `identity_document_storage` consent through `recordConsent` via `POST
   /api/v1/member/kyc/documents/consent`, with `consentPayload.copyVersion = IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION` (idempotent:
   an open consent of the same version is reused). Every upload is refused 409 `kyc_documents.consent_required` without an open
   consent of the current version (a leg holds only an OLDER version and is refused). The screen names what is kept, for how long
   (only what DL5 (1) allows), who sees it, that a full Aadhaar number is never kept, and the alternative (O1) as a button that opens
   the typed-in step for anyone.

3. **Capture, in the app, with no gallery copy.** PAN and Aadhaar use the back camera, the selfie the front camera, all through the
   in-app camera (DL3, as answered at O3). No code path in the flow reads from or writes to the photo library, the media store or the
   file picker. Each capture is moved from `Paths.cache/Camera/` into `Paths.cache/identity-documents/` and is deleted after a
   successful upload, on retake and when the flow is left; a start-up sweep from the root `app/_layout.tsx` empties both folders
   (unit-proved with a NEW `expo-file-system` fake that extends the memorial mocks with `Paths.cache`, `Directory` and listing a
   folder — F28; device-proved at Row 61 (e)). The selfie is taken with `mirror={false}`. A denied camera permission shows a line and
   an "Open settings" button. Screenshots are blocked on the capture and preview screens (if O4 is yes). The `expo-camera` plugin is
   configured with the microphone off and `android.permission.RECORD_AUDIO` blocked (DL3); the app-config fixture shows both.

4. **The Aadhaar gate is fail-closed (DL4).** A still is accepted only on positive evidence that the first eight digits are hidden
   (the masked pattern, or — branch (a) only — the app's own blanking); every QR / barcode region and every 12- or 16-digit run is
   blanked before upload; whenever anything was blanked, in either branch, a second OCR pass over the blanked image must find no
   12-digit run; an Aadhaar still with no QR detected is refused; an OCR or detection error refuses with its own reason. The person
   sees exactly the image that will be uploaded and presses "Use this photo" to send it. Unit legs run the gate with INJECTED fake
   `ocr` / `detectBarcodes` / `blank` ports over fixtures of recognised text blocks and barcode boxes (not images): masked pattern →
   pass; full number only → refuse (branch (b)) / blank-then-verify (branch (a)); full number left after blanking → refuse (the fake
   `ocr` returns a different fixture on its second call, and the leg asserts it was called exactly twice); no text → refuse; OCR
   throws → refuse with the error reason; a 16-digit VID → blanked; a QR box → passed to `blank` (a spy asserts the box); no QR on an
   Aadhaar → refuse. Each is red on its mutant: the pass made unconditional; the second pass skipped; the QR box dropped before
   `blank`; the no-QR refusal removed; an OCR error caught and turned into "no text". `boxesToPixels` has its own legs for rotation
   0 / 90 / 180 / 270, mirroring, scaling and padding, each red on its mutant. The barcode payload appears in no return value, log or
   state the gate keeps (a leg feeds a payload holding twelve digits and asserts it is nowhere in the result).

5. **No identifier text leaves the phone or is stored.** The upload request carries only the image (its one form field) and `kind`
   (in the query string, AC 6 (a)); the OCR result and any barcode payload are not in any request, log line, analytics event or
   persisted state (a test on the app-level client mock asserts the `FormData`'s fields equal `['file']` and the path's query carries
   only `kind` — F28). The server never runs OCR or barcode detection. No column named for, or holding, a PAN number or Aadhaar digits
   is added.

6. **The member routes.** All under `requireMemberSession`, behind the same fallback seam as the manual route (`isManualFallbackEnabled`
   — 409 `kyc.manual_fallback_disabled` when off), all refusing unless the member is `pending-kyc` and has no DigiLocker profile (the
   manual route's codes reused):
   (a) `POST /api/v1/member/kyc/documents?kind=pan_card|aadhaar_masked|selfie` — multipart, one file, Idempotency-Key required;
   magic-byte JPEG only (415 `kyc_documents.unsupported_type`), ≤ 10 MiB after stripping (413 `kyc_documents.too_large`), empty →
   400; an unknown `kind` → 400 before the body is read; metadata stripped (DL1's shared stripper), `put` as is with the
   object's own `Cache-Control: private, no-store` (DL6, as answered at O2), then in ONE transaction under the member's intake lock (I9): the earlier held copy of the
   same kind in the open draft marked `replaced_before_submit` and the new row inserted; the new object is deleted ONLY when the
   transaction certainly did not commit (`!committed && !outcomeUnknown` — F16; a leg makes the COMMIT's outcome unknown and asserts
   the object is kept); a replaced object is deleted after commit (sweep backup). Idempotency through
   `idempotency.createKeyedStore` (F16). 201 `{ document_id, kind }`; a replay returns the first response.
   (b) `GET /api/v1/member/kyc/documents` → `{ held: ('pan_card'|'aadhaar_masked'|'selfie')[], consent_current: boolean }` — no ids
   beyond the kinds, no bytes, no URL.
   (c) `POST /api/v1/member/kyc/documents/submit` `{ name, dob }` (the manual route's field schemas) — under the member's intake lock (I9),
   with an UNBOUNDED state re-read: requires exactly one held copy of each kind in the open draft (409 `kyc_documents.incomplete`, with
   the missing kinds); upserts the KYC profile (`documents_uploaded`, `source: 'manual'`, `trusteeVerified: false`, photo NULL); marks the
   draft set submitted; appends `member.kyc_manual_fallback` (`pending-kyc → pending-fee`, `reason: 'documents_uploaded'` — the
   payload's existing free-text `reason`, not a new event type); audit `member_kyc.documents_submitted`; returns `KycStatusResponse`
   (state `manual_pending`). Two concurrent submits produce exactly one event (a live-DB race leg, red with the lock removed).
   After submit, uploads are refused 409 `kyc.not_pending` (the person is `pending-fee`).

7. **The store.** Migration `0222` (the two `ADD VALUE`s) and `0223` (everything else) hand-authored — and no SQL in either names
   `documents_uploaded` or `identity_document_storage` as a literal (Trap 2; a migration-text leg asserts it):
   `member_identity_document_sets` (set id, pariwar, member
   FK, `submitted_at` nullable, at most ONE open (unsubmitted) set and at most one submitted set per member — partial unique indexes)
   and `member_identity_documents` (document id, pariwar, member FK, set FK, `kind` CHECK, `storage_object_key_ciphertext` Tier-1
   nullable, `byte_size`, `captured_at` = `clock_timestamp()`, `destroyed_at`, `destroyed_reason` CHECK (DL2 (g)),
   `destroyed_by_actor_id`, `object_deleted_at`; one HELD copy per (set, kind) — partial unique); RLS enabled + forced with tenant
   select / insert / update policies; GRANT SELECT, INSERT and column UPDATE on the destruction columns (`destroyed_at`,
   `destroyed_reason`, `destroyed_by_actor_id`), `object_deleted_at` and the key column only (and `submitted_at` on the sets table);
   an append-only guard function that FREEZES every column EXCEPT those (it lists the frozen ones, as `0218`'s does — Trap 4) and
   refuses DELETE (except FK cascade depth > 1) and TRUNCATE; a coherence CHECK (destroyed ⇔ reason; object deleted ⇒ destroyed and
   key NULL); one-way columns (a trigger: once set, `destroyed_at`, `destroyed_reason`, `destroyed_by_actor_id`, `object_deleted_at`
   and `submitted_at` never change or clear, and a NULLed key is never set again). Live-DB legs: every guard refuses, each with a
   passing control beside it.

8. **3.13's record gains E.** `uploaded_documents` and the two reasons in the TS tuples, the contracts mirror, the DB CHECKs (the
   evidence-kind CHECK and the coherence CHECK dropped and added by their exact names, every arm as DL2 (d)), and
   `identityValidationShapeProblem` / `IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT`. A live-DB leg per coherence arm (allowed and
   refused). The A route refuses `uploaded_documents` and both new reasons with 400 `identity_validation.invalid_shape`, and the writer
   refuses `aadhaar_number_visible` without `route: 'destroy'`, `uploaded_documents` on `'uploaded_documents'` for a member without a
   submitted set holding every kind, and `'destroy'` without the Aadhaar copy this transaction just marked (DL2 (h)) — API and
   live-DB legs, each red on its mutant, incl. a destroy whose PAN copy is already gone that still writes its record. The five pins in F6 are flipped to assert the NEW values present
   (expected edits, AC 15).

9. **The staff review (DL9).** The detail carries `documents` and `documents_reviewable` exactly as DL9 (a) — including a CONFIRMED
   member's and a `pending-fee` person's held copies (DL8a, as answered at O8; the `pending-fee` legs use a Pariwar Admin); legs:
   `documents_reviewable` is false once the Aadhaar copy is destroyed and once the set is swept, and under a
   standing death report `documents` lists the AADHAAR copy only (`-531` Q4 A); the image route behaves as DL9 (b) — 404 for a
   destroyed copy, a draft copy, another member's copy, another Pariwar's copy; the generic 409 `identity_validation.not_eligible`
   for the PAN and selfie copies under a death report with the audit reason `death_reported` (read without the lock), and 200 for
   the AADHAAR copy under a death report (`-531` Q4 A); 200 for a confirmed member's held copy; the
   audit row is persisted before the link is returned (a leg makes the audit write fail and asserts no link is minted — the fake
   port's `signedReadUrl` is never called — and a 503); the response is `{ url, expires_at }` with a 300 s TTL (a leg pins the TTL
   passed to `signedReadUrl`) and `Cache-Control: no-store`; the upload `put`s the object with `Cache-Control: private, no-store`
   (a leg on the fake port's recorded metadata). The E form posts to `POST …/identity-check/documents-review` (Idempotency-Key;
   replay; refused when not `documents_reviewable`; the `identity_check_recorded` / `_rejected` audit line after COMMIT). The admin
   page renders the three images from their links with `referrerPolicy="no-referrer"`; the link query runs once per image per mount
   (no refetch on focus or reconnect, no retry — a leg), and after `expires_at` only a "Show again" press asks for a new link (a leg:
   no request without the press). The A form's
   evidence / reason options are EXACTLY 3.13's (a test pins both lists); the E form offers exactly the THREE staff-choosable upload
   reasons. The history line renders an E record with its own template, and a test requires a label for every evidence kind, document
   kind and reason (never "—"). A verifier and a helpline operator are refused the detail, the image route and the documents-review
   route (403) and still reach the queue and the reveal (per-route chain tests). The queue carries `route`, `'documents'` only while
   copies are held.

10. **The destroy act (DL8, DL8a).** Refused 403 out of scope (the route chain, as 3.13's routes); ALLOWED under a standing death report
    (`-531` Q4 A — a leg: destroyed, `record_written: false`, no marker, every other copy still held) and refused 409 when DL8a refuses (`anonymized`, no held Aadhaar copy in the submitted set); the `pending-fee` leg uses a Pariwar Admin (a
    District Admin fails closed when the person has no posting yet); on success the Aadhaar row is destroyed, the object is deleted after commit and
    `object_deleted_at` set; a storage failure leaves `object_deleted: false` and the sweep deletes it on its next run (a jobs leg).
    For a member awaiting a check: 3.13's record is `not_confirmed` / `aadhaar_number_visible` with the note, the marker event is
    appended, `record_written: true`, and the 3.13a notice then returns `aadhaar_number_visible`. For a `pending-fee` person, a
    confirmed member and a terminated member (three legs): the copy is destroyed, `record_written: false`, no record, no marker, the
    notice unchanged. Idempotent on the key.

11. **Retention (DL7).** Live-DB legs: withdrawal marks every held copy `member_withdrew` in its transaction (the leg SEEDS
    `lock_in_expired` to reach `active` — F18); `anonymizeMember` marks them `erased` and returns their keys, and both callers delete
    the objects after commit (the leg seeds a `terminated` overlay with held copies — F17); under a standing death report a withdrawal
    and an erasure are already refused (unchanged) AND the sweep's marks are refused for that member (a leg seeds a claim and proves
    the copy stays held); the sweep marks `signup_not_finished` on a submitted set 31 days old of a `pending-fee` person and leaves a
    29-day-old one; it marks `draft_abandoned` on an UNSUBMITTED set 31 days old of a member in `lock-in` (who joined another way) and
    leaves a 29-day-old one, and marks a 31-day-old unsubmitted set of a person still in `pending-kyc`; it never marks a SUBMITTED
    set of a member in `lock-in` or later; a person who reaches `lock-in` (or uploads a fresh copy) between the sweep's selection and
    its mark keeps their copies (a leg changes the state after selection); a destroyed row whose object delete keeps
    failing does not stop the next row (two-row leg); every sweep query names `pariwar_id`. Termination changes nothing (PQ3 built
    meanwhile — a leg).

12. **The member is told (DL10).** The notice contract and the app maps carry the two new reasons; both reason keys resolve in `hi` and
    `en` through a real `t()`; the card shows `identity_check.notice.how` for both, through `IDENTITY_CHECK_HOW_KEY_BY_REASON`. The
    words are approved (`-531` Q1 (a)); the "how" line for "could not be read" changes with row `3-16a`.

13. **Fences.** (a) The erasure fence still allows `anonymizeMember(` only in its two callers. (b) A new source fence (in the
    `apps/api` unit suite beside `erasure-and-death-report-fence.test.ts`, [[project_source_fence_lives_in_api_unit_suite]]) allows
    writes of the destruction columns only in the domain module `kyc/identity-documents.ts`, and that module's mark functions are
    called only from: the upload handler (replace), the withdrawal handler, `member/anonymize.ts` (`anonymizeMember`), the destroy
    act's domain function and the sweep; and `recordIdentityDocumentObjectDeleted` (`object_deleted_at`, the key NULLed) only from the
    upload handler, the destroy handler, the two erasure callers and the sweep. (c) The storage port is REACHED only through its deps field (`identityDocumentStorage`) —
    the fence keys on references to that field, not on imports (the erasure callers reach ports through `deps`), scanning
    `apps/api/src`, `apps/jobs/src` and `packages/domain/src` as `apps/api/tests/unit/family-account-reach-fence.test.ts` does; allowed:
    the kyc-documents module, the identity-checks module, the two erasure callers and the sweep, plus the wiring files (`deps.ts`,
    `context.ts`, `apps/jobs/src/boot.ts`, `apps/api/tests/integration/_setup.ts`, the adapters' own index). (d) No file of the flow —
    `apps/mobile/components/identity-documents/**`, `app/(signup)/kyc.tsx` and every `lib/` helper the flow imports — IMPORTS
    `expo-image-picker`, `expo-document-picker` or `expo-media-library` (an import fence, so an alias cannot evade it; today's
    `launchCameraAsync` in `lib/use-death-certificate-upload.ts` and the pickers in other screens are outside its scope and stay green);
    a mobile source-pin test (the `announcement-channels-source-pins.test.ts` precedent) asserting at least ONE file is scanned. Each
    fence is run over the tree at the pin and is green on day one (footgun #70 (a)) — (d) is vacuous until the folder exists, so its
    file-count assertion is checked at the END of Task 4 — and red on a planted violation.

14. **Export (RULED `-531` Q5 A).** `profile.json`'s `ProfileSection` gains a TOP-LEVEL `identityDocuments: { kind, capturedAt,
    status: 'held'|'destroyed', destroyedReason }[]` (camelCase like its siblings `identityChecks` / `photoPresent`; not under `kyc`,
    which is null until submit; contract `contracts/src/data-export/data-export.ts` + `SECTION_SCHEMAS['profile.json']` in
    `apps/jobs/src/data-export.ts`, [[project_data_export_sections_strict_parsed]]) — no bytes, no keys; a jobs leg with a draft copy
    and a destroyed one. Re-shaped after PQ5 is ruled (Row 61 (a)).

15. **Regressions.** Every existing test stays green unchanged EXCEPT these named edits: the five F6 pins flipped to the new values
    (the notice test's unknown-reason leg moves to another unknown value); the `kyc.test.ts` "exactly the three values" count → four;
    the strength mirrors (F4: `KycVerificationStrength`, `KycProfileSummaryResponse`, `MemberSearchResultItem`), the two
    `MEMBERSHIP_CHECK_KYC_ROUTES` tuples (F8) and `ConsentTypeSchema` (F21) gaining their value, with any test that enumerates them; the
    app-config fixture gaining the camera (and screen-capture) plugin and the blocked `RECORD_AUDIO`; the erasure fence's expected list
    if a new caller signature is needed (never a new caller). `kyc-manual-render.test.ts` is NOT edited (DL5 keeps `kyc.manual_cta` on
    the typed-in step). The DigiLocker path, `POST /member/kyc/manual`, 3.13's A form and 3.13a's four reasons behave exactly as at
    `f6011d6b` (I10).

16. **Accessibility (mobile).** Each step's heading is `accessibilityRole="header"` and spoken on arrival once; the gate's refusal is
    an `accessibilityRole="alert"` line sent once per time it is set; the camera's shutter, Use and Retake are labelled buttons ≥ 48 dp;
    a long Hindi label never clips (`noTextWrap` + own `Text`); the review screen's Submit announces its busy state. Unit legs with a
    real `LocaleProvider` in both languages, on a tamagui mock that FORWARDS `accessibilityRole`, `role`, `height`, `minHeight` and
    `noTextWrap` (the signup harness's mock forwards none of them — F37; a leg on it would prove nothing); "never clips" is the device
    pass's, with TalkBack (Row 61 (e)).

17. **Gates.** `pnpm typecheck`, `lint`, the domain / api / jobs / contracts / mobile / admin unit suites, the live-DB suites on the
    story's OWN container (`twt_dev`), i18n parity, microcopy (every new file covered by `code_globs` — the folder glob, or by name
    outside it, F29), the friction-budget gate (a NEW `friction-budget.md` row for 3.16's consent screen and three photos, or a
    `**Story 3.16 disposition (…)**` block — touching files does not pass it, F36) and `ci:local` 41 / 41 on the final tree.

18. **Staff labels never fall back silently.** 6.39's `kycRoute` map gains `documents_unchecked` (DL12 (g)), and an admin test
    iterates the contracts `MEMBERSHIP_CHECK_KYC_ROUTES` and requires a non-empty label for every route (red with the new label
    removed). `MemberStatusPanel.tsx` shows the strength through a label map over every `KycVerificationStrength` value (DL12 (i)),
    with the same iterate-every-value test.

19. **The entry points (DL5, as answered at O1).** `kyc.manual_cta` and `offerManualFallback()` still open the typed-in step
    (`kyc-manual-render.test.ts` green unchanged); a new `kyc.documents_cta` on `choose` opens the documents flow through an explicit
    `'documents'` branch (a leg: pressing it shows the consent screen, not `choose` — F27's fall-through); the consent screen's
    alternative button opens the typed-in step, and the typed-in step's *"Send photos instead"* opens the consent screen.

## Tasks / Subtasks

- [x] **Task 0 — Governance first** ([[feedback_governance_commits_precede_implementation]]; nothing below Task 1 before 0.3–0.6 are committed)
  - [x] 0.1 `git fetch origin`; re-read every number in the NUMBERS block across every ref and worktree; re-read `-502`, `-503`,
        `-516` and this file's Found facts F5–F13 at the new tip (a 3.13-area change since `f6011d6b` invalidates a DL — stop and say so).
  - [x] 0.2 Put O1–O4 and O6–O8 to BigDev (question dialogs, recommendations first; O5 is the Panel's — PQ5). Show BigDev the Hindi
        drafts of the member words (DL12) BEFORE asking O6. Record the answers verbatim in the Debug Log. Then amend every site that
        states a proposed answer (DLs, ACs, Policy meaning, the Panel note) to the answers — grep each O's OLD wording across the whole
        file (footgun #71 (a)).
  - [x] 0.3 Write decision `-532` (AUTHOR-COMMIT) from BigDev's answers: DL1–DL13 as answered; EVERY new value by name with its
        authority (DL2 — `-502` item 2 / `-503` item 3 for the strength and the evidence kind; the §0 split for the reasons' values,
        the consent type and the destruction reasons; `-210` cl.2 for none, and `-532` says why — every value reaches a member); the epic's
        *"(enum mint delegated, `-210` cl.2)"* for the strength corrected BY NAME (it fails `-210`'s condition (b)); `-482` item 1
        narrowed BY NAME (O1); `-503` item 3's *"minted by 3-16 — `-210` cl.2"* for the evidence kind corrected BY NAME; `-504`
        item 1 (the identity shown only while a check is awaited) amended BY NAME for the uploaded copies if O8 is answered as
        recommended; a dated annotation on each site that repeats "replaced" — PRD FR-2, `epics.md` Story 3.16, the
        sprint-status `3-16` comment, 3.13's F12; the epic's *"short-lived signed reads"* met as written (O2 answered "Plain bytes + signed URLs"), its costs stated (DL6);
        "Supersedes no ratified text"; the Policy-meaning note. Commit it ALONE before any record it governs
        ([[project_decision_log_writes_user_inserted]] — anchor the insert on `^### Decision`; if the write is refused, ask once). Then
        a dated line on the `epics.md` Story 3.16 block (it still says *"retention and deletion as the Panel rules"*): ruled by `-502`
        item 3, built by `-532`, open PQ2–PQ5.
  - [x] 0.4 Append roster Row 61 `identity-documents-live` (DL13's legs a–h, decision-authored `-532`), the next free row at that moment.
  - [x] 0.5 Write ONE Panel routing note from the TEMPLATE (`trustee-panel-routing-note-YYYY-MM-DD-3-16-uploaded-identity-documents.md`):
        PQ1 ((a) the two reason lines — Hindi and English shown; (b) for an UNREADABLE photo, a meeting only or a retake too; (c)
        whether a person whose Aadhaar photo is destroyed outside an awaited check is told — told nothing / a card / an SMS); PQ2 (a
        person who never finishes joining, and a draft abandoned for another route — options incl. 30 days, "until they finish or ask",
        "at once when they leave the signup"); PQ3 (terminated — kept as for a member / deleted at the ending / kept for a fixed time; not "when the ending is final": an appeal has no time limit (Niyamavali §8.8, `member/moderation/appeal.ts`), so that moment never comes;
        and whether a lapse is "leaving"); PQ4 (an unmasked Aadhaar after a death report — destroy at once (the law, as the note put it)
        / keep (`-502` item 3, `-423`) — with counsel's half named); PQ5 (the data download — the list only / the images too /
        nothing). Each with an honest cost on every option, our reading, and what is built meanwhile. Told lines ONLY for what is built
        and why (never a choice — [[feedback_told_line_must_not_carry_panel_choice]]): the copies are encrypted; verifiers and helpline
        operators never see them; a replaced photo is deleted at once; neither the fraud process nor the after-death check can see the
        copies yet (DL11 (c) — B was put to you with both); a member who withdraws or whose data is erased has their copies deleted —
        but no member can withdraw until row `3-14` ships, and erasure is reachable today only after a termination, so the member is
        not told it yet; the two existing mismatch lines will also be read by a
        member checked under E (the 3.13a note's E1 said the same how-line fits them). Commit it; do not send it — BigDev sends
        ([[feedback_shown_to_panel_means_sent]]).
  - [x] 0.6 Author ADR-0034's KYC-document portion as an AMENDMENT section (status `drafted`; no edit of the ratified bank-statement
        text): the port, O2's answer (the provider's at-rest encryption, readable copies, 300 s signed links) and its costs, the reads, Q4 B's retention, DL7's mechanics, the bucket's settings; check the live GCS project
        state before writing any provider claim ([[feedback_verify_before_committing_governance_claims]]) — no bucket exists today; say so.
  - [x] 0.7 Sprint-status: row `ready-for-dev → in-progress` with a dated comment line.

- [x] **Task 1 — The masking spike (DL4)** (AC 1)
  - [x] 1.1 Build a synthetic still set OUTSIDE the repo (TEST IMAGES rule). Never a real document or face.
  - [x] 1.2 Add candidate OCR + barcode + drawing libraries on a throwaway branch of the worktree; prebuild; confirm each loads on the
        New Architecture (SDK 55, RN 0.83.6) on the Pixel_9 AVD ([[project_mobile_android_emulator_setup]]).
  - [x] 1.3 Implement the gate as DL4's shape — the pure orchestrator over injected `ocr` / `detectBarcodes` / `blank` ports and
        `boxesToPixels` — and the blanker (Skia offscreen is the realistic route, F32); run the set; measure (i) and (ii), and how often a
        good Aadhaar still is refused for "no QR detected".
  - [x] 1.4 Measure the release APK size change (≈ 20 MB per ABI expected if the five-script ML Kit package is chosen).
  - [x] 1.5 Record everything in the Debug Log and a dated line on Row 61 (e).
  - [x] 1.6 Ask BigDev to confirm the branch (or STOP per DL4 (b)). Keep the decision function and its fixtures; drop the throwaway libraries
        not chosen.

- [x] **Task 2 — Schema and values** (AC 7, 8)
  - [x] 2.1 `0222` — the two pgEnum `ADD VALUE`s only (DL2 (a), (f)); `0223` — the two tables, guards, RLS, grants, and the rebuilt
        `member_identity_validations` CHECKs (DROP / ADD by their exact names, every arm of DL2 (d); copy 0218's statement order; never
        `db:generate`; journal entries by hand). Neither file names `documents_uploaded` or `identity_document_storage` as a literal
        (Trap 2, F35).
  - [x] 2.2 Drizzle schemas; the new field class `member_identity_document` (one constant — F23); TS tuples and contracts mirrors —
        the strength in `KycVerificationStrength`, `KycProfileSummaryResponse` and `MemberSearchResultItem` (F4), `documents_unchecked`
        in BOTH `MEMBERSHIP_CHECK_KYC_ROUTES` tuples (F8), `identity_document_storage` in `ConsentTypeSchema` (F21); N1a
        `documents_uploaded: true`; `membershipCheckKycRoute` arm `documents_unchecked`; `identityValidationShapeProblem` /
        `IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT`; the writer's `route` input and its two refusals (DL2 (h)); the port's `signedReadUrl` (300 s) and the
        object's `Cache-Control: private, no-store` metadata (DL6).
  - [x] 2.3 Flip the five F6 pins; live-DB legs for every CHECK / guard / grant / one-way trigger with controls; the lockstep tests;
        the migration-text leg (Trap 2).

- [x] **Task 3 — The store and the member routes** (AC 2, 5, 6)
  - [x] 3.1 The port in contracts + three adapters + their unit tests; wiring in `deps.ts`, `context.ts`, `apps/jobs/src/boot.ts`;
        the in-memory fake in `apps/api/tests/integration/_setup.ts`.
  - [x] 3.2 Extract the metadata stripper (DL1); memorial's tests unchanged and green.
  - [x] 3.3 Domain `kyc/identity-documents.ts`: open-or-create the draft set, insert + replace, read held kinds, submit, the mark
        functions (each taking the intake key first and re-checking the death lock at execution — I7, I9; the erasure mark relies on
        its callers' `acquireErasureLocks`, said in its doc-block — DL7 (c)), DL8a's `identityDocumentAccessIneligibility`, the sweep
        selection ((a2) and (e)); the consent version constant and its open-consent read (DL5 (1)).
  - [x] 3.4 The `kyc-documents` module: consent, upload (`kind` in the query string; the `!committed && !outcomeUnknown`
        compensation; `idempotency.createKeyedStore`), status, submit; audit types added to `AuthAuditEventType`; the API-client
        functions (`callMultipart` for the upload, the Idempotency-Key through `extraHeaders` — F28).
  - [x] 3.5 Live-DB and API legs for AC 2, 5, 6 (incl. the submit race, red with the lock removed).

- [x] **Task 4 — The mobile flow** (AC 2, 3, 4, 16) — after Task 1.6
  - [x] 4.1 Dependencies per Tasks 1.6 / O3 / O4 via `npx expo install`; the `expo-camera` plugin configured as DL3 (microphone off,
        `RECORD_AUDIO` blocked, the iOS-only usage text); update the app-config fixture; rebuild the dev client.
  - [x] 4.2 `components/identity-documents/`: consent (its version constant), capture (+ permission + settings; selfie `mirror={false}`),
        Aadhaar gate (the spike's gate + the chosen branch), preview (RN `Image`), name + date (reuse the manual fields and
        `lib/kyc-manual-name.ts`), review + submit, resume; the cache lifecycle helper (move out of `Paths.cache/Camera/`) + the start-up
        sweep wired in the root `app/_layout.tsx` (DL3).
  - [x] 4.3 `kyc.tsx`: the `'documents'` step with an explicit branch; the new `kyc.documents_cta` on `choose`; `kyc.manual_cta` and
        `offerManualFallback()` UNCHANGED (they keep opening the typed-in step — DL5); the two cross-links; the heading gains
        `accessibilityRole="header"`.
  - [x] 4.4 Member words (en + hi) as approved (never reusing `kyc.manual_photo`; never editing the existing `kyc.*` lines); microcopy
        `code_globs` — the folder glob, and by name for any file outside it; parity; copy-resolution test; the friction-budget row or
        disposition block for 3.16 (F36).
  - [x] 4.5 Unit tests: the gate's legs and mutants (AC 4, injected fakes) and `boxesToPixels`' legs; the flow's render legs (consent
        unticked, each step, refusal lines once, resume, cache deletion on the NEW file-system fake, the upload's form fields and query —
        AC 5), the entry-point legs (AC 19), the a11y legs on a forwarding mock (AC 16); the fence (d) file-count check (AC 13).

- [x] **Task 5 — The staff review and the destroy act** (AC 9, 10)
  - [x] 5.1 Detail `documents` + `documents_reviewable` (DL8a / DL9 (a)); the image route (DL8a; death report read without the lock,
        the generic 409; awaited audit first, then a 300 s signed link; no-store); the documents-review route (DL9 (d)); the destroy route (DL8; `record_written`);
        audit types.
  - [x] 5.2 3.13's writer accepts the E record through its `route` input (DL2 (h)); the documents-review and destroy acts call it
        inside their own transaction (not a second writer); the A route's two refusals.
  - [x] 5.3 Admin: the image component (`<img src={url} referrerPolicy="no-referrer">`; the audited-read query settings; "Show again" after expiry), the E form (three reasons), the destroy
        control with its note lead and its two confirm lines, the copies-gone line, the "not awaiting" view's images + destroy, the
        split option maps (A form pinned to 3.13's lists), the history line's union label map + E template, the queue's route cell,
        `MemberStatusPanel.tsx`'s strength label map; staff words as approved (`i18n-en.ts` header updated with the approval date and
        `-532`).
  - [x] 5.4 6.39's console label for `documents_unchecked` (one staff line) in `claim-verification/i18n-en.ts` `kycRoute`; the
        iterate-every-route label test (AC 18).
  - [x] 5.5 API + admin tests incl. the per-route chain tests for verifier / helpline operator (403 on detail, image and
        documents-review; 200 on queue and reveal).

- [x] **Task 6 — Retention and the sweep** (AC 11, 14)
  - [x] 6.1 Withdrawal marks; `anonymizeMember` marks + returns keys; both callers delete after commit (legs seed `lock_in_expired`
        and a `terminated` overlay — AC 11).
  - [x] 6.2 `apps/jobs/src/identity-document-sweep.ts` + its schedule and its OWN pool (Trap 5); time-based backoff; per-row isolation;
        explicit `pariwar_id`; marks (a2) `draft_abandoned` and (e) `signup_not_finished`.
  - [x] 6.3 The export's top-level `identityDocuments` list (contract + `SECTION_SCHEMAS` — AC 14).
  - [x] 6.4 Live-DB + jobs legs (AC 11, 14).

- [x] **Task 7 — Member notice (DL10)** (AC 12): contract enum, the app's two maps, the two reason keys (en + hi), tests.

- [x] **Task 8 — Fences, gates and records** (AC 13, 15, 17, 18)
  - [x] 8.1 The four fences of AC 13 (with their allow-lists exactly as written there), each green at the pin and red on a planted
        violation.
  - [x] 8.2 All gates of AC 17 on the story's own container; `ci:local` 41 / 41 ([[project_live_db_test_gotchas]],
        [[project_known_livedb_test_failures]] — re-run the whole job on any domain red).
  - [x] 8.3 Roster Row 57: dated lines — (a) "E BUILT on the story branch (not landed)", (e) "the strength classified in N1a". No leg
        is marked MET by this story (Row 57's legs are the Panel's / BigDev's).
  - [x] 8.4 `deferred-work.md`: dated lines on the four items named in the sources table and on `3.13-R1-N5` (the destroy note's lead);
        NEW items for DL11 (a) (trigger PQ1 (b)), (c) (BOTH readers — the fraud register and 6.39's console), (d), (e).
  - [x] 8.5 Device pass on the Android emulator (run it, don't ask — [[feedback_run_emulator_pass_without_asking]]): the whole flow in
        Hindi and English, the gate on synthetic stills fed through the AVD camera, the rotation of all three uploaded photos (DL1),
        TalkBack, the no-gallery-copy proof of DL13 (e) (incl. `Paths.cache/Camera/` empty after the flow and after a kill + restart);
        on the capture and preview screens `adb screencap` comes out BLACK under the screenshot block (expected — use `uiautomator
        dump` there); record per screen and state the emulator's limits. The admin browser pass ([[project_admin_browser_pass_launcher]]). Both recorded as
        dated lines on Row 61 (e), (f).
  - [x] 8.6 Story status → `review`; sprint-status row + ledger line.

## Dev Notes

### Traps

1. **The fallback switch is inverted** (F2): `kyc_manual_fallback` ENABLED hides the manual route. The documents flow uses the SAME seam
   — ⛔ a second flag.
2. **`ALTER TYPE … ADD VALUE` and ANY use of the value cannot share a migration RUN — and a second file does not help.** drizzle's
   migrator applies every pending file in ONE transaction (F35), so on every fresh database `0222` and `0223` run together. ⇒ ⛔ SQL
   anywhere in the run may name `documents_uploaded` or `identity_document_storage` as a literal (⛔ CHECK, partial index, DEFAULT,
   seed, view on `member_kyc_profiles.verification_strength` or `consent_type`) — exactly the `0214` / `0150` precedents; the split
   into two files is convention only. TEXT-column CHECKs (`member_identity_validations`, the new tables) are safe. ⚠ Also: the CHECK
   rebuild on `member_identity_validations` must DROP and ADD the constraints by their exact names (F5), ⛔ regenerate.
3. **The admin option lists are derived from i18n keys** (F12). Adding the new evidence kind or reasons to `form.evidenceKinds` /
   `reasons` silently adds them to the A form. Split the maps; pin both lists. The HISTORY line needs the opposite — ONE union label
   map over every value, or it prints "—".
4. **The append-only guard lists the columns it FREEZES** ([[project_append_only_guard_names_erasure_columns]]): `0218`'s guard
   names every column EXCEPT the granted ones. The new table's guard freezes every column EXCEPT the destruction columns,
   `object_deleted_at` and the key column (⛔ the reverse, which would freeze exactly the columns meant to change); a later scrub
   column ⇒ REPLACE the function.
5. **The jobs pool is BYPASSRLS** (the service login, `max: 2`) — RLS hides nothing in the sweep; name `pariwar_id` in SQL;
   [[project_jobs_pool_two_connection_starvation]] — a tx + audit needs two connections: give the sweep its OWN pool (per-job pools
   are an existing pattern in `boot.ts`).
6. **Death lock order.** Death lock FIRST, then eligibility, in every new writer (3.13's order). Erasure-side marks use
   `acquireErasureLocks` (intake key, then RTBF key) — ⛔ invent a third order (deadlock).
7. **`projectMemberState` takes no lock** and reads unlocked (footgun #74 (a)) — the submit's advisory lock + an UNBOUNDED state re-read
   is what prevents two `kyc_manual_fallback` events; a unique index will not.
8. **Clock ties** ([[project_db_clock_ordering_tests_tie]]): `captured_at` / `destroyed_at` use `clock_timestamp()`; compare times in
   SQL in tests; the 29 / 31-day legs read `now()` from the DB ([[project_ist_vs_utc_test_date_window]]).
9. **`DATABASE_URL` in the shell is `:5432`** ([[project_prepush_hook_inherits_5432]]) — use the story's own container.
10. **A post-savepoint assertion is vacuous** ([[feedback_assertion_after_savepoint_rollback_is_vacuous]]) — assert the refusal reason
    AND a control.
11. **The 3.13 detail is decrypt-or-503** (F11) — keep that: an undecryptable object key is a 503 on its own image route, ⛔ a silent gap.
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
17. **The microcopy gate scans admin AND mobile code** ([[project_microcopy_gate_scans_admin_code]]) — "report" in a test id or
    comment fails (`\breport\b`, case-insensitive — "death report" in a comment of a new file is red; say "a claim filed for the death").
18. **Review agents mutate the tree** ([[feedback_concurrent_review_agents_mutate_tree]]) — check the branch before every commit;
    commit on the story branch only ([[feedback_commit_on_story_branch]]).
19. **The upload's compensation must not delete a copy that may have landed** (F16, memorial review Z1) — delete the new object only
    when the transaction certainly did not commit.
20. **`kyc.tsx` falls through to `choose` for an unknown step** (F27) — the `'documents'` branch is explicit and has a leg.

### What this story does NOT do

Re-upload after "could not confirm" (row `3-16a`); the field worker's capture (13-9); show the copies on the claim console (6.39) or to the fraud
process; a consent-withdrawal route; a PDF or gallery pick; face matching, liveness or registry checks; any PAN or Aadhaar number field;
any change to DigiLocker, the typed-in route (its button, its words, its test) or 3.13a's four reasons; any change to 3.13's A route
except refusing E's values on it (DL2 (h)); the lock-in expiry producer (3-14); send the Panel note or the ADR; promise members a
deletion that no route can reach yet.

### Previous story intelligence

- **3.13** (done): the substrate this story writes; its per-route chain tests are the only guard on the module (⛔ CI gate); its review
  rounds found a native-`disabled` focus drop (fixed with `aria-disabled` + a ref guard) and an audit-before-data requirement — keep both
  shapes; ⛔ undo exists for a check (DL10 of 3.13).
- **3.13a** (done): the closed reason enum and the strict parse (`3.13a-G3`); the card's maps are `satisfies`; device pass recipe
  (TTS off, Tab focus, `uiautomator` for enabled state).
- **3.17** (done): footgun #74 — serialise the member before the state read; `payment.tsx` early returns hide anything "below"; flag
  reads inside a scope tx abort it on error.
- **3.15 / 3.15a–d** (done): the signup harness tests, `announce()` and alert-once patterns, the Hindi wrapping rule for buttons.
- **Memorial (11a / 12.x)**: the closest upload precedent — strip, Idempotency-Key, compensating delete (only when the commit
  certainly failed — its review Z1), returned keys at erasure.

### Git intelligence

`origin/main` at `f6011d6b`: the last five commits are Story 6.27e (ground-visit briefings) — ⛔ overlap with the KYC, identity-check,
storage or signup code. 3.13 (`member_identity_validations`, `0218`) and 3.13a landed 2026-11-26; 3.17 (`0220`) on 2026-11-29.

### Latest technical information

See F31–F34. Expo SDK 55's `expo-camera` (`~55.0.21`; `CameraView`, `takePictureAsync`) and `expo-screen-capture` (`~55.0.16`;
`usePreventScreenCapture`) are installed with `npx expo install` so their versions match the SDK. Both ML Kit text-recognition
candidates BUNDLE their models (⛔ download at first use — F32); the cost is APK size. Sources read 2026-11-29: docs.expo.dev (v55
camera, screen-capture, imagemanipulator), the expo/expo `sdk-55` source (`withCamera.ts`, `ResolveTakenPicture.kt`), the npm
registry tarballs, developers.google.com/ml-kit (text recognition v2, Android), uidai.gov.in (masked Aadhaar).

### Project Structure Notes

New: `packages/domain/migrations/0222_*.sql` + `0223_*.sql`, `packages/domain/src/schema/member_identity_document{s,_sets}.ts`,
`packages/domain/src/kyc/identity-documents.ts`, `packages/contracts/src/kyc/identity-document-storage.ts` and DTOs,
`packages/platform-adapters/src/identity-document-storage/{gcs,in-memory,local-fs}.ts`, `apps/api/src/modules/kyc-documents/`,
`apps/api/src/lib/photo-metadata.ts` (extracted; a NEW directory), `apps/jobs/src/identity-document-sweep.ts`,
`apps/mobile/components/identity-documents/`, the new fences' test files, the Panel note, ADR-0034's amendment section. Updated:
`member_kyc_profiles.ts`, `member_identity_validations.ts`, `kyc/identity-verified.ts`, `claim/membership-check-approval.ts` +
`contracts/src/claims/membership-check.ts`, `member/identity-validation.ts`, `member/anonymize.ts`, the withdrawal handler, both
erasure callers, `consent_records.ts` + `contracts/src/consent/consent-record.ts`, `contracts/src/kyc/{profile,signup}.ts`,
`contracts/src/members/{identity-check,identity-check-notice,validity}.ts`, `encryption/field-classes.ts`,
`data-export/assemble.ts` + `contracts/src/data-export/data-export.ts` + `apps/jobs/src/data-export.ts`, `audit-sink.ts`, the
identity-checks module (API + admin), `apps/admin/src/modules/claim-verification/i18n-en.ts`,
`apps/admin/src/modules/member-status/MemberStatusPanel.tsx`, `kyc.tsx`, the root `app/_layout.tsx` (start-up sweep), the api-client,
`app.config.ts` + fixture, i18n, `microcopy.yaml`, `friction-budget.md`, `deps.ts`, `context.ts`, `apps/jobs/src/boot.ts`,
`apps/api/tests/integration/_setup.ts`.

### References

`-502` items 1–4, its Author line (BigDev's clarifications) and Policy meaning; `-503` items 1, 3; `-504` (items 2, 4 and §0); `-505`
items 3–4; `-482` items 1–3; `-516` Q1 C, Q2 A, told line (3); `-423` Q1 (a) A; `-424` Q1 (a) C; `-508` (Supersedes, Consequence 1,
§0 / Q3); `-509`; `-210` cl.2 (conditions (a)–(c)); `-524` (the fee optional by default); the follow-up note `trustee-panel-routing-note-2026-11-21-3-13-follow-up-uploaded-documents.md`;
`sprint-change-proposal-2026-11-21-registration.md` §2.4, §4.2; `epics.md` Story 3.16; `3-13-trustee-validation-of-manually-entered-identity.md`
(N1a, N5, DL4, DL7, F12); `3-13a-member-told-when-identity-not-confirmed.md`; `3-17-joining-and-renewal-fee-optional-switch.md` (I3,
footgun #74); `docs/adr/ADR-0034-object-storage-tier-policy.md` (ratification scope); roster Row 57; `deferred-work.md` (PQ1 follow-up,
the follow-up Q1 E / Q4 item, the registration counsel list, `3.13a-G3`, `3.13-R1-N5`).

## Dev Agent Record

### Agent Model Used

### Debug Log References

- **2026-11-29 — Task 0.2, first part (asked before dev-story, while preparing the Panel note — four of the seven questions; one
  question dialog, recommendations first). BigDev's answers, verbatim:**
  - O1 — *"Keep, open to all (Recommended)"*.
  - O2 — *"Plain bytes + signed URLs"* (⛔ the recommendation). DL6, I4, I6, DL9 (b)–(c), AC 6 (a), AC 9, DL13 (g), Tasks 0.3,
    0.6, 2.2, 5.1, 5.3, 5.5 and the structure notes amended to it.
  - O3 — *"In-app expo-camera (Recommended)"*.
  - O8 — *"Any held copy (Recommended)"*.
  - Still open: O4 (screenshot block), O6 (the words — the member drafts are shown in Hindi first), O7 (the 30-day sweep).
- **2026-11-29 — Task 0.5 DONE (written ahead of dev-story):** the Panel note
  `trustee-panel-routing-note-2026-11-29-3-16-uploaded-identity-documents.md` (PQ1–PQ5 as its Q1–Q5) — BigDev read the Hindi (*"Hindi
  is ok"*) and SENT it (*"sent"*), SENT line `382c3d5d`; ⏳ the ruling. Built until it rules: each question's "Built until you rule".
- **2026-11-29 — Task 0.2, second part — DONE (O4, O6, O7; question dialogs, recommendations first; the member drafts shown in Hindi
  with the English beside them BEFORE O6). BigDev's answers, verbatim:**
  - O4 — *"Yes, those screens only (Recommended)"*.
  - O6 — Hindi: *"Hindi approved with 1 change - मुझे फ़ोटो नहीं भेजनी हैं, या मेरे पास पैन कार्ड या आधार कार्ड नहीं है"* (the consent
    screen's alternative link; drafted as "फ़ोटो नहीं भेजनी हैं, …"); English and staff: *"Approve as drafted (Recommended)"*; the two
    new staff reason labels: *"Mirror member lines (Recommended)"*. Recorded as DL12a.
  - O7 — first *"Keep until Panel rules"*; told that the SENT note's Q2 says "Built until you rule: A" (30 days), BigDev then chose
    *"Switch O7 to 30 days (Recommended)"*. ⇒ O7 = 30 days (DL7 (a2), (e) as written); the sent note stays true; ⛔ correction owed.
  - Task 0.2 is complete (O1–O4, O6–O8; O5 is PQ5). Next: Task 0.3 (`-531`), 0.4 (Row 61), 0.6 (ADR-0034 amendment), 0.7.
- **2026-11-29 — THE PANEL RULED (Decision `2026-11-29-531`, Trustee-ratified, DR + KB; committed ALONE `1f44e3f4`; the note's ruling
  block `805826f0`).** Relayed verbatim: *"by DR and KB / Q1 (a) - approved, Q1 (b) B, Q1 (c) A / Q2 A, Q3 A, Q4 A, Q5 A"*. Then BigDev:
  the Q1 (b) re-send — *"New row 3-16a (Recommended)"*; Q4's "open" — *"Aadhaar photo only (Recommended)"*. ⇒ `-531` took this story's
  planned author-commit number: the author-commit is now `-532` (every reference renamed; the entry above keeps its `-531` as written).
  Amended to the ruling: §0 block, Policy meaning, I7, DL7 (e)–(g), DL8 / DL8a (destroy ALLOWED under a death report for the Aadhaar
  photo, ⛔ record), DL9 (a)–(b) (the Aadhaar copy viewable under a death report; PAN and selfie not), DL10, DL11 (a) (→ row `3-16a`),
  DL12a's caveat, DL13 (a) and new (i), AC 9, 10, 12, 14. Owed: row `3-16a` added with `-532` (Task 0.3); the new "how" line for
  "could not be read" back to the Panel before go-live; whether the consent "how long" line gains the 30-day sentence (BigDev).
- **2026-11-30 — Task 1 (the masking spike) — MEASURED; the branch awaits BigDev (Task 1.6).**
  - **1.1 Stills.** Two SYNTHETIC sets of 54 (Swift / CoreGraphics in the session scratchpad, ⛔ repo): letter, e-Aadhaar print, PVC
    card and masked download × 12 variants (flat / tilt ≤ 20° / curved; normal / bright / dim / glare), 4 EXIF-orientation-6 stills, 2
    PVC cards without a QR. Invented names; every number starts 0 or 1 (no real Aadhaar number does); the QR carries the FULL number
    (the old-QR worst case, F31). Set 2 uses different angles and new numbers and was generated only AFTER the gate fix below.
  - **1.2 Libraries, on the New Architecture (SDK 55, RN 0.83.6), Pixel_9 AVD, all load and run:** `@react-native-ml-kit/text-recognition`
    2.0.0 (a legacy `NativeModules` bridge — runs through the interop layer; bundles FIVE scripts, ⛔ way to drop four); `expo-camera`
    ~55.0.23 `Camera.scanFromURLAsync` (bundled ML Kit barcode 17.3.0; ⚠ on Android `type` is ML Kit's INTEGER format — QR = 256 — ⛔ the
    string `'qr'`: the first run refused every still `no_qr` until mapped; bounds come back in the upright image's pixels at density
    1); `@shopify/react-native-skia` 2.4.18 offscreen surface + `encodeToBytes(JPEG, 90)` as the blanker. ⚠ Skia's binaries come from
    a postinstall that downloads ≈ 685 MB of prebuilt archives from `github.com/shopify/react-native-skia` releases; pnpm blocks it
    (the workspace trusts only `esbuild`), so the build failed until it ran — shipping Skia means adding it to `onlyBuiltDependencies`
    (CI downloads it on every clean install). EXIF: ML Kit (`InputImage.fromFilePath`), Skia (`MakeImageFromEncoded`) and the
    barcode scan ALL read the upright image ⇒ rotation 0 end to end (the 4 orientation-6 stills: 3 pass clean, 1 refused).
  - **1.3 The gate** (`aadhaar-gate.ts`, `box-mapping.ts`, kept; 40 unit legs; the five AC 4 mutants + the word-level mutant red).
    Judge: every OUTPUT read by an engine other than ML Kit. Apple Vision was first, but its text recognizer WEDGED mid-spike (`e5rt`
    error 13 from the root-owned `aned` / `ANECompilerService`; it also hung after the emulator stopped) — and my first judge
    swallowed the error and reported every output clean (fail-OPEN). Caught by the "last four never seen" anomaly; the judge was made
    fail-closed and replaced by RapidOCR (PaddleOCR on ONNX, CPU) + OpenCV and WeChat QR decoders. Control on each set: 41 / 41
    full-number inputs flagged; its QR decoder misses ≈ 9 / 52 curved inputs, so for the QR the evidence is also the gate's own
    second detection pass (any QR found on the blanked image refuses) and a visual check of outputs.
    - **Run 1 (set 1, gate at `cf045fc2`):** branch (a) — (i) **0** leaks in 35 passes; (ii) **24 / 39 = 62 %** ⇒ FAILS (ii).
      Branch (b) — (i) **0** leaks in 11 passes; masked accepted 11 / 13. The OCR dump of the refusals showed a gate DEFECT: ML Kit
      read a VID as `VID:0161 | 6203 | 7032 | 4424`; word by word, `VID:0161` was not a number, so the last three groups looked like a
      12-digit Aadhaar number and only two VID groups were hidden. The second read refused every such still (fail-closed — no leak),
      but AC 4 requires a 16-digit run hidden whole. Fixed in `78a2cf8d` (runs read character by character across words).
    - **Run 2 (FRESH set 2, fixed gate):** branch (a) — (i) **0** leaks in 45 passes; (ii) **34 / 39 = 87 %** ⇒ MEETS both;
      refusals: 6 `no_qr` (curved / dim — the detector missed the QR; 4 on full cards, 2 on masked), 1 `check_failed`. Branch (b) —
      (i) **0** leaks in 11 passes; masked accepted 11 / 13 (2 `no_qr`); every full card refused `full_number_visible`, as designed.
      Good stills refused for "no QR": **6 / 52 = 12 %** (branch (a)) — the fail-closed QR rule's cost. Time per still, branch (a),
      on the AVD: median 254 ms, p90 341 ms, max 3.2 s (run 1's first still 13.5 s — model warm-up).
    - ⚠ Read with care: (ii) passed only on the second run, after a fix; synthetic stills are cleaner than a phone photo of a worn
      card; ONE device, an emulator, file input (⛔ camera, ⛔ physical phone — BigDev has not offered one); the 80 % bar is met
      by 3 stills.
  - **1.4 Size** (read from the built APK; the `.so` files are already stripped and AGP stores them uncompressed, so a release
    build carries the same bytes): per arm64 device ≈ **38.6 MB** — Skia `librnskia.so` 17.9; ML Kit OCR `libmlkit_google_ocr_pipeline.so`
    11.1 + models 3.8 (2.5 of them the four non-Latin scripts the wrapper forces); ML Kit barcode `libbarhopper_v3.so` 4.9 + 0.9 (this
    part comes with `expo-camera`'s barcode scanner, which O3's camera brings anyway unless `barcodeScannerEnabled: false`). A
    universal APK carries the `.so` four times (one per ABI). ⛔ release Gradle build was run (disk 4 GB free).
  - Spike harness on the throwaway branch `spike/3-16-masking` (`9c8b7fe1`, ⛔ pushed, ⛔ merged).
  - **1.6 — BigDev's answers, 2026-11-30 (question dialog, recommendations first), verbatim:** the branch — *"(a) App blanks
    (Recommended)"*; the native route — *"Small in-repo module (Recommended)"*. ⇒ DL4 branch (a) ships: a full card is accepted after
    the app hides digits 1–8, the second read confirms it, and the person confirms the BLANKED preview. The ports are built by ONE
    small Kotlin Expo module in the repo (Task 4.1): ML Kit Latin text recognition (`com.google.mlkit:text-recognition`, Latin only),
    ML Kit barcode scanning INSIDE the module returning boxes only — the QR payload never crosses into JS (I3; the developer's choice
    within the answer, over `expo-camera`'s `scanFromURLAsync`, which hands the payload to JS) — and Android `Canvas` blanking +
    JPEG encode. ⛔ `@react-native-ml-kit/text-recognition`, ⛔ Skia (no `onlyBuiltDependencies` change); `expo-camera` stays for
    capture (O3) with `barcodeScannerEnabled: false`. Android only — an iOS release needs a Swift twin first (a cost BigDev took).
    The spike's stills are re-run through the module's real ports before Task 4 closes (the gate logic is unchanged; the ports are
    new). The throwaway libraries were never on the story branch (the spike branch holds them).
- **2026-11-30 — Task 2 (schema and values) — DONE.** Numbers re-read at the moment of use (`git fetch`; every ref + worktree):
  migrations `0222` / `0223` free (journal top was `0221`); `origin/main` unchanged at `f6011d6b`. Migrated on the story's OWN
  container (`twt-3-16-pg`, postgres:16.16-alpine, port 5461, DB `twt_dev`) from empty in ONE run (F35): 192 tables.
  - **⚠ A defect in my first `0223` CHECK, caught by 3.13's own spec:** the rebuilt coherence CHECK read `"evidence_kind" IN (…)`
    without `IS NOT NULL` — the 0119 NULL trap: `NULL IN (…)` is NULL and a CHECK passes on NULL, so a `confirmed` row with NO
    evidence kind was ACCEPTED. 3.13's "confirmed with NO evidence kind (the NULL trap)" leg went red; fixed by guarding every arm,
    and the new 0223 spec has a NULL-trap leg per arm (a planted copy of the first draft turns it red).
  - **⚠ A deviation from AC 15, stated:** DL2 (h) makes the writer's `route` REQUIRED with ⛔ default, so the four existing test
    files that call `recordIdentityValidation` (domain `identity-validation.spec.ts`, `identity-validation-rtbf.spec.ts`,
    `identity-check-notice.spec.ts`; api `member-home/identity-check-notice.spec.ts`) gained `route: 'in_person'` in their fixture
    objects — ⛔ assertion changed. AC 15's list did not name them; DL2 (h) wins (a default would let a caller write E's values by
    forgetting the route). Also edited, each a lockstep edit AC 15 allows ("any test that enumerates them"): the 0218 spec's
    unknown-evidence leg (`uploaded_documents` → `fax_copy`) and its well-formed-shapes list (route A's kinds × documents, plus one
    E shape per new arm); `contracts/tests/consent.test.ts`'s enumeration (14 → 15); the 3.13a copy test's approved-words table
    and how-key literal (the two lines `-531` Q1 (a) approved — AC 12).
  - **Task 7 pulled forward, by the compiler:** the reason enum is shared, so the 3.13a card's two `satisfies` maps failed to compile
    the moment `0223`'s reasons joined the contract. The two reason keys (en + hi, copied programmatically from the RULED note's
    table, word for word) and both map entries (each → `identity_check.notice.how`) landed here; Task 7 keeps only its remaining legs.
  - Legs: 0223 spec (20 — RLS, grants, every CHECK by name with controls, the uniques, the guard and the one-way rules for twt_app
    AND the owner, TRUNCATE, the cascade, every route-E coherence arm allowed and refused); the writer's route (9, four mutants red:
    the A route accepting E values, the E route skipping the photo check, the destroy skipping its destruction check, the destroy
    accepting an earlier destruction); the migration-text leg (red on a planted literal in 0223). Domain 9,140 / contracts 1,886 /
    mobile 2,722 / admin 2,584 green; domain integration on the story's container.
- **2026-11-30 — Task 3 (the store and the member routes) — DONE.**
  - 3.1: the port (`contracts/src/kyc/identity-document-storage.ts` — `put` sets `Content-Type: image/jpeg` AND
    `Cache-Control: private, no-store`; `signedReadUrl(key, 300)`; an idempotent `delete`; `getBytes` → `null`) + gcs / in-memory
    (records the metadata, every link's TTL, every delete, failure switches) / local-fs adapters (8 legs); wired in `deps.ts`
    (`IDENTITY_DOCUMENT_BUCKET` ⇒ GCS, else local-fs), `context.ts`, `_setup.ts`. ⚠ `apps/jobs` wires each port INLINE at its
    job's registration (the claim-document / bank-statement precedent in `boot.ts`), so this port's jobs wiring lands with the
    sweep's registration (Task 6.2) — ⛔ an unused field now.
  - 3.2: the stripper `git mv`ed to `apps/api/src/lib/photo-metadata.ts` (a new directory) with its tests; `stripMemorialPhotoMetadata`
    is now a one-line call to the same function under a neutral name `stripPhotoMetadata`; memorial's specs green unchanged.
  - 3.3: `kyc/identity-documents.ts` (consent + version, open set, store-with-replace, submit, the destroy / exit marks, the
    object-deleted recorder, DL8a's `identityDocumentAccessIneligibility`, the sweep's selection and its LOCKED re-read).
    ⚠ **3.17's Submit does NOT take the intake key** — `vyawastha-shulk/enter-lock-in.ts` takes its own
    `hashtext('member_joining:' || memberId)` key. So the sweep's `signup_not_finished` re-read (under the intake key) closes the
    race only against a COMMITTED `pending-fee → lock-in`; a Submit still in flight when the sweep marks is not seen. Stated, ⛔
    fixed here (it would change 3.17's lock order).
  - 3.4: the `kyc-documents` module (consent, upload, status, submit), registered beside the KYC module; four audit types +
    four staff ones for Task 5 in `AuthAuditEventType`; `kycStatusBuilder` LIFTED out of `createKycHandlers` unchanged (the
    submit answers the same `KycStatusResponse`); four api-client functions (the upload through `callMultipart`, `kind` in the
    query, the Idempotency-Key in `extraHeaders`).
  - 3.5: 18 API legs (AC 2, 5, 6) incl. the old-version consent, every refusal storing nothing, the replace deleting the old
    object after COMMIT, a failure before COMMIT deleting the new object, an UNKNOWN COMMIT keeping it (red with the
    `outcomeUnknown` guard removed). ⚠ The first race leg stayed GREEN with the intake lock REMOVED (the two in-process requests
    never overlapped) — rewritten so the first submit pauses inside its transaction; now green with the lock, red without.
    ⚠ A PNG first came back 400 "unreadable" (the stripper ran before the type check) — the JPEG magic-byte check now runs first (415).
- **2026-11-30 — Task 4 (the mobile flow) — DONE (code `421f1d86`; the device pass is Task 8.5).**
  - 4.1: `expo-camera` ~55.0.23 + `expo-screen-capture` ~55.0.18 (`expo install`, then the devDependency REORDER it made reverted
    by hand — only the two lines added); the camera plugin: iOS-only usage text (`cameraPermissionText`, the contacts model),
    ⛔ microphone, `recordAudioAndroid: false`, **`barcodeScannerEnabled: false`** (the gate's own module finds the QR); RECORD_AUDIO
    in `blockedPermissions`; the fixture regenerated and DIFFED — exactly three changes (RECORD_AUDIO blocked, CAMERA granted, the
    plugin entry). The in-repo Expo module `apps/mobile/modules/aadhaar-gate` (Kotlin; autolinked from `./modules`): ML Kit Latin
    OCR 16.0.1, ML Kit barcode 17.3.0 returning `{ kind, frame, cornerPoints }` only (⛔ `rawValue` read), Canvas blanking on the
    UPRIGHT image (EXIF applied), `imageSize`; JS face through `requireOptionalNativeModule` (`null` ⇒ every port throws ⇒
    `check_failed`). Dev client rebuilt (Gradle 2 m 32 s). **Size per arm64 device: 18.2 MB** (OCR 11.1 + barcode 4.9 + models 2.2)
    — down from the spike's 38.6 MB (⛔ Skia, ⛔ four unused scripts).
  - **The spike's 108 stills re-run through the module's REAL ports on the AVD** (a temporary harness, ⛔ committed, removed):
    set 1 — (i) **0** leaks in 44 passes, (ii) **33 / 39 = 85 %**; set 2 — (i) **0** leaks in 45 passes, (ii) **34 / 39 = 87 %**;
    masked accepted 11 / 13 on each; good stills refused for "no QR" 6 / 52 on each; per still median 249 ms, p90 358 ms, max 3.4 s.
    Judged by RapidOCR + OpenCV / WeChat (fail-closed); one output checked by eye. Branch (a) holds on the shipped ports.
  - 4.2 / 4.3: `components/identity-documents/` — consent (one unticked box; Continue disabled until ticked; the alternative opens
    the typed-in step for anyone), capture (in-app `CameraView`, the selfie `facing="front" mirror={false}`, `takePictureAsync({
    quality: 0.8, exif: false, skipProcessing: false, shutterSound: true })`, a denied permission ⇒ the line + "Open settings",
    `usePreventScreenCapture` on capture and preview), the gate (branch (a)) with the BLANKED preview, details (the manual step's
    checks), review + Submit, resume from `GET …/documents`; the cache lifecycle (`moveCaptureIntoFlow`, delete on 2xx / retake /
    unmount, the raw Aadhaar still deleted the moment the gate has run) + the start-up sweep. `kyc.tsx`: an explicit `documents`
    branch, the new `kyc.documents_cta`, "Send photos instead" on the typed-in step, headings `accessibilityRole="header"`;
    `kyc.manual_cta` and `offerManualFallback()` untouched. ⚠ **The flow is `React.lazy`-loaded** in `kyc.tsx`, and the root
    layout's sweep is a dynamic import: a static import made `kyc-manual-render.test.ts` fail at import (`__DEV__ is not defined`
    — the harness stubs neither the camera nor the file system), and AC 15 keeps that test unedited.
  - 4.4: 30 member keys (en + hi) copied programmatically from DL12a's table (the Hindi alternative link carries BigDev's one
    change); branch (b)'s three lines NOT added (branch (a) shipped — no key without a real `t()` leg). Microcopy: the folder
    globs + the module's JS; the error hex declared ONCE (`colors.ts`, one allow-list entry). Friction: a NEW row (`optional`) + the
    Story 3.16 disposition block (the gate passes on the committed tree — it diffs history).
  - 4.5: 16 render legs (a FORWARDING tamagui mock — `role`, `minH`, `height`, `noTextWrap`), 5 entry-point legs on the real
    `kyc.tsx`, 5 cache legs on a NEW `expo-file-system` fake (`Paths.cache`, `Directory`, listing), the import fence (d) (≥ 10
    files scanned, incl. `kyc.tsx`, the flow folder, `lib/announce.ts`, the module's JS; red on a planted import), 3 api-client
    legs (the FormData untouched, `kind` alone in the query, the key a header); mutants red: the explicit branch removed,
    Continue usable unticked, the raw Aadhaar still kept. Mobile 2,752 green.
- **2026-11-30 — Task 5 (the staff review and the destroy act) — DONE.**
  - 5.1 / 5.2 (API): the detail gains `documents` (DL8a — held photos of the SUBMITTED set, any state but `anonymized`, the
    Aadhaar photo only under a death report), `documents_reviewable` and `sent_photos` (the last added so the page can say "the
    uploaded photos were deleted" — DL9 (d) needs to know the member SENT photos; ⛔ in DL9's field list, a stated addition); the
    queue's `route` from a `documents_held` EXISTS (⛔ the strength); `GET …/documents/:documentId` (audit PERSISTED before
    `signedReadUrl(key, 300)`, `Cache-Control: no-store`, the generic 409 for the PAN / selfie under a death report with the audit
    reason `death_reported`, an undecryptable key a 503 `identity_validation.document_unreadable`); `POST …/documents-review`
    (route E); `POST …/aadhaar-destroy` (the intake lock first; ALLOWED under a death report; 3.13's record only while awaited;
    the object deleted after COMMIT; `record_written` / `object_deleted`). ⚠ 3.13's `postRecord` body was LIFTED into a shared
    `recordAct` so route E reuses its claim → COMMIT → audit → `recordResult` order; route A unchanged — 3.13's 47 legs green.
  - 20 API legs (AC 9, AC 10) incl. the audit failure minting ⛔ link, the four 404s, the death-report split, verifier / helpline
    403 on the detail, the photo, the form and the destroy act (200 on the queue), the destroy for awaited / `pending-fee` (a PA) /
    confirmed / terminated / under a death report, a DA failing closed on an unposted `pending-fee` person, a storage failure
    leaving `object_deleted: false` with the key kept. Mutants red: the link minted before the audit, the death-report reach rule
    skipped, the record written when not awaited, the destroy refused under a death report.
  - 5.3 / 5.4 (admin): the photos (`<img referrerPolicy="no-referrer">`, ONE read per mount — ⛔ focus / reconnect refetch, ⛔
    retry, `gcTime: 0`, `staleTime: Infinity`; after `expires_at` ONLY "Show again" asks again), the E form (its three reasons),
    the destroy control (the note lead, the two confirm lines, the "within a few minutes" line), the copies-gone line, the E
    lead, the history's E template + ONE union reason map (`allReasonLabels`; the A form still reads `reasons` — Trap 3), the
    queue's route cell, `MemberStatusPanel`'s strength label map, 6.39's `documents_unchecked` label. Staff words as approved (O6),
    the `i18n-en.ts` header records the approval. 16 admin legs; mutants red: the link refetching on focus, an automatic refresh
    on expiry, the A form gaining a route-E reason. Two existing admin fixtures gained the detail's three new fields and the
    approved-words pin its `confirmedUploads` line (AC 15-shaped edits — the contract grew). Admin 2,600 green.
- **2026-11-30 — Task 6 (retention and the sweep) — DONE.**
  - 6.1: the withdrawal handler marks every held copy `member_withdrew` IN its transaction (after `assertWithdrawable`'s death
    lock) and ⛔ touches storage; `anonymizeMember` marks them `erased` and RETURNS `identityDocuments` (key ciphertext) beside
    `memorialPhotoKeys` — its doc comment says the mark relies on the callers' `acquireErasureLocks`; both callers delete the
    objects after COMMIT through `kyc-documents/erasure.ts` (`deleteIdentityDocumentsAfterErasure` — best-effort, each deletion
    recorded by `recordIdentityDocumentObjectDeleted`, a failure left to the sweep). `markIdentityDocumentsForMemberExit` became
    a SELECT of the held keys + ONE unconditional UPDATE (⛔ `.returning()`), so the erasure's completeness count sees one
    statement on the new table. Expected edits (AC 15-shaped): `rtbf-anonymize.test.ts` — the fake reads the new table, the three
    count pins 37→38 / 34→35 / 33→34, plus a leg pinning the mark's SET and WHERE; `workplace.spec.ts`'s whole-result pin gains
    `identityDocuments: []`.
  - 6.2: `apps/jobs/src/identity-document-sweep.ts` (queue `kyc.identity_document.sweep`, `*/15 * * * *` IST, its OWN max-2
    pool drained on shutdown, the bucket env-switched like the api's). The marks first — the unlocked selection, then ONE
    transaction per candidate through `sweepMarkIdentityDocumentSet` (intake lock, re-read), its objects deleted after COMMIT;
    then the retries, oldest first, in batches of 50 with every row tried this run EXCLUDED (one always-failing row cannot block
    the rest; the backoff is the cadence), a row destroyed over a day ago and still failing reported by document id (⛔ key,
    ⛔ member id). ⚠ The retries take no death-report check (DL7 Mechanics — the decision predates any report). Per-row
    isolation: a failed mark or delete is counted and logged by error class, and the run goes on.
  - 6.3: `ProfileSection.identityDocuments` (`kind`, `capturedAt`, `status`, `destroyedReason`; top-level; columns PICKED — ⛔
    key, ⛔ `destroyed_by_actor_id`) in the contract and `assemble.ts`; `SECTION_SCHEMAS['profile.json']` already strict-parses
    `contracts.ProfileSection`, so it carries the field with no edit there.
  - 6.4 legs: jobs sweep live (7 — (e) 31 vs 29 days; (a2) for `lock-in` and `pending-kyc`, 29 days left; ⛔ a submitted set in
    `lock-in`, terminated too (PQ3); the death report refusing the mark; the state change and a fresh upload AFTER the
    selection (a hook between selection and marks); the two-row stuck / behind leg with the one report and the next-run
    recovery; every SQL the sweep's pool sent to the photo tables names `pariwar_id`). API (5 — withdrawal of a SEEDED `active`
    member marks and leaves the objects; the member's own erasure of a `terminated` overlay marks and deletes; an erasure whose
    delete fails stands with the key kept; both refused under a death report with every copy held; the off-portal erasure
    route marks and deletes). Jobs export (1 — a destroyed draft copy and a held one; ⛔ key, ⛔ destroyer id). Mutants red: the
    sweep's death lock skipped, its re-read skipped, its state re-read skipped, 28 days for 30, a retry failure aborting the
    run, rows tried this run not excluded; the withdrawal mark removed, the anonymize mark removed, each caller's delete
    removed, the deletion not recorded; the export list emptied, its status always `held`, a key leaked into it.
- **2026-11-30 — Task 7 (the member notice) — DONE.** The contract enum, the app's two maps (`IDENTITY_CHECK_HOW_KEY_BY_REASON`,
  `IDENTITY_CHECK_REASON_KEY_BY_REASON`) and the two reason keys in `en` / `hi` landed with Task 2; their copy legs (the approved
  words through the real `t()`, both maps as literals) were green. Added: the CARD's render legs iterate route E's two reasons too
  (`identity-check-notice-card.test.ts` — its literal how-key map gains them, an AC 15-shaped expected edit), and a leg pins
  that the rendered reasons ARE `IDENTITY_CHECK_NOT_CONFIRMED_REASONS` (a reason with no card leg fails). Mutant red: the
  Aadhaar reason mapped to `how_details`. Mobile notice suites 46 green.
- **2026-11-30 — Task 8.1 (the fences) — DONE.** (a) the erasure fence (`erasure-and-death-report-fence.test.ts`) unchanged and green —
  `anonymizeMember(` still only in its two callers; ⛔ widened. (b) + (c) a NEW `apps/api/tests/unit/identity-documents-fence.test.ts`
  (9 legs): a write to `member_identity_documents` only in `kyc/identity-documents.ts`; each mark function's EXACT callers
  (`storeIdentityDocumentCopy` — the upload handler's replace; `destroyIdentityDocuments` — the destroy act;
  `markIdentityDocumentsForMemberExit` — the withdrawal handler and `anonymize.ts`; `sweepMarkIdentityDocumentSet` — the sweep);
  `recordIdentityDocumentObjectDeleted` only from the upload and destroy handlers, the sweep and `kyc-documents/erasure.ts` — ⚠ the
  two erasure callers reach it through that ONE helper (a placement, not a widening: a leg pins that the helper is imported ONLY by
  `rtbf/handlers.ts` and `member-data-rights/handlers.ts`); the photo store referenced (deps field or an adapter factory) only by the
  kyc-documents and identity-checks modules and the wiring (`deps.ts`, `context.ts`, `boot.ts`, the adapters) — the sweep gets the
  port injected and names neither; the withdrawal module never. Planted violations red in every form; on the real tree a
  `deps.identityDocumentStorage` reference and an object-deleted call planted in the withdrawal handler both red. (d) the mobile
  import fence from Task 4, green.
- **2026-11-30 — Task 8.3 / 8.4 (records) — DONE.** Roster Row 57: dated lines (a) *"route E BUILT on the story branch, ⛔ landed"* and
  (e) *"the strength classified in N1a"* — neither leg marked MET. `deferred-work.md`: dated lines on PQ1's follow-up, the follow-up's
  Q4 B retention, the counsel list, `3.13a-G3` (the older installed app: none exists; trigger the first production release) and
  `3.13-R1-N5` (the destroy note's lead — a lead, ⛔ a guard); NEW items `3.16-DL11a` (→ row `3-16a`), `3.16-DL11c` (BOTH readers —
  the fraud register and 6.39's console), `3.16-DL11d` (withdrawing the storage consent alone), `3.16-DL11e` (a PDF / gallery pick).
- **2026-11-30 — Task 8.2 (the gates) — every gate GREEN; `ci:local` ⛔ yet ONE clean 41 / 41 run (recorded as run, ⛔ summed).**
  Standalone: typecheck 20 / 20, lint 20 / 20, i18n parity, microcopy, friction — all green. `ci:local` on this story's own container
  (`postgres:16.16-alpine`, `:5461`, rebuilt fresh before each run — 223 migrations, 0 `clause_versions` rows):
  - run 1 — KILLED by Claude Code at critically low memory (with Metro); ⛔ a result. Before run 2, BigDev had the 31 dangling TWT
    test-database volumes, `twt-11b4a-pg` and `twt-test-pg` removed (each volume's contents checked first: Postgres 16 holding
    `twt_dev`); twt-67's `twt-6-27e-pg` / `twt-6-27f-pg` and the `igbo-*` volumes kept.
  - run 2 (HEAD `5c5312c9`) — 39 / 41. TWO REAL findings, this story's: `domain-invariants` (the sweep's retry read had an unclamped
    `.limit(opts.limit)`) and `contracts-determinism` (`openapi/v1.yaml` not re-emitted — the export's `verificationStrength` gains
    `documents_uploaded`, the one-line diff). Fixed in `aef25f79` (both selection limits through `clampLimit`; the yaml re-emitted);
    both jobs then green alone, the sweep's 7 live legs green.
  - run 3 (HEAD `aef25f79`) — 40 / 41: `test (unit)` red on NINE tests in files this story ⛔ touched (admin 6.27d / 6.18 / breach /
    13.1d pages, mobile `workplace-picker-render.test.ts` S7), each 5–7 s — timeouts; turbo then cut `jobs`, `domain` and `admin`
    short. Load average ~17 on 8 cores (VS Code's renderer at ~1.1 cores and the Pixel_9 emulator running beside it). The same files
    alone: mobile 36 / 36, the whole admin suite 2,600 / 2,600; the unit job re-run exactly as `ci:local` runs it
    (`env -u DATABASE_URL pnpm turbo run test --concurrency=4 --force`) — 37 / 37 tasks green (mobile 2,757, admin 2,600, domain 4,388,
    api 1,251, jobs 1,563). Cause: load, by these facts — ⛔ proven. ⇒ 8.2 stays UNTICKED until one full run is 41 / 41.
  - run 4 (HEAD `6b125d3d` — after the three device / browser-pass fixes; the emulator and Metro closed; a FRESH container, 223
    migrations, 0 `clause_versions` rows; load ≈ 2.6, memory 54 % free) — **41 / 41 GREEN** ("ci:local PASSED — 41 job(s) green").
    ⇒ 8.2 ticked on run 4 alone.
- **2026-11-30 — Task 8.5, first half: the ANDROID DEVICE PASS (BigDev: "do the device pass first") — RUN on the Pixel_9 AVD; two
  defects found and fixed; the gate's PASS path ⛔ reachable on the AVD.** Recorded per screen on roster Row 61 (e) (dated line).
  - Set-up: this story's container (`:5461`) + one SQL-seeded approved T&C; the API from the worktree (`IDENTITY_DOCUMENT_BUCKET`
    unset ⇒ the local-disk store); a fresh `expo prebuild` + `run:android --no-bundler` (1 m 1 s); Metro `-c`. ⚠ Metro's file
    watcher (⛔ watchman on this Mac) MISSED edits twice — after every edit Metro was restarted and the served bundle grepped
    for the change before a device step relied on it. The emulator was restarted with the spike's synthetic stills as the
    virtual room's posters and aimed by the emulator's gRPC `setPhysicalModel` (a throwaway node:http2 client in the scratchpad;
    the token read from the emulator's run file, ⛔ printed); `osascript` keystrokes and `screencapture` are refused on this Mac.
  - Defect 1 (`17c6be54`): after a first "Don't allow" the step asked for the camera again AT ONCE (Android allows a second ask),
    so the person's second "Don't allow" became "don't ask again"; and allowing it in Settings left the step on the denied line.
    Now: asked once per visit; a denial (`status: 'denied'`) shows the denied line + "Open settings"; the permission is read
    again when the app returns to the foreground. 2 legs red first; on the AVD one ask, then the denied line; granted from
    outside → "Take photo".
  - Defect 2 (`f38de52f`): TalkBack spoke a refusal TWICE (the announcement, then "… Alert" from an assertive live region on
    the same line) — AC 16 says once. The live region is dropped; 1 leg red first; on the AVD each refusal once, a repeat again.
  - ⚠ The gate on the AVD: the cameras return BLACK stills with a date stamp (proven by copying the still out during the
    gate — removed after); every Aadhaar still was refused "could not read" (fail-closed, correct). ⇒ the Aadhaar copy was
    SEEDED in the database (a placeholder key, ⛔ an object) for the Hindi and the English member to reach the selfie, details,
    review and Submit. The gate's pass path rests on Task 4 (the 108 stills through the real module on this AVD).
  - Also seen, ⛔ this story: `GET /api/v1/member/language` answered 503 `member_language.passport_missing` 32 times — the
    throwaway DB has no `pariwar_passport` row (an environment seed gap); a relaunch mid-signup opens 6.27's "(claim) are you
    family?" prompt and then home — existing routing, the KYC step reached again by `twtp05://kyc`.
  - AVD restored to its arrival state (TalkBack off, the speech engine on, the pose and posters default).
- **2026-11-30 — Task 8.5, second half: the ADMIN REAL-BROWSER PASS — RUN** (roster Row 61 (f), dated line). The first browser
  connected was a Windows Chrome (cannot reach this Mac's localhost); BigDev connected the Mac's Chrome on request. A throwaway
  launcher spec (env-guarded, ⛔ committed, deleted after) seeded three members and two signed-in admins and served the API; a
  stand-in signed-link server logged each image request. Everything in the leg's list was seen (detail with images, both forms,
  the destroy act, the death-report view); each image fetched once, ⛔ Referer, audited before the link. **Fixed:** the selfie tile
  captioned "Photo on record" → "Photo of the member" (BigDev's choice in the question dialog; `6279a110`, one leg red first).
  Observations, ⛔ changed: a successful destroy shows no line (DL12 (f)'s line is only for a pending delete — the tile simply
  goes); the admin sets ⛔ Content-Security-Policy. All servers stopped; the tree clean.

### Completion Notes List

- 2026-11-29 — create-story: ultimate context engine analysis completed — comprehensive developer guide created (three read-only research
  passes + hand re-reads; O1–O7 and PQ1–PQ4 open; ⛔ code).
- 2026-11-29 — validated (v1.1): three read-only verifiers (server code / governance / mobile, admin and test design) at `65bcded1`,
  every critical finding re-read by hand; all findings applied (BigDev: "all"). Open now: O1–O4, O6–O8 for BigDev; PQ1–PQ5 for the
  Panel; ⛔ code.
- 2026-11-30 — dev-story COMPLETE (`bmad-dev-story 3.16`): Tasks 0–8 done. Route E built end to end — the app's photos flow with the
  on-device Aadhaar gate (branch (a), the in-repo ML Kit module), the store and member routes, the staff review and the destroy act,
  retention and the 15-minute sweep, the export list, the member notice, four fences. `ci:local` 41 / 41 on a fresh container (run 4,
  `6b125d3d`); runs 1–3 recorded as run. The device pass (Pixel_9 AVD) and the admin real-browser pass RAN and found three defects,
  each fixed with a red leg first (`17c6be54`, `f38de52f`, `6279a110`). ⚠ The gate's PASS path was ⛔ reachable on the AVD (its
  cameras return black stills) — it rests on Task 4's run of the 108 stills through the real module. Nothing is in production;
  go-live is held by roster Row 61 (legs a–i open; (e), (f) have dated lines, ⛔ marked met).

### File List

The branch against `main` (`git diff --name-status`, at `6b125d3d`; 141 paths):

- modified: `.decision-log.md`
- modified: `_bmad-output/implementation-artifacts/3-13-trustee-validation-of-manually-entered-identity.md`
- added: `_bmad-output/implementation-artifacts/3-16-document-upload-identity-when-digilocker-unavailable.md`
- modified: `_bmad-output/implementation-artifacts/deferred-work.md`
- modified: `_bmad-output/implementation-artifacts/sprint-status.yaml`
- modified: `_bmad-output/planning-artifacts/epics.md`
- modified: `_bmad-output/planning-artifacts/prds/prd-TWT-2026-05-22/prd.md`
- added: `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-11-29-3-16-uploaded-identity-documents.md`
- modified: `apps/admin/src/api/client.ts`
- modified: `apps/admin/src/modules/claim-verification/i18n-en.ts`
- modified: `apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx`
- modified: `apps/admin/src/modules/identity-checks/IdentityChecksPage.tsx`
- added: `apps/admin/src/modules/identity-checks/UploadedDocuments.tsx`
- modified: `apps/admin/src/modules/identity-checks/hooks.ts`
- modified: `apps/admin/src/modules/identity-checks/i18n-en.ts`
- modified: `apps/admin/src/modules/member-status/MemberStatusPanel.tsx`
- modified: `apps/admin/src/modules/member-status/i18n-en.ts`
- modified: `apps/admin/tests/identity-checks-reason-hint.test.tsx`
- modified: `apps/admin/tests/identity-checks.test.tsx`
- added: `apps/admin/tests/identity-documents-review.test.tsx`
- modified: `apps/api/src/audit/audit-sink.ts`
- modified: `apps/api/src/context.ts`
- modified: `apps/api/src/deps.ts`
- modified: `apps/api/src/modules/identity-checks/handlers.ts`
- modified: `apps/api/src/modules/identity-checks/routes.ts`
- added: `apps/api/src/modules/kyc-documents/crypto.ts`
- added: `apps/api/src/modules/kyc-documents/erasure.ts`
- added: `apps/api/src/modules/kyc-documents/handlers.ts`
- added: `apps/api/src/modules/kyc-documents/index.ts`
- added: `apps/api/src/modules/kyc-documents/routes.ts`
- modified: `apps/api/src/modules/kyc/index.ts`
- modified: `apps/api/src/modules/kyc/kyc.handlers.ts`
- modified: `apps/api/src/modules/member-data-rights/handlers.ts`
- modified: `apps/api/src/modules/memorial/handlers.ts`
- renamed: `apps/api/src/modules/memorial/photo-metadata.ts` → `apps/api/src/lib/photo-metadata.ts`
- modified: `apps/api/src/modules/public-pages/memorial-photo-variant.ts`
- modified: `apps/api/src/modules/rtbf/handlers.ts`
- modified: `apps/api/src/modules/withdrawal/handlers.ts`
- modified: `apps/api/tests/integration/_setup.ts`
- added: `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`
- added: `apps/api/tests/integration/kyc/kyc-documents.spec.ts`
- modified: `apps/api/tests/integration/member-data-rights/delivery-and-correction.spec.ts`
- modified: `apps/api/tests/integration/member-home/identity-check-notice.spec.ts`
- added: `apps/api/tests/unit/identity-documents-fence.test.ts`
- renamed: `apps/api/tests/unit/memorial-photo-metadata.test.ts` → `apps/api/tests/unit/photo-metadata.test.ts`
- modified: `apps/api/tests/unit/memorial-photo-variant.test.ts`
- modified: `apps/jobs/src/boot.ts`
- added: `apps/jobs/src/identity-document-sweep.ts`
- modified: `apps/jobs/tests/data-export.test.ts`
- added: `apps/jobs/tests/identity-document-sweep-live.test.ts`
- modified: `apps/mobile/app.config.ts`
- modified: `apps/mobile/app/(signup)/kyc.tsx`
- modified: `apps/mobile/app/_layout.tsx`
- modified: `apps/mobile/components/identity-check/identity-check-notice-keys.ts`
- added: `apps/mobile/components/identity-documents/CaptureStep.tsx`
- added: `apps/mobile/components/identity-documents/ConsentStep.tsx`
- added: `apps/mobile/components/identity-documents/DetailsAndReview.tsx`
- added: `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx`
- added: `apps/mobile/components/identity-documents/aadhaar-gate-ports.ts`
- added: `apps/mobile/components/identity-documents/aadhaar-gate.ts`
- added: `apps/mobile/components/identity-documents/box-mapping.ts`
- added: `apps/mobile/components/identity-documents/capture-files.ts`
- added: `apps/mobile/components/identity-documents/colors.ts`
- added: `apps/mobile/modules/aadhaar-gate/expo-module.config.json`
- added: `apps/mobile/modules/aadhaar-gate/index.ts`
- added: `apps/mobile/modules/aadhaar-gate/package.json`
- added: `apps/mobile/modules/aadhaar-gate/src/AadhaarGateModule.ts`
- modified: `apps/mobile/package.json`
- modified: `apps/mobile/tests/fixtures/app-config-prototype.json`
- modified: `apps/mobile/tests/unit/app-config.test.ts`
- modified: `apps/mobile/tests/unit/identity-check-notice-card.test.ts`
- modified: `apps/mobile/tests/unit/identity-check-notice-copy.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-aadhaar-gate.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-box-mapping.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-capture-files.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-entry-points.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-flow-render.test.ts`
- added: `apps/mobile/tests/unit/identity-documents-import-fence.test.ts`
- modified: `docs/adr/ADR-0034-object-storage-tier-policy.md`
- modified: `docs/knowledge-transfer/adr-index.md`
- modified: `docs/launch-gate-inventory/inventory-roster.md`
- modified: `friction-budget.md`
- modified: `microcopy.yaml`
- modified: `openapi/v1.yaml`
- modified: `packages/api-client/src/index.ts`
- added: `packages/api-client/tests/kyc-documents-client.test.ts`
- modified: `packages/contracts/src/claims/membership-check.ts`
- modified: `packages/contracts/src/consent/consent-record.ts`
- modified: `packages/contracts/src/data-export/data-export.ts`
- added: `packages/contracts/src/kyc/identity-document-storage.ts`
- added: `packages/contracts/src/kyc/identity-documents.ts`
- modified: `packages/contracts/src/kyc/index.ts`
- modified: `packages/contracts/src/kyc/profile.ts`
- modified: `packages/contracts/src/kyc/signup.ts`
- modified: `packages/contracts/src/members/identity-check.ts`
- modified: `packages/contracts/src/members/validity.ts`
- modified: `packages/contracts/src/memorial/photo-storage.ts`
- modified: `packages/contracts/tests/consent.test.ts`
- added: `packages/contracts/tests/kyc-identity-documents.test.ts`
- modified: `packages/contracts/tests/kyc.test.ts`
- modified: `packages/contracts/tests/members-identity-check-notice.test.ts`
- modified: `packages/contracts/tests/members-identity-check.test.ts`
- added: `packages/domain/migrations/0222_identity-documents-enum-values.sql`
- added: `packages/domain/migrations/0223_member-identity-documents.sql`
- modified: `packages/domain/migrations/meta/_journal.json`
- modified: `packages/domain/src/claim/membership-check-approval.ts`
- modified: `packages/domain/src/data-export/assemble.ts`
- modified: `packages/domain/src/encryption/field-classes.ts`
- modified: `packages/domain/src/encryption/index.ts`
- modified: `packages/domain/src/ids/index.ts`
- added: `packages/domain/src/kyc/identity-documents.ts`
- modified: `packages/domain/src/kyc/identity-verified.ts`
- modified: `packages/domain/src/kyc/index.ts`
- modified: `packages/domain/src/member/anonymize.ts`
- modified: `packages/domain/src/member/identity-validation.ts`
- modified: `packages/domain/src/policies/index.ts`
- added: `packages/domain/src/policies/member-identity-document-rls.ts`
- modified: `packages/domain/src/schema/consent_records.ts`
- modified: `packages/domain/src/schema/index.ts`
- added: `packages/domain/src/schema/member_identity_documents.ts`
- modified: `packages/domain/src/schema/member_identity_validations.ts`
- modified: `packages/domain/src/schema/member_kyc_profiles.ts`
- modified: `packages/domain/tests/integration/member/identity-check-notice.spec.ts`
- added: `packages/domain/tests/integration/member/identity-validation-routes.spec.ts`
- modified: `packages/domain/tests/integration/member/identity-validation-rtbf.spec.ts`
- modified: `packages/domain/tests/integration/member/identity-validation.spec.ts`
- modified: `packages/domain/tests/integration/member/workplace.spec.ts`
- added: `packages/domain/tests/integration/rls/member-identity-documents-policy-regression.spec.ts`
- modified: `packages/domain/tests/integration/rls/member-identity-validation-policy-regression.spec.ts`
- added: `packages/domain/tests/kyc/identity-documents-migration-text.test.ts`
- modified: `packages/domain/tests/kyc/identity-verified.test.ts`
- modified: `packages/domain/tests/member/rtbf-anonymize.test.ts`
- modified: `packages/i18n/locales/en/common.json`
- modified: `packages/i18n/locales/hi/common.json`
- added: `packages/platform-adapters/src/identity-document-storage/gcs.ts`
- added: `packages/platform-adapters/src/identity-document-storage/in-memory.ts`
- added: `packages/platform-adapters/src/identity-document-storage/local-fs.ts`
- modified: `packages/platform-adapters/src/index.ts`
- added: `packages/platform-adapters/tests/identity-document-storage/adapters.test.ts`
- modified: `packages/queue/src/index.ts`
- modified: `pnpm-lock.yaml`

## Change Log

| Date | Version | Change |
|---|---|---|
| 2026-11-29 | v1.0 | Created (`bmad-create-story 3.16`, own worktree off `f6011d6b`): DL1–DL13 proposed; O1–O7 for BigDev at Task 0.2; PQ1–PQ4 for ONE Panel note at Task 0.5; the masking spike first (Task 1); go-live Row 61. ⛔ code. |
| 2026-11-29 | v1.1 | Validated (`bmad-create-story validate 3.16`; three read-only verifiers + hand re-reads; BigDev: "all"). Critical: the destroy act and the image read get their own reach rule DL8a (O8 — 3.13's "awaiting a check" refused `pending-fee`, confirmed and terminated members); Trap 2 rewritten (drizzle runs every pending file in ONE transaction — ⛔ literal of a new pgEnum value anywhere in the run); abandoned drafts swept in any state (`draft_abandoned`, DL7 (a2)); the A route refuses E's values (DL2 (h)) and the E form gets its own route; member words no longer promise a deletion no route reaches (withdrawal / erasure unreachable until `3-14`); the typed-in button, words and test kept, a NEW documents button (O1 reworded, open to everyone); O5 → PQ5 (the Panel's). Also: `-210` cl.2 grounds none of the values (each reaches a member), each value's authority named; PQ1 re-based on `-508` (+ PQ1 (b) the unreadable-photo recourse); PQ4 quotes the note as put + counsel; DL11 (c) quoted whole; Row 61 (b) widened, (h) added; the coherence CHECK's arms written out; lockstep mirrors added (F4, F8, F21); one intake lock first (I9); binary envelope framing; consent version constant; export `identityDocuments` top-level; upload compensation guard; Trap 4 un-inverted; the image GET reads the death report without the lock (generic 409); `kind` in the query; friction-budget row; `expo-camera` config and cache folders; AC 13 fences re-keyed; AC 4's gate injected and fail-closed on QR; history and console label maps (AC 18); jsdom blob stubs; a11y mock; spike library facts (F32, F34–F37); entry points (AC 19). Then a fresh review of the PATCH diff: 2 HIGH / 7 MEDIUM / 7 LOW, all the pass's own, all applied — the destroy act's record was unwritable (DL2 (h)'s `'destroy'` rule), a person whose photo is destroyed outside a check is told nothing (now PQ1 (c)), `-504` item 1 amended by name for the copies, `documents_reviewable` narrowed, `-210` grounds none of the values, the withdrawal leaves object deletion to the sweep, sweep marks re-read under the lock, the object-deleted recorder fenced, the E route's audit, out-of-scope is a 403, the `-502` item 2 quote verbatim. ⛔ code. |
| 2026-11-29 | v1.2 | Task 0.2 complete (O1–O8 answered; O2 "Plain bytes + signed URLs"); the Panel note written, sent and RULED (`-531`: Q1 (a) approved, Q1 (b) B → row `3-16a`, Q1 (c) A, Q2–Q5 A; Q4's "open" = the Aadhaar photo only); the author-commit renumbered `-532`; the words approved (DL12a). ⛔ code. |
| 2026-11-30 | v1.3 | Dev-story COMPLETE (`bmad-dev-story 3.16`): Tasks 1–8 built and recorded — the gate spike and branch (a); schema `0222` / `0223`; the store, member routes, staff review, destroy act, retention, sweep, export, notice, fences. `ci:local` 41 / 41 (run 4, `6b125d3d`). Device pass (Pixel_9 AVD) and admin browser pass RUN — three defects fixed (camera asked twice, a refusal spoken twice, the selfie caption); the gate's pass path ⛔ reachable on the AVD. Status in-progress → review. |
