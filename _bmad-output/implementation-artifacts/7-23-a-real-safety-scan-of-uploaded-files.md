---
baseline_commit: 8011fe805
---

# Story 7.23: A Real Safety Scan of Uploaded Files `[CORRECTIVE]`

Status: done

**Decided:** DL1 to DL7, all A as proposed ([`2027-01-01-777`](../../.decision-log.md#decision-2027-01-01-777), BigDev: *"A for all seven"*). Nothing is open. No question for the Trustee Panel (see "Gate").

<!--
v1.0 (2027-01-01) - CREATED by bmad-create-story 7.23, worktree .claude/worktrees/7-23-safety-scan, branch story/7-23-a-real-safety-scan-of-uploaded-files, at origin/main 8011fe805. No upstream:
push the first time with an explicit refspec. Not validated. No repo code was written.
v1.1 (2027-01-01) - DL1 to DL7 ANSWERED, all A (-777). No acceptance criterion changed.
v1.2 (2027-01-01) - VALIDATED by bmad-create-story validate: 7 must-fix, 5 smaller, all applied (BigDev, "apply all"). No decision changed. Code read at a08450005; new trials on twt-test with the
settings of "Dev Notes", 2 to 4 cores and 3 GB (scripts: ~/t723v; containers removed). Changed: F4 to F6, F8, F10, F12 to F14, F16; AC1, AC4 to AC6, AC8, AC10; Tasks 1 to 5; Tests; Dev Notes.
NUMBERS, seen 2027-01-01 over all worktrees: decision id -777 is this story's; next free -778 | migration, permission key, flag, event type: NONE needed. Re-take before writing one.
"Tried" = run on twt-test on 2027-01-01 against the official ClamAV images 1.4.7 and 1.5.5, with made-up files and the harmless EICAR test text (scripts: ~/t723; containers removed).
"Read" = read in the code or in ClamAV's papers. ⛔ No real statement was sent to the test server.
-->

## Story

As a **member of the Trust's staff who opens files that families and members send**,
I want each file checked for harmful content before it is stored,
so that opening a family's bank statement cannot harm the Trust's computers.

## Why this story exists

The scan that runs today (`createNoOpStatementScanner`) says "clean" to every file. Since Story 7.17 staff open families' files on office computers. A real scan is a condition for the first real drive: roster Row 81 (i),
[`2026-12-27-676`](../../.decision-log.md#decision-2026-12-27-676). That entry asks this story four things: which uploads, which scanner (and that no family's file leaves the Trust's servers without a decision), what a
person is told, and what happens while the scanner is down.

## What was found

| # | Fact | How known |
|---|---|---|
| F1 | **13 uploads store a person's file; 2 call the scan** (bank statement, payment screenshot). `-676` counted nine others; there are 11 now (6.43 and 13.9a came after). The list is in AC2 | Read |
| F2 | The seam is ready: a port (`StatementScanner`), scan before store in both callers, a 503 when it fails, and words for both cases. Only `deps.ts` decides which scanner is used | Read |
| F3 | **ClamAV's server (`clamd`) finds the test virus** alone, in a zip, in a zip in a zip, and attached to a PDF: 6 to 13 ms. It works with no network at all, so **no file leaves the machine.** Only its signature updates come from the internet | Tried |
| F4 | ⛔ **By default it says "OK" to what it could not check:** a file beyond its limits, and an Excel file with macros, the usual way to attack an office computer. `AlertExceedsMax` and `AlertOLE2Macros` change that, **but not for one unpacked file over 100 MB:** a small zip holding one file of 450 or 900 MB still got "OK". With `MaxFileSize` at 400M both were refused | Tried |
| F5 | ⛔ **Today's limit of 1.5 s, tried twice, refuses genuine files.** An ordinary PDF of 20,000 lines (163 KB) took 4.0 s, a 50-megapixel photo 1.6 s, an Excel file of 60,000 rows (5.9 MB, just over our cap) over 5 s. Held to 2 cores: that PDF 4.3 s, that Excel file 6.2 s, a 7 MB scanned PDF 2.0 s | Tried |
| F6 | ⛔ **Five slow files would stop everybody.** A timeout counts as "scanner down" in `ResilientCall`, and after 5 in a row every upload is refused for 30 s. **`clamd` checks 10 files at once and the rest wait:** with 20 slow files, 10 ended at 30 s with `MaxScanTime`, and the other 10 and a small clean file had no answer after 35 s. `PING` and `VERSION` answered within 50 ms all the time | Tried, read |
| F7 | **A locked file cannot be looked into.** It answers "OK", also with the test virus inside. `AlertEncrypted` would refuse every locked file, and banks send locked statements, which Story 7.19 accepts | Tried |
| F8 | Memory: 0.95 GB, and **1.86 GB for about 12 s at each signature update.** Scans went on meanwhile (slowest 62 ms). ClamAV's papers ask for 3 to 4 GB. Held to 3 GB it ran, an update included. Ready 14 to 16 s after its start | Tried |
| F9 | 30 files of 3 MiB at once: all answered, 1.6 s in all | Tried |
| F10 | ⚠ `clamd` has no password: whoever reaches its port can use it, its order to shut down included. 1.5 can refuse that order (`EnableShutdownCommand no`, tried); 1.4.7 shows no such setting | Tried, read |
| F11 | The official image takes settings as variables (`CLAMD_CONF_<Name>`), so Dokploy needs no extra file | Tried |
| F12 | The image comes with signatures that were 19 days old, and it downloaded new ones at its start. 1.5 was using them 47 s after its start (freshclam tells `clamd`) | Tried |
| F13 | ⛔ **The screenshot's refusal does not say why in the audit log:** `context` is stored only as a hash. The bank statement's line says `quarantined` in `resource_locator`, but the scanner's own reason is only in `context`; the screenshot's has no locator | Read |
| F14 | ⚠ Many uploads hold a database connection while the file arrives and is stored: the screenshot, the member's certificate, the staff pages (through the request's own transaction). There are 10. A scanner that hangs would use them up | Read |
| F15 | BigDev's 16 sample files: none holds a macro, 3 PDFs carry encryption. Counted on this Mac; ⛔ not scanned | Measured |
| F16 | ⛔ **The member's own identity photo (11) is given up after 15 s** (`CaptureStep`'s default), ⛔ 120 s. The phone then treats the outcome as unknown and never shows a refusal that comes later. The field worker's (12) has 120 s | Read |

## Build decisions: ANSWERED 2027-01-01, all A (`-777`; all are the author's)

| DL | Question | Decided, and its cost | Other option, and its cost |
|---|---|---|---|
| **DL1** | Which scanner? | **A: ClamAV 1.5, free, in its own container beside the api.** No file leaves our server. Cost: about 2 GB more memory on the production machine, one more part to keep running, and it finds known harm, ⛔ not everything | **B:** an outside scanning company. Less to run, often finds more. Cost: families' bank statements go to another company, so the Panel and counsel come first |
| **DL2** | Which uploads? | **A: all 13, by one shared step,** and the compiler refuses a new upload that skips it. Cost: a larger change, and every upload depends on the scanner (DL3). It replaces DL15 of [`2026-12-30-734`](../../.decision-log.md#decision-2026-12-30-734) ("⛔ virus scan, as for other claim papers") | **B:** only the two of Row 81 (i). Smaller. Cost: staff still open unscanned claim papers, letters and helpdesk files |
| **DL3** | The scanner is down | **A: nothing is stored, on all 13; the person is asked to try again.** Cost: while it is down nobody can send a death certificate, sign-up photo or statement. `epics.md` already says this for the first two | **B:** for the other 11, store and scan later. Cost: a waiting state, a job, and staff pages that must hide such files: a story of its own |
| **DL4** | A locked file | **A: taken, as today.** It is stored unlooked-into; the staff runbook says so and asks that the computer's own antivirus is on. Cost: harm inside a locked file is not found by us | **B:** refuse locked files. Cost: many families' statements are refused, against Story 7.19 |
| **DL5** | An Excel file with macros | **A: refused.** Cost: if a bank ever sends one, the family is asked for a fresh copy, which will not help; the helpline must (none in the samples, F15) | **B:** taken. Cost: the commonest attack on an office computer passes unless its exact form is known |
| **DL6** | A file it cannot finish checking (30 s, or the unpacked size) | **A: refused, with the same words.** Cost: a very large genuine file could be refused; the log says which reason, so we would see it | **B:** taken. Cost: a file made to be slow passes |
| **DL7** | The words | **A: no new sentence for a member or a family;** each door uses the nearest approved one (AC5). Staff read on every page the sentence they have for statements. Cost: two are not exact: a refused certificate reads *"The upload didn't go through. You can try again…"*, a refused helpdesk file *"That file type isn't supported…"* | **B:** one new exact sentence. Cost: a Panel note, and a wait |

**Gate (template section 0): the author's.** It is how the Trust protects its own computers. No rule, no benefit and nobody's view of family data changes, and no new sentence reaches a family (DL7 A). ⛔ An outside scanner or a new family sentence would go to the Panel.

## Policy meaning (AI-10-1)

No predicate that gates a member's access to a benefit is added or changed. There is one more reason why a file is not taken. In the member's words: *"If the Trust's check finds my file unsafe, or cannot check it just
now, it is not kept and I am asked to send it again; my request itself is not refused for that."* Not checked against the Niyamavali: there is no benefit condition to check.

## Acceptance Criteria

**AC1 - A real scan.** With `FILE_SCANNER_ADDRESS` set (`host:port`), the api sends each file to `clamd` (`zINSTREAM`) and reads its answer:
- `stream: OK` ⇒ clean. `… FOUND` ⇒ refused, whatever the name. ⛔ **Anything else** (`… ERROR`, an empty answer, a closed connection, no answer in time, a text we do not know) ⇒ "could not be checked", ⛔ never clean.
- "Could not be checked" has two causes, and the person sees the same 503 for both: the scanner is **`down`** (no `PONG`: the adapter throws), or it answered `PONG` but did not finish this file (**`unfinished`**: the adapter RETURNS it, ⛔ throws). AC6 says why.
- The refusal has one of three reasons, from the signature's name: `macros` (`Heuristics.OLE2.ContainsMacros…`), `not_checkable` (`Heuristics.Limits.Exceeded…`), else `harmful`.

**AC2 - Every upload (DL2).** Before anything is stored, these 13 are scanned, and **what is scanned is exactly what is stored** (after a photo's hidden data is stripped or it is turned):

| # | Upload | Where (`apps/api/src/modules/`) |
|---|---|---|
| 1, 2 | Bank statement; payment screenshot | `reconciliation/handlers.ts`; `self-verify/handlers.ts` |
| 3 | Claim paper: app and helpline | `claims/claims.documents.handlers.ts` |
| 4 | Succession paper | `claims/claims.succession.handlers.ts` |
| 5 | Paper for a review: app and taken in by staff | `claims/claims.appeal-family.handlers.ts` (`storePaper`) |
| 6, 7, 8 | Delivery screenshot of the correction, closure and certificate letters | `claims.correction-chase`, `claims.correction-closure`, `claims.certificate-reminder` (`.handlers.ts`) |
| 9 | Ground-visit photo | `claims/claims.ground-inspection.handlers.ts` |
| 10 | Helpdesk attachments: each one; one refused ⇒ no ticket | `helpdesk/member-handlers.ts` |
| 11, 12 | Identity photo: member's own; field worker's | `kyc-documents/handlers.ts`; `field-worker-self/registration-photos.ts` |
| 13 | Memorial photo | `memorial/handlers.ts` |

- The bank statement is scanned BEFORE the reader opens it, as today. In 11 and 12 the scan comes before the row is written and before the object is put; in 10 before `openScopeTx`.
- A refused upload leaves nothing: no object, no row, no event, no ticket, no job, and its Idempotency-Key is free again.
- The darkened copy the server draws itself (`postDarken`) is no upload and is not scanned.

**AC3 - It cannot be forgotten.** In `AppDeps` the six upload stores take only `CheckedBytes` in `put`. Plain bytes do not compile. Only `lib/scan-upload.ts` makes them: `scanUpload(…)`, and `madeByServer(…)` for the darkened copy. ⛔ No cast to `CheckedBytes` elsewhere in `src`.

**AC4 - Recorded.** Every refusal and every "could not be checked" writes one audit line whose `resource_locator` names the upload and the reason, in small letters (F13):
- 1 and 2 keep their own event types. Their locators: `statement-pool:<pool id>:quarantined:<reason>` and `self-verify-pool:<pool id>:quarantined:<reason>`; for the 503 `…:scanner:<reason>`.
- The other 11 use two new types, `upload.file_refused` and `upload.scanner_unavailable`. The locator names the record, so that staff can find whose file it was: 3 to 9 `claim:<claim id>:upload:<door>:<reason>`; 12
  `registration-draft:<draft id>:upload:<door>:<reason>`; 10, 11 and 13 `upload:<door>:<reason>` (the actor is the member). Doors with their own "rejected" line (4, 5) keep it too.
- The reasons: `harmful`, `macros`, `not_checkable`; `down`, `unfinished`. ⚠ A locator with a capital letter or over 128 characters is dropped in silence.
- The log line also has the signature's name. ⛔ Never the file's name, its content, an object key, or a mobile.

**AC5 - What the person reads (DL7).** No new member or family sentence, no Hindi change:

| Upload | Code, status | App shows | Staff page shows |
|---|---|---|---|
| 1 | `reconciliation.file_quarantined` 400, as today | as today | as today (S1) |
| 2 | `self_verify.file_quarantined` 400, as today | as today | — |
| 3 | `claim_document.file_refused` 400 | `document.upload_failed` (what an unknown code gives) | S1 |
| 4, 9 | `succession.file_refused`, `ground_inspection.file_refused` 400 | — | S1 |
| 5 | `appeal.paper_refused` **415** | `appeal.paper_not_readable` (by its status) | S1 |
| 6, 7, 8 | `correction_letter.` / `closure_letter.` / `certificate_letter.file_refused` 400 | — | S1 |
| 10 | `helpdesk.attachment_refused` 400 | `new.error_unsupported` | — |
| 11, 12 | `kyc_documents.refused` 400, in `PERMANENT_UPLOAD_CODES` ⇒ a retake | `kyc_documents.refused_check_failed` | — |
| 13 | `memorial.photo_refused` 400 | `send.photo_type` | — |

S1, approved for statements: *"This file was refused by the safety scan. Get a fresh copy and try again."* ⛔ The pages of 7, 8 and 9 have no words of their own: they print the SERVER's message. So S1 is the `message` of the
error for 3 to 9.
**Could not be checked:** 503. Uploads 1 and 2 keep `…storage_unavailable`. The others get `upload.scanner_unavailable`, and the apps and staff pages show what they show today when saving fails; the draft, the typed words and the picked file stay. ⛔ For 11 and 12 a 503 is no retake. Its `message` is S2, because the page of 9 prints it. S2, approved for statements: *"The file could not be stored just now. Nothing was added. Try again in a few minutes."*

**AC6 - Slow is not down.** First the api asks `PING` and waits 2 s in all (finding the name, connecting and the answer), so a scanner that hangs is found before a file is sent (F14). Then it sends the file and waits 35 s, **once,
without a second try**; `clamd` itself stops after 30 s (`MaxScanTime`) and answers `FOUND` (`not_checkable`).
- **Only a missing `PONG` counts as an outage.** After a `PONG`, whatever happens to one file is `unfinished` and ⛔ never moves the breaker: else five slow or odd files would stop everybody for 30 s (F6).
- All uploads share ONE breaker, made once in `deps.ts`.
- **Several files of one request are checked at the same time** (helpdesk, up to 5), ⛔ one after another: that could take almost 3 minutes, and Cloudflare gives up after about 100 s.
- The member's own identity photo (11) gets the phone's upload limit of 120 s, as the field worker's has (F16).

**AC7 - Never silently off.** In production without `FILE_SCANNER_ADDRESS` the api starts, writes one error line, and refuses every upload with the 503 (the rule of the missing buckets, Story 14.9). ⛔ The pass-everything scanner is never used when `NODE_ENV=production`. In development and CI's ordinary tests it stays the default. A malformed address stops the start and names the setting.

**AC8 - The deployment.** `infra/dokploy/compose.yaml` gets a fifth service, `clamav`:
- image `clamav/clamav:1.5`; the settings of "Dev Notes"; a named volume on `/var/lib/clamav`, so updates survive a deployment; `mem_limit: 3g`, so that it can never take the api's memory (F8); the same size-rotated log as the others.
- ⛔ No published port, no Traefik label. It is on a network of its own, `scanner`, with the api only: ⛔ not `default`, where `jobs` and `public` are (F10). That network must let it out to the internet for updates.
- ⛔ The api does not wait for it (`depends_on`): sign-in must work when the scanner is broken.

**AC9 - Old signatures are seen.** After a scan, at most every 6 hours, the api asks `VERSION` in the background. Signatures older than 7 days, or a date it cannot read ⇒ one error line. Uploads go on.

**AC10 - CI asks the real scanner.** The image check of `api` starts the `clamav` of the real `compose.yaml` and, from inside the api's container with the api's own code: a clean file passes; the test text is refused; with the scanner stopped the answer is "could not be checked" (`down`); a small zip holding one file of 450 MB is refused (`not_checkable`, F4). ⛔ CI downloads no signatures: those in the image are enough, and ClamAV's server
blocks whoever asks too often.

**AC11 - Papers.** See Task 6. Row 81 (i) is called met only when this has landed; that the scan RUNS in production stays with Row 81 (a).

## Tasks / Subtasks

- [x] **Task 0 - Before any code**
  - [x] 0.1 `git fetch`; rebase if `main` has code; `pnpm install` in this worktree. Look for a branch that touches an upload of AC2 or `compose.yaml` (14.10 and 10.31 are open).
  - [x] 0.2 BigDev's answers to DL1 to DL7: `-777`, committed alone. It replaces DL15 of `-734`.
- [x] **Task 1 - The scanner** (AC1, AC6, AC7, AC9)
  - [x] 1.1 `packages/platform-adapters/src/statement-scanner/clamd.ts`: `createClamdScanner({ host, port, … })` on Node's own `net`, ⛔ no new package. `PING`, `INSTREAM`, `VERSION`; each a connection of its own, always destroyed at the end. `scan` asks `PING` first: no `PONG` ⇒ it throws; after that it returns clean, refused or `unfinished` (AC1, AC6).
  - [x] 1.2 The verdict's `reason` becomes one of the three, plus `signature` for the log. Rename the port to `FileScanner` / `deps.fileScanner`: it is no longer about statements. Correct its "no-op in v1" comments (`statement-storage.ts`, `context.ts`, `deps.ts`).
  - [x] 1.3 `resolveFileScanner(env, report)` beside it: real, refusing (production, unset) or pass-everything. ⛔ Not a `Proxy` (see `bucket-storage/resolve.ts`).
  - [x] 1.4 One `ResilientCall('file-scanner', { attempts: 1, timeoutMs: 40_000 })` for the api; remove the two `scannerCall`s. The adapter's own 2 s and 35 s must end first. `_setup.ts` makes a NEW one for each `buildTestDeps`, or one test's failures stop the next test's uploads.
- [x] **Task 2 - The shared step** (AC2, AC3, AC4): `apps/api/src/lib/scan-upload.ts` with `CheckedBytes`, `CheckedOnly<Store>` (Dev Notes), `scanUpload` (a throw and `unfinished` both become the 503), `madeByServer`; the two audit types in `audit-sink.ts`; `AppDeps`' six stores narrowed. Then follow the compiler through the 13.
- [x] **Task 3 - The 13 uploads** (AC2, AC5). ⛔ Read each handler whole first. Traps:
  - [x] 3.1 `storage()` in `claims.appeal-family` and `askPhotoStore` turn every error into their own: scan OUTSIDE them.
  - [x] 3.2 `postPaper` (succession) and `storePaper` delete the object in `finally`: scan before that `try`, or a refusal asks the store to delete what never was.
  - [x] 3.3 `readIdentityPhoto` is shared by 11 and 12 and has no `deps`: scan in the callers, after it. In 12 before `insertPendingDraftPhoto`.
  - [x] 3.4 `readLetterScreenshotUpload` is shared by 6, 7, 8: scan there, after the date is checked, with its `prefix` and S1 as the message, so that it returns `CheckedBytes`. It gets `deps` and the claim's id for that.
  - [x] 3.5 Where the error is translated (`translateSuccessionRefusal`, `translate`, `mapDraftError`), an `ApiError` must come through unchanged: test it.
  - [x] 3.6 Helpdesk: scan all files at once and wait for every answer (`Promise.allSettled`), then: one refused ⇒ the refusal; else one that could not be checked ⇒ the 503. Each such file has its audit line.
  - [x] 3.7 `kyc_documents.refused` joins `PHOTO_UPLOAD_CODES`. ⚠ `packages/contracts/scripts/emit-openapi.ts` (near line 7343) lists the codes of 12: add it and the 503, then `pnpm contracts:emit-openapi` (`openapi/v1.yaml`; CI compares).
- [x] **Task 4 - The screens** (AC5):
  - [x] 4.1 App: `(helpdesk)/new.tsx`; `CaptureStep.tsx` (`PERMANENT_UPLOAD_CODES`); `memorial-copy.ts` (`memorial.photo_refused` only: every 5xx already reads `send.try_again`). Nothing to add, a test each: `death-certificate-upload-outcome.ts`, `AppealFamilySection.tsx`, the field worker's page.
  - [x] 4.2 `IdentityDocumentsFlow.tsx` gives `CaptureStep` `uploadTimeoutMs={UPLOAD_TIMEOUT_MS}` (F16). ⚠ `identity-documents-flow-render.test.ts` shortens only `CALL_TIMEOUT_MS`: shorten both there. Correct the comment "default 15 s, as a member's own".
  - [x] 4.3 Admin, S1 in the page's own words by code: `helpline-claims` (`certificateRefusalKey` and its i18n), `nominee-finding` (`refusal.file_refused`), `appeal-family` (the table in `TakeInPaper.tsx`), `correction-chase` (`refusals.file_refused`).
  - [x] 4.4 Admin, ⛔ nothing to add: `correction-closure`, `certificate-reminders` and `ground-inspection` print the server's message. A test each that S1 stands there, and for `ground-inspection` S2 on the 503.
- [x] **Task 5 - Deployment and CI** (AC8, AC10): `compose.yaml`, `compose.check.yaml`, `check.sh`, a probe under `scripts/image-check/inside/`. `FILE_SCANNER_ADDRESS: clamav:3310` is written out in `compose.yaml`.
  - [x] 5.1 `scripts/deploy-settings/exceptions.ts`: `jobs` also imports `@twt/platform-adapters`, so it needs an exception for `FILE_SCANNER_ADDRESS`, `onlyIn` the scanner's folder (as the three buckets have). Then `pnpm deploy-settings:test`.
  - [x] 5.2 `apps/admin/tests/deployed-address.test.ts` fixes the exact services with their ports, the networks of `api`, and the list of networks: three assertions change. ⛔ Do not loosen them: write the new values, and that `clamav` has no label.
  - [x] 5.3 `check.sh` starts only the one app, with `--no-deps --pull never`: for `api`, first start `clamav` by itself, pulled, and wait until it is healthy. In `compose.check.yaml`: `restart: "no"`, `CLAMAV_NO_FRESHCLAMD: "true"`. The second probe runs after `compose stop clamav`.
  - [x] 5.4 Tried by the validate pass (F4 to F8, F12): the times on 2 cores, `PING` under load, new signatures taken up, 3 GB. Need not be tried again.
- [x] **Task 6 - Papers** (AC11): `infra/dokploy/README.md` (five applications, the setting, memory, the network); `docs/runbooks/staff-bank-statement-list.md` (DL4: a locked file was not looked into; keep the computer's antivirus on); a short runbook "the file scanner does not answer" + its row in `runbooks/README.md`; ADR-0034 addendum (scan before store, ⛔ no staging bucket as architecture §3.6 says; which scanner and why); `docs/degradation-policy/surface-inventory.md` lines 69, 75 and 76 ("No virus scan"); `deferred-work.md` lines 5632, 5707, 16139 closed; `epics.md` 7.23; roster Row 81 (i).
- [x] **Task 7 - Review and landing:** code review; the patches read by someone who did not write them; lint, typecheck, tests, `microcopy`; then the PR's green CI. ✅ 2027-01-01: run `53108936843` on PR #468, 57 of 57.

### Review Findings

Code review of 2027-01-01 at `9658f7dd4` (baseline `8011fe805`; after the rebase onto `main` `27e4dd785` that commit is `22f9cf5cb`, the build `69373f12c`, the review's fixes `5e5b325cc`): Blind Hunter, Edge Case Hunter, Acceptance Auditor, all three completed. The three readers read only; the fixes were then tested (below). 2 decisions (answered, `2027-01-01-782`), 10 patches, 1 deferred, 11 dismissed.

- [x] [Review][Decision] (medium) A 14th upload is stored unscanned and shown to staff — `POST /member/kyc/manual` takes an optional base64 `photo` (up to the 1 MiB body limit); only its `data:image/…;base64,` prefix is checked (`packages/contracts/src/kyc/signup.ts:97`), it is stored encrypted in Postgres (`apps/api/src/modules/kyc/kyc.handlers.ts`, `manual`) and shown to staff as an image (`apps/admin/src/modules/identity-checks/IdentityCheckDetailPage.tsx:444`). The app sends name and date of birth only. F1, DL2, the ADR-0034 addendum and the new runbook say every file is checked. **Resolved (`2027-01-01-782`): remove the field; the patch below.**
- [x] [Review][Defer] (medium) Slow files can stop other people's uploads — `clamd` checks 10 at once (F6); while 10 slow ones run, every other file gets a 503 and the breaker does not open, and nothing limits one sender. 7.23-D1 covers the database connections held meanwhile (pool of 10), ⛔ this. — deferred by BigDev (`2027-01-01-782`): revisit when unfinished scans show up in production (7.23-CR-W1).
- [x] [Review][Patch] (medium) Remove the `photo` field of `POST /member/kyc/manual` (`2027-01-01-782` item 1): the contract, the handler, `openapi/v1.yaml`, the tests that send it [packages/contracts/src/kyc/signup.ts:97]
- [x] [Review][Patch] (low) A store taking only `CheckedBytes` can still be passed where the port is expected, and that code may `put` plain bytes: the ports declare `put` in method syntax (AC3). Declare it as a property; checked on a small example, that makes the compiler refuse. No caller does this today [apps/api/src/lib/scan-upload.ts:31]
- [x] [Review][Patch] (low) `CheckedOnly` widens the identity store's `contentType` from `'image/jpeg'` to `string` [apps/api/src/lib/scan-upload.ts:32]
- [x] [Review][Patch] (low) A succession paper that is already saved is scanned again before the replay is seen: with the scanner down, staff read "Nothing was added" [apps/api/src/modules/claims/claims.succession.handlers.ts:211]
- [x] [Review][Patch] (low) The audit line names a draft (and a claim) before it is checked to exist and be the sender's (checklist family 12a) [apps/api/src/modules/field-worker-self/registration-photos.ts:60]
- [x] [Review][Patch] (low) `MaxScanSize` is left at the image's default while `MaxFileSize` is set to match it, and the image tag moves: pin `CLAMD_CONF_MaxScanSize: "400M"` [infra/dokploy/compose.yaml:296]
- [x] [Review][Patch] (low) CI does not check that the scanner refuses the order to shut down, the reason for choosing 1.5 (F10) [scripts/image-check/inside/probe-scanner.mts]
- [x] [Review][Patch] (low) The new "clears nothing" test passes without checking anything if the comment it searches for is reworded [apps/mobile/tests/unit/helpdesk-screens-render.test.ts:196]
- [x] [Review][Patch] (low) 7.23-D1 and the Completion Notes say ten uploads hold a database connection; by its own "hold none" list it is at most 8 (7 by the auditor's reading) (checklist family 10) [_bmad-output/implementation-artifacts/deferred-work.md:9]
- [x] [Review][Patch] (low) The runbooks index says the scanner runbook is linked from roster Row 81 (i); the row does not link it [docs/runbooks/README.md:88]

**After the fixes** (2027-01-01). A fourth reader, who wrote none of them, found no new fault in the code, two tests that no longer proved what they said (the clean-up of a refused succession paper; the identity store's plain-bytes line) and text still saying the typed-in step takes a photo: all five fixed. On `twt-test`: api 388 files, 5,491 tests passed, 2 skipped (run before those five fixes; then the touched specs again), admin 4,251, mobile 4,903, contracts 2,195, adapters 144, lint and typecheck, the root gates, the image check against the real ClamAV. Five things broken on purpose each made their own check fail (the port as a method; no early replay answer; no clean-up; no draft check; the shutdown order allowed).

## Tests

⛔ All tests run on `twt-test`, ⛔ never on the Mac. ⛔ **Never write the EICAR text whole in a file of the repo:** antivirus programs on a developer's machine would remove the file. Build it from three pieces at run time.

**Both directions (AI-11a-4):** it refuses what it must (test text alone, in a zip, attached to a PDF, a macro file, a file beyond the limits) and lets through what it must (CSV, `.xls`, `.xlsx`, PDF, JPEG, **a locked Excel and a locked PDF**, the 20,000-line PDF). These need the real scanner: Task 5's check.

- **Adapter,** against a small fake server in the test: each answer of AC1; an answer in two pieces; a close before the answer; 10 MiB arrives byte for byte; an address with a typo. **Throws:** a refused connection, no `PONG`. **Returns `unfinished`:** `PONG` and then an `ERROR`, a close, or no answer.
- **`scanUpload`:** each reason, the audit row **as stored** (read `audit_log_entries`, ⛔ only the fake sink), nothing forbidden in the log; the breaker is shared by two doors; ⛔ six `unfinished` files in a row do not open it, five missing `PONG`s do.
- **All 13 (API, live database), one table of doors:** refused ⇒ its code and status, `put` never called, no row, no event; scanner down ⇒ 503, the same; clean ⇒ as today. Helpdesk: the second of three files refused ⇒ no ticket, nothing stored; three files are asked at the same time. 11 and 12: the same key with another photo works afterwards.
- **Mobile and admin:** each code shows AC5's sentence; 503 on a photo keeps the photo; a refusal of the member's own photo that comes after 15 s is still shown.
- **`deps`:** production without the setting ⇒ the refusing scanner and one line; `compose.yaml`: `clamav` shares no network with `jobs` or `public` and publishes no port.
- **Prove red:** unknown answer taken as clean; the scan after `put`; a second try added; the locator left out; `unfinished` thrown instead of returned; `MaxFileSize` left out of `compose.yaml`.
- ⚠ `apps/api/tests/integration` files that call `deps.…Storage.put` with plain bytes (`identity-documents-review`, `delivery-and-correction`, `sahyog-vivran-memorial-photo`, `reconciliation/upload-core`) may stop compiling: put through the fake store itself. ⛔ Do not weaken the type.
- ⚠ The rename and the three fixed reasons also change `_setup.ts`, both `upload-core.spec.ts` (they pass `reason: 'eicar'`) and `platform-adapters/tests/bank-statement-storage/adapters.test.ts`.

## Dev Notes

### The container's settings (all tried through the environment, together)

```yaml
CLAMD_CONF_AlertExceedsMax: "yes"      # F4, DL6
CLAMD_CONF_AlertOLE2Macros: "yes"      # F4, DL5
CLAMD_CONF_MaxScanSize: "400M"         # written out at the code review: its default today, and the image's name moves
CLAMD_CONF_MaxFileSize: "400M"         # F4: as large as MaxScanSize, whose default is 400M. At its own 100M a larger file inside gets "OK"
CLAMD_CONF_MaxScanTime: "30000"        # milliseconds
CLAMD_CONF_StreamMaxLength: "20M"      # our largest upload is 10 MiB; more ⇒ "INSTREAM size limit exceeded. ERROR"
CLAMD_CONF_EnableShutdownCommand: "no" # needs 1.5
FRESHCLAM_CHECKS: "4"                  # the image's own default is once a day
```

⛔ Leave `AlertEncrypted` off (F7, DL4). ⛔ Leave `ConcurrentDatabaseReload` on: off saves the second GB, but scans wait during an update. Why 1.5 and not the long-term 1.4: F10. 1.4 gets fixes until August 2027; 1.5 until four
months after 1.7. Both had security fixes four times in 2026, so the image must be pulled anew at a deployment (`pull_policy`): check how Dokploy does it. ⚠ After its end of life a version gets no signatures: AC9 would show it.

### The protocol

`zINSTREAM\0`, then for each piece a 4-byte length (big-endian) and the bytes, then a length of 0. The answer ends with `\0`. Seen: `stream: OK`, `stream: Eicar-Test-Signature FOUND`, `stream: Heuristics.OLE2.ContainsMacros.VBA FOUND`,
`stream: Heuristics.Limits.Exceeded.MaxScanTime FOUND`, `INSTREAM size limit exceeded. ERROR`, `PONG`, `ClamAV 1.5.5/28210/Sun Dec 13 06:26:32 2026`. ⚠ On an ERROR the server may close while we still write: an `EPIPE` must not hide the answer or go unhandled.

### The type (compiled on `twt-test`: a real store fits; plain bytes and a fresh copy are refused)

```ts
declare const checked: unique symbol;
export type CheckedBytes = Uint8Array & { readonly [checked]: true };
export type CheckedOnly<S extends { put(k: string, b: Uint8Array, o: { contentType: string }): Promise<void> }> =
  Omit<S, 'put'> & { put(key: string, bytes: CheckedBytes, opts: { contentType: string }): Promise<void> };
```

### What must stay

- The order inside the bank statement's upload (its file header) and ⛔ no database connection held while it is scanned (`2026-12-27-686`).
- ⛔ Every existing refusal (size, type, empty) comes before the scan, with its code.
- With 4.2 the phone waits 120 s or has no limit, on every upload; 37 s here plus the reader's 30 s fit.
- `apps/jobs` stores no uploaded file and gets no scanner.

### Not in this story

Files stored before it (none are real: nothing is deployed). Scanning again when new signatures come. Looking inside a locked file with its password. Moving the uploads of F14 off their database connection: write it in `deferred-work.md` with AC6's answer.

### Previous stories

7.17 (staff open the files), 7.19 (the reader, the order, locked files), 7.25 (the family's page and its words by code), 14.9 (one rule for a missing setting, the image check, the settings gate): reuse their patterns. From their reviews:
an audit `context` is only a hash; a retry sentence must fit its cause; a person other than the author reads each fix before it lands.

### References

- [`2026-12-27-676`](../../.decision-log.md#decision-2026-12-27-676) with its dated line; `-734` DL15; `-686`; `-681`. `epics.md` Story 7.23. Roster Row 81 (i).
- Code: `apps/api/src/deps.ts:573`, `context.ts:737`, `modules/reconciliation/handlers.ts:266`, `modules/self-verify/handlers.ts:146`, `modules/reconciliation/resilience.ts`; `packages/platform-adapters/src/statement-scanner/no-op.ts`, `src/bucket-storage/resolve.ts`.
- ClamAV, read 2027-01-01: [Docker](https://docs.clamav.net/manual/Installing/Docker.html), [protocol](https://docs.clamav.net/manual/Usage/ClamdProtocol.html), [versions](https://docs.clamav.net/faq/faq-eol.html), [releases of 2026](https://blog.clamav.net/2026/).

## Dev Agent Record

### Agent Model Used

Claude Opus 5.6 (`claude-opus-5-6`), bmad-dev-story, 2027-01-01.

### Implementation Plan

1. The port becomes `FileScanner` with three answers (`clean`, `refused`, `unfinished`); a scanner that is down throws. `clamd.ts` on Node's `net`; `resolve.ts` is the one rule that picks.
2. `lib/scan-upload.ts` is the only maker of `CheckedBytes`; the six stores of `AppDeps` are narrowed; then the compiler was followed through the 13 uploads.
3. One contract for a door (`tests/integration/_safety-scan.ts`), called from the spec where each door's world is built.
4. The screens, `compose.yaml`, the image check with the real scanner, the papers.

### Debug Log References

All on `twt-test`, in this story's own folder, container (:5463) and four databases; ⛔ nothing on the Mac but typecheck and lint.

- **api, whole suite** (unit and live, 4 shards on 4 databases, 389 files): 5,484 passed, 2 skipped, 3 failed. One was ours: `memorial.photo_refused` was missing in the domain's list of memorial codes, added. Two were time limits
  (60 s and 90 s) at a load of 80: `statement-lists-days-and-requests` and `statement-each-account`; run alone, both files pass (20 tests).
- **admin** 4,251 · **contracts** 2,195 · **platform-adapters** 144, all passed. **mobile** 4,903 passed, on the final files (the first run had 1 failure: an older test shortened the wrong limit, see below; corrected).
- **Lint and typecheck** 41 of 42, the last one (mobile lint, a comment between two `case`s) corrected and run again. **Root gates:** all pass, the OpenAPI, parity, PII, crypto and schema checks included.
- **The image check of `api`** with the real ClamAV: 13 files both ways, `down` after a stop, one line about signatures 18 days old; code 0. ClamAV was ready after 18 to 20 s. ⛔ The checks of the other three images were not run; CI does.
- **Proved red:** 17 faults put in by hand, 16 found: an unknown answer taken as clean; `unfinished` thrown; no PING; a cut-off answer taken; the signatures' age not reported; a second try; the api giving up before the adapter;
  `unfinished` moving the breaker; no locator; a locator with capitals; a cast; the scan after `put`; the scan inside `storage()`; helpdesk files one after another; the draft's row before the scan; `MaxFileSize` left out of
  `compose.yaml` (the real scanner then said "clean" to the 450 MB file). The one not found is no fault: it scanned a copy, and the copy was what was stored.

### Completion Notes List

- **Every AC is built.** AC10's check ran on `twt-test` against the real ClamAV 1.5.5 with the settings of `compose.yaml`, by the api's own code, from inside its image.
- **"One table of doors" became one CONTRACT, called 14 times** (the paper for a review by both of its ways). The worlds of the 13 doors are built by helpers that live in their own specs. `scan-upload-fence.test.ts` fails when a door
  has no name, no file or no walk. For each door: three refusals, `unfinished` and `down` (its code, status, message and stored locator; the store neither asked to keep nor to delete; no row, event, job or ticket), then clean with the same key, the scanned bytes equal to the stored ones.
- **`AppDeps` has a second new field, `fileScannerCall`** (the one breaker), so that `_setup.ts` can make a new one for each test app (Task 1.4).
- **The code `appeal.paper_refused` is a constant in `@twt/contracts`** (`APPEAL_PAPER_REFUSED`), like its neighbours.
- **The macro file of the check is made at run time** ([MS-OVBA]'s least project, without a macro in it). ⛔ No binary fixture, nothing that an antivirus program would remove.
- **The check sends 13 files, not 4:** the "both directions" list of "Tests", locked files included.
- **An older test changed its meaning:** `field-worker-photos-render.test.ts` shortened the ordinary call's limit for a member's own photo; it is the upload's limit now (AC6, F16).
- **The image of ClamAV is pulled at each deployment** by `pull_policy: always`. Read in Dokploy's papers: its own command does not pull unless "Pull latest images on deploy" is on. Consequence: with Docker Hub out of reach a
  deployment stops, and what runs goes on running (`infra/dokploy/README.md`).
- **Written down, ⛔ not solved** (`deferred-work.md`): 7.23-D1, seven uploads hold a database connection while the file is scanned (F14; "ten" corrected at the code review); 7.23-D2, five files of one helpdesk request count as five missing answers.
- **⛔ Not shown:** a deployment by Dokploy itself; the scanner fetching signatures inside the stack (the check does not fetch any; the trials of F8 and F12 did); a walk on an emulator or in a browser (no new words and no new layout: the codes
  and sentences are covered by render tests).
- Two open branches touch files of this story and will meet it at the landing: 14.10 (`compose.yaml`, `check.env`, `ask-api.mjs`, the README) and 10.31 (`context.ts`, `emit-openapi.ts`, `exceptions.ts`).

### File List

- `_bmad-output/implementation-artifacts/7-23-a-real-safety-scan-of-uploaded-files.md` (new)
- `_bmad-output/implementation-artifacts/deferred-work.md`
- `_bmad-output/implementation-artifacts/sprint-status.yaml`
- `_bmad-output/planning-artifacts/epics.md`
- `apps/admin/src/modules/appeal-family/TakeInPaper.tsx`
- `apps/admin/src/modules/appeal-family/i18n-en.ts`
- `apps/admin/src/modules/correction-chase/i18n-en.ts`
- `apps/admin/src/modules/helpline-claims/HelplineCertificateReplacement.tsx`
- `apps/admin/src/modules/helpline-claims/i18n-en.ts`
- `apps/admin/src/modules/nominee-finding/i18n-en.ts`
- `apps/admin/tests/appeal-family.test.tsx`
- `apps/admin/tests/certificate-reminders.test.tsx`
- `apps/admin/tests/correction-chase-forms.test.tsx`
- `apps/admin/tests/correction-closure.test.tsx`
- `apps/admin/tests/deployed-address.test.ts`
- `apps/admin/tests/ground-inspection-page.test.tsx`
- `apps/admin/tests/helpline-certificate-replacement.test.tsx`
- `apps/admin/tests/nominee-finding.test.tsx`
- `apps/api/src/audit/audit-sink.ts`
- `apps/api/src/context.ts`
- `apps/api/src/deps.ts`
- `apps/api/src/lib/scan-upload.ts` (new)
- `apps/api/src/modules/claims/claims.appeal-family.handlers.ts`
- `apps/api/src/modules/claims/claims.certificate-reminder.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-chase.handlers.ts`
- `apps/api/src/modules/claims/claims.correction-closure.handlers.ts`
- `apps/api/src/modules/claims/claims.documents.handlers.ts`
- `apps/api/src/modules/claims/claims.ground-inspection.handlers.ts`
- `apps/api/src/modules/claims/claims.succession.handlers.ts`
- `apps/api/src/modules/field-worker-self/registration-photos.ts`
- `apps/api/src/modules/helpdesk/member-handlers.ts`
- `apps/api/src/modules/kyc-documents/handlers.ts`
- `apps/api/src/modules/kyc-documents/photo-upload.ts`
- `apps/api/src/modules/kyc/kyc.handlers.ts`
- `apps/api/src/modules/memorial/handlers.ts`
- `apps/api/src/modules/reconciliation/handlers.ts`
- `apps/api/src/modules/reconciliation/index.ts`
- `apps/api/src/modules/reconciliation/resilience.ts`
- `apps/api/src/modules/self-verify/handlers.ts`
- `apps/api/src/modules/self-verify/index.ts`
- `apps/api/tests/integration/_safety-scan.ts` (new)
- `apps/api/tests/integration/_setup.ts`
- `apps/api/tests/integration/claims/appeal-family-routes.spec.ts`
- `apps/api/tests/integration/claims/certificate-reminder.spec.ts`
- `apps/api/tests/integration/claims/claim-document-upload.spec.ts`
- `apps/api/tests/integration/claims/correction-chase.spec.ts`
- `apps/api/tests/integration/claims/correction-closure.spec.ts`
- `apps/api/tests/integration/claims/ground-inspection.spec.ts`
- `apps/api/tests/integration/claims/succession-routes.spec.ts`
- `apps/api/tests/integration/helpdesk/member-helpdesk.spec.ts`
- `apps/api/tests/integration/kyc/kyc-documents.spec.ts`
- `apps/api/tests/integration/memorial/member-memorial.spec.ts`
- `apps/api/tests/integration/public-pages/sahyog-vivran-memorial-photo.spec.ts`
- `apps/api/tests/integration/reconciliation/upload-core.spec.ts`
- `apps/api/tests/integration/registration-draft/photos-worker.spec.ts`
- `apps/api/tests/integration/scan-upload-audit.spec.ts` (new)
- `apps/api/tests/integration/self-verify/upload-core.spec.ts`
- `apps/api/tests/unit/kyc-signup.test.ts`
- `apps/api/tests/unit/scan-upload-fence.test.ts` (new)
- `apps/api/tests/unit/scan-upload.test.ts` (new)
- `apps/mobile/app/(helpdesk)/new.tsx`
- `apps/mobile/app/(signup)/kyc.tsx`
- `apps/mobile/components/identity-documents/CaptureStep.tsx`
- `apps/mobile/components/identity-documents/IdentityDocumentsFlow.tsx`
- `apps/mobile/components/memorial-authorship/memorial-copy.ts`
- `apps/mobile/tests/unit/appeal-family-section-render.test.ts`
- `apps/mobile/tests/unit/death-certificate-upload-outcome.test.ts`
- `apps/mobile/tests/unit/field-worker-photo-render.test.ts`
- `apps/mobile/tests/unit/field-worker-photos-render.test.ts`
- `apps/mobile/tests/unit/helpdesk-screens-render.test.ts`
- `apps/mobile/tests/unit/identity-documents-flow-render.test.ts`
- `apps/mobile/tests/unit/memorial-screens-render.test.ts`
- `docs/adr/ADR-0034-object-storage-tier-policy.md`
- `docs/degradation-policy/surface-inventory.md`
- `docs/launch-gate-inventory/inventory-roster.md`
- `docs/runbooks/README.md`
- `docs/runbooks/file-scanner-not-answering.md` (new)
- `docs/runbooks/staff-bank-statement-list.md`
- `infra/dokploy/README.md`
- `infra/dokploy/compose.yaml`
- `openapi/v1.yaml`
- `packages/api-client/src/index.ts`
- `packages/contracts/scripts/emit-openapi.ts`
- `packages/contracts/src/claims/appeal-family.ts`
- `packages/contracts/src/claims/documents.ts`
- `packages/contracts/src/helpdesk/attachment.ts`
- `packages/contracts/src/kyc/identity-document-storage.ts`
- `packages/contracts/src/kyc/signup.ts`
- `packages/contracts/src/memorial/photo-storage.ts`
- `packages/contracts/src/reconciliation/index.ts`
- `packages/contracts/src/reconciliation/self-verify-screenshot-storage.ts`
- `packages/contracts/src/reconciliation/statement-storage.ts`
- `packages/contracts/tests/english-script-name.test.ts`
- `packages/domain/src/claim/succession-persist.ts`
- `packages/domain/src/memorial/errors.ts`
- `packages/domain/src/schema/member_kyc_profiles.ts`
- `packages/platform-adapters/src/bucket-storage/rule.ts`
- `packages/platform-adapters/src/index.ts`
- `packages/platform-adapters/src/statement-scanner/clamd.ts` (new)
- `packages/platform-adapters/src/statement-scanner/no-op.ts`
- `packages/platform-adapters/src/statement-scanner/resolve.ts` (new)
- `packages/platform-adapters/tests/bank-statement-storage/adapters.test.ts`
- `packages/platform-adapters/tests/statement-scanner/clamd.test.ts` (new)
- `packages/platform-adapters/tests/statement-scanner/resolve.test.ts` (new)
- `scripts/deploy-settings/exceptions.ts`
- `scripts/image-check/check.sh`
- `scripts/image-check/compose.check.yaml`
- `scripts/image-check/inside/probe-scanner.mts` (new)

## Change Log

| Date | Version | Change |
|---|---|---|
| 2027-01-01 | 1.0 to 1.2 | Created, answered (`-777`), validated. |
| 2027-01-01 | 1.3 | Built by bmad-dev-story: the real scanner, one shared step on all 13 uploads, the screens, the deployment, CI against the real scanner, the papers. Status in-progress → review. |
| 2027-01-01 | 1.4 | Code review: 2 decisions (`-782`), 10 patches applied, 1 deferred (7.23-CR-W1). The typed-in identity step no longer takes a photo. Status stays review until the story has landed. |
| 2027-01-01 | 1.5 | PR #468 opened, after a rebase onto `main` `27e4dd785`. ⚠ Lines above that say "not pushed" or "not landed" were true when written. |
| 2027-01-01 | 1.6 | **LANDED** on `main` by fast-forward (`scripts/land.sh 468`), `27e4dd785..81a6655df`, 12 commits. PR run `53108936843` 57 of 57; the run before it, `53107204717`, failed `friction-budget`: the story had no declaration, added in `81a6655df`. main's run `53110632420` 57 of 57. Status `done`. ⛔ Not shown: a deployment by Dokploy; the scanner fetching signatures inside the stack. **Before the next deployment:** the machine needs about 3 GB more memory (`infra/dokploy/README.md`). |
