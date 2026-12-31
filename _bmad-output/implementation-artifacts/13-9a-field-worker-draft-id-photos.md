---
baseline_commit: 6c196196e
---

<!--
v1.0 - created 2026-12-30 by bmad-create-story, on branch `story/13-9a-field-worker-draft-id-photos` in its own worktree
(`.claude/worktrees/13-9a-draft-id-photos`), cut from `origin/main` `c329403c9` after `git fetch origin`.
Written from: the epic stub, Story 13.9 (AC10, Tasks 10-13), the rulings, three read-only code traces and the author's own reading of the
files the build changes. No test run, no code written.
v1.1 - validated 2026-12-30 by `bmad-create-story validate 13.9a` (two fresh-context read-only verifiers, phone and rulings; the author read
the server half): 20 findings, all applied (BigDev, "all"). QD6-QD8 added, PROPOSED, not answered. No test run, no code written.
v1.2 - 2026-12-30: BigDev's own change to the worker's Start screen added (QD9, DECIDED; AC15): the mobile number is typed twice, the first box
hidden. QD2 points to the new Panel note on a face photo of everyone.
v1.3 - 2026-12-30: QD1-QD8 ANSWERED, all A, and the lines approved (BigDev: "all A, Hindi ok") -> `2026-12-30-732`. `main` has moved (row 6-41
landed): rebase at Task 0.1.
v1.4 - 2026-12-30: BigDev removed the "who saw / who sees" sentence from the consent screen (`-732` item 11). It is the Panel's (`-709` Q6 A), so
they are asked; the photo switch stays off until they answer.
v1.5 - 2026-12-31: rebased onto `main` `6c196196e` (209 commits; the three commits unchanged line for line) and validated again (one reader, reading only):
12 findings, all applied (BigDev, "apply all"). No test run, no code written.
v1.6 - 2026-12-31: AC16 added (BigDev, "can't we build this fix in 13.9a"): the line before DigiLocker, and where the last four Aadhaar digits are read from.
v1.7 - 2026-12-31: that line is only shortened (BigDev: "drop this"); real Aadhaar photos also wait for row 3-16b (the QR code is checked, not hidden).
v1.8 - 2026-12-31: row 3-16b is DROPPED (BigDev); the photos no longer wait for it, and the QR code stays hidden as built.

ADDRESSING RULE: never cite a line number into `.decision-log.md`, `deferred-work.md`, `sprint-status.yaml` or the roster. Code is cited
by function.

NUMBER FLOORS (2026-12-31, over every local branch and every worktree's files, uncommitted ones included - re-take before each commit; the
later lander renumbers):
- decision >= `-755` (`-744` on main; `-745` to `-754` on unlanded branches; `-732` is this story's)
- migration >= `0275` (`0274` on main, none higher on a branch); the journal `when` must be greater than `1798287420000`
- `PERMISSION_CATALOG_VERSION`: this story adds NO key (86 on main)
- roster: no new row (Rows 78 and 61 carry it); 5-15's branch takes Row 84
- DLT: none
- ledger letter after `2026-12-31bd` (this story's)
-->

# Story 13.9a: A Field Worker Photographs the Person's ID Documents Into the Draft `[SURFACE]`

Status: done

> **Task 0:** QD1-QD9 and the new lines are decided (`2026-12-30-732`, committed alone) and the branch is rebased (2026-12-31). At dev-story: fetch again and
> re-take the floors. **One Panel question holds only go-live:** BigDev removed the sentence the Panel approved about who saw and who sees the photos
> (`-709` Q6 A). Question 6 of `trustee-panel-routing-note-2026-12-30-a-fresh-face-photo-of-every-member.md` asks the Panel to agree. ⚠ That note is
> WRITTEN, NOT SENT (BigDev, 2026-12-31): the Panel has not been asked yet. Build WITHOUT the sentence; `REGISTRATION_DRAFT_PHOTOS_ENABLED` stays off until
> they answer. The Aadhaar check on the phone stays as built: the first eight digits and
> every QR code are hidden (BigDev, 2026-12-31).

> ✅ **2027-01-01 — ANSWERED.** The note was put and ruled, all seven A: [`2027-01-01-773`](../../.decision-log.md#decision-2027-01-01-773) (DR + KB). Item 6 agrees the sentence is left out, so the build as it stands is what was ruled, and the
> Panel no longer holds go-live. Where text below says the note is not sent or the Panel not asked, it was true on 2026-12-31. Items 1 to 5 and 7 are ⛔ this story.

## What this story is, in one paragraph

A field worker sitting with a teacher can photograph the teacher's PAN card, masked Aadhaar and face into the registration they started.
The photos are part of the draft: the worker never sees them again. When the teacher gets to the identity step on their own phone and
chooses to send photos, they agree to the Trust keeping photos, see each
photo, and either use it or take their own. A used photo becomes the teacher's own identity photo, the same as if they had taken it. A
photo nobody uses is deleted when identity is sent another way, when the draft ends, or on day 30.

One small thing beside the photos: when a worker starts a registration they type the mobile number **twice**, so that a wrong number, and with it
someone else's ID photos on a stranger's phone, becomes rare (AC15).

And one correction on the identity step: the line people read before DigiLocker says we *"only read"* three things, which is untrue, and in one of the two
file formats those digits are read from the wrong end (AC16).

## Read first: where earlier text differs from the code

| Story 13.9's text says | What the code does today | So this story |
|---|---|---|
| "All deletes through ONE function ... marks its photos" (I18) | `removeRegistrationDrafts` only deletes rows; a comment marks the place | Adds the marking there |
| (nothing about Stop) | Stop after a text went is an UPDATE in `applyDraftStop` (`keep_bare`), **outside** the remover | Must mark photos there too |
| AC10: photos are marked when identity is submitted by another route | No hook exists; three handlers move `pending-kyc` to `pending-fee` | Hooks all three |
| "section" includes the three photos | Four sections; their flags are generated from columns on `registration_drafts` | Photo flags come from the photo table |
| Task 10: `object_deleted_at` | Not built | Not needed: the row is deleted once its object is gone |
| Task 12: "PQ6 sentence ... under a new consent version" | Consent is checked by **exact** version | Upload and retake must accept either version (AC5) |
| Row 78: "(h) and PQ6 hold only the photos" | One switch, `REGISTRATION_DRAFTS_ENABLED` | Photos get their own switch (AC13) |
| (nothing) | **The flag `kyc_manual_fallback` is named backwards:** ON means DigiLocker is the only way, so photos are CLOSED (`manual-fallback-seam.ts`) | Asks `isManualFallbackEnabled(...)`, never the flag |
| AC10: the person "uses all three or retakes any" | A worker may have taken one or two | Offers whatever was taken (AC6) |

## Story

As a **field worker**,
I want **to photograph a person's PAN card, masked Aadhaar and face into the registration I started for them**,
so that **they only have to check the photos and agree.**

As a **person someone has started a registration for**,
I want **to see each photo before the Trust keeps it as mine, and to take my own instead**,
so that **no photo of my cards is used without my having looked at it.**

## Policy meaning (AI-10-1)

**This story introduces and changes no predicate that gates a member's access to a benefit.** Photos a person uses give the same identity
strength (`documents_uploaded`) and the same staff check as photos they took. The new predicates gate the worker's tool. In the person's
terms: *"A field worker can photograph your cards only while your Pariwar lets people send photos, and a photo they took becomes yours only
if you agree and choose to use it."*

**Niyamavali:** section 2.1 (b) (English and Hindi) makes identity verification a condition of membership and names no method. No
conflict. It is a rulebook, not a ratified spec. 13.9 found it silent on field workers.

## The decisions this story builds on (re-quote at Task 0.1 by decision id)

- **`2026-11-27-516` Q1 C (Trustee-ratified).** The field worker fills in *"details, workplace, ID photos, nominees"*, never health
  answers, with no one-time code. Told, not ratified: *"photos are taken inside the app, no copy in the worker's phone, an Aadhaar photo
  shows only its last four digits"*. Q2 A: *"30 days, then it and its photos are deleted for good"*.
- **`2026-11-27-522` D2 A (Trustee-ratified).** *"a **"This wasn't me"** button deletes it at once and tells the District Admin"*. `-709` Q7
  keeps only the typed name and the number after that press, so photos still go **at once**. The one exception is stated under "Costs".
- **`2026-12-02-547` Q5 A (Trustee-ratified).** Where the Trust has made DigiLocker the only way, sending photos again is *"Not offered there
  either, as the photo route is not"*. It rules the re-send; QD2 applies the same rule to a worker's photos.
- **`2026-12-29-709` Q6 A (Trustee-ratified; ⚠ NOT SHOWN, by BigDev, 2026-12-30; the note that asks the Panel to agree is not sent yet).** For a draft's photos, verbatim: *"The field worker who took these photos saw your cards.
  From now on, only the District Admin for your district and the Pariwar Admin see the photos."* / *"जिस फील्ड वर्कर ने ये फोटो ली हैं,
  उन्होंने आपके कार्ड देखे हैं। अब से इन फोटो को केवल आपके ज़िले के ज़िला एडमिन और परिवार एडमिन देखेंगे।"* 
  (The Hindi spells फोटो without the nukta that nearby lines use. It is the ratified text; do not "fix" it.) ⚠ Kept here for
  the day the Panel says no: then this line goes back in, byte for byte, as the THIRD line of the consent screen's list, where `consent_who` stands for self-joiners. Re-check at Task 0.1.
- **`-709` Q13 A, Q8 A, Q2 A.** The typed name is shown before Continue. What the person has sent on stays after "This wasn't me"
  (so photos they chose to use stay: the author's reading of *"any screen they had already sent on"*; Q8's own list does not name photos).
  Q13 as put told the Panel that a stranger with a mistyped number would see everything typed *"and, later, the ID photos"*. It was **not**
  told that the stranger could USE them (QD8).
- **`2026-12-26-661` QE1 A, QE3 A (author).** Photos are this row. The worker's session is write-only.
- **`2026-11-29-531` Q2 A, Q4 A, Q5 A (Trustee-ratified).** A self-signup's photos go 30 days after the last one was sent; staff may delete an
  Aadhaar photo showing the whole number; the member's data download says *"when it was taken"*. The first two apply to an adopted photo
  unchanged; for the third see QD6.
- **`2026-11-29-532` DL3, DL6 (author).** In-app camera only; plain bytes in their own bucket; each read is one audit line written before a
  300-second link.
- **`2026-12-09-568`.** TalkBack is non-blocking.

### Whose decision is each edge (template section 0)

| Edge | Whose | Where |
|---|---|---|
| Who the person is told sees the photos | The Panel's: ruled (`-709` Q6 A), BigDev asks to drop it | Question 6 of the 30 December note; go-live waits |
| How long photos are kept | Ruled | `-516` Q2 A, `-531` Q2 A |
| What stays after "This wasn't me" | Ruled | `-709` Q8 A |
| A line on the identity choice screen; the words | BigDev | QD1, Task 0.2 |
| Photos refused where the Pariwar has closed sending photos | BigDev, following `-547` Q5 A | QD2 |
| A photo sent after the person has already done identity | BigDev | QD3 |
| A separate switch; how "optional" is shown | BigDev | QD4, QD5 |
| The date an adopted photo carries | BigDev | QD6 |
| Telling staff that a paid field worker took the photos | Probably the Panel's (a disclosure): recorded as open, not built | QD7 |
| Telling the Panel that a stranger could use the photos | BigDev decides whether the next note carries it | QD8 |
| Data-processor contract; holding a non-member's ID photos before consent; masked copy | Counsel | Row 78 (b), Row 61 (b) |

## Build decisions (ANSWERED 2026-12-30, all A, `2026-12-30-732`; the other options are kept as put)

| # | Question | Options | Cost of (A) |
|---|---|---|---|
| **QD1** | Does the identity choice screen say the worker took photos? | **(A) Yes, one line** above the buttons; DigiLocker stays first. / (B) No. | One more Hindi line. Without it (B), a person who picks DigiLocker or typing never learns the photos were there to use. |
| **QD2** | The Pariwar has closed sending photos (DigiLocker is the only way) | **(A) The worker cannot photograph.** / (B) Collect anyway. | Small: if the rule is lifted while a draft is open, no photos are waiting. (B) holds ID copies nobody can use. BigDev (2026-12-30) wants from EVERYONE a fresh face photo, a PAN number and the last four Aadhaar digits (read from the card photos where there are any), and DigiLocker to count only once the faces match: new rules for the Panel (`trustee-panel-routing-note-2026-12-30-a-fresh-face-photo-of-every-member.md`, not sent), its own row later, and not built here. There the worker could take the face where DigiLocker is the only way, never the cards. |
| **QD3** | The person finished identity, never pressed Continue, and the worker sends a photo | **(A) Accept it, say nothing different.** It is never offered and is deleted when they join, or on day 30. / (B) Refuse with "The person is finishing it". | An ID photo that can never be used is held for up to 30 days. (B) tells the worker the person has signed in, which AC1 of 13.9 keeps from them. Photos sent BEFORE they finished identity are deleted then (AC8), so in this same rare case an "added" can turn back to "not added". Rare: the person's draft read must have failed every time. |
| **QD4** | One switch or two? | **(A) A second one, `REGISTRATION_DRAFT_PHOTOS_ENABLED`, off by default.** / (B) The drafts switch alone. | One more setting at go-live. (B) turns photos on with drafts although Row 78 (h) may be unmet. |
| **QD5** | How the worker sees photos | **(A) Optional.** "Added" or "not added", never "needed". / (B) As required parts. | A worker may skip them. (B) is untrue: a person can use DigiLocker. |
| **QD6** | Which date does a used photo carry? | **(A) The day the person used it.** / (B) The day the worker took it. | Their data download shows that day, not the day it was taken; and a photo used on day 29 can be kept until about day 59 if they never finish. With (B) a photo used on day 29 could be deleted the next day, while they are still joining. |
| **QD7** | Do staff see that a paid field worker took the photos? | **(A) Not now; an open item with an owner.** / (B) Ask the Panel before this goes live. | Staff check photos without knowing that the person who gains from the registration took them. The audit log can answer it afterwards. |
| **QD8** | Tell the Panel that a stranger with a mistyped number could USE the photos as their own? | **(A) Yes, one told line in the next note.** / (B) No. | One more line for the Panel to read. |
| **QD9** | How is a wrong mobile number caught when a worker starts? | **DECIDED by BigDev, 2026-12-30:** two boxes, "Mobile number" and "Confirm mobile number". The first does not show the digits; the second does. The same: go ahead. Not the same: fill both again. Not a code by text (`-516`: *"no OTP required"*; people may not want to share one). | It replaces the "Is this number right?" screen (amends `-661` QE6's *"shown back before anything is saved"*). It catches a wrong key, not a number that was misheard or is not the person's: the text, the name shown before Continue, "This wasn't me" and the staff check remain for those. |

## Names at a glance

| Name | Meaning |
|---|---|
| **draft photo** | One `registration_draft_photos` row and its object. Kinds: `pan_card`, `aadhaar_masked`, `selfie` (`IDENTITY_DOCUMENT_KINDS`) |
| **pending** | Row written, object not yet confirmed stored (`stored_at` NULL). Never shown, never offered |
| **held** | `stored_at` set, `doomed_at` NULL. At most one per draft and kind |
| **doomed** | `doomed_at` set: to be deleted, object first, then the row |
| **adopt** | The person's act that turns a held draft photo into their own identity photo, pointing at the same object |

## Acceptance Criteria

**AC1 - The worker takes the photos.** *Given* photos are open (AC13) and the worker's own draft is undecided, *when* they open one of
three photo parts, *then* they photograph it with the same capture step a person uses: in-app camera only (no gallery, no file pick),
screenshots blocked, a preview of exactly what will be sent, Use or Retake. **All three use the back camera**, the person's face included
(`CAPTURES` uses the front camera for self-signup). The Aadhaar still passes the on-device gate and only the blanked image is uploaded. On a
phone where the gate is not available the worker reads so **before** the camera opens, and the other two still work. The words speak about
the person ("the person's PAN card"), not to them. A second photo of a kind replaces the first.

**AC2 - The server.** `POST /api/v1/field-worker/me/registrations/:draftId/photos?kind=` (multipart, one field `file`, `Idempotency-Key`
required). Refusals in this order: 404 the drafts switch is off; 403 `field_worker.not_active`; 429; 409
`registration_draft.photos_closed` (AC13, QD2), before the body is read; the missing key and "in progress" answers of `tenantWrite`; the body
checks, with the SAME codes and status as the member upload (`kyc_documents.field_not_allowed`, `.empty`, `.unsupported_type`, `.too_large`,
`.unreadable`; JPEG by magic bytes, metadata stripped, 10 MiB); then the draft rules every section save uses (`checkDraftSave`: another
worker's, gone, expired or stopped is 404 `registration_draft.not_found`; accepted or past signing up is 409
`registration_draft.already_accepted`). The draft rules are checked before the object is stored and again under lock in the transaction
that makes it held. A pending row that is gone or doomed by then (AC3) is 409 `registration_draft.changed_meanwhile` (the existing
`RegistrationDraftChangedMeanwhileError`), never a 500. No transaction is open during the body read, the KMS call or the storage put. The answer is the existing write response
(ids, dates, flags): no name, no key, no link.

**AC3 - No object without a row.** The `pending` row is committed BEFORE the storage put. A second transaction dooms the previous held photo
of that kind and sets `stored_at`, with the audit line `registration_draft.<kind>_saved`. It refuses a pending row that is gone or already
doomed (the draft was stopped and re-opened during the upload): a doomed photo never becomes held. The request never deletes an object after a
COMMIT that might have landed: whatever is not held is left pending, and the hourly job deletes a pending row and its object once it is an
hour old. If the final transaction refuses because the draft has ended meanwhile, the request deletes the object itself, best effort.

**AC4 - What each side sees.** The worker sees, per kind, "added" or "not added", never an image; an added one says that taking a new one
replaces it. The worker's upload gets 120 seconds too. After every upload that settles (saved, refused or timed out) the list is read again, so the draft screen is true when they
return to it. **Photo flags are answered, and shown, only while the draft is undecided:** once the person presses Continue the worker's line
says "The person is finishing it" and nothing about photos, or "added" would turn to "not added" when the person used one. The person's first
screen names the added photos in a sentence of their own.

**AC5 - The person's own consent comes first.** *Given* the person has pressed Continue, is at the identity step, and there is a held draft
photo of a kind they do not already hold, *when* they choose to send photos, *then* they see the consent screen with every existing line
**except *who sees them* (`kyc_documents.consent_who`), which is left out**, and they tick it themselves. (*"Only the District Admin ... and the
Pariwar Admin see them"* would be untrue: a field worker saw the cards. Do not show it here.) It records `identity_document_storage` with a NEW
version (`identity-document-storage-field-worker-2026-12-30`), even if they already agreed to the self-signup version. Upload, retake and
`consent_current` accept **either** version; the photo link and adopt require the **new** one. No worker act records any consent. If nothing
is offered any more when they tick, the server records nothing and answers 409 `kyc_documents.no_field_worker_photos`; the app reads the
status again and shows the ordinary consent if one is still needed. Nothing on this screen says "no"; the existing typed-route link stays.

**AC6 - Seeing and choosing.** After consent the person sees every offered photo (one, two or three), each labelled, with its own **Retake**,
one **Use** button for all, and the typed-route link. Use is enabled only when every offered photo has actually loaded on the screen; a photo
that does not download, or does not draw, shows "Try again". Each link is short-lived (300 s), written to the audit log before it is made, and
the screen blocks screenshots. A download gets 120 seconds (`UPLOAD_TIMEOUT_MS`), not the app's usual 15: three photos of several MB each would
never all arrive on a slow line, and Use would stay disabled for ever. Retake opens the ordinary capture step for that kind, then returns to the list while anything is still offered.
**Retake can always be left:** a visible control and the phone's Back return to the list, also from "camera refused". Where the phone cannot
check an Aadhaar (every iPhone today, `3.16-W2`), the Aadhaar has no Retake and a line says so; the worker's photo stays usable and the typed
route stays open. A kind the person holds themselves is never offered again and is never replaced by the draft's.

**AC7 - Adopt.** `POST /api/v1/member/kyc/documents/from-field-worker {kinds}`, only for the session member who accepted the draft, only in
the gate's `signup` mode. In ONE transaction, for each kind not already held: the member's copy is stored with
`kyc.storeIdentityDocumentCopy`, pointing at the SAME object (its key re-encrypted for the member class before the transaction), and the
draft's photo row is deleted. `captured_at` is left to its default (QD6), so `-531`'s 30 days start at adoption. The audit line is written
**audit-or-throw** (`withCompensatingAudit`), because it is what ties the photos to the draft and its worker: no line, no adoption. A repeat,
or a kind no longer there, changes nothing and answers the current status. The flow then asks for whatever is still missing, then name, date
and review.

**AC8 - Identity sent another way.** DigiLocker confirm, the typed route and the photo submit each mark every draft photo still on the
person's number as doomed, in the same transaction as the move to `pending-fee`, under a SAVEPOINT: a failure is logged (ids only) and never
fails the identity step. This applies whether or not the draft was accepted.

**AC9 - Every way a draft ends.** Refused ("This wasn't me"), stopped (both kinds of stop), replaced, submitted at joining, erased, past day
30: held and pending photos are doomed in the same transaction. After "This wasn't me" and after Stop the objects are deleted right after
the commit; otherwise the job does it. Photos the person had already adopted are theirs and stay (`-709` Q8 A). If the draft ends while the
person is looking at its photos, the photos and their files go from the screen at once and a line says so; the flow moves on **only when the
identity screen is the one in front** ("This wasn't me" is a screen OVER it: moving on underneath would open the camera behind "Done").

**AC10 - Deletion.** The hourly `registration_draft.purge` job, after expiring drafts, deletes (a) every photo that was stored and is
doomed and (b) every row never marked stored that is over an hour old, doomed or not: object first, then the row; retried every run without
limit, oldest first, and never the same one twice in a run, so one that always fails does not hold up the rest; an alarm when one is still
there 24 hours after it became due. **A row not yet stored is never touched in its first hour**, by the
job or by the delete after Stop or "This wasn't me": its upload may still be writing the object. It keeps the bound-role guard and runs
whatever any switch says.

**AC11 - Erasure.** Erasing a member dooms any draft photos of theirs (through the remover); adopted photos are erased as the member's
identity photos already are.

**AC12 - Nothing left on a phone.** Worker: capture files are deleted on upload, retake, leaving the screen, app start and sign-out. Person:
a photo fetched for viewing is a file in the identity flow's own cache folder, deleted on leaving the step (sign-out leaves it too) and by the
start-up sweep. A download that fails, times out or finishes after the step has gone deletes whatever it wrote. The image is never given to
`<Image>` as a remote URL (Android would keep it in its image cache). No photo, link or photo list is persisted.

**AC13 - Switches.** Photos are open for a worker only when `REGISTRATION_DRAFTS_ENABLED=1` AND `REGISTRATION_DRAFT_PHOTOS_ENABLED=1` (new,
off by default) AND `isManualFallbackEnabled(deps, tx, {pariwarId, memberState: 'pending-kyc'})` answers **true**. ⛔ Never read the flag
`kyc_manual_fallback` itself: ON means photos are CLOSED. The list answers `photosOpen`; when false the worker's app offers no photo part.
- **Turning off either environment switch** stops only NEW photos: a person can still see and adopt, and the job still deletes.
- **When the Pariwar closes sending photos** (the third condition), the person can no longer see or adopt either: `gate()` answers 409
  `kyc.manual_fallback_disabled` first, for everyone, as today. QD1's line is not shown. The photos go by AC8, AC9 or day 30.

**AC14 - Records.** New table under forced row security with exact grants for both roles; the breach runbook; an addendum to ADR-0034;
dated lines on roster Rows 26, 53, 61, 64 and 78; `deferred-work.md` (Task 9).

**AC15 - The number is typed twice (QD9).** *Given* the worker's Start screen, *then* it has two number boxes and the name. **Mobile number**
shows dots, never the digits; **Confirm mobile number** shows them. *When* they press Start with two numbers that are the same (compared after
the usual clean-up, so spaces and +91 do not matter), *then* the registration starts at once, with no "Is this number right?" screen. *When* they
differ (one of them left empty counts as different), *then* nothing is saved or sent, **both boxes are emptied**, the first gets the focus, and the line is shown and announced; the name stays.
Two equal numbers that are not a valid mobile number, and two empty boxes, get `registration.mobile_invalid` and also empty both. After a failed or unanswered start the boxes keep what was typed, so the
same press repeats under the same key. The server is not changed.

**AC16 - What we say before DigiLocker is true.** *Given* the identity choice screen, *then* `kyc.consent_explainer` says only that
DigiLocker will ask for permission (the words are in "New lines"): its second sentence is dropped, and nothing about what is kept replaces it. No other line on that screen changes. *And* `aadhaarMaskedId` holds the last
four digits of the AADHAAR number in both formats: from a reference id (UIDAI's offline file: the last four digits FIRST, then `YYYYMMDDHHMMSSmmm`) the
FIRST four; from a `uid` (masked `xxxxxxxx1234`, or whole) the LAST four; `XXXX` when there are not four. ⛔ The full number is never kept or logged.
⛔ The sentence about sharing a PAN from DigiLocker is NOT shown here: nobody can share one yet (a later row, if the Panel agrees).

## Invariants (each has a test that fails when it is broken)

- **P1.** No response to a worker's session holds a photo, a link, an object key or a byte count.
- **P2.** No link to a draft photo exists without the person's own consent of the new version.
- **P3.** Only the member who accepted the draft, still `pending-kyc`, adopts; the id comes from the session, never from the phone.
- **P4.** An object has one owner: adoption deletes the draft's photo row in the same transaction, so no draft cleanup can delete a member's photo.
- **P5.** Every way a draft ends or empties dooms its photos in that transaction.
- **P6.** No object exists without a row that will lead the job to it.
- **P7.** An Aadhaar still leaves a phone only after the gate passed it.
- **P8.** No object key or link in a log line, audit payload, idempotency result or `requestPayloadHash`; no draft id or member id in the
  object's path (it is visible in a signed link).
- **P9.** A worker's answers do not change because the person used, retook or refused a photo after Continue.
- **P10.** No start request leaves the phone unless both boxes hold the same valid number.
- **P11.** The digits kept from DigiLocker are the Aadhaar number's own last four, never part of a date.

## Tasks / Subtasks

### Task 0 - Before any code

- [x] 0.1 (Rebased 2026-12-31 onto `6c196196e`; backup `backup/13-9a-pre-rebase-2026-12-31`.) At dev-story: `git fetch`; rebase if `main` moved; re-take the number floors over all branches and worktree files; re-quote the decisions by id.
- [x] 0.2 The new lines are approved (BigDev, "Hindi ok"; `-732` item 10; they pass the tone rules). The whole consent screen was shown to BigDev on
  2026-12-30: the "who sees them" sentence is removed; the last line ("you do not have to send photos") was explained and is unchanged unless
  BigDev says otherwise. If the Panel has answered question 6, build what they ruled.
- [x] 0.3 QD1-QD9 are `2026-12-30-732` in `.decision-log.md`, committed alone; its dated line of 2026-12-31 too.

### Task 1 - Schema (AC3, AC9, AC10, AC14; P4-P6)

- [x] Migration, hand-written, plus journal entry. `registration_draft_photos`: `photo_id` PK, `pariwar_id`, `draft_id` (**no FK**, so a
  doomed row outlives its draft), `kind` (CHECK, three values), `storage_object_key_ciphertext` NOT NULL, `byte_size` > 0, `captured_at`
  default `clock_timestamp()`, `stored_at`, `doomed_at`. Partial UNIQUE `(draft_id, kind)` where stored and not doomed. Indexes for the
  flag lookup and for the job's two selects.
- [x] Guard trigger: everything frozen except `stored_at` and `doomed_at`, each set once.
- [x] Forced RLS and per-command policies. `twt_app`: SELECT, DELETE, column INSERT (not `captured_at`, `stored_at`, `doomed_at`), UPDATE
  (`stored_at`, `doomed_at`). **`twt_service`: SELECT, DELETE, UPDATE (`doomed_at`)** - the purge runs the remover as the jobs login, and
  without this it is 42501 in production only, while CI stays green.
- [x] Drizzle table goes IN `schema/registration_drafts.ts` (a fence pins which files name `REGISTRATION_DRAFT_FIELD_CLASS`). Key column is
  `piiColumn(1, REGISTRATION_DRAFT_FIELD_CLASS)`, `rowKey = draft_id`. `storageobjectkey` is already censored.
- [x] Object path, minted by the server: `pariwar/<pariwar>/registration-drafts/<photo_id>`, a random id, no draft or member id (P8). It keeps
  this path after adoption.
- [x] Extend `integration/rls/registration-drafts-policy-regression.spec.ts` (its `TABLES`, exact grants, FORCE) and
  `integration/registration-draft/jobs.spec.ts` (`becomeJobsLogin`) to the new table and statements.

### Task 2 - Domain (AC2, AC3, AC7-AC10; P4-P6)

- [x] New `packages/domain/src/registration-draft/photos.ts`: the only writer of the table (add a fence, with
  one plant it must catch and one read it must let through: AI-11b-6). Insert pending; make held (dooming
  the previous one; only a row that is still pending and NOT doomed, else throw `RegistrationDraftChangedMeanwhileError`); doom by draft ids; doom by member (number index, drafts
  locked first); read offered kinds; lock one held photo; delete an adopted row; select what the job must delete (oldest first, minus the
  ids tried this run, as `selectIdentityDocumentObjectRetries`). **It calls no encrypt or decrypt function** (the crypto fence counts
  exactly two, in `crypto.ts`): the API seals with `sealDraftValue` and opens with `openDraftValue`.
- [x] `remove.ts`: **delete the draft rows first, then doom the photos of the ids returned** (same transaction). The other order deadlocks
  with adopt, which holds the draft row and then takes the photo row.
- [x] `commands.ts` `applyDraftStop`, `keep_bare` arm: doom the photos too.
- [x] Flags: `REGISTRATION_DRAFT_SECTIONS` stays the four column-backed sections; add the three photo flags as `EXISTS` subqueries in
  `SECTION_FLAG_COLUMNS` / `sectionFlagsOf`; true only for a held photo of an UNDECIDED draft (P9). **Qualify the outer column**
  (`p.draft_id = <outer alias>.draft_id`): an unqualified `draft_id` binds to the photo table and is always true. The outer alias differs
  between `REF_COLUMNS`, `pageOwnDrafts` and `readPersonsDraft`.
- [x] `readPersonsDraft`, accepted arm: the held photo kinds, empty once the member is past `pending-kyc`.
- [x] Lock order, written in `photos.ts` and proven with two connections: intake lock, then `member_joining:<member>`, then worker row
  (`FOR NO KEY UPDATE`, worker routes only), then draft row, then photo rows. Nothing may take the intake lock while holding `member_joining`.
- [x] On the worker's and the person's routes, every read and lock of a photo requires its draft's `expires_at > clock_timestamp()` (expired but
  not yet purged is gone). Dooming and the job's selects do NOT ask it.
- [x] `tests/registration-draft/fences.test.ts`: add `registration-photos.ts` to the no-health-question roots.

### Task 3 - Contracts and client (AC2, AC4-AC7, AC13)

- [x] `RegistrationDraftSections` gains `pan_card`, `aadhaar_masked`, `selfie`. `RegistrationDraftsPage` gains `photosOpen`.
  `RegistrationDraftContents` gains `photos` (kinds). Tests that pin the four section keys: contracts `registration-drafts.test.ts` (keys
  equal the domain tuple plus `IDENTITY_DOCUMENT_KINDS`), domain `commands.spec.ts`, API `worker.spec.ts`, api-client
  `registration-draft-client.test.ts`, mobile `registration-draft-render` and `field-worker-registrations-render`.
- [x] `KycDocumentsStatusResponse` gains required, nullable `from_field_worker: {kinds, consent_current}` (null in re-send mode and when
  nothing is offered; the `resend` handler answers this schema too and must send null). It carries no worker name: the photo screens say
  "the field worker", so they need no second read and no key-service call. `KycDocumentsConsentRequest` gains optional
  `for: 'field_worker_photos'`. New link and adopt schemas. New consent version constant in domain and contracts, pinned equal.
- [x] api-client: worker `uploadRegistrationPhoto(draftId, kind, form, key)` (`createFieldWorkerClient` must take `callMultipart`); member
  link and adopt; consent takes the variant. The mobile wrapper is `lib/field-worker-api.ts` (`workerCall`).
- [x] Fixtures that go red without the new field (contracts tests are outside `tsc`): contracts `kyc-identity-documents.test.ts`; api-client
  `kyc-documents-client.test.ts` (status and re-send); mobile `identity-documents-flow-render.test.ts` (every `status`).
- [x] OpenAPI: add the upload route to `packages/contracts/scripts/emit-openapi.ts` beside the other worker routes, `photosOpen` and the flags;
  regenerate `openapi/v1.yaml`. The member photo routes have no entry today and get none.

### Task 4 - Worker API (AC1-AC4, AC9, AC13)

- [x] Move `readUpload` and the magic-byte / strip / size checks out of `kyc-documents/handlers.ts` into
  `kyc-documents/photo-upload.ts`, used by both. Do not copy them.
- [x] The upload route goes in a NEW file `field-worker-self/registration-photos.ts` (a config test pins `registrations.ts` to six routes),
  with the same switch `onRequest` hook, guard, `field_worker.self_register` and a per-worker write limit. Use `tenantWrite`: body read,
  checks, seal, pending row and put all happen in `prepare` (no transaction open); `run` makes it held. Namespace includes draft and kind.
  The body-check errors are `ApiError`s and pass through `mapFieldWorkerError`; the draft check inside `prepare` throws DOMAIN errors, so wrap
  it in `mapDraftError` there as well as in `run`, or a stopped draft answers 500.
- [x] `photosOpen` and the `photos_closed` check read `isManualFallbackEnabled` on the hook's scope transaction, BEFORE `tenantWrite` releases it.
- [x] `audited(...)` is private to `registrations.ts`: move it to a small shared file and use it from both. Do not write a second one.
- [x] `registrations.ts`: the list's `photosOpen`; Stop's hard-coded `nothing` flags; delete doomed objects after Stop commits.
- [x] New `registration-draft/photo-objects.ts`: delete a draft's stored, doomed objects (decrypt, delete, delete row), best effort; used by
  Stop and "This wasn't me". It skips rows never marked stored (AC10). Add it and `registration-photos.ts` to `STORAGE_REACHERS`.
  `config.ts`: `REGISTRATION_DRAFT_PHOTOS_ENABLED`, `=== '1'`, with a leg for unset in `registration-draft-config.test.ts`.
- [x] The same test proves the switch, session, permission and limit only for `registrations.ts`, which it reads by name: make it read
  `registration-photos.ts` too, or an upload route without a guard passes.
- [x] If 14-9 has landed: its `scripts/deploy-settings` test fails on a setting that is neither in the service's block of the deployment file nor in its
  list of exceptions. Add `REGISTRATION_DRAFT_PHOTOS_ENABLED` as it treats `REGISTRATION_DRAFTS_ENABLED`.

### Task 5 - Person's API (AC5-AC8)

- [x] In `kyc-documents/handlers.ts` (so the fences on `storeIdentityDocumentCopy` and on the storage port stay as they are): status gains
  `from_field_worker`; consent takes the variant (recorded only when a draft photo is offered, so no record claims a worker saw cards when
  none did; otherwise 409 `kyc_documents.no_field_worker_photos`), and its `requestPayloadHash` uses the version actually recorded; upload
  accepts either version; `GET .../documents/from-field-worker/:kind` (link; audit line persisted first, 503 if it cannot be; `no-store`;
  404 when not offered); `POST .../documents/from-field-worker` (adopt, AC7).
- [x] Adopt: read candidates, close, re-encrypt outside any transaction, then ONE transaction under the intake lock that re-runs `gate()`
  and the consent check, locks the accepted draft and each photo row, stores, deletes. Audit `member_kyc.field_worker_photos_adopted`
  through `withCompensatingAudit`, its locator naming member, draft, FIELD WORKER and document ids, the COMMIT inside `mutate`, and an
  ambiguous COMMIT read back as `consent` does. ⛔ `emitAuthAudit`: it is best effort, keeps `context` only as a hash, and silently drops a
  locator over 128 characters (`RESOURCE_LOCATOR_PATTERN`), which three ids already exceed. Add the new action names to `audit-sink.ts`
  where that list needs them.
- [x] `recordIdentityDocumentStorageConsent` and `hasOpenIdentityDocumentStorageConsent` take the version; add an "either version" check.
  There is no uniqueness on consent type, so a second row is correct.
- [x] AC8 hooks: `kyc.handlers.ts` `confirm` and `manual`, `kyc-documents` `submit`.

- [x] AC16, server: in `providers/digilocker/mapper.ts` the reference id and the `uid` go through one `maskAadhaar` that takes the last four characters of
  either. Take the first four of a `referenceId`, the last four of a `uid`. The format is on UIDAI's page (`uidai.gov.in/en/aadhaar-paperless-offline-e-kyc`:
  `363220181001134543123` is an Aadhaar ending 3632). The tests hide the fault: `kyc-provider.test.ts` passes a 12-digit number AS a reference id, and the
  default in `fixtures/kyc/sign-eaadhaar.ts` is a whole number followed by a date. Correct both to the real shape, and add the `uid` shape. No stored
  row needs repair: nothing is in production.

### Task 6 - Job (AC10)

- [x] Extend `registration-draft-purge.ts` (not a new queue): after drafts and refusals, the photo pass (cross-tenant ids select with a
  DELIBERATE block; decrypt; `storage.delete`; scoped row delete). Alarm past 24 h. Deps gain the storage port and encryption; wire
  `resolveIdentityDocumentStorage(process.env)` in `boot.ts`. Name the field `storage`, as the identity-photo sweep does, and do NOT add this
  file to `STORAGE_REACHERS`: that fence matches the name `identityDocumentStorage`, so a listed file that does not use it turns the test red
  (`boot.ts` is listed already). `registration-draft-live.test.ts` pins the boot lines by regex.

### Task 7 - Worker app (AC1, AC4, AC12, AC13)

- [x] `registrations/start.tsx` (AC15): two boxes on the one form; remove the `confirming` state and screen, and the `registration.confirm_*` lines
  and `mobileForReading` (used only there) once nothing uses them. First box: `secureTextEntry` with `keyboardType="number-pad"`. ⚠ Not today's `phone-pad`: Android hides digits for a
  NUMBER password, not for a phone one (read in React Native 0.83.6's source, not tried: look at it on the emulator). No autofill
  (`autoComplete="off"`, `importantForAutofill="no"`), or a password manager offers to save it. Compare `normalizeMobileOnPhone` of both. Check the
  name first, so a name mistake never empties the numbers. One press at a time (`useRegistrationWrite`), "Starting…" on this screen.
- [x] New route `registrations/photo.tsx?draftId=&kind=`, with `section.tsx`'s checks BEFORE the camera mounts: a settled list answer, then
  loading, failed, gone, stopped, accepted and bad parameters, and `photosOpen` false (read it from the newest page of the list). Do not add
  the kinds to `REGISTRATION_SECTIONS`: it also drives `parseSectionParams` and the save routes.
- [x] **Do not put `CaptureStep` inside `RegistrationFrame`** (it is a `ScrollView`; the camera needs `flex: 1`): own flex container with
  `BackButton` above. Pass `facing="back"` for all three; do not import `CAPTURES` (it pulls the member API into the worker's area).
- [x] After EVERY settled upload invalidate `workerRegistrationsKey(fieldWorkerId)` (`CaptureStep` calls `upload` itself, so nothing else does).
  Do not send the upload through `useRegistrationWrite`: it would make a second key.
- [x] `CaptureStep` takes a words override (the `workerNomineeWords` pattern), including the preview line and image label for all three kinds
  (`3.16-W11`: they are the capture instruction today); its self-signup words and behaviour are unchanged. No `onUseTypedRoute`.
- [x] `CaptureStep` takes an upload time limit (default `CALL_TIMEOUT_MS`, so self-signup is unchanged); the worker's route passes `UPLOAD_TIMEOUT_MS` from
  `lib/with-timeout.ts`. At 15 seconds each press on a slow line starts the whole upload again.
- [x] `registration_draft.changed_meanwhile` is a definite answer: show `registration.error_changed`, unlock Retake, and let the same photo be sent again.
- [x] `leaveOn.leave` receives the CODE (the re-send ignores it), so the route can say which: `already_accepted`, `not_found`, `not_available`,
  `photos_closed`. Add `photos_closed` to `BY_CODE` in `lib/worker-registration.ts`. The line is shown on the draft screen and announced.
- [x] `CaptureStep.usePhoto`: an "in progress" answer (`field_worker.idempotency_in_progress`, `kyc_documents.idempotency_in_progress`) keeps the
  outcome UNKNOWN. Today it unlocks Retake while the first upload may still land and replace the newer photo. A 429 or 503 reads as "busy"
  (`registration.error_busy`; not `error_attempts`, which says an hour), never "check your connection". The screen can always be left: a
  claim left by a dead server lasts 24 hours.
- [x] Draft screen: an "optional" photo group under the four parts, only while undecided and `photosOpen`; list rows name added photos.
- [x] Export a gate-availability check from `aadhaar-gate-ports.ts` (`AadhaarGateModule !== null`) and use it before the camera opens.
- [x] `forgetWorker` empties both capture folders: a new non-once function in `capture-files.ts`, loaded with a dynamic `import()` and `.catch`,
  as `app/_layout.tsx` does. A static import would load `expo-file-system` in `worker-session-context.test.ts`, which does not mock it. Cover
  all its callers: sign-out, not active, session lost, a different worker.
- [x] `microcopy.yaml` lists field-worker screens one by one: add `photo.tsx`. Add it to the seeds of
  `identity-documents-import-fence.test.ts`.

### Task 8 - Person's app (AC4-AC6, AC9, AC12)

- [x] `registration-draft/words.ts`: the photos are their OWN sentence, not more `SECTIONS` (a photo is not "filled in").
- [x] `kyc.tsx`: QD1's line on the choice screen, from the draft read's `photos`, only when `manualEnabled` is true and at least one of those
  kinds is not already held. The API's draft read (`registration-draft/handlers.ts`) takes the kinds the person holds out of `photos`, in the
  same transaction, with `kyc.readHeldKindsInOpenSet`; do not import the kyc module into the domain's `registration-draft` (import cycle).
- [x] AC16, app: replace the text of `kyc.consent_explainer` in both languages. `kyc.tsx` uses the same key twice (the line and the button's hint), so nothing
  else changes. It is not the photo consent: no version, no pin.
- [x] **The status answer alone decides what is offered** (`from_field_worker`). The draft read is only a signal: a draft that WAS there and
  becomes `none` means "read the status again"; one that could not be read is not "gone".
- [x] `IdentityDocumentsFlow`, the step rule, applied on mount and after every consent, adopt and Retake: something offered and the new consent
  missing: the variant consent; offered and consented: the photo list; else today's rule. Read the status again after a consent before
  choosing. If the first status read fails after its retries, today's flow falls back to the ordinary consent, which would show the wrong
  sentence and skip the photos. A new prop `mayHaveDraftPhotos` (default false; `kyc.tsx` passes true when the draft read listed photos,
  failed, or has NOT ANSWERED YET, and follows it while the flow is open) makes it show "Try again" instead; with false the fallback and its test stay as they are. ⚠ `useStepDraft`
  cannot tell these apart today: a failed read, one still running and "no draft" all give `draft: null`, and `kyc.tsx` does not look at `ready`. Let the hook
  say which it is, without changing what it gives the other steps. `resend` mode never looks at any of this.
- [x] Retake: `onUploaded` returns to the list while anything is offered; a visible control and hardware Back return to it; no Aadhaar Retake
  when the gate is unavailable (AC6).
- [x] `ConsentStep`: a second literal list `CONSENT_LINE_KEYS_FIELD_WORKER` (the five existing lines without `consent_who`; no new words), still exactly ONE computed `t(...)`. **Edit
  `identity-documents-consent-pin.test.ts`:** it demands the literal text `CONSENT_LINE_KEYS.map((k) => ... t(k)`; make it accept the chosen list,
  prove both lists are read, and pin the new version's hash beside the old one, which must not change.
- [x] New `components/identity-documents/FieldWorkerPhotos.tsx`. File work goes through `capture-files.ts` (its mock in
  `identity-documents-flow-render.test.ts` has three functions and must grow; `expo-file-system` is not mocked there).
  - Fetch: a NEW path per try, tracked before `File.downloadFileAsync` starts; deleted on failure, on timeout, and when it finishes after the
    step has gone (it cannot be aborted, and a dropped connection leaves a partial file).
  - Show: each `<Image>` has an explicit height or aspect ratio. `flex: 1` inside a `ScrollView` is zero high, Android then never loads it and
    Use stays disabled for ever. `onLoad` and `onError` per image; both a failed download and a failed draw lead to "Try again".
  - `usePreventScreenCapture`; bounded calls (`withTimeout`; the photo files with `UPLOAD_TIMEOUT_MS`, a new link per try); an adopt timeout is an unknown outcome, so re-read the status, and say "could not
    be saved" only when the status shows it was not.
- [x] Draft gone (AC9): delete the files and hide the photos at once; move on only when the kyc screen is focused (`useFocusEffect`).
- [x] Accessibility (checklist family 13): each image `accessible`, role `image`, labelled with its kind; each Retake is its own line naming the
  photo; loading, failed, saved, replaced and "no longer here" are announced.

### Task 9 - Prove it and record it

- [x] Tests below; mutate the code for each invariant and record only legs actually mutated.
- [x] ⛔ No test on the Mac (BigDev, 2026-12-31), subagents included: every `vitest`, `turbo test`, live-database and `ci:local` run goes to the server
  `twt-test`, in this story's own folder, container and port. Targeted tests during the build and per review chunk; ONE full `ci:local` after the last
  review fixes, in parallel with other sessions' runs. Only the emulator pass runs on the Mac.
- [x] `friction-budget.md`: this story's disposition (the `friction-budget` gate is red without one, because `apps/mobile/**` changes): a second number box and
  one screen fewer for the worker, three optional photos; for the person one more list to look at and up to three photos fewer to take.
- [x] Review checklist families 14 to 17: someone other than the author reads every review fix, and the story names them; the job's real statements run as a role
  shaped like the jobs login (Testing, "Jobs"); the changed consent-pin test and the new fence are tested in both directions; `done` only after landing.
- [x] Emulator pass in Hindi and English (see Testing: what an emulator cannot show).
- [x] Breach runbook (`docs/runbooks/personal-data-breach-response.md`), with a changelog row like 13.9's: the new table in "Registrations a field
  worker started", whose "deleted at Submit, ..." is not true of a photo the person used; `member_identity_documents`, missing there since
  3.16; identity photos under "Files in object storage"; the photo-key decrypt sites (the worker's Stop, the person's "This wasn't me", link
  and adopt; `registration-draft-purge.ts` in the Jobs list). **An object under `registration-drafts/` may be a member's own photo after
  adoption: never delete by path prefix or add a bucket lifecycle rule.**
- [x] ADR-0034, a dated addendum to Amendment A (still unratified): four statements stop being true. Reads are no longer "only the two
  checkers" (the person sees a worker's photos); photos are held of people who have not joined or agreed; an unused DRAFT photo goes 30 days
  after the draft's START, not after the last photo; a draft photo's row is deleted by an hourly job, not marked and swept every 15 minutes.
- [x] Roster, dated lines only: **Row 78** (`REGISTRATION_DRAFT_PHOTOS_ENABLED` stays off until (h); (e) open again for these lines; (g) must
  see a photo's object go; (c) the privacy policy must name the photos); **Row 61** ((c) the trustees sign the text WITH the addendum; (d); (e)
  the worker's phone too); **Row 26** (the new `twt_service` grants); **Row 53** (non-members' ID photos); **Row 64** (the worker's app gains a
  camera and the Aadhaar check).
- [x] Roster Row 78, one more dated line: what is kept from DigiLocker is said in the terms or the privacy
  policy before real people use it, because the app no longer says it.
- [x] `deferred-work.md`: which of the two formats DigiLocker really sends, owner BigDev, at its first live reply (none has been seen); QD7's item; `3.16-DL11e` looked at again; pointers from `3.16-W2` (iPhone), `-W8` (large photos), `-W9` (no bucket in the
  Dokploy stack), `-W11` (words), `13.9-KD2` (the data download lists no open draft, now with photos). `3.16-W1` stays open for the member's own
  upload: P6 mends only the draft's. `epics.md` line. Ledger.

### Review Findings

Code review 2026-12-31 of `3a05196bb~1..602608a66`, in three parts (database and job; API; app), each read by a Blind Hunter, an Edge Case Hunter and an
Acceptance Auditor. Checked against the code; no test run. 2 decisions (both answered, now patches: 18 patches), 1 deferred, 28 dismissed. `M` medium, `L` low.

- [x] [Review][Patch] M - A slow upload the worker or person gave up on can replace the newer photo. Back and "Go back without a new photo" stay usable while an upload is out; the next capture has a new key; `holdDraftPhoto` compares no times, so the last to finish wins. `13.9a-D3` records only the person's side, and only against the worker's photo [packages/domain/src/registration-draft/photos.ts:79] - BigDev 2026-12-31, 1A: the app takes no new photo of that kind until the earlier send has finished or failed, showing the approved "Sending…" line; no server change; an app restart forgets the hold
- [x] [Review][Patch] L - The "status could not be read" screen shows `started_for_you.read_failed` ("We could not open your registration just now."), which is not in the approved or reused lines; what failed is the photo status read [apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx:358] - BigDev 2026-12-31, 2B: a new line in English and Hindi; the words wait for BigDev
- [x] [Review][Patch] M - "No longer here" is not announced after a refused consent, a refused link or "Use" (Task 8, family 13 d); after the worker consent and after "Try again" the line is not shown at all; the `gone` spinner has no label [apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx:409]
- [x] [Review][Patch] M - If reading the expired drafts or purging refusals throws, no photo is deleted and no photo alarm fires, every hour the fault lasts [apps/jobs/src/scheduler/registration-draft-purge.ts:74]
- [x] [Review][Patch] M - No test tries another Pariwar on upload, link or "Use", or no token / a field worker's token on link and "Use" (family 3) [apps/api/tests/integration/registration-draft/photos-person.spec.ts]
- [x] [Review][Patch] M - Roster Row 61 (d) says "the Panel is asked"; the note is written and not sent [docs/launch-gate-inventory/inventory-roster.md:2042]
- [x] [Review][Patch] M - Breach runbook: "ask the two tables which row points at the file" cannot be done, both hold the path only encrypted; say to decrypt, or to search the audit lines by photo id [docs/runbooks/personal-data-breach-response.md:208]
- [x] [Review][Patch] M - At the rebase onto 14.9: `REGISTRATION_DRAFT_PHOTOS_ENABLED` is in neither `infra/dokploy/compose.yaml` nor `scripts/deploy-settings/exceptions.ts`, so the deployment-settings test goes red (Task 4) [apps/api/src/config.ts:474]
- [x] [Review][Patch] L - The field-worker consent takes the intake lock but not `member_joining`, so "This wasn't me" or a typed identity at the same moment leaves a consent recorded for no photo (AC5) [apps/api/src/modules/kyc-documents/handlers.ts:214]
- [x] [Review][Patch] L - Stop and "This wasn't me" wait for every store delete with no time limit; the phone gives up at 15 s although the act has happened [apps/api/src/modules/registration-draft/photo-objects.ts:45]
- [x] [Review][Patch] L - The worker-photo consent call has no time limit: on a dead line Continue spins for ever [apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx:379]
- [x] [Review][Patch] L - A status read that fails during a Retake leaves `retaking` set, so the phone's Back jumps to the old photos [apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx:239]
- [x] [Review][Patch] L - The worker's draft screen never clears `ended`: an old "photos cannot be added" shows during a re-read, "not available" stays for good, and a second same refusal is not announced [apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx:92]
- [x] [Review][Patch] L - `askPhotoStore` keeps only the error's name, so a permission, missing-bucket and network fault read alike; keep a safe code [apps/api/src/modules/registration-draft/photo-objects.ts:24]
- [x] [Review][Patch] L - ADR-0034 addendum says it is built on `-709` Q6 A without saying that sentence is NOT shown and the Panel is to be asked; its list of what deletes a draft photo leaves out Submit, replacement and erasure [docs/adr/ADR-0034-object-storage-tier-policy.md:249]
- [x] [Review][Patch] L - Comment still says every upload needs the CURRENT consent version; either version is accepted now [packages/domain/src/schema/consent_records.ts:190]
- [x] [Review][Patch] L - Untested: `kyc_documents.idempotency_in_progress` keeping Retake locked (family 17); the upload's 429 and "in progress"; link and "Use" on an undecided or stopped draft [apps/mobile/tests/unit/field-worker-photo-render.test.ts]
- [x] [Review][Patch] L - Family 14: the record names no reader for the earlier fixes, and none read `feb0235dc`; this review's app auditor has read it, record that [_bmad-output/implementation-artifacts/13-9a-field-worker-draft-id-photos.md]
- [x] [Review][Defer] An offline or refused retry after a timed-out upload unlocks Retake, though the first try may still land [apps/mobile/components/identity-documents/CaptureStep.tsx:301] - deferred, pre-existing (3.16)

**Applied 2026-12-31 (`7bb7e35f7`).** All 18, on the branch rebased onto `main` `4898bfcb3`. Every check below ran on `twt-test`, on that commit: build, typecheck and lint 63 of 63; mobile 4,596; the API's
draft, KYC and fence specs 194; the draft jobs 26; the domain's draft specs 119; `deploy-settings:test`, `microcopy:check`, `microcopy:test`, `i18n:check`, `friction:check`. ⛔ A full `ci:local` (the PR's run is the gate).
Each fix was taken out once and its test seen to fail.
**Who read the fixes (family 14):** a reader that did not write them (a separate Claude subagent, read only), twice: 6 findings and a test gap on the first round, all acted on; nothing of substance on the
second, 3 notes. The one line added after it (a test) was not read. The build's last mend, `feb0235dc`, was read by this review's app Acceptance Auditor.
**Second review of the fixes, 2026-12-31** (BigDev asked whether the patches had been reviewed adversarially: one reader had, ⛔ the three layers). A Blind Hunter,
an Edge Case Hunter and an Acceptance Auditor read `7bb7e35f7`; their findings are fixed in `5086abebc` (BigDev, *"yes, go ahead"*, `-732` dated line): **"Use and continue" now
waits while the person's own photo is still being sent** (AC6 gains that condition; it waits for the kinds the worker's set offers). The same three then read that commit's
diff before it was committed: every finding low, recorded as `13.9a-D5` to `-D9` in `deferred-work.md`, ⛔ changed afterwards. 4,606 mobile tests, the photo specs (46),
typecheck and lint of mobile and API on `twt-test`; 15 fixes taken out one at a time, each turning its test red. A second sign-in by the SAME member now keeps the hold.
**Family 14:** the readers were separate Claude subagents, read only.

**Rebased for the pull request, 2026-12-31** onto `main` `976855e96` (2.8 landed), by replaying the 46 commits, each with the same changed lines. The ids cited above and in
`deferred-work.md` are the old ones: `7bb7e35f7` is now `25d5c5935`, `5086abebc` is now `241354ba5`. On the rebased code, on `twt-test`: build, typecheck and lint 63 of 63; mobile
4,616; the API's draft, KYC and fence specs 195; the draft jobs 26; the domain's draft specs 119; the five repository gates. ⚠ The emulator pass of the review's changed screens is
OWED (the emulator was in another session's use when the pull request was opened).

**Emulator pass of the review's screens, 2026-12-31** (Pixel_9, Hindi, the rebased code; API and Metro on `twt-test`, a pass-through there holding chosen requests). Seen: the worker's camera
held, *"भेजा जा रहा है…"*, after leaving a stalled send, and free when it ended; *"Use and continue"* held the same way and free after; the new retry line; *"no longer here"* above the next
camera after the photos were deleted on the server, the person's own PAN card kept. `13.9a-D8` was SEEN: the worker's PAN card stayed listed after the person's own retake landed late.
⛔ Walked: English; TalkBack (`-568`); a real Aadhaar (the emulator camera is black). The emulator was 94% full and Android deleted the app's cache files mid-walk; its low-storage
threshold was lowered for the walk and removed after. The identity step was opened by deep link (no terms are published in the test setup).

**Rebased again, 2027-01-01,** onto `main` `d7d81e8cd` (#462 and 7.25 landed): 53 commits replayed, each with the same changed lines. `25d5c5935` above is now `254994a5e`, `241354ba5` is now
`9da6b0f7b`; the test fix pushed to the pull request is `ed1bbd6dd`.

**Landed 2027-01-01:** PR #460 by fast-forward, `d7d81e8cd..6b62e7a8e`, 55 commits (`scripts/land.sh 460`); the pull request's CI run `53034328547` and `main`'s run `53036786998`, both
57/57. ⚠ Not deployed; the photo switch is off. Three earlier runs of the pull request were red: a 10.27 job test and then four job test files that depend on the year (none of them this story's; mended by
PR #462), and twice a photo-flow test of this story that raced a 60 ms limit (mended in `ed1bbd6dd`, then for the whole file in `6b62e7a8e`). Still owed: `13.9a-D5` to `-D9`; the
English and TalkBack walk of the review's screens; roster Row 78 (h).

## Dev Notes

### Current state, what changes, what must be preserved

| File | Today | Change | Preserve |
|---|---|---|---|
| `registration-draft/remove.ts` | Deletes draft rows; takes a drizzle `Db` | Dooms photos after the delete | Sole deleter (fence); works on erasure's `Db` |
| `registration-draft/commands.ts` `applyDraftStop` | `keep_bare` empties name and four contents | Also dooms photos | No second text; bare row kept to day 30 |
| `registration-draft/read.ts` | Four flags; accepted arm omits sent sections | Seven flags; photo kinds | Expiry by `clock_timestamp()`; identity suppressed past `pending-kyc` |
| `kyc-documents/handlers.ts` | Member's own photos: consent, status, upload, submit, resend; `gate()` | New routes; either-version consent; AC8 hook | `gate()` order and codes; intake lock first; the re-send flow byte for byte |
| `kyc/kyc.handlers.ts` `confirm`, `manual` | Move to `pending-fee`; touch no photo table | AC8 hook under SAVEPOINT | Error precedence; DigiLocker never downgraded |
| `registration-draft-purge.ts` | Drafts and refusals | Photo pass | Bound-role guard; one Pariwar's failure does not stop others |
| `CaptureStep.tsx` | Member words from `common` | Words override | Every file-deletion path; same key after a timeout |
| `IdentityDocumentsFlow.tsx` | consent, three captures, details, review | Variant consent, photo review | Resume; `resend` mode never looks at a draft; Back rules on review |
| `member/anonymize.ts` | Calls the draft erasure, marks identity photos | Nothing to add | If `rtbf-anonymize.test.ts` counts move (50 / 47 / 46 today), update them by name |

`enter-lock-in.ts` needs no change: it removes drafts through the remover, inside its SAVEPOINT. The mocked erasure test returns no ids from
a delete, so it cannot prove erasure dooms photos: prove that on a live database.

### Traps

- **TR1** Unqualified `draft_id` in the flag subquery: every draft shows every photo.
- **TR2** Dooming before deleting in the remover: deadlock with adopt.
- **TR3** `keep_bare` skips the remover.
- **TR4** `consent_required` on retake: the upload checks one version today.
- **TR5** Adopting after identity was typed: `storeIdentityDocumentCopy` checks only the death report. State, consent and mode are the
  caller's job, so adopt must run `gate()` inside its transaction.
- **TR6** A missing `twt_service` UPDATE grant: the hourly purge fails only in production.
- **TR7** `useDraftActs` / step reads can be stale: use an answer fetched after mount (13.9 AC9's rule).
- **TR8** `CAPTURES` gives the face photo the front lens; the worker's route passes `back`.
- **TR9** 13.9's review found: a second tap on Save, buttons returning during a re-read, and phone Back popping two screens. Test the photo
  screens for all three.
- **TR10** `-t` in vitest is a regex; never import from a `*.test.ts`; typecheck after writing tests.
- **TR11** `kyc_manual_fallback` ON means photos CLOSED (AC13). A test with no flag row cannot catch the mistake: put a flag version in force.
- **TR12** `t()` throws on a missing `{placeholder}`: never build a photo-step line on the worker's name, which comes from another read.

### New lines (APPROVED 2026-12-30, `-732` item 10; a change goes back to BigDev)

| Where | English | Hindi |
|---|---|---|
| Worker, Start, first box | Mobile number | मोबाइल नंबर |
| Worker, Start, second box | Confirm mobile number | मोबाइल नंबर की पुष्टि करें |
| Worker, Start, not the same | The two numbers are not the same. Please fill in both again. | दोनों नंबर एक जैसे नहीं हैं। कृपया दोनों फिर से भरें। |
| Worker, group heading | Photos (optional) | फ़ोटो (ज़रूरी नहीं) |
| Worker, note | They can use these photos or take their own. You cannot see a photo again once it is saved. | वे इन फ़ोटो का इस्तेमाल कर सकते हैं या अपनी नई ले सकते हैं। सहेजी हुई फ़ोटो आप दोबारा नहीं देख सकते। |
| Worker, not added / added | {photo}: not added / {photo}: added | {photo}: नहीं जोड़ी गई / {photo}: जोड़ी गई |
| Worker, names | PAN card photo / Aadhaar photo / Photo of their face | पैन कार्ड की फ़ोटो / आधार की फ़ोटो / उनके चेहरे की फ़ोटो |
| Worker, already added | Already added. If you take a new one, it replaces the old one. | यह फ़ोटो जोड़ी जा चुकी है। नई फ़ोटो लेंगे तो वह पुरानी की जगह ले लेगी। |
| Worker, PAN | Photograph the front of their PAN card. Lay it flat in good light, with the whole card in the frame. | उनके पैन कार्ड के सामने वाले हिस्से की फ़ोटो लें। उसे अच्छी रोशनी में समतल रखें, और पूरा कार्ड फ़्रेम में हो। |
| Worker, Aadhaar | Photograph the front of their Aadhaar card. The app hides the first eight digits before anything is sent. | उनके आधार कार्ड के सामने वाले हिस्से की फ़ोटो लें। कुछ भी भेजने से पहले ऐप पहले आठ अंक छिपा देता है। |
| Worker, face | Take a photo of their face. Ask them to look at the camera, in good light, without glasses or a cap. | उनके चेहरे की फ़ोटो लें। उनसे कहें कि अच्छी रोशनी में, बिना चश्मे या टोपी के, कैमरे की ओर देखें। |
| Worker, PAN or face preview | Check that the photo is clear before you send it. | भेजने से पहले जाँच लें कि फ़ोटो साफ़ है। |
| Worker, Aadhaar preview | Check the photo: the first eight digits of the Aadhaar number are hidden. | फ़ोटो जाँच लें: आधार नंबर के पहले आठ अंक छिपे हुए हैं। |
| Worker, unsupported phone | This phone cannot take the Aadhaar photo. You can still add the other photos. | इस फ़ोन से आधार की फ़ोटो नहीं ली जा सकती। बाकी फ़ोटो आप जोड़ सकते हैं। |
| Worker, closed | Photos cannot be added just now. | अभी फ़ोटो नहीं जोड़ी जा सकतीं। |
| Person, first screen | Taken by {name}: {photos} | {name} की ली हुई फ़ोटो: {photos} |
| Person, names in that list and image labels | PAN card photo / Aadhaar photo / your photo | पैन कार्ड की फ़ोटो / आधार की फ़ोटो / आपकी फ़ोटो |
| Person, before DigiLocker (AC16; `-732`, dated line; replaces today's) | DigiLocker will ask your permission to share your Aadhaar profile with us. | DigiLocker आपकी आधार जानकारी हमारे साथ साझा करने की अनुमति माँगेगा। |
| Person, choice screen (QD1) | To see what {name} photographed for you, choose to send photos. | {name} की ली हुई फ़ोटो देखने के लिए, फ़ोटो भेजने का विकल्प चुनें। |
| Person, photo step heading | Check what the field worker photographed | फील्ड वर्कर की ली हुई फ़ोटो जाँचें |
| Person, under the heading | Look carefully. If anything is wrong or not clear, take your own photo. | ध्यान से देखें। कुछ गलत हो या साफ़ न हो, तो अपनी नई फ़ोटो लें। |
| Person, use | Use and continue | इस्तेमाल करें और आगे बढ़ें |
| Person, retake (three lines, no placeholder) | Take the PAN card photo again / Take the Aadhaar photo again / Take my photo again | पैन कार्ड की फ़ोटो फिर से लें / आधार की फ़ोटो फिर से लें / अपनी फ़ोटो फिर से लें |
| Person, leave Retake | Go back without a new photo | नई फ़ोटो लिए बिना वापस जाएँ |
| Person, no Aadhaar Retake | This phone cannot take the Aadhaar photo. | इस फ़ोन से आधार की फ़ोटो नहीं ली जा सकती। |
| Person, one photo failed | This photo could not be shown. | यह फ़ोटो नहीं दिखाई जा सकी। |
| Person, saving / could not save | Saving… / This could not be saved. Check your connection and try again. | सहेजा जा रहा है… / यह सहेजा नहीं जा सका। अपना इंटरनेट कनेक्शन जाँचें और फिर से कोशिश करें। |
| Person, the draft ended | What the field worker photographed is no longer here. You can take your own photos. | फील्ड वर्कर की ली हुई फ़ोटो अब यहाँ नहीं है। आप अपनी फ़ोटो ले सकते हैं। |

Every line must be true for ONE photo and for three. Reused as they are: `registrations.start` (the Start button), `registration.starting`, `.mobile_hint`, `.mobile_invalid`, `registration.saving`, `.saved`, `.error_unknown`, `.error_busy`,
`.error_accepted`, `.error_gone`; `registrations.unavailable`; `kyc_documents.camera_*` buttons and `refused_*`; `common.loading`;
`started_for_you.retry`. "फील्ड वर्कर" is spelled as the app already spells it.

The consent screen gets no new words: it is today's screen without one line (AC5). Worker lines go in `field_worker_app`; person lines in `common`.

### Costs, stated plainly

- **A stranger with a mistyped number.** Someone who receives the text, signs in, presses Continue and ticks the consent can see another
  person's ID photos (told to the Panel, `-709` Q13 A) and can **use** them as their own (not told yet: QD8). `-710` records the nearest told line:
  screens sent on *"are about someone else and stay"*. (The note of 30 December will tell them; it is not sent.) Used photos stay under that person's registration until 30 days after they were used,
  or 30 days after Submit if joining is not finished (`-531` Q2 A); if the stranger joins, they are kept as a member's. The staff photo check
  is the remaining guard, and staff are not told who took the photos (QD7).
- **Typing the number twice** (QD9) makes the first case rarer, not impossible. Android may show the last digit typed for a moment in the hidden
  box, as in any password box, if the phone is set to. A screen reader does not speak hidden digits; the second box is read as usual.
- **"At once" has one gap.** If an upload is still running when the person presses "This wasn't me", or the worker presses Stop, that one
  object can stay for up to about two hours: a row not yet stored is left alone for its first hour, then waits for the hourly job. The upload's
  own request deletes it sooner whenever it can (AC3).
- **Who sees the photos, never said.** A person who ticks the new consent does not read who sees the photos. This stays so if they then send only photos they
  took themselves, or send new ones after joining, because either version is accepted from then on. In question 6 of the Panel note.
- **An ID photo of someone who has not agreed** is held for up to 30 days (`-516` Q2 A). Counsel has the question (Row 78 (b)).

### Testing

- **Switches:** a flag version IN FORCE that makes DigiLocker the only way: `photosOpen` false, `photos_closed`, and link and adopt refused; then
  each environment switch off alone: link and adopt still work (TR11).
- **Live database, API:** the worker upload's refusals in order, each with its code; a stopped draft is 404, not 500, from `prepare`; stop and
  re-open during an upload (the doomed row never becomes held); upload, link and adopt on an expired draft the job has not reached; the
  worker's list before and after the person adopts is the same (P9); the adopt audit row read back from the table, naming all four ids, and no
  adoption when that row cannot be written; the variant consent with nothing offered; another worker's draft is the same 404; a replaced
  photo is doomed and its object goes; a put that fails, and a COMMIT that throws, leave only a pending row that the job clears; consent of
  each version on upload, link and adopt; link refused before the new consent; adopt by another member, a refused draft, a stopped draft,
  an undecided one, after the typed route, after DigiLocker; adopt twice; a kind already held; each of the three identity routes dooms; the
  savepoint legs (make the doom throw: identity still moves).
- **DigiLocker (AC16), no database:** `363220181001134543123` keeps 3632 and never 3123; `xxxxxxxx1234` and a whole 12-digit `uid` keep the last four; an empty or
  short one gives `XXXX`. Both catalogs hold the shortened line; "We only read" and its Hindi are gone.
- **Two connections:** adopt against "This wasn't me", against the purge, against the typed submit, against Submit; worker upload against
  Continue and against Stop.
- **Jobs:** every statement under the exact `twt_service` privileges; remove the UPDATE grant and see it go red; storage delete failing then
  succeeding; one that always fails does not stop the others; a fresh never-stored row is left alone, doomed or not (refuse the draft
  between the pending row and the put, run the job, finish the upload: no object may remain without a row); the 24 h alarm.
- **Fixtures write through the real route.** A test that encrypts its own photo key passes while production cannot decrypt it.
- **Fences:** one writer of the new table; `STORAGE_REACHERS` updated by name; `storeIdentityDocumentCopy` callers unchanged; no key in any
  log, audit or idempotency row.
- **Mobile, existing files that must change:** `identity-documents-flow-render`, `-consent-pin`, `-capture-files`, `-import-fence`;
  `worker-session-context`; `registration-draft-render` and
  `field-worker-registrations-render` (wait with `settleWith` from `tests/unit/_settle.ts`, Story 13.10; never a fixed sleep).
- **Mobile, slow and unanswered:** an upload and a download that take 60 seconds succeed; self-signup's limit is unchanged; the status read fails while the
  draft read is still running: "Try again", never the ordinary consent; a doomed pending row answers 409 `changed_meanwhile` (API) and shows its line.
- **Mobile, new legs:** the list is re-read after a saved, a refused and a timed-out upload; "in progress" keeps Retake locked; each `leaveOn`
  code shows its own line; "This wasn't me" over the photo step asks for no camera; Retake left by Back, by the control and from "camera
  refused"; no Aadhaar Retake without the gate; the first status read failing; one photo offered, and two; a dropped, a late and an unmounted
  download leave no file; an image that errors; Use after `onLoad` only.
- **Mobile, Start screen (AC15):** `field-worker-registrations-render.test.ts` presses `registration-confirm-yes` and reads
  `registration-number` in about ten places: rewrite those legs. New legs: the first box is hidden and the second is not; different numbers send
  nothing, empty both and are announced each time; "+91 98123 45678" and "9812345678" are the same; equal but invalid; a name mistake keeps the
  numbers; one box empty, and both; a timeout keeps them and repeats the same key; two quick presses start one. On the emulator: no digit stays visible in the first box.
- **Mobile, behaviour:** back camera for all three; unsupported phone never opens the camera; no image until consent; Use disabled until all load;
  retake returns to the list; files gone on unmount and sign-out; nothing persisted; the draft ending mid-view; `resend` mode unchanged.
- **What an emulator cannot show:** the `Pixel_9` camera returns a black still, so the Aadhaar gate refuses every shot (Row 61's record).
  Seed the Aadhaar photo for the later screens. The local and in-memory storage adapters return `file://` and `memory://` links a phone
  cannot fetch: serve them from a small stand-in server for the pass, as Story 3.16's browser pass did. A real card on a real phone is
  Row 78 (h) and Row 61 (e), BigDev's, not this build's.

### Previous-story intelligence

- **13.9:** review found the faults in TR9 and a race between a re-open and the text sweep (lock by id, then test state on the locked row);
  one mutant survived because a test wrote on another connection. Its emulator pass found buttons that looked like text and Hindi vowel
  signs cut at 2x.
- **3.16:** the camera was asked for again after a first refusal; a gate refusal was spoken twice. Both are fixed in `CaptureStep`; do not
  rewrite it.
- **13.6a** (landed after 13.9) changed worker-app and `field-worker-self` files; baseline includes it.
- **13.10** (landed): the random failures of the two render files are fixed by `_settle.ts`.
- Open branches on shared files (2026-12-31; 7-22, 6-41 and 7-16 have landed): **5-15** `app/_layout.tsx`, `packages/api-client/src/index.ts`, `common.json`,
  `boot.ts`, `friction-budget.md`, the roster (its notification taps never leave a signup or field-worker page); **14-9** `config.ts`, `deps.ts`, `boot.ts`, the
  ID-photo store's `resolve.ts` (same function, same rule); **7-18** `packages/api-client/src/index.ts`, the roster; **6-45** the roster. **2-8** (short
  notices) leaves `kyc_documents.consent_*` as it is.

### Latest technical information

No new library and no version change. `expo-file-system` 55.0.24 (installed): `File.downloadFileAsync(url, destination, {idempotent})`
rejects on a non-2xx status and leaves no file. A connection dropped half-way DOES leave a partial file, a second try to the same path throws
unless `idempotent`, and there is no way to abort it.

### Project Structure Notes

New: `packages/domain/src/registration-draft/photos.ts`; `apps/api/src/modules/kyc-documents/photo-upload.ts`;
`apps/api/src/modules/field-worker-self/registration-photos.ts`; `apps/api/src/modules/registration-draft/photo-objects.ts`;
`apps/mobile/app/(field-worker)/field-worker/registrations/photo.tsx`; `apps/mobile/components/identity-documents/FieldWorkerPhotos.tsx`;
one migration. No new package, queue or permission.

### References

- `_bmad-output/planning-artifacts/epics.md` Story 13.9a; Story 13.9 AC10, Tasks 10-13, I10, I11, I18, F10-F15
- `.decision-log.md` `-502`, `-516`, `-522`, `-531`, `-532`, `-546`, `-547`, `-568`, `-661`, `-709`, `-710`
- `docs/adr/ADR-0034-object-storage-tier-policy.md` Amendment A; `docs/runbooks/personal-data-breach-response.md`
- `docs/launch-gate-inventory/inventory-roster.md` Rows 26, 53, 61, 64 and 78
- Stories 3.16 and 3.16a; `deferred-work.md` 3.16-DL11e, 3.16-W1, W2, W8, W9, W11, 13.9-KD2, KD3
- `docs/legal/niyamavali.md` section 2.1

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), bmad-dev-story, 2026-12-31.

### Debug Log References

- **Floors at dev-story, 2026-12-31:** migration `0276` (7-18 landed `0275` during the build), permission catalog 86 unchanged, no roster row, no new decision. Rebased twice, onto
  `7be651e61` and `1b1458174`, by replaying each commit's own lines. Backups: `backup/13-9a-pre-rebase2-2026-12-31`, `backup/13-9a-pre-rebase3-2026-12-31`.
- **Every test ran on `twt-test`**, in this story's own folders and containers; ⛔ one on the Mac. The emulator pass ran on the Mac with the API and Metro on the server.
- **Mutation:** 103 mutants of the code (P1 to P11 and the traps), each on its own copy. Four survived a first run. Two showed tests that proved nothing and were mended: a refused link (M31), and
  the path in a log line (A12), whose new test then found a real leak (below). `A12` itself still survives, because the logger blanks a field of that name. `A25` survives: an offered photo in re-send mode
  needs the marking of AC8 to have failed first. `J5` (the job without its UPDATE grant) survives in the jobs suite and is caught by the domain suite, which runs the same statements as `twt_service` (D15).

### Completion Notes List

- v1.0, 2026-12-30: created by bmad-create-story. Ultimate context engine analysis completed - comprehensive developer guide created.
  Self-checked against the checklist by its author. No test run, no code written.
- v1.1, 2026-12-30: validated via `bmad-create-story validate 13.9a`; 20 findings applied (BigDev, "all"). The largest: the Pariwar's flag is
  named backwards; the person cannot see photos where it is closed; the worker's list was never re-read and would have changed after the
  person used a photo; Retake, a failed status read and "This wasn't me" had wrong or missing ways on; the adopt audit line would have been
  dropped. QD6-QD8 are new and, like QD1-QD5 and the lines, wait for BigDev. Status stays ready-for-dev. No test run, no code written.

- v1.2, 2026-12-30: BigDev decided QD9 (two number boxes, the first hidden): AC15, P10, a Task 7 item, three lines and tests added. No code.

- v1.3, 2026-12-30: QD1-QD8 answered, all A; lines approved; decision `-732` written, not committed. No code.
- v1.4, 2026-12-30: the ratified "who sees" sentence is not shown (BigDev); the Panel is asked; go-live of the photos waits. No code.
- v1.5, 2026-12-31: rebased and validated again; 12 findings applied (BigDev, "apply all"). The largest: photos had the app's 15-second limit, up and down; the
  app could not tell "no draft" from "not answered yet", which could show the ordinary consent with its untrue sentence; the refusal of a doomed upload had no
  code; tests were ordered without saying where; the friction entry was missing. BigDev also: a PAN held in DigiLocker may be shared from there, with the
  person's permission. That is in the Panel note (question 3) and a later row, NOT in this story. No test run, no code.
- v1.6, 2026-12-31: AC16, P11 and their tasks and tests added (BigDev): the line before DigiLocker names everything that is kept, and the last four Aadhaar
  digits are read from the right end of a reference id. No test run, no code.
- v1.7, 2026-12-31: the DigiLocker line is shortened, not corrected; go-live of the photos also waits for row 3-16b (BigDev). No test run, no code.
- v1.8, 2026-12-31: row 3-16b dropped (BigDev); nothing here waits for it. No test run, no code.
- **BUILT, 2026-12-31 (bmad-dev-story). Off by default; nothing is live; ⛔ landed.** AC1 to AC16 are built as written, without the "who sees them" sentence: the Panel has not been asked yet.
- **Found by testing, and mended:** (1) when the photo store failed, its own error, which can name the file's path, reached the log through the general error handler: in the worker's upload, in the
  person's link and, since 3.16, in a member's own upload and the staff link. All four now say only that the store failed. (2) With two different numbers both boxes emptied, and the keyboard hid the line
  that says why; it now stands above the boxes. (3) In large text the preview of a Retake had no room for the picture and its last button; it scrolls there. A person's ordinary capture is unchanged.
- **Full regression, on `feb0235dc` from clean clones (server):** `ci:local` 42 of 42 jobs; live database in five parts, each its own container: domain 11,842, API 5,382, jobs 2,908, and channels, public,
  validity, niyamavali, events and queue all passed, with the accessibility scan. 3 skipped, as their files say. Mobile 4,576.
- **Read by someone other than the author, three times** (a separate reader, reading only): seven findings on the build, four on the fixes, one on theirs. Mended: an answer that arrived under "This wasn't me"
  opened the camera behind it; a hung status read left "Saving…" for ever; an upload the person had gone back from interrupted a later Retake; the phone's Back was swallowed. Not mended, for
  BigDev: `13.9a-D3` and `13.9a-D4` in `deferred-work.md`. Checklist families 14 to 17: the same rule holds for the code review's own fixes; `done` only after landing.
- **Beyond the task list, small:** `identity-checks/handlers.ts` (the staff link's error, as above), and every read of the photo status now ends after 15 seconds a try, for self-signup too.
- **Emulator pass** (Pixel_9, Hindi and English, text size 1.0 and 2.0; made-up people and cards): the hidden number box shows no digit at any time; numbers that differ; the PAN taken, sent and replaced;
  a black Aadhaar refused; screenshots black on the photo screens; the first screen's sentence, the choice, the consent without the sentence; three photos shown, one dropped half-way and fetched again,
  Retake left by the button and by Back, a real Retake, Use, and the name filled in after it; "This wasn't me" over the photos: gone from the phone and the store at once, no camera behind it. Files on the
  phone were counted after Android's own cache clearing was held off, because it had emptied the folder by itself. **⛔ Shown there:** a real Aadhaar through the check (the camera is black), a slow download
  (proven by test only), and TalkBack (not run, `-568`). The fixes after the third reading were tested, ⛔ walked on the emulator again.
- **For go-live, ⛔ this build:** roster Row 78 (h), a real card on a real phone. (Question 6 of the Panel note was ruled 2027-01-01, `-773` item 6.)

### File List

All paths from the repository root; compared with `main` `1b1458174`.

- `.decision-log.md`
- `_bmad-output/implementation-artifacts/13-9a-field-worker-draft-id-photos.md` (NEW)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `_bmad-output/planning-artifacts/trustee-panel-routing-note-2026-12-30-a-fresh-face-photo-of-every-member.md` (NEW)
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/config.ts`
- `apps/api/src/modules/field-worker-self/index.ts`
- `apps/api/src/modules/field-worker-self/registration-photos.ts` (NEW)
- `apps/api/src/modules/field-worker-self/registration-support.ts` (NEW)
- `apps/api/src/modules/field-worker-self/registrations.ts`
- `apps/api/src/modules/identity-checks/handlers.ts`
- `apps/api/src/modules/kyc-documents/handlers.ts`
- `apps/api/src/modules/kyc-documents/index.ts`
- `apps/api/src/modules/kyc-documents/photo-upload.ts` (NEW)
- `apps/api/src/modules/kyc-documents/routes.ts`
- `apps/api/src/modules/kyc/kyc.handlers.ts`
- `apps/api/src/modules/kyc/providers/digilocker/mapper.ts`
- `apps/api/src/modules/registration-draft/handlers.ts`
- `apps/api/src/modules/registration-draft/photo-objects.ts` (NEW)
- `apps/api/tests/fixtures/kyc/sign-eaadhaar.ts`
- `apps/api/tests/integration/identity-checks/identity-documents-review.spec.ts`
- `apps/api/tests/integration/kyc/kyc-documents-resend.spec.ts`
- `apps/api/tests/integration/kyc/kyc-documents.spec.ts`
- `apps/api/tests/integration/registration-draft/_harness.ts`
- `apps/api/tests/integration/registration-draft/person.spec.ts`
- `apps/api/tests/integration/registration-draft/photos-person.spec.ts` (NEW)
- `apps/api/tests/integration/registration-draft/photos-worker.spec.ts` (NEW)
- `apps/api/tests/integration/registration-draft/worker.spec.ts`
- `apps/api/tests/unit/identity-documents-fence.test.ts`
- `apps/api/tests/unit/kyc-provider.test.ts`
- `apps/api/tests/unit/registration-draft-config.test.ts`
- `apps/jobs/src/boot.ts`
- `apps/jobs/src/scheduler/registration-draft-purge.ts`
- `apps/jobs/tests/registration-draft-live.test.ts`
- `apps/mobile/app/(field-worker)/field-worker/registrations/draft.tsx`
- `apps/mobile/app/(field-worker)/field-worker/registrations/index.tsx`
- `apps/mobile/app/(field-worker)/field-worker/registrations/photo.tsx` (NEW)
- `apps/mobile/app/(field-worker)/field-worker/registrations/start.tsx`
- `apps/mobile/app/(signup)/kyc.tsx`
- `apps/mobile/app/(signup)/started-for-you.tsx`
- `apps/mobile/components/field-worker/useWorkerRegistrations.ts`
- `apps/mobile/components/identity-documents/CaptureStep.tsx`
- `apps/mobile/components/identity-documents/ConsentStep.tsx`
- `apps/mobile/components/identity-documents/FieldWorkerPhotos.tsx` (NEW)
- `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx`
- `apps/mobile/components/identity-documents/aadhaar-gate-ports.ts`
- `apps/mobile/components/identity-documents/capture-files.ts`
- `apps/mobile/components/registration-draft/useRegistrationDraft.ts`
- `apps/mobile/components/registration-draft/words.ts`
- `apps/mobile/lib/field-worker-api.ts`
- `apps/mobile/lib/worker-registration.ts`
- `apps/mobile/lib/worker-session-context.tsx`
- `apps/mobile/tests/unit/field-worker-api.test.ts`
- `apps/mobile/tests/unit/field-worker-photo-render.test.ts` (NEW)
- `apps/mobile/tests/unit/field-worker-photos-render.test.ts` (NEW)
- `apps/mobile/tests/unit/field-worker-registrations-render.test.ts`
- `apps/mobile/tests/unit/identity-documents-capture-files.test.ts`
- `apps/mobile/tests/unit/identity-documents-consent-pin.test.ts`
- `apps/mobile/tests/unit/identity-documents-entry-points.test.ts`
- `apps/mobile/tests/unit/identity-documents-flow-render.test.ts`
- `apps/mobile/tests/unit/identity-documents-import-fence.test.ts`
- `apps/mobile/tests/unit/kyc-manual-render.test.ts`
- `apps/mobile/tests/unit/registration-draft-render.test.ts`
- `apps/mobile/tests/unit/worker-session-context.test.ts`
- `docs/adr/ADR-0034-object-storage-tier-policy.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/personal-data-breach-response.md`
- `friction-budget.md`
- `microcopy.yaml`
- `openapi/v1.yaml`
- `packages/api-client/src/index.ts`
- `packages/api-client/tests/kyc-documents-client.test.ts`
- `packages/api-client/tests/registration-draft-client.test.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/kyc/identity-documents.ts`
- `packages/contracts/src/registration-drafts/index.ts`
- `packages/contracts/tests/kyc-identity-documents.test.ts`
- `packages/contracts/tests/registration-drafts.test.ts`
- `packages/domain/migrations/0276_registration-draft-photos.sql` (NEW)
- `packages/domain/migrations/meta/_journal.json`
- `packages/domain/src/ids/index.ts`
- `packages/domain/src/kyc/identity-documents.ts`
- `packages/domain/src/policies/registration-drafts-rls.ts`
- `packages/domain/src/registration-draft/commands.ts`
- `packages/domain/src/registration-draft/index.ts`
- `packages/domain/src/registration-draft/photos.ts` (NEW)
- `packages/domain/src/registration-draft/read.ts`
- `packages/domain/src/registration-draft/remove.ts`
- `packages/domain/src/schema/registration_drafts.ts`
- `packages/domain/tests/integration/registration-draft/_fixtures.ts`
- `packages/domain/tests/integration/registration-draft/commands.spec.ts`
- `packages/domain/tests/integration/registration-draft/concurrency.spec.ts`
- `packages/domain/tests/integration/registration-draft/jobs.spec.ts`
- `packages/domain/tests/integration/registration-draft/photos.spec.ts` (NEW)
- `packages/domain/tests/integration/rls/registration-drafts-policy-regression.spec.ts`
- `packages/domain/tests/registration-draft/fences.test.ts`
- `packages/i18n/locales/en/common.json`
- `packages/i18n/locales/en/field_worker_app.json`
- `packages/i18n/locales/hi/common.json`
- `packages/i18n/locales/hi/field_worker_app.json`

Added by the code review (`7bb7e35f7`):

- `apps/api/tests/unit/photo-store-error.test.ts` (NEW)
- `apps/mobile/lib/session-context.tsx`
- `apps/mobile/lib/unsettled-uploads.ts` (NEW)
- `apps/mobile/tests/unit/announce-repeat-session-end.test.ts`
- `apps/mobile/tests/unit/setup-announce-repeat.ts`
- `packages/domain/src/schema/consent_records.ts`
- `scripts/deploy-settings/deploy-settings.test.ts`
- `scripts/deploy-settings/exceptions.ts`

## Change Log

- 2026-12-31: built (bmad-dev-story): the draft's photo table and its hourly deletion, the worker's camera, the person's consent, viewing and use, the number typed twice, the shorter line before DigiLocker and
  the right four Aadhaar digits. Status in-progress -> review.
- 2026-12-31: code review (bmad-code-review): 18 patches applied (`7bb7e35f7`), 2 decisions (1A, 2B; `-732` dated line), 1 deferred, 28 dismissed; rebased onto `main` `4898bfcb3`. Status stays review until landed.
- 2027-01-01: LANDED on `main` (PR #460, `d7d81e8cd..6b62e7a8e`, run `53034328547` 57/57). Status: done.
